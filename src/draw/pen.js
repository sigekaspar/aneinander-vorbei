/* Zeichenstift im Stil D: exakte schwarze Konturen, Filzstift-Schraffur leicht daneben,
   weisse Flächen. Alles in Millimetern (H0, 1:87). */
import rough from "roughjs";
import { flugzeugOben } from "./flugzeuge.js";
import { schiffOben } from "./fahrzeuge-form.js";
import { TYP as FTYP } from "../engine/flug.js";

export const NS = "http://www.w3.org/2000/svg";
export const INK = "#1d1d1d";
export const ROAD = "#eeeeee";
export const PCOL = ["#ff5a4e", "#3aa0ff", "#ff9a3a", "#a777ff", "#41c46a", "#e7b416"];
export const NPC = "#ffffff";
export const C = {
  red: "#ff5a4e",
  blue: "#3aa0ff",
  yel: "#ffd23a",
  grn: "#41c46a",
  pur: "#a777ff",
  org: "#ff9a3a",
  roof: "#ff5a4e",
  wall: "#ffe9a8",
  water: "#8fd0ff",
  brown: "#8a5a2b",
  glass: "#e8f4ff",
  light: "#fff3a0",
  tail: "#d8382c"
};

export function el(t, a, p) {
  const e = document.createElementNS(NS, t);
  for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]);
  if (p) p.appendChild(e);
  return e;
}
export function txt(p, x, y, s, o = {}) {
  const e = el(
    "text",
    {
      x,
      y,
      "font-size": o.size || 11,
      "text-anchor": o.anchor || "middle",
      fill: o.fill || INK,
      class: o.cls || "hand",
      "font-weight": o.bold ? 700 : null,
      stroke: o.halo ? "#fff" : null,
      "stroke-width": o.halo ? o.halo : null,
      "paint-order": o.halo ? "stroke" : null,
      transform: o.rot ? `rotate(${o.rot} ${x} ${y})` : null
    },
    p
  );
  e.textContent = s;
  return e;
}

let RC = null,
  seedN = 1;
export function pen(svg) {
  RC = rough.svg(svg);
  seedN = 1;
  return RC;
}
const sd = () => seedN++;
/* Ist der Filzstift für dieses Bild bereit? (pen(svg) wurde aufgerufen) */
export const hatchBereit = () => !!RC;
const add = (p, n) => {
  p.appendChild(n);
  return n;
};

/* Filzstift-Füllung: Schraffur in Farbe, leicht verschoben, darüber exakte Kontur */
export function hatch(p, kind, args, col, o = {}) {
  const f = RC[kind](...args, {
    roughness: o.rough ?? 0.3,
    bowing: 0.3,
    stroke: "none",
    fill: col,
    fillStyle: "hachure",
    hachureGap: o.gap ?? 2.2,
    fillWeight: o.fw ?? 2.4,
    hachureAngle: o.ang ?? -40,
    seed: o.seed ?? sd()
  });
  if (o.off !== 0) f.setAttribute("transform", `translate(${o.off ?? 1.2} ${(o.off ?? 1.2) * 0.7})`);
  f.setAttribute("opacity", o.op ?? ".9");
  return add(p, f);
}
export function outline(p, kind, args, o = {}) {
  return add(
    p,
    RC[kind](...args, {
      roughness: o.rough ?? 0.3,
      bowing: 0.3,
      stroke: o.stroke || INK,
      strokeWidth: o.sw ?? 1.4,
      seed: sd(),
      fill: o.fill,
      fillStyle: o.fill ? "solid" : undefined
    })
  );
}
export function shape(p, kind, args, col, o = {}) {
  if (col) hatch(p, kind, args, col, o);
  return outline(p, kind, args, o);
}
export function line(p, a, b, c, d, o = {}) {
  return el(
    "line",
    {
      x1: a,
      y1: b,
      x2: c,
      y2: d,
      stroke: o.stroke || INK,
      "stroke-width": o.sw ?? 1.4,
      "stroke-linecap": "round",
      "stroke-dasharray": o.dash
    },
    p
  );
}

/* ---------- Fahrzeuge von oben ----------
   Ursprung = Mitte, Fahrtrichtung = +x. l = halbe Länge, w = halbe Breite. */
