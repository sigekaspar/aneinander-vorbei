/* 3D-Fahrzeuge im Stil der Bastelbögen (Wahl vom 15.11.2026):
   Velo = Velo mit Fahrerin (B auf A), Auto = Bastelbogen-Kiste (B) / Familien-Kombi (C),
   Bus = Stadtbus (A) / Postauto-Form (B), Lastwagen = Kastenwagen (A) / Pritsche mit Plane (B).
   Gleiche Fahrzeugarten wechseln ab (variant). Farben: Farbe der Spielerin wie überall im Spiel.
   Masse in mm (1:87), Front nach +x, Mitte der Länge bei x = 0, Boden bei y = 0. */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const PENCIL = "#2a2a2a",
  GLASS = "#cfe2f0",
  GLASS2 = "#9fc3dc",
  DARKGLASS = "#2e3a44",
  TYRE = "#3b3b3b",
  HUB = "#d9d9d6",
  WHITE = "#f7f7f3";
const matC = {},
  lineMat = new THREE.LineBasicMaterial({ color: PENCIL });
const SCHEIBE_MAT = new THREE.MeshLambertMaterial({ color: "#2e3a44", side: THREE.DoubleSide });
const lam = c => matC[c] || (matC[c] = new THREE.MeshLambertMaterial({ color: c }));
const shade = (hex, f) => {
  const c = new THREE.Color(hex);
  if (f > 0) c.lerp(new THREE.Color("#ffffff"), f);
  else c.multiplyScalar(1 + f);
  return "#" + c.getHexString();
};
function outline(m, ang = 28) {
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, ang), lineMat);
  e.position.copy(m.position);
  e.rotation.copy(m.rotation);
  e.scale.copy(m.scale);
  return e;
}
function add(g, m, ang) {
  g.add(m);
  if (ang !== false) g.add(outline(m, ang));
  return m;
}
function shape(pts) {
  const s = new THREE.Shape(),
    n = pts.length,
    P = pts.map(p => ({ x: p[0], y: p[1], r: p[2] || 0 }));
  for (let i = 0; i < n; i++) {
    const a = P[(i - 1 + n) % n],
      b = P[i],
      c = P[(i + 1) % n];
    if (!b.r) {
      i ? s.lineTo(b.x, b.y) : s.moveTo(b.x, b.y);
      continue;
    }
    const da = Math.hypot(a.x - b.x, a.y - b.y),
      dc = Math.hypot(c.x - b.x, c.y - b.y),
      r = Math.min(b.r, da / 2, dc / 2);
    const p1 = { x: b.x + ((a.x - b.x) / da) * r, y: b.y + ((a.y - b.y) / da) * r },
      p2 = { x: b.x + ((c.x - b.x) / dc) * r, y: b.y + ((c.y - b.y) / dc) * r };
    i ? s.lineTo(p1.x, p1.y) : s.moveTo(p1.x, p1.y);
    s.quadraticCurveTo(b.x, b.y, p2.x, p2.y);
  }
  s.closePath();
  return s;
}
/* Seitenprofil (x längs, y hoch) mit runden Ecken, über die Breite extrudiert */
function profile(pts, width, color, bevel = 1.2) {
  const geo = new THREE.ExtrudeGeometry(shape(pts), {
    depth: Math.max(0.1, width - 2 * bevel),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 2,
    curveSegments: 6
  });
  geo.translate(0, 0, -Math.max(0.1, width - 2 * bevel) / 2);
  return new THREE.Mesh(geo, lam(color));
}
const rbox = (l, h, w, r, color) =>
  profile(
    [
      [-l / 2, 0, r],
      [l / 2, 0, r],
      [l / 2, h, r],
      [-l / 2, h, r]
    ],
    w,
    color,
    Math.min(r, 1.2)
  );
const box = (l, h, w, color) => new THREE.Mesh(new THREE.BoxGeometry(l, h, w), lam(color));
/* Rad (Wunsch 18.12.2026: Fahrzeuge viel genauer): Reifen mit Flanke, Felge, Nabe, 5 Radmuttern, Kotflügel-Bogen */
function wheel(g, x, z, r, w, bogen = true) {
  const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 20), lam(TYRE));
  t.rotation.x = Math.PI / 2;
  t.position.set(x, r, z);
  add(g, t, 40);
  const aussen = z >= 0 ? 1 : -1,
    fz = z + aussen * (w / 2 + 0.05);
  const fl = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.66, r * 0.66, 0.3, 16), lam(HUB));
  fl.rotation.x = Math.PI / 2;
  fl.position.set(x, r, fz);
  add(g, fl, 40);
  const nb = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.24, r * 0.3, 0.6, 10), lam("#9a9a9a"));
  nb.rotation.x = Math.PI / 2;
  nb.position.set(x, r, fz + aussen * 0.3);
  g.add(nb);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2,
      m = box(0.45, 0.45, 0.4, "#6d6d6d");
    m.position.set(x + Math.cos(a) * r * 0.42, r + Math.sin(a) * r * 0.42, fz + aussen * 0.2);
    g.add(m);
  }
  const ih = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.66, r * 0.66, w * 0.6, 12), lam(HUB));
  ih.rotation.x = Math.PI / 2;
  ih.position.set(x, r, z - aussen * w * 0.25);
  g.add(ih);
  if (bogen) {
    const ar = new THREE.Mesh(new THREE.TorusGeometry(r + 0.9, 0.55, 5, 14, Math.PI), lam("#2f2f2f"));
    ar.position.set(x, r, z + aussen * (w / 2 - 0.2));
    g.add(ar);
  }
}
const wheels = (g, xs, W, r, w = 3.2) => xs.forEach(x => [-1, 1].forEach(s => wheel(g, x, s * (W / 2 - w / 2 + 0.4), r, w)));
function flat(pts, color) {
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape(pts), { depth: 0.6, bevelEnabled: false, curveSegments: 4 }), lam(color));
  return m;
}
/* Fenster auf der Seitenwand (side = ±1) und vorne/hinten */
function pane(g, x, y, l, h, z, side, color = GLASS, r = 1.2) {
  const m = flat(
    [
      [-l / 2, -h / 2, r],
      [l / 2, -h / 2, r],
      [l / 2, h / 2, r],
      [-l / 2, h / 2, r]
    ],
    color
  );
  m.position.set(x, y, side > 0 ? z + 0.05 : -z - 0.65);
  add(g, m, 20);
  return m;
}
function front(g, x, y, w, h, color = GLASS2, r = 1.5) {
  const m = flat(
    [
      [-w / 2, -h / 2, r],
      [w / 2, -h / 2, r],
      [w / 2, h / 2, r],
      [-w / 2, h / 2, r]
    ],
    color
  );
  m.rotation.y = Math.PI / 2;
  m.position.set(x + Math.sign(x) * 1.6 - (x > 0 ? 0 : 0.6), y, 0);
  add(g, m, 20);
  return m;
}
/* schräge Scheibe zwischen zwei Profilpunkten */
function slope(g, a, b, w, color = GLASS2, inset = 1.4, out = 1.1) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    L = Math.hypot(dx, dy),
    nx = (dy / L) * Math.sign(a[0] || 1),
    ny = Math.abs(dx / L);
  const ux = dx / L,
    uy = dy / L,
    A = [a[0] + ux * inset + nx * out, a[1] + uy * inset + ny * out],
    B = [b[0] - ux * inset + nx * out, b[1] - uy * inset + ny * out],
    z = w / 2;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute([A[0], A[1], -z, A[0], A[1], z, B[0], B[1], z, A[0], A[1], -z, B[0], B[1], z, B[0], B[1], -z], 3)
  );
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }));
  g.add(m);
  g.add(outline(m, 10));
  return m;
}
/* Lichter vorne und hinten, dazu (Strassenfahrzeuge) Stossstangen, Nummernschilder, Blinker, Nebellicht, Rückfahrlicht.
   opt: vorne/hinten (bei Gelenkbus-Teilen nur eines), strasse (Schild und Stossstange) */
const SCHILD = {};
function schildMat(t) {
  if (SCHILD[t]) return SCHILD[t];
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 32;
  const x = c.getContext("2d");
  x.fillStyle = "#ffffff";
  x.fillRect(0, 0, 128, 32);
  x.strokeStyle = "#222";
  x.lineWidth = 3;
  x.strokeRect(2, 2, 124, 28);
  x.fillStyle = "#e5372a";
  x.fillRect(8, 8, 12, 16);
  x.fillStyle = "#222";
  x.font = "bold 22px sans-serif";
  x.textBaseline = "middle";
  x.fillText(t, 26, 17);
  const tx = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tx.colorSpace = THREE.SRGBColorSpace;
  return (SCHILD[t] = new THREE.MeshBasicMaterial({ map: tx }));
}
function lights(g, xf, xr, y, W, opt = {}) {
  const vorne = opt.vorne !== false,
    hinten = opt.hinten !== false,
    strasse = opt.strasse !== false;
  [-1, 1].forEach(s => {
    if (vorne) {
      const ring = box(0.5, 2.4, 3.6, "#c9ccd0");
      ring.position.set(xf + 0.2, y, s * (W / 2 - 2.8));
      add(g, ring, 30);
      const a = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.6, 2.8), new THREE.MeshBasicMaterial({ color: "#fff6c8" }));
      a.position.set(xf + 0.45, y, s * (W / 2 - 2.8));
      g.add(a);
      const bl = box(0.5, 1, 1.2, "#ff9a1f");
      bl.position.set(xf + 0.3, y, s * (W / 2 - 0.6));
      g.add(bl);
      if (strasse) {
        const nl = box(0.5, 0.9, 1.6, "#fff6c8");
        nl.position.set(xf + 0.4, y - 3.2, s * (W / 2 - 3.2));
        g.add(nl);
        const sb = box(0.8, 0.8, 1.6, "#ff9a1f");
        sb.position.set(xf - Math.min(9, Math.abs(xf - xr) * 0.18), y + 0.6, s * (W / 2 + 0.1));
        g.add(sb);
      }
    }
    if (hinten) {
      const b = box(0.6, 2.4, 3.2, "#e5372a");
      b.position.set(xr - 0.3, y, s * (W / 2 - 2.4));
      add(g, b, 30);
      const bo = box(0.6, 0.9, 1.4, "#ff9a1f");
      bo.position.set(xr - 0.35, y + 1.9, s * (W / 2 - 1.6));
      g.add(bo);
      const rw = box(0.6, 0.9, 1.4, "#f4f4f4");
      rw.position.set(xr - 0.35, y - 1.9, s * (W / 2 - 1.6));
      g.add(rw);
    }
  });
  if (!strasse) return;
  [vorne ? [xf, 1] : null, hinten ? [xr, -1] : null].filter(Boolean).forEach(([x, d]) => {
    const st = rboxX(1.8, 2.2, W + 0.4, 0.6, "#3c3c3c");
    st.position.set(x + d * 0.4, Math.max(1.4, y - 4.6), 0);
    add(g, st, 30);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 1.9), schildMat(d > 0 ? "ZH 1087" : "ZH 1087"));
    pl.rotation.y = d > 0 ? Math.PI / 2 : -Math.PI / 2;
    pl.position.set(x + d * 1.4, Math.max(1.4, y - 4.6) + 1.1, 0);
    g.add(pl);
  });
}
/* Stossstange quer (Länge = Breite des Fahrzeugs) */
function rboxX(l, h, w, r, color) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(l, h, w), lam(color));
  m.geometry.translate(0, h / 2, 0);
  return m;
}
function tube(g, a, b, r, color) {
  const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)),
    L = v.length(),
    m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 7), lam(color));
  m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
  g.add(m);
  return m;
}
function sphere(g, p, r, color) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), lam(color));
  m.position.set(...p);
  g.add(m);
  g.add(outline(m, 60));
  return m;
}

/* ---------------- Ausstattung (Wunsch 18.12.2026: «saubere 3D-Modelle, 5× mehr Details») ----------------
   Kleine Teile, die alle Modelle teilen: Spiegel, Scheibenwischer, Türgriffe, Türfugen, Antenne, Auspuff,
   Dachaufbauten, Trittstufen, Seitenschutz, Tank, Schmutzfänger, Puffer. Alles aus wenigen Farben, damit
   verschmelze() die Teile pro Fahrzeug zu wenigen Formen zusammenfassen kann. */
