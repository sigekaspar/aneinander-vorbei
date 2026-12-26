/* Spielmotor «Kachelwelt» (aus Version 2 und 4, unverändert) */
const TILE = 150,
  GAP = 2,
  STEP = 0.05;
import * as FUSS from "./welt-fuss.js";
const STREETS = {
  hauptstrasse: { n: "Hauptstrasse", w: 70, v: 60, c: 1 },
  dorfstrasse: { n: "Dorfstrasse", w: 65, v: 50, c: 1 },
  quartierstrasse: { n: "Quartierstrasse", w: 50, v: 30, c: 0 },
  gasse: { n: "Gasse", w: 35, v: 30, c: 0 },
  kiesweg: { n: "Kiesweg", w: 30, v: 20, c: 0 },
  brücke: { n: "Brücke", w: 40, v: 30, c: 0, bridge: 1 },
  /* dreispurig: zwei Spuren in eine Richtung (zwei=…), eine zurück */
  autostrasse: { n: "Autostrasse", w: 100, v: 80, c: 1, drei: 1 }
};
/* Nur auf Stadtkarten: nicht aufzählbar, damit die Baukästen diese Arten nicht zur Auswahl anbieten */
const nurStadt = (o, neu) => Object.entries(neu).forEach(([k, value]) => Object.defineProperty(o, k, { value }));
/* nur für Velos und Leute zu Fuss (Zeile «fussweg:»). Auf dem Fussweg wird das Velo geschoben. */
nurStadt(STREETS, { veloweg: { n: "Veloweg", w: 24, v: 20, c: 0, weg: 1 }, fussweg: { n: "Fussweg", w: 20, v: 10, c: 0, weg: 1 } });
const VT = {
  velo: { n: "Velo", W: 7, L: 21, max: 2, rv: 1, wege: 1 },
  töff: { n: "Töff", W: 9, L: 24, max: 5, rv: 2 },
  pizza: { n: "Pizzakurier", W: 9, L: 26, max: 5, rv: 2 },
  auto: { n: "Auto", W: 21, L: 52, max: 6, rv: 3 },
  polizei: { n: "Polizei", W: 21, L: 52, max: 6, rv: 3, bus: 1, blau: 1 },
  ambulanz: { n: "Ambulanz", W: 24, L: 62, max: 6, rv: 2, bus: 1, blau: 1 },
  feuerwehr: { n: "Feuerwehr", W: 29, L: 100, max: 6, rv: 2, bus: 1, blau: 1 },
  neunplätzer: { n: "Neunplätzer", W: 22, L: 58, max: 6, rv: 3 },
  kleinbus: { n: "Kleinbus", W: 24, L: 62, max: 6, rv: 2, bus: 1 },
  bus: { n: "Bus", W: 29, L: 115, max: 6, rv: 2, bus: 1 },
  lastwagen: { n: "Lastwagen", W: 29, L: 115, max: 6, rv: 2 },
  gelenkbus: { n: "Gelenkbus", W: 29, L: 207, max: 6, rv: 2, bus: 1 },
  tram: { n: "Tram", W: 27, L: 345, max: 3, fixed: 3, rev: 1, bus: 1 },
  zug: { n: "Zug", W: 34, L: 290, max: 6, rail: 1 },
  /* Alle Welten (16.12.2026): Flugzeug rollt auf der Piste wie ein Zug auf dem Gleis (Fahrplan, Übergang mit Schranke) */
  flugzeug: { n: "Flugzeug", W: 40, L: 120, max: 6, rail: 1, flug: 1 },
  /* Alles zusammen (16.12.2026): Schiff selbst steuern, auf dem Wasser und unter den Klappbrücken durch */
  schiff: { n: "Schiff", W: 40, L: 110, max: 2, rail: 1, wasser: 1 }
};
/* Wer zu Fuss geht (Stadtkarten, 26.12.2026): auf Wegen, neben der Strasse und quer darüber */
nurStadt(VT, { person: { n: "Zu Fuss", W: 6, L: 8, max: 1, rv: 1, wege: 1, fuss: 1, kmh: 5 } });
const ZUG_NETZ_L = 220; /* selbst gesteuerter Zug: passt auf zwei Kacheln Perron */
/* Selbst gesteuerte Züge, Schiffe und Flugzeuge fahren auf ihrem eigenen Netz (Gleis, Wasser, Piste), nicht auf der Strasse */
const NETZ_NAME = { zug: "Gleis", flugzeug: "Piste", schiff: "Wasser" };
const TRAIN_V = 6;
const VALIAS = {
  toeff: "töff",
  neunplaetzer: "neunplätzer",
  van: "neunplätzer",
  minibus: "kleinbus",
  motorrad: "töff",
  lkw: "lastwagen",
  fahrrad: "velo",
  fussgänger: "person",
  fussgängerin: "person",
  pizzakurier: "pizza",
  lieferdienst: "pizza",
  krankenwagen: "ambulanz",
  sanität: "ambulanz",
  feuerwehrauto: "feuerwehr"
};
/* Masse in mm (1 Einheit = 1 mm auf der gedruckten Kachel). Eine Quelle für das Spiel und die Druckvorlagen
   (tools/masse.mjs gibt sie an tools/leerkachel.py weiter). */
const MASSE = {
  KACHEL: TILE,
  FELD: 30,
  BUS: 32 /* Busspur neben der Strasse */,
  VELO: 14 /* Veloweg */,
  AUSWEICH: 30 /* Ausweichstelle */,
  INSEL: 12,
  ENG: 20 /* Einengung */,
  WASSER: 80,
  GLEIS: 16.5 /* Spurweite */,
  WENDE_R: 38
};
const BUSW = MASSE.BUS,
  VELOW = MASSE.VELO;
/* Seitenspur: Busspur (32 mm, Bus, Tram, Blaulicht) oder Veloweg (14 mm, nur Velos, die ihn von selbst nehmen) */
const sideW = t => (t.velo ? VELOW : BUSW);
/* Kacheln haben die Seiten N E S W. Waben («form: wabe», Spitze oben) haben sechs Seiten, im Uhrzeigersinn:
   A oben rechts, B rechts, C unten rechts, D unten links, F links, G oben links (E ist schon Osten).
   DIR = Schritt zur Nachbarkachel; Waben zählen axial: x läuft nach rechts, y nach unten rechts, dazu WABEN_X, damit x nie negativ ist. */
const DIR = {
    N: [0, -1],
    E: [1, 0],
    S: [0, 1],
    W: [-1, 0],
    A: [1, -1],
    B: [1, 0],
    C: [0, 1],
    D: [-1, 1],
    F: [-1, 0],
    G: [0, -1]
  },
  OPP = { N: "S", S: "N", E: "W", W: "E", A: "D", D: "A", B: "F", F: "B", C: "G", G: "C" };
const RIGHTOF = { N: "E", E: "S", S: "W", W: "N", A: "B", B: "C", C: "D", D: "F", F: "G", G: "A" },
  LEFTOF = { N: "W", W: "S", S: "E", E: "N", A: "G", G: "F", F: "D", D: "C", C: "B", B: "A" };
const SIDE_DE = {
  N: "oben",
  E: "rechts",
  S: "unten",
  W: "links",
  A: "oben rechts",
  B: "rechts",
  C: "unten rechts",
  D: "unten links",
  F: "links",
  G: "oben links"
};
const W32 = Math.sqrt(3) / 2;
/* Richtung auf der Karte (Einheitsvektor) */
const UV = {
  N: DIR.N,
  E: DIR.E,
  S: DIR.S,
  W: DIR.W,
  A: [0.5, -W32],
  B: [1, 0],
  C: [0.5, W32],
  D: [-0.5, W32],
  F: [-1, 0],
  G: [-0.5, -W32]
};
const WABEN_X = 45,
  WABE_H = TILE * W32 /* Zeilenabstand */,
  WABE_R = TILE / Math.sqrt(3) /* Mitte bis Spitze */;
/* Alle Seiten einer Kachel dieser Welt */
const seiten = W => (W.wabe ? ["A", "B", "C", "D", "F", "G"] : ["N", "E", "S", "W"]);
/* Liegt die Stelle ausserhalb der Karte? */
const spalte = (x, y) => x + Math.floor(y / 2) - WABEN_X;
function draussen(W, x, y) {
  const c = W.wabe ? spalte(x, y) : x;
  return c < 0 || y < 0 || c >= W.cols || y >= W.rows;
}
/* Grösse der Karte in mm */
const kartenMass = W => (W.wabe ? [(W.cols + 0.5) * TILE, (W.rows - 1) * WABE_H + 2 * WABE_R] : [W.cols * TILE, W.rows * TILE]);
/* Kommt «entry» für jemanden, der Richtung md fährt, von rechts? Biegt man mit «exit» links ab? (Waben: zwei Seiten rechts, zwei links) */
const vonRechts = (md, entry) => RIGHTOF[md] === entry || (md in WABENSEITE && RIGHTOF[RIGHTOF[md]] === entry);
const nachLinks = (md, exit) => LEFTOF[md] === exit || (md in WABENSEITE && LEFTOF[LEFTOF[md]] === exit);
const WABENSEITE = { A: 1, B: 1, C: 1, D: 1, F: 1, G: 1 };
const moveDir = entry => OPP[entry]; // kommt von Seite "entry", fährt Richtung OPP
/* Alle Kombinationen der Möglichkeiten nacheinander erzeugen (nicht alle auf einmal: bei vielen Fahrzeugen wären es Milliarden).
   Gleiche Reihenfolge wie vorher: das erste Fahrzeug wechselt am langsamsten. */
function* combosOf(opts) {
  const n = opts.length,
    k = new Array(n).fill(0);
  if (opts.some(l => !l.length)) return;
  while (true) {
    yield opts.map((l, i) => l[k[i]]);
    let i = n - 1;
    while (i >= 0 && ++k[i] >= opts[i].length) k[i--] = 0;
    if (i < 0) return;
  }
}
/* 24-Stunden-Zeit: Beim Einlesen eines Levels gelten Zeiten, die mehr als 3 Stunden vor dem Start liegen, als nach Mitternacht
   (Start 22:30, Frist 0:15 = 24:15). REF ist nur während des Einlesens gesetzt. */
let REF = null;
function parseTime(s) {
  const m = String(s).match(/(\d{1,2})[:.](\d{2})/);
  if (!m || +m[1] > 24 || +m[2] > 59) return null;
  const t = +m[1] * 60 + +m[2];
  return REF != null && t < REF - 180 ? t + 1440 : t;
}
function timeAfter(t, ref) {
  return t != null && ref != null && t < ref - 180 ? t + 1440 : t;
}
/* Kachelname wie in Excel: Spalte als Buchstabe, Zeile als Zahl (A1 = oben links) */
/* Zufahrt eines Parkplatzes: erste angegebene Richtung mit Strasse, sonst irgendeine Nachbarstrasse */
function lotRoadW(W, t) {
  const road = dd => {
    const u = W.tiles[t.x + DIR[dd][0] + "," + (t.y + DIR[dd][1])];
    return u && u.type === "strasse";
  };
  const z = t.zuf ? t.zuf.split("") : [];
  return z.find(road) || (z.length ? null : (W.wabe ? seiten(W) : ["S", "N", "E", "W"]).find(road)) || null;
}
/* Parkplatz (eine Kachel) oder Busbahnhof (zwei Kacheln nebeneinander, entlang der Strasse) */
const isLot = t => !!t && (t.type === "parkplatz" || t.type === "busbahnhof");
const BB_FZ = ["bus", "gelenkbus", "kleinbus"];
/* Busbahnhof: die zweite Kachel liegt neben der ersten, quer zur Zufahrt. Schlüssel = die Kachel oben bzw. links. */
function bbPartner(W, t) {
  if (!t || t.type !== "busbahnhof") return null;
  const d = lotRoadW(W, t) || "S",
    side = d === "N" || d === "S" ? ["W", "E"] : ["N", "S"];
  for (const s2 of side) {
    const u = W.tiles[t.x + DIR[s2][0] + "," + (t.y + DIR[s2][1])];
    if (u && u.type === "busbahnhof") return u;
  }
  return null;
}
function lotKeyOf(W, t) {
  if (!isLot(t)) return null;
  if (t.type === "parkplatz") return t.x + "," + t.y;
  const u = bbPartner(W, t),
    m = !u || t.x < u.x || t.y < u.y ? t : u;
  return m.x + "," + m.y;
}
/* Wegpunkt «über D4»: Die Linie (oder das Fahrzeug) fährt über diese Kachel, ohne dort zu halten.
   So legen die Kinder im Baukasten selbst fest, welche Strassen der Bus nimmt (Rückmeldung 11.12.2026). */
