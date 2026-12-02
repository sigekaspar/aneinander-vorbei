import LOESUNGEN from "./kanal-loesungen.js";

/* Kanalwelt · Netze und Levels. Masse in mm (Pläne A3 quer, 1 Feld ≈ 15 mm).
   Wege: pts von a nach b, n Felder (ohne n: Länge / 15); a/b = Nachbar (Knoten, "Weg.a|b" oder null = Ufer).
   Schleuse: Weg mit art "kammer", n = 1, schleuse: { name, unten: "a"|"b", breite }.
   Strömung: strom "b" = das Wasser fliesst zum Ende b. */

const plen = pts => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
const w = (pts, art, a, b, x = {}) => ({ pts, art, a, b, n: x.n || Math.max(1, Math.round(plen(pts) / 15)), ...x });
const hafen = (pts, station, a, b, x = {}) => w(pts, "hafen", a, b, { n: 1, station, ...x });
const kammer = (pts, a, b, name, unten, breite = 2, x = {}) => w(pts, "kammer", a, b, { n: 1, schleuse: { name, unten, breite, ...x } });
const vor = (pts, a, b, x = {}) => w(pts, "vorhafen", a, b, { n: 2, ...x });

/* ---------- 1 Basel–Kembs: eine Schleuse ---------- */
const BASEL = {
  id: "basel",
  name: "Basel–Kembs",
  size: [400, 150],
  wege: {
    BA: hafen([[16, 80], [46, 80]], "Basel", null, "RH.a"),
    RH: w([[46, 80], [136, 80]], "fluss", "BA.b", "VO.a", { strom: "b" }),
    VO: vor([[136, 80], [166, 80]], "RH.b", "SK.a"),
    SK: kammer([[166, 80], [184, 80]], "VO.b", "VU.a", "Kembs", "b"),
    VU: vor([[184, 80], [214, 80]], "SK.b", "KA.a"),
    KA: w([[214, 80], [354, 80]], "kanal", "VU.b", "OT.a", { zones: [[4, 5, "ausweiche"]] }),
    OT: hafen([[354, 80], [384, 80]], "Ottmarsheim", "KA.b", null)
  },
  deco: {
    land: [],
    rhein: "M0,104 C60,100 120,112 170,104 S300,126 400,118",
    wald: [[96, 40, 1], [262, 118, 1.1], [300, 42, 0.9]],
    haeuser: [[18, 56, 9, 7], [30, 54, 8, 6], [20, 96, 10, 8], [360, 56, 9, 7], [372, 98, 8, 6]],
    namen: [["Basel", 31, 48, 8], ["Rhein", 92, 68, 5.5], ["Schleuse Kembs", 175, 60, 5.5], ["Grand Canal d'Alsace", 284, 68, 5], ["Ottmarsheim", 369, 48, 7]]
  }
};

