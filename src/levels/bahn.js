import LOESUNGEN from "./bahn-loesungen.js";
import { FORM_LEVELS } from "./bahn-formen.js";
import { formLevel } from "../engine/bahnform.js";

/* Bahnwelt · Netze und Levels. Gleiche Pläne wie die Druckvorlagen «Bahnwelt – Talbahn» und «Talbahn 2» (Masse in mm, A3 quer).
   Gleise: pts von a nach b, n Felder; a/b = Nachbar (Knoten, "Gleis.a|b" oder null = Prellbock).
   Signale: [Gleis, Ende, Seite] – gilt für die Fahrt über dieses Ende hinaus. */

const TALBAHN = {
  id: "talbahn",
  name: "Talbahn",
  size: [420, 297],
  signalSide: 1,
  tracks: {
    S2: {
      pts: [
        [72, 224],
        [24, 224]
      ],
      n: 3,
      a: "S",
      b: null,
      bahnhof: true,
      station: "Seedorf",
      perron: true,
      gleis: "2"
    },
    S1: {
      pts: [
        [72, 250],
        [24, 250]
      ],
      n: 3,
      a: "S",
      b: null,
      bahnhof: true,
      station: "Seedorf",
      perron: true,
      gleis: "1"
    },
    S3: {
      pts: [
        [72, 276],
        [40, 276]
      ],
      n: 2,
      a: "S",
      b: null,
      bahnhof: true,
      station: "Seedorf",
      perron: true,
      gleis: "3"
    },
    SM: {
      pts: [
        [94, 250],
        [206, 250]
      ],
      n: 7,
      a: "S",
      b: "MB.a",
      station: "Mühle",
      perron: [5, 6],
      zones: [[1, 4, "tunnel"]]
    },
    MB: {
      pts: [
        [206, 250],
        [218, 250],
        [256.5, 195.5]
      ],
      n: 4,
      a: "SM.b",
      b: "Bw",
      zones: [[0, 1, "kurve"]]
    },
    B1: {
      pts: [
        [279, 190],
        [327, 190]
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
        [287, 164],
        [319, 164]
      ],
      n: 2,
      a: "Bw",
      b: "Bo",
      bahnhof: true,
      station: "Bergli",
      perron: true,
      gleis: "2"
    },
    BA: {
      pts: [
        [352, 190],
        [368, 190],
        [372, 186],
        [372, 139]
      ],
      n: 4,
      a: "Bo",
      b: "A",
      zones: [[0, 1, "kurve"]]
    },
    AT: {
      pts: [
        [372, 123],
        [372, 75]
      ],
      n: 3,
      a: "A",
      b: "T"
    },
    K: {
      pts: [
        [377.7, 125.3],
        [392, 111],
        [400, 103],
        [400, 80]
      ],
      n: 3,
      a: "A",
      b: null,
      bahnhof: true,
      station: "Kieswerk",
      perron: true,
      gleis: "K"
    },
    T2: {
      pts: [
        [352, 41],
        [304, 41]
      ],
      n: 3,
      a: "T",
      b: null,
      bahnhof: true,
      station: "Talstadt",
      perron: true,
      gleis: "2"
    },
    T1: {
      pts: [
        [352, 67],
        [304, 67]
      ],
      n: 3,
      a: "T",
      b: null,
      bahnhof: true,
      station: "Talstadt",
      perron: true,
      gleis: "1"
    },
    T3: {
      pts: [
        [352, 93],
        [320, 93]
      ],
      n: 2,
      a: "T",
      b: null,
      bahnhof: true,
      station: "Talstadt",
      perron: true,
      gleis: "3"
    }
  },
  knoten: {
    S: { pos: [86, 250], stem: "SM", branches: ["S1", "S2", "S3"] },
    Bw: { pos: [262, 190], stem: "MB", branches: ["B1", "B2"] },
    Bo: { pos: [344, 190], stem: "BA", branches: ["B1", "B2"] },
    A: { pos: [372, 131], stem: "BA", branches: ["AT", "K"], labels: ["T", "K"] },
    T: { pos: [372, 67], stem: "AT", branches: ["T1", "T2", "T3"] }
  },
  signals: [
    ["S2", "a"],
    ["S1", "a"],
    ["S3", "a"],
    ["SM", "a"],
    ["SM", "b"],
    ["MB", "a"],
    ["MB", "b"],
    ["B1", "a"],
    ["B2", "a"],
    ["B1", "b"],
    ["B2", "b"],
    ["BA", "a"],
    ["BA", "b"],
    ["AT", "a"],
    ["AT", "b"],
    ["K", "a", -1],
    ["T2", "a"],
    ["T1", "a"],
    ["T3", "a"]
  ],
  deco: {
    fluss: "M205,18 C250,60 180,110 205,160 S262,215 236,236 S220,268 246,297",
    huegel: [[142, 250, 44, 19, 0]],
    bruecken: [[222, 244, 240, 217]],
    wald: [
      [140, 185, 1.2],
      [300, 255, 1.1],
      [290, 115, 1],
      [406, 175, 0.9],
      [160, 282, 0.9],
      [395, 255, 1]
    ],
    haeuser: [
      [88, 276, 10, 7],
      [102, 279, 8, 6],
      [116, 275, 11, 8],
      [300, 12, 10, 8],
      [314, 14, 9, 7],
      [328, 11, 12, 9],
      [346, 15, 8, 7],
      [178, 266, 10, 8]
    ],
    gebaeude: [[398, 46, 18, 26, "Kieswerk"]],
    perrons: [
      [24, 72, 215],
      [24, 56, 241],
      [40, 56, 267],
      [174, 200, 241],
      [303, 319, 154.5],
      [279, 311, 199.5],
      [304, 336, 32],
      [304, 336, 58],
      [320, 336, 84]
    ],
    namen: [
      ["Seedorf", 48, 209, 8],
      ["Mühle", 187, 235, 7],
      ["Bergli", 300, 138, 8],
      ["Talstadt", 326, 25, 8],
      ["Abzweig", 398, 141, 5.5],
      ["Tunnel", 142, 236, 4.5]
    ]
  }
};

