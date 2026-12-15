/* Bauen in der Flugwelt in den drei Formen (ohne Bildschirm, läuft auch in Node).
   Kachel und Waben: Teile auf das Raster legen (Strecke, Kurve, Luftkreuzung, Ein-/Ausflug, Sprungplatz, Platz H,
   Piste, Pistenende, kurze Piste, Rollweg, Vorfeld, Gate), sie drehen sich von selbst passend; danach mit den
   Werkzeugen Namen geben, Strecken zweispurig machen, Rollwege breit und Gates gross.
   Strecke: Abschnitte von links nach rechts (wie «Eine Strasse»).
   Gespeichert wie die eingebauten Levels in src/levels/flug-formen.js:
   { v: 1, kind: "flugform", form, name, story, kacheln | abschnitte, flughaefen, flugzeuge } */
import { FORM_LEVELS } from "../levels/flug-formen.js";
import { GEGEN, uhrzeit } from "./bahnform.js";
import { nachbar, netzAusKacheln, streckeZuKacheln, BODEN } from "./flugform.js";

export const DIRS = { kachel: ["O", "S", "W", "N"], waben: ["O", "SO", "SW", "W", "NW", "NO"] };
/* Arme als Nummern in DIRS; bei Pistenende und kurzer Piste: [aussen, innen, Seite] bzw. [Ende, Ende, Seite] */
const T = (id, name, art, kachel, waben, x = {}) => ({ id, name, art, k: kachel, w: waben, ...x });
const ALLE = [
  T("strecke", "Strecke", "strecke", [2, 0], [3, 0], { luft: true }),
  T("kurve", "Kurve", "strecke", [2, 3], [3, 5], { luft: true }),
  T("abzweig", "Abzweig", "luftkreuzung", [2, 0, 1], [3, 0, 5], { luft: true }),
  T("kreuzung", "Kreuzung", "luftkreuzung", [2, 0, 3, 1], [3, 0, 4, 1], { luft: true }),
  T("stern", "Kreuzung schräg", "luftkreuzung", null, [3, 0, 5, 1], { luft: true }),
  T("ypsilon", "Y-Kreuzung", "luftkreuzung", null, [3, 1, 5], { luft: true }),
  T("ort", "Ein-/Ausflug", "ort", [0], [0], { luft: true }),
  T("sprung", "Sprungplatz", "ort", [0], [0], { luft: true, sprung: true }),
  T("platz", "Platz H", "platz", [0], [0], { luft: true }),
  T("piste", "Piste", "piste", [2, 0], [3, 0]),
  T("pistenende", "Pistenende", "pistenende", [2, 0, 1], [3, 0, 1]),
  T("kurzpiste", "Kurze Piste", "kurzpiste", [2, 0, 1], [3, 0, 1]),
  T("rollweg", "Rollweg", "rollweg", [2, 0], [3, 0]),
  T("rollkurve", "Rollweg-Kurve", "rollweg", [2, 3], [3, 5]),
  T("rollkreuzung", "Rollweg-Abzweig", "rollkreuzung", [2, 0, 1], [3, 0, 5]),
  T("vorfeld", "Vorfeld", "vorfeld", [2, 0], [3, 0]),
  T("vorfeldecke", "Vorfeld-Ecke", "vorfeld", [2, 3], [4, 5]),
  T("vorfeldabzweig", "Vorfeld-Abzweig", "vorfeld", [2, 0, 3], [4, 5, 0]),
  T("gate", "Gate", "gate", [0], [0])
];
/* auf Waben gibt es auch die sanfte Vorfeld-Kurve */
ALLE.splice(
  ALLE.findIndex(t => t.id === "vorfeldabzweig"),
  0,
  T("vorfeldkurve", "Vorfeld-Kurve", "vorfeld", null, [3, 5])
);
export const TEILE = {
  kachel: ALLE.filter(t => t.k).map(t => ({ ...t, arme: t.k })),
  waben: ALLE.filter(t => t.w).map(t => ({ ...t, arme: t.w }))
};
export const RASTER = { kachel: [12, 7], waben: [12, 7] };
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
/* Drehung r: 0 … n−1 gedreht, n … 2n−1 gespiegelt und gedreht (z. B. Pistenende mit dem Rollweg auf der anderen Seite) */
export function arme(form, teil, r) {
  const D = DIRS[form],
    n = D.length,
    sp = r >= n;
  return teil.arme.map(i => D[((((sp ? n - i : i) + r) % n) + n) % n]);
}
const LAGEN = form => 2 * DIRS[form].length;
export function inhalt(form, teil, r) {
  return { art: teil.art, arme: arme(form, teil, r), ...(teil.sprung ? { sprung: true } : {}) };
}
/* Bei Pistenende und kurzer Piste zählt die Reihenfolge der Arme (aussen, innen, Seite) */
const GEORDNET = ["pistenende", "kurzpiste"];
const sig = t =>
  t.art +
  (t.sprung ? "*" : "") +
  ":" +
  (t.art === "pistenende"
    ? t.arme.join(",")
    : t.art === "kurzpiste"
      ? t.arme.slice(0, 2).sort().join(",") + "|" + t.arme[2]
      : t.arme.slice().sort().join(","));