function wheels(g, l, w, xs, len) {
  xs.forEach(x =>
    [-1, 1].forEach(s =>
      el("rect", { x: x - len / 2, y: s * w - 1.6 + (s < 0 ? -0.6 : 0.6), width: len, height: 3.2, rx: 0.8, fill: "#2a2a2a" }, g)
    )
  );
}
function body(g, d, col, outline) {
  const f = RC.path(d, {
    roughness: 0.25,
    bowing: 0.2,
    stroke: "none",
    fill: col,
    fillStyle: "hachure",
    hachureGap: 2,
    fillWeight: 2.4,
    hachureAngle: -40,
    seed: sd()
  });
  f.setAttribute("transform", "translate(1 .7)");
  f.setAttribute("opacity", ".9");
  g.appendChild(f);
  el("path", { d: outline || d, fill: "none", stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }, g);
}
const glass = (g, d, sw = 0.9) => el("path", { d, fill: C.glass, stroke: INK, "stroke-width": sw, "stroke-linejoin": "round" }, g);
const rr = (l, w, r1, r2) =>
  `M${-l} ${-w + r2} Q${-l} ${-w} ${-l + r2} ${-w} H${l - r1} Q${l} ${-w} ${l} ${-w + r1} V${w - r1} Q${l} ${w} ${l - r1} ${w} H${-l + r2} Q${-l} ${w} ${-l} ${w - r2} Z`;

