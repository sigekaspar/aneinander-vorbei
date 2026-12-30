// Zeichnet, was auf der Strasse geschieht (ereignis.js): Unfall, Brand, Absperrung, Steine, offene Brücke, Stopptafeln.
// Jedes Bild ist eine Liste einfacher Stücke in mm (x entlang der Strasse, z quer dazu). Die Draufsicht und die gezeichnete
// 3D-Welt (gezeichnet.js) bauen beide daraus ihre Modelle.
import * as T from "three";
import { fahrzeug3d } from "../fahrzeuge3d.js";
import * as Anl from "./anlagen.js";
import * as Ev from "./ereignis.js";
import { mitte } from "./regeln.js";
import { wege } from "./zeichnen.js";
const ROT = "#e5372a",
  WEISS = "#ffffff";
// Rot-weisse Latte quer über die Strasse
const latte = (x, w) => {
  const n = Math.max(4, Math.round(w / 9)),
    b = w / n;
  return [
    ...Array.from({ length: n }, (_, i) => ({ f: "kiste", c: i % 2 ? WEISS : ROT, x, y: 9, z: -w / 2 + (i + 0.5) * b, l: 4, h: 5, w: b })),
    ...[-1, 1].map(s => ({ f: "kiste", c: "#3b3f45", x, y: 4, z: s * (w / 2 - 5), l: 5, h: 8, w: 3 }))
  ];
};
const huetchen = (x, z) => ({ f: "kegel", c: "#ff7a1a", x, y: 0, z, r: 3.4, h: 9 });
export function stuecke(art, l, w) {
  const q = w / 4,
    ecken = [-1, 1].flatMap(a => [-1, 1].map(b => huetchen((a * l) / 2, b * (w / 2 - 5))));
  return {
    unfall: () => [
      { f: "auto", c: "#4a90c2", x: -9, z: -q * 0.7, a: 0.55 },
      { f: "auto", c: "#c9a23a", x: 10, z: q * 0.8, a: 2.5 },
      ...ecken
    ],
    brand: () => [
      { f: "auto", c: "#6b6f75", x: 0, z: 0, a: 0.25 },
      ...[
        [-11, -3, 7, 25],
        [0, 3, 9, 34],
        [11, -2, 6, 21]
      ].flatMap(([x, z, r, h]) => [
        { f: "kegel", c: "#ff7a1a", x, y: 8, z, r, h, hell: 1 },
        { f: "kegel", c: "#ffd23a", x: x + 1, y: 9, z: z + r * 0.75, r: r * 0.5, h: h * 0.6, hell: 1 }
      ]),
      ...ecken
    ],
    verletzt: () => [{ f: "velo", c: "#35b864", x: -7, z: -q * 0.5, a: 0.9 }, { f: "liegt", c: "#3a8fff", x: 9, z: q * 0.5 }, ...ecken],
    gesperrt: () => [...latte(-l / 2 + 3, w), ...latte(l / 2 - 3, w)],
    fels: () =>
      [
        [-9, -0.7, 9],
        [6, -0.25, 12],
        [-4, 0.35, 10],
        [11, 0.75, 7],
        [-14, 0.1, 5]
      ].map(([x, z, r], i) => ({ f: "stein", c: i % 2 ? "#a7a196" : "#8d877c", x, z: (z * w) / 2, r })),
    leute: () =>
      [
        [-7, -0.72, ROT],
        [5, -0.3, "#2f6fd8"],
        [-5, 0.12, "#35b864"],
        [6, 0.55, "#ffd23a"],
        [-8, 0.8, "#a777ff"]
      ].map(([x, z, c], i) => ({ f: "mensch", c, x, z: (z * w) / 2, a: i % 2 ? Math.PI / 2 : -Math.PI / 2 })),
    bruecke: () => [
      ...latte(-l / 2 + 4, w),
      ...latte(l / 2 - 4, w),
      ...[-1, 1].map(s => ({ f: "klappe", c: "#b98a5a", x: s * (l / 2 - 9), z: 0, l: l / 2 - 12, w: w - 3, s }))
    ],
    // Baum auf dem Gleis
    gleis: () => [
      { f: "kiste", c: "#7a4a2a", x: 0, y: 4, z: -6, l: 6, h: 6, w: w + 14 },
      ...[
        [0, 1, 11],
        [-8, 0.75, 9],
        [8, 0.7, 9],
        [1, 0.45, 8]
      ].map(([x, z, r]) => ({ f: "stein", laub: 1, c: "#5f9a4c", x, z: (z * w) / 2, r }))
    ],
    treibholz: () =>
      [
        [-12, -0.7, 26, 4],
        [6, -0.35, 5, 18],
        [-5, 0.05, 24, 5],
        [10, 0.4, 4, 17],
        [-10, 0.7, 22, 4]
      ].map(([x, z, l, b]) => ({ f: "kiste", c: "#8a5a34", x, y: 2, z: (z * w) / 2, l, h: 4, w: b })),
    niedrig: () =>
      [
        [-34, -0.75, 13],
        [-10, 0.8, 15],
        [14, -0.8, 14],
        [36, 0.7, 12],
        [2, 0.1, 6]
      ].map(([x, z, r]) => ({ f: "stein", c: "#dcc48e", x, z: (z * w) / 2, r })),
    schnee: () => [
      { f: "platte", c: WEISS, x: 0, z: 0, l, w: w - 6 },
      { f: "auto", c: "#ff8a1a", x: 4, z: -q * 0.6, a: 0 },
      { f: "kiste", c: "#ffd23a", x: 30, y: 5, z: -q * 0.6, l: 4, h: 9, w: 30 },
      ...ecken
    ],
    gewitter: () => [
      ...[
        [-34, -24, 26],
        [2, -34, 30],
        [34, -14, 26],
        [-20, 18, 30],
        [18, 24, 32]
      ].map(([x, z, r], i) => ({ f: "wolke", c: i % 2 ? "#6b7380" : "#565e6b", x, y: 88, z, r, dicht: 0.72 })),
      { f: "kegel", c: "#ffd23a", x: -4, y: 34, z: 0, r: 5, h: 36, hell: 1 },
      { f: "kegel", c: "#ffd23a", x: 26, y: 36, z: 30, r: 4, h: 32, hell: 1 }
    ],
    nebel: () =>
      [
        [-42, -26, 28],
        [-6, -34, 32],
        [38, -20, 28],
        [-30, 24, 32],
        [14, 20, 34],
        [46, 28, 24]
      ].map(([x, z, r]) => ({ f: "wolke", c: "#eef2f4", x, y: 16, z, r, dicht: 0.5 }))
  }[art]();
}
// Stopptafel an einem Arm: Linie auf der rechten Spur und Tafel am rechten Rand (x zeigt vom Rand zur Mitte)
export const stopp = b => [
  { f: "platte", c: WEISS, x: 4, z: b / 4, l: 5, w: b / 2 - 3 },
  { f: "tafel", c: "#cf2f2a", x: 4, z: b / 2 + 9 }
];
const L = c => new T.MeshLambertMaterial({ color: c }),
  H = c => new T.MeshBasicMaterial({ color: c }),
  achteck = r => {
    const s = new T.Shape();
    for (let i = 0; i < 8; i++)
      s[i ? "lineTo" : "moveTo"](Math.cos(((i + 0.5) * Math.PI) / 4) * r, Math.sin(((i + 0.5) * Math.PI) / 4) * r);
    return new T.ShapeGeometry(s);
  };
