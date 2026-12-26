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
    return { br, ho, x0, y0, L, F, H, namen };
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
    return { wabe, n, RH, ri, key, sz, nb, mitte, bei, richtung };
  }

  /* Kachelweg einer Strasse: [Kachel, Ebene, …]. Kurze Umwege über eine Ecke fallen weg, Anfang und Ende bleiben. */
  function weg(R, f, e) {
    const K = [], A = [], p = e.p; /* A: Meter beim Eintritt */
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
      const X = p[j] * f, Y = p[j + 1] * f, l = Math.hypot(X - x, Y - y), n = Math.max(1, Math.ceil(l / 40)), ax = x, ay = y, s0 = s;
      for (let q = 1; q <= n; q++) {
        const u = ax + ((X - ax) * q) / n, v = ay + ((Y - ay) * q) / n, kk = R.bei(u, v), ss = s0 + ((l / f) * q) / n;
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
    const E = K.map(() => 0);
    e.eb.forEach(([a, b, w]) => { if (w > 2) return; for (let j = 1; j < K.length - 1; j++) if (A[j] < b && (A[j + 1] ?? 1e9) > a) E[j] = w === 1 ? 1 : -1; });
    /* Gleise: Zahl der Gleise (1 bis 4) beim Eintritt in jede Kachel. Beide Nachbarn lesen denselben Wert. */
    const N = e.k === 7 ? A.map(s => e.eb.reduce((n, [a, b, w]) => (w > 2 && s >= a && s < b ? w - 1 : n), 1)) : null;
    return { K, E, N };
  }

  /* Bogen durch eine Kachel von Seite a zu Seite b (b < 0: bis zur Mitte), um die Kachelmitte. t = 0…1 → [x, y, Richtung x, Richtung y] */
  function bogen(R, a, b) {
    const A = R.ri[a], B = b < 0 ? [-A[0], -A[1]] : R.ri[b], q = A[0] * B[0] + A[1] * B[1];
    if (q < -0.99) { const l = b < 0 ? 75 : 150; return t => [A[0] * (75 - l * t), A[1] * (75 - l * t), -A[0], -A[1]]; }
    const w = Math.acos(q) / 2, r = 75 * Math.tan(w), mx = A[0] + B[0], my = A[1] + B[1], h = Math.hypot(mx, my), d = 75 / Math.cos(w), cx = (mx / h) * d, cy = (my / h) * d,
      w0 = Math.atan2(A[1] * 75 - cy, A[0] * 75 - cx); let dw = Math.atan2(B[1] * 75 - cy, B[0] * 75 - cx) - w0; dw -= Math.round(dw / (2 * Math.PI)) * 2 * Math.PI;
    return t => { const u = w0 + dw * t, z = Math.sign(dw); return [cx + r * Math.cos(u), cy + r * Math.sin(u), -Math.sin(u) * z, Math.cos(u) * z]; };
  }
  /* Mittel der Seitenmitten rund um den Schritt q eines Kachelwegs */
  function glatt(R, K, q) {
    let x = 0, y = 0, n = 0; q = Math.max(1, Math.min(K.length - 1, q)); const w = Math.min(3, q - 1, K.length - 1 - q);
    for (let u = q - w; u <= q + w; u++) { const a = R.mitte(K[u - 1]), b = R.mitte(K[u]), g = w + 1 - Math.abs(u - q); x += (g * (a[0] + b[0])) / 2; y += (g * (a[1] + b[1])) / 2; n += g; }
    return [x / n, y / n];
  }
  /* dasselbe mit freiem Punkt und freier Richtung an den Seiten: ri[d] = [Richtung hinaus x, y, Verschiebung entlang der Seite] */
  function schwung(R, a, b, ri) {
    const ort = d => [75 * R.ri[d][0] - ri[d][2] * R.ri[d][1], 75 * R.ri[d][1] + ri[d][2] * R.ri[d][0]], A = ort(a), B = ort(b), x = B[0] - A[0], y = B[1] - A[1], l = Math.hypot(x, y), P = ri[a], Q = ri[b], u = [-P[0] * l, -P[1] * l], v = [Q[0] * l, Q[1] * l];
    return t => {
      const t2 = t * t, t3 = t2 * t, h = 3 * t2 - 2 * t3, p = t3 - 2 * t2 + t, q = t3 - t2, dh = 6 * t - 6 * t2, dp = 3 * t2 - 4 * t + 1, dq = 3 * t2 - 2 * t, r = [0, 1].map(i => [A[i] + h * [x, y][i] + p * u[i] + q * v[i], dh * [x, y][i] + dp * u[i] + dq * v[i]]), n = Math.hypot(r[0][1], r[1][1]) || 1;
      return [r[0][0], r[1][0], r[0][1] / n, r[1][1] / n];
    };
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
      const g = ri && b >= 0 ? schwung(R, a, b, ri) : bogen(R, a, b), na = arm[a], nb = b < 0 ? na : nr ? Math.min(na, arm[b]) : arm[b], n = Math.max(na, nb), M = na === nb && (b < 0 || (gerade(a, b) < -0.99 && !ri)) ? 1 : 8, lage = (i, k) => ((n < 2 ? 0 : Math.round((i * (k - 1)) / (n - 1))) - (k - 1) / 2) * SPUR;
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
      const { K, E, N } = weg(R, f, e);
      for (let j = 0; j < K.length; j++) {
        if (!drin(K[j], RAND)) continue;
        let t = T.get(K[j]);
        if (!t) T.set(K[j], (t = { k: K[j], e: [], n: 0, nk: 9 }));
        t.e.push(e.nr);
        const h = E[j], g = e.k === 7, q = (g ? "g" : "s") + h, arm = t[q] || (t[q] = Array(R.n).fill(0));
        if (!g && e.n && e.k < t.nk) { t.n = e.n; t.nk = e.k; }
        [K[j - 1], K[j + 1]].forEach((v, i) => {
          if (v == null) return;
          const d = R.richtung(K[j], v);
          if (g) {
            /* Übergang an der Seite: Punkt (höchstens 25 neben der Mitte) und Richtung folgen der geglätteten Linie. So werden Treppen zu geraden Schrägen. */
            const q = j + i, r = t["r" + h] || (t["r" + h] = Array(R.n).fill(null));
            if (N[q] > arm[d] || (N[q] === arm[d] && e.nr < r[d][3])) {
              const a = glatt(R, K, q - 1), b = glatt(R, K, q + 1), c = glatt(R, K, q), o = R.mitte(K[j]), [ux, uy] = R.ri[d], w = i ? 1 : -1, x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y), v = Math.max(-25, Math.min(25, -(c[0] - o[0]) * uy + (c[1] - o[1]) * ux));
              r[d] = l ? [(x * w) / l, (y * w) / l, v, e.nr] : [ux, uy, 0, e.nr]; arm[d] = N[q];
            }
            return;
          }
          const w = 1 + e.k + (e.ein ? 16 : 0);
          /* wichtigste Strasse bestimmt die Breite */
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
    /* halbe Strassenbreite rund um einen Punkt frei? */
    const abstand = (x, y) => {
      const k = R.bei(x, y); let best = 1e9;
      for (let d = -1; d < R.n; d++) {
        const q = d < 0 ? k : R.nb(k, d), t = T.get(q); if (!t) continue;
        const c = R.mitte(q);
        ["s0", "s1", "g0", "g1"].forEach(e => t[e] && t[e].forEach((w, r) => {
          if (!w) return;
          const [ux, uy] = R.ri[r], l = Math.max(0, Math.min(75, (x - c[0]) * ux + (y - c[1]) * uy)), h = e[0] === "g" ? 18 + (w - 1) * 15 : BREITE[(w & 15) - 1] / 2;
          best = Math.min(best, Math.hypot(x - c[0] - ux * l, y - c[1] - uy * l) - h);
        }));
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
  return { BLATT, BREITE, TEMPO, W3, lies, gitter, raster, weg, bogen, baender, blatt };
})();
