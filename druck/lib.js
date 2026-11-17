/* Druckvorlagen · gemeinsame Bausteine: Seiten, Zeichnungen im Stil D (gleicher Stift wie im Spiel), Masse in mm. */
import * as P from "../src/draw/pen.js";
import * as ES from "../src/engine/strasse.js";
export { P };
export const VT = ES.VT;
export const fmt = m => Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
export const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export const PC = P.PCOL;
let DOC = "";
export const setDoc = d => { DOC = d; };

/* ---------- Seiten ---------- */
export function page(title, sub, o = {}) {
  const p = document.createElement("section"); p.className = "page" + (o.wide ? " wide" : "") + (o.cards ? " cardpage" : "") + (o.quer ? " quer" : "") + (o.nofoot ? " nofoot" : "");
  const c = document.createElement("div"); c.className = "pc"; p.appendChild(c);
  if (title) c.insertAdjacentHTML("beforeend", `<header><h1>${o.plain ? esc(title) : `<span>${esc(title)}</span>`}</h1>${sub ? `<p class="sub">${sub}</p>` : ""}</header>`);
  const f = document.createElement("div"); f.className = "foot";
  f.innerHTML = `<span>Aneinander vorbei · ${esc(DOC)}</span>${o.mass ? `<span class="mass"><i></i>10 cm, bitte nachmessen</span>` : "<span></span>"}<span class="pn"></span>`;
  p.appendChild(f); document.body.appendChild(p); return c;
}
export function add(c, html) { c.insertAdjacentHTML("beforeend", html); return c.lastElementChild; }
export function numberPages(even = true) {
  if (even && document.querySelectorAll(".page").length % 2) { const c = page("Notizen", "Platz für eure Ideen, Pläne und Zeichnungen."); add(c, `<div class="box soft fill"></div>`); }
  document.querySelectorAll(".page").forEach((p, i) => { p.querySelector(".pn").textContent = i + 1; });
}

/* ---------- SVG ---------- */
/* w,h in mm auf dem Papier; vb = Ausschnitt in Spiel-mm. scale 1 = 1:1 */
export function svg(w, h, vb) { const s = P.el("svg", { width: w + "mm", height: h + "mm", viewBox: vb || `0 0 ${w} ${h}`, xmlns: P.NS }); P.pen(s); return s; }
export function fig(c, s, cls = "fig") { const d = document.createElement("div"); d.className = cls; d.appendChild(s); c.appendChild(d); return d; }
export function g(p, tr) { return P.el("g", { transform: tr }, p); }
export function veh(p, key, x, y, ang = 0, col = PC[0], o = {}) {
  const t = VT[key] || { L: 290, W: 34 }; const gg = g(p, `translate(${x} ${y}) rotate(${ang})`);
  if (key === "zug") { const n = 4, l = t.L / n; for (let k = 0; k < n; k++) { const sg = g(gg, `translate(${t.L / 2 - l / 2 - k * l} 0)`); P.vehicleTop(sg, "seg", l - 1.5, t.W, col, { first: k === 0, last: k === n - 1, cab2: true }); } }
  else P.vehicleTop(gg, key, t.L, t.W, col, o);
  return gg;
}
export const txt = P.txt;
/* Strassenband: von x0 bis x1, Mitte bei y, Breite w (mm). o.bay {x0,x1,side}, o.bus side, o.dash */
export function road(p, x0, x1, y, w, o = {}) {
  const top = y - w / 2, bot = y + w / 2;
  P.el("rect", { x: x0, y: top, width: x1 - x0, height: w, fill: P.ROAD }, p);
  if (o.bay) { const b = o.bay, d = 30, s = 20, yy = b.side < 0 ? top : bot, dy = b.side < 0 ? -d : d;
    P.el("path", { d: `M${b.x0 - s} ${yy} L${b.x0} ${yy + dy} H${b.x1} L${b.x1 + s} ${yy} Z`, fill: P.ROAD }, p);
    P.el("path", { d: `M${x0} ${yy} H${b.x0 - s} L${b.x0} ${yy + dy} H${b.x1} L${b.x1 + s} ${yy} H${x1}`, fill: "none", stroke: P.INK, "stroke-width": 1.4 }, p);
    P.line(p, x0, b.side < 0 ? bot : top, x1, b.side < 0 ? bot : top); }
  else { P.line(p, x0, top, x1, top); P.line(p, x0, bot, x1, bot); }
  if (o.bus) { const yb = o.bus > 0 ? bot - 32.5 : top + 32.5; P.line(p, x0, yb, x1, yb, { sw: 1.2, stroke: "#bbb" }); txt(p, (x0 + x1) / 2, (o.bus > 0 ? bot - 12 : top + 20), "BUS", { size: 11, fill: "#9a9a9a", cls: "num", bold: 1 }); }
  if (o.dash !== false) P.line(p, x0 + 4, o.mid ?? y, x1 - 4, o.mid ?? y, { sw: 1.1, dash: "8 7", stroke: "#9a9a9a" });
  return { top, bot };
}
export function arrow(p, x0, y0, x1, y1, col = P.INK) {
  P.line(p, x0, y0, x1, y1, { sw: 1.4, stroke: col }); const a = Math.atan2(y1 - y0, x1 - x0), s = 5;
  P.el("path", { d: `M${x1} ${y1} L${x1 - s * Math.cos(a - .5)} ${y1 - s * Math.sin(a - .5)} L${x1 - s * Math.cos(a + .5)} ${y1 - s * Math.sin(a + .5)} Z`, fill: col }, p);
}
export function hup(p, x, y) { const gg = g(p, `translate(${x} ${y})`); P.el("path", { d: "M-14 -9 L-4 -4 L0 -14 L5 -4 L15 -8 L8 1 L16 7 L4 6 L1 16 L-4 6 L-15 9 L-8 1 Z", fill: P.C.yel, stroke: P.INK, "stroke-width": 1 }, gg); txt(gg, 0, 3.5, "HUP!", { size: 7.5, cls: "num", bold: 1 }); return gg; }
export function sign(p, kind, x, y, s = 1) { const gg = g(p, `translate(${x} ${y}) scale(${s})`);
  if (kind === "stop") { const pts = []; for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * Math.PI * 2; pts.push([Math.cos(a) * 10, Math.sin(a) * 10]); } P.el("polygon", { points: pts.map(q => q.join(",")).join(" "), fill: P.C.tail, stroke: P.INK, "stroke-width": .8 }, gg);
    P.el("rect", { x: -8, y: -3.4, width: 16, height: 6.8, fill: "#fff" }, gg); txt(gg, 0, 2.2, "STOP", { size: 5.4, cls: "num", bold: 1 }); }
  else if (kind === "vortritt") { P.el("path", { d: "M-11 -8 H11 L0 11 Z", fill: "#fff", stroke: P.C.tail, "stroke-width": 2.6, "stroke-linejoin": "round" }, gg); }
  else if (kind === "rechts") { P.el("path", { d: "M0 -11 L11 8 H-11 Z", fill: "#fff", stroke: P.C.tail, "stroke-width": 2.6, "stroke-linejoin": "round" }, gg); P.el("path", { d: "M0 -3 V5 M-3 0 H3", stroke: P.INK, "stroke-width": 1.4 }, gg); }
  else if (kind === "frage") { P.el("circle", { r: 10, fill: "#fff", stroke: P.INK, "stroke-width": 1.2 }, gg); txt(gg, 0, 4.5, "?", { size: 14 }); }
  else if (kind === "halt") { P.el("rect", { x: -9, y: -9, width: 18, height: 18, rx: 2, fill: P.C.yel, stroke: P.INK, "stroke-width": 1 }, gg); txt(gg, 0, 3.6, s.line || "7", { size: 10, cls: "num", bold: 1 }); }
  else if (kind === "unfall") { P.el("path", { d: "M0 -11 L11 8 H-11 Z", fill: P.C.yel, stroke: P.INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, gg); txt(gg, 0, 5.5, "!", { size: 12, cls: "num", bold: 1 }); }
  return gg; }
