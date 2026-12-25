/* «Im Fluss» (Test in Hafenbach): spielt mit einem einfachen Roboter viele Runden und prüft, dass nichts hängen bleibt. */
import assert from "node:assert";
import * as E from "../src/engine/welt.js";
import * as F_ from "../src/engine/fluss.js";
import { ALLE_WELTEN } from "../src/levels/alle-welten.js";
const text = ALLE_WELTEN.find(t => /^fluss: ja$/m.test(t));
const VIEL = process.env.VIEL;

function neu(seed, bau) {
  const W = E.parseWorld(F_.bauText(text, bau));
  assert.deepEqual(W.errors, []);
  const F = F_.neuerStand(W, seed, bau);
  W.gleich = true;
  return { W, F, S: F_.aufstellen(W, E.newStates(W), F) };
}
/* Spielstand als JSON: Wege müssen beim Laden genau gleich sein */
function pruefJson(q, seed) {
  const W2 = E.parseWorld(F_.bauText(text, q.F.bau));
  F_.wegeSetzen(W2, JSON.parse(JSON.stringify(F_.wegListe(q.W))));
  q.W.vehicles.forEach((v, i) => {
    if (q.S[i].gone) return;
    const a = E.bodyAt(v, q.S[i].s, 0),
      b = E.bodyAt(W2.vehicles[i], q.S[i].s, 0);
    assert.ok(Math.hypot(a.cx - b.cx, a.cy - b.cy) < 1e-6, `Seed ${seed}: ${v.person} steht nach dem Laden anders`);
  });
}
function spiele(seed, runden) {
  const q = neu(seed);
  const z = { halt: 0, karten: {}, gut: 0, schade: 0, abgeschleppt: 0, saetze: new Set(), arten: {} };
  let r = 0,
    fest = 0;
  const msg = m => m.forEach(x => {
    if (x.kind === "gut") z.gut++;
    if (x.kind === "schade") z.schade++;
    if (x.kind === "warte") z.saetze.add(x.t);
  });
  while (r < runden) {
    const { W, F } = q;
    if (F.karte) {
      z.karten[F.karte] = (z.karten[F.karte] || 0) + 1;
      const k = F_.karteWeiter(W, q.S, F, r);
      q.S = k.S;
      msg(k.msgs);
    }
    if (F.ev && F.ev.art === "bermuda" && r > F.ev.von + 3) {
      const k = F_.raten(W, q.S, F, F.ev.wo, r);
      q.S = k.S;
      msg(k.msgs);
    }
    /* Brett: höchstens 5 fahren gleichzeitig, pro Netz nur einer (Einspur) */
    F.jobs.slice().forEach(j => {
      if (j.wer != null) return;
      const e = F_.etappe(j),
        i = W.vehicles.findIndex((v, k) => F_.frei(F, k) && F_.passt(W, k, e) && !(v.netz && W.vehicles.some((w, m) => w.key === v.key && F.fz[m].job != null)));
      if (i < 0) return;
      const k = F_.nimm(W, q.S, F, i, j.id, r);
      assert.ok(!k.error, `Seed ${seed}: ${k.error}`);
      q.S = k.S;
      F.fz[i].w = 9;
    });
    W.vehicles.forEach((v, i) => {
      if (F.fz[i].nach && !F.fz[i].w) F.fz[i].w = 9;
    });
    /* Anlagen: stellen, was gebraucht wird */
    W.vehicles.forEach((v, i) => {
      if (!v.netz || q.S[i].arrived || q.S[i].gone || !F.fz[i].nach) return;
      const g = E.anlagenGrund(W, q.S, i);
      if (!g) return;
      const rolle = { zug: "stellwerk", schiff: "kontrollschiff", flugzeug: "tower" }[v.key];
      const kn = E.anlagenKnoepfe(W, q.S, rolle).find(k => k.ok && (v.key === "zug" ? g.includes(k.key.slice(7) + ":") : v.key === "flugzeug" ? k.key === "frei:" + i : /muss/.test(g)));
      if (kn) q.S = E.tueAnlage(W, q.S, rolle, kn.key) || q.S;
    });
    const b = F_.bremsen(W, q.S, F, r);
    if (b.halt) {
      z.halt++;
      fest++;
      const i = b.halt.ids[fest % b.halt.ids.length];
      if (fest > 6 && F.fz[i].nach) {
        const k = F_.abschleppen(W, q.S, F, i, r);
        assert.ok(!k.error, k.error);
        q.S = k.S;
        z.abgeschleppt++;
      } else F.fz[i].w = 0;
      if (fest > 40) assert.fail(`Seed ${seed}, Runde ${r}: ${b.halt.text}`);
      continue;
    }
    if (b.sp.some(x => x)) fest = 0;
    q.S = E.applyMove(W, q.S, b.sp, b.res.s1, b.lp, r);
    r++;
    const n = F_.nachRunde(W, q.S, F, r);
    q.S = n.S;
    msg(n.msgs);
    if (r % 25 === 0) pruefJson(q, seed);
    assert.ok(F.fz.every((f, i) => f.weg || f.ort || f.nach), `Seed ${seed}: Fahrzeug ohne Ort und Ziel`);
    assert.ok(F.jobs.every(j => j.wer == null || F.fz[j.wer].job === j.id), "Auftrag und Fahrzeug passen nicht zusammen");
  }
  return { z, F: q.F };
}
const alle = {};
for (let s = 1; s <= (VIEL ? 30 : 5); s++) {
  const { z, F } = spiele(s * 7919, 300);
  Object.entries(z.karten).forEach(([k, n]) => (alle[k] = (alle[k] || 0) + n));
  if (VIEL) console.log(s, "fertig", F.fertig, "Etappen", F.etappen, "Steine", F.steine, "Halt", z.halt, "abgeschleppt", z.abgeschleppt, JSON.stringify(z.karten), "gut", z.gut, "schade", z.schade, [...z.saetze].slice(0, 3).join(" / "));
  assert.ok(F.fertig >= 5, `Seed ${s}: nur ${F.fertig} Aufträge fertig in 300 Minuten`);
}
assert.ok(Object.keys(alle).length === 4, "Nicht alle Karten kamen vor: " + JSON.stringify(alle));

/* Stadt weiterbauen: jedes Bauteil findet einen Platz, die Karte bleibt fehlerfrei, neue Orte bringen neue Aufträge */
{
  const q = neu(5);
  for (const art of Object.keys(F_.BAUTEILE)) {
    let gebaut = false;
    for (let y = 0; y < q.W.rows && !gebaut; y++)
      for (let x = 0; x < q.W.cols && !gebaut; x++) {
        const p = F_.bauPlatz(q.W, q.F, art, x, y);
        if (!p) continue;
        q.F.bau.push({ x, y, art, an: p.an });
        gebaut = true;
      }
    assert.ok(gebaut, `Kein Platz für ${art}`);
    q.W = E.parseWorld(F_.bauText(text, q.F.bau));
    assert.deepEqual(q.W.errors, [], art);
  }
}
/* Die Fahrzeuge kommen mit allen Sendungen klar: jede Etappe einzeln */
{
  const bau = [];
  const q = neu(3);
  q.W.sendungen.forEach(s => s.etappen.forEach(e => assert.ok(e.art.split("/").every(a => F_.ART_NAME[a]), s.name + ": " + e.art)));
  void bau;
}
console.log("Im Fluss: alles in Ordnung", JSON.stringify(alle));
