/* Flugwelt: Netze und Levels (mit Wunschzeiten und Routen) als JSON für die Druckvorlagen (gen.py). */
import fs from "fs";
import * as K from "../../src/engine/flug.js";
import { LEVELS, levelOf, NETZE } from "../../src/levels/flug.js";
const out = { netze: {}, levels: [], typ: K.TYP, feld: K.FELD };
for (const [id, net] of Object.entries(NETZE)) {
  const N = K.build({ ...net, flugzeuge: [] });
  out.netze[id] = {
    ...net,
    cells: N.cells.map(c => ({ id: c.id, weg: c.weg, knoten: c.knoten, k: c.k, art: c.art, x: c.x, y: c.y, s0: c.s0, s1: c.s1, boden: c.boden, luft: c.luft, schlepp: c.schlepp, station: c.station })),
    T: N.T,
    PI: N.PI
  };
}
/* «SEEP:4» → «Piste 2», «S100:8» → «Strecke 100» */
const ortName = (N, spec) => {
  const m = /^(.+):-?\d+$/.exec(spec || "");
  if (!m || !N.level.wege[m[1]]) return spec;
  const t = N.level.wege[m[1]];
  return (t.art === "piste" ? "Piste " : t.art === "strecke" ? "Strecke " : "") + K.wegName(N, m[1]);
};
LEVELS.forEach((lv, i) => {
  const L = levelOf(i),
    N = K.build(L);
  out.levels.push({
    name: L.name,
    kap: L.kap,
    netz: L.netz,
    story: L.story,
    flughaefen: L.flughaefen,
    flugzeuge: L.flugzeuge.map((f, k) => ({ ...f, start: ortName(N, f.start), route: K.folgeText(N, N.routes[k]) }))
  });
});
fs.writeFileSync(new URL("./daten.json", import.meta.url), JSON.stringify(out));
console.log("daten.json geschrieben");
