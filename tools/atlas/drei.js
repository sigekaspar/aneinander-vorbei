/* 3D und Cockpit für den Atlas: Boden pro Blatt, alles andere in Stücken von 8 × 8 Kacheln rund um das Fahrzeug.
   Gebaut wird aus denselben Blättern wie die Draufsicht (kern.js), beim Fahren kommen Stücke dazu und fallen hinten weg.
   Zeichenwelt, Kamera, Fahrzeuge und Cockpits sind die des Spiels (src/welt3d). 1 Einheit = 8,5 cm, x nach Osten, z nach Süden.
   K = Zugriff auf die Karte (siehe seite.js): R, kachel, boden, blatt, lage, fahrzeuge … */
import { neueWelt, THREE as T } from "../../src/welt3d/lade.js";
import { macheAnsicht } from "../../src/welt3d/ansicht.js";

const F = 0.085,
  ST = 8, /* Kacheln pro Stück */
  SEE = -0.75,
  HOCH = 4.8, /* Brücke über einer Strasse oder einem Gleis */
  RAMPE = { s: 3, g: 6 }, /* so viele Kacheln lang steigt es davor an */
  INNEN = 178; /* Kennzahl im Shader: Farbe genau so lassen */

/* Farben wie in der Draufsicht, etwas kräftiger, damit sich helle Flächen im Licht unterscheiden */
const BODEN = ["#cfe9b8", "", "#b5dba6", "#bfe3a2"],
  STRASSE = ["#c3c8d2", "#cdd0d5", "#cdd0d5", "#d3d5d8", "#d9d3c7", "#e3cd9f", "#ead7ab"],
  SAUM = "#efe4cc", WEISS = "#fbfbf6", STEIN = "#c9c2b4",
  WAND = ["#fffdf6", "#fff3d2", "#fffdf6", "#f6efe4", "#fbe6d2"], DACH = ["#e0705f", "#c08a63", "#e0705f", "#aeb4c0", "#c08a63"];

/* Sammelt Flächen und giesst sie in eine einzige Form (ein Zeichenaufruf) */
class Guss {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; this.a = []; }
  static farbe(c) { return Guss.F.get(c) || (Guss.F.set(c, new T.Color(c).toArray().map(v => Math.round(v * 65535))), Guss.F.get(c)); }
  punkt(x, y, z, nx, ny, nz, f, tusche) { this.p.push(x, y, z); this.n.push(nx * 127, ny * 127, nz * 127, 0); this.c.push(f[0], f[1], f[2], 65535); this.a.push(0, 235, tusche, INNEN); return this.p.length / 3 - 1; }
  /* Vieleck, Ecken der Reihe nach; hoch = Fläche zeigt nach oben, egal wie herum */
  eck(P, farbe, tusche = 230, hoch = false, licht = false) {
    const [a, b, c] = P, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = (hoch && n[1] < 0 ? -1 : 1) * (Math.hypot(...n) || 1); n = n.map(q => q / l);
    const f = Guss.farbe(farbe), s = this.p.length / 3; P.forEach(q => this.punkt(q[0], q[1], q[2], n[0], n[1], n[2], f, tusche)); if (licht) for (let i = 0; i < P.length; i++) this.a[this.a.length - 4 * (i + 1)] = 64;
    for (let i = 2; i < P.length; i++) l < 0 ? this.i.push(s, s + i, s + i - 1) : this.i.push(s, s + i - 1, s + i);
  }
  /* Quader: Mitte x, z; y unten; Masse; ohne Boden */
  kiste(x, y, z, l, h, t, farbe, tusche) {
    const X = [x - l / 2, x + l / 2], Z = [z - t / 2, z + t / 2], Y = y + h;
    this.eck([[X[0], Y, Z[0]], [X[0], Y, Z[1]], [X[1], Y, Z[1]], [X[1], Y, Z[0]]], farbe, tusche);
    this.eck([[X[0], y, Z[1]], [X[1], y, Z[1]], [X[1], Y, Z[1]], [X[0], Y, Z[1]]], farbe, tusche); this.eck([[X[1], y, Z[0]], [X[0], y, Z[0]], [X[0], Y, Z[0]], [X[1], Y, Z[0]]], farbe, tusche);
    this.eck([[X[1], y, Z[1]], [X[1], y, Z[0]], [X[1], Y, Z[0]], [X[1], Y, Z[1]]], farbe, tusche); this.eck([[X[0], y, Z[0]], [X[0], y, Z[1]], [X[0], Y, Z[1]], [X[0], Y, Z[0]]], farbe, tusche);
  }
  /* fertige Form dazu, verschoben, gedreht, gestreckt */
  form(g, x, y, z, s, w, hell = 1) {
    const C = Math.cos(w) * s, S = Math.sin(w) * s, o = this.p.length / 3;
    for (let i = 0; i < g.p.length; i += 3) { this.p.push(x + g.p[i] * C + g.p[i + 2] * S, y + g.p[i + 1] * s, z - g.p[i] * S + g.p[i + 2] * C); const a = g.n[i], b = g.n[i + 2]; this.n.push(((a * C + b * S) / s) * 127, g.n[i + 1] * 127, ((-a * S + b * C) / s) * 127, 0); this.c.push(g.c[i] * hell, g.c[i + 1] * hell, g.c[i + 2] * hell, 65535); this.a.push(0, 235, 150, INNEN); }
    g.i.forEach(k => this.i.push(k + o));
  }
  fertig(mat, schatten) {
    if (!this.i.length) return null;
    const g = new T.BufferGeometry(), n = this.p.length / 3;
    g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new T.BufferAttribute(new Int8Array(this.n), 4, true)); g.setAttribute("color", new T.BufferAttribute(new Uint16Array(this.c), 4, true)); g.setAttribute("art", new T.BufferAttribute(new Uint8Array(this.a), 4, true));
    g.setIndex(new T.BufferAttribute(n > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1)); g.computeBoundingSphere();
    const m = new T.Mesh(g, mat); m.castShadow = !!schatten; m.receiveShadow = true; if (schatten) m.layers.enable(1); m.matrixAutoUpdate = false; return m;
  }
}
Guss.F = new Map();

