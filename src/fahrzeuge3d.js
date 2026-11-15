/* 3D-Fahrzeuge im Stil der Bastelbögen (Wahl vom 15.11.2026):
   Velo = Velo mit Fahrerin (B auf A), Auto = Bastelbogen-Kiste (B) / Familien-Kombi (C),
   Bus = Stadtbus (A) / Postauto-Form (B), Lastwagen = Kastenwagen (A) / Pritsche mit Plane (B).
   Gleiche Fahrzeugarten wechseln ab (variant). Farben: Farbe der Spielerin wie überall im Spiel.
   Masse in mm (1:87), Front nach +x, Mitte der Länge bei x = 0, Boden bei y = 0. */
import * as THREE from "three";

const PENCIL = "#2a2a2a", GLASS = "#cfe2f0", GLASS2 = "#9fc3dc", DARKGLASS = "#2e3a44", TYRE = "#3b3b3b", HUB = "#d9d9d6", WHITE = "#f7f7f3";
const matC = {}, lineMat = new THREE.LineBasicMaterial({ color: PENCIL });
const lam = c => matC[c] || (matC[c] = new THREE.MeshLambertMaterial({ color: c }));
const shade = (hex, f) => { const c = new THREE.Color(hex); if (f > 0) c.lerp(new THREE.Color("#ffffff"), f); else c.multiplyScalar(1 + f); return "#" + c.getHexString(); };
function outline(m, ang = 28) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, ang), lineMat); e.position.copy(m.position); e.rotation.copy(m.rotation); e.scale.copy(m.scale); return e; }
function add(g, m, ang) { g.add(m); if (ang !== false) g.add(outline(m, ang)); return m; }
function shape(pts) { const s = new THREE.Shape(), n = pts.length, P = pts.map(p => ({ x: p[0], y: p[1], r: p[2] || 0 }));
  for (let i = 0; i < n; i++) { const a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n];
    if (!b.r) { i ? s.lineTo(b.x, b.y) : s.moveTo(b.x, b.y); continue; }
    const da = Math.hypot(a.x - b.x, a.y - b.y), dc = Math.hypot(c.x - b.x, c.y - b.y), r = Math.min(b.r, da / 2, dc / 2);
    const p1 = { x: b.x + (a.x - b.x) / da * r, y: b.y + (a.y - b.y) / da * r }, p2 = { x: b.x + (c.x - b.x) / dc * r, y: b.y + (c.y - b.y) / dc * r };
    i ? s.lineTo(p1.x, p1.y) : s.moveTo(p1.x, p1.y); s.quadraticCurveTo(b.x, b.y, p2.x, p2.y); }
  s.closePath(); return s; }
/* Seitenprofil (x längs, y hoch) mit runden Ecken, über die Breite extrudiert */
function profile(pts, width, color, bevel = 1.2) {
  const geo = new THREE.ExtrudeGeometry(shape(pts), { depth: Math.max(.1, width - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * .8, bevelSegments: 2, curveSegments: 6 });
  geo.translate(0, 0, -Math.max(.1, width - 2 * bevel) / 2); return new THREE.Mesh(geo, lam(color)); }
const rbox = (l, h, w, r, color) => profile([[-l / 2, 0, r], [l / 2, 0, r], [l / 2, h, r], [-l / 2, h, r]], w, color, Math.min(r, 1.2));
const box = (l, h, w, color) => new THREE.Mesh(new THREE.BoxGeometry(l, h, w), lam(color));
function wheel(g, x, z, r, w) { const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 18), lam(TYRE)); t.rotation.x = Math.PI / 2; t.position.set(x, r, z); add(g, t, 40);
  const h = new THREE.Mesh(new THREE.CylinderGeometry(r * .45, r * .45, w + .3, 12), lam(HUB)); h.rotation.x = Math.PI / 2; h.position.set(x, r, z); g.add(h); }