const TALBAHN2 = {
  id: "talbahn2",
  name: "Talbahn 2",
  size: [420, 297],
  signalSide: -1,
  tracks: {
    S2: {
      pts: [
        [76, 224],
        [28, 224]
      ],
      n: 3,
      a: "S",
      b: null,
      bahnhof: true,
      station: "Seedorf",
      perron: true,
      gleis: "2"
    },
    S1: {
      pts: [
        [76, 250],
        [28, 250]
      ],
      n: 3,
      a: "S",
      b: null,
      bahnhof: true,
      station: "Seedorf",
      perron: true,
      gleis: "1"
    },
    S3: {
      pts: [
        [76, 276],
        [44, 276]
      ],
      n: 2,
      a: "S",
      b: null,
      bahnhof: true,
      station: "Seedorf",
      perron: true,
      gleis: "3"
    },
    DN1: {
      pts: [
        [119, 250],
        [183, 250]
      ],
      n: 4,
      a: "W1",
      b: "W2"
    },
    DN2: {
      pts: [
        [201, 250],
        [241, 250]
      ],
      n: 2,
      a: "W2",
      b: "M1.a"
    },
    M1: {
      pts: [
        [241, 250],
        [273, 250]
      ],
      n: 2,
      a: "DN2.b",
      b: "W4",
      bahnhof: true,
      station: "Mühle",
      perron: true,
      gleis: "1"
    },
    DS1: {
      pts: [
        [126, 276],
        [158, 276]
      ],
      n: 2,
      a: "W1",
      b: "DS2.a"
    },
    DS2: {
      pts: [
        [158, 276],
        [204, 276]
      ],
      n: 3,
      a: "DS1.b",
      b: "W3"
    },
    DS3: {
      pts: [
        [221, 276],
        [241, 276]
      ],
      n: 1,
      a: "W3",
      b: "M2.a"
    },
    M2: {
      pts: [
        [241, 276],
        [273, 276]
      ],
      n: 2,
      a: "DS3.b",
      b: "W4",
      bahnhof: true,
      station: "Mühle",
      perron: true,
      gleis: "2"
    },
    MB1: {
      pts: [
        [299, 263],
        [312, 263],
        [312, 241]
      ],
      n: 2,
      a: "W4",
      b: "X",
      zones: [[0, 1, "kurve"]]
    },
    MB2: {
      pts: [
        [312, 223],
        [312, 199]
      ],
      n: 2,
      a: "X",
      b: "Bw"
    },
    B1: {
      pts: [
        [321, 190],
        [369, 190]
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
        [329, 164],
        [361, 164]
      ],
      n: 2,
      a: "Bw",
      b: "Bo",
      bahnhof: true,
      station: "Bergli",
      perron: true,
      gleis: "2"
    },
    BA: {
      pts: [
        [396, 181],
        [396, 166]
      ],
      n: 1,
      a: "Y",
      b: "W5"
    },
    WA1: {
      pts: [
        [396, 148],
        [396, 100]
      ],
      n: 3,
      a: "W5",
      b: "W6",
      zones: [[0, 2, "tunnel"]]
    },
    WA2: {
      pts: [
        [378, 140],
        [378, 108]
      ],
      n: 2,
      a: "W5",
      b: "W6"
    },
    AT: {
      pts: [
        [396, 82],
        [396, 58]
      ],
      n: 2,
      a: "W6",
      b: "T"
    },
    T2: {
      pts: [
        [382, 23],
        [334, 23]
      ],
      n: 3,
      a: "T",
      b: null,
      bahnhof: true,
      station: "Talstadt",
      perron: true,
      gleis: "2"
    },
    T1: {
      pts: [
        [382, 49],
        [334, 49]
      ],
      n: 3,
      a: "T",
      b: null,
      bahnhof: true,
      station: "Talstadt",
      perron: true,
      gleis: "1"
    },
    T3: {
      pts: [
        [382, 75],
        [350, 75]
      ],
      n: 2,
      a: "T",
      b: null,
      bahnhof: true,
      station: "Talstadt",
      perron: true,
      gleis: "3"
    },
    YH1: {
      pts: [
        [396, 199],
        [396, 224],
        [388, 232],
        [360, 232]
      ],
      n: 4,
      a: "Y",
      b: "YH2.a",
      zones: [[1, 2, "kurve"]]
    },
    YH2: {
      pts: [
        [360, 232],
        [321, 232]
      ],
      n: 2,
      a: "YH1.b",
      b: "X"
    },
    HX: {
      pts: [
        [303, 232],
        [284, 232],
        [269, 217]
      ],
      n: 2,
      a: "X",
      b: "Hk",
      zones: [[0, 1, "kurve"]]
    },
    H1: {
      pts: [
        [253, 210],
        [205, 210]
      ],
      n: 3,
      a: "Hk",
      b: null,
      bahnhof: true,
      station: "Hof",
      perron: true,
      gleis: "1"
    },
    K: {
      pts: [
        [253, 184],
        [205, 184]
      ],
      n: 3,
      a: "Hk",
      b: null,
      bahnhof: true,
      station: "Kieswerk",
      perron: true,
      gleis: "K"
    }
  },
  knoten: {
    S: { pos: [90, 250], stem: "W1", branches: ["S1", "S2", "S3"] },
    W1: { pos: [110, 250], stem: "S", branches: ["DN1", "DS1"], labels: ["N", "S"] },
    W2: { pos: [192, 250], stem: "DN1", branches: ["DN2", "W3"], labels: ["G", "W"] },
    W3: { pos: [212, 276], stem: "DS3", branches: ["DS2", "W2"], labels: ["G", "W"] },
    W4: { pos: [290, 263], stem: "MB1", branches: ["M1", "M2"] },
    X: {
      pos: [312, 232],
      pairs: [
        ["MB1", "MB2"],
        ["HX", "YH2"]
      ]
    },
    Bw: { pos: [312, 190], stem: "MB2", branches: ["B1", "B2"] },
    Bo: { pos: [378, 190], stem: "Y", branches: ["B1", "B2"] },
    Y: { pos: [396, 190], stem: "Bo", branches: ["BA", "YH1"], labels: ["T", "H"] },
    W5: { pos: [396, 157], stem: "BA", branches: ["WA1", "WA2"] },
    W6: { pos: [396, 91], stem: "AT", branches: ["WA1", "WA2"] },
    T: { pos: [396, 49], stem: "AT", branches: ["T1", "T2", "T3"] },
    Hk: { pos: [262, 210], stem: "HX", branches: ["H1", "K"], labels: ["H", "K"] }
  },
  signals: [
    ["S2", "a"],
    ["S1", "a"],
    ["S3", "a"],
    ["DN1", "b"],
    ["DN2", "b"],
    ["M1", "b"],
    ["DS1", "a"],
    ["DS2", "a"],
    ["DS3", "a"],
    ["M2", "a"],
    ["DS3", "b"],
    ["M2", "b"],
    ["MB1", "a"],
    ["MB1", "b"],
    ["MB2", "a"],
    ["MB2", "b"],
    ["B1", "a"],
    ["B2", "a"],
    ["B1", "b"],
    ["B2", "b"],
    ["BA", "a"],
    ["BA", "b"],
    ["WA1", "a"],
    ["WA1", "b", 1],
    ["WA2", "a", 1],
    ["WA2", "b"],
    ["AT", "a"],
    ["AT", "b", 1],
    ["T2", "a"],
    ["T1", "a"],
    ["T3", "a"],
    ["YH1", "a"],
    ["YH1", "b"],
    ["YH2", "a"],
    ["YH2", "b"],
    ["HX", "a"],
    ["HX", "b"],
    ["H1", "a"],
    ["K", "a"]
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
    wald: [
      [230, 120, 1.2],
      [300, 120, 1],
      [352, 125, 0.7],
      [110, 200, 0.9],
      [340, 285, 1],
      [408, 255, 0.7]
    ],
    haeuser: [
      [96, 272, 10, 7],
      [110, 280, 8, 6],
      [262, 30, 10, 8],
      [276, 33, 8, 6],
      [176, 232, 9, 7]
    ],
    gebaeude: [[207, 158, 44, 14, "Kieswerk"]],
    perrons: [
      [28, 60, 233.5],
      [28, 60, 259.5],
      [44, 76, 285.5],
      [245, 258, 263],
      [337, 361, 199.5],
      [329, 345, 154.5],
      [334, 366, 32.5],
      [334, 366, 58.5],
      [350, 366, 84.5],
      [205, 237, 219.5]
    ],
    bloecke: [
      [158, 276],
      [360, 232]
    ],
    namen: [
      ["Seedorf", 30, 207, 8, "start"],
      ["Mühle", 286, 293, 7],
      ["Bergli", 345, 146, 8],
      ["Talstadt", 300, 13, 8, "end"],
      ["Wald", 416, 125, 6.5, "end"],
      ["Hof", 188, 200, 7],
      ["Tunnel", 416, 132, 4.2, "end"]
    ]
  }
};

