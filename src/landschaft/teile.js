// Alle Bauteile: Kantenarten, Netze, Formen und Sonderteile. Masse in mm wie im Spiel (Teil 150 mm).
// Eine Kante hat einen Buchstaben. Netze (Strasse, Schiene, Wasser, Boden-Luftfahrt, Luft) müssen am Rand genau weitergehen.
export const ARTEN = {
  m: { n: "Wiese", b: "#dfeab8" },
  w: { n: "Wald", b: "#2c8549" },
  u: { n: "Park", b: "#8fd49a" },
  d: { n: "Dorf", b: "#ff6a5e" },
  t: { n: "Stadt", b: "#b9b2a6" },
  i: { n: "Berg", b: "#cdbb93" },
  q: { n: "Quartierstrasse", netz: "S", w: 50, b: "#ececec" },
  s: { n: "Dorfstrasse", netz: "S", w: 65, mitte: 1, b: "#dcdcdc" },
  h: { n: "Hauptstrasse", netz: "S", w: 70, mitte: 1, b: "#c8c8c8" },
  a: { n: "Autostrasse", netz: "S", w: 100, b: "#a9a9a9" },
  e: { n: "Gasse", netz: "S", w: 35, b: "#f2f2f2" },
  k: { n: "Kiesweg", netz: "S", w: 30, b: "#e9ddc0" },
  b: { n: "Mit Busspur", netz: "S", w: 100, mitte: 1, b: "#ffd23a" },
  v: { n: "Mit Veloweg", netz: "S", w: 78, mitte: 1, b: "#e7a08f" },
  g: { n: "Einspur", netz: "G", w: 34, b: "#a08c74" },
  z: { n: "Doppelspur", netz: "G", w: 66, b: "#7d6a55" },
  f: { n: "Fluss", netz: "F", w: 60, b: "#8fd0ff" },
  c: { n: "Kanal", netz: "F", w: 44, b: "#69b4ea" },
  o: { n: "See und Meer", netz: "F", flaeche: 1, b: "#3aa0ff" },
  p: { n: "Piste", netz: "P", w: 82, b: "#9c9c9c" },
  r: { n: "Rollweg", netz: "P", w: 40, b: "#bdbdbd" },
  x: { n: "Vorfeld", netz: "P", flaeche: 1, b: "#d4d4d4" },
  n: { n: "Fussweg", netz: "W", w: 30, b: "#f0dcae" },
  l: { n: "Luftstrecke", netz: "L", w: 24, b: "#cfe6fb" }
};
export const NETZE = {
  S: { n: "Strasse", std: ["q"] },
  G: { n: "Gleis", std: ["g"] },
  F: { n: "Wasser", std: ["f"] },
  P: { n: "Flughafen", std: ["p", "r"] },
  L: { n: "Luftstrecke", std: ["l"] },
  W: { n: "Fussweg", std: ["n"] }
};
export const netz = k => ARTEN[k].netz;
export const istNetz = k => !!ARTEN[k].netz;
export const breite = (k, n) => Math.min(ARTEN[k].w || 0, n === 6 ? 84 : 100);
export const WELTEN = [
  { id: "land", n: "Landschaft", netze: [], arten: "mwudti" },
  { id: "strasse", n: "Strasse", netze: ["S"], arten: "qshaekbv" },
  { id: "fuss", n: "Zu Fuss", netze: ["W"], arten: "n" },
  { id: "schiene", n: "Schiene", netze: ["G"], arten: "gz" },
  { id: "wasser", n: "Wasser", netze: ["F"], arten: "fco" },
  { id: "luft", n: "Luft", netze: ["P", "L"], arten: "lprx" }
];
export const FORMEN = { gerade: "gerade", kurve: "Kurve", abzweig: "Abzweigung", kreuzung: "Kreuzung", ende: "Ende" };
export const FORMNAME = { schiene: { abzweig: "Weiche" }, strasse: { ende: "Sackgasse" }, luft: { ende: "Ende" } };

