import LOESUNGEN from "./kanal-loesungen.js";
import { FORM_LEVELS } from "./kanal-formen.js";
import { formLevel } from "../engine/kanalform.js";

/* Kanalwelt · Netze und Levels (Version 2, 3.12.2026). Masse in mm (Pläne A3 quer, 1 Feld = 7,5 mm).
   Wege: pts von a nach b, n Felder (ohne n: Länge / 7,5); a/b = Nachbar (Knoten, "Weg.a|b" oder null = Ufer).
   Schleuse: Weg mit art "kammer", n = Länge der Kammer in Feldern, schleuse: { name, unten: "a"|"b", breite }.
   Doppelschleuse: zwei Kammern mit den gleichen Nachbarn.
   Strömung: strom "b" = das Wasser fliesst zum Ende b. Alle Schiffe fahren um 8:00 los. */

const FELD = 7.5;
const plen = pts => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
const w = (pts, art, a, b, x = {}) => ({ pts, art, a, b, n: x.n || Math.max(1, Math.round(plen(pts) / FELD)), ...x });
const hafen = (pts, station, a, b, x = {}) => w(pts, "hafen", a, b, { n: 1, station, ...x });
const kammer = (pts, a, b, name, unten, breite = 2, x = {}) => w(pts, "kammer", a, b, { schleuse: { name, unten, breite }, ...x });
const vor = (pts, a, b, x = {}) => w(pts, "vorhafen", a, b, x);

/* ---------- 0 Unser Kanal (nach dem analogen Versuch vom 3.12.) ---------- */
const UNSER = {
  id: "unser",
  name: "Unser Kanal",
  size: [560, 150],
  wege: {
    BA: hafen(
      [
        [10, 75],
        [40, 75]
      ],
      "Basel",
      null,
      "BB.a"
    ),
    BB: w(
      [
        [40, 75],
        [55, 75]
      ],
      "see",
      "BA.b",
      "V1.a"
    ),
    V1: vor(
      [
        [55, 75],
        [115, 75]
      ],
      "BB.b",
      "K1.a"
    ),
    K1: kammer(
      [
        [115, 69],
        [167.5, 69]
      ],
      "V1.b",
      "U1.a",
      "Schleuse 1 links",
      "b",
      3
    ),
    K1b: kammer(
      [
        [115, 81],
        [167.5, 81]
      ],
      "V1.b",
      "U1.a",
      "Schleuse 1 rechts",
      "b",
      3
    ),
    U1: vor(
      [
        [167.5, 75],
        [227.5, 75]
      ],
      "K1.b",
      "KA.a"
    ),
    KA: w(
      [
        [227.5, 75],
        [407.5, 75]
      ],
      "kanal",
      "U1.b",
      "V2.a"
    ),
    V2: vor(
      [
        [407.5, 75],
        [467.5, 75]
      ],
      "KA.b",
      "K2.a"
    ),
    K2: kammer(
      [
        [467.5, 69],
        [520, 69]
      ],
      "V2.b",
      "U2.a",
      "Schleuse 2 links",
      "b",
      3
    ),
    K2b: kammer(
      [
        [467.5, 81],
        [520, 81]
      ],
      "V2.b",
      "U2.a",
      "Schleuse 2 rechts",
      "b",
      3
    ),
    U2: w(
      [
        [520, 75],
        [535, 75]
      ],
      "meer",
      "K2.b",
      "HH.a"
    ),
    HH: hafen(
      [
        [535, 75],
        [555, 75]
      ],
      "Hamburg",
      "U2.b",
      null
    )
  },
  deco: {
    meer: ["M525,0 L560,0 L560,150 L525,150 Z"],
    wald: [
      [300, 30, 1],
      [330, 120, 1],
      [140, 120, 0.9]
    ],
    haeuser: [
      [12, 50, 9, 7],
      [24, 48, 8, 6],
      [12, 92, 10, 8],
      [540, 50, 9, 7]
    ],
    namen: [
      ["Basel Hafen", 25, 42, 6.5],
      ["Schleuse 1", 141, 52, 5.5],
      ["Kanal (eng)", 317, 64, 5],
      ["Schleuse 2", 494, 52, 5.5],
      ["Hamburg", 545, 42, 6.5]
    ]
  }
};

/* ---------- 1 Basel–Kembs: eine Schleuse ---------- */
const BASEL = {
  id: "basel",
  name: "Basel–Kembs",
  size: [400, 150],
  wege: {
    BA: hafen(
      [
        [16, 80],
        [46, 80]
      ],
      "Basel",
      null,
      "RH.a"
    ),
    RH: w(
      [
        [46, 80],
        [100, 80]
      ],
      "fluss",
      "BA.b",
      "VO.a",
      { strom: "b" }
    ),
    VO: vor(
      [
        [100, 80],
        [160, 80]
      ],
      "RH.b",
      "SK.a"
    ),
    SK: kammer(
      [
        [160, 80],
        [197.5, 80]
      ],
      "VO.b",
      "VU.a",
      "Kembs",
      "b"
    ),
    VU: vor(
      [
        [197.5, 80],
        [257.5, 80]
      ],
      "SK.b",
      "KA.a"
    ),
    KA: w(
      [
        [257.5, 80],
        [355, 80]
      ],
      "kanal",
      "VU.b",
      "OT.a",
      { zones: [[4, 8, "ausweiche"]] }
    ),
    OT: hafen(
      [
        [355, 80],
        [385, 80]
      ],
      "Ottmarsheim",
      "KA.b",
      null
    )
  },
  deco: {
    rhein: "M0,104 C60,100 120,112 170,104 S300,126 400,118",
    wald: [
      [96, 40, 1],
      [262, 118, 1.1],
      [300, 42, 0.9]
    ],
    haeuser: [
      [18, 56, 9, 7],
      [30, 54, 8, 6],
      [20, 96, 10, 8],
      [360, 56, 9, 7],
      [372, 98, 8, 6]
    ],
    namen: [
      ["Basel", 31, 48, 8],
      ["Rhein", 72, 68, 5.5],
      ["Schleuse Kembs", 179, 60, 5.5],
      ["Grand Canal d'Alsace", 305, 66, 5],
      ["Ottmarsheim", 370, 48, 7]
    ]
  }
};