function viaKachel(n) {
  const m = /^über\s+([A-Za-z]+)\s*(\d+)$/.exec(String(n || "").trim());
  if (!m) return null;
  let x = 0;
  for (const c of m[1].toUpperCase()) x = x * 26 + (c.charCodeAt(0) - 64);
  return { x: x - 1, y: +m[2] - 1 };
}
function placeOrVia(W, n) {
  if (W.places[n]) return W.places[n];
  const k = viaKachel(n);
  if (!k || !roadTile(W, k.x, k.y)) return null;
  return { name: String(n).trim(), x: k.x, y: k.y, kind: "via" };
}
function kachelName(x, y) {
  let c = "",
    n = x;
  do {
    c = String.fromCharCode(65 + (n % 26)) + c;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return c + (y + 1);
}
function fmtTime(m) {
  m = ((Math.round(m) % 1440) + 1440) % 1440;
  return Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
}
const streetKey = s => {
  s = (s || "").toLowerCase().replace("bruecke", "brücke");
  return STREETS[s] ? s : null;
};

/* ---------- Text einlesen ---------- */
function parseWorld(txt) {
  const sm = String(txt || "").match(/^start\s*:\s*(\d{1,2}[:.]\d{2})/m);
  REF = null;
  REF = sm ? parseTime(sm[1]) : null;
  try {
    return parseWorld0(txt);
  } finally {
    REF = null;
  }
}
function parseWorld0(txt) {
  const W = {
    name: "Eigene Welt",
    start: 450,
    story: "",
    outro: "",
    hint: "",
    cols: 6,
    rows: 4,
    tiles: {},
    ebenen: { tief: {}, unten: {}, oben: {}, luft: {} },
    places: {},
    lines: {},
    vehicles: [],
    trains: [],
    trainsRaw: [],
    trafficRaw: [],
    blocks: [],
    dynRaw: [],
    dyn: [],
    wall: null,
    errors: []
  };
  const err = (i, t) => W.errors.push(`Zeile ${i + 1}: ${t}`);
  /* alles, was keine Seite ist (Waben haben andere Buchstaben) */
  let NICHT = /[^NESW]/g;
  txt.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.replace(/#.*$/, "").trim();
    if (!line) return;
    const m = line.match(/^([a-zäöüA-ZÄÖÜ]+)\s*:\s*(.*)$/);
    if (!m) {
      err(i, "nicht verstanden");
      return;
    }
    /* Ebenen (Reale Welt, 25.12.2026): «tief:», «unten:», «oben:», «luft:» vor einer Kachel legt sie unter bzw. über die normale Kachel
       (Bahntunnel, Autobahnbrücke, Flugweg). Auf verschiedenen Ebenen berührt man sich nicht. */
    const key0 = m[1].toLowerCase(),
      eb = EBENEN.includes(key0) ? key0 : null,
      key = eb ? "kachel" : key0,
      put = t => {
        if (eb) t.eb = eb;
        if (W.wabe) t.wabe = true;
        (eb ? W.ebenen[eb] : W.tiles)[t.x + "," + t.y] = t;
      },
      val = m[2].trim(),
      p = val.split(/\s+/);
    if (key === "name") W.name = val;
    else if (key === "kennung") W.kid = val; /* feste Kennung einer eigenen Karte (Abgleich zwischen Geräten) */
    else if (key === "stufe") W.stufe = val;
    else if (key === "kapitel") W.kapitel = val;
    else if (key === "geschichte") W.story = val;
    else if (key === "ende") W.outro = val;
    /* gebiet: Name x y → grosse Beschriftung in der Übersicht (herausgezoomt) */
    else if (key === "gebiet") {
      const q = val.match(/^(.*\S)\s+([\d.]+)\s+([\d.]+)$/);
      if (!q) return err(i, "gebiet: Name x y");
      (W.gebiete = W.gebiete || []).push({ name: q[1], x: +q[2], y: +q[3] });
    }
    /* strassenname: Name x y EW|NS → kleine Schrift auf der Strasse (Mitte in Kacheln) */
    else if (key === "strassenname") {
      const q = val.match(/^(.*\S)\s+([\d.]+)\s+([\d.]+)\s+(EW|NS)$/);
      if (!q) return err(i, "strassenname: Name x y EW oder NS");
      (W.strassennamen = W.strassennamen || []).push({ name: q[1], x: +q[2], y: +q[3], ns: q[4] === "NS" });
    }
    /* wahrzeichen: Name x y schloss|kirche|bahnhof|schleuse EW|NS [Länge] → eigenes Gebäude in der 3D-Welt (Mitte in Kacheln) */
    else if (key === "wahrzeichen") {
      const q = val.match(/^(.*\S)\s+([\d.]+)\s+([\d.]+)\s+(schloss|kirche|bahnhof|schleuse)\s+(EW|NS)(?:\s+(\d+))?$/);
      if (!q) return err(i, "wahrzeichen: Name x y Art EW oder NS");
      (W.wahrzeichen = W.wahrzeichen || []).push({ name: q[1], x: +q[2], y: +q[3], art: q[4], ns: q[5] === "NS", lang: +q[6] || 1 });
    }
    /* massstab: 25 → Meter pro Kachel (Quartierplan: Häuser in echter Grösse) */
    else if (key === "massstab") W.massstab = +val || null;
    /* streifen: x y → gemalter Zebrastreifen auf einer geraden Strasse (mit Leuten darauf: fussgänger) */
    else if (key === "streifen") (W.zebras = W.zebras || []).push([+p[0], +p[1]]);
    /* fussweg: x y NES [velo] → Weg neben den Strassen, nur gezeichnet */
    else if (key === "fussweg") (W.wege = W.wege || {})[+p[0] + "," + +p[1]] = { arms: (p[2] || "").replace(NICHT, "").split(""), velo: p[3] === "velo" };
    /* haeuser: y 00a3… → zwei Hex-Zeichen pro Kachel: je 2 Bit für die Viertel oben links, oben rechts, unten links, unten rechts
       (0 kein Haus, 1 eines, 2 mehrere, 3 grosses Gebäude) */
    else if (key === "haeuser") {
      if (!(+p[0] >= 0) || !/^([0-9a-f]{2})*$/i.test(p[1] || "")) return err(i, "haeuser: Zeile und zwei Hex-Zeichen pro Kachel");
      (p[1].match(/../g) || []).forEach((h, x) => h !== "00" && ((W.haeuser = W.haeuser || {})[x + "," + +p[0]] = parseInt(h, 16)));
    } else if (key === "hinweis") W.hint = val;
    /* Auftrag (Spielmodus Aufträge): auftrag: pizza | 7:40 | Pizzeria → Sternwarte | 8:20 | Text */
    else if (key === "auftrag") {
      const q = val.split("|").map(s => s.trim()),
        ft = (q[2] || "").split("→").map(s => s.trim()),
        typ = { pizza: "pizza", taxi: "taxi", fahrgast: "taxi", paket: "paket" }[(q[0] || "").toLowerCase()];
      if (!typ || parseTime(q[1]) == null || ft.length !== 2 || !ft[0] || !ft[1] || parseTime(q[3]) == null)
        err(i, "auftrag: pizza | 7:40 | Pizzeria → Kino | 8:20 | Text");
      else (W.jobs = W.jobs || []).push([typ, q[1], ft[0], ft[1], q[3], q.slice(4).join(" | ")]);
    } else if (key === "feierabend") {
      if (parseTime(val) == null) err(i, "Zeit wie 9:00 schreiben");
      else W.feierabend = val;
    } else if (key === "bild") {
      W.pics = W.pics || [];
      const x = +p[1],
        y = +p[2];
      if (!p[0] || !isFinite(x) || !isFinite(y)) err(i, "bild: name x y");
      else W.pics.push({ id: p[0], x, y, s: +p[3] || 1, name: (p[4] || "").replace(/_/g, " ") });
    }
    /* eingescannte Bilder als Aussehen: aussehen: Person | bild | vorne (Grad im Bild), ortbild: Ort | bild */
    else if (key === "aussehen") {
      const q = val.split("|").map(s => s.trim());
      if (!q[0] || !q[1]) err(i, "aussehen: Person | bild | vorne");
      else (W.looks = W.looks || {})[q[0]] = { id: q[1], deg: +q[2] || 0 };
    } else if (key === "ortbild") {
      const q = val.split("|").map(s => s.trim());
      if (!q[0] || !q[1]) err(i, "ortbild: Ort | bild");
      else (W.ortLooks = W.ortLooks || {})[q[0]] = q[1];
    } else if (key === "bilddaten") {
      W.bilder = W.bilder || {};
      if (/^data:image\//.test(p[1] || "")) W.bilder[p[0]] = p[1];
    } else if (key === "start") {
      const t = parseTime(val);
      if (t == null) err(i, "Zeit wie 7:30 schreiben");
      else W.start = t;
    } else if (key === "karte") {
      /* bis 48 × 36 Kacheln (grosse Karte «Alles zusammen»; vorher 20 × 14, Hafenstadt 22 × 15 wurde abgeschnitten) */
      /* seit der Realen Welt (Bern–Brig) bis 48 × 72, Stadtplan Thun bis 60 × 100 */
      W.cols = Math.max(1, Math.min(60, +p[0] || 6));
      W.rows = Math.max(1, Math.min(100, +p[1] || 4));
      W.offen = p[2] === "offen"; /* eigene Karten «Zu Fuss»: Eine Strasse, die auf ein leeres Feld zeigt, führt aus der Karte hinaus */
    } else if (key === "form") {
      /* «form: wabe» (vor «karte:»): sechseckige Kacheln, Seiten A B C D F G */
      W.wabe = /^wabe/i.test(val.trim());
      if (W.wabe) NICHT = /[^ABCDFG]/g;
    } else if (key === "kachel") {
      const x = +p[0],
        y = +p[1];
      let art = (p[2] || "").toLowerCase();
      if (!(x >= 0 && y >= 0)) {
        err(i, "Kachel braucht x und y");
        return;
      }
      /* Fernkachel (Alles zusammen, 17.12.2026): «Fern Gleis EW km=40» oder «Fern Luft EW km=200» – eine Kachel steht für eine lange Strecke.
         Darauf fährt ein Zug pro Runde bis 2 Kacheln, ein Flugzeug bis 4 Kacheln (sonst 1 Kachel ≈ 1 Runde). */
      if (art === "fern") {
        const km = p.find(o => /^km=/i.test(o));
        (W._fern = W._fern || []).push({ x, y, eb, km: km ? +km.split("=")[1] || null : null, line: i });
        p.splice(2, 1);
        art = (p[2] || "").toLowerCase();
        if (art !== "gleis" && art !== "luft") {
          err(i, "Fernkacheln gibt es nur für Gleis und Luft, z. B. «Fern Gleis EW km=40»");
          return;
        }
      }
      if (art === "schleuse") {
        /* Schleuse (Alles zusammen): Kammer auf einer geraden Wasser-Kachel. oben=N heisst: Norden ist das obere Wasser.
           stand=oben|unten: Wasserstand in der Kammer am Anfang. Ein Schiff fährt nur hinein/hinaus, wenn der Stand zu seiner Seite passt. */
        const q = (p[3] || "NS").toUpperCase().replace(NICHT, ""),
          axis = /^(EW|WE)$/.test(q) ? "EW" : "NS",
          t = { x, y, type: "wasser", axis, schleuse: "Schleuse", oben: axis === "NS" ? "N" : "W", stand: "unten" };
        p.slice(4).forEach(o => {
          const [a, b] = o.split("=");
          if (a === "oben" && /^[NESW]$/i.test(b || "")) t.oben = b.toUpperCase();
          if (a === "stand") t.stand = /^oben$/i.test(b || "") ? "oben" : "unten";
          if (a === "name") t.schleuse = (b || "Schleuse").replace(/_/g, " ");
        });
        if (!axis.includes(t.oben) && !(axis === "EW" && "EW".includes(t.oben))) t.oben = axis[0];
        put(t);
        return;
      }
      if (art === "see") {
        /* See: offenes Wasser in alle Richtungen; «See hafen=Spiez» ist eine Schiffstation. Auf dem offenen See fährt ein Schiff bis 1 Kachel pro Runde. */
        const h = p.find(o => /^hafen=/i.test(o));
        put({ x, y, type: "wasser", axis: seiten(W).join(""), see: true, station: h ? h.split("=")[1].replace(/_/g, " ") : null, fern: !h });
        return;
      }
      if (art === "wasser") {
        const q = (p[3] || "NS").toUpperCase().replace(NICHT, "");
        let axis = "NS";
        if (/^(EW|WE)$/.test(q)) axis = "EW";
        else if (W.wabe) axis = q.length === 2 ? q : "AD";
        else if (q.length === 2 && /[NS]/.test(q) && /[EW]/.test(q)) axis = q.match(/[NS]/)[0] + q.match(/[EW]/)[0];
        const w = { x, y, type: "wasser", axis };
        p.slice(4).forEach(o => {
          const [a, b] = o.split("=");
          /* hafen=Name: Schiffstation; zufluss=N: hier mündet ein Bach von dieser Seite */
          if (a === "hafen") w.station = (b || "Hafen").replace(/_/g, " ");
          if (a === "zufluss") w.zufluss = (b || "").toUpperCase()[0];
        });
        put(w);
        return;
      }
      if (art === "parkplatz" || art === "busbahnhof") {
        const z = [...new Set((p[3] || "").toUpperCase().replace(NICHT, ""))].join("");
        put({ x, y, type: art, zuf: z || null });
        return;
      }
      if (art === "wiese" || art === "park" || art === "wald" || art === "berg" || art === "stadt") {
        put({ x, y, type: art });
        return;
      }
      if (art === "piste") {
        /* Piste (Alle Welten): gerade, wie ein Gleis für Flugzeuge; flughafen=Name ist der Halt am Terminal */
        const arms = (p[3] || "").toUpperCase().replace(NICHT, "");
        if (arms.length !== 2 || OPP[arms[0]] !== arms[1]) {
          err(i, "Piste braucht eine gerade Richtung: NS oder EW");
          return;
        }
        const t = { x, y, type: "gleis", piste: true, arms: arms.split(""), station: null };
        p.slice(4).forEach(o => {
          const [a, b] = o.split("=");
          if (/^flughafen$/i.test(a)) t.station = (b || "Flughafen").replace(/_/g, " ");
          /* Abzweig zum Rollweg: «Piste EW ausfahrt=S» */
          if (/^ausfahrt$/i.test(a))
            (b || "")
              .toUpperCase()
              .replace(NICHT, "")
              .split("")
              .forEach(d => !t.arms.includes(d) && t.arms.push(d));
        });
        if (t.arms.length > 2) t.ausfahrt = t.arms.slice(2);
        put(t);
        return;
      }
      if (art === "rollweg" || art === "vorfeld" || art === "gate" || art === "luft") {
        /* Flughafen und Luft (Alles zusammen, Wunsch 17.12.2026):
           Rollweg NE (2–4 Richtungen) · Vorfeld (offene Fläche, alle 4 Richtungen) · Gate S name=A1 (Standplatz, eine Zufahrt)
           Luft EW abschnitt=L1 unten=stadt (Flugabschnitt: in jedem Abschnitt nur ein Flugzeug; darunter Landschaft) */
        const arms = (p[3] && !p[3].includes("=") ? p[3] : art === "vorfeld" ? seiten(W).join("") : "")
          .toUpperCase()
          .replace(NICHT, "");
        const n = art === "gate" ? 1 : 2;
        if (arms.length < n || (art === "gate" && arms.length !== 1) || (art === "luft" && arms.length > seiten(W).length) || new Set(arms).size !== arms.length) {
          err(
            i,
            art === "gate"
              ? "Gate braucht eine Zufahrt, z. B. «Gate S name=A1»"
              : art === "luft"
                ? "Luft braucht zwei Richtungen, z. B. «Luft EW abschnitt=L1»"
                : "Rollweg braucht 2 bis 4 Richtungen, z. B. «Rollweg NE»"
          );
          return;
        }
        const t = { x, y, type: "gleis", fk: art, arms: arms.split(""), station: null };
        p.slice(3).forEach(o => {
          const [a, b] = o.split("=");
          if (b == null) return;
          if (/^name$/i.test(a)) t.station = b.replace(/_/g, " ");
          if (/^abschnitt$/i.test(a)) t.abschnitt = b.replace(/_/g, " ");
          if (/^unten$/i.test(a)) t.unten = b.toLowerCase();
        });
        if (art === "gate" && !t.station) t.station = "Gate";
        put(t);
        return;
      }
      if (art === "gleis") {
        const arms = (p[3] || "").toUpperCase().replace(NICHT, "");
        if (arms.length !== 2 || arms[0] === arms[1]) {
          err(i, "Gleis braucht zwei Richtungen, z.B. NS oder ES");
          return;
        }
        const t = { x, y, type: "gleis", arms: arms.split(""), station: null };
        p.slice(4).forEach(o => {
          const [a, b] = o.split("=");
          if (a === "bahnhof") t.station = (b || "Bahnhof").replace(/_/g, " ");
          if (/^br(ü|ue)cke$/i.test(a)) t.bridge = true;
          /* offene Strecke zwischen den Bahnhöfen: gleiche Regel wie eine Fernkachel (bis 2 Kacheln pro Runde), normal gezeichnet */
          if (/^schnell$/i.test(a)) t.fern = t.schnell = true;
          /* Weiche (Alles zusammen): «Gleis NS weiche=W1 abzweig=NE» – gerade N–S, dazu der Bogen von der Spitze N nach E */
          if (a === "weiche") t.weiche = b || "W";
          if (a === "abzweig")
            t.zweig = (b || "")
              .toUpperCase()
              .replace(NICHT, "")
              .split("");
        });
        if (t.weiche) {
          const z = t.zweig || [],
            spitze = z.find(d => t.arms.includes(d)),
            ast = z.find(d => !t.arms.includes(d));
          if (OPP[t.arms[0]] !== t.arms[1] || z.length !== 2 || !spitze || !ast) {
            err(i, "Weiche: gerades Gleis und abzweig=…, z. B. «Gleis NS weiche=W1 abzweig=NE»");
            return;
          }
          t.spitze = spitze;
          t.ast = ast;
          t.arms = [...t.arms, ast];
        }
        if (t.bridge && OPP[t.arms[0]] !== t.arms[1]) {
          err(i, "Eine Eisenbahnbrücke braucht ein gerades Gleis");
          t.bridge = false;
        }
        put(t);
        return;
      }
      const k = streetKey(art);
      if (!k) {
        err(i, `Strassenart „${p[2]}“ gibt es nicht`);
        return;
      }
      const arms = (p[3] || "").toUpperCase().replace(NICHT, "");
      if (!arms.length) {
        err(i, "Arme angeben, z.B. WE oder NESW");
        return;
      }
      const t = {
        x,
        y,
        type: "strasse",
        kind: k,
        arms: [...new Set(arms.split(""))],
        signs: {},
        regel: "rechts",
        prio: null,
        bay: null,
        to: null
      };
      p.slice(4).forEach(o => {
        const [a, b] = o.split("=");
        const v = (b || "").toUpperCase();
        if (a === "stop")
          v.replace(NICHT, "")
            .split("")
            .forEach(d => (t.signs[d] = "stop"));
        else if (a === "vortritt") {
          t.prio = v.replace(NICHT, "").split("");
        } else if (a === "regel") t.regel = (b || "").toLowerCase() === "frei" ? "frei" : "rechts";
        /* Quartierplan (Reale Welt 4): tempo=30, einbahn=N (nur in diese Richtung hinaus), velostreifen=EW (gemalt, an diesen Seiten),
           pfeile=L,G (Abbiegespuren einer dreispurigen Strasse: linke, rechte Spur) */
        else if (a === "tempo") t.tempo = +b || null;
        else if (a === "einbahn") {
          const d = v.replace(NICHT, "")[0];
          if (t.arms.length === 2 && t.arms.includes(d)) t.einbahn = d;
          else err(i, "einbahn=… braucht eine Kachel mit zwei Armen und einen davon als Ausfahrt");
        } else if (a === "velostreifen") t.velostreifen = v.replace(NICHT, "").split("");
        else if (a === "pfeile") t.pfeile = v.split(",").concat("G").slice(0, 2);
        else if (a === "ausweichstelle") t.bay = v.replace(NICHT, "")[0] || "S";
        else if (a === "insel") t.insel = true;
        else if (a === "tunnel") t.tunnel = true;
        else if (a === "kreisel") t.kreisel = true;
        else if (a === "busspur") t.bus = v.replace(NICHT, "")[0] || "S";
        else if (a === "veloweg") {
          t.bus = v.replace(NICHT, "")[0] || "S";
          t.velo = true;
        } else if (a === "engstelle") t.eng = v.replace(NICHT, "")[0] || "S";
        else if (a === "zwei") t.zwei = v.replace(NICHT, "")[0] || null;
        else if (a === "bis") {
          const k2 = streetKey(b);
          if (k2) t.to = k2;
          else err(i, `Strassenart „${b}“ gibt es nicht`);
        } else if (a === "quer") {
          const k2 = streetKey(b);
          if (!k2) err(i, `Strassenart „${b}“ gibt es nicht`);
          else if (t.arms.length < 3) err(i, "quer=… gibt es nur bei Einmündungen und Kreuzungen");
          else if (k2 !== t.kind) t.quer = k2;
        } else if (a === "bahn" || a === "piste") {
          const ax = W.wabe ? (OPP[v[0]] === v[1] ? v : null) : /NS/.test(v) ? "NS" : /EW|WE/.test(v) ? "EW" : null;
          if (!ax) {
            err(i, `${a}=NS oder ${a}=EW`);
            return;
          }
          const ok = t.arms.length === 2 && OPP[t.arms[0]] === t.arms[1] && !ax.includes(t.arms[0]);
          if (!ok) {
            err(
              i,
              a === "piste"
                ? "Ein Pistenübergang braucht eine gerade Strasse quer zur Piste"
                : "Ein Bahnübergang braucht eine gerade Strasse quer zum Gleis"
            );
            return;
          }
          t.rail = ax;
          if (a === "piste") t.piste = true;
        }
      });
      if (t.quer && !t.prio && !Object.keys(t.signs).length) {
        const wd = d => STREETS[armKind(t, d)].w,
          mx = Math.max(...t.arms.map(wd));
        if (t.arms.some(d => wd(d) < mx)) {
          t.prio = t.arms.filter(d => wd(d) === mx);
          t.prioAuto = true;
        }
      }
      if (t.prio)
        t.arms.forEach(d => {
          if (!t.prio.includes(d) && !t.signs[d]) t.signs[d] = "kein";
        });
      put(t);
    } else if (key === "ort") {
      const name = p.slice(0, p.length - 3).join(" ") || p[0],
        x = +p[p.length - 3],
        y = +p[p.length - 2],
        side = (p[p.length - 1] || "S").toUpperCase();
      if (!(x >= 0 && y >= 0)) {
        err(i, "ort: Name x y Seite");
        return;
      }
      W.places[name] = { name, x, y, side: seiten(W).includes(side) ? side : W.wabe ? "C" : "S", kind: "ort" };
    } else if (key === "haltestelle") {
      const x = +p[p.length - 2],
        y = +p[p.length - 1],
        line = p[p.length - 3],
        name = p.slice(0, p.length - 3).join(" ");
      if (!(x >= 0 && y >= 0) || !name) {
        err(i, "haltestelle: Name Linie x y");
        return;
      }
      W.places[name] = { name, x, y, line, kind: "halt" };
    } else if (key === "linie") {
      const q = val.split("|").map(s => s.trim());
      W.lines[q[0]] = (q[1] || "")
        .split(",")
        .map(s => s.trim())
        .filter(Boolean);
    } else if (key === "fahrzeug") {
      const q = val.split("|").map(s => s.trim()),
        words = (q[0] || "").split(/\s+/),
        k0 = (words[0] || "").toLowerCase(),
        k = VALIAS[k0] || k0,
        t = VT[k];
      if (!t) {
        err(i, `Fahrzeug „${words[0]}“ gibt es nicht`);
        return;
      }
      if (t.rail) {
        /* selbst gesteuert: «fahrzeug: Zug S1 | Mia | 2 0 → 0 5 | 7:48 | Text» – Weg als Kacheln auf dem eigenen Netz */
        /* «halt 8 3»: dort hält der Zug eine Runde (Bahnhof unterwegs) */
        const halte = [];
        const ends = (q[2] || "").split(/→|->/).map((s, k) => {
          let x = s.trim();
          if (/^halt\b/i.test(x)) {
            halte.push(k);
            x = x.replace(/^halt\s*/i, "");
          }
          return x.split(/[\s,]+/).map(Number);
        });
        if (ends.length < 2 || ends.some(e => e.length < 2 || !(e[0] >= 0 && e[1] >= 0))) {
          err(i, `${t.n}: Weg als Kacheln angeben, z. B. «fahrzeug: ${t.n} | Name | 2 0 → 0 5 | 7:48»`);
          return;
        }
        W.vehicles.push({
          t,
          key: k,
          line: null,
          netz: true,
          label: t.n + (words[1] ? " " + words.slice(1).join(" ") : ""),
          person: q[1] || "Person",
          from: ends[0].join(" "),
          to: ends[ends.length - 1].join(" "),
          ends,
          halte,
          via: [],
          deadline: q[3] ? parseTime(q[3]) : null,
          intent: q[4] || "",
          W: t.W,
          L: k === "zug" ? ZUG_NETZ_L : t.L
        });
        return;
      }
      const route = (q[2] || "")
        .split(/→|->/)
        .map(s => s.trim())
        .filter(Boolean);
      W.vehicles.push({
        t,
        key: k,
        /* «Fussgänger wandern»: das zweite Wort sagt, wie die Figur in 3D aussieht (AV.leute) */
        ...(t.fuss && words[1] ? { figur: words[1].toLowerCase() } : {}),
        line: (!t.fuss && words[1]) || null,
        label: t.n + (words[1] && !t.fuss ? " " + words[1] : ""),
        person: q[1] || "Person",
        from: route[0],
        to: route[route.length - 1] || route[0],
        via: route,
        deadline: q[3] ? parseTime(q[3]) : null,
        intent: q[4] || "",
        ...(/^ab\s/.test(q[5] || "") ? { ab: parseTime(q[5]) } : {}) /* «| ab 7:36»: kommt erst dann auf die Karte */,
        W: t.W,
        L: t.L
      });
    } else if (FUSS.ZEILEN.includes(key)) {
      /* Leute zu Fuss (Test, Dez. 2026): src/engine/welt-fuss.js */
      const f = FUSS.lies(W, key, val, parseTime);
      if (f) err(i, f);
    } else if (key === "fracht") {
      /* «fracht: Container Blau | Fritz → Sepp → Leo | Text»: wird von Fahrzeug zu Fahrzeug weitergegeben (Personen der Fahrzeuge).
         Wer später in der Kette ist, wartet am Start, bis der Vorgänger angekommen ist. Auch Reisende: «fracht: Reisende Frau Meier | …» */
      const q = val.split("|").map(s => s.trim()),
        kette = (q[1] || "")
          .split(/→|->/)
          .map(s => s.trim())
          .filter(Boolean);
      if (!q[0] || kette.length < 2) {
        err(i, "fracht: Container Blau | Fritz → Sepp → Leo (mindestens zwei Personen)");
        return;
      }
      const reise = /^(reisende?r?|passagier(in)?|gast)\b/i.test(q[0]);
      (W.fracht = W.fracht || []).push({ name: q[0], icon: reise ? "🧳" : "📦", reise, namen: kette, intent: q[2] || "", line: i });
    } else if (key === "verkehr") {
      const q = val.split("|").map(s => s.trim()),
        words = (q[0] || "").split(/\s+/),
        k0 = (words[0] || "").toLowerCase(),
        k = VALIAS[k0] || k0;
      if (!VT[k] || !NPC_OK.includes(k)) {
        err(i, `Verkehr: „${words[0]}“ geht nicht. Möglich: Velo, Töff, Auto, Neunplätzer, Kleinbus, Lastwagen, Bus, Pizzakurier`);
        return;
      }
      /* Weg: «A → B», über Stationen «A → B → C», Kartenrand als «x y», oder «zufällig» (von Rand zu Rand, jedes Mal anders) */
      const zufall = /^zuf(ä|ae)llig$/i.test((q[1] || "").trim());
      const pts = zufall
        ? []
        : (q[1] || "")
            .split(/→|->/)
            .map(s => s.trim())
            .filter(Boolean)
            .map(s => {
              const m2 = s.match(/^(\d+)\s+(\d+)$/);
              return m2 ? [+m2[1], +m2[2]] : s;
            });
      const from = parseTime(q[2] || "");
      if ((!zufall && pts.length < 2) || from == null) {
        err(i, "verkehr: Auto | 0 2 → 4 2 | 7:31 | alle 3 bis 7:45 (oder: immer, rund, halt 2; Weg «zufällig»)");
        return;
      }
      /* Zusätze: alle N (Abstand in Minuten), bis H:MM oder immer (immer wieder), rund (Rundkurs über die Stationen), halt N (Runden an jeder Station) */
      const o = q[3] || "",
        am = o.match(/alle\s+(\d+)/i),
        bm = o.match(/bis\s+(\d{1,2}[:.]\d{2})/i),
        immer = /\bimmer\b/i.test(o),
        rund = /\brund/i.test(o),
        hm = o.match(/halt\s+(\d+)/i);
      if (rund && pts.length < 2) {
        err(i, "Rundkurs braucht mindestens zwei Stationen, z. B. Bahnhof → Schule → Spital");
        return;
      }
      W.trafficRaw.push({
        key: k,
        nr: /bus|tram/.test(k) && words[1] ? words[1] : null /* Liniennummer: «verkehr: Bus 7 | …» */,
        pts,
        zufall,
        rund,
        halt: hm ? Math.min(9, +hm[1]) : rund ? 1 : 0,
        from,
        every: am ? Math.max(1, +am[1]) : 0,
        until: immer ? from + 1440 : bm ? parseTime(bm[1]) : am ? from + 30 : from,
        immer,
        line: i,
        raw: val
      });
    } else if (key === "fussgänger" || key === "fussganger" || key === "fels" || key === "schiff") {
      const art = key === "fels" ? "fels" : key === "schiff" ? "schiff" : "fuss",
        kv = {},
        nums = [];
      let t0 = null;
      val
        .replace(/→|->/g, " → ")
        .split(/\s+/)
        .forEach(q => {
          const m2 = q.match(/^(\w+)=(.*)$/);
          if (m2) kv[m2[1].toLowerCase()] = m2[2];
          else if (/^\d+:\d\d$/.test(q)) t0 = parseTime(q);
          else if (q !== "→" && q !== "" && isFinite(+q)) nums.push(+q);
        });
      if (t0 == null || nums.length < (art === "schiff" ? 4 : 2)) {
        err(
          i,
          art === "schiff"
            ? "schiff: x y → x y 7:34 [pause=5] (Anfang und Ende auf dem Wasser)"
            : `${key}: x y 7:32${art === "fuss" ? " [schritte=5] [pause=5]" : " [alle=12] [von=N]"}`
        );
        return;
      }
      W.dynRaw.push(
        art === "fuss"
          ? { art, x: nums[0], y: nums[1], t0, n: Math.max(2, +kv.schritte || 5), p: Math.max(1, +kv.pause || 5) }
          : art === "fels"
            ? { art, x: nums[0], y: nums[1], t0, every: Math.max(5, +kv.alle || 12), von: (kv.von || "").toUpperCase()[0] || null }
            : { art, a: [nums[0], nums[1]], b: [nums[2], nums[3]], t0, p: Math.max(1, +kv.pause || 5) }
      );
    } else if (key === "ampel") {
      /* ampel: x y 7:30 rot=3 grün=3 → ab dieser Zeit abwechselnd rot und grün für beide Richtungen einer geraden Strasse */
      const kv = Object.fromEntries(p.slice(3).map(q => q.toLowerCase().replace("ü", "ue").split("="))),
        t0 = parseTime(p[2] || "");
      if (!(+p[0] >= 0 && +p[1] >= 0) || t0 == null) {
        err(i, "ampel: x y 7:30 rot=3 grün=3");
        return;
      }
      W.dynRaw.push({ art: "ampel", x: +p[0], y: +p[1], t0, n: Math.max(1, +kv.rot || 3), p: Math.max(1, +kv.gruen || 3) });
    } else if (key === "sperrung") {
      const x = +p[0],
        y = +p[1],
        a = parseTime(p[2] || ""),
        open = /^(-|–|offen)$/i.test(p[3] || ""),
        b = open ? null : parseTime(p[3] || "");
      if (!(x >= 0 && y >= 0) || a == null || (b == null && !open)) {
        err(i, "sperrung: x y 7:32 7:36 [seite=S] [unfall] [räumt=polizei]");
        return;
      }
      const o = { x, y, from: a, to: b, side: null, art: "baustelle", need: null };
      p.slice(4).forEach(q => {
        const [k2, v2] = q.split("=");
        if (k2 === "seite") o.side = (v2 || "").toUpperCase()[0];
        else if (/unfall/i.test(k2)) o.art = "unfall";
        else if (/brand/i.test(k2)) o.art = "brand";
        else if (k2 === "bild") o.bild = v2 || null;
        else if (/r(ä|ae)umt|r(ä|ae)umen/i.test(k2)) {
          const nk = VALIAS[(v2 || "").toLowerCase()] || (v2 || "").toLowerCase();
          if (VT[nk] && VT[nk].blau) o.need = nk;
          else err(i, "räumt=polizei, feuerwehr oder ambulanz");
        }
      });
      if (o.to == null && !o.need) {
        err(i, "Eine Sperrung ohne Ende braucht räumt=polizei, feuerwehr oder ambulanz");
        return;
      }
      W.blocks.push(o);
    } else if (key === "sichtwand") {
      const ax = (p[0] || "x").toLowerCase() === "y" ? "y" : "x",
        at = +p[1];
      if (!(at > 0)) {
        err(i, "sichtwand: x 3 (senkrecht) oder y 2 (waagrecht)");
        return;
      }
      W.wall = { axis: ax, at };
    } else if (key === "zug" || key === "flugzeug") {
      const q = val.split("|").map(s => s.trim()),
        dep = parseTime(q[1] || ""),
        ends = (q[2] || "").split(/→|->/).map(s =>
          s
            .trim()
            .split(/[\s,]+/)
            .map(Number)
        );
      if (dep == null || ends.length !== 2 || ends.some(e => e.length < 2 || !(e[0] >= 0 && e[1] >= 0))) {
        err(i, `${key}: Name | 7:36 | x y → x y [| alle 40]`);
        return;
      }
      const tk = (q[3] || "").match(/(\d+)/),
        takt = tk ? +tk[1] : 0;
      if (tk && takt < 10) {
        err(i, "Takt: mindestens alle 10 Minuten");
        return;
      }
      W.trainsRaw.push({
        name: q[0] || (key === "zug" ? "Zug" : "Flugzeug"),
        dep,
        a: ends[0],
        b: ends[1],
        takt,
        line: i,
        flug: key === "flugzeug"
      });
    } else err(i, `„${m[1]}“ kenne ich nicht`);
  });
  Object.values(W.tiles).forEach(t => {
    if (!t.bus) return;
    if (!t.velo && !STREETS[t.kind].c)
      W.errors.push(`Kachel ${kachelName(t.x, t.y)}: Eine Busspur gibt es nur auf Strassen mit Mittellinie.`);
    t.busNb = {};
    t.arms.forEach(d => {
      const n = W.tiles[t.x + DIR[d][0] + "," + (t.y + DIR[d][1])];
      t.busNb[d] = !!(n && n.bus === t.bus && !!n.velo === !!t.velo);
    });
  });
  // Verschiedene Breiten dürfen direkt aneinanderstossen: Der Übergang ist die Kachelkante.
  W.trainsRaw.forEach(r => {
    const tr = buildTrain(W, r);
    if (tr.error) W.errors.push(`${r.flug ? "Flugzeug" : "Zug"} ${r.name}: ${tr.error}`);
    else W.trains.push(tr);
  });
  W.blocks.forEach(b => {
    const t = tileAt(W, b.x, b.y);
    if (!t || t.type !== "strasse") {
      W.errors.push(`Sperrung ${b.x},${b.y}: dort ist keine Strasse.`);
      return;
    }
    const cx = b.x * TILE + TILE / 2,
      cy = b.y * TILE + TILE / 2,
      h = STREETS[t.kind].w / 2,
      ew = t.arms.includes("E") || (t.arms.includes("W") && !t.arms.includes("N"));
    let x0 = cx - 20,
      x1 = cx + 20,
      y0 = cy - h,
      y1 = cy + h;
    const ax = t.arms.length === 2 && OPP[t.arms[0]] === t.arms[1] ? (t.arms.includes("E") ? "EW" : "NS") : null;
    if (ax === "NS") {
      x0 = cx - h;
      x1 = cx + h;
      y0 = cy - 20;
      y1 = cy + 20;
    }
    if (b.side === "N") y1 = cy;
    if (b.side === "S") y0 = cy;
    if (b.side === "W") x1 = cx;
    if (b.side === "E") x0 = cx;
    b.zone = {
      cx: (x0 + x1) / 2,
      cy: (y0 + y1) / 2,
      ax: 1,
      ay: 0,
      poly: [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1]
      ]
    };
  });
  W.dynRaw.forEach(d => {
    const t = tileAt(W, d.x != null ? d.x : d.a[0], d.y != null ? d.y : d.a[1]);
    if (d.art !== "schiff") {
      if (!t || t.type !== "strasse" || t.arms.length !== 2 || OPP[t.arms[0]] !== t.arms[1]) {
        W.errors.push(`${{ fuss: "Fussgänger", ampel: "Ampel" }[d.art] || "Felsbrocken"} ${d.x},${d.y}: braucht eine gerade Strasse.`);
        return;
      }
      const ns = t.arms.includes("N"),
        A = ns ? ["W", "E"] : ["N", "S"];
      let from = d.art === "fels" && d.von && A.includes(d.von) ? d.von : A[0];
      W.dyn.push({ ...d, ns, from, to: OPP[from], isl: !!t.insel, kind: t.kind });
      return;
    }
    const isW = q => {
      const u = tileAt(W, q[0], q[1]);
      return u && (u.type === "wasser" || (u.type === "strasse" && u.kind === "brücke") || (u.type === "gleis" && u.bridge));
    };
    if (!isW(d.a) || !isW(d.b)) {
      W.errors.push("Schiff: Anfang und Ende müssen auf dem Wasser sein.");
      return;
    }
    const key = q => q[0] + "," + q[1],
      prev = { [key(d.a)]: null },
      Q = [d.a];
    while (Q.length) {
      const q = Q.shift();
      if (key(q) === key(d.b)) break;
      for (const dd of Object.values(DIR)) {
        const n = [q[0] + dd[0], q[1] + dd[1]];
        if (isW(n) && !(key(n) in prev)) {
          prev[key(n)] = q;
          Q.push(n);
        }
      }
    }
    if (!(key(d.b) in prev)) {
      W.errors.push("Schiff: kein Weg auf dem Wasser von Anfang bis Ende.");
      return;
    }
    const path = [];
    for (let q = d.b; q; q = prev[key(q)]) path.unshift(q);
    W.dyn.push({ ...d, path });
  });
  W.blocks.forEach((b, k) => {
    b.id = k;
    if (b.need && !W.vehicles.some(v => v.key === b.need))
      W.errors.push(`Sperrung ${b.x},${b.y}: Es braucht ein Fahrzeug „${VT[b.need].n}“, das sie räumt.`);
  });
  /* Busbahnhof: zwei Kacheln nebeneinander; ist auch ein Ort «Busbahnhof» an der Strasse davor */
  {
    const bbs = Object.values(W.tiles).filter(t => t.type === "busbahnhof"),
      mains = [];
    bbs.forEach(t => {
      if (!bbPartner(W, t)) {
        W.errors.push(`Kachel ${kachelName(t.x, t.y)}: Ein Busbahnhof braucht zwei Kacheln nebeneinander, entlang der Strasse.`);
        return;
      }
      if (!lotRoadW(W, t)) W.errors.push(`Kachel ${kachelName(t.x, t.y)}: Der Busbahnhof braucht eine Strasse daneben.`);
      if (lotKeyOf(W, t) === t.x + "," + t.y) mains.push(t);
    });
    mains.forEach((t, k) => {
      const d = lotRoadW(W, t);
      if (!d) return;
      const rx = t.x + DIR[d][0],
        ry = t.y + DIR[d][1];
      if (Object.values(W.places).some(p => p.kind === "ort" && p.x === rx && p.y === ry && p.side === OPP[d])) return;
      const name = mains.length > 1 ? `Busbahnhof ${k + 1}` : "Busbahnhof";
      if (!W.places[name]) W.places[name] = { name, x: rx, y: ry, side: OPP[d], kind: "ort", auto: true };
    });
  }
  /* Jeder Parkplatz ist auch ein Ort: «Parkplatz» (bei mehreren mit Nummer), an der Strasse vor der Einfahrt. */
  {
    const lots = Object.values(W.tiles).filter(t => t.type === "parkplatz");
    let n = 0;
    lots.forEach(t => {
      const d = lotRoadW(W, t);
      if (!d) return;
      const rx = t.x + DIR[d][0],
        ry = t.y + DIR[d][1];
      if (Object.values(W.places).some(p => p.kind === "ort" && p.x === rx && p.y === ry && p.side === OPP[d])) return;
      n++;
      const name = lots.length > 1 ? `Parkplatz ${n}` : "Parkplatz";
      if (!W.places[name]) W.places[name] = { name, x: rx, y: ry, side: OPP[d], kind: "ort", auto: true };
    });
  }
  (W._fern || []).forEach(f => {
    const t = (f.eb ? W.ebenen[f.eb] : W.tiles)[f.x + "," + f.y];
    if (!t || t.type !== "gleis" || t.piste || t.weiche || t.station || t.bridge || (t.fk && t.fk !== "luft"))
      return W.errors.push(
        `Kachel ${kachelName(f.x, f.y)}: Eine Fernkachel ist ein einfaches Gleis oder ein Stück Luft (ohne Weiche, Bahnhof, Brücke).`
      );
    t.fern = true;
    t.km = f.km;
  });
  delete W._fern;
  wegNetz(W);
  const persons = [];
  W.vehicles.forEach((v, i) => {
    v.id = i;
    if (!persons.includes(v.person)) persons.push(v.person);
    v.pi = persons.indexOf(v.person);
    if (v.netz) {
      const r = netzRoute(W, v);
      if (r.error) {
        W.errors.push(`${v.person}: ${r.error}`);
        return;
      }
      v.route = r;
      v.stops = netzHalte(v, r);
      v.s0 = 0;
      /* Anfang und Ziel mit Namen statt Kachelnummern, wo es einen gibt (Bahnhof, Schiffstation, Gate, Gebiet) */
      v.from = stellenName(W, v.ends[0], v.key) || v.from;
      v.to = stellenName(W, v.ends[v.ends.length - 1], v.key) || v.to;
      v.goal = r.goalS;
      v.offS = r.edgeS != null ? r.edgeS + v.L / 30 + 0.5 : null;
      return;
    }
    const wps = v.line && W.lines[v.line] ? W.lines[v.line].slice() : v.via && v.via.length >= 2 ? v.via.slice() : [v.from, v.to];
    if (v.line && W.lines[v.line]) {
      v.from = wps[0];
      v.to = wps[wps.length - 1];
    }
    const missing = wps.filter(n => !placeOrVia(W, n));
    if (missing.length) {
      W.errors.push(
        viaKachel(missing[0]) ? `${v.person}: «${missing[0]}» – dort ist keine Strasse.` : `${v.person}: Ort „${missing[0]}“ fehlt.`
      );
      return;
    }
    if (viaKachel(wps[0]) || viaKachel(wps[wps.length - 1])) {
      W.errors.push(`${v.person}: Der Weg muss bei einem Ort beginnen und enden («über …» nur dazwischen).`);
      return;
    }
    const r = buildRoute(
      W,
      wps.map(n => placeOrVia(W, n)),
      v
    );
    if (r.error) {
      W.errors.push(`${v.person}: ${r.error}`);
      return;
    }
    {
      const P = W.places[wps[wps.length - 1]],
        nb = P && P.kind === "ort" && W.tiles[P.x + DIR[P.side][0] + "," + (P.y + DIR[P.side][1])];
      v.park = !!(nb && ((nb.type === "parkplatz" && !v.t.fixed && !v.line) || (nb.type === "busbahnhof" && BB_FZ.includes(v.key))));
      if (v.park) v.parkKey = lotKeyOf(W, nb);
    }
    {
      const P = W.places[wps[0]],
        nb = P && P.kind === "ort" && W.tiles[P.x + DIR[P.side][0] + "," + (P.y + DIR[P.side][1])];
      v.lotStart = !!(nb && ((nb.type === "parkplatz" && !v.t.fixed && !v.line) || (nb.type === "busbahnhof" && BB_FZ.includes(v.key))));
      if (v.lotStart) v.lotTile = lotKeyOf(W, nb);
    }
    v.route = r;
    /* mit Leuten zu Fuss: wer mehrere Orte anfährt (Post, Lieferung), hält bei jedem wie der Pizzakurier */
    v.stops =
      v.key === "pizza" || (W.fuss && !v.line && wps.length > 2)
        ? r.marks
            .slice(0, -1)
            .filter(m => m.kind !== "halt" && m.kind !== "via")
            .map(m => ({ name: m.name, s0: m.s0 + 2, s1: m.s0 + 3, tile: m.tile, deliver: 1 }))
        : r.stops;
    v.s0 = 0;
    v.goal = r.goalS;
    v.offS = r.edgeS != null ? r.edgeS + v.L / 30 + 0.5 : null;
  });
  W.persons = persons;
  frachtAufloesen(W);
  buildTraffic(W);
  if (!W.errors.length) {
    const V = W.vehicles;
    /* nie übereinander: wer am Start auf einem anderen stünde, beginnt ein paar Felder weiter vorne auf seinem Weg */
    V.forEach((v, i) => {
      if (v.lotStart || v.ab) return;
      for (let k = 0; k <= 8; k++) {
        const s = k * 0.5;
        if (s > Math.max(0, (v.goal || 0) - 1) && k) break;
        const p = bodyAt(v, s);
        if (V.slice(0, i).every(w => w.lotStart || w.ab || !touch(p, bodyAt(w, w.s0 || 0)))) {
          v.s0 = s;
          break;
        }
      }
    });
    V.forEach((v, i) => {
      const p = bodyAt(v, v.s0 || 0);
      if (!p.ok) W.errors.push(`${v.person}: ${v.label} ist am Start zu breit für die Strasse.`);
      for (let j = i + 1; j < V.length; j++)
        if (!v.lotStart && !V[j].lotStart && !v.ab && !V[j].ab && touch(p, bodyAt(V[j], V[j].s0 || 0)))
          W.errors.push(`${v.person} und ${V[j].person} stehen am Start aufeinander.`);
    });
  }
  return W;
}
/* Querstrasse: bei Einmündung/Kreuzung die Arme quer zur Hauptachse (W–E, sonst N–S) */
function querArm(t, d) {
  if (!t.quer) return false;
  if (t.wabe) return t.arms.indexOf(d) > 1; /* Waben: die Hauptachse steht zuerst */
  const ew = t.arms.includes("W") && t.arms.includes("E");
  return ew ? d === "N" || d === "S" : d === "E" || d === "W";
}
function armKind(t, d) {
  return querArm(t, d) ? t.quer : edgeKind(t, d);
}
function edgeKind(t, d) {
  if (querArm(t, d)) return t.quer;
  if (!t.to) return t.kind;
  const first = t.wabe ? t.arms[0] : t.arms.includes("W") && t.arms.includes("E") ? "W" : "N";
  return d === first ? t.kind : t.to;
}
/* Entfernung in Kacheln (Quadrate: auch schräg zählt eins) */
const kachelWeite = (W, a, b) => {
  const dx = a.x - b.x,
    dy = a.y - b.y;
  return W.wabe ? (Math.abs(dx) + Math.abs(dy) + Math.abs(dx + dy)) / 2 : Math.max(Math.abs(dx), Math.abs(dy));
};
const tileAt = (W, x, y) => W.tiles[x + "," + y];
/* Alle Kacheln an dieser Stelle: die normale und die auf den Ebenen darunter und darüber */
const EBENEN = ["tief", "unten", "oben", "luft"];
function lagen(W, x, y) {
  const k = x + "," + y,
    out = W.tiles[k] ? [W.tiles[k]] : [];
  if (W.ebenen) EBENEN.forEach(e => W.ebenen[e][k] && out.push(W.ebenen[e][k]));
  return out;
}
/* Nachbarkachel in Richtung d, deren Strasse hierher zurückführt (auch über eine Brücke). Einbahn: nur in Fahrtrichtung. */
const verboten = (t, d) => !!t.einbahn && t.einbahn !== d;
function roadNb(W, t, d) {
  if (verboten(t, d)) return null;
  return (
    lagen(W, t.x + DIR[d][0], t.y + DIR[d][1]).find(n => n.type === "strasse" && n.arms.includes(OPP[d]) && n.einbahn !== OPP[d]) || null
  );
}

