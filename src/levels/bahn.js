/* Bahnwelt · Netze und Levels. Gleiche Pläne wie die Druckvorlagen «Bahnwelt – Talbahn» und «Talbahn 2» (Masse in mm, A3 quer).
   Gleise: pts von a nach b, n Felder; a/b = Nachbar (Knoten, "Gleis.a|b" oder null = Prellbock).
   Signale: [Gleis, Ende, Seite] – gilt für die Fahrt über dieses Ende hinaus. */

const TALBAHN = {
  id: "talbahn",
  name: "Talbahn",
  size: [420, 297],
  signalSide: 1,
  tracks: {
    S2: { pts: [[72, 224], [24, 224]], n: 3, a: "S", b: null, bahnhof: true, station: "Seedorf", perron: true, gleis: "2" },
    S1: { pts: [[72, 250], [24, 250]], n: 3, a: "S", b: null, bahnhof: true, station: "Seedorf", perron: true, gleis: "1" },
    S3: { pts: [[72, 276], [40, 276]], n: 2, a: "S", b: null, bahnhof: true, station: "Seedorf", perron: true, gleis: "3" },
    SM: { pts: [[94, 250], [206, 250]], n: 7, a: "S", b: "MB.a", station: "Mühle", perron: [5, 6], zones: [[1, 4, "tunnel"]] },
    MB: { pts: [[206, 250], [218, 250], [256.5, 195.5]], n: 4, a: "SM.b", b: "Bw", zones: [[0, 1, "kurve"]] },
    B1: { pts: [[279, 190], [327, 190]], n: 3, a: "Bw", b: "Bo", bahnhof: true, station: "Bergli", perron: true, gleis: "1" },
    B2: { pts: [[287, 164], [319, 164]], n: 2, a: "Bw", b: "Bo", bahnhof: true, station: "Bergli", perron: true, gleis: "2" },
    BA: { pts: [[352, 190], [368, 190], [372, 186], [372, 139]], n: 4, a: "Bo", b: "A", zones: [[0, 1, "kurve"]] },
    AT: { pts: [[372, 123], [372, 75]], n: 3, a: "A", b: "T" },
    K: { pts: [[377.7, 125.3], [392, 111], [400, 103], [400, 80]], n: 3, a: "A", b: null, bahnhof: true, station: "Kieswerk", perron: true, gleis: "K" },
    T2: { pts: [[352, 41], [304, 41]], n: 3, a: "T", b: null, bahnhof: true, station: "Talstadt", perron: true, gleis: "2" },
    T1: { pts: [[352, 67], [304, 67]], n: 3, a: "T", b: null, bahnhof: true, station: "Talstadt", perron: true, gleis: "1" },
    T3: { pts: [[352, 93], [320, 93]], n: 2, a: "T", b: null, bahnhof: true, station: "Talstadt", perron: true, gleis: "3" }
  },
  knoten: {
    S: { pos: [86, 250], stem: "SM", branches: ["S1", "S2", "S3"] },
    Bw: { pos: [262, 190], stem: "MB", branches: ["B1", "B2"] },
    Bo: { pos: [344, 190], stem: "BA", branches: ["B1", "B2"] },
    A: { pos: [372, 131], stem: "BA", branches: ["AT", "K"], labels: ["T", "K"] },
    T: { pos: [372, 67], stem: "AT", branches: ["T1", "T2", "T3"] }
  },
  signals: [
    ["S2", "a"], ["S1", "a"], ["S3", "a"], ["SM", "a"], ["SM", "b"], ["MB", "a"], ["MB", "b"],
    ["B1", "a"], ["B2", "a"], ["B1", "b"], ["B2", "b"], ["BA", "a"], ["BA", "b"], ["AT", "a"], ["AT", "b"],
    ["K", "a", -1], ["T2", "a"], ["T1", "a"], ["T3", "a"]
  ],
  deco: {
    fluss: "M205,18 C250,60 180,110 205,160 S262,215 236,236 S220,268 246,297",
    huegel: [[142, 250, 44, 19, 0]],
    bruecken: [[222, 244, 240, 217]],
    wald: [[140, 185, 1.2], [300, 255, 1.1], [290, 115, 1], [406, 175, 0.9], [160, 282, 0.9], [395, 255, 1]],
    haeuser: [[88, 276, 10, 7], [102, 279, 8, 6], [116, 275, 11, 8], [300, 12, 10, 8], [314, 14, 9, 7], [328, 11, 12, 9], [346, 15, 8, 7], [178, 266, 10, 8]],
    gebaeude: [[398, 46, 18, 26, "Kieswerk"]],
    perrons: [[24, 72, 215], [24, 56, 241], [40, 56, 267], [174, 200, 241], [303, 319, 154.5], [279, 311, 199.5], [304, 336, 32], [304, 336, 58], [320, 336, 84]],
    namen: [["Seedorf", 48, 209, 8], ["Mühle", 187, 235, 7], ["Bergli", 300, 138, 8], ["Talstadt", 326, 25, 8], ["Abzweig", 398, 141, 5.5], ["Tunnel", 142, 236, 4.5]]
  }
};

