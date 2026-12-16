/* Level «Bodenkarte: Die Busstadt» – nach der grossen, von Hand gezeichneten Strassenkarte am Boden (Fotos 10.12.2026)
   und den zwei A2-Grundplänen «Buslinien» und «Zeichnung Strassen».
   Die Zeichnung ist hochkant (9 × 17 Kacheln zu 15 cm). Die Kachelwelt erlaubt höchstens 14 Zeilen, darum wird sie
   hier um 90° nach links gedreht: oben in der Zeichnung = links im Spiel.
   Aufruf: node tools/bodenkarte.mjs   (setzt die Fristen und schreibt src/levels/bodenkarte.js; PRUEFEN=1 löst danach alles zusammen) */
import fs from "fs";
import * as W from "../src/engine/welt.js";
import { beam } from "./beam.mjs";

const COLS = 9,
  ROWS = 17; /* in der Zeichnung (hochkant) */
/* Drehung: Zeichnung (c, r) → Spiel (x = r, y = COLS-1-c); Richtungen N→W, E→N, S→E, W→S */
const ROT = { N: "W", E: "N", S: "E", W: "S" };
const rd = s => s.replace(/[NESW]/g, d => ROT[d]);
const pos = (c, r) => `${r} ${COLS - 1 - c}`;

const H = "Hauptstrasse",
  D = "Dorfstrasse",
  Q = "Quartierstrasse";
const T = {}; /* "c,r" → [Art, Arme, Zusätze…] */
const put = (c, r, ...a) => (T[c + "," + r] = a);
/* Hauptstrasse oben (in der Zeichnung) mit den beiden Ecken */
put(1, 0, H, "ES");
put(2, 0, H, "ESW", "quer=" + D); /* die Dorfstrasse mündet ein: Haifischzähne */
for (let c = 3; c <= 5; c++) put(c, 0, H, "EW");
put(6, 0, H, "ESW", "quer=" + Q); /* Zufahrt zur Wendeschlaufe beim Busbahnhof */
/* links aussen: Hauptstrasse */
for (let r = 1; r <= 15; r++) put(1, r, H, "NS");
put(1, 6, H, "NESW", "quer=" + D); /* Querstrasse zur grossen Kreuzung */
put(1, 9, H, "NES", "quer=" + Q); /* schräge Verbindung mit Haltestelle */
put(0, 6, D, "EW"); /* führt links aus der Karte */
/* zweite Strasse: Dorfstrasse mit der grossen Kreuzung */
for (let r = 1; r <= 15; r++) put(2, r, D, "NS");
put(2, 6, D, "NESW"); /* die grosse Kreuzung */
put(2, 9, D, "NSW", "quer=" + Q);
/* Dorfstrasse von der Kreuzung nach unten (in der Zeichnung «467») */
put(3, 6, D, "SW");
for (let r = 7; r <= 15; r++) put(3, r, D, "NS");
/* Hauptstrasse unten */
put(1, 16, H, "NE");
put(2, 16, H, "NEW", "quer=" + D);
put(3, 16, H, "NEW", "quer=" + D, "stop=N"); /* STOP-Linie in der Zeichnung */
put(4, 16, H, "EW");
put(5, 16, H, "EW");
put(6, 16, H, "NW");
/* rechts: breite Hauptstrasse mit Fussgängerstreifen und Inseln */
for (let r = 1; r <= 15; r++) put(6, r, H, "NS");
put(6, 1, H, "NS", "insel");
put(6, 3, H, "NS", "insel");
put(6, 7, H, "NES", "quer=" + Q);
/* Busbahnhof mit Wendeschlaufe ganz rechts */
put(7, 7, Q, "EW");
put(8, 7, Q, "NW");
put(7, 0, Q, "EW");
put(8, 0, Q, "NSW"); /* führt oben aus der Karte */
for (let r = 1; r <= 6; r++) put(8, r, Q, "NS");
put(7, 2, "Busbahnhof", "E");
put(7, 3, "Busbahnhof", "E");
put(7, 6, "Park"); /* grünes Dreieck */
put(7, 1, "Park");
put(7, 4, "Parkplatz", "E");
/* Häuser, Park, Wald, Flugfeld (aus den Grundplänen) */
for (let r = 1; r <= 5; r++) for (let c = 3; c <= 5; c++) put(c, r, r === 3 && c === 4 ? "Park" : "Stadt");
for (let r = 6; r <= 15; r++) for (let c = 4; c <= 5; c++) put(c, r, r >= 10 && r <= 12 ? "Park" : "Stadt");
for (let r = 0; r <= 16; r++) if (!T["0," + r]) put(0, r, r <= 4 ? "Wald" : "Wiese");
for (let r = 8; r <= 16; r++) for (let c = 7; c <= 8; c++) put(c, r, r <= 10 ? "Stadt" : "Wald");
put(0, 16, "Wald");
put(7, 5, "Stadt");
put(8, 16, "Wald");

