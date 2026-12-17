/* Flugwelt · Waben 1–5, gross und dicht (17.12.2026, wie Kachel 1–5 in src/levels/flug-kachel.js).
   Waben-Koordinaten: x nach Osten, y schräg nach Südosten (Richtungen O NO NW W SW SO).
   Die Landschaft (gelaende) ist ein Raster aus Quadraten von Wabengrösse über das ganze Blatt. */
import { karte, wabenFlughafen, kurzPiste } from "./flug-netz.js";

const F = (id, typ, start, ziel, ab, o = {}) => ({ id, typ, start, ziel, ab, ...o });

/* ---------- Waben 1: Schräg über die Hügel ---------- */
const W1 = {
  kap: "Waben",
  form: "waben",
  name: "Waben 1: Schräg über die Hügel",
  story:
    "Auf Waben gibt es sechs Richtungen. Hinter Seebach teilt sich der Himmel: schräg hinauf nach Berlin, geradeaus nach Wien oder schräg hinunter nach Rom. Die «Säntis» fliegt nach Berlin, die «Pilatus» kommt aus Wien, die «Piccolo» startet auf der kurzen Piste vom Birrfeld nach London, und der Helikopter «Rega» kommt aus Rom auf seinen Platz H.",
  uhr: "7:00",
  schluss: "7:45",
  kacheln: karte("waben", {
    linien: [
      [[0, 2], "O1"],
      [[3, 2], "O2"],
      [[5, 2], "NO2"],
      [[5, 2], "O4"],
      [[5, 2], "SO3"],
      [[4, 2], "NO1"],
      [[2, 4], "O2 NO1"],
      [[2, 4], "W2 NW1 W1"]
    ],
    boden: [...wabenFlughafen(1, 2, 3, "Seebach"), ...kurzPiste(2, 4, "W", "O", "SO", "Birrfeld", "waben")],
    orte: { "0,2": "Richtung Paris", "7,0": "Richtung Berlin", "9,2": "Richtung Wien", "5,5": "Richtung Rom", "-1,3": "Richtung London" },
    plaetze: { "5,1": "Seebach" }
  }),
  flugzeuge: [
    F("Säntis", "A320", "Seebach A", "Richtung Berlin", "7:00"),
    F("Piccolo", "Propeller", "Birrfeld A", "Richtung London", "7:00"),
    F("Rega", "Helikopter", "Richtung Rom", "Seebach H", "7:01"),
    F("Pilatus", "A320", "Richtung Wien", "Seebach B", "7:02", { v: 400 })
  ],
  reisende: [
    { name: "Herr Brunner", von: "Richtung Wien", nach: "Seebach" },
    { name: "Lea", von: "Birrfeld", nach: "Richtung London" },
    { name: "Familie Graf", von: "Seebach", nach: "Richtung Berlin" }
  ],
  stoerungen: [{ art: "voegel", x: 5, y: 3, von: "7:05", bis: "7:11", grund: "Vogelschwarm über den Hügeln" }],
  orte: [
    { name: "Bauernhof", x: 7, y: 1, icon: "🏡" },
    { name: "Schule", x: 3, y: 3, icon: "🏫" }
  ],
  gelaende: {
    zeilen: ["WWWWWWLLLLLL", "WWWWWLLLLLLL", "LLLLLLLLLLLL", "LLLLLLLFFLLL", "LLLLLLLFFLLL", "LLLLLLLLLLLL"],
    deko: [
      ["boot", 2.2, 0.6, 0.5],
      ["segel", 4.0, 0.9, 0.6]
    ]
  }
};

