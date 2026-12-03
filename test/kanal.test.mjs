/* Kanalwelt: Netze, Schleuse, Platz (Breite), Notstopp, Begegnungsregel, Musterlösungen. Aufruf: node test/kanal.test.mjs */
import * as K from "../src/engine/kanal.js";
import { LEVELS, levelOf } from "../src/levels/kanal.js";
let bad = 0;
const ok = (c, m) => {
  console.log((c ? "ok   " : "FEHL ") + m);
  if (!c) bad++;
};
LEVELS.forEach((lv, i) => {
  const L = levelOf(i),
    N = K.build(L);
  ok(!N.errors.length && L.loesung, `${lv.name}: Netz ohne Fehler, Musterlösung vorhanden${N.errors.length ? " · " + N.errors[0] : ""}`);
  if (L.loesung) {
    const r = K.nachspielen(N, L.loesung);
    ok(!r.error && r.arr.every((a, k) => K.TYP[L.schiffe[k].typ].ks || a <= L.schiffe[k].wunsch), `${lv.name}: Musterlösung pünktlich ${r.error || ""}`);
  }
});
/* kleines Netz: Hafen A – Kanal – Schleuse (4 Felder) – Kanal – Hafen B */
const net = schiffe => ({
  wege: {
    A: { pts: [[0, 0], [15, 0]], n: 1, art: "hafen", station: "A", a: null, b: "K1.a" },
    K1: { pts: [[15, 0], [75, 0]], n: 8, art: "kanal", a: "A.b", b: "SK.a" },
    SK: { pts: [[75, 0], [105, 0]], n: 4, art: "kammer", a: "K1.b", b: "K2.a", schleuse: { name: "S", unten: "b", breite: 2 } },
    K2: { pts: [[105, 0], [165, 0]], n: 8, art: "kanal", a: "SK.b", b: "B.a" },
    B: { pts: [[165, 0], [180, 0]], n: 1, art: "hafen", station: "B", a: "K2.b", b: null }
  },
  wasser: { SK: "u" },
  schiffe
});
/* Schiff i an Feld k seines Wegs setzen (Spitze), Heck dahinter */
const setze = (N, g, i, k, v = 0) => {
  const s = g.S[i],
    l = K.typOf(N, i).l;
  s.k = k;
  s.c = s.r[k];
  s.cells = s.r.slice(Math.max(0, k - l + 1), k + 1).reverse();
  s.v = v;
};
{
  const N = K.build(net([{ id: "F", typ: "Frachtschiff", start: "A", ziel: "B" }, { id: "K", typ: "Kontrollschiff", start: "K2:0" }]));
  const g = K.newGame(N);
  ok(K.bediene(N, g, 1, "SK", "o+").err, "Tor oben geht nicht auf, wenn das Wasser unten steht");
  ok(K.bediene(N, g, 0, "SK", "w").err, "Nur ein Kontrollschiff bedient die Schleuse");
  ok(K.bediene(N, g, 1, "SK", "w").ok && g.SS.SK.fuell === 2, "Wasser wechseln dauert 2 Runden");
  ok(K.bediene(N, g, 1, "SK", "w").ok && g.SS.SK.fuell === 0, "Wasser in der gleichen Runde wieder abwählen");
  K.bediene(N, g, 1, "SK", "w");
  let h = K.step(N, g, [null, 0]).g;
  h = K.step(N, h, [null, 0]).g;
  ok(h.SS.SK.stand === "o", "nach 2 Runden steht das Wasser oben");
  /* selbst gesteuert gegen das geschlossene Tor: hält davor, keine Strafe */
  const g2 = K.newGame(N);
  setze(N, g2, 0, 8, 2);
  const r = K.step(N, g2, [4, 0]);
  ok(r.g.S[0].c === g2.S[0].c && r.ev.some(e => e.type === "tor"), "Selbst gesteuert vor geschlossenem Tor: Schiff hält an");
  ok(K.allowed(N, g2, 0)[0] === 0, "Bremsen bis 0 geht immer");
  /* fährt selbst: wartet vor dem Tor */
  const r2 = K.step(N, g2, [null, 0]);
  ok(r2.g.S[0].c === g2.S[0].c, "Schiff, das selbst fährt, wartet vor dem geschlossenen Tor");
  /* Länge: ein Frachtschiff (3) belegt 3 Felder */
  const g3 = K.newGame(N);
  setze(N, g3, 0, 5, 2);
  ok(g3.S[0].cells.length === 3 && K.belegt(N, g3, g3.S[0].r[3]) === 2, "Frachtschiff liegt über 3 Felder");
}
{
  /* Platz: zwei Frachtschiffe (2+2) passen nicht in einen Kanal (3) */
  const N = K.build(net([{ id: "F1", typ: "Frachtschiff", start: "A", ziel: "B" }, { id: "F2", typ: "Frachtschiff", start: "K1:7", ziel: "A" }, { id: "K", typ: "Kontrollschiff", start: "K2:0" }]));
  const g = K.newGame(N);
  setze(N, g, 0, 3, 2);
  setze(N, g, 1, 0, 2);
  const r = K.step(N, g, [4, 4, 0]);
  ok(!!r.crash, "Zwei Frachtschiffe im Kanal (Breite 3): Zusammenstoss");
  const r2 = K.step(N, g, [null, null, 0]);
  ok(!r2.crash, "Selbst fahrende Schiffe warten statt zusammenzustossen");
  /* Paddelboot passt neben das Frachtschiff */
  const M = K.build(net([{ id: "F1", typ: "Frachtschiff", start: "A", ziel: "B" }, { id: "P", typ: "Paddelboot", start: "K1:7", ziel: "A" }, { id: "K", typ: "Kontrollschiff", start: "K2:0" }]));
  const h = K.newGame(M);
  setze(M, h, 0, 3, 2);
  setze(M, h, 1, 0, 2);
  ok(!K.step(M, h, [2, 2, 0]).crash, "Paddelboot (1) passt neben das Frachtschiff (2) im Kanal (3)");
}
{
  /* Kammer zu kurz: Seeschiff (Länge 4) passt nicht in eine Kammer mit 3 Feldern */
  const L = net([{ id: "C", typ: "Containerschiff", start: "A", ziel: "B" }, { id: "K", typ: "Kontrollschiff", start: "K2:0" }]);
  L.wege.SK.n = 3;
  L.wege.SK.schleuse.breite = 3;
  for (const w of ["K1", "K2"]) L.wege[w].breite = 4;
  ok(K.build(L).errors.length > 0, "Seeschiff passt nicht in eine zu kurze Kammer (Fehler im Netz)");
}
if (bad) process.exit(1);
