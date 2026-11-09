/* Bogen 3: Fahrzeuge und Karten zum Ausschneiden (flach, 1:1) · Bogen 4: Bastelbogen zum Falten (3D, 1:1). Einseitig drucken. */
import { page, add, svg, fig, g, veh, txt, lineal, minuten, sign, P, VT, PC, fmt, esc, numberPages, setDoc } from "./lib.js";
import * as ES from "../src/engine/strasse.js";
import * as EW from "../src/engine/welt.js";
import * as AU from "../src/engine/auftrag.js";
export const WHITE = "#ffffff";
export const ZUG = { L: 290, W: 34 };

/* ---------- ohne Farbe: zum Anmalen ----------
   Bunte Flächen werden weiss (mit Strich), bunte Schraffuren fallen weg, bunte Striche werden schwarz. Grautöne bleiben. */
const chroma = c => { if (!c || c === "none" || c[0] !== "#") return false; let h = c.slice(1); if (h.length === 3) h = [...h].map(q => q + q).join("");
  const v = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); return Math.max(...v) - Math.min(...v) > 8; };
const dark = c => { if (!c || c[0] !== "#") return false; let h = c.slice(1); if (h.length === 3) h = [...h].map(q => q + q).join(""); return [0, 2, 4].every(i => parseInt(h.slice(i, i + 2), 16) < 90); };
export function lineart(root, o = {}) {
  [...root.querySelectorAll("*")].forEach(e => { if (e.closest("text")) return;
    const f = e.getAttribute("fill"), st = e.getAttribute("stroke");
    if (o.noWheels && dark(f) && (!st || st === "none")) { e.remove(); return; }
    if (chroma(st)) { if (!f || f === "none") { e.remove(); return; } e.setAttribute("stroke", P.INK); }
    if (chroma(f)) { e.setAttribute("fill", "#fff"); if (!st || st === "none") { e.setAttribute("stroke", P.INK); e.setAttribute("stroke-width", ".35"); } } });
  return root; }
/* ---------- flache Fahrzeuge: ohne Farbe, mit klarer Schnittlinie; Räder und Spiegel stehen nicht vor ---------- */
let clipN = 0;
export function flat(s, key, x, y, col, label, o = {}) { const t = VT[key], id = "cut" + (++clipN), r = Math.min(3, t.W * .3);
  const cp = P.el("clipPath", { id }, s); P.el("rect", { x, y, width: t.L, height: t.W, rx: r }, cp);
  const gc = g(s, ""); gc.setAttribute("clip-path", `url(#${id})`); P.el("rect", { x, y, width: t.L, height: t.W, rx: r, fill: "#fff" }, gc);
  lineart(veh(gc, key, x + t.L / 2, y + t.W / 2, 0, col, o), { noWheels: true });
  P.el("rect", { x, y, width: t.L, height: t.W, rx: r, fill: "none", stroke: P.INK, "stroke-width": .9 }, s);
  txt(s, x + t.L / 2, y + t.W + 4.2, label, { size: 3.4, cls: "num", fill: "#555" }); return t.L; }
