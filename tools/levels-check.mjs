/* Prüft alle eingebauten Levels (läuft bei jedem Bau):
   1. keine Fehler im Leveltext
   2. jedes Fahrzeug schafft seine Frist, wenn es allein unterwegs ist
   3. zusammen lösbar: aus tools/fristen-check.json, sonst kurz nachrechnen (Löser mit Zeitlimit)
   Fehler bei 1 und 2 brechen den Bau ab. Bei 3 gibt es nur eine Warnung, wenn die Zeit nicht reicht. */
import fs from "fs";
import * as S from "../src/engine/strasse.js";
import * as W from "../src/engine/welt.js";
import { LEVELS as LS } from "../src/levels/strasse.js";
import { LEVELS as LW } from "../src/levels/welt.js";
import { HINUEBER } from "../src/levels/hinueber.js";
import { LERN_STRASSE, LERN_WELT } from "../src/levels/lernpfad.js";
import { AUFTRAG_TEXT } from "../src/engine/auftrag.js";
import * as Bn from "../src/engine/bahn.js";
import { LEVELS as LB, levelOf as bahnLevel, levelKey as bahnKey } from "../src/levels/bahn.js";
import BLOES from "../src/levels/bahn-loesungen.js";
import * as Kn from "../src/engine/kanal.js";
import { LEVELS as LK, levelOf as kanalLevel, levelKey as kanalKey } from "../src/levels/kanal.js";
import KLOES from "../src/levels/kanal-loesungen.js";
import * as Fl from "../src/engine/flug.js";
import { LEVELS as LF, levelOf as flugLevel, levelKey as flugKey } from "../src/levels/flug.js";
import FLOES from "../src/levels/flug-loesungen.js";

/* Von Hand nachgewiesen (Lösung ohne Fristen gerechnet, alle Ankunftszeiten liegen vor den Fristen; tools/fristen-frei.mjs, 14.11.2026; Seebach 6 nach dem Umbau der Orte am 15.11.2026 neu nachgewiesen: alle vor der Frist) */
const BEWIESEN = { "Seebach 6: Steinschlag": 1, "Seebach 7: Der dunkle Tunnel": 1, "Seebach 13: Pizza Express": 1, "Seebach 16: Es brennt im Werkhof": 1,
  /* 16.12.2026: Lösung mit Zufalls-Gierigsuche (alle 2 Min. vor der Frist) */ "Alle Welten 1: Hafenbach": 1,
  /* 17.12.2026 (ganze Karte 22 × 15): LV=1 SEED=41 MAXR=110 node tools/alle-welten-suche.mjs 90 → alle 20 vor der Frist */ "Alle Welten 2: Hafenstadt": 1,
  /* 17.12.2026: LV=2 SEED=5 MAXR=80 node tools/alle-welten-suche.mjs 100 → alle 11 vor der Frist */ "Alle Welten 3: Seeflug": 1,
  /* 17.12.2026: LV=3 SEED=9 MAXR=130 MAXD=30 node tools/alle-welten-suche.mjs 30 → alle 26 vor der Frist (mit Container und Frau Globus) */ "Alle Welten 4: Weltreise": 1,
  /* 25.12.2026: LEVEL=real SEED=22 MAXR=170 MAXD=20 node tools/alle-welten-suche.mjs 40 → alle 22 vor der Frist */ "Reale Welt 1: Bern – Interlaken – Brig": 1,
  /* 25.12.2026: LEVEL=real LV=1 GATE=1 SEED=31 MAXR=170 MAXD=16 node tools/alle-welten-suche.mjs 40 → alle 22 vor der Frist */ "Reale Welt 2: Bern – Interlaken – Brig in Waben": 1,
  /* 26.12.2026: LEVEL=real LV=2 GATE=1 SEED=57 MAXR=170 MAXD=8 node tools/alle-welten-suche.mjs 9 → alle 18 vor der Frist */ "Reale Welt 3: Thun und Steffisburg": 1,
  /* 26.12.2026: LEVEL=real LV=3 SEED=31 MAXR=160 MAXD=8 node tools/alle-welten-suche.mjs 6 → alle 18 vor der Frist */ "Reale Welt 4: Thun Altstadt und Bahnhof": 1 };
