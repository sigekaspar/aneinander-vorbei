// Fahrzeuge, Fahrwege und Markierungen auf der Landschaft zeichnen (Draufsicht und 3D mit denselben Modellen).
import * as T from "three";
import { fahrzeug3d, fahrzeugTeil3d } from "../fahrzeuge3d.js";
import { FAHRZEUGE, verdeckt } from "./fahrt.js";
import { ecken } from "./zeichnen.js";
import { mitte } from "./regeln.js";
import { flachesBild, hole } from "./bilder.js";
const MODELL = {
  velo: ["velo"],
  toeff: ["töff"],
  auto: ["auto"],
  taxi: ["auto"],
  pizza: ["pizza"],
  polizei: ["polizei"],
  ambulanz: ["ambulanz"],
  feuerwehr: ["feuerwehr"],
  kleinbus: ["kleinbus"],
  lastwagen: ["lastwagen"],
  bus: ["bus"],
  boot: ["schiff", ""],
  frachter: ["schiff", "kies"],
  faehre: ["schiff", "faehre"],
  container: ["schiff", "ozean"],
  jet: ["flugzeug", "jet"],
  propeller: ["flugzeug", "propeller"],
  gross: ["flugzeug", "fracht"]
};
// Einsatzfahrzeuge und Taxi haben ihre eigene Farbe, nicht die der Person
const DIENST = { polizei: "#2f6fd8", feuerwehr: "#e8352b", ambulanz: "#e5372a", taxi: "#ffd23a" };
const HOCH = 95; // Flughöhe in der 3D-Ansicht
const flach = (farbe, opacity = 1) =>
  new T.MeshBasicMaterial({ color: farbe, transparent: opacity < 1, opacity, side: T.DoubleSide, depthWrite: false });
