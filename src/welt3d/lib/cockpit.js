/* Fahrerplätze von nahem: Armaturenbrett, Instrumente, Lenkrad mit greifenden Händen, Türen, Spiegel.
   Wird nur in der genausten Stufe jener Fahrzeuge gebaut, in denen man selber sitzt (o.ich). */
(function () {
  const T = THREE, { Bau, klemm, misch, weich } = AV, PI = Math.PI;
  const dunkler = AV.dunkler, mische = (a, b, t) => "#" + new T.Color(a).lerp(new T.Color(b), t).getHexString();
  /* Schlauch mit wechselnder Dicke: Ärmel, Finger, Hebel */
  Bau.prototype.schlauch = function (mat, col, pts, rad, seg = 16, n = 10, falte = 0) {
    const k = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), false, "centripetal"), f = k.computeFrenetFrames(seg, false), P = [], v = new T.Vector3();
    const r = u => { const x = u * (rad.length - 1), i = Math.min(rad.length - 2, Math.floor(x)), t = x - i; return misch(rad[i], rad[i + 1], t * t * (3 - 2 * t)); };
    for (let i = 0; i <= seg; i++) { const u = i / seg; k.getPointAt(u, v); const q = r(u) + falte * Math.sin(u * 31) * 0.5; P.push(Array.from({ length: n + 1 }, (_, j) => { const a = (j / n) * PI * 2, C = Math.cos(a) * q, S = Math.sin(a) * q, N = f.normals[i], B = f.binormals[i]; return [v.x + N.x * C + B.x * S, v.y + N.y * C + B.y * S, v.z + N.z * C + B.z * S]; })); }
    [0, seg].forEach(i => { k.getPointAt(i / seg, v); const m = Array.from({ length: n + 1 }, () => [v.x, v.y, v.z]); i ? P.push(m) : P.unshift(m); });
    this.gitter(mat, col, P, null, true);
  };

  /* ---------- Anzeigen ---------- */
  const merk = {}, einmal = (k, fn) => merk[k] || (merk[k] = fn());
  const S = "Arial";
  const uhr = (k, max) => einmal("u" + k + max, () => AV.leinwand(384, 384, x => {
    x.fillStyle = "#101820"; x.fillRect(0, 0, 384, 384); x.translate(192, 192); x.textAlign = "center"; x.textBaseline = "middle";
    const g = x.createRadialGradient(0, 0, 20, 0, 0, 190); g.addColorStop(0, "#24394c"); g.addColorStop(1, "#0d141b"); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 188, 0, 7); x.fill();
    const W = t => ((-225 + 270 * t) * PI) / 180; x.lineCap = "butt";
    [[0, 0.5, "#49c26d"], [0.5, 0.82, "#f0c53a"], [0.82, 1, "#e8503c"]].forEach(([a, b, c]) => { x.strokeStyle = c; x.lineWidth = 9; x.beginPath(); x.arc(0, 0, 178, W(a), W(b)); x.stroke(); });
    const n = k ? 7 : max / 10; for (let i = 0; i <= n * 2; i++) { const a = W(i / (n * 2)), C = Math.cos(a), Z = Math.sin(a), gross = k ? i % 2 === 0 : i % 4 === 0; x.strokeStyle = "#f7f5ec"; x.lineWidth = gross ? 8 : 4; x.beginPath(); x.moveTo(C * 168, Z * 168); x.lineTo(C * (gross ? 142 : 154), Z * (gross ? 142 : 154)); x.stroke(); if (gross) { x.fillStyle = "#f7f5ec"; x.font = "bold 34px " + S; x.fillText(k ? i / 2 : i * 5, C * 112, Z * 112); } }
    x.fillStyle = "#b9cbd8"; x.font = "bold 24px " + S; x.fillText(k ? "x 1000" : "km/h", 0, 76);
    if (k) { x.strokeStyle = "#ff6a48"; x.lineWidth = 11; x.lineCap = "round"; x.beginPath(); x.moveTo(26, 28); x.lineTo(-88, -92); x.stroke(); }
    x.fillStyle = "#39434d"; x.strokeStyle = "#aab4bc"; x.lineWidth = 5; x.beginPath(); x.arc(0, 0, 22, 0, 7); x.fill(); x.stroke();
  }));
  const rund = (x, X, Y, w, h, r) => { x.beginPath(); x.roundRect ? x.roundRect(X, Y, w, h, r) : x.rect(X, Y, w, h); };
  /* Kleine Mittelanzeige: Tank, Temperatur, Gang */
  const mitteT = () => einmal("mitte", () => AV.leinwand(160, 300, x => {
    x.fillStyle = "#101820"; x.fillRect(0, 0, 160, 300); x.textAlign = "center"; x.fillStyle = "#ffd87a"; x.font = "bold 92px " + S; x.fillText("D", 80, 104); x.fillStyle = "#dfe9ef"; x.font = "bold 30px " + S; x.fillText("18 °C", 80, 156); x.fillText("Fr 7:38", 80, 196);
    for (let i = 0; i < 6; i++) { x.fillStyle = i < 4 ? "#6fd08c" : "#33414c"; x.fillRect(14 + i * 23, 226, 18, 26); } x.font = "bold 22px " + S; x.fillStyle = "#dfe9ef"; x.fillText("Tank", 80, 284);
  }));
  /* Navi: Ausschnitt der echten Karte rund um das eigene Fahrzeug, die Fahrtrichtung zeigt nach oben. Blau = der eigene Weg, Fähnchen = Ziel.
     Gezeichnet wird nur, wenn sich das Fahrzeug bewegt hat, und nie öfter als zehnmal pro Sekunde */
  const NB = 384, NH = 220;
  let naviC = null;
  const karteT = () => einmal("karte", () => AV.leinwand(NB, NH, x => { naviC = x; x.fillStyle = "#d9ecbd"; x.fillRect(0, 0, NB, NH); }));
  AV.navi = { baender: [], alt: "", t: 0, weit: 70,
    /* o: { x, z, kurs (Drehung um y), weg: [[x, z], …], ziel: { x, z, name } } */
    zeig(o) {
      const jetzt = performance.now(), k = [Math.round(o.x * 2), Math.round(o.z * 2), Math.round(o.kurs * 40), o.weg.length, o.ziel && o.ziel.name, AV.navi.baender.length].join(); if (!naviC || k === AV.navi.alt || jetzt - AV.navi.t < 100) return; AV.navi.alt = k; AV.navi.t = jetzt;
      const c = naviC, m = NB / AV.navi.weit, r = AV.navi.weit, nah = p => Math.abs(p[0] - o.x) < r && Math.abs(p[1] - o.z) < r, X = NB / 2, Y = NH * 0.68;
      c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#d9ecbd"; c.fillRect(0, 0, NB, NH); c.lineCap = "round"; c.lineJoin = "round";
      c.translate(X, Y); c.scale(m, m); c.rotate(o.kurs - PI / 2); c.translate(-o.x, -o.z);
      const L = AV.navi.baender.filter(b => b.p.some(nah)), zug = (p, w, f) => { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); p.forEach((q, i) => c[i ? "lineTo" : "moveTo"](q[0], q[1])); c.stroke(); }, breit = b => { const q = b.p[b.p.length >> 1]; return (q[2] || 1.5) + (q[3] || 1.5); };
      L.filter(b => b.art === "wasser").forEach(b => zug(b.p, breit(b), "#8fd0ec"));
      const S1 = L.filter(b => b.art === "strasse"); S1.forEach(b => zug(b.p, breit(b) + 1.2, "#2c2c2c")); S1.forEach(b => zug(b.p, breit(b), "#fffdf6"));
      L.filter(b => b.art === "gleis").forEach(b => zug(b.p, 0.9, "#6b5a4a"));
      if (o.weg.length > 1) zug([[o.x, o.z], ...o.weg], 2, "#2f7fe0");
      const wo = p => { const u = Math.cos(o.kurs - PI / 2), v = Math.sin(o.kurs - PI / 2), dx = (p.x - o.x) * m, dz = (p.z - o.z) * m; return [X + dx * u - dz * v, Y + dx * v + dz * u]; };
      c.setTransform(1, 0, 0, 1, 0, 0);
      if (o.ziel) { const [a, d] = wo(o.ziel); if (a > -10 && a < NB + 10 && d > -10 && d < NH + 30) { c.fillStyle = "#2c2c2c"; c.fillRect(a - 2, d - 40, 5, 40); c.fillStyle = "#e2463c"; c.beginPath(); c.moveTo(a + 3, d - 40); c.lineTo(a + 34, d - 29); c.lineTo(a + 3, d - 17); c.fill(); }
        if (o.ziel.name) { c.font = "bold 26px " + S; const t = o.ziel.name.length > 20 ? o.ziel.name.slice(0, 19) + "…" : o.ziel.name; c.fillStyle = "#1f3b57"; c.fillRect(0, 0, NB, 38); c.fillStyle = "#fff"; c.fillText(t, 12, 28); } }
      c.fillStyle = "#e2463c"; c.strokeStyle = "#fff"; c.lineWidth = 5; c.beginPath(); c.moveTo(X, Y - 22); c.lineTo(X + 17, Y + 18); c.lineTo(X, Y + 8); c.lineTo(X - 17, Y + 18); c.closePath(); c.stroke(); c.fill();
      karteT().needsUpdate = true;
    } };
  const radioT = () => einmal("radio", () => AV.leinwand(512, 96, x => { x.fillStyle = "#14212c"; x.fillRect(0, 0, 512, 96); x.fillStyle = "#ffcf70"; x.font = "bold 50px " + S; x.fillText("21°", 20, 66); x.fillText("21°", 408, 66); x.fillStyle = "#dfe9ef"; x.font = "bold 32px " + S; x.textAlign = "center"; x.fillText("♪ Radio Seeblick", 256, 60); }));
  const linieT = () => einmal("linie", () => AV.leinwand(640, 384, x => {
    x.fillStyle = "#f7f4e8"; x.fillRect(0, 0, 640, 384); x.fillStyle = "#2f7fc1"; x.fillRect(0, 0, 640, 78); x.fillStyle = "#fff"; x.font = "bold 48px " + S; x.fillText("3  Seepromenade", 20, 56); x.textAlign = "right"; x.fillText("7:38", 622, 56); x.textAlign = "left";
    x.strokeStyle = "#2f7fc1"; x.lineWidth = 12; x.beginPath(); x.moveTo(50, 122); x.lineTo(50, 356); x.stroke(); ["Dorfplatz", "Schulhaus", "Bahnhof", "Schiffsteg"].forEach((t, i) => { x.fillStyle = i ? "#fff" : "#e2463c"; x.strokeStyle = "#1d1d1d"; x.lineWidth = 6; x.beginPath(); x.arc(50, 126 + i * 72, 17, 0, 7); x.fill(); x.stroke(); x.fillStyle = "#1d1d1d"; x.font = (i ? "" : "bold ") + "42px " + S; x.fillText(t, 92, 141 + i * 72); x.textAlign = "right"; x.fillText(["7:39", "7:42", "7:46", "7:51"][i], 620, 141 + i * 72); x.textAlign = "left"; });
  }));
  const billettT = () => einmal("billett", () => AV.leinwand(256, 320, x => { x.fillStyle = "#e6f3ea"; x.fillRect(0, 0, 256, 320); x.fillStyle = "#2c6b46"; x.fillRect(0, 0, 256, 60); x.fillStyle = "#fff"; x.font = "bold 36px " + S; x.fillText("Billette", 16, 43); [["Kind", "2.20"], ["Erw.", "4.40"], ["Tag", "8.80"], ["Hund", "2.20"]].forEach(([a, c], i) => { x.fillStyle = ["#ffe08a", "#bfe0f7", "#f7c4b4", "#d9ccf2"][i]; rund(x, 12, 74 + i * 60, 232, 50, 10); x.fill(); x.strokeStyle = "#1d1d1d"; x.lineWidth = 4; x.stroke(); x.fillStyle = "#1d1d1d"; x.font = "bold 30px " + S; x.fillText(a, 26, 110 + i * 60); x.fillText(c, 166, 110 + i * 60); }); }));
  const scheibeT = () => einmal("park", () => AV.leinwand(256, 256, x => { x.fillStyle = "#2f6fc4"; x.fillRect(0, 0, 256, 256); x.fillStyle = "#fff"; x.font = "bold 78px " + S; x.fillText("P", 18, 84); x.beginPath(); x.arc(150, 156, 84, 0, 7); x.fill(); x.fillStyle = "#1d1d1d"; x.font = "bold 24px " + S; x.textAlign = "center"; for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2 - PI / 2; x.fillText(i || 12, 150 + Math.cos(a) * 64, 164 + Math.sin(a) * 64); } x.fillStyle = "#e2463c"; x.beginPath(); x.moveTo(150, 90); x.lineTo(162, 156); x.lineTo(138, 156); x.fill(); }));
  const vignetteT = () => einmal("vig", () => AV.leinwand(160, 160, x => { x.fillStyle = "#e9553f"; x.fillRect(0, 0, 160, 160); x.strokeStyle = "#fff"; x.lineWidth = 8; x.strokeRect(10, 10, 140, 140); x.fillStyle = "#fff"; x.font = "bold 76px " + S; x.textAlign = "center"; x.fillText("27", 80, 106); }));
  const LEUCHT = { emissive: 1 };
  const zifferblatt = (b, tex, x, y, z, r) => { const m = b.bild(tex, x, y, z, r * 2, r * 2, -PI / 2, LEUCHT); m.geometry = new T.CircleGeometry(r, 36); b.bei(x - 0.003, y, z, 0, PI / 2, 0, 1, () => { b.ring("metall", "#dfe4e8", 0, 0, 0, r + 0.003, 0.0045, PI * 2, 0, 40, 7); }); };

  /* Ort des Handgelenks im Rahmen des Lenkrads */
  const lenkMatrix = (p, neig) => new T.Matrix4().makeTranslation(...p).multiply(new T.Matrix4().makeRotationZ(neig)).multiply(new T.Matrix4().makeRotationY(PI / 2));
  /* Lenkrad mit Händen: eigenes Teil, damit es sich leicht bewegt */
  const lenkrad = (a) => {
    const b = new Bau(2), { R, r } = a, G = a.farbe || "#3d454e", w = a.griff || 0.38;
    b.ring("matt", G, 0, 0, 0, R, r, PI * 2, 0, 56, 12);
    [-0.32, PI - 0.68].forEach(x => b.ring("matt", dunkler(G, 0.8), 0, 0, 0, R, r + 0.0016, 1.0, x, 20, 12));
    /* Naht rundum */
    for (let i = 0; i < 64; i++) { const u = (i / 64) * PI * 2; b.bei(Math.cos(u) * (R - r * 0.72), Math.sin(u) * (R - r * 0.72), -r * 0.78, 0, 0, u + 0.5, 1, () => b.kiste("matt", "#e9dfc6", 0, 0, 0, 0.0075, 0.0018, 0.0018)); }
    /* Speichen und Nabe */
    const sp = a.bus ? [[0.15, 1], [PI - 0.15, 1], [-PI / 2 - 0.42, 0], [-PI / 2 + 0.42, 0]] : [[0.02, 1], [PI - 0.02, 1], [-PI / 2, 0]];
    sp.forEach(([u, k]) => b.bei(0, 0, 0, 0, 0, u, 1, () => { b.huelle("matt", mische(G, "#ffffff", 0.12), [[0.04, 0, 0.012, 0.028, 0.012], [R * 0.6, 0, 0.012, k ? 0.022 : 0.017, 0.01], [R - 0.004, 0, 0.002, 0.018, 0.008]], "x", 3.2, 14); b.huelle("metall", "#cfd5da", [[R * 0.42, 0, 0.002, 0.016, 0.005], [R * 0.7, 0, 0.002, 0.012, 0.005], [R * 0.86, 0, 0, 0.008, 0.004]], "x", 3, 12); if (k) [0.47, 0.6].forEach((q, i) => b.kiste("matt", i ? "#e8e4d8" : "#5b6670", R * q, 0, -0.006, 0.016, 0.016, 0.006, 0.003)); }));
    const N = R * 0.36; b.bei(0, -0.004, 0, 0, 0, 0, 1, () => { b.gitter("matt", mische(G, "#ffffff", 0.06), [[0.01, 0.02], [N * 0.72, -0.022], [N * 0.93, -0.014], [N, 0.004], [N, 0.03]].map(([q, z]) => Array.from({ length: 37 }, (_, j) => { const u = (j / 36) * PI * 2, C = Math.cos(u), Z = Math.sin(u); return [Math.sign(C) * Math.abs(C) ** 0.72 * q * 1.08, Math.sign(Z) * Math.abs(Z) ** 0.72 * q * 0.88, q < 0.02 ? -0.025 : z]; })), null, true);
      b.ring("metall", "#e5e9ec", 0, 0, -0.026, N * 0.34, 0.0028, PI * 2, 0, 28, 6); b.rohr("metall", "#e5e9ec", [[-N * 0.2, -N * 0.16, -0.026], [0, N * 0.24, -0.027], [N * 0.2, -N * 0.16, -0.026]], 0.0026, 8, 5); });
    const m = b.fertig(false); m.traverse(o => (o.castShadow = false));
    const g = new T.Group(), q = new T.Group(); q.add(m); g.add(q); g.position.set(...a.ort); g.quaternion.setFromRotationMatrix(lenkMatrix([0, 0, 0], a.neig)); g.userData.bewegt = 1; g.userData.dreh = w2 => (q.rotation.z = w2); return g;
  };
  /* Lüftung mit Lamellen und Rädchen, Blick nach -x */
  const lueftung = (b, x, y, z, w, h) => { b.kiste("metall", "#cfd5da", x, y, z, 0.012, h + 0.014, w + 0.014, 0.005); b.kiste("matt", "#20262c", x - 0.005, y, z, 0.01, h, w, 0.004); const n = Math.max(2, Math.round(h / 0.014)); for (let i = 0; i < n; i++) b.bei(x - 0.011, y - h / 2 + ((i + 0.5) * h) / n, z, 0, 0, 0.5, 1, () => b.kiste("matt", "#87929b", 0, 0, 0, 0.012, 0.003, w - 0.006)); b.kiste("matt", "#e8e4d8", x - 0.017, y, z + w * 0.12, 0.012, h * 0.34, 0.009, 0.003); };
  const knopf = (b, x, y, z, r) => { b.zyl("metall", "#dfe4e8", [x, y, z], [x - 0.006, y, z], r * 1.16, r * 1.16, 22); b.zyl("matt", "#4a545e", [x - 0.004, y, z], [x - 0.024, y, z], r, r * 0.9, 20); b.kiste("matt", "#ffffff", x - 0.0245, y + r * 0.5, z, 0.002, r * 0.7, 0.003); };
  const ente = (b, x, y, z, k = 1) => b.bei(x, y, z, 0, 2.5, 0, k, () => { b.huelle("glatt", "#ffd23a", [[-0.04, 0.03, 0, 0.004, 0.004], [-0.03, 0.026, 0, 0.014, 0.014], [0, 0.02, 0, 0.02, 0.022], [0.026, 0.022, 0, 0.016, 0.017], [0.034, 0.024, 0, 0.004, 0.005]], "x", 2, 16); b.kugel("glatt", "#ffd23a", 0.018, 0.052, 0, 0.0185, 0.018, 0.0175, 16); b.huelle("glatt", "#f28a2a", [[0.032, 0.05, 0, 0.005, 0.009], [0.046, 0.049, 0, 0.002, 0.007]], "x", 2, 10); b.beide(s => { b.kugel("glatt", "#1d1d1d", 0.031, 0.058, s * 0.009, 0.002, 0.003, 0.0026, 8); b.kugel("glatt", "#f2bd22", -0.006, 0.027, s * 0.02, 0.018, 0.009, 0.005, 10); }); });

  /* ================= Auto ================= */
  AV.cockpitAuto = (b, a) => {
    const { x1, x2, belt, dach, xV, zS } = a, OB = "#66768a", UN = "#e6d5b0", NAHT = "#fff8e6", HOLZ = "#b8763f", z0 = -0.38;
    const huegel = z => 1 - weich(0.175, 0.245, Math.abs(z - z0)), prof = [[x1 + 0.12, 0.958, 0, 0], [x1 + 0.02, 0.968, 0, 0], [x1 - 0.12, 0.966, 0.012, 0], [x1 - 0.24, 0.958, 0.045, 0], [x1 - 0.32, 0.948, 0.074, -0.02], [x1 - 0.375, 0.93, 0.082, -0.045], [x1 - 0.398, 0.905, 0.078, -0.054], [x1 - 0.396, 0.885, 0.074, -0.05]];
    /* Oberteil mit Haube über den Instrumenten */
    b.gitter("matt", OB, Array.from({ length: 61 }, (_, i) => { const z = -0.755 + (1.51 * i) / 60, h = huegel(z), r = weich(0.66, 0.755, Math.abs(z)); return prof.map(([x, y, dy, dx], j) => [x + dx * h + (j < 2 ? 0.05 * (1 - (z / 0.8) ** 2) : 0), y + dy * h - 0.012 * r, z]); }));
    /* Naht vorn an der Kante */
    b.rohr("matt", NAHT, Array.from({ length: 41 }, (_, i) => { const z = -0.72 + (1.44 * i) / 40, h = huegel(z); return [x1 - 0.362 - 0.036 * h, 0.9385 + 0.0815 * h, z]; }), 0.0018, 120, 4);
    /* Lüftungsschlitz an der Scheibe */
    b.beide(s => { b.kiste("matt", "#2a3036", x1 + 0.03, 0.971, s * 0.36, 0.03, 0.006, 0.56, 0.003); for (let i = 0; i < 15; i++) b.kiste("matt", "#9aa6b0", x1 + 0.03, 0.975, s * (0.1 + i * 0.037), 0.026, 0.003, 0.004); });
    /* Haube innen, Instrumente */
    const xu = x1 - 0.405, yu = 0.914; b.kiste("matt", "#232a31", xu + 0.02, yu - 0.006, z0, 0.03, 0.17, 0.42, 0.02); b.gitter("matt", "#3a444e", [0, 1].map(v => Array.from({ length: 25 }, (_, i) => { const z = z0 - 0.21 + (0.42 * i) / 24, h = huegel(z); return [v ? xu + 0.01 : x1 - 0.396 - 0.05 * h, 0.885 + 0.074 * h - (v ? 0.012 : 0), z]; })));
    zifferblatt(b, uhr(0, 160), xu - 0.004, yu, z0 - 0.09, 0.066); zifferblatt(b, uhr(1), xu - 0.004, yu, z0 + 0.09, 0.066); b.bild(mitteT(), xu - 0.004, yu + 0.002, z0, 0.042, 0.08, -PI / 2, LEUCHT);
    [["#49c26d", -0.026], ["#f0c53a", 0], ["#e8503c", 0.026]].forEach(([c, z]) => b.kugel("licht", c, xu - 0.004, yu + 0.056, z0 + z, 0.003, 0.0052, 0.0052, 10));
    /* Front: helle Verkleidung, Holzleiste mit Zierlinie, Lüftungen */
    const front = (za, zb, ya, yb, xa, xb, c) => b.flaeche("matt", c, (u, w) => [misch(xa, xb, w), misch(ya, yb, w), misch(za, zb, u)], 18, 3);
    [[-0.76, z0 - 0.2], [z0 + 0.2, 0.76]].forEach(([p, q]) => { front(p, q, 0.888, 0.815, x1 - 0.392, x1 - 0.405, mische(OB, "#ffffff", 0.18)); b.kiste("matt", HOLZ, x1 - 0.404, 0.8, (p + q) / 2, 0.024, 0.03, q - p, 0.008); for (let i = 0; i < 3; i++) b.rohr("matt", dunkler(HOLZ, 0.72), Array.from({ length: 9 }, (_, k) => [x1 - 0.4168, 0.792 + i * 0.0075 + 0.0016 * Math.sin(k * 2.1 + i), misch(p + 0.02, q - 0.02, k / 8)]), 0.0009, 24, 3); });
    b.kiste("metall", "#cfd5da", x1 - 0.41, 0.8175, 0.28, 0.012, 0.004, 0.94); front(-0.76, 0.76, 0.786, 0.56, x1 - 0.4, x1 - 0.33, UN);
    lueftung(b, x1 - 0.402, 0.853, -0.665, 0.105, 0.05); lueftung(b, x1 - 0.402, 0.853, 0.655, 0.125, 0.05); [-0.075, 0.115].forEach(z => lueftung(b, x1 - 0.402, 0.848, z, 0.15, 0.04));
    /* Bildschirm auf Fuss */
    const zn = 0.02; b.bei(x1 - 0.42, 0.962, zn, 0, 0.16, 0.05, 1, () => { b.kiste("matt", "#2a3138", 0, 0, 0, 0.02, 0.182, 0.31, 0.014); b.kiste("metall", "#cfd5da", 0.004, 0, 0, 0.018, 0.188, 0.316, 0.012); b.bild(karteT(), -0.0112, 0.006, 0, 0.286, 0.152, -PI / 2, LEUCHT); b.zyl("metall", "#e5e9ec", [-0.008, -0.081, 0.12], [-0.02, -0.081, 0.12], 0.0075, 0.007, 14); }); b.kiste("matt", "#3a444e", x1 - 0.37, 0.93, zn, 0.05, 0.08, 0.1, 0.015);
    /* Klimaregler, Tasten, Radio */
    b.kiste("matt", "#3a444e", x1 - 0.408, 0.735, zn, 0.03, 0.085, 0.34, 0.015); b.bild(radioT(), x1 - 0.4245, 0.757, zn, 0.2, 0.034, -PI / 2, LEUCHT); [-0.125, 0.125].forEach(z => knopf(b, x1 - 0.42, 0.74, zn + z, 0.019)); for (let i = 0; i < 6; i++) b.kiste(i === 3 ? "licht" : "matt", i === 3 ? "#e8503c" : "#e8e4d8", x1 - 0.426, 0.718, zn - 0.07 + i * 0.028, 0.008, 0.014, 0.021, 0.003);
    /* Handschuhfach mit Fugen und Griff */
    b.rohr("matt", dunkler(UN, 0.5), [[x1 - 0.396, 0.77, 0.24], [x1 - 0.396, 0.77, 0.7], [x1 - 0.352, 0.63, 0.7], [x1 - 0.352, 0.63, 0.24], [x1 - 0.396, 0.77, 0.24]], 0.0022, 60, 4); b.kiste("metall", "#cfd5da", x1 - 0.395, 0.745, 0.47, 0.014, 0.018, 0.1, 0.005);
    /* Mittelkonsole: Schaltknauf mit Balg, Handbremse, Becher */
    b.kiste("matt", "#3a444e", x1 - 0.72, 0.5, 0, 0.72, 0.26, 0.21, 0.04); b.kiste("matt", HOLZ, x1 - 0.7, 0.632, 0, 0.6, 0.008, 0.15, 0.003); b.huelle("matt", "#2a3036", [[0.63, x1 - 0.74, 0, 0.055, 0.05], [0.66, x1 - 0.742, 0, 0.032, 0.03], [0.69, x1 - 0.748, 0, 0.014, 0.014]], "y", 3, 14); b.zyl("metall", "#dfe4e8", [x1 - 0.748, 0.68, 0], [x1 - 0.756, 0.76, 0], 0.007, 0.006, 10); b.kugel("matt", "#3d454e", x1 - 0.758, 0.785, 0, 0.026, 0.031, 0.026, 18);
    b.zyl("glatt", "#fdfbf4", [x1 - 0.55, 0.63, 0.03], [x1 - 0.55, 0.75, 0.03], 0.033, 0.041, 22); b.zyl("matt", "#c8503c", [x1 - 0.55, 0.67, 0.03], [x1 - 0.55, 0.715, 0.03], 0.0365, 0.0395, 22, true); b.zyl("matt", "#5a3d2c", [x1 - 0.55, 0.75, 0.03], [x1 - 0.55, 0.757, 0.03], 0.043, 0.041, 22);
    /* Hebel an der Lenksäule */
    const xL = a.lenk.ort[0]; b.zyl("matt", "#3a444e", [xL + 0.03, 0.862, z0], [xL + 0.28, 0.77, z0], 0.045, 0.055, 18); [[-1, 0.045], [1, 0.02]].forEach(([s, y]) => { b.schlauch("matt", "#2f373f", [[xL + 0.1, 0.87, z0 + s * 0.04], [xL + 0.095, 0.885 + y * 0.4, z0 + s * 0.11], [xL + 0.08, 0.9 + y, z0 + s * 0.2]], [0.009, 0.0085, 0.0105], 12, 9); b.schlauch("matt", "#e8e4d8", [[xL + 0.086, 0.895 + y * 0.8, z0 + s * 0.165], [xL + 0.082, 0.898 + y * 0.92, z0 + s * 0.183]], [0.0112, 0.0114], 3, 9); });
    /* Kleinigkeiten: Ente, Parkscheibe, Vignette, Duftbaum */
    ente(b, x1 - 0.17, 0.965, 0.3, 1.15); b.bei(x1 - 0.1, 0.974, 0.56, 0, 0.3, 0, 1, () => { const m = b.bild(scheibeT(), 0, 0, 0, 0.11, 0.11, 0); m.geometry = new T.PlaneGeometry(0.11, 0.11).rotateX(-PI / 2).rotateY(-PI / 2); b.kiste("matt", "#ffffff", 0, -0.0025, 0, 0.112, 0.003, 0.112); });
    { const t = 0.86, yv = misch(belt, dach, t), m = b.bild(vignetteT(), misch(x1, x2, t) + 0.045, yv, -0.54, 0.04, 0.04, -PI / 2); void m; }
    /* Innenspiegel: gerundeter Rahmen, zum Fahrer gedreht (das Bild kommt aus main.js) */
    /* Sonnenblenden, helle Säulenverkleidung */
    b.beide(s => { b.bei(x2 - 0.02, dach - 0.045, s * 0.31, 0, 0, 0.16, 1, () => b.kiste("matt", "#efe7d4", 0, 0, 0, 0.17, 0.02, 0.4, 0.01)); b.schlauch("matt", "#d9cfba", [[x1 - 0.015, belt + 0.0, s * 0.742], [(x1 + x2) / 2 - 0.02, (belt + dach) / 2, s * 0.68], [x2 - 0.03, dach - 0.03, s * 0.575]], [0.031, 0.026, 0.028], 16, 10); });
    /* Türen: Armlehne, Griff, Fensterheber, Lautsprecher, Entriegelung */
    b.beide(s => {
      const Zt = (x, d = 0) => s * (zS(x, belt) - 0.12 - d), xa = -0.08, xb = x1 - 0.1;
      b.flaeche("matt", UN, (u, w) => { const x = misch(xa, xb, u); return [x, misch(0.5, 0.875, w), Zt(x, 0.012 * Math.sin(w * PI))]; }, 14, 5); b.flaeche("matt", OB, (u, w) => { const x = misch(xa, xb, u); return [x, misch(0.868, 0.955, w), Zt(x, 0.02 * Math.sin((w * 0.7 + 0.3) * PI) - w * 0.055)]; }, 14, 5);
      b.rohr("matt", NAHT, Array.from({ length: 9 }, (_, i) => { const x = misch(xa + 0.03, xb - 0.03, i / 8); return [x, 0.862, Zt(x, 0.007)]; }), 0.0016, 30, 4);
      b.kiste("matt", OB, 0.4, 0.735, Zt(0.4, 0.045), 0.62, 0.05, 0.1, 0.022); b.kiste("matt", HOLZ, 0.6, 0.815, Zt(0.6, 0.012), 0.5, 0.026, 0.012, 0.005);
      b.schlauch("metall", "#dfe4e8", [[0.78, 0.845, Zt(0.78, 0.01)], [0.75, 0.848, Zt(0.75, 0.034)], [0.67, 0.848, Zt(0.67, 0.036)], [0.64, 0.845, Zt(0.64, 0.01)]], [0.007, 0.0085, 0.0085, 0.007], 14, 8); b.zyl("matt", "#2a3036", [0.12, 0.95, Zt(0.12, -0.04)], [0.12, 0.985, Zt(0.12, -0.04)], 0.008, 0.007, 10);
      for (let i = 0; i < (s < 0 ? 4 : 1); i++) b.kiste("matt", "#2f373f", 0.54 + (i >> 1) * 0.045, 0.764, Zt(0.55, 0.03 + (i % 2) * 0.034), 0.032, 0.012, 0.022, 0.004);
      b.bei(x1 - 0.32, 0.64, Zt(x1 - 0.32, 0.012), 0, 0, 0, 1, () => { b.ring("metall", "#cfd5da", 0, 0, 0, 0.072, 0.004, PI * 2, 0, 32, 6); [0.05, 0.032, 0.014].forEach(r => b.ring("matt", "#5b6670", 0, 0, 0, r, 0.003, PI * 2, 0, 24, 5)); });
    });
  };

  /* ================= Bus ================= */
  AV.cockpitBus = (b, a) => {
    const OB = "#5f7286", HELL = "#d9d3c2", z0 = -0.68, W = 0.855, pult = (fn, x = 5.46, y = 1.2, z = z0, ry = 0) => b.bei(x, y, z, 0, ry, 0, 1, () => b.bei(0, 0, 0, 0, 0, -W, 1, fn));
    /* Brett unter der Scheibe über die ganze Breite, mit Kante und Naht */
    b.gitter("matt", OB, Array.from({ length: 41 }, (_, i) => { const z = -1.2 + (2.4 * i) / 40, r = weich(0.85, 1.2, Math.abs(z)), h = 1 - weich(0.5, 0.72, Math.abs(z - z0)); return [[5.93, 1.07], [5.78, 1.1], [5.66, 1.14 + 0.13 * h], [5.585, 1.155 + 0.175 * h], [5.545, 1.13 + 0.18 * h], [5.54, 1.05 + 0.1 * h], [5.56, 0.7]].map(([x, y]) => [x - 0.24 * r * (x > 5.7 ? 1 : 0.5), y, z]); }));
    b.kiste("matt", "#2a3036", 5.8, 1.106, 0.1, 0.05, 0.012, 1.7, 0.005); for (let i = 0; i < 40; i++) b.kiste("matt", "#9aa6b0", 5.8, 1.114, -0.72 + i * 0.042, 0.046, 0.004, 0.006);
    b.kiste("matt", HELL, 5.5, 0.72, -0.02, 0.2, 0.62, 2.2, 0.05);
    /* Pult vor dem Fahrer, zu ihm geneigt */
    pult(() => {
      b.kiste("matt", "#3a444e", 0.03, 0, 0, 0.07, 0.36, 0.72, 0.035); b.kiste("metall", "#cfd5da", 0.0, 0.0, 0, 0.012, 0.335, 0.69, 0.02); b.kiste("matt", "#232a31", -0.004, 0, 0, 0.012, 0.32, 0.675, 0.02);
      zifferblatt(b, uhr(0, 100), -0.0125, 0.045, -0.115, 0.083); zifferblatt(b, uhr(1), -0.0125, 0.045, 0.115, 0.083); b.bild(mitteT(), -0.0125, 0.05, 0, 0.05, 0.094, -PI / 2, LEUCHT);
      ["#49c26d", "#f0c53a", "#4aa3ee", "#e8503c", "#f0c53a", "#49c26d", "#f2f2f2", "#e8503c"].forEach((c, i) => b.kiste("licht", c, -0.013, 0.143, -0.105 + i * 0.03, 0.006, 0.012, 0.022, 0.003));
      for (let i = 0; i < 9; i++) { const z = -0.28 + i * 0.07; b.kiste("matt", "#e8e4d8", -0.014, -0.115, z, 0.014, 0.05, 0.05, 0.006); b.kiste(i % 3 === 1 ? "licht" : "matt", ["#4aa3ee", "#49c26d", "#5b6670"][i % 3], -0.0225, -0.1, z, 0.003, 0.01, 0.026); }
      [-0.272, 0.272].forEach(z => { [0.1, 0.03].forEach(y => knopf(b, -0.01, y, z, 0.02)); });
    });
    /* Rechter Flügel, zum Fahrer gedreht: Fahrplan, Türtasten, Funk */
    pult(() => {
      b.kiste("matt", "#3a444e", 0.03, 0, 0, 0.07, 0.36, 0.5, 0.035); b.kiste("matt", mische(OB, "#ffffff", 0.2), -0.006, 0, 0, 0.012, 0.33, 0.47, 0.02);
      b.kiste("matt", "#232a31", -0.014, 0.05, -0.03, 0.02, 0.21, 0.34, 0.012); b.bild(linieT(), -0.0252, 0.05, -0.03, 0.31, 0.18, -PI / 2, LEUCHT);
      [["#3fbf62", -0.16], ["#3fbf62", -0.08], ["#3fbf62", 0.0], ["#e8503c", 0.08]].forEach(([c, z]) => { b.zyl("metall", "#dfe4e8", [-0.01, -0.112, z], [-0.018, -0.112, z], 0.031, 0.031, 24); b.zyl("licht", c, [-0.014, -0.112, z], [-0.03, -0.112, z], 0.0235, 0.022, 22); });
      b.kiste("matt", "#2a3036", -0.02, 0.0, 0.195, 0.03, 0.2, 0.055, 0.012); b.rohr("matt", "#2a3036", [[-0.03, -0.09, 0.195], [-0.07, -0.16, 0.2], [-0.03, -0.2, 0.18], [-0.05, -0.24, 0.14]], 0.006, 20, 6); for (let i = 0; i < 5; i++) b.kiste("matt", "#9aa6b0", -0.0365, 0.05 + i * 0.009, 0.195, 0.003, 0.003, 0.035);
    }, 5.41, 1.19, z0 + 0.62, 0.5);
    /* Linker Flügel am Fenster: Feststellbremse, Taster, Becher */
    b.kiste("matt", OB, 5.0, 1.06, -1.14, 0.95, 0.1, 0.16, 0.035); b.kiste("matt", HELL, 4.95, 0.74, -1.16, 1.0, 0.56, 0.1, 0.03); b.zyl("metall", "#dfe4e8", [5.18, 1.1, -1.13], [5.15, 1.2, -1.12], 0.01, 0.009, 10); b.kugel("matt", "#e8503c", 5.145, 1.222, -1.118, 0.026, 0.03, 0.026, 16); b.kiste("matt", "#f0c53a", 5.18, 1.113, -1.13, 0.09, 0.006, 0.09, 0.003);
    b.zyl("glatt", "#fdfbf4", [5.38, 1.1, -1.12], [5.38, 1.22, -1.12], 0.034, 0.043, 22); b.zyl("matt", "#3f9f5a", [5.38, 1.135, -1.12], [5.38, 1.185, -1.12], 0.0375, 0.0412, 22, true); b.zyl("matt", "#5a3d2c", [5.38, 1.22, -1.12], [5.38, 1.228, -1.12], 0.045, 0.043, 22);
    /* Kasse und Billettdrucker rechts vom Fahrer */
    b.bei(5.12, 1.12, 0.27, 0, 0.75, 0, 1, () => { b.kiste("matt", "#3a444e", 0.05, -0.2, 0, 0.3, 0.5, 0.34, 0.04); b.bei(-0.02, 0.1, 0, 0, 0, -0.5, 1, () => { b.kiste("matt", mische(OB, "#ffffff", 0.2), 0, 0, 0, 0.07, 0.26, 0.28, 0.03); b.bild(billettT(), -0.0365, 0.025, -0.035, 0.15, 0.19, -PI / 2, LEUCHT); b.kiste("matt", "#232a31", -0.034, 0.03, 0.095, 0.01, 0.012, 0.07, 0.003); b.flaeche("matt", "#fffdf4", (u, w) => [-0.04 - 0.05 * w * w, 0.03 - 0.055 * w, 0.068 + 0.054 * u], 1, 6); b.kiste("metall", "#cfd5da", -0.04, -0.105, 0, 0.05, 0.012, 0.2, 0.005); }); });
    /* Lenksäule, Hebel */
    const L = a.lenk.ort; b.schlauch("matt", "#3a444e", [[L[0] + 0.02, L[1] - 0.03, z0], [L[0] + 0.1, L[1] - 0.16, z0], [L[0] + 0.16, 0.75, z0]], [0.05, 0.065, 0.085], 14, 16); [[-1, 0.03], [1, 0.01]].forEach(([s, y]) => b.schlauch("matt", "#2f373f", [[L[0] + 0.05, L[1] - 0.05, z0 + s * 0.045], [L[0] + 0.07, L[1] + 0.0 + y, z0 + s * 0.13], [L[0] + 0.08, L[1] + 0.03 + y, z0 + s * 0.215]], [0.01, 0.0095, 0.0125], 12, 9));
    ente(b, 5.7, 1.14, 0.55, 1.5);
    /* Innenspiegel, Sonnenrollo, Säulenverkleidung */
    b.zyl("matt", "#e9e0c6", [5.72, 2.46, -1.05], [5.72, 2.46, 0.1], 0.03, 0.03, 14); b.flaeche("matt", "#efe7d0", (u, w) => [5.735 + 0.02 * w, 2.46 - 0.12 * w, -1.03 + 1.11 * u], 6, 2); b.rohr("matt", "#c8503c", [[5.75, 2.34, -0.48], [5.75, 2.3, -0.475], [5.75, 2.27, -0.48]], 0.004, 5, 5);
  };
  /* Innenspiegel als eigene Gruppe: im Hochformat rückt er näher zum Fahrer, damit er immer zu sehen ist */
  /* Aussenspiegel links und rechts eines Fahrzeugs: der rechte ist der gespiegelte linke */
  AV.aussenspiegel = f => { const a = f.sp && f.sp.aussen; if (!a) return []; const m = p => [p[0], p[1], -p[2]], o = { ...a, gr: a.g, an: f.g, fov: a.fov || (a.hoch ? 32 : 17) }; return a.g ? [o] : [o, { ...o, p: m(a.p), dreh: -a.dreh, von: m(a.von), nach: m(a.nach) }]; };
  AV.innenspiegel = (art, ort, dreh) => {
    const b = new Bau(2), xs = 0, ys = 0, zs = 0;
    if (art === "auto") {
b.rohr("matt", "#f4f1e6", [[xs + 0.02, ys + 0.03, 0.0], [xs + 0.018, ys - 0.04, 0.004], [xs + 0.02, ys - 0.085, 0.002]], 0.0012, 8, 4); b.bei(xs + 0.02, ys - 0.132, 0.002, 0, PI / 2 + 0.5, 0, 1, () => { b.platte("matt", "#3f9f5a", [[-0.006, -0.05], [0.006, -0.05], [0.006, -0.036], [0.034, -0.036], [0.014, -0.012], [0.026, -0.012], [0.009, 0.012], [0.018, 0.012], [0, 0.044], [-0.018, 0.012], [-0.009, 0.012], [-0.026, -0.012], [-0.014, -0.012], [-0.034, -0.036], [-0.006, -0.036]], 0, 0.004); });
b.bei(xs, ys, 0, 0, dreh, 0, 1, () => { b.gitter("matt", "#4a545e", [[-0.004, 0.96], [-0.0065, 1.03], [0.004, 1.07], [0.022, 0.95], [0.034, 0.5], [0.036, 0.01]].map(([x, k]) => Array.from({ length: 49 }, (_, j) => { const u = (j / 48) * PI * 2, C = Math.cos(u), Z = Math.sin(u); return [x, Math.sign(Z) * Math.abs(Z) ** 0.42 * 0.037 * (k > 0.9 ? 1 + (k - 1) * 2.4 : k), Math.sign(C) * Math.abs(C) ** 0.3 * 0.138 * (k > 0.9 ? 1 + (k - 1) * 0.7 : k)]; })), null, true); b.kiste("matt", "#2a3036", -0.002, -0.045, 0, 0.012, 0.01, 0.022, 0.004); }); b.schlauch("matt", "#4a545e", [[xs + 0.03, ys + 0.01, 0], [xs + 0.045, ys + 0.06, 0], [xs + 0.03, 0.135, 0]], [0.011, 0.01, 0.018], 10, 10);
    } else {
b.bei(xs, ys, zs, 0, dreh, 0, 1, () => b.gitter("matt", "#4a545e", [[-0.004, 0.96], [-0.007, 1.03], [0.004, 1.07], [0.026, 0.95], [0.04, 0.5], [0.042, 0.01]].map(([x, k]) => Array.from({ length: 49 }, (_, j) => { const u = (j / 48) * PI * 2, C = Math.cos(u), Z = Math.sin(u); return [x, Math.sign(Z) * Math.abs(Z) ** 0.42 * 0.062 * (k > 0.9 ? 1 + (k - 1) * 2.2 : k), Math.sign(C) * Math.abs(C) ** 0.3 * 0.225 * (k > 0.9 ? 1 + (k - 1) * 0.7 : k)]; })), null, true)); b.schlauch("matt", "#4a545e", [[xs + 0.03, ys + 0.03, zs], [xs + 0.08, ys + 0.18, zs], [xs + 0.06, 0.7, zs]], [0.013, 0.012, 0.016], 10, 8);
    }
    const g = new T.Group(), m = b.fertig(false); m.traverse(o => (o.castShadow = false)); g.add(m); g.position.set(...ort); g.userData.bewegt = 1; g.userData.ort = ort; g.userData.halter = new T.Group(); g.userData.halter.rotation.y = dreh; g.add(g.userData.halter); return g;
  };
  AV.lenkradMitHaenden = lenkrad;
  AV.cockpitTeile = { uhr, zifferblatt, karteT, knopf, ente, lueftung, einmal, LEUCHT, rund, mische };
})();