/* Welches Teil und welche Drehung steckt in einer Kachel? */
export function erkenne(form, t) {
  const s = sig(t);
  for (const teil of TEILE[form]) for (let r = 0; r < LAGEN(form); r++) if (sig(inhalt(form, teil, r)) === s) return { teil, r };
  return null;
}
/* offene Enden: Arme ohne passenden Nachbarn (ein Pistenende darf aussen offen sein, eine kurze Piste an den Enden) */
export function offen(form, kacheln, t) {
  const M = new Map(kacheln.map(k => [key(k), k]));
  return t.arme.filter((d, i) => {
    if ((t.art === "pistenende" && i === 0) || (t.art === "kurzpiste" && i < 2)) return false;
    const nb = M.get(key(nachbar(form, t, d)));
    return !nb || !nb.arme.includes(GEGEN[d]);
  });
}
/* Eigenschaften, die beim Neu-Legen und Drehen bleiben */
const BLEIBT = ["name", "flughafen", "ort", "spur", "breit", "gross", "gate"];
function mitnehmen(alt, neu) {
  if (!alt) return neu;
  for (const f of BLEIBT) if (alt[f] !== undefined) neu[f] = alt[f];
  const luft = ["strecke", "luftkreuzung", "ort", "platz"].includes(neu.art);
  if (neu.art !== "strecke") delete neu.spur;
  if (neu.art !== "ort" && !["pistenende", "kurzpiste"].includes(neu.art)) delete neu.ort;
  if (luft) delete neu.flughafen;
  if (!["rollweg", "rollkreuzung", "pistenende"].includes(neu.art)) delete neu.breit;
  if (!["vorfeld", "gate"].includes(neu.art)) {
    delete neu.gross;
    delete neu.gate;
  }
  if (!["strecke", "piste", "pistenende", "kurzpiste", "rollweg"].includes(neu.art)) delete neu.name;
  return neu;
}
function standard(t, kacheln) {
  if (t.art === "ort" && !t.ort) {
    const da = new Set(kacheln.map(k => k.ort).filter(Boolean));
    const liste = t.sprung
      ? ["Allmend", "Jura", "Seeufer", "Wiese"]
      : ["Richtung Paris", "Richtung Wien", "Richtung Berlin", "Richtung Rom", "Richtung London"];
    t.ort = liste.find(n => !da.has(n)) || (t.sprung ? "Sprungplatz" : "Ausflug") + " " + (da.size + 1);
  }
  return t;
}
/* Wie gut passt ein Teil an seine Nachbarn? Passende Arme zählen viel, Arme zu Nachbarn, die nicht zurückzeigen,
   und Nachbarn, deren Arm ins Leere zeigt, kosten */