/* ---------- 2 Oberrhein: Basel – Mannheim ---------- */
const OBERRHEIN = {
  id: "oberrhein",
  name: "Oberrhein",
  size: [420, 297],
  wege: {
    BA: hafen(
      [
        [16, 250],
        [46, 250]
      ],
      "Basel",
      null,
      "R1.a"
    ),
    R1: w(
      [
        [46, 250],
        [76, 250]
      ],
      "fluss",
      "BA.b",
      "V1.a",
      { strom: "b" }
    ),
    V1: vor(
      [
        [76, 250],
        [136, 250]
      ],
      "R1.b",
      "K1.a"
    ),
    K1: kammer(
      [
        [136, 250],
        [173.5, 250]
      ],
      "V1.b",
      "U1.a",
      "Kembs",
      "b"
    ),
    U1: vor(
      [
        [173.5, 250],
        [233.5, 250]
      ],
      "K1.b",
      "C1.a"
    ),
    C1: w(
      [
        [233.5, 250],
        [385, 250],
        [400, 235],
        [400, 165],
        [385, 150]
      ],
      "kanal",
      "U1.b",
      "V2.a",
      { zones: [[12, 17, "ausweiche"]] }
    ),
    V2: vor(
      [
        [385, 150],
        [325, 150]
      ],
      "C1.b",
      "K2.a"
    ),
    K2: kammer(
      [
        [325, 150],
        [287.5, 150]
      ],
      "V2.b",
      "U2.a",
      "Fessenheim",
      "b"
    ),
    U2: vor(
      [
        [287.5, 150],
        [227.5, 150]
      ],
      "K2.b",
      "BR.a"
    ),
    BR: w(
      [
        [227.5, 150],
        [197.5, 150]
      ],
      "fluss",
      "U2.b",
      "R2.a",
      { breite: 6, station: "Breisach", strom: "b" }
    ),
    R2: w(
      [
        [197.5, 150],
        [130, 150]
      ],
      "fluss",
      "BR.b",
      "SB.a",
      { strom: "b" }
    ),
    SB: w(
      [
        [130, 150],
        [100, 150]
      ],
      "fluss",
      "R2.b",
      "R3.a",
      { breite: 6, station: "Strassburg", strom: "b" }
    ),
    R3: w(
      [
        [100, 150],
        [40, 150],
        [22, 132],
        [22, 68],
        [40, 50]
      ],
      "fluss",
      "SB.b",
      "R4.a",
      { strom: "b" }
    ),
    R4: w(
      [
        [40, 50],
        [60, 50]
      ],
      "fluss",
      "R3.b",
      "V3.a",
      { strom: "b" }
    ),
    V3: vor(
      [
        [60, 50],
        [120, 50]
      ],
      "R4.b",
      "K3.a"
    ),
    K3: kammer(
      [
        [120, 45],
        [172.5, 45]
      ],
      "V3.b",
      "U3.a",
      "Iffezheim 1",
      "b"
    ),
    K3b: kammer(
      [
        [120, 55],
        [172.5, 55]
      ],
      "V3.b",
      "U3.a",
      "Iffezheim 2",
      "b"
    ),
    U3: vor(
      [
        [172.5, 50],
        [232.5, 50]
      ],
      "K3.b",
      "R5.a"
    ),
    R5: w(
      [
        [232.5, 50],
        [373, 50]
      ],
      "fluss",
      "U3.b",
      "MA.a",
      { strom: "b" }
    ),
    MA: hafen(
      [
        [373, 50],
        [403, 50]
      ],
      "Mannheim",
      "R5.b",
      null
    )
  },
  deco: {
    wald: [
      [70, 210, 1.2],
      [220, 205, 1],
      [330, 205, 0.9],
      [250, 105, 1.1],
      [80, 100, 1],
      [300, 92, 0.9],
      [260, 22, 0.8]
    ],
    haeuser: [
      [18, 226, 9, 7],
      [30, 224, 8, 6],
      [20, 264, 10, 8],
      [200, 126, 8, 7],
      [212, 128, 9, 6],
      [104, 126, 9, 7],
      [116, 124, 8, 7],
      [92, 166, 10, 8],
      [376, 26, 9, 7],
      [390, 24, 8, 6],
      [380, 64, 9, 7]
    ],
    namen: [
      ["Basel", 31, 236, 8],
      ["Kembs", 155, 233, 5.5],
      ["Fessenheim", 306, 133, 5.5],
      ["Grand Canal d'Alsace", 300, 272, 5],
      ["Breisach", 212, 133, 7],
      ["Rhein", 165, 138, 6],
      ["Strassburg", 115, 133, 7],
      ["Iffezheim", 146, 30, 5.5],
      ["Mannheim", 388, 34, 7],
      ["Frankreich", 300, 285, 5, "middle", "#9a9a9a"],
      ["Deutschland", 250, 120, 5, "middle", "#9a9a9a"]
    ]
  }
};

