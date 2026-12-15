/* Bahnwelt: rechnet für jedes Level eine Lösung (Löser in src/engine/bahn.js) und schreibt
   src/levels/bahn-loesungen.js mit Musterlösung und Wunschzeiten (Ankunft + Reserve).
   Aufruf: node tools/bahn-loesen.mjs [Levelnummern, z.B. 1,2,19] [Sekunden pro Level]
   Bereits gerechnete Levels mit gleichem Schlüssel werden übersprungen (ausser mit NEU=1).
   Für grosse Karten hilft eine vorgegebene Planungsreihenfolge, z.B. REIHENFOLGE=3,1,2,5,4 (Zugnummern ab 1). */
import fs from "fs";
import * as B from "../src/engine/bahn.js";
import { LEVELS, levelOf, levelKey } from "../src/levels/bahn.js";
import ALT from "../src/levels/bahn-loesungen.js";

const FILE = new URL("../src/levels/bahn-loesungen.js", import.meta.url);
const only = process.argv[2] ? process.argv[2].split(",").map(x => +x - 1) : LEVELS.map((_, i) => i);
const SEK = +(process.argv[3] || 120);
const orders = process.env.REIHENFOLGE ? [process.env.REIHENFOLGE.split(",").map(x => +x - 1)] : undefined;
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
  /* Zuerst mit ganzen Tempi (schnell), dann mit halben Tempi, wenn noch Zeit bleibt. Die bisherige Lösung zählt mit,
     wenn sie nach den heutigen Regeln noch aufgeht. Genommen wird die mit der kleinsten Summe der Ankünfte. */
  const kand = [];
  const prueft = (r, wie) => {
    if (!r) return;
    const c = B.nachspielen(N, r.replay);
    if (c.error) console.log("   ", wie, "falsch:", c.error);
    else kand.push({ arr: c.arr, replay: r.replay, allein: r.allein, wie });
  };
  if (ALT[lv.name]) prueft({ replay: ALT[lv.name].replay, allein: ALT[lv.name].allein }, "bisher");
  const bis = performance.now() + SEK * 1000;
  prueft(B.loese(N, { until: performance.now() + SEK * 500, orders }), "ganz");
  if (performance.now() < bis - 3000) prueft(B.loese(N, { until: bis, halbe: true, orders }), "halb");
  if (!kand.length) {
    console.log(i + 1, lv.name, "KEINE LÖSUNG");
    continue;
  }
  const sum = k => k.arr.reduce((a, b) => a + b, 0);
  kand.sort((a, b) => sum(a) - sum(b));
  const best = kand[0];
  const allein = best.allein || (B.build(L) && L.trains.map((_, k) => B.allein(N, k, 90, true)));
  out[lv.name] = { key, arr: best.arr, allein, wunsch: best.arr.map(a => a + reserve(best.arr.length)), replay: best.replay };
  console.log(
    i + 1,
    lv.name,
    "Ankunft",
    best.arr.join(" "),
    "(" + best.wie + ", " + kand.map(k => k.wie + " " + sum(k)).join(", ") + ")",
    "·",
    (Date.now() - t0) / 1000,
    "s"
  );
  /* nach jedem Level speichern (Reihenfolge wie LEVELS) */
  const sorted = {};
  for (const l of LEVELS) if (out[l.name]) sorted[l.name] = out[l.name];
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(sorted));
  else
    fs.writeFileSync(
      FILE,
      "/* Erzeugt von tools/bahn-loesen.mjs – nicht von Hand ändern. */\nexport default " + JSON.stringify(sorted) + ";\n"
    );
}
