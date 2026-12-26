/* Bahnwelt · Spielart: Züge fahren, das Stellwerk stellt Weichen und Signale.
   Einzelspiel: eine Person macht beides. Mehrspiel: Lokführer:innen steuern je einen Zug,
   die Rolle «Stellwerk» (in net.js die Zentrale) tippt auf Signale und Weichen. */
import { SPUR } from "../spur.js";
import * as B from "../engine/bahn.js";
import { erklaereAblauf, anhaengen, ablaufBahn } from "../schnellster.js";
import { formWahl, FORM_NAME } from "../levels/auswahl.js";
import { gemeinsamBauen, formText, formDaten, formTeilen } from "../gemeinsambau.js";
import { LEVELS, levelOf } from "../levels/bahn.js";
import { $, h, esc, shell, say as uiSay, playerCard, brum, honk, ding, fanfare, uiAudio, sound, MELDE, zoomKeep } from "../ui.js";
import { el, txt } from "../draw/pen.js";
import * as GL from "../draw/gleis.js";
import { landschaft, abstandZuLinien } from "../draw/umgebung.js";
import { createNet } from "../net.js";
import * as CHAT from "../chat.js";
import { makeMotorCockpit, taktDauer } from "./motor-cockpit.js";
import { openBau } from "./netzbau.js";
import { mitte as kachelMitte, KACHEL, formLevel } from "../engine/bahnform.js";
import * as NB from "../engine/netzbau.js";
import * as FB from "../engine/bahnformbau.js";
import { openFormBau } from "./bahn-formbau.js";
import { formNav, schlussKnoepfe, formReplay } from "./form-ordner.js";
import { bauHuelle } from "./form-bauhuelle.js";
import { FORM_LEVELS } from "../levels/bahn-formen.js";

const KIND = "bahn";
const TCOL = {
  "IC 1": "#d8343a",
  "IC 6": "#e0662e",
  "R 1": "#2f6fd1",
  "R 2": "#2f6fd1",
  "R 3": "#1f9bb0",
  "R 4": "#2e9d5b",
  "R 5": "#7b62c9",
  "G 1": "#8a5a2b",
  "G 3": "#8a5a2b"
};
const XCOL = ["#d8343a", "#2f6fd1", "#8a5a2b", "#2e9d5b", "#e08a2e", "#7b62c9"];
const { KURVE, TUNNEL, SCHOTTER: GLEIS } = GL;
const ROT = "#d8343a",
  GRUEN = "#2e9d5b";
const WHY = {
  signal: "fuhr auf ein rotes Signal zu",
  tempo: "war zu schnell für die Strecke",
  weiche: "stand vor einer falsch gestellten Weiche",
  prellbock: "kam ans Gleisende (Prellbock)",
  sperrung: "fuhr in eine Sperrung"
};
/* Störungen auf der Karte: Zeichen je nach Grund */
const STOER_ICON = [
  [/baum/i, "🌳"],
  [/stein|fels/i, "🪨"],
  [/kuh|tier|schaf|reh/i, "🐄"],
  [/traktor|auto|lastwagen/i, "🚜"],
  [/schnee|eis|frier/i, "❄"],
  [/bau/i, "🚧"]
];
const stoerIcon = st => (STOER_ICON.find(([re]) => re.test(st.grund || "")) || [null, st.art === "weiche" ? "🔧" : "🚧"])[1];
/* Halt als Text: «Bergli», «Bergli ab 7:45», «Kieswerk (3 Min.)» */
const haltText = (h, fmt) =>
  typeof h === "string" ? h : h.at + (h.ab != null ? " ab " + fmt(h.ab) : h.min && h.min !== B.HALT ? ` (${h.min} Min.)` : "");
const STORE = "av5-bahn-sterne";

