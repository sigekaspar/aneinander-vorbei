import LOESUNGEN from "./flug-loesungen.js";
import { FORM_LEVELS } from "./flug-formen.js";
import { formLevel } from "../engine/flugform.js";

/* Flugwelt · Netze und Levels (Version 1, 4.12.2026). Masse in mm, 1 Feld = 3 cm (30 mm), Pläne 1:1.
   Wege: pts von a nach b, n Felder (ohne n: Länge / 30); a/b = Nachbar (Knoten, "Weg.a|b", Liste davon oder null = Rand).
   Pisten gehen in beide Richtungen. Strecken haben Zahlen, Rollwege Buchstaben, Pisten Codes (wie im Test vom 4.12.).
   Alle Flugzeuge starten um 8:00 (oder zur Minute «ab»). */

const FELD = 30;
const plen = pts => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
const w = (pts, art, a, b, x = {}) => ({ pts, art, a, b, n: x.n || Math.max(1, Math.round(plen(pts) / FELD)), ...x });
const strecke = (name, pts, a, b, x = {}) => w(pts, "strecke", a, b, { name, ...x });
const ort = (name, pts, a, b, x = {}) => w(pts, "strecke", a, b, { n: 1, station: name, ...x });

/* Ein Flughafen nach dem Plan vom Test (4.12.): Piste 2 (gross) und Piste 3 (klein), Rollweg C zur Piste 2,
   Rollweg G zur Piste 3, Rollweg R von der Piste 2 zurück, Rollweg S von der Piste 3 zurück, Vorfeld mit Gates.
   Lokale Masse: Piste 2 oben links (0,0) bis (nP·30, 0), Vorfeld auf y = 150, Gates darunter.
   o: { name, nP, klein (Piste 3 und Rollwege G/S), platz, gates, gross: [Gates], breit: [Rollwege], schlepper } */
function flughafen(code, ox, oy, o = {}) {
  const nP = o.nP || 7,
    P = (x, y) => [ox + x, oy + y],
    id = s => code + s,
    fh = code,
    breit = new Set(o.breit || []),
    gross = new Set(o.gross || []);
  const wege = {},
    knoten = {};
  const kx = [0, 90, nP * 30, nP * 30 + 90, nP * 30 + 210];
  const nK = o.klein ? 5 : 3;
  for (let k = 0; k < nK; k++) knoten[id("K" + k)] = { pos: P(kx[k], 150), art: "vorfeld", fh };
  wege[id("P")] = w([P(0, 0), P(nP * 30, 0)], "piste", null, null, { name: o.pName || "2", fh });
  wege[id("C")] = w([P(0, 120), P(0, 30)], "rollweg", id("K0"), id("P") + ".a", {
    name: "C",
    fh,
    breit: breit.has("C"),
    station: o.halteC ? "Haltelinie " + (o.pName || "2") : undefined,
    halt: [2]
  });
  wege[id("R")] = w([P(nP * 30, 30), P(nP * 30, 120)], "rollweg", id("P") + ".b", id("K2"), { name: "R", fh, breit: breit.has("R") });
  for (let k = 1; k < nK; k++) {
    const x0 = kx[k - 1] + 30,
      x1 = kx[k] - 30;
    wege[id("V" + k)] = w([P(x0, 150), P(x1, 150)], "vorfeld", id("K" + (k - 1)), id("K" + k), {
      fh,
      n: Math.max(1, Math.round((x1 - x0) / 30))
    });
  }
  const gl = ["A", "B", "D", "E", "F"].slice(0, o.gates || nK);
  gl.forEach(
    (g, k) =>
      (wege[id("G" + g)] = w([P(kx[k], 210), P(kx[k], 180)], "gate", null, id("K" + k), {
        station: code + " " + g,
        fh,
        gross: gross.has(g)
      }))
  );
  if (o.klein) {
    const qx = nP * 30 + 90;
    wege[id("Q")] = w([P(qx, 60), P(qx + 120, 60)], "piste", null, null, { name: o.qName || "3", fh });
    wege[id("G")] = w([P(qx, 120), P(qx, 90)], "rollweg", id("K3"), id("Q") + ".a", {
      name: "G",
      fh,
      station: o.halteG ? "Haltelinie " + (o.qName || "3") : undefined,
      halt: [0]
    });
    wege[id("S")] = w([P(qx + 120, 90), P(qx + 120, 120)], "rollweg", id("Q") + ".b", id("K4"), { name: "S", fh });
  }
  if (o.platz)
    wege[id("H")] = w([P(nP * 30 + 270, 150), P(nP * 30 + 300, 150)], "platz", null, null, { station: code + " H", fh, name: "H" });
  return { wege, knoten, flughafen: { [code]: { name: o.name || code, schlepper: o.schlepper == null ? 2 : o.schlepper } } };
}
const mische = (...xs) => {
  const out = { wege: {}, knoten: {}, flughaefen: {} };
  for (const x of xs) {
    Object.assign(out.wege, x.wege || {});
    Object.assign(out.knoten, x.knoten || {});
    Object.assign(out.flughaefen, x.flughafen || {});
  }
  return out;
};

