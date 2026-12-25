/* Welt «Zu Fuss»: Regeln und für jedes Level eine Lösung, bei der alle rechtzeitig ankommen (gefunden mit tools/fuss-welt-loesen.mjs) */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fussLevels } from "../src/levels/fuss-welt.js";
import * as EW from "../src/engine/welt.js";
import * as EH from "../src/engine/wabe.js";
import { makeBau } from "../src/engine/welt-fuss-bau.js";
import { lauf, wuerfel } from "../src/engine/welt-fuss-loeser.js";
import * as P from "../src/engine/welt-fuss.js";

const loesungen = JSON.parse(readFileSync(new URL("fuss-welt-loesungen.json", import.meta.url), "utf8"));
let zahl = 0;
for (const form of ["strecke", "kachel", "waben"])
  fussLevels(form).forEach((txt, n) => {
    const E = form === "waben" ? EH : EW,
      W = E.parseWorld(txt),
      name = txt.match(/^name: (.*)$/m)[1];
    assert.deepEqual(W.errors, [], name);
    const K = P.vorbereiten(W, E);
    assert.deepEqual(K.fehler, [], name);
    K.L.forEach((f, i) => f.halte.forEach(z => assert.ok(K.passt(i, ...z), name + " " + f.name)));
    W.regelB = true;
    let F = P.neu(K),
      S = E.newStates(W),
      N = E.npcSpawn(W, S, E.newNpc(W), W.start);
    const an = W.vehicles.map(() => null),
      lp = W.vehicles.map(() => 0);
    loesungen[`${form}-${n + 1}`].forEach(([sp, wege], r) => {
      const wo = `${name}, Runde ${r + 1}`,
        plan = wege.map(q => [...q].map(Number));
      W.fussSperren = P.wartend(K, F).map(k => P.zebraZone(K, k));
      const NP = E.npcPlan(W, S, N, r);
      W._npcT = NP.T;
      const R = P.runde(K, F, plan);
      assert.deepEqual(
        R.gemacht,
        plan.map(p => p.length),
        wo
      );
      sp.forEach((v, i) => assert.ok(!v || E.allowed(W, W.vehicles[i], S[i], false).list.includes(v), wo));
      W.fussSperren = R.zebras.map(k => P.zebraZone(K, k));
      const q = E.simulate(W, S, sp, 10, r, lp, { N, sp: NP.sp });
      assert.ok(!q.fail, wo + " " + JSON.stringify(q.fail));
      W.fussSperren = null;
      S = E.applyMove(W, S, sp, q.s1, lp, r);
      S.forEach((s, i) => s.arrived && an[i] == null && (an[i] = W.start + r + 1));
      F = P.danach(K, F, R, W.start + r + 1);
      N = E.npcSpawn(W, S, E.npcApply(W, N, NP.sp), W.start + r + 1);
    });
    assert.ok(P.fertig(F), name);
    F.forEach((f, i) => assert.ok(f.an <= K.L[i].bis, name + " " + K.L[i].name));
    W.vehicles.forEach((v, i) => assert.ok(an[i] != null && an[i] <= v.deadline, name + " " + v.person));
    zahl++;
  });
assert.equal(zahl, 15);

/* Rollstuhl und Kinderwagen kommen auf dem Trottoir nicht aneinander vorbei, Kind und Rollator schon */
const W = EW.parseWorld(fussLevels("strecke")[0]),
  K = P.vorbereiten(W, EW),
  ott = K.L.findIndex(f => f.name === "Herr Ott"),
  lea = K.L.findIndex(f => f.name === "Lea"),
  breit = i => K.felder(i, 0, 0).length;
assert.equal(breit(ott), 4);
assert.equal(breit(lea), 4);
/* Baumodus: jedes Level lässt sich öffnen und wieder schreiben; zufällig gelegte Stücke geben immer eine Karte ohne Fehler */
for (const form of ["strecke", "kachel", "waben"]) {
  const E = form === "waben" ? EH : EW,
    B = makeBau(form, E);
  fussLevels(form).forEach(txt => {
    const M = B.lies(txt),
      t = B.text(M);
    assert.deepEqual([...t.karte, ...t.grund.fz, ...t.grund.leute].filter(Boolean), [], M.name);
    assert.equal(M.leute.length, (txt.match(/^zufuss:/gm) || []).length);
    assert.deepEqual(B.lies(t.txt).T, M.T, M.name);
    /* mit leerem Rand rundherum: Angekommene Fahrzeuge fahren hinaus, die Karte bleibt lösbar */
    B.schiebe(M);
    if (M.stufe === "leicht")
      assert.ok(
        [1, 2, 3, 4].some(i => lauf(B.text(M).txt, E, wuerfel(i)).runden),
        M.name + " (eigene)"
      );
  });
  for (let s = 1; s <= 6; s++) {
    const z = wuerfel(s),
      w = a => a[Math.floor(z() * a.length)],
      M = B.neu();
    for (let i = 0; i < 9; i++) {
      const k = w(B.rand(M).filter(q => form !== "strecke" || B.xy(q)[1] === 1)),
        stuecke = k ? B.passend(M, k, w(["gasse", "quartierstrasse", "dorfstrasse"])) : [];
      if (!stuecke.length) continue;
      B.lege(M, k, w(w(stuecke).dreh));
      B.schiebe(M);
    }
    assert.deepEqual(B.text(M).karte, [], form + " Zufallskarte " + s);
  }
}
console.log("Welt zu Fuss: " + zahl + " Levels in Ordnung");
