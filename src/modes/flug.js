/* Flugwelt · Spielart: Flugzeuge rollen, starten, fliegen und landen; der Tower gibt Freigaben, die Spielenden wählen ihre Route selbst.
   Einzelspiel: eine Person macht alles (Flugzeuge fliegen selbst oder werden selbst gesteuert, man ist der Tower).
   Mehrspiel: jedes Kind ein Flugzeug oder einen Tower (einer pro Flughafen). */
import { SPUR } from "../spur.js";
import * as K from "../engine/flug.js";
import { erklaereAblauf, anhaengen, ablaufFlug } from "../schnellster.js";
import { formWahl, FORM_NAME } from "../levels/auswahl.js";
import { gemeinsamBauen, formText, formDaten, formTeilen } from "../gemeinsambau.js";
import { LEVELS, levelOf, FORM_ANZAHL } from "../levels/flug.js";
import { KACHEL, formLevel } from "../engine/flugform.js";
import { $, h, esc, shell, say as uiSay, playerCard, honk, ding, fanfare, uiAudio, sound, MELDE, zoomKeep } from "../ui.js";
import { el, txt, pen } from "../draw/pen.js";
import { flugzeugOben } from "../draw/flugzeuge.js";
import { landschaft, abstandZuLinien } from "../draw/umgebung.js";
import { gelaende, istWasser, muster, FARBE } from "../draw/gelaende.js";
import { createNet } from "../net.js";
import * as CHAT from "../chat.js";
import { makeMotorCockpit, taktDauer } from "./motor-cockpit.js";
import { openBau } from "./netzbau.js";
import { openFlugFormBau } from "./flug-formbau.js";
import * as FFB from "../engine/flugformbau.js";
import { FORM_LEVELS } from "../levels/flug-formen.js";
import * as NB from "../engine/netzbau.js";
import { formNav, schlussKnoepfe, formReplay } from "./form-ordner.js";
import { bauHuelle } from "./form-bauhuelle.js";

const KIND = "flug";
const XCOL = ["#d8343a", "#2f6fd1", "#2e9d5b", "#8a5a2b", "#7b62c9", "#e0662e", "#1f9bb0", "#c4569b"];
const TWCOL = ["#f2a000", "#e07b00", "#d9b100"];
const LAND = "#f6f3e8",
  GRAS = "#e3efd6",
  BETON = "#c9c9c9",
  PISTE = "#6e6e6e",
  /* Fluglinien orange wie auf der gezeichneten Flugkarte (15.12.2026) */
  LUFT = "#e07a1f",
  LUFTDUNKEL = "#a8510f",
  LUFTBAND = "#fff4e6",
  ROT = "#d8343a",
  GRUEN = "#2e9d5b";
const STORE = "av5-flug-sterne";
const WARUM = {
  landefreigabe: "keine Landefreigabe",
  startfreigabe: "wartet auf die Startfreigabe",
  piste: "die Piste ist besetzt",
  besetzt: "das Feld vorne ist besetzt",
  gegen: "Gegenverkehr auf der einspurigen Strecke",
  gegenueber: "auf dem Rollweg kommt jemand entgegen",
  schnell: "zu schnell zum Landen – durchstarten",
  vorfeld: "wartet auf den Schlepper",
  abhaengen: "der Schlepper hängt ab",
  ausgang: "auf dem Rollweg hinaus rollt jemand zur Piste – erst muss er auf die Piste",
  route: "keine nächste Strecke gewählt – wähle unten die nächste Teilstrecke",
  gewitter: "dort ist ein Gewitter – warten oder eine andere Strecke wählen",
  voegel: "dort fliegt ein Vogelschwarm – warten oder eine andere Strecke wählen",
  pistezu: "die Piste ist gesperrt",
  nebel: "Nebel: höchstens 400 km/h aufsetzen – vorher bremsen"
};
const STOER_ICON = { gewitter: "⛈", voegel: "🐦", sperrung: "🚧", nebel: "🌫", verspaetung: "⏱" };
const STOER_WAS = {
  gewitter: "Gewitter: Strecke gesperrt",
  voegel: "Vogelschwarm: Strecke gesperrt",
  sperrung: "Piste gesperrt",
  nebel: "Nebel: Landen höchstens mit 400 km/h"
};

