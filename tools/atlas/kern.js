/* Atlas-Kern: liest die echten Linien (linien.py) und das fertige Kachelnetz (kacheln.mjs) und baut daraus Blatt um Blatt.
   Läuft im Arbeiter und auf der Seite. Jede Strasse geht wie im Spiel von Seitenmitte zu Seitenmitte.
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
    verbinde(L); return { br, ho, x0, y0, L, F, H, namen };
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

  /* ---------- Kachelnetz ---------- */
  /* Rechenfeld über die ganze Region: Kachelnummer i = Zeile · W + Spalte */
  function gitternetz(R, m, W, H, RX, RA) {
    const n = R.n, w = R.wabe, DN = [0, 1].map(u => (w ? [-W + u, 1, W + u, W - 1 + u, -1, -W - 1 + u] : [-W, 1, W, -1]));
    const N = { R, m, f: 150 / m, n, W, H, RX, RA, nb: (i, d) => i + DN[Math.floor(i / W) & 1][d], ix: k => { const [s, z] = R.sz(k); return (z + RA) * W + s + RX; }, key: i => R.key((i % W) - RX, Math.floor(i / W) - RA),
      mx: i => 150 * ((i % W) - RX + 0.5 + (w && Math.floor(i / W) & 1 ? 0.5 : 0)), my: i => R.RH * (Math.floor(i / W) - RA + 0.5), drin: i => { const s = i % W, z = Math.floor(i / W); return s > 0 && z > 0 && s < W - 1 && z < H - 1; }, gegen: d => (d + n / 2) % n, boden: null, S: null, GL: null };
    N.richtung = (a, b) => { for (let d = 0; d < n; d++) if (N.nb(a, d) === b) return d; return -1; }; N.bei = (x, y) => N.ix(R.bei(x * N.f, y * N.f)); return N; /* RA ist gerade: gleiche Zeilenart */
  }
  const popc = n => { let c = 0; while (n) { c += n & 1; n >>= 1; } return c; };
  /* 0 gerade, 1 Kurve, 2 enge Kurve (nur Waben), 9 umkehren */
  const eck = (n, a, b) => { const d = (b - a + n) % n; return d === 0 ? 0 : n === 6 ? (d === 1 || d === 5 ? 1 : d === 3 ? 9 : 2) : d === 2 ? 9 : 1; };
  /* Eine Linie auf Kacheln legen: nahe an der echten Linie, lange gerade Stücke, wenige Kurven. Was schon belegt ist, wird mitbenutzt oder gemieden.
     dirVon: so kommt man am Anfang an, dirNach: so geht es am Ende weiter. o: { weit, neu, neben, not, wasser } */
  function suche(N, e, p, len0, von, nach, dirVon, dirNach, o) {
    const { n, m, f, nb, gegen, drin, boden, S, GL } = N, wabe = n === 6, NP = p.length / 2, LS = [0]; for (let j = 1; j < NP; j++) LS.push(LS[j - 1] + Math.hypot(p[2 * j] - p[2 * j - 2], p[2 * j + 1] - p[2 * j - 1]));
    const nah = new Map(), wo = i => { let q = nah.get(i); if (q) return q; const x = N.mx(i) / f, y = N.my(i) / f; let b = 1e18, s = 0; for (let j = 1; j < NP; j++) { const ax = p[2 * j - 2], ay = p[2 * j - 1], u = p[2 * j] - ax, v = p[2 * j + 1] - ay, l2 = u * u + v * v || 1, t = Math.max(0, Math.min(1, ((x - ax) * u + (y - ay) * v) / l2)), d = (ax + t * u - x) ** 2 + (ay + t * v - y) ** 2; if (d < b) { b = d; s = LS[j - 1] + t * Math.sqrt(l2); } } q = [Math.sqrt(b) / m, s + len0]; nah.set(i, q); return q; };
    const gleis = e.k === 7 || !S, bod = i => (boden ? boden[i] : 0), stufe = (i, s) => { const eng = !gleis && (S[0][i] || GL[0][i]) && i !== nach && i !== von, r = (eng ? 0.7 : bod(i) === 1 ? 1 : 0.1) * m; for (const [a, b, w] of e.eb) if (w < 3 && s > a - r && s < b + r) return w === 1 ? 1 : -1; return 0; };
    const best = new Map(), vor = new Map(), Hp = [], rein = (w, q) => { let i = Hp.length; Hp.push(null); while (i) { const o = (i - 1) >> 1; if (Hp[o][0] <= w) break; Hp[i] = Hp[o]; i = o; } Hp[i] = [w, q]; };
    const raus = () => { const o = Hp[0], l = Hp.pop(); if (Hp.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= Hp.length) break; if (c + 1 < Hp.length && Hp[c + 1][0] < Hp[c][0]) c++; if (Hp[c][0] >= l[0]) break; Hp[i] = Hp[c]; i = c; } Hp[i] = l; } return o; };
    best.set(von * 8 + 7, 0); rein(0, von * 8 + 7); let ziel = -1, zw = 1e18; const zu = new Set(), KURVE = gleis ? [0, wabe ? 1.2 : 2.6, 6] : [0, wabe ? 0.9 : 1.7, wabe ? 3.2 : 1.7];
    while (Hp.length) {
      const [, q] = raus(); if (zu.has(q)) continue; zu.add(q); const i = Math.floor(q / 8), a = q % 8, g = best.get(q); if (g >= zw) break;
      if (i === nach && q !== von * 8 + 7) { const w = g + (dirNach != null && a < 7 ? 0.5 * KURVE[Math.min(2, eck(n, a, dirNach))] : 0); if (w < zw) { zw = w; ziel = q; } continue; }
      const hier = wo(i), eh = stufe(i, hier[1]), rl = !gleis && eh === 0 && GL[0][i];
      for (let d = 0; d < n; d++) {
        const c = a === 7 ? (dirVon == null ? 0 : 0.5 * KURVE[Math.min(2, eck(n, dirVon, d))]) : eck(n, a, d); if (c === 9) continue;
        if (rl && a < 7 && c && !o.not) continue; /* über das Gleis nur gerade */
        const j = nb(i, d); if (!drin(j)) continue; const [dj, sj] = wo(j); if (dj > o.weit && j !== nach) continue; if (Math.abs(sj - hier[1]) > 3 * m && j !== nach) continue;
        const ej = stufe(j, sj), bit = 1 << d, gb = 1 << gegen(d); let w = g + 0.5 + 0.35 * dj * dj + (a === 7 ? c : KURVE[c]);
        if (a < 7 && c && eh) w += 0.8; /* Brücken möglichst gerade */
        if (S) {
          const B = gleis ? GL : S;
          if (B[eh][i] & bit && B[ej][j] & gb) w -= 0.35;
          else {
            if (j !== nach && B[ej][j]) w += o.neu; if (i !== von && B[eh][i]) w += o.neu;
            if (j === nach && popc(B[ej][j]) >= 4 && !wabe) w += 3;
            /* dicht neben einer anderen Strasse herzufahren ist unschön */
            for (const v of wabe ? [1, 5] : [1, 3]) { const t = nb(j, (d + v) % n); if (B[0][t] & (bit | gb)) w += o.neben; }
          }
          if (!gleis) { if (ej === 0 && GL[0][j]) { const r = GL[0][j]; if (popc(r) !== 2 || r & bit || r & gb || !(r & (r >> (n / 2)) & 7)) { if (!o.not) continue; w += 15; } if (j === nach && !o.not) continue; w += 2.5; } if (ej !== 0 && GL[ej][j]) w += 0.5; }
        }
        if (o.wasser ? bod(j) !== 1 : S && bod(j) === 1 && ej === 0) w += o.wasser ? 3 + (N.belag && N.belag[j] ? 12 : 0) : gleis ? 1.5 : 2;
        const t = j * 8 + d; if (w < (best.get(t) ?? 1e18)) { best.set(t, w); vor.set(t, q); rein(w, t); }
      }
    }
    if (ziel < 0) return null; const K = [], ST = []; for (let q = ziel; q !== undefined; q = vor.get(q)) { const i = Math.floor(q / 8); K.unshift(i); ST.unshift(stufe(i, wo(i)[1])); } ST[0] = ST[K.length - 1] = 0;
    return { K, E: ST, S: K.map(i => wo(i)[1]) };
  }
  /* Das fertige Netz einer Form aus der Datei von kacheln.mjs lesen. D.tief: entpackte Datei, nr: 0 bis 3 */
  function netz(D, R, m, nr) {
    const b = D.tief, kopf = new DataView(b.buffer, b.byteOffset); let o = 16; for (let i = 0; i < nr; i++) o += kopf.getUint32(4 * i, true);
    const u = () => { let n = 0, f = 1, c; do { c = b[o++]; n += (c & 127) * f; f *= 128; } while (c > 127); return n; }, W = u(), H = u(), RX = u(), RA = u(), N = gitternetz(R, m, W, H, RX, RA);
    N.weg = new Map(); N.blatt = new Map(); let alt = 0; const da = new Set();
    D.L.forEach(e => {
      const z = u(); e.fehlt = !z; if (!z) return; let d = u(); d = d & 1 ? -(d + 1) / 2 : d / 2; const K = new Int32Array(z); K[0] = alt + d; let q = 0; for (let j = 1; j < z; j++) { if (j & 1) q = b[o++]; K[j] = N.nb(K[j - 1], (j & 1 ? q : q >> 3) & 7); } alt = K[z - 1];
      const w = { K, E: null, N: null, fertig: false }; if (e.eb.length) { w.E = new Int8Array(z); w.N = new Uint8Array(z); for (let j = 0; j < z; j++) { const c = b[o++]; w.E[j] = (c & 3) - 1; w.N[j] = (c >> 2) + 1; } } N.weg.set(e.nr, w);
      da.clear(); K.forEach(i => { const s = Math.floor(((i % W) - RX) / BLATT), t = Math.floor((Math.floor(i / W) - RA) / BLATT); da.add(s * 1000 + t); }); da.forEach(k => { const L = N.blatt.get(k); L ? L.push(e) : N.blatt.set(k, [e]); });
    });
    N.kreisel = new Set(); for (let k = u(); k--; ) N.kreisel.add(u()); N.boden = new Uint8Array(W * H); for (let i = 0; i < W * H; ) { const c = u(); N.boden.fill(c & 7, i, i + (c >> 3)); i += c >> 3; }
    /* Wo eine Strasse oder ein Gleis auf dem Boden liegt, ist Land */
    N.belag = new Uint8Array(W * H); D.L.forEach(e => { const w = N.weg.get(e.nr); if (w) for (let j = 0; j < w.K.length; j++) if (!w.E || !w.E[j]) { N.belag[w.K[j]] |= e.k === 7 ? 1 : 2; if (N.boden[w.K[j]] === 1) N.boden[w.K[j]] = 0; } });
    N.strasse0 = k => (N.belag[N.ix(k)] & 2) > 0;
    N.kreiselK = new Set([...N.kreisel].map(N.key)); R.N = N; R.f = 150 / m; R.merk = new Map(); return N;
  }
  /* Wo Schiffe fahren, ist Wasser. Strassen und Gleise führen dort als Brücke darüber. I = Kachelnummern der Schifffahrtswege */
  function kanal(D, R, I) {
    const N = R.N, S = new Set(I); S.forEach(i => { N.boden[i] = 1; N.belag[i] = 0; });
    D.L.forEach(e => { const w = N.weg.get(e.nr); if (!w) return; for (let j = 0; j < w.K.length; j++) if (S.has(w.K[j]) && (!w.E || !w.E[j])) { if (!w.E) { w.E = new Int8Array(w.K.length); w.N = new Uint8Array(w.K.length).fill(1); } w.E[j] = 1; R.merk.delete(e.nr); } });
  }
  /* Kachelweg einer Linie: K Kacheln, E Ebene (1 Brücke, −1 Tunnel), N Zahl der Gleise, A Meter, Q Richtung am Übergang (immer gerade durch die Seite).
     Wasserwege, Flugwege und andere später erfundene Linien werden hier gelegt. */
  function weg(R, f, e) {
    let w = R.merk.get(e.nr); if (w) return w; const N = R.N, g = N.weg.get(e.nr); let K, E, Z;
    if (g) { K = Array.from(g.K, N.key); E = g.E ? Array.from(g.E) : K.map(() => 0); Z = g.N ? Array.from(g.N) : K.map(() => 1); }
    else if (e.fehlt) { K = []; E = []; Z = []; }
    else { const p = e.p, von = N.bei(p[0], p[1]), nach = N.bei(p[p.length - 2], p[p.length - 1]), r = von === nach && e.len < 3 * N.m ? { K: [von] } : suche(N, { k: 7, eb: [] }, p, 0, von, nach, null, null, { weit: 2.2, wasser: e.nass }) || suche(N, { k: 7, eb: [] }, p, 0, von, nach, null, null, { weit: 6 }) || { K: [von] }; K = r.K.map(N.key); E = K.map(() => 0); Z = K.map(() => 1); }
    const n = K.length; w = { K, E, N: Z, A: K.map((_, j) => (e.len * j) / Math.max(1, n - 1)), Q: K.map((k, j) => (j ? R.ri[R.richtung(K[j - 1], k)] : null)) }; R.merk.set(e.nr, w); if (R.merk.size > 8000) R.merk = new Map([[e.nr, w]]); return w;
  }

  /* Stück durch eine Kachel von Seitenmitte a zu Seitenmitte b, mit den Richtungen q[d] (hinaus) an den Seiten. b < 0: bis zum Punkt M (sonst Kachelmitte).
     P = vier Punkte der Kurve um die Kachelmitte, g(t) → [x, y, Richtung x, Richtung y] */
  function kurve(R, a, b, q, M) {
    const A = [75 * R.ri[a][0], 75 * R.ri[a][1]], u = (q && q[a]) || R.ri[a], B = b < 0 ? M || [0, 0] : [75 * R.ri[b][0], 75 * R.ri[b][1]], x = B[0] - A[0], y = B[1] - A[1], l = Math.hypot(x, y) || 1, v = b < 0 ? [x / l, y / l] : (q && q[b]) || R.ri[b], h = b < 0 ? 0.37 * l : l * 0.352 * (1 + 0.27 * Math.max(0, R.ri[a][0] * R.ri[b][0] + R.ri[a][1] * R.ri[b][1] + 0.5)),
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

  /* Häuser einer Stadtkachel, gleich gewürfelt wie im Spiel (src/draw/stadt.js); in Waben wie in src/draw/waben.js. Mitte, Breite, Tiefe, Farbe c, flach */
  const wurf = (x, y, k) => { const s = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
  function stadt(R, k) {
    const [s, z] = R.sz(k), [x, y] = R.mitte(k), L = [];
    if (R.wabe) { [[-44, -40, 40, 30], [8, -46, 34, 28], [-30, 6, 30, 38], [14, 0, 44, 30], [-8, 44, 38, 26]].forEach(([u, v, a, b]) => L.push({ x: x + u + a / 2, y: y + v + b / 2, a, b, r: 24, c: [1, 2, 3][(u + v + 300) % 3], flach: false })); return L; }
    const v = Math.floor(wurf(s & 7, z & 7, 1) * 3), dazu = (u, w, a, b, n) => L.push({ x: x - 75 + u + a / 2, y: y - 75 + w + b / 2, a, b, r: Math.max(a, b) / 2, c: Math.floor(wurf(s & 7, z & 7, n + 2) * 5), flach: wurf(s & 7, z & 7, n + 9) < 0.45 });
    if (v === 0) { dazu(3, 3, 62, 62, 0); dazu(85, 3, 62, 62, 1); dazu(3, 85, 62, 62, 2); dazu(85, 85, 62, 62, 3); }
    else if (v === 1) { dazu(3, 3, 144, 52, 0); dazu(3, 95, 66, 52, 1); dazu(81, 95, 66, 52, 2); }
    else { dazu(3, 3, 52, 144, 0); dazu(61, 3, 86, 60, 1); dazu(61, 87, 86, 60, 2); }
    return L;
  }
  /* Ein Blatt bauen: Arme jeder Kachel, Boden und Häuser */
  function blatt(D, R, m, sx, sy) {
    const N = R.N, f = 150 / m, s0 = sx * BLATT, z0 = sy * BLATT, T = new Map(), drin = i => { const s = (i % N.W) - N.RX - s0, z = Math.floor(i / N.W) - N.RA - z0; return s >= 0 && z >= 0 && s < BLATT && z < BLATT; };
    (N.blatt.get(sx * 1000 + sy) || []).forEach(e => {
      const g = N.weg.get(e.nr), I = g.K; let w = null;
      for (let j = 0; j < I.length; j++) {
        if (!drin(I[j])) continue; w = w || weg(R, f, e); const K = w.K, k = K[j]; let t = T.get(k); if (!t) T.set(k, (t = { k, e: [], n: 0, nk: 9 })); t.e.push(e.nr); if (N.kreisel.has(I[j])) t.kreisel = true;
        const h = w.E[j], gl = e.k === 7, q = (gl ? "g" : "s") + h, arm = t[q] || (t[q] = Array(R.n).fill(0)), ri = t[(gl ? "r" : "q") + h] || (t[(gl ? "r" : "q") + h] = Array(R.n).fill(null)); if (!gl && e.n && e.k < t.nk) { t.n = e.n; t.nk = e.k; }
        for (const v of [j - 1, j + 1]) {
          if (v < 0 || v >= K.length) continue; const d = R.richtung(k, K[v]); ri[d] = R.ri[d]; if (gl) { arm[d] = Math.max(arm[d], w.N[Math.max(j, v)]); continue; }
          const a = 1 + e.k + (e.ein ? 16 : 0); if (!arm[d] || (arm[d] & 15) > (a & 15)) arm[d] = a; else if ((arm[d] & 15) === (a & 15)) arm[d] &= a | 15;
        }
      }
    });
    const bo = new Uint8Array(BLATT * BLATT), haus = []; for (let z = 0; z < BLATT; z++) for (let s = 0; s < BLATT; s++) { const c = s + s0 + N.RX, r = z + z0 + N.RA, b = c < N.W && r < N.H ? N.boden[r * N.W + c] : 0; bo[z * BLATT + s] = b; if (b === 4) haus.push(...stadt(R, R.key(s + s0, z + z0))); }
    return { sx, sy, kacheln: [...T.values()], boden: bo, haus };
  }
  return { BLATT, BREITE, TEMPO, W3, lies, gitter, raster, netz, kanal, gitternetz, suche, weg, kurve, zuege, baender, blatt, stadt };
})();
