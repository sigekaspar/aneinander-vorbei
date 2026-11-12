/* Spielheft «Eine Strasse» (Version 1), A4 hoch, doppelseitig, nichts ausschneiden. */
import { page, add, svg, fig, g, veh, road, arrow, hup, sign, txt, mapBox, lineal, P, VT, PC, fmt, esc, numberPages, setDoc } from "./lib.js";
import * as E from "../src/engine/strasse.js";
import { LEVELS } from "../src/levels/strasse.js";
import { material, wer, runde, tempoScheiben, digitalBox, bauenAnalog, zeichnungen } from "./gemeinsam.js";
import { zebra, person, rock, ship, openBridge } from "../src/draw/dyn.js";

const H = mm => Math.round(mm / 5 * 10) / 10;     // Häuschen
const F = mm => Math.round(mm / 30 * 10) / 10;    // Felder
const SEITE = s => s < 0 ? "oben" : s > 0 ? "unten" : "ganze Breite";

export function heftStrasse(K, PROFI) {
  setDoc("Spielheft Eine Strasse");
  /* 1 Titel */
  let c = page("Aneinander vorbei", "Eine Strasse · Spielheft zum Ausdrucken (doppelseitig, nichts ausschneiden)", { plain: false });
  add(c, `<p class="lead">Jede Person steuert ein Fahrzeug und hat einen Plan: wohin, warum und bis wann. Die Strasse ist schmal, nicht alle Fahrzeuge passen aneinander vorbei. Sprecht euch ab, wer fährt, wer wartet und wer ausweicht. <b>Niemand gewinnt allein: Ihr schafft es zusammen, oder gar nicht.</b></p>`);
  { const s = svg(182, 62, "0 0 600 205"); const r = road(s, 0, 600, 110, 65, { bay: { x0: 330, x1: 440, side: -1 } });
    veh(s, "bus", 120, 110 + 16, 0, PC[1], { line: "13" }); veh(s, "auto", 520, 110 - 16, 180, PC[0]); veh(s, "velo", 300, 110 + 26, 0, PC[2]); veh(s, "auto", 390, 110 - 40, 180, PC[3]);
    hup(s, 470, 60); P.place(s, "laden", 40, 10, false); P.place(s, "haus", 470, 150, true); P.tree(s, 230, 30, 1); P.tree(s, 270, 175, .9, 1); P.speedSign(s, 20, 155, 50); void r;
    fig(c, s); }
  material(c, "strasse"); wer(c);
  digitalBox(c, "Eine Strasse");

  /* 2 Runde */
  c = page("Eine Runde ist eine Minute", "So läuft jede Runde, vom ersten Level bis zum letzten.");
  runde(c, "strasse");

  /* 3 Spielfeld zeichnen */
  c = page("Spielfeld zeichnen", "Ihr zeichnet die Strasse selbst, auf ein grosses Papier oder mehrere zusammengeklebte Blätter.");
  add(c, `<div class="box y"><div class="row"><div class="fill"><p><b>Grössenverhältnis 1:87 (Modelleisenbahn H0). 1 Häuschen = 5 mm.</b> Ein Feld sind 6 Häuschen = 3 cm = 10 km/h. Ein Auto ist 52 mm lang, also gut 10 Häuschen.</p></div></div></div>`);
  { const d = add(c, `<div class="g3"></div>`);
    [["Mittellinie", "Auf ein langes Papier eine gerade Linie ziehen. Länge: siehe Level."], ["Ränder", "Mit dem Querstreifen (Bogen 3) die halbe Breite oben und unten abtragen, verbinden."], ["Felder", "Am unteren Rand alle 3 cm einen Feldstrich machen und die Felder nummerieren: 1, 2, 3 …"]]
      .forEach(([t, x], i) => add(d, `<div class="box"><div class="step"><span class="n">${i + 1}</span><div><b>${t}</b>${x}</div></div></div>`)); }
  add(c, `<h3>Strassen</h3>`);
  { const t = add(c, `<table><thead><tr><th style="width:44mm">so breit (1:4)</th><th>Strasse</th><th>Breite</th><th>km/h</th><th>Wer passt aneinander vorbei?</th></tr></thead><tbody></tbody></table>`).querySelector("tbody");
    const WHO = { hauptstrasse: "Bus und Bus. Busspur möglich", dorfstrasse: "Bus und Bus knapp. Busspur möglich", quartierstrasse: "Auto und Auto ja, Bus und Auto nein", "brücke": "Lastwagen und Velo ja, Auto und Auto nein", gasse: "nur eins, ausser Auto und Velo", kiesweg: "ein Auto, oder Velo und Töff" };
    ["hauptstrasse", "dorfstrasse", "quartierstrasse", "brücke", "gasse", "kiesweg"].forEach(k => { const st = E.STREETS[k], tr = document.createElement("tr");
      const s = svg(40, 18, "0 0 174 78"); road(s, 0, 174, 39, st.w, { dash: k !== "gasse" && k !== "kiesweg" && k !== "brücke" });
      if (k === "brücke") { P.el("rect", { x: 0, y: 4, width: 174, height: 10, fill: P.C.water, opacity: .5 }, s); P.el("rect", { x: 0, y: 64, width: 174, height: 10, fill: P.C.water, opacity: .5 }, s); }
      const td = document.createElement("td"); td.appendChild(s); tr.appendChild(td);
      tr.insertAdjacentHTML("beforeend", `<td><b>${st.n}</b></td><td>${st.w} mm = ${H(st.w)} H</td><td>${st.v}</td><td>${WHO[k]}</td>`); t.appendChild(tr); }); }
  add(c, `<p class="small" style="font-size:7.8pt">Es gilt immer das kleinere Tempo: das des Fahrzeugs oder das der langsamsten Strasse, auf die die Front in dieser Runde kommt. Vor einer Gasse also schon bremsen.</p>`);
  { const d = add(c, `<div class="g3"></div>`);
    const a = svg(38, 17.5, "0 0 200 92"); P.el("path", { d: "M0 13 H80 L100 26 H200 V66 H100 L80 79 H0 Z", fill: P.ROAD }, a); P.el("path", { d: "M0 13 H80 L100 26 H200 M0 79 H80 L100 66 H200", fill: "none", stroke: P.INK, "stroke-width": 1.4 }, a); P.line(a, 4, 46, 196, 46, { sw: 1.1, dash: "8 7", stroke: "#9a9a9a" });
    const b = svg(38, 17.5, "0 0 200 92"); road(b, 0, 200, 56, 45, { bay: { x0: 70, x1: 140, side: -1 } }); veh(b, "auto", 105, 21, 180, PC[3]);
    const cc = svg(38, 17.5, "0 0 200 92"); P.el("rect", { x: 0, y: 0, width: 200, height: 92, fill: P.C.water, opacity: .35 }, cc); road(cc, 0, 200, 46, 40, { dash: false }); P.line(cc, 0, 24, 200, 24, { sw: 2.2 }); P.line(cc, 0, 68, 200, 68, { sw: 2.2 });
    [[a, "Breiter wird schmaler", "Der Rand geht über 2 Häuschen schräg. Die Mittellinie bleibt gerade."], [b, "Ausweichstelle", "Eine Bucht: 6 Häuschen tief, an beiden Enden 4 Häuschen schräg."], [cc, "Brücke", "Gerade Ränder, darunter fliesst ein Bach. Schmaler als die Strasse davor."]]
      .forEach(([s, t, x]) => { const bx = add(d, `<div class="box"><h3>${t}</h3></div>`); fig(bx, s); add(bx, `<p class="small">${x}</p>`); }); }

  /* 4 Fahrzeuge */
  c = page("Fahrzeuge", "Von oben gesehen, Front nach rechts. Zum Ausschneiden: Bogen 3 (flach) oder Bogen 4 (zum Falten).");
  fahrzeugTabelle(c, ["velo", "töff", "pizza", "auto", "neunplätzer", "kleinbus", "polizei", "ambulanz", "feuerwehr", "bus", "lastwagen", "gelenkbus", "tram"]);
  add(c, `<div class="box y"><p><b>Mindestabstand 2 mm.</b> Zwischen zwei Fahrzeugen braucht es mindestens 2 mm Platz, vorne, hinten und seitlich. Sonst berühren sie sich: Hup!</p></div>`);

  /* 5–6 Regeln */
  c = page("Regeln im Detail", "Lest nur, was im Level vorkommt. Im ersten Level reichen Rechts fahren und Abstand.");
  regeln(c, R1.concat(R2.filter(r => r[0] === "Tram")));
  c = page("Noch mehr Regeln", "Busse, Blaulicht, Pizza und alles, was die Strasse sperrt.");
  regeln(c, R2.filter(r => r[0] !== "Tram"), true);
  c = page("Hindernisse im Takt", "Fussgänger, Felsbrocken und Schiff kommen immer wieder, jede Runde einen Schritt weiter. Ein paar Runden vorher wird gewarnt.");
  regeln(c, R3, true);
  add(c, `<div class="box y"><p><b>Vorwarnung:</b> Die Spielleitung sagt 3 Runden vorher an, wann der Fussgänger losgeht, der Felsbrocken kommt oder die Brücke aufgeht. Figuren zum Ausschneiden: Bogen 3.</p></div>`);

  /* Levels: kompakte Karten, 4 pro A4-Blatt (A6, an den Linien ausschneiden) */
  LEVELS.forEach((t, i) => { if (i % 4 === 0) { const pg = page("", "", { cards: true }); c = add(pg, `<div class="cards"></div>`); }
    levelKarte(c, E.parseLevel(t), i, K.strasse[i].svg, PROFI && PROFI.strasse ? PROFI.strasse[E.parseLevel(t).name] : null); });

  /* Bauen */
  c = page("Eigenes Level bauen", "Erfindet eine eigene Strasse, mit eigenen Personen und eigenen Zeichnungen.");
  bauenAnalog(c, "strasse"); zeichnungen(c, "strasse");
  c = page("Gemeinsam bauen", "Eine ganze Gruppe baut zusammen an einer Strasse, oder mehrere Gruppen bauen je ein Stück.");
  gruppen(c);
  c = page("Level-Bogen", "Ausfüllen, dann zeichnen und spielen. Im Spiel: «✎ Bauen» oder im Baukasten «Als Text bearbeiten».");
  levelBogen(c);
  c = page("Tempo-Scheiben", "Nicht ausschneiden: eine Büroklammer an den Rand stecken und auf das Tempo drehen. Jede Person nimmt eine Scheibe.");
  tempoScheiben(c);
  numberPages();
}

