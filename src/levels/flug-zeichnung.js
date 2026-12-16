/* «Die gezeichnete Flugkarte» – nachgebaut nach der analogen Flugwelt-Karte in Kachelform (Foto vom 15.12.2026).
   Raster wie auf dem Papier: 19 × 27 Kacheln (1 Häuschen auf dem Papier = 1 Kachel = 15 cm = 5 Felder).
   Orange auf dem Papier = Fluglinien (hier: Strecken und Luftkreuzungen), schwarzes Feld = Stadt,
   der dünne schwarze Fussweg ist weggelassen, Fische und Boote sind Verzierung auf dem See.
   Die Fluglinien stehen hier als Linien von Kachel zu Kachel; daraus werden die Kacheln (Strecke, Kurve, Abzweig,
   Kreuzung) mit ihren Armen berechnet. Boden-Kacheln (Pisten, Rollwege, Vorfeld) stehen einzeln. */

const DIR = { "1,0": "O", "-1,0": "W", "0,1": "S", "0,-1": "N" };
const k = (x, y) => x + "," + y;

/* Fluglinien: Eckpunkte [x, y] (oder [x1, y1, x2, y2]); dazwischen gerade Stücke von Kachel zu Kachel */
const gerade = (x1, y1, x2, y2) => {
  const out = [],
    n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
  for (let i = 0; i <= n; i++) out.push([x1 + Math.sign(x2 - x1) * i, y1 + Math.sign(y2 - y1) * i]);
  return out;
};
const weg = (...teile) => {
  const out = [];
  for (const t of teile)
    for (const p of t.length === 4 ? [t.slice(0, 2), t.slice(2)] : [t]) {
      const q = out[out.length - 1];
      if (q && k(...q) === k(...p)) continue;
      /* gerade Stücke zwischen zwei Punkten auffüllen */
      out.push(...(q ? gerade(...q, ...p).slice(1) : [p]));
    }
  return out;
};

const LINIEN = [
  /* das Gitter über dem See (oben links): 5 × 7 Kreuzungen */
  ...[4, 5, 6, 7, 8].map(x => weg([x, 1, x, 7])),
  ...[1, 2, 3, 4, 5, 6, 7].map(y => weg([4, y, 8, y])),
  /* oben rechts weiter: Reihe 1 bis zur Spalte 10, dann hinunter bis zum Fluss */
  weg([8, 1, 10, 1], [10, 1, 10, 10]),
  /* Reihe 2 nach Osten bis zum Platz H am Nordflughafen, Reihe 3 bis zur Kreuzung, Ausflug nach Norden */
  weg([8, 2, 18, 2], [18, 3]),
  weg([8, 3, 15, 3], [15, 2]),
  weg([15, 0, 15, 2]),
  /* Spalte 9: vom Gitter hinunter bis zur Reihe 17 */
  weg([8, 5], [9, 5, 9, 17], [8, 17]),
  /* Reihe 7 zur Piste des Nordflughafens, Reihe 8 */
  weg([8, 7, 12, 7]),
  weg([5, 7], [5, 8, 10, 8]),
  /* Spalte 8 weiter nach unten bis Reihe 17 */
  weg([8, 7, 8, 17]),
  /* linke Spalte des Gitters: hinunter, über die Fische zur Spalte 1 */
  weg([4, 7], [4, 8], [3, 8, 3, 10], [2, 10], [1, 10, 1, 23], [2, 23]),
  /* Reihe 10: dem Fluss entlang nach Osten */
  weg([9, 10, 18, 10]),
  /* Spalte 11 am Ufer, dann zur Piste des Südflughafens */
  weg([11, 10, 11, 16], [12, 16, 12, 19]),
  /* Reihe 12 nach Osten, Spalte 10 hinunter */
  weg([10, 15, 10, 12], [18, 12]),
  /* Spalte 16: zwischen Fluss, Reihe 12 und der Stadt */
  weg([16, 10, 16, 14], [14, 14]),
  /* Reihe 15 quer über den See */
  weg([3, 18, 3, 15], [14, 15]),
  /* Spalte 14: von der Stadt nach Süden */
  weg([13, 14], [14, 14, 14, 26]),
  /* zur Fischinsel: von Reihe 8 herunter, durch die Insel zur Reihe 15 */
  weg([5, 8], [5, 9], [6, 9, 6, 13]),
  weg([6, 15], [6, 14]),
  weg([6, 11], [7, 11, 7, 13], [8, 13]),
  weg([6, 13], [5, 13, 5, 15]),
  /* Reihe 17 von Westen */
  weg([0, 17, 9, 17]),
  /* unten links: Reihe 19, Schlaufe über Reihe 18 und 21 */
  weg([0, 19, 2, 19], [2, 18, 4, 18], [4, 18, 4, 21], [4, 21, 2, 21], [2, 21, 2, 25], [2, 25, 7, 25], [7, 25, 7, 19], [8, 19, 8, 17]),
  /* Reihe 23, Spalte 4 nach Süden */
  weg([2, 23, 10, 23], [10, 23, 10, 26]),
  weg([4, 23, 4, 26]),
  /* Reihe 24 am Südflughafen vorbei */
  weg([10, 24, 14, 24])
];

