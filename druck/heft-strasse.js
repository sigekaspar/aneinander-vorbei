/* Spielheft «Eine Strasse» (Version 1), A4 hoch, doppelseitig, nichts ausschneiden. */
import { page, add, svg, fig, g, veh, road, arrow, hup, sign, txt, mapBox, lineal, P, VT, PC, fmt, esc, numberPages, setDoc } from "./lib.js";
import * as E from "../src/engine/strasse.js";
import { LEVELS } from "../src/levels/strasse.js";
import { material, downloadQR, runde } from "./gemeinsam.js";
import { zebra, person, rock, ship, openBridge } from "../src/draw/dyn.js";

const H = mm => Math.round(mm / 5 * 10) / 10;     // Häuschen
const F = mm => Math.round(mm / 30 * 10) / 10;    // Felder
const SEITE = s => s < 0 ? "oben" : s > 0 ? "unten" : "ganze Breite";

export function heftStrasse(K) {
  setDoc("1 · Spielheft Strasse");
  /* 1 Titel, Material, Zeichnungsanleitung */
  let c = page("Spielheft: Aneinander vorbei – Strasse", "", { plain: false });
  add(c, `<p class="lead">Jedes Fahrzeug hat ein Ziel und muss zu einer bestimmten Uhrzeit dort sein. Die Strasse ist schmal: Nicht alle Fahrzeuge passen aneinander vorbei. Ihr sprecht euch ab, wer fährt und wer wartet. <b>Ihr gewinnt nur zusammen.</b></p>`);
  material(c, "strasse");
  add(c, `<h2>Strasse zeichnen</h2>`);
  { const d = add(c, `<div class="g3"></div>`);
    [["Mittellinie", "Auf ein langes Papier eine gerade Linie ziehen. Wie lang, steht beim Level."], ["Ränder", "Die halbe Breite der Strasse oben und unten abmessen und verbinden."], ["Felder", "Am unteren Rand alle 3 cm einen Strich machen und nummerieren: 1, 2, 3 …"]]
      .forEach(([t, x], i) => add(d, `<div class="box" style="padding:2mm 3mm"><div class="step"><span class="n">${i + 1}</span><div><b>${t}</b>${x}</div></div></div>`)); }
  { const t = add(c, `<table class="kompakt"><thead><tr><th style="width:30mm">so breit (1:4)</th><th>Strasse</th><th>Breite</th><th>Tempo</th><th>Wer passt aneinander vorbei?</th></tr></thead><tbody></tbody></table>`).querySelector("tbody");
    const WHO = { hauptstrasse: "Bus und Bus. Busspur möglich", dorfstrasse: "Bus und Bus knapp. Busspur möglich", quartierstrasse: "Auto und Auto ja, Bus und Auto nein", "brücke": "Lastwagen und Velo ja, Auto und Auto nein", gasse: "nur eins, ausser Auto und Velo", kiesweg: "ein Auto, oder Velo und Töff" };
    ["hauptstrasse", "dorfstrasse", "quartierstrasse", "brücke", "gasse", "kiesweg"].forEach(k => { const st = E.STREETS[k], tr = document.createElement("tr");
      const s = svg(28, 12.5, "0 0 174 78"); road(s, 0, 174, 39, st.w, { dash: k !== "gasse" && k !== "kiesweg" && k !== "brücke" });
      if (k === "brücke") { P.el("rect", { x: 0, y: 4, width: 174, height: 10, fill: P.C.water, opacity: .5 }, s); P.el("rect", { x: 0, y: 64, width: 174, height: 10, fill: P.C.water, opacity: .5 }, s); }
      const td = document.createElement("td"); td.appendChild(s); tr.appendChild(td);
      tr.insertAdjacentHTML("beforeend", `<td><b>${st.n}</b></td><td>${st.w} mm = ${H(st.w)} Häuschen</td><td>${st.v / 10} Felder</td><td>${WHO[k]}</td>`); t.appendChild(tr); }); }
  { const d = add(c, `<div class="g3"></div>`);
    const a = svg(38, 13, "0 0 200 92"); P.el("path", { d: "M0 13 H80 L100 26 H200 V66 H100 L80 79 H0 Z", fill: P.ROAD }, a); P.el("path", { d: "M0 13 H80 L100 26 H200 M0 79 H80 L100 66 H200", fill: "none", stroke: P.INK, "stroke-width": 1.4 }, a); P.line(a, 4, 46, 196, 46, { sw: 1.1, dash: "8 7", stroke: "#9a9a9a" });
    const b = svg(38, 13, "0 0 200 92"); road(b, 0, 200, 56, 45, { bay: { x0: 70, x1: 140, side: -1 } }); veh(b, "auto", 105, 21, 180, PC[3]);
    const cc = svg(38, 13, "0 0 200 92"); P.el("rect", { x: 0, y: 0, width: 200, height: 92, fill: P.C.water, opacity: .35 }, cc); road(cc, 0, 200, 46, 40, { dash: false }); P.line(cc, 0, 24, 200, 24, { sw: 2.2 }); P.line(cc, 0, 68, 200, 68, { sw: 2.2 });
    [[a, "Breiter wird schmaler", "Der Rand geht über 2 Häuschen schräg."], [b, "Ausweichstelle", "6 Häuschen tief, an den Enden 4 Häuschen schräg."], [cc, "Brücke", "Gerade Ränder, darunter ein Bach."]]
      .forEach(([s, t, x]) => { const bx = add(d, `<div class="box" style="padding:2mm 3mm;gap:1mm"><h3>${t}</h3></div>`); fig(bx, s); add(bx, `<p class="small">${x}</p>`); }); }
  add(c, `<p class="small">Massstab 1:87 wie bei der Modelleisenbahn: 1 Häuschen = 5 mm, 1 Feld = 3 cm = 6 Häuschen. Ein Auto ist gut 10 Häuschen lang.</p>`);

  /* 2–5 Spielanleitung */
  { const ALL = R1.concat(R2, R3), first = ["Rechts fahren", "Abstand und Hup", "Überholen", "Ausweichstelle", "Rückwärts fahren", "Am Ziel stehen bleiben"], rest = ALL.filter(r => !first.includes(r[0]));
    c = page("Spielanleitung", "");
    runde(c, "strasse");
    regeln(c, first.map(n => ALL.find(r => r[0] === n)), true);
    c = page("Spielanleitung", "");
    regeln(c, rest.slice(0, 10), true);
    c = page("Spielanleitung", "");
    regeln(c, rest.slice(10), true);
    add(c, `<h2>Fahrzeuge</h2>`);
    fahrzeugTabelle(c, ["velo", "töff", "pizza", "auto", "taxi", "neunplätzer", "kleinbus", "polizei", "ambulanz", "feuerwehr", "bus", "lastwagen", "paket", "gelenkbus", "tram"], true);
    downloadQR(c); }

  numberPages(false);
}