const wheels = (g, xs, W, r, w = 3.2) => xs.forEach(x => [-1, 1].forEach(s => wheel(g, x, s * (W / 2 - w / 2 + .4), r, w)));
function flat(pts, color) { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape(pts), { depth: .6, bevelEnabled: false, curveSegments: 4 }), lam(color)); return m; }
/* Fenster auf der Seitenwand (side = ±1) und vorne/hinten */
function pane(g, x, y, l, h, z, side, color = GLASS, r = 1.2) { const m = flat([[-l / 2, -h / 2, r], [l / 2, -h / 2, r], [l / 2, h / 2, r], [-l / 2, h / 2, r]], color); m.position.set(x, y, side > 0 ? z + .05 : -z - .65); add(g, m, 20); return m; }
function front(g, x, y, w, h, color = GLASS2, r = 1.5) { const m = flat([[-w / 2, -h / 2, r], [w / 2, -h / 2, r], [w / 2, h / 2, r], [-w / 2, h / 2, r]], color);
  m.rotation.y = Math.PI / 2; m.position.set(x + Math.sign(x) * 1.6 - (x > 0 ? 0 : .6), y, 0); add(g, m, 20); return m; }
/* schräge Scheibe zwischen zwei Profilpunkten */
function slope(g, a, b, w, color = GLASS2, inset = 1.4, out = 1.1) { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = dy / L * Math.sign(a[0] || 1), ny = Math.abs(dx / L);
  const ux = dx / L, uy = dy / L, A = [a[0] + ux * inset + nx * out, a[1] + uy * inset + ny * out], B = [b[0] - ux * inset + nx * out, b[1] - uy * inset + ny * out], z = w / 2;
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute([A[0], A[1], -z, A[0], A[1], z, B[0], B[1], z, A[0], A[1], -z, B[0], B[1], z, B[0], B[1], -z], 3)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide })); g.add(m); g.add(outline(m, 10)); return m; }
function lights(g, xf, xr, y, W) { [-1, 1].forEach(s => { const a = box(.6, 1.4, 2.6, "#ffc93c"); a.position.set(xf + .3, y, s * (W / 2 - 2.6)); g.add(a);
  const b = box(.6, 1.4, 2.6, "#e5372a"); b.position.set(xr - .3, y, s * (W / 2 - 2.6)); g.add(b); }); }
function tube(g, a, b, r, color) { const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), L = v.length(), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 7), lam(color));
  m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); g.add(m); return m; }
function sphere(g, p, r, color) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), lam(color)); m.position.set(...p); g.add(m); g.add(outline(m, 60)); return m; }
/* Schild mit Liniennummer */
const numTex = {};
function numberMat(t) { if (numTex[t]) return numTex[t]; const c = document.createElement("canvas"); c.width = 128; c.height = 48; const x = c.getContext("2d");
  x.fillStyle = "#1e1e1e"; x.fillRect(0, 0, 128, 48); x.fillStyle = "#ffb000"; x.font = "bold 36px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(String(t).slice(0, 5), 64, 26);
  const tx = new THREE.CanvasTexture(c); if (THREE.SRGBColorSpace) tx.colorSpace = THREE.SRGBColorSpace; return numTex[t] = new THREE.MeshBasicMaterial({ map: tx }); }
function sign(g, x, y, w, h, t) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), numberMat(t || "")); m.rotation.y = Math.PI / 2; m.position.set(x, y, 0); g.add(m); }

/* ---------------- Velo mit Fahrerin (L 21, B 7, H ~20) ---------------- */
function bikeWheel(g, x, r) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, .45, 6, 22), lam(TYRE)); t.position.set(x, r + .45, 0); g.add(t);
  for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI; tube(g, [x + Math.cos(a) * r, r + .45 + Math.sin(a) * r, 0], [x - Math.cos(a) * r, r + .45 - Math.sin(a) * r, 0], .09, "#9a9a9a"); } }