function punkte(form, M, tt) {
  let p = 0;
  for (const d of Object.keys(VEC_ALLE[form])) {
    const nb = M.get(key(nachbar(form, tt, d)));
    if (!nb) continue;
    const hier = tt.arme.includes(d),
      dort = nb.arme.includes(GEGEN[d]);
    if (hier && dort) {
      p += 3;
      const i = tt.arme.indexOf(d),
        nbLuft = !BODEN.includes(nb.art) || (GEORDNET.includes(nb.art) && nb.arme.indexOf(GEGEN[d]) < (nb.art === "kurzpiste" ? 2 : 1)),
        hierLuft = !BODEN.includes(tt.art) || (GEORDNET.includes(tt.art) && i < (tt.art === "kurzpiste" ? 2 : 1));
      if (nbLuft === hierLuft) p += 1;
    } else if (dort) p -= 2;
    else if (hier) p += 0.5;
  }
  return p;
}
const VEC_ALLE = {
  kachel: { N: 1, O: 1, S: 1, W: 1 },
  waben: { O: 1, NO: 1, NW: 1, W: 1, SW: 1, SO: 1 }
};
function besteLage(form, M, x, y, teil, rWunsch = 0) {
  let best = null;
  for (let s = 0; s < LAGEN(form); s++) {
    const r = (rWunsch + s) % LAGEN(form),
      p = punkte(form, M, { x, y, ...inhalt(form, teil, r) });
    if (!best || p > best.p) best = { r, p };
  }
  return best;
}
/* Teil hinlegen: Drehung so, dass möglichst viele Arme an Nachbarn passen; Nachbarn mit offenen Armen drehen sich nach */
export function lege(form, kacheln, x, y, teil, rWunsch = 0) {
  const M = new Map(kacheln.map(k => [key(k), k]));
  M.delete(key({ x, y }));
  const best = besteLage(form, M, x, y, teil, rWunsch);
  const alt = kacheln.find(k => k.x === x && k.y === y),
    t = standard(mitnehmen(alt, { x, y, ...inhalt(form, teil, best.r) }), kacheln);
  M.set(key(t), t);
  for (const d of Object.keys(VEC_ALLE[form])) {
    const n = M.get(key(nachbar(form, t, d))),
      e = n && erkenne(form, n);
    if (!e || n.arme.includes(GEGEN[d]) === t.arme.includes(d)) continue;
    const jetzt = punkte(form, M, n),
      b = besteLage(form, M, n.x, n.y, e.teil, e.r);
    if (b.p > jetzt) M.set(key(n), standard(mitnehmen(n, { x: n.x, y: n.y, ...inhalt(form, e.teil, b.r) }), kacheln));
  }
  return [...M.values()];
}
/* weiterdrehen */
export function drehe(form, kacheln, x, y) {
  const t = kacheln.find(k => k.x === x && k.y === y),
    e = t && erkenne(form, t);
  if (!e) return kacheln;
  const n = LAGEN(form),
    s0 = sig(t);
  let r = e.r;
  for (let s = 1; s <= n; s++)
    if (sig(inhalt(form, e.teil, (e.r + s) % n)) !== s0) {
      r = (e.r + s) % n;
      break;
    }
  const neu = standard(mitnehmen(t, { x, y, ...inhalt(form, e.teil, r) }), kacheln);
  return kacheln.map(k => (k === t ? neu : k));
}
/* Flughafen-Namen: alle Boden-Kacheln, die zusammenhängen, gehören zu einem Flughafen */
export function flughafenVon(form, kacheln, t) {
  const { fhKacheln } = netzAusKacheln(form, kacheln, {});
  for (const [nm, ts] of Object.entries(fhKacheln)) if (ts.some(k => k.x === t.x && k.y === t.y)) return { name: nm, kacheln: ts };
  return null;
}
export function benenneFlughafen(form, kacheln, t, name) {
  const fh = flughafenVon(form, kacheln, t);
  if (!fh) return kacheln;
  const ks = new Set(fh.kacheln.map(key));
  return kacheln.map(k => {
    if (!ks.has(key(k))) return k;
    const n = { ...k };
    delete n.flughafen;
    if (key(k) === key(t)) n.flughafen = name;
    return n;
  });
}

/* Alle Orte, an denen ein Flugzeug starten oder ankommen kann, und die Sprungplätze */
export function orte(d) {
  const lv = alsLevel(d),
    kacheln = d.form === "strecke" ? streckeZuKacheln(lv.abschnitte) : lv.kacheln,
    form = d.form === "waben" ? "waben" : "kachel";
  if (!kacheln.length) return { start: [], ziel: [], sprung: [], flughaefen: [] };
  const { wege, flughaefen } = netzAusKacheln(form, kacheln, lv.flughaefen || {});
  const start = [],
    sprung = [],
    halt = [];
  for (const w of Object.values(wege)) {
    if (!w.station) continue;
    if (w.sprung) sprung.push(w.station);
    else if (w.art === "rollweg") halt.push(w.station);
    else start.push(w.station);
  }
  const s = a => [...new Set(a)].sort((p, q) => p.localeCompare(q, "de"));
  return { start: s(start), ziel: s(start.concat(halt)), sprung: s(sprung), flughaefen: Object.keys(flughaefen) };
}

