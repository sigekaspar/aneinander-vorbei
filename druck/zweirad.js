/* Velo, Töff und Pizzakurier zum Falten (Ersatz für die linke Hälfte von Seite 6 des Affinity-Bogens).
   Form «Zelt»: in der Mitte der Boden (L × B), oben und unten je eine Seitenansicht mit Fahrerin.
   Beide Seiten nach oben falten, oben (Kopf und Rücken) zusammenkleben. Masse 1:87 in mm. */
import { page, svg, fig, txt, P } from "./lib.js";

const INK = "#3d3d3d", LASCHE = "#ececec", ROT = "#e0796f", GELB = "#e7b23b";
const el = (n, a, p) => P.el(n, a, p);

/* Seitenansicht, Front rechts, Boden bei y = 0, nach oben negativ. Rückgabe: Umriss (Pfad) und Details */
function profil(art) {
  const T = art !== "velo", r = T ? 4.4 : 4.1, L = T ? 24 : 21;
  const xr = r + .4, xf = L - r - .4, ay = -r;               // Achsen
  // Umriss: hinteres Rad – Sitz – Rücken – Kopf – Arme – Lenker – vorderes Rad – Boden
  const kopf = { x: T ? 10.4 : 9.6, y: T ? -17.2 : -18, r: T ? 2.5 : 2.1 };
  const d = [
    `M${xr - r * .2} 0`,
    `A${r} ${r} 0 0 1 ${xr - r} ${ay}`,
    T ? `L${xr - r + .6} ${ay - 2.6} L${art === "pizza" ? 2.2 : 5} ${ay - 4.6}` : `L${xr - 1.2} ${ay - 3.2} L${6.6} ${-10.4}`,
    art === "pizza" ? `L2.2 ${-15.4} H${7.6} L${8} ${-12}` : "",
    `L${kopf.x - kopf.r * .8} ${kopf.y + kopf.r * 1.5}`, `L${kopf.x - kopf.r * .71} ${kopf.y + kopf.r * .71}`,
    `A${kopf.r} ${kopf.r} 0 1 1 ${kopf.x + kopf.r * .71} ${kopf.y + kopf.r * .71}`, `L${kopf.x + kopf.r * .9} ${kopf.y + kopf.r * 1.6}`,
    `L${xf - (T ? 3.6 : 3.2)} ${T ? -11.4 : -11.8}`,
    `L${xf - .6} ${T ? -10.6 : -11.4} L${xf + .4} ${ay - 2.4}`,
    `A${r} ${r} 0 0 1 ${xf + r * .2} 0`,
    "Z"].join(" ");
  return { d, L, r, xr, xf, ay, kopf, T };
}
function details(gg, f, art) {
  const { r, xr, xf, ay, kopf, T } = f, ln = (x1, y1, x2, y2, sw = .35) => P.line(gg, x1, y1, x2, y2, { sw, stroke: INK });
  [xr, xf].forEach(x => { el("circle", { cx: x, cy: ay, r: r - .2, fill: "none", stroke: INK, "stroke-width": .3 }, gg); el("circle", { cx: x, cy: ay, r: T ? 1.6 : .7, fill: "none", stroke: INK, "stroke-width": .25 }, gg); });
  if (!T) { // Rahmen, Speichen angedeutet
    ln(xr, ay, 8.6, ay); ln(8.6, ay, 7.2, -9.6); ln(xr, ay, 7.2, -9.6); ln(8.6, ay, xf - 2.6, -9.8); ln(7.2, -9.6, xf - 2.6, -9.8); ln(xf - 2.6, -9.8, xf, ay);
    [0, 60, 120].forEach(a => { const c = Math.cos(a * Math.PI / 180) * (r - .3), s = Math.sin(a * Math.PI / 180) * (r - .3); [xr, xf].forEach(x => ln(x - c, ay - s, x + c, ay + s, .2)); });
  } else { // Tank, Motor, Auspuff
    el("path", { d: `M${xr + 1.6} ${ay - 1.2} H${xf - 2.4} L${xf - 3.2} ${ay - 4.4} H${xr + 4.6} Z`, fill: "none", stroke: INK, "stroke-width": .4 }, gg);
    el("rect", { x: 9.4, y: ay - 1.4, width: 4.4, height: 3, rx: .6, fill: "none", stroke: INK, "stroke-width": .4 }, gg);
    ln(xr + .5, ay + 1.2, 10, ay + 1.2, .5);
  }
  // Fahrerin: Rücken, Arm, Bein
  ln(kopf.x - 1.6, kopf.y + 3, T ? 8.6 : 7.6, T ? -10.2 : -10, .3); ln(kopf.x, kopf.y + 4, f.xf - (T ? 3.4 : 3), T ? -11 : -11.4, .3);
  ln(T ? 8.6 : 7.6, T ? -10.2 : -10, T ? 12.2 : 10.6, ay + .2, .3);
  if (T) el("path", { d: `M${kopf.x - kopf.r} ${kopf.y} A${kopf.r} ${kopf.r} 0 0 1 ${kopf.x + kopf.r} ${kopf.y} Z`, fill: "none", stroke: INK, "stroke-width": .35 }, gg); // Helm
  el("circle", { cx: f.xf + r * .55, cy: ay - 2.4, r: .7, fill: GELB }, gg); el("circle", { cx: xr - r * .5, cy: ay - 1.6, r: .7, fill: ROT }, gg);
  if (art === "pizza") { el("rect", { x: 2.6, y: -15, width: 4.6, height: 4.4, fill: "none", stroke: INK, "stroke-width": .35 }, gg); P.line(gg, 2.6, -14, 7.2, -14, { sw: .3, stroke: INK }); }
}

