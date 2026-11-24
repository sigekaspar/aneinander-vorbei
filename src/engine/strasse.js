/* Spielmotor «Eine Strasse» (aus Version 1; neu: Spurwechsel zum besten Zeitpunkt) */
const FELD = 30,
  GAP = 2,
  TAPER = 10,
  BAYT = 40,
  BAYD = 30,
  BUSW = 32,
  BUST = 30;
const STREETS = {
  hauptstrasse: { n: "Hauptstrasse", w: 70, v: 60, c: 1 },
  dorfstrasse: { n: "Dorfstrasse", w: 65, v: 50, c: 1 },
  quartierstrasse: { n: "Quartierstrasse", w: 45, v: 40, c: 0 },
  gasse: { n: "Gasse", w: 35, v: 30, c: 0 },
  kiesweg: { n: "Kiesweg", w: 30, v: 20, c: 0 },
  brücke: { n: "Brücke", w: 40, v: 30, c: 0, bridge: 1 }
};
const VT = {
  velo: { n: "Velo", W: 7, L: 21, max: 2, rv: 1 },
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
  tram: { n: "Tram", W: 27, L: 345, max: 3, fixed: 3, rev: 1, bus: 1 }
};
const INSEL = 12,
  ENG = 20;
/* Verkehrsinsel und Einengung: um die Mitte x, 160 mm mit Anlauf */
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
function obstF(d) {
  d = Math.abs(d);
  if (d <= 20) return 1;
  if (d < 40) return 1 - (d - 20) / 20;
  return 0;
}
const VALIAS = {
  toeff: "töff",
  neunplaetzer: "neunplätzer",
  van: "neunplätzer",
  minibus: "kleinbus",
  motorrad: "töff",
  lkw: "lastwagen",
  fahrrad: "velo",
  pizzakurier: "pizza",
  lieferdienst: "pizza",
  krankenwagen: "ambulanz",
  feuerwehrauto: "feuerwehr"
};
const ARTN = {
  unfall: "Unfall",
  brand: "Brand",
  baustelle: "Baustelle",
  fuss: "Fussgänger",
  fels: "Felsbrocken",
  brücke: "Klappbrücke offen"
};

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
function fmtTime(m) {
  m = ((Math.round(m) % 1440) + 1440) % 1440;
  return Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
}