/* ---------- 1 Seebach: ein Flughafen mit grosser und kleiner Piste ---------- */
const SEE = flughafen("SEE", 120, 120, {
  name: "Seebach",
  nP: 7,
  klein: true,
  platz: true,
  gross: ["A"],
  breit: ["C", "R"],
  halteC: true,
  halteG: true
});
const SEEBACH = {
  id: "seebach",
  name: "Flughafen Seebach",
  size: [840, 390],
  ...mische(SEE, {
    knoten: { X1: { pos: [660, 120] }, X2: { pos: [660, 30] }, X3: { pos: [30, 30] }, X4: { pos: [660, 180] } },
    wege: {
      S1: strecke(
        "1",
        [
          [360, 120],
          [630, 120]
        ],
        "SEEP.b",
        "X1"
      ),
      S150: strecke(
        "150",
        [
          [690, 120],
          [780, 120]
        ],
        "X1",
        "OST.a"
      ),
      OST: ort(
        "Ausflug Ost",
        [
          [780, 120],
          [810, 120]
        ],
        "S150.b",
        null
      ),
      S25: strecke(
        "25",
        [
          [660, 90],
          [660, 60]
        ],
        "X1",
        "X2"
      ),
      S100: strecke(
        "100",
        [
          [630, 30],
          [60, 30]
        ],
        "X2",
        "X3"
      ),
      S253: strecke(
        "253",
        [
          [30, 60],
          [30, 90],
          [60, 120],
          [90, 120]
        ],
        "X3",
        "SEEP.a"
      ),
      S7: strecke(
        "7",
        [
          [570, 180],
          [630, 180]
        ],
        "SEEQ.b",
        "X4"
      ),
      S14: strecke(
        "14",
        [
          [660, 135],
          [660, 165]
        ],
        "X1",
        "X4"
      ),
      SP: ort(
        "Sprung Allmend",
        [
          [690, 180],
          [720, 180]
        ],
        "X4",
        null,
        { sprung: true }
      ),
      S9: strecke(
        "9",
        [
          [690, 270],
          [780, 270]
        ],
        "SEEH.b",
        "SUED.a"
      ),
      SUED: ort(
        "Ausflug Süd",
        [
          [780, 270],
          [810, 270]
        ],
        "S9.b",
        null
      )
    }
  }),
  deco: {
    gras: [
      [95, 95, 270, 160],
      [395, 155, 175, 95]
    ],
    wald: [
      [300, 375, 1],
      [720, 340, 1.1],
      [60, 330, 0.9],
      [780, 60, 0.8]
    ],
    haeuser: [
      [40, 290, 10, 8],
      [54, 300, 9, 7],
      [770, 210, 9, 7],
      [760, 330, 10, 8]
    ],
    tower: [[255, 255]],
    namen: [
      ["Flughafen Seebach", 345, 380, 8],
      ["Allmend", 705, 205, 5],
      ["Seebach", 50, 270, 6]
    ]
  }
};
/* Piste 2 ist hier 7 Felder lang (Landen bis 300 km/h), Piste 3 ist 4 Felder lang (nur Kleinflugzeuge starten). */