/* Wohin können Reisende? Flughäfen (Name) und Orte am Rand (Ein-/Ausflug, Stadt), ohne Gates und Sprungplätze */
export function reiseOrte(d) {
  const O = orte(d);
  return [...new Set(O.flughaefen.concat(O.start.filter(s => !/ [A-Z]$/.test(s) && !s.startsWith("Haltelinie"))))];
}
const kopie = o => JSON.parse(JSON.stringify(o));
/* Feinheiten (Stufe 3, wie Zug und Schiff): Reisende, Störungen, Orte, Startzeit, Schlusssatz.
   Uhrzeiten («7:37») im Baukasten als Minuten nach dem Start */
const MEHR = ["reisende", "stoerungen", "orte", "uhr", "schluss"];
const inMinuten = lv => {
  const start = uhrzeit(lv.uhr || "") || 480;
  return t => (typeof t === "string" && uhrzeit(t) != null ? uhrzeit(t) - start : t);
};
function mehr(lv) {
  const o = {},
    min = inMinuten(lv);
  for (const k of MEHR) if (lv[k] != null && !(Array.isArray(lv[k]) && !lv[k].length)) o[k] = kopie(lv[k]);
  for (const st of o.stoerungen || []) {
    if (st.von != null) st.von = min(st.von);
    if (st.bis != null) st.bis = min(st.bis);
  }
  for (const p of o.reisende || []) if (p.ab != null) p.ab = min(p.ab);
  return o;
}
const flugzeugeInMinuten = lv => {
  const min = inMinuten(lv);
  return kopie(lv.flugzeuge || []).map(z => (z.ab != null ? { ...z, ab: min(z.ab) } : z));
};
export function leer(form) {
  return form === "strecke"
    ? {
        v: 1,
        kind: "flugform",
        form,
        name: "",
        story: "",
        abschnitte: [
          ["ort", "Richtung Paris"],
          ["strecke", 1],
          ["piste", 2, "Seebach"],
          ["strecke", 1],
          ["ort", "Richtung Wien"]
        ],
        flughaefen: {},
        flugzeuge: []
      }
    : { v: 1, kind: "flugform", form, name: "", story: "", kacheln: [], flughaefen: {}, flugzeuge: [] };
}
/* Aus einem eingebauten Level eine Kopie zum Weiterbauen */
export function ausLevel(lv) {
  return {
    v: 1,
    kind: "flugform",
    form: lv.form,
    name: lv.name.replace(/^[^:]*:\s*/, "") + " (Kopie)",
    story: lv.story || "",
    ...(lv.form === "strecke" ? { abschnitte: kopie(lv.abschnitte) } : { kacheln: kopie(lv.kacheln) }),
    flughaefen: kopie(lv.flughaefen || {}),
    flugzeuge: flugzeugeInMinuten(lv),
    ...(lv.gelaende ? { gelaende: kopie(lv.gelaende) } : {}),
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
    name: d.name || "Eigener Flughafen",
    kap: "Meine",
    story: d.story || "",
    flughaefen: d.flughaefen || {},
    flugzeuge: d.flugzeuge || [],
    ...mehr(d)
  };
  /* Störungen ohne Ort weglassen */
  if (lv.stoerungen)
    lv.stoerungen = lv.stoerungen.filter(st => st.art === "verspaetung" || (st.art === "nebel" ? !!st.flughafen : st.x != null));
  if (d.form === "strecke") lv.abschnitte = d.abschnitte || [];
  else lv.kacheln = kopie(d.kacheln || []);
  if (d.gelaende) lv.gelaende = kopie(d.gelaende);
  return lv;
}
export const istForm = d => !!d && d.kind === "flugform";
export const toText = d => JSON.stringify(d);
export function fromText(s) {
  const d = JSON.parse(s);
  if (!istForm(d) || !["strecke", "kachel", "waben"].includes(d.form))
    throw new Error("Das ist keine Flugwelt in Strecke, Kachel oder Waben.");
  return d;
}
