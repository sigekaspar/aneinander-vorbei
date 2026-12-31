/* Zufallskarten (src/landschaft/zufall.js): jede Form und Welt gibt eine Karte, die passt und aufgeht. Dazu das Löschen alter eigener Karten */
import assert from "node:assert";
import * as Z from "../src/landschaft/zufall.js";
import * as R from "../src/landschaft/regeln.js";
import * as F from "../src/landschaft/fahrt.js";
import * as G from "../src/landschaft/gehen.js";
import { istNetz } from "../src/landschaft/teile.js";
import { pruefe, verspaetung } from "../src/landschaft/loesung.js";
import { loescheKarte } from "../src/fuss-karten.js";
const zz = R.zufall(+process.argv[2] || 11),
  fertig = V => {
    let q;
    do q = V.next();
    while (!q.done);
    return q.value;
  };
const FAELLE = ["strecke", "kachel", "waben"].flatMap(f =>
  Object.keys(Z.WELT)
    .filter(w => Z.moeglich(f, w))
    .map(w => [f, w, false])
);
assert.equal(FAELLE.length, 17, "alle Welten, nur «Alles zusammen» nicht auf der Strecke");
for (const [form, welt, hin] of [...FAELLE, ["strecke", "strasse", true]]) {
  const wo = `${form} ${welt}${hin ? " Hinüber" : ""}`,
    // kurz würfeln: die erste gute Karte reicht (sucht notfalls bis 15 Sekunden)
    o =
      fertig(hin ? Z.wuerfle(form, welt, zz, 5000, true) : Z.wuerfle(form, welt, zz, 1200)) || fertig(Z.wuerfle(form, welt, zz, 4000, hin));
  assert(o, wo + ": keine Karte gefunden");
  const S = JSON.parse(JSON.stringify(o.S));
  assert.equal(R.formVon(S), form);
  for (const p of Object.values(S.teile))
    R.nachbarn(S, p.q, p.r).forEach((k, i) => {
      const e = R.kante(S.n, p.t, p.rot, i);
      assert(!k || k === e || (!istNetz(k) && !istNetz(e)), wo + ": Kanten passen nicht");
    });
  const alle = [...S.fz, ...S.leute];
  assert(S.fz.length >= 2 && alle.every(x => x.frist > 0), wo + ": alle haben eine Ankunftszeit");
  const netz = S.fz.map(x => F.FAHRZEUGE[x.art].z);
  if (welt === "schiene") assert(netz.filter(z => z === "G").length >= 2, wo);
  if (welt === "wasser") assert(netz.filter(z => z === "F").length >= 2, wo);
  if (welt === "luft") assert(netz.filter(z => z === "P").length >= 2, wo);
  if (welt === "fuss") assert(S.leute.length >= 3, wo);
  if (welt === "alle") assert(new Set(netz).size >= 3, wo);
  // nach dem Speichern und Laden geht es immer noch auf, und zwar pünktlich
  // Die Suche würfelt und hat eine Zeitgrenze: Auf einem langsamen Rechner findet sie nicht immer gleich den pünktlichen Weg
  let l, puenktlich;
  for (let i = 0; i < 4 && !puenktlich; i++) {
    l = fertig(pruefe(S, G.gehnetz(S), zz, 6000)) || l;
    puenktlich = l && alle.every(x => !verspaetung(x, l.an.get(x.nr)));
  }
  assert(l, wo + ": geht nicht auf");
  assert(puenktlich, wo + ": nicht pünktlich zu schaffen");
}
console.log("Zufallskarten:", FAELLE.length + 1, "Fälle");

const lager = new Map([["k", JSON.stringify([{ name: "a" }, { name: "b" }])]]);
globalThis.localStorage = { getItem: k => lager.get(k) ?? null, setItem: (k, v) => lager.set(k, v) };
assert.equal(loescheKarte("k", 0, { name: "b" }), false, "an dem Platz liegt eine andere Karte: nichts löschen");
assert.equal(loescheKarte("k", 0, { name: "a" }), true);
assert.equal(lager.get("k"), '[{"name":"b"}]');