/* ---------- Waben 2: Landen und starten im Tal ---------- */
const W2 = {
  kap: "Waben",
  form: "waben",
  name: "Waben 2: Landen und starten im Tal",
  story:
    "Zwei Flughäfen im Tal: Seebach oben und Lindau unten am See. Frau Rossi kommt mit der «Pilatus» aus Wien und steigt in Lindau in die «Föhn» nach Berlin um. Die «Eiger» landet in Seebach; gleich hinter Seebach ist die Strecke zweispurig, eine Spur pro Richtung. Um 7:05 zieht ein Gewitter über die Kreuzung nach Berlin: Dort darf dann niemand durch.",
  uhr: "7:00",
  schluss: "8:05",
  kacheln: karte("waben", {
    linien: [
      [[0, 1], "O1"],
      [[3, 1], "O7"],
      [[6, 1], "NO1"],
      [[4, 1], "SO3 O2"],
      [[9, 4], "NW3"],
      [[8, 4], "O3"],
      [[4, 3], "SW2"],
      [[5, 4], "SW1"]
    ],
    zweispurig: [[[5, 1], "O1"]],
    boden: [...wabenFlughafen(1, 1, 3, "Seebach"), ...wabenFlughafen(6, 4, 3, "Lindau")],
    orte: {
      "0,1": "Richtung Paris",
      "10,1": "Richtung Wien",
      "7,0": "Richtung Berlin",
      "11,4": "Richtung Mailand",
      "2,5": "Richtung Genua"
    },
    plaetze: { "4,5": "Lindau" }
  }),
  flugzeuge: [
    F("Säntis", "A320", "Seebach A", "Richtung Mailand", "7:00"),
    F("Rega", "Helikopter", "Richtung Genua", "Lindau H", "7:00"),
    F("Pilatus", "A320", "Richtung Wien", "Lindau A", "7:01", { v: 400 }),
    F("Eiger", "A350", "Richtung Berlin", "Seebach B", "7:03", { v: 400 }),
    F("Föhn", "A320", "Lindau B", "Richtung Berlin", "7:30")
  ],
  reisende: [
    { name: "Frau Rossi", von: "Richtung Wien", nach: "Richtung Berlin", ueber: "Lindau" },
    { name: "Herr Keller", von: "Richtung Berlin", nach: "Seebach" },
    { name: "Dr. Hug", von: "Richtung Genua", nach: "Lindau" },
    { name: "Familie Graf", von: "Seebach", nach: "Richtung Mailand" }
  ],
  stoerungen: [
    { art: "gewitter", x: 6, y: 1, von: "7:05", bis: "7:11", grund: "Gewitter über dem Tal" },
    { art: "voegel", x: 4, y: 3, von: "7:08", bis: "7:14", grund: "Vogelschwarm über dem Wald" }
  ],
  orte: [
    { name: "Kirche", x: 7, y: 2, icon: "⛪" },
    { name: "Bauernhof", x: 1, y: 3, icon: "🏡" }
  ],
  gelaende: {
    zeilen: ["LLLLLFFFFLLLLLL", "LLLLLLLLLLLLLLL", "LLLLLLWWWWLLLLL", "LLLLLLWWWWLLLLL", "LLLLLLLLLLLLLLL", "LLLLLLLLLLLLLLL"],
    deko: [["boot", 8.0, 3.1, 0.5]]
  }
};

