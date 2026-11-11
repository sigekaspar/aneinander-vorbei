/* Prüft Levels: lesbar, und mit der Breitensuche lösbar (mit Überholen, Rückwärts, Busspur).
   Aufruf: node tools/level-check.mjs strasse [Nummer …]   bzw.   node tools/level-check.mjs welt [Nummer …] */
import * as S from "../src/engine/strasse.js";
import * as W from "../src/engine/welt.js";
import { LEVELS as LS } from "../src/levels/strasse.js";
import { LEVELS as LW } from "../src/levels/welt.js";
const art = process.argv[2] || "strasse", pick = process.argv.slice(3).map(Number), budget = +(process.env.BUDGET || 2e6);
if (art === "strasse") LS.forEach((t, i) => { if (pick.length && !pick.includes(i + 1)) return; const L = S.parseLevel(t);
  if (L.errors.length) { console.log(i + 1, L.name, "FEHLER", L.errors); return; }
  const all = L.vehicles.map((v, k) => k), ov = all.filter(k => !L.vehicles[k].t.fixed), bus = all.filter(k => L.vehicles[k].t.bus && (L.buses || []).length);
  const alone = L.vehicles.map((v, k) => { const L1 = S.parseLevel(t.split("\n").filter(l => !l.startsWith("fahrzeug:") || l === t.split("\n").filter(x => x.startsWith("fahrzeug:"))[k]).join("\n")); return L1.errors.length ? "?" : S.solve(L1, 40, 2e5, [0], { rev: [0], bus: bus.length ? [0] : [] }); });
  const t0 = Date.now(); let r = S.solve(L, 45, budget), how = "ohne Überholen";
  if (r == null) { r = S.solve(L, 45, budget, ov, { rev: all, bus }); how = "mit Überholen/Rückwärts"; }
  console.log(`${i + 1} ${L.name} [${L.stufe || "?"}] ${L.vehicles.length} Fahrzeuge: ${r == null ? "NICHT gelöst" : r + " Runden"} (${how}, ${Date.now() - t0} ms); allein: ${alone.join(", ")}`); });
else LW.forEach((t, i) => { if (pick.length && !pick.includes(i + 1)) return; const Wd = W.parseWorld(t);
  if (Wd.errors.length) { console.log(i + 1, Wd.name, "FEHLER", Wd.errors); return; }
  const t0 = Date.now(); const big = Wd.vehicles.length > 4; let r = big ? "zu gross" : W.solve(Wd, 45, budget);
  if (r == null) { const all = Wd.vehicles.map((v, k) => k); r = W.solve(Wd, 45, budget, all.filter(k => !Wd.vehicles[k].t.fixed), { rev: all }); }
  console.log(`${i + 1} ${Wd.name} [${Wd.stufe || "?"}] ${Wd.vehicles.length} Fahrzeuge, ${(Wd.traffic || []).length} Verkehr: ${r == null ? "NICHT gelöst" : r} (${Date.now() - t0} ms)`); });