export function fahrzeugTabelle(c, keys) {
  const t = add(c, `<table><thead><tr><th style="width:74mm">Bild (1:2, Tram und Zug 1:4)</th><th>Fahrzeug</th><th>B × L</th><th>km/h</th><th>rückwärts</th><th>Besonderes</th></tr></thead><tbody></tbody></table>`).querySelector("tbody");
  const BES = { pizza: "hält bei jeder Lieferung", polizei: "Blaulicht, Busspur", ambulanz: "Blaulicht, Busspur", feuerwehr: "Blaulicht, Busspur", bus: "Haltestelle, Busspur", kleinbus: "Haltestelle, Busspur", "neunplätzer": "grosses Auto, 9 Plätze", gelenkbus: "Gelenk, Haltestelle, Busspur", tram: "vor und zurück, Busspur, nur 0 oder 30", zug: "nach Fahrplan, immer 60" };
  const RV = { velo: "10", auto: "30", polizei: "30", tram: "0 oder 30", zug: "–" };
  keys.forEach((k, i) => { const v = VT[k] || { n: "Zug", W: 34, L: 290, max: 6 }, sc = v.L > 220 ? 4 : 2, tr = document.createElement("tr");
    const s = svg(72, Math.max(7, v.W / sc + 3), `${-v.L / 2 - 4} ${-v.W / 2 - 3} ${72 * sc} ${(Math.max(7, v.W / sc + 3)) * sc}`); veh(s, k, 0, 0, 0, k === "zug" ? "#e7e7e7" : PC[i % 4], k === "bus" ? { line: "13" } : {});
    const td = document.createElement("td"); td.appendChild(s); tr.appendChild(td);
    tr.insertAdjacentHTML("beforeend", `<td><b>${k === "zug" ? "Zug" : v.n}</b></td><td>${v.W} × ${v.L} mm</td><td>${k === "tram" ? "0 oder 30" : "0–" + v.max * 10}</td><td>${RV[k] || "20"}</td><td>${BES[k] || ""}</td>`); t.appendChild(tr); });
}

