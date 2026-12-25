/* Bild der Fussgängerwelt: Quartier von oben und die vier Figuren, im Stil der übrigen Welten (Filzstift). U = Bildpunkte pro Feld */
import { INK, C, el, txt, pen, shape, line, tree, roofTop, hatch } from "./pen.js";

export const U = 20;
const WEG = "#f3efe6";

export function zeichneQuartier(svg, K, farbe) {
  pen(svg);
  const g = el("g", {}, svg),
    R = (x, y, w, h, a) => el("rect", { x: x * U, y: y * U, width: w * U, height: h * U, ...a }, g),
    L = (a, b, c, d, o) => line(g, a * U, b * U, c * U, d * U, o),
    B = K.B,
    H = K.H;
  R(0, 0, B, H, { fill: "#fff" });
  /* Strasse */
  R(0, 15, B, 5, { fill: "#e4e4e4" });
  for (let x = 0.3; x < B; x += 1.6) if (x < 7 || x > 11) L(x, 17.5, x + 0.9, 17.5, { sw: 1.6 });
  /* Begehbare Felder mit feinem Raster: so zählt man die Breite */
  const geh = (x, y) => !"#=x".includes(K.feld(x, y)),
    TON = { S: "#dcdcdc", R: "#ffe9a8", B: "#ffe9a8", N: "#ffe1d6", Z: "none" };
  for (let y = 0; y < H; y++)
    for (let x = 0; x < B; x++) {
      const f = K.feld(x, y);
      if (geh(x, y) && f !== "Z") R(x, y, 1, 1, { fill: TON[f] || WEG, stroke: "#d8d2c4", "stroke-width": 0.6 });
    }
  for (let k = 0; k < 5; k++) R(8.05, 15.12 + k, 2.9, 0.62, { fill: "#ffd23a", stroke: INK, "stroke-width": 0.8 });
  /* Rand um alles Begehbare */
  for (let y = 0; y < H; y++)
    for (let x = 0; x < B; x++) {
      if (!geh(x, y) || K.feld(x, y) === "Z") continue;
      if (y === 0 || !geh(x, y - 1) || K.feld(x, y - 1) === "Z") L(x, y, x + 1, y, { sw: 1.6 });
      if (y === H - 1 || !geh(x, y + 1) || K.feld(x, y + 1) === "Z") L(x, y + 1, x + 1, y + 1, { sw: 1.6 });
      if (x > 0 && !geh(x - 1, y)) L(x, y, x, y + 1, { sw: 1.6 });
      if (x < B - 1 && !geh(x + 1, y)) L(x + 1, y, x + 1, y + 1, { sw: 1.6 });
    }
  /* Treppe, Rampe */
  for (let y = 5; y < 12; y += 0.5) L(1, y, 3, y, { sw: 0.9 });
  txt(g, 3.65 * U, 8.6 * U, "Treppe", { size: 13, rot: 90 });
  txt(g, 14.6 * U, 5.75 * U, "Rampe", { size: 13 });
  /* Bänkli */
  R(12.2, 9.45, 1.6, 0.4, { fill: "#c98f4e", stroke: INK, "stroke-width": 1 });
  txt(g, 13 * U, 9.2 * U, "Bänkli", { size: 11 });
  /* Hauseingänge */
  txt(g, 6 * U, 10.7 * U, "Eingang", { size: 11 });
  txt(g, 5 * U, 24.5 * U, "Eingang", { size: 11 });
  /* Baustelle */
  shape(g, "rectangle", [12 * U + 2, 20 * U + 2, 3 * U - 4, U - 5], C.org, { sw: 1.2 });
  txt(g, 13.5 * U, 20.72 * U, "Baustelle", { size: 11.5, halo: 3 });
  /* Häuser und Grün */
  const haus = (x, y, w, h, col, name, ty) => {
    roofTop(g, x * U + 3, y * U + 3, w * U - 6, h * U - 6, col);
    if (name) txt(g, (x + w / 2) * U, (ty ?? y + h / 2 + 0.25) * U, name, { size: 14, halo: 4 });
  };
  haus(2, 0, 6, 2, "#c9c9c9", "Schulhaus");
  haus(9, 0, 5, 2, C.yel, "Bibliothek");
  haus(15, 0, 5, 2, C.blue, "Kita");
  haus(4.3, 5.2, 3.4, 4.4, C.roof);
  haus(8.2, 8.3, 3.6, 3.5, C.roof);
  haus(14, 10, 2.7, 1.8, C.roof);
  haus(0, 23, 3.9, 2, C.yel, "Post");
  haus(8.8, 23, 4.2, 2, C.roof);
  haus(14.6, 23, 5.4, 2, C.org, "Bäckerei");
  [
    [0.5, 6.3, 0.7, 0],
    [0.5, 9.5, 0.7, 1],
    [19.5, 6, 0.7, 1],
    [19.5, 9, 0.7, 0],
    [12.6, 11, 0.8, 0],
    [15.6, 8.9, 0.7, 1],
    [13.7, 24, 0.7, 0],
    [0.9, 0.9, 0.8, 0]
  ].forEach(([x, y, s, k]) => tree(g, x * U, y * U, s, k));
  /* Fähnchen an den Zielen */
  K.F.forEach((f, i) => {
    const b = f.breit,
      x = (f.ziel[0] + b / 2) * U,
      y = (f.ziel[1] + b / 2) * U;
    el(
      "rect",
      {
        x: f.ziel[0] * U + 2,
        y: f.ziel[1] * U + 2,
        width: b * U - 4,
        height: b * U - 4,
        rx: 4,
        fill: farbe(i),
        "fill-opacity": 0.3,
        stroke: farbe(i),
        "stroke-width": 2
      },
      g
    );
    el(
      "path",
      { d: `M${x - 4} ${y + 8}V${y - 13}l13 5l-13 5`, fill: farbe(i), stroke: INK, "stroke-width": 1.4, "stroke-linejoin": "round" },
      g
    );
  });
  /* graue Autos im Hintergrund */
  const ga = el("g", {}, svg),
    autos = Array.from({ length: 6 }, () => {
      const a = el("g", {}, ga);
      el("rect", { x: -39, y: -16, width: 78, height: 32, rx: 9, fill: "#c4c4c4", stroke: INK, "stroke-width": 1.4 }, a);
      el("rect", { x: -20, y: -12.5, width: 36, height: 25, rx: 5, fill: "#dedede", stroke: INK, "stroke-width": 1 }, a);
      el("path", { d: "M16 -11l8 -2v26l-8 -2z", fill: C.glass, stroke: INK, "stroke-width": 0.9 }, a);
      el("path", { d: "M37 -11v5M37 6v5", stroke: "#e0b400", "stroke-width": 3 }, a);
      return a;
    });
  return { autos };
}

