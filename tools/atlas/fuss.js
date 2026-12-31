  /* ---------- Zu Fuss: alle Leute, graue und eigene ----------
     Wer zu Fuss geht, bleibt auf dem Trottoir seiner Strassenseite und folgt ihm um jede Ecke. So überquert man nie eine Strasse.
     Auf die andere Seite kommt man nur auf einem Fussgängerstreifen. Auf Fusswegen und Kieswegen geht man in der Mitte.
     v.K Kacheln, v.S[i] Seite beim Betreten der Kachel i (1 rechts, −1 links, 0 Weg), v.X[i] = hier geht es über den Streifen. */
  const fgStrasse = w => w && klasse(w) > 0 && klasse(w) < 5, fgWeg = w => w && klasse(w) > 4 && klasse(w) < 7;
  const fgArme = (k, e) => { const t = kachel(k); return t && t["s" + e]; }, fgZahl = A => A.reduce((n, w) => n + (fgStrasse(w) ? 1 : 0), 0);
  const fgEbene = (n, g, e) => { const u = kachel(n); return u ? ([e, 0, 1, -1].find(x => u["s" + x] && u["s" + x][g]) ?? 0) : 0; };
  /* Darf man auf dieser Kachel hinüber? 1 = hier ist ein Streifen, 2 = hier könnte einer sein */
  function fgStreifen(k, e) {
    if (e) return 0; const F = V.anlage.get(k), t = kachel(k); if (F && F.streifen) return 1; if (F && F.bucht) return 0;
    if (!t || t.g0 || t.g1 || t.s1 || imKreisel(k) || (F && F.halt)) return 0; const L = t.s0.map((w, d) => (w ? d : -1)).filter(d => d >= 0); return L.length === 2 && L.every(d => fgStrasse(t.s0[d])) && Math.abs(L[1] - L[0]) === R.n / 2 ? 2 : 0;
  }
  /* Wohin kann man weiter, wenn man von der Seite a auf der Strassenseite s kommt? [Arm, Seite, über den Streifen] */
  function fgZuege(k, e, a, s, ohne) {
    const A = fgArme(k, e), n = R.n, W = []; if (!A) return W; const strassen = fgZahl(A);
    const reihe = (z, x) => { for (let j = 1; j < n; j++) { const b = (a - z * j + 2 * n) % n; if (fgWeg(A[b])) W.push([b, 0, x]); else if (fgStrasse(A[b])) { W.push([b, z, x]); return; } } };
    if (s) { reihe(s, 0); if (!ohne && strassen === 2) { const q = fgStreifen(k, e); if (q) reihe(-s, q); } }
    else if (!strassen) A.forEach((w, b) => b !== a && fgWeg(w) && W.push([b, 0, 0])); else { reihe(1, 0); reihe(-1, 0); }
    return W;
  }
  /* Abstand von der Mitte an einem Arm */
  const fgAb = (w, s) => { const q = w ? klasse(w) : 3; return q === 6 ? 0 : q === 5 ? 10 : (s || 1) * (KERN.BREITE[q] / 2 + 14); };
  function fgOrt(v, s) {
    const p = punkt(v, s), i = p.i, k = v.K[i], a = i ? R.richtung(k, v.K[i - 1]) : -1, b = i + 1 < v.K.length ? R.richtung(k, v.K[i + 1]) : -1, A = fgArme(k, v.E[i]) || [];
    const q0 = v.S[i], q1 = v.X[i] ? q0 : (v.S[i + 1] ?? q0), nachher = v.X[i] ? v.S[i + 1] : q1; let o0 = fgAb(A[a >= 0 ? a : b], q0), o1 = fgAb(A[b >= 0 ? b : a], v.X[i] && !v.q && p.u > 0.5 ? nachher : q1); if (a < 0) o0 = o1; if (b < 0) o1 = o0;
    const u = p.u, g = o0 && !o1 ? Math.max(0, (u - 0.5) * 2) : o1 && !o0 ? Math.min(1, u * 2) : u, h = g * g * (3 - 2 * g); let w = o0 + (o1 - o0) * h;
    if (w && imKreisel(k)) w += Math.sign(w) * Math.max(0, 70 - Math.abs(w)) * Math.sin(Math.PI * u);
    if (a >= 0 && b >= 0 && fgWeg(A[a]) && fgWeg(A[b]) && fgZahl(A)) { let z = -1; for (let j = 1, frei = true; j < R.n && frei; j++) { const c = (a - j + R.n) % R.n; if (c === b) z = 1; if (c === b || fgStrasse(A[c])) frei = false; } w += z * 49 * Math.sin(Math.PI * u); } /* von Weg zu Weg neben der Strasse vorbei */
    if (R.wabe && a >= 0 && b >= 0) { const d = (b - a + 6) % 6; if ((d === 1 && w < -36) || (d === 5 && w > 36)) w = Math.sign(w) * (Math.abs(w) - (Math.abs(w) - 36) * Math.sin(Math.PI * u)); } /* enge Innenkurve */
    { const F = !v.E[i] && a >= 0 && b >= 0 && V.anlage.get(k); if (F && F.bucht && (a < b ? 1 : -1) * F.bucht * w > 0) w += Math.sign(w) * 26 * Math.min(1, 1.6 * Math.sin(Math.PI * u)); }
    if (v.q != null) w *= 1 - 2 * v.q; if (v.aussen) w += Math.sign(w) * v.aussen;
    return { x: p.x - p.ty * w, y: p.y + p.tx * w, tx: p.tx, ty: p.ty, i, u: p.u, w, vorn: p, hinten: p };
  }
  function fgLage(v) { const o = fgOrt(v, v.s); if (v.q > 0) { const z = Math.sign(o.w || 1) * (v.q < 0.5 ? -1 : 1), n = [-o.ty * z, o.tx * z]; o.tx = n[0]; o.ty = n[1]; } return o; }
  /* Jemanden mitten auf die Kachel k stellen: von der Seite a her, zur Seite b hin */
  function fgStell(v, k, e, a, b, s) {
    const A = fgArme(k, e), n = R.n / 2, na = R.nb(k, a), nb = R.nb(k, b), z = w => (fgWeg(w) ? 0 : s);
    Object.assign(v, { K: [na, k, nb], E: [fgEbene(na, (a + n) % R.n, e), e, fgEbene(nb, (b + n) % R.n, e)], Q: [null, R.ri[(a + n) % R.n], R.ri[b]], S: [z(A[a]), z(A[a]), z(A[b])], X: [0, 0, 0], C: null, i: 1, s: 0, q: null, plan: 0, halt: null, wartet: false }); messe(v); v.s = v.C[1] + teil(v, 1).len / 2; const p = fgLage(v); v.x = p.x; v.y = p.y; v.tx = p.tx; v.ty = p.ty;
  }
  /* Taugt die Kachel als Standort? Gibt die beiden Arme zurück */
  function fgPlatz(k) { const t = kachel(k), A = t && t.s0; if (!A || t.g0 || imKreisel(k)) return null; const L = A.map((w, d) => (fgStrasse(w) || fgWeg(w) ? d : -1)).filter(d => d >= 0), n = fgZahl(A); return L.length === 2 && (n === 2 || n === 0) && !A.some(w => w && klasse(w) === 0) ? L : null; }
  /* eigene Leute an ihren Ort stellen, sobald das Blatt da ist */
  function fgSetz(v) {
    const x = v.ort.x * f, y = v.ort.y * f; let offen = false;
    for (let n = 0; n < 160; n++) {
      const r = 75 * Math.sqrt(n), k = R.bei(x + r * Math.cos(n * 2.4), y + r * Math.sin(n * 2.4)), t = kachel(k); if (t === undefined) { offen = true; break; } const L = fgPlatz(k); if (!L) continue;
      const c = R.mitte(k), d = R.ri[L[1]], s = -d[1] * (x - c[0]) + d[0] * (y - c[1]) < 0 ? -1 : 1; fgStell(v, k, 0, L[0], L[1], s); if (v.ziel) v.plan = 1; return true;
    }
    return !offen && null;
  }
  /* Den Weg umdrehen: Man bleibt auf demselben Trottoir stehen und schaut in die andere Richtung */
  function fgDreh(v) {
    const i = v.i, hat = i + 1 < v.K.length, l = teil(v, i).len, in0 = v.s - v.C[i], neg = q => (q ? -q : 0); if (!i) return false;
    const K = hat ? [v.K[i + 1], v.K[i], v.K[i - 1]] : [v.K[i], v.K[i - 1]], E = hat ? [v.E[i + 1], v.E[i], v.E[i - 1]] : [v.E[i], v.E[i - 1]], um = q => q && [-q[0], -q[1]];
    const S = hat ? [neg(v.S[i + 1]), neg(v.S[i + 1]), neg(v.S[i])] : [neg(v.S[i]), neg(v.S[i])], Q = hat ? [null, um(v.Q[i + 1]), um(v.Q[i])] : [null, um(v.Q[i])];
    Object.assign(v, { K, E, S, Q, X: K.map(() => 0), C: null, i: 0 }); messe(v); v.i = hat ? 1 : 0; v.s = Math.min(v.ende - 0.01, v.C[v.i] + Math.max(0, l - in0)); v.halt = null; return true;
  }
  function fgAn(v, b, s, x) { /* eine Kachel anhängen */
    const j = v.K.length - 1, k = v.K[j], n = R.nb(k, b); v.X[j] = x; v.K.push(n); v.E.push(fgEbene(n, (b + R.n / 2) % R.n, v.E[j])); v.Q.push(R.ri[b]); v.S.push(s); v.X.push(0); messe(v, j); if (x === 2) fgNeu(k);
  }
  /* neuer Fussgängerstreifen auf einem geraden Stück Strasse */
  function fgNeu(k, still) {
    const t = kachel(k), F = anlage(k); if (F.streifen) return; const d = t.s0.findIndex(w => w), c = R.mitte(k), g = R.ri[d]; Object.assign(F, { streifen: true, x: c[0], y: c[1], qx: -g[1], qy: g[0], halb: KERN.BREITE[klasse(t.s0[d])] / 2 }); if (still) return;
    streifenNah.push(F); stuecke.forEach(s => (s.alt = true)); if (raum && raum.neuBei) raum.neuBei(k);
  }
  /* geht es an der letzten Kachel weiter? zufall: graue Leute biegen ab und gehen manchmal über den Streifen */
  function fgWeiter(v, zufall) {
    const j = v.K.length - 1; if (j < 1 || !v.S || kachel(v.K[j]) === undefined) return false; const a = R.richtung(v.K[j], v.K[j - 1]), L = fgZuege(v.K[j], v.E[j], a, v.S[j], j === v.i && v.s > v.C[j] + 60).filter(q => q[2] !== 2);
    if (!L.length) return false; let W = L.filter(q => !q[2]); const X = L.filter(q => q[2]); if (zufall && X.length && Math.random() < 0.4) W = X; if (!W.length) W = X;
    const q = zufall ? W[Math.floor(Math.random() * W.length)] : W.sort((p, q) => !p[1] - !q[1] || Math.abs(Math.abs(p[0] - a) - R.n / 2) - Math.abs(Math.abs(q[0] - a) - R.n / 2))[0]; fgAn(v, ...q); return true;
  }
  /* Weg zum Ziel auf den Trottoirs suchen. Über eine Strasse geht es nur auf Streifen; fehlt weit herum einer, entsteht ein neuer. */
  function fgPlan(v) {
    v.plan = 0; const z = v.ziel; if (!z) return false; const q = z.k && z.stand === stand ? { k: z.k } : (() => { const n = naechste(v, z.x, z.y); if (!n) return null; const w = KERN.weg(R, f, n.e); return { k: w.K[stelle(n.e, w, n.s)] }; })(); if (!q) return false; z.k = q.k; z.stand = stand;
    if (v.K[v.i] === z.k) { v.halt = Math.max(v.s, Math.min(v.ende - 0.01, v.C[v.i] + 75)); return true; }
    const Z = R.mitte(z.k), n2 = R.n / 2, rest = k => { const c = R.mitte(k); return Math.hypot(c[0] - Z[0], c[1] - Z[1]); }, best = new Map(), H = [], id = (k, a, s) => (k * 6 + a) * 3 + s + 1;
    const rein = (o, w) => { let i = H.length; H.push(null); while (i) { const p = (i - 1) >> 1; if (H[p][0] <= w) break; H[i] = H[p]; i = p; } H[i] = [w, o]; }, raus = () => { const o = H[0], l = H.pop(); if (H.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= l[0]) break; H[i] = H[c]; i = c; } H[i] = l; } return o[1]; };
    const setz1 = o => { const i = id(o.k, o.a, o.s); if (o.c < (best.get(i) ?? 1e18)) { best.set(i, o.c); rein(o, o.c + rest(o.k)); } }, i = v.i, u = (v.s - v.C[i]) / (teil(v, i).len || 1);
    if (i) setz1({ k: v.K[i], e: v.E[i], a: R.richtung(v.K[i], v.K[i - 1]), s: v.S[i], c: 0, vor: null, start: 1, ohne: u > 0.45 });
    if (i + 1 < v.K.length) setz1({ k: v.K[i], e: v.E[i], a: R.richtung(v.K[i], v.K[i + 1]), s: v.S[i + 1] ? -v.S[i + 1] : 0, c: 40, vor: null, start: 2, ohne: u < 0.55 }); else if (i) setz1({ k: v.K[i - 1], e: v.E[i - 1], a: R.richtung(v.K[i - 1], v.K[i]), s: v.S[i] ? -v.S[i] : 0, c: 190, vor: null, start: 3 });
    let ende = null, rand = null, rw = 1e18, runden1 = 0;
    while (H.length && runden1++ < 60000) {
      const o = raus(); if (o.c > best.get(id(o.k, o.a, o.s))) continue; if (o.k === z.k && !o.start) { ende = o; break; }
      if (kachel(o.k) === undefined) { const w = o.c + 1.5 * rest(o.k); if (w < rw) { rw = w; rand = o; } continue; }
      for (const [b, s, x] of fgZuege(o.k, o.e, o.a, o.s, o.ohne)) { const n = R.nb(o.k, b), g = (b + n2) % R.n; setz1({ k: n, e: fgEbene(n, g, o.e), a: g, s, c: o.c + 150 + (x === 1 ? 70 : x === 2 ? 1500 : 0), vor: o, b, x }); }
    }
    ende = ende || rand; if (!ende || ende.start) return false; const W = []; for (let o = ende; o.vor; o = o.vor) W.unshift(o); let st = ende; while (st.vor) st = st.vor;
    if (st.start > 1 && !fgDreh(v)) return false;
    const m = st.start === 3 ? 1 : v.i; [v.K, v.E, v.Q, v.S, v.X].forEach(l => (l.length = m + 1)); messe(v, Math.max(0, m - 1)); W.forEach(o => fgAn(v, o.b, o.s, o.x)); v.ganz = ende.k === z.k;
    if (v.ganz) { const j = v.K.length - 1; fgWeiter(v); v.halt = Math.min(v.ende - 0.01, v.C[j] + (v.K.length > j + 1 ? teil(v, j).len / 2 : 74)); } else v.halt = null; return true;
  }
  function fgKuerze(v) { if (v.K.length < 40 || v.i < 24) return; const n = v.i - 3, h = v.s - v.C[v.i], d = v.C[n]; [v.K, v.E, v.Q, v.S, v.X].forEach(l => l.splice(0, n)); v.i -= n; v.C = null; messe(v); v.s = v.C[v.i] + h; if (v.halt != null) v.halt -= d; }
  /* Ein Zeitschritt */
  function fgSchritt(v, dt, parkiert) {
    if (!v.S) { v.v = 0; if (v.ort && kachel(v.K ? v.K[v.i] : 0) !== undefined) fgSetz(v); return; }
    v.i = bei(v, v.s); v.warum = null; v.quert = false; if (v.grau) fgKuerze(v); else if (v.K.length > 90) fgKuerze(v);
    if (v.plan && v.q == null && !fgPlan(v)) { v.ziel = null; v.faehrt = false; if (!v.grau) melde("Dorthin gibt es keinen Weg zu Fuss."); }
    const tempo = v.faehrt ? (v.grau ? 4.3 : Math.min(v.max, v.tempo * 5)) : 0, weit = (tempo / 3.6) * f * dt; v.v = tempo;
    if (v.q != null) { /* auf dem Streifen oder davor */
      const F = V.anlage.get(v.K[v.i]) || {}, b = Math.abs(fgAb((fgArme(v.K[v.i], v.E[v.i]) || []).find(w => fgStrasse(w)), 1));
      if (v.q === 0) { if (v.faehrt) F.wartet = true; v.warte -= dt; v.v = 0; if (v.warte > 0 || !tempo) { v.warum = "Schauen, ob frei ist"; return fgFertig(v, 0); } if (V.nahe(F)) { v.warte = 0.3; return fgFertig(v, 0); } }
      v.quert = true; F.wartet = true; const h = tempo ? weit : v.q > 0.05 && !v.grau ? 0 : weit; v.q += h / (2 * b); v.v = tempo; if (v.q >= 1) { v.q = null; v.X[v.i] = 0; v.S[v.i] = v.S[v.i + 1]; v.quert = false; v.s += 0.05; } return fgFertig(v, h);
    }
    if (!tempo) return fgFertig(v, 0); let ziel = v.s + weit;
    if (v.K.length - v.i < 4 && !(v.ziel && v.ganz)) { if (v.ziel) { if (kachel(v.K[v.K.length - 1]) !== undefined) v.plan = 1; } else for (let n = 0; n < 3 && v.K.length - v.i < 4 && fgWeiter(v, v.grau); n++); }
    const naechsteK = v.K[v.i + 1]; if (naechsteK !== undefined && ziel > v.C[v.i + 1] - 9) { if (kachel(naechsteK) === undefined) { v.v = 0; return fgFertig(v, 0); } if (V.zu.has(naechsteK) && !V.zu.has(v.K[v.i])) { v.warum = "Die Schranke ist zu"; v.v = 0; return fgFertig(v, 0); } }
    if (v.X[v.i]) { const m = v.C[v.i] + teil(v, v.i).len / 2; if (v.s <= m && ziel >= m) { v.s = m; v.q = 0; v.warte = v.grau ? 1.2 : 0.4; return fgFertig(v, 0); } }
    if (v.halt != null && ziel >= v.halt) { v.s = v.halt; v.halt = null; v.v = 0; v.faehrt = false; const o = v.ziel; v.ziel = null; if (o && !v.grau) { melde(`${v.name} ist angekommen${o.n ? ": " + o.n : ""}.`); zeige(); } return fgFertig(v, 0); }
    if (ziel >= v.ende - 0.5) { v.s = v.ende - 0.01; v.i = v.K.length - 1; if (fgDreh(v)) { if (!v.grau && v === akt()) melde("Hier ist der Weg zu Ende. Es geht zurück."); } else v.faehrt = false; return fgFertig(v, 0); }
    v.s = ziel; v.i = bei(v, v.s);
    /* um parkierte Fahrzeuge aussen herum */
    const d = parkiert && parkiert.some(q => Math.hypot(q.x - v.x, q.y - v.y) < q.r) ? 22 : 0; v.aussen = (v.aussen || 0) + Math.max(-weit, Math.min(weit, d - (v.aussen || 0)));
    fgFertig(v, weit);
  }
  function fgFertig(v, weit) { v.weg += weit; const p = fgLage(v); v.x = p.x; v.y = p.y; v.tx = p.tx; v.ty = p.ty; }
  /* graue Leute in der Nähe aufstellen */
  function fgGrau(v, p, W) {
    for (let n = 0; n < 24; n++) {
      const w = Math.random() * 6.283, d = Math.sqrt(Math.random()) * W, k = R.bei(p.x + d * Math.cos(w), p.y + d * Math.sin(w)), L = fgPlatz(k); if (!L) continue; const t = kachel(k); if (!inStadt(t) && fgZahl(t.s0) && Math.random() < 0.85) continue;
      const um = Math.random() < 0.5; fgStell(v, k, 0, L[um ? 1 : 0], L[um ? 0 : 1], Math.random() < 0.5 ? 1 : -1); v.faehrt = true; v.ziel = null; v.aussen = 0; return true;
    }
    return false;
  }
  /* eigene Leute: an der nächsten Kreuzung nach links, geradeaus oder rechts */
  function fgLenke(v, r) {
    if (!v.S) return; v.i = bei(v, v.s); let j = v.i + 1; for (let n = 0; n < 40; n++, j++) { if (j >= v.K.length && !fgWeiter(v)) break; const k = v.K[j], t = kachel(k), A = fgArme(k, v.E[j]); if (!t || !A) break; const a = R.richtung(k, v.K[j - 1]), L = A.map((w, b) => ((fgStrasse(w) || fgWeg(w)) && b !== a ? b : -1)).filter(b => b >= 0); if (L.length < 2) continue;
      const g = b => { const P = R.ri[a], Q = R.ri[b]; return (Math.atan2(-P[0] * Q[1] + P[1] * Q[0], -(P[0] * Q[0] + P[1] * Q[1])) * 180) / Math.PI; }, W = L.filter(b => (r ? g(b) * r > 20 : Math.abs(g(b)) < 20)).sort((p, q) => Math.abs(g(p) - 90 * r) - Math.abs(g(q) - 90 * r)); if (!W.length) continue;
      const m = R.nb(k, W[0]), c = R.mitte(m); v.ziel = { x: c[0] / f, y: c[1] / f, k: m, stand }; v.plan = 1; v.faehrt = true; return zeige(); }
    melde("Hier gibt es in der Nähe keine solche Abzweigung.");
  }
