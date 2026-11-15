/* Vorschläge für die 3D-Fahrzeuge: je 3 für Velo, Auto, Bus, Lastwagen.
   Masse in mm (Massstab 1:87 wie im Spiel), Front zeigt nach +x. */
import * as THREE from "/node_modules/three/build/three.module.js";

const PENCIL = "#2a2a2a", GLASS = "#cfe2f0", GLASS2 = "#9fc3dc", TYRE = "#3b3b3b", HUB = "#d9d9d6";
const lam = c => new THREE.MeshLambertMaterial({ color: c });
function outline(mesh, ang = 28, w = PENCIL) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, ang), new THREE.LineBasicMaterial({ color: w })); e.position.copy(mesh.position); e.rotation.copy(mesh.rotation); e.scale.copy(mesh.scale); return e; }
function add(g, mesh, ang) { g.add(mesh); if (ang !== false) g.add(outline(mesh, ang)); return mesh; }
/* Seitenprofil (x längs, y hoch) mit runden Ecken, über die Breite extrudiert */
function profile(pts, width, color, bevel = 1.2, ang = 28) {
  const s = new THREE.Shape(); const n = pts.length;
  const P = pts.map(p => ({ x: p[0], y: p[1], r: p[2] || 0 }));
  for (let i = 0; i < n; i++) { const a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n];
    if (!b.r) { i ? s.lineTo(b.x, b.y) : s.moveTo(b.x, b.y); continue; }
    const da = Math.hypot(a.x - b.x, a.y - b.y), dc = Math.hypot(c.x - b.x, c.y - b.y), r = Math.min(b.r, da / 2, dc / 2);
    const p1 = { x: b.x + (a.x - b.x) / da * r, y: b.y + (a.y - b.y) / da * r }, p2 = { x: b.x + (c.x - b.x) / dc * r, y: b.y + (c.y - b.y) / dc * r };
    i ? s.lineTo(p1.x, p1.y) : s.moveTo(p1.x, p1.y); s.quadraticCurveTo(b.x, b.y, p2.x, p2.y); }
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: width - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * .8, bevelSegments: 3, curveSegments: 10 });
  geo.translate(0, 0, -(width - 2 * bevel) / 2); const m = new THREE.Mesh(geo, lam(color)); return m;
}
const rbox = (l, h, w, r, color) => profile([[-l / 2, 0, r], [l / 2, 0, r], [l / 2, h, r], [-l / 2, h, r]], w, color, Math.min(r, 1.2));
function box(l, h, w, color) { return new THREE.Mesh(new THREE.BoxGeometry(l, h, w), lam(color)); }
function wheel(g, x, z, r, w, tread = TYRE) { const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 24), lam(tread)); t.rotation.x = Math.PI / 2; t.position.set(x, r, z); add(g, t, 40);
  const h = new THREE.Mesh(new THREE.CylinderGeometry(r * .45, r * .45, w + .3, 18), lam(HUB)); h.rotation.x = Math.PI / 2; h.position.set(x, r, z); g.add(h); }
function wheels(g, xs, W, r, w = 3.2) { xs.forEach(x => [-1, 1].forEach(s => wheel(g, x, s * (W / 2 - w / 2 + .4), r, w))); }
/* Fenster: flache Scheibe knapp vor der Seitenwand */
function pane(g, x, y, l, h, z, side, color = GLASS, r = 1.2) { const m = profile([[-l / 2, -h / 2, r], [l / 2, -h / 2, r], [l / 2, h / 2, r], [-l / 2, h / 2, r]], .6, color, 0, 20);
  m.rotation.y = 0; m.position.set(x, y, side * (z + .35)); add(g, m, 20); return m; }
function front(g, x, y, w, h, z0 = 0, color = GLASS, r = 1.5) { const m = profile([[-w / 2, -h / 2, r], [w / 2, -h / 2, r], [w / 2, h / 2, r], [-w / 2, h / 2, r]], .6, color, 0, 20);
  m.rotation.y = Math.PI / 2; m.position.set(x + Math.sign(x) * 1.6, y, z0); add(g, m, 20); return m; }