export function velo(col, L = 21) { const g = new THREE.Group(), k = L / 21, r = 3.9; bikeWheel(g, -6.6, r); bikeWheel(g, 6.6, r);
  const y = r + .45, R = [-6.6, y, 0], F = [6.6, y, 0], BB = [-.6, y - .2, 0], S = [-2.4, y + 6.4, 0], H = [4.6, y + 6.9, 0];
  [[R, BB], [BB, S], [S, R], [S, H], [H, BB], [H, F]].forEach(([a, b]) => tube(g, a, b, .42, col));
  tube(g, H, [4.2, y + 9, 0], .35, "#555"); tube(g, [4.2, y + 9, -2.6], [4.2, y + 9, 2.6], .35, "#555");
  const sad = rbox(3.2, .9, 1.6, .4, "#333"); sad.position.set(-2.8, y + 7, 0); g.add(sad);
  sphere(g, [5, 8.4, 0], .6, "#ffc93c"); const back = box(2.6, .4, 2.6, "#333"); back.position.set(-6.2, 9.2, 0); g.add(back);
  const skin = "#f2c9a0", shirt = shade(col, -.15), pants = "#3a3a52";
  tube(g, [-2.6, 11.8, 1], [-.2, 7, 1.4], .75, pants); tube(g, [-2.6, 11.8, -1], [-1.2, 6.4, -1.4], .75, pants);
  tube(g, [-2.4, 12, 0], [.6, 17.4, 0], 1.6, shirt); tube(g, [.6, 17, 1.2], [4.2, 13.2, 2.4], .5, shirt); tube(g, [.6, 17, -1.2], [4.2, 13.2, -2.4], .5, shirt);
  sphere(g, [1.4, 20.2, 0], 1.7, skin); const hel = new THREE.Mesh(new THREE.SphereGeometry(1.95, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), lam(WHITE)); hel.position.set(1.3, 20.5, 0); g.add(hel); g.add(outline(hel, 60));
  g.scale.setScalar(k); return g; }

/* ---------------- Auto (L 52, B 21, H 17) ---------------- */
export function autoKiste(col, L = 52, W0 = 21) { const g = new THREE.Group(), W = W0 - 1;
  const low = rbox(52, 7.5, W, 1.2, col); low.position.y = 2; add(g, low);
  const cab = profile([[-17, 9.4, .8], [9, 9.4, .8], [3, 16.4, 1], [-14, 16.4, 1]], W - 2, WHITE, .8); add(g, cab);
  [[-10, 8.5], [-1.2, 6.4]].forEach(([x, l]) => [1, -1].forEach(s => pane(g, x, 12.8, l, 4.6, (W - 2) / 2, s, GLASS, .8)));
  slope(g, [9, 9.4], [3, 16.4], W - 4, GLASS2, 1, .9); slope(g, [-17, 9.4], [-14, 16.4], W - 4, GLASS2, 1, .9);
  wheels(g, [-16, 16], W, 4); lights(g, 26, -26, 7, W); g.scale.x = L / 52; return g; }
export function autoKombi(col, L = 52, W0 = 21) { const g = new THREE.Group(), W = W0 - .5;
  const body = profile([[-26, 2.2, 1.5], [26, 2.2, 2], [26.4, 7.8, 3], [13, 9.4, 3], [6, 16, 2.5], [-24, 16.2, 2.5], [-26, 13, 1.5]], W, col, 1.4); add(g, body);
  [[-1, 9.5], [-11.5, 9], [-20.5, 6.5]].forEach(([x, l]) => [1, -1].forEach(s => pane(g, x, 12.7, l, 5, W / 2, s)));
  slope(g, [13, 9.4], [6, 16], W - 4, GLASS2, 2, 1.9); front(g, -27.6, 13, W - 6, 4.6, GLASS2, 1);
  [-1, 1].forEach(s => { const r = box(30, .7, .7, "#555"); r.position.set(-8, 16.9, s * 7); g.add(r); });
  wheels(g, [-16.5, 16.5], W, 4.2); lights(g, 26.3, -26.3, 7.6, W); g.scale.x = L / 52; return g; }

/* ---------------- Bus (L 115, B 29, H 35) ---------------- */
export function stadtbus(col, line, L = 115, W0 = 29) { const g = new THREE.Group(), W = W0 - 1, h = L / 2;
  const b = profile([[-h, 2.5, 3], [h, 2.5, 3], [h, 33, 5], [-h, 33, 5]], W, WHITE, 1.5); add(g, b);
  const skirt = rbox(L - 1, 9, W + .3, 2, col); skirt.position.y = 2.6; add(g, skirt, 40);
  [1, -1].forEach(s => pane(g, -2, 22.5, L - 11, 13, W / 2, s, GLASS2, 2));
  [h - 17.5, 5, -h + 19.5].forEach(x => { pane(g, x, 16.2, 9, 24, W / 2 + .4, 1, "#8fb3cc", 1); });
  front(g, h + .4, 21, W - 5, 20, GLASS2, 2.5); sign(g, h + 2.1, 30.4, W - 8, 3.6, line);
  wheels(g, [-h + 23.5, h - 20.5], W, 5.2, 3.6); lights(g, h + .1, -h - .1, 7, W); return g; }
