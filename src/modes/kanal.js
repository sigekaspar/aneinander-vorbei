/* Kanalwelt · Spielart: Schiffe fahren durch Kanäle, Flüsse und Schleusen; Kontrollschiffe bedienen die Schleusen.
   Einzelspiel: eine Person macht alles (Schiffe fahren selbst oder werden selbst gesteuert).
   Mehrspiel: jedes Kind ein Schiff oder ein Kontrollschiff. Schleusen bedient nur, wer ein Kontrollschiff an der Schleuse hat. */
import { SPUR } from "../spur.js";
import * as K from "../engine/kanal.js";
import { LEVELS, levelOf } from "../levels/kanal.js";
import { $, h, esc, shell, levelSelect, say as uiSay, playerCard, honk, ding, fanfare, uiAudio, sound, MELDE, zoomKeep } from "../ui.js";
import { el, txt } from "../draw/pen.js";
import { createNet } from "../net.js";
import { openBau } from "./netzbau.js";
import * as NB from "../engine/netzbau.js";

const KIND = "kanal";
const XCOL = ["#d8343a", "#2f6fd1", "#2e9d5b", "#8a5a2b", "#7b62c9", "#e0662e", "#1f9bb0", "#c4569b"];
const KSCOL = ["#f2a000", "#e07b00", "#d9b100"];
const WASSER = "#bfe0f5",
  UFER = "#7fb3d5",
  LAND = "#f6f3e8",
  ROT = "#d8343a",
  GRUEN = "#2e9d5b";
const WHY = {
  tor: "musste vor dem geschlossenen Schleusentor bremsen",
  tempo: "musste bremsen, es war zu schnell"
};
const STORE = "av5-kanal-sterne";
const wb = b => Math.min(22, 3.5 + b * 1.9); /* Wasserbreite auf dem Plan (mm) */

