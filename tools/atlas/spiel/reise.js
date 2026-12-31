/* Weite Fahrten: Rund um jedes eigene Fahrzeug wächst die Karte nach, weit hinten fällt sie weg. Ein fernes Ziel ist eine Liste von Stücken;
   das Spiel bekommt immer ein Zwischenziel, das schon auf der Karte liegt. Dazu das Navi: Es stellt an Abzweigungen den Weg zum Ziel ein. */
import * as F from "../../../src/landschaft/fahrt.js";
const RAND = 11, NEU = 16, WEG = 21, VIEL = 1500, ZEIT = { a: 1, h: 1.3, s: 1.6, q: 2.6, e: 2.6, k: 4 };
export function reise(t, r, V, fluss) {
  let plan = null, S0 = null, navi = true; const zahl = k => k.split(",").map(Number), rund = (k, l) => { const [a, b] = zahl(k), [c, d] = zahl(l), x = a - c, z = b - d; return r.n === 6 ? Math.max(Math.abs(x), Math.abs(z), Math.abs(x + z)) : Math.max(Math.abs(x), Math.abs(z)); };
  const hier = (S, f) => F.koerper(S, f)[0].seg[0], lage = (S, f) => { const k = hier(S, f); return f.weg.find(g => g.k === k) || f.weg[0]; };
  const kette = L => L.map(i => r.qr(i).join(","));
  /* fernstes Stück des Wegs, das schon da und erreichbar ist */
  const zwischenziel = (S, art, von, P, c, geht) => { for (let j = Math.min(c + 15, P.length - 1); j > c + 1; j--) if (S.teile[P[j]] && P[j] !== von && geht(P[j])) return j; return -1; };
  /* Weg nach den Regeln des Spiels (nicht jede Weiche geht in jede Richtung), gesucht in einem Streifen um den groben Weg.
     von: Lage eines Fahrzeugs oder null (dann vom Stück a in jede Richtung) */
  function genau(a, b, z, von) {
    const L = r.route(a, b, z); if (!L) return null; const grob = kette(L), ende = grob.at(-1);
    /* Bahn: Im Bahnhof liegen mehrere Gleise nebeneinander, nicht jedes führt überall hin. Darum zählen auch die Gleise daneben als Anfang und Ende, je näher, desto lieber */
    const gleise = k0 => { const M = new Map([[k0, 0]]); if (z !== "G") return M; const [q, s] = zahl(k0); for (let x = -7; x < 8; x++) for (let y = -7; y < 8; y++) { const k = q + x + "," + (s + y), w = rund(k, k0), i = r.ix(q + x, s + y); if (w > 7 || !w || !r.N.drin(i)) continue; let c = 0; for (let d = 0; d < r.n; d++) if (r.GL[i * r.n + d]) c++; if (c > 1) M.set(k, w * 3); } return M; }, ANF = von ? null : gleise(grob[0]), END = gleise(ende);
    for (const breit of [5, 24]) {
      const streifen = new Set(), n = r.n; for (let j = 0; j < grob.length; j += Math.max(1, breit >> 1)) { const [q, s] = zahl(grob[j]); for (let x = -breit; x <= breit; x++) for (let y = -breit; y <= breit; y++) streifen.add(q + x + "," + (s + y)); } const [eq, es] = zahl(ende); for (let x = -8; x < 9; x++) for (let y = -8; y < 9; y++) streifen.add(eq + x + "," + (es + y));
      const da = {}, S = { n, teile: new Proxy(da, { get: (o, k) => { if (typeof k !== "string" || k in o) return o[k]; return (o[k] = streifen.has(k) ? r.eins(...zahl(k), V()) || undefined : undefined); } }) };
      const M = new Map(), H = [], id = g => g.k + "|" + g.a + "|" + g.b + (g.da ? "|da" : ""), weit = k => { const [q, s] = zahl(k), x = q - eq, y = s - es; return n === 6 ? Math.max(Math.abs(x), Math.abs(y), Math.abs(x + y)) : Math.abs(x) + Math.abs(y); };
      const rein = (g, d, vor) => { const i = id(g), m = M.get(i); if (m && m.d <= d) return; M.set(i, { g, d, vor }); const w = d + weit(g.k); let c = H.length; H.push(null); while (c) { const o = (c - 1) >> 1; if (H[o][0] <= w) break; H[c] = H[o]; c = o; } H[c] = [w, i, d]; }, raus = () => { const o = H[0], l = H.pop(); if (H.length) { let c = 0; for (;;) { let d = 2 * c + 1; if (d >= H.length) break; if (d + 1 < H.length && H[d + 1][0] < H[d][0]) d++; if (H[d][0] >= l[0]) break; H[c] = H[d]; c = d; } H[c] = l; } return o; };
      const passt = g => { const p = S.teile[g.k], e = p.t.e[(((g.b - p.rot) % n) + n) % n]; return z === "S" ? ZEIT[e] || 0 : z === "G" ? ("gz".includes(e) ? 1 : 0) : z === "L" ? ("lp".includes(e) ? 1 : 0) : "foc".includes(e) ? 1 : 0; };
      if (von) rein(von, 0, null); else for (const [k, w] of ANF) for (let x = 0; x < n; x++) for (const y of F.ausfahrten(S, k, x)) { const g = { k, a: x, b: y }; if (passt(g)) rein(g, w, null); }
      while (H.length) {
        const [, i, d] = raus(), m = M.get(i); if (d > m.d) continue; if (m.g.k === ende || m.g.da) { const P = []; for (let j = i; j; j = M.get(j).vor) P.unshift(M.get(j).g.k); return P; }
        const k = F.nachbar(S, m.g.k, m.g.b); if (!k) continue; const e = (m.g.b + n / 2) % n; if (END.has(k)) { rein({ k, a: e, b: e, da: 1 }, d + 1 + END.get(k), i); if (k === ende) continue; } for (const y of F.ausfahrten(S, k, e)) { const g = { k, a: e, b: y }, w = passt(g); if (w) rein(g, d + w, i); }
      }
    }
    return null;
  }
  function pflege() {
    const f = t.fahrt, S = f.S, Z = f.Z; if (!S || !Z) return; let neu = false, weg = false;
    if (S !== S0) { S0 = S; for (const p of Object.values(S.teile)) t.W.setze(S.n, p); const x = plan && S.fz.find(q => q.nr === plan.nr && q.von === plan.von); if (plan && !x) plan = null; /* anders aufgestellt */ if (plan) { plan.P = plan.P0; plan.c = 0; plan.j = plan.j0; if (plan.j < plan.P.length - 1) x.fern = plan.name; } S.fest = new Set(S.leute.length || S.fz.length > 1 ? Object.keys(S.teile) : []); }
    const da = Z.fz.filter(v => v.an === null && !v.grau).map(v => [v, hier(S, v)]);
    for (const [, k] of da) { const [q, z] = zahl(k); if (r.umkreisFehlt(S.teile, q, z, RAND, V())) for (const p of r.umkreis(S.teile, q, z, NEU, V())) { t.W.setze(S.n, p); neu = true; } }
    if (da.length && Object.keys(S.teile).length > VIEL) for (const k of Object.keys(S.teile)) if (!S.fest.has(k) && da.every(([v, h]) => rund(k, h) > WEG && !v.weg.some(g => g.k === k))) { delete S.teile[k]; t.W.nimm(k); weg = true; }
    if (weg) for (const v of Z.fz) if (v.grau && v.weg.some(g => !S.teile[g.k])) { v.an = Z.t; }
    if (neu || weg) f.neuNetz(weg);
    if (plan) ziel(S, Z); if (navi) lenke(S, Z);
  }
  function ziel(S, Z) {
    const v = Z.fz.find(q => q.nr === plan.nr), x = S.fz.find(q => q.nr === plan.nr); if (!v || v.an !== null) return; const k = hier(S, v), P = plan.P; let c = -1; for (let j = Math.max(0, plan.c - 25); j < Math.min(P.length, plan.c + 40); j++) if (P[j] === k) c = j;
    const g = lage(S, v), neuerWeg = () => { const L = genau(r.ix(...zahl(k)), plan.ende, plan.z, g); if (L) { plan.P = L; plan.c = c = 0; plan.j = 0; } return L; };
    /* vom Weg abgekommen: neu suchen */
    if (c < 0 && x.zu !== plan.P.at(-1) && S.teile[x.zu] && rund(k, x.zu) > 7 && F.restzeit(S, v.art, g, x.zu) < 1e8) return;
    if (c < 0 && !neuerWeg()) return;
    plan.c = c; const Q = plan.P; if (plan.j >= Q.length - 1 && x.zu === Q.at(-1)) return; if (plan.j - c > 10 && S.teile[x.zu]) return;
    const such = () => zwischenziel(S, v.art, k, plan.P, c, z => F.restzeit(S, v.art, g, z) < 1e8); let j = such(); if (j < 0 && neuerWeg()) j = such(); if (j < 0) return; plan.j = j; x.zu = v.zu = plan.P[j]; if (j === plan.P.length - 1) delete x.fern; else x.fern = plan.name;
  }
  /* noch keine Richtung gewählt: die schnellste zum Ziel einstellen. Wer selber antippt, fährt anders */
  function lenke(S, Z) {
    for (const v of Z.fz) { if (v.grau || v.an !== null || !plan || v.nr !== plan.nr) continue; for (let i = 0; i < 4; i++) { const A = F.abzweigung(S, v); if (!A || A.jetzt !== undefined) break; const P = plan.P, m = P.indexOf(A.k, Math.max(0, plan.c - 2)), nach = m >= 0 && P[m + 1] && (m === 0 || v.weg.some(g => g.k === P[m - 1])) ? A.wahl.find(b => F.nachbar(S, A.k, b) === P[m + 1]) : undefined; /* auf dem Weg: einfach folgen */ if (nach !== undefined) { F.waehle(S, v, A, nach); if (v.w === 0) v.w = F.GAS; continue; } const L = A.wahl.map(b => [F.restzeit(S, v.art, { k: A.k, a: A.a, b }, v.zu), b]).sort((a, b) => a[0] - b[0]); if (L[0][0] > 1e8) break; F.waehle(S, v, A, L[0][1]); if (v.w === 0) v.w = F.GAS; } }
  }
  globalThis.__nachMinute = pflege;
  /* während der Fahrt schon rechnen, was als Nächstes dazukommt: ein Stück voraus auf dem Weg */
  function voraus(ms) { const S = t.fahrt.S, Z = t.fahrt.Z; if (!S || !Z) return; for (const v of Z.fz) if (v.an === null && !v.grau) { const g = v.weg[v.weg.length - 1] || v.weg[0]; if (g) { r.vor(S.teile, ...zahl(g.k), NEU, ms); return; } } }
  return {
    /* Fahrt vorbereiten: S mit einem Fahrzeug, das Richtung Ziel startet. a, b: Nummern der Stücke */
    plane(S, art, a, b, z, name) {
      const P = genau(a, b, z, null); if (!P || P.length < 3) return null;
      for (let c = 0; c < Math.min(6, P.length - 2); c++) { let x = null; const j = zwischenziel(S, art, P[c], P, c, k => (x = F.neuesFahrzeug({ ...S, fz: [] }, art, P[c], k))); if (j < 0) continue; if (j < P.length - 1) x.fern = name; x.text = (z === "L" ? "fliegt nach " : "fährt nach ") + name; S.fz = [x]; plan = { nr: x.nr, von: x.von, P, P0: P, c, j, j0: j, ende: r.ix(...zahl(P.at(-1))), z, name }; return x; }
      return null;
    },
    ohne() { plan = null; S0 = null; }, pflege, voraus, get plan() { return plan; }, get navi() { return navi; }, set navi(n) { navi = n; if (n) { pflege(); t.fahrt.zeige(); } },
    rest: () => (plan ? Math.max(0, plan.P.length - 1 - plan.c) * 25 : 0)
  };
}
