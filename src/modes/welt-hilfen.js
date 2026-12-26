/* Aus welt.js herausgelöst: reine Hilfen ohne Spielzustand (automatisch verschoben). */
import * as E from "../engine/welt.js";
import { zebra, person, rock, ship, openBridge, warnMark, DYN_NAME, speech } from "../draw/dyn.js";
import { pen, vehicleTop, PCOL, ROAD as ROADC, tree as penTree, place as penPlace } from "../draw/pen.js";
import { shell, levelSelect, miniVehicle as uiMini } from "../ui.js";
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
export const DIRDE = { N: "nach oben", S: "nach unten", E: "nach rechts", W: "nach links" };
export const NS = "http://www.w3.org/2000/svg";
export const C = {};
export function readColors() {
  Object.assign(C, {
    paper: "#ffffff",
    npc: "#ffffff",
    grid: "#e4e4e4",
    grid2: "#d0d0d0",
    pencil: "#1d1d1d",
    light: "#bdbdbd",
    water: "#8fd0ff",
    lawn: "#bfeaa8",
    ink: "#1d1d1d",
    muted: "#666",
    yellow: "#ffd23a",
    p1: PCOL[0],
    p2: PCOL[1],
    p3: PCOL[2],
    p4: PCOL[3],
    alert: "#cf2059",
    ok: "#2c8549",
    window: "#e8f4ff",
    red: "#e5372a",
    sign: "#ffffff"
  });
}
export const pcol = i => [C.p1, C.p2, C.p3, C.p4][i % 4];
export const pvar = i => ["--p1", "--p2", "--p3", "--p4"][i % 4];
export const el = (t, a, p) => {
  const e = document.createElementNS(NS, t);
  for (const k in a) e.setAttribute(k, a[k]);
  if (p) p.appendChild(e);
  return e;
};
export const put = (n, p) => {
  p.appendChild(n);
  return n;
};
export const h = (tag, attrs, html) => {
  const e = document.createElement(tag);
  for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
  if (html != null) e.innerHTML = html;
  return e;
};
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const STREET_INFO = {
  hauptstrasse: "Die Hauptstrasse führt durchs Dorf, bis 60 km/h. Zwei Busse kreuzen sich. Sie kann eine Busspur haben.",
  dorfstrasse: "Die Dorfstrasse läuft zwischen Häusern, bis 50 km/h. Zwei Busse kreuzen sich knapp. Sie kann eine Busspur haben.",
  quartierstrasse: "Die Quartierstrasse hat keine Mittellinie, bis 30 km/h. Zwei Autos kommen aneinander vorbei, Bus und Auto nicht.",
  gasse: "Die Gasse ist alt und eng, schmaler als die Brücke. Velo und Auto passen gerade noch nebeneinander, Bus und Velo nicht.",
  kiesweg: "Der Kiesweg ist schmal, bis 20 km/h. Nur ein Auto hat Platz. Velo und Töff kreuzen sich gerade noch.",
  brücke: "Die alte Brücke über den Bach ist einspurig. Velo und Auto passen nebeneinander, zwei Autos nicht.",
  autostrasse:
    "Die Autostrasse hat drei Spuren: zwei in eine Richtung, eine zurück. «Überholen» heisst hier: in die Mittelspur. Die Gegenrichtung darf nicht in die Mitte."
};
export const kindOf = n => {
  n = n.toLowerCase();
  return /bahnhof/.test(n)
    ? "bahnhof"
    : /lädeli|laden|migros|bäck/.test(n)
      ? "laden"
      : /schul/.test(n)
        ? "schule"
        : /sport/.test(n)
          ? "sport"
          : /grosi|oma|opa/.test(n)
            ? "grosi"
            : /baustelle|bau/.test(n)
              ? "bau"
              : /kies/.test(n)
                ? "kies"
                : /spital/.test(n)
                  ? "spital"
                  : /post/.test(n)
                    ? "post"
                    : "haus";
};
export const R = (n, g) => put(n, g);
export function scallop(cx, cy, r, n, rot) {
  let d = "";
  for (let k = 0; k < n; k++) {
    const a0 = rot + (k / n) * Math.PI * 2,
      a1 = rot + ((k + 1) / n) * Math.PI * 2,
      am = (a0 + a1) / 2;
    const p0 = [cx + Math.cos(a0) * r, cy + Math.sin(a0) * r],
      p1 = [cx + Math.cos(a1) * r, cy + Math.sin(a1) * r],
      c = [cx + Math.cos(am) * r * 1.28, cy + Math.sin(am) * r * 1.28];
    d +=
      (k ? "" : `M${p0[0].toFixed(1)} ${p0[1].toFixed(1)}`) +
      ` Q${c[0].toFixed(1)} ${c[1].toFixed(1)} ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`;
  }
  return d + "Z";
}
export function gardenFence(g, x, y, w, hh) {
  el("rect", { x, y, width: w, height: hh, fill: "none", stroke: C.pencil, "stroke-width": 0.4, "stroke-dasharray": "1.5 2" }, g);
}
export const VCACHE = new Map();
export function drawVehicle(parent, v, B, seed, opt = {}) {
  const col = opt.color || pcol(v.pi),
    dx = opt.dx || 0;
  if (opt.ghost) {
    const g = el(
      "g",
      {
        transform: `translate(${(B.cx + Math.cos(B.ang) * dx).toFixed(2)},${(B.cy + Math.sin(B.ang) * dx).toFixed(2)}) rotate(${((B.ang * 180) / Math.PI).toFixed(2)})`
      },
      parent
    );
    el(
      "rect",
      {
        x: -v.L / 2,
        y: -v.W / 2,
        width: v.L,
        height: v.W,
        rx: 3,
        fill: "none",
        stroke: opt.bad ? C.alert : col,
        "stroke-width": 1,
        "stroke-dasharray": "3 2.5"
      },
      g
    );
    return g;
  }
  const parts = B.parts && B.parts.length > 1 ? B.parts : [{ cx: B.cx, cy: B.cy, ang: B.ang, Lp: v.L + 3 }],
    n = parts.length,
    G = el("g", {}, parent);
  const kseg = "seg",
    D = n > 1 ? E.partDraw(v, parts) : null;
  parts.forEach((Pt, k) => {
    const id = (v.npc ? "n" : v.key === "zug" ? "z" : "p") + (v.id ?? v.label) + "|" + k + "|" + col + "|" + (opt.mini ? 1 : 0);
    let g = VCACHE.get(id);
    if (!g) {
      const len = n > 1 ? D[k].len : v.L;
      g = el("g", {});
      vehicleTop(g, n > 1 ? kseg : v.key, len, v.W, col, {
        line: k === 0 && v.line ? v.line.name || v.line : null,
        person: col,
        first: k === 0,
        last: k === n - 1,
        cab2: v.key !== "gelenkbus",
        inner: n > 1 ? D[k].inner : null
      });
      VCACHE.set(id, g);
    }
    const q = n > 1 ? D[k] : Pt,
      cx = q.cx + Math.cos(B.ang) * dx,
      cy = q.cy + Math.sin(B.ang) * dx;
    g.setAttribute("transform", `translate(${cx.toFixed(2)},${cy.toFixed(2)}) rotate(${((Pt.ang * 180) / Math.PI).toFixed(2)})`);
    if (k > 0 && !D[k].joint) {
      /* innen im Teil: Keil zwischen den Stücken füllen, damit der Teil wie gebogen aussieht */
      const pv = parts[k - 1],
        near = (poly, c) =>
          poly
            .slice()
            .sort((a, b) => Math.hypot(a[0] - c.cx, a[1] - c.cy) - Math.hypot(b[0] - c.cx, b[1] - c.cy))
            .slice(0, 2),
        Q = near(pv.poly, Pt).concat(near(Pt.poly, pv)),
        mx = Q.reduce((a, p) => a + p[0], 0) / 4,
        my = Q.reduce((a, p) => a + p[1], 0) / 4;
      Q.sort((a, b) => Math.atan2(a[1] - my, a[0] - mx) - Math.atan2(b[1] - my, b[0] - mx));
      const ox = Math.cos(B.ang) * dx,
        oy = Math.sin(B.ang) * dx;
      el("path", { d: "M" + Q.map(p => (p[0] + ox).toFixed(1) + " " + (p[1] + oy).toFixed(1)).join(" L") + " Z", fill: col }, G);
    }
    G.appendChild(g);
    if (k > 0 && D[k].joint) {
      const pv = parts[k - 1];
      el("circle", { cx: (pv.r.x + Pt.f.x) / 2, cy: (pv.r.y + Pt.f.y) / 2, r: v.key === "gelenkbus" ? 4 : 3, fill: C.pencil }, G);
    }
  });
  G.querySelectorAll(".blau").forEach(b => b.setAttribute("fill", Math.floor(performance.now() / 260) % 2 ? "#3a7bff" : "#ffffff"));
  return G;
}
export function miniVehicle(key, pi, maxW) {
  const t = VT[key];
  /* Zug: im Kärtchen kürzer, sonst wird er ein dünner Strich */
  return uiMini(key, key === "zug" ? 120 : t.L, t.W, pcol(pi));
}
export const AUSEL_ALL = { typen: ["pizza", "taxi", "paket"], jobs: null };
export const T = TILE,
  HT = TILE / 2;