/* Level-Anleitungen: eigenes Dokument, 4 Karten pro A4 quer */
export function levelKarten(K) {
  setDoc("1b · Level-Anleitungen Strasse");
  let c;
  LEVELS.forEach((t, i) => { if (i % 4 === 0) { const pg = page("", "", { cards: true, quer: true }); c = add(pg, `<div class="cards quer"></div>`); }
    { const L = E.parseLevel(t), m = K.strasse.find(e => e.name === L.name); if (!m) throw new Error("Kartenbild fehlt: " + L.name); levelKarte(c, L, i, m.svg); } });

}

export function fahrzeugTabelle(c, keys, compact) {
  const sc = compact ? 4 : 2, bw = compact ? 50 : 72;
  const t = add(c, `<table${compact ? ' class="kompakt"' : ""}><thead><tr><th style="width:${bw + 2}mm">Bild (1:${compact ? 4 : "2, Tram und Zug 1:4"})</th><th>Fahrzeug</th><th>Breite × Länge</th><th>Tempo</th><th>rückwärts</th><th>Besonderes</th></tr></thead><tbody></tbody></table>`).querySelector("tbody");
  const BES = { pizza: "hält bei jeder Lieferung", polizei: "Blaulicht, Busspur", ambulanz: "Blaulicht, Busspur", feuerwehr: "Blaulicht, Busspur", bus: "Haltestelle, Busspur", kleinbus: "Haltestelle, Busspur", "neunplätzer": "grosses Auto", gelenkbus: "Gelenk, Haltestelle, Busspur", tram: "Busspur, überholt nie", zug: "nach Fahrplan" };
  const ALIAS = { taxi: { base: "auto", n: "Taxi", col: "#ffd23f", bes: "Fahrgäste abholen und absetzen" }, paket: { base: "lastwagen", n: "Paketdienst", bes: "Pakete laden und abgeben" } };
  BES.taxi = ALIAS.taxi.bes; BES.paket = ALIAS.paket.bes;
  const FE = n => n + (n === 1 ? " Feld" : " Felder");
  keys.forEach((k, i) => { const al = ALIAS[k], v = al ? { ...VT[al.base], n: al.n } : VT[k] || { n: "Zug", W: 34, L: 290, max: 6 }, s1 = compact ? 4 : (v.L > 220 ? 4 : 2), tr = document.createElement("tr");
    const h = compact ? Math.max(3.4, v.W / s1 + 1.4) : Math.max(7, v.W / s1 + 3);
    const s = svg(bw, h, `${-v.L / 2 - 4} ${-h * s1 / 2} ${bw * s1} ${h * s1}`); const vg = veh(s, al ? al.base : k, 0, 0, 0, al && al.col ? al.col : k === "zug" ? "#e7e7e7" : PC[i % 4], k === "bus" ? { line: "13" } : {});
    if (k === "taxi") { P.el("rect", { x: -7, y: -5, width: 10, height: 10, rx: 1.5, fill: "#fff", stroke: P.INK, "stroke-width": .8 }, vg); txt(vg, -2, 2.2, "T", { size: 7, bold: 1 }); }
    if (k === "paket") { P.el("rect", { x: -26, y: -9, width: 20, height: 18, fill: "#d9a35b", stroke: P.INK, "stroke-width": 1 }, vg); P.line(vg, -16, -9, -16, 9, { sw: 1.4, stroke: "#8a5a1c" }); P.line(vg, -26, 0, -6, 0, { sw: 1.4, stroke: "#8a5a1c" }); }
    const td = document.createElement("td"); td.appendChild(s); tr.appendChild(td);
    const tempo = k === "tram" ? "0 oder 3" : k === "zug" ? "immer 6" : "bis " + FE(v.max), rv = k === "zug" ? "–" : k === "tram" ? "0 oder 3" : "bis " + FE(v.rv || 2);
    tr.insertAdjacentHTML("beforeend", `<td><b>${k === "zug" ? "Zug" : v.n}</b></td><td>${v.W} × ${v.L} mm</td><td>${tempo}</td><td>${rv}</td><td>${BES[k] || ""}</td>`); t.appendChild(tr); });
}