/* ---------- Kleinere Netze für die ersten Kapitel ---------- */
const bhf = (pts, n, a, station, gleis, b = null) => ({ pts, n, a, b, bahnhof: true, station, perron: true, gleis });

/* Zwei Bahnhöfe, ein Gleis dazwischen */
const KURZ = {
  id: "kurz",
  name: "Seedorf–Mühle",
  size: [300, 112],
  signalSide: 1,
  tracks: {
    S1: bhf(
      [
        [56, 64],
        [8, 64]
      ],
      3,
      "S",
      "Seedorf",
      "1"
    ),
    S2: bhf(
      [
        [56, 38],
        [24, 38]
      ],
      2,
      "S",
      "Seedorf",
      "2"
    ),
    SM: {
      pts: [
        [78, 64],
        [222, 64]
      ],
      n: 9,
      a: "S",
      b: "M"
    },
    M1: bhf(
      [
        [244, 64],
        [292, 64]
      ],
      3,
      "M",
      "Mühle",
      "1"
    ),
    M2: bhf(
      [
        [244, 90],
        [276, 90]
      ],
      2,
      "M",
      "Mühle",
      "2"
    )
  },
  knoten: {
    S: { pos: [70, 64], stem: "SM", branches: ["S1", "S2"] },
    M: { pos: [230, 64], stem: "SM", branches: ["M1", "M2"] }
  },
  deco: {
    fluss: "M150,0 C160,30 136,60 150,90 S160,105 150,112",
    bruecken: [[150, 56, 150, 72]],
    wald: [
      [110, 96, 0.8],
      [196, 30, 0.9],
      [270, 30, 0.6]
    ],
    haeuser: [
      [12, 84, 9, 7],
      [26, 88, 8, 6],
      [250, 100, 9, 7],
      [262, 102, 8, 6]
    ],
    namen: [
      ["Seedorf", 36, 22, 8],
      ["Mühle", 266, 22, 8]
    ]
  }
};

