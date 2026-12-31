/* Kacheln und Waben mit dem Zeichencode des Spiels malen. Die Funktionen des Spiels (src/modes/welt-strassen.js, src/draw/…) bauen SVG-Elemente.
   Hier nimmt ein winziges Ersatz-Dokument diese Elemente entgegen und macht daraus Striche für die Zeichenfläche. Jede Kachelart wird nur einmal gebaut.
   So sieht der Atlas aus wie das Spiel und macht Änderungen am Zeichencode von selbst mit. */
import { ERSATZ } from "./ersatz.js";
import { makeStrassenBild } from "../../src/modes/welt-strassen.js";
import * as H from "../../src/modes/welt-hilfen.js";
import * as E from "../../src/engine/welt.js";
import * as W from "../../src/engine/wabe.js";
import { mapData, LAND } from "../../src/draw/waben.js";
import { drawStadt } from "../../src/draw/stadt.js";
import { pen, tree, roofTop, ROAD, INK } from "../../src/draw/pen.js";

H.readColors();
/* Strassenarten: 0 Autobahn (hier zwei Richtungen), 1 Haupt-, 2 Dorf-, 3 Quartierstrasse, 4 Gasse, 5 Kiesweg, 6 Fussweg; +b = Brücke */
const ART = ["autobahn", "hauptstrasse", "dorfstrasse", "quartierstrasse", "gasse", "kiesweg", "fussweg"], ZUSATZ = { autobahn: { n: "Autobahn", w: 100, v: 100, c: 1 }, fussweg: { n: "Fussweg", w: 14, v: 10, c: 0 } };
const mitBruecken = S => { const o = { ...S, ...ZUSATZ }; ART.forEach(a => (o[a + "b"] = { ...o[a], bridge: 1 })); return o; }, KACHEL = mitBruecken(E.STREETS); Object.assign(W.STREETS, ZUSATZ); Object.assign(E.STREETS, KACHEL);
const T = 150, RI4 = ["N", "E", "S", "W"], RI6 = ["NO", "O", "SO", "SW", "W", "NW"], svg = ERSATZ.createElementNS("", "svg"); pen(svg);
const bild = makeStrassenBild({ T, HT: 75, STREETS: KACHEL, armKind: (t, d) => (t.ak && t.ak[d]) || t.kind, DIR: E.DIR, el: H.el, C: H.C, ROADC: ROAD, axisOf: H.axisOf, halfAt: H.halfAt, bayAt: H.bayAt, obstF: E.obstF, INSEL: E.INSEL, ENG: E.ENG, BUSW: E.BUSW, tree: () => {}, hash: (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); } });