/* ---------- Fuss- und Velowege (Zeile «fussweg:», 26.12.2026) ----------
   Sie liegen neben den Kacheln: W.wegNetz hat eine Kachel pro Wegstück (eb "weg"), Strassen bekommen «wegArme»,
   wo ein Weg auf sie trifft. Nur Velos und Leute zu Fuss sehen beides, für alle anderen ändert sich nichts.
   Über Gleis und Wasser führt ein Weg auf einem Steg oder durch eine Unterführung (eigene Ebene, keine Berührung). */
function wegNetz(W) {
  if (!W.wege) return;
  W.wegNetz = {};
  Object.entries(W.wege).forEach(([k, w]) => {
    const [x, y] = k.split(",").map(Number),
      t = W.tiles[k];
    if (t && t.type === "strasse") {
      const neu = w.arms.filter(d => !t.arms.includes(d));
      if (neu.length && !t.kreisel) {
        t.wegArme = neu;
        t.wegArt = w.velo ? "veloweg" : "fussweg";
      }
    } else W.wegNetz[k] = { x, y, type: "strasse", kind: w.velo ? "veloweg" : "fussweg", arms: w.arms, signs: {}, eb: "weg" };
  });
}
const aufWegen = (W, veh) => !!(W.wegNetz && veh && (veh.t || VT[veh.key] || {}).wege);
/* Alle Arme einer Kachel, die dieses Fahrzeug nehmen darf */
const armeFuer = (W, t, veh) => (t.wegArme && aufWegen(W, veh) ? t.arms.concat(t.wegArme) : t.arms);
const wegArm = (t, d) => !!(t.wegArme && t.wegArme.includes(d));
/* Nachbar für dieses Fahrzeug: auf der Strasse wie immer, sonst über den Weg. Zu Fuss gilt keine Einbahn. */
function nbFuer(W, t, d, veh) {
  if (!aufWegen(W, veh)) return roadNb(W, t, d);
  const k = t.x + DIR[d][0] + "," + (t.y + DIR[d][1]);
  if (t.eb === "weg" || wegArm(t, d)) {
    const n = W.wegNetz[k],
      s = W.tiles[k];
    if (n && n.arms.includes(OPP[d])) return n;
    return s && s.type === "strasse" && wegArm(s, OPP[d]) ? s : null;
  }
  if (veh.t && veh.t.fuss)
    return lagen(W, t.x + DIR[d][0], t.y + DIR[d][1]).find(n => n.type === "strasse" && n.arms.includes(OPP[d])) || null;
  return roadNb(W, t, d);
}

/* ---------- Wege durch die Kacheln ---------- */
function roadTile(W, x, y) {
  const t = tileAt(W, x, y);
  return t && t.type === "strasse" ? t : null;
}
/* Wendeplatz: Am Ende einer Sackgasse darf man umkehren (Ausfahrt = Einfahrt). Nur kurze Fahrzeuge. */
const WENDE_R = MASSE.WENDE_R,
  WENDE_L = 70;
function neighbors(W, t, entry, veh) {
  const out = [],
    arme = armeFuer(W, t, veh);
  const wende = (arme.length === 1 && entry === arme[0]) || !!t.kreisel;
  arme.forEach(d => {
    if (d === entry && !wende) return;
    const n = nbFuer(W, t, d, veh);
    if (n) out.push([n, d]);
  });
  return out;
}
/* Breitensuche ohne Wenden: Zustand = Kachel + Eingangsseite. Velo auf Fusswegen: das Schieben zählt doppelt (halbes Tempo). */
function legPath(W, a, b, entry, nb = neighbors, veh = null) {
  if (veh && veh.key === "velo" && aufWegen(W, veh)) return legPathVelo(W, a, b, entry, veh);
  const key = (t, e) => t.x + "," + t.y + "," + e + (t.eb || ""),
    prev = {},
    q = [[a, entry]];
  prev[key(a, entry)] = null;
  while (q.length) {
    const [t, e] = q.shift();
    if (t === b && t !== a) return unwind(key(t, e));
    for (const [n, d] of nb(W, t, e, veh)) {
      const k = key(n, OPP[d]);
      if (k in prev) continue;
      prev[k] = [key(t, e), t, e, d];
      q.push([n, OPP[d]]);
    }
  }
  return null;
  function unwind(k) {
    const steps = [];
    let cur = k;
    while (prev[cur]) {
      const [pk, t, e, d] = prev[cur];
      steps.unshift({ tile: t, entry: e, exit: d });
      cur = pk;
    }
    return steps;
  }
}
function legPathVelo(W, a, b, entry, veh) {
  const key = (t, e) => t.x + "," + t.y + "," + e + (t.eb || ""),
    best = new Map([[key(a, entry), 0]]),
    stufen = [[{ t: a, e: entry, von: null, d: null }]];
  for (let k = 0; k < stufen.length; k++)
    for (const q of stufen[k] || []) {
      if (best.get(key(q.t, q.e)) < k) continue;
      if (q.t === b && q.von) {
        const steps = [];
        for (let c = q; c.von; c = c.von) steps.unshift({ tile: c.von.t, entry: c.von.e, exit: c.d });
        return steps;
      }
      for (const [n, d] of neighbors(W, q.t, q.e, veh)) {
        const w = k + (n.kind === "fussweg" ? 2 : 1),
          kn = key(n, OPP[d]);
        if (best.has(kn) && best.get(kn) <= w) continue;
        best.set(kn, w);
        (stufen[w] = stufen[w] || []).push({ t: n, e: OPP[d], von: q, d });
      }
    }
  return null;
}
function buildRoute(W, stops, veh) {
  if (stops.length < 2) return { error: "Für einen Weg braucht es mindestens zwei Orte (bei Linien zwei Halte)." };
  const tiles = stops.map(p => roadTile(W, p.x, p.y));
  if (tiles.some(t => !t)) return { error: "Ein Ort liegt nicht auf einer Strassenkachel." };
  let segs = [],
    entry = null;
  for (let i = 0; i < tiles.length - 1; i++) {
    const leg = legPath(W, tiles[i], tiles[i + 1], entry, neighbors, veh);
    if (!leg || !leg.length) return { error: `Kein Weg von ${stops[i].name} nach ${stops[i + 1].name}.` };
    if (i === 0) segs.push(...leg.map(x => ({ ...x })));
    else {
      const last = segs.pop();
      segs.push({ ...leg[0], mark: last.mark });
      segs.push(...leg.slice(1).map(x => ({ ...x })));
    }
    entry = OPP[leg[leg.length - 1].exit];
    segs.push({ tile: tiles[i + 1], entry, exit: null, mark: stops[i + 1] });
  }
  const g = segs[segs.length - 1];
  g.goal = true;
  const vl = veh ? veh.L || (veh.t && veh.t.L) || 0 : 0,
    lang = vl > WENDE_L;
  let ext = exitPath(W, g.tile, g.entry, veh);
  if (ext && lang && ext[0].exit === g.entry) ext = null; // zu lang zum Wenden: bleibt am Ziel stehen
  if (lang && segs.some(sg => sg.exit && sg.exit === sg.entry && !sg.tile.kreisel))
    return { error: "Zu lang für den Wendeplatz in der Sackgasse." };
  if (ext) {
    g.exit = ext[0].exit;
    segs.push(...ext.slice(1));
    segs[segs.length - 1].off = true;
    if (ext.length === 1) g.off = true;
  }
  return geometry(W, segs, stops);
}
/* Wegwahl: an der nächsten Kreuzung auf dem Weg einen anderen Arm nehmen. Der Weg bis dorthin bleibt gleich (die Position s auch).
   Gibt [{d, route, extra}] zurück (extra = Umweg in Feldern). */
function routeAlternatives(W, v, st) {
  if (!v.route || v.line || v.t.rail || v.t.fixed || v.key === "pizza" || (v.via && v.via.length > 2) || st.arrived || st.gone) return [];
  const P = W.places[v.to];
  if (!P) return [];
  return altCore(W, v, st.s, P, [W.places[v.from], P]);
}
function altCore(W, v, s0, goalPlace, stopsList) {
  const st = { s: s0 },
    segs = v.route.segs,
    goalTile = roadTile(W, goalPlace.x, goalPlace.y);
  if (!goalTile) return [];
  let ci = 0;
  segs.forEach((sg, k) => {
    if (sg.s0 != null && st.s >= sg.s0 - 1e-6) ci = k;
  });
  const gi = segs.findIndex(sg => sg.goal);
  let j = -1;
  for (let k = ci + 1; k < (gi < 0 ? segs.length : gi); k++) {
    const sg = segs[k];
    if (sg.exit && armeFuer(W, sg.tile, v).length >= 3) {
      j = k;
      break;
    }
  }
  if (j < 0) return [];
  const J = segs[j],
    out = [],
    copy = sg => ({ tile: sg.tile, entry: sg.entry, exit: sg.exit, mark: sg.mark });
  armeFuer(W, J.tile, v).forEach(d => {
    if (d === J.entry || d === J.exit) return;
    if (!fitsTile(J.tile, J.entry, d, v)) return;
    const nb = nbFuer(W, J.tile, d, v);
    if (!nb || !nb.arms.includes(OPP[d])) return;
    let tail;
    if (nb === goalTile) tail = [];
    else {
      const leg = legPath(W, nb, goalTile, OPP[d], neighbors, v);
      if (!leg || !leg.length) return;
      if (leg.some(q => q.tile === J.tile)) return;
      tail = leg.map(q => ({ tile: q.tile, entry: q.entry, exit: q.exit }));
    }
    const pre = segs.slice(0, j).map(copy),
      last = tail.length ? OPP[tail[tail.length - 1].exit] : OPP[d];
    const segs2 = pre.concat([{ tile: J.tile, entry: J.entry, exit: d }], tail, [
      { tile: goalTile, entry: last, exit: null, mark: goalPlace, goal: true }
    ]);
    const g = segs2[segs2.length - 1],
      vl = v.L || 0,
      lang = vl > WENDE_L;
    let ext = exitPath(W, g.tile, g.entry, v);
    if (ext && lang && ext[0].exit === g.entry) ext = null;
    if (ext) {
      g.exit = ext[0].exit;
      segs2.push(...ext.slice(1));
      segs2[segs2.length - 1].off = true;
      if (ext.length === 1) g.off = true;
    }
    let r;
    try {
      r = geometry(W, segs2, stopsList);
    } catch (e) {
      return;
    }
    if (!r || r.error) return;
    const extra = Math.round(r.goalS - v.route.goalS);
    if (extra > Math.max(15, (v.route.goalS - st.s) * 0.6)) return;
    /* kein riesiger Umweg */ out.push({ d, route: r, extra, at: J.tile });
  });
  return out;
}
/* Orte dürfen nicht auf Sonderflächen stehen: Wendeplatz (Sackgasse), Haltestelle, Busbucht/Ausweichstelle. Liefert [{p, why}] */
/* Eine Haltestelle kann mehreren Linien gehören: «haltestelle: Seeplatz 7,13,467 3 4» */
const haltLinien = line =>
  String(line == null ? "" : line)
    .split(",")
    .filter(Boolean);