function carTop(g, l, w, col, o = {}) {
  wheels(g, l, w, [l * 0.56, -l * 0.6], l * 0.3);
  body(
    g,
    `M${-l} ${-w + 3} Q${-l} ${-w} ${-l + 4} ${-w} H${l - 8} Q${l - 0.6} ${-w + 0.6} ${l} ${-w + 5} V${w - 5} Q${l - 0.6} ${w - 0.6} ${l - 8} ${w} H${-l + 4} Q${-l} ${w} ${-l} ${w - 3} Z`,
    col
  );
  line(g, l * 0.5, -w * 0.6, l - 2.5, -w * 0.48, { sw: 0.6 });
  line(g, l * 0.5, w * 0.6, l - 2.5, w * 0.48, { sw: 0.6 });
  glass(g, `M${l * 0.46} ${-w * 0.78} Q${l * 0.52} 0 ${l * 0.46} ${w * 0.78} L${l * 0.2} ${w * 0.66} L${l * 0.2} ${-w * 0.66} Z`);
  el("rect", { x: -l * 0.4, y: -w * 0.66, width: l * 0.6, height: w * 1.32, rx: 1.5, fill: "none", stroke: INK, "stroke-width": 0.8 }, g);
  glass(g, `M${-l * 0.4} ${-w * 0.66} L${-l * 0.62} ${-w * 0.74} Q${-l * 0.67} 0 ${-l * 0.62} ${w * 0.74} L${-l * 0.4} ${w * 0.66} Z`);
  [-1, 1].forEach(s => {
    line(g, l * 0.18, s * w * 0.86, -l * 0.38, s * w * 0.86, { sw: 1.6, stroke: "#9cc8ee" });
    el(
      "path",
      {
        d: `M${l * 0.4} ${s * w} L${l * 0.34} ${s * (w + 3)} L${l * 0.28} ${s * w} Z`,
        fill: o.mirror || col,
        stroke: INK,
        "stroke-width": 0.7
      },
      g
    );
    el(
      "rect",
      { x: l - 3.6, y: s > 0 ? w - 5 : -w + 1.6, width: 2.6, height: 3.4, rx: 0.6, fill: C.light, stroke: INK, "stroke-width": 0.5 },
      g
    );
    el(
      "rect",
      { x: -l + 0.6, y: s > 0 ? w - 5 : -w + 1.6, width: 2, height: 3.4, rx: 0.5, fill: C.tail, stroke: INK, "stroke-width": 0.5 },
      g
    );
  });
}
function vanTop(g, l, w, col, o = {}) {
  wheels(g, l, w, [l * 0.6, -l * 0.6], l * 0.26);
  body(g, rr(l, w, 5, 2.5), col);
  glass(g, `M${l * 0.78} ${-w * 0.82} Q${l * 0.84} 0 ${l * 0.78} ${w * 0.82} L${l * 0.6} ${w * 0.74} L${l * 0.6} ${-w * 0.74} Z`);
  el(
    "rect",
    { x: -l * 0.92, y: -w * 0.8, width: l * 1.5, height: w * 1.6, rx: 1.5, fill: o.roof || "none", stroke: INK, "stroke-width": 0.8 },
    g
  );
  [-1, 1].forEach(s =>
    el(
      "path",
      { d: `M${l * 0.7} ${s * w} L${l * 0.64} ${s * (w + 3)} L${l * 0.58} ${s * w} Z`, fill: col, stroke: INK, "stroke-width": 0.7 },
      g
    )
  );
}
function truckTop(g, l, w, col) {
  wheels(g, l, w, [l * 0.7, -l * 0.35, -l * 0.62], l * 0.14);
  el("rect", { x: -l, y: -w, width: l * 1.56, height: w * 2, rx: 1.4, fill: "#fff", stroke: INK, "stroke-width": 1.3 }, g);
  for (let x = -l + 8; x < l * 0.52; x += 9) line(g, x, -w + 1, x, w - 1, { sw: 0.5 });
  body(g, `M${l * 0.6} ${-w} H${l - 4} Q${l} ${-w} ${l} ${-w + 4} V${w - 4} Q${l} ${w} ${l - 4} ${w} H${l * 0.6} Z`, col);
  glass(g, `M${l - 3.2} ${-w * 0.82} V${w * 0.82}`, 1.6);
}
function busTop(g, l, w, col, o = {}) {
  wheels(g, l, w, o.axles || [l * 0.66, -l * 0.5], l * 0.1);
  body(g, rr(l, w, 3, 2.4), col);
  el("rect", { x: l - 4.4, y: -w + 1.6, width: 3.4, height: w * 2 - 3.2, rx: 1, fill: C.glass, stroke: INK, "stroke-width": 0.8 }, g);
  for (let x = -l + 4; x < l - 14; x += 12)
    [-1, 1].forEach(s =>
      el("rect", { x, y: s < 0 ? -w + 0.9 : w - 3.3, width: 9.5, height: 2.4, rx: 0.6, fill: C.glass, stroke: INK, "stroke-width": 0.5 }, g)
    );
  el(
    "rect",
    { x: -l * 0.22, y: -w * 0.42, width: l * 0.36, height: w * 0.84, rx: 1.2, fill: "#f6f6f6", stroke: INK, "stroke-width": 0.7 },
    g
  );
  [l * 0.52, -l * 0.12].forEach(x => line(g, x, w + 0.2, x + 9, w + 0.2, { sw: 1.8 }));
}
function tramTop(g, l, w, col) {
  const seg = (l * 2) / 3;
  for (let k = 0; k < 3; k++) {
    const x0 = -l + k * seg;
    body(g, `M${x0 + 1} ${-w} H${x0 + seg - 1} V${w} H${x0 + 1} Z`, col);
    for (let x = x0 + 5; x < x0 + seg - 8; x += 12)
      [-1, 1].forEach(s =>
        el(
          "rect",
          { x, y: s < 0 ? -w + 0.9 : w - 3.3, width: 9.5, height: 2.4, rx: 0.6, fill: C.glass, stroke: INK, "stroke-width": 0.5 },
          g
        )
      );
    if (k) el("rect", { x: x0 - 2, y: -w + 2, width: 4, height: w * 2 - 4, fill: "#3a3a3a" }, g);
  }
  [-l + 1.2, l - 4.2].forEach(x =>
    el("rect", { x, y: -w + 1.6, width: 3, height: w * 2 - 3.2, rx: 1, fill: C.glass, stroke: INK, "stroke-width": 0.8 }, g)
  );
  line(g, -l * 0.2, -w * 0.3, l * 0.2, w * 0.3, { sw: 0.8 });
  line(g, -l * 0.2, w * 0.3, l * 0.2, -w * 0.3, { sw: 0.8 });
}
function bikeTop(g, l, w, col, kind) {
  line(g, -l + 3, 0, l - 2, 0, { sw: 2.4 });
  line(g, l - 5, -w * 0.9, l - 5, w * 0.9, { sw: 1.4 });
  if (kind !== "velo") el("ellipse", { cx: -1, cy: 0, rx: l * 0.42, ry: w * 0.55, fill: "#fff", stroke: INK, "stroke-width": 0.9 }, g);
  const f = RC.ellipse(-1, 0, kind === "velo" ? 9 : 10, kind === "velo" ? 8 : 9, {
    roughness: 0.2,
    stroke: "none",
    fill: col,
    fillStyle: "hachure",
    hachureGap: 1.6,
    fillWeight: 1.8,
    seed: sd()
  });
  g.appendChild(f);
  el("circle", { cx: 0, cy: 0, r: 2.8, fill: "#f2c9a0", stroke: INK, "stroke-width": 0.7 }, g);
  if (kind === "pizza") {
    el("rect", { x: -l + 0.5, y: -w * 0.7, width: 8, height: w * 1.4, rx: 1, fill: C.yel, stroke: INK, "stroke-width": 0.8 }, g);
    el("circle", { cx: -l + 4.5, cy: 0, r: 2, fill: C.tail }, g);
  }
}
/* Ein Fahrzeug als <g>, einmal gebaut. key: Fahrzeugart aus VT. */
export function vehicleTop(parent, key, L, Wd, col, o = {}) {
  const g = el("g", { class: "veh" }, parent),
    l = L / 2,
    w = Wd / 2;
  /* Alles zusammen: Flugzeug und Schiff wie in der Luft- und Wasserwelt gezeichnet */
  if (key === "flugzeug") {
    const k = L / FTYP.A320.l;
    flugzeugOben(el("g", { transform: `scale(${k.toFixed(3)})` }, g), FTYP.A320, col);
  } else if (key === "schiff") schiffOben(g, "Passagierschiff", L, Wd, col);
  else if (key === "zug") zugTop(g, l, w, col);
  else if (key === "auto") carTop(g, l, w, col);
  else if (key === "polizei") {
    carTop(g, l, w, "#ffffff", { mirror: "#ffffff" });
    el("rect", { x: -l + 4, y: -w + 0.4, width: L - 10, height: 2, fill: "#2f6fd8" }, g);
    el("rect", { x: -l + 4, y: w - 2.4, width: L - 10, height: 2, fill: "#2f6fd8" }, g);
    el(
      "rect",
      { x: -l * 0.15, y: -w * 0.55, width: 4, height: w * 1.1, rx: 1, fill: "#3a7bff", stroke: INK, "stroke-width": 0.6, class: "blau" },
      g
    );
  } else if (key === "ambulanz") {
    vanTop(g, l, w, "#ffffff", { roof: "#ffffff" });
    el("path", { d: "M-6 -2 h4 v-4 h4 v4 h4 v4 h-4 v4 h-4 v-4 h-4 z", fill: C.tail }, g);
    el(
      "rect",
      { x: l * 0.44, y: -w * 0.6, width: 3.6, height: w * 1.2, rx: 1, fill: "#3a7bff", stroke: INK, "stroke-width": 0.6, class: "blau" },
      g
    );
  } else if (key === "feuerwehr") {
    vanTop(g, l, w, "#e5372a", { roof: "#f4f4f4" });
    line(g, -l + 6, -4, l * 0.4, -4, { sw: 0.9 });
    line(g, -l + 6, 4, l * 0.4, 4, { sw: 0.9 });
    for (let x = -l + 9; x < l * 0.4; x += 6) line(g, x, -4, x, 4, { sw: 0.6 });
    el(
      "rect",
      { x: l * 0.5, y: -w * 0.6, width: 3.6, height: w * 1.2, rx: 1, fill: "#3a7bff", stroke: INK, "stroke-width": 0.6, class: "blau" },
      g
    );
  } else if (key === "kleinbus") {
    vanTop(g, l, w, col, { roof: "#ffffff" });
    for (let x = -l * 0.85; x < l * 0.45; x += 9)
      [-1, 1].forEach(s =>
        el("rect", { x, y: s < 0 ? -w + 0.6 : w - 2.6, width: 6.5, height: 2, rx: 0.5, fill: C.glass, stroke: INK, "stroke-width": 0.4 }, g)
      );
  } else if (key === "neunplätzer") {
    vanTop(g, l, w, col);
    [-1, 1].forEach(s => line(g, -l * 0.8, s * w * 0.55, l * 0.45, s * w * 0.55, { sw: 0.9 }));
    [-l * 0.5, -l * 0.05].forEach(x => line(g, x, -w * 0.55, x, w * 0.55, { sw: 0.6 }));
  } else if (key === "traktor") {
    /* grosse Räder hinten, kleine vorne, schmale Haube, Kabine */
    [-1, 1].forEach(q => {
      el("rect", { x: -l, y: q < 0 ? -w : w - 7, width: 23, height: 7, rx: 2.5, fill: "#3a3a3a", stroke: INK, "stroke-width": 0.8 }, g);
      el(
        "rect",
        { x: l - 15, y: q < 0 ? -w + 1 : w - 6, width: 12, height: 5, rx: 2, fill: "#3a3a3a", stroke: INK, "stroke-width": 0.7 },
        g
      );
    });
    body(g, "M" + (-l + 3) + " " + -w * 0.42 + " H" + l + " V" + w * 0.42 + " H" + (-l + 3) + " Z", col);
    line(g, l * 0.35, -w * 0.42, l * 0.35, w * 0.42, { sw: 0.8 });
    el("rect", { x: -l + 5, y: -w * 0.58, width: 20, height: w * 1.16, rx: 2, fill: "#ffffff", stroke: INK, "stroke-width": 1 }, g);
    el("rect", { x: -l + 21, y: -w * 0.5, width: 3.5, height: w, rx: 1, fill: C.glass, stroke: INK, "stroke-width": 0.6 }, g);
  } else if (key === "lastwagen") truckTop(g, l, w, col);
  else if (key === "bus") busTop(g, l, w, col, o.axles === 3 ? { axles: [l * 0.64, -l * 0.44, -l * 0.72] } : {});
  else if (key === "gelenkbus") {
    busTop(g, l, w, col, { axles: [l * 0.78, l * 0.02, -l * 0.7] });
    el("rect", { x: l * 0.08, y: -w, width: 5, height: w * 2, fill: "#3a3a3a" }, g);
  } else if (key === "tram") tramTop(g, l, w, col);
  else if (key === "seg") {
    const iF = !!(o.inner && o.inner[0]),
      iB = !!(o.inner && o.inner[1]),
      r1 = o.first ? 3 : iF ? 0 : 1,
      r2 = o.last ? 3 : iB ? 0 : 1;
    if (!iF && !iB) body(g, rr(l, w, r1, r2), col);
    else {
      /* Stück innerhalb eines Gelenkbus-Teils: an der inneren Seite offen, so sieht der Teil wie ein Stück aus */
      const op =
        `M${-l + (iB ? 0 : r2)} ${-w} H${l - (iF ? 0 : r1)}` +
        (iF ? ` M${l} ${w}` : ` Q${l} ${-w} ${l} ${-w + r1} V${w - r1} Q${l} ${w} ${l - r1} ${w}`) +
        ` H${-l + (iB ? 0 : r2)}` +
        (iB ? "" : ` Q${-l} ${w} ${-l} ${w - r2} V${-w + r2} Q${-l} ${-w} ${-l + r2} ${-w}`);
      body(g, rr(l, w, r1, r2), col, op);
    }
    for (let x = -l + 4; x < l - (o.first ? 10 : 6); x += 12)
      [-1, 1].forEach(s =>
        el(
          "rect",
          { x, y: s < 0 ? -w + 0.9 : w - 3.3, width: 9.5, height: 2.4, rx: 0.6, fill: C.glass, stroke: INK, "stroke-width": 0.5 },
          g
        )
      );
    if (o.first)
      el("rect", { x: l - 4.4, y: -w + 1.6, width: 3.4, height: w * 2 - 3.2, rx: 1, fill: C.glass, stroke: INK, "stroke-width": 0.8 }, g);
    if (o.last && o.cab2)
      el("rect", { x: -l + 1, y: -w + 1.6, width: 3.4, height: w * 2 - 3.2, rx: 1, fill: C.glass, stroke: INK, "stroke-width": 0.8 }, g);
  } else bikeTop(g, l, w, col, key);
  if (o.line) {
    const t = txt(g, key === "tram" ? -l + 22 : l - 16, 3.6, o.line, { size: 10, halo: 2.4 });
    t.dataset.line = "1";
  }
  if (o.person && (key === "polizei" || key === "ambulanz" || key === "feuerwehr"))
    el("circle", { cx: -l * 0.6, cy: 0, r: 3.2, fill: o.person, stroke: INK, "stroke-width": 0.7 }, g);
  return g;
}
/* Umriss gestrichelt (Plan) */
export function ghost(parent, L, Wd, col) {
  return el(
    "rect",
    { x: -L / 2, y: -Wd / 2, width: L, height: Wd, rx: 3, fill: "none", stroke: col, "stroke-width": 1, "stroke-dasharray": "3 2.5" },
    parent
  );
}

