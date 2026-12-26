/* Kanalwelt · Spielart: Schiffe fahren durch Kanäle, Flüsse und Schleusen; Kontrollschiffe bedienen die Schleusen.
   Einzelspiel: eine Person macht alles (Schiffe fahren selbst oder werden selbst gesteuert).
   Mehrspiel: jedes Kind ein Schiff oder ein Kontrollschiff. Schleusen bedient nur, wer ein Kontrollschiff an der Schleuse hat. */
import { SPUR } from "../spur.js";
import * as K from "../engine/kanal.js";
import { erklaereAblauf, anhaengen, ablaufKanal } from "../schnellster.js";
import { formWahl, FORM_NAME } from "../levels/auswahl.js";
import { gemeinsamBauen, formText, formDaten, formTeilen } from "../gemeinsambau.js";
import { LEVELS, levelOf, FORM_ANZAHL } from "../levels/kanal.js";
import { KACHEL, formLevel, wasserBreite, SCHIFF_B } from "../engine/kanalform.js";
import * as KFB from "../engine/kanalformbau.js";
import { openKanalFormBau } from "./kanal-formbau.js";
import { FORM_LEVELS } from "../levels/kanal-formen.js";
import { $, h, esc, shell, say as uiSay, playerCard, honk, ding, fanfare, uiAudio, sound, MELDE, zoomKeep } from "../ui.js";
import { el, txt } from "../draw/pen.js";
import { schiffOben } from "../draw/fahrzeuge-form.js";
import { landschaft, abstandZuLinien } from "../draw/umgebung.js";
import { createNet } from "../net.js";
import * as CHAT from "../chat.js";
import { makeMotorCockpit, taktDauer } from "./motor-cockpit.js";
import { openBau } from "./netzbau.js";
import * as NB from "../engine/netzbau.js";
import { formNav, schlussKnoepfe, formReplay } from "./form-ordner.js";
import { bauHuelle } from "./form-bauhuelle.js";

const KIND = "kanal";
const XCOL = ["#d8343a", "#2f6fd1", "#2e9d5b", "#8a5a2b", "#7b62c9", "#e0662e", "#1f9bb0", "#c4569b"];
const KSCOL = ["#f2a000", "#e07b00", "#d9b100"];
const WASSER = "#bfe0f5",
  UFER = "#7fb3d5",
  LAND = "#f6f3e8",
  ROT = "#d8343a",
  GRUEN = "#2e9d5b";
const STORE = "av5-kanal-sterne";
/* Wasserbreite auf dem Plan: Formen-Levels schmaler (wie die Kacheln), eigene ältere Netze wie früher */
let FORM = false;
const wb = b => (FORM ? wasserBreite(b) : Math.min(22, 3.5 + b * 1.9));
const SB = () => (FORM ? SCHIFF_B : 2.3); /* Schiff: Breite pro Einheit */