const haltHat = (line, nr) => nr != null && haltLinien(line).includes(String(nr));
function haltSides(W, t, line) {
  const sides = new Set();
  (W.vehicles || [])
    .filter(v => haltHat(line, v.line) && v.route)
    .forEach(v =>
      v.route.segs.forEach(sg => {
        if (sg.tile === t && sg.entry) sides.add(RIGHTOF[moveDir(sg.entry)]);
      })
    );
  if (!sides.size) sides.add(t.wabe ? RIGHTOF[t.arms[0]] : t.arms.includes("N") && t.arms.includes("S") && !(t.arms.includes("E") || t.arms.includes("W")) ? "E" : "S");
  return sides;
}
function ortKonflikte(W) {
  const out = [],
    P = Object.values(W.places || {});
  P.forEach(p => {
    if (p.kind !== "ort" || p.auto) return;
    const t = W.tiles[p.x + "," + p.y];
    if (!t || t.type !== "strasse") return;
    if (t.arms.length === 1 && !t.rail) {
      out.push({ p, why: "steht auf dem Wendeplatz" });
      return;
    }
    if (t.bay && t.bay === p.side) {
      out.push({ p, why: "steht in der Ausweichstelle" });
      return;
    }
    const h = P.find(q => q.kind === "halt" && q.x === p.x && q.y === p.y && haltSides(W, t, q.line).has(p.side));
    if (h) out.push({ p, why: `steht auf der Haltestelle «${h.name}»` });
  });
  return out;
}
/* Blinker: biegt das Fahrzeug in den nächsten «ahead» Feldern ab? "L" oder "R" oder null */
function turnAhead(v, s, ahead = 6) {
  const segs = v.route.segs;
  for (const sg of segs) {
    if (sg.s0 == null || !sg.entry || !sg.exit) continue;
    if (sg.s0 + sg.n < s) continue;
    if (sg.s0 > s + ahead) break;
    const head = OPP[sg.entry];
    if (sg.exit === head) continue;
    if (sg.tile.arms.length < 3 && !sg.goal) continue;
    return vonRechts(head, sg.exit) ? "R" : nachLinks(head, sg.exit) ? "L" : null;
  }
  return null;
}
/* Verkehr: an einer der ersten Kreuzungen abbiegen und dort die Karte verlassen */
function npcTurns(W, R, proto, pts) {
  const segs = R.segs,
    out = [],
    copy = sg => ({ tile: sg.tile, entry: sg.entry, exit: sg.exit, mark: sg.mark });
  let seen = 0;
  for (let j = 1; j < segs.length && seen < 3; j++) {
    const J = segs[j];
    if (!J.entry || !J.exit || J.goal || J.tile.arms.length < 3) continue;
    seen++;
    J.tile.arms.forEach(d => {
      if (d === J.entry || d === J.exit || !fitsTile(J.tile, J.entry, d, proto)) return;
      const nb = roadNb(W, J.tile, d);
      if (!nb || !nb.arms.includes(OPP[d])) return;
      const ext = exitPath(W, nb, OPP[d], proto);
      if (!ext || !ext.length || ext.some(q => q.tile === J.tile)) return;
      const segs2 = segs
        .slice(0, j)
        .map(copy)
        .concat(
          [{ tile: J.tile, entry: J.entry, exit: d }],
          ext.map(q => ({ tile: q.tile, entry: q.entry, exit: q.exit }))
        );
      const g = segs2[segs2.length - 1];
      g.goal = true;
      g.off = true;
      let r;
      try {
        r = geometry(W, segs2, pts);
      } catch (e) {
        return;
      }
      if (r && !r.error) out.push({ route: r, at: J.tile, d });
    });
  }
  return out;
}
function useRoute(v, r) {
  v.route = r;
  v.goal = r.goalS;
  v.stops = r.stops || [];
  v.offS = r.edgeS != null ? r.edgeS + v.L / 30 + 0.5 : null;
}
/* Aufträge: neuer Weg ab der Kachel, auf der ein Fahrzeug steht. Ohne Wenden, wenn es geht. Kein Weg zum Kartenrand: am Ziel bleibt es stehen. */
function routeFrom(W, tile, entry, stops) {
  const tiles = [tile, ...stops.map(p => roadTile(W, p.x, p.y))];
  if (tiles.some(t => !t)) return { error: "Ein Ort liegt nicht auf einer Strassenkachel." };
  let segs = [],
    e = entry,
    turned = false;
  for (let i = 0; i < tiles.length - 1; i++) {
    let leg = tiles[i] === tiles[i + 1] ? null : legPath(W, tiles[i], tiles[i + 1], e);
    if ((!leg || !leg.length) && i === 0 && tiles[i] !== tiles[i + 1]) {
      leg = legPath(W, tiles[i], tiles[i + 1], null);
      turned = true;
    }
    if (!leg || !leg.length) return { error: `Kein Weg nach ${stops[i].name}.` };
    if (i === 0) segs.push(...leg.map(x => ({ ...x })));
    else {
      const last = segs.pop();
      segs.push({ ...leg[0], mark: last.mark });
      segs.push(...leg.slice(1).map(x => ({ ...x })));
    }
    e = OPP[leg[leg.length - 1].exit];
    segs.push({ tile: tiles[i + 1], entry: e, exit: null, mark: stops[i] });
  }
  segs[segs.length - 1].goal = true;
  const r = geometry(W, segs, stops);
  r.turned = turned;
  r.entry0 = segs[0].entry;
  r.exit0 = segs[0].exit;
  return r;
}
/* Weg vom Ziel zum Kartenrand (ohne Wenden). null, wenn keiner da ist. */
function fitsTile(t, e, x, veh) {
  if (!veh) return true;
  /* Kreisel: lange Fahrzeuge dürfen über den gepflasterten Rand der Insel */
  if (t.kreisel) return veh.W <= Math.min(STREETS[armKind(t, e)].w, STREETS[armKind(t, x)].w, KREISEL.HW * 2);
  if (OPP[e] === x) {
    for (let u = 0; u <= 1; u += 0.05) {
      const w = widthAt(t, e, x, u);
      if (w.hl + w.hr < veh.W) return false;
    }
    return true;
  }
  const w = Math.min(STREETS[armKind(t, e)].w, STREETS[armKind(t, x)].w);
  if (w < veh.W) return false;
  return partsOf(veh).every(L => L < LONG || curveFit(L, veh.W, w / 2, bogen(t, e, x).R).fits);
}
function exitPath(W, a, entry, veh) {
  const outside = (x, y) => draussen(W, x, y) || (W.offen && !W.tiles[x + "," + y]);
  const key = (t, e) => t.x + "," + t.y + "," + e,
    prev = {},
    q = [[a, entry]];
  prev[key(a, entry)] = null;
  while (q.length) {
    const [t, e] = q.shift();
    const arme = armeFuer(W, t, veh);
    for (const d of arme) {
      if (d === e && !(arme.length === 1)) continue;
      if (t !== a && d !== e && !fitsTile(t, e, d, veh)) continue;
      const nx = t.x + DIR[d][0],
        ny = t.y + DIR[d][1];
      if (outside(nx, ny)) {
        if (verboten(t, d) && !(veh && veh.t && veh.t.fuss)) continue;
        const steps = [{ tile: t, entry: e, exit: d }];
        let cur = key(t, e);
        while (prev[cur]) {
          const [pk, pt, pe, pd] = prev[cur];
          steps.unshift({ tile: pt, entry: pe, exit: pd });
          cur = pk;
        }
        return steps;
      }
      const n = nbFuer(W, t, d, veh);
      if (!n) continue;
      const k = key(n, OPP[d]);
      if (k in prev) continue;
      prev[k] = [key(t, e), t, e, d];
      q.push([n, OPP[d]]);
    }
  }
  return null;
}
/* ---------- Gleise und Züge ---------- */
function railArms(t) {
  if (!t) return null;
  if (t.type === "gleis") return t.arms;
  if (t.type === "strasse" && t.rail) return t.rail.split("");
  return null;
}
/* Weiche: von der Spitze geradeaus oder in den Bogen; vom geraden Ende und vom Bogen nur zur Spitze */
function weicheWeiter(t, entry) {
  if (!t.weiche || entry == null) return null;
  if (entry === t.spitze) return [OPP[t.spitze], t.ast];
  return [t.spitze];
}
function railNeighbors(W, t, entry) {
  const out = [],
    ww = weicheWeiter(t, entry);
  (railArms(t) || []).forEach(d => {
    if (d === entry || (ww && !ww.includes(d))) return;
    lagen(W, t.x + DIR[d][0], t.y + DIR[d][1]).forEach(n => {
      const ra = railArms(n);
      /* Gleis und Piste sind getrennte Netze */
      if (ra && ra.includes(OPP[d]) && flugT(n) === flugT(t)) out.push([n, d]);
    });
  });
  return out;
}
/* Wasser: Fluss-Kacheln, Strassenbrücken (Wasser quer zur Strasse) und Eisenbahnbrücken */
function waterArms(t) {
  if (!t) return null;
  if (t.see) return t.axis.split("");
  if (t.type === "wasser") return t.axis === "NS" ? ["N", "S"] : t.axis === "EW" ? ["E", "W"] : t.axis.split("");
  /* Waben: Wasser kreuzt Strasse und Gleis nur auf einer anderen Ebene */
  if (t.wabe) return null;
  const quer = a => (a.includes("N") ? ["E", "W"] : ["N", "S"]);
  if (t.type === "strasse" && t.kind === "brücke") return quer(t.arms);
  if (t.type === "gleis" && t.bridge) return quer(t.arms);
  return null;
}
/* Kachel für Flugzeuge: Piste, Rollweg, Vorfeld, Gate, Luft */
const flugT = t => !!t && (!!t.piste || !!t.fk);
function netzArms(t, key) {
  if (key === "schiff") return waterArms(t);
  const ra = railArms(t);
  return ra && flugT(t) === (key === "flugzeug") ? ra : null;
}
/* Halte unterwegs («halt x y»): Der Zug steht eine Runde am Perron. Bei zwei Kacheln Bahnhof hintereinander hält er in der Mitte. */
function netzHalte(v, R) {
  const out = [];
  let from = 0;
  (v.halte || []).forEach(k => {
    const [x, y] = v.ends[k],
      i = R.segs.findIndex((sg, j) => j >= from && sg.s0 != null && sg.tile && sg.tile.x === x && sg.tile.y === y);
    if (i < 0) return;
    from = i + 1;
    const g = R.segs[i],
      nx = R.segs[i + 1],
      vor = R.segs[i - 1],
      L = v.L / 30,
      paar = t => t && t.tile && t.tile.station && t.tile.station === g.tile.station && t.s0 != null;
    let s1 = g.s0 + 4.5;
    if (paar(nx)) s1 = nx.s0 + 5 - (10 - L) / 2;
    else if (paar(vor)) s1 = g.s0 + 5 - (10 - L) / 2;
    out.push({ name: g.tile.station || kachelName(x, y), s0: Math.max(g.s0, s1 - 2), s1, tile: g.tile, halt: 1 });
  });
  return out;
}
function stellenName(W, [x, y], key) {
  const t = lagen(W, x, y).find(q => netzArms(q, key));
  if (!t) return null;
  if (t.station) return t.fk === "gate" ? "Gate " + t.station : t.station;
  if (t.abschnitt) return t.abschnitt;
  let best = null,
    bd = 6;
  (W.gebiete || []).forEach(g => {
    const d = kachelWeite(W, t, g);
    if (d < bd) {
      bd = d;
      best = g.name;
    }
  });
  return best;
}
/* Weg eines selbst gesteuerten Zuges, Schiffes oder Flugzeugs von Kachel zu Kachel. Endet er am Kartenrand, fährt er hinaus. */
function netzRoute(W, v) {
  const pts = v.ends.map(e => lagen(W, e[0], e[1]).find(t => netzArms(t, v.key))),
    nz = NETZ_NAME[v.key],
    auf = nz === "Gleis" ? "dem Gleis" : nz === "Piste" ? "Piste, Rollweg, Gate oder Luft" : "dem Wasser";
  if (pts.some(t => !netzArms(t, v.key))) return { error: `Anfang, Ende und «über» müssen auf ${auf} liegen.` };
  const nb = (W2, t, entry) => {
    const out = [],
      ww = v.key === "zug" ? weicheWeiter(t, entry) : null;
    (netzArms(t, v.key) || []).forEach(d => {
      if (d === entry || (ww && !ww.includes(d))) return;
      /* Waben: Züge, Schiffe und Flugzeuge drehen nur sanft, nie zur Nachbarseite */
      if (t.wabe && entry && (d === RIGHTOF[entry] || d === LEFTOF[entry])) return;
      const da = lagen(W, t.x + DIR[d][0], t.y + DIR[d][1]).filter(n => (netzArms(n, v.key) || []).includes(OPP[d]));
      /* auf der gleichen Ebene bleiben, wenn es dort weitergeht (sonst wechselte ein Zug im Tunnel auf das Gleis darüber) */
      const gleich = da.filter(n => (n.eb || "") === (t.eb || ""));
      (gleich.length ? gleich : da).forEach(n => out.push([n, d]));
    });
    return out;
  };
  /* Weg von Punkt zu Punkt («über» = Kacheln dazwischen, z. B. das Gleis 2 im Bahnhof) */
  const segs = [];
  let entry = null;
  for (let k = 0; k < pts.length - 1; k++) {
    const leg = legPath(W, pts[k], pts[k + 1], entry, nb);
    if (!leg || !leg.length) return { error: `Kein Weg auf ${auf} von ${v.ends[k].join(" ")} nach ${v.ends[k + 1].join(" ")}.` };
    if (k === 0) segs.push(...leg.map(x => ({ ...x })));
    else {
      segs.pop();
      segs.push(...leg.map(x => ({ ...x })));
    }
    entry = OPP[leg[leg.length - 1].exit];
    segs.push({ tile: pts[k + 1], entry, exit: null });
  }
  const b = pts[pts.length - 1],
    last = segs[segs.length - 1],
    out = (netzArms(b, v.key) || []).find(
      d =>
        d !== last.entry &&
        !tileAt(W, b.x + DIR[d][0], b.y + DIR[d][1]) &&
        draussen(W, b.x + DIR[d][0], b.y + DIR[d][1])
    );
  Object.assign(last, { exit: out || null, goal: true, off: !!out });
  const R = geometry(W, segs, [], true);
  /* im Bahnhof, am Terminal: bis ans Ende der Kachel vorfahren, damit der ganze Zug am Perron steht */
  if (!out) {
    const g = segs[segs.length - 1],
      vor = segs[segs.length - 2];
    R.goalS = g.s0 + 4.5;
    /* Zug im Bahnhof mit zwei Kacheln Perron: in der Mitte halten, damit die Weichen davor und dahinter frei bleiben */
    if (v.key === "zug" && g.tile.station && vor && vor.tile.station && vor.s0 != null) R.goalS = g.s0 + 5 - (10 - v.L / 30) / 2;
  }
  return R;
}
function buildTrain(W, r) {
  const a = tileAt(W, r.a[0], r.a[1]),
    b = tileAt(W, r.b[0], r.b[1]);
  if (!railArms(a) || !railArms(b)) return { error: `Start und Ziel müssen auf ${r.flug ? "der Piste" : "einem Gleis"} liegen.` };
  if (!!r.flug !== !!a.piste || !!r.flug !== !!b.piste)
    return { error: r.flug ? "Flugzeuge fahren nur auf der Piste." : "Züge fahren nur auf dem Gleis, nicht auf der Piste." };
  const leg = legPath(W, a, b, null, railNeighbors);
  if (!leg || !leg.length) return { error: r.flug ? "Die Pistenstücke sind nicht verbunden." : "Die Gleise sind nicht verbunden." };
  const segs = leg.map(x => ({ ...x }));
  segs.push({ tile: b, entry: OPP[leg[leg.length - 1].exit], exit: null });
  const R = geometry(W, segs, [], true),
    t = r.flug ? VT.flugzeug : VT.zug;
  const tr = {
    name: r.name,
    key: r.flug ? "flugzeug" : "zug",
    flug: !!r.flug,
    t,
    W: t.W,
    L: t.L,
    pi: -1,
    line: null,
    dep: r.dep,
    takt: r.takt || 0,
    route: R,
    sIn: -5,
    sOut: R.total,
    station: null,
    ref: -5,
    cross: []
  };
  segs.forEach((sg, i) => {
    const s0 = i === 0 ? -5 : sg.s0,
      tl = sg.tile;
    if (tl.type === "gleis" && tl.station && i > 0 && tr.station == null) {
      tr.station = tl.station;
      tr.ref = s0 + 5;
      tr.stTile = tl;
    }
    if (tl.type === "strasse") {
      const cx = tl.x * TILE + TILE / 2,
        cy = tl.y * TILE + TILE / 2,
        ns = tl.rail === "NS",
        q = tl.piste ? 56 : 30; /* Piste: die Flügel sind breiter als ein Zug */
      const hw = ns ? q : TILE / 2 - 2,
        hh = ns ? TILE / 2 - 2 : q;
      tr.cross.push({
        tile: tl,
        s: s0,
        zone: {
          cx,
          cy,
          ax: ns ? 0 : 1,
          ay: ns ? 1 : 0,
          poly: [
            [cx - hw, cy - hh],
            [cx + hw, cy - hh],
            [cx + hw, cy + hh],
            [cx - hw, cy + hh]
          ]
        }
      });
    }
  });
  return tr;
}
/* Spitze des Zuges zur Uhrzeit c (ganze Minuten) */
/* Takt: Mit «alle 40» fährt der Zug immer wieder, im Abstand von 40 Minuten. trainRun sagt, welche Fahrt zur Uhrzeit c unterwegs ist. */
function trainRun(tr, c) {
  if (!tr.takt) return 0;
  const lead = Math.ceil((tr.ref - tr.sIn + 12) / TRAIN_V) + 2;
  return Math.max(0, Math.floor((c - tr.dep + lead) / tr.takt));
}
const trainDep = (tr, n) => tr.dep + (n || 0) * (tr.takt || 0);
function trainS(tr, c, n) {
  if (n == null) n = trainRun(tr, c);
  const k = c - trainDep(tr, n),
    V = TRAIN_V;
  let s;
  if (tr.station != null) s = k < 0 ? tr.ref + V * (k + 1) : k === 0 ? tr.ref : tr.ref + V * k;
  else s = tr.ref + V * k;
  return Math.max(tr.sIn - 12, Math.min(tr.sOut + tr.L / 30 + 12, s));
}
const trainOn = (tr, a, b) => Math.max(a, b) > tr.sIn && Math.min(a, b) - tr.L / 30 < tr.sOut;
function trainSp(W, tr, r) {
  const c = W.start + r,
    n = trainRun(tr, c),
    a = trainS(tr, c, n),
    b = trainS(tr, c + 1, n);
  return { a, sp: b - a, on: trainOn(tr, a, b) };
}
function trainTicks(W, r) {
  let T = 0;
  (W.trains || []).forEach(tr => {
    const q = trainSp(W, tr, r);
    if (q.on) T = Math.max(T, Math.ceil(q.sp));
  });
  return T;
}
function trainsAt(W, r, t, T) {
  return (W.trains || []).map(tr => {
    const q = trainSp(W, tr, r);
    return q.a + Math.min(q.sp, t * T);
  });
}
function crossClosed(tr, c, s) {
  return s >= c.s - 4 && s <= c.s + 5 + tr.L / 30 + 0.3;
}
/* Welche Bahnübergänge sind zu? Liefert Set "x,y" */
function closedCrossings(W, ts) {
  const out = new Set();
  (W.trains || []).forEach((tr, j) =>
    tr.cross.forEach(c => {
      if (crossClosed(tr, c, ts[j])) out.add(c.tile.x + "," + c.tile.y);
    })
  );
  return out;
}
const center = t =>
  t.wabe
    ? [TILE * (t.x + t.y / 2 - WABEN_X + 0.5), t.y * WABE_H + WABE_R]
    : [t.x * TILE + TILE / 2, t.y * TILE + TILE / 2];
const edgeMid = (t, d) => {
  const c = center(t);
  return [c[0] + (UV[d][0] * TILE) / 2, c[1] + (UV[d][1] * TILE) / 2];
};
/* Kurve von Seite e nach x: Mittelpunkt C, Radius R, Anfangswinkel a0, Drehung da. Kachel: Viertelkreis;
   Wabe: sanfte Kurve (Sechstelkreis, R 130) oder enge Kurve zwischen Nachbarseiten (Drittelkreis, R 43). */
function bogen(t, e, x) {
  const c = center(t),
    cos = UV[e][0] * UV[x][0] + UV[e][1] * UV[x][1],
    k = TILE / 2 / (1 + cos),
    C = [c[0] + (UV[e][0] + UV[x][0]) * k, c[1] + (UV[e][1] + UV[x][1]) * k],
    a = edgeMid(t, e),
    b = edgeMid(t, x),
    a0 = Math.atan2(a[1] - C[1], a[0] - C[0]),
    a1 = Math.atan2(b[1] - C[1], b[0] - C[0]);
  let da = a1 - a0;
  if (da > Math.PI) da -= 2 * Math.PI;
  if (da < -Math.PI) da += 2 * Math.PI;
  return { C, R: t.wabe ? Math.hypot(a[0] - C[0], a[1] - C[1]) : TILE / 2, a0, da };
}
/* Felder auf einer Kachel: gerade 5, Kurve 4 (Wabe: sanfte Kurve 5, enge 3) */
const felderN = (t, e, x) => (OPP[e] === x ? 5 : t.wabe ? (OPP[e] === RIGHTOF[x] || OPP[e] === LEFTOF[x] ? 5 : 3) : 4);
/* Länge eines Abschnitts auf dem eigenen Netz (Kacheln rechnen wie bisher immer mit 5) */
const netzN = sg => (sg.tile && sg.tile.wabe && sg.n) || 5;
/* ---------- Kreisel (Minikreisel, eine Kachel) ----------
   Fahrbahn im Ring 40 mm breit, Mittellinie Radius 44 mm, Insel mit gepflastertem Rand (lange Fahrzeuge dürfen darüber).
   Man fährt gegen den Uhrzeigersinn (auf der Karte), rechts hinein, rechts hinaus. Wer drin ist, hat Vortritt.
   Weg von Einfahrt e zu Ausfahrt x: weicher Bogen in den Ring, im Ring rundherum, weicher Bogen hinaus (auch Wenden: x = e). */
/* Felder fest, für alle Strassenarten gleich: der Ring ist in 8 Achtel geteilt (Grenzen 22,5° neben jedem Arm).
   1 Feld vor der Einfahrt (bis zur Wartelinie: gerade quer über den Arm, die Enden auf dem Aussenrand), 1 Feld Einfahrt (bis zur ersten Achtel-Grenze),
   je 1 Feld pro Ring-Achtel dazwischen, 1 Feld Ausfahrt. Rechts 4, geradeaus 6, links 8, wenden 10. */
