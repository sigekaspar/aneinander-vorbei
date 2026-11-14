/* Löst ein Level ohne Fristen und zeigt, wann jedes Fahrzeug ankommt (zum Fristen-Setzen).
   Aufruf: node tools/fristen-frei.mjs strasse|welt <Nummer> [K] [samp] */
import * as S from "../src/engine/strasse.js";
import * as W from "../src/engine/welt.js";
import { beam } from "./beam.mjs";
import { LEVELS as LS } from "../src/levels/strasse.js";
import { LEVELS as LW } from "../src/levels/welt.js";
const art = process.argv[2], i = +process.argv[3] - 1, K = +(process.argv[4] || 60), samp = +(process.argv[5] || 150), E = art === "strasse" ? S : W;
const txt0 = (art === "strasse" ? LS : LW)[i];
const strip = l => !l.startsWith("fahrzeug:") ? l : art === "strasse" ? l.replace(/\| (-?\d+) \| \d+:\d+ \|/, "| $1 |  |") : l.replace(/^(fahrzeug:[^|]*\|[^|]*\|[^|]*\|)\s*\d+:\d+\s*\|/, "$1 |");
const txt = txt0.split("\n").map(strip).join("\n");
const b = beam(art, txt, K, 60, samp, 1); if (!b.rounds) { console.log("auch ohne Fristen nicht gelöst"); process.exit(); }
const L = art === "strasse" ? S.parseLevel(txt) : W.parseWorld(txt), D = art === "strasse" ? S.parseLevel(txt0) : W.parseWorld(txt0);
let st = E.newStates(L); const arr = [];
b.path.forEach((p, r) => { const sp = p.map(x => parseInt(x)), lp = p.map(x => x.endsWith("L") ? 1 : x.endsWith("B") ? -1 : 0);
  const res = art === "strasse" ? S.simulate(L, st, sp, 4, r, lp) : W.simulate(L, st, sp, 3, r, lp);
  st = art === "strasse" ? S.applyMove(L, st, sp, res.x1, lp, r) : W.applyMove(L, st, sp, res.s1, lp, r);
  st.forEach((s, k) => { if (s.arrived && arr[k] == null) arr[k] = L.start + r + 1; }); });
console.log(L.name, b.rounds, "Runden");
L.vehicles.forEach((v, k) => console.log(" ", v.person, "Frist", D.vehicles[k].deadline != null ? S.fmtTime(D.vehicles[k].deadline) : "–", "an", arr[k] != null ? S.fmtTime(arr[k]) : "?", D.vehicles[k].deadline != null && arr[k] > D.vehicles[k].deadline ? "ZU SPÄT" : ""));
