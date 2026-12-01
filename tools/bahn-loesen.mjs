/* Bahnwelt: rechnet für jedes Level eine Lösung (Löser in src/engine/bahn.js) und schreibt
   src/levels/bahn-loesungen.js mit Musterlösung und Wunschzeiten (Ankunft + Reserve).
   Aufruf: node tools/bahn-loesen.mjs [Levelnummern, z.B. 1,2,19] [Sekunden pro Level]
   Bereits gerechnete Levels mit gleichem Schlüssel werden übersprungen (ausser mit NEU=1). */
import fs from "fs";
import * as B from "../src/engine/bahn.js";
import { LEVELS, levelOf, levelKey } from "../src/levels/bahn.js";
import ALT from "../src/levels/bahn-loesungen.js";

const FILE = new URL("../src/levels/bahn-loesungen.js", import.meta.url);
const only = process.argv[2] ? process.argv[2].split(",").map(x => +x - 1) : LEVELS.map((_, i) => i);
const SEK = +(process.argv[3] || 120);
const reserve = n => (n === 1 ? 2 : 3);
const out = { ...ALT };
for (const i of only) {
  const lv = LEVELS[i],
    key = levelKey(i);
  if (!process.env.NEU && out[lv.name] && out[lv.name].key === key) {
    console.log(i + 1, lv.name, "schon gerechnet");
    continue;
  }
  const L = levelOf(i),
    N = B.build(L),
    t0 = Date.now();
  const r = B.loese(N, { until: performance.now() + SEK * 1000 });
  if (!r) {
    console.log(i + 1, lv.name, "KEINE LÖSUNG");
    continue;
  }
  const chk = B.nachspielen(N, r.replay);
  if (chk.error) {
    console.log(i + 1, lv.name, "Lösung falsch:", chk.error);
    continue;
  }
  out[lv.name] = { key, arr: chk.arr, allein: r.allein, wunsch: chk.arr.map(a => a + reserve(chk.arr.length)), replay: r.replay };
  console.log(i + 1, lv.name, "Ankunft", chk.arr.join(" "), "allein", r.allein.join(" "), "·", (Date.now() - t0) / 1000, "s");
  /* nach jedem Level speichern (Reihenfolge wie LEVELS) */
  const sorted = {};
  for (const l of LEVELS) if (out[l.name]) sorted[l.name] = out[l.name];
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(sorted));
  else fs.writeFileSync(FILE, "/* Erzeugt von tools/bahn-loesen.mjs – nicht von Hand ändern. */\nexport default " + JSON.stringify(sorted) + ";\n");
}