function parseLevel(txt) {
  const sm = String(txt || "").match(/^start\s*:\s*(\d{1,2}[:.]\d{2})/m);
  REF = null;
  REF = sm ? parseTime(sm[1]) : null;
  try {
    return parseLevel0(txt);
  } finally {
    REF = null;
  }
}
function parseLevel0(txt) {
  const L = {
    name: "Eigenes Level",
    start: 450,
    target: null,
    hint: "",
    story: "",
    outro: "",
    sections: [],
    bays: [],
    stops: [],
    vehicles: [],
    islands: [],
    narrows: [],
    blocks: [],
    dyn: [],
    tunnels: [],
    buses: [],
    deliveries: [],
    wall: null,
    errors: [],
    length: 0
  };
  let x = 0;
  const err = (i, t) => L.errors.push(`Zeile ${i + 1}: ${t}`);
  txt.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.replace(/#.*$/, "").trim();
    if (!line) return;
    const m = line.match(/^([a-zäöüA-ZÄÖÜ]+)\s*:\s*(.*)$/);
    if (!m) {
      err(i, "nicht verstanden");
      return;
    }
    const key = m[1].toLowerCase(),
      val = m[2].trim(),
      parts = val.split(/\s+/);
    if (key === "name") L.name = val;
    else if (key === "kennung") L.kid = val; /* feste Kennung einer eigenen Karte (Abgleich zwischen Geräten) */
    else if (key === "stufe") L.stufe = val;
    else if (key === "kapitel") L.kapitel = val;
    else if (key === "art") L.art = /hin(ü|ue)ber/i.test(val) ? "hinueber" : "orte";
    else if (key === "hinweis") L.hint = val;
    /* eingescannte Bilder als Aussehen: aussehen: Person | bild | vorne (Grad im Bild), ortbild: Ort | bild */
    else if (key === "aussehen") {
      const q = val.split("|").map(s => s.trim());
      if (!q[0] || !q[1]) err(i, "aussehen: Person | bild | vorne");
      else (L.looks = L.looks || {})[q[0]] = { id: q[1], deg: +q[2] || 0 };
    } else if (key === "ortbild") {
      const q = val.split("|").map(s => s.trim());
      if (!q[0] || !q[1]) err(i, "ortbild: Ort | bild");
      else (L.ortLooks = L.ortLooks || {})[q[0]] = q[1];
    } else if (key === "bild") {
      const p = val.split(/\s+/),
        x = +p[1],
        y = +p[2];
      L.pics = L.pics || [];
      if (!p[0] || !isFinite(x) || !isFinite(y)) err(i, "bild: name x y");
      else L.pics.push({ id: p[0], x, y, s: +p[3] || 1, name: (p[4] || "").replace(/_/g, " ") });
    } else if (key === "bilddaten") {
      const p = val.split(/\s+/);
      L.bilder = L.bilder || {};
      if (/^data:image\//.test(p[1] || "")) L.bilder[p[0]] = p[1];
    } else if (key === "geschichte") L.story = val;
    else if (key === "ende") L.outro = val;
    else if (key === "start") {
      const t = parseTime(val);
      if (t == null) err(i, "Zeit wie 7:30 schreiben");
      else L.start = t;
    } else if (key === "ziel") {
      const t = parseTime(val);
      if (t == null) err(i, "Zeit wie 7:45 schreiben");
      else L.target = t;
    } else if (key === "strasse") {
      const sk = (parts[0] || "").toLowerCase().replace("bruecke", "brücke"),
        t = STREETS[sk],
        len = parseFloat(parts[1]);
      if (!t) {
        err(i, `Strassenart „${parts[0]}“ gibt es nicht`);
        return;
      }
      if (!(len >= 60)) {
        err(i, "Länge in mm angeben, mindestens 60");
        return;
      }
      L.sections.push({ ...t, key: sk, x0: x, x1: x + len });
      x += len;
    } else if (key === "ausweichstelle") {
      const a = parseFloat(parts[0]),
        b = parseFloat(parts[1]);
      if (!(b > a)) {
        err(i, "von und bis in mm angeben, z.B. 450 560");
        return;
      }
      L.bays.push({ x0: a, x1: b, side: /oben/i.test(parts[2] || "") ? -1 : 1 });
    } else if (key === "haltestelle") {
      const a = parseFloat(parts[1]),
        b = parseFloat(parts[2]);
      if (!parts[0] || !(b - a >= FELD)) {
        err(i, "Linie, von, bis angeben (mindestens 30 mm lang), z.B. 13 440 500");
        return;
      }
      L.stops.push({ line: parts[0], x0: a, x1: b });
    } else if (key === "busspur") {
      const a = parseFloat(parts[0]),
        b = parseFloat(parts[1]);
      if (!(b > a)) {
        err(i, "busspur: von bis in mm und oben/unten, z.B. 100 700 unten");
        return;
      }
      L.buses.push({ x0: a, x1: b, side: /oben/i.test(parts[2] || "") ? -1 : 1 });
    } else if (key === "lieferung") {
      const a = parseFloat(parts[0]),
        b = parseFloat(parts[1]);
      if (!(b - a >= FELD)) {
        err(i, "lieferung: von bis in mm (mindestens 30 mm) und Name, z.B. 400 440 Grosi");
        return;
      }
      L.deliveries.push({ x0: a, x1: b, name: parts.slice(2).join(" ") || "Kunde", deliver: 1 });
    } else if (key === "insel") {
      const a = parseFloat(parts[0]);
      if (!(a >= 0)) {
        err(i, "insel: Mitte in mm, z.B. 400");
        return;
      }
      L.islands.push({ x: a });
    } else if (key === "einengung") {
      const a = parseFloat(parts[0]);
      if (!(a >= 0)) {
        err(i, "einengung: Mitte in mm und oben/unten, z.B. 400 unten");
        return;
      }
      L.narrows.push({ x: a, side: /oben/i.test(parts[1] || "") ? -1 : 1 });
    } else if (key === "fussgänger" || key === "fussganger" || key === "fels" || key === "schiff") {
      const art = key === "fels" ? "fels" : key === "schiff" ? "schiff" : "fuss",
        kv = {};
      let x = null,
        t0 = null;
      parts.forEach(q => {
        const m2 = q.match(/^(\w+)=(.*)$/);
        if (m2) kv[m2[1].toLowerCase()] = m2[2];
        else if (/^\d+:\d\d$/.test(q)) t0 = parseTime(q);
        else if (x == null && isFinite(+q)) x = +q;
      });
      if (t0 == null || (art !== "schiff" && !(x >= 0))) {
        err(
          i,
          art === "schiff"
            ? "schiff: 7:34 [alle=10]"
            : `${key}: Ort in mm und Zeit, z.B. ${key}: 450 7:32${art === "fuss" ? " [schritte=5] [pause=5]" : " [alle=12] [von=oben]"}`
        );
        return;
      }
      L.dyn.push(
        art === "fuss"
          ? { art, x, t0, n: Math.max(2, +kv.schritte || 5), p: Math.max(1, +kv.pause || 5) }
          : art === "fels"
            ? { art, x, t0, every: Math.max(5, +kv.alle || 12), up: /unten/i.test(kv.von || "") }
            : { art, t0, every: Math.max(5, +kv.alle || 10) }
      );
    } else if (key === "tunnel") {
      const a = parseFloat(parts[0]),
        b = parseFloat(parts[1]);
      if (!(b > a)) {
        err(i, "tunnel: von bis in mm");
        return;
      }
      L.tunnels.push({ x0: a, x1: b });
    } else if (key === "sichtwand") {
      const a = parseFloat(parts[0]);
      if (!(a > 0)) {
        err(i, "sichtwand: Stelle in mm");
        return;
      }
      L.wall = { x: a };
    } else if (key === "sperrung") {
      const a = parseFloat(parts[0]),
        b = parseFloat(parts[1]),
        f = parseTime(parts[2] || ""),
        open = /^(-|–|offen)$/i.test(parts[3] || ""),
        t2 = open ? null : parseTime(parts[3] || "");
      if (!(b > a) || f == null || (t2 == null && !open)) {
        err(i, "sperrung: von bis 7:32 7:36 oben/unten/ganz [unfall|brand] [räumt=polizei]");
        return;
      }
      const rest = parts.slice(4).join(" "),
        rm = rest.match(/r(?:ä|ae)umt=(\S+)/i);
      let need = null;
      if (rm) {
        const nk = VALIAS[rm[1].toLowerCase()] || rm[1].toLowerCase();
        if (VT[nk] && VT[nk].blau) need = nk;
        else err(i, "räumt=polizei, feuerwehr oder ambulanz");
      }
      if (t2 == null && !need) {
        err(i, "Eine Sperrung ohne Ende braucht räumt=polizei, feuerwehr oder ambulanz");
        return;
      }
      L.blocks.push({
        x0: a,
        x1: b,
        from: f,
        to: t2,
        side: /oben/i.test(parts[4] || "") ? -1 : /unten/i.test(parts[4] || "") ? 1 : 0,
        art: /unfall/i.test(rest) ? "unfall" : /brand/i.test(rest) ? "brand" : "baustelle",
        need,
        bild: (rest.match(/bild=(\S+)/) || [])[1] || null
      });
    } else if (key === "fahrzeug") {
      const p = val.split("|").map(s => s.trim());
      const words = (p[0] || "").split(/\s+/),
        k0 = (words[0] || "").toLowerCase(),
        k = VALIAS[k0] || k0,
        t = VT[k];
      if (!t) {
        err(i, `Fahrzeug „${words[0]}“ gibt es nicht`);
        return;
      }
      const dir = /links/i.test(p[3] || "") ? -1 : 1,
        sx = parseFloat(p[4]);
      if (!(sx >= 0)) {
        err(i, "Startposition in mm fehlt");
        return;
      }
      const route = (p[2] || "").split(/→|->|\bnach\b/).map(s => s.trim());
      /* über (via): Zwischenhalte mit Stelle in mm, z. B. «Zuhause → Lädeli 400 → Schule»; dort einmal anhalten */
      const via = [];
      route.slice(1, -1).forEach(w => {
        const mm = w.match(/^(.*\S)\s+(\d+(?:\.\d+)?)$/);
        if (!mm) {
          err(i, `über „${w}“: Ort und Stelle in mm, z. B. Lädeli 400`);
          return;
        }
        via.push({ name: mm[1], x: +mm[2] });
      });
      L.vehicles.push({
        t,
        key: k,
        label: t.n + (words[1] ? " " + words[1] : ""),
        line: words[1] || null,
        person: p[1] || "Person",
        from: route[0] || "",
        to: route.length > 1 ? route[route.length - 1] : "",
        via,
        dir,
        x: sx,
        deadline: p[5] ? parseTime(p[5]) : null,
        intent: p[6] || ""
      });
    } else err(i, `„${m[1]}“ kenne ich nicht`);
  });
  L.length = x;
  if (L.art === "hinueber") queueX(L);
  if (!L.sections.length) L.errors.push("Es braucht mindestens eine Strasse.");
  const persons = [];
  L.vehicles.forEach((v, i) => {
    v.id = i;
    v.W = v.t.W;
    v.L = v.t.L;
    v.goal = v.dir > 0 ? L.length - 50 : 50;
    v.offX = v.dir > 0 ? L.length + v.L + 2 : -v.L - 2;
    v.offS = v.offX;
    if (!persons.includes(v.person)) persons.push(v.person);
    v.pi = persons.indexOf(v.person);
    if (L.art === "hinueber") v.pi = v.dir > 0 ? 0 : 1; /* Farbe nach Seite */
    v.stops = (k =>
      k === "pizza" ? L.deliveries.filter(d => (v.dir > 0 ? d.x1 > v.x : d.x0 < v.x)) : L.stops.filter(s => v.line && s.line === v.line))(
      v.key
    )
      .concat((v.via || []).map(w => ({ x0: w.x - 15, x1: w.x + 15, name: w.name, via: 1 })))
      .sort((a, b) => (v.dir < 0 ? b.x0 - a.x0 : a.x0 - b.x0));
    (v.via || []).forEach(w => {
      if (v.dir > 0 ? w.x <= v.x : w.x >= v.x)
        L.errors.push(`${v.label}: „${w.name}“ (${w.x}) liegt nicht auf dem Weg, sondern hinter dem Start.`);
      else if (w.x < 0 || w.x > L.length) L.errors.push(`${v.label}: „${w.name}“ (${w.x}) liegt nicht auf der Strasse.`);
    });
    const [a, b] = span(v, v.x);
    if (a < -1 || b > L.length + 1) L.errors.push(`${v.label} steht nicht ganz auf der Strasse (Start ${v.x}).`);
  });
  L.blocks.forEach((b, k) => {
    b.id = k;
    if (b.need && !L.vehicles.some(v => v.key === b.need))
      L.errors.push(`Sperrung bei ${b.x0}: Es braucht ein Fahrzeug „${VT[b.need].n}“, das sie räumt.`);
  });
  L.persons = persons;
  if (L.sections.length) {
    const V = L.vehicles;
    V.forEach((v, i) => {
      if (!placeY(L, v, v.x).ok) L.errors.push(`${v.person}: ${v.label} ist zu breit für die Strasse am Start.`);
      for (let j = i + 1; j < V.length; j++) {
        const w = V[j];
        if (touch(v, v.x, placeY(L, v, v.x).y, w, w.x, placeY(L, w, w.x).y))
          L.errors.push(`${v.person} und ${w.person} stehen am Start aufeinander. Verschiebe eine Startposition.`);
      }
    });
  }
  return L;
}
function sectionAt(L, x) {
  const S = L.sections;
  for (const s of S) if (x >= s.x0 && x < s.x1) return s;
  return x < 0 ? S[0] : S[S.length - 1];
}
function half(L, x) {
  const S = L.sections;
  if (x <= S[0].x0) return S[0].w / 2;
  for (let i = 0; i < S.length; i++) {
    const s = S[i];
    if (x < s.x1 - TAPER || i === S.length - 1) {
      if (i > 0 && x < s.x0 + TAPER) {
        const p = S[i - 1];
        return p.w / 2 + ((s.w / 2 - p.w / 2) * (x - (s.x0 - TAPER))) / (2 * TAPER);
      }
      return s.w / 2;
    }
  }
  return S[S.length - 1].w / 2;
}
function bay(L, x, side) {
  let d = 0;
  for (const b of L.bays) {
    if (b.side !== side) continue;
    let t = 0;
    if (x >= b.x0 - BAYT && x < b.x0) t = (x - (b.x0 - BAYT)) / BAYT;
    else if (x >= b.x0 && x <= b.x1) t = 1;
    else if (x > b.x1 && x < b.x1 + BAYT) t = 1 - (x - b.x1) / BAYT;
    d += t * BAYD;
  }
  return d;
}
function busW(L, x, side) {
  let d = 0;
  for (const b of L.buses || []) {
    if (b.side !== side) continue;
    let t = 0;
    if (x >= b.x0 - BUST && x < b.x0) t = (x - (b.x0 - BUST)) / BUST;
    else if (x >= b.x0 && x <= b.x1) t = 1;
    else if (x > b.x1 && x < b.x1 + BUST) t = 1 - (x - b.x1) / BUST;
    d = Math.max(d, t * BUSW);
  }
  return d;
}
function islandF(L, x) {
  let f = 0;
  for (const o of L.islands || []) f = Math.max(f, obstF(x - o.x));
  return f;
}
function narrowD(L, x, side) {
  let d = 0;
  for (const o of L.narrows || []) if (o.side === side) d = Math.max(d, ENG * obstF(x - o.x));
  return d;
}
const topE = (L, x) => -half(L, x) - bay(L, x, -1) - busW(L, x, -1) - (INSEL / 2) * islandF(L, x) + narrowD(L, x, -1),
  botE = (L, x) => half(L, x) + bay(L, x, 1) + busW(L, x, 1) + (INSEL / 2) * islandF(L, x) - narrowD(L, x, 1);
