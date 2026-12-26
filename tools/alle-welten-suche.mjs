/* «Alles zusammen»: Lösungssuche für die grossen Welten (der volle Löser ist für 20 Fahrzeuge zu langsam).
   Gierige Zufallssuche: jedes Fahrzeug startet sofort oder etwas später (Wellen), feste Reihenfolge pro Versuch,
   drückt Weichen/Schleuse/Tower-Knöpfe, fährt rückwärts, wenn es lange festsitzt. Graue Autos fahren mit.
   Aufruf: LV=1 SEED=41 MAXR=110 node tools/alle-welten-suche.mjs 90   (FREI=1: ohne Fristen, um Fristen zu finden; DBGV=1: wer hängt) */
import * as E from "../src/engine/welt.js";
import { ALLE_WELTEN } from "../src/levels/alle-welten.js";
import { REALE_WELT } from "../src/levels/reale-welt.js";
import { REAL4 } from "../src/levels/reale-welt-altstadt.js";
import { REAL3 } from "../src/levels/reale-welt-thun.js";
import { REAL2 } from "../src/levels/reale-welt-waben.js";
import { THUN_AUFTRAEGE } from "../src/levels/thun-auftraege.js";
const txt0 = process.env.LEVEL === "thun" ? THUN_AUFTRAEGE[+(process.env.LV || 0)] : process.env.LEVEL === "real" ? [...REALE_WELT, REAL2, REAL3, REAL4][+(process.env.LV || 0)] : ALLE_WELTEN[+(process.env.LV || 1)];
/* NUR=Regex: nur diese Fahrzeuge (zum Prüfen einzelner Teile einer grossen Karte) */
const txt1 = process.env.NUR ? txt0.split("\n").filter(l => !l.startsWith("fracht:") && (!l.startsWith("fahrzeug:") || new RegExp(process.env.NUR).test(l))).join("\n") : txt0;
const txt = process.env.FREI ? txt1.replace(/^(fahrzeug:[^|]*\|[^|]*\|[^|]*\|)\s*\d+:\d+\s*\|/gm, "$1 |") : txt1;
const L = E.parseWorld(txt), D = E.parseWorld(txt1);
let rnd = +(process.env.SEED || 7); const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
const N = L.vehicles.length, MAXR = +(process.env.MAXR || 90), MAXD = +(process.env.MAXD || 14);
let best = null, fails = {};
/* Rollen Stellwerk, Kontrollschiff, Tower: stellen, was das wartende Fahrzeug mit dem höchsten Vorrang braucht */
const OPP = E.OPP;
function anlagen(st, akt) {
  const fest = new Set(), druck = (rolle, key) => { if (fest.has(key)) return; fest.add(key); const n = E.tueAnlage(L, st, rolle, key); if (n) st = n; };
  for (const i of akt) {
    const v = L.vehicles[i], s = st[i];
    if (!v.netz || s.arrived || s.gone) continue;
    const a = E.anlOf(L, st);
    if (v.key === "flugzeug" && !s.frei && s.fw == null && rand() < 0.7) {
      /* Tower: das Flugzeug, das der Piste am nächsten ist */
      /* Landende zuerst (wer am Gate oder Rollweg steht, wartet) */
      const d = j => { const q = L.vehicles[j].route.segs.find(g => g.s0 != null && g.tile && g.tile.piste && st[j].s < g.s0 + 5); const ab = L.vehicles[j].route.segs[0].tile.fk && L.vehicles[j].route.segs[0].tile.fk !== "luft"; return q ? q.s0 - st[j].s + (ab ? 60 : 0) : 1e9; };
      const w = L.vehicles.map((u, j) => j).filter(j => L.vehicles[j].key === "flugzeug" && L.vehicles[j].netz && !st[j].frei && st[j].fw == null && !st[j].arrived && !st[j].gone && d(j) < 1e9);
      w.sort((a, b) => d(a) - d(b));
      if (w[0] === i || rand() < 0.15) druck("tower", "frei:" + i);
    }
    if (v.key === "zug") {
      const sg = v.route.segs.find(q => q.s0 != null && q.tile && q.tile.weiche && s.s < q.s0 + 1e-6);
      /* wer näher an der Weiche steht, bekommt sie (sonst sperren sich zwei Züge gegenseitig) */
      const naeher = sg && L.vehicles.some((u, j) => { if (j === i || u.key !== "zug" || !u.netz || st[j].arrived || st[j].gone || !akt.includes(j)) return false; const q = u.route.segs.find(g => g.s0 != null && g.tile && g.tile.weiche && st[j].s < g.s0 + 1e-6); return q && q.tile.weiche === sg.tile.weiche && q.s0 - st[j].s < sg.s0 - s.s - 1e-6; });
      if (sg && !naeher) { const will = [sg.entry, sg.exit].includes(sg.tile.ast) ? "abzweig" : "gerade"; if ((a.wl[sg.tile.weiche] || "gerade") !== will) druck("stellwerk", "weiche:" + sg.tile.weiche); else fest.add("weiche:" + sg.tile.weiche); }
    }
    if (v.key === "schiff") {
      const sg = v.route.segs.find(q => q.s0 != null && q.tile && q.tile.schleuse && s.s < q.s0 + 5 + 1e-6);
      if (sg) { const k = sg.tile.x + "," + sg.tile.y, d = s.s > sg.s0 + 1e-6 ? sg.exit || OPP[sg.entry] : sg.entry, will = d === sg.tile.oben ? "oben" : "unten";
        if (!a.chg[k] && a.lv[k] !== will) druck("kontrollschiff", "schleuse:" + k); else fest.add("schleuse:" + k); }
    }
  }
  return st;
}
const t0 = Date.now(), runs = +(process.argv[2] || 50);
for (let run = 0; run < runs; run++) {
  /* wer auf Fracht wartet, fährt los, sobald sie da ist (keine zusätzliche Verzögerung) */
  const delay = L.vehicles.map(v => (rand() < 0.5 || v.frachtVor ? 0 : Math.floor(rand() * MAXD)));
  const prio = L.vehicles.map((v, i) => i).sort(() => rand() - 0.5);
  let st = E.newStates(L); let NST = E.npcSpawn(L, st, E.newNpc(L), L.start); const arr = []; let ok = true, idle = new Array(N).fill(0), r;
  for (r = 0; r < MAXR && !st.every(s => s.arrived || s.gone); r++) {
    st = anlagen(st, prio.filter(i => r >= delay[i]));
    const NP = E.npcPlan(L, st, NST, r), O = { N: NST, sp: NP.sp };
    const sp = L.vehicles.map(() => 0), lp = sp.map(() => 0);
    for (const i of prio) {
      if (r < delay[i] || st[i].gone || (st[i].arrived && L.vehicles[i].offS == null)) continue;
      /* wer am Gate steht, wartet dort auf die Freigabe (sonst versperrt er dem Landenden das Vorfeld) */
      if (process.env.GATE && L.vehicles[i].key === "flugzeug" && st[i].s < 1 && !st[i].frei) continue;
      const all = E.allowed(L, L.vehicles[i], st[i], true).list;
      let al = all.filter(s => s >= 0).sort((a, b) => b - a);
      if (idle[i] >= 3 && rand() < 0.5) al = all.filter(s => s < 0).concat(al);
      const cap = rand() < 0.15 ? Math.floor(rand() * 4) : 99;
      for (const s of al) { if (s > cap && s > 0) continue; sp[i] = s; if (!E.simulate(L, st, sp, 3, r, lp, O).fail) break; sp[i] = 0; }
    }
    const res = E.simulate(L, st, sp, 3, r, lp, O);
    if (res.fail) { ok = false; break; }
    const before = st;
    st = E.applyMove(L, st, sp, res.s1, lp, r);
    NST = E.npcSpawn(L, st, E.npcApply(L, NST, NP.sp), L.start + r + 1);
    st.forEach((s, k) => { idle[k] = s.s > before[k].s ? 0 : idle[k] + 1; if (s.arrived && arr[k] == null) arr[k] = L.start + r + 1; });
  }
  if (!ok || !st.every(s => s.arrived || s.gone)) {
    const left = st.map((s, k) => (s.arrived || s.gone ? null : L.vehicles[k].person)).filter(Boolean);
    const key = left.length > 4 ? "viele" : left.join("+"); fails[key] = (fails[key] || 0) + 1;
    if (process.env.DBGV && left.length <= +(process.env.DBGV)) st.forEach((s, k) => { if (s.arrived || s.gone) return; const sp = L.vehicles.map(() => 0); sp[k] = 1; const q = E.simulate(L, st, sp, 3, r, sp.map(() => 0)); const p = E.sample(L.vehicles[k].route, s.s).t; console.log("  ", r, L.vehicles[k].person, "s", s.s.toFixed(1), "/", L.vehicles[k].goal.toFixed(1), "Kachel", p.x + "," + p.y, "stop", s.stopIdx, "/", L.vehicles[k].stops.length, "clr", s.clr, q.fail ? q.fail.type + " " + q.fail.ids.map(j => L.vehicles[j].person).join("+") + (q.fail.block ? " " + q.fail.block.art : "") : "frei", JSON.stringify(E.allowed(L, L.vehicles[k], s, true).list)); });
    continue;
  }
  const late = L.vehicles.reduce((a, v, k) => a + Math.max(0, arr[k] - (D.vehicles[k].deadline ?? 1e9)), 0);
  if (!best || late < best.late || (late === best.late && Math.max(...arr) < Math.max(...best.arr))) best = { late, arr: arr.slice(), delay, prio };
}
console.log(JSON.stringify(fails), "Zeit", Math.round((Date.now() - t0) / 1000), "s");
if (best) { console.log("zu spät", best.late, JSON.stringify({ delay: best.delay, prio: best.prio })); L.vehicles.forEach((v, k) => console.log(v.person.padEnd(22), "Frist", D.vehicles[k].deadline != null ? E.fmtTime(D.vehicles[k].deadline) : "-", "an", E.fmtTime(best.arr[k]))); }
else console.log("keine Lösung");