function teil(g, l, h, w, x, y, z, color, kante = 25) {
  const m = box(l, h, w, color);
  m.position.set(x, y, z);
  if (kante === false) g.add(m);
  else add(g, m, kante);
  return m;
}
function spiegel(g, x, y, W, gross = false) {
  [-1, 1].forEach(s => {
    const arm = gross ? 4.5 : 1.2,
      ex = x + (gross ? 1.2 : 0.2),
      ey = y + (gross ? 1.2 : 0),
      hl = gross ? [1.2, 6.5, 2.8] : [1.4, 2.1, 3],
      hz = s * (W / 2 + arm + hl[2] / 2 - 0.6),
      hy = gross ? ey - 3 : ey;
    tube(g, [x, y, s * (W / 2 - 0.2)], [ex, ey, s * (W / 2 + arm)], gross ? 0.35 : 0.3, "#3a3a3a");
    if (gross) tube(g, [x, y - 6, s * (W / 2 - 0.2)], [ex, hy - 3, s * (W / 2 + arm)], 0.3, "#3a3a3a");
    teil(g, hl[0], hl[1], hl[2], ex, hy, hz, "#2f2f2f");
    teil(g, 0.2, hl[1] - 0.6, hl[2] - 0.6, ex - hl[0] / 2 - 0.12, hy, hz, "#bcd6ea", false);
  });
}
/* Scheibenwischer auf der Frontscheibe: a = unten, b = oben (x, y), Breite der Scheibe w */
function wischer(g, a, b, w, n = 2) {
  for (let i = 0; i < n; i++) {
    const z = n === 1 ? 0 : -w / 2 + ((i + 0.5) * w) / n - w * 0.08,
      p0 = [a[0] + 0.5, a[1] + 0.5, z],
      p1 = [a[0] + (b[0] - a[0]) * 0.55 + 0.5, a[1] + (b[1] - a[1]) * 0.55 + 0.5, z + w / (n * 2.6)];
    tube(g, p0, p1, 0.22, "#222222");
  }
}
function griffe(g, xs, y, W) {
  xs.forEach(x => [-1, 1].forEach(s => teil(g, 2, 0.5, 0.4, x, y, s * (W / 2 + 0.2), "#3a3a3a", false)));
}
function fugen(g, xs, y0, y1, W, color = "#555555") {
  xs.forEach(x => [-1, 1].forEach(s => teil(g, 0.25, y1 - y0, 0.2, x, (y0 + y1) / 2, s * (W / 2 + 0.12), color, false)));
}
function antenne(g, x, y) {
  tube(g, [x, y, 0], [x - 2.5, y + 6, 0], 0.15, "#333333");
  sphere(g, [x - 2.5, y + 6, 0], 0.3, "#333333");
}
function auspuff(g, x, z) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 3.5, 10), lam("#8a8a8a"));
  m.rotation.z = Math.PI / 2;
  m.position.set(x, 1.6, z);
  add(g, m, 40);
}
function dachkiste(g, l, h, w, x, y, z = 0, color = "#d9d9d6") {
  const m = rbox(l, h, w, Math.min(1, h / 2), color);
  m.position.set(x, y, z);
  add(g, m, 30);
  return m;
}
function stufe(g, x, W, y = 2.2, l = 6) {
  [-1, 1].forEach(s => teil(g, l, 0.6, 2.4, x, y, s * (W / 2 - 0.4), "#555555"));
}
function seitenschutz(g, x0, x1, y, W) {
  [-1, 1].forEach(s =>
    [0, 2.2].forEach(dy => teil(g, Math.abs(x1 - x0), 0.7, 0.5, (x0 + x1) / 2, y + dy, s * (W / 2 - 0.6), "#9a9a9a", false))
  );
}
function tank(g, x, W, s = 1, l = 12, r = 2.6) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 14), lam("#c9ccd0"));
  m.rotation.z = Math.PI / 2;
  m.position.set(x, r + 2.4, s * (W / 2 - r - 0.6));
  add(g, m, 40);
}
function schmutzfaenger(g, x, W) {
  [-1, 1].forEach(s => teil(g, 0.4, 4, 3.4, x, 3.4, s * (W / 2 - 2), "#222222", false));
}
function kennleuchte(g, x, y, z) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 1.6, 10), lam("#ff9a1f"));
  m.position.set(x, y + 0.8, z);
  add(g, m, 40);
}
function puffer(g, x, d, y, W) {
  [-1, 1].forEach(s => {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 3, 10), lam("#555555"));
    st.rotation.z = Math.PI / 2;
    st.position.set(x + d * 1.5, y, s * W * 0.3);
    g.add(st);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.5, 14), lam("#3a3a3a"));
    t.rotation.z = Math.PI / 2;
    t.position.set(x + d * 3.1, y, s * W * 0.3);
    add(g, t, 40);
  });
  teil(g, 3.4, 1.2, 1.6, x + d * 1.7, y - 1.6, 0, "#3a3a3a");
  teil(g, 1, 2.6, W * 0.8, x + d * 0.3, y - 3.4, 0, "#2f2f2f");
}
/* Schild mit Liniennummer */
const numTex = {};
function numberMat(t) {
  if (numTex[t]) return numTex[t];
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 48;
  const x = c.getContext("2d");
  x.fillStyle = "#1e1e1e";
  x.fillRect(0, 0, 128, 48);
  x.fillStyle = "#ffb000";
  x.font = "bold 36px sans-serif";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText(String(t).slice(0, 5), 64, 26);
  const tx = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tx.colorSpace = THREE.SRGBColorSpace;
  return (numTex[t] = new THREE.MeshBasicMaterial({ map: tx }));
}
function sign(g, x, y, w, h, t) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), numberMat(t || ""));
  m.rotation.y = Math.PI / 2;
  m.position.set(x, y, 0);
  g.add(m);
}

/* ---------------- Velo mit Fahrerin (L 21, B 7, H ~20) ---------------- */
function bikeWheel(g, x, r) {
  const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.45, 6, 22), lam(TYRE));
  t.position.set(x, r + 0.45, 0);
  g.add(t);
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI;
    tube(g, [x + Math.cos(a) * r, r + 0.45 + Math.sin(a) * r, 0], [x - Math.cos(a) * r, r + 0.45 - Math.sin(a) * r, 0], 0.09, "#9a9a9a");
  }
}
export function velo(col, L = 21) {
  const g = new THREE.Group(),
    k = L / 21,
    r = 3.9;
  bikeWheel(g, -6.6, r);
  bikeWheel(g, 6.6, r);
  const y = r + 0.45,
    R = [-6.6, y, 0],
    F = [6.6, y, 0],
    BB = [-0.6, y - 0.2, 0],
    S = [-2.4, y + 6.4, 0],
    H = [4.6, y + 6.9, 0];
  [
    [R, BB],
    [BB, S],
    [S, R],
    [S, H],
    [H, BB],
    [H, F]
  ].forEach(([a, b]) => tube(g, a, b, 0.42, col));
  tube(g, H, [4.2, y + 9, 0], 0.35, "#555");
  tube(g, [4.2, y + 9, -2.6], [4.2, y + 9, 2.6], 0.35, "#555");
  const sad = rbox(3.2, 0.9, 1.6, 0.4, "#333");
  sad.position.set(-2.8, y + 7, 0);
  g.add(sad);
  sphere(g, [5, 8.4, 0], 0.6, "#ffc93c");
  const back = box(2.6, 0.4, 2.6, "#333");
  back.position.set(-6.2, 9.2, 0);
  g.add(back);
  const skin = "#f2c9a0",
    shirt = shade(col, -0.15),
    pants = "#3a3a52";
  tube(g, [-2.6, 11.8, 1], [-0.2, 7, 1.4], 0.75, pants);
  tube(g, [-2.6, 11.8, -1], [-1.2, 6.4, -1.4], 0.75, pants);
  tube(g, [-2.4, 12, 0], [0.6, 17.4, 0], 1.6, shirt);
  tube(g, [0.6, 17, 1.2], [4.2, 13.2, 2.4], 0.5, shirt);
  tube(g, [0.6, 17, -1.2], [4.2, 13.2, -2.4], 0.5, shirt);
  sphere(g, [1.4, 20.2, 0], 1.7, skin);
  const hel = new THREE.Mesh(new THREE.SphereGeometry(1.95, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), lam(WHITE));
  hel.position.set(1.3, 20.5, 0);
  g.add(hel);
  g.add(outline(hel, 60));
  g.scale.setScalar(k);
  /* Ausstattung: Kurbel und Pedale, Kettenblatt, Kette, Klingel, Licht, Rückstrahler, Schutzbleche, Ständer, Flasche */
  const kb = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.18, 5, 16), lam("#8a8a8a"));
  kb.position.set(BB[0], BB[1], 0.9);
  g.add(kb);
  tube(g, [BB[0] - 1.4, BB[1] + 0.2, 0.9], [R[0], R[1], 0.9], 0.08, "#444444");
  tube(g, [BB[0] - 1.4, BB[1] - 0.6, 0.9], [R[0], R[1] - 0.8, 0.9], 0.08, "#444444");
  [-1, 1].forEach(z => {
    tube(g, [BB[0], BB[1], z * 1.1], [BB[0] + z * 1.8, BB[1] - z * 1.2, z * 1.4], 0.18, "#555555");
    teil(g, 1.6, 0.35, 1.1, BB[0] + z * 1.8, BB[1] - z * 1.2, z * 2, "#2b2b2b", false);
  });
  sphere(g, [4.6, y + 9.2, -1.8], 0.45, "#e0e0e0");
  teil(g, 0.8, 1, 1, 5.4, y + 8.2, 0, "#fff6c8", false);
  teil(g, 0.3, 0.8, 1, -7.4, y + 4.6, 0, "#e5372a", false);
  [-6.6, 6.6].forEach(x => {
    const sb = new THREE.Mesh(new THREE.TorusGeometry(r + 0.7, 0.22, 3, 12, Math.PI * 0.7), lam("#555555"));
    sb.position.set(x, r + 0.45, 0);
    sb.rotation.z = Math.PI * 0.15;
    sb.scale.z = 1.6;
    g.add(sb);
  });
  tube(g, [-1.5, y - 0.2, -0.8], [-3, 0.2, -2.2], 0.15, "#555555");
  const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 3, 8), lam("#41c46a"));
  fl.position.set(1.8, y + 2.6, 0);
  fl.rotation.z = -0.9;
  g.add(fl);
  return g;
}

/* ---------------- Auto (L 52, B 21, H 17) ---------------- */
export function autoKiste(col, L = 52, W0 = 21) {
  const g = new THREE.Group(),
    W = W0 - 1;
  const low = rbox(52, 7.5, W, 1.2, col);
  low.position.y = 2;
  add(g, low);
  const cab = profile(
    [
      [-17, 9.4, 0.8],
      [9, 9.4, 0.8],
      [3, 16.4, 1],
      [-14, 16.4, 1]
    ],
    W - 2,
    WHITE,
    0.8
  );
  add(g, cab);
  [
    [-10, 8.5],
    [-1.2, 6.4]
  ].forEach(([x, l]) => [1, -1].forEach(s => pane(g, x, 12.8, l, 4.6, (W - 2) / 2, s, GLASS, 0.8)));
  slope(g, [9, 9.4], [3, 16.4], W - 4, GLASS2, 1, 0.9);
  slope(g, [-17, 9.4], [-14, 16.4], W - 4, GLASS2, 1, 0.9);
  wheels(g, [-16, 16], W, 4);
  lights(g, 26, -26, 7, W);
  g.scale.x = L / 52;
  /* Ausstattung */
  spiegel(g, 8, 10.6, W - 2);
  wischer(g, [9, 9.4], [3, 16.4], W - 4);
  griffe(g, [1.5, -8.5], 8.6, W);
  fugen(g, [4.2, -5.6, -15.6], 3.4, 9.3, W);
  teil(g, 0.5, 3.2, W - 10, 26.2, 6.2, 0, "#555555");
  for (let i = 0; i < 3; i++) teil(g, 0.6, 0.35, W - 11, 26.4, 5.2 + i, 0, "#888888", false);
  antenne(g, -13, 16.4);
  auspuff(g, -26.4, -W / 2 + 4);
  teil(g, 22, 0.5, W - 4, -4, 16.7, 0, "#d9d9d6", false);
  return g;
}
export function autoKombi(col, L = 52, W0 = 21) {
  const g = new THREE.Group(),
    W = W0 - 0.5;
  const body = profile(
    [
      [-26, 2.2, 1.5],
      [26, 2.2, 2],
      [26.4, 7.8, 3],
      [13, 9.4, 3],
      [6, 16, 2.5],
      [-24, 16.2, 2.5],
      [-26, 13, 1.5]
    ],
    W,
    col,
    1.4
  );
  add(g, body);
  [
    [-1, 9.5],
    [-11.5, 9],
    [-20.5, 6.5]
  ].forEach(([x, l]) => [1, -1].forEach(s => pane(g, x, 12.7, l, 5, W / 2, s)));
  slope(g, [13, 9.4], [6, 16], W - 4, GLASS2, 2, 1.9);
  front(g, -27.6, 13, W - 6, 4.6, GLASS2, 1);
  [-1, 1].forEach(s => {
    const r = box(30, 0.7, 0.7, "#555");
    r.position.set(-8, 16.9, s * 7);
    g.add(r);
  });
  wheels(g, [-16.5, 16.5], W, 4.2);
  lights(g, 26.3, -26.3, 7.6, W);
  g.scale.x = L / 52;
  /* Ausstattung */
  spiegel(g, 12, 10.6, W);
  wischer(g, [13, 9.4], [6, 16], W - 4);
  griffe(g, [4.5, -7], 10.2, W);
  fugen(g, [9.6, -5.8, -16.4], 3.2, 9, W);
  teil(g, 0.5, 3, W - 9, 26.6, 5.6, 0, "#555555");
  for (let i = 0; i < 3; i++) teil(g, 0.6, 0.35, W - 10, 26.8, 4.6 + i, 0, "#888888", false);
  antenne(g, -21, 16.2);
  auspuff(g, -26.4, -W / 2 + 4);
  teil(g, 0.4, 1.4, 6, -26.4, 11, 0, "#3a3a3a", false);
  return g;
}

/* ---------------- Bus (L 115, B 29, H 35) ---------------- */
export function stadtbus(col, line, L = 115, W0 = 29) {
  const g = new THREE.Group(),
    W = W0 - 1,
    h = L / 2;
  const b = profile(
    [
      [-h, 2.5, 3],
      [h, 2.5, 3],
      [h, 33, 5],
      [-h, 33, 5]
    ],
    W,
    WHITE,
    1.5
  );
  add(g, b);
  const skirt = rbox(L - 1, 9, W + 0.3, 2, col);
  skirt.position.y = 2.6;
  add(g, skirt, 40);
  [1, -1].forEach(s => pane(g, -2, 22.5, L - 11, 13, W / 2, s, GLASS2, 2));
  [h - 8, 5, -15].forEach(x => pane(g, x, 16.6, 8.5, 22.5, W / 2, 1, "#8fb3cc", 1)); /* Türen: vor der Vorderachse, Mitte, hinten */
  front(g, h + 0.4, 19.5, W - 5, 17, GLASS2, 2.5);
  sign(g, h + 2.4, 30.2, W - 8, 3.6, line);
  wheels(g, [-h + 23.5, h - 20.5], W, 5.2, 3.6);
  lights(g, h + 0.1, -h - 0.1, 7, W);
  /* Ausstattung */
  spiegel(g, h - 1.5, 27, W, true);
  wischer(g, [h + 0.5, 11.5], [h + 0.5, 27.5], W - 6, 2);
  dachkiste(g, 26, 4, W - 8, -h + 26, 33);
  dachkiste(g, 7, 1.4, 9, 6, 33);
  dachkiste(g, 7, 1.4, 9, h - 18, 33);
  [h - 8, 5, -15].forEach(x => [-4.6, 4.6].forEach(d => teil(g, 0.5, 23, 0.4, x + d, 16.6, W / 2 + 0.25, "#444444", false)));
  [h - 8, 5, -15].forEach(x => teil(g, 0.4, 23, 0.4, x, 16.6, W / 2 + 0.3, "#444444", false));
  [-1, 1].forEach(z => {
    for (let x = -h + 8; x < h - 10; x += 15) teil(g, 1, 12, 0.3, x, 22.5, z * (W / 2 + 0.35), "#3a3a3a", false);
  });
  teil(g, 0.5, 9, W - 8, -h - 0.3, 12, 0, "#555555");
  for (let i = 0; i < 4; i++) teil(g, 0.6, 0.4, W - 9, -h - 0.5, 8.5 + i * 2.2, 0, "#888888", false);
  for (let x = -h + 8; x < h - 6; x += 24) [-1, 1].forEach(z => teil(g, 1.4, 0.8, 0.6, x, 4.4, z * (W / 2 + 0.3), "#ff9a1f", false));
  teil(g, 0.4, 2.2, 7, h + 0.6, 4.6, 0, "#3c3c3c", false);
  return g;
}
export function postbus(col, line, L = 115, W0 = 29) {
  const g = new THREE.Group(),
    W = W0 - 1,
    h = L / 2;
  const b = profile(
    [
      [-h, 2.5, 2.5],
      [h - 3.5, 2.5, 3],
      [h, 12, 6],
      [h - 0.5, 33, 7],
      [-h, 33, 5]
    ],
    W,
    col,
    1.6
  );
  add(g, b);
  [1, -1].forEach(s => {
    pane(g, -1, 23, L - 9, 12.5, W / 2, s, DARKGLASS, 2);
    const st = box(L - 5, 1.4, 0.5, shade(col, -0.35));
    st.position.set(-1, 13.5, s * (W / 2 + 0.3));
    g.add(st);
  });
  front(g, h + 0.1, 23, W - 5, 18, DARKGLASS, 3);
  sign(g, h + 1.9, 30.6, W - 9, 3.4, line);
  wheels(g, [-h + 24.5, h - 21.5], W, 5.2, 3.6);
  lights(g, h, -h - 0.1, 7, W);
  /* Ausstattung */
  spiegel(g, h - 1.5, 27, W, true);
  wischer(g, [h + 0.5, 14.5], [h + 0.5, 31.5], W - 6, 2);
  dachkiste(g, 26, 4, W - 8, -h + 26, 33);
  dachkiste(g, 7, 1.4, 9, 6, 33);
  dachkiste(g, 7, 1.4, 9, h - 18, 33);
  [h - 8, 5, -15].forEach(x => [-4.6, 4.6].forEach(d => teil(g, 0.5, 23, 0.4, x + d, 16.6, W / 2 + 0.25, "#444444", false)));
  [h - 8, 5, -15].forEach(x => teil(g, 0.4, 23, 0.4, x, 16.6, W / 2 + 0.3, "#444444", false));
  [-1, 1].forEach(z => {
    for (let x = -h + 8; x < h - 10; x += 15) teil(g, 1, 12, 0.3, x, 22.5, z * (W / 2 + 0.35), "#3a3a3a", false);
  });
  teil(g, 0.5, 9, W - 8, -h - 0.3, 12, 0, "#555555");
  for (let i = 0; i < 4; i++) teil(g, 0.6, 0.4, W - 9, -h - 0.5, 8.5 + i * 2.2, 0, "#888888", false);
  for (let x = -h + 8; x < h - 6; x += 24) [-1, 1].forEach(z => teil(g, 1.4, 0.8, 0.6, x, 4.4, z * (W / 2 + 0.3), "#ff9a1f", false));
  teil(g, 0.4, 2.2, 7, h + 0.6, 4.6, 0, "#3c3c3c", false);
  return g;
}