/* ---------- 3 Duisburg – Hamburg ---------- */
const HAMBURG = {
  id: "hamburg",
  name: "Duisburg–Hamburg",
  size: [420, 297],
  wege: {
    DU: hafen(
      [
        [16, 250],
        [46, 250]
      ],
      "Duisburg",
      null,
      "RH.a"
    ),
    RH: w(
      [
        [46, 250],
        [56, 250]
      ],
      "fluss",
      "DU.b",
      "V1.a"
    ),
    V1: vor(
      [
        [56, 250],
        [116, 250]
      ],
      "RH.b",
      "K1.a"
    ),
    K1: kammer(
      [
        [116, 250],
        [153.5, 250]
      ],
      "V1.b",
      "U1.a",
      "Meiderich",
      "a"
    ),
    U1: vor(
      [
        [153.5, 250],
        [213.5, 250]
      ],
      "K1.b",
      "RHK.a"
    ),
    RHK: w(
      [
        [213.5, 250],
        [228.5, 250]
      ],
      "kanal",
      "U1.b",
      "V2.a"
    ),
    V2: vor(
      [
        [228.5, 250],
        [288.5, 250]
      ],
      "RHK.b",
      "K2.a"
    ),
    K2: kammer(
      [
        [288.5, 250],
        [326, 250]
      ],
      "V2.b",
      "U2.a",
      "Münster",
      "a"
    ),
    U2: vor(
      [
        [326, 250],
        [386, 250]
      ],
      "K2.b",
      "DEK.a"
    ),
    DEK: w(
      [
        [386, 250],
        [398, 250],
        [404, 244],
        [404, 180],
        [392, 168]
      ],
      "kanal",
      "U2.b",
      "MW.a",
      { zones: [[3, 8, "ausweiche"]] }
    ),
    MW: w(
      [
        [392, 168],
        [233, 168]
      ],
      "kanal",
      "DEK.b",
      "HN",
      { zones: [[6, 11, "ausweiche"]] }
    ),
    MO: w(
      [
        [217, 168],
        [60, 168]
      ],
      "kanal",
      "HN",
      "ES1.a",
      { zones: [[8, 13, "ausweiche"]] }
    ),
    SH: w(
      [
        [225, 176],
        [225, 206]
      ],
      "kanal",
      "HN",
      "HA.a"
    ),
    HA: hafen(
      [
        [225, 206],
        [225, 236]
      ],
      "Hannover",
      "SH.b",
      null
    ),
    ES1: w(
      [
        [60, 168],
        [38, 168],
        [22, 152],
        [22, 94],
        [38, 78],
        [56, 78]
      ],
      "kanal",
      "MO.b",
      "V3.a",
      { zones: [[8, 13, "ausweiche"]] }
    ),
    V3: vor(
      [
        [56, 78],
        [116, 78]
      ],
      "ES1.b",
      "K3.a"
    ),
    K3: kammer(
      [
        [116, 78],
        [153.5, 78]
      ],
      "V3.b",
      "U3.a",
      "Uelzen",
      "b"
    ),
    U3: vor(
      [
        [153.5, 78],
        [213.5, 78]
      ],
      "K3.b",
      "ES2.a"
    ),
    ES2: w(
      [
        [213.5, 78],
        [228.5, 78]
      ],
      "kanal",
      "U3.b",
      "V4.a"
    ),
    V4: vor(
      [
        [228.5, 78],
        [288.5, 78]
      ],
      "ES2.b",
      "K4.a"
    ),
    K4: kammer(
      [
        [288.5, 78],
        [326, 78]
      ],
      "V4.b",
      "U4.a",
      "Hebewerk Scharnebeck",
      "b"
    ),
    U4: vor(
      [
        [326, 78],
        [386, 78]
      ],
      "K4.b",
      "EL.a"
    ),
    EL: w(
      [
        [386, 78],
        [398, 78],
        [404, 72],
        [404, 44]
      ],
      "fluss",
      "U4.b",
      "HH.a",
      { strom: "b" }
    ),
    HH: hafen(
      [
        [404, 44],
        [404, 14]
      ],
      "Hamburg",
      "EL.b",
      null
    )
  },
  knoten: { HN: { pos: [225, 168] } },
  deco: {
    wald: [
      [200, 215, 1.1],
      [330, 205, 1],
      [120, 205, 0.9],
      [120, 120, 1.2],
      [300, 120, 1],
      [180, 40, 1],
      [300, 30, 0.9]
    ],
    haeuser: [
      [18, 226, 9, 7],
      [30, 224, 8, 6],
      [20, 264, 10, 8],
      [238, 212, 9, 7],
      [238, 224, 8, 6],
      [384, 22, 9, 7],
      [372, 20, 8, 7],
      [372, 32, 9, 6]
    ],
    namen: [
      ["Duisburg", 31, 236, 7],
      ["Rhein-Herne-Kanal", 221, 268, 5],
      ["Meiderich", 135, 233, 5],
      ["Münster", 307, 233, 5.5],
      ["Dortmund-Ems-Kanal", 412, 210, 5, "end"],
      ["Mittellandkanal", 300, 156, 5.5],
      ["Hannover", 252, 230, 6.5, "start"],
      ["Elbe-Seitenkanal", 221, 64, 5],
      ["Uelzen", 135, 61, 5.5],
      ["Scharnebeck", 307, 61, 5.5],
      ["Elbe", 392, 92, 5.5],
      ["Hamburg", 396, 10, 7, "end"]
    ]
  }
};