/* Kurve, Tunnel und Halt auf der Strecke */
const BOGEN = {
  id: "bogen",
  name: "Seedorf–Wiesen–Talstadt",
  size: [360, 160],
  signalSide: 1,
  tracks: {
    S1: bhf(
      [
        [56, 130],
        [8, 130]
      ],
      3,
      "S",
      "Seedorf",
      "1"
    ),
    S2: bhf(
      [
        [56, 104],
        [24, 104]
      ],
      2,
      "S",
      "Seedorf",
      "2"
    ),
    SW: {
      pts: [
        [78, 130],
        [166, 130]
      ],
      n: 6,
      a: "S",
      b: "WI.a",
      zones: [[1, 4, "tunnel"]]
    },
    WI: {
      pts: [
        [166, 130],
        [198, 130]
      ],
      n: 2,
      a: "SW.b",
      b: "WT.a",
      station: "Wiesen",
      perron: true
    },
    WT: {
      pts: [
        [198, 130],
        [226, 130],
        [250, 106],
        [250, 52]
      ],
      n: 6,
      a: "WI.b",
      b: "T",
      zones: [[1, 3, "kurve"]]
    },
    T1: bhf(
      [
        [270, 40],
        [334, 40]
      ],
      4,
      "T",
      "Talstadt",
      "1"
    ),
    T2: bhf(
      [
        [270, 14],
        [318, 14]
      ],
      3,
      "T",
      "Talstadt",
      "2"
    )
  },
  knoten: {
    T: { pos: [256, 40], stem: "WT", branches: ["T1", "T2"] },
    S: { pos: [70, 130], stem: "SW", branches: ["S1", "S2"] }
  },
  deco: {
    huegel: [[122, 130, 40, 17, 0]],
    fluss: "M300,160 C290,130 320,110 310,80 S330,70 360,62",
    wald: [
      [200, 60, 1],
      [150, 70, 0.9],
      [320, 120, 0.8]
    ],
    haeuser: [
      [290, 60, 10, 8],
      [306, 62, 8, 6],
      [14, 146, 9, 6],
      [28, 148, 8, 6]
    ],
    namen: [
      ["Seedorf", 34, 90, 8],
      ["Wiesen", 182, 152, 7],
      ["Talstadt", 300, 66, 8],
      ["Tunnel", 122, 118, 4.5]
    ]
  }
};

/* Abzweig mit Kieswerk */
const ABZWEIG = {
  id: "abzweig",
  name: "Seedorf–Abzweig",
  size: [380, 196],
  signalSide: 1,
  tracks: {
    S1: bhf(
      [
        [56, 150],
        [8, 150]
      ],
      3,
      "S",
      "Seedorf",
      "1"
    ),
    S2: bhf(
      [
        [56, 124],
        [24, 124]
      ],
      2,
      "S",
      "Seedorf",
      "2"
    ),
    SA: {
      pts: [
        [78, 150],
        [222, 150]
      ],
      n: 9,
      a: "S",
      b: "A"
    },
    AT: {
      pts: [
        [238, 150],
        [302, 150]
      ],
      n: 4,
      a: "A",
      b: "T"
    },
    K: {
      pts: [
        [236, 144],
        [256, 124],
        [256, 60]
      ],
      n: 5,
      a: "A",
      b: null,
      bahnhof: true,
      station: "Kieswerk",
      perron: true,
      gleis: "K",
      zones: [[0, 1, "kurve"]]
    },
    T1: bhf(
      [
        [318, 150],
        [366, 150]
      ],
      3,
      "T",
      "Talstadt",
      "1"
    ),
    T2: bhf(
      [
        [318, 176],
        [350, 176]
      ],
      2,
      "T",
      "Talstadt",
      "2"
    )
  },
  knoten: {
    S: { pos: [70, 150], stem: "SA", branches: ["S1", "S2"] },
    A: { pos: [230, 150], stem: "SA", branches: ["AT", "K"], labels: ["T", "K"] },
    T: { pos: [310, 150], stem: "AT", branches: ["T1", "T2"] }
  },
  deco: {
    fluss: "M140,0 C150,50 120,100 140,150 S130,180 136,196",
    bruecken: [[136, 142, 136, 158]],
    wald: [
      [190, 80, 1.1],
      [320, 90, 0.9],
      [80, 60, 1]
    ],
    gebaeude: [[268, 52, 30, 24, "Kieswerk"]],
    haeuser: [
      [340, 120, 10, 8],
      [354, 124, 8, 6],
      [12, 170, 9, 6]
    ],
    namen: [
      ["Seedorf", 34, 110, 8],
      ["Talstadt", 342, 112, 8],
      ["Abzweig", 212, 172, 5.5]
    ]
  }
};

