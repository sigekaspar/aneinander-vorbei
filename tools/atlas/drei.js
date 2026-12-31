/* 3D und Cockpit für den Atlas: Boden pro Blatt, alles andere in Stücken von 8 × 8 Kacheln rund um das Fahrzeug.
   Gebaut wird aus denselben Blättern wie die Draufsicht (kern.js), beim Fahren kommen Stücke dazu und fallen hinten weg.
   Zeichenwelt, Kamera, Fahrzeuge und Cockpits sind die des Spiels (src/welt3d). 1 Einheit = 8,5 cm, x nach Osten, z nach Süden.
   K = Zugriff auf die Karte (siehe seite.js): R, kachel, boden, blatt, lage, fahrzeuge … */
import { neueWelt, THREE as T } from "../../src/welt3d/lade.js";
import CODE from "virtual:welt3d-teile";
import { macheAnsicht } from "../../src/welt3d/ansicht.js";

const F = 0.085,
  ST = 8, /* Kacheln pro Stück */
  SEE = -0.75,
  HOCH = 4.8, /* Brücke über einer Strasse oder einem Gleis */
  RAMPE = { s: 3, g: 6 }, /* so viele Kacheln lang steigt es davor an */
  INNEN = 178; /* Kennzahl im Shader: Farbe genau so lassen */