const TALBAHN2 = {
  id: "talbahn2",
  name: "Talbahn 2",
  size: [420, 297],
  signalSide: -1,
  tracks: {
    S2: { pts: [[76, 224], [28, 224]], n: 3, a: "S", b: null, bahnhof: true, station: "Seedorf", perron: true, gleis: "2" },
    S1: { pts: [[76, 250], [28, 250]], n: 3, a: "S", b: null, bahnhof: true, station: "Seedorf", perron: true, gleis: "1" },
    S3: { pts: [[76, 276], [44, 276]], n: 2, a: "S", b: null, bahnhof: true, station: "Seedorf", perron: true, gleis: "3" },
    DN1: { pts: [[119, 250], [183, 250]], n: 4, a: "W1", b: "W2" },
    DN2: { pts: [[201, 250], [241, 250]], n: 2, a: "W2", b: "M1.a" },
    M1: { pts: [[241, 250], [273, 250]], n: 2, a: "DN2.b", b: "W4", bahnhof: true, station: "Mühle", perron: true, gleis: "1" },
    DS1: { pts: [[126, 276], [158, 276]], n: 2, a: "W1", b: "DS2.a" },
    DS2: { pts: [[158, 276], [204, 276]], n: 3, a: "DS1.b", b: "W3" },
    DS3: { pts: [[221, 276], [241, 276]], n: 1, a: "W3", b: "M2.a" },
    M2: { pts: [[241, 276], [273, 276]], n: 2, a: "DS3.b", b: "W4", bahnhof: true, station: "Mühle", perron: true, gleis: "2" },
    MB1: { pts: [[299, 263], [312, 263], [312, 241]], n: 2, a: "W4", b: "X", zones: [[0, 1, "kurve"]] },
    MB2: { pts: [[312, 223], [312, 199]], n: 2, a: "X", b: "Bw" },
    B1: { pts: [[321, 190], [369, 190]], n: 3, a: "Bw", b: "Bo", bahnhof: true, station: "Bergli", perron: true, gleis: "1" },
    B2: { pts: [[329, 164], [361, 164]], n: 2, a: "Bw", b: "Bo", bahnhof: true, station: "Bergli", perron: true, gleis: "2" },
    BA: { pts: [[396, 181], [396, 166]], n: 1, a: "Y", b: "W5" },
    WA1: { pts: [[396, 148], [396, 100]], n: 3, a: "W5", b: "W6", zones: [[0, 2, "tunnel"]] },
    WA2: { pts: [[378, 140], [378, 108]], n: 2, a: "W5", b: "W6" },
    AT: { pts: [[396, 82], [396, 58]], n: 2, a: "W6", b: "T" },
    T2: { pts: [[382, 23], [334, 23]], n: 3, a: "T", b: null, bahnhof: true, station: "Talstadt", perron: true, gleis: "2" },
    T1: { pts: [[382, 49], [334, 49]], n: 3, a: "T", b: null, bahnhof: true, station: "Talstadt", perron: true, gleis: "1" },
    T3: { pts: [[382, 75], [350, 75]], n: 2, a: "T", b: null, bahnhof: true, station: "Talstadt", perron: true, gleis: "3" },
    YH1: { pts: [[396, 199], [396, 224], [388, 232], [360, 232]], n: 4, a: "Y", b: "YH2.a", zones: [[1, 2, "kurve"]] },
    YH2: { pts: [[360, 232], [321, 232]], n: 2, a: "YH1.b", b: "X" },
    HX: { pts: [[303, 232], [284, 232], [269, 217]], n: 2, a: "X", b: "Hk", zones: [[0, 1, "kurve"]] },
    H1: { pts: [[253, 210], [205, 210]], n: 3, a: "Hk", b: null, bahnhof: true, station: "Hof", perron: true, gleis: "1" },
    K: { pts: [[253, 184], [205, 184]], n: 3, a: "Hk", b: null, bahnhof: true, station: "Kieswerk", perron: true, gleis: "K" }
  },
  knoten: {
    S: { pos: [90, 250], stem: "W1", branches: ["S1", "S2", "S3"] },
    W1: { pos: [110, 250], stem: "S", branches: ["DN1", "DS1"], labels: ["N", "S"] },
    W2: { pos: [192, 250], stem: "DN1", branches: ["DN2", "W3"], labels: ["G", "W"] },
    W3: { pos: [212, 276], stem: "DS3", branches: ["DS2", "W2"], labels: ["G", "W"] },
    W4: { pos: [290, 263], stem: "MB1", branches: ["M1", "M2"] },
    X: { pos: [312, 232], pairs: [["MB1", "MB2"], ["HX", "YH2"]] },
    Bw: { pos: [312, 190], stem: "MB2", branches: ["B1", "B2"] },
    Bo: { pos: [378, 190], stem: "Y", branches: ["B1", "B2"] },
    Y: { pos: [396, 190], stem: "Bo", branches: ["BA", "YH1"], labels: ["T", "H"] },
    W5: { pos: [396, 157], stem: "BA", branches: ["WA1", "WA2"] },
    W6: { pos: [396, 91], stem: "AT", branches: ["WA1", "WA2"] },
    T: { pos: [396, 49], stem: "AT", branches: ["T1", "T2", "T3"] },
    Hk: { pos: [262, 210], stem: "HX", branches: ["H1", "K"], labels: ["H", "K"] }
  },
  signals: [
    ["S2", "a"], ["S1", "a"], ["S3", "a"], ["DN1", "b"], ["DN2", "b"], ["M1", "b"],
    ["DS1", "a"], ["DS2", "a"], ["DS3", "a"], ["M2", "a"], ["DS3", "b"], ["M2", "b"], ["MB1", "a"], ["MB1", "b"],
    ["MB2", "a"], ["MB2", "b"], ["B1", "a"], ["B2", "a"], ["B1", "b"], ["B2", "b"],
    ["BA", "a"], ["BA", "b"], ["WA1", "a"], ["WA1", "b", 1], ["WA2", "a", 1], ["WA2", "b"],
    ["AT", "a"], ["AT", "b", 1], ["T2", "a"], ["T1", "a"], ["T3", "a"],
    ["YH1", "a"], ["YH1", "b"], ["YH2", "a"], ["YH2", "b"], ["HX", "a"], ["HX", "b"], ["H1", "a"], ["K", "a"]
  ],
  bereiche: [
    ["West", "#4f7fd0", ["S", "W1", "W2", "W3", "W4"]],
    ["Mitte", "#3fa36a", ["X", "Bw", "Bo", "Hk"]],
    ["Ost", "#7b62c9", ["Y", "W5", "W6", "T"]]
  ],
  deco: {
    fluss: "M178,22 C204,80 140,140 165,200 S138,262 150,297",
    huegel: [[400, 124, 15, 36, 0]],
    bruecken: [[150, 240, 150, 286]],
    wald: [[230, 120, 1.2], [300, 120, 1], [352, 125, 0.7], [110, 200, 0.9], [340, 285, 1], [408, 255, 0.7]],
    haeuser: [[96, 272, 10, 7], [110, 280, 8, 6], [262, 30, 10, 8], [276, 33, 8, 6], [176, 232, 9, 7]],
    gebaeude: [[207, 158, 44, 14, "Kieswerk"]],
    perrons: [[28, 60, 233.5], [28, 60, 259.5], [44, 76, 285.5], [245, 258, 263], [337, 361, 199.5], [329, 345, 154.5], [334, 366, 32.5], [334, 366, 58.5], [350, 366, 84.5], [205, 237, 219.5]],
    bloecke: [[158, 276], [360, 232]],
    namen: [["Seedorf", 30, 207, 8, "start"], ["Mühle", 286, 293, 7], ["Bergli", 345, 146, 8], ["Talstadt", 300, 13, 8, "end"], ["Wald", 416, 125, 6.5, "end"], ["Hof", 188, 200, 7], ["Tunnel", 416, 132, 4.2, "end"]]
  }
};