/* ---------- Regeln mit kleinen Bildern ---------- */
function scene(draw, compact) { const s = svg(82, 26.2, "0 0 300 96"); draw(s); return s; }
const R1 = [
  ["Rechts fahren", "Alle fahren rechts. Ist es für zwei zu schmal, wartet einer davor oder in einer Ausweichstelle.", s => { road(s, 0, 300, 48, 65); veh(s, "auto", 90, 48 + 16, 0, PC[0]); veh(s, "auto", 220, 48 - 16, 180, PC[1]); arrow(s, 125, 88, 170, 88); arrow(s, 185, 8, 140, 8); }],
  ["Überholen", "Überholt wird links. Nicht bei der Verkehrsinsel, im Tunnel, rückwärts und mit dem Tram. Kommt Gegenverkehr: Hup!", s => { road(s, 0, 300, 48, 65); veh(s, "velo", 150, 48 + 24, 0, PC[2]); veh(s, "auto", 170, 48 - 14, 0, PC[0]); P.el("path", { d: "M70 64 Q100 64 120 36 L230 36 Q250 36 270 62", fill: "none", stroke: P.INK, "stroke-width": 1, "stroke-dasharray": "4 3" }, s); }],
  ["Ausweichstelle", "Eine Bucht auf einer Seite. Wer auf dieser Seite fährt, wartet dort und lässt die anderen vorbei.", s => { road(s, 0, 300, 58, 45, { bay: { x0: 110, x1: 210, side: -1 } }); veh(s, "auto", 160, 22, 180, PC[3]); veh(s, "bus", 120, 66, 0, PC[1], { line: "13" }); }],
  ["Rückwärts fahren", "Rückwärts höchstens 2 Felder, Auto und Polizei 3, Velo 1. Rückwärts überholt niemand.", s => { road(s, 0, 300, 48, 45, { dash: false }); veh(s, "auto", 180, 58, 0, PC[0]); arrow(s, 140, 86, 70, 86); txt(s, 105, 80, "−3 Felder", { size: 11 }); }],
  ["Am Ziel stehen bleiben", "Das Fahrzeug bleibt stehen und ist weiter im Weg, bis es vom Papier gefahren ist.", s => { road(s, 0, 300, 48, 65); P.el("rect", { x: 135, y: 0, width: 70, height: 13, rx: 2, fill: "#fff", stroke: P.INK, "stroke-width": 1 }, s); txt(s, 170, 10, "Lädeli", { size: 9 }); veh(s, "auto", 170, 64, 0, PC[0]); txt(s, 170, 92, "angekommen ✓", { size: 11 }); }],
  ["Abstand und Hup", "Zwischen zwei Fahrzeugen braucht es 2 mm Abstand. Berühren sie sich: Hup!", s => { road(s, 0, 300, 48, 45, { dash: false }); veh(s, "auto", 120, 56, 0, PC[0]); veh(s, "auto", 172, 40, 180, PC[1]); hup(s, 148, 16); }],
];
const R2 = [
  ["Bushaltestelle", "An der gelben Tafel hält der Bus eine ganze Runde (Tempo 0). Die Front steht in der Haltestelle.", s => { road(s, 0, 300, 48, 65); P.el("rect", { x: 120, y: 72, width: 80, height: 9, fill: P.C.yel, opacity: .6 }, s); sign(s, "halt", 215, 90, .8); veh(s, "bus", 165, 64, 0, PC[1], { line: "13" }); }],
  ["Busspur", "Eine dritte Spur rechts, 6,5 Häuschen breit. Dort fahren nur Bus, Gelenkbus, Tram und Blaulicht.", s => { road(s, 0, 300, 40, 70, { bus: 1, mid: 25 }); veh(s, "bus", 150, 60, 0, PC[1], { line: "7" }); veh(s, "auto", 240, 26, 0, PC[0]); }],
  ["Blaulicht", "Bei Unfall oder Brand bleibt die Sperrung, bis Polizei, Ambulanz oder Feuerwehr eine Runde lang dort gestanden hat: bis 1 Feld davor oder dahinter. Macht Platz: Blaulicht darf auf die Busspur.", s => { road(s, 0, 300, 48, 65); sign(s, "unfall", 180, 30, 1); veh(s, "polizei", 120, 64, 0, "#fff"); }],
  ["Pizzakurier", "Ein Töff mit Pizzabox. Bei jeder Lieferung hält er eine Runde (Tempo 0).", s => { road(s, 0, 300, 48, 65); P.el("rect", { x: 125, y: 0, width: 70, height: 13, rx: 2, fill: "#fff", stroke: P.INK, "stroke-width": 1 }, s); txt(s, 160, 10, "Grosi", { size: 9 }); veh(s, "pizza", 160, 72, 0, PC[2]); txt(s, 160, 92, "1 Runde stehen", { size: 10 }); }],
  ["Verkehrsinsel", "Jedes Fahrzeug bleibt auf seiner Seite. Überholen geht nicht.", s => { road(s, 0, 300, 48, 65); P.el("path", { d: "M110 48 Q150 36 190 48 Q150 60 110 48 Z", fill: "#fff", stroke: P.INK, "stroke-width": 1.2 }, s); P.tree(s, 150, 48, .3); veh(s, "auto", 60, 66, 0, PC[0]); veh(s, "auto", 240, 30, 180, PC[1]); }],
  ["Einengung", "Ein Pflanztrog macht eine Seite 4 Häuschen schmaler. Wer dort fährt, weicht aus, oder der Gegenverkehr wartet.", s => { road(s, 0, 300, 48, 65); P.el("rect", { x: 130, y: 61, width: 50, height: 20, rx: 3, fill: "#c9a77a", stroke: P.INK, "stroke-width": 1.1 }, s); P.tree(s, 155, 71, .4); veh(s, "auto", 80, 64, 0, PC[0]); }],
  ["Unfall, Brand, Baustelle", "Ein Radiergummi sperrt eine Spur oder die ganze Strasse. Eine Baustelle bleibt eine bestimmte Zeit, Unfall und Brand bis zum Blaulicht.", s => { road(s, 0, 300, 48, 65); P.el("rect", { x: 130, y: 16, width: 70, height: 32, fill: "#fff", stroke: P.C.tail, "stroke-width": 2, "stroke-dasharray": "6 4" }, s); txt(s, 165, 37, "Baustelle", { size: 10 }); veh(s, "auto", 230, 32, 180, PC[1]); }],
  ["Tunnel und Sichtwand", "Ein aufgestelltes Buch ist die Sichtwand: Ihr seht die andere Seite erst, wenn euer Fahrzeug im Tunnel ist. Bei zwei Tunnels braucht es zwei Bücher.", s => { road(s, 0, 300, 48, 45, { dash: false }); P.el("rect", { x: 100, y: 14, width: 100, height: 68, fill: "#7a7a7a", opacity: .55, stroke: P.INK, "stroke-width": 1.2 }, s); P.el("rect", { x: 147, y: 0, width: 6, height: 96, fill: "#3a3a3a" }, s); veh(s, "auto", 60, 56, 0, PC[0]); veh(s, "velo", 250, 40, 180, PC[2]); }],
  ["Tram", "Fährt immer Tempo 0 oder 3, vorwärts und rückwärts, und überholt nie.", s => { road(s, 0, 300, 48, 65); veh(s, "tram", 150, 62, 0, PC[3]); }],
];
function regeln(c, list, compact) { const d = add(c, `<div class="g2"></div>`);
  list.forEach(([t, x, draw]) => { const b = add(d, `<div class="box"${compact ? ' style="padding:2mm 3mm;gap:1mm"' : ""}><h3>${t}</h3></div>`); fig(b, scene(draw, compact)); add(b, `<p${compact ? ' style="font-size:8.4pt"' : ""}>${x}</p>`); }); }