export function axisOf(t) {
  if (t.arms.length !== 2) return null;
  const [a, b] = t.arms;
  if (OPP[a] !== b) return null;
  return a === "W" || a === "E" ? "EW" : "NS";
}
export function halfAt(t, u) {
  // u 0..150 entlang der Achse von W bzw. N
  const w = STREETS[t.kind].w;
  if (!t.to) return w / 2;
  const wb = STREETS[t.to].w,
    q = Math.max(0, Math.min(1, (u - 65) / 20));
  return (w + (wb - w) * q) / 2;
}
export function bayAt(u) {
  if (u >= 25 && u < 45) return ((u - 25) / 20) * 30;
  if (u >= 45 && u <= 105) return 30;
  if (u > 105 && u <= 125) return (1 - (u - 105) / 20) * 30;
  return 0;
}
export function freeBands(t) {
  // freie Flächen in Kachel für Ort/Deko
  const x0 = t.x * T,
    y0 = t.y * T,
    h = STREETS[t.kind].w / 2,
    ax = axisOf(t),
    b = {};
  /* Busspur und Veloweg machen die Strasse auf ihrer Seite breiter: dort ist weniger Platz */
  const ex = d => (t.bay === d ? 30 : 0) + (t.bus === d ? (t.velo ? 14 : 32) : 0);
  if (ax === "EW") {
    b.N = [x0 + 6, y0 + 4, T - 12, HT - h - 8 - ex("N")];
    b.S = [x0 + 6, y0 + HT + h + 4 + ex("S"), T - 12, HT - h - 8 - ex("S")];
  } else if (ax === "NS") {
    b.W = [x0 + 4, y0 + 6, HT - h - 8 - ex("W"), T - 12];
    b.E = [x0 + HT + h + 4 + ex("E"), y0 + 6, HT - h - 8 - ex("E"), T - 12];
  }
  Object.keys(b).forEach(k => {
    if (Math.min(b[k][2], b[k][3]) < 14) delete b[k];
  });
  return b;
}
export function waterCurve(g, x0, y0, axis, w) {
  const ns = axis[0],
    ew = axis[1],
    cx = x0 + (ew === "E" ? T : 0),
    cy = y0 + (ns === "S" ? T : 0);
  const a1 = Math.atan2((ns === "N" ? y0 : y0 + T) - cy, x0 + HT - cx),
    a2 = Math.atan2(y0 + HT - cy, (ew === "E" ? x0 + T : x0) - cx);
  let da = a2 - a1;
  while (da > Math.PI) da -= 2 * Math.PI;
  while (da < -Math.PI) da += 2 * Math.PI;
  const pts1 = [],
    pts2 = [],
    n = 24;
  for (let k = 0; k <= n; k++) {
    const a = a1 + (da * k) / n,
      wa = Math.sin((x0 + y0 + k * 6) / 13) * 3,
      wb = Math.sin((x0 + y0 + k * 6) / 11 + 1) * 3,
      r1 = HT - w / 2 + wa,
      r2 = HT + w / 2 + wb;
    pts1.push([cx + Math.cos(a) * r1, cy + Math.sin(a) * r1]);
    pts2.push([cx + Math.cos(a) * r2, cy + Math.sin(a) * r2]);
  }
  const f = a => a.map(p => p.map(q => q.toFixed(1)).join(",")).join(" ");
  el("polygon", { points: f(pts1.concat(pts2.slice().reverse())), fill: C.water, class: "blk" }, g);
  [pts1, pts2].forEach(p => el("polyline", { points: f(p), fill: "none", stroke: C.pencil, "stroke-width": 0.5 }, g));
  for (let k = 1; k < 5; k++) {
    const a = a1 + (da * k) / 5,
      r = HT + ((k * 13) % 30) - 15,
      x = cx + Math.cos(a) * r,
      y = cy + Math.sin(a) * r;
    el("path", { d: `M${x - 6} ${y} q3 -2.5 6 0 t6 0`, fill: "none", stroke: C.pencil, "stroke-width": 0.4 }, g);
  }
}
export function water(g, x0, y0, axis, w) {
  if (axis.length === 2 && axis !== "NS" && axis !== "EW") return waterCurve(g, x0, y0, axis, w);
  const pts1 = [],
    pts2 = [];
  for (let u = -2; u <= T + 2; u += 4) {
    const a = Math.sin((x0 + y0 + u) / 13) * 3,
      b = Math.sin((x0 + y0 + u) / 11 + 1) * 3;
    if (axis === "NS") {
      pts1.push([x0 + HT - w / 2 + a, y0 + u]);
      pts2.push([x0 + HT + w / 2 + b, y0 + u]);
    } else {
      pts1.push([x0 + u, y0 + HT - w / 2 + a]);
      pts2.push([x0 + u, y0 + HT + w / 2 + b]);
    }
  }
  const f = a => a.map(p => p.map(n => n.toFixed(1)).join(",")).join(" ");
  el("polygon", { points: f(pts1.concat(pts2.slice().reverse())), fill: C.water, class: "blk" }, g);
  [pts1, pts2].forEach(p => el("polyline", { points: f(p), fill: "none", stroke: C.pencil, "stroke-width": 0.5 }, g));
  for (let k = 0; k < 5; k++) {
    const u = 15 + k * 28,
      o = ((k * 17) % Math.max(8, w - 20)) - w / 2 + 10;
    const [x, y] = axis === "NS" ? [x0 + HT + o, y0 + u] : [x0 + u, y0 + HT + o];
    el(
      "path",
      {
        d: axis === "NS" ? `M${x} ${y} q3 -2.5 6 0 t6 0` : `M${x} ${y} q3 -2.5 6 0 t6 0`,
        fill: "none",
        stroke: C.pencil,
        "stroke-width": 0.4
      },
      g
    );
  }
}
export function signStop(g, x, y) {
  const r = 7,
    p = [];
  for (let k = 0; k < 8; k++) {
    const a = Math.PI / 8 + (k * Math.PI) / 4;
    p.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
  }
  el("polygon", { points: p.map(q => q.join(",")).join(" "), fill: C.red, stroke: C.pencil, "stroke-width": 0.4 }, g);
  el(
    "text",
    { x, y: y + 2, "text-anchor": "middle", "font-size": 4.3, "font-weight": 700, fill: "#fff", "font-family": "sans-serif" },
    g
  ).textContent = "STOP";
}
export function signYield(g, x, y) {
  el(
    "polygon",
    {
      points: `${x - 8},${y - 6} ${x + 8},${y - 6} ${x},${y + 8}`,
      fill: "#fff",
      stroke: C.red,
      "stroke-width": 2.2,
      "stroke-linejoin": "round"
    },
    g
  );
}
export function signPrio(g, x, y) {
  el(
    "rect",
    { x: x - 5, y: y - 5, width: 10, height: 10, transform: `rotate(45 ${x} ${y})`, fill: C.yellow, stroke: "#fff", "stroke-width": 1.4 },
    g
  );
  el(
    "rect",
    {
      x: x - 5.6,
      y: y - 5.6,
      width: 11.2,
      height: 11.2,
      transform: `rotate(45 ${x} ${y})`,
      fill: "none",
      stroke: C.pencil,
      "stroke-width": 0.4
    },
    g
  );
}
export function signSpeed(g, x, y, v) {
  el("circle", { cx: x, cy: y, r: 8, fill: C.sign, stroke: C.red, "stroke-width": 2 }, g);
  el("text", { x, y: y + 3.2, "text-anchor": "middle", class: "hand", "font-size": 8.5, "font-weight": 700, fill: "#222" }, g).textContent =
    v;
}
export function armPoint(t, d, inward, lateralSide, lat) {
  const c = [t.x * T + HT, t.y * T + HT],
    m = [c[0] + DIR[d][0] * HT, c[1] + DIR[d][1] * HT],
    s = DIR[lateralSide];
  return [m[0] - DIR[d][0] * inward + s[0] * lat, m[1] - DIR[d][1] * inward + s[1] * lat];
}
export function limit2(t) {
  const v = STREETS[t.kind].v;
  return axisOf(t) && !STREETS[t.kind].bridge ? v : Math.min(v, 30);
}
export const TYPN = { pizza: "Töff", taxi: "Taxi", paket: "Lastwagen" };
export const atPlace = n => (kindOf(n) === "bahnhof" ? "am " + n : "in " + n);
export function setMenu(on) {}
export const npcWaiting = (v, st) => !st.on || (v.s0 < 0 && st.s <= v.s0 + 0.01);
export const WHY_DE = {
  Stopp: "Stopp",
  Vortritt: "Vortritt",
  "Kreuzung besetzt": "Kreuzung besetzt",
  Abstand: "Abstand",
  Zug: "Zug",
  Schranke: "Schranke",
  Baustelle: "Baustelle",
  Unfall: "Unfall",
  "zu eng": "zu eng",
  Verkehrsdienst: "Verkehrsdienst",
  wartet: ""
};
export const GAUGE = E.MASSE.GLEIS / 2;
/* Piste (Alle Welten, 16.12.2026): breites graues Band, weisse Randlinien und Mittelstriche wie auf dem Flughafen.
   Auf der Strasse (Pistenübergang) nur die Striche und Haltebalken, die Strasse bleibt sichtbar. */
