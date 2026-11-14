/* Bogen 3: Fahrzeuge und Karten zum Ausschneiden (flach, 1:1) · Bogen 4: Bastelbogen zum Falten (3D, 1:1). Einseitig drucken. */
import { page, add, svg, fig, g, veh, txt, lineal, minuten, sign, P, VT, PC, fmt, esc, numberPages, setDoc } from "./lib.js";
import * as ES from "../src/engine/strasse.js";
import * as EW from "../src/engine/welt.js";
import * as AU from "../src/engine/auftrag.js";
import { zebra, person, rock, ship, openBridge } from "../src/draw/dyn.js";
export const WHITE = "#ffffff";
export const ZUG = { L: 290, W: 34 };

/* ---------- flache Fahrzeuge ---------- */
function flat(s, key, x, y, col, label, o = {}) { const t = VT[key]; veh(s, key, x + t.L / 2, y + t.W / 2, 0, col, o); txt(s, x + t.L / 2, y + t.W + 4.2, label, { size: 3.4, cls: "num", fill: "#555" }); return t.L; }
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
export function bogenFlach() {
  setDoc("3 · Fahrzeuge und Karten zum Ausschneiden · für beide Spiele");
  let c = page("Fahrzeuge zum Ausschneiden", "1:87 wie die Spielfelder. Von oben gesehen, Front nach rechts. Entlang der dicken Linie ausschneiden. Weiss sind graue Fahrzeuge (Verkehr), die bewegt die Spielleitung.", { mass: 1 });
  { const s = svg(182, 232, "0 0 182 232");
    txt(s, 0, 6, "Autos", { size: 6, anchor: "start" }); row(s, PC.slice(0, 3).map((col, k) => ["auto", col, "Auto " + (k + 1)]), 0, 10); row(s, PC.slice(3, 6).map((col, k) => ["auto", col, "Auto " + (k + 4)]), 0, 40);
    row(s, [["auto", WHITE, "Verkehr"], ["auto", WHITE, "Verkehr"], ["auto", WHITE, "Verkehr"]], 0, 70);
    txt(s, 0, 104, "Velos und Töffs", { size: 6, anchor: "start" }); row(s, PC.map((col, k) => ["velo", col, "Velo " + (k + 1)]).concat([["velo", WHITE, "Verkehr"], ["velo", WHITE, "Verkehr"]]), 0, 108, 2);
    row(s, PC.slice(0, 4).map((col, k) => ["töff", col, "Töff " + (k + 1)]).concat([["pizza", PC[2], "Pizzakurier"], ["pizza", PC[4], "Pizzakurier"]]), 0, 126, 4);
    txt(s, 0, 156, "Blaulicht und Kleinbus", { size: 6, anchor: "start" }); row(s, [["polizei", WHITE, "Polizei"], ["ambulanz", WHITE, "Ambulanz"], ["polizei", WHITE, "Polizei"]], 0, 160);
    row(s, [["feuerwehr", "#e5372a", "Feuerwehr"], ["kleinbus", PC[5], "Kleinbus", { line: "4" }]], 0, 194);
    fig(c, s); }
  c = page("Busse und Lastwagen", "Liniennummer oder Ladung auf die grosse Fläche schreiben. Gelenkbus: die runde Zunge unter das vordere Teil, eine Musterklammer durch beide Löcher.", { mass: 1 });
  { const s = svg(182, 232, "0 0 182 232");
    row(s, [["bus", PC[1], "Bus (2 Achsen)", { line: "13" }], ["neunplätzer", PC[2], "Neunplätzer"]], 0, 4); row(s, [["bus", PC[0], "Bus (3 Achsen)", { line: "7", axles: 3 }], ["neunplätzer", WHITE, "Neunplätzer (Verkehr)"]], 0, 42);
    row(s, [["lastwagen", PC[4], "Lastwagen"]], 0, 80); row(s, [["lastwagen", WHITE, "Lastwagen (Verkehr)"]], 0, 118);
    row(s, [["bus", WHITE, "Bus (Verkehr)"]], 0, 156); parts(s, "gelenkbus", 2, 0, 194, PC[3], "Gelenkbus");
    fig(c, s); }
  c = page("Tram und Zug", "Tram in 5 Teilen, Zug in 4 Teilen. Jede Zunge kommt unter das nächste Teil, Musterklammer durch beide Löcher: So knickt das Fahrzeug in der Kurve.", { mass: 1 });
  { const s = svg(182, 232, "0 0 182 232");
    parts(s, "tram", 5, 0, 6, PC[3], "Tram"); parts(s, "zug", 4, 0, 60, PC[0], "Zug"); parts(s, "tram", 5, 0, 120, PC[1], "Tram");
    txt(s, 0, 185, "So kommen die Teile zusammen: Zunge mit Loch unter das nächste Teil schieben, bis die Löcher übereinander sind.", { size: 3.6, anchor: "start", cls: "num" });
    txt(s, 0, 191, "Musterklammer von oben durchstecken, unten aufbiegen. Beim Tram: Teil 1 unter Teil 2, Teil 2 unter Teil 3 und so weiter.", { size: 3.6, anchor: "start", cls: "num" });
    fig(c, s); }
  c = page("Zeichenhilfen und Spielsachen", "Ausschneiden, am besten auf dünnen Karton kleben.", { mass: 1 });
  { const s = svg(182, 236, "0 0 182 236");
    txt(s, 0, 5, "Tempo-Lineal: Nullstrich an die Fahrzeugfront", { size: 4, anchor: "start", cls: "num" }); lineal(s, 0, 8); lineal(s, 0, 26);
    txt(s, 0, 48, "Minutenleiste: Büroklammer auf die aktuelle Minute", { size: 4, anchor: "start", cls: "num" }); minuten(s, 0, 51, 450, 467); minuten(s, 0, 64, 468, 485); minuten(s, 0, 77, 486, 503); minuten(s, 0, 90, 504, 525);
    txt(s, 0, 112, "Querstreifen zum Anzeichnen der Strassenbreite: auf der nächsten Seite", { size: 4, anchor: "start", cls: "num" });
    txt(s, 0, 156, "Sperrungen (eine Spur) und Schranken", { size: 4, anchor: "start", cls: "num" });
    [["Unfall", P.C.yel], ["Brand", P.C.org], ["Baustelle", "#fff"], ["Baustelle", "#fff"]].forEach(([n, col], k) => { const x = k * 46; P.el("rect", { x, y: 160, width: 40, height: 30, rx: 2, fill: col, stroke: P.C.tail, "stroke-width": 1.6, "stroke-dasharray": n === "Baustelle" ? "4 2" : null }, s); txt(s, x + 20, 178, n, { size: 6 }); });
    [0, 1].forEach(k => { P.el("rect", { x: k * 92, y: 197, width: 85, height: 5, fill: "#fff", stroke: P.INK, "stroke-width": .5 }, s); for (let q = 0; q < 85; q += 10) P.el("rect", { x: k * 92 + q, y: 197, width: 5, height: 5, fill: P.C.tail }, s); txt(s, k * 92 + 42, 207, "Schranke", { size: 3.4, cls: "num" }); });
    txt(s, 0, 216, "Tafeln zum Hinlegen", { size: 4, anchor: "start", cls: "num" });
    [["stop", 12], ["stop", 30], ["vortritt", 48], ["vortritt", 66], ["rechts", 84], ["frage", 102], ["halt", 120], ["halt", 138]].forEach(([k, x]) => { const gg = sign(s, k, x, 226, .7); if (k === "halt") { gg.querySelector("text").textContent = x === 120 ? "13" : "7"; } });
    fig(c, s); }
  c = page("Querstreifen zum Anzeichnen", "Ausschneiden, am besten auf dünnen Karton kleben. Den Streifen quer über das Papier legen, die blaue Mitte auf die Mittellinie. Bei eurer Strasse links und rechts am Strich einen Punkt machen. Ein paar Häuschen weiter wiederholen und die Punkte mit dem Lineal verbinden.", { mass: 1 });
  { const s = svg(182, 204, "0 0 182 204"), H = w => (w / 5).toLocaleString("de-CH");
    const rowsOf = (ST, extra) => Object.values(ST).filter(t => !t.bridge).map(t => [t.n, -t.w / 2, t.w / 2, H(t.w) + " H", 1]).concat([["Brücke", -20, 20, "8 H", 1]]).concat(extra);
    const RS = rowsOf(ES.STREETS, [["Gasse mit Ausweichstelle", -17.5, 17.5 + 30, "+6 H", 0], ["Dorfstrasse mit Insel", -32.5 - 6, 32.5 + 6, "Insel 2,4 H", 0], ["Dorfstrasse mit Einengung", -32.5, 32.5 - 20, "−4 H", 0]]);
    const RW = rowsOf(EW.STREETS, [["Gasse mit Ausweichstelle", -20, 20 + 30, "+6 H", 0], ["Hauptstrasse mit Busspur", -35, 35 + 32, "+6,4 H", 0]]);
    const streifen = (x0, y0, title, rows) => { const W = 164, cx = x0 + W / 2, Hh = 10 + rows.length * 5.2 + 7;
      P.el("rect", { x: x0, y: y0, width: W, height: Hh, fill: "#fff", stroke: P.INK, "stroke-width": .5 }, s);
      P.line(s, cx, y0, cx, y0 + Hh, { sw: .5, stroke: P.C.blue, dash: "1.2 .8" }); txt(s, cx + 1.2, y0 + 3.6, "Mitte", { size: 2.6, fill: P.C.blue, bold: 1, anchor: "start" });
      txt(s, x0 + 2, y0 + 3.8, title, { size: 3.2, anchor: "start", bold: 1 });
      let y = y0 + 8.5; const main = [];
      rows.forEach(([n, a, b, lab, isMain], k) => { const col = isMain ? PC[k % PC.length] : "#8a8a8a";
        P.line(s, cx + a, y, cx + b, y, { sw: .8, stroke: col }); [a, b].forEach(e => P.line(s, cx + e, y - 1.3, cx + e, y + 1.3, { sw: .45, stroke: col }));
        if (/Insel/.test(n)) P.el("rect", { x: cx - 6, y: y - 1.4, width: 12, height: 2.8, fill: "#cfe3c4", stroke: P.INK, "stroke-width": .2 }, s);
        txt(s, x0 + 2, y + 1, n, { size: 2.6, anchor: "start" }); txt(s, x0 + W - 2, y + 1, lab, { size: 2.6, anchor: "end", bold: 1 });
        if (isMain) main.push([a, b, col]); y += 5.2; });
      main.forEach(([a, b, col], k) => [a, b].forEach(e => P.line(s, cx + e, y0 + Hh - 3 - (k % 3) * 1.5, cx + e, y0 + Hh, { sw: .45, stroke: col })));
      return y0 + Hh; };
    let y = 2; y = streifen(9, y, "Eine Strasse", RS) + 5; y = streifen(9, y, "Eine Strasse", RS) + 5; streifen(9, y, "Kachelwelt (Kacheln 15 × 15 cm)", RW);
    fig(c, s); }
  c = page("Auftragskarten", "Für das Spiel «Aufträge» (Spielheft Kachelwelt). Ausschneiden, verdeckt nach Uhrzeit sortieren.", {});
  { const d = add(c, `<div class="g3" style="grid-auto-rows:58mm;gap:3mm"></div>`), ICON = { pizza: "pizza", taxi: "auto", paket: "lastwagen" };
    AU.JOBS.forEach((j, k) => { const b = add(d, `<div class="card"><div class="row" style="align-items:center"><span class="n">${k + 1}</span><b class="hand" style="font-size:14pt">${AU.TYP[j[0]].n}</b><span style="margin-left:auto" class="small">ab ${j[1]}</span></div></div>`);
      const s = svg(50, 16, "-40 -14 80 28"); veh(s, ICON[j[0]], 0, 0, 0, j[0] === "pizza" ? PC[2] : j[0] === "taxi" ? PC[0] : PC[4]); b.appendChild(s);
      add(b, `<p><b>${esc(j[2])}</b> → <b>${esc(j[3])}</b></p><p class="hand" style="font-size:13pt">bis ${j[4]}</p><p class="small">${esc(j[5])}</p>`); }); }
  c = page("Personenkarten", "Für eigene Levels und Welten: ausfüllen, ausschneiden und den Fahrzeugen geben.", {});
  { const d = add(c, `<div class="g2" style="grid-auto-rows:58mm;gap:4mm"></div>`), ln = t => `<div style="display:flex;gap:2mm;align-items:flex-end"><b style="white-space:nowrap">${t}</b><div style="flex:1;border-bottom:.3mm solid #888;height:6mm"></div></div>`;
    for (let k = 0; k < 8; k++) add(d, `<div class="card"><div class="row" style="align-items:center"><span class="dot" style="background:${PC[k % PC.length]};width:5mm;height:5mm"></span><b class="hand" style="font-size:13pt">Person</b></div>${ln("Name:")}${ln("Fahrzeug:")}${ln("von → nach:")}${ln("bis:")}${ln("Warum?")}</div>`); }
  c = page("Hindernisse im Takt", "1:1. Ausschneiden. Jede Runde schiebt die Spielleitung Fussgänger, Felsbrocken und Schiff einen Schritt weiter. Ist die Brücke offen, die Karte «Brücke offen» auf die Brücke legen.", { mass: 1 });
  { const s = svg(182, 236, "0 0 182 236"), cut = (x, y, w, h) => P.el("rect", { x, y, width: w, height: h, fill: "none", stroke: "#555", "stroke-width": .35, "stroke-dasharray": "2 1.4" }, s);
    txt(s, 0, 6, "Zebrastreifen (quer über die Strasse legen)", { size: 4.2, anchor: "start" });
    [["Hauptstrasse", 70], ["Dorfstrasse", 65], ["Quartierstrasse", 50], ["Gasse", 40]].forEach(([n, w], k) => { const x = k * 42; cut(x, 10, 32, w + 2); zebra(s, x + 1, 11, x + 31, 11 + w, false); txt(s, x + 16, w + 17, n, { size: 3, cls: "num" }); });
    txt(s, 0, 96, "Fussgänger (je 2 pro Zebrastreifen) und Felsbrocken", { size: 4.2, anchor: "start" });
    for (let k = 0; k < 8; k++) { const x = 8 + k * 20; P.el("circle", { cx: x, cy: 108, r: 8, fill: "#fff", stroke: "#555", "stroke-width": .35, "stroke-dasharray": "2 1.4" }, s); person(s, x, 108, 0, PC[k % PC.length]); }
    for (let k = 0; k < 4; k++) { const x = 14 + k * 30; P.el("circle", { cx: x, cy: 134, r: 13, fill: "#fff", stroke: "#555", "stroke-width": .35, "stroke-dasharray": "2 1.4" }, s); rock(s, x, 134, 0, 0); }
    txt(s, 0, 160, "Schiff und «Brücke offen»", { size: 4.2, anchor: "start" });
    cut(2, 166, 84, 28); ship(s, 44, 180, 0);
    [0, 1].forEach(k => { const x = 96 + k * 44; cut(x, 164, 40, 64); openBridge(s, x + 1, 165, x + 39, 227, true); txt(s, x + 20, 199, "Brücke offen", { size: 4, cls: "num", bold: 1 }); });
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
export function netSize(key, o = {}) { const t = key === "zug" ? ZUG : VT[key], H = HT[key]; return { w: (o.L || t.L) + 2 * H + (o.tongL ? ZUNGE + 1 : 0) + (o.tongR ? ZUNGE + 1 : 0), h: 2 * H + t.W }; }
/* Teile eines langen Fahrzeugs: zusammen so lang wie im Spiel, dazwischen GELENK mm */
export function segParts(key, n, nm) { const t = key === "zug" ? ZUG : VT[key], l = (t.L - GELENK * (n - 1)) / n;
  return [...Array(n)].map((_, k) => ({ L: l, label: `${nm} ${k === 0 ? "vorne" : k === n - 1 ? "hinten" : "Teil " + (k + 1)}`, seg: { first: k === 0, last: k === n - 1, cab2: key !== "gelenkbus" }, tongL: k < n - 1, tongR: k > 0 })); }
export function net(s, key, x, y, col, o = {}) {
  const t = key === "zug" ? ZUG : VT[key], L = o.L || t.L, W = t.W, H = HT[key], tab = 5;
  const gg = g(s, `translate(${x} ${y})`), X = o.tongL ? ZUNGE + 1 : 0; // Platz links für Zunge
  const top = { x: X + H, y: H };
  const outline = `M${X + H} 0 H${X + H + L} V${H} H${X + 2 * H + L} V${H + W} H${X + H + L} V${2 * H + W} H${X + H} V${H + W} H${X} V${H} H${X + H} Z`;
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
  [[X + H, H, X + H + L, H], [X + H, H + W, X + H + L, H + W], [X + H, H, X + H, H + W], [X + H + L, H, X + H + L, H + W]].forEach(([a, b, c2, d]) => P.line(gg, a, b, c2, d, { sw: .45, dash: "2.4 1.6", stroke: "#555" }));
  txt(gg, X + H + L / 2, -2, o.label || t.n, { size: 3.6, cls: "num", bold: 1 });
  if (DOORS_R.includes(key)) txt(gg, X + H + L / 2, 2 * H + W + 3.6, "rechte Seite (Türen)", { size: 2.6, cls: "num", fill: "#555" });
  mono(gg);
  return netSize(key, o);
}
export function bogenBastel() {
  setDoc("4 · Bastelbogen zum Falten · für beide Spiele");
  const list = [];
  const one = (key, label, o = {}) => list.push({ key, o: { label, ...o } });
  one("auto", "Auto"); one("auto", "Auto"); one("auto", "Auto (Verkehr)"); one("neunplätzer", "Neunplätzer"); one("velo", "Velo"); one("töff", "Töff"); one("pizza", "Pizzakurier");
  one("polizei", "Polizei"); one("ambulanz", "Ambulanz"); one("feuerwehr", "Feuerwehr"); one("kleinbus", "Kleinbus", { top: { line: "4" } });
  one("bus", "Bus (2 Achsen)", { top: { line: "13" } }); one("bus", "Bus (3 Achsen)", { axles: 3, top: { line: "8", axles: 3 } }); one("lastwagen", "Lastwagen");
  const seg = (key, n, nm) => segParts(key, n, nm).forEach(o => list.push({ key, o }));
  seg("gelenkbus", 2, "Gelenkbus"); seg("tram", 5, "Tram"); seg("zug", 4, "Zug");
  // auf Seiten verteilen (Regale)
  const PW = 190, PH = 236; let pages = [[]], x = 0, y = 4, rowH = 0;
  list.forEach(it => { const z = netSize(it.key, it.o), w = z.w + 4, h = z.h + 10;
    if (x + w > PW) { x = 0; y += rowH; rowH = 0; } if (y + h > PH) { pages.push([]); x = 0; y = 4; rowH = 0; }
    pages[pages.length - 1].push({ ...it, x, y }); x += w + 2; rowH = Math.max(rowH, h); });
  pages.forEach((pl, k) => {
    const c = page(k === 0 ? "Bastelbogen zum Falten" : "", k === 0 ? `1:87, ohne Farbe – zum Anmalen. Ausschneiden, an den gestrichelten Linien nach unten falten, Laschen innen ankleben. Unten bleibt offen. Busse und Trams haben die Türen rechts. Gelenk: die runden Zungen unten waagrecht nach aussen falten, übereinanderlegen und eine Musterklammer durch beide Löcher stecken. Zwischen zwei Teilen bleiben ${GELENK} mm Platz, so lässt sich das Fahrzeug weit abwinkeln. Dünner Karton (160 g/m²) geht gut.` : "", { mass: 1, wide: 1 });
    const s = svg(PW, PH, `0 0 ${PW} ${PH}`); pl.forEach(it => net(s, it.key, it.x, it.y + 4, WHITE, it.o)); fig(c, s); });
  numberPages(false);
}
