/* Wabenwelt zeichnen (Spiel und Druck): Karte aus dem Waben-Motor als Stiftzeichnung.
   mapData(L) rechnet Strassenflächen, Felder, Kreisel, Gleise, Zeichen und Orte in mm; zeichneWelt(svg, L, o) zeichnet sie. */
import * as E from "../engine/wabe.js";
import { el as pel, txt, tree, roofTop, INK, ROAD, C as PC0 } from "./pen.js";
/* Berg von oben wie in der Kachelwelt: die Zeichnung kommt aus welt-hilfen.js und wird vom Spiel gesetzt
   (hier nicht importiert, damit der Motor auch ohne Browser läuft, z. B. in den Tests) */
let drawBerg = null;
export const setBerg = f => (drawBerg = f);
const { STREETS, UV, center, edgeMid, arcOf, RING_R, widthAt, armKind, OPP, axisOf, ANG } = E;
const P = { el: pel, tree, roofTop, INK, ROAD, C: PC0 };
const GREY = "#9a9a9a";
export const HR = 150 / Math.sqrt(3);
const el = (n, a, p) => pel(n, a, p);
const W = k => STREETS[k].w;
export const ln = (p, x1, y1, x2, y2, o = {}) =>
  el(
    "line",
    {
      x1,
      y1,
      x2,
      y2,
      stroke: o.stroke || INK,
      "stroke-width": o.sw || 1.4,
      "stroke-dasharray": o.dash || null,
      "stroke-linecap": "round",
      opacity: o.op || null
    },
    p
  );
