/* See und Wald: t.g im Stück ist bei Seen die Tiefe (0 am Ufer bis 7 in der Mitte), an Land die Höhenstufe (l Laubwald im Tal, "" gemischt, n Nadelwald, k über der Waldgrenze).
   Ufer, Schilf, Kies und Stege stehen in keiner Karte, sie sind nach dem Zufallswert t.s verteilt. */
const M = 0.085, mische = (a, b, s) => a.map((v, i) => Math.round(v + (b[i] - v) * s)), FLACH = [143, 208, 255], TIEF = [106, 174, 231];
export const SEE = [0, 1, 2, 3, 4, 5, 6, 7].map(i => mische(FLACH, TIEF, i / 7)), TIEFE = [1, 2, 4, 7, 11, 17, 25]; /* Stücke bis zum Ufer */
export const stufe = m => (m > 1880 ? "k" : m > 1050 ? "n" : m < 720 ? "l" : ""), TANNEN = { l: 0.12, "": 0.5, n: 0.95, k: 1 };
export const farbe = t => (/\d/.test(t.g || "") ? `rgb(${SEE[+t.g]})` : "#8fd0ff"), tief = t => +(/\d/.test(t.g || "") ? t.g : 0);
/* der See dieses Stücks mit Ufer oder null, und was dort wächst: s Schilf, k Kies, b Kies mit Steg */
function ufer(t, W) { const s = t.e.includes("o") && !t.x && !W.S && !W.G && !W.P && W.F && W.F.seen.find(s => s.ufer); if (!s) return null; const lauf = s.rand.length - s.ufer.length - 1, n = t.e.length; return { s, art: t.s === 4 && lauf <= (n === 6 ? 2 : 1) ? "b" : t.s === 0 || t.s === 2 ? "s" : "k" }; }
const strich = (c, l) => { c.beginPath(); l.forEach((p, i) => c[i ? "lineTo" : "moveTo"](p[0], p[1])); };
export function kies(c, t, W, R) {
  const u = ufer(t, W); if (!u || u.art === "s") return; c.lineCap = "butt"; c.strokeStyle = "#e8dfc9"; c.lineWidth = 24; strich(c, u.s.ufer); c.stroke(); c.fillStyle = "#b9b09c";
  for (let i = 0; i < 46; i++) { const p = u.s.ufer[Math.floor(R() * 21)]; c.beginPath(); c.arc(p[0] + (R() - 0.5) * 22, p[1] + (R() - 0.5) * 22, 0.8 + R() * 0.9, 0, 7); c.fill(); }
}
/* heller Streifen im flachen Wasser */
export function flach(c, t, W) {
  for (const s of (t.e.includes("o") && W.F.seen) || []) { if (!s.ufer) continue; c.save(); strich(c, s.rand); c.closePath(); c.clip(); c.lineCap = "butt"; for (const [w, f] of [[34, "rgba(196,234,250,.45)"], [18, "rgba(214,240,246,.6)"]]) { c.strokeStyle = f; c.lineWidth = w; strich(c, s.ufer); c.stroke(); } c.strokeStyle = "#1d1d1d"; c.lineWidth = 3.4; strich(c, s.ufer); c.stroke(); c.restore(); }
}
/* draussen wenige lange, ruhige Wellen; sie stehen still */
export function wellen(c, t, R) { c.strokeStyle = "rgba(75,145,205,.75)"; for (let i = 0; i < 13; i++) { const x = (R() * 2 - 1) * 58, y = (R() * 2 - 1) * 66, l = 6 + R() * 6; c.beginPath(); c.moveTo(x - 2 * l, y); c.quadraticCurveTo(x - l, y - 3.2, x, y); c.quadraticCurveTo(x + l, y + 3.2, x + 2 * l, y); c.stroke(); } }
/* Dinge am Ufer und Felsen über der Waldgrenze */
export function wuchs(t, W, R, imVieleck, frei) {
  const L = [], u = ufer(t, W); if (u) {
    const P = u.s.ufer, seite = i => { const a = P[Math.max(0, i - 1)], b = P[Math.min(20, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, v = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; return imVieleck([P[i][0] + v[0] * 5, P[i][1] + v[1] * 5], u.s.rand) ? v : [-v[0], -v[1]]; };
    if (u.art === "s") for (let i = 2; i < 19; i += 2) { const v = seite(i), w = 5 + R() * 6, x = P[i][0] + v[0] * w, y = P[i][1] + v[1] * w; if (R() < 0.8 && Math.max(Math.abs(x), Math.abs(y)) < 68) L.push({ o: "schilf", x, y, r: 5, a: R() * 6, k: Math.floor(R() * 3) }); }
    if (u.art === "b") { const v = seite(10); L.push({ o: "steg", x: P[10][0] + v[0] * 11, y: P[10][1] + v[1] * 11, r: 16, a: Math.atan2(v[1], v[0]) }); }
  }
  if (t.g === "k") for (let i = 0; i < 9; i++) { const x = (R() * 2 - 1) * 66, y = (R() * 2 - 1) * 66, r = 4 + Math.floor(R() * 3) * 3; if (frei(x, y, r, 2)) L.push({ o: "fels", x, y, r, a: R() * 6 }); }
  return L;
}
export function zeichne(c, d) {
  if (d.o === "schilf") { c.lineCap = "round"; c.lineWidth = 1.5; for (let i = 0; i < 6; i++) { const w = i * 1.05 + d.k; c.strokeStyle = i % 2 ? "#6f9d58" : "#8db56c"; c.beginPath(); c.moveTo(Math.cos(w) * 1.5, Math.sin(w) * 1.5); c.lineTo(Math.cos(w) * 6, Math.sin(w) * 6); c.stroke(); } c.fillStyle = "#8a5f3c"; c.beginPath(); c.arc(2, 1, 1.5, 0, 7); c.arc(-2, -2, 1.5, 0, 7); c.fill(); }
  else if (d.o === "steg") { c.fillStyle = "#c98a4b"; c.strokeStyle = "#1d1d1d"; c.lineWidth = 1.4; c.fillRect(-15, -4, 30, 8); c.strokeRect(-15, -4, 30, 8); c.lineWidth = 0.7; for (let x = -11; x < 14; x += 4) { c.beginPath(); c.moveTo(x, -4); c.lineTo(x, 4); c.stroke(); } c.fillStyle = "#f3efe4"; c.lineWidth = 1.3; c.beginPath(); c.ellipse(6, 9, 8, 3.4, 0, 0, 7); c.fill(); c.stroke(); }
  else { c.fillStyle = "#c9c6bf"; c.strokeStyle = "#1d1d1d"; c.lineWidth = 1.4; c.beginPath(); for (let i = 0; i < 6; i++) { const q = d.r * (i % 2 ? 0.8 : 1); c[i ? "lineTo" : "moveTo"](Math.cos(i * 1.047) * q, Math.sin(i * 1.047) * q); } c.closePath(); c.fill(); c.stroke(); }
}
export function baue(b, d) {
  if (d.o === "schilf") { for (let i = 0; i < 6; i++) { const w = i * 1.05 + d.k, x = Math.cos(w) * 0.3, z = Math.sin(w) * 0.3, h = 1.1 + ((i * 7 + d.k * 3) % 5) * 0.14, u = -Math.sin(w) * 0.13, v = Math.cos(w) * 0.13, o = [x * 1.7, h, z * 1.7]; b.viereck("laub", i % 2 ? "#7fae63" : "#9bc07a", [x - u, -0.2, z - v], [x + u, -0.2, z + v], o, o); if (i % 3 === 0) b.zyl("laub", "#8a5f3c", [x, h * 0.7, z], [x, h * 0.95, z], 0.06, 0.06, 5); } }
  else if (d.o === "steg") { b.kiste("holz", "#c98a4b", 0, 0.34, 0, 2.55, 0.1, 0.68); for (const x of [-0.9, 0.2, 1.15]) for (const z of [-0.3, 0.3]) b.zyl("holz", "#8a5f3c", [x, -0.5, z], [x, 0.62, z], 0.05, 0.05, 6); b.kugel("lack", "#f3efe4", 0.5, 0.06, 0.8, 0.7, 0.2, 0.28, 10); b.kiste("holz", "#a8764a", 0.5, 0.24, 0.8, 0.14, 0.05, 0.44); }
  else b.kugel("matt", "#c4c1ba", 0, d.r * M * 0.25, 0, d.r * M, d.r * M * 0.75, d.r * M * 0.85, 6);
}
