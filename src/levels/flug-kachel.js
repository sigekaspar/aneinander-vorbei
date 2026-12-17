/* Flugwelt · Kachel 1–5, gross und dicht (17.12.2026, Rückmeldung: «So stelle ich mir eine richtige Flugwelt vor» zu
   «Ein Morgen über dem See» → alle Flugwelt-Levels grösser und komplexer).
   Jedes Level: Landschaft, mehrere Flughäfen, Flugplan mit Uhrzeiten, Reisende (teils mit Umsteigen), Störungen mit Durchsage.
   Von Kachel 1 bis 5 wird die Karte grösser und der Himmel voller. Werkzeug für die Karten: src/levels/flug-netz.js */
import { karte, kachelFlughafen, kurzPiste } from "./flug-netz.js";

const F = (id, typ, start, ziel, ab, o = {}) => ({ id, typ, start, ziel, ab, ...o });

/* ---------- Kachel 1: Rund um den Hafen (11 × 8) ---------- */
const K1 = {
  kap: "Kachel",
  form: "kachel",
  name: "Kachel 1: Rund um den Hafen",
  story:
    "7 Uhr in Seebach am See. Die «Säntis» fliegt nach Wien, die «Pilatus» kommt aus Hamburg. Das Propellerflugzeug «Piccolo» startet auf der kurzen Piste vom Birrfeld, und der Helikopter «Rega» landet auf seinem Platz H. In den Kurven fliegen alle gleich schnell wie geradeaus. An jeder Kreuzung wählt ihr selbst, wohin es geht.",
  uhr: "7:00",
  schluss: "7:55",
  kacheln: karte("kachel", {
    linien: [
      [[0, 3], "O2"],
      [[3, 3], "O7"],
      [[5, 0], "S3"],
      [[5, 3], "S3 W3"],
      [[1, 3], "S3 O1"],
      [[5, 4], "O1"],
      [[8, 3], "S4"]
    ],
    boden: [...kachelFlughafen(2, 3, 2, "Seebach"), ...kurzPiste(2, 6, "W", "O", "S", "Birrfeld")],
    orte: { "0,3": "Richtung Paris", "10,3": "Richtung Wien", "5,0": "Richtung Hamburg", "8,7": "Richtung Rom" },
    plaetze: { "6,4": "Seebach" }
  }),
  flugzeuge: [
    F("Säntis", "A320", "Seebach A", "Richtung Wien", "7:00"),
    F("Piccolo", "Propeller", "Birrfeld A", "Richtung Hamburg", "7:00"),
    F("Pilatus", "A320", "Richtung Hamburg", "Seebach B", "7:03", { v: 400 }),
    F("Rega", "Helikopter", "Richtung Rom", "Seebach H", "7:02")
  ],
  reisende: [
    { name: "Herr Brunner", von: "Richtung Hamburg", nach: "Seebach" },
    { name: "Lea", von: "Birrfeld", nach: "Richtung Hamburg" },
    { name: "Frau Meier", von: "Seebach", nach: "Richtung Wien" }
  ],
  stoerungen: [{ art: "voegel", x: 5, y: 5, von: "7:06", bis: "7:12", grund: "Vogelschwarm über dem Hafen" }],
  orte: [
    { name: "Hafen", x: 6, y: 2, icon: "⚓" },
    { name: "Bauernhof", x: 8, y: 1, icon: "🏡" },
    { name: "Schule", x: 3, y: 5, icon: "🏫" }
  ],
  gelaende: {
    zeilen: ["WWWWWLLLLLL", "WWWWWLLLLLL", "WWWWWLLLLLL", "LLLLLLLLLLL", "LLLLLLLLFFL", "LLLLLLLLFFL", "LLLLLLLLLLL", "LLLLLLLLLLL"],
    inseln: [[2.2, 1.0, 0.45, 0.35]],
    deko: [
      ["boot", 3.6, 1.6, 0.6],
      ["segel", 1.4, 2.2, 0.6],
      ["fisch", 4.2, 0.6, 0.5]
    ]
  }
};

