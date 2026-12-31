/* Spielverlauf (src/spur.js): Ein Wechsel zu einem Level, das später am Tag beginnt, ist keine gespielte Runde. Aufruf: node test/spur.test.mjs */
import assert from "node:assert";
const ls = new Map(),
  setz = (k, value) => Object.defineProperty(globalThis, k, { configurable: true, value });
const speicher = { getItem: k => ls.get(k) ?? null, setItem: (k, v) => ls.set(k, v), removeItem: k => ls.delete(k) };
setz("localStorage", speicher);
setz("sessionStorage", speicher);
setz("navigator", { webdriver: false, onLine: false });
setz("location", { search: "", protocol: "http:", pathname: "/", hash: "" });
setz("document", { body: { classList: { contains: () => false } }, addEventListener() {} });
setz("addEventListener", () => {});
setz("matchMedia", () => ({ matches: false }));
setz("fetch", () => Promise.reject(Error("ohne Netz")));
const { SPUR } = await import("../src/spur.js");
const liste = () => JSON.parse(ls.get("av-spuren") || "[]").map(x => [x.level, x.runden, x.ergebnis]);

/* wie im Spiel: zuerst steht die Uhr, dann ist das Level bekannt */
const lade = (i, start) => (SPUR.zeit(start), SPUR.level(i, "Level " + i));
SPUR.welt("fuss");
lade(0, 450);
lade(4, 840);
lade(0, 450);
assert.deepEqual(liste(), [], "nur geblättert: kein Versuch");
SPUR.klick("go");
SPUR.zeit(451);
SPUR.zeit(452);
lade(4, 840);
assert.deepEqual(liste(), [[0, 2, "levelwechsel"]], "zwei Runden, dann gewechselt");
SPUR.zeit(841); // im Mehrspiel drückt jemand anders «Los»
SPUR.zeit(842);
lade(0, 450);
assert.deepEqual(liste().at(-1), [4, 2, "neustart"]);
console.log("Spielverlauf: alles gut");
process.exit(0);