/* ---------- Ersatz-Elemente → Striche ---------- */
const mal = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const lage = t => { let m = [1, 0, 0, 1, 0, 0]; (t || "").replace(/(\w+)\(([^)]*)\)/g, (_, w, z) => { const a = z.split(/[\s,]+/).filter(Boolean).map(Number); if (w === "translate") m = mal(m, [1, 0, 0, 1, a[0], a[1] || 0]); if (w === "scale") m = mal(m, [a[0], 0, 0, a[1] ?? a[0], 0, 0]); if (w === "rotate") { const r = (a[0] * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r), [x, y] = [a[1] || 0, a[2] || 0]; m = mal(m, [c, s, -s, c, x - c * x + s * y, y - s * x - c * y]); } }); return m; };
function pfad(n) {
  const a = n.a, z = k => +a[k] || 0, p = new Path2D(); let d = null;
  if (n.t === "path") return a.d ? new Path2D(a.d) : null;
  if (n.t === "rect") a.rx ? p.roundRect(z("x"), z("y"), z("width"), z("height"), z("rx")) : p.rect(z("x"), z("y"), z("width"), z("height"));
  else if (n.t === "circle") p.arc(z("cx"), z("cy"), z("r"), 0, 2 * Math.PI);
  else if (n.t === "ellipse") p.ellipse(z("cx"), z("cy"), z("rx"), z("ry"), 0, 0, 2 * Math.PI);
  else if (n.t === "line") { p.moveTo(z("x1"), z("y1")); p.lineTo(z("x2"), z("y2")); }
  else if (n.t === "polygon" || n.t === "polyline") { d = a.points.trim().split(/[\s,]+/).map(Number); for (let i = 0; i < d.length; i += 2) i ? p.lineTo(d[i], d[i + 1]) : p.moveTo(d[i], d[i + 1]); if (n.t === "polygon") p.closePath(); }
  else return null;
  return p;
}
/* Liste von { p, f (Füllung), s (Strich), w, d, o, r (runde Enden) }; gleiche Nachbarn werden zusammengelegt */
function striche(n, M = [1, 0, 0, 1, 0, 0], O = [], v = {}) {
  const a = n.a, m = a.transform ? mal(M, lage(a.transform)) : M, e = { ...v }; for (const k of ["fill", "stroke", "stroke-width", "stroke-dasharray", "stroke-linecap"]) if (a[k] !== undefined) e[k] = a[k]; if (a.opacity !== undefined) e.o = (v.o ?? 1) * +a.opacity;
  if (n.t === "text" && n.textContent) O.push({ t: String(n.textContent), x: m[0] * +a.x + m[2] * +a.y + m[4], y: m[1] * +a.x + m[3] * +a.y + m[5], g: +a["font-size"] * Math.hypot(m[0], m[1]), f: a.fill || INK, b: a["font-weight"] ? "bold " : "", w: Math.atan2(m[1], m[0]), o: 1 });
  const p = pfad(n); if (p) {
    const f = e.fill === undefined ? "#000" : e.fill, s = e.stroke, q = { p: new Path2D(), f: f === "none" || n.t === "line" || f === "transparent" ? null : f, s: !s || s === "none" ? null : s, w: +(e["stroke-width"] ?? 1) * Math.hypot(m[0], m[1]), d: e["stroke-dasharray"] ? String(e["stroke-dasharray"]).split(/[\s,]+/).map(Number) : null, o: e.o ?? 1, r: e["stroke-linecap"] === "round" };
    if (q.f || q.s) { const l = O[O.length - 1], gleich = l && l.f === q.f && l.s === q.s && l.w === q.w && String(l.d) === String(q.d) && l.o === q.o && l.r === q.r && !(q.f && q.s); if (gleich) l.p.addPath(p, new DOMMatrix(m)); else { q.p.addPath(p, new DOMMatrix(m)); O.push(q); } }
  }
  n.c.forEach(k => striche(k, m, O, e)); return O;
}
const G = () => ERSATZ.createElementNS("", "g"), MERK = new Map(), merke = (k, f) => { let q = MERK.get(k); if (!q) { if (MERK.size > 4000) MERK.clear(); MERK.set(k, (q = f())); } return q; };
/* Um (x, y) malen. fein = kleinste Strichbreite in Karteneinheiten, damit man aus der Ferne noch etwas sieht */
export function male(c, L, x, y, fein = 0) {
  if (!L.length) return; c.translate(x, y); c.lineJoin = "round";
  for (const q of L) { if (q.t) { c.save(); c.translate(q.x, q.y); c.rotate(q.w); c.font = `${q.b}${q.g}px "Patrick Hand",sans-serif`; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillStyle = q.f; c.fillText(q.t, 0, 0); c.restore(); continue; } if (q.o !== 1) c.globalAlpha = q.o; if (q.f) { c.fillStyle = q.f; c.fill(q.p); } if (q.s) { c.strokeStyle = q.s; c.lineWidth = Math.max(q.w, q.w > 1 ? fein : fein * 0.6); c.lineCap = q.r ? "round" : "butt"; if (q.d) c.setLineDash(q.d); c.stroke(q.p); if (q.d) c.setLineDash([]); } if (q.o !== 1) c.globalAlpha = 1; }
  c.translate(-x, -y);
}
/* Strassen einer Kachel. A[d] = 1 + Klasse an der Seite d. → [Flächen, Linien], Ursprung in der Mitte der Kachel */
/* bucht: 1 = Ausweichstelle rechts, wenn man vom ersten zum zweiten Arm fährt, −1 = links */
export function strasse(A, wabe, kreisel, bruecke, bucht = 0) {
  return merke("s" + wabe + bucht + !!kreisel + !!bruecke + A.map(w => w & 15).join(), () => {
    const arms = [], ak = {}; let best = 9, zahl = {}; const NA = wabe ? RI6 : RI4; A.forEach((w, d) => { if (!w) return; const k = (w & 15) - 1; if (k > 6) return; arms.push(NA[d]); ak[NA[d]] = ART[k] + (bruecke && !wabe ? "b" : ""); best = Math.min(best, k); zahl[k] = 1; });
    if (!arms.length) return [[], []];
    const t = { x: 0, y: 0, type: "strasse", kind: ART[best] + (bruecke && !wabe ? "b" : ""), arms, ak, signs: {}, kreisel: !!kreisel, bay: !bucht ? null : wabe ? (bucht > 0 ? "R" : "L") : arms[0] === "N" ? (bucht > 0 ? "W" : "E") : bucht > 0 ? "N" : "S" }, gF = G(), gL = G();
    if (wabe) return wabenStrasse(t, bruecke);
    if (arms.length === 2 && ak[arms[0]] !== ak[arms[1]] && H.axisOf(t)) { const v = arms.includes("W") ? "W" : "N"; t.kind = ak[v]; t.to = ak[arms.find(d => d !== v)]; }
    bild.drawRoad(gF, gL, t); const m = [1, 0, 0, 1, -75, -75];
    if (arms.length === 2 && !H.axisOf(t) && Object.keys(zahl).length > 1) arms.forEach(d => { /* Kurve mit zwei Breiten: auf den letzten 30 mm schräg zusammen, wie im Spiel an der Kachelkante */
      const h1 = KACHEL[t.kind].w / 2, h2 = KACHEL[ak[d]].w / 2; if (h1 - h2 < 1) return; const [dx, dy] = E.DIR[d], P = (u, v) => [75 + dx * u - dy * v, 75 + dy * u + dx * v], L = Math.min(32, Math.max(14, (h1 - h2) * 2.2));
      [-1, 1].forEach(s => { const a = P(75 - L, s * h1), b = P(75.5, s * h2), q = P(75.5, s * (h1 + 3)), z = P(75 - L, s * (h1 + 3)); H.el("polygon", { points: [z, a, b, q].map(p => p.join(",")).join(" "), fill: "#fff" }, gL); H.el("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: H.C.pencil, "stroke-width": 1.6, "stroke-linecap": "round" }, gL); }); });
    return [striche(gF, m), striche(gL, m)];
  });
}
/* Waben wie in src/draw/waben.js: zuerst alles dick in Tinte, dann hell darüber */
function wabenStrasse(t, bruecke) {
  const L = { tiles: { "0,0": t }, places: {}, dyn: [] }, m = mapData(L), [x, y] = W.center(t), M = [1, 0, 0, 1, -x, -y], g1 = G(), g2 = G(), P = a => a.map(p => p.join(",")).join(" ");
  m.roads.forEach(r => { H.el("polygon", { points: P(r), fill: INK, stroke: INK, "stroke-width": 2.8, "stroke-linejoin": "round" }, g1); H.el("polygon", { points: P(r), fill: ROAD }, g2); });
  m.circles.filter(k => k.kind !== "insel").forEach(k => { H.el("circle", { cx: k.x, cy: k.y, r: k.r + 1.4, fill: INK }, g1); H.el("circle", { cx: k.x, cy: k.y, r: k.r, fill: ROAD }, g2); });
  m.circles.filter(k => k.kind === "insel").forEach(k => { H.el("circle", { cx: k.x, cy: k.y, r: k.r, fill: "#d9d2c3", stroke: INK, "stroke-width": 1.4 }, g2); H.el("circle", { cx: k.x, cy: k.y, r: Math.max(4, k.r - 8), fill: "#9fd08c", stroke: INK, "stroke-width": 0.9 }, g2); [30, 150, 270].forEach(a0 => { const a1 = a0 - 40, r = W.RING_R, q = w => [k.x + Math.cos((w * Math.PI) / 180) * r, k.y + Math.sin((w * Math.PI) / 180) * r], [a, b] = [q(a0), q(a1)]; H.el("path", { d: `M${a[0]} ${a[1]} A${r} ${r} 0 0 0 ${b[0]} ${b[1]}`, fill: "none", stroke: "#9a9a9a", "stroke-width": 1.6 }, g2); H.el("path", { d: "M0 0 L-8 -5 L-8 5 Z", transform: `translate(${b[0]} ${b[1]}) rotate(${a1 - 90})`, fill: "#9a9a9a" }, g2); }); });
  m.circles.filter(k => k.kind === "wende").forEach(k => H.el("circle", { cx: k.x, cy: k.y, r: 12, fill: "#cfe8c4", stroke: INK, "stroke-width": 1.1 }, g2));
  if (!t.kreisel && t.arms.length === 2 && W.STREETS[t.ak[t.arms[0]]].w >= 60) { const [e, q] = t.arms, A = W.edgeMid(t, e), B = W.edgeMid(t, q), s = { fill: "none", stroke: "#9a9a9a", "stroke-width": 1.4, "stroke-dasharray": "8 7" }; if (W.OPP[e] === q) H.el("path", { d: `M${A[0]} ${A[1]} L${B[0]} ${B[1]}`, ...s }, g2); else { const a = W.arcOf(t, e, q); H.el("path", { d: `M${A[0]} ${A[1]} A${a.R} ${a.R} 0 0 ${a.da > 0 ? 1 : 0} ${B[0]} ${B[1]}`, ...s }, g2); } }
  if (bruecke && t.arms.length === 2 && W.OPP[t.arms[0]] === t.arms[1]) { const { a, n } = W.axisOf(t), h = W.STREETS[t.kind].w / 2 + 4; [-1, 1].forEach(s => H.el("line", { x1: x - a[0] * 75 + n[0] * h * s, y1: y - a[1] * 75 + n[1] * h * s, x2: x + a[0] * 75 + n[0] * h * s, y2: y + a[1] * 75 + n[1] * h * s, stroke: INK, "stroke-width": 2.6 }, g2)); }
  return [striche(g1, M), striche(g2, M)];
}
/* Gleise im Stil des Spiels: Bett, Schwellen, zwei Schienen. B = Bänder aus kern.js (auch Doppelspur und Weichen) */
export function gleis(schluessel, B, wabe, aufStrasse) {
  return merke("g" + wabe + !!aufStrasse + schluessel, () => {
    const O = [], bett = G(), holz = G(), schiene = G(), P = r => r.map(p => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
    B().forEach(q => { if (!aufStrasse && !wabe) H.el("polygon", { points: P([...q.rand[0], ...[...q.rand[1]].reverse()]), fill: H.C.light, opacity: 0.55 }, bett);
      q.gleise.forEach(r => { const D = [0]; for (let i = 1; i < r.length; i++) D.push(D[i - 1] + Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1])); const l = D[r.length - 1], s = aufStrasse ? 6 : wabe ? 5 : 9, n = Math.max(1, Math.round(l / s)); if (aufStrasse && wabe) return; let i = 1;
        for (let k = 0; k < n; k++) { const u = ((k + 0.5) * l) / n; while (i < r.length - 1 && D[i] < u) i++; const t = (u - D[i - 1]) / (D[i] - D[i - 1] || 1), x = r[i - 1][0] + (r[i][0] - r[i - 1][0]) * t, y = r[i - 1][1] + (r[i][1] - r[i - 1][1]) * t, h = Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]) || 1, nx = (-(r[i][1] - r[i - 1][1]) / h) * (wabe ? 13 : 15), ny = ((r[i][0] - r[i - 1][0]) / h) * (wabe ? 13 : 15); H.el("line", { x1: x - nx, y1: y - ny, x2: x + nx, y2: y + ny, stroke: wabe ? "#8a6a4a" : aufStrasse ? H.C.muted : H.C.pencil, "stroke-width": wabe ? 2.6 : aufStrasse ? 1.2 : 2.2, opacity: wabe ? 1 : aufStrasse ? 0.6 : 0.7 }, holz); } });
      q.gleise.forEach(r => [-H.GAUGE, H.GAUGE].forEach(o => H.el("polyline", { points: P(r.map((p, i) => { const a = r[Math.max(0, i - 1)], b = r[Math.min(r.length - 1, i + 1)], h = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - ((b[1] - a[1]) / h) * o, p[1] + ((b[0] - a[0]) / h) * o]; })), fill: "none", stroke: INK, "stroke-width": wabe ? 1.6 : 1.3 }, schiene))); });
    return [striche(bett, undefined, O), striche(holz), striche(schiene)];
  });
}
/* Baum (0 rund, 1 Stern), sechs leicht verschiedene von jeder Sorte */
export const baum = (art, nr, s = 1) => merke(`b${art}${nr % 6}/${Math.round(s * 10)}`, () => { const g = G(); tree(g, 0, 0, Math.round(s * 10) / 10, art ? 1 : 0); return striche(g); });
/* Stadt: Kachel mit den Häusern des Spiels oder Wabe mit Dächern */
export const stadt = (s, z) => merke(`S${s},${z}`, () => { const g = G(); drawStadt(H.el, g, s, z, H.C.pencil); return striche(g, [1, 0, 0, 1, -75 - s * T, -75 - z * T]); });
export const dorf = nr => merke("D" + (nr % 4), () => { const g = G(); [[-44, -40, 40, 30], [8, -46, 34, 28], [-30, 6, 30, 38], [14, 0, 44, 30], [-8, 44, 38, 26]].forEach(([x, y, w, h]) => roofTop(g, x, y, w, h, ["#e9a089", "#d9d2c3", "#c9a77a"][(x + y + 300) % 3])); return striche(g); });
export const tafel = (art, zahl) => merke("T" + art + zahl, () => { const g = G(); if (art === "stopp") H.signStop(g, 0, 0); else if (art === "kein") H.signYield(g, 0, 0); else if (art === "haupt") H.signPrio(g, 0, 0); else H.signSpeed(g, 0, 0, zahl); return striche(g); });
export const haus = nr => merke("h" + (nr % 3), () => { const g = G(); roofTop(g, -14, -10, 28, 20, ["#ff5a4e", "#e9a089", "#c9a77a"][nr % 3]); return striche(g); });
export { LAND }; export const FARBE = H.C;
