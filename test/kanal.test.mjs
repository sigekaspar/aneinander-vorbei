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
  /* Wasser wechseln lässt sich in der gleichen Runde abwählen, später nicht mehr */
  const gw = K.newGame(N);
  ok(K.bediene(N, gw, 1, "SK", "w").ok && K.bediene(N, gw, 1, "SK", "w").ev === "stopp" && gw.SS.SK.fuell === 0, "Wasser wechseln in der gleichen Runde wieder abwählen");
  K.bediene(N, gw, 1, "SK", "w");
  const gw2 = K.step(N, gw, [null, 0]).g;
  ok(K.bediene(N, gw2, 1, "SK", "w").err, "Nach «Los» läuft das Wasser weiter");
  /* selbst gesteuert gegen das geschlossene Tor: bremst, keine Strafminuten */
  const g2 = K.newGame(N);
  const last = N.routes[0].indexOf(N.SL.SK.cell) - 1;
  g2.S[0].c = N.routes[0][last];
  g2.S[0].k = last;
  g2.S[0].v = 1;
  const r = K.step(N, g2, [1, 0]);
  ok(r.ev.some(e => e.type === "not" && e.why === "tor") && r.g.S[0].zw === 0 && r.g.notstopp === 1, "Selbst gesteuert an geschlossenes Tor: bremst ohne Strafminuten");
  ok(K.allowed(N, { ...r.g, S: r.g.S.map((x, j) => (j ? x : { ...x, v: 6 })) }, 0).includes(0), "Bremsen bis 0 geht immer");
  /* fährt selbst: wartet vor dem Tor ohne Notstopp */
  const r2 = K.step(N, g2, [null, 0]);
  ok(!r2.ev.some(e => e.type === "not") && r2.g.S[0].c === g2.S[0].c, "Schiff, das selbst fährt, wartet vor dem geschlossenen Tor");
}
{
  /* Platz: zwei Frachtschiffe (2+2) passen nicht in einen Kanal (3) */
  const N = K.build(net([{ id: "F1", typ: "Frachtschiff", start: "A", ziel: "B" }, { id: "F2", typ: "Frachtschiff", start: "K1:3", ziel: "A" }, { id: "K", typ: "Kontrollschiff", start: "K2:0" }]));
  const g = K.newGame(N);
  g.S[0].c = N.routes[0][7];
  g.S[0].k = 7;
  g.S[0].v = 1;
  g.S[1].v = 1;
  const r = K.step(N, g, [1, 1, 0]);
  ok(!!r.crash, "Zwei Frachtschiffe im Kanal (Breite 3): Zusammenstoss");
  const r2 = K.step(N, g, [null, null, 0]);
  ok(!r2.crash, "Selbst fahrende Schiffe warten statt zusammenzustossen");
  /* Paddelboot passt neben das Frachtschiff */
  const M = K.build(net([{ id: "F1", typ: "Frachtschiff", start: "A", ziel: "B" }, { id: "P", typ: "Paddelboot", start: "K1:3", ziel: "A" }, { id: "K", typ: "Kontrollschiff", start: "K2:0" }]));
  const h = K.newGame(M);
  h.S[0].c = M.routes[0][7];
  h.S[0].k = 7;
  h.S[0].v = 1;
  h.S[1].v = 1;
  ok(!K.step(M, h, [1, 1, 0]).crash, "Paddelboot (1) passt neben das Frachtschiff (2) im Kanal (3)");
}
{
  /* Zwillingsschleuse: das Schiff fährt in die Kammer, deren Tor auf seiner Seite offen ist – egal ob bergauf oder bergab */
  const Z = K.build({
    wege: {
      A: { pts: [[0, 0], [15, 0]], n: 1, art: "hafen", station: "A", a: null, b: "V1.a" },
      V1: { pts: [[15, 0], [45, 0]], n: 2, art: "vorhafen", a: "A.b", b: "S1.a" },
      S1: { pts: [[45, -5], [60, -5]], n: 1, art: "kammer", a: "V1.b", b: "V2.a", schleuse: { name: "S 1", unten: "a", breite: 2 } },
      S2: { pts: [[45, 5], [60, 5]], n: 1, art: "kammer", a: "V1.b", b: "V2.a", schleuse: { name: "S 2", unten: "a", breite: 2 } },
      V2: { pts: [[60, 0], [90, 0]], n: 2, art: "vorhafen", a: "S1.b", b: "B.a" },
      B: { pts: [[90, 0], [105, 0]], n: 1, art: "hafen", station: "B", a: "V2.b", b: null }
    },
    wasser: { S1: "u", S2: "u" },
    schiffe: [{ id: "F", typ: "Frachtschiff", start: "A", ziel: "B" }, { id: "K", typ: "Kontrollschiff", start: "V1:2" }]
  });
  const g = K.newGame(Z);
  ok(Z.routes[0].includes(Z.SL.S1.cell), "Fester Weg bergauf: Kammer 1");
  ok(K.bediene(Z, g, 1, "S2", "u+").ok, "Kammer 2 einzeln bedienen");
  let x = g;
  for (let k = 0; k < 6 && !Z.cells[x.S[0].c].kammer; k++) x = K.step(Z, x, [null, 0]).g;
  ok(x.S[0].c === Z.SL.S2.cell, "Bergauf in Kammer 2, weil dort das Tor offen ist");
}
if (bad) process.exit(1);
