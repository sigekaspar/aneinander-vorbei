/* Bauen in der Bahnwelt in den drei Formen (ohne Bildschirm, läuft auch in Node).
   Kachel und Waben: Teile auf das Raster legen und drehen (Gleis, Kurve, Prellbock, Weiche, Kreuzung),
   danach einzelne Kacheln zum Bahnhof (mit Namen) oder Tunnel machen.
   Strecke: Abschnitte von links nach rechts (wie «Eine Strasse»).
   Gespeichert wird genau so, wie die eingebauten Levels in src/levels/bahn-formen.js aussehen:
   { v: 2, kind: "bahnform", form, name, story, kacheln | abschnitte, zuege: [{ id, typ, start, ziel, ab, halte, wunsch? }] } */
import { FORM_LEVELS } from "../levels/bahn-formen.js";
import { teileVon, gegen, richtung, kante, GEGEN, uhrzeit } from "./bahnform.js";

/* Richtungen im Uhrzeigersinn (y nach unten): Drehen = um 1 weiter */
export const DIRS = { kachel: ["O", "S", "W", "N"], waben: ["O", "SO", "SW", "W", "NW", "NO"] };
const VEC = {
  kachel: { N: [0, -1], O: [1, 0], S: [0, 1], W: [-1, 0] },
  waben: { O: [1, 0], NO: [1, -1], NW: [0, -1], W: [-1, 0], SW: [-1, 1], SO: [0, 1] }
};

/* Teile: art und Arme als Schritte in DIRS, mit + / - für eines der zwei Gleise der Doppelspur
   (bei Weichen: Stamm, gerade, abzweigend; Spurwechsel: Stamm 1, gerade 1, Stamm 2, gerade 2).
   Teile mit «teile» belegen eine Kachel mit mehreren Gleisen (Doppelspur). */
const DOPPEL = (a, b) => [
  { art: "gleis", arme: [a + "+", b + "-"] },
  { art: "gleis", arme: [a + "-", b + "+"] }
];
export const TEILE = {
  kachel: [
    { id: "gerade", name: "Gleis", art: "gleis", arme: [2, 0] },
    { id: "kurve", name: "Kurve", art: "gleis", arme: [2, 3] },
    { id: "ende", name: "Prellbock", art: "ende", arme: [0] },
    { id: "weicheR", name: "Weiche rechts", art: "weiche", arme: [2, 0, 1] },
    { id: "weicheL", name: "Weiche links", art: "weiche", arme: [2, 0, 3] },
    { id: "kreuzung", name: "Kreuzung", art: "kreuzung", arme: [2, 0, 3, 1] },
    { id: "doppel", name: "Doppelspur", doppel: true, teile: DOPPEL(2, 0) },
    { id: "doppelkurve", name: "Doppelspur-Kurve", doppel: true, teile: DOPPEL(2, 3) },
    { id: "yweiche", name: "Weiche zur Doppelspur", doppel: true, art: "weiche", arme: [2, "0-", "0+"] },
    { id: "spurwechsel", name: "Spurwechsel", doppel: true, art: "spurwechsel", arme: ["2+", "0-", "0+", "2-"] },
    {
      id: "doppelende",
      name: "Doppel-Prellbock",
      doppel: true,
      teile: [
        { art: "ende", arme: ["0+"] },
        { art: "ende", arme: ["0-"] }
      ]
    }
  ],
  waben: [
    { id: "gerade", name: "Gleis", art: "gleis", arme: [3, 0] },
    { id: "kurve", name: "Kurve", art: "gleis", arme: [3, 5] },
    { id: "ende", name: "Prellbock", art: "ende", arme: [0] },
    { id: "weicheR", name: "Weiche rechts", art: "weiche", arme: [3, 0, 1] },
    { id: "weicheL", name: "Weiche links", art: "weiche", arme: [3, 0, 5] },
    { id: "kreuzung", name: "Kreuzung", art: "kreuzung", arme: [3, 0, 4, 1] },
    { id: "doppel", name: "Doppelspur", doppel: true, teile: DOPPEL(3, 0) },
    { id: "doppelkurve", name: "Doppelspur-Kurve", doppel: true, teile: DOPPEL(3, 5) },
    { id: "yweiche", name: "Weiche zur Doppelspur", doppel: true, art: "weiche", arme: [3, "0-", "0+"] },
    { id: "spurwechsel", name: "Spurwechsel", doppel: true, art: "spurwechsel", arme: ["3+", "0-", "0+", "3-"] },
    {
      id: "doppelende",
      name: "Doppel-Prellbock",
      doppel: true,
      teile: [
        { art: "ende", arme: ["0+"] },
        { art: "ende", arme: ["0-"] }
      ]
    }
  ]
};
export const RASTER = { kachel: [16, 9], waben: [16, 9] };