/* einfache Bäume, einmal gebaut und dann kopiert */
function baumformen() {
  const sammle = teile => { const o = { p: [], n: [], c: [], i: [] }; teile.forEach(([g, f]) => { const h = g.index ? g.toNonIndexed() : g; h.computeVertexNormals(); const P = h.attributes.position, N = h.attributes.normal, c = Guss.farbe(f); for (let i = 0; i < P.count; i++) { o.i.push(o.p.length / 3); o.p.push(P.getX(i), P.getY(i), P.getZ(i)); o.n.push(N.getX(i), N.getY(i), N.getZ(i)); o.c.push(...c); } }); return o; };
  const stamm = h => [new T.CylinderGeometry(0.14, 0.2, h, 5, 1, true).translate(0, h / 2, 0), "#8a6a4a"], krone = (x, y, z, r) => { const g = new T.IcosahedronGeometry(r, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const k = 0.9 + 0.2 * Math.abs(Math.sin(P.getX(i) * 7 + P.getY(i) * 11 + P.getZ(i) * 5)); P.setXYZ(i, P.getX(i) * k + x, P.getY(i) * 0.9 * k + y, P.getZ(i) * k + z); } return g; };
  return { laub: [sammle([stamm(2), [krone(0, 3.5, 0, 1.75), "#7cc48a"]]), sammle([stamm(1.8), [krone(-0.2, 3.1, 0.1, 1.45), "#8fcf86"], [krone(0.7, 4, -0.2, 1.05), "#8fcf86"]])], tanne: [sammle([stamm(1), ...[[1.6, 2.6, 0.9], [1.25, 2.3, 2.3], [0.85, 2, 3.7]].map(([r, h, y]) => [new T.ConeGeometry(r, h, 7, 1, true).translate(0, y + h / 2, 0), "#5aa673"])])] };
}