/* «Hinüber»: Jede Gruppe steht hintereinander am eigenen Ende, in der Reihenfolge der Zeilen (erstes Fahrzeug = vorne, am nächsten zur Mitte) */
const QGAP = 6;
function queueX(L) {
  [1, -1].forEach(d => {
    const q = L.vehicles.filter(v => v.dir === d);
    let edge = 4;
    for (let k = q.length - 1; k >= 0; k--) {
      const v = q[k],
        len = (v.t && v.t.L) || v.L || 45;
      v.x = d > 0 ? edge + len : L.length - edge - len;
      edge += len + QGAP;
    }
  });
}
/* Reihenfolge im Text ändern: Fahrzeug i um delta Plätze in seiner Gruppe verschieben */
function moveInQueue(txt, i, delta) {
  const lines = txt.split("\n"),
    vi = [];
  lines.forEach((l, k) => {
    if (/^fahrzeug\s*:/.test(l)) vi.push(k);
  });
  const dirOf = k => (/\|\s*links\s*\|/i.test(lines[k]) ? -1 : 1),
    me = vi[i];
  if (me == null) return txt;
  const grp = vi.filter(k => dirOf(k) === dirOf(me)),
    pos = grp.indexOf(me),
    to = pos + delta;
  if (to < 0 || to >= grp.length) return txt;
  const a = grp[pos],
    b = grp[to],
    t = lines[a];
  lines[a] = lines[b];
  lines[b] = t;
  return lines.join("\n");
}
function span(v, x) {
  return v.dir > 0 ? [x - v.L, x] : [x, x + v.L];
}
/* Jedes Fahrzeug hält sich selbst rechts. Gibt y und ob es passt. */
/* ov: 0 rechte Spur, 1 linke Spur (überholen). Bei einer Verkehrsinsel bleibt jede Spur auf ihrer Seite. */
/* Lange Fahrzeuge: das Hinterteil folgt der Spur (Gelenkbus 2 Teile, Tram 5 Teile, sonst ganz) und darf Insel und Randstein ein wenig überfahren. */
const PARTS = { gelenkbus: 2, tram: 5 },
  OVERRUN = 4,
  SCHRAEG = 30; /* lange starre Fahrzeuge: jede Hälfte darf schräg stehen (bis 30 mm versetzt), z. B. bei einer Insel gleich nach einer engen Strasse */