/* ---------- Waben 3: Genf–Bern über den Jura ---------- */
const W3 = {
  kap: "Waben",
  form: "waben",
  name: "Waben 3: Genf–Bern über den Jura",
  story:
    "Zwischen Genf und Bern gibt es drei Wege: geradeaus, schräg hinauf über den Jura oder schräg hinunter am See entlang. Alle sind einspurig. Oben liegt Basel. Um 7:05 sperrt ein Gewitter den geraden Weg, und ab 7:15 liegt Nebel über Bern.",
  uhr: "7:00",
  schluss: "8:25",
  kacheln: karte("waben", {
    linien: [
      [[0, 3], "O1"],
      [[3, 3], "O7"],
      [[12, 3], "O2"],
      [[5, 3], "NO2 O2 SO2"],
      [[4, 3], "SO2 O4 NO1 NW1"],
      [[8, 1], "NO1 O1"],
      [[12, 0], "O1 SO3"],
      [[7, 1], "NO1"],
      [[13, 3], "SO2"],
      [[0, 1], "O4 SO2"]
    ],
    boden: [...wabenFlughafen(1, 3, 3, "Genf"), ...wabenFlughafen(10, 3, 3, "Bern"), ...wabenFlughafen(10, 0, 3, "Basel")],
    orte: {
      "0,3": "Richtung Paris",
      "14,3": "Richtung Wien",
      "8,0": "Richtung Hamburg",
      "13,5": "Richtung Rom",
      "0,1": "Richtung London"
    }
  }),
  flugzeuge: [
    F("Léman", "A320", "Genf A", "Bern A", "7:00"),
    F("Aare", "A320", "Bern B", "Genf B", "7:00"),
    F("Jura", "Propeller", "Richtung London", "Basel B", "7:00", { v: 200 }),
    F("Rhein", "A320", "Basel A", "Richtung Rom", "7:02"),
    F("Rhone", "A320", "Genf B", "Richtung Hamburg", "7:04"),
    F("Pilatus", "A350", "Richtung Paris", "Genf A", "7:08", { v: 400 })
  ],
  reisende: [
    { name: "Herr Keller", von: "Genf", nach: "Bern" },
    { name: "Familie Graf", von: "Bern", nach: "Genf" },
    { name: "Frau Rossi", von: "Richtung London", nach: "Basel" },
    { name: "Lea", von: "Basel", nach: "Richtung Rom" },
    { name: "Dr. Hug", von: "Richtung Paris", nach: "Genf" }
  ],
  stoerungen: [
    { art: "gewitter", x: 7, y: 3, von: "7:05", bis: "7:12", grund: "Gewitter über dem Mittelland" },
    { art: "voegel", x: 7, y: 5, von: "7:16", bis: "7:22", grund: "Vogelschwarm über dem See" },
    { art: "nebel", flughafen: "Bern", von: "7:15", bis: "7:30", grund: "Nebel in Bern" }
  ],
  orte: [
    { name: "Käserei", x: 8, y: 2, icon: "🧀" },
    { name: "Schloss", x: 12, y: 5, icon: "🏰" },
    { name: "Bauernhof", x: 2, y: 2, icon: "🏡" }
  ],
  gelaende: {
    zeilen: [
      "LLLLLLFFFFFFLLLLL",
      "LLLLLFFFFFFFLLLLL",
      "LLLLLLLLLLLLLLLLL",
      "LLLLLLLLLLLLLLLLL",
      "LLLLLLLWWWWLLLLLL",
      "LLLLLWWWWWWWLLLLL",
      "LLLLLLWWWWWLLLLLL"
    ],
    deko: [
      ["boot", 8.6, 5.6, 0.5],
      ["segel", 10.4, 5.3, 0.6]
    ]
  }
};