/* Einspur mit Kreuzungsbahnhof */
const KREUZ = {
  id: "kreuz",
  name: "Seedorf–Bergli–Talstadt",
  size: [430, 150],
  signalSide: 1,
  tracks: {
    S1: bhf(
      [
        [56, 110],
        [8, 110]
      ],
      3,
      "S",
      "Seedorf",
      "1"
    ),
    S2: bhf(
      [
        [56, 84],
        [24, 84]
      ],
      2,
      "S",
      "Seedorf",
      "2"
    ),
    SB: {
      pts: [
        [78, 110],
        [174, 110]
      ],
      n: 6,
      a: "S",
      b: "Bw",
      zones: [[2, 4, "tunnel"]]
    },
    B1: {
      pts: [
        [199, 110],
        [247, 110]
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
        [207, 84],
        [239, 84]
      ],
      n: 2,
      a: "Bw",
      b: "Bo",
      bahnhof: true,
      station: "Bergli",
      perron: true,
      gleis: "2"
    },
    BT: {
      pts: [
        [272, 110],
        [300, 110],
        [320, 128],
        [352, 128]
      ],
      n: 5,
      a: "Bo",
      b: "T",
      zones: [[1, 3, "kurve"]]
    },
    T1: bhf(
      [
        [374, 128],
        [422, 128]
      ],
      3,
      "T",
      "Talstadt",
      "1"
    ),
    T2: bhf(
      [
        [374, 102],
        [406, 102]
      ],
      2,
      "T",
      "Talstadt",
      "2"
    )
  },
  knoten: {
    S: { pos: [70, 110], stem: "SB", branches: ["S1", "S2"] },
    Bw: { pos: [182, 110], stem: "SB", branches: ["B1", "B2"] },
    Bo: { pos: [264, 110], stem: "BT", branches: ["B1", "B2"] },
    T: { pos: [360, 128], stem: "BT", branches: ["T1", "T2"] }
  },
  deco: {
    huegel: [[134, 110, 34, 16, 0]],
    fluss: "M300,0 C310,30 290,60 300,90 S290,130 300,150",
    bruecken: [[302, 104, 316, 124]],
    wald: [
      [230, 40, 1.1],
      [120, 50, 0.9],
      [380, 50, 0.9]
    ],
    haeuser: [
      [12, 126, 9, 6],
      [26, 130, 8, 6],
      [390, 70, 10, 8],
      [404, 72, 8, 6]
    ],
    namen: [
      ["Seedorf", 34, 70, 8],
      ["Bergli", 223, 70, 8],
      ["Talstadt", 398, 90, 8],
      ["Tunnel", 134, 99, 4.5]
    ]
  }
};

/* Lange Strecke mit Blocksignalen */
const BLOCK = {
  id: "block",
  name: "Blockstrecke",
  size: [420, 150],
  signalSide: 1,
  tracks: {
    S1: bhf(
      [
        [56, 100],
        [8, 100]
      ],
      3,
      "S",
      "Seedorf",
      "1"
    ),
    S2: bhf(
      [
        [56, 74],
        [24, 74]
      ],
      2,
      "S",
      "Seedorf",
      "2"
    ),
    S3: bhf(
      [
        [56, 126],
        [8, 126]
      ],
      3,
      "S",
      "Seedorf",
      "3"
    ),
    L1: {
      pts: [
        [78, 100],
        [158, 100]
      ],
      n: 5,
      a: "S",
      b: "L2.a"
    },
    L2: {
      pts: [
        [158, 100],
        [254, 100]
      ],
      n: 6,
      a: "L1.b",
      b: "L3.a",
      zones: [[1, 4, "tunnel"]]
    },
    L3: {
      pts: [
        [254, 100],
        [334, 100]
      ],
      n: 5,
      a: "L2.b",
      b: "T"
    },
    T1: bhf(
      [
        [356, 100],
        [404, 100]
      ],
      3,
      "T",
      "Talstadt",
      "1"
    ),
    T2: bhf(
      [
        [356, 74],
        [388, 74]
      ],
      2,
      "T",
      "Talstadt",
      "2"
    ),
    T3: bhf(
      [
        [356, 126],
        [404, 126]
      ],
      3,
      "T",
      "Talstadt",
      "3"
    )
  },
  knoten: {
    S: { pos: [70, 100], stem: "L1", branches: ["S1", "S2", "S3"] },
    T: { pos: [342, 100], stem: "L3", branches: ["T1", "T2", "T3"] }
  },
  deco: {
    huegel: [[206, 100, 46, 18, 0]],
    bloecke: [
      [158, 100],
      [254, 100]
    ],
    wald: [
      [110, 40, 1],
      [300, 40, 1],
      [206, 140, 0.8]
    ],
    haeuser: [
      [14, 140, 8, 6],
      [380, 140, 9, 6],
      [392, 40, 10, 8]
    ],
    namen: [
      ["Seedorf", 34, 58, 8],
      ["Talstadt", 380, 58, 8],
      ["Tunnel", 206, 86, 4.5]
    ]
  }
};