/* ---------- 4 Nord-Ostsee-Kanal ---------- */
const NOK = {
  id: "nok",
  name: "Nord-Ostsee-Kanal",
  size: [420, 297],
  wege: {
    HH: hafen(
      [
        [16, 270],
        [46, 270]
      ],
      "Hamburg",
      null,
      "EL.a"
    ),
    EL: w(
      [
        [46, 270],
        [126, 270]
      ],
      "fluss",
      "HH.b",
      "BB",
      { breite: 7, strom: "b" }
    ),
    NS: w(
      [
        [154, 270],
        [374, 270]
      ],
      "meer",
      "BB",
      "NSH.a"
    ),
    NSH: w(
      [
        [374, 270],
        [404, 270]
      ],
      "meer",
      "NS.b",
      null,
      { n: 1, station: "Nordsee" }
    ),
    VU1: vor(
      [
        [140, 258],
        [140, 183]
      ],
      "BB",
      "K1.a",
      { breite: 7 }
    ),
    K1: kammer(
      [
        [134, 183],
        [134, 115.5]
      ],
      "VU1.b",
      "VO1.a",
      "Brunsbüttel 1",
      "a",
      3
    ),
    K1b: kammer(
      [
        [146, 183],
        [146, 115.5]
      ],
      "VU1.b",
      "VO1.a",
      "Brunsbüttel 2",
      "a",
      3
    ),
    VO1: vor(
      [
        [140, 115.5],
        [140, 40.5]
      ],
      "K1.b",
      "NOK.a",
      { breite: 7 }
    ),
    NOK: w(
      [
        [140, 40.5],
        [140, 32],
        [152, 20],
        [250, 20]
      ],
      "seekanal",
      "VO1.b",
      "VO2.a",
      { zones: [[6, 11, "ausweiche"]] }
    ),
    VO2: vor(
      [
        [250, 20],
        [325, 20]
      ],
      "NOK.b",
      "K2.a",
      { breite: 7 }
    ),
    K2: kammer(
      [
        [325, 14],
        [392.5, 14]
      ],
      "VO2.b",
      "VU2.a",
      "Kiel 1",
      "b",
      3
    ),
    K2b: kammer(
      [
        [325, 26],
        [392.5, 26]
      ],
      "VO2.b",
      "VU2.a",
      "Kiel 2",
      "b",
      3
    ),
    VU2: w(
      [
        [392.5, 20],
        [404, 20],
        [412, 28],
        [412, 55]
      ],
      "meer",
      "K2.b",
      "KF"
    ),
    KI: hafen(
      [
        [400, 64],
        [370, 64]
      ],
      "Kiel",
      "KF",
      null
    ),
    OS: w(
      [
        [412, 76],
        [412, 106]
      ],
      "meer",
      "KF",
      null,
      { n: 1, station: "Ostsee" }
    )
  },
  knoten: { BB: { pos: [140, 270], art: "fluss", breite: 8 }, KF: { pos: [412, 64], art: "meer", breite: 12 } },
  deco: {
    meer: ["M150,297 L150,282 C220,280 300,276 420,268 L420,297 Z", "M370,90 C390,86 400,86 420,84 L420,130 C400,126 380,122 370,90 Z"],
    wald: [
      [60, 220, 1.1],
      [220, 200, 1],
      [300, 190, 1.2],
      [280, 110, 1],
      [60, 120, 1],
      [220, 80, 0.9]
    ],
    haeuser: [
      [18, 246, 9, 7],
      [30, 244, 8, 6],
      [20, 284, 10, 8],
      [372, 82, 9, 7],
      [384, 82, 8, 6],
      [116, 232, 8, 7],
      [160, 240, 8, 6]
    ],
    namen: [
      ["Hamburg", 31, 258, 7],
      ["Elbe", 90, 259, 6],
      ["Nordsee", 360, 292, 7],
      ["Brunsbüttel", 158, 152, 5.5, "start"],
      ["Nord-Ostsee-Kanal", 200, 40, 5.5],
      ["Kiel-Holtenau", 358, 44, 5.5],
      ["Kiel", 385, 82, 6.5],
      ["Ostsee", 404, 118, 6.5, "end"]
    ]
  }
};