/* Figur von oben, Blick nach rechts, Mitte (0, 0). schritt(s) bewegt Beine oder Räder, s = -1 bis 1 */
export function zeichneFigur(parent, f, col) {
  const g = el("g", {}, parent),
    S = { stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round", "stroke-linecap": "round" },
    mensch = (x, k, haar) => {
      const a = el("g", { transform: `translate(${x} 0) scale(${k})` }, g),
        b1 = el("ellipse", { cx: 0, cy: -3.6, rx: 3.6, ry: 2.2, fill: "#444", ...S }, a),
        b2 = el("ellipse", { cx: 0, cy: 3.6, rx: 3.6, ry: 2.2, fill: "#444", ...S }, a);
      el("ellipse", { cx: 0, cy: 0, rx: 5, ry: 8.4, fill: col, ...S }, a);
      const kopf = el("g", {}, a);
      el("circle", { cx: 0.8, cy: 0, r: 4.5, fill: "#f2c9a0", ...S }, kopf);
      el("path", { d: "M1.6 -4.4A4.5 4.5 0 1 0 1.6 4.4Q-1.6 0 1.6 -4.4Z", fill: haar, ...S, "stroke-width": 1 }, kopf);
      return s => {
        b1.setAttribute("cx", s * 4.6);
        b2.setAttribute("cx", -s * 4.6);
      };
    };
  let geh = () => {};
  if (f.art === "kind") {
    el("rect", { x: -10.5, y: -5, width: 7, height: 10, rx: 2.5, fill: C.yel, ...S }, g);
    geh = mensch(1, 0.95, "#8a5a2b");
  } else if (f.art === "rollator") {
    el("path", { d: "M-1 -6.5H9.5V6.5H-1", fill: "none", ...S, "stroke-width": 1.8 }, g);
    el("rect", { x: 4.5, y: -4.5, width: 5, height: 9, fill: "#d9d9d9", ...S, "stroke-width": 1 }, g);
    [-6.5, 6.5].forEach(y => el("circle", { cx: 9.5, cy: y, r: 1.8, fill: INK }, g));
    geh = mensch(-3.5, 0.88, "#e2e2e2");
  } else if (f.art === "rollstuhl") {
    el("path", { d: "M8 -8H17M8 8H17", ...S, "stroke-width": 2, fill: "none" }, g);
    el("rect", { x: 14, y: -9, width: 5, height: 18, rx: 2, fill: "#9a9a9a", ...S }, g);
    el("rect", { x: -11, y: -11, width: 20, height: 22, rx: 4, fill: "#6f7780", ...S }, g);
    el("path", { d: "M-2 -5H12M-2 5H12", stroke: INK, "stroke-width": 7.5, "stroke-linecap": "round" }, g);
    el("path", { d: "M-2 -5H12M-2 5H12", stroke: "#4a6a94", "stroke-width": 5, "stroke-linecap": "round" }, g);
    const rad = [-15, 15].map(y => {
      el("rect", { x: -14, y: y - 2.4, width: 24, height: 4.8, rx: 2.4, fill: "#fff", ...S, "stroke-width": 1.8 }, g);
      return el("path", { d: `M-9 ${y - 2}v4M-2 ${y - 2}v4M5 ${y - 2}v4`, stroke: INK, "stroke-width": 1 }, g);
    });
    el("ellipse", { cx: -3, cy: 0, rx: 6, ry: 10.5, fill: col, ...S }, g);
    el("path", { d: "M-2 -10L4 -14M-2 10L4 14", ...S, "stroke-width": 3 }, g);
    el("circle", { cx: -2, cy: 0, r: 5.6, fill: "#f2c9a0", ...S }, g);
    el("path", { d: "M-1 -5.4A5.6 5.6 0 1 0 -1 5.4Q-4.6 0 -1 -5.4Z", fill: "#777", ...S, "stroke-width": 1 }, g);
    geh = s => rad.forEach(r => r.setAttribute("transform", `translate(${s * 2} 0)`));
  } else {
    [
      [2, -12],
      [2, 12],
      [15, -12],
      [15, 12]
    ].forEach(([x, y]) => el("rect", { x: x - 4, y: y - 2, width: 8, height: 4, rx: 2, fill: INK }, g));
    el("path", { d: "M-9 -7L0 -9M-9 7L0 9M-9 -7V7", fill: "none", ...S, "stroke-width": 1.8 }, g);
    el("rect", { x: -2, y: -11, width: 21, height: 22, rx: 8, fill: "#fff", ...S }, g);
    hatch(g, "rectangle", [6, -9, 11, 18], col, { gap: 2.6 });
    el("path", { d: "M6 -11V11", ...S }, g);
    el("circle", { cx: 2.4, cy: 0, r: 3.6, fill: "#f2c9a0", ...S, "stroke-width": 1 }, g);
    geh = mensch(-12, 1, "#5b3a1e");
  }
  return { g, schritt: geh };
}