/* Rasterzellen: bei Waben rückt jede zweite Zeile nach links, damit das Raster ein Rechteck bleibt */
export function zellen(form) {
  const [C, Rr] = RASTER[form],
    out = [];
  for (let y = 0; y < Rr; y++) {
    const x0 = form === "waben" ? -Math.floor(y / 2) : 0;
    for (let x = x0; x < x0 + C; x++) out.push({ x, y });
  }
  return out;
}

const drehPort = (form, p, r) => {
  const D = DIRS[form],
    n = D.length,
    i = parseInt(p, 10),
    lane = String(p).replace(/^\d+/, "");
  return D[(((i + r) % n) + n) % n] + lane;
};
export function arme(form, teil, r) {
  return teil.arme.map(p => drehPort(form, p, r));
}
/* Inhalt einer Kachel für ein Teil in Drehung r */
export function inhalt(form, teil, r) {
  if (teil.teile) return { teile: teil.teile.map(p => ({ art: p.art, arme: arme(form, p, r) })) };
  return { art: teil.art, arme: arme(form, teil, r) };
}
/* Vergleichbare Form: Gleise/Kreuzungen ohne Reihenfolge, Spurwechsel-Hälften vertauschbar */
const sig1 = p => {
  if (p.art === "gleis" || p.art === "kreuzung") return p.art + ":" + p.arme.slice().sort().join(",");
  if (p.art === "spurwechsel") {
    const a = p.arme.slice(0, 2).join(","),
      b = p.arme.slice(2).join(",");
    return p.art + ":" + [a, b].sort().join("|");
  }
  return p.art + ":" + p.arme.join(",");
};
const sig = t => (t.teile ? t.teile.map(sig1).sort().join(";") : sig1(t));
/* Welches Teil und welche Drehung steckt in einer Kachel? (für Anzeige und Drehen) */
export function erkenne(form, t) {
  const s = sig(t);
  for (const teil of TEILE[form]) for (let r = 0; r < DIRS[form].length; r++) if (sig(inhalt(form, teil, r)) === s) return { teil, r };
  return null;
}

const key = t => t.x + "," + t.y;
export const nachbar = (form, t, d) => ({ x: t.x + VEC[form][richtung(d)][0], y: t.y + VEC[form][richtung(d)][1] });
/* alle Anschlüsse einer Kachel (über alle Teile) */
export const ports = t => teileVon(t).flatMap(e => e.arme);

/* Anschlüsse, die zu keinem passenden Nachbarn führen (offene Enden) */
export function offen(form, kacheln, t) {
  const M = new Map(kacheln.map(k => [key(k), k]));
  return ports(t).filter(d => {
    const nb = M.get(key(nachbar(form, t, d)));
    return !nb || !ports(nb).includes(gegen(d));
  });
}

/* Teil hinlegen: Drehung so wählen, dass möglichst viele Anschlüsse an Nachbarn passen */
export function lege(form, kacheln, x, y, teil, rWunsch = 0) {
  const M = new Map(kacheln.map(k => [key(k), k])),
    n = DIRS[form].length;
  let best = null;
  for (let s = 0; s < n; s++) {
    const r = (rWunsch + s) % n,
      tt = { x, y, ...inhalt(form, teil, r) };
    let punkte = 0;
    for (const d of ports(tt)) {
      const nb = M.get(key(nachbar(form, { x, y }, d)));
      if (!nb) continue;
      const p = ports(nb);
      /* passt genau; oder Nachbar hat an dieser Kante etwas anderes (Einzel- statt Doppelspur) */
      if (p.includes(gegen(d))) punkte += 2;
      else if (p.some(q => richtung(q) === GEGEN[richtung(d)])) punkte -= 1;
    }
    if (!best || punkte > best.punkte) best = { r, punkte };
  }
  const alt = M.get(key({ x, y })),
    t = { x, y, ...inhalt(form, teil, best.r) },
    nurGleis = teileVon(t).every(e => e.art === "gleis" || e.art === "ende");
  if (alt && alt.bahnhof && nurGleis) t.bahnhof = alt.bahnhof;
  if (alt && alt.tunnel && teileVon(t).every(e => e.art === "gleis")) t.tunnel = true;
  return kacheln.filter(k => key(k) !== key(t)).concat([t]);
}