/* ---------- Waben 4: Springer und Helikopter über der Stadt ---------- */
const W4 = {
  kap: "Waben",
  form: "waben",
  name: "Waben 4: Springer und Helikopter über der Stadt",
  story:
    "Die «Rega» bringt Dr. Hug in die Stadt, die «Piccolo» bringt Springer vom Birrfeld zur Allmend und landet wieder, und der Zeppelin «Bodensee» schwebt schräg von Hamburg nach Rom über alle Kreuzungen. In Seebach wird um 7:22 die Piste geräumt, und über dem Land ziehen Gewitter und Vögel.",
  uhr: "7:00",
  schluss: "8:10",
  kacheln: karte("waben", {
    linien: [
      [[0, 2], "O1"],
      [[3, 2], "O10"],
      [[7, 0], "SO8"],
      [[-2, 5], "O12"],
      [[4, 2], "SW3"],
      [[4, 2], "NO1"],
      [[10, 2], "SO2"],
      [[4, 7], "W1 NO2"],
      [[4, 7], "O3"],
      [[3, 7], "W1"]
    ],
    boden: [...wabenFlughafen(1, 2, 3, "Seebach"), ...kurzPiste(4, 7, "W", "O", "SO", "Birrfeld", "waben")],
    orte: {
      "0,2": "Richtung Paris",
      "13,2": "Richtung Wien",
      "7,0": "Richtung Hamburg",
      "7,8": "Richtung Rom",
      "-2,5": "Richtung London",
      "10,5": "Richtung Berlin",
      "10,4": "Stadt"
    },
    sprung: { "2,7": "Allmend" },
    plaetze: { "5,1": "Seebach" }
  }),
  flugzeuge: [
    F("Säntis", "A320", "Seebach A", "Richtung Berlin", "7:00"),
    F("Piccolo", "Propeller", "Birrfeld A", "Birrfeld A", "7:00", { halte: ["Allmend"] }),
    F("Rega", "Helikopter", "Richtung Rom", "Stadt", "7:00"),
    F("Pilatus", "A320", "Richtung London", "Seebach B", "7:01", { v: 400 }),
    F("Bodensee", "Zeppelin", "Richtung Hamburg", "Richtung Rom", "7:03"),
    F("Eiger", "A350", "Richtung Wien", "Seebach A", "7:08", { v: 400 }),
    F("Föhn", "A320", "Seebach B", "Richtung Paris", "7:40")
  ],
  reisende: [
    { name: "Dr. Hug", von: "Richtung Rom", nach: "Stadt" },
    { name: "Frau Rossi", von: "Richtung London", nach: "Richtung Paris", ueber: "Seebach" },
    { name: "Herr Brunner", von: "Seebach", nach: "Richtung Berlin" },
    { name: "Lea", von: "Richtung Wien", nach: "Seebach" },
    { name: "Familie Meier", von: "Richtung Hamburg", nach: "Richtung Rom" }
  ],
  stoerungen: [
    { art: "voegel", x: 7, y: 3, von: "7:04", bis: "7:10", grund: "Vogelschwarm über den Feldern" },
    { art: "gewitter", x: 5, y: 5, von: "7:08", bis: "7:14", grund: "Gewitter über dem Land" },
    { art: "gewitter", x: 3, y: 5, von: "7:12", bis: "7:18", grund: "Das Gewitter zieht weiter" },
    { art: "sperrung", x: 2, y: 2, von: "7:22", bis: "7:28", grund: "Schneeräumung" }
  ],
  orte: [
    { name: "Kirche", x: 11, y: 3, icon: "⛪" },
    { name: "Schule", x: 5, y: 3, icon: "🏫" },
    { name: "Zeltplatz", x: 0, y: 7, icon: "⛺" }
  ],
  gelaende: {
    zeilen: [
      "LLLLLLLLLLLFFFLL",
      "LLLLLLLLLLLFFFLL",
      "LLLLLLLLLLLLLLLL",
      "LLLLLLLLLLLLLSLL",
      "LLLLLLLLLLLLSSLL",
      "LLLLLLLLLLLLLLLL",
      "WWLLLLLLLLLLLLLL",
      "WWWLLLLLLLLLLLLL",
      "WWWWLLLLLLLLLLLL"
    ],
    deko: [["boot", 1.0, 7.5, 0.5]]
  }
};