/* ---------- 2 Genf–Bern: zwei Flughäfen, drei Wege dazwischen ---------- */
const GVA = flughafen("GVA", 90, 150, { name: "Genf", nP: 7, gates: 3, schlepper: 2 });
const BRN = flughafen("BRN", 780, 150, { name: "Bern", nP: 7, gates: 3, schlepper: 2 });
GVA.wege.GVAP.a = "XW";
GVA.wege.GVAP.b = "XG";
BRN.wege.BRNP.a = "XB";
const GENFBERN = {
  id: "genfbern",
  name: "Genf–Bern",
  size: [1110, 480],
  ...mische(GVA, BRN, {
    knoten: { XG: { pos: [360, 150] }, XB: { pos: [720, 150] }, XW: { pos: [30, 150] } },
    wege: {
      S5: strecke(
        "5",
        [
          [30, 120],
          [30, 60]
        ],
        "XW",
        "WEST.a"
      ),
      WEST: ort(
        "Einflug West",
        [
          [30, 60],
          [30, 30]
        ],
        "S5.b",
        null
      ),
      S10: strecke(
        "10",
        [
          [390, 150],
          [690, 150]
        ],
        "XG",
        "XB"
      ),
      S20: strecke(
        "20",
        [
          [360, 120],
          [360, 60],
          [390, 30],
          [690, 30],
          [720, 60],
          [720, 120]
        ],
        "XG",
        "XB"
      ),
      S30: strecke(
        "30",
        [
          [360, 180],
          [390, 210],
          [420, 240],
          [420, 420],
          [450, 450],
          [660, 450],
          [690, 420],
          [690, 240],
          [720, 210],
          [720, 180]
        ],
        "XG",
        "XB",
        { spur: 2 }
      ),
      S15: strecke(
        "15",
        [
          [1020, 150],
          [1080, 150]
        ],
        "BRNP.b",
        "OST.a"
      ),
      S40: strecke(
        "40",
        [
          [750, 120],
          [780, 90],
          [1050, 90],
          [1080, 120]
        ],
        "XB",
        "OST.a"
      ),
      OST: ort(
        "Ausflug Ost",
        [
          [1080, 150],
          [1105, 150]
        ],
        ["S15.b", "S40.b"],
        null
      )
    }
  }),
  deco: {
    gras: [
      [65, 125, 260, 100],
      [755, 125, 260, 100]
    ],
    see: ["M40,470 C120,420 240,430 330,470 Z"],
    wald: [
      [560, 300, 1.2],
      [600, 380, 1],
      [520, 110, 0.9],
      [900, 430, 1]
    ],
    haeuser: [
      [150, 420, 10, 8],
      [170, 430, 9, 7],
      [960, 420, 10, 8],
      [980, 400, 8, 7]
    ],
    tower: [
      [150, 255],
      [840, 255]
    ],
    namen: [
      ["Genf (GVA)", 195, 400, 8],
      ["Bern (BRN)", 885, 400, 8],
      ["Genfersee", 150, 462, 5.5, "middle", "#5b9cc8"],
      ["Jura", 540, 70, 5.5, "middle", "#9a9a9a"]
    ]
  }
};

const NETZE = { seebach: SEEBACH, genfbern: GENFBERN };

/* ---------- Flugzeuge ---------- */
const F = (id, typ, start, ziel, x = {}) => ({ id, typ, start, ziel, ...x });