/* Doppelspur mit Gleiswechsel vor Mühle */
const DOPPEL = {
  id: "doppel",
  name: "Doppelspur",
  size: [450, 170],
  signalSide: -1,
  tracks: {
    S1: bhf(
      [
        [56, 90],
        [8, 90]
      ],
      3,
      "S",
      "Seedorf",
      "1"
    ),
    S2: bhf(
      [
        [56, 64],
        [24, 64]
      ],
      2,
      "S",
      "Seedorf",
      "2"
    ),
    S3: bhf(
      [
        [56, 116],
        [24, 116]
      ],
      2,
      "S",
      "Seedorf",
      "3"
    ),
    DN1: {
      pts: [
        [99, 90],
        [147, 90]
      ],
      n: 3,
      a: "W1",
      b: "X1"
    },
    DNa: {
      pts: [
        [165, 90],
        [197, 90]
      ],
      n: 2,
      a: "X1",
      b: "M1.a"
    },
    DS1: {
      pts: [
        [106, 116],
        [163, 116]
      ],
      n: 4,
      a: "W1",
      b: "X2"
    },
    DSa: {
      pts: [
        [181, 116],
        [197, 116]
      ],
      n: 1,
      a: "X2",
      b: "M2.a"
    },
    M1: {
      pts: [
        [197, 90],
        [229, 90]
      ],
      n: 2,
      a: "DNa.b",
      b: "DN2.a",
      bahnhof: true,
      station: "Mühle",
      perron: true,
      gleis: "1"
    },
    M2: {
      pts: [
        [197, 116],
        [229, 116]
      ],
      n: 2,
      a: "DSa.b",
      b: "DS2.a",
      bahnhof: true,
      station: "Mühle",
      perron: true,
      gleis: "2"
    },
    DN2: {
      pts: [
        [229, 90],
        [341, 90]
      ],
      n: 7,
      a: "M1.b",
      b: "W4",
      zones: [[2, 4, "tunnel"]]
    },
    DS2: {
      pts: [
        [229, 116],
        [341, 116]
      ],
      n: 7,
      a: "M2.b",
      b: "W4",
      zones: [[2, 4, "tunnel"]]
    },
    T1: bhf(
      [
        [392, 103],
        [440, 103]
      ],
      3,
      "T",
      "Talstadt",
      "1"
    ),
    T2: bhf(
      [
        [392, 77],
        [424, 77]
      ],
      2,
      "T",
      "Talstadt",
      "2"
    ),
    T3: bhf(
      [
        [392, 129],
        [424, 129]
      ],
      2,
      "T",
      "Talstadt",
      "3"
    )
  },
  knoten: {
    S: { pos: [70, 90], stem: "W1", branches: ["S1", "S2", "S3"] },
    W1: { pos: [90, 90], stem: "S", branches: ["DN1", "DS1"], labels: ["N", "S"] },
    X1: { pos: [156, 90], stem: "DN1", branches: ["DNa", "X2"], labels: ["G", "W"] },
    X2: { pos: [172, 116], stem: "DSa", branches: ["DS1", "X1"], labels: ["G", "W"] },
    W4: { pos: [358, 103], stem: "T", branches: ["DN2", "DS2"], labels: ["N", "S"] },
    T: { pos: [378, 103], stem: "W4", branches: ["T1", "T2", "T3"] }
  },
  deco: {
    huegel: [[285, 103, 40, 28, 0]],
    fluss: "M120,0 C130,40 110,70 125,103 S115,150 122,170",
    bruecken: [[124, 82, 124, 124]],
    wald: [
      [190, 40, 1],
      [260, 150, 0.9],
      [410, 40, 0.8]
    ],
    haeuser: [
      [12, 136, 9, 6],
      [26, 140, 8, 6],
      [400, 150, 10, 8],
      [416, 152, 8, 6]
    ],
    namen: [
      ["Seedorf", 34, 46, 8],
      ["Mühle", 213, 74, 7],
      ["Talstadt", 418, 60, 8],
      ["Tunnel", 285, 72, 4.5]
    ]
  }
};

export const NETZE = {
  kurz: KURZ,
  bogen: BOGEN,
  abzweig: ABZWEIG,
  kreuz: KREUZ,
  talbahn: TALBAHN,
  block: BLOCK,
  doppel: DOPPEL,
  talbahn2: TALBAHN2
};

/* Züge: typ IC | Regio | Güterzug; at = Startgleis, front = Ende, zu dem die Spitze zeigt;
   ab = Minuten nach Start; halte = Bahnhöfe (2 Minuten) oder {at, min}; wunsch = Minuten nach Start (aus tools/bahn-loesen.mjs) */
const Z = (id, typ, len, at, ziel, o = {}) => ({ id, typ, len, at, front: "a", ab: 0, halte: [], ziel, ...o });
const IC1 = Z("IC 1", "IC", 2, "S1", "Talstadt");
const R2 = Z("R 2", "Regio", 1, "T3", "Seedorf", { halte: ["Bergli", "Mühle"] });
const G3 = Z("G 3", "Güterzug", 3, "S2", "Seedorf", { ab: 1, halte: [{ at: "Kieswerk", min: 3 }] });
const R4 = Z("R 4", "Regio", 1, "S3", "Talstadt", { ab: 12, halte: ["Mühle", "Bergli"] });