/* Ausschnitt einer Spielkarte: svgText aus karten.json, vb in Spiel-mm, Breite auf dem Papier in mm */
export function crop(svgText, vb, wmm) { const d = document.createElement("div"); d.innerHTML = svgText; const s = d.firstElementChild;
  if (vb) s.setAttribute("viewBox", vb); const [, , vw, vh] = s.getAttribute("viewBox").split(/\s+/).map(Number);
  s.setAttribute("width", wmm + "mm"); s.setAttribute("height", (wmm * vh / vw) + "mm"); s.setAttribute("xmlns", P.NS); return s; }
export function mapBox(c, svgText, maxH) { const d = document.createElement("div"); d.className = "map"; d.innerHTML = svgText; const s = d.firstElementChild;
  s.setAttribute("preserveAspectRatio", "xMidYMid meet"); if (maxH) s.style.maxHeight = maxH + "mm"; c.appendChild(d); return s; }
/* Tempo-Lineal 1:1 */
export function lineal(p, x, y, n = 6) {
  P.el("rect", { x, y, width: n * 30 + 8, height: 14, fill: "#fff", stroke: P.INK, "stroke-width": .5 }, p);
  for (let k = 0; k <= n; k++) { const xx = x + 4 + k * 30; P.line(p, xx, y, xx, y + (k ? 7 : 10), { sw: k ? .6 : 1 }); if (k) { txt(p, xx - 15, y + 6, String(k), { size: 5, cls: "num", bold: 1 }); txt(p, xx - 15, y + 12, k * 10 + " km/h", { size: 3.6, cls: "num" }); } }
  for (let k = 0; k < n * 6; k++) P.line(p, x + 4 + k * 5, y, x + 4 + k * 5, y + 2.4, { sw: .3 });
}
export function minuten(p, x, y, a, b, w = 182) {
  const n = b - a + 1, cw = w / n; P.el("rect", { x, y, width: w, height: 11, fill: "#fff", stroke: P.INK, "stroke-width": .5 }, p);
  for (let k = 0; k < n; k++) { if (k) P.line(p, x + k * cw, y, x + k * cw, y + 11, { sw: .3 }); txt(p, x + k * cw + cw / 2, y + 7, fmt(a + k), { size: Math.min(3.8, cw * .3), cls: "num" }); }
}