/* Eine Kachel um einen Schritt weiterdrehen */
export function drehe(form, kacheln, x, y) {
  const t = kacheln.find(k => k.x === x && k.y === y);
  if (!t) return kacheln;
  const e = erkenne(form, t);
  if (!e) return kacheln;
  const n = DIRS[form].length,
    s0 = sig(t);
  let r = e.r;
  /* gleiche Lage überspringen (z.B. gerades Gleis nach einer halben Drehung) */
  for (let s = 1; s <= n; s++)
    if (sig(inhalt(form, e.teil, (e.r + s) % n)) !== s0) {
      r = (e.r + s) % n;
      break;
    }
  const neu = { x, y, ...inhalt(form, e.teil, r) };
  for (const f of ["bahnhof", "tunnel"]) if (t[f]) neu[f] = t[f];
  return kacheln.map(k => (k === t ? neu : k));
}

/* Bahnhof-Namen in der Reihenfolge, wie sie zum ersten Mal vorkommen */
export function orte(d) {
  const out = [];
  if (d.form === "strecke") {
    for (const ab of d.abschnitte || []) if (["bahnhof", "kreuzung", "halt"].includes(ab[0]) && !out.includes(ab[1])) out.push(ab[1]);
  } else for (const t of d.kacheln || []) if (t.bahnhof && !out.includes(t.bahnhof)) out.push(t.bahnhof);
  return out;
}

/* Gleisnummern in einem Bahnhof: parallele Gleise bekommen verschiedene Nummern (unten = 1).
   Bei Doppelspur-Kacheln bekommt jedes der beiden Gleise eine eigene Nummer. */
export function gleiseNummerieren(form, kacheln) {
  const f = form === "waben" ? "waben" : "kachel";
  /* jedes Teil einzeln, mit seinem Ort (Mitte der Anschlüsse) */
  const E = [];
  for (const t of kacheln) {
    const parts = t.teile && t.teile.length ? t.teile : [t];
    parts.forEach(p => {
      const name = p.bahnhof !== undefined ? p.bahnhof : t.bahnhof;
      if (!name) return;
      const pts = (p.arme || []).map(a => kante(f, t, a)),
        y = pts.reduce((s, q) => s + q[1], 0) / (pts.length || 1),
        x = pts.reduce((s, q) => s + q[0], 0) / (pts.length || 1);
      E.push({ t, p, name, x, y, arme: p.arme || [] });
    });
  }
  const PORT = new Map();
  E.forEach(e => e.arme.forEach(a => PORT.set(key(e.t) + "|" + a, e)));
  const gesehen = new Set(),
    proOrt = {};
  E.sort((a, b) => b.y - a.y || a.x - b.x);
  for (const e0 of E) {
    if (gesehen.has(e0)) continue;
    const nr = String((proOrt[e0.name] = (proOrt[e0.name] || 0) + 1)),
      stapel = [e0];
    while (stapel.length) {
      const u = stapel.pop();
      if (gesehen.has(u)) continue;
      gesehen.add(u);
      u.p.gleis = nr;
      for (const d of u.arme) {
        const nb = PORT.get(key(nachbar(f, u.t, d)) + "|" + gegen(d));
        if (nb && nb.name === e0.name && !gesehen.has(nb)) stapel.push(nb);
      }
    }
  }
  /* Kacheln mit mehreren Teilen: Nummer pro Teil; die Kachel selbst behält keine */
  for (const t of kacheln) if (t.teile && t.teile.length) delete t.gleis;
  return kacheln;
}