/* ---------------- Lastwagen (L 115, B 29, H 40) ---------------- */
function cab(g, x0, col, W, H = 33, L = 115) {
  const c = profile(
    [
      [x0 - 26, 4, 1.5],
      [x0, 4, 2],
      [x0 + 0.3, 22, 3],
      [x0 - 3.5, H, 3],
      [x0 - 26, H, 2]
    ],
    W,
    col,
    1.5
  );
  add(g, c);
  slope(g, [x0 + 0.3, 22], [x0 - 3.5, H], W - 6, GLASS2, 1.2, 1.1);
  [1, -1].forEach(s => pane(g, x0 - 10, 26, 10, 8, W / 2, s, GLASS, 1.2));
  const gr = box(0.6, 6, W - 10, "#555");
  gr.position.set(x0 + 1.4, 12, 0);
  g.add(gr);
  const ch = box(L - 1, 3, W - 8, "#3a3a3a");
  ch.position.set(0, 4.5, 0);
  g.add(ch);
}
export function kastenwagen(col, L = 115, W0 = 29) {
  const g = new THREE.Group(),
    W = W0 - 1,
    h = L / 2;
  cab(g, h, col, W, 33, L);
  const bl = L - 31,
    k = rbox(bl, 34, W, 1.2, WHITE);
  k.position.set(-h + bl / 2, 6, 0);
  add(g, k);
  [1, -1].forEach(s => {
    for (let i = 0; i < 6; i++) {
      const r = box(0.4, 31, 0.4, "#bbb");
      r.position.set(-h + 2.5 + (i * bl) / 6, 22.5, s * (W / 2 + 0.2));
      g.add(r);
    }
  });
  wheels(g, [-h + 19.5, -h + 30.5, h - 13.5], W, 5.4, 3.8);
  lights(g, h + 0.1, -h, 9, W);
  /* Ausstattung */
  spiegel(g, h - 2, 26, W, true);
  wischer(g, [h + 0.3, 22], [h - 3.5, 33], W - 6, 2);
  teil(g, 5, 0.8, W - 3, h - 2.5, 33.6, 0, shade(col, -0.25));
  [-8, 8].forEach(z => kennleuchte(g, h - 12, 33, z));
  stufe(g, h - 13, W, 3, 6);
  griffe(g, [h - 6], 20, W);
  fugen(g, [h - 18.5], 5, 31, W);
  tank(g, h - 30, W, 1);
  teil(g, 7, 5, 4, h - 30, 5, -(W / 2 - 2.6), "#3a3a3a");
  seitenschutz(g, h - 37, -h + 37, 4, W);
  schmutzfaenger(g, -h + 12.5, W);
  teil(g, 0.4, 28, 0.4, -h - 0.25, 21, 0, "#555555", false);
  return g;
}
export function planenwagen(col, L = 115, W0 = 29) {
  const g = new THREE.Group(),
    W = W0 - 1,
    h = L / 2;
  cab(g, h, col, W, 33, L);
  const bl = L - 31,
    bed = rbox(bl, 4, W, 0.8, "#8a6a45");
  bed.position.set(-h + bl / 2, 7, 0);
  add(g, bed);
  const tarp = profile(
    [
      [-h + 0.5, 11, 1],
      [-h + bl - 0.5, 11, 1],
      [-h + bl - 0.5, 33, 6],
      [-h + 0.5, 33, 6]
    ],
    W - 0.5,
    shade(col, 0.45),
    1.2
  );
  add(g, tarp);
  [1, -1].forEach(s => {
    for (let i = 0; i < 5; i++) {
      const r = box(0.5, 21, 0.4, shade(col, -0.2));
      r.position.set(-h + 7.5 + (i * (bl - 10)) / 4, 22, s * (W / 2));
      g.add(r);
    }
  });
  wheels(g, [-h + 19.5, -h + 30.5, h - 13.5], W, 5.4, 3.8);
  lights(g, h + 0.1, -h, 9, W);
  /* Ausstattung */
  spiegel(g, h - 2, 26, W, true);
  wischer(g, [h + 0.3, 22], [h - 3.5, 33], W - 6, 2);
  teil(g, 5, 0.8, W - 3, h - 2.5, 33.6, 0, shade(col, -0.25));
  [-8, 8].forEach(z => kennleuchte(g, h - 12, 33, z));
  stufe(g, h - 13, W, 3, 6);
  griffe(g, [h - 6], 20, W);
  fugen(g, [h - 18.5], 5, 31, W);
  tank(g, h - 30, W, 1);
  teil(g, 7, 5, 4, h - 30, 5, -(W / 2 - 2.6), "#3a3a3a");
  seitenschutz(g, h - 37, -h + 37, 4, W);
  schmutzfaenger(g, -h + 12.5, W);
  teil(g, 0.4, 28, 0.4, -h - 0.25, 21, 0, "#555555", false);
  return g;
}

/* ---------------- Fahrerin/Fahrer auf Zweirad ---------------- */
function rider(g, col, x0 = 0, seatY = 11.8, reach = 4.2, helmet = WHITE) {
  const skin = "#f2c9a0",
    shirt = shade(col, -0.15),
    pants = "#3a3a52";
  tube(g, [x0 - 2.6, seatY, 1], [x0 - 0.2, seatY - 4.8, 1.4], 0.75, pants);
  tube(g, [x0 - 2.6, seatY, -1], [x0 - 1.2, seatY - 5.4, -1.4], 0.75, pants);
  tube(g, [x0 - 2.4, seatY + 0.2, 0], [x0 + 0.6, seatY + 5.6, 0], 1.6, shirt);
  [1, -1].forEach(z => tube(g, [x0 + 0.6, seatY + 5.2, z * 1.2], [x0 + reach, seatY + 1.6, z * 2.4], 0.5, shirt));
  sphere(g, [x0 + 1.4, seatY + 8.4, 0], 1.7, skin);
  const hel = new THREE.Mesh(new THREE.SphereGeometry(1.95, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), lam(helmet));
  hel.position.set(x0 + 1.3, seatY + 8.7, 0);
  g.add(hel);
  g.add(outline(hel, 60));
}
function blaulicht(g, x, y, w) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.2, w), new THREE.MeshBasicMaterial({ color: "#2f6fd8" }));
  m.position.set(x, y + 1.1, 0);
  g.add(m);
  g.add(outline(m, 20));
  m.userData.bleibt = 1;
  g.userData.blau = m;
}

/* ---------------- Töff (L 24, B 9) ---------------- */
export function toeff(col, L = 24) {
  const g = new THREE.Group(),
    r = 3.6;
  [-8, 8].forEach(x => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r, 1.1, 8, 22), lam(TYRE));
    t.position.set(x, r + 1.1, 0);
    g.add(t);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 1.4, 12), lam(HUB));
    h.rotation.x = Math.PI / 2;
    h.position.set(x, r + 1.1, 0);
    g.add(h);
  });
  const body = profile(
    [
      [-6, 5, 1],
      [5, 5, 1.5],
      [7, 9, 2],
      [3, 11.2, 2],
      [-3, 10.2, 1.5],
      [-9, 9.4, 1]
    ],
    4.5,
    col,
    0.8
  );
  add(g, body);
  const seat = rbox(8, 1.4, 3.6, 0.6, "#2e2e2e");
  seat.position.set(-4.5, 10.2, 0);
  g.add(seat);
  tube(g, [5.6, 10, 0], [8, r + 1.1, 0], 0.55, "#666");
  tube(g, [5, 13.2, -3.4], [5, 13.2, 3.4], 0.4, "#444");
  tube(g, [6, 10.6, 0], [5, 13.2, 0], 0.4, "#444");
  sphere(g, [7.6, 11, 0], 0.9, "#ffc93c");
  const tail = box(0.6, 1, 2, "#e5372a");
  tail.position.set(-9.6, 9.6, 0);
  g.add(tail);
  rider(g, col, -4, 11.6, 4.6, col);
  g.scale.x = L / 24;
  /* Ausstattung: Spiegel, Auspuff, Kotflügel, Scheibe, Blinker, Schild */
  [-1, 1].forEach(z => {
    tube(g, [5, 13.2, z * 2.8], [4.4, 15.4, z * 3.6], 0.18, "#444444");
    teil(g, 0.4, 1, 1.6, 4.4, 15.6, z * 3.8, "#2b2b2b", false);
    teil(g, 0.7, 0.6, 0.7, 7.2, 10.4, z * 1.4, "#ff9a1f", false);
    teil(g, 0.7, 0.6, 0.7, -9.6, 9.4, z * 1.4, "#ff9a1f", false);
  });
  tube(g, [-2, 4.2, 2.4], [-10.5, 6.2, 2.6], 0.6, "#c9ccd0");
  const sch = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.4), schildMat("ZH 41"));
  sch.rotation.y = -Math.PI / 2;
  sch.position.set(-9.9, 8.2, 0);
  g.add(sch);
  const kf = new THREE.Mesh(new THREE.TorusGeometry(r + 1.5, 0.4, 3, 10, Math.PI * 0.6), lam(col));
  kf.position.set(8, r + 1.1, 0);
  kf.rotation.z = Math.PI * 0.2;
  kf.scale.z = 3.5;
  g.add(kf);
  const sc = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3, 3.6), new THREE.MeshLambertMaterial({ color: "#cfe2f0", transparent: true, opacity: 0.7 }));
  sc.position.set(6.4, 13.6, 0);
  sc.rotation.z = -0.35;
  g.add(sc);
  return g;
}
/* ---------------- Pizzakurier: Roller mit Pizzabox (L 26, B 9) ---------------- */
export function pizza(col, L = 26) {
  const g = new THREE.Group(),
    r = 2.9;
  [-8.6, 8.6].forEach(x => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r, 1, 8, 20), lam(TYRE));
    t.position.set(x, r + 1, 0);
    g.add(t);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 1.3, 12), lam(HUB));
    h.rotation.x = Math.PI / 2;
    h.position.set(x, r + 1, 0);
    g.add(h);
  });
  const body = profile(
    [
      [-11, 4.4, 2.5],
      [-3, 3.4, 1],
      [5.5, 3.4, 1],
      [9.6, 6, 2],
      [7.2, 13.2, 1],
      [6, 13.2, 1],
      [5, 6.6, 1],
      [-2, 6.6, 1],
      [-4, 9.4, 2.5],
      [-11.2, 9.4, 2.5]
    ],
    5,
    col,
    0.8
  );
  add(g, body);
  const seat = rbox(7, 1.4, 3.8, 0.6, "#2e2e2e");
  seat.position.set(-6.4, 9.4, 0);
  g.add(seat);
  tube(g, [6.6, 13.2, -3.6], [6.6, 13.2, 3.6], 0.4, "#444");
  sphere(g, [9, 9.6, 0], 0.9, "#ffc93c");
  const bx = rbox(7.6, 6.2, 7.6, 0.5, WHITE);
  bx.position.set(-11, 10.8, 0);
  add(g, bx);
  const lid = rbox(7.8, 1, 7.8, 0.4, "#e5372a");
  lid.position.set(-11, 16.9, 0);
  add(g, lid, 40);
  rider(g, col, -5.6, 10.8, 5.6, col);
  g.scale.x = L / 26;
  /* Ausstattung: Spiegel, Scheibe, Schild, Blinker */
  [-1, 1].forEach(z => {
    tube(g, [6.6, 13.2, z * 3.2], [6, 15.4, z * 3.8], 0.18, "#444444");
    teil(g, 0.4, 1, 1.6, 6, 15.6, z * 4, "#2b2b2b", false);
    teil(g, 0.7, 0.6, 0.7, 9.4, 8.2, z * 1.6, "#ff9a1f", false);
  });
  const sch = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.4), schildMat("ZH 87"));
  sch.rotation.y = -Math.PI / 2;
  sch.position.set(-11.3, 6.4, 0);
  g.add(sch);
  const sc = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4, 4.6), new THREE.MeshLambertMaterial({ color: "#cfe2f0", transparent: true, opacity: 0.7 }));
  sc.position.set(8.2, 15.4, 0);
  sc.rotation.z = -0.3;
  g.add(sc);
  return g;
}

