/* Bauen in der Schiffswelt in den drei Formen (ohne Bildschirm, läuft auch in Node).
   Kachel und Waben: Teile auf das Raster legen (Kanal, Kurve, Hafen, Schleuse, Doppelschleuse, Abzweig, Kreuzung),
   sie drehen sich von selbst passend; danach mit den Werkzeugen Namen geben, Wasserart wählen, Ausweichstelle,
   Strömung bzw. untere Seite der Schleuse umdrehen.
   Strecke: Abschnitte von links nach rechts (wie «Eine Strasse»).
   Gespeichert wie die eingebauten Levels in src/levels/kanal-formen.js:
   { v: 1, kind: "kanalform", form, name, story, kacheln | abschnitte, wasser, schiffe } */
import { FORM_LEVELS } from "../levels/kanal-formen.js";
import { GEGEN, uhrzeit } from "./bahnform.js";
import { nachbar } from "./kanalform.js";

export const DIRS = { kachel: ["O", "S", "W", "N"], waben: ["O", "SO", "SW", "W", "NW", "NO"] };
export const TEILE = {
  kachel: [
    { id: "gerade", name: "Kanal", art: "wasser", arme: [2, 0] },
    { id: "kurve", name: "Kurve", art: "wasser", arme: [2, 3] },
    { id: "hafen", name: "Hafen", art: "hafen", arme: [0] },
    { id: "schleuse", name: "Schleuse", art: "schleuse", arme: [2, 0] },
    { id: "doppelschleuse", name: "Doppelschleuse", art: "doppelschleuse", arme: [2, 0] },
    { id: "abzweig", name: "Abzweig", art: "abzweig", arme: [2, 0, 1] },
    { id: "kreuzung", name: "Kreuzung", art: "kreuzung", arme: [2, 0, 3, 1] }
  ],
  waben: [
    { id: "gerade", name: "Kanal", art: "wasser", arme: [3, 0] },
    { id: "kurve", name: "Kurve", art: "wasser", arme: [3, 5] },
    { id: "hafen", name: "Hafen", art: "hafen", arme: [0] },
    { id: "schleuse", name: "Schleuse", art: "schleuse", arme: [3, 0] },
    { id: "doppelschleuse", name: "Doppelschleuse", art: "doppelschleuse", arme: [3, 0] },
    { id: "abzweig", name: "Abzweig", art: "abzweig", arme: [3, 0, 1] },
    { id: "kreuzung", name: "Kreuzung", art: "kreuzung", arme: [3, 0, 4, 1] }
  ]
};
export const WASSERARTEN = [
  ["kanal", "Kanal (3 breit)"],
  ["fluss", "Fluss (4 breit, mit Strömung)"],
  ["seekanal", "Seekanal (4 breit)"],
  ["see", "See (8 breit)"],
  ["meer", "Meer (12 breit)"]
];
export const RASTER = { kachel: [14, 8], waben: [14, 8] };
export function zellen(form) {
  const [C, Rr] = RASTER[form],
    out = [];
  for (let y = 0; y < Rr; y++) {
    const x0 = form === "waben" ? -Math.floor(y / 2) : 0;
    for (let x = x0; x < x0 + C; x++) out.push({ x, y });
  }
  return out;
}

