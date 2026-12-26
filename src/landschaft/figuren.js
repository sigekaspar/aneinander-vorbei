// Leute zu Fuss als kleine Figuren: von oben und in 3D dasselbe Modell, mit Kontur und Schraffur wie die Häuser.
import * as T from "three";
import { Bau, kasten, prisma, kugel, figurStoff } from "./welt3d.js";
import { LEUTE, punkt } from "./gehen.js";
const HAAR = ["#4a2f1b", "#1f1a17", "#c98a3a", "#8d8d8d", "#7a3b1d", "#2d2320"],
  HAUT = ["#f3cfae", "#c98f63", "#8a5a3a", "#f0c49a"];
const versetzt = (tris, x, y = 0, z = 0) => tris.map(d => d.map(p => [p[0] + x, p[1] + y, p[2] + z]));
function mensch(B, x, m, g, y0 = 0, sitzt = 0) {
  // m: Lage nach vorn, g: Grösse
  const haut = HAUT[x.nr % 4],
    haar = x.art === "rollator" ? "#e2e0da" : HAAR[(x.nr * 5 + 1) % 6],
    d = { x: m, y: 0 },
    H = sitzt ? 7 : 11;
  if (!sitzt) for (const s of [-1, 1]) B.koerper(versetzt(kasten(1.1 * g, 1 * g, 0, 5 * g), 0.5, 0, s * 1.5 * g), d, "#3c4a63", 0.5);
  else B.koerper(versetzt(kasten(2.6 * g, 2 * g, 0, 2.6 * g), 2.4 * g, y0), d, "#3c4a63", 0.5);
  B.koerper(versetzt(prisma(8, 3 * g, 0, (H - 4) * g, 2.5 * g), 0, y0 + (sitzt ? 0 : 4 * g)), d, x.farbe, 0.6);
  for (const s of [-1, 1])
    B.koerper(versetzt(kasten(1.1 * g, 0.9 * g, 0, 5 * g), 0.9 * g, y0 + (sitzt ? 1 : 5) * g, s * 3.1 * g), d, x.farbe, 0.5);
  const k = y0 + (H + 1.6) * g;
  B.koerper(versetzt(kugel(2.6 * g, 0), 0.4 * g, k), d, haut, 0.6);
  B.koerper(versetzt(kugel(2.65 * g, 0), -0.7 * g, k + 0.7 * g), d, haar, 0.6);
  if (x.art === "joggerin") B.koerper(versetzt(kugel(1.2 * g, 0), -3.2 * g, k), d, haar, 0.4);
  if (x.art === "kind") B.koerper(versetzt(kasten(1.1, 2, 0, 4.4), -3 * g, y0 + 5 * g), d, "#ffd23a", 0.5); // Schulsack
}
const rad = (B, x, z, r, b = 0.5) => {
  const t = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 6.2832,
      c = ((i + 1) / 10) * 6.2832,
      P = (w, s) => [x + Math.cos(w) * r, r + Math.sin(w) * r, z + s * b];
    t.push(
      [P(a, -1), P(c, -1), P(c, 1)],
      [P(a, -1), P(c, 1), P(a, 1)],
      [[x, r, z - b], P(a, -1), P(c, -1)],
      [[x, r, z + b], P(a, 1), P(c, 1)]
    );
  }
  B.koerper(t, { x: 0, y: 0 }, "#33383f", 0.4);
};
export function figur(x) {
  const B = new Bau(),
    o = { x: 0, y: 0 };
  if (x.art === "rollstuhl") {
    mensch(B, x, -1, 1.25, 5, 1);
    B.koerper(versetzt(kasten(4, 4, 3.6, 5), -1), o, "#5b6670", 0.6);
    B.koerper(versetzt(kasten(0.6, 4, 5, 13), -5.4), o, "#5b6670", 0.6);
    for (const s of [-1, 1]) {
      rad(B, -1.5, s * 5.6, 4.6, 0.7);
      rad(B, 5, s * 4, 1.6);
    }
  } else if (x.art === "kinderwagen") {
    mensch(B, x, -5, 1.05);
    B.koerper(versetzt(kasten(4, 3.4, 4, 8), 4.2), o, "#ffffff", 0.7);
    B.koerper(versetzt(kasten(1.8, 3.6, 8, 11), 1.8), o, x.farbe, 0.7);
    B.koerper(versetzt(kugel(1.6, 0), 5, 8.6), o, HAUT[x.nr % 4], 0.5);
    for (const s of [-1, 1]) {
      rad(B, 1.4, s * 3.4, 1.9);
      rad(B, 7, s * 3.4, 1.9);
    }
  } else if (x.art === "rollator") {
    mensch(B, x, -1.2, 0.92);
    for (const s of [-1, 1]) {
      B.koerper(versetzt(kasten(0.4, 0.4, 1, 8), 3, 0, s * 2.6), o, "#c2452d", 0.4);
      rad(B, 3.6, s * 2.6, 1.1);
    }
    B.koerper(versetzt(kasten(1.2, 2.8, 4, 5), 3.2), o, "#c2452d", 0.4);
  } else mensch(B, x, 0, x.art === "kind" ? 0.88 : 1.08);
  const g = B.geo(),
    G = new T.Group(),
    S = figurStoff(),
    s = new T.Mesh(g, S.schatten);
  s.renderOrder = 4;
  const r = new T.Mesh(g, S.rand),
    f = new T.Mesh(g, S.farbe);
  r.renderOrder = f.renderOrder = 11;
  G.add(r, f, s);
  G.userData.weg = () => g.dispose();
  return G;
}
// Alle Leute auf der Karte
export class Leute {
  constructor(W) {
    this.W = W;
    W.leute = this;
    this.g = new T.Group();
    this.da = new Map();
    W.s.add(this.g);
    this.ring = new T.Mesh(
      new T.RingGeometry(1, 1.28, 28).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ color: "#ff7a1a", side: T.DoubleSide, depthWrite: false })
    );
    this.ring.renderOrder = 3;
    this.ring.visible = false;
    this.g.add(this.ring);
  }
  leeren() {
    for (const f of this.da.values()) {
      this.g.remove(f.m);
      f.m.userData.weg();
    }
    this.da.clear();
    this.ring.visible = false;
  }
  dazu(x) {
    const m = figur(x);
    this.g.add(m);
    this.da.set(x.nr, { m, x, b: LEUTE[x.art].breit });
  }
  // p: Stand der Person oder null (am Ziel). weich: Schritt zeigen statt springen
  stelle(n, nr, p, weich) {
    const f = this.da.get(nr);
    if (!f) return;
    f.m.visible = !!p;
    if (!p) return;
    const [x, z] = punkt(n, f.b, p.x, p.y),
      m = f.m,
      a = [m.position.x, m.position.z, m.rotation.y];
    let d = -p.w - a[2];
    d -= Math.round(d / 6.2832) * 6.2832;
    const s = t => {
      m.position.set(a[0] + (x - a[0]) * t, 0.6 + Math.sin(t * Math.PI) * 1.2 * weich, a[1] + (z - a[1]) * t);
      m.rotation.y = a[2] + d * t;
      if (this.wer === nr) this.ring.position.set(m.position.x, 0.5, m.position.z);
    };
    const lauf = (f.lauf = {});
    if (weich) this.W.bewege(110, t => f.lauf === lauf && s(t));
    else {
      weich = 0;
      s(1);
    }
  }
  waehle(nr) {
    const f = this.da.get(nr);
    this.wer = nr;
    this.ring.visible = !!f && f.m.visible;
    if (f) {
      this.ring.position.set(f.m.position.x, 0.5, f.m.position.z);
      this.ring.scale.setScalar(f.b === 2 ? 12.5 : 7.5);
    }
  }
}
