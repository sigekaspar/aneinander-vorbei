// Draufsicht, Kamera und Bewegung. Die 3D-Ansicht zeichnet gezeichnet.js im Stil der neuen 3D-Welt;
// kann ein Gerät das nicht, bleibt die einfache 3D-Ansicht aus dieser Datei.
import * as T from "three";
import { mitte } from "./regeln.js";
import { Gezeichnet } from "./gezeichnet.js";
import { teilBild, dinge, ecken, bergRand, HALB } from "./zeichnen.js";

const uH = { value: 0 };
const VERT = (schatten, hauch, flach = "uH") => `
attribute vec3 farbe; attribute vec3 aus; uniform float uH; varying vec3 vF; varying vec3 vN; varying vec3 vP;
void main(){ vec3 p=position${hauch ? "+aus" : ""}; p.y*=${flach}; vF=farbe; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(p,1.0);
${schatten ? "float h=p.y*uH/(" + flach + "); w.x+=h*.62; w.z-=h*.30; w.y-=h-.25;" : ""} vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FARB = `varying vec3 vF; varying vec3 vN; varying vec3 vP;
void main(){ float l=dot(normalize(vN),normalize(vec3(-.55,.75,.45))); vec3 c=vF*(l>.55?1.0:l>.05?.94:.84);
 if(l<.05){ float s=fract((vP.x+vP.y*1.2+vP.z)/3.6); c*=s<.24?.72:1.0; } gl_FragColor=vec4(c,1.0); }`;
const mFarbe = new T.ShaderMaterial({ uniforms: { uH }, vertexShader: VERT(0, 0), fragmentShader: FARB, side: T.DoubleSide });
const mRand = new T.ShaderMaterial({
  uniforms: { uH },
  vertexShader: VERT(0, 1),
  fragmentShader: "void main(){gl_FragColor=vec4(.114,.114,.114,1.0);}",
  side: T.BackSide
});
const mSchatten = new T.ShaderMaterial({
  uniforms: { uH },
  vertexShader: VERT(1, 0),
  fragmentShader: "void main(){gl_FragColor=vec4(.1,.12,.16,.2);}",
  side: T.DoubleSide,
  transparent: true,
  depthWrite: false,
  stencilWrite: true,
  stencilFunc: T.EqualStencilFunc,
  stencilRef: 0,
  stencilZPass: T.IncrementStencilOp
});

// Gleiche Machart für bewegliche Figuren: von oben behalten sie etwas Höhe, damit der Kopf über den Schultern liegt
let stoff = null;
export const figurStoff = () =>
  (stoff ||= {
    farbe: Object.assign(mFarbe.clone(), { vertexShader: VERT(0, 0, "(0.3+0.7*uH)"), uniforms: { uH } }),
    rand: Object.assign(mRand.clone(), { vertexShader: VERT(0, 1, "(0.3+0.7*uH)"), uniforms: { uH } }),
    schatten: Object.assign(mSchatten.clone(), { vertexShader: VERT(1, 0, "(0.3+0.7*uH)"), uniforms: { uH } })
  });

const rgb = h => {
  const v = parseInt(h.slice(1), 16);
  return [(v >> 16) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
};
export class Bau {
  constructor() {
    this.p = [];
    this.n = [];
    this.f = [];
    this.a = [];
  }
  // tris: Liste von Dreiecken in Ortskoordinaten [x,y,z]; m: Lage {x,y,a}; rand: Strichdicke der Kontur
  koerper(tris, m, farben, rand = 1.1) {
    const ca = Math.cos(m.a || 0),
      sa = Math.sin(m.a || 0),
      M = q => [m.x + q[0] * ca - q[2] * sa, q[1], m.y + q[0] * sa + q[2] * ca];
    const g = tris.map(d => d.map(M)),
      c = [0, 0, 0];
    let z = 0;
    for (const d of g)
      for (const q of d) {
        c[0] += q[0];
        c[1] += q[1];
        c[2] += q[2];
        z++;
      }
    c.forEach((_, i) => (c[i] /= z));
    g.forEach((d, i) => {
      let [A, B, C] = d;
      const u = B.map((v, j) => v - A[j]),
        w = C.map((v, j) => v - A[j]);
      let N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const L = Math.hypot(...N) || 1;
      N = N.map(v => v / L);
      const mid = A.map((v, j) => (v + B[j] + C[j]) / 3 - c[j]);
      if (N[0] * mid[0] + N[1] * mid[1] + N[2] * mid[2] < 0) {
        [B, C] = [C, B];
        N = N.map(v => -v);
      }
      const F = rgb(Array.isArray(farben) ? farben[i] : farben);
      for (const q of [A, B, C]) {
        this.p.push(...q);
        this.n.push(...N);
        this.f.push(...F);
        const e = q.map((v, j) => v - c[j]),
          l = Math.hypot(...e) || 1;
        this.a.push(...(rand ? e.map(v => (v / l) * rand * 1.35) : [0, 0, 0]));
      }
    });
  }
  // Fenster und Türen: Fläche knapp vor der Wand, ohne Kontur
  flaeche(q, m, farbe) {
    this.koerper(
      [
        [q[0], q[1], q[2]],
        [q[0], q[2], q[3]]
      ],
      m,
      farbe,
      0
    );
  }
  geo() {
    const g = new T.BufferGeometry();
    for (const [n, l] of [
      ["position", this.p],
      ["normal", this.n],
      ["farbe", this.f],
      ["aus", this.a]
    ])
      g.setAttribute(n, new T.Float32BufferAttribute(l, 3));
    return g;
  }
}
const quad = (a, b, c, d) => [
  [a, b, c],
  [a, c, d]
];
export function kasten(w, h, y0, y1) {
  const u = [
      [-w, y0, -h],
      [w, y0, -h],
      [w, y0, h],
      [-w, y0, h]
    ],
    o = u.map(q => [q[0], y1, q[2]]);
  return [...u.flatMap((_, i) => quad(u[i], u[(i + 1) % 4], o[(i + 1) % 4], o[i])), ...quad(...o)];
}
export function prisma(n, r, y0, y1, r2 = r, dreh = 0) {
  const t = [];
  for (let i = 0; i < n; i++) {
    const a = ((i + dreh) / n) * 6.28319,
      b = ((i + 1 + dreh) / n) * 6.28319,
      P = (w, z, y) => [Math.cos(w) * z, y, Math.sin(w) * z];
    t.push(...quad(P(a, r, y0), P(b, r, y0), P(b, r2, y1), P(a, r2, y1)), [[0, y1, 0], P(a, r2, y1), P(b, r2, y1)]);
  }
  return t;
}
const kugelGeo = new T.IcosahedronGeometry(1, 1).attributes.position;
export const kugel = (r, y) => {
  const t = [];
  for (let i = 0; i < kugelGeo.count; i += 3)
    t.push([0, 1, 2].map(j => [kugelGeo.getX(i + j) * r, y + kugelGeo.getY(i + j) * r * 1.08, kugelGeo.getZ(i + j) * r]));
  return t;
};
function haus(B, d, wand, dach, hoch, dachH) {
  const w = d.w / 2,
    h = d.h / 2,
    f = Math.max(2, w - h);
  B.koerper(kasten(w - 1.2, h - 1.2, 0, hoch), d, wand);
  const e = [
      [-w, hoch, -h],
      [w, hoch, -h],
      [w, hoch, h],
      [-w, hoch, h]
    ],
    L = [-f, hoch + dachH, 0],
    R = [f, hoch + dachH, 0];
  B.koerper([...quad(e[0], e[1], R, L), ...quad(e[2], e[3], L, R), [e[1], e[2], R], [e[3], e[0], L], ...quad(...e)], d, dach);
  const X = w - 0.8,
    Z = h - 0.8;
  for (const s of [-1, 1]) {
    for (let y = 5; y + 6 < hoch; y += 9)
      for (const x of [-0.55, 0, 0.55]) {
        const tuer = x === 0 && s > 0 && y === 5,
          a = tuer ? 0.4 : y,
          b = tuer ? 9 : y + 5.5,
          m = x * w;
        B.flaeche(
          [
            [m - 2, a, s * Z],
            [m + 2, a, s * Z],
            [m + 2, b, s * Z],
            [m - 2, b, s * Z]
          ],
          d,
          tuer ? "#7a4a2a" : "#3d5a73"
        );
      }
    for (let y = 5; y + 6 < hoch; y += 9)
      B.flaeche(
        [
          [s * X, y, -2.2],
          [s * X, y, 2.2],
          [s * X, y + 5.5, 2.2],
          [s * X, y + 5.5, -2.2]
        ],
        d,
        "#3d5a73"
      );
  }
}
function block(B, d) {
  const w = d.w / 2 - 0.8,
    h = d.h / 2 - 0.8,
    H = d.hoch;
  B.koerper(kasten(w, h, 0, H), d, ["#f3efe6", "#e9e2d2", "#fdeccb", "#dfe6ea"][Math.floor(d.z * 4)]);
  B.koerper(kasten(d.w / 2, d.h / 2, H, H + 2), d, d.f, 0.9);
  B.koerper(kasten(w * 0.3, h * 0.3, H + 2, H + 6), d, "#b9b2a6", 0.8);
  for (let y = 5; y + 6 < H; y += 9)
    for (const s of [-1, 1]) {
      for (const x of [-0.62, -0.2, 0.22, 0.64])
        B.flaeche(
          [
            [x * w - 1.8, y, s * (h + 0.4)],
            [x * w + 1.8, y, s * (h + 0.4)],
            [x * w + 1.8, y + 5, s * (h + 0.4)],
            [x * w - 1.8, y + 5, s * (h + 0.4)]
          ],
          d,
          "#4d6b80"
        );
      for (const x of [-0.45, 0.45])
        B.flaeche(
          [
            [s * (w + 0.4), y, x * h - 1.8],
            [s * (w + 0.4), y, x * h + 1.8],
            [s * (w + 0.4), y + 5, x * h + 1.8],
            [s * (w + 0.4), y + 5, x * h - 1.8]
          ],
          d,
          "#4d6b80"
        );
    }
}
export function turm(B, d) {
  B.koerper(prisma(8, 6, 0, 46, 5), d, "#fffaf0");
  B.koerper(prisma(8, 8, 46, 57, 11), d, "#8fc3e6");
  B.koerper(prisma(8, 12, 57, 60, 11), d, "#d8352a");
}
export function berg(B, d) {
  const R = [1, 0.74, 0.48, 0.24, 0.03].map(f => bergRand(d, f)),
    Y = [0, 0.4, 0.68, 0.88, 1].map(y => y * d.hoch),
    F = ["#cfc19b", "#bfae84", "#ad9b72", "#fbfaf5"],
    T3 = [],
    C = [];
  for (let s = 0; s < 4; s++)
    for (let i = 0; i < 9; i++) {
      const j = (i + 1) % 9,
        P = (r, k) => [R[r][k][0], Y[r], R[r][k][1]];
      T3.push(...quad(P(s, i), P(s, j), P(s + 1, j), P(s + 1, i)));
      C.push(F[s], F[s]);
    }
  B.koerper(T3, d, C, 1);
}
const WAND = ["#fff6e2", "#fdeccb", "#f3efe6", "#ffe3cf"];
function dingeGeo(t) {
  const B = new Bau();
  for (const d of dinge(t)) {
    if (d.aus) continue; // an seiner Stelle steht eine eigene Zeichnung
    if (d.o === "baum") {
      B.koerper(prisma(5, d.r * 0.2, 0, d.r), d, "#8a5a2b", 0.8);
      B.koerper(kugel(d.r * 1.02, d.r * 1.9), d, "#41c46a");
    } else if (d.o === "tanne") {
      const h = d.r * (3 + d.z * 0.8);
      B.koerper(prisma(5, d.r * 0.18, 0, h * 0.2), d, "#8a5a2b", 0.8);
      B.koerper(prisma(7, d.r * 1.05, h * 0.16, h * 0.62, d.r * 0.22), d, "#2c8549");
      B.koerper(prisma(7, d.r * 0.74, h * 0.5, h, 0.05, 0.5), d, "#339453");
    } else if (d.o === "beet") B.koerper(prisma(6, d.r, 0, 3), d, d.f, 0.7);
    else if (d.o === "haus") haus(B, d, WAND[Math.floor(d.z * 4)], d.f, d.z > 0.6 ? 23 : 14, 10);
    else if (d.o === "stadt") block(B, d);
    else if (d.o === "berg") berg(B, d);
    else if (d.o === "kiste") {
      const g = Math.min(d.w, d.h, d.y1 - d.y0);
      B.koerper(kasten(d.w / 2, d.h / 2, d.y0, d.y1), d, d.f, g < 3 ? 0.5 : 0.9);
      if (d.streif) {
        const q = d.h > d.w,
          L = Math.max(d.w, d.h);
        for (let i = -L / 2 + 5; i < L / 2 - 2; i += 9)
          B.koerper(
            kasten(q ? d.w / 2 + 0.2 : 2.2, q ? 2.2 : d.h / 2 + 0.2, d.y0 - 0.2, d.y1 + 0.2).map(z =>
              z.map(p => (q ? [p[0], p[1], p[2] + i] : [p[0] + i, p[1], p[2]]))
            ),
            d,
            d.f === "#ffd23a" ? "#1d1d1d" : "#ffffff",
            0
          );
      }
    } else if (d.k === "T") turm(B, d);
    else {
      haus(B, d, "#fffaf0", d.f, 20, 11);
      if (d.k === "d" || d.k === "G" || d.k === "g") {
        const kirche = d.k === "d",
          m = { ...d, x: d.x - Math.cos(d.a) * d.w * 0.32, y: d.y - Math.sin(d.a) * d.w * 0.32 };
        B.koerper(kasten(5, 5, 18, 42), m, "#fffaf0");
        B.koerper(prisma(4, 8.4, 42, kirche ? 62 : 50, 0.05, 0.5), m, kirche ? "#d8352a" : "#6b7a86");
      }
    }
  }
  return B.p.length ? B.geo() : null;
}
// Grundfläche mit UV auf das Teilbild, dazu ein Papierrand nach unten
const grundGeos = {};
function grundGeo(n) {
  if (grundGeos[n]) return grundGeos[n];
  const E = ecken(n),
    p = [],
    uv = [],
    q = [],
    c = [];
  for (let i = 0; i < n; i++) {
    const a = E[i],
      b = E[(i + 1) % n];
    for (const z of [[0, 0], b, a]) {
      p.push(z[0], 0, z[1]);
      uv.push(0.5 + z[0] / 180, 0.5 - z[1] / 180);
    }
    const seite = (y0, y1, f) => {
      for (const [z, y] of [
        [a, y0],
        [b, y1],
        [a, y1],
        [a, y0],
        [b, y0],
        [b, y1]
      ]) {
        q.push(z[0], y, z[1]);
        c.push(...f);
      }
    };
    seite(-11, -0.9, [0.93, 0.9, 0.82]);
    seite(-12.4, -11, [0.114, 0.114, 0.114]);
    seite(-0.9, 0, [0.114, 0.114, 0.114]);
  }
  const oben = new T.BufferGeometry();
  oben.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  oben.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  const seite = new T.BufferGeometry();
  seite.setAttribute("position", new T.Float32BufferAttribute(q, 3));
  seite.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  return (grundGeos[n] = { oben, seite });
}
// Farben 1:1: erst beim Öffnen umstellen, sonst ändern sich im gleichen Spiel die Farben des Cockpits
let mSeite = null;

export class Welt {
  constructor(canvas, nachBild) {
    this.nachBild = nachBild;
    T.ColorManagement.enabled = false;
    // Beim Verlassen zurückstellen, sonst sehen die anderen 3D-Ansichten im gleichen Spiel blass aus
    addEventListener("hashchange", () => (T.ColorManagement.enabled = true), { once: true });
    mSeite ||= new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
    this.r = new T.WebGLRenderer({ canvas, antialias: true, stencil: true });
    this.r.outputColorSpace = T.LinearSRGBColorSpace;
    this.dichte = Math.min(2.5, window.devicePixelRatio || 1);
    this.r.setPixelRatio(this.dichte);
    this.s = new T.Scene();
    this.s.background = new T.Color("#ffffff");
    this.k = new T.PerspectiveCamera(28, 1, 20, 20000);
    this.x = 0;
    this.z = 0;
    this.d = 1500;
    this.yaw = 0;
    this.kipp = 0;
    this.zielKipp = 0;
    this.zielYaw = 0;
    this.schraeg = 0.98;
    this.teile = new Map();
    this.plaetze = [];
    this.anim = new Set();
    this.bild = 0;
    this.aniso = Math.min(4, this.r.capabilities.getMaxAnisotropy());
    canvas.addEventListener("webglcontextrestored", () => {
      this.g3 = undefined;
      this.neu();
    });
    canvas.addEventListener("webglcontextlost", e => e.preventDefault());
  }
  groesse(w, h) {
    if (this.h && !this.anim.size) this.d *= h / this.h;
    /* Massstab bleibt, wenn das Bedienfeld grösser wird */ this.w = w;
    this.h = h;
    this.r.setSize(w, h, false);
    this.k.aspect = w / h;
    this.k.updateProjectionMatrix();
    this.neu();
  }
  // still: es hat sich nichts geändert, die Zeichnung wird nur noch ruhiger
  neu(still) {
    if (still !== true) this.anders = true;
    if (!this.bild)
      this.bild = requestAnimationFrame(t => {
        this.bild = 0;
        const a = this.anders;
        this.anders = false;
        this.male(t, a);
      });
  }
  // Die gezeichnete 3D-Welt entsteht erst, wenn jemand sie anschaut
  zeichnung() {
    if (this.g3 === undefined)
      try {
        this.g3 = new Gezeichnet(this);
      } catch (e) {
        console.warn(e);
        this.g3 = null;
      }
    return this.g3;
  }
  bewege(dauer, f, ende) {
    const a = { t0: performance.now(), dauer, f, ende };
    this.anim.add(a);
    f(0);
    this.neu();
    return a;
  }
  male(t = performance.now(), anders = true) {
    for (const a of [...this.anim]) {
      const s = Math.max(0, Math.min(1, (t - a.t0) / a.dauer));
      a.f(s * s * (3 - 2 * s));
      if (s >= 1) {
        this.anim.delete(a);
        a.ende && a.ende();
      }
    }
    const c = Math.cos(this.kipp),
      s = Math.sin(this.kipp),
      sy = Math.sin(this.yaw),
      cy = Math.cos(this.yaw);
    this.k.position.set(this.x + this.d * s * sy, this.d * c, this.z + this.d * s * cy);
    this.k.up.set(-sy * c, s, -cy * c);
    this.k.lookAt(this.x, 0, this.z);
    this.k.updateMatrixWorld();
    uH.value = Math.min(1, this.kipp / this.schraeg);
    const drei = uH.value > 0.02;
    for (const g of this.teile.values()) if (g.userData.d) g.userData.d.visible = drei;
    this.vorBild && this.vorBild(uH.value);
    const g3 = drei && this.zeichnung();
    if (this.g3) this.g3.scharf(drei);
    let weiter = false;
    if (g3) weiter = g3.male(anders);
    else {
      this.r.setRenderTarget(null);
      this.r.render(this.s, this.k);
    }
    anders && this.nachBild && this.nachBild();
    if (this.anim.size) this.neu();
    else if (weiter) this.neu(true);
  }
  ansicht(drei) {
    const a = this.kipp,
      y = this.yaw,
      b = drei ? this.schraeg : 0;
    this.drei = drei;
    // zuerst aufbauen, dann kippen: sonst springt die Bewegung
    if (drei && this.zeichnung()) this.g3.gleiche();
    this.bewege(650, s => {
      this.kipp = a + (b - a) * s;
      if (!drei) this.yaw = y * (1 - s);
    });
  }
  schirm(x, y, z) {
    const v = new T.Vector3(x, y * uH.value, z).project(this.k);
    return [((v.x + 1) / 2) * this.w, ((1 - v.y) / 2) * this.h];
  }
  boden(px, py) {
    const v = new T.Vector3((px / this.w) * 2 - 1, 1 - (py / this.h) * 2, 0.5).unproject(this.k).sub(this.k.position);
    if (v.y > -1e-6) return null;
    const s = -this.k.position.y / v.y;
    return [this.k.position.x + v.x * s, this.k.position.z + v.z * s];
  }
  gruppe(n, t) {
    const g = new T.Group(),
      G = grundGeo(n);
    const tx = new T.CanvasTexture(teilBild(t, 384));
    tx.anisotropy = this.aniso;
    g.add(new T.Mesh(G.oben, new T.MeshBasicMaterial({ map: tx })), new T.Mesh(G.seite, mSeite));
    const geo = dingeGeo(t);
    if (geo) {
      const d = new T.Group();
      const s = new T.Mesh(geo, mSchatten);
      s.renderOrder = 1;
      d.add(new T.Mesh(geo, mRand), new T.Mesh(geo, mFarbe), s);
      g.add(d);
      g.userData.d = d;
    }
    g.userData.n = n;
    g.userData.t = t;
    g.userData.weg = () => {
      tx.dispose();
      g.children[0].material.dispose();
      geo && geo.dispose();
    };
    return g;
  }
  setze(n, p, fallen) {
    const k = p.q + "," + p.r;
    if (this.teile.has(k)) return;
    const g = this.gruppe(n, p.t),
      [x, z] = mitte(n, p.q, p.r);
    g.position.set(x, 0, z);
    g.rotation.y = (-p.rot * 2 * Math.PI) / n;
    this.s.add(g);
    this.teile.set(k, g);
    if (fallen)
      this.bewege(230, s => {
        g.position.y = 26 * (1 - s) * (0.15 + uH.value);
      });
  }
  nimm(k) {
    const g = this.teile.get(k);
    if (g) {
      this.s.remove(g);
      g.userData.weg();
      this.teile.delete(k);
    }
  }
  leeren() {
    for (const k of [...this.teile.keys()]) this.nimm(k);
    this.waehle(6);
    this.zeigePlaetze(6, []);
  }
  zeigePlaetze(n, l) {
    for (const m of this.plaetze) this.s.remove(m);
    this.plaetze = [];
    this.pm ||= {};
    const mat = ja =>
      (this.pm[n + "" + ja] ||= (() => {
        const cv = document.createElement("canvas");
        cv.width = cv.height = 192;
        const c = cv.getContext("2d");
        c.scale(192 / 180, 192 / 180);
        c.translate(HALB, HALB);
        c.fillStyle = ja ? "#fffaea" : "#fbfbfa";
        c.fillRect(-HALB, -HALB, 180, 180);
        c.beginPath();
        ecken(n, 70).forEach(p => c.lineTo(...p));
        c.closePath();
        c.fillStyle = ja ? "#fff1b8" : "#f4f4f2";
        c.fill();
        c.lineWidth = ja ? 2.6 : 1.4;
        c.setLineDash([9, 7]);
        c.strokeStyle = ja ? "#b88a00" : "#c9c9c4";
        c.stroke();
        if (ja) {
          c.setLineDash([]);
          c.lineWidth = 6;
          c.lineCap = "round";
          c.beginPath();
          c.moveTo(-15, 0);
          c.lineTo(15, 0);
          c.moveTo(0, -15);
          c.lineTo(0, 15);
          c.stroke();
        }
        const tx = new T.CanvasTexture(cv);
        tx.anisotropy = this.aniso;
        return new T.MeshBasicMaterial({ map: tx });
      })());
    for (const [q, r, ja] of l) {
      const m = new T.Mesh(grundGeo(n).oben, mat(ja)),
        [x, z] = mitte(n, q, r);
      m.position.set(x, -7, z);
      this.s.add(m);
      this.plaetze.push(m);
    }
    this.neu();
  }
  // Rahmen um das gewählte Feld
  waehle(n, q, r) {
    if (this.rahmen) this.s.remove(this.rahmen);
    this.rahmen = null;
    if (q !== undefined) {
      this.rg ||= {};
      const g = (this.rg[n] ||= (() => {
        const I = ecken(n, 69),
          A = ecken(n, 76),
          p = [];
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          for (const v of [I[i], A[i], A[j], I[i], A[j], I[j]]) p.push(v[0], 0, v[1]);
        }
        const b = new T.BufferGeometry();
        b.setAttribute("position", new T.Float32BufferAttribute(p, 3));
        return b;
      })());
      const [x, z] = mitte(n, q, r);
      this.rahmen = new T.Mesh(g, (this.rm ||= new T.MeshBasicMaterial({ color: "#ff7a1a", side: T.DoubleSide })));
      this.rahmen.position.set(x, 1.2, z);
      this.rahmen.renderOrder = 2;
      this.s.add(this.rahmen);
    }
    this.neu();
  }
}