/* ---------- 5 Panamakanal ---------- */
const PANAMA = {
  id: "panama",
  name: "Panamakanal",
  size: [420, 297],
  wege: {
    CO: hafen(
      [
        [16, 40],
        [46, 40]
      ],
      "Colón",
      null,
      "AT.a"
    ),
    AT: w(
      [
        [46, 40],
        [56, 40]
      ],
      "meer",
      "CO.b",
      "U1.a"
    ),
    U1: vor(
      [
        [56, 40],
        [131, 40]
      ],
      "AT.b",
      "K1.a",
      { breite: 7 }
    ),
    K1: kammer(
      [
        [131, 34],
        [198.5, 34]
      ],
      "U1.b",
      "O1.a",
      "Gatún 1",
      "a",
      3
    ),
    K1b: kammer(
      [
        [131, 46],
        [198.5, 46]
      ],
      "U1.b",
      "O1.a",
      "Gatún 2",
      "a",
      3
    ),
    O1: vor(
      [
        [198.5, 40],
        [273.5, 40]
      ],
      "K1.b",
      "GS.a",
      { breite: 8 }
    ),
    GS: w(
      [
        [273.5, 40],
        [290, 40],
        [310, 60],
        [310, 110]
      ],
      "see",
      "O1.b",
      "GA.a"
    ),
    GA: w(
      [
        [310, 110],
        [310, 125]
      ],
      "see",
      "GS.b",
      "CU.a",
      { station: "Gamboa" }
    ),
    CU: w(
      [
        [310, 125],
        [310, 150],
        [295, 165],
        [255, 165]
      ],
      "seekanal",
      "GA.b",
      "O2.a"
    ),
    O2: vor(
      [
        [255, 165],
        [180, 165]
      ],
      "CU.b",
      "K2.a",
      { breite: 7 }
    ),
    K2: kammer(
      [
        [180, 165],
        [112.5, 165]
      ],
      "O2.b",
      "U2.a",
      "Pedro Miguel",
      "b",
      6
    ),
    U2: vor(
      [
        [112.5, 165],
        [37.5, 165]
      ],
      "K2.b",
      "MS.a",
      { breite: 8 }
    ),
    MS: w(
      [
        [37.5, 165],
        [25, 165],
        [18, 175],
        [18, 200]
      ],
      "see",
      "U2.b",
      "O3.a"
    ),
    O3: vor(
      [
        [18, 200],
        [18, 215],
        [30, 227],
        [90, 227]
      ],
      "MS.b",
      "K3.a",
      { breite: 7 }
    ),
    K3: kammer(
      [
        [90, 227],
        [157.5, 227]
      ],
      "O3.b",
      "U3.a",
      "Miraflores",
      "b",
      6
    ),
    U3: w(
      [
        [157.5, 227],
        [232.5, 227]
      ],
      "meer",
      "K3.b",
      "PA.a"
    ),
    PA: w(
      [
        [232.5, 227],
        [300, 227],
        [315, 242],
        [315, 262]
      ],
      "meer",
      "U3.b",
      "BA.a"
    ),
    BA: hafen(
      [
        [315, 262],
        [315, 292]
      ],
      "Balboa",
      "PA.b",
      null
    )
  },
  deco: {
    meer: ["M0,0 L60,0 L60,22 C40,26 20,24 0,24 Z", "M150,297 L150,250 C220,246 300,246 420,250 L420,297 Z"],
    see: ["M262,22 C300,10 340,40 334,90 C330,124 326,134 302,134 C284,134 290,100 280,80 C270,62 250,50 262,22 Z"],
    wald: [
      [80, 110, 1.3],
      [180, 110, 1.2],
      [370, 120, 1.2],
      [370, 200, 1],
      [220, 205, 1.2],
      [60, 270, 1]
    ],
    haeuser: [
      [18, 18, 9, 7],
      [30, 16, 8, 6],
      [20, 56, 10, 8],
      [330, 270, 9, 7],
      [330, 282, 8, 6],
      [322, 112, 8, 6]
    ],
    namen: [
      ["Colón", 31, 60, 7],
      ["Atlantik", 30, 14, 7],
      ["Gatún", 165, 24, 5.5],
      ["Gatúnsee", 300, 80, 6],
      ["Gamboa", 322, 120, 5.5, "start"],
      ["Culebra", 282, 180, 5],
      ["Pedro Miguel", 146, 152, 5.5],
      ["Miraflores", 124, 214, 5.5],
      ["Pazifik", 260, 285, 7],
      ["Balboa", 342, 280, 7, "start"],
      ["Nordamerika", 30, 120, 5, "start", "#9a9a9a"],
      ["Südamerika", 410, 110, 5, "end", "#9a9a9a"]
    ]
  }
};

const NETZE = { unser: UNSER, basel: BASEL, oberrhein: OBERRHEIN, hamburg: HAMBURG, nok: NOK, panama: PANAMA };

/* ---------- Schiffe ---------- */
const S = (id, typ, start, ziel, x = {}) => ({ id, typ, start, ziel, ...x });
const KS = (id, start, schleusen, x = {}) => ({ id, typ: "Kontrollschiff", start, schleusen, ...x });

