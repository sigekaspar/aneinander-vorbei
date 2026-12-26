/* Menschen: ein Körper mit Gelenken (13 Knochen) und weichen Übergängen an Knie, Ellbogen, Hüfte und Schulter; pro Person ein Zeichenaufruf.
   Knochen: 0 Becken, 1 Rumpf, 2 Kopf, 3/4 Arm links, 5/6 Arm rechts, 7/8 Bein links, 9/10 Bein rechts, 11/12 Füsse
   Angaben: haut, haar, jacke, hose, schuh, auge, frau, kind, alt, bauch, frisur (kurz, seite, lang, bob, zopf, dutt, locken, glatze), bart (voll, schnauz, stoppeln),
   oben (jacke, hemd, pulli, shirt), rock, shorts, kurz, rucksack, tasche, brille, helm, muetze, hut, uhr, schal */
(function () {
  const T = THREE, { Bau, M, klemm } = AV, PI = Math.PI;
  const HUEFTE = 0.92, KNIE = 0.5, SCHULTER = 1.42, ELLB = 1.14, HALS = 1.5, KNOECHEL = 0.085;
  const ORT = [[0, HUEFTE, 0], [0, 1.0, 0], [0, HALS, 0], [0, SCHULTER, -0.19], [0, ELLB, -0.21], [0, SCHULTER, 0.19], [0, ELLB, 0.21], [0, HUEFTE - 0.03, -0.09], [0, KNIE, -0.095], [0, HUEFTE - 0.03, 0.09], [0, KNIE, 0.095], [-0.01, KNOECHEL, -0.095], [-0.01, KNOECHEL, 0.095]];
  const ELTER = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9, 8, 10];
  const weich = (a, b, x) => { const t = klemm((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const glocke = (x, s) => Math.exp(-(x * x) / (s * s));
  /* zwei Knochen und Anteil des zweiten in einer Zahl */
  const paar = (a, b, w) => a + b * 16 + Math.round(klemm(w) * 63) * 256;
  AV.gelenkTeile = k => [k & 15, (k >> 4) & 15, (k >> 8) / 63];
  const dunkler = (AV.dunkler = (c, f) => "#" + new T.Color(c).multiplyScalar(f * f).getHexString());
  const misch = (a, b, t) => "#" + new T.Color(a).lerp(new T.Color(b), t).getHexString();

  /* Körperform aus Querschnitten [y, x, z, Tiefe, Breite]; liefert Punkte auf der Haut: f(y, Winkel, Abstand). Winkel 90° = vorn, 0° = rechts (+z) */
  const form = (sch, e = 2.2) => {
    const s = sch[0][0] < sch[sch.length - 1][0] ? sch : [...sch].reverse(), n = s.length, k = 2 / e;
    const bei = y => {
      let i = 0; while (i < n - 2 && y > s[i + 1][0]) i++;
      const A = s[Math.max(0, i - 1)], B = s[i], C = s[i + 1], D = s[Math.min(n - 1, i + 2)], t = klemm((y - B[0]) / (C[0] - B[0]));
      return [1, 2, 3, 4].map(j => { const m = (C[j] - A[j]) / (C[0] - A[0] || 1) * (C[0] - B[0]), q = (D[j] - B[j]) / (D[0] - B[0] || 1) * (C[0] - B[0]), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * B[j] + (t3 - 2 * t2 + t) * m + (3 * t2 - 2 * t3) * C[j] + (t3 - t2) * q; });
    };
    const f = (y, a, off = 0, mal = 1) => { const c = bei(y), S = Math.sin(a), C = Math.cos(a); return [c[0] + Math.sign(S) * Math.abs(S) ** k * (c[2] + off) * mal, y, c[1] + Math.sign(C) * Math.abs(C) ** k * (c[3] + off) * mal]; };
    f.von = s[0][0]; f.bis = s[n - 1][0]; f.y = s.map(c => c[0]); return f;
  };
  /* Jeder Mensch bekommt eigene Züge: aus seinen Angaben ausgewürfelt, aber immer gleich */
  const misch0 = (a, b, t) => a + (b - a) * t, AUGEN = ["#5a3d25", "#3f6f9f", "#6f8f4f", "#7a8a94", "#8a6a35", "#3b2616"];
  const zuege = o => { let k = 7; for (const c of [o.haar, o.jacke, o.hose, o.auge, o.haut, o.schuh, o.frisur].join()) k = (Math.imul(k, 31) + c.charCodeAt(0)) | 0; const r = AV.zufall(k), z = (m, d) => m + (r() * 2 - 1) * d; const jung = o.frau || o.kind, ein = (p, a, b) => (r() < p ? misch0(a, b, r()) : 0); return Object.assign({ nase: z(1.04, jung ? 0.24 : 0.36), nasB: z(1.04, 0.3), kinn: z(1, 0.16), kiefer: z(1, o.kind ? 0.4 : 0.95), abstand: z(1, 0.075), auge: z(1, 0.11), braue: z(0, 1.1), brauD: z(1, 0.4), mund: z(1, 0.17), miene: z(0.1, 0.85), lachen: Math.min(1, z(0.68, 0.38)), breit: z(1, 0.075), lang: z(1, 0.055), tiefe: z(1, 0.035), hoecker: o.kind ? 0 : ein(jung ? 0.25 : 0.5, 0.4, 1.4), wange: z(0.2, 0.9), kinnV: z(0, jung ? 0.6 : 1.1), lippe: z(1, 0.42), ohr: z(1, 0.17), ohrAb: ein(0.35, 0.2, 0.55), ansatz: jung ? z(0, 0.004) : z(0.002, 0.009), fleck: r() < 0.28 ? r() : 0, sommer: r() < 0.16, iris: r() }, o.gesicht); };
  /* Kopfprofil: [y, Vorderkante, Hinterkante, halbe Breite] */
  const KOPF = [[1.521, 0.052, 0.012, 0.014], [1.527, 0.074, -0.006, 0.028], [1.54, 0.087, -0.026, 0.042], [1.56, 0.0875, -0.05, 0.0545], [1.58, 0.084, -0.068, 0.0615], [1.6, 0.0885, -0.081, 0.0655], [1.63, 0.0905, -0.093, 0.0705], [1.665, 0.0885, -0.101, 0.0735], [1.7, 0.095, -0.104, 0.0755], [1.735, 0.0915, -0.1, 0.0745], [1.762, 0.071, -0.085, 0.064], [1.782, 0.04, -0.06, 0.044], [1.794, 0.005, -0.03, 0.018]];
  const kopfForm = o => {
    const z0 = o.zug || (o.zug = zuege(o));
    const roh = form(KOPF.map(([y, v, h, b]) => { const u = weich(1.62, 1.54, y); if (o.kind) v -= 0.007 * u; else if (o.frau) v -= 0.003 * u; v += 0.004 * (z0.kinn - 1) * 10 * glocke(y - 1.54, 0.02); return [y, (v + h) / 2, 0, (v - h) / 2, b * (o.kind ? 1.02 + 0.07 * glocke(y - 1.61, 0.03) - 0.08 * u : o.frau ? 0.975 - 0.1 * u * (2 - z0.kiefer) + 0.02 * glocke(y - 1.635, 0.02) : 1 + 0.07 * (z0.kiefer - 0.6) * glocke(y - 1.565, 0.025))]; }), 2.15), nl = (o.kind ? 0.42 : o.frau ? 0.8 : 1.04) * z0.nase, nb = z0.nasB;
    const f = (y, a, off = 0, glatt = 0) => {
      const p = roh(y, a, off); if (Math.sin(a) <= 0 || glatt) return p;
      const z = p[2], v = weich(0, 0.5, Math.sin(a)), az = Math.abs(z);
      let d = 0;
      /* Nase, Augenhöhlen, Brauenbogen, Wangen, Mund, Kinn */
      const nh = y > 1.7 ? 0.004 * (1 - klemm((y - 1.7) / 0.02)) : y > 1.632 ? 0.004 + 0.0225 * ((1.7 - y) / 0.068) ** 1.25 : 0.0265 * klemm((y - 1.617) / 0.015);
      d += nh * nl * glocke(z, (y > 1.655 ? 0.0085 : 0.0085 + (1.655 - y) * 0.11) * nb);
      d += 0.0028 * nl * glocke(z, 0.0085 * nb) * glocke(y - 1.634, 0.008);
      d += 0.0082 * nl * glocke(az - 0.0128 * nb, 0.0052) * glocke(y - 1.6275, 0.007);
      d += 0.0026 * glocke(z, 0.017) * (glocke(y - 1.6025, 0.0045) + 1.15 * glocke(y - 1.593, 0.005)) - 0.0012 * glocke(z, 0.004) * glocke(y - 1.611, 0.006);
      d -= 0.0105 * glocke(az - 0.0315, 0.0165) * glocke(y - 1.669, 0.013);
      d += (o.frau || o.kind ? 0.001 : 0.0035) * glocke(az - 0.03, 0.02) * glocke(y - 1.696, 0.009);
      d += (o.kind ? 0.006 : 0.004) * glocke(az - 0.043, 0.018) * glocke(y - 1.633, 0.02);
      d += 0.0042 * z0.hoecker * glocke(z, 0.0085 * nb) * glocke(y - 1.666, 0.012) + 0.0045 * z0.wange * glocke(az - 0.043, 0.02) * glocke(y - 1.612, 0.022) + 0.0042 * z0.kinnV * glocke(z, 0.024) * glocke(y - 1.542, 0.016);
      d += 0.004 * glocke(z, 0.02) * glocke(y - 1.598, 0.012) - 0.003 * glocke(z, 0.022) * glocke(y - 1.576, 0.007) + 0.003 * glocke(z, 0.02) * glocke(y - 1.545, 0.012);
      p[0] += d * v; return p;
    };
    /* Untergesicht: Kinn näher zum Mund, bei Kindern noch etwas mehr */
    const kurz = o.kind ? 0.72 : o.frau ? 0.8 : 0.86;
    return (y, a, off, glatt) => { const p = f(y, a, off, glatt); if (p[1] < 1.603) p[1] = 1.603 - (1.603 - p[1]) * kurz; return p; };
  };

  const baue = (o, q) => {
    const b = new Bau(q), fein = q === 2, mittel = q > 0;
    const H = o.haut || "#e8b48f", J = o.jacke || "#2f7fc1", P = o.hose || "#34435c", S = o.schuh || "#3a2d26", h = o.haar || "#4a2f1f";
    const frau = o.frau, kind = o.kind, art = o.oben || (o.kurz ? "shirt" : "jacke"), J2 = dunkler(J, 0.8), P2 = dunkler(P, 0.8), LIN = dunkler(J, 0.55), LIP = dunkler(P, 0.55), hD = dunkler(h, 0.72), hH = misch(h, "#ffffff", 0.16), HD = dunkler(H, 0.78);
    const NT = [8, 13, 24][q], NA = [5, 8, 14][q], NB = [6, 9, 16][q];
    const gelenk = (fn, tun) => { b.gelenk = fn; tun(); b.gelenk = null; };
    /* Fläche rundum aus einer Form; zu = Enden schliessen */
    const mantel = (mat, col, f, von, bis, reihen, n, off = 0, zu = true, welle) => {
      const R = [], r = (y, mal) => Array.from({ length: n + 1 }, (_, j) => { const a = (j / n) * PI * 2; return f(y, a, (typeof off === "function" ? off(y, a) : off) + (welle ? welle(y, a) : 0), mal); });
      if (zu) R.push(r(von, 0.001)); for (let i = 0; i <= reihen; i++) R.push(r(von + ((bis - von) * i) / reihen, 1)); if (zu) R.push(r(bis, 0.001));
      b.gitter(mat, col, R, null, true);
    };
    /* Strich auf der Oberfläche: Naht, Falte, Saum */
    const strich = (col, f, pts, r = 0.0022, off = 0.001, mat = "matt") => { if (fein) b.rohr(mat, col, pts.map(p => f(p[0], p[1], off)), r, Math.max(5, pts.length * 4), 4); };

    /* ---------- Rumpf ---------- */
    const sh = kind ? 0.9 : frau ? 0.92 : 1.02, ta = frau ? 0.88 : kind ? 0.93 : 1, hi = frau ? 1.05 : kind ? 0.92 : 1, bu = frau && !kind ? 0.017 : 0, ba = o.bauch || 0, dk = art === "jacke" ? 0.005 : art === "pulli" ? 0.003 : 0;
    const rumpf = form([[0.865, -0.004 + ba * 0.3, 0, 0.127 * hi + ba * 0.4, 0.176 * hi], [0.93, -0.004 + ba * 0.5, 0, 0.127 * hi + ba * 0.6, 0.175 * hi], [1.02, ba * 0.6, 0, 0.115 * ta + ba * 0.8, 0.16 * ta + ba * 0.4], [1.1, 0.002 + ba * 0.5, 0, 0.113 * ta + ba * 0.7, 0.154 * ta + ba * 0.3], [1.2, 0.004 + bu * 0.4, 0, 0.118 + bu * 0.4 + ba * 0.2, 0.164 * (sh + ta) / 2], [1.275, 0.006 + bu * 0.8, 0, 0.122 + bu * 0.8, 0.176 * sh], [1.345, 0.001 + bu * 0.3, 0, 0.12 + bu * 0.3, 0.188 * sh], [1.4, -0.007, 0, 0.106, 0.187 * sh], [1.438, -0.013, 0, 0.086, 0.148 * sh], [1.468, -0.015, 0, 0.067, 0.094], [1.488, -0.012, 0, 0.057, 0.066]], 2.25);
    const rumpfGelenk = (x, y, z) => y < 0.98 ? paar(1, 0, 0.7 * (1 - weich(0.86, 0.99, y))) : paar(1, z < 0 ? 3 : 5, 0.45 * weich(0.13, 0.2, Math.abs(z)) * weich(1.3, 1.4, y));
    const falte = fein ? (y, a) => 0.0022 * Math.sin(y * 70 + Math.sin(a * 2) * 3 + a) * (weich(1.16, 1.02, y) * weich(0.87, 0.93, y)) * Math.abs(Math.cos(a)) : null;
    gelenk(rumpfGelenk, () => {
      mantel("matt", J, rumpf, 0.865, 1.488, [6, 9, 22][q], NT, dk, true, falte);
      if (mittel) {
        if (art !== "hemd") mantel("matt", J2, rumpf, 0.862, 0.898, 1, NT, dk + 0.004, false);
        /* Kragen, Reissverschluss, Knöpfe */
        if (art === "jacke") {
          mantel("matt", o.kragen || J2, rumpf, 1.45, 1.5, 2, NT, (y, a) => 0.012 + 0.012 * weich(1.45, 1.5, y), false);
          strich("#d9dcdf", rumpf, [0.87, 0.98, 1.1, 1.22, 1.33, 1.42, 1.47].map(y => [y, PI / 2]), 0.0042, dk + 0.002, "metall");
          [-1, 1].forEach(s => { strich(LIN, rumpf, [[0.955, PI / 2 - s * 0.62], [1.0, PI / 2 - s * 0.82], [1.045, PI / 2 - s * 0.95]], 0.0034, dk + 0.001); strich(J2, rumpf, [[0.875, PI / 2 - s * 0.07], [1.1, PI / 2 - s * 0.07], [1.32, PI / 2 - s * 0.075], [1.44, PI / 2 - s * 0.14]], 0.0022, dk); });
          strich(LIN, rumpf, [[1.29, 0.95], [1.293, 1.15], [1.296, 1.32]], 0.003, dk + 0.001);
        } else if (art === "anzug") {
          /* Hemdbrust, Krawatte, Revers, Knöpfe */
          b.gitter("matt", "#fdfdfa", [1.475, 1.42, 1.34, 1.25, 1.17].map((y, i) => [-1, -0.5, 0, 0.5, 1].map(t => rumpf(y, PI / 2 + t * [0.5, 0.42, 0.3, 0.17, 0.02][i], dk + 0.003))));
          const kr = o.krawatte || "#b3202a"; b.gitter("glatt", (X, Y) => (Math.sin(Y * 150 + X * 40) > 0.75 ? misch(kr, "#ffffff", 0.45) : kr), [1.462, 1.44, 1.42, 1.3, 1.2, 1.17].map((y, i) => [-1, 0, 1].map(t => rumpf(y, PI / 2 + t * [0.11, 0.13, 0.07, 0.12, 0.13, 0.02][i], dk + (t ? 0.005 : 0.011)))));
          [-1, 1].forEach(s => { b.gitter("matt", dunkler(J, 0.88), [[1.478, 0.5, 0.72], [1.42, 0.42, 0.95], [1.385, 0.36, 0.72], [1.38, 0.36, 0.9], [1.25, 0.17, 0.5], [1.165, 0.0, 0.07]].map(([y, a, c]) => [a, c].map(w => rumpf(y, PI / 2 - s * w, dk + 0.0055)))); strich(LIN, rumpf, [[1.0, PI / 2 - s * 0.62], [1.003, PI / 2 - s * 0.85], [1.0, PI / 2 - s * 1.1]], 0.003, dk + 0.001); });
          strich(LIN, rumpf, [[1.165, PI / 2], [1.0, PI / 2 + 0.02], [0.87, PI / 2 + 0.1]], 0.0024, dk); [1.12, 1.02].forEach(y => { const p = rumpf(y, PI / 2 - 0.06, dk + 0.004); b.kugel("matt", "#1d1d1d", p[0], y, p[2], 0.004, 0.009, 0.009, 8); });
          mantel("matt", "#fdfdfa", rumpf, 1.468, 1.5, 1, NT, 0.006, false);
        } else if (art === "hemd") {
          const w = o.kragen || misch(J, "#ffffff", 0.3);
          [-1, 1].forEach(s => b.gitter("matt", w, [[1.492, 0.1, 0.004], [1.474, 0.1, 0.02], [1.435, 0.13, 0.013]].map(([y, a, off], i) => [0, 0.45, 1].map(t => { const A = PI / 2 - s * (a + t * (i === 2 ? 0.62 : 1.25)); return rumpf(y + (i === 2 ? t * 0.028 : 0), A, off); }))));
          mantel("matt", w, rumpf, 1.462, 1.497, 1, NT, 0.004, false);
          if (fein) { [0.92, 1.01, 1.1, 1.19, 1.28, 1.37].forEach(y => { const p = rumpf(y, PI / 2, 0.003); b.kugel("matt", "#fbfbf6", p[0], y, 0, 0.003, 0.006, 0.006, 8); }); [-1, 1].forEach(s => strich(LIN, rumpf, [[0.87, PI / 2 - s * 0.11], [1.1, PI / 2 - s * 0.11], [1.3, PI / 2 - s * 0.11], [1.43, PI / 2 - s * 0.15]], 0.0017, 0.001)); strich(LIN, rumpf, [[1.3, 1.0], [1.24, 1.0], [1.235, 1.13], [1.24, 1.27], [1.3, 1.27], [1.3, 1.0]], 0.0018); }
        } else {
          mantel("matt", o.kragen || J2, rumpf, 1.462, 1.488, 1, NT, 0.007, false);
          if (o.muster) [1.18, 1.235, 1.29].forEach((y, i) => mantel("matt", i === 1 ? misch(o.muster, "#ffffff", 0.4) : o.muster, rumpf, y, y + 0.032, 1, NT, dk + 0.002, false));
        }
        /* Falten an Taille und Achsel, Schulternaht */
        [-1, 1].forEach(s => { const A = a => PI / 2 - s * a; strich(LIN, rumpf, [[1.06, A(1.5)], [1.045, A(1.1)], [1.055, A(0.8)]], 0.0018, dk); strich(LIN, rumpf, [[1.02, A(1.7)], [1.0, A(1.35)], [1.005, A(1.1)]], 0.0016, dk); strich(LIN, rumpf, [[1.33, A(1.12)], [1.29, A(1.0)], [1.27, A(0.8)]], 0.0018, dk); strich(LIN, rumpf, [[1.05, -A(1.4)], [1.03, -A(0.9)], [1.045, -A(0.5)]], 0.0017, dk); });
        if (o.kapuze || (art === "jacke" && kind)) b.huelle("matt", J2, [[1.33, -0.115, 0, 0.02, 0.05], [1.38, -0.13, 0, 0.04, 0.1], [1.45, -0.105, 0, 0.05, 0.12], [1.495, -0.07, 0, 0.035, 0.09]], "y", 2, 14);
        if (o.weste) { /* Warnweste mit Leuchtstreifen */
          mantel("glatt", o.weste, rumpf, 0.9, 1.452, fein ? 14 : 6, NT, dk + 0.009, false); [0.985, 1.1].forEach(y => { mantel("glatt", "#f7f9fb", rumpf, y, y + 0.05, 1, NT, dk + 0.0125, false); strich("#8d949a", rumpf, Array.from({ length: 17 }, (_, i) => [y, (i / 16) * PI * 2]), 0.0014, dk + 0.012); });
          [-1, 1].forEach(s => [1, -1].forEach(v => b.gitter("glatt", "#f7f9fb", [1.15, 1.25, 1.35, 1.44].map(y => [0.5, 0.78].map(w => rumpf(y, v * PI / 2 - v * s * w, dk + 0.013)))))); strich("#4a4f55", rumpf, [0.905, 1.1, 1.3, 1.45].map(y => [y, PI / 2]), 0.003, dk + 0.012); }
        if (o.leucht) { /* Leuchtdreieck der Kindergartenkinder */
          [1, -1].forEach(v => [-1, 1].forEach(s => b.gitter("glatt", o.leucht, [[1.45, 0.75], [1.36, 0.6], [1.26, 0.38], [1.15, 0.06]].map(([y, w]) => [-1, 0, 1].map(t => rumpf(y + t * 0.02, v * PI / 2 - v * s * (w + t * -0.13), dk + 0.014 + (t ? 0 : 0.003)))))));
          mantel("glatt", o.leucht, rumpf, 1.07, 1.12, 1, NT, dk + 0.012, false); mantel("glatt", "#ffffff", rumpf, 1.087, 1.103, 1, NT, dk + 0.0145, false); }
        if (o.schal) { mantel("matt", o.schal, form([[1.43, 0.002, 0, 0.1, 0.125], [1.46, 0, 0, 0.108, 0.122], [1.5, 0, 0, 0.09, 0.095], [1.535, -0.002, 0, 0.074, 0.076], [1.545, -0.002, 0, 0.06, 0.062]], 2), 1.43, 1.545, fein ? 10 : 4, NT, 0, true, (y, a) => 0.005 * Math.sin(a * 2 + y * 130)); b.huelle("matt", dunkler(o.schal, 0.9), [[1.15, 0.146, 0.05, 0.007, 0.034], [1.3, 0.15, 0.05, 0.011, 0.034], [1.47, 0.1, 0.035, 0.014, 0.028]], "y", 3, 10); }
        /* Rucksack mit Trägern auf der Brust */
        if (o.rucksack) {
          const R = o.rucksack, R2 = dunkler(R, 0.78);
          b.huelle("matt", R, [[0.985, -0.195, 0, 0.065, 0.125], [1.03, -0.21, 0, 0.095, 0.148], [1.2, -0.215, 0, 0.1, 0.15], [1.33, -0.2, 0, 0.085, 0.142], [1.42, -0.17, 0, 0.05, 0.11]], "y", 3, 20);
          b.huelle("matt", R2, [[1.02, -0.3, 0, 0.018, 0.1], [1.05, -0.305, 0, 0.032, 0.112], [1.15, -0.305, 0, 0.032, 0.112], [1.19, -0.3, 0, 0.012, 0.1]], "y", 3.4, 16);
          if (fein) { b.rohr("metall", "#d9dcdf", [[-0.322, 1.165, -0.09], [-0.336, 1.17, 0], [-0.322, 1.165, 0.09]], 0.0035, 8, 4); b.rohr("matt", R2, [[-0.21, 1.27, -0.145], [-0.27, 1.34, -0.1], [-0.285, 1.355, 0], [-0.27, 1.34, 0.1], [-0.21, 1.27, 0.145]], 0.0045, 14, 5); b.rohr("matt", "#2c2c2c", [[-0.14, 1.425, -0.03], [-0.15, 1.47, 0], [-0.14, 1.425, 0.03]], 0.007, 8, 5); b.zyl("glatt", "#7fb8d8", [-0.2, 1.0, 0.165], [-0.2, 1.17, 0.165], 0.03, 0.03, 12); b.zyl("matt", "#2f5d7a", [-0.2, 1.17, 0.165], [-0.2, 1.2, 0.165], 0.018, 0.016, 10); }
          [-1, 1].forEach(s => { const l = (y, a) => rumpf(y, PI / 2 - s * a, dk + 0.012); b.rohr("matt", R2, [[-0.12, 1.4, s * 0.095], [-0.05, 1.462, s * 0.105], l(1.42, 0.72), l(1.33, 0.7), l(1.22, 0.78), l(1.12, 1.05), l(1.06, 1.5), [-0.12, 1.03, s * 0.13]], fein ? 0.013 : 0.016, 20, 6); });
        }
      }
    });

    /* ---------- Becken, Hose, Rock ---------- */
    const becken = form([[0.78, -0.004, 0, 0.05, 0.1], [0.82, -0.008, 0, 0.1, 0.155 * hi], [0.88, -0.014, 0, 0.122, 0.17 * hi], [0.94, -0.01, 0, 0.12, 0.166 * hi], [1.0, -0.002, 0, 0.109, 0.152 * hi], [1.03, 0, 0, 0.106, 0.147 * hi]], 2.25);
    const seite = z => (z < 0 ? 7 : 9), beinGelenk = k => (x, y) => (y > 0.7 ? paar(k, 0, 0.75 * weich(0.76, 0.93, y)) : paar(k, k + 1, 1 - weich(KNIE - 0.075, KNIE + 0.075, y)));
    if (o.rock) {
      const rs = form([[0.55, 0, 0, 0.2, 0.235], [0.7, 0, 0, 0.172, 0.212], [0.86, -0.004, 0, 0.14, 0.185], [0.95, -0.003, 0, 0.122, 0.168], [1.03, 0, 0, 0.107, 0.149]], 2);
      gelenk((x, y, z) => paar(0, seite(z), 0.55 * (1 - weich(0.6, 0.88, y)) * klemm(Math.abs(z) / 0.09)), () => { mantel("matt", o.rock, rs, 0.55, 0.95, [3, 5, 10][q], [10, 20, 48][q], 0, false, mittel ? (y, a) => 0.011 * Math.sin(a * 12) * weich(0.95, 0.6, y) : null); mantel("matt", dunkler(o.rock, 0.82), rs, 0.545, 0.565, 1, [10, 20, 48][q], 0.003, false, mittel ? (y, a) => 0.011 * Math.sin(a * 12) : null); });
    } else gelenk((x, y, z) => paar(0, seite(z), 0.4 * (1 - weich(0.8, 0.88, y)) * klemm(Math.abs(z) / 0.08)), () => { mantel("matt", P, becken, 0.78, 0.94, [2, 3, 6][q], NT); });
    const nackt = o.rock || o.shorts, haut = o.strumpf && o.rock ? o.strumpf : H, NK = nackt ? 0.8 : 1;
    [[7, -1], [9, 1]].forEach(([k, s]) => {
      const z = s * 0.094, wd = frau ? 1.03 : 1;
      const bein = form(nackt
        ? [[0.075, -0.006, z, 0.034, 0.031], [0.13, -0.006, z, 0.034, 0.031], [0.24, -0.014, z, 0.043, 0.041], [0.34, -0.02, z, 0.053, 0.049], [0.42, -0.012, z, 0.049, 0.046], [0.5, 0.004, z, 0.05, 0.048], [0.58, 0.004, z, 0.057, 0.054], [0.72, 0.002, s * 0.091, 0.074 * wd, 0.07 * wd], [0.86, -0.008, s * 0.086, 0.088, 0.08], [0.93, -0.006, s * 0.08, 0.085, 0.07]]
        : [[0.062, 0.002, z, 0.055, 0.05], [0.12, 0, z, 0.052, 0.048], [0.22, -0.008, z, 0.053, 0.05], [0.34, -0.013, z, 0.062, 0.057], [0.42, -0.005, z, 0.06, 0.056], [0.5, 0.006, z, 0.063, 0.059], [0.6, 0.006, z, 0.069, 0.066], [0.72, 0.003, s * 0.092, 0.083 * wd, 0.078 * wd], [0.84, -0.007, s * 0.088, 0.099, 0.09], [0.93, -0.006, s * 0.08, 0.092, 0.078]], 2.15);
      const kn = [6, 9, 22][q], unten = nackt ? 0.075 : 0.062;
      gelenk(beinGelenk(k), () => {
        mantel(nackt ? "haut" : "matt", nackt ? haut : P, bein, unten, 0.93, kn, NB, 0, true, !nackt && fein ? (y, a) => 0.0022 * Math.sin(y * 95 + a * 2) * (weich(0.2, 0.1, y) + weich(0.09, 0.02, Math.abs(y - KNIE))) : null);
        if (o.shorts) { mantel("matt", P, form([[0.53, 0.004, z, 0.078, 0.076], [0.72, 0.002, s * 0.092, 0.088, 0.086], [0.86, -0.008, s * 0.087, 0.101, 0.092], [0.93, -0.006, s * 0.08, 0.094, 0.08]], 2.15), 0.53, 0.93, [2, 3, 6][q], NB, 0, false); if (fein) strich(LIP, bein, Array.from({ length: 9 }, (_, i) => [0.548, (i / 8) * PI * 2]), 0.0018, 0.026); }
        if (nackt && o.strumpf && !o.rock) mantel("matt", o.strumpf, bein, 0.075, 0.2, 2, NB, 0.004, false);
        if (nackt && mittel && !o.strumpf && !o.rock) mantel("matt", "#f4f4f2", bein, 0.075, 0.15, 1, NB, 0.004, false);
        if (!nackt && mittel) {
          mantel("matt", P2, bein, 0.06, 0.078, 1, NB, 0.003, false);
          /* Naht aussen, Kniefalten, Stauchfalten über dem Schuh, Taschen */
          const aus = s > 0 ? 0 : PI, v = PI / 2;
          strich(LIP, bein, [0.09, 0.25, 0.4, 0.55, 0.7, 0.86].map(y => [y, aus]), 0.0016, 0);
          strich(LIP, bein, [[0.535, v - 0.8], [0.522, v], [0.535, v + 0.7]], 0.0018, 0.001); strich(LIP, bein, [[0.47, v - 0.6], [0.462, v + 0.1], [0.475, v + 0.8]], 0.0016, 0.001);
          strich(LIP, bein, [[0.51, -v - 0.9], [0.5, -v], [0.515, -v + 0.8]], 0.0022, 0.001); strich(LIP, bein, [[0.545, -v - 0.6], [0.54, -v + 0.4]], 0.0018, 0.001);
          strich(LIP, bein, [[0.125, v - 1], [0.108, v], [0.13, v + 1]], 0.0018, 0.001); strich(LIP, bein, [[0.165, v - 0.4], [0.15, v + 0.5], [0.16, v + 1.2]], 0.0016, 0.001);
        }
      });
      if (!o.rock && fein) gelenk(() => paar(0, k, 0.3), () => { const A = a => PI / 2 - s * a; strich(LIP, becken, [[0.975, A(0.75)], [0.945, A(0.85)], [0.915, A(1.25)]], 0.0022, 0.002); strich(LIP, becken, [[0.945, -A(0.35)], [0.945, -A(0.95)], [0.87, -A(0.95)], [0.855, -A(0.65)], [0.87, -A(0.35)], [0.945, -A(0.35)]], 0.0018, 0.003); });
      if (mittel) gelenk(() => paar(k, k + 1, 0.5), () => b.kugel(nackt ? "haut" : "matt", nackt ? haut : P, 0.012, KNIE, z, 0.052 * NK * (nackt ? 1.08 : 1), 0.052, 0.052 * NK, 12));
      /* Schuhe */
      b.kn = k === 7 ? 11 : 12;
      if (o.rock && frau) {
        b.huelle("matt", S, [[-0.08, 0.04, z, 0.018, 0.022], [-0.065, 0.045, z, 0.034, 0.032], [0, 0.034, z, 0.026, 0.034], [0.07, 0.03, s * 0.097, 0.021, 0.04], [0.125, 0.027, s * 0.098, 0.017, 0.034], [0.155, 0.022, s * 0.098, 0.009, 0.016]], "x", 2.3, 14); b.huelle("haut", haut, [[-0.06, 0.07, z, 0.02, 0.026], [0, 0.066, z, 0.026, 0.03], [0.06, 0.045, s * 0.096, 0.012, 0.03]], "x", 2, 10); b.kiste("matt", dunkler(S, 0.7), -0.055, 0.012, z, 0.045, 0.022, 0.045, 0.004);
      } else {
        b.huelle("matt", S, [[-0.092, 0.06, z, 0.026, 0.022], [-0.08, 0.064, z, 0.042, 0.035], [-0.03, 0.07, z, 0.048, 0.041], [0.02, 0.068, s * 0.095, 0.046, 0.041], [0.06, 0.054, s * 0.097, 0.034, 0.044], [0.12, 0.043, s * 0.099, 0.026, 0.0445], [0.16, 0.038, s * 0.099, 0.018, 0.034], [0.178, 0.033, s * 0.098, 0.007, 0.014]], "x", 2.3, 16);
        b.huelle("matt", o.sohle || (o.hut || art === "hemd" ? "#2a211c" : "#f0eee8"), [[-0.1, 0.014, z, 0.012, 0.024], [-0.075, 0.014, z, 0.014, 0.04], [0.0, 0.013, s * 0.096, 0.013, 0.042], [0.08, 0.013, s * 0.099, 0.013, 0.049], [0.14, 0.014, s * 0.1, 0.013, 0.043], [0.186, 0.019, s * 0.099, 0.009, 0.02]], "x", 3.4, 14);
        if (fein) {
          b.huelle("matt", dunkler(S, 0.8), [[0.012, 0.1, s * 0.095, 0.012, 0.024], [0.05, 0.085, s * 0.096, 0.008, 0.025], [0.09, 0.068, s * 0.097, 0.004, 0.022]], "x", 2, 8);
          for (let i = 0; i < 4; i++) b.rohr("matt", art === "hemd" ? "#1c1714" : "#f7f7f4", [[0.022 + i * 0.021, 0.1 - i * 0.0105, s * 0.096 - 0.024], [0.03 + i * 0.021, 0.112 - i * 0.0115, s * 0.096], [0.022 + i * 0.021, 0.1 - i * 0.0105, s * 0.096 + 0.024]], 0.0032, 6, 4);
          b.rohr("matt", dunkler(S, 0.65), [[0.125, 0.03, s * 0.099 - 0.044], [0.118, 0.062, s * 0.099 - 0.024], [0.116, 0.07, s * 0.099], [0.118, 0.062, s * 0.099 + 0.024], [0.125, 0.03, s * 0.099 + 0.044]], 0.0022, 10, 4);
          if (art !== "hemd") [-1, 1].forEach(t => b.rohr("matt", "#ffffff", [[-0.03, 0.04, z + t * 0.042], [0.0, 0.065, z + t * 0.0425], [0.028, 0.082, z + t * 0.036]], 0.004, 6, 4));
        }
      }
    });

    /* ---------- Arme und Hände ---------- */
    if (!o.ohneArme) [[3, -1], [5, 1]].forEach(([k, s]) => {
      const zs = s * (0.19 * sh - 0.004), zu = s * 0.21, am = kind || frau ? 0.9 : 1.02, kurz = o.kurz;
      const arm = form([[0.895, 0.008, zu, 0.0245, 0.0215], [0.95, 0.006, zu, 0.028 * am, 0.026 * am], [1.05, 0.002, zu, 0.037 * am, 0.035 * am], [ELLB, -0.002, zu, 0.036 * am, 0.035 * am], [1.24, 0.001, s * 0.207, 0.042 * am, 0.039 * am], [1.34, 0, s * 0.2, 0.048 * am, 0.045 * am], [1.405, -0.004, zs, 0.049 * am, 0.043 * am], [1.445, -0.008, s * 0.162, 0.04, 0.03], [1.465, -0.01, s * 0.14, 0.018, 0.012]], 2.05);
      gelenk((x, y) => (y > 1.26 ? paar(k, 1, 0.55 * weich(1.32, 1.46, y)) : paar(k, k + 1, 1 - weich(ELLB - 0.055, ELLB + 0.055, y))), () => {
        if (kurz) { mantel("haut", H, arm, 0.895, 1.3, [3, 5, 12][q], NA); mantel("matt", J, arm, 1.215, 1.465, [2, 4, 8][q], NA, (y, a) => 0.006 + 0.007 * weich(1.32, 1.215, y), false); if (fein) strich(LIN, arm, Array.from({ length: 9 }, (_, i) => [1.228, (i / 8) * PI * 2]), 0.0016, 0.014); }
        else {
          mantel("matt", J, arm, 0.9, 1.465, [6, 8, 20][q], NA, (y, a) => 0.0065 + dk + 0.004 * weich(1.0, 0.92, y), true, fein ? (y, a) => 0.002 * Math.sin(y * 105 + a * 2) * (weich(0.08, 0.02, Math.abs(y - ELLB)) + weich(1.0, 0.93, y)) : null);
          if (mittel) mantel("matt", J2, arm, 0.893, 0.918, 1, NA, 0.0085 + dk, false);
          strich(LIN, arm, [[1.165, PI / 2 - 0.9], [1.15, PI / 2], [1.165, PI / 2 + 0.9]], 0.0018, 0.008 + dk); strich(LIN, arm, [[1.12, PI / 2 - 0.7], [1.113, PI / 2 + 0.4]], 0.0016, 0.008 + dk); strich(LIN, arm, [[0.97, PI / 2 - 1], [0.955, PI / 2], [0.968, PI / 2 + 1]], 0.0016, 0.01 + dk);
        }
        /* Ansatznaht des Ärmels */
        strich(LIN, arm, [[1.33, s > 0 ? PI * 0.78 : PI * 0.22], [1.39, s > 0 ? PI * 0.7 : PI * 0.3], [1.435, PI / 2]], 0.0017, 0.0085 + dk);
      });
      b.kn = k + 1;
      const hf = o.handschuh || H, hm = o.handschuh ? "matt" : "haut", hk = frau || kind ? 0.9 : 1;
      b.huelle(hm, hf, [[0.915, 0.009, zu, 0.0225, 0.0185], [0.885, 0.011, zu, 0.026 * hk, 0.0175], [0.85, 0.014, s * 0.2085, 0.0375 * hk, 0.0165], [0.815, 0.016, s * 0.207, 0.039 * hk, 0.0155], [0.796, 0.017, s * 0.205, 0.034 * hk, 0.012]], "y", 2.4, 12);
      if (fein) {
        const L = [0.056, 0.066, 0.063, 0.05];
        for (let i = 0; i < 4; i++) { const x = 0.044 - i * 0.0182, l = L[i] * hk, r = (0.0084 - (i === 3 ? 0.0014 : 0)) * (hk * 0.97); b.rohr(hm, hf, [[x, 0.812, s * 0.2065], [x + 0.001, 0.8 - l * 0.35, s * 0.2025], [x + 0.001, 0.8 - l * 0.72, s * 0.193], [x, 0.803 - l, s * 0.18]], r, 8, 6); b.kugel(hm, hf, x, 0.8025 - l, s * 0.1795, r, r, r, 6); if (!o.handschuh) { b.kugel("glatt", misch(H, "#ffffff", 0.45), x, 0.806 - l, s * (0.18 + r * 0.72), r * 0.6, r * 0.85, 0.0022, 6); b.kugel(hm, H, x, 0.8 - l * 0.35, s * 0.2055, r * 0.9, r * 0.8, r * 0.9, 6); } }
        b.rohr(hm, hf, [[0.026, 0.878, s * 0.207], [0.052, 0.858, s * 0.2], [0.066, 0.834, s * 0.192], [0.068, 0.81, s * 0.184]], 0.0098 * hk, 8, 6); b.kugel(hm, hf, 0.068, 0.809, s * 0.1835, 0.0096 * hk, 0.0096 * hk, 0.0096 * hk, 6);
      } else b.huelle(hm, hf, [[0.8, 0.016, s * 0.205, 0.035, 0.012], [0.765, 0.018, s * 0.197, 0.032, 0.011], [0.738, 0.018, s * 0.186, 0.022, 0.008]], "y", 2.6, 8);
      if (o.uhr && s < 0 && mittel) { b.zyl("matt", "#222", [0.008, 0.905, zu], [0.008, 0.922, zu], 0.034, 0.034, 14); b.kugel("glatt", "#e9f2f7", 0.008, 0.9135, zu + s * 0.036, 0.013, 0.013, 0.004, 12); }
    });
    if (o.tasche) {
      b.kn = 6; const t = o.tasche, t2 = dunkler(t, 0.7);
      b.huelle("matt", t, [[0.36, 0.015, 0.212, 0.135, 0.035], [0.375, 0.015, 0.212, 0.15, 0.046], [0.5, 0.015, 0.212, 0.148, 0.044], [0.62, 0.015, 0.212, 0.135, 0.022], [0.635, 0.015, 0.212, 0.133, 0.014]], "y", 4, 20);
      [-0.017, 0.017].forEach(d => b.rohr("matt", t2, [[-0.07, 0.6, 0.212 + d * 1.6], [-0.055, 0.7, 0.21 + d], [0.015, 0.782, 0.198 + d * 0.3], [0.085, 0.7, 0.21 + d], [0.1, 0.6, 0.212 + d * 1.6]], 0.006, 16, 6));
      if (fein) { b.rohr("matt", t2, [[-0.11, 0.6, 0.24], [0.015, 0.597, 0.245], [0.14, 0.6, 0.24]], 0.0025, 8, 4); b.kugel("metall", "#d8b54a", 0.015, 0.57, 0.246, 0.01, 0.01, 0.005, 10); }
    }

    /* ---------- Kopf ---------- */
    b.kn = 2;
    const K = kopfForm(o), hals = kind ? 0.72 : frau ? 0.76 : 0.92, z0 = o.zug;
    gelenk((x, y) => paar(2, 1, 1 - weich(1.46, 1.54, y)), () => b.huelle("haut", H, [[1.44, -0.012, 0, 0.056 * hals, 0.06 * hals], [1.49, -0.008, 0, 0.05 * hals, 0.052 * hals], [1.54, -0.004, 0, 0.05 * hals, 0.05 * hals], [1.58, -0.012, 0, 0.052 * hals, 0.052 * hals]], "y", 2, 16));
    const maske = o.helm === "motorrad";
    if (q === 0 || maske) mantel("haut", H, (y, a, off, mal) => { const p = K(y, a, off, 1); if (mal < 1) return [0, y, 0]; return p; }, 1.522, 1.794, q ? 8 : 6, q ? 12 : 8);
    else {
      /* Gitter mit feinen Feldern im Gesicht; Wangen und Nase leicht gerötet */
      const n = fein ? 48 : 18, R = [], ys = fein ? [1.521, 1.527, 1.535, 1.545, 1.555, 1.564, 1.572, 1.579, 1.585, 1.59, 1.595, 1.6, 1.605, 1.61, 1.615, 1.619, 1.623, 1.627, 1.632, 1.638, 1.645, 1.652, 1.659, 1.666, 1.673, 1.68, 1.688, 1.696, 1.705, 1.716, 1.73, 1.745, 1.76, 1.773, 1.785, 1.794] : [1.521, 1.535, 1.556, 1.58, 1.6, 1.617, 1.632, 1.65, 1.67, 1.695, 1.725, 1.755, 1.78, 1.794];
      const C = new T.Color(H), jung = kind || frau, rot = new T.Color(H).lerp(new T.Color("#e8604f"), 0.34), tief = new T.Color(H).multiply(new T.Color("#e2b4ac")), hellH = new T.Color(H).lerp(new T.Color("#fff3e2"), 0.3), bartF = new T.Color(H).lerp(new T.Color(h), 0.3), F = new T.Color();
      ys.forEach((y, i) => R.push(Array.from({ length: n + 1 }, (_, j) => { const t = (j / n) * 2 - 1, a = PI / 2 + PI * Math.sign(t) * Math.abs(t) ** 1.55; return i === 0 || i === ys.length - 1 ? [0.03 * (i === 0), y, K(y, a)[2] * 0.02] : K(y, a); })));
      /* Farbe wie mit Farbstift modelliert: rote Wangen und Nase, dunklere Augenhöhlen, helle Stirn, Nasenrücken und Kinn */
      b.gitter("haut", (X, Y, Z) => {
        F.copy(C); if (X < 0.01) return F; const az = Math.abs(Z), g = glocke;
        F.lerp(hellH, klemm(0.8 * g(Z, 0.03) * g(Y - 1.722, 0.02) + 0.9 * g(Z, 0.006) * g(Y - 1.655, 0.022) + 0.5 * g(Z, 0.012) * g(Y - 1.55, 0.01) + 0.6 * g(az - 0.04, 0.012) * g(Y - 1.648, 0.007)));
        F.lerp(tief, klemm(0.75 * g(az - 0.0195, 0.007) * g(Y - 1.677, 0.012) + 0.3 * g(az - 0.0315, 0.02) * g(Y - 1.684, 0.005) + 0.5 * g(az - 0.052, 0.014) * g(Y - 1.6, 0.02) * (jung ? 0.4 : 1) + 0.7 * g(Z, 0.017) * g(Y - 1.5805, 0.004) + 0.55 * g(az - 0.016, 0.004) * g(Y - 1.638, 0.012) + 0.7 * g(Z, 0.012) * g(Y - 1.6165, 0.0035)));
        F.lerp(rot, klemm((jung ? 1 : 0.7) * g(az - 0.044, 0.015) * g(Y - 1.63, 0.013) + 0.6 * g(Z, 0.01) * g(Y - 1.63, 0.008)));
        if (o.bart === "stoppeln" && Y < 1.618) F.lerp(bartF, weich(1.62, 1.6, Y) * (1 - 0.8 * g(az - 0.044, 0.012) * g(Y - 1.63, 0.02))); return F;
      }, R, null, true);
      /* Augen */
      const ay = 1.668, az = 0.0322 * z0.abstand, ax = 0.0712, iris = o.auge || (new T.Color(H).getHSL({}).l > 0.48 ? AUGEN[Math.floor(z0.iris * 6) % 6] : AUGEN[z0.iris < 0.75 ? 5 : 0]), gA = (kind ? 1.5 : frau ? 1.28 : 1.15) * z0.auge, TI = "#1d1512";
      b.beide(s => {
        if (fein && s > 0) { const f = (y, a, c, r) => { const p = K(y, a, 0.0003); b.kugel("haut", c, p[0], p[1], p[2], r, r, r, 6); }; if (z0.fleck) f(z0.fleck < 0.5 ? 1.625 : 1.588, PI / 2 + (z0.fleck < 0.25 || z0.fleck > 0.75 ? 1 : -1) * (0.42 + 0.3 * z0.fleck), dunkler(H, 0.45), 0.0017); }
        b.kugel("glatt", "#fffefa", ax, ay, s * az, 0.0128 * gA, 0.0112 * gA, 0.0145 * gA, 16);
        const bx = ax + 0.0112 * gA, bz = s * (az - 0.0008);
        b.kugel("glatt", dunkler(iris, 0.62), bx - 0.0002, ay - 0.0002, bz, 0.0024, 0.0082 * gA, 0.0081 * gA, 16);
        b.kugel("glatt", iris, bx + 0.0004, ay - 0.0002, bz, 0.0023, 0.007 * gA, 0.0069 * gA, 16);
        b.kugel("glatt", "#0d0b0a", bx + 0.0013, ay - 0.0002, bz, 0.0021, 0.0038 * gA, 0.0037 * gA, 12);
        if (fein) {
          b.kugel("glatt", misch(iris, "#ffffff", 0.38), bx + 0.0011, ay - 0.0044 * gA, bz, 0.0014, 0.0016 * gA, 0.0038 * gA, 8);
          b.kugel("glatt", "#ffffff", bx + 0.0031, ay + 0.0028 * gA, bz + 0.0021 * gA, 0.001, 0.0018 * gA, 0.0017 * gA, 8);
          b.kugel("glatt", "#ffffff", bx + 0.0029, ay - 0.0024 * gA, bz - 0.0022 * gA, 0.0008, 0.0008 * gA, 0.0008 * gA, 6);
          /* Lider */
          const lid = new T.SphereGeometry(1, 20, 7, 0, PI * 2, 0, frau || kind ? 0.98 : 1.04); lid.rotateZ(-0.22); lid.scale(0.0147 * gA, 0.0131 * gA, 0.0166 * gA); lid.translate(ax, ay, s * az); b.roh(lid, "haut", misch(H, HD, frau ? 0.4 : 0.25));
          const l2 = new T.SphereGeometry(1, 20, 5, 0, PI * 2, 0, 0.88); l2.rotateZ(PI + 0.2); l2.scale(0.0143 * gA, 0.0126 * gA, 0.0162 * gA); l2.translate(ax, ay, s * az); b.roh(l2, "haut", H);
          /* Wimpernrand: in der Mitte dick, aussen mit Schwung; darüber die Lidfalte */
          const rand = (d, vor = 0) => [-1, -0.62, -0.2, 0.2, 0.62, 1].map(t => [ax + (0.0146 - 0.0078 * t * t) * gA + vor, ay + (0.0072 - 0.0066 * t * t + 0.0002 * t) * gA + d, s * (az + t * 0.0143 * gA)]);
          b.rohr("matt", TI, rand(0.0003), jung ? 0.0017 : 0.0013, 14, 5); b.rohr("matt", TI, rand(0.0011, 0.0004).slice(1, 6), jung ? 0.0015 : 0.0009, 12, 4);
          const aus = [[ax + 0.0068 * gA, ay + 0.0002, s * (az + 0.0143 * gA)], [ax + 0.0052 * gA, ay + (frau ? 0.0036 : 0.0008) * gA, s * (az + (frau ? 0.0186 : 0.0168) * gA)]];
          b.rohr("matt", TI, aus, jung ? 0.0012 : 0.0008, 3, 4);
          if (frau) [0.35, 0.7].forEach(t => b.rohr("matt", TI, [[ax + (0.0146 - 0.0078 * t * t) * gA, ay + (0.0076 - 0.0068 * t * t) * gA, s * (az + t * 0.0143 * gA)], [ax + (0.0172 - 0.0078 * t * t) * gA, ay + (0.0116 - 0.0068 * t * t) * gA, s * (az + (t * 0.0143 + 0.0022) * gA)]], 0.0007, 3, 3));
          strich(dunkler(H, 0.66), K, [[1.6785, 0.3], [1.6832, 0.42], [1.6822, 0.6], [1.677, 0.76]].map(([y, w]) => [y + 0.0025 * (gA - 1) * 10 * 0.4, PI / 2 - s * w * z0.abstand]), 0.0009, 0.0012, "haut");
          /* Unterer Rand und Tränensack */
          b.rohr("haut", dunkler(H, 0.6), [-0.8, -0.3, 0.3, 0.9].map(t => [ax + (0.0143 - 0.0075 * t * t) * gA, ay - (0.0076 - 0.0055 * t * t) * gA, s * (az + t * 0.0135 * gA)]), 0.0007, 10, 4);
          if (o.alt) strich(HD, K, [[1.655, 0.3], [1.6515, 0.45], [1.6535, 0.62]].map(([y, w]) => [y, PI / 2 - s * w]), 0.0011, 0.0004, "haut");
          /* Ohr mit Rand und Muschel */
          b.bei(-0.004, 1.652, s * 0.0755, 0, s * (-0.34 - z0.ohrAb), -0.12, z0.ohr, () => { b.kugel("haut", H, 0, 0, 0, 0.0165, 0.028, 0.0065, 14); b.rohr("haut", misch(H, "#e2604f", 0.16), [[0.013, 0.006, s * 0.005], [0.011, 0.024, s * 0.008], [-0.004, 0.0295, s * 0.0095], [-0.0155, 0.017, s * 0.0095], [-0.0155, -0.002, s * 0.0085], [-0.006, -0.02, s * 0.007], [0.005, -0.0265, s * 0.0055]], 0.0036, 16, 6); b.kugel("haut", HD, 0.002, -0.001, s * 0.0055, 0.0065, 0.011, 0.0028, 8); b.rohr("haut", dunkler(H, 0.66), [[-0.007, 0.018, s * 0.0085], [-0.009, 0.004, s * 0.009], [-0.002, -0.012, s * 0.0085]], 0.0012, 8, 4); if (o.ohrring) b.kugel("metall", "#e3c35a", 0.003, -0.031, s * 0.006, 0.004, 0.004, 0.004, 8); });
        } else b.kugel("haut", H, -0.004, 1.652, s * 0.077, 0.0165, 0.029, 0.008, 8);
        /* Brauen: ein Band, das aussen spitz ausläuft, mit einzelnen Haaren */
        const br = o.brauen ? o.brauen : o.alt ? misch(h, "#ffffff", 0.15) : dunkler(h, 0.82), m = (o.miene ?? z0.miene), hoch = (kind ? 0.007 : frau ? 0.0045 : 0.0015) + 0.003 * z0.braue, di = (kind ? 0.0021 : frau ? 0.0024 : 0.0043) * z0.brauD;
        const bk = u => [1.6935 + hoch - m * 0.003 + (0.0062 + m * 0.002) * Math.sin(Math.min(1, u * 1.25) * PI * 0.62) - 0.0085 * u ** 2.6, PI / 2 - s * (0.17 + 0.56 * u) * (0.5 + 0.5 * z0.abstand)];
        b.gitter("matt", br, Array.from({ length: fein ? 11 : 4 }, (_, i, N = fein ? 10 : 3) => { const u = i / N, [y, a] = bk(u), d = di * (0.62 + 0.75 * u * (1 - u) * 2) * (1 - u ** 3 * 0.85); return [[-1, 0.0002], [0, 0.0024], [1, 0.0002]].map(([k, off]) => K(y + k * d, a, off)); }));
        if (fein) for (let i = 0; i < 8; i++) { const u = i / 8.5, [y, a] = bk(u), [y2, a2] = bk(Math.min(1, u + 0.16)), d = di * (0.9 + 0.5 * u * (1 - u)); b.rohr("matt", i % 2 ? br : dunkler(br, 0.75), [K(y - d * 0.7, a, 0.0014), K((y + y2) / 2 + d * 0.5, (a + a2) / 2, 0.0026), K(y2 + d * 0.75 * (1 - u), a2, 0.0012)], frau || kind ? 0.0006 : 0.001, 5, 4); }
        if (fein) { /* Nasenloch und Nasenflügel */
          const nb = 0.0074 * z0.nasB; b.kugel("glatt", dunkler(H, 0.5), K(1.6215, PI / 2 - s * 0.1)[0] - 0.0009, 1.6206, s * nb, 0.0044, 0.0017, 0.0032, 8);
          strich(dunkler(H, 0.6), K, [[1.6375, 0.2], [1.6325, 0.245], [1.6255, 0.24], [1.6215, 0.195]].map(([y, w]) => [y, PI / 2 - s * w * (0.6 + 0.4 * z0.nasB)]), kind ? 0.0006 : 0.0009, 0.0004, "haut");
        }
      });
      /* Mund: zwei Lippen mit Amorbogen, beim Lachen mit Zähnen */
      const mx = (z, y, off) => { const a = Math.acos(klemm(z / 0.066, -1, 1)); return K(y, a > 0 ? a : PI / 2, off); }, lae = o.lachen ?? z0.lachen, lp = frau && !kind ? misch(H, "#c22f3e", 0.6) : misch(H, "#b5443c", kind ? 0.36 : 0.38), mb = (kind ? 0.0185 : 0.0222) * z0.mund * (0.94 + 0.12 * lae);
      const my = t => 1.5985 + lae * 0.0078 * Math.abs(t) ** 1.8 - 0.0006 * glocke(t, 0.2), offen = lae > 0.85 && !o.bart ? (t => 0.0088 * (1 - Math.abs(t) ** 2.2)) : () => 0, vo = (frau && !kind ? 1.15 : 0.9) * z0.lippe;
      if (fein) {
        const TT = Array.from({ length: 15 }, (_, i) => i / 7 - 1), lippe = (ob, col, dick) => b.gitter("glatt", col, TT.map(t => [0, 0.35, 0.7, 1].map(v => { const a = Math.abs(t), hh = ob ? 0.0062 * vo * (1 - a ** 1.7) * (1 - 0.24 * glocke(t, 0.17)) + 0.0004 : -0.0076 * vo * (1 - a ** 2.3) - 0.0004; return mx(t * mb, my(t) - (ob ? 0 : offen(t)) + hh * v, 0.0004 + dick * Math.sin(Math.PI * (0.12 + 0.8 * v)) * (1 - a ** 2)); })));
        lippe(1, lp, 0.0026); lippe(0, misch(lp, "#ffffff", 0.14), 0.0036);
        if (lae > 0.85 && !o.bart) { b.gitter("glatt", "#4a1a1c", TT.map(t => [0, 0.5, 1].map(v => mx(t * mb * 0.98, my(t) - offen(t) * v, -0.0012)))); b.gitter("glatt", "#fffdf6", TT.map(t => [0, 1].map(v => mx(t * mb * 0.86, my(t) + 0.0004 - offen(t) * 0.62 * v, 0.0004)))); }
        const linie = "#" + new T.Color(lp).lerp(new T.Color("#2a0f10"), 0.72).getHexString();
        b.rohr("matt", linie, TT.map(t => mx(t * mb * 1.04, my(t), 0.0022 - 0.0012 * t * t)), 0.0011, 18, 5);
        [-1, 1].forEach(s => { strich(dunkler(H, 0.62), K, [[my(1) + 0.0028, 0.355], [my(1) + 0.0002, 0.385], [my(1) - 0.0024, 0.38]].map(([y, w]) => [y, PI / 2 - s * w * z0.mund]), 0.0009, 0.0002, "haut"); });
        strich(dunkler(H, 0.74), K, [[1.5835, PI / 2 - 0.12], [1.5822, PI / 2], [1.5835, PI / 2 + 0.12]], 0.0008, 0.0002, "haut");
        if (!jung) [-1, 1].forEach(s => strich(HD, K, [[1.628, 0.33], [1.615, 0.43], [1.604, 0.47]].map(([y, w]) => [y, PI / 2 - s * w]), o.alt ? 0.0013 : 0.0004, 0, "haut"));
        if (o.alt) { [1.718, 1.728, 1.737].forEach((y, i) => strich(HD, K, [[y - 0.001, PI / 2 - 0.5 + i * 0.1], [y + 0.002, PI / 2 - 0.15], [y + 0.0012, PI / 2 + 0.15], [y - 0.001, PI / 2 + 0.45 - i * 0.05]], 0.0009, 0, "haut")); b.beide(s => [[1.676, 0.007], [1.667, 0], [1.659, -0.007]].forEach(([y, d]) => strich(HD, K, [[y, PI / 2 - s * 0.95], [y + d, PI / 2 - s * 1.14]], 0.0009, 0, "haut"))); }
        /* Sommersprossen */
        if (o.sommer || (z0.sommer && !o.bart && !o.alt && new T.Color(H).getHSL({}).l > 0.55)) { const r = AV.zufall(21); for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, y = 1.638 + (r() - 0.5) * 0.026, a = PI / 2 - s * (0.12 + r() * 0.62), q0 = K(y, a, 0.0003); b.kugel("haut", misch(H, "#a8552f", 0.55), q0[0], q0[1], q0[2], 0.0008, 0.0011, 0.0011, 5); } }
      } else { b.rohr("glatt", dunkler(lp, 0.8), [-1, 0, 1].map(t => mx(t * mb, 1.598 + 0.004 * t * t, 0.001)), 0.0026, 6, 4); }
      /* Bart */
      if (o.bart === "voll" || o.bart === "schnauz") {
        const sb = []; for (let i = 0; i <= 16; i++) { const t = i / 8 - 1, a = Math.abs(t); sb.push([0, 0.5, 1].map(v => mx(t * 0.031, 1.6165 - 0.0125 * a ** 1.6 - v * (0.0135 * (1 - a ** 2.4) + 0.001) * (1 - 0.35 * glocke(t, 0.1)), 0.001 + 0.0065 * Math.sin(Math.PI * (0.15 + 0.7 * v)) * (1 - a ** 3)))); } b.gitter("matt", h, sb);
        if (fein) for (let i = 0; i < 18; i++) { const t = (i + 0.5) / 9 - 1, s = Math.sign(t), a = Math.abs(t); b.rohr("matt", i % 3 ? hD : hH, [mx(t * 0.022, 1.6155 - 0.006 * a, 0.0068), mx(t * 0.027, 1.6095 - 0.009 * a, 0.0085), mx(t * 0.031 + s * 0.001, 1.604 - 0.011 * a, 0.004)], 0.0009, 5, 4); }
      }
      if (o.bart === "voll") {
        const Rb = [], nb = fein ? 34 : 12, rf = fein ? 9 : 6, BK = (t, v, off) => { const a = PI / 2 + t * 1.75, at = Math.abs(t), ob = at < 0.3 ? 1.5865 : 1.5865 + (1.672 - 1.5865) * weich(0.3, 0.95, at), un = 1.517 + at * at * 0.05; const q0 = K(Math.max(1.523, un + (ob - un) * v), a, off); if (v < 0.35) { q0[1] -= 0.012 * (1 - v / 0.35) * (1 - at); } return q0; };
        for (let i = 0; i <= rf; i++) Rb.push(Array.from({ length: nb + 1 }, (_, j) => { const t = (j / nb) * 2 - 1; return BK(t, i / rf, (i === rf || i === 0 ? 0.001 : 0.0095) + (fein ? 0.002 * Math.sin(j * 1.9 + i * 0.8) : 0)); }));
        b.gitter("matt", (X, Y, Z) => { const t = Math.sin(Math.atan2(Z, X) * 23 + Y * 60); return t > 0.5 ? hH : t < -0.6 ? hD : h; }, Rb);
        if (fein) { const r = AV.zufall(13); for (let i = 0; i < 46; i++) { const t = (r() - 0.5) * 1.8, v = 0.25 + r() * 0.6, d = (r() - 0.5) * 0.05; b.rohr("matt", i % 3 ? hD : hH, [BK(t, v, 0.0108), BK(t + d, v - 0.12, 0.0128), BK(t + d * 1.6, Math.max(0.02, v - 0.24), 0.0105)], 0.0009, 5, 3); } }
      }
    }
    if (o.brille && mittel && !maske) {
      const bf = typeof o.brille === "string" ? o.brille : "#26221f";
      b.beide(s => { b.bei(0.1, 1.667, s * 0.0325, 0, PI / 2 + s * 0.12, 0, [1, 0.86, 1], () => b.ring("matt", bf, 0, 0, 0, 0.0215, 0.0023, PI * 2, 0, 22, 5)); b.rohr("matt", bf, [[0.094, 1.672, s * 0.054], [0.06, 1.674, s * 0.0745], [0.0, 1.674, s * 0.082], [-0.018, 1.664, s * 0.083]], 0.0019, 10, 4); });
      b.rohr("matt", bf, [[0.103, 1.67, -0.0115], [0.108, 1.674, 0], [0.103, 1.67, 0.0115]], 0.002, 6, 4);
    }

    /* ---------- Haare, Helme, Hüte ---------- */
    const deckel = o.muetze || o.hut || o.kappe || o.bauhelm || o.helm === "velo";
    if (!maske) {
      const st = o.frisur || (o.lang ? "lang" : o.zopf ? "zopf" : "kurz"), n = [10, 18, 44][q], m = [3, 5, 12][q], lg = st === "lang" || st === "bob" || st === "zopf" || st === "dutt";
      /* Haaransatz je Winkel (0 = vorn, PI = hinten) */
      const ansatz = w => (w < 1.25 ? z0.ansatz : 0) + (w < 0.55 ? 1.744 - 0.012 * glocke(w, 0.2) * (st === "seite" ? 0 : lg ? 0.3 : 0.7) : w < 1.25 ? 1.744 - (1.744 - 1.69) * weich(0.55, 1.25, w) : w < 1.75 ? (lg ? 1.68 : 1.688) : 1.688 - (1.688 - (kind ? 1.6 : 1.582)) * weich(1.75, 2.35, w)) - (lg && w < 1.25 ? 0.006 : 0);
      const dicke = st === "locken" ? 0.022 : st === "glatze" ? 0.006 : lg ? 0.0175 : frau || kind ? 0.016 : 0.0135, haarK = kopfForm({ frau, kind, zug: o.zug });
      const farbe = (X, Y, Z) => { const t = Math.sin(Math.atan2(Z, X) * 19 + Y * 40); return t > 0.55 ? hH : t < -0.5 ? hD : h; };
      const oben = st === "glatze" ? 1.715 : deckel ? 1.76 : 1.7945, Rh = [];
      for (let i = 0; i <= m; i++) Rh.push(Array.from({ length: n + 1 }, (_, j) => {
        const a = PI / 2 + (j / n) * PI * 2, w = Math.min((j / n) * 2, 2 - (j / n) * 2) * PI, yl = ansatz(w); if (st === "glatze" && w < 1.05) return haarK(1.7, a, -0.006, 1);
        const t = i / m, y = yl + (Math.max(oben, yl + 0.01) - yl) * (1 - (1 - t) ** 1.35), sch = st === "seite" ? 0.007 * weich(0.2, 1, Math.sin(a * 1 - 0.9)) * weich(1.72, 1.77, y) : 0;
        const off = i === 0 ? 0.0015 : dicke * (0.72 + 0.28 * Math.sin(t * PI)) + sch + (q ? 0.0021 * Math.sin(j * (n > 30 ? 2.3 : 1.7) + t * 5) * (1 - t * 0.7) : 0), p = haarK(Math.min(y, 1.7935), a, off, 1); p[1] += deckel ? 0 : off * weich(1.7, 1.79, y) * 1.05 + (st === "glatze" ? 0 : 0.01 * weich(1.73, 1.794, y)); return p;
      }));
      if (!deckel && st !== "glatze") Rh.push(Array.from({ length: n + 1 }, () => [-0.012, 1.8075 + dicke * 1.3, 0]));
      b.gitter("matt", q ? farbe : h, Rh, null, true);
      if (mittel) {
        if (fein && !deckel && st !== "locken") { const r = AV.zufall(31), N = st === "glatze" ? 14 : 34; for (let i = 0; i < N; i++) { const w = ((i + r() * 0.7) / N) * PI * 2, w0 = Math.min(w, PI * 2 - w); if (st === "glatze" && w0 < 1.2) continue; const a = PI / 2 + w, yl = ansatz(w0) + 0.001, yo = st === "glatze" ? 1.712 : 1.788, dr = (r() - 0.5) * 0.25 + (st === "seite" ? 0.35 : 0.1), f = 0.25 + r() * 0.5, L = [0, 0.33, 0.66, 1].map(t => { const u = f * (1 - t) , y = yl + (yo - yl) * (1 - t) * (1 - u * 0.25), q0 = haarK(Math.min(1.792, y), a + dr * (1 - t), dicke * (t === 1 ? 0.35 : 1.06) + 0.0012, 1); q0[1] += dicke * weich(1.7, 1.79, y) * 1.05 + (st === "glatze" ? 0 : 0.01 * weich(1.73, 1.794, y)); return q0; }); b.rohr("matt", i % 3 ? misch(h, hD, 0.6) : hH, L, 0.0007 + r() * 0.0006, 9, 4); } }
        /* Fransen und Scheitel */
        if (!deckel && st !== "glatze" && (kind || st === "seite") && st !== "locken" && fein) for (let i = 0; i < 9; i++) { const t = i / 8, s = st === "seite" ? 1 : i < 3 ? -1 : 1, a0 = PI / 2 + (st === "seite" ? 0.55 : 0.12) - t * 0.25, a1 = PI / 2 - s * (0.05 + t * 0.75); b.rohr("matt", i % 3 === 1 ? hH : i % 3 ? h : hD, [haarK(1.783, a0, 0.0165, 1), haarK(1.762, (a0 + a1) / 2, 0.0165, 1), haarK(1.735 - t * 0.012, a1, 0.0065, 1)], 0.0055, 8, 5); }
        if (!deckel && !frau && !kind && st === "kurz" && fein) for (let i = 0; i < 11; i++) { const a = PI / 2 + (i / 10 - 0.5) * 1.5; b.rohr("matt", i % 2 ? h : hD, [haarK(1.772, a + 0.12, 0.013, 1), haarK(1.756, a + 0.03, 0.0155, 1), haarK(1.7445, a - 0.05, 0.0045, 1)], 0.0052, 6, 5); }
        /* lange Haare fallen über Nacken und Schultern */
        if (st === "lang" || st === "bob") {
          const u = st === "lang" ? (o.haarlang || 1.33) : 1.535, nn = fein ? 34 : 14, RR = [], ma = fein ? 12 : 5;
          for (let i = 0; i <= ma; i++) RR.push(Array.from({ length: nn + 1 }, (_, j) => { const t = i / ma, s = (j / nn) * 2 - 1, a = -PI / 2 + s * (st === "bob" ? 2.12 : 2.0), y = 1.715 + (u + 0.035 * s * s - 1.715) * t, w = 0.0016 * Math.sin(j * 2.1) + 0.003 * Math.sin(t * 9 + j * 0.4) * t; const p = haarK(Math.max(1.63, y), a, 0.013 + w + 0.006 * Math.sin(t * PI), 1); const v = weich(1.63, 1.45, y); p[1] = y; p[0] += -0.004 * v - 0.035 * v * (st === "lang" ? 1 : 0.2) * weich(-0.2, 1, -Math.sin(a)); p[2] *= 1 + 0.12 * v * (st === "lang" ? 1 : 0.5) - (i === ma ? 0.05 : 0); return p; }));
          gelenk((x, y) => paar(2, 1, 0.85 * (1 - weich(1.36, 1.56, y))), () => b.gitter("matt", farbe, RR));
        }
        if (st === "zopf") { gelenk((x, y) => paar(2, 1, 0.5 * (1 - weich(1.38, 1.6, y))), () => { b.huelle("matt", h, [[1.36, -0.165, 0, 0.006, 0.006], [1.42, -0.17, 0, 0.021, 0.02], [1.52, -0.17, 0, 0.032, 0.029], [1.62, -0.158, 0, 0.032, 0.029], [1.69, -0.128, 0, 0.018, 0.018]], "y", 2, 14); if (fein) for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; b.rohr("matt", i % 2 ? hD : hH, [[-0.13 + Math.cos(a) * 0.016, 1.69, Math.sin(a) * 0.016], [-0.162 + Math.cos(a) * 0.031, 1.6, Math.sin(a) * 0.028], [-0.17 + Math.cos(a) * 0.029, 1.48, Math.sin(a) * 0.026], [-0.166, 1.37, 0]], 0.0035, 10, 4); } }); b.ring("matt", o.gummi || "#d8432f", 0, 0, 0, 0.001, 0.001, 0.1, 0, 3, 3); b.kugel("matt", o.gummi || "#d8432f", -0.127, 1.69, 0, 0.012, 0.021, 0.021, 10); }
        if (st === "dutt") { b.kugel("matt", h, -0.105, 1.775, 0, 0.034, 0.032, 0.036, 14); if (fein) for (let i = 0; i < 4; i++) b.bei(-0.105, 1.775, 0, i * 0.8, 0.4, 0.5, 1, () => b.ring("matt", i % 2 ? hD : hH, 0, 0, 0, 0.0335, 0.003, PI * 2, 0, 16, 4)); }
        if (st === "locken" && !deckel) { const r = AV.zufall(7), z = fein ? 70 : 26; for (let i = 0; i < z; i++) { const w = r() * PI, sg = r() < 0.5 ? -1 : 1, yl = ansatz(w), y = yl + 0.008 + (1.79 - yl) * Math.sqrt(r()), p = haarK(Math.min(1.79, y), PI / 2 + sg * w, 0.02, 1), g = 0.011 + r() * 0.007; b.kugel("matt", [h, hD, hH][i % 3], p[0], p[1] + 0.012 * weich(1.72, 1.79, y), p[2], g, g, g, fein ? 8 : 6); } for (let i = 0; i < z / 4; i++) { const a = r() * 6.3, d = Math.sqrt(r()) * 0.05; b.kugel("matt", [h, hD, hH][i % 3], -0.012 + Math.cos(a) * d, 1.822 - d * 0.35, Math.sin(a) * d, 0.015, 0.014, 0.015, fein ? 8 : 6); } }
      }
      if (o.helm === "velo") {
        b.huelle("lack", o.helmfarbe || "#f2f2ee", [[1.712, -0.005, 0, 0.13, 0.1], [1.745, -0.008, 0, 0.133, 0.103], [1.79, -0.015, 0, 0.113, 0.09], [1.828, -0.02, 0, 0.064, 0.052]], "y", 2, 22);
        if (mittel) { [-0.05, 0, 0.05].forEach(z => b.rohr("matt", "#23262b", [[0.116, 1.758, z], [0.06, 1.821, z * 0.9], [-0.02, 1.835, z * 0.8], [-0.105, 1.79, z * 0.9]], 0.009, 12, 5)); b.beide(s => { b.rohr("matt", "#222", [[0.04, 1.72, s * 0.09], [0.012, 1.63, s * 0.084], [0.03, 1.55, s * 0.05], [0.045, 1.518, 0]], 0.0045, 12, 4); b.rohr("matt", "#222", [[-0.06, 1.72, s * 0.09], [-0.02, 1.66, s * 0.09], [0.012, 1.63, s * 0.084]], 0.004, 8, 4); }); b.huelle("matt", "#23262b", [[1.716, 0.115, 0, 0.03, 0.075], [1.724, 0.115, 0, 0.034, 0.078]], "y", 2.4, 14); }
      }
      if (o.muetze) {
        b.huelle("matt", o.muetze, [[1.705, -0.008, 0, 0.112, 0.092], [1.74, -0.008, 0, 0.114, 0.094], [1.79, -0.013, 0, 0.094, 0.079], [1.826, -0.018, 0, 0.044, 0.038], [1.834, -0.018, 0, 0.012, 0.012]], "y", 2, 26);
        if (mittel) { b.huelle("matt", dunkler(o.muetze, 0.85), [[1.7, -0.008, 0, 0.113, 0.093], [1.704, -0.008, 0, 0.119, 0.099], [1.736, -0.008, 0, 0.12, 0.1], [1.74, -0.008, 0, 0.113, 0.093]], "y", 2, 26); if (fein) for (let i = 0; i < 26; i++) { const a = (i / 26) * PI * 2; b.rohr("matt", dunkler(o.muetze, 0.65), [[-0.008 + Math.sin(a) * 0.1205, 1.706, Math.cos(a) * 0.1005], [-0.008 + Math.sin(a) * 0.1205, 1.734, Math.cos(a) * 0.1005]], 0.0014, 2, 3); } const r = AV.zufall(3); for (let i = 0; i < (fein ? 16 : 1); i++) b.kugel("matt", i % 3 ? "#ffffff" : "#e6e2da", -0.018 + (r() - 0.5) * 0.026, 1.852 + (r() - 0.5) * 0.022, (r() - 0.5) * 0.028, fein ? 0.015 : 0.028, fein ? 0.015 : 0.026, fein ? 0.015 : 0.028, 8); }
      }
      if (o.kappe) { /* Schirmmütze: hoch und steif bei Uniformen, sonst weich */
        const kf = o.kappe, uni = o.uniform; b.huelle("matt", kf, uni ? [[1.725, -0.006, 0, 0.111, 0.092], [1.765, -0.006, 0, 0.113, 0.094], [1.8, -0.004, 0, 0.135, 0.118], [1.822, -0.006, 0, 0.13, 0.112], [1.832, -0.008, 0, 0.09, 0.08], [1.834, -0.008, 0, 0.01, 0.01]] : [[1.72, -0.008, 0, 0.111, 0.092], [1.76, -0.01, 0, 0.11, 0.091], [1.8, -0.014, 0, 0.088, 0.075], [1.825, -0.017, 0, 0.045, 0.04], [1.832, -0.017, 0, 0.01, 0.01]], "y", 2, 26);
        b.gitter(uni ? "lack" : "matt", uni ? "#17181c" : dunkler(kf, 0.85), [0, 0.5, 1].map(t => Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - 0.5) * 2.1; return [-0.004 + Math.cos(a) * (0.11 + t * (uni ? 0.045 : 0.07)), (uni ? 1.733 : 1.73) - t * t * (uni ? 0.022 : 0.01) - 0.012 * t * Math.abs(a), Math.sin(a) * (0.092 + t * 0.012)]; })));
        if (uni && mittel) { b.huelle("matt", o.band || "#17181c", [[1.728, -0.006, 0, 0.112, 0.093], [1.73, -0.006, 0, 0.1145, 0.0955], [1.758, -0.006, 0, 0.1155, 0.0965], [1.76, -0.006, 0, 0.113, 0.094]], "y", 2, 26); b.kugel("metall", "#e5c55a", 0.116, 1.778, 0, 0.006, 0.014, 0.014, 10); }
        else if (fein) { b.kugel("matt", dunkler(kf, 0.7), -0.017, 1.833, 0, 0.009, 0.005, 0.009, 8); for (let i = 0; i < 5; i++) { const a = i * 1.257; b.rohr("matt", dunkler(kf, 0.6), [[-0.017, 1.832, 0], [-0.014 + Math.cos(a) * 0.089, 1.8, Math.sin(a) * 0.076], [-0.009 + Math.cos(a) * 0.112, 1.74, Math.sin(a) * 0.093]], 0.0014, 6, 3); } }
      }
      if (o.bauhelm) { const hf = o.bauhelm; b.huelle("lack", hf, [[1.728, -0.006, 0, 0.128, 0.108], [1.735, -0.006, 0, 0.126, 0.106], [1.78, -0.008, 0, 0.115, 0.098], [1.825, -0.01, 0, 0.082, 0.072], [1.846, -0.01, 0, 0.035, 0.032], [1.849, -0.01, 0, 0.008, 0.008]], "y", 2, 26); b.gitter("lack", hf, [0, 1].map(t => Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - 0.5) * 2.3; return [-0.006 + Math.cos(a) * (0.12 + t * 0.045), 1.732 - t * 0.012, Math.sin(a) * (0.104 + t * 0.012)]; }))); if (mittel) [-0.03, 0, 0.03].forEach(z => b.rohr("lack", dunkler(hf, 0.86), [[0.098, 1.795, z], [0.03, 1.852, z * 0.9], [-0.06, 1.845, z * 0.9], [-0.118, 1.78, z]], 0.006, 12, 4)); }
      if (o.hut) {
        const hu = o.hut; b.gitter("matt", hu, [0, 0.35, 0.7, 1].map(t => Array.from({ length: 29 }, (_, j) => { const a = (j / 28) * PI * 2, r = 0.095 + t * 0.075; return [Math.sin(a) * r * 1.06, 1.742 + 0.014 * t * t * (1 - 1.6 * Math.sin(a) ** 2), Math.cos(a) * r * 0.95]; })), null, true);
        b.huelle("matt", hu, [[1.738, 0, 0, 0.11, 0.093], [1.79, 0, 0, 0.103, 0.086], [1.835, 0, 0, 0.09, 0.07], [1.85, 0, 0, 0.07, 0.045], [1.843, 0, 0, 0.04, 0.016]], "y", 2.1, 24); if (mittel) b.huelle("matt", dunkler(hu, 0.45), [[1.744, 0, 0, 0.11, 0.0925], [1.746, 0, 0, 0.1125, 0.095], [1.768, 0, 0, 0.1095, 0.092], [1.77, 0, 0, 0.105, 0.088]], "y", 2.1, 24);
      }
    } else {
      const hc = o.helmfarbe || "#d8322a";
      b.huelle("lack", hc, [[1.52, 0.01, 0, 0.1, 0.09], [1.56, 0.015, 0, 0.135, 0.112], [1.64, 0.008, 0, 0.144, 0.123], [1.73, 0, 0, 0.14, 0.121], [1.785, -0.01, 0, 0.104, 0.09], [1.814, -0.012, 0, 0.048, 0.042]], "y", 2.1, 28);
      b.flaeche("lack", "#11161d", (u, w) => { const a = (u - 0.5) * 2.7, y = 1.62 + w * (0.1 - 0.03 * (2 * u - 1) ** 4); return [0.006 + Math.cos(a) * 0.1475, y, Math.sin(a) * 0.1275]; }, 14, 3);
      if (mittel) { b.rohr("matt", "#111", Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - 0.5) * 2.1; return [0.008 + Math.cos(a) * 0.149, 1.62, Math.sin(a) * 0.129]; }), 0.006, 14, 4); b.beide(s => b.zyl("metall", "#8c9298", [0.045, 1.665, s * 0.118], [0.045, 1.665, s * 0.131], 0.016, 0.014, 14)); [-0.022, 0.022].forEach(z => b.kiste("matt", "#15181c", 0.142, 1.572, z, 0.02, 0.012, 0.03, 0.004)); if (fein) b.rohr("lack", misch(hc, hc === "#23262b" ? "#ffffff" : "#d8322a", 0.75), [[0.09, 1.785, 0], [0, 1.818, 0], [-0.1, 1.785, 0], [-0.142, 1.7, 0], [-0.13, 1.6, 0]], 0.006, 18, 5); }
    }
    return b;
  };

  /* Gleiche Angaben ergeben gleiche Leute: jede Figur wird nur einmal gerechnet. Die Teile werden danach nur noch gelesen */
  const schon = new Map(), einmal = (o, qs) => { const l = { ...o }; delete l.stufen; delete l.q; delete l.nurBau; delete l.gross; if (Object.values(l).some(x => typeof x === "function")) return qs.map(q => baue(o, q)); const s = JSON.stringify(l) + (o.gross && o.gross < 0.85 ? "k" + o.gross : ""); return qs.map(q => { const k = q + s; if (!schon.has(k)) { const b = baue(o, q); schon.set(k, [b, o.zug]); } const [b, zug] = schon.get(k); if (!o.zug && zug) o.zug = zug; return b; }); };
  /* In den grossen Levels kommt die feinste Stufe der Fussgänger erst nach dem Start dazu (AV.spaeter), bis dahin gilt die mittlere */
  const spaeter = o => !!(AV.spaeter && o.stufen);
  AV.person = function (o = {}) {
    if (o.gross && o.gross < 0.85) o = Object.assign({ kind: 1 }, o);
    /* Fussgänger haben drei Genauigkeiten: von nahem jedes Lid und jeder Schnürsenkel, von weitem nur die Form */
    const qs = o.stufen ? [2, 1, 0] : [o.q ?? 2], bs = ((o = Object.assign({}, o)), einmal(o, spaeter(o) ? qs.slice(1) : qs)); const fein = spaeter(o); if (fein) bs.unshift(bs[0]);
    const B = ORT.map(() => new T.Bone());
    ORT.forEach((p, i) => { const e = ELTER[i], q = e < 0 ? [0, 0, 0] : ORT[e]; B[i].position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (e >= 0) B[e].add(B[i]); });
    const g = new T.Group(); g.add(B[0]); g.updateMatrixWorld(true);
    const sk = new T.Skeleton(B), kugel = new T.Sphere(new T.Vector3(0, 0.95, 0), 1.7);
    let ziel = g; if (o.stufen) { ziel = new T.LOD(); g.add(ziel); }
    /* Eingebaute Mitfahrer brauchen kein eigenes Netz: es entsteht erst beim ersten Zeichnen im Baum */
    bs.forEach((b, i) => {
      if (o.nurBau) return;
      const geo = b.giessen(true), m = new T.SkinnedMesh(geo, M.misch); if (fein && !i) AV.spaeter.push(() => { const f = einmal(o, [2])[0], n = f.giessen(true); n.boundingSphere = kugel; geo.dispose(); m.geometry = n; g.userData.bau = f; return n; }); m.bind(sk, new T.Matrix4()); m.castShadow = true; geo.boundingSphere = kugel; m.boundingSphere = kugel;
      if (o.stufen) ziel.addLevel(m, [0, 9, 30][i] * AV.QU.fern); else g.add(m);
    });
    { const z = o.helm === "motorrad" ? { tiefe: 1, lang: 1, breit: 1 } : o.zug; if (o.kind) B[2].scale.set(1.3 * z.tiefe, 1.14 * z.lang, 1.33 * z.breit); else B[2].scale.set(1.07 * z.tiefe, 1.03 * z.lang, 1.07 * z.breit); } if (o.kind) B[2].position.y -= 0.03;
    g.userData = { B, sk, bau: bs[0] };
    if (o.gross) g.scale.setScalar(o.gross);
    return g;
  };

  /* Zwanzig verschiedene Leute für Fahrgäste und Passanten ohne eigene Angaben */
  const VIEL = [["#f0c5a3", "#c9a05a", "lang", 1], ["#9c6a48", "#1d1410", "kurz", 0, { bart: "stoppeln" }], ["#e8b48f", "#d9d9d9", "dutt", 1, { alt: 1, brille: "#8a3b34" }], ["#d79a72", "#3a2618", "seite", 0, { oben: "hemd" }], ["#6f4a34", "#17110d", "locken", 1, { ohrring: 1 }], ["#f0c9ac", "#a8492a", "kurz", 0, { bart: "voll", sommer: 1 }], ["#e2ab84", "#6b3f22", "bob", 1, { brille: 1 }], ["#e8b48f", "#a8a8a8", "glatze", 0, { alt: 1, bart: "schnauz", bauch: 0.03 }], ["#5a3826", "#140e0b", "kurz", 0, { oben: "pulli" }], ["#f3cdb0", "#e2b85a", "zopf", 1, { oben: "pulli" }], ["#d79a72", "#26190f", "lang", 1, { oben: "hemd" }], ["#e8b48f", "#5b4636", "glatze", 0, { brille: 1, bart: "stoppeln" }], ["#a86c46", "#2b1c14", "dutt", 1, { ohrring: 1 }], ["#f0c5a3", "#8a5a34", "locken", 0, { oben: "shirt", kurz: 1 }], ["#e2ab84", "#1f1712", "bob", 1], ["#c68a62", "#2b1c14", "seite", 0, { bart: "schnauz" }], ["#f0c9ac", "#bdbdbd", "bob", 1, { alt: 1, brille: 1 }], ["#e8b48f", "#c98a3f", "seite", 0], ["#6f4a34", "#17110d", "zopf", 1], ["#d9a27c", "#4a2f1f", "kurz", 0, { bart: "voll", brille: 1 }]];
  AV.vielfalt = i => { const [haut, haar, frisur, frau, mehr] = VIEL[((i * 7) % 20 + 20) % 20]; return Object.assign({ haut, haar, frisur, frau, lang: 0 }, mehr); };

  /* Gehen: t = zurückgelegter Weg in Metern */
  AV.gehen = (p, weg, tempo = 1) => {
    const B = p.userData.B, a = (weg / 0.72) * PI, w = klemm(tempo), S = Math.sin(a), C = Math.cos(a);
    B[0].position.y = HUEFTE - 0.02 * w + Math.abs(C) * 0.024 * w; B[0].position.z = C * 0.012 * w;
    B[0].rotation.set(C * 0.03 * w, S * 0.09 * w, 0);
    B[1].rotation.set(-C * 0.035 * w, -S * 0.17 * w, -0.035 * w);
    B[2].rotation.set(0, S * 0.08 * w, 0.035 * w);
    [[7, 1, 11], [9, -1, 12]].forEach(([k, s, f]) => {
      const hu = s * S * 0.47 * w + 0.06 * w, kn = -(0.07 + 0.92 * Math.max(0, Math.sin(a + (s > 0 ? 0 : PI) + PI / 2 - 0.35)) ** 1.5) * w;
      B[k].rotation.set(-C * 0.03 * w, 0, hu); B[k + 1].rotation.z = kn; B[f].rotation.z = -(hu + kn) * 0.62;
    });
    [[3, -1], [5, 1]].forEach(([k, s]) => { B[k].rotation.set(s * -0.06, 0, s * S * 0.4 * w - 0.03); B[k + 1].rotation.z = 0.16 + 0.24 * w + Math.max(0, s * S) * 0.28 * w; });
  };
  /* Zwei-Glieder-Gelenk: Ziel (dx, dy) relativ zur Hüfte/Schulter */
  const zwei = (dx, dy, l1, l2, vor) => {
    const d = Math.min(l1 + l2 - 0.002, Math.max(0.05, Math.hypot(dx, dy))), phi = Math.atan2(dx, -dy),
      a = Math.acos(klemm((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), c = Math.acos(klemm((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1));
    return vor ? [phi + a, -(PI - c)] : [phi - a, PI - c];
  };
  /* Sitzhaltung: Hüfte an (hx, hy), Neigung nach vorn, Ziele für Hände und Füsse in Fahrzeug-Koordinaten */
  AV.sitzen = (p, { hx, hy, neig = 0.1, hand, handL, handR, fussL, fussR, breit = 0, knieBreit = 0, blick = 0 }) => {
    const B = p.userData.B, gr = p.scale.x || 1; if (gr !== 1) { const t = a => a && a.map(x => x / gr); hx /= gr; hy /= gr; hand = t(hand); handL = t(handL); handR = t(handR); fussL = t(fussL); fussR = t(fussR); }
    p.position.x = 0;
    B[0].position.set(hx, hy, 0); B[0].rotation.set(0, 0, 0); B[1].rotation.set(0, 0, -neig); B[2].rotation.set(0, blick, neig * 0.85);
    const c = Math.cos(neig), s = Math.sin(neig), sy = SCHULTER - 1.0, sx = hx + s * sy, SY = hy + (1.0 - HUEFTE) + c * sy;
    [[3, -1, handL || hand], [5, 1, handR || hand]].forEach(([k, seite, z]) => {
      if (!z) return;
      const dx = z[0] - sx, dy = z[1] - SY, a = zwei(dx * c - dy * s, dx * s + dy * c, SCHULTER - ELLB, 0.31, false);
      B[k].rotation.set(-seite * breit, 0, a[0]); B[k + 1].rotation.set(0, 0, a[1]);
    });
    [[7, -1, fussL, 11], [9, 1, fussR, 12]].forEach(([k, seite, z, f]) => {
      const a = zwei(z[0] - hx, z[1] + 0.07 - (hy - 0.03), HUEFTE - 0.03 - KNIE, KNIE - 0.07, true);
      B[k].rotation.set(-seite * knieBreit, 0, a[0]); B[k + 1].rotation.z = a[1]; B[f].rotation.z = klemm(-(a[0] + a[1]), -0.6, 0.6);
    });
  };
  /* Eine Person in ihrer Haltung fest in ein Fahrzeug einbauen (Fahrgäste kosten so keinen Zeichenaufruf) */
  AV.einbauen = (b, p, x, y, z, ry = 0) => {
    p.updateMatrixWorld(true);
    const { sk, bau } = p.userData, mats = sk.bones.map((k, i) => new T.Matrix4().multiplyMatrices(k.matrixWorld, sk.boneInverses[i])), v = new T.Vector3(), w = new T.Vector3(), a = new T.Vector3(), alt = b.gelenk; b.gelenk = null;
    b.bei(x, y, z, 0, ry, 0, 1, () => {
      Object.keys(bau.t).forEach(k => {
        const t = bau.t[k], P = [], N = [];
        for (let i = 0; i < t.k.length; i++) {
          const [k1, k2, g] = AV.gelenkTeile(t.k[i]);
          a.fromArray(t.p, i * 3); v.copy(a).applyMatrix4(mats[k1]); if (g) v.lerp(w.copy(a).applyMatrix4(mats[k2]), g); P.push(v.x, v.y, v.z);
          a.fromArray(t.n, i * 3); v.copy(a).transformDirection(mats[k1]); if (g) v.lerp(w.copy(a).transformDirection(mats[k2]), g).normalize(); N.push(v.x, v.y, v.z);
        }
        const g = new T.BufferGeometry(), c = new T.Color();
        g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setIndex(t.i);
        b.roh(g, k, (X, Y, Z, i) => c.setRGB(t.c[i * 3], t.c[i * 3 + 1], t.c[i * 3 + 2]));
      });
    });
    b.gelenk = alt;
  };
})();
