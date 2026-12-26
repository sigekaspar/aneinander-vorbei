/* Velo, Motorrad, Auto (Kompakt / Kombi), Stadtbus – mit durchsichtigen Scheiben und Innenraum */
(function () {
  AV.Bau.prototype.fahrzeug = true;
  const T = THREE, { Bau, dunkler } = AV, PI = Math.PI;
  const kennz = {};
  const schild = t => kennz[t] || (kennz[t] = AV.leinwand(256, 56, (x, w, h) => {
    x.fillStyle = "#fff"; x.fillRect(0, 0, w, h);
    x.strokeStyle = "#333"; x.lineWidth = 3; x.strokeRect(2, 2, w - 4, h - 4);
    x.fillStyle = "#d8232a"; x.fillRect(9, 12, 26, 32);
    x.fillStyle = "#fff"; x.fillRect(19, 18, 6, 20); x.fillRect(12, 25, 20, 6);
    x.fillStyle = "#111"; x.font = "bold 42px Arial"; x.textBaseline = "middle"; x.fillText(t, 46, 30);
  }));
  const linse = (b, x, y, z, r, col = "#fff7d6") => {
    b.huelle("metall", "#e8edf2", [[x - r * 0.9, y, z, r * 0.45, r * 0.45], [x - r * 0.3, y, z, r * 0.88, r * 0.88], [x, y, z, r, r]], "x", 2, 18, false);
    b.kugel("licht", col, x - r * 0.45, y, z, r * 0.4, r * 0.4, r * 0.4, 10);
    b.huelle("glas", "#ffffff", [[x, y, z, r, r], [x + r * 0.18, y, z, r * 0.7, r * 0.7], [x + r * 0.24, y, z, 0.002, 0.002]], "x", 2, 18, false);
  };

  /* ================= Velo ================= */
  const veloRad = (q, R) => {
    const b = new Bau(q);
    b.ring("rad", "#26272a", 0, 0, 0, R - 0.017, 0.018, PI * 2, 0, 44, 10);
    b.ring("rad", "#c9a27a", 0, 0, 0, R - 0.03, 0.0155, PI * 2, 0, 44, 6);
    b.ring("metall", "#d5dade", 0, 0, 0, R - 0.046, 0.0115, PI * 2, 0, 44, 6);
    b.zyl("metall", "#b9c0c6", [0, 0, -0.045], [0, 0, 0.045], 0.017, 0.017, 12);
    b.beide(s => b.zyl("metall", "#dfe4e8", [0, 0, s * 0.03], [0, 0, s * 0.034], 0.03, 0.03, 16));
    const n = [10, 18, 32][q];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2, s = i % 2 ? 1 : -1, d = (i % 4 < 2 ? 1 : -1) * 0.5;
      b.zyl("metall", "#e6eaee", [Math.cos(a + d) * 0.028, Math.sin(a + d) * 0.028, s * 0.032], [Math.cos(a) * (R - 0.05), Math.sin(a) * (R - 0.05), 0], 0.0014, 0.0014, 3, true);
    }
    if (q) [0.6, 0.6 + PI].forEach(a => b.bei(Math.cos(a) * R * 0.62, Math.sin(a) * R * 0.62, 0, 0, 0, a, 1, () => b.kiste("licht", "#ffb63d", 0, 0, 0, 0.07, 0.022, 0.012)));
    return b.fertig();
  };
  AV.velo = function (o = {}) {
    const R = 0.345, col = o.farbe || "#e2463b", HR = -0.5, VR = 0.57, g = new T.Group(), rad = [], kurbel = [];
    g.add(AV.stufen(q => {
      const b = new Bau(q), BB = [-0.06, 0.285, 0], S = [-0.2, 0.79, 0], K1 = [0.355, 0.86, 0], K2 = [0.395, 0.71, 0];
      const r = (a, c, d = 0.016, f = col) => b.zyl("lack", f, a, c, d, d, 12);
      /* Rahmen */
      r(BB, S, 0.0165); r(S, K1, 0.0155); r(BB, K2, 0.02); r([0.345, 0.9, 0], [0.4, 0.69, 0], 0.021);
      b.beide(s => {
        r([-0.06, 0.285, s * 0.03], [HR, R, s * 0.062], 0.0095);
        r([-0.19, 0.76, s * 0.014], [HR, R, s * 0.062], 0.0085);
        b.kiste("metall", "#8f979e", HR, R, s * 0.062, 0.05, 0.04, 0.008, 0.003);
        /* Gabel */
        b.rohr("lack", col, [[0.405, 0.69, s * 0.03], [0.43, 0.62, s * 0.048], [0.5, 0.46, s * 0.052], [VR, R, s * 0.054]], 0.0125, 12, 8);
        b.zyl("metall", "#c5ccd2", [HR, R, s * 0.05], [HR, R, s * 0.085], 0.009, 0.009, 8);
        b.zyl("metall", "#c5ccd2", [VR, R, s * 0.05], [VR, R, s * 0.075], 0.009, 0.009, 8);
      });
      b.kiste("lack", col, 0.405, 0.695, 0, 0.05, 0.03, 0.085, 0.012);
      b.zyl("metall", "#9aa2a9", [-0.06, 0.285, -0.05], [-0.06, 0.285, 0.05], 0.024, 0.024, 14);
      /* Sattel */
      b.zyl("metall", "#d5dade", S, [-0.222, 0.93, 0], 0.0135, 0.0135, 10);
      b.huelle("matt", "#3b2417", [[-0.36, 0.965, 0, 0.012, 0.05], [-0.33, 0.967, 0, 0.026, 0.085], [-0.25, 0.963, 0, 0.026, 0.078], [-0.16, 0.965, 0, 0.021, 0.036], [-0.07, 0.962, 0, 0.016, 0.02], [-0.055, 0.96, 0, 0.006, 0.008]], "x", 2.2, 16);
      if (q) b.beide(s => b.rohr("metall", "#cfd5da", [[-0.33, 0.93, s * 0.03], [-0.22, 0.922, s * 0.02], [-0.11, 0.945, s * 0.01]], 0.0035, 8, 4));
      /* Lenker */
      const eigen = o.ich && q === 2; if (eigen) AV.lenkerVelo(b, col); else b.zyl("metall", "#d5dade", [0.345, 0.9, 0], [0.325, 1.0, 0], 0.0125, 0.0125, 10);
      if (!eigen) b.beide(s => {
        b.rohr("metall", "#d5dade", [[0.325, 1.0, 0], [0.35, 1.005, s * 0.09], [0.34, 1.025, s * 0.2], [0.24, 1.035, s * 0.285]], 0.0115, 18, 8);
        b.rohr("matt", "#2a1c14", [[0.285, 1.032, s * 0.258], [0.2, 1.036, s * 0.305]], 0.0165, 4, 10);
        b.rohr("metall", "#c9d0d5", [[0.335, 1.015, s * 0.215], [0.33, 0.995, s * 0.26], [0.26, 0.99, s * 0.3]], 0.005, 8, 5);
        if (q === 2) b.rohr("matt", "#222", [[0.335, 1.015, s * 0.2], [0.42, 1.0, s * 0.1], [0.42, 0.88, s * 0.02], [s > 0 ? 0.2 : 0.42, 0.78, s * 0.02]], 0.0028, 14, 4);
      });
      if (q) {
        if (!eigen) b.kugel("metall", "#f0d060", 0.345, 1.04, -0.11, 0.022, 0.018, 0.022, 12);
        /* Bremsen, Licht */
        b.beide(s => {
          b.kiste("matt", "#2a2a2a", 0.505, 0.665, s * 0.026, 0.05, 0.014, 0.01, 0.004);
          b.kiste("matt", "#2a2a2a", -0.35, 0.64, s * 0.026, 0.05, 0.014, 0.01, 0.004);
        });
      }
      linse(b, 0.475, 0.83, 0, 0.033);
      b.zyl("matt", "#333", [0.4, 0.83, 0], [0.45, 0.83, 0], 0.02, 0.03, 12);
      b.kiste("licht", "#ff2d22", -0.875, 0.72, 0, 0.018, 0.035, 0.07, 0.006);
      /* Schutzbleche */
      const blech = (x, a0, a1) => b.flaeche("lack", col, (u, w) => {
        const a = AV.misch(a0, a1, u), z = (w - 0.5) * 2, rr = R + 0.022 - z * z * 0.013;
        return [x + Math.cos(a) * rr, R + Math.sin(a) * rr, z * 0.028];
      }, b.s(26), 4);
      blech(HR, 0.55, 3.25);
      blech(VR, 0.35, 2.75);
      if (q) {
        b.beide(s => {
          b.rohr("metall", "#cfd5da", [[HR, R, s * 0.07], [HR - 0.36, R + 0.08, s * 0.026]], 0.0025, 2, 4);
          b.rohr("metall", "#cfd5da", [[VR, R, s * 0.065], [VR - 0.32, R + 0.17, s * 0.026]], 0.0025, 2, 4);
        });
      }
      /* Gepäckträger mit Taschen */
      b.beide(s => {
        b.rohr("metall", "#3a3d41", [[-0.27, 0.745, s * 0.055], [-0.5, 0.748, s * 0.06], [-0.84, 0.748, s * 0.05]], 0.0055, 8, 6);
        b.rohr("metall", "#3a3d41", [[HR, R + 0.02, s * 0.075], [-0.54, 0.6, s * 0.075], [-0.6, 0.745, s * 0.058]], 0.0045, 6, 5);
        b.huelle("matt", o.tasche || "#2f6b57", [[0.4, -0.6, s * 0.135, 0.12, 0.045], [0.44, -0.6, s * 0.14, 0.15, 0.058], [0.7, -0.6, s * 0.14, 0.17, 0.062], [0.755, -0.6, s * 0.13, 0.165, 0.045]], "y", 4, 18);
        b.kiste("licht", "#e9edf0", -0.6, 0.5, s * 0.202, 0.13, 0.02, 0.004);
      });
      for (let i = 0; i < 4; i++) b.zyl("metall", "#3a3d41", [-0.34 - i * 0.15, 0.748, -0.057], [-0.34 - i * 0.15, 0.748, 0.057], 0.004, 0.004, 5);
      /* Korb vorne */
      if (o.korb) {
        for (let i = 0; i <= 6; i++) {
          const y = 0.93 + i * 0.032, f = 0.8 + i * 0.035;
          b.rohr("matt", "#b98548", [[0.44, y, -0.16 * f], [0.44 + 0.25 * f, y, -0.15 * f], [0.44 + 0.25 * f, y, 0.15 * f], [0.44, y, 0.16 * f], [0.44, y, -0.16 * f]], 0.008, 18, 5);
        }
        b.kiste("matt", "#a87439", 0.55, 0.92, 0, 0.21, 0.012, 0.25);
        b.kugel("matt", "#d9462f", 0.52, 1.02, 0.03, 0.05); b.kugel("matt", "#7fb548", 0.6, 1.02, -0.04, 0.05); b.kiste("matt", "#e5b96a", 0.53, 1.1, -0.05, 0.06, 0.28, 0.06, 0.025);
      }
      /* Kette, Ritzel */
      b.zyl("metall", "#7b838a", [HR, R, 0.045], [HR, R, 0.053], 0.037, 0.037, 16);
      b.rohr("metall", "#4d5358", [[-0.06, 0.373, 0.047], [HR, R + 0.036, 0.047], [HR - 0.036, R, 0.047], [HR, R - 0.036, 0.047], [-0.06, 0.197, 0.047], [0.028, 0.285, 0.047], [-0.06, 0.373, 0.047]], 0.0045, 40, 4);
      b.bei(0.085, 0.5, 0, 0, 0, 0.75, 1, () => { b.zyl("lack", "#f4f4f4", [-0.09, 0.05, 0], [0.09, 0.05, 0], 0.034, 0.034, 14); b.zyl("matt", "#222", [0.09, 0.05, 0], [0.12, 0.05, 0], 0.016, 0.014, 10); });
      const f = b.fertig();
      [HR, VR].forEach(x => { const w = veloRad(q, R); w.position.set(x, R, 0); f.add(w); rad.push(w); });
      /* Kurbel */
      const k = new Bau(q);
      k.zyl("metall", "#c5ccd2", [0, 0, 0.044], [0, 0, 0.05], 0.088, 0.088, 28, true);
      k.ring("metall", "#b2bac1", 0, 0, 0.047, 0.084, 0.005, PI * 2, 0, 28, 4);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; k.zyl("metall", "#c5ccd2", [0, 0, 0.047], [Math.cos(a) * 0.083, Math.sin(a) * 0.083, 0.047], 0.006, 0.006, 4); }
      k.beide(s => {
        k.zyl("metall", "#aeb6bd", [0, 0, s * 0.062], [s * 0.17, 0, s * 0.072], 0.012, 0.01, 8);
        k.kiste("matt", "#26282b", s * 0.17, 0, s * 0.12, 0.085, 0.022, 0.085, 0.006);
      });
      const kg = k.fertig(); kg.position.set(-0.06, 0.285, 0); f.add(kg); kurbel.push(kg);
      return f;
    }, [0, 14, 45]));
    let P = null;
    if (o.fahrer !== null) {
      P = AV.person(Object.assign({ helm: "velo", jacke: "#f2b632", hose: "#39517a", zopf: true, rucksack: "#c43c54" }, o.fahrer));
      g.add(P);
    }
    const tick = weg => {
      const a = -weg / R, k = a * 0.42;
      rad.forEach(r => (r.rotation.z = a));
      kurbel.forEach(r => (r.rotation.z = k));
      if (P) {
        const f = s => [-0.06 + s * Math.cos(k) * 0.17 - 0.05, 0.285 + s * Math.sin(k) * 0.17 + 0.015];
        AV.sitzen(P, { hx: -0.235, hy: 1.075, neig: 0.3, hand: [0.225, 1.06], fussR: f(1), fussL: f(-1), breit: 0.17 });
      }
    };
    tick(0);
    const fz = { g, person: P }; return { g, tick, R, laenge: 1.8, ...(o.ich ? AV.veloSitz(fz) : {}), person: P, lichter: { vorn: [[0.52, 0.83, 0]], hinten: [[-0.9, 0.72, 0]] } };
  };

  /* ================= Motorrad ================= */
  const motoRad = (q, R, w) => {
    const b = new Bau(q);

    const prof = [[-w / 2, R * 0.77], [-w / 2 * 1.04, R * 0.86], [-w / 2 * 0.82, R * 0.95], [-w * 0.2, R], [w * 0.2, R], [w / 2 * 0.82, R * 0.95], [w / 2 * 1.04, R * 0.86], [w / 2, R * 0.77]];
    b.flaeche("rad", "#1f2022", (u, v) => { const p = prof[Math.round(v * 7)], a = u * PI * 2; return [Math.cos(a) * p[1], Math.sin(a) * p[1], p[0]]; }, b.s(40), 7);
    if (q === 2) for (let i = 0; i < 26; i++) { const a = (i / 26) * PI * 2; b.beide(s => b.bei(Math.cos(a) * R * 0.985, Math.sin(a) * R * 0.985, s * w * 0.24, 0, 0, a + PI / 2, 1, () => b.kiste("rad", "#0c0c0d", 0, 0, 0, 0.012, 0.012, w * 0.4))); }
    b.zyl("metall", "#33373c", [0, 0, -w * 0.46], [0, 0, w * 0.46], R * 0.785, R * 0.785, 36, true);
    b.beide(s => b.ring("metall", "#c23a2e", 0, 0, s * w * 0.46, R * 0.77, 0.007, PI * 2, 0, 36, 5));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * PI * 2;
      [-0.16, 0.16].forEach(d => b.zyl("lack", "#3b3f45", [Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0], [Math.cos(a + d) * R * 0.77, Math.sin(a + d) * R * 0.77, 0], 0.016, 0.011, 7));
    }
    b.zyl("metall", "#aeb5bb", [0, 0, -w * 0.62], [0, 0, w * 0.62], 0.038, 0.038, 16);
    b.beide(s => {
      b.zyl("metall", "#cfd4d8", [0, 0, s * w * 0.62], [0, 0, s * (w * 0.62 + 0.005)], R * 0.5, R * 0.5, 30);
      b.zyl("matt", "#4a4e53", [0, 0, s * (w * 0.62 + 0.004)], [0, 0, s * (w * 0.62 + 0.008)], R * 0.3, R * 0.3, 20);
      if (q === 2) for (let i = 0; i < 18; i++) { const a = i * 0.7, r = R * (0.36 + (i % 3) * 0.05); b.zyl("matt", "#30343a", [Math.cos(a) * r, Math.sin(a) * r, s * (w * 0.62 + 0.004)], [Math.cos(a) * r, Math.sin(a) * r, s * (w * 0.62 + 0.0065)], 0.005, 0.005, 6); }
    });
    return b.fertig();
  };
  AV.motorrad = function (o = {}) {
    const R = 0.315, col = o.farbe || "#1f6fc4", HR = -0.72, VR = 0.76, g = new T.Group(), rad = [];
    g.add(AV.stufen(q => {
      const b = new Bau(q), D = "#26292d";
      /* Rahmen */
      b.beide(s => {
        b.rohr("lack", o.rahmen || "#c23a2e", [[0.42, 0.86, s * 0.03], [0.2, 0.74, s * 0.12], [-0.15, 0.6, s * 0.13], [-0.27, 0.4, s * 0.11]], 0.021, 16, 8);
        b.rohr("lack", o.rahmen || "#c23a2e", [[0.43, 0.8, s * 0.03], [0.34, 0.5, s * 0.1], [0.22, 0.24, s * 0.12], [-0.2, 0.23, s * 0.12], [-0.27, 0.4, s * 0.11]], 0.017, 18, 8);
        b.rohr("lack", D, [[-0.2, 0.62, s * 0.11], [-0.55, 0.76, s * 0.1], [-0.82, 0.83, s * 0.08]], 0.015, 10, 7);
        /* Schwinge */
        b.rohr("metall", "#9ba2a8", [[-0.24, 0.38, s * 0.1], [-0.5, 0.35, s * 0.125], [HR, R, s * 0.125]], 0.026, 8, 8);
        /* Gabel */
        const f = (t, z) => [0.46 + (VR - 0.46) * t, 0.93 + (R - 0.93) * t, z];
        b.zyl("metall", "#d9b45a", f(0.02, s * 0.105), f(0.55, s * 0.105), 0.027, 0.027, 14);
        b.zyl("metall", "#e4e8eb", f(0.5, s * 0.105), f(0.97, s * 0.105), 0.02, 0.02, 12);
        b.kiste("matt", "#33373b", VR, R, s * 0.105, 0.07, 0.08, 0.045, 0.012);
        b.bei(VR - 0.13, R + 0.09, s * 0.09, 0, 0, 0.6, 1, () => b.kiste("lack", "#c9a13a", 0, 0, 0, 0.055, 0.12, 0.05, 0.012));
      });
      [0.06, 0.24].forEach(t => b.bei(0.46 + 0.3 * t, 0.93 - 0.615 * t, 0, 0, 0, 0.45, 1, () => b.kiste("lack", D, -0.01, 0, 0, 0.09, 0.03, 0.27, 0.012)));
      /* Motor: Block, zwei Zylinder mit Kühlrippen, Deckel */
      b.kiste("metall", "#8d949a", -0.02, 0.36, 0, 0.44, 0.24, 0.25, 0.05);
      b.beide(s => {
        b.zyl("metall", "#b5bcc2", [0.08, 0.35, s * 0.12], [0.08, 0.35, s * 0.165], 0.1, 0.088, 24);
        b.zyl("metall", "#a4abb1", [-0.13, 0.36, s * 0.12], [-0.13, 0.36, s * 0.155], 0.072, 0.062, 20);
        if (q === 2) for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; b.zyl("metall", "#4a4f55", [0.08 + Math.cos(a) * 0.084, 0.35 + Math.sin(a) * 0.084, s * 0.12], [0.08 + Math.cos(a) * 0.084, 0.35 + Math.sin(a) * 0.084, s * 0.166], 0.007, 0.007, 6); }
      });
      [[0.14, -0.35], [-0.08, 0.32]].forEach(([x, rz]) => b.bei(x, 0.45, 0, 0, 0, rz, 1, () => {
        b.zyl("metall", "#6c737a", [0, 0, 0], [0, 0.2, 0], 0.072, 0.072, 16);
        for (let i = 0; i < [3, 5, 9][q]; i++) b.kiste("metall", "#aab1b7", 0, 0.03 + (i * 0.15) / [3, 5, 9][q], 0, 0.185, 0.007, 0.2, 0.004);
        b.kiste("metall", "#c4cad0", 0, 0.215, 0, 0.17, 0.055, 0.19, 0.02);
        if (q) b.rohr("matt", "#1c1c1c", [[0, 0.2, 0.09], [0.02, 0.25, 0.12], [0.05, 0.3, 0.07]], 0.006, 8, 5);
      }));
      /* Kühler */
      b.bei(0.36, 0.53, 0, 0, 0, -0.18, 1, () => {
        b.kiste("matt", "#1d1f22", 0, 0, 0, 0.035, 0.24, 0.29, 0.01);
        if (q === 2) for (let i = 0; i < 12; i++) b.kiste("metall", "#5b6168", 0.02, -0.1 + i * 0.018, 0, 0.005, 0.005, 0.26);
      });
      /* Auspuff */
      b.rohr("metall", "#c9b18a", [[0.2, 0.55, 0.09], [0.32, 0.45, 0.13], [0.3, 0.25, 0.14], [0.05, 0.18, 0.15], [-0.3, 0.22, 0.17], [-0.48, 0.32, 0.19]], 0.023, 26, 10);
      b.huelle("metall", "#aab0b6", [[-0.95, 0.5, 0.2, 0.05, 0.045], [-0.9, 0.485, 0.2, 0.06, 0.055], [-0.6, 0.38, 0.2, 0.06, 0.055], [-0.48, 0.325, 0.19, 0.03, 0.03]], "x", 2, 18);
      b.zyl("matt", "#0c0c0c", [-0.952, 0.501, 0.2], [-0.958, 0.503, 0.2], 0.032, 0.032, 14);
      /* Tank */
      b.huelle("lack", col, [[-0.17, 0.79, 0, 0.055, 0.085], [-0.08, 0.83, 0, 0.1, 0.125], [0.1, 0.865, 0, 0.13, 0.165], [0.26, 0.875, 0, 0.125, 0.168], [0.36, 0.86, 0, 0.09, 0.13], [0.4, 0.85, 0, 0.04, 0.07]], "x", 2.5, 26);
      b.flaeche("lack", "#f3f3f0", (u, w) => { const x = 0.0 + u * 0.3; return [x, 0.985 + Math.sin(u * PI) * 0.013 - w * 0 , (w - 0.5) * 0.045]; }, 8, 1);
      b.zyl("metall", "#dfe3e6", [0.19, 0.985, 0], [0.19, 1.006, 0], 0.034, 0.03, 18);
      /* Sitzbank, Heck */
      b.huelle("matt", "#1f2023", [[-0.78, 0.92, 0, 0.022, 0.07], [-0.72, 0.915, 0, 0.04, 0.1], [-0.52, 0.895, 0, 0.042, 0.115], [-0.46, 0.865, 0, 0.045, 0.125], [-0.3, 0.83, 0, 0.045, 0.145], [-0.16, 0.835, 0, 0.045, 0.105], [-0.1, 0.84, 0, 0.02, 0.05]], "x", 2.8, 20);
      if (q === 2) b.beide(s => b.rohr("matt", col, [[-0.74, 0.945, s * 0.07], [-0.5, 0.925, s * 0.09], [-0.3, 0.865, s * 0.115], [-0.17, 0.872, s * 0.08]], 0.003, 14, 4));
      b.huelle("lack", col, [[-0.93, 0.915, 0, 0.018, 0.05], [-0.85, 0.89, 0, 0.045, 0.095], [-0.6, 0.835, 0, 0.055, 0.13], [-0.36, 0.77, 0, 0.055, 0.135], [-0.24, 0.74, 0, 0.03, 0.1]], "x", 2.6, 20);
      b.kiste("licht", "#ff2a1f", -0.93, 0.89, 0, 0.02, 0.035, 0.12, 0.008);
      /* Kotflügel */
      b.flaeche("lack", col, (u, w) => { const a = AV.misch(0.45, 2.75, u), z = (w - 0.5) * 2, r = R + 0.028 - z * z * 0.02; return [VR + Math.cos(a) * r, R + Math.sin(a) * r, z * 0.072]; }, b.s(24), 6);
      b.rohr("matt", D, [[-0.85, 0.84, 0], [-0.99, 0.72, 0], [-1.06, 0.6, 0]], 0.02, 6, 6);
      b.kiste("matt", D, -1.06, 0.58, 0, 0.012, 0.16, 0.19, 0.005);
      b.bild(schild(o.schild || "ZH 208"), -1.07, 0.58, 0, 0.18, 0.12, -PI / 2);
      /* Scheinwerfer, Blinker, Windschild, Cockpit */
      b.huelle("lack", col, [[0.5, 0.86, 0, 0.09, 0.1], [0.58, 0.86, 0, 0.105, 0.11], [0.625, 0.86, 0, 0.1, 0.105]], "x", 2, 20);
      linse(b, 0.63, 0.86, 0, 0.092);
      b.flaeche("glas", "#bfe0f5", (u, w) => { const z = (u - 0.5) * 2; return [0.62 - w * 0.17 - z * z * 0.09, 0.95 + w * 0.3 - z * z * w * 0.05, z * (0.15 - w * 0.03)]; }, 10, 6);
      const eigen = o.ich && q === 2; if (eigen) AV.lenkerMoto(b, col); else b.kiste("matt", D, 0.5, 1.0, 0, 0.05, 0.09, 0.17, 0.02);
      b.beide(s => {
        if (!eigen) b.zyl("licht", "#f2f6f8", [0.472, 1.005, s * 0.042], [0.468, 1.005, s * 0.042], 0.032, 0.032, 18);
        b.zyl("matt", D, [0.5, 0.84, s * 0.1], [0.5, 0.84, s * 0.18], 0.008, 0.008, 6);
        b.kugel("licht", "#ff9d23", 0.505, 0.84, s * 0.2, 0.034, 0.02, 0.024, 10);
        b.zyl("matt", D, [-0.86, 0.83, s * 0.05], [-0.89, 0.83, s * 0.13], 0.008, 0.008, 6);
        b.kugel("licht", "#ff9d23", -0.895, 0.83, s * 0.15, 0.034, 0.02, 0.024, 10);
        /* Lenker, Griffe, Hebel, Spiegel */
        if (!eigen) {
        b.rohr("metall", "#3a3e43", [[0.44, 0.97, 0], [0.43, 1.0, s * 0.12], [0.36, 1.04, s * 0.25], [0.3, 1.035, s * 0.38]], 0.0125, 14, 8);
        b.rohr("matt", "#141414", [[0.325, 1.037, s * 0.32], [0.28, 1.034, s * 0.43]], 0.019, 4, 10);
        b.rohr("metall", "#d5dade", [[0.38, 1.045, s * 0.28], [0.385, 1.03, s * 0.34], [0.33, 1.025, s * 0.43]], 0.006, 8, 5);
        b.kiste("matt", D, 0.355, 1.04, s * 0.29, 0.05, 0.045, 0.05, 0.01);
        b.rohr("matt", D, [[0.37, 1.05, s * 0.28], [0.4, 1.16, s * 0.31], [0.38, 1.24, s * 0.36]], 0.007, 8, 6);
        b.huelle("lack", D, [[0.355, 1.27, s * 0.38, 0.042, 0.066], [0.375, 1.27, s * 0.38, 0.045, 0.07], [0.4, 1.27, s * 0.38, 0.02, 0.035]], "x", 2.6, 16);
        b.huelle("metall", "#eef4f8", [[0.3535, 1.27, s * 0.38, 0.037, 0.061], [0.3525, 1.27, s * 0.38, 0.001, 0.001]], "x", 2.6, 16, false); }
        /* Fussrasten */
        b.zyl("metall", "#555b61", [-0.2, 0.36, s * 0.13], [-0.2, 0.36, s * 0.25], 0.013, 0.013, 8);
        b.kiste("matt", "#1b1b1b", -0.2, 0.372, s * 0.215, 0.045, 0.014, 0.08, 0.005);
        b.zyl("metall", "#e9d25a", [-0.45, 0.4, s * 0.11], [-0.6, 0.75, s * 0.1], 0.013, 0.013, 8);
        for (let i = 0; i < (q === 2 ? 11 : 5); i++) { const t = i / (q === 2 ? 11 : 5); b.bei(-0.45 - 0.15 * t, 0.4 + 0.35 * t, s * 0.105, PI / 2, -0.4 * 0, 0, 1, () => b.ring("lack", "#c23a2e", 0, 0, 0, 0.026, 0.0055, PI * 2, 0, 14, 5)); }
      });
      /* Kette, Seitenständer */
      b.rohr("metall", "#5b5f55", [[-0.14, 0.43, -0.145], [HR, R + 0.09, -0.145], [HR - 0.09, R, -0.145], [HR, R - 0.09, -0.145], [-0.14, 0.33, -0.145]], 0.008, 28, 4);
      b.zyl("metall", "#a4abb1", [HR, R, -0.14], [HR, R, -0.15], 0.095, 0.095, 24);
      b.rohr("matt", D, [[-0.05, 0.24, -0.14], [-0.3, 0.16, -0.17]], 0.01, 3, 6);
      /* Koffer */
      if (o.koffer) b.beide(s => { b.kiste("lack", "#3a3e44", -0.68, 0.66, s * 0.31, 0.44, 0.32, 0.19, 0.05); b.kiste("metall", "#c9ced3", -0.68, 0.72, s * 0.31, 0.445, 0.012, 0.195); });
      const f = b.fertig();
      [[HR, 0.18], [VR, 0.125]].forEach(([x, w]) => { const m = motoRad(q, R, w); m.position.set(x, R, 0); f.add(m); rad.push(m); });
      return f;
    }, [0, 16, 50]));
    let P = null;
    if (o.fahrer !== null) {
      P = AV.person(Object.assign({ helm: "motorrad", helmfarbe: "#f4f4f2", jacke: "#23262b", hose: "#2f343c", schuh: "#17181a", sohle: "#26272a", handschuh: "#1b1c1e", kragen: col }, o.fahrer));
      AV.sitzen(P, { hx: -0.3, hy: 1.02, neig: 0.3, hand: [0.255, 1.06], fussL: [-0.27, 0.385], fussR: [-0.27, 0.385], breit: 0.32, knieBreit: 0.42 });
      g.add(P);
    }
    return { g, tick: weg => rad.forEach(r => (r.rotation.z = -weg / R)), R, laenge: 2.2, ...(o.ich ? AV.motoSitz({ g, person: P }, (o.fahrer || {}).jacke) : {}), person: P, lichter: { vorn: [[0.72, 0.86, 0]], hinten: [[-0.96, 0.89, 0]] } };
  };

  /* ================= Autorad ================= */
  const autoRad = (q, R, w, art = 0) => {
    const b = new Bau(q), f = R * 0.66;
    const pr = [[-0.5, 0.67], [-0.52, 0.8], [-0.47, 0.93], [-0.36, 0.995], [0, 1], [0.36, 0.995], [0.47, 0.93], [0.52, 0.8], [0.5, 0.67]];
    b.flaeche("rad", "#202124", (u, v) => { const p = pr[Math.round(v * 8)], a = u * PI * 2; return [Math.cos(a) * p[1] * R, Math.sin(a) * p[1] * R, p[0] * w]; }, b.s(40), 8);
    if (q === 2) [-0.2, 0, 0.2].forEach(z => b.ring("rad", "#0b0b0c", 0, 0, z * w, R - 0.0005, 0.003, PI * 2, 0, 40, 4));
    b.zyl("metall", "#5c6268", [0, 0, -w * 0.46], [0, 0, w * 0.47], f * 0.97, f * 0.97, 32, true);
    b.ring("metall", "#d9dde1", 0, 0, w * 0.47, f, 0.009, PI * 2, 0, 36, 6);
    b.zyl("metall", "#a9afb5", [0, 0, w * 0.12], [0, 0, w * 0.15], f * 0.8, f * 0.8, 28);
    b.bei(f * 0.62, 0.02, w * 0.15, 0, 0, 0, 1, () => b.kiste("lack", "#c4382d", 0, 0, 0, 0.05, 0.12, 0.05, 0.012));
    const n = art ? 10 : 5;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2;
      b.bei(0, 0, w * 0.4, 0, 0, a, 1, () => b.huelle("metall", "#d3d8dc", [[f * 0.12, 0, 0.004, 0.022, 0.012], [f * 0.55, 0, 0.008, art ? 0.011 : 0.022, 0.011], [f * 0.98, 0, 0, art ? 0.016 : 0.036, 0.011]], "x", 3, 8));
    }
    b.zyl("metall", "#b9bfc4", [0, 0, w * 0.34], [0, 0, w * 0.46], f * 0.24, f * 0.2, 18);
    if (q) for (let i = 0; i < 5; i++) { const a = ((i + 0.5) / 5) * PI * 2; b.zyl("metall", "#63696f", [Math.cos(a) * f * 0.17, Math.sin(a) * f * 0.17, w * 0.44], [Math.cos(a) * f * 0.17, Math.sin(a) * f * 0.17, w * 0.475], 0.009, 0.009, 6); }
    return b;
  };

  AV.autoRad = autoRad;
  /* ================= Auto ================= */
  const uhren = {}, uhr = k => uhren[k] || (uhren[k] = AV.leinwand(256, 256, x => {
    x.fillStyle = "#0d1013"; x.fillRect(0, 0, 256, 256); x.translate(128, 128); x.fillStyle = x.strokeStyle = "#f2f4f5"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "bold 21px Arial";
    const n = k ? 7 : 16; for (let i = 0; i <= n; i++) { const a = (-225 + (270 * i) / n) * PI / 180, C = Math.cos(a), S = Math.sin(a), g = k || i % 2 === 0; x.strokeStyle = k && i > 5 ? "#ff4b3a" : "#f2f4f5"; x.lineWidth = g ? 5 : 3; x.beginPath(); x.moveTo(C * 116, S * 116); x.lineTo(C * (g ? 98 : 105), S * (g ? 98 : 105)); x.stroke(); if (g) x.fillText(k ? i : i * 10, C * 78, S * 78); }
    x.font = "17px Arial"; x.fillText(k ? "x1000" : "km/h", 0, 50); if (k) { x.strokeStyle = "#ff5a3a"; x.lineWidth = 6; x.beginPath(); x.moveTo(0, 0); x.lineTo(-54, -58); x.stroke(); } x.beginPath(); x.arc(0, 0, 13, 0, 7); x.fillStyle = "#30353a"; x.fill();
  }));
  let naviT; const navi = () => naviT || (naviT = AV.leinwand(512, 284, x => {
    x.fillStyle = "#cfe3b4"; x.fillRect(0, 0, 512, 284); x.fillStyle = "#6fb9dc"; x.beginPath(); x.moveTo(330, 0); x.lineTo(512, 0); x.lineTo(512, 284); x.lineTo(380, 284); x.quadraticCurveTo(330, 150, 330, 0); x.fill();
    x.lineCap = "round"; [["#fff", 26, [[250, 300], [250, 0]]], ["#fff", 16, [[0, 120], [250, 120]]], ["#fff", 16, [[250, 60], [60, 0]]]].forEach(([c, w, p]) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); p.forEach((q, i) => x[i ? "lineTo" : "moveTo"](...q)); x.stroke(); });
    x.fillStyle = "#d9cdb8"; [[60, 150, 60, 40], [150, 160, 50, 60], [160, 60, 48, 34], [40, 40, 60, 44], [60, 220, 90, 34]].forEach(r => x.fillRect(...r)); x.strokeStyle = "#2f7be0"; x.lineWidth = 13; x.beginPath(); x.moveTo(250, 215); x.lineTo(250, 0); x.stroke();
    x.fillStyle = "#1b62b5"; x.beginPath(); x.moveTo(250, 178); x.lineTo(274, 236); x.lineTo(250, 222); x.lineTo(226, 236); x.fill(); x.fillStyle = "#14324c"; x.fillRect(0, 0, 512, 48); x.fillStyle = "#fff"; x.font = "bold 28px Arial"; x.fillText("Seestrasse", 18, 34); x.fillText("7:38", 430, 34);
  }));
  AV.auto = function (o = {}) {
    const kombi = o.typ === "kombi", col = o.farbe || "#d8413a", L = kombi ? 4.7 : 4.12, xf = L / 2, xr = -xf, hw = 0.9, R = 0.325, RA = 0.385;
    const cF = xf - 0.84, cR = xr + (kombi ? 0.98 : 0.76), sill = 0.2, belt = 0.93, x1 = xf - 1.12, x2 = x1 - 0.74, x3 = kombi ? xr + 0.5 : xr + 0.72, x4 = kombi ? xr + 0.14 : xr + 0.17, dach = kombi ? 1.47 : 1.49;
    const oben = AV.linie([[xr, 0.93], [x4, 0.965], [x1, belt + 0.02], [xf - 0.5, 0.875], [xf - 0.12, 0.745], [xf, 0.67]], 0.12);
    const unten = AV.linie([[xr, 0.34], [xr + 0.4, 0.22], [xr + 0.6, sill], [xf - 0.6, sill], [xf - 0.3, 0.2], [xf, 0.23]], 0.05);
    const plan = x => hw * (1 - 0.15 * AV.klemm((x - (xf - 0.75)) / 0.75) ** 2.2 - 0.08 * AV.klemm((xr + 0.6 - x) / 0.6) ** 2);
    const senk = y => (y < 0.62 ? 1 - 0.055 * ((0.62 - y) / 0.42) ** 2 : 1 - 0.035 * ((y - 0.62) / 0.3) ** 2);
    const zS = (x, y) => plan(x) * senk(y);
    const g = new T.Group(), rad = []; let lenkGruppe = null, spG = null;
    const leute = o.leute === undefined ? 2 : o.leute;
    g.add(AV.stufen(q => {
      const b = new Bau(q), nz = q === 2 ? 8 : 4, ny = [4, 7, 12][q];
      /* --- Karosserie: Querschnitte entlang der Länge --- */
      const xs = [], er = 0.11, dx = [0.35, 0.16, 0.08][q];
      for (let x = xr + er; x < xf - er; x += dx) xs.push(x);
      [cF, cR].forEach(c => { for (let i = 0; i <= b.s(18); i++) xs.push(c + RA * Math.cos((i / b.s(18)) * PI)); xs.push(c - RA - 0.002, c + RA + 0.002); });
      xs.push(xf - er, x1, x4);
      xs.sort((a, c) => a - c);
      const sch = xs.filter((x, i) => !i || x - xs[i - 1] > 0.0012).map(x => [x, 0]);
      const ende = [4, 3, 5][q] ;
      for (let i = 1; i <= ende; i++) { const p = (i / ende) * PI / 2, s = er * (1 - Math.cos(p)), d = er * Math.sin(p); sch.push([xf - er + d, s]); sch.unshift([xr + er - d, s]); }
      const halb = ([x, s]) => {
        const c = [cF, cR].find(c => Math.abs(x - c) < RA), t = oben(x) - s * 0.8, u0 = unten(x) + s * 0.5,
          u = c === undefined ? u0 : Math.max(u0, R + Math.sqrt(RA * RA - (x - c) ** 2)), rs = 0.055, p = [];
        for (let j = 0; j <= ny; j++) { const y = AV.misch(u, t - rs, j / ny); p.push([x, y, zS(x, y) - s * 0.8]); }
        const z0 = zS(x, t - rs) - s * 0.8;
        for (let j = 1; j <= 3; j++) { const a = (j / 3) * PI / 2; p.push([x, t - rs + Math.sin(a) * rs, z0 - rs + Math.cos(a) * rs]); }
        return p;
      };
      const ganz = e => {
        const h = halb(e), z0 = h[h.length - 1][2], y0 = h[h.length - 1][1], m = [];
        for (let k = 1; k < nz; k++) { const z = z0 - (2 * z0 * k) / nz, f = 1 - (z / z0) ** 2; m.push([e[0], y0 + 0.045 * f + (q ? 0.012 * Math.exp(-(((Math.abs(z) - 0.42) / 0.09) ** 2)) * (e[0] > 0 ? 1 : 0) : 0), z]); }
        return [...h, ...m, ...h.slice().reverse().map(p => [p[0], p[1], -p[2]])];
      };
      const vorn = sch.filter(e => e[0] >= x1 - 0.001), hint = sch.filter(e => e[0] <= x4 + 0.001), mitte = sch.filter(e => e[0] >= x4 - 0.001 && e[0] <= x1 + 0.001);
      b.gitter("lack", col, vorn.map(ganz));
      b.gitter("lack", col, hint.map(ganz));
      b.beide(s => {
        b.gitter("lack", col, mitte.map(e => halb(e).map(p => [p[0], p[1], p[2] * s])));
        /* Türinnenseite */
        b.gitter("matt", "#3a3d42", mitte.map(e => { const z = zS(e[0], belt); return [[e[0], belt + 0.012, (z - 0.05) * s], [e[0], belt - 0.02, (z - 0.1) * s], [e[0], 0.6, (z - 0.115) * s], [e[0], 0.3, (z - 0.1) * s]]; }));
      });
      [sch[0], sch[sch.length - 1]].forEach(e => { const h = halb(e); b.gitter("lack", col, h.map(p => [[p[0], p[1], p[2]], [p[0], p[1], -p[2]]])); });
      /* Unterboden, Radkästen */
      b.kiste("matt", "#1b1c1e", 0, 0.25, 0, L - 0.5, 0.07, 1.3);
      [cF, cR].forEach(c => b.beide(s => {
        b.flaeche("matt", "#141416", (u, w) => { const a = u * PI; return [c + Math.cos(a) * RA, R + Math.sin(a) * RA, s * AV.misch(zS(c, 0.65) - 0.012, 0.52, w)]; }, b.s(20), 1);
        b.flaeche("matt", "#141416", (u, w) => { const a = u * PI; return [c + Math.cos(a) * RA * w, R + Math.sin(a) * RA * w, s * 0.52]; }, b.s(16), 1);
        if (q) b.rohr("matt", "#1c1d1f", Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * PI, x = c + Math.cos(a) * RA, y = R + Math.sin(a) * RA; return [x, y, s * (zS(x, y) + 0.002)]; }), 0.012, 28, 5);
      }));
      /* --- Kabine: Säulen, Dach, Scheiben --- */
      const zB = 0.79, zD = 0.6, wB = x => Math.min(zB, plan(x) - 0.075);
      const zAn = (x, y) => AV.misch(wB(x), zD, AV.klemm((y - belt) / (dach - belt)));
      const dachH = u => dach - 0.05 * u ** 2.5 - 0.035 * (1 - u) ** 3;
      b.gitter("lack", o.dach || col, Array.from({ length: b.s(16) + 1 }, (_, i) => {
        const u = i / b.s(16), n = b.s(14);
        return Array.from({ length: n + 1 }, (_, j) => { const w = (j / n) * 2 - 1, z = Math.sign(w) * Math.abs(w) ** 0.85; return [AV.misch(x2 + 0.03 - 0.05 * w * w, x3 - (1 - w * w) * 0.05, u), dachH(u) + 0.05 * (1 - Math.abs(w) ** 5), z * (zD + 0.025)]; });
      }));
      b.gitter("matt", "#d9d6cc", Array.from({ length: 5 }, (_, i) => [-1, 0, 1].map(w => [AV.misch(x2, x3, i / 4), dachH(i / 4) - 0.012 + 0.03 * (1 - w * w), w * zD])));
      const y4 = belt + 0.02, yD = dach - 0.01;
      /* Front- und Heckscheibe */
      const scheibe = (xa, xb, ya, yb, za, zb, bg, mat) => b.flaeche(mat, "#d6ecf5", (u, w) => { const z = u * 2 - 1; return [AV.misch(xa, xb, w) + bg * (1 - z * z) * (1 - 0.35 * w), AV.misch(ya, yb, w), z * AV.misch(za, zb, w)]; }, b.s(12), 4);
      scheibe(x1, x2, y4, yD - 0.02, zB - 0.02, zD - 0.01, 0.12, "glas");
      scheibe(x4, x3, y4 + 0.02, yD - 0.035, 0.74, zD - 0.01, -0.07, "glas");
      if (q) [[x1, x2, y4, yD - 0.02, zB - 0.02, zD - 0.01, 0.125], [x4, x3, y4 + 0.02, yD - 0.035, 0.74, zD - 0.01, -0.075]].forEach(([xa, xb, ya, yb, za, zb, bg]) =>
        [0, 1].forEach(w => b.rohr("matt", "#151618", Array.from({ length: 9 }, (_, i) => { const z = i / 4 - 1; return [AV.misch(xa, xb, w) + bg * (1 - z * z) * (1 - 0.35 * w), AV.misch(ya, yb, w), z * AV.misch(za, zb, w)]; }), 0.011, 14, 5)));
      const xB = -0.1, xC = kombi ? -1.12 : -1.0;
      b.beide(s => {
        const st = (a, c, r, f) => b.rohr("lack", f || col, [a, c.map((k, i) => (k + a[i]) / 2 + (i === 2 ? s * 0.02 : 0)), c], r, 8, 8);
        st([x1 + 0.02, belt - 0.02, s * zB], [x2, yD, s * (zD + 0.012)], 0.03);
        st([x1, belt - 0.02, s * (zB - 0.018)], [x2 - 0.02, yD - 0.01, s * (zD - 0.006)], 0.029, "#24262a");
        st([x4 + 0.03, belt - 0.01, s * 0.76], [x3 - 0.02, yD - 0.04, s * (zD + 0.005)], kombi ? 0.034 : 0.05);
        st([x2, yD, s * (zD + 0.012)], [x3, yD - 0.035, s * (zD + 0.012)], 0.026);
        st([xB, belt - 0.02, s * zB], [xB - 0.03, yD, s * (zD + 0.012)], 0.03, "#17181b");
        st([xC, belt - 0.02, s * zB], [xC + 0.03, yD - 0.02, s * (zD + 0.012)], kombi ? 0.03 : 0.024, "#17181b");
        [[x1 - 0.03, xB, x2 - 0.02, xB - 0.03], [xB, xC, xB - 0.03, xC + 0.03], [xC, x4 + 0.06, xC + 0.03, x3 + 0.02]].forEach(([a0, a1, c0, c1], i) =>
          b.flaeche(i === 2 && kombi ? "glasD" : "glas", i === 2 && kombi ? "#39424a" : "#d6ecf5", (u, w) => [AV.misch(AV.misch(a0, a1, u), AV.misch(c0, c1, u), w), AV.misch(belt - 0.015, yD - 0.03 * u * (i > 0 ? 1 : 0), w), s * (AV.misch(zB, zD + 0.008, w) + 0.022 * Math.sin(w * PI))], 6, 5));
        /* Fensterleiste, Zierleiste */
        b.rohr(q ? "metall" : "matt", "#cfd5da", Array.from({ length: 9 }, (_, i) => { const x = AV.misch(x1 + 0.02, x4 + 0.05, i / 8); return [x, belt + 0.004, s * (zS(x, belt - 0.05) - 0.028)]; }), 0.008, 16, 5);
        if (!q) return;
        /* Fugen, Griffe, Schweller, Spiegel */
        const fuge = p => b.rohr("matt", "#1a1a1c", p.map(([x, y]) => [x, y, s * (zS(x, y) + 0.0005)]), 0.0045, 20, 4);
        fuge([[x1 - 0.06, belt - 0.04], [x1 - 0.06, 0.6], [x1 - 0.1, 0.3], [x1 - 0.2, 0.25], [0.2, 0.24], [xB + 0.03, 0.25], [xB, 0.4], [xB, belt - 0.04]]);
        fuge([[xB, 0.35], [xB - 0.05, 0.25], [-0.5, 0.24], [Math.max(xC, cR + RA + 0.06) + 0.1, 0.28], [Math.max(xC, cR + RA + 0.03), 0.42], [Math.max(xC - 0.06, cR + 0.24), 0.74], [xC - 0.06, belt - 0.04]]);
        [[xB + 0.17, 0.79], [xC + 0.14, 0.8]].forEach(([x, y]) => { b.kugel("matt", "#1a1a1c", x, y, s * (zS(x, y) - 0.008), 0.07, 0.022, 0.012, 12); b.kiste("lack", col, x, y + 0.004, s * (zS(x, y) + 0.018), 0.17, 0.024, 0.018, 0.009); });
        b.kiste("matt", "#232427", 0.02 + (cF + cR) / 2, 0.215, s * (zS(0, 0.22) - 0.02), cF - cR - 2 * RA - 0.05, 0.075, 0.07, 0.025);
        b.rohr("lack", dunkler(col, 0.82), Array.from({ length: 11 }, (_, i) => { const x = AV.misch(cF - RA - 0.05, cR + RA + 0.05, i / 10), y = 0.43 + 0.03 * (i / 10); return [x, y, s * (zS(x, y) + 0.001)]; }), 0.01, 14, 5);
        b.zyl("matt", "#1b1c1e", [x1 - 0.17, belt + 0.03, s * 0.78], [x1 - 0.17, belt + 0.06, s * 0.9], 0.018, 0.016, 8);
        if (o.ich && q === 2) { b.bei(x1 - 0.16, belt + 0.09, s * 0.965, 0, s < 0 ? 0.3 : -0.3, 0, 1, () => { const re = (c, L) => b.gitter(c === col ? "lack" : "matt", c, L.map(([x, hy, hz]) => Array.from({ length: 41 }, (_, j) => { const u = (j / 40) * PI * 2, C = Math.cos(u), Z = Math.sin(u); return [x, Math.sign(Z) * Math.abs(Z) ** 0.5 * hy, Math.sign(C) * Math.abs(C) ** 0.45 * hz]; })), null, true); re("#2a3036", [[-0.062, 0.056, 0.086], [-0.068, 0.061, 0.091], [-0.05, 0.067, 0.097]]); re(col, [[-0.05, 0.067, 0.097], [0, 0.069, 0.099], [0.045, 0.056, 0.083], [0.07, 0.034, 0.055], [0.078, 0.001, 0.002]]); if (s > 0) b.kiste("metall", "#eef5f9", -0.062, 0, 0, 0.004, 0.1, 0.16, 0.002); }); } else {
        b.huelle("lack", col, [[x1 - 0.23, belt + 0.09, s * 0.97, 0.062, 0.095], [x1 - 0.16, belt + 0.09, s * 0.965, 0.066, 0.1], [x1 - 0.09, belt + 0.085, s * 0.95, 0.045, 0.07], [x1 - 0.07, belt + 0.085, s * 0.94, 0.012, 0.02]], "x", 2.8, 18);
        b.kiste("metall", "#eef5f9", x1 - 0.234, belt + 0.09, s * 0.97, 0.004, 0.1, 0.165, 0.002); }
        b.kiste("licht", "#ff9d23", x1 - 0.13, belt + 0.075, s * 1.063, 0.06, 0.012, 0.008, 0.003);
        if (kombi) b.rohr("metall", "#c3cad0", [[x2 - 0.15, dach + 0.015, s * 0.56], [x2 - 0.25, dach + 0.055, s * 0.56], [x3 + 0.3, dach + 0.025, s * 0.56], [x3 + 0.18, dach - 0.02, s * 0.56]], 0.014, 16, 7);
      });
      if (q) { b.kugel("lack", col, cR - 0.02, 0.81, zS(cR, 0.81) - 0.003, 0.065, 0.065, 0.007, 18); b.huelle("lack", dunkler(col, 0.8), [[x3 + 0.12, dach + 0.015, 0, 0.004, 0.01], [x3 + 0.19, dach + 0.035, 0, 0.02, 0.018], [x3 + 0.3, dach + 0.035, 0, 0.003, 0.012]], "x", 2, 8); }
      /* --- Gesicht: Scheinwerfer, Kühlergrill, Stossstange --- */
      /* wahre Oberfläche von Bug und Heck suchen, damit Lampen genau aufliegen */
      const huelleX = (y, z, d) => { let a = 0, c = 1.1; const drin = t => { const x = d * (xf - t), s = t < er ? er - Math.sqrt(er * er - (er - t) ** 2) : 0; return zS(x, y) - s * 0.8 >= Math.abs(z) && oben(x) - s * 0.8 - 0.02 >= y && unten(x) + s * 0.5 <= y; }; if (drin(0)) return xf; for (let i = 0; i < 22; i++) { const m = (a + c) / 2; drin(m) ? (c = m) : (a = m); } return xf - c; };
      const nase = (y, z, off = 0.004) => huelleX(y, z, 1) + off;
      b.beide(s => {
        b.flaeche("matt", "#111214", (u, w) => { const z = AV.misch(0.36, 0.77, u), y = AV.misch(0.53, 0.645 + 0.02 * u, w); return [nase(y, z, 0.006), y, s * z]; }, 14, 5);
        [0.45, 0.58].forEach(z => { const x = nase(0.6, z, 0); b.zyl("metall", "#e5eaee", [x - 0.01, 0.598, s * z], [x + 0.02, 0.598, s * z], 0.038, 0.047, 18, true); b.zyl("licht", "#fffbe8", [x, 0.598, s * z], [x + 0.014, 0.598, s * z], 0.032, 0.032, 16); });
        /* dunkle Schürze unten */
        b.flaeche("matt", "#1c1d20", (u, w) => { const z = AV.misch(0, 0.66, u), y = AV.misch(0.29, 0.4, w); return [nase(y, z, 0.007), y, s * z]; }, 16, 3);
        b.flaeche("matt", "#1c1d20", (u, w) => { const z = AV.misch(0, 0.7, u), y = AV.misch(0.42, 0.5, w); return [-huelleX(y, z, -1) - 0.007, y, s * z]; }, 16, 3);
        b.flaeche("licht", "#ffffff", (u, w) => { const z = AV.misch(0.38, 0.74, u), y = 0.536 + w * 0.014; return [nase(y, z, 0.016), y, s * z]; }, 10, 1);
        b.flaeche("licht", "#ff9d23", (u, w) => { const z = AV.misch(0.7, 0.76, u), y = AV.misch(0.56, 0.645, w); return [nase(y, z, 0.015), y, s * z]; }, 3, 2);
        b.flaeche("glas", "#f4fbff", (u, w) => { const z = AV.misch(0.355, 0.775, u), y = AV.misch(0.525, 0.65 + 0.02 * u, w); return [nase(y, z, 0.028), y, s * z]; }, 14, 5);
        b.kiste("matt", "#131416", xf - 0.05, 0.33, s * 0.56, 0.1, 0.11, 0.2, 0.03);
        b.zyl("licht", "#fff6cf", [xf - 0.01, 0.33, s * 0.56], [xf + 0.004, 0.33, s * 0.56], 0.033, 0.036, 14);
        /* Rücklichter */
        const heck = (y, z, off) => -huelleX(y, z, -1) - off;
        b.flaeche("licht", "#c9150f", (u, w) => { const z = AV.misch(0.45, 0.78, u), y = AV.misch(0.66, 0.84, w); return [heck(y, z, 0.012), y, s * z]; }, 8, 3);
        b.flaeche("licht", "#ff4b3a", (u, w) => { const z = AV.misch(0.48, 0.76, u), y = AV.misch(0.76, 0.785, w); return [heck(y, z, 0.018), y, s * z]; }, 8, 1);
        b.flaeche("licht", "#f3f3f3", (u, w) => { const z = AV.misch(0.47, 0.58, u), y = AV.misch(0.68, 0.72, w); return [heck(y, z, 0.018), y, s * z]; }, 3, 1);
        b.flaeche("licht", "#ffa22e", (u, w) => { const z = AV.misch(0.61, 0.75, u), y = AV.misch(0.68, 0.72, w); return [heck(y, z, 0.018), y, s * z]; }, 3, 1);
        b.kiste("licht", "#c9150f", xr - 0.008, 0.42, s * 0.62, 0.02, 0.035, 0.13, 0.005);
        if (q) b.zyl("metall", "#aeb4b9", [xr + 0.25, 0.27, s * 0.52], [xr - 0.03, 0.27, s * 0.52], 0.032, 0.032, 14, true);
        if (q && !o.ich) b.rohr("matt", "#111", [[x1 + 0.13, belt + 0.075, s * 0.2 + 0.05], [x1 + 0.09, belt + 0.1, s * 0.2 - 0.1], [x1 + 0.04, belt + 0.1, s * 0.2 - 0.42 + (s > 0 ? 0 : 0.12)]], 0.007, 8, 4);
      });
      b.kiste("matt", "#0e0f10", xf - 0.028, 0.6, 0, 0.075, 0.1, 0.62, 0.03);
      if (q) for (let i = 0; i < 4; i++) b.kiste("metall", "#c9cfd4", xf + 0.008, 0.567 + i * 0.022, 0, 0.012, 0.007, 0.6, 0.003);
      b.zyl("metall", "#e7ebee", [xf, 0.6, 0], [xf + 0.022, 0.6, 0], 0.045, 0.042, 20);
      b.kiste("matt", "#0e0f10", xf - 0.03, 0.32, 0, 0.08, 0.13, 0.78, 0.03);
      if (q === 2) for (let i = 0; i < 9; i++) b.kiste("matt", "#3a3d41", xf + 0.01, 0.32, -0.34 + i * 0.085, 0.008, 0.11, 0.008);
      b.kiste("matt", "#26282b", xf - 0.1, 0.225, 0, 0.26, 0.03, 1.36, 0.012);
      b.kiste("matt", "#232427", xr + 0.06, 0.38, 0, 0.16, 0.12, 1.4, 0.04);
      b.bild(schild(o.schild || "ZH 417 208"), xf + 0.016, 0.44, 0, 0.5, 0.11, PI / 2);
      b.bild(schild(o.schild || "ZH 417 208"), xr - 0.012, 0.57, 0, 0.5, 0.11, -PI / 2);
      b.kiste("matt", "#2a2c2f", xr - 0.01, 0.65, 0, 0.03, 0.025, 0.44, 0.01);
      if (q) { b.rohr("matt", "#111", [[x4 - 0.09, belt + 0.05, 0.05], [x4 + 0.04, belt + 0.15, 0.32]], 0.007, 3, 4); b.zyl("metall", "#e7ebee", [xr - 0.004, 0.76, 0], [xr - 0.018, 0.76, 0], 0.042, 0.04, 18); }
      if (o.taxi) { b.kiste("licht", "#ffd23a", x2 - 0.45, dach + 0.12, 0, 0.16, 0.14, 0.5, 0.03); b.bild(AV.leinwand(256, 72, x => { x.fillStyle = "#ffd23a"; x.fillRect(0, 0, 256, 72); x.fillStyle = "#1d1d1d"; x.font = "bold 60px Arial"; x.textAlign = "center"; x.fillText("TAXI", 128, 58); }), x2 - 0.36, dach + 0.12, 0, 0.46, 0.12, PI / 2, { emissive: 1 }); }
      if (o.extra) o.extra(b, q, { zS, dach, x1, x2, x3, x4, xf, xr, belt });
      /* --- Innenraum --- */
      b.kiste("matt", "#2b2d31", (x1 + x4) / 2, 0.31, 0, x1 - x4 - 0.1, 0.05, 1.5);
      const sitz = (x, z, br, f = o.sitze || "#5a5f68") => {
        b.kiste("matt", "#222", x + 0.05, 0.345, z, 0.42, 0.05, br * 0.7);
        b.bei(x + 0.05, 0.4, z, 0, 0, 0.07, 1, () => b.kiste("matt", f, 0, 0, 0, 0.5, 0.11, br, 0.045));
        b.bei(x - 0.3, 0.79, z, 0, 0, 0.28, 1, () => {
          b.kiste("matt", f, 0, 0, 0, 0.14, 0.6, br, 0.06);
          if (q === 2) b.beide(s => b.kiste("matt", dunkler(f, 0.85), 0.05, -0.02, s * (br / 2 - 0.045), 0.12, 0.45, 0.08, 0.035));
        });
        b.beide(s => b.zyl("metall", "#bbb", [x - 0.39, 1.05, z + s * 0.05], [x - 0.4, 1.16, z + s * 0.05], 0.006, 0.006, 6));
        b.kiste("matt", f, x - 0.395, 1.2, z, 0.09, 0.17, 0.27, 0.045);
      };
      const xV = 0.0 + (kombi ? 0.22 : 0.0), xH = xV - 0.92;
      b.beide(s => sitz(xV, s * 0.38, 0.5));
      b.beide(s => sitz(xH, s * 0.33, 0.62));
      /* Der eigene Fahrerplatz ist von nahem viel genauer: cockpit.js */
      const nah = o.ich && q === 2, xL = xV + 0.42, FJ = (o.fahrer || {}).jacke || "#3b7f6a", FH = (o.fahrer || {}).haut || "#e8b48f", lenk = { ort: [xL, 0.87, -0.38], neig: -0.42, R: 0.185, r: 0.0155, griff: 0.36, haende: 1, haut: FH, jacke: FJ, schulter: [xV - 0.17, 1.02], ell: [xV + 0.13, 0.8, 0.3] };
      if (nah) AV.cockpitAuto(b, { x1, x2, belt, dach, xV, zS, lenk });
      if (!nah) {
      /* Armaturenbrett, Tacho, Bildschirm, Lenkrad */
      b.huelle("matt", "#26282c", [[x1 - 0.42, 0.78, 0, 0.09, 0.72], [x1 - 0.36, 0.8, 0, 0.13, 0.735], [x1 - 0.1, 0.8, 0, 0.13, 0.74], [x1 + 0.12, 0.8, 0, 0.1, 0.72]], "x", 7, 28);
      b.flaeche("matt", "#17181a", (u, w) => { const z = (u * 2 - 1) * 0.8; return [x1 + 0.1 + 0.05 * (1 - (z / 0.8) ** 2), AV.misch(0.7, 0.955 + 0.045 * (1 - (z / 0.8) ** 2), w), z]; }, 10, 1);
      b.kiste("matt", "#1d1f22", x1 - 0.36, 0.94, -0.38, 0.2, 0.08, 0.36, 0.035);
      if (q) {
        b.beide(s => { const m = b.bild(uhr(s < 0 ? 0 : 1), x1 - 0.47, 0.925, -0.38 + s * 0.078, 0.14, 0.14, -PI / 2, { emissive: "#ffffff", emissiveMap: uhr(s < 0 ? 0 : 1), emissiveIntensity: 0.75 }); m.geometry = new T.CircleGeometry(0.068, 28); b.bei(x1 - 0.466, 0.925, -0.38 + s * 0.078, 0, PI / 2, 0, 1, () => b.ring("metall", "#b9c0c6", 0, 0, 0, 0.07, 0.004, PI * 2, 0, 28, 5)); });
        b.kiste("matt", "#0c0d0e", x1 - 0.452, 0.93, 0.02, 0.02, 0.17, 0.29, 0.012);
        b.bild(navi(), x1 - 0.4635, 0.93, 0.02, 0.265, 0.147, -PI / 2, { emissive: "#ffffff", emissiveMap: navi(), emissiveIntensity: 0.8 });
        b.kiste("matt", "#34373c", (x1 - 0.4 + xV) / 2, 0.47, 0, 0.75, 0.26, 0.2, 0.04);
        b.zyl("matt", "#111", [xV + 0.27, 0.6, 0], [xV + 0.25, 0.7, 0], 0.012, 0.012, 8); b.kugel("matt", "#111", xV + 0.25, 0.72, 0, 0.028);
        b.kiste("matt", "#1a1b1d", x2 + 0.2, dach - 0.165, 0, 0.03, 0.068, 0.24, 0.02); b.zyl("matt", "#1a1b1d", [x2 + 0.2, dach - 0.14, 0], [x2 + 0.16, dach - 0.05, 0], 0.008, 0.012, 6);
        [-0.62, -0.13, 0.13, 0.62].forEach(z => b.bei(x1 - 0.435, 0.845, z, 0, 0, 0, 1, () => { b.kiste("matt", "#0f1012", 0, 0, 0, 0.02, 0.05, 0.12, 0.008); for (let i = 0; i < 3; i++) b.kiste("matt", "#4a4e54", -0.011, -0.014 + i * 0.014, 0, 0.004, 0.003, 0.11); }));
      }
      b.bei(xL, 0.87, -0.38, 0, 0, -0.42, 1, () => b.bei(0, 0, 0, 0, PI / 2, 0, 1, () => {
        b.ring("matt", "#17181a", 0, 0, 0, 0.18, 0.0155, PI * 2, 0, 32, 10);
        b.kugel("matt", "#1f2124", 0, 0, 0.02, 0.062, 0.055, 0.028, 14);
        [0, PI, -PI / 2].forEach(a => b.zyl("matt", "#2c2f33", [0, 0, 0.015], [Math.cos(a) * 0.175, Math.sin(a) * 0.175, 0], 0.016, 0.013, 7));
      }));
      b.zyl("matt", "#1a1b1d", [xL, 0.87, -0.38], [xL + 0.3, 0.76, -0.38], 0.03, 0.045, 10);
      }
      /* Insassen */
      const pl = [[xV, -0.38, 1], [xV, 0.38, 0], [xH, 0.36, 0]].slice(0, leute);
      pl.forEach(([x, z, f], i) => {
        const p = AV.person(Object.assign({ q, gross: 0.92, ohneArme: nah && f, haar: ["#3a2618", "#c9a05a", "#221a16"][i], jacke: ["#3b7f6a", "#d9774a", "#6d5aa8"][i], lang: i === 1, haut: ["#e8b48f", "#d79a72", "#9c6a48"][i] }, i ? (i === 1 ? o.beifahrer : {}) : o.fahrer));
        AV.sitzen(p, { hx: 0, hy: 0.565, neig: -0.28, hand: f ? [xL - x + 0.03, 0.95] : [0.3, 0.64], fussL: i < 2 ? [0.72, 0.38] : [0.5, 0.37], fussR: i < 2 ? [0.7, 0.38] : [0.48, 0.37], breit: f ? -0.13 : 0.02 });
        if (f && q === 2 && o.ich) { g.userData.kopf = p; }
        AV.einbauen(b, p, x - 0.06, 0, z);
      });
      const f = b.fertig(); if (nah) { lenkGruppe = AV.lenkradMitHaenden(lenk); f.add(lenkGruppe); spG = AV.innenspiegel("auto", [x2 + 0.19, dach - 0.165, 0], -0.34); f.add(spG); }
      [cF, cR].forEach(c => b.beide(s => { const w = autoRad(q, R, 0.205, kombi ? 1 : 0).fertig(); w.position.set(c, R, s * 0.77); if (s < 0) w.scale.z = -1; f.add(w); rad.push(w); }));
      return f;
    }, [0, 22, 65]));
    /* Scheibenwischer, die sich bei Regen bewegen */
    const wischer = [];
    if (o.ich) {
      const u = new T.Vector3(x2 - x1, dach - 0.03 - belt - 0.02, 0).normalize(), z = new T.Vector3(0, 0, 1), n = new T.Vector3().crossVectors(z, u).normalize();
      [-0.6, 0.02].forEach(z0 => { const b = new Bau(2); b.zyl("matt", "#17181b", [0, 0, 0], [0, 0, 0.3], 0.009, 0.007, 6); b.kiste("matt", "#17181b", 0, 0, 0.33, 0.012, 0.012, 0.5); const m = b.fertig(false); m.position.set(x1 + 0.1, belt + 0.05, z0); g.add(m); wischer.push(w => m.quaternion.setFromAxisAngle(n, w)); });
      if (n.x < 0) n.negate();
    }
    return { g, tick: weg => rad.forEach(r => (r.rotation.z = -weg / R)), R, laenge: L, augen: [(kombi ? 0.22 : 0) - 0.02, 1.24, -0.38], lenkrad: lenkGruppe, sp: { innen: { g: spG, hoch: [0, 0.03, -0.215], b: 0.262, h: 0.066, von: [-2.45, 1.2, 0], nach: [-10, 0.95, 0] }, aussen: { p: [x1 - 0.2255, belt + 0.09, -0.963], dreh: 0.3, b: 0.168, h: 0.108, von: [0.9, 1.2, -1.12], nach: [-10, 0.7, -0.9] } }, tacho: { p: [x1 - 0.413, 0.914, -0.47], neig: 0, l: 0.05, max: 160 }, wischer, lichter: { vorn: [[xf + 0.03, 0.6, -0.56], [xf + 0.03, 0.6, 0.56]], hinten: [[xr - 0.03, 0.75, -0.62], [xr - 0.03, 0.75, 0.62]] } };
  };

  AV.teile = { schild, linse, uhr, navi, motoRad };
  /* ================= Stadtbus, 12 m ================= */
  const led = t => AV.leinwand(512, 72, (x, w, h) => {
    x.fillStyle = "#0b0b0b"; x.fillRect(0, 0, w, h);
    x.fillStyle = "#ffb11a"; x.font = "bold 54px Arial"; x.textBaseline = "middle"; x.fillText(t, 14, 39);
    x.fillStyle = "rgba(0,0,0,.5)"; for (let i = 0; i < w; i += 4) x.fillRect(i, 0, 1, h); for (let i = 0; i < h; i += 4) x.fillRect(0, i, w, 1);
  });
  AV.teile.led = led;
  AV.bus = function (o = {}) {
    const col = o.farbe || "#3aa0ff", W2 = o.oben || "#f8f8f5", L = 12, xf = 6, xr = -6, hw = 1.27, R = 0.48, RA = 0.56, cF = 3.3, cR = -2.9, y0 = 0.3, yB = 1.12, yT = 2.55, yD = 3.02, g = new T.Group(), rad = []; let lenkGruppe = null, spG = null;
    const eck = 0.42, tV = led((o.linie || "3") + "  " + (o.ziel || "Seepromenade")), tS = led((o.linie || "3") + " " + (o.ziel || "Seepromenade"));
    g.add(AV.stufen(q => {
      const b = new Bau(q);
      const xin = y => 0.1 * AV.klemm((y - 1) / 2) ** 2, zin = y => 0.04 * AV.klemm((y - yB) / 2);
      const bug = (a, y, d = 1, off = 0) => { const S = Math.sin(a), C = Math.cos(a), k = 0.42; return [d * (xf - eck + (eck + off) * Math.abs(C) ** k - (d > 0 ? xin(y) : 0.03 * AV.klemm(y - 1))), y, Math.sign(S) * Math.abs(S) ** k * (hw + off - zin(y))]; };
      const kopf = (mat, c, d, a0, a1, ya, yb, off = 0, nv = 5) => b.flaeche(mat, c, (u, w) => bug(AV.misch(a0, a1, u), AV.misch(ya, yb, w), d, off), Math.max(4, b.s(28 * Math.abs(a1 - a0) / PI + 4)), nv);
      const H = PI / 2;
      /* Seiten unten mit Radausschnitten */
      const seite = (s, mat, c, xa, xb, ya, yb, off = 0) => {
        const xs = [];
        for (let x = xa; x < xb; x += 0.5) xs.push(x);
        xs.push(xb);
        [cF, cR].forEach(m => { for (let i = 0; i <= b.s(20); i++) { const x = m + RA * Math.cos((i / b.s(20)) * PI); if (x > xa && x < xb) xs.push(x); } [m - RA - 0.003, m + RA + 0.003].forEach(x => x > xa && x < xb && xs.push(x)); });
        xs.sort((p, r) => p - r);
        b.gitter(mat, c, xs.map(x => { const m = [cF, cR].find(m => Math.abs(x - m) < RA), u = m === undefined ? ya : Math.max(ya, Math.min(yb, R + Math.sqrt(RA * RA - (x - m) ** 2))); return [0, 1, 2, 3].map(j => { const y = AV.misch(u, yb, j / 3); return [x, y, s * (hw + off - zin(y))]; }); }));
      };
      const X0 = xr + eck, X1 = xf - eck;
      /* rechte Seite (+z): drei Türen */
      const TUER = [[4.25, 5.5], [0.0, 1.3], [-4.75, -3.6]];
      b.beide(s => {
        const st = s > 0 ? [[X0, -4.75], [-3.6, 0], [1.3, 4.25], [5.5, X1]] : [[X0, X1]];
        st.forEach(([p, r]) => { seite(s, "lack", col, p, r, y0, 0.78); seite(s, "lack", W2, p, r, 0.78, yB); });
        if (q) st.forEach(([p, r]) => { for (let x = Math.ceil(p) + 0.45; x < r - 0.1; x += 1.15) if (![cF, cR].some(m => Math.abs(x - m) < RA + 0.05)) b.kiste("matt", "#5b6167", x, 0.55, s * hw, 0.008, 0.46, 0.006); b.kiste("matt", "#1d1f22", (p + r) / 2, 0.79, s * (hw + 0.002), r - p, 0.018, 0.01); });
        /* Fensterband */
        const fe = s > 0 ? [[X0 + 0.05, -4.85], [-3.5, -1.8], [-1.8, -0.1], [1.4, 2.8], [2.8, 4.15]] : [[X0 + 0.05, -4.0], [-4.0, -2.35], [-2.35, -0.7], [-0.7, 0.95], [0.95, 2.6], [2.6, 4.2], [4.35, X1 - 0.05]];
        fe.forEach(([p, r]) => {
          const m = (p + r) / 2, l = r - p - 0.07, y1 = yB + 0.02;
          b.flaeche("glas", "#cfe6ee", (u, w) => { const y = AV.misch(y1, yT, w); return [p + 0.035 + l * u, y, s * (hw - zin(y))]; });
          [[p + 0.035, y1, p + 0.035, yT], [r - 0.035, y1, r - 0.035, yT]].forEach(([xa, ya, xb, yb]) => b.viereck("matt", "#17191c", [xa - 0.035, ya, s * (hw - zin(ya))], [xa + 0.035, ya, s * (hw - zin(ya))], [xb + 0.035, yb, s * (hw - zin(yb))], [xb - 0.035, yb, s * (hw - zin(yb))]));
          if (q && l > 1.2) { b.kiste("matt", "#17191c", m, 2.2, s * (hw - 0.02), l, 0.03, 0.02); b.kiste("matt", "#17191c", m, 2.38, s * (hw - 0.02), 0.03, 0.34, 0.02); }
          b.kiste("matt", "#17191c", m, y1, s * (hw - 0.008), l + 0.07, 0.05, 0.02);
        });
        seite(s, "lack", W2, X0, X1, yT, 2.78);
        b.kiste("matt", "#17191c", 0, yT, s * (hw - 0.03), X1 - X0, 0.06, 0.02);
        [cF, cR].forEach(c => {
          b.flaeche("matt", "#131416", (u, w) => { const a = u * PI; return [c + Math.cos(a) * RA, R + Math.sin(a) * RA, s * AV.misch(hw - 0.01, 0.82, w)]; }, b.s(20), 1);
          b.flaeche("matt", "#d5d2c8", (u, w) => { const a = u * PI; return [c + Math.cos(a) * (RA + 0.02), R + Math.sin(a) * (RA + 0.02), s * AV.misch(hw - 0.03, 0.8, w)]; }, b.s(16), 1);
          b.flaeche("matt", "#8d9297", (u, w) => { const a = u * PI; return [c + Math.cos(a) * RA * w, R + Math.sin(a) * RA * w, s * 0.81]; }, b.s(16), 1);
        });
        if (q) [5.2, 1.6, -1.2, -4.9].forEach(x => { b.kiste("licht", "#ff9d23", x, 0.5, s * (hw + 0.006), 0.1, 0.035, 0.014, 0.004); });
      });
      /* Türen */
      TUER.forEach(([p, r]) => {
        const m = (p + r) / 2, l = (r - p) / 2;
        b.kiste("matt", "#e3c23c", m, y0 + 0.03, hw - 0.04, r - p, 0.05, 0.1);
        [-1, 1].forEach(k => {
          const c = m + (k * l) / 2, z = y => hw - 0.02 - zin(y), wl = l / 2 - 0.02;
          b.flaeche("glas", "#cfe6ee", (u, w) => { const y = AV.misch(0.45, 2.48, w); return [c + (u * 2 - 1) * (wl - 0.04), y, z(y)]; });
          [-1, 1].forEach(e => b.zyl("matt", "#17191c", [c + e * wl, 0.38, z(0.38)], [c + e * wl, 2.54, z(2.54)], 0.027, 0.027, 6));
          [0.41, 2.51].forEach(y => b.kiste("matt", "#17191c", c, y, z(y), wl * 2, 0.07, 0.04));
          if (q) b.rohr("matt", "#f0cf3e", [[c - k * (wl - 0.09), 1.0, z(1) - 0.07], [c - k * (wl - 0.09), 1.75, z(1.75) - 0.07]], 0.015, 3, 7);
        });
        b.kiste("licht", "#3fd35c", m, 1.35, hw - 0.012 - 0.0, 0.035, 0.05, 0.02, 0.008);
      });
      /* Bug */
      kopf("lack", col, 1, -H, H, y0, 0.78);
      kopf("lack", W2, 1, -H, H, 0.78, 1.0, 0, 2);
      kopf("matt", "#17191c", 1, -H, H, 1.0, 1.08, 0, 1);
      kopf("matt", "#33363b", 1, -H, H, 0.4, 1.07, -0.035, 2);
      kopf("glas", "#d6ecf3", 1, -H * 0.985, H * 0.985, 1.08, 2.5, 0, 8);
      kopf("matt", "#101113", 1, -H, H, 2.5, 2.78, 0, 2);
      b.beide(s => b.rohr("matt", "#17191c", [1.05, 1.6, 2.1, 2.55].map(y => bug(s * H * 0.93, y, 1, -0.02)), 0.045, 8, 7));
      if (q) b.beide(s => b.zyl("matt", "#17191c", [xf - 1.0, 1, s * (hw - 0.04)], [xf - 1.05, 2.55, s * (hw - 0.07)], 0.03, 0.03, 7));
      b.bild(tV, xf - 0.045, 2.63, 0, 1.75, 0.235, PI / 2, { emissive: "#ffffff", emissiveMap: tV, emissiveIntensity: 0.9 });
      b.bild(tS, 2.8, 2.67, hw - 0.025, 1.3, 0.18, 0, { emissive: "#ffffff", emissiveMap: tS, emissiveIntensity: 0.9 });
      b.beide(s => {
        const x = xf - 0.03;
        b.bei(x, 0.62, s * 0.88, 0, 0, 0, 1, () => {
          b.huelle("matt", "#111316", [[-0.05, 0, 0, 0.13, 0.27], [0.02, 0, 0, 0.12, 0.26], [0.035, 0, 0, 0.09, 0.23]], "x", 3.4, 22);
          [-0.12, 0.09].forEach(z => { b.zyl("metall", "#e5eaee", [0.02, 0, z], [0.05, 0, z], 0.07, 0.08, 18, true); b.zyl("licht", "#fffbe8", [0.03, 0, z], [0.045, 0, z], 0.055, 0.055, 16); });
          b.kiste("licht", "#ff9d23", 0.035, 0, s * 0.215, 0.02, 0.13, 0.045, 0.01);
        });
        b.zyl("licht", "#fff6cf", [xf - 0.02, 0.4, s * 0.85], [xf + 0.008, 0.4, s * 0.85], 0.045, 0.045, 12);
        /* Spiegel an Armen */
        if (o.ich && q === 2 && s < 0) { b.rohr("matt", "#17191c", [[xf - 0.3, 2.62, -(hw - 0.05)], [xf - 0.24, 2.6, -(hw + 0.3)], [xf - 0.24, 2.42, -(hw + 0.44)], [xf - 0.25, 2.1, -(hw + 0.44)]], 0.02, 16, 8); b.bei(5.74, 1.88, -1.71, 0, 0.45, 0, 1, () => { b.kiste("matt", "#3a444e", 0, 0, 0, 0.1, 0.56, 0.33, 0.045); b.kiste("matt", "#20262c", -0.03, 0, 0, 0.05, 0.53, 0.3, 0.02); }); } else {
        b.rohr("matt", "#17191c", [[xf - 0.25, 2.62, s * (hw - 0.1)], [xf + 0.1, 2.62, s * (hw + 0.1)], [xf + 0.22, 2.4, s * (hw + 0.15)]], 0.022, 12, 7);
        b.kiste("matt", "#17191c", xf + 0.22, 2.13, s * (hw + 0.15), 0.1, 0.5, 0.24, 0.045);
        b.kiste("metall", "#eef5f9", xf + 0.166, 2.13, s * (hw + 0.15), 0.006, 0.43, 0.19, 0.003);
        }
        /* Heck */
        b.kiste("licht", "#c9150f", xr - 0.012, 1.25, s * 1.0, 0.03, 0.34, 0.12, 0.012);
        b.kiste("licht", "#ff9d23", xr - 0.012, 0.99, s * 1.0, 0.03, 0.14, 0.12, 0.012);
        b.kiste("licht", "#f3f3f3", xr - 0.012, 0.85, s * 1.0, 0.03, 0.1, 0.12, 0.012);
      });
      b.zyl("metall", "#e7ebee", [xf, 0.86, 0], [xf + 0.02, 0.86, 0], 0.1, 0.095, 22);
      b.bild(schild(o.schild || "ZH 95 312"), xf + 0.012, 0.45, 0, 0.55, 0.13, PI / 2);
      /* Heck */
      kopf("lack", col, -1, -H, H, y0, 0.78);
      kopf("lack", W2, -1, -H, H, 0.78, 1.55);
      kopf("glas", "#d6ecf3", -1, -H * 0.62, H * 0.62, 1.55, 2.5, 0, 4);
      b.beide(s => kopf("lack", W2, -1, s * H * 0.62, s * H, 1.55, 2.5));
      kopf("lack", W2, -1, -H, H, 2.5, 2.78, 0, 2);
      if (q) for (let i = 0; i < 9; i++) b.kiste("matt", "#22252a", xr - 0.006, 0.86 + i * 0.05, 0.1, 0.012, 0.022, 1.1);
      b.bild(schild(o.schild || "ZH 95 312"), xr - 0.012, 0.5, 0, 0.55, 0.13, -PI / 2);
      b.kiste("matt", "#1d1f22", xr + 0.02, 0.36, 0, 0.12, 0.12, 2.2, 0.03);
      /* Dach */
      const nR = b.s(44), ringD = (i, y, r) => { const a = (i / nR) * PI * 2, S = Math.sin(a), C = Math.cos(a), k = 0.16; return [Math.sign(C) * Math.abs(C) ** k * (6 - 0.08 - r) , y, Math.sign(S) * Math.abs(S) ** k * (hw - 0.04 - r)]; };
      b.gitter("lack", W2, [[2.76, 0], [2.86, 0.015], [2.95, 0.07], [3.0, 0.16], [yD, 0.32], [3.05, 1.2]].map(([y, r]) => Array.from({ length: nR + 1 }, (_, i) => ringD(i, y, r))));
      b.gitter("matt", "#e4e3dc", [[-5.8, 0], [5.6, 0]].map(([x]) => [[x, 2.62, -1.2], [x, 2.76, -0.8], [x, 2.78, 0.8], [x, 2.62, 1.2]]));
      b.kiste("lack", "#e4e6e3", 1.6, 3.17, 0, 2.6, 0.26, 1.7, 0.09);
      b.kiste("lack", "#e4e6e3", -3.4, 3.19, 0, 3.0, 0.3, 1.8, 0.1);
      if (q) {
        for (let i = 0; i < 12; i++) b.kiste("matt", "#83898f", 0.7 + i * 0.16, 3.305, 0, 0.05, 0.012, 1.2);
        [-4.2, -2.7].forEach(x => { b.zyl("matt", "#2a2d31", [x, 3.33, 0], [x, 3.352, 0], 0.4, 0.4, 28); for (let i = 0; i < 6; i++) b.bei(x, 3.358, 0, 0, (i * PI) / 6, 0, 1, () => b.kiste("metall", "#9ea5ab", 0, 0, 0, 0.78, 0.01, 0.018)); });
        [4.1, -0.7].forEach(x => { b.kiste("matt", "#c4c8c6", x, 3.07, 0, 0.75, 0.07, 0.75, 0.03); });
        b.zyl("matt", "#222", [5.1, 3.03, 0.3], [5.0, 3.4, 0.3], 0.01, 0.004, 5);
      }
      /* --- Innenraum --- */
      b.kiste("matt", "#6d7277", 0, 0.36, 0, 11.4, 0.06, 2.42);
      b.kiste("matt", "#1a1b1d", 0, 0.27, 0, 11.0, 0.12, 1.9);
      b.gitter("matt", "#d8d5cb", [X0, X1 - 0.6].map(x => [[x, 0.38, -1.22], [x, 1.12, -1.22]]));
      [[X0, -4.75], [-3.6, 0], [1.3, 4.25]].forEach(p => b.gitter("matt", "#d8d5cb", p.map(x => [[x, 0.38, 1.22], [x, 1.12, 1.22]])));
      const S1 = "#3f7fd0";
      const sitz = (x, z, d = 1, sock = 0) => b.bei(x, sock, z, 0, d > 0 ? 0 : PI, 0, 1, () => {
        b.kiste("matt", "#3a3d42", 0, 0.58, 0, 0.36, 0.4, 0.1);
        b.kiste("matt", S1, -0.01, 0.82, 0, 0.38, 0.08, 0.43, 0.03);
        b.bei(-0.2, 1.16, 0, 0, 0, 0.16, 1, () => { b.kiste("matt", "#8f969c", -0.03, 0, 0, 0.05, 0.68, 0.44, 0.02); b.kiste("matt", S1, 0.01, 0, 0, 0.06, 0.62, 0.4, 0.025); });
        if (q) b.rohr("matt", "#f0cf3e", [[-0.28, 1.38, -0.18], [-0.3, 1.54, -0.13], [-0.3, 1.54, 0.13], [-0.28, 1.38, 0.18]], 0.014, 10, 6);
      });
      [[2.2, -1], [2.2, 1], [-0.75, -1], [-1.55, -1], [-1.55, 1], [0.5, -1], [1.35, -1], [-3.4, -1], [-4.4, -1]].forEach(([x, s]) => { [0.98, 0.52].forEach(z => sitz(x, s * z)); });
      [-0.96, -0.48, 0, 0.48, 0.96].forEach(z => sitz(-5.35, z, 1, 0.12));
      [[4.05, 0.62], [1.45, 0.75], [-0.12, 0.75], [-3.4, 0.62], [-2.2, 0.62], [3.0, -0.35], [-0.35, -0.32], [-2.6, -0.32]].forEach(([x, z]) => b.zyl("matt", "#f0cf3e", [x, 0.38, z], [x, 2.7, z], 0.018, 0.018, 8));
      b.beide(s => {
        b.zyl("matt", "#f0cf3e", [-4.8, 2.15, s * 0.42], [3.9, 2.15, s * 0.42], 0.016, 0.016, 7);
        if (q === 2) for (let x = -4.2; x < 3.8; x += 0.75) { b.kiste("matt", "#2b2d31", x, 2.06, s * 0.42, 0.03, 0.17, 0.008); b.bei(x, 1.95, s * 0.42, 0, 0, 0, 1, () => b.ring("matt", "#2b2d31", 0, 0, 0, 0.055, 0.009, PI * 2, 0, 14, 5)); }
      });
      if (q) { b.kiste("licht", "#fffdf0", 0, 2.745, 0.0, 9.5, 0.015, 0.14); b.kiste("matt", "#1b1c1e", 3.6, 2.45, 0.1, 0.06, 0.3, 0.95, 0.02); b.kiste("licht", "#2f7f4f", 3.565, 2.45, 0.1, 0.005, 0.24, 0.88); }
      /* Fahrerplatz: der eigene von nahem genauer, siehe cockpit.js */
      const nah = o.ich && q === 2, lenk = { ort: [5.12, 1.3, -0.68], neig: -0.8, R: 0.235, r: 0.0165, griff: 0.34, haende: 1, bus: 1, haut: (o.fahrer || {}).haut || "#e8b48f", jacke: (o.fahrer || {}).jacke || "#27466f", schulter: [4.4, 1.6], ell: [4.7, 1.3, 0.33] };
      if (nah) AV.cockpitBus(b, { lenk }); else {
      b.kiste("matt", "#3a3d42", 5.42, 0.78, -0.35, 0.42, 0.62, 1.5, 0.08);
      b.kiste("matt", "#26282c", 5.35, 1.12, -0.6, 0.42, 0.13, 0.95, 0.05);
      }
      b.bei(4.45, 0.16, -0.68, 0, 0, 0, 1, () => { b.kiste("matt", "#2a2c30", 0, 0.5, 0, 0.45, 0.4, 0.45, 0.04); b.kiste("matt", "#454a52", -0.05, 0.745, 0, 0.38, 0.13, 0.5, 0.05); b.bei(-0.22, 1.15, 0, 0, 0, 0.15, 1, () => b.kiste("matt", "#454a52", 0, 0, 0, 0.13, 0.75, 0.5, 0.05)); });
      if (!nah) b.bei(5.0, 1.2, -0.68, 0, 0, -0.95, 1, () => b.bei(0, 0, 0, 0, PI / 2, 0, 1, () => { b.ring("matt", "#141517", 0, 0, 0, 0.23, 0.016, PI * 2, 0, 32, 8); b.kugel("matt", "#1d1f22", 0, 0, 0, 0.07, 0.07, 0.03); [0, PI / 2, PI, -PI / 2].forEach(a => b.zyl("matt", "#2c2f33", [0, 0, 0], [Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0], 0.014, 0.012, 6)); }));
      if (q && !nah) b.bei(5.13, 1.2, -0.6, 0, 0, 0.35, 1, () => { [-0.13, 0.05].forEach((z, i) => { const m = b.bild(uhr(i), 0, 0.02, z, 0.16, 0.16, -PI / 2, { emissive: "#ffffff", emissiveMap: uhr(i), emissiveIntensity: 0.75 }); m.geometry = new T.CircleGeometry(0.075, 26); }); b.bild(navi(), 0, 0.03, 0.32, 0.27, 0.15, -PI / 2, { emissive: "#ffffff", emissiveMap: navi(), emissiveIntensity: 0.8 }); for (let i = 0; i < 10; i++) b.kiste("licht", ["#e23b3b", "#f2c200", "#39c46a", "#f2f2f2", "#4aa3ee"][i % 5], -0.005, -0.1, -0.24 + i * 0.05, 0.015, 0.022, 0.032, 0.005); });
      b.flaeche("glas", "#d6ecf3", (u, w) => [4.0, AV.misch(0.95, 2.3, w), AV.misch(-1.2, -0.3, u)]);
      b.kiste("matt", "#5b6167", 4.0, 0.67, -0.75, 0.04, 0.58, 0.95);
      const fahr = AV.person(Object.assign({ q, ohneArme: nah, jacke: "#27466f", hose: "#22293a", haar: "#5b5b5b", kragen: "#f2f2f2" }, o.fahrer));
      AV.sitzen(fahr, { hx: 0.05, hy: 1.12, neig: -0.13, hand: [0.5, 1.28], fussL: [0.55, 0.5], fussR: [0.6, 0.5], breit: -0.02 });
      AV.einbauen(b, fahr, 4.42, 0, -0.68);
      /* Fahrgäste */
      const r = AV.zufall(7), JK = ["#c94f3d", "#4a8f6b", "#e0a83c", "#6c5aa6", "#3f7fb8", "#8a5a3c", "#d67a9a"], HF = ["#e8b48f", "#d79a72", "#9c6a48", "#6f4a34", "#f0c5a3"], HA = ["#2b1c14", "#c9a05a", "#6b4326", "#a8a8a8", "#8c3b1f"];
      [[2.2, -0.98], [2.2, 0.98], [-0.75, -0.98], [-1.55, 0.52], [1.35, -0.52], [-4.4, -0.98], [0.5, -0.98]].forEach(([x, z], i) => {
        const p = AV.person({ q: Math.min(q, 1), jacke: JK[i], haut: HF[i % 5], haar: HA[(i * 2) % 5], hose: ["#34435c", "#4a4038", "#2b2f36"][i % 3], muetze: i === 3 ? "#c94f3d" : 0, ...AV.vielfalt(i) });
        AV.sitzen(p, { hx: 0.075, hy: 1.0, neig: -0.09, hand: [0.4, 1.04], fussL: [0.47, 0.4], fussR: [0.45, 0.4], blick: (r() - 0.5) * 1.2 });
        AV.einbauen(b, p, x - 0.06, 0, z);
      });
      [[0.75, 0.2, 1.2], [-4.1, 0.16, 2]].forEach(([x, z, ry], i) => { const p = AV.person({ q: Math.min(q, 1), jacke: JK[4 + i], rucksack: "#444", ...AV.vielfalt(i + 11) }); p.userData.B[5].rotation.z = 2.75; p.userData.B[6].rotation.z = 0.25; AV.einbauen(b, p, x, 0.39, z, ry); });
      const f = b.fertig(); if (nah) { lenkGruppe = AV.lenkradMitHaenden(lenk); f.add(lenkGruppe); spG = AV.innenspiegel("bus", [5.62, 1.9, 0.06], -0.3); f.add(spG); }
      [cF, cR].forEach(c => b.beide(s => { const w = autoRad(q, R, 0.29, 1).fertig(); w.position.set(c, R, s * 1.08); if (s < 0) w.scale.z = -1; f.add(w); rad.push(w); }));
      return f;
    }, [0, 34, 90]));
    /* Scheibenwischer: stehen flach und wischen bei Regen */
    const wischer = [];
    [-0.78, 0.36].forEach(z => { const b = new Bau(1); b.zyl("matt", "#17181b", [0, 0, 0], [0, 0.72, 0], 0.012, 0.008, 5); b.kiste("matt", "#17181b", 0.008, 0.72, 0, 0.012, 0.8, 0.016); const m = b.fertig(false); m.position.set(6.035, 1.1, z); m.rotation.x = 1.45; g.add(m); wischer.push(w => (m.rotation.x = 1.45 - w * 0.98)); });
    return { g, tick: weg => rad.forEach(r => (r.rotation.z = -weg / R)), R, laenge: L, augen: [4.55, 1.86, -0.68], bus: true, lenkrad: lenkGruppe, sp: { innen: { g: spG, hoch: [0, 0.26, -0.56], b: 0.43, h: 0.112, von: [-6.2, 2.1, 0], nach: [-14, 1.5, 0] }, aussen: { p: [5.688, 1.88, -1.685], dreh: 0.45, b: 0.27, h: 0.5, von: [5.7, 2.1, -1.6], nach: [-6, 1.05, -1.9], hoch: 1 } }, tacho: { p: [5.46, 1.2, -0.68], neig: -0.855, vor: [-0.0165, 0.045, -0.115], l: 0.064, max: 100 }, wischer, lichter: { vorn: [[6.06, 0.62, -0.9], [6.06, 0.62, 0.9]], hinten: [[-6.06, 1.25, -1], [-6.06, 1.25, 1]], blink: [[6.02, 0.62, 1.1], [-6.06, 0.99, 1], [1.6, 0.5, 1.29]] } };
  };
})();