/* ---------------- Polizei: Auto mit Streifen und Blaulicht ---------------- */
export function polizei(col, L = 52, W0 = 21) {
  const g = autoKombi(col, 52, W0),
    W = W0 - 0.5;
  [1, -1].forEach(s => {
    const st = box(48, 2.2, 0.4, WHITE);
    st.position.set(0, 6.4, s * (W / 2 + 0.35));
    g.add(st);
    const st2 = box(48, 0.7, 0.45, "#2f6fd8");
    st2.position.set(0, 6.4, s * (W / 2 + 0.4));
    g.add(st2);
  });
  blaulicht(g, -2, 16.2, W - 7);
  g.scale.x = L / 52;
  [1, -1].forEach(s2 => teil(g, 8, 1.2, 0.3, 12, 11, s2 * (W / 2 + 0.5), "#2f6fd8", false));
  teil(g, 1.4, 4, W - 6, 27.6, 5, 0, "#2b2b2b");
  return g;
}
/* ---------------- Ambulanz: Kastenwagen mit rotem Kreuz (L 62, B 24, H 29) ---------------- */
export function ambulanz(col, L = 62, W0 = 24) {
  const g = new THREE.Group(),
    W = W0 - 1,
    h = 31;
  const b = profile(
    [
      [-h, 3, 1.5],
      [h, 3, 2],
      [h + 0.3, 11, 3],
      [h - 9, 15.5, 3],
      [h - 13, 28, 2],
      [-h, 28, 2]
    ],
    W,
    WHITE,
    1.4
  );
  add(g, b);
  const sk = rbox(L - 1, 5, W + 0.3, 1.4, col);
  sk.position.y = 3;
  add(g, sk, 40);
  const st = box(L - 18, 2, W + 0.5, col);
  st.position.set(-7, 15, 0);
  g.add(st);
  slope(g, [h - 9, 15.5], [h - 13, 28], W - 4, GLASS2, 1.2, 1.1);
  [1, -1].forEach(s => pane(g, h - 16, 21.5, 7, 7, W / 2, s));
  [1, -1].forEach(s => {
    const c1 = box(7, 2.2, 0.5, "#e5372a"),
      c2 = box(2.2, 7, 0.5, "#e5372a");
    c1.position.set(-12, 21, s * (W / 2 + 0.35));
    c2.position.set(-12, 21, s * (W / 2 + 0.35));
    g.add(c1, c2);
  });
  blaulicht(g, h - 18, 28, W - 8);
  wheels(g, [-h + 12, h - 12], W, 4.4);
  lights(g, h + 0.2, -h - 0.2, 8, W);
  g.scale.x = L / 62;
  /* Ausstattung */
  spiegel(g, h - 9.5, 16.4, W);
  wischer(g, [h - 9, 15.5], [h - 13, 28], W - 4);
  griffe(g, [h - 13, -h + 8], 13.6, W);
  fugen(g, [h - 20, -4, -h + 0.5], 3.2, 27.4, W);
  teil(g, 0.3, 24, 0.4, -h - 0.15, 15, 0, "#555555", false);
  dachkiste(g, 12, 2.6, W - 10, -h + 12, 28);
  stufe(g, -h + 1, W - 10, 2.4, 3);
  auspuff(g, -h - 0.5, -W / 2 + 4);
  teil(g, 0.5, 3, W - 10, h + 0.4, 6.4, 0, "#555555");
  return g;
}
/* ---------------- Feuerwehr: Führerhaus, Geräteaufbau mit Rollläden, Leiter (L 100, B 29, H 36) ---------------- */
export function feuerwehr(col, L = 100, W0 = 29) {
  const g = new THREE.Group(),
    W = W0 - 1,
    h = L / 2;
  cab(g, h, col, W, 31, L);
  const bl = L - 30,
    k = rbox(bl, 27, W, 1.2, col);
  k.position.set(-h + bl / 2, 6, 0);
  add(g, k);
  [1, -1].forEach(s => {
    for (let i = 0; i < 4; i++) {
      const d = flat(
        [
          [-7, -9, 0.8],
          [7, -9, 0.8],
          [7, 9, 0.8],
          [-7, 9, 0.8]
        ],
        "#d9d9d6"
      );
      d.position.set(-h + 10 + (i * (bl - 6)) / 4, 18, s > 0 ? W / 2 + 0.05 : -W / 2 - 0.65);
      add(g, d, 20);
    }
  });
  [1, -1].forEach(s => tube(g, [-h + 2, 35, s * 5], [h - 6, 37.5, s * 5], 0.6, "#bdbdbd"));
  for (let i = 0; i < 9; i++) tube(g, [-h + 6 + i * 9, 35.3 + i * 0.27, -5], [-h + 6 + i * 9, 35.3 + i * 0.27, 5], 0.35, "#bdbdbd");
  blaulicht(g, h - 12, 31, W - 10);
  wheels(g, [-h + 18, h - 13.5], W, 5.4, 3.8);
  lights(g, h + 0.1, -h, 9, W);
  /* Ausstattung */
  spiegel(g, h - 2, 24, W, true);
  wischer(g, [h + 0.3, 22], [h - 3.5, 31], W - 6, 2);
  stufe(g, h - 13, W, 3, 6);
  griffe(g, [h - 6], 18, W);
  fugen(g, [h - 18.5], 5, 29, W);
  tank(g, h - 30, W, -1, 8, 2.2);
  schmutzfaenger(g, -h + 12, W);
  const rolle = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, W - 8, 16), lam("#d9d9d6"));
  rolle.rotation.x = Math.PI / 2;
  rolle.position.set(-h - 2, 18, 0);
  add(g, rolle, 40);
  teil(g, 1.2, 2, W - 4, -h - 0.6, 30, 0, "#bdbdbd");
  [-1, 1].forEach(z => tube(g, [-h + 6, 31, z * (W / 2 + 0.4)], [h - 30, 31, z * (W / 2 + 0.4)], 0.35, "#bdbdbd"));
  [-8, 8].forEach(z => kennleuchte(g, -h + 3, 33, z));
  return g;
}
/* ---------------- Neunplätzer: Kleinbus mit rundem Dach (L 58, B 22, H 21) ---------------- */
export function neunplaetzer(col, L = 58, W0 = 22) {
  const g = new THREE.Group(),
    W = W0 - 1,
    h = 29;
  const b = profile(
    [
      [-h, 2.5, 2],
      [h, 2.5, 2],
      [h + 0.2, 9, 3],
      [h - 4, 13, 3],
      [h - 8, 20.5, 4],
      [-h, 20.5, 4]
    ],
    W,
    col,
    1.5
  );
  add(g, b);
  const roof = profile(
    [
      [-h + 1, 19.4, 3],
      [h - 8.6, 19.4, 3],
      [h - 8.6, 21.6, 3],
      [-h + 1, 21.6, 3]
    ],
    W + 0.2,
    WHITE,
    1
  );
  add(g, roof);
  slope(g, [h - 4, 13], [h - 8, 20.5], W - 4, GLASS2, 1, 1.2);
  [1, -1].forEach(s =>
    [
      [h - 15, 9],
      [h - 27, 11],
      [-h + 14, 11],
      [-h + 4.5, 5]
    ].forEach(([x, l]) => pane(g, x, 15.6, l, 5.4, W / 2, s))
  );
  front(g, -h - 0.2, 15, W - 6, 5, GLASS2, 1);
  wheels(g, [-h + 12, h - 12], W, 4.2);
  lights(g, h + 0.2, -h - 0.2, 7.6, W);
  g.scale.x = L / 58;
  /* Ausstattung */
  spiegel(g, h - 4.4, 13.6, W);
  wischer(g, [h - 4, 13], [h - 8, 20.5], W - 4);
  griffe(g, [h - 13, -h + 10], 12.4, W);
  fugen(g, [h - 9.5, h - 20, -h + 8], 3, 12.5, W);
  teil(g, 0.5, 3, W - 9, h + 0.5, 6, 0, "#555555");
  [-1, 1].forEach(z => teil(g, 30, 0.7, 0.7, -6, 22.3, z * 7, "#555555", false));
  antenne(g, -h + 4, 21.6);
  auspuff(g, -h - 0.4, -W / 2 + 4);
  return g;
}
/* ---------------- Kleinbus (L 62, B 24, H 29) ---------------- */
export function kleinbus(col, line, L = 62, W0 = 24) {
  const g = new THREE.Group(),
    W = W0 - 1,
    h = L / 2;
  const b = profile(
    [
      [-h, 2.5, 2.5],
      [h, 2.5, 2.5],
      [h + 0.2, 26, 4],
      [-h, 27, 4]
    ],
    W,
    WHITE,
    1.4
  );
  add(g, b);
  const sk = rbox(L - 1, 7.5, W + 0.3, 1.6, col);
  sk.position.y = 2.6;
  add(g, sk, 40);
  [1, -1].forEach(s => pane(g, -1.5, 18.5, L - 12, 10, W / 2, s, GLASS2, 1.6));
  pane(g, h - 6, 15.4, 6.5, 19, W / 2, 1, "#8fb3cc", 1);
  front(g, h + 0.3, 15.8, W - 5, 12, GLASS2, 2);
  sign(g, h + 2.3, 24.4, W - 8, 2.8, line);
  wheels(g, [-h + 12, h - 12], W, 4.4);
  lights(g, h, -h, 6.5, W);
  /* Ausstattung */
  spiegel(g, h - 1, 20, W, true);
  wischer(g, [h + 0.4, 10.4], [h + 0.4, 22], W - 6, 2);
  dachkiste(g, 16, 2.6, W - 8, -6, 27);
  fugen(g, [h - 2.6, h - 9.4], 3, 25, W);
  [-18, -2, 14].forEach(x => teil(g, 1.2, 0.8, 1, x, 5, W / 2 + 0.2, "#ff9a1f", false));
  auspuff(g, -h - 0.4, -W / 2 + 4);
  return g;
}
/* ---------------- Gelenkbus und Tram: Teile mit Faltenbalg ---------------- */
function bellows(g, x, W, H) {
  for (let i = 0; i < 4; i++) {
    const r = rbox(0.9, H - 6, W - 3, 0.4, i % 2 ? "#4a4a4a" : "#6a6a6a");
    r.position.set(x - i * 1.1, 4.5, 0);
    g.add(r);
  }
}
export function busTeil(col, line, len, first, last, W0 = 29) {
  const g = new THREE.Group(),
    W = W0 - 1,
    h = len / 2,
    f = first ? 3 : 0.6,
    r = last ? 3 : 0.6;
  const b = profile(
    [
      [-h + (last ? 0 : 2.4), 2.5, r],
      [h, 2.5, f],
      [h, 33, first ? 5 : 0.6],
      [-h + (last ? 0 : 2.4), 33, last ? 5 : 0.6]
    ],
    W,
    WHITE,
    1.5
  );
  add(g, b);
  const sk = rbox(len - (last ? 1 : 3.4), 9, W + 0.3, 2, col);
  sk.position.set(last ? 0 : 1.2, 2.6, 0);
  add(g, sk, 40);
  [1, -1].forEach(s => pane(g, first ? -3 : last ? 1 : 0, 22.5, len - 14, 13, W / 2, s, GLASS2, 2));
  (first ? [h - 8, -h + 20] : [6]).forEach(x => pane(g, x, 16.6, 8.5, 22.5, W / 2, 1, "#8fb3cc", 1));
  if (first) {
    front(g, h + 0.4, 19.5, W - 5, 17, GLASS2, 2.5);
    sign(g, h + 2.4, 30.2, W - 8, 3.6, line);
    lights(g, h + 0.1, h, 7, W, { hinten: false });
    wheels(g, [h - 20.5, -h + 18], W, 5.2, 3.6);
  } else wheels(g, [-h + 22], W, 5.2, 3.6);
  if (last) lights(g, -h - 0.1, -h - 0.1, 7, W, { vorne: false });
  else bellows(g, -h + 2.2, W, 33);
  /* Ausstattung */
  dachkiste(g, Math.min(22, len * 0.3), 3.6, W - 8, 0, 33);
  (first ? [h - 8, -h + 20] : [6]).forEach(x => [-4.6, 0, 4.6].forEach(d => teil(g, 0.45, 23, 0.4, x + d, 16.6, W / 2 + 0.25, "#444444", false)));
  for (let x = -h + 10; x < h - 6; x += 24) [-1, 1].forEach(z => teil(g, 1.4, 0.8, 0.6, x, 4.4, z * (W / 2 + 0.3), "#ff9a1f", false));
  if (first) {
    spiegel(g, h - 1.5, 27, W, true);
    wischer(g, [h + 0.5, 11.5], [h + 0.5, 27.5], W - 6, 2);
  }
  if (last) {
    teil(g, 0.5, 9, W - 8, -h - 0.3, 12, 0, "#555555");
    for (let i = 0; i < 4; i++) teil(g, 0.6, 0.4, W - 9, -h - 0.5, 8.5 + i * 2.2, 0, "#888888", false);
  }
  return g;
}
export function tramTeil(col, line, len, first, last, W0 = 27) {
  const g = new THREE.Group(),
    W = W0 - 1,
    h = len / 2;
  const fr = first
      ? [
          [h - 4, 2.5, 3],
          [h, 13, 5],
          [h - 1.5, 34, 5]
        ]
      : [
          [h, 2.5, 0.6],
          [h, 34, 0.6]
        ],
    rr = last
      ? [
          [-h + 1.5, 34, 5],
          [-h, 13, 5],
          [-h + 4, 2.5, 3]
        ]
      : [
          [-h + 2.4, 34, 0.6],
          [-h + 2.4, 2.5, 0.6]
        ];
  const pts = [[-h + (last ? 4 : 2.4), 2.5, 0]].slice(0, 0).concat(fr, rr);
  const b = profile(pts, W, col, 1.5);
  add(g, b);
  const top = profile(
    [
      [-h + (last ? 3 : 2.4), 28, 1],
      [h - (first ? 3 : 0), 28, 1],
      [h - (first ? 3.4 : 0), 36, first ? 5 : 0.6],
      [-h + (last ? 3.4 : 2.4), 36, last ? 5 : 0.6]
    ],
    W - 1,
    WHITE,
    1
  );
  add(g, top);
  [1, -1].forEach(s => pane(g, 0, 19, len - (first || last ? 18 : 10), 11, W / 2, s, GLASS2, 1.6));
  if (first) {
    slope(g, [h, 13], [h - 1.5, 27], W - 6, GLASS2, 1, 1);
    sign(g, h + 0.2, 31.5, W - 9, 3.4, line);
    lights(g, h - 2, h - 2, 6.5, W, { hinten: false, strasse: false });
    tube(g, [-6, 36.5, 0], [4, 44, 0], 0.4, "#555");
    tube(g, [4, 44, 0], [-2, 47, 0], 0.4, "#555");
    const bow = box(1, 0.6, 12, "#555");
    bow.position.set(-2, 47.2, 0);
    g.add(bow);
  }
  if (last) lights(g, -h + 2, -h + 2, 6.5, W, { vorne: false, strasse: false });
  else bellows(g, -h + 2.2, W, 34);
  const bogie = box(Math.min(26, len * 0.5), 3, W - 6, "#3a3a3a");
  bogie.position.set(0, 1.6, 0);
  g.add(bogie);
  /* Ausstattung: Dachgeräte, Drehgestelle mit Rädern, Türen, Spiegel, Wischer, Schürzen */
  dachkiste(g, Math.min(20, len * 0.3), 3, W - 9, first ? -h + 16 : 0, 36);
  [-1, 1].forEach(sd => [-6, 6].forEach(dx => wheel(g, dx, sd * (W / 2 - 4), 2.6, 1.4, false)));
  [-1, 1].forEach(sd => teil(g, Math.min(26, len * 0.5) - 2, 2, 0.6, 0, 3.4, sd * (W / 2 - 2.6), "#2f2f2f"));
  const tn = Math.max(1, Math.round(len / 45));
  for (let i = 0; i < tn; i++) {
    const tx = -h + (len * (i + 0.5)) / tn;
    [-5, 0, 5].forEach(d => teil(g, 0.45, 24, 0.4, tx + d, 15, W / 2 + 0.25, "#444444", false));
    teil(g, 10, 0.5, 0.5, tx, 27.2, W / 2 + 0.25, "#444444", false);
  }
  if (first) {
    spiegel(g, h - 2.5, 24, W, true);
    wischer(g, [h, 14], [h - 1.5, 27], W - 8, 1);
    teil(g, 1.2, 4, W - 4, h - 2.4, 4, 0, "#3a3a3a");
  }
  if (last) teil(g, 1.2, 4, W - 4, -h + 2.4, 4, 0, "#3a3a3a");
  return g;
}

