/* Levels für «Engstellen» (Test, 25.12.2026). Eine Karte, drei Aufgaben. Gesucht mit tools/engstellen.mjs */
const KARTE = `name: Engstellen
start: 7:30
karte: 9 5
kachel: 0 0 Hauptstrasse SE
kachel: 1 0 Hauptstrasse EW
kachel: 2 0 Hauptstrasse EW
kachel: 3 0 Hauptstrasse EW
kachel: 4 0 Hauptstrasse ESW
kachel: 5 0 Hauptstrasse EW
kachel: 6 0 Hauptstrasse EW
kachel: 7 0 Hauptstrasse EW
kachel: 8 0 Hauptstrasse SW
kachel: 0 1 Dorfstrasse NS
kachel: 4 1 Gasse NS
kachel: 8 1 Dorfstrasse NS
kachel: 0 2 Dorfstrasse NES
kachel: 1 2 Dorfstrasse EW
kachel: 2 2 Gasse EW
kachel: 3 2 Gasse EW ausweichstelle=S
kachel: 4 2 Dorfstrasse NESW
kachel: 5 2 Dorfstrasse EW
kachel: 6 2 Brücke EW
kachel: 7 2 Dorfstrasse EW
kachel: 8 2 Dorfstrasse NSW
kachel: 0 3 Dorfstrasse NS
kachel: 4 3 Gasse NS
kachel: 8 3 Dorfstrasse NS
kachel: 0 4 Dorfstrasse NE
kachel: 1 4 Dorfstrasse EW
kachel: 2 4 Gasse EW ausweichstelle=N
kachel: 3 4 Gasse EW
kachel: 4 4 Dorfstrasse NEW
kachel: 5 4 Dorfstrasse EW
kachel: 6 4 Brücke EW
kachel: 7 4 Dorfstrasse EW
kachel: 8 4 Dorfstrasse NW
kachel: 6 1 Wasser NS
kachel: 6 3 Wasser NS
kachel: 2 1 Wald
kachel: 2 3 Stadt
ort: Schulhaus 1 2 N
ort: Mühle 0 3 W
ort: Spital 1 4 S
ort: Hof 0 1 W
ort: Post 5 2 N
ort: Kirche 5 4 S
ort: Werft 7 2 S
ort: Bäckerei 8 3 E
ort: Gärtnerei 7 4 S
ort: Bahnhof 8 1 E
`;
/* Hauptstrasse geradeaus: 80 (Landstrasse) */
const TEMPO = { "1,0": 80, "2,0": 80, "3,0": 80, "5,0": 80, "6,0": 80, "7,0": 80 };
export const NAMEN = {
  "1,0": "Landstrasse",
  "2,0": "Landstrasse",
  "3,0": "Landstrasse",
  "5,0": "Landstrasse",
  "6,0": "Landstrasse",
  "7,0": "Landstrasse",
  "4,1": "Waldgasse",
  "4,3": "Stadtgasse",
  "2,2": "Dorfgasse",
  "3,2": "Dorfgasse",
  "2,4": "Feldgasse",
  "3,4": "Feldgasse",
  "6,2": "obere Brücke",
  "6,4": "untere Brücke"
};
/* Namen gross auf die Karte: [x, y in Kacheln, Name] */
export const TAFELN = [
  [2.5, 1.0, "Landstrasse"],
  [6.5, 1.0, "Landstrasse"],
  [5.12, 1.55, "Waldgasse"],
  [5.12, 3.35, "Stadtgasse"],
  [3.05, 1.98, "Dorfgasse"],
  [3.2, 4.08, "Feldgasse"],
  [6.5, 1.98, "obere Brücke"],
  [6.5, 3.98, "untere Brücke"]
];
/* max = Felder pro Minute vorwärts (8 = Tempo 80), rv = rückwärts */
export const ARTEN = {
  Velo: { key: "velo", max: 2, rv: 1 },
  Traktor: { key: "traktor", max: 3, rv: 1, W: 24, L: 50 },
  Lastwagen: { key: "lastwagen", max: 6, rv: 2 },
  Kleinbus: { key: "kleinbus", max: 7, rv: 2 },
  Auto: { key: "auto", max: 8, rv: 3 }
};
/* beste = kleinste verlorene Zeit, die tools/engstellen.mjs findet (alle Strecken am Start, alle Abmachungen, ohne Umplanen unterwegs).
   start/pfad = diese Lösung (test/engstelle.test.mjs spielt sie nach). Fristen = Ankunft in dieser Lösung + 3 Minuten.
   Fahrzeug: [Art, Person, von, nach, Frist, Auftrag] */
export const ENGSTELLEN = [
  {
    name: "Das Velo in der Gasse",
    story: "Der kürzeste Weg führt für alle drei durch die Dorfgasse. Dort ist aber nur Platz für eines, und das Velo fährt höchstens 20.",
    beste: 2,
    start: [0, 0, 3],
    pfad: [1],
    fahrzeuge: [
      ["Auto", "Mia", "Hof", "Werft", "7:44", "Holt ein Boot."],
      ["Velo", "Lea", "Post", "Hof", "7:46", "Bringt Briefe."],
      ["Lastwagen", "Beat", "Mühle", "Bahnhof", "7:49", "Bringt Mehl."]
    ]
  },
  {
    name: "Kurz oder schnell?",
    story: "Traktor und Velo kommen auf der Landstrasse nicht schneller voran als im Dorf. Für wen lohnt sich der Umweg?",
    beste: 3,
    start: [3, 1, 0, 0],
    pfad: [1],
    fahrzeuge: [
      ["Auto", "Mia", "Hof", "Bäckerei", "7:46", "Holt Gipfeli."],
      ["Traktor", "Beat", "Bäckerei", "Schulhaus", "7:48", "Bringt den Pausenapfel."],
      ["Lastwagen", "Sara", "Mühle", "Bahnhof", "7:47", "Bringt Mehl."],
      ["Velo", "Noah", "Bahnhof", "Mühle", "7:56", "Fährt zur Arbeit."]
    ]
  },
  {
    name: "Alle wollen durch",
    story: "Sechs auf einmal, vom Velo bis zum Auto. Zählt die Punkte, bevor ihr losfahrt.",
    beste: 5,
    start: [1, 0, 0, 0, 1, 0],
    pfad: [0, 1, 0],
    fahrzeuge: [
      ["Auto", "Mia", "Hof", "Werft", "7:45", "Holt ein Boot."],
      ["Lastwagen", "Beat", "Werft", "Mühle", "7:45", "Bringt Säcke."],
      ["Velo", "Lea", "Spital", "Werft", "7:51", "Fährt zur Arbeit."],
      ["Kleinbus", "Frau Weber", "Gärtnerei", "Spital", "7:46", "Bringt Besuch."],
      ["Traktor", "Noah", "Mühle", "Bäckerei", "7:48", "Bringt Mehl."],
      ["Auto", "Ida", "Bäckerei", "Schulhaus", "7:44", "Bringt Znüni."]
    ]
  }
];
export const level = (fahrzeuge, name) => ({
  karte: name ? KARTE.replace("name: Engstellen", "name: " + name) : KARTE,
  tempo: TEMPO,
  namen: NAMEN,
  arten: ARTEN,
  fahrzeuge
});
export const aufgabe = k => level(ENGSTELLEN[k].fahrzeuge, ENGSTELLEN[k].name);
