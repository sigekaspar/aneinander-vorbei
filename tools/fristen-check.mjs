/* Prüft alle eingebauten Levels: schaffen alle zusammen ihre Fristen? Ergebnis (Runden) → tools/fristen-check.json.
   Läuft weiter, wo es aufgehört hat. Aufruf: node tools/fristen-check.mjs strasse|welt [K] [samp] */
import fs from "fs";
import { beam } from "./beam.mjs";
import { LEVELS as LS } from "../src/levels/strasse.js";
import { LEVELS as LW } from "../src/levels/welt.js";
const NPCV = 2; /* gleich wie in levels-check.mjs */
const art = process.argv[2], K = +(process.argv[3] || 120), samp = +(process.argv[4] || 300);
const F = new URL("./fristen-check.json", import.meta.url);
const load = () => { try { return JSON.parse(fs.readFileSync(F)); } catch (e) { return {}; } };
const part = process.argv[5] ? process.argv[5].split("/").map(Number) : null;
(art === "strasse" ? LS : LW).forEach((txt, i) => { if (part && i % part[1] !== part[0]) return;
  const name = (txt.match(/^name:\s*(.*)$/m) || [])[1], db = load(); db[art] = db[art] || {};
  const npcOk = art !== "welt" || !/^verkehr\s*:/m.test(txt) || db[art][name] && db[art][name].npc === NPCV;
  if (db[art][name] && db[art][name].txt === txt && npcOk && (db[art][name].rounds || db[art][name].K >= K)) return;
  const t0 = Date.now(); let r = null; for (const seed of [1, 2]) { r = beam(art, txt, K, 45, samp, seed); if (r.rounds) break; }
  const d2 = load(); d2[art] = d2[art] || {}; d2[art][name] = { rounds: r.rounds || null, K, txt, npc: NPCV }; fs.writeFileSync(F, JSON.stringify(d2));
  console.log(art, name, r.rounds ? r.rounds + " Runden" : "NICHT gelöst", Math.round((Date.now() - t0) / 1000) + " s");
});
