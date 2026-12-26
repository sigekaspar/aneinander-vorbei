/* 3D-Welt im echten Spiel: Dieses Skript läuft im Rahmen und zeigt, was im Spiel gerade geschieht. Es entscheidet nichts selbst.
   Verbindung zum Spiel: parent.__av3d (siehe src/welt3d.js im Spiel). Regeln, Karte und Bewegung kommen vom Spielmotor der Seite.
   Eine Spielart liefert mit AV.EINBAU[art] = B => G ihre Welt (hier: Kachel). */
(function () {
  const T = THREE, { klemm, misch } = AV, PI = Math.PI, F = 0.085, hyp = Math.hypot, B = parent.__av3d, dreh = a => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };
  AV.EINBAU = AV.EINBAU || {};
  /* Blaulicht an Polizei, Ambulanz und Feuerwehr (in der Musterszene steht das in schau.js) */
  AV.blaulampen = AV.blaulampen || (f => [0, 1].map(i => ({ p: [0, 0, 0], r: 15, c: "#3a7bff", s: 0, h: 0.62, immer: 1, punkte: [], i, q: f.lichter.blau.filter((_, j) => j % 2 === i) })));

  /* ================= Fahrersitze ================= */
  /* Raum im Fahrzeug verschieben, damit seine Front an der Front des Fahrzeugs liegt */
  const schiebe = (c, dx, mehr) => { const h = new T.Group(), v = a => [a[0] + dx, a[1], a[2]]; c.g.position.x = dx; h.add(c.g); if (mehr) { mehr.position.x = dx; h.add(mehr); } return { ...c, g: h, augen: v(c.augen), spiegel: { ...c.spiegel, von: v(c.spiegel.von), nach: v(c.spiegel.nach) } }; };
  /* Das eigene Fahrzeug braucht auch auf dem Handy die genaueste Stufe: Lenkrad, Hände und Spiegel gibt es nur dort */
  const genau = f => { const a = AV.ohneNah; AV.ohneNah = false; try { return f(); } finally { AV.ohneNah = a; } };
  const strassenSitz = (art, farbe, lang) => {
    const neu = { auto: () => AV.auto({ typ: "kombi", farbe, leute: 1, ich: 1 }), velo: () => AV.velo({ farbe, ich: 1 }), moto: () => AV.motorrad({ farbe, ich: 1 }), bus: () => AV.bus({ farbe, oben: farbe, ich: 1 }) }, f = genau(neu[art]), s = f.sp.innen, o = s.g.userData.ort, t = f.tacho; let weg = 0, lenk = 0, nadel = null;
    if (f.tausch) f.tausch(true);
    if (t) { nadel = new T.Mesh(new T.BoxGeometry(0.0015, 0.0035, 0.052).translate(0, 0, 0.022), AV.farbstift({ vertexColors: false, color: "#ff5a3a" }, 4, { tusche: 0 })); const n = new T.Group(); n.add(nadel); n.position.set(...t.p); n.rotation.z = t.neig; nadel.position.set(...(t.vor || [0, 0, 0])); nadel.scale.z = t.l / 0.052; f.g.add(n); }
    f.g.traverse(m => (m.castShadow = false));
    const c = { g: f.g, augen: f.augen, tief: f.tief || (f.bus ? 0.36 : 0.14), frei: f.frei || 1.6, spiegel: { gr: s.g, b: s.b, h: s.h, p: o, hoch: o.map((v, k) => v + s.hoch[k]), von: s.von, nach: s.nach, fov: s.fov || 16 }, tick(dt, m) { weg += m.v * dt; f.tick(weg); const soll = m.v > 0.2 ? klemm((-m.dreh / m.v) * 30, -2.4, 2.4) : lenk; lenk += (soll - lenk) * Math.min(1, dt * 5); if (f.lenkrad) f.lenkrad.userData.dreh(art === "velo" || art === "moto" ? klemm(lenk * 0.2, -0.5, 0.5) : lenk); if (nadel) nadel.rotation.x = ((-225 + (270 * Math.min(t.max, m.v * 3.6)) / t.max) * PI) / 180 + 2 * PI; } };
    return schiebe(c, (lang - f.laenge) / 2);
  };
  const SITZ = { velo: "velo", "töff": "moto", pizza: "moto", auto: "auto", polizei: "auto", ambulanz: "auto", "neunplätzer": "auto", kleinbus: "bus", bus: "bus", gelenkbus: "bus", lastwagen: "bus", feuerwehr: "bus" };
  const sitze = O => { const fertig = {}; return i => {
    if (fertig[i]) return fertig[i]; const c = O.fz[i], w = c.w1[0], f = w.f, g = f.glieder ? f.glieder[0] : f.g, art = "sitz" + i, vorn = f.laenge / 2 - (f.glieder ? g.position.x / (f.glieder.length > 1 ? 1 : 1) : 0); if (!g.userData.huelle) g.userData.huelle = [...g.children];
    /* Glieder werden in Metern des ganzen Fahrzeugs gesetzt: Länge des vordersten Glieds */
    const halb = f.glieder ? c.gl[0].u * f.laenge : vorn;
    AV[art] = () => (c.wk === "bahn" || c.v.key === "tram" ? schiebe(AV.raumLok(), halb - 7.7) : c.wk === "schiff" ? (() => { const s = genau(() => AV.salonschiff({ farbe: B.farbe(i), ich: 1 })); (Array.isArray(s.haus) ? s.haus : [s.haus]).forEach(x => x && (x.visible = false)); return schiebe(AV.raumSchiff(), (f.laenge - s.laenge) / 2, s.g); })() : c.wk === "flug" ? schiebe(AV.raumFlugzeug(), f.laenge / 2 - 10.9) : strassenSitz(SITZ[c.v.key] || "auto", B.farbe(i), 2 * halb));
    return (fertig[i] = { art, g, weg: g.userData.huelle }); }; };

  /* ================= Kachelwelt und «Alles zusammen» ================= */
  AV.EINBAU.kachel = () => {
    const X = B.quelle(), M = X.E, W0 = X.Wd; AV.quelle = { M, W: W0 }; AV.WELTEN.einbau = { welt: "gesamt", art: "kachel", titel: W0.name || "" };
    const P = AV.weltplan("einbau"), A0 = AV.WART.gesamt(P, {}), { bei, ort2, meter } = A0.werk, W = () => B.quelle().Wd, veh = i => W().vehicles[i], G = { P, V: A0.V, welt: "gesamt", text: "", runde: () => B.quelle().round };
    G.farbe = A0.V.map((v, i) => B.farbe(i));
    const teil = (v, p, k, n) => { const [x, z] = P.ort(p.cx, p.cy); return { x, z, w: p.ang, l: (p.len || p.Lp || v.L) * F, b: v.W * F, y: 0, t: n > 1 ? v.key + k : v.key }; };
    /* Übergang zwischen Parkplatz und Strasse: kleine Unterschiede werden in kurzer Zeit ausgeglichen statt zu springen */
    const merk = [], sanft = (i, s, art, now) => { const m = merk[i] || (merk[i] = { art, o: null }), q = s[0]; if (m.art !== art && m.p) { const dx = m.p.x - q.x, dz = m.p.z - q.z, dw = dreh(m.p.w - q.w); m.o = hyp(dx, dz) < 4 ? { dx, dz, dw, t: now } : null; } m.art = art; if (m.o) { const k = 1 - klemm((now - m.o.t) / 450); if (k > 0) s = s.map(p => ({ ...p, x: p.x + m.o.dx * k, z: p.z + m.o.dz * k, w: p.w + m.o.dw * k })); else m.o = null; } m.p = { x: s[0].x, z: s[0].z, w: s[0].w }; return s; };
    /* Aus dem Parkfeld heraus und hinein: Die Front fährt eine Kurve, der Rest rollt auf derselben Spur nach. So rutscht nichts seitwärts.
       vor = Weg, auf dem das Fahrzeug schon steht (von hinten nach vorne), dann Bogen von Punkt a (Richtung aw) nach b (Richtung bw) */
    const spur = (vor, a, aw, b, bw) => { const d = hyp(b[0] - a[0], b[1] - a[1]), m = Math.max(3, d * 1.15), p = vor.slice(), n0 = p.length; for (let k = 0; k <= 48; k++) { const t = k / 48, t2 = t * t, t3 = t2 * t, h = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, 3 * t2 - 2 * t3, t3 - t2]; p.push([h[0] * a[0] + h[1] * m * Math.cos(aw) + h[2] * b[0] + h[3] * m * Math.cos(bw), h[0] * a[1] + h[1] * m * Math.sin(aw) + h[2] * b[1] + h[3] * m * Math.sin(bw)]); } const c = [0]; for (let k = 1; k < p.length; k++) c.push(c[k - 1] + hyp(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1])); return { p, c, von: c[n0], bis: c[c.length - 1] }; };
    const auf = (q, s) => { let k = 1; while (k < q.c.length - 1 && q.c[k] < s) k++; const u = (s - q.c[k - 1]) / (q.c[k] - q.c[k - 1] || 1), a = q.p[k - 1], b = q.p[k]; return [misch(a[0], b[0], u), misch(a[1], b[1], u)]; };
    const reihe = (v, q, e, muster) => { let s = misch(q.von, q.bis, e); return muster.map(t => { const v1 = auf(q, s - t.l * 0.2), h1 = auf(q, s - t.l * 0.8), o = { ...t, x: (v1[0] + h1[0]) / 2, z: (v1[1] + h1[1]) / 2, w: Math.atan2(v1[1] - h1[1], v1[0] - h1[0]) }; s -= t.l; return o; }); };
    const front = t => [t.x + Math.cos(t.w) * t.l / 2, t.z + Math.sin(t.w) * t.l / 2], parken = [];
    const feld = (X, i, v, lv, le) => { const key = X.anim.t0 + (lv ? "raus" : "rein"), sp = X.anim.sp[i], S = X.S[i]; let m = parken[i]; if (!m || m.key !== key) { const slot = X.bahnSicht.parkSlot(i), l = v.L * F, ov = 0; if (!slot) return null; const [x, z] = P.ort(slot.cx, slot.cy); if (lv) { const q = X.lotPose(i, 0); if (!q) return null; const w = q.a, f = [x + Math.cos(w) * l / 2, z + Math.sin(w) * l / 2], z1 = bei(v, S.s + sp, ov)[0]; m = { q: spur([[f[0] - Math.cos(w) * l * 1.1, f[1] - Math.sin(w) * l * 1.1]], f, w, front(z1), z1.w), muster: bei(v, S.s + sp, ov) }; } else { const w = X.parkInAng(i); if (w == null) return null; const hier = bei(v, le.sEnd, S.ln || 0), hint = []; for (let k = Math.ceil(l / 0.6) + 1; k > 0; k--) hint.push(front(bei(v, le.sEnd - (k * 0.6) / (30 * F), S.ln || 0)[0])); m = { q: spur(hint, front(hier[0]), hier[0].w, [x + Math.cos(w) * l / 2, z + Math.sin(w) * l / 2], w), muster: hier }; } m.key = key; parken[i] = m; } const g = lv ? lv.f : klemm(le.g), e = lv ? g * (0.35 + 0.65 * g * (1.6 - 0.6 * g)) : g * g * (3 - 2 * g); return reihe(v, m.q, e, m.muster); };
    /* Wechselt das Spiel die Karte, zeigt der alte Rahmen bis zum Abbau einfach das letzte Bild */
    const passt = () => { const w = B.quelle().Wd; return w.vehicles.length === A0.V.length && (w.traffic || []).length === (W0.traffic || []).length && w.name === W0.name; };
    let L = null, Lt = -1, letzteU = 0;
    const lage = () => {
      const now = parent.performance.now(); if (L && (now - Lt < 3 || !passt())) return L; Lt = now; const X = B.quelle(), a = X.anim, fr = B.A.frame(now), ss = X.curPos(now), ov = X.curOv(now), sp = a && a.sp, V = X.Wd.vehicles;
      const u = sp ? (a.dur ? Math.min(1, (now - a.t0) / a.dur) : 1) * a.tEnd * 1 : X.bahnSicht.holdPos ? letzteU : 0; letzteU = u;
      const da = [], ab = [], s = V.map((v, i) => {
        const f = fr.vehs[i], S = X.S[i], st = !(sp && sp[i]); da[i] = !!f; const lv = X.lotLeave(i, ss[i]), le = X.lotEnter ? X.lotEnter(i) : null, z = lv ? lv.s : le ? le.s : ss[i]; ab[i] = Math.max(0, (z - S.s) * 4);
        if (f && (lv || (le && le.park))) { const q = feld(X, i, v, lv, le); if (q) { if (lv) ab[i] = lv.f * X.anim.sp[i] * 4; return sanft(i, q, "platz", now); } }
        if (f && ((st && S.lot) || (st && S.gone && v.park) || (lv && lv.f < 0.4) || (le && le.park))) return sanft(i, f.parts.map((p, k) => teil(v, p, k, f.parts.length)), "platz", now);
        return sanft(i, bei(v, z, ov[i] || 0), "strasse", now); });
      const ts = X.Wd.trains.length ? X.bahnSicht.trainPos(now) : [], TV = X.Wd.traffic || [], ns = TV.length ? X.curNpc(now) : [], ids = [...new Set(X.fx.filter(f => f.type === "shake").flatMap(f => f.ids || []))];
      G.hold = ids.length ? { ids, x: ids.reduce((q, i) => q + s[i][0].x, 0) / ids.length, z: ids.reduce((q, i) => q + s[i][0].z, 0) / ids.length } : null; G.anim = a ? { von: 1 } : null; G.fertig = !!X.finished;
      return (L = { s, da, ab, ov, u, c: X.Wd.start + X.round + u, ts, tr: ts.map((q, j) => (fr.trains[j] ? q : null)), nv: TV.map((v, j) => (fr.npcs && fr.npcs[j] ? bei(v, ns[j], 0) : null)) });
    };
    G.lage = lage; G.tick = () => {}; G.weg1 = i => !lage().da[i]; G.S = i => { const s = B.quelle().S[i] || {}; return { gone: !!s.gone, arrived: !!s.arrived, ln: s.ln || 0 }; };
    Object.defineProperty(G, "wahl", { get: () => B.wahl() }); Object.defineProperty(G, "neu", { get: () => B.neu });
    const nr = new WeakMap(); let nz = 0; const id = o => nr.get(o) || (nr.set(o, ++nz), nz), str = [];
    G.strecke = i => { if (!passt()) return str[i] || { k: "", p: [], da: false }; const X = B.quelle(), v = veh(i), S = X.S[i], k = [X.round, S.s, S.ln || 0, id(v.route), S.arrived ? 1 : 0, S.gone ? 1 : 0].join(); if (str[i] && str[i].k === k) return str[i]; const p = []; if (!S.gone) { const e = S.arrived ? (v.offS != null ? v.offS : S.s) : v.goal; for (let s = S.s; s <= e + 0.01; s += 0.25) { const q = ort2(v, meter(v, s), S.ln || 0), r = P.ort(q[0], q[1]); r.push(q[2]); p.push(r); } } return (str[i] = { k, p, da: !!S.arrived }); };
    G.vorschau = i => { if (!passt()) return null; const X = B.quelle(), v = veh(i), S = X.S[i], n = X.plan[i]; if (X.anim || X.finished || S.gone || !n || !B.zeigt(i)) return null; const ok = X.pathOk(i, n), t = bei(v, S.s + n, X.planOv(i)), a = t[0], e = t[t.length - 1], l = v.L * F; return { p: n > 0 ? G.strecke(i).p.slice(0, Math.round(n * 4) + 1) : [], ok, farbe: ok ? G.farbe[i] : "#cf2059", text: "", ziel: { x: (a.x + e.x) / 2, z: (a.z + e.z) / 2, ang: t.length > 1 ? Math.atan2(a.z - e.z, a.x - e.x) : a.w, l, b: v.W * F } }; };
    G.ziel = i => { const v = veh(i), q = ort2(v, meter(v, v.goal), 0), [x, z] = P.ort(q[0], q[1]); return { x, z, name: String(v.to || "") }; };

    /* ---------- Klappbrücken, Schranken, Weichen, Schleusen, Sperrungen ---------- */
    let N = {}; const netz = () => { const X = B.quelle(); if (N.S !== X.S || N.neu !== B.neu) N = { S: X.S, neu: B.neu, b: new Set(M.netzBlocks(X.Wd, X.S).map(b => b.art + b.x + "," + b.y)), m: X.clearedMask(X.S), anl: (X.S.find((s, i) => X.Wd.vehicles[i].netz && s.anl) || {}).anl || { wl: {}, lv: {}, chg: {} } }; return N; };
    let zuT = null, zu = null;
    G.ding = (d, LA) => {
      if (!passt()) return d.a === "sperre" ? { da: 0 } : {};
      const X = B.quelle(), n = netz();
      if (d.a === "sperre") { const b = (X.Wd.blocks || []).find(q => q.id === d.block.id) || d.block; return { da: X.blockOn(b, X.Wd.start + X.round, n.m) ? 2 : 0 }; }
      if (d.a === "strassenklapp") { const [x, y] = d.key.split(",").map(Number), f = c => M.dynState(X.Wd, c).some(o => o.art === "brücke" && o.x === x && o.y === y), c0 = Math.floor(LA.c + 1e-6); return { offen: n.b.has("brücke" + d.key) ? 1 : misch(f(c0) ? 1 : 0, f(c0 + 1) ? 1 : 0, LA.c - c0) }; }
      if (d.a === "schranke") { if (zuT !== LA) { zuT = LA; zu = LA.ts.length ? M.closedCrossings(X.Wd, LA.ts) : new Set(); } return { zu: zu.has(d.key) || n.b.has("schranke" + d.key) }; }
      if (d.a === "weiche") return { i: n.anl.wl[d.id] === "abzweig" ? 1 : 0, klemmt: false };
      if (d.a === "schleuse") { const o = n.anl.lv[d.id] === "oben", c = n.anl.chg[d.id] || 0; return { stand: o ? 1 : 0, ziel: c ? (o ? 0 : 1) : null, u: !c && !o, o: !c && o, fuell: c }; }
      return {};
    };
    /* ---------- Leute auf dem Zebrastreifen, Felsbrocken, Schiff unter den Klappbrücken ---------- */
    const DYN = W0.dyn || [], zeig = (c, k, art) => M.dynState(W(), c).find(o => o.k === k && o.art === art);
    G.bewegt = LA => { if (!DYN.length) return []; const o = [], c0 = Math.floor(LA.c + 1e-6), u = LA.c - c0; DYN.forEach((d, k) => { const a = zeig(c0, k, d.art), b = u > 0.001 ? zeig(c0 + 1, k, d.art) : a; if (!a && !b) return;
      if (d.art === "schiff") { const i0 = a ? a.idx : b.idx - b.dir, i1 = b ? b.idx : a.idx + a.dir, i = misch(i0, i1, u), Q = d.path || (a || b).path, pk = j => { const e = klemm(j, 0, Q.length - 1), f = Math.min(Q.length - 2, Math.floor(e)), g = e - f, p = [0, 1].map(m => misch(Q[f][m], Q[f + 1] ? Q[f + 1][m] : Q[f][m], g) + (j - e) * (Q[f + 1] ? Q[f + 1][m] - Q[f][m] : 0)); return P.ort(p[0] * 150 + 75, p[1] * 150 + 75); }, w = j => { let x = 0, z = 0; for (let e = -2; e <= 2; e++) { const p = pk(j + e * 0.22); x += p[0] / 5; z += p[1] / 5; } return [x, z]; }, r = (a || b).dir, v = w(i + 0.3), h = w(i - 0.3); o.push({ art: "schiff", k, x: (v[0] + h[0]) / 2, z: (v[1] + h[1]) / 2, w: Math.atan2(v[1] - h[1], v[0] - h[0]) + (r < 0 ? PI : 0) }); return; }
      const D = d.art === "fuss" ? 1 / (d.n || 4) : 0.5, f0 = a ? a.f : b.f < 0.5 ? b.f - D : b.f + D, f1 = b ? b.f : a.f > 0.5 ? a.f + D : a.f - D, um = d.from === "S" || d.from === "E", f = misch(f0, f1, u), t = W().tiles[d.x + "," + d.y], h = M.STREETS[t.kind].w * F + 1.2, q = ((um ? 1 - f : f) - 0.5) * h * (d.art === "fels" ? 1.4 : 1), m = P.ort(d.x * 150 + 75, d.y * 150 + 75), vor = (f1 >= f0) !== um; o.push(d.ns ? { art: d.art, k, x: m[0] + q, z: m[1], w: vor ? 0 : PI, geht: u > 0 } : { art: d.art, k, x: m[0], z: m[1] + q, w: vor ? PI / 2 : -PI / 2, geht: u > 0 }); }); return o; };
    G.A = { dicht: 4, verkehrV: (W0.traffic || []).map(v => ({ key: v.key, L: v.L * F, W: v.W * F, t: v.t })), weg: () => false, fertig: i => !!B.quelle().S[i].arrived };
    if (W0.trains.length) G.A.zug = (j, s) => { const v = W().trains[j], S0 = v.route.S, n = v.key === "flugzeug" ? 1 : 3, l = v.L / 30 / n, q = k => { const a = M.sample(v.route, klemm(k, S0[0].s, S0[S0.length - 1].s)), d = k - a.s, x = a.x + a.tx * d * 30, y = a.y + a.ty * d * 30; return [...P.ort(x, y), n > 1 ? P.rampe(x, y) : 0]; }; let a = s; const o = []; for (let k = 0; k < n; k++) { const v1 = q(a - l * 0.18), h1 = q(a - l * 0.82); o.push({ x: (v1[0] + h1[0]) / 2, z: (v1[1] + h1[1]) / 2, y: (v1[2] + h1[2]) / 2, w: Math.atan2(v1[1] - h1[1], v1[0] - h1[0]), l: l * 30 * F - 0.25, b: v.W * F, t: k ? "wagen" : "lok" }); a -= l; } return o; };
    G.naechstes = (x, z, r) => { const L = lage(); let b = -1, d = r; L.s.forEach((s, i) => { if (!L.da[i]) return; s.forEach(p => { const c = Math.cos(p.w), n = Math.sin(p.w), e = hyp(Math.max(0, Math.abs((x - p.x) * c + (z - p.z) * n) - p.l / 2), Math.max(0, Math.abs(-(x - p.x) * n + (z - p.z) * c) - p.b / 2)); if (e < d) { d = e; b = i; } }); }); return b; };
    return G;
  };

  /* ================= Start ================= */
  try {
    const G = AV.EINBAU[B.art](), P = G.P, breit = P.x1 - P.x0, tief = P.z1 - P.z0, gross = klemm(Math.max(breit, tief * 1.1) * 0.95, 30, 74); AV.spielstand = G;
    G.ansichten = O => { const s = sitze(O), wo = () => O.fz[G.wahl] || O.fz[0], klein = Math.max(breit, tief) < 110, c = wo(); if (!klein && c) Object.assign(O.ansichten.welt[1], { x: c.x, z: c.z }); O.ansichten.welt[1].d = gross; O.ansichten.ganz = ["Ganze Karte", { a: 0, h: 1.0, d: Math.max(breit * 0.95, tief * 1.5) + 8, x: (P.x0 + P.x1) / 2, y: 0, z: (P.z0 + P.z1) / 2 }]; O.ansichten.folge = ["Folgen", { a: 0.42, h: 0.5, d: 30, y: 1 }, () => { const c = wo(); return [c.x, Math.max(0, c.y || 0), c.z]; }]; O.ansichten.sitz = ["Fahrersitz", null, () => s(O.fz[G.wahl] ? G.wahl : 0)]; };
    AV.PLAETZE.einbau = { form: 1, spiel: "einbau", welt: "gesamt", art: "kachel", name: G.P.titel, bau: AV.PLAETZE[Object.keys(AV.PLAETZE).find(k => AV.PLAETZE[k].welt)].bau, zStreif: 64, dmax: Math.max(170, breit * 1.2, tief * 1.8), rand: P.x1 + 24, nord: -P.z0 + 14, xm: P.x1 + 6, z: [P.z0 - 4, 20] };
    const l = AV.platz("einbau"), { O, cam, K } = l, p = new T.Vector3();
    O.tipp = (x, y) => { p.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2, 0.5).unproject(cam).sub(cam.position); if (p.y > -0.01) return; const t = (0.9 - cam.position.y) / p.y, i = G.naechstes(cam.position.x + p.x * t, cam.position.z + p.z * t, Math.max(1.5, K.d * 0.03)); if (i >= 0) B.waehle(i); };
    /* Namen mit Sprechblasen aus dem Spiel */
    const nam = [...document.querySelectorAll("#namen b")]; setInterval(() => { if (!O.ruht) nam.forEach((e, i) => { const t = B.name(i); if (e.textContent !== t) e.textContent = t; }); }, 400);
    /* Übersicht: die Karte rückt nach, wenn ein Fahrzeug ausserhalb des Bildes gewählt wird */
    let sicht = "welt", war = -1; const hin = c => { if (c) Object.assign(l.W, { x: klemm(c.x, P.x0, P.x1), z: klemm(c.z, P.z0, P.z1) }); }; setInterval(() => { const i = B.wahl(); if (O.ruht || i === war) return; war = i; const c = O.fz[i]; if (sicht === "welt" && c && hyp(c.x - l.W.x, c.z - l.W.z) > l.W.d * 0.28) hin(c); }, 250);
    window.__av3dRahmen = { sicht: k => { if (k === sicht && k !== "welt") return l.gehZu(k, true); if (k === sicht && k === "welt" && window.__av3dRahmen.einmal) return; window.__av3dRahmen.einmal = 1; sicht = k; const c = O.fz[B.wahl()]; if (k === "welt" && c && Math.max(breit, tief) >= 110) Object.assign(O.ansichten.welt[1], { x: c.x, z: c.z }); l.gehZu(k, true); }, ruhe: an => { if (an === !!O.ruht) return; O.ruht = an; if (!an) l.weiter(); }, stelle: z => l.wet.stelle(z), l, G };
    B.bereit(window.__av3dRahmen);
  } catch (e) { B.fehler(e); throw e; }
})();