export function start(root, OPTS = {}) {
  /* nur die 5 Levels der gewählten Form zeigen (Startseite: Normal, Kachel, Wabe) */
  const AW = formWahl(LEVELS, "kanal", OPTS.form);
  const clk = shell(root, "Wasser" + (FORM_NAME[OPTS.form] ? " · " + FORM_NAME[OPTS.form] : ""));
  document.body.classList.add("kanalwelt");
  addStyle();
  const svg = el("svg", { id: "map", role: "img", "aria-label": "Plan mit Kanälen und Schleusen" }, $("mapwrap"));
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
    lastEv = [],
    CK = null /* 3D-Welt */,
    pend = [];
  let best = {};
  try {
    best = JSON.parse(localStorage.getItem(STORE) || "{}") || {};
  } catch (e) {
    best = {};
  }
  /* Seit 5.12.2026 nur noch die Formen-Levels: Sterne der früheren Karten fallen weg */
  if (best.formen !== 2) {
    const neu = { formen: 2 };
    if (best.formen === 1) for (const [k, v] of Object.entries(best)) if (/^\d+$/.test(k) && +k < FORM_ANZAHL) neu[k] = v;
    best = neu;
    try {
      localStorage.setItem(STORE, JSON.stringify(best));
    } catch (e) {
      /* egal */
    }
  }
  const KMH = () => (L && L.kmh) || K.KMH;
  const ksIdx = () => L.schiffe.map((_, i) => i).filter(i => K.isKS(N, i));
  const col = i => (K.isKS(N, i) ? KSCOL[ksIdx().indexOf(i) % KSCOL.length] : XCOL[i % XCOL.length]);
  const say = (t, k, b) => {
    NET.setMsg(t, k);
    uiSay(t, k, b);
  };
  const tm = r => L.start + r;
  const fmtT = m => Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
  const slName = id => N.SL[id].name;
  const slTitel = id => (/^Schleuse/.test(N.SL[id].name) ? N.SL[id].name : "Schleuse " + N.SL[id].name);
  MELDE.text = () => JSON.stringify({ level: L && L.name, round: g && g.round, SS: g && g.SS, plan, selbst });

  /* ---------- Mehrspiel ---------- */
  const G = {
    kind: KIND,
    vehicles: () =>
      L ? L.schiffe.map(s => ({ person: s.id, label: K.TYP[s.typ].ks ? "Kontrollschiff" : `${K.TYP[s.typ].name} nach ${s.ziel}` })) : [],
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
        if (ln.a) act(i, ln.a[0], ln.a[1], true);
        if (ln.z != null) setZiel(i, ln.z, true);
        if (ln.s != null) selbst[i] = !!ln.s;
      }
      if (v != null) {
        const a = K.allowed(N, g, i);
        plan[i] = a.includes(v) ? v : a[0];
        if (!K.isKS(N, i)) selbst[i] = true;
      }
      update();
    },
    planOf: i => ({ v: plan[i], ln: pend[i] || null }),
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
    art: "schiff",
    E: K,
    NET,
    col,
    fz: () => L.schiffe,
    plan: i => (K.isKS(N, i) || selbst[i] ? plan[i] : null),
    tue: ([a, i, x, y]) => {
      if (a === "A") act(+i, x, y);
      if (a === "B") brueckeTipp(i);
      if (a === "Z") setZiel(+i, +x);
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
  const MEINE = "av5-kanal-meine";
  let eigen = null; /* Daten des eigenen Netzes, das gerade läuft */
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
    if (KFB.istForm(d)) {
      const L0 = formLevel(KFB.alsLevel(d));
      if (L0.errors.length) return null;
      L0.schiffe.forEach(t => (t.wunsch = t.wunsch || 90));
      return { ...L0, kap: "Meine", start: L0.start || 480, netzName: d.name || "Eigener Kanal", loesung: null };
    }
    const { level } = NB.toLevel(d);
    if (!level) return null;
    level.schiffe.forEach(t => (t.wunsch = t.wunsch || 90));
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
      welt: "kanal",
      titel: "Wasser",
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
    FORM = !!L.form;
    N = K.build(L);
    if (N.errors.length) console.warn("Kanalwelt", N.errors);
    g = K.newGame(N);
    plan = L.schiffe.map(() => 0);
    selbst = L.schiffe.map((_, k) => K.isKS(N, k));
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
    if (!quiet) say(L.story);
    showBtns();
    update();
  }

  /* ---------- Karte ---------- */
  let gStat, gDyn, gShip, gHit;
  /* Karte einpassen. Tablet oder Computer quer: Karte, Knöpfe und Steuerleiste ohne Scrollen auf einem Bildschirm */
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
  const cellPts = c => {
    const cell = N.cells[c];
    if (cell.knoten) return [[cell.x, cell.y]];
    return K.subpath(L.wege[cell.weg].pts, cell.s0, cell.s1);
  };
  function buildMap() {
    svg.innerHTML = "";
    el("rect", { width: L.size[0], height: L.size[1], fill: LAND }, svg);
    gStat = el("g", {}, svg);
    /* Formen: Kacheln bzw. Waben als feine Linien (wie bei Strasse und Bahn) */
    for (const t of L.kacheln || []) {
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
      el("polygon", { points: pts.map(p => p.join(",")).join(" "), fill: "#fbfaf4", stroke: "#e3dccb", "stroke-width": 0.4 }, gStat);
    }
    /* Umgebung wie bei der Strasse: Bäume, Felder, Gras, Häuser bei den Häfen (nie im Wasser oder auf Namen) */
    if (L.form) {
      const ab = abstandZuLinien(
        Object.values(L.wege).map(w => Object.assign(w.pts.slice(), { breite: wb(K.ART[w.art] ? K.ART[w.art].b : 3) + 6 }))
      );
      landschaft(svg, gStat, {
        L,
        K: KACHEL,
        frei: (x, y, r) => ab(x, y) > r + 2,
        orte: Object.values(L.wege)
          .filter(w => w.station)
          .map(w => [w.station, ...w.pts[Math.floor(w.pts.length / 2)]]),
        namen: (L.deco || {}).namen,
        dicht: (L.deco || {}).meer ? 0.5 : 1
      });
    }
    const D = L.deco || {};
    for (const d of D.meer || []) el("path", { d, fill: WASSER, stroke: UFER, "stroke-width": 0.5 }, gStat);
    for (const d of D.see || []) el("path", { d, fill: WASSER, stroke: UFER, "stroke-width": 0.5 }, gStat);
    if (D.rhein) el("path", { d: D.rhein, fill: "none", stroke: "#d7ebf7", "stroke-width": 12, "stroke-linecap": "round" }, gStat);
    let seed = 7;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280) * 2 - 1;
    for (const [cx, cy, s] of D.wald || [])
      for (let k = 0; k < 7; k++)
        el("circle", { cx: cx + rnd() * 14 * s, cy: cy + rnd() * 9 * s, r: (6.5 + rnd() * 1.5) * s, fill: "#dcefd2" }, gStat);
    for (const [x, y, w, hh] of D.haeuser || [])
      el("rect", { x, y, width: w, height: hh, rx: 0.8, fill: "#e6e6e6", stroke: "#bdbdbd", "stroke-width": 0.3 }, gStat);
    for (const [x, y, w, hh, name] of D.gebaeude || []) {
      el("rect", { x, y, width: w, height: hh, rx: 1.5, fill: "#efe6da", stroke: "#b9a68c", "stroke-width": 0.4 }, gStat);
      if (name) txt(gStat, x + w / 2, y - 2, name, { size: 5 });
    }
    /* Wasser: jedes Feld so breit, wie es Platz hat */
    const gW = el("g", {}, gStat),
      gW2 = el("g", {}, gStat);
    for (const c of N.cells) {
      if (c.kammer) continue;
      const pts = cellPts(c.id),
        bw = wb(c.b);
      if (c.knoten) {
        el("circle", { cx: c.x, cy: c.y, r: bw / 2 + 0.6, fill: UFER }, gW);
        el("circle", { cx: c.x, cy: c.y, r: bw / 2, fill: WASSER }, gW2);
        continue;
      }
      el(
        "path",
        {
          d: P(pts),
          fill: "none",
          stroke: UFER,
          "stroke-width": bw + 1.2,
          "stroke-linejoin": "round",
          "stroke-linecap": c.art === "hafen" ? "square" : "round"
        },
        gW
      );
      el(
        "path",
        {
          d: P(pts),
          fill: "none",
          stroke: WASSER,
          "stroke-width": bw,
          "stroke-linejoin": "round",
          "stroke-linecap": c.art === "hafen" ? "square" : "round"
        },
        gW2
      );
    }
    /* Verbindungen zu Knoten */
    for (const [id, t] of Object.entries(L.wege))
      for (const [e, nb] of [
        ["a", t.a],
        ["b", t.b]
      ])
        if (nb && L.knoten && L.knoten[nb]) {
          const p = e === "a" ? t.pts[0] : t.pts[t.pts.length - 1],
            c = N.cells[N.T[id][e === "a" ? 0 : N.T[id].length - 1]];
          el("path", { d: P([L.knoten[nb].pos, p]), stroke: UFER, "stroke-width": wb(c.b) + 1.2, fill: "none" }, gW);
          el("path", { d: P([L.knoten[nb].pos, p]), stroke: WASSER, "stroke-width": wb(c.b), fill: "none" }, gW2);
        }
    /* Feldgrenzen */
    for (const [id, t] of Object.entries(L.wege)) {
      if (t.art === "kammer") continue;
      const L0 = K.plen(t.pts);
      for (let k = 1; k < t.n; k++) {
        const q = K.at(t.pts, (L0 * k) / t.n),
          nx = -q.d[1],
          ny = q.d[0],
          c = N.cells[N.T[id][k]],
          r = wb(Math.min(c.b, N.cells[N.T[id][k - 1]].b)) / 2;
        el(
          "line",
          { x1: q.p[0] + nx * r, y1: q.p[1] + ny * r, x2: q.p[0] - nx * r, y2: q.p[1] - ny * r, stroke: "#fff", "stroke-width": 0.7 },
          gStat
        );
      }
      /* Strömung */
      if (t.strom) {
        const q = K.at(t.pts, L0 / 2),
          dd = t.strom === "b" ? q.d : [-q.d[0], -q.d[1]];
        const x = q.p[0] - q.d[1] * (wb(N.cells[N.T[id][0]].b) / 2 + 3.5),
          y = q.p[1] + q.d[0] * (wb(N.cells[N.T[id][0]].b) / 2 + 3.5);
        el(
          "path",
          {
            d: `M${x - dd[0] * 4},${y - dd[1] * 4} L${x + dd[0] * 4},${y + dd[1] * 4} M${x + dd[0] * 4 - dd[0] * 2 - dd[1] * 1.5},${y + dd[1] * 4 - dd[1] * 2 + dd[0] * 1.5} L${x + dd[0] * 4},${y + dd[1] * 4} L${x + dd[0] * 4 - dd[0] * 2 + dd[1] * 1.5},${y + dd[1] * 4 - dd[1] * 2 - dd[0] * 1.5}`,
            stroke: "#5b9cc8",
            "stroke-width": 0.7,
            fill: "none"
          },
          gStat
        );
      }
    }
    /* Ausweichstellen markieren */
    for (const c of N.cells)
      if (c.aus && !(c.k > 0 && N.cells[N.T[c.weg][c.k - 1]].aus)) {
        const q = K.at(L.wege[c.weg].pts, (c.s0 + c.s1) / 2),
          o = wb(c.b) / 2 + 2.2;
        txt(gStat, q.p[0] - q.d[1] * o, q.p[1] + q.d[0] * o + 1.2, "⇆", { size: 3.4, fill: "#3a78a8", cls: "sans" });
      }
    /* Breite (Platz) als Zahl im Kreis: am Anfang jedes Wegs und an Ausweichstellen */
    for (const [id, t] of Object.entries(L.wege)) {
      if (t.art === "kammer") continue;
      let last = null;
      N.T[id].forEach(cid => {
        const c = N.cells[cid];
        if (c.b === last) return;
        last = c.b;
        const q = K.at(t.pts, (c.s0 + c.s1) / 2),
          o = wb(c.b) / 2 + 3;
        const x = q.p[0] + q.d[1] * o,
          y = q.p[1] - q.d[0] * o;
        el("circle", { cx: x, cy: y, r: 2.1, fill: "#fff", stroke: "#3a78a8", "stroke-width": 0.35 }, gStat);
        txt(gStat, x, y + 1, String(c.b), { size: 2.7, cls: "sans", bold: true, fill: "#3a78a8" });
      });
    }
    /* Bootsrampen */
    for (const s of Object.values(N.SL)) {
      if (s.zwilling[0] !== s.id) continue;
      const a = N.cells[s.u],
        b = N.cells[s.o],
        kp = L.wege[N.cells[s.cells[0]].weg].pts,
        q = K.at(kp, K.plen(kp) / 2),
        off = wb(Math.max(a.b, b.b)) / 2 + 4 + (s.zwilling.length > 1 ? wb(s.b) + 1.5 : 0);
      const px = -q.d[1] * off,
        py = q.d[0] * off;
      el(
        "path",
        {
          d: `M${a.x},${a.y} Q${q.p[0] + px * 1.6},${q.p[1] + py * 1.6} ${b.x},${b.y}`,
          fill: "none",
          stroke: "#b08a5a",
          "stroke-width": 0.8,
          "stroke-dasharray": "1.5 1.2"
        },
        gStat
      );
    }
    for (const [name, x, y, size, anchor, fill] of D.namen || [])
      txt(gStat, x, y, name, { size, anchor: anchor || "middle", fill: fill || "#333" });
    gDyn = el("g", {}, svg);
    gShip = el("g", {}, svg);
    gHit = el("g", {}, svg);
    /* Tippflächen: Tore */
    for (const s of Object.values(N.SL))
      for (const side of ["u", "o"]) {
        const p = torPos(s, side),
          a = el("circle", { cx: p.x, cy: p.y, r: 6, class: "khit", fill: "transparent" }, gHit);
        a.addEventListener("click", () => torTipp(s.id, side));
      }
  }
  /* Tor zwischen Kammer und Nachbarfeld: Lage und Richtung */
  function torPos(s, side) {
    const k = N.cells[s.cells[0]],
      t = L.wege[k.weg],
      nb = side === "u" ? s.u : s.o;
    const endA = nbAt(k, "a") === nb;
    const sp = endA ? 0.01 : K.plen(t.pts) - 0.01;
    const q = K.at(t.pts, sp);
    return { x: q.p[0], y: q.p[1], d: q.d, aus: endA ? -1 : 1 };
  }
  function nbAt(k, e) {
    const t = L.wege[k.weg],
      spec = t[e];
    if (!spec) return null;
    const m = /^(.+)\.(a|b)$/.exec(spec);
    if (m) return N.T[m[1]][m[2] === "a" ? 0 : N.T[m[1]].length - 1];
    return N.K[spec];
  }
  function kammerPts(s) {
    const t = L.wege[N.cells[s.cells[0]].weg];
    return t.pts;
  }
  function drawDyn() {
    gDyn.innerHTML = "";
    for (const s of Object.values(N.SL)) {
      const st = g.SS[s.id],
        t = L.wege[N.cells[s.cells[0]].weg],
        pts = kammerPts(s),
        bw = wb(s.b);
      /* Kammer: Mauern, Wasser hell (unten) oder dunkel (oben) */
      el("path", { d: P(pts), fill: "none", stroke: "#8c8c8c", "stroke-width": bw + 3, "stroke-linecap": "butt" }, gDyn);
      el(
        "path",
        {
          d: P(pts),
          fill: "none",
          stroke: st.fuell > 0 ? "#aad6f2" : st.stand === "o" ? "#7cc0ea" : "#dff0fa",
          "stroke-width": bw,
          "stroke-linecap": "butt"
        },
        gDyn
      );
      /* Feldgrenzen in der Kammer */
      const L0 = K.plen(pts);
      for (let k = 1; k < s.len; k++) {
        const q = K.at(pts, (L0 * k) / s.len),
          r = bw / 2;
        el(
          "line",
          {
            x1: q.p[0] - q.d[1] * r,
            y1: q.p[1] + q.d[0] * r,
            x2: q.p[0] + q.d[1] * r,
            y2: q.p[1] - q.d[0] * r,
            stroke: "#fff",
            "stroke-width": 0.5
          },
          gDyn
        );
      }
      const zi = s.zwilling.length > 1 ? s.zwilling.indexOf(s.id) : -1,
        ls = zi === 1 ? -1 : 1,
        ds = zi === 0 ? -1 : 1;
      const q = K.at(pts, L0 / 2),
        nx = -q.d[1] * ls,
        ny = q.d[0] * ls,
        o = bw / 2 + 3.2;
      const lab = (st.fuell > 0 ? `≈ läuft ${st.fuell}` : st.stand === "o" ? "▲ oben" : "▼ unten") + ` · ${s.b} breit · ${s.len} lang`;
      const anc = Math.abs(nx) > 0.5 ? (nx > 0 ? "end" : "start") : "middle";
      txt(gDyn, q.p[0] - nx * (anc === "middle" ? o : bw / 2 + 2), q.p[1] - ny * o + 1.1, lab, {
        size: 3.1,
        cls: "sans",
        bold: true,
        fill: "#2a6a96",
        halo: 1,
        anchor: anc
      });
      /* Tore: rote Linie = zu, grüner Punkt = offen */
      for (const side of ["u", "o"]) {
        const p = torPos(s, side),
          px = -p.d[1] * ds,
          py = p.d[0] * ds,
          r = bw / 2 + 0.6,
          auf = st.tor[side];
        if (!auf)
          el(
            "line",
            {
              x1: p.x + px * r,
              y1: p.y + py * r,
              x2: p.x - px * r,
              y2: p.y - py * r,
              stroke: ROT,
              "stroke-width": 1.7,
              "stroke-linecap": "round"
            },
            gDyn
          );
        el(
          "circle",
          { cx: p.x + px * (r + 2.6), cy: p.y + py * (r + 2.6), r: 1.9, fill: auf ? GRUEN : ROT, stroke: "#fff", "stroke-width": 0.4 },
          gDyn
        );
        const ox = p.x + p.d[0] * p.aus * 5 + p.d[1] * ls * (r + 1.5),
          oy = p.y + p.d[1] * p.aus * 5 - p.d[0] * ls * (r + 1.5);
        txt(gDyn, ox, oy + 1, side === "u" ? "unten" : "oben", { size: 2.5, cls: "sans", fill: "#555", halo: 0.6 });
      }
      void t;
    }
    drawBruecken();
    drawStoerungen();
    drawReisende();
    if (crashAt != null) {
      const c = N.cells[crashAt];
      el("circle", { cx: c.x, cy: c.y, r: 9, fill: "none", stroke: "#cf2059", "stroke-width": 1.6, "stroke-dasharray": "3 2" }, gDyn);
    }
    /* Ziel der Kontrollschiffe */
    for (const i of ksIdx()) {
      const z = g.S[i].ziel;
      if (z == null || z === g.S[i].c) continue;
      const c = N.cells[z];
      el("circle", { cx: c.x, cy: c.y, r: 3.2, fill: "none", stroke: col(i), "stroke-width": 1, "stroke-dasharray": "1.4 1" }, gDyn);
    }
    /* Spur: so weit fährt jedes Schiff in dieser Runde */
    if (!anim && !finished)
      g.S.forEach((s, i) => {
        if (s.done) return;
        const v = K.isKS(N, i) || selbst[i] ? plan[i] : K.fahrer(N, g, i);
        const sp = K.spur(N, g, i, v);
        if (!sp.length) return;
        const pts = [mid(s.c), ...sp.map(mid)];
        el(
          "path",
          {
            d: P(pts),
            fill: "none",
            stroke: col(i),
            "stroke-width": 1.4,
            "stroke-dasharray": "2 1.4",
            "stroke-linecap": "round",
            opacity: 0.9
          },
          gDyn
        );
        const e = pts[pts.length - 1];
        el("circle", { cx: e[0], cy: e[1], r: 1.6, fill: "#fff", stroke: col(i), "stroke-width": 0.9 }, gDyn);
      });
  }
  /* Klappbrücken: Strasse quer über das Wasser; zu = durchgehend, offen = zwei hochgeklappte Hälften. Antippen klappt. */
  function drawBruecken() {
    for (const [name, B] of Object.entries(N.BR || {})) {
      const c = B.cells[0],
        p = mid(c),
        d = dirAt(c, null),
        q = [-d[1], d[0]],
        halb = KACHEL / 2,
        st = g.BR[name],
        gg = el("g", { class: "hit kbr", "data-br": name, style: "cursor:pointer" }, gDyn);
      const A = [p[0] - q[0] * halb, p[1] - q[1] * halb],
        E = [p[0] + q[0] * halb, p[1] + q[1] * halb];
      el("line", { x1: A[0], y1: A[1], x2: E[0], y2: E[1], stroke: "transparent", "stroke-width": 12 }, gg);
      if (!st.offen) {
        el("line", { x1: A[0], y1: A[1], x2: E[0], y2: E[1], stroke: "#1d1d1d", "stroke-width": 5.4 }, gg);
        el("line", { x1: A[0], y1: A[1], x2: E[0], y2: E[1], stroke: "#d9d4c7", "stroke-width": 4.6 }, gg);
        el("line", { x1: A[0], y1: A[1], x2: E[0], y2: E[1], stroke: "#fff", "stroke-width": 0.4, "stroke-dasharray": "1.6 1.2" }, gg);
      } else
        for (const [a, b] of [
          [A, p],
          [E, p]
        ]) {
          const m = [a[0] + (b[0] - a[0]) * 0.55, a[1] + (b[1] - a[1]) * 0.55];
          el("line", { x1: a[0], y1: a[1], x2: m[0], y2: m[1], stroke: "#1d1d1d", "stroke-width": 5.4 }, gg);
          el("line", { x1: a[0], y1: a[1], x2: m[0], y2: m[1], stroke: "#f2efe6", "stroke-width": 4.6 }, gg);
          el(
            "line",
            { x1: m[0], y1: m[1], x2: m[0] - (m[0] - a[0]) * 0.25, y2: m[1] - (m[1] - a[1]) * 0.25, stroke: ROT, "stroke-width": 1.2 },
            gg
          );
        }
      const tx = E[0] + q[0] * 3,
        ty = E[1] + q[1] * 3 + 1.2;
      txt(gg, tx, ty, `${name} · ${st.offen ? "offen" : "zu"}${st.offen ? " · 🚗 warten" : ""}`, {
        size: 3,
        cls: "sans",
        bold: true,
        fill: st.offen ? ROT : "#555",
        halo: 1,
        anchor: q[0] < -0.3 ? "end" : q[0] > 0.3 ? "start" : "middle"
      });
      gg.addEventListener("click", () => brueckeTipp(name));
    }
  }
  const STOER_ICON = { sperrung: "🪵", niedrigwasser: "🏜", nebel: "🌫", schleuse: "🔧" };
  /* Störungen auf der Karte: gestrichelt = angesagt, rot = jetzt */
  function drawStoerungen() {
    for (const st of N.stoer || []) {
      if (st.art === "verspaetung" || !st.p) continue;
      const jetzt = K.aktiv(st, g.round),
        bald = !jetzt && g.round < st.von && g.round >= st.von - K.ANGEKUENDIGT;
      if (!jetzt && !bald) continue;
      const r = KACHEL * 0.46;
      el(
        "rect",
        {
          x: st.p[0] - r,
          y: st.p[1] - r,
          width: 2 * r,
          height: 2 * r,
          rx: 3,
          fill: jetzt ? (st.art === "nebel" ? "rgba(255,255,255,.55)" : "rgba(216,52,58,.10)") : "none",
          stroke: jetzt ? ROT : "#e08a2e",
          "stroke-width": 1,
          "stroke-dasharray": jetzt ? "" : "3 2"
        },
        gDyn
      );
      txt(
        gDyn,
        st.p[0],
        st.p[1] - r + 5,
        `${STOER_ICON[st.art] || "⚠"} ${jetzt ? (st.bis != null ? "bis " + fmtT(tm(st.bis)) : "jetzt") : "ab " + fmtT(tm(st.von))}`,
        {
          size: 3.4,
          cls: "sans",
          bold: true,
          fill: jetzt ? ROT : "#b35f00",
          halo: 1.1
        }
      );
    }
  }
  /* Wartende Reisende als Figuren beim Hafennamen */
  function drawReisende() {
    if (!g.P) return;
    const pos = {};
    for (const [n, x, y] of (L.deco || {}).namen || []) pos[n] = pos[n] || [x, y];
    const proOrt = {};
    (L.reisende || []).forEach((p, k) => {
      const q = g.P[k];
      if (q.in != null || q.done || !pos[q.at]) return;
      (proOrt[q.at] = proOrt[q.at] || []).push(p.name);
    });
    for (const [ort, namen] of Object.entries(proOrt)) {
      const [x, y] = pos[ort];
      namen.forEach(
        (nm, j) =>
          txt(gDyn, x - 6 + j * 7, y + 6, "🧍", { size: 4.4 }) &&
          txt(gDyn, x - 6 + j * 7, y + 8.8, nm, { size: 2.2, cls: "sans", halo: 0.7 })
      );
    }
  }
  function brueckeTipp(name) {
    if (anim || finished || demo) return;
    if (NET.mode === "player") {
      say("Die Brücke bedient, wer das Spiel leitet.", "warn");
      return;
    }
    const r = K.klappe(N, g, name);
    if (r.err) {
      say(r.err, "bad");
      return;
    }
    uiAudio();
    say(
      r.ev === "auf" ? `${name} ist offen – hohe Schiffe kommen durch, die Autos warten.` : `${name} ist wieder zu – die Autos fahren.`,
      "good"
    );
    update();
  }
  /* Kasten «Durchsagen» unter der Geschichte: Störungen und Reisende (wie in der Zugwelt) */
  function durchsagen() {
    let box = $("kdurch");
    const st = (N.stoer || []).filter(x => x.art !== "verspaetung"),
      rs = L.reisende && L.reisende.length,
      vs = L.schiffe.filter(t => t.verspaetet);
    if (!st.length && !rs && !vs.length) {
      if (box) box.hidden = true;
      return;
    }
    if (!box) {
      box = h("details", { class: "box kdurch", id: "kdurch", open: "" });
      $("storybox").after(box);
    }
    box.hidden = false;
    const WAS = {
      sperrung: "Durchfahrt gesperrt",
      niedrigwasser: "Niedrigwasser: beladene Schiffe mit Tiefgang kommen nicht durch",
      nebel: "Nebel: höchstens 10 km/h",
      schleuse: "Schleuse ausser Betrieb"
    };
    const zeile = x => {
      const vorbei = x.bis != null && g.round >= x.bis,
        aktiv = K.aktiv(x, g.round);
      const wo_ = x.schleuse ? x.schleuse : x.x != null ? `Kachel ${x.x + 1}/${x.y + 1}` : "";
      return `<li class="${vorbei ? "vorbei" : aktiv ? "aktiv" : ""}">${STOER_ICON[x.art] || "⚠"} ${x.grund ? "<b>" + esc(x.grund) + ":</b> " : ""}${esc(WAS[x.art] || x.art)}${wo_ ? " (" + esc(wo_) + ")" : ""} ab ${fmtT(tm(x.von))}${x.bis != null ? " bis " + fmtT(tm(x.bis)) : ""}.${vorbei ? " ✓ vorbei" : aktiv ? " <b>jetzt</b>" : ""}</li>`;
    };
    const rz = (p, k) => {
      const q = g.P ? g.P[k] : {};
      const wo_ = q.done ? `✓ in ${esc(p.nach)}` : q.in != null ? `auf der ${esc(L.schiffe[q.in].id)}` : `wartet in ${esc(p.von)}`;
      return `<li>🧍 <b>${esc(p.name)}</b> ${esc(p.von)} → ${esc(p.nach)} · <span class="meta">${wo_}</span></li>`;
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
            )}${vs.map(t => `<li>⏱ ${esc(t.id)} fährt ${t.verspaetet.min} Min. später ab${t.verspaetet.grund ? " – " + esc(t.verspaetet.grund) : ""}.</li>`).join("")}</ul>`
        : "") +
      (rs
        ? `<p class="meta">Reisende steigen in ein Schiff, das in ihrem Hafen hält und noch zu ihrem Ziel fährt.</p><ul>${L.reisende.map(rz).join("")}</ul>`
        : "");
  }
  /* Mitte eines Felds */
  function mid(c) {
    const cell = N.cells[c];
    if (!cell.weg) return [cell.x, cell.y];
    return K.at(L.wege[cell.weg].pts, (cell.s0 + cell.s1) / 2).p;
  }
  /* Richtung des Wegs in Feld c (vorwärts zu nach) */
  function dirAt(c, nach) {
    const cell = N.cells[c];
    let d = [1, 0];
    if (cell.weg) d = K.at(L.wege[cell.weg].pts, (cell.s0 + cell.s1) / 2).d;
    if (nach != null) {
      const a = mid(c),
        b = mid(nach),
        dx = b[0] - a[0],
        dy = b[1] - a[1];
      if (d[0] * dx + d[1] * dy < 0) d = [-d[0], -d[1]];
      if (!cell.weg) {
        const l = Math.hypot(dx, dy) || 1;
        d = [dx / l, dy / l];
      }
    }
    return d;
  }
  /* Schiffe zeichnen: jedes Schiff über so viele Felder, wie es lang ist; im gleichen Feld nebeneinander */
  function drawShips(cellsOf) {
    gShip.innerHTML = "";
    const n = cellsOf.length,
      vis = [...Array(n).keys()].filter(i => !(g.S[i].done && N.cells[cellsOf[i][0]].station));
    /* Spuren nebeneinander: jedes Schiff bekommt einen Platz quer zur Fahrtrichtung */
    const slot = {};
    for (const i of vis) {
      const b = K.typOf(N, i).b,
        mine = new Set(cellsOf[i]);
      const taken = vis.filter(j => slot[j] != null && cellsOf[j].some(c => mine.has(c))).map(j => [slot[j], slot[j] + K.typOf(N, j).b]);
      let s0 = 0;
      while (taken.some(([a, e]) => s0 < e && s0 + b > a)) s0++;
      slot[i] = s0;
    }
    /* Gruppen von Schiffen, die sich (auch über Dritte) Felder teilen: alle gleich zentrieren, sonst liegen sie übereinander */
    const grp = {};
    const wurzel = i => (grp[i] === i ? i : (grp[i] = wurzel(grp[i])));
    for (const i of vis) grp[i] = i;
    for (const i of vis) for (const j of vis) if (i < j && cellsOf[i].some(c => cellsOf[j].includes(c))) grp[wurzel(i)] = wurzel(j);
    const breiteVon = {};
    for (const i of vis) breiteVon[wurzel(i)] = Math.max(breiteVon[wurzel(i)] || 0, slot[i] + K.typOf(N, i).b);
    for (const i of vis) {
      const t = K.typOf(N, i),
        cs = cellsOf[i];
      const W = breiteVon[wurzel(i)];
      const lat = (slot[i] + t.b / 2 - W / 2) * SB();
      /* Mittellinie von hinten nach vorne */
      const s = g.S[i],
        r = K.isKS(N, i) ? null : s.r;
      const head = cs[0];
      let nach = null;
      if (r) {
        const k = r.indexOf(head);
        nach = k >= 0 && k + 1 < r.length ? r[k + 1] : null;
      }
      const dh =
        cs.length > 1
          ? (() => {
              const a = mid(cs[1]),
                b = mid(head),
                l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
              return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
            })()
          : dirAt(head, nach);
      const pts = cs
        .slice()
        .reverse()
        .map(c => mid(c));
      const half = K.FELD * 0.45;
      const hp = mid(head),
        front = [hp[0] + dh[0] * half, hp[1] + dh[1] * half];
      const tail = pts[0],
        dt =
          cs.length > 1
            ? (() => {
                const a = mid(cs[cs.length - 1]),
                  b = mid(cs[cs.length - 2]),
                  l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
                return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
              })()
            : dh;
      const back = [tail[0] - dt[0] * half, tail[1] - dt[1] * half];
      /* Schiffe sind starr: gerade von hinten nach vorne, auch in Kurven und an Zwillingsschleusen (nie verbogen) */
      const cl = Math.hypot(front[0] - back[0], front[1] - back[1]) || 1,
        cd = [(front[0] - back[0]) / cl, (front[1] - back[1]) / cl],
        bug = Math.min(2.4, cl * 0.35),
        line = [back, [front[0] - cd[0] * bug, front[1] - cd[1] * bug], front];
      /* seitlich verschieben: immer zur gleichen Seite des Wasserwegs, egal in welche Richtung das Schiff fährt */
      const mc = cs[Math.floor(cs.length / 2)],
        wd = dirAt(mc, null),
        nq = [-wd[1], wd[0]];
      const off = line.map(p => [p[0] + nq[0] * lat, p[1] + nq[1] * lat]);
      const w = t.b * SB() - 0.4;
      const gg = el("g", { class: "kship hit", "data-i": i }, gShip);
      /* Schiff von oben wie die Fahrzeuge der Strasse (src/draw/fahrzeuge-form.js): starr von Heck zu Bug */
      const hk = off[0],
        bg = off[off.length - 1],
        lang = Math.hypot(bg[0] - hk[0], bg[1] - hk[1]) || 1,
        wink = (Math.atan2(bg[1] - hk[1], bg[0] - hk[0]) * 180) / Math.PI;
      const sg0 = el(
        "g",
        { transform: `translate(${((hk[0] + bg[0]) / 2).toFixed(2)} ${((hk[1] + bg[1]) / 2).toFixed(2)}) rotate(${wink.toFixed(1)})` },
        gg
      );
      schiffOben(sg0, L.schiffe[i].typ, lang, w, col(i), {
        breite: t.ks ? null : t.b,
        beladen: t.tief ? !!s.beladen : undefined,
        lesbar: Math.abs(wink) > 90,
        faehrt: !!anim && !s.done
      });
      /* Name neben das Schiff, auf der Seite seiner Spur (nicht über ein anderes Schiff) */
      const mm = off[Math.floor(off.length / 2)],
        ma = off[Math.max(0, Math.floor(off.length / 2) - 1)],
        mb = off[Math.min(off.length - 1, Math.floor(off.length / 2) + 1)],
        ml = Math.hypot(mb[0] - ma[0], mb[1] - ma[1]) || 1,
        nxl = -(mb[1] - ma[1]) / ml,
        nyl = (mb[0] - ma[0]) / ml,
        sg = lat > 0.01 ? 1 : lat < -0.01 ? -1 : nyl > 0 ? -1 : 1,
        lo = w / 2 + 2.4;
      txt(gShip, mm[0] + nxl * sg * lo, mm[1] + nyl * sg * lo + 1.1, L.schiffe[i].id, {
        size: 3.1,
        cls: "sans",
        bold: true,
        halo: 1.1,
        fill: col(i)
      });
      gg.addEventListener("click", () => {
        const cd = $("card" + i);
        if (cd) cd.scrollIntoView({ block: "nearest", behavior: "smooth" });
      });
    }
    /* erledigte Schiffe klein im Hafen */
    cellsOf.forEach((cs, i) => {
      if (!(g.S[i].done && N.cells[cs[0]].station)) return;
      const p = mid(cs[0]);
      txt(gShip, p[0], p[1] + 1.3 + (i % 3) * 3.4 - 3.4, "✓ " + L.schiffe[i].id, { size: 2.7, cls: "sans", fill: col(i), halo: 0.9 });
    });
  }

  /* ---------- Schleuse bedienen ---------- */
  function ksAt(id) {
    return ksIdx().filter(i => K.anSchleuse(N, g, i, id));
  }
  function torTipp(id, side) {
    const ks = ksAt(id).filter(i => NET.canCtl(i));
    if (!ks.length) {
      say(`Zuerst muss ein Kontrollschiff zur ${slTitel(id)} fahren (Feld vor oder hinter der Kammer).`, "bad");
      return;
    }
    act(ks[0], id, side);
  }
  function act(i, id, a, remote) {
    if (anim || finished || demo) return;
    if (!remote && NET.mode === "player") {
      if (!NET.canCtl(i)) return;
      sendPlan(i, { a: [id, a] });
      return;
    }
    const r = K.bediene(N, g, i, id, a);
    if (r.err) {
      if (!remote) say(r.err, "bad");
      return;
    }
    uiAudio();
    selbst[i] = true;
    lastEv = [];
    crashAt = null;
    if (r.ev === "wasser-ab") say(`${slTitel(id)}: Wasser abgewählt – die Kammer bleibt, wie sie ist.`);
    if (r.ev === "wasser")
      say(`${slTitel(id)}: Das Wasser läuft – in 2 Minuten steht es ${g.SS[id].stand === "u" ? "oben" : "unten"}.`, "good");
    update();
  }
  function setZiel(i, cell, remote) {
    if (anim || finished || demo) return;
    if (!remote && NET.mode === "player") {
      if (!NET.canCtl(i)) return;
      sendPlan(i, { z: cell });
      return;
    }
    K.setZiel(N, g, i, cell);
    selbst[i] = true;
    if (plan[i] === 0) plan[i] = K.typOf(N, i).v;
    update();
  }

  /* ---------- Drucken ---------- */
  function drucken() {
    const old = document.getElementById("kdruck");
    if (old) old.remove();
    const d = h("div", { id: "kdruck" });
    const hl = s => (s.halte || []).map(x => (typeof x === "string" ? x : `${x.at} (${x.min} Min.)`)).join(", ") || "–";
    d.innerHTML = `<h1 class="hand">Wasser · ${esc(L.name)}</h1><p>${esc(L.story || "")}</p>`;
    const map = svg.cloneNode(true);
    map.removeAttribute("width");
    map.removeAttribute("height");
    map.querySelectorAll(".khit").forEach(e => e.remove());
    map.style.width = "100%";
    d.appendChild(map);
    const rows = L.schiffe
      .map((s, i) => {
        const t = K.TYP[s.typ];
        if (t.ks)
          return `<tr><td><b>${esc(s.id)}</b></td><td>Kontrollschiff, Breite 1, bis ${t.v}</td><td colspan="4">Schleusen: ${esc((s.schleusen || []).map(slName).join(", "))}</td></tr>`;
        return `<tr><td><b>${esc(s.id)}</b></td><td>${esc(t.name)}, Breite ${t.b}, Länge ${t.l}, bis ${t.v}</td><td>${esc(s.start)}</td><td>${esc(s.ziel)}</td><td>${esc(hl(s))}</td><td>${fmtT(tm(s.wunsch))}</td></tr>`;
      })
      .join("");
    const sl = Object.values(N.SL)
      .map(s => `${esc(s.name)} (Kammer ${s.b} breit, ${s.len} lang): Wasser ${(L.wasser || {})[s.id] === "o" ? "oben" : "unten"}`)
      .join(" · ");
    d.insertAdjacentHTML(
      "beforeend",
      `<table><tr><th>Schiff</th><th>Art</th><th>Start (8:00)</th><th>nach</th><th>Halt</th><th>Wunsch</th></tr>${rows}</table>
      <p><b>Schleusen am Anfang:</b> ${sl}. Alle Tore zu.</p>
      <p class="meta">1 Feld = 7,5 mm. Tempo = Felder pro Runde (1 Runde = 1 Minute), bremsen bis 0 jederzeit, schneller +4 pro Runde. Breite: Kanal 3, Ausweichstelle 4, Vorhafen 5, Fluss 4, Seekanal 4, See 8, Meer/Hafen 12.
      Höchsttempo: Hafen 2, in die Kammer 2, vor der Kammer 4, Vorhafen 6, Kanal/Seekanal 8, Fluss 10 (gegen die Strömung 8), See 10, Meer 12. Wasser wechseln 2 Minuten. Kacheln, Waben und Schiffe zum Ausdrucken: Druckvorlage «19 Schiffswelt Kacheln und Waben».</p>`
    );
    document.body.appendChild(d);
    document.body.classList.add("kprint");
    const done = () => {
      document.body.classList.remove("kprint");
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
    const ff = mk("kweiter", "⏩", "Weiter", "Runden fahren, bis etwas passiert", weiter);
    ff.hidden = NET.mode === "player";
    const b = mk("demo", "💡", "Lösung zeigen", "Eine mögliche Lösung vorspielen", () => (demo ? stopDemo() : startDemo()));
    b.hidden = !L.loesung || NET.mode === "player";
    b.querySelector(".lb").textContent = demo ? " Stopp" : " Lösung zeigen";
    mk("kprintbtn", "🖨", "Drucken", "Plan und Fahrplan drucken (analog spielen)", drucken);
  }
  function startDemo() {
    if (!L.loesung || anim) return;
    load(lvl, true);
    demo = { k: 0 };
    showBtns();
    say("So könnte es gehen: Schau, wohin die Kontrollschiffe fahren und wann sie die Tore öffnen.", "good");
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
    for (const [i, id, a] of st.acts) K.tueAktion(N, g, +i, id, a);
    for (const [i, [z, v]] of Object.entries(st.ks)) {
      g.S[i].ziel = z;
      plan[i] = v;
    }
    selbst = selbst.map((_, i) => K.isKS(N, i));
    update();
    demo.k++;
    demo.t = setTimeout(() => {
      if (!demo) return;
      runMove(() => demo && (demo.t = setTimeout(demoStep, 350)));
    }, 450);
  }
  /* Runden fahren, bis etwas zu entscheiden ist */
  function weiter() {
    if (anim || finished || demo || NET.mode === "player") return;
    let n = 0;
    const one = () => {
      if (finished) return;
      const before = K.clone(g);
      runMove(() => {
        n++;
        const ev = lastEv.filter(e => e.type !== "signal");
        const ksAngekommen = ksIdx().some(i => before.S[i].c !== g.S[i].c && g.S[i].c === g.S[i].ziel);
        const wartet = g.S.some((s, i) => !K.isKS(N, i) && !s.done && s.v === 0 && before.S[i].v > 0);
        if (n >= 20 || ev.length || ksAngekommen || wartet || crashAt != null) return;
        setTimeout(one, 120);
      });
    };
    one();
  }

  /* ---------- Schiffskarten ---------- */
  const kurzName = id => {
    const s = N.SL[id];
    if (s.zwilling.length < 2) return "";
    const m = /(\S+)$/.exec(s.name);
    return m ? m[1] : String(s.zwilling.indexOf(id) + 1);
  };
  function buildCards() {
    const box = $("players");
    box.innerHTML = "";
    L.schiffe.forEach((s, i) => {
      const t = K.TYP[s.typ];
      let extra;
      if (t.ks) {
        const sls = s.schleusen || [];
        extra = sls
          .filter(id => N.SL[id].zwilling[0] === id || !sls.includes(N.SL[id].zwilling[0]))
          .map(
            id =>
              `<button type="button" class="small kzu" id="zu${i}_${id}" title="Zur Schleuse fahren">➜ ${esc(N.SL[id].zwilling.length > 1 ? slName(id).replace(/ \S+$/, "") : slName(id))}</button>`
          )
          .join("");
        /* Bedienknöpfe für jede Kammer (sichtbar, wenn das Kontrollschiff dort ist) */
        for (const id of sls) {
          const kz = kurzName(id);
          extra += `<span class="kgrp" id="grp${i}_${id}" hidden>${kz ? `<b class="kkam">${esc(kz)}:</b>` : ""}<button type="button" class="small kact" id="tu${i}_${id}"></button><button type="button" class="small kact" id="to${i}_${id}"></button><button type="button" class="small kact" id="tw${i}_${id}"></button></span>`;
        }
      } else
        extra = `<button type="button" class="small" id="self${i}" title="Selbst steuern oder selbst fahren lassen">🎮 Selbst steuern</button>`;
      const v = {
        person: s.id,
        label: t.ks
          ? `Kontrollschiff · bis ${t.v * KMH()} km/h · bedient ${[...new Set((s.schleusen || []).map(id => slName(id).replace(/ (links|rechts|\d)$/, "")))].join(", ")}`
          : `${t.name} · Breite ${t.b} · Länge ${t.l} · bis ${t.v * KMH()} km/h`,
        from: t.ks ? "" : s.start,
        to: t.ks ? "" : s.ziel
      };
      const c = playerCard(box, i, v, col(i), extra);
      c.querySelector(".chatbtn").hidden = true;
      if (t.ks) c.querySelector(".route").firstChild.textContent = "Fährt zur Schleuse, die du wählst.";
      $("minus" + i).onclick = () => setPlan(i, -1);
      $("plus" + i).onclick = () => setPlan(i, +1);
      if (t.ks) {
        for (const id of s.schleusen || []) {
          if ($(`zu${i}_${id}`))
            $(`zu${i}_${id}`).onclick = () => {
              if (!NET.canCtl(i)) return;
              setZiel(i, K.schleusenPlatz(N, g, i, id));
            };
          $(`tu${i}_${id}`).onclick = () => act(i, id, "u");
          $(`to${i}_${id}`).onclick = () => act(i, id, "o");
          $(`tw${i}_${id}`).onclick = () => act(i, id, "w");
        }
      } else
        $("self" + i).onclick = () => {
          if (!NET.canCtl(i) || anim || finished) return;
          selbst[i] = !selbst[i];
          if (selbst[i]) plan[i] = Math.min(g.S[i].v, K.allowed(N, g, i).slice(-1)[0]);
          if (NET.mode === "player") sendPlan(i, { s: selbst[i] });
          update();
        };
      const hp = h("p", { class: "meta khalte", id: "halte" + i });
      c.querySelector(".route").after(hp);
    });
  }
  function setPlan(i, d) {
    if (!NET.canCtl(i) || anim || finished) return;
    if (!K.isKS(N, i) && !selbst[i]) {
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
  const effPlan = () => plan.map((v, i) => (K.isKS(N, i) || selbst[i] ? v : null));
  function noteOf(i) {
    const s = g.S[i],
      sh = L.schiffe[i],
      t = K.typOf(N, i);
    if (t.ks) {
      const hier = K.schleusenHier(N, g, i);
      if (hier.length) {
        return hier
          .map(id => {
            const st = g.SS[id];
            return `${slName(id)}: Wasser ${st.fuell ? "läuft (" + st.fuell + " Min.)" : st.stand === "o" ? "oben" : "unten"}, unten ${st.tor.u ? "offen" : "zu"}, oben ${st.tor.o ? "offen" : "zu"}`;
          })
          .join(" · ");
      }
      if (s.ziel != null && s.ziel !== s.c) {
        const id = Object.keys(N.SL).find(k => N.SL[k].u === s.ziel || N.SL[k].o === s.ziel);
        return id ? `Fährt zur ${slTitel(id).replace(/ (links|rechts|\d)$/, "")}.` : "Unterwegs.";
      }
      return "Wähle eine Schleuse.";
    }
    if (s.done) return `✓ angekommen ${fmtT(tm(s.arr))}${s.arr <= sh.wunsch ? " ★" : " (zu spät)"}`;
    const vs = K.vorschau(N, g, i, 14),
      parts = [];
    if (!selbst[i]) parts.push("fährt selbst");
    const v = selbst[i] ? plan[i] : null;
    if (v > 0 && vs.lim.slice(0, v).some((x, k) => x < k + 1)) parts.push(`⚠ so schnell geht es hier nicht`);
    if (v > 0 && vs.tor && vs.tor.d <= v) parts.push("⚠ Tor zu – das Schiff hält davor");
    if (v > 0 && vs.eng != null && vs.eng <= v) parts.push("⚠ vorne kein Platz – Zusammenstoss!");
    if (vs.sperr) {
      const wv = { sperrung: "gesperrt", seicht: "zu seicht für die Ladung", bruecke: `${vs.sperr.br} ist zu` }[vs.sperr.grund];
      parts.push(`⚠ ${wv} ${vs.sperr.d <= 1 ? "direkt vorne" : "in " + (vs.sperr.d - 1) + " Feld" + (vs.sperr.d - 1 === 1 ? "" : "ern")}`);
    }
    if (sh.ab && g.round < sh.ab) parts.push(`fährt ab ${fmtT(tm(sh.ab))}`);
    if (vs.tor)
      parts.push(`Tor zu ${vs.tor.d <= 1 ? "direkt vorne" : "in " + (vs.tor.d - 1) + " Feld" + (vs.tor.d - 1 === 1 ? "" : "ern")}`);
    const st = N.cells[s.c].station;
    if (st && s.v === 0 && s.haltN > 0) parts.push(`steht in ${st} seit ${s.haltN} Min.`);
    if (N.cells[s.c].kammer) parts.push(`in der ${slTitel(N.cells[s.c].kammer)}`);
    return parts.join(" · ");
  }

  /* ---------- Anzeige ---------- */
  function update() {
    if (!L) return;
    clk.setTime(tm(g.round));
    durchsagen();
    drawDyn();
    if (!anim) drawShips(g.S.map(s => s.cells));
    L.schiffe.forEach((sh, i) => {
      const s = g.S[i],
        t = K.typOf(N, i),
        a = K.allowed(N, g, i);
      if (!a.includes(plan[i])) plan[i] = a.filter(x => x <= plan[i]).pop() || 0;
      const busy = !!anim || finished || s.done || !NET.canCtl(i) || !!demo;
      const shown = t.ks || selbst[i] ? plan[i] : null;
      $("kmh" + i).textContent = shown == null ? "auto" : shown * KMH();
      $("minus" + i).disabled = busy || (shown != null && a.indexOf(plan[i]) <= 0);
      $("plus" + i).disabled = busy || (shown != null && a.indexOf(plan[i]) >= a.length - 1);
      $("pips" + i).textContent = shown == null ? "fährt selbst" : plan[i] + " Feld" + (plan[i] === 1 ? "" : "er");
      $("note" + i).textContent = noteOf(i);
      $("due" + i).textContent = t.ks ? "" : `Wunsch ${fmtT(tm(sh.wunsch))}`;
      if (t.ks) {
        const hier = K.schleusenHier(N, g, i);
        for (const sid of sh.schleusen || []) {
          const b = $(`zu${i}_${sid}`);
          if (b) {
            b.disabled = busy;
            b.setAttribute("aria-pressed", s.ziel != null && (s.ziel === N.SL[sid].u || s.ziel === N.SL[sid].o));
          }
          const st = g.SS[sid],
            da = hier.includes(sid),
            tu = $(`tu${i}_${sid}`),
            to = $(`to${i}_${sid}`),
            tw = $(`tw${i}_${sid}`);
          $(`grp${i}_${sid}`).hidden = !da;
          tu.hidden = to.hidden = tw.hidden = !da;
          if (!da) continue;
          const kz = kurzName(sid) ? kurzName(sid) + " " : "";
          tu.textContent = `${kz}▼ unten ${st.tor.u ? "schliessen" : "öffnen"}`;
          to.textContent = `${kz}▲ oben ${st.tor.o ? "schliessen" : "öffnen"}`;
          tu.disabled = busy || st.fuell > 0 || (!st.tor.u && st.stand !== "u");
          to.disabled = busy || st.fuell > 0 || (!st.tor.o && st.stand !== "o");
          const ab = st.fuell > 0 && st.seit === g.round;
          tw.disabled = busy || (st.fuell > 0 && !ab) || st.tor.u || st.tor.o;
          tw.textContent = ab
            ? `${kz}≈ Wasser abwählen`
            : st.fuell > 0
              ? `${kz}≈ Wasser läuft (${st.fuell})`
              : st.stand === "u"
                ? `${kz}≈ Wasser hinein`
                : `${kz}≈ Wasser hinaus`;
        }
      } else {
        const sb = $("self" + i);
        sb.setAttribute("aria-pressed", !!selbst[i]);
        sb.disabled = !!anim || finished || s.done || !NET.canCtl(i) || !!demo;
      }
      const hp = $("halte" + i);
      if (hp) {
        const hl = (sh.halte || []).map(
          (x, k) =>
            (typeof x === "string"
              ? x
              : `${x.at} (${x.min || K.HALT} Min.${x.ab != null ? ", ab " + fmtT(tm(x.ab)) : ""}${x.laden ? ", laden" : ""}${x.loeschen ? ", löschen" : ""})`) +
            (s.halts[k] ? " ✓" : "")
        );
        const zus = [];
        if (sh.ab) zus.push(`Abfahrt ${fmtT(tm(sh.ab))}${sh.verspaetet ? " (verspätet)" : ""}`);
        if (t.tief) zus.push(s.beladen ? "beladen (Tiefgang!)" : "leer");
        if (t.hoch) zus.push("hoch: braucht offene Klappbrücken");
        hp.textContent = t.ks ? "" : [hl.length ? "Halt: " + hl.join(", ") : "", ...zus].filter(Boolean).join(" · ");
      }
      $("card" + i).classList.toggle("done", s.done);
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
    const sp = remoteSp ? remoteSp.slice() : effPlan();
    const res = K.step(N, g, sp);
    /* Bilder für die Bewegung: Feld für Feld, das Heck folgt */
    const cur = g.S.map(s => s.cells.slice()),
      frames = [];
    for (let k = 0; k < 12; k++) {
      let moved = false;
      res.moves.forEach((m, i) => {
        if (m[k] == null) return;
        const l = K.typOf(N, i).l;
        cur[i] = K.isRampe(N, cur[i][0], m[k]) ? [m[k]] : [m[k], ...cur[i].filter(c => c !== m[k])].slice(0, l);
        moved = true;
      });
      if (moved) frames.push(cur.map(c => c.slice()));
    }
    const takt = taktDauer(CK, frames.length, demo ? 90 : 120);
    anim = { k: 0, vor: before, sp, t0: performance.now(), dur: Math.max(1, frames.length) * takt };
    update();
    drawShips(g.S.map(s => s.cells));
    const tick = () => {
      if (anim.k < frames.length) {
        drawShips(frames[anim.k]);
        anim.k++;
        anim.t = setTimeout(tick, takt);
        return;
      }
      anim = null;
      if (res.crash) {
        g = before;
        crashAt = res.crash.cell;
        if (sound.on) honk();
        const b = res.crash.b >= 0 ? L.schiffe[res.crash.b].id : "ein anderes Schiff";
        say(
          `Zusammenstoss! ${L.schiffe[res.crash.a].id} hat neben ${b} keinen Platz (Breite!). Die Runde gilt nicht – langsamer fahren oder warten.`,
          "bad"
        );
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
      update();
      NET.afterAnim();
      if (after) after();
    };
    tick();
  }
  function report(ev) {
    const zi = ev.filter(e => e.type === "ziel"),
      ha = ev.filter(e => e.type === "halt"),
      wa = ev.filter(e => e.type === "wasser"),
      to = ev.filter(e => e.type === "tor");
    if (K.fertig(N, g)) {
      finished = true;
      const st = K.stars(N, g);
      SPUR.ende({ sterne: st.n, max: st.max, hilfe: !!demo, extra: { selbst: selbst.filter(Boolean).length } });
      if (demo) {
        const dtxt = `So geht es: alle Schiffe um ${fmtT(tm(g.round))} angekommen. Jetzt du! («Neu starten»)`;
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
        const A = L.loesung ? ablaufKanal(K, N, L.loesung) : null;
        schnellHtml = erklaereAblauf({
          A,
          fz: L.schiffe.map((x, i) => ({
            name: x.id,
            du: g.S[i].arr != null ? tm(g.S[i].arr) : null,
            wunsch: x.wunsch != null ? tm(x.wunsch) : null,
            allein: null
          })),
          fmt: fmtT,
          wort: "Schiff"
        });
      } catch (e) {
        /* Auswertung ist Zugabe: Spiel läuft weiter */
      }
      const txt = `Geschafft um ${fmtT(tm(g.round))}! ${"★".repeat(st.n)}${"☆".repeat(st.max - st.n)} – ${st.n} von ${st.max} Sternen (je Schiff bis zur Wunschzeit${(L.reisende || []).length ? ", dazu einer, wenn alle Reisenden angekommen sind" : ""}).${L.schluss ? " " + L.schluss : ""}`;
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
    const neu = [];
    for (const e of ev) {
      const n_ = e.i != null && L.schiffe[e.i] ? L.schiffe[e.i].id : "";
      if (e.type === "ansage") neu.push(`📢 Durchsage: ${e.st.grund || e.st.art} ab ${fmtT(tm(e.st.von))}.`);
      if (e.type === "ein") neu.push(`🧍 ${L.reisende[e.p].name} steigt in ${e.at} in die ${n_}.`);
      if (e.type === "aus") neu.push(`🧍 ${L.reisende[e.p].name} ist in ${e.at} angekommen.`);
      if (e.type === "laden") neu.push(`📦 ${n_} ist in ${e.at} beladen.`);
      if (e.type === "loeschen") neu.push(`📦 ${n_} hat in ${e.at} gelöscht.`);
      if (e.type === "bruecke") neu.push(`${n_} wartet vor der ${e.br} – sie ist zu. Tippe auf die Brücke.`);
      if (e.type === "seicht") neu.push(`${n_} ist beladen und kommt beim Niedrigwasser nicht durch.`);
      if (e.type === "sperrung") neu.push(`${n_} hält: ${e.grund || "gesperrt"}.`);
    }
    if (zi.length) {
      if (sound.on) ding();
      say([...zi.map(e => `${L.schiffe[e.i].id} ist angekommen (${fmtT(tm(e.round))}).`), ...neu].join(" "), "good");
      return;
    }
    if (wa.length) {
      say(wa.map(e => `${slTitel(e.id)}: Das Wasser steht jetzt ${e.stand === "o" ? "oben" : "unten"}.`).join(" "), "good");
      return;
    }
    if (to.length) {
      say(to.map(e => `${L.schiffe[e.i].id} hält vor dem geschlossenen Tor (${slName(e.id)}).`).join(" "), "warn");
      return;
    }
    if (ha.length) {
      say([...ha.map(e => `${L.schiffe[e.i].id}: Halt in ${e.at} erledigt.`), ...neu].join(" "), "good");
      return;
    }
    say(neu.join(" "), neu.some(x => /wartet|kommt|hält/.test(x)) ? "warn" : "good");
  }
  function undo() {
    if (anim || !hist.length || NET.mode === "player" || RP.running) return;
    g = hist.pop();
    histFr.pop();
    endMsg = null;
    finished = false;
    lastEv = [];
    crashAt = null;
    say("Eine Runde zurück.");
    update();
  }

  /* Wiederholung am Schluss (wie Strasse): Runde für Runde im Zeitraffer, mit Spur */
  RP = formReplay({
    svg: () => svg,
    vorLayer: () => gShip,
    hist: () => hist,
    bilder: () => histFr,
    getG: () => g,
    setG: f => (g = f),
    zeichne: b => drawShips(b),
    kopf: b => (b || g.S.map(s => s.cells)).map(c => (c && c.length ? [N.cells[c[0]].x, N.cells[c[0]].y] : null)),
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
  $("zoomIn").onclick = () => zoomKeep($("zoomIn"), $("mapwrap"), () => ((zoom = Math.min(3.5, zoom * 1.25)), fit()));
  $("zoomOut").onclick = () => zoomKeep($("zoomOut"), $("mapwrap"), () => ((zoom = Math.max(1, zoom / 1.25)), fit()));
  $("snd").onclick = () => {
    sound.on = !sound.on;
    $("snd").firstChild.textContent = sound.on ? "🔊" : "🔇";
  };
  addEventListener("resize", () => L && fit());
  $("people").open = true;
  const reg = h("details", { class: "box kregeln" });
  reg.innerHTML = `<summary class="hand">So fahren die Schiffe</summary>
    <ul>
      <li><b>Tempo</b> = Felder pro Runde (1 Runde = 1 Minute). Bremsen geht immer bis 0, schneller werden nur um 4 pro Runde. Paddelboot 2, Segelboot 6, Frachtschiff, Sandschiff, Passagierschiff, Autofähre 8, Yacht und Seeschiffe 10, Kontrollschiff 12.</li>
      <li><b>Breite</b> (Zahl im Kreis): Im gleichen Feld dürfen alle Schiffe zusammen nicht breiter sein als das Wasser. Kanal 3, Ausweichstelle ⇆ 4, Vorhafen 5, Fluss 4, Seekanal 4, See 8, Meer und Hafen 12. Schiffe (Zahl auf dem Schiff): klein 1, Frachtschiff und Passagierschiff 2, Autofähre und Seeschiffe 3.</li>
      <li><b>Länge:</b> Ein Schiff liegt über so viele Felder, wie es lang ist (Paddelboot 1, Frachtschiff 3, Seeschiff 4). In die Kammer fährt es nur, wenn es ganz hineinpasst.</li>
      <li><b>Höchsttempo:</b> Hafen 2, in die Kammer 2, vor der Kammer 4, Vorhafen 6, Kanal 8, Fluss 10 (gegen die Strömung 8), See 10, Meer 12. Schneller geht nicht – das Schiff fährt dann nur so weit, wie es darf.</li>
      <li><b>Schleuse:</b> Ein Tor geht nur auf, wenn das Wasser auf seiner Seite steht, und nur zu, wenn kein Schiff im Tor steht. Wasser wechseln nur mit beiden Toren zu, das dauert 2 Minuten (in der gleichen Runde wieder abwählbar). Bedienen kann nur ein Kontrollschiff direkt vor oder hinter der Kammer. Kontrollschiffe fahren über die Bootsrampe (gestrichelt).</li>
      <li><b>Doppelschleuse:</b> Zwei Kammern nebeneinander, beide von beiden Seiten. Ein Schiff fährt in die Kammer, deren Tor auf seiner Seite offen ist und die Platz hat.</li>
      <li><b>Spur:</b> Die gestrichelte Linie zeigt, wie weit jedes Schiff in dieser Runde fährt.</li>
      <li><b>Selbst fahren:</b> Schiffe ohne 🎮 fahren so schnell sie dürfen, warten vor geschlossenen Toren und fahren nicht in eine enge Strecke, in der ihnen ein Schiff entgegenkommt, das nicht vorbeipasst. Mit 🎮 steuerst du selbst – vor einem geschlossenen Tor hält dein Schiff an, aber bei zu wenig Platz gibt es einen Zusammenstoss (die Runde gilt nicht).</li>
      <li>Sterne: je Schiff bis zur Wunschzeit (mit allen Halten). ⏩ fährt Runden, bis etwas passiert.</li>
    </ul>`;
  $("people").after(reg);
  /* ---------- Eigene Netze («Meine») und Bauen ---------- */
  let fbApi = null;
  function bauen(opt = {}) {
    const slot = $("bauslot");
    if (slot.innerHTML) {
      slot.innerHTML = "";
      if (!opt.neu) return;
    }
    const own = !opt.neu && lvl >= LEVELS.length ? lvl - LEVELS.length : -1;
    /* Neue Formen; ältere eigene freie Netze öffnen weiterhin im alten Baukasten */
    if (opt.neu || !eigen || KFB.istForm(eigen)) {
      const vorlage = opt.neu
        ? KFB.leer(OPTS.form || "kachel")
        : eigen || (lvl >= 0 && lvl < FORM_LEVELS.length ? KFB.ausLevel(FORM_LEVELS[lvl]) : null);
      fbApi = openKanalFormBau({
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
      bauHuelle({ slot, api: fbApi, welt: "kanal", form: OPTS.form, orte: KFB.orte, fz: ["Schiff", "Schiffe"] });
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
      if (!level) return { fehler: "Das Netz ist noch nicht fertig." };
      const N2 = K.build(level),
        L0 = 480;
      const r = K.loese(N2);
      if (!r) return { fehler: "Nicht alle Schiffe kommen an. Fehlt eine Verbindung, ein Hafen oder ein Kontrollschiff bei der Schleuse?" };
      const m = level.schiffe.filter(s => !K.TYP[s.typ].ks).length === 1 ? 2 : 3;
      return {
        wunsch: r.arr.map((a, k) => (K.TYP[level.schiffe[k].typ].ks || a == null ? null : a + m)),
        text: level.schiffe
          .map((s, k) => (K.TYP[s.typ].ks || r.arr[k] == null ? null : `${s.id} ${fmtT(L0 + r.arr[k] + m)}`))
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
          teilen: formTeilen(KFB.RASTER, () => fbApi),
          group: "bauenk",
          path: "/bauen-kanal",
          kind: "kanal",
          kindName: "Wasser",
          label: "Wasser-Welt",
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
  if (document.getElementById("kdurch-css")) return;
  const st = document.createElement("style");
  st.id = "kdurch-css";
  st.textContent = `.kdurch ul{margin:4px 0;padding-left:18px;line-height:1.45} .kdurch li.aktiv{color:#cf2059} .kdurch li.vorbei{color:#999} .kdurch p{margin:6px 0 0}`;
  document.head.appendChild(st);
}
function addStyle() {
  addStyleDurch();
  if (document.getElementById("kanalstyle")) return;
  const s = document.createElement("style");
  s.id = "kanalstyle";
  s.textContent = `
  .kanalwelt .khit{cursor:pointer}
  .kanalwelt #map{margin:0 auto}
  .kanalwelt #map .kship path{stroke-dasharray:none}
  .kanalwelt #map .kship text{stroke:none}
  .kanalwelt #map .kship.selhit{filter:drop-shadow(0 0 1.2px #ffd23a) drop-shadow(0 0 1px #000)}
  .kanalwelt .kgrp{display:inline-flex;flex-wrap:wrap;gap:4px;align-items:center;margin:2px 4px 2px 0}
  .kanalwelt .kkam{font-size:13px}
  @media (orientation:landscape) and (min-width:760px){ .kanalwelt .story{display:none} .kanalwelt .msg{min-height:40px;padding:5px 12px;font-size:18px} }
  .kanalwelt .khit:hover{fill:rgba(255,210,58,.3)}
  .kanalwelt .kship{cursor:pointer}
  .kanalwelt .sans{font-family:"Atkinson Hyperlegible",system-ui,sans-serif}
  .kanalwelt .khalte{margin:2px 0 0;font-size:14px}
  .kanalwelt .kregeln ul{margin:6px 0 4px;padding-left:20px;line-height:1.45}
  .kanalwelt [aria-pressed=true].small{background:#ffd23a}
  .kanalwelt .kact{background:#e8f4ff}
  .kanalwelt .pips{font-size:12px;color:#555}
  #kdruck{display:none}
  @media print{
    @page{size:A4 landscape;margin:10mm}
    body.kprint > *:not(#kdruck){display:none !important}
    body.kprint #kdruck{display:block;font-family:"Atkinson Hyperlegible",sans-serif;font-size:10.5pt}
    #kdruck h1{font-size:20pt;margin:0 0 4px}
    #kdruck svg{max-height:118mm;border:1px solid #ccc}
    #kdruck table{border-collapse:collapse;margin-top:3mm;width:100%}
    #kdruck td,#kdruck th{border-bottom:1px solid #ccc;padding:2px 6px;text-align:left}
  }`;
  document.head.appendChild(s);
}