/* schräge Scheibe zwischen zwei Profilpunkten (a unten, b oben), über die Breite w, leicht nach aussen gesetzt */
function slope(g, a, b, w, color = GLASS2, inset = 1.4, out = 1.1) { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = dy / L * Math.sign(a[0] || 1), ny = Math.abs(dx / L);
  const ux = dx / L, uy = dy / L, A = [a[0] + ux * inset + nx * out, a[1] + uy * inset + ny * out], B = [b[0] - ux * inset + nx * out, b[1] - uy * inset + ny * out], z = w / 2;
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute([A[0], A[1], -z, A[0], A[1], z, B[0], B[1], z, A[0], A[1], -z, B[0], B[1], z, B[0], B[1], -z], 3)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide })); g.add(m); g.add(outline(m, 10)); return m; }
function lights(g, xf, xr, y, W, f = "#ffc93c", r = "#e5372a") { [-1, 1].forEach(s => { const a = new THREE.Mesh(new THREE.BoxGeometry(.6, 1.4, 2.6), lam(f)); a.position.set(xf + .3, y, s * (W / 2 - 2.6)); g.add(a);
  const b = new THREE.Mesh(new THREE.BoxGeometry(.6, 1.4, 2.6), lam(r)); b.position.set(xr - .3, y, s * (W / 2 - 2.6)); g.add(b); }); }
function tube(g, a, b, r, color) { const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), L = v.length(), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 8), lam(color));
  m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); g.add(m); return m; }
function sphere(g, p, r, color, outl) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), lam(color)); m.position.set(...p); g.add(m); if (outl) g.add(outline(m, 60)); return m; }

/* ---------------- Velo (L 21, B 7, H 20) ---------------- */
function bikeWheel(g, x, r, spokes = 6) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, .45, 8, 28), lam(TYRE)); t.position.set(x, r + .45, 0); g.add(t);
  for (let k = 0; k < spokes; k++) { const a = k / spokes * Math.PI; tube(g, [x + Math.cos(a) * r, r + .45 + Math.sin(a) * r, 0], [x - Math.cos(a) * r, r + .45 - Math.sin(a) * r, 0], .08, "#999"); }
  const h = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, 1.2, 10), lam(HUB)); h.rotation.x = Math.PI / 2; h.position.set(x, r + .45, 0); g.add(h); }
function bikeFrame(g, col, r = 3.9) { const y = r + .45, R = [-6.6, y, 0], F = [6.6, y, 0], BB = [-.6, y - .2, 0], S = [-2.4, y + 6.4, 0], H = [4.6, y + 6.9, 0];
  [[R, BB], [BB, S], [S, R], [S, H], [H, BB], [H, F]].forEach(([a, b]) => tube(g, a, b, .42, col));
  tube(g, H, [4.2, y + 9, 0], .35, "#555"); tube(g, [4.2, y + 9, -2.6], [4.2, y + 9, 2.6], .35, "#555");
  const sad = rbox(3.2, .9, 1.6, .4, "#333"); sad.position.set(-2.8, y + 7, 0); g.add(sad); tube(g, S, [-2.6, y + 7, 0], .3, "#555");
  [-1.4, 1.4].forEach(z => tube(g, [-.6, y - .2, z * .3], [-.6 + Math.cos(.5) * 1.6, y - .2 - Math.sin(.5) * 1.6, z], .2, "#555"));
  return { y }; }
function veloA() { const g = new THREE.Group(); bikeWheel(g, -6.6, 3.9); bikeWheel(g, 6.6, 3.9); bikeFrame(g, "#e5372a");
  const lamp = sphere(g, [5, 8.4, 0], .6, "#ffc93c"); const back = box(2.6, .4, 2.6, "#333"); back.position.set(-6.2, 9.2, 0); g.add(back); return g; }
function veloB() { const g = veloA(); const skin = "#f2c9a0", shirt = "#3d6fd6", pants = "#3a3a52";
  tube(g, [-2.6, 11.8, 1], [-.2, 7, 1.4], .75, pants); tube(g, [-2.6, 11.8, -1], [-1.2, 6.4, -1.4], .75, pants);
  tube(g, [-2.4, 12, 0], [.6, 17.4, 0], 1.6, shirt); tube(g, [.6, 17, 1.2], [4.2, 13.2, 2.4], .5, shirt); tube(g, [.6, 17, -1.2], [4.2, 13.2, -2.4], .5, shirt);
  sphere(g, [1.4, 20.2, 0], 1.7, skin); const hel = new THREE.Mesh(new THREE.SphereGeometry(1.95, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam("#ffd23a")); hel.position.set(1.3, 20.5, 0); g.add(hel); g.add(outline(hel, 60));
  return g; }
function veloC() { /* Papier-Stil wie der Bastelbogen: Räder als Scheiben, Rahmen als ausgeschnittene Karte */
  const g = new THREE.Group(), W = "#fdfdfb";
  [-6.6, 6.6].forEach(x => { const d = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.3, .7, 30), lam(W)); d.rotation.x = Math.PI / 2; d.position.set(x, 4.3, 0); add(g, d, 30);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, 1.2, 16), lam("#eee")); h.rotation.x = Math.PI / 2; h.position.set(x, 4.3, 0); add(g, h, 30); });
  const s = new THREE.Shape(); s.moveTo(-6.6, 4.3); s.lineTo(-2.6, 11); s.lineTo(4.6, 11.4); s.lineTo(6.6, 4.3); s.lineTo(5.6, 4.3); s.lineTo(4, 10); s.lineTo(-1, 10); s.lineTo(-.6, 4.6); s.lineTo(-5.4, 4.3); s.closePath();
  const fr = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .8, bevelEnabled: false }), lam("#e5372a")); fr.position.z = -.4; add(g, fr, 30);
  const sad = rbox(3.4, 1, 2, .4, "#333"); sad.position.set(-2.8, 11.3, 0); g.add(sad); tube(g, [4.4, 11.4, -2.8], [4.4, 11.4, 2.8], .4, "#333"); return g; }

