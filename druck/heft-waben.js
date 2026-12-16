/* Spielheft «Die Wabenwelt»: Waben zeichnen, Spielanleitung, Vortritt und Kreisel, zwei getestete Welten. A4 hoch, Karten A4 quer.
   Masse und Regeln wie im Waben-Motor (druck/waben/wabe.js = Kachelwelt-Motor auf Sechsecken, Testlauf 18.11.2026):
   Wabe 150 mm von Kante zu Kante, Ecken 86,6 mm von der Mitte, gerade 5 Felder, sanfte Kurve Radius 130 mm, spitze Ecke Radius 43 mm,
   Minikreisel Ring 51 mm (Breite 34 mm), Tempo im Kreisel 2 Felder. */
import { page, add, svg, fig, veh, sign, txt, P, PC, esc, numberPages, setDoc } from "./lib.js";
import * as E from "../src/engine/wabe.js";
import { mapData, zeichneWelt, hexPts, pts, ln, spitze, bbox, HR } from "../src/draw/waben.js";
import { LEVELS as WL } from "../src/levels/waben.js";
/* nach Namen suchen: die Liste der Waben-Levels ist gewachsen, die Indizes stimmen nicht mehr */
const levelText = n => { const t = WL.find(x => new RegExp("^name:\\s*" + n + "\\s*$", "m").test(x)); if (!t) throw new Error("Waben-Level fehlt: " + n); return t; };
const WELT1 = levelText("Am Kreisel"), WELT2 = levelText("Am Fluss");
import { downloadQR, runde } from "./gemeinsam.js";
import { fahrzeugTabelle, regelBoxen } from "./heft-strasse.js";
import { zugRegeln } from "./kacheln.js";

const INK = P.INK, GREY = "#9a9a9a";
const { UV, ANG, OPP, STREETS, RING_R } = E;
const el = (n, a, p) => P.el(n, a, p);
const num = (p, x, y, n, col = "#fff", r = 9) => { el("circle", { cx: x, cy: y, r, fill: col, stroke: INK, "stroke-width": 1.2 }, p); txt(p, x, y + r * .46, String(n), { size: r * 1.33, bold: 1, cls: "num" }); };
const hm = c => Math.floor(c / 60) + ":" + String(c % 60).padStart(2, "0");
const W = k => STREETS[k].w;
const cm = mm => String(Math.round(mm) / 10).replace(".", ",");
let uid = 0;

/* eine einzelne Wabe aus einer Zeile wie «Dorfstrasse W,O» */
const eine = spec => E.parseWorld("name: x\nstart: 7:30\nkachel: 0 0 " + spec + "\n");
function wabeFig(spec, o = {}) {
  const L = typeof spec === "string" ? eine(spec) : spec, r = o.r || 92, s = svg(o.w || 31, o.h || 31, o.vb || `${-r} ${-r} ${2 * r} ${2 * r}`);
  if (o.bg !== false) el("polygon", { points: pts(hexPts(0, 0)), fill: "#e3f1d6" }, s);
  if (o.pre) o.pre(s);
  zeichneWelt(s, L, { felder: o.felder !== false, mitte: true, orte: false, stubs: o.stubs, ring: o.ring });
  el("polygon", { points: pts(hexPts(0, 0)), fill: "none", stroke: GREY, "stroke-width": 1.4, "stroke-dasharray": "6 5" }, s);
  return { s, L, t: L.tiles["0,0"] };
}

/* Fahrzeug, das über den Arm d in die Wabe fährt: dist mm vor der Kante, auf der rechten Spur */
function anfahrt(s, t, d, key, col, dist = 40, o = {}) {
  const A = E.edgeMid(t, d), m = [-UV[d][0], -UV[d][1]], r = [-m[1], m[0]], q = (o.q != null ? o.q : W(E.armKind(t, d)) / 4), L = (P.VT ? 0 : 0) + (VTL[key] || 52);
  const x = A[0] + UV[d][0] * (dist + L / 2) + r[0] * q, y = A[1] + UV[d][1] * (dist + L / 2) + r[1] * q;
  veh(s, key, x, y, Math.atan2(m[1], m[0]) * 180 / Math.PI, col, o.veh || {});
  if (o.nr) { const off = W(E.armKind(t, d)) / 2 - q + 16; num(s, x + r[0] * off, y + r[1] * off, o.nr, "#fff", 11); }
  return [x, y];
}
const VTL = { auto: 52, velo: 21, bus: 115, lastwagen: 115, töff: 24, polizei: 52, kleinbus: 62 };
/* Weg von Arm e nach Arm x (rechte Spuren) als Pfeil */
function weg(s, t, e, x, col, o = {}) {
  const A = E.edgeMid(t, e), B = E.edgeMid(t, x), me = [-UV[e][0], -UV[e][1]], re = [-me[1], me[0]], rx = [-UV[x][1], UV[x][0]], qe = W(E.armKind(t, e)) / 4, qx = W(E.armKind(t, x)) / 4;
  const a = [A[0] + re[0] * qe + UV[e][0] * 6, A[1] + re[1] * qe + UV[e][1] * 6], b = [B[0] + rx[0] * qx + UV[x][0] * (o.out || 30), B[1] + rx[1] * qx + UV[x][1] * (o.out || 30)];
  let d;
  if (t.kreisel) { const c = E.center(t), rr = RING_R, a0 = ANG[e] - 22; let a1 = ANG[x] + 22; while (a1 > a0) a1 -= 360; const P0 = [c[0] + Math.cos(a0 * Math.PI / 180) * rr, c[1] + Math.sin(a0 * Math.PI / 180) * rr], P1 = [c[0] + Math.cos(a1 * Math.PI / 180) * rr, c[1] + Math.sin(a1 * Math.PI / 180) * rr];
    d = `M${a[0]} ${a[1]} L${P0[0]} ${P0[1]} A${rr} ${rr} 0 ${a0 - a1 > 180 ? 1 : 0} 0 ${P1[0]} ${P1[1]} L${b[0]} ${b[1]}`; }
  else d = `M${a[0]} ${a[1]} C${a[0] + me[0] * 55} ${a[1] + me[1] * 55} ${b[0] - UV[x][0] * 75} ${b[1] - UV[x][1] * 75} ${b[0]} ${b[1]}`;
  el("path", { d, fill: "none", stroke: col, "stroke-width": o.sw || 2.4, "stroke-dasharray": o.dash || null }, s); spitze(s, b[0], b[1], ANG[x], col, 5);
}
/* Box mit Bild */
const box = (d, t, s, x, cls = "") => { const b = add(d, `<div class="box ${cls}" style="padding:2mm 3mm;gap:1mm"><h3>${t}</h3></div>`); if (s) fig(b, s); add(b, `<p style="font-size:8.4pt">${x}</p>`); return b; };

