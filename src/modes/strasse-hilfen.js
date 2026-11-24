/* Aus strasse.js herausgelöst: reine Hilfen ohne Spielzustand (automatisch verschoben). */
import * as E from "../engine/strasse.js";
import { el, txt, pen, line, shape, outline, hatch, vehicleTop, ghost, tree, place, kindOf, speedSign, INK, ROAD, C } from "../draw/pen.js";
import { $, h, esc, fmt, shell, say as uiSay, levelSelect, miniVehicle, playerCard, honk, ding, brum, sound, pcol } from "../ui.js";
const FELD = E.FELD,
  BAYD = 30;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const STREET_INFO = {
  hauptstrasse: "Die Hauptstrasse führt durchs Dorf, bis 60 km/h. Zwei Busse kreuzen sich.",
  dorfstrasse: "Die Dorfstrasse läuft zwischen Häusern, bis 50 km/h. Bus und Auto kreuzen sich, zwei Busse nicht.",
  quartierstrasse: "Die Quartierstrasse hat keine Mittellinie. Zwei Autos kommen aneinander vorbei, Bus und Auto nicht.",
  gasse: "Die Gasse ist alt und eng. Nur ein Fahrzeug hat Platz, Velo und Auto passen gerade noch nebeneinander.",
  kiesweg: "Der Kiesweg ist schmal, bis 20 km/h. Velo und Töff kreuzen sich gerade noch.",
  brücke: "Die alte Steinbrücke ist 40 mm breit. Lastwagen und Velo kommen aneinander vorbei, Lastwagen und Auto nicht."
};
const BAU_HTML =
  '<details class="box bau" id="bau">\n      <summary class="hand">Baukasten: Level bauen</summary>\n      <div id="bauLocked"><p class="hintline">Die eingebauten Levels bleiben, wie sie sind. Du kannst aber eine Kopie davon bearbeiten oder ein ganz neues Level anlegen.</p>\n        <div class="palette"><button type="button" id="copyLvl">Dieses Level als eigenes kopieren</button><button type="button" onclick="document.getElementById(\'newLvl\').click()">+ Neues Level</button></div></div>\n      <div id="bauBody">\n      <div class="bauhead"><button type="button" id="undoB">↶ Rückgängig</button><button type="button" id="redoB">↷ Wiederholen</button>\n        <span class="sp"></span><button type="button" id="newLvl">+ Neues Level</button><button type="button" id="copyLvl2">Kopie anlegen</button><button type="button" id="delLvl">Level löschen</button></div>\n      <p class="hintline">Alles, was du hier änderst, siehst du sofort oben auf der Karte. Eigene Levels bleiben in diesem Browser gespeichert.</p>\n      <ul id="bauerr" hidden></ul>\n      <h3>Geschichte</h3>\n      <div class="flevel" id="bLevel"></div>\n      <h3>Strassen <span class="meta">von links nach rechts</span></h3>\n      <p class="hintline">Tippe auf eine Strassenart, um sie hinten anzuhängen.</p>\n      <div class="palette" id="bStreetPal"></div>\n      <div class="rows" id="bStreets"></div>\n      <h3>Ausweichstellen und Haltestellen</h3>\n      <div class="palette"><button type="button" id="addBay">+ Ausweichstelle</button><button type="button" id="addStop">+ Haltestelle</button></div>\n      <div class="rows" id="bExtras"></div>\n      <h3>Hindernisse</h3>\n      <div class="palette"><button type="button" id="addIsl">+ Verkehrsinsel</button><button type="button" id="addNar">+ Einengung</button><button type="button" id="addBlk">+ Unfall/Baustelle</button><button type="button" id="addBlau">+ Unfall bis Polizei</button><button type="button" id="addBus">+ Busspur</button><button type="button" id="addLief">+ Pizza-Lieferung</button><button type="button" id="addTun">+ Tunnel</button><button type="button" id="addWall">+ Sichtwand</button></div>\n      <div class="rows" id="bObst"></div>\n      <h3>Personen und Fahrzeuge</h3>\n      <p class="hintline">Tippe auf ein Fahrzeug, um eine Person damit hinzuzufügen.</p>\n      <div class="palette" id="bVehPal"></div>\n      <div class="vlist" id="bVehs"></div>\n      <details style="margin-top:14px;padding:0;background:none">\n        <summary style="font-size:18px">Als Text bearbeiten oder weitergeben</summary>\n        <textarea id="lvtext" spellcheck="false" aria-label="Level als Text"></textarea>\n        <ul id="ederr" hidden></ul>\n        <div class="edrow"><button id="edtry">Text übernehmen</button><button id="edcopy">Text kopieren</button><span id="edstate" role="status"></span></div>\n      </details>\n      </div>\n    </details>';