export function start(root, OPTS = {}) {
  /* nur die 5 Levels der gewählten Form zeigen (Startseite: Normal, Kachel, Wabe) */
  const AW = formWahl(LEVELS, "flug", OPTS.form);
  const clk = shell(root, "Luft" + (FORM_NAME[OPTS.form] ? " · " + FORM_NAME[OPTS.form] : ""));
  document.body.classList.add("flugwelt");
  addStyle();
  const svg = el("svg", { id: "map", role: "img", "aria-label": "Plan mit Flughäfen, Pisten und Strecken" }, $("mapwrap"));
  let lvl = 0,
    L,
    N,
    g,
    plan = [],
    selbst = [],
    hist = [],
    histFr = [] /* Bildfolge jeder Runde, für die Wiederholung */,
    endMsg = null,
    RP = null,
    finished = false,
    anim = null,
    zoom = matchMedia("(max-width: 700px)").matches ? 2 : 1,
    crashAt = null,
    fest = 0,
    lastEv = [],
    CK = null /* 3D-Welt */,
    pend = [];
  let best = {};
  try {
    best = JSON.parse(localStorage.getItem(STORE) || "{}") || {};
  } catch (e) {
    best = {};
  }
  /* Formen-Levels kamen vor die bisherigen Karten: alte Sterne einmal verschieben */
  if (best.formen !== 1) {
    const neu = { formen: 1 };
    for (const [k, v] of Object.entries(best)) if (/^\d+$/.test(k)) neu[+k + FORM_ANZAHL] = v;
    best = neu;
    try {
      localStorage.setItem(STORE, JSON.stringify(best));
    } catch (e) {
      /* egal */
    }
  }
  const nP = () => (L ? L.flugzeuge.length : 0);
  const isTower = i => i >= nP();
  const towerCode = i => N.towers[i - nP()];
  const towerIdx = code => nP() + N.towers.indexOf(code);
  const col = i => (isTower(i) ? TWCOL[(i - nP()) % TWCOL.length] : XCOL[i % XCOL.length]);
  const fhName = code => (N.fhs[code] && N.fhs[code].name) || code;
  const say = (t, k, b) => {
    NET.setMsg(t, k);
    uiSay(t, k, b);
  };
  const tm = r => L.start + r;
  const fmtT = m => Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
  const nm = i => L.flugzeuge[i].id;
  MELDE.text = () =>
    JSON.stringify({ level: L && L.name, round: g && g.round, S: g && g.S.map(s => [s.k, s.f, s.v, s.ph, s.loop]), plan, selbst });

  /* ---------- Mehrspiel ---------- */
  const G = {
    kind: KIND,
    vehicles: () =>
      L
        ? L.flugzeuge
            .map(f => ({ person: f.id, label: `${K.TYP[f.typ].name} nach ${f.ziel}` }))
            .concat(N.towers.map(c => ({ person: "Tower " + fhName(c), label: "Tower: Freigaben und Warteschlaufen" })))
        : [],
    color: i => col(i),
    sig: () => String(lvl),
    snapshot: () => ({ name: L.name, lvl, eigen, start: L.start, round: g.round, g, plan, selbst, finished }),
    apply(m, o = {}) {
      if (!m) return;
      if (m.lvl !== lvl || !L || JSON.stringify(m.eigen || null) !== JSON.stringify(eigen)) load(m.lvl, true, m.eigen || null);
      const keep = plan.slice(),
        same = g && m.g && m.g.round === g.round;
      g = m.g;
      plan = (m.plan || []).slice();
      selbst = (m.selbst || []).slice();
      finished = !!m.finished;
      if (same && o.keepMine)
        plan.forEach((_, i) => {
          if (o.keepMine(i)) plan[i] = keep[i];
        });
      update();
    },
    setPlanRemote(i, v, ln) {
      if (ln && typeof ln === "object") {
        if (ln.a) tower(i, ln.a[0], ln.a[1], ln.a[2], true);
        if (ln.s != null && !isTower(i)) selbst[i] = !!ln.s;
      }
      if (v != null && !isTower(i)) {
        const a = K.allowed(N, g, i);
        plan[i] = a.includes(v) ? v : a[0];
        selbst[i] = true;
      }
      update();
    },
    planOf: i => ({ v: isTower(i) ? null : plan[i], ln: pend[i] || null }),
    planNow: () => ({ sp: effPlan(), lp: [] }),
    runMove(sp, lp, remote) {
      runMove(null, remote ? sp : null);
    },
    busy: () => !!anim,
    say: (t, k) => say(t, k),
    update: () => update(),
    /* Startseite wählt die Form (Strecke, Kachel, Waben): mit deren erstem Level beginnen */
    loadDefault: () => load(AW.erster),
    onView(v, rolle) {
      if (CK) CK.setView(v, rolle);
    },
    chat: (i, t) => CHAT.sayFrom(i, t),
    hasZentrale: () => false
  };
  const NET = createNet(G);
  /* 3D-Welt (src/welt3d.js) */
  CK = makeMotorCockpit({
    art: "flug",
    E: K,
    NET,
    col,
    fz: () => L.flugzeuge,
    plan: i => (selbst[i] ? plan[i] : null),
    tue: () => {},
    taten: i => {
      /* dieselben Knöpfe wie auf den Karten: Freigaben vom Tower und die nächste Teilstrecke */
      const l = [...document.querySelectorAll('.ftw button[data-j="' + i + '"], #wahl' + i + " button[data-n]")];
      return l.map(b => ({ t: b.textContent, zu: b.disabled, an: b.classList.contains("fon"), los: () => b.click() }));
    },
    get L() {
      return L;
    },
    get N() {
      return N;
    },
    get g() {
      return g;
    },
    get anim() {
      return anim;
    },
    get finished() {
      return finished;
    },
    get ev() {
      return lastEv;
    },
    get lvl() {
      return lvl;
    }
  });
  /* 3D-Welt (src/welt3d.js) */
  CK = makeMotorCockpit({
    art: "flug",
    E: K,
    NET,
    col,
    fz: () => L.flugzeuge,
    plan: i => (selbst[i] ? plan[i] : null),
    tue: () => {},
    taten: i => {
      /* dieselben Knöpfe wie auf den Karten: Freigaben vom Tower und die nächste Teilstrecke */
      const l = [...document.querySelectorAll('.ftw button[data-j="' + i + '"], #wahl' + i + " button[data-n]")];
      return l.map(b => ({ t: (b.dataset.n && b.dataset.n !== "↶" ? "Weiter: " : "") + b.textContent, zu: b.disabled, an: b.classList.contains("fon"), los: () => b.click() }));
    },
    get L() {
      return L;
    },
    get N() {
      return N;
    },
    get g() {
      return g;
    },
    get anim() {
      return anim;
    },
    get finished() {
      return finished;
    },
    get ev() {
      return lastEv;
    },
    get lvl() {
      return lvl;
    }
  });
  const MEINE = "av5-flug-meine";
  let eigen = null;
  const meine = () => {
    try {
      return JSON.parse(localStorage.getItem(MEINE) || "[]") || [];
    } catch (e) {
      return [];
    }
  };
  const setMeine = m => {
    try {
      localStorage.setItem(MEINE, JSON.stringify(m));
    } catch (e) {
      /* Speicher voll oder gesperrt */
    }
  };
  function eigenLevel(d) {
    if (FFB.istForm(d)) {
      const L0 = formLevel(FFB.alsLevel(d));
      if (L0.errors.length) return null;
      L0.flugzeuge.forEach(t => (t.wunsch = t.wunsch || 90));
      return { ...L0, kap: "Meine", start: L0.start || 480, netzName: d.name || "Eigener Flughafen", loesung: null };
    }
    const { level } = NB.toLevel(d);
    if (!level) return null;
    level.flugzeuge.forEach(t => (t.wunsch = t.wunsch || 90));
    return { ...level, netzName: level.name, loesung: null };
  }
  const sendPlan = (i, ln) => {
    pend[i] = ln || null;
    NET.plan(i);
    pend[i] = null;
  };

  /* ---------- Level ---------- */
  function nav() {
    formNav({
      welt: "flug",
      titel: "Luft",
      lvl,
      haupt: AW.zeig.map(i => ({ i, name: AW.name(i), kap: AW.kap(i), stars: best[i], L: () => levelOf(i) })),
      eigene: meine()
        .map((d, k) => ({ i: LEVELS.length + k, name: d.name || "Eigenes Netz", L: eigenLevel(d) }))
        .filter(x => x.L),
      onPick: i => {
        load(i);
        NET.update();
      },
      onBauen: () => bauen(),
      onNeu: () => bauen({ neu: true })
    });
  }
  function load(i, quiet, data) {
    stopDemo(true);
    fest = 0;
    kursMem.length = 0;
    const own = meine();
    lvl = i < 0 ? -1 : Math.max(0, Math.min(LEVELS.length + own.length - 1, i));
    eigen = data || (lvl >= LEVELS.length ? own[lvl - LEVELS.length] : null);
    L = eigen ? eigenLevel(eigen) : levelOf(Math.max(0, lvl));
    if (!L) {
      eigen = null;
      lvl = 0;
      L = levelOf(0);
    }
    if (!eigen && AW.name(lvl)) L = { ...L, name: AW.name(lvl) };
    N = K.build(L);
    if (N.errors.length) console.warn("Flugwelt", N.errors);
    g = K.newGame(N, { manuell: true });
    plan = L.flugzeuge.map(() => 0);
    selbst = L.flugzeuge.map(() => false);
    hist = [];
    histFr = [];
    endMsg = null;
    if (RP) RP.reset();
    finished = false;
    crashAt = null;
    lastEv = [];
    nav();
    $("lvname").textContent = L.name;
    $("story").textContent = L.story || "";
    buildMap();
    buildCards();
    CK.onBuild();
    fit();
    durchsagen();
    if (!quiet) say(L.story);
    showBtns();
    update();
  }

  /* ---------- Karte ---------- */
  let gDyn, gPlane;
  function fit() {
    const [w, hh] = L.size;
    svg.setAttribute("viewBox", `0 0 ${w} ${hh}`);
    const box = $("mapwrap").clientWidth || 900;
    let W = box * zoom - 6,
      H = (W * hh) / w;
    if (zoom === 1 && innerWidth > innerHeight && innerWidth >= 760) {
      const top = $("mapwrap").getBoundingClientRect().top + scrollY,
        tb = (document.querySelector(".toolbar") || {}).offsetHeight || 0,
        dock = $("dock") && !$("dock").hidden ? $("dock").offsetHeight : 0,
        frei = innerHeight - top - tb - dock - 22;
      if (frei > 160 && H > frei) {
        H = frei;
        W = (H * w) / hh;
      }
    }
    svg.setAttribute("width", Math.round(W));
    svg.setAttribute("height", Math.round(H));
  }
  const P = pts => "M" + pts.map(p => p[0].toFixed(2) + "," + p[1].toFixed(2)).join(" L");
  const mid = c => {
    const cell = N.cells[c];
    if (!cell.weg) return [cell.x, cell.y];
    return K.at(L.wege[cell.weg].pts, (cell.s0 + cell.s1) / 2).p;
  };
  const cellPts = c => {
    const cell = N.cells[c];
    return K.subpath(L.wege[cell.weg].pts, cell.s0, cell.s1);
  };
  /* Richtung auf dem Weg an Stelle k der Route: +1 zum Ende b, −1 zum Anfang a */
  function sgn(r, k) {
    const c = N.cells[r[k]];
    if (!c.weg) return 1;
    const nx = r[k + 1] != null ? N.cells[r[k + 1]] : null,
      pv = k > 0 ? N.cells[r[k - 1]] : null;
    if (nx && nx.weg === c.weg) return nx.k > c.k ? 1 : -1;
    if (pv && pv.weg === c.weg) return pv.k < c.k ? 1 : -1;
    if (nx) return c.k === c.n - 1 ? 1 : c.k === 0 ? -1 : 1;
    if (pv) return c.k === 0 ? 1 : -1;
    return 1;
  }
  /* Lage eines Flugzeugs: Route r, Feld k, Strich f → Punkt und Richtung */
  function lage(r, k, f) {
    const c = N.cells[r[k]];
    if (!c) return { p: [0, 0], d: [1, 0] };
    if (!c.weg) {
      const a = k > 0 ? mid(r[k - 1]) : [c.x - 1, c.y],
        b = r[k + 1] != null ? mid(r[k + 1]) : [c.x + (c.x - a[0]), c.y + (c.y - a[1])];
      const t = (f + 0.5) / K.STRICH;
      const from = t < 0.5 ? a : [c.x, c.y],
        to = t < 0.5 ? [c.x, c.y] : b,
        tt = t < 0.5 ? 0.5 + t : t - 0.5;
      const p = [from[0] + (to[0] - from[0]) * tt, from[1] + (to[1] - from[1]) * tt];
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        l = Math.hypot(dx, dy) || 1;
      return { p, d: [dx / l, dy / l] };
    }
    const t = L.wege[c.weg],
      sg = sgn(r, k),
      u = (f + 0.5) / K.STRICH;
    const s = sg > 0 ? c.s0 + u * (c.s1 - c.s0) : c.s1 - u * (c.s1 - c.s0);
    const q = K.at(t.pts, s);
    return { p: q.p, d: sg > 0 ? q.d : [-q.d[0], -q.d[1]] };
  }
  function buildMap() {
    svg.innerHTML = "";
    pen(svg);
    const D = L.deco || {};
    const defs = el("defs", {}, svg);
    const pat = el(
      "pattern",
      { id: "schraffur", width: 4, height: 4, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" },
      defs
    );
    el("rect", { width: 4, height: 4, fill: "#e4e4e4" }, pat);
    el("line", { x1: 0, y1: 0, x2: 0, y2: 4, stroke: "#9a9a9a", "stroke-width": 1.1 }, pat);
    el("rect", { width: L.size[0], height: L.size[1], fill: LAND }, svg);
    const gS = el("g", {}, svg);
    /* Landschaft wie auf der gezeichneten Flugkarte: Land grün schraffiert, See blau mit gelbem Ufer (nur Kachel/Waben) */
    const G = L.gelaende || null;
    if (G) gelaende(svg, gS, defs, G, L.size);
    else if (L.form && L.form !== "strecke")
      el("rect", { width: L.size[0], height: L.size[1], fill: muster(defs, "g-land", FARBE.land, FARBE.landStrich, "land") }, gS);
    /* Luft «Normal» (Wunsch 10.12.2026): eine durchgehende Flugstrecke ohne Kacheln – Landschaft, darin der Flughafen
       als eine grüne Fläche mit Zaun (statt einzelner Kacheln) */
    const NORMAL = L.form === "strecke";
    if (NORMAL) {
      const bo = (L.kacheln || []).filter(t => t.boden),
        rr = KACHEL / 2;
      /* zusammenhängende Flughäfen: Nachbar-Kacheln gehören zusammen */
      const gruppen = [];
      for (const t of bo) {
        const nah = gruppen.filter(gr => gr.some(u => Math.abs(u.x - t.x) + Math.abs(u.y - t.y) === 1));
        const neu = [t].concat(...nah);
        nah.forEach(gr => gruppen.splice(gruppen.indexOf(gr), 1));
        gruppen.push(neu);
      }
      for (const gr of gruppen) {
        for (const t of gr) el("rect", { x: t.c[0] - rr - 1, y: t.c[1] - rr - 1, width: KACHEL + 2, height: KACHEL + 2, fill: GRAS }, gS);
        const x0 = Math.min(...gr.map(t => t.c[0])) - rr + 8,
          y0 = Math.min(...gr.map(t => t.c[1])) - rr + 8,
          x1 = Math.max(...gr.map(t => t.c[0])) + rr - 8,
          y1 = Math.max(...gr.map(t => t.c[1])) + rr - 8;
        el(
          "rect",
          {
            x: x0,
            y: y0,
            width: x1 - x0,
            height: y1 - y0,
            rx: 18,
            fill: "none",
            stroke: "#6b8f5e",
            "stroke-width": 2,
            "stroke-dasharray": "10 5"
          },
          gS
        );
      }
    }
    /* Formen: Kacheln bzw. Waben als feine Linien (wie bei Strasse, Bahn und Schiff); der Flughafen ist eine helle Fläche
       mit dunkelgrünem Rand wie auf der Zeichnung */
    for (const t of NORMAL ? [] : L.kacheln || []) {
      const [cx, cy] = t.c,
        r = KACHEL / 2,
        pts =
          L.form === "waben"
            ? [30, 90, 150, 210, 270, 330].map(a => [
                cx + (r / 0.866) * Math.cos((a * Math.PI) / 180),
                cy + (r / 0.866) * Math.sin((a * Math.PI) / 180)
              ])
            : [
                [cx - r, cy - r],
                [cx + r, cy - r],
                [cx + r, cy + r],
                [cx - r, cy + r]
              ];
      el(
        "polygon",
        {
          points: pts.map(p => p.join(",")).join(" "),
          fill: t.boden ? "#f7f7f2" : "none",
          stroke: "rgba(70,70,50,0.18)",
          "stroke-width": 0.6
        },
        gS
      );
    }
    if (!NORMAL && L.form === "kachel") {
      const bo = new Set((L.kacheln || []).filter(t => t.boden).map(t => t.x + "," + t.y)),
        r = KACHEL / 2;
      for (const t of (L.kacheln || []).filter(t => t.boden))
        for (const [dx, dy, a, b] of [
          [0, -1, [-r, -r], [r, -r]],
          [1, 0, [r, -r], [r, r]],
          [0, 1, [-r, r], [r, r]],
          [-1, 0, [-r, -r], [-r, r]]
        ])
          if (!bo.has(t.x + dx + "," + (t.y + dy)))
            el(
              "line",
              {
                x1: t.c[0] + a[0],
                y1: t.c[1] + a[1],
                x2: t.c[0] + b[0],
                y2: t.c[1] + b[1],
                stroke: "#1f7a3c",
                "stroke-width": 7,
                "stroke-linecap": "square"
              },
              gS
            );
    }
    for (const [x, y, w, hh] of D.gras || []) el("rect", { x, y, width: w, height: hh, rx: 6, fill: GRAS }, gS);
    for (const d of D.see || []) el("path", { d, fill: "#bfe0f5", stroke: "#7fb3d5", "stroke-width": 0.6 }, gS);
    let seed = 7;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280) * 2 - 1;
    for (const [cx, cy, s] of D.wald || [])
      for (let k = 0; k < 7; k++)
        el("circle", { cx: cx + rnd() * 16 * s, cy: cy + rnd() * 10 * s, r: (7.5 + rnd() * 1.5) * s, fill: "#dcefd2" }, gS);
    for (const [x, y, w, hh] of D.haeuser || [])
      el("rect", { x, y, width: w, height: hh, rx: 0.8, fill: "#e6e6e6", stroke: "#bdbdbd", "stroke-width": 0.3 }, gS);
    /* Umgebung wie bei der Strasse: Bäume, Felder, Gras, Häuser bei den Orten – nicht auf dem Flughafen (Boden-Kacheln) */
    if (L.form) {
      const boden = (L.kacheln || []).filter(t => t.boden),
        ab = abstandZuLinien(
          Object.values(L.wege).map(w => Object.assign(w.pts.slice(), { breite: w.art === "piste" ? 40 : w.art === "strecke" ? 16 : 26 }))
        );
      landschaft(svg, gS, {
        L: { ...L, origin: L.origin || [0, 0] },
        K: KACHEL,
        frei: (x, y, r) =>
          ab(x, y) > r + 6 &&
          !istWasser(G, x, y) &&
          !boden.some(t => Math.abs(t.c[0] - x) < KACHEL / 2 + r && Math.abs(t.c[1] - y) < KACHEL / 2 + r),
        orte: Object.values(L.wege)
          .filter(w => w.station && w.art === "strecke")
          .map(w => [w.station, ...w.pts[Math.floor(w.pts.length / 2)]]),
        namen: D.namen,
        dicht: G ? 0.35 : 0.8
      });
    }
    /* Luft «Normal»: ein paar Wolken über den Luftstrecken (Himmel statt Kacheln) */
    if (NORMAL)
      Object.values(L.wege)
        .filter(w => w.art === "strecke" && w.pts.length > 1)
        .forEach((w, k) => {
          const a = w.pts[0],
            e = w.pts[w.pts.length - 1],
            cx = (a[0] + e[0]) / 2,
            cy = (a[1] + e[1]) / 2 + (k % 2 ? 46 : -46),
            wg = el("g", { opacity: 0.95, "pointer-events": "none" }, gS);
          for (const [dx, dy, r] of [
            [-16, 2, 11],
            [0, -5, 15],
            [17, 1, 12],
            [6, 6, 10]
          ])
            el("circle", { cx: cx + dx, cy: cy + dy, r, fill: "#ffffff", stroke: "#b9c7d3", "stroke-width": 0.8 }, wg);
        });
    for (const [x, y] of D.tower || []) {
      el("rect", { x: x - 5, y: y - 5, width: 10, height: 10, rx: 1, fill: "#fff", stroke: "#555", "stroke-width": 0.6 }, gS);
      txt(gS, x, y + 2.2, "T", { size: 6, cls: "sans", bold: true, fill: "#555" });
    }
    /* Luft: Strecken als blaue Bänder mit Feldstrichen und Zahl */
    const gA = el("g", {}, gS);
    for (const [id, t] of Object.entries(L.wege)) {
      if (t.art !== "strecke") continue;
      const w2 = t.spur === 2;
      el(
        "path",
        {
          d: P(t.pts),
          fill: "none",
          stroke: LUFTBAND,
          opacity: 0.8,
          "stroke-width": w2 ? 16 : 10,
          "stroke-linecap": "round",
          "stroke-linejoin": "round"
        },
        gA
      );
      if (!w2) el("path", { d: P(t.pts), fill: "none", stroke: LUFT, "stroke-width": 2.2, "stroke-linecap": "round" }, gA);
      if (w2)
        for (const o of [-4, 4]) {
          const off = offsetPts(t.pts, o);
          el("path", { d: P(off), fill: "none", stroke: LUFT, "stroke-width": 1.2 }, gA);
        }
      const L0 = K.plen(t.pts);
      for (let k = 1; k < t.n; k++) {
        const q = K.at(t.pts, (L0 * k) / t.n),
          r = w2 ? 8 : 5;
        el(
          "line",
          {
            x1: q.p[0] - q.d[1] * r,
            y1: q.p[1] + q.d[0] * r,
            x2: q.p[0] + q.d[1] * r,
            y2: q.p[1] - q.d[0] * r,
            stroke: LUFT,
            "stroke-width": 0.7
          },
          gA
        );
      }
      /* Verbindungen zu Knoten und Nachbarn ohne Feld */
      for (const [e, spec] of [
        ["a", t.a],
        ["b", t.b]
      ])
        for (const sp of [].concat(spec || [])) {
          const p = e === "a" ? t.pts[0] : t.pts[t.pts.length - 1];
          const q = nbPos(sp, p);
          if (q && Math.hypot(q[0] - p[0], q[1] - p[1]) > 1)
            el("path", { d: P([p, q]), stroke: LUFT, "stroke-width": 2.2, fill: "none" }, gA);
        }
      if (t.station) {
        const q = K.at(t.pts, L0 / 2);
        if (t.sprung) {
          for (const r of [9, 5.5, 2])
            el("circle", { cx: q.p[0], cy: q.p[1], r, fill: r === 2 ? ROT : "none", stroke: ROT, "stroke-width": 0.7 }, gA);
          txt(gA, q.p[0], q.p[1] - 12, "🪂 " + t.station, { size: 5, cls: "sans", fill: "#a32", halo: 1 });
        } else txt(gA, q.p[0], q.p[1] - 8, "➜ " + t.station, { size: 5, cls: "sans", fill: LUFTDUNKEL, halo: 1 });
      } else if (t.name) {
        const q = K.at(t.pts, L0 / 2),
          o = w2 ? 13 : 10,
          x = q.p[0] - q.d[1] * o,
          y = q.p[1] + q.d[0] * o;
        el("circle", { cx: x, cy: y, r: 4.6, fill: "#fff", stroke: LUFTDUNKEL, "stroke-width": 0.6 }, gA);
        txt(gA, x, y + 1.8, t.name, { size: t.name.length > 2 ? 4 : 5, cls: "sans", bold: true, fill: LUFTDUNKEL });
        if (w2) txt(gA, x, y + 8.5, "zweispurig", { size: 3, cls: "sans", fill: LUFTDUNKEL, halo: 0.8 });
      }
    }
    for (const c of N.cells)
      if (c.knoten && c.luft) {
        /* Luftkreuzung als Stern wie auf der Zeichnung */
        const r = 11,
          q = 2;
        el(
          "path",
          {
            d: `M${c.x} ${c.y - r} Q${c.x + q} ${c.y - q} ${c.x + r} ${c.y} Q${c.x + q} ${c.y + q} ${c.x} ${c.y + r} Q${c.x - q} ${c.y + q} ${c.x - r} ${c.y} Q${c.x - q} ${c.y - q} ${c.x} ${c.y - r}Z`,
            fill: LUFTBAND,
            stroke: LUFT,
            "stroke-width": 1.2,
            "stroke-linejoin": "round"
          },
          gA
        );
      }
    /* Boden: Vorfeld schraffiert, Rollwege grau mit gelber Mittellinie, Pisten dunkel */
    const gB = el("g", {}, gS);
    for (const [id, t] of Object.entries(L.wege)) {
      if (t.art === "strecke") continue;
      for (const [e, spec] of [
        ["a", t.a],
        ["b", t.b]
      ])
        for (const sp of [].concat(spec || [])) {
          const p = e === "a" ? t.pts[0] : t.pts[t.pts.length - 1];
          const q = nbPos(sp, p);
          if (!q || Math.hypot(q[0] - p[0], q[1] - p[1]) < 1) continue;
          const other = /^(.+)\.(a|b)$/.exec(sp);
          const otherArt = other && L.wege[other[1]] ? L.wege[other[1]].art : L.knoten && L.knoten[sp] ? L.knoten[sp].art : null;
          if (otherArt === "luft" || otherArt === "strecke" || otherArt == null) continue;
          el(
            "path",
            {
              d: P([p, q]),
              stroke: t.art === "rollweg" || t.art === "piste" ? BETON : "url(#schraffur)",
              "stroke-width": t.art === "piste" ? 14 : 14,
              fill: "none"
            },
            gB
          );
        }
    }
    for (const c of N.cells)
      if (c.knoten && c.boden)
        el(
          "rect",
          {
            x: c.x - 15,
            y: c.y - 15,
            width: 30,
            height: 30,
            rx: 3,
            fill: c.schlepp ? "url(#schraffur)" : BETON,
            stroke: "#8a8a8a",
            "stroke-width": 0.5
          },
          gB
        );
    for (const [id, t] of Object.entries(L.wege)) {
      if (t.art === "strecke") continue;
      const L0 = K.plen(t.pts);
      if (t.art === "vorfeld" || t.art === "gate") {
        el("path", { d: P(t.pts), fill: "none", stroke: "#8a8a8a", "stroke-width": 30.8, "stroke-linecap": "butt" }, gB);
        el("path", { d: P(t.pts), fill: "none", stroke: "url(#schraffur)", "stroke-width": 30, "stroke-linecap": "butt" }, gB);
        if (t.art === "gate") {
          const q = K.at(t.pts, 0);
          txt(
            gB,
            q.p[0],
            q.p[1] + 9,
            String(t.station || "")
              .split(" ")
              .pop(),
            { size: 11, cls: "sans", bold: true, fill: "#333", halo: 1.5 }
          );
          if (t.gross) txt(gB, q.p[0], q.p[1] + 15, "gross", { size: 3.4, cls: "sans", fill: "#333", halo: 0.8 });
        }
      } else if (t.art === "rollweg") {
        const bw = t.breit ? 16 : 12;
        el("path", { d: P(t.pts), fill: "none", stroke: "#8a8a8a", "stroke-width": bw + 0.8 }, gB);
        el("path", { d: P(t.pts), fill: "none", stroke: BETON, "stroke-width": bw }, gB);
        el("path", { d: P(t.pts), fill: "none", stroke: "#e8c21c", "stroke-width": 0.7 }, gB);
        const q = K.at(t.pts, L0 / 2);
        const x = q.p[0] - q.d[1] * (bw / 2 + 5),
          y = q.p[1] + q.d[0] * (bw / 2 + 5);
        el("rect", { x: x - 4, y: y - 4, width: 8, height: 8, rx: 1, fill: "#1d1d1d" }, gB);
        txt(gB, x, y + 2.2, t.name || id, { size: 6, cls: "sans", bold: true, fill: "#e8c21c" });
        if (t.breit) txt(gB, x, y + 8, "breit", { size: 3, cls: "sans", fill: "#333", halo: 0.8 });
        if (t.station) {
          const c = N.cells[N.T[id][(t.halt || [N.T[id].length - 1])[0]]],
            qq = K.at(t.pts, (c.s0 + c.s1) / 2 + (c.s1 - c.s0) * 0.35);
          el(
            "line",
            {
              x1: qq.p[0] - qq.d[1] * (bw / 2),
              y1: qq.p[1] + qq.d[0] * (bw / 2),
              x2: qq.p[0] + qq.d[1] * (bw / 2),
              y2: qq.p[1] - qq.d[0] * (bw / 2),
              stroke: "#e8c21c",
              "stroke-width": 1.4,
              "stroke-dasharray": "1.2 0.8"
            },
            gB
          );
        }
      } else if (t.art === "piste") {
        el("path", { d: P(t.pts), fill: "none", stroke: "#3d3d3d", "stroke-width": 23 }, gB);
        el("path", { d: P(t.pts), fill: "none", stroke: PISTE, "stroke-width": 22 }, gB);
        el("path", { d: P(t.pts), fill: "none", stroke: "#fff", "stroke-width": 0.9, "stroke-dasharray": "6 4" }, gB);
        for (const [s, rot] of [
          [3, 0],
          [L0 - 3, 1]
        ]) {
          const q = K.at(t.pts, s);
          for (let k = -3; k <= 3; k++) {
            if (!k) continue;
            const o = k * 2.6;
            el(
              "line",
              {
                x1: q.p[0] - q.d[1] * o - q.d[0] * 2,
                y1: q.p[1] + q.d[0] * o - q.d[1] * 2,
                x2: q.p[0] - q.d[1] * o + q.d[0] * 2,
                y2: q.p[1] + q.d[0] * o + q.d[1] * 2,
                stroke: "#fff",
                "stroke-width": 0.9
              },
              gB
            );
          }
          void rot;
        }
        const q = K.at(t.pts, L0 / 2);
        txt(gB, q.p[0], q.p[1] - 14, "Piste " + (t.name || id), { size: 6, cls: "sans", bold: true, fill: "#333", halo: 1.2 });
        const pi = N.PI[id];
        if (pi)
          txt(gB, q.p[0], q.p[1] + 18, `${pi.n} Felder · landen bis ${pi.vland} km/h`, { size: 3.6, cls: "sans", fill: "#333", halo: 0.8 });
      } else if (t.art === "platz") {
        const q = K.at(t.pts, L0 / 2);
        el("circle", { cx: q.p[0], cy: q.p[1], r: 15, fill: "#d9d9d9", stroke: "#8a8a8a", "stroke-width": 0.6 }, gB);
        el("circle", { cx: q.p[0], cy: q.p[1], r: 11, fill: "none", stroke: "#fff", "stroke-width": 1 }, gB);
        txt(gB, q.p[0], q.p[1] + 4.5, "H", { size: 13, cls: "sans", bold: true, fill: "#fff" });
      }
      /* Feldgrenzen am Boden (3 cm) und Striche (0,3 cm) auf Pisten und Rollwegen */
      if (t.art === "piste" || t.art === "rollweg" || t.art === "vorfeld") {
        const half = t.art === "piste" ? 11 : t.art === "vorfeld" ? 15 : t.breit ? 8 : 6;
        for (let k = 1; k < t.n; k++) {
          const q = K.at(t.pts, (L0 * k) / t.n);
          el(
            "line",
            {
              x1: q.p[0] - q.d[1] * half,
              y1: q.p[1] + q.d[0] * half,
              x2: q.p[0] + q.d[1] * half,
              y2: q.p[1] - q.d[0] * half,
              stroke: "#fff",
              "stroke-width": 0.9
            },
            gB
          );
        }
        if (t.art !== "vorfeld")
          for (let k = 1; k < t.n * K.STRICH; k++) {
            if (k % K.STRICH === 0) continue;
            const q = K.at(t.pts, (L0 * k) / (t.n * K.STRICH)),
              o = half - 1.6;
            el(
              "line",
              {
                x1: q.p[0] - q.d[1] * o,
                y1: q.p[1] + q.d[0] * o,
                x2: q.p[0] - q.d[1] * half,
                y2: q.p[1] + q.d[0] * half,
                stroke: "#fff",
                "stroke-width": 0.35
              },
              gB
            );
          }
      }
    }
    for (const [name, x, y, size, anchor, fill] of D.namen || [])
      txt(gS, x, y, name, { size, anchor: anchor || "middle", fill: fill || "#333" });
    /* Orte auf dem Land (Detailstufe): Haus mit Namen */
    for (const [x, y, name, icon] of D.gebaeude || []) {
      txt(gS, x, y + 12, icon || "🏠", { size: KACHEL * 0.32 });
      txt(gS, x, y + KACHEL * 0.3, name, { size: KACHEL * 0.11, fill: "#333", halo: 3 });
    }
    gDyn = el("g", {}, svg);
    gPlane = el("g", {}, svg);
  }
  function nbPos(spec, from) {
    const m = /^(.+)\.(a|b)$/.exec(spec);
    if (m) {
      const t = L.wege[m[1]];
      if (!t) return null;
      return m[2] === "a" ? t.pts[0] : t.pts[t.pts.length - 1];
    }
    const k = L.knoten && L.knoten[spec];
    return k ? k.pos : from;
  }
  function offsetPts(pts, o) {
    return pts.map((p, k) => {
      const a = pts[Math.max(0, k - 1)],
        b = pts[Math.min(pts.length - 1, k + 1)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [p[0] - ((b[1] - a[1]) / l) * o, p[1] + ((b[0] - a[0]) / l) * o];
    });
  }
  function drawDyn() {
    gDyn.innerHTML = "";
    /* belegte Pisten rot umranden */
    for (const [pid, pi] of Object.entries(N.PI)) {
      const j = K.pisteBelegt(N, g, pid, -1);
      const t = L.wege[pid];
      if (j >= 0)
        el("path", { d: P(t.pts), fill: "none", stroke: ROT, "stroke-width": 1.2, "stroke-dasharray": "4 2", transform: "" }, gDyn);
      void pi;
    }
    drawStoerungen();
    drawReisende();
    if (crashAt != null) {
      const c = N.cells[crashAt];
      el("circle", { cx: c.x, cy: c.y, r: 18, fill: "none", stroke: "#cf2059", "stroke-width": 1.6, "stroke-dasharray": "3 2" }, gDyn);
    }
    /* Spur: so weit kommt jedes Flugzeug in dieser Runde */
    if (!anim && !finished)
      g.S.forEach((s, i) => {
        if (s.done || !s.aktiv || s.loop) return;
        const v = selbst[i] ? plan[i] : K.fahrer(N, g, i);
        const sp = K.spur(N, g, i, v);
        if (!sp.length) return;
        const pts = [lage(s.r, s.k, s.f).p];
        let k = s.k;
        for (const [c, f] of sp) {
          while (s.r[k] !== c && k < s.r.length - 1) k++;
          pts.push(lage(s.r, k, f).p);
        }
        el(
          "path",
          {
            d: P(pts),
            fill: "none",
            stroke: col(i),
            "stroke-width": 1.6,
            "stroke-dasharray": "2.4 1.6",
            "stroke-linecap": "round",
            opacity: 0.9
          },
          gDyn
        );
        const e = pts[pts.length - 1];
        el("circle", { cx: e[0], cy: e[1], r: 1.8, fill: "#fff", stroke: col(i), "stroke-width": 1 }, gDyn);
      });
  }
  /* Störungen auf der Karte: gestrichelt = angesagt, rot = jetzt (wie Zug und Schiff) */
  function drawStoerungen() {
    for (const st of N.stoer || []) {
      if (st.art === "verspaetung") continue;
      const jetzt = K.aktiv(st, g.round),
        bald = !jetzt && g.round < st.von && g.round >= st.von - K.ANGEKUENDIGT;
      if (!jetzt && !bald) continue;
      const farbe = jetzt ? ROT : "#e08a2e",
        lab = `${STOER_ICON[st.art] || "⚠"} ${jetzt ? (st.bis != null ? "bis " + fmtT(tm(st.bis)) : "jetzt") : "ab " + fmtT(tm(st.von))}`;
      if (st.art === "sperrung" || st.art === "nebel") {
        const pids = st.art === "sperrung" ? st.pisten : Object.keys(N.PI).filter(p => N.PI[p].fh === st.flughafen);
        for (const pid of pids) {
          const t = L.wege[pid];
          el(
            "path",
            {
              d: P(t.pts),
              fill: "none",
              stroke: st.art === "nebel" ? "#ffffff" : farbe,
              "stroke-width": st.art === "nebel" ? 30 : 4,
              "stroke-opacity": st.art === "nebel" ? (jetzt ? 0.75 : 0.35) : 0.9,
              "stroke-dasharray": jetzt ? (st.art === "nebel" ? "" : "10 6") : "4 4",
              "stroke-linecap": "round"
            },
            gDyn
          );
          const m = K.at(t.pts, K.plen(t.pts) / 2).p;
          txt(gDyn, m[0], m[1] - 24, lab, { size: KACHEL * 0.13, bold: true, fill: farbe, halo: 3 });
        }
        continue;
      }
      if (!st.bereich) continue;
      const [x, y, r] = st.bereich;
      el(
        "circle",
        {
          cx: x,
          cy: y,
          r: r * 0.92,
          fill: jetzt ? (st.art === "gewitter" ? "rgba(70,80,110,.28)" : "rgba(216,52,58,.10)") : "none",
          stroke: farbe,
          "stroke-width": 2,
          "stroke-dasharray": jetzt ? "" : "6 4"
        },
        gDyn
      );
      const ic = txt(gDyn, x, y + KACHEL * 0.12, STOER_ICON[st.art], { size: KACHEL * 0.36 });
      if (!jetzt) ic.setAttribute("opacity", 0.5);
      txt(gDyn, x, y - r * 0.5, lab, { size: KACHEL * 0.13, bold: true, fill: farbe, halo: 3 });
    }
  }
  /* Wo warten Reisende? Flughafen: beim Namen; Ort am Rand: beim Ende der Strecke */
  function ortPos(name) {
    for (const [n, x, y] of (L.deco || {}).namen || []) if (n === name) return [x + KACHEL * 0.5, y + KACHEL * 0.25];
    const c = N.cells.find(q => q.station === name && q.luft);
    return c ? [c.x, c.y + KACHEL * 0.25] : null;
  }
  function drawReisende() {
    if (!g.P) return;
    const proOrt = {};
    (L.reisende || []).forEach((p, k) => {
      const q = g.P[k];
      if (q.in != null || q.done) return;
      (proOrt[q.at] = proOrt[q.at] || []).push(p.name);
    });
    for (const [ort, namen] of Object.entries(proOrt)) {
      const pos = ortPos(ort);
      if (!pos) continue;
      namen.forEach((n, j) => {
        txt(gDyn, pos[0] + j * KACHEL * 0.32, pos[1], "🧍", { size: KACHEL * 0.2 });
        txt(gDyn, pos[0] + j * KACHEL * 0.32, pos[1] + KACHEL * 0.12, n, { size: KACHEL * 0.08, halo: 2 });
      });
    }
  }
  /* Kasten «Durchsagen» unter der Geschichte: Störungen, Verspätungen und Reisende (wie Zug und Schiff) */
  function durchsagen() {
    let box = $("fdurch");
    const st = (N.stoer || []).filter(x => x.art !== "verspaetung"),
      rs = L.reisende && L.reisende.length,
      vs = L.flugzeuge.filter(t => t.verspaetet);
    if (!st.length && !rs && !vs.length) {
      if (box) box.hidden = true;
      return;
    }
    if (!box) {
      box = h("details", { class: "box fdurch", id: "fdurch", open: "" });
      $("storybox").after(box);
    }
    box.hidden = false;
    const zeile = x => {
      const vorbei = x.bis != null && g.round >= x.bis,
        aktiv = K.aktiv(x, g.round);
      const wo_ =
        x.art === "nebel"
          ? x.flughafen
          : x.art === "sperrung"
            ? x.pisten.map(p => "Piste " + N.PI[p].name).join(", ")
            : x.x != null
              ? `Kachel ${x.x + 1}/${x.y + 1}`
              : "";
      return `<li class="${vorbei ? "vorbei" : aktiv ? "aktiv" : ""}">${STOER_ICON[x.art] || "⚠"} ${x.grund ? "<b>" + esc(x.grund) + ":</b> " : ""}${esc(STOER_WAS[x.art] || x.art)}${wo_ ? " (" + esc(wo_) + ")" : ""} ab ${fmtT(tm(x.von))}${x.bis != null ? " bis " + fmtT(tm(x.bis)) : ""}.${vorbei ? " ✓ vorbei" : aktiv ? " <b>jetzt</b>" : ""}</li>`;
    };
    const rz = (p, k) => {
      const q = g.P ? g.P[k] : {};
      const wo_ = q.done
        ? `✓ in ${esc(p.nach)} (${fmtT(tm(q.arr))})`
        : q.in != null
          ? `in der ${esc(L.flugzeuge[q.in].id)}`
          : `wartet in ${esc(q.at || p.von)}${p.ab ? " ab " + fmtT(tm(p.ab)) : ""}`;
      return `<li>🧍 <b>${esc(p.name)}</b> ${esc(p.von)} → ${p.ueber ? esc(p.ueber) + " (umsteigen) → " : ""}${esc(p.nach)} · <span class="meta">${wo_}</span></li>`;
    };
    box.innerHTML =
      `<summary class="hand">📢 Durchsagen${rs ? " und Reisende" : ""}</summary>` +
      (st.length || vs.length
        ? `<ul>${st
            .slice()
            .sort((a, b) => a.von - b.von)
            .map(zeile)
            .join(
              ""
            )}${vs.map(t => `<li>⏱ ${esc(t.id)} fliegt ${t.verspaetet.min} Min. später ab (neu ${fmtT(tm(t.ab || 0))})${t.verspaetet.grund ? " – " + esc(t.verspaetet.grund) : ""}.</li>`).join("")}</ul>`
        : "") +
      (rs
        ? `<p class="meta">Reisende steigen am Gate (oder vor dem Einflug) in ein Flugzeug, das zu ihrem nächsten Ziel fliegt, und steigen bei der Ankunft aus.${L.schluss ? " Alle sollten bis " + esc(L.schluss) + " angekommen sein." : ""}</p><ul>${L.reisende.map(rz).join("")}</ul>`
        : "");
  }
  /* Flugzeug von oben: Rumpf, Flügel, Leitwerk; Spitze in Richtung d */
  function drawPlane(par, x, y, d, typ, c, opts = {}) {
    const gg = el(
      "g",
      {
        transform: `translate(${x.toFixed(2)},${y.toFixed(2)}) rotate(${((Math.atan2(d[1], d[0]) * 180) / Math.PI).toFixed(1)})`,
        class: "fplane" + (opts.cls ? " " + opts.cls : ""),
        opacity: opts.op || 1
      },
      par
    );
    const l = typ.l;
    flugzeugOben(gg, typ, c);
    if (opts.schlepper) {
      el("rect", { x: -l / 2 - 9, y: -3, width: 7, height: 6, rx: 1, fill: "#f2c200", stroke: "#1d1d1d", "stroke-width": 0.4 }, gg);
      if (typ.schlepper > 1)
        el("rect", { x: -l / 2 - 9, y: 4, width: 7, height: 6, rx: 1, fill: "#f2c200", stroke: "#1d1d1d", "stroke-width": 0.4 }, gg);
    }
    return gg;
  }
  /* Flugzeuge zeichnen. pos[i] = { k, f } (für die Bewegung auch Zwischenwerte) */
  /* Kurs: in Fahrtrichtung, weich gedreht (höchstens 25° pro Bild), beim Stehen bleibt der letzte Kurs */
  const kursMem = [];
  function kurs(i, q) {
    const m = kursMem[i];
    const ziel = Math.atan2(q.d[1], q.d[0]);
    if (!m) {
      kursMem[i] = { a: ziel, p: q.p };
      return q.d;
    }
    const dx = q.p[0] - m.p[0],
      dy = q.p[1] - m.p[1];
    const faehrt = Math.hypot(dx, dy) > 0.4;
    /* stehend auf einem Weg: genau in Wegrichtung; auf einem Knoten: letzter Kurs */
    const soll = faehrt ? Math.atan2(dy, dx) : !anim && q.weg ? ziel : m.a;
    let d = soll - m.a;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    const max = anim ? 0.44 : Math.PI;
    m.a += Math.max(-max, Math.min(max, d));
    m.p = q.p;
    return [Math.cos(m.a), Math.sin(m.a)];
  }
  function drawPlanes(pos) {
    gPlane.innerHTML = "";
    const n = g.S.length;
    const proZelle = {};
    for (let i = 0; i < n; i++) {
      const s = g.S[i];
      if (!s.aktiv && s.ph === "L") continue;
      if (s.done && !N.cells[s.r[s.r.length - 1]].boden && !N.cells[s.r[s.r.length - 1]].platz) continue;
      const c = s.r[pos[i].k];
      (proZelle[c] = proZelle[c] || []).push(i);
    }
    for (let i = 0; i < n; i++) {
      const s = g.S[i],
        t = K.typOf(N, i);
      if (!s.aktiv && s.ph === "L") continue;
      if (s.done && !N.cells[s.r[s.r.length - 1]].boden && !N.cells[s.r[s.r.length - 1]].platz) continue;
      const q = lage(s.r, pos[i].k, pos[i].f),
        cell = s.r[pos[i].k],
        dir = kurs(i, { ...q, weg: !!N.cells[s.r[pos[i].k]].weg }),
        nb = proZelle[cell] || [i],
        idx = nb.indexOf(i);
      let [x, y] = q.p;
      const nx = -q.d[1],
        ny = q.d[0];
      if (nb.length > 1 && !s.loop) {
        const o = (idx - (nb.length - 1) / 2) * 16;
        x += nx * o;
        y += ny * o;
      }
      if (s.loop) {
        const o = 24;
        x += nx * o;
        y += ny * o;
        el("circle", { cx: x, cy: y, r: 16, fill: "none", stroke: col(i), "stroke-width": 1, "stroke-dasharray": "3 2" }, gPlane);
        txt(gPlane, x + 18, y - 12, (s.sprung ? "🪂 " : "⟲ ") + s.loop, { size: 6, cls: "sans", bold: true, fill: col(i), halo: 1.2 });
      }
      const m = K.modus(N, g, i);
      const gg = drawPlane(gPlane, x, y, dir, t, col(i), { op: s.done ? 0.35 : !s.aktiv ? 0.6 : 1, schlepper: m === "schlepp" && !s.done });
      const lab = txt(gPlane, x + nx * (t.span / 2 + 5), y + ny * (t.span / 2 + 5) + 2, (s.done ? "✓ " : "") + nm(i), {
        size: 5.2,
        cls: "sans",
        bold: true,
        halo: 1.3,
        fill: col(i)
      });
      lab.classList.add("flabel");
      gg.addEventListener("click", () => {
        const cd = $("card" + i);
        if (cd) cd.scrollIntoView({ block: "nearest", behavior: "smooth" });
      });
    }
  }
  const nowPos = () => g.S.map(s => ({ k: s.k, f: s.f }));

  /* ---------- Tower ---------- */
  function tower(t, j, act, k, remote) {
    if (anim || finished || demo) return;
    if (!remote && NET.mode === "player") {
      if (!NET.canCtl(t)) return;
      sendPlan(t, { a: [j, act, k] });
      return;
    }
    const r = K.tue(N, g, [j, act, k]);
    if (r.err) {
      if (!remote) say(r.err, "bad");
      return;
    }
    uiAudio();
    lastEv = [];
    crashAt = null;
    if (act === "s")
      say(
        r.an ? `🛫 ${nm(j)}: Startfreigabe! Sobald die Piste frei ist, darf ${nm(j)} hinein.` : `${nm(j)}: Startfreigabe zurückgenommen.`,
        r.an ? "good" : ""
      );
    if (act === "l")
      say(
        r.an ? `🛬 ${nm(j)}: Landefreigabe! Die Piste muss frei sein, wenn ${nm(j)} ankommt.` : `${nm(j)}: Landefreigabe zurückgenommen.`,
        r.an ? "good" : ""
      );
    if (act === "w") say(`⟲ ${nm(j)} fliegt 2 Minuten in die Warteschlaufe.`, "good");
    if (act === "n") say(`${nm(j)} fliegt weiter: ${r.text}.`, "good");
    if (act === "u") say(`${nm(j)}: letzte Strecke zurückgenommen.`, "");
    if (act === "r" || act === "t") say(`${nm(j)} fliegt jetzt: ${K.folgeText(N, g.S[j].r.slice(g.S[j].k))}.`, "good");
    update();
  }

  /* ---------- Drucken ---------- */
  function drucken() {
    const old = document.getElementById("fdruck");
    if (old) old.remove();
    const d = h("div", { id: "fdruck" });
    d.innerHTML = `<h1 class="hand">Luft · ${esc(L.name)}</h1><p>${esc(L.story || "")}</p>`;
    const map = svg.cloneNode(true);
    map.removeAttribute("width");
    map.removeAttribute("height");
    map.style.width = "100%";
    d.appendChild(map);
    const rows = L.flugzeuge
      .map((f, i) => {
        const t = K.TYP[f.typ];
        return `<tr><td><b>${esc(f.id)}</b></td><td>${esc(t.name)} (bis ${t.v} km/h${t.lift ? ", abheben " + t.lift : ""})</td><td>${esc(f.start)}</td><td>${esc(f.ziel)}</td><td>${esc((f.halte || []).join(", ") || "–")}</td><td>${fmtT(tm(f.ab || 0))}</td><td>${esc(K.folgeText(N, N.routes[i]))}</td><td>${fmtT(tm(f.wunsch))}</td></tr>`;
      })
      .join("");
    const fh = N.towers.map(c => `${esc(fhName(c))}: ${N.fhs[c].schlepper} Schlepper`).join(" · ");
    d.insertAdjacentHTML(
      "beforeend",
      `<table><tr><th>Flugzeug</th><th>Art</th><th>Start</th><th>Ziel</th><th>Aufgabe</th><th>ab</th><th>Route</th><th>Wunsch</th></tr>${rows}</table>
      <p><b>Flughäfen:</b> ${fh}.</p>
      <p class="meta">1 Feld = 3 cm = 100 km/h in der Luft, 1 Strich = 0,3 cm = 10 km/h am Boden. 1 Runde = 1 Minute. Regeln: Spielheft «Flugwelt».</p>`
    );
    document.body.appendChild(d);
    document.body.classList.add("fprint");
    const done = () => {
      document.body.classList.remove("fprint");
      d.remove();
      removeEventListener("afterprint", done);
    };
    addEventListener("afterprint", done);
    print();
  }

  /* ---------- Knöpfe: Lösung zeigen, Drucken, Weiter ---------- */
  let demo = null;
  function showBtns() {
    const mk = (id, ic, lb, ti, fn) => {
      let b = $(id);
      if (!b) {
        b = h("button", { id, type: "button", title: ti });
        b.innerHTML = `${ic}<span class="lb"> ${lb}</span>`;
        b.onclick = fn;
        $("extra").appendChild(b);
      }
      return b;
    };
    const ff = mk("fweiter", "⏩", "Weiter", "Runden fahren, bis etwas passiert", weiter);
    ff.hidden = NET.mode === "player";
    const b = mk("demo", "💡", "Lösung zeigen", "Eine mögliche Lösung vorspielen", () => (demo ? stopDemo() : startDemo()));
    b.hidden = !L.loesung || NET.mode === "player";
    b.querySelector(".lb").textContent = demo ? " Stopp" : " Lösung zeigen";
    mk("fprintbtn", "🖨", "Drucken", "Plan und Flugplan drucken (analog spielen)", drucken);
  }
  function startDemo() {
    if (!L.loesung || anim) return;
    load(lvl, true);
    g = K.newGame(N);
    demo = { k: 0 };
    showBtns();
    say("So könnte es gehen: Schau, wann der Tower die Freigaben gibt.", "good");
    demoStep();
  }
  function stopDemo(quiet) {
    if (!demo) return;
    clearTimeout(demo.t);
    demo = null;
    if (!quiet) {
      showBtns();
      update();
    }
  }
  function demoStep() {
    if (!demo) return;
    const st = L.loesung[demo.k];
    if (!st || finished) {
      demo = null;
      showBtns();
      return;
    }
    for (const a of st.acts) K.tue(N, g, a);
    selbst = selbst.map(() => false);
    update();
    demo.k++;
    demo.t = setTimeout(() => {
      if (!demo) return;
      runMove(() => demo && (demo.t = setTimeout(demoStep, 250)));
    }, 300);
  }
  /* Runden fahren, bis etwas zu entscheiden ist */
  function weiter() {
    if (anim || finished || demo || NET.mode === "player") return;
    let n = 0;
    const one = () => {
      if (finished) return;
      runMove(() => {
        n++;
        const wichtig = lastEv.filter(e => e.type !== "abheben");
        const wartet = g.S.some((s, i) => {
          const b = K.braucht(N, g, i);
          return b && !s.frei[b.art] && naheAnPiste(i);
        });
        if (n >= 30 || wichtig.length || wartet || crashAt != null || fest >= 3) return;
        setTimeout(one, 60);
      });
    };
    one();
  }
  function naheAnPiste(i) {
    const s = g.S[i];
    for (let x = s.k + 1; x < Math.min(s.r.length, s.k + 4); x++) if (N.cells[s.r[x]].piste) return true;
    return false;
  }

  /* ---------- Karten: Flugzeuge und Tower ---------- */
  function buildCards() {
    const box = $("players");
    box.innerHTML = "";
    L.flugzeuge.forEach((f, i) => {
      const t = K.TYP[f.typ];
      const extra = `<button type="button" class="small" id="self${i}" title="Selbst steuern oder selbst fliegen lassen">🎮 Selbst steuern</button>`;
      const v = {
        person: f.id,
        label: `${t.name} · bis ${t.v} km/h${t.lift ? ` · hebt ab bei ${t.lift}` : ""}${t.platz ? " · startet auf dem Platz H" : ""}${(t.schlepper || 0) > 1 ? " · 2 Schlepper" : ""} · ${t.span / 10} cm`,
        from: f.start,
        to: f.ziel
      };
      const c = playerCard(box, i, v, col(i), extra);
      c.querySelector(".chatbtn").hidden = true;
      $("minus" + i).onclick = () => setPlan(i, -1);
      $("plus" + i).onclick = () => setPlan(i, +1);
      $("self" + i).onclick = () => {
        if (!NET.canCtl(i) || anim || finished) return;
        selbst[i] = !selbst[i];
        if (selbst[i]) {
          const a = K.allowed(N, g, i);
          plan[i] = a.includes(g.S[i].v) ? g.S[i].v : a[a.length - 1];
        }
        if (NET.mode === "player") sendPlan(i, { s: selbst[i] });
        update();
      };
      const hp = h("p", { class: "meta froute", id: "route" + i });
      c.querySelector(".route").after(hp);
      /* Fluganweisung: die Spielenden wählen die nächste Teilstrecke selbst */
      const wb = h("div", { class: "fwahl", id: "wahl" + i });
      hp.after(wb);
      wb.addEventListener("click", e => {
        const b = e.target.closest("button[data-n]");
        if (!b || b.disabled) return;
        if (b.dataset.n === "↶") tower(i, i, "u");
        else tower(i, i, "n", b.dataset.n);
      });
    });
    N.towers.forEach((code, k) => {
      const i = nP() + k;
      const c = playerCard(
        box,
        i,
        { person: "Tower " + fhName(code), label: `Freigaben und Warteschlaufen · ${N.fhs[code].schlepper} Schlepper`, from: "", to: "" },
        col(i),
        ""
      );
      c.classList.add("ftower");
      c.querySelector(".chatbtn").hidden = true;
      c.querySelector(".srow").hidden = true;
      c.querySelector(".route").hidden = true;
      const tb = h("div", { class: "ftw", id: "tw" + k });
      c.querySelector(".cnote").before(tb);
      tb.addEventListener("click", e => {
        const b = e.target.closest("button[data-a]");
        if (!b) return;
        tower(i, +b.dataset.j, b.dataset.a, b.dataset.k != null ? +b.dataset.k : undefined);
      });
    });
  }
  function setPlan(i, d) {
    if (!NET.canCtl(i) || anim || finished) return;
    if (!selbst[i]) {
      selbst[i] = true;
      plan[i] = g.S[i].v;
    }
    const a = K.allowed(N, g, i);
    let k = a.indexOf(plan[i]);
    if (k < 0) k = a.findIndex(x => x >= plan[i]);
    if (k < 0) k = a.length - 1;
    plan[i] = a[Math.max(0, Math.min(a.length - 1, k + d))];
    NET.plan(i);
    update();
  }
  const effPlan = () => L.flugzeuge.map((_, i) => (selbst[i] ? plan[i] : null)).concat(N.towers.map(() => null));
  const MODUS = {
    schlepp: "Schlepper zieht",
    rollen: "rollt",
    anrollen: "Start auf der Piste",
    ausrollen: "bremst auf der Piste",
    luft: "fliegt",
    platz: "auf dem Platz",
    warten: "wartet",
    fertig: "angekommen"
  };
  function noteOf(i) {
    const s = g.S[i],
      f = L.flugzeuge[i];
    if (s.done) return `✓ angekommen ${fmtT(tm(s.arr))}${s.arr <= f.wunsch ? " ★" : " (zu spät)"}`;
    const anBord = g.P ? L.reisende.filter((p, k) => g.P[k].in === i).map(p => p.name) : [];
    const bord = anBord.length ? "🧍 an Bord: " + anBord.join(", ") : "";
    if (!s.aktiv)
      return [f.ab ? `${s.ph === "L" ? "kommt" : "Abflug"} um ${fmtT(tm(f.ab))}${f.verspaetet ? " (verspätet)" : ""}` : "wartet", bord]
        .filter(Boolean)
        .join(" · ");
    const parts = [MODUS[K.modus(N, g, i)] || "", bord];
    if (!selbst[i]) parts.push("fliegt selbst");
    if (s.loop) parts.push(s.sprung ? `🪂 Springer springen (${s.loop} Min.)` : `⟲ Warteschlaufe noch ${s.loop} Min.`);
    const b = K.braucht(N, g, i);
    if (b)
      parts.push(
        s.frei[b.art]
          ? b.art === "s"
            ? "🛫 Startfreigabe ✓"
            : "🛬 Landefreigabe ✓"
          : b.art === "s"
            ? "braucht Startfreigabe"
            : "braucht Landefreigabe"
      );
    const ev = lastEv.find(e => e.i === i && (e.type === "halt" || e.type === "schlaufe"));
    if (ev && WARUM[ev.why]) parts.push("⚠ " + WARUM[ev.why]);
    if (lastEv.some(e => e.i === i && e.type === "schlepper")) parts.push("⚠ kein Schlepper frei");
    const c = N.cells[s.r[s.k]];
    if (c.station && s.v === 0 && c.boden) parts.push(c.station);
    if (s.man && s.k >= s.r.length - 1 && K.optionen(N, g, i).length) parts.push("👉 wähle die nächste Strecke");
    return parts.filter(Boolean).join(" · ");
  }
  function towerHtml(k) {
    const code = N.towers[k],
      t = nP() + k,
      darf = NET.canCtl(t) && !anim && !finished && !demo;
    const rows = [];
    L.flugzeuge.forEach((f, j) => {
      const s = g.S[j];
      if (s.done) return;
      if (K.towerOf(N, g, j) !== code) return;
      const b = K.braucht(N, g, j);
      const btn = (a, lab, on, kk) =>
        `<button type="button" class="small${on ? " fon" : ""}" data-j="${j}" data-a="${a}"${kk != null ? ` data-k="${kk}"` : ""}${darf ? "" : " disabled"}>${lab}</button>`;
      const parts = [];
      if (b && b.art === "s") parts.push(btn("s", s.frei.s ? "🛫 Startfreigabe ✓" : "🛫 Startfreigabe", s.frei.s));
      if (b && b.art === "l") parts.push(btn("l", s.frei.l ? "🛬 Landefreigabe ✓" : "🛬 Landefreigabe", s.frei.l));
      if (s.ph === "L" && s.aktiv && !s.loop && !N.cells[s.r[s.k]].piste) parts.push(btn("w", "⟲ Warteschlaufe"));
      rows.push(
        `<div class="ftwrow"><b style="color:${col(j)}">${esc(f.id)}</b> <span class="meta">nach ${esc(f.ziel)}${(f.halte || []).length ? " über " + esc(f.halte.join(", ")) : ""}</span> ${parts.join(" ")} <span class="meta">· ${esc(K.geplant(N, g, j) || "–")}</span></div>`
      );
    });
    const belegt = Object.values(N.PI)
      .filter(p => p.fh === code)
      .map(p => {
        const j = K.pisteBelegt(N, g, p.id, -1);
        return `Piste ${esc(p.name)}: ${j >= 0 ? "besetzt (" + esc(nm(j)) + ")" : "frei"}`;
      })
      .join(" · ");
    return (rows.join("") || `<p class="meta">Gerade nichts zu tun.</p>`) + `<p class="meta">${belegt}</p>`;
  }

  /* ---------- Anzeige ---------- */
  function update() {
    if (!L) return;
    clk.setTime(tm(g.round));
    durchsagen();
    drawDyn();
    if (!anim) drawPlanes(nowPos());
    L.flugzeuge.forEach((f, i) => {
      const s = g.S[i],
        a = K.allowed(N, g, i);
      if (!a.includes(plan[i])) plan[i] = a.filter(x => x <= plan[i]).pop() || a[0];
      const busy = !!anim || finished || s.done || !NET.canCtl(i) || !!demo;
      const shown = selbst[i] ? plan[i] : null;
      $("kmh" + i).textContent = shown == null ? "auto" : shown;
      $("minus" + i).disabled = busy || a.length < 2 || (shown != null && a.indexOf(plan[i]) <= 0);
      $("plus" + i).disabled = busy || a.length < 2 || (shown != null && a.indexOf(plan[i]) >= a.length - 1);
      const m = K.modus(N, g, i);
      $("pips" + i).textContent =
        shown == null
          ? "fliegt selbst"
          : m === "luft"
            ? `${plan[i] / 100} Feld${plan[i] === 100 ? "" : "er"}`
            : `${plan[i] / 10} Strich${plan[i] === 10 ? "" : "e"}`;
      $("note" + i).textContent = noteOf(i);
      $("due" + i).textContent = `Wunsch ${fmtT(tm(f.wunsch))}`;
      const opt = s.man ? K.optionen(N, g, i) : [];
      const gep = K.geplant(N, g, i);
      $("route" + i).textContent =
        (s.man ? "Geplant: " + (gep || "nur Vorfeld") : "Route: " + (K.folgeText(N, s.r) || "nur Vorfeld")) +
        ((f.halte || []).length ? ` · Aufgabe: ${f.halte.join(", ")}${s.h >= f.halte.length ? " ✓" : ""}` : "");
      const wb = $("wahl" + i);
      if (wb) {
        const zu = s.man && s.ext && s.ext.length && s.k < s.ext[s.ext.length - 1];
        const off = busy ? " disabled" : "";
        wb.hidden = s.done || (!opt.length && !zu);
        wb.innerHTML =
          (opt.length ? `<span class="meta">Nächste Strecke:</span> ` : `<span class="meta">Route bis ans Ziel geplant.</span> `) +
          opt.map(o => `<button type="button" class="small fopt" data-n="${esc(o.key)}"${off}>${esc(o.text)}</button>`).join(" ") +
          (zu ? ` <button type="button" class="small" data-n="↶" title="Letzte Wahl zurücknehmen"${off}>↶</button>` : "");
      }
      const sb = $("self" + i);
      sb.setAttribute("aria-pressed", !!selbst[i]);
      sb.disabled = busy;
      $("card" + i).classList.toggle("done", s.done);
    });
    N.towers.forEach((_, k) => {
      const box = $("tw" + k);
      if (box) box.innerHTML = towerHtml(k);
      const t = nP() + k;
      if ($("note" + t)) $("note" + t).textContent = "";
    });
    $("go").disabled = !!anim || finished || !!demo;
    $("undo").disabled = !!anim || !hist.length || NET.mode === "player";
    NET.update();
    if (CK) CK.onUpdate();
  }

  /* ---------- Runde ---------- */
  function go() {
    if (anim || finished || demo) return;
    uiAudio();
    if (NET.go()) return;
    runMove();
  }
  function runMove(after, remoteSp) {
    if (anim || finished) return;
    const before = K.clone(g);
    const sp = (remoteSp ? remoteSp.slice() : effPlan()).slice(0, nP());
    const res = K.step(N, g, sp);
    /* Bewegung: jedes Flugzeug Strich für Strich vom alten zum neuen Platz */
    const ziel = res.crash ? before : res.g;
    const von = before.S.map(s => s.k * K.STRICH + s.f),
      nach = ziel.S.map((s, i) => (s.r.join() === before.S[i].r.join() ? s.k * K.STRICH + s.f : von[i]));
    const FR = 10,
      frames = [];
    for (let k = 1; k <= FR; k++)
      frames.push(
        before.S.map((s, i) => {
          const x = von[i] + ((nach[i] - von[i]) * k) / FR,
            kk = Math.max(0, Math.min(s.r.length - 1, Math.floor(x / K.STRICH)));
          return { k: kk, f: Math.min(K.STRICH - 1, x - kk * K.STRICH) };
        })
      );
    const takt = taktDauer(CK, frames.length, demo ? 45 : 60);
    anim = { k: 0, vor: before, sp, t0: performance.now(), dur: Math.max(1, frames.length) * takt };
    update();
    const tick = () => {
      if (anim.k < frames.length) {
        drawPlanes(frames[anim.k]);
        anim.k++;
        anim.t = setTimeout(tick, takt);
        return;
      }
      anim = null;
      if (res.crash) {
        g = before;
        kursMem.length = 0;
        crashAt = res.crash.cell;
        if (sound.on) honk();
        const b = res.crash.b >= 0 ? nm(res.crash.b) : "ein anderes Flugzeug";
        say(`Zusammenstoss! ${nm(res.crash.a)} rollt in das Feld von ${b}. Die Runde gilt nicht – langsamer fahren oder warten.`, "bad");
        update();
        NET.afterAnim();
        return;
      }
      hist.push(before);
      histFr.push(frames);
      g = res.g;
      lastEv = res.ev;
      crashAt = null;
      report(res.ev);
      festCheck(before);
      update();
      NET.afterAnim();
      if (after) after();
    };
    tick();
  }
  /* Festgefahren? Niemand bewegt sich mehr, obwohl niemand auf eine Freigabe oder seine Abflugzeit wartet. */
  function festCheck(before) {
    const pos = x => JSON.stringify(x.S.map(s => [s.k, s.f, s.loop, s.done, s.aktiv]));
    const wartet = g.S.some((s, i) => {
      const b = K.braucht(N, g, i);
      return (b && !s.frei[b.art]) || (!s.aktiv && !s.done) || s.loop > 0;
    });
    fest = pos(before) === pos(g) && !wartet && !K.fertig(N, g) ? fest + 1 : 0;
    if (fest >= 3) {
      const steh = g.S.map((s, i) => i).filter(i => !g.S[i].done);
      say(
        `Festgefahren: ${steh.map(nm).join(", ")} kommen nicht mehr aneinander vorbei. Mit «↶ Runde zurück» ein paar Runden zurück und anders planen – zum Beispiel eine Freigabe später geben oder eine Warteschlaufe.`,
        "bad"
      );
    }
  }
  function report(ev) {
    const by = t => ev.filter(e => e.type === t);
    if (K.fertig(N, g)) {
      finished = true;
      const st = K.stars(N, g);
      SPUR.ende({ sterne: st.n, max: st.max, hilfe: !!demo, extra: { selbst: selbst.filter(Boolean).length } });
      if (demo) {
        const dtxt = `So geht es: alle Flugzeuge um ${fmtT(tm(g.round))} angekommen. Jetzt du! («Neu starten»)`;
        endMsg = () => say(dtxt, "good", hist.length ? [["▶ Wiederholung", () => RP.start()]] : []);
        endMsg();
        return;
      }
      if (!eigen && (!best[lvl] || st.n > best[lvl])) {
        best[lvl] = st.n;
        try {
          localStorage.setItem(STORE, JSON.stringify(best));
        } catch (e) {
          /* voll */
        }
        nav();
      }
      if (sound.on) fanfare();
      /* Ankunftszeiten aller und der schnellste Weg aus der Musterlösung (Rückmeldung 10.12.2026) */
      let schnellHtml = "";
      try {
        const A = L.loesung ? ablaufFlug(K, N, L.loesung) : null;
        schnellHtml = erklaereAblauf({
          A,
          fz: L.flugzeuge.map((x, i) => ({
            name: x.id,
            du: g.S[i].arr != null ? tm(g.S[i].arr) : null,
            wunsch: x.wunsch != null ? tm(x.wunsch) : null,
            flug: true
          })),
          fmt: fmtT,
          wort: "Flugzeug"
        });
      } catch (e) {
        /* Auswertung ist Zugabe: Spiel läuft weiter */
      }
      const R = L.reisende || [],
        rAn = g.P ? g.P.filter(q => q.done).length : 0;
      const txt = `Geschafft um ${fmtT(tm(g.round))}! ${"★".repeat(st.n)}${"☆".repeat(st.max - st.n)} – ${st.n} von ${st.max} Sternen (je Flugzeug bis zur Wunschzeit${R.length ? ", einer für alle Reisenden" : ""}).${R.length ? ` Reisende angekommen: ${rAn} von ${R.length}.` : ""}${L.schluss ? ` Ziel war ${L.schluss}.` : ""}`;
      endMsg = () => {
        say(
          txt,
          "good",
          schlussKnoepfe({
            naechster: AW.naechster(lvl) != null ? () => (load(AW.naechster(lvl)), NET.update()) : null,
            nochmals: () => (load(lvl), NET.update()),
            replay: () => RP.start(),
            mitReplay: NET.mode !== "player" && hist.length > 0
          })
        );
        anhaengen(schnellHtml, NET);
      };
      endMsg();
      return;
    }
    const msgs = [];
    /* Warum kommt ein Flugzeug nicht auf die Piste? Genauer sagen, was zu tun ist (Rückmeldung 8.12.2026) */
    const warumMehr = e => {
      const p = K.naechstePiste(N, g, e.i),
        P = p && N.PI[p];
      if (e.why === "schnell" && P)
        return ` Auf der ${P.name} darf es höchstens ${P.vland} km/h schnell landen – rechtzeitig bremsen (100 pro Runde).`;
      if (e.why === "landefreigabe") return " Der Tower muss zuerst die Landefreigabe geben (Knopf 🛬 beim Flugzeug).";
      if (e.why === "piste" && P) return ` Erst wenn die ${P.name} frei ist, darf es landen.`;
      if (e.why === "nebel") return " Im Nebel langsamer anfliegen.";
      return "";
    };
    for (const e of by("ansage"))
      msgs.push(
        `📢 ${e.jetzt ? "Jetzt" : "In 3 Minuten"}: ${e.st.grund || STOER_WAS[e.st.art] || e.st.art}${e.st.grund && STOER_WAS[e.st.art] ? " – " + STOER_WAS[e.st.art] : ""}${e.st.bis != null ? " bis " + fmtT(tm(e.st.bis)) : ""}.`
      );
    for (const e of by("ziel")) msgs.push(`✓ ${nm(e.i)} ist angekommen (${fmtT(tm(e.round))}).`);
    const aus = by("aus"),
      ein = by("ein");
    if (aus.length) msgs.push(`🧍 ${aus.map(e => L.reisende[e.p].name).join(", ")} steigt aus in ${aus[0].at}.`);
    if (ein.length) msgs.push(`🧍 ${ein.map(e => L.reisende[e.p].name + " steigt in die " + nm(e.i)).join(", ")}.`);
    for (const e of by("landung")) msgs.push(`🛬 ${nm(e.i)} ist mit ${e.v} km/h gelandet und bremst.`);
    for (const e of by("abheben")) msgs.push(`🛫 ${nm(e.i)} hebt ab!`);
    for (const e of by("sprung")) msgs.push(`🪂 Über ${e.at} springen die Fallschirmspringer aus der ${nm(e.i)}.`);
    for (const e of by("schlaufe"))
      msgs.push(
        `⟲ ${nm(e.i)} muss in die Warteschlaufe: ${WARUM[e.why] || e.why}${e.j != null && e.j >= 0 ? " (" + nm(e.j) + ")" : ""}.${warumMehr(e)}`
      );
    for (const e of by("zurueck"))
      msgs.push(`${nm(e.i)}: Die Piste ist zu Ende, bevor es abheben konnte – zurück an den Anfang der Piste!`);
    for (const e of by("schlepper")) msgs.push(`${nm(e.i)}: Kein Schlepper frei${e.need > 1 ? " (braucht zwei)" : ""}.`);
    for (const e of by("halt")) if (e.why === "startfreigabe") msgs.push(`${nm(e.i)} wartet an der Haltelinie auf die Startfreigabe.`);
    const bad = by("schlaufe").length || by("zurueck").length;
    if (msgs.length) {
      if (sound.on && by("ziel").length) ding();
      say(msgs.slice(0, 3).join(" "), bad ? "warn" : "good");
    } else say("");
  }
  function undo() {
    if (anim || !hist.length || NET.mode === "player" || RP.running) return;
    g = hist.pop();
    histFr.pop();
    endMsg = null;
    fest = 0;
    kursMem.length = 0;
    finished = false;
    lastEv = [];
    crashAt = null;
    say("Eine Runde zurück.");
    update();
  }

  /* Wiederholung am Schluss (wie Strasse): Runde für Runde im Zeitraffer, mit Spur */
  RP = formReplay({
    svg: () => svg,
    vorLayer: () => gPlane,
    hist: () => hist,
    bilder: () => histFr,
    getG: () => g,
    setG: f => (g = f),
    zeichne: b => drawPlanes(b),
    kopf: b => (b || nowPos()).map((p, i) => (g.S[i] && g.S[i].r && g.S[i].r.length ? lage(g.S[i].r, p.k, p.f).p : null)),
    farbe: i => col(i),
    update: () => update(),
    say: (t, k, b) => say(t, k, b),
    busy: () => !!anim,
    endMsg: () => endMsg && endMsg()
  });

  /* ---------- Knöpfe ---------- */
  $("go").onclick = go;
  $("undo").onclick = undo;
  $("restart").onclick = () => {
    stopDemo();
    if (anim) return;
    load(lvl);
    NET.update();
  };
  $("zoomIn").onclick = () => zoomKeep($("zoomIn"), $("mapwrap"), () => ((zoom = Math.min(4, zoom * 1.25)), fit()));
  $("zoomOut").onclick = () => zoomKeep($("zoomOut"), $("mapwrap"), () => ((zoom = Math.max(1, zoom / 1.25)), fit()));
  $("snd").onclick = () => {
    sound.on = !sound.on;
    $("snd").firstChild.textContent = sound.on ? "🔊" : "🔇";
  };
  addEventListener("resize", () => L && fit());
  $("people").open = true;
  const reg = h("details", { class: "box fregeln" });
  reg.innerHTML = `<summary class="hand">So fliegen die Flugzeuge</summary>
    <ul>
      <li><b>Massstab:</b> 1 Feld = 3 cm. In der Luft ist 1 Feld pro Runde = 100 km/h. Am Boden zählt man Striche: 1 Strich (0,3 cm) pro Runde = 10 km/h. 1 Runde = 1 Minute.</li>
      <li><b>Schlepper</b> (schraffiertes Vorfeld und Gates): zieht das Flugzeug (bis 50 km/h). Ein Schlepper pro Flugzeug, Antonov und Beluga brauchen zwei. Er fährt an wie alle: 0 – 20 – 40 – 50. Er hängt ab, sobald das Flugzeug vom Vorfeld auf den Rollweg zeigt, und holt es nach der Landung am Rand des Vorfelds wieder ab.</li>
      <li><b>Rollen:</b> anfahren 0 – 20 – 40 km/h, bremsen geht immer. Kommt auf einem Rollweg jemand entgegen, wartet man davor.</li>
      <li><b>Start:</b> nur mit 🛫 Startfreigabe und freier Piste. Auf der Piste +20 pro Runde. Kleinflugzeuge heben bei 100 ab, grosse bei 140. Ist die Piste zu Ende: zurück an den Anfang.</li>
      <li><b>Fliegen:</b> nur eine Flughöhe. Tempo in 100er-Schritten, je Runde 100 schneller oder langsamer. Wer in ein besetztes Feld fliegen würde, muss in die <b>Warteschlaufe</b> (2 Minuten). Einspurige Strecke mit Gegenverkehr: auch Warteschlaufe. Zweispurige Strecken haben eine Spur pro Richtung.</li>
      <li><b>Landen:</b> nur mit 🛬 Landefreigabe und freier Piste. Danach bremst das Flugzeug jede Runde um 100 bis 0 – die Piste muss dafür reichen (steht unter der Piste). Wer zu schnell ist oder wenn auf dem Rollweg hinaus jemand zur Piste rollt, startet durch (Warteschlaufe).</li>
      <li><b>Route:</b> Jedes Flugzeug hat ein Ziel. Wer es fliegt, wählt den Weg selbst, Teilstrecke für Teilstrecke: unter dem Flugzeug stehen Knöpfe mit den Strecken, die von hier aus weiterführen (Rollwege mit Buchstaben, Pisten und Strecken mit Zahlen). ↶ nimmt die letzte Wahl zurück, solange man noch nicht dort ist. Ohne nächste Strecke wartet man am Boden; in der Luft kreist man in der Warteschlaufe.</li>
      <li><b>Tower:</b> gibt Start- und Landefreigaben und schickt Flugzeuge in die Warteschlaufe. Er sieht, welche Route jedes Flugzeug geplant hat. Jeder Flughafen hat seinen Tower.</li>
      <li><b>Helikopter und Zeppelin</b> starten und landen auf dem Platz H, ohne Schlepper und ohne Freigabe. <b>Fallschirmspringer:</b> Über dem Sprungplatz dreht das Kleinflugzeug eine Schlaufe (1 Minute).</li>
      <li><b>Selbst steuern 🎮:</b> Du sagst das Tempo. Rollst du am Boden in ein besetztes Feld: Zusammenstoss, die Runde gilt nicht. Sterne: je Flugzeug bis zur Wunschzeit. ⏩ fährt Runden, bis etwas passiert.</li>
    </ul>`;
  $("people").after(reg);

  /* ---------- Eigene Flughäfen («Meine») und Bauen ---------- */
  let fbApi = null;
  function bauen(opt = {}) {
    const slot = $("bauslot");
    if (slot.innerHTML) {
      slot.innerHTML = "";
      if (!opt.neu) return;
    }
    const own = !opt.neu && lvl >= LEVELS.length ? lvl - LEVELS.length : -1;
    /* Neue Formen; ältere eigene freie Netze öffnen weiterhin im alten Baukasten */
    if (opt.neu || !eigen || FFB.istForm(eigen)) {
      const vorlage = opt.neu
        ? FFB.leer(OPTS.form || "kachel")
        : eigen || (lvl >= 0 && lvl < FORM_LEVELS.length ? FFB.ausLevel(FORM_LEVELS[lvl]) : null);
      fbApi = openFlugFormBau({
        slot,
        data: vorlage,
        own: own >= 0,
        TYP: K.TYP,
        pruefe: level => K.build(level).errors,
        rechne: async d => rechne(eigenLevel(d)),
        onTest,
        onSave,
        onDelete
      });
      bauHuelle({ slot, api: fbApi, welt: "flug", form: OPTS.form, orte: d => FFB.orte(d).ziel, fz: ["Flugzeug", "Flugzeuge"] });
      return;
    }
    openBau({
      kind: KIND,
      slot,
      data: eigen || null,
      own: own >= 0,
      TYP: K.TYP,
      pruefe: level => K.build(level).errors,
      rechne: async d => rechne(NB.toLevel(d).level),
      onTest,
      onSave,
      onDelete
    });
    function rechne(level) {
      if (!level) return { fehler: "Die Flugwelt ist noch nicht fertig." };
      const N2 = K.build(level),
        L0 = level.start || 480;
      const r = K.loese(N2, { maxR: 150 });
      if (!r) return { fehler: "Nicht alle Flugzeuge kommen an. Fehlt eine Piste, ein Rollweg, ein Gate oder eine Strecke?" };
      const m = level.flugzeuge.length === 1 ? 2 : 3;
      return {
        wunsch: r.arr.map(a => (a == null ? null : a + m)),
        text: level.flugzeuge
          .map((f, k) => (r.arr[k] == null ? null : `${f.id} ${fmtT(L0 + r.arr[k] + m)}`))
          .filter(Boolean)
          .join(" · ")
      };
    }
    function onTest(d) {
      load(own >= 0 ? lvl : -1, false, d);
      NET.update();
      $("mapwrap").scrollIntoView({ behavior: "smooth", block: "start" });
    }
    function onSave(d) {
      const m = meine();
      if (own >= 0) m[own] = d;
      else m.push(d);
      setMeine(m);
      load(LEVELS.length + (own >= 0 ? own : m.length - 1), true, d);
      NET.update();
      bauen();
      bauen();
      say("Gespeichert. Du findest es unter «📁 Eigene Karten».", "good");
    }
    function onDelete() {
      const m = meine();
      m.splice(own, 1);
      setMeine(m);
      $("bauslot").innerHTML = "";
      load(0);
      NET.update();
    }
  }
  if (OPTS.bauen) setTimeout(bauen, 80);
  /* Gemeinsam bauen (Mehrspieler + Bauen): alle bauen zusammen am gleichen Stand */
  if (OPTS.gemeinsam)
    setTimeout(
      () =>
        gemeinsamBauen({
          teilen: formTeilen(FFB.RASTER, () => fbApi),
          group: "bauenf",
          path: "/bauen-flug",
          kind: "flug",
          kindName: "Luft",
          label: "Luft-Welt",
          say,
          lesen: () => (fbApi && fbApi.offen() ? formText(fbApi.getData()) : null),
          setzen: t => {
            const d = formDaten(t);
            if (!d) return;
            if (!fbApi || !fbApi.offen()) bauen();
            if (fbApi) fbApi.setData(d);
          }
        }),
      200
    );
  NET.boot();
}

function addStyleDurch() {
  if (document.getElementById("fdurch-css")) return;
  const st = document.createElement("style");
  st.id = "fdurch-css";
  st.textContent = `.fdurch ul{margin:4px 0;padding-left:18px;line-height:1.45} .fdurch li.aktiv{color:#cf2059} .fdurch li.vorbei{color:#999} .fdurch p{margin:6px 0 0}`;
  document.head.appendChild(st);
}
function addStyle() {
  addStyleDurch();
  if (document.getElementById("flugstyle")) return;
  const s = document.createElement("style");
  s.id = "flugstyle";
  s.textContent = `
  .flugwelt #map{margin:0 auto}
  .flugwelt #map .fplane{cursor:pointer}
  .flugwelt #map .fplane path,.flugwelt #map .fplane ellipse{stroke-dasharray:none}
  .flugwelt #map text{stroke-linejoin:round}
  .flugwelt .sans{font-family:"Atkinson Hyperlegible",system-ui,sans-serif}
  .flugwelt .froute{margin:2px 0 0;font-size:14px}
  .flugwelt .fregeln ul{margin:6px 0 4px;padding-left:20px;line-height:1.45}
  .flugwelt [aria-pressed=true].small{background:#ffd23a}
  .flugwelt .ftw{display:flex;flex-direction:column;gap:4px;margin:4px 0}
  .flugwelt .ftwrow{display:flex;flex-wrap:wrap;gap:4px;align-items:center}
  .flugwelt .ftwrow button{background:#e8f4ff}
  .flugwelt .ftwrow button.fon{background:#c9f0d4}
  .flugwelt .fwahl{display:flex;gap:4px;align-items:center;flex-wrap:wrap;margin:3px 0}
  .flugwelt .fwahl .fopt{font-weight:600}
  .flugwelt .ftwroute input{width:11em;font:16px/1.2 ui-monospace,monospace;padding:4px 6px;border:1px solid #888;border-radius:6px}
  .flugwelt .pips{font-size:12px;color:#555}
  @media (orientation:landscape) and (min-width:760px){ .flugwelt .story{display:none} .flugwelt .msg{min-height:40px;padding:5px 12px;font-size:18px} }
  #fdruck{display:none}
  @media print{
    @page{size:A4 landscape;margin:10mm}
    body.fprint > *:not(#fdruck){display:none !important}
    body.fprint #fdruck{display:block;font-family:"Atkinson Hyperlegible",sans-serif;font-size:10pt}
    #fdruck h1{font-size:20pt;margin:0 0 4px}
    #fdruck svg{max-height:110mm;border:1px solid #ccc}
    #fdruck table{border-collapse:collapse;margin-top:3mm;width:100%}
    #fdruck td,#fdruck th{border-bottom:1px solid #ccc;padding:2px 5px;text-align:left}
  }`;
  document.head.appendChild(s);
}