/* ---------- Seite «Waben zeichnen» ---------- */
function wabenZeichnen(c) {
  const st = add(c, `<div class="g3"></div>`);
  const K = (n, t, x, draw) => { const b = add(st, `<div class="box" style="padding:2mm 3mm"><div class="step"><span class="n">${n}</span><div class="fill"><b>${t}</b><span style="font-size:8.6pt">${x}</span></div></div></div>`); const s = svg(20, 20, "-100 -100 200 200"); s.style.flex = "none"; draw(s); b.querySelector(".step").appendChild(s); };
  K(1, "Kreis", "Zirkel auf 8,7 cm öffnen, einen Kreis ziehen.", s => { el("circle", { cx: 0, cy: 0, r: HR, fill: "none", stroke: INK, "stroke-width": 2 }, s); el("circle", { cx: 0, cy: 0, r: 4, fill: INK }, s); ln(s, 0, 0, HR * .87, -HR * .5, { sw: 1.4, dash: "6 4" }); });
  K(2, "Sechs Ecken", "Gleiche Öffnung: oben beginnen, sechsmal rundherum abtragen.", s => { el("circle", { cx: 0, cy: 0, r: HR, fill: "none", stroke: "#bbb", "stroke-width": 1.4 }, s);
    hexPts(0, 0).forEach(([x, y], i) => { el("path", { d: `M${x - 16} ${y - 7} Q${x} ${y + 12} ${x + 16} ${y - 7}`, transform: `rotate(${i * 60 + 180} ${x} ${y})`, fill: "none", stroke: INK, "stroke-width": 1.6 }, s); el("circle", { cx: x, cy: y, r: 5, fill: INK }, s); }); });
  K(3, "Wabe", "Ecken verbinden. Von Kante zu Kante 15 cm. Kantenmitten markieren: Dort beginnt die Strasse.", s => { el("polygon", { points: pts(hexPts(0, 0)), fill: "#e3f1d6", stroke: INK, "stroke-width": 2.4 }, s);
    E.EDGES.forEach(d => el("circle", { cx: UV[d][0] * 75, cy: UV[d][1] * 75, r: 6, fill: "#e33" }, s)); });
  const t = add(c, `<table class="kompakt"><thead><tr><th>Strasse</th><th>Breite</th><th>Tempo gerade</th><th>Kurve, Kreuzung</th><th>Wer passt aneinander vorbei?</th></tr></thead><tbody></tbody></table>`).querySelector("tbody");
  const WHO = { hauptstrasse: "Bus und Bus. In der Kurve: Bus nur mit Velo und Töff", dorfstrasse: "Bus und Bus. In der Kurve: Bus nur mit Velo und Töff", quartierstrasse: "Auto und Auto ja, Bus und Auto nein", gasse: "Auto und Velo ja, Auto und Auto nein", "brücke": "Auto und Velo ja, Auto und Auto nein", kiesweg: "nur Velo und Töff" };
  ["hauptstrasse", "dorfstrasse", "quartierstrasse", "gasse", "brücke", "kiesweg"].forEach(k => { const v = STREETS[k];
    t.insertAdjacentHTML("beforeend", `<tr><td><b>${v.n}</b></td><td>${cm(v.w)} cm</td><td>${v.v / 10} Felder</td><td>${Math.min(3, v.v / 10)} Felder</td><td>${WHO[k]}</td></tr>`); });
  t.insertAdjacentHTML("beforeend", `<tr><td><b>Kreisel</b></td><td>Ring ${cm(W("kreisel"))} cm</td><td colspan="2">2 Felder, gegen den Uhrzeigersinn</td><td>nur hintereinander</td></tr>`);
  const d = add(c, `<div class="g4" style="gap:2mm"></div>`);
  const B = (titel, text, spec, o = {}) => { const { s } = wabeFig(spec, { w: 30, h: 30, ...o }); if (o.draw) o.draw(s); const b = add(d, `<div class="box" style="padding:1.2mm 1.6mm;gap:.3mm;align-items:center"></div>`); b.appendChild(s);
    add(b, `<b class="hand" style="font-size:11pt">${titel}</b>`); add(b, `<span class="small" style="text-align:center;line-height:1.2;font-size:7.6pt">${text}</span>`); };
  const Z = (s, x, y) => el("circle", { cx: x, cy: y, r: 5, fill: "#e33", stroke: INK, "stroke-width": 1 }, s);
  B("Gerade", "Zwei Kanten gegenüber. 5 Felder: alle 3 cm ein Strich", "Dorfstrasse W,O");
  B("Sanfte Kurve", "Eine Kante dazwischen. Zirkel in die Mitte der Nachbarwabe, 13 cm. 4 bis 5 Felder", "Dorfstrasse W,NO", { r: 112, draw: s => { Z(s, -75, -129.9); ln(s, -75, -129.9, -75 + 112 * .5, -129.9 + 112 * .87, { sw: 1.2, dash: "4 3" }); } });
  B("Spitze Ecke", "Kanten nebeneinander. Zirkel in die Ecke dazwischen, 4,3 cm. 3 Felder", "Quartierstrasse W,NW", { draw: s => Z(s, -75, -43.3) });
  B("Sackgasse", "Wendeplatz 6,3 cm um die Mitte. Wenden bis Kleinbus und Ambulanz", "Quartierstrasse W");
  B("Einmündung", "Eine Gerade, dazu eine Strasse von der Seite", "Quartierstrasse W,O,NO");
  B("Y-Kreuzung", "Drei Strassen, immer eine Kante dazwischen", "Quartierstrasse O,NW,SW");
  B("Kreuzung", "Zwei Geraden kreuzen sich schräg", "Quartierstrasse W,O,NO,SW");
  B("Kreisel", "Ring 6,4 cm aussen, Insel 2,4 cm mit Pflaster. 12 Felder: 4,4 cm sechsmal abtragen, dann halbieren", "Kreisel W,O,NO,SW", { felder: false, ring: true });
  B("Brücke", "4 cm breit, darunter der Fluss", (() => { const L = eine("Brücke W,O"); L.tiles["0,0"].unter = ["NW", "SO"]; return L; })(), { felder: false });
  B("Gleis", "Schienen 1,65 cm auseinander, Schwellen 2,6 cm", "Gleis W,O", { felder: false });
  B("Bahnübergang", "Schranken 4 cm neben der Gleismitte. Rot: Gleisbereich", "Dorfstrasse W,O bahn=NW,SO", { felder: false });
  B("Busspur", "3,2 cm mehr, rechts. Nur Bus und Blaulicht", "Hauptstrasse W,O busspur=O", { felder: false });
}