let mLinie, bildStopp;
export function stoppBild() {
  if (bildStopp) return bildStopp;
  const c = document.createElement("canvas"),
    x = c.getContext("2d");
  c.width = c.height = 128;
  x.beginPath();
  for (let i = 0; i < 8; i++) x.lineTo(64 + Math.cos(((i + 0.5) * Math.PI) / 4) * 62, 64 + Math.sin(((i + 0.5) * Math.PI) / 4) * 62);
  x.closePath();
  x.fillStyle = "#cf2f2a";
  x.fill();
  x.lineWidth = 5;
  x.strokeStyle = "#fff";
  x.stroke();
  x.fillStyle = "#fff";
  x.font = "bold 40px Arial";
  x.textAlign = "center";
  x.fillText("STOP", 64, 79);
  return (bildStopp = c);
}
// Einfaches Modell für die Draufsicht
function modell(liste, drehung) {
  const g = new T.Group(),
    rein = (geo, m, o, y, rand = 1) => {
      const k = new T.Mesh(geo, m);
      k.position.set(o.x, y, o.z);
      if (rand) k.add(new T.LineSegments(new T.EdgesGeometry(geo, 30), (mLinie ||= new T.LineBasicMaterial({ color: "#1d1d1d" }))));
      g.add(k);
      return k;
    };
  for (const o of liste) {
    if (o.f === "kiste") rein(new T.BoxGeometry(o.l, o.h, o.w), L(o.c), o, o.y);
    else if (o.f === "kegel") rein(new T.ConeGeometry(o.r, o.h, 10), (o.hell ? H : L)(o.c), o, o.y + o.h / 2, 0);
    else if (o.f === "stein") {
      const k = rein(new T.DodecahedronGeometry(o.r), L(o.c), o, o.r * 0.6);
      k.rotation.set(o.r, o.x, 0);
    } else if (o.f === "platte") rein(new T.BoxGeometry(o.l, 0.6, o.w), H(o.c), o, 0.6);
    else if (o.f === "klappe") {
      const k = rein(new T.BoxGeometry(o.l, 3, o.w).translate((-o.s * o.l) / 2, 0, 0), L(o.c), o, 3);
      k.rotation.z = -o.s * 0.75;
    } else if (o.f === "tafel") {
      const m = new T.MeshBasicMaterial({ map: new T.CanvasTexture(stoppBild()), transparent: true, side: T.DoubleSide }),
        k = rein(new T.PlaneGeometry(19, 19), m, o, 14, 0);
      // liegt flach, damit man sie von oben lesen kann, und immer aufrecht
      k.rotation.set(-Math.PI / 2, 0, drehung);
    } else if (o.f === "wolke") {
      const m = new T.MeshBasicMaterial({ color: o.c, transparent: true, opacity: o.dicht * 0.8, depthWrite: false }),
        k = rein(new T.SphereGeometry(o.r, 16, 10).scale(1, 0.4, 1), m, o, o.y, 0);
      k.renderOrder = 12;
    } else if (o.f === "mensch" || o.f === "liegt") {
      const p = new T.Group(),
        leib = new T.Mesh(new T.CylinderGeometry(3.4, 4, 13, 10), L(o.c)),
        kopf = new T.Mesh(new T.SphereGeometry(3.4, 10, 8), L("#f0c7a0"));
      leib.position.y = 6.5;
      kopf.position.y = 15.5;
      p.add(leib, kopf);
      p.position.set(o.x, o.f === "liegt" ? 3.5 : 0, o.z);
      if (o.f === "liegt") p.rotation.x = Math.PI / 2;
      g.add(p);
    } else {
      const k = fahrzeug3d(o.f, o.f === "velo" ? { L: 21, W: 7, line: "" } : { L: 44, W: 18, line: "" }, o.c, 3);
      k.position.set(o.x, 0.6, o.z);
      k.rotation.y = o.a;
      g.add(k);
    }
  }
  return g;
}
export class Ereignisse {
  constructor(W) {
    this.W = W;
    this.da = new Map();
    W.ereignis = this;
  }
  // Z: Spielstand beim Fahren, sonst null (beim Bauen ist alles sichtbar)
  zeige(S, Z = null) {
    const soll = new Map();
    for (const [k, p] of Object.entries(S.teile)) {
      if (p.ev) soll.set("e" + k + JSON.stringify([p.ev.art, p.rot, p.t.e, p.t.x]), { k, p });
      if (/schleuse/.test(p.t.x || "")) {
        const tor = Z?.tor && [Z.tor[k], Z.tor[k + "+"]];
        soll.set("t" + k + JSON.stringify([p.rot, p.t.e, tor && tor.map(t => t && [t.a, !!t.chg])]), { k, p, tor: Z || {} });
      }
      for (const a of p.stop || []) soll.set("s" + k + a + p.t.e + p.rot, { k, p, a });
    }
    for (const [q, f] of this.da)
      if (!soll.has(q)) {
        this.W.s.remove(f.m);
        f.m.traverse(o => o.geometry?.dispose());
        this.da.delete(q);
      }
    for (const [q, o] of soll) {
      let f = this.da.get(q);
      if (!f) this.da.set(q, (f = this.neu(S, o)));
      f.m.visible = !f.art || !Z || (f.art === "nebel" ? Ev.zuUm(S, f.k, Z.t) : Ev.sperren(S, Z).some(z => z.ev === f.k));
    }
    this.W.neu();
  }
  neu(S, { k, p, a, tor }) {
    let x, y, w, l;
    if (tor) ({ x, y, a: w, liste: l } = Anl.schleusenBild(S, k, tor));
    else if (a === undefined) {
      const z = Ev.zone(S, k);
      [x, y, w] = [z.x, z.y, z.a];
      l = stuecke(p.ev.art, z.l, z.w);
    } else {
      const [mx, my] = mitte(S.n, p.q, p.r),
        r = (2 * Math.PI * a) / S.n,
        N = wege(p.t).S,
        i = (((a - p.rot) % S.n) + S.n) % S.n,
        q = N.pfade.find(b => b.a === i || b.b === i),
        b = q ? (q.a === i ? q.w1 : q.w2) : 50;
      [x, y, w] = [mx + Math.cos(r) * 72, my + Math.sin(r) * 72, r + Math.PI];
      l = stopp(b);
    }
    const m = modell(l, w);
    m.position.set(x, 0, y);
    m.rotation.y = -w;
    this.W.s.add(m);
    return { m, k, liste: l, art: p.ev && a === undefined && !tor ? p.ev.art : "" };
  }
}