export function start(root, OPTS = {}) {
  const clk = shell(root, "Kanalwelt");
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
    finished = false,
    anim = null,
    zoom = matchMedia("(max-width: 700px)").matches ? 2 : 1,
    crashAt = null,
    lastEv = [],
    pend = [],
    sel = null /* angetipptes Schiff: Pult auf dem Plan, Plan folgt ihm */,
    shipXY = [];
  let best = {};
  try {
    best = JSON.parse(localStorage.getItem(STORE) || "{}") || {};
  } catch (e) {
    best = {};
  }
  const ksIdx = () => L.schiffe.map((_, i) => i).filter(i => K.isKS(N, i));
  const col = i => (K.isKS(N, i) ? KSCOL[ksIdx().indexOf(i) % KSCOL.length] : XCOL[i % XCOL.length]);
  const say = (t, k, b) => {
    NET.setMsg(t, k);
    uiSay(t, k, b);
  };
  const tm = r => L.start + r;
  const fmtT = m => Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
  const slName = id => N.SL[id].name;
  MELDE.text = () => JSON.stringify({ level: L && L.name, round: g && g.round, SS: g && g.SS, plan, selbst });

  /* ---------- Mehrspiel ---------- */
  const G = {
    kind: KIND,
    vehicles: () => (L ? L.schiffe.map(s => ({ person: s.id, label: K.TYP[s.typ].ks ? "Kontrollschiff" : `${K.TYP[s.typ].name} nach ${s.ziel}` })) : []),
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
    loadDefault: () => load(0),
    onView() {},
    hasZentrale: () => false
  };
  const NET = createNet(G);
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
    levelSelect(
      lvl,
      LEVELS.map((x, i) => ({ i, name: x.name + (best[i] ? " " + "★".repeat(best[i]) : ""), kap: x.kap })).concat(
        meine().map((d, k) => ({ i: LEVELS.length + k, name: d.name || "Eigenes Netz", own: true }))
      ),
      i => {
        load(i);
        NET.update();
      },
      [["✎ Bauen", () => bauen(), "bauBtn"]]
    );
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
    N = K.build(L);
    if (N.errors.length) console.warn("Kanalwelt", N.errors);
    g = K.newGame(N);
    plan = L.schiffe.map(() => 0);
    selbst = L.schiffe.map((_, k) => K.isKS(N, k));
    hist = [];
    finished = false;
    crashAt = null;
    lastEv = [];
    pultZu();
    nav();
    $("lvname").textContent = L.name;
    $("story").textContent = L.story || "";
    buildMap();
    buildCards();
    fit();
    if (!quiet) say(L.story);
    showBtns();
    update();
  }

  /* ---------- Karte ---------- */
  let gStat, gDyn, gShip, gHit;
  function fit() {
    const [w, hh] = L.size;
    svg.setAttribute("viewBox", `0 0 ${w} ${hh}`);
    const box = $("mapwrap").clientWidth || 900;
    svg.setAttribute("width", Math.round(box * zoom) - 6);
    svg.setAttribute("height", Math.round(((box * zoom - 6) * hh) / w));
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
    const D = L.deco || {};
    for (const d of D.meer || []) el("path", { d, fill: WASSER, stroke: UFER, "stroke-width": 0.5 }, gStat);
    for (const d of D.see || []) el("path", { d, fill: WASSER, stroke: UFER, "stroke-width": 0.5 }, gStat);
    if (D.rhein) el("path", { d: D.rhein, fill: "none", stroke: "#d7ebf7", "stroke-width": 12, "stroke-linecap": "round" }, gStat);
    let seed = 7;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280) * 2 - 1;
    for (const [cx, cy, s] of D.wald || []) for (let k = 0; k < 7; k++) el("circle", { cx: cx + rnd() * 14 * s, cy: cy + rnd() * 9 * s, r: (6.5 + rnd() * 1.5) * s, fill: "#dcefd2" }, gStat);
    for (const [x, y, w, hh] of D.haeuser || []) el("rect", { x, y, width: w, height: hh, rx: 0.8, fill: "#e6e6e6", stroke: "#bdbdbd", "stroke-width": 0.3 }, gStat);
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
      el("path", { d: P(pts), fill: "none", stroke: UFER, "stroke-width": bw + 1.2, "stroke-linejoin": "round", "stroke-linecap": c.art === "hafen" ? "square" : "round" }, gW);
      el("path", { d: P(pts), fill: "none", stroke: WASSER, "stroke-width": bw, "stroke-linejoin": "round", "stroke-linecap": c.art === "hafen" ? "square" : "round" }, gW2);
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
        el("line", { x1: q.p[0] + nx * r, y1: q.p[1] + ny * r, x2: q.p[0] - nx * r, y2: q.p[1] - ny * r, stroke: "#fff", "stroke-width": 0.7 }, gStat);
      }
      /* Strömung */
      if (t.strom) {
        const q = K.at(t.pts, L0 / 2),
          dd = t.strom === "b" ? q.d : [-q.d[0], -q.d[1]];
        const x = q.p[0] - q.d[1] * (wb(N.cells[N.T[id][0]].b) / 2 + 3.5),
          y = q.p[1] + q.d[0] * (wb(N.cells[N.T[id][0]].b) / 2 + 3.5);
        el("path", { d: `M${x - dd[0] * 4},${y - dd[1] * 4} L${x + dd[0] * 4},${y + dd[1] * 4} M${x + dd[0] * 4 - dd[0] * 2 - dd[1] * 1.5},${y + dd[1] * 4 - dd[1] * 2 + dd[0] * 1.5} L${x + dd[0] * 4},${y + dd[1] * 4} L${x + dd[0] * 4 - dd[0] * 2 + dd[1] * 1.5},${y + dd[1] * 4 - dd[1] * 2 - dd[0] * 1.5}`, stroke: "#5b9cc8", "stroke-width": 0.7, fill: "none" }, gStat);
      }
    }
    /* Ausweichstellen markieren */
    for (const c of N.cells)
      if (c.aus && !(N.cells[c.id - 1] && N.cells[c.id - 1].aus && N.cells[c.id - 1].weg === c.weg)) {
        const q = K.at(L.wege[c.weg].pts, (c.s0 + c.s1) / 2),
          o = wb(c.b) / 2 + 2.2;
        txt(gStat, q.p[0] - q.d[1] * o, q.p[1] + q.d[0] * o + 1.2, "⇆" + c.b, { size: 3.4, fill: "#3a78a8", cls: "sans" });
      }
    /* Breite: bei jedem Wegstück einmal angeschrieben, damit man sieht, was aneinander vorbeipasst */
    for (const [id, t] of Object.entries(L.wege)) {
      if (t.art === "kammer" || t.art === "hafen" || t.art === "vorhafen") continue;
      const cs = N.T[id],
        c = N.cells[cs[Math.floor(cs.length / 2)]];
      if (c.aus) continue;
      const q = K.at(t.pts, (c.s0 + c.s1) / 2),
        o = wb(c.b) / 2 + 2.6;
      txt(gStat, q.p[0] + q.d[1] * o, q.p[1] - q.d[0] * o + 1, "↔" + c.b, { size: 2.9, cls: "sans", fill: "#3a78a8", halo: 0.7 });
    }
    /* Bootsrampen */
    for (const s of Object.values(N.SL)) {
      if (s.zwilling[0] !== s.id) continue;
      const a = N.cells[s.u],
        b = N.cells[s.o],
        k = N.cells[s.cell],
        q = K.at(L.wege[k.weg].pts, (k.s0 + k.s1) / 2),
        off = wb(Math.max(a.b, b.b)) / 2 + 4;
      const px = -q.d[1] * off,
        py = q.d[0] * off;
      el("path", { d: `M${a.x},${a.y} Q${k.x + px * 1.4},${k.y + py * 1.4} ${b.x},${b.y}`, fill: "none", stroke: "#b08a5a", "stroke-width": 0.8, "stroke-dasharray": "1.5 1.2" }, gStat);
    }
    for (const [name, x, y, size, anchor, fill] of D.namen || []) txt(gStat, x, y, name, { size, anchor: anchor || "middle", fill: fill || "#333" });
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
    const k = N.cells[s.cell],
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
  function drawDyn() {
    gDyn.innerHTML = "";
    for (const s of Object.values(N.SL)) {
      const st = g.SS[s.id],
        k = N.cells[s.cell],
        pts = cellPts(s.cell),
        bw = wb(k.b);
      /* Kammer: Mauern, Wasser hell (unten) oder dunkel (oben) */
      el("path", { d: P(pts), fill: "none", stroke: "#8c8c8c", "stroke-width": bw + 3, "stroke-linecap": "butt" }, gDyn);
      const voll = st.fuell > 0 ? (st.stand === "u" ? 0.5 : 0.5) : st.stand === "o" ? 1 : 0;
      el("path", { d: P(pts), fill: "none", stroke: voll === 1 ? "#7cc0ea" : voll === 0 ? "#dff0fa" : "#aad6f2", "stroke-width": bw, "stroke-linecap": "butt" }, gDyn);
      const zi = s.zwilling.length > 1 ? s.zwilling.indexOf(s.id) : -1,
        ls = zi === 1 ? -1 : 1,
        ds = zi === 0 ? -1 : 1;
      const q = K.at(L.wege[k.weg].pts, (k.s0 + k.s1) / 2),
        nx = -q.d[1] * ls,
        ny = q.d[0] * ls,
        o = bw / 2 + 4.2;
      const lab = (s.zwilling.length > 1 ? s.name.replace(/^.* (\d+)$/, "Kammer $1 · ") : "") + (st.fuell > 0 ? `Wasser läuft ${st.fuell}` : st.stand === "o" ? "Wasser ▲ oben" : "Wasser ▼ unten");
      const anc = Math.abs(nx) > 0.5 ? (nx > 0 ? "end" : "start") : "middle";
      txt(gDyn, q.p[0] - nx * (anc === "middle" ? o : bw / 2 + 2), q.p[1] - ny * o + 1.2, lab, { size: 3.6, cls: "sans", bold: true, fill: "#2a6a96", halo: 1, anchor: anc });
      /* Tore */
      for (const side of ["u", "o"]) {
        const p = torPos(s, side),
          px = -p.d[1] * ds,
          py = p.d[0] * ds,
          r = bw / 2 + 0.6,
          auf = st.tor[side];
        if (auf) {
          el("line", { x1: p.x + px * r, y1: p.y + py * r, x2: p.x + px * r + (side === "u" ? 1 : -1) * 0, y2: p.y + py * r, stroke: GRUEN, "stroke-width": 1.6, "stroke-linecap": "round" }, gDyn);
          el("circle", { cx: p.x + px * (r + 2.6), cy: p.y + py * (r + 2.6), r: 1.8, fill: GRUEN, stroke: "#fff", "stroke-width": 0.4 }, gDyn);
        } else {
          el("line", { x1: p.x + px * r, y1: p.y + py * r, x2: p.x - px * r, y2: p.y - py * r, stroke: ROT, "stroke-width": 1.7, "stroke-linecap": "round" }, gDyn);
          el("circle", { cx: p.x + px * (r + 2.6), cy: p.y + py * (r + 2.6), r: 1.8, fill: ROT, stroke: "#fff", "stroke-width": 0.4 }, gDyn);
        }
        const ox = p.x + p.d[0] * p.aus * 6 + p.d[1] * ls * (r + 1.5),
          oy = p.y + p.d[1] * p.aus * 6 - p.d[0] * ls * (r + 1.5);
        txt(gDyn, ox, oy + 1, side === "u" ? "unten" : "oben", { size: 2.5, cls: "sans", fill: "#555", halo: 0.6 });
      }
    }
    if (crashAt != null) {
      const c = N.cells[crashAt];
      el("circle", { cx: c.x, cy: c.y, r: 11, fill: "none", stroke: "#cf2059", "stroke-width": 1.8, "stroke-dasharray": "4 3" }, gDyn);
    }
    for (const e of lastEv)
      if (e.type === "not") {
        const c = N.cells[g.S[e.i].c];
        txt(gDyn, c.x, c.y - 8, "!", { size: 9, fill: "#cf2059", cls: "sans", bold: true, halo: 2 });
      }
    /* Spur: wohin jedes Schiff in der nächsten Runde fährt (dick) und danach (gestrichelt) */
    if (!anim && !finished)
      L.schiffe.forEach((_, i) => {
        const s = g.S[i];
        if (K.isKS(N, i) || s.done) return;
        const r = K.wegVon(N, g, i),
          v = naechstesTempo(i),
          pts = k => [N.cells[r[k]].x, N.cells[r[k]].y];
        const weit = [];
        for (let k = s.k; k < r.length && k <= s.k + v + 10; k++) weit.push(pts(k));
        if (weit.length > 1) el("path", { d: P(weit), fill: "none", stroke: col(i), "stroke-width": 0.7, "stroke-dasharray": "1.6 1.4", opacity: 0.8 }, gDyn);
        if (v > 0) {
          const nah = [];
          for (let k = s.k; k < r.length && k <= s.k + v; k++) nah.push(pts(k));
          el("path", { d: P(nah), fill: "none", stroke: col(i), "stroke-width": 2.4, "stroke-linecap": "round", opacity: 0.45 }, gDyn);
          const w = warnung(i, v);
          if (w) {
            const e = nah[Math.min(nah.length - 1, w.d)];
            txt(gDyn, e[0], e[1] - 4, "✋", { size: 5, cls: "sans", halo: 1 });
          }
        }
      });
    /* Ziel der Kontrollschiffe */
    for (const i of ksIdx()) {
      const z = g.S[i].ziel;
      if (z == null || z === g.S[i].c) continue;
      const c = N.cells[z];
      el("circle", { cx: c.x, cy: c.y, r: 3.2, fill: "none", stroke: col(i), "stroke-width": 1, "stroke-dasharray": "1.4 1" }, gDyn);
    }
  }
  /* Richtung eines Schiffs in einem Feld */
  function dirOf(i, c, prev) {
    const cell = N.cells[c];
    let to = null;
    if (!K.isKS(N, i)) {
      const r = N.routes[i],
        k = r.indexOf(c);
      to = k >= 0 && k + 1 < r.length ? r[k + 1] : null;
      if (to == null && k > 0) prev = r[k - 1];
    } else if (g.S[i].ziel != null && g.S[i].ziel !== c) {
      to = null;
    }
    let dx, dy;
    if (prev != null && prev !== c) {
      dx = cell.x - N.cells[prev].x;
      dy = cell.y - N.cells[prev].y;
    } else if (to != null) {
      dx = N.cells[to].x - cell.x;
      dy = N.cells[to].y - cell.y;
    } else if (cell.weg) {
      const q = K.at(L.wege[cell.weg].pts, (cell.s0 + cell.s1) / 2);
      dx = q.d[0];
      dy = q.d[1];
    } else {
      dx = 1;
      dy = 0;
    }
    if (cell.weg) {
      /* auf dem Weg: Richtung des Wegs, vorwärts oder rückwärts */
      const q = K.at(L.wege[cell.weg].pts, (cell.s0 + cell.s1) / 2),
        s = q.d[0] * dx + q.d[1] * dy >= 0 ? 1 : -1;
      return { p: q.p, d: [q.d[0] * s, q.d[1] * s] };
    }
    const l = Math.hypot(dx, dy) || 1;
    return { p: [cell.x, cell.y], d: [dx / l, dy / l] };
  }
  function drawShips(pos, prevPos) {
    gShip.innerHTML = "";
    /* Schiffe im gleichen Feld nebeneinander */
    const by = new Map();
    pos.forEach((c, i) => {
      if (g.S[i].done && N.cells[c].station) return;
      if (!by.has(c)) by.set(c, []);
      by.get(c).push(i);
    });
    for (const [c, list] of by) {
      const tot = list.reduce((a, i) => a + K.typOf(N, i).b, 0);
      let acc = -tot / 2;
      /* nebeneinander immer zur gleichen Seite des Felds rechnen – auch wenn die Schiffe in verschiedene Richtungen fahren */
      const cell = N.cells[c],
        base = cell.weg ? K.at(L.wege[cell.weg].pts, (cell.s0 + cell.s1) / 2).d : dirOf(list[0], c, prevPos ? prevPos[list[0]] : null).d;
      for (const i of list) {
        const t = K.typOf(N, i),
          { p, d } = dirOf(i, c, prevPos ? prevPos[i] : null),
          lat = (acc + t.b / 2) * 2.6;
        acc += t.b;
        const nx = -base[1],
          ny = base[0],
          cx = p[0] + nx * lat,
          cy = p[1] + ny * lat;
        shipXY[i] = [cx, cy];
        boat(gShip, cx, cy, d, t, col(i), i);
        txt(gShip, cx, cy - t.b * 1.3 - 3.2, L.schiffe[i].id, { size: 3.6, cls: "sans", bold: true, halo: 1.2, fill: col(i) });
      }
    }
    /* erledigte Schiffe klein im Hafen */
    pos.forEach((c, i) => {
      if (!(g.S[i].done && N.cells[c].station)) return;
      const cell = N.cells[c];
      txt(gShip, cell.x, cell.y + 1.3 + (i % 3) * 3.6 - 3.6, "✓ " + L.schiffe[i].id, { size: 2.8, cls: "sans", fill: col(i), halo: 0.9 });
    });
  }
  function boat(p, x, y, d, t, c, i) {
    const len = t.b >= 3 ? 13 : t.b === 2 ? 11.5 : t.ks ? 8 : 7,
      wid = t.b * 2.3,
      nx = -d[1],
      ny = d[0];
    const P2 = (a, b) => [x + d[0] * a + nx * b, y + d[1] * a + ny * b];
    const pts = [P2(len / 2, 0), P2(len / 2 - wid * 0.9, wid / 2), P2(-len / 2, wid / 2), P2(-len / 2, -wid / 2), P2(len / 2 - wid * 0.9, -wid / 2)];
    const g_ = el("g", { class: "kship hit", "data-i": i }, p);
    el("path", { d: P(pts) + "Z", fill: c, stroke: "#1d1d1d", "stroke-width": 0.5, "stroke-linejoin": "round" }, g_);
    if (t.ks) {
      el("path", { d: P([P2(-len / 2 + 1, 0), P2(len / 2 - 2, 0)]), stroke: "#fff", "stroke-width": 0.9 }, g_);
      el("circle", { cx: x, cy: y, r: 1, fill: "#2f6fd1", stroke: "#fff", "stroke-width": 0.3 }, g_);
    } else if (t.b >= 2) {
      const n = t.b >= 3 ? 4 : 3;
      for (let k = 0; k < n; k++) {
        const a = -len / 2 + 1.5 + k * ((len - wid - 2) / n);
        const r = [P2(a, wid / 2 - 0.8), P2(a + (len - wid - 2) / n - 0.6, wid / 2 - 0.8), P2(a + (len - wid - 2) / n - 0.6, -wid / 2 + 0.8), P2(a, -wid / 2 + 0.8)];
        el("path", { d: P(r) + "Z", fill: "#fff", "fill-opacity": 0.55, stroke: "none" }, g_);
      }
    } else if (t.name === "Segelboot") {
      el("path", { d: P([P2(-1.5, 0), P2(2.5, 0), P2(-1.5, 2.4)]) + "Z", fill: "#fff", stroke: "#555", "stroke-width": 0.25 }, g_);
    }

  }

  /* Tempo in der nächsten Runde: selbst gesteuert wie eingestellt, sonst wie das Schiff selbst fahren würde */
  function naechstesTempo(i) {
    if (K.isKS(N, i)) return plan[i] || 0;
    if (selbst[i]) return plan[i] || 0;
    return K.fahrer(N, g, i);
  }
  /* Muss das selbst gesteuerte Schiff mit diesem Tempo bremsen? Gibt an, nach wie vielen Feldern (d) und warum. */
  function warnung(i, v) {
    if (!selbst[i] || K.isKS(N, i) || !v) return null;
    const vs = K.vorschau(N, g, i, v + 1);
    for (let d = 1; d <= v; d++) {
      if (vs.tor && vs.tor.d === d) return { d: d - 1, t: "✋ Tor zu – bremst davor" };
      if (vs.eng === d) return { d: d - 1, t: "✋ kein Platz vorne" };
      if (vs.lim[d - 1] != null && vs.lim[d - 1] < v) return { d: d - 1, t: `✋ ${v * K.KMH} km/h ist hier zu schnell (höchstens ${vs.lim[d - 1] * K.KMH})` };
    }
    return null;
  }

  /* ---------- Plan folgt dem Schiff, das man antippt (auf dem Plan oder unten in der Steuerleiste) ----------
     So muss man auf dem Handy nicht hin und her scrollen. Selbst scrollen schaltet das Folgen aus. */
  const gewaehltesSchiff = () => {
    const b = document.querySelector('.dchip[aria-pressed="true"]');
    return b ? +b.dataset.i : null;
  };
  document.addEventListener(
    "pointerdown",
    e => {
      if (!document.body.classList.contains("kanalwelt")) return;
      const r = e.target.closest && e.target.closest(".kship[data-i], .dchip[data-i]");
      if (r) {
        sel = +r.dataset.i;
        setTimeout(() => folgen(true), 60);
      }
    },
    true
  );
  for (const ev of ["wheel", "touchmove"]) $("mapwrap").addEventListener(ev, () => (sel = null), { passive: true });
  function pultZu() {
    sel = null;
  }
  function folgen(weich) {
    if (sel == null) return;
    if (gewaehltesSchiff() != null && gewaehltesSchiff() !== sel) sel = gewaehltesSchiff();
    if (!shipXY[sel] || !L) return;
    const [x, y] = shipXY[sel],
      wrap = $("mapwrap"),
      r = svg.getBoundingClientRect(),
      sc = r.width / L.size[0];
    if (wrap.scrollWidth > wrap.clientWidth + 4) wrap.scrollTo({ left: x * sc - wrap.clientWidth / 2, behavior: weich ? "smooth" : "auto" });
    const dock = $("dock"),
      sy = r.top + y * sc,
      frei = innerHeight - (dock && !dock.hidden ? dock.offsetHeight : 0);
    if (sy < 40 || sy > frei - 30) scrollBy({ top: sy - frei / 2, behavior: weich ? "smooth" : "auto" });
  }

  /* ---------- Schleuse bedienen ---------- */
  function ksAt(id) {
    return ksIdx().filter(i => K.anSchleuse(N, g, i, id));
  }
  function torTipp(id, side) {
    const ks = ksAt(id).filter(i => NET.canCtl(i));
    if (!ks.length) {
      say(`Zuerst muss ein Kontrollschiff zur Schleuse ${slName(id)} fahren (Feld vor oder hinter der Kammer).`, "bad");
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
    if (r.ev === "wasser") say(`Schleuse ${slName(id)}: Das Wasser läuft – in 2 Minuten steht es ${g.SS[id].stand === "u" ? "oben" : "unten"}. Bis «Los» lässt es sich noch abwählen.`, "good");
    if (r.ev === "stopp") say(`Schleuse ${slName(id)}: Wasser doch nicht gewechselt.`, "good");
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
    d.innerHTML = `<h1 class="hand">Kanalwelt · ${esc(L.name)}</h1><p>${esc(L.story || "")}</p>`;
    const map = svg.cloneNode(true);
    map.removeAttribute("width");
    map.removeAttribute("height");
    map.querySelectorAll(".khit").forEach(e => e.remove());
    map.style.width = "100%";
    d.appendChild(map);
    const rows = L.schiffe
      .map((s, i) => {
        const t = K.TYP[s.typ];
        if (t.ks) return `<tr><td><b>${esc(s.id)}</b></td><td>Kontrollschiff, Breite 1, bis ${t.v * K.KMH} km/h</td><td colspan="5">Schleusen: ${esc((s.schleusen || []).map(slName).join(", "))}</td></tr>`;
        return `<tr><td><b>${esc(s.id)}</b></td><td>${esc(t.name)}, Breite ${t.b}, bis ${t.v * K.KMH} km/h</td><td>${esc(s.start)}</td><td>${fmtT(tm(s.ab || 0))}</td><td>${esc(s.ziel)}</td><td>${esc(hl(s))}</td><td>${fmtT(tm(s.wunsch))}</td></tr>`;
      })
      .join("");
    const sl = Object.values(N.SL)
      .map(s => `${esc(s.name)} (Kammer ${s.b}): Wasser ${(L.wasser || {})[s.id] === "o" ? "oben" : "unten"}`)
      .join(" · ");
    d.insertAdjacentHTML(
      "beforeend",
      `<table><tr><th>Schiff</th><th>Art</th><th>Start</th><th>ab</th><th>nach</th><th>Halt</th><th>Wunsch</th></tr>${rows}</table>
      <p><b>Schleusen am Anfang:</b> ${sl}. Alle Tore zu.</p>
      <p class="meta">1 Feld = 7,5 mm = 5 km/h pro Runde (1 Runde = 1 Minute). Pro Runde höchstens 4 Felder schneller, bremsen beliebig. Breite: Kanal 3, Ausweichstelle 4, Vorhafen 5, Fluss 4, Seekanal 4, See 8, Meer/Hafen 12.
      Höchsttempo in Feldern: Hafen 2, in die Kammer 2, vor der Kammer 4, Kanal/Seekanal 6, Fluss 8 (gegen die Strömung 6), See 10, Meer 12. Wasser wechseln 2 Minuten. Regeln: Druckvorlage «Kanalwelt Spielheft».</p>`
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
    for (const [i, id, a] of st.acts) K.bediene(N, g, +i, id, a);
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
  function buildCards() {
    const box = $("players");
    box.innerHTML = "";
    L.schiffe.forEach((s, i) => {
      const t = K.TYP[s.typ];
      let extra;
      if (t.ks) {
        extra = (s.schleusen || [])
          .filter(id => N.SL[id].zwilling[0] === id || !(s.schleusen || []).includes(N.SL[id].zwilling[0]))
          .map(id => `<button type="button" class="small kzu" data-sl="${id}" id="zu${i}_${id}" title="Zur Schleuse fahren">➜ ${esc(N.SL[id].zwilling.length > 1 ? slName(id).replace(/ \d+$/, "") : slName(id))}</button>`)
          .join("");
        extra += `<div class="kbed" id="kb${i}"></div>`;
      } else extra = `<button type="button" class="small" id="self${i}" title="Selbst steuern oder selbst fahren lassen">🎮 Selbst steuern</button>`;
      const v = {
        person: s.id,
        label: t.ks ? `Kontrollschiff · bis ${t.v * K.KMH} km/h · bedient ${(s.schleusen || []).map(slName).join(", ")}` : `${t.name} · Breite ${t.b} · bis ${t.v * K.KMH} km/h`,
        from: t.ks ? "" : s.start,
        to: t.ks ? "" : s.ziel
      };
      const c = playerCard(box, i, v, col(i), extra);
      c.querySelector(".chatbtn").hidden = true;
      if (t.ks) c.querySelector(".route").firstChild.textContent = "Fährt zur Schleuse, die du wählst.";
      $("minus" + i).onclick = () => setPlan(i, -1);
      $("plus" + i).onclick = () => setPlan(i, +1);
      if (t.ks) {
        for (const id of s.schleusen || [])
          if ($(`zu${i}_${id}`)) $(`zu${i}_${id}`).onclick = () => {
            if (!NET.canCtl(i)) return;
            setZiel(i, K.schleusenPlatz(N, g, i, id));
          };
        $("kb" + i).onclick = e => {
          const b = e.target.closest("button[data-sl]");
          if (b && !b.disabled) act(i, b.dataset.sl, b.dataset.a);
        };
      } else
        $("self" + i).onclick = () => {
          if (!NET.canCtl(i) || anim || finished) return;
          selbst[i] = !selbst[i];
          if (selbst[i]) plan[i] = g.S[i].v;
          if (NET.mode === "player") sendPlan(i, { s: selbst[i] });
          update();
        };
      const hp = h("p", { class: "meta khalte", id: "halte" + i });
      c.querySelector(".route").after(hp);

    });
  }
  /* An welcher Schleuse ist das Kontrollschiff gerade? (bei Zwillingsschleusen die erste Kammer) */
  function gewaehlt(i) {
    return K.schleusenHier(N, g, i)[0] || null;
  }
  /* Knöpfe für jede Kammer, an der das Kontrollschiff steht – bei Zwillingsschleusen zwei Reihen */
  function kammerKnoepfe(i, busy) {
    return K.schleusenHier(N, g, i)
      .map(id => {
        const st = g.SS[id],
          stopp = st.fuell === K.FUELL && st.seit === g.round,
          vor = N.SL[id].zwilling.length > 1 ? `K${N.SL[id].zwilling.indexOf(id) + 1} ` : "",
          b = (a, t, dis) => `<button type="button" class="small kact" id="t${a}${i}_${id}" data-sl="${id}" data-a="${a}"${busy || dis ? " disabled" : ""}>${vor}${t}</button>`;
        return `<div class="krow"><b>${esc(slName(id))}</b> ${b("u", st.tor.u ? "▼ Tor unten zu" : "▼ Tor unten auf", st.fuell > 0 || (!st.tor.u && st.stand !== "u"))}${b(
          "o",
          st.tor.o ? "▲ Tor oben zu" : "▲ Tor oben auf",
          st.fuell > 0 || (!st.tor.o && st.stand !== "o")
        )}${b("w", stopp ? "✕ Wasser doch nicht" : st.fuell > 0 ? `≈ Wasser läuft (${st.fuell})` : st.stand === "u" ? "≈ Wasser hinein (2 Min.)" : "≈ Wasser hinaus (2 Min.)", (st.fuell > 0 && !stopp) || (!st.fuell && (st.tor.u || st.tor.o)))}</div>`;
      })
      .join("");
  }
  function setPlan(i, d) {
    if (!NET.canCtl(i) || anim || finished) return;
    if (!K.isKS(N, i) && !selbst[i]) {
      selbst[i] = true;
      plan[i] = g.S[i].v;
    }
    const a = K.allowed(N, g, i),
      k = a.indexOf(plan[i]);
    plan[i] = a[Math.max(0, Math.min(a.length - 1, (k < 0 ? 0 : k) + d))];
    NET.plan(i);
    update();
  }
  const effPlan = () => plan.map((v, i) => (K.isKS(N, i) || selbst[i] ? v : null));
  function noteOf(i) {
    const s = g.S[i],
      sh = L.schiffe[i],
      t = K.typOf(N, i);
    if (t.ks) {
      const at_ = gewaehlt(i);
      if (at_) {
        const st = g.SS[at_];
        return `An der Schleuse ${slName(at_)}: Wasser ${st.fuell ? "läuft (" + st.fuell + " Min.)" : st.stand === "o" ? "oben" : "unten"}, Tor unten ${st.tor.u ? "auf" : "zu"}, Tor oben ${st.tor.o ? "auf" : "zu"}.`;
      }
      if (s.ziel != null && s.ziel !== s.c) {
        const id = Object.keys(N.SL).find(k => N.SL[k].u === s.ziel || N.SL[k].o === s.ziel);
        return id ? `Fährt zur Schleuse ${slName(id)}.` : "Unterwegs.";
      }
      return "Wähle eine Schleuse.";
    }
    if (s.done) return `✓ angekommen ${fmtT(tm(s.arr))}${s.arr <= sh.wunsch ? " ★" : " (zu spät)"}`;
    if (g.round < (sh.ab || 0)) return `Fährt ab ${fmtT(tm(sh.ab))}.`;
    const vs = K.vorschau(N, g, i),
      parts = [];
    const w = warnung(i, selbst[i] ? plan[i] : 0);
    if (w) parts.push(w.t);
    if (vs.lim.length) parts.push("Vorne höchstens " + [...new Set(vs.lim.slice(0, 8).map(x => x * K.KMH))].join("/") + " km/h");
    if (vs.tor) parts.push(`Tor ${slName(vs.tor.id)} zu ${vs.tor.d <= 1 ? "direkt vorne" : "nach " + (vs.tor.d - 1) + " Feld" + (vs.tor.d - 1 === 1 ? "" : "ern")}`);
    const st = N.cells[s.c].station;
    if (st && s.v === 0 && s.haltN > 0) parts.push(`steht in ${st} seit ${s.haltN} Min.`);
    if (N.cells[s.c].kammer) parts.push("in der Schleuse");
    return parts.join(" · ");
  }

  /* ---------- Anzeige ---------- */
  function update() {
    if (!L) return;
    clk.setTime(tm(g.round));
    drawDyn();
    if (!anim) drawShips(g.S.map(s => s.c));
    L.schiffe.forEach((sh, i) => {
      const s = g.S[i],
        t = K.typOf(N, i),
        a = K.allowed(N, g, i);
      if (!a.includes(plan[i])) plan[i] = a.includes(s.v) ? s.v : a[a.length - 1] > s.v ? a[a.length - 1] : a[0];
      const busy = !!anim || finished || s.done || !NET.canCtl(i) || !!demo;
      const shown = t.ks || selbst[i] ? plan[i] : null;
      /* Tempo schon vor «Los» zeigen – auch bei Schiffen, die selbst fahren */
      $("kmh" + i).textContent = shown == null ? (s.done ? 0 : naechstesTempo(i) * K.KMH) : shown * K.KMH;
      $("minus" + i).disabled = busy || (shown != null && a.indexOf(plan[i]) <= 0);
      $("plus" + i).disabled = busy || (shown != null && a.indexOf(plan[i]) >= a.length - 1);
      $("pips" + i).textContent = (shown == null ? "fährt selbst · " : "") + (shown == null ? naechstesTempo(i) : plan[i]) + " Felder";
      $("note" + i).textContent = noteOf(i);
      $("due" + i).textContent = t.ks ? "" : `Wunsch ${fmtT(tm(sh.wunsch))}`;
      if (t.ks) {
        const kb = $("kb" + i),
          html = kammerKnoepfe(i, busy);
        if (kb.innerHTML !== html) kb.innerHTML = html;
        for (const sid of sh.schleusen || []) {
          const b = $(`zu${i}_${sid}`);
          if (!b) continue;
          b.disabled = busy;
          b.setAttribute("aria-pressed", s.ziel != null && (s.ziel === N.SL[sid].u || s.ziel === N.SL[sid].o));
        }
      } else {
        const sb = $("self" + i);
        sb.setAttribute("aria-pressed", !!selbst[i]);
        sb.disabled = !!anim || finished || s.done || !NET.canCtl(i) || !!demo;
      }
      const hp = $("halte" + i);
      if (hp) {
        const hl = (sh.halte || []).map((x, k) => (typeof x === "string" ? x : `${x.at} (${x.min} Min.)`) + (s.halts[k] ? " ✓" : ""));
        hp.textContent = t.ks ? "" : (hl.length ? "Halt: " + hl.join(", ") + " · " : "") + (sh.ab ? `ab ${fmtT(tm(sh.ab))}` : "");
      }
      $("card" + i).classList.toggle("done", s.done);
    });
    if (!anim) folgen(false);
    $("go").disabled = !!anim || finished || !!demo;
    $("undo").disabled = !!anim || !hist.length || NET.mode === "player";
    NET.update();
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
    const start = g.S.map(s => s.c);
    const frames = [],
      pos = start.slice();
    for (let k = 0; k < K.VMAX; k++) {
      let moved = false;
      res.moves.forEach((m, i) => {
        if (m[k] != null) {
          pos[i] = m[k];
          moved = true;
        }
      });
      if (moved) frames.push(pos.slice());
    }
    anim = { k: 0 };
    update();
    drawShips(start);
    let prevF = start;
    const tick = () => {
      if (anim.k < frames.length) {
        drawShips(frames[anim.k], prevF);
        folgen(false);
        prevF = frames[anim.k];
        anim.k++;
        anim.t = setTimeout(tick, demo ? 60 : 85);
        return;
      }
      anim = null;
      if (res.crash) {
        g = before;
        crashAt = res.crash.cell;
        if (sound.on) honk();
        const b = res.crash.b >= 0 ? L.schiffe[res.crash.b].id : "ein anderes Schiff";
        say(`Zusammenstoss! ${L.schiffe[res.crash.a].id} hat neben ${b} keinen Platz (Breite!). Die Runde gilt nicht – langsamer fahren oder warten.`, "bad");
        update();
        NET.afterAnim();
        return;
      }
      hist.push(before);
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
    const z = ev.filter(e => e.type === "not"),
      zi = ev.filter(e => e.type === "ziel"),
      ha = ev.filter(e => e.type === "halt"),
      wa = ev.filter(e => e.type === "wasser");
    if (K.fertig(N, g)) {
      finished = true;
      const st = K.stars(N, g);
      SPUR.ende({ sterne: st.n, max: st.max, hilfe: !!demo, extra: { notstopp: g.notstopp, selbst: selbst.filter(Boolean).length } });
      if (demo) {
        say(`So geht es: alle Schiffe um ${fmtT(tm(g.round))} angekommen. Jetzt du! («Neu starten»)`, "good");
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
      say(
        `Geschafft um ${fmtT(tm(g.round))}! ${"★".repeat(st.n)}${"☆".repeat(st.max - st.n)} – ${st.n} von ${st.max} Sternen (je Schiff bis zur Wunschzeit, einer ohne Bremsen).`,
        "good",
        lvl < LEVELS.length - 1 ? [["Nächstes Level →", () => (load(lvl + 1), NET.update())]] : []
      );
      return;
    }
    if (z.length) {
      if (sound.on) honk();
      say(
        z.map(e => `Bremsen! ${L.schiffe[e.i].id} ${WHY[e.why]}${e.why === "tempo" && e.lim != null ? ` (hier höchstens ${e.lim * K.KMH} km/h)` : ""}.`).join(" ") + " Keine Strafminuten – aber der Stern «ohne Bremsen» ist weg.",
        "bad"
      );
      return;
    }
    if (zi.length) {
      if (sound.on) ding();
      say(zi.map(e => `${L.schiffe[e.i].id} ist angekommen (${fmtT(tm(e.round))}).`).join(" "), "good");
      return;
    }
    if (wa.length) {
      say(wa.map(e => `Schleuse ${slName(e.id)}: Das Wasser steht jetzt ${e.stand === "o" ? "oben" : "unten"}.`).join(" "), "good");
      return;
    }
    if (ha.length) {
      say(ha.map(e => `${L.schiffe[e.i].id}: Halt in ${e.at} erledigt.`).join(" "), "good");
      return;
    }
    say("");
  }
  function undo() {
    if (anim || !hist.length || NET.mode === "player") return;
    g = hist.pop();
    finished = false;
    lastEv = [];
    crashAt = null;
    say("Eine Runde zurück.");
    update();
  }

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
      <li><b>Tempo:</b> grosse Schiffe (Seeschiffe) 20 km/h, kleine (Paddelboot, Segelboot, Yacht) 30, mittlere (Frachtschiff, Flusskreuzer) 40, Kontrollschiff 60. 1 Feld pro Runde = 5 km/h, 1 Runde = 1 Minute. Pro Runde höchstens 20 km/h schneller, bremsen geht immer, auch bis 0.</li>
      <li><b>Spur:</b> Der dicke Strich zeigt, wie weit jedes Schiff in der nächsten Runde fährt, gestrichelt geht es danach weiter. ✋ heisst: Dort muss es bremsen.</li>
      <li><b>Platz:</b> Im gleichen Feld dürfen alle Schiffe zusammen nicht breiter sein als das Wasser. Auf dem Plan steht die Breite mit ↔: Kanal 3, Ausweichstelle ⇆4, Vorhafen 5, Fluss 4, Seekanal 4, See 8, Meer und Hafen 12, Kammer meist 2. Schiffe: klein 1, Frachtschiff und Flusskreuzer 2, Seeschiffe 3. Ein Frachtschiff (2) und ein Paddelboot (1) passen nebeneinander in den Kanal (3), zwei Frachtschiffe (4) nicht.</li>
      <li><b>Höchsttempo:</b> Hafen 10 km/h, in die Kammer 10, Feld vor der Kammer 20, Kanal 30, Fluss 40 (gegen die Strömung 30), See 50, Meer 60.</li>
      <li><b>Schleuse:</b> Ein Tor geht nur auf, wenn das Wasser auf seiner Seite steht. Wasser wechseln nur mit beiden Toren zu, das dauert 2 Minuten – bis «Los» lässt es sich noch abwählen. Bedienen kann nur ein Kontrollschiff, das direkt vor oder hinter der Kammer steht. Kontrollschiffe fahren über die Bootsrampe (gestrichelt) neben der Schleuse.</li>
      <li><b>Zwillingsschleuse:</b> Zwei Kammern nebeneinander, jede wird für sich bedient und jede geht in beide Richtungen. Ein Schiff fährt in die Kammer, deren Tor auf seiner Seite offen ist.</li>
      <li><b>Schiff antippen</b> (auf dem Plan oder unten in der Leiste): Unten erscheinen seine Knöpfe, und der Plan folgt dem Schiff. Selbst scrollen schaltet das Folgen aus.</li>
      <li><b>Selbst fahren:</b> Schiffe ohne 🎮 fahren so schnell sie dürfen, warten vor geschlossenen Toren und fahren nicht in eine enge Strecke, in der ihnen ein Schiff entgegenkommt, das nicht vorbeipasst.</li>
      <li><b>Bremsen</b> (selbst gesteuert): an ein geschlossenes Tor oder zu schnell – das Schiff bleibt davor stehen, ohne Strafminuten. Kein Platz: Zusammenstoss, die Runde gilt nicht.</li>
      <li>Sterne: je Schiff bis zur Wunschzeit (mit allen Halten), einer ohne Bremsen. ⏩ fährt Runden, bis etwas passiert.</li>
    </ul>`;
  $("people").after(reg);
  /* ---------- Eigene Netze («Meine») und Bauen ---------- */
  function bauen() {
    const slot = $("bauslot");
    if (slot.innerHTML) {
      slot.innerHTML = "";
      return;
    }
    const own = lvl >= LEVELS.length ? lvl - LEVELS.length : -1;
    openBau({
      kind: KIND,
      slot,
      data: eigen || null,
      own: own >= 0,
      TYP: K.TYP,
      pruefe: level => K.build(level).errors,
      rechne: async d => {
        const { level } = NB.toLevel(d),
          N2 = K.build(level),
          L0 = 480;
      const r = K.loese(N2);
      if (!r) return { fehler: "Nicht alle Schiffe kommen an. Fehlt eine Verbindung, ein Hafen oder ein Kontrollschiff bei der Schleuse?" };
      const m = level.schiffe.filter(s => !K.TYP[s.typ].ks).length === 1 ? 2 : 3;
      return {
        wunsch: r.arr.map((a, k) => (K.TYP[level.schiffe[k].typ].ks || a == null ? null : a + m)),
        text: level.schiffe.map((s, k) => (K.TYP[s.typ].ks || r.arr[k] == null ? null : `${s.id} ${fmtT(L0 + r.arr[k] + m)}`)).filter(Boolean).join(" · ")
      };
      },
      onTest: d => {
        load(own >= 0 ? lvl : -1, false, d);
        NET.update();
        $("mapwrap").scrollIntoView({ behavior: "smooth", block: "start" });
      },
      onSave: d => {
        const m = meine();
        if (own >= 0) m[own] = d;
        else m.push(d);
        setMeine(m);
        load(LEVELS.length + (own >= 0 ? own : m.length - 1), true, d);
        NET.update();
        bauen();
        bauen();
        say("Gespeichert bei «Meine». Du findest es in der Levelwahl unten.", "good");
      },
      onDelete: () => {
        const m = meine();
        m.splice(own, 1);
        setMeine(m);
        $("bauslot").innerHTML = "";
        load(0);
        NET.update();
      }
    });
  }
  if (OPTS.bauen) setTimeout(bauen, 80);
  NET.boot();
}

function addStyle() {
  if (document.getElementById("kanalstyle")) return;
  const s = document.createElement("style");
  s.id = "kanalstyle";
  s.textContent = `
  .kanalwelt .khit{cursor:pointer}
  .kanalwelt .khit:hover{fill:rgba(255,210,58,.3)}
  .kanalwelt .kship{cursor:pointer}
  .kanalwelt .sans{font-family:"Atkinson Hyperlegible",system-ui,sans-serif}
  .kanalwelt .khalte{margin:2px 0 0;font-size:14px}
  .kanalwelt .kregeln ul{margin:6px 0 4px;padding-left:20px;line-height:1.45}
  .kanalwelt [aria-pressed=true].small{background:#ffd23a}
  .kanalwelt .kact{background:#e8f4ff}
  .kanalwelt .pips{font-size:12px;color:#555}
  .kanalwelt .kbed{display:flex;flex-direction:column;gap:4px;width:100%}
  .kanalwelt .krow{display:flex;flex-wrap:wrap;gap:4px;align-items:center}
  .kanalwelt .krow b{font-size:13px;min-width:6.5em}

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
