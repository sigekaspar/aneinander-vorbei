/* Spielart «Die Wabenwelt»: Strassen auf Sechsecken mit sanften Kurven, spitzen Ecken und Kreiseln.
   Eigener Motor (engine/wabe.js, aus dem Kachelwelt-Motor abgeleitet), gleiche Runden, Fahrzeuge und Regeln wie die Kachelwelt.
   Einzelspiel, Mehrspiel (net.js) und Bauen mit der Waben-Schreibweise. Analog: Spielheft Wabenwelt (druck/heft-waben.js). */
import { SPUR } from "../spur.js";
import * as E from "../engine/wabe.js";
import { LEVELS as BASIS, CUSTOM_TEMPLATE } from "../levels/waben.js";
import { GESAMT } from "../levels/gesamt.js";
import { fussLevels } from "../levels/fuss-welt.js";
import { makeFussBau, fussKarten } from "./fuss-bauen.js";
import { makeFuss } from "./welt-fuss.js";
import { textWahl } from "../levels/auswahl.js";
import { verkehrStufe, naechste, knopfText, inSpeicher } from "../verkehr-stufe.js";
import { erklaereText, anhaengen } from "../schnellster.js";
import { WABEN_AUFTRAEGE } from "../levels/waben-auftraege.js";
import { auftragLogik, TYP as AU_TYP } from "../engine/auftrag.js";
import { gemeinsamBauen, wabenTextTeilen, teilVon } from "../gemeinsambau.js";
import { bahnPanel } from "./gesamt-bahn.js";
/* nur die 5 gewählten Levels (src/levels/auswahl.js); Gesamt-Levels bleiben in den Daten */
const LEVELS_W = textWahl(BASIS, "waben");
const gesamtVon0 = i => (i >= BASIS.length && i < LEVELS_W.length ? GESAMT[i - BASIS.length] : null);
/* Aufträge (wie in der Kachelwelt), mit der Waben-Engine */
const AUL = auftragLogik(E);
/* «auftrag:» und «feierabend:» liest der Modus, der Rest ist eine normale Wabenwelt */
function auftragText(t) {
  const jobs = [],
    rest = [];
  let fe = null;
  String(t)
    .split("\n")
    .forEach(l => {
      const m = l.match(/^auftrag:\s*(\w+)\s*\|\s*([\d:]+)\s*\|\s*(.+?)\s*(?:→|->)\s*(.+?)\s*\|\s*([\d:]+)\s*\|\s*(.*)$/);
      if (m) jobs.push([m[1], m[2], m[3], m[4], m[5], m[6]]);
      else if (/^feierabend:/.test(l)) fe = l.replace(/^feierabend:\s*/, "").trim();
      else rest.push(l);
    });
  return { rest: rest.join("\n"), jobs, fe };
}
import { zeichneWelt, bbox, hexPts, pts, lotSlots, setBerg } from "../draw/waben.js";
import { drawBerg } from "./welt-hilfen.js";
setBerg(drawBerg);
import { pen, vehicleTop, PCOL, el, txt, INK } from "../draw/pen.js";
import { shell, levelSelect, say, playerCard, $, h, esc, honk, ding, fanfare, uiAudio, sound, miniVehicle, brum, wiederholungImMenue } from "../ui.js";
import { openKarten } from "../levelcards.js";
import { createReplay } from "../wiederholung.js";
import { createNet } from "../net.js";
import * as CHAT from "../chat.js";
import { makeWabenCockpit } from "./waben-cockpit.js";
import TippWorker from "../waben.worker.js?worker&inline";
import * as WB from "../wabenbau.js";

const store = {
  get(k, d) {
    try {
      const v = localStorage.getItem("av5-waben-" + k);
      return v == null ? d : v;
    } catch (e) {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem("av5-waben-" + k, v);
    } catch (e) {
      /* privat */
    }
  }
};
const hm = c => Math.floor(c / 60) + ":" + String(c % 60).padStart(2, "0");
const col = i => PCOL[i % PCOL.length];
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const WHY = { "keine freie Bahn bis zur Ausfahrt": "der Weg bis zur Ausfahrt ist nicht frei" };

