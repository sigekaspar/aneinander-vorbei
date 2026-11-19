/* Bogen 3: Fahrzeuge und Karten zum Ausschneiden (flach, 1:1) · Bogen 4: Bastelbogen zum Falten (3D, 1:1). Einseitig drucken. */
import { page, add, svg, fig, g, veh, txt, lineal, minuten, sign, P, VT, PC, fmt, esc, numberPages, setDoc } from "./lib.js";
import * as ES from "../src/engine/strasse.js";
import * as EW from "../src/engine/welt.js";
import * as AU from "../src/engine/auftrag.js";
import { zebra, person, rock, ship, openBridge } from "../src/draw/dyn.js";
export const WHITE = "#ffffff";
export const ZUG = { L: 290, W: 34 };

/* ---------- flache Fahrzeuge ---------- */
function flat(s, key, x, y, col, label, o = {}) { const t = VT[key]; veh(s, key, x + t.L / 2, y + t.W / 2, 0, col, o); txt(s, x + t.L / 2, y + t.W + 7, label, { size: 3.4, cls: "num", fill: "#555" }); return t.L; }
function row(s, items, x0, y, gap = 6) { let x = x0; items.forEach(([k, col, lab, o]) => { x += flat(s, k, x, y, col, lab, o) + gap; }); }
/* lange Fahrzeuge in Teilen mit Zunge und Loch */
function parts(s, key, n, x0, y, col, label, o = {}) {
  const t = key === "zug" ? ZUG : VT[key], l = t.L / n, w = t.W, gap = 16; let x = x0;
  for (let k = n - 1; k >= 0; k--) { // von hinten nach vorne, Front rechts
    const gg = g(s, `translate(${x + l / 2} ${y + w / 2})`); P.vehicleTop(gg, "seg", l - .5, w, col, { first: k === 0, last: k === n - 1, cab2: key === "tram" || key === "zug" });
    if (k > 0) { P.el("path", { d: `M${l / 2 - .3} ${-w * .32} A${w * .32} ${w * .32} 0 0 1 ${l / 2 - .3} ${w * .32}`, fill: "#e9e9e9", stroke: P.INK, "stroke-width": .5, transform: "translate(0 0)" }, gg);
      P.el("path", { d: `M${l / 2} ${-w * .32} a${w * .32} ${w * .32} 0 0 1 0 ${w * .64}`, fill: "#e9e9e9", stroke: P.INK, "stroke-width": .8 }, gg);
      P.el("circle", { cx: l / 2 + w * .15, cy: 0, r: 1.3, fill: "#fff", stroke: P.INK, "stroke-width": .5 }, gg); }
    if (k < n - 1) P.el("circle", { cx: -l / 2 + w * .15, cy: 0, r: 1.3, fill: "#fff", stroke: P.INK, "stroke-width": .5 }, gg);
    txt(s, x + l / 2, y + w + 4.2, `${label} ${n - k === n ? "vorne" : n - k === 1 ? "hinten" : "Teil " + (n - k)}`, { size: 3.2, cls: "num", fill: "#555" });
    x += l + gap; }
}
/* Farbe weg: alles weiss mit klarem Rand (zum Anmalen und Ausschneiden). Schraffuren fallen weg. */
function ohneFarbe(root) {
  const INK = P.INK.toLowerCase(), weiss = v => !v || v === "none" || /^#fff(fff)?$/i.test(v) || v === "white";
  root.querySelectorAll(".veh *, .seg *").forEach(e => { if (e.tagName === "g" || e.tagName === "text") return;
    const f = e.getAttribute("fill"), st = e.getAttribute("stroke");
    if ((!f || f === "none") && st && st.toLowerCase() !== INK && !weiss(st)) { e.remove(); return; }
    if (f && !weiss(f) && f.toLowerCase() !== INK) { e.setAttribute("fill", "#fff"); if (!st || st === "none") { e.setAttribute("stroke", P.INK); e.setAttribute("stroke-width", .35); } }
    if (e.classList.contains("rahmen")) return;
    const sw = parseFloat(e.getAttribute("stroke-width")); if (sw > .4) e.setAttribute("stroke-width", Math.max(.35, sw * .45)); });
}
/* Schnittrahmen: abgerundetes Rechteck um jedes Fahrzeug (erst wenn das Bild auf der Seite ist, wegen getBBox) */
function rahmen(root) { root.querySelectorAll(".veh").forEach(gg => { const b = gg.getBBox(), p = 1.2;
  P.el("rect", { x: b.x - p, y: b.y - p, width: b.width + 2 * p, height: b.height + 2 * p, rx: Math.min(4, b.height / 2 + p), fill: "none", stroke: P.INK, "stroke-width": .7 }, gg); }); }
