/* Spielheft Kachelwelt: Zeichnungsanleitung für die Kacheln und Vortrittsregeln mit Bildern.
   Masse wie im Spiel (src/engine/welt.js): Kachel 150 mm, gerade 5 Felder, Abbiegen und Kurve 4 Felder (Mittellinie, Radius 75 mm). */
import { add, svg, fig, veh, sign, txt, arrow, P, PC } from "./lib.js";
import * as E from "../src/engine/welt.js";

const T = 150, INK = P.INK, ROAD = P.ROAD, GREY = "#9a9a9a";
const W = k => E.STREETS[k].w;
const el = (n, a, p) => P.el(n, a, p);
const ln = (p, x1, y1, x2, y2, o = {}) => el("line", { x1, y1, x2, y2, stroke: o.stroke || INK, "stroke-width": o.sw || 1.4, "stroke-dasharray": o.dash || null, "stroke-linecap": "round" }, p);
const num = (p, x, y, n, col = "#fff") => { el("circle", { cx: x, cy: y, r: 9, fill: col, stroke: INK, "stroke-width": 1.2 }, p); txt(p, x, y + 4.2, String(n), { size: 12, bold: 1, cls: "num" }); };
const box = (d, t, s, x) => { const b = add(d, `<div class="box" style="padding:2mm 3mm;gap:1mm"><h3>${t}</h3></div>`); fig(b, s); add(b, `<p style="font-size:8.4pt">${x}</p>`); return b; };

/* ---------- Strassenstücke als Bänder (für Regelbilder) ---------- */
/* Kreuzung oder Einmündung: Mitte cx,cy; wh Breite der waagrechten Strasse, wv der senkrechten; arms z. B. "NESW" */
function xroad(s, cx, cy, wh, wv, arms, vb) {
  const [X1, Y1] = vb, hh = wh / 2, hv = wv / 2;
  const R = (x, y, w, h) => el("rect", { x, y, width: w, height: h, fill: ROAD }, s);
  if (arms.includes("W")) R(0, cy - hh, cx, wh); if (arms.includes("E")) R(cx, cy - hh, X1 - cx, wh);
  if (arms.includes("N")) R(cx - hv, 0, wv, cy); if (arms.includes("S")) R(cx - hv, cy, wv, Y1 - cy);
  R(cx - hv, cy - hh, wv, wh);
  const e = (x1, y1, x2, y2) => ln(s, x1, y1, x2, y2), has = k => arms.includes(k);
  if (has("W")) { e(0, cy - hh, cx - hv, cy - hh); e(0, cy + hh, cx - hv, cy + hh); } else e(cx - hv, cy - hh, cx - hv, cy + hh);
  if (has("E")) { e(cx + hv, cy - hh, X1, cy - hh); e(cx + hv, cy + hh, X1, cy + hh); } else e(cx + hv, cy - hh, cx + hv, cy + hh);
  if (has("N")) { e(cx - hv, 0, cx - hv, cy - hh); e(cx + hv, 0, cx + hv, cy - hh); } else e(cx - hv, cy - hh, cx + hv, cy - hh);
  if (has("S")) { e(cx - hv, cy + hh, cx - hv, Y1); e(cx + hv, cy + hh, cx + hv, Y1); } else e(cx - hv, cy + hh, cx + hv, cy + hh);
  // Mittellinien gestrichelt, nicht in der Kreuzung
  const d = (x1, y1, x2, y2) => ln(s, x1, y1, x2, y2, { stroke: GREY, sw: 1.1, dash: "8 7" });
  if (arms.includes("W")) d(0, cy, cx - hv - 4, cy); if (arms.includes("E")) d(cx + hv + 4, cy, X1, cy);
  if (arms.includes("N")) d(cx, 0, cx, cy - hh - 4); if (arms.includes("S")) d(cx, cy + hh + 4, cx, Y1);
}
const path = (s, d, o = {}) => el("path", { d, fill: "none", stroke: o.stroke || INK, "stroke-width": o.sw || 1.2, "stroke-dasharray": o.dash || "4 3", "stroke-linecap": "round" }, s);
function pfeilspitze(s, x, y, ang, col = INK) { el("path", { d: "M0 0 L-7 -4 L-7 4 Z", fill: col, transform: `translate(${x} ${y}) rotate(${ang})` }, s); }

