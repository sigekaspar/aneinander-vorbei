/* Schiffswelt in den drei Formen wie die Strasse: «Eine Strecke», Kachel und Waben (je 5 Levels).
   Massstab: 1 Kachel/Wabe = 15 cm = 5 Felder zu 3 cm, 1 Feld pro Runde = 5 km/h. Regeln wie in der Kanalwelt
   (src/engine/kanal.js), Kacheln siehe src/engine/kanalform.js. */

const K = (x, y, a, b, o = {}) => ({ x, y, art: "wasser", arme: [a, b], ...o });
const F = (x, y, a, b, o = {}) => K(x, y, a, b, { wasser: "fluss", strom: b, ...o });
const H = (x, y, a, name, o = {}) => ({ x, y, art: "hafen", arme: [a], hafen: name, ...o });
const SL = (x, y, a, b, name, unten, o = {}) => ({ x, y, art: "schleuse", arme: [a, b], schleuse: name, unten, ...o });
const DS = (x, y, a, b, name, unten, o = {}) => ({ x, y, art: "doppelschleuse", arme: [a, b], schleuse: name, unten, ...o });
const A = (x, y, ...arme) => ({ x, y, art: "abzweig", arme });
const X = (x, y, ...arme) => ({ x, y, art: "kreuzung", arme });
const S = (id, typ, start, ziel, o = {}) => ({ id, typ, start, ziel, ...o });
const KS = (id, start, schleusen, o = {}) => ({ id, typ: "Kontrollschiff", start, schleusen, ...o });