const KREISEL = {
  R: 44,
  HW: 20,
  INSEL: 16,
  PFLASTER: 8,
  D: Math.PI / 8,
  V: 20,
  WARTE: 0
};
const KP = new Map();
function kreiselPath(t, e, x) {
  const key = t.x + "," + t.y + e + x;
  if (KP.has(key) && KP.get(key).kind === t.kind) return KP.get(key);
  const c = center(t),
    R = KREISEL.R,
    th = d => Math.atan2(DIR[d][1], DIR[d][0]),
    t1 = th(e) - KREISEL.D,
    t2 = th(x) + KREISEL.D,
    ring = a => [c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R],
    tang = a => [Math.sin(a), -Math.cos(a)];
  let span = (((t1 - t2) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  if (span < 0.05) span += 2 * Math.PI;
  const hwE = STREETS[armKind(t, e)].w / 2,
    hwX = STREETS[armKind(t, x)].w / 2,
    pts = [],
    add = (px, py, tx, ty, hw) => {
      const q = pts[pts.length - 1],
        L = q ? q.L + Math.hypot(px - q.x, py - q.y) : 0;
      const n = Math.hypot(tx, ty) || 1;
      pts.push({ x: px, y: py, tx: tx / n, ty: ty / n, hw, L });
    },
    bez = (P0, P1, P2, P3, h0, h1, first) => {
      for (let k = first ? 0 : 1; k <= 24; k++) {
        const u = k / 24,
          a = (1 - u) ** 3,
          b = 3 * (1 - u) ** 2 * u,
          cc = 3 * (1 - u) * u * u,
          d = u ** 3;
        const px = a * P0[0] + b * P1[0] + cc * P2[0] + d * P3[0],
          py = a * P0[1] + b * P1[1] + cc * P2[1] + d * P3[1],
          tx = 3 * (1 - u) ** 2 * (P1[0] - P0[0]) + 6 * (1 - u) * u * (P2[0] - P1[0]) + 3 * u * u * (P3[0] - P2[0]),
          ty = 3 * (1 - u) ** 2 * (P1[1] - P0[1]) + 6 * (1 - u) * u * (P2[1] - P1[1]) + 3 * u * u * (P3[1] - P2[1]),
          q = u * u * (3 - 2 * u);
        add(px, py, tx, ty, h0 + (h1 - h0) * q);
      }
    };
  const E0 = edgeMid(t, e),
    ain = [-DIR[e][0], -DIR[e][1]],
    P1 = ring(t1),
    T1 = tang(t1);
  bez(E0, [E0[0] + ain[0] * 20, E0[1] + ain[1] * 20], [P1[0] - T1[0] * 12, P1[1] - T1[1] * 12], P1, hwE, KREISEL.HW, true);
  const L1 = pts[pts.length - 1].L,
    /* Wartelinie: gerade quer über den Arm, ihre Enden stossen auf den Aussenrand des Rings */
    ro = KREISEL.R + KREISEL.HW,
    ew = Math.sqrt(Math.max(0, ro * ro - hwE * hwE)),
    iw = pts.findIndex(q => (q.x - c[0]) * DIR[e][0] + (q.y - c[1]) * DIR[e][1] <= ew),
    Lw = iw > 0 ? pts[iw].L : L1 * 0.3;
  const steps = Math.max(2, Math.ceil(span / 0.08));
  for (let k = 1; k <= steps; k++) {
    const a = t1 - (span * k) / steps,
      p = ring(a),
      tg = tang(a);
    add(p[0], p[1], tg[0], tg[1], KREISEL.HW);
  }
  const P2 = ring(t2),
    T2 = tang(t2),
    X0 = edgeMid(t, x),
    aout = DIR[x];
  const L2 = pts[pts.length - 1].L;
  bez(P2, [P2[0] + T2[0] * 12, P2[1] + T2[1] * 12], [X0[0] - aout[0] * 20, X0[1] - aout[1] * 20], X0, KREISEL.HW, hwX, false);
  const achtel = Math.max(0, Math.round(span / (Math.PI / 4))),
    out = { pts, len: pts[pts.length - 1].L, kind: t.kind, L1, L2, n: achtel + 3, ring: achtel, Lw };
  KP.set(key, out);
  return out;
}
function kreiselPoint(t, e, x, u) {
  /* u (0..1) über feste Felder: Feld 1 bis zur Wartelinie, Feld 2 Einfahrt, dann die Ring-Achtel, zuletzt die Ausfahrt */
  const P = kreiselPath(t, e, x),
    fF = Math.max(0, Math.min(1, u)) * P.n,
    d =
      fF <= 1
        ? fF * P.Lw
        : fF <= 2
          ? P.Lw + (fF - 1) * (P.L1 - P.Lw)
          : fF >= P.n - 1
            ? P.L2 + (fF - (P.n - 1)) * (P.len - P.L2)
            : P.L1 + ((fF - 2) / Math.max(1, P.ring)) * (P.L2 - P.L1);
  let lo = 0,
    hi = P.pts.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (P.pts[m].L <= d) lo = m;
    else hi = m;
  }
  const a = P.pts[lo],
    b = P.pts[hi],
    f = b.L > a.L ? (d - a.L) / (b.L - a.L) : 0;
  return {
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    tx: a.tx + (b.tx - a.tx) * f,
    ty: a.ty + (b.ty - a.ty) * f,
    hw: a.hw + (b.hw - a.hw) * f
  };
}
/* Punkt auf einer Kachel bei Anteil u von Einfahrt e nach Ausfahrt x */
function segPoint(t, e, x, u) {
  if (t.kreisel && e && x) return kreiselPoint(t, e, x, u);
  if (OPP[e] === x) {
    const a = edgeMid(t, e),
      b = edgeMid(t, x);
    return { x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, tx: UV[x][0], ty: UV[x][1] };
  }
  const { C, R, a0, da } = bogen(t, e, x),
    ang = a0 + da * u,
    sg = Math.sign(da);
  return { x: C[0] + Math.cos(ang) * R, y: C[1] + Math.sin(ang) * R, tx: -Math.sin(ang) * sg, ty: Math.cos(ang) * sg, sg };
}
/* Strassenstück hinter dem Start (in Fahrtrichtung geordnet, endet mit der Startkachel). Folgt der Strasse: geradeaus wenn möglich, sonst der Kurve. */
function backSegs(W, t0, d0) {
  const out = [];
  let t = t0,
    x = d0,
    len = 0;
  for (let g = 0; g < 6 && t && len < 15; g++) {
    const ar = t.arms || [];
    if (!ar.includes(x)) break;
    const e = ar.includes(OPP[x]) ? OPP[x] : ar.filter(a => a !== x)[0];
    if (!e) break;
    const n = felderN(t, e, x);
    out.unshift({ tile: t, entry: e, exit: x, n });
    len += n;
    const nt = roadNb(W, t, e);
    if (!nt || !(nt.arms || []).includes(OPP[e])) break;
    t = nt;
    x = OPP[e];
  }
  return out;
}
/* Weg als kleine Daten (fürs Netz) und zurück */
function routeJSON(r) {
  return r && r.segs
    ? {
        segs: r.segs.map(s => ({
          x: s.tile.x,
          y: s.tile.y,
          ...(s.tile.eb ? { eb: s.tile.eb } : {}),
          entry: s.entry || null,
          exit: s.exit || null,
          mark: s.mark ? s.mark.name : null,
          goal: !!s.goal,
          off: !!s.off
        })),
        turned: !!r.turned,
        entry0: r.entry0 || null,
        exit0: r.exit0 || null
      }
    : null;
}
function routeRestore(W, j) {
  if (!j) return null;
  const segs = j.segs.map(s => {
    const o = { tile: (s.eb === "weg" ? W.wegNetz || {} : s.eb ? W.ebenen[s.eb] : W.tiles)[s.x + "," + s.y], entry: s.entry, exit: s.exit };
    if (s.mark && placeOrVia(W, s.mark)) o.mark = placeOrVia(W, s.mark);
    if (s.goal) o.goal = true;
    if (s.off) o.off = true;
    return o;
  });
  if (segs.some(s => !s.tile)) return null;
  const r = geometry(W, segs, []);
  r.turned = j.turned;
  r.entry0 = j.entry0;
  r.exit0 = j.exit0;
  return r;
}
function geometry(W, segs, stops, rail) {
  const wAt = (t, e, x, u) => (rail ? { hl: 20, hr: 20 } : widthAt(t, e, x, u)),
    lim = t => (rail ? (t && (t.fk === "rollweg" || t.fk === "vorfeld" || t.fk === "gate") ? 20 : 60) : limit(t));
  const S = [];
  let s = 0,
    m = 0;
  const push = (x, y, tx, ty, hl, hr, t, v, isl, bR, bL, vel, drei, weg) => {
    if (S.length) {
      const p = S[S.length - 1];
      m += Math.hypot(x - p.x, y - p.y);
    }
    S.push({ x, y, tx, ty, s, m, hl, hr, t, v, isl: !!isl, bR: bR || 0, bL: bL || 0, vel: !!vel, drei: drei || 0, weg: weg ?? (t && t.eb === "weg" ? 1 : 0) });
  };
  const first = segs[0],
    d0 = first.exit,
    c0 = edgeMid(first.tile, d0),
    [dx, dy] = UV[d0];
  const w0 = wAt(first.tile, null, d0, 1);
  const NB = Math.round(15 / STEP);
  /* Hinter dem Start: der Strasse rückwärts folgen (auch durch Kurven). Wo die Strasse aufhört, geht es gerade weiter, aber mit Tempo 0: dort darf niemand rückwärts hin. */
  const back = rail ? [] : backSegs(W, first.tile, d0);
  let tot = 0;
  back.forEach(b => (tot += b.n));
  const BP = [];
  {
    let s1 = -tot;
    back.forEach(b => {
      const K = Math.round(b.n / STEP);
      for (let k = 1; k <= K; k++) {
        const u = k / K,
          q = segPoint(b.tile, b.entry, b.exit, u),
          w = wAt(b.tile, b.entry, b.exit, u);
        BP.push({ s: s1 + u * b.n, x: q.x, y: q.y, tx: q.tx, ty: q.ty, hl: w.hl, hr: w.hr, t: b.tile, v: lim(b.tile), w });
      }
      s1 += b.n;
    });
  }
  const bp = BP.length ? BP[0] : null,
    bx = bp ? bp.x : c0[0],
    by = bp ? bp.y : c0[1],
    btx = bp ? bp.tx : dx,
    bty = bp ? bp.ty : dy,
    bs = bp ? bp.s : 0;
  for (let k = -NB; k < 0; k++) {
    const sk = k * STEP;
    s = sk;
    if (sk > bs - 1e-6 && BP.length) {
      const q = BP[Math.max(0, Math.min(BP.length - 1, Math.round((sk - BP[0].s) / STEP)))];
      /* Busspur, Insel usw. auch hinter dem Start: sonst steht ein langer Bus am Start schräg (Busspur als eigene Spur gezählt) */
      push(q.x, q.y, q.tx, q.ty, q.hl, q.hr, q.t, q.v, q.w.isl, q.w.bR, q.w.bL, q.w.vel, q.w.drei, q.w.weg);
    } else {
      const d = (bs - sk) * 30;
      push(
        bx - btx * d,
        by - bty * d,
        btx,
        bty,
        w0.hl,
        w0.hr,
        first.tile,
        rail || (!back.length && k >= -Math.round(5 / STEP)) ? lim(first.tile) : 0
      );
    }
  }
  {
    const L0 = S[S.length - 1];
    let acc = -STEP * 30;
    L0.m = acc;
    for (let i = S.length - 2; i >= 0; i--) {
      acc -= Math.hypot(S[i + 1].x - S[i].x, S[i + 1].y - S[i].y);
      S[i].m = acc;
    }
  }
  m = S[S.length - 1].m;
  const marks = [];
  let goalS = 0,
    edgeS = null;
  segs.slice(1).forEach((seg, i) => {
    const t = seg.tile,
      e = seg.entry,
      x = seg.exit || OPP[e],
      straight = OPP[e] === x,
      n = felderN(t, e, x),
      startS = Math.round(s);
    if (seg.mark)
      marks.push({ name: seg.mark.name, line: seg.mark.line, kind: seg.mark.kind, s0: startS, tile: t, entry: e, exit: seg.exit });
    if (!rail && t.kreisel && e) {
      /* Kreisel: auf dem Bogen hinein, im Ring gegen den Uhrzeigersinn, hinaus (auch wenden) */
      const P = kreiselPath(t, e, x),
        n2 = P.n;
      seg.s0 = startS;
      seg.n = n2;
      seg.kreisel = true;
      if (x === e) seg.uturn = true;
      const K = Math.round(n2 / STEP);
      for (let k = 1; k <= K; k++) {
        const u = k / K,
          q = kreiselPoint(t, e, x, u);
        s = startS + u * n2;
        push(q.x, q.y, q.tx, q.ty, q.hw, q.hw, t, KREISEL.V);
      }
      if (seg.goal || !seg.exit) {
        if (!goalS) goalS = startS + 2;
      }
      if (seg.off) edgeS = startS + n2;
      return;
    }
    if (!rail && seg.exit && seg.exit === e) {
      /* Sackgasse mit Wendeplatz: hinein, einmal um den Kreisel, wieder hinaus */
      const c = center(t),
        a = [-UV[e][0], -UV[e][1]],
        R = WENDE_R,
        E = edgeMid(t, e),
        Pi = [c[0] - a[0] * R, c[1] - a[1] * R],
        L1 = Math.hypot(Pi[0] - E[0], Pi[1] - E[1]),
        L2 = 2 * Math.PI * R,
        tot = 2 * L1 + L2,
        n2 = Math.max(1, Math.round(tot / 30)),
        th0 = Math.atan2(-a[1], -a[0]),
        hw = STREETS[t.kind].w / 2;
      seg.s0 = startS;
      seg.n = n2;
      seg.uturn = true;
      const K = Math.round(n2 / STEP);
      for (let k = 1; k <= K; k++) {
        const u = k / K,
          d = u * tot;
        s = startS + u * n2;
        let px, py, tx, ty;
        if (d < L1) {
          px = E[0] + a[0] * d;
          py = E[1] + a[1] * d;
          tx = a[0];
          ty = a[1];
        } else if (d < L1 + L2) {
          const th = th0 - (d - L1) / R;
          px = c[0] + Math.cos(th) * R;
          py = c[1] + Math.sin(th) * R;
          tx = Math.sin(th);
          ty = -Math.cos(th);
        } else {
          const d3 = d - L1 - L2;
          px = Pi[0] - a[0] * d3;
          py = Pi[1] - a[1] * d3;
          tx = -a[0];
          ty = -a[1];
        }
        push(px, py, tx, ty, hw, hw, t, 20);
      }
      if (seg.goal) {
        if (!goalS) goalS = startS + 2;
      }
      if (seg.off) edgeS = startS + n2;
      return;
    }
    seg.s0 = startS;
    seg.n = n;
    for (let k = 1; k <= Math.round(n / STEP); k++) {
      const u = k / Math.round(n / STEP);
      s = startS + u * n;
      const { x: px, y: py, tx, ty, sg: sgTurn = 0 } = segPoint(t, e, x, u);
      const w = wAt(t, e, x, u);
      push(px, py, tx, ty, w.hl, w.hr, t, lim(t), w.isl, w.bR, w.bL, w.vel, w.drei, w.weg);
      if (!straight && !rail) {
        const P = S[S.length - 1];
        P.turn = sgTurn;
        P.cu = u;
        if (t.wabe) P.rc = bogen(t, e, x).R;
      }
    }
    if (seg.goal || !seg.exit) {
      if (!goalS) goalS = startS + 2;
    }
    if (seg.off) edgeS = startS + n;
  });
  if (rail) {
    const p = S[S.length - 1],
      s1 = s;
    for (let k = 1; k <= NB; k++) {
      s = s1 + k * STEP;
      push(p.x + p.tx * k * STEP * 30, p.y + p.ty * k * STEP * 30, p.tx, p.ty, 20, 20, p.t, 60);
    }
    s = s1;
  }
  if (!rail && edgeS != null) {
    const p = S[S.length - 1],
      s1 = s;
    for (let k = 1; k <= NB; k++) {
      s = s1 + k * STEP;
      push(p.x + p.tx * k * STEP * 30, p.y + p.ty * k * STEP * 30, p.tx, p.ty, p.hl, p.hr, p.t, p.v);
    }
    s = s1;
  }
  const stopsOut = marks
    .filter(k => k.kind === "halt")
    .map(k => ({ name: k.name, line: k.line, s0: k.s0 + 2, s1: k.s0 + 3, tile: k.tile }));
  return { S, segs, goalS, edgeS, stops: stopsOut, marks, total: s };
}
function limit(t) {
  if (t.kreisel) return KREISEL.V;
  const v = Math.min(STREETS[t.kind].v, t.tempo || 999);
  return t.arms.length === 2 && OPP[t.arms[0]] === t.arms[1] && !STREETS[t.kind].bridge ? v : Math.min(v, 30);
}
/* halbe Breiten links und rechts der Fahrtrichtung */
function widthAt(t, e, x, u) {
  /* Von der Strasse auf den Weg und umgekehrt: die Breite geht über die halbe Kachel ineinander über */
  if (t.wegArme && (wegArm(t, e) || wegArm(t, x))) {
    const b = d => (d && !wegArm(t, d) ? STREETS[t.kind].w : STREETS[t.wegArt].w),
      q = Math.max(0, Math.min(1, (u - 0.2) / 0.6)),
      f = q * q * (3 - 2 * q),
      von = e ? b(e) : b(x),
      w = (von + (b(x) - von) * f) / 2,
      a = e && !wegArm(t, e) ? 0 : 1,
      z = wegArm(t, x) ? 1 : 0;
    return { hl: w, hr: w, isl: false, bR: 0, bL: 0, vel: false, drei: 0, weg: a + (z - a) * f };
  }
  let w = STREETS[t.kind].w;
  if (t.quer && x) {
    const wx = STREETS[armKind(t, x)].w,
      we = e ? STREETS[armKind(t, e)].w : wx,
      q = Math.max(0, Math.min(1, (u - 0.3) / 0.4));
    w = we + (wx - we) * (q * q * (3 - 2 * q));
  }
  if (t.to && e) {
        const wa = STREETS[t.kind].w,
      wb = STREETS[t.to].w,
      q = Math.max(0, Math.min(1, (u * TILE - 65) / 20));
    w = (t.wabe ? e === t.arms[0] : e === "W" || e === "N") ? wa + (wb - wa) * q : wb + (wa - wb) * q;
  }
  let hl = w / 2,
    hr = w / 2;
  if (t.bay && e && OPP[e] === x) {
    const pos = u * TILE;
    let f = 0;
    if (pos >= 25 && pos < 45) f = (pos - 25) / 20;
    else if (pos >= 45 && pos <= 105) f = 1;
    else if (pos > 105 && pos <= 125) f = 1 - (pos - 105) / 20;
    const travel = x;
    if (RIGHTOF[travel] === t.bay) hr += MASSE.AUSWEICH * f;
    else if (LEFTOF[travel] === t.bay) hl += MASSE.AUSWEICH * f;
  }
  let bR = 0,
    bL = 0;
  if (t.bus && e && OPP[e] === x) {
    const pos = u * TILE,
      nb = t.busNb || {};
    const fa = nb[e] ? 1 : Math.max(0, Math.min(1, (pos - 10) / 30)),
      fb = nb[x] ? 1 : Math.max(0, Math.min(1, (TILE - 10 - pos) / 30)),
      f = Math.min(fa, fb);
    if (RIGHTOF[x] === t.bus) {
      bR = sideW(t) * f;
      hr += bR;
    } else if (LEFTOF[x] === t.bus) {
      bL = sideW(t) * f;
      hl += bL;
    }
  }
  let isl = false;
  if ((t.insel || t.eng) && e && OPP[e] === x) {
    const f = obstF(u * TILE);
    if (t.insel) {
      hr = hr + (INSEL / 2) * f;
      hl = hl * (1 - f) - (INSEL / 2) * f;
      isl = f > 0;
    } else {
      if (RIGHTOF[x] === t.eng) hr -= ENG * f;
      else if (LEFTOF[x] === t.eng) hl -= ENG * f;
    }
  }
  /* Autostrasse: in Richtung «zwei» zwei Spuren (rechts und Mitte), in der Gegenrichtung eine */
  const drei = STREETS[t.kind].drei && x ? (zweiOf(t) === x ? 2 : 1) : 0;
  return { hl, hr, isl, bR, bL, vel: !!t.velo, drei };
}
/* Richtung mit zwei Spuren: wie angegeben, sonst nach Osten bzw. nach Süden */
function zweiOf(t) {
  if (t.zwei && t.arms.includes(t.zwei)) return t.zwei;
  if (t.wabe) return ["B", "C", "D"].find(d => t.arms.includes(d)) || t.arms[0];
  return t.arms.includes("E") ? "E" : t.arms.includes("S") ? "S" : t.arms[0];
}
/* Verkehrsinsel (Mitte) und Einengung (Seite): ein Feld lang, mit Anlauf */
const INSEL = MASSE.INSEL,
  ENG = MASSE.ENG;
function obstF(pos) {
  if (pos >= 35 && pos < 55) return (pos - 35) / 20;
  if (pos >= 55 && pos <= 95) return 1;
  if (pos > 95 && pos <= 115) return 1 - (pos - 95) / 20;
  return 0;
}

/* ---------- Fahrzeug auf der Route ---------- */
function sample(R, s) {
  const S = R.S,
    i0 = Math.round((s - S[0].s) / STEP);
  const i = Math.max(0, Math.min(S.length - 1, i0));
  return S[i];
}
function sampleByM(R, mm) {
  const S = R.S;
  let lo = 0,
    hi = S.length - 1;
  if (mm <= S[0].m) return S[0];
  if (mm >= S[hi].m) return S[hi];
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (S[mid].m < mm) lo = mid;
    else hi = mid;
  }
  return S[hi];
}
/* Gelenkfahrzeuge: Anteile der Teile an der Länge. Alle anderen sind starr.
   Gelenkbus: zwei sichtbare Teile (vorne 56 %, hinten 44 %) mit einem Gelenk. Jeder Teil besteht innen aus zwei Stücken,
   damit er sich in der Kurve mit der Spur biegt und nicht auf die andere Strassenseite ausholt (Meldung 20.11.2026). */
const PARTS = { gelenkbus: [0.28, 0.28, 0.22, 0.22], tram: [0.2, 0.2, 0.2, 0.2, 0.2], zug: [0.25, 0.25, 0.25, 0.25] };
const INNER = { gelenkbus: [true, false, true] }; /* true: Übergang innerhalb eines sichtbaren Teils (kein Gelenk) */
const isInner = (v, k) => !!(INNER[v.key] && INNER[v.key][k]);
/* Zeichnen: Stücke mit Länge, Lage und Rolle. Am Gelenk und an den Enden 1,5 Lücke, innen 1 Überlappung. */
function partDraw(v, parts) {
  const n = parts.length;
  if (n < 2) return [{ cx: parts[0].cx, cy: parts[0].cy, ang: parts[0].ang, len: v.L, first: true, last: true, joint: false }];
  return parts.map((P, k) => {
    const gF = k > 0 && isInner(v, k - 1) ? -0.5 : 1.5,
      gB = k < n - 1 && isInner(v, k) ? -0.5 : 1.5,
      sh = (gB - gF) / 2;
    return {
      cx: P.cx + Math.cos(P.ang) * sh,
      cy: P.cy + Math.sin(P.ang) * sh,
      ang: P.ang,
      len: P.Lp - gF - gB,
      first: k === 0,
      last: k === n - 1,
      joint: k > 0 && !isInner(v, k - 1),
      inner: [k > 0 && isInner(v, k - 1), k < n - 1 && isInner(v, k)]
    };
  });
}
const partsOf = v => (PARTS[v.key] || [1]).map(f => f * v.L);
/* Lange starre Teile (ab 80 mm) holen in der Kurve aus: Abstand vom Kurvenmittelpunkt so, dass der Teil möglichst mittig in der Strasse liegt. */
const LONG = 80,
  _cr = {};
function curveFit(L, W, hw, RC = TILE / 2) {
  const k = L + "|" + W + "|" + hw + "|" + RC;
  if (_cr[k]) return _cr[k];
  const Ri = RC - hw,
    Ro = RC + hw,
    h = L / 2,
    inn = R => Math.sqrt(Math.max(0, R * R - h * h)) - W / 2,
    out = R => Math.hypot(h, Math.sqrt(Math.max(0, R * R - h * h)) + W / 2);
  const bis = (f, a, b) => {
    for (let i = 0; i < 40; i++) {
      const m = (a + b) / 2;
      if (f(m)) b = m;
      else a = m;
    }
    return (a + b) / 2;
  };
  const hi = RC + hw + L,
    Rlo = bis(R => inn(R) >= Ri + 1, h, hi),
    Rhi = bis(R => out(R) > Ro - 1, h, hi),
    Rmid = bis(R => inn(R) - Ri - (Ro - out(R)) >= 0, h, hi);
  return (_cr[k] = { Rlo, Rhi, R: Rmid, fits: Rlo <= Rhi + 0.5 });
}
function curveBlend(p) {
  return p.turn ? Math.max(0, Math.min(1, Math.min(p.cu, 1 - p.cu) / 0.25)) : 0;
}
/* Abstand vom Strassenrand für Leute zu Fuss; auf Brücken bleiben sie auf der Fahrbahn, daneben ist nichts */
const NEBEN = 8;
const aufBruecke = t => !!t && (t.eb === "oben" || t.eb === "unten" || !!STREETS[t.kind].bridge);
function lane(v, p, ov, Lp, cv) {
  const room = p.hl + p.hr;
  let o;
  /* zu Fuss: auf dem Weg rechts, an der Strasse auf dem Trottoir gleich neben der Fahrbahn */
  if (v.t.fuss) {
    o = p.weg * (p.hr - v.W / 2 - 0.5) + (1 - p.weg) * (p.hr + (aufBruecke(p.t) ? -v.W / 2 - 0.5 : NEBEN));
    return { x: p.x - p.ty * o, y: p.y + p.tx * o, ok: true };
  }
  if (p.isl && ov > 0) ov = 0;
  /* Autostrasse in der Richtung mit nur einer Spur: die Mittelspur gehört der Gegenrichtung */
  if (p.drei === 1 && ov > 0) ov = 0;
  if (Lp == null) Lp = partsOf(v)[0];
  const onVelo = p.vel && v.key === "velo",
    hrN = onVelo ? p.hr : p.hr - (p.bR || 0),
    hlN = p.hl - (p.bL || 0);
  if (hrN + hlN >= v.W + 1) {
    o = hrN - v.W / 2 - 0.5;
    if (ov > 0) {
      /* Autostrasse: «Überholen» heisst in die Mittelspur (die Mitte der Fahrbahn), nie auf die Gegenspur */
      const ol = p.drei ? (hrN - hlN) / 2 : v.W / 2 + 0.5 - hlN;
      o = o + (ol - o) * ov;
    } else if (ov < 0 && p.bR > 0 && !p.vel) {
      const ob = p.hr - v.W / 2 - 0.5;
      o = o + (ob - o) * -ov;
    }
  } else o = (hrN - hlN) / 2;
  const b = cv ? cv.b : Lp >= LONG ? curveBlend(p) : 0,
    turn = cv ? cv.turn : p.turn,
    hw = cv ? cv.hw : (p.hl + p.hr) / 2,
    RC = (cv ? cv.rc : p.rc) || TILE / 2;
  if (b > 0) {
    const cf = curveFit(Lp, v.W, hw, RC),
      Rn = RC - turn * o,
      R = cf.fits ? Math.max(cf.Rlo, Math.min(cf.Rhi, Rn)) : cf.R,
      oc = -turn * (R - RC);
    o = o + (oc - o) * b;
  }
  return { x: p.x - p.ty * o, y: p.y + p.tx * o, ok: room >= v.W - 0.01 };
}
function rect(f, r, W) {
  let ax = f.x - r.x,
    ay = f.y - r.y;
  const len = Math.hypot(ax, ay) || 1;
  ax /= len;
  ay /= len;
  const nx = -ay,
    ny = ax,
    h = W / 2;
  return {
    f,
    r,
    ax,
    ay,
    cx: (f.x + r.x) / 2,
    cy: (f.y + r.y) / 2,
    ang: Math.atan2(ay, ax),
    len,
    rad: Math.hypot(len / 2, h) /* Umkreis: für den schnellen Test, ob sich zwei überhaupt nahe sind */,
    poly: [
      [f.x + nx * h, f.y + ny * h],
      [f.x - nx * h, f.y - ny * h],
      [r.x - nx * h, r.y - ny * h],
      [r.x + nx * h, r.y + ny * h]
    ]
  };
}
function bodyAt(v, s, ov) {
  const R = v.route,
    F = sample(R, s),
    Ls = partsOf(v);
  let ok = true,
    m = F.m;
  const parts = [];
  for (const Lp of Ls) {
    const A = sampleByM(R, m),
      Bq = sampleByM(R, m - Lp);
    let cv = null;
    if (Lp >= LONG && !v.t.rail) {
      let n = 0,
        best = null;
      for (let mm = m - Lp; mm <= m; mm += 5) {
        const q = sampleByM(R, mm);
        if (q.turn) {
          n++;
          if (!best || Math.abs(q.cu - 0.5) < Math.abs(best.cu - 0.5)) best = q;
        }
      }
      if (best) cv = { b: Math.min(1, (n * 5) / 40), turn: best.turn, hw: (best.hl + best.hr) / 2, rc: best.rc };
    }
    let f = lane(v, A, ov, Lp, cv),
      r = lane(v, Bq, ov, Lp, cv);
    /* Gelenkbus: jeder Teil liegt mit seiner Mitte auf der eigenen Spur, nicht nur mit den Enden (so schneidet er die Kurve kaum) */
    if (!cv && Ls.length > 1 && !v.t.rail) {
      const M = lane(v, sampleByM(R, m - Lp / 2), ov, Lp),
        dx = (M.x - (f.x + r.x) / 2) / 2,
        dy = (M.y - (f.y + r.y) / 2) / 2;
      f = { ...f, x: f.x + dx, y: f.y + dy };
      r = { ...r, x: r.x + dx, y: r.y + dy };
    }
    if (!f.ok || !r.ok) ok = false;
    if (cv && cv.b > 0.5 && !curveFit(Lp, v.W, cv.hw, cv.rc).fits) ok = false;
    const P = rect(f, r, v.W);
    P.Lp = Lp;
    parts.push(P);
    m -= Lp;
  }
  for (let mm = F.m - v.L + 10; mm < F.m; mm += 12) {
    if (!lane(v, sampleByM(R, mm)).ok) {
      ok = false;
      break;
    }
  }
  const P0 = parts[0],
    PL = parts[parts.length - 1],
    mid = parts[Math.floor(parts.length / 2)];
  const B = { ...P0, r: PL.r, ok, tile: F.t, parts, polys: parts.map(q => q.poly), wo: [R, F.m, v.L] };
  if (parts.length > 1) {
    B.cx = parts.length % 2 ? mid.cx : (P0.cx + PL.cx) / 2;
    B.cy = parts.length % 2 ? mid.cy : (P0.cy + PL.cy) / 2;
  }
  return B;
}
/* Für die Simulation: dieselbe Stelle kommt beim Ausprobieren sehr oft vor, darum merken.
   Pro Fahrzeug und Weg; ändert sich der Weg (neuer Auftrag), gilt der Speicher nicht mehr. */
