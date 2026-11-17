/* Spielheft «Die Kachelwelt»: Kacheln zeichnen, Spielanleitung, Fahrzeuge, Stadt Seebach, Aufträge. A4 hoch. */
import { page, add, svg, fig, veh, road, hup, sign, txt, crop, mapBox, P, PC, fmt, esc, numberPages, setDoc } from "./lib.js";
import * as E from "../src/engine/welt.js";
import * as AU from "../src/engine/auftrag.js";
import { LEVELS } from "../src/levels/welt.js";
import { material, downloadQR, runde } from "./gemeinsam.js";
import { fahrzeugTabelle, regelBoxen } from "./heft-strasse.js";
import { kachelnZeichnen, vortrittRegeln, zugRegeln } from "./kacheln.js";

const T = 150;
const STADT_I = LEVELS.length - 1; // «Seebach 20»: die ganze Stadt, Koordinaten wie in tools/stadt.py
const tile = (K, w, x, y, wmm = 40) => crop(KW(w === "S" ? STADT_I : w), `${x * T - 3} ${y * T - 3} ${T + 6} ${T + 6}`, wmm);
const PT = p => Array.isArray(p) ? p.join(",") : (p && p.x != null ? p.x + "," + p.y : String(p));
const SIDE = { N: "oben", S: "unten", E: "rechts", W: "links" };

let KW = () => "";
export function heftWelt(K, PROFI) {
  setDoc("2 · Spielheft Kachelwelt");
  KW = i => { const n = E.parseWorld(LEVELS[i]).name, m = K.welt.find(e => e.name === n); if (!m) throw new Error("Kartenbild fehlt: " + n); return m.svg; };
  /* 1 Titel */
  let c = page("Spielheft: Aneinander vorbei – Kachelwelt", "");
  add(c, `<p class="lead">Jede Person hat einen Plan: wohin, warum und bis wann. Die Wege kreuzen sich, die Strassen sind eng, Busse halten, und Züge fahren nach Fahrplan. Niemand gewinnt allein. <b>Ihr sprecht euch ab, damit alle rechtzeitig ankommen.</b></p>`);
  { const s = crop(KW(STADT_I), `${2 * T - 3} ${2 * T - 3} ${5 * T + 6} ${3 * T + 6}`, 160); fig(c, s); }
  material(c, "welt");

  /* 3 Kacheln */
  c = page("Kacheln zeichnen", "");
  kachelnZeichnen(c);
  add(c, `<p class="small" style="margin:0">Wie man an Kreuzungen und Engstellen fährt, steht in der Spielanleitung unter «Wer darf zuerst?».</p>`);

  /* 2 Runde */
  c = page("Spielanleitung", "");
  runde(c, "welt");
  regelBoxen(c, ["Rechts fahren", "Abstand und Hup", "Überholen", "Rückwärts fahren", "Am Ziel stehen bleiben", "Verkehrsinsel"], true);

  /* 4 Vortritt und Engstellen */
  c = page("Spielanleitung", "");
  vortrittRegeln(c);

  /* 5 Regeln */
  c = page("Spielanleitung", "");
  regelBoxen(c, ["Blaulicht", "Pizzakurier", "Unfall, Brand, Baustelle", "Tunnel und Sichtwand", "Fussgänger", "Felsbrocken", "Schiff und Klappbrücke", "Tram"], true);
  add(c, `<div class="box y"><p><b>In der Kachelwelt</b> fährt das Schiff jede Runde eine Kachel weit. Die Klappbrücke ist offen, wenn das Schiff auf der Kachel davor, darunter oder danach ist.</p></div>`);

  /* 6 Züge, Busse, Kurven */
  c = page("Spielanleitung", "");
  zugRegeln(c);

  /* 7 Fahrzeuge und Aufträge */
  c = page("Fahrzeuge", "");
  fahrzeugTabelle(c, ["velo", "töff", "pizza", "auto", "taxi", "neunplätzer", "kleinbus", "polizei", "ambulanz", "feuerwehr", "bus", "lastwagen", "paket", "gelenkbus", "tram", "zug"], true);
  auftraege(K, c);
  downloadQR(c);

  /* Die Stadt Seebach, A4 quer */
  stadtSeite(K);

  numberPages(false);
}

/* Statt Level-Beschreibungen: die ganze Stadt Seebach auf einer Seite. Die 20 Levels spielt ihr im Spiel, jedes zeigt einen grösseren Ausschnitt. */
function stadtSeite(K) {
  const W = E.parseWorld(LEVELS[STADT_I]);
  const c = page("Die Stadt Seebach", "", { quer: true }); c.parentElement.classList.add("eng");
  const s = mapBox(c, KW(STADT_I)); s.style.maxHeight = "170mm";
  const vb = s.getAttribute("viewBox").split(/\s+/).map(Number), g = P.el("g", {}, s);
  for (let x = 0; x <= W.cols; x++) P.el("line", { x1: x * T, y1: 0, x2: x * T, y2: W.rows * T, stroke: "#555", "stroke-width": 1.2, "stroke-dasharray": "6 5" }, g);
  for (let y = 0; y <= W.rows; y++) P.el("line", { x1: 0, y1: y * T, x2: W.cols * T, y2: y * T, stroke: "#555", "stroke-width": 1.2, "stroke-dasharray": "6 5" }, g);
  add(c, `<p class="small" style="margin:0">Jedes Quadrat ist eine Kachel (15 × 15 cm). Zeichnet die Kacheln, die ihr braucht, oder nehmt sie aus dem <b>Kachel-Sortiment</b> (Druckvorlage 5). Legt einen Ausschnitt der Stadt aus und erfindet selbst, wer wohin will.</p>`);
}

function auftraege(K, c) {
  const W = E.parseWorld(AU.AUFTRAG_TEXT);
  add(c, `<h2>Spielmodus Aufträge</h2>`);
  add(c, `<p>Ihr seid die Zentrale. Drei Fahrzeuge warten auf Aufträge: der <b>Pizza-Töff</b> bei der Pizzeria, das <b>Taxi</b> am Bahnhof und der <b>Lastwagen</b> bei der Post. Nach und nach kommen Aufträge herein. Wer schafft am meisten rechtzeitig?</p>`);
  add(c, `<div class="g3">
    <div class="box"><div class="step"><span class="n">1</span><div><b>Auftrag nehmen</b>Ist ein Fahrzeug frei, legt ihr eine passende Auftragskarte daneben: Pizza nur für den Töff, Fahrgäste nur fürs Taxi, Pakete nur für den Lastwagen.</div></div></div>
    <div class="box"><div class="step"><span class="n">2</span><div><b>Abholen, bringen</b>Zuerst zum Abholort, dort eine Runde mit Tempo 0 stehen (einladen). Dann zum Ziel, wieder eine Runde stehen. Ein stehendes Fahrzeug darf dafür wenden.</div></div></div>
    <div class="box"><div class="step"><span class="n">3</span><div><b>Sterne</b>Wer vor der Zeit auf der Karte ankommt, bekommt einen Stern. Zu spät: Auftrag trotzdem fertig machen, aber ohne Stern.</div></div></div></div>`);
  add(c, `<p class="small">Mit mehreren Kindern: jedes Kind ein Fahrzeug, die Zentrale verteilt die Aufträge.</p>`);
}

