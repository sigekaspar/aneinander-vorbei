/* Höhen: jedes Stück bekommt die Höhe seiner Mitte, Strassen, Gleise und Bäche werden ihrem Lauf nach geglättet (Dämme, Einschnitte).
   Zwischen den Mitten biegt sich der Boden, auf Wegen bleibt er quer zur Fahrt flach. Ohne Bildschirm, damit prüfbar. */
import { mitte, feldBei } from "../../../src/landschaft/regeln.js";
export const BRUECKE = 8.5; /* so viele Meter steigt der obere Weg und sinkt der untere, zusammen gut ein Zug hoch */
export const JE_METER = 0.3; /* 3D-Welt: 25 m sind dort 12,75 m, massstäblich wären es also 0.51. Wunsch der Person: alles gleichmässig flacher */
export function lies(u8) {
  let j = 0; while (u8[j] !== 10) j++; const k = JSON.parse(new TextDecoder().decode(u8.subarray(0, j))), n = k.b * k.h, A = new Int16Array(n), o = j + 1;
  for (let i = 0; i < n; i++) A[i] = u8[o + i] | (u8[o + n + i] << 8); for (let i = k.b; i < n; i++) A[i] += A[i - k.b]; for (let z = 0; z < k.h; z++) for (let i = 1; i < k.b; i++) A[z * k.b + i] += A[z * k.b + i - 1]; return { ...k, A };
}
/* r: Region, G: aus lies, grad(x, y): Karte in Metern → [Länge, Breite] */
export function hoehen(r, G, grad) { const L = hoehenLauf(r, G, grad); for (;;) { const q = L.next(); if (q.done) return q.value; } }
/* dasselbe in kleinen Schritten, zum Vorarbeiten */
export function* hoehenLauf(r, G, grad) {
  const { n, N, GL, KL, nass, wass } = r, Z = N.W * N.H, H = new Float32Array(Z), SEE = new Uint8Array(Z), netz = Array.from({ length: n }, (_, d) => r.zu(d)), spiel = netz.map((_, b) => netz.indexOf(b)); /* spiel[b]: Richtung im Spiel → im Netz */
  /* Länge und Breite sind hier fast linear: Ecken genau, dazwischen gemittelt */
  const X1 = 34000, Y1 = 31500, E = [[0, 0], [X1, 0], [0, Y1], [X1, Y1]].map(p => grad(...p)), M = grad(X1 / 2, Y1 / 2), ort = (x, y) => {
    const u = x / X1, v = y / Y1, k = 16 * u * (1 - u) * v * (1 - v), g = j => { const s = E[0][j] * (1 - u) * (1 - v) + E[1][j] * u * (1 - v) + E[2][j] * (1 - u) * v + E[3][j] * u * v; return s + k * (M[j] - (E[0][j] + E[1][j] + E[2][j] + E[3][j]) / 4); };
    return [(g(0) - G.lon) / G.grad, (G.lat - g(1)) / G.grad];
  }, hole = (a, b) => {
    a = Math.max(0, Math.min(G.b - 1.01, a)); b = Math.max(0, Math.min(G.h - 1.01, b)); const i = Math.floor(a), j = Math.floor(b), s = a - i, t = b - j, o = j * G.b + i, A = G.A; return (A[o] * (1 - s) + A[o + 1] * s) * (1 - t) + (A[o + G.b] * (1 - s) + A[o + G.b + 1] * s) * t;
  };
  /* erst jedes vierte Stück genau in Länge und Breite umrechnen, dazwischen gerade */
  for (let z = 0; z < N.H; z++) for (let a = 0, L = z & 15 ? null : (yield) || null; a < N.W; a += 4) { const o = z * N.W, P = L || ort(...r.xy(o + a)), b = Math.min(a + 4, N.W - 1), Q = ort(...r.xy(o + b)); L = Q; for (let i = a; i < Math.min(a + 4, N.W); i++) { const t = b > a ? (i - a) / (b - a) : 0; H[o + i] = hole(P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t); } }
  const DA = new Uint8Array(Z), NB = new Int32Array(Z * n); for (let i = 0; i < Z; i++) if ((i & 32767 || (yield) || 1) && N.drin(i)) { DA[i] = 1; for (let d = 0; d < n; d++) NB[i * n + d] = N.nb(i, d); }
  /* Seen sind flach */
  for (let i = 0; i < Z; i++) if ((i & 32767 || (yield) || 1) && DA[i] && nass[i]) { let c = 0; for (let d = 0; d < n; d++) if (nass[NB[i * n + d]]) c++; if (c > n / 2) SEE[i] = 1; }
  for (let i = 0; i < Z; i++) if ((i & 32767 || (yield) || 1) && DA[i] && nass[i]) { let s = SEE[i]; for (let d = 0; d < n && !s; d++) s = SEE[NB[i * n + d]]; if (!s) continue; const [x, y] = r.xy(i), spiegel = x < 27500 ? 558 : 564; if (Math.abs(H[i] - spiegel) < 60 && y > 13000) { H[i] = spiegel; SEE[i] = 2; } }
  /* kleine Seen: alle zusammenhängenden Stücke auf ihre mittlere Höhe */
  for (let i = 0; i < Z; i++) if ((i & 32767 || (yield) || 1) && SEE[i] === 1) { const L = [i]; SEE[i] = 3; for (let j = 0; j < L.length; j++) for (let d = 0; d < n; d++) { const q = NB[L[j] * n + d]; if (DA[q] && nass[q] && SEE[q] < 2) { SEE[q] = 3; L.push(q); } if (L.length > 3000) break; } const h = L.map(q => H[q]).sort((a, b) => a - b), gut = L.length > 24 && h[Math.floor(h.length * 0.9)] - h[Math.floor(h.length * 0.1)] < 12; for (const q of L) { SEE[q] = gut ? 2 : 0; if (gut) H[q] = h[h.length >> 1]; } }
  for (let i = 0; i < Z; i++) if ((i & 32767 || (yield) || 1) && SEE[i] !== 2) SEE[i] = 0; const roh0 = H.slice(), WEG = new Uint8Array(Z * n), an = new Uint8Array(Z);
  for (let i = 0; i < Z; i++) if ((i & 32767 || (yield) || 1) && DA[i]) for (let d = 0; d < n; d++) { const p = i * n + d; if (GL[p] || KL[p] || (nass[i] && wass(i, d))) WEG[p] = an[i] = 1; }
  if (r.FLUG) for (const [p, c] of r.LU) if (c === "p") WEG[p] = an[Math.floor(p / n)] = 1;
  const weg = (i, d) => WEG[i * n + d]; let zw = 0, zn = 0; for (let i = 0; i < Z; i++) if ((i & 32767 || (yield) || 1) && an[i] && !SEE[i]) { zw++; for (let d = 0; d < n; d++) zn += WEG[i * n + d]; }
  const W = new Int32Array(zw), A = new Int32Array(zw + 1), B = new Int32Array(zn), neu = new Float32Array(zw); zw = zn = 0; for (let i = 0; i < Z; i++) if ((i & 32767 || (yield) || 1) && an[i] && !SEE[i]) { W[zw++] = i; for (let d = 0; d < n; d++) if (WEG[i * n + d]) B[zn++] = NB[i * n + d]; A[zw] = zn; }
  for (let k = 0; k < 30; k++) { yield; for (let j = 0; j < W.length; j++) { let s = H[W[j]], c = 1; for (let q = A[j]; q < A[j + 1]; q++) { s += H[B[q]]; c++; } neu[j] = s / c; } for (let j = 0; j < W.length; j++) H[W[j]] = neu[j]; }
  /* Pisten sind eben */
  if (r.FLUG) { const { P, start, ziel } = r.FLUG; for (const K of [P.slice(0, start), P.slice(-ziel)]) { const h = K.reduce((a, i) => a + H[i], 0) / K.length; for (const i of K) H[i] = h; } }
  /* Land neben Wegen zieht etwas mit, sonst stehen Wände an den Strassen */
  for (let i = 0; i < Z; i++) if ((i & 32767 || (yield) || 1) && DA[i] && !an[i] && !SEE[i]) { let s = 0, c = 0; for (let d = 0; d < n; d++) { const j = NB[i * n + d]; if (an[j]) { s += H[j] - roh0[j]; c++; } } if (c) H[i] += (0.6 * s) / c; }

  /* Brücken: Beide Wege sind auf dem Stück flach, der eine liegt höher, der andere tiefer. Die Nachbarn steigen und sinken halb mit. KE: feste Höhe einer Kante */
  const KE = new Map(), BR = r.BR || new Map(), bb = BRUECKE; if (BR.size) {
    const G = d => (d + n / 2) % n, fertig = new Set(), dH = new Map(), arme = b => [[b.o, bb], [G(b.o), bb], [b.u, -bb], [G(b.u), -bb]];
    for (const i of BR.keys()) { if (fertig.has(i)) continue; const L = [i]; fertig.add(i); for (let j = 0; j < L.length; j++) for (const [d] of arme(BR.get(L[j]))) { const q = NB[L[j] * n + d]; if (BR.has(q) && !fertig.has(q)) { fertig.add(q); L.push(q); } } const h = L.reduce((a, q) => a + H[q], 0) / L.length; for (const q of L) H[q] = h; }
    for (const [i, b] of BR) for (const [d, h] of arme(b)) { const j = NB[i * n + d]; KE.set(i * n + d, H[i] + h).set(j * n + G(d), H[i] + h); if (BR.has(j) || SEE[j]) continue; const a = dH.get(j); dH.set(j, a === undefined ? h / 2 : a === h / 2 ? a : 0); }
    for (const [j, h] of dH) H[j] += h;
  }

  /* Ein Stück mit den Höhen an Mitte, Kanten und Ecken (Richtungen des Spiels, Ecke b liegt zwischen b und b + 1).
     Eine Ecke neben einem Weg liegt so hoch wie der Weg an der Kante, damit er in ganzer Breite flach bleibt */
  const merk = new Map(), kante = (i, d) => { const e = KE.get(i * n + d); if (e !== undefined) return e; const j = NB[i * n + d]; return SEE[i] ? H[i] : SEE[j] ? H[j] : (H[i] + H[j]) / 2; };
  function stueck(i) {
    let S = merk.get(i); if (S) return S; if (merk.size > 6000) merk.clear(); const m = [], k = [], arm = [], B = BR.get(i); for (let b = 0; b < n; b++) { m.push(kante(i, spiel[b])); if (weg(i, spiel[b]) && !(B && spiel[b] % (n / 2) !== B.u % (n / 2))) arm.push(b); }
    for (let b = 0; b < n; b++) {
      const c = (b + 1) % n, d = spiel[b], e = spiel[c], u = NB[i * n + d], v = NB[i * n + e], R = [i, u, v], K = [[i, d], [i, e]]; if (n === 4) { const q = NB[u * n + e]; R.push(q); K.push([u, e], [v, d]); } else K.push([u, spiel[(b + 2) % n]]);
      const s = R.find(q => SEE[q]), W = K.filter(([q, x]) => DA[q] && weg(q, x)); k.push(s !== undefined ? H[s] : W.length ? W.reduce((a, [q, x]) => a + kante(q, x), 0) / W.length : R.reduce((a, q) => a + H[q], 0) / R.length);
    }
    let art = 0, bo = null; if (arm.length === 2) { const [a, b] = arm.map(q => (2 * Math.PI * q) / n), D = Math.sin(b - a); if (Math.abs(D) < 1e-6) art = 1; else { art = 2; /* Schnittpunkt der beiden Kantenlinien: dort ist die Mitte der Kurve */ const cx = (75 * (Math.sin(b) - Math.sin(a))) / D, cz = (75 * (Math.cos(a) - Math.cos(b))) / D; bo = [cx, cz, Math.hypot(75 * Math.cos(a) - cx, 75 * Math.sin(a) - cz)]; } } else if (arm.length) art = 3;
    merk.set(i, (S = { h: B ? H[i] - bb : H[i], m, k, arm, art, bo, see: SEE[i], halb: B ? 36 : HALB })); return S;
  }
  const T = Math.tan(Math.PI / n), CO = Array.from({ length: n }, (_, b) => Math.cos((2 * Math.PI * b) / n)), SI = Array.from({ length: n }, (_, b) => Math.sin((2 * Math.PI * b) / n)), stufe = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)), da = i => i >= 0 && i < Z && DA[i], HALB = 62;
  /* Höhe in Metern an einer Stelle der Spielkarte: Gelände als Fächer, darauf der Weg, der nur in Fahrtrichtung steigt */
  function bei(x, z) {
    const [q, s] = feldBei(n, x, z), i = r.ix(q, s); if (!da(i)) return 558; const [mx, mz] = mitte(n, q, s), S = stueck(i), X = x - mx, Y = z - mz; if (S.see) return S.h;
    const b = ((Math.round((Math.atan2(Y, X) * n) / (2 * Math.PI)) % n) + n) % n, l = Math.max(0, Math.min(1, (X * CO[b] + Y * SI[b]) / 75)); if (l < 1e-6) return S.h;
    const quer = (Y * CO[b] - X * SI[b]) / 75, u = Math.min(1, Math.abs(quer) / (l * T)), K = S.k[quer >= 0 ? b : (b + n - 1) % n], F = S.h * (1 - l) + l * (S.m[b] * (1 - u) + K * u); if (!S.art) return F;
    let W = S.h, weit = 1e9; if (S.art < 3) { const [a, c] = S.arm, A = Math.max(0, 75 - X * CO[a] - Y * SI[a]), C = Math.max(0, 75 - X * CO[c] - Y * SI[c]), t = A + C > 1e-6 ? A / (A + C) : 0.5; W = t < 0.5 ? S.m[a] + (S.h - S.m[a]) * 2 * t : S.h + (S.m[c] - S.h) * (2 * t - 1); weit = S.art === 1 ? Math.abs(Y * CO[a] - X * SI[a]) : Math.abs(Math.hypot(X - S.bo[0], Y - S.bo[1]) - S.bo[2]); }
    else { weit = Math.hypot(X, Y); for (const a of S.arm) { const v = X * CO[a] + Y * SI[a]; if (v < 0) continue; const w = Math.abs(Y * CO[a] - X * SI[a]); weit = Math.min(weit, w); if (a === b) W = S.h + (S.m[a] - S.h) * Math.max(0, (v / 75 - 0.7) / 0.3); } }
    /* an den Ecken treffen sich mehrere Wege: dort gilt das Gelände, damit alle Stücke zusammenpassen */
    let g = (1 - stufe((weit - S.halb) / 13)) * (1 - stufe((u - 0.75) / 0.25) * stufe((l - (S.art < 3 ? 0.7 : 0.5)) / 0.2)); for (let d = 0; d < n && g > 0; d++) if (!S.arm.includes(d)) g *= stufe((75 - X * CO[d] - Y * SI[d]) / 12); return F + (W - F) * g;
  }
  /* Brücke an dieser Stelle? { h: Höhe der Fahrbahn oben, w: Winkel oben, l: Abstand von ihrer Mitte, oben: läuft jemand mit Winkel a (Bildschirm, im Uhrzeigersinn) auf ihr? } */
  function bruecke(x, z, a) {
    if (!BR.size) return null; const [q, s] = feldBei(n, x, z), i = r.ix(q, s), b = da(i) && BR.get(i); if (!b) return null; const [mx, mz] = mitte(n, q, s), w = (2 * Math.PI * r.zu(b.o)) / n, v = (2 * Math.PI * r.zu(b.u)) / n;
    return { i, h: H[i] + bb, l: Math.abs((z - mz) * Math.cos(w) - (x - mx) * Math.sin(w)), v: (x - mx) * Math.cos(w) + (z - mz) * Math.sin(w), vu: (x - mx) * Math.cos(v) + (z - mz) * Math.sin(v), fuss: b.oS && !(r.KL[i * n + b.o] === 1), oben: a !== undefined && Math.abs(Math.cos(a - w)) > Math.abs(Math.cos(a - v)) };
  }
  /* so viel tiefer liegt die einfache Landschaft, damit sie nicht in den Einschnitt ragt */
  const tief = (x, z) => { if (!BR.size) return 0; const i = r.ix(...feldBei(n, x, z)); if (!da(i)) return 0; if (BR.has(i)) return 2 * bb; for (let d = 0; d < n; d++) if (BR.has(NB[i * n + d])) return bb; return 0; };
  /* Flughöhe entlang der Luftstrecke: über allem, was in der Nähe liegt, sanft steigend und sinkend, an den Enden auf der Piste */
  const FH = new Map(); if (r.FLUG) {
    const { P, start, ziel } = r.FLUG, L = P.length, A = P.map(i => { let h = H[i]; for (let d = 0; d < n; d++) h = Math.max(h, H[NB[i * n + d]]); return h; }), E = A.map((_, j) => { let h = 0; for (let k = Math.max(0, j - 12); k <= Math.min(L - 1, j + 12); k++) h = Math.max(h, A[k]); return h + 70; });
    let F = E.map((_, j) => { let s = 0, c = 0; for (let k = Math.max(0, j - 12); k <= Math.min(L - 1, j + 12); k++) { s += E[k]; c++; } return s / c; }); const h0 = H[P[0]], h1 = H[P[L - 1]], r0 = start - 4, r1 = L - 1 - (ziel - 4);
    F = F.map((h, j) => { const a = Math.max(0, Math.min(1, (j - r0) / 26)), b = Math.max(0, Math.min(1, (r1 - j) / 26)); h = h0 + (h - h0) * a * a * (3 - 2 * a); return h1 + (h - h1) * b * b * (3 - 2 * b); }); P.forEach((i, j) => FH.set(i, [j, F[j]]));
  }
  const PM = r.FLUG && r.FLUG.P.map(i => mitte(n, ...r.qr(i)));
  /* Höhe eines Flugzeugs an einer Stelle der Spielkarte, neben der Strecke null */
  function flug(x, z) {
    const f = FH.get(r.ix(...feldBei(n, x, z))); if (!f) return null; const j = f[0]; let s = 0, g = 0; for (let k = Math.max(0, j - 2); k <= Math.min(PM.length - 1, j + 2); k++) { const d = Math.hypot(PM[k][0] - x, PM[k][1] - z), w = Math.max(0, 1 - d / 260) ** 2; s += w * FH.get(r.FLUG.P[k])[1]; g += w; } return g ? s / g : f[1];
  }
  /* Steigung eines Weges von der Mitte zur Kante, in Prozent, hinauf positiv */
  const steigung = (i, d) => ((H[N.nb(i, d)] - H[i]) / 25) * 100;
  /* Höhenlinien in einem Stück: [x0, z0, x1, z1, Höhe, …] */
  function linien(q, s, schritt) {
    const i = r.ix(q, s), L = []; if (!da(i)) return L; const S = stueck(i); if (S.see) return L; const [mx, mz] = mitte(n, q, s), R = 75 / Math.cos(Math.PI / n);
    for (let b = 0; b < n; b++) for (const v of [1, -1]) {
      const f = (2 * Math.PI * b) / n, e = f + (v * Math.PI) / n, P = [[mx, mz, S.h], [mx + 75 * Math.cos(f), mz + 75 * Math.sin(f), S.m[b]], [mx + R * Math.cos(e), mz + R * Math.sin(e), S.k[v > 0 ? b : (b + n - 1) % n]]], lo = Math.min(P[0][2], P[1][2], P[2][2]), hi = Math.max(P[0][2], P[1][2], P[2][2]);
      for (let h = Math.ceil(lo / schritt) * schritt; h < hi; h += schritt) { const Q = []; for (let c = 0; c < 3; c++) { const A = P[c], B = P[(c + 1) % 3]; if (A[2] < h === B[2] < h) continue; const t = (h - A[2]) / (B[2] - A[2]); Q.push(A[0] + t * (B[0] - A[0]), A[1] + t * (B[1] - A[1])); } if (Q.length === 4) L.push(...Q, h); }
    }
    return L;
  }
  return { bei, bruecke, tief, flug, H, SEE, steigung, linien, stueck };
}