/* Ein- und Ausflüge am Rand, Stadt, Helikopterplatz */
const ORTE = {
  "15,0": "Richtung Hamburg",
  "18,10": "Richtung Berlin",
  "18,12": "Richtung Wien",
  "0,17": "Richtung Paris",
  "0,19": "Richtung London",
  "4,26": "Richtung Genua",
  "10,26": "Richtung Mailand",
  "14,26": "Richtung Rom",
  "13,14": "Stadt"
};
const PLAETZE = { "18,3": "Seeburg" };

/* Boden: Nordflughafen Seeburg (Piste in Reihe 7, Vorfeld rechts, wie das grosse T auf dem Papier),
   Südflughafen Waldau (Piste von Norden nach Süden, Vorfeld darunter), Inselflugplatz auf der Fischinsel */
const BODEN = [
  { x: 12, y: 7, art: "pistenende", arme: ["W", "O", "S"], flughafen: "Seeburg" },
  { x: 13, y: 7, art: "piste", arme: ["W", "O"] },
  { x: 14, y: 7, art: "piste", arme: ["W", "O"] },
  { x: 15, y: 7, art: "piste", arme: ["W", "O"] },
  { x: 16, y: 7, art: "pistenende", arme: ["O", "W", "N"] },
  { x: 16, y: 6, art: "rollweg", arme: ["S", "N"] },
  { x: 16, y: 5, art: "rollweg", arme: ["S", "O"] },
  { x: 17, y: 5, art: "vorfeld", arme: ["W", "O"], gs: "N", gross: true },
  { x: 18, y: 5, art: "vorfeld", arme: ["W", "S"] },
  { x: 18, y: 6, art: "vorfeld", arme: ["N", "S"], gate: false },
  { x: 18, y: 7, art: "vorfeld", arme: ["N", "S"], gate: false },
  { x: 18, y: 8, art: "vorfeld", arme: ["N", "W"] },
  { x: 17, y: 8, art: "vorfeld", arme: ["O", "W"] },
  { x: 16, y: 8, art: "rollweg", arme: ["O", "W"] },
  { x: 15, y: 8, art: "rollweg", arme: ["O", "W"] },
  { x: 14, y: 8, art: "rollweg", arme: ["O", "W"] },
  { x: 13, y: 8, art: "rollweg", arme: ["O", "W"] },
  { x: 12, y: 8, art: "rollweg", arme: ["O", "N"] },

  { x: 12, y: 19, art: "pistenende", arme: ["N", "S", "O"], flughafen: "Waldau" },
  { x: 12, y: 20, art: "piste", arme: ["N", "S"] },
  { x: 12, y: 21, art: "pistenende", arme: ["S", "N", "W"] },
  { x: 13, y: 19, art: "rollweg", arme: ["W", "S"] },
  { x: 13, y: 20, art: "rollweg", arme: ["N", "S"] },
  { x: 13, y: 21, art: "rollweg", arme: ["N", "S"] },
  { x: 11, y: 21, art: "rollweg", arme: ["O", "S"] },
  { x: 11, y: 22, art: "vorfeld", arme: ["N", "O"] },
  { x: 12, y: 22, art: "vorfeld", arme: ["W", "O"] },
  { x: 13, y: 22, art: "vorfeld", arme: ["W", "N"] },

  { x: 6, y: 14, art: "kurzpiste", arme: ["N", "S", "O"], flughafen: "Fischinsel" },
  { x: 7, y: 14, art: "gate", arme: ["W"] }
];