let cache = {}; try { cache = JSON.parse(fs.readFileSync(new URL("./fristen-check.json", import.meta.url))); } catch (e) { /* kein Zwischenstand */ }
const NPCV = 2; /* Verkehr mit Wegwahl: Zwischenstand gilt nur, wenn mit dieser Version gerechnet */
const SEK = +(process.env.SEK || 8), bad = [], warn = []; let ok = 0;
const name = t => (t.match(/^name:\s*(.*)$/m) || [, "?"])[1];
function solo(E, parse, txt, i) { let n = -1; const t = txt.split("\n").filter(l => { if (/^sperrung\s*:/.test(l) && /räumt=/.test(l)) return false; return !/^fahrzeug\s*:/.test(l) || ++n === i; }).join("\n");
  const P = parse(t); if (P.errors.length || !P.vehicles.length) return "?"; return E.solve(P, 60, 4e5, [0], { rev: [0], bus: [0], until: performance.now() + 3000 }); }
function check(art, txt) {
  const E = art === "strasse" ? S : W, parse = art === "strasse" ? S.parseLevel : W.parseWorld, P = parse(txt), nm = name(txt);
  if (P.errors.length) { bad.push(`${art} «${nm}»: ${P.errors[0]}`); return; }
  // 2. allein
  P.vehicles.forEach((v, i) => { if (v.deadline == null) return; if (P.vehicles.length === 1) return;
    /* Züge, Schiffe, Flugzeuge mit Weichen/Schleusen/Tower: der Löser drückt keine Anlagen-Knöpfe – im Level BEWIESEN nachgewiesen */
    if (v.netz && BEWIESEN[nm]) return; const blau = ["polizei", "ambulanz", "feuerwehr"].includes(v.key);
    const keep = blau ? txt : txt; const r = solo(E, parse, keep, i); if (r === null) bad.push(`${art} «${nm}»: ${v.person} schafft die Frist allein nicht`); });
  // 3. zusammen
  const c = !process.env.NOCACHE && cache[art] && cache[art][nm]; if (c && c.txt === txt && c.rounds && !(art === "welt" && P.traffic && P.traffic.length && c.npc !== NPCV)) { ok++; return; }
  const r = E.solve(P, 60, 3e6, [], { until: performance.now() + SEK * 1000 });
  if (r != null) { ok++; return; }
  if (art === "strasse" && P.vehicles.length <= 3 && S.solve(P, 60, 3e6, P.vehicles.map((v, i) => i), { until: performance.now() + SEK * 1000 }) != null) { ok++; return; } // mit Überholen
  if (BEWIESEN[nm]) { ok++; return; }
  if (art === "strasse" && P.art === "hinueber" && greedy(P)) { ok++; return; }
  warn.push(`${art} «${nm}»: zusammen in ${SEK} s nicht nachgerechnet (${r === null ? "keine Lösung gefunden" : "Zeit reicht nicht"})`);
}
/* «Hinüber»: zuerst alle von links, dann alle von rechts – geht das? */
function greedy(L) { let st = S.newStates(L), r = 0; for (const act of [1, -1]) { while (r < 120 && L.vehicles.some((v, i) => v.dir === act && !st[i].arrived && !st[i].gone)) {
    const sp = L.vehicles.map(() => 0), lp = sp.map(() => 0), ord = L.vehicles.map((v, i) => i).filter(i => L.vehicles[i].dir === act && !st[i].gone).sort((a, b) => act * (st[b].x - st[a].x));
    for (const i of ord) { const al = S.allowed(L, L.vehicles[i], st[i], true).list.filter(s => s >= 0).sort((a, b) => b - a); for (const s of al) { sp[i] = s; if (!S.simulate(L, st, sp, 4, r, lp).fail) break; sp[i] = 0; } }
    const res = S.simulate(L, st, sp, 4, r, lp); if (res.fail) return false; st = S.applyMove(L, st, sp, res.x1, lp, r); r++; } }
  return st.every(s => s.arrived || s.gone); }

