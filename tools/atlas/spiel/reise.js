/* Weite Fahrten: Rund um jedes eigene Fahrzeug wächst die Karte nach, weit hinten fällt sie weg. Ein fernes Ziel ist eine Liste von Stücken;
   das Spiel bekommt immer ein Zwischenziel, das schon auf der Karte liegt. Dazu das Navi: Es stellt an Abzweigungen den Weg zum Ziel ein. */
import * as F from "../../../src/landschaft/fahrt.js";
const RAND = 11, NEU = 16, WEG = 21, VIEL = 1500, ZEIT = { a: 1, h: 1.3, s: 1.6, q: 2.6, e: 2.6, k: 4 };
export function reise(t, r, V, fluss) {
  let plan = null, S0 = null, navi = true; const zahl = k => k.split(",").map(Number), rund = (k, l) => { const [a, b] = zahl(k), [c, d] = zahl(l), x = a - c, z = b - d; return r.n === 6 ? Math.max(Math.abs(x), Math.abs(z), Math.abs(x + z)) : Math.max(Math.abs(x), Math.abs(z)); };
  const hier = (S, f) => F.koerper(S, f)[0].seg[0], lage = (S, f) => { const k = hier(S, f); return f.weg.find(g => g.k === k) || f.weg[0]; };
  const kette = L => L.map(i => r.qr(i).join(","));
  /* fernstes Stück des Wegs, das schon da und erreichbar ist */
  const zwischenziel = (S, art, von, P, c, geht) => { for (let j = Math.min(c + 15, P.length - 1); j > c + 1; j--) if (S.teile[P[j]] && P[j] !== von && P.indexOf(P[j], Math.max(0, c)) === j && geht(P[j])) return j; return -1; };
  /* Weg nach den Regeln des Spiels (nicht jede Weiche geht in jede Richtung), gesucht in einem Streifen um den groben Weg.
     von: Lage eines Fahrzeugs oder null (dann vom Stück a in jede Richtung) */
  function genau(a, b, z, von, ohne) {
    const L = r.route(a, b, z); if (!L) return null; const grob = kette(L), ende = grob.at(-1);
    /* Bahn: Im Bahnhof liegen mehrere Gleise nebeneinander, nicht jedes führt überall hin. Darum zählen auch die Gleise daneben als Anfang und Ende, je näher, desto lieber */
    const gleise = k0 => { const M = new Map([[k0, 0]]); if (z !== "G") return M; const [q, s] = zahl(k0); for (let x = -7; x < 8; x++) for (let y = -7; y < 8; y++) { const k = q + x + "," + (s + y), w = rund(k, k0), i = r.ix(q + x, s + y); if (w > 7 || !w || !r.N.drin(i)) continue; let c = 0; for (let d = 0; d < r.n; d++) if (r.GL[i * r.n + d]) c++; if (c > 1) M.set(k, w * 3); } return M; }, ANF = von ? null : gleise(grob[0]), END = gleise(ende); if (ohne) for (const k of ohne) END.delete(k);
    for (const breit of [5, 24]) {
      const streifen = new Set(), n = r.n; for (let j = 0; j < grob.length; j += Math.max(1, breit >> 1)) { const [q, s] = zahl(grob[j]); for (let x = -breit; x <= breit; x++) for (let y = -breit; y <= breit; y++) streifen.add(q + x + "," + (s + y)); } const [eq, es] = zahl(ende); for (let x = -8; x < 9; x++) for (let y = -8; y < 9; y++) streifen.add(eq + x + "," + (es + y));
      const da = {}, S = { n, teile: new Proxy(da, { get: (o, k) => { if (typeof k !== "string" || k in o) return o[k]; return (o[k] = streifen.has(k) ? r.eins(...zahl(k), V()) || undefined : undefined); } }) };
      const M = new Map(), H = [], id = g => g.k + "|" + g.a + "|" + g.b + (g.da ? "|da" : ""), weit = k => { const [q, s] = zahl(k), x = q - eq, y = s - es; return n === 6 ? Math.max(Math.abs(x), Math.abs(y), Math.abs(x + y)) : Math.abs(x) + Math.abs(y); };
      const rein = (g, d, vor) => { const i = id(g), m = M.get(i); if (m && m.d <= d) return; M.set(i, { g, d, vor }); const w = d + weit(g.k); let c = H.length; H.push(null); while (c) { const o = (c - 1) >> 1; if (H[o][0] <= w) break; H[c] = H[o]; c = o; } H[c] = [w, i, d]; }, raus = () => { const o = H[0], l = H.pop(); if (H.length) { let c = 0; for (;;) { let d = 2 * c + 1; if (d >= H.length) break; if (d + 1 < H.length && H[d + 1][0] < H[d][0]) d++; if (H[d][0] >= l[0]) break; H[c] = H[d]; c = d; } H[c] = l; } return o; };
      const passt = g => { const p = S.teile[g.k], e = p.t.e[(((g.b - p.rot) % n) + n) % n]; return z === "S" ? ZEIT[e] || 0 : z === "G" ? ("gz".includes(e) ? 1 : 0) : z === "L" ? ("lp".includes(e) ? 1 : 0) : "foc".includes(e) ? 1 : 0; };
      if (von && von.b === undefined) { for (const y of F.ausfahrten(S, von.k, von.a)) { const g = { k: von.k, a: von.a, b: y }; if (passt(g)) rein(g, 0, null); } } else if (von) rein(von, 0, null); else for (const [k, w] of ANF) for (let x = 0; x < n; x++) for (const y of F.ausfahrten(S, k, x)) { const g = { k, a: x, b: y }; if (passt(g)) rein(g, w, null); }
      while (H.length) {
        const [, i, d] = raus(), m = M.get(i); if (d > m.d) continue; if ((m.g.k === ende && END.has(ende)) || m.g.da) { const P = []; for (let j = i; j; j = M.get(j).vor) P.unshift(M.get(j).g.k); return P; }
        const k = F.nachbar(S, m.g.k, m.g.b); if (!k) continue; const e = (m.g.b + n / 2) % n; if (END.has(k)) { rein({ k, a: e, b: e, da: 1 }, d + 1 + END.get(k), i); if (k === ende) continue; } for (const y of F.ausfahrten(S, k, e)) { const g = { k, a: e, b: y }, w = passt(g); if (w) rein(g, d + w, i); }
      }
    }
    return null;
  }
  /* Eine Linie über alle Halte: Weg von Halt zu Halt, immer in Fahrtrichtung weiter. halte: Nummern der Stücke. Unerreichbare Halte fallen weg, geht es gar nicht weiter, zählt das längste Stück */
  function strecke(halte, z) {
    const D = r.n === 6 ? [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]] : [[1, 0], [0, 1], [-1, 0], [0, -1]]; let best = null; const nimm = o => { if (o.H.length > 1 && (!best || o.H.length > best.H.length)) best = o; };
    /* Geht es von einem Halt aus nicht weiter (falsche Fahrtrichtung, Stumpfgleis), einen Schritt zurück und den nächsten Weg oder Halt versuchen */
    const V2 = z === "G" ? 3 : 1, alle = halte.length - 1;
    for (let s = 0; s < alle; ) {
      const T = [{ i: s, a: halte[s], von: null, P: [], v: 0 }]; let weit = s, zurueck = 0;
      while (T.length && zurueck < 14) {
        const o = T[T.length - 1]; let L = null, j = 0;
        while (o.v < 5 * V2 && !L) { j = o.i + 1 + Math.floor(o.v / V2); if (o.v++ % V2 === 0) o.u = []; if (j > alle) break; if (halte[j] === o.a) continue; L = genau(o.a, halte[j], z, o.von, o.u); if (L) o.u.push(L[L.length - 1]); if (L && (L.length < 2 || (L.length > 60 && L.length > 5 * rund(L[0], L[L.length - 1])))) L = null; }
        if (!L) { T.pop(); zurueck++; continue; }
        const e = L[L.length - 1], [x, y] = zahl(e), [u, v] = zahl(L[L.length - 2]); T.push({ i: j, a: r.ix(x, y), von: { k: e, a: D.findIndex(d => d[0] === u - x && d[1] === v - y) }, P: L, v: 0 }); weit = Math.max(weit, j);
        if (!best || T.length > best.H.length) { const o = { P: [], H: [[s, 0]] }; for (const t of T.slice(1)) { o.P.push(...(o.P.length ? t.P.slice(1) : t.P)); o.H.push([t.i, o.P.length - 1]); } nimm(o); }
        if (j >= alle) break;
      }
      if (weit >= alle || (best && best.H.length > alle - weit + 1)) break; s = Math.max(s + 1, weit - 1);
    }
    return best;
  }
  function pflege() {
    const f = t.fahrt, S = f.S, Z = f.Z; if (!S || !Z) return; let neu = false, weg = false;
    if (S !== S0) { S0 = S; for (const p of Object.values(S.teile)) t.W.setze(S.n, p); const x = plan && S.fz.find(q => q.nr === plan.nr && q.von === plan.von); if (plan && !x) plan = null; /* anders aufgestellt */ if (plan) { plan.P = plan.P0; plan.H = plan.H0 && plan.H0.map(h => ({ ...h })); plan.gab = null; plan.c = 0; plan.j = plan.j0; if (plan.j < plan.P.length - 1) x.fern = plan.name; } S.fest = new Set(S.leute.length || S.fz.length > 1 ? Object.keys(S.teile) : []); }
    const da = Z.fz.filter(v => v.an === null && !v.grau).map(v => [v, hier(S, v)]);
    for (const [, k] of da) { const [q, z] = zahl(k); if (r.umkreisFehlt(S.teile, q, z, RAND, V())) for (const p of r.umkreis(S.teile, q, z, NEU, V())) { t.W.setze(S.n, p); neu = true; } }
    if (da.length && Object.keys(S.teile).length > VIEL) for (const k of Object.keys(S.teile)) if (!S.fest.has(k) && da.every(([v, h]) => rund(k, h) > WEG && !v.weg.some(g => g.k === k))) { delete S.teile[k]; t.W.nimm(k); weg = true; }
    if (weg) for (const v of Z.fz) if (v.grau && v.weg.some(g => !S.teile[g.k])) { v.an = Z.t; }
    if (neu || weg) f.neuNetz(weg);
    if (plan) ziel(S, Z); if (plan && plan.H0 && plan.H) { const da = plan.H0.length - plan.H.length; if (da > (plan.da || 0) && globalThis.__uhr) { const h = plan.H0[da - 1]; if (h.min !== null) globalThis.__uhr.halt(h.min, Z.t); } plan.da = da; } if (navi) lenke(S, Z);
  }
  /* Halte vor dem Zwischenziel an das Spiel geben. Liegt einer hinter der Nase, gilt er als verpasst */
  function halte(x, v) { if (!plan.H) return; while (plan.H.length && plan.H[0].p < plan.c) plan.H.shift(); const L = plan.H.filter(h => h.p < plan.j).map(h => plan.P[h.p]); plan.gab = L.length; for (const q of v ? [x, v] : [x]) if (L.length) q.via = [...L]; else delete q.via; }
  function ziel(S, Z) {
    const v = Z.fz.find(q => q.nr === plan.nr), x = S.fz.find(q => q.nr === plan.nr); if (v && v.an !== null && x && x.fern) v.an = null; /* an einem Zwischenziel ist man noch nicht da */ if (!v || v.an !== null) return; const k = hier(S, v), P = plan.P; let c = -1; if (plan.H) c = P.slice(plan.c, plan.c + 25).indexOf(k), c = c < 0 ? -1 : c + plan.c; if (c < 0) for (let j = Math.max(0, plan.c - 25); j < Math.min(P.length, plan.c + 40); j++) if (P[j] === k) c = j;
    const P0 = p => plan.P[p], g = lage(S, v); if (plan.H && plan.gab) { for (let n = plan.gab - (v.via || []).length; n > 0; n--) plan.H.shift(); plan.gab = (v.via || []).length; } const neuerWeg = () => {
      /* Linie: zum nächsten Halt, dann wie vorgesehen weiter. Ist er nicht zu erreichen, fällt er weg */
      while (plan.H && plan.H.length) { const h = plan.H[0], L = genau(r.ix(...zahl(k)), r.ix(...zahl(P0(h.p))), plan.z, g); if (L) { const rest = plan.P.slice(h.p + 1), um = L.length - 1 - h.p; plan.P = [...L, ...rest]; plan.H.forEach(q => (q.p += um)); plan.c = c = 0; plan.j = 0; return L; } plan.H.shift(); }
      const L = genau(r.ix(...zahl(k)), plan.ende, plan.z, g); if (L) { plan.P = L; plan.c = c = 0; plan.j = 0; } return L; };
    /* vom Weg abgekommen: neu suchen */
    if (c < 0 && x.zu !== plan.P.at(-1) && S.teile[x.zu] && rund(k, x.zu) > 7 && F.restzeit(S, v.art, g, x.zu) < 1e8) return;
    if (c < 0 && !neuerWeg()) return;
    plan.c = c; const Q = plan.P; if (plan.j >= Q.length - 1 && x.zu === Q.at(-1)) return; if (plan.j - c > 10 && S.teile[x.zu]) return;
    /* Wer dem geplanten Weg folgt, kommt nach den Regeln überall hin, wo der Weg hinführt: Dann braucht es keine Wegsuche (auf dem offenen See dauerte sie lange) */
    const folgt = () => { const m = v.weg.indexOf(g), Q = plan.P; return m >= 0 && (m ? v.weg[m - 1].k === Q[c - 1] : c < 1) && v.weg.slice(m).every((x, j) => x.k === Q[c + j]); };
    const such = () => zwischenziel(S, v.art, k, plan.P, c, folgt() ? () => true : z => F.restzeit(S, v.art, g, z) < 1e8); let j = such(); if (j < 0 && neuerWeg()) j = such(); if (j < 0) j = zwischenziel(S, v.art, k, plan.P, c, () => true); if (j < 0) return; plan.j = j; x.zu = v.zu = plan.P[j]; halte(x, v); if (j === plan.P.length - 1) delete x.fern; else x.fern = plan.name;
  }
  /* noch keine Richtung gewählt: die schnellste zum Ziel einstellen. Wer selber antippt, fährt anders */
  /* Richtung zum Ziel an der Abzweigung A, für den Hinweis «zum Ziel» */
  function rat(S, v, A) { const P = plan.P; for (let m = Math.max(0, plan.c - 2); (m = P.indexOf(A.k, m)) >= 0 && m < plan.c + 60; m++) { const b = P[m + 1] && (m === 0 || F.nachbar(S, A.k, A.a) === P[m - 1]) ? A.wahl.find(b => F.nachbar(S, A.k, b) === P[m + 1]) : undefined; if (b !== undefined) return b; } const L = A.wahl.map(b => [F.restzeit(S, v.art, { k: A.k, a: A.a, b }, v.zu), b]).sort((a, b) => a[0] - b[0]); return L[0][0] < 1e8 ? L[0][1] : undefined; }
  function lenke(S, Z) {
    for (const v of Z.fz) { if (v.grau || v.an !== null || !plan || v.nr !== plan.nr) continue; for (let i = 0; i < 4; i++) { const A = F.abzweigung(S, v); if (!A || A.jetzt !== undefined) break; const P = plan.P, m = P.indexOf(A.k, Math.max(0, plan.c - 2)), nach = m >= 0 && P[m + 1] && (m === 0 || v.weg.some(g => g.k === P[m - 1])) ? A.wahl.find(b => F.nachbar(S, A.k, b) === P[m + 1]) : undefined; /* auf dem Weg: einfach folgen */ if (nach !== undefined) { F.waehle(S, v, A, nach); if (v.w === 0) v.w = F.GAS; continue; } const L = A.wahl.map(b => [F.restzeit(S, v.art, { k: A.k, a: A.a, b }, v.zu), b]).sort((a, b) => a[0] - b[0]); if (L[0][0] > 1e8) break; F.waehle(S, v, A, L[0][1]); if (v.w === 0) v.w = F.GAS; } }
  }
  /* Gegenverkehr: graue Autos kommen auf dem geplanten Weg entgegen, nicht irgendwo. Von 12 bis 30 Stücke voraus bis hinter das eigene Fahrzeug */
  const gegen = S => { if (!plan || plan.z !== "S" || t.fahrt.S !== S) return null; const P = plan.P, c = plan.c, von = P.slice(c + 12, c + 30).filter(k => S.teile[k]), zu = P.slice(Math.max(0, c - 8), c - 1).filter(k => S.teile[k]); return von.length && zu.length ? { von, zu } : null; };
  /* während der Fahrt schon rechnen, was als Nächstes dazukommt: ein Stück voraus auf dem Weg */
  function voraus(ms) { const S = t.fahrt.S, Z = t.fahrt.Z; if (!S || !Z) return; for (const v of Z.fz) if (v.an === null && !v.grau) { const g = v.weg[v.weg.length - 1] || v.weg[0]; if (g) { r.vor(S.teile, ...zahl(g.k), NEU, ms); return; } } }
  return {
    /* Fahrt vorbereiten: S mit einem Fahrzeug, das Richtung Ziel startet. a, b: Nummern der Stücke */
    plane(S, art, a, b, z, name, l) {
      let P = l ? l.P : genau(a, b, z, null); if (!P || P.length < 3) return null;
      for (let c = 0; c < Math.min(6, P.length - 2); c++) { let x = null; const j = zwischenziel(S, art, P[c], P, c, k => (x = F.neuesFahrzeug({ ...S, fz: [] }, art, P[c], k))); if (j < 0) continue; if (j < P.length - 1) x.fern = name;
        /* Auf dem See gibt es viele gleich kurze Wege: den nehmen, den das Schiff schon eingeschlagen hat */
        if (z === "F") { const Q = genau(r.ix(...zahl(P[c])), b, z, x.start); if (Q && Q[j - c] && S.teile[Q[j - c]]) { P = Q; const J = j - c; x.zu = P[J]; S.fz = [x]; x.text = "fährt nach " + name; plan = { nr: x.nr, von: x.von, P, P0: P, c: 0, j: J, j0: J, ende: r.ix(...zahl(P.at(-1))), z, name }; return x; } } x.text = (z === "L" ? "fliegt nach " : "fährt nach ") + name; S.fz = [x]; plan = { nr: x.nr, von: x.von, P, P0: P, c, j, j0: j, ende: r.ix(...zahl(P.at(-1))), z, name };
        if (l) { plan.H0 = l.H.filter(h => h.p > c + 1 && h.p < P.length - 1); plan.H = plan.H0.map(h => ({ ...h })); x.name = l.wer; x.text = l.text; if (l.linie) x.nummer = l.linie; if (l.farbe) x.farbe = l.farbe; if (l.was) { x.was = l.was; x.wo = l.wo; } halte(x); } return x; }
      return null;
    },
    /* die Haken ins Spiel gehören der Reise, die gerade gespielt wird, nicht einer, die nur Wege sucht */
    an() { globalThis.__nachMinute = pflege; globalThis.__gegen = gegen; globalThis.__rat = A => { const S = t.fahrt.S, v = plan && t.fahrt.Z && t.fahrt.Z.fz.find(q => q.nr === plan.nr); if (!v || v.an !== null) return undefined; const B = F.abzweigung(S, v); return B && B.k === A.k && B.a === A.a ? rat(S, v, A) : undefined; }; },
    genau, strecke, ohne() { plan = null; S0 = null; }, pflege, voraus, get plan() { return plan; }, get navi() { return navi; }, set navi(n) { navi = n; if (n) { pflege(); t.fahrt.zeige(); } },
    halt: () => (plan && plan.H && plan.H.length ? plan.H[0].name + (plan.H[0].um ? `, ${plan.H[0].um} Uhr` : "") : ""), rest: () => (plan ? Math.max(0, plan.P.length - 1 - plan.c) * 25 : 0)
  };
}