/* ---------------- Zug: Lok mit runder Nase, Wagen mit Fensterreihe (B 34, H 45) ---------------- */
export function zugTeil(col, len, first, last, W0 = 34) {
  const g = new THREE.Group(),
    W = W0 - 4,
    h = len / 2,
    H = 40,
    gap = 1.6;
  const nose = first
    ? [
        [h - 6, 6, 3],
        [h, 16, 6],
        [h - 3, H - 6, 6],
        [h - 10, H, 4]
      ]
    : [
        [h - gap, 6, 1.5],
        [h - gap, H, 3]
      ];
  const tail =
    last && !first
      ? [
          [-h + 2, H, 3],
          [-h + 2, 6, 1.5]
        ]
      : [
          [-h + gap, H, 3],
          [-h + gap, 6, 1.5]
        ];
  const b = profile([...nose, ...tail], W, first ? col : WHITE, 1.4);
  add(g, b);
  if (!first) {
    const sk = rbox(len - 2 * gap - 1, 9, W + 0.3, 1.6, col);
    sk.position.y = 6;
    add(g, sk, 40);
    const top = rbox(len - 2 * gap - 1, 2.2, W + 0.3, 1, shade(col, -0.25));
    top.position.y = H - 2.2;
    g.add(top);
  }
  if (first) {
    slope(g, [h, 16], [h - 3, H - 6], W - 6, GLASS2, 1.2, 1.2);
    [1, -1].forEach(s => pane(g, h - 14, 27, 7, 7, W / 2, s, GLASS, 1.2));
    [1, -1].forEach(s => {
      const st = box(len - 12, 1.6, 0.5, WHITE);
      st.position.set(-5, 13, s * (W / 2 + 0.3));
      g.add(st);
    });
    strombuegel(g, -2, H, 1);
    lights(g, h - 4, h - 4, 10, W, { hinten: false, strasse: false });
  } else {
    const n = Math.max(2, Math.round((len - 22) / 13));
    [1, -1].forEach(s => {
      for (let i = 0; i < n; i++) pane(g, -h + 11 + ((len - 22) / n) * (i + 0.5), 25, (len - 22) / n - 3.5, 9, W / 2, s, GLASS2, 1.2);
      [h - 6, -h + 6].forEach(x => pane(g, x, 21, 5, 21, W / 2, s, "#8fb3cc", 0.8));
    });
    if (last) lights(g, -h + 1, -h + 1, 10, W, { vorne: false, strasse: false });
  }
  [-h + len * 0.2, h - len * 0.2].forEach(x => drehgestell(g, x, W));
  /* Ausstattung: Puffer, Kupplung, Dachgeräte, Griffstangen, Trittstufen, Unterflurkästen, Wischer, Horn */
  unterflur(g, -h + len * 0.2 + 9, h - len * 0.2 - 9, W);
  if (!first) bellows(g, h + 1.4, W - 8, H - 4);
  if (first) {
    puffer(g, h - 5.6, 1, 8.6, W);
    wischer(g, [h, 16], [h - 3, H - 6], W - 8, 2);
    dachkiste(g, 16, 3, W - 10, -h + 18, H);
    dachkiste(g, 8, 2.4, W - 14, h - 22, H);
    [-1, 1].forEach(z => {
      const hr = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 3, 8), lam("#555555"));
      hr.rotation.z = -Math.PI / 2;
      hr.position.set(h - 14, H + 0.8, z * 4);
      g.add(hr);
      tube(g, [h - 19, 8, z * (W / 2 + 0.6)], [h - 19, 22, z * (W / 2 + 0.6)], 0.3, "#c9ccd0");
      teil(g, 4, 0.6, 2, h - 17, 5, z * (W / 2 - 0.4), "#555555");
    });
    fugen(g, [h - 17.5, h - 21], 7, 32, W, "#3a3a3a");
    /* Lüftungsgitter an der Seite der Lok */
    [-1, 1].forEach(z =>
      [-h + 14, -h + 34, -h + 54].forEach(x => {
        if (x > h - 28) return;
        teil(g, 14, 12, 0.3, x, 26, z * (W / 2 + 0.15), shade(col, -0.3), false);
        for (let i = 0; i < 6; i++) teil(g, 13, 0.4, 0.3, x, 21 + i * 2, z * (W / 2 + 0.35), "#3a3a3a", false);
      })
    );
    strombuegel(g, -h + 16, H, -1);
    [-6, 6].forEach(z => teil(g, 1.2, 1.6, 1.2, -h + 20, H + 0.8, z, "#bdbdbd", false));
  } else {
    [h - 6, -h + 6].forEach(x =>
      [-1, 1].forEach(z => {
        tube(g, [x + (x > 0 ? -3.4 : 3.4), 10, z * (W / 2 + 0.6)], [x + (x > 0 ? -3.4 : 3.4), 24, z * (W / 2 + 0.6)], 0.3, "#c9ccd0");
        teil(g, 5, 0.6, 2, x, 5, z * (W / 2 - 0.4), "#555555");
      })
    );
    dachkiste(g, 12, 1.6, W - 12, 0, H);
    [h - 6, -h + 6].forEach(x => [-1, 1].forEach(z => teil(g, 5.6, 21.6, 0.3, x, 21, z * (W / 2 + 0.15), "#555555", false)));
    for (let x = -h + 14; x < h - 12; x += 16) teil(g, 3, 0.8, W - 10, x, H + 0.4, 0, "#bdbdbd", false);
  }
  if (last) puffer(g, -h + (first ? 5.6 : 2), -1, 8.6, W);
  return g;
}


/* ---------------- Gemeinsame Teile für Schiene, Wasser und Luft (Wunsch 18.12.2026: saubere, detaillierte Modelle) ---------------- */
/* Zylinder entlang y (Standard), x oder z */
function zyl(g, r1, r2, l, x, y, z, color, achse = "y", seg = 12, kante = false) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, l, seg), lam(color));
  if (achse === "x") m.rotation.z = -Math.PI / 2;
  if (achse === "z") m.rotation.x = Math.PI / 2;
  m.position.set(x, y, z);
  if (kante === false) g.add(m);
  else add(g, m, kante);
  return m;
}
/* gestreckte Kugel (Verkleidungen, Kuppeln) */
function ei(g, x, y, z, sx, sy, sz, color, kante = false) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), lam(color));
  m.scale.set(sx, sy, sz);
  m.position.set(x, y, z);
  if (kante === false) g.add(m);
  else add(g, m, kante);
  return m;
}
/* flache Form in der x-y-Ebene, dick in z (Flossen, Winglets, Rampen) */
function platte(g, pts, dicke, x, y, z, color, kante = 30) {
  const sh = new THREE.Shape();
  pts.forEach((p, i) => (i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1])));
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: dicke, bevelEnabled: false });
  geo.translate(0, 0, -dicke / 2);
  const m = new THREE.Mesh(geo, lam(color));
  m.position.set(x, y, z);
  if (kante === false) g.add(m);
  else add(g, m, kante);
  return m;
}

/* ---------------- Schiene: Stromabnehmer, Drehgestell, Faltenbalg, Güterwagen ---------------- */
/* Einholm-Stromabnehmer auf dem Dach (y0 = Dachhöhe), Knie zeigt nach d (+1 vorne) */
function strombuegel(g, x, y0, d = 1) {
  [-1, 1].forEach(sx => [-1, 1].forEach(sz => zyl(g, 0.55, 0.75, 1.6, x + sx * 4.5, y0 + 0.8, sz * 3.5, "#b5653d", "y", 8)));
  teil(g, 11, 0.7, 8.4, x, y0 + 1.95, 0, "#4a4a4a");
  const kn = [x + d * 3.5, y0 + 7],
    kopf = [x - d * 1.5, y0 + 11.5];
  [-1, 1].forEach(s => {
    tube(g, [x - d * 4, y0 + 2.4, s * 3], [kn[0], kn[1], s * 0.8], 0.28, "#4a4a4a");
    tube(g, [kn[0], kn[1], s * 0.8], [kopf[0], kopf[1], s * 0.5], 0.22, "#4a4a4a");
    tube(g, [kopf[0], kopf[1] + 0.3, s * 6.4], [kopf[0], kopf[1] - 1.1, s * 8.2], 0.22, "#4a4a4a");
  });
  tube(g, [x - d * 4, y0 + 2.4, -3], [x - d * 4, y0 + 2.4, 3], 0.3, "#4a4a4a");
  zyl(g, 0.6, 0.6, 3.5, x - d * 2.2, y0 + 2.9, 0, "#7a7a7a", "x", 8);
  [-0.7, 0.7].forEach(dx => teil(g, 0.5, 0.5, 13, kopf[0] + dx, kopf[1] + 0.3, 0, "#4a4a4a", false));
}
/* Drehgestell mit Rahmen, Achslagern, Federn, Bremszylinder */
function drehgestell(g, x, W, r = 3) {
  teil(g, 13, 2, W - 9, x, 4.6, 0, "#3a3a3a", false);
  [-1, 1].forEach(sd => {
    const z = sd * (W / 2 - 1.8);
    teil(g, 15, 2.2, 0.7, x, 3.6, z, "#2f2f2f");
    teil(g, 4, 1.4, 0.8, x, 5.4, z, "#2f2f2f", false);
    [-4.5, 4.5].forEach(dx => {
      wheel(g, x + dx, sd * (W / 2 - 4), r, 1.6, false);
      teil(g, 2.2, 2, 1.2, x + dx, r, z + sd * 0.35, "#555555", false);
      zyl(g, 0.7, 0.7, 2, x + dx * 0.55, 5.8, z, "#8a8a8a", "y", 8);
    });
    zyl(g, 0.9, 0.9, 2.4, x, 3, z - sd * 1.8, "#555555", "z", 8);
  });
}
/* Untergestell mit Kästen zwischen den Drehgestellen */
function unterflur(g, x0, x1, W, y = 5.6) {
  const n = Math.max(1, Math.floor((x1 - x0) / 14));
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) / n) * (i + 0.5);
    teil(g, (x1 - x0) / n - 3, 3.4, W - 10, x, y, 0, i % 2 ? "#3a3a3a" : "#4a4a4a");
  }
}
const CONT = ["#2f7fc1", "#c94a3a", "#3a9a5b", "#e0a32e", "#7a5bb5", "#d9d9d6", "#e5733a"];
/* Container mit Rippen, Türen und Eckbeschlägen */
function container(g, l, hh, w, x, y, z, color) {
  teil(g, l, hh, w, x, y + hh / 2, z, color);
  for (let xi = -l / 2 + 2; xi < l / 2 - 1; xi += 2.4) [-1, 1].forEach(s => teil(g, 0.5, hh - 1.4, 0.3, x + xi, y + hh / 2, z + s * (w / 2 + 0.1), shade(color, -0.18), false));
  [-1, 1].forEach(s => {
    teil(g, 0.3, hh - 1, w - 1, x + s * (l / 2 + 0.1), y + hh / 2, z, shade(color, -0.12), false);
    [-1, 1].forEach(t => {
      teil(g, 0.4, hh - 2, 0.4, x + s * (l / 2 + 0.25), y + hh / 2, z + t * w * 0.12, "#8a8a8a", false);
      [0.6, hh - 0.6].forEach(yy => teil(g, 1, 1, 1, x + s * (l / 2 - 0.4), y + yy, z + t * (w / 2 - 0.4), "#3a3a3a", false));
    });
  });
}
/* Güterwagen: Container-Tragwagen, Kesselwagen oder Schiebewandwagen (abwechselnd) */
export function gueterwagen(col, len, first, last, W0 = 34, typ = 0) {
  const g = new THREE.Group(),
    W = W0 - 4,
    h = len / 2;
  teil(g, len - 3.4, 1.6, W - 2, 0, 7.8, 0, "#3a3a3a");
  [-1, 1].forEach(z => {
    teil(g, len - 3.4, 2.8, 0.6, 0, 7.4, z * (W / 2 - 1), "#2f2f2f");
    for (let x = -h + 6; x < h - 4; x += 7) teil(g, 0.5, 2.6, 0.4, x, 7.4, z * (W / 2 - 0.6), "#4a4a4a", false);
  });
  drehgestell(g, -h + len * 0.17, W);
  drehgestell(g, h - len * 0.17, W);
  puffer(g, h - 2.2, 1, 7.6, W);
  puffer(g, -h + 2.2, -1, 7.6, W);
  [-1, 1].forEach(s => {
    tube(g, [s * (h - 4), 6, W / 2 + 0.4], [s * (h - 4), 13, W / 2 + 0.4], 0.25, "#d9d9d6");
    teil(g, 3, 0.4, 1.6, s * (h - 4), 5.2, W / 2 - 0.2, "#4a4a4a", false);
  });
  if (typ === 0) {
    const n = len > 90 ? 2 : len > 60 ? 2 : 1,
      cl = (len - 8) / n - 1.2;
    for (let i = 0; i < n; i++) container(g, cl, 26, W - 1, -h + 4 + (cl + 1.2) * (i + 0.5), 8.6, 0, CONT[(Math.abs(Math.round(len * 7)) + i * 3 + (first ? 1 : 0)) % CONT.length]);
  } else if (typ === 1) {
    const r = W / 2 - 1,
      lk = len - 14,
      kc = "#d9d9d6";
    zyl(g, r, r, lk, 0, 9 + r, 0, kc, "x", 24, 40);
    [-1, 1].forEach(s => ei(g, s * (lk / 2), 9 + r, 0, r * 0.35, r, r, kc));
    [-0.3, 0.3].forEach(f => zyl(g, r + 0.25, r + 0.25, 0.6, lk * f, 9 + r, 0, "#3a3a3a", "x", 24));
    zyl(g, 3, 3, 2.4, 0, 9 + 2 * r + 0.8, 0, "#bdbdbd", "y", 14, 40);
    teil(g, lk * 0.7, 0.4, 3.4, 0, 9 + 2 * r + 0.2, 0, "#555555", false);
    [-1, 1].forEach(z => {
      for (let y = 10; y < 9 + 2 * r; y += 2.2) teil(g, 0.3, 0.3, 2, -2.5, y, z * (r + 0.6), "#555555", false);
      teil(g, lk * 0.5, 3, 0.3, 0, 9 + r - 2, z * (r + 0.05), "#e0a32e", false);
    });
    teil(g, 3, 3, 0.3, 0, 9 + r + 3, r + 0.1, "#ff7a1f", false);
  } else {
    const H = 34,
      k = rbox(len - 5, H - 9, W, 1.4, col);
    k.position.y = 9;
    add(g, k, 30);
    const dach = rbox(len - 5, 2, W + 0.6, 1, "#bdbdbd");
    dach.position.y = H;
    add(g, dach);
    [-1, 1].forEach(z => {
      for (let x = -h + 5; x < h - 3; x += 4.6) teil(g, 0.5, H - 11, 0.4, x, 9 + (H - 9) / 2, z * (W / 2 + 0.2), shade(col, -0.2), false);
      teil(g, 0.4, H - 10, 0.5, 0, 9 + (H - 9) / 2, z * (W / 2 + 0.3), "#3a3a3a", false);
      teil(g, len - 6, 0.6, 0.5, 0, H - 1, z * (W / 2 + 0.3), "#8a8a8a", false);
      teil(g, len - 6, 0.6, 0.5, 0, 10.4, z * (W / 2 + 0.3), "#8a8a8a", false);
    });
  }
  return g;
}