export function start(root, OPTS = {}) {
  const AUF = !!OPTS.auftrag;
  const FUSS = !!OPTS.fuss; /* Welt «Zu Fuss» */
  const LEVELS = AUF ? WABEN_AUFTRAEGE : FUSS ? fussLevels("waben") : LEVELS_W;
  const UI = shell(root, FUSS ? "Zu Fuss · Wabe" : "Strasse · Wabe" + (AUF ? " · Aufträge" : ""));
  document.body.classList.add("waben");
  const MEINE = AUF ? "meine-auf" : FUSS ? "meine-fuss" : "meine";
  const meine = () => {
    try {
      return JSON.parse(store.get(MEINE, "[]"));
    } catch (e) {
      return [];
    }
  };
  const alle = () => LEVELS.concat(meine().map(m => m.txt));
  const LVKEY = AUF ? "lvl-auf" : FUSS ? "lvl-fuss" : "lvl";
  let JB = [];
  let lvl = Math.max(0, Math.min(+store.get(LVKEY, "0") || 0, alle().length - 1)),
    txt0 = "",
    Wd,
    S,
    plan,
    planLn,
    round,
    history,
    arrivedAt,
    finished,
    anim = null,
    tries = 0,
    regel = store.get("regel", "1") === "1",
    zoom = 1,
    tipp = null,
    fx = [],
    CK = null /* 3D-Welt */,
    RP = null /* Wiederholung */,
    endMsg = null,
    trafficOn = FUSS || store.get("verkehr", "1") !== "0",
    trafficWenig = !FUSS && store.get("verkehr", "1") === "w",
    NST = [],
    NP = { sp: [], why: [], T: 0 };
  /* grauer Verkehr (wie Kachelwelt V4): fährt nach festen Regeln, Absicht vorher grau angezeigt */
  const refreshNpc = () => {
    Wd.fussSperren = FU.wartend();
    NP = E.npcPlan(Wd, S, NST, round);
    Wd.fussSperren = null;
    Wd._npcT = NP.T;
  };
  const stufe = () => (!trafficOn ? "aus" : trafficWenig ? "weniger" : "an");
  const npcStart = () => {
    verkehrStufe(Wd, stufe());
    NST = E.npcSpawn(Wd, S, E.newNpc(Wd), Wd.start + round);
    refreshNpc();
  };
  const map = $("mapwrap");
  map.innerHTML = "";
  const svg = el("svg", { class: "wabenkarte", role: "img", "aria-label": "Karte der Wabenwelt" }, map);
  pen(svg);
  svg.style.display = "block";
  svg.style.margin = "0 auto";
  const gMap = el("g", {}, svg),
    gDyn = el("g", {}, svg),
    gGhost = el("g", {}, svg),
    gNpc = el("g", {}, svg),
    gVeh = el("g", {}, svg),
    gFx = el("g", {}, svg);
  let VB = [0, 0, 100, 100];
  /* Leute zu Fuss (Welt «Zu Fuss») */
  const FU = makeFuss({
    E,
    svg,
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
    set dirty(q) {
      if (q && !anim) FU.render(performance.now());
    },
    /* für die 3D-Ansicht: Lage der eigenen und der grauen Fahrzeuge, Vorschau der Runde */
    drei: {
      farbe: i => col(i),
      eigene(now) {
        const P = posNow(zeitNow(now)),
          faehrt = i => anim && anim.sp && anim.sp[i];
        return Wd.vehicles.map((v, i) => ((S[i].gone || S[i].lot) && !faehrt(i) ? null : E.bodyAt(v, P.s[i], P.ln[i])));
      },
      graue(now) {
        const ns = anim ? E.npcPos(NST, anim.nsp || [], zeitNow(now), anim.T) : NST.map(q => q.s);
        return (Wd.traffic || []).map((v, i) => (E.npcActive(NST[i]) ? E.bodyAt(v, ns[i]) : null));
      },
      geister() {
        const e1 = E.posAt(Wd, S, plan, 1, round),
          o1 = E.lanesAt(Wd, S, plan, 1, round, planLn);
        return Wd.vehicles.map((v, i) => (S[i].gone || S[i].arrived || !plan[i] ? null : E.bodyAt(v, e1[i], o1[i])));
      }
    },
    refreshNpc,
    setLotse: l => G.setLotse(l),
    go: () => $("go").click(),
    netz: {
      eigen: i => NET.eigeneRolle("fuss" + i),
      wer: i => NET.rolleName("fuss" + i),
      get modus() {
        return NET.mode;
      },
      get laeuft() {
        return NET.started;
      },
      sende: (i, p) => NET.schritte("fuss" + i, p),
      dienst: () => NET.canDienst(),
      lotse: l => NET.lotse(l)
    }
  });

  /* ---------- Level laden ---------- */
  let BP = null; /* Bahnplan im Gesamtmodus */
  function bahnAn(i, text) {
    if (BP) BP.weg();
    BP = null;
    const GS = !text || text === LEVELS[i] ? (FUSS ? null : gesamtVon0(i)) : null;
    if (!GS) return;
    BP = bahnPanel(svg.parentElement, GS, {
      say: (t, k) => say(t, k),
      update: () => update(),
      kannStellen: () => NET.mode !== "player",
      kannFahren: () => NET.mode !== "player"
    });
    BP.stand(Wd);
  }
  /* Welt aus dem Text; bei Aufträgen ohne die Zeilen «auftrag:» und «feierabend:», dafür mit den Aufträgen */
  function weltAus(t) {
    if (!AUF) return E.parseWorld(t);
    const A = auftragText(t),
      W = E.parseWorld(A.rest);
    W.jobs = A.jobs;
    W.feierabend = A.fe;
    A.jobs.forEach((j, k) =>
      [j[2], j[3]].forEach(o => {
        if (!W.places[o]) W.errors.push(`Auftrag ${k + 1}: Den Ort «${o}» gibt es nicht.`);
      })
    );
    return W;
  }
  /* Baumodus «Zu Fuss»: zeichnet auf der gleichen Karte, eigene Karten sind das Level −1 */
  let FB = null,
    fussVorher = 0;
  const fussBau = () =>
    FB ||
    (FB = makeFussBau({
      E,
      form: "waben",
      svg,
      vorlage: () => alle()[lvl < 0 ? fussVorher : lvl],
      zeige(t) {
        if (lvl >= 0) fussVorher = lvl;
        loadLevel(-1, t);
      },
      zurueck: () => loadLevel(fussVorher)
    }));
  function loadLevel(i, text) {
    if (i >= 0 && FB && FB.an()) return false; /* beim Bauen lädt nichts anderes dazwischen */
    if (RP) RP.reset();
    endMsg = null;
    lvl = i;
    store.set(LVKEY, String(i));
    txt0 = text || alle()[i];
    Wd = weltAus(txt0);
    if (AUF) {
      JB = Wd.errors.length ? [] : AUL.newJobs(Wd, null, null);
      if (!Wd.errors.length) AUL.prepare(Wd, JB);
    }
    Wd.regelB = true;
    bahnAn(i, text);
    S = E.newStates(Wd);
    round = 0;
    anim = null;
    FU.lade();
    npcStart();
    plan = Wd.vehicles.map(() => 0);
    planLn = Wd.vehicles.map(() => 0);
    history = [];
    arrivedAt = Wd.vehicles.map(() => null);
    finished = false;
    tries = 0;
    tipp = null;
    fx = [];
    $("lvname").textContent = Wd.name || "Wabenwelt";
    $("story").textContent = Wd.story || "";
    buildMap();
    buildCards();
    levels();
    if (Wd.errors.length) say("Diese Welt hat Fehler: " + Wd.errors.slice(0, 3).join(" · "), "bad");
    else if (AUF) say("Neue Aufträge kommen laufend dazu. Ist ein Fahrzeug frei, wähle unten bei «Aufträge» den nächsten. Feierabend ist um " + hm(AUL_ende()) + ".");
    else if (FUSS) say("");
    else say(round === 0 ? "Stellt für jedes Fahrzeug das Tempo ein und drückt «Los!». Wer drin ist, hat im Kreisel Vortritt." : "");
    update();
  }
  function levels() {
    const items = alle().map((t, i) => {
      const L = i < LEVELS.length ? E.parseWorld(AUF ? auftragText(t).rest : t) : null;
      return {
        i,
        name: L ? (AUF ? L.name.replace(/^Schicht \d+:\s*/, "") : L.name) : meine()[i - LEVELS.length].name,
        stufe: L ? L.stufe || "mittel" : undefined,
        own: i >= LEVELS.length,
        grp: (FUSS ? null : gesamtVon0(i)) ? "Mit Bahn (Gesamtmodus)" : undefined
      };
    });
    if (lvl < 0) items.unshift({ i: -1, name: Wd.name, own: true });
    levelSelect(
      lvl,
      items,
      loadLevel,
      [["✎ Bauen", () => (FUSS ? fussBau().oeffnen() : bauen()), "bauBtn"], ...(FUSS || AUF ? [] : [["💡 Tipp", () => tippGeben(), "tippBtn"]])],
      () =>
        openKarten({
          kind: "waben",
          title: (AUF ? "Aufträge" : FUSS ? "Zu Fuss" : "Wabenwelt") + ": Karten",
          cur: lvl,
          onPick(i) {
            if (i > -2) return loadLevel(i);
            if (lvl >= 0) fussVorher = lvl;
            loadLevel(-1, fussKarten("waben")[-2 - i].txt);
          },
          haupt: { items: LEVELS.map((t, i) => ({ i, text: rein(t) })) },
          eigene: {
            items: FUSS
              ? fussKarten("waben").map((k, i) => ({ i: -2 - i, text: k.txt, own: true }))
              : meine().map((m, k) => ({ i: LEVELS.length + k, text: rein(m.txt), own: true })),
            leer: "Eigene Karten entstehen im Baumodus.",
            extra: [["✎ Bauen", () => (FUSS ? fussBau().oeffnen() : bauen())]]
          }
        })
    );
  }
  const rein = t => (AUF ? auftragText(t).rest : t);

  /* ---------- Karte ---------- */
  function buildMap() {
    gMap.innerHTML = "";
    setVB();
    Object.values(Wd.tiles).forEach(t => {
      const c = E.center(t);
      el("polygon", { points: pts(hexPts(c[0], c[1])), fill: "none" }, gMap);
    });
    zeichneWelt(gMap, Wd, { mitte: true, fs: 15, fuss: FU.an() ? FU.karte : null });
    FU.weg();
    FU.ebenen(gFx);
    if (BAU) BAU.zeichnen();
    Object.values(Wd.tiles).forEach(t => {
      const c = E.center(t);
      el(
        "polygon",
        {
          points: pts(hexPts(c[0], c[1])),
          fill: "none",
          stroke: "#9a9a9a",
          "stroke-width": 0.8,
          "stroke-dasharray": "5 4",
          "pointer-events": "none"
        },
        gMap
      );
    });
    setZoom(zoom);
    if (CK) CK.onBuild();
  }
  /* Ausschnitt: die Welt, beim Bauen dazu die leeren Waben rundherum */
  let bauRand = null;
  function setVB() {
    let [x, y, w, hh] = bbox(Wd, 14);
    if (bauRand && bauRand.length) {
      let x0 = x,
        y0 = y,
        x1 = x + w,
        y1 = y + hh;
      bauRand.forEach(p => {
        const c = E.center({ x: p.q, y: p.r });
        x0 = Math.min(x0, c[0] - 90);
        y0 = Math.min(y0, c[1] - 95);
        x1 = Math.max(x1, c[0] + 90);
        y1 = Math.max(y1, c[1] + 95);
      });
      [x, y, w, hh] = [x0, y0, x1 - x0, y1 - y0];
    }
    if (VB.join() === [x, y, w, hh].join()) return;
    VB = [x, y, w, hh];
    svg.setAttribute("viewBox", `${x} ${y} ${w} ${hh}`);
    setZoom(zoom);
  }
  function setZoom(z) {
    zoom = Math.max(0.6, Math.min(3, z));
    const box = $("mapbox"),
      Wmax = Math.max(280, (box && box.clientWidth) || 800) - 8,
      Hmax = Math.max(260, innerHeight * 0.62),
      W0 = Math.min(Wmax, (Hmax / VB[3]) * VB[2]);
    svg.style.width = Math.round(W0 * zoom) + "px";
    svg.style.height = Math.round(((W0 * zoom) / VB[2]) * VB[3]) + "px";
  }
  /* Handy: Karte gross genug für die Figuren, der Ausschnitt folgt der gesteuerten Person */
  if (FUSS && matchMedia("(max-width: 640px)").matches) {
    setZoom(1.9);
    requestAnimationFrame(() => FU.zeige());
  }
  $("zoomIn").onclick = () => setZoom(zoom * 1.25);
  $("zoomOut").onclick = () => setZoom(zoom / 1.25);
  addEventListener("resize", () => setZoom(zoom));

  /* Fahrzeug zeichnen: Körper aus dem Motor (ein oder mehrere Teile) */
  function drawBody(parent, v, B, c, o = {}) {
    const parts = B.parts && B.parts.length ? B.parts : [B];
    const g = el("g", { class: o.cls || "" }, parent);
    parts.forEach((p, k) => {
      const gg = el(
        "g",
        { transform: `translate(${p.cx.toFixed(1)} ${p.cy.toFixed(1)}) rotate(${((p.ang * 180) / Math.PI).toFixed(1)})` },
        g
      );
      if (o.ghost)
        el(
          "rect",
          {
            x: -(p.Lp || p.len) / 2,
            y: -v.t.W / 2,
            width: p.Lp || p.len,
            height: v.t.W,
            rx: 3,
            fill: "none",
            stroke: c,
            "stroke-width": 1.4,
            "stroke-dasharray": "4 3"
          },
          gg
        );
      else
        /* immer in echter Länge zeichnen: im Kreisel ist der Abstand Front–Heck (Sehne) kürzer, das Fahrzeug schrumpfte (Rückmeldung 5.12.2026) */
        vehicleTop(gg, parts.length > 1 && k > 0 ? "seg" : v.key || "auto", Math.max(8, (p.Lp || p.len) - (parts.length > 1 ? 1 : 0)), v.t.W, c, {
          line: k === 0 && v.line ? v.line : null
        });
    });
    return g;
  }
  /* Verkehr zeichnen: grau, mit Absicht für die nächste Runde */
  function drawNpc(t) {
    gNpc.innerHTML = "";
    const TV = Wd.traffic || [];
    if (!TV.length) return;
    const ns = anim ? E.npcPos(NST, anim.nsp || [], t, anim.T) : NST.map(q => q.s);
    TV.forEach((v, i) => {
      if (!E.npcActive(NST[i])) return;
      drawBody(gNpc, v, E.bodyAt(v, ns[i]), "#9a9a9a");
      if (anim || finished) return;
      const k = NP.sp[i] || 0,
        B = E.bodyAt(v, NST[i].s + k);
      if (k > 0) {
        drawBody(gNpc, v, B, "#7a7a7a", { ghost: true });
        txt(gNpc, B.cx, B.cy - 18, k * 10 + " km/h", { size: 10, fill: "#666", halo: 3 });
      } else txt(gNpc, B.cx, B.cy - 18, "wartet", { size: 10, fill: "#8a5a00", halo: 3 });
    });
  }
  function verkehrInfo() {
    const TV = Wd.traffic || [],
      c = Wd.start + round;
    if (!TV.length) return "";
    const on = TV.filter((v, i) => E.npcActive(NST[i])).length,
      next = TV.map((v, i) => ({ v, st: NST[i] }))
        .filter(o => !o.st.on && !o.st.gone)
        .slice(0, 3);
    return `Verkehr: ${on} unterwegs${next.length ? " · kommt: " + next.map(o => `${o.v.label} ${o.v.from <= c ? "sobald Platz" : hm(o.v.from)}`).join(", ") : ""}`;
  }
  const zeitNow = now => (!anim ? 0 : anim.dur ? Math.min(1, (now - anim.t0) / anim.dur) * anim.tEnd : anim.tEnd);
  function posNow(t) {
    if (!anim) return { s: S.map(s => s.s), ln: S.map(s => s.ln || 0) };
    return { s: E.posAt(Wd, S, anim.sp, t, round), ln: E.lanesAt(Wd, S, anim.sp, t, round, anim.lp, anim.lt) };
  }
  function drawDyn(t) {
    gDyn.innerHTML = "";
    const r = round,
      c = Wd.start + round;
    /* Sperrungen, Steinschlag, Fussgänger, Klappbrücke */
    E.activeBlocks(Wd, r, S).forEach(b => {
      el(
        "polygon",
        {
          points: pts(b.zone.poly),
          fill: b.art === "brücke" ? "#bfe2ff" : "#ff5a4e",
          opacity: b.art === "brücke" ? 0.9 : 0.35,
          stroke: "#c22",
          "stroke-width": 1.2,
          "stroke-dasharray": "4 3"
        },
        gDyn
      );
      const nm =
        { unfall: "Unfall", brand: "Brand", baustelle: "Baustelle", fels: "Stein", fuss: "Kinder", brücke: "Brücke offen" }[b.art] || b.art;
      txt(gDyn, b.zone.cx, b.zone.cy + 4, nm, { size: 11, fill: "#a11", halo: 3 });
    });
    E.dynState(Wd, c).forEach(o => {
      if (o.art === "schiff") {
        const tt = Wd.tiles[o.x + "," + o.y];
        if (!tt) return;
        const p = E.center(tt);
        const g = el("g", { transform: `translate(${p[0]} ${p[1]}) rotate(${o.dir > 0 ? 60 : 240})` }, gDyn);
        el("path", { d: "M-34 -11 L24 -11 L36 0 L24 11 L-34 11 Z", fill: "#fff", stroke: INK, "stroke-width": 1.4 }, g);
        el("rect", { x: -20, y: -6, width: 24, height: 12, rx: 2, fill: "#3aa0ff", stroke: INK, "stroke-width": 1 }, g);
      }
    });
    /* Züge und Schranken */
    if ((Wd.trains || []).length) {
      const T = anim ? anim.T : 1,
        ts = E.trainsAt(Wd, r, anim ? t : 0, T);
      E.closedCrossings(Wd, ts).forEach(k => {
        const tt = Wd.tiles[k];
        if (!tt) return;
        const p = E.center(tt);
        el("circle", { cx: p[0], cy: p[1], r: 42, fill: "none", stroke: "#e33", "stroke-width": 5, opacity: 0.85 }, gDyn);
        txt(gDyn, p[0], p[1] - 48, "Schranke zu", { size: 12, fill: "#c22", halo: 3 });
      });
      Wd.trains.forEach((tr, j) => {
        const q = ts[j];
        if (!(q > tr.sIn - 12 && q - tr.L / 30 < tr.sOut + 12)) return;
        drawBody(gDyn, { ...tr, key: "zug", t: { W: tr.W || 34 } }, E.bodyAt(tr, q), "#e7b416");
      });
    }
  }
  function drawVehicles(t) {
    gVeh.innerHTML = "";
    gGhost.innerHTML = "";
    const P = posNow(t);
    /* Wer auf dem Parkplatz steht (noch nicht losgefahren oder dort parkiert), steht sichtbar in einem Parkfeld (Rückmeldung 5.12.2026) */
    const belegt = {};
    const lotVon = (v, i) => {
      if (S[i].lot) return v.lotTile;
      if (!(v.park && S[i].gone)) return null;
      const Pl = Wd.places[v.to],
        d = Pl && E.DIR[Pl.side];
      return d ? Pl.x + d[0] + "," + (Pl.y + d[1]) : null;
    };
    Wd.vehicles.forEach((v, i) => {
      const lt = lotVon(v, i),
        lot = lt && Wd.tiles[lt];
      if (!lot || lot.type !== "parkplatz") return;
      const sl = lotSlots(lot),
        q = sl[(belegt[lt] = (belegt[lt] || 0) + 1) - 1];
      if (!q) return;
      const gg = el("g", { transform: `translate(${q.x} ${q.y}) rotate(${q.ang})`, opacity: S[i].gone ? 0.6 : 1 }, gVeh);
      vehicleTop(gg, v.key || "auto", Math.min(q.h - 4, v.t.L), Math.min(q.w - 5, v.t.W), col(i), {});
      const hit = el("circle", { cx: q.x, cy: q.y, r: 16, class: "hit", "data-i": i, fill: "transparent" }, gVeh);
      hit.addEventListener("click", () => sel(i));
    });
    Wd.vehicles.forEach((v, i) => {
      if (S[i].gone || S[i].lot) return;
      const B = E.bodyAt(v, P.s[i], P.ln[i]);
      const g = drawBody(gVeh, v, B, col(i), { cls: S[i].arrived ? "da" : "" });
      if (S[i].arrived) g.setAttribute("opacity", "0.55");
      const hit = el("circle", { cx: B.cx, cy: B.cy, r: Math.max(18, v.t.L / 2), class: "hit", "data-i": i, fill: "transparent" }, gVeh);
      hit.addEventListener("click", () => sel(i));
    });
    /* Vorschau: wo das Fahrzeug nach dieser Runde steht */
    if (!anim && !finished) {
      const e1 = E.posAt(Wd, S, plan, 1, round),
        o1 = E.lanesAt(Wd, S, plan, 1, round, planLn);
      Wd.vehicles.forEach((v, i) => {
        if (S[i].gone || S[i].arrived || !plan[i]) return;
        drawBody(gGhost, v, E.bodyAt(v, e1[i], o1[i]), col(i), { ghost: true });
      });
    }
    gFx.innerHTML = "";
    const now = performance.now();
    fx = fx.filter(f => now - f.t0 < f.life);
    fx.forEach(f => {
      if (f.type === "hup") {
        el("circle", { cx: f.x, cy: f.y, r: 40, fill: "none", stroke: "#e33", "stroke-width": 3 }, gFx);
        txt(gFx, f.x, f.y - 46, "Hup!", { size: 18, fill: "#c22", halo: 4 });
      }
    });
  }
  function sel(i) {
    const b = document.querySelector(`.dchip[data-i="${i}"]`);
    if (b) b.click();
  }

  /* ---------- Personenkarten ---------- */
  function buildCards() {
    const box = $("players");
    box.innerHTML = "";
    Wd.vehicles.forEach((v, i) => {
      const lanes =
        (v.t.fixed
          ? ""
          : `<button type="button" class="small" id="ub${i}" aria-pressed="false" title="Auf der linken Spur fahren">⇐ Überholen</button>`) +
        (v.t.bus && Object.values(Wd.tiles).some(t => t.bus && !t.velo)
          ? `<button type="button" class="small" id="bs${i}" aria-pressed="false" title="Auf der Busspur fahren">Busspur</button>`
          : "");
      const stops = v.line && Wd.lines[v.line] ? Wd.lines[v.line] : (v.via || [v.from, v.to]).filter(Boolean);
      playerCard(
        box,
        i,
        { ...v, from: (v.line ? "Linie " + v.line + ": " : "") + (stops[0] || ""), to: stops.slice(1).join(" → ") },
        col(i),
        lanes
      );
      const m = $("mini" + i);
      if (m) m.appendChild(miniVehicle(v.key, v.t.L, v.t.W, col(i), v.line));
      $("minus" + i).onclick = () => step(i, -1);
      $("plus" + i).onclick = () => step(i, 1);
      if ($("ub" + i)) $("ub" + i).onclick = () => setLn(i, planLn[i] === 1 ? 0 : 1);
      if ($("bs" + i)) $("bs" + i).onclick = () => setLn(i, planLn[i] === -1 ? 0 : -1);
    });
    $("people").open = true;
  }
  function list(i) {
    return E.allowed(Wd, Wd.vehicles[i], S[i], true).list;
  }
  function step(i, d) {
    if (anim || finished) return;
    const l = list(i),
      k = l.indexOf(plan[i]);
    const n = k < 0 ? l.indexOf(0) : Math.max(0, Math.min(l.length - 1, k + d));
    setPlan(i, l[n], planLn[i]);
  }
  function setLn(i, ln) {
    if (anim || finished) return;
    setPlan(i, plan[i], ln);
  }
  function setPlan(i, v, ln, remote) {
    plan[i] = v;
    planLn[i] = ln || 0;
    tipp = null;
    if (!remote) NET.plan(i);
    update();
  }
  function update() {
    const c = Wd.start + round;
    UI.setTime(c);
    Wd.vehicles.forEach((v, i) => {
      const card = $("card" + i);
      if (!card) return;
      const l = list(i);
      if (!l.includes(plan[i])) plan[i] = l.reduce((b, s) => (Math.abs(s - plan[i]) < Math.abs(b - plan[i]) ? s : b), l[0]);
      $("kmh" + i).textContent = plan[i] < 0 ? "R" + -plan[i] * 10 : String(plan[i] * 10);
      $("minus" + i).disabled = !!anim || finished || l.indexOf(plan[i]) <= 0;
      $("plus" + i).disabled = !!anim || finished || l.indexOf(plan[i]) >= l.length - 1;
      $("pips" + i).innerHTML = l
        .filter(s => s >= 0)
        .map(s => `<i class="${s <= plan[i] && plan[i] > 0 && s > 0 ? "on" : ""}"></i>`)
        .slice(1)
        .join("");
      if ($("ub" + i)) $("ub" + i).setAttribute("aria-pressed", planLn[i] === 1);
      if ($("bs" + i)) $("bs" + i).setAttribute("aria-pressed", planLn[i] === -1);
      const st = S[i],
        due = $("due" + i);
      due.textContent = v.deadline != null ? "bis " + hm(v.deadline) : "";
      due.classList.toggle("late", v.deadline != null && !st.arrived && c > v.deadline);
      card.classList.toggle("done", st.arrived || st.gone);
      card.classList.toggle("weg", !!st.gone);
      let note = "";
      if (st.arrived) note = "Angekommen um " + hm(arrivedAt[i]) + (v.deadline != null && arrivedAt[i] > v.deadline ? " (zu spät)" : "");
      else {
        const nx = v.stops && v.stops[st.stopIdx];
        note = nx ? "Nächster Halt: " + (nx.name || nx.place || "") : "Ziel: " + (v.to || "");
        if (tipp && tipp.first)
          note =
            "Tipp: " +
            (tipp.first.sp[i] * 10 >= 0 ? tipp.first.sp[i] * 10 + " km/h" : "rückwärts") +
            (tipp.first.lp[i] === 1 ? ", überholen" : tipp.first.lp[i] === -1 ? ", Busspur" : "");
      }
      if (st.noch > 0) note = `Kommt erst um ${hm(v.ab)} auf die Karte, bei: ${v.from}.`;
      if (AUF) note = auNote(i);
      $("note" + i).textContent = note;
    });
    if (AUF) auPanel();
    $("undo").disabled = !history.length || !!anim || (RP && RP.running);
    const go = $("go");
    go.disabled = !!anim || finished;
    Wd.vehicles.forEach((v, i) => {
      if (!NET.canCtl(i)) ["minus", "plus", "ub", "bs"].forEach(k => $(k + i) && ($(k + i).disabled = true));
    });
    drawDyn(anim ? anim.t : 0);
    drawNpc(anim ? anim.t : 0);
    drawVehicles(anim ? anim.t : 0);
    FU.zeige(true);
    const vb = $("verkehrinfo");
    if (vb) vb.textContent = verkehrInfo();
    NET.update();
    if (CK) CK.onUpdate();
  }

  /* ---------- Aufträge (Strasse · Wabe · Aufträge) ---------- */
  const AUL_ende = () => {
    const t = E.parseTime(AUL.endOf(Wd));
    return t != null && t < Wd.start - 180 ? t + 1440 : t;
  };
  function auNote(i) {
    const v = Wd.vehicles[i],
      j = v.job != null ? JB[v.job] : null;
    if (!j) return S[i].arrived ? "Frei. Wähle unten bei «Aufträge» den nächsten Auftrag." : "";
    const T = AU_TYP[j.typ];
    return (j.picked ? `${T.drop}: ${j.to}` : `${T.pick}: ${j.from}`) + ` · bis ${hm(j.until)} · ${j.text}`;
  }
  function auPanel() {
    let box = $("wauftraege");
    if (!box) {
      box = h("section", { class: "box auftraege", id: "wauftraege" });
      $("people").after(box);
    }
    const c = Wd.start + round,
      offen = AUL.offen(JB, c),
      sc = AUL.score(JB),
      bald = JB.filter(j => j.state === "neu" && j.at > c).length;
    const frei = Wd.vehicles.map((v, i) => (AUL.frei(Wd, S, i) ? i : -1)).filter(i => i >= 0);
    box.innerHTML =
      `<h2 class="hand">Aufträge</h2><p class="meta">${sc.done} von ${sc.all} erledigt, ${sc.stars} rechtzeitig · Feierabend ${hm(AUL_ende())}${bald ? ` · ${bald} kommen noch` : ""}</p>` +
      (offen.length
        ? `<ul class="aulist">${offen
            .map(j => {
              const T = AU_TYP[j.typ],
                wer = frei.filter(i => Wd.vehicles[i].key === T.key);
              return `<li><b>${esc(T.n)}</b> ${esc(j.from)} → ${esc(j.to)} <span class="meta">bis ${hm(j.until)}</span><br><span class="meta">${esc(j.text)}</span><br>${
                wer.length
                  ? wer.map(i => `<button type="button" class="small" data-au="${j.id}" data-v="${i}">${esc(Wd.vehicles[i].person)} fährt</button>`).join(" ")
                  : `<span class="meta">Wartet, bis ${j.typ === "pizza" ? "der Töff" : j.typ === "taxi" ? "das Taxi" : "der Lastwagen"} frei ist.</span>`
              }</li>`;
            })
            .join("")}</ul>`
        : `<p class="meta">Gerade kein neuer Auftrag.</p>`);
    box.querySelectorAll("[data-au]").forEach(b => (b.onclick = () => auGeben(+b.dataset.v, +b.dataset.au)));
  }
  function auGeben(i, jid) {
    if (NET.mode === "player") {
      if (NET.canZentrale()) NET.take(i, jid);
      else say("Aufträge verteilt die Zentrale.", "bad");
      return;
    }
    if (anim || finished) return;
    const r = AUL.assign(Wd, S, NST, JB, i, jid);
    if (r.error) return say(r.error, "bad");
    S = r.S;
    plan[i] = 0;
    const j = JB[jid];
    say(`${Wd.vehicles[i].person}: ${r.picked ? AU_TYP[j.typ].drop + " in " + j.to : AU_TYP[j.typ].pick + " in " + j.from}.`, "good");
    buildCards();
    refreshNpc();
    update();
  }
  /* Mehrspiel: Aufträge und Wege klein verpackt; den Weg rechnet jedes Gerät aus dem Rezept selbst nach */
  const AU_FELDER = ["goal", "from", "to", "via", "deadline", "intent", "job", "pending", "lastJob", "rr"];
  function auNet() {
    return { JB, V: Wd.vehicles.map(v => Object.fromEntries(AU_FELDER.map(k => [k, v[k]]))) };
  }
  function auNetApply(a) {
    JB = (a.JB || []).map(j => ({ ...j }));
    (a.V || []).forEach((o, i) => {
      const v = Wd.vehicles[i];
      if (!v) return;
      const neu = o.rr && JSON.stringify(o.rr) !== JSON.stringify(v.rr);
      AU_FELDER.forEach(k => (v[k] = o[k]));
      if (neu) AUL.wegAus(Wd, v);
    });
  }
  function auSnap() {
    return {
      VR: Wd.vehicles.map(v => ({
        route: v.route,
        stops: v.stops,
        goal: v.goal,
        from: v.from,
        to: v.to,
        via: v.via,
        deadline: v.deadline,
        intent: v.intent,
        job: v.job,
        pending: v.pending,
        lastJob: v.lastJob,
        rr: v.rr
      })),
      JB: JB.map(j => ({ ...j }))
    };
  }
  function auRestore(hh) {
    hh.VR.forEach((o, i) => Object.assign(Wd.vehicles[i], o));
    JB = hh.JB.map(j => ({ ...j }));
    buildCards();
  }
  function auNach(vorher) {
    const c = Wd.start + round,
      q = AUL.afterRound(Wd, vorher, S, NST, JB, c),
      msgs = q.msgs.map(m => m.t);
    S = q.S;
    if (q.msgs.some(m => m.kind === "done")) ding();
    if (q.msgs.length) buildCards();
    JB.filter(j => j.state === "neu" && j.at === c).forEach(j => msgs.push(`Neuer Auftrag: ${j.text} (${j.from} → ${j.to}, bis ${hm(j.until)})`));
    if (AUL.over(JB, c, Wd)) {
      finished = true;
      fanfare();
      const sc = AUL.score(JB),
        st = sc.all ? Math.round((sc.stars / sc.all) * 3) : 3;
      SPUR.ende({ sterne: st, max: 3, extra: { erledigt: sc.done, rechtzeitig: sc.stars, gehupt: tries } });
      say(
        `${"★".repeat(st)}${"☆".repeat(3 - st)} Feierabend um ${hm(c)}. ${sc.done} von ${sc.all} Aufträgen erledigt, ${sc.stars} davon rechtzeitig.`,
        "good",
        [["Nochmals", () => loadLevel(lvl)], ...(lvl + 1 < alle().length ? [["Nächste Schicht →", () => loadLevel(lvl + 1)]] : [])]
      );
    } else say(msgs.join(" ") || "Wie geht es weiter? Plant die nächste Runde.", msgs.length ? "good" : "");
  }

  /* ---------- Eine Runde ---------- */
  function runMove(sp0, lp0) {
    if (anim || finished) return;
    uiAudio();
    const sp = sp0.slice(),
      lp = (lp0 || sp.map(() => 0)).slice();
    if (regel) {
      const bad = E.kreiselRegel(Wd, S, sp, null);
      if (bad.length) {
        const v = Wd.vehicles[bad[0].i];
        say(
          `Kreisel-Regel: ${v.person} wartet noch vor dem Kreisel, ${WHY[bad[0].why] || bad[0].why}. (Die Regel lässt sich unten ausschalten.)`,
          "bad"
        );
        return;
      }
    }
    /* Gesamtmodus: zuerst die Bahn (Signale, Weichen, Züge), dann fährt die Stadt mit den Zügen auf den Schienen */
    let br = null;
    if (BP) {
      br = BP.schritt(Wd);
      if (br.crash) {
        honk();
        BP.abbrechen(Wd);
        say(
          `Zusammenstoss auf der Bahn: ${BP.L.trains[br.crash.a].id} und ${BP.L.trains[br.crash.b].id}! Signale rot lassen, bis die Strecke frei ist. Die Runde wird zurückgesetzt.`,
          "bad"
        );
        return;
      }
    }
    Wd.fussSperren = FU.sperren();
    const res = E.simulate(Wd, S, sp, 10, round, lp, { N: NST, sp: NP.sp }),
      T = Math.max(E.ticksOf(S, sp, Wd, round), BP ? 1 : 0);
    if (sp.some((s, i) => s && !S[i].gone)) brum();
    anim = {
      sp,
      lp,
      lt: res.lt,
      T,
      t: 0,
      nsp: NP.sp.slice(),
      br,
      tEnd: res.t,
      t0: performance.now(),
      dur: reduce ? 0 : Math.max(FU.geht() ? 1500 * res.t : 0, 300, T * 320 * Math.max(0.2, res.t))
    };
    Wd.fussSperren = null;
    const tick = () => {
      const k = anim.dur ? Math.min(1, (performance.now() - anim.t0) / anim.dur) : 1;
      anim.t = k * anim.tEnd;
      drawDyn(anim.t);
      drawNpc(anim.t);
      drawVehicles(anim.t);
      FU.render(performance.now());
      if (BP) BP.zeichne(k);
      if (k < 1) return requestAnimationFrame(tick);
      if (res.fail) failed(res);
      else success(res);
      NET.afterAnim();
    };
    update();
    requestAnimationFrame(tick);
  }
  function failed(res) {
    tries++;
    const V = Wd.vehicles,
      ids = res.fail.ids,
      fp = E.posAt(Wd, S, anim.sp, res.t, round),
      fo = E.lanesAt(Wd, S, anim.sp, res.t, round, anim.lp, res.lt),
      Bs = ids.map(i => E.bodyAt(V[i], fp[i], fo[i]));
    const x = Bs.reduce((a, b) => a + b.cx, 0) / Bs.length,
      y = Bs.reduce((a, b) => a + b.cy, 0) / Bs.length;
    fx.push({ type: "hup", ids, x, y, t0: performance.now(), life: 2200 });
    honk();
    const p = n => V[n].person,
      f = res.fail;
    let m;
    if (f.type === "barrier") m = `Die Schranke ist zu! ${p(ids[0])} muss vor den Gleisen warten.`;
    else if (f.type === "train") m = `Achtung, Zug! ${p(ids[0])} ist dem Zug in die Quere gekommen.`;
    else if (f.type === "brücke") m = `Die Klappbrücke geht auf, und ${p(ids[0])} steht noch darauf. Vor der Brücke auf die Uhr schauen.`;
    else if (f.type === "block" && f.block.art === "brücke") m = `${p(ids[0])}: Die Klappbrücke ist offen, das Schiff fährt durch. Warten!`;
    else if (f.type === "block" && f.block.art === "zebra")
      m = `Halt! Auf dem Zebrastreifen geht ${FU.werAuf(f.block.zebra)}. ${p(ids[0])} muss davor warten. Oder die Person zu Fuss wartet, bis die Strasse frei ist.`;
    else if (f.type === "block")
      m = `${p(ids[0])}: Hier ist gesperrt (${{ unfall: "Unfall", brand: "Brand", baustelle: "Baustelle", fels: "Steinschlag", fuss: "Fussgänger" }[f.block.art] || f.block.art}). Warten${f.block.raeumt ? " oder das Blaulicht holen" : ""}.`;
    else if (f.type === "road")
      m = `${p(ids[0])}: ${V[ids[0]].label} passt hier nicht durch. Spitze Ecken sind für lange Fahrzeuge zu eng.`;
    else if (f.type === "verkehr") {
      const nv = Wd.traffic[f.npc];
      m = `Hup! ${p(ids[0])} ist dem grauen Verkehr (${nv ? nv.label : "Fahrzeug"}) in die Quere gekommen. Schaut, wohin er grau eingezeichnet fährt.`;
    } else if (f.type === "tunnel") m = `${p(ids[0])} und ${p(ids[1])} treffen sich im Tunnel. Wer zuerst drin ist, fährt durch.`;
    else {
      m = `Hup! ${p(ids[0])} und ${p(ids[1])} kommen nicht aneinander vorbei.`;
      const t = Bs[0].tile;
      const rw = t && t.arms && t.arms.length >= 3 ? E.rightOfWay(Wd, ids[0], ids[1], t) : null;
      if (rw && rw.text) m += " " + rw.text;
    }
    anim = null;
    if (BP) BP.abbrechen(Wd);
    say(m + " Die Runde wird zurückgesetzt.", "bad");
    setTimeout(update, reduce ? 0 : 1400);
    update();
  }
  function success(res) {
    history.push({
      S,
      NST,
      round,
      arrivedAt: arrivedAt.slice(),
      plan: plan.slice(),
      planLn: planLn.slice(),
      bahn: BP ? JSON.parse(JSON.stringify(BP.zustand())) : null,
      ...FU.stand(),
      ...(AUF ? auSnap() : {})
    });
    const vorher = S;
    if (BP) BP.uebernehmen(anim.br, Wd);
    S = E.applyMove(Wd, S, anim.sp, res.s1, anim.lp, round);
    round++;
    const msgs = FU.weiter(Wd.start + round);
    NST = E.npcSpawn(Wd, S, E.npcApply(Wd, NST, anim.nsp || NP.sp), Wd.start + round);
    refreshNpc();
    anim = null;
    tipp = null;
    let neu = false;
    S.forEach((s, i) => {
      if ((s.arrived || s.gone) && arrivedAt[i] == null) {
        arrivedAt[i] = Wd.start + round;
        neu = true;
        if (FU.an()) msgs.push(`${Wd.vehicles[i].person} ist angekommen.`);
      }
    });
    if (AUF) {
      auNach(vorher);
      update();
      return;
    }
    if (neu) ding();
    if (S.every(s => s.arrived || s.gone) && (!BP || BP.fertig()) && FU.fertig()) fertig();
    else if (BP && S.every(s => s.arrived || s.gone)) say("Alle in der Stadt sind angekommen. Jetzt noch die Züge!");
    else say(msgs.join(" "), msgs.length ? "good" : "");
    update();
  }
  function fertig() {
    finished = true;
    const V = Wd.vehicles,
      zf = FU.puenktlich(),
      spaet = V.map((v, i) => (v.deadline != null && arrivedAt[i] > v.deadline ? i : -1)).filter(i => i >= 0);
    fanfare();
    FU.ankunft().forEach((q, i) => !zf[i] && spaet.push({ zug: `${q.name} (${hm(q.du)} statt ${hm(q.wunsch)})` }));
    const mitW = V.filter(v => v.deadline != null).length + zf.length;
    SPUR.ende({
      sterne: mitW ? Math.round(((mitW - spaet.length) / mitW) * 3) : 3,
      max: 3,
      extra: { zuSpaet: spaet.length, gehupt: tries }
    });
    const ende = Wd.outro ? Wd.outro + " " : "";
    const zs = BP ? BP.spaet() : [];
    if (zs.length) spaet.push(...zs.map(id => ({ zug: id })));
    const st = mitW ? Math.round(((mitW - spaet.length) / mitW) * 3) : 3;
    const m = (FU.an() ? "★".repeat(st) + "☆".repeat(3 - st) + " " : "") + (spaet.length
      ? `Alle sind angekommen, um ${hm(Wd.start + round)}. Zu spät: ${spaet.map(i => (i.zug ? i.zug : `${V[i].person} (${hm(arrivedAt[i])} statt ${hm(V[i].deadline)})`)).join(", ")}. Schafft ihr es pünktlich?`
      : `${ende}Geschafft um ${hm(Wd.start + round)}, alle pünktlich!${tries ? ` (${tries}× gehupt)` : ""}`);
    const schnell = AUF
      ? ""
      : erklaereText({
          art: "waben",
          E,
          txt: txt0,
          verkehr: stufe(),
          fz: V.map((v, i) => ({ name: v.person || v.label, du: arrivedAt[i], wunsch: v.deadline })).concat(FU.ankunft()),
          fmt: hm,
          wort: FU.an() ? "Wer" : "Fahrzeug"
        });
    endMsg = () => {
      say(m, spaet.length ? "" : "good", [
      ["Nochmals", () => loadLevel(lvl, txt0)],
      ...(lvl < 0 ? [["✎ Weiter bauen", () => fussBau().oeffnen()]] : lvl + 1 < alle().length ? [["Nächstes Level →", () => loadLevel(lvl + 1)]] : [])
    ].concat(!AUF && !BP && NET.mode !== "player" && history.length > 1 ? [["▶ Wiederholung", () => replay()]] : []));
      /* Ankunftszeiten aller und der schnellste Weg (Rückmeldung 10.12.2026), im Mehrspiel auch bei allen */
      NET.setMsg(m, spaet.length ? "" : "good");
      if (schnell) anhaengen(schnell, NET);
    };
    endMsg();
  }
  $("go").onclick = () => {
    if (NET.go()) return;
    runMove(plan, planLn);
  };
  $("undo").onclick = () => {
    if (anim || RP.running || !history.length) return;
    const hst = history.pop();
    S = hst.S;
    NST = hst.NST || NST;
    if (BP && hst.bahn) BP.setzen(hst.bahn, Wd);
    round = hst.round;
    FU.setze(hst);
    refreshNpc();
    arrivedAt = hst.arrivedAt;
    plan = hst.plan;
    planLn = hst.planLn;
    if (AUF && hst.VR) auRestore(hst);
    finished = false;
    say("");
    update();
  };
  /* Wiederholung im Menü (wie Strasse und Kachel, src/wiederholung.js), auch mitten im Spiel. Nicht bei Aufträgen und mit Bahn */
  let rpEnde = true,
    gTrail = null;
  const rpSet = f => {
    S = f.S;
    NST = f.NST;
    round = f.round;
    arrivedAt = f.arrivedAt;
    plan = f.plan;
    planLn = f.planLn;
    FU.setze(f);
    refreshNpc();
  };
  RP = createReplay({
    history: () => history,
    busy: () => !!anim,
    snapshot: () => ({ S, NST, round, arrivedAt, plan, planLn, ...FU.stand() }),
    apply: rpSet,
    /* fährt die Runde mit den damaligen Plänen nochmals */
    animTo(f, ms, done) {
      const h0 = history[history.indexOf(f) - 1] || history[history.length - 1];
      plan = h0.plan;
      planLn = h0.planLn;
      const T = E.ticksOf(S, plan, Wd, round),
        lt = E.simulate(Wd, S, plan, 10, round, planLn, { N: NST, sp: NP.sp }).lt;
      anim = { sp: plan, lp: planLn, lt, T, t: 0, nsp: NP.sp.slice(), tEnd: 1, t0: performance.now(), dur: reduce ? 0 : ms * (FU.an() ? 1.8 : 1) };
      const tick = () => {
        if (!RP.running) return;
        const k = anim.dur ? Math.min(1, (performance.now() - anim.t0) / anim.dur) : 1;
        anim.t = k;
        drawDyn(k);
        drawNpc(k);
        drawVehicles(k);
        FU.render(performance.now());
        if (k < 1) return requestAnimationFrame(tick);
        anim = null;
        rpSet(f);
        update();
        done();
      };
      requestAnimationFrame(tick);
    },
    finish(f) {
      anim = null;
      rpSet(f);
      finished = rpEnde;
      update();
      say("");
      if (finished && endMsg) endMsg();
    },
    say,
    redraw: () => update(),
    positions: () => {
      const P = posNow(anim ? anim.t : 0);
      return Wd.vehicles.map((v, i) => {
        if (S[i].gone) return null;
        const B = E.bodyAt(v, P.s[i], P.ln[i]);
        return [B.cx, B.cy];
      });
    },
    drawTrail(P) {
      if (gTrail) gTrail.remove();
      gTrail = null;
      if (!P) return;
      gTrail = el("g", { "pointer-events": "none" });
      gVeh.parentNode.insertBefore(gTrail, gVeh);
      P.forEach((p, i) => {
        if (p.length > 1)
          el("polyline", { points: p.map(q => q.map(n => n.toFixed(1)).join()).join(" "), fill: "none", stroke: col(i), "stroke-width": 4, "stroke-dasharray": "2 6", "stroke-linecap": "round", opacity: 0.75 }, gTrail);
      });
    }
  });
  const replay = () => {
    if (anim || RP.running || !history.length) return;
    rpEnde = finished;
    finished = true;
    RP.start();
  };
  wiederholungImMenue(replay, () => !AUF && !BP && !anim && !RP.running && history.length > 0 && NET.mode !== "player");
  $("restart").onclick = () => loadLevel(lvl, txt0);
  $("snd").onclick = () => {
    sound.on = !sound.on;
    $("snd").firstChild.textContent = sound.on ? "🔊" : "🔇";
  };
  /* Kreisel-Regel für Anfänger */
  $("extra").innerHTML =
    `<button id="trafficBtn" class="traffic" type="button" aria-pressed="${trafficOn}" title="Grauer Verkehr: an, weniger (die Hälfte) oder aus">${knopfText(stufe())}</button> <label class="small regelbox" style="display:inline-flex;gap:.3em;align-items:center;white-space:nowrap" title="Nur in den Kreisel, wenn man bis zur Ausfahrt freie Bahn hat. Lange Fahrzeuge nur in den leeren Kreisel."><input type="checkbox" id="regel" ${regel ? "checked" : ""}> Kreisel-Regel</label>`;
  function setTraffic(on, remote, wenig = false) {
    trafficOn = !!on;
    trafficWenig = trafficOn && !!wenig;
    store.set("verkehr", inSpeicher(stufe()));
    const b = $("trafficBtn");
    b.textContent = knopfText(stufe());
    b.setAttribute("aria-pressed", trafficOn);
    b.classList.toggle("on", trafficOn);
    if (!remote) loadLevel(lvl, txt0);
  }
  $("trafficBtn").onclick = () => {
    if (anim) return;
    if (NET.mode === "player") return say("Den Verkehr schaltet die Spielleitung.", "bad");
    const x = naechste(stufe());
    setTraffic(x !== "aus", false, x === "weniger");
    NET.update();
  };
  $("trafficBtn").classList.toggle("on", trafficOn);
  $("trafficBtn").hidden = FUSS;
  {
    const vi = h("p", { id: "verkehrinfo", class: "meta" });
    $("story").after(vi);
  }
  $("regel").onchange = e => {
    regel = e.target.checked;
    store.set("regel", regel ? "1" : "0");
    say(
      regel
        ? "Kreisel-Regel an: Nur hinein, wenn du hinauskommst. Lange Fahrzeuge nur in den leeren Kreisel."
        : "Kreisel-Regel aus: Ihr sprecht euch selbst ab."
    );
  };

  /* ---------- Tipp: Lösung im Hintergrund suchen ---------- */
  let worker = null;
  function tippGeben() {
    if (anim || finished) return;
    if (BP) return say("Im Gesamtmodus gibt es keinen Tipp: Bahn und Stadt müsst ihr selbst abmachen.", "bad");
    say("Ich suche einen Weg … (das dauert ein paar Sekunden)");
    try {
      if (!worker) worker = new TippWorker();
    } catch (e) {
      return say("Tipp geht in diesem Browser nicht.", "bad");
    }
    const r0 = round;
    worker.onmessage = e => {
      const d = e.data;
      if (round !== r0 || finished) return;
      if (!d.ok) return say("Ich finde von hier aus keinen Weg. Versucht «Runde zurück».", "bad");
      tipp = d;
      d.first.sp.forEach((v, i) => {
        plan[i] = v;
        planLn[i] = d.first.lp[i] || 0;
      });
      say(
        d.rounds
          ? `Tipp: So geht es weiter. Wenn ihr gut weiterspielt, sind alle um ${hm(Wd.start + d.rounds)} da${d.spaet ? ", aber nicht alle pünktlich" : ""}. Die Tempos sind eingestellt.`
          : "Tipp: Mit diesen Tempos kommt ihr weiter. Die Tempos sind eingestellt."
      );
      update();
    };
    worker.postMessage({ txt: txt0, S, round, regel, regelB: true, N: trafficOn ? NST : null, wenig: trafficWenig });
  }

  /* ---------- Bauen: grafisch auf der Karte, dazu die Waben-Schreibweise für Profis ---------- */
  let BAU = null;
  const gBau = el("g", {}, svg);
  /* Gemeinsam bauen in Teilen: fremde Teile grau, dort kein Tippen */
  let teilMark = null;
  const gTeil = el("g", { "pointer-events": "none" }, svg);
  const teilSpalte = () => (teilMark ? wabenTeilen.bereich(($("lvtext") && $("lvtext").value) || txt0) : null);
  const imTeil = col => {
    if (!teilMark) return true;
    const [lo, hi] = teilSpalte();
    return teilVon(col, lo, hi, teilMark.n) === teilMark.p;
  };
  function teilZeichnen() {
    gTeil.innerHTML = "";
    if (!teilMark || !Wd) return;
    svg.appendChild(gTeil);
    Object.values(Wd.tiles).forEach(t => {
      if (imTeil(t.x + t.y / 2)) return;
      const c = E.center(t);
      el("polygon", { points: pts(hexPts(c[0], c[1])), fill: "#9a9a9a", opacity: 0.35 }, gTeil);
    });
  }
  const wabenTeilen = wabenTextTeilen((p, n) => {
    teilMark = p < 0 ? null : { p, n };
    teilZeichnen();
  });
  let wabenSetText = null;
  function bauen() {
    const slot = $("bauslot");
    if (slot.innerHTML) {
      bauZu();
      return;
    }
    /* Aufträge: eine Kopie der gewählten Schicht als Anfang (Karte, Fahrzeuge und Aufträge) */
    const start0 =
      lvl >= LEVELS.length || OPTS.bauen ? txt0 : AUF ? txt0.replace(/^name:.*$/m, "name: Meine Aufträge") : CUSTOM_TEMPLATE;
    const opt = (l, v) => l.map(x => `<option${x === v ? " selected" : ""}>${x}</option>`).join("");
    slot.innerHTML = `<section class="box wabenbau"><h2 class="hand">${AUF ? "Eigene Aufträge bauen" : "Eigene Wabenwelt bauen"}</h2>
      <div class="wbtools" role="toolbar">
        <button type="button" data-t="strasse" class="on">🛣 Strasse</button><select id="wbArt" aria-label="Strassenart">${opt(WB.STRASSEN, "Quartierstrasse")}</select>
        <button type="button" data-t="kreisel">⟲ Kreisel</button>
        <button type="button" data-t="gleis">🚆 Gleis</button>
        <button type="button" data-t="wasser">🌊 Wasser</button>
        <button type="button" data-t="land">🌳 Landschaft</button><select id="wbLand" aria-label="Landschaft">${opt(WB.LANDSCHAFT, "Wiese")}</select>
        <button type="button" data-t="ort">📍 Ort</button>
        <button type="button" data-t="radieren">🧽 Radieren</button>
      </div>
      <p class="meta" id="wbhint"></p>
      <details class="wbform"><summary>🚗 Fahrzeug dazu</summary>
        <label>Art <select id="wfTyp">${opt(WB.FAHRZEUGE, "Auto")}</select></label>
        <label>Name <input id="wfName" size="10" placeholder="z. B. Ina"></label>
        <label>von <select id="wfVon"></select></label> <label>nach <select id="wfNach"></select></label>
        <label>bis <input id="wfBis" size="5" placeholder="7:45"></label>
        <label>Warum? <input id="wfWarum" size="24" placeholder="Bringt Brot in den Laden."></label>
        <button type="button" id="wfAdd">+ Fahrzeug</button></details>
      <details class="wbform"><summary>🚙 Grauer Verkehr dazu</summary>
        <label>Art <select id="wvTyp">${opt(WB.VERKEHR, "Auto")}</select></label>
        <label>von <select id="wvVon"></select></label> <label>nach <select id="wvNach"></select></label>
        <label>ab <input id="wvAb" size="5" value="7:31"></label> <label>alle <input id="wvAlle" size="2" value="5"> Min.</label> <label>bis <input id="wvBis" size="5" value="7:50"></label>
        <button type="button" id="wvAdd">+ Verkehr</button></details>
${
        AUF
          ? `<details class="wbform" open><summary>📋 Auftrag dazu</summary>
        <label>Art <select id="waTyp"><option value="pizza">🍕 Pizza (Töff)</option><option value="taxi">🚕 Fahrgast (Taxi)</option><option value="paket">📦 Paket (Lastwagen)</option></select></label>
        <label>kommt um <input id="waAb" size="5" value="7:35"></label>
        <label>von <select id="waVon"></select></label> <label>nach <select id="waNach"></select></label>
        <label>bis <input id="waBis" size="5" value="7:55"></label>
        <label>Was? <input id="waText" size="28" placeholder="Zwei Pizzas für die Feuerwehr."></label>
        <button type="button" id="waAdd">+ Auftrag</button>
        <p class="meta">Für Aufträge braucht es Fahrzeuge: Töff für Pizza, Taxi für Fahrgäste, Lastwagen für Pakete. <span id="waZahl"></span></p></details>`
          : ""
      }
      <details class="wbform"><summary>📝 Name, Startzeit, Geschichte</summary>
        <label>Name <input id="wnName" size="18"></label> <label>Start <input id="wnStart" size="5"></label>
        <label>Geschichte <input id="wnGesch" size="40"></label>${AUF ? ` <label>Feierabend <input id="wnFeier" size="5"></label>` : ""}</details>
      <details><summary>⌨ Als Text (Waben-Schreibweise)</summary>
        <p class="meta">Jede Zeile ein Baustein. <b>kachel: q r Strasse Arme</b> (Arme: O NO NW W SW SO), <b>ort: Name q r Seite</b>, <b>fahrzeug: Typ | Name | Start → Ziel | Wunschzeit | Warum</b>, <b>verkehr: Auto | Ort → Ort | 7:31 | alle 5 bis 7:50</b>. Autostrasse mit <b>zwei=O</b> (Richtung mit zwei Spuren).</p>
        <textarea id="lvtext" rows="10" spellcheck="false" style="width:100%;box-sizing:border-box;font:13px/1.35 ui-monospace,monospace"></textarea></details>
      <p class="meta" id="bauerr"></p>
      <div class="opts"><button type="button" id="bauLeer" class="small">🆕 Leer beginnen</button><button type="button" id="bauTest">▶ Ausprobieren</button><button type="button" id="bauSave">💾 Bei «Meine» speichern</button>${lvl >= LEVELS.length ? `<button type="button" id="bauDel" class="small">Löschen</button>` : ""}<button type="button" id="bauZu" class="small">Schliessen</button></div></section>`;
    const ta = $("lvtext");
    ta.value = start0;
    const HINT = {
      strasse:
        "Tippe eine Wabe an, dann die Nachbarwabe: Die Strasse führt hinüber. Weitertippen zieht die Strasse weiter. Gelbe Waben (+) machen die Welt grösser.",
      kreisel: "Tippe auf eine Wabe mit mindestens drei Strassen: Sie wird zum Kreisel (nochmals tippen: wieder Kreuzung).",
      gleis: "Wie Strasse: Wabe antippen, dann die Nachbarwabe. Gleise gehen gerade oder in einer sanften Kurve.",
      wasser: "Wie Strasse: Wabe antippen, dann die Nachbarwabe. Ein Fluss geht gerade oder in einer sanften Kurve.",
      land: "Tippe auf eine leere Wabe oder Landschaft.",
      ort: "Tippe auf eine Wabe mit Strasse und gib dem Ort einen Namen.",
      radieren: "Tippe auf einen Ort oder eine Wabe, um sie zu entfernen."
    };
    const fuellen = () => {
      const o = WB.orte(ta.value),
        h2 = o.map(n => `<option>${esc(n)}</option>`).join("");
      ["wfVon", "wfNach", "wvVon", "wvNach", "waVon", "waNach"].forEach((id, k) => {
        const a = $(id);
        if (!a) return;
        const
          v = a.value;
        a.innerHTML = h2;
        a.value = o.includes(v) ? v : o[k % 2 ? Math.min(1, o.length - 1) : 0] || "";
      });
      const g = re => (ta.value.match(re) || [, ""])[1].trim();
      $("wnName").value = g(/^name:(.*)$/m);
      $("wnStart").value = g(/^start:(.*)$/m);
      $("wnGesch").value = g(/^geschichte:(.*)$/m);
      if ($("wnFeier")) $("wnFeier").value = g(/^feierabend:(.*)$/m);
      if ($("waZahl")) $("waZahl").textContent = `Im Moment ${auftragText(ta.value).jobs.length} Aufträge.`;
    };
    const check = () => {
      const L = weltAus(ta.value);
      $("bauerr").textContent = L.errors.length
        ? "⚠ " + L.errors.slice(0, 4).join(" · ")
        : `✓ ${Object.keys(L.tiles).length} Waben, ${L.vehicles.length} Fahrzeuge${(L.trafficRaw || []).length ? ", Verkehr" : ""}${AUF ? `, ${L.jobs.length} Aufträge` : ""}`;
      return L;
    };
    const setText = t => {
      ta.value = t;
      check();
      fuellen();
      const L = weltAus(t);
      if (Object.keys(L.tiles).length && !L.errors.length) loadLevel(lvl, t);
      BAU && BAU.zeichnen();
      teilZeichnen();
    };
    wabenSetText = setText;
    BAU = WB.wabenBau({
      svg,
      gruppe: gBau,
      text: () => ta.value,
      setText,
      say: (t, k) => say(t, k),
      frage: q => prompt(q),
      vb: R => {
        bauRand = R;
        setVB();
      }
    });
    const tools = slot.querySelectorAll(".wbtools [data-t]");
    tools.forEach(b =>
      b.addEventListener("click", () => {
        tools.forEach(x => x.classList.toggle("on", x === b));
        BAU.setTool(b.dataset.t);
        $("wbhint").textContent = HINT[b.dataset.t];
      })
    );
    $("wbhint").textContent = HINT.strasse;
    $("wbArt").onchange = e => BAU.setArt(e.target.value);
    $("wbLand").onchange = e => {
      BAU.setLand(e.target.value);
      slot.querySelector('[data-t="land"]').click();
    };
    const antwort = r => (r.fehler ? (say(r.fehler, "bad"), false) : (setText(r.text), true));
    $("wfAdd").onclick = () => {
      if (
        antwort(
          WB.fahrzeug(ta.value, {
            typ: $("wfTyp").value,
            name: $("wfName").value,
            von: $("wfVon").value,
            nach: $("wfNach").value,
            bis: $("wfBis").value,
            warum: $("wfWarum").value
          })
        )
      )
        say("Fahrzeug dazugekommen.", "good");
    };
    $("wvAdd").onclick = () => {
      if (
        antwort(
          WB.verkehr(ta.value, {
            typ: $("wvTyp").value,
            von: $("wvVon").value,
            nach: $("wvNach").value,
            ab: $("wvAb").value,
            alle: +$("wvAlle").value || 0,
            bis: $("wvBis").value
          })
        )
      )
        say("Grauer Verkehr dazugekommen (Knopf «Verkehr: an»).", "good");
    };
    const kopf = (k, v) => {
      const re = new RegExp(`^${k}:.*$`, "m");
      const t = re.test(ta.value) ? ta.value.replace(re, `${k}: ${v}`) : `${k}: ${v}\n` + ta.value;
      setText(t);
    };
    $("wnName").onchange = e => kopf("name", e.target.value);
    $("wnStart").onchange = e => kopf("start", e.target.value);
    $("wnGesch").onchange = e => kopf("geschichte", e.target.value);
    if (AUF) {
      $("wnFeier").onchange = e => kopf("feierabend", e.target.value);
      $("waAdd").onclick = () => {
        const z = id => $(id).value.trim(),
          zeit = /^\d{1,2}[:.]\d{2}$/;
        if (!zeit.test(z("waAb")) || !zeit.test(z("waBis"))) return say("Zeiten bitte so schreiben: 7:35", "bad");
        if (z("waVon") === z("waNach")) return say("Abholort und Ziel müssen verschieden sein.", "bad");
        const was = z("waText") || "Ein Auftrag.",
          t = ta.value.replace(/\s*$/, "") + `\nauftrag: ${z("waTyp")} | ${z("waAb").replace(".", ":")} | ${z("waVon")} → ${z("waNach")} | ${z("waBis").replace(".", ":")} | ${was}\n`;
        setText(t);
        say("Auftrag dazugekommen.", "good");
      };
    }
    ta.oninput = () => {
      clearTimeout(ta.t);
      ta.t = setTimeout(() => {
        const L = check();
        fuellen();
        if (!L.errors.length && Object.keys(L.tiles).length) loadLevel(lvl, ta.value);
        BAU.zeichnen();
      }, 500);
    };
    $("bauLeer").onclick = () =>
      setText(
        `name: ${AUF ? "Meine Aufträge" : "Meine Wabenwelt"}\nstufe: leicht\nstart: 7:30\ngeschichte: Was passiert hier?\n${AUF ? "feierabend: 8:30\n" : ""}kachel: 1 1 Wiese\n`
      );
    $("bauTest").onclick = () => {
      const L = check();
      if (L.errors.length) return say("Zuerst die Fehler beheben: " + L.errors[0], "bad");
      const t = ta.value;
      bauZu();
      loadLevel(lvl, t);
      say("Probefahrt! Mit «✎ Bauen» geht es weiter.", "good");
    };
    $("bauSave").onclick = () => {
      const L = check();
      const m = meine(),
        own = lvl >= LEVELS.length ? lvl - LEVELS.length : -1,
        e = { name: L.name || "Meine Wabenwelt", txt: ta.value };
      if (own >= 0) m[own] = e;
      else m.push(e);
      store.set(MEINE, JSON.stringify(m));
      loadLevel(LEVELS.length + (own >= 0 ? own : m.length - 1), ta.value);
      BAU.zeichnen();
      say("Gespeichert bei «Meine».", "good");
    };
    if ($("bauDel"))
      $("bauDel").onclick = () => {
        const m = meine();
        m.splice(lvl - LEVELS.length, 1);
        store.set(MEINE, JSON.stringify(m));
        bauZu();
        loadLevel(0);
      };
    $("bauZu").onclick = () => bauZu();
    svg.onclick = e => {
      if (!BAU) return;
      const pt = svg.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      const q = pt.matrixTransform(svg.getScreenCTM().inverse());
      if (!imTeil(Math.round((q.x / E.TILE) * 2) / 2)) return say("Hier baut jemand anderes. Dein Teil ist nicht grau.", "bad");
      BAU.tippen(q.x, q.y);
    };
    document.body.classList.add("wbaut");
    setText(start0);
  }
  function bauZu() {
    $("bauslot").innerHTML = "";
    if (BAU) BAU.leeren();
    BAU = null;
    bauRand = null;
    svg.onclick = null;
    document.body.classList.remove("wbaut");
    setVB();
  }

  /* ---------- Mehrspiel ---------- */
  const G = {
    kind: AUF ? "wabena" : FUSS ? "fussw" : "waben",
    pfad: AUF ? "waben-auftrag" : FUSS ? "fuss?form=waben" : "waben",
    vehicles: () => Wd.vehicles,
    /* Aufträge: eine Person ist die Zentrale und verteilt sie (wie in der Kachelwelt) */
    hasZentrale: () => AUF,
    take: (i, jid) => auGeben(i, jid),
    color: i => col(i),
    sig: () => txt0 + "|" + Wd.vehicles.length + "|" + trafficOn + (trafficWenig ? "w" : ""),
    snapshot: () => ({
      name: Wd.name,
      lvl,
      txt: txt0,
      S,
      NST,
      tOn: trafficOn,
      tW: trafficWenig,
      plan,
      planLn,
      round,
      arrivedAt,
      finished,
      tries,
      bahn: BP ? BP.zustand() : null,
      au: AUF ? auNet() : null,
      ...FU.stand()
    }),
    apply(m, o = {}) {
      if (m.txt !== txt0 || (m.tOn !== false) !== trafficOn || !!m.tW !== trafficWenig) {
        lvl = m.lvl;
        txt0 = m.txt;
        if ((m.tOn !== false) !== trafficOn || !!m.tW !== trafficWenig) setTraffic(m.tOn !== false, true, !!m.tW);
        Wd = weltAus(txt0);
        Wd.regelB = true;
        verkehrStufe(Wd, stufe());
        bahnAn(m.lvl, m.txt);
        $("lvname").textContent = Wd.name || "Wabenwelt";
        $("story").textContent = Wd.story || "";
        FU.lade();
        buildMap();
        buildCards();
        levels();
      }
      const keep = m.round === round && plan ? plan.slice() : null,
        keepL = keep ? planLn.slice() : null;
      if (AUF && m.au) auNetApply(m.au);
      S = m.S;
      NST = m.NST || E.npcSpawn(Wd, S, E.newNpc(Wd), Wd.start + m.round);
      plan = m.plan.slice();
      planLn = (m.planLn || plan.map(() => 0)).slice();
      round = m.round;
      FU.setze(m, null, !!keep && !!o.keepMine);
      refreshNpc();
      arrivedAt = m.arrivedAt || Wd.vehicles.map(() => null);
      if (BP && m.bahn) BP.setzen(m.bahn, Wd);
      finished = !!m.finished;
      tries = m.tries || 0;
      history = [];
      if (keep && o.keepMine)
        plan.forEach((_, i) => {
          if (o.keepMine(i)) {
            plan[i] = keep[i];
            planLn[i] = keepL[i];
          }
        });
      update();
    },
    setPlanRemote(i, v, ln) {
      if (!Wd.vehicles[i]) return;
      const l = list(i);
      setPlan(i, l.includes(v) ? v : l.reduce((b, s) => (Math.abs(s - v) < Math.abs(b - v) ? s : b), l[0]), ln, true);
    },
    planOf: i => ({ v: plan[i], ln: planLn[i] }),
    planNow: () => ({ sp: plan.slice(), lp: planLn.slice(), fu: FU.plaene() }),
    runMove(sp, lp, remote, fu) {
      if (anim || finished) return;
      if (remote) {
        plan = sp.slice();
        planLn = (lp || sp.map(() => 0)).slice();
        if (fu) FU.allePlaene(fu);
      }
      runMove(sp, lp);
    },
    busy: () => !!anim,
    say: (t, k) => say(t, k),
    update: () => update(),
    loadDefault: () => loadLevel(lvl),
    onView(v, rolle) {
      if (CK) CK.setView(v, rolle);
    },
    chat: (i, t) => CHAT.sayFrom(i, t),
    trafficOn: () => trafficOn,
    setTraffic(on) {
      setTraffic(on);
    },
    trafficStufe: () => stufe(),
    setTrafficStufe(x) {
      setTraffic(x !== "aus", false, x === "weniger");
    },
    hasZentrale: () => false,
    hasDienst: () => FUSS && !!(Wd && Wd.traffic && Wd.traffic.length) && FU.kannDienst(),
    setLotse(l) {
      if (!FUSS || anim || finished) return;
      FU.setzeDienst(l);
      update();
    },
    onDienst() {
      if (FUSS) FU.zeige(true);
    },
    ...(FUSS
      ? {
          ohneSicht: true,
          dienstHint: "Du bist der Verkehrsdienst: Drück auf «👮», dann hält der Verkehr vor dem Zebrastreifen. Danach «Bereit?».",
          rollenLosen: true,
          rollen: () => (Wd ? FU.rollen() : []),
          rollenHint: () => "Steuere deine Leute mit den Pfeilen zum Fähnchen. Danach «Bereit?».",
          worte: {
            hast: "Du bist dabei. Gleich gibt die Spielleitung den Start frei.",
            plane: "Mach deine Schritte und drück auf „Bereit?“.",
            warte: "Warte, bis die Spielleitung dir jemanden zuteilt.",
            los: "Das Los hat die Leute verteilt."
          },
          da: k => (typeof k === "number" ? !!(S[k] && (S[k].arrived || S[k].gone)) : FU.angekommen(+k.slice(4))),
          schritte: (rolle, p) => FU.fern(+rolle.slice(4), p)
        }
      : {})
  };
  const NET = createNet(G);
  void esc;
  /* 3D-Welt (src/welt3d.js); «Zu Fuss» hat seine eigene 3D-Ansicht */
  if (!FUSS) {
    CK = makeWabenCockpit({
      E,
      NET,
      col,
      get Wd() {
        return Wd;
      },
      get S() {
        return S;
      },
      get plan() {
        return plan;
      },
      get planLn() {
        return planLn;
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
      get fx() {
        return fx;
      },
      get NST() {
        return NST;
      },
      get NP() {
        return NP;
      },
      get lvl() {
        return lvl;
      }
    });
  }
  NET.boot();
  if (FUSS && OPTS.fussBauen) setTimeout(() => fussBau().oeffnen(), 50);
  if (OPTS.bauen) setTimeout(bauen, 50);
  /* Gemeinsam bauen (Mehrspieler + Bauen): alle bauen zusammen an der ganzen Wabenwelt */
  if (OPTS.gemeinsam)
    setTimeout(
      () =>
        gemeinsamBauen({
          group: AUF ? "bauenwa" : "bauenw",
          path: AUF ? "/bauen-waben-auftrag" : "/bauen-waben",
          kind: AUF ? "waben-auftrag" : "waben",
          kindName: AUF ? "Strasse · Wabe · Aufträge" : "Strasse · Wabe",
          label: "Wabenwelt",
          teilen: wabenTeilen,
          say,
          lesen: () => ($("lvtext") && document.querySelector(".wabenbau") ? $("lvtext").value : null),
          setzen: t => {
            if (!document.querySelector(".wabenbau")) bauen();
            if (wabenSetText) wabenSetText(t);
          }
        }),
      150
    );
}