/* ---------- Kachel 2: Die Luftkreuzungen (13 × 9) ---------- */
const K2 = {
  kap: "Kachel",
  form: "kachel",
  name: "Kachel 2: Die Luftkreuzungen",
  story:
    "Über dem Hügelsee kreuzen sich vier Fluglinien. Seebach liegt im Westen, Talwil im Süden. Frau Rossi kommt mit der «Pilatus» aus Hamburg und steigt in Talwil in die «Föhn» nach London um. Die «Eiger» hat Verspätung. Und um 7:04 zieht ein Gewitter über die mittlere Kreuzung: Dort darf dann niemand durch. Wer nimmt welchen Weg?",
  uhr: "7:00",
  schluss: "8:05",
  kacheln: karte("kachel", {
    linien: [
      [[0, 2], "O2"],
      [[3, 2], "O9"],
      [[0, 4], "O12"],
      [[5, 0], "S8"],
      [[7, 2], "S4 O1"],
      [[9, 6], "O1 N2"],
      [[10, 6], "S2"],
      [[7, 5], "O1"]
    ],
    boden: kachelFlughafen(2, 2, 2, "Seebach").concat(kachelFlughafen(8, 6, 2, "Talwil")),
    orte: {
      "0,2": "Richtung Paris",
      "12,2": "Richtung Wien",
      "0,4": "Richtung London",
      "12,4": "Richtung Berlin",
      "5,0": "Richtung Hamburg",
      "5,8": "Richtung Genua",
      "10,8": "Richtung Rom"
    },
    plaetze: { "8,5": "Talwil" }
  }),
  flugzeuge: [
    F("Säntis", "A320", "Seebach A", "Richtung Genua", "7:00"),
    F("Rega", "Helikopter", "Richtung Wien", "Talwil H", "7:00"),
    F("Pilatus", "A320", "Richtung Hamburg", "Talwil A", "7:01", { v: 400 }),
    F("Eiger", "A350", "Richtung Berlin", "Seebach B", "7:02", { v: 400 }),
    F("Föhn", "A320", "Talwil B", "Richtung London", "7:30")
  ],
  reisende: [
    { name: "Frau Rossi", von: "Richtung Hamburg", nach: "Richtung London", ueber: "Talwil" },
    { name: "Herr Keller", von: "Richtung Berlin", nach: "Seebach" },
    { name: "Dr. Hug", von: "Richtung Wien", nach: "Talwil" },
    { name: "Familie Graf", von: "Seebach", nach: "Richtung Genua" }
  ],
  stoerungen: [
    { art: "verspaetung", flugzeug: "Eiger", min: 3, grund: "Gegenwind" },
    { art: "gewitter", x: 7, y: 4, von: "7:04", bis: "7:10", grund: "Gewitter über dem Hügelsee" }
  ],
  orte: [
    { name: "Bauernhof", x: 11, y: 6, icon: "🏡" },
    { name: "Kirche", x: 3, y: 6, icon: "⛪" },
    { name: "Zeltplatz", x: 8, y: 8, icon: "⛺" }
  ],
  gelaende: {
    zeilen: [
      "LLLLLLLLLLLLL",
      "LLLLLLWWWWLLL",
      "LLLLLWWWWWWLL",
      "LLLLLWWTTWWLL",
      "LLLLLWWWWWWLL",
      "LLLLLLWWWWLLL",
      "FFLLLLLLLLLLL",
      "FFFLLLLLLLLLL",
      "FFLLLLLLLLLLL"
    ],
    inseln: [[8.5, 3.4, 0.4, 0.3]],
    deko: [
      ["boot", 6.4, 1.6, 0.5],
      ["fisch", 9.6, 4.6, 0.5],
      ["segel", 6.6, 5.4, 0.6]
    ]
  }
};