/* ---------------- Auto (L 52, B 21, H 17) ---------------- */
function autoA(col = "#ef6b5a") { /* Kleinwagen, rund */ const g = new THREE.Group(), W = 20, L = 52;
  const body = profile([[-26, 2.2, 2], [26, 2.2, 2], [26.5, 7.5, 3.5], [12, 9.2, 4], [5, 16.2, 3], [-17, 16.4, 3], [-25.5, 9.5, 3]], W, col, 1.5); add(g, body);
  pane(g, -6, 12.6, 12.5, 5, W / 2, 1); pane(g, -6, 12.6, 12.5, 5, W / 2, -1); pane(g, -19, 12.2, 6, 4.6, W / 2, 1); pane(g, -19, 12.2, 6, 4.6, W / 2, -1);
  slope(g, [12, 9.2], [5, 16.2], W - 4, GLASS2, 2.2, 1.9); slope(g, [-25.5, 9.5], [-17, 16.4], W - 5, GLASS2, 2.2, 1.9);
  wheels(g, [-16, 16], W, 4.2); lights(g, 26.4, -26.4, 7.4, W);
  const st = rbox(50, 1.6, W + .4, .6, "#2f2f2f"); st.position.set(0, 2.3, 0); g.add(st); return g; }
function autoB(col = "#7fb2e5") { /* Bastelbogen-Kiste: Unterteil und Kabine, klare Flächen */ const g = new THREE.Group(), W = 20;
  const low = rbox(52, 7.5, W, 1.2, col); low.position.y = 2; add(g, low);
  const cab = profile([[-17, 9.4, .8], [9, 9.4, .8], [3, 16.4, 1], [-14, 16.4, 1]], W - 2, "#fdfdfb", .8); add(g, cab);
  pane(g, -10, 12.8, 8.5, 4.6, (W - 2) / 2, 1, GLASS, .8); pane(g, -10, 12.8, 8.5, 4.6, (W - 2) / 2, -1, GLASS, .8); pane(g, -1.2, 12.8, 6.4, 4.6, (W - 2) / 2, 1, GLASS, .8); pane(g, -1.2, 12.8, 6.4, 4.6, (W - 2) / 2, -1, GLASS, .8);
  slope(g, [9, 9.4], [3, 16.4], W - 4, GLASS2, 1, .9); slope(g, [-17, 9.4], [-14, 16.4], W - 4, GLASS2, 1, .9);
  wheels(g, [-16, 16], W, 4); lights(g, 26, -26, 7, W); return g; }
function autoC(col = "#5bbf6c") { /* Familien-Kombi */ const g = new THREE.Group(), W = 20.5;
  const body = profile([[-26, 2.2, 1.5], [26, 2.2, 2], [26.4, 7.8, 3], [13, 9.4, 3], [6, 16, 2.5], [-24, 16.2, 2.5], [-26, 13, 1.5]], W, col, 1.4); add(g, body);
  [[-1, 9.5], [-11.5, 9], [-20.5, 6.5]].forEach(([x, l]) => [1, -1].forEach(s => pane(g, x, 12.7, l, 5, W / 2, s)));
  slope(g, [13, 9.4], [6, 16], W - 4, GLASS2, 2, 1.9); { const r = front(g, -27.6, 13, W - 6, 4.6, 0, GLASS2, 1); }
  [-1, 1].forEach(s => { const r = box(30, .7, .7, "#555"); r.position.set(-8, 16.9, s * 7); g.add(r); });
  wheels(g, [-16.5, 16.5], W, 4.2); lights(g, 26.3, -26.3, 7.6, W); return g; }