/* ---------------- Schiff (Alles zusammen, L 110, B 40): vier Arten nach dem Namen ----------------
   passagier (Möwe, Edelweiss …): Salonschiff mit Brücke, Kamin, Reling, Bänken, Rettungsboot
   faehre: Autofähre mit Fahrdeck, Autos, Brücke auf Stelzen, Rampen vorn und hinten
   kies: Ledischiff mit Laderaum und Kieshaufen, Steuerhaus hinten
   ozean: Containerschiff mit Containerstapeln und hohem Aufbau hinten */
export function schiff(col, L = 110, W0 = 40, art = "passagier") {
  const g = new THREE.Group(),
    W = W0 * 0.62,
    h = L / 2,
    tief = 4;
  const doppel = art === "faehre";
  const rumpf = (y0, hh, ww, color, ein = 0, kante = 30) => {
    const sh = new THREE.Shape(),
      b = ww / 2 - ein,
      bug = art === "kies" ? 0.82 : 0.55;
    sh.moveTo(-h * (doppel ? bug : 1) + ein, -b);
    sh.lineTo(h * bug, -b);
    if (art === "kies") {
      sh.quadraticCurveTo(h - ein, -b, h - ein, -b * 0.4);
      sh.lineTo(h - ein, b * 0.4);
      sh.quadraticCurveTo(h - ein, b, h * bug, b);
    } else {
      sh.quadraticCurveTo(h * 0.92, -b * 0.9, h - ein, 0);
      sh.quadraticCurveTo(h * 0.92, b * 0.9, h * bug, b);
    }
    if (doppel) {
      sh.lineTo(-h * bug, b);
      sh.quadraticCurveTo(-h * 0.92, b * 0.9, -h + ein, 0);
      sh.quadraticCurveTo(-h * 0.92, -b * 0.9, -h * bug + ein, -b);
    } else {
      sh.lineTo(-h + ein, b);
      sh.quadraticCurveTo(-h - 2 + ein, 0, -h + ein, -b);
    }
    const geo = new THREE.ExtrudeGeometry(sh, { depth: hh, bevelEnabled: false, curveSegments: 12 });
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, lam(color));
    m.position.y = y0;
    add(g, m, kante);
    return m;
  };
  const rumpfH = art === "kies" ? 5 : art === "ozean" ? 8 : 7,
    deckY = 2 + rumpfH;
  rumpf(-tief, 6, W, art === "ozean" ? "#8c2f2a" : "#2f3f6a");
  rumpf(2, rumpfH, W, art === "ozean" ? "#26364f" : col);
  const deckF = art === "passagier" ? "#c9a27a" : art === "kies" ? "#6d6d6d" : "#8a8f96";
  rumpf(deckY, 0.8, W, deckF, 0.2);
  /* Wasserlinie und Scheuerleiste */
  [-1, 1].forEach(z => {
    teil(g, h * (doppel ? 1 : 1.5) - 2, 0.8, 0.3, doppel ? 0 : -h * 0.25 + 1, 2, z * (W / 2 + 0.05), "#ffffff", false);
    teil(g, h * (doppel ? 1 : 1.5) - 2, 0.9, 0.6, doppel ? 0 : -h * 0.25 + 1, deckY - 0.6, z * (W / 2 + 0.2), shade(col, -0.35), false);
  });
  /* Reling: Handlauf, Mittellauf, Pfosten */
  const rel = (a, b, y = deckY + 0.8, hh = 2.8) => {
    tube(g, [a[0], y + hh, a[1]], [b[0], y + hh, b[1]], 0.18, "#e8e8e8");
    tube(g, [a[0], y + hh / 2, a[1]], [b[0], y + hh / 2, b[1]], 0.12, "#e8e8e8");
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      tube(g, [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t], [a[0] + (b[0] - a[0]) * t, y + hh, a[1] + (b[1] - a[1]) * t], 0.13, "#e8e8e8");
    }
  };
  /* Anker in der Klüse vorn, Poller, Positionslichter */
  const anker = x =>
    [-1, 1].forEach(z => {
      zyl(g, 1.2, 1.2, 0.4, x, deckY - 2.4, z * (W / 2 - 1.2), "#1f1f1f", "z", 12);
      const zz = z * (W / 2 + 0.25);
      teil(g, 0.5, 3, 0.4, x, deckY - 4.2, zz, "#3a3a3a", false);
      teil(g, 2.6, 0.5, 0.4, x, deckY - 5.6, zz, "#3a3a3a", false);
    });
  const poller = (x, z) => {
    zyl(g, 0.8, 1, 1.6, x - 0.9, deckY + 1.6, z, "#3a3a3a", "y", 8);
    zyl(g, 0.8, 1, 1.6, x + 0.9, deckY + 1.6, z, "#3a3a3a", "y", 8);
  };
  /* Steuerhaus: Kasten mit Fensterband rundum und Nocken */
  const steuerhaus = (x, y, l, w, hh, color = "#f7f7f3") => {
    const b = rbox(l, hh, w, 1, color);
    b.position.set(x, y, 0);
    add(g, b);
    [-1, 1].forEach(z => {
      for (let i = 0; i < 4; i++) pane(g, x - l / 2 + l * (i + 0.5) / 4, y + hh - 2.6, l / 4 - 0.8, 3, w / 2, z, DARKGLASS, 0.4);
    });
    [-1, 1].forEach(s => {
      for (let i = 0; i < 4; i++) {
        const f = flat(
          [
            [-w / 8 + 0.4, -1.5, 0.3],
            [w / 8 - 0.4, -1.5, 0.3],
            [w / 8 - 0.4, 1.5, 0.3],
            [-w / 8 + 0.4, 1.5, 0.3]
          ],
          DARKGLASS
        );
        f.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
        f.position.set(x + s * (l / 2 + 0.05), y + hh - 2.6, -w / 2 + w * (i + 0.5) / 4);
        add(g, f, 20);
      }
    });
    teil(g, l + 2, 0.6, w + 2, x, y + hh + 0.3, 0, "#555555");
    return b;
  };
  const mast = (x, y, hh) => {
    tube(g, [x, y, 0], [x, y + hh, 0], 0.4, "#555555");
    teil(g, 0.5, 0.5, 7, x, y + hh * 0.7, 0, "#555555", false);
    teil(g, 5, 0.6, 1, x + 0.6, y + hh * 0.55, 0, "#3a3a3a", false);
    sphere(g, [x, y + hh + 0.4, 0], 0.6, "#ffffff");
    [-1, 1].forEach(z => sphere(g, [x, y + hh * 0.7, z * 3.6], 0.45, z > 0 ? "#41c46a" : "#e5372a"));
    zyl(g, 0.3, 0.7, 2, x + 1.2, y + hh * 0.4, 0, "#bdbdbd", "x", 8);
  };
  const flagge = (x, y) => {
    tube(g, [x, y, 0], [x, y + 9, 0], 0.22, "#555555");
    teil(g, 0.2, 3.2, 4.8, x, y + 7.2, 2.5, "#e5372a", false);
    teil(g, 0.25, 0.9, 3, x + 0.02, y + 7.2, 2.5, "#ffffff", false);
    teil(g, 0.25, 3, 0.9, x + 0.02, y + 7.2, 2.5, "#ffffff", false);
  };
  const kamin = (x, y, r, hh, color) => {
    zyl(g, r, r * 1.15, hh, x, y + hh / 2, 0, color, "y", 18, 40);
    zyl(g, r + 0.05, r + 0.05, 1.2, x, y + hh - 2.2, 0, "#ffffff", "y", 18);
    zyl(g, r + 0.1, r + 0.05, 1.6, x, y + hh - 0.6, 0, "#1f1f1f", "y", 18);
    zyl(g, r * 0.6, r * 0.6, 0.6, x, y + hh + 0.3, 0, "#3a3a3a", "y", 12);
  };
  if (art === "faehre") {
    /* Fahrdeck mit Seitenwänden, Autos, Brücke quer auf Stelzen, Rampen an beiden Enden */
    [-1, 1].forEach(z => {
      teil(g, L * 0.7, 5, 1.2, 0, deckY + 3, z * (W / 2 - 0.6), "#f7f7f3");
      for (let x = -L * 0.32; x < L * 0.33; x += 6) pane(g, x, deckY + 3.4, 4, 2, W / 2 - 0.1, z, "#3a3a3a", 0.3);
    });
    [-1, 1].forEach(s => {
      teil(g, 8, 0.8, W - 6, s * (h * 0.62 + 4), deckY + 0.8, 0, "#6d6d6d");
      teil(g, 0.6, 3, W - 6, s * (h * 0.6), deckY + 2.2, 0, "#e0a32e");
      poller(s * (h * 0.5), W / 2 - 3);
    });
    const AUTO = ["#ff5a4e", "#2f7fc1", "#f7f7f3", "#41c46a", "#e0a32e", "#3a3a3a"];
    let n = 0;
    [-1, 0, 1].forEach(r =>
      [-24, -10, 4, 18].forEach(x => {
        const c = AUTO[n++ % AUTO.length],
          z = r * 6.2;
        if (Math.abs(z) > W / 2 - 4) return;
        teil(g, 9, 2.6, 4.6, x, deckY + 2.3, z, c);
        teil(g, 5, 2, 4.2, x - 0.6, deckY + 4.4, z, c);
        [-1, 1].forEach(s => teil(g, 3.6, 1.2, 0.2, x - 0.6, deckY + 4.6, z + s * 2.15, DARKGLASS, false));
        teil(g, 0.2, 1.4, 3.6, x + 1.95, deckY + 4.4, z, DARKGLASS, false);
      })
    );
    teil(g, 28, 0.6, W + 2, 0, deckY + 11.7, 0, "#d9d9d6");
    [-1, 1].forEach(z => [-8, 8].forEach(x => tube(g, [x, deckY + 0.8, z * (W / 2 - 1)], [x, deckY + 12, z * (W / 2 - 1)], 0.6, "#f7f7f3")));
    steuerhaus(0, deckY + 12, 18, W + 2, 6.5);
    mast(0, deckY + 19, 8);
    [-1, 1].forEach(s => rel([-14, s * (W / 2 + 0.8)], [14, s * (W / 2 + 0.8)], deckY + 12.6, 2.2));
    const rb = rbox(8, 2.6, 4, 1, "#ff9a1f");
    rb.position.set(-6, deckY + 19.2, W / 2 - 3);
    add(g, rb);
    flagge(-h * 0.9, deckY + 0.8);
  } else if (art === "kies") {
    /* Laderaum mit Süll und Kieshaufen; Steuerhaus hinten, Bug mit Winde */
    const lx0 = -h + 26,
      lx1 = h - 16;
    [-1, 1].forEach(z => teil(g, lx1 - lx0, 3.2, 1.2, (lx0 + lx1) / 2, deckY + 2, z * (W / 2 - 2.4), "#4a4a4a"));
    [lx0, lx1].forEach(x => teil(g, 1.2, 3.2, W - 4.8, x, deckY + 2, 0, "#4a4a4a"));
    teil(g, lx1 - lx0 - 1.2, 0.6, W - 6, (lx0 + lx1) / 2, deckY + 2.6, 0, "#8a7a5a", false);
    [0.22, 0.5, 0.78].forEach((f, i) => {
      const m = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 14), lam(i % 2 ? "#b8a88a" : "#c8b89a"));
      m.scale.set((lx1 - lx0) * 0.2, 6 + i, W * 0.34);
      m.position.set(lx0 + (lx1 - lx0) * f, deckY + 5.6 + i * 0.5, 0);
      add(g, m, 60);
      for (let k = 0; k < 6; k++) ei(g, lx0 + (lx1 - lx0) * f + Math.cos(k * 1.7) * 4, deckY + 3.4, Math.sin(k * 2.3) * 5, 0.9, 0.6, 0.9, "#9a8a6a");
    });
    steuerhaus(-h + 13, deckY + 0.8, 12, W - 8, 8.5);
    mast(-h + 10, deckY + 9.9, 7);
    zyl(g, 1.4, 1.4, 6, h - 6, deckY + 2.4, 0, "#555555", "z", 12, 40);
    [-1, 1].forEach(z => zyl(g, 2, 2, 0.6, h - 6, deckY + 2.4, z * 3.3, "#3a3a3a", "z", 14));
    [-1, 1].forEach(s => {
      poller(-h + 4, s * (W / 2 - 2.6));
      poller(h - 10, s * (W / 2 - 2.6));
      rel([-h + 3, s * (W / 2 - 0.6)], [-h + 22, s * (W / 2 - 0.6)]);
    });
    anker(h - 3);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.5, 6, 14), lam("#ff7a1f"));
    ring.position.set(-h + 13, deckY + 5, W / 2 - 3.6);
    g.add(ring);
    flagge(-h + 1.5, deckY + 0.8);
  } else if (art === "ozean") {
    /* Containerschiff: Back vorn, Stapel in Buchten, hoher Aufbau hinten mit Kamin */
    teil(g, 12, 3, W - 2, h - 14, deckY + 1.6, 0, "#26364f");
    let n = 0;
    for (let x = -h + 30; x < h - 24; x += 11.5)
      for (let lage = 0; lage < 3; lage++)
        [-1, 0, 1].forEach(r => {
          if (lage === 2 && (n * 7) % 5 === 0) {
            n++;
            return;
          }
          container(g, 10.6, 5.4, (W - 4) / 3 - 0.5, x, deckY + 0.8 + lage * 5.6, r * ((W - 4) / 3), CONT[(n++ * 5) % CONT.length]);
        });
    for (let x = -h + 24.5; x < h - 20; x += 11.5) [-1, 1].forEach(z => tube(g, [x, deckY, z * (W / 2 - 1)], [x, deckY + 17, z * (W / 2 - 1)], 0.35, "#e0a32e"));
    const auf = rbox(18, 20, W - 4, 1, "#f7f7f3");
    auf.position.set(-h + 12, deckY + 0.8, 0);
    add(g, auf);
    [-1, 1].forEach(z => {
      for (let e = 0; e < 4; e++) for (let i = 0; i < 4; i++) pane(g, -h + 6 + i * 3.6, deckY + 4 + e * 4.4, 2.2, 1.8, (W - 4) / 2, z, GLASS2, 0.3);
    });
    steuerhaus(-h + 16, deckY + 20.8, 10, W + 4, 5);
    kamin(-h + 6.5, deckY + 20.8, 2.6, 9, col);
    mast(-h + 17, deckY + 26.4, 8);
    mast(h - 12, deckY + 4.6, 10);
    [-1, 1].forEach(s => {
      rel([h - 20, s * (W / 2 - 0.6)], [h - 4, s * 2], deckY + 3.1, 2.2);
      poller(h - 8, s * (W / 2 - 3));
      poller(-h + 4, s * (W / 2 - 3));
      const rb = rbox(7, 2.6, 3.2, 1, "#ff9a1f");
      rb.position.set(-h + 14, deckY + 10, s * (W / 2 - 0.5));
      add(g, rb);
    });
    anker(h - 8);
    flagge(-h + 1.5, deckY + 0.8);
  } else {
    /* Salonschiff */
    for (let z = -W / 2 + 2.4; z < W / 2 - 1.5; z += 2.2) teil(g, h * 1.5 - 4, 0.1, 0.25, (-h + 2 + h * 0.5) / 2, deckY + 0.85, z, "#a8825c", false);
    [-1, 1].forEach(z => {
      for (let x = -h + 8; x < h * 0.5; x += 7) {
        zyl(g, 0.9, 0.9, 0.4, x, 5.5, z * (W / 2 + 0.15), "#cfe2f0", "z", 12);
        zyl(g, 1.2, 1.2, 0.3, x, 5.5, z * (W / 2 + 0.05), "#bdbdbd", "z", 12);
      }
      teil(g, 4, 4.6, 0.3, -h * 0.12, 5.4, z * (W / 2 + 0.12), "#3a3a3a", false);
    });
    const ab = rbox(L * 0.42, 9, W - 6, 1, "#f7f7f3");
    ab.position.set(-h * 0.25, deckY + 0.8, 0);
    add(g, ab);
    [-1, 1].forEach(z => {
      for (let i = 0; i < 6; i++) pane(g, -h * 0.25 - L * 0.17 + i * L * 0.068, deckY + 5.4, L * 0.05, 4, (W - 6) / 2, z, GLASS2, 0.6);
    });
    teil(g, L * 0.42 + 2, 0.6, W - 4, -h * 0.25, deckY + 10.1, 0, "#c9a27a");
    /* Brücke mit Frontfenstern und Nocken */
    steuerhaus(-h * 0.02, deckY + 10.4, L * 0.16, W - 8, 7.5);
    [-1, 1].forEach(z => {
      teil(g, 5, 0.8, 4, -h * 0.02 + 4, deckY + 10.8, z * (W / 2 - 2), "#f7f7f3");
      tube(g, [-h * 0.02 + 6, deckY + 13.4, z * (W / 2 - 0.2)], [-h * 0.02 + 2, deckY + 13.4, z * (W / 2 - 0.2)], 0.15, "#e8e8e8");
    });
    kamin(-h * 0.45, deckY + 10.4, 2.8, 9, col);
    mast(-h * 0.02, deckY + 18.6, 10);
    flagge(-h + 2, deckY + 0.8);
    tube(g, [h - 3, deckY + 0.8, 0], [h - 3, deckY + 7, 0], 0.18, "#555555");
    teil(g, 0.2, 1.6, 2.4, h - 3, deckY + 6, 1.2, "#e5372a", false);
    /* Reling unten (rundum bis zum Bug) und oben auf dem Salondach */
    [-1, 1].forEach(s => {
      rel([-h + 2, s * (W / 2 - 0.6)], [h * 0.5, s * (W / 2 - 0.6)]);
      rel([h * 0.5, s * (W / 2 - 0.6)], [h - 4, s * 2]);
      rel([-h * 0.25 - L * 0.21 + 1, s * (W / 2 - 3.6)], [-h * 0.25 + L * 0.21 - 1, s * (W / 2 - 3.6)], deckY + 10.4, 2.2);
    });
    rel([-h * 0.25 - L * 0.21 + 1, -(W / 2 - 3.6)], [-h * 0.25 - L * 0.21 + 1, W / 2 - 3.6], deckY + 10.4, 2.2);
    /* Rettungsringe, Rettungsboot in Davits, Bänke vorn, Poller, Anker, Ladeluke */
    [-1, 1].forEach(z =>
      [-h * 0.55, -h * 0.05].forEach(x => {
        const r = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.55, 6, 14), lam("#ff7a1f"));
        r.position.set(x, deckY + 5, z * (W / 2 - 2.8));
        g.add(r);
      })
    );
    const rb = rbox(12, 3, 5, 1.2, "#ff9a1f");
    rb.position.set(-h * 0.25, deckY + 12.6, W / 2 - 3);
    add(g, rb);
    teil(g, 10, 0.4, 5.2, -h * 0.25, deckY + 15.4, W / 2 - 3, "#f7f7f3", false);
    [-5, 5].forEach(dx => {
      tube(g, [-h * 0.25 + dx, deckY + 10.4, W / 2 - 6], [-h * 0.25 + dx, deckY + 17, W / 2 - 4.5], 0.3, "#d9d9d6");
      tube(g, [-h * 0.25 + dx, deckY + 17, W / 2 - 4.5], [-h * 0.25 + dx, deckY + 16, W / 2 - 1.8], 0.3, "#d9d9d6");
    });
    [h * 0.25, h * 0.42].forEach(x =>
      [-1, 1].forEach(z => {
        teil(g, 6, 0.6, 2, x, deckY + 2.4, z * (W / 2 - 3.6), "#a8825c");
        teil(g, 6, 2.2, 0.5, x, deckY + 3.4, z * (W / 2 - 2.5), "#a8825c");
        [-2.5, 2.5].forEach(dx => teil(g, 0.4, 1.6, 1.8, x + dx, deckY + 1.4, z * (W / 2 - 3.6), "#3a3a3a", false));
      })
    );
    [h * 0.6, -h + 6].forEach(x => [-1, 1].forEach(z => poller(x, z * (W / 2 - 3))));
    teil(g, 8, 1.4, W - 14, h * 0.62, deckY + 1.4, 0, shade(col, -0.25));
    anker(h - 10);
  }
  g.userData.tiefgang = tief;
  return g;
}

