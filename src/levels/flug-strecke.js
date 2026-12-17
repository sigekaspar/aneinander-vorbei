/* Flugwelt · Strecke 1–5, länger und voller (17.12.2026, wie Kachel und Waben).
   Eine Strecke: alles liegt auf einer Linie, hin und her. Wer an einem Flughafen vorbei will, muss dort landen –
   darum fliegt man zwischen Nachbarn, und auf der einspurigen Strecke ist Gegenverkehr verboten.
   Abschnitte siehe streckeZuKacheln in src/engine/flugform.js (Reihe y = 1, darüber Sprungplätze, darunter Vorfeld und Platz H). */

const F = (id, typ, start, ziel, ab, o = {}) => ({ id, typ, start, ziel, ab, ...o });

/* Landschaft für eine Strecke: drei Reihen (oben, Linie, unten), so breit wie die Strecke */
const land = (oben, mitte, unten) => ({ zeilen: [oben, mitte, unten] });

/* ---------- Strecke 1: Der erste Morgen (9 Kacheln) ---------- */
const S1 = {
  kap: "Strecke",
  form: "strecke",
  name: "Strecke 1: Der erste Morgen",
  story:
    "7 Uhr in Seebach. Die «Säntis» steht an Gate A. Auf dem schraffierten Vorfeld zieht sie der Schlepper, dann rollt sie selbst zur Piste. Der Tower gibt die Startfreigabe 🛫, bei 140 km/h hebt sie ab und fliegt nach Wien. Gleichzeitig kommt die «Pilatus» aus Paris und will landen, und der Helikopter «Rega» kommt aus Wien auf seinen Platz H. Auf der Piste darf immer nur ein Flugzeug sein.",
  uhr: "7:00",
  schluss: "7:35",
  abschnitte: [
    ["ort", "Richtung Paris"],
    ["strecke", 1],
    ["piste", 2, "Seebach"],
    ["strecke", 1],
    ["heli", "Seebach"],
    ["strecke", 2],
    ["ort", "Richtung Wien"]
  ],
  flugzeuge: [
    F("Säntis", "A320", "Seebach A", "Richtung Wien", "7:00"),
    F("Rega", "Helikopter", "Richtung Wien", "Seebach H", "7:01"),
    F("Pilatus", "A320", "Richtung Paris", "Seebach B", "7:02", { v: 400 })
  ],
  reisende: [
    { name: "Herr Brunner", von: "Seebach", nach: "Richtung Wien" },
    { name: "Frau Meier", von: "Richtung Paris", nach: "Seebach" }
  ],
  stoerungen: [{ art: "voegel", x: 5, y: 1, von: "7:10", bis: "7:14", grund: "Vogelschwarm über dem Feld" }],
  orte: [{ name: "Bauernhof", x: 6, y: 0, icon: "🏡" }],
  gelaende: land("WWWWLLLLL", "LLLLLLLLL", "LLLLLLFFL")
};

/* ---------- Strecke 2: Hin und her (12 Kacheln) ---------- */
const S2 = {
  kap: "Strecke",
  form: "strecke",
  name: "Strecke 2: Hin und her",
  story:
    "Die «Säntis» startet nach Wien, die «Pilatus» kommt von dort. Die Strecke ist einspurig: Gegenverkehr ist verboten. Wer wartet am Boden, wer kreist in der Warteschlaufe? Dazu landet die «Eiger» aus Paris, und die «Rega» bringt Dr. Hug auf den Platz H. Um 7:06 zieht ein Gewitter über die Strecke.",
  uhr: "7:00",
  schluss: "8:15",
  abschnitte: [
    ["ort", "Richtung Paris"],
    ["strecke", 2],
    ["piste", 3, "Seebach"],
    ["strecke", 1],
    ["heli", "Seebach"],
    ["strecke", 3],
    ["ort", "Richtung Wien"]
  ],
  flugzeuge: [
    F("Säntis", "A320", "Seebach A", "Richtung Wien", "7:00"),
    F("Rega", "Helikopter", "Richtung Wien", "Seebach H", "7:00"),
    F("Pilatus", "A320", "Richtung Wien", "Seebach B", "7:03", { v: 400 }),
    F("Eiger", "A350", "Richtung Paris", "Seebach D", "7:04", { v: 400 })
  ],
  reisende: [
    { name: "Herr Brunner", von: "Seebach", nach: "Richtung Wien" },
    { name: "Lea", von: "Richtung Wien", nach: "Seebach" },
    { name: "Dr. Hug", von: "Richtung Wien", nach: "Seebach" }
  ],
  stoerungen: [
    { art: "gewitter", x: 9, y: 1, von: "7:06", bis: "7:10", grund: "Gewitter über dem Wald" },
    { art: "verspaetung", flugzeug: "Eiger", min: 2, grund: "Gegenwind" }
  ],
  orte: [
    { name: "Kirche", x: 2, y: 0, icon: "⛪" },
    { name: "Bauernhof", x: 10, y: 2, icon: "🏡" }
  ],
  gelaende: land("LLLLLLLLFFFL", "LLLLLLLLLLLL", "WWLLLLLLLLLL")
};