/* 20 Levels in 5 Kapiteln – sie bauen aufeinander auf und werden immer grösser */
export const LEVELS = [
  ...FORM_LEVELS,
  /* Kapitel 1: Erste Fahrten */
  {
    kap: "Bisher · Erste Fahrten",
    name: "Erste Fahrten 1: Grünes Licht",
    netz: "kurz",
    story:
      "Der Regio wartet in Seedorf. Tippe auf das Signal vor ihm, damit es grün wird. Dann mit «+» Tempo wählen und «Los!». Vor Mühle rechtzeitig bremsen: Pro Runde geht das Tempo nur um 1 hinauf oder hinunter.",
    trains: [Z("R 1", "Regio", 1, "S1", "Mühle")]
  },
  {
    kap: "Bisher · Erste Fahrten",
    name: "Erste Fahrten 2: Wer fährt zuerst?",
    netz: "kurz",
    story:
      "Zwei Regios, ein Gleis. Auf der Strecke dazwischen hat immer nur ein Zug Platz. Wer zuerst fährt, entscheidet das Stellwerk – also du. Das andere Signal bleibt rot.",
    trains: [Z("R 1", "Regio", 1, "S1", "Mühle"), Z("R 2", "Regio", 1, "M1", "Seedorf")]
  },
  {
    kap: "Bisher · Erste Fahrten",
    name: "Erste Fahrten 3: Kurve und Tunnel",
    netz: "bogen",
    story:
      "Der Intercity schafft 200 km/h – aber nur im Tunnel (dunkle Felder). In der Kurve (orange) höchstens 100 km/h, auf der Strecke 150. Halt in Wiesen macht er nicht.",
    trains: [IC1]
  },
  {
    kap: "Bisher · Erste Fahrten",
    name: "Erste Fahrten 4: Halt in Wiesen",
    netz: "bogen",
    story:
      "Der Regio hält in Wiesen 2 Minuten. Der Intercity fährt kurz danach los und muss hinter ihm bleiben. Weil Wiesen eigene Signale hat, darf der IC schon bis Wiesen nachfahren, sobald der Regio weiter ist.",
    trains: [Z("R 1", "Regio", 1, "S2", "Talstadt", { halte: ["Wiesen"] }), { ...IC1, ab: 3 }]
  },
  {
    kap: "Bisher · Erste Fahrten",
    name: "Erste Fahrten 5: Die Weiche",
    netz: "abzweig",
    story:
      "Der Güterzug holt Kies: Weiche beim Abzweig auf «K», ins Kieswerk, 3 Minuten laden, umkehren («↺») und zurück nach Seedorf. Der Regio will nach Talstadt – da muss die Weiche wieder auf «T».",
    trains: [
      Z("G 1", "Güterzug", 3, "S1", "Seedorf", { halte: [{ at: "Kieswerk", min: 3 }] }),
      Z("R 2", "Regio", 1, "S2", "Talstadt", { ab: 2 })
    ]
  },
  /* Kapitel 2: Kreuzen */
  {
    kap: "Bisher · Kreuzen",
    name: "Kreuzen 1: Treffpunkt Bergli",
    netz: "kreuz",
    story:
      "Zwei Regios kommen sich entgegen. Aneinander vorbei geht es nur in Bergli: einer auf Gleis 1, der andere auf Gleis 2. Beide halten in Bergli.",
    trains: [Z("R 1", "Regio", 1, "S1", "Talstadt", { halte: ["Bergli"] }), Z("R 2", "Regio", 1, "T1", "Seedorf", { halte: ["Bergli"] })]
  },
  {
    kap: "Bisher · Kreuzen",
    name: "Kreuzen 2: Der lange Güterzug",
    netz: "kreuz",
    story: "Der Güterzug ist 3 Felder lang. Gleis 2 in Bergli hat nur 2 Felder – er passt nur auf Gleis 1. Wer muss also auf Gleis 2?",
    trains: [Z("G 1", "Güterzug", 3, "S1", "Talstadt"), Z("R 2", "Regio", 1, "T1", "Seedorf", { halte: ["Bergli"] })]
  },
  {
    kap: "Bisher · Kreuzen",
    name: "Kreuzen 3: Drei Züge",
    netz: "kreuz",
    story: "Der Intercity hat es eilig, zwei Regios halten in Bergli. Wer wartet wo? Tipp: Zuerst überlegen, dann Signale stellen.",
    trains: [
      IC1,
      Z("R 2", "Regio", 1, "T1", "Seedorf", { halte: ["Bergli"] }),
      Z("R 3", "Regio", 1, "S2", "Talstadt", { ab: 3, halte: ["Bergli"] })
    ]
  },
  /* Kapitel 3: Talbahn */
  {
    kap: "Bisher · Talbahn",
    name: "Talbahn 1: Kreuzen in Bergli",
    netz: "talbahn",
    story:
      "Die ganze Talbahn: Seedorf, Mühle (im Tunnel davor fährt der IC schnell), Bergli, der Abzweig zum Kieswerk und Talstadt. Der Regio hält in Bergli und Mühle.",
    trains: [IC1, R2]
  },
  {
    kap: "Bisher · Talbahn",
    name: "Talbahn 2: Der Kieszug",
    netz: "talbahn",
    story:
      "Der Güterzug holt im Kieswerk Kies (3 Minuten laden) und fährt zurück nach Seedorf. Ins Kieswerk kommt er nur von Bergli her – danach umkehren.",
    trains: [IC1, R2, G3]
  },
  {
    kap: "Bisher · Talbahn",
    name: "Talbahn 3: Vier Züge",
    netz: "talbahn",
    story: "Um 8:12 fährt noch ein Regio von Seedorf nach Talstadt. Vier Züge, ein Gleis.",
    trains: [IC1, R2, G3, R4]
  },
  {
    kap: "Bisher · Talbahn",
    name: "Talbahn 4: Blocksignale",
    netz: "block",
    story:
      "Eine lange Strecke ohne Bahnhof, aber mit zwei Blocksignalen (rote Linien). So können mehrere Züge in der gleichen Richtung hintereinander fahren. Der Regio aus Talstadt muss warten, bis die Strecke frei ist.",
    trains: [
      Z("R 1", "Regio", 1, "S2", "Talstadt"),
      { ...IC1, ab: 1 },
      Z("G 3", "Güterzug", 3, "S3", "Talstadt", { ab: 2 }),
      Z("R 4", "Regio", 1, "T2", "Seedorf")
    ]
  },
  /* Kapitel 4: Doppelspur */
  {
    kap: "Bisher · Doppelspur",
    name: "Doppelspur 1: Links fahren",
    netz: "doppel",
    story:
      "Zwei Gleise: Man fährt links, wie in der Schweiz – das obere Gleis nach Osten, das untere nach Westen. Darum müssen die Züge nicht aufeinander warten. Die Signale stehen links.",
    trains: [
      IC1,
      Z("R 2", "Regio", 1, "T1", "Seedorf", { halte: ["Mühle"] }),
      Z("R 3", "Regio", 1, "S2", "Talstadt", { ab: 2, halte: ["Mühle"] })
    ]
  },
  {
    kap: "Bisher · Doppelspur",
    name: "Doppelspur 2: Überholen",
    netz: "doppel",
    story:
      "Der Regio fährt zuerst und hält in Mühle 4 Minuten. Der Intercity soll ihn überholen: Über den Gleiswechsel (Weichen G/W) kommt er auf das untere Gleis und fährt auf Gleis 2 an Mühle vorbei. Danach zurück nach links? Erst wenn frei ist!",
    trains: [
      Z("R 1", "Regio", 1, "S2", "Talstadt", { halte: [{ at: "Mühle", min: 4 }] }),
      { ...IC1, ab: 2 },
      Z("R 3", "Regio", 1, "T2", "Seedorf", { ab: 4, halte: ["Mühle"] })
    ]
  },
  /* Kapitel 5: Talbahn 2 */
  {
    kap: "Bisher · Talbahn 2",
    name: "Talbahn 2 · 1: Links fahren",
    netz: "talbahn2",
    story:
      "Das grosse Netz: Doppelspur bis Mühle, Kreuzung X, Bergli, die Ausweichstelle Wald (Gleis 1 im Tunnel) und Talstadt. Die Hofbahn führt über Bergli und kreuzt bei X zweimal.",
    trains: [IC1, { ...R2, halte: ["Bergli", "Mühle"] }, Z("R 4", "Regio", 1, "H1", "Seedorf", { ab: 2, halte: ["Mühle"] })]
  },
  {
    kap: "Bisher · Talbahn 2",
    name: "Talbahn 2 · 2: Überholen in Mühle",
    netz: "talbahn2",
    story: "Der Regio hält in Mühle auf Gleis 1. Der IC überholt über den Gleiswechsel (Weichen G/W) auf Gleis 2.",
    trains: [Z("R 4", "Regio", 1, "S3", "Hof", { halte: ["Mühle"] }), { ...IC1, ab: 2 }, R2]
  },
  {
    kap: "Bisher · Talbahn 2",
    name: "Talbahn 2 · 3: Die Hofbahn",
    netz: "talbahn2",
    story:
      "Zwei Regios zwischen Hof und Seedorf, dazu der Intercity. Bei X kreuzen sich Hofbahn und Hauptlinie – grün immer nur für einen Zug.",
    trains: [
      Z("R 4", "Regio", 1, "H1", "Seedorf", { halte: ["Mühle"] }),
      Z("R 5", "Regio", 1, "S3", "Hof", { ab: 4, halte: ["Mühle", "Bergli"] }),
      { ...IC1, ab: 2 }
    ]
  },
  {
    kap: "Bisher · Talbahn 2",
    name: "Talbahn 2 · 4: Drei Stellwerke",
    netz: "talbahn2",
    story:
      "Vier Züge, der Kieszug fährt nach Hof ins Kieswerk und lädt dort 3 Minuten. Im Mehrspiel: Wer stellt welche Signale? Nur per Funk!",
    trains: [IC1, R2, { ...G3, ab: 2, ziel: "Kieswerk" }, Z("R 4", "Regio", 1, "H1", "Seedorf", { ab: 6, halte: ["Mühle"] })]
  },
  {
    kap: "Bisher · Talbahn 2",
    name: "Talbahn 2 · 5: Hauptverkehrszeit",
    netz: "talbahn2",
    story: "Fünf Züge am Morgen. Die Ausweichstelle Wald und der Gleiswechsel vor Mühle helfen.",
    trains: [
      IC1,
      R2,
      { ...G3, ab: 2, ziel: "Kieswerk" },
      Z("R 4", "Regio", 1, "H1", "Seedorf", { ab: 4, halte: ["Mühle"] }),
      Z("R 5", "Regio", 1, "T2", "Seedorf", { ab: 8, halte: ["Bergli", "Mühle"] })
    ]
  },
  {
    kap: "Bisher · Talbahn 2",
    name: "Talbahn 2 · 6: Das ganze Tal",
    netz: "talbahn2",
    story: "Sechs Züge, drei Stellwerke, ein Fahrplan. Wer schafft alle Sterne?",
    trains: [
      IC1,
      R2,
      { ...G3, ab: 2, ziel: "Kieswerk" },
      Z("R 4", "Regio", 1, "H1", "Seedorf", { ab: 4, halte: ["Mühle"] }),
      Z("R 5", "Regio", 1, "S3", "Talstadt", { ab: 10, halte: ["Mühle", "Bergli"] }),
      Z("IC 6", "IC", 2, "T1", "Seedorf", { ab: 12 })
    ]
  }
];
/* Wunschzeiten und Musterlösungen: tools/bahn-loesen.mjs rechnet jedes Level mit dem Löser
   (src/engine/bahn.js, loese) und schreibt bahn-loesungen.json – Wunsch = Ankunft in der Lösung + Reserve. */