const BC = new WeakMap();
function bodyAtC(v, s, ov) {
  let c = BC.get(v);
  if (!c || c.route !== v.route || c.W !== v.W || c.L !== v.L) BC.set(v, (c = { route: v.route, W: v.W, L: v.L, m: new Map() }));
  const k = s + "|" + (ov || 0);
  let b = c.m.get(k);
  if (!b) {
    if (c.m.size > 6000) c.m.clear();
    b = bodyAt(v, s, ov);
    c.m.set(k, b);
  }
  return b;
}
function touch(A, B) {
  const PA = A.parts || [A],
    PB = B.parts || [B];
  for (const a of PA) for (const b of PB) if (touch1(a, b)) return !getrennt(A, B);
  return false;
}
/* Verschiedene Ebenen: Auf allen gemeinsamen Kacheln liegt der eine oben (Brücke, Luft) und der andere unten (Tunnel) → keine Berührung */
function lagenVon(B) {
  if (B.lg) return B.lg;
  const [R, m, L] = B.wo,
    lg = new Map();
  for (let mm = m - L; mm <= m + 0.1; mm += 10) {
    const t = sampleByM(R, Math.min(mm, m)).t;
    if (t) lg.set(t.x + "," + t.y, t.eb || "");
  }
  return (B.lg = lg);
}
/* Auf welcher Ebene fährt das Fahrzeug (für die Zeichnung)? "" = normale Karte, sonst tief, unten, oben oder luft */
function ebeneVon(B) {
  if (!B.wo) return "";
  const e = [...lagenVon(B).values()];
  return e.find(q => q === "luft" || q === "oben") || e[e.length >> 1] || "";
}
function getrennt(A, B) {
  if (!A.wo || !B.wo) return false;
  const a = lagenVon(A),
    b = lagenVon(B);
  let gemeinsam = false;
  for (const [k, e] of a)
    if (b.has(k)) {
      if (b.get(k) === e) return false;
      gemeinsam = true;
    }
  return gemeinsam;
}
function touch1(A, B) {
  if (A.rad != null && B.rad != null) {
    const dx = A.cx - B.cx,
      dy = A.cy - B.cy,
      d = A.rad + B.rad + 2 * GAP; /* Wachsen um GAP/2 je Richtung: höchstens GAP·√2/2 pro Fahrzeug */
    if (dx * dx + dy * dy > d * d) return false; /* weit auseinander: sicher keine Berührung */
  }
  const grow = (P, a) => {
    const g = GAP / 2,
      cx = a.cx,
      cy = a.cy;
    return P.map(([x, y]) => {
      const dx = x - cx,
        dy = y - cy,
        ax = a.ax,
        ay = a.ay;
      const along = dx * ax + dy * ay,
        across = dx * -ay + dy * ax;
      const a2 = along + Math.sign(along) * g,
        c2 = across + Math.sign(across) * g;
      return [cx + a2 * ax - c2 * ay, cy + a2 * ay + c2 * ax];
    });
  };
  const P = grow(A.poly, A),
    Q = grow(B.poly, B);
  for (const poly of [P, Q])
    for (let i = 0; i < 4; i++) {
      const [x1, y1] = poly[i],
        [x2, y2] = poly[(i + 1) % 4],
        nx = y2 - y1,
        ny = x1 - x2;
      let a0 = 1e9,
        a1 = -1e9,
        b0 = 1e9,
        b1 = -1e9;
      P.forEach(([x, y]) => {
        const d = x * nx + y * ny;
        a0 = Math.min(a0, d);
        a1 = Math.max(a1, d);
      });
      Q.forEach(([x, y]) => {
        const d = x * nx + y * ny;
        b0 = Math.min(b0, d);
        b1 = Math.max(b1, d);
      });
      if (a1 <= b0 || b1 <= a0) return false;
    }
  return true;
}

/* ---------- Runden ---------- */
function newStates(W) {
  return frachtNachRunde(
    W,
    anlagenStart(
      W,
      W.vehicles.map(v => ({
        s: v.s0 || 0,
        arrived: false,
        gone: false,
        stopIdx: 0,
        ln: 0,
        ...(v.lotStart || v.ab > W.start ? { lot: true } : {}),
        ...(v.ab > W.start ? { noch: v.ab - W.start } : {})
      }))
    )
  );
}
/* ===== Fracht und Reisende (Alles zusammen, 17.12.2026) =====
   Ein Container oder eine reisende Person wird von Fahrzeug zu Fahrzeug weitergegeben (W.fracht[k].kette = Fahrzeug-Indizes).
   Wer in der Kette später kommt, wartet am Start (st.fw = Index des Vorgängers), bis der Vorgänger angekommen ist.
   Wo die Fracht gerade ist, folgt allein aus «angekommen»: beim ersten Fahrzeug der Kette, das noch nicht angekommen ist. */
/* Wo beginnt bzw. endet ein Fahrzeug? Ort (Strasse) oder Kachel (Netz) */
function endKachel(W, v, wo) {
  if (v.netz) {
    const e = wo === "from" ? v.ends[0] : v.ends[v.ends.length - 1];
    return { x: e[0], y: e[1] };
  }
  const P = W.places[v[wo]];
  return P ? { x: P.x, y: P.y } : null;
}
function frachtAufloesen(W) {
  (W.fracht || []).forEach(f => {
    f.kette = f.namen.map(n => W.vehicles.findIndex(v => v.person === n));
    const fehlt = f.namen.filter((n, k) => f.kette[k] < 0);
    if (fehlt.length) {
      W.errors.push(`${f.name}: Person „${fehlt[0]}“ fährt kein Fahrzeug.`);
      f.kette = [];
      return;
    }
    if (new Set(f.kette).size < f.kette.length) {
      W.errors.push(`${f.name}: dieselbe Person zweimal in der Kette.`);
      f.kette = [];
      return;
    }
    f.kette.forEach((i, k) => {
      const v = W.vehicles[i];
      if (!v.route) return;
      if (k > 0) (v.frachtVor = v.frachtVor || []).push(f.kette[k - 1]);
      if (k === f.kette.length - 1) return;
      const w = W.vehicles[f.kette[k + 1]];
      if (!w.route) return;
      const a = endKachel(W, v, "to"),
        b = endKachel(W, w, "from");
      if (a && b && kachelWeite(W, a, b) > 2)
        W.errors.push(
          `${f.name}: ${v.person} kommt bei Kachel ${a.x} ${a.y} an, ${w.person} fährt bei ${b.x} ${b.y} ab – zum Umladen höchstens zwei Kacheln auseinander.`
        );
    });
  });
}
function frachtNachRunde(W, states) {
  if (!W.fracht || !W.fracht.length) return states;
  return states.map((st, i) => {
    const vor = W.vehicles[i].frachtVor;
    if (!vor) return st;
    const w = vor.find(j => !states[j].arrived);
    if ((w == null ? null : w) === (st.fw == null ? null : st.fw)) return st;
    const n = { ...st };
    if (w == null) delete n.fw;
    else n.fw = w;
    return n;
  });
}
/* Wo ist Fracht k? { bei: Fahrzeug-Index (fährt mit), oder fertig: true, nach: letzter Fahrer } */
function frachtOrt(W, states, k) {
  const f = W.fracht[k];
  const i = f.kette.find(j => !states[j].arrived);
  return i == null ? { fertig: true, bei: f.kette[f.kette.length - 1] } : { bei: i, pos: f.kette.indexOf(i) };
}
/* ===== Anlagen (Alles zusammen): Weichen (Stellwerk), Schleusen (Kontrollschiff), Freigabe (Tower) =====
   Seit 17.12.2026 bedienen eigene Rollenkarten die Anlagen, nicht mehr die Fahrzeuge.
   Der Stand liegt trotzdem in den Zuständen der Fahrzeuge (damit «Runde zurück», Mehrspieler und Wiederholung stimmen):
   jedes Zug-, Schiff- und Flugzeug-Zustand trägt dasselbe st.anl = { wl: {W1: "gerade"|"abzweig"}, lv: {"x,y": "oben"|"unten"}, chg: {"x,y": Runden} }.
   Flugzeug: st.frei = Freigabe vom Tower für einen Flughafen (Nummer der Pistengruppe), gilt bis es dessen Piste verlassen hat.
   Pro Flughafen hat nur ein Flugzeug die Freigabe. */
const SCHLEUSEN_RUNDEN = 2;
const kk = t => t.x + "," + t.y;
function netzSegs(v, f) {
  return v.netz && v.route ? v.route.segs.filter(sg => sg.s0 != null && sg.tile && f(sg.tile, sg)) : [];
}
const schleuseSeite = (t, d) => (d === t.oben ? "oben" : "unten");
const hatAnlagen = W => W.vehicles.some(v => v.netz);
/* Pistengruppen: zusammenhängende Pisten (auch über Pistenübergänge) sind ein Flughafen. Die Freigabe gilt pro Flughafen. */
function pistenGruppen(W) {
  if (W._pg) return W._pg;
  const pg = new Map(),
    isP = t => !!t && !!t.piste;
  let n = 0;
  Object.values(W.tiles).forEach(t => {
    if (!isP(t) || pg.has(t)) return;
    n++;
    const q = [t];
    pg.set(t, n);
    while (q.length) {
      const u = q.pop();
      seiten(W).forEach(d => {
        const w = tileAt(W, u.x + DIR[d][0], u.y + DIR[d][1]);
        if (isP(w) && !pg.has(w)) {
          pg.set(w, n);
          q.push(w);
        }
      });
    }
  });
  return (W._pg = pg);
}
/* Welcher Flughafen (Pistengruppe) kommt für das Flugzeug als Nächstes? null = keine Piste mehr.
   Fliegt es von einem Flughafen zum anderen, braucht es an jedem eine eigene Freigabe (st.frei = Nummer der Pistengruppe). */
function naechstePG(W, v, st) {
  const sg = netzSegs(v, t => t.piste).find(q => q.s0 + netzN(q) > st.s - v.L / 30 + 1e-6);
  return sg ? pistenGruppen(W).get(sg.tile) : null;
}
/* Wer hat schon die Freigabe für den Flughafen, den Flugzeug i als Nächstes braucht? (-1: niemand) */
function freiHalter(W, states, i) {
  const g = naechstePG(W, W.vehicles[i], states[i]);
  return states.findIndex((o, j) => j !== i && o.frei && o.frei === g && W.vehicles[j].netz);
}
/* Hat das Flugzeug noch Piste vor sich oder unter sich? */
const pisteVor = (v, st) => netzSegs(v, t => t.piste).some(q => q.s0 + netzN(q) > st.s - v.L / 30 + 1e-6);
/* … auf dem Flughafen g (Pistengruppe)? */
const pisteVorG = (W, v, st, g) => netzSegs(v, t => t.piste).some(q => q.s0 + netzN(q) > st.s - v.L / 30 + 1e-6 && pistenGruppen(W).get(q.tile) === g);
function anlOf(W, states) {
  const i = W.vehicles.findIndex((v, k) => v.netz && states[k] && states[k].anl);
  return i >= 0 ? states[i].anl : null;
}
function anlSetzen(W, states, anl) {
  return states.map((st, i) => (W.vehicles[i] && W.vehicles[i].netz ? { ...st, anl } : st));
}
function anlagenStart(W, states) {
  if (!hatAnlagen(W)) return states;
  const wl = {},
    lv = {};
  Object.values(W.tiles).forEach(t => {
    if (t.weiche) wl[t.weiche] = "gerade";
    if (t.schleuse) lv[kk(t)] = t.stand;
  });
  return anlSetzen(W, states, { wl, lv, chg: {} });
}
/* Welche Lage braucht Fahrzeug v auf der Weiche (Abschnitt sg)? */
const weicheBraucht = sg => ([sg.entry, sg.exit].includes(sg.tile.ast) ? "abzweig" : "gerade");
/* Steht ein Zug (ganz oder teilweise) auf dieser Kachel? */
function aufKachel(W, states, tile) {
  return W.vehicles.some((v, i) => {
    const st = states[i];
    if (!v.netz || !st || st.gone) return false;
    const f = st.s,
      r = st.s - v.L / 30;
    return netzSegs(v, t => t === tile).some(q => f > q.s0 + 1e-6 && r < q.s0 + netzN(q) - 1e-6);
  });
}
/* Wie weit darf die Front höchstens fahren (in Feldern), wegen Weiche, Schleuse oder Tower? null = keine Grenze */
function anlagenGrenze(W, v, st) {
  if (!v.netz || st.arrived || st.gone) return null;
  let cap = null;
  const lim = d => (cap = cap == null ? d : Math.min(cap, d));
  const anl = st.anl || { wl: {}, lv: {}, chg: {} };
  /* Flugzeug ohne Freigabe: wartet vor der nächsten Piste (in der Warteschlaufe bzw. am Rollweg) */
  if (v.key === "flugzeug") {
    const sg = netzSegs(v, t => t.piste).find(q => st.s < q.s0 + netzN(q) - 1e-6);
    if (sg && (!st.frei || st.frei !== pistenGruppen(W).get(sg.tile))) lim(Math.max(0, Math.floor(sg.s0 - st.s + 1e-6)));
  }
  if (v.key === "zug")
    for (const sg of netzSegs(v, t => t.weiche))
      if (st.s < sg.s0 + 1e-6) {
        if ((anl.wl[sg.tile.weiche] || "gerade") !== weicheBraucht(sg)) lim(Math.max(0, Math.floor(sg.s0 - st.s + 1e-6)));
        if (cap != null) break;
      }
  if (v.key === "schiff")
    for (const sg of netzSegs(v, t => t.schleuse)) {
      const k = kk(sg.tile),
        lv = anl.lv[k],
        zu = !!anl.chg[k];
      if (st.s < sg.s0 + 1e-6) {
        if (zu || lv !== schleuseSeite(sg.tile, sg.entry)) lim(Math.max(0, Math.floor(sg.s0 - st.s + 1e-6)));
        break;
      }
      if (st.s < sg.s0 + netzN(sg) + 1e-6) {
        if (zu || lv !== schleuseSeite(sg.tile, sg.exit || OPP[sg.entry])) lim(Math.max(0, Math.floor(sg.s0 + netzN(sg) - st.s + 1e-6)));
        break;
      }
    }
  return cap;
}
/* Nach der Runde: Schleusen weiterzählen, Freigabe zurück (Flugzeug angekommen) */
function anlagenNachRunde(W, states) {
  if (!hatAnlagen(W)) return states;
  const a = anlOf(W, states) || { wl: {}, lv: {}, chg: {} },
    lv = { ...a.lv },
    chg = {};
  Object.entries(a.chg).forEach(([k, t]) => {
    if (t > 1) chg[k] = t - 1;
    else lv[k] = lv[k] === "oben" ? "unten" : "oben";
  });
  const out = states.map((st, i) => {
    const v = W.vehicles[i];
    /* Freigabe zurück, wenn das Flugzeug am Ziel ist oder die Piste ganz verlassen hat (dann darf das nächste) */
    if (v.key === "flugzeug" && st.frei && (st.arrived || st.gone || !pisteVorG(W, v, st, st.frei))) return { ...st, frei: false };
    return st;
  });
  return anlSetzen(W, out, { wl: a.wl, lv, chg });
}
/* Die Rollen dieser Welt: Stellwerk (Weichen), Kontrollschiff (Schleusen), Tower (Flugzeuge) */
function anlagenRollen(W) {
  const T = Object.values(W.tiles),
    out = [];
  if (T.some(t => t.weiche)) out.push({ key: "stellwerk", name: "Stellwerk", icon: "🚦", was: "stellt die Weichen" });
  if (W.vehicles.some(v => v.netz && v.key === "flugzeug"))
    out.push({ key: "tower", name: "Tower", icon: "🗼", was: "gibt den Flugzeugen die Piste frei" });
  if (T.some(t => t.schleuse)) out.push({ key: "kontrollschiff", name: "Kontrollschiff", icon: "⛴", was: "bedient die Schleusen" });
  return out;
}
/* Knöpfe einer Rollenkarte: [{key, text, ok, why, an}] */
function anlagenKnoepfe(W, states, rolle) {
  const anl = anlOf(W, states) || { wl: {}, lv: {}, chg: {} },
    out = [];
  if (rolle === "stellwerk")
    Object.values(W.tiles)
      .filter(t => t.weiche)
      .sort((a, b) => a.weiche.localeCompare(b.weiche, "de", { numeric: true }))
      .forEach(t => {
        const lage = anl.wl[t.weiche] || "gerade",
          belegt = aufKachel(W, states, t);
        out.push({
          key: "weiche:" + t.weiche,
          text: `⑂ ${t.weiche}: ${lage === "gerade" ? "geradeaus" : "Abzweig"}`,
          an: lage === "abzweig",
          ok: !belegt,
          why: belegt ? `Auf Weiche ${t.weiche} steht ein Zug. Erst umstellen, wenn er darüber ist.` : ""
        });
      });
  if (rolle === "tower") {
    W.vehicles.forEach((v, i) => {
      const st = states[i];
      if (v.key !== "flugzeug" || !v.netz || st.arrived || st.gone || !pisteVor(v, st)) return;
      const h = freiHalter(W, states, i);
      if (st.frei) {
        out.push({
          key: "frei:" + i,
          text: `🗼 ${v.person}: Piste frei ✓`,
          an: true,
          ok: false,
          why: "Hat die Freigabe, bis es die Piste verlassen hat."
        });
        return;
      }
      out.push({
        key: "frei:" + i,
        text: `🗼 ${v.person}: Piste freigeben`,
        ok: h < 0,
        why: h >= 0 ? `Die Piste ist für ${W.vehicles[h].person} frei. Warten, bis ${W.vehicles[h].person} angekommen ist.` : ""
      });
    });
  }
  if (rolle === "kontrollschiff")
    Object.values(W.tiles)
      .filter(t => t.schleuse)
      .forEach(t => {
        const k = kk(t),
          lv = anl.lv[k] || t.stand,
          zu = anl.chg[k];
        const quer = W.vehicles.some((w, j) => {
          const o = states[j];
          if (w.key !== "schiff" || !w.netz || !o || o.gone) return false;
          const f = o.s,
            r = o.s - w.L / 30;
          return netzSegs(w, q => q === t).some(q => (f > q.s0 && r < q.s0) || (f > q.s0 + netzN(q) && r < q.s0 + netzN(q)));
        });
        out.push({
          key: "schleuse:" + k,
          text: zu ? `⛩ ${t.schleuse}: Wasser wechselt (noch ${zu} Min.)` : `⛩ ${t.schleuse}: Wasser ${lv === "oben" ? "senken" : "heben"}`,
          an: lv === "oben",
          ok: !zu && !quer,
          why: zu ? "Das dauert 2 Minuten." : quer ? "Ein Schiff steht im Tor. Erst ganz hinein oder hinaus fahren." : ""
        });
      });
  return out;
}
function tueAnlage(W, states, rolle, key) {
  const k = anlagenKnoepfe(W, states, rolle).find(b => b.key === key);
  if (!k || !k.ok) return null;
  const a = anlOf(W, states);
  if (key.startsWith("weiche:")) {
    const id = key.slice(7);
    return anlSetzen(W, states, { ...a, wl: { ...a.wl, [id]: a.wl[id] === "abzweig" ? "gerade" : "abzweig" } });
  }
  if (key.startsWith("frei:")) {
    const i = +key.slice(5);
    return states.map((st, j) => (j === i ? { ...st, frei: naechstePG(W, W.vehicles[i], st) } : st));
  }
  if (key.startsWith("schleuse:")) return anlSetzen(W, states, { ...a, chg: { ...a.chg, [key.slice(9)]: SCHLEUSEN_RUNDEN } });
  return null;
}
/* Warum wartet dieses Fahrzeug? (für den Hinweis auf seiner Karte) */
function anlagenGrund(W, states, i) {
  const v = W.vehicles[i],
    st = states[i];
  if (!v || !v.netz || st.arrived || st.gone) return "";
  const anl = st.anl || { wl: {}, lv: {}, chg: {} };
  if (v.key === "flugzeug" && (!st.frei || !pisteVorG(W, v, st, st.frei)) && pisteVor(v, st)) {
    const h = freiHalter(W, states, i);
    return h >= 0 ? `Der Tower hat die Piste für ${W.vehicles[h].person} freigegeben. Warten.` : "Wartet auf die Freigabe vom Tower.";
  }
  if (v.key === "zug") {
    const sg = netzSegs(v, t => t.weiche).find(q => st.s < q.s0 + 1e-6);
    if (sg && (anl.wl[sg.tile.weiche] || "gerade") !== weicheBraucht(sg))
      return `Vor Weiche ${sg.tile.weiche}: Das Stellwerk muss sie auf ${weicheBraucht(sg) === "gerade" ? "geradeaus" : "Abzweig"} stellen.`;
  }
  if (v.key === "schiff") {
    const sg = netzSegs(v, t => t.schleuse).find(q => st.s < q.s0 + netzN(q) + 1e-6);
    if (sg) {
      const drin = st.s > sg.s0 + 1e-6,
        will = schleuseSeite(sg.tile, drin ? sg.exit || OPP[sg.entry] : sg.entry),
        k = kk(sg.tile);
      if (anl.chg[k]) return `${sg.tile.schleuse}: Das Wasser wechselt gerade.`;
      if (anl.lv[k] !== will) return `${sg.tile.schleuse}: Das Kontrollschiff muss das Wasser ${will === "oben" ? "heben" : "senken"}.`;
    }
  }
  return "";
}
/* Schranken und Klappbrücken, die gesteuerte Züge, Flugzeuge und Schiffe gerade schliessen bzw. öffnen (gelten für die Strasse) */
function netzBlocks(W, states) {
  const out = [];
  W.vehicles.forEach((v, i) => {
    const st = states[i];
    if (!v.netz || !st || st.gone) return;
    const tail = st.s - v.L / 30;
    netzSegs(v, t => t.type === "strasse").forEach(sg => {
      const t = sg.tile;
      if (tail > sg.s0 + netzN(sg)) return;
      /* wartet auf Fracht oder Reisende: hält Brücke und Schranke nicht zu, solange es noch nicht darauf steht */
      if (st.fw != null && st.s < sg.s0 + 1e-6) return;
      if (v.key === "schiff") {
        if (st.s < sg.s0 - 4) return;
        out.push({
          art: "brücke",
          dyn: 1,
          netz: 1,
          x: t.x,
          y: t.y,
          zone: t.wabe ? wabenZone(t, t.arms[0], STREETS[t.kind].w / 2, TILE / 2 - 8) : dynZone(W, t.x, t.y, t.arms.includes("N"), null, t.kind, TILE / 2 - 8)
        });
        return;
      }
      if (!t.rail) return;
      const nah = st.s >= sg.s0 - (v.key === "flugzeug" ? 12 : 6);
      if (!nah) return;
      const c = crossingZone(t);
      out.push({ art: "schranke", wer: v.key, dyn: 1, netz: 1, x: t.x, y: t.y, zone: c });
    });
  });
  return out;
}
/* Fläche in einer Wabe: Streifen entlang der Richtung d, halbe Breite hw, halbe Länge hl */
function wabenZone(t, d, hw, hl) {
  const [cx, cy] = center(t),
    [ax, ay] = UV[d],
    P = (l, q) => [cx + ax * l - ay * q, cy + ay * l + ax * q];
  return { cx, cy, ax, ay, poly: [P(-hl, -hw), P(hl, -hw), P(hl, hw), P(-hl, hw)] };
}
function crossingZone(tl) {
  if (tl.wabe) return wabenZone(tl, tl.rail[0], tl.piste ? 56 : 30, TILE / 2 - 2);
  const cx = tl.x * TILE + TILE / 2,
    cy = tl.y * TILE + TILE / 2,
    ns = tl.rail === "NS",
    q = tl.piste ? 56 : 30;
  const hw = ns ? q : TILE / 2 - 2,
    hh = ns ? TILE / 2 - 2 : q;
  return {
    cx,
    cy,
    ax: ns ? 0 : 1,
    ay: ns ? 1 : 0,
    poly: [
      [cx - hw, cy - hh],
      [cx + hw, cy - hh],
      [cx + hw, cy + hh],
      [cx - hw, cy + hh]
    ]
  };
}
const FERN_SCHRITT = { zug: 10, flugzeug: 20, schiff: 5 };
/* Liegt die Front auf einer Fernstrecke (zusammenhängende Fernkacheln)? → { start, end } in Feldern */
function fernStrecke(v, s) {
  if (!v.netz || !FERN_SCHRITT[v.key] || !v.route || !v.route.segs) return null;
  const G = v.route.segs,
    a = k => (G[k].s0 != null ? G[k].s0 : G[k + 1] && G[k + 1].s0 != null ? G[k + 1].s0 - 5 : null),
    b = k => (G[k + 1] && G[k + 1].s0 != null ? G[k + 1].s0 : a(k) + 5);
  const k = G.findIndex((q, j) => q.tile && q.tile.fern && a(j) != null && a(j) <= s + 1e-6 && s < b(j) - 1e-6);
  if (k < 0) return null;
  let e = k;
  while (G[e + 1] && G[e + 1].tile && G[e + 1].tile.fern) e++;
  return { start: a(k), end: b(e) };
}
function allowed(W, v, st, warned) {
  if (st.gone || (st.arrived && v.offS == null)) return { min: 0, max: 0, list: [0], why: null };
  if (st.noch > 0) return { min: 0, max: 0, list: [0], why: "ab", back: 0 };
  /* wartet am Start auf Fracht oder Reisende vom Vorgänger */
  if (st.fw != null && !st.arrived) return { min: 0, max: 0, list: [0], why: "fracht", back: 0 };
  /* Es gilt die langsamste Strasse, auf die die Front in dieser Runde kommt. */
  let max = v.t.max,
    why = null;
  for (let k = v.t.max; k >= 1; k--) {
    let ok = true;
    for (let j = 1; j <= k; j++) {
      const p = sample(v.route, st.s + j - 0.02);
      if (p.v < k * 10) {
        ok = false;
        break;
      }
    }
    if (ok) {
      max = k;
      break;
    }
    if (k === 1) max = 0;
  }
  const here = Math.floor(sample(v.route, st.s + 0.02).v / 10);
  if (max < Math.min(v.t.max, here)) why = "langsamer";
  /* Fernkachel: Zug bis 2 Kacheln (10 Felder), Flugzeug bis 4 Kacheln (20 Felder) pro Runde, höchstens bis zum Ende der Fernstrecke */
  const fe = fernStrecke(v, st.s);
  if (fe) {
    max = Math.max(0, Math.min(FERN_SCHRITT[v.key], Math.floor(fe.end - st.s + 1e-6)));
    why = null;
  }
  const stop = v.stops[st.stopIdx];
  if (stop) max = Math.min(max, Math.max(0, Math.floor(stop.s1 - st.s + 1e-6)));
  const ag = anlagenGrenze(W, v, st);
  if (ag != null && ag < max) {
    max = ag;
    why = v.key === "flugzeug" ? "tower" : v.key === "zug" ? "weiche" : "schleuse";
  }
  let list = [];
  for (let s = 0; s <= max; s++) list.push(s);
  if (v.t.fixed) {
    const f = Math.min(v.t.fixed, max);
    list = f > 0 ? [0, f] : [0];
  }
  if (v.t.rev && !st.arrived && st.s >= v.t.fixed - 1e-6) list.unshift(-v.t.fixed);
  let back = 0;
  if (v.t.rv && !v.t.fixed) {
    const F = sample(v.route, st.s);
    for (let k = v.t.rv; k >= 1; k--) {
      if (st.s - k < -4) continue;
      let ok = true;
      for (let j = 1; j <= k; j++) {
        if (sampleByM(v.route, F.m - v.L - j * 30 + 1).v < k * 10) {
          ok = false;
          break;
        }
      }
      if (ok) {
        back = k;
        break;
      }
    }
    for (let k = 1; k <= back; k++) list.unshift(-k);
  }
  if (st.lot) return { min: 0, max, list: list.filter(x => x >= 0), why, back: 0 };
  return { min: back ? -back : 0, max, list, why, back };
}
function ticksOf(states, sp, W, r) {
  let T = (W && W._npcT) || 0;
  states.forEach((s, i) => {
    if (!s.gone) T = Math.max(T, Math.abs(sp[i]));
  });
  if (W && r != null) T = Math.max(T, trainTicks(W, r));
  return Math.max(T, 1);
}
function posAt(W, states, sp, t, r) {
  const T = ticksOf(states, sp, W, r);
  return states.map((s, i) => (s.gone ? s.s : s.s + Math.sign(sp[i]) * Math.min(Math.abs(sp[i]), t * T)));
}
/* Sperrungen, die in Runde r (Uhr start+r bis start+r+1) gelten */
function clearedMask(states) {
  let m = 0;
  (states || []).forEach(s => {
    m |= s.clr || 0;
  });
  return m;
}
function activeBlocks(W, r, states) {
  const c = W.start + r,
    m = clearedMask(states);
  return (W.blocks || [])
    .filter(b => b.zone && b.from <= c && (b.to == null || c < b.to) && !(m & (1 << b.id)))
    .concat(dynBlocks(W, c), states ? netzBlocks(W, states) : [], W.fussSperren || []);
}
/* Hindernisse im Takt: Fussgänger auf dem Zebrastreifen, Felsbrocken, Schiff (Klappbrücke offen, wenn es 1 Kachel davor, darunter oder danach ist) */
function dynZone(W, x, y, ns, half, kind, len = 16) {
  const cx = x * TILE + TILE / 2,
    cy = y * TILE + TILE / 2,
    h = STREETS[kind].w / 2;
  let x0, x1, y0, y1;
  if (ns) {
    x0 = cx - h;
    x1 = cx + h;
    y0 = cy - len;
    y1 = cy + len;
    if (half === "W") x1 = cx;
    if (half === "E") x0 = cx;
  } else {
    x0 = cx - len;
    x1 = cx + len;
    y0 = cy - h;
    y1 = cy + h;
    if (half === "N") y1 = cy;
    if (half === "S") y0 = cy;
  }
  return {
    cx: (x0 + x1) / 2,
    cy: (y0 + y1) / 2,
    ax: 1,
    ay: 0,
    poly: [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1]
    ]
  };
}
function dynState(W, c) {
  const out = [];
  (W.dyn || []).forEach((d, k) => {
    if (d.art === "ampel") {
      if (c >= d.t0 && (c - d.t0) % (d.n + d.p) < d.n) out.push({ k, art: "ampel", x: d.x, y: d.y, ns: d.ns, from: d.from, block: "" });
    } else if (d.art === "fuss") {
      if (c < d.t0) return;
      const n = d.n,
        C = 2 * (n + d.p),
        ph = (c - d.t0) % C,
        there = ph < n + d.p,
        q = there ? ph : ph - (n + d.p);
      if (q >= n) return;
      const idx = there ? q : n - 1 - q,
        mid = (n - 1) / 2,
        f = (idx + 0.5) / n;
      const half = d.isl ? (idx < mid - 0.01 ? d.from : idx > mid + 0.01 ? d.to : null) : "";
      out.push({ k, art: "fuss", x: d.x, y: d.y, ns: d.ns, from: d.from, f, block: half == null ? null : half });
    } else if (d.art === "fels") {
      if (c < d.t0) return;
      const ph = (c - d.t0) % d.every;
      if (ph > 3) return;
      out.push({
        k,
        art: "fels",
        x: d.x,
        y: d.y,
        ns: d.ns,
        from: d.from,
        f: [-0.25, 0.25, 0.75, 1.25][ph],
        block: ph === 1 ? d.from : ph === 2 ? d.to : null
      });
    } else {
      if (c < d.t0) return;
      const P = d.path,
        n = P.length,
        pz = d.p || 5,
        per = 2 * (n + pz),
        ph = (c - d.t0) % per,
        fw = ph < n + pz,
        q = fw ? ph : ph - (n + pz);
      if (q >= n) return;
      const idx = fw ? q : n - 1 - q;
      out.push({ k, art: "schiff", x: P[idx][0], y: P[idx][1], idx, path: P, dir: fw ? 1 : -1 });
      P.forEach((q, j) => {
        const t = tileAt(W, q[0], q[1]);
        if (t && t.type === "strasse" && t.kind === "brücke" && Math.abs(j - idx) <= 1)
          out.push({ k, art: "brücke", x: q[0], y: q[1], ns: t.arms.includes("N"), block: "", kind: t.kind });
      });
    }
  });
  return out;
}
function dynBlocks(W, c) {
  return dynState(W, c)
    .filter(o => o.block != null && o.art !== "schiff")
    .map(o => {
      const t = tileAt(W, o.x, o.y);
      return {
        art: o.art,
        dyn: 1,
        x: o.x,
        y: o.y,
        /* Klappbrücke: bis knapp an die Kachelkante. Wer direkt davor wartet (z.B. am Start, die Nase an der Kante), steht nicht darauf. */
        zone: dynZone(W, o.x, o.y, o.ns, o.block, t.kind, o.art === "brücke" ? TILE / 2 - 8 : o.art === "fels" ? 20 : 16)
      };
    });
}
function dynSoon(W, c, w) {
  const now = new Set(dynBlocks(W, c).map(b => b.art + b.x + "," + b.y)),
    res = [];
  for (let m = 1; m <= w; m++)
    dynBlocks(W, c + m).forEach(b => {
      const key = b.art + b.x + "," + b.y;
      if (now.has(key) || res.some(r => r.key === key)) return;
      res.push({ key, art: b.art, at: c + m, x: b.x, y: b.y, zone: b.zone });
    });
  return res;
}
/* Blaulicht räumt: stand das passende Fahrzeug diese Runde still und höchstens ein Feld neben der Sperrung?
   Ein Feld = 30 mm, dazu etwas Spielraum: Wer in ganzen Feldern fährt, darf nicht genau zwischen «zu weit weg» und «schon in der Sperrung» hängen bleiben. */