const key = t => t.x + "," + t.y;
export function arme(form, teil, r) {
  const D = DIRS[form],
    n = D.length;
  return teil.arme.map(i => D[(((i + r) % n) + n) % n]);
}
export function inhalt(form, teil, r) {
  return { art: teil.art, arme: arme(form, teil, r) };
}
const sig = t => t.art + ":" + t.arme.slice().sort().join(",");
/* Welches Teil und welche Drehung steckt in einer Kachel? */
export function erkenne(form, t) {
  const s = sig(t);
  for (const teil of TEILE[form]) for (let r = 0; r < DIRS[form].length; r++) if (sig(inhalt(form, teil, r)) === s) return { teil, r };
  return null;
}
/* offene Enden: Arme ohne passenden Nachbarn */
export function offen(form, kacheln, t) {
  const M = new Map(kacheln.map(k => [key(k), k]));
  return t.arme.filter(d => {
    const nb = M.get(key(nachbar(form, t, d)));
    return !nb || !nb.arme.includes(GEGEN[d]);
  });
}
/* Eigenschaften, die beim Neu-Legen und Drehen bleiben */
const BLEIBT = ["hafen", "schleuse", "wasser", "ausweiche", "breite", "bruecke"];
function mitnehmen(alt, neu) {
  if (!alt) return neu;
  for (const f of BLEIBT) if (alt[f] !== undefined) neu[f] = alt[f];
  if (neu.art !== "wasser") delete neu.ausweiche;
  if (neu.art !== "wasser" || neu.arme.length !== 2) delete neu.bruecke;
  if (!["hafen", "wasser"].includes(neu.art)) delete neu.hafen;
  if (!["schleuse", "doppelschleuse"].includes(neu.art)) delete neu.schleuse;
  /* untere Seite und Strömung gehen mit dem Arm mit (gleiche Nummer) */
  for (const f of ["unten", "strom"])
    if (alt[f] && alt.arme.includes(alt[f]) && neu.arme.length >= 2)
      neu[f] = neu.arme[Math.min(alt.arme.indexOf(alt[f]), neu.arme.length - 1)];
  return neu;
}
function standard(t) {
  if (t.art === "schleuse" || t.art === "doppelschleuse") {
    t.unten = t.unten || t.arme[1];
    t.schleuse = t.schleuse || "Schleuse";
  }
  if (t.art === "hafen") t.hafen = t.hafen || "Hafen";
  if (t.wasser === "fluss" && t.arme.length === 2 && !t.strom) t.strom = t.arme[1];
  if (t.wasser !== "fluss") delete t.strom;
  return t;
}
/* Teil hinlegen: Drehung so, dass möglichst viele Arme an Nachbarn passen */
export function lege(form, kacheln, x, y, teil, rWunsch = 0) {
  const M = new Map(kacheln.map(k => [key(k), k])),
    n = DIRS[form].length;
  let best = null;
  for (let s = 0; s < n; s++) {
    const r = (rWunsch + s) % n,
      tt = { x, y, ...inhalt(form, teil, r) };
    let punkte = 0;
    for (const d of tt.arme) {
      const nb = M.get(key(nachbar(form, tt, d)));
      if (nb && nb.arme.includes(GEGEN[d])) punkte += 2;
      else if (nb) punkte -= 1;
    }
    if (!best || punkte > best.punkte) best = { r, punkte };
  }
  const alt = M.get(key({ x, y })),
    t = standard(mitnehmen(alt, { x, y, ...inhalt(form, teil, best.r) }));
  return kacheln.filter(k => key(k) !== key(t)).concat([t]);
}
/* weiterdrehen */
export function drehe(form, kacheln, x, y) {
  const t = kacheln.find(k => k.x === x && k.y === y),
    e = t && erkenne(form, t);
  if (!e) return kacheln;
  const n = DIRS[form].length,
    s0 = sig(t);
  let r = e.r;
  for (let s = 1; s <= n; s++)
    if (sig(inhalt(form, e.teil, (e.r + s) % n)) !== s0) {
      r = (e.r + s) % n;
      break;
    }
  const neu = standard(mitnehmen(t, { x, y, ...inhalt(form, e.teil, r) }));
  return kacheln.map(k => (k === t ? neu : k));
}

/* Häfen und Anlegestellen in der Reihenfolge, wie sie vorkommen */
export function orte(d) {
  const out = [];
  if (d.form === "strecke") {
    for (const ab of d.abschnitte || []) if ((ab[0] === "hafen" || ab[0] === "halt") && !out.includes(ab[1])) out.push(ab[1]);
  } else for (const t of d.kacheln || []) if (t.hafen && !out.includes(t.hafen)) out.push(t.hafen);
  return out;
}
export function schleusen(d) {
  const out = [];
  if (d.form === "strecke") {
    for (const ab of d.abschnitte || []) if ((ab[0] === "schleuse" || ab[0] === "doppelschleuse") && !out.includes(ab[1])) out.push(ab[1]);
  } else for (const t of d.kacheln || []) if (t.schleuse && !out.includes(t.schleuse)) out.push(t.schleuse);
  return out;
}