/* ---------------- Flugzeug (Alles zusammen, L 120): Jet, Fracht oder Propeller nach dem Namen ---------------- */
function triebwerk(g, x, y, z, r, l, col) {
  zyl(g, r, r * 0.86, l, x, y, z, "#d9d9d6", "x", 22, 40);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(r * 0.92, r * 0.12, 8, 22), lam(col));
  lip.rotation.y = Math.PI / 2;
  lip.position.set(x + l / 2, y, z);
  g.add(lip);
  zyl(g, r * 0.82, r * 0.82, 0.3, x + l / 2 - 0.8, y, z, "#2a2a2a", "x", 22);
  const sp = new THREE.Mesh(new THREE.ConeGeometry(r * 0.3, r * 0.6, 14), lam("#bdbdbd"));
  sp.rotation.z = -Math.PI / 2;
  sp.position.set(x + l / 2 - 0.4, y, z);
  g.add(sp);
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2,
      b = box(0.2, r * 0.6, 0.5, "#6d6d6d");
    b.position.set(x + l / 2 - 0.9, y + Math.sin(a) * r * 0.48, z + Math.cos(a) * r * 0.48);
    b.rotation.x = -a + Math.PI / 2;
    g.add(b);
  }
  const ab = new THREE.Mesh(new THREE.ConeGeometry(r * 0.5, r * 1.1, 14), lam("#6d6d6d"));
  ab.rotation.z = Math.PI / 2;
  ab.position.set(x - l / 2 - r * 0.5, y, z);
  g.add(ab);
}
function propeller(g, x, y, z, r, col) {
  const sp = new THREE.Mesh(new THREE.ConeGeometry(r * 0.22, r * 0.5, 14), lam(col));
  sp.rotation.z = -Math.PI / 2;
  sp.position.set(x + r * 0.25, y, z);
  add(g, sp, 40);
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + 0.4;
    const tip = box(0.3, r * 0.12, 1.25, "#e0a32e");
    tip.position.set(x, y + Math.cos(a) * r * 0.9, z + Math.sin(a) * r * 0.9);
    tip.rotation.x = a;
    g.add(tip);
    if (k > 1) continue;
    const b = rbox(r * 1.9, 0.5, 1.2, 0.25, "#3a3a3a");
    const p = new THREE.Group();
    b.rotation.z = Math.PI / 2;
    b.rotation.y = 0.35;
    b.position.set(0, -0.25, 0);
    p.add(b);
    p.rotation.x = a;
    p.position.set(x, y, z);
    g.add(p);
  }
}
function fahrwerk(g, x, z, yOben, r, n, paar = 1) {
  tube(g, [x, yOben, z], [x, r + 0.6, z], 0.55, "#9a9a9a");
  tube(g, [x + 0.6, yOben - 1, z], [x - 0.2, r + 2.4, z], 0.3, "#7a7a7a");
  for (let p = 0; p < paar; p++)
    for (let k = 0; k < n; k++) {
      const xx = x + (paar > 1 ? (p - 0.5) * r * 2.3 : 0),
        zz = z + (k - (n - 1) / 2) * (r * 0.9);
      zyl(g, r, r, r * 0.6, xx, r, zz, TYRE, "z", 16, 40);
      zyl(g, r * 0.5, r * 0.5, r * 0.62, xx, r, zz, HUB, "z", 12);
    }
  if (paar > 1) teil(g, r * 2.6, 0.6, 0.8, x, r, z, "#7a7a7a", false);
  teil(g, r * 2.4, r * 2.6, 0.25, x, yOben - r * 1.4, z + (z >= 0 ? 1 : -1) * r * 1.1, "#e8e8e6", false);
}
export function flugzeug(col, L = 120, art = "jet") {
  if (art === "prop") return propFlugzeug(col, L);
  const g = new THREE.Group(),
    fracht = art === "fracht",
    h = L / 2,
    R = L * 0.06,
    yR = 9 + R;
  const prof = [
    [0, -h],
    [R * 0.18, -h + 0.6],
    [R * 0.32, -h + 2],
    [R * 0.55, -h + 10],
    [R * 0.95, -h + 28],
    [R, -h + 34],
    [R, h - 22],
    [R * 0.97, h - 15],
    [R * 0.86, h - 9],
    [R * 0.66, h - 4.5],
    [R * 0.4, h - 1.6],
    [R * 0.12, h - 0.2],
    [0, h]
  ].map(([r, x]) => new THREE.Vector2(r, x));
  const rg = new THREE.LatheGeometry(prof, 28);
  rg.rotateZ(-Math.PI / 2);
  const rumpf = new THREE.Mesh(rg, lam("#f7f7f3"));
  rumpf.position.y = yR;
  add(g, rumpf, 35);
  /* Bauch in Grau, Flügelwurzel-Verkleidung */
  ei(g, 2, yR - R * 0.62, 0, 20, R * 0.5, R * 0.82, "#e0e0dc", 50);
  /* Farbstreifen, Fenster, Türen, Notausgänge */
  [-1, 1].forEach(z => {
    teil(g, L * 0.66, 1.2, 0.3, -1, yR - R * 0.32, z * R * 0.955, col, false);
    teil(g, L * 0.66, 0.5, 0.3, -1, yR - R * 0.5, z * R * 0.9, shade(col, -0.3), false);
    if (!fracht)
      for (let x = -h + 32; x < h - 22; x += 3.2) {
        if (Math.abs(x - 0.5) < 2.2) continue;
        teil(g, 1.3, 1.4, 0.3, x, yR + R * 0.25, z * R * 0.985, "#2e3a44", false);
      }
    const tuer = (x, w, hh, y = yR - 0.4) => {
      teil(g, w, hh, 0.25, x, y, z * R * 0.99, "#e6e6e2", false);
      [-1, 1].forEach(s => teil(g, 0.2, hh, 0.3, x + s * w / 2, y, z * R * 1.0, "#9a9a9a", false));
      [-1, 1].forEach(s => teil(g, w, 0.2, 0.3, x, y + s * hh / 2, z * R * 1.0, "#9a9a9a", false));
    };
    tuer(h - 20, 3.2, 5.8);
    tuer(-h + 34, 3.2, 5.8);
    if (!fracht) tuer(0.5, 2, 3.4, yR + 0.4);
    else if (z > 0) tuer(h - 32, 12, 7, yR + 0.6);
  });
  /* Cockpitscheiben rund um die Nase, Antennen, Pitotrohre, Beacons */
  [-1, 1].forEach(z => {
    teil(g, 0.25, 1.6, 0.3, h - 8.6, yR + R * 0.4, z * R * 0.74, "#f7f7f3", false);
    tube(g, [h - 9, yR - R * 0.1, z * R * 0.95], [h - 7.6, yR - R * 0.1, z * R * 1.15], 0.12, "#7a7a7a");
  });
  /* Cockpitscheiben: dunkles Band, das vorne oben aus der Nase schaut */
  const rAt = x => {
    for (let i = 1; i < prof.length; i++)
      if (prof[i].y >= x) {
        const a = prof[i - 1],
          b = prof[i],
          t = (x - a.y) / Math.max(0.01, b.y - a.y);
        return a.x + (b.x - a.x) * t;
      }
    return 0;
  };
  const scheibe = (x0, x1, p0, p1) => {
    const pts = [];
    for (let i = 0; i <= 4; i++) {
      const x = x0 + ((x1 - x0) * i) / 4;
      pts.push(new THREE.Vector2(rAt(x) * 1.015 + 0.05, x));
    }
    const lg = new THREE.LatheGeometry(pts, 6, p0, p1 - p0);
    lg.rotateZ(-Math.PI / 2);
    const m = new THREE.Mesh(lg, SCHEIBE_MAT);
    m.position.y = yR;
    g.add(m);
  };
  scheibe(h - 7.4, h - 5, Math.PI + 0.35, 2 * Math.PI - 0.35);
  scheibe(h - 11, h - 7.8, 2 * Math.PI - 0.72, 2 * Math.PI - 0.25);
  scheibe(h - 11, h - 7.8, Math.PI + 0.25, Math.PI + 0.72);
  teil(g, 0.3, R * 0.5, 0.3, h - 5.2, yR + R * 0.48, 0, "#f7f7f3", false);
  teil(g, 2, 1.8, 0.3, 10, yR + R + 0.8, 0, "#9a9a9a", false);
  teil(g, 1.6, 1.4, 0.3, -12, yR - R - 0.4, 0, "#9a9a9a", false);
  sphere(g, [-6, yR + R + 0.3, 0], 0.55, "#e5372a");
  sphere(g, [4, yR - R - 0.2, 0], 0.55, "#e5372a");
  /* Flügel mit Dicke, Winglets, Klappenschienen-Verkleidungen, Pylone und Triebwerke */
  const fl = (span, wurzel, spitze, pfeil, y, x0, color, dicke = 1.2) => {
    [-1, 1].forEach(z => {
      const sh = new THREE.Shape();
      sh.moveTo(x0 + wurzel / 2, 0);
      sh.lineTo(x0 + wurzel / 2 - pfeil, span);
      sh.lineTo(x0 + wurzel / 2 - pfeil - spitze, span);
      sh.lineTo(x0 - wurzel / 2, 0);
      sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth: dicke * 0.4, bevelEnabled: true, bevelThickness: dicke * 0.3, bevelSize: Math.min(0.6, dicke * 0.4), bevelSegments: 2 });
      geo.translate(0, 0, -dicke * 0.2);
      /* beide Seiten durch Drehen (nicht Spiegeln), damit die Flächen nach aussen zeigen */
      geo.rotateX(z > 0 ? Math.PI / 2 : -Math.PI / 2);
      const m = new THREE.Mesh(geo, lam(color));
      m.position.y = y;
      add(g, m, 30);
    });
  };
  const span = L * 0.48,
    x0 = 2,
    wurzel = 26,
    spitze = 7,
    pfeil = 16,
    yF = yR - R * 0.55;
  fl(span, wurzel, spitze, pfeil, yF, x0, "#e8e8e6", 1.6);
  const hinterkante = t => x0 - wurzel / 2 + t * (wurzel / 2 - pfeil - spitze + wurzel / 2),
    vorderkante = t => x0 + wurzel / 2 - t * pfeil;
  [-1, 1].forEach(z => {
    /* Winglet an der Flügelspitze */
    const xs = hinterkante(1);
    platte(g, [[0, 0], [spitze, 0], [spitze - 1.5, 1], [spitze * 0.55, 6], [spitze * 0.3, 6]], 0.5, xs, yF + 0.4, z * (span - 0.2), col);
    sphere(g, [vorderkante(1) - 1.5, yF, z * (span + 0.4)], 0.5, z > 0 ? "#41c46a" : "#e5372a");
    sphere(g, [xs - 0.3, yF + 0.2, z * (span - 0.4)], 0.4, "#ffffff");
    /* Klappenschienen */
    [0.3, 0.52, 0.74].forEach(t => {
      const xk = hinterkante(t);
      ei(g, xk + 0.5, yF - 0.6, z * span * t, 3.6, 0.8, 0.7, "#d9d9d6");
    });
    /* Pylon und Triebwerk */
    const tz = z * span * 0.36,
      ty = yR - R * 1.25,
      tx = vorderkante(0.36) + 2;
    teil(g, 9, 3.4, 0.9, tx - 2.5, yF - 1.8, tz, "#d9d9d6");
    triebwerk(g, tx, ty, tz, R * 0.52, 13, col);
    sphere(g, [vorderkante(0.08) - 0.6, yF - 0.3, z * span * 0.08], 0.45, "#ffffaa");
  });
  /* Höhenleitwerk und Seitenleitwerk mit Logo */
  fl(L * 0.15, 12, 5, 8, yR + R * 0.1, -h + 8, "#e8e8e6", 0.9);
  const sl = new THREE.Shape();
  sl.moveTo(-h + 16, 0);
  sl.lineTo(-h + 4, R * 2.6);
  sl.lineTo(-h + 0.5, R * 2.6);
  sl.lineTo(-h + 1, 0);
  sl.closePath();
  const sg = new THREE.ExtrudeGeometry(sl, { depth: 0.6, bevelEnabled: true, bevelThickness: 0.3, bevelSize: 0.3, bevelSegments: 1 });
  sg.translate(0, 0, -0.3);
  const sm = new THREE.Mesh(sg, lam(col));
  sm.position.y = yR + R * 0.6;
  add(g, sm, 30);
  [-1, 1].forEach(z => {
    zyl(g, 2.4, 2.4, 0.2, -h + 6.5, yR + R * 2, z * 0.75, "#ffffff", "z", 18);
    zyl(g, 1.4, 1.4, 0.25, -h + 6.5, yR + R * 2, z * 0.8, shade(col, -0.3), "z", 18);
    teil(g, 0.2, R * 2.2, 0.2, -h + 3.4, yR + R * 1.8, z * 0.7, shade(col, -0.35), false);
  });
  sphere(g, [-h + 0.4, yR + R * 0.1, 0], 0.45, "#ffffff");
  zyl(g, 0.6, 0.6, 0.6, -h + 0.2, yR, 0, "#3a3a3a", "x", 10);
  /* Fahrwerk */
  fahrwerk(g, h - 14, 0, yR - R * 0.8, 1.7, 2);
  [-1, 1].forEach(z => fahrwerk(g, -4, z * R * 1.25, yF - 0.6, 2.1, 2, 2));
  return g;
}
/* Propellerflugzeug: Schulterdecker mit zwei Turboprops, T-Leitwerk, Fahrwerk in den Gondeln */
function propFlugzeug(col, L = 120) {
  const g = new THREE.Group(),
    h = L * 0.42,
    R = L * 0.046,
    yR = 10 + R;
  const prof = [
    [0, -h],
    [R * 0.25, -h + 1],
    [R * 0.5, -h + 8],
    [R * 0.92, -h + 22],
    [R, -h + 28],
    [R, h - 12],
    [R * 0.9, h - 6],
    [R * 0.6, h - 2],
    [R * 0.2, h - 0.2],
    [0, h]
  ].map(([r, x]) => new THREE.Vector2(r, x));
  const rg = new THREE.LatheGeometry(prof, 24);
  rg.rotateZ(-Math.PI / 2);
  const rumpf = new THREE.Mesh(rg, lam("#f7f7f3"));
  rumpf.position.y = yR;
  add(g, rumpf, 35);
  [-1, 1].forEach(z => {
    teil(g, L * 0.58, 1.4, 0.3, -1, yR - R * 0.25, z * R * 0.97, col, false);
    for (let x = -h + 26; x < h - 14; x += 3.6) zyl(g, 0.75, 0.75, 0.3, x, yR + R * 0.25, z * R * 0.97, "#2e3a44", "z", 10);
    [-1, 1].forEach(s => teil(g, 2.4, 2.4, 0.4, h - 6.2 - (s + 1) * 1.3, yR + R * 0.42, z * R * (0.55 + (s + 1) * 0.15), "#2e3a44", false));
  });
  teil(g, 3, 5, 0.3, -h + 24, yR - 0.2, R * 0.99, "#e6e6e2", false);
  /* Treppe aus der hinteren Tür */
  for (let i = 0; i < 5; i++) teil(g, 2.6, 0.4, 1.4, -h + 24, yR - 3 - i * ((yR - 4) / 5), R + 0.6 + i * 1.3, "#9a9a9a", false);
  [-1, 1].forEach(s => tube(g, [-h + 24 + s * 1.4, yR - 1, R + 0.4], [-h + 24 + s * 1.4, 2, R + 7.4], 0.2, "#7a7a7a"));
  /* Flügel oben auf dem Rumpf, gerade, mit Gondeln */
  const span = L * 0.42,
    yF = yR + R * 0.92,
    tief = 11;
  [-1, 1].forEach(z => {
    const sh = new THREE.Shape();
    sh.moveTo(4, 0);
    sh.lineTo(2.5, span);
    sh.lineTo(-3.5, span);
    sh.lineTo(4 - tief, 0);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.6, bevelEnabled: true, bevelThickness: 0.4, bevelSize: 0.4, bevelSegments: 2 });
    geo.rotateX(z > 0 ? Math.PI / 2 : -Math.PI / 2);
    const m = new THREE.Mesh(geo, lam("#e8e8e6"));
    m.position.y = yF;
    add(g, m, 30);
    sphere(g, [-0.5, yF, z * (span + 0.4)], 0.5, z > 0 ? "#41c46a" : "#e5372a");
    const gz = z * span * 0.3;
    zyl(g, R * 0.42, R * 0.3, 18, 1, yF - 1.4, gz, "#e8e8e6", "x", 18, 40);
    teil(g, 10, 1.8, R * 0.7, -6, yF - 0.6, gz, "#e8e8e6", false);
    zyl(g, R * 0.44, R * 0.44, 0.4, 9.4, yF - 1.4, gz, col, "x", 18);
    propeller(g, 10.4, yF - 1.4, gz, 8, col);
    fahrwerk(g, 0, gz, yF - 3, 1.7, 2);
    teil(g, 0.2, 0.2, span * 0.4, -3, yF + 0.75, z * span * 0.65, "#9a9a9a", false);
  });
  ei(g, 0, yF - 0.4, 0, 9, 1.2, R * 0.9, "#e0e0dc");
  /* T-Leitwerk */
  platte(g, [[0, 0], [-10, R * 3], [-14, R * 3], [-12, 0]], 0.9, -h + 13, yR + R * 0.5, 0, col);
  [-1, 1].forEach(z => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.lineTo(-2.5, L * 0.12);
    sh.lineTo(-6.5, L * 0.12);
    sh.lineTo(-7, 0);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.6, bevelEnabled: false });
    geo.rotateX(z > 0 ? Math.PI / 2 : -Math.PI / 2);
    const m = new THREE.Mesh(geo, lam("#e8e8e6"));
    m.position.set(-h + 4, yR + R * 3.4, 0);
    add(g, m, 30);
  });
  sphere(g, [-h + 1, yR + R * 3.5, 0], 0.45, "#ffffff");
  sphere(g, [0, yF + 0.8, 0], 0.5, "#e5372a");
  fahrwerk(g, h - 9, 0, yR - R * 0.8, 1.3, 2);
  return g;
}
/* Ein Fahrzeug aus vielen kleinen Teilen wird zu wenigen Formen verschmolzen: eine pro Farbe, dazu eine für alle
   Bleistiftlinien. So bleibt das Zeichnen schnell, auch mit viel mehr Details. Teile mit userData.bleibt (Blaulicht) bleiben einzeln. */
