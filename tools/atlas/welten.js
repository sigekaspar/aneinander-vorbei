  /* ================= Alle Welten auf der Atlaskarte: Bahn, Schiffe, Flug, zu Fuss, Fracht und Rollen =================
     Dieses Stück wird von baue.mjs mitten in seite.js eingesetzt und benutzt dessen Funktionen (R, f, punkt, messe …).
     Die Regeln stammen aus src/engine/bahn.js, kanal.js, flug.js und welt.js. Jedes Netz besteht aus Strecken (echte Linien in Metern) und Knoten;
     der Weg eines Fahrzeugs ist wie auf der Strasse eine Reihe von Kacheln: v.K, v.E, v.Q, v.C, v.s, v.i, v.ende. */
  const WELT = (() => {
    const ROH = WELTEN_ROH, SEG = [], KNOTEN = [], WO = new Map(), PLATZ = [], T = () => 10.8 / f; /* Sekunden einer Runde (1 Minute) */
    const hyp = Math.hypot, lang = p => { let l = 0; for (let j = 2; j < p.length; j += 2) l += hyp(p[j] - p[j - 2], p[j + 1] - p[j - 1]); return l; };
    const beiM = (p, s) => { for (let j = 2; j < p.length; j += 2) { const l = hyp(p[j] - p[j - 2], p[j + 1] - p[j - 1]); if (s <= l || j === p.length - 2) { const q = l ? Math.max(0, Math.min(1, s / l)) : 0; return [p[j - 2] + q * (p[j] - p[j - 2]), p[j - 1] + q * (p[j + 1] - p[j - 1])]; } s -= l; } return [p[0], p[1]]; };
    const naheM = (p, x, y) => { let b = 1e18, bs = 0, s = 0; for (let j = 2; j < p.length; j += 2) { const ax = p[j - 2], ay = p[j - 1], dx = p[j] - ax, dy = p[j + 1] - ay, l = hyp(dx, dy) || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (l * l))), d = hyp(ax + t * dx - x, ay + t * dy - y); if (d < b) { b = d; bs = s + t * l; } s += l; } return [b, bs]; };
    let nrL = 1e6; const linieAus = (p, k) => ({ nr: nrL++, k, ein: 0, n: 0, eb: [], p, len: lang(p), geht: [null, null] });
    /* ---------- Knoten und Strecken ---------- */
    const knoten = (netz, x, y, r) => { for (const n of KNOTEN) if (n.netz === netz && hyp(n.x - x, n.y - y) < r) return n; const n = { nr: KNOTEN.length, netz, x, y, an: [] }; KNOTEN.push(n); return n; };
    function strecke(netz, art, e, a, b, r = 25, mehr = {}) { const p = beiM(e.p, a), q = beiM(e.p, b), A = knoten(netz, ...p, r), B = knoten(netz, ...q, r), s = { nr: SEG.length, netz, art, e, a, b, A, B, len: b - a, marken: [], ...mehr }; SEG.push(s); A.an.push([s, 0]); B.an.push([s, 1]); return s; }
    /* Richtung, in der die Strecke am Ende z (0 Anfang, 1 Schluss) vom Knoten weggeht */
    const hinaus = (s, z) => { const w = Math.min(60, s.len * 0.9), p = beiM(s.e.p, z ? s.b : s.a), q = beiM(s.e.p, z ? s.b - w : s.a + w), l = hyp(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
    /* Fortsetzungen, wenn man die Strecke s am Ende z verlässt: [Strecke, Ende, Winkel], von links nach rechts */
    function wahl(s, z) {
      const n = z ? s.B : s.A, o = hinaus(s, z), h = [-o[0], -o[1]], L = [];
      for (const [t, y] of n.an) { if (t === s && y === z) continue; if (t.ein && y === 1) continue; const d = hinaus(t, y), c = h[0] * d[0] + h[1] * d[1], w = (Math.atan2(h[0] * d[1] - h[1] * d[0], c) * 180) / Math.PI; if (s.netz === "bahn" && c < 0.3) continue; if (t === s && s.A !== s.B) continue; L.push([t, y, w, s.netz === "bahn" && t.e === s.e ? 14 : 0]); }
      return L.sort((a, b) => a[2] - b[2]);
    }
    /* Kachel einer Marke. Ein Bahnhof liegt auf einem geraden Stück ohne Strasse, wenn es in der Nähe eines gibt */
    function platzK(e, w, o) {
      const i = stelle(e, w, o.m); if (o.art !== "halt") return i; const N = R.N, gut = j => j > 0 && j < w.K.length - 1 && !w.E[j] && !N.strasse0(w.K[j]) && (R.richtung(w.K[j], w.K[j - 1]) + R.n / 2) % R.n === R.richtung(w.K[j], w.K[j + 1]);
      let b = i, bw = 0; for (let d = -4; d <= 4; d++) { const j = i + d; if (!gut(j)) continue; const n = 10 + (gut(j - 1) ? 4 : 0) + (gut(j + 1) ? 4 : 0) - 1.5 * Math.abs(d); if (n > bw) { bw = n; b = j; } } return b;
    }
    const winkel = o => Math.abs(o[2]) - o[3], gerade = L => L.reduce((b, o, i) => (winkel(o) < winkel(L[b]) ? i : b), 0); /* die durchgehende Strecke gilt als geradeaus */
    /* ---- Bahn: die echten Gleise, an Berührungen geteilt ---- */
    {
      const G = D.L.filter(e => e.k === 7 && !e.zusatz), S = new Map(G.map(e => [e, [0, e.len]]));
      G.forEach(e => [0, 1].forEach(z => { const n = e.p.length, x = z ? e.p[n - 2] : e.p[0], y = z ? e.p[n - 1] : e.p[1]; G.forEach(o => { if (o === e) return; const [d, s] = naheM(o.p, x, y); if (d < 3 && s > 90 && s < o.len - 90 && !S.get(o).some(q => Math.abs(q - s) < 90)) S.get(o).push(s); }); }));
      G.forEach(e => { const L = S.get(e).sort((a, b) => a - b); for (let i = 1; i < L.length; i++) strecke("bahn", "gleis", e, L[i - 1], L[i], 30); });
      ROH.bahnhof.forEach(([x, y, n]) => { if (!n) return; let b = null; SEG.forEach(s => { if (s.netz !== "bahn") return; const [d, m] = naheM(s.e.p, x, y); if (d < 90 && (!b || d < b[0]) && m >= s.a - 1 && m <= s.b + 1) b = [d, s, m]; }); if (b) { const o = { art: "halt", name: n, seg: b[1], m: Math.max(b[1].a + 40, Math.min(b[1].b - 40, b[2])), x, y }; b[1].marken.push(o); PLATZ.push(o); } });
      /* Signale vor jedem Ende einer längeren Strecke und dazwischen alle 1500 m, je Richtung */
      SEG.forEach(s => { if (s.len < 170) return; const n = Math.max(1, Math.round(s.len / 1500)); [1, 0].forEach(hin => { for (let i = 1; i <= n; i++) { const d = (s.len * i) / n - 45; s.marken.push({ art: "signal", id: `${s.nr}/${hin}/${i}`, hin, seg: s, m: hin ? s.a + d : s.b - d, rot: false }); } }); });
    }
    /* ---- Wasser ---- */
    ROH.wasser.forEach(([art, p]) => { const e = linieAus(p, 2); e.nass = true; strecke("wasser", art, e, 0, e.len, 30); });
    ROH.hafen.forEach(([x, y, n]) => { let b = null; SEG.forEach(s => { if (s.netz !== "wasser") return; const [d, m] = naheM(s.e.p, x, y); if (!b || d < b[0]) b = [d, s, m]; }); const o = { art: "hafen", name: n, seg: b[1], m: Math.max(45, Math.min(b[1].len - 45, b[2])), x, y }; b[1].marken.push(o); PLATZ.push({ ...o, art: "name", name: "Hafen " + n }, o); });
    const SCHLEUSE = ROH.schleuse.map(([x, y, name, doppel]) => { let b = null; SEG.forEach(s => { if (s.art !== "fluss") return; const [d, m] = naheM(s.e.p, x, y); if (!b || d < b[0]) b = [d, s, m]; }); const n = doppel ? 2 : 1; return { name, seg: b[1], n, m: b[2], stand: Array(n).fill(0), wechsel: Array(n).fill(0), tore: Array.from({ length: n + 1 }, () => ({ zu: true })) }; });
    const kammer = () => Math.max(56, 520 / f); /* Länge einer Kammer in Metern */
    SCHLEUSE.forEach(S => S.tore.forEach((o, i) => { Object.assign(o, { art: "tor", S, i, seg: S.seg }); S.seg.marken.push(o); }));
    const setzeTore = () => SCHLEUSE.forEach(S => { const l = kammer(), h = (S.n * l) / 2, m = Math.max(h + 60, Math.min(S.seg.len - h - 60, S.m)); S.tore.forEach((o, i) => (o.m = m - h + i * l)); });
    /* ---- Flug: echte Piste und Rollwege, dazu Standplätze und Luftstrassen (erfunden) ---- */
    const PA = ROH.flug.piste[0].slice(0, 2), PB = ROH.flug.piste[0].slice(-2), pr = [(PB[0] - PA[0]) / hyp(PB[0] - PA[0], PB[1] - PA[1]), (PB[1] - PA[1]) / hyp(PB[0] - PA[0], PB[1] - PA[1])], STAND = [];
    {
      const e = linieAus([...PA, ...PB], 1); strecke("flug", "piste", e, 0, e.len, 20, { ein: 1 });
      ROH.flug.rollweg.map(p => linieAus(p, 3)).sort((a, b) => b.len - a.len).forEach((e, i, RW) => { if (i) return strecke("flug", "rollweg", e, 0, e.len, 26);
        const n = 6, ab = naheM(e.p, RW[1].p[0], RW[1].p[1])[1], t0 = ab + 70, S = [0, ab, ...Array.from({ length: n }, (_, j) => t0 + j * 105), e.len]; for (let j = 1; j < S.length; j++) strecke("flug", "rollweg", e, S[j - 1], S[j], 26);
        for (let j = 0; j < n; j++) { const c = beiM(e.p, t0 + j * 105), q = [c[0] + pr[1] * 95, c[1] - pr[0] * 95], g = linieAus([...q, ...c], 3); STAND.push(strecke("flug", "stand", g, 0, g.len, 26)); } });
      const N = { B: PB, A: PA, a: [PA[0] - pr[0] * 1500, PA[1] - pr[1] * 1500], w: [1500, 3400], n1: [7900, 6900], n2: [10300, 9700], n3: [8200, 11400], n4: [4200, 9200] }, luft = (n, ...P) => { const e = linieAus(P.flatMap(q => (typeof q === "string" ? N[q] : q)), 1); return strecke("flug", n, e, 0, e.len, 40, { ein: 1 }); };
      luft("luft", "B", [4700, 4900], "n1"); luft("luft", "n1", "n2"); luft("luft", "n2", "n3"); luft("luft", "n1", [6200, 8600], "n4"); luft("luft", "n3", "n4"); luft("luft", "n4", [2300, 6800], "w"); luft("anflug", "w", [1700, 2500], "a", "A");
      luft("schlaufe", "w", [900, 3900], [700, 4700], [1300, 5200], [1900, 4700], "w");
      const H0 = [PA[0] + 330 + pr[1] * 230, PA[1] + 330 - pr[0] * 230], HP = [["Flugplatz Thun", ...H0], ...ROH.flug.heli.map((p, i) => [["Spital Thun", "Heiligenschwendi", "Einigen Kander", "Wimmis"][i] || "Platz " + i, ...p])], hl = (a, b) => { const e = linieAus([a[1], a[2], b[1], b[2]], 1); strecke("heli", "heli", e, 0, e.len, 30); };
      HP.slice(1).forEach(h => hl(HP[0], h)); hl(HP[1], HP[2]); hl(HP[3], HP[4]); hl(HP[2], HP[3]);
      HP.forEach(([n, x, y]) => PLATZ.push({ art: "heli", name: "Platz H " + n, x, y })); PLATZ.push({ art: "flug", name: "Flugplatz Thun", x: STAND[2].e.p[0], y: STAND[2].e.p[1] });
    }
    ORTE.forEach(o => PLATZ.push({ art: "strasse", name: o.n, x: o.x, y: o.y }));

    /* ---------- Weg eines Fahrzeugs aus Strecken ---------- */
    const neuerWeg = v => Object.assign(v, { K: [], E: [], Q: [], N: [], C: [], kette: [], marken: [], i: 0 });
    function haenge(v, s, hin) {
      const w = KERN.weg(R, f, s.e), i = stelle(s.e, w, hin ? s.a : s.b), j = stelle(s.e, w, hin ? s.b : s.a), K = v.K, ab = K.length;
      const schieb = (k, e, q, n) => { let c = -1; for (let u = K.length - 1; u >= Math.max(0, K.length - 7); u--) if (K[u] === k) { c = u; break; } if (c >= 0) { K.length = v.E.length = v.Q.length = v.N.length = c + 1; v.marken = v.marken.filter(o => o.i <= c); return c; } K.push(k); v.E.push(e); v.Q.push(q || null); v.N.push(n || 1); return K.length - 1; };
      if (K.length && K[K.length - 1] !== w.K[i] && R.richtung(K[K.length - 1], w.K[i]) < 0) { const a = R.mitte(K[K.length - 1]), b = R.mitte(w.K[i]), z = KERN.weg(R, f, { nr: 5e6 + K[K.length - 1] * 7 + (w.K[i] % 7), k: 2, eb: [], p: [a[0] / f, a[1] / f, b[0] / f, b[1] / f], len: hyp(a[0] - b[0], a[1] - b[1]) / f, geht: [null, null] }); z.K.forEach((k, q) => schieb(k, 0, z.Q[q], 1)); }
      const ST = new Map(); s.marken.forEach(o => { if (o.hin !== undefined && o.hin !== (hin ? 1 : 0)) return; const q = platzK(s.e, w, o); (ST.get(q) || ST.set(q, []).get(q)).push(o); });
      const glied = { s, hin, i0: ab }; v.kette.push(glied);
      for (let q = i; hin ? q <= j : q >= j; q += hin ? 1 : -1) { const ri = q === i ? null : hin ? w.Q[q] : w.Q[q + 1] && [-w.Q[q + 1][0], -w.Q[q + 1][1]], n = schieb(w.K[q], w.E[q], ri, w.N ? (hin ? w.N[q] : w.N[q + 1]) || w.N[q] : 1); if (ST.has(q)) ST.get(q).forEach(o => v.marken.some(m => m.o === o && m.i === n) || v.marken.push({ i: n, o })); }
      for (let u = 1; u < K.length; u++) if (R.richtung(K[u], K[u - 1]) < 0) { /* sollte nicht vorkommen */ v.bruch = true; }
      glied.i0 = Math.min(ab, K.length - 1); messe(v, Math.max(0, Math.min(ab - 1, K.length - 1)));
    }
    const gliedBei = (v, i) => { let n = v.kette.length - 1; while (n > 0 && v.kette[n].i0 > i) n--; return n; };
    const kopf = v => { let i = v.i; while (i + 1 < v.K.length && v.C[i + 1] <= v.s + v.L / 2) i++; return i; };
    /* Strecke nach dem Ende der Kette: was die Weiche, der Pilot oder der Plan sagt */
    const WEICHE = new Map(), wKey = (s, z) => s.nr * 2 + z;
    function naechsteStrecke(v) {
      const g = v.kette[v.kette.length - 1], z = g.hin ? 1 : 0; let L = wahl(g.s, z); if (!L.length) return null;
      if (v.w === "bahn") return L[Math.min(L.length - 1, WEICHE.get(wKey(g.s, z)) ?? gerade(L))];
      if (v.plan && v.plan.length) { const p = v.plan[0], o = L.find(q => q[0] === p[0] && (q[1] === 0) === !!p[1]); if (o) { v.plan.shift(); return o; } v.plan = null; v.ziel = null; }
      if (v.w === "flug" && g.s.netz === "flug") {
        if (g.s.art === "piste") return L.find(o => o[0].art === (v.gelandet ? "rollweg" : "luft"));
        if (g.s.art === "luft" && L.some(o => o[0].art === "anflug") || g.s.art === "schlaufe") return L.find(o => o[0].art === (v.frei && !v.gelandet ? "anflug" : "schlaufe"));
        if ((g.s.art === "stand" && g.hin) || (g.s.art === "rollweg" && !v.gelandet && L.some(o => o[0].art === "piste") === false)) return L.filter(o => o[0].art === "rollweg" && (o[0].A.nr !== o[0].B.nr)).sort((a, b) => { const d = o => { const n = o[1] ? o[0].A : o[0].B; return hyp(n.x - PA[0], n.y - PA[1]); }; return d(a) - d(b); })[0];
        if (g.s.art === "rollweg" && v.gelandet && v.lenk) { const o = L.find(q => q[0].art === "stand" && q[2] * v.lenk > 12 && !FZ.some(w => w !== v && w.w === "flug" && w.kette && w.kette.length && w.kette[gliedBei(w, w.i)].s === q[0])); if (o) { v.lenk = null; return o; } }
        if (g.s.art === "rollweg" || g.s.art === "stand") { L = L.filter(o => o[0].art !== "stand" && o[0].art !== "luft"); if (!L.length) return null; }
      }
      if (v.lenk != null && L.length > 1) { const P = L.filter(o => (v.lenk ? o[2] * v.lenk > 12 : Math.abs(o[2]) < 25)); if (P.length) { const o = P.reduce((a, b) => (Math.abs(a[2] - v.lenk * 60) < Math.abs(b[2] - v.lenk * 60) ? a : b)); v.lenk = null; return o; } }
      return L[gerade(L)];
    }
    function weiterW(v, weit = 2600) {
      /* Helikopter und Zeppelin fliegen von Platz zu Platz: erst dort beginnt die nächste Strecke */
      if (v.netz === "heli") { if (!v.kette.length || v.ende - v.s > 5 || !((v.faehrt && v.steht > 0) || (v.plan && v.plan.length))) return; const o = naechsteStrecke(v); if (!o) return; neuerWeg(v); haenge(v, o[0], o[1] === 0); v.s = 5; v.i = 0; return; } for (let n = 0; n < 14 && v.ende - v.s < weit; n++) { const o = naechsteStrecke(v); if (!o) break; const e = v.ende; haenge(v, o[0], o[1] === 0); if (v.ende <= e && n > 8) break; } }
    /* alles nach der Strecke, auf der die Spitze steht, vergessen und neu wählen */
    function neuWaehlen(v) { const n = gliedBei(v, kopf(v)); if (n + 1 < v.kette.length) { const i = Math.max(kopf(v) + 1, v.kette[n + 1].i0); v.kette.length = n + 1; v.K.length = v.E.length = v.Q.length = v.N.length = Math.min(v.K.length, i); v.marken = v.marken.filter(m => m.i < v.K.length); messe(v, Math.max(0, v.K.length - 1)); v.s = Math.min(v.s, v.ende - 0.01); } weiterW(v); }
    /* Vergangenes vergessen */
    function kuerzeW(v) { let h = v.i; while (h > 0 && v.C[h] > v.s - v.L - 200) h--; if (h < 40) return; const n = h - 2, r = v.s - v.C[v.i]; [v.K, v.E, v.Q, v.N].forEach(l => l.splice(0, n)); v.i -= n; v.marken = v.marken.filter(m => (m.i -= n) >= 0); v.kette.forEach(g => (g.i0 = Math.max(0, g.i0 - n))); while (v.kette.length > 1 && v.kette[1].i0 === 0) v.kette.shift(); v.C = []; messe(v); v.s = v.C[v.i] + r; }
    /* auf eine Strecke stellen: Meter m, Richtung hin; hinten genug Platz für die ganze Länge */
    function stelleAuf(v, s, m, hin) {
      const w = KERN.weg(R, f, s.e), k = w.K[stelle(s.e, w, m)], L = [[s, hin]]; let n = 0;
      for (;;) { neuerWeg(v); L.forEach(g => haenge(v, ...g)); const i = v.K.lastIndexOf(k); v.i = Math.max(0, i); v.s = v.C[v.i] + 75; if (v.s >= v.L / 2 + 4 || n++ > 5) break; const [a, h] = L[0], W = wahl(a, h ? 0 : 1).filter(o => !o[0].ein); if (!W.length) { v.s = Math.min(v.ende - 1, v.L / 2 + 4); break; } const o = W[gerade(W)]; L.unshift([o[0], o[1] === 1]); }
      v.s = Math.max(1, Math.min(v.s, v.ende - 1)); v.i = bei(v, v.s); weiterW(v);
    }
    const lageM = v => { const g = v.kette[gliedBei(v, v.i)], w = KERN.weg(R, f, g.s.e), q = w.K.indexOf(v.K[v.i]), n = w.K.length; return { s: g.s, hin: g.hin, m: q < 0 ? (g.s.a + g.s.b) / 2 : (g.s.e.len * (q + 0.5)) / n }; };
    /* Umkehren: derselbe Weg rückwärts */
    function wendeW(v) {
      const k = v.K[v.i], r = v.C[v.i] + teil(v, v.i).len - v.s, a = gliedBei(v, Math.max(0, (() => { let i = v.i; while (i > 0 && v.C[i] > v.s - v.L / 2) i--; return i; })())), b = gliedBei(v, kopf(v)), L = v.kette.slice(a, b + 1).reverse().map(g => [g.s, !g.hin]); if (L.some(g => g[0].ein)) return false;
      neuerWeg(v); L.forEach(g => haenge(v, ...g)); const i = v.K.indexOf(k); v.i = Math.max(0, i); v.s = Math.max(Math.min(v.L / 2, v.ende / 2), Math.min(v.ende - 1, v.C[v.i] + r)); v.i = bei(v, v.s); v.plan = null; v.ziel = null; weiterW(v); return true;
    }

    /* ---------- Bahn: wer steht auf welcher Kachel ---------- */
    const BAHNBELEGT = new Map();
    const eigeneZuege = () => FZ.filter(v => v.w === "bahn"), alleZuege = () => [...zuege, ...eigeneZuege()];
    function belegeBahn() { BAHNBELEGT.clear(); for (const z of alleZuege()) { let i = z.i; while (i > 0 && z.C[i] > z.s - z.L / 2) i--; for (; i < z.K.length && z.C[i] < z.s + z.L / 2; i++) { const L = BAHNBELEGT.get(z.K[i]); L ? L.push([z, i]) : BAHNBELEGT.set(z.K[i], [[z, i]]); } } }
    const gleich = (v, j, o, i) => (j + 1 < v.K.length && i + 1 < o.K.length && v.K[j + 1] === o.K[i + 1]) || (j > 0 && i > 0 && v.K[j - 1] === o.K[i - 1]);
    /* stört ein anderer Zug auf der Kachel j meines Wegs? Gegenzug nur, wo es nur ein Gleis gibt */
    const stoert = (v, j) => { const L = BAHNBELEGT.get(v.K[j]); return L && L.find(([o, i]) => o !== v && !((v.N[j] || 1) > 2 && !!o.grau !== !!v.grau) && (gleich(v, j, o, i) || (v.N[j] || 1) < 2)); };
    /* Ein Signal ist rot, wenn das Stellwerk es sagt oder wenn der Abschnitt dahinter besetzt ist */
    function signalRot(v, m) { if (m.o.rot) return "rot"; let j = m.i + 1; const bis = v.C[m.i] + 2600; for (; j < v.K.length && v.C[j] < bis; j++) { if (v.marken.some(q => q !== m && q.o.art === "signal" && q.i === j)) break; if (stoert(v, j)) return "besetzt"; } return null; }
    const grauFrei = z => { let fr = 1e9; const vorn = z.s + z.L / 2; for (let j = z.i; j < z.K.length && z.C[j] - vorn < 900; j++) { const L = BAHNBELEGT.get(z.K[j]); if (L) for (const [o, i] of L) if (o !== z && !o.grau && (z.N[j] || 1) < 3 && (gleich(z, j, o, i) || (z.N[j] || 1) < 2)) { const d = z.C[j] - vorn - 60; if (d > -150) fr = Math.min(fr, Math.max(0, d)); } } return fr; };
    const tempoZug = { IC: [10, 3], Regio: [7, 2], Güterzug: [5, 2] };
    function bahnGrenze(v) {
      let frei = 1e9, warum = null, lim = 7; const vorn = v.s + v.L / 2, halt = (d, w) => { if (d < frei) { frei = d; warum = w; } };
      if (v.frei !== undefined && v.frei < 1e8) halt(v.frei, "Der Bahnübergang ist besetzt");
      for (let j = v.i; j < v.K.length && v.C[j] - vorn < 1700; j++) { const d = v.C[j] - vorn; if (d > -40 || j > v.i) { const o = stoert(v, j); if (o && !(o[0] !== v && v.C[j] < v.s)) halt(d - 40, "Vor dir steht ein Zug"); } if (d < 60 && v.E[j] === -1) lim = Math.max(lim, 10); }
      for (const m of v.marken) { const d = v.C[m.i] + 75 - vorn; if (m.o.art === "signal" && d > -30 && d < 1700) { const r = signalRot(v, m); m.o.zeigt = r; m.o.zeit = spielzeit; if (r) halt(d - 14, r === "rot" ? "Das Signal ist rot" : "Signal rot: Der Abschnitt ist besetzt"); } else if (m.o.art === "halt" && Math.abs(v.C[m.i] + 75 - v.s) < 420) lim = Math.min(lim, 4); }
      /* Kurve und abzweigende Weiche */
      const i = Math.max(1, v.i), a = v.i > 0 && R.richtung(v.K[i - 1], v.K[i]), b = i + 3 < v.K.length && R.richtung(v.K[i + 2], v.K[i + 3]); if (a >= 0 && b >= 0 && a !== false && b !== false) { const A = R.ri[a], B = R.ri[b]; if (A && B && A[0] * B[0] + A[1] * B[1] < 0.3) lim = Math.min(lim, 5); }
      const n = gliedBei(v, kopf(v)), g = v.kette[n], h = v.kette[n + 1]; if (h && h.i0 < v.K.length && v.C[h.i0] - vorn < 300) { const L = wahl(g.s, g.hin ? 1 : 0), o = L.find(q => q[0] === h.s); if (o && Math.abs(o[2]) > 8 && L.length > 1) lim = Math.min(lim, 4); /* Weiche von der anderen Seite: Steht sie zu mir? */ const z = h.hin ? 0 : 1, r = wahl(h.s, z), st = WEICHE.get(wKey(h.s, z)) ?? gerade(r.length ? r : [[0, 0, 0]]); if (r.length > 1 && r[Math.min(st, r.length - 1)][0] !== g.s) { halt(v.C[h.i0] - vorn - 90, "Die Weiche steht falsch"); v.falsch = { s: h.s, z, soll: r.findIndex(q => q[0] === g.s) }; } else v.falsch = null; }
      halt(v.ende - vorn - 12, "Das Gleis ist zu Ende"); if (v.haltBei) { const m = v.marken.find(q => q.o === v.haltBei); m ? (v.C[m.i] + 75 - v.s < -40) ? (v.haltBei = null) : halt(Math.max(0, v.C[m.i] + 75 - v.s), "Halt in " + v.haltBei.name) : (v.haltBei = null); }
      return { frei, warum: frei < 260 ? warum : null, lim: lim * 20 };
    }

    /* ---------- Schiffe ---------- */
    const SCHIFF = { Paddelboot: [1, 2, 54, 14], Segelboot: [1, 6, 90, 30, 1], Yacht: [1, 10, 160, 46], Frachtschiff: [2, 8, 340, 74], Sandschiff: [2, 8, 340, 74], Flusskreuzer: [2, 8, 380, 74], Passagierschiff: [2, 8, 340, 74], "Autofähre": [3, 8, 260, 84], Containerschiff: [3, 10, 460, 90, 1], Kreuzfahrtschiff: [3, 10, 560, 104, 1], Kontrollschiff: [1, 12, 115, 38] }; /* Breite in Feldern, Höchsttempo in Feldern (1 = 5 km/h), Länge und Breite in Einheiten, hoch */
    const GRENZE = { see: 8, kanal: 3, fluss: 10, hafen: 2, kammer: 2 }, BREIT = { see: 10, kanal: 3, fluss: 4 };
    const graueSchiffe = [], alleSchiffe = () => [...graueSchiffe, ...FZ.filter(v => v.w === "wasser")];
    const KLAPP = new Map(); /* Kachel → Zeit, so lange bleibt die Brücke offen */
    const bruecke = (v, j) => { const k = v.K[j], t = kachel(k), a = j > 0 ? R.richtung(k, v.K[j - 1]) : -1, b = j + 1 < v.K.length ? R.richtung(k, v.K[j + 1]) : -1; if (!t || j < 1) return -9; for (const e of [1, 0]) { const A = t["s" + e]; if (!A) continue; const L = []; A.forEach((w, d) => { if (w && (w & 15) < 7) L.push(d); }); if (L.length > 1 && !L.includes(a) && !L.includes(b)) return e; } return -9; };
    let wasserBelegt = new Map();
    function belegeWasser() { wasserBelegt.clear(); for (const v of alleSchiffe()) { if (!v.K || v.rampe) continue; let i = v.i; while (i > 0 && v.C[i] > v.s - v.L / 2) i--; for (; i < v.K.length && v.C[i] < v.s + v.L / 2; i++) { const L = wasserBelegt.get(v.K[i]); L ? L.push([v, i]) : wasserBelegt.set(v.K[i], [[v, i]]); } } }
    /* Am Ufer anlegen, aber nicht auf der Strasse daneben: ist dort kein Wasser mehr, bleibt das Schiff in der Mitte */
    const amUfer = (v, z, q) => { if (v.uferBei !== v.s || v.uferStand !== stand) { const p = punkt(v, v.s), b = boden(R.bei(p.x - p.ty * z * (q + v.b / 2 - 6), p.y + p.tx * z * (q + v.b / 2 - 6))); if (b === undefined) return q; v.uferBei = v.s; v.uferStand = stand; v.ufer = b === 1 ? q : -8; } return v.ufer; };
    function wasserGrenze(v) {
      let frei = 1e9, warum = null; const vorn = v.s + v.L / 2, halt = (d, w) => { if (d < frei) { frei = Math.max(0, d); warum = w; } }, g = v.kette[gliedBei(v, v.i)], art = g.s.art; let lim = GRENZE[art]; if (art === "fluss" && !g.hin) lim = 8;
      if (HOCHW.nebel) lim = Math.min(lim, 2);
      for (let j = v.i; j < v.K.length && v.C[j] - vorn < 520; j++) {
        const d = v.C[j] - vorn, L = wasserBelegt.get(v.K[j]);
        if (L) for (const [o, i] of L) { if (o === v) continue; const br = BREIT[(v.kette[gliedBei(v, j)] || g).s.art], anleg = o.v < 1 && (v.b + o.b <= br || (o.marken && o.marken.some(m => m.o.art === "hafen" && Math.abs(o.C[m.i] + 75 - o.s) < 260))); if (anleg) { if (v.C[j] < v.s + 700) v.vorbei = spielzeit + 1.5; } else if (gleich(v, j, o, i)) { const os = v.C[j] + (o.s - o.C[i]); if (os > v.s + 1) halt(os - o.L / 2 - vorn - 40, "Vor dir ist ein Schiff"); } else { const ab = (v.kette[gliedBei(v, j)] || g).s.art; if (v.b + o.b > BREIT[ab] && v.C[j] > v.s) halt(d - 50, "Zu schmal zum Kreuzen"); } }
        if (v.hoch) { const e = bruecke(v, j); if (e > -9 && d < 480) { KLAPP.set(v.K[j], spielzeit + 1.5); const B = V.belegt.get(V.key(v.K[j], e)); if (B && B.length && d > -20) halt(d - 30, "Die Klappbrücke geht auf"); } }
      }
      for (const m of v.marken) { const d = v.C[m.i] + 75 - vorn, o = m.o; if (o.art === "hafen" && Math.abs(v.C[m.i] + 75 - v.s) < 260) lim = Math.min(lim, 2); if (o.art === "tor" && v.typ !== "Kontrollschiff") { if (d > -20 && o.zu) halt(d - 12, "Das Schleusentor ist zu"); if (Math.abs(v.C[m.i] + 75 - v.s) < v.L / 2 + 160) lim = Math.min(lim, 2); } }
      if (v.haltBei) { const m = v.marken.find(q => q.o === v.haltBei); m ? (v.C[m.i] + 75 - v.s < -40) ? (v.haltBei = null) : halt(Math.max(0, v.C[m.i] + 75 - v.s), "Anlegen in " + v.haltBei.name) : (v.haltBei = null); }
      v.quer = v.v < 1 && !v.faehrt ? (g.hin ? 1 : -1) * amUfer(v, g.hin ? 1 : -1, { kanal: 42, fluss: 40, see: 58 }[art]) : v.vorbei > spielzeit ? (g.hin ? -1 : 1) * { kanal: 34, fluss: 30, see: 62 }[art] : { kanal: 10, fluss: 18, see: 42 }[art];
      halt(v.ende - vorn - 8, "Hier endet der Wasserweg"); return { frei, warum: frei < 200 ? warum : null, lim: lim * 5 };
    }
    /* Schleuse: Ein Tor geht nur auf, wenn das Wasser auf beiden Seiten gleich hoch steht. Zu nur, wenn kein Schiff darin ist. */
    const niveau = (S, i) => (i < 0 ? 0 : i >= S.n ? 1 : S.stand[i]);
    const torDarf = (S, i) => niveau(S, i - 1) === niveau(S, i) && !(i > 0 && S.wechsel[i - 1] > 0) && !(i < S.n && S.wechsel[i] > 0);
    const imTor = o => alleSchiffe().some(v => v.K && v.marken && v.marken.some(m => m.o === o && Math.abs(v.C[m.i] + 75 - v.s) < v.L / 2 + 10));
    const wache = S => FZ.find(v => { if (v.typ !== "Kontrollschiff") return false; const p = R.f ? punkt(v, v.s) : null; v.i = p.i; return S.tore.some(o => { const q = beiM(S.seg.e.p, o.m); return hyp(q[0] * f - p.x, q[1] * f - p.y) < 1100; }); });
    function tor(S, i) { const o = S.tore[i]; if (!wache(S)) return "Das Kontrollschiff muss direkt vor oder hinter der Schleuse sein."; if (o.zu) { if (!torDarf(S, i)) return "Das Wasser steht nicht gleich hoch. Zuerst das Wasser wechseln."; o.zu = false; return null; } if (imTor(o)) return "Im Tor ist ein Schiff."; o.zu = true; return null; }
    function wechsle(S, i) { if (!wache(S)) return "Das Kontrollschiff muss direkt vor oder hinter der Schleuse sein."; if (!S.tore[i].zu || !S.tore[i + 1].zu) return "Zuerst beide Tore schliessen."; if (S.wechsel[i] > 0) return "Das Wasser wechselt schon."; S.wechsel[i] = 2 * T(); return null; }

    /* ---------- Flug ---------- */
    const FLUG = { Helikopter: [1, 0, 110], Propeller: [2, 1, 100, 100, 1], Zeppelin: [3, 0, 300], A320: [10, 2, 330, 140, 1], A350: [10, 2, 440, 140, 1], A380: [10, 2, 480, 140, 1], Antonov: [10, 2, 500, 140, 2], Beluga: [10, 2, 400, 140, 2] }; /* höchstens und mindestens in Feldern (100 km/h), Länge, Abheben bei km/h, Schlepper */
    const SCHLEPPER = 3, frei0 = () => SCHLEPPER - FZ.reduce((n, v) => n + (v.schlepp ? FLUG[v.typ][4] : 0), 0);
    const inLuft = v => v.w === "flug" && (v.hoch > 0 || v.netz === "heli" && v.v > 0.5), artVon = v => v.kette[gliedBei(v, v.i)].s.art, pisteFrei = v => !FZ.some(o => o !== v && o.w === "flug" && o.K && (artVon(o) === "piste" || (artVon(o) === "anflug" && o.frei) || (o.frei && o.wartetStart)));
    function flugGrenze(v, dt) {
      const g = v.kette[gliedBei(v, v.i)], art = g.s.art, F1 = FLUG[v.typ], vorn = v.s + v.L / 2; let frei = 1e9, warum = null, lim = 40, soll = Math.min(40, v.tempo * 10); const halt = (d, w) => { if (d < frei) { frei = Math.max(0, d); warum = w; } };
      const ende = n => { const h = v.kette[n + 1]; return h ? v.C[Math.min(h.i0, v.C.length - 1)] : v.ende; }, n = gliedBei(v, v.i), rest = ende(n) - v.s;
      if (v.netz === "heli") { const a = v.s - v.C[g.i0], b = rest, k = Math.max(0, Math.min(a, b)); v.hoch = k < 8 ? 0 : Math.min(HOCHW.nebel ? 200 : 300, k / f * 0.9); halt(v.ende - v.s - 1, "Landeplatz"); lim = F1[0] * 100; soll = Math.min(lim, v.tempo * 100, 30 + frei / f * 1.2, 40 + a / f * 2); return { frei, warum: frei < 80 ? warum : null, lim, soll }; }
      if (art === "stand" || art === "rollweg") {
        v.hoch = 0; v.gelandet = v.gelandet && art !== "stand"; if (art === "rollweg") { if (v.schlepp) { v.schlepp = false; v === akt() && melde("Der Schlepper hängt ab."); } } else if (!v.schlepp) { halt(0, F1[4] > 1 ? "Braucht zwei Schlepper" : "Braucht einen Schlepper"); }
        if (v.schlepp) soll = Math.min(50, v.tempo * 10);
        /* vor der Piste halten */
        const h = v.kette[n + 1]; if (h && h.s.art === "piste" || (g.s.B === SEG.find(s => s.art === "piste").A && g.hin)) { v.wartetStart = rest < 700; if (!v.frei) halt(ende(n) - vorn - 30, "Warten auf die Startfreigabe"); }
        for (const o of FZ) if (o !== v && o.w === "flug" && o.K && !o.hoch && o.netz !== "heli" && artVon(o) !== "stand") { const p = punkt(v, v.s), q = punkt(o, o.s); v.i = p.i; o.i = q.i; const dx = q.x - p.x, dy = q.y - p.y; if (dx * p.tx + dy * p.ty > 0 && hyp(dx, dy) < (v.L + o.L) / 2 + 60 && Math.abs(dx * p.ty - dy * p.tx) < 130 && (art !== "stand" || artVon(o) === "rollweg")) halt(0, "Vor dir steht ein Flugzeug"); }
      } else if (art === "piste") {
        v.wartetStart = false; if (v.gelandet) { soll = Math.max(30, v.v - (22 / T()) * dt * (rest < 900 ? 2 : 1)); v.hoch = 0; if (v.v <= 41) soll = 40; v.jetzt = 1; } else { soll = v.v + (20 / T()) * dt * (rest < 2200 ? 2.4 : 1.6); v.jetzt = 1; if (v.v > F1[3]) { v.hoch = Math.min(60, (v.hoch || 0) + (40 / T()) * dt); soll = Math.min(soll, F1[1] * 100); } }
        lim = 400;
      } else {
        v.frei = art === "anflug" ? v.frei : art === "luft" && v.frei && !v.landet ? null : v.frei; lim = F1[0] * 100; const max = HOCHW.nebel ? 400 : 100 * (v.hoeheSoll || 3); soll = Math.max(F1[1] * 100, Math.min(lim, v.tempo * 100));
        if (art === "anflug") { v.gelandet = rest < 60 ? true : v.gelandet; soll = Math.max(F1[3] + 10, Math.min(soll, F1[3] + 10 + rest / f * 0.12)); v.hoch = Math.max(2, Math.min(v.hoch, rest / f * 0.17)); } else v.hoch += Math.max(-1, Math.min(1, (max - v.hoch) / 20)) * (100 / T()) * dt;
        /* einspurige Luftstrasse: wer zu nah aufschliesst, wird langsamer */
        for (const o of FZ) if (o !== v && o.w === "flug" && o.hoch > 0 && o.K && o.kette[gliedBei(o, o.i)].s === g.s && o.netz !== "heli") { const d = (o.s - o.C[o.kette[gliedBei(o, o.i)].i0]) - (v.s - v.C[g.i0]); if (d > 0 && d < 1500) { soll = Math.max(F1[1] * 100, Math.min(soll, o.v)); warum = "Vor dir fliegt jemand"; frei = 199; return { frei: 1e9, warum, lim, soll }; } }
      }
      return { frei, warum: frei < 150 ? warum : null, lim, soll };
    }

    /* ---------- ein Zeitschritt für alle ---------- */
    const HOCHW = { nebel: false };
    function schrittW(v, dt) {
      if (v.w === "strasse" || v.w === "fuss" || !v.K) return; v.i = bei(v, v.s); weiterW(v); kuerzeW(v);
      if (v.steht0 > 0) { v.steht0 -= dt; v.v = 0; v.steht = (v.steht || 0) + dt; return; }
      let g, soll, frei; const Z = T();
      if (v.w === "bahn") {
        g = bahnGrenze(v); frei = g.frei; const [, auf] = tempoZug[v.art], b = 40 / Z; soll = v.faehrt ? Math.min(v.tempo * 20, g.lim, 6 + 3.6 * 0.85 * Math.sqrt((2 * b * Math.max(0, frei)) / f / 3.6)) : 0;
        if (frei < -20 && v.v > 25 && v.faehrt) { v.v = 0; v.steht0 = 2 * Z; v.zwang = (v.zwang || 0) + 1; melde(`${v.name}: Zwangsbremsung. ${g.warum || ""}`); return; }
        v.v = Math.max(0, v.v + Math.max(-b * dt * (soll > 0 ? 1.4 : 1), Math.min((auf * 20 * dt) / Z, soll - v.v)));
      } else if (v.w === "wasser") { g = wasserGrenze(v); frei = g.frei; soll = v.faehrt ? Math.min(v.tempo * 5, g.lim, 3 + frei * 0.5) : 0; v.v += Math.max(-(60 * dt) / Z, Math.min((20 * dt) / Z, soll - v.v)); }
      else { g = flugGrenze(v, dt); frei = g.frei; soll = v.faehrt || v.hoch > 0 ? g.soll : 0; const l = v.hoch > 0 && v.netz !== "heli"; v.v = v.jetzt ? soll : v.v + Math.max(-((l ? 160 : 60) * dt) / Z, Math.min(((l ? 160 : v.netz === "heli" ? 60 : 20) * dt) / Z, soll - v.v)); v.jetzt = 0; }
      if (frei < 1) v.v = 0; v.warum = v.faehrt ? g.warum : null; v.s += Math.min((v.v / 3.6) * f * dt, Math.max(0, frei)); v.s = Math.min(v.s, v.ende - 0.01); v.i = bei(v, v.s);
      if (v.v < 0.5) { v.steht = (v.steht || 0) + dt; if (v.faehrt && g.warum && !v.haltBei) v.gewartet = (v.gewartet || 0) + dt; } else v.steht = 0;
      if (v.haltBei && frei < 2 && v.marken.some(m => m.o === v.haltBei && Math.abs(v.C[m.i] + 75 - v.s) < (v.w === "wasser" && v.ende - v.s < v.L / 2 + 14 ? v.L / 2 + 60 : 6))) { v.faehrt = false; v.v = 0; v.bei = v.haltBei; v.haltBei = null; melde(`${v.name} hält in ${v.bei.name}.`); zeige(); } if (v.v > 2) v.bei = null;
      if (v.netz === "heli" && v.faehrt && frei < 4 && v.ende - v.s < 6 && !(v.plan && v.plan.length)) { v.faehrt = false; v.v = 0; v.hoch = 0; const p = punkt(v, v.s), q = PLATZ.filter(o => o.art === "heli").sort((a, b) => hyp(a.x * f - p.x, a.y * f - p.y) - hyp(b.x * f - p.x, b.y * f - p.y))[0]; melde(`${v.name} ist gelandet: ${q.name}.`); v.ziel = null; zeige(); }
      if (v.w === "wasser" && v.zielM && v.kette.length && !v.haltBei && v.marken.some(m => m.o === v.zielM)) { v.haltBei = v.zielM; v.zielM = null; }
    }
    /* graue Schiffe fahren auf dem See von selbst, wie der graue Verkehr auf der Strasse */
    function graue(n) { graueSchiffe.length = Math.min(graueSchiffe.length, n); const S = SEG.filter(s => s.art === "see" && s.len > 1200); while (graueSchiffe.length < n) { const i = graueSchiffe.length, t = ["Passagierschiff", "Segelboot", "Yacht", "Frachtschiff"][i % 4], q = SCHIFF[t], v = { w: "wasser", grau: true, typ: t, name: "", farbe: GRAU, L: q[2], W: q[3], b: q[0], tempo: Math.min(q[1], 5), faehrt: true, v: 10, i: 0, s: 0, nr: 7000 + i }; const s = S[(i * 5 + 1) % S.length]; stelleAuf(v, s, s.a + s.len * (0.3 + 0.13 * (i % 4)), i % 2 === 0); graueSchiffe.push(v); } }
    function tick(dt) {
      belegeWasser(); for (const S of SCHLEUSE) S.wechsel.forEach((w, i) => { if (w > 0 && (S.wechsel[i] = w - dt) <= 0) { S.wechsel[i] = 0; S.stand[i] = 1 - S.stand[i]; } });
      for (const v of FZ) if (v.w !== "strasse" && v.w !== "fuss") schrittW(v, dt);
      for (const v of graueSchiffe) { v.lenk = v.lenk ?? [-1, 0, 1][Math.floor(Math.random() * 3)]; schrittW(v, dt); if (v.gewartet > 20 || v.ende - v.s - v.L / 2 < 12) { v.gewartet = 0; wendeW(v); } }
      KLAPP.forEach((t, k) => t < spielzeit && KLAPP.delete(k)); ereignisse(dt); fracht(dt); if (fallschirm && (fallschirm.h -= (60 / T()) * dt) < 0) { fallschirm = null; melde("Der Fallschirm ist gelandet."); }
    }
    /* ---------- Ziel wählen: kürzester Weg über das Netz ---------- */
    function fahreZuW(v, x, y, name) {
      if (v.w === "bahn") { melde("Den Weg der Züge bestimmen die Weichen. Öffne «Rollen» und dort das Stellwerk."); return false; } if (v.w === "flug" && v.netz !== "heli") { melde("Rolle zur Piste. In der Luft lenkst du mit den Pfeilen."); return false; }
      const netz = v.w === "wasser" ? "wasser" : "heli"; let ziel = null; SEG.forEach(s => { if (s.netz !== netz) return; const [d, m] = naheM(s.e.p, x, y); if (!ziel || d < ziel.d) ziel = { d, s, m }; }); if (!ziel || ziel.d > 1500) { melde("Dort kommt man nicht hin."); return false; }
      const o = netz === "wasser" ? PLATZ.filter(p => p.art === "hafen").sort((a, b) => hyp(a.x - x, a.y - y) - hyp(b.x - x, b.y - y))[0] : null; if (o && hyp(o.x - x, o.y - y) < 500) Object.assign(ziel, { s: o.seg, m: o.m });
      const n = gliedBei(v, kopf(v)), g = v.kette[n], best = new Map(), vor = new Map(), H = []; let ende = null, ec = 1e18;
      const start = (s, hin, c) => { const k = (hin ? s.B : s.A).nr * 2 + (hin ? 1 : 0) + s.nr * 1000; if (c < (best.get(k) ?? 1e18)) { best.set(k, c); H.push([c, s, hin, k]); return k; } return null; };
      if (g.s === ziel.s && !(o && v.bei === o)) { ende = null; ec = 0; v.plan = []; if (!(g.hin ? ziel.m > lageM(v).m : ziel.m < lageM(v).m)) wendeW(v); } else {
        start(g.s, g.hin, 0); start(g.s, !g.hin, 30); while (H.length) { H.sort((a, b) => b[0] - a[0]); const [c, s, hin, k] = H.pop(); if (c > best.get(k) || c > ec) continue; for (const [t, y2] of (hin ? s.B : s.A).an) { if (t === s) continue; if (t === ziel.s) { const d = c + Math.abs(ziel.m - (y2 ? t.b : t.a)); if (d < ec) { ec = d; ende = [k, t, y2 === 0]; } } const q = start(t, y2 === 0, c + t.len); if (q !== null) vor.set(q, [k, t, y2 === 0]); } }
        if (!ende) { melde("Dorthin gibt es keinen Weg."); return false; } const P = [[ende[1], ende[2]]]; let k = ende[0]; while (vor.has(k)) { const q = vor.get(k); P.unshift([q[1], q[2]]); k = q[0]; } const zurueck = k === ((!g.hin ? g.s.B : g.s.A).nr * 2 + (!g.hin ? 1 : 0) + g.s.nr * 1000); if (zurueck) wendeW(v); v.plan = P;
      }
      const plan = v.plan; v.lenk = null; neuWaehlenMit(v, plan); v.ziel = { x, y, n: name || (o && hyp(o.x - x, o.y - y) < 500 ? o.name : "") }; v.zielM = o && ziel.s === o.seg && ziel.m === o.m ? o : null; v.haltBei = null; v.faehrt = true; if (!v.tempo) v.tempo = 1; if (netz === "heli" && !v.tempo) v.tempo = 1; zeige(); return true;
    }
    function neuWaehlenMit(v, plan) { v.plan = null; const n = gliedBei(v, kopf(v)); if (n + 1 < v.kette.length) { const i = Math.max(kopf(v) + 1, v.kette[n + 1].i0); v.kette.length = n + 1; v.K.length = v.E.length = v.Q.length = v.N.length = Math.min(v.K.length, i); v.marken = v.marken.filter(m => m.i < v.K.length); messe(v, Math.max(0, v.K.length - 1)); v.s = Math.min(v.s, v.ende - 0.01); } v.plan = plan && plan.length ? plan.slice() : null; weiterW(v); }
    function lenkeW(v, r) {
      if (v.w === "bahn") { const n = gliedBei(v, kopf(v)); for (let j = n; j < v.kette.length; j++) { const g = v.kette[j], z = g.hin ? 1 : 0, L = wahl(g.s, z); if (L.length < 2) continue; const i = r < 0 ? 0 : r > 0 ? L.length - 1 : gerade(L); stelleWeiche(g.s, z, i); melde(`Weiche gestellt: ${WINKEL(L, i)}.`); return; } melde("Vor dir kommt lange keine Weiche."); return; }
      v.plan = null; v.ziel = null; v.zielM = null; v.lenk = r; neuWaehlen(v); if (v.lenk != null) { v.lenk = null; melde("Hier gibt es in der Nähe keine solche Abzweigung."); } v.faehrt = true; if (!v.tempo) v.tempo = 1; zeige();
    }
    const WINKEL = (L, i) => (i === gerade(L) ? "geradeaus" : i < gerade(L) ? "nach links" : "nach rechts");
    function stelleWeiche(s, z, i) { const n = z ? s.B : s.A; for (const o of alleZuege()) if (o.kette) for (const g of o.kette) if (g.s === s && (g.hin ? 1 : 0) === z) { const j = o.kette[o.kette.indexOf(g) + 1]; if (j && o.C[j.i0] < o.s + o.L / 2 && o.C[j.i0] > o.s - o.L / 2) { melde("Auf der Weiche steht ein Zug."); return false; } } WEICHE.set(wKey(s, z), i); void n; eigeneZuege().forEach(neuWaehlen); return true; }

    /* ---------- Hindernisse, Baustelle, Unfall, Umzug ---------- */
    const EREIGNIS = [], ARTEN = { fels: ["Felsbrocken auf der Strasse", 5], bau: ["Baustelle", 20], umzug: ["Umzug", 8], unfall: ["Unfall", 400] }; let naechstes = 40, ueberraschung = true;
    function ereignis(art, k, sofort) { const e = { art, k, name: ARTEN[art][0], ab: spielzeit + (sofort ? 0 : 3 * T()), bis: spielzeit + (ARTEN[art][1] + 3) * T(), da: {}, blau: art === "unfall" ? ["polizei", "ambulanz"] : null }; EREIGNIS.push(e); V.sperre.set(k, e); const t = kachel(k); if (t) t.e.forEach(n => gesperrt.add(n)); e.kanten = t ? [...t.e] : []; return e; }
    function ereignisWeg(e) { const i = EREIGNIS.indexOf(e); if (i >= 0) EREIGNIS.splice(i, 1); V.sperre.delete(e.k); e.kanten.forEach(n => gesperrt.delete(n)); }
    function ereignisse(dt) {
      for (const e of [...EREIGNIS]) {
        if (e.blau) { const c = R.mitte(e.k); FZ.forEach(v => { if (v.w === "strasse" && e.blau.includes(v.typ) && v.K && !v.parkt && v.v < 1) { const p = punkt(v, v.s); v.i = p.i; if (hyp(p.x - c[0], p.y - c[1]) < 330) e.da[v.typ] = (e.da[v.typ] || 0) + dt; } }); if (e.blau.every(t => e.da[t] > T())) { ereignisWeg(e); FZ.forEach(v => { if (e.da[v.typ] && v.sirene) { v.sirene = false; v.faehrt = false; v.parkt = true; v.ziel = null; } }); melde("Der Unfall ist versorgt. Die Strasse ist wieder frei."); continue; } }
        if (spielzeit > e.bis) ereignisWeg(e);
      }
      if (!ueberraschung || (naechstes -= dt / T()) > 0) return; naechstes = 60 + 60 * Math.random(); const v = akt(); if (v.w !== "strasse" || !v.faehrt) return; const j = v.i + 14 + Math.floor(Math.random() * 14), k = v.K[j], t = k !== undefined && kachel(k); if (!t || v.E[j] || V.kreuzung(k, 0) || t.g0 || t.s1 || EREIGNIS.length > 2) return; const a = ["fels", "bau", "umzug", "unfall"][Math.floor(Math.random() * 4)]; ereignis(a, k); melde(`Achtung, in 3 Minuten: ${ARTEN[a][0]}. ${a === "unfall" ? "Polizei und Ambulanz müssen hin." : "Such dir einen anderen Weg oder warte."}`);
    }

    /* ---------- Fracht und Leute: laden, umladen, einsteigen ---------- */
    const wo = n => PLATZ.find(p => p.name === n) || PLATZ[0];
    const FRACHT = [
      { name: "Kies", bild: "Kies", von: "Hafen Kieswerk Kanderdelta", nach: "Hafen Thun", mit: ["Sandschiff", "Güterzug", "lastwagen"] }, { name: "Pakete", von: "Spiez Bahnhof", nach: "Steffisburg", mit: ["Güterzug", "Regio", "lieferwagen", "lastwagen", "auto", "Frachtschiff"] },
      { name: "Pizza", von: "Thun Altstadt", nach: "Hünibach", mit: ["pizza", "auto", "velo"] }, { name: "Frau Keller", person: 1, von: "Oberhofen", nach: "Spiez Bahnhof", mit: ["auto", "bus", "Passagierschiff", "Regio", "IC", "kleinbus"] }, { name: "Schulklasse", person: 1, von: "Thun Bahnhof", nach: "Hafen Faulensee", mit: ["bus", "gelenkbus", "Regio", "Passagierschiff", "neunplätzer", "kleinbus"] },
      { name: "Container", von: "Hafen Flusshafen Nord", nach: "Hafen Spiez", mit: ["Frachtschiff", "Containerschiff", "Güterzug", "lastwagen"] }, { name: "Milch", von: "Heiligenschwendi", nach: "Thun Bahnhof", mit: ["traktor", "lastwagen", "lieferwagen"] }, { name: "Verletzte Person", person: 1, von: "Platz H Heiligenschwendi", nach: "Platz H Spital Thun", schnell: 20, mit: ["Helikopter", "ambulanz"] }
    ].map(o => ({ ...o, A: wo(o.von), Z: wo(o.nach), in: null, ort: null, fertig: false })); FRACHT.forEach(o => (o.ort = o.A));
    const nahe = (v, x, y, d = 5.2) => { const p = punkt(v, v.s); v.i = p.i; return hyp(p.x - x * f, p.y - y * f) < d * 150 + v.L / 2; };
    const steht = v => v.v < 0.6 && !(v.hoch > 0) && !v.in, kann = (v, o) => o.mit.includes(v.art || v.typ) || o.mit.includes(v.typ);
    const beisammen = (a, b) => { if (a.selber && b.selber) return spalt(a, b) < 2.2 * 150; const p = punkt(a, a.s), q = punkt(b, b.s); a.i = p.i; b.i = q.i; return hyp(p.x - q.x, p.y - q.y) < 2 * 150 + (a.L + b.L) / 2 + 60; };
    const TRAEGT = v => v.w !== "fuss" && !["velo", "pizza", "töff", "Paddelboot", "traktor"].includes(v.typ), minuten = () => (spielzeit * f) / 10.8;
    function fracht() { for (const o of FRACHT) if (!o.fertig && !o.spaet && o.start !== undefined && minuten() - o.start > o.frist) { o.spaet = true; melde(`${o.name}: Die Frist ist vorbei.`); } }
    /* Zeit für den Weg bei gemütlichem Tempo, auf 10 Minuten gerundet */
    const fristVon = o => 10 * Math.ceil((((hyp(o.A.x - o.Z.x, o.A.y - o.Z.y) * 2.2) / (o.schnell || 9) + 60) / T()) / 10);
    const frist = o => { if (o.fertig) return o.spaet ? "zu spät angekommen" : "angekommen"; if (o.start === undefined) return `Frist ${fristVon(o)} Min. ab dem Laden`; const r = Math.ceil(o.frist - (minuten() - o.start)); return r < 0 ? "zu spät" : r <= 10 ? `Frist knapp! Noch ${r} Min.` : `noch ${r} Min.`; };
    /* Was kann dieses Fahrzeug gerade tun? Liste aus [Text, Funktion] */
    function taten(v) {
      const L = [], p = v.K && punkt(v, v.s); if (!p) return L; v.i = p.i;
      if (v.in) { if (steht(v.in)) L.push(["Aussteigen", () => aussteigen(v)]); return L; }
      if (v.w === "strasse") {
        if (v.blau) L.push([v.sirene ? "Blaulicht aus" : "Blaulicht", () => { v.sirene = !v.sirene; }]);
        if (v.warum === "Fahrzeug voraus" && v.wer && !v.ueber) L.push(["Überholen", () => ueberhole(v)]);
        if (v.v < 1 && !v.faehrt && !v.parkt) L.push(["Parkieren", () => { v.parkt = true; }]); 
      }
      if (v.w === "bahn" || v.w === "wasser") { const m = v.marken.find(m => (m.o.art === "halt" || m.o.art === "hafen") && v.C[m.i] + 75 - v.s > 2 && v.C[m.i] + 75 - v.s < 2600 && m.o !== v.bei); if (m && v.haltBei !== m.o && !(v.steht > 0 && v.bei)) L.push([(v.w === "bahn" ? "Halt in " : "Anlegen in ") + m.o.name.split(" am ")[0], () => { v.haltBei = m.o; v.faehrt = true; if (!v.tempo) v.tempo = 1; }]); }
      if (v.w === "bahn" && /Signal|Weiche/.test(v.warum || "")) L.unshift(["Stellwerk", () => rollen("stellwerk")]); if (v.w === "wasser" && /Schleuse/.test(v.warum || "")) L.unshift(["Schleuse", () => rollen("schleuse")]);
      if (v.w === "flug" && v.netz !== "heli") { const a = artVon(v), F1 = FLUG[v.typ]; if (a === "stand" && !v.schlepp) L.push([F1[4] > 1 ? "2 Schlepper" : "Schlepper", () => { if (frei0() < F1[4]) return melde("Alle Schlepper sind besetzt."); if (!v.kette[gliedBei(v, v.i)].hin) wendeW(v); v.gelandet = false; v.schlepp = true; v.faehrt = true; v.tempo = Math.max(v.tempo, 2); }]); if (((a === "rollweg" || a === "stand") && v.wartetStart && !v.frei && !v.gelandet) || (v.hoch > 0 && a !== "piste" && !v.frei)) L.push(["Tower rufen", () => rollen("tower")]); if (v.typ === "Propeller" && v.hoch > 150) L.push(["Fallschirmsprung", () => { fallschirm = { x: p.x, y: p.y, h: v.hoch }; }]); if (a === "luft" && v.hoch > 0) L.push([`Höhe ${(v.hoeheSoll || 3) * 100} m`, () => { v.hoeheSoll = ((v.hoeheSoll || 3) % 9) + 1; }]); }
      if (steht(v)) for (const o of FRACHT) {
        if (o.fertig) continue;
        if (o.in === v) { if (nahe(v, o.Z.x, o.Z.y)) L.unshift([`${o.name} ${o.person ? "aussteigen" : "abladen"}`, () => { o.in = null; o.ort = o.Z; o.fertig = true; melde(o.spaet ? `${o.name} ist da, aber zu spät.` : `${o.name} ist rechtzeitig da.`); }]); else for (const w of FZ) if (w !== v && w.K && steht(w) && kann(w, o) && beisammen(v, w)) L.unshift([`Umladen: ${o.name} zu ${w.name}`, () => { o.in = w; melde(`${o.name} ist jetzt bei ${w.name}.`); }]); }
        else if (!o.in && kann(v, o) && nahe(v, o.ort.x, o.ort.y)) L.unshift([`${o.name} ${o.person ? "einsteigen" : "laden"}`, () => { o.in = v; if (o.start === undefined) { o.start = minuten(); o.frist = fristVon(o); } melde(`${o.name}: Ziel ${o.nach}, ${frist(o)}.`); }]);
      }
      if (v.w === "fuss") for (const w of FZ) if (w !== v && w.K && TRAEGT(w) && steht(w) && beisammen(v, w)) { L.unshift([`Einsteigen: ${w.name}`, () => { v.in = w; v.faehrt = false; v.ziel = null; melde(`${v.name} fährt mit ${w.name}.`); }]); if (L.length > 2) break; }
      return L;
    }
    function aussteigen(v) { const w = v.in, p = punkt(w, w.s); w.i = p.i; const q = naechste(v, p.x / f, p.y / f); if (!q || hyp(q.x * f - p.x, q.y * f - p.y) > 900 + w.L) return melde("Hier kann man nicht aussteigen."); v.in = null; v.ort = { x: p.x / f, y: p.y / f }; v.S = null; v.ziel = null; v.faehrt = false; if (!fgSetz(v)) { v.in = w; return melde("Hier kann man nicht aussteigen."); } melde(`${v.name} ist ausgestiegen.`); }
    /* ---------- Überholen: eine Spur nach links, nur mit freier Gegenfahrbahn ---------- */
    function ueberhole(v) { const o = v.wer, i = v.i; if (!o || !o.K) return; let ok = V.breite(v.K[i], v.E[i]) >= 65, w = "Die Strasse ist zu schmal."; for (let j = i; ok && j < v.K.length && v.C[j] < v.s + 900; j++) { if (V.breite(v.K[j], v.E[j]) < 65) { ok = false; w = "Vorne wird es zu eng."; } if (V.kreuzung(v.K[j], v.E[j]) && v.C[j] < o.s - o.C[o.i] + v.C[i] + 420 && v.C[j] < v.s + 420) { ok = false; w = "Vor einer Kreuzung darf man nicht überholen."; } const L = V.belegt.get(V.key(v.K[j], v.E[j])); if (L) for (let n = 0; n < L.length; n += 2) { const q = L[n], qi = L[n + 1]; if (q === v || q === o || q.person) continue; if (qi > 0 && q.K[qi - 1] === v.K[j + 1]) { ok = false; w = "Es kommt jemand entgegen."; } } } if (!ok) return melde(w); v.ueber = o; v.ueberBis = spielzeit + 25; melde("Überholen."); }
    let fallschirm = null;

    /* ---------- eigene Fahrzeuge aller Welten ---------- */
    const S = (name, typ, L, W, max, darf, tempo, start, farbe, mehr = {}) => ({ w: "strasse", name, typ, L, W, max, darf, tempo, start, farbe, parkt: true, ...mehr });
    FZ.push(S("Polizei", "polizei", 52, 21, 120, 5, 6, "Thun Altstadt", "#dfe8f5", { blau: 1 }), S("Ambulanz", "ambulanz", 62, 24, 120, 5, 6, "Thun Bahnhof", "#ffe36b", { blau: 1 }), S("Feuerwehr", "feuerwehr", 100, 29, 100, 4, 6, "Steffisburg", "#e2261c", { blau: 1 }), S("Taxi", "auto", 52, 21, 120, 5, 6, "Spiez Bahnhof", "#ffd23a", { taxi: 1 }), S("Pizza", "pizza", 26, 9, 60, 5, 5, "Thun Altstadt", "#ff9a3a"), S("Töff", "töff", 24, 9, 120, 5, 6, "Gunten", "#8e939d"), S("Kleinbus", "kleinbus", 62, 24, 100, 5, 5, "Heiligenschwendi", "#a777ff"), S("Neunplätzer", "neunplätzer", 58, 22, 120, 5, 6, "Goldiwil", "#a5714a"), S("Gelenkbus", "gelenkbus", 207, 29, 80, 3, 5, "Thun Bahnhof", "#2f7fc1", { glieder: 2 }), S("Lastwagen", "lastwagen", 115, 29, 80, 4, 5, "Thierachern", "#4f9a63"), S("Lieferwagen", "lieferwagen", 62, 24, 100, 5, 5, "Steffisburg", "#ffd23a"), S("Traktor", "traktor", 44, 22, 40, 5, 3, "Amsoldingen", "#5fae4a"), S("Tram", "tram", 345, 27, 50, 3, 3, "Hünibach", "#41c46a", { glieder: 2 }));
    const Z = (name, art, wagen, ort, hin, farbe, versatz = 0) => { const t = wagen.map(a => [a, { lok: 158, wagen: 196, gueter: 143 }[a]]); return { w: "bahn", zug: true, name, typ: "zug", art, teile: t, L: t.reduce((s, q) => s + q[1], 0), W: 34, max: tempoZug[art][0] * 20, tempo: 3, ort, hin, farbe, versatz }; };
    FZ.push(Z("IC", "IC", ["lok", "wagen", "wagen", "wagen", "wagen"], "Spiez", 0, "#d8432f"), Z("Regio", "Regio", ["lok", "wagen", "wagen"], "Uetendorf", 1, "#3aa0ff"), Z("Güterzug", "Güterzug", ["lok", "gueter", "gueter", "gueter", "gueter", "gueter"], "Lattigen", 1, "#41a05a"));
    [["Paddelboot", "Hünibach", "#ff9d3c"], ["Segelboot", "Gunten", "#4f9fe8"], ["Yacht", "Oberhofen am Thunersee", "#5cc46e"], ["Frachtschiff", "Einigen", "#3a7fd0"], ["Sandschiff", "Kieswerk Kanderdelta", "#e7b416"], ["Flusskreuzer", "Flusshafen Nord", "#a77be0"], ["Passagierschiff", "Thun", "#ff6a55"], ["Autofähre", "Faulensee", "#3fc0b8"], ["Containerschiff", "Gwatt Deltapark", "#8a929a"], ["Kreuzfahrtschiff", "Spiez", "#ffcf3f"], ["Kontrollschiff", null, "#ff9d3c"]].forEach(([t, h, c]) => { const q = SCHIFF[t]; FZ.push({ w: "wasser", name: t, typ: t, b: q[0], max: q[1] * 5, L: q[2], W: q[3], hoch: !!q[4], ort: h, farbe: c, tempo: Math.min(4, q[1]) }); });
    [["Propeller", "#ffd23a"], ["A320", "#3aa0ff"], ["A350", "#4f9fe8"], ["A380", "#41c46a"], ["Antonov", "#ff9a3a"], ["Beluga", "#a777ff"]].forEach(([t, c], i) => { const q = FLUG[t]; FZ.push({ w: "flug", netz: "flug", name: t, typ: t, L: q[2], W: q[2], max: q[0] * 100, hoch: 0, stand: i, farbe: c, tempo: 2 }); });
    [["Helikopter", "#ff6a55", 1], ["Zeppelin", "#3fc0b8", 4]].forEach(([t, c, h]) => { const q = FLUG[t]; FZ.push({ w: "flug", netz: "heli", name: t, typ: t, L: q[2], W: q[2], max: q[0] * 100, hoch: 0, platz: h, farbe: c, tempo: 1 }); });
    [["Mia", "Thun Bahnhof", "#ff6fa8", 1], ["Opa Ernst", "Oberhofen", "#8e6fc8", 6], ["Noah", "Spiez Bahnhof", "#2f8f8a", 3]].forEach(([n, o, c, art]) => FZ.push({ w: "fuss", person: true, name: n, typ: "person", art, L: 6, W: 6, max: 5, darf: 6, tempo: 1, start: o, farbe: c, weg: 0 }));
    FZ.forEach((v, i) => { v.w = v.w || "strasse"; v.nr = i + 1; v.v = 0; v.faehrt = false; v.lenk = null; v.bk = Math.max(1, (v.w === "flug" || v.w === "wasser" || v.L > 200 ? v.L / 200 : 1)); const g = FZBILD[v.typ]; if (!v.bild && g) { v.bild = new Image(); v.bild.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(v.taxi ? g.replaceAll("#ff5a4e", v.farbe) : g); } });
    /* wie viele km/h bedeutet ein Feld? */
    const je = v => ({ bahn: 20, wasser: 5, fuss: 5 })[v.w] || (v.w === "flug" && (v.hoch > 0 || v.netz === "heli") ? 100 : 10);
    const hoechst = v => (v.w === "flug" && !(v.hoch > 0) && v.netz !== "heli" ? 4 : v.max / je(v)), mindest = v => (v.w === "flug" && v.hoch > 0 ? FLUG[v.typ][1] : 0);
    /* Aufstellung: am Anfang und nach jedem Wechsel von Form oder Kachelgrösse */
    function aufstellen(alt) {
      setzeTore(); graueSchiffe.length = 0; KLAPP.clear(); [...EREIGNIS].forEach(ereignisWeg);
      FZ.forEach((v, i) => {
        if (v.w === "strasse" || v.w === "fuss") return; const a = alt && alt[i]; v.haltBei = v.zielM = null; v.plan = null;
        if (a && a.s) { if (v.netz !== "heli" || v.hoch > 0) return stelleAuf(v, a.s, a.m, a.hin); const h = a.m < (a.s.a + a.s.b) / 2; stelleAuf(v, a.s, h ? a.s.a : a.s.b, h); v.s = 5; v.i = 0; return; }
        if (v.w === "bahn") { const o = PLATZ.find(p => p.art === "halt" && p.name === v.ort); return stelleAuf(v, o.seg, o.m, !!v.hin); }
        if (v.w === "wasser") { const o = v.ort && PLATZ.find(p => p.art === "hafen" && p.name === v.ort); if (o) return stelleAuf(v, o.seg, o.m, o.m < o.seg.len / 2); const q = SCHLEUSE[0]; return stelleAuf(v, q.seg, Math.max(20, q.tore[0].m - 70), true); }
        if (v.netz === "heli") { const s = SEG.filter(q => q.netz === "heli")[v.platz - 1]; stelleAuf(v, s, s.b, false); v.s = 5; v.i = 0; return; }
        stelleAuf(v, STAND[v.stand], 20, true);
      });
    }
    /* alles wie am Anfang, zum Beispiel nach dem Benchmark */
    const ANFANG = JSON.stringify(SCHLEUSE.map(S => [S.stand, S.tore.map(o => o.zu)]));
    function neuAnfang() { WEICHE.clear(); SEG.forEach(s => s.marken.forEach(o => { if (o.art === "signal") { o.rot = false; o.zeigt = false; } })); JSON.parse(ANFANG).forEach(([st, zu], i) => { const S = SCHLEUSE[i]; S.stand = st; S.wechsel = S.wechsel.map(() => 0); S.tore.forEach((o, j) => (o.zu = zu[j])); }); FRACHT.forEach(o => { Object.assign(o, { in: null, ort: o.A, fertig: false, spaet: false }); delete o.start; delete o.frist; }); HOCHW.nebel = false; fallschirm = null; naechstes = 40; }
    /* alle eigenen Fahrzeuge aller Welten fahren los (Benchmark) */
    function alleLos() { FZ.forEach(v => { if (v.in) return; v.parkt = false; if (v.netz === "flug") { v.schlepp = true; v.frei = true; } v.faehrt = true; }); }
    const merkeOrte = () => FZ.map(v => (v.w !== "strasse" && v.w !== "fuss" && v.K ? lageM(v) : null));
    /* Fahrbare Flächen des Flugplatzes: Punktreihen [x, y, tx, ty] für beide Ansichten */
    let flaechenStand = -1, FL = [];
    function flaechen() { if (flaechenStand === stand) return FL; flaechenStand = stand; FL = SEG.filter(s => s.netz === "wasser" || (s.netz === "flug" && ["piste", "rollweg", "stand"].includes(s.art))).map(s => { const v = { L: 1, s: 0, w: "x" }; neuerWeg(v); haenge(v, s, true); const P = []; for (let u = 0; u <= v.ende; u += 25) { const p = punkt(v, Math.min(u, v.ende - 0.02)); P.push([p.x, p.y, p.tx, p.ty]); } const b = [1e9, 1e9, -1e9, -1e9]; P.forEach(p => { b[0] = Math.min(b[0], p[0] - 110); b[1] = Math.min(b[1], p[1] - 110); b[2] = Math.max(b[2], p[0] + 110); b[3] = Math.max(b[3], p[1] + 110); }); return { art: s.art, netz: s.netz, P, b: s.art === "piste" ? 200 : 62, box: b }; }); return FL; }
    /* Ort einer Marke (Signal, Tor, Hafen, Halt) auf der Kachelspur: Punkt und Richtung */
    let ortStand = -1; const ORT = new Map();
    function ortVon(o) { if (ortStand !== stand) { ortStand = stand; ORT.clear(); } let q = ORT.get(o); if (!q) { const w = KERN.weg(R, f, o.seg.e), i = Math.max(1, Math.min(w.K.length - 2, platzK(o.seg.e, w, o))), v = { K: w.K, E: w.E, Q: w.Q, C: null, i: 0 }; messe(v); const p = punkt(v, v.C[i] + 75), n = w.N ? w.N[i] || 1 : 1, z = o.hin === 0 ? -1 : 1, geradeAus = q => { let l = 0; for (let j = i + q; l < 4 && j > 0 && j < w.K.length - 1 && (R.richtung(w.K[j], w.K[j - 1]) + R.n / 2) % R.n === R.richtung(w.K[j], w.K[j + 1]); j += q) l++; return l; }; ORT.set(o, (q = { x: p.x, y: p.y, tx: p.tx * z, ty: p.ty * z, n, e: w.E[i], k: w.K[i], vor: Math.min(188, 60 + 150 * geradeAus(z)), nach: Math.min(188, 60 + 150 * geradeAus(-z)) })); } return q; }
    const marken = art => SEG.flatMap(s => s.marken.filter(o => o.art === art));
    const signale = marken("signal"), haefen = marken("hafen"), halte = marken("halt"), tore = marken("tor");
    /* zeigt das Signal rot? Für die Anzeige: vom Stellwerk gestellt oder gerade von einem Zug so gelesen */
    const zeigtRot = o => o.rot || (o.zeigt && spielzeit - o.zeit < 1);
    return { SEG, KNOTEN, PLATZ, SCHLEUSE, STAND, SCHIFF, FLUG, WEICHE, EREIGNIS, ARTEN, FRACHT, KLAPP, HOCHW, graueSchiffe, wahl, gerade, WINKEL, stelleWeiche, gliedBei, kopf, wendeW, lenkeW, fahreZuW, tick, belegeBahn, grauFrei, alleZuege, eigeneZuege, aufstellen, neuAnfang, alleLos, merkeOrte, je, hoechst, mindest, taten, frist, tor, wechsle, torDarf, wache, pisteFrei, artVon, inLuft, flaechen, ortVon, signale, haefen, halte, tore, zeigtRot, graue, ereignis, ereignisWeg, stelleAuf, beiM, wKey, PA, PB, frei0, get fallschirm() { return fallschirm; }, get ueberraschung() { return ueberraschung; }, set ueberraschung(n) { ueberraschung = n; }, neuWaehlen, weiterW, lageM };
  })();