const abst = (n, a, b) => {
  const d = Math.abs(a - b) % n;
  return Math.min(d, n - d);
};
// Netze eines Musters: { S: { weg: [Kanten mit Weg], fl: [Kanten mit Wasser- oder Vorfeldfläche], form } }
export function netze(e) {
  const N = {},
    n = e.length;
  e.forEach((k, i) => {
    const z = netz(k);
    if (z) {
      N[z] ||= { weg: [], fl: [] };
      N[z][ARTEN[k].flaeche ? "fl" : "weg"].push(i);
    }
  });
  for (const z in N) {
    const W = N[z],
      a = z === "P" && W.weg.some(i => e[i] === "p") ? W.weg.filter(i => e[i] === "p") : W.weg;
    W.form = !W.weg.length
      ? "flaeche"
      : W.weg.length > 2
        ? W.weg.length === 3
          ? "abzweig"
          : "kreuzung"
        : W.weg.length === 1
          ? W.fl.length
            ? "muendung"
            : "ende"
          : a.length === 2
            ? abst(n, a[0], a[1]) === n / 2
              ? "gerade"
              : "kurve"
            : "abzweig";
    W.gerade = W.weg.length === 2 && abst(n, W.weg[0], W.weg[1]) === n / 2;
  }
  return N;
}
// Zusammenhängende Kanten; liegt die Fläche ringsum an, ist es ein einziger Lauf ohne Anfang
export const laeufe = (e, liste) =>
  liste.length === e.length
    ? [[...liste]]
    : liste
        .filter(i => !liste.includes((i + e.length - 1) % e.length))
        .map(i => {
          const l = [i];
          while (liste.includes((l.at(-1) + 1) % e.length)) l.push((l.at(-1) + 1) % e.length);
          return l;
        });