/* ---------------- Bus (L 115, B 29, H 35) ---------------- */
function busA(col = "#3d6fd6") { /* Stadtbus: Fensterband, Türen, Liniennummer */ const g = new THREE.Group(), W = 28, L = 115;
  const b = profile([[-57.5, 2.5, 3], [57.5, 2.5, 3], [57.5, 33, 5], [-57.5, 33, 5]], W, "#f4f4f0", 1.5); add(g, b);
  const skirt = rbox(L - 1, 9, W + .3, 2, col); skirt.position.y = 2.6; add(g, skirt, 40);
  [1, -1].forEach(s => { pane(g, -2, 22.5, 104, 13, W / 2, s, GLASS2, 2); });
  [40, 5, -38].forEach(x => { pane(g, x, 16.2, 9, 24, W / 2 + .45, 1, "#8fb3cc", 1); const sp = box(.3, 22, .3, "#555"); sp.position.set(x, 16.2, W / 2 + 1.2); g.add(sp); });
  front(g, 57.9, 21, W - 5, 20, 0, GLASS2, 2.5); const nr = box(.8, 4, 12, "#222"); nr.position.set(58.1, 30.5, 0); g.add(nr);
  const txt = box(.9, 2.2, 3.4, "#ffb000"); txt.position.set(58.3, 30.5, -3.6); g.add(txt);
  wheels(g, [-34, 37], W, 5.2, 3.6); lights(g, 57.6, -57.6, 7, W); return g; }
function busB() { /* Postauto: gelb, runde Front, schwarzes Fensterband, roter Streifen */ const g = new THREE.Group(), W = 28;
  const b = profile([[-57.5, 2.5, 2.5], [54, 2.5, 3], [57.5, 12, 6], [57, 33, 7], [-57.5, 33, 5]], W, "#ffc400", 1.6); add(g, b);
  [1, -1].forEach(s => { pane(g, -1, 23, 106, 12.5, W / 2, s, "#2e3a44", 2); const st = box(110, 1.4, .5, "#d6332a"); st.position.set(-1, 13.5, s * (W / 2 + .3)); g.add(st); });
  front(g, 57.6, 23, W - 5, 18, 0, "#2e3a44", 3); const horn = box(.8, 2.4, 6, "#d6332a"); horn.position.set(57.9, 11, 0); g.add(horn);
  wheels(g, [-33, 36], W, 5.2, 3.6); lights(g, 57.5, -57.6, 7, W); return g; }
function busC() { /* Papier-Bus wie im Bastelbogen: kantig, weiss, quadratische Fenster */ const g = new THREE.Group(), W = 28;
  const b = box(115, 31, W, "#fdfdfb"); b.position.y = 18; add(g, b);
  [1, -1].forEach(s => { for (let k = 0; k < 6; k++) pane(g, -44 + k * 15.5, 24, 12, 11, W / 2, s, GLASS, .4); [-24, 30].forEach(x => { const r = box(14, 1.2, .5, "#555"); r.position.set(x, 11, s * (W / 2 + .3)); g.add(r); }); });
  front(g, 57.6, 23, W - 6, 13, 0, GLASS, .5); const nr = box(.9, 5, 6, "#e8a91c"); nr.position.set(57.9, 12, -6); add(g, nr, 30);
  wheels(g, [-34, 37], W, 5.2, 3.6); lights(g, 57.6, -57.6, 5, W); return g; }

/* ---------------- Lastwagen (L 115, B 29, H 40) ---------------- */
function cab(g, x0, col, W = 28, H = 33) { /* Führerhaus mit schräger Front, Front bei x0 */
  const c = profile([[x0 - 26, 4, 1.5], [x0, 4, 2], [x0 + .3, 22, 3], [x0 - 3.5, H, 3], [x0 - 26, H, 2]], W, col, 1.5); add(g, c);
  slope(g, [x0 + .3, 22], [x0 - 3.5, H], W - 6, GLASS2, 1.2, 1.1);
  [1, -1].forEach(s => pane(g, x0 - 10, 26, 10, 8, W / 2, s, GLASS, 1.2));
  const gr = box(.6, 6, W - 10, "#555"); gr.position.set(x0 + .5, 12, 0); g.add(gr);
  const ch = box(114, 3, W - 8, "#3a3a3a"); ch.position.set(0, 4.5, 0); g.add(ch); }
