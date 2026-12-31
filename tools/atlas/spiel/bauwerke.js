/* Wahrzeichen aus einfachen Teilen. Dieselbe Liste gilt von oben (zeichne), in 3D (baue) und in der Ferne (dreiecke).
   Masse in Metern der 3D-Welt, ein Stück ist 12,75 breit. x längs, z quer.
   h Haus mit Giebeldach: x, z, Länge, Breite, Höhe, Dachhöhe, Wand, Dach | w Haus mit Walmdach: gleich | q eckiger Turm: x, z, Seite, Höhe, Dachhöhe, Wand, Dach | r runder Turm: x, z, Radius, Höhe, Dachhöhe, Wand, Dach | m Mauer oder Block: x, z, Länge, Breite, Höhe, Farbe */
const W = "#f6efe0", Z = "#c4664c", G = "#7f8a96", S = "#e9d2a8", R = "#b9b1a3", H = "#a8764a";
export const BAUWERK = {
  thun: [["w", 0, 0, 7.6, 6, 9.4, 5.6, W, Z], ...[[-3.8, -3], [3.8, -3], [-3.8, 3], [3.8, 3]].map(([x, z]) => ["r", x, z, 1.25, 10.6, 4.4, W, Z])],
  spiez: [["q", -3, -1.2, 3.4, 11.5, 3.6, W, Z], ["h", 1.6, 0, 6.2, 4.4, 5.4, 3.2, W, Z], ["r", 4.6, 2.6, 0.95, 6.4, 3, W, Z], ["m", 0, 4.6, 9.6, 0.5, 1.6, R]],
  oberhofen: [["q", -1.8, -1, 4.2, 11, 4.6, W, Z], ["h", 2.6, 0, 5.4, 4.4, 5.6, 3, W, Z], ["r", 4.8, 3.8, 1, 5.4, 3.2, S, Z], ["r", -4.6, 2.2, 0.9, 7, 3, W, Z]],
  schadau: [["w", 0, 0, 7.2, 5, 6, 3, S, G], ["r", -3.6, -2.5, 0.95, 9.6, 4.4, S, G], ["r", 3.6, 2.5, 0.8, 8.4, 3.8, S, G], ["r", 3.6, -2.5, 0.65, 7.6, 3.4, S, G], ["r", -3.6, 2.5, 0.65, 7.6, 3.4, S, G], ["q", 0.4, 2.6, 1.7, 7, 3.6, S, G]],
  huenegg: [["w", 0, 0, 7, 5.4, 6.2, 3.8, W, G], ["r", -3.6, 2.6, 1.2, 8.6, 3.8, W, G], ["q", 2.4, -2.4, 2, 8, 3, W, G]],
  wimmis: [["q", -2.8, 0, 3.6, 10.4, 3.4, W, Z], ["h", 2, 0, 6.4, 4.6, 6.6, 3.2, W, Z], ["m", 0, 4, 10, 0.5, 1.8, R], ["m", 0, -4, 10, 0.5, 1.8, R]],
  schloss: [["w", 0.6, 0, 7, 4.8, 5.6, 3.2, W, Z], ["r", -3.4, 1.8, 1.25, 7.4, 3.4, W, Z]],
  stadtkirche: [["h", 1.8, 0, 7.4, 5, 5, 3.8, W, Z], ["r", -3.4, 0, 2, 11, 3.4, W, Z]],
  kirche: [["h", 1.2, 0, 6.6, 3.8, 3.8, 3, W, Z], ["q", -3.2, 0, 2.2, 7.4, 5.6, W, Z], ["r", 4.5, 0, 1.5, 3.4, 1.8, W, Z]],
  ruine: [["m", -2.6, 0, 3, 3, 7, R], ["m", 1.6, -2.6, 6, 0.7, 3.2, R], ["m", 4.4, 0, 0.7, 5.4, 2.2, R], ["m", 1, 2.6, 3.4, 0.7, 1.6, R]],
  turm: [["q", 0, 0, 3, 9, 3.2, W, Z], ["m", 3.6, 0, 4.4, 0.6, 2.4, R]],
  aussicht: [["m", 0, 0, 1.5, 1.5, 11, H], ["m", 0, 0, 3.4, 3.4, 0.4, H], ["q", 0, 0, 2.6, 11.6, 1.6, H, G]],
  harder: [["w", 0, 0, 8.4, 4.4, 4.2, 2.2, "#f3e3c0", "#b5503f"], ["q", 0, 0, 2.6, 7.6, 3.2, "#f3e3c0", "#b5503f"], ["m", 0, 3.6, 9.4, 2.4, 0.7, R]],
  berghaus: [["h", 0, 0, 7.4, 4, 4, 1.8, W, G], ["m", 0, 3.4, 8.4, 2.4, 0.6, R], ["r", 4.6, 0, 1.6, 3.4, 0.8, "#d5e6ee", G]],
  grandhotel: [["w", -3.2, 0, 5, 4.2, 8.4, 1.8, W, G], ["w", 3.2, 0, 5, 4.2, 8.4, 1.8, W, G], ["q", 0, 0, 3.4, 10, 3.2, W, G]],
  kursaal: [["w", 0, 0, 8.4, 4.8, 4, 2.2, W, G], ["q", 0, 2, 2, 5.6, 2.2, W, G], ["r", -4, 0, 1.2, 5, 1.8, W, G]]
};
const TIEF = 4, M = 0.085, hell = (f, k) => "#" + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(f.slice(i, i + 2), 16) * k))).toString(16).padStart(2, "0")).join("");
/* Vielecke [Farbe, ...Ecken] aller Teile, mit etwas Schattierung für die Ferne */
export function vielecke(art) {
  const L = [], wand = (P, H, f) => P.forEach((a, i) => { const b = P[(i + 1) % P.length], w = Math.atan2(b[1] - a[1], b[0] - a[0]); L.push([hell(f, 0.9 + 0.08 * Math.cos(w + 0.6)), [a[0], -TIEF, a[1]], [b[0], -TIEF, b[1]], [b[0], H, b[1]], [a[0], H, a[1]]]); });
  const eck = (x, z, l, b) => [[x - l / 2, z - b / 2], [x + l / 2, z - b / 2], [x + l / 2, z + b / 2], [x - l / 2, z + b / 2]], spitz = (P, H, o, f) => P.forEach((a, i) => { const b = P[(i + 1) % P.length]; L.push([hell(f, i % 2 ? 0.9 : 1.05), [a[0], H, a[1]], [b[0], H, b[1]], o]); });
  for (const [t, x, z, a, b, c, d, e, f] of BAUWERK[art]) {
    if (t === "m") { const P = eck(x, z, a, b); wand(P, c, d); L.push([d, ...P.map(p => [p[0], c, p[1]])]); }
    else if (t === "q") { wand(eck(x, z, a, a), b, d); spitz(eck(x, z, a + 0.5, a + 0.5), b, [x, b + c, z], e); }
    else if (t === "r") { const kreis = r => [0, 1, 2, 3, 4, 5, 6, 7].map(i => [x + r * Math.cos(i * 0.7854), z + r * Math.sin(i * 0.7854)]); wand(kreis(a), b, d); spitz(kreis(a + 0.25), b, [x, b + c, z], e); }
    else { const P = eck(x, z, a, b), Q = eck(x, z, a + 0.5, b + 0.6).map(p => [p[0], c, p[1]]), g = t === "w" ? Math.max(0.3, (a - b) / 2 + 0.4) : a / 2 + 0.25, u = [x - g, c + d, z], v = [x + g, c + d, z]; wand(P, c, e); L.push([hell(f, 1.05), Q[3], Q[2], v, u], [hell(f, 0.9), Q[1], Q[0], u, v], [t === "w" ? hell(f, 0.97) : e, Q[0], Q[3], u], [t === "w" ? hell(f, 0.97) : e, Q[2], Q[1], v]); }
  }
  return L;
}
/* genau, für die Stücke in der Nähe: b ist der Bau aus der 3D-Welt des Spiels */
export function baue(b, art) {
  for (const [f, ...E] of vielecke(art)) { const [p, q, r, s] = E; b.viereck("matt", f, p, q, r, s || r); }
  const fenster = (x, y, z, w, l) => b.bei(x, y, z, 0, w, 0, 1, () => { b.kiste("matt", "#fbfaf6", 0, 0, 0, l + 0.12, 0.92, 0.08); b.kiste("raum", "#4d6b80", 0, 0, 0.02, l, 0.8, 0.08); });
  for (const [t, x, z, a, c, d, , e] of BAUWERK[art]) {
    if (t === "m") continue; const turm = t === "q" || t === "r", hoch = turm ? c : d, l = turm ? (t === "r" ? 2 * a : a) : a, q = turm ? l : c;
    if (turm) { for (let i = 0; i < 4; i++) for (let y = hoch - 1.1; y > hoch * 0.45; y -= 2.6) fenster(x + (Math.sin((i * Math.PI) / 2) * l) / 2, y, z + (Math.cos((i * Math.PI) / 2) * l) / 2, (i * Math.PI) / 2, 0.4); }
    else for (let y = 1.4; y < hoch - 0.5; y += 1.9) for (const s of [0, 1]) for (let i = -l / 2 + 1; i < l / 2 - 0.6; i += 1.3) fenster(x + i, y, z + (s ? -q : q) / 2, s * Math.PI, 0.45);
  }
}
/* von oben: c ist so eingestellt, dass 1 Einheit = 1/150 Stück ist */
export function zeichne(c, art) {
  const k = 1 / M, linie = (...P) => { c.beginPath(); P.forEach((p, i) => c[i ? "lineTo" : "moveTo"](p[0] * k, p[1] * k)); c.stroke(); }; c.strokeStyle = "#1d1d1d"; c.lineWidth = 1.8;
  for (const [t, x, z, a, b, , , , f] of BAUWERK[art].map(q => (q[0] === "m" ? [...q.slice(0, 5), 0, 0, 0, q[6]] : q[0] === "q" ? [q[0], q[1], q[2], q[3], q[3], 0, 0, 0, q[7]] : q[0] === "r" ? [q[0], q[1], q[2], q[3], q[3], 0, 0, 0, q[7]] : q))) {
    c.fillStyle = f; c.beginPath(); if (t === "r") c.arc(x * k, z * k, (a + 0.25) * k, 0, 7); else c.rect((x - a / 2) * k, (z - b / 2) * k, a * k, b * k); c.fill(); c.stroke(); if (t === "m") continue; const g = t === "w" ? Math.max(0.3, (a - b) / 2) : t === "h" ? a / 2 : 0;
    c.lineWidth = 1.1; if (t === "r") { for (let i = 0; i < 4; i++) { const w = i * 0.785, u = Math.cos(w) * a, v = Math.sin(w) * a; linie([x - u, z - v], [x + u, z + v]); } } else { if (g) linie([x - g, z], [x + g, z]); if (t !== "h") for (const s of [-1, 1]) for (const r of [-1, 1]) linie([x + s * g, z], [x + (s * a) / 2, z + (r * b) / 2]); } c.lineWidth = 1.8;
  }
}