export const kreuzen = (a, b) => a && b && a.gerade && b.gerade && b.weg.some(i => i > a.weg[0] && i < a.weg[1]);
const allein = (N, z) => Object.keys(N).every(k => k === z || k === "L");
const nur = (z, f) => (N, e) => !!N[z] && !N[z].fl.length && allein(N, z) && f(N[z], e);
const breit = (N, e, l) => N.S.weg.every(i => l.includes(e[i]));
// Sonderteile: welt, Netz, Muster-Bedingung, std = Kantenart, falls nichts vorgegeben ist, seite = nicht symmetrisch
export const SONDER = {
  kreisel: {
    n: "Kreisel",
    welt: "strasse",
    std: ["q"],
    ok: (N, e) => !!N.S && allein(N, "S") && N.S.weg.length > 1 && breit(N, e, "qshekv")
  },
  zebra: { n: "Zebrastreifen", welt: "fuss", std: ["q"], ok: nur("S", S => S.weg.length === 2) },
  platz: { n: "Dorfplatz", welt: "fuss", std: ["n"], ok: N => !!N.W && allein(N, "W") },
  bank: { n: "Trottoir mit Bänkli", welt: "fuss", std: ["q"], ok: (N, e) => nur("S", S => S.gerade)(N, e) && breit(N, e, "qek") },
  bauT: {
    n: "Baustelle am Trottoir",
    welt: "fuss",
    std: ["q"],
    seite: 1,
    ok: (N, e) => nur("S", S => S.gerade)(N, e) && breit(N, e, "qshekbv")
  },
  insel: { n: "Verkehrsinsel", welt: "strasse", std: ["h"], ok: (N, e) => nur("S", S => S.gerade)(N, e) && breit(N, e, "shabv") },
  ausweich: {
    n: "Ausweichstelle",
    welt: "strasse",
    std: ["e"],
    seite: 1,
    ok: (N, e) => nur("S", S => S.gerade)(N, e) && breit(N, e, "qek")
  },
  eng: { n: "Engstelle", welt: "strasse", std: ["q"], ok: (N, e) => nur("S", S => S.gerade)(N, e) && breit(N, e, "qsh") },
  parkiert: {
    n: "Parkiertes Auto",
    welt: "strasse",
    std: ["q"],
    seite: 1,
    ok: (N, e) => nur("S", S => S.gerade)(N, e) && breit(N, e, "qshbv")
  },
  bauS: { n: "Baustelle", welt: "strasse", std: ["q"], seite: 1, ok: (N, e) => nur("S", S => S.gerade)(N, e) && breit(N, e, "qshbv") },
  halt: { n: "Bushaltestelle", welt: "strasse", std: ["s"], seite: 1, ok: (N, e) => nur("S", S => S.gerade)(N, e) && breit(N, e, "qshb") },
  tunnelS: { n: "Tunnel", welt: "strasse", std: ["q"], ok: (N, e) => nur("S", S => S.gerade)(N, e) && breit(N, e, "qshekv") },
  klapp: { n: "Klappbrücke", welt: "strasse", std: ["q", "f"], ok: (N, e) => !!kreuzen(N.S, N.F) && !N.G && !N.P && breit(N, e, "qshekv") },
  parkplatz: { n: "Parkplatz", welt: "strasse", std: ["q"], ok: (N, e) => nur("S", S => S.weg.length === 1)(N, e) },
  busbahnhof: { n: "Busbahnhof", welt: "strasse", std: ["s"], ok: (N, e) => nur("S", S => S.weg.length === 1)(N, e) },
  bahnhof: { n: "Bahnhof", welt: "schiene", std: ["g"], ok: nur("G", G => G.gerade || G.weg.length === 1) },
  wechsel: { n: "Spurwechsel", welt: "schiene", std: ["z"], ok: (N, e) => nur("G", G => G.gerade && G.weg.every(i => e[i] === "z"))(N, e) },
  tunnelG: { n: "Tunnel", welt: "schiene", std: ["g"], ok: nur("G", G => G.gerade) },
  fernG: { n: "Fernstrecke", welt: "schiene", std: ["g"], ok: nur("G", G => G.weg.length === 2) },
  schleuse: { n: "Schleuse", welt: "wasser", std: ["c"], seite: 1, ok: nur("F", F => F.gerade) },
  doppelschleuse: { n: "Doppelschleuse", welt: "wasser", std: ["c"], seite: 1, ok: nur("F", F => F.gerade) },
  hafen: { n: "Hafen", welt: "wasser", std: ["f"], ok: nur("F", F => F.weg.length === 1) },
  ausweichF: { n: "Ausweichstelle", welt: "wasser", std: ["c"], ok: nur("F", F => F.gerade) },
  start: {
    n: "Start und Landung",
    welt: "luft",
    std: ["p", "l"],
    ok: (N, e) => !!N.P && !!N.L && !N.S && !N.G && !N.F && N.P.weg.length === 1 && e[N.P.weg[0]] === "p" && N.L.weg.length === 1
  },
  platzh: { n: "Platz H", welt: "luft", std: ["l"], ok: N => !!N.L && N.L.weg.length === 1 && Object.keys(N).length === 1 },
  sprung: { n: "Sprungplatz", welt: "luft", std: ["l"], ok: N => !!N.L && N.L.weg.length === 1 && Object.keys(N).length === 1 },
  kurz: { n: "Kurze Piste", welt: "luft", std: ["r"], ok: (N, e) => nur("P", P => P.weg.length === 1 && e[P.weg[0]] === "r")(N, e) },
  gate: {
    n: "Gate",
    welt: "luft",
    std: ["x", "r"],
    ok: (N, e) =>
      !!N.P && allein(N, "P") && !e.includes("p") && ((N.P.weg.length === 1 && !N.P.fl.length) || (!N.P.weg.length && N.P.fl.length === 1))
  },
  fernL: { n: "Fernstrecke", welt: "luft", std: ["l"], ok: N => !!N.L && N.L.weg.length === 2 && Object.keys(N).length === 1 }
};
export const ORTE = {
  S: [
    "Schulhaus",
    "Post",
    "Bäckerei",
    "Spital",
    "Schwimmbad",
    "Feuerwehr",
    "Bibliothek",
    "Gärtnerei",
    "Polizei",
    "Pizzeria",
    "Kino",
    "Campingplatz"
  ],
  G: ["Bahnhof Tal", "Bahnhof Berg", "Bahnhof Wald", "Bahnhof Dorf", "Bahnhof See", "Güterbahnhof"],
  F: ["Hafen", "Werft", "Mühle", "Säge", "Badi", "Bootshaus"],
  P: ["Tower", "Terminal", "Hangar", "Flugfeuerwehr"],
  L: ["Flugschule", "Wetterstation"],
  W: ["Kiosk", "Waldspielplatz", "Vita-Parcours", "Aussichtspunkt"],
  w: ["Forsthaus", "Waldhütte", "Waldschule"],
  d: ["Kirche", "Rathaus", "Markthalle"],
  t: ["Museum", "Hotel", "Theater"],
  i: ["Berghütte", "Bergstation"],
  u: ["Pavillon", "Spielplatz"],
  m: ["Bauernhof", "Scheune"]
};
// Netzname für die Meldung an die Spielenden
export const nameVon = k => ARTEN[k].n;
// Hindernisse auf einer Strassenseite: so viele mm ragen sie vom Rand in die Fahrbahn
export const HINDERNIS = { parkiert: 20, bauS: 20 };