const kopie = o => JSON.parse(JSON.stringify(o));
/* Vorlage zum Anfangen: das zweite Level der Form (Treffpunkt Bergli) */
export function vorlage(form) {
  const lv = FORM_LEVELS.find(l => l.form === form && /2:/.test(l.name)) || FORM_LEVELS.find(l => l.form === form);
  return {
    v: 2,
    kind: "bahnform",
    form,
    name: "Meine Bahn",
    story: lv.story,
    ...(form === "strecke" ? { abschnitte: kopie(lv.abschnitte) } : { kacheln: kopie(lv.kacheln) }),
    zuege: kopie(lv.zuege)
  };
}
export function leer(form) {
  return form === "strecke"
    ? {
        v: 2,
        kind: "bahnform",
        form,
        name: "",
        story: "",
        abschnitte: [
          ["bahnhof", "Seedorf", 1, 2],
          ["strecke", 4],
          ["bahnhof", "Talstadt", 1, 2]
        ],
        zuege: []
      }
    : { v: 2, kind: "bahnform", form, name: "", story: "", kacheln: [], zuege: [] };
}
/* Aus einem eingebauten Level eine Kopie zum Weiterbauen machen */
export function ausLevel(lv) {
  return {
    v: 2,
    kind: "bahnform",
    form: lv.form,
    name: lv.name.replace(/^[^:]*:\s*/, "") + " (Kopie)",
    story: lv.story || "",
    ...(lv.form === "strecke" ? { abschnitte: kopie(lv.abschnitte) } : { kacheln: kopie(lv.kacheln) }),
    zuege: zuegeInMinuten(lv),
    ...mehr(lv)
  };
}
/* Abfahrten der Züge und an Halten («7:34») im Baukasten als Minuten nach dem Start */
function zuegeInMinuten(lv) {
  const start = uhrzeit(lv.uhr || "") || 480,
    min = t => (typeof t === "string" && uhrzeit(t) != null ? uhrzeit(t) - start : t);
  return kopie(lv.zuege).map(z => ({
    ...z,
    ...(z.ab != null ? { ab: min(z.ab) } : {}),
    halte: (z.halte || []).map(h => (typeof h === "string" || h.ab == null ? h : { ...h, ab: min(h.ab) }))
  }));
}
/* Feinheiten (Stufe 3): Reisende, Störungen, Orte, Startzeit, Schlusssatz */
const MEHR = ["reisende", "stoerungen", "orte", "uhr", "schluss"];
function mehr(lv) {
  const o = {};
  for (const k of MEHR) if (lv[k] != null && !(Array.isArray(lv[k]) && !lv[k].length)) o[k] = kopie(lv[k]);
  /* Uhrzeiten («7:37») im Baukasten als Minuten nach dem Start */
  const start = uhrzeit(lv.uhr || "") || 480,
    min = t => (typeof t === "string" && uhrzeit(t) != null ? uhrzeit(t) - start : t);
  for (const st of o.stoerungen || []) {
    if (st.von != null) st.von = min(st.von);
    if (st.bis != null) st.bis = min(st.bis);
  }
  return o;
}
/* Für das Spiel: gespeicherte Daten → Form-Level (Kacheln bekommen Gleisnummern) */
export function alsLevel(d) {
  const lv = { form: d.form, name: d.name || "Eigene Bahn", kap: "Meine", story: d.story || "", zuege: d.zuege || [], ...mehr(d) };
  /* Störungen ohne Ort und Reisende ohne Bahnhof weglassen */
  if (lv.stoerungen) lv.stoerungen = lv.stoerungen.filter(st => st.art === "verspaetung" || st.x != null);
  if (d.form === "strecke") lv.abschnitte = d.abschnitte || [];
  else lv.kacheln = gleiseNummerieren(d.form, kopie(d.kacheln || []));
  return lv;
}
export function toText(d) {
  return JSON.stringify(d);
}
export function fromText(s) {
  const d = JSON.parse(s);
  if (!d || d.kind !== "bahnform" || !["strecke", "kachel", "waben"].includes(d.form))
    throw new Error("Das ist keine Bahn in Strecke, Kachel oder Waben.");
  return d;
}