/* ---------- Seite «Wer darf zuerst?» ---------- */
const VB = "-215 -122 430 244", FW = 78, FH = 78 * 244 / 430;
const F = (spec, o = {}) => wabeFig(spec, { w: FW, h: FH, vb: VB, felder: false, stubs: 150, ...o });
function warte(s, t, d, stop) { const A = E.edgeMid(t, d), m = [-UV[d][0], -UV[d][1]], r = [-m[1], m[0]], h = W(E.armKind(t, d)) / 2, P0 = [A[0] + UV[d][0] * 3, A[1] + UV[d][1] * 3];
  ln(s, P0[0], P0[1], P0[0] + r[0] * h, P0[1] + r[1] * h, { sw: stop ? 3.6 : 2.2, dash: stop ? null : "5 4" });
  if (stop) sign(s, "stop", A[0] + UV[d][0] * 20 + r[0] * (h + 16), A[1] + UV[d][1] * 20 + r[1] * (h + 16), 1.4); }
function vortrittWaben(c) {
  const d = add(c, `<div class="g2" style="gap:2.4mm"></div>`), sw = 1.8;
  { const { s, t } = F("Quartierstrasse O,NW,SW"); anfahrt(s, t, "O", "auto", PC[0], 14, { nr: 2 }); anfahrt(s, t, "NW", "auto", PC[1], 14, { nr: 1 });
    weg(s, t, "NW", "SW", PC[1], { sw, dash: "5 4" }); weg(s, t, "O", "NW", PC[0], { sw, dash: "5 4" });
    box(d, "Rechtsvortritt", s, "Keine Tafel: Wer von rechts kommt, fährt zuerst. Blau kommt für Rot von rechts."); }
  { const { s, t } = F("Quartierstrasse W,O,SO"); warte(s, t, "SO", true); anfahrt(s, t, "SO", "auto", PC[1], 12, { nr: 2 }); anfahrt(s, t, "O", "auto", PC[0], 14, { nr: 1 });
    box(d, "Stopp und Kein Vortritt", s, "Stopp: ganz anhalten, eine Runde Tempo 0, dann fahren, wenn frei ist. Gestrichelte Linie mit Dreieck: die anderen zuerst lassen, ohne anzuhalten."); }
  { const { s, t } = F("Quartierstrasse O,NW,SW"), w = 150;
    const cp = "cp" + (++uid), defs = el("defs", {}, s), clip = el("clipPath", { id: cp }, defs); mapData(eine("Quartierstrasse O,NW,SW")).roads.forEach(r => el("polygon", { points: pts(r) }, clip));
    const wedge = (a0, a1, col) => { const A = [Math.cos(a0 * Math.PI / 180) * w, Math.sin(a0 * Math.PI / 180) * w], B = [Math.cos(a1 * Math.PI / 180) * w, Math.sin(a1 * Math.PI / 180) * w]; el("path", { d: `M0 0 L${A[0]} ${A[1]} A${w} ${w} 0 0 1 ${B[0]} ${B[1]} Z`, fill: col, opacity: .3, "clip-path": `url(#${cp})` }, s); };
    wedge(0, 120, PC[0]); wedge(-120, 0, PC[1]); wedge(120, 240, PC[1]);
    [-60, 60, 180].forEach(a => ln(s, 0, 0, Math.cos(a * Math.PI / 180) * 34, Math.sin(a * Math.PI / 180) * 34, { sw: 1, dash: "3 2" }));
    anfahrt(s, t, "O", "auto", PC[1], 14); weg(s, t, "O", "SW", PC[1], { sw }); anfahrt(s, t, "SW", "auto", PC[0], 12); weg(s, t, "SW", "O", PC[0], { sw });
    box(d, "Mitte der Y-Kreuzung", s, "Sie hat drei Teile. Rechts abbiegen braucht 1 Teil (rot), links abbiegen 2 (blau). Wer verschiedene Teile braucht, darf gleichzeitig hinein. Eine Kreuzung mit vier Strassen hat 4 Teile: rechts 1, geradeaus 2, links 3."); }
  { const { s, t } = F("Quartierstrasse W,O,NO,SW"); anfahrt(s, t, "W", "auto", PC[0], 14, { nr: 2 }); weg(s, t, "W", "NO", PC[0], { sw }); anfahrt(s, t, "O", "auto", PC[1], 14, { nr: 1 }); weg(s, t, "O", "W", PC[1], { sw });
    box(d, "Links abbiegen", s, "Wer links abbiegt, lässt den Gegenverkehr zuerst, auch wenn er sonst Vortritt hätte."); }
  { const { s, t } = F("Hauptstrasse W,O,SW:Quartierstrasse"); anfahrt(s, t, "SW", "auto", PC[1], 12, { nr: 2 }); anfahrt(s, t, "W", "auto", PC[0], 14, { nr: 1 });
    box(d, "Breite vor schmaler Strasse", s, "Mündet eine schmale Strasse in eine breitere, hat die breitere Vortritt, auch wenn die schmale von rechts kommt."); }
  { const { s, t } = F("Kreisel W,O,NO,SW:Quartierstrasse"); warte(s, t, "SW", false); anfahrt(s, t, "W", "auto", PC[0], 4, { nr: 1 }); weg(s, t, "W", "NO", PC[0], { sw });
    anfahrt(s, t, "SW", "auto", PC[1], 8, { nr: 2 }); weg(s, t, "SW", "W", PC[1], { sw, dash: "5 4" });
    box(d, "Der Kreisel", s, "Gegen den Uhrzeigersinn, höchstens 2 Felder pro Runde. <b>Wer drin ist, hat Vortritt.</b> Wer hinein will, wartet an der Wabenkante, bis vor ihm frei ist. Zeigt vorher eure Ausfahrt."); }
  add(c, `<div class="box y" style="padding:2mm 3mm;gap:1mm"><h3>Kreisel-Regel für Anfänger</h3>
    <p style="font-size:8.6pt">Ohne Absprache gibt es im Kreisel schnell einen Stau: Alle sind drin, niemand kommt hinaus. Beim ersten Spiel gelten zwei Zusatzregeln:</p>
    <div class="g2" style="gap:2mm"><div class="step"><span class="n">A</span><div style="font-size:8.6pt"><b>Nur hinein, wenn du hinauskommst</b>Der Weg bis zu deiner Ausfahrt ist frei, von links kommt niemand, und nach der Ausfahrt hat dein ganzes Fahrzeug Platz. Zwei Kreisel nebeneinander zählen wie einer.</div></div>
    <div class="step"><span class="n">B</span><div style="font-size:8.6pt"><b>Lange Fahrzeuge allein</b>Bus, Lastwagen, Feuerwehr und Gelenkbus fahren nur in einen leeren Kreisel. Solange sie drin sind, fährt niemand hinein.</div></div></div></div>`);
}

