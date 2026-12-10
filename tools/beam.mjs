/* Strahlsuche: findet für grosse Levels eine Lösung (nicht unbedingt die kürzeste).
   Aufruf: node tools/beam.mjs strasse 12   bzw.  node tools/beam.mjs welt 13   [Breite]   – gibt Runden und Plan aus. */
import * as S from "../src/engine/strasse.js";
import * as W from "../src/engine/welt.js";
import { LEVELS as LS } from "../src/levels/strasse.js";
import { LEVELS as LW } from "../src/levels/welt.js";
export function beam(art, txt, K = 400, maxR = 45, samp = 4000, seed = 1, npc = false) {
  const E = art === "strasse" ? S : W, L = art === "strasse" ? S.parseLevel(txt) : W.parseWorld(txt);
  if (L.errors.length) return { err: L.errors };
  let rnd = seed; const rand = () => { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; };
  const V = L.vehicles, pos = st => art === "strasse" ? st.x : st.s;
  const rem = (v, st) => { if (st.arrived) return 0; if (art === "strasse") return S.lowerBound(L, v, st);
    let m = 0; v.route.S.forEach(p => { m = Math.max(m, Math.floor(p.v / 10)); }); const vm = Math.max(1, Math.min(v.t.max, m)); return Math.max(1, Math.ceil((v.goal - st.s - 1e-6) / vm) + (v.stops.length - st.stopIdx)); };
  const score = (st, r) => { let sc = 0; V.forEach((v, i) => { const lb = rem(v, st[i]); sc += lb * 10; if (v.deadline != null && L.start + r + lb > v.deadline) sc += 400 * (L.start + r + lb - v.deadline); if (!st[i].gone && st[i].arrived && v.offS != null) sc += 1; }); return sc; };
  let fr = [{ st: E.newStates(L), path: [] }], NP = npc && art === "welt" ? W.npcSpawn(L, fr[0].st, W.newNpc(L), L.start) : null;
  const seen = new Set();
  const t0 = Date.now(), bis = +(process.env.BIS || 0); /* BIS: höchstens so viele ms suchen */
  for (let r = 1; r <= maxR; r++) { const next = []; if (bis && Date.now() - t0 > bis) return { rounds: null, name: L.name, at: r, zeit: true };
    for (const node of fr) { const st = node.st;
      const opts = V.map((v, i) => { const al = E.allowed(L, v, st[i], true).list, cur = st[i].ln || 0, fw = al.filter(s => s > 0).reverse();
        let o = fw.map(s => [s, cur]).concat([[0, cur]]); if (!v.t.fixed) o = o.concat(fw.map(s => [s, cur === 1 ? 0 : 1])); if (v.t.bus) o = o.concat(fw.map(s => [s, cur === -1 ? 0 : -1]));
        return o.concat(al.filter(s => s < 0).map(s => [s, cur])); });
      const total = opts.reduce((a, o) => a * o.length, 1); let combos;
      if (total <= samp) combos = opts.reduce((a, l) => a.flatMap(c => l.map(s => c.concat([s]))), [[]]);
      else { combos = []; const pick = o => { if (rand() < .55) { let j = 0; while (j < o.length - 1 && rand() < .45) j++; return o[j]; } return o[Math.floor(rand() * o.length)]; };
        for (let k = 0; k < samp; k++) combos.push(opts.map(pick)); }
      for (const cmb of combos) { const sp = cmb.map(c => c[0]), lp = cmb.map(c => c[1]);
        const res = art === "strasse" ? S.simulate(L, st, sp, 4, r - 1, lp) : W.simulate(L, st, sp, 3, r - 1, lp);
        if (res.fail) continue; const n = art === "strasse" ? S.applyMove(L, st, sp, res.x1, lp, r - 1) : W.applyMove(L, st, sp, res.s1, lp, r - 1);
        const key = n.map(s => pos(s).toFixed(2) + "/" + s.stopIdx + "/" + (s.arrived ? 1 : 0) + (s.gone ? "g" : "") + "/" + (s.ln || 0) + "/" + (s.clr || 0)).join(";") + "|" + r;
        if (seen.has(key)) continue; seen.add(key);
        const late = V.some((v, i) => v.deadline != null && !n[i].arrived && L.start + r + rem(v, n[i]) > v.deadline);
        const node2 = { st: n, path: node.path.concat([sp.map((s, i) => s + (lp[i] ? (lp[i] > 0 ? "L" : "B") : ""))]), sc: score(n, r), late };
        if (n.every(s => s.arrived) && !late) return { rounds: r, path: node2.path, name: L.name };
        if (!late) next.push(node2); } }
    next.sort((a, b) => a.sc - b.sc); fr = next.slice(0, K); if (process.env.DBG && fr[0]) console.log(r, fr.length, fr[0].sc, fr[0].st.map(s => (art === "strasse" ? s.x : s.s.toFixed(1)) + (s.arrived ? "✓" : "")).join(" ")); if (!fr.length) return { rounds: null, name: L.name, at: r };
  }
  return { rounds: null, name: L.name, at: maxR };
}
if (process.argv[1] && process.argv[1].endsWith("beam.mjs")) {
  const art = process.argv[2], i = +process.argv[3] - 1, K = +(process.argv[4] || 400), seed = +(process.argv[5] || 1);
  const t0 = Date.now(), res = beam(art, (art === "strasse" ? LS : LW)[i], K, 45, +(process.argv[6] || 300), seed);
  console.log(res.name, res.err || (res.rounds ? res.rounds + " Runden" : "keine Lösung (bis Runde " + res.at + ")"), Date.now() - t0, "ms");
  if (res.path) res.path.forEach((p, k) => console.log("  Runde", k + 1, p.join(" ")));
}