function kachelnAusLinien() {
  const arme = new Map(),
    boden = new Set(BODEN.map(t => k(t.x, t.y)));
  const add = (p, d) => {
    if (boden.has(k(...p))) return;
    const a = arme.get(k(...p)) || [];
    if (!a.includes(d)) a.push(d);
    arme.set(k(...p), a);
  };
  for (const l of LINIEN)
    for (let i = 1; i < l.length; i++) {
      const [a, b] = [l[i - 1], l[i]],
        d = DIR[b[0] - a[0] + "," + (b[1] - a[1])];
      if (!d) throw new Error("Linie springt: " + a + " → " + b);
      add(a, d);
      add(b, { O: "W", W: "O", N: "S", S: "N" }[d]);
    }
  const out = [];
  for (const [kk, a] of arme) {
    const [x, y] = kk.split(",").map(Number);
    if (ORTE[kk]) out.push({ x, y, art: "ort", arme: a, ort: ORTE[kk] });
    else if (PLAETZE[kk]) out.push({ x, y, art: "platz", arme: a });
    else if (a.length === 2) out.push({ x, y, art: "strecke", arme: a });
    else out.push({ x, y, art: "luftkreuzung", arme: a });
  }
  return out;
}

/* Landschaft wie auf dem Papier: eine Zeile pro Kachelreihe.
   L Land (grün), W See (blau), T tiefer See (dunkler blau), S Stadt (schwarz), F dichter Wald, P Punkte (Kies/Steine) */
const GELAENDE = [
  "LLLLLLLLLLLLLLLLLLL",
  "WWWWWWWWWLLLLLLLLLL",
  "WWWWWWWWWWLLLLLLLLL",
  "WWWWWWWWWWWLLLLLLLL",
  "WWWTWWWWWWWLLLLLLLL",
  "WWTTWWWWWWWLLLLLLLL",
  "WTTTWWWWWWWWLLLLLLL",
  "WWTTWWWWWWWWLLLLLLL",
  "WWWWWWWWWWWWLLLLLLL",
  "WWWWWWWWWWWWLLLLLLL",
  "WWWWWWWWWWWWWWWWWWW",
  "WWTTTWWWWWWWLLLLLLL",
  "WWTTTWWWWWWWLLLLLLL",
  "WWTTTWWWWWWWLLLLLLL",
  "WWTTTWWWWWWWFSLLLLL",
  "WWWWWWWWWWWWFFLLLLL",
  "WWWWWWWWWWWWLFLLLLL",
  "WWWWWWWWWWWWLFLLLLL",
  "WWWWWWWWWWWLLFLLLLL",
  "WWWWWWWWWWLLLLLLLLL",
  "LLLLLWWWWLLLLLLLLLL",
  "LLLLLLWLLLLLLLLLLLL",
  "LLLPPLWLLLLLLLLLLLL",
  "LLLPPPWLLLLLLLLLLLL",
  "LLLWWWWLLLLLLLLLLLL",
  "LLLWWWLLLLLLLLLLLLL",
  "LLLWWLLLLLLLLLLLLLL"
];