export function start(root, OPTS = {}) {
  /* nur die 5 Levels der gewählten Form zeigen (Startseite: Normal, Kachel, Wabe) */
  const AW = formWahl(LEVELS, "bahn", OPTS.form);
  const clk = shell(root, "Schiene" + (FORM_NAME[OPTS.form] ? " · " + FORM_NAME[OPTS.form] : ""));
  document.body.classList.add("bahnwelt");
  addStyle();
  const svg = el("svg", { id: "map", role: "img", "aria-label": "Plan der Bahnstrecke" }, $("mapwrap"));
  let lvl = 0,
    L,
    N,
    g,
    plan = [],
    turnPlan = [],
    hist = [],
    histFr = [] /* Bildfolge jeder Runde, für die Wiederholung */,
    endMsg = null,
    RP = null,
    finished = false,
    anim = null,
    zoom = matchMedia("(max-width: 700px)").matches ? 2.2 : 1,
    crashAt = null,
    lastEv = [],
    CK = null; /* 3D-Welt */
  let best = {};
  try {
    best = JSON.parse(localStorage.getItem(STORE) || "{}") || {};
    /* Seit Dezember 2026 gibt es nur noch die Levels in den Formen (Strecke, Kachel, Waben): alte Sterne weg */
    if (best.formen !== 2) {
      const neu = { formen: 2 };
      if (best.formen === 1) for (const [k, v] of Object.entries(best)) if (/^\d+$/.test(k) && +k < LEVELS.length) neu[k] = v;
      best = neu;
    }
  } catch (e) {
    best = {};
  }
  const col = i => TCOL[L.trains[i].id] || XCOL[i % XCOL.length];
  const say = (t, k, b) => {
    NET.setMsg(t, k);
    uiSay(t, k, b);
  };
  const tm = r => L.start + r;
  const fmtT = m => Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
  /* Meldung zu einer Störung, wie eine Durchsage */
  const wo = st => {
    if (st.art === "weiche") return "Weiche";
    const z = st.zellen && st.zellen.map(c => N.cells[c]).find(c => c.station);
    return z ? "Gleis in " + z.station : "Strecke";
  };
  const meldungText = st =>
    `${stoerIcon(st)} ${st.grund || (st.art === "weiche" ? "Weichenstörung" : "Sperrung")}: ` +
    (st.art === "weiche" ? `Weiche klemmt (${st.stellung ? "abzweigend" : "gerade"})` : `${wo(st)} gesperrt`) +
    ` ${st.aktiv ? "jetzt" : "ab " + fmtT(tm(st.von))}${st.bis != null && st.bis < 9999 ? " bis " + fmtT(tm(st.bis)) : ""}.`;
  MELDE.text = () => JSON.stringify({ level: L && L.name, round: g && g.round, W: g && g.W, plan });

  /* ---------- Mehrspiel ---------- */
  const G = {
    kind: KIND,
    vehicles: () => (L ? L.trains.map(t => ({ person: t.id, label: `${B.TYP[t.typ].name} nach ${t.ziel}` })) : []),
    color: i => col(i),
    sig: () => String(lvl),
    snapshot: () => ({ name: L.name, lvl, eigen, start: L.start, round: g.round, g, plan, turnPlan, finished }),
    apply(m, o = {}) {
      if (!m) return;
      if (m.lvl !== lvl || !L || JSON.stringify(m.eigen || null) !== JSON.stringify(eigen)) load(m.lvl, true, m.eigen || null);
      const keep = plan.slice(),
        keepT = turnPlan.slice(),
        same = g && m.g && m.g.round === g.round;
      g = m.g;
      plan = (m.plan || []).slice();
      turnPlan = (m.turnPlan || []).slice();
      finished = !!m.finished;
      if (same && o.keepMine)
        plan.forEach((_, i) => {
          if (o.keepMine(i)) {
            plan[i] = keep[i];
            turnPlan[i] = keepT[i];
          }
        });
      update();
    },
    setPlanRemote(i, v, ln) {
      turnPlan[i] = !!ln && B.canTurn(N, g, i);
      const a = turnPlan[i] ? [0] : B.allowed(N, g, i);
      plan[i] = a.includes(v) ? v : a[0];
      update();
    },
    planOf: i => ({ v: plan[i], ln: turnPlan[i] ? 1 : 0 }),
    planNow: () => ({ sp: plan.slice(), lp: turnPlan.map(x => (x ? 1 : 0)) }),
    runMove(sp, lp, remote) {
      if (remote) {
        plan = sp.slice();
        turnPlan = (lp || []).map(Boolean);
      }
      runMove();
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
    /* ein Stellwerk – oder mehrere, wenn das Level Bereiche hat (je Bereich eine Person) */
    hasZentrale: () => !mehrStw(),
    zentraleLabel: '🚦 Stellwerk <span class="meta">(stellt Weichen und Signale)</span>',
    zentraleHint: "Du bist das Stellwerk: Tippe auf Signale und Weichen. Danach «Bereit?».",
    rollen: () =>
      mehrStw()
        ? L.bereiche.map(b => ({
            key: "sw-" + b[0],
            label: `<span class="chip" style="background:${b[1]}"></span> 🚦 Stellwerk ${esc(b[0])} <span class="meta">(Weichen und Signale im Bereich ${esc(b[0])})</span>`
          }))
        : [],
    rollenHint: m =>
      `Du bist ${m.map(r => r.key.replace(/^sw-/, "Stellwerk ")).join(" und ")}: Tippe auf Signale und Weichen mit deiner Farbe. Sprecht euch mit den anderen Stellwerken ab. Danach «Bereit?».`,
    take(what, key, rollen, zentrale) {
      if (mehrStw() && !zentrale && !(rollen || []).includes("sw-" + bereichVon(what, key))) return;
      stell(what, key, true);
    }
  };
  const NET = createNet(G);
  /* 3D-Welt (src/welt3d.js) */
  CK = makeMotorCockpit({
    art: "bahn",
    E: B,
    NET,
    col,
    fz: () => L.trains,
    plan: i => (turnPlan[i] ? 0 : plan[i]),
    tue: ([a, key]) => {
      if (a === "S") stell("sig", key);
      if (a === "W") stell("kn", key);
      if (a === "U") $("turn" + key).click();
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
  const MEINE = "av5-bahn-meine";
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
  /* Eigene Bahn → Level: neue Formen (Strecke/Kachel/Waben) oder ältere freie Netze */
  const istForm = d => d && d.kind === "bahnform";
  function eigenLevel(d) {
    if (istForm(d)) {
      const L0 = formLevel(FB.alsLevel(d));
      if (L0.errors.length) return null;
      L0.trains.forEach(t => (t.wunsch = t.wunsch || 60));
      return { ...L0, kap: "Meine", netzName: d.name || "Eigene Bahn", loesung: null };
    }
    const { level } = NB.toLevel(d);
    if (!level) return null;
    level.trains.forEach(t => (t.wunsch = t.wunsch || 60));
    return { ...level, netzName: level.name, loesung: null };
  }
  /* Bereiche der Stellwerke: Weichen aus der Liste, Signale gehören zum nächsten Knoten */
  const mehrStw = () => !!(L && L.bereiche && L.bereiche.length > 1);
  let BER = { kn: {}, sig: {} };
  function bereicheRechnen() {
    BER = { kn: {}, sig: {} };
    if (!mehrStw()) return;
    const kn = [];
    L.bereiche.forEach(([name, , ids]) => ids.forEach(id => N.KD[id] && ((BER.kn[id] = name), kn.push(id))));
    const naechster = (x, y) => {
      let best = null,
        bd = 1e9;
      kn.forEach(id => {
        const p = N.KD[id].pos,
          d = Math.hypot(p[0] - x, p[1] - y);
        if (d < bd) {
          bd = d;
          best = id;
        }
      });
      return best;
    };
    Object.keys(N.KD).forEach(id => {
      if (!BER.kn[id]) BER.kn[id] = BER.kn[naechster(...N.KD[id].pos)];
    });
    N.SG.forEach(sg => (BER.sig[sg.key] = BER.kn[naechster(...sg.p)]));
  }
  const bereichVon = (what, key) => (what === "sig" ? BER.sig[key] : BER.kn[key]);
  const farbeVon = name => (L.bereiche.find(b => b[0] === name) || [])[1];

  /* ---------- Level ---------- */
  function nav() {
    formNav({
      welt: "bahn",
      titel: "Schiene",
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
    if (demo) {
      clearTimeout(demo.t);
      demo = null;
    }
    if (anim) {
      clearTimeout(anim.t);
      anim = null;
    }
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
    N = B.build(L);
    if (N.errors.length) console.warn("Bahnwelt", N.errors);
    bereicheRechnen();
    g = B.newGame(N);
    plan = L.trains.map(() => 0);
    turnPlan = L.trains.map(() => false);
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
    if (typeof regelnText === "function") regelnText();
    fit();
    if (!quiet)
      say(lvl === 0 ? L.story : "Tippe auf ein Signal (rot → grün) und auf eine Weiche, um sie umzustellen. Dann Tempo wählen und «Los!».");
    showDemoBtn();
    update();
  }

  /* ---------- Karte ---------- */
  let gStat, gDyn, gTrain, gHit;
  function fit() {
    const [w, hh] = L.size;
    svg.setAttribute("viewBox", `${(L.origin || [0, 0]).join(" ")} ${w} ${hh}`);
    const box = $("mapwrap").clientWidth || 900;
    svg.setAttribute("width", Math.round(box * zoom) - 6);
    svg.setAttribute("height", Math.round(((box * zoom - 6) * hh) / w));
  }
  const P = GL.P;
  let F = null; /* gezeichnete Form: gerundete Gleise und Weichenbögen */
  /* Bogen vom Knoten kid zur Nachbarzelle c (Gleis oder Knoten) */
  const arm = (kid, c) => {
    const z = N.cells[c];
    return F.arm[kid] && F.arm[kid][z.knoten || z.track];
  };
  function buildMap() {
    svg.innerHTML = "";
    F = GL.form(L);
    el("rect", { x: (L.origin || [0, 0])[0], y: (L.origin || [0, 0])[1], width: L.size[0], height: L.size[1], fill: "#fff" }, svg);
    gStat = el("g", {}, svg);
    const D = L.deco || {};
    GL.raster(gStat, L, kachelMitte, KACHEL);
    if (D.fluss) el("path", { d: D.fluss, fill: "none", stroke: "#cfe6f6", "stroke-width": 16, "stroke-linecap": "round" }, gStat);
    for (const [cx, cy, rx, ry] of D.huegel || []) {
      el("ellipse", { cx, cy, rx, ry, fill: "#eadfca" }, gStat);
      el("ellipse", { cx, cy, rx: rx * 0.62, ry: ry * 0.55, fill: "#e0d2b6" }, gStat);
    }
    let seed = 7;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280) * 2 - 1;
    for (const [cx, cy, s] of D.wald || [])
      for (let k = 0; k < 7; k++)
        el("circle", { cx: cx + rnd() * 14 * s, cy: cy + rnd() * 9 * s, r: (6.5 + rnd() * 1.5) * s, fill: "#dcefd2" }, gStat);
    for (const [x, y, w, hh] of D.haeuser || [])
      el("rect", { x, y, width: w, height: hh, rx: 0.8, fill: "#e6e6e6", stroke: "#bdbdbd", "stroke-width": 0.3 }, gStat);
    /* Umgebung wie bei der Strasse: Bäume, Felder, Gras, Häuser bei den Bahnhöfen (nie auf Gleisen oder Namen) */
    if (L.form) {
      const ab = abstandZuLinien(Object.values(L.tracks).map(t => t.pts));
      landschaft(svg, gStat, {
        L,
        K: KACHEL,
        frei: (x, y, r) => ab(x, y) > r + KACHEL * 0.3,
        orte: Object.values(L.tracks)
          .filter(t => t.bahnhof)
          .map(t => [t.station, ...t.pts[Math.floor(t.pts.length / 2)]]),
        namen: D.namen
      });
    }
    for (const [x, y, w, hh, name] of D.gebaeude || []) {
      el("rect", { x, y, width: w, height: hh, rx: 1.5, fill: "#efe6da", stroke: "#b9a68c", "stroke-width": 0.4 }, gStat);
      if (name) txt(gStat, x + w / 2, y - 2, name, { size: 5 });
    }
    /* Brücken: entlang des (gerundeten) Gleises, das der Brücke am nächsten liegt */
    for (const b of D.bruecken || []) {
      if (b.length !== 4) continue;
      const m = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2],
        len = Math.hypot(b[2] - b[0], b[3] - b[1]);
      let best = null;
      for (const [tid, pts] of Object.entries(F.sp)) {
        const L0 = B.plen(pts);
        for (let s0 = 0; s0 <= L0; s0 += 1) {
          const q = B.at(pts, s0),
            d = Math.hypot(q.p[0] - m[0], q.p[1] - m[1]);
          if (!best || d < best.d) best = { d, tid, s: s0, L0 };
        }
      }
      if (!best || best.d > 15) continue;
      const pts = B.subpath(F.sp[best.tid], Math.max(0, best.s - len / 2 - 3), Math.min(best.L0, best.s + len / 2 + 3));
      el("path", { d: P(pts), fill: "none", stroke: "#e7dac2", "stroke-width": 16, "stroke-linejoin": "round" }, gStat);
      for (const o of [-7.6, 7.6]) {
        const L1 = B.plen(pts),
          n = Math.max(2, Math.ceil(L1 / 1.2)),
          rp = [];
        for (let k = 0; k <= n; k++) {
          const q = B.at(pts, Math.min((L1 * k) / n, L1 - 0.001));
          rp.push([q.p[0] - q.d[1] * o, q.p[1] + q.d[0] * o]);
        }
        el("path", { d: P(rp), fill: "none", stroke: "#6b5d45", "stroke-width": 1.1, "stroke-linecap": "round" }, gStat);
      }
    }
    if (D.perrons)
      for (const [x1, x2, y] of D.perrons)
        el(
          "rect",
          { x: x1, y: y - 2.25, width: x2 - x1, height: 4.5, rx: 1, fill: "#efe3b8", stroke: "#c9b67a", "stroke-width": 0.3 },
          gStat
        );
    else autoPerrons();
    /* Bahnübergang: Strasse quer über das Gleis, mit Andreaskreuzen */
    for (const u of D.uebergaenge || []) {
      const a = u.arme[0],
        dir = { N: [0, 1], S: [0, 1], O: [1, 0], W: [1, 0], NO: [0.5, -0.866], SW: [0.5, -0.866], NW: [-0.5, -0.866], SO: [-0.5, -0.866] }[
          String(a).replace(/[+-]$/, "")
        ] || [1, 0],
        q = [-dir[1], dir[0]],
        [x, y] = u.p,
        r = KACHEL / 2;
      el(
        "path",
        {
          d: P([
            [x - q[0] * r, y - q[1] * r],
            [x + q[0] * r, y + q[1] * r]
          ]),
          stroke: "#cfcfcf",
          "stroke-width": 11
        },
        gStat
      );
      el(
        "path",
        {
          d: P([
            [x - q[0] * r, y - q[1] * r],
            [x + q[0] * r, y + q[1] * r]
          ]),
          stroke: "#eeeeee",
          "stroke-width": 9.6
        },
        gStat
      );
      for (const sd of [-1, 1]) {
        const cx = x + dir[0] * 9 * sd + q[0] * 7 * sd,
          cy = y + dir[1] * 9 * sd + q[1] * 7 * sd;
        el(
          "path",
          {
            d: `M${cx - 1.8},${cy - 1.8} L${cx + 1.8},${cy + 1.8} M${cx - 1.8},${cy + 1.8} L${cx + 1.8},${cy - 1.8}`,
            stroke: ROT,
            "stroke-width": 0.9,
            "stroke-linecap": "round"
          },
          gStat
        );
      }
      if (typeof u.strasse === "string")
        txt(gStat, x + q[0] * (r - 6) + dir[0] * 9, y + q[1] * (r - 6) + dir[1] * 9 + 1.5, u.strasse, {
          size: 4,
          cls: "sans",
          fill: "#666"
        });
    }
    GL.netz(gStat, L, F, {
      gleisNr: (p, d, nr) => txt(gStat, p[0] - d[0] * 6.5, p[1] - d[1] * 6.5 + 1.8, nr, { size: 5, fill: "#555", cls: "sans", bold: true })
    });
    for (const [x, y] of D.bloecke || []) el("line", { x1: x, y1: y - 6.5, x2: x, y2: y + 6.5, stroke: ROT, "stroke-width": 1 }, gStat);
    for (const [name, x, y, size, anchor] of D.namen || []) txt(gStat, x, y, name, { size, anchor: anchor || "middle" });
    gDyn = el("g", {}, svg);
    gTrain = el("g", {}, svg);
    gHit = el("g", {}, svg);
    /* Tippflächen: Signale und Weichen */
    N.SG.forEach(s => {
      const c = sigPos(s),
        a = el("circle", { cx: c[0], cy: c[1], r: 8, class: "bhit", "data-sig": s.key, fill: "transparent" }, gHit);
      a.addEventListener("click", () => stell("sig", s.key));
    });
    Object.values(N.KD).forEach(d => {
      if (d.pairs) return;
      const a = el("circle", { cx: d.pos[0], cy: d.pos[1], r: 11, class: "bhit", "data-kn": d.id, fill: "transparent" }, gHit);
      a.addEventListener("click", () => stell("kn", d.id));
    });
  }
  /* Signal etwas vor dem Gleisende (vom Knoten weg), damit es die Weiche nicht verdeckt */
  const sigFuss = s => (L.form ? [s.p[0] - s.dir[0] * 7, s.p[1] - s.dir[1] * 7] : s.p);
  const sigPos = s => {
    const nx = -s.dir[1] * s.side,
      ny = s.dir[0] * s.side,
      p = sigFuss(s);
    return [p[0] + nx * 10, p[1] + ny * 10];
  };
  function drawDyn() {
    gDyn.innerHTML = "";
    /* Knoten mit Weichenstellung */
    for (const d of Object.values(N.KD)) {
      const [x, y] = d.pos,
        occ = B.occupied(g, d.cell);
      if (d.pairs) {
        el("circle", { cx: x, cy: y, r: 7.5, fill: "#fff", stroke: "#3fa36a", "stroke-width": 1.6 }, gDyn);
        txt(gDyn, x, y + 2.2, "X", { size: 6, fill: "#3fa36a", cls: "sans", bold: true });
        continue;
      }
      const ber = mehrStw() ? L.bereiche.find(b => b[0] === BER.kn[d.id]) : (L.bereiche || []).find(b => b[2].includes(d.id));
      /* nur ein dünner Ring: Die Schienen der Weiche bleiben sichtbar */
      el(
        "circle",
        {
          cx: x,
          cy: y,
          r: 10.5,
          fill: "none",
          stroke: ber ? ber[1] : "#333",
          "stroke-width": ber ? 1.4 : 0.5,
          "stroke-dasharray": ber ? null : "1.6 1.2"
        },
        gDyn
      );
      /* Weichenstellung auf den Bögen: befahrener Weg kräftig grün, der andere Zweig grau gestrichelt mit rotem Balken */
      const stueck = c => {
        const a = arm(d.id, c);
        return a ? B.subpath(a, 0, Math.min(16, B.plen(a))) : [[x, y]];
      };
      const sa = stueck(d.stem),
        sb = stueck(d.branches[g.W[d.id]]);
      /* Stellung: befahrener Weg als Strich zwischen den Schienen, der andere Ast dünn gestrichelt */
      d.branches.forEach((c, k) => {
        if (k === g.W[d.id]) return;
        const st = stueck(c);
        el("path", { d: P(st), fill: "none", stroke: "#8a8a8a", "stroke-width": 0.8, "stroke-dasharray": "1.4 1.1" }, gDyn);
        /* gesperrter Ast: roter Querbalken am Ende */
        if (st.length > 1) {
          const q = st[st.length - 1],
            p0 = st[st.length - 2],
            l = Math.hypot(q[0] - p0[0], q[1] - p0[1]) || 1,
            n = [-(q[1] - p0[1]) / l, (q[0] - p0[0]) / l];
          el(
            "path",
            {
              d: P([
                [q[0] + n[0] * 2.6, q[1] + n[1] * 2.6],
                [q[0] - n[0] * 2.6, q[1] - n[1] * 2.6]
              ]),
              stroke: "#c0392b",
              "stroke-width": 1.3,
              "stroke-linecap": "round"
            },
            gDyn
          );
        }
      });
      el(
        "path",
        {
          d: P(sa.slice().reverse().concat(sb.slice(1))),
          fill: "none",
          stroke: occ ? "#999" : "#1f8a4c",
          "stroke-width": 2.8,
          "stroke-opacity": 0.9,
          "stroke-linecap": "round",
          "stroke-linejoin": "round"
        },
        gDyn
      );
      const e = sb[sb.length - 1],
        b = [(e[0] - x) / 16, (e[1] - y) / 16];
      const lab = (d.names || [])[g.W[d.id]] || "";
      el(
        "circle",
        { cx: x + b[0] * 7 + 0.2, cy: y + b[1] * 7 - 4.6, r: 2.8, fill: "#fff3b8", stroke: "#b59a2a", "stroke-width": 0.4 },
        gDyn
      );
      txt(gDyn, x + b[0] * 7 + 0.2, y + b[1] * 7 - 3.4, lab, { size: 3.2, cls: "sans", bold: true, fill: "#5a4a08" });
    }
    /* Signale */
    for (const s of N.SG) {
      const [cx, cy] = sigPos(s),
        on = g.G[s.key],
        nx = -s.dir[1] * s.side,
        ny = s.dir[0] * s.side;
      el(
        "line",
        {
          x1: sigFuss(s)[0] + nx * 4.8,
          y1: sigFuss(s)[1] + ny * 4.8,
          x2: cx - nx * 5.2,
          y2: cy - ny * 5.2,
          stroke: "#555",
          "stroke-width": 0.5
        },
        gDyn
      );
      if (mehrStw()) el("circle", { cx, cy, r: 7, fill: "none", stroke: farbeVon(BER.sig[s.key]) || "#999", "stroke-width": 1.3 }, gDyn);
      el("circle", { cx, cy, r: 5.2, fill: on ? "#7fd19d" : "#fff", stroke: on ? GRUEN : ROT, "stroke-width": 1.7 }, gDyn);
      if (!on) el("circle", { cx, cy, r: 3, fill: "#fbe3e3" }, gDyn);
      const ax = cx + s.dir[0] * 7,
        ay = cy + s.dir[1] * 7,
        px = -s.dir[1],
        py = s.dir[0];
      el(
        "path",
        {
          d: `M${ax + s.dir[0] * 2},${ay + s.dir[1] * 2} L${ax + px * 1.5},${ay + py * 1.5} L${ax - px * 1.5},${ay - py * 1.5}Z`,
          fill: "#555"
        },
        gDyn
      );
    }
    /* Störungen: angekündigt gestrichelt, aktiv rot mit Zeichen */
    for (const st of B.stoerungenBei(N, g.round)) {
      const farbe = st.aktiv ? "#cf2059" : "#c27c0e";
      if (st.art === "sperrung") {
        const pts = st.zellen.map(c => [N.cells[c].x, N.cells[c].y]);
        for (const [x, y] of pts)
          el(
            "circle",
            {
              cx: x,
              cy: y,
              r: 3.2,
              fill: st.aktiv ? "#fbe3e3" : "none",
              stroke: farbe,
              "stroke-width": 0.7,
              "stroke-dasharray": st.aktiv ? null : "1.2 1"
            },
            gDyn
          );
        const [mx, my] = st.mitte;
        el(
          "rect",
          {
            x: mx - 6.5,
            y: my - 15.5,
            width: 13,
            height: 10,
            rx: 2,
            fill: "#fff",
            stroke: farbe,
            "stroke-width": 0.8,
            "stroke-dasharray": st.aktiv ? null : "1.6 1.2"
          },
          gDyn
        );
        txt(gDyn, mx, my - 7.6, stoerIcon(st), { size: 7, cls: "sans" });
        txt(gDyn, mx, my - 17.5, st.aktiv ? "bis " + fmtT(tm(st.bis)) : "ab " + fmtT(tm(st.von)), {
          size: 4,
          cls: "sans",
          bold: true,
          fill: farbe,
          halo: 1.2
        });
      } else {
        const d = N.KD[st.knoten];
        if (!d) continue;
        const [x, y] = d.pos;
        el(
          "circle",
          { cx: x, cy: y, r: 13, fill: "none", stroke: farbe, "stroke-width": 1, "stroke-dasharray": st.aktiv ? null : "2 1.5" },
          gDyn
        );
        txt(gDyn, x + 12, y - 9, stoerIcon(st), { size: 7, cls: "sans" });
        txt(gDyn, x + 12, y - 17, st.aktiv ? "bis " + fmtT(tm(st.bis)) : "ab " + fmtT(tm(st.von)), {
          size: 4,
          cls: "sans",
          bold: true,
          fill: farbe,
          halo: 1.2
        });
      }
    }
    /* Reisende, die am Bahnhof warten: kleine Figur mit Namen */
    if (L.reisende && g.P) {
      const proSt = {};
      L.reisende.forEach((p, k) => {
        if (g.P[k].zug != null || g.P[k].an != null) return;
        (proSt[p.von] = proSt[p.von] || []).push(p);
      });
      for (const [stn, liste] of Object.entries(proSt)) {
        const nm = (L.deco.namen || []).find(n => n[0] === stn);
        if (!nm) continue;
        liste.forEach((p, k) => {
          const x = nm[1] + String(stn).length * 2.6 + 6 + k * 15,
            y = nm[2] - 3;
          el("circle", { cx: x, cy: y - 3.2, r: 1.6, fill: "#f2c9a0", stroke: "#1d1d1d", "stroke-width": 0.4 }, gDyn);
          el(
            "path",
            { d: `M${x - 2},${y + 2} L${x},${y - 1.6} L${x + 2},${y + 2} Z`, fill: "#ffd23a", stroke: "#1d1d1d", "stroke-width": 0.4 },
            gDyn
          );
          txt(gDyn, x, y + 5.5, p.name, { size: 3.4, cls: "sans", halo: 1 });
        });
      }
    }
    if (crashAt != null) {
      const c = N.cells[crashAt];
      el("circle", { cx: c.x, cy: c.y, r: 13, fill: "none", stroke: "#cf2059", "stroke-width": 2, "stroke-dasharray": "4 3" }, gDyn);
    }
    for (const e of lastEv)
      if (e.type === "zwang") {
        const c = N.cells[g.S[e.i].cells[0]];
        txt(gDyn, c.x, c.y - 7, "!", { size: 9, fill: "#cf2059", cls: "sans", bold: true, halo: 2 });
      }
  }
  /* Zug zeichnen: jedes Feld ein Wagen. half = Nachbar, auf dessen Seite der Zug nur halb im Feld steht */
  function cellSeg(c, prevC, nextC, half) {
    const cell = N.cells[c];
    if (!cell.knoten) {
      const mid = (cell.s0 + cell.s1) / 2;
      if (half != null) return cell.A === half && cell.B !== half ? F.sub(cell.track, cell.s0, mid) : F.sub(cell.track, mid, cell.s1);
      return F.sub(cell.track, cell.s0, cell.s1);
    }
    /* Knoten: auf den Bögen; zu einem Nachbarknoten nur bis zur Mitte */
    const zu = o => {
      if (o == null) return [[cell.x, cell.y]];
      const a = arm(cell.knoten, o);
      if (!a) return [[cell.x, cell.y]];
      return N.cells[o].knoten ? B.subpath(a, 0, B.plen(a) / 2) : a;
    };
    if (half != null) return zu(half).slice().reverse();
    return zu(prevC).slice().reverse().concat(zu(nextC).slice(1));
  }
  const nah = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  function drawTrains(pos) {
    gTrain.innerHTML = "";
    pos.forEach((p, i) => {
      const cells = p.cells,
        hh = p.h && cells.length > 1;
      if (!cells.length) return;
      const s = g.S[i],
        c = col(i),
        grp = el("g", { class: "btrain" + (s.done ? " done" : "") }, gTrain);
      const wagen = cells.map((cc, k) => {
        const half = hh && k === 0 ? cells[1] : hh && k === cells.length - 1 ? cells[k - 1] : null;
        let seg = cellSeg(cc, cells[k - 1], cells[k + 1], half);
        /* in Fahrtrichtung drehen: Anfang = vorne */
        const vorne = cells[k - 1] != null ? N.cells[cells[k - 1]] : null,
          hinten = cells[k + 1] != null ? N.cells[cells[k + 1]] : s.prev != null && s.prev !== cc ? N.cells[s.prev] : null,
          a = seg[0],
          e = seg[seg.length - 1];
        if (
          vorne
            ? nah(e, [vorne.x, vorne.y]) < nah(a, [vorne.x, vorne.y])
            : hinten && nah(a, [hinten.x, hinten.y]) < nah(e, [hinten.x, hinten.y])
        )
          seg = seg.slice().reverse();
        return seg;
      });
      /* feiner Massstab: 5 Felder (1 Kachel) sind ein Wagen */
      const proWagen = N.R.halbe ? 1 : 5,
        wg = [];
      wagen.forEach((pts, k) => {
        if (k % proWagen === 0) wg.push(pts.slice());
        else wg[wg.length - 1] = wg[wg.length - 1].concat(pts.slice(1));
      });
      GL.zug(grp, wg, c, { typ: L.trains[i].typ, ladung: L.trains[i].wagen });
      const f = hh
        ? { x: (N.cells[cells[0]].x + N.cells[cells[1]].x) / 2, y: (N.cells[cells[0]].y + N.cells[cells[1]].y) / 2 }
        : N.cells[cells[0]];
      txt(grp, f.x, f.y - 7.5, L.trains[i].id, { size: 4.8, cls: "sans", bold: true, halo: 1.6, fill: c });
    });
  }

  /* Bahnsteige neben den Gleisen, auf der Seite ohne Signale */
  function autoPerrons() {
    for (const [tid, t] of Object.entries(L.tracks)) {
      if (!t.perron) continue;
      const L0 = B.plen(t.pts),
        ks = t.perron === true ? [...Array(t.n).keys()] : t.perron;
      let s0 = (L0 * Math.min(...ks)) / t.n,
        s1 = (L0 * (Math.max(...ks) + 1)) / t.n;
      const side = t.perronSeite || 1;
      /* an Enden mit Knoten oder Signal Platz lassen */
      const gap = e => (e == null ? 0 : L.knoten[e] ? 14 : 5);
      s0 = Math.max(s0, gap(t.a));
      s1 = Math.min(s1, L0 - gap(t.b));
      if (s1 - s0 < 6) continue;
      const sp = B.subpath(t.pts, s0, s1).map(p => p.slice());
      const off = sp.map((p, k) => {
        const q = B.at(t.pts, s0 + ((s1 - s0) * k) / Math.max(1, sp.length - 1));
        return [p[0] - q.d[1] * 9.5 * side, p[1] + q.d[0] * 9.5 * side];
      });
      el("path", { d: P(off), fill: "none", stroke: "#c9b67a", "stroke-width": 5, "stroke-linecap": "round" }, gStat);
      el("path", { d: P(off), fill: "none", stroke: "#efe3b8", "stroke-width": 4.4, "stroke-linecap": "round" }, gStat);
    }
  }

  /* ---------- Drucken: Plan und Fahrplan dieses Levels für das analoge Spiel ---------- */
  function drucken() {
    const old = document.getElementById("bdruck");
    if (old) old.remove();
    const d = h("div", { id: "bdruck" });
    const hl = t => (t.halte || []).map(x => haltText(x, r => fmtT(tm(r)))).join(", ") || "–";
    d.innerHTML = `<h1 class="hand">Schiene · ${esc(L.name)}</h1><p>${esc(L.story || "")}</p>`;
    const map = svg.cloneNode(true);
    map.removeAttribute("width");
    map.removeAttribute("height");
    map.querySelectorAll(".bhit").forEach(e => e.remove());
    map.style.width = "100%";
    d.appendChild(map);
    const rows = L.trains
      .map(
        t =>
          `<tr><td><b>${esc(t.id)}</b></td><td>${esc(B.TYP[t.typ].name)}, ${t.len} Feld${t.len > 1 ? "er" : ""}, bis ${B.vmaxOf(N, t.typ)}</td><td>${esc(stationStart(t))}</td><td>${fmtT(tm(t.ab || 0))}</td><td>${esc(t.ziel)}</td><td>${esc(hl(t))}</td><td>${fmtT(tm(t.wunsch))}</td></tr>`
      )
      .join("");
    d.insertAdjacentHTML(
      "beforeend",
      `<table><tr><th>Zug</th><th>Art</th><th>Start</th><th>ab</th><th>nach</th><th>Halt</th><th>Wunsch</th></tr>${rows}</table>
      <p class="meta">${
        N.R.halbe
          ? "1 Feld = 1 Kachel. Tempo = Felder pro Runde (1 Runde = 1 Minute), pro Runde ±1. Digital auch halbe Felder."
          : `1 Kachel/Wabe = 5 Felder (3 cm), 1 Feld pro Runde = ${N.R.kmh} km/h (1 Runde = 1 Minute), pro Runde schneller: IC +${B.aufOf(N, "IC")}, Regio +${B.aufOf(N, "Regio")}, Güterzug +${B.aufOf(N, "Güterzug")}, langsamer −${N.R.schritt}.`
      } Höchsttempo: Strecke ${N.R.lim.strecke}, Kurve ${N.R.lim.kurve}, Tunnel ${N.R.lim.tunnel}, Bahnhof ${N.R.lim.bahnhof}, Weiche gerade ${N.R.lim.knoten}, abzweigen ${N.R.lim.ab}.
      Halt 2 Minuten. Signal leer = Halt, grüner Stein = Fahrt frei. Kacheln, Waben und Zugkarten: Druckvorlage «18 Zugwelt Kacheln und Waben».</p>`
    );
    /* Durchsagen und Reisende auch auf dem Papier */
    const alle = [...N.sperr, ...Object.entries(N.klemm).map(([kid, k]) => ({ ...k, knoten: kid }))].sort((x, y) => x.von - y.von);
    const vs = L.trains.filter(t => t.verspaetet);
    if (alle.length || vs.length)
      d.insertAdjacentHTML(
        "beforeend",
        `<h3>Durchsagen</h3><ul>${alle.map(x => `<li>${esc(meldungText({ ...x, aktiv: false }))}</li>`).join("")}${vs
          .map(t => `<li>${esc(t.id)} fährt ${t.verspaetet.min} Min. später ab – ${esc(t.verspaetet.grund)}</li>`)
          .join("")}</ul>`
      );
    if (L.reisende && L.reisende.length)
      d.insertAdjacentHTML(
        "beforeend",
        `<h3>Reisende</h3><ul>${L.reisende.map(p => `<li>${esc(p.name)}: ${esc(p.von)} → ${esc(p.nach)}</li>`).join("")}</ul>`
      );
    document.body.appendChild(d);
    document.body.classList.add("bprint");
    const done = () => {
      document.body.classList.remove("bprint");
      d.remove();
      removeEventListener("afterprint", done);
    };
    addEventListener("afterprint", done);
    print();
  }

  /* ---------- Lösung zeigen ---------- */
  let demo = null;
  function showDemoBtn() {
    let b = $("demo");
    if (!b) {
      b = h("button", { id: "demo", type: "button", title: "Eine mögliche Lösung vorspielen" });
      b.innerHTML = '💡<span class="lb"> Lösung zeigen</span>';
      $("extra").appendChild(b);
      b.onclick = () => (demo ? stopDemo() : startDemo());
    }
    b.hidden = !L.loesung || NET.mode === "player";
    if (!$("bprintbtn")) {
      const pb = h("button", { id: "bprintbtn", type: "button", title: "Plan und Fahrplan drucken (analog spielen)" });
      pb.innerHTML = '🖨<span class="lb"> Drucken</span>';
      pb.onclick = drucken;
      $("extra").appendChild(pb);
    }
    b.querySelector(".lb").textContent = demo ? " Stopp" : " Lösung zeigen";
  }
  function startDemo() {
    if (!L.loesung || anim) return;
    load(lvl, true);
    demo = { k: 0 };
    showDemoBtn();
    say("So könnte es gehen: Schau, welche Signale grün werden und wo die Züge warten.", "good");
    demoStep();
  }
  function stopDemo() {
    if (!demo) return;
    clearTimeout(demo.t);
    demo = null;
    showDemoBtn();
    update();
  }
  function demoStep() {
    if (!demo) return;
    const st = L.loesung[demo.k];
    if (!st || finished) {
      demo = null;
      showDemoBtn();
      return;
    }
    Object.assign(g.W, st.W);
    st.turn.forEach((t, i) => (turnPlan[i] = !!t && B.canTurn(N, g, i)));
    plan = st.plan.slice();
    /* nur die Signale grün, an denen in dieser Runde ein Zug vorbeifährt */
    const y = B.clone(g);
    turnPlan.forEach((t, i) => t && B.turn(N, y, i));
    for (const k in y.G) y.G[k] = true;
    const dry = B.step(
      N,
      y,
      plan.map((v, i) => (turnPlan[i] ? 0 : v))
    );
    for (const k in g.G) g.G[k] = false;
    dry.ev.filter(e => e.type === "signal").forEach(e => (g.G[e.key] = true));
    update();
    demo.k++;
    demo.t = setTimeout(() => {
      if (!demo) return;
      runMove(() => demo && (demo.t = setTimeout(demoStep, 500)));
    }, 700);
  }

  /* ---------- Stellwerk ---------- */
  function stell(what, key, remote) {
    if (anim || finished || demo) return;
    if (!remote) {
      if (mehrStw() && NET.mode === "player" && !NET.hatZentrale() && !NET.canRolle("sw-" + bereichVon(what, key))) {
        say(`Das stellt das Stellwerk ${bereichVon(what, key)}. Fragt dort nach!`, "bad");
        return;
      }
      if (!NET.canZentrale()) {
        say("Weichen und Signale stellt das Stellwerk.", "bad");
        return;
      }
      if (NET.mode === "player") {
        NET.take(what, key);
        return;
      }
    }
    if (what === "sig") {
      B.setSignal(g, key);
      uiAudio();
    } else if (what === "kn") {
      const kl = B.klemmt(N, g.round, key);
      if (kl) {
        say(`Diese Weiche lässt sich nicht umstellen${kl.grund ? ": " + kl.grund : ""}. Sie bleibt so bis ${fmtT(tm(kl.bis))}.`, "bad");
        return;
      }
      if (!B.setWeiche(N, g, key)) {
        say("Auf dieser Weiche steht ein Zug. Umstellen geht erst, wenn sie frei ist.", "bad");
        return;
      }
    }
    lastEv = [];
    crashAt = null;
    update();
  }

  /* ---------- Zugkarten ---------- */
  function buildCards() {
    const box = $("players");
    box.innerHTML = "";
    L.trains.forEach((t, i) => {
      const v = {
        person: t.id,
        label: `${B.TYP[t.typ].name} · ${t.len} Feld${t.len > 1 ? "er" : ""} · bis ${B.vmaxOf(N, t.typ) * N.R.kmh} km/h`,
        from: stationStart(t),
        to: t.ziel
      };
      const c = playerCard(
        box,
        i,
        v,
        col(i),
        `<button type="button" class="small" id="turn${i}" title="Umkehren: 1 Runde stehen">↺ Umkehren</button>`
      );
      c.querySelector(".chatbtn").hidden = true;
      $("minus" + i).onclick = () => setPlan(i, -1);
      $("plus" + i).onclick = () => setPlan(i, +1);
      $("turn" + i).onclick = () => {
        if (!NET.canCtl(i) || anim || finished) return;
        turnPlan[i] = !turnPlan[i] && B.canTurn(N, g, i);
        if (turnPlan[i]) plan[i] = 0;
        NET.plan(i);
        update();
      };
      const hl = (t.halte || []).map(hh => haltText(hh, r => fmtT(tm(r))));
      const r = c.querySelector(".route");
      const hp = h("p", { class: "meta bhalte", id: "halte" + i });
      hp.textContent = hl.length ? "Halt: " + hl.join(", ") : "ohne Halt";
      r.after(hp);
    });
  }
  const stationStart = t => {
    const tr = L.tracks[t.at];
    return tr && tr.station ? tr.station : t.at;
  };
  function setPlan(i, d) {
    if (!NET.canCtl(i) || anim || finished) return;
    const a = turnPlan[i] ? [0] : B.allowed(N, g, i),
      k = a.indexOf(plan[i]);
    const nk = Math.max(0, Math.min(a.length - 1, (k < 0 ? 0 : k) + d));
    plan[i] = a[nk];
    NET.plan(i);
    update();
  }
  function noteOf(i) {
    const s = g.S[i],
      t = L.trains[i];
    if (s.done) return `✓ angekommen ${fmtT(tm(s.arr))}${s.arr <= t.wunsch ? " ★" : " (zu spät)"}`;
    if (s.zw > 0) return `Zwangsbremsung: steht noch ${s.zw} Runde${s.zw > 1 ? "n" : ""}.`;
    if (g.round < (t.ab || 0))
      return (
        `Fährt ab ${fmtT(tm(t.ab))}.` +
        (t.verspaetet ? ` ${t.verspaetet.min} Min. Verspätung${t.verspaetet.grund ? " – " + t.verspaetet.grund : ""}.` : "")
      );
    const vs = B.vorschau(N, g, i, 8),
      parts = [],
      v = turnPlan[i] ? 0 : plan[i],
      e = B.eintritte(v, s.h);
    if (s.h) parts.push("steht zwischen zwei Feldern");
    if (v > 0 && vs.lim.slice(0, e).some(x => x < v)) parts.push(`⚠ ${B.kmh(v, N)} km/h ist hier zu schnell`);
    if (e > 0 && vs.sperr != null && vs.sperr <= e) parts.push("⚠ Sperrung");
    else if (e > 0 && ((vs.rot != null && vs.rot <= e) || (vs.weiche != null && vs.weiche <= e) || (vs.ende != null && vs.ende <= e)))
      parts.push(
        vs.rot != null && vs.rot <= e ? "⚠ rotes Signal" : vs.weiche != null && vs.weiche <= e ? "⚠ Weiche falsch" : "⚠ Gleisende"
      );
    if (vs.lim.length) parts.push("Vorne: " + vs.lim.slice(0, 6).join(" "));
    const nach = k => (k <= 1 ? "direkt vorne" : `nach ${k - 1} Feld${k - 1 === 1 ? "" : "ern"}`);
    if (vs.sperr != null) parts.push(`Sperrung ${nach(vs.sperr)}`);
    else if (vs.rot != null) parts.push(`rotes Signal ${nach(vs.rot)}`);
    else if (vs.weiche != null) parts.push(`Weiche falsch ${nach(vs.weiche)}`);
    else if (vs.ende != null) parts.push(`Gleisende ${nach(vs.ende)}`);
    const st = B.stationOf(N, s);
    if (st && s.v === 0 && s.haltN > 0) parts.push(`steht in ${st} seit ${s.haltN} Min.`);
    return parts.join(" · ");
  }

  /* ---------- Anzeige ---------- */
  /* Kasten «Durchsagen» unter der Geschichte: Störungen und Reisende (wie der Fahrplan der Strasse) */
  function durchsagen() {
    let box = $("bdurch");
    const st = N.sperr.length || Object.keys(N.klemm).length,
      rs = L.reisende && L.reisende.length,
      vs = L.trains.filter(t => t.verspaetet);
    if (!st && !rs && !vs.length) {
      if (box) box.hidden = true;
      return;
    }
    if (!box) {
      box = h("details", { class: "box bdurch", id: "bdurch", open: "" });
      $("storybox").after(box);
    }
    box.hidden = false;
    const alle = [...N.sperr, ...Object.entries(N.klemm).map(([kid, k]) => ({ ...k, knoten: kid }))].sort((a, b) => a.von - b.von);
    const zeile = x => {
      const vorbei = x.bis != null && g.round >= x.bis,
        aktiv = g.round >= x.von && !vorbei;
      return `<li class="${vorbei ? "vorbei" : aktiv ? "aktiv" : ""}">${esc(meldungText({ ...x, aktiv: false }))}${vorbei ? " ✓ vorbei" : aktiv ? " <b>jetzt</b>" : ""}</li>`;
    };
    const rz = (p, k) => {
      const q = g.P ? g.P[k] : {};
      const wo_ = q.an != null ? `✓ in ${esc(p.nach)}` : q.zug != null ? `im ${esc(L.trains[q.zug].id)}` : `wartet in ${esc(p.von)}`;
      return `<li>🧍 <b>${esc(p.name)}</b> ${esc(p.von)} → ${esc(p.nach)} · <span class="meta">${wo_}</span></li>`;
    };
    box.innerHTML =
      `<summary class="hand">📢 Durchsagen${rs ? " und Reisende" : ""}</summary>` +
      (alle.length || vs.length
        ? `<ul>${alle.map(zeile).join("")}${vs.map(t => `<li>⏱ ${esc(t.id)} fährt ${t.verspaetet.min} Min. später ab${t.verspaetet.grund ? " – " + esc(t.verspaetet.grund) : ""}.</li>`).join("")}</ul>`
        : "") +
      (rs
        ? `<p class="meta">Reisende steigen in einen Zug, der in ihrem Bahnhof hält und noch zu ihrem Ziel fährt.</p><ul>${L.reisende.map(rz).join("")}</ul>`
        : "");
  }
  function update() {
    if (!L) return;
    clk.setTime(tm(g.round));
    durchsagen();
    drawDyn();
    if (!anim) drawTrains(g.S);
    L.trains.forEach((t, i) => {
      const s = g.S[i],
        a = turnPlan[i] ? [0] : B.allowed(N, g, i);
      if (!a.includes(plan[i])) plan[i] = a.includes(s.v) ? s.v : a[a.length - 1] > s.v ? a[a.length - 1] : a[0];
      const busy = !!anim || finished || s.done || !NET.canCtl(i);
      $("kmh" + i).textContent = B.kmh(plan[i], N);
      $("minus" + i).disabled = busy || a.indexOf(plan[i]) <= 0;
      $("plus" + i).disabled = busy || a.indexOf(plan[i]) >= a.length - 1;
      const tb = $("turn" + i);
      tb.disabled = busy || !B.canTurn(N, g, i);
      tb.setAttribute("aria-pressed", !!turnPlan[i]);
      $("note" + i).textContent = noteOf(i) + (turnPlan[i] ? " · kehrt um" : "");
      $("due" + i).textContent = `Wunsch ${fmtT(tm(t.wunsch))}`;
      const pp = $("pips" + i);
      pp.textContent = B.feldText(plan[i]) + " Feld" + (plan[i] === 1 ? "" : "er");
      const hp = $("halte" + i);
      if (hp) {
        const hl = (t.halte || []).map((hh, k) => haltText(hh, r => fmtT(tm(r))) + (s.halts[k] ? " ✓" : ""));
        const an = (L.reisende || []).filter((p, k) => g.P && g.P[k].zug === i && g.P[k].an == null).map(p => `${p.name} → ${p.nach}`);
        hp.textContent = (hl.length ? "Halt: " + hl.join(", ") : "ohne Halt") + (an.length ? " · an Bord: " + an.join(", ") : "");
      }
      $("card" + i).classList.toggle("done", s.done);
    });
    $("go").disabled = !!anim || finished;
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
  /* Gibt es mit den jetzigen Weichen und Signalen ein Tempo für alle Züge ohne Zusammenstoss? */
  function ohneCrash(g0) {
    const lists = g0.S.map((_, i) => B.allowed(N, g0, i));
    let n = 0;
    const rec = (i, sp) => {
      if (++n > 4000) return true; /* zu viele Möglichkeiten: nicht weiter suchen */
      if (i === lists.length) return !B.step(N, B.clone(g0), sp).crash;
      return lists[i].some(v => rec(i + 1, sp.concat(v)));
    };
    return rec(0, []);
  }
  function runMove(after) {
    $("undo").classList.remove("blink");
    if (anim || finished) return;
    const before = B.clone(g);
    turnPlan.forEach((on, i) => {
      if (on) B.turn(N, g, i);
    });
    const sp = plan.map((v, i) => (turnPlan[i] ? 0 : v));
    const res = B.step(N, g, sp);
    const start = res.snaps[0];
    /* Bild für Bild: in jedem Takt rückt jeder Zug höchstens ein halbes Feld vor */
    const frames = [];
    for (let k = 1; k < res.snaps.length; k++)
      if (JSON.stringify(res.snaps[k]) !== JSON.stringify(res.snaps[k - 1])) frames.push(res.snaps[k]);
    if (sp.some(v => v > 0) && sound.on) brum();
    const takt = taktDauer(CK, frames.length, 130);
    anim = { k: 0, vor: before, sp, t0: performance.now(), dur: Math.max(1, frames.length) * takt };
    update();
    drawTrains(start);
    const tick = () => {
      if (anim.k < frames.length) {
        drawTrains(frames[anim.k]);
        anim.k++;
        anim.t = setTimeout(tick, takt);
        return;
      }
      anim = null;
      if (res.crash) {
        g = before;
        crashAt = res.crash.cell;
        if (sound.on) honk();
        say(
          `Zusammenstoss! ${L.trains[res.crash.a].id} und ${L.trains[res.crash.b].id} wollten ins gleiche Feld. Die Runde gilt nicht – ` +
            (ohneCrash(g)
              ? "Signale, Weichen und Tempo prüfen."
              : "mit dieser Stellung geht kein Tempo mehr gut. Weiche oder Signal umstellen – oder «Runde zurück» und früher bremsen."),
          "bad"
        );
        if (hist.length && !ohneCrash(g)) $("undo").classList.add("blink");
        update();
        NET.afterAnim();
        return;
      }
      hist.push(before);
      histFr.push(frames);
      g = res.g;
      turnPlan = turnPlan.map(() => false);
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
    const z = ev.filter(e => e.type === "zwang"),
      zi = ev.filter(e => e.type === "ziel"),
      ha = ev.filter(e => e.type === "halt");
    if (g.S.every(s => s.done)) {
      finished = true;
      const st = B.stars(N, g);
      SPUR.ende({ sterne: st.n, max: st.max, hilfe: !!demo, extra: { zwang: g.zwang } });
      if (demo) {
        const dtxt = `So geht es: alle Züge um ${fmtT(tm(g.round))} angekommen. Jetzt du! («Neu starten»)`;
        endMsg = () => say(dtxt, "good", hist.length ? [["▶ Wiederholung", () => RP.start()]] : []);
        endMsg();
        return;
      }
      if (!eigen && (!best[lvl] || st.n > best[lvl])) {
        best[lvl] = st.n;
        try {
          localStorage.setItem(STORE, JSON.stringify(best));
        } catch (e) {}
        nav();
      }
      if (sound.on) fanfare();
      /* Ankunftszeiten aller und der schnellste Weg aus der Musterlösung (Rückmeldung 10.12.2026) */
      let schnellHtml = "";
      try {
        const A = L.loesung ? ablaufBahn(B, N, L.loesung) : null;
        schnellHtml = erklaereAblauf({
          A,
          fz: L.trains.map((x, i) => ({
            name: x.id,
            du: g.S[i].arr != null ? tm(g.S[i].arr) : null,
            wunsch: x.wunsch != null ? tm(x.wunsch) : null,
            allein: L.allein && L.allein[i] != null ? tm(L.allein[i]) : null
          })),
          fmt: fmtT,
          wort: "Zug"
        });
      } catch (e) {
        /* Auswertung ist Zugabe: Spiel läuft weiter */
      }
      const ohne = (L.reisende || []).filter((p, k) => g.P && g.P[k].an == null).map(p => p.name);
      const txt =
        `Geschafft um ${fmtT(tm(g.round))}! ${"★".repeat(st.n)}${"☆".repeat(st.max - st.n)} – ${st.n} von ${st.max} Sternen (je Zug bis zur Wunschzeit, einer fürs Stellwerk ohne Zwangsbremsung${L.reisende && L.reisende.length ? ", einer, wenn alle Reisenden ankommen" : ""}).` +
        (ohne.length ? ` Nicht angekommen: ${ohne.join(", ")}.` : "") +
        (L.schluss ? " " + L.schluss : "");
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
    if (z.length) {
      if (sound.on) honk();
      say(
        z
          .map(
            e =>
              `Zwangsbremsung! ${L.trains[e.i].id} ${WHY[e.why]}${e.why === "tempo" && e.lim != null ? ` (hier höchstens ${e.lim})` : ""}${e.grund ? ` (${e.grund})` : ""}.`
          )
          .join(" ") + ` Der Zug steht ${B.ZWANG} Runden.`,
        "bad"
      );
      return;
    }
    if (zi.length) {
      if (sound.on) ding();
      say(zi.map(e => `${L.trains[e.i].id} ist angekommen (${fmtT(tm(e.round))}).`).join(" "), "good");
      return;
    }
    const rs = ev.filter(e => e.type === "ein" || e.type === "aus");
    if (ha.length || rs.length) {
      say(
        [
          ...ha.map(e => `${L.trains[e.i].id}: Halt in ${e.at} erledigt.`),
          ...rs.map(
            e =>
              `${L.reisende[e.p].name} ${e.type === "ein" ? "steigt in den " + L.trains[e.i].id + " ein" : "ist in " + L.reisende[e.p].nach + " angekommen"}.`
          )
        ].join(" "),
        "good"
      );
      return;
    }
    /* neue Störung angekündigt? */
    const neu = B.stoerungenBei(N, g.round).filter(st => g.round === st.von - B.ANGEKUENDIGT || (st.aktiv && g.round === st.von));
    if (neu.length) {
      say(neu.map(st => meldungText(st)).join(" "), "bad");
      return;
    }
    say("");
  }
  function undo() {
    if (anim || !hist.length || NET.mode === "player" || RP.running) return;
    g = hist.pop();
    histFr.pop();
    endMsg = null;
    finished = false;
    lastEv = [];
    crashAt = null;
    turnPlan = turnPlan.map(() => false);
    say("Eine Runde zurück.");
    update();
  }

  /* Wiederholung am Schluss (wie Strasse): Runde für Runde im Zeitraffer, mit Spur */
  const kopfXY = p => (p.cells && p.cells.length ? [N.cells[p.cells[0]].x, N.cells[p.cells[0]].y] : null);
  RP = formReplay({
    svg: () => svg,
    vorLayer: () => gTrain,
    hist: () => hist,
    bilder: () => histFr,
    getG: () => g,
    setG: f => (g = f),
    zeichne: b => drawTrains(b),
    kopf: b => (b || g.S).map(kopfXY),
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
  $("zoomIn").onclick = () => zoomKeep($("zoomIn"), $("mapwrap"), () => ((zoom = Math.min(3, zoom * 1.25)), fit()));
  $("zoomOut").onclick = () => zoomKeep($("zoomOut"), $("mapwrap"), () => ((zoom = Math.max(1, zoom / 1.25)), fit()));
  $("snd").onclick = () => {
    sound.on = !sound.on;
    $("snd").firstChild.textContent = sound.on ? "🔊" : "🔇";
  };
  addEventListener("resize", () => L && fit());
  $("people").open = true;
  /* Kurzregeln unter der Karte */
  const reg = h("details", { class: "box bregeln", id: "bregeln" });
  function regelnText() {
    const R = (N && N.R) || B.REGELN.klassisch,
      l = R.lim,
      fein = !R.halbe,
      v = R.vmax;
    const kmh = x => x * R.kmh;
    reg.innerHTML = `<summary class="hand">So fährt die Bahn</summary>
    <ul>
      <li><b>Goldene Regel:</b> Ein Signal nur grün stellen, wenn bis zum nächsten Signal alles frei ist und kein Zug entgegenkommt. Hinter dem Zug fällt es von selbst auf Rot.</li>
      ${
        fein
          ? `<li><b>Massstab</b> wie bei den Autos: 1 ${L && L.form === "waben" ? "Wabe" : "Kachel"} = 15 cm = 5 Felder. 1 Feld pro Runde = ${R.kmh} km/h (1 Runde = 1 Minute).</li>
      <li><b>Tempo</b> = Felder pro Runde. Pro Runde schneller: IC höchstens ${(R.auf || {}).IC || R.schritt} Felder (+${kmh((R.auf || {}).IC || R.schritt)} km/h), Regio und Güterzug ${(R.auf || {}).Regio || R.schritt}; langsamer höchstens ${R.schritt} Felder. IC bis ${v.IC} (${kmh(v.IC)} km/h), Regio ${v.Regio} (${kmh(v.Regio)}), Güterzug ${v.Güterzug} (${kmh(v.Güterzug)}).</li>`
          : `<li><b>Tempo</b> = Felder pro Runde (1 Runde = 1 Minute), auch halbe Felder (25 km/h). Pro Runde höchstens 1 Feld schneller oder langsamer. IC bis 4 (200 km/h), Regio 3, Güterzug 2.</li>
      <li><b>Halbe Felder:</b> Fährt ein Zug z. B. 1½, steht er danach zwischen zwei Feldern – vorne halb im neuen, hinten halb im alten. Er belegt dann beide Abschnitte. Steht er halb auf einer Weiche, lässt sie sich nicht umstellen.</li>`
      }
      <li><b>Höchsttempo:</b> <span class="bsw" style="background:${GLEIS}"></span> Strecke ${l.strecke} · <span class="bsw" style="background:${KURVE}"></span> Kurve ${l.kurve} · <span class="bsw" style="background:${TUNNEL}"></span> Tunnel ${l.tunnel} · Bahnhof ${l.bahnhof} · Weiche gerade ${l.knoten}${l.neben < l.strecke ? ` (Feld daneben ${l.neben})` : ""} · Weiche abbiegen ${l.ab}.</li>
      <li><b>Halt</b> am Bahnsteig 2 Minuten (Tempo 0), Kieswerk 3 Minuten. Der ganze Zug muss am Bahnsteig stehen. Umkehren: 1 Runde stehen.</li>
      <li><b>Zwangsbremsung</b> bei rotem Signal, zu schnell, falscher Weiche oder Gleisende: der Zug steht 2 Runden.</li>
      <li>Sterne: je Zug bis zur Wunschzeit (mit allen Halten), einer fürs Stellwerk ohne Zwangsbremsung.</li>
    </ul>`;
  }
  regelnText();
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
    if (opt.neu || !eigen || istForm(eigen)) {
      const vorlage = opt.neu
        ? FB.leer(OPTS.form || "kachel")
        : eigen || (lvl >= 0 && lvl < FORM_LEVELS.length ? FB.ausLevel(FORM_LEVELS[lvl]) : null);
      fbApi = openFormBau({
        slot,
        data: vorlage,
        own: own >= 0,
        TYP: B.TYP,
        pruefe: level => B.build(level).errors,
        rechne: async d => wunschRechnen(eigenLevel(d)),
        onTest,
        onSave,
        onDelete
      });
      bauHuelle({ slot, api: fbApi, welt: "bahn", form: OPTS.form, orte: FB.orte, fz: ["Zug", "Züge"] });
      return;
    }
    openBau({
      kind: KIND,
      slot,
      data: eigen || null,
      own: own >= 0,
      TYP: B.TYP,
      pruefe: level => B.build(level).errors,
      rechne: async d => wunschRechnen(NB.toLevel(d).level),
      onTest,
      onSave,
      onDelete
    });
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
  /* Wunschzeiten: Löser sucht eine Fahrt, in der alle ankommen; Wunsch = Ankunft + 2–3 Minuten Reserve */
  function wunschRechnen(level) {
    if (!level) return { fehler: "Das Netz ist noch nicht fertig." };
    const N2 = B.build(level),
      L0 = 480;
    const weg = level.trains.filter((t, k) => B.allein(N2, k) == null).map(t => `${t.id} kommt nicht nach ${t.ziel}`);
    if (weg.length) return { fehler: weg.join(" · ") + ". An einer Weiche geht es nur vom Stamm in einen Ast." };
    const r = B.loese(N2, { until: performance.now() + 6000 });
    if (!r) return null;
    const m = r.arr.length === 1 ? 2 : 3;
    return { wunsch: r.arr.map(a => a + m), text: level.trains.map((t, k) => `${t.id} ${fmtT(L0 + r.arr[k] + m)}`).join(" · ") };
  }
  if (OPTS.bauen) setTimeout(bauen, 80);
  /* Gemeinsam bauen (Mehrspieler + Bauen): alle bauen zusammen am gleichen Stand */
  if (OPTS.gemeinsam)
    setTimeout(
      () =>
        gemeinsamBauen({
          teilen: formTeilen(FB.RASTER, () => fbApi),
          group: "bauenb",
          path: "/bauen-bahn",
          kind: "bahn",
          kindName: "Schiene",
          label: "Schienen-Welt",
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

function addStyle() {
  if (document.getElementById("bahnstyle")) return;
  const s = document.createElement("style");
  s.id = "bahnstyle";
  s.textContent = `
  .bahnwelt .bhit{cursor:pointer}
  .bahnwelt .bhit:hover{fill:rgba(255,210,58,.25)}
  .bahnwelt .btrain.done{opacity:.55}
  .bahnwelt .sans{font-family:"Atkinson Hyperlegible",system-ui,sans-serif}
  .bahnwelt .bhalte{margin:2px 0 0;font-size:14px}
  .bahnwelt .bregeln ul{margin:6px 0 4px;padding-left:20px;line-height:1.45}
  .bahnwelt .bsw{display:inline-block;width:18px;height:10px;border:1px solid #7a7a7a;vertical-align:middle}
  .bahnwelt [id^=turn][aria-pressed=true]{background:#ffd23a}
  #undo.blink{animation:undoblink 1s ease-in-out 4;box-shadow:0 0 0 3px #ffd23a}
  @keyframes undoblink{50%{background:#ffd23a}}
  .bahnwelt .pips{font-size:12px;color:#555}
  .bahnwelt .bdurch ul{margin:4px 0;padding-left:18px;line-height:1.45}
  .bahnwelt .bdurch li.aktiv{color:#cf2059}
  .bahnwelt .bdurch li.vorbei{color:#999}
  .bahnwelt .bdurch p{margin:6px 0 0}
  #bdruck{display:none}
  @media print{
    @page{size:A4 landscape;margin:10mm}
    body.bprint > *:not(#bdruck){display:none !important}
    body.bprint #bdruck{display:block;font-family:"Atkinson Hyperlegible",sans-serif;font-size:11pt}
    #bdruck h1{font-size:20pt;margin:0 0 4px}
    #bdruck svg{max-height:120mm;border:1px solid #ccc}
    #bdruck table{border-collapse:collapse;margin-top:4mm;width:100%}
    #bdruck td,#bdruck th{border-bottom:1px solid #ccc;padding:2px 6px;text-align:left}
  }`;
  document.head.appendChild(s);
}