/* ---------- Seite «Wer darf zuerst?» ---------- */
export function vortrittRegeln(c) {
  const d = add(c, `<div class="g2"></div>`);
  const VB = [300, 130], cx = 150, cy = 40, q = W("quartierstrasse"), L = q / 4; // Spurmitte: ein Viertel der Breite neben der Mitte
  const S = () => svg(82, 35.5, "0 0 300 130");
  { const s = S(); xroad(s, cx, cy, q, q, "NESW", VB);
    veh(s, "auto", cx - q / 2 - 30, cy + L, 0, PC[0]); veh(s, "auto", cx + L, cy + q / 2 + 30, -90, PC[1]);
    num(s, cx + L + 26, cy + q / 2 + 18, 1); num(s, cx - q / 2 - 30, cy + L + 26, 2);
    box(d, "Rechtsvortritt", s, "Keine Tafel: Wer von rechts kommt, fährt zuerst. Blau kommt für Rot von rechts."); }
  { const s = S(); xroad(s, cx, cy, q, q, "EWS", VB); ln(s, cx, cy + q / 2 + 2, cx + q / 2, cy + q / 2 + 2, { sw: 3 }); sign(s, "stop", cx + q / 2 + 16, cy + q / 2 + 14, .9);
    veh(s, "auto", cx + L, cy + q / 2 + 30, -90, PC[1]); veh(s, "auto", cx + 70, cy - L, 180, PC[0]);
    num(s, cx + 70, cy - L - 22, 1); num(s, cx - 12, cy + q / 2 + 30, 2);
    box(d, "Stopp", s, "Ganz anhalten: eine Runde Tempo 0. Dann fahren, wenn frei ist. Die anderen fahren zuerst."); }
  { const s = S(); xroad(s, cx, cy, q, q, "EWS", VB); ln(s, cx, cy + q / 2 + 2, cx + q / 2, cy + q / 2 + 2, { sw: 1.6, dash: "4 3" }); sign(s, "vortritt", cx + q / 2 + 16, cy + q / 2 + 14, .9);
    veh(s, "auto", cx + L, cy + q / 2 + 30, -90, PC[1]); veh(s, "auto", cx - 75, cy + L, 0, PC[0]);
    num(s, cx - 75, cy + L + 24, 1); num(s, cx - 12, cy + q / 2 + 30, 2);
    box(d, "Kein Vortritt", s, "Dreieck mit roter Spitze nach unten: die anderen zuerst lassen. Ist frei, muss man nicht anhalten."); }
  { const s = S(); xroad(s, cx, cy, q, q, "NESW", VB); txt(s, cx, cy + 14, "?", { size: 40, bold: 1 });
    veh(s, "auto", cx - q / 2 - 30, cy + L, 0, PC[0]); veh(s, "auto", cx + L, cy + q / 2 + 30, -90, PC[1]); sign(s, "frage", cx + q / 2 + 18, cy - q / 2 - 14, .9);
    box(d, "Kreuzung mit «?»", s, "Keine Regel. Ihr entscheidet gemeinsam, wer zuerst fährt."); }
  { const s = S(); xroad(s, cx, cy, q, q, "NESW", VB);
    veh(s, "auto", cx - q / 2 - 30, cy + L, 0, PC[0]); path(s, `M${cx - q / 2 - 2} ${cy + L} Q${cx + L} ${cy + L} ${cx + L} ${cy - q / 2 - 18}`, { stroke: PC[0], sw: 1.6 }); pfeilspitze(s, cx + L, cy - q / 2 - 18, -90, PC[0]);
    veh(s, "auto", cx + q / 2 + 34, cy - L, 180, PC[1]); path(s, `M${cx + q / 2 + 6} ${cy - L} L${cx - q / 2 - 30} ${cy - L}`, { stroke: PC[1], sw: 1.6 }); pfeilspitze(s, cx - q / 2 - 30, cy - L, 180, PC[1]);
    num(s, cx + q / 2 + 34, cy - L - 22, 1); num(s, cx - q / 2 - 30, cy + L + 24, 2);
    box(d, "Links abbiegen", s, "Wer links abbiegt, lässt den Gegenverkehr zuerst, auch wenn er sonst Vortritt hätte."); }
  { const s = S(); xroad(s, cx, cy, q, q, "NESW", VB);
    const Q = (x, y, col) => el("rect", { x, y, width: q / 2, height: q / 2, fill: col, opacity: .35 }, s);
    Q(cx - q / 2, cy, PC[0]); Q(cx, cy, PC[1]); Q(cx, cy - q / 2, PC[1]);
    ln(s, cx, cy - q / 2, cx, cy + q / 2, { sw: .8, dash: "3 2" }); ln(s, cx - q / 2, cy, cx + q / 2, cy, { sw: .8, dash: "3 2" });
    veh(s, "auto", cx - q / 2 - 30, cy + L, 0, PC[0]); path(s, `M${cx - q / 2 - 2} ${cy + L} Q${cx - L} ${cy + L} ${cx - L} ${cy + q / 2 + 20}`, { stroke: PC[0], sw: 1.6 }); pfeilspitze(s, cx - L, cy + q / 2 + 20, 90, PC[0]);
    veh(s, "auto", cx + L, cy + q / 2 + 30, -90, PC[1]); path(s, `M${cx + L} ${cy + q / 2 + 2} L${cx + L} ${cy - q / 2 - 18}`, { stroke: PC[1], sw: 1.6 }); pfeilspitze(s, cx + L, cy - q / 2 - 18, -90, PC[1]);
    box(d, "Kreuzungsmitte", s, "Sie hat vier Viertel. Rechts abbiegen braucht 1 Viertel, geradeaus 2, links 3. Wer verschiedene Viertel braucht, darf gleichzeitig hinein."); }
  { const s = S(), wh = W("hauptstrasse"), wv = W("gasse"), cy = 44; xroad(s, cx, cy, wh, wv, "NESW", VB);
    veh(s, "auto", cx - wv / 2 - 32, cy + wh / 4, 0, PC[0]); veh(s, "auto", cx + wv / 4, cy + wh / 2 + 30, -90, PC[1]);
    num(s, cx - wv / 2 - 32, cy + wh / 4 + 24, 1); num(s, cx + wv / 4 + 24, cy + wh / 2 + 18, 2);
    box(d, "Breite vor schmaler Strasse", s, "Kreuzt eine schmale Strasse eine breitere, hat die breitere Vortritt."); }
  { const s = svg(82, 35.5, "0 0 300 130"), y = 65, a = W("dorfstrasse") / 2, b = W("gasse") / 2;
    el("path", { d: `M0 ${y - a} H100 L120 ${y - b} H200 L220 ${y - a} H300 V${y + a} H220 L200 ${y + b} H120 L100 ${y + a} H0 Z`, fill: ROAD }, s);
    [-1, 1].forEach(sg => el("path", { d: `M0 ${y + sg * a} H100 L120 ${y + sg * b} H200 L220 ${y + sg * a} H300`, fill: "none", stroke: INK, "stroke-width": 1.4 }, s));
    ln(s, 0, y, 96, y, { stroke: GREY, sw: 1.1, dash: "8 7" }); ln(s, 224, y, 300, y, { stroke: GREY, sw: 1.1, dash: "8 7" });
    veh(s, "auto", 165, y + 8, 0, PC[0]); veh(s, "auto", 258, y - a / 2, 180, PC[1]);
    num(s, 165, y + 40, 1); num(s, 258, y - a / 2 - 24, 2);
    box(d, "Engstelle", s, "Passen zwei Fahrzeuge nicht aneinander vorbei, darf nur eines hinein. Wer schon drin ist, fährt zuerst. Die anderen warten davor oder in einer Ausweichstelle."); }
}