export function verschmelze(g) {
  if (!g || g.userData.verschmolzen) return g;
  g.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(),
    rel = new THREE.Matrix4(),
    flaechen = new Map(),
    linien = [],
    weg = [];
  g.traverse(o => {
    if (o === g || o.userData.bleibt || (o.parent && o.parent.userData.bleibt)) return;
    if (o.isMesh && !Array.isArray(o.material)) {
      rel.multiplyMatrices(inv, o.matrixWorld);
      let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      const mitUV = !!o.material.map;
      Object.keys(geo.attributes).forEach(k => {
        if (k !== "position" && k !== "normal" && !(mitUV && k === "uv")) geo.deleteAttribute(k);
      });
      if (!geo.attributes.normal) geo.computeVertexNormals();
      geo.applyMatrix4(rel);
      if (rel.determinant() < 0) {
        /* gespiegelt: Dreiecke umdrehen, sonst zeigen die Flächen nach innen */
        ["position", "normal", "uv"].forEach(k => {
          const a = geo.attributes[k];
          if (!a) return;
          for (let i = 0; i < a.count; i += 3)
            for (let c = 0; c < a.itemSize; c++) {
              const t = a.array[(i + 1) * a.itemSize + c];
              a.array[(i + 1) * a.itemSize + c] = a.array[(i + 2) * a.itemSize + c];
              a.array[(i + 2) * a.itemSize + c] = t;
            }
        });
      }
      geo.clearGroups();
      const k = o.material.uuid;
      if (!flaechen.has(k)) flaechen.set(k, { m: o.material, geos: [] });
      flaechen.get(k).geos.push(geo);
      weg.push(o);
    } else if (o.isLineSegments) {
      rel.multiplyMatrices(inv, o.matrixWorld);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", o.geometry.attributes.position.clone());
      geo.applyMatrix4(rel);
      linien.push(geo);
      weg.push(o);
    }
  });
  weg.forEach(o => o.parent && o.parent.remove(o));
  /* leere Untergruppen entfernen */
  [...g.children].forEach(c => {
    if (c.isGroup && !c.children.length) g.remove(c);
  });
  flaechen.forEach(({ m, geos }) => {
    const mg = mergeGeometries(geos, false);
    if (!mg) return;
    const mesh = new THREE.Mesh(mg, m);
    g.add(mesh);
  });
  if (linien.length) {
    const lg = mergeGeometries(linien, false),
      ls = new THREE.LineSegments(lg, lineMat);
    g.add(ls);
  }
  g.userData.verschmolzen = 1;
  return g;
}
/* Für das Spiel: neues Modell oder null (dann bleibt das bisherige) */
export function fahrzeug3d(key, info, col, variant = 0) {
  return verschmelze(fahrzeug3dRoh(key, info, col, variant));
}
function fahrzeug3dRoh(key, info, col, variant = 0) {
  const L = info.L,
    W = info.W,
    v = variant % 2;
  if (key === "velo") return velo(col, L);
  if (key === "auto") return v ? autoKombi(col, L, W) : autoKiste(col, L, W);
  if (key === "bus") return v ? postbus(col, info.line || "", L, W) : stadtbus(col, info.line || "", L, W);
  if (key === "lastwagen") return v ? planenwagen(col, L, W) : kastenwagen(col, L, W);
  if (key === "töff") return toeff(col, L);
  if (key === "pizza") return pizza(col, L);
  if (key === "polizei") return polizei(col, L, W);
  if (key === "ambulanz") return ambulanz(col, L, W);
  if (key === "feuerwehr") return feuerwehr(col, L, W);
  if (key === "neunplätzer") return neunplaetzer(col, L, W);
  if (key === "kleinbus") return kleinbus(col, info.line || "", L, W);
  /* Schiffs- und Flugzeugart nach dem Namen im Level (z. B. «Schiff Kies», «Flugzeug Propeller») */
  const lab = String(info.label || "").toLowerCase();
  if (key === "schiff") return schiff(col, L, W, /fähre|faehre/.test(lab) ? "faehre" : /kies|sand|fracht|last/.test(lab) ? "kies" : /ozean|container/.test(lab) ? "ozean" : "passagier");
  if (key === "flugzeug") return flugzeug(col, L, /propeller|prop/.test(lab) ? "prop" : /fracht|cargo/.test(lab) ? "fracht" : "jet");
  return null;
}
/* Teil eines langen Fahrzeugs (Gelenkbus, Tram) */
export function fahrzeugTeil3d(key, info, col, len, first, last) {
  return verschmelze(fahrzeugTeil3dRoh(key, info, col, len, first, last));
}
let gzN = 0;
function fahrzeugTeil3dRoh(key, info, col, len, first, last) {
  if (key === "gelenkbus") return busTeil(col, info.line || "", len, first, last, info.W);
  if (key === "tram") return tramTeil(col, info.line || "", len, first, last, info.W);
  if (key === "zug") {
    /* Güterzug: Lok vorne, dahinter abwechselnd Container-, Kessel- und Schiebewandwagen */
    if (!first && /güter|gueter|fracht/i.test(String(info.label || ""))) return gueterwagen(col, len, first, last, info.W, gzN++ % 3);
    return zugTeil(col, len, first, last, info.W);
  }
  return null;
}
export const NEU3D = {
  velo: 1,
  auto: 1,
  bus: 1,
  lastwagen: 1,
  töff: 1,
  pizza: 1,
  polizei: 1,
  ambulanz: 1,
  feuerwehr: 1,
  neunplätzer: 1,
  kleinbus: 1,
  schiff: 1,
  flugzeug: 1
};
export const NEU3D_TEILE = { gelenkbus: 1, tram: 1, zug: 1 };