/* ---------- 2 Oberrhein: Basel – Mannheim, drei Schleusen ---------- */
const OBERRHEIN = {
  id: "oberrhein",
  name: "Oberrhein",
  size: [420, 297],
  wege: {
    BA: hafen([[16, 250], [46, 250]], "Basel", null, "R1.a"),
    R1: w([[46, 250], [106, 250]], "fluss", "BA.b", "V1.a", { strom: "b" }),
    V1: vor([[106, 250], [136, 250]], "R1.b", "K1.a"),
    K1: kammer([[136, 250], [154, 250]], "V1.b", "U1.a", "Kembs", "b"),
    U1: vor([[154, 250], [184, 250]], "K1.b", "C1.a"),
    C1: w([[184, 250], [259, 250]], "kanal", "U1.b", "V2.a", { zones: [[2, 2, "ausweiche"]] }),
    V2: vor([[259, 250], [289, 250]], "C1.b", "K2.a"),
    K2: kammer([[289, 250], [307, 250]], "V2.b", "U2.a", "Fessenheim", "b"),
    U2: vor([[307, 250], [337, 250]], "K2.b", "C2.a"),
    C2: w([[337, 250], [385, 250], [400, 235], [400, 165], [385, 150]], "kanal", "U2.b", "BR.a", { zones: [[5, 6, "ausweiche"]] }),
    BR: w([[385, 150], [355, 150]], "fluss", "C2.b", "R2.a", { n: 2, breite: 6, station: "Breisach", strom: "b" }),
    R2: w([[355, 150], [130, 150]], "fluss", "BR.b", "SB.a", { strom: "b" }),
    SB: w([[130, 150], [100, 150]], "fluss", "R2.b", "R3.a", { n: 2, breite: 6, station: "Strassburg", strom: "b" }),
    R3: w([[100, 150], [40, 150], [22, 132], [22, 68], [40, 50]], "fluss", "SB.b", "R4.a", { strom: "b" }),
    R4: w([[40, 50], [115, 50]], "fluss", "R3.b", "V3.a", { strom: "b" }),
    V3: vor([[115, 50], [145, 50]], "R4.b", "K3.a"),
    K3: kammer([[145, 45], [163, 45]], "V3.b", "U3.a", "Iffezheim 1", "b", 2),
    K3b: kammer([[145, 55], [163, 55]], "V3.b", "U3.a", "Iffezheim 2", "b", 2),
    U3: vor([[163, 50], [193, 50]], "K3.b", "R5.a"),
    R5: w([[193, 50], [373, 50]], "fluss", "U3.b", "MA.a", { strom: "b" }),
    MA: hafen([[373, 50], [403, 50]], "Mannheim", "R5.b", null)
  },
  deco: {
    wald: [[70, 210, 1.2], [220, 205, 1], [330, 205, 0.9], [250, 105, 1.1], [80, 100, 1], [300, 92, 0.9], [230, 22, 0.8]],
    haeuser: [[18, 226, 9, 7], [30, 224, 8, 6], [20, 264, 10, 8], [358, 126, 8, 7], [370, 128, 9, 6], [104, 126, 9, 7], [116, 124, 8, 7], [92, 166, 10, 8], [376, 26, 9, 7], [390, 24, 8, 6], [380, 64, 9, 7]],
    namen: [
      ["Basel", 31, 236, 8], ["Kembs", 145, 233, 5.5], ["Fessenheim", 298, 233, 5.5], ["Grand Canal d'Alsace", 220, 270, 5],
      ["Breisach", 370, 133, 7], ["Rhein", 240, 138, 6], ["Strassburg", 115, 133, 7], ["Iffezheim", 154, 33, 5.5], ["Mannheim", 388, 34, 7],
      ["Frankreich", 300, 285, 5, "middle", "#9a9a9a"], ["Deutschland", 250, 120, 5, "middle", "#9a9a9a"]
    ]
  }
};

