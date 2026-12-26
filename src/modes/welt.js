/* Spielart «Die Kachelwelt» (Version 2 und 4) auf dem neuen Zeichenstift.
   Erzeugt von tools/port-welt.py aus der bewährten Oberfläche; die Regeln kommen unverändert aus engine/welt.js. */
import { SPUR } from "../spur.js";
import { hash } from "../adresse.js";
import { auslagernListe, einlagernListe } from "../bildspeicher.js";
import { createReplay } from "../wiederholung.js";
import { makeFussBau } from "./fuss-bauen.js";
import { makeFuss, gewaehlterChip, waehleChip } from "./welt-fuss.js";
import { fussLevels } from "../levels/fuss-welt.js";
import { makeKarte } from "./welt-karte.js";
import { makeStrassenBild } from "./welt-strassen.js";
import { makeFehler } from "./welt-fehler.js";
import { makeDienst } from "./welt-dienst.js";
import { makeVerkehrBild } from "./welt-verkehr.js";
import { makeKartenbild, zweiFinger } from "./welt-kartenbild.js";
import { makeCockpitAnschluss } from "./welt-cockpit.js";
import { makeWelt3d } from "./welt-3d.js";
import * as E from "../engine/welt.js";
import { erklaereText, anhaengen } from "../schnellster.js";
import { verkehrStufe, naechste, knopfText, merke } from "../verkehr-stufe.js";
import { LEVELS, CUSTOM_TEMPLATE } from "../levels/welt.js";
import { teilenLevel, teilenKarte, empfangen } from "../teilen.js";
import { meine } from "../meine.js";
import { sammlung, autor, ohneKennung } from "../sammlung.js";
import { zebra, person, rock, ship, openBridge, warnMark, DYN_NAME, speech } from "../draw/dyn.js";
import * as CHAT from "../chat.js";
import { drawStadt } from "../draw/stadt.js";
import { pop as BPOP, closePop as BPOPX } from "../baunet.js";
import { pen, vehicleTop, PCOL, ROAD as ROADC, tree as penTree, place as penPlace } from "../draw/pen.js";
import {
  shell,
  levelSelect,
  miniVehicle as uiMini,
  zoomKeep,
  MELDE,
  honk,
  ding,
  brum,
  fanfare,
  uff,
  tick,
  sound as SND,
  uiAudio
} from "../ui.js";
import { createNet } from "../net.js";
import * as AU from "../engine/auftrag.js";
import { openCards } from "../levelcards.js";
import { LERN_WELT } from "../levels/lernpfad.js";
import { textWahl } from "../levels/auswahl.js";
import { createCockpit } from "../welt3d.js";
import { attachWeltBau, drawPics, picLines } from "../weltbau.js";
import {
  DIRDE,
  NS,
  C,
  readColors,
  pcol,
  pvar,
  el,
  put,
  h,
  esc,
  STREET_INFO,
  kindOf,
  R,
  scallop,
  gardenFence,
  VCACHE,
  drawVehicle,
  miniVehicle,
  AUSEL_ALL,
  T,
  HT,
  axisOf,
  halfAt,
  bayAt,
  freeBands,
  waterCurve,
  water,
  signStop,
  signYield,
  signPrio,
  signSpeed,
  armPoint,
  limit2,
  TYPN,
  atPlace,
  setMenu,
  npcWaiting,
  WHY_DE,
  GAUGE,
  drawTrack,
  andreas,
  crossingGeo,
  closedSpan,
  crossClosed2,
  SLOTSEL,
  drawBerg,
  blockOn,
  ARTN,
  WARN,
  sightBlock,
  shuffle,
  SIDE_DE,
  FORMS,
  ROT,
  rotArms,
  formOf,
  PLACE_CHOICES,
  timeOpts,
  tileSvg,
  BSTEPS,
  inPoly,
  mRailArms,
  rnd,
  chance,
  NAMES,
  WHY,
  STATIONS,
  HALTS,
  naiveOk,
  CK_PL,
  CK_TR,
  CK_SG,
  s3
} from "./welt-hilfen.js";
import { baukasten as baukastenFn } from "./welt-baukasten.js";
import { makePlan, pruneTrees, makePlatz } from "./platzplan.js";
import { lookImage, lookOf, ortLookOf } from "../draw/look.js";
import { showPruefen } from "../pruefen-ui.js";
import { bahnSicht as bahnSichtFn } from "./welt-bahn.js";
import { auftraege as auftraegeFn } from "./welt-auftraege.js";
const {
  trainRun,
  trainDep,
  blauFelder,
  blauZone,
  solve,
  newNpc,
  npcSpawn,
  npcPlan,
  npcApply,
  npcPos,
  npcActive,
  TILE,
  STREETS,
  VT,
  DIR,
  OPP,
  RIGHTOF,
  parseWorld,
  bodyAt,
  newStates,
  allowed,
  simulate,
  applyMove,
  rightOfWay,
  armKind,
  sample,
  lane,
  fmtTime,
  ticksOf,
  posAt,
  tileAt,
  lanesAt,
  obstF,
  INSEL,
  ENG,
  trainS,
  trainsAt,
  closedCrossings,
  railArms,
  clearedMask,
  clearsBlock,
  BUSW,
  moveDir,
  touch,
  widthAt,
  edgeKind
} = E;

