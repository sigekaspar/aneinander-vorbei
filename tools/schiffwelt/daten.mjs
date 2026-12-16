// Schiffswelt in Kacheln und Waben: Teile (Wege wie im Spiel) und Teile pro Level, als JSON für tools/schiffwelt/formen.py
import * as K from "../../src/engine/kanal.js";
import * as FB from "../../src/engine/kanalformbau.js";
import { netzAusKacheln, streckeZuKacheln, KACHEL } from "../../src/engine/kanalform.js";
import { mitte } from "../../src/engine/bahnform.js";
import { FORM_LEVELS } from "../../src/levels/kanal-formen.js";

/* Teile zum Drucken: die Bau-Teile und Varianten mit anderer Wasserart */
const VARIANTEN = [
  ["ausweiche", "gerade", { ausweiche: true }],
  ["fluss", "gerade", { wasser: "fluss" }],
  ["flusskurve", "kurve", { wasser: "fluss" }],
  ["seekanal", "gerade", { wasser: "seekanal" }],
  ["see", "gerade", { wasser: "see" }],
  ["meer", "gerade", { wasser: "meer" }],
  ["bruecke", "gerade", {}]
];
const ORDNUNG = [
  "gerade",
  "kurve",
  "ausweiche",
  "fluss",
  "flusskurve",
  "seekanal",
  "see",
  "meer",
  "hafen",
  "schleuse",
  "doppelschleuse",
  "abzweig",
  "kreuzung",
  "bruecke"
];
const teile = {};
for (const f of ["kachel", "waben"]) {
  const basis = Object.fromEntries(FB.TEILE[f].map(t => [t.id, t]));
  const liste = { ...Object.fromEntries(FB.TEILE[f].map(t => [t.id, {}])), ...Object.fromEntries(VARIANTEN.map(([id, , o]) => [id, o])) };
  teile[f] = ORDNUNG.map(id => {
    const b = basis[id] || basis[VARIANTEN.find(v => v[0] === id)[1]],
      t = { x: 0, y: 0, ...FB.inhalt(f, b, 0), ...liste[id] };
    if (t.art === "schleuse" || t.art === "doppelschleuse") Object.assign(t, { schleuse: "S", unten: t.arme[1] });
    if (t.wasser === "fluss") t.strom = t.arme[1];
    if (t.art === "hafen") t.hafen = "H";
    const c = mitte(f, t),
      { wege, knoten } = netzAusKacheln(f, [t]),
      rel = p => [p[0] - c[0], p[1] - c[1]];
    return {
      id,
      wege: Object.values(wege).map(w => ({
        pts: w.pts.map(rel),
        n: w.n,
        art: w.art,
        b: w.art === "kammer" ? w.schleuse.breite : w.zones ? 4 : K.ART[w.art].b,
        lim: K.ART[w.art].lim,
        strom: w.strom || null,
        unten: w.schleuse ? w.schleuse.unten : null
      })),
      knoten: Object.values(knoten).map(k => ({ pos: rel(k.pos), b: Math.max(K.ART[k.art].b, 4) }))
    };
  });
}
/* Teile pro Level */
const zaehle = (f, ks) => {
  const n = {};
  for (const t of ks) {
    const e = FB.erkenne(f, t),
      id =
        t.art === "wasser"
          ? t.ausweiche
            ? "ausweiche"
            : t.wasser === "fluss"
              ? e.teil.id === "kurve"
                ? "flusskurve"
                : "fluss"
              : t.wasser && t.wasser !== "kanal"
                ? t.wasser
                : e.teil.id
          : e.teil.id;
    n[id] = (n[id] || 0) + 1;
  }
  return n;
};
const levels = FORM_LEVELS.map(lv => ({
  name: lv.name,
  form: lv.form,
  n: zaehle(lv.form === "waben" ? "waben" : "kachel", lv.form === "strecke" ? streckeZuKacheln(lv.abschnitte) : lv.kacheln),
  schiffe: lv.schiffe.map(s =>
    s.typ === "Kontrollschiff"
      ? `${s.id} (Kontrollschiff) bedient ${s.schleusen.join(", ")}`
      : `${s.id} (${K.TYP[s.typ].name}) ${s.start} → ${s.ziel}${s.halte && s.halte.length ? ", hält in " + s.halte.join(", ") : ""}`
  ),
  wasser: lv.wasser || {}
}));
console.log(JSON.stringify({ K: KACHEL, teile, levels, typ: K.TYP, art: K.ART }));