const kacheln = Object.entries(T).map(([k, a]) => {
  const [c, r] = k.split(",").map(Number);
  const [art, arme, ...zu] = a;
  const z = zu.map(o => (/^(stop|busspur|ausweichstelle|veloweg|engstelle)=/.test(o) ? o.replace(/=(.*)$/, (_, v) => "=" + rd(v)) : o));
  if (/^(Stadt|Park|Wald|Wiese)$/.test(art)) return `kachel: ${pos(c, r)} ${art}`;
  if (/^(Busbahnhof|Parkplatz)$/.test(art)) return `kachel: ${pos(c, r)} ${art} ${rd(arme)}`;
  return `kachel: ${pos(c, r)} ${art} ${rd(arme)}${z.length ? " " + z.join(" ") : ""}`;
});
/* Orte (c, r, Seite in der Zeichnung) */
const ORTE = [
  ["Busbahnhof", 8, 2, "W"],
  ["Bäckerei", 4, 0, "S"],
  ["Zuhause Mira", 0, 6, "N"],
  ["Spital", 5, 16, "N"],
  ["Schulhaus", 3, 12, "E"],
  ["Bauernhof", 1, 12, "W"],
  ["Flugfeld", 1, 15, "W"],
  ["Kiosk", 6, 5, "E"],
  ["Hotel", 6, 11, "W"],
  ["Werkhof", 8, 5, "E"]
];
const orte = ORTE.map(([n, c, r, s]) => `ort: ${n} ${pos(c, r)} ${ROT[s]}`);
/* Haltestellen mit allen Linien, die dort halten (Zahlen aus der Zeichnung) */
const HALTE = [
  ["Obertor", "1,467,607", 3, 0],
  ["Nordplatz", "7,13,188,703", 5, 0],
  ["Ahornweg", "607,703", 1, 3],
  ["Lindenweg", "1,467,607", 2, 3],
  ["Westtor", "607,703", 1, 7],
  ["Kreuzplatz", "1,7,607", 2, 7],
  ["Mattenweg", "467", 3, 8],
  ["Querweg", "1,7", 1, 10],
  ["Südwest", "1,13,703", 1, 14],
  ["Südstrasse", "1,467,703", 4, 16],
  ["Seebucht", "7,13,188", 6, 4],
  ["Inselplatz", "7,13,467", 6, 8]
];
const halte = HALTE.map(([n, l, c, r]) => `haltestelle: ${n} ${l} ${pos(c, r)}`);
const LINIEN = {
  1: ["Obertor", "Lindenweg", "Kreuzplatz", "Querweg", "Südwest", "Südstrasse"],
  7: ["Kreuzplatz", "Querweg", "Inselplatz", "Seebucht", "Nordplatz"],
  /* 13 und 607 in Gegenrichtung, damit nicht zwei Busse an der gleichen Haltestelle starten */
  13: ["Südwest", "Inselplatz", "Seebucht", "Nordplatz"],
  188: ["Busbahnhof", "Seebucht", "Nordplatz"],
  467: ["Südstrasse", "Inselplatz", "Obertor", "Lindenweg", "Mattenweg"],
  607: ["Ahornweg", "Westtor", "Kreuzplatz", "Lindenweg", "Obertor"],
  703: ["Nordplatz", "Ahornweg", "Westtor", "Südwest", "Südstrasse"]
};
const linien = Object.entries(LINIEN).map(([n, l]) => `linie: ${n} | ${l.join(", ")}`);
/* Fussgängerstreifen aus der Zeichnung (rechte Hauptstrasse, Busbahnhof) */
const dyn = [
  `fussgänger: ${pos(6, 1)} 7:33 schritte=5 pause=6`,
  `fussgänger: ${pos(6, 3)} 7:39 schritte=5 pause=6`,
  `fussgänger: ${pos(8, 5)} 7:36 schritte=4 pause=5`
];
/* Spielende: alle sieben Buslinien (wie überall von den Spielenden gesteuert, Rückmeldung 14./16.12.2026), ein Auto, ein Velo, ein Lastwagen. */
const FZ = [
  "fahrzeug: Bus 1 | Frau Keller |  | FRIST | Fährt die Linie 1 über die grosse Kreuzung.",
  "fahrzeug: Bus 467 | Nico |  | FRIST | Fährt die Linie 467 durch die Dorfstrasse.",
  "fahrzeug: Bus 7 | Herr Brunner |  | FRIST | Fährt die Linie 7 über den Inselplatz zur Seebucht.",
  "fahrzeug: Bus 13 | Elif |  | FRIST | Fährt die Linie 13 von Südwest zum Nordplatz.",
  "fahrzeug: Bus 188 | Jonas |  | FRIST | Fährt die Linie 188 zum Busbahnhof.",
  "fahrzeug: Bus 607 | Frau Meier |  | FRIST | Fährt die Linie 607 vom Ahornweg zum Obertor.",
  "fahrzeug: Bus 703 | Luca |  | FRIST | Fährt die Linie 703 vom Nordplatz zur Südstrasse.",
  "fahrzeug: Auto | Mira | Zuhause Mira → Spital | FRIST | Bringt Grosi zur Kontrolle.",
  "fahrzeug: Velo | Lina | Bauernhof → Schulhaus | FRIST | Bringt Eier für den Znüni.",
  "fahrzeug: Lastwagen | Sara | Werkhof → Schulhaus | FRIST | Bringt neue Pulte."
];
const NPC = [
  `verkehr: Auto | ${pos(0, 6)} → ${pos(8, 0)} | 7:32 | alle 6 bis 7:50`
];
const KOPF = `name: Bodenkarte: Die Busstadt
stufe: schwer
kapitel: Bodenkarte
start: 7:30
geschichte: Diese Stadt ist am Boden entstanden: auf vielen zusammengeklebten Blättern, mit Bleistift, Lineal und Farbstift. Sieben Buslinien fahren um die grosse Schlaufe, über die grosse Kreuzung und zum Busbahnhof. Ihr fahrt alle sieben Buslinien, dazu Mira, Lina und Sara. Nur ein paar graue Autos fahren von selbst.
ende: Alle Busse waren pünktlich, und an den Fussgängerstreifen sind alle gut hinübergekommen. Die Busstadt funktioniert!
karte: ${ROWS} ${COLS}`;

