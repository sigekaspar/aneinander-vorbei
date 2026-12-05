// Flugwelt in Kacheln und Waben: Teile (Wege wie im Spiel, in mm) und Teile pro Level, als JSON für tools/flugwelt/formen.py
import * as K from "../../src/engine/flug.js";
import * as FB from "../../src/engine/flugformbau.js";
import { netzAusKacheln, streckeZuKacheln, KACHEL } from "../../src/engine/flugform.js";
import { mitte, KACHEL as K40 } from "../../src/engine/bahnform.js";
import { FORM_LEVELS } from "../../src/levels/flug-formen.js";

const M = KACHEL / K40;
/* Teile zum Drucken: die Bau-Teile und die zweispurige Strecke (breite Rollwege und grosse Gates sind gestrichelt eingezeichnet) */
const VARIANTEN = [["zweispurig", "strecke", { spur: 2 }]];
const teile = {};
for (const f of ["kachel", "waben"]) {
  const basis = Object.fromEntries(FB.TEILE[f].map(t => [t.id, t]));
  const ids = [];
  for (const t of FB.TEILE[f]) {
    ids.push([t.id, t.id, {}]);
    for (const v of VARIANTEN) if (v[1] === t.id) ids.push(v);
  }
  teile[f] = ids.map(([id, b, o]) => {
    const t = { x: 0, y: 0, ...FB.inhalt(f, basis[b], 0), ...o, ...(basis[b].luft ? {} : { flughafen: "F" }) };
    if (t.art === "ort") t.ort = t.sprung ? "Sprungplatz" : "Ein-/Ausflug";
    const c = mitte(f, t).map(v => v * M),
      { wege, knoten, flughaefen } = netzAusKacheln(f, [t], {}),
      W = KACHEL * 1.2,
      sh = p => [p[0] - c[0] + W / 2, p[1] - c[1] + W / 2];
    for (const w of Object.values(wege)) {
      w.pts = w.pts.map(sh);
      if (w.art === "strecke" || w.art === "rollweg") w.name = " ";
      if (w.art === "piste") w.name = "__";
    }
    for (const k of Object.values(knoten)) k.pos = sh(k.pos);
    const N = K.build({ wege, knoten, flughaefen, flugzeuge: [] });
    return {
      id,
      name: basis[b].name + (o.spur ? " zweispurig" : ""),
      art: t.art,
      size: [W, W],
      wege,
      knoten,
      cells: N.cells.map(c => ({
        id: c.id,
        weg: c.weg,
        knoten: c.knoten,
        k: c.k,
        art: c.art,
        x: c.x,
        y: c.y,
        s0: c.s0,
        s1: c.s1,
        boden: c.boden,
        luft: c.luft,
        schlepp: c.schlepp,
        station: c.station
      })),
      T: N.T,
      PI: {} /* Landetempo hängt von der ganzen Piste ab, nicht vom einzelnen Teil */
    };
  });
}
/* Teile pro Level */
const zaehle = (f, ks) => {
  const n = {};
  for (const t of ks) {
    const e = FB.erkenne(f, t);
    let id = e ? e.teil.id : t.art;
    if (t.spur === 2) id = "zweispurig";
    n[id] = (n[id] || 0) + 1;
  }
  return n;
};
const levels = FORM_LEVELS.map(lv => ({
  name: lv.name,
  form: lv.form,
  n: zaehle(lv.form === "waben" ? "waben" : "kachel", lv.form === "strecke" ? streckeZuKacheln(lv.abschnitte) : lv.kacheln),
  flugzeuge: lv.flugzeuge.map(
    f =>
      `${f.id} (${K.TYP[f.typ].name}) ${f.start} → ${f.ziel}${f.halte ? ", Springer über " + f.halte.join(", ") : ""}${f.v ? `, kommt mit ${f.v} km/h` : ""}${f.ab ? `, ab Minute ${f.ab}` : ""}`
  )
}));
console.log(JSON.stringify({ K: KACHEL, teile, levels }));
