/* Wabenwelt: alle Levels lesbar, Lernlevels lösbar, Kreisel-Regel greift. Aufruf: node test/waben.test.mjs */
import * as E from "../src/engine/wabe.js";
import { strahl } from "../src/engine/waben-loeser.js";
import { LEVELS, CUSTOM_TEMPLATE } from "../src/levels/waben.js";
let bad = 0;
const ok = (c, m) => {
  console.log((c ? "ok   " : "FEHL ") + m);
  if (!c) bad++;
};
[...LEVELS, CUSTOM_TEMPLATE].forEach(t => {
  const L = E.parseWorld(t);
  ok(!L.errors.length && L.vehicles.every(v => v.route), `${L.name}: ${Object.keys(L.tiles).length} Waben, ${L.vehicles.length} Fahrzeuge${L.errors.length ? " · " + L.errors.join(" · ") : ""}`);
});
LEVELS.slice(0, 3).forEach(t => {
  const L = E.parseWorld(t),
    b = strahl(L, E.newStates(L), 0, { K: 20, maxR: 25, samp: 300 });
  ok(b.rounds && !b.spaet, `${L.name}: lösbar in ${b.rounds} Runden, alle pünktlich`);
});
{
  const L = E.parseWorld(`name: K\nstart: 7:30\nkachel: 0 1 Quartierstrasse W,O\nkachel: 1 1 Kreisel W,O,NO,SW\nkachel: 2 1 Quartierstrasse W,O\nkachel: 2 0 Quartierstrasse SW,NO\nkachel: 0 2 Quartierstrasse NO,SW\nort: A 0 1 NO\nort: B 2 1 NO\nort: C 2 0 W\nort: D 0 2 W\nfahrzeug: Bus | Ina | C → D\nfahrzeug: Velo | Ben | A → B\n`);
  L.regelB = true;
  const st = E.newStates(L),
    [a, b] = L.vehicles,
    T = L.tiles["1,1"];
  let sa = 0;
  for (let s = 0; s < 20; s += 0.1)
    if (E.ringSectors(a, s, T).has("W") || E.ringSectors(a, s, T).has("SW")) {
      sa = s;
      break;
    }
  st[0] = { ...st[0], s: sa };
  st[1] = { ...st[1], s: b.route.segs.find(g => g.tile === T).s0 - 0.3 };
  ok(E.kreiselRegel(L, st, [0, 2], null).length === 1, "Kreisel-Regel: Bus im Kreisel, Velo wartet");
}
if (bad) process.exit(1);
