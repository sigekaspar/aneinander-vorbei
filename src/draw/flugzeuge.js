/* Flugzeuge von oben im Stil der Strassen-Fahrzeuge (Detailstufe 15.12.2026): weisse Flächen, dünne schwarze Kontur,
   Farbe als Filzstift-Schraffur (ausmalbar). Rumpf mit Fensterreihe und Cockpit, Flügel mit Klappen-Linie,
   Triebwerke beim Jet, Propeller, Helikopter mit Rotor, Zeppelin mit Gondel.
   Eigene Koordinaten: x = Länge (Nase bei +l/2), y = Spannweite. Masse aus TYP (src/engine/flug.js): l, span. */
import { el, hatch, hatchBereit } from "./pen.js";

const INK = "#1d1d1d",
  GLAS = "#2c3e50",
  WEISS = "#ffffff";
const f = n => +n.toFixed(2);
let CLIP = 0;

/* Umrisse (Pfade) eines Flugzeugs: Teile, die farbig schraffiert werden */
function teile(typ) {
  const l = typ.l,
    s = typ.span,
    name = typ.name;
  if (name === "Helikopter") {
    const r = 7;
    return {
      farbig: [
        `M${f(r)} 0 C${f(r)} ${f(-r * 0.7)} ${f(-r * 0.4)} ${f(-r * 0.75)} ${f(-r)} ${f(-r * 0.4)} L${f(-r)} ${f(r * 0.4)} C${f(-r * 0.4)} ${f(r * 0.75)} ${f(r)} ${f(r * 0.7)} ${f(r)} 0 Z`,
        `M${f(-r + 0.5)} -1 L${f(-l / 2)} -0.7 L${f(-l / 2)} 0.7 L${f(-r + 0.5)} 1 Z`
      ],
      weiss: [`M${f(-l / 2 + 1)} -3 L${f(-l / 2 - 0.5)} -3 L${f(-l / 2 - 0.5)} 3 L${f(-l / 2 + 1)} 3 Z`]
    };
  }
  if (name === "Zeppelin") {
    const a = l / 2,
      b = s / 2;
    return {
      farbig: [
        `M${f(a)} 0 C${f(a)} ${f(-b * 1.1)} ${f(-a)} ${f(-b * 1.1)} ${f(-a)} 0 C${f(-a)} ${f(b * 1.1)} ${f(a)} ${f(b * 1.1)} ${f(a)} 0 Z`
      ],
      weiss: [
        `M${f(-a + 4)} ${f(-b * 0.45)} L${f(-a - 2)} ${f(-b * 0.85)} L${f(-a)} 0 L${f(-a - 2)} ${f(b * 0.85)} L${f(-a + 4)} ${f(b * 0.45)} Z`
      ]
    };
  }
  const fw = Math.max(3.2, l * 0.11),
    prop = name === "Propellerflugzeug";
  const wingX = prop ? 2 : l * 0.06,
    sweep = prop ? 0 : l * 0.2,
    chord = prop ? l * 0.18 : l * 0.16;
  const fl = sy =>
    `M${f(wingX)} ${f((sy * fw) / 2)} L${f(wingX - sweep)} ${f((sy * s) / 2)} L${f(wingX - sweep - chord)} ${f((sy * s) / 2)} L${f(wingX - chord * 1.6)} ${f((sy * fw) / 2)} Z`;
  const tx = -l / 2 + 3,
    ts = s * 0.36;
  const leit = `M${f(tx + 3)} ${f(-fw / 2)} L${f(tx - 1)} ${f(-ts / 2)} L${f(tx - 4)} ${f(-ts / 2)} L${f(tx - 3)} 0 L${f(tx - 4)} ${f(ts / 2)} L${f(tx - 1)} ${f(ts / 2)} L${f(tx + 3)} ${f(fw / 2)} Z`;
  const rumpf = `M${f(l / 2)} 0 C${f(l / 2)} ${f(-fw / 2)} ${f(l / 2 - 4)} ${f(-fw / 2)} ${f(l / 2 - 6)} ${f(-fw / 2)} L${f(-l / 2 + 1)} ${f(-fw / 2 + 0.6)} L${f(-l / 2 + 1)} ${f(fw / 2 - 0.6)} L${f(l / 2 - 6)} ${f(fw / 2)} C${f(l / 2 - 4)} ${f(fw / 2)} ${f(l / 2)} ${f(fw / 2)} ${f(l / 2)} 0 Z`;
  return { farbig: [fl(-1), fl(1), leit], weiss: [], rumpf, fw, wingX, sweep, chord, prop };
}