export const PISTE_B = 96;
export function drawPiste(gB, gR, t, onRoad) {
  const x0 = t.x * T,
    y0 = t.y * T,
    ns = t.type === "gleis" ? t.arms[0] === "N" || t.arms[0] === "S" : t.rail.split("").includes("N"),
    P = (u, o) => (ns ? [x0 + HT + o, y0 + u] : [x0 + u, y0 + HT + o]),
    h = PISTE_B / 2;
  /* Ausfahrt zum Rollweg: ein Stück Rollweg von der Piste zum Rand */
  (t.ausfahrt || []).forEach(d => rollArm(gB, gR, t, d, h - 6));
  if (!onRoad) {
    const r = ns ? [x0 + HT - h, y0, PISTE_B, T] : [x0, y0 + HT - h, T, PISTE_B];
    el("rect", { x: r[0], y: r[1], width: r[2], height: r[3], fill: "#9a9a9a", opacity: 0.55 }, gB);
    [-h + 4, h - 4].forEach(o => {
      const p = P(0, o),
        q = P(T, o);
      el("line", { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: "#fff", "stroke-width": 2.2 }, gR);
    });
  } else {
    /* Haltebalken vor der Piste: gelb-schwarz quer über die Strasse */
    [-h - 3, h + 3].forEach(o => {
      const p = P(18, o),
        q = P(T - 18, o);
      el("line", { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: C.yellow, "stroke-width": 4 }, gR);
      el("line", { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: C.ink, "stroke-width": 4, "stroke-dasharray": "5 5" }, gR);
    });
  }
  for (let u = 8; u < T; u += 36) {
    const p = P(u, 0),
      q = P(u + 18, 0);
    el(
      "line",
      { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: onRoad ? C.ink : "#fff", "stroke-width": 3, opacity: onRoad ? 0.5 : 1 },
      gR
    );
  }
}
/* Flughafen-Kacheln (Alles zusammen): Rollweg, Vorfeld, Gate – und Luft (Flugabschnitt) */
const ROLL_B = 40,
  BETON = "#b4b4b4";
