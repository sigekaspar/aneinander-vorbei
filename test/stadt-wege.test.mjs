/* Fuss- und Velowege auf Stadtkarten: nur Velos und Leute zu Fuss nehmen sie, alle anderen bleiben auf der Strasse */
import assert from "node:assert/strict";
import * as E from "../src/engine/welt.js";
import { THUN_AUFTRAEGE } from "../src/levels/thun-auftraege.js";
import { REAL4 } from "../src/levels/reale-welt-altstadt.js";

/* U-förmige Strasse, der Weg kürzt zwischen den beiden Schenkeln ab */
const KARTE = `karte: 4 4
kachel: 0 0 Quartierstrasse NS
kachel: 0 1 Quartierstrasse NS
kachel: 0 2 Quartierstrasse NS
kachel: 0 3 Quartierstrasse NE
kachel: 1 3 Quartierstrasse EW
kachel: 2 3 Quartierstrasse EW
kachel: 3 3 Quartierstrasse NW
kachel: 3 2 Quartierstrasse NS
kachel: 3 1 Quartierstrasse NS
kachel: 3 0 Quartierstrasse NS
fussweg: 0 1 E
fussweg: 1 1 EW velo
fussweg: 2 1 EW
fussweg: 3 1 W
ort: Post 0 0 W
ort: Schule 3 0 E
`;
const weg = v => v.route.segs.filter(s => s.tile.eb === "weg").map(s => s.tile.x);
const W = E.parseWorld(
  KARTE + ["Auto | A", "Velo | B", "Fussgänger | C"].map(f => `fahrzeug: ${f} | Post → Schule | | x`).join("\n")
);
const fahrt = Object.fromEntries(W.vehicles.map(v => [v.person, v]));
assert.deepEqual(weg(fahrt.A), []);
assert.deepEqual(weg(fahrt.B), [1, 2]);
assert.deepEqual(weg(fahrt.C), [1, 2]);
assert.ok(fahrt.A.goal > fahrt.B.goal);
/* Tempo: Veloweg 20, auf dem Fussweg wird geschoben */
const tempo = x => E.sample(fahrt.B.route, fahrt.B.route.segs.find(s => s.tile.x === x && s.tile.eb === "weg").s0 + 2).v;
assert.deepEqual([tempo(1), tempo(2)], [20, 10]);
/* Weg über das Netz verschicken und wieder aufbauen */
assert.equal(E.routeRestore(W, E.routeJSON(fahrt.B.route)).goalS, fahrt.B.goal);
/* Wer neben der Strasse geht, lässt ein Auto auf der Fahrbahn vorbei */
const s = 1.5;
assert.equal(E.touch(E.bodyAt(fahrt.A, s), E.bodyAt(fahrt.C, s)), false);

for (const t of [REAL4, ...THUN_AUFTRAEGE]) assert.deepEqual(E.parseWorld(t).errors, []);
console.log("Stadtwege ok");