export const ZEICHNUNG = {
  kap: "Kachel",
  form: "kachel",
  /* zusätzlich zu den 5 Kachel-Levels im Spiel anbieten (src/levels/auswahl.js) */
  extra: true,
  name: "Kachel 6: Die gezeichnete Flugkarte",
  story:
    "Diese Karte ist auf Papier entstanden: ein grosser See mit Inseln, ein Fluss, eine Stadt und viele Fluglinien (orange). Im Norden liegt der Flughafen Seeburg, im Süden Waldau, und auf der Fischinsel gibt es eine kurze Piste. Die «Säntis» fliegt von Seeburg nach Paris, die «Pilatus» kommt aus Wien und landet in Waldau, die «Piccolo» startet auf der kurzen Piste der Fischinsel nach Paris, und der Helikopter «Rega» kommt dem Fluss entlang in die Stadt. Bei so vielen Kreuzungen: Wer nimmt welchen Weg?",
  kacheln: [...BODEN, ...kachelnAusLinien()],
  flugzeuge: [
    { id: "Säntis", typ: "A320", start: "Seeburg A", ziel: "Richtung Paris" },
    { id: "Pilatus", typ: "A320", start: "Richtung Wien", ziel: "Waldau B", v: 400, ab: 1 },
    { id: "Piccolo", typ: "Propeller", start: "Fischinsel A", ziel: "Richtung Paris", ab: 2 },
    { id: "Rega", typ: "Helikopter", start: "Richtung Berlin", ziel: "Stadt" }
  ],
  gelaende: {
    zeilen: GELAENDE,
    /* Inseln: [x, y, rx, ry] in Kacheln (Mitte, Halbachsen) */
    inseln: [
      [3.6, 13.0, 1.37, 1.35],
      [7.0, 14.5, 1.0, 0.6],
      [5.8, 18.6, 0.3, 0.3],
      [7.65, 18.45, 0.28, 0.28],
      [6.1, 19.45, 0.28, 0.28]
    ],
    /* Verzierung (Designideen von der Zeichnung): [Art, x, y, Grösse] */
    deko: [
      ["fisch", 2.7, 9.5, 1],
      ["fisch", 3.6, 9.45, 0.45],
      ["fisch", 3.6, 10.25, 0.45],
      ["fisch", 4.6, 9.7, 0.45],
      ["fisch", 4.85, 9.75, 0.45],
      ["boot", 4.6, 9.25, 0.5],
      ["boot", 4.85, 9.3, 0.5],
      ["segel", 4.95, 9.55, 0.6],
      ["ring", 3.7, 10.65, 0.5],
      ["haus", 3.9, 12.2, 0.6],
      ["punkte", 4.6, 12.55, 0.45],
      ["schlange", 3.0, 12.05, 0.6],
      ["punkte", 4.4, 22.9, 1.1]
    ]
  }
};

/* «Ein Morgen über dem See» – die gezeichnete Karte auf der Detailstufe der Strasse (15.12.2026):
   Flugplan mit Abflugzeiten, Reisende mit Umsteigen (Waldau, Seeburg), Störungen mit Uhrzeit (Gewitter zieht über den See,
   Vogelschwarm, Nebel in Waldau, Schneeräumung in Seeburg, Verspätung), Orte auf dem Land. */