/* ---------- Waben 5: Der volle Himmel ---------- */
const W5 = {
  kap: "Waben",
  form: "waben",
  name: "Waben 5: Der volle Himmel",
  story:
    "Drei Flughäfen, acht Flüge und viele Reisende. Der A380 «Riese» passt nur an Gate A in Genf und auf die breiten Pistenenden. Zwischen Genf und Bern ist der gerade Weg zweispurig, der Umweg über den Jura einspurig. Frau Rossi kommt aus Hamburg und steigt in Lugano in die «Föhn» nach Wien um. Gewitter, Vögel, Nebel in Lugano und Schneeräumung in Genf: Startfreigaben, Landefreigaben, Routen – und wenn nichts mehr geht, die Warteschlaufe.",
  uhr: "7:00",
  schluss: "8:40",
  kacheln: karte("waben", {
    linien: [
      [[0, 3], "O1"],
      [[4, 3], "O7"],
      [[5, 3], "NO2 O3 SO2"],
      [[13, 3], "O3"],
      [[8, 1], "NW1"],
      [[0, 1], "O7"],
      [[10, 3], "SW5 O1"],
      [[8, 8], "O1 NO5"],
      [[9, 8], "SO2"],
      [[5, 8], "SW2"],
      [[7, 6], "O4"],
      [[10, 7], "SO1"]
    ],
    zweispurig: [[[6, 3], "O4"]],
    boden: [
      ...wabenFlughafen(1, 3, 4, "Genf", { gross: true, breit: true }),
      ...wabenFlughafen(11, 3, 3, "Bern"),
      ...wabenFlughafen(6, 8, 3, "Lugano")
    ],
    orte: {
      "0,3": "Richtung Paris",
      "16,3": "Richtung Wien",
      "8,0": "Richtung Hamburg",
      "0,1": "Richtung London",
      "9,10": "Richtung Rom",
      "3,10": "Richtung Genua"
    },
    plaetze: { "10,8": "Lugano" }
  }),
  flugzeuge: [
    F("Riese", "A380", "Genf A", "Richtung Hamburg", "7:00"),
    F("Aare", "A320", "Bern A", "Genf B", "7:00"),
    F("Rega", "Helikopter", "Richtung Genua", "Lugano H", "7:00"),
    F("Pilatus", "A350", "Richtung Hamburg", "Lugano B", "7:01", { v: 400 }),
    F("Rhone", "A320", "Bern B", "Richtung Rom", "7:02"),
    F("Ticino", "A320", "Lugano A", "Richtung London", "7:03"),
    F("Eiger", "A350", "Richtung Wien", "Genf D", "7:05", { v: 400 }),
    F("Föhn", "A320", "Lugano B", "Richtung Wien", "7:35")
  ],
  reisende: [
    { name: "Frau Rossi", von: "Richtung Hamburg", nach: "Richtung Wien", ueber: "Lugano" },
    { name: "Herr Keller", von: "Bern", nach: "Genf" },
    { name: "Familie Meier", von: "Genf", nach: "Richtung Hamburg" },
    { name: "Lea", von: "Richtung Wien", nach: "Genf" },
    { name: "Dr. Hug", von: "Bern", nach: "Richtung Rom" }
  ],
  stoerungen: [
    { art: "verspaetung", flugzeug: "Eiger", min: 3, grund: "Gegenwind über den Alpen" },
    { art: "gewitter", x: 9, y: 6, von: "7:06", bis: "7:12", grund: "Gewitter über den Bergen" },
    { art: "gewitter", x: 8, y: 5, von: "7:10", bis: "7:16", grund: "Das Gewitter zieht weiter" },
    { art: "voegel", x: 12, y: 5, von: "7:18", bis: "7:24", grund: "Vogelschwarm über dem Pass" },
    { art: "nebel", flughafen: "Lugano", von: "7:14", bis: "7:26", grund: "Nebel in Lugano" },
    { art: "sperrung", x: 2, y: 3, von: "7:24", bis: "7:30", grund: "Schneeräumung" }
  ],
  orte: [
    { name: "Käserei", x: 9, y: 2, icon: "🧀" },
    { name: "Kirche", x: 4, y: 6, icon: "⛪" },
    { name: "Bauernhof", x: 14, y: 5, icon: "🏡" }
  ],
  gelaende: {
    zeilen: [
      "LLLLLLLFFFFFFLLLLLL",
      "LLLLLLFFFFFFFLLLLLL",
      "LLLLLLLLLLLLLLLLLLL",
      "LLLLLLLLLLLLLLLLLLL",
      "LLLLLLLLLLLLLLLLLLL",
      "LWWWWLLLLLLLLLLFFFL",
      "WWWWWWLLLLLLLLFFFFL",
      "LWWWWLLLLLLLLLLFFLL",
      "LLLLLLLLLLLLLLLLLLL",
      "LLLLLLLLWWWWWLLLLLL",
      "LLLLLLLWWWWWWWLLLLL"
    ],
    deko: [
      ["boot", 2.6, 6.3, 0.5],
      ["segel", 10.6, 9.6, 0.6]
    ]
  }
};

export const WABEN_LEVELS = [W1, W2, W3, W4, W5];
