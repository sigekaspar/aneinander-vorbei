/* Flugwelt: rechnet für jedes Level eine Lösung mit dem Tower-Meister (src/engine/flug.js, loese) und schreibt
   src/levels/flug-loesungen.js mit Musterlösung und Wunschzeiten (Ankunft + Reserve).
   Aufruf: node tools/flug-loesen.mjs [Levelnummern, z.B. 1,2,19]
   Bereits gerechnete Levels mit gleichem Schlüssel werden übersprungen (ausser mit NEU=1). */
import fs from "fs";
import * as K from "../src/engine/flug.js";
import { LEVELS, levelOf, levelKey } from "../src/levels/flug.js";
import ALT from "../src/levels/flug-loesungen.js";

const FILE = new URL("../src/levels/flug-loesungen.js", import.meta.url);
const only = process.argv[2] ? process.argv[2].split(",").map(x => +x - 1) : LEVELS.map((_, i) => i);
const reserve = n => (n === 1 ? 2 : 3);
const out = { ...ALT };
let fehler = 0;
for (const i of only) {
  const lv = LEVELS[i],
    key = levelKey(i);
  if (!process.env.NEU && out[lv.name] && out[lv.name].key === key) {
    console.log(i + 1, lv.name, "schon gerechnet");
    continue;
  }
  const L = levelOf(i),
    N = K.build(L),
    t0 = Date.now();
  if (N.errors.length) {
    console.log(i + 1, lv.name, "FEHLER im Netz:", N.errors.join(" · "));
    fehler++;
    continue;
  }
  const r = K.loese(N);
  if (!r) {
    console.log(i + 1, lv.name, "KEINE LÖSUNG");
    fehler++;
    continue;
  }
  const chk = K.nachspielen(N, r.replay);
  if (chk.error) {
    console.log(i + 1, lv.name, "Lösung falsch:", chk.error);
    fehler++;
    continue;
  }
  const n = L.flugzeuge.length;
  /* Wunschzeit: Ankunft in der Musterlösung + Reserve, aber nie früher, als das Flugzeug es allein schafft
     (K.allein fährt einfach so schnell es geht und ist manchmal langsamer als die Musterlösung) */
  const wunsch = chk.arr.map((a, k) => (a == null ? null : Math.max(a, K.allein(N, k) ?? a) + reserve(n)));
  out[lv.name] = { key, arr: chk.arr, wunsch, replay: r.replay };
  console.log(i + 1, lv.name, "Ankunft", chk.arr.map(a => (a == null ? "–" : a)).join(" "), JSON.stringify(r.P), "·", (Date.now() - t0) / 1000, "s");
  const sorted = {};
  for (const l of LEVELS) if (out[l.name]) sorted[l.name] = out[l.name];
  fs.writeFileSync(FILE, "/* Erzeugt von tools/flug-loesen.mjs – nicht von Hand ändern. */\nexport default " + JSON.stringify(sorted) + ";\n");
}
if (fehler) process.exit(1);