const MORGEN_WEG = new Set(["16,5", "17,5", "18,5", "18,6", "18,7", "18,8", "17,8", "16,8", "15,8", "14,8", "13,8", "12,8", "13,19", "13,20", "13,21"]);
const MORGEN_NEU = {
  "12,7": { art: "piste", arme: ["W", "O"] },
  "16,6": { art: "gate", arme: ["S"], gross: true },
  "12,19": { art: "piste", arme: ["N", "S"] },
  "11,21": { art: "vorfeld", arme: ["O", "S"] },
  "13,22": { art: "gate", arme: ["W"] }
};
function morgenKacheln() {
  return ZEICHNUNG.kacheln
    .filter(t => !MORGEN_WEG.has(t.x + "," + t.y))
    .map(t => {
      const neu = MORGEN_NEU[t.x + "," + t.y];
      const s = t.x === 16 && t.y === 7 ? { ...t, breit: true } : t;
      return neu ? { ...s, ...neu, ...(neu.art === "piste" ? { flughafen: t.flughafen } : {}) } : s;
    });
}
export const MORGEN = {
  kap: "Kachel",
  form: "kachel",
  extra: true,
  name: "Kachel 7: Ein Morgen über dem See",
  story:
    "7 Uhr über dem See: neun Flüge, drei Flughäfen und viele Reisende. Die «Gotthard» fliegt quer über die ganze Karte von Hamburg nach Rom. Frau Rossi kommt mit der «Pilatus» aus Wien und steigt in Waldau in die «Föhn» nach Rom um. Familie Meier kommt mit dem Zeppelin «Bodensee» aus Hamburg und fliegt in Seeburg mit der «Säntis» weiter nach Paris. Aber Achtung: Ein Gewitter zieht über den See, in Waldau liegt Nebel, und in Seeburg wird die Piste vom Schnee geräumt. Die Durchsagen kommen 3 Minuten vorher. Bringt ihr alle pünktlich ans Ziel?",
  uhr: "7:00",
  schluss: "8:30",
  /* Kurze Wege am Boden (16.12.2026): Gates direkt an den Pistenenden, die langen Rollweg-Schlaufen fallen weg.
     Seeburg: grosses Gate A gleich neben dem Pistenende (für die Antonov); Waldau: Vorfeld direkt an der Piste. */
  kacheln: morgenKacheln(),
  gelaende: ZEICHNUNG.gelaende,
  flugzeuge: [
    { id: "Piccolo", typ: "Propeller", start: "Fischinsel A", ziel: "Richtung Paris", ab: "7:00" },
    { id: "Bodensee", typ: "Zeppelin", start: "Richtung Hamburg", ziel: "Seeburg H", ab: "7:00" },
    { id: "Pilatus", typ: "A320", start: "Richtung Wien", ziel: "Waldau A", v: 400, ab: "7:00" },
    { id: "Eiger", typ: "A350", start: "Richtung London", ziel: "Waldau D", v: 400, ab: "7:02" },
    { id: "Gotthard", typ: "A320", start: "Richtung Hamburg", ziel: "Richtung Rom", v: 600, ab: "7:04" },
    { id: "Rega", typ: "Helikopter", start: "Richtung Berlin", ziel: "Stadt", ab: "7:06" },
    { id: "Säntis", typ: "A320", start: "Seeburg A", ziel: "Richtung Paris", ab: "7:14" },
    { id: "Antonov", typ: "Antonov", start: "Richtung Hamburg", ziel: "Seeburg A", v: 400, ab: "7:12" },
    { id: "Föhn", typ: "A320", start: "Waldau B", ziel: "Richtung Rom", ab: "7:40" }
  ],
  reisende: [
    { name: "Frau Rossi", von: "Richtung Wien", nach: "Richtung Rom", ueber: "Waldau" },
    { name: "Herr Keller", von: "Richtung London", nach: "Waldau" },
    { name: "Fischer Nils", von: "Fischinsel", nach: "Richtung Paris" },
    { name: "Lea", von: "Richtung Hamburg", nach: "Richtung Rom" },
    { name: "Dr. Hug", von: "Richtung Berlin", nach: "Stadt" },
    { name: "Familie Meier", von: "Richtung Hamburg", nach: "Richtung Paris", ueber: "Seeburg" }
  ],
  stoerungen: [
    { art: "verspaetung", flugzeug: "Pilatus", min: 3, grund: "Gegenwind über den Alpen" },
    { art: "voegel", x: 12, y: 12, von: "7:05", bis: "7:11", grund: "Vogelschwarm über dem Fluss" },
    { art: "gewitter", x: 10, y: 8, von: "7:06", bis: "7:12", grund: "Gewitter über dem See" },
    { art: "gewitter", x: 11, y: 11, von: "7:10", bis: "7:16", grund: "Das Gewitter zieht weiter" },
    { art: "gewitter", x: 11, y: 14, von: "7:14", bis: "7:20", grund: "Das Gewitter zieht weiter" },
    { art: "nebel", flughafen: "Waldau", von: "7:10", bis: "7:25", grund: "Nebel in Waldau" },
    { art: "sperrung", x: 14, y: 7, von: "7:20", bis: "7:26", grund: "Schneeräumung" }
  ],
  orte: [
    { name: "Bauernhof", x: 13, y: 4, icon: "🏡" },
    { name: "Kirche", x: 17, y: 18, icon: "⛪" },
    { name: "Schule", x: 16, y: 20, icon: "🏫" },
    { name: "Zeltplatz", x: 5, y: 22, icon: "⛺" }
  ]
};
