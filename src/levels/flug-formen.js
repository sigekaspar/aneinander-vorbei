/* Flugwelt in den drei Formen wie die Strasse: «Eine Strecke», Kachel und Waben (je 5 Levels).
   Massstab: 1 Kachel/Wabe = 15 cm = 5 Felder zu 3 cm. In der Luft 1 Feld pro Runde = 100 km/h, am Boden 1 Strich = 10 km/h.
   Regeln wie in der Flugwelt (src/engine/flug.js), Kacheln siehe src/engine/flugform.js.
   Ganz am Schluss (damit die Sterne der anderen Levels bleiben): die nachgebaute gezeichnete Flugkarte (Kachel 6). */
import { ZEICHNUNG, MORGEN } from "./flug-zeichnung.js";

/* Luft */
const S = (x, y, a, b, o = {}) => ({ x, y, art: "strecke", arme: [a, b], ...o });
const X = (x, y, ...arme) => ({ x, y, art: "luftkreuzung", arme });
const O = (x, y, a, ort, o = {}) => ({ x, y, art: "ort", arme: [a], ort, ...o });
const SP = (x, y, a, ort) => O(x, y, a, ort, { sprung: true });
const PL = (x, y, a) => ({ x, y, art: "platz", arme: [a] });
/* Boden */
const P = (x, y, a, b, o = {}) => ({ x, y, art: "piste", arme: [a, b], ...o });
const PE = (x, y, aussen, innen, seite, o = {}) => ({ x, y, art: "pistenende", arme: [aussen, innen, seite], ...o });
const KP = (x, y, a, b, seite, o = {}) => ({ x, y, art: "kurzpiste", arme: [a, b, seite], ...o });
const V = (x, y, a, b, o = {}) => ({ x, y, art: "vorfeld", arme: [a, b], ...o });
const G = (x, y, a, o = {}) => ({ x, y, art: "gate", arme: [a], ...o });
/* Flugzeuge */
const F = (id, typ, start, ziel, o = {}) => ({ id, typ, start, ziel, ...o });

/* Flughafen auf Kacheln: Piste von x bis x+n-1 auf Reihe y, Vorfeld mit Gates darunter (o.extra: noch ein Gate rechts) */
const kachelFlughafen = (x, y, n, name, o = {}) => {
  const out = [];
  for (let q = 0; q < n; q++) {
    if (q === 0)
      out.push(PE(x, y, "W", "O", "S", { flughafen: name, ...(o.halte ? { ort: o.halte } : {}), ...(o.breit ? { breit: true } : {}) }));
    else if (q === n - 1) out.push(PE(x + q, y, "O", "W", "S", o.breit ? { breit: true } : {}));
    else out.push(P(x + q, y, "W", "O"));
    const v = V(x + q, y + 1, q === 0 ? "N" : "W", q === n - 1 ? "N" : "O", q === 0 && o.gross ? { gross: true } : {});
    if (q === n - 1 && o.extra) v.arme.push("O");
    out.push(v);
  }
  if (o.extra) out.push(G(x + n, y + 1, "W"));
  return out;
};
/* Flughafen auf Waben: Piste von x bis x+n-1 auf Reihe y, Vorfeld in der Reihe darunter (eine Wabe weniger, o.extra: noch ein Gate rechts) */
const wabenFlughafen = (x, y, n, name, o = {}) => {
  const out = [];
  for (let q = 0; q < n; q++) {
    if (q === 0)
      out.push(PE(x, y, "W", "O", "SO", { flughafen: name, ...(o.halte ? { ort: o.halte } : {}), ...(o.breit ? { breit: true } : {}) }));
    else if (q === n - 1) out.push(PE(x + q, y, "O", "W", "SW", o.breit ? { breit: true } : {}));
    else out.push(P(x + q, y, "W", "O"));
  }
  for (let q = 0; q < n - 1; q++) {
    const v = V(x + q, y + 1, q === 0 ? "NW" : "W", q === n - 2 ? "NO" : "O", q === 0 && o.gross ? { gross: true } : {});
    if (q === n - 2 && o.extra) v.arme.push("O");
    out.push(v);
  }
  if (o.extra) out.push(G(x + n - 1, y + 1, "W"));
  return out;
};