export function starte(kasten, K, modus) {
  const AV = neueWelt(modus, Math.max(2, kasten.clientWidth), Math.max(2, kasten.clientHeight)), mat = AV.M.misch, BAUM = baumformen(), schoen = modus === "schoen",
    welt = new T.Group(), oben = new T.Group(), unten = new T.Group(), boeden = new Map(), stuecke = new Map(), M = { stuecke: 0, zeit: 0, max: 0 };
  welt.add(oben, unten);
  let WEIT = schoen ? 4 : 3, /* so viele Stücke rundum */
    FEIN = 2.3, /* so weit sieht man Fenster und Striche */
    offen = 1;
  let raster = null, ox = 0, oz = 0, wer = 0, sicht = "drei";
  const R = () => K.R, arme = (t, e, g) => t && t[g + e], hash = K.hash;

  /* ---------- Höhe einer Strasse oder eines Gleises: Brücken über etwas hinweg steigen vorher an und fallen nachher ab ---------- */
  let hoehen = new Map();
  function hoehe(k, e, g) {
    const s = k * 6 + (e + 1) * 2 + (g === "g" ? 1 : 0); let h = hoehen.get(s); if (h !== undefined) return h;
    h = 0; let sicher = true; const N = RAMPE[g], hol = q => { const t = K.kachel(q); if (t === undefined) sicher = false; return t; }; let L = [[k, e]]; const da = new Set([s]);
    for (let n = 0; n < N && !h && L.length; n++) {
      const W = [];
      for (const [q, f] of L) {
        const t = hol(q); if (!t) continue;
        if (f === 1 && (t.s0 || t.g0)) { h = HOCH * (1 - n / N); break; }
        if (f < 0) continue;
        const A = t[g + f]; if (A) A.forEach((w, d) => { if (!w) return; const m = R().nb(q, d), u = hol(m); if (!u) return; const o = (d + R().n / 2) % R().n, gibt = (T, i) => [0, 1].filter(x => T[g + x] && T[g + x][i]), X = gibt(t, d), Y = gibt(u, o); (X.join() === Y.join() ? [f] : Y).forEach(x => { const y = m * 6 + (x + 1) * 2 + (g === "g" ? 1 : 0); if (!da.has(y)) { da.add(y); W.push([m, x]); } }); });
      }
      L = W;
    }
    if (sicher) hoehen.set(s, h); /* fehlt ein Blatt noch, später neu rechnen */ return h;
  }
  /* Höhe an der Seite d. Haben beide Nachbarn dort dieselben Ebenen, gilt jede für sich, sonst treffen sich alle auf einer Höhe. Beide Seiten rechnen gleich. */
  function seite(k, e, g, d) {
    const m = R().nb(k, d), t = K.kachel(k), u = K.kachel(m), o = (d + R().n / 2) % R().n, h = hoehe(k, e, g); if (!t || !u || e < 0) return h;
    const A = [0, 1].filter(x => t[g + x] && t[g + x][d]), B = [0, 1].filter(x => u[g + x] && u[g + x][o]); if (!A.length || !B.length) return h;
    if (A.length === B.length && A.every((x, i) => x === B[i])) return (h + hoehe(m, e, g)) / 2;
    return (Math.max(...A.map(x => hoehe(k, x, g))) + Math.max(...B.map(x => hoehe(m, x, g)))) / 2;
  }
  /* Höhe eines Fahrzeugs: Kachelweg i, Anteil u durch die Kachel */
  /* Kreuzungen sind in der Mitte flach, damit sich Strassen verschiedener Steigung nicht durchdringen: Anteil der Steigung bei u (0 Seite, 0,5 Mitte) */
  const kreuzt = (t, e) => { const A = t && t["s" + e]; return !!A && A.reduce((n, w) => n + (w ? 1 : 0), 0) > 2; };
  const steil = (u, flach) => (flach ? Math.min(1, u / 0.27) : u * 2);
  const fahrhoehe = (v, i, u) => { const h = hoehe(v.K[i], v.E[i], "s"), n = j => (j < 0 || j >= v.K.length ? h : seite(v.K[i], v.E[i], "s", R().richtung(v.K[i], v.K[j]))); const x = kreuzt(K.kachel(v.K[i]), v.E[i]), a = n(u < 0.5 ? i - 1 : i + 1); return a + (h - a) * steil(u < 0.5 ? u : 1 - u, x); };

  /* ---------- Bänder: Streifen entlang von Punkten [x, z, y, nx, nz] ---------- */
  const band = (G, P, a, b, dy, farbe, tusche) => { for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i]; G.eck([[p[0] + p[3] * a, p[2] + dy, p[1] + p[4] * a], [p[0] + p[3] * b, p[2] + dy, p[1] + p[4] * b], [q[0] + q[3] * b, q[2] + dy, q[1] + q[4] * b], [q[0] + q[3] * a, q[2] + dy, q[1] + q[4] * a]], farbe, tusche, true); } };
  const mauer = (G, P, a, von, bis, farbe, tusche) => { for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i], u = p[2] + von, v = q[2] + von, x = bis === null ? Math.min(-0.05, u) : p[2] + bis, y = bis === null ? Math.min(-0.05, v) : q[2] + bis; G.eck([[p[0] + p[3] * a, x, p[1] + p[4] * a], [q[0] + q[3] * a, y, q[1] + q[4] * a], [q[0] + q[3] * a, v, q[1] + q[4] * a], [p[0] + p[3] * a, u, p[1] + p[4] * a]], farbe, tusche); } };
  const linie = (g, n, ha, hm, hb, X, Z, flach) => Array.from({ length: n + 1 }, (_, j) => { const t = j / n, p = g(t), l = Math.hypot(p[2], p[3]) || 1; return [(X + p[0]) * F, (Z + p[1]) * F, t < 0.5 ? ha + (hm - ha) * steil(t, flach) : hb + (hm - hb) * steil(1 - t, flach), -p[3] / l, p[2] / l]; });

  /* ---------- Strassen einer Kachel ---------- */
  function strasse(G, H, t, e, X, Z) {
    const A = t["s" + e], tief = e === 1 && (t.s0 || t.g0), wasser = K.boden(t.k) === 1, hm = hoehe(t.k, e, "s"), teile = [], kr = kreuzt(t, e);
    K.striche(t, A, teile, t["q" + e]);
    teile.forEach(q => {
      const br = (K.breite(q) / 2) * F, geradeaus = q.b >= 0 && q.kv.gerade;
      const ha = seite(t.k, e, "s", q.a), P = q.b >= 0 ? linie(q.kv.g, geradeaus && !kr ? 2 : 8, ha, hm, seite(t.k, e, "s", q.b), X, Z, kr) : linie(q.kv.g, 6, 0, 0, 0, X, Z).map((p, j) => { p[2] = ha + (hm - ha) * steil(j / 12, kr); return p; }), aussen = q.b < 0 && kr ? P.slice(0, 4) : P;
      const saum = q.k > 0 && q.k < 4 ? 0.85 : 0, dy = 0.05 + (q.k > 4 ? 0 : 0.016 * (6 - q.k)) - (q.ecke ? 0.006 : 0), hoch = Math.max(ha, hm, P[P.length - 1][2]) > 0.05 || tief || (e === 1 && wasser);
      if (saum) band(G, P, -br - saum, br + saum, 0.03, SAUM, 170);
      band(G, P, -br, br, dy, STRASSE[q.k], 200);
      /* Ende der Strasse und ganz enge Kurve (Wabe, 60°): runde Fläche, sonst bleibt aussen ein Loch */
      const spitz = q.b >= 0 && R().ri[q.a][0] * R().ri[q.b][0] + R().ri[q.a][1] * R().ri[q.b][1] > 0.3, m = q.stumpf ? P[6] : spitz ? P[P.length >> 1] : null;
      if (m) { const rund = (rr, y, f) => G.eck(Array.from({ length: 14 }, (_, i) => [m[0] + rr * Math.cos((i * Math.PI) / 7), m[2] + y, m[1] + rr * Math.sin((i * Math.PI) / 7)]), f, 190, true); if (saum) rund(br + saum, 0.028, SAUM); rund(br, dy - 0.004, STRASSE[q.k]); }
      if (q.mitte && (q.k === 1 || q.k === 2) && !q.e) { const g = q.b >= 0 ? q.kv.g : null; if (g) [0.08, 0.4, 0.72].forEach(u => { const v = [0, 1].map(w => linie(() => g(u + w * 0.17), 1, 0, 0, 0, X, Z)[0]); v.forEach((p, i) => { const w = u + i * 0.17; p[2] = w < 0.5 ? ha + (hm - ha) * w * 2 : hm + (P[P.length - 1][2] - hm) * (w * 2 - 1); }); band(H, v, -0.07, 0.07, dy + 0.02, WEISS, 60); }); }
      if (hoch && !q.ecke) { const w = br + saum; const p = P[0], z = P[P.length - 1], kurve = p[3] * z[4] - p[4] * z[3]; [-w, w].forEach(s => { if (spitz && s * kurve > 0) return; /* die Innenkante schlägt dort um */ mauer(G, aussen, s, 0.03, tief || wasser ? -0.55 : null, STEIN, 220); if (q.k < 6 && (tief || wasser || hm > 1.2)) { if (!kr) mauer(G, P, s, 0.95, 0.75, "#8d98a5", 200); if (!kr) [0, P.length - 1].forEach(i => G.kiste(P[i][0] + P[i][3] * s, P[i][2], P[i][1] + P[i][4] * s, 0.12, 0.95, 0.12, "#8d98a5", 160)); } }); if (tief || wasser) band(G, P, -w, w, -0.55, STEIN, 200); }
    });
  }
  /* ---------- Gleise einer Kachel ---------- */
  function gleis(G, H, t, e, X, Z) {
    const hm = hoehe(t.k, e, "g"), A = t["g" + e], tief = e === 1 && (t.s0 || t.g0), wasser = K.boden(t.k) === 1;
    KERN.baender(R(), A, t["r" + e]).forEach(q => {
      const n = q.gleise[0].length - 1, h = j => { const u = n < 1 ? 0 : j / n; return u < 0.5 ? q.b0 + (hm - q.b0) * u * 2 : hm + (q.b1 - hm) * (u * 2 - 1); }; q.b0 = seite(t.k, e, "g", q.a); q.b1 = q.b < 0 ? hm : seite(t.k, e, "g", q.b);
      const P = r => r.map((p, j) => { const a = r[Math.max(0, j - 1)], b = r[Math.min(n, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(X + p[0]) * F, (Z + p[1]) * F, h(j), -(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), L = P(q.rand[0]), Q = P(q.rand[1]), hoch = Math.max(q.b0, hm, q.b1) > 0.05 || tief || (e === 1 && wasser), y = t.s0 && e === 0 ? 0.035 : 0.045;
      for (let j = 1; j <= n; j++) G.eck([[L[j - 1][0], L[j - 1][2] + y, L[j - 1][1]], [Q[j - 1][0], Q[j - 1][2] + y, Q[j - 1][1]], [Q[j][0], Q[j][2] + y, Q[j][1]], [L[j][0], L[j][2] + y, L[j][1]]], "#d8cdb8", 190, true);
      if (hoch) [L, Q].forEach(r => { mauer(G, r, 0, y, tief || wasser ? -0.7 : null, STEIN, 220); });
      q.gleise.forEach(r => { const g = P(r); [-0.72, 0.72].forEach(s => { band(G, g, s - 0.05, s + 0.05, 0.24, "#4a4a4e", 90); mauer(G, g, s, 0.24, 0.08, "#6d6a68", 60); });
        for (let j = 1; j <= n; j++) { const a = g[j - 1], b = g[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]), z = Math.max(1, Math.round(l / 0.95)); for (let i = 0; i < z; i++) { const u = (i + 0.5) / z, x = a[0] + (b[0] - a[0]) * u, w = a[1] + (b[1] - a[1]) * u, v = a[2] + (b[2] - a[2]) * u + (t.s0 && e === 0 ? 0.02 : 0.1), tx = ((b[0] - a[0]) / l) * 0.13, tz = ((b[1] - a[1]) / l) * 0.13, nx = b[3] * 1.15, nz = b[4] * 1.15; H.eck([[x - tx - nx, v, w - tz - nz], [x - tx + nx, v, w - tz + nz], [x + tx + nx, v, w + tz + nz], [x + tx - nx, v, w + tz - nz]], "#9c8060", 60, true); } } });
    });
  }
  /* ---------- Tunnel: innen eine Röhre, aussen sieht man nur das Portal ---------- */
  function tunnel(U, G, t, X, Z) {
    const teile = []; K.striche(t, t["s-1"], teile, t["q-1"]);
    teile.forEach(q => {
      if (q.k > 5 || q.ecke) return; const br = (K.breite(q) / 2) * F + 0.9, P = linie(q.kv.g, 6, 0, 0, 0, X, Z);
      band(U, P, -br, br, 0.05, "#d8d0c0", 200); band(U, P, -br + 0.9, br - 0.9, 0.1, STRASSE[q.k], 200); [-br, br].forEach(s => { mauer(U, P, s, 3.6, 0, "#e6dfd0", 200); mauer(U, P, s * 0.985, 2.6, 2.4, "#fff2c0", 80); }); band(U, P, -br, br, 3.6, "#cfc8ba", 160); band(U, P, -0.25, 0.25, 3.5, "#fff6cf", 60);
    });
    t["s-1"].forEach((w, d) => {
      if (!w || (w & 15) > 6) return; const u = K.kachel(R().nb(t.k, d)), o = (d + R().n / 2) % R().n; if (!u || (u["s-1"] && u["s-1"][o])) return;
      const [a, b] = R().ri[d], br = (KERN.BREITE[(w & 15) - 1] / 2) * F + 0.9, x = (X + 74 * a) * F, z = (Z + 74 * b) * F, e = (s, y, v = 0) => [x - b * s + a * v, y, z + a * s + b * v];
      G.eck([e(-br, 0, 0.05), e(br, 0, 0.05), e(br, 3.7, 0.05), e(-br, 3.7, 0.05)], "#5b5852", 200); [-1, 1].forEach(s => G.eck([e(s * br, 0, 0.1), e(s * (br + 1), 0, 0.1), e(s * (br + 1), 4.9, 0.1), e(s * br, 4.9, 0.1)], STEIN, 220)); G.eck([e(-br, 3.7, 0.1), e(br, 3.7, 0.1), e(br, 4.9, 0.1), e(-br, 4.9, 0.1)], STEIN, 220);
      /* Hügel hinter dem Portal */
      const h = br + 1, T1 = [e(-h, 4.9, 0.1), e(h, 4.9, 0.1)], T2 = [e(h - 0.6, 0, -8), e(-h + 0.6, 0, -8)]; G.eck([T1[0], T1[1], T2[0], T2[1]], BODEN[2], 200, true); G.eck([e(-h, 0, 0.1), T1[0], T2[1]], BODEN[2], 200); G.eck([e(h, 0, 0.1), T1[1], T2[0]], BODEN[2], 200);
      U.eck([e(-br, 0), e(br, 0), e(br, 3.6), e(-br, 3.6)], "#f4fbff", 200, false, true);
    });
  }
  /* ---------- Häuser ---------- */
  function haus(G, H, h, X0, Z0) {
    const x = (h.x - X0) * F, z = (h.y - Z0) * F;
    if (h.g) {
      const S = new Set(), s = 37.5 * F, ho = 5.6 + 2.8 * (h.g.length > 60 ? 1 : 0) + (hash(h.x, h.y) < 0.3 ? 2.8 : 0), wand = WAND[Math.floor(hash(h.y, h.x) * 5)]; for (let i = 0; i < h.g.length; i += 2) S.add(h.g[i] * 100000 + h.g[i + 1]);
      if (h.e) {
        const [l, t, w] = [h.e[0] * F, h.e[1] * F, h.e[2]], C = Math.cos(w), Q = Math.sin(w), E = [[-l / 2, t / 2], [l / 2, t / 2], [l / 2, -t / 2], [-l / 2, -t / 2]], P = (a, b, y) => [x + a * C - b * Q, y, z + a * Q + b * C];
        G.eck(E.map(([a, b]) => P(a, b, ho)), "#d9d5cd", 210, true);
        E.forEach(([a, b], i) => { const [c, d] = E[(i + 1) % 4], L = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(L / 3.4)), o = [(d - b) / L, -(c - a) / L].map(v => v * -0.03), W = (m, y) => P(a + (c - a) * m + o[0], b + (d - b) * m + o[1], y); G.eck([P(a, b, 0), P(c, d, 0), P(c, d, ho + 0.35), P(a, b, ho + 0.35)], wand, 220); for (let y = 0.9; y + 1.6 < ho; y += 2.8) for (let j = 0; j < n; j++) H.eck([W((j + 0.15) / n, y), W((j + 0.85) / n, y), W((j + 0.85) / n, y + 1.35), W((j + 0.15) / n, y + 1.35)], "#b9d3e6", 200); });
        return;
      }
      for (let i = 0; i < h.g.length; i += 2) {
        const a = h.g[i], b = h.g[i + 1], X = a * s - X0 * F, Z = b * s - Z0 * F;
        G.eck([[X, ho, Z], [X, ho, Z + s], [X + s, ho, Z + s], [X + s, ho, Z]], "#d9d5cd", 210);
        [[0, 1, X, Z + s, X + s, Z + s], [1, 0, X + s, Z + s, X + s, Z], [0, -1, X + s, Z, X, Z], [-1, 0, X, Z, X, Z + s]].forEach(([u, v, p, q, r, w]) => { if (S.has((a + u) * 100000 + b + v)) return; G.eck([[p, 0, q], [r, 0, w], [r, ho + 0.3, w], [p, ho + 0.3, q]], wand, 220); const o = [u * 0.03, v * 0.03], P = (t, y) => [p + (r - p) * t + o[0], y, q + (w - q) * t + o[1]]; for (let y = 0.9; y + 1.6 < ho; y += 2.8) H.eck([P(0.12, y), P(0.88, y), P(0.88, y + 1.35), P(0.12, y + 1.35)], "#b9d3e6", 200); });
      }
      return;
    }
    const l = h.a * F, t = h.b * F, fl = l * t, st = fl > 170 ? 3 : fl > 55 ? 2 : 1, ho = 0.3 + 2.7 * st, quer = t > l, g = quer ? l / 2 : t / 2, fi = ho + Math.min(3.6, g * 0.85), c = h.c, X = [x - l / 2, x + l / 2], Z = [z - t / 2, z + t / 2], ue = 0.35;
    [[X[0], Z[1], X[1], Z[1], 0, 1], [X[1], Z[1], X[1], Z[0], 1, 0], [X[1], Z[0], X[0], Z[0], 0, -1], [X[0], Z[0], X[0], Z[1], -1, 0]].forEach(([p, q, r, w, u, v], nr) => {
      const giebel = quer ? v !== 0 : u !== 0, M = [(p + r) / 2, fi, (q + w) / 2], L = Math.hypot(r - p, w - q), n = Math.max(1, Math.round(L / 2.7)), P = (m, y, o = 0.03) => [p + ((r - p) * m) / L + u * o, y, q + ((w - q) * m) / L + v * o];
      G.eck(giebel ? [[p, 0, q], [r, 0, w], [r, ho, w], M, [p, ho, q]] : [[p, 0, q], [r, 0, w], [r, ho, w], [p, ho, q]], WAND[c], 230);
      for (let s = 0; s < st; s++) for (let i = 0; i < n; i++) { const m = ((i + 0.5) * L) / n, y = 1.05 + s * 2.7; if (!s && !nr && i === n >> 1) { H.eck([P(m - 0.5, 0.05), P(m + 0.5, 0.05), P(m + 0.5, 2.2), P(m - 0.5, 2.2)], "#a8754f", 220); continue; } if (L < 1.8) continue; H.eck([P(m - 0.55, y), P(m + 0.55, y), P(m + 0.55, y + 1.25), P(m - 0.55, y + 1.25)], "#a9c9e0", 220); }
    });
    const d = (fi - ho) / g, uy = ho - ue * d; /* Dach mit Überstand */
    [1, -1].forEach(s => G.eck(quer ? [[x, fi + 0.12, Z[0] - ue], [x, fi + 0.12, Z[1] + ue], [x + s * (g + ue), uy + 0.12, Z[1] + ue], [x + s * (g + ue), uy + 0.12, Z[0] - ue]] : [[X[0] - ue, fi + 0.12, z], [X[1] + ue, fi + 0.12, z], [X[1] + ue, uy + 0.12, z + s * (g + ue)], [X[0] - ue, uy + 0.12, z + s * (g + ue)]], DACH[c], 235, true));
  }

  /* ---------- Ein Stück: 8 × 8 Kacheln ---------- */
  const lege = m => { m.updateMatrix(); m.matrixWorldNeedsUpdate = true; };
  function baue(a, b) {
    const t0 = performance.now(), G = new Guss(), H = new Guss(), U = new Guss(), r = R(), c = r.mitte(r.key(a * ST, b * ST)), X0 = c[0], Z0 = c[1];
    for (let z = b * ST; z < (b + 1) * ST; z++) for (let s = a * ST; s < (a + 1) * ST; s++) {
      const k = r.key(s, z), t = K.kachel(k), m = r.mitte(k), X = m[0] - X0, Z = m[1] - Z0, bo = K.boden(k);
      if (t) { [0, 1].forEach(e => { if (t["g" + e]) gleis(G, H, t, e, X, Z); if (t["s" + e]) strasse(G, H, t, e, X, Z); }); if (t["s-1"]) tunnel(U, G, t, X, Z); }
      if (bo > 1 && !(t && (t.s0 || t.g0 || t.s1))) { const n = bo === 2 ? (schoen ? 4 : 3) : hash(k, 9) < 0.4 ? 1 : 0; for (let j = 0; j < n; j++) { const L = hash(k, j + 50) < 0.55 && bo === 2 ? BAUM.tanne : BAUM.laub; G.form(L[Math.floor(hash(k, j + 60) * L.length)], (X + (hash(k, j + 20) - 0.5) * 115) * F, -0.05, (Z + (hash(k, j + 30) - 0.5) * 115) * F, 0.85 + 0.55 * hash(k, j + 40), hash(k, j + 70) * 6, 0.9 + 0.1 * hash(k, j + 80)); } }
    }
    const x1 = X0 - 75, z1 = Z0 - 75, x2 = x1 + ST * 150, z2 = z1 + ST * r.RH; K.haeuser(x1, z1, x2, z2).forEach(h => haus(G, H, h, X0, Z0));
    const st = { x: X0, z: Z0, a, b, netze: [], fern: null };
    [[G, oben, 1], [H, oben, 0], [U, unten, 0]].forEach(([g, ort, s], i) => { const n = g.fertig(mat, s); if (!n) return; n.position.set(X0 * F - ox, 0, Z0 * F - oz); lege(n); ort.add(n); st.netze.push(n); if (i === 1) st.fein = n; });
    const dt = performance.now() - t0; M.stuecke++; M.zeit += dt; M.max = Math.max(M.max, dt); return st;
  }
  /* ---------- Boden eines Blatts: Wiese, Wald und Park; Wasser ist ein Loch, darunter liegt der See ---------- */
  function bodenBlatt(sx, sy) {
    const G = new Guss(), fehlt = [], r = R(), N = KERN.BLATT, o = r.mitte(r.key(sx * N, sy * N)), X0 = o[0], Z0 = o[1], h = (150 / Math.sqrt(3)) * F, w = 75 * F, eck = k => { const m = r.mitte(k), x = (m[0] - X0) * F, z = (m[1] - Z0) * F; return r.wabe ? [[x, -h], [w, -h / 2], [w, h / 2], [0, h], [-w, h / 2], [-w, -h / 2]].map((p, i) => [i ? x + p[0] : x, z + p[1]]) : [[x - w, z - w], [x + w, z - w], [x + w, z + w], [x - w, z + w]]; };
    for (let z = 0; z < N; z++) for (let s = 0; s < N; ) {
      const k = r.key(sx * N + s, sy * N + z), b = K.boden(k); let e = s + 1;
      if (b === 1) { const P = eck(k); for (let d = 0; d < r.n; d++) { const m = r.nb(k, d); if (K.kachel(m) === undefined) { const [u, v] = r.sz(m), i = Math.floor(u / N), j = Math.floor(v / N), q = i * 1000 + j; if (K.gueltig(i, j) && !fehlt.includes(q)) fehlt.push(q); continue; } if (K.boden(m) === 1) continue; const a = P[d], c = P[(d + 1) % r.n]; G.eck([[a[0], SEE - 0.4, a[1]], [c[0], SEE - 0.4, c[1]], [c[0], 0, c[1]], [a[0], 0, a[1]]], "#e8d6a8", 230); } s = e; continue; }
      if (r.wabe) { G.eck(eck(k).map(p => [p[0], 0, p[1]]), BODEN[b], 120, true); s = e; continue; }
      while (e < N && e - s < 16 && K.boden(r.key(sx * N + e, sy * N + z)) === b) e++;
      const A = eck(k), B = eck(r.key(sx * N + e - 1, sy * N + z)); G.eck([A[0], B[1], B[2], A[3]].map(p => [p[0], 0, p[1]]), BODEN[b], 120, true); s = e;
    }
    const n = G.fertig(mat, 0); if (!n) return { fehlt, netze: [] };
    n.position.set(X0 * F - ox, 0, Z0 * F - oz); lege(n); oben.add(n); return { fehlt, netze: [n] };
  }
  /* Wiese ausserhalb des Gebiets */
  function rundherum() {
    const [n, m] = K.masse(), x = n * KERN.BLATT * 150 * F, z = m * KERN.BLATT * R().RH * F, W = 1400; return { fehlt: [], netze: [[-W, -W, x + W, 0], [-W, z, x + W, z + W], [-W, 0, 0, z], [x, 0, x + W, z]].map(([a, b, c, d]) => { const G = new Guss(); G.eck([[0, 0, 0], [0, 0, d - b], [c - a, 0, d - b], [c - a, 0, 0]], BODEN[0], 120, true); const g = G.fertig(mat, 0); g.position.set(a - ox, 0, b - oz); lege(g); oben.add(g); return g; }) };
  }
  const weg = s => s.netze.forEach(n => { n.removeFromParent(); n.geometry.dispose(); });
  const leeren = () => { [boeden, stuecke].forEach(m => { m.forEach(weg); m.clear(); }); hoehen = new Map(); wegKey = ""; };

  /* ---------- Fahrzeuge ---------- */
  const O = { w: new T.Group(), beweg: [], sicht: { x: 0, z: 0 }, P: { x0: -20, x1: 20, z0: -20, z1: 20, zurueck: (x, z) => [(x + ox) / F, (z + oz) / F] } };
  const wagen = (v, ich) => { const q = { farbe: v.farbe, ...(ich ? { ich: 1 } : {}) }, f = v.typ === "auto" ? AV.auto({ typ: "kombi", leute: 1, ...q }) : v.typ === "bus" ? AV.bus({ ...q, oben: v.farbe, linie: "1", ziel: v.name === "Beat" ? "Thun" : "" }) : AV.velo(q), s = (v.L * F) / f.laenge; f.g.scale.setScalar(s); return { f, s }; };
  const FZ = K.fahrzeuge.map(v => { const w = wagen(v), g = new T.Group(); g.add(w.f.g); O.beweg.push(g); return { v, g, ...w, werk: AV.fahrwerk(w.f), weg: 0, tempo: 0, alt: null, w: null }; });
  /* graue Autos (Benchmark): Kopien von drei Formen */
  const GRAU = [], grauG = new T.Group(); let muster = null; welt.add(grauG);
  function graue() {
    const L = K.verkehr; if (!L.length && !GRAU.length) return;
    muster = muster || ["#a9adb5", "#c3c6cc", "#8e939d"].map(farbe => { const f = AV.auto({ typ: "kombi", leute: 1, farbe }); f.g.scale.setScalar((52 * F) / f.laenge); return f.g; });
    while (GRAU.length < L.length) { const g = new T.Group(); g.add(muster[GRAU.length % 3].clone()); g.rotation.order = "YXZ"; grauG.add(g); GRAU.push(g); }
    while (GRAU.length > L.length) GRAU.pop().removeFromParent();
    L.forEach((v, i) => { const g = GRAU[i]; g.visible = !!v.K && v.E[v.i] !== -1; if (!g.visible) return; const q = K.lage(v), a = fahrhoehe(v, q.vorn.i, q.vorn.u), b = fahrhoehe(v, q.hinten.i, q.hinten.u); g.position.set(q.x * F - ox, (a + b) / 2 + 0.13, q.y * F - oz); g.rotation.y = -Math.atan2(q.ty, q.tx); g.rotation.z = Math.atan2(a - b, 52 * 0.64 * F); });
  }
  let wegNetz = null, wegKey = ""; const wegGruppe = new T.Group(); welt.add(wegGruppe);
  /* gepunkteter Weg vor dem Fahrzeug, wie in der Draufsicht */
  function wegzeichen(v) {
    const key = [wer, v.i, v.K.length, raster].join(); if (key === wegKey) return; wegKey = key;
    if (wegNetz) { wegNetz.removeFromParent(); wegNetz.geometry.dispose(); wegNetz = null; }
    const G = new Guss(), p0 = K.punkt(v, v.s); let n = 0;
    for (let s = Math.ceil(v.s / 45) * 45 + 45; s < Math.min(v.ende - 10, v.s + 2600) && n < 60; s += 45, n++) { const p = K.punkt(v, s), y = fahrhoehe(v, p.i, p.u) + 0.19, x = (p.x - p0.x) * F, z = (p.y - p0.y) * F, a = p.tx * 0.75, b = p.ty * 0.75, c = -p.ty * 0.16, d = p.tx * 0.16, q = K.spur(v) * F; G.eck([[-a - c, -b - d], [-a + c, -b + d], [a + c, b + d], [a - c, b - d]].map(([u, w]) => [x + u - p.ty * q, y, z + w + p.tx * q]), v.farbe, 0, true); }
    v.i = p0.i; wegNetz = G.fertig(mat, 0); if (wegNetz) { wegNetz.userData.x = p0.x; wegNetz.userData.z = p0.y; wegNetz.position.set(p0.x * F - ox, 0, p0.y * F - oz); lege(wegNetz); wegGruppe.add(wegNetz); }
  }
  O.sitz = i => {
    const c = FZ[i];
    if (c.ich === undefined) { const a = AV.ohneNah, q = AV.QU.q; AV.ohneNah = false; AV.QU.q = 2; try { const n = wagen(c.v, 1); c.ich = n.f.augen ? n : null; if (c.ich) { n.f.g.visible = false; if (n.f.tausch) n.f.tausch(true); if (!schoen && n.f.sp) n.f.sp.aussen = null; /* auf dem Handy nur ein Spiegel */ n.f.g.traverse(m => (m.castShadow = false)); c.g.add(n.f.g); } } finally { AV.ohneNah = a; AV.QU.q = q; } }
    return c;
  };
  O.mitte = () => { const g = FZ[wer].g.position; return [g.x, g.z]; };
  O.ducke = () => {};
  O.auge = () => null;
  let A = null, nah = null;
  O.stelle = (dt, zeit) => {
    if (raster !== K.stand()) { raster = K.stand(); leeren(); }
    const v = FZ[wer].v, p = K.lage(v);
    if (Math.hypot(p.x * F - ox, p.y * F - oz) > 900) {
      /* Nullpunkt nachziehen, sonst zittern die Bilder weit weg vom Ursprung */
      const nx = Math.round((p.x * F) / 64) * 64, nz = Math.round((p.y * F) / 64) * 64, dx = ox - nx, dz = oz - nz; ox = nx; oz = nz;
      [boeden, stuecke].forEach(m => m.forEach(s => s.netze.forEach(n => { n.position.x += dx; n.position.z += dz; lege(n); }))); if (wegNetz) { wegNetz.position.x += dx; wegNetz.position.z += dz; lege(wegNetz); }
      if (A) [A.K, A.Z].forEach(k => { k.x += dx; k.z += dz; }); nah = null; FZ.forEach(c => (c.alt = null));
    }
    FZ.forEach((c, i) => {
      const q = K.lage(c.v), y1 = fahrhoehe(c.v, q.vorn.i, q.vorn.u), y2 = fahrhoehe(c.v, q.hinten.i, q.hinten.u), x = q.x * F - ox, z = q.y * F - oz, w = Math.atan2(q.ty, q.tx), drin = c.v.E[c.v.i] === -1; let m = 0;
      if (c.alt) m = Math.hypot(x - c.alt[0], z - c.alt[1]); c.alt = [x, z]; if (m < 12) c.weg += m; c.tempo = c.v.v / 3.6 / 2.35; /* macheAnsicht rechnet × 3,6 × 2,35 */
      c.g.position.set(x, (y1 + y2) / 2 + 0.13, z); c.g.rotation.order = "YXZ"; c.g.rotation.y = -w; c.g.rotation.z = Math.atan2(y1 - y2, Math.max(1, c.v.L * 0.64 * F)); c.g.visible = !drin || (i === wer && sicht === "cockpit"); c.drin = drin;
      if (dt > 0) { let d = c.w === null ? 0 : w - c.w; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; const l = m < 1e-4 || m > 12 ? 0 : Math.max(-0.6, Math.min(0.6, Math.atan((d / m) * (c.werk.rad || 2) * c.s))); c.werk.tick(dt, c.v.v / 3.6, l, c.s); /* Neigung nach echtem Tempo, nicht nach dem Zeitraffer */ c.lenk = (c.lenk || 0) + (l - (c.lenk || 0)) * Math.min(1, dt * 6); if (c.ich && c.ich.f.lenkrad && c.ich.f.lenkrad.userData.dreh) c.ich.f.lenkrad.userData.dreh(c.v.typ === "velo" ? Math.max(-0.5, Math.min(0.5, c.lenk)) : Math.max(-1.7, Math.min(1.7, c.lenk * 3.5))); }
      c.w = w; c.f.tick(c.weg / c.s);
    });
    const drin = sicht === "cockpit" && FZ[wer].drin; oben.visible = !drin; unten.visible = drin;
    wegzeichen(v); offen = fuelle(v, p, 7); graue();
    if (A && sicht === "drei") { const g = FZ[wer].g.position; if (nah && nah.wer === wer) { const x = g.x - nah.x, z = g.z - nah.z; if (Math.hypot(x, z) < 60) { A.K.x += x; A.K.z += z; } } A.Z.x = g.x; A.Z.z = g.z; A.Z.y = g.y; nah = { wer, x: g.x, z: g.z }; } /* Kamera fährt ohne Verzug mit */
    if (see) { see.position.x = FZ[wer].g.position.x; see.position.z = FZ[wer].g.position.z; ring.position.copy(see.position); ring.position.y = 0; }
    void zeit;
  };
  /* Was fehlt, wird nach Abstand gebaut, höchstens ms Millisekunden pro Bild */
  function fuelle(v, p, ms) {
    const r = R(), N = KERN.BLATT, t0 = performance.now(), sa = Math.floor(p.x / 150), sb = Math.floor(p.y / r.RH), ca = Math.floor(sa / ST), cb = Math.floor(sb / ST), W = [];
    K.blaetter.forEach((b, k) => {
      if (!b.da || Math.abs((b.sx + 0.5) * N - sa) > N * 1.5 || Math.abs((b.sy + 0.5) * N - sb) > N * 1.5 || performance.now() - t0 > ms) return;
      const alt = boeden.get(k); if (alt && !alt.fehlt.some(q => K.blaetter.get(q)?.da)) return;
      if (alt) weg(alt); boeden.set(k, bodenBlatt(b.sx, b.sy)); /* Ufer am Blattrand: neu, sobald das Nachbarblatt da ist */
    });
    if (!boeden.has(-1)) boeden.set(-1, rundherum());
    boeden.forEach((s, k) => { if (k >= 0 && !K.blaetter.has(k)) { weg(s); boeden.delete(k); } });
    for (let a = -WEIT; a <= WEIT; a++) for (let b = -WEIT; b <= WEIT; b++) { const d = Math.hypot(a, b); if (d <= WEIT + 0.4 && ca + a >= 0 && cb + b >= 0) W.push([d - 0.3 * ((a * p.tx + b * p.ty) / (d || 1)), ca + a, cb + b]); }
    W.sort((x, y) => x[0] - y[0]); let offen = 0;
    for (const [, a, b] of W) { const k = a * 10000 + b; if (stuecke.has(k)) continue; if (performance.now() - t0 > ms || !bereit(a, b)) { offen++; continue; } stuecke.set(k, baue(a, b)); }
    stuecke.forEach((s, k) => { const d = Math.hypot(s.a - ca, s.b - cb); if (d > WEIT + 1.6) { weg(s); stuecke.delete(k); } else if (s.fein) s.fein.visible = d < FEIN; });
    return offen;
  }
  const da = (a, b) => { const q = K.blaetter.get(a * 1000 + b); return !K.gueltig(a, b) || (q && q.da); };
  /* Brücken schauen bis 6 Kacheln über den Rand */
  const bereit = (a, b) => { const N = KERN.BLATT, f = v => Math.floor(v / N); for (const x of [a * ST - 7, (a + 1) * ST + 7]) for (const y of [b * ST - 7, (b + 1) * ST + 7]) if (!da(f(x), f(y))) return false; return K.gueltig(f(a * ST), f(b * ST)); };

  /* ---------- See, Bergkranz am Horizont ---------- */
  let see = null; const ring = new T.Group();
  AV.gelaende = () => { const G = new Guss(), n = 96, rei = [[560, () => -1.2], [640, i => 4 + 8 * AV.rausch(i * 0.6, 3)], [820, i => 26 + 60 * AV.rausch(i * 0.35, 7)], [1080, i => 60 + 190 * AV.rausch(i * 0.27, 11) ** 1.5], [1300, () => 20]], P = rei.map(([r, h]) => Array.from({ length: n }, (_, i) => { const w = (i / n) * 2 * Math.PI, u = Math.min(i, n - i); return [Math.cos(w) * r, h(u + (i < n / 2 ? 0 : 0.001)), Math.sin(w) * r]; }));
    for (let j = 1; j < rei.length; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, h = Math.max(P[j][i][1], P[j][k][1]); G.eck([P[j - 1][i], P[j - 1][k], P[j][k], P[j][i]], h > 150 ? "#f7f9fb" : h > 95 ? "#cfd2d4" : h > 30 ? "#b4d3ae" : "#c3e2b2", 120, true); }
    const m = G.fertig(AV.M.misch, 0); m.frustumCulled = false; ring.add(m); return ring; };
  AV.hoehe = () => -1;
  const wasser = AV.wasser; AV.wasser = () => { const s = wasser(); see = s.m; s.schaum.visible = false; return s; };
  A = macheAnsicht(T, AV, kasten, () => O, { sichtbar: () => sicht !== "oben", tipp: (x, y) => sicht === "drei" && K.tippe(x, y), test: K.test });
  A.S.add(welt); A.uebersicht(); /* ab hier bestimmt die Seite den Abstand */ A.Z.d = 95; A.Z.h = 0.7; A.K.d = 110;
  return {
    A, AV, M, stuecke, boeden, FZ, get offen() { return offen; }, get weit() { return WEIT; }, stelleWeit(w, fein = 2.3) { WEIT = w; FEIN = fein; }, schaerfe() {}, fuelle: ms => fuelle(FZ[wer].v, K.lage(FZ[wer].v), ms), hoehe: v => fahrhoehe(v, v.i, 0.5), seite, hoeheBei: hoehe,
    setze(s, i) { if (i !== wer) wegKey = ""; wer = i; sicht = s; if (s === "oben") return; const d = A.Z.d, h = A.Z.h, a = A.Z.a; A.setze(s, i); Object.assign(A.Z, { d, h, a }); if (s === "drei") A.K.d = Math.max(A.K.d, d * 0.8); A.weiter(); },
    zoom(k) { A.Z.d = Math.max(9, Math.min(140, A.Z.d * k)); },
    mitte() { sicht === "cockpit" ? A.gradaus() : Object.assign(A.Z, { a: 0.12, d: 95, h: 0.7 }); }
  };
}