/* ---------- Seite «Kacheln zeichnen» ---------- */
const KV = "-14 -14 178 178";
function kachel(s) { el("rect", { x: 0, y: 0, width: T, height: T, fill: "#fff", stroke: "#8a8a8a", "stroke-width": 1, "stroke-dasharray": "5 3" }, s); }
function gerade(s, w, o = {}) { const y0 = T / 2 - w / 2; el("rect", { x: 0, y: y0, width: T, height: w, fill: ROAD }, s); ln(s, 0, y0, T, y0); ln(s, 0, y0 + w, T, y0 + w);
  if (o.mitte !== false) ln(s, 4, T / 2, T - 4, T / 2, { stroke: GREY, sw: 1.1, dash: "8 7" }); }
function felderGerade(s, y, n = 5) { for (let k = 0; k <= n; k++) ln(s, k * 30, y, k * 30, y + 8, { sw: 1.2 }); for (let k = 0; k < n; k++) txt(s, k * 30 + 15, y + 17, String(k + 1), { size: 12, cls: "num", bold: 1 }); }
/* Kurve von links (W) nach unten (S): Mittelpunkt in der Ecke unten links */
function kurve(s, w, rail) {
  const r0 = T / 2 - w / 2, r1 = T / 2 + w / 2;
  if (!rail) { el("path", { d: `M0 ${T - r1} A${r1} ${r1} 0 0 1 ${r1} ${T} L${r0} ${T} A${r0} ${r0} 0 0 0 0 ${T - r0} Z`, fill: ROAD }, s);
    [r0, r1].forEach(r => el("path", { d: `M0 ${T - r} A${r} ${r} 0 0 1 ${r} ${T}`, fill: "none", stroke: INK, "stroke-width": 1.4 }, s));
    el("path", { d: `M0 ${T / 2} A75 75 0 0 1 75 ${T}`, fill: "none", stroke: GREY, "stroke-width": 1.1, "stroke-dasharray": "8 7" }, s); }
  else { for (let k = 0; k <= 12; k++) { const a = (k + .5) / 13 * Math.PI / 2, sx = Math.sin(a), cy = -Math.cos(a); ln(s, sx * 60, T + cy * 60, sx * 90, T + cy * 90, { stroke: "#8a6a4a", sw: 3 }); }
    [75 - 8.25, 75 + 8.25].forEach(r => el("path", { d: `M0 ${T - r} A${r} ${r} 0 0 1 ${r} ${T}`, fill: "none", stroke: INK, "stroke-width": 2 }, s)); }
  const ro = rail ? 95 : r1 + 2;
  for (let k = 0; k <= 4; k++) { const a = k / 4 * Math.PI / 2; ln(s, Math.sin(a) * ro, T - Math.cos(a) * ro, Math.sin(a) * (ro + 8), T - Math.cos(a) * (ro + 8), { sw: 1.2 }); }
  for (let k = 0; k < 4; k++) { const a = (k + .5) / 4 * Math.PI / 2; txt(s, Math.sin(a) * (ro + 15), T - Math.cos(a) * (ro + 15) + 4, String(k + 1), { size: 12, cls: "num", bold: 1 }); }
  el("circle", { cx: 0, cy: T, r: 3, fill: INK }, s);
}
function abbiegen(s, from, to, col) { // Weg auf der Mittellinie, Mittelpunkt in der Kachelecke
  const P0 = { W: [0, 75], E: [T, 75], N: [75, 0], S: [75, T] }, a = P0[from], b = P0[to];
  const cx = (from === "E" || to === "E") ? T : 0, cy = (from === "S" || to === "S") ? T : 0;
  const sweep = ((a[0] - cx) * (b[1] - cy) - (a[1] - cy) * (b[0] - cx)) > 0 ? 1 : 0;
  el("path", { d: `M${a[0]} ${a[1]} A75 75 0 0 ${sweep} ${b[0]} ${b[1]}`, fill: "none", stroke: col, "stroke-width": 2, "stroke-dasharray": "5 3" }, s);
}
function gleis(s, ns) { const g = el("g", { transform: ns ? `rotate(90 75 75)` : "" }, s);
  for (let x = 6; x < T; x += 12) ln(g, x, 75 - 15, x, 75 + 15, { stroke: "#8a6a4a", sw: 3 });
  [75 - 8.25, 75 + 8.25].forEach(y => ln(g, 0, y, T, y, { sw: 2 })); }

