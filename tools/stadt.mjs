/* Kampagne «Seebach»: setzt die Fristen und schreibt src/levels/stadt.js.
   Frist = Start + Zeit, die das Fahrzeug allein braucht + Reserve (je nach Stufe, mehr bei vielen Fahrzeugen).
   Aufruf: python3 tools/stadt.py && node tools/stadt.mjs          (PRUEFEN=1: danach jedes Level mit der Strahlsuche lösen) */
import fs from "fs";
import * as W from "../src/engine/welt.js";
import { beam } from "./beam.mjs";
const R = JSON.parse(fs.readFileSync(new URL("./stadt-roh.json", import.meta.url)));
const hm = t => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
const CACHE = new URL("./stadt-fristen.json", import.meta.url); let cache = {}; try { cache = JSON.parse(fs.readFileSync(CACHE)); } catch (e) { /* */ }
const out = []; let bad = 0;
R.texte.forEach((txt, i) => {
  const L0 = W.parseWorld(txt); if (L0.errors.length) { console.log(i + 1, "FEHLER", L0.errors); bad++; out.push(txt); return; }
  const lines = txt.split("\n"), veh = lines.filter(l => l.startsWith("fahrzeug:"));
  const rest = lines.filter(l => !l.startsWith("fahrzeug:") && !l.startsWith("verkehr:"));
  const blauIdx = L0.blocks.some(b => b.need) ? L0.vehicles.findIndex(v => L0.blocks.some(b => b.need === v.key)) : -1;
  if (cache[txt] && !process.env.NEU) { out.push(cache[txt].fin); console.log(`${i + 1} ${L0.name}: aus Zwischenstand${cache[txt].ok ? " (gelöst)" : " (NICHT gelöst)"}`); if (!cache[txt].ok) bad++; return; }
  const alone = veh.map((v, k) => {
    const keep = k === blauIdx ? rest : rest.filter(l => !(l.startsWith("sperrung:") && /räumt=/.test(l)));
    const b = beam("welt", keep.concat([v]).join("\n"), 30, 45, 60, 1); return b.rounds; });
  if (alone.some(a => !a)) { console.log(i + 1, L0.name, "allein nicht lösbar:", alone.join(" ")); bad++; out.push(txt); return; }
  const extra = R.slack[i] + Math.floor(veh.length / 2); let k = 0;
  const fin = txt.replace(/FRIST/g, () => hm(L0.start + alone[k++] + extra));
  let info = "";
  if (process.env.PRUEFEN && (!process.env.NUR || process.env.NUR.split(",").includes(String(i + 1)))) { const t0 = Date.now(); let r = null; for (const seed of [1, 2]) { r = beam("welt", fin, 40, 45, 100, seed); if (r.rounds) break; } info = r.rounds ? ` · zusammen gelöst in ${r.rounds} Runden (${Math.round((Date.now() - t0) / 1000)} s)` : " · zusammen NICHT gelöst"; if (!r.rounds) bad++; }
  if (process.env.PRUEFEN) { let c2 = {}; try { c2 = JSON.parse(fs.readFileSync(CACHE)); } catch (e) { /* */ } c2[txt] = { fin, ok: !info.includes("NICHT") }; fs.writeFileSync(CACHE, JSON.stringify(c2)); }
  console.log(`${i + 1} ${L0.name}: allein ${alone.join(" ")}, Reserve ${extra}${info}`);
  out.push(fin);
});
/* Nachträglich gelockerte Fristen (Level-Nummer → Person oder «*» für alle → Minuten), geprüft mit tools/fristen-check.mjs */
const EXTRA = { 6: { "Herr Stein": 6 }, 7: { "*": 3, "Herr Krümel": 6 }, 13: { "Mama Keller": 3 }, 16: { Sara: 3 } };
out.forEach((t, i) => { const X = EXTRA[i + 1]; if (!X) return; out[i] = t.split("\n").map(l => { if (!l.startsWith("fahrzeug:")) return l; const q = l.split("|"), who = q[1].trim(), add = X[who] ?? X["*"]; if (!add) return l;
  const m = q[3].trim().match(/^(\d+):(\d+)$/); if (!m) return l; q[3] = " " + hm(+m[1] * 60 + +m[2] + add) + " "; return q.join("|"); }).join("\n"); });
/* Stadtkacheln (nur Häuser) nach den Fristen einfügen – sie ändern das Fahren nicht */
const withStadt = out.map((t, i) => { const add = (R.stadt || [])[i] || []; if (!add.length) return t; const L = t.split("\n"); let k = -1; L.forEach((l, j) => { if (l.startsWith("kachel:")) k = j; }); L.splice(k + 1, 0, ...add); return L.join("\n"); });
fs.writeFileSync(new URL("../src/levels/stadt.js", import.meta.url), `/* Kampagne «Seebach» – erzeugt mit tools/stadt.py und tools/stadt.mjs. Nicht von Hand ändern. */\nexport const STADT = [\n${withStadt.map(t => JSON.stringify(t)).join(",\n")}];\n`);
console.log(bad ? bad + " Probleme" : "src/levels/stadt.js geschrieben");