/* ---------- Kachel 3: Drei Wege nach Bern (15 × 10) ---------- */
const K3 = {
  kap: "Kachel",
  form: "kachel",
  name: "Kachel 3: Drei Wege nach Bern",
  story:
    "Von Genf nach Bern gibt es drei Wege: den kurzen in der Mitte, den langen über den Jura und den Umweg über den See. Alle sind einspurig: Gegenverkehr ist verboten. Im Norden liegt Basel. Die «Léman» fliegt nach Bern, die «Aare» nach Genf, die «Rhein» von Basel nach Rom. Um 7:05 sperrt ein Gewitter den kurzen Weg, und ab 7:15 liegt Nebel über Bern: Dort aufsetzen geht dann nur noch langsam.",
  uhr: "7:00",
  schluss: "8:10",
  kacheln: karte("kachel", {
    linien: [
      [[0, 5], "O1"],
      [[2, 5], "O9"],
      [[12, 5], "O2"],
      [[4, 5], "N3 O5 S3"],
      [[5, 5], "S3 O4 N3"],
      [[5, 2], "N1 O1"],
      [[7, 1], "O1 S1"],
      [[8, 1], "N1"],
      [[0, 2], "O4"],
      [[7, 8], "S1"],
      [[13, 5], "S4"],
      [[9, 2], "O4 S3"]
    ],
    boden: [
      ...kachelFlughafen(1, 5, 2, "Genf"),
      ...kachelFlughafen(11, 5, 2, "Bern"),
      ...kachelFlughafen(6, 1, 2, "Basel", { seite: "N" })
    ],
    orte: {
      "0,5": "Richtung Paris",
      "14,5": "Richtung Wien",
      "0,2": "Richtung London",
      "8,0": "Richtung Hamburg",
      "7,9": "Richtung Genua",
      "13,9": "Richtung Rom"
    }
  }),
  flugzeuge: [
    F("Léman", "A320", "Genf A", "Bern A", "7:00"),
    F("Aare", "A320", "Bern B", "Genf B", "7:00"),
    F("Jura", "Propeller", "Richtung London", "Basel B", "7:00", { v: 200 }),
    F("Rhein", "A320", "Basel A", "Richtung Rom", "7:02"),
    F("Rhone", "A320", "Genf B", "Richtung Wien", "7:04"),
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
    { art: "gewitter", x: 7, y: 5, von: "7:05", bis: "7:12", grund: "Gewitter über dem Mittelland" },
    { art: "voegel", x: 7, y: 8, von: "7:16", bis: "7:22", grund: "Vogelschwarm über dem See" },
    { art: "nebel", flughafen: "Bern", von: "7:15", bis: "7:30", grund: "Nebel in Bern" }
  ],
  orte: [
    { name: "Käserei", x: 10, y: 3, icon: "🧀" },
    { name: "Bauernhof", x: 2, y: 3, icon: "🏡" },
    { name: "Schloss", x: 12, y: 8, icon: "🏰" },
    { name: "Kirche", x: 10, y: 7, icon: "⛪" }
  ],
  gelaende: {
    zeilen: [
      "LLLLLLLLLLLLLLL",
      "LLFFFLLLLLFFFLL",
      "LFFFFFLLLLFFFFL",
      "LLFFFLLLLLLFFLL",
      "LLLLLLLLLLLLLLL",
      "LLLLLLLLLLLLLLL",
      "LLLLWWWWLLLLLLL",
      "LLLWWWWWWLLLLLL",
      "LLWWWTTWWWLLLLL",
      "LLLWWWWWWLLLLLL"
    ],
    deko: [
      ["boot", 4.2, 7.4, 0.5],
      ["segel", 8.3, 7.5, 0.6],
      ["fisch", 3.4, 8.6, 0.5]
    ]
  }
};