function placeY(L, v, x, ov) {
  const [a, b] = span(v, x);
  let mt = -1e9,
    mb = 1e9,
    mtN = -1e9,
    mbN = 1e9,
    isl = 0;
  ov = ov || 0;
  const T = [],
    B = [];
  for (let s = a; ; s += 3) {
    if (s > b) s = b;
    const cx = Math.max(0, Math.min(L.length, s)),
      te = topE(L, cx),
      be = botE(L, cx);
    mt = Math.max(mt, te);
    mb = Math.min(mb, be);
    mtN = Math.max(mtN, te + busW(L, cx, -1));
    mbN = Math.min(mbN, be - busW(L, cx, 1));
    let t2 = te,
      b2 = be;
    const f = islandF(L, cx);
    if (f > 0) {
      isl = 1;
      if (v.dir > 0) {
        mt = Math.max(mt, (INSEL / 2) * f);
        mtN = Math.max(mtN, (INSEL / 2) * f);
        t2 = Math.max(t2, (INSEL / 2) * f);
      } else {
        mb = Math.min(mb, (-INSEL / 2) * f);
        mbN = Math.min(mbN, (-INSEL / 2) * f);
        b2 = Math.min(b2, (-INSEL / 2) * f);
      }
    }
    T.push(t2);
    B.push(b2);
    if (s === b) break;
  }
  const longV = v.L >= 90 && v.W >= 27;
  let fits = mb - mt >= v.W - 0.01;
  if (!fits && longV) {
    const n = Math.max(1, Math.round(v.L / (PARTS[v.key] || 1) / 3)),
      tol = v.W - OVERRUN;
    fits = true;
    for (let i = 0; i + n <= T.length && fits; i++) {
      let t = -1e9,
        bb = 1e9;
      for (let j = i; j < Math.min(T.length, i + n + 1); j++) {
        t = Math.max(t, T[j]);
        bb = Math.min(bb, B[j]);
      }
      if (bb - t < tol) fits = false;
    }
    if (T.length <= n) {
      fits = mb - mt >= tol;
    }
    if (!fits && !PARTS[v.key]) {
      const h = v.W / 2 - OVERRUN,
        m = T.length - 1,
        mid = Math.round(m / 2);
      /* Wie ein echter Bus: Vorder- und Hinterachse folgen der Spur, jede Hälfte darf schräg stehen. */
      const line = (j0, j1) => {
        const mm = j1 - j0;
        for (let k = -40; k <= 40; k++) {
          const sl = (SCHRAEG * k) / 40 / Math.max(1, mm);
          let lo = -1e9,
            hi = 1e9;
          for (let j = j0; j <= j1; j++) {
            lo = Math.max(lo, T[j] + h - sl * (j - j0));
            hi = Math.min(hi, B[j] - h - sl * (j - j0));
          }
          if (hi >= lo) return true;
        }
        return false;
      };
      fits = m > 0 && line(0, mid) && line(mid, m);
    }
  }
  if (isl && ov > 0) ov = 0;
  const room = mb - mt,
    roomN = mbN - mtN;
  let y;
  if (roomN >= v.W + 1) {
    const yr = v.dir > 0 ? mbN - v.W / 2 - 0.5 : mtN + v.W / 2 + 0.5,
      yl = v.dir > 0 ? mtN + v.W / 2 + 0.5 : mbN - v.W / 2 - 0.5,
      yb = v.dir > 0 ? mb - v.W / 2 - 0.5 : mt + v.W / 2 + 0.5;
    y = ov >= 0 ? yr + (yl - yr) * ov : yr + (yb - yr) * -ov;
  } else y = (mb + mt) / 2;
  return { y, ok: fits };
}
/* Ein langer starrer Bus darf sich etwas drehen, um an einem anderen Fahrzeug vorbeizukommen (vorne und hinten verschieden weit seitlich).
   Rückgabe: null = niemand im Weg, false = geht nicht, sonst {y, ang, ya, yb} (ya hinten links im Plan = kleinstes x, yb beim grössten x). */