/* ---------- Regeln mit kleinen Bildern ---------- */
function scene(draw, compact) { const s = compact ? svg(62, 20, "0 0 300 96") : svg(78, 25, "0 0 300 96"); draw(s); return s; }
const R1 = [
  ["Rechts fahren", "Alle fahren am rechten Rand. Ist es für zwei zu schmal, wartet einer davor oder in einer Ausweichstelle.", s => { road(s, 0, 300, 48, 65); veh(s, "auto", 90, 48 + 16, 0, PC[0]); veh(s, "auto", 220, 48 - 16, 180, PC[1]); arrow(s, 125, 88, 170, 88); arrow(s, 185, 8, 140, 8); }],
  ["Überholen", "Am Anfang der Runde ansagen: «Ich überhole.» Das Fahrzeug fährt auf der linken Spur, bis es sagt: «Zurück nach rechts.» Gewechselt wird in dem Schritt, in dem es passt: am Anfang, in der Mitte oder am Ende der Runde. Schaut beim Zählen, wann vorne und hinten Platz ist. Nicht bei der Verkehrsinsel, im Tunnel, rückwärts und mit dem Tram. Kommt Gegenverkehr: Hup!", s => { road(s, 0, 300, 48, 65); veh(s, "velo", 150, 48 + 24, 0, PC[2]); veh(s, "auto", 170, 48 - 14, 0, PC[0]); P.el("path", { d: "M70 64 Q100 64 120 36 L230 36 Q250 36 270 62", fill: "none", stroke: P.INK, "stroke-width": 1, "stroke-dasharray": "4 3" }, s); }],
  ["Ausweichstelle", "Eine Bucht auf einer Seite. Wer auf dieser Seite fährt, kann dort warten und die anderen vorbeilassen.", s => { road(s, 0, 300, 58, 45, { bay: { x0: 110, x1: 210, side: -1 } }); veh(s, "auto", 160, 22, 180, PC[3]); veh(s, "bus", 120, 66, 0, PC[1], { line: "13" }); }],
  ["Rückwärts fahren", "Alle dürfen rückwärts: die meisten höchstens 2 Felder (20 km/h), Auto und Polizei 3 Felder, das Velo 1 Feld. Rückwärts wird nie überholt. Hinten gut schauen!", s => { road(s, 0, 300, 48, 45, { dash: false }); veh(s, "auto", 180, 58, 0, PC[0]); arrow(s, 140, 86, 70, 86); txt(s, 105, 80, "−30 km/h", { size: 11 }); }],
  ["Am Ziel stehen bleiben", "Wer ankommt, schreibt die Uhrzeit auf. Das Fahrzeug bleibt aber stehen und ist weiter im Weg. Es darf weiterfahren bis zum Strassenende. Erst wenn es ganz vom Papier gefahren ist, ist die Strasse frei.", s => { road(s, 0, 300, 48, 65); P.place(s, "laden", 120, -30, false); veh(s, "auto", 170, 64, 0, PC[0]); txt(s, 170, 92, "7:36 ✓", { size: 12 }); }],
  ["Abstand und Hup", "Zwischen zwei Fahrzeugen braucht es 2 mm. Berühren sich zwei, ruft ihr «Hup!». Dann geht die ganze Runde zurück an den Anfang und ihr plant neu.", s => { road(s, 0, 300, 48, 45, { dash: false }); veh(s, "auto", 120, 56, 0, PC[0]); veh(s, "auto", 172, 40, 180, PC[1]); hup(s, 148, 16); }],
];
const R2 = [
  ["Bushaltestelle", "Gelbe Tafel mit der Liniennummer. Der Bus hält dort eine ganze Runde mit 0 km/h, die Front in der Haltestelle. Erst dann fährt er weiter.", s => { road(s, 0, 300, 48, 65); P.el("rect", { x: 120, y: 72, width: 80, height: 9, fill: P.C.yel, opacity: .6 }, s); sign(s, "halt", 215, 90, .8); veh(s, "bus", 165, 64, 0, PC[1], { line: "13" }); }],
  ["Busspur", "Haupt- und Dorfstrasse können rechts eine dritte Spur haben (6,5 Häuschen). Dort fahren nur Bus, Gelenkbus, Tram und Blaulicht. Wer auf die Busspur will, sagt es am Anfang der Runde.", s => { road(s, 0, 300, 40, 70, { bus: 1, mid: 25 }); veh(s, "bus", 150, 60, 0, PC[1], { line: "7" }); veh(s, "auto", 240, 26, 0, PC[0]); }],
  ["Blaulicht", "Steht bei einem Unfall oder Brand «bis Polizei», «bis Ambulanz» oder «bis Feuerwehr», bleibt die Sperrung, bis dieses Fahrzeug eine Runde mit 0 km/h im Blaulicht-Bereich stand: ein Feld (6 Häuschen) vor bis ein Feld hinter der Sperrung, auf welcher Spur ist egal. Ein Stück des Fahrzeugs im Bereich reicht. Macht dem Blaulicht Platz: Es darf auch auf die Busspur.", s => { road(s, 0, 300, 48, 65); sign(s, "unfall", 180, 30, 1); veh(s, "polizei", 120, 64, 0, "#fff"); }],
  ["Pizzakurier", "Ein Töff mit Pizzabox. Er hält bei jeder Lieferung eine Runde mit 0 km/h, wie ein Bus an der Haltestelle. Am Schluss fährt er zu seinem Ziel.", s => { road(s, 0, 300, 48, 65); P.place(s, "grosi", 110, -36, false); veh(s, "pizza", 160, 72, 0, PC[2]); txt(s, 160, 92, "1 Runde stehen", { size: 10 }); }],
  ["Verkehrsinsel", "Eine Insel in der Mitte, die Strasse wird links und rechts etwas breiter. Jedes Fahrzeug bleibt auf seiner Seite, überholen geht nicht.", s => { road(s, 0, 300, 48, 65); P.el("path", { d: "M110 48 Q150 36 190 48 Q150 60 110 48 Z", fill: "#fff", stroke: P.INK, "stroke-width": 1.2 }, s); P.tree(s, 150, 48, .3); veh(s, "auto", 60, 66, 0, PC[0]); veh(s, "auto", 240, 30, 180, PC[1]); }],
  ["Einengung", "Ein Pflanztrog macht eine Seite 4 Häuschen schmaler. Wer auf dieser Seite fährt, muss ausweichen. Der Gegenverkehr wartet, oder umgekehrt.", s => { road(s, 0, 300, 48, 65); P.el("rect", { x: 130, y: 61, width: 50, height: 20, rx: 3, fill: "#c9a77a", stroke: P.INK, "stroke-width": 1.1 }, s); P.tree(s, 155, 71, .4); veh(s, "auto", 80, 64, 0, PC[0]); }],
  ["Unfall, Brand, Baustelle", "Eine Spur oder die ganze Strasse ist gesperrt: einen Radiergummi hinlegen. Eine Baustelle bleibt eine bestimmte Zeit. Unfall und Brand bleiben, bis Polizei, Ambulanz oder Feuerwehr da war.", s => { road(s, 0, 300, 48, 65); P.el("rect", { x: 130, y: 16, width: 70, height: 32, fill: "#fff", stroke: P.C.tail, "stroke-width": 2, "stroke-dasharray": "6 4" }, s); txt(s, 165, 37, "Baustelle", { size: 10 }); veh(s, "auto", 230, 32, 180, PC[1]); }],
  ["Tunnel und Sichtwand", "Im Tunnel sieht man nicht hinein. Ein aufgestelltes Buch ist die Sichtwand: Jede Seite sieht die andere erst, wenn ihr Fahrzeug im Tunnel ist. Bei zwei Tunnels braucht es zwei Bücher: Wer im Tal dazwischen fährt, sitzt in der Mitte und sieht keine Seite draussen. In der Kachelwelt verdecken auch Berg und Wald.", s => { road(s, 0, 300, 48, 45, { dash: false }); P.el("rect", { x: 100, y: 14, width: 100, height: 68, fill: "#7a7a7a", opacity: .55, stroke: P.INK, "stroke-width": 1.2 }, s); P.el("rect", { x: 147, y: 0, width: 6, height: 96, fill: "#3a3a3a" }, s); veh(s, "auto", 60, 56, 0, PC[0]); veh(s, "velo", 250, 40, 180, PC[2]); }],
  ["Tram", "Das Tram hat vorne und hinten einen Führerstand. Es fährt immer 0 oder 30 km/h, vorwärts wie rückwärts, und überholt nie.", s => { road(s, 0, 300, 48, 65); veh(s, "tram", 150, 62, 0, PC[3]); }],
];
function regeln(c, list, compact) { const d = add(c, `<div class="g2"></div>`);
  list.forEach(([t, x, draw]) => { const b = add(d, `<div class="box"${compact ? ' style="padding:2mm 3mm;gap:1mm"' : ""}><h3>${t}</h3></div>`); fig(b, scene(draw, compact)); add(b, `<p${compact ? ' style="font-size:8.4pt"' : ""}>${x}</p>`); }); }