/* ---------- Welt ---------- */
export function tree(p, x, y, s = 1, kind = 0) {
  if (kind === 1) {
    const pts = [];
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2,
        r = (k % 2 ? 7 : 12) * s;
      pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
    }
    shape(p, "polygon", [pts], "#2e8b4a", { sw: 1.1, rough: 0.6 });
  } else {
    shape(p, "circle", [x, y, 22 * s], C.grn, { sw: 1.1, rough: 0.7 });
    outline(p, "circle", [x + 1.5, y - 1, 7 * s], { sw: 0.7, rough: 0.6 });
  }
}
export function roofTop(p, x, y, w, h, col = C.roof) {
  shape(p, "rectangle", [x, y, w, h], col, { sw: 1.2 });
  const m = Math.min(w, h) / 2;
  const a = [x + m, y + h / 2],
    b = [x + w - m, y + h / 2];
  if (w >= h) {
    line(p, a[0], a[1], b[0], b[1], { sw: 1 });
    [
      [x, y, a],
      [x, y + h, a],
      [x + w, y, b],
      [x + w, y + h, b]
    ].forEach(([px, py, q]) => line(p, px, py, q[0], q[1], { sw: 0.8 }));
  } else {
    const c = [x + w / 2, y + m],
      d = [x + w / 2, y + h - m];
    line(p, c[0], c[1], d[0], d[1], { sw: 1 });
    [
      [x, y, c],
      [x + w, y, c],
      [x, y + h, d],
      [x + w, y + h, d]
    ].forEach(([px, py, q]) => line(p, px, py, q[0], q[1], { sw: 0.8 }));
  }
}
/* Ort von oben, Box 100 × 60 ab (x,y), up: Strasse oberhalb */
export function place(p, kind, x, y, up) {
  const near = up ? y : y + 60;
  if (kind === "bahnhof") {
    const ty = up ? y + 50 : y + 6;
    [ty, ty + 5].forEach(r => line(p, x, r, x + 100, r, { sw: 1 }));
    for (let k = 2; k < 100; k += 4) line(p, x + k, ty - 1.5, x + k, ty + 6.5, { sw: 0.4 });
    roofTop(p, x + 10, up ? y + 12 : y + 20, 80, 24, "#c9c9c9");
  } else if (kind === "laden") {
    const by = up ? y + 12 : y + 6;
    el("rect", { x: x + 14, y: by, width: 72, height: 40, fill: "#fff", stroke: INK, "stroke-width": 1.2 }, p);
    hatch(p, "rectangle", [x + 14, up ? by - 7 : by + 40, 72, 7], C.red, { ang: 90, gap: 2.4 });
    outline(p, "rectangle", [x + 14, up ? by - 7 : by + 40, 72, 7], { sw: 1 });
    txt(p, x + 50, by + 24, "Lädeli", { size: 10 });
  } else if (kind === "schule") {
    const by = y + 4;
    const pts = [
      [x + 4, by],
      [x + 64, by],
      [x + 64, by + 18],
      [x + 26, by + 18],
      [x + 26, by + 52],
      [x + 4, by + 52]
    ];
    shape(p, "polygon", [pts], "#c9c9c9", { sw: 1.2 });
    el("rect", { x: x + 34, y: by + 24, width: 62, height: 30, fill: "none", stroke: INK, "stroke-width": 0.8 }, p);
    el("circle", { cx: x + 65, cy: by + 39, r: 5, fill: "none", stroke: INK, "stroke-width": 0.7 }, p);
  } else if (kind === "sport") {
    el("rect", { x: x + 4, y: y + 6, width: 92, height: 48, fill: "#fff", stroke: INK, "stroke-width": 1.2 }, p);
    line(p, x + 50, y + 6, x + 50, y + 54, { sw: 0.8 });
    el("circle", { cx: x + 50, cy: y + 30, r: 8, fill: "none", stroke: INK, "stroke-width": 0.8 }, p);
    [x + 4, x + 84].forEach(a => el("rect", { x: a, y: y + 20, width: 12, height: 20, fill: "none", stroke: INK, "stroke-width": 0.8 }, p));
  } else if (kind === "bau") {
    el(
      "rect",
      { x: x + 30, y: y + 10, width: 50, height: 40, fill: "#fff", stroke: INK, "stroke-width": 1.1, "stroke-dasharray": "4 3" },
      p
    );
    line(p, x + 14, y + 30, x + 96, y + 30, { sw: 1.6 });
    el("rect", { x: x + 10, y: y + 26, width: 8, height: 8, fill: INK }, p);
    [
      [26, 52],
      [33, 55],
      [40, 52]
    ].forEach(([a, b]) => el("circle", { cx: x + a, cy: y + b, r: 2.4, fill: C.org, stroke: INK, "stroke-width": 0.5 }, p));
  } else if (kind === "kies") {
    [
      [26, 30, 18],
      [62, 24, 15],
      [80, 44, 10]
    ].forEach(([a, b, r]) => {
      hatch(p, "circle", [x + a, y + b, r * 2], "#c9b28a", {});
      el("circle", { cx: x + a, cy: y + b, r, fill: "none", stroke: INK, "stroke-width": 1 }, p);
    });
  } else if (kind === "spital") {
    el("rect", { x: x + 8, y: y + 6, width: 84, height: 48, fill: "#fff", stroke: INK, "stroke-width": 1.2 }, p);
    el("circle", { cx: x + 30, cy: y + 30, r: 12, fill: "none", stroke: INK, "stroke-width": 1 }, p);
    txt(p, x + 30, y + 35, "H", { size: 14 });
    el("path", { d: `M${x + 66} ${y + 20}h6v6h6v6h-6v6h-6v-6h-6v-6h6z`, fill: C.tail }, p);
  } else {
    // Haus, Grosi, Post
    el(
      "rect",
      { x: x + 2, y: y + 2, width: 96, height: 56, fill: "none", stroke: INK, "stroke-width": 0.5, "stroke-dasharray": "1.5 2" },
      p
    );
    const ry = up ? y + 22 : y + 8;
    roofTop(p, x + 24, ry, 52, 30);
    el("rect", { x: x + 62, y: ry + 6, width: 6, height: 6, fill: "#777", stroke: INK, "stroke-width": 0.6 }, p);
    const px = x + 50;
    line(p, px - 3, up ? ry : ry + 30, px - 3, near, { sw: 0.5 });
    line(p, px + 3, up ? ry : ry + 30, px + 3, near, { sw: 0.5 });
    tree(p, x + 12, up ? y + 42 : y + 16, 0.7, 0);
    if (kind === "grosi")
      for (let r = 0; r < 2; r++)
        for (let c = 0; c < 4; c++)
          el("circle", { cx: x + 82 + c * 3.6, cy: (up ? y + 40 : y + 12) + r * 5, r: 1.4, fill: [C.red, C.yel, C.pur][(r + c) % 3] }, p);
    if (kind === "post")
      el("rect", { x: x + 56, y: up ? near + 2 : near - 8, width: 8, height: 6, fill: C.yel, stroke: INK, "stroke-width": 0.6 }, p);
  }
}
export function kindOf(n) {
  n = n.toLowerCase();
  return /bahnhof/.test(n)
    ? "bahnhof"
    : /lädeli|laden|migros|bäck|kiosk|pizzeria/.test(n)
      ? "laden"
      : /schul/.test(n)
        ? "schule"
        : /sport|turn/.test(n)
          ? "sport"
          : /grosi|oma|opa/.test(n)
            ? "grosi"
            : /baustelle|werkhof/.test(n)
              ? "bau"
              : /kies/.test(n)
                ? "kies"
                : /spital/.test(n)
                  ? "spital"
                  : /post/.test(n)
                    ? "post"
                    : "haus";
}
export function speedSign(p, x, y, v) {
  el("circle", { cx: x, cy: y, r: 10, fill: "#fff", stroke: C.tail, "stroke-width": 2.8 }, p);
  txt(p, x, y + 3.8, String(v), { size: 10, cls: "num", bold: 1 });
}