/* ---------- 3 Nach Hamburg: Rhein – Kanäle – Elbe ---------- */
const HAMBURG = {
  id: "hamburg",
  name: "Duisburg–Hamburg",
  size: [420, 297],
  wege: {
    DU: hafen([[16, 250], [46, 250]], "Duisburg", null, "RH.a"),
    RH: w([[46, 250], [76, 250]], "fluss", "DU.b", "V1.a"),
    V1: vor([[76, 250], [106, 250]], "RH.b", "K1.a"),
    K1: kammer([[106, 250], [124, 250]], "V1.b", "U1.a", "Meiderich", "a"),
    U1: vor([[124, 250], [154, 250]], "K1.b", "RHK.a"),
    RHK: w([[154, 250], [259, 250]], "kanal", "U1.b", "V2.a", { zones: [[3, 3, "ausweiche"]] }),
    V2: vor([[259, 250], [289, 250]], "RHK.b", "K2.a"),
    K2: kammer([[289, 250], [307, 250]], "V2.b", "U2.a", "Münster", "a"),
    U2: vor([[307, 250], [337, 250]], "K2.b", "DEK.a"),
    DEK: w([[337, 250], [385, 250], [400, 235], [400, 183], [385, 168]], "kanal", "U2.b", "MW.a", { zones: [[4, 4, "ausweiche"]] }),
    MW: w([[385, 168], [233, 168]], "kanal", "DEK.b", "HN", { zones: [[3, 4, "ausweiche"]] }),
    MO: w([[217, 168], [60, 168]], "kanal", "HN", "ES1.a", { zones: [[4, 5, "ausweiche"]] }),
    SH: w([[225, 176], [225, 206]], "kanal", "HN", "HA.a", { n: 2 }),
    HA: hafen([[225, 206], [225, 236]], "Hannover", "SH.b", null),
    ES1: w([[60, 168], [38, 168], [22, 152], [22, 94], [38, 78], [56, 78]], "kanal", "MO.b", "V3.a", { zones: [[3, 3, "ausweiche"]] }),
    V3: vor([[56, 78], [86, 78]], "ES1.b", "K3.a"),
    K3: kammer([[86, 78], [104, 78]], "V3.b", "U3.a", "Uelzen", "b"),
    U3: vor([[104, 78], [134, 78]], "K3.b", "ES2.a"),
    ES2: w([[134, 78], [224, 78]], "kanal", "U3.b", "V4.a", { zones: [[3, 3, "ausweiche"]] }),
    V4: vor([[224, 78], [254, 78]], "ES2.b", "K4.a"),
    K4: kammer([[254, 78], [272, 78]], "V4.b", "U4.a", "Hebewerk Scharnebeck", "b"),
    U4: vor([[272, 78], [302, 78]], "K4.b", "EL.a"),
    EL: w([[302, 78], [362, 78], [376, 64], [376, 44]], "fluss", "U4.b", "HH.a", { strom: "b" }),
    HH: hafen([[376, 44], [376, 14]], "Hamburg", "EL.b", null)
  },
  knoten: { HN: { pos: [225, 168] } },
  deco: {
    wald: [[200, 215, 1.1], [330, 205, 1], [120, 205, 0.9], [120, 120, 1.2], [300, 120, 1], [180, 40, 1], [300, 30, 0.9]],
    haeuser: [[18, 226, 9, 7], [30, 224, 8, 6], [20, 264, 10, 8], [238, 212, 9, 7], [238, 224, 8, 6], [386, 22, 9, 7], [354, 20, 8, 7], [356, 32, 9, 6]],
    namen: [
      ["Duisburg", 31, 236, 7], ["Rhein-Herne-Kanal", 205, 268, 5], ["Meiderich", 115, 233, 5], ["Münster", 298, 233, 5.5], ["Dortmund-Ems-Kanal", 412, 210, 5, "end"],
      ["Mittellandkanal", 300, 158, 5.5], ["Hannover", 252, 230, 6.5, "start"], ["Elbe-Seitenkanal", 160, 66, 5], ["Uelzen", 95, 61, 5.5], ["Scharnebeck", 263, 61, 5.5],
      ["Elbe", 335, 66, 5.5], ["Hamburg", 358, 10, 7, "end"]
    ]
  }
};

/* ---------- 4 Nord-Ostsee-Kanal ---------- */
const NOK = {
  id: "nok",
  name: "Nord-Ostsee-Kanal",
  size: [420, 297],
  wege: {
    HH: hafen([[16, 262], [46, 262]], "Hamburg", null, "EL.a"),
    EL: w([[46, 262], [236, 262]], "fluss", "HH.b", "BB", { breite: 7, strom: "b" }),
    NS: w([[264, 262], [374, 262]], "meer", "BB", "NSH.a"),
    NSH: w([[374, 262], [404, 262]], "meer", "NS.b", null, { n: 1, station: "Nordsee" }),
    VU1: vor([[250, 250], [250, 220]], "BB", "K1.a", { breite: 7 }),
    K1: kammer([[245, 220], [245, 202]], "VU1.b", "VO1.a", "Brunsbüttel 1", "a", 3),
    K1b: kammer([[255, 220], [255, 202]], "VU1.b", "VO1.a", "Brunsbüttel 2", "a", 3),
    VO1: vor([[250, 202], [250, 172]], "K1.b", "NOK.a", { breite: 7 }),
    NOK: w([[250, 172], [250, 152], [264, 138], [352, 138], [364, 126]], "seekanal", "VO1.b", "VO2.a", { zones: [[4, 5, "ausweiche"]] }),
    VO2: vor([[364, 126], [364, 96]], "NOK.b", "K2.a", { breite: 7 }),
    K2: kammer([[359, 96], [359, 78]], "VO2.b", "VU2.a", "Kiel 1", "b", 3),
    K2b: kammer([[369, 96], [369, 78]], "VO2.b", "VU2.a", "Kiel 2", "b", 3),
    VU2: w([[364, 78], [364, 60]], "meer", "K2.b", "KF", { n: 1 }),
    KI: hafen([[354, 50], [324, 50]], "Kiel", "KF", null),
    OS: w([[374, 50], [404, 50]], "meer", "KF", null, { n: 1, station: "Ostsee" })
  },
  knoten: { BB: { pos: [250, 262], art: "fluss", breite: 8 }, KF: { pos: [364, 50], art: "meer", breite: 12 } },
  deco: {
    meer: ["M250,297 L250,276 C300,270 340,250 420,240 L420,297 Z", "M310,0 L420,0 L420,70 C400,62 380,40 340,38 C320,36 310,20 310,0 Z"],
    wald: [[120, 220, 1.1], [180, 200, 1], [300, 190, 1.2], [200, 120, 1], [320, 100, 0.9], [100, 120, 1]],
    haeuser: [[18, 238, 9, 7], [30, 236, 8, 6], [20, 276, 10, 8], [326, 30, 9, 7], [338, 28, 8, 6], [230, 228, 8, 7], [262, 232, 8, 6]],
    namen: [
      ["Hamburg", 31, 250, 7], ["Elbe", 140, 251, 6], ["Nordsee", 380, 284, 7], ["Brunsbüttel", 268, 240, 5.5, "start"], ["Nord-Ostsee-Kanal", 300, 128, 6],
      ["Kiel-Holtenau", 348, 110, 5.5, "end"], ["Kiel", 339, 38, 7], ["Ostsee", 404, 38, 7, "end"]
    ]
  }
};