let CPN = 0;
/* Fahrzeug 1:1 mit Schnittrahmen in der echten Grösse: alles ausserhalb (Spiegel, Räder) wird abgeschnitten */
function fz(s, key, x, y, label, o = {}) { const t = VT[key]; const gg = veh(s, key, x + t.L / 2, y + t.W / 2, 0, "#fff", o); gg.classList.add("veh");
  const rx = Math.min(4, t.W / 2), id = "cp" + (++CPN), defs = s.querySelector("defs") || P.el("defs", {}, s);
  const cp = P.el("clipPath", { id }, defs); P.el("rect", { x: -t.L / 2, y: -t.W / 2, width: t.L, height: t.W, rx }, cp);
  [...gg.children].forEach(ch => ch.setAttribute("clip-path", `url(#${id})`));
  const frame = () => P.el("rect", { x: -t.L / 2, y: -t.W / 2, width: t.L, height: t.W, rx, fill: "none", stroke: P.INK, "stroke-width": .7, class: "rahmen" }, gg);
  if (label === "Taxi") { P.el("rect", { x: -7, y: -5, width: 10, height: 10, rx: 1.5, fill: "#fff", stroke: P.INK, "stroke-width": .5 }, gg); txt(gg, -2, 2.2, "T", { size: 7, bold: 1 }); }
  if (label === "Paketdienst") { P.el("rect", { x: -26, y: -9, width: 20, height: 18, fill: "#fff", stroke: P.INK, "stroke-width": .6 }, gg); P.line(gg, -16, -9, -16, 9, { sw: .9 }); P.line(gg, -26, 0, -6, 0, { sw: .9 }); }
  frame(); txt(s, x + t.L / 2, y + t.W + 4.5, label, { size: 3.4, cls: "num", fill: "#555" }); return t.L; }
function reihe(s, items, y, gap = 8) { let x = 3; items.forEach(([k, lab, o]) => { x += fz(s, k, x, y, lab, o) + gap; }); }
/* lange Fahrzeuge in Teilen, auf mehrere Zeilen verteilt: proZeile Teile je Zeile, Front zuletzt */
function teile(s, key, n, y, label, proZeile, zeile = 34) {
  const t = key === "zug" ? ZUG : VT[key], l = t.L / n, w = t.W, gap = 16;
  for (let i = 0; i < n; i++) { const k = n - 1 - i, r = Math.floor(i / proZeile), x = 3 + (i % proZeile) * (l + gap), yy = y + r * zeile;
    const gg = g(s, `translate(${x + l / 2} ${yy + w / 2})`); gg.classList.add("seg"); P.vehicleTop(gg, "seg", l - .5, w, "#fff", { first: k === 0, last: k === n - 1, cab2: key === "tram" || key === "zug" });
    if (k > 0) { P.el("path", { d: `M${l / 2} ${-w * .32} a${w * .32} ${w * .32} 0 0 1 0 ${w * .64}`, fill: "#fff", stroke: P.INK, "stroke-width": .8 }, gg);
      P.el("circle", { cx: l / 2 + w * .15, cy: 0, r: 1.3, fill: "#fff", stroke: P.INK, "stroke-width": .5 }, gg); }
    if (k < n - 1) P.el("circle", { cx: -l / 2 + w * .15, cy: 0, r: 1.3, fill: "#fff", stroke: P.INK, "stroke-width": .5 }, gg);
    txt(s, x + l / 2, yy + w + 5.5, `${label} ${k === 0 ? "vorne" : k === n - 1 ? "hinten" : "Teil " + (n - k)}`, { size: 3.2, cls: "num", fill: "#555" }); }
}
/* ein Teil eines langen Fahrzeugs (k = 0 vorne), oben links bei x,y; gibt die Länge zurück */
function teil(s, key, n, k, x, y, label) {
  const t = key === "zug" ? ZUG : VT[key], l = t.L / n, w = t.W;
  const gg = g(s, `translate(${x + l / 2} ${y + w / 2})`); gg.classList.add("seg"); P.vehicleTop(gg, "seg", l - .5, w, "#fff", { first: k === 0, last: k === n - 1, cab2: key === "tram" || key === "zug" });
  if (k > 0) { P.el("path", { d: `M${l / 2} ${-w * .32} a${w * .32} ${w * .32} 0 0 1 0 ${w * .64}`, fill: "#fff", stroke: P.INK, "stroke-width": .8 }, gg);
    P.el("circle", { cx: l / 2 + w * .15, cy: 0, r: 1.3, fill: "#fff", stroke: P.INK, "stroke-width": .5 }, gg); }
  if (k < n - 1) P.el("circle", { cx: -l / 2 + w * .15, cy: 0, r: 1.3, fill: "#fff", stroke: P.INK, "stroke-width": .5 }, gg);
  txt(s, x + l / 2, y + w + 4.5, `${label} ${k === 0 ? "vorne" : k === n - 1 ? "hinten" : "Teil " + (n - k)}`, { size: 3.2, cls: "num", fill: "#555" });
  return { l, zunge: k > 0 ? w * .32 + 2 : 0 };
}
/* eine Zeile: Fahrzeuge ["auto", "Auto", o] und Teile { t: ["tram", 5, k, "Tram"] } dicht nebeneinander */
function zeile(s, y, items) { let x = 3;
  items.forEach(it => { if (it.t) { const [key, n, k, lab] = it.t, r = teil(s, key, n, k, x, y, lab); x += r.l + Math.max(4, r.zunge); }
    else x += fz(s, it[0], x, y, it[1], it[2]) + 4; }); }