function tiltFor(L, V, xs, ys, act, i) {
  const v = V[i];
  if (!(v.L >= 90 && v.W >= 27) || PARTS[v.key]) return null;
  const hit = V.map((w, j) => j !== i && act[j] && touch(v, xs[i], ys[i], w, xs[j], ys[j]));
  if (!hit.some(Boolean)) return null;
  const [a, b] = span(v, xs[i]),
    T = [],
    B = [],
    X = [];
  for (let s = a; ; s += 3) {
    if (s > b) s = b;
    const cx = Math.max(0, Math.min(L.length, s));
    let t = topE(L, cx) + v.W / 2 - OVERRUN,
      bo = botE(L, cx) - v.W / 2 + OVERRUN;
    const f = islandF(L, cx);
    if (f > 0) {
      if (v.dir > 0) t = Math.max(t, (INSEL / 2) * f + v.W / 2 - OVERRUN);
      else bo = Math.min(bo, (-INSEL / 2) * f - v.W / 2 + OVERRUN);
    }
    V.forEach((w, j) => {
      if (j === i || !act[j]) return;
      const [w0, w1] = span(w, xs[j]);
      if (cx < w0 - GAP || cx > w1 + GAP) return;
      if (ys[j] >= ys[i]) bo = Math.min(bo, ys[j] - w.W / 2 - GAP - v.W / 2 - 0.2);
      else t = Math.max(t, ys[j] + w.W / 2 + GAP + v.W / 2 + 0.2);
    });
    T.push(t);
    B.push(bo);
    X.push(cx);
    if (s === b) break;
  }
  const m = T.length - 1;
  if (m < 1) return false;
  let best = null;
  for (let k = 0; k <= 40; k++)
    for (const sg of k ? [1, -1] : [1]) {
      const sl = (SCHRAEG * k * sg) / 40 / m;
      let lo = -1e9,
        hi = 1e9;
      for (let j = 0; j <= m; j++) {
        lo = Math.max(lo, T[j] - sl * j);
        hi = Math.min(hi, B[j] - sl * j);
      }
      if (hi >= lo) {
        const y0 = Math.max(lo, Math.min(hi, ys[i] - (sl * m) / 2));
        best = { ya: y0, yb: y0 + sl * m };
        break;
      }
    }
  if (!best) return false;
  if (best) return { y: (best.ya + best.yb) / 2, ang: (Math.atan2(best.yb - best.ya, b - a) * 180) / Math.PI, ya: best.ya, yb: best.yb };
}
function touch(a, xa, ya, b, xb, yb) {
  const [a0, a1] = span(a, xa),
    [b0, b1] = span(b, xb);
  return a1 + GAP > b0 && b1 + GAP > a0 && ya + a.W / 2 + GAP > yb - b.W / 2 && yb + b.W / 2 + GAP > ya - a.W / 2;
}
function newStates(L) {
  return L.vehicles.map(v => ({ x: v.x, arrived: false, gone: false, stopIdx: 0, ln: 0 }));
}
function allowed(L, v, st, warned) {
  if (st.gone) return { min: 0, max: 0, list: [0], why: null };
  /* Es gilt die langsamste Strasse, auf die die Front in dieser Runde kommt. */
  let max = 0;
  for (let k = v.t.max; k >= 1; k--) {
    let ok = true;
    for (let j = 1; j <= k; j++) {
      if (sectionAt(L, st.x + v.dir * (j * FELD - 1)).v < k * 10) {
        ok = false;
        break;
      }
    }
    if (ok) {
      max = k;
      break;
    }
  }
  const why = max < Math.min(v.t.max, Math.floor(sectionAt(L, st.x).v / 10)) ? "langsamer" : null;
  const stop = st.arrived ? null : v.stops[st.stopIdx];
  if (stop) {
    const d = v.dir < 0 ? st.x - stop.x0 : stop.x1 - st.x;
    max = Math.min(max, Math.max(0, Math.floor(d / FELD)));
  }
  let list = [];
  for (let s = 0; s <= max; s++) list.push(s);
  if (v.t.fixed) {
    const f = Math.min(v.t.fixed, max);
    list = f > 0 ? [0, f] : [0];
  }
  if (v.t.rev && !st.arrived) {
    const back = st.x - v.dir * v.t.fixed * FELD,
      [a, b] = span(v, back);
    if (a >= -1 && b <= L.length + 1) list.unshift(-v.t.fixed);
  }
  let bk = 0;
  if (v.t.rv && !v.t.fixed) {
    for (let k = v.t.rv; k >= 1; k--) {
      const nx = st.x - v.dir * k * FELD,
        [a, b] = span(v, nx);
      if (a < -1 || b > L.length + 1) continue;
      let ok = true;
      for (let j = 1; j <= k; j++) {
        const rear = st.x - v.dir * (v.L + j * FELD - 1);
        if (sectionAt(L, rear).v < k * 10) {
          ok = false;
          break;
        }
      }
      if (ok) {
        bk = k;
        break;
      }
    }
    for (let k = 1; k <= bk; k++) list.unshift(-k);
  }
  return { min: bk ? -bk : 0, max, list, why, back: bk };
}
/* Gezählt wird in Schritten: Bei "eins" fahren alle mit Tempo ab 10 km/h ein Feld, bei "zwei" alle ab 20 km/h, usw.
   t läuft von 0 bis 1 über alle Schritte (T = höchstes Tempo dieser Runde). */
function ticksOf(states, speeds) {
  let T = 0;
  states.forEach((s, i) => {
    if (!s.gone) T = Math.max(T, Math.abs(speeds[i]));
  });
  return Math.max(T, 1);
}
function posAt(L, states, speeds, t) {
  const T = ticksOf(states, speeds);
  return L.vehicles.map((v, i) =>
    states[i].gone ? states[i].x : states[i].x + v.dir * FELD * Math.sign(speeds[i]) * Math.min(Math.abs(speeds[i]), t * T)
  );
}
/* Spur: nur wer vorwärts fährt, wechselt. Der Wechsel dauert einen Schritt. Wann er beginnt (lt, in Schritten ab Rundenanfang),
   sucht simulate selbst aus: am Anfang, am Ende oder dazwischen, so dass niemand zusammenstösst. */
