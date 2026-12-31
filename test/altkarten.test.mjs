/* Karten aus dem alten Baukasten im neuen (src/landschaft/altkarten.js, altlager.js): Ränder passen, Fahrzeuge fahren, nichts geht verloren */
import assert from "node:assert";
const ls = new Map();
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: {
    getItem: k => ls.get(k) ?? null,
    setItem: (k, v) => ls.set(k, v),
    removeItem: k => ls.delete(k),
    key: i => [...ls.keys()][i],
    get length() {
      return ls.size;
    }
  }
});
const { wandle } = await import("../src/landschaft/altkarten.js"),
  Alt = await import("../src/landschaft/altlager.js"),
  { geprueft } = await import("../src/landschaft/teilen.js"),
  A = await import("../src/landschaft/ablage.js"),
  R = await import("../src/landschaft/regeln.js"),
  F = await import("../src/landschaft/fahrt.js"),
  Ev = await import("../src/landschaft/ereignis.js"),
  { istNetz, SONDER, netze } = await import("../src/landschaft/teile.js"),
  { LEVELS: STRASSE } = await import("../src/levels/strasse.js"),
  { LEVELS: WELT } = await import("../src/levels/welt.js"),
  { LEVELS: WABEN } = await import("../src/levels/waben.js"),
  { HINUEBER } = await import("../src/levels/hinueber.js"),
  { fussLevels } = await import("../src/levels/fuss-welt.js"),
  FORM = await Promise.all(
    ["bahn", "kanal", "flug"].map(async w => [
      w,
      (await import(`../src/levels/${w}-formen.js`)).FORM_LEVELS,
      (await import(`../src/engine/${w}formbau.js`)).ausLevel
    ])
  );
let zahl = 0;
function gut(art, karte) {
  const o = wandle(art, karte),
    { S } = o,
    wo = art + " " + o.name;
  assert(S, wo + ": " + o.fehlt);
  for (const [k, p] of Object.entries(S.teile)) {
    R.nachbarn(S, p.q, p.r).forEach((a, i) => {
      const b = R.kante(S.n, p.t, p.rot, i);
      assert(!a || a === b || !(istNetz(a) || istNetz(b)), `${wo} ${k}: Rand ${i} ${b} und ${a}`);
    });
    if (SONDER[p.t.x]) assert(SONDER[p.t.x].ok(netze(p.t.e), p.t.e), `${wo} ${k}: ${p.t.x}`);
    assert(!p.ev || Ev.moeglich(p).includes(p.ev.art), `${wo} ${k}: ${p.ev?.art}`);
  }
  assert.deepEqual(geprueft(S)?.teile, JSON.parse(JSON.stringify(S.teile)), wo + ": lässt sich teilen");
  const vorher = JSON.parse(JSON.stringify(S.fz));
  F.pruefeFz(S);
  assert.deepEqual(JSON.parse(JSON.stringify(S.fz)), vorher, wo + ": Fahrzeuge");
  if (S.fz.length) F.minute(S, F.lauf(S));
  zahl++;
  return o;
}
STRASSE.forEach(t => gut("strasse", t));
HINUEBER.forEach(t => assert(gut("hinueber", t).S.hin, "Hinüber bleibt Hinüber"));
WELT.slice(0, 20).forEach(t => gut("welt", t));
WABEN.forEach(t => gut("waben", t));
for (const f of ["strecke", "kachel", "waben"]) fussLevels(f).forEach(t => gut(f === "waben" ? "waben-fuss" : "fuss", t));
for (const [w, L, aus] of FORM) L.slice(0, 12).forEach(l => gut(w, aus(l)));
{
  const o = gut(
      "welt",
      `name: Klein
start: 7:30
karte: 4 2
kachel: 0 0 Dorfstrasse EW
kachel: 1 0 Dorfstrasse ESW
kachel: 2 0 Dorfstrasse EW
kachel: 3 0 Parkplatz W
kachel: 1 1 Gasse NS ausweichstelle=E
ort: Post 0 0 N
ort: Schule 2 0 S
haltestelle: Mitte 1 2 0
sperrung: 1 0 7:31 - unfall räumt=polizei
fahrzeug: Polizei | Lea | Post → Parkplatz | 7:50 | Räumt auf.
fahrzeug: Velo | Tim | Schule → Post | 7:50 |`
    ),
    T = o.S.teile;
  assert.equal(T["3,0"].t.x, "parkplatz");
  assert.equal(T["1,1"].t.x, "ausweich");
  assert.deepEqual(T["0,0"].orte, ["Post"]);
  assert.equal(Object.values(T).filter(p => p.ev?.art === "unfall").length, 1, "Unfall liegt neben der Kreuzung");
  assert.deepEqual(
    o.S.fz.map(x => [x.art, x.name, x.von, x.zu, x.text || ""]),
    [
      ["polizei", "Lea", "0,0", "3,0", "Räumt auf."],
      ["velo", "Tim", "2,0", "0,0", ""]
    ]
  );
}
assert(!wandle("bahn", { kind: "bahn", name: "Netz" }).S, "freie Netze gehen nicht");

// «Zu Fuss»: alle Leute sind in der Kopie dabei, auch mit Rollstuhl und Kinderwagen
for (const f of ["strecke", "kachel", "waben"])
  for (const t of fussLevels(f)) {
    const o = wandle(f === "waben" ? "waben-fuss" : "fuss", t);
    assert(!o.fehlt.some(x => /zu Fuss keinen Weg/.test(x)), o.name + ": " + o.fehlt.join(" / "));
  }

// Alter Speicher: jede Karte einmal, nach dem Übernehmen weg aus der Liste, nach dem Löschen wieder da
ls.set("av4-custom", JSON.stringify([WELT[0], WELT[0].replace(/^(name:.*)$/m, "$1\nkennung: abc"), WELT[1]]));
ls.set("av5-waben-meine", JSON.stringify(JSON.stringify([{ name: "W", txt: WABEN[0] }])));
ls.set("av5-flug-meine", "kaputt");
const vor = [ls.get("av4-custom"), ls.get("av5-waben-meine")],
  L = Alt.alte();
assert.deepEqual(
  L.map(x => x.art),
  ["welt", "welt", "waben"]
);
const n = Alt.uebernimm(L[0]);
assert(A.lade(n.id) && A.liste()[0].name === n.name);
assert.equal(Alt.uebernimm(L[0]).id, n.id, "nicht doppelt");
assert.equal(Alt.alte().length, 2);
A.loesche(n.id);
assert.equal(Alt.alte().length, 3);
assert.deepEqual([ls.get("av4-custom"), ls.get("av5-waben-meine")], vor, "der alte Speicher bleibt");
console.log(`Alte Karten: ${zahl} umgewandelt, alles gut`);
