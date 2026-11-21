/* Stadtkachel: mehrere kleine Häuser bis an den Kachelrand (Draufsicht), im Cockpit Häuser im Massstab 1:87.
   Gleiche Kachel → immer gleiche Häuser (aus x und y gewürfelt). */
const T = 150;
const rnd = (x, y, k) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
const ROOF = ["#e06a5a", "#d8826a", "#b9b2a6", "#c9785e", "#9fa7ad"],
  WALL = ["#ffe9a8", "#f4dfc6", "#e8eef2", "#f7d7b5", "#fff3d6"];
export function stadtLayout(tx, ty) {
  const out = [],
    v = Math.floor(rnd(tx, ty, 1) * 3);
  const add = (x, y, w, h, k) =>
    out.push({
      x: tx * T + x,
      y: ty * T + y,
      w,
      h,
      H: 70 + Math.floor(rnd(tx, ty, k + 5) * 4) * 32,
      flat: rnd(tx, ty, k + 9) < 0.45,
      roof: ROOF[Math.floor(rnd(tx, ty, k + 2) * ROOF.length)],
      wall: WALL[Math.floor(rnd(tx, ty, k + 3) * WALL.length)],
      balk: rnd(tx, ty, k + 11) < 0.6
    });
  if (v === 0) {
    add(3, 3, 62, 62, 0);
    add(85, 3, 62, 62, 1);
    add(3, 85, 62, 62, 2);
    add(85, 85, 62, 62, 3);
  } // vier Häuser um einen Hof
  else if (v === 1) {
    add(3, 3, 144, 52, 0);
    add(3, 95, 66, 52, 1);
    add(81, 95, 66, 52, 2);
  } // langer Block und zwei Häuser
  else {
    add(3, 3, 52, 144, 0);
    add(61, 3, 86, 60, 1);
    add(61, 87, 86, 60, 2);
  } // Block quer und zwei
  const court =
    v === 0 ? { x: tx * T + 75, y: ty * T + 75 } : v === 1 ? { x: tx * T + 75, y: ty * T + 75 } : { x: tx * T + 104, y: ty * T + 75 };
  return { houses: out, court, velo: rnd(tx, ty, 21) < 0.7 };
}
/* Draufsicht: Dächer von oben, mit Firstlinie oder Flachdach mit Aufbau */
export function drawStadt(el, g, tx, ty, ink) {
  const L = stadtLayout(tx, ty);
  el("rect", { x: tx * T, y: ty * T, width: T, height: T, fill: "#e9e4da" }, g);
  L.houses.forEach(h => {
    el(
      "rect",
      { x: h.x, y: h.y, width: h.w, height: h.h, fill: h.flat ? "#d7d2c8" : h.roof, stroke: ink, "stroke-width": 1.3, rx: 1.5 },
      g
    );
    if (h.flat) {
      el(
        "rect",
        {
          x: h.x + h.w * 0.3,
          y: h.y + h.h * 0.3,
          width: h.w * 0.25,
          height: h.h * 0.22,
          fill: "#bfb9ad",
          stroke: ink,
          "stroke-width": 0.8
        },
        g
      );
    } else if (h.w >= h.h)
      el("line", { x1: h.x + 4, y1: h.y + h.h / 2, x2: h.x + h.w - 4, y2: h.y + h.h / 2, stroke: ink, "stroke-width": 1 }, g);
    else el("line", { x1: h.x + h.w / 2, y1: h.y + 4, x2: h.x + h.w / 2, y2: h.y + h.h - 4, stroke: ink, "stroke-width": 1 }, g);
  });
  el("circle", { cx: L.court.x, cy: L.court.y, r: 7, fill: "#7fc77f", stroke: ink, "stroke-width": 0.9 }, g);
  return L;
}
