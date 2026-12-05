/* Bauen in der Bahnwelt in den drei Formen (ohne Bildschirm, läuft auch in Node).
   Kachel und Waben: Teile auf das Raster legen und drehen (Gleis, Kurve, Prellbock, Weiche, Kreuzung),
   danach einzelne Kacheln zum Bahnhof (mit Namen) oder Tunnel machen.
   Strecke: Abschnitte von links nach rechts (wie «Eine Strasse»).
   Gespeichert wird genau so, wie die eingebauten Levels in src/levels/bahn-formen.js aussehen:
   { v: 2, kind: "bahnform", form, name, story, kacheln | abschnitte, zuege: [{ id, typ, start, ziel, ab, halte, wunsch? }] } */
import { FORM_LEVELS } from "../levels/bahn-formen.js";

/* Richtungen im Uhrzeigersinn (y nach unten): Drehen = um 1 weiter */
export const DIRS = { kachel: ["O", "S", "W", "N"], waben: ["O", "SO", "SW", "W", "NW", "NO"] };
const VEC = {
  kachel: { N: [0, -1], O: [1, 0], S: [0, 1], W: [-1, 0] },
  waben: { O: [1, 0], NO: [1, -1], NW: [0, -1], W: [-1, 0], SW: [-1, 1], SO: [0, 1] }
};
const GEG = { N: "S", S: "N", O: "W", W: "O", NO: "SW", SW: "NO", NW: "SO", SO: "NW" };

/* Teile: art und Arme als Schritte in DIRS (bei Weichen: Stamm, gerade, abzweigend) */
export const TEILE = {
  kachel: [
    { id: "gerade", name: "Gleis", art: "gleis", arme: [2, 0] },
    { id: "kurve", name: "Kurve", art: "gleis", arme: [2, 3] },
    { id: "ende", name: "Prellbock", art: "ende", arme: [0] },
    { id: "weicheR", name: "Weiche rechts", art: "weiche", arme: [2, 0, 1] },
    { id: "weicheL", name: "Weiche links", art: "weiche", arme: [2, 0, 3] },
    { id: "kreuzung", name: "Kreuzung", art: "kreuzung", arme: [2, 0, 3, 1] }
  ],
  waben: [
    { id: "gerade", name: "Gleis", art: "gleis", arme: [3, 0] },
    { id: "kurve", name: "Kurve", art: "gleis", arme: [3, 5] },
    { id: "ende", name: "Prellbock", art: "ende", arme: [0] },
    { id: "weicheR", name: "Weiche rechts", art: "weiche", arme: [3, 0, 1] },
    { id: "weicheL", name: "Weiche links", art: "weiche", arme: [3, 0, 5] },
    { id: "kreuzung", name: "Kreuzung", art: "kreuzung", arme: [3, 0, 4, 1] }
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

export function arme(form, teil, r) {
  const D = DIRS[form],
    n = D.length;
  return teil.arme.map(i => D[(((i + r) % n) + n) % n]);
}
/* Welches Teil und welche Drehung steckt in einer Kachel? (für Anzeige und Drehen) */
export function erkenne(form, t) {
  for (const teil of TEILE[form])
    for (let r = 0; r < DIRS[form].length; r++) {
      const a = arme(form, teil, r);
      if (teil.art !== t.art || a.length !== t.arme.length) continue;
      const gleich = teil.art === "gleis" || teil.art === "kreuzung" ? sameSet(a, t.arme) : a.every((x, i) => x === t.arme[i]);
      if (gleich) return { teil, r };
    }
  return null;
}
const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));

const key = t => t.x + "," + t.y;
export const nachbar = (form, t, d) => ({ x: t.x + VEC[form][d][0], y: t.y + VEC[form][d][1] });

/* Arme, die zu keinem passenden Nachbarn führen (offene Enden) */
export function offen(form, kacheln, t) {
  const M = new Map(kacheln.map(k => [key(k), k]));
  return t.arme.filter(d => {
    const nb = M.get(key(nachbar(form, t, d)));
    return !nb || !nb.arme.includes(GEG[d]);
  });
}