const kopie = o => JSON.parse(JSON.stringify(o));
/* Feinheiten (Stufe 3): Reisende, Störungen, Orte, Startzeit, Schlusssatz. Uhrzeiten («7:37») im Baukasten als Minuten nach dem Start */
const MEHR = ["reisende", "stoerungen", "orte", "uhr", "schluss"];
function mehr(lv) {
  const o = {};
  for (const k of MEHR) if (lv[k] != null && !(Array.isArray(lv[k]) && !lv[k].length)) o[k] = kopie(lv[k]);
  const start = uhrzeit(lv.uhr || "") || 480,
    min = t => (typeof t === "string" && uhrzeit(t) != null ? uhrzeit(t) - start : t);
  for (const st of o.stoerungen || []) {
    if (st.von != null) st.von = min(st.von);
    if (st.bis != null) st.bis = min(st.bis);
  }
  return o;
}
function schiffeInMinuten(lv) {
  const start = uhrzeit(lv.uhr || "") || 480,
    min = t => (typeof t === "string" && uhrzeit(t) != null ? uhrzeit(t) - start : t);
  return kopie(lv.schiffe || []).map(z => ({
    ...z,
    ...(z.ab != null ? { ab: min(z.ab) } : {}),
    ...(z.halte ? { halte: z.halte.map(h => (typeof h === "string" || h.ab == null ? h : { ...h, ab: min(h.ab) })) } : {})
  }));
}
export function leer(form) {
  return form === "strecke"
    ? {
        v: 1,
        kind: "kanalform",
        form,
        name: "",
        story: "",
        abschnitte: [
          ["hafen", "Basel"],
          ["kanal", 3],
          ["hafen", "Hamburg"]
        ],
        schiffe: []
      }
    : { v: 1, kind: "kanalform", form, name: "", story: "", kacheln: [], schiffe: [] };
}
/* Aus einem eingebauten Level eine Kopie zum Weiterbauen */
export function ausLevel(lv) {
  return {
    v: 1,
    kind: "kanalform",
    form: lv.form,
    name: lv.name.replace(/^[^:]*:\s*/, "") + " (Kopie)",
    story: lv.story || "",
    ...(lv.form === "strecke" ? { abschnitte: kopie(lv.abschnitte) } : { kacheln: kopie(lv.kacheln) }),
    wasser: kopie(lv.wasser || {}),
    schiffe: schiffeInMinuten(lv),
    ...mehr(lv)
  };
}
export function vorlage(form) {
  return ausLevel(FORM_LEVELS.find(l => l.form === form && /2:/.test(l.name)) || FORM_LEVELS.find(l => l.form === form));
}
/* gespeicherte Daten → Form-Level (für formLevel) */
export function alsLevel(d) {
  const lv = {
    form: d.form,
    name: d.name || "Eigener Kanal",
    kap: "Meine",
    story: d.story || "",
    wasser: d.wasser || {},
    schiffe: d.schiffe || [],
    ...mehr(d)
  };
  /* Störungen ohne Ort weglassen */
  if (lv.stoerungen) lv.stoerungen = lv.stoerungen.filter(st => st.art === "verspaetung" || st.x != null || st.schleuse);
  if (d.form === "strecke") lv.abschnitte = d.abschnitte || [];
  else lv.kacheln = kopie(d.kacheln || []);
  return lv;
}
export const istForm = d => !!d && d.kind === "kanalform";
export const toText = d => JSON.stringify(d);
export function fromText(s) {
  const d = JSON.parse(s);
  if (!istForm(d) || !["strecke", "kachel", "waben"].includes(d.form)) throw new Error("Das ist kein Kanal in Strecke, Kachel oder Waben.");
  return d;
}