export const FORM_LEVELS = [
  /* ---------- Eine Strecke: hin und her ---------- */
  {
    kap: "Strecke",
    form: "strecke",
    name: "Strecke 1: Die erste Schleuse",
    story:
      "Die Rhenus fährt von Basel nach Ottmarsheim. In Kembs ist eine Schleuse. Fahre mit dem Kontrollschiff hin, öffne das Tor, lass die Rhenus hinein, Tor zu, Wasser wechseln (2 Minuten), anderes Tor auf.",
    abschnitte: [
      ["hafen", "Basel"],
      ["fluss", 2, "O"],
      ["schleuse", "Kembs", "O"],
      ["kanal", 2],
      ["hafen", "Ottmarsheim"]
    ],
    wasser: { Kembs: "o" },
    schiffe: [S("Rhenus", "Frachtschiff", "Basel", "Ottmarsheim"), KS("Kontrolle", "Basel", ["Kembs"])]
  },
  {
    kap: "Strecke",
    form: "strecke",
    name: "Strecke 2: Die Ausweichstelle",
    story:
      "Der Kanal ist 3 breit, das Frachtschiff und das Sandschiff sind je 2 breit. Sie kommen also nicht aneinander vorbei – ausser an der Ausweichstelle (4 breit). Wer wartet dort?",
    abschnitte: [
      ["hafen", "Mulhouse"],
      ["kanal", 2],
      ["ausweiche", 1],
      ["kanal", 3],
      ["hafen", "Basel"]
    ],
    schiffe: [S("Rhenus", "Frachtschiff", "Mulhouse", "Basel"), S("Kies", "Sandschiff", "Basel", "Mulhouse")]
  },
  {
    kap: "Strecke",
    form: "strecke",
    name: "Strecke 3: Zwei Kammern",
    story:
      "In Kembs liegen zwei Kammern nebeneinander. Die eine hat das Wasser unten, die andere oben. So können zwei Schiffe gleichzeitig schleusen – in verschiedene Richtungen.",
    abschnitte: [
      ["hafen", "Basel"],
      ["fluss", 1, "O"],
      ["doppelschleuse", "Kembs", "O"],
      ["kanal", 2],
      ["hafen", "Ottmarsheim"]
    ],
    wasser: { Kembs: ["o", "u"] },
    schiffe: [
      S("Rhenus", "Frachtschiff", "Basel", "Ottmarsheim"),
      S("Alster", "Passagierschiff", "Ottmarsheim", "Basel"),
      KS("Kontrolle", "Basel", ["Kembs"])
    ]
  },
  {
    kap: "Strecke",
    form: "strecke",
    name: "Strecke 4: Halt in Breisach",
    story: "Die Perle hält 2 Minuten in Breisach. Zwei Schleusen, zwei Kontrollschiffe. Die Möwe will nach Breisach.",
    abschnitte: [
      ["hafen", "Basel"],
      ["fluss", 1, "O"],
      ["schleuse", "Kembs", "O"],
      ["kanal", 1],
      ["halt", "Breisach", "fluss"],
      ["kanal", 1],
      ["schleuse", "Fessenheim", "O"],
      ["kanal", 1],
      ["hafen", "Strassburg"]
    ],
    wasser: { Kembs: "o", Fessenheim: "u" },
    schiffe: [
      S("Perle", "Flusskreuzer", "Basel", "Strassburg", { halte: ["Breisach"] }),
      S("Möwe", "Segelboot", "Strassburg", "Breisach"),
      KS("Süd", "Basel", ["Kembs"]),
      KS("Nord", "Strassburg", ["Fessenheim"])
    ]
  },
  {
    kap: "Strecke",
    form: "strecke",
    name: "Strecke 5: Bis zum Meer",
    story:
      "Vom Kanal über die Doppelschleuse in den Seekanal und ins Meer. Vier Schiffe, zwei Kontrollschiffe. Im engen Kanal gibt es eine Ausweichstelle.",
    abschnitte: [
      ["hafen", "Hannover"],
      ["kanal", 1],
      ["schleuse", "Uelzen", "O"],
      ["kanal", 1],
      ["ausweiche", 1],
      ["kanal", 1],
      ["doppelschleuse", "Brunsbüttel", "O"],
      ["seekanal", 1],
      ["meer", 1],
      ["hafen", "Hamburg", "meer"]
    ],
    wasser: { Uelzen: "u", Brunsbüttel: ["o", "u"] },
    schiffe: [
      S("Rhenus", "Frachtschiff", "Hannover", "Hamburg"),
      S("Alster", "Frachtschiff", "Hamburg", "Hannover"),
      S("Möwe", "Segelboot", "Hannover", "Hamburg"),
      S("Blitz", "Yacht", "Hamburg", "Hannover"),
      KS("Uelzen", "Hannover", ["Uelzen"]),
      KS("Elbe", "Hamburg", ["Brunsbüttel"])
    ]
  },

  /* ---------- Kachel: alles in Quadraten ---------- */
  {
    kap: "Kachel",
    form: "kachel",
    name: "Kachel 1: Um die Ecke",
    story: "Der Kanal biegt um die Ecke. Das Kontrollschiff fährt über die Bootsrampe neben der Schleuse (1 Runde), nie durch die Kammer.",
    kacheln: [
      H(0, 1, "O", "Basel"),
      K(1, 1, "W", "O"),
      SL(2, 1, "W", "O", "Kembs", "O"),
      K(3, 1, "W", "N"),
      K(3, 0, "S", "O"),
      H(4, 0, "W", "Ottmarsheim")
    ],
    wasser: { Kembs: "u" },
    schiffe: [S("Rhenus", "Frachtschiff", "Basel", "Ottmarsheim"), KS("Kontrolle", "Ottmarsheim", ["Kembs"])]
  },
  {
    kap: "Kachel",
    form: "kachel",
    name: "Kachel 2: Abzweig nach Hannover",
    story:
      "Am Abzweig geht es nach Hannover. Ein Frachtschiff (2) und eine Yacht (1) passen zusammen in den Kanal (3), das Frachtschiff und das Sandschiff (beide 2) nicht.",
    kacheln: [
      H(0, 1, "O", "Duisburg"),
      K(1, 1, "W", "O"),
      A(2, 1, "W", "O", "S"),
      K(3, 1, "W", "O"),
      H(4, 1, "W", "Hamburg"),
      K(2, 2, "N", "S"),
      H(2, 3, "N", "Hannover")
    ],
    schiffe: [
      S("Rhenus", "Frachtschiff", "Duisburg", "Hannover"),
      S("Kies", "Sandschiff", "Hannover", "Hamburg"),
      S("Blitz", "Yacht", "Hamburg", "Duisburg")
    ]
  },
  {
    kap: "Kachel",
    form: "kachel",
    name: "Kachel 3: Doppelschleuse Iffezheim",
    story:
      "Auf dem Rhein fliesst das Wasser nach Mannheim. In Iffezheim gibt es zwei Kammern nebeneinander. Zwei Schiffe in Gegenrichtung.",
    kacheln: [
      H(0, 0, "O", "Strassburg", { wasser: "fluss" }),
      F(1, 0, "W", "O"),
      F(2, 0, "W", "S"),
      DS(2, 1, "N", "S", "Iffezheim", "S"),
      F(2, 2, "N", "O"),
      F(3, 2, "W", "O"),
      H(4, 2, "W", "Mannheim", { wasser: "fluss" })
    ],
    wasser: { Iffezheim: ["o", "u"] },
    schiffe: [
      S("Rhenus", "Frachtschiff", "Strassburg", "Mannheim"),
      S("Perle", "Flusskreuzer", "Mannheim", "Strassburg"),
      KS("Iffezheim", [2, 0], ["Iffezheim"])
    ]
  },
  {
    kap: "Kachel",
    form: "kachel",
    name: "Kachel 4: Die Kreuzung",
    story: "Zwei Kanäle kreuzen sich. Auf der Kreuzung ist Platz für 4. Wer fährt zuerst?",
    kacheln: [
      H(0, 1, "O", "Minden"),
      K(1, 1, "W", "O"),
      X(2, 1, "W", "O", "N", "S"),
      K(3, 1, "W", "O"),
      H(4, 1, "W", "Hannover"),
      H(2, 0, "S", "Bremen"),
      K(2, 2, "N", "S"),
      H(2, 3, "N", "Weser")
    ],
    schiffe: [
      S("Rhenus", "Frachtschiff", "Minden", "Hannover"),
      S("Alster", "Frachtschiff", "Bremen", "Weser"),
      S("Basilea", "Passagierschiff", "Hannover", "Bremen")
    ]
  },
  {
    kap: "Kachel",
    form: "kachel",
    name: "Kachel 5: Durchs ganze Tal",
    story: "Schleuse Kembs, Ausweichstelle, Abzweig nach Breisach und die Doppelschleuse Iffezheim. Vier Schiffe, zwei Kontrollschiffe.",
    kacheln: [
      H(0, 2, "O", "Basel"),
      SL(1, 2, "W", "O", "Kembs", "O"),
      K(2, 2, "W", "O", { ausweiche: true }),
      A(3, 2, "W", "O", "N"),
      K(4, 2, "W", "O"),
      DS(5, 2, "W", "O", "Iffezheim", "O"),
      K(6, 2, "W", "O"),
      H(7, 2, "W", "Mannheim"),
      K(3, 1, "S", "N"),
      H(3, 0, "S", "Breisach")
    ],
    wasser: { Kembs: "u", Iffezheim: ["u", "o"] },
    schiffe: [
      S("Rhenus", "Frachtschiff", "Basel", "Mannheim"),
      S("Alster", "Frachtschiff", "Mannheim", "Basel"),
      S("Möwe", "Segelboot", "Breisach", "Mannheim"),
      S("Blitz", "Yacht", "Basel", "Breisach"),
      KS("Süd", "Basel", ["Kembs"]),
      KS("Nord", "Mannheim", ["Iffezheim"])
    ]
  },

  /* Grosse Karte auf Strassen-Detailstufe (Wunsch 15.12.2026, Vorbild Schwabibunz): Fahrplan, Fracht mit Tiefgang,
     Klappbrücken für hohe Schiffe, Reisende und Störungen mit Uhrzeit */
  {
    kap: "Kachel",
    form: "kachel",
    extra: true,
    name: "Kachel 6: Ein Tag am Strom",
    uhr: "7:30",
    story:
      "Auf dem Strom von Basel nach Rotterdam ist viel los: oben der Kanal nach Mulhouse mit der Schleuse Niffer und der Kanalbrücke, unten der Ast zum Kieswerk, dazu die Rheinbrücke, die für hohe Schiffe aufgeklappt werden muss. Die Rhenus lädt in Breisach Fracht und hat dann Tiefgang. Zwei Kontrollschiffe bedienen die vier Schleusen. Lies die Durchsagen: Treibholz, eine defekte Schleuse und später Niedrigwasser.",
    schluss: "Alle sind da. Die Fracht ist in Rotterdam, und Oma Gret winkt in Basel vom Ufer.",
    kacheln: [
      /* der Strom (fliesst nach Osten) */
      H(0, 4, "O", "Basel", { wasser: "fluss" }),
      F(1, 4, "W", "O"),
      SL(2, 4, "W", "O", "Kembs", "W"),
      F(3, 4, "W", "O"),
      A(4, 4, "W", "O", "N"),
      K(5, 4, "W", "O", { wasser: "see", hafen: "Breisach" }),
      F(6, 4, "W", "O"),
      F(7, 4, "W", "O", { bruecke: "Rheinbrücke" }),
      A(8, 4, "W", "O", "S"),
      DS(9, 4, "W", "O", "Iffezheim", "W"),
      F(10, 4, "W", "O"),
      A(11, 4, "W", "O", "N"),
      A(12, 4, "W", "O", "S"),
      F(13, 4, "W", "O"),
      H(14, 4, "W", "Rotterdam", { wasser: "fluss" }),
      /* Kanal nach Mulhouse und zurück zum Strom */
      K(4, 3, "S", "N"),
      SL(4, 2, "S", "N", "Niffer", "S"),
      A(4, 1, "S", "O", "W"),
      H(3, 1, "O", "Mulhouse"),
      K(5, 1, "W", "O"),
      K(6, 1, "W", "O", { hafen: "Neuenburg" }),
      K(7, 1, "W", "O", { bruecke: "Kanalbrücke" }),
      K(8, 1, "W", "O", { ausweiche: true }),
      K(9, 1, "W", "O"),
      K(10, 1, "W", "O"),
      K(11, 1, "W", "S"),
      SL(11, 2, "N", "S", "Gambsheim", "S"),
      K(11, 3, "N", "S"),
      /* Ast zur Werft mit eigener Schleuse */
      SL(12, 5, "N", "S", "Werftschleuse", "N"),
      K(12, 6, "N", "S", { ausweiche: true }),
      H(12, 7, "N", "Werft"),
      /* Ast zum Kieswerk */
      K(8, 5, "N", "S"),
      K(8, 6, "N", "S", { hafen: "Kiesgrube" }),
      H(8, 7, "N", "Kieswerk")
    ],
    wasser: { Kembs: "u", Niffer: "u", Gambsheim: "o", Iffezheim: ["u", "o"], Werftschleuse: "u" },
    orte: [
      { name: "Münster", x: 1, y: 3 },
      { name: "Fischerhaus", x: 1, y: 5 },
      { name: "Bauernhof", x: 6, y: 2 },
      { name: "Schulhaus", x: 7, y: 0 },
      { name: "Kirche", x: 9, y: 2 },
      { name: "Turnhalle", x: 13, y: 2 },
      { name: "Zollhaus", x: 10, y: 5 },
      { name: "Sägerei", x: 6, y: 6 },
      { name: "Bootsbauer", x: 13, y: 6 },
      { name: "Leuchtturm", x: 14, y: 5 }
    ],
    schiffe: [
      S("Rhenus", "Frachtschiff", "Basel", "Rotterdam", { halte: [{ at: "Breisach", laden: true }] }),
      S("Kiesel", "Sandschiff", "Kieswerk", "Mulhouse", { beladen: true }),
      S("Möwe", "Segelboot", "Mulhouse", "Rotterdam", { halte: ["Neuenburg"], ab: "7:33" }),
      S("Europa", "Kreuzfahrtschiff", "Rotterdam", "Basel", { halte: [{ at: "Breisach", ab: "8:05" }] }),
      S("Lörrach", "Passagierschiff", "Rotterdam", "Mulhouse", { halte: ["Neuenburg"], ab: "7:36" }),
      S("Blitz", "Yacht", "Rotterdam", "Kieswerk"),
      S("Atlantik", "Containerschiff", "Werft", "Basel", { beladen: true, ab: "7:40" }),
      KS("Süd", "Basel", ["Kembs", "Niffer"]),
      KS("Nord", "Rotterdam", ["Iffezheim", "Gambsheim"]),
      KS("Werkboot", "Werft", ["Werftschleuse"])
    ],
    reisende: [
      { name: "Oma Gret", von: "Rotterdam", nach: "Basel" },
      { name: "Nils", von: "Basel", nach: "Breisach" },
      { name: "Aylin", von: "Neuenburg", nach: "Mulhouse" },
      { name: "Paul", von: "Mulhouse", nach: "Rotterdam" },
      { name: "Mia", von: "Neuenburg", nach: "Rotterdam" },
      { name: "Jonas", von: "Rotterdam", nach: "Breisach" },
      { name: "Lou", von: "Kieswerk", nach: "Mulhouse" }
    ],
    stoerungen: [
      { art: "schleuse", schleuse: "Kembs", von: "7:30", bis: "7:38", grund: "Tor klemmt" },
      { art: "sperrung", x: 10, y: 1, von: "7:44", bis: "7:50", grund: "Treibholz im Kanal" },
      { art: "verspaetung", schiff: "Blitz", min: 3, grund: "Motor springt nicht an" },
      { art: "nebel", x: 13, y: 4, von: "7:50", bis: "8:00", grund: "Nebel am Strom" },
      { art: "niedrigwasser", x: 6, y: 4, von: "7:58", bis: "8:10", grund: "Trockener Sommer" }
    ]
  },

  /* ---------- Waben: alles in Waben ---------- */
  {
    kap: "Waben",
    form: "waben",
    name: "Waben 1: Sanfte Kurven",
    story: "In Waben biegt der Kanal sanft ab. Jede Wabe hat 5 Felder. Fahre die Rhenus durch die Schleuse Kembs.",
    kacheln: [
      H(0, 2, "O", "Basel"),
      K(1, 2, "W", "O"),
      SL(2, 2, "W", "O", "Kembs", "O"),
      K(3, 2, "W", "NO"),
      K(4, 1, "SW", "O"),
      H(5, 1, "W", "Ottmarsheim")
    ],
    wasser: { Kembs: "o" },
    schiffe: [S("Rhenus", "Frachtschiff", "Basel", "Ottmarsheim"), KS("Kontrolle", "Basel", ["Kembs"])]
  },
  {
    kap: "Waben",
    form: "waben",
    name: "Waben 2: Ausweichen in der Kurve",
    story: "Mitten in der Kurve liegt eine Ausweichstelle. Ein Frachtschiff und ein Sandschiff kommen sich entgegen.",
    kacheln: [
      H(0, 2, "O", "Mulhouse"),
      K(1, 2, "W", "NO"),
      K(2, 1, "SW", "O", { ausweiche: true }),
      K(3, 1, "W", "SO"),
      K(3, 2, "NW", "O"),
      H(4, 2, "W", "Basel")
    ],
    schiffe: [S("Rhenus", "Frachtschiff", "Mulhouse", "Basel"), S("Kies", "Sandschiff", "Basel", "Mulhouse")]
  },
  {
    kap: "Waben",
    form: "waben",
    name: "Waben 3: Abzweig und Schleuse",
    story: "Der Abzweig führt nach Hannover, die Schleuse nach Hamburg. Drei Schiffe, ein Kontrollschiff.",
    kacheln: [
      H(0, 1, "O", "Duisburg"),
      K(1, 1, "W", "O"),
      A(2, 1, "W", "O", "SO"),
      SL(3, 1, "W", "O", "Uelzen", "W"),
      H(4, 1, "W", "Hamburg"),
      K(2, 2, "NW", "SO"),
      H(2, 3, "NW", "Hannover")
    ],
    wasser: { Uelzen: "u" },
    schiffe: [
      S("Rhenus", "Frachtschiff", "Duisburg", "Hamburg"),
      S("Alster", "Frachtschiff", "Hamburg", "Hannover"),
      S("Möwe", "Segelboot", "Hannover", "Duisburg"),
      KS("Uelzen", "Hamburg", ["Uelzen"])
    ]
  },
  {
    kap: "Waben",
    form: "waben",
    name: "Waben 4: Die Kreuzung",
    story: "Zwei Kanäle kreuzen sich schräg. Wer fährt zuerst über die Kreuzung?",
    kacheln: [
      H(0, 1, "O", "Minden"),
      K(1, 1, "W", "O"),
      X(2, 1, "W", "O", "NW", "SO"),
      K(3, 1, "W", "O"),
      H(4, 1, "W", "Hannover"),
      H(2, 0, "SO", "Bremen"),
      H(2, 2, "NW", "Weser")
    ],
    schiffe: [
      S("Rhenus", "Frachtschiff", "Minden", "Hannover"),
      S("Alster", "Frachtschiff", "Bremen", "Weser"),
      S("Basilea", "Passagierschiff", "Hannover", "Bremen")
    ]
  },
  {
    kap: "Waben",
    form: "waben",
    name: "Waben 5: Das ganze Tal",
    story: "Schleuse Kembs, Doppelschleuse Iffezheim und ein Abzweig nach Karlsruhe. Vier Schiffe, zwei Kontrollschiffe.",
    kacheln: [
      H(0, 2, "O", "Basel"),
      K(1, 2, "W", "O"),
      SL(2, 2, "W", "O", "Kembs", "O"),
      K(3, 2, "W", "NO"),
      K(4, 1, "SW", "O"),
      DS(5, 1, "W", "O", "Iffezheim", "O"),
      A(6, 1, "W", "O", "SO"),
      H(7, 1, "W", "Mannheim"),
      K(6, 2, "NW", "SO"),
      H(6, 3, "NW", "Karlsruhe")
    ],
    wasser: { Kembs: "u", Iffezheim: ["u", "o"] },
    schiffe: [
      S("Rhenus", "Frachtschiff", "Basel", "Mannheim"),
      S("Alster", "Frachtschiff", "Karlsruhe", "Basel"),
      S("Möwe", "Segelboot", "Mannheim", "Karlsruhe"),
      S("Blitz", "Yacht", "Basel", "Karlsruhe"),
      KS("Süd", "Basel", ["Kembs"]),
      KS("Nord", "Mannheim", ["Iffezheim"])
    ]
  }
];