function rollArm(gB, gR, t, d, von = 0) {
  const x0 = t.x * T,
    y0 = t.y * T,
    c = [x0 + HT, y0 + HT],
    e = [c[0] + DIR[d][0] * HT, c[1] + DIR[d][1] * HT],
    a = [c[0] + DIR[d][0] * von, c[1] + DIR[d][1] * von],
    ns = d === "N" || d === "S",
    r = ns
      ? [x0 + HT - ROLL_B / 2, Math.min(a[1], e[1]), ROLL_B, Math.abs(e[1] - a[1])]
      : [Math.min(a[0], e[0]), y0 + HT - ROLL_B / 2, Math.abs(e[0] - a[0]), ROLL_B];
  el("rect", { x: r[0], y: r[1], width: r[2], height: r[3], fill: BETON, opacity: 0.8 }, gB);
  el("line", { x1: a[0], y1: a[1], x2: e[0], y2: e[1], stroke: C.yellow, "stroke-width": 2.2 }, gR);
}
export function drawFlug(gB, gR, t) {
  const x0 = t.x * T,
    y0 = t.y * T,
    c = [x0 + HT, y0 + HT],
    edge = d => [c[0] + DIR[d][0] * HT, c[1] + DIR[d][1] * HT];
  if (t.fk === "luft") {
    /* Luftstrasse: gestrichelte blaue Linie, darunter die Landschaft */
    const [a, b] = t.arms.map(edge),
      d = OPP[t.arms[0]] === t.arms[1] ? `M${a[0]} ${a[1]} L${b[0]} ${b[1]}` : `M${a[0]} ${a[1]} Q${c[0]} ${c[1]} ${b[0]} ${b[1]}`;
    el("path", { d, fill: "none", stroke: "#5b9bd5", "stroke-width": 34, opacity: 0.2, "stroke-linecap": "butt" }, gB);
    el("path", { d, fill: "none", stroke: "#2f6fb0", "stroke-width": 4, "stroke-dasharray": "14 10", opacity: 0.85 }, gR);
    if (t.abschnitt)
      el(
        "text",
        {
          x: c[0] + (t.arms.includes("N") ? 20 : 0),
          y: c[1] + (t.arms.includes("N") ? 4 : -16),
          class: "hand",
          "font-size": 14,
          "font-weight": 700,
          fill: "#2f6fb0"
        },
        gR
      ).textContent = "✈ " + t.abschnitt;
    return;
  }
  if (t.fk === "vorfeld" || t.fk === "gate")
    el("rect", { x: x0 + 2, y: y0 + 2, width: T - 4, height: T - 4, fill: BETON, opacity: 0.55 }, gB);
  else el("rect", { x: c[0] - ROLL_B / 2, y: c[1] - ROLL_B / 2, width: ROLL_B, height: ROLL_B, fill: BETON, opacity: 0.8 }, gB);
  const arms = t.arms;
  arms.forEach(d => rollArm(gB, gR, t, d, t.fk === "rollweg" ? ROLL_B / 2 - 1 : 0));
  /* Rollweg-Kurve: gelbe Mittellinie als Bogen */
  if (t.fk === "rollweg" && arms.length === 2 && OPP[arms[0]] !== arms[1]) {
    const [a, b] = arms.map(edge);
    el(
      "path",
      { d: `M${a[0]} ${a[1]} Q${c[0]} ${c[1]} ${b[0]} ${b[1]}`, fill: "none", stroke: BETON, "stroke-width": ROLL_B, opacity: 0.8 },
      gB
    );
  }
  if (t.fk === "gate") {
    /* Standplatz: gelbes T, Terminal auf der Seite gegenüber der Zufahrt */
    const d = arms[0],
      o = OPP[d],
      ns = d === "N" || d === "S",
      tw = ns ? [x0 + 14, o === "S" ? y0 + T - 30 : y0 + 6, T - 28, 24] : [o === "E" ? x0 + T - 30 : x0 + 6, y0 + 14, 24, T - 28];
    el("rect", { x: tw[0], y: tw[1], width: tw[2], height: tw[3], rx: 3, fill: C.paper, stroke: C.pencil, "stroke-width": 1 }, gB);
    const s = [c[0] + DIR[o][0] * 28, c[1] + DIR[o][1] * 28];
    el("line", { x1: c[0], y1: c[1], x2: s[0], y2: s[1], stroke: C.yellow, "stroke-width": 2.2 }, gR);
    el(
      "line",
      {
        x1: s[0] - (ns ? 16 : 0),
        y1: s[1] - (ns ? 0 : 16),
        x2: s[0] + (ns ? 16 : 0),
        y2: s[1] + (ns ? 0 : 16),
        stroke: C.yellow,
        "stroke-width": 3
      },
      gR
    );
    const m = [tw[0] + tw[2] / 2, tw[1] + tw[3] / 2];
    el(
      "text",
      { x: m[0], y: m[1] + 4, "text-anchor": "middle", class: "hand", "font-size": 11, "font-weight": 700, fill: "#222" },
      gR
    ).textContent = "Gate " + (t.station === "Gate" ? "" : t.station);
  }
}
/* Fernkachel: Landschaft aus der Ferne, gestrichelter Rand und die Länge in km */
export function fernBild(gB, gR, t) {
  const x0 = t.x * T,
    y0 = t.y * T,
    luft = t.fk === "luft",
    ns = t.arms.includes("N") && t.arms.includes("S");
  el("rect", { x: x0 + 3, y: y0 + 3, width: T - 6, height: T - 6, rx: 10, fill: luft ? "#dbe9f7" : "#e3efd3", opacity: 0.75 }, gB);
  el(
    "rect",
    {
      x: x0 + 3,
      y: y0 + 3,
      width: T - 6,
      height: T - 6,
      rx: 10,
      fill: "none",
      stroke: luft ? "#2f6fb0" : "#5c7a3a",
      "stroke-width": 1.6,
      "stroke-dasharray": "8 6"
    },
    gR
  );
  const tx = ns ? x0 + HT + 34 : x0 + HT,
    ty = ns ? y0 + HT : y0 + HT + 44,
    g = el("g", { transform: ns ? `rotate(-90 ${tx} ${ty})` : "" }, gR);
  el(
    "rect",
    { x: tx - 44, y: ty - 11, width: 88, height: 20, rx: 10, fill: "#fff", stroke: luft ? "#2f6fb0" : "#5c7a3a", "stroke-width": 1 },
    g
  );
  el(
    "text",
    { x: tx, y: ty + 4, "text-anchor": "middle", class: "hand", "font-size": 12, "font-weight": 700, fill: luft ? "#2f6fb0" : "#3f5a22" },
    g
  ).textContent = `${luft ? "✈" : "🚆"} ${t.km ? t.km + " km" : "Fernstrecke"}`;
}
export function drawTrack(gB, gR, t, onRoad) {
  if (t.fk) return drawFlug(gB, gR, t);
  if (t.piste) return drawPiste(gB, gR, t, onRoad);
  const ra = railArms(t),
    x0 = t.x * T,
    y0 = t.y * T,
    [a, b] = ra,
    straight = OPP[a] === b;
  const ln = (x1, y1, x2, y2, w, c, extra) =>
    el(
      "line",
      {
        x1: x1.toFixed(1),
        y1: y1.toFixed(1),
        x2: x2.toFixed(1),
        y2: y2.toFixed(1),
        stroke: c,
        "stroke-width": w,
        "stroke-linecap": "round",
        ...(extra || {})
      },
      gR
    );
  if (straight) {
    const ns = a === "N" || a === "S";
    const P = (u, o) => (ns ? [x0 + HT + o, y0 + u] : [x0 + u, y0 + HT + o]);
    if (!onRoad) {
      const r = ns ? [x0 + HT - 19, y0, 38, T] : [x0, y0 + HT - 19, T, 38];
      el("rect", { x: r[0], y: r[1], width: r[2], height: r[3], fill: C.light, opacity: 0.55 }, gB);
    }
    for (let u = onRoad ? 5 : 4; u < T; u += onRoad ? 6 : 9) {
      const p = P(u, -15),
        q = P(u, 15);
      ln(p[0], p[1], q[0], q[1], onRoad ? 1.2 : 2.2, onRoad ? C.muted : C.pencil, { opacity: onRoad ? 0.6 : 0.7 });
    }
    [-GAUGE, GAUGE].forEach(o => {
      const p = P(0, o),
        q = P(T, o);
      ln(p[0], p[1], q[0], q[1], 1.3, C.ink);
    });
    return;
  }
  const cx = x0 + (a === "E" || b === "E" ? T : 0),
    cy = y0 + (a === "S" || b === "S" ? T : 0);
  const ang = d => {
    const m = [x0 + HT + DIR[d][0] * HT, y0 + HT + DIR[d][1] * HT];
    return Math.atan2(m[1] - cy, m[0] - cx);
  };
  let a0 = ang(a),
    da = ang(b) - a0;
  if (da > Math.PI) da -= 2 * Math.PI;
  if (da < -Math.PI) da += 2 * Math.PI;
  const sw = da > 0 ? 1 : 0;
  const Pp = (r, an) => [cx + Math.cos(an) * r, cy + Math.sin(an) * r];
  const arc = (r, w, c, op) => {
    const p = Pp(r, a0),
      q = Pp(r, a0 + da);
    el(
      "path",
      {
        d: `M${p[0].toFixed(1)} ${p[1].toFixed(1)} A${r} ${r} 0 0 ${sw} ${q[0].toFixed(1)} ${q[1].toFixed(1)}`,
        fill: "none",
        stroke: c,
        "stroke-width": w,
        opacity: op || 1
      },
      w > 10 ? gB : gR
    );
  };
  arc(HT, 38, C.light, 0.55);
  for (let k = 0; k <= 12; k++) {
    const an = a0 + (da * (k + 0.5)) / 13,
      p = Pp(HT - 15, an),
      q = Pp(HT + 15, an);
    ln(p[0], p[1], q[0], q[1], 2.2, C.pencil, { opacity: 0.7 });
  }
  arc(HT - GAUGE, 1.3, C.ink);
  arc(HT + GAUGE, 1.3, C.ink);
}
export function andreas(g, x, y) {
  [
    [-1, 1],
    [1, 1]
  ].forEach(([s]) =>
    el("line", { x1: x - 6, y1: y - 6 * s, x2: x + 6, y2: y + 6 * s, stroke: C.red, "stroke-width": 2.6, "stroke-linecap": "round" }, g)
  );
  [[-1], [1]].forEach(([s]) =>
    el("line", { x1: x - 6, y1: y - 6 * s, x2: x + 6, y2: y + 6 * s, stroke: "#fff", "stroke-width": 0.9, "stroke-dasharray": "2 2" }, g)
  );
}
export function crossingGeo(t) {
  const c = E.center(t),
    h = STREETS[t.kind].w / 2,
    ew = t.rail === "NS",
    u = t.wabe ? E.UV[t.arms[1]] : ew ? [1, 0] : [0, 1],
    n = t.wabe ? [-u[1], u[0]] : ew ? [0, 1] : [1, 0];
  /* Wabe: das Gleis kreuzt schräg, die Schranken stehen darum weiter weg */
  const a = t.piste ? 60 : t.wabe ? 38 + (h + 5) * 0.58 : 38; /* Piste: Schranken weiter weg, die Flügel sind breit */
  const posts = [
    { p: [c[0] - u[0] * a + n[0] * (h + 5), c[1] - u[1] * a + n[1] * (h + 5)], dir: [-n[0], -n[1]], out: [-u[0], -u[1]] },
    { p: [c[0] + u[0] * a - n[0] * (h + 5), c[1] + u[1] * a - n[1] * (h + 5)], dir: [n[0], n[1]], out: [u[0], u[1]] }
  ];
  return { c, h, posts };
}
export function closedSpan(tr, c, n) {
  let first = null,
    last = null;
  const d = trainDep(tr, n);
  for (let m = d - 30; m < d + 40; m++) {
    const a = trainS(tr, m, n),
      b = trainS(tr, m + 1, n);
    for (let k = 0; k < 6; k++) {
      const s = a + Math.min(b - a, k);
      if (crossClosed2(tr, c, s)) {
        if (first == null) first = m + k / 6;
        last = m + (k + 1) / 6;
      }
    }
  }
  return first == null ? null : [first, last];
}
export const crossClosed2 = (tr, c, s) => s >= c.s - 4 && s <= c.s + 5 + tr.L / 30 + 0.3;
export const SLOTSEL = {};
/* Berg von oben (Meldung 20.11.2026): Höhenlinien wie auf der Landkarte, Grat, Schnee auf dem Gipfel, Schraffen am Hang */
export function drawBerg(g, x0, y0, opt) {
  const sd = ((x0 * 7 + y0 * 13) / T) | 0,
    rnd = k => {
      const v = Math.sin((sd + 1) * (k + 1) * 12.9898) * 43758.5453;
      return v - Math.floor(v);
    };
  const blob = (cx, cy, R, k, sc) => {
    const a1 = rnd(k) * 6.28,
      a2 = rnd(k + 5) * 6.28,
      P = [];
    for (let q = 0; q < 36; q++) {
      const t = (q / 36) * Math.PI * 2,
        r = R * sc * (1 + 0.13 * Math.sin(3 * t + a1) + 0.07 * Math.sin(5 * t + a2));
      P.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r * 0.92]);
    }
    return "M" + P.map(p => p.map(n => n.toFixed(1)).join(" ")).join(" L") + " Z";
  };
  /* Jede Bergkachel hat ihre eigene Form: 2–4 Gipfel, Lage und Grösse aus der Kachel-Lage abgeleitet (immer gleich für dieselbe Kachel).
     peaks[2] ist der Hauptgipfel (Gipfelzeichen), peaks[0] und peaks[1] die Nebengipfel für den Grat. */
  const main = [0.36 + rnd(21) * 0.28, 0.34 + rnd(22) * 0.26, 0.26 + rnd(23) * 0.1, 0],
    side = k => {
      const ang = rnd(30) * 6.28 + k * (2.1 + rnd(35 + k) * 0.6) /* reihum, damit sie sich nicht decken */,
        d = 0.3 + rnd(40 + k) * 0.1,
        r = 0.14 + rnd(50 + k) * 0.1;
      return [
        Math.max(r * 0.8, Math.min(1 - r * 0.8, main[0] + Math.cos(ang) * d)),
        Math.max(r * 0.8, Math.min(1 - r * 0.8, main[1] + Math.sin(ang) * d)),
        r,
        k + 1
      ];
    },
    n = 2 + Math.floor(rnd(60) * 3) /* 2, 3 oder 4 Gipfel */,
    extra = [];
  const s1 = side(0),
    s2 = n >= 3 ? side(1) : [Math.max(0.2, Math.min(0.8, 1 - main[0] + 0.1)), Math.min(0.78, main[1] + 0.3), 0.18, 2];
  if (n >= 4) extra.push(side(2));
  const peaks = [s1, s2, main];
  /* kleine Nebengipfel zuerst zeichnen, der Hauptgipfel kommt zuletzt obendrauf */
  extra.forEach(e => peaks.unshift(e));
  const RING = [
    [1, "#d9cfba"],
    [0.74, "#e2d9c6"],
    [0.5, "#ebe4d5"],
    [0.28, "#f4efe6"]
  ];
  peaks.forEach(([px, py, pr, k]) => {
    const cx = x0 + px * T,
      cy = y0 + py * T,
      R = pr * T;
    RING.forEach(([sc, col], q) =>
      el(
        "path",
        { d: blob(cx, cy, R, k, sc), fill: col, stroke: C.pencil, "stroke-width": q === 0 ? 1 : 0.55, opacity: q === 0 ? 1 : 0.95 },
        g
      )
    );
    for (let q = 0; q < 14; q++) {
      const t = (q / 14) * Math.PI * 2 + rnd(k + q) * 0.2,
        r0 = R * 0.78,
        r1 = R * 0.98; /* Schraffen am unteren Hang */
      el(
        "line",
        {
          x1: cx + Math.cos(t) * r0,
          y1: cy + Math.sin(t) * r0 * 0.92,
          x2: cx + Math.cos(t) * r1,
          y2: cy + Math.sin(t) * r1 * 0.92,
          stroke: C.pencil,
          "stroke-width": 0.5,
          opacity: 0.45
        },
        g
      );
    }
    el("path", { d: blob(cx, cy - R * 0.02, R, k + 9, 0.13), fill: "#fff", stroke: C.pencil, "stroke-width": 0.6 }, g);
  }); /* Schnee */
  const [a, b] = [s1, main],
    [c2] = [s2]; /* Grat: vom kleinen Gipfel über den Hauptgipfel */
  el(
    "path",
    {
      d: `M${x0 + a[0] * T} ${y0 + a[1] * T} Q${x0 + ((a[0] + b[0]) / 2) * T - 6} ${y0 + ((a[1] + b[1]) / 2) * T} ${x0 + b[0] * T} ${y0 + b[1] * T} Q${x0 + ((b[0] + c2[0]) / 2) * T + 6} ${y0 + ((b[1] + c2[1]) / 2) * T} ${x0 + c2[0] * T} ${y0 + c2[1] * T}`,
      fill: "none",
      stroke: C.pencil,
      "stroke-width": 0.9,
      "stroke-dasharray": "5 2.5",
      opacity: 0.7
    },
    g
  );
  const top = main;
  if (opt && opt.ohneGipfel) return; /* Tunnel: dort steht die Schrift */
  el(
    "path",
    {
      d: `M${x0 + top[0] * T - 3.5} ${y0 + top[1] * T + 3} L${x0 + top[0] * T} ${y0 + top[1] * T - 3.5} L${x0 + top[0] * T + 3.5} ${y0 + top[1] * T + 3} Z`,
      fill: C.pencil
    },
    g
  );
}
export function blockOn(b, c, m) {
  return b.from <= c && (b.to == null || c < b.to) && !(m & (1 << b.id));
}
export const ARTN = { unfall: "Unfall", brand: "Brand", baustelle: "Baustelle" };
export const WARN = 5;
/* Sicht verdecken nur Berg und Tunnel (Häuser und Wald nicht mehr, sonst war in Seebach die halbe Stadt weiss). */
export const sightBlock = t => !!t && (t.type === "berg" || (t.type === "strasse" && !!t.tunnel));
export function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const SIDE_DE = { N: "oben", E: "rechts", S: "unten", W: "links" };
export const FORMS = [
  ["gerade", "Gerade", ["W", "E"]],
  ["kurve", "Kurve", ["E", "S"]],
  ["einm", "Einmündung", ["W", "E", "S"]],
  ["kreuz", "Kreuzung", ["N", "E", "S", "W"]],
  ["ende", "Sackgasse", ["W"]]
];
export const ROT = { N: "E", E: "S", S: "W", W: "N" };
export const rotArms = (arms, n) => {
  let a = arms.slice();
  for (let k = 0; k < n; k++) a = a.map(d => ROT[d]);
  return a;
};
export function formOf(arms) {
  const s = new Set(arms);
  for (const [k, , base] of FORMS)
    for (let r = 0; r < 4; r++) {
      const a = rotArms(base, r);
      if (a.length === s.size && a.every(d => s.has(d))) return [k, r];
    }
  return ["gerade", 0];
}
export const PLACE_CHOICES = [
  "Zuhause",
  "Grosi",
  "Bahnhof",
  "Lädeli",
  "Schulhaus",
  "Sportplatz",
  "Baustelle",
  "Kiesgrube",
  "Spital",
  "Post",
  "Bäckerei",
  "Park"
];
/* Zeitauswahl, 24 Stunden: ohne base der ganze Tag (Startzeit), mit base von der Startzeit an 6 Stunden weiter (auch über Mitternacht) */
export const timeOpts = (sel, withNone, base) => {
  let o = withNone ? `<option value="">keine</option>` : "";
  const a = base == null ? 0 : base,
    b = base == null ? 24 * 60 - 5 : base + 6 * 60;
  if (sel != null && sel !== "" && (sel < a || sel > b)) o += `<option value="${sel}" selected>${fmtTime(sel)}</option>`;
  for (let t = a; t <= b; t++)
    if (t % 5 === 0 || t === sel) o += `<option value="${t}"${t === sel ? " selected" : ""}>${fmtTime(t)}</option>`;
  return o;
};
export function tileSvg(t, cx) {
  const s = 44,
    c = s / 2;
  let g = "";
  if (!t) return `<svg viewBox="0 0 ${s} ${s}" aria-hidden="true"></svg>`;
  if (t.type === "wasser")
    g =
      t.axis === "NS"
        ? `<rect x="${c - 8}" y="0" width="16" height="${s}" fill="var(--water)"/>`
        : t.axis === "EW"
          ? `<rect y="${c - 8}" x="0" height="16" width="${s}" fill="var(--water)"/>`
          : (() => {
              const cx = t.axis[1] === "E" ? s : 0,
                cy = t.axis[0] === "S" ? s : 0,
                a = [cx === 0 ? c : s - c, cy],
                b = [cx, cy === 0 ? c : s - c];
              return `<path d="M${a[0]} ${a[1]} A${c} ${c} 0 0 ${t.axis === "NE" || t.axis === "SW" ? 0 : 1} ${b[0]} ${b[1]}" fill="none" stroke="var(--water)" stroke-width="16"/>`;
            })();
  else if (t.type === "gleis") {
    const [a, b] = t.arms,
      P1 = [c + DIR[a][0] * c, c + DIR[a][1] * c],
      P2 = [c + DIR[b][0] * c, c + DIR[b][1] * c];
    g = `<path d="M${P1[0]} ${P1[1]} Q${c} ${c} ${P2[0]} ${P2[1]}" fill="none" stroke="var(--ink)" stroke-width="7" stroke-dasharray="1.5 2.5"/><path d="M${P1[0]} ${P1[1]} Q${c} ${c} ${P2[0]} ${P2[1]}" fill="none" stroke="var(--ink)" stroke-width="1.6"/>`;
    if (t.station)
      g += `<rect x="4" y="4" width="16" height="9" rx="1.5" fill="#fff" stroke="var(--pencil)" stroke-width=".8"/><text x="12" y="11" text-anchor="middle" font-size="7" fill="#222">B</text>`;
  } else if (t.type !== "strasse")
    g = `<circle cx="14" cy="16" r="5" fill="var(--lawn)" opacity=".7"/><circle cx="29" cy="27" r="6" fill="var(--lawn)" opacity=".7"/>`;
  else {
    const w = Math.max(4, (STREETS[t.kind].w / 150) * s);
    if (STREETS[t.kind].bridge)
      g += t.arms.includes("N")
        ? `<rect y="${c - 8}" x="0" height="16" width="${s}" fill="var(--water)"/>`
        : `<rect x="${c - 8}" y="0" width="16" height="${s}" fill="var(--water)"/>`;
    if (t.arms.length === 2 && OPP[t.arms[0]] !== t.arms[1]) {
      const [a, b] = t.arms;
      const P1 = [c + DIR[a][0] * c, c + DIR[a][1] * c],
        P2 = [c + DIR[b][0] * c, c + DIR[b][1] * c];
      g += `<path d="M${P1[0]} ${P1[1]} Q${c} ${c} ${P2[0]} ${P2[1]}" fill="none" stroke="var(--pencil)" stroke-width="${w}" opacity=".35"/>`;
    } else
      t.arms.forEach(d => {
        const m = [c + DIR[d][0] * c, c + DIR[d][1] * c];
        g += `<line x1="${c}" y1="${c}" x2="${m[0]}" y2="${m[1]}" stroke="var(--pencil)" stroke-width="${w}" opacity=".35" stroke-linecap="square"/>`;
      });
    if (t.rail)
      g +=
        t.rail === "NS"
          ? `<line x1="${c}" y1="0" x2="${c}" y2="${s}" stroke="var(--ink)" stroke-width="7" stroke-dasharray="1.5 2.5"/><line x1="${c}" y1="0" x2="${c}" y2="${s}" stroke="var(--ink)" stroke-width="1.6"/>`
          : `<line y1="${c}" x1="0" y2="${c}" x2="${s}" stroke="var(--ink)" stroke-width="7" stroke-dasharray="1.5 2.5"/><line y1="${c}" x1="0" y2="${c}" x2="${s}" stroke="var(--ink)" stroke-width="1.6"/>`;
    if (t.stops && t.stops.length) g += `<circle cx="${s - 7}" cy="7" r="4" fill="var(--red)"/>`;
    if (t.regel === "frei") g += `<text x="${c}" y="${c + 4}" text-anchor="middle" font-size="11" fill="var(--p4)">?</text>`;
  }
  return `<svg viewBox="0 0 ${s} ${s}" aria-hidden="true">${g}</svg>`;
}
export const BSTEPS = [
  ["1", "Landschaft + Strassen"],
  ["2", "Orte + Fahrzeuge"],
  ["3", "Feinheiten (freiwillig)"]
];
export function inPoly(x, y, P) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const a = P[i],
      q = P[j],
      xi = a.x != null ? a.x : a[0],
      yi = a.y != null ? a.y : a[1],
      xj = q.x != null ? q.x : q[0],
      yj = q.y != null ? q.y : q[1];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
