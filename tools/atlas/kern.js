/* Atlas-Kern: aus echten Linien (linien.py) werden Kacheln oder Waben, Blatt für Blatt. Läuft im Arbeiter und auf der Seite.
   Jede Strasse sucht ihren Kachelweg allein aus ihrer eigenen Linie. Darum passt jedes Blatt an den Rand des nächsten,
   ohne dass die Blätter voneinander wissen.
   Masse: 1 Kachel = 150 Einheiten (= 15 cm in H0), m = Meter pro Kachel. */
const KERN = (() => {
  const BLATT = 64, /* Kacheln pro Blattseite */
    BREITE = [100, 70, 65, 50, 35, 30, 14, 0], /* Autobahn, Haupt-, Dorf-, Quartierstrasse, Gasse, Kiesweg, Fussweg, Gleis */
    TEMPO = [100, 60, 50, 30, 20, 20, 15, 0],
    W3 = Math.sqrt(3) / 2;

  function lies(roh) {
    let o = 0;
    const u = () => {
        let n = 0, f = 1, b;
        do { b = roh[o++]; n += (b & 127) * f; f *= 128; } while (b > 127);
        return n;
      },
      i = () => { const n = u(); return n & 1 ? -(n + 1) / 2 : n / 2; };
    const [br, ho, x0, y0, l1, l2, l3, l4] = Array.from({ length: 8 }, u), start = o, L = [], F = [], H = [];
    let x = 0, y = 0;
    for (let k = u(); k--; ) {
      const a = u(), e = { nr: L.length, k: a & 7, ein: (a >> 3) & 1, n: a & 16 ? u() : 0, eb: [], p: null, len: 0 };
      for (let q = a >> 5; q--; ) { const s = u(), d = u(); e.eb.push([s, s + d, u()]); }
      const n = u(), p = new Float64Array(2 * n);
      for (let j = 0; j < n; j++) { p[2 * j] = x += i(); p[2 * j + 1] = y += i(); if (j) e.len += Math.hypot(p[2 * j] - p[2 * j - 2], p[2 * j + 1] - p[2 * j - 1]); }
      e.p = p; e.box = kasten(p); L.push(e);
    }
    o = start + l1; x = y = 0;
    for (let k = u(); k--; ) {
      const f = { k: u(), r: [] };
      for (let r = u(); r--; ) { const n = u(), p = new Float64Array(2 * n); for (let j = 0; j < n; j++) { p[2 * j] = x += i(); p[2 * j + 1] = y += i(); } f.r.push(p); }
      f.box = kasten(f.r[0]); F.push(f);
    }
    o = start + l1 + l2; x = y = 0;
    for (let k = u(); k--; ) { x += i(); y += i(); H.push([x, y, u(), u(), u()]); }
    o = start + l1 + l2 + l3;
    const namen = JSON.parse(new TextDecoder().decode(roh.subarray(o, o + l4)));
    verbinde(L); schienen(L); return { br, ho, x0, y0, L, F, H, namen };
  }
  /* Gleisenden: Die Daten hängen ein Gleis quer (im rechten Winkel) an das Nachbargleis oder lassen eine kleine Lücke. Eine Weiche läuft aber
     flach hinein: Das Querstück fällt weg, und das Gleis trifft das andere erst weiter vorn in seiner Fahrtrichtung. */
  function verbinde(L) {
    const G = L.filter(e => e.k === 7), naechster = (e, x, y, gr) => {
      let b = null; G.forEach(o => { if (o === e) return; const p = o.p; let s = 0; for (let j = 2; j < p.length; j += 2) { const ax = p[j - 2], ay = p[j - 1], dx = p[j] - ax, dy = p[j + 1] - ay, l = Math.hypot(dx, dy) || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (l * l))), d = Math.hypot(ax + t * dx - x, ay + t * dy - y); if (d < gr && (!b || d < b.d)) b = { d, o, s: s + t * l, tx: dx / l, ty: dy / l }; s += l; } }); return b;
    }, bei = (p, m) => { let s = 0; for (let j = 2; j < p.length; j += 2) { const l = Math.hypot(p[j] - p[j - 2], p[j + 1] - p[j - 1]); if (m <= s + l || j === p.length - 2) { const t = Math.max(0, Math.min(1, (m - s) / (l || 1))); return [p[j - 2] + t * (p[j] - p[j - 2]), p[j - 1] + t * (p[j + 1] - p[j - 1])]; } s += l; } }, neu = [];
    G.forEach(e => [1, 0].forEach(z => {
      let P = []; for (let j = 0; j < e.p.length; j += 2) P.push([e.p[j], e.p[j + 1]]); if (!z) P.reverse(); const E = P[P.length - 1], ganz = naechster(e, E[0], E[1], 75); if (!ganz) return;
      /* Fahrtrichtung etwa 60 m vor dem Ende, ohne das Querstück */
      const Q = [...P]; while (Q.length > 2 && Math.hypot(Q[Q.length - 1][0] - Q[Q.length - 2][0], Q[Q.length - 1][1] - Q[Q.length - 2][1]) < 24) { const a = Q[Q.length - 2], b = Q[Q.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (Math.abs(((b[0] - a[0]) * ganz.tx + (b[1] - a[1]) * ganz.ty) / l) > 0.8) break; Q.pop(); }
      const F = Q[Q.length - 1]; let i = Q.length - 2; while (i > 0 && Math.hypot(F[0] - Q[i][0], F[1] - Q[i][1]) < 60) i--;
      const hl = Math.hypot(F[0] - Q[i][0], F[1] - Q[i][1]) || 1, h = [(F[0] - Q[i][0]) / hl, (F[1] - Q[i][1]) / hl], n = naechster(e, F[0], F[1], 110); if (!n) return;
      const c = h[0] * n.tx + h[1] * n.ty; if (n.d < 2 && Math.abs(c) > 0.7) return; if (Math.abs(c) < 0.35) { if (ganz.d < 2 && Q.length === P.length) return; if (ganz.d >= 2) return; }
      const len = n.o.len || 0, m = n.s + Math.sign(c) * Math.max(75, 4.5 * n.d), T = bei(n.o.p, Math.max(0, Math.min(len, m)));
      if (Math.hypot(T[0] - F[0], T[1] - F[1]) < 20) return; neu.push({ e, z, Q, T });
    }));
    neu.forEach(({ e, z, T, Q }) => {
      let P = []; for (let j = 0; j < e.p.length; j += 2) P.push([e.p[j], e.p[j + 1]]); if (!z) P.reverse(); const lang = P => P.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]) : 0), 0);
      const vor = lang(P), N = Q[Q.length - 1]; while (P.length > 2 && P[P.length - 1] !== N && (P[P.length - 1][0] !== N[0] || P[P.length - 1][1] !== N[1])) P.pop(); P.push(T); const nach = lang(P); if (!z) { P.reverse(); e.eb = e.eb.map(([a, b, w]) => [Math.max(0, a + nach - vor), Math.max(0, b + nach - vor), w]); }
      e.p = e.p.constructor.from(P.flat()); e.len = nach; e.box = kasten(e.p);
    });
    /* an[z]: das durchgehende Gleis, in das dieses Ende flach einmündet, und in welche Richtung (r) es dort weitergeht */
    const haengt = (o, e, t = 0) => o === e || t > 40 || !!(o.an && o.an.some(a => a && haengt(a.o, e, t + 1))); /* keine Kreise */
    [...G].sort((a, b) => a.len - b.len).forEach(e => { e.an = [1, 0].map(z => { const p = e.p, n = p.length, i = z ? n - 2 : 0, x = p[i], y = p[i + 1]; let j = i; do j += z ? -2 : 2; while (j > 0 && j < n - 2 && Math.hypot(p[j] - x, p[j + 1] - y) < 40); const b = naechster(e, x, y, 3), l = Math.hypot(x - p[j], y - p[j + 1]) || 1; if (!b || (b.o.len <= e.len && (b.s < 60 || b.s > b.o.len - 60)) || haengt(b.o, e)) return null; const c = ((x - p[j]) * b.tx + (y - p[j + 1]) * b.ty) / l; return Math.abs(c) < 0.5 ? null : { o: b.o, s: b.s, r: Math.sign(c) }; }).reverse(); });
  }
  /* Echte Gleise in einem Gitter von 100 m, damit jede Strasse schnell weiss, welches Gleis neben ihr liegt */
  let SCHIENEN = null;
  function schienen(L) {
    const G = new Map(); L.forEach(e => {
      if (e.k !== 7) return; const p = e.p; let s = 0;
      for (let j = 2; j < p.length; j += 2) {
        const l = Math.hypot(p[j] - p[j - 2], p[j + 1] - p[j - 1]), t = { e, s, l: l || 1, x: p[j - 2], y: p[j - 1], u: p[j] - p[j - 2], v: p[j + 1] - p[j - 1] }, n = Math.ceil(l / 50) || 1, da = new Set();
        for (let q = 0; q <= n; q++) { const a = Math.floor((t.x + (t.u * q) / n) / 100), b = Math.floor((t.y + (t.v * q) / n) / 100); for (let i = -1; i <= 1; i++) for (let h = -1; h <= 1; h++) da.add((b + h) * 4096 + a + i); }
        da.forEach(k => (G.get(k) || G.set(k, []).get(k)).push(t)); s += l;
      }
    }); SCHIENEN = G;
  }
  /* Strassen und Wege laufen neben dem Gleis, nie darauf: Jeder Punkt, der auf einer Gleiskachel läge, rückt auf seiner Seite eine Kachel weiter.
     Wer das Gleis quert, springt so auf kürzestem Weg hinüber. Kreuzungspunkte rücken für alle ihre Strassen gleich. */
  function neben(R, f, e, hol) {
    const p = e.p, P = [], S = [], m = 150 / f; let s = 0, nah = null;
    const punkt = (x, y, s, ende) => {
      S.push(s); const L = SCHIENEN && SCHIENEN.get(Math.floor(y / 100) * 4096 + Math.floor(x / 100)); let b = null, gr = m * 1.9;
      if (L) for (const t of L) { const q = Math.max(0, Math.min(1, ((x - t.x) * t.u + (y - t.y) * t.v) / (t.l * t.l))), d = Math.hypot(t.x + q * t.u - x, t.y + q * t.v - y); if (d < gr) { gr = d; b = [t, t.s + q * t.l, d]; } }
      if (!b || (ende && b[2] < 1.5) || b[0].e.eb.some(([a, z, w]) => w === 2 && b[1] > a && b[1] < z)) return P.push(x, y);
      const [t, gs] = b, w = hol(t.e), seite = t.u * (y - t.y) - t.v * (x - t.x) < 0 ? -1 : 1; (nah = nah || new Set()).add(w);
      let i = 0, z = w.K.length - 1; while (i < z) { const h = (i + z) >> 1; if (w.A[h] < gs) i = h + 1; else z = h; }
      let best = null; const X = x * f, Y = y * f;
      for (let j = Math.max(1, i - 5); j <= Math.min(w.K.length - 1, i + 5); j++) { const a = R.mitte(w.K[j - 1]), c = R.mitte(w.K[j]), u = c[0] - a[0], v = c[1] - a[1], q = Math.max(0, Math.min(1, ((X - a[0]) * u + (Y - a[1]) * v) / (u * u + v * v))), d = Math.hypot(a[0] + q * u - X, a[1] + q * v - Y); if (!best || d < best.d) best = { d, x: a[0] + q * u, y: a[1] + q * v, j }; }
      if (!best) return P.push(x, y);
      const a = R.mitte(w.K[Math.max(0, best.j - 3)]), c = R.mitte(w.K[Math.min(w.K.length - 1, best.j + 2)]), l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = (-(c[1] - a[1]) / l) * seite, ny = ((c[0] - a[0]) / l) * seite;
      const q = (X - best.x) * nx + (Y - best.y) * ny, soll = 150 * (R.wabe ? 1.05 : Math.abs(nx) + Math.abs(ny)); if (q >= soll) return P.push(x, y); P.push(x + ((soll - q) * nx) / f, y + ((soll - q) * ny) / f);
    };
    punkt(p[0], p[1], 0, true);
    for (let j = 2; j < p.length; j += 2) { const u = p[j] - p[j - 2], v = p[j + 1] - p[j - 1], l = Math.hypot(u, v), n = Math.max(1, Math.ceil(l / (0.6 * m))); for (let q = 1; q <= n; q++) punkt(p[j - 2] + (u * q) / n, p[j - 1] + (v * q) / n, s + (l * q) / n, j === p.length - 2 && q === n); s += l; }
    return nah ? { P, S, nah } : null;
  }
  function kasten(p) {
    const b = [1e9, 1e9, -1e9, -1e9];
    for (let j = 0; j < p.length; j += 2) { b[0] = Math.min(b[0], p[j]); b[1] = Math.min(b[1], p[j + 1]); b[2] = Math.max(b[2], p[j]); b[3] = Math.max(b[3], p[j + 1]); }
    return b;
  }

  /* Raster: Quadrate (Seiten N E S W) oder Waben mit Spitze oben (Seiten ab oben rechts im Uhrzeigersinn). Einheit 150 pro Kachel. */
  function raster(wabe) {
    const n = wabe ? 6 : 4, RH = wabe ? 150 * W3 : 150,
      ri = Array.from({ length: n }, (_, d) => { const a = wabe ? -60 + 60 * d : -90 + 90 * d; return [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]; }),
      key = (s, z) => (z + 1000) * 100000 + s + 1000, sz = k => [(k % 100000) - 1000, Math.floor(k / 100000) - 1000];
    const nb = (k, d) => {
      const z = Math.floor(k / 100000);
      if (!wabe) return k + [-100000, 1, 100000, -1][d];
      const u = z & 1;
      return k + [-100000 + u, 1, 100000 + u, 99999 + u, -1, -100001 + u][d];
    };
    const mitte = k => { const [s, z] = sz(k); return wabe ? [150 * (s + 0.5 + (z & 1 ? 0.5 : 0)), RH * (z + 0.5)] : [150 * (s + 0.5), 150 * (z + 0.5)]; };
    const bei = (x, y) => {
      if (!wabe) return key(Math.floor(x / 150), Math.floor(y / 150));
      let b = 0, bd = 1e18;
      const z0 = Math.round(y / RH - 0.5);
      for (let z = z0 - 1; z <= z0 + 1; z++) {
        const s = Math.floor(x / 150 - (z & 1 ? 0.5 : 0)), dx = x - 150 * (s + 0.5 + (z & 1 ? 0.5 : 0)), dy = y - RH * (z + 0.5), d = dx * dx + dy * dy;
        if (d < bd) { bd = d; b = key(s, z); }
      }
      return b;
    };
    const richtung = (a, b) => { for (let d = 0; d < n; d++) if (nb(a, d) === b) return d; return -1; };
    return { wabe, n, RH, ri, key, sz, nb, mitte, bei, richtung, merk: new Map(), f: 0 };
  }

  /* Kachelweg einer Strasse: [Kachel, Ebene, …]. Kurze Umwege über eine Ecke fallen weg, Anfang und Ende bleiben. */
  const MUND = 230; /* Meter vor dem Ende, in denen ein Gleis auf das andere übergehen darf */
  function pfad(R, f, e, hol) {
    const K = [], A = [], G = e.k < 7 ? neben(R, f, e, hol) : null, p = G ? G.P : e.p; /* A: Meter beim Eintritt */
    const nimm = (k, s) => { if (K.length && K[K.length - 1] === k) return; K.push(k); A.push(s); };
    const zwischen = (ax, ay, ka, sa, bx, by, kb, sb, t) => {
      if (ka === kb) return;
      if (R.richtung(ka, kb) >= 0) return nimm(kb, (sa + sb) / 2);
      if (t > 14) { /* genau über die Ecke: eine Nachbarkachel dazwischen */
        for (let d = 0; d < R.n; d++) { const m = R.nb(ka, d); if (R.richtung(m, kb) >= 0) { nimm(m, sa); break; } }
        return nimm(kb, sb);
      }
      const mx = (ax + bx) / 2, my = (ay + by) / 2, km = R.bei(mx, my), sm = (sa + sb) / 2;
      zwischen(ax, ay, ka, sa, mx, my, km, sm, t + 1); zwischen(mx, my, km, sm, bx, by, kb, sb, t + 1);
    };
    let s = 0, x = p[0] * f, y = p[1] * f, k = R.bei(x, y);
    nimm(k, 0);
    for (let j = 2; j < p.length; j += 2) {
      const X = p[j] * f, Y = p[j + 1] * f, l = Math.hypot(X - x, Y - y), n = Math.max(1, Math.ceil(l / 40)), ax = x, ay = y, s0 = s, sl = G ? G.S[j / 2] - G.S[j / 2 - 1] : l / f;
      for (let q = 1; q <= n; q++) {
        const u = ax + ((X - ax) * q) / n, v = ay + ((Y - ay) * q) / n, kk = R.bei(u, v), ss = s0 + (sl * q) / n;
        zwischen(x, y, k, s, u, v, kk, ss, 0); x = u; y = v; k = kk; s = ss;
      }
    }
    /* glätten */
    const kurz = (150 / f) * 0.45;
    for (let j = 1; j < K.length - 1; j++) {
      if (K[j - 1] === K[j + 1]) { K.splice(j, 2); A.splice(j, 2); j = Math.max(0, j - 2); continue; }
      const raus = m => j + m < K.length && R.richtung(K[j - 1], K[j + m]) >= 0;
      if (raus(1) && (e.k === 7 || A[j + 1] - A[j] < kurz)) { K.splice(j, 1); A.splice(j, 1); j = Math.max(0, j - 2); continue; }
      if (raus(2) && A[j + 2] - A[j] < 1.5 * kurz) { K.splice(j, 2); A.splice(j, 2); j = Math.max(0, j - 2); }
    }
    /* Neben dem Gleis, in das es einmündet, bleibt es bis kurz vor der Weiche auf eigenen Kacheln */
    const O = e.an && (e.an[0] || e.an[1]) ? new Set() : null; if (O) e.an.forEach(a => a && hol(a.o).K.forEach(k => O.add(k)));
    const mund = O ? j => (e.an[0] && A[j] < MUND) || (e.an[1] && A[A.length - 1] - A[j] < MUND) : null;
    const W = G && new Set(); if (G) G.nah.forEach(w => w.K.forEach((k, i) => i && (W.add(k * 8 + R.richtung(k, w.K[i - 1])), W.add(w.K[i - 1] * 8 + R.richtung(w.K[i - 1], k)))));
    schraeg(R, f, e, K, A, G ? (k, j, d) => W.has(k * 8 + ((d + R.n / 2) % R.n)) : O && ((k, j) => O.has(k) && !mund(j)), p, G && G.S); if (e.an) [0, 1].forEach(z => e.an[z] && muende(R, e.an[z], hol(e.an[z].o), z, K, A));
    const E = K.map(() => 0);
    e.eb.forEach(([a, b, w]) => { if (w > 2) return; for (let j = 1; j < K.length - 1; j++) if (A[j] < b && (A[j + 1] ?? 1e9) > a) E[j] = w === 1 ? 1 : -1; });
    /* Gleise: Zahl der Gleise (1 bis 4) beim Eintritt in jede Kachel. Beide Nachbarn lesen denselben Wert. */
    const N = e.k === 7 ? A.map(s => e.eb.reduce((n, [a, b, w]) => (w > 2 && s >= a && s < b ? w - 1 : n), 1)) : null;
    return { K, E, N, A };
  }
  /* Einmündung: Sobald das Gleis eine Kachel des anderen erreicht, läuft es auf dessen Kacheln weiter. So kreuzen sich die beiden nicht mehrmals. */
  function muende(R, an, w, z, K, A) {
    if (!z) { K.reverse(); A.reverse(); } const O = new Map(); w.K.forEach((k, i) => O.has(k) || O.set(k, i)); let ziel = 0; while (ziel + 1 < w.K.length && w.A[ziel + 1] <= an.s) ziel++;
    /* sanfteste Stelle für den Übergang suchen: Knicke zwischen den Richtungen der nächsten Kacheln */
    const bogen = T => { const S = []; for (let q = 1; q < T.length; q++) { const d = R.richtung(T[q - 1], T[q]); if (d < 0) return 99; S.push(R.ri[d]); } let w = 0, v = null; for (let q = 1; q < S.length; q++) { const u = [S[q - 1][0] + S[q][0], S[q - 1][1] + S[q][1]], l = Math.hypot(u[0], u[1]); if (l < 0.01) return 99; if (S[q - 1][0] * S[q][0] + S[q - 1][1] * S[q][1] < -0.1) w += 6; u[0] /= l; u[1] /= l; if (v) { const x = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))) / 0.7854; w += x * x; } v = u; } return w; };
    let best = null; const L = K.length;
    for (let i = 0; i < L; i++) {
      if (Math.abs(A[L - 1] - A[i]) > MUND) continue; const M = []; const h = O.get(K[i]); if (h !== undefined) M.push(h + an.r); for (let d = 0; d < R.n; d++) { const q = O.get(R.nb(K[i], d)); if (q !== undefined) M.push(q); }
      for (const j of M) {
        if ((ziel - j) * an.r < 0 && !(j === ziel + an.r && h === ziel)) continue; const T = [K[i - 3], K[i - 2], K[i - 1], K[i]].filter(k => k !== undefined); for (let q = j, m = 0; m < 4 && q >= 0 && q < w.K.length; q += an.r, m++) T.push(w.K[q]);
        const c = bogen(T) + 0.02 * (L - i); if (c < 90 && (!best || c < best.c)) best = { c, i, j };
      }
      if (h !== undefined && i > 0 && best) break; /* weiter vorn würden sich die Gleise kreuzen */
    }
    if (best) {
      const { i, j } = best, a = A[i], b = A[L - 1], N = []; for (let q = j; (ziel - q) * an.r >= 0 && q >= 0 && q < w.K.length; q += an.r) N.push(w.K[q]);
      K.length = A.length = i + 1; N.forEach((k, q) => { K.push(k); A.push(a + ((b - a) * (q + 1)) / (N.length + 1)); });
    }
    if (!z) { K.reverse(); A.reverse(); }
  }
  /* Der Weg bleibt auf den Kacheln, aber die Reihenfolge der Schritte wird geordnet: «ost, ost, süd, süd» wird zu «ost, süd, ost, süd».
     Solche Wechsel gehen immer durch die Seitenmitten und ergeben zusammen eine gerade Schräge. */
  function schraeg(R, f, e, K, A, meide, p, S) {
    if (K.length < 4) return;
    const L = S || [0]; if (!S) for (let j = 2; j < p.length; j += 2) L.push(L[L.length - 1] + Math.hypot(p[j] - p[j - 2], p[j + 1] - p[j - 1]));
    const fern = (x, y, a, b) => { /* Abstand zur echten Linie zwischen a und b Metern, in Kacheln */
      let d = 1e18; for (let j = 1; j < L.length; j++) { if (L[j] < a || L[j - 1] > b) continue; const X = p[2 * j - 2] * f, Y = p[2 * j - 1] * f, u = p[2 * j] * f - X, v = p[2 * j + 1] * f - Y, t = Math.max(0, Math.min(1, ((x - X) * u + (y - Y) * v) / (u * u + v * v || 1))); d = Math.min(d, (X + t * u - x) ** 2 + (Y + t * v - y) ** 2); }
      return Math.sqrt(d) / 150;
    }, von = j => A[Math.max(0, j - 1)], bis = j => A[Math.min(A.length - 1, j + 2)] + 1, ort = (k, j) => { const c = R.mitte(k); return fern(c[0], c[1], von(j), bis(j)); };
    if (R.wabe) for (let j = 1; j < K.length - 1; j++) { /* zwei Seiten einer Ecke, wo die Linie nahe an der Grenze läuft: direkt hinüber */
      if (K.length < 4 || R.richtung(K[j - 1], K[j + 1]) < 0) continue;
      const a = R.mitte(K[j - 1]), b = R.mitte(K[j + 1]); if (fern((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, von(j), bis(j)) < 0.38) { K.splice(j, 1); A.splice(j, 1); j--; }
    }
    /* Beste Reihenfolge der Schritte: lange gerade Stücke und wenige sanfte Knicke, aber nie weit neben der echten Linie. Gerechnet wird Kachel um Kachel:
       ein Zustand ist (Kachel, Schritt hinein, Schritt davor). Die Richtung in einer Kachel ist die Summe aus Schritt hinein und hinaus. */
    const n = K.length, weit = e.k === 7 ? (meide ? 1.7 : 1.15) : e.k === 6 ? 0.75 : 0.85, KNICK = e.k === 7 ? 1.5 : 0.75, ri = R.ri, N = R.n;
    const knick = (a, b, c) => { /* zwischen der Kachel (a hinein, b hinaus) und der nächsten (b, c): Winkel in Achteln eines Kreises, im Quadrat */
      const x = ri[a][0] + ri[b][0], y = ri[a][1] + ri[b][1], u = ri[b][0] + ri[c][0], v = ri[b][1] + ri[c][1], l = Math.hypot(x, y) * Math.hypot(u, v); if (l < 0.01) return 40; const w = Math.acos(Math.max(-1, Math.min(1, (x * u + y * v) / l))) / 0.7854; return w * w * KNICK + (w > 0.01 ? KNICK * 0.6 : 0); };
    const KN = R.knick || (R.knick = new Map()), kn = (a, b, c) => { const i = (KNICK > 1 ? 1000 : 0) + a * 100 + b * 10 + c; let w = KN.get(i); if (w === undefined) KN.set(i, (w = knick(a, b, c))); return w; };
    let Z = new Map([[K[0] * 64, { k: K[0], a: -1, v: -1, w: 0, von: null }]]);
    for (let j = 1; j < n; j++) {
      const M = new Map(), da = new Map(), C = R.mitte(K[j]);
      for (const z of Z.values()) for (let d = 0; d < N; d++) {
        if (z.a >= 0 && (d + N / 2) % N === z.a) continue; const k = R.nb(z.k, d); if (j === n - 1 ? k !== K[j] : false) continue;
        let q = da.get(k); if (q === undefined) { if (k === K[j]) q = ort(k, j); else { const c = R.mitte(k); q = Math.hypot(c[0] - C[0], c[1] - C[1]) > 330 ? 9 : ort(k, j); if (q > weit) q = -1; } da.set(k, q); } if (q < 0) continue;
        /* Umwege kosten: ein Schritt gegen die nächste Hälfte des Wegs lohnt sich nie */
        const w = z.w + q * q * 0.8 + (meide && meide(k, j, d) ? 6 : 0) + (z.v >= 0 ? kn(z.v, z.a, d) : 0) + (z.a >= 0 && ri[z.a][0] * ri[d][0] + ri[z.a][1] * ri[d][1] < -0.1 ? 3 * KNICK : 0), i = k * 64 + (z.a + 1) * 8 + d, o = M.get(i);
        if (!o || w < o.w) M.set(i, { k, a: d, v: z.a, w, von: z });
      }
      if (!M.size) return; Z = M;
    }
    let best = null; for (const z of Z.values()) if (!best || z.w < best.w) best = z; for (let j = n - 1, z = best; z; z = z.von, j--) K[j] = z.k;
  }
  /* Kachelweg mit Richtung Q[j] am Übergang in die Kachel j. Alle Übergänge liegen genau in der Seitenmitte, nur die Richtung wechselt
     (gerade, halb schräg, schräg). Sie folgt den Nachbarkacheln, am Ende auch der Strasse, die dort weitergeht. */
  function weg(R, f, e) {
    if (R.f !== f || R.merk.size > 6000) { R.merk = new Map(); R.f = f; }
    const hol = q => { let w = R.merk.get(q.nr); if (!w) R.merk.set(q.nr, (w = pfad(R, f, q, hol))); return w; }, w = hol(e); if (w.Q) return w;
    const K = w.K, n = K.length, S = K.map((k, j) => (j ? R.ri[R.richtung(K[j - 1], k)] : null));
    /* erster Schritt der Strasse, die am Ende (1) oder Anfang (0) weiterführt */
    const danach = ende => {
      let q = e, z = ende;
      for (let i = 0; i < 4; i++) { const o = q.geht && q.geht[z]; if (!o) return null; q = o[0]; const k = hol(q).K, m = k.length; if (m > 1) return R.ri[o[1] ? R.richtung(k[m - 1], k[m - 2]) : R.richtung(k[0], k[1])] || null; z = 1 - o[1]; }
      return null;
    };
    const vorn = n > 1 ? danach(0) : null; S[0] = vorn && [-vorn[0], -vorn[1]]; S.push(n > 1 ? danach(1) : null);
    const sehne = (a, b) => { if (!a || !b) return a || b; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return l < 0.2 ? null : [x / l, y / l]; };
    w.Q = K.map((_, j) => (j && S[j] ? sehne(sehne(S[j - 1], S[j]) || S[j], sehne(S[j], S[j + 1]) || S[j]) || S[j] : null));
    return w;
  }

  /* Stück durch eine Kachel von Seitenmitte a zu Seitenmitte b, mit den Richtungen q[d] (hinaus) an den Seiten. b < 0: bis zum Punkt M (sonst Kachelmitte).
     P = vier Punkte der Kurve um die Kachelmitte, g(t) → [x, y, Richtung x, Richtung y] */
  function kurve(R, a, b, q, M) {
    const A = [75 * R.ri[a][0], 75 * R.ri[a][1]], u = (q && q[a]) || R.ri[a], B = b < 0 ? M || [0, 0] : [75 * R.ri[b][0], 75 * R.ri[b][1]], x = B[0] - A[0], y = B[1] - A[1], l = Math.hypot(x, y) || 1, v = b < 0 ? [x / l, y / l] : (q && q[b]) || R.ri[b], h = 0.37 * l,
      C = [A[0] - u[0] * h, A[1] - u[1] * h], D = [B[0] - v[0] * h, B[1] - v[1] * h], gerade = Math.abs(u[0] * y - u[1] * x) + Math.abs(v[0] * y - v[1] * x) < 0.01 * l;
    return { P: [A, C, D, B], gerade, g: t => { const s = 1 - t, a = s * s * s, b = 3 * s * s * t, c = 3 * s * t * t, d = t * t * t, X = s * s * (C[0] - A[0]) + 2 * s * t * (D[0] - C[0]) + t * t * (B[0] - D[0]), Y = s * s * (C[1] - A[1]) + 2 * s * t * (D[1] - C[1]) + t * t * (B[1] - D[1]), n = Math.hypot(X, Y) || 1; return [a * A[0] + b * C[0] + c * D[0] + d * B[0], a * A[1] + b * C[1] + c * D[1] + d * B[1], X / n, Y / n]; } };
  }
  /* Strassen einer Kachel als Kurven. A[d] = 1 + Klasse (+16 Einbahn) an der Seite d. Hauptzug zuerst, dann die übrigen Arme bis zu ihm,
     dann die runden Ecken der Kreuzung (ecke), auf denen man abbiegt. */
  function zuege(R, A, q) {
    const S = [], W = [], aus = []; A.forEach((w, d) => { if (w) ((w & 15) === 7 ? W : S).push([d, (w & 15) - 1, w & 16]); });
    [S, W].forEach(L => {
      if (!L.length) return;
      if (L.length === 1) return aus.push({ k: L[0][1], e: L[0][2], a: L[0][0], b: -1, kv: kurve(R, L[0][0], -1, q), stumpf: true });
      /* Hauptzug: das wichtigste, geradeste Paar */
      let b = null, bw = 1e9;
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const P = R.ri[L[i][0]], Q = R.ri[L[j][0]], w = 2 * (L[i][1] + L[j][1]) + 3 * (1 + P[0] * Q[0] + P[1] * Q[1]); if (w < bw) { bw = w; b = [i, j]; } }
      const [i, j] = b, haupt = kurve(R, L[i][0], L[j][0], q), M = haupt.g(0.5).slice(0, 2);
      aus.push({ k: Math.min(L[i][1], L[j][1]), e: L[i][2] && L[j][2], a: L[i][0], b: L[j][0], kv: haupt, mitte: L.length === 2 });
      L.forEach((o, n) => { if (n !== i && n !== j) aus.push({ k: o[1], e: o[2], a: o[0], b: -1, kv: kurve(R, o[0], -1, q, M) }); });
      if (L === S && L.length > 2) L.forEach((o, n) => L.slice(n + 1).forEach((p, m) => { m += n + 1; if ((n === i && m === j) || (n === j && m === i)) return; aus.push({ k: Math.max(o[1], p[1]), e: 0, a: o[0], b: p[0], kv: kurve(R, o[0], p[0], q), ecke: true }); }));
    });
    return aus;
  }
  /* Gleise einer Kachel: arm[d] = Zahl der Gleise an der Seite d. Ergebnis: Bänder aus Punktreihen um die Kachelmitte,
     { rand: [links, rechts], gleise: [Punktreihe, …] }. Wo die Zahl wechselt, laufen die Gleise sanft zusammen. */
  const SPUR = 30;
  function baender(R, arm, ri) {
    const L = []; arm.forEach((n, d) => n && L.push(d));
    const gerade = (a, b) => R.ri[a][0] * R.ri[b][0] + R.ri[a][1] * R.ri[b][1], P = [];
    if (L.length === 1) P.push([L[0], -1]);
    else {
      let best = null, w = 1e9;
      L.forEach((a, i) => L.slice(i + 1).forEach(b => { const v = gerade(a, b) - 0.1 * (arm[a] + arm[b]); if (v < w) { w = v; best = [a, b]; } }));
      P.push(best); L.forEach(d => { if (!best.includes(d)) P.push([d, gerade(d, best[0]) < gerade(d, best[1]) ? best[0] : best[1]]); });
    }
    return P.map(([a, b], nr) => {
      const kz = kurve(R, a, b, ri), g = kz.g, na = arm[a], nb = b < 0 ? na : nr ? Math.min(na, arm[b]) : arm[b], n = Math.max(na, nb), M = na === nb && kz.gerade ? 1 : 8, lage = (i, k) => ((n < 2 ? 0 : Math.round((i * (k - 1)) / (n - 1))) - (k - 1) / 2) * SPUR;
      const reihe = (u, v) => Array.from({ length: M + 1 }, (_, j) => { const t = j / M, h = t * t * (3 - 2 * t), o = u + (v - u) * h, p = g(t); return [p[0] - p[3] * o, p[1] + p[2] * o]; }), ra = ((na - 1) * SPUR) / 2 + 18, rb = ((nb - 1) * SPUR) / 2 + 18;
      return { a, b, rand: [reihe(-ra, -rb), reihe(ra, rb)], gleise: Array.from({ length: n }, (_, i) => reihe(lage(i, na), lage(i, nb))) };
    });
  }

  /* Suchgitter 400 m für Linien und Häuser, einmal pro Region */
  function gitter(D) {
    const G = new Map(), HG = new Map(), Z = 400, dazu = (m, a, b, v) => { const k = a * 1000 + b; m.has(k) ? m.get(k).push(v) : m.set(k, [v]); };
    D.L.forEach(e => { const b = e.box; for (let a = Math.floor(b[0] / Z); a <= Math.floor(b[2] / Z); a++) for (let c = Math.floor(b[1] / Z); c <= Math.floor(b[3] / Z); c++) dazu(G, a + 100, c + 100, e); });
    D.H.forEach(h => dazu(HG, Math.floor(h[0] / Z) + 100, Math.floor(h[1] / Z) + 100, h));
    const hol = (m, x0, y0, x1, y1) => { const S = new Set(); for (let a = Math.floor(x0 / Z); a <= Math.floor(x1 / Z); a++) for (let c = Math.floor(y0 / Z); c <= Math.floor(y1 / Z); c++) (m.get((a + 100) * 1000 + c + 100) || []).forEach(v => S.add(v)); return S; };
    /* Welche Strasse geht am Ende einer Linie weiter? geht[0] am Anfang, geht[1] am Schluss: [Linie, dort ist ihr 0 Anfang oder 1 Schluss] */
    const KN = new Map(), art = e => (e.k === 7 ? 2 : e.k === 6 ? 1 : 0);
    D.L.forEach(e => { const p = e.p, n = p.length; e.geht = [null, null]; [0, 1].forEach(z => { const i = z ? n - 2 : 0; let j = i; do j += z ? -2 : 2; while (j > 0 && j < n - 2 && Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]) < 12); const x = p[j] - p[i], y = p[j + 1] - p[i + 1], l = Math.hypot(x, y) || 1, k = p[i] * 100000 + p[i + 1], o = { e, z, x: x / l, y: y / l }; KN.has(k) ? KN.get(k).push(o) : KN.set(k, [o]); }); });
    KN.forEach(O => { const W = []; O.forEach((a, i) => O.slice(i + 1).forEach(b => { const c = a.x * b.x + a.y * b.y; if (a.e !== b.e && art(a.e) === art(b.e) && c < -0.4) W.push([c + 0.25 * Math.abs(a.e.k - b.e.k), a, b]); })); W.sort((p, q) => p[0] - q[0] || p[1].e.nr - q[1].e.nr || p[2].e.nr - q[2].e.nr); W.forEach(([, a, b]) => { if (a.e.geht[a.z] || b.e.geht[b.z]) return; a.e.geht[a.z] = [b.e, b.z]; b.e.geht[b.z] = [a.e, a.z]; }); });
    D.linien = (...b) => hol(G, ...b); D.haeuser = (...b) => hol(HG, ...b);
    return D;
  }

  /* Ein Blatt bauen. Rand: zwei Kacheln mehr, damit Häuser den Strassen im Nachbarblatt ausweichen. */
  function blatt(D, R, m, sx, sy) {
    const f = 150 / m, s0 = sx * BLATT, z0 = sy * BLATT, RAND = 2, T = new Map(),
      a = R.mitte(R.key(s0 - RAND, z0 - RAND)), b = R.mitte(R.key(s0 + BLATT + RAND, z0 + BLATT + RAND)),
      X0 = a[0] / f - 1.5 * m, Y0 = a[1] / f - 1.5 * m, X1 = b[0] / f + 1.5 * m, Y1 = b[1] / f + 1.5 * m, dick = new Map();
    const drin = (k, r) => { const [s, z] = R.sz(k); return s >= s0 - r && s < s0 + BLATT + r && z >= z0 - r && z < z0 + BLATT + r; };
    D.linien(X0, Y0, X1, Y1).forEach(e => {
      if (e.box[2] < X0 || e.box[0] > X1 || e.box[3] < Y0 || e.box[1] > Y1) return;
      const { K, E, N, Q } = weg(R, f, e);
      for (let j = 0; j < K.length; j++) {
        if (!drin(K[j], RAND)) continue;
        let t = T.get(K[j]);
        if (!t) T.set(K[j], (t = { k: K[j], e: [], n: 0, nk: 9 }));
        t.e.push(e.nr);
        const h = E[j], g = e.k === 7, q = (g ? "g" : "s") + h, arm = t[q] || (t[q] = Array(R.n).fill(0));
        if (!g && e.n && e.k < t.nk) { t.n = e.n; t.nk = e.k; }
        const raus = (q, i, nr) => (i ? [q[0], q[1], nr] : [-q[0], -q[1], nr]);
        [K[j - 1], K[j + 1]].forEach((v, i) => {
          if (v == null) return;
          const d = R.richtung(K[j], v);
          if (g) {
            const n = N[j + i], r = t["r" + h] || (t["r" + h] = Array(R.n).fill(null));
            if (n > arm[d] || (n === arm[d] && e.nr < r[d][2])) { r[d] = raus(Q[j + i], i, e.nr); arm[d] = n; }
            return;
          }
          const w = 1 + e.k + (e.ein ? 16 : 0);
          /* wichtigste Strasse bestimmt die Breite und die Richtung am Übergang */
          const r = t["q" + h] || (t["q" + h] = Array(R.n).fill(null)), o = r[d], kl = o ? (arm[d] & 15) - 1 : 9;
          if (e.k < kl || (e.k === kl && e.nr < o[2])) r[d] = raus(Q[j + i], i, e.nr);
          if (!arm[d] || (arm[d] & 15) > (w & 15)) arm[d] = w;
          else if ((arm[d] & 15) === (w & 15)) arm[d] &= w | 15;
        });
      }
    });
    /* Boden: 1 Wasser, 2 Wald, 3 Park. Eine Kachel ist Wasser, wenn mindestens drei von fünf Punkten im Wasser liegen. */
    const boden = new Uint8Array((BLATT + 2 * RAND) ** 2), N = BLATT + 2 * RAND, zahl = new Uint8Array(N * N), P = [[0, 0], [-45, -45], [45, -45], [-45, 45], [45, 45]];
    [2, 1, 0].forEach(art => {
      zahl.fill(0);
      D.F.forEach(q => {
        if (q.k !== art || q.box[2] < X0 || q.box[0] > X1 || q.box[3] < Y0 || q.box[1] > Y1) return;
        for (let z = 0; z < N; z++) P.forEach(o => {
          const y = R.mitte(R.key(s0, z0 - RAND + z))[1] + o[1], ym = y / f + 0.013, S = [];
          if (ym < q.box[1] || ym > q.box[3]) return;
          q.r.forEach(p => { for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > ym !== p[j + 1] > ym) S.push(p[i] + ((ym - p[i + 1]) * (p[j] - p[i])) / (p[j + 1] - p[i + 1])); });
          if (!S.length) return;
          S.sort((v, w) => v - w);
          const x0 = R.mitte(R.key(s0 - RAND, z0 - RAND + z))[0] + o[0];
          for (let i = 0; i + 1 < S.length; i += 2) for (let s = Math.max(0, Math.ceil((S[i] * f - x0) / 150)); s < N && x0 + 150 * s <= S[i + 1] * f; s++) zahl[z * N + s]++;
        });
      });
      for (let i = 0; i < zahl.length; i++) if (zahl[i] >= 3) boden[i] = [1, 2, 3][art];
    });
    const land = k => { const [s, z] = R.sz(k); return boden[(z - z0 + RAND) * N + s - s0 + RAND]; };
    /* Abstand eines Punktes zum Rand der nächsten Strasse. Die Kurven werden dafür als kurze gerade Stücke genommen. */
    const ST = new Map(), stuecke = q => {
      let L = ST.get(q); if (L) return L; L = []; ST.set(q, L); const t = T.get(q), c = R.mitte(q);
      const dazu = (k, h) => { const n = k.gerade ? 1 : 4; let p = k.g(0); for (let i = 1; i <= n; i++) { const o = k.g(i / n); L.push([c[0] + p[0], c[1] + p[1], o[0] - p[0], o[1] - p[1], h]); p = o; } };
      ["0", "1"].forEach(e => { if (t["s" + e]) zuege(R, t["s" + e], t["q" + e]).forEach(z => dazu(z.kv, BREITE[z.k] / 2)); const G = t["g" + e]; if (G) zuege(R, G.map(w => (w ? 1 : 0)), t["r" + e]).forEach(z => dazu(z.kv, 18 + (Math.max(...G) - 1) * 15)); });
      return L;
    };
    const abstand = (x, y) => {
      const k = R.bei(x, y); let best = 1e9;
      for (let d = -1; d < R.n; d++) {
        const q = d < 0 ? k : R.nb(k, d); if (!T.has(q)) continue;
        for (const [X, Y, u, v, h] of stuecke(q)) { const l = Math.max(0, Math.min(1, ((x - X) * u + (y - Y) * v) / (u * u + v * v || 1))); best = Math.min(best, Math.hypot(x - X - u * l, y - Y - v * l) - h); }
      }
      return best;
    };
    const haus = [];
    D.haeuser(X0, Y0, X1, Y1).forEach(([hx, hy, w, t, q]) => {
      const x = hx * f, y = hy * f, k = R.bei(x, y); if (!drin(k, 0)) return;
      const gross = w * t > 450, quer = q > 7.5 && q < 22.5;
      if (gross) {
        /* grosses Gebäude: kleine Felder von 37,5 Einheiten, die das echte Rechteck bedeckt und die neben der Strasse liegen */
        const g = 37.5, c = Math.cos((q * Math.PI) / 30), s = Math.sin((q * Math.PI) / 30), r = (Math.hypot(w, t) / 2) * f, F = []; let alle = 0;
        for (let i = Math.floor((x - r) / g); i <= (x + r) / g; i++) for (let j = Math.floor((y - r) / g); j <= (y + r) / g; j++) {
          const u = (i + 0.5) * g - x, v = (j + 0.5) * g - y;
          if (Math.abs(u * c + v * s) < (w * f) / 2 && Math.abs(-u * s + v * c) < (t * f) / 2 && ++alle && abstand(u + x, v + y) > g * 0.55 && land(k) !== 1) F.push(i, j);
        }
        /* steht nichts im Weg, bleibt das echte Rechteck: Länge, Breite, Winkel */
        if (F.length > 4) haus.push({ g: F, x, y, r, e: F.length / 2 > 0.94 * alle ? [w * f, t * f, (q * Math.PI) / 30] : null });
        return;
      }
      let a = Math.max(26, (quer ? t : w) * f), b = Math.max(22, (quer ? w : t) * f), X = x, Y = y;
      const frei = (u, v, a, b) => { let n = 1e9; const i1 = Math.max(1, Math.ceil(a / 50)), j1 = Math.max(1, Math.ceil(b / 50)); for (let i = 0; i <= i1; i++) for (let j = 0; j <= j1; j++) n = Math.min(n, abstand(u - a / 2 + (a * i) / i1, v - b / 2 + (b * j) / j1)); return n; };
      for (const g of [1, 0.8, 0.62]) {
        let best = -1e9, bx = 0, by = 0;
        for (let r = 0; r <= 2 && best < 4; r++) for (let i = 0; i < (r ? 8 : 1); i++) {
          const u = x + r * 26 * Math.cos((i * Math.PI) / 4), v = y + r * 26 * Math.sin((i * Math.PI) / 4), d = frei(u, v, a * g, b * g);
          if (d > best) { best = d; bx = u; by = v; }
          if (best >= 4) break;
        }
        if (best >= 4) { X = bx; Y = by; a *= g; b *= g; if (land(k) !== 1) haus.push({ x: X, y: Y, a, b, r: Math.max(a, b) / 2, c: (hx * 7 + hy * 3) % 5 }); return; }
      }
    });
    const kacheln = [];
    T.forEach((t, k) => { if (drin(k, 0)) kacheln.push(t); });
    const bo = new Uint8Array(BLATT * BLATT);
    for (let z = 0; z < BLATT; z++) for (let s = 0; s < BLATT; s++) bo[z * BLATT + s] = boden[(z + RAND) * N + s + RAND];
    return { sx, sy, kacheln, boden: bo, haus };
  }
  return { BLATT, BREITE, TEMPO, W3, lies, gitter, raster, weg, kurve, zuege, baender, blatt };
})();
