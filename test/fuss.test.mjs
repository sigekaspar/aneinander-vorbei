/* Fussgängerwelt «Schulweg»: lösbar mit der angegebenen Wartezeit, Fristen passen, und ohne Absprache kostet es spürbar mehr */
import assert from "node:assert";
import * as G from "../src/engine/fuss.js";
import { SCHULWEG as L } from "../src/levels/fuss-schulweg.js";
import { zufallsspiel, wuerfel } from "../tools/fuss-suche.mjs";

const K = G.vorbereiten(L);
assert(L.karte.every(r => r.length === 20) && L.karte.length === 25);
K.F.forEach((f, i) => assert(K.fest(i, f.ziel)[f.start[1] * K.B + f.start[0]] > 0, f.name + " kommt hin"));
/* Lea wartet im Hauseingang, bis Herr Ott und Rosa vorbei sind */
const Z = G.neu(K);
K.F.forEach((f, i) => G.schicke(K, Z, i, i === 2 ? [5, 10] : f.ziel));
let h = G.bisHalt(K, Z);
assert.equal(h.art, "frei");
assert.equal(h.i, 2);
G.schicke(K, Z, 2, K.F[2].ziel);
assert.equal(G.bisHalt(K, Z), null);
assert(G.wartezeit(K, Z) <= L.beste + 2, "drei Sterne");
assert.equal(Z.staus, 0);
K.F.forEach((f, i) => assert(G.puenktlich(K, Z, i), f.name + " pünktlich"));
/* Zufallsspiele: immer lösbar, nie besser als angegeben, im Schnitt deutlich schlechter; nie stehen zwei aufeinander */
const R = wuerfel(99),
  w = [];
for (let k = 0; k < 150; k++) {
  const r = zufallsspiel(K, R, k % 5 === 0);
  assert(r.fertig, "Spiel geht auf");
  w.push(G.wartezeit(K, r.Z));
}
assert(Math.min(...w) >= L.beste);
w.sort((a, b) => a - b);
assert(w[75] >= 2 * L.beste, "Absprechen lohnt sich");
/* Figuren überdecken sich nie, niemand betritt den Zebrastreifen vor einem Auto */
const Y = G.neu(K);
K.F.forEach((f, i) => G.schicke(K, Y, i, f.ziel));
for (let k = 0; k < 400; k++) {
  G.schritt(K, Y);
  const auf = {};
  Y.f.forEach((f, i) => f.an == null && K.felder(i, f.x, f.y).forEach(q => (assert(!auf[q], "überdeckt"), (auf[q] = 1))));
  const drauf = Y.f.some((f, i) => f.an == null && K.aufZebra(i, f.x, f.y));
  if (drauf)
    assert(
      !Y.autos.some(a => {
        const l = a.spur ? K.B - K.zx[1] : K.zx[0];
        return a.x > l && a.x - G.AUTOLANG < l + 3;
      }),
      "Auto auf dem Zebrastreifen"
    );
}
console.log("Fussgängerwelt ok, Wartezeit Mitte", w[75]);