const BLAU_RAND = 36;
function clearsBlock(W, v, body, b) {
  if (!b.need || v.key !== b.need) return false;
  const P = b.zone.poly,
    x0 = P[0][0] - BLAU_RAND,
    y0 = P[0][1] - BLAU_RAND,
    x1 = P[2][0] + BLAU_RAND,
    y1 = P[2][1] + BLAU_RAND;
  const Z = {
    cx: (x0 + x1) / 2,
    cy: (y0 + y1) / 2,
    ax: 1,
    ay: 0,
    poly: [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1]
    ]
  };
  return touch(body, Z);
}
/* Blaulicht-Bereich: Sperrung plus ein Feld (30 mm) rundherum. Wie viele Felder entlang der eigenen Route bis dorthin? */
function blauZone(b) {
  const P = b.zone.poly;
  return { x0: P[0][0] - BLAU_RAND, y0: P[0][1] - BLAU_RAND, x1: P[2][0] + BLAU_RAND, y1: P[2][1] + BLAU_RAND };
}
function blauFelder(W, v, st, b) {
  const ln = st.ln || 0;
  if (clearsBlock(W, v, bodyAt(v, st.s, ln), b)) return 0;
  for (let k = 1; k <= 40; k++) {
    if (st.s + k <= v.route.total + 2 && clearsBlock(W, v, bodyAt(v, st.s + k, ln), b)) return k;
    if (st.s - k >= -4 && clearsBlock(W, v, bodyAt(v, st.s - k, ln), b)) return -k;
  }
  return null;
}
/* Spur: 0 rechts, 1 links (überholen), -1 Busspur. Nur wer fährt, wechselt. Der Wechsel dauert einen Schritt;
   wann er beginnt (lt, in Schritten), sucht simulate selbst: am Anfang, am Ende oder dazwischen, so dass niemand zusammenstösst. */
function laneTarget(states, sp, lp, i, W) {
  const st = states[i],
    from = st.ln || 0;
  let t = lp && sp[i] > 0 && lp[i] != null ? lp[i] : from;
  if (t < 0 && W && !W.vehicles[i].t.bus) t = 0;
  return t;
}
const easeL = u => u * u * (3 - 2 * u);
function lanesAt(W, states, sp, t, r, lp, lt) {
  const T = ticksOf(states, sp, W, r);
  return states.map((st, i) => {
    const a = st.ln || 0,
      b = laneTarget(states, sp, lp, i, W);
    if (a === b) return a;
    const u = Math.max(0, Math.min(1, t * T - (lt && lt[i] != null ? lt[i] : 0)));
    return a + (b - a) * easeL(u);
  });
}
function laneChoices(states, sp, lp, W) {
  return states.map((st, i) => {
    if (st.gone || (st.ln || 0) === laneTarget(states, sp, lp, i, W)) return null;
    const n = Math.abs(sp[i]),
      c = [];
    for (let s = 0; s <= n - 1 + 1e-9; s += 0.5) c.push(s);
    return c.length ? c : [0];
  });
}
function laneCombos(ch) {
  const idx = [];
  ch.forEach((c, i) => {
    if (c) idx.push(i);
  });
  if (!idx.length) return null;
  let per = idx.map(i => ch[i]);
  const n = per.reduce((a, c) => a * c.length, 1);
  if (n > 96) per = per.map(c => (c.length > 3 ? [c[0], c[Math.floor(c.length / 2)], c[c.length - 1]] : c));
  let out = [ch.map(() => null)];
  idx.forEach((i, k) => {
    out = out.flatMap(o =>
      per[k].map(s => {
        const q = o.slice();
        q[i] = s;
        return q;
      })
    );
  });
  return out;
}
/* Tunnel sind einspurig: Wer drin ist, hat den Tunnel für sich. Hintereinander in dieselbe Richtung geht, entgegen nicht.
   Zusammenhängende Tunnelkacheln bilden einen Tunnel. */
const TG = new WeakMap();
function tunnelGroups(W) {
  let g = TG.get(W);
  if (g && g.tiles === W.tiles) return g.m;
  const m = new Map();
  let n = 0;
  Object.values(W.tiles).forEach(t => {
    if (t.type !== "strasse" || !t.tunnel || m.has(t.x + "," + t.y)) return;
    const st = [t];
    m.set(t.x + "," + t.y, n);
    while (st.length) {
      const q = st.pop();
      (q.arms || []).forEach(d => {
        const k = q.x + DIR[d][0] + "," + (q.y + DIR[d][1]),
          u = W.tiles[k];
        if (u && u.type === "strasse" && u.tunnel && !m.has(k)) {
          m.set(k, n);
          st.push(u);
        }
      });
    }
    n++;
  });
  TG.set(W, { tiles: W.tiles, m });
  return m;
}
/* In welchem Tunnel steckt der Körper B, und in welche Richtung schaut er? null = in keinem */
function tunnelIn(W, B) {
  const m = tunnelGroups(W);
  if (!m.size || !B) return null;
  for (const p of [B.f, { x: B.cx, y: B.cy }, B.r]) {
    if (!p) continue;
    const tx = Math.floor(p.x / TILE),
      ty = Math.floor(p.y / TILE),
      k = tx + "," + ty;
    if (!m.has(k)) continue;
    const t = W.tiles[k],
      ns = t.arms.includes("N"),
      u = ns ? p.y - ty * TILE : p.x - tx * TILE;
    /* Wer erst knapp (weniger als 20 mm) im Portal ist, steht noch davor */
    if (u < 20 && !m.has(ns ? tx + "," + (ty - 1) : tx - 1 + "," + ty)) continue;
    if (u > TILE - 20 && !m.has(ns ? tx + "," + (ty + 1) : tx + 1 + "," + ty)) continue;
    return { g: m.get(k), d: Math.sign(ns ? B.f.y - B.r.y : B.f.x - B.r.x) };
  }
  return null;
}
function tunnelClash(W, A, B) {
  const a = tunnelIn(W, A);
  if (!a) return false;
  const b = tunnelIn(W, B);
  return !!b && a.g === b.g && a.d && b.d && a.d !== b.d;
}
function simulate(W, states, sp, N = 8, r = 0, lp = null, npc = null, lt = null) {
  if (lt || !lp) return simulate1(W, states, sp, N, r, lp, npc, lt);
  const C = laneCombos(laneChoices(states, sp, lp, W));
  if (!C) return simulate1(W, states, sp, N, r, lp, npc, null);
  let best = null;
  for (const c of C) {
    const res = simulate1(W, states, sp, N, r, lp, npc, c);
    if (!res.fail) return res;
    if (!best || res.t > best.t + 1e-9) best = res;
  }
  return best;
}
function simulate1(W, states, sp, N, r, lp, npc, lt) {
  const V = W.vehicles,
    act = states.map((s, i) => !s.gone && !(s.lot && !sp[i])),
    T = ticksOf(states, sp, W, r),
    steps = T * N,
    s1 = posAt(W, states, sp, 1, r),
    TR = W.trains || [],
    BL = activeBlocks(W, r, states);
  const S0 = posAt(W, states, sp, 0, r),
    O0 = lanesAt(W, states, sp, 0, r, lp, lt),
    EX = BL.map(b => (b.dyn && (b.art !== "brücke" || b.netz) ? V.map((v, i) => act[i] && touch(bodyAtC(v, S0[i], O0[i]), b.zone)) : null));
  const TV = npc ? W.traffic : [],
    nact = npc ? npc.N.map(npcActive) : [];
  for (let k = 0; k <= steps; k++) {
    const t = k / steps,
      ss = posAt(W, states, sp, t, r),
      ov = lanesAt(W, states, sp, t, r, lp, lt),
      B = V.map((v, i) => (act[i] ? bodyAtC(v, ss[i], ov[i]) : null));
    if (TV.length) {
      const ns = npcPos(npc.N, npc.sp, t, T);
      for (let j = 0; j < TV.length; j++) {
        if (!nact[j]) continue;
        const BN = bodyAtC(TV[j], ns[j]);
        for (let i = 0; i < V.length; i++)
          if (act[i] && (touch(BN, B[i]) || tunnelClash(W, BN, B[i])))
            return {
              fail: { type: "verkehr", ids: [i], npc: j, tick: Math.max(1, Math.ceil(t * T - 1e-9)) },
              t: k ? (k - 1) / steps : 0,
              s1,
              lt
            };
      }
    }
    if (TR.length) {
      const ts = trainsAt(W, r, t, T),
        tick = Math.max(1, Math.ceil(t * T - 1e-9)),
        back = k ? (k - 1) / steps : 0;
      for (let j = 0; j < TR.length; j++) {
        const tr = TR[j];
        if (!trainOn(tr, ts[j], ts[j])) continue;
        const BT = bodyAtC(tr, ts[j]);
        for (let i = 0; i < V.length; i++)
          if (act[i] && touch(BT, B[i])) return { fail: { type: "train", ids: [i], train: j, tick }, t: back, s1, lt };
        for (const c of tr.cross)
          if (crossClosed(tr, c, ts[j]))
            for (let i = 0; i < V.length; i++)
              if (act[i] && touch(B[i], c.zone))
                return { fail: { type: "barrier", ids: [i], train: j, tile: c.tile, tick }, t: back, s1, lt };
      }
    }
    if (BL.length)
      for (let bi = 0; bi < BL.length; bi++) {
        const b = BL[bi];
        for (let i = 0; i < V.length; i++)
          if (act[i] && !(EX[bi] && EX[bi][i]) && !(b.netz && V[i].netz) && touch(B[i], b.zone))
            return {
              fail: { type: "block", ids: [i], block: b, tick: Math.max(1, Math.ceil(t * T - 1e-9)) },
              t: k ? (k - 1) / steps : 0,
              s1,
              lt
            };
      }
    for (let i = 0; i < V.length; i++)
      if (act[i] && !B[i].ok) return { fail: { type: "road", ids: [i], tick: Math.ceil(t * T) }, t: k ? (k - 1) / steps : 0, s1, lt };
    for (let i = 0; i < V.length; i++)
      for (let j = i + 1; j < V.length; j++)
        if (act[i] && act[j] && tunnelClash(W, B[i], B[j]))
          return {
            fail: { type: "tunnel", ids: [i, j], tick: Math.ceil(t * T), where: B[i].tile, s: [ss[i], ss[j]] },
            t: k ? (k - 1) / steps : 0,
            s1,
            lt
          };
    for (let i = 0; i < V.length; i++)
      for (let j = i + 1; j < V.length; j++)
        if (act[i] && act[j] && !unterBruecke(V[i], V[j]) && touch(B[i], B[j]))
          return {
            fail: { type: "touch", ids: [i, j], tick: Math.ceil(t * T), where: B[i].tile, s: [ss[i], ss[j]] },
            t: k ? (k - 1) / steps : 0,
            s1,
            lt
          };
  }
  /* Klappbrücke: Wer am Ende der Runde noch darauf steht, wenn sie in der nächsten Minute aufgeht, fällt ins Wasser. */
  const nb = dynBlocks(W, W.start + r + 1).filter(b => b.art === "brücke");
  if (nb.length) {
    const se = posAt(W, states, sp, 1, r),
      oe = lanesAt(W, states, sp, 1, r, lp, lt);
    for (const b of nb)
      for (let i = 0; i < V.length; i++)
        if (act[i] && !states[i].arrived && touch(bodyAtC(V[i], se[i], oe[i]), b.zone))
          return { fail: { type: "brücke", ids: [i], block: b, tick: T }, t: Math.max(0, (steps - 1) / steps), s1, lt };
  }
  /* Flugabschnitt: In jedem Abschnitt der Luft darf am Ende der Runde nur ein Flugzeug sein */
  {
    const se = posAt(W, states, sp, 1, r),
      LU = V.map((v, i) => (act[i] && v.netz && v.key === "flugzeug" ? luftAbschnitte(v, se[i]) : []));
    for (let i = 0; i < V.length; i++)
      for (let j = i + 1; j < V.length; j++) {
        const a = LU[i].find(x => LU[j].includes(x));
        if (a) return { fail: { type: "abschnitt", ids: [i, j], abschnitt: a, tick: T }, t: Math.max(0, (steps - 1) / steps), s1, lt };
      }
  }
  return { fail: null, t: 1, s1, lt };
}
function luftAbschnitte(v, s) {
  const r = s - v.L / 30,
    G = v.route.segs,
    out = [];
  /* die erste Kachel liegt hinter dem Start (ohne s0) */
  G.forEach((q, k) => {
    const a = q.s0 != null ? q.s0 : G[k + 1] && G[k + 1].s0 != null ? G[k + 1].s0 - 5 : null,
      b = G[k + 1] && G[k + 1].s0 != null ? G[k + 1].s0 : a + 5;
    if (a != null && q.tile && q.tile.fk === "luft" && a < s - 1e-6 && b > r + 1e-6)
      out.push(q.tile.abschnitt || kachelName(q.tile.x, q.tile.y));
  });
  return out;
}
/* Schiff unter der Eisenbahnbrücke: Zug oben, Schiff unten – sie berühren sich nicht (Wasser kreuzt Gleis nur auf Brücken) */
const unterBruecke = (a, b) => a.netz && b.netz && (a.key === "schiff") !== (b.key === "schiff");
function applyMove(W, states, sp, s1, lp, r) {
  const BL = (W.blocks || []).filter(b => b.need && b.zone),
    mask = clearedMask(states);
  const out = states.map((st, i) => {
    const v = W.vehicles[i];
    if (st.gone) return { ...st };
    let n;
    if (st.noch > 0) return { ...st, noch: st.noch - 1 };
    if (st.arrived) {
      n = { ...st, s: s1[i], ln: laneTarget(states, sp, lp, i, W) };
      if (v.offS != null && n.s >= v.offS - 1e-6) n.gone = true;
    } else {
      n = { ...st, s: s1[i], ln: laneTarget(states, sp, lp, i, W) };
      if (n.lot && sp[i] > 0) delete n.lot;
      const stop = v.stops[st.stopIdx];
      if (stop && sp[i] === 0 && st.s >= stop.s0 - 1e-6 && st.s <= stop.s1 + 1e-6) n.stopIdx++;
      if (n.s >= v.goal - 1e-6 && n.stopIdx >= v.stops.length) {
        n.arrived = true;
        if ((v.offS != null && n.s >= v.offS - 1e-6) || v.park) n.gone = true;
      }
    }
    if (sp[i] === 0 && v.t.blau && !n.gone)
      for (const b of BL) {
        if (mask & (1 << b.id)) continue;
        if (r != null && b.from > W.start + r) continue;
        if (clearsBlock(W, v, bodyAt(v, n.s, n.ln || 0), b)) n.clr = (n.clr || 0) | (1 << b.id);
      }
    return n;
  });
  return frachtNachRunde(W, anlagenNachRunde(W, out));
}
/* Wer hätte an dieser Kreuzung warten müssen? */
function segIn(v, tile) {
  return v.route.segs.find(sg => sg.tile === tile && sg.entry);
}
function rightOfWay(W, a, b, tile) {
  const A = W.vehicles[a],
    B = W.vehicles[b];
  if (!tile || (tile.arms.length < 3 && !tile.kreisel && !tile.wegArme)) return null;
  const sa = segIn(A, tile),
    sb = segIn(B, tile);
  if (!sa || !sb) return null;
  if (tile.regel === "frei") return { text: "Diese Kreuzung hat keine feste Regel. Hier müsst ihr euch absprechen.", open: true };
  if (tile.kreisel)
    return { text: "Im Kreisel hat Vortritt, wer schon drin ist. Wer hinein will, wartet, bis von links niemand mehr kommt.", open: true };
  const ea = sa.entry,
    eb = sb.entry,
    sgA = tile.signs[ea],
    sgB = tile.signs[eb];
  const wait = (w, o, why) => ({ waiter: w, other: o, text: `${W.vehicles[w].person} hätte warten müssen: ${why}` });
  if (sgA && !sgB) return wait(a, b, sgA === "stop" ? "Stopp-Tafel." : "Kein Vortritt.");
  if (sgB && !sgA) return wait(b, a, sgB === "stop" ? "Stopp-Tafel." : "Kein Vortritt.");
  /* Wer von einem Fuss- oder Veloweg auf die Strasse kommt, wartet. Auf dem Zebrastreifen wartet das Fahrzeug. */
  if (wegArm(tile, ea) !== wegArm(tile, eb)) {
    const [w, o] = wegArm(tile, ea) ? [a, b] : [b, a];
    return (W.zebras || []).some(z => z[0] === tile.x && z[1] === tile.y) && W.vehicles[w].t.fuss
      ? wait(o, w, "Auf dem Zebrastreifen haben Leute zu Fuss Vortritt.")
      : wait(w, o, "Wer von einem Weg auf die Strasse kommt, lässt alle auf der Strasse zuerst.");
  }
  if (tile.arms.length < 3) return null;
  const da = moveDir(ea),
    db = moveDir(eb);
  if (vonRechts(da, eb)) return wait(a, b, `${B.person} kam von rechts (Rechtsvortritt).`);
  if (vonRechts(db, ea)) return wait(b, a, `${A.person} kam von rechts (Rechtsvortritt).`);
  if (OPP[ea] === eb) {
    const la = nachLinks(da, sa.exit),
      lb = nachLinks(db, sb.exit);
    if (la && !lb) return wait(a, b, "Wer links abbiegt, lässt den Gegenverkehr zuerst.");
    if (lb && !la) return wait(b, a, "Wer links abbiegt, lässt den Gegenverkehr zuerst.");
  }
  return null;
}
/* kleinster Rest an Runden, wenn die Person allein und immer so schnell wie möglich fährt */
function lowerBound(v, st) {
  if (st.arrived) return 0;
  if (v.vmax == null) {
    let m = 0;
    v.route.S.forEach(p => {
      m = Math.max(m, Math.floor(p.v / 10));
    });
    v.vmax = Math.max(1, Math.min(v.t.max, m));
  }
  return Math.max(1, Math.ceil((v.goal - st.s - 1e-6) / v.vmax) + (v.stops.length - st.stopIdx));
}
/* Breitensuche über Runden. budget = höchstens so viele Probefahrten, sonst null */
function solve(W, maxR = 40, budget = 4e4, ovIdx, opt) {
  let fr = [newStates(W)],
    seen = new Set(),
    calls = 0;
  const TR = W.trains && W.trains.length;
  const OV = ovIdx || [],
    REV = (opt && opt.rev) || [],
    BUS = (opt && opt.bus) || [];
  const dl = W.vehicles.filter(v => v.deadline != null).map(v => v.deadline - W.start);
  if (dl.length && W.vehicles.every(v => v.deadline != null)) maxR = Math.min(maxR, Math.max(...dl));
  for (let r = 1; r <= maxR; r++) {
    const nx = [];
    for (const st of fr) {
      const opts = W.vehicles.map((v, i) => {
        let al = allowed(W, v, st[i], true).list;
        if (!REV.includes(i)) al = al.filter(s => s >= 0 || v.t.fixed);
        const l = (st[i].arrived && al.length > 1 ? [al[al.length - 1], 0] : al.slice().reverse()).map(s => [s, st[i].ln || 0]);
        let out = OV.includes(i) ? l.concat(l.filter(o => o[0] > 0).map(o => [o[0], (st[i].ln || 0) === 1 ? 0 : 1])) : l;
        if (BUS.includes(i)) out = out.concat(l.filter(o => o[0] > 0).map(o => [o[0], (st[i].ln || 0) === -1 ? 0 : -1]));
        return out;
      });
      for (const cmb of combosOf(opts)) {
        if (++calls > budget || (opt && opt.until && !(calls & 63) && performance.now() > opt.until)) return undefined;
        /* abgebrochen: unbekannt */ const sp = cmb.map(c => c[0]),
          lp = cmb.map(c => c[1]);
        const r0 = simulate(W, st, sp, 3, r - 1, lp);
        if (r0.fail) continue;
        const n = applyMove(W, st, sp, r0.s1, lp, r - 1);
        if (W.vehicles.some((v, i) => !n[i].arrived && v.deadline != null && W.start + r + lowerBound(v, n[i]) > v.deadline)) continue;
        if (n.every(s => s.arrived)) return r;
        const k =
          (TR || (W.blocks && W.blocks.length) || (W.dyn && W.dyn.length) ? r + "|" : "") +
          n
            .map(
              s =>
                s.s.toFixed(2) +
                "/" +
                s.stopIdx +
                "/" +
                (s.arrived ? 1 : 0) +
                (s.gone ? "g" : s.lot ? "p" : "") +
                "/" +
                (s.ln || 0) +
                "/" +
                (s.clr || 0)
            )
            .join(";");
        if (seen.has(k)) continue;
        seen.add(k);
        nx.push(n);
      }
    }
    fr = nx;
    if (!fr.length) return null;
  }
  return null;
}
/* ===== V4: Verkehr – Fahrzeuge, die selbst fahren =====
   Regeln (immer gleich, damit man sie vorausplanen kann):
   1. Fährt so schnell, wie die Strasse erlaubt.
   2. Hält ein halbes Feld Abstand und fährt in nichts hinein. Dabei rechnet der Verkehr so, als ob ihr stehen bleibt.
   3. Hält bei Stopp eine Runde an der Linie.
   4. Lässt Vortritt: Rechtsvortritt, Tafeln, und wer schon auf der Kreuzung ist.
   Die Absicht für die nächste Runde wird vorher grau angezeigt. */