/* ---------- Analoge Uhr (für Kopfzeile und Cockpit) ---------- */
export function clockSvg(r = 40) {
  const s = el("svg", {
    viewBox: `${-r - 2} ${-r - 2} ${2 * r + 4} ${2 * r + 4}`,
    width: 2 * r + 4,
    height: 2 * r + 4,
    role: "img",
    "aria-label": "Uhr"
  });
  el("circle", { r, fill: "#fff", stroke: INK, "stroke-width": 2 }, s);
  for (let k = 0; k < 60; k++) {
    const a = (k / 60) * Math.PI * 2 - Math.PI / 2,
      big = k % 5 === 0;
    line(s, Math.cos(a) * r * (big ? 0.8 : 0.88), Math.sin(a) * r * (big ? 0.8 : 0.88), Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95, {
      sw: big ? 1.6 : 0.6
    });
  }
  for (let k = 1; k <= 12; k++) {
    const a = (k / 12) * Math.PI * 2 - Math.PI / 2;
    txt(s, Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62 + r * 0.1, String(k), { size: r * 0.26, cls: "num", bold: 1 });
  }
  /* Tag oder Nacht: kleine Sonne oder Mond unten im Zifferblatt (die Zeigeruhr kennt nur 12 Stunden) */
  const dn = el("g", { transform: `translate(0 ${r * 0.4})` }, s),
    sun = el("g", {}, dn),
    moon = el("g", {}, dn),
    q = r * 0.17;
  el("circle", { r: q, fill: "#f4c430", stroke: "#c98d00", "stroke-width": 0.6 }, sun);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    el(
      "line",
      {
        x1: Math.cos(a) * q * 1.3,
        y1: Math.sin(a) * q * 1.3,
        x2: Math.cos(a) * q * 1.8,
        y2: Math.sin(a) * q * 1.8,
        stroke: "#e0a800",
        "stroke-width": 0.8,
        "stroke-linecap": "round"
      },
      sun
    );
  }
  el(
    "path",
    {
      d: `M ${q * 0.3} ${-q * 1.4} A ${q * 1.4} ${q * 1.4} 0 1 0 ${q * 0.3} ${q * 1.4} A ${q * 1.05} ${q * 1.05} 0 1 1 ${q * 0.3} ${-q * 1.4} Z`,
      fill: "#5b6c9e"
    },
    moon
  );
  const h = line(s, 0, 0, 0, -r * 0.45, { sw: 3.4 }),
    m = line(s, 0, 0, 0, -r * 0.74, { sw: 2 });
  el("circle", { r: 2.6, fill: C.red }, s);
  s.setTime = min => {
    min = ((Math.round(min) % 1440) + 1440) % 1440;
    const hh = Math.floor(min / 60) % 12,
      h24 = Math.floor(min / 60),
      mm = min % 60,
      day = min >= 6 * 60 && min < 20 * 60;
    h.setAttribute("transform", `rotate(${(hh + mm / 60) * 30})`);
    m.setAttribute("transform", `rotate(${mm * 6})`);
    sun.style.display = day ? "" : "none";
    moon.style.display = day ? "none" : "";
    s.setAttribute(
      "aria-label",
      `Uhr: ${h24}:${String(mm).padStart(2, "0")} (${day ? (h24 < 12 ? "morgens" : h24 < 17 ? "nachmittags" : "abends") : "nachts"})`
    );
  };
  return s;
}
/* Zug von oben (Alles zusammen, Karte unter «Personen und Pläne»): Lok mit runder Nase und zwei Wagen, Fenster, Kupplungen */
function zugTop(g, l, w, col) {
  const n = l > 80 ? 3 : 2,
    gap = 3,
    cl = (2 * l - gap * (n - 1)) / n;
  for (let k = 0; k < n; k++) {
    const x0 = l - k * (cl + gap),
      x1 = x0 - cl,
      r = k === 0 ? w * 0.9 : 2;
    const d =
      k === 0
        ? `M${x1} ${-w} H${x0 - r} Q${x0} ${-w} ${x0} 0 Q${x0} ${w} ${x0 - r} ${w} H${x1} Z`
        : `M${x1 + r} ${-w} H${x0 - r} Q${x0} ${-w} ${x0} ${-w + r} V${w - r} Q${x0} ${w} ${x0 - r} ${w} H${x1 + r} Q${x1} ${w} ${x1} ${w - r} V${-w + r} Q${x1} ${-w} ${x1 + r} ${-w} Z`;
    el("path", { d, fill: col, stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, g);
    el(
      "rect",
      {
        x: x1 + 3,
        y: -w * 0.45,
        width: cl - (k === 0 ? r + 4 : 6),
        height: w * 0.9,
        rx: 1.5,
        fill: "#ffffff",
        opacity: 0.55,
        stroke: INK,
        "stroke-width": 0.5
      },
      g
    );
    if (k === 0)
      el(
        "path",
        { d: `M${x0 - r + 1} ${-w * 0.55} Q${x0 - 2} 0 ${x0 - r + 1} ${w * 0.55}`, fill: "none", stroke: INK, "stroke-width": 0.9 },
        g
      );
    if (k < n - 1) el("line", { x1: x1, y1: 0, x2: x1 - gap, y2: 0, stroke: INK, "stroke-width": 1.4 }, g);
  }
}