function row(s, items, x0, y, gap = 6) { let x = x0; items.forEach(([k, col, lab, o]) => { x += flat(s, k, x, y, col, lab, o) + gap; }); }
/* lange Fahrzeuge in Teilen mit Zunge und Loch */
export function parts(s, key, n, x0, y, col, label, o = {}) {
  const t = key === "zug" ? ZUG : VT[key], l = t.L / n, w = t.W, gap = 16; let x = x0;
  for (let k = n - 1; k >= 0; k--) { // von hinten nach vorne, Front rechts; bricht um, wenn die Zeile voll ist
    if (x > x0 && x + l > x0 + 182) { x = x0; y += w + 12; }
    const gg = g(s, `translate(${x + l / 2} ${y + w / 2})`); P.vehicleTop(gg, "seg", l - .5, w, col, { first: k === 0, last: k === n - 1, cab2: key === "tram" || key === "zug" });
    if (k > 0) { P.el("path", { d: `M${l / 2 - .3} ${-w * .32} A${w * .32} ${w * .32} 0 0 1 ${l / 2 - .3} ${w * .32}`, fill: "#e9e9e9", stroke: P.INK, "stroke-width": .5, transform: "translate(0 0)" }, gg);
      P.el("path", { d: `M${l / 2} ${-w * .32} a${w * .32} ${w * .32} 0 0 1 0 ${w * .64}`, fill: "#e9e9e9", stroke: P.INK, "stroke-width": .8 }, gg);
      P.el("circle", { cx: l / 2 + w * .15, cy: 0, r: 1.3, fill: "#fff", stroke: P.INK, "stroke-width": .5 }, gg); }
    if (k < n - 1) P.el("circle", { cx: -l / 2 + w * .15, cy: 0, r: 1.3, fill: "#fff", stroke: P.INK, "stroke-width": .5 }, gg);
    lineart(gg);
    txt(s, x + l / 2, y + w + 4.2, `${label} ${n - k === n ? "vorne" : n - k === 1 ? "hinten" : "Teil " + (n - k)}`, { size: 3.2, cls: "num", fill: "#555" });
    x += l + gap; }
  return y + w + 12;
}
export function bogenFlach() {
  setDoc("Bogen 3 · Fahrzeuge und Karten zum Ausschneiden");
  let c = page("Fahrzeuge zum Ausschneiden", "1:87 wie die Spielfelder. Von oben gesehen, Front nach rechts. Entlang der dicken Linie ausschneiden. Zum Anmalen und Anschreiben. Mit «Verkehr» beschriftete Fahrzeuge bewegt die Spielleitung.", { mass: 1 });
  { const s = svg(182, 232, "0 0 182 232");
    txt(s, 0, 6, "Autos", { size: 6, anchor: "start" }); row(s, PC.slice(0, 3).map((col, k) => ["auto", col, "Auto " + (k + 1)]), 0, 10); row(s, PC.slice(3, 6).map((col, k) => ["auto", col, "Auto " + (k + 4)]), 0, 40);
    row(s, [["auto", WHITE, "Verkehr"], ["auto", WHITE, "Verkehr"], ["auto", WHITE, "Verkehr"]], 0, 70);
    txt(s, 0, 104, "Velos und Töffs", { size: 6, anchor: "start" }); row(s, PC.map((col, k) => ["velo", col, "Velo " + (k + 1)]).concat([["velo", WHITE, "Verkehr"], ["velo", WHITE, "Verkehr"]]), 0, 108, 2);
    row(s, PC.slice(0, 4).map((col, k) => ["töff", col, "Töff " + (k + 1)]).concat([["pizza", PC[2], "Pizzakurier"], ["pizza", PC[4], "Pizzakurier"]]), 0, 126, 4);
    txt(s, 0, 156, "Blaulicht", { size: 6, anchor: "start" }); row(s, [["polizei", WHITE, "Polizei"], ["ambulanz", WHITE, "Ambulanz"], ["polizei", WHITE, "Polizei"]], 0, 160);
    row(s, [["feuerwehr", "#e5372a", "Feuerwehr"]], 0, 194);
    fig(c, s); }
  c = page("Busse und Lastwagen", "Liniennummer oder Ladung auf die grosse Fläche schreiben.", { mass: 1 });
  { const s = svg(182, 232, "0 0 182 232");
    row(s, [["bus", PC[1], "Bus", { line: "13" }]], 0, 4); row(s, [["bus", PC[0], "Bus", { line: "7" }]], 0, 42);
    row(s, [["lastwagen", PC[4], "Lastwagen"]], 0, 80); row(s, [["lastwagen", WHITE, "Lastwagen (Verkehr)"]], 0, 118);
    row(s, [["bus", WHITE, "Bus (Verkehr)"]], 0, 156);
    fig(c, s); }
  c = page("Gelenkbus und Zug", "Gelenkbus in 2 Teilen, Zug in 4 Teilen. Jede Zunge kommt unter das nächste Teil, Musterklammer durch beide Löcher: So knickt das Fahrzeug in der Kurve.", { mass: 1 });
  { const s = svg(182, 232, "0 0 182 232");
    let y = parts(s, "gelenkbus", 2, 0, 6, PC[3], "Gelenkbus"); parts(s, "zug", 4, 0, y + 6, PC[0], "Zug");
    fig(c, s); }
  c = page("Tram", "Tram in 5 Teilen. Für ein zweites Tram diese Seite nochmals drucken.", { mass: 1 });
  { const s = svg(182, 232, "0 0 182 232");
    parts(s, "tram", 5, 0, 6, PC[3], "Tram");
    ["So kommen die Teile zusammen: Zunge mit Loch unter das nächste Teil schieben,", "bis die Löcher übereinander sind. Musterklammer von oben durchstecken, unten aufbiegen.", "Beim Tram: Teil 1 unter Teil 2, Teil 2 unter Teil 3 und so weiter."]
      .forEach((l, k) => txt(s, 0, 140 + k * 6, l, { size: 3.6, anchor: "start", cls: "num" }));
    fig(c, s); }
  c = page("Zeichenhilfen und Spielsachen", "Ausschneiden, am besten auf dünnen Karton kleben.", { mass: 1 });
  { const s = svg(182, 236, "0 0 182 236");
    txt(s, 0, 5, "Tempo-Lineal: Nullstrich an die Fahrzeugfront", { size: 4, anchor: "start", cls: "num" }); lineal(s, 0, 8); lineal(s, 0, 26);
    txt(s, 0, 48, "Minutenleiste: Büroklammer auf die aktuelle Minute", { size: 4, anchor: "start", cls: "num" }); minuten(s, 0, 51, 450, 467); minuten(s, 0, 64, 468, 485); minuten(s, 0, 77, 486, 503); minuten(s, 0, 90, 504, 525);
    txt(s, 0, 112, "Querstreifen: quer über die Strasse halten, Mitte auf die Mittellinie, beim Strich einen Punkt machen", { size: 4, anchor: "start", cls: "num" });
    const qs = (y, lab, list) => { txt(s, 0, y - 1.5, lab, { size: 3.6, anchor: "start", cls: "num", bold: 1 }); P.el("rect", { x: 0, y, width: 182, height: 9, fill: "#fff", stroke: P.INK, "stroke-width": .4 }, s); const m = 91; P.line(s, m, y, m, y + 9, { sw: .9, stroke: P.C.blue });
      list.forEach(([n, w], k) => { [-1, 1].forEach(d => P.line(s, m + d * w / 2, y + (k % 2 ? 4.5 : 0), m + d * w / 2, y + (k % 2 ? 9 : 4.5), { sw: .5 })); txt(s, m + w / 2 + 1, y + (k % 2 ? 8.4 : 3.6), n, { size: 2.6, anchor: "start", cls: "num" }); }); };
    qs(120, "Eine Strasse", Object.values(ES.STREETS).map(t => [t.n + " " + t.w / 5 + " H", t.w])); qs(136, "Kachelwelt", Object.values(EW.STREETS).map(t => [t.n + " " + t.w / 5 + " H", t.w]));
    txt(s, 0, 156, "Sperrungen (eine Spur) und Schranken", { size: 4, anchor: "start", cls: "num" });
    [["Unfall", P.C.yel], ["Brand", P.C.org], ["Baustelle", "#fff"], ["Baustelle", "#fff"]].forEach(([n, col], k) => { const x = k * 46; P.el("rect", { x, y: 160, width: 40, height: 30, rx: 2, fill: col, stroke: P.C.tail, "stroke-width": 1.6, "stroke-dasharray": n === "Baustelle" ? "4 2" : null }, s); txt(s, x + 20, 178, n, { size: 6 }); });
    [0, 1].forEach(k => { P.el("rect", { x: k * 92, y: 197, width: 85, height: 5, fill: "#fff", stroke: P.INK, "stroke-width": .5 }, s); for (let q = 0; q < 85; q += 10) P.el("rect", { x: k * 92 + q, y: 197, width: 5, height: 5, fill: P.C.tail }, s); txt(s, k * 92 + 42, 207, "Schranke", { size: 3.4, cls: "num" }); });
    txt(s, 0, 216, "Tafeln zum Hinlegen", { size: 4, anchor: "start", cls: "num" });
    [["stop", 12], ["stop", 30], ["vortritt", 48], ["vortritt", 66], ["rechts", 84], ["frage", 102], ["halt", 120], ["halt", 138]].forEach(([k, x]) => { const gg = sign(s, k, x, 226, .7); if (k === "halt") { gg.querySelector("text").textContent = x === 120 ? "13" : "7"; } });
    fig(c, s); }
  c = page("Auftragskarten", "Für das Spiel «Aufträge» (Spielheft Kachelwelt). Ausschneiden, verdeckt nach Uhrzeit sortieren.", {});
  { const d = add(c, `<div class="g3" style="grid-auto-rows:58mm;gap:3mm"></div>`), ICON = { pizza: "pizza", taxi: "auto", paket: "lastwagen" };
    AU.JOBS.forEach((j, k) => { const b = add(d, `<div class="card"><div class="row" style="align-items:center"><span class="n">${k + 1}</span><b class="hand" style="font-size:14pt">${AU.TYP[j[0]].n}</b><span style="margin-left:auto" class="small">ab ${j[1]}</span></div></div>`);
      const s = svg(50, 16, "-40 -14 80 28"); veh(s, ICON[j[0]], 0, 0, 0, j[0] === "pizza" ? PC[2] : j[0] === "taxi" ? PC[0] : PC[4]); b.appendChild(s);
      add(b, `<p><b>${esc(j[2])}</b> → <b>${esc(j[3])}</b></p><p class="hand" style="font-size:13pt">bis ${j[4]}</p><p class="small">${esc(j[5])}</p>`); }); }
  c = page("Personenkarten", "Für eigene Levels und Welten: ausfüllen, ausschneiden und den Fahrzeugen geben.", {});
  { const d = add(c, `<div class="g2" style="grid-auto-rows:58mm;gap:4mm"></div>`), ln = t => `<div style="display:flex;gap:2mm;align-items:flex-end"><b style="white-space:nowrap">${t}</b><div style="flex:1;border-bottom:.3mm solid #888;height:6mm"></div></div>`;
    for (let k = 0; k < 8; k++) add(d, `<div class="card"><div class="row" style="align-items:center"><span class="dot" style="background:${PC[k % PC.length]};width:5mm;height:5mm"></span><b class="hand" style="font-size:13pt">Person</b></div>${ln("Name:")}${ln("Fahrzeug:")}${ln("von → nach:")}${ln("bis:")}${ln("Warum?")}</div>`); }
  numberPages(false);
}

