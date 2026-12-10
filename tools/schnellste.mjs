/* Schnellster Weg für die Strassen-Welten (Normal, Kachel, Wabe): sucht pro Level eine möglichst schnelle gemeinsame Lösung
   und schreibt sie nach src/levels/schnellste.js. Das Spiel erklärt damit am Schluss, wie es am schnellsten gegangen wäre.
   Aufruf: node tools/schnellste.mjs [strasse|welt|waben] [Teil des Levelnamens]
   Kachel und Wabe: mit grauem Verkehr («an») und ohne («aus»). Zwischenstand in tools/schnellste.json (pro Text-Kennung). */
import fs from "fs";
process.env.BIS = process.env.BIS || "90000";
import * as S from "../src/engine/strasse.js";
import * as WELT from "../src/engine/welt.js";
import * as WABE from "../src/engine/wabe.js";
import { strahl } from "../src/engine/waben-loeser.js";
import { beam } from "./beam.mjs";
import { LEVELS as LS } from "../src/levels/strasse.js";
import { LERN_STRASSE, LERN_WELT } from "../src/levels/lernpfad.js";
import { HINUEBER } from "../src/levels/hinueber.js";
import { LEVELS as LW } from "../src/levels/welt.js";
import { LEVELS as LB } from "../src/levels/waben.js";
import { kennung } from "../src/schnellster.js";
import { AUSWAHL, textWahl } from "../src/levels/auswahl.js";
/* zuerst die Levels, die das Spiel zeigt (src/levels/auswahl.js), dann die übrigen */
const gezeigt = new Set([...AUSWAHL.strasse, ...AUSWAHL.hinueber, ...AUSWAHL.welt, ...AUSWAHL.waben]);

const nur = process.argv[2] || "",
  filter = process.argv[3] || "";
/* je Welt eine Zwischendatei, damit die drei parallel rechnen können */
const ARTEN = ["strasse", "welt", "waben"];
const cacheUrl = a => new URL(`./schnellste-${a}.json`, import.meta.url);
const lies = a => {
  try {
    return JSON.parse(fs.readFileSync(cacheUrl(a)));
  } catch (e) {
    return {};
  }
};
const caches = Object.fromEntries(ARTEN.map(a => [a, lies(a)]));
const merke = a => fs.writeFileSync(cacheUrl(a), JSON.stringify(caches[a]));

/* Strasse: Strahlsuche mit mehreren Startwerten, die mit der kleinsten Summe der Ankunftszeiten gewinnt */
function strasseAnkunft(L, path) {
  let st = S.newStates(L);
  const at = L.vehicles.map(() => null);
  path.forEach((mv, r) => {
    const sp = mv.map(m => parseInt(m)),
      lp = mv.map(m => (/L$/.test(m) ? 1 : /B$/.test(m) ? -1 : 0));
    const res = S.simulate(L, st, sp, 4, r, lp);
    st = S.applyMove(L, st, sp, res.x1, lp, r);
    st.forEach((s, i) => {
      if (s.arrived && at[i] == null) at[i] = r + 1;
    });
  });
  return at;
}
function loeseStrasse(txt) {
  const L = S.parseLevel(txt);
  if (L.errors.length) return null;
  let best = null;
  for (const [K, seed] of [
    [80, 1],
    [80, 2]
  ]) {
    const b = beam("strasse", txt, K, 45, 150, seed);
    if (!b.rounds) continue;
    const sum = strasseAnkunft(L, b.path).reduce((a, x) => a + (x || 99), 0);
    if (!best || sum < best.sum) best = { sum, p: b.path };
  }
  return best && { p: best.p };
}
/* Kachel/Wabe: Strahlsuche (src/engine/waben-loeser.js), ohne Frist-Druck: zuerst mit Frist, sonst ohne */
function loeseWelt(E, txt, mitV) {
  const L = E.parseWorld(txt);
  if (L.errors.length) return null;
  if (E === WABE) L.regelB = true;
  if (!mitV) L.traffic = [];
  let best = null;
  for (const seed of [1, 2]) {
    let b = strahl(L, E.newStates(L), 0, { E, K: 40, maxR: 60, samp: 600, seed, bis: +process.env.BIS });
    if (!b.rounds) b = strahl(L, E.newStates(L), 0, { E, K: 40, maxR: 60, samp: 600, seed, frist: false, bis: +process.env.BIS });
    if (!b.rounds) continue;
    if (!best || b.rounds < best.rounds) best = b;
  }
  return best && { p: best.path.map(x => [x.sp, x.lp]) };
}