/* ---------- Kachel 4: Springer, Helikopter und die Stadt (16 × 11) ---------- */
const K4 = {
  kap: "Kachel",
  form: "kachel",
  name: "Kachel 4: Springer, Helikopter und die Stadt",
  story:
    "Der Helikopter «Rega» bringt Dr. Hug in die Stadt, ohne Schlepper und ohne Freigabe. Die «Piccolo» startet auf der kurzen Piste vom Birrfeld, bringt die Fallschirmspringer zur Allmend und landet wieder. Der Zeppelin «Bodensee» schwebt langsam von Hamburg nach Rom quer über alle Kreuzungen. In Seebach wird um 7:22 die Piste vom Schnee geräumt, und über dem Land ziehen Gewitter und Vögel.",
  uhr: "7:00",
  schluss: "8:20",
  kacheln: karte("kachel", {
    linien: [
      [[0, 3], "O3"],
      [[5, 3], "O10"],
      [[8, 0], "S10"],
      [[0, 7], "O15"],
      [[12, 7], "S2"],
      [[12, 10], "N1"],
      [[12, 10], "W3 N3"],
      [[10, 10], "N1"],
      [[11, 3], "S2"],
      [[6, 3], "N1"],
      [[2, 3], "S4"],
      [[14, 3], "S4"],
      [[2, 5], "O6"]
    ],
    boden: [...kachelFlughafen(3, 3, 3, "Seebach"), ...kurzPiste(12, 9, "N", "S", "O", "Birrfeld")],
    orte: {
      "0,3": "Richtung Paris",
      "15,3": "Richtung Wien",
      "8,0": "Richtung Hamburg",
      "8,10": "Richtung Rom",
      "0,7": "Richtung London",
      "15,7": "Richtung Berlin",
      "11,5": "Stadt"
    },
    sprung: { "10,9": "Allmend" },
    plaetze: { "6,2": "Seebach" }
  }),
  flugzeuge: [
    F("Säntis", "A320", "Seebach A", "Richtung Berlin", "7:00"),
    F("Piccolo", "Propeller", "Birrfeld A", "Birrfeld A", "7:00", { halte: ["Allmend"] }),
    F("Rega", "Helikopter", "Richtung Rom", "Stadt", "7:00"),
    F("Pilatus", "A320", "Richtung London", "Seebach B", "7:01", { v: 400 }),
    F("Bodensee", "Zeppelin", "Richtung Hamburg", "Richtung Rom", "7:03"),
    F("Eiger", "A350", "Richtung Wien", "Seebach D", "7:06", { v: 400 }),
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
    { art: "voegel", x: 8, y: 5, von: "7:04", bis: "7:10", grund: "Vogelschwarm über den Feldern" },
    { art: "gewitter", x: 10, y: 7, von: "7:08", bis: "7:14", grund: "Gewitter über der Stadt" },
    { art: "gewitter", x: 13, y: 7, von: "7:12", bis: "7:18", grund: "Das Gewitter zieht weiter" },
    { art: "sperrung", x: 4, y: 3, von: "7:22", bis: "7:28", grund: "Schneeräumung" }
  ],
  orte: [
    { name: "Bauernhof", x: 1, y: 1, icon: "🏡" },
    { name: "Kirche", x: 12, y: 5, icon: "⛪" },
    { name: "Schule", x: 6, y: 5, icon: "🏫" },
    { name: "Zeltplatz", x: 4, y: 9, icon: "⛺" }
  ],
  gelaende: {
    zeilen: [
      "LLLLLLLLLLLLLLLL",
      "LLLLLLLLLLLLFFFL",
      "LLLLLLLLLLLLFFFL",
      "LLLLLLLLLLLLLLLL",
      "LLLLLLLLLLLLLLLL",
      "LLLLLLLLLLSSLLLL",
      "LLLLLLLLLLSLLLLL",
      "WWLLLLLLLLLLLLLL",
      "WWWLLLLLLLLLLLLL",
      "WWWLLLLLLLLLLLLL",
      "WWWWLLLLLLLLLLLL"
    ],
    deko: [
      ["boot", 0.8, 8.6, 0.5],
      ["fisch", 1.6, 9.6, 0.5]
    ]
  }
};