/* ---------- Bastelbogen (Netze) ---------- */
export const HT = { velo: 14, "töff": 14, pizza: 16, auto: 16, polizei: 16, ambulanz: 26, feuerwehr: 33, bus: 36, lastwagen: 36, gelenkbus: 36, tram: 38, zug: 42 };
function side(gg, key, L, H, col) { // Seitenansicht, Front rechts, Boden unten (y = H)
  const white = col === WHITE;
  if (key === "velo" || key === "töff" || key === "pizza") { P.el("rect", { x: 0, y: 0, width: L, height: H, fill: "#fff" }, gg);
    [L * .2, L * .8].forEach(x => P.el("circle", { cx: x, cy: H - 3.4, r: 3.2, fill: "none", stroke: P.INK, "stroke-width": .7 }, gg)); P.line(gg, L * .2, H - 3.4, L * .5, H - 6.5, { sw: .7 }); P.line(gg, L * .5, H - 6.5, L * .8, H - 3.4, { sw: .7 });
    P.el("circle", { cx: L * .5, cy: H - 11, r: 2, fill: "#f2c9a0", stroke: P.INK, "stroke-width": .5 }, gg); P.hatch(gg, "rectangle", [L * .38, H - 9, L * .24, 4], col === WHITE ? "#ddd" : col, { off: 0 });
    if (key === "pizza") P.el("rect", { x: 1, y: H - 10, width: 5, height: 4, fill: P.C.yel, stroke: P.INK, "stroke-width": .4 }, gg); return; }
  if (!white) P.hatch(gg, "rectangle", [0, 0, L, H], col, { off: .5, gap: 1.8, fw: 1.6 }); else P.el("rect", { x: 0, y: 0, width: L, height: H, fill: "#fff" }, gg);
  const win = (x, y, w, h) => P.el("rect", { x, y, width: w, height: h, rx: .8, fill: P.C.glass, stroke: P.INK, "stroke-width": .5 }, gg);
  const wheel = x => P.el("path", { d: `M${x - H * .2} ${H} A${H * .2} ${H * .2} 0 0 1 ${x + H * .2} ${H} Z`, fill: "#2a2a2a" }, gg);
  if (key === "auto" || key === "polizei") { win(L * .22, H * .12, L * .26, H * .38); win(L * .5, H * .12, L * .26, H * .38); [L * .2, L * .8].forEach(wheel); if (key === "polizei") { P.el("rect", { x: 0, y: H * .58, width: L, height: H * .14, fill: "#2f6fd8" }, gg); txt(gg, L / 2, H * .9, "POLIZEI", { size: 3, cls: "num", bold: 1 }); } }
  else if (key === "lastwagen") { P.el("rect", { x: 0, y: 0, width: L * .72, height: H * .82, fill: "#fff", stroke: P.INK, "stroke-width": .6 }, gg); win(L * .8, H * .1, L * .16, H * .32); [L * .15, L * .3, L * .86].forEach(wheel); }
  else if (key === "ambulanz" || key === "feuerwehr") { win(L * .78, H * .1, L * .18, H * .32); for (let x = 3; x < L * .7; x += 10) win(x, H * .14, 7, H * .24); [L * .2, L * .82].forEach(wheel);
    if (key === "ambulanz") P.el("path", { d: `M${L * .4} ${H * .5} h4 v-4 h4 v4 h4 v4 h-4 v4 h-4 v-4 h-4 z`, fill: P.C.tail }, gg); else for (let x = 4; x < L * .7; x += 6) P.line(gg, x, 1, x, H * .1, { sw: .4 }); }
  else { for (let x = 3; x < L - 6; x += 11) win(x, H * .12, 8.5, H * .34); win(L - 5, H * .1, 4, H * .6); if (key === "bus" || key === "gelenkbus") [L * .18, L * .82].forEach(wheel); else [L * .2, L * .8].forEach(wheel); }
  P.el("rect", { x: 0, y: 0, width: L, height: H, fill: "none", stroke: P.INK, "stroke-width": .6 }, gg);
}
function end(gg, W, H, col, front, key) { // Front- oder Heckansicht, Boden unten
  if (col !== WHITE && !["velo", "töff", "pizza"].includes(key)) P.hatch(gg, "rectangle", [-W / 2, -H / 2, W, H], col, { off: .4, gap: 1.8, fw: 1.4 }); else P.el("rect", { x: -W / 2, y: -H / 2, width: W, height: H, fill: "#fff" }, gg);
  if (["velo", "töff", "pizza"].includes(key)) { P.el("circle", { cx: 0, cy: H / 2 - 3, r: 1.6, fill: "#2a2a2a" }, gg); return; }
  P.el("rect", { x: -W / 2 + 2, y: -H / 2 + H * .1, width: W - 4, height: H * .36, rx: .8, fill: P.C.glass, stroke: P.INK, "stroke-width": .5 }, gg);
  [-1, 1].forEach(sx => P.el("circle", { cx: sx * (W / 2 - 3), cy: H / 2 - 4, r: 1.5, fill: front ? P.C.light : P.C.tail, stroke: P.INK, "stroke-width": .4 }, gg));
}
export function net(s, key, x, y, col, o = {}) {
  const t = key === "zug" ? ZUG : VT[key], L = o.L || t.L, W = t.W, H = HT[key], tab = 5;
  const gg = g(s, `translate(${x} ${y})`), X = o.tongL ? 12 : 0; // Platz links für Zunge
  const top = { x: X + H, y: H };
  // Flächen
  const outline = `M${X + H} 0 H${X + H + L} V${H} H${X + 2 * H + L} V${H + W} H${X + H + L} V${2 * H + W} H${X + H} V${H + W} H${X} V${H} H${X + H} Z`;
  P.el("path", { d: outline, fill: "#fff" }, gg);
  // Seiten
  { const a = g(gg, `translate(${X + H} ${H + W})`); side(a, key, L, H, col); }
  { const a = g(gg, `translate(${X + H} ${H}) scale(1 -1)`); side(a, key, L, H, col); }
  { const a = g(gg, `translate(${X + 1.5 * H + L} ${H + W / 2}) rotate(-90)`); end(a, W, H, col, true, key); }
  { const a = g(gg, `translate(${X + H / 2} ${H + W / 2}) rotate(90)`); end(a, W, H, col, false, key); }
  // Dach
  const cid = "roof" + (++clipN); { const cp = P.el("clipPath", { id: cid }, gg); P.el("rect", { x: top.x, y: top.y, width: L, height: W }, cp); }
  { const a0 = g(gg, ""); a0.setAttribute("clip-path", `url(#${cid})`); const a = g(a0, `translate(${top.x + L / 2} ${top.y + W / 2})`); if (o.seg) P.vehicleTop(a, "seg", L, W, col, o.seg); else P.vehicleTop(a, key, L, W, col, o.top || {}); }
  // Laschen an den Stirnseiten
  [[X + 2 * H + L, 1], [X, -1]].forEach(([ex, d]) => { const x0 = d > 0 ? X + H + L : X, x1 = x0 + H;
    [[H, -1], [H + W, 1]].forEach(([yy, dy]) => P.el("path", { d: `M${x0 + .8} ${yy} L${x0 + 2.4} ${yy + dy * tab} H${x1 - 2.4} L${x1 - .8} ${yy} Z`, fill: "#d9d9d9", stroke: P.INK, "stroke-width": .4 }, gg)); void ex; });
  // Zungen fürs Gelenk
  const tongue = (ex, dir) => { const r = W * .32; P.el("path", { d: `M${ex} ${H + W / 2 - r} a${r} ${r} 0 0 ${dir > 0 ? 1 : 0} 0 ${2 * r} Z`, fill: "#d9d9d9", stroke: P.INK, "stroke-width": .5 }, gg); P.el("circle", { cx: ex + dir * r * .5, cy: H + W / 2, r: 1.2, fill: "#fff", stroke: P.INK, "stroke-width": .4 }, gg); };
  if (o.tongR) tongue(X + 2 * H + L, 1); if (o.tongL) tongue(X, -1);
  lineart(gg);
  // Kontur und Falzlinien
  P.el("path", { d: outline, fill: "none", stroke: P.INK, "stroke-width": .9 }, gg);
  [[X + H, H, X + H + L, H], [X + H, H + W, X + H + L, H + W], [X + H, H, X + H, H + W], [X + H + L, H, X + H + L, H + W]].forEach(([a, b, c2, d]) => P.line(gg, a, b, c2, d, { sw: .45, dash: "2.4 1.6", stroke: "#555" }));
  txt(gg, X + H + L / 2, -2, o.label || t.n, { size: 3.6, cls: "num", bold: 1 });
  return { w: X + 2 * H + L + (o.tongR ? 12 : 0), h: 2 * H + W };
}
export function bogenBastel() {
  setDoc("Bogen 4 · Bastelbogen zum Falten");
  const list = [];
  const one = (key, col, label, o = {}) => list.push({ key, col, o: { label, ...o } });
  one("auto", PC[0], "Auto"); one("auto", PC[1], "Auto"); one("auto", WHITE, "Auto (Verkehr)"); one("velo", PC[2], "Velo"); one("töff", PC[3], "Töff"); one("pizza", PC[2], "Pizzakurier");
  one("polizei", WHITE, "Polizei"); one("ambulanz", WHITE, "Ambulanz"); one("feuerwehr", "#e5372a", "Feuerwehr");
  one("bus", PC[1], "Bus", { top: { line: "13" } }); one("lastwagen", PC[4], "Lastwagen");
  const seg = (key, n, col, nm) => { const t = key === "zug" ? ZUG : VT[key], l = t.L / n; for (let k = 0; k < n; k++) list.push({ key, col, o: { L: l - .5, label: `${nm} ${k === 0 ? "vorne" : k === n - 1 ? "hinten" : "Teil " + (k + 1)}`, seg: { first: k === 0, last: k === n - 1, cab2: key !== "gelenkbus" }, tongL: k > 0 } }); };
  seg("gelenkbus", 2, PC[3], "Gelenkbus"); seg("tram", 5, PC[1], "Tram"); seg("zug", 4, PC[0], "Zug");
  // auf Seiten verteilen (Regale)
  const PW = 190, PH = 236; let pages = [[]], x = 0, y = 4, rowH = 0;
  list.forEach(it => { const t = it.key === "zug" ? ZUG : VT[it.key], H = HT[it.key], w = (it.o.L || t.L) + 2 * H + (it.o.tongL ? 12 : 0) + 4, h = t.W + 2 * H + 8;
    if (x + w > PW) { x = 0; y += rowH; rowH = 0; } if (y + h > PH) { pages.push([]); x = 0; y = 4; rowH = 0; }
    pages[pages.length - 1].push({ ...it, x, y }); x += w + 2; rowH = Math.max(rowH, h); });
  pages.forEach((pl, k) => {
    const c = page(k === 0 ? "Bastelbogen zum Falten" : "", k === 0 ? "1:87. Ausschneiden, an den gestrichelten Linien nach unten falten, graue Laschen innen ankleben. Unten bleibt offen. Gelenk: runde Zunge unter das nächste Teil, Musterklammer durch beide Löcher. Dünner Karton (160 g/m²) geht gut." : "", { mass: 1, wide: 1 });
    const s = svg(PW, PH, `0 0 ${PW} ${PH}`); pl.forEach(it => net(s, it.key, it.x, it.y + 4, it.col, it.o)); fig(c, s); });
  numberPages(false);
}