const KARTEN = [
  /* Kapitel 1: Am Flughafen */
  {
    kap: "Am Flughafen",
    name: "Seebach 1: Der Schlepper",
    netz: "seebach",
    story:
      "Das Flugzeug «Säntis» muss von Gate A zu Gate B. Auf dem schraffierten Vorfeld zieht es ein Schlepper, höchstens 50 km/h. Ein Strich auf dem Plan ist 10 km/h.",
    flugzeuge: [F("Säntis", "A320", "SEE A", "SEE B")]
  },
  {
    kap: "Am Flughafen",
    name: "Seebach 2: Zur Piste",
    netz: "seebach",
    story:
      "Die «Säntis» rollt zur Piste 2. Der Schlepper zieht sie aufs Vorfeld und hängt ab, sobald sie nach vorne zeigt. Dann rollt sie selbst auf dem Rollweg C: 0 – 20 – 40 km/h.",
    flugzeuge: [F("Säntis", "A320", "SEE A", "Haltelinie 2")]
  },
  {
    kap: "Am Flughafen",
    name: "Seebach 3: Nur ein Schlepper",
    netz: "seebach",
    flughaefen: { SEE: { schlepper: 1 } },
    story:
      "Heute hat Seebach nur einen Schlepper. Die «Säntis» will zur Piste 2, das Propellerflugzeug «Piccolo» zur Piste 3. Wer wird zuerst geschleppt?",
    flugzeuge: [F("Säntis", "A320", "SEE B", "Haltelinie 2"), F("Piccolo", "Propeller", "SEE E", "Haltelinie 3")]
  },
  {
    kap: "Am Flughafen",
    name: "Seebach 4: Nach der Landung",
    netz: "seebach",
    story:
      "Die «Rigi» ist gerade gelandet und steht auf der Piste 2. Sie rollt über den Rollweg R zum Vorfeld, ein Schlepper holt sie zu Gate D. Gleichzeitig will die «Säntis» zur Piste.",
    flugzeuge: [F("Rigi", "A320", "SEEP:4", "SEE D", { phase: "A" }), F("Säntis", "A320", "SEE B", "Haltelinie 2")]
  },
  /* Kapitel 2: Start und Landung */
  {
    kap: "Start und Landung",
    name: "Seebach 5: Der erste Start",
    netz: "seebach",
    story:
      "Das Propellerflugzeug «Piccolo» fliegt weg. Rollweg G zur Piste 3, der Tower gibt die Startfreigabe 🛫. Anfahren in 20er-Schritten, bei 100 km/h hebt es ab. In der Luft: 100er-Schritte.",
    flugzeuge: [F("Piccolo", "Propeller", "SEE E", "Ausflug Ost")]
  },
  {
    kap: "Start und Landung",
    name: "Seebach 6: Abheben bei 140",
    netz: "seebach",
    story:
      "Ein grosses Flugzeug hebt erst bei 140 km/h ab. Die «Säntis» braucht dafür die lange Piste 2. Danach Strecke 1 und 150 nach Osten.",
    flugzeuge: [F("Säntis", "A320", "SEE A", "Ausflug Ost")]
  },
  {
    kap: "Start und Landung",
    name: "Seebach 7: Die erste Landung",
    netz: "seebach",
    story:
      "Die «Pilatus» kommt auf der Strecke 100 mit 400 km/h. Die Piste 2 ist 7 Felder lang: Aufsetzen geht höchstens mit 300 km/h, dann bremst sie jede Runde um 100. Der Tower gibt die Landefreigabe 🛬 – sonst muss sie in die Warteschlaufe.",
    flugzeuge: [F("Pilatus", "A320", "S100:8", "SEE D", { v: 400 })]
  },
  {
    kap: "Start und Landung",
    name: "Seebach 8: Einer startet, einer landet",
    netz: "seebach",
    story: "Auf der Piste 2 darf immer nur ein Flugzeug sein. Die «Säntis» will starten, die «Pilatus» landen. Wer zuerst?",
    flugzeuge: [F("Säntis", "A320", "SEE A", "Ausflug Ost"), F("Pilatus", "A320", "S100:6", "SEE D", { v: 400 })]
  },
  /* Kapitel 3: Fallschirmspringer, Helikopter und Zeppelin */
  {
    kap: "Fallschirmspringer",
    name: "Seebach 9: Die Springer",
    netz: "seebach",
    story:
      "Die «Piccolo» bringt Fallschirmspringer zur Allmend: Start auf Piste 3, Strecke 7, über der Allmend eine Schlaufe (1 Minute), dann zurück auf der Strecke 7 und Landung auf der Piste 3 – wie im Test: G, 3, 7, G.",
    flugzeuge: [F("Piccolo", "Propeller", "SEE E", "SEE E", { halte: ["Sprung Allmend"] })]
  },
  {
    kap: "Fallschirmspringer",
    name: "Seebach 10: Zwei Springerflugzeuge",
    netz: "seebach",
    story:
      "Zwei Springerflugzeuge, eine kleine Piste und eine einspurige Strecke 7. Wer auf der Strecke 7 Gegenverkehr hat, muss in die Warteschlaufe. Plane gut!",
    flugzeuge: [
      F("Piccolo", "Propeller", "SEE E", "SEE E", { halte: ["Sprung Allmend"] }),
      F("Spatz", "Propeller", "SEE F", "SEE F", { halte: ["Sprung Allmend"] })
    ]
  },
  {
    kap: "Fallschirmspringer",
    name: "Seebach 11: Helikopter und Zeppelin",
    netz: "seebach",
    story:
      "Helikopter und Zeppelin starten auf ihrem eigenen Platz H neben den Pisten – ohne Schlepper und ohne Freigabe. Sie fliegen langsam: Helikopter 100, Zeppelin bis 300 km/h. Dazu startet die «Säntis» nach Osten.",
    flugzeuge: [
      F("Rega", "Helikopter", "SEE H", "Ausflug Süd"),
      F("Hindenburg", "Zeppelin", "SEE H", "Ausflug Süd", { ab: 2 }),
      F("Piccolo", "Propeller", "SEE E", "SEE E", { halte: ["Sprung Allmend"] }),
      F("Säntis", "A320", "SEE A", "Ausflug Ost")
    ]
  },
  /* Kapitel 4: Linienflüge */
  {
    kap: "Linienflüge",
    name: "Genf–Bern 1: Der erste Linienflug",
    netz: "genfbern",
    story:
      "Zwei Flughäfen, zwei Tower. Die «Léman» fliegt von Genf nach Bern. Der Tower Genf gibt die Startfreigabe, der Tower Bern die Landefreigabe. Route: C · 2 · 10 · 2 · R.",
    flugzeuge: [F("Léman", "A320", "GVA A", "BRN D")]
  },
  {
    kap: "Linienflüge",
    name: "Genf–Bern 2: Gegenverkehr",
    netz: "genfbern",
    story:
      "Die «Léman» fliegt nach Bern, die «Aare» nach Genf. Die Strecke 10 ist einspurig: Gegenverkehr ist verboten! Der Tower kann einem Flugzeug eine andere Route geben (Strecke 20 oder 30).",
    flugzeuge: [F("Léman", "A320", "GVA A", "BRN D"), F("Aare", "A320", "BRN B", "GVA B")]
  },
  {
    kap: "Linienflüge",
    name: "Genf–Bern 3: Die zweispurige Strecke",
    netz: "genfbern",
    story:
      "Die Strecke 30 ist zweispurig – eine Spur pro Richtung. Sie ist länger, aber dort gibt es nie Gegenverkehr. Vier Flugzeuge, zwei in jede Richtung.",
    flugzeuge: [
      F("Léman", "A320", "GVA A", "BRN D"),
      F("Mont Blanc", "A350", "GVA B", "BRN B", { ab: 3 }),
      F("Aare", "A320", "BRN A", "GVA B"),
      F("Gurten", "A320", "BRN D", "GVA D", { ab: 4 })
    ]
  },
  {
    kap: "Linienflüge",
    name: "Genf–Bern 4: Von weit her",
    netz: "genfbern",
    story:
      "Aus dem Westen kommen Flugzeuge herein und landen in Genf, andere fliegen über Bern nach Osten weiter. Auf der Piste in Genf wird es eng.",
    flugzeuge: [
      F("Paris", "A320", "S5:0", "GVA D", { v: 300 }),
      F("Léman", "A320", "GVA A", "Ausflug Ost"),
      F("Lyon", "A320", "S5:0", "GVA A", { v: 300, ab: 4 }),
      F("Aare", "A320", "BRN B", "GVA B")
    ]
  },
  {
    kap: "Linienflüge",
    name: "Genf–Bern 5: Der volle Himmel",
    netz: "genfbern",
    story: "Sechs Flugzeuge zwischen Genf und Bern. Startfreigaben, Landefreigaben, Routen – und wenn nichts mehr geht, die Warteschlaufe.",
    flugzeuge: [
      F("Léman", "A320", "GVA A", "BRN D"),
      F("Aare", "A320", "BRN B", "GVA B"),
      F("Paris", "A320", "S5:0", "GVA D", { v: 300, ab: 2 }),
      F("Mont Blanc", "A350", "GVA B", "Ausflug Ost", { ab: 1 }),
      F("Gurten", "A320", "BRN A", "GVA A", { ab: 3 }),
      F("Jura", "A320", "BRN D", "Ausflug Ost", { ab: 6 })
    ]
  },
  /* Kapitel 5: Die Grossen */
  {
    kap: "Die Grossen",
    name: "Seebach 12: Der A380",
    netz: "seebach",
    story:
      "Der Airbus A380 ist das grösste Passagierflugzeug: 4 cm Spannweite. Er passt nur an Gate A (gross) und auf die breiten Rollwege C und R. Er fliegt nach Osten.",
    flugzeuge: [F("Riese", "A380", "SEE A", "Ausflug Ost"), F("Pilatus", "A320", "S100:6", "SEE D", { v: 400 })]
  },
  {
    kap: "Die Grossen",
    name: "Seebach 13: Zwei Schlepper für die Antonov",
    netz: "seebach",
    story:
      "Die Antonov ist so schwer, dass sie zwei Schlepper braucht. Seebach hat nur zwei. Solange die Antonov geschleppt wird, wartet die «Säntis».",
    flugzeuge: [
      F("Antonov", "Antonov", "SEE A", "Ausflug Ost"),
      F("Säntis", "A320", "SEE B", "Ausflug Ost", { ab: 1 }),
      F("Piccolo", "Propeller", "SEE E", "SEE E", { halte: ["Sprung Allmend"] })
    ]
  },
  {
    kap: "Die Grossen",
    name: "Unser Flughafen (Test vom 4.12.)",
    netz: "seebach",
    story:
      "Die drei Flugzeuge aus dem Test: Die A320 fliegt C, 2, 1, 25, 100, 253 und landet wieder; die A380 fliegt C, 2, 1, 150 weg; das Propellerflugzeug fliegt G, 3, 7 und zurück. Der Tower hat viel zu tun!",
    flugzeuge: [
      F("A320", "A320", "SEE B", "SEE D", { feste: true, weg: ["SEEC", "SEEP", "S1", "S25", "S100", "S253", "SEEP", "SEER"] }),
      F("A380", "A380", "SEE A", "Ausflug Ost", { ab: 2 }),
      F("Propeller", "Propeller", "SEE E", "SEE E", { halte: ["Sprung Allmend"] })
    ]
  },
  {
    kap: "Die Grossen",
    name: "Seebach 14: Der grosse Tag",
    netz: "seebach",
    story:
      "Alles auf einmal: A380, Antonov, Linienflüge, Springer und der Helikopter. Zwei Schlepper, zwei Pisten, ein Tower – das ist die grosse Prüfung!",
    flugzeuge: [
      F("Riese", "A380", "SEE A", "Ausflug Ost"),
      F("Pilatus", "A320", "S100:4", "SEE D", { v: 400 }),
      F("Piccolo", "Propeller", "SEE E", "SEE E", { halte: ["Sprung Allmend"] }),
      F("Rega", "Helikopter", "SEE H", "Ausflug Süd", { ab: 1 }),
      F("Säntis", "A320", "SEE B", "Ausflug Ost", { ab: 3 }),
      F("Antonov", "Antonov", "S100:10", "SEE A", { v: 400, ab: 6 })
    ]
  }
];