export const pts = a => a.map(p => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
export const hexPts = (x, y, r = HR) =>
  [0, 1, 2, 3, 4, 5].map(k => {
    const a = ((-90 + 60 * k) * Math.PI) / 180;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  });
const r1 = x => Math.round(x * 10) / 10;
function samplePath(t, e, x, n = 24, plain = false) {
  const T = plain ? { ...t, insel: false, eng: null } : t;
  const pts = [],
    straight = OPP[e] === x,
    A = edgeMid(t, e),
    B = edgeMid(t, x),
    arc = straight ? null : arcOf(t, e, x);
  for (let k = 0; k <= n; k++) {
    const u = k / n;
    let px, py, tx, ty;
    if (straight) {
      px = A[0] + (B[0] - A[0]) * u;
      py = A[1] + (B[1] - A[1]) * u;
      tx = UV[x][0];
      ty = UV[x][1];
    } else {
      const ang = arc.a0 + arc.da * u,
        sg = Math.sign(arc.da);
      px = arc.C[0] + Math.cos(ang) * arc.R;
      py = arc.C[1] + Math.sin(ang) * arc.R;
      tx = -Math.sin(ang) * sg;
      ty = Math.cos(ang) * sg;
    }
    const w = widthAt(T, e, x, u);
    pts.push({ x: px, y: py, tx, ty, hl: w.hl, hr: w.hr });
  }
  return pts;
}
const band = pts =>
  pts
    .map(p => [r1(p.x - p.ty * p.hr), r1(p.y + p.tx * p.hr)])
    .concat(pts.map(p => [r1(p.x + p.ty * p.hl), r1(p.y - p.tx * p.hl)]).reverse());
export function mapData(L) {
  const roads = [],
    felder = [],
    circles = [],
    tiles = [],
    rails = [],
    marks = [];
  const line = (a, b, kind) =>
    marks.push({
      kind,
      p: [
        [r1(a[0]), r1(a[1])],
        [r1(b[0]), r1(b[1])]
      ]
    });
  const poly = (P, kind) => marks.push({ kind, poly: P.map(p => [r1(p[0]), r1(p[1])]) });
  for (const t of Object.values(L.tiles)) {
    const c = center(t);
    tiles.push({
      q: t.x,
      r: t.y,
      x: r1(c[0]),
      y: r1(c[1]),
      type: t.type,
      kind: t.kind || null,
      kreisel: !!t.kreisel,
      station: t.station || null
    });
    if (t.type === "gleis") {
      const [e, x] = t.arms,
        P = samplePath({ ...t, kind: "quartierstrasse", ak: {} }, e, x, 30);
      rails.push(P.map(p => [r1(p.x), r1(p.y), r1(p.tx * 100) / 100, r1(p.ty * 100) / 100]));
      continue;
    }
    if (t.type !== "strasse") continue;
    if (t.kreisel) {
      circles.push({ x: r1(c[0]), y: r1(c[1]), r: RING_R + STREETS.kreisel.w / 2, kind: "ring" });
      t.arms.forEach(d => {
        const w = STREETS[armKind(t, d)].w / 2,
          E0 = edgeMid(t, d),
          P = [c[0] + UV[d][0] * (RING_R - 4), c[1] + UV[d][1] * (RING_R - 4)],
          nx = -UV[d][1],
          ny = UV[d][0];
        roads.push(
          [
            [E0[0] + nx * w, E0[1] + ny * w],
            [P[0] + nx * w, P[1] + ny * w],
            [P[0] - nx * w, P[1] - ny * w],
            [E0[0] - nx * w, E0[1] - ny * w]
          ].map(p => p.map(r1))
        );
      });
      circles.push({ x: r1(c[0]), y: r1(c[1]), r: RING_R - STREETS.kreisel.w / 2, kind: "insel" });
      continue;
    }
    if (t.arms.length === 1) {
      const d = t.arms[0],
        w = STREETS[armKind(t, d)].w / 2,
        E0 = edgeMid(t, d),
        nx = -UV[d][1],
        ny = UV[d][0];
      roads.push(
        [
          [E0[0] + nx * w, E0[1] + ny * w],
          [c[0] + nx * w, c[1] + ny * w],
          [c[0] - nx * w, c[1] - ny * w],
          [E0[0] - nx * w, E0[1] - ny * w]
        ].map(p => p.map(r1))
      );
      circles.push({ x: r1(c[0]), y: r1(c[1]), r: 38 + w, kind: "wende" });
      continue;
    }
    for (let i = 0; i < t.arms.length; i++)
      for (let j = i + 1; j < t.arms.length; j++) {
        const e = t.arms[i],
          x = t.arms[j];
        roads.push(band(samplePath(t, e, x, 24, true)));
        if (t.bus) {
          roads.push(band(samplePath(t, e, x)));
          roads.push(band(samplePath(t, x, e)));
        }
        if (t.bay) {
          roads.push(band(samplePath(t, e, x)));
          roads.push(band(samplePath(t, x, e)));
        }
        if (t.arms.length === 2) {
          const straight = OPP[e] === x,
            n = straight ? 5 : Math.max(1, Math.round(arcOf(t, e, x).len / 30)),
            P = samplePath(t, e, x, n, true);
          for (let k = 1; k < n; k++) {
            const p = P[k];
            felder.push([
              [r1(p.x - p.ty * p.hr), r1(p.y + p.tx * p.hr)],
              [r1(p.x + p.ty * p.hl), r1(p.y - p.tx * p.hl)]
            ]);
          }
        }
      }
    Object.entries(t.signs || {}).forEach(([d, s]) => {
      const w = STREETS[armKind(t, d)].w / 2,
        E0 = edgeMid(t, d),
        P = [E0[0] - UV[d][0] * 8, E0[1] - UV[d][1] * 8],
        nx = -UV[d][1],
        ny = UV[d][0];
      line(P, [P[0] - nx * w, P[1] - ny * w], s === "stop" ? "stop" : "warte");
    });
    if (t.arms.length === 2 && OPP[t.arms[0]] === t.arms[1]) {
      const { a, n } = axisOf(t),
        h = STREETS[armKind(t, t.arms[0])].w / 2,
        P = (l, q) => [c[0] + a[0] * l + n[0] * q, c[1] + a[1] * l + n[1] * q];
      if (t.bus) {
        const s = t.bus === t.arms[1] ? 1 : -1;
        line(P(-75, s * h), P(75, s * h), t.velo ? "velo" : "bus");
        marks.push({ kind: t.velo ? "velotext" : "bustext", at: P(0, s * (h + (t.velo ? 7 : 16))).map(r1) });
      }
      if (t.insel) poly([P(-40, -6), P(-20, -6), P(20, -6), P(40, 0), P(20, 6), P(-20, 6), P(-40, 0)], "insel");
      if (t.eng) {
        const s = t.eng === "R" ? 1 : -1;
        poly([P(-40, s * h), P(-20, s * (h - 20)), P(20, s * (h - 20)), P(40, s * h)], "eng");
      }
      if (t.tunnel) {
        line(P(-75, -h - 4), P(-75, h + 4), "tunnel");
        line(P(75, -h - 4), P(75, h + 4), "tunnel");
        poly([P(-75, -h - 4), P(75, -h - 4), P(75, h + 4), P(-75, h + 4)], "tunnelfl");
      }
      if (t.rail) {
        const ra = UV[t.rail[1]],
          rn = [-ra[1], ra[0]];
        for (const o of [-8, 8])
          line(
            [c[0] + rn[0] * o - ra[0] * 75, c[1] + rn[1] * o - ra[1] * 75],
            [c[0] + rn[0] * o + ra[0] * 75, c[1] + rn[1] * o + ra[1] * 75],
            "schiene"
          );
      }
    }
  }
  (L.dyn || []).forEach(d => {
    if (d.art !== "fuss") return;
    const t = L.tiles[d.x + "," + d.y],
      c = center(t),
      { a, n } = axisOf(t),
      h = STREETS[armKind(t, t.arms[0])].w / 2;
    for (let q = -h + 4; q < h - 2; q += 8)
      poly(
        [
          [c[0] + a[0] * -12 + n[0] * q, c[1] + a[1] * -12 + n[1] * q],
          [c[0] + a[0] * 12 + n[0] * q, c[1] + a[1] * 12 + n[1] * q],
          [c[0] + a[0] * 12 + n[0] * (q + 4), c[1] + a[1] * 12 + n[1] * (q + 4)],
          [c[0] + a[0] * -12 + n[0] * (q + 4), c[1] + a[1] * -12 + n[1] * (q + 4)]
        ],
        "zebra"
      );
  });
  const places = Object.values(L.places).map(p => {
    const t = L.tiles[p.x + "," + p.y],
      c = center(t);
    if (p.kind === "halt") return { name: p.name, kind: "halt", line: p.line, x: r1(c[0]), y: r1(c[1]) };
    /* mit Trottoir stehen die Häuser dahinter, in der Nachbarwabe */
    const weit = L.fuss ? 94 : 52;
    return { name: p.name, kind: "ort", x: r1(c[0] + UV[p.side][0] * weit), y: r1(c[1] + UV[p.side][1] * weit + (L.fuss ? 8 : 0)) };
  });
  return { roads, felder, circles, tiles, places, rails, marks };
}

/* ---------- Welt zeichnen ---------- */
export const LAND = {
  wiese: "#e3f1d6",
  wald: "#d3e8c6",
  park: "#d8efcb",
  berg: "#ebe5da",
  stadt: "#f1ece4",
  wasser: "#e3f1d6",
  parkplatz: "#e3f1d6",
  strasse: "#e3f1d6",
  gleis: "#e3f1d6"
};
function nb(L, t, d) {
  return L.tiles[t.x + E.DIR[d][0] + "," + (t.y + E.DIR[d][1])];
}
function wasserBand(s, t, a, b, w = 84) {
  const c = E.center(t),
    A = E.edgeMid(t, a),
    B = E.edgeMid(t, b),
    na = [-UV[a][1], UV[a][0]],
    nbv = [-UV[b][1], UV[b][0]];
  if (OPP[a] === b) {
    el(
      "polygon",
      {
        points: pts([
          [A[0] + (na[0] * w) / 2, A[1] + (na[1] * w) / 2],
          [B[0] + (na[0] * w) / 2, B[1] + (na[1] * w) / 2],
          [B[0] - (na[0] * w) / 2, B[1] - (na[1] * w) / 2],
          [A[0] - (na[0] * w) / 2, A[1] - (na[1] * w) / 2]
        ]),
        fill: "#bfe2ff"
      },
      s
    );
  } else el("path", { d: `M${A[0]} ${A[1]} Q${c[0]} ${c[1]} ${B[0]} ${B[1]}`, fill: "none", stroke: "#bfe2ff", "stroke-width": w }, s);
}
function deko(s, t, c, sc) {
  const seed = (t.x * 7 + t.y * 13) % 5;
  if (t.type === "wald")
    [
      [-38, -30],
      [22, -42],
      [-8, 4],
      [40, 18],
      [-36, 38],
      [10, 50]
    ].forEach(([dx, dy], i) => P.tree(s, c[0] + dx, c[1] + dy, 0.9, (i + seed) % 3));
  if (t.type === "park") {
    [
      [-30, -24],
      [34, 20]
    ].forEach(([dx, dy]) => P.tree(s, c[0] + dx, c[1] + dy, 0.9, 1));
    el(
      "path",
      {
        d: `M${c[0] - 50} ${c[1] + 40} Q${c[0]} ${c[1] - 10} ${c[0] + 50} ${c[1] - 40}`,
        fill: "none",
        stroke: "#c9b48a",
        "stroke-width": 6,
        "stroke-linecap": "round"
      },
      s
    );
  }
  if (t.type === "wiese")
    [
      [-30, -20],
      [20, 10],
      [-10, 40],
      [35, -35]
    ].forEach(([dx, dy]) =>
      el("path", { d: `M${c[0] + dx - 6} ${c[1] + dy} l3 -7 l3 7 l3 -7 l3 7`, fill: "none", stroke: "#7fb36a", "stroke-width": 1.1 }, s)
    );
  /* Berg von oben wie in der Kachelwelt (Höhenlinien, Grat, Schnee), auf die Wabe zugeschnitten (Rückmeldung 5.12.2026) */
  if (t.type === "berg" && drawBerg) {
    const id = `wberg${t.x}_${t.y}`.replace(/-/g, "m"),
      cp = el("clipPath", { id }, s);
    el("polygon", { points: pts(hexPts(c[0], c[1], HR - 1)) }, cp);
    drawBerg(el("g", { "clip-path": `url(#${id})` }, s), c[0] - 75, c[1] - 75);
  }
  if (t.type === "stadt")
    [
      [-44, -40, 40, 30],
      [8, -46, 34, 28],
      [-30, 6, 30, 38],
      [14, 0, 44, 30],
      [-8, 44, 38, 26]
    ].forEach(([dx, dy, w, h]) => P.roofTop(s, c[0] + dx, c[1] + dy, w, h, ["#e9a089", "#d9d2c3", "#c9a77a"][(dx + dy + 300) % 3]));
}
/* Parkfelder einer Parkplatz-Wabe: zwei Reihen zu 5 (die Zufahrt geht in die Spitze der Wabe) */
export function lotSlots(t) {
  const c = E.center(t),
    o = [];
  for (const sy of [-1, 1]) for (let k = -2; k <= 2; k++) o.push({ x: c[0] + k * 25, y: c[1] + sy * 19, w: 23, h: 36, ang: sy < 0 ? 90 : -90 });
  return o;
}
/* o: felder, mitte (Mittellinie), fs (Schrift), stubs (Strassen über den Rand verlängern), orte, halte */
export function zeichneWelt(s0, L, o = {}) {
  const s = el("g", { class: "welt" }, s0);
  zeichneWelt0(s, L, o);
  /* Gedruckt in echter Grösse: feinere Striche */
  if (o.strich)
    s.querySelectorAll("[stroke-width]").forEach(e =>
      e.setAttribute("stroke-width", (+e.getAttribute("stroke-width") * o.strich).toFixed(2))
    );
  return s;
}
function zeichneWelt0(s, L, o = {}) {
  const m = mapData(L),
    T = Object.values(L.tiles),
    fs = o.fs || 22;
  // 1 Waben
  T.forEach(t => {
    const c = E.center(t);
    el("polygon", { points: pts(hexPts(c[0], c[1])), fill: LAND[t.type] || "#fff" }, s);
  });
  // 2 Wasser, auch unter der Brücke
  T.forEach(t => {
    if (t.type === "wasser") wasserBand(s, t, t.arms[0], t.arms[1]);
    if (t.type === "strasse" && t.kind === "brücke") {
      const d =
        t.unter ||
        E.EDGES.filter(e => {
          const n = nb(L, t, e);
          return n && n.type === "wasser";
        });
      if (d.length >= 2) wasserBand(s, t, d[0], d[1]);
    }
  });
  T.forEach(t => deko(s, t, E.center(t)));
  /* Trottoirs (Welt «Zu Fuss») liegen unter den Strassen */
  if (o.fuss) o.fuss(s, "trottoir");
  // 3 Strassen: zuerst alles dick in Tinte, dann hell darüber = eine gemeinsame Umrisslinie
  const R = m.roads.slice(),
    C = m.circles.filter(k => k.kind !== "insel");
  T.forEach(t => {
    if (t.type !== "parkplatz") return;
    const c = E.center(t),
      d0 = E.lotRoadW(L, t);
    /* Zufahrt sichtbar bis zur Strasse in der Nachbarwabe (Rückmeldung 5.12.2026) */
    (t.zuf && t.zuf.length ? t.zuf : d0 ? [d0] : []).forEach(d => {
      const n0 = nb(L, t, d),
        A = n0 && n0.type === "strasse" ? E.center(n0) : E.edgeMid(t, d),
        n = [-UV[d][1], UV[d][0]],
        h = 20;
      R.push([
        [c[0] + n[0] * h, c[1] + n[1] * h],
        [A[0] + n[0] * h, A[1] + n[1] * h],
        [A[0] - n[0] * h, A[1] - n[1] * h],
        [c[0] - n[0] * h, c[1] - n[1] * h]
      ]);
    });
  });
  if (o.stubs)
    T.forEach(t => {
      if (t.type !== "strasse") return;
      t.arms.forEach(d => {
        const A = E.edgeMid(t, d),
          n = [-UV[d][1], UV[d][0]],
          h = W(E.armKind(t, d)) / 2,
          l = o.stubs;
        R.push([
          [A[0] + n[0] * h - UV[d][0] * 2, A[1] + n[1] * h - UV[d][1] * 2],
          [A[0] + n[0] * h + UV[d][0] * l, A[1] + n[1] * h + UV[d][1] * l],
          [A[0] - n[0] * h + UV[d][0] * l, A[1] - n[1] * h + UV[d][1] * l],
          [A[0] - n[0] * h - UV[d][0] * 2, A[1] - n[1] * h - UV[d][1] * 2]
        ]);
      });
    });
  const lots = T.filter(t => t.type === "parkplatz");
  const g1 = el("g", {}, s),
    g2 = el("g", {}, s);
  R.forEach(r => {
    el("polygon", { points: pts(r), fill: INK, stroke: INK, "stroke-width": 2.8, "stroke-linejoin": "round" }, g1);
    el("polygon", { points: pts(r), fill: ROAD }, g2);
  });
  C.forEach(k => {
    el("circle", { cx: k.x, cy: k.y, r: k.r + 1.4, fill: INK }, g1);
    el("circle", { cx: k.x, cy: k.y, r: k.r, fill: ROAD }, g2);
  });
  /* Parkplatz: die ganze Wabe als Platz, zwei Reihen Parkfelder (Rückmeldung 5.12.2026: mehr Autos, die Wabe ganz nutzen) */
  lots.forEach(t => {
    const c = E.center(t),
      P0 = hexPts(c[0], c[1], HR - 7);
    el("polygon", { points: pts(P0), fill: INK, stroke: INK, "stroke-width": 2.8, "stroke-linejoin": "round" }, g1);
    el("polygon", { points: pts(P0), fill: ROAD }, g2);
    lotSlots(t).forEach(q => {
      el("rect", { x: q.x - q.w / 2, y: q.y - q.h / 2, width: q.w, height: q.h, fill: "none", stroke: "#fff", "stroke-width": 1.4 }, s);
    });
    el("rect", { x: c[0] - 9, y: c[1] - 64, width: 18, height: 18, rx: 3, fill: "#2f6fc0", stroke: INK, "stroke-width": 0.8 }, s);
    txt(s, c[0], c[1] - 49.5, "P", { size: 14, bold: 1, cls: "num", fill: "#fff" });
  });
  // 4 Kreisel: Insel und Pfeile gegen den Uhrzeigersinn
  m.circles
    .filter(k => k.kind === "insel")
    .forEach(k => {
      el("circle", { cx: k.x, cy: k.y, r: k.r, fill: "#d9d2c3", stroke: INK, "stroke-width": 1.4 }, s);
      el("circle", { cx: k.x, cy: k.y, r: Math.max(4, k.r - 8), fill: "#9fd08c", stroke: INK, "stroke-width": 0.9 }, s);
      [30, 150, 270].forEach(a0 => {
        const a1 = a0 - 40,
          r = RING_R,
          A = [k.x + Math.cos((a0 * Math.PI) / 180) * r, k.y + Math.sin((a0 * Math.PI) / 180) * r],
          B = [k.x + Math.cos((a1 * Math.PI) / 180) * r, k.y + Math.sin((a1 * Math.PI) / 180) * r];
        el("path", { d: `M${A[0]} ${A[1]} A${r} ${r} 0 0 0 ${B[0]} ${B[1]}`, fill: "none", stroke: GREY, "stroke-width": 1.6 }, s);
        spitze(s, B[0], B[1], a1 - 90, GREY, 5);
      });
    });
  m.circles
    .filter(k => k.kind === "wende")
    .forEach(k => el("circle", { cx: k.x, cy: k.y, r: 12, fill: "#cfe8c4", stroke: INK, "stroke-width": 1.1 }, s));
  // 5 Mittellinien (breite Strassen) und Felder
  T.forEach(t => {
    if (t.type !== "strasse" || t.kreisel || t.arms.length !== 2) return;
    const k = E.armKind(t, t.arms[0]);
    if (!o.mitte || W(k) < 60) return;
    const [e, x] = t.arms,
      A = E.edgeMid(t, e),
      B = E.edgeMid(t, x);
    if (OPP[e] === x && STREETS[k].drei) {
      /* Autostrasse: durchgezogen zwischen den Richtungen, gestrichelt zwischen den zwei gleichen Spuren */
      const zd = E.zweiOf(t),
        P0 = zd === x ? A : B,
        P1 = zd === x ? B : A,
        L = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]),
        n = [-(P1[1] - P0[1]) / L, (P1[0] - P0[0]) / L],
        h = W(k) / 2;
      [
        [-h / 3, null, 1.6],
        [h / 3, "16 12", 1.3]
      ].forEach(([o, dash, sw]) =>
        ln(s, P0[0] + n[0] * o, P0[1] + n[1] * o, P1[0] + n[0] * o, P1[1] + n[1] * o, { stroke: GREY, sw, dash })
      );
    } else if (OPP[e] === x) ln(s, A[0], A[1], B[0], B[1], { stroke: GREY, sw: 1.1, dash: "8 7" });
    else {
      const a = E.arcOf(t, e, x);
      el(
        "path",
        {
          d: `M${A[0]} ${A[1]} A${a.R} ${a.R} 0 0 ${a.da > 0 ? 1 : 0} ${B[0]} ${B[1]}`,
          fill: "none",
          stroke: GREY,
          "stroke-width": 1.1,
          "stroke-dasharray": "8 7"
        },
        s
      );
    }
  });
  if (o.felder) m.felder.forEach(f => ln(s, f[0][0], f[0][1], f[1][0], f[1][1], { sw: 0.9, stroke: "#777" }));
  if (o.ring)
    m.circles
      .filter(k => k.kind === "ring")
      .forEach(k => {
        for (let a = 0; a < 360; a += 30) {
          const r0 = RING_R - W("kreisel") / 2,
            r1 = k.r,
            q = (a * Math.PI) / 180;
          ln(s, k.x + Math.cos(q) * r0, k.y + Math.sin(q) * r0, k.x + Math.cos(q) * r1, k.y + Math.sin(q) * r1, {
            sw: 0.9,
            stroke: "#777"
          });
        }
      });
  // 6 Zeichen auf der Strasse
  m.marks.forEach(k => {
    if (k.kind === "stop") {
      ln(s, k.p[0][0], k.p[0][1], k.p[1][0], k.p[1][1], { sw: 3.2 });
    } else if (k.kind === "warte") ln(s, k.p[0][0], k.p[0][1], k.p[1][0], k.p[1][1], { sw: 2, dash: "4 3" });
    else if (k.kind === "bus" || k.kind === "velo") ln(s, k.p[0][0], k.p[0][1], k.p[1][0], k.p[1][1], { sw: 1.4 });
    else if (k.kind === "bustext" || k.kind === "velotext")
      txt(s, k.at[0], k.at[1] + 5, k.kind === "bustext" ? "BUS" : "VELO", { size: k.kind === "bustext" ? 15 : 9, bold: 1, fill: "#999" });
    else if (k.kind === "insel") {
      el("polygon", { points: pts(k.poly), fill: "#fff", stroke: INK, "stroke-width": 1.2 }, s);
    } else if (k.kind === "eng") {
      el("polygon", { points: pts(k.poly), fill: "#c9a77a", stroke: INK, "stroke-width": 1.2 }, s);
      const q = k.poly;
      P.tree(s, (q[1][0] + q[2][0]) / 2, (q[1][1] + q[2][1]) / 2, 0.45, 1);
    } else if (k.kind === "tunnelfl") el("polygon", { points: pts(k.poly), fill: "#7a7a7a", opacity: 0.45 }, s);
    else if (k.kind === "tunnel") ln(s, k.p[0][0], k.p[0][1], k.p[1][0], k.p[1][1], { sw: 4, stroke: "#3a3a3a" });
    else if (k.kind === "zebra") el("polygon", { points: pts(k.poly), fill: "#fff", stroke: INK, "stroke-width": 0.6 }, s);
  });
  if (o.fuss) o.fuss(s, "zebra");
  // Brückengeländer
  T.forEach(t => {
    if (t.type !== "strasse" || t.kind !== "brücke") return;
    const { a, n } = E.axisOf(t),
      c = E.center(t),
      h = W("brücke") / 2 + 4;
    [-1, 1].forEach(sg =>
      ln(
        s,
        c[0] - a[0] * 75 + n[0] * h * sg,
        c[1] - a[1] * 75 + n[1] * h * sg,
        c[0] + a[0] * 75 + n[0] * h * sg,
        c[1] + a[1] * 75 + n[1] * h * sg,
        { sw: 2.6 }
      )
    );
  });
  // 7 Gleise
  m.rails.forEach(r => {
    for (let i = 0; i < r.length; i++) {
      if (i % 1) continue;
      const [x, y, tx, ty] = r[i];
      ln(s, x + ty * 13, y - tx * 13, x - ty * 13, y + tx * 13, { stroke: "#8a6a4a", sw: 2.6 });
    }
    [-8.25, 8.25].forEach(q =>
      el(
        "polyline",
        { points: pts(r.map(([x, y, tx, ty]) => [x - ty * q, y + tx * q])), fill: "none", stroke: INK, "stroke-width": 1.6 },
        s
      )
    );
  });
  m.marks.filter(k => k.kind === "schiene").forEach(k => ln(s, k.p[0][0], k.p[0][1], k.p[1][0], k.p[1][1], { sw: 1.6 }));
  T.forEach(t => {
    if (t.type !== "strasse" || !t.rail) return;
    const c = E.center(t),
      ra = UV[t.rail[1]],
      rn = [-ra[1], ra[0]],
      h = W(E.armKind(t, t.arms[0])) / 2;
    el(
      "polygon",
      {
        points: pts([
          [c[0] - rn[0] * 30 - ra[0] * h, c[1] - rn[1] * 30 - ra[1] * h],
          [c[0] + rn[0] * 30 - ra[0] * h, c[1] + rn[1] * 30 - ra[1] * h],
          [c[0] + rn[0] * 30 + ra[0] * h, c[1] + rn[1] * 30 + ra[1] * h],
          [c[0] - rn[0] * 30 + ra[0] * h, c[1] - rn[1] * 30 + ra[1] * h]
        ]),
        fill: "#e33",
        opacity: 0.14
      },
      s
    );
    const { a, n } = E.axisOf(t);
    [-1, 1].forEach(sg => {
      const p0 = [c[0] + a[0] * 40 * sg, c[1] + a[1] * 40 * sg];
      ln(s, p0[0], p0[1], p0[0] + n[0] * (h + 6) * sg, p0[1] + n[1] * (h + 6) * sg, { stroke: "#e33", sw: 3 });
    });
  });
  T.forEach(t => {
    if (t.type !== "gleis" || !t.station) return;
    const c = E.center(t),
      [e, x] = t.arms,
      ax = UV[x],
      n = [-ax[1], ax[0]],
      ang = (Math.atan2(ax[1], ax[0]) * 180) / Math.PI;
    const g = el("g", { transform: `translate(${c[0] + n[0] * 34} ${c[1] + n[1] * 34}) rotate(${ang})` }, s);
    el("rect", { x: -60, y: -9, width: 120, height: 18, rx: 2, fill: "#ddd", stroke: INK, "stroke-width": 1 }, g);
    if (o.orte !== false) txt(s, c[0] + n[0] * 62, c[1] + n[1] * 62 + fs * 0.35, "Bahnhof " + t.station, { size: fs * 0.8, halo: 4 });
  });
  // 8 Orte und Haltestellen
  if (o.orte !== false) {
    const halt = {};
    Object.values(L.places).forEach(p => {
      if (p.kind === "halt") (halt[p.x + "," + p.y] = halt[p.x + "," + p.y] || []).push(p);
    });
    Object.entries(halt).forEach(([k, list]) => {
      const t = L.tiles[k],
        c = E.center(t),
        { n } = E.axisOf(t),
        h = W(E.armKind(t, t.arms[0])) / 2 + (t.bus ? 32 : 0) + 14,
        ortN = Object.values(L.places).some(p => p.kind !== "halt" && p.x === t.x && p.y === t.y && p.side && p.side[0] === "N"),
        sg = (n[1] >= 0 ? 1 : -1) * (ortN ? 1 : -1);
      const x = c[0] + n[0] * h * sg,
        y = c[1] + n[1] * h * sg;
      el("rect", { x: x - 13, y: y - 13, width: 26, height: 26, rx: 3, fill: P.C.yel, stroke: INK, "stroke-width": 1.4 }, s);
      txt(s, x, y + 7, "H", { size: 19, cls: "num", bold: 1 });
      txt(s, x + 18, y + 6, [...new Set(list.map(p => p.line))].join(" + "), {
        size: fs * 0.75,
        bold: 1,
        cls: "num",
        anchor: "start",
        halo: 3
      });
    });
    m.places
      .filter(p => p.kind === "ort")
      .forEach(p => {
        P.roofTop(s, p.x - 14, p.y - 30, 28, 20, "#e9a089");
        txt(s, p.x, p.y + fs * 0.55, p.name, { size: fs, halo: 5 });
      });
    lots.forEach(t => {
      if (Object.values(L.places).some(p => p.name === "Parkplatz")) return;
      const c = E.center(t);
      txt(s, c[0], c[1] - 44, "Parkplatz", { size: fs, halo: 5 });
    });
  }
  return m;
}
export function spitze(s, x, y, ang, col = INK, k = 7) {
  el("path", { d: `M0 0 L${-k * 1.6} ${-k} L${-k * 1.6} ${k} Z`, transform: `translate(${x} ${y}) rotate(${ang})`, fill: col }, s);
}
export function bbox(L, pad = 6) {
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9;
  Object.values(L.tiles).forEach(t => {
    const c = E.center(t);
    x0 = Math.min(x0, c[0] - 75);
    x1 = Math.max(x1, c[0] + 75);
    y0 = Math.min(y0, c[1] - HR);
    y1 = Math.max(y1, c[1] + HR);
  });
  return [x0 - pad, y0 - pad, x1 - x0 + 2 * pad, y1 - y0 + 2 * pad];
}
