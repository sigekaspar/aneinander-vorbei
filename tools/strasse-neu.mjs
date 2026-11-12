/* Setzt die Fristen der Strassen-Levels und schreibt src/levels/strasse.js.
   Frist = Ankunft in einer gefundenen gemeinsamen Lösung + Reserve. So ist jedes Level sicher lösbar.
   Aufruf: node tools/strasse-neu.mjs [Nummer …] */
import fs from "fs";
import * as S from "../src/engine/strasse.js";
import { beam } from "./beam.mjs";
import { ROH, VORLAGE } from "./strasse-roh.mjs";
const hm = t => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
const pick = process.argv.slice(2).map(Number);
const CACHE = new URL("./strasse-fristen.json", import.meta.url); let cache = {}; try { cache = JSON.parse(fs.readFileSync(CACHE)); } catch (e) { /* */ }
const K = +(process.env.K || 80), SAMP = +(process.env.SAMP || 150);
export function arrivals(txt, path) {
  const L = S.parseLevel(txt); let st = S.newStates(L); const at = L.vehicles.map(() => null);
  path.forEach((mv, r) => { const sp = mv.map(m => parseInt(m)), lp = mv.map(m => /L$/.test(m) ? 1 : /B$/.test(m) ? -1 : 0);
    const res = S.simulate(L, st, sp, 4, r, lp); st = S.applyMove(L, st, sp, res.x1, lp, r); st.forEach((s, i) => { if (s.arrived && at[i] == null) at[i] = r + 1; }); });
  return at;
}
const out = []; let bad = 0;
for (const [i, { txt, reserve }] of ROH.entries()) {
  const base0 = txt.replace(/FRIST/g, "");
  if ((pick.length && !pick.includes(i + 1)) || (cache[i] && cache[i].base === base0 && !process.env.NEU)) { const c = cache[i]; out.push(c && c.base === base0 ? c.fin : base0); if (!c || c.base !== base0) { console.log(i + 1, "noch ohne Fristen"); bad++; } continue; }
  const base = txt.replace(/FRIST/g, ""), L = S.parseLevel(base);
  if (L.errors.length) { console.log(i + 1, L.name, "FEHLER", L.errors); bad++; out.push(base); continue; }
  const t0 = Date.now(); let b = null;
  for (const seed of [1, 2, 3]) { b = beam("strasse", base, K, 45, SAMP, seed); if (b.rounds) break; }
  if (!b.rounds) { console.log(i + 1, L.name, "NICHT lösbar"); bad++; out.push(base); continue; }
  const at = arrivals(base, b.path); let k = 0;
  const fin = txt.replace(/FRIST/g, () => hm(L.start + at[k++] + reserve));
  const chk = beam("strasse", fin, K, 45, SAMP, 1);
  console.log(`${i + 1} ${L.name} [${L.stufe}] ${L.vehicles.length} Fz: gelöst in ${b.rounds} R, Ankunft ${at.join(" ")}, Reserve ${reserve} · Probe ${chk.rounds || "NICHT"} (${Date.now() - t0} ms)`);
  if (!chk.rounds) bad++; else { let c2 = {}; try { c2 = JSON.parse(fs.readFileSync(CACHE)); } catch (e) { /* */ } cache = Object.assign(c2, { [i]: { base: base0, fin } }); fs.writeFileSync(CACHE, JSON.stringify(cache, null, 1)); }
  out.push(fin);
}
fs.writeFileSync(new URL("../src/levels/strasse.js", import.meta.url), `/* Die 20 Strassen-Levels – erzeugt mit tools/strasse-neu.mjs aus tools/strasse-roh.mjs. Fristen nicht von Hand ändern. */\nconst LEVELS=[\n${out.map(t => "`" + t.replace(/`/g, "'") + "`").join(",\n")}];\nconst CUSTOM_TEMPLATE=\`${VORLAGE}\`;\nexport {LEVELS,CUSTOM_TEMPLATE};\n`);
console.log(bad ? bad + " Probleme" : "src/levels/strasse.js geschrieben");
