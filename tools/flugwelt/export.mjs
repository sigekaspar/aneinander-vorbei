/* Flugwelt: Levels (mit Wunschzeiten und Routen) als JSON für das Spielheft (gen.py). Die Levels sind in den Formen
   Strecke, Kachel und Waben; eigene Pläne gibt es nicht mehr («netze» bleibt leer). */
import fs from "fs";
import * as K from "../../src/engine/flug.js";
import { LEVELS, levelOf } from "../../src/levels/flug.js";
const out = { netze: {}, levels: [], typ: K.TYP, feld: K.FELD };
LEVELS.forEach((lv, i) => {
  const L = levelOf(i),
    N = K.build(L);
  out.levels.push({
    name: L.name,
    kap: L.kap,
    form: lv.form,
    story: L.story,
    flughaefen: L.flughaefen,
    flugzeuge: L.flugzeuge.map((f, k) => ({ ...f, route: K.folgeText(N, N.routes[k]) }))
  });
});
fs.writeFileSync(new URL("./daten.json", import.meta.url), JSON.stringify(out));
console.log("daten.json geschrieben");
