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
/* kleines Netz: Hafen A – Kanal – Schleuse – Kanal – Hafen B */
const net = schiffe => ({
  wege: {
    A: { pts: [[0, 0], [15, 0]], n: 1, art: "hafen", station: "A", a: null, b: "K1.a" },
    K1: { pts: [[15, 0], [75, 0]], n: 4, art: "kanal", a: "A.b", b: "SK.a" },
    SK: { pts: [[75, 0], [90, 0]], n: 1, art: "kammer", a: "K1.b", b: "K2.a", schleuse: { name: "S", unten: "b", breite: 2 } },
    K2: { pts: [[90, 0], [150, 0]], n: 4, art: "kanal", a: "SK.b", b: "B.a" },
    B: { pts: [[150, 0], [165, 0]], n: 1, art: "hafen", station: "B", a: "K2.b", b: null }
  },
  wasser: { SK: "u" },
  schiffe
});
{
  const N = K.build(net([{ id: "F", typ: "Frachtschiff", start: "A", ziel: "B" }, { id: "K", typ: "Kontrollschiff", start: "K2:0" }]));
  const g = K.newGame(N);
  ok(K.bediene(N, g, 1, "SK", "o+").err, "Tor oben geht nicht auf, wenn das Wasser unten steht");
  ok(K.bediene(N, g, 0, "SK", "w").err, "Nur ein Kontrollschiff bedient die Schleuse");
  ok(K.bediene(N, g, 1, "SK", "w").ok && g.SS.SK.fuell === 2, "Wasser wechseln dauert 2 Runden");
  let h = K.step(N, g, [null, 0]).g;
  h = K.step(N, h, [null, 0]).g;
  ok(h.SS.SK.stand === "o", "nach 2 Runden steht das Wasser oben");
  /* selbst gesteuert gegen das geschlossene Tor: Notstopp */
  const g2 = K.newGame(N);
  g2.S[0].c = N.routes[0][4];
  g2.S[0].k = 4;
  g2.S[0].v = 1;
  const r = K.step(N, g2, [1, 0]);
  ok(r.ev.some(e => e.type === "not" && e.why === "tor") && r.g.S[0].zw > 0, "Selbst gesteuert an geschlossenes Tor: Notstopp");
  /* fährt selbst: wartet vor dem Tor ohne Notstopp */
  const r2 = K.step(N, g2, [null, 0]);
  ok(!r2.ev.some(e => e.type === "not") && r2.g.S[0].c === g2.S[0].c, "Schiff, das selbst fährt, wartet vor dem geschlossenen Tor");
}
{
  /* Platz: zwei Frachtschiffe (2+2) passen nicht in einen Kanal (3) */
  const N = K.build(net([{ id: "F1", typ: "Frachtschiff", start: "A", ziel: "B" }, { id: "F2", typ: "Frachtschiff", start: "K1:3", ziel: "A" }, { id: "K", typ: "Kontrollschiff", start: "K2:0" }]));
  const g = K.newGame(N);
  g.S[0].c = N.routes[0][2];
  g.S[0].k = 2;
  g.S[0].v = 1;
  const r = K.step(N, g, [1, 1, 0]);
  ok(!!r.crash, "Zwei Frachtschiffe im Kanal (Breite 3): Zusammenstoss");
  const r2 = K.step(N, g, [null, null, 0]);
  ok(!r2.crash, "Selbst fahrende Schiffe warten statt zusammenzustossen");
  /* Paddelboot passt neben das Frachtschiff */
  const M = K.build(net([{ id: "F1", typ: "Frachtschiff", start: "A", ziel: "B" }, { id: "P", typ: "Paddelboot", start: "K1:3", ziel: "A" }, { id: "K", typ: "Kontrollschiff", start: "K2:0" }]));
  const h = K.newGame(M);
  h.S[0].c = M.routes[0][2];
  h.S[0].k = 2;
  h.S[0].v = 1;
  ok(!K.step(M, h, [1, 1, 0]).crash, "Paddelboot (1) passt neben das Frachtschiff (2) im Kanal (3)");
}
if (bad) process.exit(1);
