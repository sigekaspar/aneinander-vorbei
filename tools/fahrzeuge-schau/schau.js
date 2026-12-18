/* Werkzeug: alle 3D-Fahrzeuge nebeneinander ansehen (npx vite, dann /tools/fahrzeuge-schau/).
   ?nah=Name zeigt ein Fahrzeug gross; ?w=Winkel dreht die Kamera. */
import * as THREE from "three";
import * as F from "../../src/fahrzeuge3d.js";
const Q = new URLSearchParams(location.search),
  W = innerWidth,
  H = innerHeight,
  R = new THREE.WebGLRenderer({ antialias: true });
R.setSize(W, H);
R.setPixelRatio(1);
document.body.appendChild(R.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color("#fdf6e6");
scene.add(new THREE.HemisphereLight("#ffffff", "#b9b2a4", 1.05));
const dl = new THREE.DirectionalLight("#ffffff", 1.4);
dl.position.set(300, 600, 400);
scene.add(dl);
const col = "#3aa0ff",
  liste = [
    ["velo", () => F.velo("#ff5a4e")],
    ["töff", () => F.toeff("#a777ff")],
    ["pizza", () => F.pizza("#ff9a3a")],
    ["autoKiste", () => F.autoKiste(col)],
    ["autoKombi", () => F.autoKombi("#41c46a")],
    ["polizei", () => F.polizei(col)],
    ["ambulanz", () => F.ambulanz(col)],
    ["neunplätzer", () => F.neunplaetzer("#ffd23a")],
    ["kleinbus", () => F.kleinbus("#ff5a4e", "7")],
    ["stadtbus", () => F.stadtbus(col, "3")],
    ["postbus", () => F.postbus("#ffd23a", "12")],
    ["kastenwagen", () => F.kastenwagen("#41c46a")],
    ["planenwagen", () => F.planenwagen("#ff5a4e")],
    ["feuerwehr", () => F.feuerwehr("#ff5a4e")],
    ["gelenkbus", () => { const g = new THREE.Group(), a = F.busTeil(col, "5", 90, true, false), b = F.busTeil(col, "5", 80, false, true); a.position.x = 45; b.position.x = -42; g.add(a, b); return g; }],
    ["tram", () => { const g = new THREE.Group(), a = F.tramTeil(col, "2", 90, true, false), b = F.tramTeil(col, "2", 90, false, true); a.position.x = 46; b.position.x = -46; g.add(a, b); return g; }],
    ["schiff", () => F.schiff("#41c46a")],
    ["fähre", () => F.schiff("#ff5a4e", 110, 40, "faehre")],
    ["kies", () => F.schiff("#ffd23a", 110, 40, "kies")],
    ["ozean", () => F.schiff("#2f7fc1", 110, 40, "ozean")],
    ["flugzeug", () => F.flugzeug("#ff5a4e")],
    ["fracht", () => F.flugzeug("#41c46a", 120, "fracht")],
    ["propeller", () => F.flugzeug("#2f7fc1", 120, "prop")],
    ["güterzug", () => { const g = new THREE.Group(); [F.zugTeil("#41c46a", 72, true, false), F.gueterwagen("#41c46a", 72, false, false, 34, 0), F.gueterwagen("#41c46a", 72, false, false, 34, 1), F.gueterwagen("#c94a3a", 72, false, true, 34, 2)].forEach((t, i) => { t.position.x = 110 - i * 73.5; g.add(t); }); return g; }],
    ["zug", () => { const g = new THREE.Group(), a = F.zugTeil("#ff5a4e", 120, true, false), b = F.zugTeil("#ff5a4e", 120, false, true); a.position.x = 61; b.position.x = -61; g.add(a, b); return g; }]
  ].concat(F.EXTRA3D ? F.EXTRA3D() : []);
const nah = Q.get("nah"),
  sel = nah ? liste.filter(l => l[0] === nah) : liste;
let x = 0,
  z = 0,
  rowH = 0,
  maxX = 0;
sel.forEach(([n, f]) => {
  const g = Q.get("roh") ? f() : F.verschmelze(f());
  const bb = new THREE.Box3().setFromObject(g),
    sz = bb.getSize(new THREE.Vector3());
  if (x + sz.x > 420) {
    x = 0;
    z += rowH + 20;
    rowH = 0;
  }
  g.position.set(x - bb.min.x, 0, z - bb.min.z);
  scene.add(g);
  x += sz.x + 18;
  rowH = Math.max(rowH, sz.z);
  maxX = Math.max(maxX, x);
});
const bb = new THREE.Box3().setFromObject(scene),
  c = bb.getCenter(new THREE.Vector3()),
  r = bb.getSize(new THREE.Vector3()).length() / 2,
  a = ((+Q.get("w") || 35) * Math.PI) / 180,
  cam = new THREE.PerspectiveCamera(30, W / H, 1, 5000),
  d = r / Math.sin((15 * Math.PI) / 180) * (nah ? 0.9 : 0.75);
cam.position.set(c.x + Math.sin(a) * d * 0.7, c.y + d * (+Q.get("h") || 0.55), c.z + Math.cos(a) * d * 0.7);
cam.lookAt(c);
R.render(scene, cam);
window.__info = { calls: R.info.render.calls, tris: R.info.render.triangles };
window.__fertig = true;
