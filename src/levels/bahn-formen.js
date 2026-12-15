/* Bahnwelt in den drei Formen wie die Strasse: «Eine Strecke», Kachel und Waben (je 5 Levels).
   Massstab: 1 Kachel/Wabe = 15 cm = 5 Felder zu 3 cm, 1 Feld pro Runde = 20 km/h (Regeln «fein» in src/engine/bahn.js).
   Kacheln: { x, y, art: gleis|ende|weiche|kreuzung, arme, bahnhof?, gleis?, tunnel? } – siehe src/engine/bahnform.js. */

const G = (x, y, a, b, o = {}) => ({ x, y, art: "gleis", arme: [a, b], ...o });
const E = (x, y, a, o = {}) => ({ x, y, art: "ende", arme: [a], ...o });
const W = (x, y, stamm, gerade, ab) => ({ x, y, art: "weiche", arme: [stamm, gerade, ab] });
const X = (x, y, a, b, c, d) => ({ x, y, art: "kreuzung", arme: [a, b, c, d] });
const reihe = (x0, x1, y, o = {}) => Array.from({ length: x1 - x0 + 1 }, (_, k) => G(x0 + k, y, "W", "O", o));
const bhf = (name, gleis = "1") => ({ bahnhof: name, gleis });
const Z = (id, typ, start, ziel, o = {}) => ({ id, typ, start, ziel, halte: [], ab: 0, ...o });
/* Doppelspur: zwei Gleise pro Kachel/Wabe (Anschlüsse «O+» / «O-»), Weiche zur Doppelspur, Spurwechsel */
const D = (x, y, a, b, o = {}) => ({
  x,
  y,
  teile: [
    { art: "gleis", arme: [a + "+", b + "-"], ...(o.bahnhof ? { gleis: "2" } : {}) },
    { art: "gleis", arme: [a + "-", b + "+"], ...(o.bahnhof ? { gleis: "1" } : {}) }
  ],
  ...o
});
const Y = (x, y, stamm, doppel) => ({ x, y, art: "weiche", arme: [stamm, doppel + "-", doppel + "+"] });
const DE = (x, y, a, name, plus = a === "W" ? "2" : "1") => ({
  x,
  y,
  teile: [
    { art: "ende", arme: [a + "+"], gleis: plus },
    { art: "ende", arme: [a + "-"], gleis: plus === "1" ? "2" : "1" }
  ],
  bahnhof: name
});
const SPW = (x, y) => ({ x, y, art: "spurwechsel", arme: ["W+", "O-", "O+", "W-"] });

