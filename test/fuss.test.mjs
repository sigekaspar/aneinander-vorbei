/* Fussgängerwelt «Schulweg» mit Pfeiltasten: lösbar mit drei Sternen, Nachrechnen gibt dasselbe, niemand überdeckt sich */
import assert from "node:assert";
import * as G from "../src/engine/fuss.js";
import { SCHULWEG as L } from "../src/levels/fuss-schulweg.js";
import { loese } from "../tools/fuss-suche.mjs";

const K = G.vorbereiten(L);
assert(L.karte.every(r => r.length === 20) && L.karte.length === 25);
const r = loese(K, [1, 2, 0, 3]);
assert.equal(r.w, L.beste);
const { Z } = G.alle(K, r.sp);
K.F.forEach((f, i) => assert(G.puenktlich(K, Z, i), f.name + " pünktlich"));
/* die übliche Reihenfolge schafft auch drei Sterne */
assert(loese(K, [0, 1, 2, 3]).w <= L.beste + 4);
/* Schritt für Schritt gesteuert = alles von vorne nachgerechnet */
const Y = G.neu(K, [0, 1, 2, 3]),
  s = { ...r.sp, 3: [] };
for (const q of r.sp[3]) {
  s[3].push(q);
  G.schritt(K, Y, s, 3);
}
assert.equal(Y.f[3].an, Z.f[3].an);
/* ohne Rücksicht: alle den kürzesten Weg, sie stecken fest */
const kurz = {};
K.F.forEach((f, i) => (kurz[i] = loese(K, [i]).sp[i]));
assert(G.alle(K, kurz).fest.length >= 2, "ohne Absprache geht es nicht auf");
const X = G.neu(K, [0, 1, 2, 3]);
for (let k = 0; k < 400; k++) {
  G.takt(K, X, k < 200 ? kurz : r.sp);
  const auf = {};
  X.f.forEach((f, i) => f.an == null && K.felder(i, f.x, f.y).forEach(q => (assert(!auf[q], "überdeckt"), (auf[q] = 1))));
  if (X.f.some((f, i) => f.an == null && K.aufZebra(i, f.x, f.y)))
    assert(
      !X.autos.some(a => {
        const l = a.spur ? K.B - K.zx[1] : K.zx[0];
        return a.x > l && a.x - G.AUTOLANG < l + 3;
      }),
      "Auto auf dem Zebrastreifen"
    );
}
console.log("Fussgängerwelt ok");