/* Zuerst die Formen (Strecke, Kachel, Waben, src/levels/flug-formen.js), dann die bisherigen Karten Seebach und Genf–Bern */
export const LEVELS = [...FORM_LEVELS, ...KARTEN];
export const FORM_ANZAHL = FORM_LEVELS.length;

export function levelKey(i) {
  const lv = LEVELS[i];
  if (lv.form) {
    const txt = JSON.stringify(["f1", lv.form, lv.kacheln || lv.abschnitte, lv.flughaefen || null, lv.flugzeuge]);
    let h = 5381;
    for (let k = 0; k < txt.length; k++) h = ((h * 33) ^ txt.charCodeAt(k)) >>> 0;
    return h.toString(36);
  }
  const net = NETZE[lv.netz];
  const txt = JSON.stringify(["v1", net.wege, net.knoten || null, lv.flughaefen || null, lv.flugzeuge]);
  let h = 5381;
  for (let k = 0; k < txt.length; k++) h = ((h * 33) ^ txt.charCodeAt(k)) >>> 0;
  return h.toString(36);
}
/* Level mit Netz, Flughäfen (Schlepper aus dem Level), Musterlösung und Wunschzeiten */
export function levelOf(i) {
  const lv = LEVELS[i];
  const sol = LOESUNGEN[lv.name];
  const ok = sol && sol.key === levelKey(i);
  if (lv.form) {
    const L = formLevel(lv);
    return {
      ...L,
      start: 480,
      netzName: lv.name,
      loesung: ok ? sol.replay : null,
      flugzeuge: L.flugzeuge.map((f, k) => ({ ...f, wunsch: (ok && sol.wunsch[k]) || f.wunsch || 90 }))
    };
  }
  const net = NETZE[lv.netz];
  const fhs = JSON.parse(JSON.stringify(net.flughaefen));
  for (const [k, v] of Object.entries(lv.flughaefen || {})) Object.assign(fhs[k], v);
  return {
    ...net,
    ...lv,
    wege: JSON.parse(JSON.stringify(net.wege)),
    flughaefen: fhs,
    start: 480,
    netzName: net.name,
    loesung: ok ? sol.replay : null,
    flugzeuge: lv.flugzeuge.map((f, k) => ({ ...f, wunsch: (ok && sol.wunsch[k]) || f.wunsch || 90 }))
  };
}
export { NETZE };