const NPC_OK = ["velo", "töff", "auto", "lastwagen", "bus", "pizza", "neunplätzer", "kleinbus"];
/* Strassen, die am Kartenrand hinausführen: [x, y] der Randkachel */
function edgeExits(W) {
  const out = [];
  for (let y = 0; y < W.rows; y++)
    for (let c = 0; c < W.cols; c++) {
      const x = W.wabe ? c - Math.floor(y / 2) + WABEN_X : c,
        t = W.tiles[x + "," + y];
      if (!t || t.type !== "strasse" || t.tunnel) continue;
      if (
        (t.arms || []).some(
          d =>
            !W.tiles[x + DIR[d][0] + "," + (y + DIR[d][1])] &&
            (W.offen || draussen(W, x + DIR[d][0], y + DIR[d][1]))
        )
      )
        out.push([x, y]);
    }
  return out;
}
const MAX_NPC = 40 /* pro Zeile */,
  MAX_NPC_IMMER = 90 /* pro Zeile bei «immer» */,
  MAX_NPC_ALL = 200;
const npcRoom = (W, r, n0) => W.traffic.length < MAX_NPC_ALL && W.traffic.length - n0 < (r.immer ? MAX_NPC_IMMER : MAX_NPC);
/* kleiner Würfel mit festem Startwert (gleich auf allen Geräten) */
const npcHash = (...a) => {
  let h = 2166136261;
  for (const x of a) {
    h ^= x | 0;
    h = Math.imul(h, 16777619);
    h ^= h >>> 13;
  }
  return h >>> 0;
};
function buildTraffic(W) {
  W.traffic = [];
  const [bM, hM] = kartenMass(W),
    inMap = (x, y) => x >= 0 && y >= 0 && x <= bM && y <= hM;
  const ptOf = p => (typeof p === "string" ? W.places[p] : { name: p[0] + "," + p[1], x: p[0], y: p[1] });
  (W.trafficRaw || []).forEach(r => {
    if (r.zufall) return buildRandomTraffic(W, r, inMap);
    let pts = r.pts.map(ptOf);
    if (pts.some(p => !p)) {
      W.errors.push(`Verkehr (Zeile ${r.line + 1}): Ort „${r.pts.find(p => typeof p === "string" && !W.places[p])}“ fehlt.`);
      return;
    }
    const t = VT[r.key],
      proto = { t, key: r.key, W: t.W, L: t.L };
    /* Rundkurs: die Stationen mehrmals hintereinander, zurück zum Anfang */
    const stations = pts.length;
    if (r.rund) {
      const loop = pts.concat([pts[0]]),
        n = Math.max(2, Math.min(8, Math.ceil(40 / stations)));
      pts = [];
      for (let k = 0; k < n; k++) pts.push(...(k ? loop.slice(1) : loop));
    }
    const R = buildRoute(W, pts, proto);
    if (R.error) {
      W.errors.push(
        `Verkehr (Zeile ${r.line + 1}): ${R.error}${r.rund ? " (Rundkurs: es muss einen Weg zurück zur ersten Station geben)" : ""}`
      );
      return;
    }
    /* Halte an den Stationen (Feld-genau, damit der Verkehr genau dort steht) */
    const halts =
      r.halt > 0
        ? (R.marks || [])
            .slice(0, r.rund ? undefined : -1)
            .map(m => ({ s: Math.round(m.s0 + 2), n: r.halt, name: m.name }))
            .filter((h, k, a) => h.s > 0 && (!k || h.s > a[k - 1].s))
        : null;
    const q = sample(R, -5.6),
      s0 = inMap(q.x, q.y) ? 0 : -5;
    /* Der Verkehr wählt ab und zu einen anderen Weg (fest ausgewürfelt, damit alle Geräte das Gleiche sehen) */
    let alts = [];
    if (W.npcWege !== false && pts.length === 2) {
      try {
        alts = npcTurns(W, R, proto, pts);
      } catch (e) {
        alts = [];
      }
    }
    let k = 0;
    const n0 = W.traffic.length;
    for (let c = r.from; c <= r.until && npcRoom(W, r, n0); c += r.every || 1e9) {
      const hsh = ((c * 7919 + r.line * 104729 + k * 31) % 97) / 97,
        R2 = alts.length && !halts && hsh < 0.4 ? alts[k % alts.length].route : R;
      k++;
      W.traffic.push({
        ...proto,
        npc: true,
        label: t.n + (r.nr ? " " + r.nr : ""),
        person: "Verkehr",
        pi: -1,
        line: r.nr || null,
        id: W.traffic.length,
        from: c,
        route: R2,
        s0,
        stops: [],
        goal: R2.goalS,
        offS: R2.edgeS != null ? R2.edgeS + t.L / 30 + 0.5 : null,
        halts,
        rund: !!r.rund,
        dir: r.rund
          ? "Rundkurs " +
            pts
              .slice(0, stations)
              .map(p => p.name)
              .join(" → ")
          : pts[0].name + " → " + pts[pts.length - 1].name
      });
      if (!r.every) break;
    }
  });
  W.traffic.sort((a, b) => a.from - b.from);
  W.traffic.forEach((v, i) => (v.id = i));
}
/* Zufällige Wege: jedes Mal von einem Kartenrand zu einem anderen (fest ausgewürfelt, damit alle Geräte das Gleiche sehen) */
function buildRandomTraffic(W, r, inMap) {
  const ex = edgeExits(W),
    t = VT[r.key],
    proto = { t, key: r.key, W: t.W, L: t.L },
    cache = {};
  if (ex.length < 2) {
    W.errors.push(`Verkehr (Zeile ${r.line + 1}): Für zufällige Wege braucht es mindestens zwei Strassen, die am Kartenrand hinausführen.`);
    return;
  }
  const route = (a, b) => {
    const key = a + ">" + b;
    if (!(key in cache)) {
      const R = buildRoute(
        W,
        [ex[a], ex[b]].map(p => ({ name: p[0] + "," + p[1], x: p[0], y: p[1] })),
        proto
      );
      cache[key] = R.error ? null : R;
    }
    return cache[key];
  };
  let k = 0,
    any = false;
  const n0 = W.traffic.length;
  for (let c = r.from; c <= r.until && npcRoom(W, r, n0); c += r.every || 1e9) {
    let R = null,
      a = 0,
      b = 0;
    for (let tries = 0; tries < 12 && !R; tries++) {
      const h = npcHash(c, r.line, k, tries);
      a = h % ex.length;
      b = (a + 1 + ((h >>> 7) % (ex.length - 1))) % ex.length;
      R = route(a, b);
    }
    k++;
    if (R) {
      any = true;
      const q = sample(R, -5.6);
      W.traffic.push({
        ...proto,
        npc: true,
        label: t.n,
        person: "Verkehr",
        pi: -1,
        line: null,
        id: W.traffic.length,
        from: c,
        route: R,
        s0: inMap(q.x, q.y) ? 0 : -5,
        stops: [],
        goal: R.goalS,
        offS: R.edgeS != null ? R.edgeS + t.L / 30 + 0.5 : null,
        halts: null,
        dir: "Kachel " + kachelName(...ex[a]) + " → " + kachelName(...ex[b])
      });
    }
    if (!r.every) break;
  }
  if (!any) W.errors.push(`Verkehr (Zeile ${r.line + 1}): Kein Weg von Rand zu Rand gefunden.`);
}
function newNpc(W) {
  return (W.traffic || []).map(v => ({ s: v.s0, on: false, gone: false, stopAt: null, wait: 0, h: 0, hw: 0 }));
}
const npcActive = st => st.on && !st.gone;
function playerBodies(W, S) {
  return W.vehicles.map((v, i) => (S[i].gone || S[i].lot ? null : bodyAt(v, S[i].s, S[i].ln || 0)));
}
/* Wer neu dran ist, kommt auf die Strasse, sobald am Rand Platz ist. c = Uhrzeit */
function npcSpawn(W, S, N, c) {
  const TV = W.traffic || [];
  if (!TV.length) return N;
  N = N.map(s => ({ ...s }));
  const PB = playerBodies(W, S);
  TV.forEach((v, i) => {
    const st = N[i];
    if (st.on || st.gone || v.from > c) return;
    const B = bodyAt(v, st.s);
    if (PB.some(b => b && touch(b, B))) return;
    if (TV.some((w, j) => j !== i && npcActive(N[j]) && touch(bodyAt(w, N[j].s), B))) return;
    st.on = true;
  });
  return N;
}
/* Muss das Verkehrsfahrzeug vor der nächsten Kreuzung warten? */
function npcYield(W, S, N, i) {
  const v = W.traffic[i],
    st = N[i];
  for (const seg of v.route.segs) {
    if (!seg.entry || seg.s0 == null) continue;
    if (seg.s0 < st.s - 0.01) continue;
    if (seg.s0 - st.s > 7) break;
    const tile = seg.tile;
    if (tile.arms.length < 3 && !tile.rail && !tile.kreisel) continue;
    const cap = Math.max(0, Math.floor(seg.s0 - st.s + 1e-6)),
      key = tile.x + "," + tile.y,
      sign = tile.signs ? tile.signs[seg.entry] : null;
    /* Verkehrsdienst: hält den grauen Verkehr aus einer Richtung an */
    if (W.lotse && W.lotse.x === tile.x && W.lotse.y === tile.y && (W.lotse.ax === "NS" ? "NS" : "EW").includes(seg.entry))
      return { cap, why: "Verkehrsdienst" };
    if (tile.rail) {
      /* Bahnübergang: nicht anhalten, die Schranke prüft die Probefahrt */ continue;
    }
    if (sign === "stop" && st.stopAt !== key) return { cap, why: "Stopp" };
    const md = moveDir(seg.entry);
    const check = (o, os, isNpc, j) => {
      if (!os || os.gone) return null;
      if (isNpc && !npcActive(os)) return null;
      const sg = o.route.segs.find(g => g.tile === tile && g.entry);
      if (!sg || sg.entry === seg.entry) return null;
      const s = os.s;
      if (s < sg.s0 - 3 || s > sg.s0 + sg.n + o.L / 30) return null;
      const inside = s > sg.s0 + 0.05;
      if (!isNpc && os.arrived && o.offS == null && !inside) return null;
      if (inside) return "frei";
      /* Kreisel: wer schon drin ist, hat Vortritt; davor gibt es keinen Rechtsvortritt */
      if (tile.kreisel) return null;
      if (isNpc && st.wait >= 3) return null;
      const osg = tile.signs ? tile.signs[sg.entry] : null;
      if (tile.regel === "frei") return isNpc ? (vonRechts(md, sg.entry) ? "Vortritt" : null) : "Vortritt";
      if (sign && !osg) return "Vortritt";
      if (!sign && osg) return null;
      return vonRechts(md, sg.entry) ? "Vortritt" : null;
    };
    for (let p = 0; p < W.vehicles.length; p++) {
      const r = check(W.vehicles[p], S[p], false);
      if (r) return { cap, why: r === "frei" ? "Kreuzung besetzt" : "Vortritt", who: W.vehicles[p].person };
    }
    for (let j = 0; j < W.traffic.length; j++) {
      if (j === i) continue;
      const r = check(W.traffic[j], N[j], true, j);
      if (r) return { cap, why: r === "frei" ? "Kreuzung besetzt" : "Vortritt", who: "Verkehr" };
    }
    return null;
  }
  return null;
}
function npcRoadMax(v, s) {
  let max = 0;
  for (let k = v.t.max; k >= 1; k--) {
    let ok = true;
    for (let j = 1; j <= k; j++) {
      if (sample(v.route, s + j - 0.02).v < k * 10) {
        ok = false;
        break;
      }
    }
    if (ok) {
      max = k;
      break;
    }
  }
  return max;
}
/* Plan des Verkehrs für Runde r: so, als ob alle Spielenden stehen bleiben. */
function npcPlan(W, S, N, r) {
  const TV = W.traffic || [],
    sp = TV.map(() => 0),
    why = TV.map(() => "");
  if (!TV.length) return { sp, why, T: 0 };
  const PB = playerBodies(W, S),
    TR = W.trains || [],
    BL = activeBlocks(W, r, S),
    trT = trainTicks(W, r),
    decided = TV.map(() => false);
  const statB = TV.map((v, j) => (npcActive(N[j]) ? bodyAt(v, N[j].s) : null));
  const posJ = (j, tau) => N[j].s + (decided[j] ? Math.min(sp[j], tau) : 0);
  const hitAny = (B, i, tau) => {
    for (const pb of PB) if (pb && touch(B, pb)) return "Abstand";
    for (let j = 0; j < TV.length; j++) {
      if (j === i || !statB[j]) continue;
      const Bj = decided[j] && sp[j] > 0 ? bodyAt(TV[j], posJ(j, tau)) : statB[j];
      if (touch(B, Bj)) return "Abstand";
    }
    if (TR.length) {
      const ts = trainsAt(W, r, tau, 1);
      for (let k = 0; k < TR.length; k++) {
        const tr = TR[k];
        if (trainOn(tr, ts[k], ts[k]) && touch(bodyAt(tr, ts[k]), B)) return "Zug";
        for (const c of tr.cross) if (crossClosed(tr, c, ts[k]) && touch(B, c.zone)) return "Schranke";
      }
    }
    for (const b of BL)
      if (touch(B, b.zone))
        return b.art === "baustelle"
          ? "Baustelle"
          : b.art === "fuss"
            ? "Fussgänger"
            : b.art === "fels"
              ? "Felsbrocken"
              : b.art === "brücke"
                ? "Klappbrücke offen"
                : "Unfall";
    if (!B.ok) return "zu eng";
    return null;
  };
  const feasible = (i, k) => {
    const v = TV[i],
      s = N[i].s;
    let Tm = k;
    for (let j = 0; j < TV.length; j++) if (decided[j]) Tm = Math.max(Tm, sp[j]);
    Tm = Math.max(Tm, trT);
    for (let q = 1; q <= Tm * 4; q++) {
      const tau = q / 4,
        B = bodyAt(v, s + Math.min(k, tau));
      const h = hitAny(B, i, tau);
      if (h) return h;
    }
    if (k > 0) {
      const Bf = bodyAt(v, s + k + 0.5);
      for (const pb of PB) if (pb && touch(Bf, pb)) return "Abstand";
      for (let j = 0; j < TV.length; j++) {
        if (j === i || !statB[j]) continue;
        if (touch(Bf, bodyAt(TV[j], decided[j] ? N[j].s + sp[j] : N[j].s))) return "Abstand";
      }
    }
    return null;
  };
  TV.forEach((v, i) => {
    const st = N[i];
    if (!npcActive(st)) {
      decided[i] = true;
      return;
    }
    let max = npcRoadMax(v, st.s);
    /* Rundkurs/Stationen: genau an der Station anhalten und dort warten */
    const hh = v.halts && v.halts[st.h || 0];
    if (hh) {
      const d = hh.s - st.s;
      if (d <= 0.05) {
        max = 0;
        why[i] = "Halt " + (hh.name || "");
      } else if (d < max) max = Math.max(0, Math.floor(d + 1e-6));
    }
    const y = npcYield(W, S, N, i);
    if (y && y.cap < max) {
      max = y.cap;
      why[i] = y.why;
    }
    let k = max,
      last = null;
    for (; k >= 1; k--) {
      last = feasible(i, k);
      if (!last) break;
    }
    sp[i] = Math.max(0, k);
    if (sp[i] === 0 && !why[i]) why[i] = last || "wartet";
    if (sp[i] > 0 && sp[i] < max && last) why[i] = "";
    decided[i] = true;
  });
  return { sp, why, T: Math.max(0, ...sp) };
}
function npcApply(W, N, sp) {
  return N.map((st, i) => {
    const v = W.traffic[i];
    if (!npcActive(st)) return { ...st };
    const n = { ...st, s: st.s + sp[i], wait: sp[i] === 0 ? st.wait + 1 : 0 };
    const hh = v.halts && v.halts[st.h || 0];
    if (hh && Math.abs(st.s - hh.s) <= 0.05 && sp[i] === 0) {
      n.hw = (st.hw || 0) + 1;
      if (n.hw >= hh.n) {
        n.h = (st.h || 0) + 1;
        n.hw = 0;
      }
    }
    if (sp[i] === 0)
      for (const seg of v.route.segs) {
        if (!seg.entry || seg.s0 == null || seg.s0 < st.s - 0.01) continue;
        if (seg.s0 - st.s >= 1) break;
        if (seg.tile.signs && seg.tile.signs[seg.entry] === "stop") n.stopAt = seg.tile.x + "," + seg.tile.y;
        break;
      }
    if (v.offS != null ? n.s >= v.offS - 1e-6 : n.s >= v.goal - 1e-6) n.gone = true;
    return n;
  });
}
const npcPos = (N, sp, t, T) => N.map((st, i) => st.s + Math.min(sp[i] || 0, t * T));
/* Breitensuche mit Verkehr: Zustand = Spielende + Verkehr. */
function solveN(W, maxR = 40, budget = 4e4, opt) {
  const TV = W.traffic || [];
  if (!TV.length) return solve(W, maxR, budget, opt && opt.ov, opt);
  let fr = [{ S: newStates(W), N: npcSpawn(W, newStates(W), newNpc(W), W.start) }],
    seen = new Set(),
    calls = 0;
  const OV = (opt && opt.ov) || [];
  const dl = W.vehicles.filter(v => v.deadline != null).map(v => v.deadline - W.start);
  if (dl.length && W.vehicles.every(v => v.deadline != null)) maxR = Math.min(maxR, Math.max(...dl));
  for (let r = 1; r <= maxR; r++) {
    const nx = [];
    for (const { S: st, N } of fr) {
      const NP = npcPlan(W, st, N, r - 1);
      W._npcT = NP.T;
      const opts = W.vehicles.map((v, i) => {
        let al = allowed(W, v, st[i], true).list.filter(s => s >= 0 || v.t.fixed || (opt && opt.rev));
        const l = (st[i].arrived && al.length > 1 ? [al[al.length - 1], 0] : al.slice().reverse()).map(s => [s, st[i].ln || 0]);
        return OV.includes(i) ? l.concat(l.filter(o => o[0] > 0).map(o => [o[0], (st[i].ln || 0) === 1 ? 0 : 1])) : l;
      });
      for (const cmb of combosOf(opts)) {
        if (++calls > budget) {
          W._npcT = 0;
          return null;
        }
        const sp = cmb.map(c => c[0]),
          lp = cmb.map(c => c[1]);
        W._npcT = NP.T;
        const r0 = simulate(W, st, sp, 3, r - 1, lp, { N, sp: NP.sp });
        if (r0.fail) continue;
        const n = applyMove(W, st, sp, r0.s1, lp, r - 1);
        if (W.vehicles.some((v, i) => !n[i].arrived && v.deadline != null && W.start + r + lowerBound(v, n[i]) > v.deadline)) continue;
        if (n.every(s => s.arrived)) {
          W._npcT = 0;
          return r;
        }
        const N2 = npcSpawn(W, n, npcApply(W, N, NP.sp), W.start + r);
        const k =
          r +
          "|" +
          n
            .map(
              s =>
                s.s.toFixed(2) + "/" + s.stopIdx + "/" + (s.arrived ? 1 : 0) + (s.gone ? "g" : "") + "/" + (s.ln || 0) + "/" + (s.clr || 0)
            )
            .join(";") +
          "#" +
          N2.map(s => (s.on ? (s.gone ? "g" : s.s.toFixed(2) + (s.stopAt || "") + (s.h ? "h" + s.h + "." + s.hw : "")) : "-")).join(";");
        if (seen.has(k)) continue;
        seen.add(k);
        nx.push({ S: n, N: N2 });
      }
    }
    fr = nx;
    if (!fr.length) {
      W._npcT = 0;
      return null;
    }
  }
  W._npcT = 0;
  return null;
}
export {
  frachtOrt,
  viaKachel,
  haltLinien,
  haltHat,
  isLot,
  lotKeyOf,
  bbPartner,
  BB_FZ,
  zweiOf,
  KREISEL,
  kreiselPath,
  kreiselPoint,
  VALIAS,
  NPC_OK,
  MASSE,
  edgeExits,
  timeAfter,
  tunnelIn,
  tunnelClash,
  partDraw,
  isInner,
  routeJSON,
  routeRestore,
  ortKonflikte,
  routeAlternatives,
  useRoute,
  turnAhead,
  lotRoadW,
  kachelName,
  dynState,
  dynBlocks,
  dynSoon,
  trainRun,
  trainDep,
  blauZone,
  blauFelder,
  routeFrom,
  moveDir,
  buildTraffic,
  newNpc,
  npcSpawn,
  npcPlan,
  npcApply,
  npcPos,
  npcActive,
  solveN,
  TILE,
  STREETS,
  VT,
  DIR,
  OPP,
  UV,
  WABE_R,
  seiten,
  draussen,
  kartenMass,
  center,
  edgeMid,
  bogen,
  segPoint,
  RIGHTOF,
  LEFTOF,
  parseWorld,
  bodyAt,
  touch,
  newStates,
  allowed,
  simulate,
  applyMove,
  solve,
  rightOfWay,
  sample,
  lane,
  edgeKind,
  armKind,
  fmtTime,
  parseTime,
  ticksOf,
  posAt,
  tileAt,
  lagen,
  EBENEN,
  ebeneVon,
  widthAt,
  lanesAt,
  activeBlocks,
  obstF,
  INSEL,
  ENG,
  trainS,
  trainsAt,
  trainTicks,
  closedCrossings,
  railArms,
  waterArms,
  anlagenKnoepfe,
  tueAnlage,
  anlagenRollen,
  anlagenGrund,
  anlOf,
  fernStrecke,
  netzBlocks,
  netzSegs,
  TRAIN_V,
  partsOf,
  curveFit,
  PARTS,
  clearedMask,
  clearsBlock,
  laneTarget,
  BUSW
};
