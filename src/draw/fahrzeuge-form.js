/* Schiffe von oben im Stil der Strassen-Fahrzeuge (Wunsch 10.12.2026: «Schiffe dürfen detaillierter sein»):
   Rumpf mit spitzem Bug in der Spielerfarbe, schwarze Tuschekontur, darauf je nach Schiff Laderaum, Steuerhaus, Aufbauten
   mit Fensterreihen, Container, Autos oder Segel. Gezeichnet in eigenen Koordinaten: x = Länge (Bug bei +len/2), y = Breite.
   15.12.2026: Rumpf wie Züge und Autos im Filzstift-Strich (weiss, Farbe als Schraffur), so lässt er sich auch ausmalen.
   o.beladen === false: leerer Laderaum (Fracht, Sand, Container). */
import { el, hatch, hatchBereit } from "./pen.js";

const INK = "#1d1d1d",
  GLAS = "#cfe8ff",
  WEISS = "#fbfbf7";
const CONT = ["#d8343a", "#2f6fd0", "#f2a000", "#27ae60", "#9b51e0", "#e86f2c"];

const f = n => +n.toFixed(2);
let CLIP = 0;
function rumpf(len, w, spitzHinten) {
  const l = len / 2,
    h = w / 2,
    bug = Math.min(w * 1.4, len * 0.32),
    r = Math.min(h, w * 0.3);
  if (spitzHinten)
    return `M${f(-l)} 0 Q${f(-l + bug * 0.75)} ${f(-h)} ${f(-l + bug)} ${f(-h)} L${f(l - bug)} ${f(-h)} Q${f(l - bug * 0.25)} ${f(-h)} ${f(l)} 0 Q${f(l - bug * 0.25)} ${f(h)} ${f(l - bug)} ${f(h)} L${f(-l + bug)} ${f(h)} Q${f(-l + bug * 0.75)} ${f(h)} ${f(-l)} 0 Z`;
  return `M${f(-l + r)} ${f(-h)} L${f(l - bug)} ${f(-h)} Q${f(l - bug * 0.25)} ${f(-h)} ${f(l)} 0 Q${f(l - bug * 0.25)} ${f(h)} ${f(l - bug)} ${f(h)} L${f(-l + r)} ${f(h)} Q${f(-l)} ${f(h)} ${f(-l)} ${f(h - r)} L${f(-l)} ${f(-h + r)} Q${f(-l)} ${f(-h)} ${f(-l + r)} ${f(-h)} Z`;
}
const rect = (g, x0, x1, y0, y1, fill, sw, o = {}) =>
  el(
    "rect",
    {
      x: f(x0),
      y: f(y0),
      width: f(Math.max(0.05, x1 - x0)),
      height: f(Math.max(0.05, y1 - y0)),
      rx: o.rx ?? 0,
      fill,
      stroke: o.stroke || INK,
      "stroke-width": sw
    },
    g
  );
/* Fensterreihe entlang einer Seite */
const fenster = (g, x0, x1, y, w) =>
  el(
    "line",
    { x1: f(x0), y1: f(y), x2: f(x1), y2: f(y), stroke: GLAS, "stroke-width": f(w), "stroke-dasharray": `${f(w * 1.3)} ${f(w * 0.8)}` },
    g
  );