export function kachelnZeichnen(c) {
  add(c, `<div class="g3">
    <div class="box" style="padding:2mm 3mm"><div class="step"><span class="n">1</span><div><b>Quadrat</b>15 × 15 cm. Durch die Mitte je eine Linie quer und längs.</div></div></div>
    <div class="box" style="padding:2mm 3mm"><div class="step"><span class="n">2</span><div><b>Strasse</b>Die halbe Breite auf beide Seiten der Mittellinie.</div></div></div>
    <div class="box" style="padding:2mm 3mm"><div class="step"><span class="n">3</span><div><b>Felder</b>Gerade 5 Felder, Kurve und Abbiegen 4 Felder.</div></div></div></div>`);
  const t = add(c, `<table class="kompakt"><thead><tr><th>Strasse</th><th>Breite</th><th>Tempo gerade</th><th>Kurve, Kreuzung</th><th>Wer passt aneinander vorbei?</th></tr></thead><tbody></tbody></table>`).querySelector("tbody");
  const WHO = { hauptstrasse: "Bus und Bus", dorfstrasse: "Bus und Bus, knapp", quartierstrasse: "Auto und Auto ja, Bus und Auto nein", gasse: "Auto und Velo ja, Auto und Auto nein", "brücke": "wie die Gasse", kiesweg: "Velo und Töff ja, Auto und Velo nein" };
  ["hauptstrasse", "dorfstrasse", "quartierstrasse", "gasse", "brücke", "kiesweg"].forEach(k => { const st = E.STREETS[k];
    t.insertAdjacentHTML("beforeend", `<tr><td><b>${st.n}</b></td><td>${st.w} mm = ${st.w / 5} Häuschen</td><td>${st.v / 10} Felder</td><td>${Math.min(3, st.v / 10)} Felder</td><td>${WHO[k]}</td></tr>`); });
  add(c, `<p class="small" style="margin:0">Zwei Fahrzeuge passen aneinander vorbei, wenn die Strasse mindestens 3 mm breiter ist als beide zusammen. Breiten der Fahrzeuge: Seite «Fahrzeuge».</p>`);
  const d = add(c, `<div class="g4" style="gap:2mm"></div>`);
  const K = (titel, text, draw) => { const s = svg(31, 31, KV); kachel(s); draw(s); const b = add(d, `<div class="box" style="padding:1.6mm 2mm;gap:.6mm;align-items:center"></div>`); b.appendChild(s);
    add(b, `<b class="hand" style="font-size:11.5pt">${titel}</b>`); add(b, `<span class="small" style="text-align:center;line-height:1.25">${text}</span>`); };
  const dorf = W("dorfstrasse"), q = W("quartierstrasse");
  K("Gerade", "5 Felder: alle 3 cm ein Strich", s => { gerade(s, dorf); felderGerade(s, T / 2 + dorf / 2 + 2); });
  K("Kurve", "Zirkel in die Ecke: 7,5 cm minus und plus die halbe Breite. 4 Felder", s => kurve(s, q));
  K("Einmündung", "geradeaus 5 Felder, abbiegen 4 Felder", s => { xroad(s, 75, 75, dorf, dorf, "EWS", [T, T]); abbiegen(s, "W", "S", PC[0]); abbiegen(s, "E", "S", PC[1]); });
  K("Kreuzung", "abbiegen immer im Bogen um die Ecke, 4 Felder", s => { xroad(s, 75, 75, q, q, "NESW", [T, T]); abbiegen(s, "W", "S", PC[0]); abbiegen(s, "W", "N", PC[1]); abbiegen(s, "E", "N", PC[2]); abbiegen(s, "E", "S", PC[3]); });
  K("Ausweichstelle", "Bucht 6 Häuschen tief, 12 lang, Enden 4 Häuschen schräg", s => { const y1 = T / 2 + q / 2;
    el("path", { d: `M25 ${y1} L45 ${y1 + 30} H105 L125 ${y1}`, fill: ROAD, stroke: INK, "stroke-width": 1.4 }, s); gerade(s, q); ln(s, 26, y1, 124, y1, { stroke: ROAD, sw: 3.2 });
    txt(s, 75, y1 + 24, "12 H", { size: 11 }); txt(s, 135, y1 + 22, "6 H", { size: 11 }); });
  K("Sackgasse", "Wendeplatz: Kreis mit Radius 12,5 Häuschen. Nur Fahrzeuge bis 14 Häuschen Länge wenden", s => { el("rect", { x: 0, y: 75 - q / 2, width: 75, height: q, fill: ROAD }, s);
    el("circle", { cx: 75, cy: 75, r: 62.5, fill: ROAD, stroke: INK, "stroke-width": 1.4 }, s); el("rect", { x: 0, y: 75 - q / 2 + .8, width: 20, height: q - 1.6, fill: ROAD }, s);
    ln(s, 0, 75 - q / 2, 20, 75 - q / 2); ln(s, 0, 75 + q / 2, 20, 75 + q / 2); el("circle", { cx: 75, cy: 75, r: 14, fill: "#cfe8c4", stroke: INK, "stroke-width": 1 }, s); });
  K("Brücke", "8 Häuschen breit, ganze Kachel, darunter der Fluss", s => { el("rect", { x: 30, y: 0, width: 90, height: T, fill: "#bfe2ff" }, s); gerade(s, W("brücke"), { mitte: false });
    ln(s, 0, 75 - 23, T, 75 - 23, { sw: 2.4 }); ln(s, 0, 75 + 23, T, 75 + 23, { sw: 2.4 }); });
  K("Gleis", "Schienen 16,5 mm auseinander, Schwellen 6 Häuschen. 5 Felder", s => { gleis(s); felderGerade(s, 75 + 22); });
  K("Gleis in der Kurve", "gleich wie die Strassenkurve: 4 Felder", s => kurve(s, 0, true));
  K("Bahnübergang", "Schranken 8 Häuschen neben der Gleismitte, rechts der Strasse", s => { gerade(s, dorf); gleis(s, true);
    el("rect", { x: 45, y: 75 - dorf / 2, width: 60, height: dorf, fill: "#e33", opacity: .12 }, s);
    ln(s, 35, 75, 35, 75 + dorf / 2 + 6, { stroke: "#e33", sw: 3 }); ln(s, 115, 75, 115, 75 - dorf / 2 - 6, { stroke: "#e33", sw: 3 }); });
  K("Busspur", "zusätzlich 6,5 Häuschen breit, auf der rechten Seite", s => { const h = W("hauptstrasse"), y0 = 75 - (h + 32) / 2;
    el("rect", { x: 0, y: y0, width: T, height: h + 32, fill: ROAD }, s); ln(s, 0, y0, T, y0); ln(s, 0, y0 + h + 32, T, y0 + h + 32); ln(s, 0, y0 + h, T, y0 + h, { sw: 1.4 });
    ln(s, 4, y0 + h / 2, T - 4, y0 + h / 2, { stroke: GREY, sw: 1.1, dash: "8 7" }); txt(s, 75, y0 + h + 22, "BUS", { size: 15, bold: 1, fill: "#999" }); });
}