const NETZ_LEVELS = [
  /* Kapitel 0: Unser Kanal */
  {
    kap: "Unser Kanal",
    name: "Unser Kanal 1: Basel–Hamburg",
    netz: "unser",
    story:
      "Euer Kanal aus dem Versuch vom 3. Dezember: Basel, zwei Doppelschleusen, ein enger Kanal, Hamburg. Zwei Sandschiffe fahren nach Hamburg, ein Passagierschiff nach Basel. Die Leitung bedient die Schleusen.",
    wasser: { K1: "o", K1b: "u", K2: "o", K2b: "u" },
    schiffe: [
      S("Sand 1", "Sandschiff", "Basel", "Hamburg"),
      S("Sand 2", "Sandschiff", "Basel", "Hamburg"),
      S("Passagier", "Passagierschiff", "Hamburg", "Basel"),
      KS("Leitung 1", "V1:-1", ["K1", "K1b"]),
      KS("Leitung 2", "V2:-1", ["K2", "K2b"])
    ]
  },
  {
    kap: "Unser Kanal",
    name: "Unser Kanal 2: Mit der Autofähre",
    netz: "unser",
    story:
      "Jetzt fährt auch die breite Autofähre (Breite 3) nach Basel. Im engen Kanal kommt niemand an ihr vorbei. Drei Leitungs-Schiffe.",
    wasser: { K1: "o", K1b: "u", K2: "u", K2b: "o" },
    schiffe: [
      S("Sand 1", "Sandschiff", "Basel", "Hamburg"),
      S("Sand 2", "Sandschiff", "Basel", "Hamburg"),
      S("Passagier", "Passagierschiff", "Hamburg", "Basel"),
      S("Autofähre", "Autofaehre", "Hamburg", "Basel"),
      KS("Leitung 1", "V1:-1", ["K1", "K1b"]),
      KS("Leitung 2", "V2:-1", ["K2", "K2b"]),
      KS("Leitung 3", "U1:7", ["K1", "K1b", "K2", "K2b"])
    ]
  },
  /* Kapitel 1: Eine Schleuse */
  {
    kap: "Erste Schleuse",
    name: "Kembs 1: Die erste Schleuse",
    netz: "basel",
    story:
      "Das Frachtschiff Rhenus will von Basel nach Ottmarsheim. In der Schleuse Kembs steht das Wasser unten. Fahr mit dem Kontrollschiff zur Schleuse: beide Tore zu, Wasser wechseln (2 Minuten), oberes Tor auf.",
    wasser: { SK: "u" },
    schiffe: [S("Rhenus", "Frachtschiff", "Basel", "Ottmarsheim"), KS("Kontrolle", "VU:0", ["SK"])]
  },
  {
    kap: "Erste Schleuse",
    name: "Kembs 2: Bergauf",
    netz: "basel",
    story: "Die Basilea fährt bergauf nach Basel, die Yacht Blitz kommt von Basel herunter. Die Schleuse muss zweimal das Wasser wechseln.",
    wasser: { SK: "o" },
    schiffe: [
      S("Basilea", "Frachtschiff", "Ottmarsheim", "Basel"),
      S("Blitz", "Yacht", "Basel", "Ottmarsheim"),
      KS("Kontrolle", "VO:-1", ["SK"])
    ]
  },
  {
    kap: "Erste Schleuse",
    name: "Kembs 3: Hintereinander in die Kammer",
    netz: "basel",
    story:
      "Die Kammer ist 5 Felder lang. Ein Frachtschiff ist 3 lang, ein Paddelboot 1. Wer passt zusammen hinein? Warte auf das zweite Boot, dann sparst du eine Schleusung.",
    wasser: { SK: "u" },
    schiffe: [
      S("Rhenus", "Frachtschiff", "Basel", "Ottmarsheim"),
      S("Lia", "Paddelboot", "Basel", "Ottmarsheim"),
      S("Tim", "Paddelboot", "Basel", "Ottmarsheim"),
      S("Möwe", "Segelboot", "Ottmarsheim", "Basel"),
      KS("Kontrolle", "VU:1", ["SK"])
    ]
  },
  {
    kap: "Erste Schleuse",
    name: "Kembs 4: Begegnung im Kanal",
    netz: "basel",
    story:
      "Zwei Frachtschiffe kommen im Kanal nicht aneinander vorbei – nur an der Ausweichstelle. Ein Paddelboot passt neben jedes Schiff.",
    wasser: { SK: "o" },
    schiffe: [
      S("Rhenus", "Frachtschiff", "Basel", "Ottmarsheim"),
      S("Basilea", "Frachtschiff", "Ottmarsheim", "Basel"),
      S("Lia", "Paddelboot", "Ottmarsheim", "Basel"),
      KS("Kontrolle", "VO:-1", ["SK"])
    ]
  },
  /* Kapitel 2: Oberrhein */
  {
    kap: "Oberrhein",
    name: "Oberrhein 1: Drei Schleusen",
    netz: "oberrhein",
    story:
      "Die Rhenus fährt von Basel bis Mannheim, durch Kembs, Fessenheim und die Doppelschleuse Iffezheim. Das Kontrollschiff fährt voraus.",
    wasser: { K1: "u", K2: "u", K3: "u", K3b: "o" },
    schiffe: [S("Rhenus", "Frachtschiff", "Basel", "Mannheim"), KS("Kontrolle", "V1:-1", ["K1", "K2", "K3", "K3b"])]
  },
  {
    kap: "Oberrhein",
    name: "Oberrhein 2: Gegenverkehr",
    netz: "oberrhein",
    story:
      "Die Rheinperle fährt mit Gästen von Mannheim nach Basel und hält in Strassburg und Breisach. Die Rhenus fährt hinunter nach Strassburg. Zwei Kontrollschiffe.",
    wasser: { K1: "o", K2: "u", K3: "o", K3b: "u" },
    schiffe: [
      S("Rhenus", "Frachtschiff", "Basel", "Strassburg"),
      S("Perle", "Flusskreuzer", "Mannheim", "Basel", { halte: ["Strassburg", "Breisach"] }),
      KS("Süd", "U2:0", ["K1", "K2"]),
      KS("Nord", "U3:0", ["K3", "K3b"])
    ]
  },
  {
    kap: "Oberrhein",
    name: "Oberrhein 3: Sonntagsausflug",
    netz: "oberrhein",
    story: "Sonntag auf dem Rhein: Yacht, Segelboot, Paddelboot – und mittendrin ein Frachtschiff. Wer fährt zusammen durch die Schleuse?",
    wasser: { K1: "u", K2: "o", K3: "u", K3b: "o" },
    schiffe: [
      S("Blitz", "Yacht", "Strassburg", "Basel"),
      S("Möwe", "Segelboot", "Breisach", "Mannheim"),
      S("Lia", "Paddelboot", "Basel", "Breisach"),
      S("Rhenus", "Frachtschiff", "Mannheim", "Basel"),
      KS("Süd", "U1:1", ["K1", "K2"]),
      KS("Nord", "V3:-1", ["K3", "K3b"])
    ]
  },
  {
    kap: "Oberrhein",
    name: "Oberrhein 4: Auf beiden Seiten Verkehr",
    netz: "oberrhein",
    story: "Viel Verkehr in beide Richtungen. In Iffezheim können die Schiffe beide Kammern nehmen – die mit dem offenen Tor.",
    wasser: { K1: "u", K2: "o", K3: "u", K3b: "o" },
    schiffe: [
      S("Rhenus", "Frachtschiff", "Basel", "Mannheim"),
      S("Basilea", "Frachtschiff", "Mannheim", "Basel"),
      S("Perle", "Flusskreuzer", "Strassburg", "Basel", { halte: ["Breisach"] }),
      S("Blitz", "Yacht", "Basel", "Strassburg"),
      S("Möwe", "Segelboot", "Breisach", "Mannheim"),
      KS("Süd", "U1:0", ["K1", "K2"]),
      KS("Nord", "U3:0", ["K3", "K3b"])
    ]
  },
  /* Kapitel 3: Nach Hamburg */
  {
    kap: "Nach Hamburg",
    name: "Hamburg 1: Der lange Kanal",
    netz: "hamburg",
    story:
      "Von Duisburg am Rhein bis nach Hamburg an der Elbe: zweimal hinauf, über den Mittellandkanal, zweimal hinunter – das letzte Mal im Schiffshebewerk Scharnebeck.",
    wasser: { K1: "o", K2: "u", K3: "u", K4: "o" },
    schiffe: [S("Rhenus", "Frachtschiff", "Duisburg", "Hamburg"), KS("West", "U1:0", ["K1", "K2"]), KS("Ost", "U3:0", ["K3", "K4"])]
  },
  {
    kap: "Nach Hamburg",
    name: "Hamburg 2: Ausweichstellen",
    netz: "hamburg",
    story:
      "Die Rhenus fährt nach Hamburg, die Alster nach Duisburg. Im Kanal kommen zwei Frachtschiffe nur an den breiten Ausweichstellen ⇆ aneinander vorbei – und nur, wenn das ganze Schiff hineinpasst.",
    wasser: { K1: "u", K2: "u", K3: "o", K4: "o" },
    schiffe: [
      S("Rhenus", "Frachtschiff", "Duisburg", "Hamburg"),
      S("Alster", "Frachtschiff", "Hamburg", "Duisburg"),
      KS("West", "V2:-1", ["K1", "K2"]),
      KS("Ost", "U3:0", ["K3", "K4"])
    ]
  },
  {
    kap: "Nach Hamburg",
    name: "Hamburg 3: Abzweig Hannover",
    netz: "hamburg",
    story: "Alle wollen nach Hannover oder von dort weg. Am Abzweig kreuzen sich die Wege.",
    wasser: { K1: "u", K2: "o", K3: "u", K4: "u" },
    schiffe: [
      S("Rhenus", "Frachtschiff", "Duisburg", "Hannover"),
      S("Alster", "Frachtschiff", "Hamburg", "Hannover"),
      S("Möwe", "Segelboot", "Hannover", "Duisburg"),
      S("Blitz", "Yacht", "Hannover", "Hamburg"),
      KS("West", "U1:1", ["K1", "K2"]),
      KS("Ost", "V4:-1", ["K3", "K4"])
    ]
  },
  {
    kap: "Nach Hamburg",
    name: "Hamburg 4: Bis nach Hamburg",
    netz: "hamburg",
    story: "Sechs Schiffe zwischen Rhein und Elbe. Die Rheinperle hält in Hannover.",
    wasser: { K1: "o", K2: "u", K3: "o", K4: "u" },
    schiffe: [
      S("Rhenus", "Frachtschiff", "Duisburg", "Hamburg"),
      S("Alster", "Frachtschiff", "Hamburg", "Duisburg"),
      S("Perle", "Flusskreuzer", "Duisburg", "Hamburg", { halte: ["Hannover"] }),
      S("Basilea", "Frachtschiff", "Hannover", "Duisburg"),
      S("Möwe", "Segelboot", "Hamburg", "Hannover"),
      S("Lia", "Paddelboot", "Hannover", "Hamburg"),
      KS("West", "U1:0", ["K1", "K2"]),
      KS("Ost", "U3:1", ["K3", "K4"])
    ]
  },
  /* Kapitel 4: Nord-Ostsee-Kanal */
  {
    kap: "Nord-Ostsee-Kanal",
    name: "Nordostsee 1: Grosse Schiffe",
    netz: "nok",
    story:
      "Seeschiffe sind breit (3) und lang (4). Brunsbüttel und Kiel haben je zwei lange Kammern nebeneinander. Die Hanse fährt von Hamburg nach Kiel.",
    wasser: { K1: "o", K1b: "u", K2: "o", K2b: "u" },
    schiffe: [S("Hanse", "Containerschiff", "Hamburg", "Kiel"), KS("Kontrolle", "VU1:-1", ["K1", "K1b", "K2", "K2b"])]
  },
  {
    kap: "Nord-Ostsee-Kanal",
    name: "Nordostsee 2: Die Weiche",
    netz: "nok",
    story: "Die Hanse will in die Ostsee, die Baltica in die Nordsee. Im Kanal kommen sie nur an der Weiche aneinander vorbei.",
    wasser: { K1: "u", K1b: "o", K2: "o", K2b: "u" },
    schiffe: [
      S("Hanse", "Containerschiff", "Hamburg", "Ostsee"),
      S("Baltica", "Containerschiff", "Ostsee", "Nordsee"),
      S("Blitz", "Yacht", "Kiel", "Hamburg"),
      KS("Brunsbüttel", "VO1:0", ["K1", "K1b"]),
      KS("Kiel", "VO2:-1", ["K2", "K2b"])
    ]
  },
  {
    kap: "Nord-Ostsee-Kanal",
    name: "Nordostsee 3: Kreuzfahrt",
    netz: "nok",
    story: "Das Kreuzfahrtschiff Aurora fährt von Kiel nach Hamburg. Ein Segelboot und ein Frachtschiff wollen nach Kiel.",
    wasser: { K1: "o", K1b: "u", K2: "u", K2b: "o" },
    schiffe: [
      S("Aurora", "Kreuzfahrtschiff", "Kiel", "Hamburg"),
      S("Möwe", "Segelboot", "Hamburg", "Kiel"),
      S("Rhenus", "Frachtschiff", "Nordsee", "Kiel"),
      KS("Brunsbüttel", "VO1:0", ["K1", "K1b"]),
      KS("Kiel", "VO2:-1", ["K2", "K2b"])
    ]
  },
  {
    kap: "Nord-Ostsee-Kanal",
    name: "Nordostsee 4: Viel los am Kanal",
    netz: "nok",
    story: "Sechs Schiffe, zwei Doppelschleusen, ein Kanal mit einer Weiche. Wer fährt zuerst?",
    wasser: { K1: "u", K1b: "o", K2: "u", K2b: "o" },
    schiffe: [
      S("Hanse", "Containerschiff", "Nordsee", "Ostsee"),
      S("Baltica", "Containerschiff", "Ostsee", "Hamburg"),
      S("Aurora", "Kreuzfahrtschiff", "Hamburg", "Kiel"),
      S("Alster", "Frachtschiff", "Kiel", "Nordsee"),
      S("Möwe", "Segelboot", "Hamburg", "Ostsee"),
      S("Blitz", "Yacht", "Ostsee", "Hamburg"),
      KS("Brunsbüttel", "VU1:-1", ["K1", "K1b"]),
      KS("Kiel", "VO2:-1", ["K2", "K2b"])
    ]
  },
  /* Kapitel 5: Zwischen Kontinenten */
  {
    kap: "Zwischen Kontinenten",
    name: "Panama 1: Von Meer zu Meer",
    netz: "panama",
    story:
      "Die Hanse kommt aus Hamburg über den Atlantik und will in den Pazifik. Drei Schleusen heben sie auf den Gatúnsee und senken sie wieder auf Meereshöhe.",
    wasser: { K1: "u", K1b: "o", K2: "u", K3: "o" },
    schiffe: [
      S("Hanse", "Containerschiff", "Colón", "Balboa"),
      KS("Atlantik", "U1:-1", ["K1", "K1b"]),
      KS("Pazifik", "O2:-1", ["K2", "K3"])
    ]
  },
  {
    kap: "Zwischen Kontinenten",
    name: "Panama 2: Der enge Durchstich",
    netz: "panama",
    story: "Im Culebra-Durchstich ist es eng: Zwei Seeschiffe passen nicht aneinander vorbei. Auf dem Gatúnsee ist genug Platz zum Warten.",
    wasser: { K1: "o", K1b: "u", K2: "u", K3: "u" },
    schiffe: [
      S("Hanse", "Containerschiff", "Colón", "Balboa"),
      S("Pacifica", "Containerschiff", "Balboa", "Colón"),
      KS("Atlantik", "O1:0", ["K1", "K1b"]),
      KS("Pazifik", "U2:0", ["K2", "K3"])
    ]
  },
  {
    kap: "Zwischen Kontinenten",
    name: "Panama 3: Kreuzfahrt",
    netz: "panama",
    story:
      "Die Aurora fährt vom Atlantik in den Pazifik und hält 3 Minuten in Gamboa. Eine Yacht kommt entgegen, ein Segelboot will nach Gamboa.",
    wasser: { K1: "u", K1b: "o", K2: "o", K3: "u" },
    schiffe: [
      S("Aurora", "Kreuzfahrtschiff", "Colón", "Balboa", { halte: [{ at: "Gamboa", min: 3 }] }),
      S("Blitz", "Yacht", "Balboa", "Colón"),
      S("Möwe", "Segelboot", "Colón", "Gamboa"),
      KS("Atlantik", "U1:-1", ["K1", "K1b"]),
      KS("Pazifik", "O3:-1", ["K2", "K3"])
    ]
  },
  {
    kap: "Zwischen Kontinenten",
    name: "Panama 4: Zwischen den Kontinenten",
    netz: "panama",
    story: "Sieben Schiffe zwischen Atlantik und Pazifik, drei Kontrollschiffe. Das ist die grosse Prüfung!",
    wasser: { K1: "u", K1b: "o", K2: "o", K3: "u" },
    schiffe: [
      S("Hanse", "Containerschiff", "Colón", "Balboa"),
      S("Pacifica", "Containerschiff", "Balboa", "Colón"),
      S("Aurora", "Kreuzfahrtschiff", "Colón", "Balboa", { halte: ["Gamboa"] }),
      S("Baltica", "Containerschiff", "Balboa", "Colón"),
      S("Blitz", "Yacht", "Gamboa", "Colón"),
      S("Möwe", "Segelboot", "Balboa", "Gamboa"),
      S("Alster", "Frachtschiff", "Colón", "Gamboa"),
      KS("Gatún", "U1:-1", ["K1", "K1b"]),
      KS("Pedro", "O2:-1", ["K2"]),
      KS("Miraflores", "U3:0", ["K3"])
    ]
  }
];