/* ein Netz: Boden L × B in der Mitte, Seiten oben und unten; oben-links bei x, y */
function zelt(s, art, x, y, label) {
  const f = profil(art), B = art === "velo" ? 7 : 9, H = 21, L = f.L;
  const gg = el("g", { transform: `translate(${x} ${y + H})` }, s);
  const oben = el("g", {}, gg), unten = el("g", { transform: `translate(0 ${B}) scale(1 -1)` }, gg);
  [oben, unten].forEach(g2 => { el("path", { d: f.d, fill: "#fff", stroke: INK, "stroke-width": .4, "stroke-linejoin": "round" }, g2); details(g2, f, art); });
  el("rect", { x: 0, y: 0, width: L, height: B, fill: "#fff", stroke: INK, "stroke-width": .4 }, gg);
  [0, B].forEach(yy => P.line(gg, 0, yy, L, yy, { sw: .45, stroke: "#888", dash: "1.6 1" }));
  // kleine Laschen an den Stirnseiten des Bodens (nach oben falten, an die Räder kleben)
  [[-3, 0], [L, 1]].forEach(([x0, k]) => el("path", { d: k ? `M${L} .6 L${L + 3} 1.6 V${B - 1.6} L${L} ${B - .6} Z` : `M0 .6 L-3 1.6 V${B - 1.6} L0 ${B - .6} Z`, fill: LASCHE, stroke: INK, "stroke-width": .35 }, gg));
  txt(gg, L / 2, B / 2 + 1, label, { size: 2.2, fill: "#777" });
  return { w: L, h: 2 * H + B };
}

export function bastelZweirad() {
  const c = page("", "", { quer: true, nofoot: true });
  c.parentElement.style.padding = "0";
  const s = svg(297, 210, "0 0 297 210");
  el("path", { d: "M0 0 H143 V137 H136.5 V162 H143 V210 H0 Z", fill: "#fff" }, s); // alte Velos und Töffs abdecken, das Taxi rechts bleibt
  const items = [["velo", "Velo"], ["velo", "Velo"], ["velo", "Velo"], ["töff", "Töff"], ["töff", "Töff"], ["töff", "Töff"], ["pizza", "Pizza"], ["pizza", "Pizza"]];
  items.forEach(([a, l], i) => zelt(s, a === "töff" ? "toeff" : a, 12 + (i % 4) * 32, 14 + Math.floor(i / 4) * 62 + (i >= 4 ? 4 : 0), l));
  const t = (y, str, o = {}) => txt(s, 12, y, str, { size: 3, anchor: "start", fill: INK, ...o });
  t(150, "Velo, Töff und Pizzakurier", { bold: 1, size: 3.6 });
  t(156, "1  Ausschneiden. Der Boden ist das Rechteck in der Mitte.");
  t(161, "2  Beide Seiten nach oben falten, die grauen Laschen an die Räder.");
  t(166, "3  Oben Kopf und Rücken zusammenkleben.");
  fig(c, s);
}