let mSchatten, mWahl;
function platte(l, w, r) {
  const s = new T.Shape(),
    x = l / 2,
    y = w / 2;
  r = Math.min(r, x, y);
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y);
  s.quadraticCurveTo(x, -y, x, -y + r);
  s.lineTo(x, y - r);
  s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y);
  s.quadraticCurveTo(-x, y, -x, y - r);
  s.lineTo(-x, -y + r);
  s.quadraticCurveTo(-x, -y, -x + r, -y);
  const g = new T.ShapeGeometry(s, 4);
  g.rotateX(-Math.PI / 2);
  return g;
}
// Einfache Modelle für die Draufsicht, die es sonst nicht gibt: [Form, Farbe ("" = Farbe der Person), Mitte x y z, Grösse x y z]
const EIGEN = {
  segelboot: [
    ["ei", "", 0, 3, 0, 34, 7, 12],
    ["ei", "#e3c08a", -1, 5.4, 0, 27, 4, 8],
    ["rund", "#7a4a2a", 3, 16, 0, 1.4, 24, 1.4],
    ["segel", "#ffffff", 3, 7, 0, -17, 21, 4],
    ["segel", "#ffe9c7", 4, 7, 0, 11, 17, -3]
  ],
  paddelboot: [
    ["ei", "", 0, 2, 0, 24, 5, 7],
    ["ei", "#5b4630", 0, 3.4, 0, 14, 4, 4.4],
    ["ei", "#f0c7a0", -1, 8, 0, 4, 4, 4],
    ["kiste", "#d9b27a", 2, 6, 0, 1.4, 1, 16]
  ],
  kontroll: [
    ["ei", "", 0, 3, 0, 32, 7, 11],
    ["ei", "#ffffff", 1, 5.4, 0, 25, 4, 7.4],
    ["kiste", "#ffffff", -2, 9, 0, 11, 6, 6.4],
    ["kiste", "#a9d8f2", 2.6, 10, 0, 2.4, 3.6, 6.8],
    ["kiste", "#2f6fd8", -3, 13, 0, 3, 2, 5]
  ],
  helikopter: [
    ["ei", "", 4, 9, 0, 22, 13, 13],
    ["ei", "#a9d8f2", 10, 10, 0, 11, 9, 10],
    ["kiste", "", -12, 11, 0, 20, 2.6, 2.6],
    ["kiste", "#ffffff", -21, 13, 0, 4, 8, 1.4],
    ["kiste", "#555555", 4, 1, 5, 20, 1.2, 1.4],
    ["kiste", "#555555", 4, 1, -5, 20, 1.2, 1.4],
    ["kiste", "#3b3f45", 3, 17.5, 0, 34, 0.8, 2.4],
    ["kiste", "#3b3f45", 3, 17.5, 0, 2.4, 0.8, 26]
  ],
  zeppelin: [
    ["ei", "", 0, 22, 0, 90, 27, 27],
    ["ei", "#ffffff", 0, 22, 0, 90.5, 8, 27.4],
    ["kiste", "#e9e4d6", 6, 5, 0, 22, 7, 8],
    ["kiste", "", -38, 22, 0, 13, 1.6, 27],
    ["kiste", "", -38, 22, 0, 13, 26, 1.6]
  ]
};
function eigen(L, farbe) {
  const g = new T.Group();
  for (const [f, c, x, y, z, l, h, w] of L) {
    let geo;
    if (f === "segel") {
      const s = new T.Shape();
      s.moveTo(0, 0);
      s.lineTo(l, 0);
      s.lineTo(0, h);
      geo = new T.ShapeGeometry(s);
      geo.rotateX(w * 0.17); // zur Seite geneigt, damit man es auch von oben sieht
    } else {
      geo =
        f === "ei" ? new T.SphereGeometry(0.5, 20, 14) : f === "rund" ? new T.CylinderGeometry(0.5, 0.5, 1, 8) : new T.BoxGeometry(1, 1, 1);
      geo.scale(l, h, w);
    }
    const m = new T.Mesh(geo, new T.MeshLambertMaterial({ color: c || farbe, side: T.DoubleSide }));
    m.position.set(x, y, z);
    if (f !== "segel") m.add(new T.LineSegments(new T.EdgesGeometry(geo, 35), new T.LineBasicMaterial({ color: "#1d1d1d" })));
    g.add(m);
  }
  return g;
}
export class Flotte {
  constructor(W) {
    mSchatten ||= flach("#1a1f29", 0.22);
    mWahl ||= flach("#ff7a1a");
    this.W = W;
    W.flotte = this;
    this.fz = new Map();
    this.g = new T.Group();
    this.wege = new T.Group();
    W.s.add(this.g, this.wege);
    const l = new T.DirectionalLight("#ffffff", 1.55);
    l.position.set(-0.5, 1, 0.45);
    W.s.add(l, new T.AmbientLight("#ffffff", 2.15));
    W.r.localClippingEnabled = true;
    W.vorBild = h => {
      if (W.ereignis) for (const f of W.ereignis.da.values()) f.m.scale.y = 0.35 + 0.65 * h; // von oben gesehen flacher
      for (const f of this.fz.values())
        for (const w of f.wagen) {
          w.m.scale.y = w.sy * (0.3 + 0.7 * h);
          w.m.position.y = 0.8 + w.hoch * HOCH * h;
        }
    };
  }
  leeren() {
    for (const f of this.fz.values())
      for (const w of f.wagen) {
        w.m.traverse(o => {
          if (o.isMesh || o.isLineSegments) {
            o.geometry.dispose();
            o.material.dispose();
          }
        });
        w.schatten.geometry.dispose();
        w.rahmen.geometry.dispose();
      }
    this.fz.clear();
    this.g.clear();
    this.zeigeWege([]);
  }
  dazu(x) {
    const F = FAHRZEUGE[x.art],
      n = F.wagen || 1,
      l = F.L / n,
      wagen = [];
    for (let i = 0; i < n; i++) {
      const roh =
        x.art === "bus"
          ? fahrzeugTeil3d("gelenkbus", { W: F.W, line: String(x.linie || x.nr + 1) }, x.farbe, l, i === 0, i === n - 1)
          : F.z === "G"
            ? fahrzeugTeil3d("zug", { W: F.W, label: x.art === "gueterzug" ? "güter" : "" }, x.farbe, l - 2, i === 0, i === n - 1)
            : EIGEN[x.art]
              ? eigen(EIGEN[x.art], x.farbe)
              : fahrzeug3d(MODELL[x.art][0], { L: F.L, W: F.W, label: MODELL[x.art][1], line: "" }, DIENST[x.art] || x.farbe, x.nr);
      const b = new T.Box3().setFromObject(roh),
        sx = Math.min(1.1, (l - (n > 1 ? 1 : 0)) / (b.max.x - b.min.x)),
        sz = Math.min(1.1, F.W / (b.max.z - b.min.z)),
        m = new T.Group();
      roh.scale.set(sx, (sx + sz) / 2, sz);
      roh.position.set(-((b.max.x + b.min.x) / 2) * sx, -b.min.y * ((sx + sz) / 2), -((b.max.z + b.min.z) / 2) * sz);
      const planes = [new T.Plane(new T.Vector3(1, 0, 0), 1e6), new T.Plane(new T.Vector3(-1, 0, 0), 1e6)];
      m.add(roh);
      // Eigene Zeichnung statt des Modells: ein Bild über alle Glieder, bei Zügen eines pro Wagen
      if (x.bild && hole(x.bild.k)) {
        roh.visible = false;
        if (!i || F.z === "G") {
          const b = flachesBild(x.bild, F.z === "G" ? l - 2 : F.L, F.W, () => this.W.neu(), planes);
          if (F.z !== "G") b.position.x = -(F.L - l) / 2;
          m.add(b);
        }
      }
      roh.traverse(o => {
        if (o.isMesh || o.isLineSegments) {
          o.material = o.material.clone();
          o.material.clippingPlanes = planes;
          o.material.clipIntersection = true;
        }
      });
      const schatten = new T.Mesh(platte(l * (F.z === "P" ? 0.8 : 1), F.z === "P" ? F.W * 0.35 : F.W, 4), mSchatten.clone()),
        rahmen = new T.Mesh(platte(l + 9, F.W + 9, 7), mWahl.clone());
      schatten.material.clippingPlanes = rahmen.material.clippingPlanes = planes;
      schatten.material.clipIntersection = rahmen.material.clipIntersection = true;
      schatten.renderOrder = 4;
      rahmen.renderOrder = 3;
      rahmen.visible = false;
      this.g.add(m, schatten, rahmen);
      wagen.push({ m, schatten, rahmen, planes, hoch: 0, sy: 1 });
    }
    this.fz.set(x.nr, { x, wagen, z: F.z });
  }
  stelle(S, nr, K) {
    const f = this.fz.get(nr);
    if (!f) return;
    f.wagen.forEach((w, i) => {
      const k = K && K[i];
      w.m.visible = w.schatten.visible = !!k;
      if (!k) {
        w.rahmen.visible = false;
        return;
      }
      w.hoch = k.hoch;
      w.m.position.x = k.x;
      w.m.position.z = k.y;
      w.m.rotation.y = -k.a;
      const off = f.z === "P" ? k.hoch : 0;
      w.schatten.position.set(k.x + 1.8 + off * 26, 0.5, k.y + 1.4 + off * 20);
      w.rahmen.position.set(k.x, 0.35, k.y);
      w.schatten.rotation.y = w.rahmen.rotation.y = -k.a;
      let v = null;
      for (const s of new Set(k.seg)) v ||= verdeckt(S, s, f.z);
      for (let j = 0; j < 2; j++) {
        const p = w.planes[j];
        if (!v) {
          p.constant = 1e6;
          continue;
        }
        const a = v.a + (v.quer ? Math.PI / 2 : 0),
          d = j ? -1 : 1,
          ux = Math.cos(a) * d,
          uz = Math.sin(a) * d;
        p.normal.set(ux, 0, uz);
        p.constant = -(ux * v.x + uz * v.y) - v.halb;
      }
    });
  }
  waehle(nr) {
    for (const [n, f] of this.fz) for (const w of f.wagen) w.rahmen.visible = n === nr && w.m.visible;
  }
  // wege: [{p:[{x,y}], farbe, breit, punkte:[{x,y}]}], felder: [{n,q,r,farbe}]
  zeigeWege(L, felder = []) {
    this.wege.traverse(o => {
      if (o.isMesh) {
        o.geometry.dispose();
        o.material.dispose();
      }
    });
    this.wege.clear();
    const neu = (pos, farbe, y, ordnung, op = 1) => {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      const m = new T.Mesh(g, flach(farbe, op));
      m.position.y = y;
      m.renderOrder = ordnung;
      this.wege.add(m);
    };
    for (const w of L) {
      const band = (b, farbe, y, o) => {
        const pos = [],
          N = w.p.length;
        for (let i = 0; i < N - 1; i++) {
          const a = w.p[i],
            c = w.p[i + 1],
            r = j => {
              const u = w.p[Math.max(0, j - 1)],
                v = w.p[Math.min(N - 1, j + 1)],
                l = Math.hypot(v.x - u.x, v.y - u.y) || 1;
              return [(-(v.y - u.y) / l) * b, ((v.x - u.x) / l) * b];
            },
            [ax, ay] = r(i),
            [cx, cy] = r(i + 1);
          for (const q of [
            [a.x + ax, a.y + ay],
            [c.x + cx, c.y + cy],
            [a.x - ax, a.y - ay],
            [a.x - ax, a.y - ay],
            [c.x + cx, c.y + cy],
            [c.x - cx, c.y - cy]
          ])
            pos.push(q[0], 0, q[1]);
        }
        neu(pos, farbe, y, o);
      };
      const kreise = (P, r, farbe, y, o) => {
        const pos = [];
        for (const p of P)
          for (let i = 0; i < 14; i++) {
            const a = (i / 14) * 6.2832,
              b = ((i + 1) / 14) * 6.2832;
            pos.push(p.x, 0, p.y, p.x + Math.cos(a) * r, 0, p.y + Math.sin(a) * r, p.x + Math.cos(b) * r, 0, p.y + Math.sin(b) * r);
          }
        if (pos.length) neu(pos, farbe, y, o);
      };
      if (w.p.length > 1) {
        band(w.breit + 1.4, "#1d1d1d", 0.6, 5);
        band(w.breit, w.farbe, 0.7, 6);
      }
      if (w.punkte) {
        kreise(w.punkte, w.breit + 3.2, "#1d1d1d", 0.8, 7);
        kreise(w.punkte, w.breit + 1.8, "#ffffff", 0.9, 8);
      }
      if (w.ende) {
        kreise([w.ende], w.breit + 7, "#1d1d1d", 1, 9);
        kreise([w.ende], w.breit + 5.4, w.farbe, 1.1, 10);
      }
    }
    for (const f of felder) {
      const E = ecken(f.n, 70),
        [x, z] = mitte(f.n, f.q, f.r),
        pos = [];
      for (let i = 0; i < f.n; i++) {
        const a = E[i],
          b = E[(i + 1) % f.n];
        pos.push(x, 0, z, x + a[0], 0, z + a[1], x + b[0], 0, z + b[1]);
      }
      neu(pos, f.farbe, 0.3, 2, 0.3);
    }
    this.W.neu();
  }
}