/* ---------- ein Level ---------- */
/* Eine Level-Karte (A6): Name, Karte, wer will wohin bis wann, was zeichnen, Tipp */
function levelKarte(c, L, i, svgText, profi) {
  const k = add(c, `<div class="card"><div class="ch"><b>${i + 1}</b><span>${esc(L.name)}</span><i>${esc(L.stufe || "")}</i></div></div>`);
  add(k, `<p class="cs">${esc(L.story || "")}</p>`);
  mapBox(k, svgText, 50);
  const rows = L.vehicles.map(v => `<tr><td><span class="dot" style="background:${PC[v.pi % PC.length]}"></span>${esc(v.person)}</td><td>${esc(v.label || v.t.n)}</td><td>${esc(v.from)} → ${esc(v.to)}</td><td>F ${F(v.x)} ${v.dir > 0 ? "→" : "←"}</td><td><b>${v.deadline != null ? fmt(v.deadline) : "–"}</b></td></tr>`).join("");
  add(k, `<table class="ct"><thead><tr><th>Wer</th><th>Fahrzeug</th><th>will wohin</th><th>Start</th><th>bis</th></tr></thead><tbody>${rows}</tbody></table>`);
  const bau = [L.sections.map(s => `${s.n} ${H(s.x1 - s.x0)}`).join(" + ") + " H"];
  L.bays.forEach(o => bau.push(`Ausweichstelle ${SEITE(o.side)} H ${H(o.x0)}–${H(o.x1)}`));
  (L.buses || []).forEach(o => bau.push(`Busspur ${SEITE(o.side)} H ${H(o.x0)}–${H(o.x1)}`));
  L.stops.forEach(o => bau.push(`Halt ${esc(o.line)} H ${H(o.x0)}`));
  (L.islands || []).forEach(o => bau.push(`Insel H ${H(o.x)}`));
  (L.narrows || []).forEach(o => bau.push(`Einengung ${SEITE(o.side)} H ${H(o.x)}`));
  (L.tunnels || []).forEach(o => bau.push(`Tunnel H ${H(o.x0)}–${H(o.x1)}`));
  if (L.wall) bau.push(`Sichtwand H ${H(L.wall.x)}`);
  (L.deliveries || []).forEach(o => bau.push(`Lieferung «${esc(o.name)}» H ${H(o.x0)}`));
  (L.blocks || []).forEach(o => bau.push(`${E.ARTN[o.art] || o.art} ${SEITE(o.side)} H ${H(o.x0)}–${H(o.x1)} ab ${fmt(o.from)} ${o.to == null ? "bis " + (VT[o.need] ? VT[o.need].n : "Blaulicht") + " da" : "bis " + fmt(o.to)}`));
  (L.dyn || []).forEach(o => bau.push(o.art === "fuss" ? `Zebrastreifen H ${H(o.x)}, ab ${fmt(o.t0)}, ${o.n} Schritte, Pause ${o.p}` : o.art === "fels" ? `Felsbrocken H ${H(o.x)}, ab ${fmt(o.t0)}, alle ${o.every} Min.` : `Schiff ab ${fmt(o.t0)}, alle ${o.every} Min.`));
  add(k, `<p class="cb"><b>Zeichnen:</b> ${bau.join(" · ")}</p>`);
  add(k, `<p class="cp"><b>Tipp:</b> ${esc(L.hint || "Besprecht zuerst eure Pläne.")}${profi ? ` <b>Profi:</b> alle da um ${fmt(L.start + profi)}.` : ""}</p>`);
  add(k, `<p class="cf">Start ${fmt(L.start)} · H = Häuschen (5 mm), F = Feld (3 cm)</p>`);
}
function levelBlock(c, L, i, svgText, profi) {
  const b = c; add(b, `<p class="lead">${esc(L.story || "")}</p>`);
  mapBox(b, svgText, 95);
  const pers = L.vehicles.map(v => `<tr><td><span class="dot" style="background:${PC[v.pi % PC.length]}"></span><b>${esc(v.person)}</b> · ${esc(v.label || v.t.n || v.key)}</td><td>${esc(v.from)} → ${esc(v.to)}${v.stops && v.stops.length && v.key !== "pizza" ? `<br><span class="small">Halte: ${v.stops.map(s => `Linie ${esc(s.line)} bei H ${H(s.x0)}`).join(", ")}</span>` : ""}${v.key === "pizza" && L.deliveries.length ? `<br><span class="small">Lieferungen: ${L.deliveries.map(d => esc(d.name)).join(", ")}</span>` : ""}</td>
    <td>${v.deadline != null ? "bis " + fmt(v.deadline) : "–"}</td><td>Front auf Feld ${F(v.x)}, fährt nach ${v.dir > 0 ? "rechts" : "links"}</td><td class="small">${esc(v.intent || "")}</td></tr>`).join("");
  add(b, `<table><thead><tr><th>Wer</th><th>will wohin</th><th>bis</th><th>Start</th><th>Plan</th></tr></thead><tbody>${pers}</tbody></table>`);
  const bau = [];
  bau.push("<b>Strassen von links:</b> " + L.sections.map(s => `${s.n} ${H(s.x1 - s.x0)} H`).join(" · "));
  L.bays.forEach(o => bau.push(`Ausweichstelle ${SEITE(o.side)} von H ${H(o.x0)} bis ${H(o.x1)}`));
  (L.buses || []).forEach(o => bau.push(`Busspur ${SEITE(o.side)} von H ${H(o.x0)} bis ${H(o.x1)}`));
  L.stops.forEach(o => bau.push(`Haltestelle Linie ${esc(o.line)} bei H ${H(o.x0)}–${H(o.x1)}`));
  (L.islands || []).forEach(o => bau.push(`Verkehrsinsel bei H ${H(o.x)}`));
  (L.narrows || []).forEach(o => bau.push(`Einengung ${SEITE(o.side)} bei H ${H(o.x)}`));
  (L.tunnels || []).forEach(o => bau.push(`Tunnel von H ${H(o.x0)} bis ${H(o.x1)}`));
  if (L.wall) bau.push(`Sichtwand (Buch) bei H ${H(L.wall.x)}`);
  (L.deliveries || []).forEach(o => bau.push(`Lieferung «${esc(o.name)}» bei H ${H(o.x0)}`));
  (L.blocks || []).forEach(o => bau.push(`${E.ARTN[o.art] || o.art} ${SEITE(o.side)} H ${H(o.x0)}–${H(o.x1)}, ab ${fmt(o.from)} ${o.to == null ? "bis " + (VT[o.need] ? VT[o.need].n : "Blaulicht") + " da war" : "bis " + fmt(o.to)}`));
  add(b, `<p class="small"><b>Zeichnen:</b> ${bau.join(" · ")}. H = Häuschen von links.</p>`);
  add(b, `<p class="tip"><b>Tipp:</b> ${esc(L.hint || "Besprecht zuerst eure Pläne.")}${profi ? ` <b>Profi-Ziel:</b> alle sind nach ${profi} Runden da, um ${fmt(L.start + profi)}.` : ""}</p>`);
  const dl = Math.max(...L.vehicles.map(v => v.deadline || L.start + 10)), n = Math.min(16, Math.max(8, dl - L.start + 3));
  const head = L.vehicles.map(v => `<th><span class="dot" style="background:${PC[v.pi % PC.length]}"></span>${esc(v.person)}</th>`).join("");
  const rows = Array.from({ length: n }, (_, k) => `<tr style="height:6.4mm"><td><b>${fmt(L.start + k + 1)}</b></td>${L.vehicles.map(() => "<td></td>").join("")}<td></td></tr>`).join("");
  add(b, `<div class="box soft"><h3>Runden-Protokoll</h3><p class="small">Nach jeder Runde schreibt jede Person das Feld ihrer Front auf. Angekommen: Häkchen. So seht ihr später, wo es eng wurde.</p>
    <table class="proto"><thead><tr><th style="width:18mm">Uhrzeit</th>${head}<th>Hup? Notiz</th></tr></thead><tbody>${rows}</tbody></table></div>`);
}

