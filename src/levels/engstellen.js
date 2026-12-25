/* Levels für «Engstellen» (Test, 25.12.2026). Eine Karte, Aufgaben von leicht bis schwer. Gesucht mit tools/engstellen.mjs */
const KARTE = `name: Engstellen
start: 7:30
karte: 11 7
kachel: 0 0 Hauptstrasse SE
kachel: 1 0 Hauptstrasse EW
kachel: 2 0 Hauptstrasse EW
kachel: 3 0 Hauptstrasse EW
kachel: 4 0 Hauptstrasse ESW
kachel: 5 0 Hauptstrasse EW
kachel: 6 0 Hauptstrasse EW
kachel: 7 0 Hauptstrasse EW
kachel: 8 0 Hauptstrasse EW
kachel: 9 0 Hauptstrasse EW
kachel: 10 0 Hauptstrasse SW
kachel: 0 1 Dorfstrasse NS
kachel: 4 1 Gasse NS
kachel: 10 1 Dorfstrasse NS
kachel: 0 2 Dorfstrasse NES
kachel: 1 2 Dorfstrasse EW
kachel: 2 2 Gasse EW
kachel: 3 2 Gasse EW ausweichstelle=S
kachel: 4 2 Dorfstrasse NESW
kachel: 5 2 Dorfstrasse EW
kachel: 6 2 Dorfstrasse EW
kachel: 7 2 Dorfstrasse ESW
kachel: 8 2 Brücke EW
kachel: 9 2 Dorfstrasse EW
kachel: 10 2 Dorfstrasse NSW
kachel: 0 3 Dorfstrasse NS
kachel: 4 3 Gasse NS
kachel: 7 3 Gasse NS
kachel: 10 3 Dorfstrasse NS
kachel: 0 4 Dorfstrasse NES
kachel: 1 4 Gasse EW ausweichstelle=N
kachel: 2 4 Gasse EW
kachel: 3 4 Dorfstrasse EW
kachel: 4 4 Dorfstrasse NESW
kachel: 5 4 Kiesweg EW
kachel: 6 4 Kiesweg EW
kachel: 7 4 Dorfstrasse NEW
kachel: 8 4 Brücke EW
kachel: 9 4 Dorfstrasse EW
kachel: 10 4 Dorfstrasse NSW
kachel: 0 5 Dorfstrasse NS
kachel: 4 5 Gasse NS
kachel: 10 5 Dorfstrasse NS
kachel: 0 6 Dorfstrasse NE
kachel: 1 6 Dorfstrasse EW
kachel: 2 6 Dorfstrasse EW
kachel: 3 6 Dorfstrasse EW
kachel: 4 6 Dorfstrasse NEW
kachel: 5 6 Gasse EW
kachel: 6 6 Gasse EW ausweichstelle=N
kachel: 7 6 Dorfstrasse EW
kachel: 8 6 Brücke EW
kachel: 9 6 Dorfstrasse EW
kachel: 10 6 Dorfstrasse NW
kachel: 8 1 Wasser NS
kachel: 8 3 Wasser NS
kachel: 8 5 Wasser NS
kachel: 2 1 Wald
kachel: 6 1 Wald
kachel: 2 3 Stadt
kachel: 6 5 Stadt
ort: Hof 0 1 W
ort: Mühle 0 3 W
ort: Säge 0 5 W
ort: Schulhaus 1 2 N
ort: Spital 2 6 S
ort: Post 5 2 N
ort: Kirche 7 6 S
ort: Werft 9 2 N
ort: Gärtnerei 9 4 S
ort: Bahnhof 10 1 E
ort: Bäckerei 10 3 E
ort: Schwimmbad 9 6 S
`;
/* Hauptstrasse geradeaus: 80 (Landstrasse) */
const LAND = [1, 2, 3, 5, 6, 7, 8, 9].map(x => x + ",0");
const TEMPO = Object.fromEntries(LAND.map(k => [k, 80]));
export const NAMEN = {
  ...Object.fromEntries(LAND.map(k => [k, "Landstrasse"])),
  "4,1": "Waldgasse",
  "4,3": "Stadtgasse",
  "4,5": "Hintergasse",
  "7,3": "Ufergasse",
  "2,2": "Dorfgasse",
  "3,2": "Dorfgasse",
  "1,4": "Feldgasse",
  "2,4": "Feldgasse",
  "5,4": "Kiesweg",
  "6,4": "Kiesweg",
  "5,6": "Kirchgasse",
  "6,6": "Kirchgasse",
  "8,2": "obere Brücke",
  "8,4": "mittlere Brücke",
  "8,6": "untere Brücke"
};
/* Namen gross auf die Karte: [x, y in Kacheln, Name] */
export const TAFELN = [
  [2.5, 1.0, "Landstrasse"],
  [7.0, 1.0, "Landstrasse"],
  [5.12, 1.55, "Waldgasse"],
  [5.12, 3.45, "Stadtgasse"],
  [5.17, 5.45, "Hintergasse"],
  [6.35, 3.45, "Ufergasse"],
  [3.05, 1.98, "Dorfgasse"],
  [1.9, 5.0, "Feldgasse"],
  [6.0, 4.0, "Kiesweg"],
  [5.9, 6.98, "Kirchgasse"],
  [8.5, 1.98, "obere Brücke"],
  [8.5, 3.98, "mittlere Brücke"],
  [8.5, 5.98, "untere Brücke"]
];
/* max = Felder pro Minute vorwärts (8 = Tempo 80), rv = rückwärts */
export const ARTEN = {
  Velo: { key: "velo", max: 2, rv: 1 },
  Traktor: { key: "traktor", max: 3, rv: 2, W: 24, L: 50 },
  Lastwagen: { key: "lastwagen", max: 6, rv: 2 },
  Kleinbus: { key: "kleinbus", max: 7, rv: 2 },
  Auto: { key: "auto", max: 8, rv: 3 }
};
/* fahrzeuge: [Art, Person, von, nach, Frist] · hindernisse: [x, y, von, bis, was]
   beste = verlorene Minuten der besten gefundenen Lösung (test/engstellen-loesung.json), Frist = deren Ankunft + 3 Minuten */
