/* Spielart «Eine Strasse» (Version 1) auf dem neuen Zeichenstift. Die Regeln kommen unverändert aus engine/strasse.js. */
import { SPUR } from "../spur.js";
import { auslagernListe, einlagernListe } from "../bildspeicher.js";
import { createReplay } from "../wiederholung.js";
import { makeStrasseKarte } from "./strasse-karte.js";
import { makeStrasseSicht } from "./strasse-sicht.js";
import { makeStrasseSperren } from "./strasse-sperren.js";
import { makeStrasseCockpit } from "./strasse-cockpit.js";
import { randomStreet } from "../zufall-strasse.js";
import { openKarten } from "../levelcards.js";
import * as E from "../engine/strasse.js";
import { erklaereText, anhaengen } from "../schnellster.js";
import { LEVELS as LEVELS0, CUSTOM_TEMPLATE } from "../levels/strasse.js";
import { HINUEBER } from "../levels/hinueber.js";
import { LERN_STRASSE } from "../levels/lernpfad.js";
import { textWahl } from "../levels/auswahl.js";
const LEVELS_ALL = LERN_STRASSE.concat(LEVELS0, HINUEBER),
  isHin = t => /^art:\s*hin/im.test(t);
/* «Hinüber» ist ein eigener Spielmodus: eigene Levels und eigene Ablage für eigene Levels */
const CKEY = { strasse: "av-custom-1", hinueber: "av-custom-hin" };
function moveHinCustoms() {
  try {
    const a = JSON.parse(localStorage.getItem(CKEY.strasse) || "[]"),
      h = JSON.parse(localStorage.getItem(CKEY.hinueber) || "[]");
    if (!Array.isArray(a)) return;
    const m = a.filter(t => typeof t === "string" && isHin(t));
    if (!m.length) return;
    localStorage.setItem(CKEY.hinueber, JSON.stringify((Array.isArray(h) ? h : []).concat(m)));
    localStorage.setItem(CKEY.strasse, JSON.stringify(a.filter(t => !(typeof t === "string" && isHin(t)))));
  } catch (e) {
    /* */
  }
}
import { el, txt, pen, line, shape, outline, hatch, vehicleTop, ghost, tree, place, kindOf, speedSign, INK, ROAD, C } from "../draw/pen.js";
import {
  $,
  h,
  esc,
  fmt,
  shell,
  say as uiSay,
  levelSelect,
  miniVehicle,
  playerCard,
  honk,
  ding,
  brum,
  fanfare,
  tick,
  sound,
  pcol,
  zoomKeep,
  MELDE,
  wiederholungImMenue
} from "../ui.js";
import { createNet } from "../net.js";
import { createCockpit } from "../welt3d.js";
import { attachStrasseBau, drawPics, PIC } from "../strassebau.js";
import { teilenLevel, teilenKarte, empfangen } from "../teilen.js";
import { meine } from "../meine.js";
import { sammlung, autor, ohneKennung } from "../sammlung.js";
import { zebra, person, rock, ship, openBridge, warnMark, DYN_NAME, speech } from "../draw/dyn.js";
import * as CHAT from "../chat.js";
import { makePlan, pruneTrees, makePlatz } from "./platzplan.js";
import { lookImage, lookOf, ortLookOf } from "../draw/look.js";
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
import { baukasten as baukastenFn } from "./strasse-baukasten.js";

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
const GETEILT = { fn: null, def: false };
export function start(root, OPTS) {
  const HIN = !!(OPTS && OPTS.hinueber),
    KIND = HIN ? "hinueber" : "strasse",
    TPL = HIN ? CUSTOM_TEMPLATE + "\nart: hinueber" : CUSTOM_TEMPLATE;
  /* nur die 5 gewählten Levels (src/levels/auswahl.js) */
  const LEVELS = textWahl(
    LEVELS_ALL.filter(t => (HIN ? isHin(t) : !isHin(t))),
    HIN ? "hinueber" : "strasse"
  );
  moveHinCustoms();
  const BAUEN = !!(OPTS && OPTS.bauen);
  let BAU = null;
  const clk = shell(root, (BAUEN ? "Gemeinsam bauen · " : "") + "Strasse · Normal" + (HIN ? " · Hinüber" : ""));
  const svg = el("svg", { id: "map", role: "img", "aria-label": "Gezeichneter Spielplan" }, $("mapwrap"));
  let lvl = 0,
    L,
    S,
    plan,
    planLn,
    round,
    history,
    finished,
    anim,
    fx = [],
    arrivedAt,
    zoom = 1.4,
    VB,
    warned = false,
    drag = null;
  let knickP = null; /* Gelenkbus: letzte Stelle je Fahrzeug, für den Knick */
  let RP = null,
    endMsg = null;
  /* Fehlerstelle auf der Karte markieren (bleibt bis zur nächsten Runde) */
  let gErr = null,
    errMark = null;
  const drawErr = () => {
    if (!gErr) return;
    gErr.innerHTML = "";
    if (!errMark) return;
    const { x, y } = errMark;
    el(
      "ellipse",
      { cx: x, cy: y, rx: 52, ry: 30, fill: "none", stroke: "#cf2059", "stroke-width": 3, "stroke-dasharray": "9 6", class: "errmark" },
      gErr
    );
    el("circle", { cx: x + 40, cy: y - 24, r: 10, fill: "#cf2059" }, gErr);
    const t = el("text", { x: x + 40, y: y - 19, "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: "#fff" }, gErr);
    t.textContent = "!";
  };
  /* Stelle aus «Prüfen» markieren (bis zur nächsten Prüfung oder Runde) */
  window.addEventListener("av-pruefen", e => {
    const q = (e.detail || []).find(m => m.kind !== "good" && m.at);
    errMark = null;
    if (q && L) {
      const at = q.at,
        v = at.veh ? L.vehicles[at.veh[0]] : null;
      try {
        if (at.x != null && v) errMark = { x: at.x, y: E.placeY(L, v, at.x, 0).y };
        else if (v) errMark = { x: v.x - (v.dir * v.L) / 2, y: E.placeY(L, v, v.x, 0).y };
      } catch (er) {
        errMark = null;
      }
    }
    drawErr();
  });
  let gGhost,
    gBlk,
    gVeh,
    gBub,
    gFx,
    gHit,
    gFog,
    vehG = [],
    hits = [],
    curText = "";
  MELDE.text = () => curText;
  const say = (t, k, b) => {
    NET.setMsg(t, k);
    uiSay(t, k, b);
  };
  let SAM = null,
    customs = [];
  try {
    const s = einlagernListe(JSON.parse(localStorage.getItem(CKEY[KIND]) || "null"));
    if (Array.isArray(s)) customs = s.filter(t => typeof t === "string" && t.trim() !== CUSTOM_TEMPLATE.trim() && t.trim() !== TPL.trim());
  } catch (e) {}
  const saveRaw = () => {
    try {
      localStorage.setItem(CKEY[KIND], JSON.stringify(auslagernListe(customs)));
    } catch (e) {}
  };
  /* anderes Fenster auf diesem Gerät hat die eigenen Karten geändert: Liste übernehmen */
  window.addEventListener("storage", ev => {
    if (ev.key !== CKEY[KIND] || document.body.classList.contains("bauen")) return;
    try {
      const s = einlagernListe(JSON.parse(ev.newValue || "[]"));
      if (!Array.isArray(s)) return;
      customs.splice(0, customs.length, ...s.filter(t => typeof t === "string"));
      nav();
      if (MEINE) MEINE.render();
    } catch (e) {}
  });
  const saveCustoms = () => {
    saveRaw();
    if (SAM) SAM.changed();
  };
  const NB = LEVELS.length,
    getText = i => (i < NB ? LEVELS[i] : customs[i - NB]),
    setText = (i, t) => {
      if (i >= NB) {
        customs[i - NB] = t;
        saveCustoms();
        if (BAU) BAU.onSetText(i, t);
      }
    },
    isCustom = i => i >= NB;
  let M = null,
    undoS = [],
    redoS = [],
    lastText = "";
  function nav() {
    levelSelect(
      lvl,
      LEVELS.concat(customs).map((t, i) => ({
        i,
        name: (t.match(/^name:\s*(.*)$/m) || [, "Level"])[1],
        stufe: (t.match(/^stufe:\s*(.*)$/m) || [])[1],
        grp: undefined,
        kap: !isCustom(i) ? (t.match(/^kapitel:\s*(.*)$/m) || [])[1] : undefined,
        own: isCustom(i)
      })),
      i => load(i),
      [
        [
          "✎ Bauen",
          () => {
            if (BAU) BAU.toggle();
          },
          "bauBtn"
        ]
      ],
      () =>
        openKarten({
          kind: "strasse",
          title: (HIN ? "Hinüber" : "Eine Strasse") + ": Karten",
          cur: lvl,
          onPick: i => load(i),
          extra: HIN ? [] : [["⚄ Zufall", () => zufall(), "zufallBtn"]],
          haupt: { items: LEVELS.map((t, i) => ({ i, text: t, own: false })) },
          eigene: {
            items: customs.map((t, k) => ({ i: NB + k, text: t, own: true })),
            leer: "Noch keine eigenen Karten.",
            extra: [["📁 Verwalten und teilen", () => MEINE.toggle(), "meineBtn"]]
          }
        })
    );
    if (MEINE) MEINE.render();
  }
  /* Zufallsstrasse: gewürfelt und mit dem Löser geprüft */
  function zufall() {
    say("Ich würfle eine Strasse und prüfe, ob sie lösbar ist …");
    setTimeout(() => {
      const t = randomStreet(4000);
      if (!t) {
        say("Diesmal hat der Würfel keine lösbare Strasse gefunden. Nochmals würfeln?", "bad");
        return;
      }
      const n = customs.filter(c => /^name: Zufallsstrasse/m.test(c)).length + 1;
      customs.push(t.replace("name: Zufallsstrasse", "name: Zufallsstrasse " + n));
      saveCustoms();
      nav();
      load(NB + customs.length - 1);
      say((t.match(/^geschichte: (Gewürfelt[^.]*\.)/m) || [, "Gewürfelt."])[1], "good");
    }, 40);
  }
  let MEINE = null;
  let CK = null,
    VIEWQ = null;
  let CK_BUILD = 0;
  const G = {
    kind: KIND,
    vehicles: () => (L ? L.vehicles : []),
    color: i => pcol(L.vehicles[i].pi),
    sig: () => lvl + "|" + curText,
    snapshot: () => ({ name: L.name, lvl, text: curText, start: L.start, round, S, plan, planLn, finished, arrivedAt, warned }),
    apply(m, o = {}) {
      if (!m) return;
      if (m.text !== curText) {
        const P = E.parseLevel(m.text);
        if (P.errors.length) return;
        L = P;
        lvl = m.lvl;
        curText = m.text;
        nav();
        $("lvname").textContent = L.name;
        $("story").textContent = L.story || "";
        $("story").hidden = !L.story;
        buildMap();
        buildCards();
        fit();
      }
      const same = m.round === round && plan && plan.length === m.plan.length,
        keep = same ? plan.slice() : null,
        keepL = same ? planLn.slice() : null;
      S = m.S;
      plan = m.plan.slice();
      planLn = (m.planLn || plan.map(() => 0)).slice();
      round = m.round;
      finished = !!m.finished;
      arrivedAt = m.arrivedAt || L.vehicles.map(() => null);
      warned = !!m.warned;
      history = [];
      if (keep && o.keepMine)
        plan.forEach((_, i) => {
          if (o.keepMine(i)) {
            plan[i] = keep[i];
            planLn[i] = keepL[i];
          }
        });
      if (!same) fx = [];
      update();
    },
    setPlanRemote(i, v, ln) {
      const list = E.allowed(L, L.vehicles[i], S[i], warned).list;
      plan[i] = list.includes(v) ? v : list.reduce((b, s) => (Math.abs(s - v) < Math.abs(b - v) ? s : b), list[0]);
      planLn[i] = ln || 0;
      update();
    },
    planOf: i => ({ v: plan[i], ln: planLn[i] }),
    planNow: () => ({ sp: plan.slice(), lp: planLn.slice() }),
    runMove(sp, lp, remote) {
      if (remote) {
        plan = sp.slice();
        planLn = (lp || sp.map(() => 0)).slice();
      }
      runMove(sp, lp);
    },
    busy: () => !!anim,
    say: (t, k) => say(t, k),
    update: () => update(),
    loadDefault: () => {
      load(0);
      GETEILT.def = true;
      if (GETEILT.fn) GETEILT.fn();
    },
    onView(v, r) {
      VIEWQ = [v, r];
      if (CK) CK.setView(v, r);
    }
  };
  const NET = createNet(G);
  G.chat = (i, t) => CHAT.sayFrom(i, t);
  CHAT.onChange(() => {
    if (!anim) update();
  });
  const sendChat = (i, t) => {
    CHAT.sayFrom(i, t);
    NET.chat(i, t);
  };

  /* «Hinüber»: gewählte Reihenfolge gilt fürs Spiel (bei eigenen Levels wird sie auch gespeichert) */
  const playText = i => ORDER[i] || getText(i);
  function moveQ(i, d) {
    if (round || history.length || anim) return;
    const t = E.moveInQueue(playText(lvl), i, d);
    if (t === playText(lvl)) return;
    if (isCustom(lvl)) setText(lvl, t);
    else ORDER[lvl] = t;
    load(lvl, true);
    renderQueue();
  }
  /* «Hinüber» vor dem Start einstellen: wer auf welcher Seite steht (dazunehmen, wegnehmen, zufällig).
     So reicht eine Strecke für viele Spiele. Allein spielt das Kind, im Mehrspiel die Spielleitung. */
  const HIN_ARTEN = ["velo", "töff", "pizza", "auto", "kleinbus", "lastwagen", "bus", "feuerwehr"],
    /* beim Zufall öfter Alltägliches */
    HIN_ZUFALL = ["auto", "auto", "auto", "velo", "velo", "töff", "pizza", "kleinbus", "kleinbus", "lastwagen", "bus", "feuerwehr"],
    HIN_NAMEN = [
      "Mira",
      "Jonas",
      "Lea",
      "Tim",
      "Noah",
      "Sara",
      "Elia",
      "Nina",
      "Luca",
      "Mia",
      "Ben",
      "Lina",
      "Ali",
      "Emma",
      "Leon",
      "Zoe",
      "Finn",
      "Aylin",
      "Nico",
      "Lara"
    ];
  const mayEdit = () => NET.mode !== "player" && !round && !history.length && !anim;
  function setPlay(t) {
    /* Geschichte und Schluss nennen oft feste Zahlen («Alle zehn sind drüben»): nach dem Umstellen allgemein */
    if (!isCustom(lvl))
      t = t
        .replace(/^geschichte:.*$/m, "geschichte: Links und rechts wollen alle hinüber. Jede Seite bestimmt, wer zuerst losfährt.")
        .replace(/^ende:.*$/m, "ende: Alle sind drüben. Gut abgesprochen!");
    if (isCustom(lvl)) setText(lvl, t);
    else ORDER[lvl] = t;
    load(lvl, true);
    renderQueue();
  }
  /* neuen Text nur übernehmen, wenn er sich spielen lässt (alle stehen ganz auf der Strasse usw.) */
  function tryPlay(t) {
    const P = E.parseLevel(t);
    if (P.errors.length) {
      say("So viele haben auf dieser Seite keinen Platz. Zuerst jemanden wegnehmen.", "bad");
      return false;
    }
    setPlay(t);
    return true;
  }
  const vehLines = t => t.split("\n").filter(l => /^fahrzeug:/.test(l));
  function hinRemove(i) {
    if (!mayEdit()) return;
    let k = -1;
    const t = playText(lvl)
      .split("\n")
      .filter(l => !(/^fahrzeug:/.test(l) && ++k === i))
      .join("\n");
    tryPlay(t);
  }
  const freeName = t => {
    const used = new Set(vehLines(t).map(l => (l.split("|")[1] || "").trim()));
    return HIN_NAMEN.find(n => !used.has(n)) || "Kind " + (used.size + 1);
  };
  const hinLine = (key, name, d) => `fahrzeug: ${E.VT[key].n} | ${name} | → | ${d > 0 ? "rechts" : "links"} | 0 | |`;
  function hinAdd(d, key) {
    if (!mayEdit()) return;
    const t = playText(lvl);
    tryPlay(t.replace(/\s*$/, "") + "\n" + hinLine(key, freeName(t), d));
  }
  function hinRandom() {
    if (!mayEdit()) return;
    const base = playText(lvl)
      .split("\n")
      .filter(l => !/^fahrzeug:/.test(l))
      .join("\n")
      .replace(/\s*$/, "");
    for (let tries = 0; tries < 30; tries++) {
      const names = HIN_NAMEN.slice().sort(() => Math.random() - 0.5),
        lines = [];
      [1, -1].forEach(d => {
        const n = 2 + Math.floor(Math.random() * (tries < 15 ? 4 : 2));
        for (let k = 0; k < n; k++) lines.push(hinLine(HIN_ZUFALL[Math.floor(Math.random() * HIN_ZUFALL.length)], names.pop(), d));
      });
      const t = base + "\n" + lines.join("\n");
      if (!E.parseLevel(t).errors.length) {
        setPlay(t);
        say("Neu verteilt. Passt die Reihenfolge? Dann «Los!».", "good");
        return;
      }
    }
    say("Ich habe keine passende Verteilung gefunden. Versuch es nochmals.", "bad");
  }
  function renderQueue() {
    let box = $("queue");
    const show = L && L.art === "hinueber" && !round && !history.length && !document.body.classList.contains("bauen");
    if (!show) {
      if (box) box.hidden = true;
      return;
    }
    if (!box) {
      box = document.createElement("section");
      box.id = "queue";
      box.className = "box queue";
      $("msg").insertAdjacentElement("afterend", box);
    }
    box.hidden = false;
    const col = d => {
      const q = L.vehicles.map((v, i) => [v, i]).filter(([v]) => v.dir === d);
      return `<div><h3>${d > 0 ? "Startet links, fährt nach rechts →" : "← Startet rechts, fährt nach links"}</h3><ol>${q
        .map(
          (
            [v, i],
            k
          ) => `<li><span class="qn" style="--c:var(${pvar(v.pi)})">${esc(v.label)}</span> <span class="meta">${esc(v.person)}</span>
        <button type="button" class="small" data-q="${i}" data-d="-1" aria-label="${esc(v.label)} nach vorne"${k === 0 || !NET.canCtl(i) ? " disabled" : ""}>▲</button><button type="button" class="small" data-q="${i}" data-d="1" aria-label="${esc(v.label)} nach hinten"${k === q.length - 1 || !NET.canCtl(i) ? " disabled" : ""}>▼</button>${ed ? `<button type="button" class="small" data-weg="${i}" aria-label="${esc(v.label)} von ${esc(v.person)} wegnehmen"${q.length < 2 ? " disabled" : ""}>✕</button>` : ""}</li>`
        )
        .join(
          ""
        )}</ol>${ed ? `<select class="hinadd" data-dir="${d}" aria-label="Fahrzeug dazunehmen (${d > 0 ? "links" : "rechts"})"><option value="">+ dazunehmen …</option>${HIN_ARTEN.map(k => `<option value="${k}">${E.VT[k].n}</option>`).join("")}</select>` : ""}</div>`;
    };
    const ed = NET.mode !== "player";
    box.innerHTML = `<b>Vor dem Start</b> <span class="meta">Oben in der Liste = fährt zuerst los (steht vorne).${ed ? " Fahrzeuge dazunehmen, wegnehmen oder zufällig verteilen." : ""} Nach dem ersten «Los!» bleibt alles so.</span>${ed ? ` <button type="button" class="small" id="hinZufall">⚄ Zufällig</button>` : ""}<div class="qcols">${col(1)}${col(-1)}</div>`;
    box.querySelectorAll("[data-q]").forEach(b => (b.onclick = () => moveQ(+b.dataset.q, +b.dataset.d)));
    box.querySelectorAll("[data-weg]").forEach(b => (b.onclick = () => hinRemove(+b.dataset.weg)));
    box.querySelectorAll(".hinadd").forEach(sl => (sl.onchange = () => sl.value && hinAdd(+sl.dataset.dir, sl.value)));
    const z = $("hinZufall");
    if (z) z.onclick = hinRandom;
  }
  const knappW = new Set();
  function load(i, keep) {
    knappW.clear();
    errMark = null;
    if (MEINE && !keep && i !== lvl) MEINE.autosave();
    const P = E.parseLevel(playText(i));
    showErrors(P.errors);
    if (i !== lvl) {
      undoS = [];
      redoS = [];
    }
    if (P.errors.length) {
      say("Im Level hat es noch etwas, das nicht passt. Im Bau-Modus (✎ Bauen) steht, was.", "bad");
      if (!keep) {
        lvl = i;
        M = E.toModel(P);
        lastText = getText(i);
        baukasten.buildBuilder();
        $("lvtext").value = getText(i);
      }
      return false;
    }
    lvl = i;
    curText = playText(i);
    L = P;
    S = E.newStates(L);
    plan = L.vehicles.map(() => 0);
    planLn = L.vehicles.map(() => 0);
    if (RP) RP.reset();
    endMsg = null;
    round = 0;
    history = [];
    finished = false;
    anim = null;
    fx = [];
    arrivedAt = L.vehicles.map(() => null);
    nav();
    if (!keep) {
      M = E.toModel(L);
      lastText = getText(i);
      baukasten.buildBuilder();
      $("lvtext").value = getText(i);
    }
    $("lvname").textContent = L.name;
    $("story").textContent = L.story || "";
    $("story").hidden = !L.story;
    buildMap();
    buildCards();
    if (keep) setZoom(zoom);
    else fit();
    say("");
    update();
    if (MEINE && !keep) MEINE.offer();
    return true;
  }

  /* ---------- Karte (einmal pro Level) ---------- */
  let LAST_PRUNED = 0,
    PLAN_R = null;
  let { buildMap } = makeStrasseKarte({
    get svg() {
      return svg;
    },
    get pen() {
      return pen;
    },
    get CK_PL() {
      return CK_PL;
    },
    get CK_TR() {
      return CK_TR;
    },
    get L() {
      return L;
    },
    get E() {
      return E;
    },
    get VB() {
      return VB;
    },
    set VB(v) {
      VB = v;
    },
    get el() {
      return el;
    },
    get C() {
      return C;
    },
    get INK() {
      return INK;
    },
    get txt() {
      return txt;
    },
    get ROAD() {
      return ROAD;
    },
    get svgX() {
      return svgX;
    },
    get say() {
      return say;
    },
    get STREET_INFO() {
      return STREET_INFO;
    },
    get line() {
      return line;
    },
    get shape() {
      return shape;
    },
    get ckTree() {
      return ckTree;
    },
    get BAYD() {
      return BAYD;
    },
    get speedSign() {
      return speedSign;
    },
    get ortLookOf() {
      return ortLookOf;
    },
    get lookImage() {
      return lookImage;
    },
    get ckPlace() {
      return ckPlace;
    },
    get pcol() {
      return pcol;
    },
    get kindOf() {
      return kindOf;
    },
    get PLAN_R() {
      return PLAN_R;
    },
    set PLAN_R(v) {
      PLAN_R = v;
    },
    get PIC() {
      return PIC;
    },
    get makePlatz() {
      return makePlatz;
    },
    get makePlan() {
      return makePlan;
    },
    get LAST_PRUNED() {
      return LAST_PRUNED;
    },
    set LAST_PRUNED(v) {
      LAST_PRUNED = v;
    },
    get pruneTrees() {
      return pruneTrees;
    },
    get FELD() {
      return FELD;
    },
    get gGhost() {
      return gGhost;
    },
    set gGhost(v) {
      gGhost = v;
    },
    get gBlk() {
      return gBlk;
    },
    set gBlk(v) {
      gBlk = v;
    },
    get gVeh() {
      return gVeh;
    },
    set gVeh(v) {
      gVeh = v;
    },
    get gBub() {
      return gBub;
    },
    set gBub(v) {
      gBub = v;
    },
    get hatch() {
      return hatch;
    },
    get gFog() {
      return gFog;
    },
    set gFog(v) {
      gFog = v;
    },
    get gFx() {
      return gFx;
    },
    set gFx(v) {
      gFx = v;
    },
    get gHit() {
      return gHit;
    },
    set gHit(v) {
      gHit = v;
    },
    get gErr() {
      return gErr;
    },
    set gErr(v) {
      gErr = v;
    },
    get drawErr() {
      return drawErr;
    },
    get vehG() {
      return vehG;
    },
    set vehG(v) {
      vehG = v;
    },
    get lookOf() {
      return lookOf;
    },
    get vehicleTop() {
      return vehicleTop;
    },
    get hits() {
      return hits;
    },
    set hits(v) {
      hits = v;
    },
    get startDrag() {
      return startDrag;
    },
    get drawPics() {
      return drawPics;
    },
    get CK_BUILD() {
      return CK_BUILD;
    },
    set CK_BUILD(v) {
      CK_BUILD = v;
    },
    get CK() {
      return CK;
    },
    get BAU() {
      return BAU;
    }
  });
  /* ---------- Personenkarten ---------- */
  function buildCards() {
    const box = $("players");
    box.innerHTML = "";
    L.vehicles.forEach((v, i) => {
      const hasBus = v.t.bus && (L.buses || []).some(b => b.side === v.dir);
      playerCard(
        box,
        i,
        v,
        pcol(v.pi),
        (v.t.fixed ? "" : `<button class="small ovb" id="ov${i}" type="button">⇆ Überholen</button>`) +
          (hasBus ? `<button class="small ovb" id="bs${i}" type="button">Busspur</button>` : "")
      );
      $("mini" + i).appendChild(miniVehicle(v.key, v.L, v.W, pcol(v.pi), v.line));
      $("chat" + i).onclick = e => CHAT.chatBox(e.currentTarget, t => sendChat(i, t));
      const step = d => {
        const list = E.allowed(L, v, S[i], warned).list;
        let k = list.indexOf(plan[i]);
        if (k < 0) k = 0;
        k = Math.max(0, Math.min(list.length - 1, k + d));
        plan[i] = list[k];
        update();
        NET.plan(i);
      };
      $("minus" + i).onclick = () => step(-1);
      $("plus" + i).onclick = () => step(1);
      const fwd = () => {
        if (plan[i] <= 0) {
          const l = E.allowed(L, v, S[i], warned).list;
          plan[i] = l.find(s => s > 0) || 0;
        }
      };
      if ($("ov" + i))
        $("ov" + i).onclick = () => {
          const cur = S[i].ln || 0;
          planLn[i] = cur === 1 ? (planLn[i] === 1 ? 0 : 1) : planLn[i] === 1 ? cur : 1;
          if (planLn[i] !== cur) fwd();
          update();
          NET.plan(i);
        };
      if ($("bs" + i))
        $("bs" + i).onclick = () => {
          const cur = S[i].ln || 0;
          planLn[i] = cur === -1 ? (planLn[i] === -1 ? 0 : -1) : planLn[i] === -1 ? cur : -1;
          if (planLn[i] !== cur) fwd();
          update();
          NET.plan(i);
        };
    });
  }
  /* Blaulicht: welche Sperrung wartet auf dieses Fahrzeug, und wie weit ist es noch bis zum blauen Bereich? */
  function blauBlock(i) {
    const v = L.vehicles[i],
      m = E.clearedMask(S),
      c = L.start + round;
    if (!v.t.blau || S[i].gone) return null;
    return (L.blocks || []).find(b => b.need === v.key && !(m & (1 << b.id)) && b.from <= c + 1) || null;
  }
  function blauNote(i) {
    const v = L.vehicles[i],
      b = blauBlock(i);
    if (!b) return "";
    const k = E.blauFelder(L, v, S[i].x, b),
      wo = { unfall: "beim Unfall", brand: "beim Brand", baustelle: "bei der Baustelle" }[b.art];
    if (k === 0)
      return plan[i] === 0
        ? `Im blauen Bereich ${wo}. Mit 0 km/h eine Runde stehen bleiben: Dann ist die Strasse frei.`
        : `Du bist schon im blauen Bereich ${wo}! Stell auf 0 km/h, dann ist die Strasse nach dieser Runde frei.`;
    if (k == null) return `Blaulicht! Fahr in den blauen Bereich ${wo} und bleib dort eine Runde stehen.`;
    return k > 0
      ? `Blaulicht! Noch ${k} ${k === 1 ? "Feld" : "Felder"} bis zum blauen Bereich ${wo}. Dort eine Runde mit 0 km/h stehen bleiben.`
      : `Zu weit gefahren: ${-k} ${k === -1 ? "Feld" : "Felder"} zurück in den blauen Bereich.`;
  }
  function pathOk(i, steps) {
    const v = L.vehicles[i],
      ov = planOv(i);
    for (let k = 1; k <= Math.abs(steps) * 3; k++)
      if (!E.placeY(L, v, S[i].x + (v.dir * Math.sign(steps) * k * FELD) / 3, ov).ok) return false;
    return true;
  }
  const planOv = i => (plan[i] > 0 ? planLn[i] : S[i].ln || 0),
    cur0 = i => S[i].ln || 0;
  function update() {
    const now = L.start + round;
    clk.setTime(now);
    L.vehicles.forEach((v, i) => {
      const st = S[i],
        al = E.allowed(L, v, st, warned);
      if (!al.list.includes(plan[i]))
        plan[i] = al.list.reduce((b, s) => (Math.abs(s - plan[i]) < Math.abs(b - plan[i]) ? s : b), al.list[0]);
      $("kmh" + i).textContent = (plan[i] < 0 ? "R" : "") + Math.abs(plan[i]) * 10;
      if (st.gone) planLn[i] = 0;
      const pips = $("pips" + i);
      pips.innerHTML = "";
      for (let k = 1; k <= v.t.max; k++) {
        const s = document.createElement("i");
        s.className = k <= plan[i] ? "on" : k <= al.max ? "" : "off";
        pips.appendChild(s);
      }
      const busy = !!anim || finished || st.gone || !NET.canCtl(i);
      $("card" + i).classList.toggle("weg", !!st.gone && !anim);
      $("minus" + i).disabled = busy || al.list.indexOf(plan[i]) <= 0;
      $("plus" + i).disabled = busy || al.list.indexOf(plan[i]) >= al.list.length - 1;
      $("card" + i).classList.toggle("done", st.arrived);
      const cur = st.ln || 0,
        ob = $("ov" + i);
      if (ob) {
        const onL = cur === 1,
          act = onL ? planLn[i] !== 1 : planLn[i] === 1;
        ob.disabled = busy;
        ob.textContent = (onL ? "↩ Zurück nach rechts" : "⇆ Überholen") + (act ? " ✓" : "");
        ob.classList.toggle("on", act);
      }
      const bb = $("bs" + i);
      if (bb) {
        const onB = cur === -1,
          ab = onB ? planLn[i] !== -1 : planLn[i] === -1;
        bb.disabled = busy;
        bb.textContent = (onB ? "↩ Busspur verlassen" : "Busspur") + (ab ? " ✓" : "");
        bb.classList.toggle("on", ab);
      }
      const due = $("due" + i);
      if (v.deadline != null) {
        if (st.arrived) {
          const ok = arrivedAt[i] <= v.deadline;
          due.textContent = ok ? `✓ um ${fmt(arrivedAt[i])} da` : `um ${fmt(arrivedAt[i])} da, zu spät`;
          due.className = "due " + (ok ? "ok" : "late");
        } else {
          const left = v.deadline - now;
          due.textContent = left > 0 ? `bis ${fmt(v.deadline)} · noch ${left} Min.` : `bis ${fmt(v.deadline)} · zu spät`;
          due.className = "due" + (left <= 3 ? " late" : "");
        }
      } else due.textContent = "";
      const sec = E.sectionAt(L, st.x),
        stop = v.stops[st.stopIdx];
      let n;
      if (st.gone) n = `Angekommen${v.to ? " in " + v.to : ""} und weggefahren.`;
      else if (st.arrived) n = `Angekommen${v.to ? " in " + v.to : ""}. Steht noch im Weg: bis zum Ende der Strasse weiterfahren.`;
      else if (plan[i] > 0 && !pathOk(i, plan[i])) n = `So weit geht es nicht: ${v.label} passt dort nicht auf die Strasse.`;
      else if (stop && st.x >= stop.x0 && st.x <= stop.x1)
        n = stop.deliver ? `Pizza für ${stop.name}: diese Runde mit 0 km/h halten.` : "An der Haltestelle: diese Runde mit 0 km/h halten.";
      else if (stop)
        n = stop.deliver ? `Nächste Lieferung: ${stop.name}. Dort eine Runde halten.` : `Fährt zur Haltestelle ${stop.line} und hält dort.`;
      else if (blauBlock(i)) n = blauNote(i);
      else if (plan[i] < 0)
        n = v.t.fixed
          ? "Fährt rückwärts. Das Tram hat vorne und hinten einen Führerstand."
          : `Fährt rückwärts, höchstens ${v.t.rv * 10} km/h. Hinten gut schauen!`;
      else if (planLn[i] === 1 && plan[i] > 0)
        n =
          cur0(i) === 1
            ? "Fährt auf der linken Spur. Achtung Gegenverkehr!"
            : "Wechselt auf die linke Spur, sobald Platz ist: am Anfang, in der Mitte oder am Ende der Runde. Achtung Gegenverkehr!";
      else if (planLn[i] === -1 && plan[i] > 0) n = "Fährt auf der Busspur. Dort dürfen nur Bus, Tram und Blaulicht fahren.";
      else if (al.why) n = `Vorne wird es langsamer: diese Runde höchstens ${al.max * 10} km/h.`;
      else n = `${sec.n}: höchstens ${sec.v} km/h`;
      $("note" + i).textContent = n;
    });
    $("go").disabled = !!anim || finished;
    $("undo").disabled = !!anim || (RP && RP.running) || !history.length;
    renderQueue();
    NET.update();
    draw(performance.now());
    if (CK) CK.onUpdate();
  }

  /* ---------- Bewegung zeichnen ---------- */
  const curOv = now => {
    if (anim && anim.sp) {
      const p = anim.dur ? Math.min(1, (now - anim.t0) / anim.dur) : 1;
      return E.lanesAt(L, S, anim.sp, p * anim.tEnd, anim.lp, anim.lt);
    }
    return S.map(s => s.ln || 0);
  };
  function curPos(now) {
    if (!anim) return S.map(s => s.x);
    const p = anim.dur ? Math.min(1, (now - anim.t0) / anim.dur) : 1;
    if (anim.sp) return E.posAt(L, S, anim.sp, p * anim.tEnd);
    const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    return anim.from.map((a, i) => a + (anim.to[i] - a) * e);
  }
  function draw(now) {
    const xs = curPos(now),
      ovs = curOv(now);
    gGhost.innerHTML = "";
    gFx.innerHTML = "";
    drawBlocks();
    L.vehicles.forEach((v, i) => {
      if (S[i].gone || anim || finished) return;
      const sp = plan[i];
      if (sp === 0) {
        if (round === 0 && !drag) {
          const y = E.placeY(L, v, S[i].x).y;
          txt(gGhost, S[i].x + v.dir * 6, y + 3.5, v.dir > 0 ? "zieh mich →" : "← zieh mich", {
            size: 10,
            fill: pcol(v.pi),
            anchor: v.dir > 0 ? "start" : "end",
            halo: 2.5
          });
        }
        return;
      }
      const ov = planOv(i),
        tx = S[i].x + v.dir * sp * FELD,
        ty = E.placeY(L, v, tx, ov).y,
        y0 = E.placeY(L, v, S[i].x, S[i].ln || 0).y,
        bad = !pathOk(i, sp),
        c = bad ? "#cf2059" : pcol(v.pi);
      line(gGhost, S[i].x, y0, tx, ty, { stroke: c, sw: 1.2 });
      el(
        "polyline",
        { points: `${tx - v.dir * 5},${ty - 3.5} ${tx},${ty} ${tx - v.dir * 5},${ty + 3.5}`, fill: "none", stroke: c, "stroke-width": 1.2 },
        gGhost
      );
      const gg = el("g", { transform: `translate(${tx - (v.dir * v.L) / 2} ${ty})` }, gGhost);
      ghost(gg, v.L, v.W, c);
      const ly = v.dir > 0 ? ty + v.W / 2 + 11 : ty - v.W / 2 - 5;
      const bb = blauBlock(i),
        inZ = bb && !bad && E.clearsBlock(L, v, tx, bb);
      txt(
        gGhost,
        tx - (v.dir * v.L) / 2,
        ly,
        bad
          ? "passt nicht"
          : (sp < 0 ? "rückwärts " : "") +
              Math.abs(sp) * 10 +
              " km/h" +
              (ov === 1 && sp > 0 ? " links" : ov === -1 && sp > 0 ? " Busspur" : "") +
              (inZ ? " · im blauen Bereich ✓" : ""),
        { size: 10, fill: inZ ? "#2f6fc0" : c, halo: 2.5 }
      );
    });
    const sgv = sight(xs),
      hv = sgv ? sgv.hidVeh : null;
    gBub.innerHTML = "";
    if (!knickP || knickP.length !== L.vehicles.length) knickP = L.vehicles.map(() => null);
    const Y0 = L.vehicles.map((v, i) => E.placeY(L, v, xs[i], ovs[i]).y),
      ACT = S.map(s => !s.gone);
    L.vehicles.forEach((v, i) => {
      const g = vehG[i];
      if ((S[i].gone && !anim) || (hv && hv.has(i))) {
        g.style.display = "none";
        hits[i].style.display = "none";
        return;
      }
      g.style.display = "";
      const tl = E.tiltFor(L, L.vehicles, xs, Y0, ACT, i),
        y = tl ? tl.y : Y0[i],
        tang = tl ? tl.ang : 0;
      let dx = 0;
      const sh = fx.find(f => f.type === "shake" && f.ids.includes(i));
      if (sh && !reduce) dx = Math.sin((now - sh.t0) / 28) * 2 * Math.max(0, 1 - (now - sh.t0) / 700);
      /* Gelenkbus: beim Spurwechsel zeigt die vordere Hälfte in die neue Richtung, die hintere knickt am Gelenk nach */
      let knick = 0;
      const rear = v.key === "gelenkbus" ? g.querySelector(".hinten") : null;
      if (rear) {
        const lp = knickP[i],
          cx = xs[i] - (v.dir * v.L) / 2;
        if (anim && lp && Math.abs(cx - lp.x) > 0.3) {
          const sl = Math.atan2(y - lp.y, Math.abs(cx - lp.x)) * (180 / Math.PI) * (v.dir < 0 ? -1 : 1);
          knick = Math.max(-8, Math.min(8, lp.k * 0.7 + sl * 0.3));
        } else if (anim && lp) knick = lp.k;
        /* nicht über den Strassenrand: vorne höchstens so weit hinaus, wie zwischen Bus und Rand Platz ist (hinten ebenso) */
        if (knick) {
          const h = v.L / 2,
            room = xx => [y - v.W / 2 - E.topE(L, xx), E.botE(L, xx) - (y + v.W / 2)],
            [fu, fd] = room(cx + v.dir * h),
            [ru, rd] = room(cx - v.dir * h),
            up = v.dir * Math.sin((knick * Math.PI) / 180) < 0 /* Schnauze nach oben */,
            lim = Math.max(0, Math.min(up ? fu : fd, up ? rd : ru) - 0.5) / h,
            kmax = (Math.asin(Math.min(1, lim)) * 180) / Math.PI;
          knick = Math.sign(knick) * Math.min(Math.abs(knick), kmax);
        }
        knickP[i] = anim ? { x: cx, y, k: knick } : null;
        rear.setAttribute("transform", knick ? `rotate(${(-knick * 0.6).toFixed(2)})` : ""); /* hinten folgt weniger */
      }
      g.setAttribute("transform", `translate(${xs[i] - (v.dir * v.L) / 2 + dx} ${y}) rotate(${(v.dir < 0 ? 180 : 0) + tang + knick})`);
      const bb = CHAT.bubble(i);
      if (bb) speech(gBub, xs[i] - (v.dir * v.L) / 2, y, v.W, bb.text, pcol(v.pi));
      const lt = g.querySelector("[data-line]");
      if (lt) lt.setAttribute("transform", v.dir < 0 ? `rotate(180 ${lt.getAttribute("x")} 0)` : "");
      g.style.opacity = S[i].arrived && !anim ? 0.75 : 1;
      g.querySelectorAll(".blau").forEach(b => b.setAttribute("fill", Math.floor(now / 260) % 2 ? "#3a7bff" : "#ffffff"));
      const [a, b] = E.span(v, S[i].x),
        reach = S[i].gone ? 0 : E.allowed(L, v, S[i], warned).max * FELD,
        r = hits[i],
        x0 = v.dir > 0 ? a : a - reach,
        x1 = v.dir > 0 ? b + reach : b,
        yy = E.placeY(L, v, S[i].x, S[i].ln || 0).y;
      r.setAttribute("x", x0);
      r.setAttribute("width", Math.max(1, x1 - x0));
      r.setAttribute("y", yy - v.W / 2 - 4);
      r.setAttribute("height", v.W + 8);
      r.style.display = S[i].gone || finished || (hv && hv.has(i)) ? "none" : "";
    });
    if (!anim && !finished)
      L.vehicles.forEach((v, i) => {
        const b = blauBlock(i);
        if (!b || b.from > L.start + round) return;
        const k = E.blauFelder(L, v, S[i].x, b),
          y = E.placeY(L, v, S[i].x, S[i].ln || 0).y,
          ly = v.dir > 0 ? y + v.W / 2 + 22 : y - v.W / 2 - 16;
        if (plan[i] !== 0 && k !== 0) return;
        txt(
          gGhost,
          S[i].x - (v.dir * v.L) / 2,
          ly,
          k === 0
            ? plan[i] === 0
              ? "✓ hier richtig · 1 Runde stehen"
              : "✓ im blauen Bereich · 0 km/h wählen"
            : k == null
              ? "zum blauen Bereich fahren"
              : k > 0
                ? `noch ${k} ${k === 1 ? "Feld" : "Felder"} bis zum blauen Bereich`
                : `${-k} ${k === -1 ? "Feld" : "Felder"} zurück`,
          { size: 10, fill: "#2f6fc0", halo: 2.5 }
        );
      });
    drawFog(xs);
    fx = fx.filter(f => now - f.t0 < (f.life || 900));
    fx.forEach(f => {
      const p = Math.max(0, Math.min(1, (now - f.t0) / (f.life || 900)));
      if (f.type === "hup") {
        const g = el("g", { transform: `translate(${f.x} ${f.y}) scale(${reduce ? 1 : 1 + Math.sin(p * Math.PI) * 0.25})` }, gFx);
        el("ellipse", { rx: 24, ry: 12, fill: "#fff", stroke: "#cf2059", "stroke-width": 1.6 }, g);
        txt(g, 0, 4, "HUP!", { size: 12, fill: "#cf2059" });
      }
      if (f.type === "stars")
        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * Math.PI * 2,
            r = 8 + p * 28;
          txt(gFx, f.x + Math.cos(a) * r, f.y + Math.sin(a) * r, "★", { size: 10, fill: f.c }).setAttribute("opacity", 1 - p);
        }
      if (f.type === "text") txt(gFx, f.x, f.y - p * 10, f.t, { size: 11, fill: f.c, halo: 2.5 }).setAttribute("opacity", 1 - p * p);
    });
  }
  let { drawFog, sight } = makeStrasseSicht({
    get L() {
      return L;
    },
    get NET() {
      return NET;
    },
    get S() {
      return S;
    },
    get E() {
      return E;
    },
    get zoneOf() {
      return zoneOf;
    },
    get lvl() {
      return lvl;
    },
    get $() {
      return $;
    },
    get svg() {
      return svg;
    },
    get VB() {
      return VB;
    },
    get gFog() {
      return gFog;
    },
    get el() {
      return el;
    },
    get txt() {
      return txt;
    },
    get h() {
      return h;
    }
  });
  function soonWarn() {
    const c = L.start + round,
      list = (L.blocks || []).filter(b => b.from > c && b.from - c <= WARN);
    const dy = E.dynSoon(L, c, 3)
      .map(
        d =>
          `⚠ In ${d.at - c} ${d.at - c === 1 ? "Minute" : "Minuten"} (${E.fmtTime(d.at)}) kommt ${DYN_NAME[d.art]} bei Feld ${Math.round(d.x0 / FELD) + 1}${d.side ? (d.side > 0 ? ", untere Seite" : ", obere Seite") : ""}.`
      )
      .join(" ");
    if (!list.length) return dy;
    return (
      (dy ? dy + " " : "") +
      list
        .map(
          b =>
            `⚠ Achtung: In ${b.from - c} ${b.from - c === 1 ? "Minute" : "Minuten"} (${E.fmtTime(b.from)}) kommt ${b.art === "baustelle" ? "eine Baustelle" : b.art === "brand" ? "ein Brand" : "ein Unfall"} auf der ${b.side > 0 ? "unteren" : b.side < 0 ? "oberen" : "ganzen"} Strasse bei Feld ${Math.round(b.x0 / FELD) + 1}–${Math.round(b.x1 / FELD)}. Plant schon jetzt!`
        )
        .join(" ")
    );
  }
  function drawDyn() {
    const c = L.start + round;
    (L.dyn || []).forEach(d => {
      if (d.art === "fuss") {
        const t = E.topE(L, d.x),
          bt = E.botE(L, d.x);
        zebra(gBlk, d.x - 16, t + 1, d.x + 16, bt - 1, false);
      }
    });
    E.dynSoon(L, c, 3).forEach(d => {
      const xm = (d.x0 + d.x1) / 2,
        t = E.topE(L, xm);
      /* Klappbrücke: rot, wenn ein Fahrzeug, das jetzt auffährt oder schon darauf ist, bis zum Aufgehen nicht mehr herunterkommt */
      const late =
        d.art === "brücke" &&
        L.vehicles.some((v, i) => {
          if (S[i].gone || S[i].arrived) return false;
          const [a, b] = E.span(v, S[i].x),
            reach = v.t.max * FELD,
            n = d.at - c;
          const near = v.dir > 0 ? b + reach > d.x0 && a < d.x1 : a - reach < d.x1 && b > d.x0,
            need = v.dir > 0 ? d.x1 - a : b - d.x0;
          return near && need > reach * n;
        });
      warnMark(gBlk, xm, t - 14, late ? `${E.fmtTime(d.at)} · nicht mehr auffahren!` : `${E.fmtTime(d.at)} · noch ${d.at - c} Min.`, late);
    });
    E.dynState(L, c).forEach(o => {
      const t = E.topE(L, o.x),
        bt = E.botE(L, o.x),
        y = t + (bt - t) * o.f;
      if (o.art === "fuss") person(gBlk, o.x, y, o.down ? 0 : 180);
      else if (o.art === "fels") rock(gBlk, o.x, y, 0, (L.dyn[o.k] || {}).up ? -1 : 1);
      else if (o.art === "schiff") {
        if (o.open) {
          const t2 = Math.min(E.topE(L, o.x0), E.topE(L, o.x1)) - 2,
            b2 = Math.max(E.botE(L, o.x0), E.botE(L, o.x1)) + 2;
          openBridge(gBlk, o.x0 - 2, t2, o.x1 + 2, b2, true);
          txt(gBlk, (o.x0 + o.x1) / 2, t2 - 5, "Klappbrücke offen", { size: 9, fill: "#2f6fc0", halo: 2.4 });
        }
        const yy = t + (bt - t) * o.f;
        ship(gBlk, o.x, yy, 90);
      }
    });
  }
  let { drawBlocks } = makeStrasseSperren({
    get gBlk() {
      return gBlk;
    },
    get L() {
      return L;
    },
    get round() {
      return round;
    },
    get E() {
      return E;
    },
    get S() {
      return S;
    },
    get drawDyn() {
      return drawDyn;
    },
    get el() {
      return el;
    },
    get txt() {
      return txt;
    },
    get WARN() {
      return WARN;
    },
    get C() {
      return C;
    },
    get lookImage() {
      return lookImage;
    },
    get INK() {
      return INK;
    },
    get fmt() {
      return fmt;
    }
  });
  function loop(now) {
    requestAnimationFrame(loop);
    if (!L) return;
    if (anim && now - anim.t0 >= anim.dur) {
      const a = anim;
      anim = null;
      draw(now);
      a.done && a.done(now);
      if (!anim) NET.afterAnim();
      return;
    }
    if (anim || fx.length || L.vehicles.some(v => v.t.blau)) draw(now);
  }

  /* ---------- Zug ---------- */
  function go() {
    if (anim || finished) return;
    if (NET.go()) return;
    runMove(plan.slice(), planLn.slice());
  }
  function runMove(sp0, lp0) {
    if (anim || finished) return;
    const sp = sp0.slice(),
      lp = (lp0 || sp.map(() => 0)).slice(),
      res = E.simulate(L, S, sp, 10, round, lp);
    if (sp.some((s, i) => s !== 0 && !S[i].gone)) brum();
    const T = E.ticksOf(S, sp);
    anim = {
      sp,
      lp,
      lt: res.lt,
      T,
      tEnd: res.t,
      t0: performance.now(),
      dur: reduce ? 0 : Math.max(250, T * 330 * res.t),
      done: t => (res.fail ? failed(res, t, sp, lp) : success(sp, res, t, lp))
    };
    update();
  }
  function failed(res, now, sp, lp) {
    const ids = res.fail.ids,
      V = L.vehicles,
      fp = E.posAt(L, S, sp, res.t),
      fo = E.lanesAt(L, S, sp, res.t, lp, res.lt);
    const pos = ids.map(i => {
      const v = V[i];
      return { x: fp[i] - (v.dir * v.L) / 2, y: E.placeY(L, v, fp[i], fo[i]).y };
    });
    fx.push(
      {
        type: "hup",
        x: pos.reduce((a, p) => a + p.x, 0) / pos.length,
        y: pos.reduce((a, p) => a + p.y, 0) / pos.length - 20,
        t0: now,
        life: 1300
      },
      { type: "shake", ids, t0: now, life: 700 }
    );
    honk();
    errMark = { x: pos.reduce((a, p) => a + p.x, 0) / pos.length, y: pos.reduce((a, p) => a + p.y, 0) / pos.length };
    drawErr();
    const bk = res.fail.block,
      t =
        res.fail.type === "brücke"
          ? `Ups! Die Klappbrücke geht auf, und ${V[ids[0]].person} (${V[ids[0]].label}) steht noch darauf. Vor der Brücke auf die Uhr schauen.`
          : res.fail.type === "block" && bk.art === "brücke"
            ? `${V[ids[0]].person}: Die Klappbrücke ist offen, das Schiff fährt durch. Warten!`
            : res.fail.type === "block"
              ? `${V[ids[0]].person}: Hier ist gesperrt (${E.ARTN[bk.art]}). Warten oder auf der anderen Spur vorbei.`
              : res.fail.type === "road"
                ? `${V[ids[0]].person}: ${V[ids[0]].label} ist zu breit für diese Stelle.`
                : `Ups! Bei Schritt ${res.fail.tick} kommen ${V[ids[0]].label} (${V[ids[0]].person}) und ${V[ids[1]].label} (${V[ids[1]].person}) nicht aneinander vorbei.`;
    say(t + " Wessen Plan kann warten oder ausweichen? Die Runde wird zurückgesetzt.", "bad");
    const back = S.map(s => s.x);
    setTimeout(
      () => {
        anim = { from: fp, to: back, t0: performance.now(), dur: reduce ? 0 : 450, done: () => update() };
        update();
      },
      reduce ? 0 : 1100
    );
    update();
  }
  function success(sp, res, now, lp) {
    if (errMark) {
      errMark = null;
      drawErr();
    }
    history.push({ S: S.map(s => ({ ...s })), round, plan: plan.slice(), planLn: planLn.slice(), arrivedAt: arrivedAt.slice() });
    const before = S,
      clr0 = E.clearedMask(S);
    S = E.applyMove(L, S, sp, res.x1, lp, round);
    round++;
    planLn = S.map(s => s.ln || 0);
    const msgs = [];
    const m1 = E.clearedMask(S);
    (L.blocks || []).forEach(b => {
      if (m1 & (1 << b.id) && !(clr0 & (1 << b.id))) msgs.push(`${E.VT[b.need].n} war da. Die Strasse ist wieder frei.`);
    });
    S.forEach((s, i) => {
      const v = L.vehicles[i];
      if (s.stopIdx > before[i].stopIdx) {
        const st0 = v.stops[before[i].stopIdx];
        fx.push({
          type: "text",
          t: st0.deliver ? "Pizza ✓" : "Halt ✓",
          x: s.x - (v.dir * v.L) / 2,
          y: E.placeY(L, v, s.x).y - 22,
          c: pcol(v.pi),
          t0: now,
          life: 1300
        });
        msgs.push(st0.deliver ? `${v.person} hat die Pizza bei ${st0.name} abgegeben.` : `${v.person} hat an der Haltestelle gehalten.`);
      }
      if (s.arrived && !before[i].arrived) {
        arrivedAt[i] = L.start + round;
        fx.push({ type: "stars", x: s.x - (v.dir * v.L) / 2, y: E.placeY(L, v, s.x).y, c: pcol(v.pi), t0: now, life: 1100 });
        ding();
        msgs.push(
          `${v.person} ist ${v.to ? "in " + v.to + " " : ""}angekommen${v.deadline != null ? (arrivedAt[i] <= v.deadline ? ", rechtzeitig." : ", aber zu spät.") : "."}`
        );
      }
    });
    /* Frist knapp: Ton und Hinweis, einmal pro Fahrzeug */
    S.forEach((s, i) => {
      const v = L.vehicles[i];
      if (v.deadline == null || s.arrived || s.gone || knappW.has(i)) return;
      const left = v.deadline - (L.start + round),
        need = Math.ceil(Math.abs(v.goal - s.x) / (Math.max(1, v.t.max || 3) * E.FELD));
      if (left >= 0 && need >= left - 1) {
        knappW.add(i);
        fx.push({
          type: "text",
          t: "Frist knapp!",
          x: s.x - (v.dir * v.L) / 2,
          y: E.placeY(L, v, s.x).y - 26,
          c: "#cf2059",
          t0: now,
          life: 1700
        });
        tick();
      }
    });
    if (S.every(s => s.arrived)) {
      finished = true;
      setTimeout(fanfare, 380);
      if (MEINE) MEINE.forget(curText);
      const wd = L.vehicles.filter(v => v.deadline != null),
        met = wd.filter(v => arrivedAt[v.id] <= v.deadline).length,
        stars = wd.length ? Math.round((met / wd.length) * 3) : 3;
      SPUR.ende({ sterne: stars, max: 3, extra: { mitWunsch: wd.length, puenktlich: met } });
      /* Schluss: Ankunftszeiten aller und der schnellste Weg (Rückmeldung 29.11. und 10.12.2026) */
      const schnellHtml = erklaereText({
        art: "strasse",
        E,
        txt: curText,
        fz: L.vehicles.map((v, i) => ({ name: v.person || v.label, du: arrivedAt[i], wunsch: v.deadline })),
        fmt: E.fmtTime
      });
      endMsg = () => {
        say(
          `${"★".repeat(stars)}${"☆".repeat(3 - stars)}  ${met === wd.length ? "Alle Pläne haben geklappt." : `${met} von ${wd.length} Plänen haben geklappt.`} ${met === wd.length && L.outro ? L.outro : ""}`,
          "good",
          (lvl < LEVELS.length - 1 ? [["Nächstes Level", () => load(lvl + 1)]] : []).concat(
            [["Nochmals", () => load(lvl)]],
            NET.mode !== "player" && history.length > 1 ? [["▶ Wiederholung", replay]] : []
          )
        );
        anhaengen(schnellHtml, NET);
      };
      endMsg();
    } else {
      const w = soonWarn();
      say(
        msgs.concat(w ? [w] : []).join(" "),
        w ? "warn" : msgs.length ? "good" : ""
      );
    }
    update();
  }
  /* Wiederholung (gemeinsam mit der Kachelwelt, src/wiederholung.js) */
  let gTrail = null;
  RP = createReplay({
    history: () => history,
    busy: () => !!anim,
    snapshot: () => ({ S, round, plan, planLn, arrivedAt }),
    apply: f => {
      S = f.S;
      round = f.round;
      plan = f.plan;
      planLn = f.planLn;
      arrivedAt = f.arrivedAt;
      fx = [];
    },
    animTo: (f, ms, done) => {
      const from = S.map(s => s.x);
      S = f.S;
      round = f.round;
      plan = f.plan;
      planLn = f.planLn;
      arrivedAt = f.arrivedAt;
      anim = {
        from,
        to: S.map(s => s.x),
        t0: performance.now(),
        dur: reduce ? 0 : ms,
        done: () => {
          update();
          done();
        }
      };
      update();
    },
    finish: f => {
      anim = null;
      S = f.S;
      round = f.round;
      plan = f.plan;
      planLn = f.planLn;
      arrivedAt = f.arrivedAt;
      finished = rpEnde;
      fx = [];
      update();
      if (finished && endMsg) endMsg();
      else say("");
    },
    say: (t, k, b) => say(t, k, b),
    redraw: () => update(),
    positions: () => L.vehicles.map((v, i) => (S[i].gone ? null : [S[i].x - (v.dir * v.L) / 2, E.placeY(L, v, S[i].x, S[i].ln || 0).y])),
    drawTrail: P => {
      if (gTrail) gTrail.remove();
      gTrail = null;
      if (!P) return;
      gTrail = el("g", { class: "trail", "pointer-events": "none" }, gFx ? gFx.parentNode : document.getElementById("map"));
      P.forEach((pts, i) => {
        if (pts.length > 1)
          el(
            "polyline",
            {
              points: pts.map(p => p.map(n => n.toFixed(1)).join(",")).join(" "),
              fill: "none",
              stroke: pcol(L.vehicles[i].pi),
              "stroke-width": 3,
              "stroke-dasharray": "2 5",
              "stroke-linecap": "round",
              opacity: 0.7
            },
            gTrail
          );
      });
    }
  });
  /* auch mitten im Spiel: Während der Wiederholung ist «Los!» gesperrt, danach geht es am gleichen Ort weiter */
  let rpEnde = true;
  const replay = () => {
    if (anim || RP.running || !history.length) return;
    rpEnde = finished;
    finished = true;
    RP.start();
  };
  wiederholungImMenue(replay, () => !anim && !RP.running && history.length > 0 && NET.mode !== "player");
  function undo() {
    if (anim || (RP && RP.running) || !history.length) return;
    const hh = history.pop();
    S = hh.S;
    round = hh.round;
    plan = hh.plan;
    planLn = hh.planLn;
    arrivedAt = hh.arrivedAt;
    finished = false;
    fx = [];
    say("Eine Runde zurück.");
    update();
  }

  /* ---------- Ziehen, Zoom ---------- */
  function svgX(e) {
    const p = svg.createSVGPoint();
    p.x = e.clientX;
    p.y = e.clientY;
    return p.matrixTransform(svg.getScreenCTM().inverse()).x;
  }
  function startDrag(e, i) {
    if (anim || finished || S[i].gone || !NET.canCtl(i)) return;
    e.preventDefault();
    drag = { i };
    e.target.setPointerCapture(e.pointerId);
    moveDrag(e);
    e.target.onpointermove = moveDrag;
    e.target.onpointerup = e.target.onpointercancel = () => {
      drag = null;
      e.target.onpointermove = null;
      update();
    };
  }
  function moveDrag(e) {
    if (!drag) return;
    const i = drag.i,
      v = L.vehicles[i],
      raw = Math.round(((svgX(e) - S[i].x) * v.dir) / FELD),
      list = E.allowed(L, v, S[i], warned).list;
    let best = list[0];
    list.forEach(s => {
      if (Math.abs(s - raw) < Math.abs(best - raw)) best = s;
    });
    if (plan[i] !== best) {
      plan[i] = best;
      update();
      NET.plan(i);
    }
  }
  function setZoom(z) {
    zoom = Math.max(0.6, Math.min(3, z));
    svg.setAttribute("width", VB.w * zoom);
    svg.setAttribute("height", VB.h * zoom);
  }
  function fit() {
    const w = $("mapwrap").clientWidth - 6;
    setZoom(Math.max(1.1, Math.min(1.8, w / VB.w)));
  }

  $("go").onclick = go;
  $("undo").onclick = undo;
  $("restart").onclick = () => load(lvl);
  $("zoomIn").onclick = () => zoomKeep($("zoomIn"), $("mapwrap"), () => setZoom(zoom * 1.25));
  $("zoomOut").onclick = () => zoomKeep($("zoomOut"), $("mapwrap"), () => setZoom(zoom / 1.25));
  $("snd").onclick = () => {
    sound.on = !sound.on;
    $("snd").firstChild.textContent = sound.on ? "🔊" : "🔇";
  };
  $("bauslot").innerHTML = BAU_HTML;
  /* ---------- Baukasten (aus Version 1) ---------- */
  /* ---------- Baukasten ---------- */
  const baukasten = baukastenFn({
    get HIN() {
      return HIN;
    },
    get TPL() {
      return TPL;
    },
    get lvl() {
      return lvl;
    },
    set lvl(q) {
      lvl = q;
    },
    get say() {
      return say;
    },
    get SAM() {
      return SAM;
    },
    set SAM(q) {
      SAM = q;
    },
    get customs() {
      return customs;
    },
    set customs(q) {
      customs = q;
    },
    get saveCustoms() {
      return saveCustoms;
    },
    get saveRaw() {
      return saveRaw;
    },
    get KIND() {
      return KIND;
    },
    get curText() {
      return curText;
    },
    set curText(q) {
      curText = q;
    },
    get NB() {
      return NB;
    },
    get getText() {
      return getText;
    },
    get setText() {
      return setText;
    },
    get isCustom() {
      return isCustom;
    },
    get M() {
      return M;
    },
    set M(q) {
      M = q;
    },
    get undoS() {
      return undoS;
    },
    set undoS(q) {
      undoS = q;
    },
    get redoS() {
      return redoS;
    },
    set redoS(q) {
      redoS = q;
    },
    get lastText() {
      return lastText;
    },
    set lastText(q) {
      lastText = q;
    },
    get nav() {
      return nav;
    },
    get MEINE() {
      return MEINE;
    },
    set MEINE(q) {
      MEINE = q;
    },
    get load() {
      return load;
    }
  });
  MEINE = meine({
    kind: "strasse",
    sammlung: SAM,
    autor,
    edit: i => {
      load(i);
      if (BAU) BAU.edit();
    },
    customs: () => customs.map((t, k) => ({ i: NB + k, name: (t.match(/^name:\s*(.*)$/m) || [, "Level"])[1] })),
    load: i => load(i),
    rename: (i, n) => {
      customs[i - NB] = customs[i - NB].replace(/^name:.*$/m, "name: " + n.replace(/\n/g, " "));
      saveCustoms();
      nav();
      if (lvl === i) {
        $("lvname").textContent = n;
        curText = getText(i);
      }
    },
    del: i => {
      customs.splice(i - NB, 1);
      saveCustoms();
      nav();
      if (lvl >= i) load(Math.min(Math.max(NB, lvl - (lvl > i ? 1 : 0)), NB + customs.length - 1));
    },
    add: () => {
      if (BAU && !BAU.isOn()) BAU.toggle();
    },
    snapshot: () => G.snapshot(),
    apply: m => {
      G.apply(m, {});
      update();
    },
    busy: () => round > 0 && !finished,
    text: () => curText,
    share: i => teilenLevel("strasse", getText(i)),
    shareKarte: (id, n) => teilenKarte("strasse", id, n)
  });
  /* geteiltes Level aus dem QR-Code: zu «Meine» und gleich starten (erst nach dem Standard-Level) */
  GETEILT.fn = () => {
    GETEILT.fn = null;
    empfangen().then(r => {
      if (!r) return;
      if (r.karte) {
        if (SAM)
          SAM.play(r.karte).then(ok => {
            if (!ok) say("Die geteilte Karte lässt sich gerade nicht laden. Ist das Internet da?", "bad");
          });
        return;
      }
      const t = r.text;
      let k = customs.indexOf(t);
      if (k < 0) {
        customs.push(t);
        saveCustoms();
        nav();
        k = customs.length - 1;
      }
      load(NB + k);
      say("Geteiltes Level geladen. Es liegt jetzt auch bei «Meine».", "good");
    });
  };
  if (GETEILT.def) GETEILT.fn();

  makeStrasseCockpit({
    get CK() {
      return CK;
    },
    set CK(v) {
      CK = v;
    },
    get createCockpit() {
      return createCockpit;
    },
    get L() {
      return L;
    },
    get S() {
      return S;
    },
    get plan() {
      return plan;
    },
    get VB() {
      return VB;
    },
    get $() {
      return $;
    },
    get CK_BUILD() {
      return CK_BUILD;
    },
    get lvl() {
      return lvl;
    },
    get svg() {
      return svg;
    },
    get gGhost() {
      return gGhost;
    },
    get gVeh() {
      return gVeh;
    },
    get gBub() {
      return gBub;
    },
    get gFx() {
      return gFx;
    },
    get gHit() {
      return gHit;
    },
    get gFog() {
      return gFog;
    },
    get gBlk() {
      return gBlk;
    },
    get LAST_PRUNED() {
      return LAST_PRUNED;
    },
    get CK_TR() {
      return CK_TR;
    },
    get PLAN_R() {
      return PLAN_R;
    },
    get CK_PL() {
      return CK_PL;
    },
    get sendChat() {
      return sendChat;
    },
    get lookOf() {
      return lookOf;
    },
    get pcol() {
      return pcol;
    },
    get NET() {
      return NET;
    },
    get E() {
      return E;
    },
    get warned() {
      return warned;
    },
    get round() {
      return round;
    },
    get anim() {
      return anim;
    },
    get finished() {
      return finished;
    },
    get curPos() {
      return curPos;
    },
    get curOv() {
      return curOv;
    },
    get sight() {
      return sight;
    },
    get fx() {
      return fx;
    },
    get FELD() {
      return FELD;
    },
    get planOv() {
      return planOv;
    },
    get pathOk() {
      return pathOk;
    },
    get VIEWQ() {
      return VIEWQ;
    }
  });
  /* ---------- Bauen auf der Karte (Schritt 4) ---------- */
  let qmT = 0;
  BAU = attachStrasseBau(
    {
      E,
      HIN,
      M: () => M,
      L: () => L,
      svg: () => svg,
      vb: () => VB,
      commit: (r, n) => baukasten.commit(r, n),
      lvl: () => lvl,
      isCustom: i => isCustom(i),
      getText: i => getText(i),
      setText: (i, t) => setText(i, t),
      addCustom: t => {
        customs.push(t);
        saveCustoms();
        nav();
        return NB + customs.length - 1;
      },
      markCopy: i => {
        if (SAM && isCustom(i)) SAM.markCopy(i - NB);
      },
      copy: () => {
        customs.push(ohneKennung(getText(lvl)).replace(/^name: (.*)$/m, (m, n) => `name: ${n} (eigenes)`));
        saveCustoms();
        nav();
        load(NB + customs.length - 1);
      },
      load: (i, keep) => {
        load(i, keep);
        if (keep && L) {
          M = E.toModel(L);
          lastText = getText(i);
          $("lvtext").value = lastText;
          baukasten.buildBuilder();
        }
      },
      /* auch mit Fehlern (z. B. zwei Fahrzeuge am gleichen Start): sonst kommen Änderungen beim gemeinsamen Bauen nie an */
      model: t => {
        try {
          return E.toModel(E.parseLevel(t));
        } catch (e) {
          return null;
        }
      },
      restoreModel: j => {
        M = JSON.parse(j);
        baukasten.buildBuilder();
      },
      quickMap: () => {
        if (qmT) return;
        qmT = requestAnimationFrame(() => {
          qmT = 0;
          const P = E.parseLevel(E.toText(M));
          if (P.errors.length) return;
          L = P;
          S = E.newStates(L);
          plan = L.vehicles.map(() => 0);
          planLn = L.vehicles.map(() => 0);
          arrivedAt = L.vehicles.map(() => null);
          buildMap();
          draw(performance.now());
        });
      },
      openPanel: () => {
        $("bau").open = true;
        $("bau").scrollIntoView({ behavior: "smooth" });
      },
      addVia: o => baukasten.addVia(o),
      vehPanel: i => {
        $("bau").open = true;
        const v = $("vm" + i);
        if (v) setTimeout(() => v.closest(".vcard").scrollIntoView({ behavior: "smooth", block: "center" }), 60);
      },
      newEmpty: () => $("newLvl").click(),
      templates: () =>
        Array.from({ length: NB + customs.length }, (_, i) => [
          i,
          (getText(i).match(/^name:\s*(.*)$/m) || [, "Level " + (i + 1)])[1],
          isCustom(i) ? "Meine" : "Levels"
        ]),
      emptyText: () => TPL,
      newNamed: (name, tpl) => {
        let t = tpl == null ? TPL : getText(tpl);
        t = /^name:/m.test(t) ? t.replace(/^name:.*$/m, "name: " + name) : "name: " + name + "\n" + t;
        baukasten.newLevel(t);
      },
      say: (t, k, b) => say(t, k, b)
    },
    OPTS
  );
  BAU.start();
  NET.boot();
  requestAnimationFrame(loop);
  return { load };
}