function lastA() { /* Kastenwagen */ const g = new THREE.Group(), W = 28; cab(g, 57.5, "#ef6b5a");
  const k = rbox(84, 34, W, 1.2, "#fdfdfb"); k.position.set(-15.5, 6, 0); add(g, k);
  [1, -1].forEach(s => { for (let i = 0; i < 6; i++) { const r = box(.4, 31, .4, "#bbb"); r.position.set(-55 + i * 14, 22.5, s * (W / 2 + .2)); g.add(r); } });
  wheels(g, [-38, -27, 44], W, 5.4, 3.8); lights(g, 57.6, -57.5, 9, W); return g; }
function lastB() { /* Pritsche mit Plane */ const g = new THREE.Group(), W = 28; cab(g, 57.5, "#3d6fd6");
  const bed = rbox(84, 4, W, .8, "#8a6a45"); bed.position.set(-15.5, 7, 0); add(g, bed);
  const tarp = profile([[-57, 11, 1], [26, 11, 1], [26, 33, 6], [-57, 33, 6]], W - .5, "#6fa86a", 1.2); add(g, tarp);
  [1, -1].forEach(s => { for (let i = 0; i < 5; i++) { const r = box(.5, 21, .4, "#4d7d48"); r.position.set(-50 + i * 17, 22, s * (W / 2)); g.add(r); } });
  wheels(g, [-38, -27, 44], W, 5.4, 3.8); lights(g, 57.6, -57.5, 9, W); return g; }
function lastC() { /* Kipper */ const g = new THREE.Group(), W = 28; cab(g, 57.5, "#f08a24");
  const bin = profile([[-57, 9, 1], [26, 9, 1], [28, 27, 1], [-59, 27, 1]], W, "#d9d9d6", 1); add(g, bin);
  const rim = rbox(88, 1.6, W + .6, .5, "#9a9a9a"); rim.position.set(-15.5, 26.6, 0); g.add(rim);
  [1, -1].forEach(s => { for (let i = 0; i < 4; i++) { const r = box(.6, 17, .5, "#aaa"); r.position.set(-48 + i * 22, 18, s * (W / 2 + .3)); g.add(r); } });
  wheels(g, [-38, -27, 44], W, 5.4, 3.8); lights(g, 57.6, -57.5, 9, W); return g; }

export const SETS = [
  ["Velo", [["A · Rennvelo mit Speichen", veloA], ["B · mit Fahrerin und Helm", veloB], ["C · Papier-Stil (Bastelbogen)", veloC]]],
  ["Auto", [["A · Kleinwagen, rund", autoA], ["B · Bastelbogen-Kiste", autoB], ["C · Familien-Kombi", autoC]]],
  ["Bus", [["A · Stadtbus mit Fensterband", busA], ["B · Postauto", busB], ["C · Papier-Bus (Bastelbogen)", busC]]],
  ["Lastwagen", [["A · Kastenwagen", lastA], ["B · Pritsche mit Plane", lastB], ["C · Kipper", lastC]]],
];

/* Bogen: 4 Reihen × 3 Spalten, jedes Fahrzeug schräg von vorne */
export function render(canvas, cellW, cellH, head = 46, rowHead = 34) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(cellW * 3, (cellH + rowHead) * 4 + head, false);
  R.setClearColor("#ffffff"); R.clear(); R.setScissorTest(true);
  SETS.forEach(([, list], row) => list.forEach(([, fn], col) => {
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight("#ffffff", "#b9b2a4", 1.05)); const d = new THREE.DirectionalLight("#ffffff", 1.4); d.position.set(60, 120, 80); sc.add(d);
    const v = fn(); sc.add(v); const bb = new THREE.Box3().setFromObject(v), size = bb.getSize(new THREE.Vector3()), ctr = bb.getCenter(new THREE.Vector3());
    const gr = new THREE.Mesh(new THREE.CircleGeometry(Math.max(size.x, size.z) * .75, 40), new THREE.MeshBasicMaterial({ color: "#eef3e6" })); gr.rotation.x = -Math.PI / 2; gr.position.set(ctr.x, -.05, ctr.z); sc.add(gr);
    const cam = new THREE.PerspectiveCamera(30, cellW / cellH, 1, 5000), dist = Math.max(size.x, size.y * 1.6) * 1.75;
    cam.position.set(ctr.x + dist * .78, ctr.y + dist * .42, ctr.z + dist * .75); cam.lookAt(ctr.x, ctr.y * .8, ctr.z);
    const x = col * cellW, y = (3 - row) * (cellH + rowHead); R.setViewport(x, y, cellW, cellH); R.setScissor(x, y, cellW, cellH); R.render(sc, cam);
  }));
}