export const mRailArms = t => (!t ? null : t.type === "gleis" ? t.arms : t.type === "strasse" && t.rail ? t.rail.split("") : null);
export const rnd = a => a[Math.floor(Math.random() * a.length)],
  chance = p => Math.random() < p;
export const NAMES = [
  "Mira",
  "Jonas",
  "Lea",
  "Nico",
  "Sara",
  "Tim",
  "Ayla",
  "Luca",
  "Noah",
  "Elin",
  "Mats",
  "Nora",
  "Frau Keller",
  "Herr Brunner"
];
export const WHY = {
  bahnhof: ["Muss den Zug erwischen.", "Holt Besuch vom Bahnhof ab."],
  laden: ["Will frisches Brot holen.", "Kauft Milch fürs Frühstück."],
  schule: ["Will vor dem Läuten da sein.", "Hat heute Turnen in der ersten Stunde."],
  spital: ["Besucht jemanden im Spital.", "Beginnt gleich den Dienst."],
  post: ["Bringt ein Paket zur Post.", "Holt einen Brief ab."],
  sport: ["Hat gleich Training.", "Bringt die Bälle zum Match."],
  bau: ["Bringt Werkzeug zur Baustelle.", "Die Bauleute warten auf Material."],
  grosi: ["Bringt Grosi Zeitung und Eier.", "Hilft Grosi im Garten."],
  kies: ["Holt Kies für die Baustelle."],
  haus: ["Will nach Hause.", "Holt das vergessene Znüni."]
};
export const STATIONS = ["Seebach", "Mühlental", "Oberried", "Dorf", "Lindenhof", "Bachtel"],
  HALTS = ["Post", "Dorfplatz", "Kirche", "Brunnen", "Linde", "Rössli"];
export function naiveOk(P) {
  let st = newStates(P);
  for (let r = 0; r < 40; r++) {
    const sp = P.vehicles.map((v, i) => {
      const l = allowed(P, v, st[i], true).list;
      return l[l.length - 1];
    });
    const res = simulate(P, st, sp, 3, r);
    if (res.fail) return false;
    st = applyMove(P, st, sp, res.s1);
    if (P.vehicles.some((v, i) => !st[i].arrived && v.deadline != null && P.start + r + 1 >= v.deadline)) return false;
    if (st.every(s => s.arrived)) return true;
  }
  return false;
}
export const CK_PL = [],
  CK_TR = [],
  CK_SG = [];
/* a: Richtung, in die die Tafel schaut (Bogenmass, Karte x/y); fehlt sie, dreht sich die Tafel zur Kamera */
export function s3(par, kind, x, y, v, a) {
  const g = el("g", { class: "s3d" }, par);
  CK_SG.push({ kind, x, y, v, a });
  return g;
}