/* Zuerst die drei Formen wie die Strasse (Strecke, Kachel, Waben), danach die bisherigen Karten */
export const LEVELS = [...FORM_LEVELS, ...NETZ_LEVELS];
export const FORM_ANZAHL = FORM_LEVELS.length;

export function levelKey(i) {
  const lv = LEVELS[i],
    net = NETZE[lv.netz];
  const txt = lv.form
    ? JSON.stringify(["f1", lv.form, lv.kacheln || lv.abschnitte, lv.wasser || null, lv.schiffe])
    : JSON.stringify(["v2", net.wege, net.knoten || null, lv.wasser, lv.schiffe]);
  let h = 5381;
  for (let k = 0; k < txt.length; k++) h = ((h * 33) ^ txt.charCodeAt(k)) >>> 0;
  return h.toString(36);
}
export function levelOf(i) {
  const lv = LEVELS[i];
  const net = lv.form ? formLevel(lv) : NETZE[lv.netz];
  const sol = LOESUNGEN[lv.name];
  const ok = sol && sol.key === levelKey(i);
  const basis = lv.form ? net : { ...net, ...lv };
  return {
    ...basis,
    start: 480,
    netzName: lv.form ? lv.name : net.name,
    loesung: ok ? sol.replay : null,
    schiffe: basis.schiffe.map((s, k) => ({ ...s, wunsch: (ok && sol.wunsch[k]) || s.wunsch || 90 }))
  };
}
export { NETZE };