/* ---------- Gruppen ---------- */
function gruppen(c) {
  add(c, `<div class="g2"><div class="box"><h3>Alle zusammen</h3><p>Die ganze Gruppe baut an einer Strasse. Eine Person zeichnet die Mittellinie, die anderen tragen Ränder, Ausweichstellen, Haltestellen und Häuser ein. Wer etwas zeichnen will, sagt es laut: «Ich mache hier eine Insel.»</p></div>
    <div class="box"><h3>In Teilen</h3><p>Die Strasse wird in 2, 3 oder 4 Stücke geteilt, von links nach rechts: Teil A, B, C, D. Jede Gruppe zeichnet ihr Stück auf ein eigenes Blatt. Am Schluss klebt ihr alles zusammen.</p></div></div>`);
  { const s = svg(182, 52, "0 0 840 240"); const cols = PC, w = 200;
    for (let k = 0; k < 4; k++) { const x0 = 10 + k * 207; P.el("rect", { x: x0, y: 30, width: w, height: 170, fill: "#fff", stroke: cols[k], "stroke-width": 3, "stroke-dasharray": "10 6" }, s); txt(s, x0 + 18, 56, "Teil " + "ABCD"[k], { size: 22, fill: cols[k] });
      road(s, x0, x0 + w, 120, [65, 65, 45, 45][k], k === 1 ? { bay: { x0: x0 + 60, x1: x0 + 140, side: -1 } } : {}); }
    veh(s, "bus", 120, 136, 0, PC[1], { line: "13" }); veh(s, "auto", 520, 109, 180, PC[0]); P.place(s, "schule", 640, 150, true); P.tree(s, 330, 190, 1);
    [217, 424, 631].forEach(x => { P.line(s, x, 10, x, 225, { sw: 1.4, dash: "3 4" }); txt(s, x, 236, "kleben", { size: 13 }); });
    fig(c, s); }
  add(c, `<div class="g3">
    <div class="box"><div class="step"><span class="n">1</span><div><b>Vorher abmachen</b>Wie lang ist jedes Stück? Wo liegt die Mittellinie (gleich hoch auf allen Blättern)? Welche Strasse kommt an jeder Klebestelle an?</div></div></div>
    <div class="box"><div class="step"><span class="n">2</span><div><b>Jede Gruppe baut</b>Ränder, Ausweichstellen, Hindernisse, Häuser und Zeichnungen nur im eigenen Teil. An der Klebestelle gleich breit wie die Nachbargruppe.</div></div></div>
    <div class="box"><div class="step"><span class="n">3</span><div><b>Zusammenkleben</b>Die Spielleitung setzt die Personen, Ziele und Zeiten. Probefahrt: Kommen alle durch? Dann spielt ihr die neue Strasse.</div></div></div></div>`);
  add(c, `<div class="box y"><h3>Im Spiel genau gleich</h3><p>Über «Spiel starten» auf der Startseite: Mehrspiel → <b>Strasse bauen</b>. Die anderen scannen den QR-Code. Bei «Aufteilung» wählt ihr «alle zusammen» oder 2, 3, 4 Teile. Jedes Gerät baut nur in seinem farbig umrandeten Teil, und alle sehen sofort, was die anderen bauen.</p></div>`);
}
function levelBogen(c) {
  const line = (t, n = 1) => `<div style="display:flex;gap:2mm;align-items:flex-end"><b style="white-space:nowrap">${t}</b><div style="flex:1;border-bottom:.3mm solid #888;height:${6 * n}mm"></div></div>`;
  add(c, `<div class="box" style="gap:3mm">${line("Name des Levels:")}${line("Geschichte:", 2)}${line("Startzeit:")}</div>`);
  add(c, `<div class="box"><h3>Strassen von links nach rechts</h3><table><thead><tr><th>Nr</th><th>Strasse</th><th>Länge (Häuschen)</th><th>Besonderes (Ausweichstelle, Haltestelle, Insel …)</th></tr></thead><tbody>${[1, 2, 3, 4].map(n => `<tr style="height:9mm"><td>${n}</td><td></td><td></td><td></td></tr>`).join("")}</tbody></table></div>`);
  add(c, `<div class="box"><h3>Personen und Fahrzeuge</h3><table><thead><tr><th>Name</th><th>Fahrzeug</th><th>von → nach</th><th>Start (Feld)</th><th>bis</th><th>Warum?</th></tr></thead><tbody>${[1, 2, 3, 4, 5].map(() => `<tr style="height:10mm"><td></td><td></td><td></td><td></td><td></td><td></td></tr>`).join("")}</tbody></table></div>`);
  add(c, `<div class="box fill"><h3>Skizze</h3></div>`);
}
/* Hindernisse im Takt: jede Minute (Runde) ein Schritt */
const R3 = [
  ["Fussgänger", "Auf dem Zebrastreifen geht ein Fussgänger über die Strasse: jede Runde 1 Schritt, 5 Schritte bis hinüber. Mit Verkehrsinsel in der Mitte ist nur die Strassenhälfte zu, auf der er gerade geht, ohne Insel die ganze Strasse. Drüben ist er 5 Runden weg, dann kommt er zurück. Wer schon auf dem Zebrastreifen steht, darf weiterfahren. Analog: Figur jede Runde einen Schritt weiterschieben.", s => { road(s, 0, 300, 48, 65); zebra(s, 135, 18, 165, 78, false); person(s, 150, 34); veh(s, "auto", 100, 64, 0, PC[0]); txt(s, 150, 94, "1 Schritt pro Runde", { size: 10 }); }],
  ["Felsbrocken", "Am Berg rollt immer wieder ein Felsbrocken auf die Strasse, an einer festen Stelle: 1 Runde vorher ist er am Rand zu sehen, dann sperrt er 1 Runde die obere, dann 1 Runde die untere Spur und ist weg. Wann er wieder kommt, steht im Level («alle 12 Minuten»).", s => { road(s, 0, 300, 48, 65); rock(s, 150, 30, 0, 1); P.el("path", { d: "M150 2 v10", stroke: P.INK, "stroke-width": 1, "stroke-dasharray": "3 2" }, s); veh(s, "lastwagen", 230, 32, 180, PC[3]); }],
  ["Schiff und Klappbrücke", "Ein Schiff fährt auf dem Fluss hin und her, jede Runde ein Stück. Kommt es zur Brücke, wird sie aufgeklappt: 1 Runde vorher, wenn es darunter durchfährt, und 1 Runde danach (3 Runden) kommt niemand über die Brücke. Wer schon auf der Brücke ist, darf noch hinüber. Dann ist das Schiff 5 Runden im Hafen und fährt zurück.", s => { P.el("rect", { x: 120, y: 0, width: 60, height: 96, fill: "#bfe2ff" }, s); road(s, 0, 300, 48, 45, { dash: false }); openBridge(s, 118, 24, 182, 72, true); ship(s, 150, 84, 90); veh(s, "auto", 70, 58, 0, PC[1]); }],
];
export function regelnTakt(c) { regeln(c, R3, true); }
export function regelBoxen(c, names, compact) { const all = [...R1, ...R2]; regeln(c, names.map(n => all.find(r => r[0] === n)).filter(Boolean), compact); }
