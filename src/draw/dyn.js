/* Hindernisse im Takt zeichnen (Filzstift-Stil): Zebrastreifen, Fussgänger, Felsbrocken, Schiff, offene Klappbrücke */
import { el, txt, INK, C } from "./pen.js";
/* Zebrastreifen quer über die Strasse: Rechteck x0..x1 (entlang), y0..y1 (quer); ns: Strasse läuft senkrecht */
export function zebra(g, x0, y0, x1, y1, ns, farbe = "#fff") {
  const n = 7;
  for (let k = 0; k < n; k++) {
    const f0 = k / n,
      f1 = (k + 0.55) / n;
    if (ns)
      el(
        "rect",
        {
          x: x0 + (x1 - x0) * f0,
          y: y0,
          width: (x1 - x0) * (f1 - f0),
          height: y1 - y0,
          fill: farbe,
          stroke: "#9a9a9a",
          "stroke-width": 0.6
        },
        g
      );
    else
      el(
        "rect",
        {
          x: x0,
          y: y0 + (y1 - y0) * f0,
          width: x1 - x0,
          height: (y1 - y0) * (f1 - f0),
          fill: farbe,
          stroke: "#9a9a9a",
          "stroke-width": 0.6
        },
        g
      );
  }
}
/* Fussgänger von oben: Kopf, Schultern, Schrittbeine */
export function person(g, x, y, ang = 0, col = C.pur) {
  const a = el("g", { transform: `translate(${x} ${y}) rotate(${ang})` }, g);
  el("ellipse", { cx: 0, cy: 0, rx: 4.6, ry: 7.2, fill: col, stroke: INK, "stroke-width": 1 }, a);
  el("path", { d: "M-2 -6 l3 -4 M2 6 l3 4", stroke: INK, "stroke-width": 1.4, fill: "none", "stroke-linecap": "round" }, a);
  el("circle", { cx: 0, cy: 0, r: 3.4, fill: "#f2c9a0", stroke: INK, "stroke-width": 1 }, a);
  return a;
}
/* Felsbrocken mit Staubstrichen in Rollrichtung (dx,dy) */
export function rock(g, x, y, dx = 0, dy = 1) {
  const a = el("g", { transform: `translate(${x} ${y})` }, g);
  [-1, 0, 1].forEach(k =>
    el(
      "path",
      {
        d: `M${-dx * 14 + dy * k * 6} ${-dy * 14 + dx * k * 6} l${-dx * 9} ${-dy * 9}`,
        stroke: "#8a7f72",
        "stroke-width": 1.2,
        "stroke-dasharray": "3 2",
        fill: "none"
      },
      a
    )
  );
  el(
    "path",
    {
      d: "M-13 2 C-14 -8 -6 -14 2 -13 C11 -12 14 -4 13 4 C12 12 3 14 -4 13 C-10 12 -12 8 -13 2 Z",
      fill: "#b7ada0",
      stroke: INK,
      "stroke-width": 1.3
    },
    a
  );
  el("path", { d: "M-6 -5 l5 2 M3 4 l5 -3 M-2 7 l3 1", stroke: INK, "stroke-width": 0.8, fill: "none" }, a);
  return a;
}
/* Schiff von oben, Bug in Fahrtrichtung (ang in Grad) */
export function ship(g, x, y, ang = 90) {
  const a = el("g", { transform: `translate(${x} ${y}) rotate(${ang})` }, g);
  el("path", { d: "M-34 -11 H20 C30 -11 38 -4 40 0 C38 4 30 11 20 11 H-34 Z", fill: "#fff", stroke: INK, "stroke-width": 1.5 }, a);
  el("rect", { x: -26, y: -7, width: 28, height: 14, rx: 2, fill: C.yel, stroke: INK, "stroke-width": 1 }, a);
  [-20, -12, -4].forEach(xx => el("rect", { x: xx, y: -4, width: 5, height: 8, fill: "#bfe2ff", stroke: INK, "stroke-width": 0.6 }, a));
  el("circle", { cx: 12, cy: 0, r: 3, fill: C.red, stroke: INK, "stroke-width": 0.8 }, a);
  el("path", { d: "M-34 -11 l-8 -3 M-34 11 l-8 3", stroke: "#6aa9d8", "stroke-width": 1.2, fill: "none" }, a);
  return a;
}
/* Offene Klappbrücke: Fahrbahn hochgeklappt (zwei Hälften mit Schraffur), Schranken rot-weiss */
export function openBridge(g, x0, y0, x1, y1, ns) {
  const a = el("g", {}, g);
  el("rect", { x: x0, y: y0, width: x1 - x0, height: y1 - y0, fill: "#bfe2ff", stroke: "none" }, a);
  if (ns) {
    const ym = (y0 + y1) / 2;
    [
      [y0, ym - 3],
      [ym + 3, y1]
    ].forEach(([a0, a1]) => {
      el("rect", { x: x0, y: a0, width: x1 - x0, height: a1 - a0, fill: "#e6e1d8", stroke: INK, "stroke-width": 1.2 }, a);
      for (let yy = a0 + 4; yy < a1; yy += 6)
        el("line", { x1: x0 + 2, y1: yy, x2: x1 - 2, y2: yy, stroke: "#9a9080", "stroke-width": 0.7 }, a);
    });
  } else {
    const xm = (x0 + x1) / 2;
    [
      [x0, xm - 3],
      [xm + 3, x1]
    ].forEach(([a0, a1]) => {
      el("rect", { x: a0, y: y0, width: a1 - a0, height: y1 - y0, fill: "#e6e1d8", stroke: INK, "stroke-width": 1.2 }, a);
      for (let xx = a0 + 4; xx < a1; xx += 6)
        el("line", { x1: xx, y1: y0 + 2, x2: xx, y2: y1 - 2, stroke: "#9a9080", "stroke-width": 0.7 }, a);
    });
  }
  return a;
}
export function warnMark(g, x, y, label, red) {
  el("path", { d: `M${x} ${y - 9} l9 15 h-18 Z`, fill: red ? "#e8414f" : "#ffd23a", stroke: INK, "stroke-width": 0.9 }, g);
  txt(g, x, y + 4, "!", { size: 10, fill: red ? "#fff" : INK });
  if (label) txt(g, x, y + 18, label, { size: 10, fill: red ? "#cf2059" : "#b3560e", halo: 2.6, bold: !!red });
}
/* Ampel für beide Richtungen: Haltelinien, rechts davon je ein Kasten mit rotem oder grünem Licht. h: halbe Strassenbreite */
export function ampel(g, cx, cy, h, ns, rot) {
  const a = el("g", { transform: `translate(${cx} ${cy})${ns ? "" : " rotate(90)"}` }, g);
  [0, 180].forEach(w => {
    const b = el("g", { transform: `rotate(${w})` }, a);
    el("path", { d: `M2 20H${h - 2}`, stroke: rot ? "#d33" : "#fff", "stroke-width": 4 }, b);
    el("rect", { x: h + 4, y: 14, width: 11, height: 21, rx: 3, fill: "#3a3a3a", stroke: INK, "stroke-width": 0.8 }, b);
    el("circle", { cx: h + 9.5, cy: 19.5, r: 3.6, fill: rot ? "#f0453a" : "#6b3a37" }, b);
    el("circle", { cx: h + 9.5, cy: 29.5, r: 3.6, fill: rot ? "#2f5a3b" : "#3fd06b" }, b);
  });
  return a;
}
export const DYN_NAME = {
  ampel: "Rot an der Ampel",
  fuss: "der Fussgänger",
  fels: "ein Felsbrocken",
  brücke: "das Schiff (Klappbrücke offen)",
  schiff: "das Schiff"
};

/* Sprechblase über einem Fahrzeug (Draufsicht): x, y = Mitte des Fahrzeugs, w = Fahrzeugbreite */
export function speech(g, x, y, w, text, col) {
  const n = text.length,
    bw = Math.min(170, 14 + n * 5.6),
    bh = 17,
    by = y - w / 2 - bh - 9;
  el(
    "path",
    {
      d: `M${x - bw / 2} ${by} h${bw} v${bh} h${-bw / 2 + 7} l-5 7 l-2 -7 h${-bw / 2 + 0} Z`,
      fill: "#fff",
      stroke: col || INK,
      "stroke-width": 1.4,
      "stroke-linejoin": "round"
    },
    g
  );
  txt(g, x, by + 12.3, n > 30 ? text.slice(0, 29) + "…" : text, { size: 10.5, fill: INK });
}
