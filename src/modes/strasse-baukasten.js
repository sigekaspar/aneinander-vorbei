/* Aus strasse.js herausgelöst (baukasten). X = Zugang zum Spielzustand der Spielart. */
import { randomStreet } from "../zufall-strasse.js";
import { openCards } from "../levelcards.js";
import * as E from "../engine/strasse.js";
import { LEVELS as LEVELS0, CUSTOM_TEMPLATE } from "../levels/strasse.js";
import { HINUEBER } from "../levels/hinueber.js";
import { LERN_STRASSE } from "../levels/lernpfad.js";
import { el, txt, pen, line, shape, outline, hatch, vehicleTop, ghost, tree, place, kindOf, speedSign, INK, ROAD, C } from "../draw/pen.js";
import { $, h, esc, fmt, shell, say as uiSay, levelSelect, miniVehicle, playerCard, honk, ding, brum, sound, pcol } from "../ui.js";
import { createNet } from "../net.js";
import { createCockpit } from "../cockpit.js";
import { attachStrasseBau, drawPics } from "../strassebau.js";
import { meine } from "../meine.js";
import { sammlung, autor, ohneKennung } from "../sammlung.js";
import { zebra, person, rock, ship, openBridge, warnMark, DYN_NAME, speech } from "../draw/dyn.js";
import * as CHAT from "../chat.js";
import {
  pvar,
  bauMini,
  PLACES,
  VEH_INFO,
  CK_PL,
  CK_TR,
  ckPlace,
  ckTree,
  ORDER,
  zoneOf,
  WARN,
  showErrors,
  timeOpts,
  placeOpts,
  bind
} from "./strasse-hilfen.js";
const LEVELS = LERN_STRASSE.concat(LEVELS0, HINUEBER);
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
export function baukasten(X) {
  let tmr = null;
  let pendingRun = null;
  function commit(rebuild, now) {
    clearTimeout(tmr);
    const run = () => {
      pendingRun = null;
      const t = E.toText(X.M);
      if (!X.isCustom(X.lvl)) {
        X.customs.push(t);
        X.saveCustoms();
        X.lvl = X.NB + X.customs.length - 1;
        X.nav();
      }
      if (t !== X.lastText) {
        X.undoS.push(X.lastText);
        X.redoS = [];
        X.lastText = t;
      }
      X.setText(X.lvl, t);
      $("lvtext").value = t;
      const nb = document.querySelector(`#levels button[data-i="${X.lvl}"]`);
      if (nb) nb.innerHTML = `<span class="n">✎</span>${esc(X.M.name)}`;
      if (!X.load(X.lvl, true)) showErrors(E.parseLevel(t).errors);
      if (rebuild) buildBuilder();
      updUndo();
    };
    pendingRun = run;
    if (now || rebuild) run();
    else tmr = setTimeout(run, 350);
  }
  const lenOf = () => X.M.sections.reduce((a, s) => a + s.len, 0);
  /* über einen Ort: neuer Halt zwischen Start und Ziel, mit einem Ort, den das Fahrzeug noch nicht hat */
  function addVia(v) {
    v.via = v.via || [];
    const goal = v.dir > 0 ? lenOf() - 50 : 50,
      last = v.via.length ? v.via[v.via.length - 1].x : v.x,
      x = Math.round((last + goal) / 2 / 10) * 10;
    const used = [v.from, v.to, ...v.via.map(w => w.name)],
      name = PLACES.find(p => !used.includes(p)) || "Halt";
    v.via.push({ name, x });
  }
  X.addVia = addVia;
  function buildBuilder() {
    $("bauBody").hidden = !X.isCustom(X.lvl);
    $("bauLocked").hidden = X.isCustom(X.lvl);
    updUndo();
    if (!X.isCustom(X.lvl)) return;
    // Level
    $("bLevel").innerHTML = `<div class="frow"><label for="bName">Name</label><input id="bName" value="${esc(X.M.name)}"></div>
    <div class="frow"><label for="bStart">Startzeit</label><select id="bStart">${timeOpts(X.M.start)}</select></div>
    <div class="frow wide"><label for="bStory">Geschichte</label><textarea id="bStory" rows="3">${esc(X.M.story || "")}</textarea></div>
    <div class="frow wide"><label for="bOutro">Wenn alle Pläne klappen</label><textarea id="bOutro" rows="2">${esc(X.M.outro || "")}</textarea></div>
    ${X.HIN ? "" : `<div class="frow wide"><span class="lab">Spielart</span><span class="seg"><button type="button" id="bArtO" aria-pressed="${X.M.art !== "hinueber"}">Orte und Zeiten</button><button type="button" id="bArtH" aria-pressed="${X.M.art === "hinueber"}">Hinüber: zwei Gruppen, alle auf die andere Seite</button></span></div>`}`;
    bind("bArtO", "click", () => {
      X.M.art = null;
      commit(true);
    });
    bind("bArtH", "click", () => {
      X.M.art = "hinueber";
      X.M.vehicles.forEach(v => {
        v.from = "";
        v.to = "";
        v.deadline = null;
      });
      commit(true);
    });
    bind("bName", "input", e => {
      X.M.name = e.target.value;
      commit();
    });
    bind("bStart", "change", e => {
      /* Startzeit verschieben: Fristen und Sperrungen wandern mit */
      const d = +e.target.value - X.M.start,
        sh = t => (t == null || t === "" ? t : t + d);
      X.M.start = +e.target.value;
      (X.M.vehicles || []).forEach(v => (v.deadline = sh(v.deadline)));
      (X.M.blocks || []).forEach(b => ((b.from = sh(b.from)), (b.to = sh(b.to))));
      commit(false, true);
    });
    bind("bStory", "input", e => {
      X.M.story = e.target.value.replace(/\n/g, " ");
      commit();
    });
    bind("bOutro", "input", e => {
      X.M.outro = e.target.value.replace(/\n/g, " ");
      commit();
    });
    // Strassen
    const pal = $("bStreetPal");
    pal.innerHTML = "";
    Object.entries(E.STREETS).forEach(([k, t]) => {
      const b = h("button", { class: "tile", type: "button" });
      const s = `<svg viewBox="0 0 64 34" width="64" height="34" aria-hidden="true"><line x1="2" x2="62" y1="${17 - t.w / 5}" y2="${17 - t.w / 5}" stroke="currentColor" stroke-width="1.2"/><line x1="2" x2="62" y1="${17 + t.w / 5}" y2="${17 + t.w / 5}" stroke="currentColor" stroke-width="1.2"/>${t.c ? `<line x1="4" x2="60" y1="17" y2="17" stroke="currentColor" stroke-width=".8" stroke-dasharray="5 4"/>` : ""}</svg>`;
      b.innerHTML = `${s}<b>${t.n}</b><span>${t.w} mm · ${t.v} km/h</span>`;
      b.title = STREET_INFO[k];
      b.onclick = () => {
        X.M.sections.push({ key: k, len: k === "gasse" ? 210 : 270 });
        commit(true);
      };
      pal.appendChild(b);
    });
    const list = $("bStreets");
    list.innerHTML = "";
    X.M.sections.forEach((s, i) => {
      const r = h("div", { class: "row" });
      r.innerHTML = `<span class="idx">${i + 1}</span><select id="sT${i}" aria-label="Strassenart">${Object.entries(E.STREETS)
        .map(([k, t]) => `<option value="${k}"${k === s.key ? " selected" : ""}>${t.n}</option>`)
        .join("")}</select>
      <span class="step"><button type="button" id="sM${i}" aria-label="kürzer">−</button><b>${(s.len / 10).toLocaleString("de-CH")} cm</b><button type="button" id="sP${i}" aria-label="länger">+</button></span>
      <span class="ctl"><button type="button" id="sU${i}" aria-label="nach links schieben" ${i ? "" : "disabled"}>←</button><button type="button" id="sD${i}" aria-label="nach rechts schieben" ${i < X.M.sections.length - 1 ? "" : "disabled"}>→</button><button type="button" id="sX${i}" aria-label="entfernen" ${X.M.sections.length > 1 ? "" : "disabled"}>✕</button></span>`;
      list.appendChild(r);
      bind("sT" + i, "change", e => {
        s.key = e.target.value;
        commit(true);
      });
      bind("sM" + i, "click", () => {
        s.len = Math.max(90, s.len - 30);
        commit(true);
      });
      bind("sP" + i, "click", () => {
        s.len += 30;
        commit(true);
      });
      bind("sU" + i, "click", () => {
        X.M.sections.splice(i - 1, 0, X.M.sections.splice(i, 1)[0]);
        commit(true);
      });
      bind("sD" + i, "click", () => {
        X.M.sections.splice(i + 1, 0, X.M.sections.splice(i, 1)[0]);
        commit(true);
      });
      bind("sX" + i, "click", () => {
        X.M.sections.splice(i, 1);
        commit(true);
      });
    });
    // Ausweichstellen und Haltestellen
    const ex = $("bExtras");
    ex.innerHTML = "";
    const total = lenOf();
    X.M.bays.forEach((b, i) => {
      const c = Math.round((b.x0 + b.x1) / 2),
        r = h("div", { class: "row" });
      r.innerHTML = `<span class="tag">Ausweichstelle</span><label class="rng">bei <input type="range" id="bB${i}" min="60" max="${total - 60}" step="10" value="${c}"><b id="bBl${i}">${c / 10} cm</b></label>
      <span class="seg"><button type="button" id="bU${i}" aria-pressed="${b.side < 0}">oben</button><button type="button" id="bN${i}" aria-pressed="${b.side > 0}">unten</button></span><button type="button" id="bX${i}" aria-label="entfernen">✕</button>`;
      ex.appendChild(r);
      bind("bB" + i, "input", e => {
        const v = +e.target.value;
        b.x0 = v - 55;
        b.x1 = v + 55;
        $("bBl" + i).textContent = v / 10 + " cm";
        commit();
      });
      bind("bU" + i, "click", () => {
        b.side = -1;
        commit(true);
      });
      bind("bN" + i, "click", () => {
        b.side = 1;
        commit(true);
      });
      bind("bX" + i, "click", () => {
        X.M.bays.splice(i, 1);
        commit(true);
      });
    });
    X.M.stops.forEach((s, i) => {
      const c = Math.round((s.x0 + s.x1) / 2),
        r = h("div", { class: "row" });
      r.innerHTML = `<span class="tag yel">Haltestelle</span><label class="lin">Linie <input id="hL${i}" value="${esc(s.line)}" size="3"></label><label class="rng">bei <input type="range" id="hB${i}" min="40" max="${total - 40}" step="10" value="${c}"><b id="hBl${i}">${c / 10} cm</b></label><button type="button" id="hX${i}" aria-label="entfernen">✕</button>`;
      ex.appendChild(r);
      bind("hL" + i, "input", e => {
        s.line = e.target.value.trim() || "1";
        commit();
      });
      bind("hB" + i, "input", e => {
        const v = +e.target.value;
        s.x0 = v - 30;
        s.x1 = v + 30;
        $("hBl" + i).textContent = v / 10 + " cm";
        commit();
      });
      bind("hX" + i, "click", () => {
        X.M.stops.splice(i, 1);
        commit(true);
      });
    });
    // Hindernisse
    const ob = $("bObst");
    if (ob) {
      ob.innerHTML = "";
      const row = (tag, inner, ix) => {
        const r = h("div", { class: "row" });
        r.innerHTML = `<span class="tag">${tag}</span>${inner}`;
        ob.appendChild(r);
        return r;
      };
      (X.M.islands || []).forEach((o, i) => {
        row(
          "Verkehrsinsel",
          `<label class="rng">bei <input type="range" id="oI${i}" min="60" max="${total - 60}" step="10" value="${o.x}"><b id="oIl${i}">${o.x / 10} cm</b></label><button type="button" id="oIx${i}" aria-label="entfernen">✕</button>`
        );
        bind("oI" + i, "input", e => {
          o.x = +e.target.value;
          $("oIl" + i).textContent = o.x / 10 + " cm";
          commit();
        });
        bind("oIx" + i, "click", () => {
          X.M.islands.splice(i, 1);
          commit(true);
        });
      });
      (X.M.narrows || []).forEach((o, i) => {
        row(
          "Einengung",
          `<label class="rng">bei <input type="range" id="oN${i}" min="60" max="${total - 60}" step="10" value="${o.x}"><b id="oNl${i}">${o.x / 10} cm</b></label><span class="seg"><button type="button" id="oNo${i}" aria-pressed="${o.side < 0}">oben</button><button type="button" id="oNu${i}" aria-pressed="${o.side > 0}">unten</button></span><button type="button" id="oNx${i}" aria-label="entfernen">✕</button>`
        );
        bind("oN" + i, "input", e => {
          o.x = +e.target.value;
          $("oNl" + i).textContent = o.x / 10 + " cm";
          commit();
        });
        bind("oNo" + i, "click", () => {
          o.side = -1;
          commit(true);
        });
        bind("oNu" + i, "click", () => {
          o.side = 1;
          commit(true);
        });
        bind("oNx" + i, "click", () => {
          X.M.narrows.splice(i, 1);
          commit(true);
        });
      });
      (X.M.tunnels || []).forEach((o, i) => {
        const c = Math.round((o.x0 + o.x1) / 2);
        row(
          "Tunnel",
          `<label class="rng">bei <input type="range" id="oT${i}" min="120" max="${total - 120}" step="10" value="${c}"><b id="oTl${i}">${c / 10} cm</b></label><button type="button" id="oTx${i}" aria-label="entfernen">✕</button>`
        );
        bind("oT" + i, "input", e => {
          const v = +e.target.value;
          o.x0 = v - 120;
          o.x1 = v + 120;
          $("oTl" + i).textContent = v / 10 + " cm";
          commit();
        });
        bind("oTx" + i, "click", () => {
          X.M.tunnels.splice(i, 1);
          commit(true);
        });
      });
      (X.M.blocks || []).forEach((o, i) => {
        const c = Math.round((o.x0 + o.x1) / 2);
        row(
          E.ARTN[o.art] + (o.need ? " bis " + E.VT[o.need].n : ""),
          `<label class="rng">bei <input type="range" id="oB${i}" min="60" max="${total - 60}" step="10" value="${c}"><b id="oBl${i}">${c / 10} cm</b></label>
        <select id="oBa${i}" aria-label="von">${timeOpts(o.from, false, X.M.start)}</select><select id="oBb${i}" aria-label="bis">${timeOpts(o.to, false, X.M.start)}</select>
        <span class="seg"><button type="button" id="oBo${i}" aria-pressed="${o.side < 0}">oben</button><button type="button" id="oBu${i}" aria-pressed="${o.side > 0}">unten</button><button type="button" id="oBg${i}" aria-pressed="${o.side === 0}">ganz</button></span><button type="button" id="oBx${i}" aria-label="entfernen">✕</button>`
        );
        bind("oB" + i, "input", e => {
          const v = +e.target.value;
          o.x0 = v - 40;
          o.x1 = v + 40;
          $("oBl" + i).textContent = v / 10 + " cm";
          commit();
        });
        bind("oBa" + i, "change", e => {
          o.from = +e.target.value;
          if (o.to <= o.from) o.to = o.from + 1;
          commit(true);
        });
        bind("oBb" + i, "change", e => {
          o.to = Math.max(o.from + 1, +e.target.value);
          commit(true);
        });
        bind("oBo" + i, "click", () => {
          o.side = -1;
          commit(true);
        });
        bind("oBu" + i, "click", () => {
          o.side = 1;
          commit(true);
        });
        bind("oBg" + i, "click", () => {
          o.side = 0;
          commit(true);
        });
        bind("oBx" + i, "click", () => {
          X.M.blocks.splice(i, 1);
          commit(true);
        });
      });
      (X.M.buses || []).forEach((o, i) => {
        row(
          "Busspur",
          `<span>${o.x0 / 10} bis ${o.x1 / 10} cm, ${o.side > 0 ? "unten" : "oben"}</span><span class="seg"><button type="button" id="oSo${i}" aria-pressed="${o.side < 0}">oben</button><button type="button" id="oSu${i}" aria-pressed="${o.side > 0}">unten</button></span><button type="button" id="oSx${i}" aria-label="entfernen">✕</button>`
        );
        bind("oSo" + i, "click", () => {
          o.side = -1;
          commit(true);
        });
        bind("oSu" + i, "click", () => {
          o.side = 1;
          commit(true);
        });
        bind("oSx" + i, "click", () => {
          X.M.buses.splice(i, 1);
          commit(true);
        });
      });
      (X.M.deliveries || []).forEach((o, i) => {
        row(
          "Lieferung",
          `<label class="rng">bei <input type="range" id="oD${i}" min="60" max="${total - 60}" step="10" value="${Math.round((o.x0 + o.x1) / 2)}"><b id="oDl${i}">${Math.round((o.x0 + o.x1) / 2) / 10} cm</b></label><input id="oDn${i}" value="${esc(o.name)}" size="8" aria-label="Name"><button type="button" id="oDx${i}" aria-label="entfernen">✕</button>`
        );
        bind("oD" + i, "input", e => {
          const v = +e.target.value;
          o.x0 = v - 20;
          o.x1 = v + 20;
          $("oDl" + i).textContent = v / 10 + " cm";
          commit();
        });
        bind("oDn" + i, "change", e => {
          o.name = e.target.value.trim() || "Kunde";
          commit(true);
        });
        bind("oDx" + i, "click", () => {
          X.M.deliveries.splice(i, 1);
          commit(true);
        });
      });
      if (X.M.wall) {
        row(
          "Sichtwand",
          `<label class="rng">bei <input type="range" id="oW" min="60" max="${total - 60}" step="10" value="${X.M.wall.x}"><b id="oWl">${X.M.wall.x / 10} cm</b></label><button type="button" id="oWx" aria-label="entfernen">✕</button>`
        );
        bind("oW", "input", e => {
          X.M.wall.x = +e.target.value;
          $("oWl").textContent = X.M.wall.x / 10 + " cm";
          commit();
        });
        bind("oWx", "click", () => {
          X.M.wall = null;
          commit(true);
        });
      }
    }
    // Fahrzeuge
    const vp = $("bVehPal");
    vp.innerHTML = "";
    Object.entries(E.VT).forEach(([k, t]) => {
      const b = h("button", { class: "tile veh", type: "button" });
      b.title = VEH_INFO[k];
      b.appendChild(bauMini(k, X.M.vehicles.length, 110));
      const lb = h("b");
      lb.textContent = t.n;
      b.appendChild(lb);
      const sp = h("span");
      sp.textContent = `${t.W} × ${t.L} mm`;
      b.appendChild(sp);
      b.onclick = () => {
        const n = X.M.vehicles.length,
          dir = n % 2 ? -1 : 1,
          tl = lenOf();
        const nv = {
          key: k,
          line: /bus|tram/.test(k) ? (k === "tram" ? "2" : "13") : "",
          person: "Person " + String.fromCharCode(65 + n),
          from: dir > 0 ? "Zuhause" : "Schulhaus",
          to: dir > 0 ? "Lädeli" : "Bahnhof",
          dir,
          x: 0,
          deadline: X.M.start + 20,
          intent: ""
        };
        if (X.M.art === "hinueber") {
          nv.from = "";
          nv.to = "";
          nv.deadline = null;
        }
        X.M.vehicles.push(nv);
        for (let s = 0; s < tl; s += 10) {
          nv.x = dir > 0 ? t.L + 10 + s : tl - t.L - 10 - s;
          if (!E.parseLevel(E.toText(X.M)).errors.length) break;
        }
        commit(true);
      };
      vp.appendChild(b);
    });
    const vl = $("bVehs");
    vl.innerHTML = "";
    X.M.vehicles.forEach((v, i) => {
      const t = E.VT[v.key],
        r = h("div", { class: "vcard box" });
      r.style.setProperty("--pc", `var(${pvar(i)})`);
      r.innerHTML = `<div class="vtop"><span class="vmini" id="vm${i}"></span><select id="vT${i}" aria-label="Fahrzeugart">${Object.entries(
        E.VT
      )
        .map(([k, tt]) => `<option value="${k}"${k === v.key ? " selected" : ""}>${k === "kies" ? "Kiesfahrzeug" : tt.n}</option>`)
        .join("")}</select><button type="button" id="vX${i}" aria-label="Fahrzeug entfernen">✕</button></div>
      <div class="frow"><label for="vP${i}">Person</label><input id="vP${i}" value="${esc(v.person)}"></div>
      ${/bus|tram/.test(v.key) ? `<div class="frow"><label for="vL${i}">Linie</label><input id="vL${i}" value="${esc(v.line)}" size="4"></div>` : ""}
      <div class="frow"><label for="vF${i}">von</label><select id="vF${i}">${placeOpts(v.from)}</select></div>
      ${(v.via || []).map((w, k) => `<div class="frow"><label for="vV${i}_${k}">über</label><select id="vV${i}_${k}">${placeOpts(w.name)}</select><span class="rng"><input type="range" id="vVs${i}_${k}" min="0" max="${total}" step="10" value="${w.x}" aria-label="Stelle"><b id="vVl${i}_${k}">${w.x / 10} cm</b></span><button type="button" class="small" id="vVx${i}_${k}" aria-label="Halt entfernen">✕</button></div>`).join("")}
      <div class="frow"><label for="vZ${i}">nach</label><select id="vZ${i}">${placeOpts(v.to)}</select></div>
      ${/bus|tram/.test(v.key) && v.line ? "" : `<div class="frow"><span class="lab"></span><button type="button" class="small" id="vVp${i}">+ über einen Ort (unterwegs anhalten)</button></div>`}
      <div class="frow"><span class="lab">fährt</span><span class="seg"><button type="button" id="vR${i}" aria-pressed="${v.dir > 0}">nach rechts →</button><button type="button" id="vLi${i}" aria-pressed="${v.dir < 0}">← nach links</button></span></div>
      <div class="frow"><label for="vS${i}">Start bei</label><span class="rng"><input type="range" id="vS${i}" min="${v.dir > 0 ? t.L : 0}" max="${v.dir > 0 ? total : total - t.L}" step="10" value="${v.x}"><b id="vSl${i}">${v.x / 10} cm</b></span></div>
      <div class="frow"><label for="vD${i}">will ankommen bis</label><select id="vD${i}">${timeOpts(v.deadline, true, X.M.start)}</select></div>
      <div class="frow wide"><label for="vI${i}">Absicht</label><input id="vI${i}" value="${esc(v.intent || "")}" placeholder="Warum muss diese Person dorthin?"></div>`;
      vl.appendChild(r);
      $("vm" + i).appendChild(bauMini(v.key, i, 120));
      bind("vT" + i, "change", e => {
        v.key = e.target.value;
        const tl = lenOf(),
          L2 = E.VT[v.key].L;
        if (/bus|tram/.test(v.key) && !v.line) v.line = v.key === "tram" ? "2" : "13";
        if (!/bus|tram/.test(v.key)) v.line = "";
        v.x = v.dir > 0 ? Math.max(v.x, L2 + 10) : Math.min(v.x, tl - L2 - 10);
        commit(true);
      });
      bind("vX" + i, "click", () => {
        X.M.vehicles.splice(i, 1);
        commit(true);
      });
      bind("vP" + i, "input", e => {
        v.person = e.target.value || "Person";
        commit();
      });
      bind("vL" + i, "input", e => {
        v.line = e.target.value.trim();
        commit();
      });
      bind("vF" + i, "change", e => {
        v.from = e.target.value;
        commit(false, true);
      });
      bind("vZ" + i, "change", e => {
        v.to = e.target.value;
        commit(false, true);
      });
      (v.via || []).forEach((w, k) => {
        bind(`vV${i}_${k}`, "change", e => {
          w.name = e.target.value || "Halt";
          commit(false, true);
        });
        bind(`vVs${i}_${k}`, "input", e => {
          w.x = +e.target.value;
          $(`vVl${i}_${k}`).textContent = w.x / 10 + " cm";
          commit();
        });
        bind(`vVx${i}_${k}`, "click", () => {
          v.via.splice(k, 1);
          commit(true);
        });
      });
      bind("vVp" + i, "click", () => {
        addVia(v);
        commit(true);
      });
      bind("vR" + i, "click", () => {
        v.dir = 1;
        v.x = Math.max(t.L + 10, Math.min(v.x, lenOf()));
        commit(true);
      });
      bind("vLi" + i, "click", () => {
        v.dir = -1;
        v.x = Math.min(lenOf() - t.L - 10, v.x);
        commit(true);
      });
      bind("vS" + i, "input", e => {
        v.x = +e.target.value;
        $("vSl" + i).textContent = v.x / 10 + " cm";
        commit();
      });
      bind("vD" + i, "change", e => {
        v.deadline = e.target.value === "" ? null : +e.target.value;
        commit(false, true);
      });
      if (X.M.art === "hinueber") {
        /* Hinüber: keine Orte, Zeiten und Startpositionen, dafür die Reihenfolge in der Gruppe */
        ["vF", "vZ", "vS", "vD"].forEach(id => {
          const e = $(id + i);
          if (e) e.closest(".frow").remove();
        });
        const grp = X.M.vehicles.map((q, k) => [q, k]).filter(([q]) => q.dir === v.dir),
          pos = grp.findIndex(([, k]) => k === i);
        const row = h("div", { class: "frow" });
        row.innerHTML = `<span class="lab">Platz ${pos + 1} ${v.dir > 0 ? "links" : "rechts"}</span><span class="seg"><button type="button" id="vUp${i}"${pos === 0 ? " disabled" : ""}>▲ nach vorne</button><button type="button" id="vDn${i}"${pos === grp.length - 1 ? " disabled" : ""}>▼ nach hinten</button></span>`;
        r.appendChild(row);
        const swap = d => {
          const o = grp[pos + d];
          if (!o) return;
          const j = o[1];
          [X.M.vehicles[i], X.M.vehicles[j]] = [X.M.vehicles[j], X.M.vehicles[i]];
          commit(true);
        };
        bind("vUp" + i, "click", () => swap(-1));
        bind("vDn" + i, "click", () => swap(1));
      }
      bind("vI" + i, "input", e => {
        v.intent = e.target.value.replace(/\|/g, "/");
        commit();
      });
    });
  }
  const addO = (id, fn) => {
    if ($(id))
      $(id).onclick = () => {
        fn(Math.round(lenOf() / 2 / 10) * 10);
        commit(true);
      };
  };
  addO("addIsl", c => {
    (X.M.islands = X.M.islands || []).push({ x: c });
  });
  addO("addNar", c => {
    (X.M.narrows = X.M.narrows || []).push({ x: c, side: 1 });
  });
  addO("addTun", c => {
    (X.M.tunnels = X.M.tunnels || []).push({ x0: c - 120, x1: c + 120 });
  });
  addO("addBlk", c => {
    (X.M.blocks = X.M.blocks || []).push({ x0: c - 40, x1: c + 40, from: X.M.start + 1, to: X.M.start + 4, side: 1, art: "unfall" });
  });
  addO("addWall", c => {
    X.M.wall = { x: c };
  });
  addO("addBus", c => {
    (X.M.buses = X.M.buses || []).push({ x0: Math.max(40, c - 200), x1: c + 200, side: 1 });
  });
  addO("addLief", c => {
    (X.M.deliveries = X.M.deliveries || []).push({ x0: c - 20, x1: c + 20, name: "Kunde" });
    if (!X.M.vehicles.some(v => v.key === "pizza"))
      X.M.vehicles.push({
        key: "pizza",
        line: "",
        person: "Pizzakurier",
        from: "Pizzeria",
        to: "Kunde",
        dir: 1,
        x: Math.min(lenOf() - 60, 60 + 90 * X.M.vehicles.length),
        deadline: null,
        intent: "Bringt Pizzas."
      });
  });
  addO("addBlau", c => {
    (X.M.blocks = X.M.blocks || []).push({ x0: c - 40, x1: c + 40, from: X.M.start, to: null, side: 1, art: "unfall", need: "polizei" });
    if (!X.M.vehicles.some(v => v.key === "polizei"))
      X.M.vehicles.push({
        key: "polizei",
        line: "",
        person: "Polizei",
        from: "Wache",
        to: "Posten",
        dir: 1,
        x: Math.min(lenOf() - 60, 60 + 90 * X.M.vehicles.length),
        deadline: null,
        intent: "Nimmt den Unfall auf."
      });
  });
  $("addBay").onclick = () => {
    const c = Math.round(lenOf() / 2 / 10) * 10;
    X.M.bays.push({ x0: c - 55, x1: c + 55, side: 1 });
    commit(true);
  };
  $("addStop").onclick = () => {
    const c = Math.round(lenOf() / 3 / 10) * 10;
    X.M.stops.push({ line: (X.M.vehicles.find(v => v.line) || {}).line || "13", x0: c - 30, x1: c + 30 });
    commit(true);
  };
  $("edtry").onclick = () => {
    const t = $("lvtext").value;
    if (t !== X.lastText) {
      X.undoS.push(X.lastText);
      X.redoS = [];
    }
    X.setText(X.lvl, t);
    X.lastText = t;
    if (X.load(X.lvl)) $("edstate").textContent = "Übernommen.";
    updUndo();
  };
  $("edcopy").onclick = () => {
    const t = $("lvtext").value;
    const fb = () => {
      $("lvtext").select();
      $("edstate").textContent = "Text markiert, jetzt mit Ctrl+C kopieren.";
    };
    try {
      navigator.clipboard.writeText(t).then(() => {
        $("edstate").textContent = "Text kopiert.";
      }, fb);
    } catch (e) {
      fb();
    }
  };
  function flush() {
    if (pendingRun) {
      clearTimeout(tmr);
      pendingRun();
    }
  }
  function updUndo() {
    $("undoB").disabled = !X.undoS.length;
    $("redoB").disabled = !X.redoS.length;
  }
  function restore(t) {
    X.setText(X.lvl, t);
    X.lastText = t;
    X.load(X.lvl);
    updUndo();
  }
  $("undoB").onclick = () => {
    flush();
    if (!X.undoS.length) return;
    X.redoS.push(X.getText(X.lvl));
    restore(X.undoS.pop());
    X.say("Rückgängig gemacht.");
  };
  $("redoB").onclick = () => {
    flush();
    if (!X.redoS.length) return;
    X.undoS.push(X.getText(X.lvl));
    restore(X.redoS.pop());
    X.say("Wiederhergestellt.");
  };
  function newLevel(t) {
    X.customs.push(t);
    X.saveCustoms();
    X.nav();
    X.load(X.NB + X.customs.length - 1);
    $("bau").open = true;
  }
  $("newLvl").onclick = () => newLevel((X.TPL || CUSTOM_TEMPLATE).replace("Mein Level", "Mein Level " + (X.customs.length + 1)));
  const copyCur = () => newLevel(ohneKennung(X.getText(X.lvl)).replace(/^name: (.*)$/m, (m, n) => `name: ${n} (Kopie)`));
  $("copyLvl").onclick = copyCur;
  $("copyLvl2").onclick = copyCur;
  $("delLvl").onclick = e => {
    const b = e.currentTarget;
    if (b.dataset.sure !== "1") {
      b.dataset.sure = "1";
      b.textContent = "Wirklich löschen?";
      setTimeout(() => {
        b.dataset.sure = "";
        b.textContent = "Level löschen";
      }, 3500);
      return;
    }
    b.dataset.sure = "";
    b.textContent = "Level löschen";
    X.customs.splice(X.lvl - X.NB, 1);
    X.saveCustoms();
    X.nav();
    X.load(Math.min(X.lvl, X.NB + X.customs.length - 1));
  };
  X.SAM = sammlung({
    kind: X.KIND /* «hinueber» hat eigene Karten (vorher teilten sich beide einen Abgleich) */,
    template: CUSTOM_TEMPLATE,
    customs: () => X.customs,
    add: t => {
      X.customs.push(t);
      X.saveCustoms();
      X.nav();
      return X.customs.length - 1;
    },
    load: k => X.load(X.NB + k),
    /* Kennung eingesetzt oder neuer Stand vom Original: nur speichern */
    fix: (k, t) => {
      X.customs[k] = t;
      X.saveRaw();
      if (X.lvl === X.NB + k) {
        X.curText = t;
        if (X.M) X.M.kid = (t.match(/^kennung:\s*(\S+)/m) || [])[1]; /* Baukasten schreibt die Kennung weiter */
        const ta = document.getElementById("lvtext");
        if (ta && document.activeElement !== ta) ta.value = t;
      }
      X.nav();
      if (X.MEINE) X.MEINE.render();
    },
    /* Original wurde gelöscht (unveränderte fremde Karte) */
    remove: k => {
      X.customs.splice(k, 1);
      X.saveRaw();
      X.nav();
      if (X.lvl >= X.NB + k) X.load(Math.max(0, Math.min(X.lvl - (X.lvl > X.NB + k ? 1 : 0), X.NB + X.customs.length - 1)));
      if (X.MEINE) X.MEINE.render();
    },
    changed: () => {
      if (X.MEINE) X.MEINE.render();
    }
  });
  return {
    addVia,
    get commit() {
      return commit;
    },
    get buildBuilder() {
      return buildBuilder;
    },
    get newLevel() {
      return newLevel;
    }
  };
}
