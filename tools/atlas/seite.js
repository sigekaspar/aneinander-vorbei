/* Testseite «Atlas»: Karte aus echten Linien, Blatt für Blatt auf dem Gerät gebaut. Lädt nichts nach. */
(async () => {
  const $ = id => document.getElementById(id), INK = "#1d1d1d", BL = KERN.BLATT;
  const M = { start: performance.now(), blaetter: 0, zeit: 0, max: 0, warten: 0, wartezeit: 0, stueck: 0, stueckZeit: 0, stueckMax: 0, lang: 0 };
  /* ---------- Daten ---------- */
  if (typeof DecompressionStream !== "function") { $("strasse").textContent = "Dieser Browser ist zu alt für den Test."; $("ziel").textContent = "Bitte Chrome oder Firefox aktualisieren."; return; }
  const zip = Uint8Array.from(atob(DATEN), c => c.charCodeAt(0));
  const roh = new Uint8Array(await new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  const D = KERN.gitter(KERN.lies(roh));
  M.lesen = performance.now() - M.start;
  document.fonts && document.fonts.load('20px "Patrick Hand"').then(() => stuecke.clear());
  /* ---------- Raster und Blätter ---------- */
  let form = false, m = 13.05, R, f, stand = 0;
  const blaetter = new Map(), stuecke = new Map();
  const nr = (a, b) => a * 1000 + b;
  let arbeiter = null;
  const haupt = q => fertig({ ...KERN.blatt(D, R, q.m, q.sx, q.sy), stand: q.stand, zeit: 0 });
  try {
    const code = $("kern").textContent + ';let D,R,W;onmessage=e=>{const q=e.data;if(q.roh){D=KERN.gitter(KERN.lies(q.roh));return}if(!R||W!==q.wabe){R=KERN.raster(q.wabe);W=q.wabe}const t=performance.now(),b=KERN.blatt(D,R,q.m,q.sx,q.sy);b.stand=q.stand;b.zeit=performance.now()-t;postMessage(b)}';
    arbeiter = new Worker(URL.createObjectURL(new Blob([code], { type: "text/javascript" })));
    arbeiter.onmessage = e => fertig(e.data);
    arbeiter.onerror = () => { arbeiter = null; blaetter.forEach((b, k) => b.da || blaetter.delete(k)); };
    arbeiter.postMessage({ roh });
  } catch (e) { arbeiter = null; }
  function fertig(b) {
    if (b.stand !== stand) return;
    M.blaetter++; M.zeit += b.zeit; M.max = Math.max(M.max, b.zeit);
    b.T = new Map(b.kacheln.map(t => [t.k, t])); b.da = true; b.zuletzt = performance.now();
    blaetter.set(nr(b.sx, b.sy), b);
    /* Bildstücke, die auf dieses Blatt gewartet haben, neu zeichnen */
    stuecke.forEach(s => { if (s.fehlt && s.fehlt.has(nr(b.sx, b.sy))) s.alt = true; });
  }
  const blattVon = k => { const [s, z] = R.sz(k); return nr(Math.floor(s / BL), Math.floor(z / BL)); };
  const kachel = k => { const b = blaetter.get(blattVon(k)); return b && b.da ? b.T.get(k) || null : undefined; };
  const boden = k => { const [s, z] = R.sz(k), a = Math.floor(s / BL), c = Math.floor(z / BL), b = blaetter.get(nr(a, c)); return b && b.da ? b.boden[(z - c * BL) * BL + s - a * BL] : 0; };
  let spalten = 0, zeilen = 0;
  const gueltig = (a, b) => a >= 0 && b >= 0 && a < spalten && b < zeilen;
  function brauche(x0, y0, x1, y1, W) { for (let a = Math.floor(x0 / 150 / BL); a <= Math.floor(x1 / 150 / BL); a++) for (let b = Math.floor(y0 / R.RH / BL); b <= Math.floor(y1 / R.RH / BL); b++) if (gueltig(a, b)) W.add(nr(a, b)); }
  let gewollt = 0; /* Blätter, die jetzt gebraucht werden und noch fehlen */
  function ladeBlaetter() {
    const W = new Set(), h = [ansicht.w / 2 / z, ansicht.h / 2 / z], v = akt();
    brauche(cam.x - h[0], cam.y - h[1], cam.x + h[0], cam.y + h[1], W);
    const p = punkt(v, v.s); brauche(p.x - 600, p.y - 600, p.x + 600, p.y + 600, W);
    if (sicht !== "oben") { const w = 1200 * ((raum ? raum.weit : 3) + 3); brauche(p.x - w, p.y - w, p.x + w, p.y + w, W); }
    [12, 30, 48].forEach(n => { const k = v.K[Math.min(v.K.length - 1, v.i + n)]; W.add(blattVon(k)); });
    brauche(cam.x - h[0] - 1500, cam.y - h[1] - 1500, cam.x + h[0] + 1500, cam.y + h[1] + 1500, W);
    let offen = 0; blaetter.forEach(b => b.da || offen++);
    for (const k of W) {
      const b = blaetter.get(k);
      if (b) { b.zuletzt = performance.now(); continue; }
      const sx = Math.floor(k / 1000), sy = k % 1000;
      if (!gueltig(sx, sy) || offen >= (arbeiter ? 3 : 1)) continue;
      offen++; blaetter.set(k, { da: false, sx, sy, zuletzt: performance.now() });
      const q = { stand, wabe: form, m, sx, sy };
      if (arbeiter) arbeiter.postMessage(q); else setTimeout(() => q.stand === stand && haupt(q), 0);
    }
    gewollt = 0; W.forEach(k => { const b = blaetter.get(k); if (gueltig(Math.floor(k / 1000), k % 1000) && !(b && b.da)) gewollt++; });
    if (blaetter.size > W.size + 3) [...blaetter].filter(([k, b]) => b.da && !W.has(k)).sort((a, b) => a[1].zuletzt - b[1].zuletzt).slice(0, blaetter.size - W.size - 3).forEach(([k]) => blaetter.delete(k));
  }
  /* ---------- Fahrzeuge ---------- */
  const ORTE = [["Thun Bahnhof", 7.6297, 46.7549], ["Spiez Bahnhof", 7.68, 46.6864], ["Thun Altstadt", 7.6281, 46.7598], ["Steffisburg", 7.6354, 46.7775], ["Hünibach", 7.6484, 46.7471], ["Oberhofen", 7.6687, 46.7314], ["Gunten", 7.7016, 46.7135], ["Heiligenschwendi", 7.6846, 46.7504], ["Goldiwil", 7.664, 46.7632], ["Thierachern", 7.575, 46.7543], ["Amsoldingen", 7.5815, 46.7281], ["Einigen", 7.6466, 46.7107], ["Faulensee", 7.6994, 46.6779], ["Wimmis", 7.6368, 46.6734], ["Reutigen", 7.6237, 46.6943]].map(([n, l, b]) => {
    const p = (b * 3600 - 169028.66) / 1e4, q = (l * 3600 - 26782.5) / 1e4;
    return { n, x: 2600072.37 + 211455.93 * q - 10938.51 * q * p - 0.36 * q * p * p - D.x0, y: D.ho - (1200147.07 + 308807.95 * p + 3745.25 * q * q + 76.63 * p * p - 194.56 * q * q * p + 119.79 * p ** 3 - D.y0) };
  });
  const ort = n => ORTE.find(o => o.n === n);
  const FZ = [
    { name: "Anna", typ: "auto", L: 52, max: 120, darf: 5, start: "Thun Bahnhof", ziel: ort("Spiez Bahnhof"), farbe: "#ff5a4e" },
    { name: "Beat", typ: "bus", L: 115, max: 80, darf: 4, start: "Spiez Bahnhof", ziel: ort("Thun Bahnhof"), farbe: "#3aa0ff" },
    { name: "Lia", typ: "velo", L: 21, max: 20, darf: 6, start: "Oberhofen", ziel: ort("Thun Altstadt"), farbe: "#41c46a" }
  ];
  FZ.forEach(v => { v.bild = new Image(); v.bild.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(FZBILD[v.typ]); v.v = 0; v.faehrt = false; v.lenk = null; });
  let nun = 0; const akt = () => FZ[nun], RAFFER = [1, 5, 20]; let raffer = 1;
  const erlaubt = (v, k) => k <= v.darf && !(k === 0 && v.typ === "velo");
  /* Netz der echten Strassen */
  const knoten = new Map(), kn = (x, y) => x * 100000 + y, enden = D.L.map(e => { const p = e.p, n = p.length; return [kn(p[0], p[1]), kn(p[n - 2], p[n - 1])]; });
  D.L.forEach(e => { if (e.k < 7) enden[e.nr].forEach(k => (knoten.get(k) || knoten.set(k, []).get(k)).push(e)); });
  /* zusammenhängendes Netz je Fahrzeug: Ziele auf Inseln, die nur ein Fussweg verbindet, gelten nicht */
  FZ.forEach(v => {
    const el = new Map(), wurzel = k => { while (el.get(k) !== k) { el.set(k, el.get(el.get(k))); k = el.get(k); } return k; }, zahl = new Map();
    const L = D.L.filter(e => e.k < 7 && erlaubt(v, e.k));
    L.forEach(e => enden[e.nr].forEach(k => el.has(k) || el.set(k, k))); L.forEach(e => el.set(wurzel(enden[e.nr][0]), wurzel(enden[e.nr][1])));
    L.forEach(e => { const w = wurzel(enden[e.nr][0]); zahl.set(w, (zahl.get(w) || 0) + 1); });
    const gross = [...zahl].sort((a, b) => b[1] - a[1])[0][0]; v.netz = new Uint8Array(D.L.length); L.forEach(e => { if (wurzel(enden[e.nr][0]) === gross) v.netz[e.nr] = 1; });
  });
  function naechste(v, x, y) {
    for (const r of [60, 200, 600, 2000]) {
      let best = null, bd = r;
      D.linien(x - r, y - r, x + r, y + r).forEach(e => {
        if (!v.netz[e.nr] || e.box[0] > x + bd || e.box[2] < x - bd || e.box[1] > y + bd || e.box[3] < y - bd) return;
        let s = 0;
        for (let j = 2; j < e.p.length; j += 2) {
          const ax = e.p[j - 2], ay = e.p[j - 1], dx = e.p[j] - ax, dy = e.p[j + 1] - ay, l = Math.hypot(dx, dy) || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (l * l))), d = Math.hypot(ax + t * dx - x, ay + t * dy - y) + (e.k === 0 ? 30 : 0);
          if (d < bd) { bd = d; best = { e, s: s + t * l, x: ax + t * dx, y: ay + t * dy }; }
          s += l;
        }
      });
      if (best) return best;
    }
    return null;
  }
  /* A* auf dem echten Netz. von: [{e, s}], nach: {e, s, x, y} → Kachelweg */
  function route(v, von, nach) {
    const dauer = (e, l) => l / Math.min(v.max, KERN.TEMPO[e.k]) , best = new Map(), vor = new Map(), H = [];
    const rein = (q, w) => { let i = H.length; H.push(null); while (i) { const o = (i - 1) >> 1; if (H[o][0] <= w) break; H[i] = H[o]; i = o; } H[i] = [w, q]; };
    const raus = () => { const o = H[0], l = H.pop(); if (H.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= l[0]) break; H[i] = H[c]; i = c; } H[i] = l; } return o; };
    const rest = k => Math.hypot(Math.floor(k / 100000) - nach.x, (k % 100000) - nach.y) / Math.min(v.max, 100);
    const setz = (k, c, a) => { if (c < (best.get(k) ?? 1e18)) { best.set(k, c); vor.set(k, a); rein(k, c + rest(k)); } };
    let ende = null, ec = 1e18;
    const schluss = (c, a) => { if (c < ec) { ec = c; ende = a; } };
    von.forEach(({ e, s }) => {
      const [a, b] = enden[e.nr];
      if (e === nach.e && (s <= nach.s || !e.ein)) schluss(dauer(e, Math.abs(s - nach.s)), { direkt: e, s });
      setz(b, dauer(e, e.len - s), { e, s, vor: null, hin: 1 }); if (!e.ein) setz(a, dauer(e, s), { e, s, vor: null, hin: 0 });
    });
    const zu = new Set();
    while (H.length) {
      const [w, k] = raus(); if (w >= ec) break; if (zu.has(k)) continue; zu.add(k);
      const c = best.get(k);
      for (const e of knoten.get(k) || []) {
        if (!erlaubt(v, e.k)) continue;
        const [a, b] = enden[e.nr], hin = a === k;
        if (!hin && e.ein && v.typ !== "velo") continue;
        if (e === nach.e) schluss(c + dauer(e, hin ? nach.s : e.len - nach.s), { e, vor: k, hin: hin ? 1 : 0, letzte: true });
        setz(hin ? b : a, c + dauer(e, e.len), { e, vor: k, hin: hin ? 1 : 0 });
      }
    }
    if (!ende) return null;
    /* Kachelweg zusammensetzen */
    const K = [], E = [], Q = [], teile = [];
    if (ende.direkt) teile.push({ e: ende.direkt, a: ende.s, b: nach.s });
    else for (let q = ende; q; ) {
      const a = q.vor == null ? q.s : q.hin ? 0 : q.e.len, b = q.letzte ? nach.s : q.hin ? q.e.len : 0;
      teile.unshift({ e: q.e, a, b }); q = q.vor == null ? null : vor.get(q.vor);
    }
    teile.forEach(({ e, a, b }) => {
      const w = KERN.weg(R, f, e), i = stelle(e, w, a), j = stelle(e, w, b);
      const hin = i <= j;
      for (let q = i; hin ? q <= j : q >= j; q += hin ? 1 : -1) {
        const k = w.K[q], ri = q === i ? null : hin ? w.Q[q] : w.Q[q + 1] && [-w.Q[q + 1][0], -w.Q[q + 1][1]];
        /* Schlaufen auf wenigen Kacheln (Spitzkehren, kleine Kreisel) abschneiden */
        let c = -1; for (let u = K.length - 1; u >= Math.max(0, K.length - 7); u--) if (K[u] === k) { c = u; break; }
        if (c >= 0) { K.length = E.length = Q.length = c + 1; } else { K.push(k); E.push(w.E[q]); Q.push(ri); }
      }
    });
    return { K, E, Q, real: teile.reduce((n, t) => n + Math.abs(t.b - t.a), 0) };
  }
  /* Nummer der Kachel auf dem Weg w bei s Metern: die nächstgelegene */
  function stelle(e, w, s) {
    if (s <= 0) return 0; if (s >= e.len) return w.K.length - 1;
    let t = 0, x = e.p[0], y = e.p[1];
    for (let j = 2; j < e.p.length; j += 2) { const l = Math.hypot(e.p[j] - e.p[j - 2], e.p[j + 1] - e.p[j - 1]); if (t + l >= s) { const q = (s - t) / (l || 1); x = e.p[j - 2] + q * (e.p[j] - e.p[j - 2]); y = e.p[j - 1] + q * (e.p[j + 1] - e.p[j - 1]); break; } t += l; }
    let b = 0, bd = 1e18; w.K.forEach((k, i) => { const c = R.mitte(k), d = Math.hypot(c[0] - x * f, c[1] - y * f); if (d < bd) { bd = d; b = i; } });
    return b;
  }
  /* Bahn des Fahrzeugs: jede Kachel von Seitenmitte zu Seitenmitte, auf derselben Kurve wie die gezeichnete Strasse. v.Q[i] = Richtung am Übergang in die Kachel i */
  const teil = (v, i) => {
    const k = v.K[i], a = i ? R.richtung(k, v.K[i - 1]) : -1, b = i + 1 < v.K.length ? R.richtung(k, v.K[i + 1]) : -1, c = R.mitte(k), A = a >= 0 && v.Q[i], B = b >= 0 && v.Q[i + 1], s = [a, b, A ? A[0].toFixed(3) + A[1].toFixed(3) : "", B ? B[0].toFixed(3) + B[1].toFixed(3) : ""].join();
    let z = BAHN.get(s);
    if (!z) {
      const q = {}; if (A) q[a] = [-A[0], -A[1]]; if (B) q[b] = B;
      const kv = a >= 0 ? KERN.kurve(R, a, b, q) : b >= 0 ? KERN.kurve(R, b, -1, q) : null, um = a < 0, L = [0]; let p = kv && kv.g(0);
      for (let n = 1; n <= 12; n++) { const o = kv && kv.g(n / 12); L.push(L[n - 1] + (kv ? Math.hypot(o[0] - p[0], o[1] - p[1]) : 6)); p = o; }
      const len = L[12], bei = l => { if (!kv) return [l - 75 + 0.01, 0, 1, 0]; l = Math.max(0, Math.min(len, um ? len - l : l)); let n = 1; while (n < 12 && L[n] < l) n++; const o = kv.g((n - 1 + (l - L[n - 1]) / (L[n] - L[n - 1] || 1)) / 12); return um ? [o[0], o[1], -o[2], -o[3]] : o; };
      if (BAHN.size > 900) BAHN.clear(); BAHN.set(s, (z = { len, bei }));
    }
    return { a, b, c, len: z.len, bei: z.bei };
  };
  const BAHN = new Map();
  function messe(v, ab = 0) { v.C = v.C || []; v.C.length = ab; let s = ab ? v.C[ab - 1] + teil(v, ab - 1).len : 0; for (let i = ab; i < v.K.length; i++) { v.C.push(s); s += teil(v, i).len; } v.ende = s; }
  function bei(v, s) { /* Kachelnummer bei Weglänge s */
    let i = Math.min(v.i || 0, v.K.length - 1); while (i > 0 && v.C[i] > s) i--; while (i + 1 < v.K.length && v.C[i + 1] <= s) i++; return i;
  }
  function punkt(v, s) {
    const i = bei(v, s), q = teil(v, i), l = s - v.C[i], c = q.c;
    const p = q.bei(l), u = l / (q.len || 1);
    return { x: c[0] + p[0], y: c[1] + p[1], tx: p[2], ty: p[3], i, u: q.a < 0 ? 0.5 + u / 2 : q.b < 0 ? u / 2 : u };
  }
  const arme = (t, e) => t && (t["s" + e] || t.s0 || t.s1 || t["s-1"]);
  const klasse = w => (w & 15) - 1;
  const winkel = (v, i, b) => { const a = R.richtung(v.K[i], v.K[i - 1]), P = R.ri[a], Q = R.ri[b]; return (Math.atan2(-P[0] * Q[1] + P[1] * Q[0], -(P[0] * Q[0] + P[1] * Q[1])) * 180) / Math.PI; };
  /* weiterfahren ohne Ziel: möglichst geradeaus auf der wichtigsten Strasse. lenk: −1 links, 0 gerade, 1 rechts an der nächsten Kreuzung */
  function weiter(v) {
    const i = v.K.length - 1, k = v.K[i], t = kachel(k); if (t === undefined) return false;
    const A = arme(t, v.E[i]); if (!A) return false;
    const vonA = i ? R.richtung(k, v.K[i - 1]) : -1, W = [];
    A.forEach((w, b) => { if (w && b !== vonA && erlaubt(v, klasse(w))) W.push([b, i ? winkel(v, i, b) : 0, klasse(w)]); });
    if (!W.length) return false;
    let best = null;
    if (v.lenk != null && W.length > 1) {
      const z = v.lenk * 90, P = W.filter(q => (v.lenk ? q[1] * v.lenk > 20 : Math.abs(q[1]) < 20)).sort((p, q) => Math.abs(p[1] - z) - Math.abs(q[1] - z));
      if (P.length) { best = P[0]; v.lenk = null; }
    }
    if (!best) best = W.sort((p, q) => Math.abs(p[1]) + 18 * p[2] - Math.abs(q[1]) - 18 * q[2])[0];
    const n = R.nb(k, best[0]), u = kachel(n); if (u === undefined) return false; if (!u) return false;
    const g = (best[0] + R.n / 2) % R.n, eb = [v.E[i], 0, 1, -1].find(e => u["s" + e] && u["s" + e][g]);
    const h = [v.E[i], 0, 1, -1].find(e => t["q" + e] && t["q" + e][best[0]]), r = h === undefined ? null : t["q" + h][best[0]];
    v.K.push(n); v.E.push(eb ?? 0); v.Q.push(r); messe(v, i); return true;
  }
  function lenke(r) {
    const v = akt(); v.ziel = null; v.lenk = r;
    /* ab der nächsten Kreuzung neu entscheiden */
    let j = v.i + (v.s > v.C[v.i] + 55 ? 1 : 0);
    if (j < v.K.length - 1) { v.K.length = Math.max(j + 1, 1); v.E.length = v.Q.length = v.K.length; messe(v, Math.max(0, v.K.length - 1)); v.s = Math.min(v.s, v.ende); }
    for (let n = 0; n < 60 && v.lenk != null && weiter(v); n++);
    if (v.lenk != null) { v.lenk = null; melde("Hier gibt es in der Nähe keine solche Abzweigung."); }
    v.faehrt = true; zeige();
  }
  function wende(v) {
    const s = v.s, i = v.i, a = v.C[i], l = teil(v, i).len; v.Q = [null, ...v.Q.slice(1, i + 2).reverse().map(q => q && [-q[0], -q[1]])].slice(0, Math.min(v.K.length, i + 2)); v.K = v.K.slice(0, i + 2).reverse(); v.E = v.E.slice(0, i + 2).reverse(); v.C = null; v.i = 0; messe(v);
    const j = Math.min(v.K.length - 1, v.K.length - 1 - i); v.s = Math.min(v.ende, v.C[j] + Math.max(0, teil(v, j).len - (s - a))); v.i = bei(v, v.s); void l;
  }
  function fahreZu(v, ziel, still) {
    const nach = naechste(v, ziel.x, ziel.y); if (!nach) { melde("Dort gibt es keine Strasse."); return false; }
    const p = v.K ? punkt(v, v.s) : null; let von = [];
    if (p) {
      const t = kachel(v.K[v.i]); if (t) t.e.forEach(n => { const e = D.L[n]; if (e.k < 7 && erlaubt(v, e.k)) { const w = KERN.weg(R, f, e), q = w.K.indexOf(v.K[v.i]); if (q >= 0) von.push({ e, s: w.K.length < 2 ? e.len / 2 : (e.len * q) / (w.K.length - 1) }); } });
      if (!von.length) { const q = naechste(v, p.x / f, p.y / f); q && von.push(q); }
    } else { const q = naechste(v, v.ort.x, v.ort.y); q && von.push(q); }
    const r = von.length && route(v, von, nach); if (!r) { melde("Dorthin gibt es keinen Weg."); return false; }
    v.ziel = ziel; v.lenk = null; v.real = r.real / Math.max(1, r.K.length - 1) / 150; /* echte Meter pro Einheit Kachelweg */
    if (!p || r.K[0] !== v.K[v.i]) { v.K = r.K; v.E = r.E; v.Q = r.Q; v.C = null; v.i = 0; v.s = 0; messe(v); if (r.K.length > 1) v.s = 0; }
    else if (r.K.length < 2) { v.K.length = v.E.length = v.Q.length = v.i + 1; messe(v, v.i); v.s = Math.min(v.s, v.ende); }
    else {
      if (v.i && r.K[1] === v.K[v.i - 1]) wende(v); /* der Weg führt zurück */
      const i = v.i; v.K = v.K.slice(0, i + 1).concat(r.K.slice(1)); v.E = v.E.slice(0, i + 1).concat(r.E.slice(1)); v.Q = v.Q.slice(0, i + 1).concat(r.Q.slice(1)); messe(v, Math.max(0, i - 1)); v.s = Math.min(v.s, v.C[i] + teil(v, i).len - 0.01); v.i = bei(v, v.s);
    }
    if (!still) { v.faehrt = true; zeige(); }
    return true;
  }
  function neuesRaster(w, mm) {
    const wo = FZ.map(v => { if (!v.K) return ort(v.start); const p = punkt(v, v.s); return { x: p.x / f, y: p.y / f }; });
    form = w; m = mm; R = KERN.raster(w); f = 150 / m; stand++; blaetter.clear(); stuecke.clear(); spalten = Math.ceil((D.br * f) / 150 / BL); zeilen = Math.ceil((D.ho * f) / R.RH / BL);
    Object.assign(M, { blaetter: 0, zeit: 0, max: 0, warten: 0, wartezeit: 0, stueck: 0, stueckZeit: 0, stueckMax: 0 });
    FZ.forEach((v, i) => { v.K = null; v.ort = wo[i]; const z = v.ziel; if (!fahreZu(v, z || wo[i], true)) { const q = naechste(v, wo[i].x, wo[i].y), t = KERN.weg(R, f, q.e); v.K = [...t.K]; v.E = [...t.E]; v.Q = [...t.Q]; v.C = null; v.i = 0; v.s = 0; messe(v); } v.ziel = z; });
    folgen = true; const p = punkt(akt(), akt().s); cam = { x: p.x, y: p.y }; zeige();
  }
  function schritt(v, dt) {
    v.i = bei(v, v.s);
    let ziel = 0;
    if (v.faehrt) {
      if (!v.ziel) for (let n = 0; n < 8 && v.K.length - v.i < 7 && weiter(v); n++);
      const t = kachel(v.K[v.i]), A = arme(t, v.E[v.i]), voraus = v === akt() ? kachel(v.K[Math.min(v.K.length - 1, v.i + 2)]) : null;
      if (voraus === undefined) { if (!v.wartet) { v.wartet = true; M.warten++; } M.wartezeit += dt; }
      else {
        v.wartet = false; let k = 9; A && A.forEach(w => w && erlaubt(v, klasse(w)) && (k = Math.min(k, klasse(w)))); if (k === 9) k = 2;
        ziel = Math.min(v.max, KERN.TEMPO[k]); v.kl = k;
      }
      const rest = v.ende - v.s; if (rest < 60 && raffer === 1) ziel = Math.min(ziel, 8 + rest * 0.5);
    }
    v.v += Math.max(-60 * dt * 2, Math.min(18 * dt * Math.sqrt(raffer), ziel - v.v)); if (v.wartet) v.v = 0;
    v.s += (v.v / 3.6) * f * dt * raffer;
    if (v.s >= v.ende - 0.5) {
      v.s = v.ende - 0.01;
      if (v.faehrt && !v.wartet && (v.ziel || !weiter(v))) {
        const da = kachel(v.K[v.K.length - 1]) !== undefined; if (v.ziel || da) { v.faehrt = false; v.v = 0; if (!v.grau) melde(v.ziel ? `${v.name} ist angekommen${v.ziel.n ? ": " + v.ziel.n : ""}.` : "Hier geht es nicht weiter. Du kannst wenden."); v.ziel = null; if (!v.grau) zeige(); }
      }
    }
    v.i = bei(v, v.s);
  }
  /* ---------- graue Autos rundherum (nur im Benchmark): fahren ohne Ziel und ohne Regeln durch einander hindurch ---------- */
  const verkehr = [];
  let grauBild = null;
  function verkehrZahl(n) {
    if (!grauBild) { grauBild = new Image(); grauBild.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(FZBILD.auto.replaceAll(FZ[0].farbe, "#a9adb5")); }
    verkehr.length = 0; for (let i = 0; i < n; i++) verkehr.push({ grau: true, name: "", typ: "auto", L: 52, max: 60, darf: 5, farbe: "#a9adb5", bild: grauBild, v: 0, i: 0, faehrt: true, lenk: null, ziel: null, K: null, nr: i });
  }
  function verkehrSchritt(dt) {
    if (!verkehr.length) return;
    const a = akt(), p = punkt(a, a.s), W = sicht === "oben" ? 2600 : 1200 * raum.weit; let neu = 0;
    verkehr.forEach(v => {
      if (v.K) { const c = R.mitte(v.K[v.i]); if (v.faehrt && Math.hypot(c[0] - p.x, c[1] - p.y) < W * 1.25) { if (kachel(v.K[v.i]) !== undefined) schritt(v, dt); if (v.K.length > 60) { const n = v.i - 2; if (n > 20) { const h = v.s - v.C[v.i]; [v.K, v.E, v.Q].forEach(l => l.splice(0, n)); v.i -= n; v.C = null; messe(v); v.s = v.C[v.i] + h; } } return; } }
      if (neu++ > 6) return;
      for (let n = 0; n < 30; n++) {
        const w = Math.random() * 6.283, d = Math.sqrt(Math.random()) * W, k = R.bei(p.x + d * Math.cos(w), p.y + d * Math.sin(w)), t = kachel(k); if (!t || !t.s0 || !t.s0.some(x => x && klasse(x) > 0 && klasse(x) < 5)) continue;
        Object.assign(v, { K: [k], E: [0], Q: [null], C: null, i: 0, s: 0, v: 30, faehrt: true, spur: undefined, lenk: [-1, 0, 1, null][Math.floor(Math.random() * 4)] }); messe(v); if (weiter(v)) return; v.K = null;
      }
    });
  }
  /* ---------- Karte zeichnen ---------- */
  const cv = $("karte"), g = cv.getContext("2d", { alpha: false }), dpr = Math.min(2, window.devicePixelRatio || 1), STUFEN = [12, 20, 34, 56, 90], ansicht = { w: 0, h: 0 }, SK = 512;
  let stufe = 3, z = 1, cam = { x: 0, y: 0 }, folgen = true;
  const setzStufe = n => { stufe = Math.max(0, Math.min(STUFEN.length - 1, n)); z = Math.round(STUFEN[stufe] * dpr) / 150; };
  const hash = (a, b) => { let h = Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const flaeche = (c, k) => { const [x, y] = R.mitte(k); if (!form) c.rect(x - 75.6, y - 75.6, 151.2, 151.2); else { const r = 150 / Math.sqrt(3) + 0.8; for (let i = 0; i < 6; i++) { const a = ((60 * i - 90) * Math.PI) / 180, X = x + r * Math.cos(a), Y = y + r * Math.sin(a); i ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.closePath(); } };
  const kante = (c, k, d) => { const [x, y] = R.mitte(k), [u, v] = R.ri[d], h = form ? 75 / Math.sqrt(3) : 75, q = hash(k, d) * 8 - 4, a = [x + 75 * u - h * v, y + 75 * v + h * u], b = [x + 75 * u + h * v, y + 75 * v - h * u], n = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; c.moveTo(...a); c.quadraticCurveTo((a[0] + n[0]) / 2 + u * (5 + q), (a[1] + n[1]) / 2 + v * (5 + q), ...n); c.quadraticCurveTo((b[0] + n[0]) / 2 - u * (5 - q), (b[1] + n[1]) / 2 - v * (5 - q), ...b); };
  /* Striche einer Strassenebene: Kurven aus kern.js, dazu der Pfad für die Zeichenfläche */
  function striche(t, A, aus, q) {
    const [x, y] = R.mitte(t.k);
    KERN.zuege(R, A, q).forEach(z => { const P = z.kv.P; z.x = x; z.y = y; z.p = c => { c.moveTo(x + P[0][0], y + P[0][1]); z.kv.gerade ? c.lineTo(x + P[3][0], y + P[3][1]) : c.bezierCurveTo(x + P[1][0], y + P[1][1], x + P[2][0], y + P[2][1], x + P[3][0], y + P[3][1]); }; aus.push(z); });
  }
  const FARBE = ["#e2e4ea", "#eeeeee", "#eeeeee", "#eeeeee", "#eeeeee", "#ead9bd"];
  const breite = q => (q.k === 0 && q.e ? 62 : KERN.BREITE[q.k]);
  function strassen(c, L) {
    const male = (S, farbe, zu) => { const G = new Map(); S.forEach(q => { const w = breite(q) + zu; (G.get(w) || G.set(w, []).get(w)).push(q); }); G.forEach((Q, w) => { c.beginPath(); Q.forEach(q => q.p(c)); c.lineWidth = w; c.strokeStyle = farbe; c.stroke(); }); };
    const W = L.filter(q => q.k === 6), S = L.filter(q => q.k < 6), stumpf = S.filter(q => q.stumpf);
    c.lineCap = "butt"; c.lineJoin = "round";
    if (W.length) { male(W, "#a58a5c", 2.5); male(W, "#f0e3c8", 0); }
    const dick = Math.max(3.2, 1.6 / z);
    male(S, INK, dick); stumpf.forEach(q => { c.beginPath(); c.arc(q.x, q.y, (breite(q) + dick) / 2, 0, 7); c.fillStyle = INK; c.fill(); });
    [5, 4, 3, 2, 1, 0].forEach(k => { const Q = S.filter(q => q.k === k); if (!Q.length) return; male(Q, FARBE[k], 0); c.fillStyle = FARBE[k]; Q.forEach(q => { if (q.stumpf) { c.beginPath(); c.arc(q.x, q.y, breite(q) / 2, 0, 7); c.fill(); } }); });
    if (STUFEN[stufe] >= 34) { c.beginPath(); S.forEach(q => { if (q.mitte && (q.k === 1 || q.k === 2) && !q.e) q.p(c); }); c.setLineDash([18, 14]); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke(); c.setLineDash([]); }
  }
  function gleise(c, T, e) {
    const B = []; T.forEach(t => { if (t["g" + e]) { const [x, y] = R.mitte(t.k); KERN.baender(R, t["g" + e], t["r" + e]).forEach(q => B.push([q, x, y])); } });
    if (!B.length) return;
    const linie = (P, x, y, weiter) => P.forEach((p, i) => (i || weiter ? c.lineTo(x + p[0], y + p[1]) : c.moveTo(x + p[0], y + p[1])));
    c.beginPath(); B.forEach(([q, x, y]) => { linie(q.rand[0], x, y); linie([...q.rand[1]].reverse(), x, y, true); c.closePath(); }); c.fillStyle = c.strokeStyle = "#d9d0bd"; c.lineWidth = 1; c.fill(); c.stroke();
    if (e === 1) { c.beginPath(); B.forEach(([q, x, y]) => q.rand.forEach(P => linie(P, x, y))); c.lineCap = "butt"; c.lineWidth = Math.max(3, 1.4 / z); c.strokeStyle = INK; c.stroke(); }
    c.beginPath(); B.forEach(([q, x, y]) => q.gleise.forEach(P => linie(P, x, y))); c.lineCap = "butt"; c.lineJoin = "round";
    if (STUFEN[stufe] >= 34) { c.setLineDash([4, 11]); c.strokeStyle = "#8a6f52"; c.lineWidth = 25; c.stroke(); c.setLineDash([]); c.strokeStyle = INK; c.lineWidth = 19; c.stroke(); c.strokeStyle = "#d9d0bd"; c.lineWidth = 14.5; c.stroke(); c.setLineDash([4, 11]); c.strokeStyle = "#8a6f52"; c.stroke(); c.setLineDash([]); }
    else { c.strokeStyle = "#5a5148"; c.lineWidth = Math.min(16, Math.max(9, 1.6 / z)); c.stroke(); }
  }
  const baum = (c, x, y, r, a) => { c.beginPath(); if (a) { for (let i = 0; i < 12; i++) { const w = (i * Math.PI) / 6, q = i & 1 ? r * 0.55 : r; i ? c.lineTo(x + q * Math.cos(w), y + q * Math.sin(w)) : c.moveTo(x + q, y); } c.closePath(); c.fillStyle = "#4f9a63"; } else { c.arc(x, y, r * 0.85, 0, 7); c.fillStyle = "#79c18a"; } c.fill(); c.lineWidth = 1.4; c.strokeStyle = "#285c38"; c.stroke(); };
  const DACH = ["#d9796a", "#c99a76", "#d9796a", "#c8ccd6", "#c99a76"], DACH2 = ["#c2604f", "#b58560", "#c2604f", "#b7bcc8", "#b58560"];
  function haeuser(c, H) {
    H.forEach(h => {
      if (h.e) { const [l, t, w] = h.e; c.save(); c.translate(h.x, h.y); c.rotate(w); c.fillStyle = "#d6cfc4"; c.fillRect(-l / 2, -t / 2, l, t); c.lineWidth = Math.max(1.6, 0.8 / z); c.strokeStyle = INK; c.strokeRect(-l / 2, -t / 2, l, t); c.restore(); return; }
      if (h.g) {
        const S = new Set(); for (let i = 0; i < h.g.length; i += 2) S.add(h.g[i] * 100000 + h.g[i + 1]);
        c.beginPath(); for (let i = 0; i < h.g.length; i += 2) c.rect(h.g[i] * 37.5 - 0.3, h.g[i + 1] * 37.5 - 0.3, 38.1, 38.1); c.fillStyle = "#d6cfc4"; c.fill();
        c.beginPath(); for (let i = 0; i < h.g.length; i += 2) { const a = h.g[i], b = h.g[i + 1], x = a * 37.5, y = b * 37.5, l = (p, q, u, v, A, B) => { if (!S.has(A * 100000 + B)) { c.moveTo(p, q); c.lineTo(u, v); } }; l(x, y, x + 37.5, y, a, b - 1); l(x, y + 37.5, x + 37.5, y + 37.5, a, b + 1); l(x, y, x, y + 37.5, a - 1, b); l(x + 37.5, y, x + 37.5, y + 37.5, a + 1, b); }
        c.lineCap = "round"; c.lineWidth = Math.max(1.6, 0.8 / z); c.strokeStyle = INK; c.stroke(); return;
      }
      const x = h.x - h.a / 2, y = h.y - h.b / 2; c.fillStyle = DACH[h.c]; c.fillRect(x, y, h.a, h.b); c.fillStyle = DACH2[h.c];
      if (h.a >= h.b) c.fillRect(x, h.y, h.a, h.b / 2); else c.fillRect(h.x, y, h.a / 2, h.b);
      c.lineWidth = Math.max(1.4, 0.7 / z); c.strokeStyle = INK; c.strokeRect(x, y, h.a, h.b);
      if (STUFEN[stufe] >= 34) { c.beginPath(); if (h.a >= h.b) { c.moveTo(x, h.y); c.lineTo(x + h.a, h.y); } else { c.moveTo(h.x, y); c.lineTo(h.x, y + h.b); } c.lineWidth = 1; c.stroke(); }
    });
  }
  /* Ein Bildstück von 512 × 512 Bildpunkten */
  function bildstueck(cx, cy) {
    const t0 = performance.now(), W = SK / z, X = cx * W, Y = cy * W, c0 = document.createElement("canvas"); c0.width = c0.height = SK;
    const c = c0.getContext("2d", { alpha: false }), fehlt = new Set(), K = [];
    c.fillStyle = "#eef6e6"; c.fillRect(0, 0, SK, SK); c.setTransform(z, 0, 0, z, -X * z, -Y * z);
    const RA = 1; for (let b = Math.floor(Y / R.RH) - RA; b <= Math.floor((Y + W) / R.RH) + RA; b++) for (let a = Math.floor(X / 150) - RA; a <= Math.floor((X + W) / 150) + RA; a++) { const sx = Math.floor(a / BL), sy = Math.floor(b / BL); if (!gueltig(sx, sy)) continue; const q = blaetter.get(nr(sx, sy)); if (!q || !q.da) { fehlt.add(nr(sx, sy)); continue; } K.push(R.key(a, b)); }
    const T = K.map(kachel).filter(Boolean), B = K.map(boden);
    /* Boden */
    [[3, "#dcefc9"], [2, "#d3e8c8"], [1, "#8fd0ff"]].forEach(([a, col]) => { c.beginPath(); K.forEach((k, i) => B[i] === a && flaeche(c, k)); c.fillStyle = col; c.fill(); });
    c.beginPath(); K.forEach((k, i) => { if (B[i] === 1) for (let d = 0; d < R.n; d++) { const n = R.nb(k, d), [s, zz] = R.sz(n); if (s >= 0 && zz >= 0 && boden(n) !== 1 && blaetter.get(blattVon(n))?.da) kante(c, k, d); } });
    c.lineCap = "round"; c.strokeStyle = "#ecd9ab"; c.lineWidth = 13; c.stroke(); c.strokeStyle = "#8b7a52"; c.lineWidth = Math.max(1.4, 0.8 / z); c.stroke();
    if (STUFEN[stufe] >= 20) K.forEach((k, i) => {
      const [x, y] = R.mitte(k);
      if (B[i] === 1) { if (hash(k, 5) < 0.45 && STUFEN[stufe] >= 34) { const u = x + 60 * (hash(k, 1) - 0.5), v = y + 60 * (hash(k, 2) - 0.5); c.beginPath(); c.moveTo(u - 9, v); c.quadraticCurveTo(u - 4, v - 5, u, v); c.quadraticCurveTo(u + 4, v + 5, u + 9, v); c.strokeStyle = "#4a8fc4"; c.lineWidth = 1.6; c.stroke(); } return; }
      if (B[i] < 2) return; const t = kachel(k); if (t && (t.s0 || t.g0 || t.s1)) return;
      const n = B[i] === 2 ? 4 : hash(k, 9) < 0.35 ? 1 : 0; for (let j = 0; j < n; j++) baum(c, x + (hash(k, j + 20) - 0.5) * 115, y + (hash(k, j + 30) - 0.5) * 115, 12 + 7 * hash(k, j + 40), hash(k, j + 50) < 0.55);
    });
    /* Strassen und Gleise nach Höhe, dazwischen die Häuser */
    const hoehe = e => { const S = []; T.forEach(t => t["s" + e] && striche(t, t["s" + e], S, t["q" + e])); return S; };
    const S0 = hoehe(0), S1 = hoehe(1), SU = hoehe(-1), GU = []; T.forEach(t => t["g-1"] && striche(t, t["g-1"].map(w => (w ? 1 : 0)), GU, t["r-1"]));
    if (SU.length + GU.length) { c.setLineDash([14, 12]); c.lineWidth = 3; c.strokeStyle = "#8d8d8d"; c.beginPath(); SU.concat(GU).forEach(q => q.p(c)); c.stroke(); c.setLineDash([]); }
    strassen(c, S0); gleise(c, T, 0);
    const H = []; blaetter.forEach(b => b.da && b.haus.forEach(h => { if (h.x + h.r > X && h.x - h.r < X + W && h.y + h.r > Y && h.y - h.r < Y + W) H.push(h); })); haeuser(c, H);
    if (S1.length) { c.lineCap = "butt"; c.strokeStyle = "#00000028"; S1.forEach(q => { if (q.k > 5) return; c.beginPath(); q.p(c); c.lineWidth = breite(q) + 20; c.stroke(); }); strassen(c, S1); }
    gleise(c, T, 1);
    /* Strassennamen */
    if (STUFEN[stufe] >= 34) {
      const gr = Math.min(34, Math.max(17, (12 * dpr) / z)); c.font = `${gr}px "Patrick Hand",sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = INK; c.strokeStyle = "#ffffffcc"; c.lineWidth = gr / 5; c.lineJoin = "round";
      T.forEach(t => {
        const A = t.s0; if (!t.n || !A || t.g0 || t.s1 || t.nk > 5) return; const [s, y] = R.sz(t.k);
        const Z = KERN.zuege(R, A, t.q0)[0]; if (!Z.mitte) return;
        { const d = Z.a, o = Z.b, p = kachel(R.nb(t.k, d)), q = kachel(R.nb(t.k, o)); if (!p || !q || p.n !== t.n || q.n !== t.n || (s * 3 + y * 5) % 9) return;
          const O = R.mitte(t.k), h = Z.kv.g(0.5), mx = O[0] + h[0], my = O[1] + h[1]; let w = Math.atan2(h[3], h[2]); if (w > 1.6 || w <= -1.57) w += w > 0 ? -Math.PI : Math.PI; c.save(); c.translate(mx, my); c.rotate(w); const l = D.namen[t.n]; if (c.measureText(l).width < 330) { c.strokeText(l, 0, 0); c.fillText(l, 0, 0); } c.restore(); }
      });
    }
    const dt = performance.now() - t0; M.stueck++; M.stueckZeit += dt; M.stueckMax = Math.max(M.stueckMax, dt);
    return { c: c0, fehlt: fehlt.size ? fehlt : null, alt: false, zeit: performance.now() };
  }
  /* rechte Spur: Abstand von der Strassenmitte */
  const spur = q => (q.kl === 6 ? 0 : KERN.BREITE[q.kl ?? 2] / 4);
  /* Lage eines Fahrzeugs auf der Karte: Mitte, Richtung, Punkte vorn und hinten auf dem Weg */
  function lage(q) {
    const i = q.i, p = punkt(q, q.s), l = q.L * 0.32, a = punkt(q, Math.min(q.ende - 0.01, q.s + l)), b = punkt(q, Math.max(0, q.s - l)); q.i = i;
    let tx = a.x - b.x, ty = a.y - b.y, h = Math.hypot(tx, ty); if (h < 1) { tx = p.tx; ty = p.ty; h = 1; } tx /= h; ty /= h;
    /* breitere und schmalere Strassen: Spur weich wechseln */
    const br = (q.spur = q.spur === undefined ? spur(q) : q.spur + Math.max(-0.6, Math.min(0.6, spur(q) - q.spur)));
    return { x: (a.x + b.x) / 2 - ty * br, y: (a.y + b.y) / 2 + tx * br, tx, ty, vorn: a, hinten: b };
  }
  let luecken = 0; /* Bildstücke, die noch fehlen */
  function male() {
    const w = cv.width, h = cv.height, W = SK / z, x0 = Math.round(cam.x * z - w / 2), y0 = Math.round(cam.y * z - (h - unten) / 2 - 0), L = [];
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#eef6e6"; g.fillRect(0, 0, w, h);
    for (let b = Math.floor(y0 / SK); b <= Math.floor((y0 + h) / SK); b++) for (let a = Math.floor(x0 / SK); a <= Math.floor((x0 + w) / SK); a++) L.push([a, b, Math.hypot(a + 0.5 - (x0 + w / 2) / SK, b + 0.5 - (y0 + h / 2) / SK)]);
    L.sort((p, q) => p[2] - q[2]); let zeit = performance.now();
    luecken = 0; L.forEach(([a, b]) => {
      const k = `${stufe}/${a}/${b}`; let s = stuecke.get(k);
      if ((!s || s.alt) && performance.now() - zeit < 9) { s = bildstueck(a, b); stuecke.set(k, s); }
      if (s) { s.zeit = zeit; g.drawImage(s.c, a * SK - x0, b * SK - y0); } else luecken++;
    });
    /* ein Stück in Fahrtrichtung vorbereiten */
    if (folgen && performance.now() - zeit < 4) { const v = akt(), q = punkt(v, Math.min(v.ende - 0.01, v.s + (0.5 * Math.max(w, h)) / z + W * 0.4)), a = Math.floor(q.x / W), b = Math.floor(q.y / W), k = `${stufe}/${a}/${b}`; if (!stuecke.has(k)) { const s = bildstueck(a, b); stuecke.set(k, s); } }
    const grenze = Math.max(20, L.length * 2); if (stuecke.size > grenze) [...stuecke].sort((p, q) => p[1].zeit - q[1].zeit).slice(0, stuecke.size - grenze).forEach(([k]) => stuecke.delete(k));
    /* Weg und Fahrzeuge */
    const v = akt(); g.setTransform(z, 0, 0, z, -x0, -y0);
    if (v.K.length > v.i + 1) { g.beginPath(); const p = punkt(v, v.s); g.moveTo(p.x, p.y); for (let s = v.s; s < Math.min(v.ende, v.s + 2600); s += 25) { const q = punkt(v, s); g.lineTo(q.x, q.y); } v.i = bei(v, v.s); g.setLineDash([2, 16]); g.lineCap = "round"; g.lineWidth = Math.max(7, 3 / z); g.strokeStyle = v.farbe; g.globalAlpha = 0.75; g.stroke(); g.globalAlpha = 1; g.setLineDash([]); }
    [...verkehr.filter(q => q.K), ...FZ].forEach(q => {
      const p = lage(q), k = Math.max(1, 26 / (q.L * z)); /* aus der Ferne grösser */
      g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(p.ty, p.tx)); g.scale(k, k); if (q.bild.complete) g.drawImage(q.bild, -110, -40, 220, 80); g.restore();
    });
  }
  /* ---------- Bedienung ---------- */
  let unten = 0, meldT = 0; const melde = t => { $("meld").textContent = t; $("meld").hidden = false; clearTimeout(meldT); meldT = setTimeout(() => ($("meld").hidden = true), 3800); };
  function groesse() { ansicht.w = cv.width = Math.round(innerWidth * dpr); ansicht.h = cv.height = Math.round(innerHeight * dpr); unten = $("unten").offsetHeight * dpr; $("quelle").style.bottom = $("unten").offsetHeight + 3 + "px"; $("meld").style.bottom = $("unten").offsetHeight + 26 + "px"; }
  addEventListener("resize", groesse);
  $("leute").innerHTML = FZ.map((v, i) => `<button class="fz" data-i="${i}"><i style="background:${v.farbe}"></i>${v.name}</button>`).join("");
  $("wahl").innerHTML = '<option value="-1">Ziel wählen</option>' + ORTE.map((o, i) => `<option value="${i}">${o.n}</option>`).join("");
  function zeige() {
    const v = akt(); $("leute").querySelectorAll("button").forEach((b, i) => { b.classList.toggle("an", i === nun); b.setAttribute("aria-pressed", i === nun); });
    $("fahr").textContent = v.faehrt ? "Halt" : "Fahren"; $("raffer").textContent = raffer + "×"; $("wahl").value = v.ziel ? ORTE.indexOf(v.ziel) : -1;
    document.querySelectorAll("[data-form]").forEach(b => b.classList.toggle("an", !!+b.dataset.form === form)); document.querySelectorAll("[data-m]").forEach(b => b.classList.toggle("an", +b.dataset.m === m)); schild();
  }
  function schild() {
    const v = akt(), t = kachel(v.K[v.i]), rest = (((v.ende - v.s) * (v.real || 1 / f)) / 1000).toFixed(1).replace(".", ",");
    $("strasse").textContent = v.wartet ? "Nächstes Blatt wird gebaut …" : (t && t.n && D.namen[t.n]) || (v.kl === 0 ? "Autobahn" : v.kl === 6 ? "Weg" : "Strasse ohne Namen");
    $("ziel").textContent = `${Math.round(v.v)} km/h · ` + (v.ziel ? `noch ${rest} km bis ${v.ziel.n || "zum Ziel"}` : v.faehrt ? "freie Fahrt" : "steht");
  }
  $("leute").onclick = e => { const b = e.target.closest("button"); if (!b) return; nun = +b.dataset.i; folgen = true; if (raum) raum.setze(sicht, nun); zeige(); };
  $("fahr").onclick = () => { const v = akt(); v.faehrt = !v.faehrt; if (v.faehrt) { folgen = true; if (!v.ziel && v.K.length - v.i < 3) weiter(v); } zeige(); };
  $("links").onclick = () => lenke(-1); $("gerade").onclick = () => lenke(0); $("rechtsab").onclick = () => lenke(1);
  $("wenden").onclick = () => { const v = akt(); v.ziel = null; v.lenk = null; wende(v); v.faehrt = true; zeige(); };
  $("wahl").onchange = e => { const o = ORTE[+e.target.value]; if (o) { folgen = true; fahreZu(akt(), o); } };
  $("raffer").onclick = () => { raffer = RAFFER[(RAFFER.indexOf(raffer) + 1) % 3]; zeige(); };
  $("plus").onclick = () => (sicht === "oben" ? setzStufe(stufe + 1) : raum.zoom(0.75)); $("minus").onclick = () => (sicht === "oben" ? setzStufe(stufe - 1) : raum.zoom(1.33)); $("mitte").onclick = () => { folgen = true; if (sicht !== "oben" && raum) raum.mitte(); };
  /* Schieben und Tippen auf der Karte */
  const F = new Map(); let weitF = 0, bewegt = 0;
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); F.set(e.pointerId, [e.clientX, e.clientY]); if (F.size === 1) bewegt = 0; else { const [a, b] = [...F.values()]; weitF = Math.hypot(a[0] - b[0], a[1] - b[1]); bewegt = 99; } };
  cv.onpointermove = e => {
    const p = F.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; F.set(e.pointerId, [e.clientX, e.clientY]);
    if (F.size > 1) { const [a, b] = [...F.values()], n = Math.hypot(a[0] - b[0], a[1] - b[1]); if (n > weitF * 1.35) { setzStufe(stufe + 1); weitF = n; } else if (n < weitF / 1.35) { setzStufe(stufe - 1); weitF = n; } return; }
    bewegt += Math.hypot(dx, dy); if (bewegt > 8) { folgen = false; cam.x = Math.max(0, Math.min(D.br * f, cam.x - (dx * dpr) / z)); cam.y = Math.max(0, Math.min(D.ho * f, cam.y - (dy * dpr) / z)); }
  };
  cv.onpointerup = cv.onpointercancel = e => { const da = F.delete(e.pointerId); if (da && e.type === "pointerup" && bewegt <= 8 && !F.size) { const x = cam.x + (e.clientX * dpr - ansicht.w / 2) / z, y = cam.y + (e.clientY * dpr - (ansicht.h - unten) / 2) / z; if (fahreZu(akt(), { x: x / f, y: y / f })) folgen = true; } };
  cv.onwheel = e => { e.preventDefault(); if (Math.abs(e.deltaY) > 20) setzStufe(stufe - Math.sign(e.deltaY)); };
  /* Übersicht: immer da, aus denselben Linien */
  let ubild = null; const uc = $("ukarte").firstChild; let U = null;
  function uebersicht() {
    const b = $("ukarte").clientWidth * dpr, h = $("ukarte").clientHeight * dpr, k = Math.min(b / D.br, h / D.ho), ox = (b - D.br * k) / 2, oy = (h - D.ho * k) / 2; U = { k, ox, oy }; uc.width = b; uc.height = h; const c = uc.getContext("2d");
    if (!ubild || ubild.k !== k) {
      ubild = document.createElement("canvas"); ubild.k = k; ubild.width = b; ubild.height = h; const q = ubild.getContext("2d"); q.fillStyle = "#fff"; q.fillRect(0, 0, b, h); q.translate(ox, oy); q.beginPath(); q.rect(0, 0, D.br * k, D.ho * k); q.clip(); q.fillStyle = "#eef6e6"; q.fillRect(0, 0, b, h); q.scale(k, k);
      [[1, "#d3e8c8"], [0, "#8fd0ff"]].forEach(([a, col]) => { q.fillStyle = col; D.F.forEach(o => { if (o.k !== a) return; q.beginPath(); o.r.forEach(p => { for (let i = 0; i < p.length; i += 2) i ? q.lineTo(p[i], p[i + 1]) : q.moveTo(p[i], p[i + 1]); q.closePath(); }); q.fill("evenodd"); }); });
      [[[3], "#b9b9b9", 0.7], [[2], "#8a8a8a", 1.1], [[7], "#8a5a2b", 1.5], [[1], "#444", 1.8], [[0], "#c25a3a", 2.4]].forEach(([K, col, w]) => { q.beginPath(); D.L.forEach(e => { if (K.includes(e.k)) for (let i = 0; i < e.p.length; i += 2) i ? q.lineTo(e.p[i], e.p[i + 1]) : q.moveTo(e.p[i], e.p[i + 1]); }); q.lineWidth = (w * dpr) / k; q.strokeStyle = col; q.stroke(); });
      q.setTransform(1, 0, 0, 1, ox, oy); q.font = `${15 * dpr}px "Patrick Hand",sans-serif`; q.textAlign = "center"; q.lineJoin = "round"; ORTE.forEach(o => { if (/Altstadt/.test(o.n)) return; const l = o.n.replace(" Bahnhof", ""), x = Math.max(q.measureText(l).width / 2 + 3, Math.min(D.br * k - q.measureText(l).width / 2 - 3, o.x * k)); q.strokeStyle = "#fff"; q.lineWidth = 4 * dpr; q.strokeText(l, x, o.y * k - 6 * dpr); q.fillStyle = INK; q.fillText(l, x, o.y * k - 6 * dpr); q.beginPath(); q.arc(o.x * k, o.y * k, 2.5 * dpr, 0, 7); q.fill(); });
    }
    c.drawImage(ubild, 0, 0); c.translate(ox, oy);
    c.strokeStyle = "#1d1d1d"; c.lineWidth = 1.2 * dpr; const w = (BL * 150 * k) / f, hh = (BL * R.RH * k) / f; blaetter.forEach(q => { if (q.da) { c.fillStyle = "#ffd23a55"; c.fillRect(q.sx * w, q.sy * hh, w, hh); c.strokeRect(q.sx * w, q.sy * hh, w, hh); } });
    const v = akt(); c.beginPath(); for (let i = v.i; i < v.K.length; i += 3) { const p = R.mitte(v.K[i]); i === v.i ? c.moveTo((p[0] * k) / f, (p[1] * k) / f) : c.lineTo((p[0] * k) / f, (p[1] * k) / f); } c.strokeStyle = v.farbe; c.lineWidth = 3 * dpr; c.stroke();
    FZ.forEach(q => { const i = q.i, p = punkt(q, q.s); q.i = i; c.beginPath(); c.arc((p.x * k) / f, (p.y * k) / f, 6.5 * dpr, 0, 7); c.fillStyle = q.farbe; c.fill(); c.strokeStyle = INK; c.lineWidth = 2 * dpr; c.stroke(); });
  }
  $("uebersicht").onclick = () => { $("ueber").hidden = false; uebersicht(); }; $("uzu").onclick = () => ($("ueber").hidden = true);
  uc.onclick = e => { const r = uc.getBoundingClientRect(), x = ((e.clientX - r.left) * dpr - U.ox) / U.k, y = ((e.clientY - r.top) * dpr - U.oy) / U.k; if (x < 0 || y < 0 || x > D.br || y > D.ho) return; const o = ORTE.find(o => Math.hypot(o.x - x, o.y - y) * U.k < 16 * dpr); if (fahreZu(akt(), o || { x, y })) { folgen = true; $("ueber").hidden = true; } };
  const zahl = (n, k = 0) => n.toLocaleString("de-CH", { maximumFractionDigits: k, minimumFractionDigits: k });
  function messung() {
    const da = [...blaetter.values()].filter(b => b.da).length;
    $("mess").innerHTML = [["Kartendaten in dieser Datei", zahl(zip.length / 1024) + " KB"], ["Gebiet", zahl((D.br * D.ho) / 1e6) + " km²"], ["Kacheln im ganzen Gebiet", zahl((D.br * f / 150) * (D.ho * f / R.RH))], ["Auspacken beim Start", zahl(M.lesen) + " ms"], ["Blätter jetzt geladen", `${da} von ${spalten * zeilen}`], ["Blätter bisher gebaut", zahl(M.blaetter)], ["Zeit pro Blatt", `${zahl(M.zeit / Math.max(1, M.blaetter))} ms, höchstens ${zahl(M.max)} ms`], ["Zeichnen pro Bildstück", `${zahl(M.stueckZeit / Math.max(1, M.stueck))} ms, höchstens ${zahl(M.stueckMax)} ms`], ["Auf ein Blatt gewartet", `${M.warten} Mal, ${zahl(M.wartezeit, 1)} s`], ...(raum ? [["3D starten", zahl(M.start3d) + " ms"], ["3D-Stück bauen", `${zahl(raum.M.zeit / Math.max(1, raum.M.stuecke))} ms, höchstens ${zahl(raum.M.max)} ms`]] : [])].map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join("");
  }
  $("mehr").onclick = () => { $("blatt").hidden = false; messung(); }; $("bzu").onclick = () => ($("blatt").hidden = true);
  document.querySelectorAll("[data-form]").forEach(b => (b.onclick = () => { neuesRaster(!!+b.dataset.form, m); $("blatt").hidden = true; })); document.querySelectorAll("[data-m]").forEach(b => (b.onclick = () => { neuesRaster(form, +b.dataset.m); $("blatt").hidden = true; }));
  /* ---------- 3D und Cockpit: der Programmteil wird erst beim ersten Umschalten ausgepackt ---------- */
  let sicht = "oben", raum = null, packt = null;
  const HAND = matchMedia("(pointer:coarse)").matches || innerWidth < 700;
  const hausIn = (x0, y0, x1, y1) => { const H = []; blaetter.forEach(b => b.da && b.haus.forEach(h => { if (h.x >= x0 && h.x < x1 && h.y >= y0 && h.y < y1) H.push(h); })); return H; };
  async function setzSicht(s) {
    if (s !== "oben" && !raum) {
      $("laedt").hidden = false; $("raum").hidden = false; rahmen(s);
      await new Promise(r => setTimeout(r, 60));
      try {
        packt = packt || (async () => {
          const z = Uint8Array.from(atob(DREI), c => c.charCodeAt(0)), code = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream("gzip"))).text(), t0 = performance.now(), D3 = new Function("KERN", code + ";return DREI3D;")(KERN);
          raum = D3.starte($("raum"), { get R() { return R; }, kachel, boden, blaetter, gueltig, hash, striche, breite, punkt, lage, spur, fahrzeuge: FZ, verkehr, stand: () => stand, masse: () => [spalten, zeilen], haeuser: hausIn, tippe: (x, y) => fahreZu(akt(), { x: x / f, y: y / f }), test: window.__test }, HAND ? "handy" : "schoen"); M.start3d = performance.now() - t0;
        })();
        await packt;
      } catch (e) { packt = null; $("raum").hidden = true; $("laedt").hidden = true; console.error(e); melde("3D geht auf diesem Gerät nicht."); rahmen("oben"); return; }
    }
    sicht = s; rahmen(s); $("laedt").hidden = true; $("raum").hidden = s === "oben"; if (raum) raum.setze(s, nun); if (s === "oben") folgen = true;
  }
  function rahmen(s) {
    document.querySelectorAll("[data-sicht]").forEach(b => { b.classList.toggle("an", b.dataset.sicht === s); b.setAttribute("aria-pressed", b.dataset.sicht === s); });
    cv.hidden = s !== "oben"; $("raum").style.top = $("oben").getBoundingClientRect().bottom + 6 + "px"; $("raum").style.bottom = $("unten").offsetHeight + "px"; $("plus").hidden = $("minus").hidden = s === "cockpit";
  }
  addEventListener("resize", () => rahmen(sicht));
  document.querySelectorAll("[data-sicht]").forEach(b => (b.onclick = () => setzSicht(b.dataset.sicht)));
  /* ---------- Los ---------- */
  setzStufe(3); groesse(); neuesRaster(false, 13.05);
  let vor = performance.now(), takt = 0;
  const bild = jetzt => {
    const dt = Math.min(0.1, (jetzt - vor) / 1000); vor = jetzt;
    FZ.forEach(v => schritt(v, dt)); verkehrSchritt(dt);
    if (folgen) { const p = punkt(akt(), akt().s), q = 1 - Math.exp(-dt * 7 * Math.sqrt(raffer)); if (Math.hypot(p.x - cam.x, p.y - cam.y) > 3000) cam = { x: p.x, y: p.y }; else { cam.x += (p.x - cam.x) * q; cam.y += (p.y - cam.y) * q; } }
    ladeBlaetter(); if (sicht === "oben") male(); if (++takt % 12 === 0) { schild(); if (!$("blatt").hidden) messung(); if (!$("ueber").hidden && takt % 36 === 0) uebersicht(); }
    requestAnimationFrame(bild);
  };
  requestAnimationFrame(bild);
  if (typeof BENCH === "function") setTimeout(BENCH, 0);
  window.__atlas = { M, FZ, D, blaetter, akt, get R() { return R; }, fahreZu, ORTE, setRaffer: n => (raffer = n), neuesRaster, setzStufe, punkt, route, naechste, KERN, lage, setzSicht, get raum() { return raum; }, get sicht() { return sicht; }, verkehrZahl, verkehr: () => verkehr, zeige, gitterMass: () => [spalten, zeilen], offen: () => gewollt + (sicht === "oben" ? luecken : raum ? raum.offen : 1), an: i => { nun = i; folgen = true; zeige(); }, zipKB: zip.length / 1024 };
})();