export function levelKey(i) {
  const lv = LEVELS[i],
    net = lv.form ? null : NETZE[lv.netz];
  const txt = lv.form
    ? JSON.stringify(["v3", lv.form, lv.kacheln || lv.abschnitte, lv.zuege])
    : JSON.stringify([net.tracks, net.knoten, net.signals || null, lv.trains]);
  let h = 5381;
  for (let k = 0; k < txt.length; k++) h = ((h * 33) ^ txt.charCodeAt(k)) >>> 0;
  return h.toString(36);
}
export function levelOf(i) {
  const lv = LEVELS[i];
  const sol = LOESUNGEN[lv.name];
  const ok = sol && sol.key === levelKey(i);
  if (lv.form) {
    const L = formLevel(lv);
    return {
      ...L,
      netzName: lv.name.split(":")[0],
      loesung: ok ? sol.replay : null,
      trains: L.trains.map((t, k) => ({ ...t, wunsch: (ok && sol.wunsch[k]) || t.wunsch || 60 }))
    };
  }
  const net = NETZE[lv.netz];
  return {
    ...net,
    ...lv,
    start: 480,
    netzName: net.name,
    loesung: ok ? sol.replay : null,
    trains: lv.trains.map((t, k) => ({ ...t, wunsch: (ok && sol.wunsch[k]) || t.wunsch || 60 }))
  };
}