const GETEILT = { fn: null, def: false };
export function start(root, OPTS) {
  const AUF = !!(OPTS && OPTS.auftrag);
  const BAUEN = !!(OPTS && OPTS.bauen);
  const ALLE = !!(OPTS && OPTS.alle); /* «Alles zusammen»: Levels mit allen Welten (src/levels/alle-welten.js) */
  const FUSS = !!(OPTS && OPTS.fuss); /* Welt «Zu Fuss»: "strecke" (Normal) oder "kachel" */
  const CLK = shell(
    root,
    (BAUEN ? "Gemeinsam bauen · " : "") +
      (ALLE
        ? "Alles zusammen · Kachel"
        : FUSS
          ? "Zu Fuss · " + (OPTS.fuss === "strecke" ? "Normal" : "Kachel")
          : "Strasse · Kachel" + (AUF ? " · Aufträge" : ""))
  );
  let FU = null; /* Leute zu Fuss (Test): src/modes/welt-fuss.js */
  document.getElementById("mapwrap").innerHTML =
    '<svg id="map" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Gezeichnete Kachelwelt"></svg>';
  document
    .getElementById("msg")
    .insertAdjacentHTML(
      "afterend",
      '<div class="fahrplan box" id="fahrplan" hidden></div>' + (AUF ? '<div class="auftraege box" id="auftraege"></div>' : "")
    );
  document.getElementById("extra").innerHTML = '<button id="trafficBtn" class="traffic" type="button">Verkehr: an</button>';
  document.getElementById("mapbox").insertAdjacentHTML("beforebegin", "");
  const stub = document.createElement("div");
  stub.hidden = true;
  stub.innerHTML =
    '<div id="menu" hidden></div><button id="menuBtn"></button><button id="menuClose"></button><button id="paper"></button><button id="gridBtn"></button><button id="kies"></button><form id="drawform"><input id="drawnames"></form><button id="drawclear"></button><button id="netrandom"></button><b id="clock"></b>';
  root.appendChild(stub);
  document.getElementById("bauslot").innerHTML =
    '<details class="box bau" id="ed">\n      <summary class="hand">Baukasten: Welt bauen</summary>\n      <div id="edlocked"><p class="hintline">Die eingebauten Welten bleiben, wie sie sind. Beginne eine neue, leere Welt oder kopiere diese.</p>\n        <div class="palette"><button type="button" onclick="document.getElementById(\'newLvl\').click()">+ Neue leere Welt</button><button type="button" id="copyLvl">Diese Welt als Vorlage kopieren</button></div></div>\n      <div id="edbox" data-step="1">\n        <div class="bausteps" id="bSteps" role="tablist"></div>\n        <div class="bauhead"><button type="button" id="undoB">↶ Rückgängig</button><button type="button" id="redoB">↷ Wiederholen</button><span class="sp"></span><button type="button" id="newLvl">+ Neue leere Welt</button><button type="button" id="randWorld">⚄ Zufallswelt</button><button type="button" id="delLvl">Welt löschen</button></div>\n        <section data-st="1">\n          <p class="hintline">Stufe 1: Auf der Karte malen, wo Strassen sind und wo Landschaft. Eine Kachel antippen: Form, Strassenart und Besonderes einstellen. Die Form der Strassen entsteht von selbst.</p>\n          <div class="frow"><span class="lab">Grösse</span><span class="step"><button type="button" id="bColsM" aria-label="schmaler">−</button><b id="bCols"></b><button type="button" id="bColsP" aria-label="breiter">+</button></span> breit\n            <span class="step"><button type="button" id="bRowsM" aria-label="weniger hoch">−</button><b id="bRows"></b><button type="button" id="bRowsP" aria-label="höher">+</button></span> hoch</div>\n        </section>\n        <section data-st="2"><p class="hintline">Stufe 1: Auf der Karte eine Kachel antippen. Hier stellst du Form, Strassenart und Besonderes ein. Mit «Strassenart malen» färbst du viele Kacheln auf einmal.</p></section>\n        <section data-st="3"><p class="hintline">Stufe 2: Orte an die Strassen setzen (auf der Karte), dann Fahrzeuge dazunehmen und sagen, wer von wo nach wo fährt und bis wann. Fahrzeuge auf der Karte antippen zum Ändern, ziehen zum Verschieben.</p></section>\n        <section data-st="4"><p class="hintline">Stufe 3 (freiwillig): Kreuzung antippen für Vortritt und Stopp-Tafeln. Wer sie weglässt, fährt mit Rechtsvortritt und den Tafeln, die das Spiel selbst setzt. Unten: Züge, Sperrungen und die Geschichte.</p></section>\n        <div class="insp" id="bInsp" data-st="2 3 4"></div>\n        <section data-st="3">\n          <h3>Orte und Haltestellen</h3>\n          <div class="rows" id="bPlaces"></div>\n          <h3>Fahrzeuge</h3>\n          <div class="palette" id="bVehPal"></div>\n          <div class="vlist" id="bVehs"></div>\n          <div id="bJobsBox" hidden><h3>Aufträge</h3><p class="meta">Jeder Auftrag führt von einem Ort zu einem anderen. Pizza fährt der Töff, Fahrgäste das Taxi, Pakete der Lastwagen. Aufträge ab der Startzeit hat das Fahrzeug schon am Anfang.</p><div class="palette"><button type="button" id="addJob">+ Auftrag</button> <label class="meta">Feierabend <select id="bFeier"></select></label></div><div class="vlist" id="bJobs"></div></div>\n          <h3>Linien (Bus, Tram)</h3>\n          <div class="palette"><button type="button" id="addLine">+ Linie</button></div>\n          <div class="vlist" id="bLines"></div>\n        </section>\n        <section data-st="4">\n          <div class="vlist" id="bTimes" hidden></div>\n          <h3>Züge</h3>\n          <p class="hintline">Ein Zug braucht ein Gleis von Kartenrand zu Kartenrand (Stufe 1).</p>\n          <div class="palette"><button type="button" id="addTrain">+ Zug</button></div>\n          <div class="vlist" id="bTrains"></div>\n          <h3>Automatischer Verkehr</h3>\n          <p class="hintline">Graue Fahrzeuge, die von selbst fahren: von Ort zu Ort, zufällig von Rand zu Rand oder im Kreis über Stationen.</p>\n          <div class="palette"><button type="button" id="addVk">+ Verkehr</button></div>\n          <div class="vlist" id="bVk"></div>\n          <h3>Geschichte</h3>\n          <div class="flevel">\n            <div class="frow"><label for="bName">Name</label><input id="bName"></div>\n            <div class="frow"><label for="bStart">Startzeit</label><select id="bStart"></select></div>\n            <div class="frow wide"><label for="bStory">Geschichte</label><textarea id="bStory" rows="3"></textarea></div>\n            <div class="frow wide"><label for="bOutro">Wenn alle Pläne klappen</label><textarea id="bOutro" rows="2"></textarea></div>\n          </div>\n          <details style="margin-top:14px;padding:0;background:none">\n            <summary style="font-size:18px">Für Profis: als Text bearbeiten oder weitergeben</summary>\n            <textarea id="lvtext" spellcheck="false" aria-label="Welt als Text"></textarea>\n            <div class="edrow"><button id="edtry">Text übernehmen</button><button id="edcopy">Text kopieren</button><span id="edstate" role="status"></span></div>\n          </details>\n        </section>\n      </div>\n      <ul id="ederr" hidden></ul>\n    </details>';
  let curText = "";
  MELDE.text = () => curText;
  let D3 = null; /* 3D-Ansicht der Realen Welt */
  let CKo = null,
    VIEWQ = null,
    BAU = null,
    gPics = null,
    MEINE = null,
    SAM = null;
  const G = {
    kind: AUF ? "auftrag" : FUSS ? (OPTS.fuss === "strecke" ? "fussn" : "fussk") : "welt",
    pfad: FUSS ? "fuss?form=" + OPTS.fuss : undefined,
    vehicles: () => (Wd ? Wd.vehicles : []),
    color: i => pcol(Wd.vehicles[i].pi),
    sig: () => lvl + "|" + curText + "|" + trafficOn + (trafficWenig ? "w" : ""),
    snapshot: () => ({
      name: Wd.name,
      lvl,
      text: curText,
      start: Wd.start,
      S,
      N: NST,
      lotse: Wd.lotse || null,
      tOn: trafficOn,
      tW: trafficWenig,
      plan,
      planLn,
      round,
      tries,
      finished,
      arrivedAt,
      warned,
      ...fuss().stand(),
      ...(AUF && JB ? { au: auftraege.auNet() } : {})
    }),
    apply(m, o = {}) {
      if (!m) return;
      if (m.text !== curText || (m.tOn !== false) !== trafficOn || !!m.tW !== trafficWenig) {
        const P = parseWorld(m.text);
        if (P.errors.length) return;
        Wd = P;
        trafficOn = m.tOn !== false;
        trafficWenig = !!m.tW;
        verkehrStufe(Wd, stufe());
        lvl = m.lvl;
        curText = m.text;
        $("lvname").textContent = Wd.name;
        $("story").textContent = Wd.story || "";
        $("story").hidden = !Wd.story;
        fuss().lade();
        buildMap();
        buildCards();
        fitZoom();
        trafficUi();
        if ($("lvsel")) $("lvsel").value = String(lvl);
      }
      const same = m.round === round && plan && plan.length === m.plan.length,
        keep = same ? plan.slice() : null,
        keepL = same ? planLn.slice() : null;
      bahnSicht.holdPos = bahnSicht.holdTr = holdOv = holdNpc = null;
      S = m.S;
      plan = m.plan.slice();
      planLn = (m.planLn || plan.map(() => 0)).slice();
      round = m.round;
      NST = m.N || newNpc(Wd);
      Wd.lotse = m.lotse || null;
      if (m.F) fuss().setze(m, null, same && !!o.keepMine);
      refreshNpc();
      tries = m.tries || 0;
      finished = !!m.finished;
      arrivedAt = m.arrivedAt || Wd.vehicles.map(() => null);
      warned = !!m.warned;
      history = [];
      if (keep && o.keepMine)
        plan.forEach((_, i) => {
          if (o.keepMine(i)) {
            plan[i] = keep[i];
            planLn[i] = keepL[i];
          }
        });
      if (AUF && m.au) {
        auftraege.auNetApply(m.au);
        buildMap();
        buildCards();
      }
      if (!same) fx = [];
      update();
    },
    setPlanRemote(i, v, ln) {
      if (!Wd.vehicles[i]) return;
      const list = allowed(Wd, Wd.vehicles[i], S[i], warned).list;
      plan[i] = list.includes(v) ? v : list.reduce((b, s) => (Math.abs(s - v) < Math.abs(b - v) ? s : b), list[0]);
      planLn[i] = ln || 0;
      update();
    },
    planOf: i => ({ v: plan[i], ln: planLn[i] }),
    planNow: () => ({ sp: plan.slice(), lp: planLn.slice(), fu: fuss().plaene() }),
    runMove(sp, lp, remote, fu) {
      if (anim || finished) return;
      if (remote) {
        plan = sp.slice();
        planLn = (lp || sp.map(() => 0)).slice();
        if (fu) fuss().allePlaene(fu);
      }
      runMove(sp, lp);
    },
    busy: () => !!anim,
    say: (t, k) => say(t, k),
    update: () => update(),
    loadDefault: () => {
      loadLevel(Math.max(0, OPTS && OPTS.erstes ? LV.findIndex(t => t.includes("name: " + OPTS.erstes)) : 0));
      GETEILT.def = true;
      if (GETEILT.fn) GETEILT.fn();
    },
    onView(v, r) {
      VIEWQ = [v, r];
      if (CKo) CKo.setView(v, r);
    },
    trafficOn: () => trafficOn,
    setTraffic(on) {
      trafficOn = on;
      trafficWenig = false;
      trafficUi();
      loadLevel(lvl);
    },
    /* drei Stufen: an, weniger, aus */
    trafficStufe: () => stufe(),
    setTrafficStufe(x) {
      trafficOn = x !== "aus";
      trafficWenig = x === "weniger";
      merke(x);
      trafficUi();
      loadLevel(lvl);
    },
    hasZentrale: () => AUF,
    take: (i, jid) => auftraege.auTake(i, jid),
    hasDienst: () => !!(Wd && Wd.traffic && Wd.traffic.length),
    /* Alles zusammen: Stellwerk, Tower, Kontrollschiff – die Spielleitung teilt sie zusätzlich zum Fahrzeug zu */
    rollen: () =>
      ALLE && Wd
        ? E.anlagenRollen(Wd).map(r => ({ key: r.key, label: `${r.icon} ${esc(r.name)} <span class="meta">(${esc(r.was)})</span>` }))
        : [],
    rollenHint: m =>
      `Du bist ${m.map(r => (ROLLEN.find(q => q.key === r.key) || { name: r.key }).name).join(" und ")}: Deine Karte ist unten. Danach «Bereit?».`,
    setLotse(l) {
      if (anim || finished) return;
      Wd.lotse = l;
      refreshNpc();
      update();
    },
    onDienst() {
      dienstUi();
    },
    ...(FUSS
      ? {
          ohneSicht: true,
          rollenLosen: true,
          rollen: () => (Wd ? fuss().rollen() : []),
          rollenHint: () => "Steuere deine Leute mit den Pfeilen zum Fähnchen. Danach «Bereit?».",
          worte: {
            hast: "Du bist dabei. Gleich gibt die Spielleitung den Start frei.",
            plane: "Mach deine Schritte, stell dein Tempo ein und drück auf „Bereit?“.",
            warte: "Warte, bis die Spielleitung dir jemanden zuteilt.",
            los: "Das Los hat Leute und Fahrzeuge verteilt."
          },
          da: k => (typeof k === "number" ? !!(S[k] && (S[k].arrived || S[k].gone)) : fuss().angekommen(+k.slice(4))),
          schritte: (rolle, p) => fuss().fern(+rolle.slice(4), p)
        }
      : {})
  };
  const NET = createNet(G);
  G.chat = (i, t) => CHAT.sayFrom(i, t);
  /* Wegwahl: an der nächsten Kreuzung einen anderen Weg nehmen */
  const RTC = {};
  function routeAlts(i) {
    const st = S[i],
      k = Wd.vehicles[i].route.goalS + "|" + st.s.toFixed(2) + "|" + round;
    if (RTC[i] && RTC[i].k === k) return RTC[i].a;
    const a = E.routeAlternatives(Wd, Wd.vehicles[i], st);
    RTC[i] = { k, a };
    return a;
  }
  function switchRoute(i, want) {
    const a = routeAlts(i),
      c = want ? a.find(q => q.d === want) : a[0];
    if (!c) return null;
    const v = Wd.vehicles[i];
    E.useRoute(v, c.route);
    delete RTC[i];
    say(
      `${v.person} biegt an der Kreuzung ${E.kachelName(c.at.x, c.at.y)} ${DIRDE[c.d]} ab${c.extra > 0 ? ` (Umweg: ${c.extra} Felder)` : c.extra < 0 ? ` (${-c.extra} Felder kürzer)` : ""}.`,
      "good"
    );
    update();
    return c.d;
  }
  G.anlage = (rolle, key) => tueAnlageHier(rolle, key);
  G.route = (i, d) => {
    switchRoute(i, d);
  };
  CHAT.onChange(() => {
    if (!anim) update();
  });
  const sendChat = (i, t) => {
    CHAT.sayFrom(i, t);
    NET.chat(i, t);
  };
  const canCtl = i => NET.canCtl(i),
    netUpdate = () => NET.update(),
    netPlan = i => NET.plan(i),
    netReady = () => NET.go(),
    netSend = m => {
      if (m && m.type === "warn") NET.warn();
    },
    netAfterAnim = () => NET.afterAnim(),
    renderNetPanel = () => {};
  const netBoot = () => NET.boot();
  const svg = document.getElementById("map");
  let rc = pen(svg);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  readColors();
  const $ = id => document.getElementById(id);
  let customs = [];
  /* Aufträge haben eine eigene Ablage für eigene Karten */
  const CK_KEY = AUF ? "av4-custom-auf" : FUSS ? "av4-custom-fuss" : "av4-custom",
    TPL_W = AUF ? CUSTOM_TEMPLATE.replace("Meine Welt", "Meine Aufträge") + "\nfeierabend: 9:00" : CUSTOM_TEMPLATE;
  try {
    const s = einlagernListe(JSON.parse(localStorage.getItem(CK_KEY) || "null"));
    if (Array.isArray(s))
      customs = s.filter(t => typeof t === "string" && t.trim() !== CUSTOM_TEMPLATE.trim() && t.trim() !== TPL_W.trim());
  } catch (e) {}
  const saveRaw = () => {
    try {
      localStorage.setItem(CK_KEY, JSON.stringify(auslagernListe(customs)));
    } catch (e) {}
  };
  /* anderes Fenster auf diesem Gerät hat die eigenen Karten geändert: Liste übernehmen */
  window.addEventListener("storage", ev => {
    if (ev.key !== CK_KEY || document.body.classList.contains("bauen")) return;
    try {
      const s = einlagernListe(JSON.parse(ev.newValue || "[]"));
      if (!Array.isArray(s)) return;
      customs.splice(0, customs.length, ...s.filter(t => typeof t === "string"));
      if (typeof buildNav === "function") buildNav();
      if (MEINE) MEINE.render();
    } catch (e) {}
  });
  const saveCustoms = () => {
    if (SAM) SAM.changed();
    try {
      localStorage.setItem(CK_KEY, JSON.stringify(auslagernListe(customs)));
    } catch (e) {
      try {
        say("Der Speicher dieses Browsers ist voll. Alte eigene Welten oder Zeichnungen löschen, oder die Welt als Text sichern.", "bad");
      } catch (x) {}
    }
  };
  /* nur die 5 gewählten Levels (src/levels/auswahl.js), neu nummeriert */
  const LV = AUF
    ? [AU.AUFTRAG_TEXT]
    : OPTS.fuss
      ? fussLevels(OPTS.fuss)
      : ALLE
        ? textWahl(LEVELS, "alle")
        : textWahl(LERN_WELT.concat(LEVELS), "welt").map((t, k) => t.replace(/^name: Seebach \d+:/m, `name: Seebach ${k + 1}:`));
  let fussText = LV[0]; /* «Zu Fuss»: die eigene Karte aus dem Baumodus (Level −1) */
  const NB = LV.length,
    getText = i => (i < 0 ? fussText : i < NB ? LV[i] : customs[i - NB]),
    setText = (i, t) => {
      if (i >= NB) {
        customs[i - NB] = t;
        saveCustoms();
        if (BAU) BAU.onSetText(i, t);
      }
    },
    isCustom = i => i >= NB;
  let karo = false;
  let showGrid = false;
  let JB = null;
  let RP = null,
    gTrail = null,
    endMsg = null;
  let lvl = 0,
    Wd,
    S,
    plan,
    warned = false,
    round = 0,
    tries = 0,
    history = [],
    finished = false,
    anim = null,
    fx = [],
    zoom = 1,
    sound = true,
    dirty = true,
    VB,
    drag = null,
    lastBoil = 0,
    arrivedAt = [],
    planLn = [],
    holdOv = null;
  let gPlan,
    gGhost,
    gVeh,
    gFx,
    gHit,
    gTop,
    gBlk,
    gFog,
    gNpc,
    gNpcG,
    gUeber = null,
    gVehO = null /* Fahrzeuge auf Brücken und in der Luft (Ebenen) */,
    hits = [];
  let NST = [],
    NP = { sp: [], why: [], T: 0 },
    holdNpc = null,
    trafficOn = !!OPTS.verkehr || AUF || FUSS,
    trafficWenig = !AUF && !FUSS && !!OPTS.verkehrWenig;
  const stufe = () => (!trafficOn ? "aus" : trafficWenig ? "weniger" : "an");
  function refreshNpc() {
    Wd.fussSperren = fuss().wartend();
    NP = npcPlan(Wd, S, NST, round);
    Wd.fussSperren = null;
    Wd._npcT = NP.T;
  }
  const audio = () => uiAudio();
  const knappW = new Set();
  /* Beinahe-Unfall: Zwei Fahrzeuge aus verschiedenen Richtungen kommen sich während der Fahrt sehr nahe */
  /* Ausfahrt aus dem Parkplatz: im ersten Teil der Runde vom Feld auf die Strasse, dann weiter auf dem Weg */
  /* Anschrift auf der Karte, damit man sieht, wer wer ist. Art: "schild" (Name auf dem Dach), "fahne" (Fähnchen darüber), "punkt" (Anfangsbuchstabe), "aus" */
  let gLab = null;
  const labPlatz = makePlatz(); /* Fähnchen dieses Bildes: neue weichen den schon gesetzten und den Orten aus */
  /* Fracht und Reisende: Abzeichen auf dem Fahrzeug, das sie gerade trägt (bzw. wartend beim nächsten Fahrer) */
  function frachtBadge(i, B, dx) {
    (Wd.fracht || []).forEach((f, k) => {
      if (!f.kette || !f.kette.length) return;
      const o = E.frachtOrt(Wd, S, k);
      if (o.fertig || o.bei !== i) return;
      const g = el("g", { transform: `translate(${(B.cx + (dx || 0)).toFixed(1)},${B.cy.toFixed(1)})`, "pointer-events": "none" }, gFx);
      el("circle", { r: 11, fill: "#fff8e1", stroke: "#b26a00", "stroke-width": 2 }, g);
      el("text", { y: 5, "text-anchor": "middle", "font-size": 13 }, g).textContent = f.icon;
    });
  }
  function frachtText(i) {
    const out = [];
    (Wd.fracht || []).forEach((f, k) => {
      if (!f.kette || !f.kette.includes(i)) return;
      const o = E.frachtOrt(Wd, S, k),
        pos = f.kette.indexOf(i),
        nach = f.kette[pos + 1];
      if (o.fertig) {
        if (pos === f.kette.length - 1) out.push(`${f.icon} ${f.name} ist am Ziel.`);
      } else if (o.bei === i)
        out.push(
          nach != null
            ? `${f.icon} ${f.name} ist an Bord. Am Ziel übernimmt ${Wd.vehicles[nach].person}.`
            : `${f.icon} ${f.name} ist an Bord: letzte Etappe!`
        );
    });
    return out.join(" ");
  }
  function vehLabel(v, B, dx) {
    let art = "schild";
    try {
      art = window.__fzlab || localStorage.getItem("av-fz-label") || "fahne";
    } catch (e) {}
    if (art === "aus") return;
    if (!gLab || !gLab.isConnected) {
      gLab = el("g", { class: "vlab", "pointer-events": "none" }, gFx.parentNode);
    }
    if (gLab.nextSibling !== gFx) gFx.parentNode.insertBefore(gLab, gFx);
    const c = pcol(v.pi),
      name = String(v.person || "").trim() || "?";
    if (art === "punkt") {
      const g = el("g", { transform: `translate(${(B.cx + (dx || 0)).toFixed(1)},${B.cy.toFixed(1)})` }, gLab);
      el("circle", { r: 6.6, fill: c, stroke: C.paper, "stroke-width": 1.6 }, g);
      el("text", { y: 3.4, "text-anchor": "middle", "font-size": 9.5, "font-weight": 700, fill: "#fff", class: "hand" }, g).textContent =
        name[0].toUpperCase();
      return;
    }
    if (art === "fahne") {
      /* über dem Fahrzeug; fährt es nach oben, darunter (dort steht vorne «zieh mich» bzw. das Tempo) */
      let up = B.ay < -0.6;
      const off0 = Math.max(v.W, 14) / 2 + (up ? Math.max(0, v.L / 2 - v.W / 2) : 0) + 15,
        x = B.cx + (dx || 0),
        fs = 10,
        w = name.length * fs * 0.5 + 10,
        box = yy => ({ x: x - w / 2, y: yy - 7, w, h: 14 }),
        frei = (yy, auchOrte) => labPlatz.free(box(yy), null, 1.5) && (!auchOrte || platz.free(box(yy), ["ort", "bild"])),
        cands = [
          [up, 0],
          [up, 15],
          [up, 30],
          [!up, 0],
          [!up, 15]
        ].map(([u, extra]) => [u, u ? B.cy + off0 + extra : B.cy - off0 - extra]);
      /* erst die gewohnte Seite, dann weiter weg, dann die andere Seite; am liebsten nicht über einem Ort, sicher nicht über einem anderen Fähnchen */
      let y = up ? B.cy + off0 : B.cy - off0;
      const best = cands.find(([, yy]) => frei(yy, true)) || cands.find(([, yy]) => frei(yy, false));
      if (best) [up, y] = best;
      labPlatz.reserve(box(y), "fahne");
      const g = el("g", {}, gLab);
      el("line", { x1: x, y1: up ? y - 6 : y + 6, x2: x, y2: up ? B.cy + 2 : B.cy - 2, stroke: c, "stroke-width": 1.3 }, g);
      el("rect", { x: x - w / 2, y: y - 7, width: w, height: 13, rx: 6.5, fill: C.paper, stroke: c, "stroke-width": 1.4 }, g);
      el("text", { x, y: y + 3.3, "text-anchor": "middle", "font-size": fs, fill: c, class: "hand" }, g).textContent = name;
      return;
    }
    let a = (Math.atan2(B.ay, B.ax) * 180) / Math.PI;
    if (a > 90) a -= 180;
    if (a < -90) a += 180;
    const fs = Math.max(6, Math.min(9, (v.L - 8) / (name.length * 0.5 + 0.6))),
      w = name.length * fs * 0.5 + 6,
      h = fs + 3;
    const g = el("g", { transform: `translate(${(B.cx + (dx || 0)).toFixed(1)},${B.cy.toFixed(1)}) rotate(${a.toFixed(1)})` }, gLab);
    el("rect", { x: -w / 2, y: -h / 2, width: w, height: h, rx: 2.5, fill: "#fffdf6", stroke: c, "stroke-width": 1.1, opacity: 0.95 }, g);
    el("text", { y: fs * 0.36, "text-anchor": "middle", "font-size": fs.toFixed(1), fill: "#222", class: "hand" }, g).textContent = name;
  }
  function lotLeave(i, si) {
    if (!(S[i] && S[i].lot && anim && anim.sp && anim.sp[i] > 0)) return null;
    const sp = anim.sp[i],
      f = Math.max(0, Math.min(1, (si - S[i].s) / sp));
    return { f, s: S[i].s + sp * Math.max(0, (f - 0.4) / 0.6) };
  }
  function lotPose(i, f) {
    const v = Wd.vehicles[i],
      q = bahnSicht.parkSlot(i);
    if (!q) return null;
    const t = Wd.tiles[v.lotTile];
    if (!t) return null;
    const mx = t.x * T + HT,
      my = t.y * T + HT,
      a0 = q.ang === 0 ? (q.cx < mx ? 0 : Math.PI) : q.cy < my ? Math.PI / 2 : -Math.PI / 2,
      B0 = bodyAt(v, S[i].s, 0),
      a1 = Math.atan2(B0.ay, B0.ax);
    let da = a1 - a0;
    while (da > Math.PI) da -= 2 * Math.PI;
    while (da < -Math.PI) da += 2 * Math.PI;
    const g = Math.min(1, f / 0.4),
      e = g * g * (3 - 2 * g);
    return { x: q.cx + (B0.cx - q.cx) * e, y: q.cy + (B0.cy - q.cy) * e, a: a0 + da * e };
  }
  /* Einfahrt in den Parkplatz: Hält das Fahrzeug in dieser Runde am Ziel beim Parkplatz, fährt es im letzten Teil sichtbar ins Feld
     (Spiegelbild der Ausfahrt) statt am Schluss hinüberzuspringen. */
  function lotEnter(i) {
    const v = Wd.vehicles[i];
    if (!(v.park && S[i] && !S[i].gone && !S[i].lot && anim && anim.sp && anim.sp[i] > 0)) return null;
    const tE = anim.tEnd != null ? anim.tEnd : 1;
    if (anim.parkEnd == null) anim.parkEnd = posAt(Wd, S, anim.sp, tE, round);
    const sEnd = anim.parkEnd[i];
    if (!(sEnd >= v.goal - 1e-6) || sEnd <= S[i].s) return null; /* kommt in dieser Runde nicht an */
    /* wann (Anteil der Runde) ist es am Ziel? Fürs Einparken bleibt mindestens 40 % der Runde */
    if (!anim.parkArr) anim.parkArr = {};
    if (anim.parkArr[i] == null) {
      let pa = 1;
      for (let q = 1; q <= 50; q++)
        if (posAt(Wd, S, anim.sp, (q / 50) * tE, round)[i] >= sEnd - 1e-6) {
          pa = q / 50;
          break;
        }
      anim.parkArr[i] = pa;
    }
    const pArr = anim.parkArr[i],
      pS = Math.min(pArr, 0.6),
      p = anim.dur ? Math.min(1, (performance.now() - anim.t0) / anim.dur) : 1;
    if (p < pS) return { park: false, s: posAt(Wd, S, anim.sp, (p / pS) * pArr * tE, round)[i], sEnd };
    return { park: true, g: (p - pS) / Math.max(1e-6, 1 - pS), s: sEnd, sEnd };
  }
  /* Blickrichtung eines eingeparkten Fahrzeugs: Schnauze voran im Feld (wie es hineingefahren ist) */
  function parkInAng(i) {
    const v = Wd.vehicles[i],
      q = bahnSicht.parkSlot(i),
      P = Wd.places[v.to];
    if (!q || !P) return null;
    const mx = (P.x + DIR[P.side][0]) * T + HT,
      my = (P.y + DIR[P.side][1]) * T + HT;
    return q.ang === 0 ? (q.cx < mx ? Math.PI : 0) : q.cy < my ? -Math.PI / 2 : Math.PI / 2;
  }
  function lotEnterPose(i, g, sEnd) {
    const v = Wd.vehicles[i],
      q = bahnSicht.parkSlot(i),
      P = Wd.places[v.to];
    if (!q || !P) return null;
    const [dx, dy] = DIR[P.side],
      mx = (P.x + dx) * T + HT,
      my = (P.y + dy) * T + HT,
      B0 = bodyAt(v, sEnd, 0),
      /* Weg: von der Strasse zur Einfahrt am Rand des Parkplatzes, durch die Gasse bis auf die Höhe des Felds, dann hinein */
      E = [mx - dx * HT, my - dy * HT],
      M = dx ? [q.cx, my] : [mx, q.cy],
      pts = [[B0.cx, B0.cy], E, M, [q.cx, q.cy]],
      seg = pts.slice(1).map((p, k) => Math.hypot(p[0] - pts[k][0], p[1] - pts[k][1])),
      tot = seg.reduce((a, b) => a + b, 0) || 1;
    const at = u => {
      let d = Math.max(0, Math.min(1, u)) * tot;
      for (let k = 0; k < seg.length; k++) {
        if (d <= seg[k] || k === seg.length - 1) {
          const f = seg[k] ? Math.min(1, d / seg[k]) : 1;
          return [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f];
        }
        d -= seg[k];
      }
      return pts[3];
    };
    const e = g * g * (3 - 2 * g),
      p0 = at(e),
      p1 = at(Math.min(1, e + 0.12)),
      p2 = e + 0.12 > 1 ? at(1 - 0.12) : p0,
      dir = Math.atan2(p1[1] - (e + 0.12 > 1 ? p2[1] : p0[1]), p1[0] - (e + 0.12 > 1 ? p2[0] : p0[0])),
      a0 = Math.atan2(B0.ay, B0.ax);
    let da = dir - a0;
    while (da > Math.PI) da -= 2 * Math.PI;
    while (da < -Math.PI) da += 2 * Math.PI;
    return { x: p0[0], y: p0[1], a: a0 + da * Math.min(1, e / 0.15) };
  }
  function nearMiss(before, sp, lp, res) {
    const V = Wd.vehicles,
      mv = V.map((v, i) => sp[i] !== 0 && !before[i].gone && !before[i].lot);
    if (mv.filter(Boolean).length < 2) return null;
    const pts = B => (B.polys || [B.poly]).flat();
    let best = null;
    for (let q = 1; q <= 8; q++) {
      const t = (q / 8) * res.t,
        fp = posAt(Wd, before, sp, t, round),
        fo = lanesAt(Wd, before, sp, t, round, lp, res.lt),
        Bs = V.map((v, i) => (mv[i] ? bodyAt(v, fp[i], fo[i]) : null));
      for (let i = 0; i < V.length; i++)
        for (let j = i + 1; j < V.length; j++) {
          const A = Bs[i],
            B = Bs[j];
          if (!A || !B || Math.abs(A.ax * B.ax + A.ay * B.ay) > 0.6) continue;
          let g = 1e9;
          const pa = pts(A),
            pb = pts(B);
          for (const a of pa)
            for (const b of pb) {
              const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
              if (d < g) g = d;
            }
          if (g < 9 && (!best || g < best.g)) best = { g, x: (A.cx + B.cx) / 2, y: (A.cy + B.cy) / 2, i, j };
        }
    }
    return best;
  }

  /* ---------- Zeichnen: Hilfen ---------- */
  let seedN = 1;
  const sd = () => seedN++;
  const P = x => ({ stroke: C.pencil, strokeWidth: 1, roughness: 0.3, bowing: 0.35, seed: sd(), ...x });
  const PF = x => P({ fill: C.light, fillStyle: "hachure", hachureGap: 2.4, fillWeight: 1.2, ...x });
  function win(g, x, y, w, hh) {
    R(rc.rectangle(x, y, w, hh, P()), g);
    R(rc.line(x + w / 2, y, x + w / 2, y + hh, P({ strokeWidth: 0.4 })), g);
    R(rc.line(x, y + hh / 2, x + w, y + hh / 2, P({ strokeWidth: 0.4 })), g);
  }
  function fence(g, x0, x1, y) {
    R(rc.line(x0, y - 4, x1, y - 4, P({ strokeWidth: 0.4 })), g);
    for (let x = x0; x <= x1; x += 5) R(rc.line(x, y, x, y - 6, P({ strokeWidth: 0.4 })), g);
  }
  /* Orte von oben gesehen. Box 100 x 60 ab (x,y). up=true: Strasse liegt oberhalb der Box */
  function hipRoof(g, x, y, w, hh, face) {
    R(rc.rectangle(x, y, w, hh, P({ fill: C.paper, fillStyle: "solid" })), g);
    const m = hh / 2,
      a = [x + m, y + m],
      b = [x + w - m, y + m];
    R(rc.line(a[0], a[1], b[0], b[1], P()), g);
    [
      [x, y, a],
      [x, y + hh, a],
      [x + w, y, b],
      [x + w, y + hh, b]
    ].forEach(([px, py, q]) => R(rc.line(px, py, q[0], q[1], P({ strokeWidth: 0.45 })), g));
    const pts =
      face === "down"
        ? [
            [x, y + hh],
            [a[0], a[1]],
            [b[0], b[1]],
            [x + w, y + hh]
          ]
        : [
            [x, y],
            [a[0], a[1]],
            [b[0], b[1]],
            [x + w, y]
          ];
    R(rc.polygon(pts, PF({ stroke: "none", hachureAngle: 0, hachureGap: 2.2 })), g);
  }
  function pathTo(g, cx, from, to) {
    R(rc.line(cx - 4, from, cx - 4, to, P({ strokeWidth: 0.45 })), g);
    R(rc.line(cx + 4, from, cx + 4, to, P({ strokeWidth: 0.45 })), g);
    for (let yy = Math.min(from, to) + 4; yy < Math.max(from, to); yy += 5) R(rc.line(cx - 4, yy, cx + 4, yy, P({ strokeWidth: 0.3 })), g);
  }
  function drawPlace(g, kind, x, y, up) {
    penPlace(g, kind, x, y, up);
  }
  function tree(g, x, cy, kind, s) {
    penTree(g, x, cy, s || 1, kind === 1 ? 1 : 0);
  }
  /* ---------- Fahrzeuge ---------- */

  /* ---------- Mini-Fahrzeug ---------- */
  /* ---------- Welt laden ---------- */
  /* Aufträge: Auswahl der Fahrzeuge und Aufträge (bleibt im Browser gespeichert) */
  let auSel = AUSEL_ALL;
  try {
    const q = JSON.parse(localStorage.getItem("av-auftrag-wahl") || "null");
    if (q && Array.isArray(q.typen) && q.typen.length) auSel = q;
  } catch (e) {}
  const levelText = i => (AUF ? AU.filterText(getText(i), auSel) : getText(i));
  /* Leute zu Fuss: erst anlegen, wenn die Karte da ist */
  const fuss = () =>
    FU ||
    (FU = makeFuss({
      E,
      get Wd() {
        return Wd;
      },
      get S() {
        return S;
      },
      get NST() {
        return NST;
      },
      get NP() {
        return NP;
      },
      get anim() {
        return anim;
      },
      get finished() {
        return finished;
      },
      get round() {
        return round;
      },
      get svg() {
        return svg;
      },
      set dirty(q) {
        dirty = q;
      },
      /* für die 3D-Ansicht: Lage der eigenen und der grauen Fahrzeuge, Vorschau der Runde */
      drei: {
        farbe: i => pcol(Wd.vehicles[i].pi),
        eigene(now) {
          const ss = curPos(now),
            ovs = curOv(now),
            faehrt = i => anim && anim.sp && anim.sp[i];
          return Wd.vehicles.map((v, i) => ((S[i].gone || S[i].lot) && !faehrt(i) ? null : bodyAt(v, ss[i], ovs[i])));
        },
        graue(now) {
          const ns = curNpc(now);
          return (Wd.traffic || []).map((v, i) => (npcActive(NST[i]) ? bodyAt(v, ns[i]) : null));
        },
        geister: () =>
          Wd.vehicles.map((v, i) =>
            S[i].gone || S[i].lot || !plan[i] ? null : { ...bodyAt(v, S[i].s + plan[i], planOv(i)), ok: pathOk(i, plan[i]) }
          ),
        gewaehlt: gewaehlterChip,
        waehle: waehleChip
      },
      go: () => go(),
      netz: {
        eigen: i => NET.eigeneRolle("fuss" + i),
        wer: i => NET.rolleName("fuss" + i),
        get modus() {
          return NET.mode;
        },
        get laeuft() {
          return NET.started;
        },
        sende: (i, p) => NET.schritte("fuss" + i, p)
      }
    }));
  /* Baumodus «Zu Fuss»: zeichnet auf der gleichen Karte */
  let FB = null,
    fussVorher = 0;
  const fussBau = () =>
    FB ||
    (FB = makeFussBau({
      E,
      form: OPTS.fuss,
      svg,
      vorlage: () => getText(lvl < 0 ? fussVorher : lvl),
      zeige(t, spielen) {
        if (lvl >= 0) fussVorher = lvl;
        fussText = t;
        loadLevel(-1, !spielen);
      },
      zurueck: () => loadLevel(fussVorher)
    }));
  function loadLevel(i, keep) {
    if (i >= 0 && FB && FB.an()) return false; /* beim Bauen lädt nichts anderes dazwischen */
    if (MEINE && !keep && i !== lvl) MEINE.autosave();
    const P = parseWorld(levelText(i));
    showErrors(P.errors);
    lvl = i;
    curText = getText(i);
    if (!keep) $("lvtext").value = getText(i);
    if ($("lvsel")) $("lvsel").value = String(i);
    baukasten.syncBuilder(P, keep);
    if (P.errors.length) {
      say("In dieser Welt passt noch etwas nicht. Im Bau-Modus (✎ Bauen) steht, was.", "bad");
      return false;
    }
    if (RP) RP.reset();
    endMsg = null;
    bahnSicht.holdPos = bahnSicht.holdTr = holdOv = holdNpc = null;
    knappW.clear();
    Wd = P;
    verkehrStufe(Wd, stufe());
    S = newStates(Wd);
    round = 0;
    fuss().lade();
    if (Wd.errors.length) {
      showErrors(Wd.errors);
      say("In dieser Welt passt noch etwas nicht. Im Bau-Modus (✎ Bauen) steht, was.", "bad");
    }
    NST = npcSpawn(Wd, S, newNpc(Wd), Wd.start);
    refreshNpc();
    plan = Wd.vehicles.map(() => 0);
    planLn = Wd.vehicles.map(() => 0);
    warned = false;
    round = 0;
    tries = 0;
    history = [];
    finished = false;
    anim = null;
    fx = [];
    arrivedAt = Wd.vehicles.map(() => null);
    if (AUF) {
      JB = AU.newJobs(Wd, auftraege.auUntil(), auSel);
      AU.prepare(Wd, JB);
      S = S.map((q, k) => (Wd.vehicles[k].job == null ? { ...q, arrived: true } : q));
    }
    $("lvname").textContent = Wd.name;
    $("story").textContent = Wd.story || "";
    $("story").hidden = !Wd.story;
    buildMap();
    /* Karten mit Ebenen (Tunnel, Brücken): nur Draufsicht, ausser beim Quartierplan */
    const nurOben = mitEbenen() && (!Wd.haeuser || !window.WebGL2RenderingContext);
    document.body.classList.toggle("nurdrauf", nurOben);
    if (nurOben && CKo) CKo.setView("draufsicht");
    if (D3) D3.neu();
    buildCards();
    if (typeof drawDrivers === "function") drawDrivers();
    if (keep) setZoom(zoom);
    else fitZoom();
    say("");
    update();
    if (MEINE && !keep && !AUF) MEINE.offer();
    return true;
  }

  /* ---------- Kacheln zeichnen ---------- */
  let hash = (x, y, k) => {
    let h = (x * 73856093) ^ (y * 19349663) ^ (k * 83492791);
    h = (h ^ (h >>> 13)) * 1274126177;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const { drawRoad } = makeStrassenBild({
    get Wd() {
      return Wd;
    },
    get T() {
      return T;
    },
    get STREETS() {
      return STREETS;
    },
    get axisOf() {
      return axisOf;
    },
    get BUSW() {
      return BUSW;
    },
    get halfAt() {
      return halfAt;
    },
    get INSEL() {
      return INSEL;
    },
    get obstF() {
      return obstF;
    },
    get bayAt() {
      return bayAt;
    },
    get HT() {
      return HT;
    },
    get el() {
      return el;
    },
    get ROADC() {
      return ROADC;
    },
    get C() {
      return C;
    },
    get hash() {
      return hash;
    },
    get ENG() {
      return ENG;
    },
    get DIR() {
      return DIR;
    },
    get armKind() {
      return armKind;
    },
    get tree() {
      return tree;
    }
  });
  /* Wasser in der Kurve: Viertelkreis um die Ecke zwischen den zwei Seiten (z.B. «NE») */
  let gLot = null;
  let placedBands = new Set(),
    usedTiles = new Set(),
    platz = makePlatz() /* was auf der Karte steht: Orte, Bilder; neu bei jedem Zeichnen */,
    LAST_PRUNED = 0,
    PLAN_R = null;
  const inOrt = (x, y) => platz.near(x, y, 12, ["ort"]);
  const kartenbild = makeKartenbild($("mapwrap"), svg);
  let { buildMap } = makeKarte({
    get kartenbild() {
      return kartenbild;
    },
    fussEbenen: g => fuss().ebenen(g),
    fussKarte: (g, teil) => fuss().karte(g, teil),
    get AUF() {
      return AUF;
    },
    get JB() {
      return JB;
    },
    get SX() {
      return S;
    },
    get AU() {
      return AU;
    },
    get MASSE() {
      return E.MASSE;
    },
    get VCACHE() {
      return VCACHE;
    },
    get readColors() {
      return readColors;
    },
    get seedN() {
      return seedN;
    },
    set seedN(v) {
      seedN = v;
    },
    get placedBands() {
      return placedBands;
    },
    set placedBands(v) {
      placedBands = v;
    },
    get usedTiles() {
      return usedTiles;
    },
    set usedTiles(v) {
      usedTiles = v;
    },
    get platz() {
      return platz;
    },
    get VB() {
      return VB;
    },
    set VB(v) {
      VB = v;
    },
    get Wd() {
      return Wd;
    },
    get T() {
      return T;
    },
    get svg() {
      return svg;
    },
    get el() {
      return el;
    },
    get C() {
      return C;
    },
    get karo() {
      return karo;
    },
    get gLot() {
      return gLot;
    },
    set gLot(v) {
      gLot = v;
    },
    get showGrid() {
      return showGrid;
    },
    get water() {
      return water;
    },
    get STREETS() {
      return STREETS;
    },
    get axisOf() {
      return axisOf;
    },
    get drawRoad() {
      return drawRoad;
    },
    get tileAt() {
      return tileAt;
    },
    get DIR() {
      return DIR;
    },
    get OPP() {
      return OPP;
    },
    get E() {
      return E;
    },
    get HT() {
      return HT;
    },
    get bahnSicht() {
      return bahnSicht;
    },
    get say() {
      return say;
    },
    get STREET_INFO() {
      return STREET_INFO;
    },
    get freeBands() {
      return freeBands;
    },
    get ortLookOf() {
      return ortLookOf;
    },
    get lookImage() {
      return lookImage;
    },
    get CK_PL() {
      return CK_PL;
    },
    get drawPlace() {
      return drawPlace;
    },
    get kindOf() {
      return kindOf;
    },
    get RIGHTOF() {
      return RIGHTOF;
    },
    get moveDir() {
      return moveDir;
    },
    get limit2() {
      return limit2;
    },
    get armKind() {
      return armKind;
    },
    get armPoint() {
      return armPoint;
    },
    get signStop() {
      return signStop;
    },
    get s3() {
      return s3;
    },
    get signYield() {
      return signYield;
    },
    get signPrio() {
      return signPrio;
    },
    get signSpeed() {
      return signSpeed;
    },
    get hash() {
      return hash;
    },
    get tree() {
      return tree;
    },
    get drawBerg() {
      return drawBerg;
    },
    get drawStadt() {
      return drawStadt;
    },
    get inOrt() {
      return inOrt;
    },
    get PLAN_R() {
      return PLAN_R;
    },
    set PLAN_R(v) {
      PLAN_R = v;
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
    get CK_TR() {
      return CK_TR;
    },
    get pcol() {
      return pcol;
    },
    get sample() {
      return sample;
    },
    get lane() {
      return lane;
    },
    get gPlan() {
      return gPlan;
    },
    set gPlan(v) {
      gPlan = v;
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
    get gNpcG() {
      return gNpcG;
    },
    set gNpcG(v) {
      gNpcG = v;
    },
    get gNpc() {
      return gNpc;
    },
    set gNpc(v) {
      gNpc = v;
    },
    get gUeber() {
      return gUeber;
    },
    set gUeber(v) {
      gUeber = v;
    },
    get gVehO() {
      return gVehO;
    },
    set gVehO(v) {
      gVehO = v;
    },
    get drawTrack() {
      return drawTrack;
    },
    get gVeh() {
      return gVeh;
    },
    set gVeh(v) {
      gVeh = v;
    },
    get gTop() {
      return gTop;
    },
    set gTop(v) {
      gTop = v;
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
    get drawErr() {
      return drawErr;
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
    get dirty() {
      return dirty;
    },
    set dirty(v) {
      dirty = v;
    }
  });
  /* ---------- Bewegung zeichnen ---------- */
  function curOv(now) {
    if (anim && anim.sp) {
      const p = anim.dur ? Math.min(1, (now - anim.t0) / anim.dur) : 1;
      return lanesAt(Wd, S, anim.sp, p * anim.tEnd, round, anim.lp, anim.lt);
    }
    return holdOv || S.map(s => s.ln || 0);
  }
  function curPos(now) {
    if (!anim) return bahnSicht.holdPos || S.map(s => s.s);
    const p = anim.dur ? Math.min(1, (now - anim.t0) / anim.dur) : 1;
    if (anim.sp) return posAt(Wd, S, anim.sp, p * anim.tEnd, round);
    const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    return anim.from.map((a, i) => a + (anim.to[i] - a) * e);
  }
  function planOv(i) {
    return plan[i] > 0 ? planLn[i] : S[i].ln || 0;
  }
  /* konvexe Hülle (Andrew): Tippfläche und Auswahlrahmen auch für gebogene Gelenkbusse */
  function convexHull(P) {
    const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (p.length < 3) return p;
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [],
      up = [];
    for (const q of p) {
      while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop();
      lo.push(q);
    }
    for (let i = p.length - 1; i >= 0; i--) {
      const q = p[i];
      while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop();
      up.push(q);
    }
    lo.pop();
    up.pop();
    return lo.concat(up);
  }
  function pathOk(i, steps) {
    const v = Wd.vehicles[i],
      ov = planOv(i);
    for (let k = 1; k <= Math.abs(steps) * 2; k++) if (!bodyAt(v, S[i].s + (Math.sign(steps) * k) / 2, ov).ok) return false;
    return true;
  }
  let lastClosed = 0;
  /* Linie der Strecke von a bis b. Die Punkte dazwischen (jedes Viertelfeld) werden pro Strecke nur einmal gerechnet */
  const wegSpeicher = new WeakMap();
  function wegPunkte(v, a, b) {
    let M = wegSpeicher.get(v.route);
    if (!M || M.v !== v) wegSpeicher.set(v.route, (M = { v, p: new Map() }));
    const punkt = s => {
        const q = lane(v, sample(v.route, s), 0);
        return q.x.toFixed(1) + "," + q.y.toFixed(1);
      },
      aus = a <= b + 0.01 ? [punkt(a)] : [];
    for (let k = Math.floor(a * 4) + 1; k / 4 <= b + 0.01; k++) {
      if (!M.p.has(k)) M.p.set(k, punkt(k / 4));
      aus.push(M.p.get(k));
    }
    return aus;
  }
  function render(now) {
    const seed = reduce ? 7 : 1 + (Math.floor(now / 170) % 40),
      ss = curPos(now),
      ovs = curOv(now);
    gPlan.innerHTML = "";
    gGhost.innerHTML = "";
    gVeh.innerHTML = "";
    if (gVehO) gVehO.innerHTML = "";
    gFx.innerHTML = "";
    if (gLab) gLab.innerHTML = "";
    labPlatz.clear();
    if (!finished)
      Wd.vehicles.forEach((v, i) => {
        if (S[i].gone) return;
        const end = S[i].arrived ? (v.offS != null ? v.offS : ss[i]) : v.goal,
          pts = wegPunkte(v, ss[i], end);
        if (pts.length > 1)
          el(
            "polyline",
            {
              points: pts.join(" "),
              fill: "none",
              stroke: pcol(v.pi),
              "stroke-width": 1.2,
              "stroke-dasharray": S[i].arrived ? "0.6 4" : "1.5 3",
              "stroke-linecap": "round",
              opacity: S[i].arrived ? 0.5 : 0.75
            },
            gPlan
          );
      });
    Wd.vehicles.forEach((v, i) => {
      if (S[i].gone || anim || finished) return;
      const sp = plan[i],
        ov = planOv(i);
      const B0 = bodyAt(v, S[i].s, S[i].ln || 0);
      if (sp === 0) {
        if (round === 0 && !drag) {
          const lx = B0.f.x + B0.ax * 8,
            ly = B0.f.y + B0.ay * 8;
          el(
            "text",
            {
              x: lx,
              y: ly + 3,
              "text-anchor": "middle",
              class: "hand",
              "font-size": 9,
              fill: pcol(v.pi),
              stroke: C.paper,
              "stroke-width": 2.6,
              "paint-order": "stroke"
            },
            gGhost
          ).textContent = "zieh mich";
        }
        return;
      }
      const B = bodyAt(v, S[i].s + sp, ov),
        bad = !pathOk(i, sp),
        c = bad ? C.alert : pcol(v.pi);
      const pts = [];
      const a0 = Math.min(S[i].s, S[i].s + sp),
        a1 = Math.max(S[i].s, S[i].s + sp);
      for (let s = a0; s <= a1 + 0.01; s += 0.25) {
        const f = sp > 0 ? Math.min(1, (s - S[i].s) / 1) : 0,
          q = lane(v, sample(v.route, s), (S[i].ln || 0) + (ov - (S[i].ln || 0)) * f);
        pts.push(q.x.toFixed(1) + "," + q.y.toFixed(1));
      }
      el("polyline", { points: pts.join(" "), fill: "none", stroke: c, "stroke-width": 1.4 }, gGhost);
      (B.polys || [B.poly]).forEach(P =>
        el(
          "polygon",
          {
            points: P.map(p => p.map(n => n.toFixed(1)).join(",")).join(" "),
            fill: "none",
            stroke: c,
            "stroke-width": 0.9,
            "stroke-dasharray": "3 2.5"
          },
          gGhost
        )
      );
      const bb = bahnSicht.blauBlock(i),
        inZ = bb && !bad && clearsBlock(Wd, v, B, bb);
      el(
        "text",
        {
          x: B.f.x + B.ax * 10,
          y: B.f.y + B.ay * 10 + 3,
          "text-anchor": "middle",
          class: "hand",
          "font-size": 9.5,
          fill: inZ ? "#2f6fc0" : c,
          stroke: C.paper,
          "stroke-width": 2.6,
          "paint-order": "stroke"
        },
        gGhost
      ).textContent = bad
        ? "passt nicht"
        : (sp < 0 ? "rückwärts " : "") +
          Math.abs(sp) * (v.t.kmh || 10) +
          " km/h" +
          (ov && sp > 0 ? " links" : "") +
          (inZ ? " · im blauen Bereich ✓" : "");
    });
    if (!anim && !finished)
      Wd.vehicles.forEach((v, i) => {
        const b = bahnSicht.blauBlock(i);
        if (!b || b.from > Wd.start + round) return;
        const k = blauFelder(Wd, v, S[i], b);
        if (plan[i] !== 0 && k !== 0) return;
        const B0 = bodyAt(v, S[i].s, S[i].ln || 0);
        el(
          "text",
          {
            x: B0.cx,
            y: B0.cy - v.W / 2 - 9,
            "text-anchor": "middle",
            class: "hand",
            "font-size": 9.5,
            fill: "#2f6fc0",
            stroke: C.paper,
            "stroke-width": 2.6,
            "paint-order": "stroke"
          },
          gGhost
        ).textContent =
          k === 0
            ? plan[i] === 0
              ? "✓ hier richtig · 1 Runde stehen"
              : "✓ im blauen Bereich · 0 km/h wählen"
            : k == null
              ? "zum blauen Bereich fahren"
              : k > 0
                ? `noch ${k} ${k === 1 ? "Feld" : "Felder"} bis zum blauen Bereich`
                : `${-k} ${k === -1 ? "Feld" : "Felder"} zurück`;
      });
    const sgR = bahnSicht.sight(ss),
      hvR = sgR ? sgR.hidVeh : null;
    Wd.vehicles.forEach((v, i) => {
      if (hvR && hvR.has(i)) {
        hits[i].style.display = "none";
        return;
      }
      const lv = lotLeave(i, ss[i]);
      if (lv && lv.f < 0.4) {
        const P0 = lotPose(i, lv.f);
        if (P0) {
          const g = el("g", { transform: `translate(${P0.x},${P0.y}) rotate(${(P0.a * 180) / Math.PI})` }, gVeh);
          vehicleTop(g, v.key, v.L, v.W, pcol(v.pi), { line: v.line });
        }
        hits[i].style.display = "none";
        return;
      }
      const le = lotEnter(i);
      if (le && le.park) {
        const P1 = lotEnterPose(i, Math.min(1, le.g), le.sEnd);
        if (P1) {
          const g = el("g", { transform: `translate(${P1.x},${P1.y}) rotate(${(P1.a * 180) / Math.PI})` }, gVeh);
          vehicleTop(g, v.key, v.L, v.W, pcol(v.pi), { line: v.line });
          hits[i].style.display = "none";
          return;
        }
      }
      const B = bodyAt(v, lv ? lv.s : le ? le.s : ss[i], ovs[i]);
      let dx = 0;
      const sh = fx.find(f => f.type === "shake" && f.ids.includes(i));
      if (sh && !reduce) dx = Math.sin((now - sh.t0) / 28) * 2 * Math.max(0, 1 - (now - sh.t0) / 700);
      const inLot = S[i].lot && !(anim && anim.sp && anim.sp[i]);
      if (((S[i].gone && v.park && !(anim && anim.sp && anim.sp[i])) || inLot) && !(hvR && hvR.has(i))) {
        const q = bahnSicht.parkSlot(i);
        if (q) {
          const pa = !inLot ? parkInAng(i) : null,
            g = el(
              "g",
              { transform: `translate(${q.cx},${q.cy}) rotate(${pa != null ? (pa * 180) / Math.PI : q.ang})`, opacity: 0.9 },
              gVeh
            );
          vehicleTop(g, v.key, v.L, v.W, pcol(v.pi), { line: v.line });
        }
      }
      if (inLot) {
        const q = bahnSicht.parkSlot(i),
          r = hits[i];
        if (q && !finished) {
          r.style.display = "";
          r.setAttribute(
            "points",
            `${q.cx - q.w / 2},${q.cy - q.h / 2} ${q.cx + q.w / 2},${q.cy - q.h / 2} ${q.cx + q.w / 2},${q.cy + q.h / 2} ${q.cx - q.w / 2},${q.cy + q.h / 2}`
          );
        } else r.style.display = "none";
        return;
      }
      if ((S[i].gone && !(anim && anim.sp && anim.sp[i])) || (hvR && hvR.has(i))) {
        hits[i].style.display = "none";
        return;
      }
      const LK = lookOf(Wd, v),
        eb = gVehO ? E.ebeneVon(B) : "",
        gz = eb === "oben" || eb === "luft" ? gVehO : gVeh,
        g = LK
          ? lookImage(
              gz,
              LK.url,
              B.cx + Math.cos(B.ang) * dx,
              B.cy + Math.sin(B.ang) * dx,
              Math.max(v.L, v.W) * 1.15,
              (B.ang * 180) / Math.PI - LK.deg,
              { shadow: true }
            )
          : drawVehicle(gz, v, B, seed + i * 7, { dx });
      if (S[i].arrived && !anim) g.setAttribute("opacity", ".8");
      if (eb === "unten" || eb === "tief") g.setAttribute("opacity", ".55"); /* im Tunnel */
      vehLabel(v, B, dx);
      frachtBadge(i, B, dx);
      {
        const bb = CHAT.bubble(i);
        if (bb) speech(gFx, B.cx, B.cy, v.W, bb.text, `var(${pvar(v.pi)})`);
      }
      const r = hits[i];
      if (S[i].gone || (S[i].arrived && v.offS == null) || finished || (hvR && hvR.has(i))) {
        r.style.display = "none";
        return;
      }
      r.style.display = "";
      const reach = allowed(Wd, v, S[i], warned).max,
        Bf = bodyAt(v, S[i].s + reach, S[i].ln || 0);
      const hull = convexHull([...(B.polys || [B.poly]).flat(), ...(Bf.polys || [Bf.poly]).flat()]);
      r.setAttribute("points", hull.map(p => p.map(n => n.toFixed(1)).join(",")).join(" "));
    });
    drawNpc(now, seed);
    fuss().render(now);
    const ts = bahnSicht.trainPos(now);
    bahnSicht.drawBarriers(ts, now);
    bahnSicht.drawTrains(ts, seed);
    bahnSicht.drawBlocks(now);
    bahnSicht.drawFog(ss);
    if (Wd.trains.length) {
      const cl = closedCrossings(Wd, ts).size;
      if (cl > lastClosed) bahnSicht.bimmel();
      lastClosed = cl;
    }
    fx = fx.filter(f => now - f.t0 < (f.life || 900));
    fx.forEach(f => {
      const p = Math.max(0, Math.min(1, (now - f.t0) / (f.life || 900)));
      if (f.type === "hup") {
        const s = reduce ? 1 : 1 + Math.sin(p * Math.PI) * 0.25;
        const g = el("g", { transform: `translate(${f.x},${f.y}) scale(${s})` }, gFx);
        put(rc.ellipse(0, 0, 44, 22, { stroke: C.alert, fill: C.paper, fillStyle: "solid", strokeWidth: 1.1, roughness: 1.3, seed }), g);
        el("text", { x: 0, y: 4, "text-anchor": "middle", class: "hand", "font-size": 12, fill: C.alert }, g).textContent = "HUP!";
      }
      if (f.type === "ring") {
        for (let k = 0; k < 3; k++) {
          const q = (p * 1.6 + k * 0.33) % 1;
          el(
            "circle",
            { cx: f.x, cy: f.y, r: 14 + q * 70, fill: "none", stroke: f.c, "stroke-width": 3.5, opacity: (1 - q) * (1 - p * 0.5) },
            gFx
          );
        }
      }
      if (f.type === "stars") {
        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * Math.PI * 2,
            r = 8 + p * 28;
          el(
            "text",
            { x: f.x + Math.cos(a) * r, y: f.y + Math.sin(a) * r, "text-anchor": "middle", "font-size": 10, fill: f.c, opacity: 1 - p },
            gFx
          ).textContent = "★";
        }
      }
      if (f.type === "text") {
        el(
          "text",
          {
            x: f.x,
            y: f.y - p * 10,
            "text-anchor": "middle",
            class: "hand",
            "font-size": 11,
            fill: f.c,
            stroke: C.paper,
            "stroke-width": 2.5,
            "paint-order": "stroke",
            opacity: 1 - p * p
          },
          gFx
        ).textContent = f.t;
      }
    });
    if (anim && anim.sp && !reduce) {
      const p = Math.min(1, (now - anim.t0) / anim.dur),
        k = Math.max(1, Math.ceil(p * anim.tEnd * anim.T - 1e-9));
      el(
        "text",
        {
          x: VB.x + 16,
          y: VB.y + 26,
          class: "hand",
          "font-size": 16,
          fill: C.ink,
          stroke: C.paper,
          "stroke-width": 3,
          "paint-order": "stroke"
        },
        gFx
      ).textContent = `Schritt ${k}`;
    }
    dirty = false;
  }
  function loop(now) {
    requestAnimationFrame(loop);
    if (!Wd) return;
    let need = dirty || !!anim || fx.length > 0;
    /* Stadtkarten: kein Zittern der Striche im Stillstand, sonst wird das Handy langsam */
    if (!reduce && !Wd.haeuser && now - lastBoil > 170) {
      lastBoil = now;
      need = true;
    }
    if (anim && now - anim.t0 >= anim.dur) {
      const a = anim;
      anim = null;
      render(now);
      a.done && a.done(now);
      need = true;
      if (!anim) netAfterAnim();
    }
    if (D3 && D3.an()) D3.bild(now, !!anim || fx.length > 0);
    else if (need) render(now);
  }

  /* ---------- Ziehen ---------- */
  function svgPt(e) {
    const p = svg.createSVGPoint();
    p.x = e.clientX;
    p.y = e.clientY;
    return p.matrixTransform(svg.getScreenCTM().inverse());
  }
  function startDrag(e, i) {
    if (anim || finished || S[i].gone || (S[i].arrived && Wd.vehicles[i].offS == null) || !canCtl(i)) return;
    e.preventDefault();
    drag = { i };
    e.target.setPointerCapture(e.pointerId);
    moveDrag(e);
    e.target.onpointermove = moveDrag;
    e.target.onpointerup = e.target.onpointercancel = () => {
      drag = null;
      e.target.onpointermove = null;
      dirty = true;
    };
  }
  function moveDrag(e) {
    if (!drag) return;
    const i = drag.i,
      v = Wd.vehicles[i],
      pt = svgPt(e),
      list = allowed(Wd, v, S[i], warned).list;
    let best = list[0],
      bd = 1e9;
    list.forEach(sp => {
      const f = bodyAt(v, S[i].s + sp, sp > 0 ? planLn[i] : S[i].ln || 0).f,
        d = Math.hypot(f.x - pt.x, f.y - pt.y);
      if (d < bd) {
        bd = d;
        best = sp;
      }
    });
    if (plan[i] !== best) {
      plan[i] = best;
      update();
      netPlan(i);
    }
  }

  /* ---------- Karten der Personen ---------- */
  /* «Wo?»: Karte zum Fahrzeug schieben und es mit Ringen markieren */
  function zeigeFahrzeug(i) {
    const v = Wd.vehicles[i];
    let x, y;
    if (S[i].lot || (S[i].gone && v.park)) {
      const q = bahnSicht.parkSlot(i);
      if (q) ((x = q.cx), (y = q.cy));
    }
    if (x == null) {
      const B = bodyAt(v, S[i].s, S[i].ln || 0);
      x = B.cx;
      y = B.cy;
    }
    const w = $("mapwrap");
    if (w && inUeber()) naheZu(x, y);
    else if (w && w.clientHeight > window.innerHeight * 1.5) {
      /* sehr hohe Karte: die Seite selbst zum Fahrzeug rollen */
      w.scrollLeft = (x - VB.x) * zoom - w.clientWidth / 2;
      window.scrollTo({
        top: window.scrollY + w.getBoundingClientRect().top + (y - VB.y) * zoom - window.innerHeight * 0.4,
        behavior: reduce ? "auto" : "smooth"
      });
    } else if (w) {
      const r = w.getBoundingClientRect();
      if (r.top < 0 || r.bottom > window.innerHeight) w.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
      w.scrollTo({
        left: Math.max(0, (x - VB.x) * zoom - w.clientWidth / 2),
        top: Math.max(0, (y - VB.y) * zoom - w.clientHeight / 2),
        behavior: reduce ? "auto" : "smooth"
      });
    }
    fx.push({ type: "ring", x, y, c: pcol(v.pi), t0: performance.now(), life: 1800 });
    const tk = sample(v.route, S[i].s).t;
    say(
      `${v.person} (${v.label}) ist ${S[i].gone || S[i].arrived ? "angekommen " + atPlace(v.to) : "hier: " + (tk && STREETS[tk.kind] ? STREETS[tk.kind].n + " bei " + E.kachelName(tk.x, tk.y) : "auf der Karte")}${!S[i].arrived && v.to ? ", unterwegs " + (kindOf(v.to) === "bahnhof" ? "zum " : "nach ") + v.to : ""}.`,
      ""
    );
    dirty = true;
  }
  /* Weichen, Schleusen, Tower (Alles zusammen): eigene Rollenkarten Stellwerk, Tower, Kontrollschiff (Wunsch 17.12.2026).
     Sie stehen nach den Fahrzeugen (card{N+k}), damit die Steuerleiste unten sie wie ein Fahrzeug zeigt. */
  const ANL_NOTE = { tower: 1, weiche: 1, schleuse: 1 };
  let ROLLEN = [];
  const rolleIdx = k => Wd.vehicles.length + k;
  function tueAnlageHier(rolle, key) {
    const n = E.tueAnlage(Wd, S, rolle, key);
    if (!n) {
      const k = E.anlagenKnoepfe(Wd, S, rolle).find(q => q.key === key);
      return say((k && k.why) || "Das geht jetzt nicht.", "bad");
    }
    S = n;
    ding();
    if (key.startsWith("frei:")) {
      const v = Wd.vehicles[+key.slice(5)];
      say(`Tower: «${v.label}, Piste frei!» Die Schranken an der Piste gehen zu, sobald das Flugzeug nah ist.`, "");
    } else if (key.startsWith("weiche:")) {
      const id = key.slice(7),
        lage = E.anlOf(Wd, S).wl[id];
      say(`Stellwerk: Weiche ${id} steht jetzt auf ${lage === "gerade" ? "geradeaus" : "Abzweig"}.`, "");
    } else say("Kontrollschiff: Die Schleuse wechselt das Wasser. Nach 2 Minuten (2 Runden) ist das Tor auf der anderen Seite offen.", "");
    update();
  }
  function buildRollen(box) {
    ROLLEN = ALLE ? E.anlagenRollen(Wd) : [];
    ROLLEN.forEach((r, k) => {
      const i = rolleIdx(k),
        c = h("div", { class: "card sk rolle", id: "card" + i, "data-rolle": r.key });
      c.style.setProperty("--pc", "#555");
      c.innerHTML = `<div class="chead"><span class="chip">${r.icon}</span><div class="cname"><b class="who">${esc(r.name)}</b><span class="what">${esc(r.was)}</span></div><span class="mini" id="mini${i}"></span></div>
      <div class="srow"><span class="anl" id="anl${i}"></span></div>
      <p class="cnote" id="note${i}"></p>`;
      box.appendChild(c);
    });
  }
  function frachtUi() {
    (Wd.fracht || []).forEach((f, k) => {
      const box = $("frk" + k);
      if (!box) return;
      const o = E.frachtOrt(Wd, S, k);
      box.innerHTML = f.kette
        .map((j, n) => {
          const v = Wd.vehicles[j],
            fertig = o.fertig || n < o.pos,
            jetzt = !o.fertig && n === o.pos;
          return `<span class="fretappe${fertig ? " ok" : jetzt ? " jetzt" : ""}" style="--pc:var(${pvar(v.pi)})">${fertig ? "✓ " : jetzt ? f.icon + " " : ""}${esc(v.person)} <small>${esc(v.t.n)}</small></span>`;
        })
        .join(" → ");
    });
  }
  function rollenUi() {
    ROLLEN.forEach((r, k) => {
      const i = rolleIdx(k),
        box = $("anl" + i);
      if (!box) return;
      const darf = NET.canRolle(r.key),
        busy = !!anim || finished || !darf;
      $("card" + i).classList.toggle("mine", darf);
      $("card" + i).classList.toggle("other", !darf);
      const ks = E.anlagenKnoepfe(Wd, S, r.key);
      const sig = ks.map(q => q.key + q.text + q.ok).join("|") + busy;
      const wer = NET.mode === "host" && NET.rolleName(r.key) !== "Spielleitung" ? `${NET.rolleName(r.key)} ist ${r.name}. ` : "";
      $("note" + i).textContent = !darf
        ? `Das macht ${NET.rolleName(r.key)}.`
        : wer +
          (ks.length
            ? ks.find(q => !q.ok && q.why && !q.an)?.why ||
              (r.key === "tower" ? "Antippen, um einem Flugzeug die Piste freizugeben." : "Antippen zum Umstellen.")
            : "Gerade gibt es nichts zu tun.");
      if (box.dataset.sig === sig) return;
      box.dataset.sig = sig;
      box.innerHTML = "";
      ks.forEach(q => {
        const b = h("button", { class: "small ovb anlb" + (q.an ? " on" : ""), type: "button" });
        b.textContent = q.text;
        b.disabled = busy || !q.ok;
        if (q.why) b.title = q.why;
        b.onclick = () => {
          if (anim || finished) return;
          if (NET.anlage(r.key, q.key)) {
            b.disabled = true;
            return;
          }
          tueAnlageHier(r.key, q.key);
        };
        box.appendChild(b);
      });
    });
  }
  function buildCards() {
    const box = $("players");
    box.innerHTML = "";
    (Wd.fracht || []).forEach((f, k) => {
      if (!f.kette || !f.kette.length) return;
      const c = h("div", { class: "card sk frachtkarte", id: "fr" + k });
      c.innerHTML = `<div class="chead"><span class="fricon">${f.icon}</span><div class="cname"><b class="who">${esc(f.name)}</b><span class="what">${f.reise ? "reist" : "wird transportiert"}: ${f.kette.length} Etappen</span></div><button type="button" class="wobtn small" id="frwo${k}">📍 Wo?</button></div><p class="frkette" id="frk${k}"></p>${f.intent ? `<p class="cnote">${esc(f.intent)}</p>` : ""}`;
      box.appendChild(c);
      $("frwo" + k).onclick = () => zeigeFahrzeug(E.frachtOrt(Wd, S, k).bei);
    });
    Wd.vehicles.forEach((v, i) => {
      const c = h("div", { class: "card sk", id: "card" + i });
      c.style.setProperty("--pc", `var(${pvar(v.pi)})`);
      c.innerHTML = `<div class="chead"><span class="chip"></span><div class="cname"><b class="who" title="${esc(v.intent || "")}">${esc(v.person)}</b><span class="what">${esc(v.label)}</span></div><span class="mini" id="mini${i}"></span><button type="button" class="wobtn small" id="wo${i}" title="Wo ist ${esc(v.person)}? Auf der Karte zeigen">📍 Wo?</button><button type="button" class="chatbtn small" id="chat${i}" aria-label="Sprechblase schicken">💬</button></div>
      ${AUF ? `<p class="aufgabe" id="auf${i}"></p>` : ""}<p class="route"><span>${esc(v.from && v.to ? v.from + " → " + v.to : v.from ? "ab " + v.from : v.to ? "nach " + v.to : "fährt durch")}${v.stops.length > 1 ? ` · ${v.stops.length} Halte` : ""}</span><span class="due" id="due${i}"></span></p>
      <div class="srow"><div class="speed"><button class="pm" id="minus${i}" aria-label="langsamer">−</button>
        <div class="sv"><b id="kmh${i}">0</b><span>km/h</span><div class="pips" id="pips${i}"></div></div>
        <button class="pm" id="plus${i}" aria-label="schneller">+</button></div>
      <div class="lanes"><button class="small ovb" id="rt${i}" type="button" hidden>↱ Anderer Weg</button><button class="small ovb" id="ov${i}" type="button">⇆ Überholen</button>${v.t.bus && v.route.S.some(p => p.bR > 0 && !p.vel) ? `<button class="small ovb" id="bs${i}" type="button">Busspur</button>` : ""}</div></div>
      <p class="driver" id="drv${i}" hidden></p>
      <p class="cnote" id="note${i}"></p>`;
      box.appendChild(c);
      $("mini" + i).appendChild(miniVehicle(v.key, v.pi, 70));
      $("chat" + i).onclick = e => CHAT.chatBox(e.currentTarget, t => sendChat(i, t));
      $("wo" + i).onclick = () => zeigeFahrzeug(i);
      const step = d => {
        const list = allowed(Wd, v, S[i], warned).list;
        let k = list.indexOf(plan[i]);
        if (k < 0) k = 0;
        k = Math.max(0, Math.min(list.length - 1, k + d));
        plan[i] = list[k];
        update();
        netPlan(i);
      };
      $("minus" + i).onclick = () => step(-1);
      $("plus" + i).onclick = () => step(1);
      const fwd = () => {
        if (plan[i] <= 0) {
          const l = allowed(Wd, v, S[i], warned).list;
          plan[i] = l.find(s => s > 0) || 0;
        }
      };
      $("ov" + i).onclick = () => {
        const cur = S[i].ln || 0;
        planLn[i] = cur === 1 ? (planLn[i] === 1 ? 0 : 1) : planLn[i] === 1 ? cur : 1;
        if (planLn[i] !== cur) fwd();
        update();
        netPlan(i);
      };
      if ($("bs" + i))
        $("bs" + i).onclick = () => {
          const cur = S[i].ln || 0;
          planLn[i] = cur === -1 ? (planLn[i] === -1 ? 0 : -1) : planLn[i] === -1 ? cur : -1;
          if (planLn[i] !== cur) fwd();
          update();
          netPlan(i);
        };
      $("rt" + i).onclick = () => {
        if (anim || finished) return;
        const d = switchRoute(i);
        if (d) NET.route(i, d);
      };
      if (v.t.fixed || v.netz) $("ov" + i).hidden = true;
    });
    buildRollen(box);
    showDrivers();
    $("kies").hidden = true;
  }
  function update() {
    if (gUeber && inUeber()) drawUeber();
    if (Wd) CLK.setTime(Wd.start + round);
    const now = Wd.start + round;
    Wd.vehicles.forEach((v, i) => {
      const st = S[i],
        al = allowed(Wd, v, st, warned);
      if (!al.list.includes(plan[i]))
        plan[i] = al.list.reduce((b, s) => (Math.abs(s - plan[i]) < Math.abs(b - plan[i]) ? s : b), al.list[0]);
      $("kmh" + i).textContent = plan[i] * (v.t.kmh || 10);
      const pips = $("pips" + i);
      pips.innerHTML = "";
      for (let k = 1; k <= v.t.max; k++) {
        const s = document.createElement("i");
        s.className = k <= plan[i] ? "on" : k <= al.max ? "" : "off";
        pips.appendChild(s);
      }
      const busy = !!anim || finished || st.gone || (st.arrived && v.offS == null) || !canCtl(i);
      $("minus" + i).disabled = busy || al.list.indexOf(plan[i]) <= 0;
      $("plus" + i).disabled = busy || al.list.indexOf(plan[i]) >= al.list.length - 1;
      $("card" + i).classList.toggle("done", st.arrived);
      $("card" + i).classList.toggle("weg", !!st.gone && !anim && !v.park);
      {
        const rb = $("rt" + i);
        if (rb) {
          const al2 = AUF ? [] : routeAlts(i);
          rb.hidden = !al2.length;
          rb.disabled = busy;
          if (al2.length) rb.title = `An der Kreuzung ${E.kachelName(al2[0].at.x, al2[0].at.y)} anders abbiegen`;
        }
      }
      const cur = st.ln || 0,
        ob = $("ov" + i),
        onL = cur === 1,
        act = onL ? planLn[i] !== 1 : planLn[i] === 1;
      ob.disabled = busy;
      ob.textContent = (onL ? "↩ Zurück nach rechts" : "⇆ Überholen") + (act ? " ✓" : "");
      ob.classList.toggle("on", act);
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
          due.textContent = ok ? `✓ um ${fmtTime(arrivedAt[i])} da` : `um ${fmtTime(arrivedAt[i])} da, zu spät`;
          due.className = "due " + (ok ? "ok" : "late");
        } else {
          const left = v.deadline - now;
          due.textContent = left > 0 ? `bis ${fmtTime(v.deadline)} · noch ${left} Min.` : `bis ${fmtTime(v.deadline)} · schon zu spät`;
          due.className = "due" + (left <= 3 ? " late" : "");
        }
      } else due.textContent = "";
      const p = sample(v.route, st.s),
        tk = p.t,
        stop = v.stops[st.stopIdx];
      let n;
      if (st.gone) n = v.park ? `Parkiert ${atPlace(v.to)}. Steht nicht mehr im Weg.` : `Angekommen ${atPlace(v.to)} und weggefahren.`;
      else if (AUF && st.arrived && v.job == null) n = "Frei. Wähle unten bei «Aufträge» den nächsten Auftrag.";
      else if (AUF && st.arrived) n = `Steht ${atPlace(v.to)}. Nächster Halt: ${v.pending || v.to}.`;
      else if (st.arrived)
        n =
          v.offS != null
            ? `Angekommen ${atPlace(v.to)}. Steht noch im Weg: weiterfahren bis zum Kartenrand, dann ist die Strasse frei.`
            : `Angekommen ${atPlace(v.to)}. Bleibt hier stehen.`;
      else if (plan[i] > 0 && !pathOk(i, plan[i])) n = `So weit geht es nicht: ${v.label} passt dort nicht durch.`;
      else if (stop && st.s >= stop.s0 - 1e-6 && st.s <= stop.s1 + 1e-6)
        n = stop.deliver
          ? `Pizza für ${stop.name}: diese Runde mit 0 km/h halten und abgeben.`
          : stop.halt
            ? `Bahnhof ${stop.name}: diese Runde am Perron halten (0 km/h), die Reisenden steigen ein und aus.`
            : `Haltestelle ${stop.name}: diese Runde mit 0 km/h halten.`;
      else if (stop)
        n = stop.deliver
          ? `Nächste Lieferung: ${stop.name}. Dort eine Runde halten.`
          : `Nächster Halt: ${stop.name}. Dort eine Runde halten.`;
      else if (bahnSicht.blauBlock(i)) n = bahnSicht.blauNote(i);
      else if (plan[i] < 0)
        n = v.t.fixed
          ? "Fährt rückwärts. Das Tram hat vorne und hinten einen Führerstand."
          : v.t.fuss
            ? "Geht ein Stück zurück."
            : `Fährt rückwärts, höchstens ${v.t.rv * 10} km/h. Hinten gut schauen!`;
      else if (planLn[i] === 1 && plan[i] > 0)
        n =
          (S[i].ln || 0) === 1
            ? "Fährt auf der linken Spur. Achtung Gegenverkehr! Zurück nach rechts geht mit dem gleichen Knopf."
            : "Wechselt auf die linke Spur, sobald Platz ist: am Anfang, in der Mitte oder am Ende der Runde. Achtung Gegenverkehr!";
      else if (planLn[i] === -1 && plan[i] > 0) n = "Fährt auf der Busspur. Dort dürfen nur Bus, Tram und Blaulicht fahren.";
      else if (al.why === "fracht") {
        const f = (Wd.fracht || []).find(q => q.kette && q.kette.includes(i) && q.kette[q.kette.indexOf(i) - 1] === st.fw);
        n = `Wartet auf ${f ? f.icon + " " + f.name : "die Fracht"}: kommt mit ${Wd.vehicles[st.fw].person}. Erst dann losfahren.`;
      } else if (al.why === "ab") n = `Kommt erst um ${fmtTime(v.ab)} auf die Karte, bei: ${v.from}.`;
      else if (al.why && ANL_NOTE[al.why]) n = E.anlagenGrund(Wd, S, i) || "Wartet vor einer Anlage.";
      else if (al.why) n = `Vorne wird es langsamer: diese Runde höchstens ${al.max * 10} km/h.`;
      else if (v.netz)
        n = `${{ zug: "Gleis", flugzeug: "Piste", schiff: "Wasser" }[v.key]}: höchstens ${v.t.max * 10} km/h. Auf Strassen und Brücken aufpassen!`;
      else if (v.t.fuss)
        n =
          tk.eb === "weg"
            ? "Auf dem Weg: Hier fahren keine Autos, nur Velos."
            : "Geht neben der Strasse. Vor dem Überqueren links und rechts schauen!";
      else if (tk.kind === "fussweg") n = "Fussweg: Hier wird das Velo geschoben, höchstens 10 km/h.";
      else
        n = tk.kreisel
          ? `Kreisel: höchstens ${p.v} km/h. Wer drin ist, hat Vortritt.`
          : `${STREETS[tk.kind].n}${tk.arms.length >= 3 ? " (Kreuzung)" : tk.arms.length === 2 && !axisOf(tk) ? " (Kurve)" : ""}: höchstens ${p.v} km/h`;
      if (!st.gone) {
        const bn = bahnSicht.barrierNote(i);
        if (bn) n = bn;
      }
      if (Wd.fracht && st.fw == null) {
        const ft = frachtText(i);
        if (ft) n = ft + " " + n;
      }
      $("note" + i).textContent = n;
      if (AUF && $("auf" + i)) {
        const j = v.job != null && JB ? JB[v.job] : null,
          T_ = j ? AU.TYP[j.typ] : null,
          a = $("auf" + i);
        if (j && j.state !== "fertig") {
          const left = j.until - now;
          a.innerHTML = `<b>${j.picked ? T_.drop : T_.pick}: ${esc(j.picked ? j.to : j.from)}</b><span>${j.picked ? "" : `danach nach ${esc(j.to)} · `}bis ${fmtTime(j.until)}${left >= 0 ? ` · noch ${left} Min.` : " · zu spät"}</span>`;
          a.className = "aufgabe" + (left < 0 ? " late" : "");
        } else {
          a.innerHTML = finished ? "<b>Feierabend</b>" : "<b>Frei</b><span>Unten bei «Aufträge» den nächsten Auftrag wählen.</span>";
          a.className = "aufgabe frei";
        }
      }
    });
    fuss().zeige(true);
    rollenUi();
    frachtUi();
    bahnSicht.renderFahrplan();
    if (AUF) auftraege.renderJobs();
    $("clock").textContent = fmtTime(now);
    $("go").disabled = !!anim || finished;
    planLn = planLn.map((l, i) => (S[i] && S[i].gone ? 0 : l));
    $("undo").disabled = !!anim || (RP && RP.running) || !history.length;
    $("kies").disabled = warned || !!anim || finished;
    $("kies").textContent = warned ? "Kies ist gewarnt" : "Achtung, Kies!";
    dienstUi();
    netUpdate();
    const gm = $("goMap");
    if (gm) {
      gm.disabled = $("go").disabled;
      gm.textContent = $("go").textContent;
      gm.classList.toggle("ready", $("go").classList.contains("ready"));
    }
    dirty = true;
  }
  function say(t, kind, btns) {
    NET.lastMsg = { t, kind: kind || "" };
    const m = $("msg");
    m.className = "msg box" + (kind ? " " + kind : "");
    m.innerHTML = "";
    const p = document.createElement("span");
    p.textContent = t;
    m.appendChild(p);
    (btns || []).forEach(b => {
      const x = h("button", { class: "small" });
      x.textContent = b[0];
      x.onclick = b[1];
      m.appendChild(x);
    });
    m.hidden = !t && !(btns && btns.length);
  }

  /* ---------- Zug ---------- */
  function go() {
    if (anim || finished) return;
    if (NET.go()) return;
    runMove(plan.slice(), planLn.slice());
  }
  function runMove(sp0, lp0) {
    audio();
    Wd.fussSperren = fuss().sperren();
    const sp = sp0.slice(),
      lp = (lp0 || sp.map(() => 0)).slice(),
      res = simulate(Wd, S, sp, 10, round, lp, { N: NST, sp: NP.sp });
    Wd.fussSperren = null;
    if (sp.some((s, i) => s > 0 && !S[i].gone) || NP.T > 0) brum();
    const T_ = ticksOf(S, sp, Wd, round);
    anim = {
      sp,
      lp,
      lt: res.lt,
      nsp: NP.sp.slice(),
      T: T_,
      tEnd: res.t,
      t0: performance.now(),
      dur: reduce ? 0 : Math.max(250, T_ * 330 * res.t),
      done: t => (res.fail ? failed(res, t, sp, lp) : success(sp, res, t, lp))
    };
    if (!reduce && fuss().geht()) anim.dur = Math.max(anim.dur, 1500 * res.t);
    /* parkt jemand in dieser Runde ein, soll man es sehen können: mindestens 1,4 s */
    if (!reduce && !res.fail) {
      const pe = posAt(Wd, S, sp, res.t, round);
      if (Wd.vehicles.some((v, i) => v.park && sp[i] > 0 && !S[i].gone && !S[i].lot && pe[i] >= v.goal - 1e-6))
        anim.dur = Math.max(anim.dur, 1400);
    }
    update();
  }
  function failed(res, now, sp, lp) {
    tries++;
    const ids = res.fail.ids,
      V = Wd.vehicles,
      fp = posAt(Wd, S, sp, res.t, round),
      fo = lanesAt(Wd, S, sp, res.t, round, lp, res.lt),
      Bs = ids.map(i => bodyAt(V[i], fp[i], fo[i]));
    holdOv = fo;
    bahnSicht.holdPos = fp;
    bahnSicht.holdTr = trainsAt(Wd, round, res.t, ticksOf(S, sp, Wd, round));
    holdNpc = npcPos(NST, NP.sp, res.t, ticksOf(S, sp, Wd, round));
    fx.push(
      {
        type: "hup",
        x: Bs.reduce((a, b) => a + b.cx, 0) / Bs.length,
        y: Bs.reduce((a, b) => a + b.cy, 0) / Bs.length - 22,
        t0: now,
        life: 1300
      },
      { type: "shake", ids, t0: now, life: 700 }
    );
    honk();
    setErr([{ cx: Bs.reduce((a, b) => a + b.cx, 0) / Bs.length, cy: Bs.reduce((a, b) => a + b.cy, 0) / Bs.length, r: 48 }]);
    let txt;
    if (res.fail.type === "verkehr") {
      const nv = Wd.traffic[res.fail.npc],
        k = NP.sp[res.fail.npc];
      txt = `Hup! ${V[ids[0]].person} ist dem grauen ${nv.label} vom Verkehr in den Weg gefahren. Der Verkehr fährt genau so, wie er es angekündigt hat${k ? `: ${k * 10} km/h` : ": er bleibt stehen"}.`;
    } else if (res.fail.type === "brücke") {
      txt = `Ups! Die Klappbrücke geht auf, und ${V[ids[0]].person} (${V[ids[0]].t.n}) steht noch darauf. Vor der Brücke auf die Uhr schauen.`;
    } else if (res.fail.type === "block" && res.fail.block.art === "brücke") {
      txt = `${V[ids[0]].person}: Die Klappbrücke ist offen, das Schiff fährt durch. Warten!`;
    } else if (res.fail.type === "block" && res.fail.block.art === "schranke") {
      txt = `Die Schranke ist zu! ${res.fail.block.wer === "flugzeug" ? "Ein Flugzeug kommt auf die Piste" : "Ein Zug kommt"}. ${V[ids[0]].person} muss davor warten.`;
    } else if (res.fail.type === "block" && res.fail.block.art === "ampel") {
      txt = `${V[ids[0]].person}: Die Ampel ist rot. Vor der Haltelinie warten, bis sie grün wird.`;
    } else if (res.fail.type === "block" && res.fail.block.art === "zebra") {
      txt = `Halt! Auf dem Zebrastreifen geht ${fuss().werAuf(res.fail.block.zebra)}. ${V[ids[0]].person} muss davor warten. Oder die Person zu Fuss wartet, bis die Strasse frei ist.`;
    } else if (res.fail.type === "block") {
      const b = res.fail.block;
      txt = `${V[ids[0]].person}: Hier ist gesperrt (${b.art === "unfall" ? "Unfall" : "Baustelle"}) bis ${fmtTime(b.to)}. Warten oder auf der anderen Spur vorbei.`;
    } else if (res.fail.type === "barrier")
      txt = `Die Schranke ist zu! Der Zug ${Wd.trains[res.fail.train].name} kommt. ${V[ids[0]].person} muss vor den Gleisen warten.`;
    else if (res.fail.type === "train")
      txt = `Achtung, Zug! ${V[ids[0]].person} ist dem Zug ${Wd.trains[res.fail.train].name} in die Quere gekommen.`;
    else if (res.fail.type === "abschnitt")
      txt = `Achtung, Luftraum! ${V[ids[0]].person} und ${V[ids[1]].person} sind beide im Flugabschnitt ${res.fail.abschnitt}. In jedem Abschnitt darf nur ein Flugzeug sein: eines fliegt langsamer.`;
    else if (res.fail.type === "road") txt = `${V[ids[0]].person}: ${V[ids[0]].label} passt hier nicht durch.`;
    else if (res.fail.type === "tunnel")
      txt = `Ups! ${V[ids[0]].person} und ${V[ids[1]].person} treffen sich im Tunnel. Der Tunnel hat nur eine Spur: Wer zuerst drin ist, fährt durch, die andere Seite wartet davor. Abmachen!`;
    else {
      txt = `Ups! Bei Schritt ${res.fail.tick} kommen ${V[ids[0]].person} und ${V[ids[1]].person} nicht aneinander vorbei.`;
      const cand = [Bs[0].tile, Bs[1].tile, sample(V[ids[0]].route, fp[ids[0]] - 1.5).t, sample(V[ids[1]].route, fp[ids[1]] - 1.5).t].find(
        t => t && t.arms.length >= 3
      );
      const rw = cand && rightOfWay(Wd, ids[0], ids[1], cand);
      if (rw) txt += " " + rw.text;
    }
    say(txt + " Die Runde wird zurückgesetzt.", "bad");
    const back = S.map(s => s.s),
      from = fp,
      karte = Wd;
    setTimeout(
      () => {
        /* inzwischen eine andere Karte geladen: nichts mehr zurücksetzen */
        if (Wd !== karte) return;
        const trFrom = bahnSicht.holdTr,
          trTo = Wd.trains.length ? trainsAt(Wd, round, 0, 1) : null,
          nFrom = holdNpc;
        bahnSicht.holdPos = bahnSicht.holdTr = holdOv = holdNpc = null;
        anim = {
          from,
          to: back,
          nFrom,
          nTo: NST.map(q => q.s),
          trFrom: trTo && trFrom,
          trTo,
          t0: performance.now(),
          dur: reduce ? 0 : 450,
          done: () => update()
        };
        update();
      },
      reduce ? 0 : 1300
    );
    update();
  }
  function success(sp, res, now, lp) {
    history.push({
      S: S.map(s => ({ ...s })),
      N: NST.map(q => ({ ...q })),
      round,
      plan: plan.slice(),
      planLn: planLn.slice(),
      arrivedAt: arrivedAt.slice(),
      ...fuss().stand(),
      ...(AUF ? auftraege.auSnap() : {})
    });
    if (errMarks.length && !errMarks[0].tile) setErr([]);
    const nm = AUF ? null : nearMiss(S, sp, lp, res);
    if (nm) {
      uff();
      fx.push({ type: "text", t: "Uff, knapp!", x: nm.x, y: nm.y - 26, c: "#8a5a00", t0: now, life: 1500 });
    }
    const before = S,
      clr0 = clearedMask(S),
      nBefore = NST;
    S = applyMove(Wd, S, sp, res.s1, lp, round);
    round++;
    const msgs = fuss().weiter(Wd.start + round);
    NST = npcSpawn(Wd, S, npcApply(Wd, NST, NP.sp), Wd.start + round);
    refreshNpc();
    planLn = S.map(s => s.ln || 0);
    warned = false;
    {
      const m1 = clearedMask(S);
      Wd.blocks.forEach(b => {
        if (m1 & (1 << b.id) && !(clr0 & (1 << b.id)))
          msgs.push(
            `${VT[b.need].n} hat ${b.art === "brand" ? "den Brand gelöscht" : b.art === "unfall" ? "beim Unfall geholfen" : "die Sperrung geräumt"}. Die Strasse ist wieder frei.`
          );
      });
    }
    if (AUF) {
      auftraege.auAfter(before, now, msgs);
      update();
      return;
    }
    S.forEach((s, i) => {
      const v = Wd.vehicles[i],
        B = bodyAt(v, s.s);
      if (s.stopIdx > before[i].stopIdx) {
        const st = v.stops[before[i].stopIdx];
        fx.push({ type: "text", t: st.deliver && !FUSS ? "Pizza ✓" : "Halt ✓", x: B.cx, y: B.cy - 20, c: pcol(v.pi), t0: now, life: 1300 });
        msgs.push(
          st.deliver && FUSS
            ? `${v.person} ist fertig bei: ${st.name}.`
            : st.deliver
              ? `${v.person} hat die Pizza bei ${st.name} abgegeben.`
              : `${v.person} hat in ${st.name} gehalten.`
        );
      }
      if (s.arrived && !before[i].arrived) {
        arrivedAt[i] = Wd.start + round;
        fx.push({ type: "stars", x: B.cx, y: B.cy, c: pcol(v.pi), t0: now, life: 1100 });
        ding();
        msgs.push(
          `${v.person} ist ${atPlace(v.to)} angekommen${v.deadline != null ? (arrivedAt[i] <= v.deadline ? ", rechtzeitig." : ", aber zu spät.") : "."}`
        );
      }
    });
    S.forEach((s, i) => {
      const v = Wd.vehicles[i];
      if (v.deadline == null || s.arrived || s.gone || knappW.has(i)) return;
      const left = v.deadline - (Wd.start + round),
        need = Math.ceil(Math.max(0, v.goal - s.s) / Math.max(1, (v.t && v.t.max) || 3));
      if (left >= 0 && need >= left - 1) {
        knappW.add(i);
        const B = bodyAt(v, s.s);
        fx.push({ type: "text", t: "Frist knapp!", x: B.cx, y: B.cy - 24, c: "#cf2059", t0: now, life: 1700 });
        tick();
      }
    });
    if (S.every(s => s.arrived) && fuss().fertig()) {
      finished = true;
      setTimeout(fanfare, 380);
      if (MEINE) MEINE.forget(curText);
      const withD = Wd.vehicles.filter(v => v.deadline != null),
        zuFuss = fuss().puenktlich(),
        alleN = withD.length + zuFuss.length,
        met = withD.filter(v => arrivedAt[v.id] <= v.deadline).length + zuFuss.filter(Boolean).length,
        stars = alleN ? Math.round((met / alleN) * 3) : 3;
      SPUR.ende({ sterne: stars, max: 3, extra: { mitWunsch: alleN, puenktlich: met } });
      const head = alleN
        ? met === alleN
          ? "Alle Pläne haben geklappt."
          : `${met} von ${alleN} Plänen haben geklappt.`
        : "Alle sind angekommen.";
      const nxt =
        lvl < 0 ? [["✎ Weiter bauen", () => fussBau().oeffnen()]] : lvl < NB - 1 ? [["Nächste Welt", () => loadLevel(lvl + 1)]] : [];
      /* Schluss: Ankunftszeiten aller und der schnellste Weg (Rückmeldung 10.12.2026) */
      const schnellHtml = AUF
        ? ""
        : erklaereText({
            art: "welt",
            E,
            txt: curText,
            verkehr: stufe(),
            fz: Wd.vehicles.map((v, i) => ({ name: v.person || v.label, du: arrivedAt[i], wunsch: v.deadline })).concat(fuss().ankunft()),
            fmt: fmtTime,
            wort: fuss().an() ? "Wer" : "Fahrzeug"
          });
      endMsg = () => {
        say(
          `${"★".repeat(stars)}${"☆".repeat(3 - stars)}  ${head} ${met === alleN && Wd.outro ? Wd.outro : ""}`,
          "good",
          nxt.concat(
            [["Nochmals spielen", () => loadLevel(lvl)]],
            !AUF && NET.mode !== "player" && history.length > 1 ? [["▶ Wiederholung", replay]] : []
          )
        );
        if (schnellHtml) anhaengen(schnellHtml, NET);
      };
      endMsg();
    } else {
      const w = bahnSicht.soonWarn();
      say(
        msgs.concat(w ? [w] : []).join(" ") || "Wie geht es weiter? Besprecht die nächste Runde.",
        w ? "warn" : msgs.length ? "good" : ""
      );
    }
    update();
  }
  /* ---------- Aufträge (Einzelspiel) ---------- */
  const auftraege = auftraegeFn({
    /* Schluss bei Aufträgen: Meldung merken, damit die Wiederholung danach wieder dahin zurückkehrt */
    endWith(fn) {
      endMsg = () => fn(NET.mode !== "player" && history.length > 1 ? [["▶ Wiederholung", replay]] : []);
      endMsg();
    },
    get NET() {
      return NET;
    },
    get $() {
      return $;
    },
    get JB() {
      return JB;
    },
    set JB(q) {
      JB = q;
    },
    get lvl() {
      return lvl;
    },
    set lvl(q) {
      lvl = q;
    },
    get Wd() {
      return Wd;
    },
    set Wd(q) {
      Wd = q;
    },
    get S() {
      return S;
    },
    set S(q) {
      S = q;
    },
    get plan() {
      return plan;
    },
    set plan(q) {
      plan = q;
    },
    get round() {
      return round;
    },
    set round(q) {
      round = q;
    },
    get history() {
      return history;
    },
    set history(q) {
      history = q;
    },
    get finished() {
      return finished;
    },
    set finished(q) {
      finished = q;
    },
    get anim() {
      return anim;
    },
    set anim(q) {
      anim = q;
    },
    get fx() {
      return fx;
    },
    set fx(q) {
      fx = q;
    },
    get arrivedAt() {
      return arrivedAt;
    },
    set arrivedAt(q) {
      arrivedAt = q;
    },
    get planLn() {
      return planLn;
    },
    set planLn(q) {
      planLn = q;
    },
    get NST() {
      return NST;
    },
    set NST(q) {
      NST = q;
    },
    get trafficOn() {
      return trafficOn;
    },
    set trafficOn(q) {
      trafficOn = q;
    },
    get refreshNpc() {
      return refreshNpc;
    },
    get ding() {
      return ding;
    },
    get fanfare() {
      return fanfare;
    },
    get auSel() {
      return auSel;
    },
    set auSel(q) {
      auSel = q;
    },
    get loadLevel() {
      return loadLevel;
    },
    get buildMap() {
      return buildMap;
    },
    set buildMap(q) {
      buildMap = q;
    },
    get buildCards() {
      return buildCards;
    },
    get update() {
      return update;
    },
    set update(q) {
      update = q;
    },
    get say() {
      return say;
    },
    get trafficUi() {
      return trafficUi;
    },
    get bahnSicht() {
      return bahnSicht;
    }
  });
  /* Wiederholung (gemeinsam mit «Eine Strasse», src/wiederholung.js). Bei Aufträgen kommen die Wege der Fahrzeuge mit. */
  const rpSet = (f, von) => {
    fuss().setze(f, von);
    if (AUF && f.VR) auftraege.auRestore(f);
    S = f.S;
    NST = f.N || NST;
    round = f.round;
    plan = f.plan;
    planLn = f.planLn || S.map(() => 0);
    arrivedAt = f.arrivedAt;
    holdOv = holdNpc = null;
    bahnSicht.holdPos = bahnSicht.holdTr = null;
    refreshNpc();
  };
  RP = createReplay({
    history: () => history,
    busy: () => !!anim,
    snapshot: () => ({ S, N: NST, round, plan, planLn, arrivedAt, ...fuss().stand(), ...(AUF ? auftraege.auSnap() : {}) }),
    apply: f => {
      rpSet(f);
      fx = [];
    },
    animTo: (f, ms, done) => {
      const R0 = Wd.vehicles.map(v => v.route),
        from0 = S.map(s => s.s),
        nFrom = NST.map(q => q.s);
      rpSet(f, true);
      const from = from0.map((s, i) => (Wd.vehicles[i].route === R0[i] ? s : S[i].s)); /* neuer Auftrag, neuer Weg: dort nicht gleiten */
      anim = {
        from,
        to: S.map(s => s.s),
        nFrom: nFrom.length === NST.length ? nFrom : null,
        nTo: NST.map(q => q.s),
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
      rpSet(f);
      planLn = f.planLn;
      finished = true;
      fx = [];
      update();
      if (endMsg) endMsg();
    },
    say: (t, k, b) => say(t, k, b),
    redraw: () => update(),
    positions: () => {
      const now = performance.now(),
        P = curPos(now),
        O = curOv(now);
      return Wd.vehicles.map((v, i) => {
        if (S[i].gone || !v.route) return null;
        const B = E.bodyAt(v, P[i], O[i] || 0);
        return [B.cx, B.cy];
      });
    },
    drawTrail: P => {
      if (gTrail) gTrail.remove();
      gTrail = null;
      if (!P) return;
      gTrail = el("g", { class: "trail", "pointer-events": "none" }, gVeh ? gVeh.parentNode : svg);
      if (gVeh) gVeh.parentNode.insertBefore(gTrail, gVeh);
      P.forEach((pts, i) => {
        if (pts.length > 1)
          el(
            "polyline",
            {
              points: pts.map(p => p.map(n => n.toFixed(1)).join(",")).join(" "),
              fill: "none",
              stroke: pcol(Wd.vehicles[i].pi),
              "stroke-width": 4,
              "stroke-dasharray": "2 6",
              "stroke-linecap": "round",
              opacity: 0.75
            },
            gTrail
          );
      });
    }
  });
  const replay = () => RP.start();
  function undo() {
    if (anim || (RP && RP.running) || !history.length) return;
    bahnSicht.holdPos = bahnSicht.holdTr = null;
    const hh = history.pop();
    if (AUF && hh.VR) auftraege.auRestore(hh);
    S = hh.S;
    NST = hh.N || NST;
    round = hh.round;
    holdNpc = null;
    plan = hh.plan;
    planLn = hh.planLn || S.map(() => 0);
    holdOv = null;
    arrivedAt = hh.arrivedAt;
    finished = false;
    fuss().setze(hh);
    fx = [];
    refreshNpc();
    if (AUF && hh.VR) {
      buildMap();
      buildCards();
    }
    say("Eine Runde zurück.");
    update();
  }

  /* ---------- Zoom ---------- */
  function setZoom(z) {
    /* grosse Karten: so weit hinaus, bis die ganze Karte Platz hat */
    zoom = Math.max(grosseKarte() || (Wd && Wd.haeuser) ? Math.min(0.45, ganzZoom()) : 0.45, Math.min(3, z));
    svg.setAttribute("width", VB.w * zoom);
    svg.setAttribute("height", VB.h * zoom);
    kartenbild.zoom(zoom);
    drawUeber();
  }
  const mitEbenen = () => E.EBENEN.some(e => Object.keys((Wd.ebenen || {})[e] || {}).length);
  const grosseKarte = () => !!Wd && Wd.cols * Wd.rows > 1500;
  function ganzZoom() {
    const g = Math.min(($("mapwrap").clientWidth - 6) / VB.w, Math.max(300, window.innerHeight * 0.8) / VB.h);
    return g > 0 ? g : 0.45;
  }
  /* Übersicht (stark herausgezoomt): Städtenamen gross, jedes Fahrzeug als Punkt */
  const inUeber = () => grosseKarte() && zoom < 0.2;
  function drawUeber() {
    const kn = $("uebersicht"),
      gross = grosseKarte() && ganzZoom() < 0.2;
    if (kn) {
      kn.hidden = !gross;
      kn.textContent = inUeber() ? "🔍 Nahe" : "🗺 Übersicht";
    }
    if (!gUeber) return;
    gHit.setAttribute("pointer-events", inUeber() ? "none" : "auto"); /* in der Übersicht springt jedes Antippen hinein */
    gUeber.innerHTML = "";
    if (!inUeber() || !Wd) return;
    const px = 1 / zoom;
    Wd.vehicles.forEach((v, i) => {
      if (!S[i] || S[i].gone) return;
      const B = bodyAt(v, S[i].s, S[i].ln || 0);
      el("circle", { cx: B.cx, cy: B.cy, r: 4.5 * px, fill: pcol(v.pi), stroke: "#fff", "stroke-width": 1.5 * px }, gUeber);
    });
    (Wd.gebiete || []).forEach(q => {
      const m = Wd.wabe ? E.center({ x: q.x, y: q.y, wabe: true }) : [q.x * T, q.y * T];
      el(
        "text",
        {
          x: m[0],
          y: m[1],
          "text-anchor": "middle",
          class: "hand",
          "font-size": 14 * px,
          "font-weight": 700,
          fill: C.ink,
          stroke: "#fff",
          "stroke-width": 3.5 * px,
          "stroke-linejoin": "round",
          "paint-order": "stroke"
        },
        gUeber
      ).textContent = q.name;
    });
  }
  /* Aus der Übersicht an eine Stelle der Karte hinein (Kartenkoordinaten) */
  function naheZu(x, y) {
    const w = $("mapwrap");
    setZoom(0.6);
    w.scrollLeft = (x - VB.x) * zoom - w.clientWidth / 2;
    w.scrollTop = (y - VB.y) * zoom - w.clientHeight / 2;
    if (w.clientHeight > window.innerHeight)
      window.scrollTo({
        top: window.scrollY + w.getBoundingClientRect().top + (y - VB.y) * zoom - window.innerHeight * 0.4,
        behavior: "auto"
      });
  }
  function fitZoom() {
    if (grosseKarte() && ganzZoom() < 0.2) return setZoom(ganzZoom()); /* sehr grosse Karte: zuerst die Übersicht */
    /* Ausschnitt einer Stadtkarte auf dem Handy: nah genug zum Tippen, das erste Fahrzeug in der Mitte */
    if (Wd && Wd.haeuser && !grosseKarte() && ganzZoom() < 0.36) {
      setZoom(0.36);
      if (S && Wd.vehicles.length) {
        const b = bodyAt(Wd.vehicles[0], S[0].s, S[0].ln || 0),
          w = $("mapwrap");
        w.scrollLeft = (b.cx - VB.x) * zoom - w.clientWidth / 2;
        w.scrollTop = (b.cy - VB.y) * zoom - w.clientHeight / 2;
      }
      return;
    }
    const w = $("mapwrap").clientWidth - 6,
      hh = document.body.classList.contains("grossbild") ? $("mapwrap").clientHeight - 6 : Math.max(420, window.innerHeight * 0.78);
    setZoom(Math.max(0.55, Math.min(1.7, w / VB.w, hh / VB.h)));
  }

  /* ---------- Eigene Welten (Text) ---------- */
  /* ---------- Fehler auf der Karte markieren ---------- */
  let errMarks = [];
  const { drawErr, setErr, showErrors } = makeFehler({
    get Wd() {
      return Wd;
    },
    get errMarks() {
      return errMarks;
    },
    set errMarks(v) {
      errMarks = v;
    },
    get svg() {
      return svg;
    },
    get TILE() {
      return TILE;
    },
    get el() {
      return el;
    },
    get $() {
      return $;
    },
    get baukasten() {
      return baukasten;
    },
    get setText() {
      return setText;
    },
    get lvl() {
      return lvl;
    },
    get buildNav() {
      return buildNav;
    },
    get loadLevel() {
      return loadLevel;
    }
  });
  function newLevel(t) {
    customs.push(t);
    saveCustoms();
    buildNav();
    loadLevel(NB + customs.length - 1);
    openMenu("ed");
  }
  $("newLvl").onclick = () => newLevel(TPL_W.replace(/^name: (.*)$/m, (m, n) => "name: " + n + " " + (customs.length + 1)));
  $("copyLvl").onclick = () => newLevel(ohneKennung(getText(lvl)).replace(/^name: (.*)$/m, (m, n) => `name: ${n} (Kopie)`));
  $("delLvl").onclick = e => {
    const b = e.currentTarget;
    if (b.dataset.sure !== "1") {
      b.dataset.sure = "1";
      b.textContent = "Wirklich löschen?";
      setTimeout(() => {
        b.dataset.sure = "";
        b.textContent = "Welt löschen";
      }, 3500);
      return;
    }
    b.dataset.sure = "";
    b.textContent = "Welt löschen";
    customs.splice(lvl - NB, 1);
    saveCustoms();
    buildNav();
    loadLevel(Math.min(lvl, NB + customs.length - 1));
  };
  function buildNav() {
    levelSelect(
      lvl,
      LV.concat(customs).map((t, i) => ({
        i,
        name: (t.match(/^name:\s*(.*)$/m) || [, "Welt"])[1],
        stufe: (t.match(/^stufe:\s*(.*)$/m) || [])[1],
        kap: (t.match(/^kapitel:\s*(.*)$/m) || [])[1],
        own: isCustom(i)
      })),
      i => loadLevel(i),
      [
        [
          "🗂 Hauptkarten",
          () =>
            openCards({
              kind: "welt",
              title: AUF ? "Aufträge: Hauptkarten" : FUSS ? "Zu Fuss: Hauptkarten" : "Kachelwelt: Hauptkarten",
              cur: lvl,
              items: LV.map((t, i) => ({ i, text: t, own: false })) /* «Levels» = die eingebauten; eigene unter «📁 Meine» */,
              onPick: i => loadLevel(i)
            }),
          "cardsBtn"
        ],
        [
          "✎ Bauen",
          () => {
            if (FUSS) fussBau().oeffnen();
            else if (BAU) BAU.toggle();
          },
          "bauBtn"
        ],
        ...(FUSS ? [] : [["📁 Eigene Karten", () => MEINE.toggle(), "meineBtn"]]),
        ...(AUF || FUSS ? [] : [["⚄ Zufall", () => baukasten.newRandomWorld()]])
      ],
      { ordner: true }
    );
    if (MEINE) MEINE.render();
  }
  SAM = sammlung({
    kind: AUF ? "auftrag" : "welt",
    template: TPL_W,
    customs: () => customs,
    add: t => {
      customs.push(t);
      saveCustoms();
      buildNav();
      return customs.length - 1;
    },
    load: k => loadLevel(NB + k),
    /* Kennung eingesetzt oder neuer Stand vom Original: nur speichern */
    fix: (k, t) => {
      customs[k] = t;
      saveRaw();
      if (lvl === NB + k) {
        curText = t;
        try {
          if (baukasten.M) baukasten.M.kid = (t.match(/^kennung:\s*(\S+)/m) || [])[1]; /* Baukasten schreibt die Kennung weiter */
        } catch (e) {}
        const ta = $("lvtext");
        if (ta && document.activeElement !== ta) ta.value = t;
      }
      buildNav();
      if (MEINE) MEINE.render();
    },
    /* Original wurde gelöscht (unveränderte fremde Karte) */
    remove: k => {
      customs.splice(k, 1);
      saveRaw();
      buildNav();
      if (lvl >= NB + k) loadLevel(Math.max(0, Math.min(lvl - (lvl > NB + k ? 1 : 0), NB + customs.length - 1)));
      if (MEINE) MEINE.render();
    },
    changed: () => {
      if (MEINE) MEINE.render();
    }
  });
  MEINE = meine({
    kind: AUF ? "auftrag" : "welt",
    sammlung: SAM,
    autor,
    edit: i => {
      loadLevel(i);
      if (BAU) BAU.edit();
    },
    customs: () => customs.map((t, k) => ({ i: NB + k, name: (t.match(/^name:\s*(.*)$/m) || [, "Welt"])[1] })),
    load: i => loadLevel(i),
    rename: (i, n) => {
      customs[i - NB] = customs[i - NB].replace(/^name:.*$/m, "name: " + n.replace(/\n/g, " "));
      saveCustoms();
      buildNav();
      if (lvl === i) {
        $("lvname").textContent = n;
        curText = getText(i);
      }
    },
    del: i => {
      customs.splice(i - NB, 1);
      saveCustoms();
      buildNav();
      if (lvl >= i) loadLevel(Math.min(Math.max(NB, lvl - (lvl > i ? 1 : 0)), NB + customs.length - 1));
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
    share: i => teilenLevel("welt", getText(i)),
    shareKarte: (id, n) => teilenKarte("welt", id, n)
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
        buildNav();
        k = customs.length - 1;
      }
      loadLevel(NB + k);
      say("Geteiltes Level geladen. Es liegt jetzt auch bei «Meine».", "good");
    });
  };
  if (GETEILT.def) GETEILT.fn();

  /* ---------- Menü ---------- */
  function openMenu(sec) {
    if (sec && $(sec)) {
      $(sec).open = true;
      setTimeout(() => $(sec).scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" }), 40);
    }
  }
  $("menuBtn").onclick = () => setMenu($("menu").hidden);
  $("menuClose").onclick = () => setMenu(false);
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !$("menu").hidden) setMenu(false);
  });
  /* ---------- Start ---------- */
  $("go").onclick = go;
  if ($("goMap")) $("goMap").onclick = go;
  $("undo").onclick = undo;
  $("restart").onclick = () => loadLevel(lvl);
  $("kies").onclick = () => {
    if (NET.mode === "player") {
      netSend({ type: "warn" });
      return;
    }
    warned = true;
    fx.push({ type: "text", t: "Achtung, Kies!", x: VB.w / 2, y: 30, c: C.alert, t0: performance.now(), life: 1300 });
    honk();
    update();
  };
  $("trafficBtn").onclick = () => {
    G.setTrafficStufe(naechste(stufe()));
  };
  const { dienstUi, drawLotse } = makeDienst({
    get $() {
      return $;
    },
    get say() {
      return say;
    },
    get NET() {
      return NET;
    },
    get G() {
      return G;
    },
    get svg() {
      return svg;
    },
    get anim() {
      return anim;
    },
    get finished() {
      return finished;
    },
    get svgPt() {
      return svgPt;
    },
    get TILE() {
      return TILE;
    },
    get E() {
      return E;
    },
    get Wd() {
      return Wd;
    },
    get gNpcG() {
      return gNpcG;
    },
    get el() {
      return el;
    },
    get STREETS() {
      return STREETS;
    },
    get DIR() {
      return DIR;
    },
    get C() {
      return C;
    }
  });
  function trafficUi() {
    const b = $("trafficBtn");
    b.textContent = knopfText(stufe());
    b.title = "Grauer Verkehr: an, weniger (die Hälfte) oder aus";
    b.classList.toggle("on", trafficOn);
    b.setAttribute("aria-pressed", trafficOn);
  }
  trafficUi();
  $("snd").onclick = () => {
    sound = !sound;
    SND.on = sound;
    $("snd").firstChild.textContent = sound ? "🔊" : "🔇";
  };
  $("paper").onclick = () => {
    karo = !karo;
    $("paper").textContent = "Papier: " + (karo ? "Karo" : "weiss");
    try {
      localStorage.setItem("av-karo", karo ? "1" : "0");
    } catch (e) {}
    buildMap();
  };
  $("gridBtn").onclick = () => {
    showGrid = !showGrid;
    $("gridBtn").textContent = "Kacheln: " + (showGrid ? "sichtbar" : "aus");
    buildMap();
  };
  addEventListener("av-grossbild", () => fitZoom()); /* Grossbild an/aus: Karte passend einpassen */
  {
    /* grosse Karten: Übersicht über alles, antippen führt hinein */
    const kn = document.createElement("button");
    kn.type = "button";
    kn.id = "uebersicht";
    kn.hidden = true;
    kn.className = "uebersicht";
    $("mapbox").append(kn);
    kn.onclick = () => {
      if (inUeber()) {
        const B = bodyAt(Wd.vehicles[0], S[0].s, S[0].ln || 0);
        return naheZu(B.cx, B.cy);
      }
      zoomKeep(kn, $("mapwrap"), () => setZoom(ganzZoom()));
      $("mapwrap").scrollIntoView({ block: "center" });
      say("Übersicht: Tippe auf eine Stelle, um dorthin zu springen.");
    };
    svg.addEventListener(
      "click",
      e => {
        if (!inUeber()) return;
        const r = svg.getBoundingClientRect();
        e.stopPropagation();
        naheZu(VB.x + (e.clientX - r.left) / zoom, VB.y + (e.clientY - r.top) / zoom);
      },
      true
    );
    drawUeber();
  }
  zweiFinger($("mapwrap"), svg, { gilt: () => !!Wd && !!Wd.haeuser && !drag, lies: () => zoom, setze: setZoom });
  $("zoomIn").onclick = () => zoomKeep($("zoomIn"), $("mapwrap"), () => setZoom(zoom * 1.2));
  $("zoomOut").onclick = () => zoomKeep($("zoomOut"), $("mapwrap"), () => setZoom(zoom / 1.2));

  const boot = () => {
    $("paper").textContent = "Papier: " + (karo ? "Karo" : "weiss");
    buildNav();
    requestAnimationFrame(loop);
    netBoot();
    if (AUF && /\/leitung\/?$/.test(location.pathname))
      setTimeout(() => auftraege.auSet({ typen: ["pizza", "taxi", "paket"], jobs: null }), 300); /* Mehrspiel: alle drei Fahrzeuge */
    else if (
      AUF &&
      !(OPTS && OPTS.net) &&
      (/\/allein\/?$/.test(location.pathname) || !location.protocol.startsWith("http")) &&
      !/-bauen/.test(location.pathname + hash())
    )
      setTimeout(() => {
        if (!document.body.classList.contains("bauen") && !document.getElementById("newdlg")) auftraege.auStart();
      }, 300);
  };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(boot);
  else boot();

  const { curNpc, drawNpc, verkehrHTML } = makeVerkehrBild({
    get anim() {
      return anim;
    },
    get npcPos() {
      return npcPos;
    },
    get NST() {
      return NST;
    },
    get holdNpc() {
      return holdNpc;
    },
    get sample() {
      return sample;
    },
    get Wd() {
      return Wd;
    },
    get TILE() {
      return TILE;
    },
    get gVehO() {
      return gVehO;
    },
    get gNpc() {
      return gNpc;
    },
    get gNpcG() {
      return gNpcG;
    },
    get drawLotse() {
      return drawLotse;
    },
    get round() {
      return round;
    },
    get npcActive() {
      return npcActive;
    },
    get bodyAt() {
      return bodyAt;
    },
    get drawVehicle() {
      return drawVehicle;
    },
    get C() {
      return C;
    },
    get E() {
      return E;
    },
    get el() {
      return el;
    },
    get finished() {
      return finished;
    },
    get NP() {
      return NP;
    },
    get lane() {
      return lane;
    },
    get npcWaiting() {
      return npcWaiting;
    },
    get WHY_DE() {
      return WHY_DE;
    },
    get fmtTime() {
      return fmtTime;
    },
    get esc() {
      return esc;
    }
  });
  /* ---------- Gleise, Bahnhof, Schranken, Züge ---------- */
  const bahnSicht = bahnSichtFn({
    get NET() {
      return NET;
    },
    get reduce() {
      return reduce;
    },
    get $() {
      return $;
    },
    get Wd() {
      return Wd;
    },
    set Wd(q) {
      Wd = q;
    },
    get S() {
      return S;
    },
    set S(q) {
      S = q;
    },
    get plan() {
      return plan;
    },
    set plan(q) {
      plan = q;
    },
    get round() {
      return round;
    },
    set round(q) {
      round = q;
    },
    get anim() {
      return anim;
    },
    set anim(q) {
      anim = q;
    },
    get gBlk() {
      return gBlk;
    },
    set gBlk(q) {
      gBlk = q;
    },
    get gFog() {
      return gFog;
    },
    set gFog(q) {
      gFog = q;
    },
    get gLot() {
      return gLot;
    },
    set gLot(q) {
      gLot = q;
    },
    get update() {
      return update;
    },
    set update(q) {
      update = q;
    },
    get say() {
      return say;
    },
    get verkehrHTML() {
      return verkehrHTML;
    }
  });

  /* ---------- Zufall: Wer fährt was? ---------- */
  let DRV = [],
    DRVN = [];
  try {
    DRVN = JSON.parse(localStorage.getItem("av-drv") || "[]");
  } catch (e) {}
  function drawDrivers() {
    if (!Wd) return;
    DRV = Wd.vehicles.map(() => "");
    if (!DRVN.length) {
      showDrivers();
      return;
    }
    const ids = shuffle(Wd.vehicles.map((v, i) => i)),
      nm = shuffle(DRVN);
    ids.forEach((i, k) => {
      DRV[i] = nm[k % nm.length];
    });
    showDrivers();
  }
  function showDrivers() {
    if (!Wd) return;
    Wd.vehicles.forEach((v, i) => {
      const e = $("drv" + i);
      if (!e) return;
      const n = DRV[i];
      e.hidden = !n;
      e.textContent = n ? `Fährt: ${n}` : "";
    });
  }
  $("drawform").onsubmit = e => {
    e.preventDefault();
    DRVN = $("drawnames")
      .value.split(/[,;\n]+/)
      .map(s => s.trim())
      .filter(Boolean);
    try {
      localStorage.setItem("av-drv", JSON.stringify(DRVN));
    } catch (e) {}
    drawDrivers();
    if (DRVN.length) say(`Das Los hat entschieden: ${Wd.vehicles.map((v, i) => `${DRV[i]} fährt ${v.label}`).join(", ")}.`, "good");
  };
  $("drawclear").onclick = () => {
    DRVN = [];
    $("drawnames").value = "";
    try {
      localStorage.setItem("av-drv", "[]");
    } catch (e) {}
    drawDrivers();
  };
  $("drawnames").value = DRVN.join(", ");
  $("netrandom").onclick = () => {
    const pl = NET.clients.filter(c => c.role !== "host");
    if (!pl.length) {
      say("Noch keine Geräte verbunden.", "bad");
      return;
    }
    const ids = shuffle(Wd.vehicles.map((v, i) => i)),
      ps = shuffle(pl);
    ids.forEach((i, k) => {
      NET.assign[i] = ps[k % ps.length].id;
    });
    NET.ready = {};
    renderNetPanel();
    update();
    say("Das Los hat die Fahrzeuge verteilt.", "good");
  };

  /* ---------- Gemeinsam spielen im WLAN ---------- */

  /* ---------- Baukasten V2 ---------- */
  const baukasten = baukastenFn({
    get AUF() {
      return AUF;
    },
    get BAU() {
      return BAU;
    },
    set BAU(q) {
      BAU = q;
    },
    get $() {
      return $;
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
    get lvl() {
      return lvl;
    },
    set lvl(q) {
      lvl = q;
    },
    get Wd() {
      return Wd;
    },
    set Wd(q) {
      Wd = q;
    },
    get loadLevel() {
      return loadLevel;
    },
    get say() {
      return say;
    },
    get buildNav() {
      return buildNav;
    }
  });

  /* Cockpit überall, auch in «Alles zusammen» (seit 18.12.2026 mit Führerstand, Schiffsbrücke und Flugzeug-Cockpit) */
  /* zu Fuss: eigene 3D-Ansicht mit den Leuten auf dem Trottoir, siehe welt-fuss-3d.js */
  const cockpitAnschluss = FUSS ? () => document.body.classList.add("v-top") : makeCockpitAnschluss;
  const ckAnschluss = cockpitAnschluss({
    get drawPlace() {
      return drawPlace;
    },
    set drawPlace(v) {
      drawPlace = v;
    },
    get el() {
      return el;
    },
    get CK_PL() {
      return CK_PL;
    },
    get tree() {
      return tree;
    },
    set tree(v) {
      tree = v;
    },
    get CK_TR() {
      return CK_TR;
    },
    get buildMap() {
      return buildMap;
    },
    set buildMap(v) {
      buildMap = v;
    },
    get CK_SG() {
      return CK_SG;
    },
    get CKo() {
      return CKo;
    },
    set CKo(v) {
      CKo = v;
    },
    get update() {
      return update;
    },
    set update(v) {
      update = v;
    },
    get createCockpit() {
      return createCockpit;
    },
    get Wd() {
      return Wd;
    },
    get round() {
      return round;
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
    get lvl() {
      return lvl;
    },
    get trafficOn() {
      return trafficOn;
    },
    get svg() {
      return svg;
    },
    get T() {
      return T;
    },
    get gPics() {
      return gPics;
    },
    get gPlan() {
      return gPlan;
    },
    get gGhost() {
      return gGhost;
    },
    get gVeh() {
      return gVeh;
    },
    get bahnSicht() {
      return bahnSicht;
    },
    get gNpc() {
      return gNpc;
    },
    get gNpcG() {
      return gNpcG;
    },
    get gFog() {
      return gFog;
    },
    get gFx() {
      return gFx;
    },
    get gHit() {
      return gHit;
    },
    get gBlk() {
      return gBlk;
    },
    get LAST_PRUNED() {
      return LAST_PRUNED;
    },
    get PLAN_R() {
      return PLAN_R;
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
    get canCtl() {
      return canCtl;
    },
    get allowed() {
      return allowed;
    },
    get warned() {
      return warned;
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
    get HT() {
      return HT;
    },
    get E() {
      return E;
    },
    get lotLeave() {
      return lotLeave;
    },
    get lotPose() {
      return lotPose;
    },
    get lotEnter() {
      return lotEnter;
    },
    get lotEnterPose() {
      return lotEnterPose;
    },
    get parkInAng() {
      return parkInAng;
    },
    get bodyAt() {
      return bodyAt;
    },
    get fx() {
      return fx;
    },
    get curNpc() {
      return curNpc;
    },
    get npcActive() {
      return npcActive;
    },
    get NST() {
      return NST;
    },
    get C() {
      return C;
    },
    get NP() {
      return NP;
    },
    get npcWaiting() {
      return npcWaiting;
    },
    get WHY_DE() {
      return WHY_DE;
    },
    get clearedMask() {
      return clearedMask;
    },
    get blockOn() {
      return blockOn;
    },
    get tileAt() {
      return tileAt;
    },
    get lane() {
      return lane;
    },
    get sample() {
      return sample;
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
  D3 = makeWelt3d({ A: ckAnschluss, welt: () => Wd, zeichne: () => (dirty = true) });
  D3.neu();
  /* ---------- Schritt 4: Welten-Editor auf der Karte, Zeichnungen, gemeinsam bauen ---------- */
  {
    const _fp = baukasten.fromParsed;
    baukasten.fromParsed = P => {
      const m = _fp(P);
      m.pics = (P.pics || []).map(q => ({ ...q }));
      m.bilder = { ...(P.bilder || {}) };
      m.looks = JSON.parse(JSON.stringify(P.looks || {}));
      m.ortLooks = { ...(P.ortLooks || {}) };
      return m;
    };
    const _tt = baukasten.toTextW;
    baukasten.toTextW = m => _tt(m) + picLines(m);
    const _bm2 = buildMap;
    buildMap = function () {
      const r = _bm2.apply(this, arguments);
      try {
        gPics = drawPics(svg, Wd, T, gVeh);
      } catch (e) {
        console.warn(e);
      }
      if (BAU) BAU.afterMap();
      return r;
    };
  }
  BAU = attachWeltBau(
    {
      AUF,
      M: () => baukasten.M,
      W: () => Wd,
      svg: () => svg,
      T,
      streets: () =>
        Object.entries(STREETS)
          .filter(([k]) => !STREETS[k].bridge)
          .map(([k, s]) => [k, s.n]),
      commit: (r, n) => baukasten.commit(r, n),
      setBrush: (b, k) => {
        baukasten.brush = b;
        baukasten.brushKind = k;
        baukasten.strokeStart();
      },
      paintCell: (x, y) => baukasten.paintCell(x, y),
      pick: (x, y) => baukasten.pick(x, y),
      fixAround: (x, y) => {
        if (baukasten.M && baukasten.inside(x, y)) {
          baukasten.normTile(x, y);
          baukasten.fixRail(x, y);
        }
      },
      lvl: () => lvl,
      isCustom: i => isCustom(i),
      getText: i => getText(i),
      setText: (i, t) => setText(i, t),
      addCustom: t => {
        customs.push(t);
        saveCustoms();
        buildNav();
        return NB + customs.length - 1;
      },
      markCopy: i => {
        if (SAM && isCustom(i)) SAM.markCopy(i - NB);
      },
      copy: () => {
        customs.push(ohneKennung(getText(lvl)).replace(/^name: (.*)$/m, (m, n) => `name: ${n} (eigene)`));
        saveCustoms();
        buildNav();
        loadLevel(NB + customs.length - 1);
      },
      load: (i, keep) => {
        loadLevel(i, keep);
        if (keep && Wd) {
          baukasten.M = baukasten.fromParsed(Wd);
          baukasten.lastText = getText(i);
          $("lvtext").value = baukasten.lastText;
          baukasten.buildBuilder();
        }
      },
      parse: t =>
        parseWorld(
          t
        ) /* fürs gemeinsame Bauen: auch eine Welt mit Fehlern (z. B. zwei Fahrzeuge am gleichen Start) muss als Änderung ankommen, sonst geht sie verloren */,
      model: t => {
        try {
          return baukasten.fromParsed(parseWorld(t));
        } catch (e) {
          return null;
        }
      },
      vehAt: (px, py) => {
        if (!Wd || !S) return -1;
        for (let i = Wd.vehicles.length - 1; i >= 0; i--) {
          const v = Wd.vehicles[i];
          if (S[i].gone) continue;
          let poly;
          if (S[i].lot) {
            const q = bahnSicht.parkSlot(i);
            if (!q) continue;
            poly = [
              [q.cx - q.w / 2, q.cy - q.h / 2],
              [q.cx + q.w / 2, q.cy - q.h / 2],
              [q.cx + q.w / 2, q.cy + q.h / 2],
              [q.cx - q.w / 2, q.cy + q.h / 2]
            ];
            if (px >= poly[0][0] && px <= poly[1][0] && py >= poly[0][1] && py <= poly[2][1]) return i;
            continue;
          }
          const B = bodyAt(v, S[i].s, S[i].ln || 0);
          if ((B.polys || [B.poly]).some(pl => pl && inPoly(px, py, pl))) return i;
        }
        return -1;
      },
      vehMenu: (i, e) => baukasten.vehPop(i, e),
      vehTypes: () =>
        Object.entries(VT)
          .filter(([, tt]) => !tt.rail)
          .map(([k, tt]) => [k, k === "kies" ? "Kiesfahrzeug" : tt.n])
          .concat([["zug", "Zug (auf dem Gleis)"]]),
      stampAt: (k, x, y) => baukasten.stampAt(k, x, y),
      addVehAt: (px, py, key, e) => {
        if (key === "zug") {
          const r = baukasten.addTrain();
          if (!r.ok) showPruefen([{ t: r.msg, kind: "bad" }]);
          return;
        }
        const P = Wd ? Object.values(Wd.places).filter(p => p.kind === "ort") : [];
        if (P.length < 2) {
          say("Zuerst zwei Orte an die Strassen setzen (Pinsel «Ort»).", "bad");
          return;
        }
        const d = p => Math.hypot(p.x * T + HT - px, p.y * T + HT - py),
          srt = P.slice().sort((a, b) => d(a) - d(b)),
          from = srt[0].name,
          to = (srt.find(p => p.x !== srt[0].x || p.y !== srt[0].y) || srt.find(p => p.name !== from) || srt[0]).name,
          n = baukasten.M.vehicles.length;
        const isLine = /bus|tram/.test(key) && Object.keys(baukasten.M.lines).length;
        baukasten.M.vehicles.push({
          key,
          line: isLine ? Object.keys(baukasten.M.lines)[0] : "",
          person: "Person " + String.fromCharCode(65 + (n % 26)),
          from,
          to,
          deadline: baukasten.M.start + 15,
          intent: ""
        });
        baukasten.commit(true);
        say(`Neues Fahrzeug bei ${from}. Im Fenster Person, Ziel und Zeit einstellen.`, "good");
        setTimeout(() => baukasten.vehPop(n, e), 50);
      },
      moveVeh: (i, px, py) => {
        const v = baukasten.M.vehicles[i];
        if (!v || v.line) return;
        let best = null,
          bd = 1e9;
        Object.values(Wd.places).forEach(p => {
          if (p.kind !== "ort") return;
          const d = Math.hypot(p.x * T + HT - px, p.y * T + HT - py);
          if (d < bd) {
            bd = d;
            best = p;
          }
        });
        if (!best || bd > T * 1.2) {
          say("Zieh das Fahrzeug zu einem Ort an der Strasse.", "bad");
          return;
        }
        if (best.name === v.to) {
          say("Dort ist schon das Ziel.", "bad");
          return;
        }
        v.from = best.name;
        baukasten.commit(true);
        say(`${v.person} startet jetzt bei ${best.name}.`, "good");
      },
      select: (x, y) => {
        baukasten.brush = "select";
        baukasten.sel = [x, y];
        baukasten.drawBrushes();
        baukasten.drawGrid();
        baukasten.drawInspector();
      },
      deselect: () => {
        baukasten.sel = null;
        baukasten.drawGrid();
        baukasten.drawInspector();
      },
      checklist: () => {
        const T = Object.values(baukasten.M.tiles || {});
        return [
          ["Strasse", T.some(t => t.type === "strasse")],
          ["2 Orte", (baukasten.M.places || []).length >= 2],
          ["1 Fahrzeug", (baukasten.M.vehicles || []).length >= 1]
        ];
      },
      setPressed: on => {
        /* Im Bau-Modus steht der Baukasten direkt unter der Karte */ const ed = $("ed"),
          mb = $("mapbox");
        if (on && ed && mb) {
          const tb = mb.nextElementSibling && mb.nextElementSibling.classList.contains("toolbar") ? mb.nextElementSibling : mb;
          tb.after(ed);
        }
      },
      openPanel: () => {
        openMenu("ed");
      },
      step: () => baukasten.STEP - 1,
      setStep: n => baukasten.setStep(n),
      steps: BSTEPS,
      newEmpty: () => {
        $("newLvl").click();
      },
      emptyText: () => TPL_W,
      templates: () =>
        Array.from({ length: NB + customs.length }, (_, i) => [
          i,
          (getText(i).match(/^name:\s*(.*)$/m) || [, "Welt " + (i + 1)])[1],
          isCustom(i) ? "Meine" : "Levels"
        ]),
      newNamed: (name, tpl) => {
        let t = tpl == null ? TPL_W : getText(tpl);
        t = /^name:/m.test(t) ? t.replace(/^name:.*$/m, "name: " + name) : "name: " + name + "\n" + t;
        newLevel(t);
      },
      say: (t, k, b) => say(t, k, b)
    },
    OPTS
  );
  BAU.start();
  if (FUSS && OPTS.fussBauen) setTimeout(() => fussBau().oeffnen(), 50);
}
