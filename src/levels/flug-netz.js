/* Werkzeug für grosse Flugwelt-Karten (17.12.2026: alle Flugwelt-Levels grösser und komplexer, Vorbild «Ein Morgen über dem See»).
   Fluglinien werden als Pfade geschrieben: Startkachel und Schritte, z.B. pfad([2, 3], "O4 S2 W1").
   Kacheln: N O S W · Waben: O NO NW W SW SO (x nach Osten, y schräg nach Südosten).
   Aus allen Pfaden entstehen die Luft-Kacheln mit ihren Armen (Strecke, Kurve, Abzweig, Kreuzung, Ort, Platz).
   Boden-Kacheln (Pisten, Vorfeld, Gates) stehen einzeln; eine Linie, die in eine Boden-Kachel führt, gibt nur der Luft-Kachel davor den Arm. */

const VEC = {
  kachel: { N: [0, -1], O: [1, 0], S: [0, 1], W: [-1, 0] },
  waben: { O: [1, 0], NO: [1, -1], NW: [0, -1], W: [-1, 0], SW: [-1, 1], SO: [0, 1] }
};
const GEGEN = { N: "S", S: "N", O: "W", W: "O", NO: "SW", SW: "NO", NW: "SO", SO: "NW" };
const k = (x, y) => x + "," + y;

/* Pfad: [x, y] und Schritte «O4 S2 …» → Liste von [Kachel, Richtung zur nächsten] */
export function pfad(form, start, schritte) {
  const out = [];
  let [x, y] = start;
  for (const s of schritte.trim().split(/\s+/)) {
    const m = s.match(/^([A-Z]+)(\d*)$/);
    if (!m || !VEC[form][m[1]]) throw new Error(`Pfad ${start}: Schritt «${s}» gibt es nicht (${form})`);
    const [dx, dy] = VEC[form][m[1]];
    for (let i = 0; i < (m[2] === "" ? 1 : +m[2]); i++) {
      out.push([x, y, m[1]]);
      x += dx;
      y += dy;
    }
  }
  return out;
}

/* Karte: { linien: [[start, "Schritte"], …], boden: [Kacheln], orte: { "x,y": Name }, sprung: { "x,y": Name }, plaetze: { "x,y": Flughafen },
           zweispurig: [[start, "Schritte"], …] (diese Strecken-Kacheln bekommen zwei Spuren, eine pro Richtung) } */
export function karte(form, { linien = [], boden = [], orte = {}, sprung = {}, plaetze = {}, zweispurig = [] }) {
  const arme = new Map(),
    bodenSet = new Set(boden.map(t => k(t.x, t.y)));
  const add = (x, y, d) => {
    if (bodenSet.has(k(x, y))) return;
    const a = arme.get(k(x, y)) || [];
    if (!a.includes(d)) a.push(d);
    arme.set(k(x, y), a);
  };
  for (const [start, schritte] of linien)
    for (const [x, y, d] of pfad(form, start, schritte)) {
      const [dx, dy] = VEC[form][d];
      add(x, y, d);
      add(x + dx, y + dy, GEGEN[d]);
    }
  const zwei = new Set(zweispurig.flatMap(([start, schritte]) => pfad(form, start, schritte).map(([x, y]) => k(x, y))));
  const out = [...boden];
  for (const [kk, a] of arme) {
    const [x, y] = kk.split(",").map(Number);
    if (orte[kk] || sprung[kk]) {
      if (a.length !== 1) throw new Error(`Ort ${orte[kk] || sprung[kk]} bei ${kk} hat ${a.length} Arme`);
      out.push({ x, y, art: "ort", arme: a, ort: orte[kk] || sprung[kk], ...(sprung[kk] ? { sprung: true } : {}) });
    } else if (plaetze[kk]) out.push({ x, y, art: "platz", arme: a, flughafen: plaetze[kk] });
    else if (a.length === 1) throw new Error(`Offenes Ende bei ${kk}`);
    else if (a.length === 2) out.push({ x, y, art: "strecke", arme: a, ...(zwei.has(kk) ? { spur: 2 } : {}) });
    else out.push({ x, y, art: "luftkreuzung", arme: a });
  }
  return out;
}

/* Flughafen auf Kacheln: Piste von (x, y) nach Osten, n Kacheln; Vorfeld mit Gates an der Seite «S» oder «N».
   o: { seite: "S" | "N", gross (Gate A für grosse Flugzeuge), breit (breite Pistenenden) } */
export function kachelFlughafen(x, y, n, name, o = {}) {
  const seite = o.seite || "S",
    dy = seite === "S" ? 1 : -1,
    zu = GEGEN[seite],
    b = o.breit ? { breit: true } : {},
    out = [];
  for (let q = 0; q < n; q++) {
    if (q === 0) out.push({ x, y, art: "pistenende", arme: ["W", "O", seite], flughafen: name, ...b });
    else if (q === n - 1) out.push({ x: x + q, y, art: "pistenende", arme: ["O", "W", seite], ...b });
    else out.push({ x: x + q, y, art: "piste", arme: ["W", "O"] });
    const t = { x: x + q, y: y + dy, art: "vorfeld", arme: [q === 0 ? zu : "W", q === n - 1 ? zu : "O"] };
    if (q === 0 && o.gross) t.gross = true;
    out.push(t);
  }
  return out;
}

/* Kurze Piste (1 Kachel) für Kleinflugzeuge, Arme a–b (Piste) und Gate zur Seite */
export function kurzPiste(x, y, a, b, seite, name, form = "kachel") {
  const [dx, dy] = VEC[form][seite];
  return [
    { x, y, art: "kurzpiste", arme: [a, b, seite], flughafen: name },
    { x: x + dx, y: y + dy, art: "gate", arme: [GEGEN[seite]] }
  ];
}

/* Flughafen auf Waben: Piste von (x, y) nach Osten, Vorfeld eine Reihe darunter (SO/SW) oder darüber (NO/NW) */
export function wabenFlughafen(x, y, n, name, o = {}) {
  const unten = (o.seite || "S") === "S",
    out = [];
  const sL = unten ? "SO" : "NO",
    sR = unten ? "SW" : "NW";
  for (let q = 0; q < n; q++) {
    const b = o.breit ? { breit: true } : {};
    if (q === 0) out.push({ x, y, art: "pistenende", arme: ["W", "O", sL], flughafen: name, ...b });
    else if (q === n - 1) out.push({ x: x + q, y, art: "pistenende", arme: ["O", "W", sR], ...b });
    else out.push({ x: x + q, y, art: "piste", arme: ["W", "O"] });
  }
  /* Vorfeld: unten bei (x+q, y+1), oben bei (x+q+1, y-1) */
  for (let q = 0; q < n - 1; q++) {
    const vx = unten ? x + q : x + q + 1,
      vy = unten ? y + 1 : y - 1;
    const t = {
      x: vx,
      y: vy,
      art: "vorfeld",
      arme: [q === 0 ? GEGEN[sL] : "W", q === n - 2 ? GEGEN[sR] : "O"]
    };
    if (q === 0 && o.gross) t.gross = true;
    out.push(t);
  }
  return out;
}