/* ---------- Seite «Kurven, Platz, eigene Welten» ---------- */
function kurvenPlatz(c) {
  add(c, `<p>Die <b>sanfte Kurve</b> ist weit und bequem. Die <b>spitze Ecke</b> ist eng: Lange Fahrzeuge kommen dort nur auf breiten Strassen herum. In einer Sackgasse wenden nur Fahrzeuge bis Kleinbus und Ambulanz.</p>`);
  const t = add(c, `<table class="kompakt"><thead><tr><th>Strasse</th><th>gerade</th><th>sanfte Kurve</th><th>spitze Ecke</th></tr></thead><tbody></tbody></table>`).querySelector("tbody");
  const ALLE = "alle", LANG = "nicht Bus, Lastwagen, Feuerwehr, Gelenkbus";
  [["Haupt- und Dorfstrasse", ALLE, ALLE, ALLE], ["Quartierstrasse", ALLE, ALLE, LANG], ["Gasse", ALLE, LANG, LANG], ["Kiesweg", ALLE, LANG, LANG]]
    .forEach(r => t.insertAdjacentHTML("beforeend", `<tr><td><b>${r[0]}</b></td>${r.slice(1).map(x => `<td>${x}</td>`).join("")}</tr>`));
  const d = add(c, `<div class="g2" style="gap:2.4mm"></div>`);
  { const { s, t } = F("Quartierstrasse W,NW"); anfahrt(s, t, "W", "bus", PC[1], 6, { veh: { line: "7" } }); el("path", { d: "M-40 -10 L-5 -75", stroke: "#e33", "stroke-width": 5, "stroke-linecap": "round" }, s); el("path", { d: "M-5 -10 L-40 -75", stroke: "#e33", "stroke-width": 5, "stroke-linecap": "round" }, s);
    box(d, "Spitze Ecke", s, "Auf Quartierstrasse, Gasse und Kiesweg kommen Bus, Lastwagen, Feuerwehr und Gelenkbus nicht um die spitze Ecke. Zeichnet für sie eine sanfte Kurve."); }
  { const { s, t } = F("Dorfstrasse W,NO"); anfahrt(s, t, "W", "bus", PC[1], 6, { veh: { line: "7" }, nr: 1 }); anfahrt(s, t, "NO", "auto", PC[0], -4, { nr: 2 });
    box(d, "Um die Kurve", s, "In Kurven höchstens 3 Felder. Bus, Lastwagen und Feuerwehr holen aus: Dann kommt nur ein Velo oder Töff an ihnen vorbei. Wer entgegenkommt, wartet vor der Kurve."); }
  { const { s, t } = F("Hauptstrasse W,O engstelle=R"); anfahrt(s, t, "W", "auto", PC[0], -95, { q: -9, nr: 1 }); anfahrt(s, t, "O", "lastwagen", PC[1], 15, { nr: 2 });
    box(d, "Engstelle", s, "Passen zwei Fahrzeuge nicht aneinander vorbei, darf nur eines hinein. Wer schon drin ist, fährt zuerst. Die anderen warten davor."); }
  { const { s, t } = F("Quartierstrasse W,O ausweichstelle=L"); anfahrt(s, t, "O", "auto", PC[0], -110, { q: 30 }); anfahrt(s, t, "W", "bus", PC[1], 10, { veh: { line: "7" } });
    box(d, "Ausweichstelle", s, "Eine Bucht auf einer Seite. Wer auf dieser Seite fährt, wartet dort und lässt die anderen vorbei."); }
  add(c, `<h2>Eigene Welten bauen</h2>`);
  add(c, `<div class="g2" style="gap:2.4mm;font-size:8.8pt">
    <div class="box" style="padding:2mm 3mm"><div class="step"><span class="n">1</span><div><b>Kreisel nicht nebeneinander</b>Zwischen zwei Kreiseln braucht es eine Strassenwabe.</div></div></div>
    <div class="box" style="padding:2mm 3mm"><div class="step"><span class="n">2</span><div><b>Platz beim Bahnübergang</b>Bis zum nächsten Kreisel, zur Haltestelle oder zum Unfall mindestens zwei Waben.</div></div></div>
    <div class="box" style="padding:2mm 3mm"><div class="step"><span class="n">3</span><div><b>Lange Fahrzeuge nicht in die Sackgasse</b>Bus und Lastwagen können dort nicht wenden.</div></div></div>
    <div class="box" style="padding:2mm 3mm"><div class="step"><span class="n">4</span><div><b>Nur hinein, wenn dahinter Platz ist</b>Nie auf Gleise, Klappbrücke oder in den Kreisel, wenn ihr dahinter warten müsst.</div></div></div></div>`);
}