/* ---------- Strecke 3: Genf–Bern (13 Kacheln) ---------- */
const S3 = {
  kap: "Strecke",
  form: "strecke",
  name: "Strecke 3: Genf–Bern",
  story:
    "Zwei Flughäfen, zwei Tower. Der grosse A380 «Riese» fliegt von Genf nach Paris, er passt nur an Gate A und auf die breiten Pistenenden. Die «Aare» fliegt von Bern nach Genf, die «Léman» von Genf nach Bern, und die «Pilatus» kommt aus Wien nach Bern. Zwischen Genf und Bern ist die Strecke einspurig. Ab 7:20 liegt Nebel über Bern: Aufsetzen geht dann höchstens mit 400 km/h.",
  uhr: "7:00",
  schluss: "8:15",
  abschnitte: [
    ["ort", "Richtung Paris"],
    ["strecke", 1],
    ["piste", 2, "Genf", { gross: true, breit: true }],
    ["strecke", 4],
    ["piste", 2, "Bern"],
    ["strecke", 2],
    ["ort", "Richtung Wien"]
  ],
  flugzeuge: [
    F("Riese", "A380", "Genf A", "Richtung Paris", "7:00"),
    F("Aare", "A320", "Bern B", "Genf B", "7:00"),
    F("Pilatus", "A320", "Richtung Wien", "Bern A", "7:02", { v: 400 }),
    F("Léman", "A320", "Genf B", "Bern B", "7:05")
  ],
  reisende: [
    { name: "Familie Meier", von: "Genf", nach: "Richtung Paris" },
    { name: "Herr Keller", von: "Bern", nach: "Genf" },
    { name: "Frau Rossi", von: "Richtung Wien", nach: "Bern" },
    { name: "Lea", von: "Genf", nach: "Bern" }
  ],
  stoerungen: [
    { art: "voegel", x: 6, y: 1, von: "7:08", bis: "7:12", grund: "Vogelschwarm über dem Mittelland" },
    { art: "nebel", flughafen: "Bern", von: "7:20", bis: "7:35", grund: "Nebel in Bern" }
  ],
  orte: [
    { name: "Käserei", x: 6, y: 2, icon: "🧀" },
    { name: "Schloss", x: 11, y: 0, icon: "🏰" }
  ],
  gelaende: land("LLLLFFFFFLLLL", "LLLLLLLLLLLLL", "WWWWLLLLLLLLL")
};

/* ---------- Strecke 4: Drei Flughäfen (18 Kacheln) ---------- */
const S4 = {
  kap: "Strecke",
  form: "strecke",
  name: "Strecke 4: Drei Flughäfen",
  story:
    "Genf, Bern und Zürich liegen auf einer Linie. Wer von Genf nach Zürich will, muss in Bern umsteigen: Frau Rossi fliegt mit der «Léman» nach Bern und dort mit der «Limmat» weiter. Beide Strecken sind einspurig. Der Helikopter «Rega» bringt Dr. Hug auf den Platz H in Zürich. Um 7:12 wird die Piste in Bern vom Schnee geräumt.",
  uhr: "7:00",
  schluss: "8:35",
  abschnitte: [
    ["ort", "Richtung Paris"],
    ["strecke", 1],
    ["piste", 2, "Genf"],
    ["strecke", 3],
    ["piste", 2, "Bern"],
    ["strecke", 3],
    ["piste", 2, "Zürich"],
    ["strecke", 1],
    ["heli", "Zürich"],
    ["strecke", 1],
    ["ort", "Richtung Wien"]
  ],
  flugzeuge: [
    F("Léman", "A320", "Genf A", "Bern A", "7:00"),
    F("Rega", "Helikopter", "Richtung Wien", "Zürich H", "7:00"),
    F("Säntis", "A320", "Zürich A", "Bern B", "7:01"),
    F("Pilatus", "A320", "Richtung Wien", "Zürich A", "7:04", { v: 400 }),
    F("Rhone", "A320", "Richtung Paris", "Genf B", "7:06", { v: 400 }),
    F("Limmat", "A320", "Bern A", "Zürich B", "7:40")
  ],
  reisende: [
    { name: "Frau Rossi", von: "Genf", nach: "Zürich", ueber: "Bern" },
    { name: "Herr Keller", von: "Zürich", nach: "Bern" },
    { name: "Dr. Hug", von: "Richtung Wien", nach: "Zürich" },
    { name: "Lea", von: "Richtung Wien", nach: "Zürich" },
    { name: "Familie Graf", von: "Richtung Paris", nach: "Genf" }
  ],
  stoerungen: [
    { art: "gewitter", x: 5, y: 1, von: "7:06", bis: "7:10", grund: "Gewitter über dem Mittelland" },
    { art: "sperrung", x: 7, y: 1, von: "7:12", bis: "7:18", grund: "Schneeräumung" }
  ],
  orte: [
    { name: "Bauernhof", x: 5, y: 2, icon: "🏡" },
    { name: "Kirche", x: 12, y: 0, icon: "⛪" },
    { name: "Schule", x: 16, y: 2, icon: "🏫" }
  ],
  gelaende: land("LLLLLLLLLLLLLLWWWL", "LLLLLLLLLLLLLLLLLL", "WWWWLLLLLLLLLLLLLL")
};