/* Teil hinlegen: Drehung so wählen, dass möglichst viele Arme an Nachbarn anschliessen */
export function lege(form, kacheln, x, y, teil, rWunsch = 0) {
  const M = new Map(kacheln.map(k => [key(k), k])),
    n = DIRS[form].length;
  let best = null;
  for (let s = 0; s < n; s++) {
    const r = (rWunsch + s) % n,
      a = arme(form, teil, r);
    let punkte = 0;
    for (const d of a) {
      const nb = M.get(key(nachbar(form, { x, y }, d)));
      if (nb) punkte += nb.arme.includes(GEG[d]) ? 2 : -1;
    }
    if (!best || punkte > best.punkte) best = { r, punkte };
  }
  const alt = M.get(key({ x, y })),
    t = { x, y, art: teil.art, arme: arme(form, teil, best.r) };
  if (alt && alt.bahnhof && (t.art === "gleis" || t.art === "ende")) Object.assign(t, { bahnhof: alt.bahnhof, gleis: alt.gleis || "1" });
  if (alt && alt.tunnel && t.art === "gleis") t.tunnel = true;
  return kacheln.filter(k => key(k) !== key(t)).concat([t]);
}

/* Eine Kachel um einen Schritt weiterdrehen */
export function drehe(form, kacheln, x, y) {
  const t = kacheln.find(k => k.x === x && k.y === y);
  if (!t) return kacheln;
  const e = erkenne(form, t);
  if (!e) return kacheln;
  const n = DIRS[form].length;
  let r = e.r;
  /* gleiche Lage überspringen (z.B. gerades Gleis nach einer halben Drehung) */
  for (let s = 1; s <= n; s++) {
    const a = arme(form, e.teil, (e.r + s) % n);
    if (!(e.teil.art === "gleis" || e.teil.art === "kreuzung" ? sameSet(a, t.arme) : a.every((v, i) => v === t.arme[i]))) {
      r = (e.r + s) % n;
      break;
    }
  }
  return kacheln.map(k => (k === t ? { ...t, arme: arme(form, e.teil, r) } : k));
}

/* Bahnhof-Namen in der Reihenfolge, wie sie zum ersten Mal vorkommen */
export function orte(d) {
  const out = [];
  if (d.form === "strecke") {
    for (const ab of d.abschnitte || []) if (["bahnhof", "kreuzung", "halt"].includes(ab[0]) && !out.includes(ab[1])) out.push(ab[1]);
  } else for (const t of d.kacheln || []) if (t.bahnhof && !out.includes(t.bahnhof)) out.push(t.bahnhof);
  return out;
}

/* Gleisnummern in einem Bahnhof: parallele Gleise bekommen verschiedene Nummern (oben = höhere Nummer) */
export function gleiseNummerieren(form, kacheln) {
  const M = new Map(kacheln.map(k => [key(k), k])),
    gesehen = new Set(),
    proOrt = {};
  const sorted = kacheln.filter(t => t.bahnhof).sort((a, b) => b.y - a.y || a.x - b.x);
  for (const t of sorted) {
    if (gesehen.has(key(t))) continue;
    /* zusammenhängende Bahnhof-Kacheln gleichen Namens entlang der Gleise */
    const nr = String((proOrt[t.bahnhof] = (proOrt[t.bahnhof] || 0) + 1)),
      stapel = [t];
    while (stapel.length) {
      const u = stapel.pop();
      if (gesehen.has(key(u))) continue;
      gesehen.add(key(u));
      u.gleis = nr;
      for (const d of u.arme) {
        const nb = M.get(key(nachbar(form, u, d)));
        if (nb && nb.bahnhof === t.bahnhof && nb.arme.includes(GEG[d]) && !gesehen.has(key(nb))) stapel.push(nb);
      }
    }
  }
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
    ? { v: 2, kind: "bahnform", form, name: "", story: "", abschnitte: [["bahnhof", "Seedorf", 1, 2], ["strecke", 4], ["bahnhof", "Talstadt", 1, 2]], zuege: [] }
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
    zuege: kopie(lv.zuege)
  };
}
/* Für das Spiel: gespeicherte Daten → Form-Level (Kacheln bekommen Gleisnummern) */
export function alsLevel(d) {
  const lv = { form: d.form, name: d.name || "Eigene Bahn", kap: "Meine", story: d.story || "", zuege: d.zuege || [] };
  if (d.form === "strecke") lv.abschnitte = d.abschnitte || [];
  else lv.kacheln = gleiseNummerieren(d.form, kopie(d.kacheln || []));
  return lv;
}
export function toText(d) {
  return JSON.stringify(d);
}
export function fromText(s) {
  const d = JSON.parse(s);
  if (!d || d.kind !== "bahnform" || !["strecke", "kachel", "waben"].includes(d.form)) throw new Error("Das ist keine Bahn in Strecke, Kachel oder Waben.");
  return d;
}