/* ---------- Welten ---------- */
const FORM = t => { if (t.type !== "strasse") return null; if (t.kreisel) return "Kreisel"; const n = t.arms.length; if (n === 1) return "Sackgasse";
  if (n === 2) { const [e, x] = t.arms, k = Math.abs(E.EDGES.indexOf(e) - E.EDGES.indexOf(x)) % 6; return OPP[e] === x ? "gerade" : (k === 1 || k === 5) ? "spitze Ecke" : "sanfte Kurve"; }
  if (n === 3) return t.arms.some(d => t.arms.includes(OPP[d])) ? "Einmündung" : "Y-Kreuzung"; return "Kreuzung"; };
const LNAME = { wiese: "Wiese", wald: "Wald", park: "Park", berg: "Berg", stadt: "Stadt", wasser: "Fluss", gleis: "Gleis", parkplatz: "Parkplatz" };
function wabenListe(L) { const n = {}; Object.values(L.tiles).forEach(t => { let k;
  if (t.type === "strasse") { const f = FORM(t); k = f === "Kreisel" ? "Kreisel" : `${STREETS[t.kind].n} ${f}`; if (t.rail) k = STREETS[t.kind].n + " mit Bahnübergang"; if (t.bus) k += " mit " + (t.velo ? "Veloweg" : "Busspur"); if (t.insel) k += " mit Insel"; if (t.eng) k += " mit Engstelle"; if (t.tunnel) k = "Tunnel"; if (t.bay) k += " mit Ausweichstelle"; }
  else k = t.type === "gleis" && t.station ? "Bahnhof" : LNAME[t.type] || t.type; n[k] = (n[k] || 0) + 1; });
  return Object.entries(n).sort((a, b) => b[1] - a[1]); }
function karte(L, titel, extra) {
  const c = page(titel, "", { quer: true }); const [x, y, w, h] = bbox(L, 10), s = svg(10, 10, `${x} ${y} ${w} ${h}`);
  s.removeAttribute("width"); s.removeAttribute("height"); s.style.width = "100%"; s.style.height = "100%"; s.style.display = "block";
  const box = add(c, `<div style="flex:1;min-height:0;display:flex;justify-content:center"></div>`); box.appendChild(s);
  Object.values(L.tiles).forEach(t => { const cc = E.center(t); el("polygon", { points: pts(hexPts(cc[0], cc[1])), fill: "none" }, s); });
  zeichneWelt(s, L, { mitte: true, fs: 24 });
  Object.values(L.tiles).forEach(t => { const cc = E.center(t); el("polygon", { points: pts(hexPts(cc[0], cc[1])), fill: "none", stroke: "#888", "stroke-width": 1.2, "stroke-dasharray": "6 5" }, s); });
  if (extra) extra(s, L);
  return c;
}
function marke(s, L, xy, text, col = "#c22", o = {}) { const t = L.tiles[xy], c = E.center(t), x = c[0] + (o.dx || 0), y = c[1] + (o.dy || 0), w = text.length * 11 + 22;
  el("rect", { x: x - w / 2, y: y - 17, width: w, height: 30, rx: 6, fill: "#fff", stroke: col, "stroke-width": 2.4, "stroke-dasharray": o.dash ? "6 4" : null }, s); txt(s, x, y + 5, text, { size: 19, fill: col }); }