export const NETZE = { talbahn: TALBAHN, talbahn2: TALBAHN2 };

/* Züge: typ IC | Regio | Güterzug; at = Startgleis, front = Ende, zu dem die Spitze zeigt;
   ab = Minuten nach Start; halte = Bahnhöfe (2 Minuten) oder {at, min}; wunsch = Minuten nach Start */
const IC1 = { id: "IC 1", typ: "IC", len: 2, at: "S1", front: "a", ab: 0, halte: [], ziel: "Talstadt" };
const R2 = { id: "R 2", typ: "Regio", len: 1, at: "T3", front: "a", ab: 0, halte: ["Bergli", "Mühle"], ziel: "Seedorf" };
const G3 = { id: "G 3", typ: "Güterzug", len: 3, at: "S2", front: "a", ab: 1, halte: [{ at: "Kieswerk", min: 3 }], ziel: "Seedorf" };
const R4 = { id: "R 4", typ: "Regio", len: 1, at: "S3", front: "a", ab: 12, halte: ["Mühle", "Bergli"], ziel: "Talstadt" };

export const LEVELS = [
  {
    name: "Erste Fahrt",
    stufe: "leicht",
    netz: "talbahn",
    start: 480,
    story:
      "Der Intercity steht in Seedorf und will nach Talstadt. Du bist Stellwerk und Lokführerin zugleich: Tippe auf ein Signal, damit es grün wird, und auf eine Weiche, um sie umzustellen. Dann Tempo wählen und «Los!». Achtung: In Kurven und vor Weichen langsamer, im Tunnel darf der IC voll fahren.",
    trains: [{ ...IC1, wunsch: 18 }]
  },
  {
    name: "Kreuzen in Bergli",
    stufe: "mittel",
    netz: "talbahn",
    start: 480,
    story:
      "Auf der Talbahn gibt es nur ein Gleis. Der IC fährt nach Talstadt, der Regio kommt ihm entgegen. In Bergli können sie aneinander vorbei. Der Regio hält in Bergli und Mühle je 2 Minuten.",
    trains: [{ ...IC1, wunsch: 18 }, { ...R2, wunsch: 28 }]
  },
  {
    name: "Der Kieszug",
    stufe: "schwer",
    netz: "talbahn",
    start: 480,
    story:
      "Der Güterzug ist 3 Felder lang und passt in Bergli nur auf Gleis 1. Er holt im Kieswerk Kies (3 Minuten laden) und fährt zurück nach Seedorf. Ins Kieswerk kommt er nur von Bergli her – danach umkehren.",
    trains: [{ ...IC1, wunsch: 18 }, { ...R2, wunsch: 28 }, { ...G3, wunsch: 40 }]
  },
  {
    name: "Vier Züge",
    stufe: "sehr schwer",
    netz: "talbahn",
    start: 480,
    story: "Um 8:12 fährt noch ein Regio von Seedorf nach Talstadt. Vier Züge, ein Gleis. Plant zuerst, wo welcher Zug wartet.",
    trains: [{ ...IC1, wunsch: 18 }, { ...R2, wunsch: 28 }, { ...G3, wunsch: 40 }, { ...R4, wunsch: 40 }]
  },
  {
    name: "Links fahren",
    stufe: "mittel",
    netz: "talbahn2",
    start: 480,
    story:
      "Talbahn 2: Zwischen Seedorf und Mühle gibt es zwei Gleise. Man fährt links, wie in der Schweiz: oben nach Osten, unten nach Westen. In Wald können Züge kreuzen. Die Hofbahn führt über Bergli und kreuzt bei X die Hauptlinie ohne Weiche.",
    trains: [
      { ...IC1, wunsch: 23 },
      { ...R2, halte: ["Bergli", "Mühle"], wunsch: 31 },
      { id: "R 4", typ: "Regio", len: 1, at: "H1", front: "a", ab: 2, halte: ["Mühle"], ziel: "Seedorf", wunsch: 30 }
    ]
  },
  {
    name: "Überholen in Mühle",
    stufe: "schwer",
    netz: "talbahn2",
    start: 480,
    story:
      "Der Regio fährt zuerst und hält in Mühle auf Gleis 1. Der IC soll ihn überholen: Über den Gleiswechsel (Weichen G/W) kommt er auf Gleis 2.",
    trains: [
      { id: "R 4", typ: "Regio", len: 1, at: "S3", front: "a", ab: 0, halte: ["Mühle"], ziel: "Hof", wunsch: 27 },
      { ...IC1, ab: 2, wunsch: 25 },
      { ...R2, wunsch: 31 }
    ]
  },
  {
    name: "Drei Stellwerke",
    stufe: "sehr schwer",
    netz: "talbahn2",
    start: 480,
    story:
      "Vier Züge auf Talbahn 2. Der Kieszug fährt nach Hof ins Kieswerk und lädt dort 3 Minuten. Die Hofbahn führt über Bergli und kreuzt bei X zweimal. Wer stellt welche Signale? Nur per Funk!",
    trains: [
      { ...IC1, wunsch: 23 },
      { ...R2, wunsch: 31 },
      { ...G3, ab: 2, ziel: "Kieswerk", wunsch: 34 },
      { id: "R 4", typ: "Regio", len: 1, at: "H1", front: "a", ab: 6, halte: ["Mühle"], ziel: "Seedorf", wunsch: 34 }
    ]
  }
];
export function levelOf(i) {
  const lv = LEVELS[i];
  const net = NETZE[lv.netz];
  return { ...net, ...lv, netzName: net.name, trains: lv.trains.map(t => ({ ...t })) };
}
