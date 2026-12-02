/* Gesamtmodus: Bahnwelt + Wabenwelt in einem Spiel (digital).
   Oben das Bahnnetz mit Stellwerk, unten die Stadt aus Waben. Das Gleis «STADT» führt durch die Stadt:
   1 Bahnfeld = 1 Wabe. In der Stadt fahren Züge höchstens 50 km/h (Tempo 1).
   In der Wabenwelt steht für jeden Zug eine Hin- und eine Rückfahrt («zug:»), die das Spiel selbst steuert. */

const STADTZUG = (id, a, b) => `zug: ${id} | 7:30 | ${a} → ${b}\nzug: ${id} zurück | 7:30 | ${b} → ${a}`;

const NETZ1 = {
  id: "gesamt1",
  name: "Talbahn mit Stadt",
  size: [440, 150],
  signalSide: 1,
  tracks: {
    S1: {
      pts: [
        [86, 100],
        [26, 100]
      ],
      n: 3,
      a: "S",
      b: null,
      bahnhof: true,
      station: "Seedorf",
      perron: true,
      gleis: "1"
    },
    S2: {
      pts: [
        [86, 74],
        [26, 74]
      ],
      n: 3,
      a: "S",
      b: null,
      bahnhof: true,
      station: "Seedorf",
      perron: true,
      gleis: "2"
    },
    SB: {
      pts: [
        [110, 100],
        [190, 100]
      ],
      n: 4,
      a: "S",
      b: "Bw"
    },
    B1: {
      pts: [
        [214, 100],
        [274, 100]
      ],
      n: 3,
      a: "Bw",
      b: "Bo",
      bahnhof: true,
      station: "Bergli",
      perron: true,
      gleis: "1"
    },
    B2: {
      pts: [
        [220, 74],
        [268, 74]
      ],
      n: 2,
      a: "Bw",
      b: "Bo",
      bahnhof: true,
      station: "Bergli",
      perron: true,
      gleis: "2"
    },
    STADT: {
      pts: [
        [298, 100],
        [358, 100]
      ],
      n: 3,
      a: "Bo",
      b: "T",
      zones: [[0, 2, "stadt"]]
    },
    T1: {
      pts: [
        [382, 100],
        [430, 100]
      ],
      n: 2,
      a: "T",
      b: null,
      bahnhof: true,
      station: "Talstadt",
      perron: true,
      gleis: "1"
    },
    T2: {
      pts: [
        [388, 74],
        [430, 74]
      ],
      n: 2,
      a: "T",
      b: null,
      bahnhof: true,
      station: "Talstadt",
      perron: true,
      gleis: "2"
    }
  },
  knoten: {
    S: { pos: [98, 100], stem: "SB", branches: ["S1", "S2"] },
    Bw: { pos: [202, 100], stem: "SB", branches: ["B1", "B2"] },
    Bo: { pos: [286, 100], stem: "STADT", branches: ["B1", "B2"] },
    T: { pos: [370, 100], stem: "STADT", branches: ["T1", "T2"] }
  },
  deco: {
    namen: [
      ["Seedorf", 56, 60, 8],
      ["Bergli", 244, 60, 8],
      ["Talstadt", 409, 60, 8],
      ["Stadt", 328, 128, 7]
    ],
    perrons: [
      [26, 86, 87],
      [220, 268, 87],
      [388, 430, 87]
    ],
    stadt: [292, 84, 72, 32]
  }
};

export const GESAMT = [
  {
    name: "Gesamt 1: Der Zug kommt durch die Stadt",
    netz: NETZ1,
    gleis: "STADT",
    story:
      "Zwei Regios kreuzen sich in Bergli und fahren durch die Stadt. Dort schliesst der Bahnübergang, sobald ein Zug kommt. Das Stellwerk stellt die Signale – und die Autos warten, bis der Zug vorbei ist. In der Stadt fahren Züge höchstens 50 km/h.",
    trains: [
      { id: "R 2", typ: "Regio", len: 1, at: "S1", front: "a", ab: 0, halte: ["Bergli"], ziel: "Talstadt", wunsch: 18 },
      { id: "R 3", typ: "Regio", len: 1, at: "T1", front: "a", ab: 0, halte: [], ziel: "Seedorf", wunsch: 18 }
    ],
    waben: `name: Gesamt 1: Der Zug kommt durch die Stadt
stufe: mittel
start: 8:00
geschichte: Die Stadt hat einen Bahnübergang. Kommt ein Zug (oben im Bahnplan), geht die Schranke zu. Fahrt nur über die Gleise, wenn dahinter Platz ist.
ende: Alle Züge und alle Autos sind angekommen.
${STADTZUG("R 2", "1 0", "1 2")}
${STADTZUG("R 3", "1 0", "1 2")}
kachel: 1 0 Gleis SO,NW
kachel: 1 1 Dorfstrasse W,O bahn=NW,SO
kachel: 1 2 Gleis NW,SO
kachel: 0 1 Dorfstrasse O
kachel: 2 1 Dorfstrasse W,O
kachel: 3 1 Dorfstrasse W,O,SW
kachel: 2 2 Quartierstrasse NO
kachel: 4 1 Dorfstrasse W
kachel: 0 0 Wiese
kachel: 2 0 Wald
kachel: 3 0 Wiese
kachel: 4 0 Wiese
kachel: 0 2 Park
kachel: 3 2 Wiese
ort: Westen 0 1 NW
ort: Laden 4 1 NO
ort: Schule 2 2 W
fahrzeug: Auto | Ina | Westen → Laden | 8:12 | Holt Brot im Laden.
fahrzeug: Lastwagen | Ben | Laden → Westen | 8:14 | Bringt leere Harasse zurück.
fahrzeug: Velo | Mira | Schule → Westen | 8:14 | Fährt nach der Schule heim.
`
  }
];