function plaene(c, L, o = {}) {
  add(c, `<p class="lead">${esc(L.story.replace(", und auf der Hauptstrasse fährt Verkehr", ""))}</p>`);
  add(c, `<div class="box"><h3>Diese Waben braucht ihr</h3><div class="chips">${wabenListe(L).map(([k, n]) => `<span class="chip">${n} × ${esc(k)}</span>`).join("")}</div></div>`);
  add(c, `<h2>Die Pläne</h2>`);
  const t = add(c, `<table><thead><tr><th>Wer</th><th>Fahrzeug</th><th>Plan</th><th>Wunschzeit</th></tr></thead><tbody></tbody></table>`).querySelector("tbody");
  L.vehicles.forEach(v => { const plan = v.line ? "Linie " + v.line + ": " + L.lines[v.line].join(" → ") : (v.via || [v.from, v.to]).join(" → ");
    t.insertAdjacentHTML("beforeend", `<tr><td><b>${esc(v.person)}</b></td><td>${esc(v.label)}</td><td>${esc(plan)}<br><span class="small">${esc(v.intent || "")}</span></td><td><b>${hm(v.deadline)}</b></td></tr>`); });
  add(c, `<p class="small">Startzeit ${hm(L.start)}. Jedes Fahrzeug startet am ersten Ort seines Plans, Busse an der ersten Haltestelle. Wer ankommt, bleibt dort stehen. Gelingt es allen bis zur Wunschzeit?</p>`);
}
function bereiche(list) { const out = []; list.forEach(c => { const l = out[out.length - 1]; if (l && c === l[1] + 1) l[1] = c; else out.push([c, c]); }); return out.map(([a, b]) => a === b ? hm(a) : hm(a) + "–" + hm(b)).join(", "); }
function zeiten(L) { const z = [], b = [], f = [], fe = []; for (let r = 0; r < 50; r++) { const c = L.start + r; if (E.closedCrossings(L, E.trainsAt(L, r, 0, 1)).size || E.closedCrossings(L, E.trainsAt(L, r, 1, 1)).size) z.push(c);
  const d = E.dynState(L, c); if (d.some(o => o.art === "brücke")) b.push(c); if (d.some(o => o.art === "fuss")) f.push(c); if (d.some(o => o.art === "fels" && o.block != null)) fe.push(c); }
  return { z: bereiche(z), b: bereiche(b), f: bereiche(f), fe: bereiche(fe) }; }

function welt1() {
  const L = E.parseWorld(WELT1);
  karte(L, "Welt 1: Am Kreisel");
  const c = page("Welt 1: Am Kreisel", "Mittel · drei Kreisel, zwei Buslinien, acht Pläne");
  plaene(c, L);
  add(c, `<div class="box y"><p><b>Achtung Kreisel:</b> Der grosse Kreisel an der Hauptstrasse und die zwei kleinen im Dorf sind die engen Stellen. Besprecht, wer zuerst hineinfährt. Beim ersten Spiel gilt die Kreisel-Regel für Anfänger. Unser Computer-Test brauchte ohne Zusatzregel bis 8:09, mit Zusatzregel dauert es länger. Schafft ihr es schneller?</p></div>`);
}
function welt2() {
  const L = E.parseWorld(WELT2), Z = zeiten(L);
  karte(L, "Welt 2: Am Fluss", (s, L) => {
    marke(s, L, "9,3", "Unfall", "#c22", { dy: -62 }); marke(s, L, "2,3", "Brand", "#c22", { dy: -62 }); marke(s, L, "5,2", "Unfall", "#c22", { dx: 52 });
    marke(s, L, "8,3", "Baustelle", "#d87a00", { dy: -62, dash: 1 }); marke(s, L, "4,5", "Steinschlag", "#7a5a2a", { dy: 62 }); marke(s, L, "5,1", "Zebrastreifen", "#1d1d1d", { dx: 60, dy: -50 });
    marke(s, L, "6,0", "Schiff", "#2a6fb5", { dy: 0 }); });
  const c = page("Welt 2: Am Fluss", "Schwer · Blaulicht, Zug, Schiff, Fussgänger, Steinschlag, neun Pläne");
  plaene(c, L);
  add(c, `<h2>Was sonst noch passiert</h2>`);
  add(c, `<table class="kompakt"><tbody>
    <tr><td><b>S-Bahn</b></td><td>Fährt in Seebrück ab um 7:35, 7:55, 8:15. Der Gegenzug um 7:42, 8:02, 8:22. Schranke am Bahnübergang zu: ${Z.z}.</td></tr>
    <tr><td><b>Schiff</b></td><td>Fährt ab 7:34 den Fluss hinunter und wieder hinauf. Klappbrücke offen: ${Z.b}.</td></tr>
    <tr><td><b>Zebrastreifen</b></td><td>Kinder gehen über die Strasse zur Schule: ${Z.f}.</td></tr>
    <tr><td><b>Steinschlag</b></td><td>Im Tunnel rollt ein Felsbrocken auf die Strasse: ${Z.fe}.</td></tr>
    <tr><td><b>Baustelle</b></td><td>Am Osttor ist eine Spur gesperrt bis 7:44.</td></tr>
    <tr><td><b>Unfall und Brand</b></td><td>Bleiben, bis das richtige Blaulicht eine Runde dort gestanden hat: Polizei am Osttor, Feuerwehr vor dem Bahnhof, Ambulanz auf dem Schulweg.</td></tr></tbody></table>`);
  add(c, `<div class="box y"><p><b>Tipp:</b> Zuerst müssen die Blaulichter durch. Solange der Brand vor dem Bahnhof brennt, kommt niemand vom Westtor in die Stadt. Unser Test schaffte es bis 8:04.</p></div>`);
}

