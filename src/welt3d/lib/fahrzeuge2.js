/* Übrige Strassenfahrzeuge: Pizza-Roller, Polizei, Ambulanz, Feuerwehr, Neunplätzer, Kleinbus, Gelenkbus, Lastwagen.
   Dazu der «Wagenkasten», aus dem auch Tram und Zug (schiene.js) entstehen. */
(function () {
  const T = THREE, { Bau, dunkler, klemm, misch } = AV, PI = Math.PI, H = PI / 2, { schild, linse, uhr, navi, motoRad, led } = AV.teile;
  const HAND = '"Segoe Print", "Bradley Hand", Georgia';
  const HAUT = ["#e8b48f", "#d79a72", "#9c6a48", "#6f4a34", "#f0c5a3"], HAAR = ["#2b1c14", "#c9a05a", "#6b4326", "#a8a8a8", "#8c3b1f"], JACKE = ["#c94f3d", "#4a8f6b", "#e0a83c", "#6c5aa6", "#3f7fb8", "#8a5a3c", "#d67a9a"];
  const schrift = (t, farbe, w = 512, h = 96, art = "bold 76px Arial") => AV.leinwand(w, h, x => { x.clearRect(0, 0, w, h); x.fillStyle = farbe; x.font = art; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(t, w / 2, h / 2 + 4, w - 12); });
  const klar = { transparent: true };

  /* ---------- Bausteine ---------- */
  /* Fahrgast auf einem Sitz; f = Höhe des Bodens */
  const gast = (b, q, i, x, f, z, ry = 0, fu = 0) => {
    const p = AV.person({ q: Math.min(q, 1), gross: 0.94, jacke: JACKE[i % 7], haut: HAUT[(i * 3) % 5], haar: HAAR[(i * 2) % 5], lang: i % 2, frau: i % 2, hose: ["#34435c", "#4a4038", "#2b2f36"][i % 3], muetze: i % 5 === 3 ? JACKE[(i + 2) % 7] : 0, ...AV.vielfalt(i) });
    AV.sitzen(p, { hx: 0.075, hy: 1.0, neig: -0.09, hand: [0.4, 1.05], fussL: [0.47 - fu * 0.7, 0.4 + fu], fussR: [0.45 - fu * 0.7, 0.4 + fu], blick: Math.sin(i * 2.7) * 0.6 }); AV.einbauen(b, p, x, f - 0.39, z, ry);
  };
  const stehen = (b, q, i, x, f, z, ry = 0) => { const p = AV.person({ q: Math.min(q, 1), jacke: JACKE[(i + 3) % 7], haut: HAUT[(i * 2) % 5], haar: HAAR[(i * 3) % 5], hose: ["#4a4038", "#34435c"][i % 2], ...AV.vielfalt(i + 9) }); AV.gehen(p, 0, 0); AV.einbauen(b, p, x, f, z, ry); };
  const sitz = (b, q, x, f, z, d = 1, farbe = "#3f7fd0", br = 0.43) => b.bei(x, f - 0.38, z, 0, d > 0 ? 0 : PI, 0, 1, () => {
    b.kiste("matt", "#3a3d42", 0, 0.58, 0, 0.36, 0.4, 0.1); b.kiste("matt", farbe, -0.01, 0.82, 0, 0.38, 0.08, br, 0.03);
    b.bei(-0.2, 1.16, 0, 0, 0, 0.16, 1, () => { b.kiste("matt", "#8f969c", -0.03, 0, 0, 0.05, 0.68, br + 0.01, 0.02); b.kiste("matt", farbe, 0.01, 0, 0, 0.06, 0.62, br - 0.03, 0.025); if (q === 2) b.kiste("matt", "#f4f1e8", 0.045, 0.24, 0, 0.012, 0.13, br * 0.6); });
  });
  const lenkrad = (b, x, y, z, r = 0.2, n = -0.8) => b.bei(x, y, z, 0, 0, n, 1, () => b.bei(0, 0, 0, 0, H, 0, 1, () => { b.ring("matt", "#141517", 0, 0, 0, r, 0.016, PI * 2, 0, 28, 8); b.kugel("matt", "#1d1f22", 0, 0, 0, 0.06, 0.06, 0.03, 10); [0, PI, -H].forEach(a => b.zyl("matt", "#2c2f33", [0, 0, 0], [Math.cos(a) * r, Math.sin(a) * r, 0], 0.014, 0.012, 6)); }));
  /* Fahrersitz mit Armaturen: x = Sitz, f = Boden */
  const fahrerplatz = (b, q, x, f, z, o = {}, breit = 0.9) => {
    b.bei(x, f - 0.23, z, 0, 0, 0, 1, () => { b.kiste("matt", "#2a2c30", 0, 0.5, 0, 0.45, 0.4, 0.45, 0.04); b.kiste("matt", "#454a52", -0.05, 0.745, 0, 0.38, 0.13, 0.5, 0.05); b.bei(-0.22, 1.15, 0, 0, 0, 0.15, 1, () => b.kiste("matt", "#454a52", 0, 0, 0, 0.13, 0.75, 0.5, 0.05)); b.kiste("matt", "#454a52", -0.31, 1.62, 0, 0.09, 0.17, 0.27, 0.04); });
    lenkrad(b, x + 0.55, f + 0.82, z, 0.21, -0.85);
    b.kiste("matt", "#26282c", x + 0.86, f + 0.72, z, 0.36, 0.16, breit, 0.05);
    if (q) b.bei(x + 0.66, f + 0.86, z, 0, 0, 0.35, 1, () => { [-0.13, 0.05].forEach((k, i) => { const m = b.bild(uhr(i), 0, 0, k, 0.16, 0.16, -H, { emissive: 1 }); m.geometry = new T.CircleGeometry(0.075, 22); }); b.bild(navi(), 0, 0.02, 0.3, 0.25, 0.14, -H, { emissive: 1 }); });
    const p = AV.person(Object.assign({ q, gross: 0.92, jacke: "#27466f", hose: "#22293a", haar: "#5b5b5b", kragen: "#f2f2f2" }, o));
    AV.sitzen(p, { hx: 0.045, hy: 0.74, neig: -0.13, hand: [0.5, 0.89], fussL: [o.fuss || 0.55, 0.11 + (o.tritt || 0)], fussR: [o.fuss || 0.6, 0.11 + (o.tritt || 0)], breit: -0.02 }); AV.einbauen(b, p, x - 0.03, f, z);
  };
  const spiegel = (b, x, y, z, s, h = 0.42, arm = 0.2) => { b.rohr("matt", "#17191c", [[x - 0.2, y + h * 0.4, s * (z - 0.03)], [x, y + h * 0.75, s * (z + arm * 0.7)], [x + 0.04, y + h * 0.45, s * (z + arm)]], 0.02, 10, 6); b.kiste("matt", "#17191c", x + 0.05, y, s * (z + arm), 0.1, h, 0.22, 0.045); b.kiste("metall", "#eef5f9", x - 0.004, y, s * (z + arm), 0.006, h * 0.86, 0.17); };
  const wischer = (b, x, y, z, n, h) => b.bei(x, y, z, 0, 0, n, 1, () => { b.bei(0, 0, 0, 1.25, 0, 0, 1, () => { b.zyl("matt", "#17181b", [0, 0, 0], [0, h, 0], 0.011, 0.008, 5); b.kiste("matt", "#17181b", 0.01, h, 0, 0.014, h, 0.018); }); });
  /* Blaulichtbalken quer auf dem Dach */
  const blaubalken = (b, q, x, y, w) => {
    b.kiste("matt", "#2a2d31", x, y + 0.02, 0, 0.3, 0.04, w, 0.01); b.kiste("licht", "#f4f7fa", x, y + 0.085, 0, 0.22, 0.09, w * 0.3, 0.02);
    b.beide(s => { b.kiste("licht", "#2f6fff", x, y + 0.095, s * w * 0.33, 0.27, 0.13, w * 0.32, 0.045); if (q) for (let i = 0; i < 4; i++) b.kiste("licht", "#9cc0ff", x, y + 0.095, s * w * (0.21 + i * 0.08), 0.285, 0.1, 0.012); });
  };
  const blinkkugel = (b, x, y, z, r = 0.09) => { b.zyl("matt", "#2a2d31", [x, y, z], [x, y + 0.04, z], r * 1.1, r * 1.1, 14); b.huelle("licht", "#2f6fff", [[y + 0.04, x, z, r, r], [y + 0.14, x, z, r * 0.95, r * 0.95], [y + 0.2, x, z, r * 0.5, r * 0.5]], "y", 2, 14); };
  /* Faltenbalg zwischen zwei Wagenteilen */
  const balg = (b, q, x0, x1, hw, y0, y1, n = 7) => { const P = [], my = (y0 + y1) / 2, hh = (y1 - y0) / 2; for (let i = 0; i <= n * 2; i++) { const x = misch(x0, x1, i / (n * 2)), k = i % 2 ? 0.93 : 1; P.push(Array.from({ length: 25 }, (_, j) => { const a = (j / 24) * PI * 2, C = Math.cos(a), S = Math.sin(a); return [x, my + Math.sign(S) * Math.abs(S) ** 0.25 * hh * k, Math.sign(C) * Math.abs(C) ** 0.25 * hw * k]; })); } b.gitter("matt", (X, Y, Z) => (Math.hypot((Y - my) / hh, Z / hw) > 1.12 ? "#5b6168" : "#3a3e44"), P); };

  /* ---------- Wagenkasten: Hülle mit Fensterband, Türen, Dach und Innenraum ----------
     K: xf, xr, hw, y0 (unten), yB (Fenster unten), yT (Fenster oben), yK (Dachkante), yD (Dach), eckV/eckH, kV/kH, xinV/xinH(y) */
  const kasten = (b, q, K) => {
    const { xf, xr, hw, y0, yB, yT, yD } = K, yK = K.yK || yT + 0.23, zin = K.zin || (y => 0.04 * klemm((y - yB) / 2)), xV = K.xinV || (() => 0), xH = K.xinH || (() => 0), eV = K.eckV ?? 0.4, eH = K.eckH ?? 0.4, rad = K.rad || [], unten = K.unten, oben = K.oben;
    const ende = (d, y) => (d > 0 ? xf - eV - xV(y) : xr + eH + xH(y));
    const bug = (a, y, d = 1, off = 0) => { const S = Math.sin(a), C = Math.cos(a), k = (d > 0 ? K.kV : K.kH) || 0.42, e = d > 0 ? eV : eH; return [ende(d, y) + d * (e ? Math.max(0, e + off) * Math.abs(C) ** k : off), y, Math.sign(S) * Math.abs(S) ** k * (hw + off - zin(y))]; };
    const kopf = (mat, c, d, a0, a1, ya, yb, off = 0, nv = 4) => b.flaeche(mat, c, (u, w) => bug(misch(a0, a1, u), misch(ya, yb, w), d, off), Math.max(4, b.s((26 * Math.abs(a1 - a0)) / PI + 4)), nv);
    const kl = (x, y) => klemm(x, ende(-1, y), ende(1, y));
    const seite = (s, mat, c, xa, xb, ya, yb, off = 0, nj = 3) => {
      if (xb - xa < 0.01) return; const xs = []; for (let x = xa; x < xb; x += 0.6) xs.push(x); xs.push(xb);
      rad.forEach(([m, , RA]) => { for (let i = 0; i <= b.s(18); i++) { const x = m + RA * Math.cos((i / b.s(18)) * PI); if (x > xa && x < xb) xs.push(x); } [m - RA - 0.003, m + RA + 0.003].forEach(x => x > xa && x < xb && xs.push(x)); });
      xs.sort((p, r) => p - r);
      b.gitter(mat, c, xs.map(x => { const m = rad.find(m => Math.abs(x - m[0]) < m[2]), u = m ? Math.max(ya, Math.min(yb, m[1] + Math.sqrt(m[2] ** 2 - (x - m[0]) ** 2))) : ya; return Array.from({ length: nj + 1 }, (_, j) => { const y = misch(u, yb, j / nj); return [kl(x, y), y, s * (hw + off - zin(y))]; }); }));
    };
    const fenster = (s, p, r, ya = yB, yb = yT, klapp = true) => {
      const z = y => s * (hw - zin(y)), y1 = ya + 0.03;
      b.flaeche("glas", "#cfe6ee", (u, w) => { const y = misch(y1, yb, w); return [misch(kl(p + 0.04, y), kl(r - 0.04, y), u), y, z(y)]; }, 1, 2);
      [[p, 1], [r, -1]].forEach(([x, d]) => b.flaeche("matt", "#17191c", (u, w) => { const y = misch(ya, yb, w); return [kl(x, y) + d * (u * 0.06 - 0.02), y, z(y) + s * 0.004]; }, 1, 2));
      const m = (kl(p, y1) + kl(r, y1)) / 2, l = kl(r, y1) - kl(p, y1); b.kiste("matt", "#17191c", m, y1, z(y1), l, 0.05, 0.02); const mo = (kl(p, yb) + kl(r, yb)) / 2, lo = kl(r, yb) - kl(p, yb); b.kiste("matt", "#17191c", mo, yb, z(yb), lo, 0.055, 0.02);
      if (q && klapp && lo > 1.1) { const yk = yb - (yb - ya) * 0.27; b.kiste("matt", "#17191c", mo, yk, z(yk) - s * 0.01, lo - 0.08, 0.028, 0.018); b.kiste("matt", "#17191c", mo, (yk + yb) / 2, z(yk) - s * 0.01, 0.028, yb - yk, 0.018); }
    };
    /* Doppeltür mit Glas; feld = Farbe des unteren Blechs */
    const tuer = (s, p, r, o = {}) => {
      const m = (p + r) / 2, l = (r - p) / 2, yu = o.yu ?? y0 + 0.06, yo = o.yo ?? yT + 0.02, yg = o.yg ?? yu + 0.1, z = y => s * (hw - 0.02 - zin(y)), n = o.einfach ? 1 : 2;
      b.kiste("matt", "#e3c23c", m, yu - 0.03, s * (hw - 0.05), r - p, 0.05, 0.1);
      for (let i = 0; i < n; i++) {
        const wl = (r - p) / n / 2 - 0.02, c = p + ((r - p) * (i + 0.5)) / n;
        if (yg > yu + 0.2) b.flaeche("lack", o.feld || unten, (u, w) => { const y = misch(yu, yg, w); return [c + (u * 2 - 1) * wl, y, z(y)]; }, 1, 2);
        b.flaeche("glas", "#cfe6ee", (u, w) => { const y = misch(yg, yo, w); return [c + (u * 2 - 1) * (wl - 0.03), y, z(y)]; }, 1, 2);
        [-1, 1].forEach(e => b.zyl("matt", "#17191c", [c + e * wl, yu, z(yu)], [c + e * wl, yo, z(yo)], 0.025, 0.025, 6)); [yu, yg, yo].forEach(y => b.kiste("matt", "#17191c", c, y, z(y), wl * 2, 0.06, 0.04));
        if (q) b.zyl("matt", "#f0cf3e", [c + (i ? -1 : 1) * (wl - 0.1), yu + 0.65, z(yu + 0.65) - s * 0.07], [c + (i ? -1 : 1) * (wl - 0.1), yu + 1.35, z(yu + 1.35) - s * 0.07], 0.015, 0.015, 7);
      }
      b.kiste("licht", "#3fd35c", o.einfach ? r - 0.1 : m, yu + 0.95, s * (hw - 0.008), 0.05, 0.06, 0.02, 0.008);
      seite(s, "lack", o.oben || oben, p, r, yo + 0.02, yK, 0, 1);
    };
    /* ganze Seite: Wand, Türen, Fenster. fb = Breite eines Fensters; fest = [[p,r]…] statt gleichmässig */
    const wand = (s, o = {}) => {
      const yU = K.yU || y0 + (yB - y0) * 0.6, tu = (o.tueren || []).slice().sort((a, c) => a[0] - c[0]); const rand = d => d * Math.max(...[0, 0.2, 0.4, 0.6, 0.8, 1].map(u => d * ende(d, misch(y0, yB, u)))); let a = rand(-1); const st = []; tu.forEach(([p, r]) => { st.push([a, p]); a = r; tuer(s, p, r, o); }); st.push([a, rand(1)]);
      st.forEach(([p, r]) => {
        if (r - p < 0.05) return;
        seite(s, "lack", unten, p, r, y0, yU); seite(s, "lack", oben, p, r, yU, yB, 0, 1);
        const f = o.fest ? o.fest.filter(e => e[0] >= p - 0.01 && e[1] <= r + 0.01) : (() => { const n = Math.max(1, Math.round((r - p) / (o.fb || 1.6))); return Array.from({ length: n }, (_, i) => [misch(p, r, i / n), misch(p, r, (i + 1) / n)]); })();
        let x = p; f.forEach(([c, d]) => { if (c - x > 0.03) seite(s, "lack", K.band || oben, x, c, yB, yT, 0, 2); fenster(s, c, d, yB, yT, o.klapp !== false); x = d; }); if (r - x > 0.03) seite(s, "lack", K.band || oben, x, r, yB, yT, 0, 2);
        seite(s, "lack", oben, p, r, yT, yK, 0, 1);
      });
      if (K.streif) seite(s, "lack", K.streif, ende(-1, yU), ende(1, yU), yU - 0.03, yU + 0.04, 0.004, 1);
      rad.forEach(([c, R, RA]) => { b.flaeche("matt", "#131416", (u, w) => { const a = u * PI; return [c + Math.cos(a) * RA, R + Math.sin(a) * RA, s * misch(hw - 0.01, hw - 0.45, w)]; }, b.s(18), 1); b.flaeche("matt", "#1b1c1f", (u, w) => { const a = u * PI; return [c + Math.cos(a) * RA * w, R + Math.sin(a) * RA * w, s * (hw - 0.46)]; }, b.s(14), 1); });
    };
    const dach = (c = K.dach || oben) => {
      const h = yD - yK, n = b.s(18), rund = r => { const p = []; [1, -1].forEach(d => { for (let i = 0; i <= n; i++) { const a = d > 0 ? misch(-H, H, i / n) : misch(H, -H, i / n); const e = bug(a, yK, d, -r); if (!(d > 0 ? eV : eH)) e[0] = ende(d, yK); p.push(e); } }); p.push(p[0]); return p; };
      const br = Math.min(hw * 0.5, h * 1.6);
      b.gitter("lack", c, [[0, 0], [0.35, 0.02], [0.68, 0.1], [0.9, 0.35], [0.985, 0.75], [1, 1]].map(([y, r]) => rund(r * br).map(p => [p[0], yK + y * h, p[2]])).concat([rund(hw - 0.03).map(p => [p[0], yD + 0.01, p[2]])]));
      b.gitter("matt", "#e4e3dc", [ende(-1, yK), ende(1, yK)].map(x => [[x, yT + 0.03, -hw + 0.08], [x, yK, -hw * 0.6], [x, yK, hw * 0.6], [x, yT + 0.03, hw - 0.08]]));
    };
    const boden = (f, c = "#6d7277") => { const a = ende(-1, y0), e = ende(1, y0) + (K.bodenV || 0); b.kiste("matt", c, (a + e) / 2, f - 0.03, 0, e - a + 0.1, 0.06, hw * 2 - 0.1); b.kiste("matt", "#1a1b1d", (a + e) / 2, y0 + 0.02, 0, e - a, 0.12, hw * 1.6); };
    /* Wand an einem flachen Ende (d = ±1), mit Durchgang */
    const stirn = (d, c = oben, offen = true) => { const x = ende(d, y0); if (!offen) return b.kiste("lack", c, x, (y0 + yK) / 2, 0, 0.05, yK - y0, hw * 2 - 0.06); b.beide(s => b.kiste("lack", c, x, (y0 + yK) / 2, s * (hw + 0.42) / 2, 0.05, yK - y0, hw - 0.46)); b.kiste("lack", c, x, (yT + yK) / 2 + 0.02, 0, 0.05, yK - yT + 0.04, 0.9); };
    const saeulen = (d, a = H * 0.93, y = [yB - 0.05, (yB + yT) / 2, yT + 0.03], r = 0.045, c = "#17191c") => b.beide(s => b.rohr("matt", c, y.map(k => bug(s * a, k, d, -0.02)), r, 8, 7));
    return { ende, bug, kopf, seite, fenster, tuer, wand, dach, boden, stirn, saeulen, yK, zin };
  };
  const raeder = (f, q, rad, liste) => liste.forEach(([x, R, w, z, doppel]) => [1, -1].forEach(s => { const m = AV.autoRad(q, R, w, 1).fertig(); m.position.set(x, R, s * z); if (s < 0) m.scale.z = -1; f.add(m); rad.push([m, R]); if (doppel) { const i = AV.autoRad(Math.min(q, 0), R, w, 1).fertig(); i.position.set(x, R, s * (z - w - 0.04)); f.add(i); rad.push([i, R]); } }));
  const dreh = rad => w => rad.forEach(([r, R]) => (r.rotation.z = -w / R));
  Object.assign(AV.teile, { gast, stehen, sitz, fahrerplatz, lenkrad, spiegel, wischer, blaubalken, balg, kasten, schrift, HAND, klar });

  /* ================= Pizza-Roller ================= */
  AV.pizza = function (o = {}) {
    const col = o.farbe || "#ff9a3a", R = 0.225, HR = -0.62, VR = 0.63, g = new T.Group(), rad = [];
    const bildK = AV.leinwand(384, 384, x => { x.fillStyle = "#fffaf0"; x.fillRect(0, 0, 384, 384); x.fillStyle = "#f2b13c"; x.strokeStyle = "#1d1d1d"; x.lineWidth = 9; x.beginPath(); x.moveTo(82, 120); x.quadraticCurveTo(192, 70, 302, 120); x.lineTo(192, 312); x.closePath(); x.fill(); x.stroke(); x.fillStyle = "#c9742e"; x.beginPath(); x.moveTo(74, 124); x.quadraticCurveTo(192, 62, 310, 124); x.lineTo(296, 146); x.quadraticCurveTo(192, 96, 88, 146); x.closePath(); x.fill(); x.stroke(); x.fillStyle = "#d8392c"; [[150, 165, 21], [225, 160, 23], [190, 222, 20]].forEach(([X, Y, r]) => { x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); x.stroke(); }); x.fillStyle = "#d8392c"; x.font = `bold 62px ${HAND}`; x.textAlign = "center"; x.fillText("Pizza", 105, 62); x.fillStyle = "#2f8f4e"; x.fillText("Pronto", 260, 366); });
    g.add(AV.stufen(q => {
      const b = new Bau(q), D = "#26292d";
      /* Beinschild, Trittbrett, Verkleidung */
      b.flaeche("lack", col, (u, w) => { const z = u * 2 - 1, y = misch(0.3, 0.9, w); return [0.33 + 0.12 * (1 - w) - z * z * 0.09 + 0.05 * Math.sin(w * PI), y, z * (0.24 - 0.06 * w + 0.03 * Math.sin(w * PI))]; }, 12, 8);
      b.huelle("lack", col, [[0.3, 0.42, 0, 0.13, 0.17], [0.6, 0.39, 0, 0.12, 0.13], [0.78, 0.35, 0, 0.09, 0.09], [0.93, 0.31, 0, 0.055, 0.055]], "y", 2.4, 16);
      b.platte("lack", col, [[-0.08, 0.27], [0.42, 0.27], [0.46, 0.33], [-0.06, 0.33]], 0, 0.36, 0.02); b.kiste("matt", D, 0.17, 0.352, 0, 0.42, 0.016, 0.33, 0.005); if (q) for (let i = 0; i < 6; i++) b.kiste("matt", "#4a4f55", 0.17, 0.362, -0.13 + i * 0.052, 0.4, 0.008, 0.012);
      b.huelle("lack", col, [[-0.93, 0.62, 0, 0.05, 0.09], [-0.86, 0.6, 0, 0.12, 0.15], [-0.6, 0.55, 0, 0.17, 0.19], [-0.25, 0.52, 0, 0.18, 0.18], [-0.08, 0.5, 0, 0.19, 0.15], [-0.03, 0.5, 0, 0.12, 0.11]], "x", 3, 22);
      b.huelle("matt", "#2a211c", [[-0.86, 0.79, 0, 0.02, 0.1], [-0.78, 0.785, 0, 0.05, 0.14], [-0.35, 0.755, 0, 0.055, 0.15], [-0.12, 0.735, 0, 0.045, 0.11], [-0.06, 0.73, 0, 0.015, 0.05]], "x", 2.8, 18);
      if (q) b.beide(s => { b.rohr("metall", "#e3e8ec", [[-0.86, 0.6, s * 0.155], [-0.55, 0.53, s * 0.198], [-0.15, 0.5, s * 0.17]], 0.007, 12, 5); for (let i = 0; i < 4; i++) b.kiste("matt", D, -0.6 + i * 0.05, 0.47, s * 0.195, 0.02, 0.09, 0.01); });
      /* Motor, Auspuff, Ständer */
      b.kiste("metall", "#8d949a", -0.48, 0.26, -0.1, 0.42, 0.16, 0.12, 0.04); b.zyl("metall", "#b5bcc2", [-0.42, 0.27, -0.16], [-0.42, 0.27, -0.19], 0.08, 0.07, 18); b.huelle("metall", "#4a4f55", [[-0.95, 0.31, 0.15, 0.03, 0.03], [-0.9, 0.3, 0.15, 0.055, 0.05], [-0.62, 0.25, 0.15, 0.055, 0.05], [-0.5, 0.24, 0.14, 0.025, 0.025]], "x", 2, 14); b.kiste("metall", "#d5dade", -0.75, 0.29, 0.2, 0.24, 0.07, 0.012, 0.004);
      b.beide(s => b.zyl("metall", "#777d83", [-0.3, 0.27, s * 0.1], [-0.42, 0.1, s * 0.12], 0.011, 0.011, 6));
      /* Gabel, Kotflügel, Lenker */
      b.beide(s => { b.zyl("metall", "#c5ccd2", [0.47, 0.52, s * 0.07], [VR, R, s * 0.075], 0.018, 0.018, 9); b.kugel("metall", "#8d949a", VR, R, s * 0.085, 0.035, 0.035, 0.02, 10); });
      b.flaeche("lack", col, (u, w) => { const a = misch(0.1, 2.75, u), z = (w - 0.5) * 2, r = R + 0.035 - z * z * 0.025; return [VR + Math.cos(a) * r, R + Math.sin(a) * r, z * 0.075]; }, b.s(20), 6);
      b.zyl("metall", "#9aa2a9", [0.38, 0.8, 0], [0.32, 1.0, 0], 0.022, 0.022, 10); b.huelle("lack", col, [[0.2, 1.0, 0, 0.03, 0.05], [0.26, 1.01, 0, 0.055, 0.13], [0.36, 1.0, 0, 0.065, 0.12], [0.42, 0.98, 0, 0.05, 0.08]], "x", 2.4, 16); linse(b, 0.44, 0.98, 0, 0.062);
      { const m = b.bild(uhr(0), 0.235, 1.062, 0, 0.09, 0.09, -H, { emissive: 1 }); m.geometry = new T.CircleGeometry(0.042, 18); }
      b.beide(s => { b.rohr("metall", "#3a3e43", [[0.3, 1.01, s * 0.08], [0.28, 1.03, s * 0.2], [0.22, 1.03, s * 0.34]], 0.012, 8, 7); b.rohr("matt", "#141414", [[0.245, 1.03, s * 0.25], [0.2, 1.03, s * 0.36]], 0.019, 4, 9); b.rohr("metall", "#d5dade", [[0.3, 1.035, s * 0.2], [0.29, 1.02, s * 0.27], [0.24, 1.01, s * 0.36]], 0.006, 7, 5); b.rohr("matt", D, [[0.29, 1.04, s * 0.19], [0.3, 1.15, s * 0.24], [0.28, 1.22, s * 0.28]], 0.006, 7, 5); b.huelle("matt", D, [[0.262, 1.25, s * 0.3, 0.05, 0.065], [0.29, 1.25, s * 0.3, 0.045, 0.058], [0.3, 1.25, s * 0.3, 0.01, 0.015]], "x", 2, 14); b.huelle("metall", "#eef4f8", [[0.26, 1.25, s * 0.3, 0.044, 0.058], [0.259, 1.25, s * 0.3, 0.001, 0.001]], "x", 2, 14, false); b.kugel("licht", "#ff9d23", 0.405, 0.78, s * 0.16, 0.025, 0.022, 0.035, 9); b.kugel("licht", "#ff9d23", -0.92, 0.6, s * 0.11, 0.022, 0.022, 0.03, 9); });
      b.flaeche("glas", "#d6ecf5", (u, w) => { const z = u * 2 - 1; return [0.42 - w * 0.12 - z * z * 0.07, 1.03 + w * 0.36, z * (0.17 - 0.03 * w)]; }, 8, 4);
      b.kiste("licht", "#ff2a1f", -0.945, 0.63, 0, 0.03, 0.06, 0.13, 0.012); b.kiste("matt", D, -0.97, 0.44, 0, 0.012, 0.18, 0.18, 0.004); b.bild(schild("ZH 87"), -0.98, 0.45, 0, 0.17, 0.1, -H);
      /* Warmhaltekiste */
      b.beide(s => b.rohr("metall", "#5b6168", [[-0.55, 0.78, s * 0.12], [-0.75, 0.86, s * 0.14], [-1.0, 0.86, s * 0.14]], 0.012, 6, 6)); b.kiste("lack", "#fffaf0", -0.86, 1.1, 0, 0.5, 0.44, 0.5, 0.03); b.kiste("lack", "#d8392c", -0.86, 1.335, 0, 0.53, 0.06, 0.53, 0.025); [[0, 0.254], [PI, -0.254]].forEach(([r, z]) => b.bild(bildK, -0.86, 1.1, z, 0.4, 0.4, r)); b.bild(bildK, -1.114, 1.1, 0, 0.4, 0.4, -H); if (q) { b.beide(s => b.kiste("metall", "#c9ced3", -1.115, 1.28, s * 0.17, 0.015, 0.09, 0.04, 0.004)); b.beide(s => b.kiste("licht", "#ff5a3a", -1.118, 0.91, s * 0.2, 0.01, 0.03, 0.06)); }
      const f = b.fertig(); [HR, VR].forEach(x => { const m = motoRad(q, R, 0.11); m.position.set(x, R, 0); f.add(m); rad.push([m, R]); }); return f;
    }, [0, 16, 50]));
    const P = AV.person(Object.assign({ helm: "motorrad", helmfarbe: col, jacke: "#d8392c", hose: "#2f343c", kragen: "#ffffff", schuh: "#e8e8e8" }, o.fahrer)); AV.sitzen(P, { hx: -0.3, hy: 0.92, neig: 0.12, hand: [0.2, 1.04], fussL: [0.1, 0.44], fussR: [0.06, 0.44], breit: 0.2, knieBreit: 0.06 }); g.add(P);
    return { g, tick: dreh(rad), laenge: 2.0, person: P, lichter: { vorn: [[0.53, 0.98, 0]], hinten: [[-0.98, 0.63, 0]] } };
  };

  /* ================= Polizei: Kombi mit Streifen und Blaulicht ================= */
  AV.polizei = function (o = {}) {
    const st = o.farbe || "#2f6fd8", text = schrift("POLIZEI", st, 512, 110, "bold 92px Arial"), r = AV.auto({ typ: "kombi", farbe: "#fdfdfb", leute: 2, schild: "ZH 117 117", fahrer: { jacke: "#27466f", haar: "#3a2618", kragen: "#d9e6f7" }, beifahrer: { jacke: "#27466f", kragen: "#d9e6f7", lang: 0, frau: 1, frisur: "bob" }, extra: (b, q, A) => {
      b.beide(s => {
        const band = (f, ya, yb, xa, xb, off) => b.flaeche("lack", f, (u, w) => { const x = misch(xa, xb, u), y = misch(ya, yb, w); return [x, y, s * (A.zS(x, y) + off)]; }, 24, 2);
        band(st, 0.72, 0.83, -0.98, 0.98, 0.005); band("#ff8a1f", 0.665, 0.705, -0.98, 0.98, 0.005); band(st, 0.72, 0.8, 1.93, A.xf - 0.14, 0.006); band(st, 0.72, 0.83, A.xr + 0.13, -1.8, 0.006);
        if (q) for (let i = 0; i < 9; i++) { const x = -0.9 + i * 0.22; b.gitter("lack", "#fdfdfb", [[x, x + 0.07]].concat([[x + 0.06, x + 0.13]]).map((e, j) => e.map(X => [X, j ? 0.83 : 0.72, s * (A.zS(X, 0.77) + 0.008)]))); }
        b.bild(text, 0.02, 0.52, s * (A.zS(0, 0.52) + 0.012), 1.25, 0.27, s > 0 ? 0 : PI, klar);
      });
      blaubalken(b, q, A.x2 - 0.5, A.dach + 0.045, 1.05); b.beide(s => b.zyl("matt", "#2a2d31", [A.x2 - 0.5, A.dach - 0.02, s * 0.4], [A.x2 - 0.5, A.dach + 0.05, s * 0.4], 0.03, 0.03, 8));
      b.zyl("matt", "#17181a", [A.x3 + 0.5, A.dach + 0.03, 0.3], [A.x3 + 0.4, A.dach + 0.55, 0.3], 0.008, 0.004, 5); b.bild(schrift("POLIZEI", st, 512, 110, "bold 92px Arial"), A.xr - 0.02, 0.86, 0, 0.8, 0.12, -H, klar);
    } });
    r.lichter.blau = [[0.02, 1.62, -0.36], [0.02, 1.62, 0.36]]; return r;
  };

  /* ================= Ambulanz: Kastenwagen mit Kreuz ================= */
  AV.ambulanz = function (o = {}) {
    const col = o.farbe || "#e5372a", text = schrift("AMBULANZ", col, 640, 110, "bold 92px Arial"), nr = schrift("144", col, 256, 110, "bold 100px Arial");
    const r = AV.lieferwagen({ text: null, farbe: "#fdfdfb", fahrer: { jacke: "#ff7a2e", muetze: 0, haar: "#4a2f1f", hose: "#2f4a7a", kragen: "#e9f06a" }, extra: (b, q, { hw }) => {
      b.beide(s => {
        const z = s * (hw + 0.006), k = (f, x, y, l, h, d = 0) => b.kiste("lack", f, x, y, z + s * d, l, h, 0.012);
        k(col, -0.84, 0.86, 3.66, 0.2); k("#f4ee3a", -0.84, 1.0, 3.66, 0.08); if (q) for (let i = 0; i < 16; i++) b.kiste("lack", i % 2 ? "#f4ee3a" : col, -2.56 + i * 0.229, 0.75, z, 0.229, 0.07, 0.014);
        /* Milchglas mit Streifen, Kreuz, Schrift */
        b.kiste("matt", "#26282b", -1.9, 1.86, z, 1.05, 0.6, 0.014, 0.004); b.kiste("raum", "#dfeef2", -1.9, 1.86, z + s * 0.006, 0.95, 0.5, 0.012); for (let i = 0; i < 5; i++) b.kiste("matt", "#ffffff", -1.9, 1.67 + i * 0.09, z + s * 0.013, 0.95, 0.03, 0.004);
        k(col, 0.35, 1.8, 0.62, 0.21, 0.004); k(col, 0.35, 1.8, 0.21, 0.62, 0.005); b.bild(text, -0.72, 1.24, z + s * 0.012, 1.7, 0.3, s > 0 ? 0 : PI, klar); b.bild(nr, -0.75, 1.92, z + s * 0.012, 0.72, 0.3, s > 0 ? 0 : PI, klar);
        b.kiste("licht", "#ffffff", -0.9, 2.31, z, 0.34, 0.1, 0.05, 0.02); b.kiste("licht", "#2f6fff", -2.45, 2.3, z, 0.22, 0.1, 0.06, 0.02); b.kiste("licht", "#2f6fff", 0.75, 2.3, z, 0.22, 0.1, 0.06, 0.02);
        if (s > 0) b.kiste("matt", "#8b929a", -0.1, 0.3, s * (hw - 0.06), 0.9, 0.05, 0.22, 0.02);
        /* Hecktüren */
        b.kiste("raum", "#dfeef2", -2.725, 1.8, s * 0.45, 0.012, 0.55, 0.66); b.kiste("lack", "#f4ee3a", -2.72, 1.12, s * 0.47, 0.012, 0.14, 0.86); b.kiste("lack", col, -2.72, 0.95, s * 0.47, 0.012, 0.14, 0.86); b.kiste("metall", "#c9ced3", -2.745, 1.4, s * 0.1, 0.03, 0.3, 0.03, 0.01); b.kiste("licht", "#2f6fff", -2.7, 2.36, s * 0.72, 0.1, 0.1, 0.24, 0.03);
      });
      b.kiste("matt", "#26282b", -2.86, 0.4, 0, 0.26, 0.05, 1.5, 0.02); b.huelle("lack", "#fdfdfb", [[0.55, 2.5, 0, 0.05, 0.6], [0.85, 2.56, 0, 0.13, 0.78], [1.15, 2.52, 0, 0.12, 0.8], [1.35, 2.46, 0, 0.05, 0.75]], "x", 4, 22); blaubalken(b, q, 1.02, 2.64, 1.5); b.kiste("lack", "#e6e8e6", -1.5, 2.6, 0, 1.1, 0.18, 1.1, 0.06); b.zyl("matt", "#17181a", [-0.4, 2.5, 0.5], [-0.5, 3.0, 0.5], 0.008, 0.004, 5);
      b.bild(AV.leinwand(640, 110, x => { x.clearRect(0, 0, 640, 110); x.translate(640, 0); x.scale(-1, 1); x.fillStyle = col; x.font = "bold 92px Arial"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("AMBULANZ", 320, 59); }), 2.52, 1.09, 0, 1.1, 0.13, H, klar);
      b.kiste("lack", col, 2.735, 0.6, 0, 0.05, 0.05, 1.5, 0.01);
      const p = AV.person({ q, gross: 0.94, jacke: "#ff7a2e", hose: "#2f4a7a", haar: "#c9a05a", frau: 1, frisur: "bob" }); AV.sitzen(p, { hx: 0.13, hy: 1.03, neig: 0, hand: [0.46, 1.12], fussL: [0.6, 0.55], fussR: [0.6, 0.55] }); AV.einbauen(b, p, 1.12, 0, 0.42);
    } });
    r.lichter.blau = [[1.02, 2.74, -0.5], [1.02, 2.74, 0.5], [-2.72, 2.36, -0.72], [-2.72, 2.36, 0.72]]; return r;
  };

  /* ================= Neunplätzer und Kleinbus ================= */
  AV.neunplaetzer = function (o = {}) {
    const col = o.farbe || "#ffd23a", hw = 0.97, R = 0.35, cF = 1.72, cR = -1.62, g = new T.Group(), rad = [], xin = y => 0.62 * AV.weich(0.86, 1.1, y) + 0.62 * klemm((y - 1.08) / 0.72);
    g.add(AV.stufen(q => {
      const b = new Bau(q), k = kasten(b, q, { xf: 2.68, xr: -2.62, hw, y0: 0.27, yB: 1.08, yT: 1.72, yK: 1.8, yD: 1.98, yU: 0.8, eckV: 0.42, eckH: 0.16, kH: 0.3, xinV: xin, xinH: y => 0.12 * klemm((y - 1) / 0.9), zin: y => 0.1 * klemm((y - 1) / 0.8) ** 1.2, unten: col, oben: "#fdfdfb", band: "#fdfdfb", dach: "#fdfdfb", rad: [[cF, R, 0.44], [cR, R, 0.44]], bodenV: 0.1 });
      b.beide(s => k.wand(s, { fest: [[-2.4, -1.15], [-1.12, 0.12], [0.17, 1.62]], klapp: false }));
      k.dach(); k.boden(0.42); k.kopf("lack", col, 1, -H, H, 0.27, 0.8); k.kopf("lack", "#fdfdfb", 1, -H, H, 0.8, 1.08, 0, 6); k.kopf("glas", "#d6ecf5", 1, -H * 0.985, H * 0.985, 1.1, 1.74, 0, 4); k.kopf("lack", "#fdfdfb", 1, -H, H, 1.74, 1.8, 0, 1); k.saeulen(1, H * 0.96, [1.05, 1.4, 1.78], 0.035, "#fdfdfb");
      k.kopf("lack", col, -1, -H, H, 0.27, 0.8); k.kopf("lack", "#fdfdfb", -1, -H, H, 0.8, 1.1, 0, 1); k.kopf("glas", "#d6ecf5", -1, -H * 0.8, H * 0.8, 1.12, 1.68, 0, 2); b.beide(s => k.kopf("lack", "#fdfdfb", -1, s * H * 0.8, s * H, 1.1, 1.72, 0, 2)); k.kopf("lack", "#fdfdfb", -1, -H, H, 1.68, 1.8, 0, 1);
      /* Gesicht */
      b.kiste("matt", "#1c1d20", 2.66, 0.38, 0, 0.12, 0.2, 1.62, 0.05); b.kiste("matt", "#131416", 2.68, 0.68, 0, 0.03, 0.13, 1.0, 0.012); if (q) for (let i = 0; i < 3; i++) b.kiste("metall", "#c9cfd4", 2.7, 0.64 + i * 0.04, 0, 0.012, 0.01, 0.96); b.zyl("metall", "#e7ebee", [2.69, 0.68, 0], [2.72, 0.68, 0], 0.075, 0.07, 20);
      b.bild(schild("ZH 9 099"), 2.728, 0.4, 0, 0.5, 0.11, H); b.bild(schild("ZH 9 099"), -2.64, 0.62, 0, 0.5, 0.11, -H);
      b.beide(s => {
        b.huelle("matt", "#111316", [[2.58, 0.69, s * 0.72, 0.1, 0.17], [2.65, 0.69, s * 0.72, 0.095, 0.165], [2.665, 0.69, s * 0.72, 0.08, 0.14]], "x", 3, 18); b.zyl("licht", "#fffbe8", [2.655, 0.69, s * 0.68], [2.675, 0.69, s * 0.68], 0.062, 0.062, 16); b.kiste("licht", "#ff9d23", 2.63, 0.69, s * 0.84, 0.05, 0.12, 0.05, 0.01);
        b.kiste("licht", "#d8241c", -2.62, 0.98, s * 0.87, 0.05, 0.34, 0.1, 0.02); b.kiste("licht", "#ff9d23", -2.625, 0.86, s * 0.87, 0.05, 0.07, 0.09, 0.01); b.kiste("matt", "#1c1d20", 0.05, 0.27, s * (hw - 0.03), 2.4, 0.09, 0.07, 0.025);
        if (q) { const f = (x, ya, yb) => b.zyl("matt", "#1a1a1c", [x, ya, s * (hw + 0.002)], [x, yb, s * (hw + 0.002)], 0.005, 0.005, 4); f(0.14, 0.3, 1.07); f(1.24, 0.75, 1.07); f(-1.14, 0.8, 1.07); b.kiste("matt", "#26282b", -1.75, 0.98, s * (hw + 0.004), 1.7, 0.03, 0.014); [[0.32, 0.92], [0.0, 0.92]].forEach(([x, y]) => b.kiste("lack", "#fdfdfb", x, y, s * (hw + 0.02), 0.18, 0.03, 0.02, 0.01)); }
        spiegel(b, 1.72, 1.2, hw - 0.04, s, 0.24, 0.16); b.zyl("metall", "#8d949a", [-2.1, 2.05, s * 0.68], [0.9, 2.05, s * 0.68], 0.018, 0.018, 7); [-2.0, -0.6, 0.8].forEach(x => b.zyl("matt", "#26282b", [x, 1.93, s * 0.68], [x, 2.05, s * 0.68], 0.018, 0.018, 6));
      });
      /* Dachträger mit Gepäck */
      [-1.8, -0.9, 0.1].forEach(x => b.zyl("metall", "#8d949a", [x, 2.06, -0.68], [x, 2.06, 0.68], 0.018, 0.018, 7)); [[-1.45, 0.3, 0.75, 0.24, 0.5, "#a5714a"], [-0.6, 0.28, 0.6, 0.2, 0.42, "#3f9a6b"], [-1.4, -0.32, 0.6, 0.28, 0.4, "#c94f3d"]].forEach(([x, z, l, h, w, c]) => { b.kiste("matt", c, x, 2.08 + h / 2, z, l, h, w, 0.05); [-0.2, 0.2].forEach(d => b.kiste("matt", "#3b2417", x + d * l, 2.08 + h / 2, z, 0.03, h + 0.012, w + 0.012)); });
      [-0.45, 0.35].forEach(z => wischer(b, 2.02, 1.13, z, 0.72, 0.42));
      /* innen: 3 × 3 Plätze */
      b.kiste("matt", "#26282c", 1.66, 1.0, 0, 0.42, 0.2, 1.7, 0.06); lenkrad(b, 1.38, 1.13, -0.56, 0.19, -0.7);
      [0.78, -0.3, -1.42].forEach((x, i) => [-0.58, 0, 0.58].forEach(z => sitz(b, q, x, 0.42 - 0.12, z, 1, "#6d7fa0", 0.48))); const fa = AV.person({ q, jacke: "#4f7f6a", haar: "#6b3f22", bart: "voll" }); AV.sitzen(fa, { hx: 0.06, hy: 0.9, neig: -0.12, hand: [0.5, 1.16], fussL: [0.37, 0.47], fussR: [0.37, 0.47], breit: -0.05 }); AV.einbauen(b, fa, 0.76, 0, -0.56);
      [[0.76, 0.55], [-0.32, -0.58], [-0.32, 0.58], [-0.32, 0], [-1.44, 0.58], [-1.44, -0.5]].forEach(([x, z], i) => gast(b, q, i + 1, x, 0.3, z, 0, 0.15));
      const f = b.fertig(); raeder(f, q, rad, [[cF, R, 0.22, hw - 0.13], [cR, R, 0.22, hw - 0.13]]); return f;
    }, [0, 24, 70]));
    return { g, tick: dreh(rad), laenge: 5.3, lichter: { vorn: [[2.72, 0.69, -0.7], [2.72, 0.69, 0.7]], hinten: [[-2.66, 0.98, -0.87], [-2.66, 0.98, 0.87]] } };
  };
  AV.kleinbus = function (o = {}) {
    const col = o.farbe || "#ff5a4e", ob = "#fdfdfb", hw = 1.05, R = 0.38, cF = 2.45, cR = -2.2, xf = 3.6, xr = -3.55, g = new T.Group(), rad = [], tV = led((o.linie || "7") + "  Dorfplatz"), xin = y => 0.28 * klemm((y - 1.05) / 1.5) ** 1.5;
    g.add(AV.stufen(q => {
      const b = new Bau(q), k = kasten(b, q, { xf, xr, hw, y0: 0.27, yB: 1.12, yT: 2.2, yK: 2.45, yD: 2.72, yU: 0.86, eckV: 0.5, eckH: 0.3, xinV: xin, unten: col, oben: ob, streif: "#26282b", rad: [[cF, R, 0.47], [cR, R, 0.47]], bodenV: 0.2 });
      k.wand(1, { tueren: [[0.55, 1.7]], fb: 1.4 }); k.wand(-1, { fb: 1.45 }); k.dach(); k.boden(0.42);
      k.kopf("lack", col, 1, -H, H, 0.27, 0.86); k.kopf("lack", ob, 1, -H, H, 0.86, 1.1, 0, 1); k.kopf("glas", "#d6ecf5", 1, -H * 0.985, H * 0.985, 1.12, 2.16, 0, 5); k.kopf("matt", "#101113", 1, -H, H, 2.16, 2.45, 0, 2); k.saeulen(1);
      k.kopf("lack", col, -1, -H, H, 0.27, 0.86); k.kopf("lack", ob, -1, -H, H, 0.86, 1.3, 0, 1); k.kopf("glas", "#d6ecf5", -1, -H * 0.6, H * 0.6, 1.3, 2.15, 0, 3); b.beide(s => k.kopf("lack", ob, -1, s * H * 0.6, s * H, 1.3, 2.15, 0, 3)); k.kopf("lack", ob, -1, -H, H, 2.15, 2.45, 0, 1);
      b.bild(tV, xf - 0.2, 2.31, 0, 1.45, 0.2, H, { emissive: 1 }); b.bild(tV, 2.5, 2.33, hw - 0.015, 1.1, 0.15, 0, { emissive: 1 });
      b.beide(s => {
        b.huelle("matt", "#111316", [[xf - 0.1, 0.68, s * 0.72, 0.12, 0.2], [xf - 0.01, 0.68, s * 0.7, 0.11, 0.19], [xf + 0.005, 0.68, s * 0.7, 0.09, 0.16]], "x", 3, 18); [-0.08, 0.08].forEach(z => b.zyl("licht", "#fffbe8", [xf - 0.005, 0.68, s * 0.7 + z], [xf + 0.02, 0.68, s * 0.7 + z], 0.058, 0.058, 15)); b.kiste("licht", "#ff9d23", xf - 0.09, 0.68, s * 0.93, 0.08, 0.12, 0.05, 0.015);
        b.kiste("licht", "#c9150f", xr - 0.01, 1.08, s * 0.86, 0.03, 0.26, 0.11, 0.012); b.kiste("licht", "#ff9d23", xr - 0.01, 0.9, s * 0.86, 0.03, 0.09, 0.11, 0.012); spiegel(b, xf - 0.05, 1.75, hw - 0.05, s, 0.4, 0.2); if (q) [2.9, 0.1, -1.4, -3.0].forEach(x => b.kiste("licht", "#ff9d23", x, 0.45, s * (hw + 0.004), 0.09, 0.03, 0.012));
      });
      b.kiste("matt", "#1c1d20", xf - 0.02, 0.36, 0, 0.1, 0.16, 1.7, 0.04); b.kiste("matt", "#131416", xf, 0.66, 0, 0.02, 0.12, 0.8, 0.01); b.zyl("metall", "#e7ebee", [xf, 0.92, 0], [xf + 0.02, 0.92, 0], 0.08, 0.075, 18); b.bild(schild("ZH 62 007"), xf + 0.04, 0.37, 0, 0.5, 0.11, H); b.bild(schild("ZH 62 007"), xr - 0.012, 0.55, 0, 0.5, 0.11, -H); b.kiste("matt", "#1c1d20", xr, 0.34, 0, 0.1, 0.13, 1.7, 0.03);
      b.kiste("lack", "#e4e6e3", -0.9, 2.82, 0, 1.9, 0.2, 1.3, 0.07); if (q) for (let i = 0; i < 9; i++) b.kiste("matt", "#83898f", -1.6 + i * 0.17, 2.925, 0, 0.05, 0.012, 0.9); [-0.4, 0.4].forEach(z => wischer(b, xf - 0.0, 1.13, z, 0.16, 0.5));
      fahrerplatz(b, q, 2.2, 0.56, -0.55, { jacke: "#3b7f6a", fuss: 0.4 }, 1.6); b.flaeche("glas", "#d6ecf5", (u, w) => [1.8, misch(0.95, 2.0, w), misch(-1.0, -0.2, u)]); b.kiste("matt", "#5b6167", 1.8, 0.68, -0.6, 0.04, 0.55, 0.8);
      [0.9, 0.0, -0.95, -1.9].forEach(x => { [-0.78, -0.33].forEach(z => sitz(b, q, x, 0.42, z, 1, "#c94f3d")); if (x < 0.5) sitz(b, q, x, 0.42, 0.78, 1, "#c94f3d"); }); [-0.78, -0.27, 0.27, 0.78].forEach(z => sitz(b, q, -2.85, 0.55, z, 1, "#c94f3d"));
      [[0.85, -0.78], [-0.05, 0.78], [-1.0, -0.33], [-1.95, -0.78], [-1.95, 0.78]].forEach(([x, z], i) => gast(b, q, i + 2, x, 0.42, z)); [[0.45, 0.6], [1.78, 0.6], [-0.5, 0.3]].forEach(([x, z]) => b.zyl("matt", "#f0cf3e", [x, 0.42, z], [x, 2.45, z], 0.017, 0.017, 7)); if (q) b.kiste("licht", "#fffdf0", 0, 2.42, 0, 5, 0.015, 0.12);
      const f = b.fertig(); raeder(f, q, rad, [[cF, R, 0.25, hw - 0.15], [cR, R, 0.25, hw - 0.15]]); return f;
    }, [0, 28, 80]));
    return { g, tick: dreh(rad), laenge: 7.2, lichter: { vorn: [[xf + 0.05, 0.68, -0.7], [xf + 0.05, 0.68, 0.7]], hinten: [[xr - 0.05, 1.08, -0.86], [xr - 0.05, 1.08, 0.86]] } };
  };

  /* ================= Gelenkbus, 18 m ================= */
  AV.gelenkbus = function (o = {}) {
    const col = o.farbe || "#41c46a", ob = "#f8f8f5", hw = 1.27, R = 0.48, RA = 0.56, g = new T.Group(), rad = [], tV = led((o.linie || "5") + "  Bahnhof");
    const teil = vorne => AV.stufen(q => {
      const b = new Bau(q), xf = vorne ? 5.2 : 3.6, xr = vorne ? -4.6 : -3.5, achsen = vorne ? [2.5, -2.9] : [-0.9];
      const k = kasten(b, q, { xf, xr, hw, y0: 0.3, yB: 1.12, yT: 2.55, yK: 2.78, yD: 3.02, yU: 0.78, eckV: vorne ? 0.42 : 0, eckH: vorne ? 0 : 0.42, xinV: vorne ? y => 0.1 * klemm((y - 1) / 2) ** 2 : undefined, unten: col, oben: ob, streif: "#1d1f22", rad: achsen.map(x => [x, R, RA]) });
      k.wand(1, { tueren: vorne ? [[3.45, 4.7], [-0.9, 0.4]] : [[0.9, 2.2], [-3.0, -1.75]], fb: 1.7 }); k.wand(-1, { fb: 1.7 }); k.dach(); k.boden(0.39);
      const d = vorne ? 1 : -1, x = vorne ? xf : xr; k.stirn(-d);
      k.kopf("lack", col, d, -H, H, 0.3, 0.78); k.kopf("lack", ob, d, -H, H, 0.78, vorne ? 1.0 : 1.5, 0, 2);
      if (vorne) { k.kopf("matt", "#17191c", 1, -H, H, 1.0, 1.08, 0, 1); k.kopf("glas", "#d6ecf3", 1, -H * 0.985, H * 0.985, 1.08, 2.5, 0, 7); k.kopf("matt", "#101113", 1, -H, H, 2.5, 2.78, 0, 2); k.saeulen(1); b.bild(tV, xf - 0.045, 2.63, 0, 1.75, 0.235, H, { emissive: 1 }); b.bild(tV, 2.4, 2.67, hw - 0.02, 1.3, 0.18, 0, { emissive: 1 }); [-0.78, 0.36].forEach(z => wischer(b, xf + 0.02, 1.1, z, 0.03, 0.7)); }
      else { k.kopf("glas", "#d6ecf3", -1, -H * 0.62, H * 0.62, 1.5, 2.5, 0, 4); b.beide(s => k.kopf("lack", ob, -1, s * H * 0.62, s * H, 1.5, 2.55, 0, 3)); k.kopf("lack", ob, -1, -H, H, 2.5, 2.78, 0, 1); if (q) for (let i = 0; i < 9; i++) b.kiste("matt", "#22252a", xr - 0.006, 0.86 + i * 0.05, 0.1, 0.012, 0.022, 1.1); }
      b.beide(s => {
        if (vorne) { b.huelle("matt", "#111316", [[xf - 0.08, 0.62, s * 0.88, 0.13, 0.27], [xf - 0.01, 0.62, s * 0.88, 0.12, 0.26], [xf + 0.005, 0.62, s * 0.88, 0.09, 0.23]], "x", 3.4, 20); [-0.12, 0.09].forEach(z => { b.zyl("metall", "#e5eaee", [xf - 0.01, 0.62, s * 0.88 + z], [xf + 0.02, 0.62, s * 0.88 + z], 0.07, 0.08, 16, true); b.zyl("licht", "#fffbe8", [xf, 0.62, s * 0.88 + z], [xf + 0.015, 0.62, s * 0.88 + z], 0.055, 0.055, 14); }); spiegel(b, xf + 0.18, 2.13, hw - 0.07, s, 0.5, 0.24); }
        else { b.kiste("licht", "#c9150f", xr - 0.012, 1.25, s, 0.03, 0.34, 0.12, 0.012); b.kiste("licht", "#ff9d23", xr - 0.012, 0.99, s, 0.03, 0.14, 0.12, 0.012); b.kiste("licht", "#f3f3f3", xr - 0.012, 0.85, s, 0.03, 0.1, 0.12, 0.012); }
        if (q) [xf - 0.9, -1.8, xr + 0.7].forEach(X => b.kiste("licht", "#ff9d23", X, 0.5, s * (hw + 0.006), 0.1, 0.035, 0.014, 0.004)); b.zyl("matt", "#f0cf3e", [xr + 0.8, 2.15, s * 0.42], [xf - 1.6, 2.15, s * 0.42], 0.016, 0.016, 7);
        if (q === 2) for (let X = xr + 1.2; X < xf - 1.8; X += 0.8) { b.kiste("matt", "#2b2d31", X, 2.06, s * 0.42, 0.03, 0.17, 0.008); b.ring("matt", "#2b2d31", X, 1.95, s * 0.42, 0.055, 0.009, PI * 2, 0, 12, 5); }
      });
      b.bild(schild("ZH 95 518"), x + d * 0.014, 0.45, 0, 0.55, 0.13, d * H); b.kiste("matt", "#1d1f22", x - d * 0.02, 0.35, 0, 0.12, 0.1, 2.1, 0.03); b.kiste("lack", "#e4e6e3", vorne ? 1.2 : 0.4, 3.16, 0, vorne ? 3 : 2.4, 0.26, 1.7, 0.09); if (q) { for (let i = 0; i < 10; i++) b.kiste("matt", "#83898f", (vorne ? 0.3 : -0.4) + i * 0.17, 3.3, 0, 0.05, 0.012, 1.2); b.kiste("matt", "#c4c8c6", vorne ? -2.2 : -2.2, 3.07, 0, 0.75, 0.07, 0.75, 0.03); b.kiste("licht", "#fffdf0", 0, 2.745, 0, xf - xr - 2, 0.015, 0.14); }
      const S = "#5a9f6b"; if (vorne) { fahrerplatz(b, q, 3.65, 0.55, -0.68, {}, 1.4); b.flaeche("glas", "#d6ecf3", (u, w) => [3.2, misch(0.95, 2.3, w), misch(-1.2, -0.3, u)]); b.kiste("matt", "#5b6167", 3.2, 0.67, -0.75, 0.04, 0.58, 0.95); }
      (vorne ? [[1.2, -1], [0.3, -1], [0.95, 1], [-0.6, -1], [-1.5, -1], [-4.2, 1], [-1.7, 1], [-4.2, -1]] : [[2.6, -1], [1.4, -1], [0.3, 1], [0.4, -1], [-2.25, -1], [-3.1, -1]]).forEach(([X, s], i) => { [0.98, 0.52].forEach(z => sitz(b, q, X, 0.39, s * z, 1, S)); if (i % 2 === 0) gast(b, q, i + (vorne ? 0 : 4), X - 0.05, 0.39, s * (i % 4 ? 0.52 : 0.98)); });
      stehen(b, q, vorne ? 1 : 4, vorne ? -0.2 : 1.6, 0.39, 0.1, 1.2); (vorne ? [[3.2, 0.62], [0.5, 0.75], [-1.0, 0.75], [-2.4, -0.3]] : [[0.75, 0.75], [2.3, 0.75], [-1.65, 0.75]]).forEach(([X, z]) => b.zyl("matt", "#f0cf3e", [X, 0.39, z], [X, 2.72, z], 0.018, 0.018, 7));
      if (vorne) { balg(b, q, xr - 0.02, xr - 1.12, hw - 0.05, 0.42, 2.9, 8); b.zyl("matt", "#4a4f55", [xr - 0.55, 0.36, 0], [xr - 0.55, 0.42, 0], 1.0, 1.0, 26); }
      const f = b.fertig(); raeder(f, q, rad, achsen.map(X => [X, R, 0.29, 1.08])); return f;
    }, [0, 34, 95]);
    const a = new T.Group(), c = new T.Group(); a.add(teil(1)); c.add(teil(0)); a.position.x = 3.75; c.position.x = -5.55; g.add(a, c);
    return { g, glieder: [a, c], tick: dreh(rad), laenge: 18.2, lichter: { vorn: [[9.02, 0.62, -0.9], [9.02, 0.62, 0.9]], hinten: [[-9.1, 1.25, -1], [-9.1, 1.25, 1]] } };
  };

  /* ================= Lastwagen und Feuerwehr: gemeinsames Führerhaus ================= */
  const fuehrerhaus = (b, q, xf, len, col, o = {}) => {
    const hw = 1.22, R = 0.5, c = xf - 1.35, unterK = o.unten || "#33373c";
    const k = kasten(b, q, { xf, xr: xf - len, hw, y0: 0.62, yB: 1.62, yT: 2.42, yK: 2.55, yD: 2.8, yU: 1.02, eckV: 0.32, eckH: 0, kV: 0.36, xinV: y => 0.22 * klemm((y - 1.55) / 1.1), zin: y => 0.05 * klemm((y - 1.6) / 1), unten: o.zwei || col, oben: col, dach: col, rad: [[c, R, 0.6]] });
    b.beide(s => {
      k.wand(s, { fest: len > 2.6 ? [[xf - 1.3, xf - 0.42], [xf - 2.55, xf - 1.5]] : [[xf - 1.6, xf - 0.42]], klapp: false }); spiegel(b, xf + 0.02, 1.95, hw, s, 0.55, 0.2);
      if (q) { const f = x => b.zyl("matt", "#1a1a1c", [x, 0.95, s * (hw + 0.002)], [x, 1.6, s * (hw + 0.002)], 0.006, 0.006, 4); f(xf - 0.4); f(xf - 1.62 + (len > 2.6 ? 0.2 : 0)); if (len > 2.6) f(xf - 2.6); b.kiste("matt", "#17181b", xf - (len > 2.6 ? 1.25 : 1.45), 1.42, s * (hw + 0.012), 0.18, 0.04, 0.025, 0.01); b.zyl("metall", "#d5dade", [xf - 0.34, 1.0, s * (hw + 0.03)], [xf - 0.36, 1.55, s * (hw + 0.03)], 0.014, 0.014, 6); }
      [0.4, 0.68].forEach((y, i) => b.kiste("metall", "#8b929a", xf - 0.52, y, s * (hw - 0.06 - i * 0.05), 0.42, 0.05, 0.24, 0.012));
      /* Gesicht */
      b.kiste("matt", "#111316", xf - 0.02, 0.66, s * 0.86, 0.08, 0.24, 0.46, 0.03); b.zyl("metall", "#e5eaee", [xf, 0.66, s * 0.94], [xf + 0.03, 0.66, s * 0.94], 0.08, 0.09, 16, true); b.zyl("licht", "#fffbe8", [xf + 0.01, 0.66, s * 0.94], [xf + 0.028, 0.66, s * 0.94], 0.068, 0.068, 15); b.zyl("licht", "#fff6cf", [xf + 0.01, 0.66, s * 0.75], [xf + 0.028, 0.66, s * 0.75], 0.055, 0.055, 14); b.kiste("licht", "#ff9d23", xf - 0.07, 0.66, s * 1.13, 0.1, 0.18, 0.07, 0.015);
    });
    k.dach(); k.boden(1.03, "#3f444a"); k.stirn(-1, col, false); k.kopf("lack", o.zwei || col, 1, -H, H, 0.62, 1.02, 0, 1); k.kopf("lack", col, 1, -H, H, 1.02, 1.6, 0, 2); k.kopf("glas", "#d6ecf5", 1, -H * 0.985, H * 0.985, 1.62, 2.4, 0, 4); k.kopf("lack", col, 1, -H, H, 2.4, 2.55, 0, 1); k.saeulen(1, H * 0.95, [1.58, 2, 2.44], 0.04, col);
    b.kiste("matt", unterK, xf - 0.05, 0.5, 0, 0.18, 0.34, 2.42, 0.05); b.kiste("matt", "#17191c", xf - 0.005, 1.2, 0, 0.03, 0.42, 1.5, 0.02); if (q) for (let i = 0; i < 5; i++) b.kiste("metall", "#9aa1a8", xf + 0.015, 1.05 + i * 0.075, 0, 0.018, 0.02, 1.42, 0.005); b.zyl("metall", "#e7ebee", [xf + 0.012, 1.2, 0], [xf + 0.04, 1.2, 0], 0.1, 0.095, 20); b.bild(schild(o.schild || "ZH 340 118"), xf + 0.045, 0.45, 0, 0.55, 0.12, H);
    [-0.7, 0, 0.7].forEach(z => wischer(b, xf + 0.0, 1.62, z, 0.2, 0.36)); b.beide(s => b.kiste("licht", "#ff9d23", xf - 0.42, 2.78, s * 0.75, 0.12, 0.05, 0.16, 0.02)); if (o.sonnenblende !== false) b.kiste("glasD", "#39424a", xf - 0.06, 2.52, 0, 0.24, 0.05, 2.0, 0.02);
    fahrerplatz(b, q, xf - 1.35, 0.84, -0.62, { ...o.fahrer, gross: 0.9, tritt: 0.1 }, 2.0); return c;
  };
  const kotfluegel = (b, x, R, s) => b.flaeche("matt", "#1c1d20", (u, w) => { const a = misch(0.1, PI - 0.1, u), r = R + 0.1; return [x + Math.cos(a) * r, R + Math.sin(a) * r, s * misch(0.62, 1.2, w)]; }, 14, 1);
  const rahmen = (b, x0, x1, y = 0.82) => { b.beide(s => b.kiste("matt", "#2b2e32", (x0 + x1) / 2, y, s * 0.42, x1 - x0, 0.24, 0.09)); for (let x = x0 + 0.5; x < x1; x += 1.2) b.kiste("matt", "#2b2e32", x, y, 0, 0.1, 0.16, 0.8); };
  const heck = (b, x, q, nr) => { b.kiste("matt", "#2b2e32", x + 0.05, 0.55, 0, 0.1, 0.16, 2.3, 0.02); b.beide(s => { b.kiste("licht", "#d8241c", x - 0.01, 0.72, s * 0.98, 0.04, 0.13, 0.24, 0.01); b.kiste("licht", "#ff9d23", x - 0.012, 0.72, s * 0.8, 0.04, 0.13, 0.1, 0.01); b.kiste("matt", "#26282b", x + 0.45, 0.4, s * 1.0, 0.02, 0.45, 0.42); }); b.bild(schild(nr), x - 0.02, 0.56, 0, 0.55, 0.12, -H); };
  AV.lastwagen = function (o = {}) {
    const plane = o.typ === "plane", col = o.farbe || (plane ? "#ff5a4e" : "#41c46a"), g = new T.Group(), rad = [], xf = 4.75, R = 0.5, cR = -2.55, a0 = -4.7, a1 = 2.35, L = a1 - a0, m = (a0 + a1) / 2;
    const wort = o.text || (plane ? "Rossi Transporte" : "Früschgmües"), tex = AV.leinwand(1536, 512, (x, w, h) => { x.clearRect(0, 0, w, h); x.textAlign = "center"; if (plane) { x.fillStyle = "#ffffff"; x.font = `bold 170px ${HAND}`; x.fillText(wort, w / 2, 230, w - 120); x.font = `72px ${HAND}`; x.fillText("sicher unterwegs", w / 2, 360); x.strokeStyle = "#fff"; x.lineWidth = 14; x.beginPath(); x.moveTo(320, 410); x.quadraticCurveTo(760, 470, 1210, 402); x.stroke(); } else { const kreis = (X, Y, r, f) => { x.fillStyle = f; x.strokeStyle = "#1d1d1d"; x.lineWidth = 9; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); x.stroke(); }; x.fillStyle = "#2f8f4e"; x.font = `bold 165px ${HAND}`; x.fillText(wort, w / 2, 210, w - 120); kreis(420, 380, 74, "#e23b3b"); kreis(560, 395, 60, "#ffb020"); kreis(1010, 392, 66, "#8fd06a"); kreis(1130, 380, 78, "#e23b3b"); x.fillStyle = "#ff8a2e"; x.beginPath(); x.moveTo(660, 350); x.lineTo(930, 392); x.lineTo(660, 434); x.closePath(); x.fill(); x.stroke(); x.strokeStyle = "#2f8f4e"; x.lineWidth = 14; [-34, 0, 34].forEach(d => { x.beginPath(); x.moveTo(664, 392); x.lineTo(596, 392 + d); x.stroke(); }); } });
    g.add(AV.stufen(q => {
      const b = new Bau(q), cF = fuehrerhaus(b, q, xf, 2.2, col, { fahrer: { jacke: plane ? "#3a5f8f" : "#d8a23a", muetze: plane ? "#c94f3d" : 0, bart: plane ? 0 : "voll" }, schild: plane ? "BE 512 006" : "ZH 340 118" });
      rahmen(b, a0 + 0.1, 3.2); heck(b, a0, q, plane ? "BE 512 006" : "ZH 340 118"); b.kiste("matt", "#5b646b", m, 1.02, 0, L, 0.14, 2.4, 0.02);
      const y0 = 1.09, y1 = 3.5;
      if (plane) {
        /* Bordwand und Plane mit Falten, Spriegel schimmern durch */
        const w = (x, y) => 1.2 + 0.014 * Math.sin(x * 5.3 + y) + 0.02 * Math.max(0, Math.sin(x * 2.85)) ** 6;
        b.beide(s => { b.kiste("metall", "#c9ced3", m, y0 + 0.22, s * 1.2, L, 0.44, 0.05, 0.01); for (let i = 0; i <= 5; i++) b.kiste("metall", "#8b929a", a0 + 0.04 + (i * (L - 0.08)) / 5, y0 + 0.24, s * 1.225, 0.07, 0.5, 0.03); b.flaeche("matt", col, (u, v) => { const x = misch(a0, a1, u), y = misch(y0 + 0.4, y1 - 0.12, v); return [x, y, s * w(x, y)]; }, b.s(60), 5); b.flaeche("matt", col, (u, v) => { const x = misch(a0, a1, u), a = v * H; return [x, y1 - 0.12 + Math.sin(a) * 0.14, s * (1.2 - 0.18 + Math.cos(a) * 0.19)]; }, 4, 4); if (q) for (let i = 0; i < 16; i++) { const x = a0 + 0.22 + i * 0.44; b.kiste("matt", "#3b4046", x, y0 + 0.44, s * 1.232, 0.05, 0.16, 0.012); b.ring("metall", "#d5dade", x, y0 + 0.53, s * 1.235, 0.026, 0.006, PI * 2, 0, 10, 4); } b.bild(tex, m, 2.5, s * 1.245, 5.6, 1.7, s > 0 ? 0 : PI, klar); });
        b.flaeche("matt", col, (u, v) => { const x = misch(a0, a1, u); return [x, y1 + 0.02 + 0.03 * Math.abs(Math.sin(x * 2.2)), misch(-1.03, 1.03, v)]; }, b.s(24), 1); [a0, a1].forEach(x => b.kiste("matt", col, x, (y0 + y1) / 2 + 0.2, 0, 0.03, y1 - y0 - 0.4, 2.38)); b.kiste("metall", "#c9ced3", a0 - 0.02, y0 + 0.22, 0, 0.04, 0.44, 2.36); if (q) [-0.6, 0, 0.6].forEach(z => b.zyl("matt", "#3b4046", [a0 - 0.025, y0 + 0.4, z], [a0 - 0.025, y1 - 0.2, z], 0.012, 0.012, 5));
      } else {
        b.kiste("lack", "#fdfdfb", m, (y0 + y1) / 2, 0, L, y1 - y0, 2.44, 0.05); b.beide(s => { [y0 + 0.03, y1 - 0.03].forEach(y => b.kiste("metall", "#b9c0c6", m, y, s * 1.215, L, 0.07, 0.03, 0.01)); [a0, a1].forEach(x => b.kiste("metall", "#b9c0c6", x, (y0 + y1) / 2, s * 1.21, 0.06, y1 - y0, 0.06, 0.01)); b.kiste("lack", col, m, y0 + 0.28, s * 1.222, L - 0.1, 0.22, 0.012); b.bild(tex, m, 2.45, s * 1.232, 5.4, 1.75, s > 0 ? 0 : PI, klar); b.kiste("lack", "#f0f1ee", a0 - 0.02, (y0 + y1) / 2, s * 0.6, 0.04, y1 - y0 - 0.16, 1.14, 0.01); [0.3, 0.85].forEach(z => { b.zyl("metall", "#8d949a", [a0 - 0.055, y0 + 0.1, s * z], [a0 - 0.055, y1 - 0.12, s * z], 0.018, 0.018, 7); b.kiste("metall", "#5b6168", a0 - 0.07, y0 + 0.75, s * (z - 0.07), 0.03, 0.05, 0.2, 0.01); }); });
        /* Kühlgerät */
        b.kiste("lack", "#e4e6e3", a1 + 0.2, 3.05, 0, 0.4, 0.62, 1.7, 0.06); if (q) for (let i = 0; i < 6; i++) b.kiste("matt", "#59606a", a1 + 0.405, 2.84 + i * 0.08, 0, 0.012, 0.03, 1.3);
      }
      b.beide(s => { kotfluegel(b, cR, R, s); b.kiste("matt", "#8b929a", -0.1, 0.72, s * 1.14, 2.9, 0.07, 0.04, 0.01); b.kiste("matt", "#8b929a", -0.1, 0.5, s * 1.14, 2.9, 0.07, 0.04, 0.01); [-1.2, 0, 1.1].forEach(x => b.kiste("matt", "#5b6168", x, 0.7, s * 1.12, 0.05, 0.6, 0.03)); if (q) [-4.2, -1.3, 0.3, 1.8].forEach(x => b.kiste("licht", "#ff9d23", x, 1.0, s * 1.215, 0.1, 0.04, 0.02, 0.006)); });
      b.zyl("metall", "#c3cad0", [0.6, 0.68, 0.82], [1.7, 0.68, 0.82], 0.28, 0.28, 20); [0.8, 1.5].forEach(x => b.zyl("matt", "#26282b", [x, 0.68, 0.82], [x + 0.05, 0.68, 0.82], 0.287, 0.287, 20)); b.kiste("matt", "#3a3e44", 1.1, 0.7, -0.84, 0.8, 0.4, 0.5, 0.03); b.zyl("metall", "#6c737a", [2.42, 0.9, 1.0], [2.42, 2.9, 1.0], 0.06, 0.06, 10);
      const f = b.fertig(); raeder(f, q, rad, [[cF, R, 0.3, 1.05], [cR, R, 0.27, 1.08, 1]]); return f;
    }, [0, 34, 95]));
    return { g, tick: dreh(rad), laenge: 9.6, lichter: { vorn: [[xf + 0.06, 0.66, -0.94], [xf + 0.06, 0.66, 0.94]], hinten: [[a0 - 0.06, 0.72, -0.98], [a0 - 0.06, 0.72, 0.98]] } };
  };
  AV.feuerwehr = function (o = {}) {
    const col = o.farbe || "#e8352b", g = new T.Group(), rad = [], xf = 4.3, R = 0.5, cR = -2.35, a0 = -4.2, a1 = 1.2, y0 = 0.75, y1 = 3.0, text = schrift("FEUERWEHR", "#ffffff", 768, 110, "bold 94px Arial"), n118 = schrift("118", "#ffffff", 256, 130, "bold 120px Arial");
    g.add(AV.stufen(q => {
      const b = new Bau(q), cF = fuehrerhaus(b, q, xf, 3.05, col, { zwei: "#fdfdfb", unten: "#fdfdfb", sonnenblende: false, schild: "ZH 118 118", fahrer: { jacke: "#2b2f45", helm: "velo", helmfarbe: "#f4e23a", kragen: "#f4ee3a" } }), m = (a0 + a1) / 2, L = a1 - a0;
      const mann = (x, z, i) => { const p = AV.person({ q: Math.min(q, 1), gross: 0.93, jacke: "#2b2f45", hose: "#2b2f45", helm: "velo", helmfarbe: "#f4e23a", kragen: "#f4ee3a", haut: HAUT[i] }); AV.sitzen(p, { hx: 0, hy: 0.6, neig: 0, hand: [0.34, 0.68], fussL: [0.45, 0.14], fussR: [0.45, 0.14] }); AV.einbauen(b, p, x, 0.9, z); }; mann(xf - 1.38, 0.62, 1); mann(xf - 2.55, 0.62, 2); mann(xf - 2.55, 0, 3); mann(xf - 2.55, -0.62, 0); b.kiste("matt", "#454a52", xf - 2.55, 1.22, 0, 0.42, 0.34, 2.0, 0.04); b.kiste("matt", "#454a52", xf - 2.81, 1.72, 0, 0.12, 0.7, 2.0, 0.04); b.kiste("matt", "#454a52", xf - 1.38, 1.22, 0.62, 0.42, 0.34, 0.5, 0.04); b.kiste("matt", "#454a52", xf - 1.64, 1.72, 0.62, 0.12, 0.7, 0.5, 0.04);
      rahmen(b, a0 + 0.1, 3); heck(b, a0, q, "ZH 118 118");
      /* Geräteaufbau: Rahmen, Rollläden, einer steht offen */
      b.kiste("lack", col, m, y1 - 0.12, 0, L, 0.26, 2.44, 0.04); b.kiste("lack", col, m, 1.06, 0, L, 0.2, 2.44, 0.03); b.kiste("matt", "#4a4f55", m, 2, 0, L - 0.1, 1.8, 0.5); const n = 3, br = (L - 0.12) / n;
      b.beide(s => {
        for (let i = 0; i <= n; i++) b.kiste("lack", col, a0 + 0.06 + i * br, 2.0, s * 1.15, 0.13, 1.9, 0.14, 0.02);
        for (let i = 0; i < n; i++) {
          const x = a0 + 0.06 + br * (i + 0.5), offen = s > 0 && i === 1, u = offen ? 2.55 : 1.18, t = 2.76, z = s * 1.17;
          b.kiste("metall", "#c3cad0", x, (u + t) / 2, z, br - 0.13, t - u, 0.03); const k = q ? Math.round((t - u) / 0.09) : 0; for (let j = 1; j < k; j++) b.kiste("matt", "#8b929a", x, u + ((t - u) * j) / k, z + s * 0.016, br - 0.14, 0.012, 0.006); b.kiste("matt", "#26282b", x, u + 0.03, z + s * 0.022, br - 0.3, 0.035, 0.03, 0.01);
          if (offen) { b.kiste("matt", "#8b929a", x, 1.85, s * 0.72, br - 0.14, 0.04, 0.9); b.kiste("licht", "#fffbe8", x, 2.48, s * 0.9, br - 0.4, 0.03, 0.05); [-0.45, 0, 0.45].forEach((d, j) => b.bei(x + d, 1.4, s * 0.95, 0, 0, 0, 1, () => { [0.17, 0.12, 0.07].forEach(r => b.ring("matt", ["#e9e2cc", "#c94f3d", "#e9e2cc"][j], 0, 0, 0, r, 0.028, PI * 2, 0, 20, 6)); b.zyl("metall", "#c9ced3", [0, 0, -0.05], [0, 0, 0.05], 0.045, 0.045, 10); })); b.zyl("lack", "#e23b3b", [x - 0.45, 1.88, s * 0.9], [x - 0.45, 2.3, s * 0.9], 0.09, 0.09, 14); b.zyl("lack", "#e23b3b", [x - 0.2, 1.88, s * 0.9], [x - 0.2, 2.3, s * 0.9], 0.09, 0.09, 14); [-0.45, -0.2].forEach(d => { b.zyl("matt", "#26282b", [x + d, 2.3, s * 0.9], [x + d, 2.38, s * 0.9], 0.03, 0.03, 8); b.kiste("matt", "#ffffff", x + d, 2.1, s * 0.99, 0.09, 0.12, 0.01); }); b.kiste("matt", "#ffb020", x + 0.35, 2.04, s * 0.9, 0.5, 0.32, 0.3, 0.05); b.kiste("matt", "#26282b", x + 0.35, 2.24, s * 0.9, 0.3, 0.05, 0.05, 0.02); }
        }
        for (let i = 0; i < 22; i++) b.gitter("lack", i % 2 ? "#ffffff" : "#e8352b", [[a0 + (i * L) / 22, a0 + ((i + 1) * L) / 22], [a0 + (i * L) / 22 + 0.1, a0 + ((i + 1) * L) / 22 + 0.1]].map((e, j) => e.map(X => [Math.min(X, a1), j ? 1.13 : 1.0, s * 1.226])));
        b.bild(text, m, 2.88, s * 1.228, 2.5, 0.22, s > 0 ? 0 : PI, klar); b.bild(n118, xf - 2.05, 1.3, s * 1.232, 0.7, 0.32, s > 0 ? 0 : PI, klar); kotfluegel(b, cR, R, s); b.kiste("lack", col, 0.1, 0.78, s * 1.1, 2.0, 0.4, 0.22, 0.03); b.kiste("lack", col, -3.6, 0.8, s * 1.1, 0.95, 0.4, 0.22, 0.03); b.zyl("metall", "#c9ced3", [a0 + 0.1, 3.12, s * 1.12], [a1 - 0.1, 3.12, s * 1.12], 0.02, 0.02, 7); for (let i = 0; i < 5; i++) b.zyl("metall", "#c9ced3", [a0 + 0.2 + i * 1.25, 3.0, s * 1.12], [a0 + 0.2 + i * 1.25, 3.12, s * 1.12], 0.016, 0.016, 6);
      });
      /* Heck: Rollladen, Schlauchhaspel, Tritt */
      b.kiste("lack", col, a0, 2, 0, 0.06, 1.95, 2.36); b.kiste("metall", "#c3cad0", a0 - 0.03, 2.2, 0, 0.03, 1.2, 1.5); if (q) for (let j = 1; j < 13; j++) b.kiste("matt", "#8b929a", a0 - 0.047, 1.6 + j * 0.092, 0, 0.006, 0.012, 1.5); b.zyl("matt", "#c94f3d", [a0 - 0.32, 1.25, -0.5], [a0 - 0.32, 1.25, 0.5], 0.24, 0.24, 24); if (q) for (let i = 0; i < 9; i++) b.bei(a0 - 0.32, 1.25, -0.44 + i * 0.11, 0, 0, 0, 1, () => b.ring("matt", "#a5392c", 0, 0, 0, 0.245, 0.016, PI * 2, 0, 24, 5)); b.beide(s => { b.ring("metall", "#c9ced3", a0 - 0.32, 1.25, s * 0.53, 0.33, 0.025, PI * 2, 0, 26, 6); for (let i = 0; i < 4; i++) { const a = (i * PI) / 4; b.zyl("metall", "#c9ced3", [a0 - 0.32 - Math.cos(a) * 0.32, 1.25 - Math.sin(a) * 0.32, s * 0.53], [a0 - 0.32 + Math.cos(a) * 0.32, 1.25 + Math.sin(a) * 0.32, s * 0.53], 0.012, 0.012, 5); } b.kiste("matt", "#5b6168", a0 - 0.18, 1.12, s * 0.58, 0.36, 0.06, 0.05); });
      /* Leiter auf dem Dach mit Drehkranz */
      b.zyl("metall", "#9aa1a8", [-3.3, 3.0, 0], [-3.3, 3.2, 0], 0.55, 0.5, 26); b.kiste("lack", col, -3.3, 3.3, 0, 0.9, 0.22, 0.86, 0.04);
      [[-3.7, 3.45, 4.3, 3.5, 0.42], [-3.2, 3.62, 4.6, 3.66, 0.33]].forEach(([xa, ya, xb, yb, w]) => { b.beide(s => { b.zyl("metall", "#d5dade", [xa, ya, s * w], [xb, yb, s * w], 0.032, 0.032, 7); b.zyl("metall", "#d5dade", [xa, ya + 0.22, s * w], [xb, yb + 0.22, s * w], 0.022, 0.022, 7); if (q) for (let i = 0; i < 16; i++) { const u = i / 16, v = (i + 1) / 16; b.zyl("metall", "#b9c0c6", [misch(xa, xb, u), misch(ya, yb, u), s * w], [misch(xa, xb, v), misch(ya, yb, v) + 0.22, s * w], 0.011, 0.011, 4); } }); for (let i = 0; i < 24; i++) { const u = (i + 0.5) / 24; b.zyl("metall", "#c3cad0", [misch(xa, xb, u), misch(ya, yb, u), -w], [misch(xa, xb, u), misch(ya, yb, u), w], 0.017, 0.017, 6); } }); b.kiste("metall", "#5b6168", 3.55, 3.1, 0, 0.12, 0.75, 0.9, 0.02);
      blaubalken(b, q, xf - 0.62, 2.8, 2.0); b.beide(s => { blinkkugel(b, a0 + 0.22, 3.0, s * 0.95); b.zyl("lack", "#e5c55a", [xf - 0.75, 2.93, s * 0.42], [xf - 0.25, 2.93, s * 0.42], 0.03, 0.07, 12); b.kiste("licht", "#2f6fff", xf + 0.03, 1.0, s * 0.62, 0.03, 0.08, 0.16, 0.01); });
      const f = b.fertig(); raeder(f, q, rad, [[cF, R, 0.3, 1.05], [cR, R, 0.27, 1.08, 1]]); return f;
    }, [0, 34, 95]));
    return { g, tick: dreh(rad), laenge: 8.9, lichter: { vorn: [[xf + 0.06, 0.66, -0.94], [xf + 0.06, 0.66, 0.94]], hinten: [[a0 - 0.06, 0.72, -0.98], [a0 - 0.06, 0.72, 0.98]], blau: [[xf - 0.62, 2.95, -0.66], [xf - 0.62, 2.95, 0.66], [a0 + 0.22, 3.12, -0.95], [a0 + 0.22, 3.12, 0.95]] } };
  };
})();
