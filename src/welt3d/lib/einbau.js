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
  /* Zu Fuss: nur die Augen, kein Rückspiegel und kein Lenkrad */
  const augenSitz = () => { const gr = new T.Group(); gr.visible = false; gr.userData.halter = gr; return { g: new T.Group(), augen: [0.12, 1.55, 0], tief: 0.12, frei: 1.2, spiegel: { gr, b: 0.1, h: 0.05, p: [0, 1, 0], hoch: [0, 1, 0], von: [-0.3, 1.55, 0], nach: [-5, 1.4, 0], fov: 16 }, tick() {} }; };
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
    AV[art] = () => (c.wk === "bahn" || c.v.key === "tram" ? schiebe(AV.raumLok(), halb - 7.7) : c.wk === "schiff" ? (() => { const s = genau(() => AV.salonschiff({ farbe: B.farbe(i), ich: 1 })); (Array.isArray(s.haus) ? s.haus : [s.haus]).forEach(x => x && (x.visible = false)); return schiebe(AV.raumSchiff(), (f.laenge - s.laenge) / 2, s.g); })() : c.wk === "flug" ? schiebe(AV.raumFlugzeug(), f.laenge / 2 - 10.9) : c.v.key === "person" ? augenSitz() : strassenSitz(SITZ[c.v.key] || "auto", B.farbe(i), 2 * halb));
    return (fertig[i] = { art, g, weg: g.userData.huelle }); }; };

  /* Aus dem Parkfeld heraus und hinein: Die Front fährt eine Kurve, der Rest rollt auf derselben Spur nach. So rutscht nichts seitwärts.
     vor = Weg, auf dem das Fahrzeug schon steht (von hinten nach vorne), dann Bogen von Punkt a (Richtung aw) nach b (Richtung bw) */
  const spur = (vor, a, aw, b, bw) => { const d = hyp(b[0] - a[0], b[1] - a[1]), m = Math.max(3, d * 1.15), p = vor.slice(), n0 = p.length; for (let k = 0; k <= 48; k++) { const t = k / 48, t2 = t * t, t3 = t2 * t, h = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, 3 * t2 - 2 * t3, t3 - t2]; p.push([h[0] * a[0] + h[1] * m * Math.cos(aw) + h[2] * b[0] + h[3] * m * Math.cos(bw), h[0] * a[1] + h[1] * m * Math.sin(aw) + h[2] * b[1] + h[3] * m * Math.sin(bw)]); } const c = [0]; for (let k = 1; k < p.length; k++) c.push(c[k - 1] + hyp(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1])); return { p, c, von: c[n0], bis: c[c.length - 1] }; };
  const auf = (q, s) => { let k = 1; while (k < q.c.length - 1 && q.c[k] < s) k++; const u = (s - q.c[k - 1]) / (q.c[k] - q.c[k - 1] || 1), a = q.p[k - 1], b = q.p[k]; return [misch(a[0], b[0], u), misch(a[1], b[1], u)]; };
  const reihe = (v, q, e, muster) => { let s = misch(q.von, q.bis, e); return muster.map(t => { const v1 = auf(q, s - t.l * 0.2), h1 = auf(q, s - t.l * 0.8), o = { ...t, x: (v1[0] + h1[0]) / 2, z: (v1[1] + h1[1]) / 2, w: Math.atan2(v1[1] - h1[1], v1[0] - h1[0]) }; s -= t.l; return o; }); };
  const front = t => [t.x + Math.cos(t.w) * t.l / 2, t.z + Math.sin(t.w) * t.l / 2];
  /* Ausparkieren wie in echt: die Front fährt den Bogen, die Hinterachse läuft ihr nach (keine Drehung auf der Stelle).
     Der Bogen endet früher, das letzte Stück rollt es gerade auf der Strasse. Der kleine Rest gleicht sich über den ganzen Weg aus */
  const raus1 = (q, w0, e, ziel) => {
    if (ziel.length > 1) return reihe(null, q, e, ziel); const t = ziel[0], ab = t.l * 0.72, N = 120;
    if (!q.h) { q.h = [w0]; let p = auf(q, q.von), r = [p[0] - Math.cos(w0) * ab, p[1] - Math.sin(w0) * ab]; for (let k = 1; k <= N; k++) { p = auf(q, misch(q.von, q.bis, k / N)); const w = Math.atan2(p[1] - r[1], p[0] - r[0]); r = [p[0] - Math.cos(w) * ab, p[1] - Math.sin(w) * ab]; q.h.push(w); } }
    const j = klemm(e) * N, k = Math.min(N - 1, Math.floor(j)), p = auf(q, misch(q.von, q.bis, e)), w1 = q.h[k] + dreh(q.h[k + 1] - q.h[k]) * (j - k), w = w1 + dreh(t.w - q.h[N]) * e * e;
    return [{ ...t, x: p[0] - Math.cos(w) * t.l / 2, z: p[1] - Math.sin(w) * t.l / 2, w }]; };

  /* ================= Kachelwelt und «Alles zusammen» ================= */
  /* Grosse Stadtkarte: nur ein Fenster rund um das gewählte Fahrzeug bauen. Die Koordinaten bleiben die der ganzen Karte */
  const ausschnitt = (W, f) => { const drin = (x, y) => x >= f.x0 && x < f.x1 && y >= f.y0 && y < f.y1, teil = o => { const r = {}; Object.keys(o || {}).forEach(k => { const [x, y] = k.split(",").map(Number); if (drin(x, y)) r[k] = o[k]; }); return r; }, E = {}, PL = {}; Object.keys(W.ebenen || {}).forEach(k => (E[k] = teil(W.ebenen[k]))); Object.keys(W.places).forEach(k => drin(W.places[k].x, W.places[k].y) && (PL[k] = W.places[k])); return { ...W, tiles: teil(W.tiles), ebenen: E, places: PL, wege: teil(W.wege), zebras: (W.zebras || []).filter(z => drin(...z)), dyn: (W.dyn || []).filter(e => drin(e.x, e.y)), blocks: (W.blocks || []).filter(b => b.zone && drin(b.zone.cx / 150, b.zone.cy / 150)), pics: (W.pics || []).filter(p => drin(p.x, p.y)) }; };
  /* Boden dort wegnehmen, wo eine Strasse in die Unterführung hinunterfährt */
  const loch = P => { const K = [], x = [], z = [], st = [], N = 17, S = 12.75; P.strH.alle.forEach((h, t) => { if (!(h.c < -0.05 || Object.values(h.e).some(v => v < -0.05))) return; const [a, b] = P.ort(t.x * 150, t.y * 150); if (a < P.x0 - 0.1 || a + S > P.x1 + 0.1 || b < P.z0 - 0.1 || b + S > P.z1 + 0.1) return; K.push([a, b]); x.push(a, a + S); z.push(b, b + S); }); if (!K.length) return null; const Q = []; P.baender.forEach(b => b.art === "strasse" && b.p.forEach(q => (q[4] || 0) < -0.02 && Q.push([q[0], q[1], Math.max(q[2], q[3]) + 1.1]))); K.forEach(([a, b]) => { const nahe = Q.filter(q => q[0] > a - 9 && q[0] < a + S + 9 && q[1] > b - 9 && q[1] < b + S + 9); for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const u = S / N, X = a + (i + 0.5) * u, Z = b + (j + 0.5) * u; if (!nahe.some(q => hyp(q[0] - X, q[1] - Z) < q[2])) st.push([a + i * u, b + j * u, a + (i + 1) * u, b + (j + 1) * u]); } }); const ein = l => [...new Set(l.map(v => +v.toFixed(3)))]; return { x: ein(x), z: ein(z), stuecke: st, drin: (X, Z) => K.some(([a, b]) => X > a && X < a + S && Z > b && Z < b + S) }; };
  AV.EINBAU.kachel = () => {
    const X = B.quelle(), M = X.E, W0 = X.Wd, FE = B.A.fenster3d ? B.A.fenster3d(B.wahl()) : null; AV.quelle = FE ? { M, W: ausschnitt(W0, FE), voll: W0, fenster: FE, haeuser: B.A.haeuser3d() } : { M, W: W0 }; AV.WELTEN.einbau = { welt: "gesamt", art: "kachel", titel: W0.name || "" };
    const P = AV.weltplan("einbau"), A0 = AV.WART.gesamt(P, {}), da3 = s => !FE || s.some(p => p.x > P.x0 - 5 && p.x < P.x1 + 5 && p.z > P.z0 - 5 && p.z < P.z1 + 5), { bei, ort2, meter } = A0.werk, W = () => B.quelle().Wd, veh = i => W().vehicles[i], G = { P, V: A0.V, welt: "gesamt", text: "", runde: () => B.quelle().round };
    G.farbe = A0.V.map((v, i) => B.farbe(i)); if (FE) { AV.U.uStadt.value = 1; AV.uferWeit = 400; AV.loch = P.strH ? loch(P) : null; }
    /* graue Autos: nur jene, deren Weg durchs Fenster führt */
    const NQ = (W0.traffic || []).map((v, j) => j).filter(j => !FE || W0.traffic[j].route.S.some(q => q.x > FE.x0 * 150 && q.x < FE.x1 * 150 && q.y > FE.y0 * 150 && q.y < FE.y1 * 150)), npc = (X, fr, ns) => NQ.map(j => { if (!fr.npcs || !fr.npcs[j]) return null; const s = bei(X.Wd.traffic[j], ns[j], 0); return da3(s) ? s : null; });
    const teil = (v, p, k, n) => { const [x, z] = P.ort(p.cx, p.cy); return { x, z, w: p.ang, l: (p.len || p.Lp || v.L) * F, b: v.W * F, y: 0, t: n > 1 ? v.key + k : v.key }; };
    /* Übergang zwischen Parkplatz und Strasse: kleine Unterschiede werden in kurzer Zeit ausgeglichen statt zu springen */
    const merk = [], sanft = (i, s, art, now) => { const m = merk[i] || (merk[i] = { art, o: null }), q = s[0]; if (m.art !== art && m.p) { const dx = m.p.x - q.x, dz = m.p.z - q.z, dw = dreh(m.p.w - q.w); m.o = hyp(dx, dz) < 4 ? { dx, dz, dw, t: now } : null; } m.art = art; if (m.o) { const k = 1 - klemm((now - m.o.t) / 450); if (k > 0) s = s.map(p => ({ ...p, x: p.x + m.o.dx * k, z: p.z + m.o.dz * k, w: p.w + m.o.dw * k })); else m.o = null; } m.p = { x: s[0].x, z: s[0].z, w: s[0].w }; return s; };
    const parken = [];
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
      if (FE) s.forEach((p, i) => (da[i] = da[i] && da3(p)));
      const ts = X.Wd.trains.length ? X.bahnSicht.trainPos(now) : [], TV = X.Wd.traffic || [], ns = TV.length ? X.curNpc(now) : [], ids = [...new Set(X.fx.filter(f => f.type === "shake").flatMap(f => f.ids || []))];
      G.hold = ids.length ? { ids, x: ids.reduce((q, i) => q + s[i][0].x, 0) / ids.length, z: ids.reduce((q, i) => q + s[i][0].z, 0) / ids.length } : null; G.anim = a ? { von: 1 } : null; G.fertig = !!X.finished;
      return (L = { s, da, ab, ov, u, c: X.Wd.start + X.round + u, ts, tr: ts.map((q, j) => (fr.trains[j] ? q : null)), nv: npc(X, fr, ns) });
    };
    G.lage = lage; G.tick = () => {}; G.weg1 = i => !lage().da[i]; G.S = i => { const s = B.quelle().S[i] || {}; return { gone: !!s.gone, arrived: !!s.arrived, ln: s.ln || 0 }; };
    Object.defineProperty(G, "wahl", { get: () => B.wahl() }); Object.defineProperty(G, "neu", { get: () => B.neu });
    const nr = new WeakMap(); let nz = 0; const id = o => nr.get(o) || (nr.set(o, ++nz), nz), str = [];
    G.strecke = i => { if (!passt()) return str[i] || { k: "", p: [], da: false }; const X = B.quelle(), v = veh(i), S = X.S[i], k = [X.round, S.s, S.ln || 0, id(v.route), S.arrived ? 1 : 0, S.gone ? 1 : 0].join(); if (str[i] && str[i].k === k) return str[i]; const p = []; if (!S.gone) { const e = S.arrived ? (v.offS != null ? v.offS : S.s) : v.goal; for (let s = S.s; s <= e + 0.01; s += 0.25) { const q = ort2(v, meter(v, s), S.ln || 0), r = P.ort(q[0], q[1]); r.push(q[2]); p.push(r); } } return (str[i] = { k, p, da: !!S.arrived }); };
    G.vorschau = i => { if (!passt()) return null; const X = B.quelle(), v = veh(i), S = X.S[i], n = X.plan[i]; if (X.anim || X.finished || S.gone || !n || !B.zeigt(i)) return null; const ok = X.pathOk(i, n), t = bei(v, S.s + n, X.planOv(i)), a = t[0], e = t[t.length - 1], l = v.L * F; return { p: n > 0 ? G.strecke(i).p.slice(0, Math.round(n * 4) + 1) : [], ok, farbe: ok ? G.farbe[i] : "#cf2059", text: "", ziel: { x: (a.x + e.x) / 2, z: (a.z + e.z) / 2, ang: t.length > 1 ? Math.atan2(a.z - e.z, a.x - e.x) : a.w, l, b: v.W * F } }; };
    G.ziel = i => { const v = veh(i), q = ort2(v, meter(v, v.goal), 0), [x, z] = P.ort(q[0], q[1]); if (!da3([{ x, z }])) return null; return { x, z, name: String(v.to || "") }; };

    /* ---------- Klappbrücken, Schranken, Weichen, Schleusen, Sperrungen ---------- */
    let N = {}; const netz = () => { const X = B.quelle(); if (N.S !== X.S || N.neu !== B.neu) N = { S: X.S, neu: B.neu, b: new Set(M.netzBlocks(X.Wd, X.S).map(b => b.art + b.x + "," + b.y)), m: X.clearedMask(X.S), anl: (X.S.find((s, i) => X.Wd.vehicles[i].netz && s.anl) || {}).anl || { wl: {}, lv: {}, chg: {} } }; return N; };
    let zuT = null, zu = null;
    G.ding = (d, LA) => {
      if (!passt()) return d.a === "sperre" ? { da: 0 } : {};
      const X = B.quelle(), n = netz();
      if (d.a === "sperre") { const b = (X.Wd.blocks || []).find(q => q.id === d.block.id) || d.block; return { da: X.blockOn(b, X.Wd.start + X.round, n.m) ? 2 : 0 }; }
      if (d.a === "ampel") { const [x, y] = d.key.split(",").map(Number); return { rot: M.dynState(X.Wd, Math.floor(LA.c + 1e-6)).some(o => o.art === "ampel" && o.x === x && o.y === y) }; }
      if (d.a === "strassenklapp") { const [x, y] = d.key.split(",").map(Number), f = c => M.dynState(X.Wd, c).some(o => o.art === "brücke" && o.x === x && o.y === y), c0 = Math.floor(LA.c + 1e-6); return { offen: n.b.has("brücke" + d.key) ? 1 : misch(f(c0) ? 1 : 0, f(c0 + 1) ? 1 : 0, LA.c - c0) }; }
      if (d.a === "schranke") { if (zuT !== LA) { zuT = LA; zu = LA.ts.length ? M.closedCrossings(X.Wd, LA.ts) : new Set(); } return { zu: zu.has(d.key) || n.b.has("schranke" + d.key) }; }
      if (d.a === "weiche") return { i: n.anl.wl[d.id] === "abzweig" ? 1 : 0, klemmt: false };
      if (d.a === "schleuse") { const o = n.anl.lv[d.id] === "oben", c = n.anl.chg[d.id] || 0; return { stand: o ? 1 : 0, ziel: c ? (o ? 0 : 1) : null, u: !c && !o, o: !c && o, fuell: c }; }
      return {};
    };
    /* ---------- Leute auf dem Zebrastreifen, Felsbrocken, Schiff unter den Klappbrücken ---------- */
    const DYN = W0.dyn || [], KW = FE ? DYN.map(d => AV.quelle.W.dyn.indexOf(d)) : null /* Nummer im Ausschnitt */, zeig = (c, k, art) => M.dynState(W(), c).find(o => o.k === k && o.art === art);
    G.bewegt = LA => { if (!DYN.length) return []; const o = [], c0 = Math.floor(LA.c + 1e-6), u = LA.c - c0; DYN.forEach((d, k) => { if (d.art === "ampel" || (KW && KW[k] < 0)) return; const a = zeig(c0, k, d.art), b = u > 0.001 ? zeig(c0 + 1, k, d.art) : a; if (!a && !b) return;
      if (d.art === "schiff") { const i0 = a ? a.idx : b.idx - b.dir, i1 = b ? b.idx : a.idx + a.dir, i = misch(i0, i1, u), Q = d.path || (a || b).path, pk = j => { const e = klemm(j, 0, Q.length - 1), f = Math.min(Q.length - 2, Math.floor(e)), g = e - f, p = [0, 1].map(m => misch(Q[f][m], Q[f + 1] ? Q[f + 1][m] : Q[f][m], g) + (j - e) * (Q[f + 1] ? Q[f + 1][m] - Q[f][m] : 0)); return P.ort(p[0] * 150 + 75, p[1] * 150 + 75); }, w = j => { let x = 0, z = 0; for (let e = -2; e <= 2; e++) { const p = pk(j + e * 0.22); x += p[0] / 5; z += p[1] / 5; } return [x, z]; }, r = (a || b).dir, v = w(i + 0.3), h = w(i - 0.3); o.push({ art: "schiff", k, x: (v[0] + h[0]) / 2, z: (v[1] + h[1]) / 2, w: Math.atan2(v[1] - h[1], v[0] - h[0]) + (r < 0 ? PI : 0) }); return; }
      const D = d.art === "fuss" ? 1 / (d.n || 4) : 0.5, f0 = a ? a.f : b.f < 0.5 ? b.f - D : b.f + D, f1 = b ? b.f : a.f > 0.5 ? a.f + D : a.f - D, um = d.from === "S" || d.from === "E", f = misch(f0, f1, u), t = W().tiles[d.x + "," + d.y], h = M.STREETS[t.kind].w * F + 1.2, q = ((um ? 1 - f : f) - 0.5) * h * (d.art === "fels" ? 1.4 : 1), m = P.ort(d.x * 150 + 75, d.y * 150 + 75), vor = (f1 >= f0) !== um; o.push(d.ns ? { art: d.art, k, x: m[0] + q, z: m[1], w: vor ? 0 : PI, geht: u > 0 } : { art: d.art, k, x: m[0], z: m[1] + q, w: vor ? PI / 2 : -PI / 2, geht: u > 0 }); }); return KW ? o.map(q => ({ ...q, k: KW[q.k] })) : o; };
    G.A = { dicht: 4, verkehrV: NQ.map(j => W0.traffic[j]).map(v => ({ key: v.key, L: v.L * F, W: v.W * F, t: v.t })), weg: () => false, fertig: i => !!B.quelle().S[i].arrived };
    if (W0.trains.length) G.A.zug = (j, s) => { const v = W().trains[j], S0 = v.route.S, n = v.key === "flugzeug" ? 1 : 3, l = v.L / 30 / n, q = k => { const a = M.sample(v.route, klemm(k, S0[0].s, S0[S0.length - 1].s)), d = k - a.s, x = a.x + a.tx * d * 30, y = a.y + a.ty * d * 30; return [...P.ort(x, y), n > 1 ? P.rampe(x, y) : 0]; }; let a = s; const o = []; for (let k = 0; k < n; k++) { const v1 = q(a - l * 0.18), h1 = q(a - l * 0.82); o.push({ x: (v1[0] + h1[0]) / 2, z: (v1[1] + h1[1]) / 2, y: (v1[2] + h1[2]) / 2, w: Math.atan2(v1[1] - h1[1], v1[0] - h1[0]), l: l * 30 * F - 0.25, b: v.W * F, t: k ? "wagen" : "lok" }); a -= l; } return o; };
    G.naechstes = naechstes(G);
    return G;
  };
  /* Welches Fahrzeug liegt am nächsten beim angetippten Punkt? */
  function naechstes(G) { return (x, z, r) => { const L = G.lage(); let b = -1, d = r; L.s.forEach((s, i) => { if (!L.da[i]) return; s.forEach(p => { const c = Math.cos(p.w), n = Math.sin(p.w), e = hyp(Math.max(0, Math.abs((x - p.x) * c + (z - p.z) * n) - p.l / 2), Math.max(0, Math.abs(-(x - p.x) * n + (z - p.z) * c) - p.b / 2)); if (e < d) { d = e; b = i; } }); }); return b; }; }

  /* ================= Strasse als Strecke («Normal» und «Hinüber») ================= */
  AV.EINBAU.strecke = () => {
    const X0 = B.quelle(), M = X0.E, L0 = X0.L, D = AV.WELTEN.einbau = { welt: "strasse", art: "strecke", titel: L0.name || "" }; AV.quelle = { M, L: L0, orte: B.A.places().map(p => ({ x: p.x, y: p.y, up: p.up, name: p.name, url: p.kind === "bild" ? p.url : null })) }; AV.WPLAN.einbau = () => AV.WPLAN["strasse-strecke"](D);
    const P = AV.weltplan("einbau"), FELD = M.FELD || 30, V = L0.vehicles.map(v => ({ person: v.person, key: v.key, label: v.label, to: v.to, t: v.t, line: v.line, L: v.L * F, W: v.W * F, halte: [], pi: v.pi }));
    /* Fahrzeug i mit der Front bei x: Vorder- und Hinterteil liegen auf der gefahrenen Linie, Bus und Tram bestehen aus mehreren Gliedern */
    /* Seitliche Lage weich gerechnet: Vor einer Insel oder Einengung lenkt das Fahrzeug rechtzeitig ein, statt zu springen */
    const seitlich = (v, x, o) => { let y = 0; for (let k = -3; k <= 3; k++) y += (4 - Math.abs(k)) * M.placeY(L0, v, x + k * 19, o).y; return y / 16; };
    const teile = (i, x, o) => { const v = L0.vehicles[i], n = v.key === "gelenkbus" ? 2 : v.key === "tram" ? 5 : 1, l = v.L / n, d = v.dir, y = q => seitlich(v, q, typeof o === "function" ? o(klemm(((x - q) * d) / v.L)) : o), R = []; for (let k = 0; k < n; k++) { const f = x - d * l * k, a = y(f), b = y(f - d * l * 0.62), p = P.ort(f - d * l * 0.5, a + (b - a) * 0.8); R.push({ x: p[0], z: p[1], w: Math.atan2(a - b, d * l * 0.62), l: l * F, b: v.W * F, y: 0, t: n > 1 ? v.key + k : v.key }); } return R; };
    const G = { P, V, welt: "strasse", text: "", runde: () => B.quelle().round };
    G.farbe = V.map((v, i) => B.farbe(i));
    /* Spurwechsel über die ganze Runde verteilt: vorne beginnt er, hinten endet er. So fährt das Fahrzeug einen Bogen, statt seitwärts zu rutschen */
    const ende = { a: null }, wechsel = (X, a, S, i, x, ov) => { if (!a || !a.sp) return ov; if (ende.a !== a) Object.assign(ende, { a, ln: M.lanesAt(X.L, S, a.sp, 1, a.lp, a.lt), x: M.posAt(X.L, S, a.sp, 1) }); const o0 = S[i].ln || 0, o1 = ende.ln[i]; if (Math.abs(o0 - o1) < 0.01) return ov; /* gemessen am gefahrenen Weg, denn kurze Fahrten sind früher fertig als die Runde */ const weit = Math.abs(ende.x[i] - S[i].x) || 1, u = klemm(Math.abs(x - S[i].x) / weit), d = klemm((0.8 * X.L.vehicles[i].L) / weit, 0, 0.5); return f => { const q = klemm((u - d * f) / (1 - d)); return misch(o0, o1, q * q * (3 - 2 * q)); }; };
    const passt = () => { const l = B.quelle().L; return l === L0 || (l && l.vehicles.length === V.length && l.length === L0.length && l.name === L0.name); };
    let L = null, Lt = -1, letzte = null, halt = null; const kipp = V.map(() => ({ z: 0, w: 0 }));
    /* Fahren wie in echt: Die Front lenkt höchstens so stark ein, wie es der gefahrene Weg erlaubt, und die Hinterachse läuft ihr nach.
       So rutscht nichts seitwärts, egal wie plötzlich die gewünschte Seite wechselt. fx = Front auf der Strasse, k = Merker des Fahrzeugs */
    const ziehe = (k, T, fx, dir) => {
      const zu = dir > 0 ? 0 : PI, z1 = T[0].z + Math.sin(T[0].w) * T[0].l / 2, ds = k.fx == null ? 99 : (fx - k.fx) * dir; if (Math.abs(ds) > 2.6 || !k.R || k.R.length !== T.length) { k.fx = fx; k.fz = z1; k.R = T.map(t => ({ x: t.x - Math.cos(t.w) * t.l * 0.22, z: t.z - Math.sin(t.w) * t.l * 0.22, w: t.w })); return T; }
      if (ds) { k.fz += klemm(z1 - k.fz, -0.4 * Math.abs(ds), 0.4 * Math.abs(ds)); k.fx = fx; } let x = k.fx, z = k.fz;
      return T.map((t, j) => { const r = k.R[j], ab = t.l * 0.72; if (ds > 0) r.w = Math.atan2(z - r.z, x - r.x); else if (ds < 0) r.w += klemm(dreh(t.w - r.w), 0.2 * ds, -0.2 * ds); if (Math.abs(dreh(r.w - zu)) > 0.7) r.w = zu + klemm(dreh(r.w - zu), -0.7, 0.7); const c = Math.cos(r.w), s = Math.sin(r.w); r.x = x - c * ab; r.z = z - s * ab; const o = { ...t, x: x - (c * t.l) / 2, z: z - (s * t.l) / 2, w: r.w }; x -= c * t.l; z -= s * t.l; return o; });
    };
    G.lage = () => {
      const now = parent.performance.now(); if (L && (now - Lt < 3 || !passt())) return L; const neu = !L; Lt = now; const X = B.quelle(), a = X.anim, S = X.S, LV = X.L.vehicles, ids = [...new Set(X.fx.filter(f => f.type === "shake").flatMap(f => f.ids || []))];
      /* Nach einem Zusammenstoss bleiben alle kurz stehen, bis das Spiel sie zurückfährt */
      if (a) { if (a.sp) letzte = { a, S }; halt = null; } else if (ids.length && letzte && letzte.S === S && !halt) { halt = { a: letzte.a, t: now }; letzte = null; } if (halt && (now - halt.t > 1500 || S !== X.S)) halt = null;
      const h = halt && halt.a, xs = h ? M.posAt(X.L, S, h.sp, h.tEnd) : X.curPos(now), ov = h ? M.lanesAt(X.L, S, h.sp, h.tEnd, h.lp, h.lt) : X.curOv(now), fr = h ? null : B.A.frame(now), u = h ? h.tEnd : a && a.sp ? (a.dur ? Math.min(1, (now - a.t0) / a.dur) : 1) * a.tEnd : 0, da = [], ab = [];
      const s = LV.map((v, i) => {
        const f = fr && fr.vehs[i]; da[i] = fr ? !!f : !!(L && L.da[i]); ab[i] = Math.max(0, ((xs[i] - S[i].x) * v.dir) / 7.5); const T = teile(i, xs[i], wechsel(X, h || a, S, i, xs[i], ov[i] || 0)), k = kipp[i];
        /* In engen Stellen weichen grosse Fahrzeuge wie in der Draufsicht ein wenig zur Seite aus, aber nur im Fahren */
        const e = neu || k.x == null ? 1 : 1 - Math.exp((-Math.abs(xs[i] - k.x) * F) / 2.6); k.x = xs[i]; if (f) { const z = (f.f.y - M.placeY(X.L, v, xs[i], ov[i]).y) * F, w = dreh(f.ang - (v.dir > 0 ? 0 : PI)); k.z += (z - k.z) * e; k.w += (w - k.w) * e; }
        if (T.length === 1 && (Math.abs(k.z) > 1e-3 || Math.abs(k.w) > 1e-3)) { T[0].z += k.z; T[0].w += k.w; } return ziehe(k, T, P.ort(xs[i], 0)[0], v.dir); });
      G.hold = ids.length ? { ids, x: ids.reduce((q, i) => q + s[i][0].x, 0) / ids.length, z: ids.reduce((q, i) => q + s[i][0].z, 0) / ids.length } : null; G.anim = a ? { von: 1 } : null; G.fertig = !!X.finished;
      return (L = { s, da, ab, ov, u, c: X.L.start + X.round + u, ts: [], tr: [], nv: [] });
    };
    G.tick = () => {}; G.weg1 = i => !G.lage().da[i]; G.S = i => { const s = B.quelle().S[i] || {}; return { gone: !!s.gone, arrived: !!s.arrived, ln: s.ln || 0 }; };
    Object.defineProperty(G, "wahl", { get: () => B.wahl() }); Object.defineProperty(G, "neu", { get: () => B.neu });
    const str = [];
    G.strecke = i => { if (!passt()) return str[i] || { k: "", p: [], da: false }; const X = B.quelle(), v = X.L.vehicles[i], S = X.S[i], k = [X.round, S.x, S.ln || 0, S.arrived ? 1 : 0, S.gone ? 1 : 0].join(); if (str[i] && str[i].k === k) return str[i]; const p = []; if (!S.gone) { const e = S.arrived ? v.offX : v.goal; for (let x = S.x; v.dir > 0 ? x <= e + 0.1 : x >= e - 0.1; x += v.dir * 7.5) p.push([...P.ort(x, seitlich(v, x, S.ln || 0)), 0]); } return (str[i] = { k, p, da: !!S.arrived }); };
    G.vorschau = i => { if (!passt()) return null; const X = B.quelle(), v = X.L.vehicles[i], S = X.S[i], n = X.plan[i]; if (X.anim || X.finished || S.gone || !n || !B.zeigt(i)) return null; const ok = X.pathOk(i, n), t = teile(i, S.x + v.dir * n * FELD, X.planOv(i)), a = t[0], e = t[t.length - 1]; return { p: n > 0 ? G.strecke(i).p.slice(0, Math.round((n * FELD) / 7.5) + 1) : [], ok, farbe: ok ? G.farbe[i] : "#cf2059", text: "", ziel: { x: (a.x + e.x) / 2, z: (a.z + e.z) / 2, ang: t.length > 1 ? Math.atan2(a.z - e.z, a.x - e.x) : a.w, l: v.L * F, b: v.W * F } }; };
    G.ziel = i => { const v = L0.vehicles[i], [x, z] = P.ort(v.goal, v.dir > 0 ? M.botE(L0, v.goal) + 10 : M.topE(L0, v.goal) - 10); return { x, z, name: String(v.to || "") }; };
    const offen = c => M.dynBlocks(B.quelle().L, c).some(b => b.art === "brücke");
    G.ding = (d, LA) => { if (!passt()) return d.a === "sperre" ? { da: 0 } : {}; const X = B.quelle();
      if (d.a === "sperre") { const c = X.L.start + X.round, b = (X.L.blocks || []).find(q => q.id === d.block.id) || d.block; return { da: b.from <= c && (b.to == null || c < b.to) && !(M.clearedMask(X.S) & (1 << b.id)) ? 2 : 0 }; }
      if (d.a === "strassenklapp") { const c0 = Math.floor(LA.c + 1e-6); return { offen: misch(offen(c0) ? 1 : 0, offen(c0 + 1) ? 1 : 0, LA.c - c0) }; } return {}; };
    const DYN = L0.dyn || [], KL = P.dinge.filter(d => d.a === "strassenklapp"), zeig = (c, k, art) => M.dynState(B.quelle().L, c).find(o => o.k === k && o.art === art);
    G.bewegt = LA => { const o = []; if (!DYN.length) return o; const c0 = Math.floor(LA.c + 1e-6), u = LA.c - c0; DYN.forEach((d, k) => {
      if (d.art === "schiff") { const e = d.every, q = (((LA.c - d.t0) % e) + e) % e, dd = q > e / 2 ? q - e : q; if (LA.c < d.t0 - 4 || Math.abs(dd) > 4.5) return; KL.forEach(K => { const w = K.fluss, wo = z => { const j = klemm((z - w[0][1]) / 2, 0, w.length - 1.001), n = Math.floor(j); return [misch(w[n][0], w[n + 1][0], j - n), misch(w[n][1], w[n + 1][1], j - n)]; }, z = K.z - dd * 11, a = wo(z - 3.5), b = wo(z + 3.5), m = wo(z); o.push({ art: "schiff", k, x: (a[0] + b[0] + 2 * m[0]) / 4, z, w: Math.atan2(a[1] - b[1], a[0] - b[0]) }); }); return; }
      const a = zeig(c0, k, d.art), b = u > 0.001 ? zeig(c0 + 1, k, d.art) : a; if (!a && !b) return; const D2 = d.art === "fuss" ? 1 / d.n : 0.5, f0 = a ? a.f : b.f < 0.5 ? b.f - D2 : b.f + D2, f1 = b ? b.f : a.f > 0.5 ? a.f + D2 : a.f - D2, t = M.topE(L0, d.x), h = M.botE(L0, d.x) - t, rand = d.art === "fuss" ? 8 : 0, m = P.ort(d.x, t - rand + misch(f0, f1, u) * (h + 2 * rand)), vor = u > 0.001 || !b ? f1 >= f0 : a.down !== false; o.push({ art: d.art, k, x: m[0], z: m[1], w: vor ? PI / 2 : -PI / 2, geht: u > 0 }); }); return o; };
    G.A = { dicht: 4, weg: () => false, fertig: i => !!(B.quelle().S[i] || {}).arrived };
    G.naechstes = naechstes(G); return G;
  };

  /* ================= Strasse auf Waben ================= */
  AV.EINBAU.waben = () => {
    const X0 = B.quelle(), M = X0.E, W0 = X0.Wd, D = AV.WELTEN.einbau = { welt: "strasse", art: "waben", titel: W0.name || "" }; AV.quelle = { M, W: W0 }; AV.WPLAN.einbau = () => AV.WPLAN["strasse-waben"](D);
    const P = AV.weltplan("einbau"), W = () => B.quelle().Wd, V = W0.vehicles.map(v => ({ person: v.person, key: v.key, label: v.label, to: v.to, t: v.t, line: v.line, L: v.L * F, W: v.W * F, halte: [], pi: v.pi })), G = { P, V, welt: "strasse", text: "", runde: () => B.quelle().round };
    G.farbe = V.map((v, i) => B.farbe(i));
    const passt = () => { const w = W(); return w.vehicles.length === V.length && (w.traffic || []).length === (W0.traffic || []).length && w.name === W0.name; };
    /* Gefahrene Spur weich gerechnet: Vorder- und Hinterachse liegen auf derselben Linie, so rutscht nichts seitwärts */
    const DM = 10, spuren = new WeakMap(), aufS = (S0, mm) => { let lo = 0, hi = S0.length - 1; while (hi - lo > 1) { const k = (lo + hi) >> 1; if (S0[k].m < mm) lo = k; else hi = k; } const a = S0[lo], b = S0[hi], u = (mm - a.m) / (b.m - a.m || 1); if (u < 0) return { p: a, d: mm - a.m }; if (u > 1) return { p: b, d: mm - b.m }; return { p: { ...(u < 0.5 ? a : b), x: misch(a.x, b.x, u), y: misch(a.y, b.y, u) }, d: 0 }; },
      spurW = v => { let c = spuren.get(v); if (c && c.R === v.route) return c; const S0 = v.route.S, m0 = S0[0].m - 300, n = Math.ceil((S0[S0.length - 1].m + 300 - m0) / DM) + 1; c = { R: v.route, m0, n, b: [0, 1, -1].map(o => { let p = Array.from({ length: n }, (_, i) => { const q = aufS(S0, m0 + i * DM), l = M.lane(v, q.p, o); return [l.x + q.p.tx * q.d, l.y + q.p.ty * q.d]; }); for (let k = 0; k < 4; k++) p = p.map((_, i) => { let x = 0, y = 0, w = 0; for (let e = -3; e <= 3; e++) { const a = p[i + e]; if (a && p[i - e]) { x += a[0]; y += a[1]; w++; } } return [x / w, y / w]; }); return p; }) }; spuren.set(v, c); return c; },
      ort2 = (v, mm, o) => { const c = spurW(v), u = klemm((mm - c.m0) / DM, 0, c.n - 1.001), k = Math.floor(u), t = u - k, q = b => [misch(b[k][0], b[k + 1][0], t), misch(b[k][1], b[k + 1][1], t)], a = q(c.b[0]); if (!o) return a; const e = q(c.b[o > 0 ? 1 : 2]), w = Math.min(1, Math.abs(o)); return [misch(a[0], e[0], w), misch(a[1], e[1], w)]; },
      meter = (v, s) => { const S0 = v.route.S, st = (S0[S0.length - 1].s - S0[0].s) / (S0.length - 1), u = klemm((s - S0[0].s) / st, 0, S0.length - 1), k = Math.min(S0.length - 2, Math.floor(u)); return misch(S0[k].m, S0[k + 1].m, u - k); }, ANT = { gelenkbus: [0.56, 0.44], tram: [0.2, 0.2, 0.2, 0.2, 0.2] },
      bei = (v, s, o) => { const m0 = meter(v, s), O = typeof o === "function" ? o : () => o; let m = m0; const q = ANT[v.key] || [1]; return q.map((f, k) => { const l = f * v.L, a = P.ort(...ort2(v, m - 0.17 * l, O((m0 - m + 0.17 * l) / v.L))), b = P.ort(...ort2(v, m - 0.83 * l, O((m0 - m + 0.83 * l) / v.L))); m -= l; return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, w: Math.atan2(a[1] - b[1], a[0] - b[0]), l: l * F, b: v.W * F, y: 0, t: q.length > 1 ? v.key + k : v.key }; }); };
    /* Spurwechsel über den gefahrenen Weg verteilt: vorne beginnt er, hinten endet er */
    const ende = { a: null }, wechsel = (X, a, S, i, s, ov) => { if (!a) return ov; if (ende.a !== a) Object.assign(ende, { a, ln: M.lanesAt(X.Wd, S, a.sp, 1, X.round, a.lp, a.lt), s: M.posAt(X.Wd, S, a.sp, 1, X.round) }); const o0 = S[i].ln || 0, o1 = ende.ln[i], v = X.Wd.vehicles[i]; if (Math.abs(o0 - o1) < 0.01) return ov; const m0 = meter(v, S[i].s), weit = Math.abs(meter(v, ende.s[i]) - m0) || 1, u = klemm(Math.abs(meter(v, s) - m0) / weit), d = klemm((0.8 * v.L) / weit, 0, 0.5); return f => { const q = klemm((u - d * f) / (1 - d)); return misch(o0, o1, q * q * (3 - 2 * q)); }; };
    /* Parkplatz: wer noch nicht losgefahren ist oder dort parkiert, steht in einem Feld. Jedes Fahrzeug behält sein Feld */
    const feldVon = new Map(), lotVon = (X, i) => { const v = X.Wd.vehicles[i], s = X.S[i]; if (s.lot) return v.lotTile; if (!(v.park && s.gone)) return null; const O = X.Wd.places[v.to], d = O && M.DIR[O.side]; return d ? O.x + d[0] + "," + (O.y + d[1]) : null; };
    const platz = (X, i) => { const k = lotVon(X, i), t = k && X.Wd.tiles[k]; if (!t || t.type !== "parkplatz") { feldVon.delete(i); return null; } let f = feldVon.get(i); if (!f || f.k !== k) { const zu = [...feldVon.values()].filter(q => q.k === k).map(q => q.n); let n = 0; while (zu.includes(n)) n++; f = { k, n }; feldVon.set(i, f); } const c = P.ort(...M.center(t)), v = X.Wd.vehicles[i], oben = f.n < 5 ? -1 : 1, l = v.L * F, x = c[0] + ((f.n % 5) - 2) * 2.125, w = oben < 0 ? PI / 2 : -PI / 2; return { x, z: c[1] + oben * (0.5 + l / 2), w, l, b: v.W * F, y: 0, t: v.key }; };
    const steht = (v, q) => { const an = ANT[v.key] || [1]; let m = 0; return an.map((f, k) => { const l = f * q.l, d = q.l / 2 - m - l / 2; m += l; return { ...q, x: q.x + Math.cos(q.w) * d, z: q.z + Math.sin(q.w) * d, l, t: an.length > 1 ? v.key + k : v.key }; }); };
    const raus = [], rein = [];
    let L = null, Lt = -1, letzte = null, halt = null, hup0 = null;
    G.lage = () => {
      const now = parent.performance.now(); if (L && (now - Lt < 3 || !passt())) return L; Lt = now; const X = B.quelle(), a = X.anim, S = X.S, LV = X.Wd.vehicles, h0 = X.fx.find(f => f.type === "hup" && f.ids);
      /* Nach einem Zusammenstoss kurz stehen bleiben, dann rollen alle an den Anfang der Runde zurück */
      if (a) { letzte = { a, S }; halt = null; } else if (h0 && h0 !== hup0 && letzte && letzte.S === S) { hup0 = h0; halt = { a: letzte.a, t: now, ids: h0.ids }; letzte = null; } if (halt && (now - halt.t > 1600 || S !== letzteS)) halt = null; letzteS = S;
      const A = a || (halt && halt.a), zur = halt ? klemm((now - halt.t - 1100) / 450) : 0, tE = A ? A.tEnd : 0, t = a ? (a.dur ? Math.min(1, (now - a.t0) / a.dur) : 1) * tE : halt ? tE * (1 - zur * zur * (3 - 2 * zur)) : 0;
      const ss = A ? M.posAt(X.Wd, S, A.sp, t, X.round) : S.map(s => s.s), ov = A ? M.lanesAt(X.Wd, S, A.sp, t, X.round, A.lp, A.lt) : S.map(s => s.ln || 0), da = [], ab = [];
      const s = LV.map((v, i) => { const st = S[i], q = platz(X, i), fahrt = bei(v, ss[i], wechsel(X, A, S, i, ss[i], ov[i])); da[i] = !!q || !(st.gone || st.lot); ab[i] = Math.max(0, (ss[i] - st.s) * 4);
        if (!q) { rein[i] = null; return fahrt; }
        if (st.lot && A && A.sp[i] > 0) { let m = raus[i]; if (!m || m.a !== A) { const z1 = bei(v, st.s + A.sp[i], 0), f = front(q); const b = front(z1[0]), w1 = z1[0].w, gerade = Math.min(q.l * 1.1, hyp(b[0] - f[0], b[1] - f[1]) * 0.45), sp = spur([[f[0] - Math.cos(q.w) * q.l * 1.1, f[1] - Math.sin(q.w) * q.l * 1.1]], f, q.w, [b[0] - Math.cos(w1) * gerade, b[1] - Math.sin(w1) * gerade], w1); sp.p.push(b); sp.bis += gerade; sp.c.push(sp.bis); m = raus[i] = { a: A, z1, q: sp }; } const u = klemm(t); return raus1(m.q, q.w, u * u * (3 - 2 * u), m.z1); }
        if (st.gone) { let m = rein[i]; if (!m || m.k !== q.x + "," + q.z) { const war = L && L.da[i] && L.s[i]; if (war && hyp(war[0].x - q.x, war[0].z - q.z) < 26) { const w = war[0], f = front(w); m = { t: now, z1: war, q: spur([[f[0] - Math.cos(w.w) * v.L * F * 1.1, f[1] - Math.sin(w.w) * v.L * F * 1.1]], f, w.w, front(q), q.w) }; } else m = { t: -1e9 }; m.k = q.x + "," + q.z; rein[i] = m; } const u = klemm((now - m.t) / 900); if (u < 1) return reihe(v, m.q, u * u * (3 - 2 * u), m.z1); }
        return steht(v, q); });
      const TV = X.Wd.traffic || [], N = X.NST, ns = TV.length ? (A ? M.npcPos(N, A.nsp || [], t, A.T) : N.map(q => q.s)) : [], TR = X.Wd.trains || [], ts = TR.length ? M.trainsAt(X.Wd, X.round, t, A ? A.T : 1) : [], ids = halt ? halt.ids : [];
      G.hold = ids.length && now - halt.t < 1100 ? { ids, x: ids.reduce((q, i) => q + s[i][0].x, 0) / ids.length, z: ids.reduce((q, i) => q + s[i][0].z, 0) / ids.length } : null; G.anim = A ? { von: 1 } : null; G.fertig = !!X.finished;
      return (L = { s, da, ab, ov, u: t, c: X.Wd.start + X.round + t, ts, tr: ts.map((q, j) => (q > TR[j].sIn - 12 && q - TR[j].L / 30 < TR[j].sOut + 12 ? q : null)), nv: TV.map((v, j) => (N[j] && M.npcActive(N[j]) ? bei(v, ns[j], 0) : null)) });
    }; let letzteS = null;
    G.tick = () => {}; G.weg1 = i => !G.lage().da[i]; G.S = i => { const s = B.quelle().S[i] || {}; return { gone: !!s.gone, arrived: !!s.arrived, ln: s.ln || 0 }; };
    Object.defineProperty(G, "wahl", { get: () => B.wahl() }); Object.defineProperty(G, "neu", { get: () => B.neu });
    const nr = new WeakMap(); let nz = 0; const id = o => nr.get(o) || (nr.set(o, ++nz), nz), str = [];
    G.strecke = i => { if (!passt()) return str[i] || { k: "", p: [], da: false }; const X = B.quelle(), v = X.Wd.vehicles[i], S = X.S[i], k = [X.round, S.s, S.ln || 0, id(v.route), S.arrived ? 1 : 0, S.gone ? 1 : 0].join(); if (str[i] && str[i].k === k) return str[i]; const p = []; if (!S.gone) { const e = S.arrived ? (v.offS != null ? v.offS : S.s) : v.goal; for (let s = S.s; s <= e + 0.01; s += 0.25) p.push([...P.ort(...ort2(v, meter(v, s), S.ln || 0)), 0]); } return (str[i] = { k, p, da: !!S.arrived }); };
    G.vorschau = i => { if (!passt()) return null; const X = B.quelle(), v = X.Wd.vehicles[i], S = X.S[i], n = X.plan[i]; if (X.anim || halt || X.finished || S.gone || S.arrived || !n || !B.zeigt(i)) return null; const o = n > 0 ? X.planLn[i] || 0 : S.ln || 0, ok = M.bodyAt(v, S.s + n, o).ok !== false, t = bei(v, S.s + n, o), a = t[0], e = t[t.length - 1]; return { p: n > 0 ? G.strecke(i).p.slice(0, Math.round(n * 4) + 1) : [], ok, farbe: ok ? G.farbe[i] : "#cf2059", text: "", ziel: { x: (a.x + e.x) / 2, z: (a.z + e.z) / 2, ang: t.length > 1 ? Math.atan2(a.z - e.z, a.x - e.x) : a.w, l: v.L * F, b: v.W * F } }; };
    /* Bei Aufträgen wechselt das Ziel laufend, dort steht keine Fahne */
    G.ziel = i => { if (W0.jobs) return null; const v = W0.vehicles[i], [x, z] = P.ort(...ort2(v, meter(v, v.goal), 0)); return { x, z, name: String(v.to || "") }; };
    let zuT = null, zu = null; const offen = c => M.dynState(W(), c).some(o => o.art === "brücke");
    G.ding = (d, LA) => { if (!passt()) return d.a === "sperre" ? { da: 0 } : {}; const X = B.quelle();
      if (d.a === "sperre") { const c = X.Wd.start + X.round, b = (X.Wd.blocks || []).find(q => q.id === d.block.id) || d.block; return { da: b.from <= c && (b.to == null || c < b.to) && !(M.clearedMask(X.S) & (1 << b.id)) ? 2 : 0 }; }
      if (d.a === "strassenklapp") { const c0 = Math.floor(LA.c + 1e-6); return { offen: misch(offen(c0) ? 1 : 0, offen(c0 + 1) ? 1 : 0, LA.c - c0) }; }
      if (d.a === "schranke") { if (zuT !== LA) { zuT = LA; zu = LA.ts.length ? M.closedCrossings(X.Wd, LA.ts) : new Set(); } return { zu: zu.has(d.key) }; } return {}; };
    const DYN = W0.dyn || [], zeig = (c, k, art) => M.dynState(W(), c).find(o => o.k === k && o.art === art);
    G.bewegt = LA => { const o = []; if (!DYN.length || !passt()) return o; const c0 = Math.floor(LA.c + 1e-6), u = LA.c - c0; DYN.forEach((d, k) => { const a = zeig(c0, k, d.art), b = u > 0.001 ? zeig(c0 + 1, k, d.art) : a; if (!a && !b) return;
      if (d.art === "schiff") { const i0 = a ? a.idx : b.idx - b.dir, i1 = b ? b.idx : a.idx + a.dir, i = misch(i0, i1, u), Q = (d.path || (a || b).path).map(p => P.ort(...M.center({ x: p[0], y: p[1] }))), n = Q.length, pk = j => { if (n < 2) return [Q[0][0], Q[0][1] + j * 10]; const e = klemm(Math.floor(j), 0, n - 2), g = j - e; return [misch(Q[e][0], Q[e + 1][0], g), misch(Q[e][1], Q[e + 1][1], g)]; }, w = j => { let x = 0, z = 0; for (let e = -2; e <= 2; e++) { const p = pk(j + e * 0.2); x += p[0] / 5; z += p[1] / 5; } return [x, z]; }, v = w(i + 0.3), h = w(i - 0.3); o.push({ art: "schiff", k, x: (v[0] + h[0]) / 2, z: (v[1] + h[1]) / 2, w: Math.atan2(v[1] - h[1], v[0] - h[0]) + ((a || b).dir < 0 ? PI : 0) }); return; }
      const T = W().tiles[d.x + "," + d.y]; if (!T) return; const D2 = d.art === "fuss" ? 1 / (d.n || 4) : 0.5, f0 = a ? a.f : b.f < 0.5 ? b.f - D2 : b.f + D2, f1 = b ? b.f : a.f > 0.5 ? a.f + D2 : a.f - D2, m = P.ort(...M.center(T)), e = T.arms[1] || T.arms[0], n = Math.atan2(M.UV[e][1], M.UV[e][0]) + PI / 2, h = M.STREETS[T.kind].w * F + 1.2, q = (misch(f0, f1, u) - 0.5) * h * (d.art === "fels" ? 1.4 : 1); o.push({ art: d.art, k, x: m[0] + Math.cos(n) * q, z: m[1] + Math.sin(n) * q, w: f1 >= f0 ? n : n + PI, geht: u > 0 }); }); return o; };
    G.A = { dicht: 4, verkehrV: (W0.traffic || []).map(v => ({ key: v.key, L: v.L * F, W: v.W * F, t: v.t })), weg: () => false, fertig: i => !!(B.quelle().S[i] || {}).arrived };
    if ((W0.trains || []).length) G.A.zug = (j, s) => { const v = W().trains[j], S0 = v.route.S, R = [], q = k => { const a = M.sample(v.route, klemm(k, S0[0].s, S0[S0.length - 1].s)), d = k - a.s; return P.ort(a.x + a.tx * d * 30, a.y + a.ty * d * 30); }, l = v.L / 90; let a = s; for (let k = 0; k < 3; k++) { const A1 = q(a - l * 0.18), B1 = q(a - l * 0.82); R.push({ x: (A1[0] + B1[0]) / 2, z: (A1[1] + B1[1]) / 2, w: Math.atan2(A1[1] - B1[1], A1[0] - B1[0]), l: l * 30 * F - 0.25, b: 2.9, y: 0, t: k ? "wagen" : "lok" }); a -= l; } return R; };
    G.naechstes = naechstes(G); return G;
  };

  /* ================= Zug, Schiff und Flug ================= */
  /* Bewegung und Anzeige kommen aus weltspiel.js (AV.WART), der Spielstand g immer aus dem Spiel */
  const motorwelt = art => () => {
    const X = B.quelle, X0 = X(), M = X0.E, L = X0.L, N = X0.N, D = AV.WELTEN.einbau = { welt: art, art: L.form || "kachel", titel: L.name || "" }; AV.quelle = { M, L, N }; AV.WPLAN.einbau = () => AV.WPLAN[art](D);
    const P = AV.weltplan("einbau"), G = { P, welt: art, text: "", runde: () => X().g.round }, A = AV.WART[art](P, G), V = A.V, start = L.start || 0; G.A = A; G.V = V; V.forEach(v => { v.t = v.t || {}; }); G.farbe = V.map((v, i) => B.farbe(i));
    const plan0 = B.A.schluessel3d(); let nOk = N; const passt = () => { const n = X().N; if (n === nOk) return true; if (B.A.schluessel3d() !== plan0) return false; nOk = n; return true; }, merk = new WeakMap(); let lauf = null, halt = null, gL = null, LR = null, LRk = "", evL = null;
    const lageBei = (z, u) => ({ s: V.map((v, i) => z.bild(i, u)), ab: V.map((v, i) => Math.max(0, z.fort(i, u)) * (A.dicht || 1)), da: V.map((v, i) => !A.weg(i)), ov: V.map(() => 0), u, c: start + G.runde() + u, ts: [], tr: [], nv: [] });
    const ruhe = () => { const k = B.neu + "|" + G.runde(); if (LR && LRk === k) return LR; LRk = k; return (LR = { s: V.map((v, i) => A.ruhe(i)), ab: V.map(() => 0), da: V.map((v, i) => !A.weg(i)), ov: V.map(() => 0), u: 0, c: start + G.runde(), ts: [], tr: [], nv: [] }); };
    const uebernimm = q => { const m = merk.get(q); if (m) A.stelle({ ...m, g: q }); else A.folge(q); gL = q; LR = null; };
    uebernimm(X0.g);
    /* Mit dem Spiel Schritt halten: neue Runde beginnt, Runde ist fertig, «Runde zurück», Stand von der Spielleitung */
    const folge = now => {
      const q = X(), a = q.anim;
      if (a && (!lauf || lauf.a !== a)) { if (lauf && !lauf.z.crash && q.g !== lauf.a.vor) lauf.z.ende(); halt = null; merk.set(a.vor, A.schnapp()); A.folge(q.g); lauf = { a, z: A.runde(a.sp.slice()) }; gL = q.g; LR = null; }
      if (!a && lauf) { const { z } = lauf; if (z.crash) { halt = { z, t: now, ids: z.crash.ids }; uebernimm(q.g); } else { if (q.g !== lauf.a.vor) z.ende(); A.folge(q.g); gL = q.g; LR = null; } lauf = null; }
      if (!a && q.g !== gL) { halt = null; uebernimm(q.g); }
      if (halt && now - halt.t > 1700) halt = null;
      if (q.ev !== evL) { evL = q.ev; G.text = (evL || []).map(e => A.sag(e)).filter(Boolean).join(" "); }
    };
    let L1 = null, Lt = -1, phase = null; const hoehe = [], kurs = [], ort = [], rest = [];
    G.lage = () => {
      const now = parent.performance.now(); if (L1 && (now - Lt < 3 || !passt())) return L1; const dt = Lt < 0 ? 9 : Math.min(0.1, (now - Lt) / 1000); Lt = now; folge(now); const sanft = p => p * p * (3 - 2 * p); let l;
      if (lauf) l = lageBei(lauf.z, sanft(klemm((now - lauf.a.t0) / lauf.a.dur)) * lauf.z.tE); else if (halt) l = lageBei(halt.z, halt.z.tE * (1 - sanft(klemm((now - halt.t - 1150) / 550)))); else l = ruhe();
      /* Flughöhe: steigen und sinken ohne Sprung, auch wenn die Warteschlaufe beginnt oder der Weg länger wird */
      if (art === "flug") l = { ...l, s: l.s.map((s, i) => s.map(q => { const y0 = hoehe[i], y = y0 == null || !l.da[i] ? q.y : y0 + klemm(q.y - y0, -20 * dt, 20 * dt); hoehe[i] = y; return y === q.y ? q : { ...q, y }; })) };
      /* Neues Ziel im Stand oder Wechsel zwischen Fahrt und Halt: Die Spur liegt etwas anders. Der Unterschied gleitet in 0,7 s weg, statt zu springen */
      if (art === "schiff") { const ph = lauf ? lauf.z : halt ? halt.z : LR, neu = ph !== phase; phase = ph; l = { ...l, s: l.s.map((s, i) => { const q = s[0], p = ort[i], r = rest[i] || (rest[i] = { x: 0, z: 0, t: -9e9 }); if (!l.da[i]) { ort[i] = null; r.t = -9e9; return s; } if (neu && p) { const dx = p.x - q.x, dz = p.z - q.z, d = hyp(dx, dz); if (d > 0.1 && d < 4) Object.assign(r, { x: dx, z: dz, t: now }); else r.t = -9e9; } const u = klemm((now - r.t) / 700), k = 1 - sanft(u), x = q.x + r.x * k, z = q.z + r.z * k; ort[i] = { x, z }; return k <= 0 ? s : [{ ...q, x, z }, ...s.slice(1)]; }) }; }
      /* Wenden am Ende des Wegs: Schiff und Flugzeug drehen sich, statt umzuspringen */
      if (art !== "bahn") l = { ...l, s: l.s.map((s, i) => { const q = s[0], w0 = kurs[i], d = w0 == null || !l.da[i] ? 0 : dreh(q.w - w0), w = w0 == null || !l.da[i] || Math.abs(d) <= 7.5 * dt ? q.w : w0 + klemm(d, -5 * dt, 5 * dt); kurs[i] = w; return w === q.w ? s : [{ ...q, w }]; }) };
      const an = halt && now - halt.t < 1150 ? halt.ids : []; G.hold = an.length ? { ids: an, x: an.reduce((s, i) => s + l.s[i][0].x, 0) / an.length, z: an.reduce((s, i) => s + l.s[i][0].z, 0) / an.length } : null; G.anim = lauf || halt ? { von: 1 } : null; G.fertig = !!X().finished; return (L1 = l);
    };
    G.tick = () => {}; G.weg1 = i => !G.lage().da[i]; G.S = i => ({ gone: A.weg(i), arrived: A.fertig(i), ln: 0 });
    Object.defineProperty(G, "wahl", { get: () => B.wahl() }); Object.defineProperty(G, "neu", { get: () => B.neu });
    const str = []; let nr = 0; G.strecke = i => { const s = str[i], k = (lauf ? "f" : B.neu) + "|" + G.runde(); if (s && (s.kk === k || lauf || !passt())) return s; const p = A.weg(i) ? [] : A.strecke(i), h = JSON.stringify(p.map(q => q.map(x => Math.round(x * 20)))); if (s && s.h === h) { s.kk = k; return s; } return (str[i] = { kk: k, h, k: "s" + ++nr, p, da: A.fertig(i) }); };
    G.vorschau = i => { if (!passt() || lauf || halt || G.fertig || A.weg(i) || A.fertig(i) || !B.zeigt(i)) return null; const v = X().plan(i); if (!v) return null; const q = A.vorschau(i, v), S = G.strecke(i).p, p = S.slice(0, Math.max(1, Math.round(q.n * (A.dicht || 1))) + 1), e = p[p.length - 1], w0 = p[p.length - 2]; if (!e || !w0) return null; return { p, ok: q.ok, farbe: q.ok ? G.farbe[i] : "#cf2059", text: "", ziel: { x: e[0], z: e[1], ang: Math.atan2(e[1] - w0[1], e[0] - w0[0]), l: 1.6, b: V[i].W } }; };
    const ZI = V.map((v, i) => { if (v.ks) return null; const S = P.texte.find(t => t.t === v.to) || P.dinge.find(d => (d.name === v.to || d.ort === v.to) && d.x != null); if (S) return { x: S.x, z: S.z, name: v.to }; const p = A.strecke(i), e = p[p.length - 1]; return e ? { x: e[0], z: e[1], name: v.to } : null; }); G.ziel = i => ZI[i];
    G.ding = (d, LA) => { if (d.a === "stoer") { const r = G.runde(), s = d.st, bis = s.bis == null ? 1e9 : s.bis; return { da: r >= s.von && r < bis ? 2 : s.von - r <= 3 && r < s.von ? 1 : 0 }; } return A.ding(d, LA); }; G.bewegt = LA => (A.bewegt ? A.bewegt(LA) : []);
    G.naechstes = (x, z, r) => { const l = G.lage(); let b = -1, d = r; V.forEach((v, i) => { if (!l.da[i]) return; l.s[i].forEach(p => { const c = Math.cos(p.w), s = Math.sin(p.w), a = Math.max(0, Math.abs((x - p.x) * c + (z - p.z) * s) - p.l / 2), q = Math.max(0, Math.abs(-(x - p.x) * s + (z - p.z) * c) - p.b / 2), e = hyp(a, q); if (e < d) { d = e; b = i; } }); }); return b; };
    /* Tippen auf Signal, Weiche, Schleuse oder Brücke: Das Spiel entscheidet, ob es geht */
    G.tippe = (x, z, r) => { if (lauf || halt || G.fertig || !passt() || !B.tue) return false; let b = null, d = r; P.dinge.forEach(q => { const w = { signal: 0.9, weiche: 1.3, schleuse: 4, klappbruecke: 3 }[q.a]; if (!w) return; const e = Math.max(0, hyp(q.x - x, q.z - z) - w) + (q.a === "weiche" ? 0.3 : 0); if (e < d) { d = e; b = q; } }); if (!b) return false; const c = A.tippbar(b); if (!c) return false; if (c.waehle != null) { B.waehle(c.waehle); return true; } B.tue(c); if (c[0] === "Z") B.waehle(+c[1]); return true; };
    G.knoepfe = i => (lauf || halt || G.fertig || !V[i] || A.weg(i) || !passt() ? [] : A.knoepfe(i)); return G;
  };
  AV.EINBAU.bahn = motorwelt("bahn"); AV.EINBAU.schiff = motorwelt("schiff"); AV.EINBAU.flug = motorwelt("flug");

  /* ================= Start ================= */
  (async () => { try {
    const G = AV.EINBAU[B.art]();
    /* Fahrzeug mit eingescannter Zeichnung */ G.bild = i => { const f = B.A.info(i); return f && f.look && f.look.url; };
    /* Mitspielende: Die Fahrt endet einen Augenblick, bevor der neue Stand der Spielleitung da ist. Bis dahin (höchstens 0,5 s) bleibt das letzte Bild stehen, sonst springt alles kurz zurück */
    { const roh = G.lage, r = { bild: null, runde: -1, t: 0 }; G.lage = () => { const X = B.quelle(), n = G.runde(), jetzt = performance.now(); if (B.A.netMode() !== "player") return roh(); if (X.anim) { r.runde = n; r.t = jetzt; return (r.bild = roh()); } if (r.bild && n === r.runde && jetzt - r.t < 500) return r.bild; r.bild = null; return roh(); }; }
    const P = G.P, breit = P.x1 - P.x0, tief = P.z1 - P.z0, gross = klemm(Math.max(breit, tief * 1.1) * 0.95, 30, 74); AV.spielstand = G;
    G.ansichten = O => { const s = sitze(O), wo = () => O.fz[G.wahl] || O.fz[0], klein = Math.max(breit, tief) < 110, c = wo(); if (!klein && c) Object.assign(O.ansichten.welt[1], { x: c.x, z: c.z }); O.ansichten.welt[1].d = gross; if (P.strecke) { O.ansichten.welt[1].a = 0.16; O.ansichten.welt[1].d = klemm(breit * 0.78, 40, 74); O.ansichten.welt[1].z = P.ort(0, 0)[1]; } O.ansichten.ganz = ["Ganze Karte", { a: 0, h: 1.0, d: Math.max(breit * 0.95, tief * 1.5) + 8, x: (P.x0 + P.x1) / 2, y: 0, z: (P.z0 + P.z1) / 2 }]; O.ansichten.folge = ["Folgen", { a: 0.42, h: 0.5, d: 30, y: 1 }, () => { const c = wo(); return [c.x, Math.max(0, c.y || 0), c.z]; }]; O.ansichten.sitz = ["Fahrersitz", null, () => s(O.fz[G.wahl] ? G.wahl : 0)]; };
    AV.PLAETZE.einbau = { form: 1, spiel: "einbau", welt: "gesamt", art: "kachel", name: G.P.titel, bau: AV.PLAETZE[Object.keys(AV.PLAETZE).find(k => AV.PLAETZE[k].welt)].bau, zStreif: 64, dmax: Math.max(170, breit * 1.2, tief * 1.8), rand: P.x1 + 24, nord: -P.z0 + 14, xm: P.x1 + 6, z: [P.z0 - 4, 20] };
    const l = await AV.platz("einbau"), { O, cam, K } = l, p = new T.Vector3(); O.innen = l.sitzt;
    O.tipp = (x, y) => { p.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2, 0.5).unproject(cam).sub(cam.position); if (p.y > -0.01) return; const t = (0.9 - cam.position.y) / p.y, r = Math.max(1.5, K.d * 0.03), i = G.naechstes(cam.position.x + p.x * t, cam.position.z + p.z * t, G.tippe ? 0.7 : r); if (i < 0 && G.tippe) { const k = cam.position.x + p.x * t, m = cam.position.z + p.z * t, j = G.tippe(k, m, r) ? -1 : G.naechstes(k, m, r); if (j >= 0) B.waehle(j); return; } if (i >= 0) B.waehle(i); };
    /* Namen mit Sprechblasen aus dem Spiel */
    const nam = [...document.querySelectorAll("#namen b")]; setInterval(() => { if (!O.ruht) nam.forEach((e, i) => { const t = B.name(i); if (e.textContent !== t) e.textContent = t; }); }, 400);
    /* Übersicht: die Karte rückt nach, wenn ein Fahrzeug ausserhalb des Bildes gewählt wird */
    let sicht = "welt", war = B.wahl(); const hin = c => { if (c) Object.assign(l.W, { x: klemm(c.x, P.x0, P.x1), z: klemm(c.z, P.z0, P.z1) }); }; setInterval(() => { const i = B.wahl(); if (O.ruht || i === war) return; war = i; const c = O.fz[i]; if (sicht === "welt" && c && hyp(c.x - l.W.x, c.z - l.W.z) > l.W.d * 0.28) hin(c); }, 250);
    window.__av3dRahmen = { sicht: k => { if (k === sicht && k !== "welt") return l.gehZu(k, true); if (k === sicht && k === "welt" && window.__av3dRahmen.einmal) return; window.__av3dRahmen.einmal = 1; sicht = k; const c = O.fz[B.wahl()]; if (k === "welt" && c && Math.max(breit, tief) >= 110) Object.assign(O.ansichten.welt[1], { x: c.x, z: c.z }); l.gehZu(k, true); }, ruhe: an => { if (an === !!O.ruht) return; O.ruht = an; if (!an) l.weiter(); }, stelle: z => l.wet.stelle(z), knoepfe: i => (G.knoepfe ? G.knoepfe(i) : []), l, G };
    B.bereit(window.__av3dRahmen);
  } catch (e) { B.fehler(e, window); throw e; } })();
})();