export const FORM_LEVELS = [
  /* ---------- Eine Strecke: hin und her ---------- */
  {
    kap: "Strecke",
    form: "strecke",
    name: "Strecke 1: Grünes Licht",
    story:
      "Eine Strecke von Seedorf nach Mühle. Tippe auf das Signal vor dem Regio, damit es grün wird, dann Tempo wählen und «Los!». Pro Runde geht das Tempo höchstens 2 Felder (40 km/h) hinauf oder hinunter – rechtzeitig bremsen!",
    abschnitte: [
      ["bahnhof", "Seedorf", 1, 2],
      ["strecke", 6],
      ["bahnhof", "Mühle", 1, 2]
    ],
    zuege: [Z("R 1", "Regio", "Seedorf", "Mühle")]
  },
  {
    kap: "Strecke",
    form: "strecke",
    name: "Strecke 2: Treffpunkt Bergli",
    story: "Nur ein Gleis, aber zwei Züge in Gegenrichtung. In Bergli gibt es zwei Gleise: Dort können sie kreuzen. Wer wartet auf wen?",
    abschnitte: [
      ["bahnhof", "Seedorf", 1, 2],
      ["strecke", 3],
      ["kreuzung", "Bergli", 2],
      ["strecke", 3],
      ["bahnhof", "Talstadt", 1, 2]
    ],
    zuege: [Z("R 1", "Regio", "Seedorf", "Talstadt"), Z("R 2", "Regio", "Talstadt", "Seedorf")]
  },
  {
    kap: "Strecke",
    form: "strecke",
    name: "Strecke 3: Halt in Wiesen",
    story: "Der Regio hält 2 Minuten in Wiesen. Danach geht es durch den Tunnel – dort darf er schnell fahren.",
    abschnitte: [
      ["bahnhof", "Seedorf", 1, 2],
      ["strecke", 3],
      ["halt", "Wiesen", 2],
      ["tunnel", 4],
      ["strecke", 2],
      ["bahnhof", "Talstadt", 1, 2]
    ],
    zuege: [Z("R 1", "Regio", "Seedorf", "Talstadt", { halte: ["Wiesen"] })]
  },
  {
    kap: "Strecke",
    form: "strecke",
    name: "Strecke 4: Der schnelle IC",
    story:
      "Der IC ist schneller als der Regio. Der Regio hält in Bergli – lässt er den IC dort überholen? Und der Regio aus Talstadt muss auch noch vorbei.",
    abschnitte: [
      ["bahnhof", "Seedorf", 2, 2],
      ["strecke", 3],
      ["bahnhof", "Bergli", 2, 2],
      ["strecke", 4],
      ["bahnhof", "Talstadt", 2, 2]
    ],
    zuege: [
      Z("R 1", "Regio", "Seedorf", "Talstadt", { halte: ["Bergli"] }),
      Z("IC 2", "IC", "Seedorf", "Talstadt", { ab: 2 }),
      Z("R 3", "Regio", "Talstadt", "Seedorf", { halte: ["Bergli"] })
    ]
  },
  {
    kap: "Strecke",
    form: "strecke",
    name: "Strecke 5: Zwei Treffpunkte",
    story: "Zwei Kreuzungsstellen, drei Züge. Plant, wo sich welche Züge treffen.",
    abschnitte: [
      ["bahnhof", "Seedorf", 2, 2],
      ["strecke", 3],
      ["kreuzung", "Mühle", 2],
      ["strecke", 3],
      ["kreuzung", "Bergli", 2],
      ["strecke", 3],
      ["bahnhof", "Talstadt", 2, 2]
    ],
    zuege: [
      Z("R 1", "Regio", "Seedorf", "Talstadt"),
      Z("R 2", "Regio", "Talstadt", "Seedorf"),
      Z("R 3", "Regio", "Seedorf", "Talstadt", { ab: 4 })
    ]
  },

  /* ---------- Kachel: alles in Quadraten ---------- */
  {
    kap: "Kachel",
    form: "kachel",
    name: "Kachel 1: Um die Ecke",
    story: "Jede Kachel hat 5 Felder. In der Kurve höchstens 5 Felder (100 km/h) – vorher bremsen!",
    kacheln: [
      E(0, 3, "O", bhf("Seedorf")),
      G(1, 3, "W", "O", bhf("Seedorf")),
      ...reihe(2, 3, 3),
      G(4, 3, "W", "N"),
      G(4, 2, "S", "N"),
      G(4, 1, "S", "O"),
      G(5, 1, "W", "O"),
      G(6, 1, "W", "O", bhf("Talstadt")),
      E(7, 1, "W", bhf("Talstadt"))
    ],
    zuege: [Z("R 1", "Regio", "Seedorf", "Talstadt")]
  },
  {
    kap: "Kachel",
    form: "kachel",
    name: "Kachel 2: Treffpunkt Bergli",
    story: "Zwei Züge, ein Gleis und in Bergli eine Ausweiche. Weichen antippen stellt sie um.",
    kacheln: [
      E(0, 3, "O", bhf("Seedorf")),
      G(1, 3, "W", "O", bhf("Seedorf")),
      G(2, 3, "W", "O"),
      W(3, 3, "W", "O", "N"),
      G(3, 2, "S", "O"),
      ...reihe(4, 5, 2, bhf("Bergli", "2")),
      G(6, 2, "W", "S"),
      ...reihe(4, 5, 3, bhf("Bergli", "1")),
      W(6, 3, "O", "W", "N"),
      G(7, 3, "W", "N"),
      G(7, 2, "S", "N"),
      G(7, 1, "S", "O"),
      G(8, 1, "W", "O", bhf("Talstadt")),
      E(9, 1, "W", bhf("Talstadt"))
    ],
    zuege: [Z("R 1", "Regio", "Seedorf", "Talstadt"), Z("R 2", "Regio", "Talstadt", "Seedorf")]
  },
  {
    kap: "Kachel",
    form: "kachel",
    name: "Kachel 3: Der Kieszug",
    story: "Der Güterzug ist 3 Kacheln lang und fährt ins Kieswerk. Der Regio aus Talstadt will nach Seedorf – wo warten sie aufeinander?",
    kacheln: [
      E(0, 3, "O", bhf("Seedorf")),
      ...reihe(1, 2, 3, bhf("Seedorf")),
      ...reihe(3, 4, 3),
      W(5, 3, "W", "O", "S"),
      G(5, 4, "N", "O"),
      ...reihe(6, 8, 4, bhf("Kieswerk", "K")),
      E(9, 4, "W", bhf("Kieswerk", "K")),
      ...reihe(6, 7, 3),
      G(8, 3, "W", "O", bhf("Talstadt")),
      E(9, 3, "W", bhf("Talstadt"))
    ],
    zuege: [Z("G 1", "Güterzug", "Seedorf", "Kieswerk"), Z("R 2", "Regio", "Talstadt", "Seedorf", { ab: 2 })]
  },
  {
    kap: "Kachel",
    form: "kachel",
    name: "Kachel 4: Die Kreuzung",
    story: "Zwei Linien kreuzen sich mitten auf der Kachel. Nie beide Züge gleichzeitig auf die Kreuzung lassen!",
    kacheln: [
      E(0, 3, "O", bhf("Seedorf")),
      G(1, 3, "W", "O", bhf("Seedorf")),
      ...reihe(2, 3, 3),
      X(4, 3, "W", "O", "N", "S"),
      ...reihe(5, 6, 3),
      G(7, 3, "W", "O", bhf("Talstadt")),
      E(8, 3, "W", bhf("Talstadt")),
      E(4, 0, "S", bhf("Hof")),
      G(4, 1, "N", "S", bhf("Hof")),
      G(4, 2, "N", "S"),
      G(4, 4, "N", "S"),
      G(4, 5, "N", "S", bhf("Mühle")),
      E(4, 6, "N", bhf("Mühle"))
    ],
    zuege: [Z("R 1", "Regio", "Seedorf", "Talstadt"), Z("R 2", "Regio", "Hof", "Mühle")]
  },
  {
    kap: "Kachel",
    form: "kachel",
    name: "Kachel 5: Durchs ganze Tal",
    story: "Tunnel, Kurven und eine Ausweiche in Bergli. Der IC ist lang (2 Kacheln) und schnell, die Regios halten in Bergli.",
    kacheln: [
      E(0, 3, "O", bhf("Seedorf")),
      G(1, 3, "W", "O", bhf("Seedorf")),
      E(0, 2, "O", bhf("Seedorf", "2")),
      G(1, 2, "W", "O", bhf("Seedorf", "2")),
      G(2, 2, "W", "S"),
      W(2, 3, "O", "W", "N"),
      ...reihe(3, 4, 3, { tunnel: true }),
      W(5, 3, "W", "O", "N"),
      G(5, 2, "S", "O"),
      ...reihe(6, 7, 2, bhf("Bergli", "2")),
      G(8, 2, "W", "S"),
      ...reihe(6, 7, 3, bhf("Bergli", "1")),
      W(8, 3, "O", "W", "N"),
      G(9, 3, "W", "N"),
      G(9, 2, "S", "N"),
      G(9, 1, "S", "O"),
      ...reihe(10, 11, 1, bhf("Talstadt")),
      E(12, 1, "W", bhf("Talstadt"))
    ],
    zuege: [Z("IC 1", "IC", "Seedorf", "Talstadt"), Z("R 2", "Regio", "Talstadt", "Seedorf", { halte: ["Bergli"] })]
  },

  /* ---------- Grosse Karte (Dez. 2026): so dicht wie die Strassenwelt «Schwabibunz» ----------
     Fahrplan mit Abfahrtszeiten, Reisende, Bahnübergang, Störungen (Traktor, eingefrorene Weiche, Verspätung) */
  {
    kap: "Kachel",
    form: "kachel",
    name: "Kachel 6: Ein Morgen im Tal",
    extra: true,
    uhr: "7:30",
    story:
      "Ein ganzer Morgen auf der Talbahn: oben die Strecke Seedorf – Bergli mit Doppelspur und Spurwechsel, unten zurück über Wiesen nach Talstadt, dazu die Verbindungsschlaufe, das Lokdepot und die Äste zur Mühle und zum Kieswerk. Fünf Züge, viele Reisende. Gekreuzt wird in Bergli, Wiesen und auf der Doppelspur. Lies die Durchsagen – heute klemmt eine Weiche, am Bahnübergang steckt ein Traktor fest, und später steht eine Kuh auf dem Gleis.",
    schluss: "Alle sind da. Der Kies ist in Seedorf, und Grosi trinkt in der Mühle ihren Kaffee.",
    kacheln: [
      /* Seedorf: Kopfbahnhof mit 3 Gleisen */
      E(0, 2, "O", bhf("Seedorf")),
      ...reihe(1, 2, 2, bhf("Seedorf")),
      E(0, 1, "O", bhf("Seedorf", "2")),
      ...reihe(1, 2, 1, bhf("Seedorf", "2")),
      G(3, 1, "W", "S"),
      W(3, 2, "O", "W", "N"),
      E(0, 0, "O", bhf("Seedorf", "3")),
      ...reihe(1, 2, 0, bhf("Seedorf", "3")),
      G(3, 0, "W", "O"),
      G(4, 0, "W", "S"),
      G(4, 1, "N", "S"),
      W(4, 2, "O", "W", "N"),
      /* Bahnübergang und Doppelspur */
      G(5, 2, "W", "O", { uebergang: "Dorfstrasse" }),
      Y(6, 2, "W", "O"),
      D(7, 2, "W", "O"),
      SPW(8, 2),
      D(9, 2, "W", "O"),
      Y(10, 2, "O", "W"),
      /* Bergli: Kreuzungsbahnhof */
      W(11, 2, "W", "O", "N"),
      G(11, 1, "S", "O"),
      ...reihe(12, 13, 1, bhf("Bergli", "2")),
      ...reihe(12, 13, 2, bhf("Bergli", "1")),
      G(14, 1, "W", "S"),
      W(14, 2, "O", "W", "N"),
      /* Verbindungsschlaufe hinunter zum unteren Tal */
      W(15, 2, "W", "O", "S"),
      G(15, 3, "N", "S"),
      G(15, 4, "N", "S"),
      G(15, 5, "N", "W"),
      G(14, 5, "O", "S"),
      /* Kurve ins untere Tal, Ast zur Mühle */
      G(16, 2, "W", "S"),
      G(16, 3, "N", "S"),
      W(16, 4, "N", "S", "O"),
      W(17, 4, "W", "O", "N"),
      G(18, 4, "W", "O", bhf("Mühle")),
      E(19, 4, "W", bhf("Mühle")),
      G(17, 3, "S", "O"),
      G(18, 3, "W", "O", bhf("Mühle", "2")),
      E(19, 3, "W", bhf("Mühle", "2")),
      G(16, 5, "N", "S"),
      G(16, 6, "N", "W"),
      G(15, 6, "W", "O", { tunnel: true }),
      W(14, 6, "O", "W", "N"),
      /* Wiesen: Kreuzungsbahnhof */
      W(13, 6, "O", "W", "S"),
      G(13, 7, "N", "W"),
      ...reihe(11, 12, 7, bhf("Wiesen", "2")),
      ...reihe(11, 12, 6, bhf("Wiesen", "1")),
      G(10, 7, "O", "N"),
      W(10, 6, "W", "O", "S"),
      /* Ast zum Kieswerk */
      W(9, 6, "O", "W", "S"),
      W(9, 7, "N", "S", "W"),
      G(9, 8, "N", "S", bhf("Kieswerk")),
      G(9, 9, "N", "S", bhf("Kieswerk")),
      E(9, 10, "N", bhf("Kieswerk")),
      G(8, 7, "O", "S"),
      G(8, 8, "N", "S", bhf("Kieswerk", "2")),
      G(8, 9, "N", "S", bhf("Kieswerk", "2")),
      E(8, 10, "N", bhf("Kieswerk", "2")),
      G(8, 6, "W", "O"),
      G(7, 6, "W", "O", { uebergang: "Mühleweg" }),
      /* Lokdepot mit drei Abstellgleisen */
      W(6, 6, "O", "W", "N"),
      G(6, 5, "S", "N"),
      W(6, 4, "S", "N", "O"),
      E(6, 3, "S", bhf("Depot", "1")),
      G(7, 4, "W", "O"),
      W(8, 4, "W", "O", "N"),
      E(8, 3, "S", bhf("Depot", "2")),
      E(9, 4, "W", bhf("Depot", "3")),
      G(5, 6, "W", "O"),
      /* Talstadt: Kopfbahnhof mit 2 Gleisen */
      W(4, 6, "O", "W", "S"),
      W(4, 7, "N", "S", "W"),
      G(4, 8, "N", "W"),
      E(0, 8, "O", bhf("Talstadt", "3")),
      ...reihe(1, 3, 8, bhf("Talstadt", "3")),
      E(0, 6, "O", bhf("Talstadt")),
      ...reihe(1, 3, 6, bhf("Talstadt")),
      E(0, 7, "O", bhf("Talstadt", "2")),
      ...reihe(1, 3, 7, bhf("Talstadt", "2"))
    ],
    orte: [
      { name: "Schulhaus", x: 1, y: 4 },
      { name: "Bäckerei", x: 3, y: 4 },
      { name: "Kirche", x: 10, y: 4 },
      { name: "Bauernhof", x: 6, y: 0 },
      { name: "Sägerei", x: 8, y: 0 },
      { name: "Turnhalle", x: 12, y: 4 },
      { name: "Käserei", x: 2, y: 10 },
      { name: "Velowerkstatt", x: 5, y: 9 },
      { name: "Kiesgrube", x: 11, y: 10 },
      { name: "Spital", x: 14, y: 8 },
      { name: "Wasserturm", x: 18, y: 7 },
      { name: "Hofladen", x: 18, y: 1 }
    ],
    zuege: [
      Z("IC 1", "IC", "Seedorf", "Talstadt"),
      Z("R 4", "Regio", "Seedorf", "Mühle", { halte: ["Bergli"], ab: "7:34" }),
      Z("G 3", "Güterzug", "Kieswerk", "Seedorf", { wagen: ["kies"] }),
      Z("R 2", "Regio", "Talstadt", "Seedorf", { halte: ["Wiesen", { at: "Bergli", ab: "7:50" }] }),
      Z("R 5", "Regio", "Mühle", "Talstadt", { halte: ["Wiesen"] })
    ],
    reisende: [
      { name: "Lionel", von: "Seedorf", nach: "Talstadt" },
      { name: "Grosi", von: "Seedorf", nach: "Mühle" },
      { name: "Fredi", von: "Bergli", nach: "Mühle" },
      { name: "Housi", von: "Talstadt", nach: "Wiesen" },
      { name: "Käthi", von: "Talstadt", nach: "Seedorf" },
      { name: "Joli", von: "Bergli", nach: "Seedorf" },
      { name: "Mira", von: "Mühle", nach: "Wiesen" },
      { name: "Ben", von: "Mühle", nach: "Talstadt" }
    ],
    stoerungen: [
      { art: "verspaetung", zug: "IC 1", min: 2, grund: "Die Lokführerin hat verschlafen" },
      { art: "sperrung", x: 5, y: 2, von: "7:37", bis: "7:41", grund: "Traktor steckt am Bahnübergang fest" },
      { art: "weiche", x: 14, y: 2, stellung: 0, von: "7:44", bis: "7:54", grund: "Weiche eingefroren" },
      { art: "sperrung", x: 7, y: 6, von: "7:58", bis: "8:03", grund: "Kuh auf dem Gleis" }
    ]
  },

  /* ---------- Waben: alles in Waben ---------- */
  {
    kap: "Waben",
    form: "waben",
    name: "Waben 1: Sanfte Kurven",
    story: "In Waben biegen Gleise sanft ab. Jede Wabe hat 5 Felder.",
    kacheln: [
      E(0, 2, "O", bhf("Seedorf")),
      G(1, 2, "W", "O", bhf("Seedorf")),
      G(2, 2, "W", "O"),
      G(3, 2, "W", "NO"),
      G(4, 1, "SW", "O"),
      G(5, 1, "W", "O"),
      G(6, 1, "W", "NO"),
      G(7, 0, "SW", "O"),
      G(8, 0, "W", "O", bhf("Talstadt")),
      E(9, 0, "W", bhf("Talstadt"))
    ],
    zuege: [Z("R 1", "Regio", "Seedorf", "Talstadt")]
  },
  {
    kap: "Waben",
    form: "waben",
    name: "Waben 2: Treffpunkt Bergli",
    story: "Die Ausweiche in Bergli biegt in Waben sanft ab. Wer wartet auf wen?",
    kacheln: [
      E(0, 2, "O", bhf("Seedorf")),
      G(1, 2, "W", "O", bhf("Seedorf")),
      W(2, 2, "W", "O", "NO"),
      G(3, 1, "SW", "O", bhf("Bergli", "2")),
      G(4, 1, "W", "O", bhf("Bergli", "2")),
      G(5, 1, "W", "SO", bhf("Bergli", "2")),
      ...reihe(3, 4, 2, bhf("Bergli", "1")),
      W(5, 2, "O", "W", "NW"),
      G(6, 2, "W", "O"),
      G(7, 2, "W", "O", bhf("Talstadt")),
      E(8, 2, "W", bhf("Talstadt"))
    ],
    zuege: [Z("R 1", "Regio", "Seedorf", "Talstadt"), Z("R 2", "Regio", "Talstadt", "Seedorf")]
  },
  {
    kap: "Waben",
    form: "waben",
    name: "Waben 3: Abzweig zum Kieswerk",
    story: "Der Güterzug fährt ins Kieswerk. Der Regio aus Talstadt muss warten, bis die Weiche frei ist.",
    kacheln: [
      E(0, 2, "O", bhf("Seedorf")),
      ...reihe(1, 2, 2, bhf("Seedorf")),
      G(3, 2, "W", "O"),
      W(4, 2, "W", "O", "SO"),
      G(4, 3, "NW", "O"),
      ...reihe(5, 7, 3, bhf("Kieswerk", "K")),
      E(8, 3, "W", bhf("Kieswerk", "K")),
      ...reihe(5, 6, 2),
      G(7, 2, "W", "O", bhf("Talstadt")),
      E(8, 2, "W", bhf("Talstadt"))
    ],
    zuege: [Z("G 1", "Güterzug", "Seedorf", "Kieswerk"), Z("R 2", "Regio", "Talstadt", "Seedorf", { ab: 2 })]
  },
  {
    kap: "Waben",
    form: "waben",
    name: "Waben 4: Die Kreuzung",
    story: "Zwei Linien kreuzen sich in einer Wabe. Wer fährt zuerst?",
    kacheln: [
      E(0, 2, "O", bhf("Seedorf")),
      G(1, 2, "W", "O", bhf("Seedorf")),
      G(2, 2, "W", "O"),
      X(3, 2, "W", "O", "NW", "SO"),
      G(4, 2, "W", "O"),
      G(5, 2, "W", "O", bhf("Talstadt")),
      E(6, 2, "W", bhf("Talstadt")),
      E(3, 0, "SO", bhf("Hof")),
      G(3, 1, "NW", "SO", bhf("Hof")),
      G(3, 3, "NW", "SO"),
      G(3, 4, "NW", "SO", bhf("Mühle")),
      E(3, 5, "NW", bhf("Mühle"))
    ],
    zuege: [Z("R 1", "Regio", "Seedorf", "Talstadt"), Z("R 2", "Regio", "Hof", "Mühle")]
  },
  {
    kap: "Waben",
    form: "waben",
    name: "Waben 5: Das ganze Tal",
    story:
      "Ausweiche in Bergli und Abzweig zum Kieswerk. Der lange Güterzug fährt ins Kieswerk, der Regio hält in Bergli und fährt nach Seedorf.",
    kacheln: [
      E(0, 2, "O", bhf("Seedorf")),
      ...reihe(1, 2, 2, bhf("Seedorf")),
      W(3, 2, "W", "O", "NO"),
      G(4, 1, "SW", "O", bhf("Bergli", "2")),
      G(5, 1, "W", "O", bhf("Bergli", "2")),
      G(6, 1, "W", "SO", bhf("Bergli", "2")),
      ...reihe(4, 5, 2, bhf("Bergli", "1")),
      W(6, 2, "O", "W", "NW"),
      G(7, 2, "W", "O", { tunnel: true }),
      W(8, 2, "W", "O", "SO"),
      G(8, 3, "NW", "O"),
      ...reihe(9, 10, 3, bhf("Kieswerk", "K")),
      E(11, 3, "W", bhf("Kieswerk", "K")),
      G(9, 2, "W", "O"),
      G(10, 2, "W", "O", bhf("Talstadt")),
      E(11, 2, "W", bhf("Talstadt"))
    ],
    zuege: [Z("G 1", "Güterzug", "Seedorf", "Kieswerk"), Z("R 2", "Regio", "Talstadt", "Seedorf", { halte: ["Bergli"] })]
  },

  /* ---------- Doppelspur: zwei Gleise nebeneinander ---------- */
  {
    kap: "Doppelspur",
    form: "strecke",
    name: "Doppelspur 1: Zwei Gleise",
    story:
      "Zwischen Seedorf und Talstadt liegen auf einem Stück zwei Gleise nebeneinander. Dort können sich Züge begegnen, ohne anzuhalten. Hinter den zwei Regios kommt noch ein langer Güterzug (3 Kacheln). Wer fährt auf welchem Gleis?",
    abschnitte: [
      ["bahnhof", "Seedorf", 2, 3],
      ["strecke", 2],
      ["doppelspur", 6],
      ["strecke", 2],
      ["bahnhof", "Talstadt", 2, 3]
    ],
    zuege: [
      Z("R 1", "Regio", "Seedorf", "Talstadt"),
      Z("R 2", "Regio", "Talstadt", "Seedorf"),
      Z("G 3", "Güterzug", "Talstadt", "Seedorf", { ab: 2 })
    ]
  },
  {
    kap: "Doppelspur",
    form: "kachel",
    name: "Doppelspur 2: Überholen",
    story:
      "Hinter Seedorf beginnt die Doppelspur: zwei Gleise nebeneinander, um die Kurve bis nach Talstadt. Der langsame Güterzug fährt voraus, der schnelle IC fährt eine Minute später ab. Stelle die Weiche zur Doppelspur so, dass der IC auf dem anderen Gleis überholen kann.",
    kacheln: [
      E(0, 3, "O", bhf("Seedorf")),
      G(1, 3, "W", "O", bhf("Seedorf")),
      E(0, 2, "O", bhf("Seedorf", "2")),
      G(1, 2, "W", "O", bhf("Seedorf", "2")),
      G(2, 2, "W", "S"),
      W(2, 3, "O", "W", "N"),
      Y(3, 3, "W", "O"),
      D(4, 3, "W", "N"),
      D(4, 2, "N", "S"),
      D(4, 1, "O", "S"),
      D(5, 1, "W", "O"),
      D(6, 1, "W", "O", { bahnhof: "Talstadt" }),
      D(7, 1, "W", "O", { bahnhof: "Talstadt" }),
      DE(8, 1, "W", "Talstadt")
    ],
    zuege: [Z("G 1", "Güterzug", "Seedorf", "Talstadt"), Z("IC 2", "IC", "Seedorf", "Talstadt", { ab: 1 })]
  },
  {
    kap: "Doppelspur",
    form: "waben",
    name: "Doppelspur 3: Begegnung in Bergli",
    story:
      "Von Seedorf bis Talstadt liegen zwei Gleise nebeneinander. Beide Regios stehen am Anfang auf Gleis 1 und halten in Bergli 2 Minuten. Damit sie sich nicht treffen, muss einer beim Spurwechsel hinter Bergli auf das andere Gleis.",
    kacheln: [
      DE(0, 2, "O", "Seedorf"),
      D(1, 2, "W", "O", { bahnhof: "Seedorf" }),
      D(2, 2, "W", "O"),
      D(3, 2, "W", "O", { bahnhof: "Bergli" }),
      D(4, 2, "W", "O", { bahnhof: "Bergli" }),
      D(5, 2, "W", "NO"),
      D(6, 1, "O", "SW"),
      SPW(7, 1),
      D(8, 1, "W", "O", { bahnhof: "Talstadt" }),
      DE(9, 1, "W", "Talstadt")
    ],
    zuege: [
      Z("R 1", "Regio", "Seedorf", "Talstadt", { gleis: "1", halte: ["Bergli"] }),
      Z("R 2", "Regio", "Talstadt", "Seedorf", { gleis: "1", halte: ["Bergli"] })
    ]
  }
];