export function heftWaben() {
  setDoc("11 · Spielheft Wabenwelt");
  /* 1 Titel */
  let c = page("Spielheft: Aneinander vorbei – Wabenwelt", "");
  add(c, `<p class="lead">Die Wabenwelt ist aus Sechsecken gebaut. Die Strassen laufen schräg, es gibt sanfte Kurven, spitze Ecken und Kreisel. Jede Person hat einen Plan: wohin, warum und bis wann. <b>Ihr sprecht euch ab, damit alle rechtzeitig ankommen.</b></p>`);
  { const L = E.parseWorld(WELT1), [x, y, w, h] = bbox(L, 6), s = svg(182, 182 * h / w, `${x} ${y} ${w} ${h}`); zeichneWelt(s, L, { mitte: true, fs: 22 }); fig(c, s); }
  add(c, `<div class="box y"><p style="font-size:12pt;line-height:1.35"><b>Erklärt euren Plan und hört einander zu. Wenn es hupt, ist niemand schuld: Ihr plant die Runde einfach neu.</b></p></div>`);
  add(c, `<h2>Das braucht ihr</h2>`);
  add(c, `<div class="g3">
    <div class="box" style="padding:2mm 3mm"><div class="step"><span class="n">✎</span><div><b>Waben</b>Karton, Zirkel, Bleistift, Lineal und Radiergummi. Jede Wabe 15 cm von Kante zu Kante.</div></div></div>
    <div class="box" style="padding:2mm 3mm"><div class="step"><span class="n">▭</span><div><b>Fahrzeuge</b>Ausgeschnitten, gefaltet oder Spielzeugautos. Gleich gross wie in der Kachelwelt.</div></div></div>
    <div class="box" style="padding:2mm 3mm"><div class="step"><span class="n">◷</span><div><b>Uhr</b>Minutenleiste mit Büroklammer oder eine Spieluhr.</div></div></div></div>`);
  add(c, `<p class="small">Die Wabenwelt ist eine eigene Welt neben «Eine Strasse» und der Kachelwelt. Fahrzeuge, Felder und die meisten Regeln sind gleich. Neu sind die Waben, die schrägen Kreuzungen und der Kreisel.</p>`);

  /* 2 Waben zeichnen */
  c = page("Waben zeichnen", "");
  wabenZeichnen(c);

  /* 3 Spielanleitung */
  c = page("Spielanleitung", "");
  runde(c, "welt");
  regelBoxen(c, ["Rechts fahren", "Abstand und Hup", "Überholen", "Rückwärts fahren", "Am Ziel stehen bleiben", "Verkehrsinsel"], true);

  /* 4 Wer darf zuerst? */
  c = page("Wer darf zuerst?", "");
  vortrittWaben(c);

  /* 5 Kurven und Platz */
  c = page("Kurven, Engstellen, eigene Welten", "");
  kurvenPlatz(c);

  /* 6 Mehr Regeln */
  c = page("Blaulicht, Tunnel, Schiff", "");
  regelBoxen(c, ["Blaulicht", "Busspur", "Pizzakurier", "Unfall, Brand, Baustelle", "Tunnel und Sichtwand", "Fussgänger", "Felsbrocken", "Schiff und Klappbrücke"], true);
  add(c, `<div class="box y"><p><b>In der Wabenwelt</b> fährt das Schiff jede Runde eine Wabe weit. Die Klappbrücke ist offen, wenn das Schiff auf der Wabe davor, darunter oder danach ist.</p></div>`);

  /* 7 Züge und Busse */
  c = page("Züge und Busse", "");
  zugRegeln(c);

  /* 8 Fahrzeuge */
  c = page("Fahrzeuge", "");
  fahrzeugTabelle(c, ["velo", "töff", "pizza", "auto", "neunplätzer", "kleinbus", "polizei", "ambulanz", "feuerwehr", "bus", "lastwagen", "gelenkbus", "zug"], true);
  downloadQR(c);

  /* 9–12 Welten */
  welt1(); welt2();
  numberPages(false);
}

