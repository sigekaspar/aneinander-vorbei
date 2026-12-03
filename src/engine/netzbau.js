/* Netz-Baukasten für Bahnwelt und Kanalwelt (ohne Bildschirm, läuft auch in Node).
   Ein eigenes Netz besteht aus geraden Stücken zwischen Rasterpunkten (1 Raster = 1 Feld).
   Wo sich zwei Stücke treffen, gehen sie ineinander über (Bahn: mit Signalen dazwischen).
   Wo sich drei oder mehr treffen, entsteht ein Knoten (Bahn: Weiche oder Kreuzung).
   Daten (so werden sie gespeichert):
   { v: 1, kind: "bahn"|"kanal", name, story,
     segs: [{ a: [x, y], b: [x, y], art, st?: Name, unten?: "a"|"b", strom?: "a"|"b" }],
     fz: [{ id, typ, start: Bahnhof/Hafen-Name oder Stück-Nummer, ziel, ab, halte: [Name], richtung?: "a"|"b", wunsch? }],
     wasser: { [Stück-Nummer]: "u"|"o" } } */

export const ARTEN = {
  bahn: [
    { id: "strecke", name: "Strecke", farbe: "#c9c9c9", tempo: "3" },
    { id: "kurve", name: "Kurve", farbe: "#f6d29a", tempo: "2" },
    { id: "tunnel", name: "Tunnel", farbe: "#6a6a6a", tempo: "4" },
    { id: "bahnhof", name: "Bahnhof", farbe: "#e9c94f", tempo: "2", ort: true },
    { id: "halt", name: "Halt", farbe: "#efe3b8", tempo: "3", ort: true }
  ],
  kanal: [
    { id: "kanal", name: "Kanal", farbe: "#8cc6e8" },
    { id: "ausweiche", name: "Ausweichstelle", farbe: "#6db6e0" },
    { id: "fluss", name: "Fluss", farbe: "#7fbde3", strom: true },
    { id: "seekanal", name: "Seekanal", farbe: "#5aa9d8" },
    { id: "see", name: "See", farbe: "#4b9fd3" },
    { id: "meer", name: "Meer", farbe: "#2f86c4" },
    { id: "vorhafen", name: "Vorhafen", farbe: "#a6d4ef" },
    { id: "kammer", name: "Schleuse", farbe: "#1f5f8f", schleuse: true },
    { id: "hafen", name: "Hafen", farbe: "#e9c94f", ort: true }
  ]
};
export const RASTER = { bahn: 16, kanal: 15 };
const KURZ = { bahn: 9, kanal: 8 };
const RAND = 30;

export const VORLAGE = {
  bahn: {
    v: 1,
    kind: "bahn",
    name: "Meine Bahn",
    story: "Zwei Bahnhöfe und ein Kreuzungsbahnhof in der Mitte. Baue weiter!",
    segs: [
      { a: [0, 2], b: [4, 2], art: "bahnhof", st: "Seedorf" },
      { a: [0, 1], b: [3, 1], art: "bahnhof", st: "Seedorf" },
      { a: [3, 1], b: [4, 2], art: "strecke" },
      { a: [4, 2], b: [8, 2], art: "strecke" },
      { a: [8, 2], b: [12, 2], art: "bahnhof", st: "Bergli" },
      { a: [9, 1], b: [11, 1], art: "bahnhof", st: "Bergli" },
      { a: [8, 2], b: [9, 1], art: "strecke" },
      { a: [11, 1], b: [12, 2], art: "strecke" },
      { a: [12, 2], b: [16, 2], art: "tunnel" },
      { a: [16, 2], b: [18, 4], art: "kurve" },
      { a: [18, 4], b: [22, 4], art: "bahnhof", st: "Talstadt" },
      { a: [19, 5], b: [22, 5], art: "bahnhof", st: "Talstadt" },
      { a: [18, 4], b: [19, 5], art: "strecke" }
    ],
    fz: [
      { id: "R 1", typ: "Regio", start: "Seedorf", ziel: "Talstadt", ab: 0, halte: ["Bergli"] },
      { id: "R 2", typ: "Regio", start: "Talstadt", ziel: "Seedorf", ab: 0, halte: ["Bergli"] }
    ],
    wasser: {}
  },
  kanal: {
    v: 1,
    kind: "kanal",
    name: "Mein Kanal",
    story: "Ein Hafen, eine Schleuse und ein Kanal. Baue weiter!",
    segs: [
      { a: [0, 2], b: [2, 2], art: "hafen", st: "Unterhafen" },
      { a: [2, 2], b: [6, 2], art: "fluss", strom: "a" },
      { a: [6, 2], b: [9, 2], art: "vorhafen" },
      { a: [9, 2], b: [11, 2], art: "kammer", st: "Schleuse", unten: "a" },
      { a: [11, 2], b: [14, 2], art: "vorhafen" },
      { a: [14, 2], b: [22, 2], art: "kanal" },
      { a: [22, 2], b: [24, 2], art: "hafen", st: "Oberhafen" }
    ],
    fz: [
      { id: "Rhenus", typ: "Frachtschiff", start: "Unterhafen", ziel: "Oberhafen", ab: 0, halte: [] },
      { id: "Kontrolle", typ: "Kontrollschiff", start: 4, ziel: "", ab: 0, halte: [] }
    ],
    wasser: { 3: "u" }
  }
};