export const pvar = i => ["--p1", "--p2", "--p3", "--p4"][i % 4];
export const bauMini = (key, pi, maxW) => miniVehicle(key, E.VT[key].L, E.VT[key].W, pcol(pi));
export const PLACES = ["Zuhause", "Grosi", "Bahnhof", "Lädeli", "Schulhaus", "Sportplatz", "Baustelle", "Kiesgrube", "Spital", "Post"];
export const VEH_INFO = {
  velo: "Das schmalste Fahrzeug. Langsam, leise und passt fast überall durch.",
  töff: "Schmal und flink, bis 50 km/h.",
  pizza: "Hält bei jeder Lieferung eine Runde.",
  auto: "Das häufigste Fahrzeug. Neben ihm hat noch ein Velo Platz.",
  neunplätzer: "Grosses Auto für neun Personen.",
  kleinbus: "Kleiner Bus, so gross wie eine Ambulanz. Kann eine Linie fahren.",
  polizei: "Blaulicht: räumt Unfälle.",
  ambulanz: "Blaulicht.",
  feuerwehr: "Blaulicht: löscht Brände.",
  bus: "Füllt eine ganze Spur. Hält an seinen Haltestellen.",
  lastwagen: "So breit wie ein Bus, aber ohne Fahrplan.",
  gelenkbus: "Lang und mit Gelenk in der Mitte.",
  tram: "Sehr lang und auf Schienen, fährt 30 km/h oder steht, auch rückwärts."
};
export const CK_PL = [],
  CK_TR = [];
export const ckPlace = (g, kind, x, y, up) => {
  const g2 = el("g", { class: "p3d" }, g);
  CK_PL.push({ g: g2, kind, x, y, up });
  place(g2, kind, x, y, up);
}; /* p3d: im Cockpit steht das Haus in 3D, das flache Bild fällt weg */
export const ckTree = (g, x, y, s = 1, kind = 0) => {
  const n0 = g.childNodes.length;
  tree(g, x, y, s, kind);
  CK_TR.push({ g, x, y, kind, s, els: [...g.childNodes].slice(n0) });
};
export const ORDER = {};
export const zoneOf = (cuts, x) => cuts.filter(c => c.m < x).length;
export const WARN = 5;
export function showErrors(errs) {
  [$("ederr"), $("bauerr")].forEach(e => {
    e.innerHTML = "";
    errs.forEach(t => {
      const li = document.createElement("li");
      li.textContent = t;
      e.appendChild(li);
    });
    e.hidden = !errs.length;
  });
}
/* Zeitauswahl, 24 Stunden: ohne base der ganze Tag (Startzeit), mit base von der Startzeit an 6 Stunden weiter (auch über Mitternacht) */
export const timeOpts = (sel, withNone, base) => {
  let o = withNone ? `<option value="">keine</option>` : "";
  const a = base == null ? 0 : base,
    b = base == null ? 24 * 60 - 5 : base + 6 * 60;
  if (sel != null && sel !== "" && (sel < a || sel > b)) o += `<option value="${sel}" selected>${E.fmtTime(sel)}</option>`;
  for (let t = a; t <= b; t++)
    if (t % 5 === 0 || t === sel) o += `<option value="${t}"${t === sel ? " selected" : ""}>${E.fmtTime(t)}</option>`;
  return o;
};
export const placeOpts = sel => {
  const list = !sel || PLACES.includes(sel) ? PLACES : [sel, ...PLACES];
  return (
    `<option value=""${!sel ? " selected" : ""}>– kein Ort –</option>` +
    list.map(p => `<option${p === sel ? " selected" : ""}>${esc(p)}</option>`).join("")
  );
};
export function bind(id, ev, fn) {
  const e = $(id);
  if (e) e.addEventListener(ev, fn);
}
