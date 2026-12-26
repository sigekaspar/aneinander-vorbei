/* Musterszene «Aneinander vorbei» – Baukasten für detaillierte 3D-Modelle.
   Masse in Metern, vorne = +x, oben = +y, rechts = +z.
   Alle Teile eines Modells werden pro Material zu EINER Form verschmolzen (wenige Zeichenaufrufe, gut fürs Handy).
   q = Genauigkeit: 2 nah, 1 mittel, 0 fern. */
(function () {
  const T = THREE,
    AV = window.AV;
  /* ---------- Hilfen ---------- */
  AV.klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  AV.weich = (a, b, x) => {
    const t = AV.klemm((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  AV.misch = (a, b, t) => a + (b - a) * t;
  AV.zufall = seed => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const hash = (x, y) => {
    let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  AV.rausch = (x, y) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = x - i,
      v = y - j,
      a = u * u * (3 - 2 * u),
      b = v * v * (3 - 2 * v);
    return AV.misch(AV.misch(hash(i, j), hash(i + 1, j), a), AV.misch(hash(i, j + 1), hash(i + 1, j + 1), a), b);
  };
  AV.fbm = (x, y, n = 4) => {
    let s = 0,
      a = 0.5;
    for (let i = 0; i < n; i++, a *= 0.5) {
      s += a * AV.rausch(x, y);
      x = x * 2.03 + 17.1;
      y = y * 2.03 + 9.2;
    }
    return s;
  };
  /* Linienzug, an den Knicken leicht geglättet */
  AV.linie = (pts, gl = 0.06) => {
    const p = [...pts].sort((a, b) => a[0] - b[0]),
      f = x => {
        if (x <= p[0][0]) return p[0][1];
        for (let i = 1; i < p.length; i++)
          if (x <= p[i][0]) return AV.misch(p[i - 1][1], p[i][1], (x - p[i - 1][0]) / (p[i][0] - p[i - 1][0]));
        return p[p.length - 1][1];
      };
    return x => (f(x - gl) + f(x - gl / 2) + f(x) + f(x + gl / 2) + f(x + gl)) / 5;
  };

  /* ---------- Texturen (alle selbst gezeichnet, keine Bilddateien) ---------- */
  AV.leinwand = (w, h, malen, wiederholen = false) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    malen(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    if (wiederholen) t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  };
  const korn = (x, w, h, n, a, r = AV.zufall(5), g = 1) => {
    for (let i = 0; i < n; i++) {
      const v = r() < 0.5 ? 0 : 255;
      x.fillStyle = `rgba(${v},${v},${v},${a * r()})`;
      const s = g * (1 + r() * 2);
      x.fillRect(r() * w, r() * h, s, s);
    }
  };
  const voll = (x, w, h, f) => {
    x.fillStyle = f;
    x.fillRect(0, 0, w, h);
  };
  /* Oberflächen als Tuschezeichnung: weisser Grund, dünne Linien. Die Farbe kommt aus den Punkten. */
  const tinte = (x, a = 0.5, b = 2) => { x.strokeStyle = `rgba(30,30,36,${a})`; x.fillStyle = x.strokeStyle; x.lineWidth = b; x.lineCap = "round"; x.lineJoin = "round"; };
  const krumm = (x, r, X, Y, A, B, z = 1.6) => { x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo((X + A) / 2 + (r() - 0.5) * z * 2, (Y + B) / 2 + (r() - 0.5) * z * 2, A, B); x.stroke(); };
  const TEX = {
    asphalt: [5, (x, w, h) => { voll(x, w, h, "#fff"); const r = AV.zufall(5); tinte(x, 0.2, 1.6); for (let i = 0; i < 60; i++) { const X = 8 + r() * (w - 20), Y = 8 + r() * (h - 16); if (i % 3) { x.beginPath(); x.arc(X, Y, 0.9, 0, 7); x.fill(); } else krumm(x, r, X, Y, X + 4 + r() * 6, Y + (r() - 0.5) * 3); } }],
    putz: [3.4, (x, w, h) => { voll(x, w, h, "#fff"); const r = AV.zufall(6); tinte(x, 0.22, 1.5); for (let i = 0; i < 16; i++) { const X = 14 + r() * (w - 40), Y = 10 + r() * (h - 20); krumm(x, r, X, Y, X + 6 + r() * 9, Y + r() * 2, 3); if (i % 2) krumm(x, r, X + 3, Y + 5, X + 12, Y + 5, 2); } }],
    ziegel: [1.6, (x, w, h) => {
      voll(x, w, h, "#fff"); const r = AV.zufall(3), n = 6, m = 5, b = w / n, H = h / m;
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const X = i * b, Y = j * H, l = r(); if (l < 0.34) { x.fillStyle = `rgba(60,20,20,${0.05 + l * 0.35})`; x.fillRect(X, Y, b, H); } tinte(x, 0.62, 2.6); x.beginPath(); x.moveTo(X, Y); x.lineTo(X, Y + H * 0.62); x.quadraticCurveTo(X + b / 2, Y + H * 1.24, X + b, Y + H * 0.62); x.stroke(); if (l > 0.7) { tinte(x, 0.3, 1.6); krumm(x, r, X + b * 0.35, Y + H * 0.25, X + b * 0.35, Y + H * 0.6); } }
    }],
    holz: [1.6, (x, w, h) => {
      voll(x, w, h, "#fff"); const r = AV.zufall(8);
      for (let i = 0; i < 6; i++) { const Y = (i * h) / 6; x.fillStyle = `rgba(70,40,10,${r() * 0.14})`; x.fillRect(0, Y, w, h / 6); tinte(x, 0.6, 2.4); x.beginPath(); x.moveTo(0, Y + 1); x.lineTo(w, Y + 1); x.stroke(); tinte(x, 0.28, 1.5); for (let k = 0; k < 4; k++) { const X = r() * w * 0.6, y = Y + 9 + r() * (h / 6 - 16); krumm(x, r, X, y, X + 30 + r() * 70, y, 3); } if (i % 2) { x.beginPath(); x.ellipse(40 + r() * 170, Y + 22, 7, 4, 0, 0, 7); x.stroke(); } }
    }],
    stein: [2.4, (x, w, h) => {
      voll(x, w, h, "#fff"); const r = AV.zufall(11), H = h / 5, b = w / 3;
      for (let j = 0; j < 5; j++) for (let i = -1; i < 4; i++) { const X = i * b + (j % 2) * b * 0.5, v = r(); x.fillStyle = `rgba(50,46,40,${v * 0.16})`; x.fillRect(X, j * H, b, H); tinte(x, 0.55, 2.4); x.beginPath(); if (x.roundRect) x.roundRect(X + 2, j * H + 2, b - 4, H - 4, 8); else x.rect(X + 2, j * H + 2, b - 4, H - 4); x.stroke(); if (v > 0.55) { tinte(x, 0.3, 1.6); krumm(x, r, X + b * 0.3, j * H + H * 0.6, X + b * 0.55, j * H + H * 0.5); } }
    }],
    pflaster: [2, (x, w, h) => {
      voll(x, w, h, "#fff"); const r = AV.zufall(4), n = 4, b = w / n;
      for (let j = 0; j < n; j++) for (let i = -1; i <= n; i++) { const X = i * b + (j % 2) * b * 0.5; x.fillStyle = `rgba(70,60,40,${r() * 0.1})`; x.fillRect(X, j * b, b, b); tinte(x, 0.36, 1.8); x.strokeRect(X + 1, j * b + 1, b - 2, b - 2); }
    }],
    gras: [7, (x, w, h) => {
      voll(x, w, h, "#fff"); const r = AV.zufall(9);
      for (let i = 0; i < 26; i++) { const X = 14 + r() * (w - 30), Y = 14 + r() * (h - 24); x.strokeStyle = "rgba(40,110,50,.5)"; x.lineWidth = 2; x.lineCap = "round"; x.beginPath(); x.moveTo(X - 5, Y); x.lineTo(X - 3, Y - 8); x.lineTo(X, Y); x.lineTo(X + 3, Y - 10); x.lineTo(X + 5, Y); x.stroke(); }
    }]
  };
  /* ---------- Materialien: Farbe steckt in den Punkten, darum reichen wenige ---------- */
  const M = (AV.M = {}), stift = AV.farbstift;
  M.lack = stift({}, 1, { wasch: 0.62 });
  M.matt = stift({}, 0, { wasch: 0.55 });
  M.metall = stift({}, 2, { wasch: 0.6 });
  M.rad = stift({}, 0, { wasch: 0.72 });
  M.krone = stift({ flatShading: false }, 0, { wasch: 0.42, tusche: 0.8, nah: 1 });
  M.kroneFest = stift({}, 0, { wasch: 0.42, tusche: 0.8 }); /* ohne Ausblenden vor der Kamera: verdeckte Punkte fallen früher weg */
  M.laub = stift({}, 0, { wasch: 0.45, tusche: 0.75 });
  M.halm = stift({}, 0, { wasch: 0.8, tusche: 0 });
  M.fern = stift({}, 0, { wasch: 0.36, tusche: 0.9 });
  M.glas = stift({ transparent: true, opacity: 0.16, depthWrite: false }, 3);
  M.glasD = stift({ transparent: true, opacity: 0.62, depthWrite: false }, 3);
  M.licht = stift({}, 4);
  M.raum = stift({}, 8, { tusche: 0.5 });
  /* Lack, Metall, Gummi, Stoff … teilen sich EIN Material; die Art steht in den Punkten. Das spart die meisten Zeichenaufrufe */
  M.misch = stift({}, 10);
  AV.ARTEN = { lack: [1, 0.62, 1], matt: [0, 0.55, 1], metall: [2, 0.6, 1], rad: [0, 0.72, 1], laub: [0, 0.45, 0.75], halm: [0, 0.8, 0], fern: [0, 0.36, 0.9], licht: [4, 0.5, 1], raum: [8, 0.5, 0.5], haut: [11, 0.9, 0.9], glatt: [11, 1, 0.55] };
  M.haut = M.glatt = M.misch;
  Object.keys(TEX).forEach(k => {
    const t = AV.leinwand(256, 256, TEX[k][1], true);
    M[k] = stift({ map: t }, k === "asphalt" || k === "pflaster" ? 5 : 0, { wasch: { asphalt: 0.62, pflaster: 0.5, gras: 0.36, ziegel: 0.5 }[k] || 0.5, tusche: k === "asphalt" ? 0.55 : k === "gras" ? 0.6 : 0.9, stoff: { asphalt: 1, gras: 2, ziegel: 3, putz: 4 }[k] || 5 });
    M[k].userData.m = TEX[k][0];
  });
  /* Bilder (Schilder, Anzeigen): emissive heisst, dass sie von selbst leuchten */
  AV.bildMat = (tex, o = {}) => stift({ map: tex, vertexColors: false, transparent: !!o.transparent, depthWrite: o.depthWrite !== false, polygonOffset: !!o.polygonOffset, polygonOffsetFactor: o.polygonOffsetFactor || 0 }, 9, { leucht: o.emissive ? 0.92 : 0, tusche: 0.8 });

  /* ---------- Baukasten ---------- */
  const v = new T.Vector3(),
    nM = new T.Matrix3(),
    F = new T.Color();
  /* Vorlage eines Quaders mit runden Kanten: Richtung, Seite und Dreiecke */
  const kante = {}, runde = s => { const n = 2 * s + 1, g = new T.BoxGeometry(1, 1, 1, n, n, n), P = g.attributes.position.array, d = new Float64Array(P.length), S = new Float64Array(P.length); for (let i = 0; i < P.length; i += 3) { const a = []; for (let k = 0; k < 3; k++) { const j = Math.round((P[i + k] + 0.5) * n); a[k] = j <= s ? -(1 - j / s) : (j - s - 1) / s; S[i + k] = j <= s ? -1 : 1; } v.set(a[0], a[1], a[2]).normalize(); d[i] = v.x; d[i + 1] = v.y; d[i + 2] = v.z; } return { d, s: S, n: new Float32Array(d), i: g.index.array }; };
  class Bau {
    constructor(q = 2) {
      this.q = q;
      this.t = {};
      this.m = new T.Matrix4();
      this.kn = 0;
      this.extra = [];
    }
    s(n) {
      return Math.max(4, Math.round(n * [0.35, 0.6, 1][this.q]));
    }
    /* Teile in verschobenem/gedrehtem Rahmen bauen */
    bei(x, y, z, rx, ry, rz, sc, fn) {
      const alt = this.m;
      const s = Array.isArray(sc) ? new T.Vector3(...sc) : new T.Vector3(sc, sc, sc);
      this.m = alt.clone().multiply(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), s));
      fn();
      this.m = alt;
    }
    beide(fn) {
      fn(1);
      fn(-1);
    }
    roh(geo, mat, col, eigenUV = false) {
      /* Läuft beim Aufbau zehntausendfach: darum direkt auf den Zahlenreihen statt über Vektoren */
      const z = this.t[mat] || (this.t[mat] = { p: [], n: [], c: [], u: [], i: [], k: [] }), PA = geo.attributes.position, P = PA.array, N = geo.attributes.normal.array, U = geo.attributes.uv && geo.attributes.uv.array, off = z.p.length / 3, spiegel = this.m.determinant() < 0, mm = M[mat].userData.m || 1, bild = !!M[mat].map, m = this.m.elements, nz = PA.count;
      nM.getNormalMatrix(this.m); const e = nM.elements, fkt = typeof col === "function", zp = z.p, zn = z.n, zc = z.c, zk = z.k, zi = z.i, gel = this.gelenk, kn = this.kn;
      if (!fkt) F.set(col); let r = F.r, g = F.g, b = F.b;
      for (let i = 0, j = 0; i < nz; i++, j += 3) {
        const x = P[j], y = P[j + 1], w = P[j + 2], X = m[0] * x + m[4] * y + m[8] * w + m[12], Y = m[1] * x + m[5] * y + m[9] * w + m[13], Z = m[2] * x + m[6] * y + m[10] * w + m[14];
        zp.push(X, Y, Z);
        const a = N[j], c = N[j + 1], d = N[j + 2]; let A = e[0] * a + e[3] * c + e[6] * d, C = e[1] * a + e[4] * c + e[7] * d, D = e[2] * a + e[5] * c + e[8] * d; const l = 1 / (Math.sqrt(A * A + C * C + D * D) || 1); A *= l; C *= l; D *= l;
        zn.push(A, C, D);
        if (fkt) { F.set(col(X, Y, Z, i)); r = F.r; g = F.g; b = F.b; }
        zc.push(r, g, b);
        if (bild) { if (eigenUV && U) z.u.push(U[i * 2] / mm, U[i * 2 + 1] / mm); else { const ax = Math.abs(A), ay = Math.abs(C), az = Math.abs(D); if (ay >= ax && ay >= az) z.u.push(X / mm, Z / mm); else if (ax > az) z.u.push(Z / mm, Y / mm); else z.u.push(X / mm, Y / mm); } }
        zk.push(gel ? gel.call(this, X, Y, Z) : kn);
      }
      const I = geo.index && geo.index.array, n = I ? I.length : nz;
      for (let i = 0; i < n; i += 3) { const a = off + (I ? I[i] : i), c = off + (I ? I[i + 1] : i + 1), d = off + (I ? I[i + 2] : i + 2); spiegel ? zi.push(a, d, c) : zi.push(a, c, d); }
    }
    /* Quader, mit r abgerundet */
    kiste(mat, col, x, y, z, l, h, w, r = 0) {
      let g;
      r = Math.min(r, l / 2.02, h / 2.02, w / 2.02);
      if (r <= (this.grob || 0) || this.q === 0) g = new T.BoxGeometry(l, h, w);
      else {
        const s = this.q === 2 && r > 0.03 ? 2 : 1, V = kante[s] || (kante[s] = runde(s)), H = [l / 2 - r, h / 2 - r, w / 2 - r], n = V.d.length, P = new Float32Array(n), O = [x, y, z];
        for (let i = 0; i < n; i++) P[i] = Math.fround(V.s[i] * H[i % 3] + V.d[i] * r) + O[i % 3];
        return this.roh({ attributes: { position: { array: P, count: n / 3 }, normal: { array: V.n } }, index: { array: V.i } }, mat, col);
      }
      g.translate(x, y, z);
      this.roh(g, mat, col);
    }
    /* Zylinder/Kegel zwischen zwei Punkten */
    zyl(mat, col, a, b, r1, r2 = r1, seg = 12, offen = false) {
      const A = new T.Vector3(...a), D = new T.Vector3(...b).sub(A), L = D.length(),
        g = new T.CylinderGeometry(r2, r1, L, seg <= 4 ? seg : this.s(seg), 1, offen);
      g.translate(0, L / 2, 0);
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), D.normalize()));
      g.translate(...a);
      this.roh(g, mat, col);
    }
    kugel(mat, col, x, y, z, rx, ry = rx, rz = rx, seg = 16) {
      const g = new T.SphereGeometry(1, this.s(seg), Math.max(4, this.s(seg * 0.7)));
      g.scale(rx, ry, rz);
      g.translate(x, y, z);
      this.roh(g, mat, col);
    }
    /* Ring um die Querachse (Räder, Lenkrad): Bogen in Radiant, ab = Startwinkel */
    ring(mat, col, x, y, z, R, r, bogen = Math.PI * 2, ab = 0, seg = 32, rs = 8) {
      const g = new T.TorusGeometry(R, r, Math.max(4, this.s(rs)), Math.max(8, this.s(seg)), bogen);
      g.rotateZ(ab);
      g.translate(x, y, z);
      this.roh(g, mat, col);
    }
    rohr(mat, col, pts, r, seg = 16, rs = 7) {
      const k = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), false, "centripetal");
      this.roh(new T.TubeGeometry(k, this.s(seg), r, Math.max(3, this.s(rs)), false), mat, col);
    }
    /* Punktgitter P[i][j] = [x,y,z] als glatte Fläche */
    gitter(mat, col, P, uv, naht) {
      const g = new T.BufferGeometry(), p = [], u = [], ix = [], n = P[0].length;
      P.forEach((z, i) => z.forEach((q, j) => {
        p.push(q[0], q[1], q[2]);
        if (uv) u.push(...uv(i, j, q));
      }));
      for (let i = 0; i < P.length - 1; i++)
        for (let j = 0; j < n - 1; j++) {
          const a = i * n + j, b = a + n;
          ix.push(a, b, a + 1, b, b + 1, a + 1);
        }
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      if (uv) g.setAttribute("uv", new T.Float32BufferAttribute(u, 2));
      g.setIndex(ix);
      g.computeVertexNormals();
      /* rundum geschlossen: an der Naht die Richtungen mitteln, sonst entsteht dort eine Linie */
      if (naht) { const N = g.attributes.normal; for (let i = 0; i < P.length; i++) { const a = i * n, c = a + n - 1; v.set(N.getX(a) + N.getX(c), N.getY(a) + N.getY(c), N.getZ(a) + N.getZ(c)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(c, v.x, v.y, v.z); } }
      this.roh(g, mat, col, !!uv);
    }
    flaeche(mat, col, fn, nu = 1, nv = 1, uv) {
      const P = [];
      for (let i = 0; i <= nu; i++) {
        P.push([]);
        for (let j = 0; j <= nv; j++) P[i].push(fn(i / nu, j / nv));
      }
      this.gitter(mat, col, P, uv);
    }
    viereck(mat, col, a, b, c, d) {
      this.gitter(mat, col, [[a, d], [b, c]]);
    }
    /* Hülle aus runden Querschnitten. achse x: [x, y, z, ry, rz]; achse y: [y, x, z, rx, rz]; e = Eckigkeit (2 rund, 4 kastig) */
    huelle(mat, col, sch, achse = "x", e = 2, seg = 16, zu = true) {
      const n = this.s(seg), P = [];
      const pt = (c, a, f = 1) => {
        const C = Math.cos(a), S = Math.sin(a), k = 2 / e,
          p = Math.sign(S) * Math.abs(S) ** k * c[3] * f, r = Math.sign(C) * Math.abs(C) ** k * c[4] * f;
        return achse === "x" ? [c[0], c[1] + p, c[2] + r] : [c[1] + p, c[0], c[2] + r];
      };
      const reihe = (c, f) => Array.from({ length: n + 1 }, (_, j) => pt(c, (j / n) * Math.PI * 2, f));
      if (zu) P.push(reihe(sch[0], 0.001));
      sch.forEach(c => P.push(reihe(c, 1)));
      if (zu) P.push(reihe(sch[sch.length - 1], 0.001));
      this.gitter(mat, col, P);
    }
    /* Umriss (x,y) mit Dicke in z */
    platte(mat, col, pts, z, dicke, fase = 0) {
      const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))),
        g = new T.ExtrudeGeometry(s, { depth: dicke, bevelEnabled: fase > 0 && this.q > 0, bevelSize: fase, bevelThickness: fase, bevelSegments: 2 });
      g.translate(0, 0, z - dicke / 2);
      this.roh(g, mat, col);
    }
    bild(tex, x, y, z, w, h, ry = 0, o) {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), AV.bildMat(tex, o));
      if (this.q === 0 || (this.q === 1 && this.fahrzeug && Math.max(w, h) < 0.3)) return m; /* von weitem nicht zu sehen */
      m.applyMatrix4(this.m.clone().multiply(new T.Matrix4().makeRotationY(ry).setPosition(x, y, z)));
      this.extra.push(m);
      return m;
    }
    /* Grosse Szenen in Streifen teilen, damit nur gezeichnet wird, was im Bild ist */
    zellen(breite) {
      const g = new T.Group(), alt = this.t, faecher = {};
      Object.keys(alt).forEach(k => {
        const z = alt[k], neu = {}, u = !!M[k].map;
        for (let i = 0; i < z.i.length; i += 3) {
          const c = Math.floor((z.p[z.i[i] * 3] + z.p[z.i[i + 1] * 3] + z.p[z.i[i + 2] * 3]) / 3 / breite) + (AV.zStreif ? "_" + Math.floor(z.p[z.i[i] * 3 + 2] / AV.zStreif) : ""), n = neu[c] || (neu[c] = { t: { p: [], n: [], c: [], u: [], i: [], k: [] }, m: new Map() });
          for (let j = 0; j < 3; j++) {
            const e = z.i[i + j]; let w = n.m.get(e);
            if (w === undefined) { w = n.t.p.length / 3; n.m.set(e, w); for (let a = 0; a < 3; a++) { n.t.p.push(z.p[e * 3 + a]); n.t.n.push(z.n[e * 3 + a]); n.t.c.push(z.c[e * 3 + a]); } if (u) n.t.u.push(z.u[e * 2], z.u[e * 2 + 1]); }
            n.t.i.push(w);
          }
        }
        Object.keys(neu).forEach(c => ((faecher[c] = faecher[c] || {})[k] = neu[c].t));
      });
      const ex = this.extra; this.extra = [];
      Object.values(faecher).forEach(t => { this.t = t; g.add(this.fertig()); });
      ex.forEach(m => g.add(m));
      return g;
    }
    geo(mat, haut = false) {
      const z = this.t[mat], g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(z.p, 3));
      /* Richtungen und Farben schmal ablegen: braucht ein Drittel weniger Speicher auf der Grafikkarte */
      const nP = z.p.length / 3, nn = new Int8Array(nP * 4), cc = new Uint16Array(nP * 4);
      for (let i = 0; i < nP; i++) { for (let k = 0; k < 3; k++) { nn[i * 4 + k] = Math.round(z.n[i * 3 + k] * 127); cc[i * 4 + k] = Math.min(65535, Math.max(0, Math.round(z.c[i * 3 + k] * 65535))); } cc[i * 4 + 3] = 65535; }
      g.setAttribute("normal", new T.BufferAttribute(nn, 4, true));
      g.setAttribute("color", new T.BufferAttribute(cc, 4, true));
      if (M[mat].map) g.setAttribute("uv", new T.Float32BufferAttribute(z.u, 2));
      if (haut) {
        const s = [], w = [];
        z.k.forEach(k => { const [a, c, g] = AV.gelenkTeile(k); s.push(a, c, 0, 0); w.push(1 - g, g, 0, 0); });
        g.setAttribute("skinIndex", new T.Uint16BufferAttribute(s, 4));
        g.setAttribute("skinWeight", new T.Float32BufferAttribute(w, 4));
      }
      g.setIndex(z.i);
      return g;
    }
    /* Alle Teile ohne Bild in eine Form giessen */
    giessen(haut = false) {
      const da = Object.keys(this.t).filter(k => AV.ARTEN[k]); if (!da.length) return null;
      let nv = 0, ni = 0; da.forEach(k => { nv += this.t[k].p.length / 3; ni += this.t[k].i.length; });
      const P = new Float32Array(nv * 3), nn = new Int8Array(nv * 4), cc = new Uint16Array(nv * 4), art = new Uint8Array(nv * 4), ix = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), si = haut && new Uint16Array(nv * 4), sw = haut && new Float32Array(nv * 4); let o = 0, q = 0;
      da.forEach(k => {
        const z = this.t[k], a = AV.ARTEN[k], n = z.p.length / 3, A = Math.round((a[0] / 16) * 255), B = Math.round(a[1] * 255), C = Math.round(a[2] * 255); P.set(z.p, o * 3);
        for (let i = 0, j = o * 4; i < n; i++, j += 4) {
          for (let e = 0; e < 3; e++) { nn[j + e] = Math.round(z.n[i * 3 + e] * 127); cc[j + e] = Math.min(65535, Math.max(0, Math.round(z.c[i * 3 + e] * 65535))); }
          cc[j + 3] = 65535; art[j] = A; art[j + 1] = B; art[j + 2] = C; art[j + 3] = haut ? 178 : 255;
          if (haut) { const [e, c, g] = AV.gelenkTeile(z.k[i]); si[j] = e; si[j + 1] = c; sw[j] = 1 - g; sw[j + 1] = g; }
        }
        for (let i = 0; i < z.i.length; i++) ix[q++] = z.i[i] + o; o += n;
      });
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(P, 3)); g.setAttribute("normal", new T.BufferAttribute(nn, 4, true)); g.setAttribute("color", new T.BufferAttribute(cc, 4, true));
      if (haut) { g.setAttribute("skinIndex", new T.BufferAttribute(si, 4)); g.setAttribute("skinWeight", new T.BufferAttribute(sw, 4)); }
      g.setIndex(new T.BufferAttribute(ix, 1)); g.setAttribute("art", new T.BufferAttribute(art, 4, true)); return g;
    }
    fertig(schatten = true) {
      const g = new T.Group(), eins = this.giessen();
      if (eins) { const m = new T.Mesh(eins, M.misch); m.castShadow = schatten; g.add(m); }
      Object.keys(this.t).filter(k => !AV.ARTEN[k]).forEach(k => {
        const m = new T.Mesh(this.geo(k), M[k]), klar = k.startsWith("glas");
        m.castShadow = schatten && !klar && k !== "licht" && k !== "raum";
        m.receiveShadow = !klar && k !== "licht";
        if (klar) m.renderOrder = 5;
        g.add(m);
      });
      this.extra.forEach(m => g.add(m));
      this.t = {};
      return g;
    }
  }
  AV.Bau = Bau;
  /* Was sich gegeneinander nicht bewegt, wird zu einem Stück verschmolzen (gleiches Material = ein Zeichenaufruf) */
  const eins = (l, inv, mat = l[0].material) => {
      const nv = l.reduce((s, m) => s + m.geometry.attributes.position.count, 0), g = new T.BufferGeometry(), ix = [], mm = new T.Matrix4(), n3 = new T.Matrix3(); let off = 0;
      const neu = {}; Object.keys(l[0].geometry.attributes).forEach(k => { const a = l[0].geometry.attributes[k]; neu[k] = new T.BufferAttribute(new a.array.constructor(nv * a.itemSize), a.itemSize, a.normalized); });
      l.forEach(m => { const G = m.geometry, A = G.attributes, n = A.position.count, I = G.index; mm.multiplyMatrices(inv, m.matrixWorld); n3.getNormalMatrix(mm); const sp = mm.determinant() < 0;
        Object.keys(neu).forEach(k => neu[k].array.set(A[k].array, off * neu[k].itemSize));
        for (let i = 0; i < n; i++) { v.fromBufferAttribute(A.position, i).applyMatrix4(mm); neu.position.setXYZ(off + i, v.x, v.y, v.z); v.fromBufferAttribute(A.normal, i).applyMatrix3(n3).normalize(); neu.normal.setXYZ(off + i, v.x, v.y, v.z); }
        for (let i = 0; i < I.count; i += 3) sp ? ix.push(I.getX(i) + off, I.getX(i + 2) + off, I.getX(i + 1) + off) : ix.push(I.getX(i) + off, I.getX(i + 1) + off, I.getX(i + 2) + off);
        off += n; m.parent.remove(m); });
      Object.keys(neu).forEach(k => g.setAttribute(k, neu[k])); g.setIndex(ix);
      const m = new T.Mesh(g, mat); m.castShadow = l[0].castShadow; m.renderOrder = l[0].renderOrder; return m;
  };
  AV.giesse = wurzel => {
    wurzel.updateMatrixWorld(true);
    const inv = wurzel.matrixWorld.clone().invert(), f = new Map();
    const geh = o => { [...o.children].forEach(c => { if (c.isLOD) return c.levels.forEach(l => AV.giesse(l.object)); if (c.isMesh && !c.isSkinnedMesh && !c.isInstancedMesh && !c.children.length && (c.material === M.misch || c.material === M.glas || c.material === M.glasD)) { const k = c.material.uuid; f.has(k) || f.set(k, []); f.get(k).push(c); } else geh(c); }); };
    geh(wurzel);
    f.forEach(l => l.length > 1 && wurzel.add(eins(l, inv)));
    return wurzel;
  };
  /* Alle ruhenden Teile der Welt in Streifen bündeln; Schilder und Plakate kommen auf ein gemeinsames Bild */
  AV.buendeln = (wurzel, bewegt, breite = 32) => {
    wurzel.updateMatrixWorld(true);
    const inv = wurzel.matrixWorld.clone().invert(), f = new Map(), k = new T.Vector3(), tafeln = [];
    const geh = o => { if (bewegt.has(o) || o.userData.bewegt || o.isLOD) return; [...o.children].forEach(geh); if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.children.length || !o.geometry.index || !o.material.defines) return; const m = o.material, art = m.defines.ART; if (art === 7 || m.defines.NAHWEG) return;
      if (art === 9) { if (!m.transparent && !m.polygonOffset && +m.defines.LEUCHT === 0) tafeln.push(o); return; }
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius > 60) return;
      k.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld); const s = [m.uuid, o.castShadow, o.renderOrder, Math.floor(k.x / breite), AV.zStreif ? Math.floor(k.z / AV.zStreif) : k.z < -8 ? 0 : k.z < 9 ? 1 : 2, Object.entries(o.geometry.attributes).map(([n, a]) => n + a.itemSize)].join(); f.has(s) || f.set(s, []); f.get(s).push(o); };
    geh(wurzel);
    f.forEach(l => l.length > 1 && wurzel.add(eins(l, inv)));
    if (tafeln.length > 1) {
      const bilder = [...new Set(tafeln.map(o => o.material.map))].sort((a, b) => b.image.height - a.image.height), B = 2048, R = 6, ort = new Map(); let x = 0, y = 0, h = 0;
      bilder.forEach(t => { const w = t.image.width + 2 * R, H = t.image.height + 2 * R; if (x + w > B) { x = 0; y += h; h = 0; } ort.set(t, [x + R, y + R, t.image.width, t.image.height]); x += w; h = Math.max(h, H); });
      const H = T.MathUtils.ceilPowerOfTwo(y + h);
      if (H <= 4096) {
        const tex = AV.leinwand(B, H, c => ort.forEach(([X, Y, w, q], t) => { c.drawImage(t.image, X - R, Y - R, w + 2 * R, q + 2 * R); c.clearRect(X, Y, w, q); c.drawImage(t.image, X, Y); }));
        const fach = {}; tafeln.forEach(o => { const [X, Y, w, q] = ort.get(o.material.map), g = (o.geometry = o.geometry.clone()), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (X + u.getX(i) * w) / B, 1 - (Y + (1 - u.getY(i)) * q) / H); k.setFromMatrixPosition(o.matrixWorld); const s = Math.floor(k.x / breite) + (AV.zStreif ? "_" + Math.floor(k.z / AV.zStreif) : ""); (fach[s] = fach[s] || []).push(o); });
        const mat = AV.bildMat(tex); Object.values(fach).forEach(l => wurzel.add(eins(l, inv, mat)));
      }
    }
  };
  /* Drei Genauigkeitsstufen in einem Objekt */
  AV.stufen = (fn, dist = [0, 28, 75]) => {
    dist = dist.map(x => x * AV.QU.fern);
    const l = new T.LOD();
    /* AV.ohneNah: Ort ohne Cockpit auf dem Handy, dort reicht die mittlere Stufe auch von nahem */
    (AV.ohneNah ? [1, 0] : [2, 1, 0]).forEach((q, i) => l.addLevel(q ? fn(q) : AV.giesse(fn(q)), AV.ohneNah && i ? dist[2] : dist[i]));
    l.traverse(o => { const a = o.isMesh && o.geometry.attributes.art; if (a) for (let i = 3; i < a.array.length; i += 4) a.array[i] = 0; }); /* Fahrzeug: bleibt von weitem kräftig */
    return l;
  };
})();
