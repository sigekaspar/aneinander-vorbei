/* Die Umgebung der Musterszene: Gelände mit Bergen, Strasse, Häuser, Parkplatz, Haltestelle, Ufer, Himmel */
(function () {
  AV.Bau.prototype.fahrzeug = false;
  const T = THREE, { Bau, M, dunkler, misch, weich, klemm, fbm, rausch } = AV, PI = Math.PI;
  const SEE = -0.75;
  const ufer = (AV.ufer = x => 14.5 + (AV.steil ? 0 : 1) * weich(0, 14, x) * (3 + 1.6 * Math.sin(x * 0.09) + 1.1 * Math.sin(x * 0.23)));
  /* Südufer des Sees; bei grossen Karten ist der See breiter */
  AV.see = x => (AV.zStreif ? 128 : 92) + 9 * Math.sin(x * 0.031 + 1) + 5 * Math.sin(x * 0.083);
  const grat = (x, z) => (1 - Math.abs(2 * fbm(x, z, 5) - 1)) ** 2.4;
  /* rand: wo seitlich die Hügel beginnen, nord: wo hinten; steil: Ufermauer statt Strand (für die anderen Orte) */
  AV.rand = 94; AV.nord = 46;
  const hoehe = (AV.hoehe = (x, z) => {
    const RA = AV.rand, NO = AV.nord;
    const gr = AV.zStreif ? 1 : 0, ax = Math.abs(x), bx = gr ? Math.max(0, ax - RA + 60) : ax, bz = gr ? -z - NO + 40 : -z, d = z - ufer(x), weit = AV.steil ? RA + 70 : RA + 26, ex = weit + 7 * Math.sin(z * 0.045) - ax, ez = AV.see(x) - z, dz = z - ufer(x), nk = Math.min(45, Math.max(0, dz)), sk = Math.min(45, Math.max(0, ez)), rein = Math.min(ex - 90 + Math.sqrt(2025 - (45 - nk) ** 2) + Math.sqrt(2025 - (45 - sk) ** 2), ez), aussen = weich(-6, 12, -rein), land = misch(1 - (AV.steil ? weich(-120, 22, z) : weich(8, 26, z)), 1, weich(-6, 16, -ex));
    let h = -0.06;
    /* Hügel beim Tunnel */
    if (ax > RA) { const s = ax - RA, br = Math.max(0, Math.abs(z) - 9); h += ((gr ? 3 * weich(0, 30, s) : 9 * weich(0, 2.8 + br * 0.9, s)) + Math.min(s, 220) * 0.16 * (0.5 + fbm(x * 0.03, z * 0.03, 3)) + 160 * weich(130, 560, bx) * (0.25 + grat(x * 0.004 + 3, z * 0.004))) * land; }
    /* Hügel und Berge im Norden */
    if (z < -NO) h += weich(NO, NO + 74, -z) * (5 + 22 * fbm(x * 0.012, z * 0.012, 3)) + weich(110, 520, bz) * (50 + 330 * grat(x * 0.0032 + 5.3, z * 0.0032 + 1.7)) * (0.75 + 0.35 * weich(0, 400, ax));
    if (AV.ruecken) h += AV.ruecken(x, z);
    /* Im Süden liegt der See, dahinter beginnen Hügel und Berge wie im Norden */
    if (ez < 0) h += weich(0, 74, -ez) * (4 + 20 * fbm(x * 0.012 + 7, z * 0.012, 3)) + weich(60, 420, -ez) * (50 + 300 * grat(x * 0.0034 + 1.3, z * 0.0034 + 8)) * (0.75 + 0.35 * weich(0, 400, ax));
    if (d > 0) {
      const w = Math.max(x < 1 || AV.steil ? -1.7 - Math.min(3, d * 0.08) : -0.06 - Math.min(3.6, d * misch(0.9, 0.16, weich(1, 9, x))), -0.3 - Math.max(0, rein) * 0.3);
      h = misch(w, h, aussen);
    }
    return AV.huegel ? AV.huegel(x, z, h) : h;
  });

  AV.gelaende = function () {
    const gr = AV.QU.q > 1 ? 1 : 1.9, linien = (nah, w, stop) => { const a = []; let x = 0, d = nah * Math.min(gr, 1.4); while (x < stop) { a.push(x); if (x > w) d *= 1.13; x += Math.min(d, 15 * gr); } return [...a.slice(1).map(v => -v), ...a, ...[]].sort((p, q) => p - q); };
    const xs = [...new Set([...linien(3, 88, 900).filter(x => Math.abs(Math.abs(x) - 95) > 1.8), -94, -96.8, 94, 96.8, ...(AV.zStreif ? [-AV.rand, AV.rand] : []), ...(AV.loch ? AV.loch.x : [])])].filter(x => !AV.loch || AV.loch.x.includes(x) || !AV.loch.x.some(l => Math.abs(l - x) < 1)).sort((a, b) => a - b),
      zs = [...new Set([...linien(3, 46, 850).filter(z => Math.abs(z - 14.5) > 0.6 && Math.abs(Math.abs(z) - 6) > 1 && z > -851 && z < 560), 14.4, 14.6, -6, 6, ...(AV.zStreif ? [-AV.nord] : []), ...(AV.loch ? AV.loch.z : [])])].filter(z => !AV.loch || AV.loch.z.includes(z) || !AV.loch.z.some(l => Math.abs(l - z) < 1)).sort((a, b) => a - b);
    const p = [], c = [], u = [], nah = [], fern = [], F = new T.Color(), H = {}, n = zs.length;
    const g1 = new T.Color("#74c46a"), g2 = new T.Color("#5cb562"), g3 = new T.Color("#a4d67c"), fels = new T.Color("#b3aca4"), fels2 = new T.Color("#cbc4ba"), schnee = new T.Color("#ffffff"), sand = new T.Color("#f3d98a"), tief = new T.Color("#4aa3cf"), wald = new T.Color("#4fa35c");
    xs.forEach(x => zs.forEach(z => {
      const h = hoehe(x, z), st = Math.hypot(hoehe(x + 1.5, z) - hoehe(x - 1.5, z), hoehe(x, z + 1.5) - hoehe(x, z - 1.5)) / 3, r = rausch(x * 0.07, z * 0.07), r2 = rausch(x * 0.35 + 9, z * 0.35);
      p.push(x, h, z);
      F.copy(g1).lerp(g2, r).lerp(g3, r2 * 0.35);
      if (h > 14) F.lerp(wald, weich(14, 50, h) * 0.55);
      F.lerp(r2 > 0.5 ? fels : fels2, Math.max(weich(0.62, 1.05, st), weich(95, 150, h + r * 40)));
      F.lerp(schnee, weich(165, 205, h + r * 45 - st * 22));
      const d = z - ufer(x);
      if (d > -1.2 && h < 3) { F.lerp(sand, weich(-1.2, 0.5, d) * (1 - weich(0.4, 1.8, h))); F.lerp(tief, weich(-0.9, -2.8, h)); }
      c.push(F.r, F.g, F.b); u.push(x / 6, z / 6);
    }));
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < n - 1; j++) {
      const X = (xs[i] + xs[i + 1]) / 2, Z = (zs[j] + zs[j + 1]) / 2;
      if (AV.rand === 94 && Math.abs(Z) < 6 && Math.abs(X) > 94 && Math.abs(X) < 96.8) continue;
      if (AV.loch && AV.loch.drin(X, Z)) continue; /* hier liegt eigener Boden */
      const a = i * n + j, b = a + n, ziel = Math.abs(X) < (AV.zStreif ? AV.rand : 94) && Z > (AV.zStreif ? -AV.nord : -46) && Z < 40 ? nah : fern;
      ziel.push(a, a + 1, b, b, a + 1, b + 1);
    }
    const g = new T.Group();
    [[nah, "gras"], [fern, "fern"]].forEach(([ix, m]) => {
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(p, 3)); geo.setAttribute("color", new T.Float32BufferAttribute(c, 3)); geo.setAttribute("uv", new T.Float32BufferAttribute(u, 2));
      geo.setIndex(ix); geo.computeVertexNormals();
      const k = new T.Mesh(geo, M[m]); k.receiveShadow = true; g.add(k);
    });
    return g;
  };

  /* ---------- Wasser ---------- */
  AV.wasser = function () {
    const g0 = new T.PlaneGeometry(1300, 560).rotateX(-PI / 2), m = new T.Mesh(g0, AV.farbstift({ vertexColors: false, color: "#8fd0ff", transparent: true, opacity: 0.86 }, 7, { tusche: 0.9 }));
    m.position.set(0, SEE, 294); m.receiveShadow = true; m.renderOrder = 1;
    /* Schaumsaum am Kiesstrand */
    const b = new Bau(2), pts = []; for (let x = 7; x < 93; x += 0.7) pts.push(x);
    const schaum = new T.Group();
    [0, 1].forEach(i => { b.gitter("licht", "#ffffff", pts.map(x => { const z = ufer(x) + 0.69 / misch(0.9, 0.16, weich(1, 9, x)) + i * 0.8 + rausch(x * 0.6, i * 7) * 0.5, br = 0.08 + 0.16 * rausch(x * 1.1 + 5, i); return [[x, SEE + 0.02, z], [x, SEE + 0.02, z + br]]; })); });
    const sg = b.fertig(false); sg.children[0].material = AV.farbstift({ transparent: true, depthWrite: false }, 0, { tusche: 0, wasch: 0.2 }); sg.children[0].renderOrder = 2; schaum.add(sg);
    return { m, schaum, tick: t => { sg.position.z = Math.sin(t * 0.8) * 0.22; } };
  };

  /* ---------- Schilder ---------- */
  const mann = (x, X, Y, s) => { x.beginPath(); x.arc(X, Y - 0.78 * s, 0.13 * s, 0, 7); x.fill(); x.lineWidth = 0.15 * s; x.lineCap = "round"; x.lineJoin = "round"; [[[0, -0.58], [-0.02, -0.25], [0.2, 0.12]], [[-0.02, -0.25], [-0.1, 0], [-0.26, 0.12]]].forEach(l => { x.beginPath(); l.forEach((p, i) => x[i ? "lineTo" : "moveTo"](X + p[0] * s, Y + p[1] * s)); x.stroke(); }); x.lineWidth = 0.09 * s; [[[0, -0.55], [0.2, -0.36], [0.3, -0.24]], [[0, -0.55], [-0.2, -0.38], [-0.24, -0.2]]].forEach(l => { x.beginPath(); l.forEach((p, i) => x[i ? "lineTo" : "moveTo"](X + p[0] * s, Y + p[1] * s)); x.stroke(); }); };
  const TAF = {
    zebra: (x, w) => { x.fillStyle = "#1b62b5"; x.fillRect(0, 0, w, w); x.strokeStyle = "#fff"; x.lineWidth = 5; x.strokeRect(6, 6, w - 12, w - 12); x.fillStyle = "#fff"; x.beginPath(); x.moveTo(w / 2, 26); x.lineTo(w - 24, w - 34); x.lineTo(24, w - 34); x.fill(); x.fillStyle = x.strokeStyle = "#111"; mann(x, w / 2, w - 62, 88); for (let i = 0; i < 5; i++) x.fillRect(66 + i * 27, w - 48, 15, 9); },
    t50: (x, w) => { x.fillStyle = "#d8232a"; x.beginPath(); x.arc(w / 2, w / 2, w / 2 - 2, 0, 7); x.fill(); x.fillStyle = "#fff"; x.beginPath(); x.arc(w / 2, w / 2, w / 2 - 34, 0, 7); x.fill(); x.fillStyle = "#111"; x.font = "bold 118px Arial"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("50", w / 2, w / 2 + 8); },
    p: (x, w) => { x.fillStyle = "#1b62b5"; x.fillRect(0, 0, w, w); x.strokeStyle = "#fff"; x.lineWidth = 6; x.strokeRect(7, 7, w - 14, w - 14); x.fillStyle = "#fff"; x.font = "bold 200px Arial"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("P", w / 2, w / 2 + 12); },
    halt: (x, w) => { x.fillStyle = "#1b62b5"; x.fillRect(0, 0, w, w); x.fillStyle = "#fff"; x.fillRect(36, 60, 184, 118); x.fillStyle = "#1b62b5"; for (let i = 0; i < 4; i++) x.fillRect(50 + i * 41, 76, 33, 40); x.fillStyle = "#111"; [84, 172].forEach(X => { x.beginPath(); x.arc(X, 182, 19, 0, 7); x.fill(); }); },
    velo: (x, w) => { x.clearRect(0, 0, w, w); x.strokeStyle = "#f2c200"; x.lineWidth = 13; [66, 190].forEach(X => { x.beginPath(); x.arc(X, 160, 42, 0, 7); x.stroke(); }); x.beginPath(); [[66, 160], [96, 96], [168, 96], [122, 160], [66, 160]].forEach((p, i) => x[i ? "lineTo" : "moveTo"](...p)); x.moveTo(122, 160); x.lineTo(90, 78); x.moveTo(72, 78); x.lineTo(108, 78); x.moveTo(190, 160); x.lineTo(162, 66); x.lineTo(188, 60); x.stroke(); },
    bus: (x, w) => { x.clearRect(0, 0, w, w); x.fillStyle = "#f2c200"; x.font = "bold 128px Arial"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("BUS", w / 2, w / 2, w - 8); }
  };
  const tcache = {}, tafel = k => tcache[k] || (tcache[k] = AV.leinwand(256, 256, TAF[k]));
  const wegw = {}, wegweiser = (t, f, tx) => wegw[t] || (wegw[t] = AV.leinwand(512, 112, (x, w, h) => { x.fillStyle = f; x.fillRect(0, 0, w, h); x.strokeStyle = tx; x.lineWidth = 5; x.strokeRect(7, 7, w - 14, h - 14); x.fillStyle = tx; x.font = "bold 60px Arial"; x.textBaseline = "middle"; x.fillText(t, 26, h / 2 + 4, w - 100); x.beginPath(); x.moveTo(w - 62, 30); x.lineTo(w - 24, h / 2); x.lineTo(w - 62, h - 30); x.lineWidth = 10; x.stroke(); }));
  const pfosten = (b, x, z, h) => { b.zyl("metall", "#9aa1a7", [x, 0, z], [x, h, z], 0.03, 0.03, 10); b.zyl("metall", "#7d848a", [x, 0.1, z], [x, 0.2, z], 0.055, 0.05, 10); b.kugel("metall", "#9aa1a7", x, h, z, 0.031, 0.02, 0.031, 8); };
  const schild = (b, x, z, ry, liste) => {
    const oben = liste.reduce((s, l) => s + l[2] + 0.06, 2.1);
    pfosten(b, x, z, oben);
    let y = oben;
    liste.forEach(([k, w, h, art]) => {
      y -= h / 2 + 0.03;
      b.bei(x, y, z, 0, ry, 0, 1, () => {
        if (art === "rund") { b.zyl("metall", "#8b9298", [0.035, 0, 0], [0.05, 0, 0], w / 2 + 0.008, w / 2 + 0.008, 30); const m = b.bild(tafel(k), 0.052, 0, 0, w, h, PI / 2); m.geometry = new T.CircleGeometry(w / 2, 30); }
        else { b.kiste("metall", "#8b9298", 0.043, 0, 0, 0.012, h + 0.02, w + 0.02, 0.005); b.bild(typeof k === "string" ? tafel(k) : k, 0.052, 0, 0, w, h, PI / 2); }
        [-0.12, 0.12].forEach(d => b.kiste("metall", "#6e757b", 0.01, d * (h / 0.6), 0, 0.08, 0.03, 0.09, 0.008));
      });
      y -= h / 2 + 0.03;
    });
  };

  /* ---------- Pflanzen ---------- */
  const blob = (b, x, y, z, r, fein, col, sd) => {
    const g = new T.IcosahedronGeometry(1, fein), P = g.attributes.position, v = new T.Vector3();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const k = 0.8 + 0.42 * rausch(v.x * 2.1 + sd, v.y * 2.1 + v.z * 1.7 + sd); P.setXYZ(i, x + v.x * r * k, y + v.y * r * 0.86 * k, z + v.z * r * k); }
    g.computeVertexNormals();
    const c = new T.Color(col), d = new T.Color(col).multiplyScalar(0.55), F = new T.Color();
    /* einzelne Blätter auf der Krone */
    if (fein > 1) { const rr = AV.zufall(Math.round(sd * 97)), p = [], ix = [], nn = 90; for (let i = 0; i < nn; i++) { const u = rr() * 2 - 1, a = rr() * 6.283, s = Math.sqrt(1 - u * u), n = new T.Vector3(Math.cos(a) * s, u, Math.sin(a) * s), k = r * (0.92 + rr() * 0.16), t = new T.Vector3(rr() - 0.5, rr() - 0.5, rr() - 0.5).cross(n).normalize(), q = n.clone().cross(t).multiplyScalar(0.45).addScaledVector(n, 0.55).normalize(), g0 = 0.1 + rr() * 0.07, o = n.clone().multiplyScalar(k).add(new T.Vector3(x, y, z)); o.y = y + (o.y - y) * 0.88; [[0, 0], [-0.55, 0.9], [0, 2], [0.55, 0.9]].forEach(([h, l]) => p.push(o.x + (t.x * h + q.x * l) * g0, o.y + (t.y * h + q.y * l) * g0, o.z + (t.z * h + q.z * l) * g0)); const e = i * 4; ix.push(e, e + 1, e + 2, e, e + 2, e + 3); } const lg = new T.BufferGeometry(); lg.setAttribute("position", new T.Float32BufferAttribute(p, 3)); lg.setIndex(ix); lg.computeVertexNormals(); const hell = new T.Color(col).lerp(new T.Color("#d8ea8a"), 0.22); b.roh(lg, "laub", (X, Y, Z, i) => F.copy(d).lerp(hell, klemm((Y - y) / r * 0.45 + 0.55)).multiplyScalar(0.8 + 0.4 * (((i >> 2) * 0.37) % 1))); }
    b.roh(g, "laub", (X, Y, Z, i) => F.copy(d).lerp(c, klemm((P.getY(i) - y) / r * 0.5 + 0.55)).multiplyScalar(0.92 + 0.16 * rausch(X * 5 + sd, Z * 5)));
  };
  const laubbaum = (sd, col, fein, grob = 1) => { const b = new Bau(fein ? 2 : 0), r = AV.zufall(sd); b.huelle("laub", "#6f5138", [[0, 0, 0, 0.24, 0.24], [0.4, 0, 0, 0.15, 0.15], [1.6, 0.04, 0, 0.12, 0.12], [2.8, 0, 0.03, 0.08, 0.08]], "y", 2, 9); const n = fein ? 11 : 4; if (fein) for (let i = 0; i < 4; i++) { const a = i * 1.6; b.zyl("laub", "#6f5138", [0.02, 1.5 + i * 0.15, 0], [Math.cos(a) * 0.9, 2.6 + i * 0.1, Math.sin(a) * 0.9], 0.055, 0.025, 6); } for (let i = 0; i < n; i++) { const a = i * 2.4, d = i === 0 ? 0 : 0.55 + 0.55 * r(); blob(b, Math.cos(a) * d, 2.5 + (i / n) * 1.6 + r() * 0.3, Math.sin(a) * d, fein ? 0.72 + r() * 0.35 : 1.0, fein ? 2 : grob, col, sd + i * 3.1); } return b.geo("laub"); };
  const tanne = (sd, fein) => { const b = new Bau(2), n = fein ? 8 : 4, s = fein ? 14 : 6, r = AV.zufall(sd); b.zyl("laub", "#5d4431", [0, 0, 0], [0, 1.2, 0], 0.16, 0.13, 4); for (let i = 0; i < n; i++) { const y = 0.7 + (i / n) * 5.1, R = 1.55 * (1 - i / (n + 0.4)) + 0.12, H = fein ? 1.25 : 2.0, P = [[], [], []]; for (let j = 0; j <= s; j++) { const k = j % s, a = (k / s) * PI * 2 + i * 0.4, z = (k % 2 ? 0.74 : 1.06) * (0.9 + 0.2 * rausch(k * 3.3 + sd, i)); P[0].push([Math.cos(a) * R * 0.25, y + 0.1, Math.sin(a) * R * 0.25]); P[1].push([Math.cos(a) * R * z, y - (k % 2 ? 0 : 0.16), Math.sin(a) * R * z]); P[2].push([0, y + H, 0]); } const c1 = new T.Color(["#2f9150", "#3a9a4c", "#2b8455"][sd % 3]), F = new T.Color(); b.gitter("laub", (X, Y) => F.copy(c1).multiplyScalar(0.62 + 0.6 * klemm((Y - y + 0.2) / H)), P); } return b.geo("laub"); };
  const streu = (geo, liste, schatten, mat = M.laub, ganz = 0) => { if (!ganz && liste.length > 250) { const f = {}, g = new T.Group(), w = (mat === M.halm ? 40 : 75) * (AV.QU.q > 1 ? 1 : 2.2); liste.forEach(p => { const k = Math.floor(p[0] / w) + "_" + Math.floor(p[2] / w); (f[k] = f[k] || []).push(p); }); Object.values(f).forEach(l => g.add(streu(geo, l, schatten, mat, 1))); return g; } const m = new T.InstancedMesh(geo, mat, liste.length), X = new T.Matrix4(), q = new T.Quaternion(), a = new T.Vector3(0, 1, 0), F = new T.Color(); liste.forEach((p, i) => { q.setFromAxisAngle(a, p[4] || 0); m.setMatrixAt(i, X.compose(new T.Vector3(p[0], p[1], p[2]), q, new T.Vector3(p[3], p[3] * (p[5] || 1), p[3]))); const h = p[6] === undefined ? 1 : p[6]; m.setColorAt(i, F.setRGB(h, h, h * 0.95)); }); m.castShadow = schatten; m.computeBoundingSphere(); if (mat === M.halm) m.layers.set(3); return m; };
  const hecke = (b, x0, x1, z0, z1, h) => { const g = new T.BoxGeometry(x1 - x0, h, z1 - z0, Math.ceil((x1 - x0) / (b.q > 1 ? 0.13 : 0.28)), b.q > 1 ? 9 : 5, Math.max(3, Math.ceil((z1 - z0) / (b.q > 1 ? 0.13 : 0.28)))), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const X = P.getX(i), Y = P.getY(i), Z = P.getZ(i), k = 1 + 0.0; P.setXYZ(i, X + (rausch(X * 9, Y * 9 + Z * 5) - 0.5) * 0.13 * k, Y + (Y > 0 ? (rausch(X * 4 + 3, Z * 4) - 0.5) * 0.13 : 0), Z + (rausch(X * 9 + 8, Y * 10) - 0.5) * 0.13); } g.translate((x0 + x1) / 2, h / 2, (z0 + z1) / 2); g.computeVertexNormals(); const F = new T.Color(), c = new T.Color("#46a850"); b.roh(g, "laub", (X, Y, Z) => F.copy(c).multiplyScalar(0.6 + 0.5 * (Y / h) + 0.25 * rausch(X * 7, Z * 7 + Y * 6))); };
  const blumen = (b, x0, x1, y, z, farben, sd = 1) => { const r = AV.zufall(sd); for (let x = x0; x < x1; x += 0.1) { b.kugel("laub", "#3f8a3c", x, y, z + (r() - 0.5) * 0.08, 0.07, 0.07, 0.07, 6); for (let i = 0; i < 2; i++) b.kugel("laub", farben[Math.floor(r() * farben.length)], x + r() * 0.08, y + 0.05 + r() * 0.05, z + (r() - 0.3) * 0.13, 0.034, 0.03, 0.034, 5); } };

  /* ---------- Hausbau ---------- */
  /* Wand in der Ebene z=0 (Blick +z), Öffnungen werden wirklich ausgespart */
  const wand = (b, mat, col, l, h, off, o = {}) => {
    const X = [...new Set([0, l, ...off.flatMap(f => [f.x, f.x + f.w])])].sort((p, q) => p - q), Y = [...new Set([0, h, ...off.flatMap(f => [f.y, f.y + f.h])])].sort((p, q) => p - q);
    for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Y.length - 1; j++) { const mx = (X[i] + X[i + 1]) / 2, my = (Y[j] + Y[j + 1]) / 2; if (off.some(f => mx > f.x && mx < f.x + f.w && my > f.y && my < f.y + f.h)) continue; const mt = typeof mat === "function" ? mat(my) : [mat, col]; b.viereck(mt[0], mt[1], [X[i], Y[j], 0], [X[i + 1], Y[j], 0], [X[i + 1], Y[j + 1], 0], [X[i], Y[j + 1], 0]); }
    off.forEach((f, i) => b.bei(f.x, f.y, 0, 0, 0, 0, 1, () => oeffnung(b, f, col, o, i)));
  };
  const oeffnung = (b, f, wandCol, o, idx) => {
    const { w, h } = f, d = 0.17, ra = f.rahmen || o.rahmen || "#fbfaf6", q = b.q, r = AV.zufall(idx * 31 + Math.round(w * 90 + h * 7));
    [[[0, 0], [w, 0]], [[w, 0], [w, h]], [[w, h], [0, h]], [[0, h], [0, 0]]].forEach(([p, s]) => b.viereck("matt", "#e9e5dc", [p[0], p[1], 0], [s[0], s[1], 0], [s[0], s[1], -d], [p[0], p[1], -d]));
    /* Raum dahinter */
    const T2 = f.laden2 ? 2.6 : 1.3, W = ["#e9cf9f", "#cfdcc4", "#edc09a", "#bccbe2", "#f0dcb8", "#e3c4cf", "#c4dcd8", "#f3e2a4", "#d8c8e4"][Math.floor(r() * 9)], z0 = -d - 0.01, z1 = -d - T2;
    if (f.art !== "tuer") {
      b.viereck("raum", dunkler(W, 0.72), [0, 0, z1], [w, 0, z1], [w, h, z1], [0, h, z1]);
      b.viereck("raum", dunkler(W, 0.6), [0, 0, z0], [0, 0, z1], [0, h, z1], [0, h, z0]); b.viereck("raum", dunkler(W, 0.6), [w, 0, z0], [w, 0, z1], [w, h, z1], [w, h, z0]);
      b.viereck("raum", dunkler(W, 0.8), [0, 0, z0], [w, 0, z0], [w, 0, z1], [0, 0, z1]); b.viereck("raum", dunkler(W, 0.9), [0, h, z0], [w, h, z0], [w, h, z1], [0, h, z1]);
    }
    const st = (x, y, l, hh, t = 0.05, c = ra, z = -d + 0.04) => b.kiste("matt", c, x, y, z, l, hh, t, 0.008);
    if (f.art === "tuer") {
      const c = f.farbe || "#7a4a2b";
      st(w / 2, h - 0.04, w, 0.08); st(0.035, h / 2, 0.07, h); st(w - 0.035, h / 2, 0.07, h);
      b.kiste("holz", c, w / 2, h / 2 - 0.04, -d + 0.02, w - 0.14, h - 0.1, 0.05, 0.01);
      if (q) { [[0.3, 0.55], [0.3, 1.0]].forEach(([, y]) => b.beide(s => b.kiste("matt", dunkler(c, 0.82), w / 2 + s * w * 0.19, y, -d + 0.05, w * 0.28, 0.34, 0.02, 0.01))); b.kiste("glasD", "#cfe3ea", w / 2, h - 0.52, -d + 0.05, w * 0.6, 0.5, 0.012); b.beide(s => b.kiste("matt", c, w / 2 + s * 0.1, h - 0.52, -d + 0.06, 0.025, 0.5, 0.02)); b.zyl("metall", "#d9c27a", [w - 0.2, 1.02, -d + 0.05], [w - 0.2, 1.02, -d + 0.12], 0.014, 0.014, 8); b.zyl("metall", "#d9c27a", [w - 0.2, 1.02, -d + 0.12], [w - 0.32, 1.02, -d + 0.12], 0.012, 0.012, 8); b.kiste("matt", "#3c3a37", w / 2, 0.02, 0.25, w * 0.8, 0.02, 0.42); b.kiste("metall", "#d8dce0", w + 0.2, 1.35, 0.012, 0.12, 0.2, 0.025, 0.006); }
      b.kiste("stein", "#c4bfb4", w / 2, -0.04, 0.22, w + 0.3, 0.12, 0.6, 0.01);
      if (f.vordach !== false) { b.bei(w / 2, h + 0.35, 0.45, 0.28, 0, 0, 1, () => b.kiste("ziegel", o.dach || "#b5523c", 0, 0, 0, w + 0.7, 0.07, 1.05)); b.beide(s => b.rohr("holz", "#7a5536", [[w / 2 + s * (w / 2 + 0.22), h - 0.15, 0.02], [w / 2 + s * (w / 2 + 0.22), h + 0.18, 0.8]], 0.035, 2, 5)); }
      return;
    }
    /* Fenster */
    b.viereck("glas", "#cfeaff", [0.03, 0.03, -d + 0.035], [w - 0.03, 0.03, -d + 0.035], [w - 0.03, h - 0.03, -d + 0.035], [0.03, h - 0.03, -d + 0.035]);
    const rb = f.schau ? 0.05 : 0.065;
    st(w / 2, rb / 2, w, rb); st(w / 2, h - rb / 2, w, rb); st(rb / 2, h / 2, rb, h); st(w - rb / 2, h / 2, rb, h);
    const teile = f.teile || (w > 1.7 ? 3 : w > 0.75 ? 2 : 1);
    for (let i = 1; i < teile; i++) st((w * i) / teile, h / 2, 0.055, h - 0.05, 0.055);
    if (!f.gross && !f.schau && q) for (let i = 0; i < teile; i++) st((w * (i + 0.5)) / teile, h * 0.62, w / teile - 0.05, 0.025, 0.03);
    if (!f.schau) {
      if (q) b.beide(s => b.flaeche("matt", f.vorhang || ["#f4efe4", "#e8d9c0", "#dfe6ea"][Math.floor(r() * 3)], (u, v) => { const br = w * (0.2 + 0.05 * (1 - v)); return [s < 0 ? 0.05 + u * br : w - 0.05 - u * br, 0.05 + v * (h - 0.1), -d - 0.06 + 0.022 * Math.sin(u * 22)]; }, q === 2 ? 14 : 6, 1));
      b.kiste("stein", "#cfcabf", w / 2, -0.03, 0.05, w + 0.16, 0.07, 0.22, 0.012);
      if (r() < 0.3) b.kugel("licht", "#ffe2a0", w * 0.5, h * 0.8, -d - 0.7, 0.13, 0.1, 0.13, 10);
      else if (q && r() < 0.6 && !f.gross) { b.zyl("matt", "#b8623e", [w * 0.5, 0.0, -d - 0.13], [w * 0.5, 0.12, -d - 0.13], 0.05, 0.065, 10); b.kugel("laub", "#4c8f3f", w * 0.5, 0.22, -d - 0.13, 0.1, 0.12, 0.09, 6); }
    }
    if (f.laden && q >= 0) b.beide(s => {
      const lw = w * 0.5, X = s < 0 ? -lw / 2 - 0.04 : w + lw / 2 + 0.04;
      [[0, h / 2 - 0.035, lw, 0.07], [0, -h / 2 + 0.035, lw, 0.07], [0, 0, lw, 0.06], [-lw / 2 + 0.03, 0, 0.06, h], [lw / 2 - 0.03, 0, 0.06, h]].forEach(([x, y, l, hh]) => b.kiste("matt", f.laden, X + x, h / 2 + y, 0.04, l, hh, 0.045, 0.006));
      const n = [0, 9, 20][q]; for (let i = 0; i < n; i++) b.bei(X, 0.08 + ((i + 0.5) / n) * (h - 0.16), 0.035, 0.6, 0, 0, 1, () => b.kiste("matt", dunkler(f.laden, 0.93), 0, 0, 0, lw - 0.1, (h - 0.16) / n * 0.95, 0.01)); if (!n) b.kiste("matt", f.laden, X, h / 2, 0.035, lw, h, 0.03);
    });
    if (f.kasten) { b.kiste("holz", "#8a5b38", w / 2, -0.02, 0.24, w + 0.05, 0.17, 0.2, 0.015); blumen(b, 0.02, w, 0.1, 0.26, f.kasten, idx + 3); }
  };
  const reihen = (l, n, stock, o = {}) => { const a = [], w = o.w || 1.0, h = o.h || 1.3; for (let s = o.ab || 0; s < stock; s++) for (let i = 0; i < n; i++) { const m = (l * (i + 0.5)) / n; if (o.ohne && o.ohne(s, i)) continue; a.push({ x: m - w / 2, y: (o.sockel || 0.45) + 0.85 + s * 2.75, w, h, laden: o.laden, kasten: o.kasten && s > 0 ? o.kasten : 0 }); } return a; };

  /* Haus mit Satteldach, First parallel zu x; Ursprung = Mitte, Front = +z */
  AV.haus = function (b, o) {
    const { l, t, stock } = o, so = 0.45, H = so + stock * 2.75 + 0.1, neig = o.neig || 0.72, ue = o.ueber || 0.65, fh = (t / 2) * neig, wm = o.wm || "putz", col = o.farbe, q = b.q, dz = o.dach || "#ff6a55";
    const mat = o.holzAb ? y => (y > o.holzAb ? ["holz", o.holz] : [wm, col]) : wm;
    const sei = [[l, o.vorn, 0, -l / 2, t / 2], [t, o.rechts, PI / 2, l / 2, t / 2], [l, o.hinten, PI, l / 2, -t / 2], [t, o.links, -PI / 2, -l / 2, -t / 2]];
    sei.forEach(([w, of, ry, x, z], i) => b.bei(x, 0, z, 0, ry, 0, 1, () => {
      wand(b, mat, col, w, H, of || [], o);
      b.kiste("stein", o.sockel || "#a9a49a", w / 2, so / 2 - 0.1, 0.02, w + 0.08, so + 0.2, 0.06);
      if (i % 2) { const m = o.holzAb ? ["holz", o.holz] : [wm, col]; b.platte(m[0], m[1], [[0, H], [w, H], [w / 2, H + fh]], -0.02, 0.04); if (o.giebelfenster !== false) b.bei(w / 2 - 0.45, H + 0.35, 0.03, 0, 0, 0, 1, () => oeffnungFlach(b, 0.9, 1.05, o)); }
    }));
    /* Eckquader */
    if (o.ecken) [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, c]) => { for (let i = 0; i < Math.floor((H - so) / 0.42); i++) b.kiste("stein", "#d8d2c6", a * (l / 2 - 0.12), so + 0.2 + i * 0.42, c * (t / 2 - 0.12), i % 2 ? 0.34 : 0.5, 0.36, i % 2 ? 0.5 : 0.34); });
    /* Dach */
    const L = l / 2 + ue, sl = Math.hypot(1, neig), y0 = H - ue * neig, yF = H + fh, ds = 0.14;
    b.beide(s => {
      b.flaeche("ziegel", dz, (u, v) => [misch(-L, L, u), misch(y0, yF, v) + ds, s * misch(t / 2 + ue, 0, v)], 1, 1, (i, j) => [i * 2 * L, j * (t / 2 + ue) * sl]);
      b.viereck("holz", "#a27a50", [-L, y0, s * (t / 2 + ue)], [L, y0, s * (t / 2 + ue)], [L, yF, 0], [-L, yF, 0]);
      b.viereck("matt", "#7b563a", [-L, y0, s * (t / 2 + ue)], [L, y0, s * (t / 2 + ue)], [L, y0 + ds, s * (t / 2 + ue)], [-L, y0 + ds, s * (t / 2 + ue)]);
      [-L, L].forEach(x => { b.viereck("matt", o.ort || "#8a6242", [x, y0 - 0.06, s * (t / 2 + ue)], [x, y0 + ds + 0.03, s * (t / 2 + ue)], [x, yF + ds + 0.03, 0], [x, yF - 0.06, 0]); });
      /* sichtbare Sparren */
      if (q) for (let x = -L + 0.3; x < L; x += q === 2 ? 0.75 : 1.5) b.viereck("matt", "#7b563a", [x, y0 - 0.1, s * (t / 2 + ue - 0.03)], [x, y0 + 0.02, s * (t / 2 + ue - 0.03)], [x, H + 0.02, s * t / 2], [x, H - 0.1, s * t / 2]);
      /* Ziegelreihen als echte Kante */
      if (q === 2) { const n = Math.floor(((t / 2 + ue) * sl) / 0.42); for (let i = 1; i < n; i++) { const v = i / n; b.bei(0, misch(y0, yF, v) + ds, s * misch(t / 2 + ue, 0, v), 0, 0, 0, 1, () => b.kiste("ziegel", dunkler(dz, 0.93), 0, 0.008, 0, 2 * L, 0.028, 0.03)); } }
      /* Dachrinne und Fallrohr */
      b.flaeche("metall", "#a5785a", (u, v) => { const a = PI + v * PI; return [misch(-L, L, u), y0 + 0.08 + Math.sin(a) * 0.075, s * (t / 2 + ue + 0.07) + Math.cos(a) * 0.075]; }, 1, b.s(8));
      const fx = L - ue - 0.15; b.rohr("metall", "#a5785a", [[fx, y0 + 0.01, s * (t / 2 + ue + 0.07)], [fx, y0 - 0.25, s * (t / 2 + ue - 0.1)], [fx, y0 - 0.55 , s * (t / 2 + 0.07)], [fx, 2, s * (t / 2 + 0.07)], [fx, 0.1, s * (t / 2 + 0.07)]], 0.042, 18, 7);
      if (q) for (let x = -L + 0.4; x < L; x += 0.9) b.kiste("metall", "#6a5242", x, misch(y0, yF, 0.16) + ds + 0.07, s * misch(t / 2 + ue, 0, 0.16), 0.03, 0.12, 0.05);
    });
    const nf = q ? Math.floor((2 * L) / 0.38) : 1; for (let i = 0; i < nf; i++) { const x = -L + (i * 2 * L) / nf; b.zyl("ziegel", dunkler(dz, 0.95), [x, yF + ds, 0], [x + (2 * L) / nf + 0.03, yF + ds + 0.012, 0], 0.125, 0.105, 10); }
    /* Kamin, Dachfenster, Antenne */
    const kx = -l * 0.22, kz = -t * 0.14, ky = H + fh * (1 - 0.28); b.kiste("stein", "#c9a493", kx, ky + 0.55, kz, 0.62, 1.9, 0.62); b.kiste("matt", "#8f8a82", kx, ky + 1.53, kz, 0.78, 0.09, 0.78, 0.02); b.beide(s => b.zyl("matt", "#b5613f", [kx + s * 0.14, ky + 1.55, kz], [kx + s * 0.14, ky + 1.85, kz], 0.095, 0.08, 12)); b.kiste("metall", "#8d949a", kx, ky + 0.1, kz, 0.72, 0.04, 0.72); if (AV.rauch.length < 4 && o.vorn && o.vorn.length > 3) { const rv = new T.Vector3(kx, ky + 1.9, kz).applyMatrix4(b.m); AV.rauch.push([rv.x, rv.y, rv.z]); }
    (o.dachfenster || []).forEach(x => { const v = 0.52, w = Math.atan(neig); b.bei(x, misch(y0, yF, v) + ds + 0.03, misch(t / 2 + ue, 0, v), w, 0, 0, 1, () => { b.kiste("matt", "#4a4e53", 0, 0.03, 0, 0.95, 0.1, 1.25, 0.02); b.kiste("lack", "#9cc6df", 0, 0.085, 0, 0.8, 0.012, 1.08); }); });
    (o.gauben || []).forEach(x => gaube(b, x, H, t, neig, o));
    if (o.antenne) { b.zyl("metall", "#9aa1a7", [l * 0.3, yF, 0], [l * 0.3, yF + 1.5, 0], 0.02, 0.02, 6); for (let i = 0; i < 6; i++) b.zyl("metall", "#9aa1a7", [l * 0.3 - 0.5 + i * 0.2, yF + 1.35, -0.3 + i * 0.03], [l * 0.3 - 0.5 + i * 0.2, yF + 1.35, 0.3 - i * 0.03], 0.007, 0.007, 4); b.zyl("metall", "#9aa1a7", [l * 0.3 - 0.55, yF + 1.35, 0], [l * 0.3 + 0.55, yF + 1.35, 0], 0.01, 0.01, 5); }
  };
  const oeffnungFlach = (b, w, h, o) => { b.kiste("matt", "#23282d", w / 2, h / 2, -0.005, w, h, 0.02); b.kiste("glasD", "#9fbccb", w / 2, h / 2, 0.012, w - 0.08, h - 0.08, 0.01); [[w / 2, 0.03, w, 0.07], [w / 2, h - 0.03, w, 0.07], [0.03, h / 2, 0.07, h], [w - 0.03, h / 2, 0.07, h], [w / 2, h / 2, 0.05, h], [w / 2, h * 0.6, w, 0.03]].forEach(p => b.kiste("matt", o.rahmen || "#fbfaf6", p[0], p[1], 0.03, p[2], p[3], 0.05, 0.008)); b.kiste("stein", "#cfcabf", w / 2, -0.03, 0.07, w + 0.14, 0.06, 0.16, 0.01); };
  const gaube = (b, x, H, t, neig, o) => { const z = t / 2 - 0.75, w = 1.7, hh = 1.25, y = H + 0.75 * neig + 0.1, hinten = z - hh / neig - 0.4; b.bei(x - w / 2, y, z, 0, 0, 0, 1, () => { b.viereck("putz", o.farbe, [0, -0.3, 0], [w, -0.3, 0], [w, hh, 0], [0, hh, 0]); b.platte("putz", o.farbe, [[0, hh], [w, hh], [w / 2, hh + 0.6]], -0.02, 0.04); b.bei(0.35, 0.12, 0.01, 0, 0, 0, 1, () => oeffnungFlach(b, w - 0.7, 0.98, o)); }); b.beide(s => { b.viereck("putz", dunkler(o.farbe, 0.96), [x + s * w / 2, y - 0.3, z], [x + s * w / 2, y + hh, z], [x + s * w / 2, y + hh, hinten], [x + s * w / 2, y - 0.3, hinten + 2]); b.flaeche("ziegel", o.dach || "#b5523c", (u, v) => [x + s * misch(w / 2 + 0.22, 0, v), y + misch(hh - 0.14, hh + 0.66, v) + 0.05, misch(z + 0.25, hinten - 1.0, u)], 1, 1, (i, j) => [i * 3.6, j * 1.3]); b.viereck("matt", "#8a6242", [x + s * (w / 2 + 0.22), y + hh - 0.22, z + 0.26], [x + s * (w / 2 + 0.22), y + hh - 0.06, z + 0.26], [x, y + hh + 0.72, z + 0.26], [x, y + hh + 0.56, z + 0.26]); }); };
  const balkon = (b, x0, x1, y, z, tief, holz, bl) => { b.kiste("holz", "#8a5b38", (x0 + x1) / 2, y, z + tief / 2, x1 - x0, 0.14, tief); const g = (a, c) => { const L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.round(L / 0.16); b.zyl("matt", holz, [a[0], y + 1.0, a[1]], [c[0], y + 1.0, c[1]], 0.045, 0.045, 7); b.zyl("matt", holz, [a[0], y + 0.18, a[1]], [c[0], y + 0.18, c[1]], 0.03, 0.03, 6); for (let i = 0; i <= n; i++) { const X = misch(a[0], c[0], i / n), Z = misch(a[1], c[1], i / n); b.kiste("matt", holz, X, y + 0.58, Z, i % 6 ? 0.07 : 0.09, 0.84, i % 6 ? 0.03 : 0.09, 0.01); } }; g([x0, z + tief - 0.06], [x1, z + tief - 0.06]); g([x0, z], [x0, z + tief - 0.06]); g([x1, z], [x1, z + tief - 0.06]); if (bl) { b.kiste("holz", "#8a5b38", (x0 + x1) / 2, y + 0.86, z + tief + 0.08, x1 - x0 - 0.2, 0.18, 0.2); blumen(b, x0 + 0.15, x1 - 0.15, y + 1.0, z + tief + 0.1, bl, 9); } b.beide(s => b.rohr("holz", "#7a5536", [[(x0 + x1) / 2 + s * (x1 - x0) * 0.38, y - 0.9, z], [(x0 + x1) / 2 + s * (x1 - x0) * 0.38, y - 0.1, z + tief * 0.8]], 0.05, 2, 6)); };

  /* ---------- Boote ---------- */
  const rumpf = (b, L, B, H, col, innen, deck) => { const n = b.s(18), sch = Array.from({ length: n + 1 }, (_, i) => { const u = i / n, x = -L / 2 + u * L, w = (B / 2) * Math.min(1, 1.25 * Math.sin(PI * Math.min(1, 0.22 + u * 0.78)) ** 0.75), y = H * (1 + 0.28 * u * u * u + 0.08 * (1 - u) ** 3); return { x, w: Math.max(0.01, w), y }; }); const f = (k, off) => sch.map(c => [-1, -0.8, -0.5, 0, 0.5, 0.8, 1].map(t => [c.x * (1 - off * 0.02), k(c, Math.abs(t)) + off * 0.05, Math.sign(t) * (c.w - off * 0.05) * Math.abs(t) ** 0.45])); const k = (c, t) => c.y * t ** 2.4 - 0.12; b.gitter("lack", col, f(k, 0)); if (innen) b.gitter("holz", innen, f(k, 1).map(z => z.map(p => [p[0], Math.max(p[1], 0.07), p[2]]))); const h0 = sch[0]; b.gitter("lack", col, [-1, -0.5, 0, 0.5, 1].map(t => [[h0.x, h0.y - 0.12, t * h0.w], [h0.x, k(h0, Math.abs(t)), t * h0.w * (t ? Math.abs(t) ** -0.55 : 0)]])); if (deck) b.gitter("holz", deck, sch.map(c => [[c.x, c.y - 0.14, -c.w * 0.98], [c.x, c.y - 0.1, 0], [c.x, c.y - 0.14, c.w * 0.98]])); b.beide(s => b.rohr("matt", "#8a5b38", sch.filter((_, i) => i % 2 === 0 || i === n).map(c => [c.x, c.y - 0.12, s * c.w]), 0.028, 24, 6)); return sch; };
  AV.ruderboot = q => { const b = new Bau(q); rumpf(b, 3.8, 1.35, 0.55, "#2f7d6b", "#b98a55"); [-1.0, 0, 0.95].forEach(x => b.kiste("holz", "#c79a63", x, 0.24, 0, 0.26, 0.04, 1.18)); b.beide(s => { b.zyl("holz", "#d9b27a", [-1.3, 0.38, s * 0.3], [1.2, 0.33, s * 0.35], 0.022, 0.02, 7); b.kiste("holz", "#d9b27a", 1.4, 0.33, s * 0.355, 0.5, 0.02, 0.14, 0.008); b.zyl("metall", "#9aa1a7", [0.15, 0.4, s * 0.66], [0.15, 0.53, s * 0.66], 0.015, 0.015, 6); }); b.rohr("matt", "#d8c9a0", [[1.75, 0.5, 0], [2.2, 0.4, -0.2], [2.6, 0.75, -0.5]], 0.014, 8, 5); return b.fertig(); };
  AV.segelboot = q => { const b = new Bau(q); rumpf(b, 6.4, 2.1, 0.95, "#f4f4f0", null, "#c79a63"); b.beide(s => b.rohr("lack", "#1f5fa8", Array.from({ length: 9 }, (_, i) => { const u = 0.03 + i * 0.115; return [-3.2 + u * 6.4, 0.95 * (1 + 0.28 * u ** 3) * 0.72 - 0.12, s * 1.05 * Math.min(1, 1.25 * Math.sin(PI * Math.min(1, 0.22 + u * 0.78)) ** 0.75) * 0.875]; }), 0.03, 20, 5)); b.huelle("lack", "#ffffff", [[-0.3, 0.98, 0, 0.3, 0.6], [0.2, 1.02, 0, 0.34, 0.62], [1.2, 1.0, 0, 0.26, 0.5], [1.7, 0.95, 0, 0.1, 0.3]], "x", 3.4, 18); b.beide(s => [0.2, 0.75].forEach(x => b.kiste("glasD", "#26323c", x, 1.1, s * 0.585, 0.36, 0.13, 0.04, 0.03))); b.kiste("matt", "#5f4028", -1.6, 0.82, 0, 1.7, 0.06, 1.1); b.beide(s => b.kiste("holz", "#a5714a", -1.65, 1.1, s * 0.62, 1.9, 0.34, 0.42, 0.03)); b.zyl("metall", "#dfe3e6", [0.7, 0.9, 0], [0.7, 8.4, 0], 0.05, 0.035, 10); b.zyl("metall", "#dfe3e6", [0.7, 2.62, 0], [-2.4, 2.57, 0.35], 0.04, 0.035, 8); const seg = (p, bauch, c, o) => b.flaeche("matt", c, (u, v) => { const a = p[0].map((k, i) => misch(k, p[1][i], v)), e = p[2].map((k, i) => misch(k, p[1][i], v)), w = Math.sin(u * PI) * Math.sin(Math.min(1, v * 1.1) * PI * 0.92 + 0.12) * bauch; return [misch(a[0], e[0], u), misch(a[1], e[1], u), misch(a[2], e[2], u) + w]; }, 10, 14); seg([[0.63, 2.72, 0], [0.66, 8.1, 0], [-2.3, 2.67, 0.35]], 0.42, "#fdfcf6"); seg([[3.0, 1.25, 0], [0.75, 7.3, 0], [0.4, 1.5, 0.4]], 0.4, "#fdfcf6"); if (q) for (let i = 1; i < 5; i++) { const v = i / 5.4; b.rohr("matt", "#c9c4b6", Array.from({ length: 7 }, (_, k) => { const u = k / 6; return [misch(misch(0.63, 0.66, v), misch(-2.3, 0.66, v), u), misch(2.69, 8.1, v), misch(0, misch(0.35, 0, v), u) + Math.sin(u * PI) * Math.sin(Math.min(1, v * 1.1) * PI * 0.92 + 0.12) * 0.42 + 0.004]; }), 0.012, 10, 4); } [[3.1, 1.15, 0], [-3.1, 0.95, 0]].forEach(p => b.zyl("metall", "#aab", p, [0.7, 8.3, 0], 0.008, 0.008, 4)); b.platte("matt", "#d8232a", [[0.7, 8.35], [0.1, 8.25], [0.1, 8.7], [0.7, 8.7]], 0, 0.01); b.zyl("metall", "#dfe3e6", [0.7, 8.3, 0], [0.7, 8.75, 0], 0.012, 0.012, 5); const p = AV.person({ q: Math.min(q, 1), jacke: "#d8432f", hut: "#f1e3bd", hose: "#f0eee6" }); AV.sitzen(p, { hx: 0, hy: 0.95, neig: 0, hand: [0.4, 1.05], fussL: [0.42, 0.53], fussR: [0.37, 0.53] }); AV.einbauen(b, p, -2.3, 0.44, -0.66, -1.35); return b.fertig(); };
  const schwan = q => { const b = new Bau(q); b.huelle("matt", "#ffffff", [[-0.5, 0.26, 0, 0.02, 0.05], [-0.36, 0.17, 0, 0.12, 0.15], [0, 0.12, 0, 0.17, 0.2], [0.27, 0.11, 0, 0.13, 0.15], [0.38, 0.13, 0, 0.05, 0.06]], "x", 2, 14); b.beide(s => b.huelle("matt", "#f4f5f7", [[-0.48, 0.25, s * 0.09, 0.02, 0.03], [-0.2, 0.22, s * 0.15, 0.09, 0.06], [0.16, 0.2, s * 0.16, 0.08, 0.05], [0.24, 0.18, s * 0.14, 0.02, 0.02]], "x", 2, 10)); b.rohr("matt", "#ffffff", [[0.3, 0.12, 0], [0.42, 0.26, 0], [0.34, 0.45, 0], [0.36, 0.62, 0], [0.46, 0.64, 0]], 0.042, 14, 8); b.kugel("matt", "#ffffff", 0.45, 0.64, 0, 0.065, 0.05, 0.045, 10); b.huelle("matt", "#f08a24", [[0.49, 0.63, 0, 0.025, 0.024], [0.58, 0.61, 0, 0.012, 0.018], [0.6, 0.61, 0, 0.003, 0.006]], "x", 2, 8); b.kugel("matt", "#111", 0.49, 0.655, 0, 0.012, 0.016, 0.03, 8); return b.fertig(); };

  /* ---------- Tunnelportal ---------- */
  const portal = (b, s, name) => b.bei(s * 95.4, 0, 0, 0, s > 0 ? -PI / 2 : PI / 2, 0, 1, () => {
      const bo = (r, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const a = PI - (i / n) * PI; return [Math.cos(a) * r, 1.6 + Math.sin(a) * r * 0.92]; }), i1 = bo(5.4);
      const sh = new T.Shape([[-10.5, -0.3], [-10.5, 8.6], [-9, 8.6], [-9, 9.6], [9, 9.6], [9, 8.6], [10.5, 8.6], [10.5, -0.3], [5.4, -0.3], ...i1.slice().reverse(), [-5.4, -0.3]].map(p => new T.Vector2(...p)));
      const g = new T.ExtrudeGeometry(sh, { depth: 1.6, bevelEnabled: false }); g.translate(0, 0, -0.2); b.roh(g, "stein", "#b3a896");
      bo(5.75, 21).forEach(([x, y], i) => { const a = PI - (i / 21) * PI; b.bei(x, y, 1.45, 0, 0, a - PI / 2, 1, () => b.kiste("stein", i % 2 ? "#d3c8b4" : "#c4b8a3", 0, 0, 0, 0.74, i === 10 || i === 11 ? 1.0 : 0.8, 0.24, 0.02)); });
      b.kiste("stein", "#cfc4b0", 0, 9.7, 0.65, 18.6, 0.28, 2.1, 0.04); b.kiste("stein", "#cfc4b0", 0, 7.9, 1.45, 18, 0.16, 0.2);
      b.flaeche("stein", "#5f5a52", (u, v) => { const a = PI - v * PI; return [Math.cos(a) * 5.4, 1.6 + Math.sin(a) * 4.97, -u * 40]; }, 1, 18); b.beide(k => b.viereck("stein", "#5f5a52", [k * 5.4, -0.2, 0], [k * 5.4, -0.2, -40], [k * 5.4, 1.6, -40], [k * 5.4, 1.6, 0])); b.viereck("licht", "#0b0d10", [-6, -1, -38], [6, -1, -38], [6, 8, -38], [-6, 8, -38]);
      for (let i = 0; i < 6; i++) b.beide(k => b.kiste("licht", "#ffd58a", k * 4.2, 4.9, -2 - i * 5.5, 0.18, 0.1, 1.3)); AV.leuchten.push({ p: [s * 99, 4.6, 0], r: 15, c: "#ffce80", s: 0.95, immer: 0.7 }, { p: [s * 112, 4.6, 0], r: 15, c: "#ffce80", s: 0.95, immer: 0.7 });
      const tn = AV.leinwand(512, 80, (x, W, h) => { x.fillStyle = "#cfc4b0"; x.fillRect(0, 0, W, h); x.fillStyle = "#4d463c"; x.font = "bold 50px Georgia"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(name, W / 2, h / 2 + 3); }); b.bild(tn, 0, 8.8, 1.43, 6.4, 1);
    });
  AV.pflanzen = { blob, laubbaum, tanne, streu, hecke, blumen, pfosten, schild, tafel, wegweiser, wand, reihen, portal, balkon, schwan, SEE };

  /* ---------- Alles aufstellen ---------- */
  AV.bauWelt = function (schoen) {
    const w = new T.Group(), q = schoen ? 2 : 1, b = new Bau(q), rnd = AV.zufall(77);
    const eb = (mat, c, x0, x1, z0, z1, y) => b.viereck(mat, c, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]);
    b.grob = schoen ? 0.016 : 0.045;
    /* Strasse */
    for (let x = -130; x < 130; x += 10) eb("asphalt", "#c3c6ca", x, x + 10, -4.2, 4.2, 0);
    [[-58, 1.2, 5, 1.4], [14, -2.4, 7, 1.1], [58, 2, 4, 1.8], [-12, -1, 3, 1]].forEach(([x, z, l, t]) => eb("asphalt", "#adb1b6", x, x + l, z, z + t, 0.006));
    const Y = 0.014, gelb = "#ffc400", weiss = "#f4f4ef";
    for (let x = -92; x < 92; x += 6) if (Math.abs(x + 1.5 - 4) > 5) eb("matt", weiss, x, x + 3, -0.07, 0.07, Y);
    for (let x = -92; x < 92; x += 2) if (Math.abs(x + 0.5 - 4) > 3.6) b.beide(s => { if (s < 0 && x > -40 && x < -20) return; eb("matt", gelb, x, x + 1, s * 2.85 - 0.06, s * 2.85 + 0.06, Y); });
    for (let z = -3.9; z < 3.9; z += 1) eb("matt", gelb, 2, 6, z, z + 0.5, Y);
    [[-0.6, 0.15, 4.1], [8.3, -4.1, -0.15]].forEach(([x, z0, z1]) => eb("matt", gelb, x, x + 0.2, z0, z1, Y));
    /* Haltebucht-Markierung */
    for (let i = 0; i < 6; i++) { const x = -39 + i * 3, s = i % 2; b.viereck("matt", gelb, [x, Y, s ? -4.0 : -0.35], [x + 0.14, Y, s ? -4.0 : -0.35], [x + 3.14, Y, s ? -0.35 : -4.0], [x + 3, Y, s ? -0.35 : -4.0]); }
    const boden = (k, x, z, s, ry) => { const m = new T.Mesh(new T.PlaneGeometry(s, s).rotateX(-PI / 2), AV.bildMat(tafel(k), { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(x, 0.02, z); m.rotation.y = ry; m.receiveShadow = true; w.add(m); };
    [-62, -8, 48].forEach(x => boden("velo", x, 3.55, 1.05, 0)); [70, 16, -52].forEach(x => boden("velo", x, -3.55, 1.05, PI)); boden("bus", -29, -2.1, 3, PI);
    [[-20, 0.9], [22, -0.8], [55, 1], [-66, -1]].forEach(([x, z]) => { b.zyl("metall", "#54585d", [x, 0.002, z], [x, 0.012, z], 0.33, 0.33, 26); if (q === 2) for (let i = 0; i < 5; i++) b.kiste("metall", "#3b3f44", x, 0.014, z - 0.22 + i * 0.11, 0.42, 0.006, 0.035); });
    /* Trottoir mit Randsteinen */
    const EIN = [34, 40];
    b.beide(s => {
      const br = s > 0 ? [4.35, 7.4] : [4.35, 6.9];
      const st = s < 0 ? [[-93, EIN[0]], [EIN[1], 93]] : [[-93, 93]];
      st.forEach(([p, r]) => { const z = [s * br[0], s * br[1]].sort((a, c) => a - c); eb("asphalt", "#e9e4da", p, r, z[0], z[1], 0.13); b.viereck("stein", "#bdb8ae", [p, 0.13, s * 4.352], [r, 0.13, s * 4.352], [r, -0.05, s * 4.33], [p, -0.05, s * 4.33]); [p, r].forEach(x => b.viereck("stein", "#bdb8ae", [x, 0.13, z[0]], [x, 0.13, z[1]], [x, -0.1, z[1]], [x, -0.1, z[0]])); b.kiste("stein", "#bdb8ae", (p + r) / 2, 0.02, s * (br[1] + 0.04), r - p, 0.24, 0.09); });
      for (let x = -93; x < 93; x += 1.5) { const m = x + 0.75, tief = (s < 0 && m > EIN[0] - 0.5 && m < EIN[1] + 0.5) || (m > 2 && m < 6); b.kiste("stein", rnd() < 0.5 ? "#cfcbc2" : "#c3beb4", m, tief ? -0.04 : 0.02, s * 4.28, 1.47, 0.24, 0.17, 0.018); }
      for (let x = -80; x < 90; x += 27) { b.kiste("matt", "#2c2f33", x, 0.012, s * 4.08, 0.5, 0.012, 0.34); if (q === 2) for (let i = 0; i < 7; i++) b.kiste("metall", "#787f86", x - 0.21 + i * 0.07, 0.02, s * 4.08, 0.025, 0.012, 0.32); }
    });
    eb("asphalt", "#c3c6ca", EIN[0], EIN[1], -9, -4.2, 0.01);
    /* Taktile Streifen beim Zebra */
    b.beide(s => { for (let x = 2.1; x < 6; x += 0.2) b.kiste("matt", "#f2f0e8", x, 0.135, s * 4.75, 0.06, 0.015, 0.6); });
    /* Tunnelportale */
    b.beide(s => portal(b, s, s > 0 ? "SEEBLICKTUNNEL" : "ROSSBERGTUNNEL"));
    /* Strassenlampen */
    const lampe = (x, s) => { const z = s * 6.6; b.zyl("metall", "#5b646b", [x, 0.1, z], [x, 0.9, z], 0.095, 0.085, 12); b.zyl("metall", "#5b646b", [x, 0.9, z], [x, 6.2, z], 0.065, 0.045, 12); b.rohr("metall", "#5b646b", [[x, 6.1, z], [x, 6.6, z - s * 0.25], [x, 6.72, z - s * 1.3]], 0.035, 12, 7); b.kiste("metall", "#4a5258", x, 6.7, z - s * 1.65, 0.26, 0.1, 0.8, 0.04); b.kiste("licht", "#fff3b8", x, 6.645, z - s * 1.68, 0.19, 0.012, 0.62); AV.leuchten.push({ p: [x, 6.6, z - s * 1.68], r: 17, c: "#ffb545", s: 1.15, h: 1.5, d: [0, -1, 0], w: 0.12 }); b.kiste("matt", "#30353a", x, 0.62, z - s * 0.085, 0.09, 0.34, 0.02); };
    [-78, -50, -14, 24, 60, 84].forEach(x => lampe(x, -1)); [-64, -24, 14, 46, 74].forEach(x => lampe(x, 1));
    /* Schilder */
    const Z = 5.0; schild(b, 1.3, Z, PI, [["zebra", 0.6, 0.6]]); schild(b, 6.7, -Z, 0, [["zebra", 0.6, 0.6]]);
    schild(b, -84, Z, PI, [["t50", 0.6, 0.6, "rund"]]); schild(b, 86, -Z, 0, [["t50", 0.6, 0.6, "rund"]]); schild(b, 41.2, -Z, 0, [["p", 0.55, 0.55]]); schild(b, 32.8, -Z, PI, [["p", 0.55, 0.55]]);
    [[wegweiser("Seepromenade", "#fff", "#111"), 2.75, 0], [wegweiser("Bahnhof", "#1b62b5", "#fff"), 3.07, 0.5], [wegweiser("Rossberg 2 h 10", "#f5cf1d", "#111"), 2.43, -0.35]].forEach(([t, y, ry]) => b.bei(9.6, y, 6.9, 0, ry, 0, 1, () => { b.kiste("metall", "#8b9298", 0.72, 0, 0, 1.36, 0.3, 0.025, 0.01); b.bild(t, 0.72, 0, 0.016, 1.34, 0.28); b.bild(t, 0.72, 0, -0.016, 1.34, 0.28, PI); })); pfosten(b, 9.6, 6.9, 3.35);

    /* --- Häuser --- */
    const rot = ["#e23b3b", "#f06a8a", "#fff1f1", "#d92f55"];
    b.bei(-66, 0, -16.5, 0, 0, 0, 1, () => { /* Chalet */
      const l = 11, t = 9; AV.haus(b, { l, t, stock: 2, neig: 0.52, ueber: 1.25, farbe: "#f3ede0", holzAb: 3.2, holz: "#a86c3d", dach: "#b5795c", antenne: 0, vorn: [{ x: 1, y: 1.2, w: 1.3, h: 1.3, laden: "#3f7d54", kasten: rot }, { x: 4.9, y: 0.45, w: 1.1, h: 2.2, art: "tuer", farbe: "#5a7d4a", vordach: false }, { x: 8.2, y: 1.2, w: 1.3, h: 1.3, laden: "#3f7d54", kasten: rot }, { x: 1.2, y: 4.1, w: 1.1, h: 1.25, laden: "#3f7d54" }, { x: 4.6, y: 3.45, w: 1.8, h: 2.05, gross: 1 }, { x: 8.5, y: 4.1, w: 1.1, h: 1.25, laden: "#3f7d54" }], links: reihen(t, 3, 2, { laden: "#3f7d54" }), rechts: reihen(t, 3, 2, { laden: "#3f7d54", kasten: rot }), hinten: reihen(l, 4, 2) }); balkon(b, -4.6, 4.6, 3.3, t / 2, 1.15, "#8f5a33", rot);
      for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++) b.zyl("holz", "#c79a63", [5.62, 0.35 + i * 0.15, -3 + j * 0.16 + (i % 2) * 0.07], [6.1, 0.35 + i * 0.15, -3 + j * 0.16 + (i % 2) * 0.07], 0.072, 0.072, 7);
    });
    b.bei(-46, 0, -15.5, 0, 0, 0, 1, () => { /* Bäckerei-Haus */
      const l = 13, t = 10, vo = reihen(l, 5, 3, { ab: 1, laden: "#4f7f9c", kasten: rot }), baeck = AV.leinwand(1024, 128, (x, W, h) => { x.fillStyle = "#6e2f22"; x.fillRect(0, 0, W, h); x.fillStyle = "#f6e2b3"; x.font = "bold 84px Georgia"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("Bäckerei  Huber", W / 2, h / 2 + 4); });
      vo.push({ x: 0.7, y: 0.75, w: 3.4, h: 1.95, schau: 1, laden2: 1, teile: 2, rahmen: "#6e2f22" }, { x: 4.6, y: 0.45, w: 1.15, h: 2.25, art: "tuer", farbe: "#6e2f22", vordach: false }, { x: 6.2, y: 0.75, w: 2.6, h: 1.95, schau: 1, laden2: 1, teile: 2, rahmen: "#6e2f22" }, { x: 10.4, y: 0.45, w: 1.1, h: 2.2, art: "tuer", farbe: "#355a72" });
      AV.haus(b, { l, t, stock: 3, farbe: "#ffe39a", ecken: 1, dach: "#ff6a55", vorn: vo, links: reihen(t, 3, 3, { laden: "#4f7f9c" }), rechts: reihen(t, 3, 3, { laden: "#4f7f9c" }), hinten: reihen(l, 5, 3), gauben: [-3.3, 0.2, 3.7], antenne: 1 });
      b.bild(baeck, -1.7, 3.0, t / 2 + 0.05, 5.6, 0.5); b.kiste("matt", "#4a1f16", -1.7, 3.0, t / 2 + 0.02, 5.75, 0.62, 0.05);
      const mk = (x0, x1) => { const n = Math.round((x1 - x0) / 0.3); for (let i = 0; i < n; i++) { const a = misch(x0, x1, i / n), c = misch(x0, x1, (i + 1) / n), f = i % 2 ? "#ffffff" : "#c8402f"; b.viereck("matt", f, [a, 2.72, t / 2 + 0.06], [c, 2.72, t / 2 + 0.06], [c, 2.32, t / 2 + 1.25], [a, 2.32, t / 2 + 1.25]); b.viereck("matt", f, [a, 2.32, t / 2 + 1.25], [c, 2.32, t / 2 + 1.25], [c, 2.12, t / 2 + 1.25], [a, 2.12, t / 2 + 1.25]); } }; mk(-6.0, -2.2); mk(-0.5, 2.5);
      /* Auslage */
      [[-5.6, 3], [-0.1, 2.2]].forEach(([x, L]) => [0.95, 1.45].forEach(y => { b.kiste("holz", "#b98a55", x + L / 2, y, t / 2 - 0.65, L, 0.04, 0.55); for (let i = 0; i < L / 0.24; i++) { const X = x + 0.12 + i * 0.24; i % 3 ? b.kugel("matt", ["#c98a45", "#d9a35c", "#a8662f"][i % 3], X, y + 0.08, t / 2 - 0.6 + (i % 2) * 0.12, 0.095, 0.06, 0.075, 10) : b.huelle("matt", "#c07a38", [[X - 0.1, y + 0.07, t / 2 - 0.6, 0.02, 0.02], [X, y + 0.08, t / 2 - 0.6, 0.055, 0.06], [X + 0.1, y + 0.07, t / 2 - 0.6, 0.02, 0.02]], "x", 2, 8); } }));
      /* Kaffeetische */
      [-5, -3.2, 1.2].forEach(x => { const z = t / 2 + 2.1, y = 0.13; b.zyl("metall", "#5b646b", [x, y, z], [x, y + 0.72, z], 0.025, 0.025, 8); b.zyl("metall", "#5b646b", [x, y, z], [x, y + 0.02, z], 0.2, 0.2, 16); b.zyl("holz", "#c79a63", [x, y + 0.72, z], [x, y + 0.75, z], 0.34, 0.34, 22); b.zyl("matt", "#fff", [x + 0.1, y + 0.75, z], [x + 0.1, y + 0.82, z], 0.03, 0.04, 10); b.beide(s => b.bei(x + s * 0.62, y, z, 0, s > 0 ? PI : 0, 0, 1, () => { b.kiste("holz", "#a8663c", 0, 0.45, 0, 0.4, 0.035, 0.4, 0.01); b.bei(-0.19, 0.72, 0, 0, 0, 0.12, 1, () => b.kiste("holz", "#a8663c", 0, 0, 0, 0.03, 0.36, 0.38, 0.01)); [[-0.17, -0.17], [-0.17, 0.17], [0.17, -0.17], [0.17, 0.17]].forEach(([p, r]) => b.zyl("metall", "#3f464c", [p, 0, r], [p * 0.9, 0.45, r * 0.9], 0.012, 0.012, 6)); })); });
    });
    b.bei(-14, 0, -17, 0, 0, 0, 1, () => { const l = 10, t = 9, v = reihen(l, 3, 2, { laden: "#b5483a", ohne: (s, i) => s === 0 && i === 1 }); v.push({ x: 4.4, y: 0.45, w: 1.15, h: 2.2, art: "tuer", farbe: "#b5483a" }); AV.haus(b, { l, t, stock: 2, neig: 0.85, farbe: "#d5efc6", dach: "#ff5a4e", vorn: v, links: reihen(t, 2, 2, { laden: "#b5483a" }), rechts: reihen(t, 2, 2, { laden: "#b5483a", kasten: rot }), hinten: reihen(l, 3, 2), dachfenster: [-2.6, 2.6] }); });
    b.bei(8, 0, -17.5, 0, PI / 2, 0, 1, () => { const l = 10, t = 9.5, g = reihen(t, 3, 2, { laden: "#5d6f8c", ohne: (s, i) => s === 0 && i === 1, kasten: ["#8a5bc4", "#c98ae0", "#f6e05a"] }); g.push({ x: 4.2, y: 0.45, w: 1.15, h: 2.2, art: "tuer", farbe: "#34495e" }); AV.haus(b, { l, t, stock: 2, neig: 0.95, farbe: "#ffc9ad", dach: "#e8654a", vorn: reihen(l, 3, 2, { laden: "#5d6f8c" }), links: g, rechts: reihen(t, 3, 2), hinten: reihen(l, 3, 2, { laden: "#5d6f8c" }), antenne: 1 }); });
    b.bei(71, 0, -17, 0, 0, 0, 1, () => { /* modernes Haus */
      const l = 14, t = 9; [[l, 0, -l / 2, t / 2, [{ x: 0.8, y: 0.35, w: 4.6, h: 2.3, gross: 1, teile: 3, rahmen: "#3b4046" }, { x: 6.2, y: 0.35, w: 1.2, h: 2.3, art: "tuer", farbe: "#c98a45", vordach: false, rahmen: "#3b4046" }, { x: 8.4, y: 0.35, w: 4.6, h: 2.3, gross: 1, teile: 3, rahmen: "#3b4046" }]], [t, PI / 2, l / 2, t / 2, [{ x: 2, y: 0.9, w: 4, h: 1.6, gross: 1, rahmen: "#3b4046" }]], [l, PI, l / 2, -t / 2, []], [t, -PI / 2, -l / 2, -t / 2, [{ x: 2.5, y: 0.9, w: 4, h: 1.6, gross: 1, rahmen: "#3b4046" }]]].forEach(([w1, ry, x, z, of]) => b.bei(x, 0, z, 0, ry, 0, 1, () => wand(b, "putz", "#f2f1ed", w1, 3.2, of, {})));
      b.kiste("putz", "#dfddd6", 0, 3.27, 0.5, l + 0.7, 0.24, t + 1.9); const l2 = 9.5; b.bei(1.6, 3.39, -0.4, 0, 0, 0, 1, () => [[l2, 0, -l2 / 2, 3.7, [{ x: 0.7, y: 0.15, w: 3.4, h: 2.3, gross: 1, rahmen: "#3b4046" }, { x: 5.2, y: 0.7, w: 3.4, h: 1.6, gross: 1, rahmen: "#3b4046" }]], [7.4, PI / 2, l2 / 2, 3.7, [{ x: 2, y: 0.7, w: 3.2, h: 1.6, gross: 1, rahmen: "#3b4046" }]], [l2, PI, l2 / 2, -3.7, []], [7.4, -PI / 2, -l2 / 2, -3.7, [{ x: 2, y: 0.15, w: 3.2, h: 2.3, gross: 1, rahmen: "#3b4046" }]]].forEach(([w1, ry, x, z, of]) => b.bei(x, 0, z, 0, ry, 0, 1, () => wand(b, "holz", "#b98a62", w1, 2.9, of, {}))));
      b.kiste("putz", "#dfddd6", 1.6, 6.4, -0.2, l2 + 0.9, 0.22, 8.7); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) b.bei(-1.6 + i * 2.05, 6.85, -2.2 + j * 2.7, 0.42, 0, 0, 1, () => { b.kiste("lack", "#14263f", 0, 0, 0, 1.9, 0.05, 1.7, 0.01); for (let k = 1; k < 6; k++) b.kiste("metall", "#5b6b80", -0.95 + k * 0.317, 0.027, 0, 0.012, 0.005, 1.66); for (let k = 1; k < 4; k++) b.kiste("metall", "#5b6b80", 0, 0.027, -0.85 + k * 0.425, 1.86, 0.005, 0.012); b.kiste("metall", "#c9d0d6", 0, -0.02, 0, 1.94, 0.04, 1.74); });
      b.flaeche("glas", "#d6ecf3", (u, v) => [misch(-6.9, -3.3, u), 3.4 + v, 5.2]); b.zyl("metall", "#aeb5bb", [-6.9, 4.42, 5.2], [-3.3, 4.42, 5.2], 0.025, 0.025, 8); b.kiste("holz", "#b98a62", -4, 0.13, 6.2, 5.8, 0.1, 3.2);
    });
    /* zweite Reihe */
    [[-56, -37, 0.2, "#e9cdb5", "#e06a52", 11, 9, 3], [-30, -35, -0.15, "#f4efe2", "#a9745c", 10, 9, 2], [-2, -38, 0.1, "#cfdbe6", "#ff6a55", 12, 9, 3], [58, -39, -0.2, "#f0dfb0", "#e8654a", 11, 9, 2], [84, -36, 0.25, "#e6d3cf", "#c98a5e", 10, 9, 2]].forEach(([x, z, ry, f, d, l, t, s], i) => b.bei(x, 0, z, 0, ry, 0, 1, () => { const q0 = b.q; b.q = Math.min(1, q0); const la = ["#5d7f5a", "#7a4a3a", "#4f6f9c"][i % 3], v = reihen(l, 4, s, { laden: la, ohne: (a, k) => a === 0 && k === 1 }); v.push({ x: l * 0.375 - 0.55, y: 0.45, w: 1.1, h: 2.2, art: "tuer" }); AV.haus(b, { l, t, stock: s, farbe: f, dach: d, neig: 0.8, vorn: v, links: reihen(t, 3, s, { laden: la }), rechts: reihen(t, 3, s, { laden: la }), hinten: [] }); b.q = q0; }));
    /* Kirche */
    b.bei(26, 0, -50, 0, 0, 0, 1, () => { AV.haus(b, { l: 15, t: 8, stock: 2, neig: 1.15, farbe: "#f4f0e6", dach: "#c4664f", giebelfenster: false, vorn: [1, 2, 3, 4].map(i => ({ x: i * 3 - 0.7, y: 1.6, w: 1.0, h: 2.7, teile: 2 })), hinten: [], links: [], rechts: [] }); b.kiste("putz", "#f4f0e6", -9.2, 7, 0, 4.6, 15, 4.6); b.kiste("stein", "#c9c1b0", -9.2, 14.6, 0, 5, 0.3, 5); const P = [[-2.5, 0], [-2.1, 1.2], [-0.8, 4.5], [-0.06, 10]].map(([r, y]) => [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([a, c]) => [-9.2 + a * -r, 14.7 + y, c * -r])); b.gitter("laub", "#d9553f", P); b.zyl("metall", "#e5c55a", [-9.2, 24.4, 0], [-9.2, 26.4, 0], 0.05, 0.03, 6); b.kugel("metall", "#e5c55a", -9.2, 24.9, 0, 0.22); b.kiste("metall", "#e5c55a", -9.2, 25.9, 0, 0.8, 0.09, 0.05); const uhr = AV.leinwand(256, 256, (x, W) => { x.fillStyle = "#23395c"; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill(); x.strokeStyle = x.fillStyle = "#f0d272"; x.lineWidth = 7; x.beginPath(); x.arc(128, 128, 120, 0, 7); x.stroke(); for (let i = 0; i < 12; i++) { x.save(); x.translate(128, 128); x.rotate((i * PI) / 6); x.fillRect(-5, -110, 10, 24); x.restore(); } x.lineCap = "round"; x.lineWidth = 11; x.beginPath(); x.moveTo(128, 128); x.lineTo(74, 98); x.moveTo(128, 128); x.lineTo(168, 48); x.stroke(); }); [[0, 2.32, 0], [2.32, 0, PI / 2]].forEach(([dx, dz, ry]) => { const m = b.bild(uhr, -9.2 + dx, 11.6, dz, 2.6, 2.6, ry); m.geometry = new T.CircleGeometry(1.3, 30); }); b.beide(s => { b.bei(-9.2 + s * 0.8, 13.4, 2.33, 0, 0, 0, 1, () => b.kiste("matt", "#3b322a", 0, 0, 0, 0.8, 1.4, 0.03)); }); });

    /* --- Gärten --- */
    const zaun = (x0, x1, z) => { for (let x = x0; x <= x1; x += 0.17) b.platte("matt", "#fbfaf4", [[x - 0.045, 0.05], [x + 0.045, 0.05], [x + 0.045, 0.8], [x, 0.88], [x - 0.045, 0.8]], z, 0.02); [0.25, 0.65].forEach(y => b.kiste("matt", "#efeee6", (x0 + x1) / 2, y, z - 0.025, x1 - x0, 0.06, 0.03)); };
    zaun(-73, -67, -7.7); zaun(-64.6, -58, -7.7); hecke(b, -21, -14.8, -8.3, -7.5, 1.1); hecke(b, -12.4, -6, -8.3, -7.5, 1.1); hecke(b, 1.8, 6.6, -8.3, -7.5, 0.95); hecke(b, 9.4, 14.5, -8.3, -7.5, 0.95); hecke(b, 15.6, 16.5, -28, -7.5, 1.7); hecke(b, 56.2, 57.1, -28, -7.5, 1.6);
    const weg = (x, z0, z1) => { for (let z = z0; z < z1; z += 0.62) b.kiste("stein", rnd() < 0.5 ? "#c9c2b4" : "#b9b2a4", x + (rnd() - 0.5) * 0.1, -0.01, z + 0.3, 1.2, 0.1, 0.55, 0.03); }; weg(-65.8, -12, -7); weg(-13.6, -12.4, -7); weg(8, -12.6, -7); weg(70.8, -12.3, -7);
    eb("pflaster", "#cfc6b6", -53, -39.3, -10.6, -6.9, 0.13);
    const rab = (x0, x1, z, f, s) => { b.kiste("matt", "#5b4230", (x0 + x1) / 2, 0.0, z, x1 - x0 + 0.2, 0.12, 0.7, 0.05); blumen(b, x0, x1, 0.13, z - 0.15, f, s); blumen(b, x0, x1, 0.1, z + 0.15, f, s + 1); }; rab(-71.5, -67.5, -11.3, rot, 3); rab(-18.5, -15, -11.9, ["#f6e05a", "#f29b38", "#fff"], 5); rab(-12, -9, -11.9, ["#8a5bc4", "#fff", "#f06a8a"], 7); rab(4, 6.6, -11.9, ["#e23b3b", "#f6e05a"], 9); rab(9.5, 12.5, -11.9, ["#fff", "#f06a8a"], 11);
    const briefk = (x, z) => { b.zyl("metall", "#7d848a", [x, 0, z], [x, 1.1, z], 0.03, 0.03, 8); b.kiste("lack", "#c9ced3", x, 1.2, z, 0.42, 0.36, 0.3, 0.02); b.kiste("matt", "#333", x, 1.28, z + 0.152, 0.3, 0.03, 0.005); }; briefk(-64.2, -7.9); briefk(-12, -7.2); briefk(9.2, -7.3); briefk(72.3, -7.5);
    /* Robidog, Abfalleimer, Hydrant, gelber Briefkasten */
    const eimer = (x, z) => { b.zyl("lack", "#2f6f5a", [x, 0.13, z], [x, 0.95, z], 0.2, 0.23, 18); b.zyl("metall", "#aeb5bb", [x, 0.95, z], [x, 1.0, z], 0.245, 0.245, 18); b.zyl("matt", "#111", [x, 1.0, z], [x, 1.005, z], 0.15, 0.15, 16); }; eimer(-26.5, -6.3); eimer(-10, 8.4); eimer(19, 7.0);
    b.zyl("lack", "#c4302a", [-37.6, 0.13, -6.5], [-37.6, 0.85, -6.5], 0.11, 0.1, 14); b.kugel("lack", "#c4302a", -37.6, 0.87, -6.5, 0.12, 0.1, 0.12); b.beide(s => b.zyl("metall", "#c9ced3", [-37.6 + s * 0.1, 0.62, -6.5], [-37.6 + s * 0.18, 0.62, -6.5], 0.05, 0.05, 10));
    b.kiste("lack", "#f6cf1c", -38.7, 1.05, -6.6, 0.5, 0.75, 0.36, 0.05); b.kiste("matt", "#111", -38.7, 1.25, -6.415, 0.34, 0.035, 0.01); b.zyl("metall", "#7d848a", [-38.7, 0.13, -6.6], [-38.7, 0.7, -6.6], 0.05, 0.05, 10);

    /* --- Haltestelle --- */
    b.bei(-30.5, 0.13, -6.35, 0, 0, 0, 1, () => {
      b.beide(s => [-0.55, 0.4].forEach(z => b.kiste("metall", "#4a5258", s * 2.1, 1.2, z, 0.07, 2.4, 0.07, 0.01))); b.kiste("metall", "#4a5258", 0, 2.45, -0.05, 4.7, 0.1, 1.6, 0.03); b.kiste("lack", "#1d70b8", 0, 2.45, 0.76, 4.7, 0.2, 0.04, 0.01);
      b.viereck("glas", "#d6ecf3", [-2.05, 0.2, -0.55], [2.05, 0.2, -0.55], [2.05, 2.25, -0.55], [-2.05, 2.25, -0.55]); b.viereck("glas", "#d6ecf3", [2.1, 0.2, -0.5], [2.1, 0.2, 0.35], [2.1, 2.25, 0.35], [2.1, 2.25, -0.5]); b.kiste("metall", "#4a5258", 0, 0.2, -0.55, 4.2, 0.05, 0.05); b.kiste("metall", "#4a5258", 0, 2.25, -0.55, 4.2, 0.05, 0.05); [-0.7, 0.7].forEach(x => b.kiste("metall", "#4a5258", x, 1.2, -0.55, 0.04, 2.1, 0.04));
      for (let i = 0; i < 4; i++) b.kiste("holz", "#b98a55", 0.5, 0.47, -0.38 + i * 0.11, 2.4, 0.035, 0.09, 0.01); for (let i = 0; i < 3; i++) b.kiste("holz", "#b98a55", 0.5, 0.68 + i * 0.13, -0.47, 2.4, 0.1, 0.03, 0.01); [-0.5, 1.5].forEach(x => b.kiste("metall", "#4a5258", x, 0.24, -0.22, 0.05, 0.46, 0.4));
      const pl = AV.leinwand(256, 384, (x, W, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#6db9ea"); g.addColorStop(0.55, "#e8f4fa"); x.fillStyle = g; x.fillRect(0, 0, W, h); x.fillStyle = "#7c8a99"; x.beginPath(); x.moveTo(0, 250); x.lineTo(80, 110); x.lineTo(140, 200); x.lineTo(190, 130); x.lineTo(256, 240); x.lineTo(256, 384); x.lineTo(0, 384); x.fill(); x.fillStyle = "#fff"; x.beginPath(); x.moveTo(80, 110); x.lineTo(56, 152); x.lineTo(84, 146); x.lineTo(103, 146); x.fill(); x.fillStyle = "#4d8f45"; x.fillRect(0, 262, W, 130); x.fillStyle = "#c8402f"; x.font = "bold 40px Georgia"; x.textAlign = "center"; x.fillText("Auf zum", W / 2, 312); x.fillStyle = "#fff"; x.fillText("Rossberg!", W / 2, 356); });
      b.kiste("metall", "#4a5258", -2.16, 1.25, -0.08, 0.14, 1.85, 1.0, 0.03); b.bild(pl, -2.24, 1.25, -0.08, 0.88, 1.65, -PI / 2); b.bild(pl, -2.08, 1.25, -0.08, 0.88, 1.65, PI / 2);
      const fp = AV.leinwand(256, 256, (x, W) => { x.fillStyle = "#fff"; x.fillRect(0, 0, W, W); x.fillStyle = "#1d70b8"; x.fillRect(0, 0, W, 46); x.fillStyle = "#fff"; x.font = "bold 30px Arial"; x.fillText("3  Seepromenade", 10, 33); x.fillStyle = "#333"; x.font = "15px Arial"; for (let i = 0; i < 9; i++) x.fillText(6 + i + "   05  17  29  41  53", 24, 74 + i * 20); }); b.bild(fp, -1.35, 1.45, -0.52, 0.7, 0.7);
    });
    schild(b, -25.6, -5.0, 0, [["halt", 0.5, 0.5], [wegweiser("Seepromenade", "#fff", "#111"), 0.75, 0.18]]);

    /* --- Parkplatz --- */
    const px0 = 18, px1 = 55; eb("asphalt", "#cbced1", px0, px1, -27, -8.2, 0.0); [[px0, px1, -27.1, 0], [px0, EIN[0], -8.15, 1], [EIN[1], px1, -8.15, 1]].forEach(([a, c, z]) => b.kiste("stein", "#c6c1b7", (a + c) / 2, 0.02, z, c - a, 0.2, 0.15, 0.02));
    const feld = (x, z0, z1, c = weiss) => eb("matt", c, x - 0.05, x + 0.05, z0, z1, Y); for (let i = 0; i <= 14; i++) feld(px0 + 1 + i * 2.5, -26.8, -21.8, i > 9 ? "#4aa3ee" : weiss); eb("matt", weiss, px0 + 1, px0 + 26, -21.85, -21.75, Y); eb("matt", "#4aa3ee", px0 + 26, px0 + 36, -21.85, -21.75, Y); for (let i = 0; i <= 6; i++) feld(px0 + 0.6 + i * 2.5, -13.4, -8.4); for (let i = 0; i <= 5; i++) feld(EIN[1] + 1.8 + i * 2.5, -13.4, -8.4);
    b.kiste("stein", "#c6c1b7", 37, 0.0, -27.6, 37, 0.2, 0.9); for (let i = 0; i < 14; i++) b.kiste("matt", "#d8d4c8", px0 + 2.25 + i * 2.5, 0.07, -26.4, 1.6, 0.12, 0.15, 0.04);
    b.bei(32.4, 0, -9.2, 0, 0, 0, 1, () => { b.kiste("lack", "#2f3d4a", 0, 0.85, 0, 0.42, 1.7, 0.32, 0.04); b.kiste("lack", "#1b62b5", 0, 1.82, 0, 0.42, 0.24, 0.32, 0.04); b.bild(tafel("p"), 0, 1.82, 0.165, 0.2, 0.2); b.kiste("licht", "#a9d6c0", 0, 1.4, 0.163, 0.25, 0.15, 0.006); for (let i = 0; i < 6; i++) b.kiste("metall", "#d9dde0", -0.07 + (i % 3) * 0.07, 1.22 - Math.floor(i / 3) * 0.06, 0.165, 0.045, 0.035, 0.012); b.kiste("matt", "#111", 0, 0.95, 0.163, 0.2, 0.08, 0.01); b.bei(0, 2.0, 0, 0.5, 0, 0, 1, () => b.kiste("lack", "#14263f", 0, 0, 0, 0.45, 0.02, 0.35)); });
    [45.25, 50.25].forEach(x => b.bei(x, 0, -27.5, 0, 0, 0, 1, () => { b.kiste("lack", "#f4f5f3", 0, 0.85, 0, 0.42, 1.5, 0.24, 0.05); b.kiste("licht", "#39c46a", 0, 1.5, 0.123, 0.34, 0.03, 0.006); b.kiste("licht", "#22313d", 0, 1.25, 0.123, 0.24, 0.16, 0.006); b.rohr("matt", "#1b1c1e", [[0.15, 0.9, 0.14], [0.3, 0.35, 0.35], [0.05, 0.12, 0.7], [-0.4, 0.4, 0.9], [-0.6, 0.72, 1.15]], 0.017, 26, 6); }));
    /* Veloständer */
    for (let i = 0; i < 5; i++) b.rohr("metall", "#c9ced3", [[52.6, 0, -14.4 - i * 0.75], [52.6, 0.72, -14.4 - i * 0.75], [53.4, 0.72, -14.4 - i * 0.75], [53.4, 0, -14.4 - i * 0.75]], 0.024, 20, 8);

    /* --- Seepromenade --- */
    eb("pflaster", "#d8cdb8", -93, 0, 7.4, 14.2, 0.02); b.kiste("stein", "#a79f91", -46.5, -1.4, 14.42, 93, 2.8, 0.36); for (let x = -93; x < 0; x += 1.6) b.kiste("stein", rnd() < 0.5 ? "#d5cfc3" : "#cbc4b6", x + 0.8, 0.07, 14.35, 1.57, 0.16, 0.6, 0.025); b.kiste("stein", "#a79f91", 0.1, -1.0, 14.4, 0.4, 2.2, 3);
    const gel = (x0, x1) => { for (let x = x0; x <= x1 + 0.01; x += 2) { b.zyl("metall", "#38526b", [x, 0.1, 14.3], [x, 1.08, 14.3], 0.032, 0.028, 9); b.kugel("metall", "#38526b", x, 1.12, 14.3, 0.045, 0.045, 0.045, 8); } b.zyl("metall", "#38526b", [x0, 1.04, 14.3], [x1, 1.04, 14.3], 0.028, 0.028, 8); [0.35, 0.58, 0.81].forEach(y => b.zyl("metall", "#38526b", [x0, y, 14.3], [x1, y, 14.3], 0.012, 0.012, 6)); }; gel(-92, -38); gel(-34, -20); gel(-16, -2);
    const bank = (x, z, ry) => b.bei(x, 0.02, z, 0, ry, 0, 1, () => { for (let i = 0; i < 4; i++) b.kiste("holz", "#b5533a", 0, 0.45, 0.02 + i * 0.11, 1.8, 0.035, 0.09, 0.012); for (let i = 0; i < 4; i++) b.bei(0, 0.58 + i * 0.12, -0.05 - i * 0.025, -0.2, 0, 0, 1, () => b.kiste("holz", "#b5533a", 0, 0, 0, 1.8, 0.1, 0.03, 0.012)); [-0.72, 0.72].forEach(X => { b.rohr("metall", "#2d3338", [[X, 0, 0.4], [X, 0.42, 0.38], [X, 0.42, -0.02], [X, 1.0, -0.15]], 0.02, 16, 6); b.rohr("metall", "#2d3338", [[X, 0, -0.1], [X, 0.42, -0.02], [X, 0.64, 0.05], [X, 0.64, 0.4], [X, 0.42, 0.4]], 0.018, 16, 6); }); }); [-70, -56, -44, -27, -9].forEach(x => bank(x, 11.6, 0)); bank(22, 12.5, 0.15); bank(58, 13, -0.1);
    /* Rettungsring */
    b.zyl("metall", "#9aa1a7", [-19, 0, 13.6], [-19, 1.7, 13.6], 0.035, 0.035, 8); b.bei(-19, 1.35, 13.68, 0, 0, 0, 1, () => { for (let i = 0; i < 8; i++) b.ring("lack", i % 2 ? "#ffffff" : "#e2502e", 0, 0, 0, 0.28, 0.055, PI / 4, (i * PI) / 4, 24, 10); });
    /* Steg */
    const steg = (x, z0, z1) => { for (let z = z0; z < z1; z += 0.2) b.kiste("holz", ["#a98259", "#b58d62", "#9c774f"][Math.floor(rnd() * 3)], x, 0.1, z + 0.1, 2.0, 0.055, 0.185, 0.008); b.beide(s => { b.kiste("holz", "#7b5a3a", x + s * 0.8, 0.0, (z0 + z1) / 2, 0.12, 0.16, z1 - z0); for (let z = z0 + 0.8; z < z1; z += 2.4) { b.zyl("holz", "#6b4d32", [x + s * 1.05, -3, z], [x + s * 1.05, 0.75, z], 0.11, 0.1, 10); b.zyl("matt", "#e9e6da", [x + s * 1.05, 0.75, z], [x + s * 1.05, 0.79, z], 0.115, 0.1, 10); } }); }; steg(-18, 14.2, 27); steg(-36, 14.2, 24);
    b.rohr("matt", "#e2d6b5", [[-16.95, 0.6, 24.2], [-16.4, 0.2, 24.4], [-15.9, -0.1, 24.6]], 0.016, 8, 5);
    /* Kies und Findlinge */
    const stein = AV.zufall(12), steine = []; const sg = new Bau(1); (() => { const g = new T.IcosahedronGeometry(1, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 0.75 + 0.5 * rausch(x * 1.7 + 4, y * 1.7 + z * 1.3); P.setXYZ(i, x * k, y * k * 0.65, z * k); } g.computeVertexNormals(); sg.roh(g, "laub", "#a8a298"); })();
    for (let i = 0; i < AV.QU.steine; i++) { const x = 5 + stein() * 88, z = ufer(x) + 0.4 + stein() * 5.6; steine.push([x, hoehe(x, z), z, 0.04 + stein() ** 5 * 0.55, stein() * 6, 1, 0.7 + stein() * 0.5]); } for (let i = 0; i < 26; i++) steine.push([1 + stein() * 3, -0.6 + stein() * 0.5, 14.6 + stein() * 2.6, 0.4 + stein() * 0.4, stein() * 6, 1, 0.7 + stein() * 0.4]); w.add(streu(sg.geo("laub"), steine, true));
    w.add(b.zellen(34));

    /* Schilf und Gräser */
    const halm = (n, h, k) => { const s = new Bau(1), r = AV.zufall(6); for (let i = 0; i < n; i++) { const x = (r() - 0.5) * 0.5, z = (r() - 0.5) * 0.5, H = h * (0.65 + r() * 0.5), nx = (r() - 0.5) * 0.3 * h, d = 0.012 + 0.006 * h; s.gitter("laub", (X, Y) => (Y > H * 0.5 ? (k ? "#a9c85a" : "#8fd06a") : k ? "#5f9f45" : "#45a052"), [[[x - d, 0, z], [x + nx * 0.4 - d, H * 0.6, z], [x + nx, H, z]], [[x + d, 0, z + d], [x + nx * 0.4 + d, H * 0.6, z + d], [x + nx, H, z]]]); if (k && i % 4 === 0) s.zyl("laub", "#6b4326", [x + nx, H * 0.96, z], [x + nx * 1.05, H * 1.1, z], 0.022, 0.018, 5); } return s.geo("laub"); };
    const r = AV.zufall(33), sch = [], gr = [], bl = []; for (let i = 0; i < AV.QU.schilf; i++) { const m = [30, 66, 84][i % 3], x = m + (r() - 0.5) * (i % 3 ? 14 : 9), z = ufer(x) + 3 + r() * 3.2; if (x > 92) continue; sch.push([x, hoehe(x, z), z, 0.8 + r() * 0.5, r() * 6, 1, 0.8 + r() * 0.35]); } w.add(streu(halm(9, 1.6, 1), sch, false, M.halm));
    const frei = (x, z) => (z > 7.6 && x > 1 && z < ufer(x) - 0.3) || (z < -7.8 && z > -45 && !(x > 15 && x < 58 && z > -29) && ![[-66, -16.5, 7, 6], [-46, -15.5, 8, 8], [-14, -17, 6.5, 6], [8, -17.5, 6.5, 6.5], [71, -17, 9, 8], [-56, -37, 7, 6], [-30, -35, 7, 6], [-2, -38, 8, 6], [58, -39, 7, 6], [84, -36, 6, 6]].some(h => Math.abs(x - h[0]) < h[2] && Math.abs(z - h[1]) < h[3]));
    for (let i = 0; i < AV.QU.gras; i++) { const x = (r() - 0.5) * 184, z = -45 + r() * 64; if (frei(x, z)) gr.push([x, hoehe(x, z), z, 0.7 + r() * 0.8, r() * 6, 1, 0.75 + r() * 0.4]); } w.add(streu(halm(6, 0.22, 0), gr, false, M.halm));
    [["#ffffff", 1], ["#f6d743", 2], ["#d95b8a", 3]].forEach(([f, s]) => { const g = new Bau(0); g.zyl("laub", "#5a9238", [0, 0, 0], [0, 0.2, 0], 0.006, 0.006, 3); g.kugel("laub", f, 0, 0.21, 0, 0.04, 0.022, 0.04, 6); const li = [], q1 = AV.zufall(s * 9); for (let i = 0; i < AV.QU.blumen; i++) { const x = (q1() - 0.5) * 184, z = -45 + q1() * 64; if (frei(x, z) && rausch(x * 0.12 + s * 7, z * 0.12) > 0.5) li.push([x, hoehe(x, z), z, 0.8 + q1() * 0.7, 0]); } w.add(streu(g.geo("laub"), li, false, M.halm)); });
    /* Bäume */
    const nahB = [[], [], []]; [[-74, -10, 1.1], [-57, -10.5, 1.0], [-35.5, -12, 1.35], [-23, -13, 1.2], [-4.5, -12, 1.15], [1, -22, 1.4], [16, -31, 1.3], [60.5, -11, 1.1], [82, -12, 1.3], [-80, -20, 1.5], [-37, -26, 1.5], [-20, -29, 1.3], [45, -31, 1.4], [32, -32, 1.2], [72, -30, 1.5], [12, 11.5, 1.35], [31, 12.6, 1.5], [44, 11.8, 1.25], [69, 12.6, 1.45], [85, 11.5, 1.3], [-88, -12, 1.4]].forEach(([x, z, s], i) => nahB[i % 3].push([x, 0, z, s, i * 1.3, 1 + (i % 4) * 0.06, 0.92 + (i % 5) * 0.04])); [-84, -63, -50, -32, -14, -4].forEach((x, i) => nahB[i % 3].push([x, 0, 9.2, 1.05, i, 1.15, 1]));
    ["#52c465", "#77cf5a", "#3fb060"].forEach((c, i) => { const g = laubbaum(i + 2, c, schoen), z = {}; nahB[i].forEach(p => { const k = Math.floor((p[0] + 100) / 50); (z[k] = z[k] || []).push(p); }); Object.values(z).forEach(l => w.add(streu(g, l, true, M.krone))); });
    /* Baumscheiben auf der Promenade */
    const bs = new Bau(q); [-84, -63, -50, -32, -14, -4].forEach(x => { bs.zyl("matt", "#5b4230", [x, 0.02, 9.2], [x, 0.04, 9.2], 0.62, 0.62, 24); bs.ring; for (let i = 0; i < 24; i++) { const a = (i / 24) * PI * 2; bs.bei(x + Math.cos(a) * 0.66, 0.05, 9.2 + Math.sin(a) * 0.66, 0, -a, 0, 1, () => bs.kiste("stein", "#bdb8ae", 0, 0, 0, 0.12, 0.09, 0.165, 0.01)); } }); w.add(bs.fertig());
    /* Wald */
    const wn = [], wf = [], wl = [], q2 = AV.zufall(55); let vers = 0; const soll = AV.QU.wald; while (wf.length + wl.length < soll && vers++ < 60000) { const x = (q2() - 0.5) * 760, z = 60 - q2() * 430, h = hoehe(x, z), ax = Math.abs(x); if (z > -50 && ax < 100) continue; if (h < 0.5 || h > 118 || z > 14) continue; if (rausch(x * 0.02 + 2, z * 0.02) < 0.42 + (h > 90 ? 0.15 : 0)) continue; const st = Math.abs(hoehe(x + 2, z) - h) + Math.abs(hoehe(x, z + 2) - h); if (st > 3.4) continue; if (ax > 92 && ax < 100 && Math.abs(z) < 13) continue; (q2() < 0.22 && h < 45 ? wl : wf).push([x, h - 0.15, z, 1.0 + q2() * 1.1, q2() * 6, 1 + q2() * 0.3, 0.75 + q2() * 0.45]); }
    [[-86, -27], [-90, -32], [-84, -34], [39, -36], [42, -41], [8, -44], [-16, -44], [70, -45], [90, -25], [-70, -31]].forEach(([x, z], i) => wn.push([x, hoehe(x, z), z, 1.2 + (i % 3) * 0.25, i, 1.1, 1]));
    w.add(streu(tanne(1, 1), wn, true)); /* nur der nahe Waldrand wirft Schatten */
    const nahe = p => Math.abs(p[0]) < 150 && p[2] > -125, tn2 = tanne(2, 0), lb = laubbaum(5, "#5cbf5e", 0, schoen ? 1 : 0); [[tn2, wf], [lb, wl]].forEach(([g, l]) => [true, false].forEach(n => { const t = l.filter(p => nahe(p) === n); if (t.length) w.add(streu(g, t, n && schoen)); }));
    /* Boote, Schwäne */
    const boote = []; const boot = (g, x, z, ry, s = 1) => { g.position.set(x, SEE, z); g.rotation.y = ry; w.add(g); boote.push({ g, x, z, ry, s }); }; boot(AV.ruderboot(q), -15.4, 23, -1.4); boot(AV.ruderboot(q), 24, 25, 0.5); boot(AV.segelboot(q), -4, 44, 0.35, 0.6); boot(AV.segelboot(q), -33.2, 21.5, -PI / 2, 0.5); boot(AV.segelboot(q), 46, 74, 2.7, 0.6); [[6, 24, 0.4], [7.6, 25, 0.7], [38, 24.5, 2.5]].forEach(p => boot(schwan(q), p[0], p[1], p[2], 0.4));
    if (AV.details) AV.details(w, { streu, schild, wegweiser, pfosten, tafel, blumen, laubbaum, frei, hoehe, blob, hecke, bank, SEE, boote, reihen });
    return { g: w, boote };
  };
})();