/* par: Gruppe (schon verschoben und gedreht). col: Farbe des Flugzeugs. o.voll: ohne Schraffur (flächig, z. B. beim Drucken) */
export function flugzeugOben(par, typ, col, o = {}) {
  const g = el("g", { class: "flugzeug" }, par),
    T = teile(typ),
    sw = 0.45,
    l = typ.l,
    s = typ.span;
  const stroke = { stroke: INK, "stroke-width": sw, "stroke-linejoin": "round" };
  const farbig = T.rumpf ? [...T.farbig, T.rumpf] : T.farbig;
  /* Schatten am Boden fällt weg; zuerst die weissen Flächen, dann die Schraffur genau in den Umrissen */
  if (typ.name === "Helikopter")
    el("circle", { cx: 0, cy: 0, r: f(s / 2), fill: "none", stroke: "#555", "stroke-width": 0.5, "stroke-dasharray": "2 1.5" }, g);
  for (const d of T.weiss) el("path", { d, fill: WEISS, ...stroke }, g);
  if (hatchBereit() && !o.voll) {
    for (const d of farbig) el("path", { d, fill: WEISS, stroke: "none" }, g);
    const id = "flz" + ++CLIP,
      cp = el("clipPath", { id }, g);
    for (const d of farbig) el("path", { d }, cp);
    const hg = el("g", { "clip-path": `url(#${id})` }, g);
    const gap = Math.max(1.1, Math.min(2.2, s * 0.05));
    for (const d of farbig) hatch(hg, "path", [d], col, { gap, fw: gap * 0.45, off: 0, rough: 0.15, ang: -40, seed: 7 + Math.round(l) });
    for (const d of farbig) el("path", { d, fill: "none", ...stroke }, g);
  } else for (const d of farbig) el("path", { d, fill: col, ...stroke }, g);
  if (typ.name === "Helikopter") {
    el("path", { d: "M5 -3.2 Q7.4 0 5 3.2", fill: "none", stroke: GLAS, "stroke-width": 1, "stroke-linecap": "round" }, g);
    el("line", { x1: -s / 2, y1: 0, x2: s / 2, y2: 0, stroke: INK, "stroke-width": 0.7, "stroke-linecap": "round" }, g);
    el("line", { x1: 0, y1: -s / 2, x2: 0, y2: s / 2, stroke: INK, "stroke-width": 0.7, "stroke-linecap": "round" }, g);
    el("circle", { cx: 0, cy: 0, r: 1.1, fill: WEISS, stroke: INK, "stroke-width": 0.4 }, g);
    return g;
  }
  if (typ.name === "Zeppelin") {
    /* Gondel und Längsnähte */
    el("rect", { x: -4, y: -2, width: 8, height: 4, rx: 1, fill: WEISS, stroke: INK, "stroke-width": 0.4 }, g);
    el("path", { d: "M1 -1.2 L3 -1.2 M1 1.2 L3 1.2", stroke: GLAS, "stroke-width": 0.8 }, g);
    for (const y of [-s * 0.22, s * 0.22])
      el(
        "path",
        {
          d: `M${f(l * 0.42)} ${f(y * 0.6)} Q0 ${f(y * 1.25)} ${f(-l * 0.42)} ${f(y * 0.6)}`,
          fill: "none",
          stroke: INK,
          "stroke-width": 0.3,
          opacity: 0.6
        },
        g
      );
    return g;
  }
  const { fw, wingX, sweep, chord, prop } = T;
  /* Klappen: feine Linie nahe der Flügelhinterkante */
  for (const sy of [-1, 1])
    el(
      "line",
      {
        x1: f(wingX - chord * 1.35),
        y1: f((sy * fw) / 2 + sy * 1.2),
        x2: f(wingX - sweep - chord * 0.75),
        y2: f((sy * s) / 2 - sy * 1),
        stroke: INK,
        "stroke-width": 0.25,
        opacity: 0.7
      },
      g
    );
  /* Triebwerke unter den Flügeln (Jet), bei grossen Flugzeugen vier */
  if (!prop) {
    const pos = typ.gross ? [0.2, 0.34] : [0.24];
    for (const sy of [-1, 1])
      for (const p of pos)
        el(
          "ellipse",
          {
            cx: f(wingX - sweep * (p * 2) - chord * 0.2),
            cy: f(sy * s * p),
            rx: f(Math.max(1.6, l * 0.065)),
            ry: f(Math.max(0.9, fw * 0.28)),
            fill: WEISS,
            stroke: INK,
            "stroke-width": 0.35
          },
          g
        );
  }
  /* Fensterreihe beidseits, Cockpit vorne */
  const fx0 = -l / 2 + 6,
    fx1 = l / 2 - 7;
  for (const sy of [-1, 1])
    el(
      "line",
      {
        x1: f(fx0),
        y1: f(sy * fw * 0.3),
        x2: f(fx1),
        y2: f(sy * fw * 0.3),
        stroke: GLAS,
        "stroke-width": 0.55,
        "stroke-dasharray": "0.7 0.8"
      },
      g
    );
  el(
    "path",
    {
      d: `M${f(l / 2 - 4.2)} ${f(-fw * 0.32)} Q${f(l / 2 - 2.2)} 0 ${f(l / 2 - 4.2)} ${f(fw * 0.32)}`,
      fill: "none",
      stroke: GLAS,
      "stroke-width": 0.9,
      "stroke-linecap": "round"
    },
    g
  );
  if (prop) {
    el("line", { x1: f(l / 2 + 0.6), y1: -5, x2: f(l / 2 + 0.6), y2: 5, stroke: INK, "stroke-width": 0.9, "stroke-linecap": "round" }, g);
    el("circle", { cx: f(l / 2 + 0.2), cy: 0, r: 0.8, fill: WEISS, stroke: INK, "stroke-width": 0.3 }, g);
  }
  /* Frachttor (Antonov, Beluga): Linie quer über dem Bug */
  if (typ.schlepper > 1)
    el("line", { x1: f(l / 2 - 8), y1: f(-fw / 2), x2: f(l / 2 - 8), y2: f(fw / 2), stroke: INK, "stroke-width": 0.35 }, g);
  return g;
}
