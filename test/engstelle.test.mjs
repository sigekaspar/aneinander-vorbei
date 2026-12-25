/* «Engstellen»: Tempostab, Minutenpunkte und Streckenwechsel stimmen, die Aufgaben sind lösbar, und schlechtes Planen kostet spürbar */
import assert from "node:assert";
import * as E from "../src/engine/welt.js";
import * as G from "../src/engine/engstelle.js";
import { ENGSTELLEN, aufgabe, level } from "../src/levels/engstellen.js";
import { loese, wahllos } from "../tools/engstellen.mjs";

/* ---------- Regeln ---------- */
{
  const K = G.vorbereiten(
      level([
        ["Auto", "A", "Hof", "Bahnhof"],
        ["Velo", "B", "Hof", "Bahnhof"],
        ["Lastwagen", "C", "Hof", "Bahnhof"]
      ])
    ),
    land = i => K.wege[i].find(w => w.name === "Landstrasse");
  /* der Stab liegt nie auf einer langsameren Strasse, und ein Feld mehr ginge nicht */
  K.wege.flat().forEach(w => {
    for (let s = 0; s < w.ziel; s++) {
      const d = G.stab(w, s),
        ok = k => k <= w.v.t.max && Array.from({ length: k }, (_, j) => E.sample(w.v.route, s + j + 0.98).v >= k * 10).every(Boolean);
      assert(ok(d), "Stab erlaubt");
      for (let k = d + 1; k <= 8; k++) assert(!ok(k), "längster Stab");
    }
  });
  const max = i => Math.max(...G.punkte(land(i), 0).map((s, k, a) => (k ? s - a[k - 1] : 0)));
  assert.deepEqual([max(0), max(1), max(2)], [8, 2, 6], "Auto 80, Velo 20, Lastwagen 60 auf der Landstrasse");
  /* wer allein fährt, steht nach jeder Minute genau auf seinem Punkt */
  K.wege[0].forEach((w, v) => {
    const P = G.punkte(w, 0),
      Z = G.neu(K, [v, 0, 0]);
    Z.fz[1].an = Z.fz[2].an = 0;
    for (let m = 1; m < P.length; m++) {
      G.minute(K, Z);
      assert.equal(Z.fz[0].s, P[m]);
    }
    assert.equal(Z.fz[0].an, P.length - 1);
  });
  /* unterwegs umplanen: ohne Rückwärtsfahren nur vor der Verzweigung, sonst zurück bis dorthin */
  const a = K.wege[0].findIndex(w => w.name === "Dorfgasse, obere Brücke"),
    Z = G.neu(K, [a, 0, 0]);
  Z.fz[1].an = Z.fz[2].an = 0;
  let o;
  while (!G.fertig(Z) && !(o = G.auswege(K, Z, 0).find(q => q.zurueck != null))) G.minute(K, Z);
  assert(o, "eine Strecke braucht das Zurückfahren");
  const vor = Z.t;
  G.wechseln(K, Z, 0, o);
  while (Z.fz[0].zurueck != null) G.minute(K, Z);
  assert.equal(Z.t - vor, o.minuten, "so lange dauert das Zurückfahren");
  assert.equal(Z.fz[0].v, o.v);
  assert.equal(Z.fz[0].s, o.zurueck);
  const p = K.koerper(0, a, Z.fz[0].s),
    q = K.koerper(0, o.v, Z.fz[0].s);
  assert(Math.hypot(p.cx - q.cx, p.cy - q.cy) < 0.5, "kein Sprung beim Wechsel");
  while (!G.fertig(Z)) G.minute(K, Z);
}
/* ---------- Aufgaben ---------- */
ENGSTELLEN.forEach((L, k) => {
  const K = G.vorbereiten(aufgabe(k));
  assert.deepEqual(K.W.errors, []);
  for (let i = 0; i < K.n; i++)
    for (let j = 0; j < i; j++)
      K.wege[i].forEach((w, a) => K.wege[j].forEach((u, b) => assert(!K.beruehrt(i, a, 0, j, b, 0), `${L.name}: Start frei`)));
  const Z = G.spielen(K, (q, z, n) => L.pfad[n], G.neu(K, L.start)).Z;
  assert.equal(G.verloren(K, Z), L.beste, `${L.name}: verlorene Zeit der Lösung`);
  assert.equal(Z.staus, 0);
  K.W.vehicles.forEach((v, i) =>
    assert(G.puenktlich(K, Z, i), `${L.name}: ${v.person} kommt ${E.fmtTime(K.W.start + Z.fz[i].an)}, Frist ${E.fmtTime(v.deadline)}`)
  );
  assert.equal(loese(K, 4000).best.w, L.beste, `${L.name}: nichts Besseres gefunden`);
  const kurz = wahllos(
    K,
    K.wege.map(() => 0)
  );
  console.log(
    `${L.name}: beste ${L.beste} Min. Alle auf dem kürzesten Weg und wahllos abgemacht: im Schnitt ${kurz.w.toFixed(0)} Min. (mindestens ${kurz.min}), Nase an Nase ${(kurz.stau * 100).toFixed(0)} %, ausweglos ${(kurz.fehler * 100).toFixed(0)} %`
  );
  assert(kurz.w > L.beste * 2 && kurz.min > L.beste, "wer nicht plant, verliert mehr Zeit");
  assert.equal(kurz.fehler, 0);
});
console.log("Engstellen: alles in Ordnung");
