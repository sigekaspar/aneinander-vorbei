/* Zugwelt · Züge zum Ausmalen und Ausschneiden (für Druckvorlage 18).
   Zeichnet die Züge mit derselben Funktion wie das Spiel (src/draw/gleis.js · zug), aber ohne Farbe:
   nur schwarze Kontur auf Weiss. Gibt pro Wagen ein SVG-Stück in Spiel-Einheiten aus (40 = 1 Kachel = 15 cm),
   Spitze nach rechts. Aufruf: node tools/bahnwelt/zuege-ausmalen.mjs > JSON */

/* kleines Ersatz-DOM: mehr braucht der Zeichenstift nicht */
class Knoten {
  constructor(tag) {
    this.tag = tag;
    this.attr = {};
    this.kinder = [];
    this.textContent = "";
  }
  setAttribute(k, v) {
    this.attr[k] = String(v);
  }
  appendChild(n) {
    this.kinder.push(n);
    return n;
  }
  get outerHTML() {
    const a = Object.entries(this.attr)
      .map(([k, v]) => ` ${k}="${v.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"`)
      .join("");
    return `<${this.tag}${a}>${this.textContent}${this.kinder.map(k => k.outerHTML).join("")}</${this.tag}>`;
  }
}
globalThis.document = { createElementNS: (_, t) => new Knoten(t) };

const { zug } = await import("../../src/draw/gleis.js");

/* Farben weg: jede Fläche weiss, jede Linie schwarz; kleine Punkte (Kies) bleiben schwarz */
function ausmalen(n) {
  const punkt = n.tag === "circle" && +n.attr.r < 0.5 && !n.attr.stroke;
  if (n.attr.fill && n.attr.fill !== "none") n.attr.fill = punkt ? "#1d1d1d" : "#fff";
  if (n.attr.stroke && !/^(none|#fff|#ffffff|white)$/i.test(n.attr.stroke)) n.attr.stroke = "#1d1d1d";
  delete n.attr["fill-opacity"];
  delete n.attr.opacity;
  /* auf Papier 1:1 wären die Spiel-Striche (0,55 = 2 mm) zu dick */
  if (n.attr["stroke-width"]) {
    const w = +n.attr["stroke-width"];
    if (w >= 0.8 && n.attr.stroke) {
      /* breite Striche (Holzstämme) als Umriss: schwarz breit, darüber weiss schmaler */
      const innen = new Knoten(n.tag);
      Object.assign(innen.attr, n.attr, { stroke: "#fff", "stroke-width": String(w - 0.3) });
      n.innen = innen;
    } else n.attr["stroke-width"] = String(Math.max(0.15, w * 0.45));
  }
  n.kinder.forEach(ausmalen);
  n.kinder = n.kinder.flatMap(k => (k.innen ? [k, k.innen] : [k]));
}

const LANG = 40;
/* ein Wagen = eine Kachel lang; Wagen k liegt in Zeile k, damit jeder einzeln ausgeschnitten werden kann */
function stuecke(typ, n, ladung) {
  const g = new Knoten("g");
  const wagen = Array.from({ length: n }, (_, k) => [
    [LANG, k * 20],
    [0, k * 20]
  ]);
  zug(g, wagen, "#888", { typ, ladung });
  ausmalen(g);
  g.kinder = g.kinder.flatMap(k => (k.innen ? [k, k.innen] : [k]));
  /* nach Zeilen aufteilen: jedes Element gehört zum Wagen, in dessen Zeile seine Zahlen liegen */
  const zeile = el => {
    const zs = (JSON.stringify(el.attr).match(/-?\d+(\.\d+)?/g) || []).map(Number);
    const ys = [];
    for (const k in el.attr) if (/^(y|cy|y1|y2)$/.test(k)) ys.push(+el.attr[k]);
    if (!ys.length && el.attr.d) {
      const z = el.attr.d.match(/-?\d+(\.\d+)?/g).map(Number);
      for (let i = 1; i < z.length; i += 2) ys.push(z[i]);
    }
    if (!ys.length) ys.push(...zs);
    const m = ys.reduce((a, b) => a + b, 0) / Math.max(1, ys.length);
    return Math.max(0, Math.min(n - 1, Math.round(m / 20)));
  };
  const teile = Array.from({ length: n }, () => []);
  for (const el of g.kinder) teile[zeile(el)].push(el.outerHTML);
  return teile.map((t, k) => `<g transform="translate(0 ${-k * 20})">${t.join("")}</g>`);
}

const ic = stuecke("IC", 2),
  regio = stuecke("Regio", 1),
  gueter = stuecke("Güterzug", 6, ["container", "kies", "tank", "holz", "autos"]);
const out = [
  { name: "IC · Lok", zug: "IC", svg: ic[0] },
  { name: "IC · Steuerwagen", zug: "IC", svg: ic[1] },
  { name: "Regio", zug: "Regio", svg: regio[0] },
  { name: "Güterzug · Lok", zug: "Güterzug", svg: gueter[0] },
  { name: "Güterwagen · Container", zug: "Güterzug", svg: gueter[1] },
  { name: "Güterwagen · Kies", zug: "Güterzug", svg: gueter[2] },
  { name: "Güterwagen · Tank", zug: "Güterzug", svg: gueter[3] },
  { name: "Güterwagen · Holz", zug: "Güterzug", svg: gueter[4] },
  { name: "Güterwagen · Autos", zug: "Güterzug", svg: gueter[5] }
];
process.stdout.write(JSON.stringify(out));