const key = p => p[0] + "," + p[1];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const len = v => Math.hypot(v[0], v[1]);
const norm = v => {
  const l = len(v) || 1;
  return [v[0] / l, v[1] / l];
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];

/* Rasterpunkte → Treffpunkte mit allen Stück-Enden */
export function treffpunkte(data) {
  const P = new Map();
  data.segs.forEach((s, i) =>
    ["a", "b"].forEach(e => {
      const k = key(s[e]);
      if (!P.has(k)) P.set(k, { p: s[e], ends: [] });
      P.get(k).ends.push({ i, e });
    })
  );
  return P;
}
/* Orte (Bahnhöfe, Häfen) mit ihren Stücken */
export function orte(data) {
  const out = {};
  data.segs.forEach((s, i) => {
    if (s.st && (s.art === "bahnhof" || s.art === "halt" || s.art === "hafen")) (out[s.st] = out[s.st] || []).push(i);
  });
  return out;
}

/* Umwandeln in ein Level für die Engine. Gibt { level, errors } zurück. */
export function toLevel(data) {
  const kind = data.kind,
    G = RASTER[kind],
    errors = [],
    segs = data.segs || [];
  if (!segs.length) return { level: null, errors: ["Noch kein Stück gebaut."] };
  const xs = segs.flatMap(s => [s.a[0], s.b[0]]),
    ys = segs.flatMap(s => [s.a[1], s.b[1]]);
  const x0 = Math.min(...xs),
    y0 = Math.min(...ys),
    x1 = Math.max(...xs),
    y1 = Math.max(...ys);
  const mm = p => [RAND + (p[0] - x0) * G, RAND + 10 + (p[1] - y0) * G];
  const size = [Math.max(200, RAND * 2 + (x1 - x0) * G), Math.max(110, RAND * 2 + 20 + (y1 - y0) * G)];
  const P = treffpunkte(data),
    id = i => (kind === "bahn" ? "G" : "W") + (i + 1);
  /* Knoten */
  const knoten = {},
    kAt = new Map();
  let kn = 0;
  for (const [k, pt] of P) {
    if (pt.ends.length < 3) continue;
    const kid = "K" + ++kn;
    kAt.set(k, kid);
    const pos = mm(pt.p);
    const dirs = pt.ends.map(({ i, e }) => {
      const s = segs[i],
        o = e === "a" ? s.b : s.a;
      return { ref: id(i), d: norm(sub(o, pt.p)) };
    });
    if (kind === "kanal") {
      const arten = pt.ends.map(({ i }) => segs[i].art).filter(a => a !== "kammer" && a !== "hafen");
      const breit = ["meer", "see", "fluss", "seekanal", "kanal", "vorhafen", "ausweiche"];
      knoten[kid] = { pos, art: breit.find(a => arten.includes(a)) === "ausweiche" ? "kanal" : breit.find(a => arten.includes(a)) || "kanal" };
      continue;
    }
    /* Bahn: Kreuzung (zwei gerade Paare) oder Weiche (Stamm + Äste) */
    if (dirs.length === 4) {
      const pairs = [];
      const used = new Set();
      for (let a = 0; a < 4; a++)
        for (let b = a + 1; b < 4; b++)
          if (!used.has(a) && !used.has(b) && dot(dirs[a].d, dirs[b].d) < -0.9) {
            pairs.push([dirs[a].ref, dirs[b].ref]);
            used.add(a);
            used.add(b);
          }
      if (pairs.length === 2) {
        knoten[kid] = { pos, pairs };
        continue;
      }
    }
    let best = null;
    dirs.forEach((st, k) => {
      const score = dirs.reduce((sum, o, j) => (j === k ? sum : sum - dot(st.d, o.d)), 0);
      if (!best || score > best.score) best = { k, score };
    });
    const stem = dirs[best.k],
      br = dirs.filter((_, j) => j !== best.k).sort((p, q) => dot(stem.d, p.d) - dot(stem.d, q.d));
    knoten[kid] = { pos, stem: stem.ref, branches: br.map(b => b.ref) };
  }
  /* Stücke */
  const wege = {},
    gleisNr = {};
  segs.forEach((s, i) => {
    const ends = {};
    let A = mm(s.a),
      Bp = mm(s.b);
    const d = norm(sub(Bp, A));
    for (const e of ["a", "b"]) {
      const pt = P.get(key(s[e])),
        others = pt.ends.filter(x => !(x.i === i && x.e === e));
      if (!others.length) ends[e] = null;
      else if (others.length === 1) ends[e] = id(others[0].i) + "." + others[0].e;
      else ends[e] = kAt.get(key(s[e]));
    }
    const k = KURZ[kind];
    if (ends.a && knoten[ends.a]) A = [A[0] + d[0] * k, A[1] + d[1] * k];
    if (ends.b && knoten[ends.b]) Bp = [Bp[0] - d[0] * k, Bp[1] - d[1] * k];
    const L = len(sub(Bp, A));
    if (L < 4) errors.push(`Stück ${i + 1} ist zu kurz.`);
    /* Kanalwelt: 2 Felder pro Rasterpunkt (1 Feld = 7,5 mm), Kammern so lang wie das Stück */
    let n = Math.max(1, Math.round(L / (kind === "kanal" ? G / 2 : G)));
    const t = { pts: [A, Bp], n, a: ends.a, b: ends.b };
    if (kind === "bahn") {
      if (s.art === "tunnel") t.zones = [[0, n - 1, "tunnel"]];
      if (s.art === "kurve") t.zones = [[0, n - 1, "kurve"]];
      if (s.art === "bahnhof" || s.art === "halt") {
        if (!s.st) errors.push(`Stück ${i + 1}: ${s.art === "bahnhof" ? "Bahnhof" : "Halt"} ohne Namen.`);
        t.station = s.st || "?";
        t.perron = true;
        if (s.art === "bahnhof") {
          t.bahnhof = true;
          gleisNr[t.station] = (gleisNr[t.station] || 0) + 1;
          t.gleis = String(gleisNr[t.station]);
        }
      }
    } else {
      t.art = s.art === "ausweiche" ? "kanal" : s.art;
      if (s.art === "ausweiche") t.zones = [[0, n - 1, "ausweiche"]];
      if (s.art === "fluss") t.strom = s.strom || "b";
      if (s.art === "hafen") {
        if (!s.st) errors.push(`Stück ${i + 1}: Hafen ohne Namen.`);
        t.station = s.st || "?";
      }
      if (s.art === "kammer") {
        t.schleuse = { name: s.st || "Schleuse " + (i + 1), unten: s.unten || "a", breite: 2 };
      }
    }
    wege[id(i)] = t;
  });
  /* Namen der Orte über den Bahnhöfen / Häfen */
  const namen = Object.entries(orte(data)).map(([nm, list]) => {
    const pts = list.flatMap(i => [mm(segs[i].a), mm(segs[i].b)]);
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length,
      cy = Math.min(...pts.map(p => p[1])) - 13;
    return [nm, cx, Math.max(10, cy), 7];
  });
  const base = { id: "eigen", name: data.name || "Eigenes Netz", size, knoten, deco: { namen }, story: data.story || "", start: 480, eigen: true };
  let level;
  if (kind === "bahn") {
    const statOf = {};
    Object.entries(wege).forEach(([wid, t]) => t.bahnhof && (statOf[t.station] = statOf[t.station] || []).push(wid));
    const besetzt = new Set();
    const trains = (data.fz || []).map((f, k) => {
      const tr = { id: f.id || "Zug " + (k + 1), typ: f.typ || "Regio", len: f.typ === "IC" ? 2 : f.typ === "Güterzug" ? 3 : 1, ab: +f.ab || 0, ziel: f.ziel, halte: (f.halte || []).slice() };
      if (f.laden) tr.halte.push({ at: f.laden, min: 3 });
      /* Startgleis: das erste Gleis des Bahnhofs, das lang genug ist */
      const gl = typeof f.start === "number" ? [id(f.start)] : statOf[f.start] || [];
      const frei = gl.filter(w => !besetzt.has(w)),
        g = frei.filter(w => wege[w].bahnhof && wege[w].n >= tr.len)[0] || frei[0];
      if (!gl.length) errors.push(`${tr.id}: Start «${f.start}» ist kein Bahnhof.`);
      else if (!g) errors.push(`${tr.id}: In ${f.start} ist kein Gleis mehr frei – baue ein weiteres Bahnhofgleis.`);
      else {
        besetzt.add(g);
        tr.at = g;
        const t = wege[g];
        tr.front = f.richtung || (t.a == null ? "b" : t.b == null ? "a" : "a");
        if (t.n < tr.len) errors.push(`${tr.id}: Gleis in ${f.start} ist zu kurz (${t.n} Felder, Zug ${tr.len}).`);
      }
      if (!f.ziel || !Object.values(wege).some(t => t.station === f.ziel)) errors.push(`${tr.id}: Ziel «${f.ziel || "–"}» fehlt.`);
      if (f.wunsch) tr.wunsch = +f.wunsch;
      return tr;
    });
    if (!trains.length) errors.push("Noch kein Zug.");
    level = { ...base, tracks: wege, signalSide: 1, trains };
  } else {
    const kammern = Object.entries(wege).filter(([, t]) => t.art === "kammer").map(([k]) => k);
    const wasser = {};
    segs.forEach((s, i) => s.art === "kammer" && (wasser[id(i)] = (data.wasser || {})[i] || "u"));
    const schiffe = (data.fz || []).map((f, k) => {
      const s = { id: f.id || "Schiff " + (k + 1), typ: f.typ || "Frachtschiff", ab: +f.ab || 0, halte: (f.halte || []).slice() };
      if (s.typ === "Kontrollschiff") {
        const i = typeof f.start === "number" ? f.start : null;
        if (i == null || !segs[i]) errors.push(`${s.id}: Kontrollschiff braucht einen Startplatz (ein Wasserstück).`);
        else s.start = id(i) + ":0";
        s.schleusen = kammern.slice();
        if (!kammern.length) errors.push("Ein Kontrollschiff braucht eine Schleuse.");
      } else {
        s.start = f.start;
        s.ziel = f.ziel;
        if (!f.ziel || !Object.values(wege).some(t => t.station === f.ziel)) errors.push(`${s.id}: Ziel «${f.ziel || "–"}» fehlt.`);
        if (!Object.values(wege).some(t => t.station === f.start)) errors.push(`${s.id}: Start «${f.start || "–"}» ist kein Hafen.`);
      }
      if (f.wunsch) s.wunsch = +f.wunsch;
      return s;
    });
    if (!schiffe.some(s => s.typ !== "Kontrollschiff")) errors.push("Noch kein Schiff.");
    if (kammern.length && !schiffe.some(s => s.typ === "Kontrollschiff")) errors.push("Ohne Kontrollschiff geht keine Schleuse auf.");
    level = { ...base, wege, wasser, schiffe };
  }
  return { level, errors };
}

/* Text zum Teilen (eine Zeile pro Stück, Fahrzeuge dahinter) und zurück */
export function toText(data) {
  return JSON.stringify(data, null, 0)
    .replace(/,"segs":\[/, ',\n"segs":[\n')
    .replace(/\},\{"a"/g, '},\n{"a"')
    .replace(/\],"fz":\[/, '],\n"fz":[\n')
    .replace(/\},\{"id"/g, '},\n{"id"');
}
export function fromText(txt) {
  const d = JSON.parse(txt);
  if (!d || !Array.isArray(d.segs) || !["bahn", "kanal"].includes(d.kind)) throw new Error("Das ist kein Netz aus dem Baukasten.");
  d.fz = d.fz || [];
  d.wasser = d.wasser || {};
  return d;
}