export const FORM_LEVELS = [
  /* ---------- Eine Strecke: hin und her ---------- */
  {
    kap: "Strecke",
    form: "strecke",
    name: "Strecke 1: Zur Piste",
    story:
      "Die «Säntis» steht an Gate A in Seebach. Auf dem schraffierten Vorfeld zieht sie der Schlepper (bis 50 km/h). Sobald sie nach vorne zeigt, rollt sie selbst: 0 – 20 – 40 km/h, bis zur Haltelinie vor der Piste 2.",
    abschnitte: [
      ["ort", "Richtung Paris"],
      ["strecke", 1],
      ["piste", 2, "Seebach", { halte: "Haltelinie 2" }],
      ["strecke", 1],
      ["ort", "Richtung Wien"]
    ],
    flugzeuge: [F("Säntis", "A320", "Seebach A", "Haltelinie 2")]
  },
  {
    kap: "Strecke",
    form: "strecke",
    name: "Strecke 2: Der erste Start",
    story:
      "Die «Säntis» fliegt nach Wien. Der Tower gibt die Startfreigabe 🛫. Auf der Piste anfahren in 20er-Schritten, bei 140 km/h hebt sie ab. In der Luft geht es in 100er-Schritten: ein Feld pro Runde sind 100 km/h. Der Helikopter «Rega» startet ohne Freigabe auf seinem Platz H und fliegt nach Paris.",
    abschnitte: [
      ["ort", "Richtung Paris"],
      ["strecke", 1],
      ["heli", "Seebach"],
      ["piste", 2, "Seebach"],
      ["strecke", 2],
      ["ort", "Richtung Wien"]
    ],
    flugzeuge: [F("Säntis", "A320", "Seebach A", "Richtung Wien"), F("Rega", "Helikopter", "Seebach H", "Richtung Paris")]
  },
  {
    kap: "Strecke",
    form: "strecke",
    name: "Strecke 3: Einer startet, einer landet",
    story:
      "Die «Pilatus» kommt aus Paris mit 400 km/h. Die Piste ist 2 Kacheln lang (10 Felder): Aufsetzen geht bis 400 km/h, dann jede Runde 100 weniger. Gleichzeitig will die «Säntis» nach Wien. Auf der Piste darf immer nur ein Flugzeug sein.",
    abschnitte: [
      ["ort", "Richtung Paris"],
      ["strecke", 2],
      ["piste", 2, "Seebach"],
      ["strecke", 2],
      ["ort", "Richtung Wien"]
    ],
    flugzeuge: [F("Pilatus", "A320", "Richtung Paris", "Seebach B", { v: 400 }), F("Säntis", "A320", "Seebach A", "Richtung Wien")]
  },
  {
    kap: "Strecke",
    form: "strecke",
    name: "Strecke 4: Genf–Bern",
    story:
      "Zwei Flughäfen, zwei Tower. Der grosse A380 «Riese» fliegt von Genf nach Paris, die «Aare» von Bern nach Genf. Der Riese passt nur an Gate A und auf die breiten Pistenenden. Die Strecke zwischen Genf und Bern ist einspurig: Gegenverkehr ist verboten. Wer wartet am Boden, wer kreist in der Warteschlaufe?",
    abschnitte: [
      ["ort", "Richtung Paris"],
      ["piste", 2, "Genf", { gross: true, breit: true }],
      ["strecke", 2],
      ["piste", 2, "Bern"],
      ["ort", "Richtung Wien"]
    ],
    flugzeuge: [F("Riese", "A380", "Genf A", "Richtung Paris"), F("Aare", "A320", "Bern B", "Genf B")]
  },
  {
    kap: "Strecke",
    form: "strecke",
    name: "Strecke 5: Die Springer",
    story:
      "Das Propellerflugzeug «Piccolo» bringt Fallschirmspringer vom kleinen Flugplatz Birrfeld zur Allmend: über der Allmend eine Schlaufe (1 Minute), dann zurück. Ihm reicht die kurze Piste, es hebt schon bei 100 km/h ab. In Seebach startet die «Säntis» nach Wien, die «Pilatus» kommt von dort.",
    abschnitte: [
      ["ort", "Richtung Paris"],
      ["kurzpiste", "Birrfeld"],
      ["strecke", 1],
      ["sprung", "Allmend"],
      ["strecke", 1],
      ["piste", 2, "Seebach"],
      ["strecke", 2],
      ["ort", "Richtung Wien"]
    ],
    flugzeuge: [
      F("Piccolo", "Propeller", "Birrfeld A", "Birrfeld A", { halte: ["Allmend"] }),
      F("Säntis", "A320", "Seebach A", "Richtung Wien"),
      F("Pilatus", "A320", "Richtung Wien", "Seebach B", { v: 400, ab: 2 })
    ]
  },

  /* ---------- Kacheln ---------- */
  {
    kap: "Kachel",
    form: "kachel",
    name: "Kachel 1: Um die Ecke",
    story:
      "Die «Säntis» startet auf der Piste 2 nach Osten und biegt in der Luft nach Norden ab, Richtung Hamburg. In Kurven fliegt sie gleich schnell wie geradeaus.",
    kacheln: [O(0, 1, "O", "Richtung Paris"), ...kachelFlughafen(1, 1, 2, "Seebach"), S(3, 1, "W", "N"), O(3, 0, "S", "Richtung Hamburg")],
    flugzeuge: [F("Säntis", "A320", "Seebach A", "Richtung Hamburg")]
  },
  {
    kap: "Kachel",
    form: "kachel",
    name: "Kachel 2: Die Luftkreuzung",
    story:
      "Nach der Piste kommt eine Kreuzung in der Luft. Dort wählt jede Pilotin selbst: nach Norden oder nach Osten. Die «Pilatus» landet aus Paris, die «Säntis» fliegt nach Wien, das Propellerflugzeug «Piccolo» nach Hamburg.",
    kacheln: [
      O(0, 1, "O", "Richtung Paris"),
      ...kachelFlughafen(1, 1, 2, "Seebach", { extra: true }),
      X(3, 1, "W", "N", "O"),
      O(3, 0, "S", "Richtung Hamburg"),
      S(4, 1, "W", "O"),
      O(5, 1, "W", "Richtung Wien")
    ],
    flugzeuge: [
      F("Säntis", "A320", "Seebach A", "Richtung Wien"),
      F("Pilatus", "A320", "Richtung Paris", "Seebach D", { v: 400, ab: 1 }),
      F("Piccolo", "Propeller", "Seebach B", "Richtung Hamburg", { ab: 2 })
    ]
  },
  {
    kap: "Kachel",
    form: "kachel",
    name: "Kachel 3: Zwei Wege nach Bern",
    story:
      "Von Genf nach Bern gibt es zwei Strecken: die kurze unten und die lange oben über den Jura. Beide sind einspurig. Die «Léman» fliegt nach Bern, die «Aare» nach Genf. Wählt die Strecken so, dass es keinen Gegenverkehr gibt.",
    kacheln: [
      O(0, 1, "O", "Richtung Paris"),
      ...kachelFlughafen(1, 1, 2, "Genf"),
      X(3, 1, "W", "N", "O"),
      S(4, 1, "W", "O"),
      X(5, 1, "W", "N", "O"),
      S(3, 0, "S", "O"),
      S(4, 0, "W", "O"),
      S(5, 0, "W", "S"),
      ...kachelFlughafen(6, 1, 2, "Bern"),
      O(8, 1, "W", "Richtung Wien")
    ],
    flugzeuge: [F("Léman", "A320", "Genf A", "Bern A"), F("Aare", "A320", "Bern B", "Genf B")]
  },
  {
    kap: "Kachel",
    form: "kachel",
    name: "Kachel 4: Springer und Helikopter",
    story:
      "Der Helikopter «Rega» startet auf seinem eigenen Platz H – ohne Schlepper und ohne Freigabe. Die «Piccolo» bringt Springer vom kleinen Flugplatz Birrfeld zur Allmend und landet wieder. Die «Säntis» fliegt nach Wien. Wer fliegt zuerst über die Kreuzungen?",
    kacheln: [
      O(0, 1, "O", "Richtung Paris"),
      ...kachelFlughafen(1, 1, 2, "Seebach"),
      X(3, 1, "W", "N", "O", "S"),
      SP(3, 0, "S", "Allmend"),
      PL(3, 2, "N"),
      X(4, 1, "W", "O", "S"),
      O(5, 1, "W", "Richtung Wien"),
      S(4, 2, "N", "S"),
      KP(4, 3, "N", "S", "O", { flughafen: "Birrfeld" }),
      G(5, 3, "W")
    ],
    flugzeuge: [
      F("Rega", "Helikopter", "Seebach H", "Richtung Wien"),
      F("Piccolo", "Propeller", "Birrfeld A", "Birrfeld A", { halte: ["Allmend"] }),
      F("Säntis", "A320", "Seebach A", "Richtung Wien", { ab: 1 })
    ]
  },

  {
    kap: "Kachel",
    form: "kachel",
    name: "Kachel 5: Der grosse Tag",
    story:
      "Der A380 ist so gross, dass er nur an Gate A und auf die breiten Rollwege passt. Die Strecke nach Wien ist zweispurig: eine Spur pro Richtung. Dazu landet die «Pilatus», und die «Piccolo» bringt Springer vom Birrfeld zur Allmend.",
    kacheln: [
      O(0, 1, "O", "Richtung Paris"),
      ...kachelFlughafen(1, 1, 2, "Seebach", { gross: true, breit: true }),
      X(3, 1, "W", "N", "O"),
      SP(3, 0, "S", "Allmend"),
      X(4, 1, "W", "O", "S"),
      S(5, 1, "W", "O", { spur: 2 }),
      O(6, 1, "W", "Richtung Wien"),
      S(4, 2, "N", "S"),
      KP(4, 3, "N", "S", "O", { flughafen: "Birrfeld" }),
      G(5, 3, "W")
    ],
    flugzeuge: [
      F("Riese", "A380", "Seebach A", "Richtung Wien"),
      F("Pilatus", "A320", "Richtung Wien", "Seebach B", { v: 400, ab: 1 }),
      F("Piccolo", "Propeller", "Birrfeld A", "Birrfeld A", { halte: ["Allmend"], ab: 2 })
    ]
  },

  /* ---------- Waben ---------- */
  {
    kap: "Waben",
    form: "waben",
    name: "Waben 1: Schräg in den Himmel",
    story:
      "Auf Waben gibt es sechs Richtungen. Die «Säntis» startet in Seebach nach Osten und dreht dann schräg nach Nordosten, Richtung Berlin.",
    kacheln: [
      O(0, 1, "O", "Richtung Paris"),
      ...wabenFlughafen(1, 1, 2, "Seebach", { extra: true }),
      S(3, 1, "W", "NO"),
      O(4, 0, "SW", "Richtung Berlin")
    ],
    flugzeuge: [F("Säntis", "A320", "Seebach A", "Richtung Berlin")]
  },
  {
    kap: "Waben",
    form: "waben",
    name: "Waben 2: Landen und starten",
    story:
      "Die «Pilatus» landet aus Paris (bis 400 km/h), die «Säntis» startet nach Wien. Nach der Piste teilt sich der Himmel: nach Berlin oder nach Wien.",
    kacheln: [
      O(0, 1, "O", "Richtung Paris"),
      S(1, 1, "W", "O"),
      ...wabenFlughafen(2, 1, 2, "Seebach", { extra: true }),
      X(4, 1, "W", "O", "NO"),
      O(5, 0, "SW", "Richtung Berlin"),
      O(5, 1, "W", "Richtung Wien")
    ],
    flugzeuge: [F("Pilatus", "A320", "Richtung Paris", "Seebach B", { v: 400 }), F("Säntis", "A320", "Seebach A", "Richtung Wien")]
  },
  {
    kap: "Waben",
    form: "waben",
    name: "Waben 3: Genf–Bern über den Jura",
    story:
      "Zwischen Genf und Bern gibt es eine kurze Strecke und eine lange über den Jura. Beide sind einspurig. Drei Flugzeuge: zwei nach Bern, eines nach Genf.",
    kacheln: [
      O(0, 1, "O", "Richtung Paris"),
      ...wabenFlughafen(1, 1, 2, "Genf", { extra: true }),
      X(3, 1, "W", "O", "NO"),
      S(4, 1, "W", "O"),
      X(5, 1, "W", "O", "NW"),
      S(4, 0, "SW", "O"),
      S(5, 0, "W", "SO"),
      ...wabenFlughafen(6, 1, 2, "Bern", { extra: true }),
      O(8, 1, "W", "Richtung Wien")
    ],
    flugzeuge: [
      F("Léman", "A320", "Genf A", "Bern A"),
      F("Aare", "A320", "Bern B", "Genf B"),
      F("Rhone", "A320", "Genf B", "Bern B", { ab: 2 })
    ]
  },
  {
    kap: "Waben",
    form: "waben",
    name: "Waben 4: Springer und Helikopter",
    story:
      "Der Helikopter «Rega» fliegt vom Platz H nach Wien, die «Piccolo» bringt Springer vom Birrfeld zur Allmend, die «Säntis» fliegt nach Wien. Auf den Waben liegt die kurze Piste schräg.",
    kacheln: [
      O(0, 1, "O", "Richtung Paris"),
      ...wabenFlughafen(1, 1, 2, "Seebach", { extra: true }),
      X(3, 1, "W", "O", "NO", "SO"),
      SP(4, 0, "SW", "Allmend"),
      PL(3, 2, "NW"),
      X(4, 1, "W", "O", "SO"),
      O(5, 1, "W", "Richtung Wien"),
      S(4, 2, "NW", "SO"),
      KP(4, 3, "NW", "SO", "O", { flughafen: "Birrfeld" }),
      G(5, 3, "W")
    ],
    flugzeuge: [
      F("Rega", "Helikopter", "Seebach H", "Richtung Wien"),
      F("Piccolo", "Propeller", "Birrfeld A", "Birrfeld A", { halte: ["Allmend"] }),
      F("Säntis", "A320", "Seebach A", "Richtung Wien", { ab: 1 })
    ]
  },

  {
    kap: "Waben",
    form: "waben",
    name: "Waben 5: Der volle Himmel",
    story:
      "Zwei Flughäfen, ein A380 und drei Linienflüge. Zwischen Genf und Bern ist die kurze Strecke zweispurig, der Umweg über den Jura einspurig. Startfreigaben, Landefreigaben, Routen – und wenn nichts mehr geht, die Warteschlaufe.",
    kacheln: [
      O(0, 1, "O", "Richtung Paris"),
      ...wabenFlughafen(1, 1, 2, "Genf", { gross: true, breit: true, extra: true }),
      X(3, 1, "W", "O", "NO"),
      S(4, 1, "W", "O", { spur: 2 }),
      X(5, 1, "W", "O", "NW"),
      S(4, 0, "SW", "O"),
      S(5, 0, "W", "SO"),
      ...wabenFlughafen(6, 1, 2, "Bern", { extra: true }),
      O(8, 1, "W", "Richtung Wien")
    ],
    flugzeuge: [
      F("Riese", "A380", "Genf A", "Richtung Paris"),
      F("Aare", "A320", "Bern A", "Genf A"),
      F("Rhone", "A320", "Bern B", "Richtung Wien", { ab: 1 }),
      F("Pilatus", "A320", "Richtung Wien", "Bern A", { v: 400, ab: 6 })
    ]
  },

  /* ---------- Kachel 6: nach der gezeichneten Karte (Foto 15.12.2026) ---------- */
  ZEICHNUNG,
  /* ---------- Kachel 7: Detailstufe der Strasse (Flugplan, Reisende, Störungen) ---------- */
  MORGEN
];
