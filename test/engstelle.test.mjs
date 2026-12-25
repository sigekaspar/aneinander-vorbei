/* «Engstellen»: Regeln für Minuten, Felder, Spur, Rückwärts, Kreuzungen und Hindernisse, dazu die Lösungen aller Aufgaben */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as G from "../src/engine/engstelle.js";
import { ENGSTELLEN, aufgabe, level } from "../src/levels/engstellen.js";

const LOESUNG = JSON.parse(readFileSync(new URL("./engstellen-loesung.json", import.meta.url)));
const allein = (art, von, nach, hind) => {
  const K = G.vorbereiten(level([[art, "A", von, nach, "8:30"]], null, hind));
  assert.deepEqual(K.W.errors, []);
  return K;
};

/* Tempostab: höchstens so schnell, wie es unter dem ganzen Stück erlaubt ist, und nie schneller als das Fahrzeug */
{
  const K = allein("Auto", "Hof", "Schwimmbad"),
    w = K.wege[0].find(q => q.name === "Landstrasse");
  let acht = 0;
  for (let s = 0; s < w.ziel; s++) {
    const d = G.stab(w, s);
    assert.ok(d >= 1 && d <= w.max);
    for (let j = 0; j < d; j++) assert.ok((w.tempo[s + j] ?? 9) >= d, `Feld ${s + j}`);
    if (d === 8) acht++;
  }
  assert.ok(acht > 0, "auf der Landstrasse geht 80");
  /* Punkte = wirkliche Lage nach jeder Minute */
  const Z = G.neu(K, [K.wege[0].indexOf(w)]),
    P = G.punkte(w, 0);
  for (let k = 1; k < P.length; k++) {
    G.minute(K, Z);
    assert.equal(Z.fz[0].s, P[k]);
  }
  assert.equal(Z.fz[0].an, P.length - 1);
  assert.equal(w.v.route.goalS, w.ziel, "Felder stimmen mit der Zeichnung überein");
}
/* Tempo, Halt, Rückwärts und Spur */
{
  const K = allein("Auto", "Mühle", "Werft"),
    Z = G.neu(K),
    f = Z.fz[0];
  f.w = 1;
  f.l = 1;
  G.minute(K, Z);
  assert.deepEqual([f.s, f.ov], [1, 0], "mit 1 Feld wechselt niemand die Spur");
  f.w = 2;
  G.minute(K, Z);
  assert.deepEqual([f.s, f.ov], [3, 1]);
  f.w = 0;
  G.minute(K, Z);
  assert.deepEqual([f.s, f.ov], [3, 1]);
  f.w = -3;
  f.l = 0;
  G.minute(K, Z);
  assert.deepEqual([f.s, f.ov, f.an], [0, 0, null]);
}
/* An der Kreuzung neu abbiegen, auch nach dem Zurückfahren */
{
  const K = allein("Auto", "Schulhaus", "Schwimmbad"),
    Z = G.neu(K),
    f = Z.fz[0];
  const start = G.kreuzungen(K, Z, 0);
  assert.equal(start[0].entry, null, "vor dem Start: Richtung wählen");
  let q;
  while ((q = G.kreuzungen(K, Z, 0).at(-1)).felder > 0) {
    f.w = Math.min(3, q.felder);
    G.minute(K, Z);
  }
  const anders = q.wahl.find(w => !w.an);
  f.w = 3;
  G.minute(K, Z);
  f.w = -3;
  G.minute(K, Z);
  const s = f.s,
    b = K.koerper(0, f.v, s);
  f.v = anders.v;
  const c = K.koerper(0, f.v, s);
  assert.ok(Math.hypot(b.cx - c.cx, b.cy - c.cy) < 0.5, "das Fahrzeug springt beim Umplanen nicht");
  f.w = G.GAS;
  while (!G.fertig(Z)) G.minute(K, Z);
  assert.ok(Z.t < 60);
}
/* Hindernis: davor warten, danach weiter */
{
  const zu = [[5, 6, "7:30", "8:00", "Kühe"]],
    K = allein("Auto", "Spital", "Kirche", zu),
    v = K.wege[0].findIndex(w => w.zu.length),
    Z = G.neu(K, [v]),
    grenze = K.wege[0][v].zu[0].s;
  for (let k = 0; k < 30; k++) G.minute(K, Z);
  assert.equal(Z.fz[0].s, grenze);
  G.minute(K, Z);
  assert.ok(Z.fz[0].s > grenze);
}
/* Aufgaben: ohne Steuern geht es nicht, die gespeicherte Lösung hält alle Fristen ein, und niemand muss plötzlich bremsen */
ENGSTELLEN.forEach((L, k) => {
  const K = G.vorbereiten(aufgabe(k));
  assert.deepEqual(K.W.errors, [], L.name);
  const O = G.neu(K);
  for (let m = 0; m < 45; m++) G.minute(K, O);
  assert.ok(!G.fertig(O), `${L.name}: ohne Steuern bleibt jemand stecken`);
  for (let i = 0; i < K.n; i++)
    for (let j = i + 1; j < K.n; j++)
      if (O.fz[i].an == null && O.fz[j].an == null)
        assert.equal(
          K.beruehrt(...[i, j].map(q => K.koerper(q, O.fz[q].v, O.fz[q].s, O.fz[q].ov))),
          0,
          `${L.name}: niemand fährt ineinander`
        );
  const P = LOESUNG[k].map(p => p.zug.split(" ").map(q => [parseInt(q), q.endsWith("L") ? 1 : 0])),
    Z = G.neu(
      K,
      LOESUNG[k].map(p => p.v)
    );
  while (!G.fertig(Z) && Z.t < 60) {
    P.forEach((p, i) => {
      const n = p[Z.t + 1];
      if (n) Object.assign(Z.fz[i], { w: n[0] - Z.fz[i].s, l: n[1] });
    });
    assert.deepEqual(G.minute(K, Z).paare, [], `${L.name}, Minute ${Z.t}`);
  }
  assert.equal(G.verloren(K, Z), L.beste, L.name);
  assert.ok(
    Z.fz.every((f, i) => G.puenktlich(K, Z, i)),
    `${L.name}: Fristen`
  );
});
console.log(`Engstellen: Regeln und ${ENGSTELLEN.length} Aufgaben in Ordnung`);