export const ENGSTELLEN = [
  {
    name: "Zwei in der Gasse",
    beste: 1,
    story:
      "Mia und Bruno wollen durch dieselbe Gasse, von zwei Seiten. Ein Auto und ein Lastwagen kommen dort nur in der Ausweichstelle aneinander vorbei.",
    tipp: "Wählt für jede Minute das Tempo. Links geht es in die Ausweichstelle.",
    fahrzeuge: [
      ["Auto", "Mia", "Mühle", "Werft", "7:48"],
      ["Lastwagen", "Bruno", "Werft", "Spital", "7:49"]
    ]
  },
  {
    name: "Das Velo fährt vorne",
    beste: 3,
    story: "Lea fährt gemütlich mit dem Velo, Emil kommt mit dem Auto von hinten. Und Bruno kommt ihnen mit dem Lastwagen entgegen.",
    tipp: "Überholen: links wählen, mindestens 2 Felder fahren und danach wieder rechts.",
    fahrzeuge: [
      ["Velo", "Lea", "Schulhaus", "Bahnhof", "7:56"],
      ["Lastwagen", "Bruno", "Post", "Schulhaus", "7:39"],
      ["Auto", "Emil", "Mühle", "Werft", "7:50"]
    ]
  },
  {
    name: "Ein Lastwagen kommt entgegen",
    beste: 3,
    story: "Zwei wollen ins Schwimmbad, der Lastwagen kommt gerade von dort. Dazwischen liegen die Kirchgasse und eine schmale Brücke.",
    tipp: "Manchmal hilft ein kleines Stück rückwärts.",
    fahrzeuge: [
      ["Velo", "Lea", "Spital", "Schwimmbad", "7:52"],
      ["Lastwagen", "Bruno", "Schwimmbad", "Mühle", "7:50"],
      ["Auto", "Emil", "Schulhaus", "Schwimmbad", "7:52"]
    ]
  },
  {
    name: "Kühe in der Kirchgasse",
    beste: 6,
    story: "Von 7:33 bis 7:46 stehen Kühe in der Kirchgasse. Wer fährt aussen herum, wer wartet?",
    tipp: "Vor jeder Kreuzung könnt ihr neu abbiegen.",
    hindernisse: [[5, 6, "7:33", "7:46", "Kühe"]],
    fahrzeuge: [
      ["Traktor", "Hans", "Hof", "Kirche", "7:53"],
      ["Lastwagen", "Bruno", "Gärtnerei", "Mühle", "7:49"],
      ["Auto", "Mia", "Schulhaus", "Schwimmbad", "7:52"],
      ["Velo", "Lea", "Werft", "Spital", "8:01"],
      ["Kleinbus", "Nora", "Säge", "Gärtnerei", "7:50"]
    ]
  },
  {
    name: "Alle auf einmal",
    beste: 7,
    story: "Sechs Fahrzeuge, und die Kühe stehen wieder in der Kirchgasse, von 7:33 bis 7:46.",
    tipp: "Schaut zuerst, wer sich wo begegnet.",
    hindernisse: [[5, 6, "7:33", "7:46", "Kühe"]],
    fahrzeuge: [
      ["Traktor", "Hans", "Hof", "Schwimmbad", "7:57"],
      ["Lastwagen", "Bruno", "Werft", "Säge", "7:51"],
      ["Auto", "Mia", "Schulhaus", "Kirche", "7:53"],
      ["Velo", "Lea", "Gärtnerei", "Mühle", "7:56"],
      ["Kleinbus", "Nora", "Säge", "Post", "7:44"],
      ["Auto", "Emil", "Bäckerei", "Schulhaus", "7:48"]
    ]
  },
  {
    name: "Markttag",
    beste: 5,
    story:
      "Acht Fahrzeuge sind unterwegs. Von 7:32 bis 7:44 stehen Kühe in der Feldgasse, und die mittlere Brücke ist von 7:36 bis 7:48 eine Baustelle.",
    tipp: "Teilt die Fahrzeuge unter euch auf.",
    hindernisse: [
      [1, 4, "7:32", "7:44", "Kühe"],
      [8, 4, "7:36", "7:48", "Baustelle"]
    ],
    fahrzeuge: [
      ["Lastwagen", "Bruno", "Schulhaus", "Kirche", "7:51"],
      ["Traktor", "Hans", "Bahnhof", "Spital", "7:53"],
      ["Auto", "Mia", "Hof", "Kirche", "7:50"],
      ["Lastwagen", "Rosa", "Post", "Schulhaus", "7:39"],
      ["Velo", "Lea", "Säge", "Schwimmbad", "7:56"],
      ["Auto", "Emil", "Kirche", "Schulhaus", "7:48"],
      ["Kleinbus", "Nora", "Spital", "Schwimmbad", "7:45"],
      ["Velo", "Jan", "Schwimmbad", "Säge", "7:56"]
    ]
  }
];
export const level = (fahrzeuge, name, hindernisse) => ({
  karte: name ? KARTE.replace("name: Engstellen", "name: " + name) : KARTE,
  tempo: TEMPO,
  namen: NAMEN,
  arten: ARTEN,
  fahrzeuge,
  hindernisse
});
export const aufgabe = k => level(ENGSTELLEN[k].fahrzeuge, ENGSTELLEN[k].name, ENGSTELLEN[k].hindernisse);