/* ---------- ein Level ---------- */
/* Eine Level-Karte (A6 quer, 4 pro A4 quer): Beispiel zum Nachbauen, keine genaue Anleitung */
const HS = mm => Math.round(mm / 5);
function levelKarte(c, L, i, svgText) {
  const k = add(c, `<div class="card"><div class="ch"><b>${i + 1}</b><span>${esc(L.name)}</span><i>${esc(L.stufe || "")}</i></div></div>`);
  add(k, `<p class="cs">${esc(L.story || "")}</p>`);
  const str = L.sections.map(s2 => `${HS(s2.x1 - s2.x0)} Häuschen ${s2.n}`).join(", dann ");
  add(k, `<p class="cb"><b>Strasse von links nach rechts:</b> ${str}.</p>`);
  mapBox(k, svgText);
  const bei = x => `bei Häuschen ${HS(x)}`, seite = sd => sd < 0 ? "oben" : sd > 0 ? "unten" : "";
  const obj = [];
  L.bays.forEach(o => obj.push([o.x0, `Ausweichstelle ${seite(o.side)} ${bei(o.x0)}`]));
  (L.buses || []).forEach(o => obj.push([o.x0, `Busspur ${seite(o.side)} von Häuschen ${HS(o.x0)} bis ${HS(o.x1)}`]));
  L.stops.forEach(o => obj.push([o.x0, `Bushaltestelle ${bei(o.x0)}`]));
  (L.islands || []).forEach(o => obj.push([o.x, `Verkehrsinsel ${bei(o.x)}`]));
  (L.narrows || []).forEach(o => obj.push([o.x, `Pflanztrog ${seite(o.side)} ${bei(o.x)}`]));
  (L.tunnels || []).forEach(o => obj.push([o.x0, `Tunnel von Häuschen ${HS(o.x0)} bis ${HS(o.x1)}`]));
  if (L.wall) obj.push([L.wall.x, `Sichtwand ${bei(L.wall.x)}`]);
  (L.deliveries || []).forEach(o => obj.push([o.x0, `Lieferung «${esc(o.name)}» ${bei(o.x0)}`]));
  (L.blocks || []).forEach(o => obj.push([o.x0, `${E.ARTN[o.art] || o.art} ${seite(o.side)} ${bei(o.x0)}, ab ${fmt(o.from)}${o.to == null ? ", bis das Blaulicht da ist" : " bis " + fmt(o.to)}`]));
  (L.dyn || []).forEach(o => obj.push([o.x || 0, o.art === "fuss" ? `Zebrastreifen ${bei(o.x)}, Fussgänger ab ${fmt(o.t0)}` : o.art === "fels" ? `Felsbrocken ${bei(o.x)}, ab ${fmt(o.t0)}` : `Klappbrücke, Schiff ab ${fmt(o.t0)}`]));
  obj.sort((a, b) => a[0] - b[0]);
  if (obj.length) add(k, `<div class="cb"><ul>${obj.map(o => `<li>${o[1].replace(/ +/g, " ")}</li>`).join("")}</ul></div>`);
  const rows = L.vehicles.map(v => `<tr><td><span class="dot" style="background:${PC[v.pi % PC.length]}"></span>${esc(v.person)}</td><td>${esc(v.label || v.t.n)}</td><td>${esc(E.routeText(v))}</td><td><b>${v.deadline != null ? "bis " + fmt(v.deadline) : ""}</b></td></tr>`).join("");
  add(k, `<table class="ct"><tbody>${rows}</tbody></table>`);
}
/* Hindernisse im Takt: jede Minute (Runde) ein Schritt */
const R3 = [
  ["Fussgänger", "Er geht über den Zebrastreifen, 1 Schritt pro Runde. So lange ist die Strasse gesperrt, mit Verkehrsinsel nur seine Hälfte. Drüben wartet er 5 Runden.", s => { road(s, 0, 300, 48, 65); zebra(s, 135, 18, 165, 78, false); person(s, 150, 34); veh(s, "auto", 100, 64, 0, PC[0]); }],
  ["Felsbrocken", "Er rollt an einer festen Stelle auf die Strasse: 1 Runde am Rand, dann je 1 Runde auf der oberen und der unteren Spur.", s => { road(s, 0, 300, 48, 65); rock(s, 150, 30, 0, 1); P.el("path", { d: "M150 2 v10", stroke: P.INK, "stroke-width": 1, "stroke-dasharray": "3 2" }, s); veh(s, "lastwagen", 262, 32, 180, PC[3]); }],
  ["Schiff und Klappbrücke", "Kommt das Schiff zur Brücke, klappt sie auf: 3 Runden kommt niemand hinüber. Wer schon auf der Brücke ist, darf noch fahren.", s => { P.el("rect", { x: 120, y: 0, width: 60, height: 96, fill: "#bfe2ff" }, s); road(s, 0, 300, 48, 45, { dash: false }); openBridge(s, 118, 24, 182, 72, true); ship(s, 150, 84, 90); veh(s, "auto", 70, 58, 0, PC[1]); }],
];
export function regelnTakt(c) { regeln(c, R3, true); }
export function regelBoxen(c, names, compact) { const all = [...R1, ...R2, ...R3]; regeln(c, names.map(n => all.find(r => r[0] === n)).filter(Boolean), compact); }