/* ---------- 5 Panamakanal: Atlantik – Pazifik ---------- */
const PANAMA = {
  id: "panama",
  name: "Panamakanal",
  size: [420, 297],
  wege: {
    CO: hafen([[16, 40], [46, 40]], "Colón", null, "AT.a"),
    AT: w([[46, 40], [106, 40]], "meer", "CO.b", "U1.a"),
    U1: vor([[106, 40], [136, 40]], "AT.b", "K1.a", { breite: 7 }),
    K1: kammer([[136, 35], [154, 35]], "U1.b", "O1.a", "Gatún 1", "a", 3),
    K1b: kammer([[136, 45], [154, 45]], "U1.b", "O1.a", "Gatún 2", "a", 3),
    O1: vor([[154, 40], [184, 40]], "K1.b", "GS.a", { breite: 8 }),
    GS: w([[184, 40], [214, 40], [244, 70], [244, 130]], "see", "O1.b", "GA.a"),
    GA: w([[244, 130], [244, 145]], "see", "GS.b", "CU.a", { n: 1, station: "Gamboa" }),
    CU: w([[244, 145], [244, 155], [259, 170], [294, 170]], "seekanal", "GA.b", "O2.a"),
    O2: vor([[294, 170], [324, 170]], "CU.b", "K2.a", { breite: 7 }),
    K2: kammer([[324, 170], [342, 170]], "O2.b", "U2.a", "Pedro Miguel", "b", 6),
    U2: vor([[342, 170], [372, 170]], "K2.b", "MS.a", { breite: 8 }),
    MS: w([[372, 170], [388, 170], [400, 182], [400, 200]], "see", "U2.b", "O3.a"),
    O3: vor([[400, 200], [400, 230]], "MS.b", "K3.a", { breite: 7 }),
    K3: kammer([[400, 230], [400, 248]], "O3.b", "U3.a", "Miraflores", "b", 6),
    U3: w([[400, 248], [400, 262], [386, 276], [356, 276]], "meer", "K3.b", "PA.a"),
    PA: w([[356, 276], [296, 276]], "meer", "U3.b", "BA.a"),
    BA: hafen([[296, 276], [266, 276]], "Balboa", "PA.b", null)
  },
  deco: {
    meer: ["M0,0 L130,0 L130,24 C100,30 60,24 0,26 Z", "M240,297 L240,290 C300,288 360,292 420,282 L420,297 Z"],
    see: ["M176,20 C226,6 286,30 280,84 C276,124 270,146 244,148 C222,148 226,112 206,88 C186,66 158,58 176,20 Z"],
    wald: [[80, 90, 1.3], [160, 120, 1.2], [300, 80, 1.2], [330, 220, 1], [200, 220, 1.2], [120, 200, 1], [360, 120, 1]],
    haeuser: [[18, 18, 9, 7], [30, 16, 8, 6], [20, 56, 10, 8], [268, 254, 9, 7], [282, 252, 8, 6], [258, 136, 8, 6]],
    namen: [
      ["Colón", 31, 60, 7], ["Atlantik", 60, 14, 7], ["Gatún", 145, 23, 5.5], ["Gatúnsee", 214, 100, 6], ["Gamboa", 258, 132, 5.5, "start"], ["Culebra-Durchstich", 270, 186, 5],
      ["Pedro Miguel", 333, 153, 5.5], ["Miraflores", 388, 240, 5.5, "end"], ["Pazifik", 340, 292, 7], ["Balboa", 281, 262, 7],
      ["Nordamerika", 30, 120, 5, "start", "#9a9a9a"], ["Südamerika", 410, 110, 5, "end", "#9a9a9a"]
    ]
  }
};

