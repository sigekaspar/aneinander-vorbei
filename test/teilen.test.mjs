/* Karten aus dem neuen Baukasten teilen (src/landschaft/teilen.js): gehen heil hin und zurück, Kaputtes und Fremdes kommt nicht hinein */
import assert from "node:assert";
const ls = new Map();
globalThis.localStorage = { getItem: k => ls.get(k) ?? null, setItem: (k, v) => ls.set(k, v), removeItem: k => ls.delete(k) };
const T = await import("../src/landschaft/teilen.js"),
  { BEISPIEL } = await import("../src/landschaft/beispiel.js"),
  { trennen, zusammensetzen } = await import("../src/bildspeicher.js"),
  kopie = x => JSON.parse(JSON.stringify(x));
let n = 0;
for (const [form, S] of Object.entries(BEISPIEL)) {
  const bild = { abc1: { u: "data:image/png;base64,QUJD", v: 90 } },
    text = T.alsText(S, "Mein  Dorf\nname: x", bild),
    o = T.ausText(text);
  assert.equal(o.name, "Mein Dorf name: x");
  assert.deepEqual(o.S.teile, kopie(S).teile, form);
  assert.equal(o.S.fz?.length || 0, S.fz?.length || 0, form + " Fahrzeuge");
  assert.equal(o.S.leute?.length || 0, S.leute?.length || 0, form + " Leute");
  assert.deepEqual(o.bilder, bild);
  assert.ok(text.length < T.HOECHST);
  // Zeichnungen gehen getrennt in die Sammlung und kommen wieder zusammen
  const g = trennen(text);
  assert.equal(g.bilder.length, 1);
  assert.ok(!g.text.includes("data:image"));
  assert.equal(await zusammensetzen(g.text), text);
  // Umbenennen in der Verwaltung ändert nur die erste Zeile
  assert.equal(T.ausText(text.replace(/^name:.*$/m, "name: Neu")).name, "Neu");
  const kaputt = [
    S => (S.n = 5),
    S => (S.teile = {}),
    S => (S.teile["99,99"] = Object.values(S.teile)[0]),
    S => (Object.values(S.teile)[0].rot = 9),
    S => (Object.values(S.teile)[0].t.e[0] = "constructor"),
    S => (Object.values(S.teile)[0].t.e = "qqqq"),
    S => (Object.values(S.teile)[0].t.x = "toString"),
    S => (Object.values(S.teile)[0].t = null),
    S => (S.fz = "viele"),
    S => (S.fz = [null])
  ];
  for (const f of kaputt) {
    const K = kopie(S);
    f(K);
    assert.equal(T.geprueft(K), null, form + " " + f);
    n++;
  }
  // Ränder, die nicht zusammenpassen
  const K = kopie(S),
    P = Object.values(K.teile);
  assert.ok(P.length > 1);
  P[0].t.e = P[0].t.e.map(() => "g");
  P[1].t.e = P[1].t.e.map(() => "f");
  assert.equal(T.geprueft(K), null);
}
assert.equal(T.ausText("name: x\nlandschaft: {kaputt"), null);
assert.equal(T.ausText(""), null);
T.merke("nr1", { id: "a", eigen: 1, text: "t" });
T.merke("nr2", { id: "b", zeit: "z" });
assert.equal(T.nummer("a"), "nr1");
assert.equal(T.nummer("b"), undefined);
T.vergiss("nr1");
assert.equal(T.nummer("a"), undefined);
console.log(`Teilen: ${n} kaputte Karten abgewiesen, alles gut`);