/* ---------- 12 Waben-Unterlage zum Anzeichnen (1:1) ---------- */
export function wabenUnterlage() {
  setDoc("12 · Waben-Unterlage zum Anzeichnen");
  let c = page("Waben-Unterlage", "Legt Papier oder Karton darauf und zeichnet die Wabe durch. Alles in echter Grösse.", { mass: true });
  const s = svg(176, 186, "-88 -93 176 186");
  el("polygon", { points: pts(hexPts(0, 0)), fill: "#fff", stroke: INK, "stroke-width": 0.9 }, s);
  el("circle", { cx: 0, cy: 0, r: 1.6, fill: INK }, s);
  txt(s, 0, -4, "Mitte", { size: 3.2, fill: "#777" });
  /* Kreisel: Ring und Insel ganz fein */
  [RING_R - W("kreisel") / 2, RING_R, RING_R + W("kreisel") / 2].forEach((r, k) => el("circle", { cx: 0, cy: 0, r, fill: "none", stroke: "#bbb", "stroke-width": 0.35, "stroke-dasharray": k === 1 ? "1.5 2" : null }, s));
  /* Kantenmitten mit Strassenbreiten */
  const B = [["H", W("hauptstrasse")], ["D", W("dorfstrasse")], ["Q", W("quartierstrasse")], ["G", W("gasse")], ["K", W("kiesweg")]];
  E.EDGES.forEach(d => {
    const A = [UV[d][0] * 75, UV[d][1] * 75],
      n = [-UV[d][1], UV[d][0]];
    el("circle", { cx: A[0], cy: A[1], r: 1.3, fill: "#e33" }, s);
    B.forEach(([b, w], k) => {
      [-1, 1].forEach(sg => {
        const P0 = [A[0] + n[0] * (w / 2) * sg, A[1] + n[1] * (w / 2) * sg],
          L = 2.2 + k * 1.1;
        ln(s, P0[0], P0[1], P0[0] - UV[d][0] * L, P0[1] - UV[d][1] * L, { sw: 0.35 });
      });
    });
    txt(s, A[0] - UV[d][0] * 11, A[1] - UV[d][1] * 11 + 1.3, d, { size: 4, bold: 1, fill: "#e33" });
    /* Felder: alle 3 cm ein Punkt von der Kante zur Mitte */
    for (let k = 1; k < 3; k++) el("circle", { cx: A[0] - UV[d][0] * 30 * k, cy: A[1] - UV[d][1] * 30 * k, r: 0.6, fill: "#999" }, s);
  });
  /* Ecken: Einstich für spitze Ecken */
  hexPts(0, 0).forEach(([x, y]) => el("circle", { cx: x, cy: y, r: 1.2, fill: "none", stroke: INK, "stroke-width": 0.4 }, s));
  fig(c, s);
  add(c, `<div class="g2" style="font-size:8.6pt;gap:2mm">
    <div class="box" style="padding:2mm 3mm"><b>Rote Punkte</b> Kantenmitten: Hier beginnt jede Strasse. Die Striche daneben zeigen die halbe Breite: H Hauptstrasse 7 cm, D Dorfstrasse 6,5, Q Quartierstrasse 5, G Gasse 3,5, K Kiesweg 3.</div>
    <div class="box" style="padding:2mm 3mm"><b>Kurven</b> Spitze Ecke: Zirkel in die Ecke (Kreis), 4,3 cm ± halbe Breite. Sanfte Kurve: Zirkel 13 cm von der Kantenmitte, in der Mitte der Nachbarwabe ± halbe Breite. Grau: Kreisel (Insel 2,4 cm, Ring bis 6,4 cm).</div></div>`);
  numberPages(false);
}

/* ---------- 13 Waben-Sortiment (1:1, eine Wabe pro Seite) ---------- */
const SORT = [
  ["Hauptstrasse gerade", "Hauptstrasse W,O"],
  ["Dorfstrasse gerade", "Dorfstrasse W,O"],
  ["Dorfstrasse sanfte Kurve", "Dorfstrasse W,NO"],
  ["Quartierstrasse gerade", "Quartierstrasse W,O"],
  ["Quartierstrasse sanfte Kurve", "Quartierstrasse W,NO"],
  ["Quartierstrasse spitze Ecke", "Quartierstrasse W,NW"],
  ["Quartierstrasse Sackgasse", "Quartierstrasse W"],
  ["Einmündung a", "Quartierstrasse W,O,NO"],
  ["Einmündung b", "Quartierstrasse W,O,SO"],
  ["Hauptstrasse mit Einmündung", "Hauptstrasse W,O,SW:Quartierstrasse"],
  ["Y-Kreuzung", "Quartierstrasse O,NW,SW"],
  ["Kreuzung", "Quartierstrasse W,O,NO,SW"],
  ["Kreisel mit 4 Armen", "Kreisel W,O,NO,SW"],
  ["Kreisel mit 3 Armen", "Kreisel O,NW,SW"],
  ["Gasse gerade", "Gasse W,O"],
  ["Gleis", "Gleis NW,SO"],
  ["Bahnübergang", "Dorfstrasse W,O bahn=NW,SO"],
  ["Brücke über den Fluss", "Brücke W,O"]
];
export function wabenSortiment() {
  setDoc("13 · Waben-Sortiment");
  let c = page("Waben-Sortiment", "Eine Wabe pro Seite, in echter Grösse. Ausschneiden, auf Karton kleben, drehen wie ihr wollt.");
  add(c, `<p>Die Waben lassen sich drehen, aber nicht spiegeln. Darum gibt es die Einmündung zweimal (a und b). Landschaft (Wiese, Wald, Stadt, Fluss) zeichnet ihr auf leere Waben: Vorlage «Waben-Unterlage».</p>`);
  const t = add(c, `<table class="kompakt"><thead><tr><th>Wabe</th><th>Seite</th></tr></thead><tbody></tbody></table>`).querySelector("tbody");
  SORT.forEach(([n], i) => t.insertAdjacentHTML("beforeend", `<tr><td>${n}</td><td>${i + 2}</td></tr>`));
  add(c, `<h2>So viele braucht ihr</h2>`);
  [WELT1, WELT2].forEach(w => {
    const L = E.parseWorld(w);
    add(c, `<div class="box" style="padding:2mm 3mm"><h3>${esc(L.name)}</h3><div class="chips">${wabenListe(L).map(([k, n]) => `<span class="chip">${n} × ${esc(k)}</span>`).join("")}</div></div>`);
  });
  SORT.forEach(([n, spec]) => {
    c = page(n, "", { mass: true });
    const L = eine(spec);
    if (/^Brücke/.test(spec)) L.tiles["0,0"].unter = ["NW", "SO"];
    const s = svg(176, 186, "-88 -93 176 186");
    el("polygon", { points: pts(hexPts(0, 0)), fill: "#e3f1d6" }, s);
    zeichneWelt(s, L, { felder: true, mitte: true, orte: false, ring: true, strich: 0.4 });
    el("polygon", { points: pts(hexPts(0, 0)), fill: "none", stroke: INK, "stroke-width": 0.6, "stroke-dasharray": "3 2" }, s);
    fig(c, s);
    add(c, `<p class="small" style="text-align:center">Gestrichelt ausschneiden. Striche auf der Strasse: Felder (3 cm).</p>`);
  });
  numberPages(false);
}
