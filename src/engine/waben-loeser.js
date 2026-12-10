/* Löser für die Wabenwelt (Strahlsuche, wie im Wabenwelt-Testlauf). Sucht ab einem Spielstand (S, Runde r0) eine Folge von Runden,
   in der alle ankommen, möglichst vor ihrer Wunschzeit. Für den «Tipp»-Knopf (im Worker) und tools/waben-check.mjs. */
import * as WABE from "./wabe.js";

/* E = Motor (Wabe, oder die Kachelwelt mit gleicher Schnittstelle) */
export function strahl(L, S0, r0 = 0, { K = 40, maxR = 45, samp = 600, seed = 1, regel = false, frist = true, bis = 0, N0 = null, E = WABE } = {}) {
  const W = E;
  /* grauer Verkehr: N = Zustand der Verkehrsfahrzeuge (wie im Spiel), sonst ohne Verkehr */
  const TV = L.traffic || [],
    mitV = TV.length > 0;
  if (mitV && !N0) N0 = W.npcSpawn(L, S0, W.newNpc(L), L.start + r0);
  let rnd = seed;
  const rand = () => {
    rnd = (rnd * 16807) % 2147483647;
    return rnd / 2147483647;
  };
  const V = L.vehicles,
    t0 = Date.now();
  const rem = (v, st) => {
    if (st.arrived || st.gone) return 0;
    let m = 0;
    v.route.S.forEach(p => (m = Math.max(m, Math.floor(p.v / 10))));
    const vm = Math.max(1, Math.min(v.t.max, m));
    return Math.max(1, Math.ceil((v.goal - st.s - 1e-6) / vm) + (v.stops.length - st.stopIdx));
  };
  /* Suchhilfe (keine Spielregel): nicht auf Gleisen stehen bleiben, kurz bevor die Schranke zugeht, und nicht auf der Klappbrücke, kurz bevor sie aufgeht */
  const crossZ = (L.trains || []).flatMap(t => t.cross.map(c => ({ k: c.tile.x + "," + c.tile.y, z: c.zone })));
  const bridgeZ = !W.rectZone ? [] : Object.values(L.tiles)
    .filter(t => t.type === "strasse" && t.kind === "brücke")
    .map(t => ({ k: t.x + "," + t.y, z: W.rectZone(t, -75, 75, -20, 20) }));
  const dangerAt = r => {
    const out = [];
    if (crossZ.length) {
      const c1 = W.closedCrossings(L, W.trainsAt(L, r, 0, 1)),
        c2 = W.closedCrossings(L, W.trainsAt(L, r + 1, 0, 1));
      crossZ.forEach(c => {
        if (c1.has(c.k) || c2.has(c.k)) out.push(c.z);
      });
    }
    if (bridgeZ.length) {
      const open = new Set(
        [1, 2].flatMap(d =>
          W.dynBlocks(L, L.start + r + d)
            .filter(b => b.art === "brücke")
            .map(b => b.x + "," + b.y)
        )
      );
      bridgeZ.forEach(b => {
        if (open.has(b.k)) out.push(b.z);
      });
    }
    return out;
  };
  const late = (v, st, r) => frist && v.deadline != null && !st.arrived && !st.gone && L.start + r + rem(v, st) > v.deadline;
  const score = (st, r) => {
    let sc = 0;
    const danger = dangerAt(r);
    V.forEach((v, i) => {
      const lb = rem(v, st[i]);
      if (danger.length && !st[i].gone && !st[i].lot) {
        const B = W.bodyAt(v, st[i].s, st[i].ln || 0);
        if (danger.some(z => W.touch(B, z))) sc += 60;
      }
      sc += lb * 10;
      if (late(v, st[i], r)) sc += 400;
    });
    return sc;
  };
  let fr = [{ st: S0, N: N0, path: [] }];
  const seen = new Set();
  for (let r = r0 + 1; r <= r0 + maxR; r++) {
    const next = [];
    for (const node of fr) {
      const st = node.st,
        NP = mitV ? W.npcPlan(L, st, node.N, r - 1) : null;
      L._npcT = NP ? NP.T : 0;
      const opts = V.map((v, i) => {
        if (st[i].arrived || st[i].gone) return [[0, st[i].ln || 0]];
        const al = W.allowed(L, v, st[i], true).list,
          cur = st[i].ln || 0,
          fw = al.filter(s => s > 0).reverse();
        let o = fw.map(s => [s, cur]).concat([[0, cur]]);
        if (!v.t.fixed) o = o.concat(fw.map(s => [s, cur === 1 ? 0 : 1]));
        if (v.t.bus) o = o.concat(fw.map(s => [s, cur === -1 ? 0 : -1]));
        return o.concat(al.filter(s => s < 0).map(s => [s, cur]));
      });
      const total = opts.reduce((a, o) => a * o.length, 1);
      let combos;
      if (total <= samp) combos = opts.reduce((a, l) => a.flatMap(c => l.map(s => c.concat([s]))), [[]]);
      else {
        combos = [];
        const pick = o => {
          if (rand() < 0.55) {
            let j = 0;
            while (j < o.length - 1 && rand() < 0.45) j++;
            return o[j];
          }
          return o[Math.floor(rand() * o.length)];
        };
        for (let k = 0; k < samp; k++) combos.push(opts.map(pick));
        const wait = opts.map(o => o.find(c => c[0] === 0) || o[0]);
        combos.push(wait);
        opts.forEach((o, i) =>
          o.forEach(c => {
            if (c[0] > 0) {
              const w = wait.slice();
              w[i] = c;
              combos.push(w);
            }
          })
        );
      }
      for (const cmb of combos) {
        const sp = cmb.map(c => c[0]),
          lp = cmb.map(c => c[1]);
        const res = W.simulate(L, st, sp, 3, r - 1, lp, NP ? { N: node.N, sp: NP.sp } : null);
        if (res.fail) continue;
        if (regel && W.kreiselRegel && W.kreiselRegel(L, st, sp, null).length) continue;
        const n = W.applyMove(L, st, sp, res.s1, lp, r - 1);
        const N2 = NP ? W.npcSpawn(L, n, W.npcApply(L, node.N, NP.sp), L.start + r) : null;
        const key =
          n.map(s => s.s.toFixed(2) + "/" + s.stopIdx + "/" + (s.arrived ? 1 : 0) + (s.gone ? "g" : "") + "/" + (s.ln || 0)).join(";") +
          "|" +
          r +
          (N2 ? "#" + N2.map(q => (q.on ? (q.gone ? "g" : q.s.toFixed(2) + (q.stopAt || "")) : "-")).join(";") : "");
        if (seen.has(key)) continue;
        seen.add(key);
        const node2 = { st: n, N: N2, path: node.path.concat([{ sp, lp }]), sc: score(n, r) };
        if (n.every(s => s.arrived || s.gone)) return { rounds: r, path: node2.path, spaet: V.some((v, i) => late(v, n[i], r)) };
        next.push(node2);
      }
    }
    next.sort((a, b) => a.sc - b.sc);
    fr = next.slice(0, K);
    if (!fr.length) return { rounds: null, at: r };
    if (bis && Date.now() - t0 > bis) return { rounds: null, at: r, best: fr[0], zeit: true };
  }
  return { rounds: null, at: r0 + maxR, best: fr[0] };
}