/* Uhr mit zwei Zeigern zum Ausschneiden (Musterklammer in die Mitte) */
function uhr(s, cx, cy, r) {
  P.el("circle", { cx, cy, r, fill: "#fff", stroke: P.INK, "stroke-width": .8 }, s);
  for (let m = 0; m < 60; m++) { const a = m / 60 * Math.PI * 2, l = m % 5 ? 2.5 : 5; P.line(s, cx + Math.sin(a) * r, cy - Math.cos(a) * r, cx + Math.sin(a) * (r - l), cy - Math.cos(a) * (r - l), { sw: m % 5 ? .3 : .7 }); }
  for (let h = 1; h <= 12; h++) { const a = h / 12 * Math.PI * 2; txt(s, cx + Math.sin(a) * (r - 11), cy - Math.cos(a) * (r - 11) + 2.4, String(h), { size: 7, bold: 1, cls: "num" }); }
  P.el("circle", { cx, cy, r: 1.4, fill: "#fff", stroke: P.INK, "stroke-width": .5 }, s);
}
function zeiger(s, x, y, len, w) { // senkrecht, Loch unten
  P.el("path", { d: `M${x - w / 2} ${y} V${y - len + w} L${x} ${y - len} L${x + w / 2} ${y - len + w} V${y} A${w / 2} ${w / 2} 0 0 1 ${x - w / 2} ${y} Z`, fill: "#fff", stroke: P.INK, "stroke-width": .6 }, s);
  P.el("circle", { cx: x, cy: y, r: 1.4, fill: "#fff", stroke: P.INK, "stroke-width": .5 }, s);
}
/* Felderstreifen längs: n Felder à 3 cm, Nullstrich oben an die Fahrzeugfront */
function felderStreifen(s, x, y, n, w = 14) {
  P.el("rect", { x, y, width: w, height: n * 30, fill: "#fff", stroke: P.INK, "stroke-width": .6 }, s);
  for (let k = 0; k <= n; k++) P.line(s, x, y + k * 30, x + w, y + k * 30, { sw: k ? .5 : 1.2 });
  for (let k = 0; k < n * 6; k++) P.line(s, x, y + k * 5, x + 2.4, y + k * 5, { sw: .25 });
  for (let k = 1; k <= n; k++) txt(s, x + w / 2 + 1, y + k * 30 - 12, String(k), { size: 9, bold: 1, cls: "num" });
}
export function bogenFlach() {
  setDoc("3 · Fahrzeuge und Karten zum Ausschneiden · für beide Spiele");
  let c = page("Fahrzeuge", "", { quer: true, nofoot: true });
  { const s = svg(270, 170, "0 0 270 170");
    zeile(s, 0, [["bus", "Bus (2 Achsen)", { line: "13" }], ["bus", "Bus (3 Achsen)", { line: "7", axles: 3 }], ["velo", "Velo"]]);
    zeile(s, 35.5, [["lastwagen", "Lastwagen"], ["lastwagen", "Lastwagen"], ["velo", "Velo"]]);
    zeile(s, 71, [["lastwagen", "Lastwagen"], ["lastwagen", "Paketdienst"], ["velo", "Velo"]]);
    zeile(s, 106.5, [["feuerwehr", "Feuerwehr"], ["kleinbus", "Kleinbus"], ["ambulanz", "Ambulanz"], ["velo", "Velo"]]);
    zeile(s, 142, [["auto", "Auto"], ["auto", "Auto"], ["auto", "Auto"], ["auto", "Auto"], ["pizza", "Pizzakurier"]]);
    ohneFarbe(s); fig(c, s); }
  c = page("", "", { quer: true, nofoot: true });
  { const s = svg(270, 182, "0 0 270 182");
    zeile(s, 0, [["auto", "Auto"], ["auto", "Taxi"], ["polizei", "Polizei"], ["neunplätzer", "Neunplätzer"], ["töff", "Töff"]]);
    zeile(s, 29, [{ t: ["gelenkbus", 2, 1, "Gelenkbus"] }, { t: ["gelenkbus", 2, 0, "Gelenkbus"] }, ["töff", "Töff"]]);
    zeile(s, 65, [{ t: ["tram", 5, 4, "Tram"] }, { t: ["tram", 5, 3, "Tram"] }, { t: ["tram", 5, 2, "Tram"] }, ["töff", "Töff"]]);
    zeile(s, 99, [{ t: ["tram", 5, 1, "Tram"] }, { t: ["tram", 5, 0, "Tram"] }, { t: ["zug", 4, 0, "Zug"] }, ["pizza", "Pizzakurier"]]);
    zeile(s, 140, [{ t: ["zug", 4, 3, "Zug"] }, { t: ["zug", 4, 2, "Zug"] }, { t: ["zug", 4, 1, "Zug"] }]);
    ohneFarbe(s); fig(c, s); }
  c = page("Zeichenhilfen und Spielsachen", "", { nofoot: true });
  { const s = svg(182, 256, "0 0 182 256");
    felderStreifen(s, 0, 4, 8); felderStreifen(s, 18, 4, 8);
    const X = 40, lab = (y, t, x = X) => txt(s, x, y, t, { size: 3.4, anchor: "start", cls: "num" });
    lab(5, "Uhr: Zeiger ausschneiden, Musterklammer durch die Mitte");
    uhr(s, X + 40, 50, 39); zeiger(s, X + 89, 84, 36, 6); zeiger(s, X + 99, 84, 25, 7);
    lab(5, "Zebrastreifen", X + 110);
    { const x0 = X + 112, y0 = 10, L = 70, B = 30; P.el("rect", { x: x0, y: y0, width: B, height: L, fill: "#fff", stroke: P.INK, "stroke-width": .6 }, s);
      for (let k = 0; k < 14; k += 2) P.el("rect", { x: x0 + 2, y: y0 + k * 5, width: B - 4, height: 5, fill: "#fff", stroke: P.INK, "stroke-width": .4 }, s);
      [[30, "Kiesweg"], [40, "Gasse"], [50, "Quartier"], [65, "Dorf"]].forEach(([w, n]) => { P.line(s, x0 - 1, y0 + w, x0 + B + 1, y0 + w, { sw: .5, dash: "1.4 1" }); txt(s, x0 - 1.5, y0 + w + 1, n, { size: 2.4, cls: "num", anchor: "end" }); });
      txt(s, x0 - 1.5, y0 + L + 1, "Haupt", { size: 2.4, cls: "num", anchor: "end" });
      txt(s, x0 + B / 2, y0 + L + 5, "an der Linie umfalten", { size: 2.4, cls: "num" }); }
    lab(98, "Sperrungen (eine Spur)");
    [["Unfall", null], ["Brand", null], ["Baustelle", "4 2"], ["Baustelle", "4 2"]].forEach(([n, dash], k) => { const x = X + k * 36; P.el("rect", { x, y: 102, width: 32, height: 26, rx: 2, fill: "#fff", stroke: P.INK, "stroke-width": 1.2, "stroke-dasharray": dash }, s); txt(s, x + 16, 118, n, { size: 5.4, cls: "hand" }); });
    lab(138, "Tafeln zum Hinlegen");
    [["stop", 0], ["stop", 1], ["vortritt", 2], ["vortritt", 3]].forEach(([k, i]) => sign(s, k, X + 9 + i * 22, 150, .75));
    const H = w => (w / 5).toLocaleString("de-CH");
    const rows = Object.values(ES.STREETS).filter(t => !t.bridge).map(t => [t.n, -t.w / 2, t.w / 2, H(t.w) + " H"]).concat([["Brücke", -20, 20, "8 H"], ["Gasse mit Ausweichstelle", -17.5, 17.5 + 30, "+6 H"], ["Dorfstrasse mit Insel", -32.5 - 6, 32.5 + 6, "Insel 2,4 H"], ["Dorfstrasse mit Einengung", -32.5, 32.5 - 20, "−4 H"]]);
    lab(168, "Querstreifen: Mitte auf die Mittellinie legen, bei den Strichen Punkte machen");
    { const x0 = X, y0 = 172, W = 142, cx = x0 + 78, Hh = 4 + rows.length * 4.6 + 2;
      P.el("rect", { x: x0, y: y0, width: W, height: Hh, fill: "#fff", stroke: P.INK, "stroke-width": .5 }, s);
      P.line(s, cx, y0, cx, y0 + Hh, { sw: .4, dash: "1.2 .8" }); txt(s, cx, y0 + Hh + 3.5, "Mitte", { size: 2.4, cls: "num" });
      let y = y0 + 5;
      rows.forEach(([n, a, b, lab2]) => { P.line(s, cx + a, y, cx + b, y, { sw: .5 }); [a, b].forEach(e => P.line(s, cx + e, y - 1.2, cx + e, y + 1.2, { sw: .45 }));
        txt(s, x0 + 2, y + .9, n, { size: 2.3, anchor: "start" }); txt(s, x0 + W - 2, y + .9, lab2, { size: 2.3, anchor: "end", bold: 1 }); y += 4.6; }); }
    lab(236, "Schiff");
    ship(s, X + 50, 242, 0);
    s.querySelectorAll("*").forEach(e => { const f = e.getAttribute("fill"), st = e.getAttribute("stroke");
      if (e.tagName !== "text" && f && f !== "none" && !/^#fff(fff)?$/i.test(f)) e.setAttribute("fill", "#fff");
      if (e.tagName === "text" && f && f !== "none") e.setAttribute("fill", P.INK);
      if (st && st !== "none" && !/^#fff(fff)?$/i.test(st)) e.setAttribute("stroke", P.INK); });
    fig(c, s); }
  numberPages(false);
}

/* ---------- Bastelbogen (Netze) ---------- */
export const HT = { velo: 14, "töff": 14, pizza: 16, auto: 16, polizei: 16, "neunplätzer": 20, kleinbus: 26, ambulanz: 26, feuerwehr: 33, bus: 36, lastwagen: 36, gelenkbus: 36, tram: 38, zug: 42 };
export const GELENK = 14, ZUNGE = 13; // Abstand zwischen zwei Teilen (mm) und Länge der Gelenkzunge
const DOORS_R = ["bus", "gelenkbus", "kleinbus", "tram"]; // Busse und Trams: Türen nur rechts
const NOFILL = "#ffffff";
function side(gg, key, L, H, col, o = {}) { // Seitenansicht, Front rechts, Boden unten (y = H). o.right: rechte Seite, o.axles, o.seg
  const ln = (x1, y1, x2, y2, sw = .5) => P.line(gg, x1, y1, x2, y2, { sw });
  if (key === "velo" || key === "töff" || key === "pizza") { P.el("rect", { x: 0, y: 0, width: L, height: H, fill: NOFILL }, gg);
    [L * .2, L * .8].forEach(x => P.el("circle", { cx: x, cy: H - 3.4, r: 3.2, fill: "none", stroke: P.INK, "stroke-width": .7 }, gg)); ln(L * .2, H - 3.4, L * .5, H - 6.5, .7); ln(L * .5, H - 6.5, L * .8, H - 3.4, .7);
    P.el("circle", { cx: L * .5, cy: H - 11, r: 2, fill: NOFILL, stroke: P.INK, "stroke-width": .5 }, gg); P.el("rect", { x: L * .38, y: H - 9, width: L * .24, height: 4, fill: NOFILL, stroke: P.INK, "stroke-width": .4 }, gg);
    if (key === "pizza") P.el("rect", { x: 1, y: H - 10, width: 5, height: 4, fill: NOFILL, stroke: P.INK, "stroke-width": .4 }, gg); return; }
  P.el("rect", { x: 0, y: 0, width: L, height: H, fill: NOFILL }, gg);
  const win = (x, y, w, h) => P.el("rect", { x, y, width: w, height: h, rx: .8, fill: NOFILL, stroke: P.INK, "stroke-width": .5 }, gg);
  const wheel = x => { const r = Math.min(H * .2, 6.5); P.el("path", { d: `M${x - r} ${H} A${r} ${r} 0 0 1 ${x + r} ${H}`, fill: NOFILL, stroke: P.INK, "stroke-width": .6 }, gg); P.el("circle", { cx: x, cy: H - .2, r: r * .35, fill: "none", stroke: P.INK, "stroke-width": .4 }, gg); };
  const door = (x, w = 7) => { P.el("rect", { x, y: H * .1, width: w, height: H * .9 - .4, fill: NOFILL, stroke: P.INK, "stroke-width": .55 }, gg); ln(x + w / 2, H * .1, x + w / 2, H - .4, .4);
    win(x + .8, H * .16, w / 2 - 1.3, H * .32); win(x + w / 2 + .5, H * .16, w / 2 - 1.3, H * .32); };
  const doorsHere = !DOORS_R.includes(key) || o.right;
  if (key === "auto" || key === "polizei") { win(L * .22, H * .12, L * .26, H * .38); win(L * .5, H * .12, L * .26, H * .38); [L * .2, L * .8].forEach(wheel);
    if (key === "polizei") { ln(0, H * .58, L, H * .58); ln(0, H * .72, L, H * .72); txt(gg, L / 2, H * .69, "POLIZEI", { size: 3, cls: "num", bold: 1 }); } }
  else if (key === "neunplätzer") { win(L * .66, H * .12, L * .22, H * .36); win(L * .42, H * .12, L * .22, H * .36); win(L * .18, H * .12, L * .22, H * .36); win(L * .03, H * .12, L * .13, H * .36); [L * .2, L * .8].forEach(wheel); ln(L * .41, H * .5, L * .41, H * .85, .4); ln(L * .65, H * .5, L * .65, H * .85, .4); }
  else if (key === "kleinbus") { win(L * .8, H * .1, L * .16, H * .34); for (let x = 3; x < L * .62; x += 9) win(x, H * .12, 7, H * .3); [L * .18, L * .82].forEach(wheel);
    if (doorsHere) door(L * .64, 9); ln(0, H * .58, L, H * .58, .4); }
  else if (key === "lastwagen") { P.el("rect", { x: 0, y: 0, width: L * .72, height: H * .82, fill: NOFILL, stroke: P.INK, "stroke-width": .6 }, gg); win(L * .8, H * .1, L * .16, H * .32); [L * .15, L * .3, L * .86].forEach(wheel); }
  else if (key === "ambulanz" || key === "feuerwehr") { win(L * .78, H * .1, L * .18, H * .32); for (let x = 3; x < L * .7; x += 10) win(x, H * .14, 7, H * .24); [L * .2, L * .82].forEach(wheel);
    if (key === "ambulanz") P.el("path", { d: `M${L * .4} ${H * .5} h4 v-4 h4 v4 h4 v4 h-4 v4 h-4 v-4 h-4 z`, fill: NOFILL, stroke: P.INK, "stroke-width": .5 }, gg); else for (let x = 4; x < L * .7; x += 6) ln(x, 1, x, H * .1, .4); }
  else { // Bus, Gelenkbus, Tram, Zug (auch Teile)
    const sg = o.seg, front = !sg || sg.first, back = !sg || sg.last;
    for (let x = 3; x < L - (front ? 9 : 4); x += 11) win(x, H * .12, 8.5, H * .34);
    if (front) win(L - 5, H * .1, 4, H * .6); if (sg && back && sg.cab2) win(1, H * .1, 4, H * .6);
    if (key === "bus") (o.axles === 3 ? [L * .14, L * .27, L * .8] : [L * .18, L * .8]).forEach(wheel);
    else if (sg) { if (key === "zug" || key === "tram") [L * .2, L * .8].forEach(wheel); else if (front) [L * .72].forEach(wheel); else [L * .3, L * .7].forEach(wheel); }
    else [L * .2, L * .8].forEach(wheel);
    if (doorsHere && key !== "zug") { const ds = key === "bus" ? [L - 15, L * .42] : front ? [L - 15, L * .2] : [L * .5]; ds.forEach(x => door(x, 8)); }
    if (key === "zug") [L * .3, L * .65].forEach(x => door(x, 7)); }
  P.el("rect", { x: 0, y: 0, width: L, height: H, fill: "none", stroke: P.INK, "stroke-width": .6 }, gg);
}
function end(gg, W, H, col, front, key) { // Front- oder Heckansicht, Boden unten
  P.el("rect", { x: -W / 2, y: -H / 2, width: W, height: H, fill: NOFILL }, gg);
  if (["velo", "töff", "pizza"].includes(key)) { P.el("circle", { cx: 0, cy: H / 2 - 3, r: 1.6, fill: "none", stroke: P.INK, "stroke-width": .5 }, gg); return; }
  P.el("rect", { x: -W / 2 + 2, y: -H / 2 + H * .1, width: W - 4, height: H * .36, rx: .8, fill: NOFILL, stroke: P.INK, "stroke-width": .5 }, gg);
  [-1, 1].forEach(sx => P.el("circle", { cx: sx * (W / 2 - 3), cy: H / 2 - 4, r: 1.5, fill: NOFILL, stroke: P.INK, "stroke-width": .4 }, gg));
}
/* alles ohne Farbe: Flächen weiss, Linien schwarz (wie Bogen «einseitig») */
export function mono(root) {
  const keep = v => !v || v === "none" || /^#?f{3,6}$/i.test(v.replace("#", "#")) || /^(white|#fff|#ffffff|transparent)$/i.test(v);
  root.querySelectorAll("[opacity]").forEach(e => e.remove()); // Schraffur (Farbe) weg
  root.querySelectorAll("*").forEach(e => { if (e.closest("text")) return; const f = e.getAttribute("fill"), st = e.getAttribute("stroke");
    if (e.getAttribute("class") === "blau") { e.setAttribute("fill", "#fff"); e.setAttribute("stroke", P.INK); return; }
    if (f && !keep(f)) { e.setAttribute("fill", "#fff"); if (!st || st === "none") { e.setAttribute("stroke", P.INK); e.setAttribute("stroke-width", ".35"); } }
    if (st && !keep(st) && !/^#(1d1d1d|111|000|222|2a2a2a|333|555|444|666)/i.test(st)) e.setAttribute("stroke", P.INK);
  });
}
export function netSize(key, o = {}) { const t = key === "zug" ? ZUG : VT[key], H = HT[key]; return { w: (o.L || t.L) + 2 * H + (o.tongL ? ZUNGE + 1 : 0) + (o.tongR ? ZUNGE + 1 : 0), h: 2 * H + 2 * t.W }; } // mit Boden
/* Teile eines langen Fahrzeugs: zusammen so lang wie im Spiel, dazwischen GELENK mm */
export function segParts(key, n, nm) { const t = key === "zug" ? ZUG : VT[key], l = (t.L - GELENK * (n - 1)) / n;
  return [...Array(n)].map((_, k) => ({ L: l, label: `${nm} ${k === 0 ? "vorne" : k === n - 1 ? "hinten" : "Teil " + (k + 1)}`, seg: { first: k === 0, last: k === n - 1, cab2: key !== "gelenkbus" }, tongL: k < n - 1, tongR: k > 0 })); }
export function net(s, key, x, y, col, o = {}) {
  const t = key === "zug" ? ZUG : VT[key], L = o.L || t.L, W = t.W, H = HT[key], tab = 5;
  const gg = g(s, `translate(${x} ${y})`), X = o.tongL ? ZUNGE + 1 : 0; // Platz links für Zunge
  const top = { x: X + H, y: H };
  const outline = `M${X + H} 0 H${X + H + L} V${H} H${X + 2 * H + L} V${H + W} H${X + H + L} V${2 * H + 2 * W} H${X + H} V${H + W} H${X} V${H} H${X + H} Z`; // unten der Boden
  P.el("path", { d: outline, fill: "#fff" }, gg);
  // Seiten: unten = rechte Seite (Front zeigt nach rechts), oben = linke Seite
  { const a = g(gg, `translate(${X + H} ${H + W})`); side(a, key, L, H, col, { ...o, right: true }); }
  { const a = g(gg, `translate(${X + H} ${H}) scale(1 -1)`); side(a, key, L, H, col, { ...o, right: false }); }
  { const a = g(gg, `translate(${X + 1.5 * H + L} ${H + W / 2}) rotate(-90)`); end(a, W, H, col, !o.seg || o.seg.first, key); }
  { const a = g(gg, `translate(${X + H / 2} ${H + W / 2}) rotate(90)`); end(a, W, H, col, false, key); }
  // Dach
  { const a = g(gg, `translate(${top.x + L / 2} ${top.y + W / 2})`); if (o.seg) P.vehicleTop(a, "seg", L, W, WHITE, o.seg); else P.vehicleTop(a, key, L, W, WHITE, o.top || {}); }
  // Laschen an den Stirnseiten
  [X + H + L, X].forEach(x0 => { const x1 = x0 + H;
    [[H, -1], [H + W, 1]].forEach(([yy, dy]) => P.el("path", { d: `M${x0 + .8} ${yy} L${x0 + 2.4} ${yy + dy * tab} H${x1 - 2.4} L${x1 - .8} ${yy} Z`, fill: "#fff", stroke: P.INK, "stroke-width": .4, "stroke-dasharray": "1.2 .8" }, gg)); });
  // Gelenkzungen: unten an der Stirnseite, waagrecht nach aussen falten; zwei Zungen liegen übereinander, Musterklammer durch beide Löcher
  const tongue = (ex, dir) => { const r = W * .3, len = ZUNGE, y0 = H + W / 2;
    P.el("path", { d: `M${ex} ${y0 - r} H${ex + dir * (len - r)} A${r} ${r} 0 0 ${dir > 0 ? 1 : 0} ${ex + dir * (len - r)} ${y0 + r} H${ex} Z`, fill: "#fff", stroke: P.INK, "stroke-width": .5 }, gg);
    P.el("circle", { cx: ex + dir * GELENK / 2, cy: y0, r: 1.2, fill: "#fff", stroke: P.INK, "stroke-width": .45 }, gg);
    P.line(gg, ex, y0 - r, ex, y0 + r, { sw: .45, dash: "2.4 1.6", stroke: "#555" }); };
  if (o.tongR) tongue(X + 2 * H + L, 1); if (o.tongL) tongue(X, -1);
  // Kontur und Falzlinien
  P.el("path", { d: outline, fill: "none", stroke: P.INK, "stroke-width": .7 }, gg);
  [[X + H, H, X + H + L, H], [X + H, H + W, X + H + L, H + W], [X + H, H, X + H, H + W], [X + H + L, H, X + H + L, H + W], [X + H, 2 * H + W, X + H + L, 2 * H + W]].forEach(([a, b, c2, d]) => P.line(gg, a, b, c2, d, { sw: .45, dash: "2.4 1.6", stroke: "#555" }));
  // Boden: Name hinein; er wird unter das Fahrzeug gefaltet und an die Laschen geklebt
  txt(gg, X + H + L / 2, 2 * H + 1.5 * W + (DOORS_R.includes(key) ? 0 : 1.3), o.label || t.n, { size: Math.min(3.6, W * .3), cls: "num", bold: 1 });
  if (DOORS_R.includes(key)) txt(gg, X + H + L / 2, 2 * H + 1.5 * W + 4, "Boden · Türen rechts", { size: 2.4, cls: "num", fill: "#555" });
  else txt(gg, X + H + L / 2, 2 * H + 1.5 * W + 4.6, "Boden", { size: 2.2, cls: "num", fill: "#555" });
  mono(gg);
  return netSize(key, o);
}
/* nur: Liste der Namen (z. B. Ergänzung zum Affinity-Bogen mit Kleinbus, Paketdienst, Tram, Zug) */
export function bogenBastel(nur) {
  setDoc("4 · Bastelbogen zum Falten · für beide Spiele");
  const list = [];
  const one = (key, label, o = {}) => { if (!nur || nur.includes(label)) list.push({ key, o: { label, ...o } }); };
  one("auto", "Auto"); one("auto", "Auto"); one("auto", "Taxi"); one("neunplätzer", "Neunplätzer"); one("velo", "Velo"); one("töff", "Töff"); one("pizza", "Pizzakurier");
  one("polizei", "Polizei"); one("ambulanz", "Ambulanz"); one("feuerwehr", "Feuerwehr"); one("kleinbus", "Kleinbus", { top: { line: "4" } });
  one("bus", "Bus (2 Achsen)", { top: { line: "13" } }); one("bus", "Bus (3 Achsen)", { axles: 3, top: { line: "8", axles: 3 } }); one("lastwagen", "Lastwagen"); one("lastwagen", "Paketdienst");
  const seg = (key, n, nm) => { if (!nur || nur.includes(nm)) segParts(key, n, nm).forEach(o => list.push({ key, o })); };
  seg("gelenkbus", 2, "Gelenkbus"); seg("tram", 5, "Tram"); seg("zug", 4, "Zug");
  // auf Seiten verteilen: unten-links-Packen, grosse Netze zuerst, jede Seite wird so voll wie möglich
  const PW = 190, PH = 272, PH1 = PH - 20, pages = [];
  const fits = (pg, x, y, w, h) => pg.every(q => x + w <= q.x || q.x + q.w <= x || y + h <= q.y || q.y + q.h <= y);
  const place = (pg, ph, w, h) => { let best = null; const xs = [0, ...pg.map(q => q.x + q.w)];
    xs.forEach(x => { if (x + w > PW) return; const ys = [0, ...pg.map(q => q.y + q.h)].sort((m, n) => m - n);
      for (const y of ys) { if (y + h > ph) break; if (fits(pg, x, y, w, h)) { if (!best || y < best.y || (y === best.y && x < best.x)) best = { x, y }; break; } } });
    return best; };
  list.map(it => { const z = netSize(it.key, it.o); return { ...it, w: z.w + 3, h: z.h + 3 }; }).map((it, i) => ({ ...it, i })).sort((m, n) => (n.h > 100) - (m.h > 100) || m.i - n.i)
    .forEach(it => { for (let k = 0; ; k++) { if (!pages[k]) pages[k] = []; const p0 = place(pages[k], k === 0 ? PH1 : PH, it.w, it.h); if (p0) { pages[k].push({ ...it, ...p0 }); break; } } });
  pages.forEach((pl, k) => {
    const c = page(k === 0 ? (nur ? "Bastelbogen: Ergänzung" : "Bastelbogen zum Falten") : "", "", { nofoot: true });
    if (k === 0) add(c, `<p style="margin:0">Ausschneiden, an den gestrichelten Linien nach unten falten, Laschen innen ankleben.</p>`);
    const ph = k === 0 ? PH1 : PH, s = svg(PW, ph, `0 0 ${PW} ${ph}`); pl.forEach(it => net(s, it.key, it.x, it.y + 1, WHITE, it.o));
    s.querySelectorAll("path").forEach(e => { if (/^M[-\d.e]+ [-\d.e]+ L[-\d.e]+ [-\d.e]+ L[-\d.e]+ [-\d.e]+ Z$/.test(e.getAttribute("d") || "") && e.getAttribute("stroke-width") === "0.7") e.remove(); }); // keine Rückspiegel
    fig(c, s); });
  numberPages(false);
}
