/* Kanalwelt: Netze und Levels (mit Wunschzeiten) als JSON für die Druckvorlagen (gen.py). */
import fs from "fs";
import * as K from "../../src/engine/kanal.js";
import { LEVELS, levelOf, NETZE } from "../../src/levels/kanal.js";
const out = { netze: {}, levels: [], typ: K.TYP, art: K.ART };
for (const [id, net] of Object.entries(NETZE)) {
  const N = K.build({ ...net, schiffe: [] });
  out.netze[id] = {
    ...net,
    cells: N.cells.map(c => ({
      id: c.id,
      weg: c.weg,
      knoten: c.knoten,
      k: c.k,
      art: c.art,
      b: c.b,
      lim: c.lim,
      x: c.x,
      y: c.y,
      s0: c.s0,
      s1: c.s1,
      kammer: c.kammer,
      station: c.station,
      aus: c.aus
    })),
    T: N.T,
    SL: N.SL
  };
}
LEVELS.forEach((lv, i) => {
  if (lv.form) return; /* Formen (Strecke, Kachel, Waben) haben eine eigene Druckvorlage */
  const L = levelOf(i);
  out.levels.push({ name: L.name, kap: L.kap, netz: L.netz, story: L.story, wasser: L.wasser, schiffe: L.schiffe });
});
fs.writeFileSync(new URL("./daten.json", import.meta.url), JSON.stringify(out));
console.log("daten.json geschrieben");