/* ---------- Strecke 5: Die Springer und der volle Himmel (16 Kacheln) ---------- */
const S5 = {
  kap: "Strecke",
  form: "strecke",
  name: "Strecke 5: Die Springer und der volle Himmel",
  story:
    "Ganz im Westen liegt der kleine Flugplatz Birrfeld. Die «Piccolo» bringt Fallschirmspringer zur Allmend: über der Allmend eine Schlaufe, dann zurück. In Seebach starten und landen die Linienflüge, in Talwil auch. Frau Rossi kommt mit der «Pilatus» aus Wien nach Talwil, Herr Keller fliegt mit der «Föhn» von Talwil nach Seebach. Die «Rega» fliegt zu ihrem Platz in Talwil. Gewitter, Nebel in Talwil und eine Verspätung machen es spannend.",
  uhr: "7:00",
  schluss: "8:30",
  abschnitte: [
    ["ort", "Richtung Paris"],
    ["kurzpiste", "Birrfeld"],
    ["strecke", 1],
    ["sprung", "Allmend"],
    ["strecke", 1],
    ["piste", 2, "Seebach"],
    ["strecke", 3],
    ["piste", 2, "Talwil"],
    ["strecke", 1],
    ["heli", "Talwil"],
    ["strecke", 1],
    ["ort", "Richtung Wien"]
  ],
  flugzeuge: [
    F("Piccolo", "Propeller", "Birrfeld A", "Birrfeld A", "7:00", { halte: ["Allmend"] }),
    F("Säntis", "A320", "Seebach A", "Talwil A", "7:00"),
    F("Rega", "Helikopter", "Richtung Wien", "Talwil H", "7:00"),
    F("Pilatus", "A320", "Richtung Wien", "Talwil B", "7:02", { v: 400 }),
    F("Eiger", "A350", "Talwil A", "Richtung Wien", "7:03"),
    F("Föhn", "A320", "Talwil B", "Seebach B", "7:20")
  ],
  reisende: [
    { name: "Frau Rossi", von: "Richtung Wien", nach: "Talwil" },
    { name: "Herr Keller", von: "Talwil", nach: "Seebach" },
    { name: "Herr Brunner", von: "Seebach", nach: "Talwil" },
    { name: "Lea", von: "Talwil", nach: "Richtung Wien" }
  ],
  stoerungen: [
    { art: "verspaetung", flugzeug: "Eiger", min: 3, grund: "Das Gepäck kommt spät" },
    { art: "gewitter", x: 8, y: 1, von: "7:05", bis: "7:09", grund: "Gewitter über dem Wald" },
    { art: "nebel", flughafen: "Talwil", von: "7:15", bis: "7:28", grund: "Nebel in Talwil" }
  ],
  orte: [
    { name: "Zeltplatz", x: 4, y: 0, icon: "⛺" },
    { name: "Kirche", x: 10, y: 0, icon: "⛪" },
    { name: "Bauernhof", x: 8, y: 2, icon: "🏡" }
  ],
  gelaende: land("WWWLLLLLLLLLLLLL", "LLLLLLLFFFLLLLLL", "WLLLLLLLLLLLLLLL")
};

export const STRECKE_LEVELS = [S1, S2, S3, S4, S5];