/* Farben wie in der Draufsicht, etwas kräftiger, damit sich helle Flächen im Licht unterscheiden */
const LADEN = ["#6f9a7c", "#7f93b8", "#b9776a", "#8f7a5e"], GELB = "#ffd23a";
const BODEN = ["#cfe9b8", "", "#b5dba6", "#bfe3a2", "#e6dfd2"],
  STRASSE = ["#c3c8d2", "#cdd0d5", "#cdd0d5", "#d3d5d8", "#d3d5d8", "#dcd8cf", "#ead7ab"], TROTTOIR = "#f3efe6",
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
  const AV = neueWelt(modus, Math.max(2, kasten.clientWidth), Math.max(2, kasten.clientHeight));
  /* Der Führerstand der Lok ruft noch zwei Funktionen für Hände und Arme auf, die es im Spiel seit dem 30.12.2026 nicht mehr gibt. Ohne sie bliebe er leer */
  if (!globalThis.griffHand) { globalThis.griffHand = () => [0, 0, 0]; globalThis.arm = () => {}; }
  /* lade.js bringt die besonderen Schiffe und Flugzeuge nicht mit: gleiche Hülle, dieselbe Datei des Spiels */
  AV.SCHAU = AV.SCHAU || { wasser: [0, []], luft: [0, []] }; new Function("THREE", "AV", "AVADR", "window", CODE.weltfahrzeuge)(T, AV, {}, { AV });
  const mat = AV.M.misch, BAUM = baumformen(), schoen = modus === "schoen",
    welt = new T.Group(), oben = new T.Group(), unten = new T.Group(), boeden = new Map(), stuecke = new Map(), M = { stuecke: 0, zeit: 0, max: 0 };
  welt.add(oben, unten);
  let WEIT = schoen ? 4 : 3, /* so viele Stücke rundum */
    FEIN = 2.3, /* so weit sieht man Fenster und Striche */
    offen = 1;
  let raster = null, ox = 0, oz = 0, wer = 0, sicht = "drei";
  const R = () => K.R, arme = (t, e, g) => t && t[g + e], hash = K.hash;

  /* ---------- Höhe einer Strasse oder eines Gleises: Brücken über etwas hinweg steigen vorher an und fallen nachher ab ---------- */
  let hoehen = new Map();
  /* Kreuzt hier eine Strasse oder ein Weg einen Wasserweg? Dann ist es eine Brücke, unter der Schiffe durchfahren. */
  let querStand = null, QUER = new Map();
  function ueberSchiff(k, t, e) {
    const F = K.WELT.flaechen(); if (querStand !== F) { querStand = F; QUER = new Map(); K.WELT.SEG.forEach(s => { if (s.netz !== "wasser") return; const w = KERN.weg(R(), R().f || K.f(), s.e); w.K.forEach((q, i) => { const L = [i > 0 ? R().richtung(q, w.K[i - 1]) : -1, i + 1 < w.K.length ? R().richtung(q, w.K[i + 1]) : -1]; QUER.has(q) ? QUER.get(q).push(...L) : QUER.set(q, L); }); }); }
    const W = QUER.get(k); if (!W) return false; const D = []; ["s", "g"].forEach(g => t[g + e] && t[g + e].forEach((w, d) => w && D.push(d))); return D.length > 1 && !D.some(d => W.includes(d));
  }
  function hoehe(k, e, g) {
    const s = k * 6 + (e + 1) * 2 + (g === "g" ? 1 : 0); let h = hoehen.get(s); if (h !== undefined) return h;
    h = 0; let sicher = true; const N = RAMPE[g], hol = q => { const t = K.kachel(q); if (t === undefined) sicher = false; return t; }; let L = [[k, e]]; const da = new Set([s]);
    for (let n = 0; n < N && !h && L.length; n++) {
      const W = [];
      for (const [q, f] of L) {
        const t = hol(q); if (!t) continue;
        if ((f === 1 && (t.s0 || t.g0)) || (f >= 0 && ueberSchiff(q, t, f))) { h = HOCH * (1 - n / N); break; }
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

  /* Schiffe schwimmen, Flugzeuge fliegen (Höhe verkleinert), Züge stehen auf dem Gleis */
  const LUFT = 0.3, hoeheVon = (v, i, u) => (v.w === "wasser" ? SEE + 0.02 : v.w === "flug" ? (v.hoch || 0) * LUFT : v.zug ? bahnhoehe(v, i, u) + 0.11 : fahrhoehe(v, i, u));
  /* ---------- Bänder: Streifen entlang von Punkten [x, z, y, nx, nz] ---------- */
  const band = (G, P, a, b, dy, farbe, tusche) => { for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i]; G.eck([[p[0] + p[3] * a, p[2] + dy, p[1] + p[4] * a], [p[0] + p[3] * b, p[2] + dy, p[1] + p[4] * b], [q[0] + q[3] * b, q[2] + dy, q[1] + q[4] * b], [q[0] + q[3] * a, q[2] + dy, q[1] + q[4] * a]], farbe, tusche, true); } };
  const mauer = (G, P, a, von, bis, farbe, tusche) => { for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i], u = p[2] + von, v = q[2] + von, x = bis === null ? Math.min(-0.05, u) : p[2] + bis, y = bis === null ? Math.min(-0.05, v) : q[2] + bis; G.eck([[p[0] + p[3] * a, x, p[1] + p[4] * a], [q[0] + q[3] * a, y, q[1] + q[4] * a], [q[0] + q[3] * a, v, q[1] + q[4] * a], [p[0] + p[3] * a, u, p[1] + p[4] * a]], farbe, tusche); } };
  const linie = (g, n, ha, hm, hb, X, Z, flach) => Array.from({ length: n + 1 }, (_, j) => { const t = j / n, p = g(t), l = Math.hypot(p[2], p[3]) || 1; return [(X + p[0]) * F, (Z + p[1]) * F, t < 0.5 ? ha + (hm - ha) * steil(t, flach) : hb + (hm - hb) * steil(1 - t, flach), -p[3] / l, p[2] / l]; });

  /* ---------- Strassen einer Kachel ---------- */
  function strasse(G, H, t, e, X, Z) {
    const A = t["s" + e], trott = e === 0 && K.inStadt(t), tief = e === 1 && (t.s0 || t.g0), wasser = K.boden(t.k) === 1, hm = hoehe(t.k, e, "s"), teile = [], kr = kreuzt(t, e);
    K.striche(t, A, teile, t["q" + e]);
    { const B = e === 0 && K.V.anlage.get(t.k); if (B && B.bucht) { /* Ausweichstelle: Fläche neben der Fahrbahn */ const [a, b] = A.map((w, d) => (w ? d : -1)).filter(d => d >= 0), u = R().ri[b], s = B.bucht, q = [-u[1] * s, u[0] * s], br = KERN.BREITE[(A[a] & 15) - 1] / 2, P = [[-50, br - 2], [-30, br + 30], [30, br + 30], [50, br - 2]].map(([l, h]) => [(X + u[0] * l + q[0] * h) * F, hm + 0.12, (Z + u[1] * l + q[1] * h) * F]); G.eck(s > 0 ? P.reverse() : P, STRASSE[1], 200, true); } }
    if (e === 0 && K.imKreisel(t.k)) { /* Ring mit Insel */
      const x = X * F, z = Z * F, kreis = (rr, y, f) => G.eck(Array.from({ length: 28 }, (_, i) => [x + rr * F * Math.cos((i * Math.PI) / 14), hm + y, z + rr * F * Math.sin((i * Math.PI) / 14)]), f, 190, true); if (trott) kreis(75, 0.032, TROTTOIR); kreis(64, 0.16, STRASSE[1]); kreis(24, 0.2, "#d9d2c3"); kreis(16, 0.3, BODEN[3]); G.form(BAUM.laub[0], x, hm + 0.2, z, 0.9, 1); }
    else if (e === 0 && A.filter(Boolean).length === 1 && teile[0] && teile[0].k < 6) { /* Wendeplatz am Ende der Strasse */
      const x = X * F, z = Z * F, g = R().wabe ? 45 : 55, kreis = (rr, y, f) => G.eck(Array.from({ length: 24 }, (_, i) => [x + rr * F * Math.cos((i * Math.PI) / 12), hm + y, z + rr * F * Math.sin((i * Math.PI) / 12)]), f, 190, true); kreis(g, 0.155, STRASSE[teile[0].k]); kreis(R().wabe ? 12 : 20, 0.19, BODEN[3]); }
    teile.forEach(q => {
      const br = (K.breite(q) / 2) * F, geradeaus = q.b >= 0 && q.kv.gerade;
      const ha = seite(t.k, e, "s", q.a), P = q.b >= 0 ? linie(q.kv.g, geradeaus && !kr ? 2 : 8, ha, hm, seite(t.k, e, "s", q.b), X, Z, kr) : linie(q.kv.g, 6, 0, 0, 0, X, Z).map((p, j) => { p[2] = ha + (hm - ha) * steil(j / 12, kr); return p; }), aussen = q.b < 0 && kr ? P.slice(0, 4) : P;
      const saum = trott && q.k > 0 && q.k < 5 ? 30 * F : q.k > 0 && q.k < 4 ? 0.85 : 0, SAUM = trott ? TROTTOIR : "#efe4cc", dy = 0.05 + (q.k > 4 ? 0 : 0.016 * (6 - q.k)) - (q.ecke ? 0.006 : 0), hoch = Math.max(ha, hm, P[P.length - 1][2]) > 0.05 || tief || (e === 1 && wasser);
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
      if (!w || (w & 15) > 6) return; const u = K.kachel(R().nb(t.k, d)), o = (d + R().n / 2) % R().n; if (!u || (u["s-1"] && u["s-1"][o]) || (t.g0 && t.g0[d])) return;
      const [a, b] = R().ri[d], br = (KERN.BREITE[(w & 15) - 1] / 2) * F + 0.9, x = (X + 74 * a) * F, z = (Z + 74 * b) * F, e = (s, y, v = 0) => [x - b * s + a * v, y, z + a * s + b * v];
      G.eck([e(-br, 0, 0.05), e(br, 0, 0.05), e(br, 3.7, 0.05), e(-br, 3.7, 0.05)], "#5b5852", 200); [-1, 1].forEach(s => G.eck([e(s * br, 0, 0.1), e(s * (br + 1), 0, 0.1), e(s * (br + 1), 4.9, 0.1), e(s * br, 4.9, 0.1)], STEIN, 220)); G.eck([e(-br, 3.7, 0.1), e(br, 3.7, 0.1), e(br, 4.9, 0.1), e(-br, 4.9, 0.1)], STEIN, 220);
      /* Hügel hinter dem Portal */
      const h = br + 1, T1 = [e(-h, 4.9, 0.1), e(h, 4.9, 0.1)], tief = t.g0 || t.s0 ? -2.4 : -8, T2 = [e(h - 0.6, 0, tief), e(-h + 0.6, 0, tief)]; /* über dem Tunnel fährt etwas: nur eine kurze Böschung */ G.eck([T1[0], T1[1], T2[0], T2[1]], BODEN[2], 200, true); G.eck([e(-h, 0, 0.1), T1[0], T2[1]], BODEN[2], 200); G.eck([e(h, 0, 0.1), T1[1], T2[0]], BODEN[2], 200);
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
    const l = h.a * F, t = h.b * F, fl = l * t, st = fl > 170 ? 3 : fl > 55 ? 2 : 1, ho = 0.3 + 2.7 * st, quer = t > l, g = quer ? l / 2 : t / 2, fi = ho + Math.min(3.6, g * 0.85), c = h.c, laden = hash(h.y, h.x + 5) < 0.6 ? LADEN[Math.floor(hash(h.x + 7, h.y) * 4)] : null, balkon = hash(h.x + 2, h.y) < 0.45 ? (quer ? 0 : 0) : -1, X = [x - l / 2, x + l / 2], Z = [z - t / 2, z + t / 2], ue = 0.35;
    [[X[0], Z[1], X[1], Z[1], 0, 1], [X[1], Z[1], X[1], Z[0], 1, 0], [X[1], Z[0], X[0], Z[0], 0, -1], [X[0], Z[0], X[0], Z[1], -1, 0]].forEach(([p, q, r, w, u, v], nr) => {
      const giebel = quer ? v !== 0 : u !== 0, M = [(p + r) / 2, fi, (q + w) / 2], L = Math.hypot(r - p, w - q), n = Math.max(1, Math.round(L / 2.7)), P = (m, y, o = 0.03) => [p + ((r - p) * m) / L + u * o, y, q + ((w - q) * m) / L + v * o];
      G.eck(giebel ? [[p, 0, q], [r, 0, w], [r, ho, w], M, [p, ho, q]] : [[p, 0, q], [r, 0, w], [r, ho, w], [p, ho, q]], WAND[c], 230);
      for (let s = 0; s < st; s++) for (let i = 0; i < n; i++) { const m = ((i + 0.5) * L) / n, y = 1.05 + s * 2.7; if (!s && !nr && i === n >> 1) { H.eck([P(m - 0.5, 0.05), P(m + 0.5, 0.05), P(m + 0.5, 2.2), P(m - 0.5, 2.2)], "#a8754f", 220); continue; } if (L < 1.8) continue; H.eck([P(m - 0.55, y), P(m + 0.55, y), P(m + 0.55, y + 1.25), P(m - 0.55, y + 1.25)], "#a9c9e0", 220);
        /* Fensterläden, im obersten Stock manchmal ein Balkon */
        if (laden && L / n > 2) [-0.79, 0.79].forEach(e => H.eck([P(m + e - 0.2, y - 0.04, 0.05), P(m + e + 0.2, y - 0.04, 0.05), P(m + e + 0.2, y + 1.29, 0.05), P(m + e - 0.2, y + 1.29, 0.05)], laden, 200)); }
      if (balkon === nr && st > 1 && L > 5) { const y = 0.35 + 2.7 * (st - 1), a = L * 0.22, b = L * 0.78, T2 = 1.25; H.eck([P(a, y, 0), P(b, y, 0), P(b, y, T2), P(a, y, T2)], "#d9d2c6", 200, true); H.eck([P(a, y - 0.16, T2), P(b, y - 0.16, T2), P(b, y + 0.95, T2), P(a, y + 0.95, T2)], "#c79a6b", 220); [a, b].forEach(e => { H.eck([P(e, y - 0.16, 0), P(e, y - 0.16, T2), P(e, y + 0.95, T2), P(e, y + 0.95, 0)], "#c79a6b", 220); H.eck([P(e, y + 0.95, 0), P(e, y + 0.95, T2), P(e, y - 0.16, T2), P(e, y - 0.16, 0)], "#b98a5b", 220); }); }
    });
    if (fl > 40 && fl < 400) { const e = hash(h.x, h.y + 3) < 0.5 ? -1 : 1, kx = quer ? x + 0.7 * e : x + l * 0.24 * e, kz = quer ? z + t * 0.24 * e : z + 0.7 * e; G.kiste(kx, fi - 1, kz, 0.62, 2, 0.62, "#d8c3b0", 220); G.kiste(kx, fi + 1, kz, 0.78, 0.14, 0.78, "#8d8681", 200); }
    const d = (fi - ho) / g, uy = ho - ue * d; /* Dach mit Überstand */
    [1, -1].forEach(s => G.eck(quer ? [[x, fi + 0.12, Z[0] - ue], [x, fi + 0.12, Z[1] + ue], [x + s * (g + ue), uy + 0.12, Z[1] + ue], [x + s * (g + ue), uy + 0.12, Z[0] - ue]] : [[X[0] - ue, fi + 0.12, z], [X[1] + ue, fi + 0.12, z], [X[1] + ue, uy + 0.12, z + s * (g + ue)], [X[0] - ue, uy + 0.12, z + s * (g + ue)]], DACH[c], 235, true));
  }

  /* ---------- Dinge an der Strasse: Fussgängerstreifen, Haltestelle, Laterne, Ampel, Tafeln, Schranke, Bank, Brunnen, einzelne Bäume ---------- */
  /* Punkt (Karte) → Stück; a, b = zwei Richtungen in der Ebene */
  const eben = (x, z, a, b) => (u, v, y) => [x + a[0] * u + b[0] * v, y, z + a[1] * u + b[1] * v];
  const beidseitig = (G, P, f, t) => { G.eck(P, f, t); G.eck([...P].reverse(), f, t); };
  function dinge(G, H, k, t, X0, Z0, st) {
    const F0 = K.V.anlage.get(k), y = t && t.s0 ? hoehe(k, 0, "s") : 0, m = R().mitte(k);
    if (F0 && F0.streifen) {
      const x = (F0.x - X0) * F, z = (F0.y - Z0) * F, q = [F0.qx, F0.qy], l = [-q[1], q[0]], P = eben(x, z, q, l), h = F0.halb * F, n = Math.max(3, Math.round((2 * h) / 0.75));
      for (let i = 0; i < n; i++) { const a = -h + 0.15 + (i * (2 * h - 0.3)) / n, b = a + (2 * h - 0.3) / n - 0.3; G.eck([P(a, -1.3, y + 0.165), P(b, -1.3, y + 0.165), P(b, 1.3, y + 0.165), P(a, 1.3, y + 0.165)], GELB, 90, true); }
      [-1, 1].forEach(e => { const w = P(e * (h + 0.7), -1.7 * e, 0); H.kiste(w[0], y, w[2], 0.08, 2.9, 0.08, "#8d949a", 150); const D = (u, v) => P(e * (h + 0.7) + u, -1.7 * e - 0.06 * e, y + v); beidseitig(H, [D(-0.36, 2.2), D(0.36, 2.2), D(0.36, 2.92), D(-0.36, 2.92)], "#2f62b8", 200); beidseitig(H, [D(-0.22, 2.3), D(0.22, 2.3), D(0, 2.8)].map(p => [p[0] - l[0] * 0.02 * e, p[1], p[2] - l[1] * 0.02 * e]), "#ffffff", 60); beidseitig(H, [D(-0.22, 2.3), D(0.22, 2.3), D(0, 2.8)].map(p => [p[0] + l[0] * 0.02 * e, p[1], p[2] + l[1] * 0.02 * e]), "#ffffff", 60); });
    }
    if (F0 && F0.halt) F0.halt.forEach(o => {
      const x = (o.x - X0) * F, z = (o.y - Z0) * F, q = [o.qx, o.qy], l = [-q[1], q[0]], P = eben(x, z, q, l);
      G.eck([P(-0.9, -5, y + 0.12), P(1.6, -5, y + 0.12), P(1.6, 5, y + 0.12), P(-0.9, 5, y + 0.12)], "#ded9cf", 200, true);
      const w = P(-0.3, 3.6, 0); H.kiste(w[0], y, w[2], 0.1, 3, 0.1, "#5b646b", 150); const D = (u, v) => P(-0.3 + u, 3.6, y + v); beidseitig(H, Array.from({ length: 12 }, (_, i) => D(0.42 * Math.cos((i * Math.PI) / 6), 2.9 + 0.42 * Math.sin((i * Math.PI) / 6))), GELB, 200); beidseitig(H, [D(-0.3, 1.5), D(0.3, 1.5), D(0.3, 2.2), D(-0.3, 2.2)], "#ffffff", 200);
      if (o.dach) { [[1.4, -2.6], [1.4, 1.2], [0.1, -2.6], [0.1, 1.2]].forEach(([u, v]) => { const c = P(u, v, 0); H.kiste(c[0], y, c[2], 0.1, 2.45, 0.1, "#5b646b", 150); }); const E = [[-0.2, -2.9], [1.7, -2.9], [1.7, 1.5], [-0.2, 1.5]]; G.eck(E.map(([u, v]) => P(u, v, y + 2.6)), "#7f93a8", 220, true); E.forEach(([u, v], i) => { const [c, d] = E[(i + 1) % 4]; beidseitig(G, [P(u, v, y + 2.44), P(c, d, y + 2.44), P(c, d, y + 2.6), P(u, v, y + 2.6)], "#5f7388", 200); }); beidseitig(H, [P(1.4, -2.6, y + 0.4), P(1.4, 1.2, y + 0.4), P(1.4, 1.2, y + 2.2), P(1.4, -2.6, y + 2.2)], "#cfe3ee", 160); H.eck([P(0.8, -2, y + 0.5), P(1.25, -2, y + 0.5), P(1.25, 0.6, y + 0.5), P(0.8, 0.6, y + 0.5)], "#b5533a", 220, true); H.eck([P(0.8, -2, y + 0.4), P(0.8, 0.6, y + 0.4), P(0.8, 0.6, y + 0.5), P(0.8, -2, y + 0.5)], "#9b4630", 220); }
    });
    if (F0 && F0.lampen) F0.lampen.forEach(o => { const x = (o[0] - X0) * F, z = (o[1] - Z0) * F, a = [o[2], o[3]], P = eben(x, z, a, [-a[1], a[0]]); H.kiste(x, y, z, 0.13, 5.6, 0.13, "#5b646b", 150); const A = [P(0, -0.05, y + 5.6), P(1.5, -0.05, y + 5.8), P(1.5, 0.05, y + 5.8), P(0, 0.05, y + 5.6)]; beidseitig(H, A, "#5b646b", 150); const c = P(1.6, 0, 0); H.kiste(c[0], y + 5.66, c[2], 0.5, 0.14, 0.5, "#4a5258", 160); H.eck([[c[0] - 0.2, y + 5.65, c[2] - 0.2], [c[0] + 0.2, y + 5.65, c[2] - 0.2], [c[0] + 0.2, y + 5.65, c[2] + 0.2], [c[0] - 0.2, y + 5.65, c[2] + 0.2]], "#fff3b8", 60, false, true); });
    if (t && t.s0) t.s0.forEach((w, d) => {
      if (!w || (w & 15) > 6) return; const tafel = K.tafeln.get(k * 6 + d), amp = F0 && F0.ampel, bahn = t.g0 && !(K.kachel(R().nb(k, d)) || {}).g0; if (!tafel && !amp && !bahn) return;
      const [px, py, q] = K.ampelOrt(k, 0, d), x = (px - X0) * F, z = (py - Z0) * F, l = [-q[1], q[0]], P = eben(x, z, l, q), b = (KERN.BREITE[(w & 15) - 1] / 2) * F, ran = 9 * F; /* u = quer über die Strasse, v = zum Auto hin */
      if (tafel && !amp) {
        H.kiste(x, y, z, 0.08, 2.9, 0.08, "#8d949a", 150); const D = (u, v, e) => P(u, 0.07 + e, y + v);
        if (tafel === "stopp") { const o = g => Array.from({ length: 8 }, (_, i) => [g * Math.cos((i + 0.5) * 0.7854), 2.55 + g * Math.sin((i + 0.5) * 0.7854)]); beidseitig(H, o(0.45).map(([u, v]) => D(u, v, 0)), "#d8241c", 200); beidseitig(H, [D(-0.28, 2.47, 0.02), D(0.28, 2.47, 0.02), D(0.28, 2.63, 0.02), D(-0.28, 2.63, 0.02)], "#ffffff", 60); G.eck([P(ran + 0.1, -0.1, y + 0.165), P(ran + b, -0.1, y + 0.165), P(ran + b, 0.35, y + 0.165), P(ran + 0.1, 0.35, y + 0.165)], WEISS, 90, true); }
        else { beidseitig(H, [D(-0.52, 2.9, 0), D(0.52, 2.9, 0), D(0, 2.0, 0)], "#d8241c", 200); beidseitig(H, [D(-0.32, 2.79, 0.02), D(0.32, 2.79, 0.02), D(0, 2.24, 0.02)], "#ffffff", 60); const n = Math.max(3, Math.round(b / 0.6)); for (let i = 0; i < n; i++) { const u = ran + 0.1 + (i * (b - 0.1)) / n, e = (b - 0.1) / n; G.eck([P(u, -0.2, y + 0.165), P(u + e * 0.8, -0.2, y + 0.165), P(u + e * 0.4, 0.5, y + 0.165)], WEISS, 90, true); } }
      }
      if (amp) { H.kiste(x, y, z, 0.12, 2.5, 0.12, "#5b646b", 150); H.kiste(x, y + 2.4, z, 0.36, 1.15, 0.36, "#2b2e33", 200); G.eck([P(ran + 0.1, -0.1, y + 0.165), P(ran + b, -0.1, y + 0.165), P(ran + b, 0.3, y + 0.165), P(ran + 0.1, 0.3, y + 0.165)], WEISS, 90, true); st.ampeln.push({ k, d, x: px, y: py, h: y, q }); }
      if (bahn) { H.kiste(x, y, z, 0.42, 1.25, 0.42, "#e9e6de", 200); H.kiste(x, y + 1.25, z, 0.08, 1.6, 0.08, "#8d949a", 150); [[-1, 1], [1, -1]].forEach(([e, f]) => { const c = [[-0.6, 2.3 + 0.28 * e], [-0.6, 2.46 + 0.28 * e], [0.6, 2.46 + 0.28 * f], [0.6, 2.3 + 0.28 * f]].map(([u, v]) => P(u, 0.08, y + v)); beidseitig(H, c, "#ffffff", 220); }); st.schranken.push({ k, x: px, y: py, h: y, l, lang: 2 * b + ran }); }
    });
    const L = K.lose.get(k); if (L && K.boden(k) !== 1 && K.boden(k) !== 4 && !t && !amWasserweg(k)) L.forEach(([a, u, v]) => {
      const x = (u - X0) * F, z = (v - Z0) * F, w = hash(u, v) * 6.28;
      if (a === "baum") return; /* Bäume: K.pflanzen */
      if (a === "bank") { const q = [Math.cos(w), Math.sin(w)], P = eben(x, z, q, [-q[1], q[0]]), B = (u0, u1, v0, v1, y0) => H.eck([P(u0, v0, y0), P(u1, v0, y0), P(u1, v1, y0), P(u0, v1, y0)], "#b5533a", 230, true); B(-0.9, 0.9, 0, 0.2, 0.47); B(-0.9, 0.9, 0.24, 0.45, 0.47); beidseitig(H, [P(-0.9, -0.04, 0.58), P(0.9, -0.04, 0.58), P(0.9, -0.14, 0.95), P(-0.9, -0.14, 0.95)], "#b5533a", 230); [-0.7, 0.7].forEach(e => { const c = P(e, 0.2, 0); H.kiste(c[0], 0, c[2], 0.07, 0.46, 0.07, "#2d3338", 160); }); }
      else { const N = 12, o = (g, y) => Array.from({ length: N }, (_, i) => [x + g * Math.cos((i * 2 * Math.PI) / N), y, z + g * Math.sin((i * 2 * Math.PI) / N)]); const A = o(1.25, 0), B = o(1.25, 0.6); for (let i = 0; i < N; i++) { const j = (i + 1) % N; beidseitig(H, [A[i], A[j], B[j], B[i]], "#cfc8ba", 220); } H.eck(B, "#cfc8ba", 220, true); H.eck(o(1.02, 0.62), "#8fd0ff", 120, true); H.kiste(x, 0.6, z, 0.34, 1.1, 0.34, "#cfc8ba", 220); }
    });
  }

  /* ---------- Feste Dinge der anderen Welten: Piste, Rollweg, Landeplatz, Steg, Perron, Schleuse, Signale, Tower ---------- */
  function weltdinge(G, H, X0, Z0, x1, z1, x2, z2, st) {
    const W = K.WELT, drin = (x, y) => x >= x1 && x < x2 && y >= z1 && y < z2, reihe = P => P.map(p => [(p[0] - X0) * F, (p[1] - Z0) * F, 0, -p[3], p[2]]);
    W.flaechen().forEach(q => {
      if (q.netz !== "flug" || q.box[2] < x1 || q.box[0] > x2 || q.box[3] < z1 || q.box[1] > z2) return; const L = reihe(q.P), b = (q.b / 2) * F, dy = q.art === "piste" ? 0.07 : 0.05;
      for (let i = 1; i < q.P.length; i++) { if (!drin(q.P[i][0], q.P[i][1])) continue; const S = [L[i - 1], L[i]]; band(G, S, -b - 0.5, b + 0.5, dy - 0.03, SAUM, 170); band(G, S, -b, b, dy, q.art === "piste" ? "#b9bdc6" : "#cdd0d6", 200); if (q.art !== "piste") band(H, S, -0.12, 0.12, dy + 0.03, "#e0b400", 60); else if (i % 4 < 2) band(H, S, -0.25, 0.25, dy + 0.03, WEISS, 60); if (q.art === "piste" && i % 3 === 0) [-b - 0.8, b + 0.8].forEach(s => H.kiste(L[i][0] + L[i][3] * s, 0, L[i][1] + L[i][4] * s, 0.25, 0.4, 0.25, "#fff2c0", 160)); if (q.art === "piste" && (i === 2 || i === q.P.length - 3)) for (let n = -4; n < 4; n++) band(H, S, n * 1.9 + 0.35, n * 1.9 + 1.5, dy + 0.035, WEISS, 60); }
    });
    W.PLATZ.forEach(o => { const x = o.x * f1(), y = o.y * f1(); if (!drin(x, y)) return; const u = (x - X0) * F, v = (y - Z0) * F, kreis = (r, h, c) => G.eck(Array.from({ length: 24 }, (_, i) => [u + r * Math.cos((i * Math.PI) / 12), h, v + r * Math.sin((i * Math.PI) / 12)]), c, 190, true);
      if (o.art === "heli") { kreis(7, 0.09, "#d8241c"); kreis(6.4, 0.11, "#cfd3d9"); [[-1.9, 0, 0.8, 6], [1.9, 0, 0.8, 6], [0, 0, 3.6, 0.8]].forEach(([a, b, l, t]) => H.eck([[u + a - l / 2, 0.14, v + b - t / 2], [u + a + l / 2, 0.14, v + b - t / 2], [u + a + l / 2, 0.14, v + b + t / 2], [u + a - l / 2, 0.14, v + b + t / 2]], WEISS, 60, true)); } });
    { const p = W.STAND[5].e.p, x = p[0] * f1() + 260, y = p[1] * f1() - 200; if (drin(x, y)) { const u = (x - X0) * F, v = (y - Z0) * F; G.kiste(u, 0, v, 4.2, 15, 4.2, "#e9e6de", 220); G.kiste(u, 15, v, 7.4, 0.5, 7.4, "#8d98a5", 220); G.kiste(u, 15.5, v, 6.4, 2.6, 6.4, "#8fb7d6", 220); G.kiste(u, 18.1, v, 7.2, 0.6, 7.2, "#e0705f", 220); G.kiste(u, 18.7, v, 0.2, 4, 0.2, "#5b646b", 150); G.kiste(u + 11, 0, v + 2, 15, 6, 9, "#f6efe4", 220); G.kiste(u + 11, 6, v + 2, 16, 0.5, 10, "#aeb4c0", 220); } }
    const ort = o => { const q = W.ortVon(o); return drin(q.x, q.y) ? { ...q, P: eben((q.x - X0) * F, (q.y - Z0) * F, [q.tx, q.ty], [-q.ty, q.tx]) } : null; }, block = (P, u0, u1, v0, v1, y0, y1, c) => { const A = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; G.eck(A.map(([a, b]) => P(a, b, y1)), c, 220, true); A.forEach(([a, b], i) => { const [d, e] = A[(i + 1) % 4]; beidseitig(G, [P(a, b, y0), P(d, e, y0), P(d, e, y1), P(a, b, y1)], c, 220); }); };
    W.haefen.forEach(o => { const q = ort(o); if (!q) return; const v = 95 * F; block(q.P, -9.5, 9.5, v - 1.1, v + 1.1, 0.1, 0.35, "#c9a26a"); [-8, -2.7, 2.7, 8].forEach(u => { [v - 0.9, v + 0.9].forEach(w => { const c = q.P(u, w, 0); H.kiste(c[0], SEE - 0.4, c[2], 0.35, 2, 0.35, "#7a5c3c", 200); }); }); const c = q.P(-6, v + 0.6, 0); H.kiste(c[0], 0.35, c[2], 0.12, 2.6, 0.12, "#5b646b", 150); beidseitig(H, [q.P(-6.9, v + 0.6, 2.2), q.P(-5.1, v + 0.6, 2.2), q.P(-5.1, v + 0.6, 2.95), q.P(-6.9, v + 0.6, 2.95)], "#2f62b8", 200); });
    W.halte.forEach(o => { const q = ort(o); if (!q) return; const a = ((q.n * 30) / 2 + 26) * F; [-1, 1].forEach(e => { block(q.P, -q.nach * F, q.vor * F, e * a - 0.9, e * a + 0.9, 0, 0.6, "#d5cfc2"); const d0 = -Math.min(6, q.nach * F - 0.5), d1 = Math.min(6, q.vor * F - 0.5); block(q.P, d0, d1, e * a - 0.8, e * a + 0.8, 3.4, 3.6, "#7f93a8"); [d0 + 1, (d0 + d1) / 2, d1 - 1].forEach(u => { const c = q.P(u, e * a, 0); H.kiste(c[0], 0.6, c[2], 0.16, 2.8, 0.16, "#5b646b", 150); }); }); });
    W.tore.forEach(o => { const q = ort(o); if (!q) return; const v = 74 * F, l = o.i < o.S.n ? Math.max(4, Math.hypot(W.ortVon(o.S.tore[o.i + 1]).x - q.x, W.ortVon(o.S.tore[o.i + 1]).y - q.y) * F) : 3; [-1, 1].forEach(e => block(q.P, -3, 3, e * v - 1.4, e * v + 1.4, SEE - 0.3, 0.9, "#c2bbad")); if (o.i < o.S.n) { const n = W.ortVon(o.S.tore[o.i + 1]), d = [n.x - q.x, n.y - q.y], h = Math.hypot(...d), P = eben((q.x - X0) * F, (q.y - Z0) * F, [d[0] / h, d[1] / h], [-d[1] / h, d[0] / h]); [-1, 1].forEach(e => block(P, 0, l, e * v - 0.9, e * v + 0.9, SEE - 0.3, 0.7, "#cfc8ba")); } st.tore.push({ o, x: q.x, y: q.y, w: -Math.atan2(q.ty, q.tx) }); });
    W.signale.forEach(o => { const q = W.ortVon(o); if (!drin(q.x, q.y) || q.e < 0) return; const a = (q.n * 30) / 2 + 16, x = q.x + q.ty * a, y = q.y - q.tx * a, h = hoehe(q.k, q.e, "g"), u = (x - X0) * F, v = (y - Z0) * F; H.kiste(u, h, v, 0.16, 3, 0.16, "#5b646b", 150); H.kiste(u, h + 2.35, v, 0.5, 1.4, 0.5, "#2b2e33", 200); st.signale.push({ o, x, y, h: h + 0.12, w: Math.atan2(-q.tx, q.ty) + Math.PI, tx: q.tx, ty: q.ty }); });
  }
  const f1 = () => R().f || K.f();
  /* Kacheln am Wasserweg: dort stehen keine Bäume im Schiff */
  let wegStand = null, WEG = new Set();
  const amWasserweg = k => { const L = K.WELT.flaechen(); if (wegStand !== L) { wegStand = L; WEG = new Set(); L.forEach(q => q.netz === "wasser" && q.P.forEach(([x, y, tx, ty]) => [-95, -45, 0, 45, 95].forEach(s => WEG.add(R().bei(x - ty * s, y + tx * s))))); } return WEG.has(k); };

  /* ---------- Ein Stück: 8 × 8 Kacheln ---------- */
  const lege = m => { m.updateMatrix(); m.matrixWorldNeedsUpdate = true; };
  function baue(a, b) {
    const t0 = performance.now(), G = new Guss(), H = new Guss(), U = new Guss(), r = R(), c = r.mitte(r.key(a * ST, b * ST)), X0 = c[0], Z0 = c[1], st = { x: X0, z: Z0, a, b, netze: [], fern: null, ampeln: [], schranken: [], signale: [], tore: [] };
    for (let z = b * ST; z < (b + 1) * ST; z++) for (let s = a * ST; s < (a + 1) * ST; s++) {
      const k = r.key(s, z), t = K.kachel(k), m = r.mitte(k), X = m[0] - X0, Z = m[1] - Z0, bo = K.boden(k);
      if (t) { [0, 1].forEach(e => { if (t["g" + e]) gleis(G, H, t, e, X, Z); if (t["s" + e]) strasse(G, H, t, e, X, Z); }); if (t["s-1"]) tunnel(U, G, t, X, Z); }
      dinge(G, H, k, t, X0, Z0, st);
      if (!amWasserweg(k)) { const wald = bo === 2, L = K.pflanzen(k, bo, t); L.forEach(([u, v, art, n, g], j) => { if (wald && L.length > 9 && (schoen ? j % 4 : j % 6)) return; /* im Wald nur einen Teil, sonst wird es auf dem Handy zu viel */ const S = art && wald ? BAUM.tanne : BAUM.laub; G.form(S[n % S.length], (X + u) * F, -0.05, (Z + v) * F, (wald ? 0.95 : 0.8) * g + 0.2 * hash(k, j + 40), n, 0.9 + 0.1 * hash(k, j + 80)); }); }
    }
    const x1 = X0 - 75, z1 = Z0 - 75, x2 = x1 + ST * 150, z2 = z1 + ST * r.RH; weltdinge(G, H, X0, Z0, x1, z1, x2, z2, st); K.haeuser(x1, z1, x2, z2).forEach(h => haus(G, H, h, X0, Z0));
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
  const leer = l => ({ g: new T.Group(), laenge: l, tick() {} }), SCHLUESSEL = { "Autofähre": "Autofaehre" }, SITZE = { velo: "velo", "töff": "moto", pizza: "moto", bus: "bus", gelenkbus: "bus", lastwagen: "bus", feuerwehr: "bus", kleinbus: "bus", lieferwagen: "bus", tram: "lok" };
  /* Raum eines vorhandenen Cockpits so verschieben und strecken, dass seine Front an der Front dieses Fahrzeugs liegt */
  const innen = (c, L, dx, q = 1) => { const h = new T.Group(); h.add(c.g); c.g.position.x = dx; c.g.scale.setScalar(q); if (c.spiegel && c.spiegel.gr) c.spiegel.gr.visible = false; let z = 0; return { g: h, laenge: L, augen: [c.augen[0] * q + dx, c.augen[1] * q, c.augen[2] * q], tief: c.tief, tick(w, v = 0) { const n = K.zeit(), dt = Math.min(0.2, Math.max(0, n - z)); z = n; try { c.tick && c.tick(dt, { v, dreh: 0, soll: 60, zeit: n, halt: "" }); } catch (e) { c.tick = null; } } }; };
  function wagen(v, ich) {
    const o = { farbe: v.farbe, ...(ich ? { ich: 1 } : {}) }; let f;
    if (ich) {
      const L = FZ[K.fahrzeuge.indexOf(v)].f.laenge, S = v.w === "strasse" && (SITZE[v.typ] || "auto");
      if (v.zug || S === "lok") f = innen(AV.raumLok(), L, L / 2 - 7.7);
      else if (v.w === "wasser") { if (["Paddelboot", "Segelboot"].includes(v.typ)) { const q = AV.weltfahrzeug(v.typ, v.farbe); f = { g: q.g, laenge: L, augen: v.typ === "Paddelboot" ? [0.75, 1.15, 0] : [-1.6, 2.1, 0.35], tief: 0.14, tick: q.tick }; } else { const s = AV.salonschiff({ farbe: v.farbe, ich: 1 }), c = AV.raumSchiff(), q = L / s.laenge; (Array.isArray(s.haus) ? s.haus : [s.haus]).forEach(x => x && (x.visible = false)); f = innen(c, L, 0, 1); f.g.add(s.g); f.g.children.forEach(x => x.scale.setScalar(q)); f.augen = c.augen.map(a => a * q); } }
      else if (v.w === "flug") f = innen(AV.raumFlugzeug(), L, L / 2 - 10.9);
      else if (v.w === "fuss") f = { ...leer(1), augen: [0.12, 1.5, 0], tief: 0.12 };
      else { const q = S === "velo" ? AV.velo(o) : S === "moto" ? AV.motorrad(o) : S === "bus" ? AV.bus({ ...o, oben: v.farbe, linie: "1" }) : AV.auto({ typ: "kombi", leute: 1, ...o }), k = Math.min(L, v.glieder ? 11 : L) / q.laenge; if (k > 0.97 && k < 1.03) f = q; else { const h = new T.Group(); q.g.scale.setScalar(1); h.add(q.g); q.g.position.x = (L - q.laenge) / 2; f = { ...q, g: h, laenge: L, augen: [q.augen[0] + (L - q.laenge) / 2, q.augen[1], q.augen[2]], tick: w => q.tick(w), sp: null }; } }
    } else if (v.zug) f = leer(AV.lok({ farbe: v.farbe }).laenge); else if (v.w === "fuss") f = leer(1);
    else f = v.typ === "auto" ? AV.auto({ typ: "kombi", leute: 1, ...o }) : v.typ === "bus" ? AV.bus({ ...o, oben: v.farbe, linie: "1", ziel: v.name === "Beat" ? "Thun" : "" }) : v.typ === "velo" ? AV.velo(o) : v.typ === "traktor" ? AV.traktor(o) : v.typ === "lieferwagen" ? AV.lieferwagen(o) : AV.weltfahrzeug(SCHLUESSEL[v.typ] || v.typ, v.farbe, { line: "1", to: "Thun" });
    const s = v.w === "fuss" ? 1 : ((v.zug ? v.teile[0][1] - 5 : v.L) * F) / f.laenge; f.g.scale.setScalar(s); return { f, s };
  }
  /* Die Modelle der eigenen Fahrzeuge entstehen erst, wenn man in ihre Nähe kommt */
  const FZ = K.fahrzeuge.map(v => { const g = new T.Group(); g.visible = false; O.beweg.push(g); return { v, g, f: null, s: 1, weg: 0, tempo: 0, alt: null, w: null }; });
  function modell(c) { if (c.f) return; const w = wagen(c.v); Object.assign(c, w); c.g.add(w.f.g); c.werk = c.v.w === "strasse" ? AV.fahrwerk(w.f) : { rad: 2, tick() {} }; if (c.v.glieder && w.f.glieder) c.gl = w.f.glieder.map(q => { const r = q.rotation.y; return { q, r, x: q.position.x }; }); }
  /* grauer Verkehr: von jeder Sorte wenige Formen, die Fahrzeuge sind Kopien davon */
  const GRAU = [], grauG = new T.Group(), muster = {}, TON = ["#a9adb5", "#c3c6cc", "#8e939d"]; welt.add(grauG);
  function form(typ, i) {
    const w = typ === "auto" ? i % 3 : 0, n = typ + w; if (muster[n]) return muster[n];
    const o = { farbe: TON[w], leute: 1 }, f = typ === "bus" ? AV.bus({ farbe: TON[1], oben: "#eceef1", linie: "4", ziel: "Thun" }) : typ === "lastwagen" ? AV.lastwagen({ farbe: TON[1] }) : typ === "neunplätzer" ? AV.neunplaetzer({ farbe: TON[0] }) : typ === "töff" ? AV.motorrad({ farbe: TON[2] }) : typ === "velo" ? AV.velo({ farbe: TON[2] }) : typ === "auto" ? AV.auto({ typ: ["kombi", "limousine", "kombi"][w], ...o }) : AV.weltfahrzeug(typ, TON[1]);
    return (muster[n] = f);
  }
  function graue() {
    const L = K.verkehr; while (GRAU.length > L.length) GRAU.pop().g.removeFromParent(); let neu = 0;
    L.forEach((v, i) => {
      let q = GRAU[i]; if (!v.K || (q && q.typ !== v.typ)) { if (q) q.g.visible = false; return; }
      if (!q) { if (GRAU.length < i || (!muster[v.typ + (v.typ === "auto" ? i % 3 : 0)] && neu++)) return; const f = form(v.typ, i), g = new T.Group(), c = f.g.clone(); c.scale.setScalar((v.L * F) / f.laenge); g.add(c); g.rotation.order = "YXZ"; grauG.add(g); q = GRAU[i] = { g, typ: v.typ }; }
      const g = q.g; g.visible = v.E[v.i] !== -1; if (!g.visible) return; const p = K.lage(v), a = v.w ? 0 : fahrhoehe(v, p.vorn.i, p.vorn.u), b = v.w ? 0 : fahrhoehe(v, p.hinten.i, p.hinten.u); g.position.set(p.x * F - ox, v.w ? SEE : (a + b) / 2 + 0.13, p.y * F - oz); g.visible = Math.hypot(g.position.x - O.hier[0], g.position.z - O.hier[1]) < WEIT * ST * 150 * F * 1.1; g.rotation.y = -Math.atan2(p.ty, p.tx); g.rotation.z = Math.atan2(a - b, v.L * 0.64 * F);
    });
  }
  O.hier = [0, 0];
  /* ---------- Leute: ein Vorrat an Figuren, die nächsten Leute bekommen je eine ---------- */
  const SORTE = ["koffer", "geschaeft", "kopftuch", "kindergarten", "wandern", "kinderwagen", "alt", "ball"], FIGUR = [], wem = new Map(), leuteG = new T.Group(); welt.add(leuteG); let maxFigur = schoen ? 26 : 16;
  const figur = i => { if (i % 3 === 0) return AV.leute[SORTE[(i / 3) % SORTE.length]](); const o = AV.vielfalt(i), g = AV.person({ stufen: 1, jacke: ["#d8432f", "#3aa0ff", "#41a05a", "#ffd23a", "#a777ff", "#ff9a3a", "#2f8f8a"][i % 7], hose: ["#34435c", "#4a403a", "#3f6fae", "#5d6f8c"][i % 4], ...o }); return { g, tick: w => AV.gehen(g, w) }; };
  const menschen = [];
  function personen() {
    menschen.length = 0; const weit = 105 / F, hx = (O.hier[0] + ox) / F, hz = (O.hier[1] + oz) / F, nimm = p => { if (p.x === undefined || !p.K || p.E[p.i] === -1) return; const d = Math.hypot(p.x - hx, p.y - hz); if (d < weit) menschen.push([d, p]); };
    K.fussvolk.forEach(nimm); menschen.sort((a, b) => a[0] - b[0]); menschen.length = Math.min(menschen.length, maxFigur);
    const da = new Set(menschen.map(m => m[1])); wem.forEach((f, p) => { if (!da.has(p)) { f.frei = true; f.g.visible = false; wem.delete(p); } });
    let neu = 0;
    for (const [, p] of menschen) {
      let f = wem.get(p); if (!f) { f = FIGUR.find(q => q.frei); if (!f) { if (FIGUR.length >= maxFigur || neu++) continue; f = figur(FIGUR.length); FIGUR.push(f); leuteG.add(f.g); } f.frei = false; wem.set(p, f); }
      const y = K.kachel(p.K[p.i]) ? hoehe(p.K[p.i], p.E[p.i], "s") : 0; f.g.visible = true; f.g.position.set(p.x * F - ox, y + 0.12, p.y * F - oz); if (p.tx || p.ty) f.g.rotation.y = -Math.atan2(p.ty, p.tx); f.tick((p.weg || 0) * F);
    }
  }
  /* ---------- Züge: jeder Wagen für sich auf seinen Drehgestellen ---------- */
  const ZUG = [], zugG = new T.Group(); welt.add(zugG);
  const bahnhoehe = (z, i, u) => { const e = z.E[i], h = hoehe(z.K[i], e, "g"), n = j => (j < 0 || j >= z.K.length ? h : seite(z.K[i], e, "g", R().richtung(z.K[i], z.K[j]))), a = n(u < 0.5 ? i - 1 : i + 1); return a + (h - a) * 2 * (u < 0.5 ? u : 1 - u); };
  function zuege() {
    const L = K.zuege; ZUG.forEach(q => { if (!L.includes(q.z)) { q.forEach(w => w.g.removeFromParent()); q.tot = true; } }); for (let i = ZUG.length - 1; i >= 0; i--) if (ZUG[i].tot) ZUG.splice(i, 1); let neu = 0;
    L.forEach(z => {
      const p = K.punkt(z, Math.max(0, Math.min(z.ende - 1, z.s))), weit = WEIT * ST * 150 * F + 60, d = Math.hypot(p.x * F - ox - O.hier[0], p.y * F - oz - O.hier[1]); z.i = p.i; let q = ZUG.find(q => q.z === z);
      if (d > weit) { if (q) q.forEach(w => (w.g.visible = false)); return; }
      if (!q) { if (neu++) return; q = z.teile.map(([art, l], n) => { const f = art === "lok" ? AV.lok({ farbe: z.farbe }) : art === "gueter" ? AV.gueterwagen({ typ: n % 3, ende: n === z.teile.length - 1 }) : AV.personenwagen({ farbe: z.farbe, nr: n, ende: n === z.teile.length - 1 }), k = ((l - 5) * F) / f.laenge, g = new T.Group(); f.g.scale.setScalar(k); g.add(f.g); g.rotation.order = "YXZ"; zugG.add(g); return { g, f, k, weg: 0, alt: null }; }); q.z = z; ZUG.push(q); }
      const ich = sicht === "cockpit" && FZ[wer].v === z;
      K.zugWagen(z).forEach((o, n) => { const w = q[n], ha = bahnhoehe(z, o.vorn.i, o.vorn.u), hb = bahnhoehe(z, o.hinten.i, o.hinten.u); w.g.visible = !(ich && !n) && (z.E[o.vorn.i] !== -1 || z.E[o.hinten.i] !== -1); w.g.position.set(o.x * F - ox, (ha + hb) / 2 + 0.24, o.y * F - oz); w.g.rotation.y = -Math.atan2(o.ty, o.tx); w.g.rotation.z = Math.atan2(ha - hb, o.l * 0.64 * F); w.f.tick((z.s * F) / w.k); });
    });
  }
  /* ---------- Ampellichter und Schrankenbäume: wenige Formen, je nach Lage umgehängt ---------- */
  const regelG = new T.Group(), LICHT = {}, lampen = [], baeume = new Map(), extra = new Map(); welt.add(regelG);
  [["rot", "#ff3b30", 3.32], ["gelb", "#ffc42e", 2.98], ["gruen", "#35d06a", 2.64]].forEach(([n, f, y]) => { const G = new Guss(); G.eck(Array.from({ length: 10 }, (_, i) => [0.2, y + 0.16 * Math.sin((i * Math.PI) / 5), -0.16 * Math.cos((i * Math.PI) / 5)]), f, 60, false, true); G.eck(Array.from({ length: 10 }, (_, i) => [0.2, y + 0.16 * Math.sin((i * Math.PI) / 5), 0.16 * Math.cos((i * Math.PI) / 5)]), f, 60, false, true); LICHT[n] = G.fertig(mat, 0).geometry; });
  function regelbild(dt) {
    let n = 0; const S = new Set(), nah = 190;
    stuecke.forEach(s => {
      s.ampeln.forEach(o => { const x = o.x * F - ox, z = o.y * F - oz; if (Math.hypot(x - O.hier[0], z - O.hier[1]) > nah) return; let m = lampen[n]; if (!m) { m = lampen[n] = new T.Mesh(LICHT.rot, mat); regelG.add(m); } n++; m.visible = true; m.geometry = LICHT[K.V.ampel(o.k, 0, o.d)]; m.position.set(x, o.h, z); m.rotation.y = -Math.atan2(o.q[1], o.q[0]); });
      s.schranken.forEach(o => { const x = o.x * F - ox, z = o.y * F - oz; if (Math.hypot(x - O.hier[0], z - O.hier[1]) > nah) return; S.add(o); let g = baeume.get(o);
        if (!g) { const G = new Guss(), N = Math.max(3, Math.round(o.lang / 0.7)); for (let i = 0; i < N; i++) G.kiste(((i + 0.5) * o.lang) / N, -0.05, 0, o.lang / N, 0.11, 0.09, i % 2 ? "#ffffff" : "#d8241c", 180); g = new T.Group(); const m = G.fertig(mat, 1); m.matrixAutoUpdate = true; g.add(m); g.rotation.order = "YXZ"; g.w = 1.35; regelG.add(g); baeume.set(o, g); }
        const soll = K.V.zu.has(o.k) ? 0 : 1.35; g.w += Math.max(-dt * 0.9, Math.min(dt * 0.9, soll - g.w)); g.position.set(x, o.h + 1.12, z); g.rotation.y = -Math.atan2(o.l[1], o.l[0]); g.rotation.z = g.w; });
    });
    stuecke.forEach(s => {
      s.signale.forEach(o => { const x = o.x * F - ox, z = o.y * F - oz; if (Math.hypot(x - O.hier[0], z - O.hier[1]) > 260) return; let m = lampen[n]; if (!m) { m = lampen[n] = new T.Mesh(LICHT.rot, mat); regelG.add(m); } n++; m.visible = true; m.geometry = LICHT[K.WELT.zeigtRot(o.o) ? "rot" : "gruen"]; m.position.set(x - o.tx * 0.1, o.h, z - o.ty * 0.1); m.rotation.y = Math.atan2(o.ty, -o.tx); });
      s.tore.forEach(o => { const x = o.x * F - ox, z = o.y * F - oz; if (Math.hypot(x - O.hier[0], z - O.hier[1]) > 330) return; S.add(o); let g = baeume.get(o); if (!g) { g = new T.Group(); [-1, 1].forEach(e => { const G = new Guss(), l = 6.1; for (let i = 0; i < 4; i++) G.kiste(0, SEE - 0.2 + i * 0.42, -e * l / 2, 0.45, 0.4, l, i % 2 ? "#b98a55" : "#a5714a", 220); G.kiste(0, 1.45, -e * l / 2, 0.7, 0.1, l, "#5b646b", 160); const m = G.fertig(mat, 1); m.matrixAutoUpdate = true; m.position.z = e * l; m.userData.e = e; g.add(m); }); g.w = 0; regelG.add(g); baeume.set(o, g); } const soll = o.o.zu ? 0 : 1.45; g.w += Math.max(-dt, Math.min(dt, soll - g.w)); g.position.set(x, 0, z); g.rotation.y = o.w; g.children.forEach(m => (m.rotation.y = m.userData.e * (0.16 + g.w))); });
    });
    /* offene Klappbrücken, Hindernisse, Fallschirm: je ein kleines Modell, solange es dauert */
    const E = new Map(); K.WELT.KLAPP.forEach((_, k) => E.set("k" + k, [k, "klapp"])); K.WELT.EREIGNIS.forEach(e => K.zeit() > e.ab && E.set("e" + e.k + e.art, [e.k, e.art])); if (K.WELT.fallschirm) E.set("schirm", [0, "schirm"]);
    extra.forEach((g, k) => { if (!E.has(k)) { g.traverse(m => m.geometry && m.geometry.dispose()); g.removeFromParent(); extra.delete(k); } });
    E.forEach(([k, art], key) => { let g = extra.get(key); if (!g) { g = new T.Group(); const G = new Guss(); if (art === "klapp") { [-1, 1].forEach(e => { for (let i = 0; i < 6; i++) G.kiste(e * (4.2 - i * 0.25), 0.4 + i * 1.1, 0, 0.35, 1.1, 5.4, i % 2 ? "#d8241c" : "#ffffff", 200); }); } else if (art === "schirm") { const s = AV.schirm("#ff6a55"); s.scale.setScalar(7); g.add(s); const p = AV.person({ stufen: 1, jacke: "#3aa0ff" }); p.position.y = -1.8; g.add(p); } else { [[-4, 0], [4, 0], [0, -4], [0, 4]].forEach(([a, b]) => { for (let i = 0; i < 4; i++) G.kiste(a + (a ? 0 : (i - 1.5) * 0.7), 0.7, b + (b ? 0 : (i - 1.5) * 0.7), a ? 0.15 : 0.7, 0.35, b ? 0.15 : 0.7, i % 2 ? "#ffffff" : "#d8241c", 180); }); if (art === "fels") { G.kiste(0, 0, 0, 2.4, 1.5, 2, "#8d8681", 230); G.kiste(0.4, 1.5, 0.1, 1.4, 0.7, 1.3, "#9b948e", 230); } if (art === "bau") { G.kiste(0, 0, 0, 2.6, 0.5, 2.2, "#b08a5c", 230); G.kiste(0, 0.5, 0, 1.6, 0.5, 1.3, "#c09a6a", 230); } if (art === "unfall") { G.kiste(-0.9, 0.3, 0, 3.4, 0.9, 1.6, "#e0705f", 230); G.kiste(-0.9, 1.2, 0, 1.8, 0.6, 1.4, "#cfe3ee", 230); G.kiste(1.7, 0.3, 1.2, 1.6, 0.9, 3.4, "#7f93b8", 230); G.kiste(1.7, 1.2, 1.2, 1.4, 0.6, 1.8, "#cfe3ee", 230); } if (art === "umzug") for (let i = 0; i < 5; i++) { const p = AV.person({ stufen: 1, jacke: ["#d8432f", "#ffd23a", "#3aa0ff", "#41a05a", "#a777ff"][i] }); p.position.set(-1.6 + i * 0.8, 0.1, i % 2 ? 0.7 : -0.7); g.add(p); } } const m = G.fertig(mat, 1); if (m) { m.matrixAutoUpdate = true; g.add(m); } regelG.add(g); extra.set(key, g); }
      if (art === "schirm") { const q = K.WELT.fallschirm; g.position.set(q.x * F - ox, q.h * LUFT + 2, q.y * F - oz); return; } const c = R().mitte(k), t = K.kachel(k), e = t && t.s1 ? 1 : 0; g.position.set(c[0] * F - ox, t && t["s" + e] ? hoehe(k, e, "s") + 0.12 : 0.1, c[1] * F - oz); if (art === "klapp" && t && t["s" + e]) { const d = t["s" + e].findIndex(w => w); g.rotation.y = -Math.atan2(R().ri[d][1], R().ri[d][0]); } });
    for (; n < lampen.length; n++) lampen[n].visible = false; baeume.forEach((g, o) => { if (!S.has(o)) { g.children.forEach(m => m.geometry.dispose()); g.removeFromParent(); baeume.delete(o); } });
  }
  let wegNetz = null, wegKey = ""; const wegGruppe = new T.Group(); welt.add(wegGruppe);
  /* gepunkteter Weg vor dem Fahrzeug, wie in der Draufsicht */
  function wegzeichen(v) {
    const key = [wer, v.i, v.K.length, raster].join(); if (key === wegKey) return; wegKey = key;
    if (wegNetz) { wegNetz.removeFromParent(); wegNetz.geometry.dispose(); wegNetz = null; }
    const G = new Guss(), p0 = K.punkt(v, v.s); let n = v.zug || v.w === "flug" && v.hoch > 0 ? 99 : 0;
    for (let s = Math.ceil(v.s / 45) * 45 + 45; s < Math.min(v.ende - 10, v.s + 2600) && n < 60; s += 45, n++) { const p = K.punkt(v, s), y = hoeheVon(v, p.i, p.u) + 0.19, x = (p.x - p0.x) * F, z = (p.y - p0.y) * F, a = p.tx * 0.75, b = p.ty * 0.75, c = -p.ty * 0.16, d = p.tx * 0.16, q = (v.zug ? 0 : K.spur(v)) * F; G.eck([[-a - c, -b - d], [-a + c, -b + d], [a + c, b + d], [a - c, b - d]].map(([u, w]) => [x + u - p.ty * q, y, z + w + p.tx * q]), v.farbe, 0, true); }
    v.i = p0.i; wegNetz = G.fertig(mat, 0); if (wegNetz) { wegNetz.userData.x = p0.x; wegNetz.userData.z = p0.y; wegNetz.position.set(p0.x * F - ox, 0, p0.y * F - oz); lege(wegNetz); wegGruppe.add(wegNetz); }
  }
  O.sitz = i => {
    const c = FZ[i]; modell(c);
    if (c.ich === undefined) { const a = AV.ohneNah, q = AV.QU.q; AV.ohneNah = false; AV.QU.q = 2; try { const n = wagen(c.v, 1); c.ich = n.f.augen ? n : null; if (c.ich) { n.f.g.visible = false; if (n.f.tausch) n.f.tausch(true); if (n.f.sp === null) delete n.f.sp; if (!schoen && n.f.sp) n.f.sp.aussen = null; /* auf dem Handy nur ein Spiegel */ n.f.g.traverse(m => (m.castShadow = false)); c.g.add(n.f.g); } } finally { AV.ohneNah = a; AV.QU.q = q; } }
    return c;
  };
  /* Blaulicht und Blinker: kleine Leuchten am Fahrzeug */
  const leuchte = farbe => { const G = new Guss(); G.kiste(0, 0, 0, 0.42, 0.24, 0.3, farbe, 60); for (let i = 0; i < G.a.length; i += 4) G.a[i] = 64; return G.fertig(mat, 0).geometry; }; let BLAU = null, GELBL = null;
  function signallampen(c) {
    const v = c.v, bl = v.w === "strasse" ? K.blinker(v) : 0; if (!v.sirene && !bl && !c.lampen) return; if (!BLAU) { BLAU = leuchte("#2f6fff"); GELBL = leuchte("#ff9a1f"); }
    if (!c.lampen) { c.lampen = [BLAU, BLAU, GELBL, GELBL].map(g => { const m = new T.Mesh(g, mat); c.g.add(m); return m; }); } const t = performance.now(), L = v.L * F, B = v.W * F, h = { ambulanz: 2.6, feuerwehr: 3.2 }[v.typ] || 1.6;
    c.lampen.forEach((m, i) => { if (i < 2) { m.visible = !!v.sirene && Math.floor(t / 260) % 2 === i; m.position.set(L * 0.06, h, (i ? 1 : -1) * B * 0.28); } else { m.visible = !!bl && Math.floor(t / 380) % 2 === 0; m.position.set((i === 2 ? 1 : -1) * L * 0.47, 0.75, bl * B * 0.46); } });
  }
  const abst = i => ({ fuss: 34, wasser: 105, flug: 110 })[FZ[i].v.w] || 95; /* Abstand der Kamera je nach Fahrzeug */
  O.mitte = () => { const g = FZ[wer].g.position; return [g.x, g.z]; };
  /* Navi im Cockpit: echte Karte rund um das Fahrzeug, eigener Weg und Ziel. Nur neu gesammelt, wenn man ein Stück weiter ist */
  let naviOrt = null;
  function naviKarte(p) {
    if (naviOrt && naviOrt[2] === ox && naviOrt[3] === oz && naviOrt[4] === raster && naviOrt[5] === K.blaetter.size && Math.hypot(p.x - naviOrt[0], p.y - naviOrt[1]) < 260) return; naviOrt = [p.x, p.y, ox, oz, raster, K.blaetter.size];
    const r = R(), B = [], zu = (P, art, b) => B.push({ art, p: P.map(q => [q[0] * F - ox, q[1] * F - oz, (b * F) / 2, (b * F) / 2]) });
    for (let z = Math.floor(p.y / r.RH) - 8; z <= p.y / r.RH + 8; z++) for (let s = Math.floor(p.x / 150) - 8; s <= p.x / 150 + 8; s++) {
      if (s < 0 || z < 0) continue; const k = r.key(s, z), t = K.kachel(k), [x, y] = r.mitte(k), G = K.boden(k); if (G === 1) zu([[x - 70, y], [x + 70, y]], "wasser", 158); if (!t) continue;
      const linie = (A, Q, art, b) => { const L = []; K.striche(t, A, L, Q); L.forEach(q => { if (art === "strasse" && q.k > 5) return; const n = q.kv.gerade ? 1 : 4; zu(Array.from({ length: n + 1 }, (_, i) => { const w = q.kv.g(i / n); return [x + w[0], y + w[1]]; }), art, b || K.breite(q)); }); };
      [0, 1].forEach(e => { if (t["s" + e]) linie(t["s" + e], t["q" + e], "strasse"); if (t["g" + e]) linie(t["g" + e].map(w => (w ? 1 : 0)), t["r" + e], "gleis", 20); });
    }
    AV.navi.baender = B;
  }
  O.navi = i => {
    const v = FZ[i].v, p = K.lage(v), W = []; naviKarte(p); if (v.K && v.C) for (let s = v.s; s < Math.min(v.ende, v.s + 1300); s += 45) { const q = K.punkt(v, s); W.push([q.x * F - ox, q.y * F - oz]); }
    let ziel = null; if (v.ziel && v.K) { const q = K.punkt(v, v.ende - 0.01); ziel = { x: q.x * F - ox, z: q.y * F - oz, name: v.ziel.n || "" }; } return { weg: W, ziel };
  };
  O.ducke = () => {};
  O.auge = () => null;
  /* Ein Fahrzeug zu zeichnen dauert beim ersten Mal auf dem Handy bis zu einer halben Sekunde. Damit das nie beim Fahren ruckt, werden sie im Stand vorgebaut: zuerst die des Auftrags (mit Cockpit), dann die nächsten. */
  O.vorbauen = () => {
    const team = K.team(), T0 = FZ.findIndex((c, i) => team.includes(c.v) && (!c.f || c.ich === undefined)); if (T0 >= 0) { FZ[T0].f ? O.sitz(T0) : modell(FZ[T0]); return true; }
    const p = K.lage(FZ[wer].v); let b = null, d = 1e18; FZ.forEach(c => { if (c.f || !c.v.K) return; const i = c.v.i, q = K.punkt(c.v, c.v.s), a = Math.hypot(q.x - p.x, q.y - p.y); c.v.i = i; if (a < d) { d = a; b = c; } }); if (!b) return false; modell(b); b.g.visible = false; return true;
  };
  /* Farbe gewechselt: beim nächsten Mal neu zeichnen */
  O.vergiss = v => { const c = FZ.find(q => q.v === v); if (c && c.f) { c.g.clear(); c.f = null; c.ich = undefined; } };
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
    let gebaut = 0; const wx = p.x, wy = p.y;
    FZ.forEach((c, i) => {
      { const v = c.v, r = v.K && !v.in && K.punkt(v, v.s); if (r) v.i = r.i; const nahe = r && Math.hypot(r.x - wx, r.y - wy) * F < (WEIT + 0.5) * ST * 150 * F * (v.hoch > 20 ? 2 : 1); if (i !== wer && (!nahe || (!c.f && gebaut++))) { c.g.visible = false; c.alt = null; return; } if (v.in && i !== wer) { c.g.visible = false; return; } modell(c); }
      const q = K.lage(c.v), hv = c.v.in || c.v, y1 = hoeheVon(hv, q.vorn.i, q.vorn.u), y2 = hoeheVon(hv, q.hinten.i, q.hinten.u), x = q.x * F - ox, z = q.y * F - oz, w = Math.atan2(q.ty, q.tx), drin = c.v.E[c.v.i] === -1; let m = 0;
      if (c.alt) m = Math.hypot(x - c.alt[0], z - c.alt[1]); c.alt = [x, z]; if (m < 12) c.weg += m; if (c.v.w === "flug" && c.f.dreh) { c.dreh = (c.dreh || 0) + (c.v.hoch > 0 || c.v.faehrt ? dt * 22 : 0); c.f.dreh(c.dreh); } c.tempo = c.v.v / 3.6 / 2.35; /* macheAnsicht rechnet × 3,6 × 2,35 */
      c.g.position.set(x, (y1 + y2) / 2 + 0.13, z); c.g.rotation.order = "YXZ"; c.g.rotation.y = -w; c.g.rotation.z = Math.atan2(y1 - y2, Math.max(1, c.v.L * 0.64 * F)); c.g.visible = !drin || (i === wer && sicht === "cockpit"); c.drin = drin;
      if (dt > 0) { let d = c.w === null ? 0 : w - c.w; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; const l = m < 1e-4 || m > 12 ? 0 : Math.max(-0.6, Math.min(0.6, Math.atan((d / m) * (c.werk.rad || 2) * c.s))); c.werk.tick(dt, c.v.v / 3.6, l, c.s); /* Neigung nach echtem Tempo, nicht nach dem Zeitraffer */ c.lenk = (c.lenk || 0) + (l - (c.lenk || 0)) * Math.min(1, dt * 6); if (c.ich && c.ich.f.lenkrad && c.ich.f.lenkrad.userData.dreh) c.ich.f.lenkrad.userData.dreh(c.v.typ === "velo" ? Math.max(-0.5, Math.min(0.5, c.lenk)) : Math.max(-1.7, Math.min(1.7, c.lenk * 3.5))); }
      c.w = w; c.f.tick(c.v.w === "wasser" ? K.zeit() : c.weg / c.s); if (c.ich && i === wer && sicht === "cockpit" && c.v.w !== "strasse") c.ich.f.tick(c.weg / c.s, c.v.v / 3.6);
      if (c.gl) { const C = Math.cos(w), S = Math.sin(w), Z = K.glieder(c.v), V = [...Z]; c.gl.forEach((q, j) => { const o = V[Math.min(j, V.length - 1)], dx = (o.x * F - ox - x) / c.s, dz = (o.y * F - oz - z) / c.s; q.q.position.x = dx * C + dz * S; q.q.position.z = -dx * S + dz * C; q.q.rotation.y = q.r - (Math.atan2(o.ty, o.tx) - w); }); }
      signallampen(c);
    });
    const drin = sicht === "cockpit" && FZ[wer].drin; oben.visible = !drin; unten.visible = drin;
    wegzeichen(v); offen = fuelle(v, p, 7); O.hier = [p.x * F - ox, p.y * F - oz]; graue(); personen(); zuege(); regelbild(dt); [grauG, leuteG, zugG, regelG].forEach(g => (g.visible = !drin));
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
  AV.hoehe = () => -1; AV.kuppe = () => -50; /* keine Hügel, gegen die die Kamera stossen könnte */
  const wasser = AV.wasser; AV.wasser = () => { const s = wasser(); see = s.m; s.schaum.visible = false; return s; };
  A = macheAnsicht(T, AV, kasten, () => O, { sichtbar: () => sicht !== "oben", tipp: (x, y) => sicht === "drei" && K.tippe(x, y), test: K.test });
  A.S.add(welt); A.uebersicht(); /* ab hier bestimmt die Seite den Abstand */ A.Z.d = 95; A.Z.h = 0.7; A.K.d = 110;
  /* Schärfe: die Ansicht regelt selbst zurück, wenn das Gerät nicht nachkommt; hier wird nur der Ausgangswert höher */
  const grund = Math.min(devicePixelRatio || 1, AV.QU.dichte), roh = A.R.setPixelRatio.bind(A.R); let stufe0 = grund, fest = 0; const setzDichte = d => roh(fest || (d / grund) * stufe0); A.R.setPixelRatio = setzDichte;
  const stelleWeit = (w, fein = 2.3) => { WEIT = w; FEIN = fein; };
  return {
    A, AV, M, stuecke, boeden, FZ, get offen() { return offen; }, get weit() { return WEIT; }, stelleWeit, schaerfe(n) { const d = devicePixelRatio || 1; stufe0 = Math.min(d, [AV.QU.dichte, schoen ? 2 : 1.6, 3][n]); fest = 0; stelleWeit(schoen ? [4, 5, 6][n] : [3, 4, 5][n], [2.3, 2.7, 3.3][n]); setzDichte(grund); },
    /* ein neuer Fussgängerstreifen: dieses Stück neu bauen */ neuBei(k) { const [a, b] = R().sz(k), q = Math.floor(a / ST) * 10000 + Math.floor(b / ST), n = stuecke.get(q); if (n) { weg(n); stuecke.delete(q); } },
    /* Benchmark: feste Bildschärfe, 0 = wieder von selbst */ fest(d) { fest = d; setzDichte(grund); }, get dichte() { return A.R.getPixelRatio(); }, stelleFiguren(n) { maxFigur = n; }, FIGUR, ZUG, GRAU, vorbauen: () => O.vorbauen(), vergiss: v => O.vergiss(v), fuelle: ms => fuelle(FZ[wer].v, K.lage(FZ[wer].v), ms), hoehe: v => hoeheVon(v, v.i, 0.5), get wer() { return wer; }, regelG, extra, seite, hoeheBei: hoehe,
    setze(s, i) { if (i !== wer) { wegKey = ""; A.Z.d = abst(i); A.Z.h = FZ[i].v.w === "fuss" ? 1.05 : 0.7; } wer = i; sicht = s; if (s === "oben") return; const d = A.Z.d, h = A.Z.h, a = A.Z.a; A.setze(s, i); Object.assign(A.Z, { d, h, a }); if (s === "drei") A.K.d = Math.max(A.K.d, d * 0.8); A.weiter(); },
    zoom(k) { A.Z.d = Math.max(9, Math.min(140, A.Z.d * k)); },
    mitte() { sicht === "cockpit" ? A.gradaus() : Object.assign(A.Z, { a: 0.12, d: abst(wer), h: 0.7 }); }
  };
}