function laneTarget(states, sp, lp, i, L) {
  const from = states[i].ln || 0;
  let t = lp && sp[i] > 0 && lp[i] != null ? lp[i] : from;
  if (t < 0 && L && !L.vehicles[i].t.bus) t = 0;
  return t;
}
const easeL = u => u * u * (3 - 2 * u);
function lanesAt(L, states, sp, t, lp, lt) {
  const T = ticksOf(states, sp);
  return states.map((st, i) => {
    const a = st.ln || 0,
      b = laneTarget(states, sp, lp, i, L);
    if (a === b) return a;
    const u = Math.max(0, Math.min(1, t * T - (lt && lt[i] != null ? lt[i] : 0)));
    return a + (b - a) * easeL(u);
  });
}
/* mögliche Startzeitpunkte für jeden Spurwechsel: 0, ½, 1 … bis einen Schritt vor dem Ende der eigenen Fahrt */
function laneChoices(states, sp, lp, L) {
  return states.map((st, i) => {
    if (st.gone || (st.ln || 0) === laneTarget(states, sp, lp, i, L)) return null;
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
  let n = per.reduce((a, c) => a * c.length, 1);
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
function clearedMask(states) {
  let m = 0;
  (states || []).forEach(s => {
    m |= s.clr || 0;
  });
  return m;
}
function activeBlocks(L, r, states) {
  const c = L.start + r,
    m = clearedMask(states);
  return (L.blocks || []).filter(b => b.from <= c && (b.to == null || c < b.to) && !(m & (1 << b.id))).concat(dynBlocks(L, c));
}
/* Hindernisse im Takt (jede Minute ein Schritt): Fussgänger auf dem Zebrastreifen, Felsbrocken, Schiff unter der Klappbrücke.
   dynState gibt zum Zeichnen alles zurück, was gerade zu sehen ist (f = 0 oben … 1 unten); dynBlocks nur das, was sperrt. */
function dynState(L, c) {
  const out = [];
  (L.dyn || []).forEach((d, k) => {
    if (c < d.t0 - (d.art === "schiff" ? 3 : 0)) return;
    if (d.art === "fuss") {
      const n = d.n,
        C = 2 * (n + d.p),
        ph = (c - d.t0) % C,
        down = ph < n + d.p,
        q = down ? ph : ph - (n + d.p);
      if (q >= n) return;
      const idx = down ? q : n - 1 - q,
        mid = (n - 1) / 2,
        isl = (L.islands || []).some(o => Math.abs(o.x - d.x) < 110);
      out.push({ k, art: "fuss", x: d.x, f: (idx + 0.5) / n, down, side: isl ? (idx < mid - 0.01 ? -1 : idx > mid + 0.01 ? 1 : null) : 0 });
    } else if (d.art === "fels") {
      const ph = (c - d.t0) % d.every;
      if (ph > 3) return;
      const f = [-0.25, 0.25, 0.75, 1.25][ph],
        ff = d.up ? 1 - f : f;
      out.push({ k, art: "fels", x: d.x, f: ff, side: ph === 1 ? (d.up ? 1 : -1) : ph === 2 ? (d.up ? -1 : 1) : null });
    } else {
      const ph = (((c - d.t0) % d.every) + d.every) % d.every,
        dd = ph > d.every / 2 ? ph - d.every : ph;
      if (Math.abs(dd) > 3) return;
      (L.sections || []).forEach(sc => {
        if (sc.key !== "brücke") return;
        out.push({
          k,
          art: "schiff",
          x: (sc.x0 + sc.x1) / 2,
          x0: sc.x0,
          x1: sc.x1,
          f: 0.5 + dd * 0.42,
          side: Math.abs(dd) <= 1 ? 0 : null,
          open: Math.abs(dd) <= 1
        });
      });
    }
  });
  return out;
}
function dynBlocks(L, c) {
  return dynState(L, c)
    .filter(o => o.side != null)
    .map(o =>
      o.art === "schiff"
        ? { x0: o.x0 - 4, x1: o.x1 + 4, side: 0, art: "brücke", dyn: 1 }
        : { x0: o.x - (o.art === "fels" ? 20 : 16), x1: o.x + (o.art === "fels" ? 20 : 16), side: o.side, art: o.art, dyn: 1 }
    );
}
/* Was kommt in den nächsten w Minuten? (für die Vorwarnung) */
function dynSoon(L, c, w) {
  const now = new Set(dynBlocks(L, c).map(b => b.art + b.x0)),
    res = [];
  for (let m = 1; m <= w; m++)
    dynBlocks(L, c + m).forEach(b => {
      const key = b.art + b.x0;
      if (now.has(key) || res.some(r => r.key === key)) return;
      res.push({ key, art: b.art, at: c + m, x0: b.x0, x1: b.x1, side: b.side });
    });
  return res;
}
function clearsBlock(L, v, x, b) {
  if (!b.need || v.key !== b.need) return false;
  const [a, c] = span(v, x);
  return c > b.x0 - FELD && a < b.x1 + FELD;
}
/* Blaulicht: Das Fahrzeug muss mit irgendeinem Teil höchstens ein Feld vor oder hinter der Sperrung stehen (egal auf welcher Spur). */
function blauZone(b) {
  return [b.x0 - FELD, b.x1 + FELD];
}
/* Wie viele Felder noch bis dorthin? 0 = schon am richtigen Ort, positiv = vorwärts, negativ = zu weit (zurück). */
function blauFelder(L, v, x, b) {
  if (clearsBlock(L, v, x, b)) return 0;
  for (let k = 1; k <= 60; k++) {
    if (clearsBlock(L, v, x + v.dir * k * FELD, b)) return k;
    if (clearsBlock(L, v, x - v.dir * k * FELD, b)) return -k;
  }
  return null;
}
function hitsBlock(L, v, x, y, b) {
  const [a, c] = span(v, x);
  if (!(c > b.x0 && a < b.x1)) return false;
  const y0 = y - v.W / 2,
    y1 = y + v.W / 2;
  if (b.side < 0) return y0 < 0;
  if (b.side > 0) return y1 > 0;
  return true;
}
/* Probefahrt einer Runde. Ohne lt werden alle Zeitpunkte für Spurwechsel ausprobiert; zurück kommt der erste, der klappt
   (sonst der, der am weitesten kommt). Das Ergebnis enthält lt, damit die Anzeige genau gleich fährt. */
function simulate(L, states, speeds, N = 10, r = 0, lp = null, lt = null) {
  if (lt || !lp) return simulate1(L, states, speeds, N, r, lp, lt);
  const C = laneCombos(laneChoices(states, speeds, lp, L));
  if (!C) return simulate1(L, states, speeds, N, r, lp, null);
  let best = null;
  for (const c of C) {
    const res = simulate1(L, states, speeds, N, r, lp, c);
    if (!res.fail) return res;
    if (!best || res.t > best.t + 1e-9) best = res;
  }
  return best;
}
function simulate1(L, states, speeds, N, r, lp, lt) {
  const V = L.vehicles,
    act = states.map(s => !s.gone),
    T = ticksOf(states, speeds),
    steps = T * N,
    x1 = posAt(L, states, speeds, 1),
    BL = activeBlocks(L, r, states);
  /* Wer schon dort steht, wo der Fussgänger, der Fels oder die Klappbrücke gerade hinkommt, darf weiterfahren (sie warten auf ihn) */
  const X0 = posAt(L, states, speeds, 0),
    O0 = lanesAt(L, states, speeds, 0, lp, lt),
    EX = BL.map(b =>
      b.dyn && b.art !== "brücke" ? V.map((v, i) => act[i] && hitsBlock(L, v, X0[i], placeY(L, v, X0[i], O0[i]).y, b)) : null
    );
  for (let k = 0; k <= steps; k++) {
    const t = k / steps,
      xs = posAt(L, states, speeds, t),
      ov = lanesAt(L, states, speeds, t, lp, lt),
      ys = V.map((v, i) => placeY(L, v, xs[i], ov[i]));
    for (let bi = 0; bi < BL.length; bi++) {
      const b = BL[bi];
      for (let i = 0; i < V.length; i++)
        if (act[i] && !(EX[bi] && EX[bi][i]) && hitsBlock(L, V[i], xs[i], ys[i].y, b))
          return {
            fail: { type: "block", ids: [i], block: b, tick: Math.max(1, Math.ceil(t * T - 1e-9)) },
            t: k ? (k - 1) / steps : 0,
            x1,
            lt
          };
    }
    for (let i = 0; i < V.length; i++)
      if (act[i] && !ys[i].ok) return { fail: { type: "road", ids: [i], tick: Math.ceil(t * T) }, t: k ? (k - 1) / steps : 0, x1, lt };
    let yy = null;
    for (let i = 0; i < V.length; i++)
      for (let j = i + 1; j < V.length; j++)
        if (act[i] && act[j] && touch(V[i], xs[i], ys[i].y, V[j], xs[j], ys[j].y)) {
          if (!yy) yy = ys.map(o => o.y);
          const ti = tiltFor(L, V, xs, yy, act, i),
            tj = ti ? null : tiltFor(L, V, xs, yy, act, j);
          if (ti || tj) continue;
          return { fail: { type: "touch", ids: [i, j], tick: Math.ceil(t * T) }, t: k ? (k - 1) / steps : 0, x1, lt };
        }
  }
  /* Klappbrücke: Wer am Ende der Runde noch darauf steht, wenn sie in der nächsten Minute aufgeht, fällt ins Wasser. */
  const nb = dynBlocks(L, L.start + r + 1).filter(b => b.art === "brücke");
  if (nb.length) {
    const xe = posAt(L, states, speeds, 1),
      oe = lanesAt(L, states, speeds, 1, lp, lt);
    for (const b of nb)
      for (let i = 0; i < V.length; i++)
        if (act[i] && !(states[i].arrived && speeds[i] === 0 && false) && hitsBlock(L, V[i], xe[i], placeY(L, V[i], xe[i], oe[i]).y, b))
          return { fail: { type: "brücke", ids: [i], block: b, tick: T }, t: Math.max(0, (steps - 1) / steps), x1, lt };
  }
  return { fail: null, t: 1, x1, lt };
}
function applyMove(L, states, speeds, x1, lp, r) {
  const BL = (L.blocks || []).filter(b => b.need),
    mask = clearedMask(states);
  return states.map((s, i) => {
    const v = L.vehicles[i];
    if (s.gone) return { ...s };
    const n = { ...s, x: x1[i], ln: laneTarget(states, speeds, lp, i, L) };
    if (!s.arrived) {
      const stop = v.stops[s.stopIdx];
      if (stop && speeds[i] === 0 && s.x >= stop.x0 && s.x <= stop.x1) n.stopIdx++;
      if (((v.dir > 0 && n.x >= v.goal) || (v.dir < 0 && n.x <= v.goal)) && n.stopIdx >= v.stops.length) n.arrived = true;
    }
    if (n.arrived && ((v.dir > 0 && n.x >= v.offX) || (v.dir < 0 && n.x <= v.offX))) n.gone = true;
    if (speeds[i] === 0 && v.t.blau && !n.gone)
      for (const b of BL) {
        if (mask & (1 << b.id)) continue;
        if (r != null && b.from > L.start + r) continue;
        if (clearsBlock(L, v, n.x, b)) n.clr = (n.clr || 0) | (1 << b.id);
      }
    return n;
  });
}
/* Breitensuche: wie viele Runden braucht es mindestens? (zum Prüfen der Levels) */
function lowerBound(L, v, st) {
  if (st.arrived) return 0;
  const d = Math.abs(v.goal - st.x) / FELD;
  return Math.max(1, Math.ceil(d / v.t.max) + (v.stops.length - st.stopIdx));
}
function solve(L, maxR = 40, budget = 1e6, ovIdx, opt) {
  let frontier = [newStates(L)],
    seen = new Set(),
    calls = 0;
  const OV = ovIdx || [],
    TB = L.blocks && L.blocks.length,
    REV = (opt && opt.rev) || [],
    BUS = (opt && opt.bus) || [];
  const dl = L.vehicles.filter(v => v.deadline != null);
  if (dl.length === L.vehicles.length) maxR = Math.min(maxR, Math.max(...dl.map(v => v.deadline - L.start)));
  for (let r = 1; r <= maxR; r++) {
    const next = [];
    for (const st of frontier) {
      const opts = L.vehicles.map((v, i) => {
        let al = allowed(L, v, st[i], true).list;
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
        const r0 = simulate(L, st, sp, 4, r - 1, lp);
        if (r0.fail) continue;
        const n = applyMove(L, st, sp, r0.x1, lp, r - 1);
        if (L.vehicles.some((v, i) => !n[i].arrived && v.deadline != null && L.start + r + lowerBound(L, v, n[i]) > v.deadline)) continue;
        if (n.every(s => s.arrived)) return r;
        const key =
          (TB || (L.dyn && L.dyn.length) ? r + "|" : "") +
          n
            .map(s => s.x + "/" + s.stopIdx + "/" + (s.arrived ? 1 : 0) + (s.gone ? "g" : "") + "/" + (s.ln || 0) + "/" + (s.clr || 0))
            .join(";");
        if (seen.has(key)) continue;
        seen.add(key);
        next.push(n);
      }
    }
    frontier = next;
    if (!frontier.length) return null;
  }
  return null;
}
/* Level als Bearbeitungs-Modell und zurück in Text */
function toModel(L) {
  return {
    art: L.art,
    kid: L.kid,
    pics: (L.pics || []).map(q => ({ ...q })),
    bilder: { ...(L.bilder || {}) },
    looks: JSON.parse(JSON.stringify(L.looks || {})),
    ortLooks: { ...(L.ortLooks || {}) },
    name: L.name,
    start: L.start,
    hint: L.hint,
    story: L.story,
    outro: L.outro,
    sections: L.sections.map(s => ({ key: s.key, len: s.x1 - s.x0 })),
    bays: L.bays.map(b => ({ ...b })),
    stops: L.stops.map(s => ({ ...s })),
    islands: (L.islands || []).map(o => ({ ...o })),
    buses: (L.buses || []).map(o => ({ ...o })),
    deliveries: (L.deliveries || []).map(o => ({ ...o })),
    narrows: (L.narrows || []).map(o => ({ ...o })),
    tunnels: (L.tunnels || []).map(o => ({ ...o })),
    blocks: (L.blocks || []).map(o => ({ ...o })),
    dyn: (L.dyn || []).map(o => ({ ...o })),
    wall: L.wall ? { ...L.wall } : null,
    vehicles: L.vehicles.map(v => ({
      key: v.key,
      line: v.line || "",
      person: v.person,
      from: v.from,
      to: v.to,
      via: (v.via || []).map(w => ({ ...w })),
      dir: v.dir,
      x: v.x,
      deadline: v.deadline,
      intent: v.intent
    }))
  };
}
function toText(M) {
  const o = [`name: ${M.name}`];
  if (M.kid) o.push(`kennung: ${M.kid}`);
  o.push(`start: ${fmtTime(M.start)}`);
  if (M.art === "hinueber") o.push("art: hinüber");
  if (M.story) o.push(`geschichte: ${M.story}`);
  if (M.outro) o.push(`ende: ${M.outro}`);
  if (M.hint) o.push(`hinweis: ${M.hint}`);
  M.sections.forEach(s => o.push(`strasse: ${STREETS[s.key].n} ${s.len}`));
  M.bays.forEach(b => o.push(`ausweichstelle: ${Math.round(b.x0)} ${Math.round(b.x1)} ${b.side > 0 ? "unten" : "oben"}`));
  M.stops.forEach(s => o.push(`haltestelle: ${s.line} ${Math.round(s.x0)} ${Math.round(s.x1)}`));
  (M.buses || []).forEach(q => o.push(`busspur: ${Math.round(q.x0)} ${Math.round(q.x1)} ${q.side < 0 ? "oben" : "unten"}`));
  (M.deliveries || []).forEach(q => o.push(`lieferung: ${Math.round(q.x0)} ${Math.round(q.x1)} ${q.name}`));
  (M.islands || []).forEach(q => o.push(`insel: ${Math.round(q.x)}`));
  (M.narrows || []).forEach(q => o.push(`einengung: ${Math.round(q.x)} ${q.side < 0 ? "oben" : "unten"}`));
  (M.tunnels || []).forEach(q => o.push(`tunnel: ${Math.round(q.x0)} ${Math.round(q.x1)}`));
  (M.dyn || []).forEach(q =>
    o.push(
      q.art === "fuss"
        ? `fussgänger: ${Math.round(q.x)} ${fmtTime(q.t0)} schritte=${q.n} pause=${q.p}`
        : q.art === "fels"
          ? `fels: ${Math.round(q.x)} ${fmtTime(q.t0)} alle=${q.every}${q.up ? " von=unten" : ""}`
          : `schiff: ${fmtTime(q.t0)} alle=${q.every}`
    )
  );
  (M.blocks || []).forEach(q =>
    o.push(
      `sperrung: ${Math.round(q.x0)} ${Math.round(q.x1)} ${fmtTime(q.from)} ${q.to == null ? "-" : fmtTime(q.to)} ${q.side < 0 ? "oben" : q.side > 0 ? "unten" : "ganz"}${q.art !== "baustelle" ? " " + q.art : ""}${q.need ? " räumt=" + q.need : ""}${q.bild ? " bild=" + q.bild : ""}`
    )
  );
  if (M.wall) o.push(`sichtwand: ${Math.round(M.wall.x)}`);
  M.vehicles.forEach(v => {
    const name = VT[v.key].n;
    o.push(
      `fahrzeug: ${name}${v.line ? " " + v.line : ""} | ${v.person} | ${[v.from, ...(v.via || []).map(w => `${w.name} ${Math.round(w.x)}`), v.to].join(" → ")} | ${v.dir > 0 ? "rechts" : "links"} | ${Math.round(v.x)} | ${v.deadline != null ? fmtTime(v.deadline) : ""} | ${v.intent || ""}`
    );
  });
  (M.pics || []).forEach(p =>
    o.push(
      `bild: ${p.id} ${Math.round(p.x)} ${Math.round(p.y)} ${+(p.s || 1).toFixed(2)}${p.name ? " " + p.name.replace(/\s+/g, "_") : ""}`
    )
  );
  Object.entries(M.looks || {}).forEach(([n, l]) => o.push(`aussehen: ${n} | ${l.id} | ${l.deg || 0}`));
  Object.entries(M.ortLooks || {}).forEach(([n, id]) => o.push(`ortbild: ${n} | ${id}`));
  Object.entries(M.bilder || {}).forEach(([id, u]) => o.push(`bilddaten: ${id} ${u}`));
  return o.join("\n");
}
const routeText = v =>
  v.from && v.to
    ? [v.from, ...(v.via || []).map(w => w.name), v.to].join(" → ")
    : v.from
      ? `ab ${v.from}`
      : v.to
        ? `nach ${v.to}`
        : "fährt durch";
export { queueX, moveInQueue };
export {
  routeText,
  tiltFor,
  dynState,
  dynBlocks,
  dynSoon,
  blauZone,
  blauFelder,
  busW,
  clearedMask,
  clearsBlock,
  ARTN,
  sectionAt,
  topE,
  botE,
  half,
  posAt,
  ticksOf,
  applyMove,
  toModel,
  toText,
  parseLevel,
  solve,
  placeY,
  simulate,
  newStates,
  allowed,
  lanesAt,
  activeBlocks,
  islandF,
  STREETS,
  VT,
  fmtTime,
  FELD,
  GAP,
  BUSW,
  INSEL,
  ENG,
  obstF,
  bay,
  narrowD,
  span,
  touch,
  lowerBound,
  parseTime
};