/* ---------- Um die Kurve (Bild für die Regel) ---------- */
export function kurveRegel() {
  const s = svg(82, 41, "0 0 300 150"), w = W("quartierstrasse"), cx = 120, cy = 44, r = 80;
  const p = `M0 ${cy + r} H${cx} A${r} ${r} 0 0 0 ${cx + r} ${cy} V-10`;
  el("path", { d: p, fill: "none", stroke: INK, "stroke-width": w + 2.8 }, s); el("path", { d: p, fill: "none", stroke: ROAD, "stroke-width": w }, s);
  el("path", { d: p, fill: "none", stroke: GREY, "stroke-width": 1.1, "stroke-dasharray": "8 7" }, s);
  const a = Math.PI * .3; veh(s, "bus", cx + Math.cos(a) * (r - 24), cy + Math.sin(a) * (r - 24), -36, PC[1], { line: "7" });
  veh(s, "auto", cx + r - w / 4, 16, 90, PC[0]); num(s, cx + r + 28, 18, 2); num(s, 118, 95, 1);
  return s;
}

/* ---------- Züge und Busse als Regelboxen (Stil wie die anderen Regeln) ---------- */
const SC = () => svg(82, 26.2, "0 0 300 96");
function schienen(s, y, x0 = 0, x1 = 300) { for (let x = x0 + 4; x < x1; x += 10) ln(s, x, y - 13, x, y + 13, { stroke: "#8a6a4a", sw: 2.6 }); [y - 8.25, y + 8.25].forEach(yy => ln(s, x0, yy, x1, yy, { sw: 1.6 })); }
function schienenV(s, x) { for (let y = 2; y < 96; y += 10) ln(s, x - 13, y, x + 13, y, { stroke: "#8a6a4a", sw: 2.6 }); [x - 8.25, x + 8.25].forEach(xx => ln(s, xx, 0, xx, 96, { sw: 1.6 })); }
export function zugRegeln(c) {
  const d = add(c, `<div class="g2"></div>`);
  { const s = SC(); schienen(s, 40); veh(s, "zug", 40, 40, 0, "#e7e7e7");
    for (let k = 0; k <= 6; k++) ln(s, 100 + k * 30, 66, 100 + k * 30, 72, { sw: .9 }); arrow(s, 104, 84, 276, 84); txt(s, 190, 79, "6 Felder pro Runde", { size: 11 });
    box(d, "Der Zug", s, "Fährt immer 6 Felder pro Runde, genau nach Fahrplan, und wartet auf niemanden. Rechnet rückwärts: Jede Minute früher war die Spitze 6 Felder weiter hinten."); }
  { const s = SC(); el("rect", { x: 20, y: 60, width: 260, height: 22, fill: "#ddd", stroke: INK, "stroke-width": 1 }, s); schienen(s, 40);
    el("rect", { x: 118, y: 64, width: 64, height: 14, rx: 2, fill: "#fff", stroke: INK, "stroke-width": .9 }, s); txt(s, 150, 75, "Seebach", { size: 10 });
    veh(s, "zug", 135, 40, 0, "#e7e7e7"); txt(s, 150, 94, "1 Runde stehen", { size: 10 });
    box(d, "Bahnhof", s, "Eine Minute vor der Abfahrt steht der Zug mit der Spitze am Ende der Bahnhofkachel. Er wartet eine Runde und fährt zur Abfahrtszeit weiter."); }
  { const s = SC(), w = 45; el("rect", { x: 0, y: 48 - w / 2, width: 300, height: w, fill: ROAD }, s); ln(s, 0, 48 - w / 2, 300, 48 - w / 2); ln(s, 0, 48 + w / 2, 300, 48 + w / 2);
    el("rect", { x: 120, y: 48 - w / 2, width: 60, height: w, fill: "#e33", opacity: .14 }, s); schienenV(s, 150);
    ln(s, 110, 48, 110, 48 + w / 2 + 8, { stroke: "#e33", sw: 3.4 }); ln(s, 190, 48, 190, 48 - w / 2 - 8, { stroke: "#e33", sw: 3.4 });
    veh(s, "auto", 70, 48 + 11, 0, PC[0]); txt(s, 230, 90, "Schranke zu!", { size: 11, fill: "#c22" });
    box(d, "Die Schranke", s, "Zu, sobald die Zugspitze 4 Felder vor dem Übergang ist, bis das Zugende ihn verlassen hat. Dann darf niemand in den roten Gleisbereich (12 Häuschen). Legt ein Stäbchen quer über die Strasse."); }
  { const s = SC(); el("rect", { x: 0, y: 25, width: 300, height: 46, fill: ROAD }, s); ln(s, 0, 25, 300, 25); ln(s, 0, 71, 300, 71); ln(s, 4, 48, 296, 48, { stroke: GREY, sw: 1.1, dash: "8 7" });
    for (let k = 0; k <= 5; k++) ln(s, k * 60, 71, k * 60, 77, { sw: .9 }); for (let k = 0; k < 5; k++) txt(s, k * 60 + 30, 88, String(k + 1), { size: 10, cls: "num", bold: 1 });
    el("rect", { x: 120, y: 64, width: 120, height: 6, fill: P.C.yel, opacity: .7 }, s); sign(s, "halt", 255, 84, .8); veh(s, "bus", 182, 60, 0, PC[1], { line: "7" });
    box(d, "Haltestelle", s, "Gelbe Tafel mit der Liniennummer. Der Bus hält dort eine ganze Runde mit Tempo 0, die Front im 3. oder 4. Feld der Kachel."); }
  { const s = SC(); el("rect", { x: 40, y: 14, width: 220, height: 68, rx: 30, fill: "none", stroke: INK, "stroke-width": 26 }, s); el("rect", { x: 40, y: 14, width: 220, height: 68, rx: 30, fill: "none", stroke: ROAD, "stroke-width": 23 }, s);
    sign(s, "halt", 100, 48, .8); sign(s, "halt", 200, 48, .8); veh(s, "kleinbus", 150, 82, 0, PC[1]); arrow(s, 120, 48, 180, 48);
    box(d, "Linie und Rundkurs", s, "Eine Linie fährt ihre Haltestellen der Reihe nach ab. Ein Rundkurs endet dort, wo er begonnen hat."); }
  { const s = kurveRegel(); box(d, "Um die Kurve", s, "In Kurven und auf Kreuzungen höchstens 3 Felder. Auto, Velo und Töff bleiben in ihrer Spur. Bus, Lastwagen und Feuerwehr holen aus: Wer entgegenkommt, wartet vor der Kurve. Gelenkbus, Tram und Zug knicken, jeder Teil folgt der Strasse."); }
}
