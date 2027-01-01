/* Macht aus der echten Karte (thun-spiez.bin und das fertige Kachelnetz) Karten im Format des Spiels (src/landschaft/spiel.js).
   Das Spiel zeichnet und spielt sie danach selbst: Hier gibt es keine eigene Grafik und keine eigenen Regeln.
   Buchstaben der Kanten: src/landschaft/teile.js. Ohne Bildschirm, damit prüfbar. */
import { TIEFE as UFERWEIT, stufe } from "./natur.js";
import { SONDER, netze, istNetz } from "../../../src/landschaft/teile.js";
const STRASSE = ["a", "h", "s", "q", "e", "k", "n"], /* Klasse 0 bis 6 der Karte */
  WASSER = 1, WALD = 2, HAUS = 4;
const hash = (i, k) => { let h = Math.imul(i + 1, 2654435761) ^ Math.imul(k + 7, 1597334677); h = Math.imul(h ^ (h >>> 15), 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

/* KERN aus kern.js, D gelesene Region, W = { wasser, hafen, schleuse, flug, bahnhof } aus thun-spiez-welten.json */
/* FEST: Änderungen, die zur Gesamtkarte gehören, { "q,r": Stück oder 0 } */
export function region(KERN, D, W, wabe, FEST = {}, FL = null, m = 25, EC = {}) {
  const R = KERN.raster(wabe), N = KERN.netz(D, R, m, (m > 20 ? 0 : 2) + (wabe ? 1 : 0)), n = R.n, Z = N.W * N.H, f = 150 / m;
  /* Schifffahrtswege wie im Atlas zu Wasser machen */
  const I = new Set();
  W.wasser.forEach(([, p], i) => { const e = { nr: 1e6 + i, k: 7, eb: [], p, nass: 1, len: 0 }; for (let j = 2; j < p.length; j += 2) e.len += Math.hypot(p[j] - p[j - 2], p[j + 1] - p[j - 1]); KERN.weg(R, f, e).K.forEach(k => I.add(N.ix(k))); });
  /* Flüsse als durchgehende Ketten (echtes.json.gz): Anfang und Richtungen. Strassen werden nur gerade gekreuzt */
  const KETTE = (EC.fluss || []).map(([i, w]) => { const L = [[i, +(w[0] || 0)]]; for (const c of w) { i = N.nb(i, +c); L.push([i, +c]); } return L; });
  KETTE.forEach(L => L.forEach(([i]) => I.add(i))); KERN.kanal(D, R, [...I]);
  const zu = wabe ? d => (d + 5) % 6 : d => (d + 3) % 4, /* Richtung im Spiel: 0 = rechts, im Uhrzeigersinn */
    G = N.gegen, bo = N.boden, KL = new Uint8Array(Z * n), GL = new Uint8Array(Z * n), NAME = new Map(), TIEF = new Uint8Array(Z);
  D.L.forEach(e => {
    const w = N.weg.get(e.nr); if (!w) return;
    for (let j = 0; j < w.K.length; j++) {
      const i = w.K[j]; if (w.E && w.E[j] < 0) TIEF[i] = 1; if (e.k < 7 && e.n) { const a = NAME.get(i); if (!a || a[0] > e.k) NAME.set(i, [e.k, D.namen[e.n]]); }
      if (!j) continue; const v = w.K[j - 1], d = N.richtung(v, i); if (d < 0) continue;
      for (const [q, x] of [[v, d], [i, G(d)]]) { const p = q * n + x; if (e.k === 7) GL[p] = Math.max(GL[p], w.N ? w.N[j] : 1); else if (!KL[p] || KL[p] > e.k + 1) KL[p] = e.k + 1; }
    }
  });
  const ohne = (A, i, d) => { A[i * n + d] = 0; A[N.nb(i, d) * n + G(d)] = 0; }, arme = (A, i) => { const L = []; for (let d = 0; d < n; d++) if (A[i * n + d]) L.push(d); return L; }, grad = L => L.length === 2 && L[1] - L[0] === n / 2, drin = i => N.drin(i);
  /* Gleis und Strasse in derselben Richtung auf derselben Kachel: Das Gleis bleibt */
  for (let i = 0; i < Z; i++) if (drin(i)) for (let d = 0; d < n; d++) if (GL[i * n + d] && KL[i * n + d]) ohne(KL, i, d);
  /* Wo sich Strasse und Gleis nicht gerade kreuzen, endet die Strasse vor dem Gleis (Strassen, die nur anstossen, fallen dort weg) */
  for (let i = 0; i < Z; i++) if (drin(i)) { const g = arme(GL, i), s = arme(KL, i); if (g.length && s.length && !(grad(g) && grad(s))) s.forEach(d => ohne(KL, i, d)); }
  /* Kurze Stummel ohne Fortsetzung wegnehmen: ein Ende direkt neben einer Kreuzung */
  for (let i = 0; i < Z; i++) if (drin(i)) { const s = arme(KL, i); if (s.length === 1 && !arme(GL, i).length && arme(KL, N.nb(i, s[0])).length > 2) ohne(KL, i, s[0]); }
  const BR = new Map(); /* Brücken: Nummer → { o: Richtung oben, u: Richtung unten, oS, uS: Strasse? }, siehe unten */
  /* Hauptstrassen (Klasse 1 bis 3) sollen durchlaufen. In TABU wird nichts verändert: Wasser, Flüsse, Gleise, feste Stücke */
  const abst = (a, b) => { const d = Math.abs(a - b) % n; return Math.min(d, n - d); }, TABU = new Set(Object.keys(FEST).map(k => { const [q, z] = k.split(",").map(Number); return (z + N.RA) * N.W + (wabe ? q + (z - (z & 1)) / 2 : q) + N.RX; })), haupt = i => arme(KL, i).filter(d => KL[i * n + d] < 4), lege = (i, d, k) => { for (const p of [i * n + d, N.nb(i, d) * n + G(d)]) if (!KL[p] || KL[p] > k) KL[p] = k; };
  KETTE.forEach(L => L.forEach(([i]) => TABU.add(i))); const tabu = i => !drin(i) || TABU.has(i) || bo[i] === WASSER || arme(GL, i).length > 0;
  /* Kleine Lücke zwischen zwei Enden: auf der Nebenstrasse dazwischen oder über freies Land weiterführen, Gleise nur gerade kreuzen */
  { /* Die Hauptstrasse hört genau auf dem Übergang auf (dahinter nur ein Weg) */
    const amGleis = i => { const g = arme(GL, i), s = arme(KL, i); return !TABU.has(i) && bo[i] !== WASSER && grad(g) && grad(s); };
    const ENDE = new Set(), gleis = (j, d) => { const g = arme(GL, j), s = arme(KL, j); return drin(j) && !TABU.has(j) && bo[j] !== WASSER && grad(g) && !g.includes(d) && (!s.length || (grad(s) && s.includes(d))); }; for (let i = 0; i < Z; i++) if (drin(i) && haupt(i).length === 1 && (!tabu(i) || amGleis(i))) ENDE.add(i);
    const versuche = a => { const d0 = haupt(a)[0], ka = KL[a * n + d0], Q = [[0, a, d0 === undefined ? -1 : G(d0), null]], da = new Map(); let gut = null;
      while (Q.length) { Q.sort((x, y) => x[0] - y[0]); const q = Q.shift(), [w, i, her] = q, s = i * n + her; if (da.has(s)) continue; da.set(s, 1); if (i !== a && ENDE.has(i)) { const h = haupt(i)[0], kb = KL[i * n + h]; if ((ka === 1) === (kb === 1) && h !== G(her) && (!wabe || abst(h, G(her)) > 1) && (h === her || !arme(GL, i).length)) { gut = [q, Math.max(ka, kb)]; break; } }
        for (let d = 0; d < n; d++) { let j = N.nb(i, d), ueber = 0; const k = KL[i * n + d]; if (d === G(her) || (wabe && abst(d, G(her)) < 2) || (k && k < 4) || (d !== her && arme(GL, i).length)) continue; while (ueber < 6 && gleis(j, d) && !ENDE.has(j)) { j = N.nb(j, d); ueber += 1.5; } if (tabu(j) && !(ENDE.has(j) && amGleis(j))) continue; if (i !== a && haupt(i).length) continue; const v = w + (k ? 1 : 2.2) + ueber; if (v < 11) Q.push([v, j, d, q, ueber]); } }
      if (gut) { let q = gut[0]; ENDE.delete(a); ENDE.delete(q[1]); while (q[3]) { lege(q[3][1], q[2], gut[1]); for (let m = q[4], j = q[3][1]; m > 0; m -= 1.5) lege((j = N.nb(j, q[2])), q[2], gut[1]); q = q[3]; } } return !!gut; };
    for (const a of [...ENDE]) if (ENDE.has(a)) versuche(a);
    /* Schräge Gleise liegen als Treppe, dort kreuzt nichts gerade. Eine Ecke der Treppe umklappen gibt ein gerades Stück, über das die Strasse führen kann */
    const klappe = p => { const g = arme(GL, p); if (g.length !== 2 || grad(g) || tabuG(p)) return null; const [x, y] = g, v = N.nb(p, x), w = N.nb(p, y), q = N.nb(v, y); if (abst(x, y) !== n / 2 - 1 || N.nb(q, G(x)) !== w || tabu(q) || arme(KL, q).length || arme(GL, v).length !== 2 || arme(GL, w).length !== 2 || arme(KL, v).length || arme(KL, w).length) return null; const k = [GL[p * n + x], GL[p * n + y]], um = (i, d, c) => { GL[i * n + d] = c; GL[N.nb(i, d) * n + G(d)] = c; };
      um(p, x, 0); um(p, y, 0); um(v, y, k[0]); um(q, G(x), k[1]); return () => { um(v, y, 0); um(q, G(x), 0); um(p, x, k[0]); um(p, y, k[1]); }; }, tabuG = p => !drin(p) || TABU.has(p) || bo[p] === WASSER || TIEF[p] || arme(KL, p).length > 0;
    for (const a of [...ENDE]) { if (!ENDE.has(a)) continue; const P = []; for (let z = -4; z <= 4; z++) for (let q = -4; q <= 4; q++) { const p = a + z * N.W + q; if (drin(p) && arme(GL, p).length === 2) P.push([Math.hypot(N.mx(p) - N.mx(a), N.my(p) - N.my(a)), p]); } for (const [, p] of P.sort((x, y) => x[0] - y[0])) { const zurueck = klappe(p); if (!zurueck) continue; if (versuche(a)) break; zurueck(); } }
    /* Was von echten Hauptstrassen jetzt noch fehlt (meist an schrägen Gleisen): von der Stelle davor zur Stelle danach einen Weg suchen, nötigenfalls mit umgeklappter Ecke im Gleis */
    const ufer = i => drin(i) && bo[i] === WASSER && !TABU.has(i) && !I.has(i) && !arme(GL, i).length, fuehre = (a, c, kl, weit, see) => { /* see: notfalls ein Stück Seeufer aufschütten */ const Q = [[0, a, -1, null, 0]], da = new Set(); while (Q.length) { let m = 0; for (let j = 1; j < Q.length; j++) if (Q[j][0] < Q[m][0]) m = j; const q = Q.splice(m, 1)[0], [w, i, her] = q; if (da.has(i * n + her)) continue; da.add(i * n + her);
        if (i === c && (!wabe || haupt(c).some(h => h !== G(her) && abst(h, G(her)) > 1))) { let p = q; while (p[3]) { let j = p[3][1]; lege(j, p[2], kl); for (let u = p[4]; u > 0; u -= 1.5) lege((j = N.nb(j, p[2])), p[2], kl); p = p[3]; } return true; }
        for (let d = 0; d < n; d++) { if (her >= 0 && (d === G(her) || (wabe && abst(d, G(her)) < 2) || (d !== her && arme(GL, i).length))) continue; const k = KL[i * n + d]; if (her < 0 && ((arme(GL, i).length && !(grad(arme(KL, i)) && k)) || (wabe && !k && !haupt(i).some(h => abst(h, d) > 1)))) continue; let j = N.nb(i, d), u = 0; while (u < 6 && gleis(j, d) && j !== c) { j = N.nb(j, d); u += 1.5; } const nassNeu = see && ufer(j) ? 5 : 0; if (tabu(j) && !nassNeu && !(j === c && !TABU.has(j) && bo[j] !== WASSER && (!arme(GL, j).length || amGleis(j)))) continue; const v = w + (k ? 1 : 2.2) + u + nassNeu; if (v < weit) Q.push([v, j, d, q, u]); } } return false; };
    const verbunden = (a, c, weit, von) => { /* über die Autobahn zählt für andere Strassen nicht */ let Q = [a]; const da = new Set(Q); for (let t = 0; t <= weit && Q.length; t++) { const M = []; for (const i of Q) { if (i === c) return true; for (let d = 0; d < n; d++) if (KL[i * n + d] >= von && KL[i * n + d] < 7) { const j = N.nb(i, d); if (!da.has(j)) { da.add(j); M.push(j); } } } Q = M; } return false; };
    D.L.forEach(e => { const w = e.k < 3 && N.weg.get(e.nr); if (!w) return; const K = w.K; for (let j = 1; j < K.length; j++) { const d = N.richtung(K[j - 1], K[j]); if (!drin(K[j - 1]) || !drin(K[j]) || (d >= 0 && KL[K[j - 1] * n + d])) continue; let a = j - 1, c = j; while (c < K.length - 1 && !(N.richtung(K[c], K[c + 1]) >= 0 && KL[K[c] * n + N.richtung(K[c], K[c + 1])])) c++; j = c; while (a > 0 && !haupt(K[a]).length) a--; const A = K[a], C = K[c]; if (A === C || !haupt(A).length || !haupt(C).length || verbunden(A, C, c - a + 8, e.k ? 2 : 1)) continue;
        if (fuehre(A, C, e.k + 1, 22)) continue; const P = new Map(); for (const m of [A, C]) for (let z = -4; z <= 4; z++) for (let q = -4; q <= 4; q++) { const p = m + z * N.W + q; if (drin(p) && arme(GL, p).length === 2) P.set(p, Math.min(P.get(p) ?? 1e9, Math.hypot(N.mx(p) - N.mx(m), N.my(p) - N.my(m)))); } for (const [p] of [...P].sort((x, y) => x[1] - y[1])) { const zurueck = klappe(p); if (!zurueck) continue; if (fuehre(A, C, e.k + 1, 22)) break; zurueck(); } if (!verbunden(A, C, c - a + 8, e.k ? 2 : 1)) fuehre(A, C, e.k + 1, 22, 1); } });
    /* Enden, die in echt über mehrere Strassenstücke weitergehen: zur nächsten Hauptstrasse, wenn sie sonst nur weit herum erreichbar ist */
    for (let i = 0; i < Z; i++) if (drin(i) && haupt(i).length === 1 && !tabu(i) && KL[i * n + haupt(i)[0]] > 1) { const P = []; for (let z = -3; z <= 3; z++) for (let q = -3; q <= 3; q++) { const p = i + z * N.W + q, h = p !== i && drin(p) ? haupt(p) : []; if (h.length > 1 && h.some(d => KL[p * n + d] > 1) && !tabu(p)) P.push([Math.hypot(N.mx(p) - N.mx(i), N.my(p) - N.my(i)), p]); } for (const [, p] of P.sort((x, y) => x[0] - y[0]).slice(0, 4)) if (!verbunden(i, p, 16, 2) && fuehre(i, p, KL[i * n + haupt(i)[0]], 9)) break; } }
  /* Waben: An einer Kreuzung darf man nicht scharf abbiegen. Wo zwei Hauptstrassen so nebeneinander ankommen, verbindet ein kurzes Stück ihre Nachbarn (wie die Dreiecke bei echten Abzweigungen). Knickt die Hauptstrasse selbst scharf ab, läuft sie über dieses Stück weiter */
  if (wabe) for (let i = 0; i < Z; i++) { if (tabu(i) || N.kreisel.has(i) || arme(KL, i).length < 3) continue; const H = haupt(i), P = H.filter(d => H.includes((d + 1) % n)).map(d => [d, (d + 1) % n]); if (!P.length) continue;
    const V = vorfahrt(i), ok = P.every(([a, b]) => { const X = N.nb(i, a), Y = N.nb(i, b), x = N.richtung(X, Y); return x >= 0 && !tabu(X) && !tabu(Y) && [[X, G(a), x], [Y, G(b), G(x)]].every(([q, zu, neu]) => { const L = haupt(q).filter(d => d !== zu); return L.length && L.every(d => abst(d, neu) > 1); }); }); if (!ok) continue;
    for (const [a, b] of P) { const X = N.nb(i, a), Y = N.nb(i, b), x = N.richtung(X, Y), selbst = V && V.includes(a) && V.includes(b), k = selbst ? Math.max(KL[i * n + a], KL[i * n + b]) : 4; if (selbst) for (const [q, d] of [[i, a], [i, b]]) { KL[q * n + d] = 4; KL[N.nb(q, d) * n + G(d)] = 4; } lege(X, x, k); } }
  /* Bleiben zwei Hauptstrassen spitz nebeneinander, kommt eine davon über das freie Stück daneben an. Dann zeigen die Arme wie ein Y auseinander, und es braucht keinen erfundenen Kreisel */
  if (wabe) { let g = 4; /* zuerst Hauptstrassen unter sich, dann alle Strassen: Sonst könnten Busse dort nicht abbiegen */ const spitz = (L, i) => L.filter(d => L.includes((d + 1) % n) && KL[i * n + d] < g && KL[i * n + ((d + 1) % n)] < g).length, fest = q => tabu(q) || N.kreisel.has(q);
    const ruecke = (i, a, s) => { const X = N.nb(i, a), m = N.nb(i, s), k = KL[i * n + a]; const E = arme(KL, m), ek = KL[m * n + E[0]]; if (KL[i * n + s] || fest(m) || fest(X) || E.length > 1 || (E.length && (ek < 5 || N.nb(m, E[0]) === X))) return null; /* ein kleiner Weg, der dort aufhört, hört ein Stück früher auf */ const x = N.richtung(X, m), L = arme(KL, X).filter(d => d !== G(a)); if (L.length > 1 && L.some(d => abst(d, x) < 2 && KL[X * n + d] < g)) return null; if (L.includes(x)) return null; if (E.length) ohne(KL, m, E[0]); ohne(KL, i, a); lege(i, s, k); lege(X, x, k); const name = !NAME.has(m) && NAME.get(X); if (name) NAME.set(m, name); return () => { ohne(KL, i, s); ohne(KL, X, x); lege(i, a, k); if (E.length) lege(m, E[0], ek); if (name) NAME.delete(m); }; };
    const loese = (i, tief) => { const A = arme(KL, i), p = spitz(A, i); if (!p) return true; if (!tief) return false; for (const a of g > 4 ? [...A].sort((x, y) => KL[i * n + y] - KL[i * n + x]) : A) { if (KL[i * n + a] >= g) continue; for (const s of [(a + 1) % n, (a + n - 1) % n]) { const zurueck = ruecke(i, a, s); if (!zurueck) continue; if (loese(i, tief - 1)) return true; zurueck(); } } return false; };
    for (g of [4, 7]) for (let i = 0; i < Z; i++) if (!fest(i)) { const A = arme(KL, i); if (A.length > 2 && spitz(A, i)) loese(i, 1) || loese(i, 2); } }
  /* Kleine Wege enden am Fluss, wenn sie ihn sonst unterbrechen würden */
  KETTE.forEach(L => L.forEach(([i, d]) => { const s = arme(KL, i); if (s.length && !arme(GL, i).length && !(grad(s) && !s.includes(d))) { const R = s.filter(x => KL[i * n + x] < 5); if (!R.length || (grad(R) && !R.includes(d))) s.forEach(x => KL[i * n + x] > 4 && ohne(KL, i, x)); } }));
  /* Wasser: Kachel mit Strasse oder Gleis darin ist nur dann nass, wenn ein gerader Übergang quer dazu möglich ist */
  const nass = new Uint8Array(Z), quer = new Int8Array(Z).fill(-1);
  for (let i = 0; i < Z; i++) if (bo[i] === WASSER && drin(i)) nass[i] = 1;
  for (let i = 0; i < Z; i++) if (nass[i]) {
    const s = arme(KL, i), g = arme(GL, i), L = s.length ? s : g; if (!s.length && !g.length) continue; nass[i] = 0;
    if ((s.length && g.length) || !grad(L)) continue; for (let d = 0; d < n / 2; d++) if (!L.includes(d) && bo[N.nb(i, d)] === WASSER && bo[N.nb(i, G(d))] === WASSER) { quer[i] = d; }
  }
  KETTE.forEach(L => L.forEach(([i, d]) => { if (nass[i]) return; const s = arme(KL, i), g = arme(GL, i), l = s.length ? s : g; if (!(s.length && g.length) && grad(l) && !l.includes(d)) quer[i] = d % (n / 2); }));
  for (let i = 0; i < Z; i++) if (quer[i] >= 0) { const d = quer[i], a = N.nb(i, d), b = N.nb(i, G(d)), geht = q => nass[q] || quer[q] === d || quer[q] === G(d); if (!geht(a) || !geht(b)) quer[i] = -1; }
  const wass = (i, d) => { const j = N.nb(i, d); if (quer[i] >= 0) return (d === quer[i] || G(d) === quer[i]) && (nass[j] || quer[j] === quer[i]) ? "f" : 0; if (!nass[i]) return 0; if (quer[j] >= 0) return d === quer[j] || G(d) === quer[j] ? "f" : 0; return nass[j] ? "o" : 0; };
  /* Macht ein Fluss eine Stufe, deckt er oft kurz zwei Stücke in der Breite. Als See sähe das wie ein eckiges Becken aus. Solche kleinen Becken werden zur Rinne:
     Ecken, die der Fluss nicht braucht, werden Ufer. Echte Seen und breite Flüsse (ab 15 Stücken) bleiben. In Waben sind die Ufer ohnehin rund, und die Schifffahrt braucht dort die Breite */
  if (!wabe) { const fest = new Set(KETTE.flatMap(L => L.map(([i]) => i))), voll = i => { for (let d = 0; d < n; d++) { const a = N.nb(i, d), c = N.nb(i, (d + 1) % n); if (nass[i] && nass[a] && nass[c] && (wabe || nass[N.nb(a, (d + 1) % n)])) return true; } return false; }, da = new Uint8Array(Z);
    for (let s = 0; s < Z; s++) if (!da[s] && drin(s) && nass[s] && voll(s)) {
      const B = [s]; da[s] = 1; for (let k = 0; k < B.length; k++) for (let d = 0; d < n; d++) { const j = N.nb(B[k], d); if (drin(j) && !da[j] && nass[j] && voll(j)) { da[j] = 1; B.push(j); } } if (B.length > 14) continue;
      for (const streng of [1, 0]) for (let neu = true; neu; ) { neu = false; for (const i of B) { if (!nass[i] || !voll(i) || (streng && (fest.has(i) || I.has(i)))) continue; const w = []; let wechsel = 0, q = 0; for (let d = 0; d < n; d++) { w.push(!!wass(i, d)); if (quer[N.nb(i, d)] >= 0 && w[d]) q = 1; } for (let d = 0; d < n; d++) if (w[d] && !w[(d + 1) % n]) wechsel++; const c = w.filter(Boolean).length; if (q || wechsel !== 1 || c < 2 || c > (wabe ? 4 : 3)) continue; let eng = true; for (let d = 0; d < n; d++) if (w[d] && w[(d + 1) % n] && !wabe && !nass[N.nb(N.nb(i, d), (d + 1) % n)]) eng = false; if (!eng) continue; nass[i] = 0; bo[i] = 0; neu = true; } } } }
  /* schmale Rinne: Fluss; wo das Wasser mindestens zwei Stücke breit ist: See */
  const nw = new Uint8Array(Z), breit = new Uint8Array(Z); for (let i = 0; i < Z; i++) if (drin(i) && nass[i]) for (let d = 0; d < n; d++) if (wass(i, d)) { nw[i]++; const a = N.nb(i, d), c = N.nb(i, (d + 1) % n); if (nass[a] && nass[c] && (wabe || nass[N.nb(a, (d + 1) % n)])) breit[i] = 1; }
  /* Liegt zwischen den Wasserkanten zweimal Land, ist es eine Enge. Als See wären es im Spiel zwei getrennte Wasser, als Fluss fahren Schiffe durch */
  for (let i = 0; i < Z; i++) if (breit[i]) { let m = 0; for (let d = 0; d < n; d++) if (wass(i, d) && !wass(i, (d + 1) % n)) m++; if (m > 1) breit[i] = 0; }
  const schmal = i => !breit[i];
  /* Häuserdichte für Dorf oder Stadt */
  const dicht = new Uint8Array(Z); D.H.forEach(h => { const i = N.bei(h[0], h[1]); if (dicht[i] < 255) dicht[i]++; });
  const land = i => (bo[i] === HAUS ? (nah(i) >= 8 ? "t" : "d") : bo[i] === WALD ? "w" : bo[i] === 3 ? "u" : bo[i] === WASSER ? "u" : dicht[i] ? "d" : "m"), nah = i => { let s = dicht[i]; for (let d = 0; d < n; d++) s += dicht[N.nb(i, d)] || 0; return s; };
  const RANG = "tdwum", rand = (i, d) => { const a = land(i), b = land(N.nb(i, d)); return a === b ? a : RANG[Math.max(RANG.indexOf(a), RANG.indexOf(b))]; };
  const xy = i => [N.mx(i) / f, N.my(i) / f], sz = i => [(i % N.W) - N.RX, Math.floor(i / N.W) - N.RA], qr = i => { const [s, z] = sz(i); return wabe ? [s - (z - (z & 1)) / 2, z] : [s, z]; };
  const kanten = i => { const e = Array(n); for (let d = 0; d < n; d++) { const p = i * n + d, w = wass(i, d); e[zu(d)] = GL[p] ? (GL[p] > 1 ? "z" : "g") : KL[p] ? STRASSE[KL[p] - 1] : w ? (w === "o" && (schmal(i) || schmal(N.nb(i, d))) ? "f" : w) : rand(i, d); if (LU.size && LU.has(p)) e[zu(d)] = LU.get(p); } return e; };
  const LU = new Map(); /* Luftstrecken l und Pisten p, siehe flug */
  /* Welche zwei Arme sind hier die Hauptstrasse? Die zwei wichtigsten, bei drei oder vier gleichen die zwei, die gerade durchgehen. null: Rechtsvortritt */
  function vorfahrt(i) {
    if (BR.has(i)) return null; const A = arme(KL, i).filter(d => !GL[i * n + d] && KL[i * n + d] < 7).map(d => [KL[i * n + d], d]).sort((a, b) => a[0] - b[0]); if (A.length < 3 || A[1][0] > 3) return null;
    if (A[1][0] < A[2][0]) return [A[0][1], A[1][1]]; const H = A.filter(a => a[0] <= A[1][0]).map(a => a[1]), g = H.filter(d => d < n / 2 && H.includes(d + n / 2)); if (g.length === 1) return [g[0], g[0] + n / 2]; return null;
  }

  /* Weichen: Der Zweig mündet dorthin, wo die Linie in echt weitergeht */
  const WEICHE = new Map(); if (!wabe) D.L.forEach(e => { if (e.k !== 7 || !e.an) return; const w = N.weg.get(e.nr); if (!w || w.K.length < 2) return; for (let j = 1; j < w.K.length - 1; j++) { const i = w.K[j], g = arme(GL, i), x = N.richtung(i, w.K[j - 1]), y = N.richtung(i, w.K[j + 1]); if (g.length !== 3 || x < 0 || y < 0 || (x - y + 4) % 4 === 2) continue; const ast = g.includes(G(x)) ? y : x, spitze = ast === x ? y : x; WEICHE.set(i, (zu(spitze) - zu(ast) + 4) % 4 === 1 ? "wr" : "wl"); } e.an.forEach((a, z) => {
    if (!a) return; const o = N.weg.get(a.o.nr), i = z ? w.K[w.K.length - 1] : w.K[0], j = o ? o.K.indexOf(i) : -1; if (j < 0 || o.K[j + a.r] === undefined) return; let ast = N.richtung(i, z ? w.K[w.K.length - 2] : w.K[1]), spitze = N.richtung(i, o.K[j + a.r]); /* der Zweig ist der Arm, dem keiner gegenüberliegt */ if (ast >= 0 && spitze >= 0 && GL[i * n + G(ast)] && !GL[i * n + G(spitze)]) [ast, spitze] = [spitze, ast]; if (ast >= 0 && spitze >= 0 && !WEICHE.has(i)) WEICHE.set(i, (zu(spitze) - zu(ast) + 4) % 4 === 1 ? "wr" : "wl"); }); });
  /* Waben: An einer Kreuzung darf man nicht scharf abbiegen. Wo eine Hauptstrasse sonst nicht weiterginge, steht ein Kreisel */
  const SCHARF = new Set(), KREIS = new Set(EC.kreis || []); if (wabe) for (let i = 0; i < Z; i++) if (drin(i)) { const s = arme(KL, i).filter(d => KL[i * n + d] < 7), H = s.filter(d => KL[i * n + d] < 4); if (s.length < 3) continue; if (KREIS.has(i) || (H.length > 1 && H.some(d => H.every(x => abst(d, x) < 2)))) SCHARF.add(i); } /* kann jede Hauptstrasse geradeaus oder im weiten Bogen in eine andere weiter, genügt eine gewöhnliche Kreuzung. KREIS: Kreuzungen, an denen ein Bus scharf abbiegen muss (linienwege.mjs) */

  /* Bahnhöfe und Häfen: das nächste passende Stück */
  const HALT = new Map(), such = (x, y, ok, weit = 6) => { let b = null, bd = 1e9; const i0 = N.bei(x, y); for (let dz = -weit; dz <= weit; dz++) for (let ds = -weit; ds <= weit; ds++) { const i = i0 + dz * N.W + ds; if (!drin(i) || !ok(i)) continue; const [u, v] = xy(i), d = Math.hypot(u - x, v - y); if (d < bd) { bd = d; b = i; } } return b; };
  const ix = (q, z) => (z + N.RA) * N.W + (wabe ? q + (z - (z & 1)) / 2 : q) + N.RX, gibts = (q, z) => { const s = (wabe ? q + (z - (z & 1)) / 2 : q) + N.RX; return s > 0 && s < N.W - 1 && z + N.RA > 0 && z + N.RA < N.H - 1; };
  /* aus echtes.json.gz: Bushaltestellen [q, r, Name], Orte für Aufträge [q, r, Nummer], Fussgängerstreifen und Tempolimits als Abstände zwischen Nummern */
  const PLATZ = new Map(), ZEB = new Set(), TEMPO = new Uint8Array(Z), reihe = (s, tun) => { let i = 0; if (s) for (const c of s.split(",")) { i += parseInt(c, 36); if (drin(i)) tun(i); } };
  (EC.orte || []).forEach(([q, z, o]) => PLATZ.set(ix(q, z), o)); reihe(EC.zebra, i => ZEB.add(i)); for (const v in EC.tempo || {}) reihe(EC.tempo[v], i => (TEMPO[i] = +v / 10));
  const WAHR = new Map((EC.wahr || []).map(([q, z, name, art]) => [ix(q, z), [name, art]])); /* Wahrzeichen, siehe bauwerke.js */
  (EC.halte || []).forEach(([q, z, name]) => { const i = ix(q, z); if (drin(i)) HALT.set(i, { x: "halt", name }); });
  W.bahnhof.forEach(([x, y, name]) => { if (!name) return; const i = such(x, y, i => grad(arme(GL, i)) && !arme(KL, i).length && !HALT.has(i)); if (i !== null) HALT.set(i, { x: "bahnhof", name: "Bahnhof " + name }); });
  W.schleuse.forEach(([x, y, name]) => { const i = such(x, y, i => nass[i] && quer[i] < 0 && nw[i] === 2 && SONDER.schleuse.ok(netze(kanten(i)), kanten(i))); if (i !== null) HALT.set(i, { x: "schleuse", name }); });

  /* Tiefe der Seen (0 am Ufer bis 7) nach dem Abstand zum Ufer, sonst Höhenstufe für den Wald. Siehe natur.js */
  const SEE = new Uint8Array(Z); { let L = []; for (let i = 0; i < Z; i++) if (nass[i] && drin(i)) { let v = 1; for (let d = 0; d < n && v; d++) v = nass[N.nb(i, d)]; if (v) SEE[i] = 255; else L.push(i); } for (let w = 1; L.length; w++) { const M = [], s = UFERWEIT.filter(u => w >= u).length; for (const i of L) for (let d = 0; d < n; d++) { const j = N.nb(i, d); if (SEE[j] === 255) { SEE[j] = s; M.push(j); } } L = M; } }
  const zone = i => (nass[i] ? SEE[i] || "" : EC.meer ? stufe(EC.meer(...xy(i))) : "");

  /* Ein Stück im Format des Spiels. s: kleiner Zufallswert, damit gleiche Stücke nur einmal gezeichnet werden müssen */
  function stueck(i) {
    const e = kanten(i), N1 = netze(e), t = { e, s: Math.floor(hash(i, 1) * 5) }, S = N1.S, h = hash(i, 2), stadt = "dt".includes(land(i)), H = HALT.get(i), geht = x => SONDER[x].ok(N1, e); let orte = null, r = 0;
    if (N1.P) { /* Flugplatz: keine Sonderteile */ }
    else if (H && (geht(H.x) || H.x === "halt")) { if (geht(H.x)) t.x = H.x; orte = [H.name]; if (t.x === "halt" && hash(i, 3) < 0.5) r = n / 2; }
    else if (ZEB.has(i) && geht("zebra")) t.x = "zebra";
    else if (N1.G && N1.G.weg.length === 3 && n === 4) t.x = WEICHE.get(i) || (h < 0.5 ? "wr" : "wl");
    else if ((N.kreisel.has(i) || SCHARF.has(i)) && S && geht("kreisel")) t.x = "kreisel";
    else if (S && S.weg.length === 1 && geht("parkplatz") && h < 0.3) t.x = "parkplatz";
    else if (S && S.gerade && TIEF[i] && geht("tunnelS")) t.x = "tunnelS";
    else if (S && S.gerade) {
      const k = e[S.weg[0]], W1 = "qe".includes(k) ? [["ausweich", 0.16], ["parkiert", 0.24], ["bank", 0.29], ["", 0.34], ["eng", 0.37], ["bauT", 0.39]] : "sh".includes(k) ? [["", 0.14], ["insel", 0.28], ["eng", 0.31], ["parkiert", 0.34], ["bauS", 0.36]] : [];
      for (const [x, bis] of W1) if (h < bis) { if (x && geht(x) && (stadt || x === "ausweich")) t.x = x; break; }
      /* Gassen sind zu schmal für zwei: auf geraden Stücken kommt alle vier Stücke eine Ausweichstelle, nicht gewürfelt. In engen Dorfstrassen mit Häusern auf beiden Seiten steht öfter eine Engstelle */
      if (!t.x || t.x === "ausweich") { const d = arme(KL, i)[0], [q, z] = qr(i), g = wabe ? [q, z, z][d % 3 === 1 ? 0 : 1] : d % 2 ? q : z; if (k === "e") { if ((((g % 4) + 4) % 4 === 0) && geht("ausweich")) t.x = "ausweich"; else if (stadt) delete t.x; } else if ("qs".includes(k) && !t.x && stadt && geht("eng") && hash(i, 4) < 0.06) { const H = [...Array(n).keys()].filter(x => bo[N.nb(i, x)] === HAUS).length; if (H > n / 2 - 1) t.x = "eng"; } }
      if (t.x && SONDER[t.x].seite && hash(i, 3) < 0.5) r = n / 2;
    }
    if (WAHR.has(i) && !e.some(istNetz)) { [orte, t.w] = [[WAHR.get(i)[0]], WAHR.get(i)[1]]; t.s = 0; }
    const zo = nass[i] || e.some(k => "wum".includes(k)) ? zone(i) : ""; if (zo) t.g = String(zo);
    /* gedreht ablegen, damit gleiche Muster gleich aussehen */
    let b = null, rot = 0; for (let j = 0; j < n; j++) { const v = e.map((_, q) => e[(q + j) % n]).join(""); if (b === null || v < b || (v === b && j === r)) { b = v; rot = j; } }
    t.e = [...b]; const B = BR.get(i); if (B) t.b = [B.o, G(B.o)].map(d => (zu(d) - rot + n) % n).sort((a, c) => a - c).join(""); const V = S && S.weg.length > 2 && t.x !== "kreisel" && vorfahrt(i); if (V) t.v = arme(KL, i).filter(d => !V.includes(d)).map(d => (zu(d) - rot + n) % n).sort((a, c) => a - c).join(""); const [q, z] = qr(i); return { q, r: z, rot, t, ...(orte || PLATZ.has(i) ? { orte: orte || [PLATZ.get(i)] } : {}), ...(TEMPO[i] && (S || N1.G) && !(B && B.oS && B.uS) ? { lim: TEMPO[i] } : {}) };
  }
  /* Alle Stücke im Umkreis (in Stücken) um (q, r) in T ergänzen. V: Änderungsvorschläge { "q,r": Stück oder 0 }. Liefert die neuen.
     Namen: höchstens einmal pro Strasse in T */
  const gleich = new Map(), teilen = t => { const k = JSON.stringify(t); return gleich.get(k) || (gleich.set(k, t), t); };
  /* Stücke im Voraus: zwischen den Bildern gerechnet, damit die neue Minute sofort beginnt. Jedes wird nur einmal herausgegeben */
  const VOR = new Map(); let vorT = null, vorBei = ""; function vor(T, q0, r0, weit, ms) { const ab = performance.now(), bei = q0 + "," + r0; if (vorT === T && vorBei === bei) return; if (VOR.size > 4000) VOR.clear(); for (let r = r0 - weit; r <= r0 + weit; r++) for (let u = -weit; u <= weit; u++) { const q = wabe ? q0 + u - Math.floor((r - r0) / 2) : q0 + u, k = q + "," + r; if (T[k] || VOR.has(k)) continue; VOR.set(k, eins(q, r, null)); if (performance.now() - ab > ms) return; } vorT = T; vorBei = bei; }
  function eins(q, r, V) { const k = q + "," + r; if (V !== null && VOR.has(k) && !(V && k in V)) { const p = VOR.get(k); VOR.delete(k); return p; } if (V && k in V) return V[k] ? { ...V[k], t: teilen(V[k].t) } : null; if (!gibts(q, r)) return null; const f = FEST[k]; if (f === 0) return null; const p = f ? { ...f, t: { ...f.t } } : stueck(ix(q, r)); p.t = teilen(p.t); return p; }
  function umkreis(T, q0, r0, weit, V, nur = () => true) {
    const s0 = wabe ? q0 + (r0 - (r0 & 1)) / 2 : q0, neu = [], schon = new Set(); Object.values(T).forEach(p => (p.orte || []).forEach(o => schon.add(o.replace(/ \d+$/, ""))));
    for (let r = r0 - weit; r <= r0 + weit; r++) for (let u = s0 - weit; u <= s0 + weit; u++) { const q = wabe ? u - (r - (r & 1)) / 2 : u, k = q + "," + r; if (T[k] || !nur(k)) continue; const p = eins(q, r, V); if (p) { T[k] = p; neu.push(p); } }
    neu.map(p => [hash(ix(p.q, p.r), 9), p]).sort((a, b) => a[0] - b[0]).forEach(([, p]) => { const i = ix(p.q, p.r), a = NAME.get(i); if (!a || a[0] > 4 || schon.has(a[1]) || p.orte || p.t.x || !p.t.e.some(k => "dt".includes(k)) || !p.t.e.some(istNetz)) return; schon.add(a[1]); p.orte = [`${a[1]} ${1 + Math.floor(hash(i, 5) * 40)}`]; });
    return neu;
  }
  /* Fehlt am Rand des Umkreises etwas, das es gibt? */
  function umkreisFehlt(T, q0, r0, weit, V) { const s0 = wabe ? q0 + (r0 - (r0 & 1)) / 2 : q0; for (let j = -weit; j <= weit; j++) for (const [u, r] of [[s0 + j, r0 - weit], [s0 + j, r0 + weit], [s0 - weit, r0 + j], [s0 + weit, r0 + j]]) { const q = wabe ? u - (r - (r & 1)) / 2 : u, k = q + "," + r; if (!T[k] && (V && k in V ? V[k] : gibts(q, r))) return true; } return false; }
  /* Kürzester Weg auf dem groben Netz, als Liste von Nummern. art: S Strasse, G Gleis, F Wasser */
  function route(a, b, art) {
    const ZEIT = [0, 1, 1.3, 1.6, 2.6, 2.6, 4], K = new Float32Array(2 * Z).fill(1e9), vor = new Int32Array(2 * Z).fill(-1), H = [], rein = (w, i) => { let c = H.length; H.push(null); while (c) { const o = (c - 1) >> 1; if (H[o][0] <= w) break; H[c] = H[o]; c = o; } H[c] = [w, i]; }, raus = () => { const o = H[0], l = H.pop(); if (H.length) { let c = 0; for (;;) { let d = 2 * c + 1; if (d >= H.length) break; if (d + 1 < H.length && H[d + 1][0] < H[d][0]) d++; if (H[d][0] >= l[0]) break; H[c] = H[d]; c = d; } H[c] = l; } return o; };
    const zx = N.mx(b), zy = N.my(b), rest = i => Math.hypot(N.mx(i) - zx, N.my(i) - zy) / 150; let ziel = -1; K[a] = 0; rein(rest(a), a);
    while (H.length) { const [, I] = raus(), i = I % Z, br = BR.get(i); if (i === b) { ziel = I; break; } const g = K[I]; for (let d = 0; d < n; d++) { if (br && i !== a && (br.o % (n / 2) === d % (n / 2)) !== I >= Z) continue; const p = i * n + d, w = art === "S" ? (GL[p] || KL[p] > 6 ? 0 : ZEIT[KL[p]]) : art === "G" ? (GL[p] ? 1 : 0) : art === "L" ? (LU.has(p) ? 1 : 0) : wass(i, d) ? 1 : 0; if (!w) continue; const j = N.nb(i, d); if (!drin(j)) continue; const o = g + w, c = BR.get(j), J = c && c.o % (n / 2) === d % (n / 2) ? j + Z : j; if (o < K[J]) { K[J] = o; vor[J] = I; rein(o + rest(j), J); } } }
    if (ziel < 0) return null; const L = [ziel]; while (L[0] !== a) L.unshift(vor[L[0]]); return L.map(i => i % Z);
  }
  /* Das nächste Stück mit diesem Netz: [Nummer, Abstand in Metern] */
  function nahes(x, y, art, weit = 14) { const hat = i => { let c = 0; for (let d = 0; d < n; d++) { const p = i * n + d; if (art === "S" ? KL[p] && KL[p] < 7 && !GL[p] : art === "G" ? GL[p] : wass(i, d)) c++; } return c > 1 && (art !== "S" || !arme(GL, i).length); }, i = such(x, y, hat, weit); if (i === null) return null; const [u, v] = xy(i); return [i, Math.hypot(u - x, v - y)]; }
  /* Strassennamen mit einer Stelle, zum Suchen */
  function strassen() { const M = new Map(); for (const [i, a] of NAME) if (a[0] < 6 && !M.has(a[1])) M.set(a[1], i); return M; }
  /* Für Wegsuche und Wegweiser gelten dieselben Änderungen */
  for (const [k, p] of Object.entries(FEST)) { const i = ix(...k.split(",").map(Number)); for (let d = 0; d < n; d++) { const c = p ? p.t.e[(((zu(d) - p.rot) % n) + n) % n] : "", s = STRASSE.indexOf(c) + 1 || ("bv".includes(c) && c ? 6 : 0), g = c === "z" ? 2 : c === "g" ? 1 : 0; for (const x of [i * n + d, N.nb(i, d) * n + G(d)]) { KL[x] = s; GL[x] = g; } } }
  /* Beispielflug aus flug.json (tools/atlas/flug.mjs): zwei Pisten und die Luftstrecke dazwischen, Stück für Stück. Wege unter den Pisten fallen weg */
  let FLUG = null; if (FL) {
    const P = FL.P.map(([q, z]) => ix(q, z)), L = P.length; [...P.slice(0, FL.start), ...P.slice(-FL.ziel)].forEach(i => { for (let d = 0; d < n; d++) { if (KL[i * n + d]) ohne(KL, i, d); if (GL[i * n + d]) ohne(GL, i, d); } nass[i] = 0; });
    for (let j = 1; j < L; j++) { const d = N.richtung(P[j - 1], P[j]), c = j < FL.start || j > L - FL.ziel ? "p" : "l"; LU.set(P[j - 1] * n + d, c); LU.set(P[j] * n + G(d), c); } FLUG = { P, start: FL.start, ziel: FL.ziel };
  }
  /* Brücken: Wo Strasse und Gleis oder Strasse und Autobahn gerade kreuzen, entscheidet die nächste echte Kreuzung (EC.kreuz: x, y, Klasse oben, Klasse unten, 1 oder 0 für Bahnübergang), wer oben ist */
  if (EC.kreuz) {
    const Q = new Map(), s = (x, y) => (x >> 6) + "," + (y >> 6); for (const k of EC.kreuz) { const a = s(k[0], k[1]); (Q.get(a) || Q.set(a, []).get(a)).push(k); }
    const nah = (i, bahn, k) => { const [x, y] = xy(i); let b = null, bw = 70; for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) for (const q of Q.get((x >> 6) + a + "," + ((y >> 6) + c)) || []) { if ((q[2] === 7 || q[3] === 7) !== bahn) continue; const w = Math.hypot(q[0] - x, q[1] - y) + (q[2] === k || q[3] === k ? 0 : 25); if (w < bw) { bw = w; b = q; } } return b; };
    for (let i = 0; i < Z; i++) { if (!drin(i) || nass[i] || quer[i] >= 0 || N.kreisel.has(i) || SCHARF.has(i) || HALT.has(i)) continue; const g = arme(GL, i), S = arme(KL, i), k = d => KL[i * n + d]; if (S.some(d => k(d) > 6) || [...g, ...S].some(d => { const j = N.nb(i, d); return !drin(j) || nass[j] || quer[j] >= 0; })) continue;
      let o, u, q; if (grad(g) && grad(S)) { q = nah(i, true, Math.min(k(S[0]), k(S[1]))); if (!q || !q[4]) continue; [o, u] = q[2] === 7 ? [g[0], S[0]] : [S[0], g[0]]; BR.set(i, { o, u, oS: q[2] !== 7, uS: q[2] === 7 }); }
      else if (!g.length && S.length === 4 && S.every(d => S.includes((d + n / 2) % n))) { const [a, b] = S.filter(d => d < n / 2), A = k(a) === 1 && k(a + n / 2) === 1, B = k(b) === 1 && k(b + n / 2) === 1; if (A === B) continue; q = nah(i, false, 1); const m = A ? a : b, w = A ? b : a; [o, u] = q && q[2] === 1 ? [m, w] : [w, m]; BR.set(i, { o, u, oS: 1, uS: 1 }); } }
    /* Wo dieselbe Kante bei einem Stück oben und beim nächsten unten wäre, bleibt nur eine Brücke */
    for (const [i, b] of [...BR]) for (const [d, oben] of [[b.o, 1], [G(b.o), 1], [b.u, 0], [G(b.u), 0]]) { const c = BR.get(N.nb(i, d)); if (c && ((c.o % (n / 2) === d % (n / 2)) ? 1 : 0) !== oben) { BR.delete(i); break; } }
  }
  return { n, name: i => NAME.get(i)?.[1], teilen, N, R, LU, FLUG, BR, bau: { arme, ohne, drin, G }, f, zu, xy, kanten, land, stueck, umkreis, umkreisFehlt, vor, eins, route, nahes, strassen, qr, ix, wass, quer: i => quer[i] >= 0, HALT, WAHR, SEE, zone, PLATZ, TEMPO, KETTE, SCHARF, vorfahrt, WEICHE, GL, KL, nass };
}