const aufgaben = [];
if (!nur || nur === "strasse") LERN_STRASSE.concat(LS, HINUEBER).forEach(t => aufgaben.push(["strasse", t, false]));
if (!nur || nur === "welt") LERN_WELT.concat(LW).forEach(t => aufgaben.push(["welt", t, true], ["welt", t, false]));
if (!nur || nur === "waben") LB.forEach(t => aufgaben.push(["waben", t, true], ["waben", t, false]));

aufgaben.sort((a, b) => {
  const n = t => (t.match(/^name:\s*(.*)$/m) || [])[1];
  return (gezeigt.has(n(a[1])) ? 0 : 1) - (gezeigt.has(n(b[1])) ? 0 : 1);
});
for (const [art, txt, mitV] of aufgaben) {
  const name = (txt.match(/^name:\s*(.*)$/m) || [])[1] || "?";
  if (filter && !name.includes(filter)) continue;
  const key = art + "|" + kennung(txt) + (mitV ? "|v" : "");
  if (caches[art][key] !== undefined && !process.env.NEU && !(process.env.NOCHMAL && caches[art][key] === null)) continue;
  if (process.env.NUR_GEZEIGT && !gezeigt.has(name)) continue;
  if (mitV) {
    const L = (art === "welt" ? WELT : WABE).parseWorld(txt);
    if (!(L.traffic || []).length) continue; /* ohne Verkehr gleich wie «aus» */
  }
  const t0 = Date.now();
  const r = art === "strasse" ? loeseStrasse(txt) : loeseWelt(art === "welt" ? WELT : WABE, txt, mitV);
  console.log(`${art} ${name}${mitV ? " (mit Verkehr)" : ""}: ${r ? r.p.length + " Runden" : "keine Lösung"} (${Math.round((Date.now() - t0) / 100) / 10} s)`);
  caches[art][key] = r ? r.p : null;
  merke(art);
}
/* Datei fürs Spiel: nur was zu den heutigen Levels passt */
const out = {};
for (const [art, txt, mitV] of [
  ...LERN_STRASSE.concat(LS, HINUEBER).map(t => ["strasse", t, false]),
  ...LERN_WELT.concat(LW).flatMap(t => [
    ["welt", t, true],
    ["welt", t, false]
  ]),
  ...LB.flatMap(t => [
    ["waben", t, true],
    ["waben", t, false]
  ])
]) {
  const key = art + "|" + kennung(txt) + (mitV ? "|v" : "");
  const c = lies(art)[key];
  if (c) out[key] = c;
}
/* Die Kachelwelt nummeriert die gezeigten Levels neu («Seebach 5» → «Seebach 2»): auch unter diesem Text ablegen */
textWahl(LERN_WELT.concat(LW), "welt").forEach((t, k) => {
  const t2 = t.replace(/^name: Seebach \d+:/m, `name: Seebach ${k + 1}:`);
  for (const v of ["", "|v"]) {
    const c = lies("welt")["welt|" + kennung(t) + v];
    if (c) out["welt|" + kennung(t2) + v] = c;
  }
});
fs.writeFileSync(
  new URL("../src/levels/schnellste.js", import.meta.url),
  `/* Erzeugt von tools/schnellste.mjs – nicht von Hand ändern. Schlüssel: Welt|Kennung des Leveltexts(|v = mit grauem Verkehr) */\nexport default ${JSON.stringify(out)};\n`
);
console.log(Object.keys(out).length + " Lösungen in src/levels/schnellste.js");