/* ---------- Kachel 5: Der grosse Tag (18 × 13) ---------- */
const K5 = {
  kap: "Kachel",
  form: "kachel",
  name: "Kachel 5: Der grosse Tag",
  story:
    "Heute ist viel los. Der A380 «Riese» und die Antonov sind so gross, dass sie nur an Gate A in Seebach und auf die breiten Pistenenden passen. Die Strecke nach Wien ist zweispurig: eine Spur pro Richtung. Frau Rossi kommt aus Hamburg und steigt in Bergdorf in die «Föhn» nach London um. Die «Piccolo» bringt Springer zur Allmend, die «Rega» fliegt in die Stadt. Dazu Gewitter, Vögel, Nebel in Bergdorf und Schneeräumung in Seebach. Bringt ihr alle pünktlich ans Ziel?",
  uhr: "7:00",
  schluss: "8:30",
  kacheln: karte("kachel", {
    linien: [
      [[0, 4], "O3"],
      [[5, 4], "O12"],
      [[9, 0], "S9"],
      [[16, 4], "N2 O1"],
      [[16, 4], "S5 W3"],
      [[9, 9], "O3"],
      [[9, 9], "S3"],
      [[0, 8], "O9"],
      [[2, 8], "S2 O1"],
      [[3, 10], "O1 N2"],
      [[16, 9], "S3"],
      [[6, 8], "N2"],
      [[2, 4], "N1"],
      [[9, 6], "O2"],
      [[9, 2], "O7"],
      [[9, 7], "O7"],
      [[2, 4], "S4"]
    ],
    zweispurig: [[[10, 4], "O5"]],
    boden: [
      ...kachelFlughafen(3, 4, 3, "Seebach", { gross: true, breit: true }),
      ...kachelFlughafen(12, 9, 2, "Bergdorf"),
      ...kurzPiste(3, 10, "W", "O", "S", "Birrfeld")
    ],
    orte: {
      "0,4": "Richtung Paris",
      "17,4": "Richtung Wien",
      "17,2": "Richtung Berlin",
      "9,0": "Richtung Hamburg",
      "0,8": "Richtung London",
      "9,12": "Richtung Genua",
      "16,12": "Richtung Rom",
      "11,6": "Stadt"
    },
    sprung: { "6,6": "Allmend" },
    plaetze: { "2,3": "Seebach" }
  }),
  flugzeuge: [
    F("Riese", "A380", "Seebach A", "Richtung Wien", "7:00"),
    F("Pilatus", "A320", "Richtung Hamburg", "Bergdorf A", "7:00", { v: 400 }),
    F("Piccolo", "Propeller", "Birrfeld A", "Birrfeld A", "7:00", { halte: ["Allmend"] }),
    F("Säntis", "A320", "Seebach B", "Richtung Rom", "7:02"),
    F("Rega", "Helikopter", "Richtung Berlin", "Stadt", "7:03"),
    F("Antonov", "Antonov", "Richtung Wien", "Seebach A", "7:04", { v: 400 }),
    F("Eiger", "A350", "Richtung London", "Seebach D", "7:05", { v: 400 }),
    F("Föhn", "A320", "Bergdorf B", "Richtung London", "7:35")
  ],
  reisende: [
    { name: "Frau Rossi", von: "Richtung Hamburg", nach: "Richtung London", ueber: "Bergdorf" },
    { name: "Familie Meier", von: "Seebach", nach: "Richtung Wien" },
    { name: "Herr Brunner", von: "Richtung Berlin", nach: "Stadt" },
    { name: "Lea", von: "Richtung London", nach: "Seebach" },
    { name: "Dr. Hug", von: "Seebach", nach: "Richtung Rom" }
  ],
  stoerungen: [
    { art: "verspaetung", flugzeug: "Antonov", min: 4, grund: "Gegenwind über den Alpen" },
    { art: "gewitter", x: 9, y: 6, von: "7:05", bis: "7:11", grund: "Gewitter über der Stadt" },
    { art: "gewitter", x: 7, y: 8, von: "7:10", bis: "7:16", grund: "Das Gewitter zieht weiter" },
    { art: "voegel", x: 16, y: 7, von: "7:14", bis: "7:20", grund: "Vogelschwarm über dem Wald" },
    { art: "nebel", flughafen: "Bergdorf", von: "7:12", bis: "7:24", grund: "Nebel in Bergdorf" },
    { art: "sperrung", x: 4, y: 4, von: "7:24", bis: "7:30", grund: "Schneeräumung" }
  ],
  orte: [
    { name: "Bauernhof", x: 6, y: 2, icon: "🏡" },
    { name: "Kirche", x: 13, y: 7, icon: "⛪" },
    { name: "Schule", x: 7, y: 6, icon: "🏫" },
    { name: "Zeltplatz", x: 2, y: 12, icon: "⛺" }
  ],
  gelaende: {
    zeilen: [
      "LLLLLLLLLLLLLLLLLL",
      "LLLLLLLLLLLLLFFFLL",
      "LLLLLLLLLLLLFFFFFL",
      "LLLLLLLLLLLLLFFFLL",
      "LLLLLLLLLLLLLLLLLL",
      "LLLLLLLLLLLLLLLLLL",
      "LLLLLLLLLLSSLLLLLL",
      "LLLLLLLLLLSSLLLLLL",
      "LLLLLLLLLLLLLLLLLL",
      "LLLLLWWWLLLLLLLLLL",
      "LLLLWWWWWLLLLLLLLL",
      "LLLLWWTWWLLLLLLLLL",
      "LLLLLWWWLLLLLLLLLL"
    ],
    deko: [
      ["boot", 5.6, 10.4, 0.5],
      ["fisch", 7.4, 11.4, 0.5]
    ]
  }
};

export const KACHEL_LEVELS = [K1, K2, K3, K4, K5];