const NETZE = { basel: BASEL, oberrhein: OBERRHEIN, hamburg: HAMBURG, nok: NOK, panama: PANAMA };

/* ---------- Schiffe ---------- */
const S = (id, typ, start, ziel, x = {}) => ({ id, typ, start, ziel, ...x });
const KS = (id, start, schleusen, x = {}) => ({ id, typ: "Kontrollschiff", start, schleusen, ...x });

export const LEVELS = [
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
    story: "Die Basilea fährt bergauf nach Basel. Später kommt die Yacht Blitz von Basel herunter. Die Schleuse muss zweimal das Wasser wechseln.",
    wasser: { SK: "o" },
    schiffe: [S("Basilea", "Frachtschiff", "Ottmarsheim", "Basel"), S("Blitz", "Yacht", "Basel", "Ottmarsheim", { ab: 6 }), KS("Kontrolle", "VO:0", ["SK"])]
  },
  {
    kap: "Erste Schleuse",
    name: "Kembs 3: Zwei in der Kammer",
    netz: "basel",
    story: "Zwei Paddelboote passen zusammen in die Kammer – ein Frachtschiff braucht sie allein. Warte auf das zweite Paddelboot, dann sparst du eine Schleusung.",
    wasser: { SK: "u" },
    schiffe: [
      S("Lia", "Paddelboot", "Basel", "Ottmarsheim"),
      S("Tim", "Paddelboot", "Basel", "Ottmarsheim", { ab: 1 }),
      S("Möwe", "Segelboot", "Ottmarsheim", "Basel", { ab: 2 }),
      KS("Kontrolle", "VU:1", ["SK"])
    ]
  },
  {
    kap: "Erste Schleuse",
    name: "Kembs 4: Begegnung im Kanal",
    netz: "basel",
    story: "Zwei Frachtschiffe kommen im Kanal nicht aneinander vorbei – nur an der Ausweichstelle. Ein Paddelboot passt neben jedes Schiff.",
    wasser: { SK: "o" },
    schiffe: [
      S("Rhenus", "Frachtschiff", "Basel", "Ottmarsheim"),
      S("Basilea", "Frachtschiff", "Ottmarsheim", "Basel", { ab: 1 }),
      S("Lia", "Paddelboot", "Ottmarsheim", "Basel", { ab: 3 }),
      KS("Kontrolle", "VO:1", ["SK"])
    ]
  },
  /* Kapitel 2: Oberrhein */
  {
    kap: "Oberrhein",
    name: "Oberrhein 1: Drei Schleusen",
    netz: "oberrhein",
    story: "Die Rhenus fährt von Basel bis Mannheim, durch die Schleusen Kembs, Fessenheim und Iffezheim. Das Kontrollschiff fährt ihr voraus und macht jede Schleuse bereit.",
    wasser: { K1: "u", K2: "u", K3: "u" },
    schiffe: [S("Rhenus", "Frachtschiff", "Basel", "Mannheim"), KS("Kontrolle", "V1:0", ["K1", "K2", "K3", "K3b"])]
  },
  {
    kap: "Oberrhein",
    name: "Oberrhein 2: Gegenverkehr",
    netz: "oberrhein",
    story: "Die Rheinperle fährt mit Gästen von Mannheim nach Basel und hält in Strassburg und Breisach. Die Rhenus fährt hinunter nach Strassburg. Ein Kontrollschiff für drei Schleusen.",
    wasser: { K1: "o", K2: "u", K3: "o" },
    schiffe: [
      S("Rhenus", "Frachtschiff", "Basel", "Strassburg"),
      S("Perle", "Flusskreuzer", "Mannheim", "Basel", { halte: ["Strassburg", "Breisach"] }),
      KS("Kontrolle", "U2:0", ["K1", "K2", "K3", "K3b"])
    ]
  },
  {
    kap: "Oberrhein",
    name: "Oberrhein 3: Sonntagsausflug",
    netz: "oberrhein",
    story: "Sonntag auf dem Rhein: eine Yacht, ein Segelboot, ein Paddelboot – und mittendrin ein Frachtschiff. Wer fährt zusammen durch die Schleuse?",
    wasser: { K1: "u", K2: "o", K3: "u" },
    schiffe: [
      S("Blitz", "Yacht", "Strassburg", "Basel"),
      S("Möwe", "Segelboot", "Breisach", "Mannheim"),
      S("Lia", "Paddelboot", "Basel", "Breisach"),
      S("Rhenus", "Frachtschiff", "Mannheim", "Basel", { ab: 2 }),
      KS("Kontrolle", "U2:1", ["K1", "K2", "K3", "K3b"])
    ]
  },
  {
    kap: "Oberrhein",
    name: "Oberrhein 4: Zwei Kontrollschiffe",
    netz: "oberrhein",
    story: "Viel Verkehr! Jetzt gibt es zwei Kontrollschiffe: Süd für Kembs und Fessenheim, Nord für Iffezheim.",
    wasser: { K1: "u", K2: "o", K3: "u" },
    schiffe: [
      S("Rhenus", "Frachtschiff", "Basel", "Mannheim"),
      S("Basilea", "Frachtschiff", "Mannheim", "Basel", { ab: 1 }),
      S("Perle", "Flusskreuzer", "Strassburg", "Basel", { ab: 3, halte: ["Breisach"] }),
      S("Blitz", "Yacht", "Basel", "Strassburg", { ab: 4 }),
      S("Möwe", "Segelboot", "Breisach", "Mannheim", { ab: 2 }),
      KS("Süd", "U1:0", ["K1", "K2"]),
      KS("Nord", "U3:0", ["K3", "K3b"])
    ]
  },
  /* Kapitel 3: Nach Hamburg */
  {
    kap: "Nach Hamburg",
    name: "Hamburg 1: Der lange Kanal",
    netz: "hamburg",
    story: "Von Duisburg am Rhein bis nach Hamburg an der Elbe: zuerst zweimal hinauf, dann über den Mittellandkanal und zweimal hinunter – das letzte Mal im Schiffshebewerk Scharnebeck. Zwei Kontrollschiffe teilen sich die Arbeit.",
    wasser: { K1: "o", K2: "u", K3: "u", K4: "o" },
    schiffe: [S("Rhenus", "Frachtschiff", "Duisburg", "Hamburg"), KS("West", "U1:0", ["K1", "K2"]), KS("Ost", "U3:0", ["K3", "K4"])]
  },
  {
    kap: "Nach Hamburg",
    name: "Hamburg 2: Ausweichstellen",
    netz: "hamburg",
    story: "Die Rhenus fährt nach Hamburg, die Alster nach Duisburg. Im Mittellandkanal kommen zwei Frachtschiffe nur an den breiten Ausweichstellen aneinander vorbei.",
    wasser: { K1: "u", K2: "u", K3: "o", K4: "o" },
    schiffe: [S("Rhenus", "Frachtschiff", "Duisburg", "Hamburg"), S("Alster", "Frachtschiff", "Hamburg", "Duisburg"), KS("West", "V2:1", ["K1", "K2"]), KS("Ost", "U3:0", ["K3", "K4"])]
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
      S("Möwe", "Segelboot", "Hannover", "Duisburg", { ab: 2 }),
      S("Blitz", "Yacht", "Hannover", "Hamburg", { ab: 1 }),
      KS("West", "U1:1", ["K1", "K2"]),
      KS("Ost", "V4:0", ["K3", "K4"])
    ]
  },
  {
    kap: "Nach Hamburg",
    name: "Hamburg 4: Bis nach Hamburg",
    netz: "hamburg",
    story: "Sechs Schiffe zwischen Rhein und Elbe. Die Rheinperle macht eine Reise nach Hamburg mit Halt in Hannover.",
    wasser: { K1: "o", K2: "u", K3: "o", K4: "u" },
    schiffe: [
      S("Rhenus", "Frachtschiff", "Duisburg", "Hamburg"),
      S("Alster", "Frachtschiff", "Hamburg", "Duisburg", { ab: 1 }),
      S("Perle", "Flusskreuzer", "Duisburg", "Hamburg", { ab: 3, halte: ["Hannover"] }),
      S("Basilea", "Frachtschiff", "Hannover", "Duisburg", { ab: 4 }),
      S("Möwe", "Segelboot", "Hamburg", "Hannover", { ab: 2 }),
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
    story: "Seeschiffe sind breit (3). Brunsbüttel und Kiel haben zwei Kammern nebeneinander: bergauf in Kammer 1, bergab in Kammer 2. Im Kanal kommen zwei Seeschiffe nur an der Weiche aneinander vorbei. Die Hanse fährt von Hamburg nach Kiel.",
    wasser: { K1: "o", K2: "o" },
    schiffe: [S("Hanse", "Containerschiff", "Hamburg", "Kiel"), KS("Kontrolle", "VU1:1", ["K1", "K1b", "K2", "K2b"])]
  },
  {
    kap: "Nord-Ostsee-Kanal",
    name: "Nordostsee 2: Die Weiche",
    netz: "nok",
    story: "Die Hanse will in die Ostsee, die Baltica in die Nordsee. Sie kreuzen sich im Kanal – aber nur an der Weiche ist genug Platz.",
    wasser: { K1: "u", K2: "o" },
    schiffe: [
      S("Hanse", "Containerschiff", "Hamburg", "Ostsee"),
      S("Baltica", "Containerschiff", "Ostsee", "Nordsee", { ab: 2 }),
      S("Blitz", "Yacht", "Kiel", "Hamburg"),
      KS("Kontrolle", "VO1:1", ["K1", "K1b", "K2", "K2b"])
    ]
  },
  {
    kap: "Nord-Ostsee-Kanal",
    name: "Nordostsee 3: Kreuzfahrt",
    netz: "nok",
    story: "Das Kreuzfahrtschiff Aurora fährt von Kiel nach Hamburg. Ein Segelboot und ein Frachtschiff wollen nach Kiel.",
    wasser: { K1: "o", K2: "u" },
    schiffe: [
      S("Aurora", "Kreuzfahrtschiff", "Kiel", "Hamburg"),
      S("Möwe", "Segelboot", "Hamburg", "Kiel"),
      S("Rhenus", "Frachtschiff", "Nordsee", "Kiel", { ab: 2 }),
      KS("Brunsbüttel", "VO1:0", ["K1", "K1b"]),
      KS("Kiel", "VO2:1", ["K2", "K2b"])
    ]
  },
  {
    kap: "Nord-Ostsee-Kanal",
    name: "Nordostsee 4: Viel los am Kanal",
    netz: "nok",
    story: "Sechs Schiffe, zwei Schleusen, ein Kanal mit einer Weiche. Wer fährt zuerst?",
    wasser: { K1: "u", K2: "u" },
    schiffe: [
      S("Hanse", "Containerschiff", "Nordsee", "Ostsee"),
      S("Baltica", "Containerschiff", "Ostsee", "Hamburg", { ab: 1 }),
      S("Aurora", "Kreuzfahrtschiff", "Hamburg", "Kiel", { ab: 3 }),
      S("Alster", "Frachtschiff", "Kiel", "Nordsee"),
      S("Möwe", "Segelboot", "Hamburg", "Ostsee", { ab: 2 }),
      S("Blitz", "Yacht", "Ostsee", "Hamburg", { ab: 4 }),
      KS("Brunsbüttel", "VU1:0", ["K1", "K1b"]),
      KS("Kiel", "VO2:0", ["K2", "K2b"])
    ]
  },
  /* Kapitel 5: Zwischen Kontinenten */
  {
    kap: "Zwischen Kontinenten",
    name: "Panama 1: Von Meer zu Meer",
    netz: "panama",
    story: "Die Hanse kommt aus Hamburg über den Atlantik und will in den Pazifik. Drei Schleusen heben sie auf den Gatúnsee und senken sie wieder auf Meereshöhe.",
    wasser: { K1: "u", K2: "u", K3: "o" },
    schiffe: [S("Hanse", "Containerschiff", "Colón", "Balboa"), KS("Atlantik", "U1:0", ["K1", "K1b"]), KS("Pazifik", "O2:0", ["K2", "K3"])]
  },
  {
    kap: "Zwischen Kontinenten",
    name: "Panama 2: Der enge Durchstich",
    netz: "panama",
    story: "Im Culebra-Durchstich ist es eng: Zwei Seeschiffe passen nicht aneinander vorbei. Auf dem Gatúnsee ist genug Platz zum Warten.",
    wasser: { K1: "o", K2: "u", K3: "u" },
    schiffe: [
      S("Hanse", "Containerschiff", "Colón", "Balboa"),
      S("Pacifica", "Containerschiff", "Balboa", "Colón", { ab: 1 }),
      KS("Atlantik", "O1:0", ["K1", "K1b"]),
      KS("Pazifik", "U2:0", ["K2", "K3"])
    ]
  },
  {
    kap: "Zwischen Kontinenten",
    name: "Panama 3: Kreuzfahrt",
    netz: "panama",
    story: "Die Aurora fährt vom Atlantik in den Pazifik und hält 3 Minuten in Gamboa. Eine Yacht kommt entgegen, ein Segelboot will nach Gamboa.",
    wasser: { K1: "u", K2: "o", K3: "u" },
    schiffe: [
      S("Aurora", "Kreuzfahrtschiff", "Colón", "Balboa", { halte: [{ at: "Gamboa", min: 3 }] }),
      S("Blitz", "Yacht", "Balboa", "Colón"),
      S("Möwe", "Segelboot", "Colón", "Gamboa", { ab: 2 }),
      KS("Atlantik", "U1:1", ["K1", "K1b"]),
      KS("Pazifik", "U3:0", ["K2", "K3"])
    ]
  },
  {
    kap: "Zwischen Kontinenten",
    name: "Panama 4: Zwischen den Kontinenten",
    netz: "panama",
    story: "Sieben Schiffe zwischen Atlantik und Pazifik, drei Kontrollschiffe. Das ist die grosse Prüfung!",
    wasser: { K1: "u", K2: "o", K3: "u" },
    schiffe: [
      S("Hanse", "Containerschiff", "Colón", "Balboa"),
      S("Pacifica", "Containerschiff", "Balboa", "Colón"),
      S("Aurora", "Kreuzfahrtschiff", "Colón", "Balboa", { ab: 3, halte: ["Gamboa"] }),
      S("Baltica", "Containerschiff", "Balboa", "Colón", { ab: 4 }),
      S("Blitz", "Yacht", "Gamboa", "Colón", { ab: 1 }),
      S("Möwe", "Segelboot", "Balboa", "Gamboa", { ab: 2 }),
      S("Alster", "Frachtschiff", "Colón", "Gamboa", { ab: 5 }),
      KS("Gatún", "U1:0", ["K1", "K1b"]),
      KS("Pedro", "O2:0", ["K2"]),
      KS("Miraflores", "U3:0", ["K3"])
    ]
  }
];

export function levelKey(i) {
  const lv = LEVELS[i],
    net = NETZE[lv.netz];
  const txt = JSON.stringify([net.wege, net.knoten || null, lv.wasser, lv.schiffe]);
  let h = 5381;
  for (let k = 0; k < txt.length; k++) h = ((h * 33) ^ txt.charCodeAt(k)) >>> 0;
  return h.toString(36);
}
export function levelOf(i) {
  const lv = LEVELS[i];
  const net = NETZE[lv.netz];
  const sol = LOESUNGEN[lv.name];
  const ok = sol && sol.key === levelKey(i);
  return {
    ...net,
    ...lv,
    start: 480,
    netzName: net.name,
    loesung: ok ? sol.replay : null,
    schiffe: lv.schiffe.map((s, k) => ({ ...s, wunsch: (ok && sol.wunsch[k]) || s.wunsch || 90 }))
  };
}
export { NETZE };