const roh = [KOPF, ...kacheln, ...orte, ...halte, ...linien, ...dyn, ...FZ, ...NPC].join("\n");
const hm = t => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
const L0 = W.parseWorld(roh.replace(/FRIST/g, "9:00"));
if (L0.errors.length) {
  console.log("FEHLER", L0.errors);
  process.exit(1);
}
const lines = roh.split("\n"),
  rest = lines.filter(l => !l.startsWith("fahrzeug:") && !l.startsWith("verkehr:"));
const allein = FZ.map(v => beam("welt", rest.concat([v.replace("FRIST", "9:00")]).join("\n"), 30, 60, 60, 1).rounds);
if (allein.some(a => !a)) {
  console.log("allein nicht lösbar:", allein.join(" "));
  process.exit(1);
}
const RESERVE = 4 + Math.floor(FZ.length / 2);
let k = 0;
const fin = roh.replace(/FRIST/g, () => hm(L0.start + allein[k++] + RESERVE));
console.log("allein", allein.join(" "), "Reserve", RESERVE);
if (process.env.PRUEFEN) {
  const t0 = Date.now();
  let r = null;
  for (const seed of [1, 2, 3]) {
    r = beam("welt", fin, 40, 70, 120, seed, true);
    if (r.rounds) break;
  }
  console.log(
    r.rounds ? `zusammen gelöst in ${r.rounds} Runden (${Math.round((Date.now() - t0) / 1000)} s)` : "zusammen NICHT gelöst",
    r.err || ""
  );
}
fs.writeFileSync(
  new URL("../src/levels/bodenkarte.js", import.meta.url),
  `/* «Bodenkarte: Die Busstadt» – erzeugt mit tools/bodenkarte.mjs aus der gezeichneten Strassenkarte am Boden. Nicht von Hand ändern. */\nexport const BODENKARTE = [\n${JSON.stringify(fin)}\n];\n`
);
console.log("src/levels/bodenkarte.js geschrieben");
