/* Leute zu Fuss in der Kachelwelt (Test «Seebach 2 zu Fuss»): Regeln und eine Lösung, bei der alle rechtzeitig ankommen */
import assert from "node:assert/strict";
import { SEEBACH_ZU_FUSS } from "../src/levels/seebach-zu-fuss.js";
import * as E from "../src/engine/welt.js";
import * as P from "../src/engine/welt-fuss.js";

const W = E.parseWorld(SEEBACH_ZU_FUSS);
assert.deepEqual(W.errors, []);
const K = P.vorbereiten(W);
assert.equal(K.n, 4);
K.L.forEach((f, i) => assert.ok(K.passt(i, ...f.start) && K.passt(i, ...f.ziel), f.name));
/* Rollstuhl und Kinderwagen kommen auf dem Trottoir nicht aneinander vorbei */
let F = P.neu(K);
F[1] = { x: 40, y: 17, an: null };
F[2] = { x: 42, y: 16, an: null };
assert.equal(P.runde(K, F, [[], [0], [], []]).halt[1], 2);
/* Wer auf dem Zebrastreifen geht, sperrt ihn für diese Runde */
F = P.neu(K);
F[0] = { x: 33, y: 27, an: null };
assert.deepEqual(P.runde(K, F, [[], [], [], []]).zebras, []);
assert.deepEqual(P.runde(K, F, [[0], [], [], []]).zebras, [1]);
/* Lösung: Lea wartet im Eingang, bis Herr Ott vorbei ist */
const w = (r, n) => Array(n).fill(r),
  weg = [
    [...w(3, 4), ...w(0, 22), ...w(3, 10), ...w(0, 18)],
    w(0, 50),
    [...w(1, 20), 3, 3, ...w(P.WARTEN, 14), 2, 2, ...w(1, 26)],
    [3, 3, ...w(1, 10), ...w(2, 12)]
  ];
F = P.neu(K);
for (let r = 1; r <= 13; r++) {
  const plan = weg.map((q, i) => q.splice(0, K.L[i].schritte)),
    R = P.runde(K, F, plan);
  assert.deepEqual(
    R.gemacht,
    plan.map(p => p.length),
    "Runde " + r
  );
  F = F.map((f, i) => ({ ...R.ende[i], an: R.da[i] ? W.start + r : f.an }));
}
assert.ok(P.fertig(F));
F.forEach((f, i) => assert.ok(f.an <= K.L[i].bis, K.L[i].name));
console.log("Seebach zu Fuss: in Ordnung");