LERN_STRASSE.concat(LS, HINUEBER).forEach(t => check("strasse", t));
LERN_WELT.concat(LW).forEach(t => check("welt", t));
{ const P = W.parseWorld(AUFTRAG_TEXT); if (P.errors.length) bad.push(`Aufträge: ${P.errors[0]}`); }
/* Bahnwelt: Netz ohne Fehler, jeder Zug allein bis zur Wunschzeit, Musterlösung nachspielen (alle bis zur Wunschzeit) */
LB.forEach((lv, i) => {
  const L = bahnLevel(i), N = Bn.build(L), nm = `bahn «${lv.name}»`;
  if (N.errors.length) { bad.push(`${nm}: ${N.errors[0]}`); return; }
  const sol = BLOES[lv.name];
  if (!sol || sol.key !== bahnKey(i)) { bad.push(`${nm}: keine aktuelle Musterlösung (node tools/bahn-loesen.mjs ${i + 1})`); return; }
  L.trains.forEach((t, k) => { const a = Bn.allein(N, k); if (a == null || a > t.wunsch) bad.push(`${nm}: ${t.id} schafft die Wunschzeit allein nicht`); });
  const r = Bn.nachspielen(N, sol.replay);
  if (r.error) bad.push(`${nm}: Musterlösung geht nicht (${r.error})`);
  else if (r.arr.some((a, k) => a > L.trains[k].wunsch)) bad.push(`${nm}: Musterlösung zu spät`);
  else ok++;
});
/* Kanalwelt: Netz ohne Fehler, Musterlösung nachspielen (alle bis zur Wunschzeit) */
LK.forEach((lv, i) => {
  const L = kanalLevel(i), N = Kn.build(L), nm = `kanal «${lv.name}»`;
  if (N.errors.length) { bad.push(`${nm}: ${N.errors[0]}`); return; }
  const sol = KLOES[lv.name];
  if (!sol || sol.key !== kanalKey(i)) { bad.push(`${nm}: keine aktuelle Musterlösung (node tools/kanal-loesen.mjs ${i + 1})`); return; }
  const r = Kn.nachspielen(N, sol.replay);
  if (r.error) bad.push(`${nm}: Musterlösung geht nicht (${r.error})`);
  else if (r.arr.some((a, k) => !Kn.TYP[L.schiffe[k].typ].ks && a > L.schiffe[k].wunsch)) bad.push(`${nm}: Musterlösung zu spät`);
  else ok++;
});
/* Flugwelt: Netz ohne Fehler, Musterlösung nachspielen (alle bis zur Wunschzeit), jedes Flugzeug allein schaffbar */
LF.forEach((lv, i) => {
  const L = flugLevel(i), N = Fl.build(L), nm = `flug «${lv.name}»`;
  if (N.errors.length) { bad.push(`${nm}: ${N.errors[0]}`); return; }
  const sol = FLOES[lv.name];
  if (!sol || sol.key !== flugKey(i)) { bad.push(`${nm}: keine aktuelle Musterlösung (node tools/flug-loesen.mjs ${i + 1})`); return; }
  L.flugzeuge.forEach((f, k) => { const a = Fl.allein(N, k); if (a == null || a > f.wunsch) bad.push(`${nm}: ${f.id} schafft die Wunschzeit allein nicht`); });
  const r = Fl.nachspielen(N, sol.replay);
  if (r.error) bad.push(`${nm}: Musterlösung geht nicht (${r.error})`);
  else if (r.arr.some((a, k) => a > L.flugzeuge[k].wunsch)) bad.push(`${nm}: Musterlösung zu spät`);
  else ok++;
});
console.log(`Levels geprüft: ${ok} sicher lösbar, ${warn.length} Warnungen, ${bad.length} Fehler.`);
warn.forEach(w => console.log("  Warnung:", w)); bad.forEach(b => console.log("  FEHLER:", b));
if (bad.length) process.exit(1);