export function postbus(col, line, L = 115, W0 = 29) { const g = new THREE.Group(), W = W0 - 1, h = L / 2;
  const b = profile([[-h, 2.5, 2.5], [h - 3.5, 2.5, 3], [h, 12, 6], [h - .5, 33, 7], [-h, 33, 5]], W, col, 1.6); add(g, b);
  [1, -1].forEach(s => { pane(g, -1, 23, L - 9, 12.5, W / 2, s, DARKGLASS, 2); const st = box(L - 5, 1.4, .5, shade(col, -.35)); st.position.set(-1, 13.5, s * (W / 2 + .3)); g.add(st); });
  front(g, h + .1, 23, W - 5, 18, DARKGLASS, 3); sign(g, h + 1.9, 30.6, W - 9, 3.4, line);
  wheels(g, [-h + 24.5, h - 21.5], W, 5.2, 3.6); lights(g, h, -h - .1, 7, W); return g; }

/* ---------------- Lastwagen (L 115, B 29, H 40) ---------------- */
function cab(g, x0, col, W, H = 33, L = 115) {
  const c = profile([[x0 - 26, 4, 1.5], [x0, 4, 2], [x0 + .3, 22, 3], [x0 - 3.5, H, 3], [x0 - 26, H, 2]], W, col, 1.5); add(g, c);
  slope(g, [x0 + .3, 22], [x0 - 3.5, H], W - 6, GLASS2, 1.2, 1.1);
  [1, -1].forEach(s => pane(g, x0 - 10, 26, 10, 8, W / 2, s, GLASS, 1.2));
  const gr = box(.6, 6, W - 10, "#555"); gr.position.set(x0 + 1.4, 12, 0); g.add(gr);
  const ch = box(L - 1, 3, W - 8, "#3a3a3a"); ch.position.set(0, 4.5, 0); g.add(ch); }
export function kastenwagen(col, L = 115, W0 = 29) { const g = new THREE.Group(), W = W0 - 1, h = L / 2; cab(g, h, col, W, 33, L);
  const bl = L - 31, k = rbox(bl, 34, W, 1.2, WHITE); k.position.set(-h + bl / 2, 6, 0); add(g, k);
  [1, -1].forEach(s => { for (let i = 0; i < 6; i++) { const r = box(.4, 31, .4, "#bbb"); r.position.set(-h + 2.5 + i * bl / 6, 22.5, s * (W / 2 + .2)); g.add(r); } });
  wheels(g, [-h + 19.5, -h + 30.5, h - 13.5], W, 5.4, 3.8); lights(g, h + .1, -h, 9, W); return g; }
export function planenwagen(col, L = 115, W0 = 29) { const g = new THREE.Group(), W = W0 - 1, h = L / 2; cab(g, h, col, W, 33, L);
  const bl = L - 31, bed = rbox(bl, 4, W, .8, "#8a6a45"); bed.position.set(-h + bl / 2, 7, 0); add(g, bed);
  const tarp = profile([[-h + .5, 11, 1], [-h + bl - .5, 11, 1], [-h + bl - .5, 33, 6], [-h + .5, 33, 6]], W - .5, shade(col, .45), 1.2); add(g, tarp);
  [1, -1].forEach(s => { for (let i = 0; i < 5; i++) { const r = box(.5, 21, .4, shade(col, -.2)); r.position.set(-h + 7.5 + i * (bl - 10) / 4, 22, s * (W / 2)); g.add(r); } });
  wheels(g, [-h + 19.5, -h + 30.5, h - 13.5], W, 5.4, 3.8); lights(g, h + .1, -h, 9, W); return g; }

/* Für das Spiel: neues Modell oder null (dann bleibt das bisherige) */
export function fahrzeug3d(key, info, col, variant = 0) {
  const L = info.L, W = info.W, v = variant % 2;
  if (key === "velo") return velo(col, L);
  if (key === "auto") return v ? autoKombi(col, L, W) : autoKiste(col, L, W);
  if (key === "bus") return v ? postbus(col, info.line || "", L, W) : stadtbus(col, info.line || "", L, W);
  if (key === "lastwagen") return v ? planenwagen(col, L, W) : kastenwagen(col, L, W);
  return null;
}
export const NEU3D = { velo: 1, auto: 1, bus: 1, lastwagen: 1 };