export function schiffOben(par, typ, len, w, col, o = {}) {
  const g = el("g", { class: "schiff" }, par),
    l = len / 2,
    h = w / 2,
    sw = Math.max(0.12, Math.min(0.35, w * 0.09)),
    bug = Math.min(w * 1.4, len * 0.32),
    vorn = l - bug,
    name = typ || "";
  const kanu = /Paddel/.test(name);
  /* Kielwasser: zwei feine Wellen hinter dem Heck, wenn das Schiff fährt */
  if (o.faehrt)
    el(
      "path",
      {
        d: `M${f(-l)} ${f(-h * 0.8)} l${f(-w * 1.3)} ${f(-h * 0.7)} M${f(-l)} ${f(h * 0.8)} l${f(-w * 1.3)} ${f(h * 0.7)}`,
        stroke: "#ffffff",
        "stroke-width": f(sw * 1.6),
        fill: "none",
        "stroke-linecap": "round",
        opacity: 0.9
      },
      g
    );
  if (hatchBereit() && !o.voll && w < 2.5)
    /* kleine Boote: zu schmal für eine Schraffur, darum hell getönt */
    el(
      "path",
      { d: rumpf(len, w, kanu), fill: col, "fill-opacity": 0.45, stroke: INK, "stroke-width": f(sw), "stroke-linejoin": "round" },
      g
    );
  else if (hatchBereit() && !o.voll) {
    el("path", { d: rumpf(len, w, kanu), fill: "#fff", stroke: "none" }, g);
    /* Schraffur genau im Rumpf (zugeschnitten), auch bei kleinen Booten dicht genug */
    const id = "rumpf" + ++CLIP,
      cp = el("clipPath", { id }, g);
    el("path", { d: rumpf(len, w, kanu) }, cp);
    const gap = Math.max(0.16, Math.min(0.5, w * 0.17)),
      hg = el("g", { "clip-path": `url(#${id})` }, g);
    hatch(hg, "path", [rumpf(len, w, kanu)], col, { gap, fw: gap * 0.75, off: 0, rough: 0.1, ang: -40, seed: 11 + Math.round(len) });
    el("path", { d: rumpf(len, w, kanu), fill: "none", stroke: INK, "stroke-width": f(sw), "stroke-linejoin": "round" }, g);
  } else el("path", { d: rumpf(len, w, kanu), fill: col, stroke: INK, "stroke-width": f(sw), "stroke-linejoin": "round" }, g);
  /* Schanzkleid: helle Linie innen am Rand */
  el("path", { d: rumpf(len - w * 0.35, w * 0.72, kanu), fill: "none", stroke: "#ffffff", "stroke-width": f(sw * 0.7), opacity: 0.55 }, g);
  const steuerhaus = (x0, x1) => {
    rect(g, x0, x1, -h * 0.62, h * 0.62, WEISS, sw * 0.8, { rx: w * 0.08 });
    rect(g, x1 - (x1 - x0) * 0.28, x1 - (x1 - x0) * 0.08, -h * 0.5, h * 0.5, "#2c3e50", 0, { stroke: "none" });
  };
  if (/Fracht|Sand/.test(name)) {
    const a = -l + len * 0.3,
      b = vorn - w * 0.15;
    if (o.beladen === false) rect(g, a, b, -h * 0.6, h * 0.6, "#efe9dc", sw * 0.7);
    else if (/Sand/.test(name)) {
      rect(g, a, b, -h * 0.6, h * 0.6, "#e8c872", sw * 0.7);
      for (let x = a + w * 0.4; x < b; x += w * 0.7)
        el("circle", { cx: f(x), cy: f(((x * 7) % 1) * h * 0.5 - h * 0.25), r: f(w * 0.07), fill: "#b8913f" }, g);
    } else {
      rect(g, a, b, -h * 0.6, h * 0.6, "#5c5248", sw * 0.7);
      for (let x = a + w * 0.12; x < b - w * 0.3; x += w * 0.95)
        rect(g, x, Math.min(b - w * 0.1, x + w * 0.8), -h * 0.5, h * 0.5, "#b9b2a6", sw * 0.4);
    }
    steuerhaus(-l + w * 0.18, -l + len * 0.24);
  } else if (/Container/.test(name)) {
    const a = -l + len * 0.24,
      b = vorn - w * 0.1,
      n = o.beladen === false ? 0 : Math.max(2, Math.floor((b - a) / (w * 0.42)));
    if (!n) rect(g, a, b, -h * 0.66, h * 0.66, "#efe9dc", sw * 0.5);
    for (let k = 0; k < n; k++)
      for (const [y0, y1, s] of [
        [-h * 0.66, -h * 0.02, 0],
        [h * 0.02, h * 0.66, 1]
      ])
        rect(g, a + ((b - a) * k) / n, a + ((b - a) * (k + 1)) / n - w * 0.03, y0, y1, CONT[(k * 2 + s) % CONT.length], sw * 0.35);
    steuerhaus(-l + w * 0.12, -l + len * 0.2);
  } else if (/Passagier|Fluss|Kreuz/.test(name)) {
    const a = -l + w * 0.25,
      b = vorn - w * 0.05;
    rect(g, a, b, -h * 0.66, h * 0.66, WEISS, sw * 0.8, { rx: w * 0.12 });
    rect(g, a + w * 0.2, b - w * 0.4, -h * 0.32, h * 0.32, "#e9e9e2", sw * 0.4, { rx: w * 0.08 });
    fenster(g, a + w * 0.2, b - w * 0.2, -h * 0.5, w * 0.11);
    fenster(g, a + w * 0.2, b - w * 0.2, h * 0.5, w * 0.11);
    rect(g, b - w * 0.32, b - w * 0.12, -h * 0.4, h * 0.4, "#2c3e50", 0, { stroke: "none" });
    if (/Kreuz/.test(name))
      el(
        "ellipse",
        { cx: f(a + (b - a) * 0.35), cy: 0, rx: f(w * 0.22), ry: f(w * 0.15), fill: col, stroke: INK, "stroke-width": f(sw * 0.6) },
        g
      );
  } else if (/Auto/.test(name)) {
    rect(g, -l + w * 0.25, vorn, -h * 0.66, h * 0.66, "#cfcfcf", sw * 0.6);
    const n = Math.max(2, Math.floor((vorn - (-l + w * 0.4)) / (w * 0.42)));
    for (let k = 0; k < n; k++)
      for (const y of [-h * 0.33, h * 0.33]) {
        const x = -l + w * 0.4 + k * w * 0.42;
        rect(g, x, x + w * 0.32, y - h * 0.2, y + h * 0.2, CONT[(k + (y > 0 ? 3 : 0)) % CONT.length], sw * 0.35, { rx: w * 0.04 });
      }
    rect(g, -l + w * 0.05, -l + w * 0.2, -h * 0.4, h * 0.4, WEISS, sw * 0.5);
  } else if (/Segel/.test(name)) {
    const mx = l * 0.25;
    el(
      "path",
      {
        d: `M${f(mx)} 0 Q${f(mx - len * 0.35)} ${f(-h * 0.9)} ${f(-l + w * 0.2)} ${f(-h * 0.15)} L${f(mx)} 0 Z`,
        fill: "#ffffff",
        stroke: INK,
        "stroke-width": f(sw * 0.6)
      },
      g
    );
    el("circle", { cx: f(mx), cy: 0, r: f(w * 0.12), fill: "#8a5a2b", stroke: INK, "stroke-width": f(sw * 0.5) }, g);
  } else if (/Yacht/.test(name)) {
    el("ellipse", { cx: f(-l * 0.1), cy: 0, rx: f(len * 0.28), ry: f(h * 0.6), fill: WEISS, stroke: INK, "stroke-width": f(sw * 0.7) }, g);
    el(
      "path",
      {
        d: `M${f(len * 0.1)} ${f(-h * 0.45)} Q${f(len * 0.2)} 0 ${f(len * 0.1)} ${f(h * 0.45)}`,
        fill: "none",
        stroke: "#2c3e50",
        "stroke-width": f(w * 0.12)
      },
      g
    );
  } else if (kanu) {
    for (const x of [-l * 0.35, l * 0.35])
      el("line", { x1: f(x), y1: f(-h * 0.55), x2: f(x), y2: f(h * 0.55), stroke: "#8a5a2b", "stroke-width": f(sw * 0.8) }, g);
    el(
      "line",
      {
        x1: f(-l * 0.05),
        y1: f(-w * 1.1),
        x2: f(l * 0.05),
        y2: f(w * 1.1),
        stroke: "#8a5a2b",
        "stroke-width": f(sw * 0.9),
        "stroke-linecap": "round"
      },
      g
    );
  } else if (/Kontroll/.test(name)) {
    rect(g, -l + w * 0.2, l * 0.3, -h * 0.55, h * 0.55, WEISS, sw * 0.7, { rx: w * 0.1 });
    rect(g, l * 0.12, l * 0.28, -h * 0.42, h * 0.42, "#2c3e50", 0, { stroke: "none" });
    el("circle", { cx: f(-l * 0.1), cy: 0, r: f(w * 0.12), fill: "#3a7bff", stroke: INK, "stroke-width": f(sw * 0.4) }, g);
  } else steuerhaus(-l + w * 0.2, -l + len * 0.3);
  /* Breite als Zahl (wichtig fürs Spiel), klein auf weissem Punkt */
  if (o.breite != null) {
    const r = Math.min(h * 0.62, 1.5),
      cx = /Fracht|Sand|Container|Passagier|Fluss|Kreuz|Auto/.test(name) ? -l + len * 0.62 : 0;
    el("circle", { cx: f(cx), cy: 0, r: f(r), fill: "#fff", stroke: INK, "stroke-width": f(sw * 0.6) }, g);
    const t = el(
      "text",
      {
        x: f(cx),
        y: f(r * 0.4),
        "text-anchor": "middle",
        "font-size": f(r * 1.3),
        "font-weight": 700,
        "font-family": "Atkinson Hyperlegible, sans-serif",
        fill: INK
      },
      g
    );
    if (o.lesbar) t.setAttribute("transform", `rotate(180 ${f(cx)} 0)`);
    t.textContent = String(o.breite);
  }
  return g;
}
