/* Testseite «Atlas»: Karte aus echten Linien, Blatt für Blatt auf dem Gerät gebaut. Lädt nichts nach. */
(async () => {
  const $ = id => document.getElementById(id), INK = "#1d1d1d", BL = KERN.BLATT;
  const M = { start: performance.now(), blaetter: 0, zeit: 0, max: 0, warten: 0, wartezeit: 0, stueck: 0, stueckZeit: 0, stueckMax: 0, lang: 0 };
  /* ---------- Daten ---------- */
  if (typeof DecompressionStream !== "function") { $("strasse").textContent = "Dieser Browser ist zu alt für den Test."; $("ziel").textContent = "Bitte Chrome oder Firefox aktualisieren."; return; }
  const zip = Uint8Array.from(atob(DATEN), c => c.charCodeAt(0));
  const roh = new Uint8Array(await new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  const D = KERN.gitter(KERN.lies(roh));
  const DINGE_ROH = JSON.parse(await new Response(new Blob([Uint8Array.from(atob(DINGE), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream("gzip"))).text());
  const WELTEN_ROH = JSON.parse(await new Response(new Blob([Uint8Array.from(atob(WELTDATEN), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream("gzip"))).text());
  D.tief = new Uint8Array(await new Response(new Blob([Uint8Array.from(atob(NETZDATEN), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  const FORMNR = (w, mm) => (mm > 20 ? 0 : 2) + (w ? 1 : 0); /* Reihenfolge in kacheln.mjs */
  M.lesen = performance.now() - M.start;
  document.fonts && document.fonts.load('20px "Patrick Hand"').then(() => stuecke.clear());
  /* ---------- Raster und Blätter ---------- */
  let form = false, m = 13.05, R, f, stand = 0;
  const blaetter = new Map(), stuecke = new Map();
  const nr = (a, b) => a * 1000 + b;
  let arbeiter = null;
  const haupt = q => fertig({ ...KERN.blatt(D, R, q.m, q.sx, q.sy), stand: q.stand, zeit: 0 });
  try {
    const code = $("kern").textContent + ';let D,R,W;const nr=(w,m)=>(m>20?0:2)+(w?1:0);onmessage=e=>{const q=e.data;if(q.roh){D=KERN.lies(q.roh);D.tief=q.tief;return}if(!R||W!==nr(q.wabe,q.m)){R=KERN.raster(q.wabe);W=nr(q.wabe,q.m);KERN.netz(D,R,q.m,W)}if(q.kanal){KERN.kanal(D,R,q.kanal);return}const t=performance.now(),b=KERN.blatt(D,R,q.m,q.sx,q.sy);b.stand=q.stand;b.zeit=performance.now()-t;postMessage(b)}';
    arbeiter = new Worker(URL.createObjectURL(new Blob([code], { type: "text/javascript" })));
    arbeiter.onmessage = e => fertig(e.data);
    arbeiter.onerror = () => { arbeiter = null; blaetter.forEach((b, k) => b.da || blaetter.delete(k)); };
    arbeiter.postMessage({ roh, tief: D.tief });
  } catch (e) { arbeiter = null; }
  function fertig(b) {
    if (b.stand !== stand) return;
    M.blaetter++; M.zeit += b.zeit; M.max = Math.max(M.max, b.zeit);
    b.T = new Map(b.kacheln.map(t => [t.k, t])); b.da = true; b.zuletzt = performance.now();
    blaetter.set(nr(b.sx, b.sy), b); anlagen(b);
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
    const W = new Set(AUF ? AUF.blaetter : []), h = [ansicht.w / 2 / z, ansicht.h / 2 / z], v = akt();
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
  /* ---------- Dinge an der Strasse (echte Orte aus OpenStreetMap): jedes sucht sich einmal seine Strasse, danach seine Kachel ---------- */
  const DING = new Map(), RASTER = 300;
  for (const art of ["zebra", "ampel", "kein", "stopp", "halt", "lampe", "bank", "brunnen", "baum"]) { const L = DINGE_ROH[art], n = art === "halt" ? 3 : 2; for (let i = 0; i < L.length; i += n) { const o = { art, x: L[i], y: L[i + 1], name: n > 2 ? DINGE_ROH.namen[L[i + 2] >> 1] : "", dach: n > 2 ? L[i + 2] & 1 : 0 }, k = Math.floor(o.x / RASTER) * 1000 + Math.floor(o.y / RASTER); DING.has(k) ? DING.get(k).push(o) : DING.set(k, [o]); } }
  const tafeln = new Map(), lose = new Map(); let spaeter = [];
  /* nächste Strasse eines Punkts: Linie, Meter ab Anfang, Abstand, Seite (+1 rechts in Zeichenrichtung) */
  function anLinie(x, y, weit, gut) {
    let b = null, bd = weit;
    D.linien(x - weit, y - weit, x + weit, y + weit).forEach(e => { if (e.fehlt || !gut(e)) return; let s = 0; for (let j = 2; j < e.p.length; j += 2) { const ax = e.p[j - 2], ay = e.p[j - 1], dx = e.p[j] - ax, dy = e.p[j + 1] - ay, l = Math.hypot(dx, dy) || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (l * l))), d = Math.hypot(ax + t * dx - x, ay + t * dy - y); if (d < bd) { bd = d; b = { e, s: s + t * l, d, seite: dx * (y - ay) - dy * (x - ax) >= 0 ? 1 : -1 }; } s += l; } });
    return b;
  }
  const armZahl = t => (t && t.s0 ? t.s0.reduce((n, w) => n + (w && (w & 15) < 7 ? 1 : 0), 0) : 0);
  const anlage = k => { let F = V.anlage.get(k); if (!F) V.anlage.set(k, (F = { k })); return F; };
  /* true = erledigt, false = das Nachbarblatt fehlt noch */
  function setzDing(o) {
    if (o.art === "bank" || o.art === "baum" || o.art === "brunnen") { const x = o.x * f, y = o.y * f, k = R.bei(x, y); lose.has(k) ? lose.get(k).push([o.art, x, y]) : lose.set(k, [[o.art, x, y]]); return true; }
    if (o.an === undefined) o.an = anLinie(o.x, o.y, o.art === "halt" ? 28 : o.art === "lampe" ? 16 : 12, e => e.k > 0 && e.k < (o.art === "halt" ? 4 : 6));
    if (!o.an) return true;
    const { e, s, seite } = o.an, w = KERN.weg(R, f, e), n = w.K.length; if (n < 2) return true;
    if (o.art === "ampel" || o.art === "kein" || o.art === "stopp") {
      const ende = s > e.len / 2, weit = ende ? e.len - s : s; if (weit > (o.art === "ampel" ? 60 : 45)) return true;
      const k = ende ? w.K[n - 1] : w.K[0], t = kachel(k); if (t === undefined) return false; if (armZahl(t) < 3) return true;
      if (o.art === "ampel") anlage(k).ampel = true; else tafeln.set(k * 6 + R.richtung(k, ende ? w.K[n - 2] : w.K[1]), o.art); V.neu(); return true;
    }
    const i0 = stelle(e, w, s);
    for (const d of o.art === "lampe" ? [0] : [0, 1, -1, 2, -2]) {
      const i = i0 + d, k = w.K[i]; if (k === undefined || i < 1 || i > n - 2 || w.E[i]) continue; const t = kachel(k); if (t === undefined) return false; if (!t || !t.s0 || t.g0 || t.g1 || t.s1) continue;
      const a = R.richtung(k, w.K[i - 1]), b = R.richtung(k, w.K[i + 1]), kv = KERN.kurve(R, a, b, t.q0), c = R.mitte(k);
      if (o.art === "lampe") { const L = (anlage(k).lampen = anlage(k).lampen || []); if (L.length < 2 && !L.some(q => q[4] === seite)) { const g = kv.g(0.3 + 0.4 * hash(o.x, o.y)), h = KERN.BREITE[e.k] / 2 + 9; L.push([c[0] + g[0] - g[3] * h * seite, c[1] + g[1] + g[2] * h * seite, g[3] * seite, -g[2] * seite, seite]); } return true; }
      if (armZahl(t) !== 2) continue; const g = kv.g(0.5), h = KERN.BREITE[e.k] / 2, F = anlage(k);
      if (o.art === "zebra") { if (F.streifen || F.halt) continue; Object.assign(F, { streifen: true, x: c[0] + g[0], y: c[1] + g[1], qx: -g[3], qy: g[2], halb: h }); return true; }
      if (F.streifen) continue; F.halt = F.halt || []; if (!F.halt.some(q => q.seite === seite)) F.halt.push({ seite, name: o.name, dach: o.dach, x: c[0] + g[0] - g[3] * (h + 12) * seite, y: c[1] + g[1] + g[2] * (h + 12) * seite, qx: -g[3] * seite, qy: g[2] * seite, halb: h }); return true;
    }
    return true;
  }
  /* Ausweichstelle auf einem geraden Stück einer engen Strasse. seite: 1 rechts vom ersten zum zweiten Arm, −1 links */
  function buchtBauen(k, seite) { const t = kachel(k), F = V.anlage.get(k); if (!t || !t.s0 || fgStreifen(k, 0) !== 2 || (F && (F.halt || F.streifen))) return false; anlage(k).bucht = seite; return true; }
  function anlagen(b) {
    const x0 = (b.sx * BL * 150) / f, y0 = (b.sy * BL * R.RH) / f, x1 = x0 + (BL * 150) / f, y1 = y0 + (BL * R.RH) / f, alt = spaeter; spaeter = [];
    if (alt.length) { alt.forEach(o => setzDing(o) || spaeter.push(o)); if (spaeter.length < alt.length) stuecke.forEach(s => (s.alt = true)); }
    if (gesetzt.has(nr(b.sx, b.sy))) return; gesetzt.add(nr(b.sx, b.sy));
    for (let a = Math.floor(x0 / RASTER); a <= x1 / RASTER; a++) for (let c = Math.floor(y0 / RASTER); c <= y1 / RASTER; c++) (DING.get(a * 1000 + c) || []).forEach(o => { if (o.x >= x0 && o.x < x1 && o.y >= y0 && o.y < y1 && !setzDing(o)) spaeter.push(o); });
    for (let y = 0; y < BL; y++) for (let x = 0; x < BL; x++) { const k = R.key(b.sx * BL + x, b.sy * BL + y), t = kachel(k); if (!t || !t.s0 || hash(k, 41) > 0.3 || fgStreifen(k, 0) !== 2 || t.s0.some(w => w && (klasse(w) < 3 || klasse(w) > 4))) continue; const N = t.s0.map((w, d) => (w ? R.nb(k, d) : -1)).filter(n => n >= 0); if (N.some(n => { const u = kachel(n); return !u || !u.s0 || fgZahl(u.s0) !== 2 || V.anlage.get(n)?.bucht; })) continue; buchtBauen(k, hash(k, 42) < 0.5 ? 1 : -1); }
    /* In den Orten hat etwa jede zweite Kreuzung einen Fussgängerstreifen, auch wenn in den Kartendaten keiner steht */
    for (let y = 0; y < BL; y++) for (let x = 0; x < BL; x++) { const k = R.key(b.sx * BL + x, b.sy * BL + y), t = kachel(k); if (!t || !t.s0 || hash(k, 77) > 0.4 || !inStadt(t) || fgStreifen(k, 0) !== 2 || t.s0.some(w => w && klasse(w) > 3)) continue; if (t.s0.some((w, d) => { const u = w && kachel(R.nb(k, d)); return u && u.s0 && fgZahl(u.s0) > 2; }) && !t.s0.some((w, d) => w && V.anlage.get(R.nb(k, d))?.streifen)) fgNeu(k, true); }
  }
  const gesetzt = new Set();
  /* ---------- Fahrzeuge ---------- */
  const ORTE = [["Thun Bahnhof", 7.6297, 46.7549], ["Spiez Bahnhof", 7.68, 46.6864], ["Thun Altstadt", 7.6281, 46.7598], ["Steffisburg", 7.6354, 46.7775], ["Hünibach", 7.6484, 46.7471], ["Oberhofen", 7.6687, 46.7314], ["Gunten", 7.7016, 46.7135], ["Heiligenschwendi", 7.6846, 46.7504], ["Goldiwil", 7.664, 46.7632], ["Thierachern", 7.575, 46.7543], ["Amsoldingen", 7.5815, 46.7281], ["Einigen", 7.6466, 46.7107], ["Faulensee", 7.6994, 46.6779], ["Wimmis", 7.6368, 46.6734], ["Reutigen", 7.6237, 46.6943]].map(([n, l, b]) => {
    const p = (b * 3600 - 169028.66) / 1e4, q = (l * 3600 - 26782.5) / 1e4;
    return { n, x: 2600072.37 + 211455.93 * q - 10938.51 * q * p - 0.36 * q * p * p - D.x0, y: D.ho - (1200147.07 + 308807.95 * p + 3745.25 * q * q + 76.63 * p * p - 194.56 * q * q * p + 119.79 * p ** 3 - D.y0) };
  });
  const ort = n => ORTE.find(o => o.n === n);
  const FZ = [
    { name: "Anna", typ: "auto", L: 52, W: 21, nr: 1, tempo: 12, max: 120, darf: 5, start: "Thun Bahnhof", ziel: ort("Spiez Bahnhof"), farbe: "#ff5a4e" },
    { name: "Beat", typ: "bus", L: 115, W: 29, nr: 2, tempo: 8, max: 80, darf: 4, start: "Spiez Bahnhof", ziel: ort("Thun Bahnhof"), farbe: "#3aa0ff" },
    { name: "Lia", typ: "velo", L: 21, W: 7, nr: 3, tempo: 2, max: 20, darf: 6, start: "Oberhofen", ziel: ort("Thun Altstadt"), farbe: "#41c46a" }
  ];
/*WELTEN*/
  let FZ0 = null; /* Zustand am Anfang */
  const strassenFz = v => v.w === "strasse" || v.w === "fuss", gesperrt = new Set();
  let nun = 0; const akt = () => FZ[nun], RAFFER = [1, 5, 20]; let raffer = 1;
  const erlaubt = (v, k) => k <= v.darf && !(k === 0 && (v.typ === "velo" || v.person));
  /* Netz der echten Strassen */
  const knoten = new Map(), kn = (x, y) => x * 100000 + y, enden = D.L.map(e => { const p = e.p, n = p.length; return [kn(p[0], p[1]), kn(p[n - 2], p[n - 1])]; });
  D.L.forEach(e => { if (e.k < 7) enden[e.nr].forEach(k => (knoten.get(k) || knoten.set(k, []).get(k)).push(e)); });
  /* zusammenhängendes Netz je Fahrzeug: Ziele auf Inseln, die nur ein Fussweg verbindet, gelten nicht */
  function netze() { const NETZE = {}; FZ.filter(strassenFz).forEach(v => {
    const art = v.darf + (v.typ === "velo" || v.person ? "v" : ""); if (NETZE[art]) return void (v.netz = NETZE[art]);
    const el = new Map(), wurzel = k => { while (el.get(k) !== k) { el.set(k, el.get(el.get(k))); k = el.get(k); } return k; }, zahl = new Map();
    const L = D.L.filter(e => e.k < 7 && !e.fehlt && erlaubt(v, e.k));
    L.forEach(e => enden[e.nr].forEach(k => el.has(k) || el.set(k, k))); L.forEach(e => el.set(wurzel(enden[e.nr][0]), wurzel(enden[e.nr][1])));
    L.forEach(e => { const w = wurzel(enden[e.nr][0]); zahl.set(w, (zahl.get(w) || 0) + 1); });
    const gross = [...zahl].sort((a, b) => b[1] - a[1])[0][0]; v.netz = new Uint8Array(D.L.length); L.forEach(e => { if (wurzel(enden[e.nr][0]) === gross) v.netz[e.nr] = 1; }); NETZE[art] = v.netz;
  }); [...verkehr, ...fussvolk].forEach(v => v.netz && (v.netz = null)); }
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
  function route(v, von, nach, notfalls) { /* notfalls: aus einer Einbahn, die nirgends hinführt, darf man auch rückwärts hinaus */
    const dauer = (e, l) => l / Math.min(v.max, KERN.TEMPO[e.k]) , best = new Map(), vor = new Map(), H = [];
    const rein = (q, w) => { let i = H.length; H.push(null); while (i) { const o = (i - 1) >> 1; if (H[o][0] <= w) break; H[i] = H[o]; i = o; } H[i] = [w, q]; };
    const raus = () => { const o = H[0], l = H.pop(); if (H.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= l[0]) break; H[i] = H[c]; i = c; } H[i] = l; } return o; };
    const rest = k => Math.hypot(Math.floor(k / 100000) - nach.x, (k % 100000) - nach.y) / Math.min(v.max, 100);
    const setz = (k, c, a) => { if (c < (best.get(k) ?? 1e18)) { best.set(k, c); vor.set(k, a); rein(k, c + rest(k)); } };
    let ende = null, ec = 1e18;
    const schluss = (c, a) => { if (c < ec) { ec = c; ende = a; } };
    von.forEach(({ e, s }) => {
      const [a, b] = enden[e.nr];
      if (e === nach.e && (s <= nach.s || !e.ein || notfalls)) schluss(dauer(e, Math.abs(s - nach.s)), { direkt: e, s });
      setz(b, dauer(e, e.len - s), { e, s, vor: null, hin: 1 }); if (!e.ein || notfalls) setz(a, dauer(e, s), { e, s, vor: null, hin: 0 });
    });
    const zu = new Set();
    while (H.length) {
      const [w, k] = raus(); if (w >= ec) break; if (zu.has(k)) continue; zu.add(k);
      const c = best.get(k);
      for (const e of knoten.get(k) || []) {
        if (e.fehlt || !erlaubt(v, e.k)) continue;
        const [a, b] = enden[e.nr], hin = a === k;
        if (!hin && e.ein && !notfalls && v.typ !== "velo" && !v.person) continue; if (gesperrt.has(e.nr) && e !== nach.e) continue;
        if (e === nach.e) schluss(c + dauer(e, hin ? nach.s : e.len - nach.s), { e, vor: k, hin: hin ? 1 : 0, letzte: true });
        setz(hin ? b : a, c + dauer(e, e.len), { e, vor: k, hin: hin ? 1 : 0 });
      }
    }
    if (!ende) return notfalls ? null : route(v, von, nach, true);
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
  /* Kreisel: rechts hinein, gegen den Uhrzeiger um die Insel, rechts hinaus. Die Mittellinie läuft auf 27, das Fahrzeug fährt daneben auf rund 44 */
  const imKreisel = (k, e = 0) => e === 0 && R.N.kreiselK.has(k);
  function ring(a, b) {
    const w = d => Math.atan2(R.ri[d][1], R.ri[d][0]), r = 27, A = R.ri[a], B = b >= 0 ? R.ri[b] : null, P = [[75 * A[0], 75 * A[1]], [58 * A[0], 58 * A[1]]], u = 0.62;
    let von = w(a) - u, bis = b >= 0 ? w(b) + u : von - 1; while (bis > von + 1e-6 || (a === b && von - bis < 3)) bis -= 2 * Math.PI; const n = Math.max(2, Math.ceil((von - bis) / 0.3));
    for (let i = 0; i <= n; i++) { const q = von + ((bis - von) * i) / n; P.push([r * Math.cos(q), r * Math.sin(q)]); } if (B) P.push([58 * B[0], 58 * B[1]], [75 * B[0], 75 * B[1]]);
    /* runden: zweimal Ecken abschneiden */
    let Q = P; for (let j = 0; j < 2; j++) { const N = [Q[0]]; for (let i = 0; i + 1 < Q.length; i++) { const [p, q] = [Q[i], Q[i + 1]]; if (i) N.push([0.75 * p[0] + 0.25 * q[0], 0.75 * p[1] + 0.25 * q[1]]); if (i + 2 < Q.length) N.push([0.25 * p[0] + 0.75 * q[0], 0.25 * p[1] + 0.75 * q[1]]); } N.push(Q[Q.length - 1]); Q = N; }
    const L = [0]; for (let i = 1; i < Q.length; i++) L.push(L[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); const len = L[L.length - 1];
    return { len, bei: l => { l = Math.max(0, Math.min(len, l)); let i = 1; while (i < Q.length - 1 && L[i] < l) i++; const p = Q[i - 1], q = Q[i], h = L[i] - L[i - 1] || 1, t = (l - L[i - 1]) / h, d = i2 => { const m = Q[Math.max(0, i2 - 1)], o = Q[Math.min(Q.length - 1, i2 + 1)], g = Math.hypot(o[0] - m[0], o[1] - m[1]) || 1; return [(o[0] - m[0]) / g, (o[1] - m[1]) / g]; }, x = d(i - 1), y = d(i), X = x[0] + (y[0] - x[0]) * t, Y = x[1] + (y[1] - x[1]) * t, g = Math.hypot(X, Y) || 1; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, X / g, Y / g]; } };
  }
  const teil = (v, i) => {
    const k = v.K[i], a = i ? R.richtung(k, v.K[i - 1]) : -1, b = i + 1 < v.K.length ? R.richtung(k, v.K[i + 1]) : -1, c = R.mitte(k), A = a >= 0 && v.Q[i], B = b >= 0 && v.Q[i + 1], kr = a >= 0 && imKreisel(k, v.E[i]) && !v.person, s = [a, b, kr ? 1 : 0, A ? A[0].toFixed(3) + A[1].toFixed(3) : "", B ? B[0].toFixed(3) + B[1].toFixed(3) : ""].join();
    let z = BAHN.get(s);
    if (!z && kr) BAHN.set(s, (z = ring(a, b)));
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
    if (v.person) return fgWeiter(v, v.grau);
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
    const v = akt(); if (!strassenFz(v)) return WELT.lenkeW(v, r); if (v.in) return; if (v.person) return fgLenke(v, r); v.parkt = false; v.ziel = null; v.lenk = r;
    /* ab der nächsten Kreuzung neu entscheiden */
    let j = v.i + (v.s > v.C[v.i] + 55 ? 1 : 0);
    if (j < v.K.length - 1) { v.K.length = Math.max(j + 1, 1); v.E.length = v.Q.length = v.K.length; messe(v, Math.max(0, v.K.length - 1)); v.s = Math.min(v.s, v.ende); }
    for (let n = 0; n < 60 && v.lenk != null && weiter(v); n++);
    if (v.lenk != null) { v.lenk = null; melde("Hier gibt es in der Nähe keine solche Abzweigung."); }
    v.faehrt = true; zeige();
  }
/*FUSS*/
  /* In einem kurzen Auftrag kann ein langes Fahrzeug nicht mitten in der engen Strasse umkehren */
  const zuEng = v => { const e = v.L > 30 && V.breite(v.K[v.i], v.E[v.i]) < 60; if (e) melde("Zum Umkehren ist es hier zu eng. Fahr rückwärts."); return e; };
  function wende(v) {
    if (v.person) { if (v.S && v.q == null) { v.i = bei(v, v.s); fgDreh(v); v.ziel = null; } return; }
    if (!strassenFz(v)) { if (v.v > 1) return melde("Zuerst anhalten, dann umkehren."); if (v.w === "flug") return melde("Ein Flugzeug kann nicht umkehren."); return WELT.wendeW(v) || melde("Hier kann man nicht umkehren."); }
    const s = v.s, i = v.i, a = v.C[i], l = teil(v, i).len; v.Q = [null, ...v.Q.slice(1, i + 2).reverse().map(q => q && [-q[0], -q[1]])].slice(0, Math.min(v.K.length, i + 2)); v.K = v.K.slice(0, i + 2).reverse(); v.E = v.E.slice(0, i + 2).reverse(); v.C = null; v.i = 0; messe(v);
    const j = Math.min(v.K.length - 1, v.K.length - 1 - i); v.s = Math.min(v.ende, v.C[j] + Math.max(0, teil(v, j).len - (s - a))); v.i = bei(v, v.s); void l;
  }
  function fahreZu(v, ziel, still) {
    if (!strassenFz(v)) return WELT.fahreZuW(v, ziel.x, ziel.y, ziel.n); if (v.in) return melde("Zuerst aussteigen."), false; if (v.person) { v.ziel = { x: ziel.x, y: ziel.y, n: ziel.n }; v.plan = 1; v.ganz = false; v.halt = null; if (!still) { v.faehrt = true; if (v.S && v.q == null && !fgPlan(v)) { v.ziel = null; v.faehrt = false; melde("Dorthin gibt es keinen Weg zu Fuss."); return false; } zeige(); } return true; } if (!still) v.parkt = false;
    const nach = naechste(v, ziel.x, ziel.y); if (!nach) { melde("Dort gibt es keine Strasse."); return false; }
    const p = v.K ? punkt(v, v.s) : null; let von = []; if (p) v.i = p.i;
    if (p) {
      const t = kachel(v.K[v.i]); if (t) t.e.forEach(n => { const e = D.L[n]; if (e.k < 7 && erlaubt(v, e.k)) { const w = KERN.weg(R, f, e), q = w.K.indexOf(v.K[v.i]); if (q >= 0) von.push({ e, s: w.K.length < 2 ? e.len / 2 : (e.len * q) / (w.K.length - 1) }); } });
      if (!von.length) { const q = naechste(v, p.x / f, p.y / f); q && von.push(q); }
    } else { const q = naechste(v, v.ort.x, v.ort.y); q && von.push(q); }
    const r = von.length && route(v, von, nach); if (!r) { melde("Dorthin gibt es keinen Weg."); return false; }
    if (v.selber && v.i && r.K[1] === v.K[v.i - 1] && zuEng(v)) return false;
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
  /* Parkplatz ohne Haus und ohne anderes parkiertes Fahrzeug: rund um den gewünschten Ort suchen */
  function parkPlatz(v, o) {
    const hier = FZ.filter(q => q !== v && q.parkt && q.K && q.platzStand === stand).map(q => ({ q, p: punkt(q, q.s) })); let erst = null;
    for (let n = 0; n < 60; n++) {
      const r = 9 * Math.sqrt(n) * (1 + v.L / 200), q = naechste(v, o.x + r * Math.cos(n * 2.4), o.y + r * Math.sin(n * 2.4)); if (!q) continue; const t = KERN.weg(R, f, q.e), j = Math.max(0, Math.min(t.K.length - 2, stelle(q.e, t, q.s)));
      Object.assign(v, { K: t.K.slice(j), E: t.E.slice(j), Q: t.Q.slice(j), C: null, i: 0, s: 0, kl: q.e.k }); v.Q[0] = null; messe(v); v.s = Math.min(v.ende - 1, v.L * 0.5 + 4); if (!erst) erst = [v.K, v.E, v.Q, v.kl, v.s]; if (v.ende < v.L + 6) continue;
      const p = punkt(v, v.s), a = punkt(v, v.s - v.L * 0.48), b = punkt(v, v.s + v.L * 0.48), w = spur(v), P = [a, p, b].map(c => [(c.x - c.ty * w) / f, (c.y + c.tx * w) / f]), rand = (v.W / 2 + 7) / f;
      if (a.tx * b.tx + a.ty * b.ty < 0.9 || v.E.slice(0, 5).some(e => e !== 0)) continue; if (hier.some(h => Math.hypot(h.p.x - p.x, h.p.y - p.y) < (h.q.L + v.L) / 2 + 14)) continue; const m = kachel(v.K[v.i]); /* nur neben einer gewöhnlichen, geraden Strasse */
      if (!m || (!m.g0 && RI_KREUZ(m, 0) < 3 && !m.s1)) { v.platzStand = stand; return; }
    }
    if (erst) { [v.K, v.E, v.Q, v.kl, v.s] = erst; v.C = null; v.i = 0; messe(v); } v.platzStand = stand;
  }
  let sch = 0; /* graue Schiffe */
  /* alle eigenen Fahrzeuge zurück an ihren Anfang */
  function neuAnfang(w, mm) { FZ.forEach((v, i) => { Object.keys(v).forEach(k => k in FZ0[i] || delete v[k]); Object.assign(v, FZ0[i]); }); V.dienst.clear(); WELT.neuAnfang(); sch = 0; WELT.graue(0); nun = 0; neuesRaster(w, mm); }
  function neuesRaster(w, mm) {
    FZ0 = FZ0 || FZ.map(v => ({ ...v }));
    const alt = R && WELT.merkeOrte(), wo = FZ.map((v, i) => { if (!strassenFz(v)) return null; if (!v.K) { const o = ort(v.start), q = v.parkt ? 55 * (i % 7) : 0; return { x: o.x + q * Math.cos(i * 2.4), y: o.y + q * Math.sin(i * 2.4) }; } const p = punkt(v, v.s); return { x: p.x / f, y: p.y / f }; });
    form = w; m = mm; R = KERN.raster(w); f = 150 / m; KERN.netz(D, R, m, FORMNR(w, m)); { const I = new Set(); WELT.SEG.forEach(s => s.netz === "wasser" && KERN.weg(R, f, s.e).K.forEach(k => I.add(R.N.ix(k)))); const kanal = Int32Array.from(I); KERN.kanal(D, R, kanal); if (arbeiter) arbeiter.postMessage({ kanal, wabe: w, m }); } netze();  stand++; BAHN.clear(); V.leer(); tafeln.clear(); lose.clear(); gesetzt.clear(); spaeter = []; streifenNah = []; verkehr.forEach(v => (v.K = null)); fussvolk.forEach(v => (v.K = null)); { const n = zuege.length; zuege.length = 0; bahnStand = -1; zugNeu = n; } blaetter.clear(); stuecke.clear(); spalten = Math.ceil((D.br * f) / 150 / BL); zeilen = Math.ceil((D.ho * f) / R.RH / BL);
    Object.assign(M, { blaetter: 0, zeit: 0, max: 0, warten: 0, wartezeit: 0, stueck: 0, stueckZeit: 0, stueckMax: 0 });
    FZ.forEach((v, i) => { if (!strassenFz(v)) return; v.K = null; v.ort = wo[i]; if (v.person && !v.in) { const q = naechste(v, wo[i].x, wo[i].y), t = KERN.weg(R, f, q.e), j = Math.min(t.K.length - 1, stelle(q.e, t, q.s)); Object.assign(v, { K: t.K.slice(j), E: t.E.slice(j), Q: t.Q.slice(j), S: null, X: null, C: null, i: 0, s: 0, q: null, halt: null, plan: 0 }); v.Q[0] = null; messe(v); return; } if (v.parkt || v.in) { parkPlatz(v, wo[i]); return; } const z = v.ziel; if (!fahreZu(v, z || wo[i], true)) { const q = naechste(v, wo[i].x, wo[i].y), t = KERN.weg(R, f, q.e); v.K = [...t.K]; v.E = [...t.E]; v.Q = [...t.Q]; v.C = null; v.i = 0; v.s = 0; messe(v); } v.ziel = z; });
    WELT.aufstellen(alt); if (sch) WELT.graue(sch);
    FZ.forEach(v => Object.assign(v, { ueber: null, eng: null, aus: 0, ausSoll: 0, wartet2: 0, warum: null })); while (zuege.length < zugNeu && bahn()) zuege.push(neuerZug(zuege.length));
    folgen = true; const p = punkt(akt(), akt().s); cam = { x: p.x, y: p.y }; zeige();
  }
  /* dt in Spielsekunden. frei = so weit darf das Fahrzeug nach den Regeln fahren (verkehr.js) */
  function schritt(v, dt, frei = 1e9) {
    v.i = bei(v, v.s);
    let ziel = 0;
    if (v.faehrt) {
      if (!v.ziel) for (let n = 0; n < 8 && v.K.length - v.i < 7 && weiter(v); n++);
      const t = kachel(v.K[v.i]), A = arme(t, v.E[v.i]), voraus = v === akt() ? kachel(v.K[Math.min(v.K.length - 1, v.i + 2)]) : null;
      if (voraus === undefined) { if (!v.wartet) { v.wartet = true; M.warten++; } M.wartezeit += dt; }
      else {
        v.wartet = false; let k = 9; A && A.forEach(w => w && erlaubt(v, klasse(w)) && (k = Math.min(k, klasse(w)))); if (k === 9) k = 2;
        ziel = Math.min(v.max, KERN.TEMPO[k] + (v.sirene ? 30 : v.ueber ? 15 : 0)); if (imKreisel(v.K[v.i], v.E[v.i])) ziel = Math.min(ziel, 20); if (v.nr && !v.grau) ziel = Math.min(ziel, v.tempo * (v.person ? 5 : 10)); if (v.aus > 0.2) ziel = Math.min(ziel, 15); v.kl = k;
      }
      const rest = v.ende - v.s; if (rest < 60 && raffer === 1 && !runden) ziel = Math.min(ziel, 8 + rest * 0.5);
      if (frei < 1) ziel = 0; else if (!runden) ziel = Math.min(ziel, 6 + frei * 0.75);
    }
    if (runden) v.v = ziel; else v.v += Math.max(-240 * dt, Math.min(18 * dt, ziel - v.v)); if (v.wartet || frei < 0.5) v.v = 0;
    v.s += Math.min((v.v / 3.6) * f * dt, Math.max(0, frei));
    if (v.s >= v.ende - 0.5) {
      v.s = v.ende - 0.01;
      if (v.faehrt && !v.wartet && (v.ziel || !weiter(v))) {
        const da = kachel(v.K[v.K.length - 1]) !== undefined; if (v.ziel || da) { v.faehrt = false; v.v = 0; if (!v.grau && (v.ziel || v === akt())) melde(v.ziel ? `${v.name} ist angekommen${v.ziel.n ? ": " + v.ziel.n : ""}.${(v.gewartet || 0) * f > 5.4 ? ` Unterwegs ${Math.round((v.gewartet * f) / 10.8)} Min. gewartet.` : ""}` : "Hier geht es nicht weiter. Du kannst wenden."); v.ziel = null; if (!v.grau) zeige(); }
      }
    }
    v.i = bei(v, v.s);
  }
  /* ---------- grauer Verkehr, Leute und Züge rundherum: fahren von selbst, halten sich aber an dieselben Regeln ---------- */
  let zugNeu = 0;
  const verkehr = [], fussvolk = [], zuege = [], GRAU = "#c3c6cc";
  let regeln = true, runden = false, rundeRest = 0, spielzeit = 0;
  const TYPEN = [["auto", 52, 21, 80, 5, 10], ["neunplätzer", 58, 22, 80, 5, 3], ["lastwagen", 115, 29, 80, 3, 2], ["bus", 115, 29, 80, 3, 2], ["töff", 24, 9, 80, 5, 2], ["velo", 21, 7, 20, 5, 4]], WAHL = TYPEN.flatMap(t => Array(t[5]).fill(t));
  const bildVon = {}; const grauBild = t => bildVon[t] || (bildVon[t] = Object.assign(new Image(), { src: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(FZBILD[t].replaceAll(/#ff5a4e|#3aa0ff|#41c46a|#8e939d|#e8eaee/g, GRAU)) }));
  function verkehrZahl(n, leute = 0, z = 0) {
    verkehr.length = Math.min(verkehr.length, n); fussvolk.length = Math.min(fussvolk.length, leute); zuege.length = Math.min(zuege.length, z);
    while (verkehr.length < n) { const i = verkehr.length, t = WAHL[(i * 7) % WAHL.length]; verkehr.push({ grau: true, name: "", typ: t[0], L: t[1], W: t[2], max: t[3], darf: t[4], farbe: GRAU, bild: grauBild(t[0]), v: 0, i: 0, faehrt: true, lenk: null, ziel: null, K: null, nr: 10 + i }); }
    while (fussvolk.length < leute) fussvolk.push({ grau: true, person: true, typ: "person", art: fussvolk.length, L: 6, W: 6, max: 5, darf: 6, v: 0, i: 0, faehrt: true, lenk: null, ziel: null, K: null, nr: 1000 + fussvolk.length, weg: 0 });
    while (zuege.length < z && bahn()) zuege.push(neuerZug(zuege.length));
  }
  /* graues Fahrzeug oder Person irgendwo in der Nähe auf die Strasse setzen */
  const nahVoll = p => verkehr.filter(o => o.K && Math.hypot(R.mitte(o.K[o.i])[0] - p.x, R.mitte(o.K[o.i])[1] - p.y) < 900).length >= 4;
  function setz(v, p, W) {
    if (v.person) return fgGrau(v, p, W);
    const duenn = akt().w === "fuss"; /* zu Fuss: nie zu viele Fahrzeuge in der Nähe, damit Lücken bleiben (W.maxGrau im Spiel) */
    for (let n = 0; n < 24; n++) {
      const w = Math.random() * 6.283, d = Math.sqrt(Math.random()) * W, k = R.bei(p.x + d * Math.cos(w), p.y + d * Math.sin(w)), t = kachel(k), A = t && t.s0; if (!A || (v.person && !t.s0) || V.belegt.has(V.key(k, 0))) continue;
      if (duenn && !v.person && d < 900 && nahVoll(p)) continue;
      let gut = false, eng = false; A.forEach(x => { if (!x) return; const q = klasse(x); if (v.person ? q === 6 || (q > 0 && q < 5) : q > 0 && q < 5 && q <= v.darf) gut = true; if (q > 3) eng = true; }); if (!gut || (v.person && Math.random() < 0.6 && !A.some(x => x && klasse(x) === 6)) || (!v.person && (V.kreuzung(k, 0) || (eng && n < 16)))) continue;
      Object.assign(v, { K: [k], E: [0], Q: [null], C: null, i: 0, s: 0, v: v.person ? 4 : 20, faehrt: true, spur: undefined, eng: null, gehalten: 0, aus: 0, ausSoll: 0, wartet2: 0, hielt: 0, haltet: 0, lenk: [-1, 0, 1, null][Math.floor(Math.random() * 4)] }); messe(v);
      for (let j = 0; j < 4 && weiter(v); j++); if (v.K.length > 2 && (v.person || !v.K.some(q => V.belegt.has(V.key(q, 0))))) { if (!v.person) v.K.forEach((q, j) => { if (j < 3) V.belegt.set(V.key(q, 0), []); }); v.s = Math.min(v.ende - 1, v.L / 2 + 1); return true; } v.K = null;
    }
    return false;
  }
  /* zurückgelegte Kacheln vergessen, damit der Weg nicht endlos wächst */
  function kuerze(v) { if (v.K.length < 60 || v.i < 24) return; const n = v.i - 3, h = v.s - v.C[v.i]; [v.K, v.E, v.Q].forEach(l => l.splice(0, n)); v.i -= n; if (v.eng) v.engBis -= n; v.C = null; messe(v); v.s = v.C[v.i] + h; }
  /* ---------- Bahn: der Weg Thun–Spiez auf den echten Gleisen, an beiden Enden etwas verlängert ---------- */
  let bahnTeile, bahnWeg = null, bahnStand = -1;
  function bahn() {
    if (bahnTeile === undefined) {
      bahnTeile = null; const KN = new Map(); D.L.forEach(e => { if (e.k === 7) enden[e.nr].forEach(k => (KN.get(k) || KN.set(k, []).get(k)).push(e)); });
      const nah = o => anLinie(o.x, o.y, 400, e => e.k === 7), A = nah(ort("Thun Bahnhof")), B = nah(ort("Spiez Bahnhof"));
      if (A && B) {
        const best = new Map(), vor = new Map(), offen = new Set(), z = enden[B.e.nr]; enden[A.e.nr].forEach((k, i) => { best.set(k, i ? A.e.len - A.s : A.s); vor.set(k, null); offen.add(k); });
        while (offen.size) { let k = null, c = 1e18; offen.forEach(x => { if (best.get(x) < c) { c = best.get(x); k = x; } }); offen.delete(k); for (const e of KN.get(k) || []) { if (e === A.e) continue; const [a, b] = enden[e.nr], n = a === k ? b : a, d = c + e.len; if (d < (best.get(n) ?? 1e18)) { best.set(n, d); vor.set(n, [e, k]); offen.add(n); } } }
        const kEnde = (best.get(z[0]) ?? 1e18) < (best.get(z[1]) ?? 1e18) ? z[0] : z[1];
        if (best.has(kEnde)) {
          const L = [[B.e, z[0] === kEnde ? 1 : 0]]; let k = kEnde; while (vor.get(k)) { const [e, a] = vor.get(k); L.unshift([e, enden[e.nr][0] === a ? 1 : 0]); k = a; } L.unshift([A.e, enden[A.e.nr][1] === k ? 1 : 0]);
          for (const vorn of [1, 0]) for (let m = 0, n = 0; m < 2500 && n < 30; n++) { const [e, hin] = vorn ? L[L.length - 1] : L[0], g = e.geht[vorn ? hin : 1 - hin]; if (!g || L.some(q => q[0] === g[0])) break; vorn ? L.push([g[0], g[1] ? 0 : 1]) : L.unshift([g[0], g[1] ? 1 : 0]); m += g[0].len; }
          bahnTeile = L;
        }
      }
    }
    if (!bahnTeile) return null; if (bahnStand === stand) return bahnWeg; bahnStand = stand;
    const K = [], E = [], Q = [], N = [];
    bahnTeile.forEach(([e, hin]) => { const w = KERN.weg(R, f, e), n = w.K.length; for (let j = 0; j < n; j++) { const q = hin ? j : n - 1 - j, k = w.K[q]; let c = -1; for (let u = K.length - 1; u >= Math.max(0, K.length - 5); u--) if (K[u] === k) { c = u; break; } if (c >= 0) { K.length = E.length = Q.length = N.length = c + 1; continue; } if (K.length && R.richtung(K[K.length - 1], k) < 0) continue; const x = hin ? w.Q[q] : w.Q[q + 1] && [-w.Q[q + 1][0], -w.Q[q + 1][1]]; K.push(k); E.push(w.E[q]); Q.push(x || null); N.push((hin ? w.N[q] : w.N[q + 1]) || w.N[q] || 1); } });
    const zurueck = { K: [...K].reverse(), E: [...E].reverse(), Q: [null, ...Q.slice(1).reverse().map(q => q && [-q[0], -q[1]])], N: [N[N.length - 1], ...N.slice(1).reverse()] }, hin = { K, E, Q, N };
    const perron = (w, o) => { let b = 0, bd = 1e18; w.K.forEach((k, i) => { const c = R.mitte(k), d = Math.hypot(c[0] - o.x * f, c[1] - o.y * f); if (d < bd) { bd = d; b = i; } }); return b; };
    [hin, zurueck].forEach(w => { messe(w); w.halt = ["Thun Bahnhof", "Spiez Bahnhof"].map(n => w.C[perron(w, ort(n))] + 75).sort((a, b) => a - b); }); return (bahnWeg = [hin, zurueck]);
  }
  /* Wagenlängen in Einheiten, Zug etwas kleiner als in echt, damit zwei nebeneinander Platz haben */
  const WAGEN = [["lok", 158], ["wagen", 196], ["wagen", 196], ["wagen", 196]], GUETER = [["lok", 158], ["gueter", 143], ["gueter", 143], ["gueter", 143], ["gueter", 143]];
  function neuerZug(i) { const r = i % 2, w = bahn()[r], T = i % 3 === 2 ? GUETER : WAGEN, L = T.reduce((s, t) => s + t[1], 0), z = { zug: true, grau: true, nr: 5000 + i, farbe: i % 3 === 2 ? "#41c46a" : "#ff5a4e", teile: T, L, W: 34, r, K: w.K, E: w.E, Q: w.Q, N: w.N, C: w.C, ende: w.ende, halte: w.halt, i: 0, v: 0, warte: 0, max: i % 3 === 2 ? 80 : 110 }; z.s = Math.max(L / 2 + 1, Math.min(z.ende - L, z.halte[0] + (i < 2 ? -900 + i * 700 : ((z.halte[1] - z.halte[0]) * i) / 5))); for (let n = 0; n < 12; n++) { z.i = 0; const p = punkt(z, z.s); if (!FZ.some(v => v.zug && v.K && (q => Math.hypot(q.x - p.x, q.y - p.y) < 900 + v.L)(punkt(v, v.s)))) break; z.s = z.s + 1100 < z.ende - L ? z.s + 1100 : L; } z.i = 0; z.naechster = z.halte.findIndex(h => h > z.s); return z; }
  function zugSchritt(z, dt) {
    if (z.warte > 0) { z.warte -= dt; z.v = 0; return; }
    let h = z.naechster >= 0 ? z.halte[z.naechster] - z.s : 1e9, frei = Math.min(z.frei ?? 1e9, z.ende - z.L / 2 - 2 - z.s); frei = Math.min(frei, WELT.grauFrei(z)); zuege.forEach(o => { if (o !== z && o.r === z.r && o.s > z.s) frei = Math.min(frei, o.s - o.L / 2 - z.s - z.L / 2 - 200); }); if (h < 0) h = 0; frei = Math.min(frei, h);
    const ziel = frei < 1 ? 0 : Math.min(z.max, 8 + frei * 0.11); z.v += Math.max(-60 * dt, Math.min(9 * dt, ziel - z.v)); z.s += Math.min((z.v / 3.6) * f * dt, Math.max(0, frei)); z.i = bei(z, z.s);
    if (z.naechster >= 0 && h < 1.5) { z.warte = 14; z.v = 0; z.naechster = z.naechster + 1 < z.halte.length ? z.naechster + 1 : -1; }
    else if (z.ende - z.L / 2 - z.s < 3) { z.r = 1 - z.r; const w = bahn()[z.r]; Object.assign(z, { K: w.K, E: w.E, Q: w.Q, N: w.N, C: w.C, ende: w.ende, halte: w.halt, s: z.L / 2 + 1, i: 0, v: 0, warte: 12, naechster: 0 }); }
  }
  /* Punkt auf dem linken Gleis (Züge fahren in der Schweiz links) */
  const gleisLage = (n, z) => (n < 2 ? 0 : n === 2 ? -15 : z && !z.grau ? (n === 3 ? 0 : -45) : n === 3 ? -30 : -15); /* ab drei Gleisen fahren eigene Züge auf einem anderen Gleis als die grauen */
  function zugPunkt(z, s) { const i = z.i, p = punkt(z, Math.max(0, Math.min(z.ende - 0.01, s))), u = Math.max(0, Math.min(1, p.u)), a = gleisLage(z.N[p.i], z), b = gleisLage(z.N[p.i + 1] ?? z.N[p.i], z), o = a + (b - a) * u * u * (3 - 2 * u); z.i = i; return { ...p, x: p.x - p.ty * o, y: p.y + p.tx * o }; }
  /* Wagen eines Zugs: Mitte, Richtung, Punkte über den Drehgestellen */
  function zugWagen(z) { let s = z.s + z.L / 2; return z.teile.map(([art, l]) => { const a = zugPunkt(z, s - l * 0.18), b = zugPunkt(z, s - l * 0.82); s -= l; const x = a.x - b.x, y = a.y - b.y, h = Math.hypot(x, y) || 1; return { art, l, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, tx: x / h, ty: y / h, vorn: a, hinten: b }; }); }

  /* ---------- Regeln: eine Auswertung pro Zeitschritt für alle ---------- */
  const V = VERKEHR({ kreisel: imKreisel, zeit: () => spielzeit, klapp: k => WELT.KLAPP.has(k), vorbei: (v, o) => { const p = lage(v), q = lage(o); return (p.x - q.x) * p.tx + (p.y - q.y) * p.ty > (v.L + o.L) / 2 + 14 || Math.hypot(p.x - q.x, p.y - q.y) > 700; }, get R() { return R; }, kachel, punkt, tafel: (k, a) => tafeln.get(k * 6 + a), form: v => { const q = lage(v), h = v.L / 2 - v.W / 2, n = Math.max(1, Math.ceil(h / 14)); return Array.from({ length: 2 * n + 1 }, (_, i) => { const u = ((i - n) / n) * h; return [q.x + q.tx * u, q.y + q.ty * u]; }); }, nase: (v, s) => { const i = v.i, p = punkt(v, Math.max(0, Math.min(v.ende - 0.01, s))), w = spur(v) + (v.aus || 0) * 17; v.i = i; return [p.x - p.ty * w, p.y + p.tx * w]; }, schritt: () => (4.6 / 3.6) * f });
  let streifenNah = [], streifenTakt = 0;
  /* Busse halten an der Haltestelle auf ihrer Seite */
  function haltestelle(v, dt) {
    if (v.typ !== "bus" && v.typ !== "gelenkbus") return 1e9; if (v.haltet > 0) { v.haltet -= dt; v.warum = "Haltestelle " + v.haltName; return 0; }
    for (let j = v.i; j < Math.min(v.K.length, v.i + 3); j++) { const F = V.anlage.get(v.K[j]); if (!F || !F.halt || v.hielt === v.K[j] || v.E[j]) continue; const d = v.C[j] + 75 - v.s, p = punkt(v, Math.min(v.ende - 0.01, v.C[j] + 75)), H = F.halt.find(h => -p.ty * h.qx + p.tx * h.qy > 0); if (!H || d < -20) continue; if (d < 3) { v.hielt = v.K[j]; v.haltet = 5; v.haltName = H.name; } return Math.max(0, d); }
    return 1e9;
  }
  function welt(dt) {
    const a = akt(), p = punkt(a, a.s), W = sicht === "oben" ? Math.max(2600, Math.min(5200, (0.75 * ansicht.w) / z)) : 1200 * raum.weit; a.i = bei(a, a.s); let neu = 0; spielzeit += dt;
    if (AUF) auftragBau(); for (const v of AUF ? [] : [...verkehr, ...fussvolk]) { if (v.K) { const c = R.mitte(v.K[v.i]); if (v.faehrt && Math.hypot(c[0] - p.x, c[1] - p.y) < W * (v.person ? 0.6 : 1.3) && kachel(v.K[v.i]) !== undefined && (v.wartet2 || 0) < 45) { v.person || kuerze(v); continue; } v.K = null; } if (neu++ < 8) setz(v, p, v.person ? W * 0.4 : W); }
    if (--streifenTakt < 0) { streifenTakt = 40; streifenNah = []; V.anlage.forEach(F => { if (F.streifen && Math.hypot(F.x - p.x, F.y - p.y) < W) streifenNah.push(F); }); }
    const eigen = FZ.filter(v => v.w === "strasse" && v.K && !v.parkt), L = [...eigen, ...verkehr.filter(v => v.K)], P = [...fussvolk, ...FZ.filter(v => v.w === "fuss" && !v.in)].filter(v => v.K), zug = WELT.alleZuege(); WELT.belegeBahn();
    if (!regeln) { L.forEach(v => schritt(v, dt)); P.forEach(v => fgSchritt(v, dt)); zuege.forEach(z => zugSchritt(z, dt)); WELT.tick(dt); return; }
    V.tick(dt); streifenNah.forEach(F => (F.wartet = false)); { const nah = FZ.filter(v => v.parkt && v.K && !v.in && v.w === "strasse").map(v => [v, punkt(v, v.s)]).filter(([, q]) => Math.hypot(q.x - p.x, q.y - p.y) < 1500).map(([v]) => { const q = lage(v); return { x: q.x, y: q.y, r: v.L / 2 + 14 }; }); P.forEach(v => fgSchritt(v, dt, nah)); }
    V.belege(L, P, zug); V.schranken(dt); const sirenen = eigen.filter(v => v.sirene && v.faehrt).map(v => [v, lage(v)]);
    for (const v of L) {
      if (v.rueck && v.faehrt) { rueckwaerts(v, dt); continue; }
      if (!v.faehrt && !v.grau) { v.warum = null; schritt(v, dt); continue; }
      const g = V.grenze(v), h = haltestelle(v, dt), frei = Math.min(g.frei, h); if (h > g.frei || h > 1e8) v.warum = frei < 26 ? g.warum : null; v.wer = frei < 60 ? g.wer : null;
      let platz = false; if (sirenen.length && !v.sirene) { const q = lage(v); platz = sirenen.some(([o, p]) => o !== v && (o.wartet2 || 0) % 7 < 3 && Math.hypot(p.x - q.x, p.y - q.y) < 420) /* steckt das Blaulicht fest, rollen die Wartenden zwischendurch weiter */; if (platz) { v.ausSoll = 1; v.warum = "Platz machen für das Blaulicht"; } }
      V.ausweichen(v, dt); schritt(v, dt, platz ? 0 : v.halt0 > 0 ? 0 : frei); if (v.halt0 > 0) v.halt0 -= dt;
      if (v.v < 1.5 && v.faehrt && frei < 26) { v.wartet2 = (v.wartet2 || 0) + dt; v.gewartet = (v.gewartet || 0) + dt; } else if (v.v > 4) v.wartet2 = 0;
    }
    FZ.forEach(v => { if (!v.in) return; const w = v.in, p = lage(w); v.x = p.x; v.y = p.y; v.tx = p.tx; v.ty = p.ty; v.v = w.v; });
    zuege.forEach(z => zugSchritt(z, dt)); WELT.tick(dt); if (AUF) zaehleVorbei();
  }
  /* ---------- Karte zeichnen ---------- */
  const cv = $("karte"), g = cv.getContext("2d", { alpha: false }), dpr = Math.min(2, window.devicePixelRatio || 1), STUFEN = [12, 20, 34, 56, 90], ansicht = { w: 0, h: 0 }, SK = 512;
  let stufe = 3, z = 1, cam = { x: 0, y: 0 }, folgen = true;
  const setzStufe = n => { stufe = Math.max(0, Math.min(STUFEN.length - 1, n)); z = Math.round(STUFEN[stufe] * dpr) / 150; };
  const hash = (a, b) => { let h = Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const flaeche = (c, k) => { const [x, y] = R.mitte(k); if (!form) c.rect(x - 75.6, y - 75.6, 151.2, 151.2); else { const r = 150 / Math.sqrt(3) + 0.8; for (let i = 0; i < 6; i++) { const a = ((60 * i - 90) * Math.PI) / 180, X = x + r * Math.cos(a), Y = y + r * Math.sin(a); i ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.closePath(); } };
  const kante = (c, k, d) => { const [x, y] = R.mitte(k), [u, v] = R.ri[d], h = form ? 75 / Math.sqrt(3) : 75; c.moveTo(x + 75 * u - h * v, y + 75 * v + h * u); c.lineTo(x + 75 * u + h * v, y + 75 * v - h * u); };
  /* Striche einer Strassenebene: Kurven aus kern.js, dazu der Pfad für die Zeichenfläche */
  function striche(t, A, aus, q) {
    const [x, y] = R.mitte(t.k);
    KERN.zuege(R, A, q).forEach(z => { const P = z.kv.P; z.x = x; z.y = y; z.p = c => { c.moveTo(x + P[0][0], y + P[0][1]); z.kv.gerade ? c.lineTo(x + P[3][0], y + P[3][1]) : c.bezierCurveTo(x + P[1][0], y + P[1][1], x + P[2][0], y + P[2][1], x + P[3][0], y + P[3][1]); }; aus.push(z); });
  }
  const breite = q => KERN.BREITE[q.k];
  /* ---- Malen wie im Spiel: Die Striche kommen aus dem Zeichencode des Spiels (zeichnen.js) ---- */
  const Z2 = ZEICHNER; let SPRITE = new Map(), spriteZ = 0;
  /* Ein Bild einmal malen und danach nur noch kopieren. h = halbe Grösse in Karteneinheiten */
  function kopie(c, name, x, y, h, malen) {
    if (spriteZ !== z) { SPRITE.clear(); spriteZ = z; } let q = SPRITE.get(name); if (!q) { const n = Math.ceil(h * z), s = document.createElement("canvas"); s.width = s.height = 2 * n; const k = s.getContext("2d"); k.setTransform(z, 0, 0, z, n, n); malen(k); if (SPRITE.size > 500) SPRITE.clear(); SPRITE.set(name, (q = { s, h: n / z })); }
    c.drawImage(q.s, x - q.h, y - q.h, 2 * q.h, 2 * q.h);
  }
  const duenn = () => 0.85 / z, zart = () => (STUFEN[stufe] < 34 ? 0.35 : 0.8) / z; /* Häuser und Bäume von weit weg dünner umranden */
  const baumBild = (c, x, y, art, nr, g = 1) => { g = Math.round(g * 5) / 5; kopie(c, `b${art}${nr % 6}/${g}`, x, y, 17 * g + 3, k => Z2.male(k, Z2.baum(art, nr, g), 0, 0, zart())); };
  const RI_KREUZ = (t, e) => t["s" + e].reduce((n, w) => n + (w ? 1 : 0), 0);
  const inStadt = t => { if (t.trott === undefined || t.trottS !== stand) { t.trottS = stand; t.trott = false; if (t.s0 && t.s0.some(w => w && (w & 15) > 1 && (w & 15) < 6)) for (let d = 0; d < R.n; d++) if (boden(R.nb(t.k, d)) === 4) t.trott = true; } return t.trott; };
  /* Bäume auf freien Flächen, gesetzt wie in src/modes/welt-karte.js: [x, y, Art, Nummer, Grösse] von der Mitte aus. Karte und 3D nehmen dieselben. */
  const HEXWALD = [[-38, -30], [22, -42], [-8, 4], [40, 18], [-36, 38], [10, 50]], HEXPARK = [[-30, -24], [34, 20]];
  function pflanzen(k, B, t) {
    const H = (i, j = 0) => hash(k + i * 7919, i + j * 31), P = [], baum = (x, y, art, nr, g) => P.push([x, y, art, nr, g]);
    if (B === 1 || B === 4 || WELT.belegtFlug && WELT.belegtFlug(k)) return P;
    if (t && (t.s0 || t.g0 || t.s1 || t.g1)) {
      if (form || t.s1 || t.g1) return P; const A = (t.s0 || []).map((w, d) => (w ? d : -1)).filter(d => d >= 0), G = (t.g0 || []).map((w, d) => (w ? d : -1)).filter(d => d >= 0), breit = Math.max(0, ...A.map(d => KERN.BREITE[(t.s0[d] & 15) - 1] / 2));
      if (A.length && inStadt(t)) return P;
      if (A.length === 2 && A[1] - A[0] === 2 && !G.length) { const b = 75 - breit - 8; if (b >= 16) [-1, 1].forEach((s, i) => { for (let j = 0; j < 3; j++) { if (H(j, i) < 0.45) continue; const u = ((j + 0.5) / 3) * 138 - 69, v = s * (breit + 4 + b / 2), art = H(j + 5, i) < 0.33 ? 1 : 0, g = Math.min(1, b / 30); A[0] ? baum(u, v, art, j + i, g) : baum(v, u, art, j + i, g); } }); }
      else if (A.length) { const f = 75 - breit; if (f < 23 || G.length || t.kreisel || A.length === 1) return P; [[-1, -1, 0, 3], [1, -1, 0, 1], [-1, 1, 2, 3], [1, 1, 2, 1]].forEach(([a, b, p, q], i) => { if (H(i + 9) > 0.5) return; const innen = A.length === 2 && A.includes(p) && A.includes(q); let d = f / 2; if (innen) { if (f < 26) return; d = Math.min(d, (f - 16) / 1.414); } baum(a * (75 - d), b * (75 - d), H(i + 20) < 0.33 ? 1 : 0, i, innen ? 0.7 : 0.9); }); }
      else if (G.length === 2 && G[1] - G[0] === 2) [-1, 1].forEach((s, i) => { if (H(i + 21) < 0.5) return; const u = 30 + H(i + 3) * 90 - 75, art = H(i + 7) < 0.33 ? 1 : 0; G[0] ? baum(u, 52 * s, art, i, 0.9) : baum(52 * s, u, art, i, 0.9); });
      return P;
    }
    if (form) { const nr = Math.floor(H(1) * 5); if (B === 2) HEXWALD.forEach(([u, v], i) => baum(u, v, (i + nr) % 3 === 1 ? 1 : 0, i, 0.9)); if (B === 3) HEXPARK.forEach(([u, v], i) => baum(u, v, 1, i, 0.9)); return P; }
    if (B === 2) { const nr = Math.floor(H(1) * 6); for (let i = 0; i < 25; i++) { const h = j => hash(nr * 977 + i, j + 3); baum(-58 + Math.floor(i / 5) * 29 + (h(3) - 0.5) * 16, -56 + (i % 5) * 28 + (h(4) - 0.5) * 14, h(1) < 0.75 ? 1 : 0, i, 0.95 + h(2) * 0.3); } return P; }
    const n = B === 3 ? 5 : 3; for (let i = 0; i < n * 4 && P.length < n; i++) { if (B !== 3 && H(i) > 0.4) continue; const u = -50 + 100 * H(i + 5), v = -50 + 100 * H(i + 17); if (P.some(p => Math.hypot(p[0] - u, p[1] - v) < 32)) continue; baum(u, v, H(i + 29) < 0.33 ? 1 : 0, i, B === 3 ? 1.1 : 1); if (B !== 3 && i > 2) break; }
    return P;
  }
  function gruen(c, k, B, t) {
    const [x, y] = R.mitte(k), P = pflanzen(k, B, t), leer = !(t && (t.s0 || t.g0 || t.s1 || t.g1)), alle = q => P.forEach(b => Z2.male(q, Z2.baum(b[2], b[3], b[4]), b[0], b[1], zart()));
    if (leer && B === 2 && P.length) return kopie(c, "wald" + Math.floor(hash(k + 7919, 1) * (form ? 5 : 6)), x, y, 100, alle);
    if (leer && form && B === 3) kopie(c, "park", x, y, 80, s => { s.beginPath(); s.moveTo(-50, 40); s.quadraticCurveTo(0, -10, 50, -40); s.lineWidth = 6; s.lineCap = "round"; s.strokeStyle = "#c9b48a"; s.stroke(); });
    if (leer && form && B === 0) kopie(c, "wiese", x, y, 80, s => { s.beginPath(); [[-30, -20], [20, 10], [-10, 40], [35, -35]].forEach(([u, v]) => { s.moveTo(u - 6, v); s.lineTo(u - 3, v - 7); s.lineTo(u, v); s.lineTo(u + 3, v - 7); s.lineTo(u + 6, v); }); s.lineWidth = Math.max(1.1, 0.5 / z); s.strokeStyle = "#7fb36a"; s.stroke(); });
    P.forEach(b => baumBild(c, x + b[0], y + b[1], b[2], b[3], b[4]));
  }
  /* Strassen einer Ebene: zuerst alle Flächen, dann alle Linien */
  function strassen(c, T, e) {
    const S = T.filter(t => t["s" + e]), L = S.map(t => { const m = R.mitte(t.k); return [m, Z2.strasse(t["s" + e], form, t.kreisel, e === 1, e === 0 ? V.anlage.get(t.k)?.bucht || 0 : 0), t]; }), fuss = [];
    if (e === 0) { const P = []; S.forEach(t => inStadt(t) && striche(t, t.s0, P, t.q0)); const Q = P.filter(q => q.k > 0 && q.k < 5); if (Q.length) { const G = new Map(); Q.forEach(q => (G.get(q.k) || G.set(q.k, []).get(q.k)).push(q)); c.lineCap = "butt"; [[62, "#cfc8b8"], [60, "#f3efe6"]].forEach(([w, f]) => G.forEach((q, k) => { c.beginPath(); q.forEach(o => o.p(c)); c.lineWidth = KERN.BREITE[k] + w; c.strokeStyle = f; c.stroke(); })); } }
    L.forEach(([m, z]) => Z2.male(c, z[0], m[0], m[1], duenn())); /* keine Naht zwischen zwei Kacheln */ c.beginPath(); S.forEach(t => { const [x, y] = R.mitte(t.k); t["s" + e].forEach((w, d) => { if (!w || (w & 15) > 5) return; const [u, v] = R.ri[d], b = KERN.BREITE[(w & 15) - 1] / 2 - 1.5; c.moveTo(x + 75 * u - b * v, y + 75 * v + b * u); c.lineTo(x + 75 * u + b * v, y + 75 * v - b * u); }); }); c.lineCap = "butt"; c.lineWidth = 3; c.strokeStyle = Z2.FARBE.strasse || "#eeeeee"; form && c.stroke(); L.forEach(([m, z]) => Z2.male(c, z[1], m[0], m[1], duenn())); void fuss;
  }
  function gleise(c, T, e) {
    const L = T.filter(t => t["g" + e]).map(t => { const A = t["g" + e], auf = !!t["s" + e] && t["s" + e].some(w => w && (w & 15) < 6); return [R.mitte(t.k), Z2.gleis(A.join(), () => KERN.baender(R, A, t["r" + e]), form, auf)]; });
    if (e === 1) { c.beginPath(); T.forEach(t => t.g1 && KERN.baender(R, t.g1, t.r1).forEach(q => { const m = R.mitte(t.k); q.rand.forEach(P => P.forEach((p, i) => (i ? c.lineTo(m[0] + p[0], m[1] + p[1]) : c.moveTo(m[0] + p[0], m[1] + p[1])))); })); c.lineCap = "butt"; c.lineWidth = Math.max(3, 1.4 / z); c.strokeStyle = INK; c.stroke(); }
    for (let i = 0; i < 3; i++) if (i !== 1 || STUFEN[stufe] >= 20) L.forEach(([m, q]) => Z2.male(c, q[i], m[0], m[1], duenn()));
  }
  /* Ein Bildstück von 512 × 512 Bildpunkten */
  function bildstueck(cx, cy) {
    const t0 = performance.now(), W = SK / z, X = cx * W, Y = cy * W, c0 = document.createElement("canvas"); c0.width = c0.height = SK;
    const c = c0.getContext("2d", { alpha: false }), fehlt = new Set(), K = [], st = STUFEN[stufe];
    c.fillStyle = form ? Z2.LAND.wiese : "#ffffff"; c.fillRect(0, 0, SK, SK); c.setTransform(z, 0, 0, z, -X * z, -Y * z);
    const RA = 1; for (let b = Math.floor(Y / R.RH) - RA; b <= Math.floor((Y + W) / R.RH) + RA; b++) for (let a = Math.floor(X / 150) - RA; a <= Math.floor((X + W) / 150) + RA; a++) { const sx = Math.floor(a / BL), sy = Math.floor(b / BL); if (!gueltig(sx, sy)) continue; const q = blaetter.get(nr(sx, sy)); if (!q || !q.da) { fehlt.add(nr(sx, sy)); continue; } K.push(R.key(a, b)); }
    const T = K.map(kachel).filter(Boolean), B = K.map(boden);
    /* Boden: jede Kachel hat genau eine Art */
    const L = Z2.LAND; [[3, form ? L.park : st < 20 ? "#e4f3da" : null], [2, form ? L.wald : st < 20 ? "#cde6cb" : null], [4, form ? L.stadt : "#e9e4da"], [1, "#8fd0ff"]].forEach(([a, f]) => { if (!f) return; c.beginPath(); K.forEach((k, i) => B[i] === a && flaeche(c, k)); c.fillStyle = f; c.fill(); });
    if (st >= 34) { c.beginPath(); K.forEach((k, i) => { for (let d = 1; d <= R.n / 2; d++) if (B[i] !== 1 || boden(R.nb(k, d)) !== 1) kante(c, k, d); }); c.setLineDash(form ? [5, 4] : [2, 3]); c.lineCap = "butt"; c.lineWidth = form ? 0.9 : 0.8; c.strokeStyle = form ? "#a9b3a2" : "#d0d0d0"; c.stroke(); c.setLineDash([]); }
    c.beginPath(); K.forEach((k, i) => { if (B[i] === 1) for (let d = 0; d < R.n; d++) { const n = R.nb(k, d), [s, zz] = R.sz(n); if (s >= 0 && zz >= 0 && boden(n) !== 1 && blaetter.get(blattVon(n))?.da) kante(c, k, d); } });
    c.lineCap = "round"; c.strokeStyle = INK; c.lineWidth = Math.max(1.4, 0.8 / z); c.stroke();
    if (st >= 34) { c.beginPath(); K.forEach((k, i) => { if (B[i] !== 1) return; const [x, y] = R.mitte(k); for (let j = 0; j < 3; j++) { const u = x + 110 * (hash(k, j) - 0.5), v = y - 45 + 45 * j + 20 * (hash(k, j + 9) - 0.5); c.moveTo(u - 6, v); c.quadraticCurveTo(u - 3, v - 2.5, u, v); c.quadraticCurveTo(u + 3, v + 2.5, u + 6, v); } }); c.strokeStyle = INK; c.lineWidth = 0.6; c.stroke(); }
    K.forEach((k, i) => { if (B[i] !== 4) return; const [s, zz] = R.sz(k), [x, y] = R.mitte(k); if (form) { const n = Math.abs(s * 3 + zz) % 4; kopie(c, "dorf" + n, x, y, 82, q => Z2.male(q, Z2.dorf(n), 0, 0, zart())); } else { const a = s & 7, b = zz & 7; kopie(c, `stadt${a},${b}`, x, y, 76, q => Z2.male(q, Z2.stadt(a, b), 0, 0, zart())); } });
    /* Strassen und Gleise nach Höhe */
    const hoehe = e => { const S = []; T.forEach(t => t["s" + e] && striche(t, t["s" + e], S, t["q" + e])); return S; }, SU = hoehe(-1), GU = []; T.forEach(t => t["g-1"] && striche(t, t["g-1"].map(w => (w ? 1 : 0)), GU, t["r-1"]));
    strassen(c, T, 0); gleise(c, T, 0);
    if (SU.length + GU.length) { c.setLineDash([14, 12]); c.lineWidth = 3; c.strokeStyle = "#8d8d8d"; c.beginPath(); SU.concat(GU).forEach(q => q.p(c)); c.stroke(); c.setLineDash([]); }
    if (st >= 20) { K.forEach((k, i) => gruen(c, k, B[i], kachel(k))); K.forEach(k => dinge(c, k, kachel(k))); }
    strassen(c, T, 1); gleise(c, T, 1); weltKarte(c, X, Y, X + W, Y + W);
    /* Strassennamen */
    if (st >= 34) {
      const gr = Math.min(30, Math.max(14, (12 * dpr) / z)); c.font = `${gr}px "Patrick Hand",sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = INK; c.strokeStyle = "#eeeeee"; c.lineWidth = gr / 4; c.lineJoin = "round";
      T.forEach(t => {
        const A = t.s0; if (!t.n || !A || t.g0 || t.s1 || t.nk > 5 || t.kreisel) return; const [s, y] = R.sz(t.k), P = A.map((w, d) => (w ? d : -1)).filter(d => d >= 0); if (P.length !== 2 || P[1] - P[0] !== R.n / 2) return;
        const p = kachel(R.nb(t.k, P[0])), q = kachel(R.nb(t.k, P[1])); if (!p || !q || p.n !== t.n || q.n !== t.n || (P[0] % 2 ? s : y) % 7) return; const l = D.namen[t.n]; if (c.measureText(l).width > 330) return;
        const O = R.mitte(t.k), v = R.ri[P[1]]; let w = Math.atan2(v[1], v[0]); if (w > 1.6 || w <= -1.57) w += w > 0 ? -Math.PI : Math.PI; c.save(); c.translate(O[0], O[1]); c.rotate(w); c.strokeText(l, 0, 0); c.fillText(l, 0, 0); c.restore();
      });
    }
    const dt = performance.now() - t0; M.stueck++; M.stueckZeit += dt; M.stueckMax = Math.max(M.stueckMax, dt);
    return { c: c0, fehlt: fehlt.size ? fehlt : null, alt: false, zeit: performance.now() };
  }
  /* Feste Dinge der anderen Welten: Piste, Rollwege, Kurslinien, Häfen, Schleusen, Landeplätze, Perrons */
  function weltKarte(c, X0, Y0, X1, Y1) {
    const fein = STUFEN[stufe] >= 20, da = (x, y, r = 260) => x > X0 - r && x < X1 + r && y > Y0 - r && y < Y1 + r, zieh = P => { c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); };
    const F = WELT.flaechen().filter(q => q.box[2] > X0 && q.box[0] < X1 && q.box[3] > Y0 && q.box[1] < Y1), text = (t, x, y, g = 15) => { const h = Math.max(g, (12 * dpr) / z); c.font = `${h}px "Patrick Hand",sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = h / 5; c.strokeStyle = "#ffffffdd"; c.fillStyle = INK; c.strokeText(t, x, y); c.fillText(t, x, y); };
    c.lineJoin = "round"; F.filter(q => q.netz === "wasser").forEach(q => { zieh(q.P); c.setLineDash([22, 26]); c.lineCap = "butt"; c.lineWidth = Math.max(3, 1.1 / z); c.strokeStyle = "#ffffffb0"; c.stroke(); c.setLineDash([]); });
    const L = F.filter(q => q.netz === "flug").sort((a, b) => (a.art === "piste") - (b.art === "piste")); c.lineCap = "round"; [[INK, 6], ["", 0]].forEach(([f0, zu]) => L.forEach(q => { zieh(q.P); c.lineWidth = q.b + zu; c.strokeStyle = f0 || (q.art === "piste" ? "#c9ccd4" : "#dfe1e6"); c.stroke(); }));
    L.forEach(q => { zieh(q.P); c.lineCap = "butt"; if (q.art === "piste") { c.setLineDash([60, 45]); c.lineWidth = 7; c.strokeStyle = "#fff"; } else { c.lineWidth = 4; c.strokeStyle = "#e0b400"; } c.stroke(); c.setLineDash([]); if (q.art === "piste") [q.P[1], q.P[q.P.length - 2]].forEach(p => { c.save(); c.translate(p[0], p[1]); c.rotate(Math.atan2(p[3], p[2])); c.fillStyle = "#fff"; for (let i = -4; i < 4; i++) c.fillRect(-28, i * 22 + 4, 56, 13); c.restore(); }); });
    WELT.PLATZ.forEach(o => { const x = o.x * f, y = o.y * f; if (!da(x, y)) return; if (o.art === "heli") { c.beginPath(); c.arc(x, y, 80, 0, 7); c.fillStyle = "#e6e8ec"; c.fill(); c.lineWidth = 5; c.strokeStyle = "#d8241c"; c.stroke(); c.beginPath(); c.moveTo(x - 24, y - 34); c.lineTo(x - 24, y + 34); c.moveTo(x + 24, y - 34); c.lineTo(x + 24, y + 34); c.moveTo(x - 24, y); c.lineTo(x + 24, y); c.lineWidth = 11; c.stroke(); } if (o.art === "flug") { const p = [WELT.STAND[5].e.p[0] * f + 260, WELT.STAND[5].e.p[1] * f - 200]; c.fillStyle = "#dfe6ee"; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(...p, 34, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.arc(...p, 20, 0, 7); c.fillStyle = "#8fb7d6"; c.fill(); c.stroke(); fein && text("Tower", p[0], p[1] - 52); } });
    WELT.haefen.forEach(o => { const q = WELT.ortVon(o); if (!da(q.x, q.y)) return; const nx = -q.ty, ny = q.tx; c.save(); c.translate(q.x + nx * 95, q.y + ny * 95); c.rotate(Math.atan2(q.ty, q.tx)); c.fillStyle = "#c9a26a"; c.strokeStyle = INK; c.lineWidth = 2.4; c.fillRect(-110, -13, 220, 26); c.strokeRect(-110, -13, 220, 26); [-90, -30, 30, 90].forEach(u => { c.beginPath(); c.arc(u, -13, 5, 0, 7); c.fillStyle = "#5c4630"; c.fill(); }); c.restore(); if (fein) text("⚓ " + o.name, q.x + nx * 135, q.y + ny * 135); });
    WELT.halte.forEach(o => { const q = WELT.ortVon(o); if (!da(q.x, q.y)) return; const a = (q.n * 30) / 2 + 26; c.save(); c.translate(q.x, q.y); c.rotate(Math.atan2(q.ty, q.tx)); c.fillStyle = "#e9e3d6"; c.strokeStyle = INK; c.lineWidth = 2; [-1, 1].forEach(e => { c.fillRect(-q.nach, e * a - 8, q.vor + q.nach, 16); c.strokeRect(-q.nach, e * a - 8, q.vor + q.nach, 16); }); c.restore(); });
    WELT.SCHLEUSE.forEach(S => { const A = S.tore.map(WELT.ortVon); if (!A.some(q => da(q.x, q.y, 700))) return; const P = F.find(q => q.art === "fluss" && q.P.some(p => Math.hypot(p[0] - A[0].x, p[1] - A[0].y) < 30)); if (!P) return; const i = P.P.findIndex(p => Math.hypot(p[0] - A[0].x, p[1] - A[0].y) < 30), j = P.P.findIndex(p => Math.hypot(p[0] - A[S.n].x, p[1] - A[S.n].y) < 30), T = P.P.slice(Math.min(i, j), Math.max(i, j) + 1); zieh(T); c.lineCap = "butt"; c.lineWidth = 176; c.strokeStyle = INK; c.stroke(); c.lineWidth = 170; c.strokeStyle = "#c9c2b4"; c.stroke(); c.lineWidth = 128; c.strokeStyle = "#8fd0ff"; c.stroke(); fein && text(S.name, A[0].x, A[0].y - 120); });
  }
  /* rechte Spur: Abstand von der Strassenmitte */
  const spur = q => (q.w === "wasser" ? q.quer ?? 42 : q.w === "flug" ? 0 : q.parkt ? KERN.BREITE[q.kl ?? 2] / 2 + q.W / 2 + 5 : q.person ? (q.kl === 6 ? 0 : KERN.BREITE[q.kl ?? 2] / 2 + 8) : q.kl === 6 ? 0 : KERN.BREITE[q.kl ?? 2] / 4);
  /* Lage eines Fahrzeugs auf der Karte: Mitte, Richtung, Punkte vorn und hinten auf dem Weg */
  function lage(q) {
    if (q.in) return lage(q.in); if (q.person && q.S) return fgLage(q); if (q.zug) { const o = zugWagen(q)[0]; return { x: o.x, y: o.y, tx: o.tx, ty: o.ty, vorn: o.vorn, hinten: o.hinten }; }
    const i = q.i, p = punkt(q, q.s), l = q.L * 0.32, a = punkt(q, Math.min(q.ende - 0.01, q.s + l)), b = punkt(q, Math.max(0, q.s - l)); q.i = i;
    let tx = a.x - b.x, ty = a.y - b.y, h = Math.hypot(tx, ty); if (h < 1) { tx = p.tx; ty = p.ty; h = 1; } tx /= h; ty /= h;
    /* breitere und schmalere Strassen: Spur weich wechseln */
    const br = (q.spur = q.spur === undefined ? spur(q) : q.spur + Math.max(-0.6, Math.min(0.6, spur(q) - q.spur)) * (q.w === "wasser" ? 0.6 : 1));
    const w = br + (q.aus || 0) * 17; /* Ausweichen auf die Wiese */
    return { x: (a.x + b.x) / 2 - ty * w, y: (a.y + b.y) / 2 + tx * w, tx, ty, vorn: a, hinten: b };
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
    if (v.K.length > v.i + 1) { const ort1 = v.person && v.S ? s => fgOrt({ ...v, q: null, aussen: 0 }, s) : s => punkt(v, s), bis = v.person && v.halt != null ? v.halt : v.ende; g.beginPath(); const p = ort1(v.s); g.moveTo(p.x, p.y); for (let s = v.s; s < Math.min(bis, v.s + 2600); s += 25) { const q = ort1(s); g.lineTo(q.x, q.y); } v.i = bei(v, v.s); g.setLineDash([2, 16]); g.lineCap = "round"; g.lineWidth = Math.max(7, 3 / z); g.strokeStyle = v.farbe; g.globalAlpha = 0.75; g.stroke(); g.globalAlpha = 1; g.setLineDash([]); }
    const X0 = x0 / z - 200, Y0 = y0 / z - 200, X1 = (x0 + w) / z + 200, Y1 = (y0 + h) / z + 200, da = q => q.x > X0 && q.x < X1 && q.y > Y0 && q.y < Y1;
    beweglich(g, X0, Y0, X1, Y1); weltBeweglich(g, X0, Y0, X1, Y1);
    /* Leute: Kreis von oben mit Schultern */
    if (STUFEN[stufe] >= 20) [...fussvolk.filter(q => q.K && q.x !== undefined), ...FZ.filter(q => q.w === "fuss" && !q.in && q.x !== undefined)].forEach(q => { if (!da(q)) return; const k = Math.max(1, 7 / (13 * z)); g.save(); g.translate(q.x, q.y); g.rotate(Math.atan2(q.ty || 0, q.tx || 1)); g.scale(k, k); if (!q.grau && q.w) { g.beginPath(); g.arc(0, 0, 11, 0, 7); g.lineWidth = 2.4; g.strokeStyle = q.farbe; g.stroke(); } g.beginPath(); g.ellipse(0, 0, 3.6, 6.4, 0, 0, 7); g.fillStyle = JACKE[(q.art || 0) % JACKE.length]; g.fill(); g.lineWidth = 1; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.arc(0.6, 0, 3, 0, 7); g.fillStyle = HAAR[(q.art || 0) % HAAR.length]; g.fill(); g.stroke(); g.restore(); });
    if (spielFilm !== null) return void (male2 && male2());
    if (AUF) maleAuftrag(g);
    WELT.alleZuege().forEach(q => { if (!q.K || q.E[q.i] === -1) return; zugWagen(q).forEach((o, i) => { if (!da(o)) return; g.save(); g.translate(o.x, o.y); g.rotate(Math.atan2(o.ty, o.tx)); const l = o.l - 7; g.lineWidth = Math.max(1.6, 1 / z); g.strokeStyle = INK; g.fillStyle = o.art === "gueter" ? ["#2f7fc1", "#e9ecec", "#8a5bb5", "#e0762e"][i % 4] : q.farbe; g.beginPath(); g.roundRect(-l / 2, -13, l, 26, o.art === "lok" ? 7 : 3); g.fill(); g.stroke(); if (o.art !== "gueter") { g.fillStyle = "#fbfbf8"; g.fillRect(-l / 2 + 12, -6, l - 24, 12); } if (o.art === "lok") { g.fillStyle = "#d6ecf5"; g.fillRect(l / 2 - 14, -9, 7, 18); g.fillRect(-l / 2 + 7, -9, 7, 18); } g.restore(); }); });
    const hinten = q => (q.w === "flug" ? 3 : q.w === "wasser" ? 0 : 1); [...WELT.graueSchiffe, ...verkehr.filter(q => q.K && q.E[q.i] !== -1), ...FZ.filter(q => q.K && !q.zug && !q.person)].sort((a, b) => hinten(a) - hinten(b)).forEach(q => {
      if (!q.bild) q.bild = grauBild(q.typ); const p = lage(q); if (!da(p)) return; const k = Math.max(1, (q.grau ? 16 : 26) / (q.L * z)), S = sprite(q.bild, k * z * (q.bk || (q.L > 200 ? q.L / 200 : 1))); /* aus der Ferne grösser */
      if (!S) return; const w = Math.atan2(p.ty, p.tx); if (q.hoch > 1 && q.w === "flug") { g.save(); g.globalAlpha = 0.18; g.translate(p.x + 30 + q.hoch * 0.5, p.y + 30 + q.hoch * 0.5); g.rotate(w); g.beginPath(); g.ellipse(0, 0, q.L * 0.42, q.L * 0.1, 0, 0, 7); g.ellipse(-q.L * 0.05, 0, q.L * 0.1, q.L * 0.42, 0, 0, 7); g.fillStyle = "#000"; g.fill(); g.restore(); }
      g.save(); g.translate(p.x, p.y); g.rotate(w);
      if (q.glieder) return gliedBild(q), g.restore();
      g.scale(1 / z, 1 / z); g.drawImage(S, -S.width / 2, -S.height / 2); g.scale(z, z);
      if (q.sirene) { const an = Math.floor(performance.now() / 260) % 2; [-1, 1].forEach((e, i) => { g.beginPath(); g.arc(q.L * 0.1, e * q.W * 0.28, 5, 0, 7); g.fillStyle = i === an ? "#2f6fff" : "#bcd4ff"; g.fill(); }); }
      if (q.schlepp) { g.fillStyle = "#ffd23a"; g.strokeStyle = INK; g.lineWidth = 3; for (let n = 0; n < WELT.FLUG[q.typ][4]; n++) { g.fillRect(q.L / 2 + 14 + n * 44, -13, 36, 26); g.strokeRect(q.L / 2 + 14 + n * 44, -13, 36, 26); } }
      const bl = blinker(q); if (bl && Math.floor(performance.now() / 380) % 2) { g.fillStyle = "#ff9a1f"; [q.L / 2 - 3, -q.L / 2 + 3].forEach(u => { g.beginPath(); g.arc(u, bl * (q.W / 2 - 1), 4, 0, 7); g.fill(); }); }
      g.restore();
    });
    male2 && male2();
  }
  /* Gelenkbus und Tram: jedes Glied für sich auf seinem Weg */
  function glieder(q) { const n = q.glieder, l = q.L / n; return Array.from({ length: n }, (_, i) => { const s = q.s + q.L / 2 - (i + 0.5) * l, j = q.i, a = punkt(q, Math.max(0, Math.min(q.ende - 0.01, s + l * 0.32))), b = punkt(q, Math.max(0, Math.min(q.ende - 0.01, s - l * 0.32))); q.i = j; let x = a.x - b.x, y = a.y - b.y, h = Math.hypot(x, y); if (h < 1) { x = a.tx; y = a.ty; h = 1; } x /= h; y /= h; const w = (q.spur ?? 0) + (q.aus || 0) * 17, r = h < l * 0.5 ? (s < l / 2 ? s - l * 0.32 : 0) : 0; return { x: (a.x + b.x) / 2 - y * w + x * Math.min(0, r), y: (a.y + b.y) / 2 + x * w + y * Math.min(0, r), tx: x, ty: y, l, vorn: a, hinten: b }; }); }
  function gliedBild(q) { const o0 = lage(q); g.rotate(-Math.atan2(o0.ty, o0.tx)); g.translate(-o0.x, -o0.y); const T = glieder(q); T.forEach((o, i) => { g.save(); g.translate(o.x, o.y); g.rotate(Math.atan2(o.ty, o.tx)); g.fillStyle = q.farbe; g.strokeStyle = INK; g.lineWidth = Math.max(1.6, 1 / z); g.beginPath(); g.roundRect(-o.l / 2 + 2, -q.W / 2, o.l - 4, q.W, i && i < T.length - 1 ? 2 : 6); g.fill(); g.stroke(); g.fillStyle = "#f7f7f2"; g.fillRect(-o.l / 2 + 12, -q.W / 2 + 6, o.l - 26, q.W - 12); if (!i) { g.fillStyle = "#b9d3e6"; g.fillRect(o.l / 2 - 10, -q.W / 2 + 3, 5, q.W - 6); } g.restore(); }); }
  /* Blinker: biegt das Fahrzeug an der nächsten Kreuzung ab? −1 links, 1 rechts */
  function blinker(v) { if (!v.K || v.zug || v.person || v.parkt || v.w === "wasser" || v.w === "flug" || !v.faehrt) return 0; if (v.ueber) return -1; for (let j = Math.max(1, v.i); j < v.K.length - 1 && v.C[j] < v.s + 190; j++) { if (!V.kreuzung(v.K[j], v.E[j])) continue; const a = R.richtung(v.K[j], v.K[j + 1]); if (a < 0) return 0; const w = winkel(v, j, a); return w > 35 ? 1 : w < -35 ? -1 : 0; } return 0; }
  let male2 = null; /* Wiederholung zeichnet darüber */
  const JACKE = ["#d8432f", "#3aa0ff", "#41c46a", "#ffd23a", "#a777ff", "#ff9a3a", "#2f8f8a", "#e78fa8"], HAAR = ["#3a2618", "#c9a05a", "#1d1410", "#a8492a", "#d9d9d9"];
  /* Fahrzeugbild einmal in der richtigen Grösse zeichnen, danach nur noch kopieren (das SVG jedes Mal neu zu zeichnen ist auf Computern teuer) */
  const SPR = new Map();
  function sprite(bild, k) { if (!bild.complete || !bild.naturalWidth) return null; const q = Math.round(k * 50) / 50; let m = SPR.get(bild); if (!m) SPR.set(bild, (m = new Map())); let c = m.get(q); if (!c) { c = document.createElement("canvas"); c.width = Math.ceil(220 * q); c.height = Math.ceil((220 * q * bild.naturalHeight) / bild.naturalWidth); c.getContext("2d").drawImage(bild, 0, 0, c.width, c.height); if (m.size > 6) m.clear(); m.set(q, c); } return c; }
  /* Platz einer Tafel oder Ampel an der Zufahrt d: rechts neben der Strasse, wo man anhält */
  function ampelOrt(k, e, d) { const t = kachel(k), c = R.mitte(k), q = (t["q" + e] && t["q" + e][d]) || R.ri[d], b = KERN.BREITE[(t["s" + e][d] & 15) - 1] / 2 + 9, h = 72; return [c[0] + R.ri[d][0] * h + q[1] * b, c[1] + R.ri[d][1] * h - q[0] * b, q]; }
  /* Ampeln und Schranken: ändern sich, darum nicht im Kartenbild */
  function beweglich(c, X0, Y0, X1, Y1) {
    if (!regeln || STUFEN[stufe] < 20) return;
    V.anlage.forEach(F => { if (!F.ampel) return; const [x, y] = R.mitte(F.k), t = kachel(F.k); if (x < X0 || x > X1 || y < Y0 || y > Y1 || !t || !t.s0) return; t.s0.forEach((w, d) => { if (!w || (w & 15) > 6) return; const o = ampelOrt(F.k, 0, d), l = V.ampel(F.k, 0, d); c.beginPath(); c.arc(o[0], o[1], 9, 0, 7); c.fillStyle = { rot: "#e2261c", gelb: "#ffc42e", gruen: "#2fb35a" }[l]; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); }); });
    V.zu.forEach((_, k) => { const [x, y] = R.mitte(k), t = kachel(k); if (x < X0 || x > X1 || y < Y0 || y > Y1 || !t) return; t.s0 && t.g0 && t.s0.forEach((w, d) => { if (!w || (w & 15) > 6 || (kachel(R.nb(k, d)) || {}).g0) return; const b = KERN.BREITE[(w & 15) - 1] / 2 + 6, [u, v] = R.ri[d], h = 70; c.beginPath(); c.moveTo(x + u * h - v * b, y + v * h + u * b); c.lineTo(x + u * h + v * b, y + v * h - u * b); c.lineCap = "butt"; c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); c.lineWidth = 4.6; c.strokeStyle = "#fff"; c.stroke(); c.setLineDash([9, 9]); c.strokeStyle = "#e2261c"; c.stroke(); c.setLineDash([]); }); });
  }
  /* Signale, Schleusentore, offene Brücken, Hindernisse, Verkehrsdienst, Sprechblasen */
  function weltBeweglich(c, X0, Y0, X1, Y1) {
    if (STUFEN[stufe] < 20) return; const da = q => q.x > X0 && q.x < X1 && q.y > Y0 && q.y < Y1, zeichen = (t, x, y, g) => { c.font = `${Math.max(g, (17 * dpr) / z)}px sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = INK; c.fillText(t, x, y); };
    WELT.signale.forEach(o => { const q = WELT.ortVon(o); if (!da(q) || q.e < 0) return; const a = (q.n * 30) / 2 + 16, x = q.x + q.ty * a, y = q.y - q.tx * a; c.beginPath(); c.arc(x, y, 10, 0, 7); c.fillStyle = WELT.zeigtRot(o) ? "#e2261c" : "#2fb35a"; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); c.beginPath(); c.moveTo(x + q.tx * 12, y + q.ty * 12); c.lineTo(x + q.tx * 24, y + q.ty * 24); c.stroke(); });
    WELT.tore.forEach(o => { const q = WELT.ortVon(o); if (!da(q)) return; const n = [-q.ty, q.tx], l = o.zu ? 64 : 12; c.lineCap = "round"; [-1, 1].forEach(e => { c.beginPath(); c.moveTo(q.x + n[0] * 66 * e, q.y + n[1] * 66 * e); c.lineTo(q.x + n[0] * (66 - l) * e - q.tx * (o.zu ? 14 : 56), q.y + n[1] * (66 - l) * e - q.ty * (o.zu ? 14 : 56)); c.lineWidth = 13; c.strokeStyle = INK; c.stroke(); c.lineWidth = 8; c.strokeStyle = o.zu ? "#a5714a" : "#6fbf73"; c.stroke(); }); });
    WELT.SCHLEUSE.forEach(S => S.stand.forEach((h, i) => { const a = WELT.ortVon(S.tore[i]), b = WELT.ortVon(S.tore[i + 1]); if (da(a)) zeichen(S.wechsel[i] > 0 ? "⇅" : h ? "▼" : "▲", (a.x + b.x) / 2 + 50, (a.y + b.y) / 2, 26); }));
    WELT.KLAPP.forEach((_, k) => { const [x, y] = R.mitte(k); if (!da({ x, y })) return; c.beginPath(); c.arc(x, y, 52, 0, 7); c.fillStyle = "#8fd0ff"; c.fill(); c.lineWidth = 6; c.strokeStyle = "#d8241c"; c.setLineDash([14, 10]); c.stroke(); c.setLineDash([]); });
    WELT.EREIGNIS.forEach(e => { const [x, y] = R.mitte(e.k); if (!da({ x, y })) return; const an = spielzeit > e.ab; if (e.art === "unfall" && an) { c.beginPath(); c.arc(x, y, 300, 0, 7); c.fillStyle = "#3aa0ff30"; c.fill(); } c.beginPath(); c.arc(x, y, 46, 0, 7); c.fillStyle = an ? "#ffd23a" : "#fff"; c.fill(); c.lineWidth = 5; c.strokeStyle = "#d8241c"; c.stroke(); zeichen(an ? { fels: "🪨", bau: "🚧", umzug: "🎺", unfall: "💥" }[e.art] : "⚠", x, y, 44); });
    V.dienst.forEach((_, k) => { const [x, y] = R.mitte(k); if (da({ x, y })) zeichen("👮", x, y, 40); });
    const S = WELT.fallschirm; if (S) zeichen("🪂", S.x, S.y - S.h * 0.3, 60);
    FZ.forEach(v => { if (!v.sagt || v.in) return; if ((v.sagtBis || 0) < performance.now()) return void (v.sagt = null); const p = lage(v), h = Math.max(20, (15 * dpr) / z); c.font = `${h}px "Patrick Hand",sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; const b = c.measureText(v.sagt).width + h; c.beginPath(); c.roundRect(p.x - b / 2, p.y - h * 3.1, b, h * 1.6, h * 0.5); c.moveTo(p.x - h * 0.3, p.y - h * 1.5); c.lineTo(p.x, p.y - h * 0.8); c.lineTo(p.x + h * 0.3, p.y - h * 1.5); c.fillStyle = "#fff"; c.fill(); c.lineWidth = h / 10; c.strokeStyle = INK; c.stroke(); c.fillStyle = INK; c.fillText(v.sagt, p.x, p.y - h * 2.3); });
  }
  /* Feste Dinge einer Kachel: Fussgängerstreifen, Haltestelle, Tafeln, Bäume, Bänke */
  function dinge(c, k, t) {
    const F = V.anlage.get(k), fein = STUFEN[stufe] >= 34;
    if (F && F.streifen) { const n = Math.floor((2 * F.halb - 4) / 9); c.save(); c.translate(F.x, F.y); c.rotate(Math.atan2(F.qy, F.qx)); c.beginPath(); for (let i = 0; i < n; i++) c.rect(-(n * 9 - 3.2) / 2 + i * 9, -15, 5.8, 30); c.fillStyle = "#ffd23a"; c.fill(); if (fein) { c.lineWidth = Math.max(0.5, 0.4 / z); c.strokeStyle = "#8a6d00"; c.stroke(); } c.restore(); }
    if (F && F.halt && fein) F.halt.forEach(h => { c.save(); c.translate(h.x, h.y); c.rotate(Math.atan2(h.qy, h.qx)); if (h.dach) { c.fillStyle = "#b9d3e6"; c.strokeStyle = INK; c.lineWidth = 1.6; c.fillRect(2, -18, 13, 36); c.strokeRect(2, -18, 13, 36); } c.beginPath(); c.arc(-4, h.dach ? -26 : 0, 6.5, 0, 7); c.fillStyle = "#ffd23a"; c.fill(); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke(); c.restore(); });
    if (F && F.lampen && fein) F.lampen.forEach(l => { c.beginPath(); c.arc(l[0], l[1], 3.4, 0, 7); c.fillStyle = "#fff6cf"; c.fill(); c.lineWidth = 1.4; c.strokeStyle = INK; c.stroke(); });
    if (t && t.s0 && fein) t.s0.forEach((w, d) => { const a = tafeln.get(k * 6 + d); if (!a || !w) return; const [x, y, q] = ampelOrt(k, 0, d), b = KERN.BREITE[(w & 15) - 1] / 2, [mx, my] = R.mitte(k), X = mx + R.ri[d][0] * 73, Y = my + R.ri[d][1] * 73; c.save(); c.translate(X, Y); c.rotate(Math.atan2(q[1], q[0])); c.fillStyle = "#fff"; if (a === "stopp") c.fillRect(0, -b + 2, 5, b - 3); else for (let i = 0; i < 4; i++) { const v = -b + 3 + (i * (b - 3)) / 4; c.beginPath(); c.moveTo(6, v); c.lineTo(6, v + (b - 3) / 4 - 2); c.lineTo(-2, v + (b - 3) / 8 - 1); c.fill(); } c.restore(); c.beginPath(); if (a === "stopp") for (let i = 0; i < 8; i++) c.lineTo(x + 8 * Math.cos((i + 0.5) * 0.7854), y + 8 * Math.sin((i + 0.5) * 0.7854)); else { c.moveTo(x - 8, y - 6); c.lineTo(x + 8, y - 6); c.lineTo(x, y + 8); } c.closePath(); c.fillStyle = a === "stopp" ? "#e2261c" : "#fff"; c.fill(); c.lineWidth = 2.4; c.strokeStyle = a === "stopp" ? "#fff" : "#e2261c"; c.stroke(); });
    const L = lose.get(k); if (L && STUFEN[stufe] >= 20 && boden(k) !== 1 && boden(k) !== 4 && !t) L.forEach(([a, x, y]) => { if (a === "baum" || !fein) return; if (a === "bank") { c.fillStyle = "#b98a55"; c.strokeStyle = INK; c.lineWidth = 1.2; c.fillRect(x - 9, y - 3.5, 18, 7); c.strokeRect(x - 9, y - 3.5, 18, 7); } else { c.beginPath(); c.arc(x, y, 14, 0, 7); c.fillStyle = "#d6cfc4"; c.fill(); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke(); c.beginPath(); c.arc(x, y, 9.5, 0, 7); c.fillStyle = "#8fd0ff"; c.fill(); c.stroke(); } });
  }
  /* ---------- Bedienung ---------- */
  let unten = 0, meldT = 0; const melde = t => { $("meld").textContent = t; $("meld").hidden = false; clearTimeout(meldT); meldT = setTimeout(() => ($("meld").hidden = true), 3800); };
  function groesse() { ansicht.w = cv.width = Math.round(innerWidth * dpr); ansicht.h = cv.height = Math.round(innerHeight * dpr); unten = $("unten").offsetHeight * dpr; $("quelle").style.bottom = $("unten").offsetHeight + 3 + "px"; $("meld").style.bottom = $("unten").offsetHeight + 26 + "px"; }
  addEventListener("resize", groesse);
  /* Auswahl der Fahrzeuge und Rollen: ein Blatt, damit auf der Karte wenig steht */
  const WELTNAME = { strasse: "Strasse", bahn: "Bahn", wasser: "Wasser", flug: "Luft", fuss: "Zu Fuss" };
  function sheet(titel, html, klick) { $("wtitel").textContent = titel; $("winhalt").innerHTML = html; $("wblatt").hidden = false; $("wblatt").scrollTop = 0; $("winhalt").onclick = e => { const b = e.target.closest("[data-a]"); if (b) klick(b.dataset.a, b); }; }
  const wzu = () => ($("wblatt").hidden = true); $("wzu").onclick = wzu;
  const waehle = i => { nun = i; folgen = true; const v = akt(); if (v.K) { const p = punkt(v, v.s); v.i = p.i; cam = { x: p.x, y: p.y }; } if (raum) raum.setze(sicht, nun); zeige(); };
  $("fzwahl").onclick = () => sheet("Womit fährst du?", Object.entries(WELTNAME).map(([w, n]) => `<h2>${n}</h2><div class="fzl">${FZ.map((v, i) => (v.w === w ? `<button data-a="${i}" class="${i === nun ? "an" : ""}"><i style="background:${v.farbe}"></i>${v.name}</button>` : "")).join("")}</div>`).join(""), a => { wzu(); waehle(+a); });
  /* Aufträge: was wohin muss, mit Frist */
  const langeListe = () => sheet("Lange Aufträge", `<p>Halte beim Startort, lade ein und fahr zum Ziel. Unterwegs darfst du umladen, wenn beide Fahrzeuge nebeneinander stehen.</p>` + WELT.FRACHT.map((o, i) => `<button class="auf" data-a="${i}"><b>${o.name}</b><span>${o.von} → ${o.nach}</span><small>${o.in ? "bei " + o.in.name + ", " : ""}${WELT.frist(o)}</small></button>`).join(""), a => { const o = WELT.FRACHT[+a], v = akt(), z0 = o.in === v ? o.Z : o.ort; wzu(); if (v.w === "bahn" || (v.w === "flug" && v.netz !== "heli")) return melde(`${o.name}: ${o.von} → ${o.nach}`); if (fahreZu(v, { x: z0.x, y: z0.y, n: z0.name })) folgen = true; });
  $("auftrag").onclick = () => kurzListe();
  /* Rollen: Stellwerk, Schleuse, Tower, Verkehrsdienst */
  const ROLLE = { stellwerk: "Stellwerk", schleuse: "Kontrollschiff und Schleusen", tower: "Tower", dienst: "Verkehrsdienst" }; let rolle = null;
  function rollen(n) {
    rolle = n || null; const kn = (a, t, an) => `<button data-a="${a}" class="${an ? "an" : ""}">${t}</button>`;
    if (!n) return sheet("Rollen", Object.entries(ROLLE).map(([k, t]) => `<button class="auf" data-a="${k}"><b>${t}</b><small>${{ stellwerk: "Weichen und Signale stellen", schleuse: "Tore und Wasser", tower: "Start und Landung freigeben", dienst: "An einer Kreuzung winken" }[k]}</small></button>`).join(""), rollen);
    let h = "", tun = () => {};
    if (n === "stellwerk") { const Zg = WELT.eigeneZuege(), P = []; Zg.forEach(v => { h += `<h2>${v.name}</h2>`; let nw = 0, ns = 0; const g0 = WELT.gliedBei(v, WELT.kopf(v)); WELT.weiterW(v, 9000); for (let j = g0; j < v.kette.length && nw < 2; j++) { const g = v.kette[j], e = g.hin ? 1 : 0, L = WELT.wahl(g.s, e); if (L.length < 2) continue; nw++; const st = Math.min(L.length - 1, WELT.WEICHE.get(WELT.wKey(g.s, e)) ?? WELT.gerade(L)), km = Math.max(0, ((v.C[(v.kette[j + 1] || { i0: v.K.length - 1 }).i0] || v.ende) - v.s) / f); h += `<p>Weiche in ${km > 950 ? (km / 1000).toFixed(1).replace(".", ",") + " km" : Math.round(km / 10) * 10 + " m"}</p><div class="reihe">${L.map((_, i) => { P.push(() => WELT.stelleWeiche(g.s, e, i)); return kn(P.length - 1, WELT.WINKEL(L, i), i === st); }).join("")}</div>`; } v.marken.filter(m => m.o.art === "signal" && v.C[m.i] > v.s + v.L / 2 - 60).sort((a, b) => a.i - b.i).slice(0, 2).forEach(m => { ns++; P.push(() => { m.o.rot = !m.o.rot; }); h += `<p>${ns}. Signal in ${Math.max(0, Math.round((v.C[m.i] - v.s - v.L / 2) / f / 10) * 10)} m</p><div class="reihe">${kn(P.length - 1, m.o.rot ? "🔴 Halt" : m.o.zeigt === "besetzt" ? "🔴 Abschnitt besetzt" : "🟢 Freie Fahrt", m.o.rot)}</div>`; }); if (v.falsch) { const q = v.falsch; P.push(() => WELT.stelleWeiche(q.s, q.z, q.soll)); h += `<p>Die Weiche vor dem Zug steht falsch.</p><div class="reihe">${kn(P.length - 1, "Weiche für diesen Zug stellen")}</div>`; } if (!nw && !ns) h += "<p>Vor diesem Zug gibt es gerade nichts zu stellen.</p>"; }); tun = i => P[i](); }
    if (n === "schleuse") { WELT.SCHLEUSE.forEach((S, i) => { h += `<h2>${S.name}</h2>` + (WELT.wache(S) ? "" : "<p>Das Kontrollschiff ist nicht da.</p>"); S.tore.forEach((o, j) => { h += `<div class="reihe">${kn(`t${i},${j}`, `${j ? (j === S.n ? "Unteres Tor" : "Mittleres Tor") : "Oberes Tor"}: ${o.zu ? "zu" : "offen"}`, !o.zu)}${j < S.n ? kn(`w${i},${j}`, S.wechsel[j] > 0 ? "Wasser wechselt …" : `Wasser ${S.stand[j] ? "heben" : "senken"}`) : ""}</div>`; }); }); h += `<p><small>Ein Tor geht nur auf, wenn das Wasser auf beiden Seiten gleich hoch steht. Der Wechsel dauert 2 Runden.</small></p>`; tun = a => { const [i, j] = a.slice(1).split(",").map(Number), t = a[0] === "t" ? WELT.tor(WELT.SCHLEUSE[i], j) : WELT.wechsle(WELT.SCHLEUSE[i], j); if (t) melde(t); }; }
    if (n === "tower") { const L = FZ.filter(v => v.w === "flug" && v.netz === "flug"); h = `<p>Es darf immer nur ein Flugzeug auf die Piste. Freie Schlepper: ${WELT.frei0()}</p>` + L.map((v, i) => { const a = WELT.artVon(v), was = v.hoch > 0 && a !== "piste" ? "in der Luft" : a === "piste" ? "auf der Piste" : a === "stand" ? "am Standplatz" : v.wartetStart ? "wartet auf den Start" : "rollt", kann = (v.wartetStart && !v.gelandet) || (v.hoch > 0 && a !== "piste"); return `<div class="rol"><span>${v.name}<small>${was}</small></span>${kann ? kn(i, v.frei ? "Freigabe zurücknehmen" : v.hoch > 0 ? "Landung frei" : "Start frei", v.frei) : ""}</div>`; }).join("") + `<div class="reihe">${kn("n", "Nebel: " + (WELT.HOCHW.nebel ? "ja" : "nein"), WELT.HOCHW.nebel)}</div>`; tun = a => { if (a === "n") return void (WELT.HOCHW.nebel = !WELT.HOCHW.nebel); const v = L[+a]; if (v.frei) v.frei = null; else if (!WELT.pisteFrei(v)) melde("Die Piste ist nicht frei."); else { v.frei = true; if (!(v.hoch > 0)) v.gelandet = false; } }; }
    if (n === "dienst") { const v = akt(), K0 = new Set(V.dienst.keys()); if (strassenFz(v) && v.K) for (let j = v.i; j < v.K.length && K0.size < 3; j++) if (V.kreuzung(v.K[j], v.E[j]) && !v.E[j]) K0.add(v.K[j]); h = K0.size ? "" : "<p>Wähle zuerst ein Fahrzeug auf der Strasse. Hier erscheinen die Kreuzungen vor ihm.</p>"; [...K0].forEach((k, i) => { const t = kachel(k), d = V.dienst.get(k); h += `<h2>${i + 1}. Kreuzung${t && t.n ? ": " + D.namen[t.n] : ""}</h2><div class="vier">${[["", "Aus"], ["ns", "Nord–Süd"], ["ew", "Ost–West"], ["halt", "Alle halt"]].map(([a, x]) => kn(`${k},${a}`, x, (d || "") === a)).join("")}</div>`; }); tun = a => { const [k, q] = a.split(","); q ? V.dienst.set(+k, q) : V.dienst.delete(+k); }; }
    sheet(ROLLE[n], h, a => { tun(a); const y = $("wblatt").scrollTop; rollen(n); $("wblatt").scrollTop = y; zeige(); });
  }
  $("rollenk").onclick = () => rollen();
  /* Was das Fahrzeug gerade tun kann: höchstens drei Knöpfe, nur wenn es etwas zu tun gibt */
  let TATEN = [], tatKey = "", sprechen = false;
  function zeigeTaten() { const v = akt(), L = sprechen ? ["Fahr du zuerst", "Ich fahre zuerst", "Danke", "Halt"].map(t => [`💬 ${t}`, () => sprich(v, t)]) : AUF ? (rundeRest > 0 ? TATEN : auftragTaten(v)) : WELT.taten(v).slice(0, 3), k = L.map(q => q[0]).join("|"); TATEN = L; if (k === tatKey) return; tatKey = k; $("taten").innerHTML = L.map((q, i) => `<button data-t="${i}">${q[0]}</button>`).join(""); $("taten").hidden = !L.length; }
  $("taten").onclick = e => { const b = e.target.closest("[data-t]"); if (!b || !TATEN[+b.dataset.t]) return; TATEN[+b.dataset.t][1](); sprechen = false; tatKey = ""; zeige(); };
  $("schild").onclick = () => { sprechen = !sprechen; tatKey = ""; zeigeTaten(); };
  /* Sprechblase, 8 Sekunden. «Fahr du zuerst» lässt den anderen vor, «Ich fahre zuerst» bittet ihn zu warten */
  function sprich(v, t) { v.sagt = t; v.sagtBis = performance.now() + 8000; const o = v.wer; if (t === "Fahr du zuerst") v.halt0 = 5; if (o && o.grau && !o.zug && t === "Ich fahre zuerst") { o.halt0 = 6; o.ausSoll = 7; } if (t === "Halt" && v.faehrt) { v.faehrt = false; } }
  $("wahl").innerHTML = '<option value="-1">Ziel wählen</option>' + ORTE.map((o, i) => `<option value="${i}">${o.n}</option>`).join("");
  function zeige() {
    if (AUF) zeigeTeam(); $("weiterk").textContent = "1 Runde"; $("weiterk").disabled = rundeRest > 0 || lauf > 1; document.body.classList.toggle("runden", runden);
    const v = akt(), einheit = WELT.je(v); $("fzwahl").innerHTML = `<i style="background:${v.farbe}"></i>${v.name} ▾`; v.tempo = Math.max(WELT.mindest(v), Math.min(WELT.hoechst(v), v.tempo)); zeigeTaten(); $("wahl").hidden = v.w === "bahn" || (v.w === "flug" && v.netz !== "heli"); document.querySelectorAll("[data-ueber]").forEach(b => b.classList.toggle("an", !!+b.dataset.ueber === WELT.ueberraschung));
    $("fahr").textContent = runden ? (lauf > 1 ? "Anhalten" : "Fahren") : v.faehrt ? "Halt" : "Fahren"; $("fahr").disabled = false; $("raffer").textContent = raffer + "×"; $("raffer").hidden = runden; $("tempo").textContent = v.tempo ? `${v.tempo} ${v.tempo === 1 ? "Feld" : "Felder"} · ${v.tempo * einheit} km/h` : "Halt"; document.querySelectorAll("[data-spiel]").forEach(b => b.classList.toggle("an", !!+b.dataset.spiel === runden)); document.querySelectorAll("[data-verkehr]").forEach(b => b.classList.toggle("an", +b.dataset.verkehr === dichte)); document.querySelectorAll("[data-schaerfe]").forEach(b => b.classList.toggle("an", +b.dataset.schaerfe === schaerfe)); $("wahl").value = v.ziel ? ORTE.indexOf(v.ziel) : -1;
    document.querySelectorAll("[data-form]").forEach(b => b.classList.toggle("an", !!+b.dataset.form === form)); document.querySelectorAll("[data-m]").forEach(b => b.classList.toggle("an", +b.dataset.m === m)); schild();
  }
  function schild() {
    const v = akt(), t = kachel(v.K[v.i]), rest = (((v.ende - v.s) * (strassenFz(v) ? v.real || 1 / f : 1 / f)) / 1000).toFixed(1).replace(".", ",");
    const g = !strassenFz(v) && v.kette[WELT.gliedBei(v, v.i)].s, WO = { see: "Thunersee", kanal: "Schiffskanal, eng", fluss: "Aare", gleis: "Bahnstrecke", stand: "Standplatz", rollweg: "Rollweg", piste: "Piste", luft: "Rundflug", anflug: "Anflug", schlaufe: "Warteschlaufe", heli: "Flug zum Platz H" };
    const halt = v.bei && v.bei.name, ladung = WELT.FRACHT.find(o => o.in === v);
    $("strasse").textContent = v.in ? "In: " + v.in.name : g ? (halt ? (v.w === "bahn" ? "Bahnhof " : "Hafen ") + halt : WO[g.art]) : v.wartet ? "Nächstes Blatt wird gebaut …" : v.parkt ? "Parkplatz" : (t && t.n && D.namen[t.n]) || (v.kl === 0 ? "Autobahn" : v.kl === 6 ? "Weg" : "Strasse ohne Namen");
    const uhr = 450 + (spielzeit * f) / 10.8, zeit = `${Math.floor(uhr / 60) % 24}:${String(Math.floor(uhr % 60)).padStart(2, "0")}`, spaet = Math.round(((v.gewartet || 0) * f) / 10.8);
    $("ziel").innerHTML = `${zeit} · ` + (v.warum ? `<b id="grund"></b>` : `${Math.round(v.v)} km/h${v.hoch > 1 ? ` · ${Math.round(v.hoch / 10) * 10} m hoch` : ""} · ${v.ziel && strassenFz(v) ? `noch ${rest} km` : v.faehrt ? "freie Fahrt" : "steht"}${ladung ? ` · ${ladung.name}, ${WELT.frist(ladung)}` : spaet ? ` · ${spaet} Min. gewartet` : ""}`); if (v.warum) $("grund").textContent = v.warum;
    if (AUF) { const t = teamVon(v), q = t && t.q; if (!v.warum || !v.faehrt || rundeRest > 0) $("ziel").textContent = `Runde ${AUF.runde}` + (t && t.da ? " · ist da" : q && q.bis ? ` von ${q.bis} · ${q.zu || "Bahnhof " + q.halt}` : ladung ? ` von ${ladung.bis} · ${ladung.name} → ${ladung.nach}` : ""); }
    $("zeigerh").setAttribute("transform", `rotate(${(uhr / 2) % 360})`); $("zeigerm").setAttribute("transform", `rotate(${(uhr * 6) % 360})`); zeigeTaten();
  }
  /* Tempo in Feldern pro Runde: 1 Feld = 3 cm = 10 km/h, wie auf dem Boden */
  const tempo = d => { const v = akt(); v.tempo = Math.max(WELT.mindest(v), Math.min(WELT.hoechst(v), v.tempo + d)); if (!runden && !v.tempo) v.faehrt = false; zeige(); };
  $("langsamer").onclick = () => tempo(-1); $("schneller").onclick = () => tempo(1);
  let dichte = 1, schaerfe = 1; const DICHTE = [[0, 0, 0], [30, 14, 3], [70, 30, 4]];
  const setzVerkehr = i => { dichte = i; sch = [0, 4, 7][i]; if (R) WELT.graue(sch); verkehrZahl(...DICHTE[i]); };
  document.querySelectorAll("[data-spiel]").forEach(b => (b.onclick = () => { runden = !!+b.dataset.spiel; raffer = 1; rundeRest = 0; FZ.forEach(v => { if (v.hoch > 0) return; v.faehrt = false; v.v = 0; }); $("blatt").hidden = true; zeige(); }));
  document.querySelectorAll("[data-verkehr]").forEach(b => (b.onclick = () => { setzVerkehr(+b.dataset.verkehr); zeige(); }));
  document.querySelectorAll("[data-ueber]").forEach(b => (b.onclick = () => { WELT.ueberraschung = !!+b.dataset.ueber; zeige(); }));
  document.querySelectorAll("[data-schaerfe]").forEach(b => (b.onclick = () => { schaerfe = +b.dataset.schaerfe; if (raum) raum.schaerfe(schaerfe); zeige(); }));
  $("fahr").onclick = () => { if (runden) { if (lauf > 1 || rundeRest > 0) { lauf = 0; return zeige(); } return losfahren(); } const v = akt(); if (v.in) return melde("Zuerst aussteigen."); if (v.faehrt && v.w === "flug" && v.hoch > 0) return melde("In der Luft kann man nicht anhalten."); if (!v.faehrt && !v.tempo) v.tempo = 1; v.faehrt = !v.faehrt; v.parkt = false; v.haltBei = v.zielM = null; if (v.faehrt) { folgen = true; if (strassenFz(v) && !v.ziel && v.K.length - v.i < 3) weiter(v); } zeige(); };
  $("links").onclick = () => lenke(-1); $("gerade").onclick = () => lenke(0); $("rechtsab").onclick = () => lenke(1);
  $("wenden").onclick = () => { const v = akt(); if (v.in || (v.selber && strassenFz(v) && zuEng(v))) return; v.ziel = null; v.lenk = null; v.parkt = false; wende(v); if (strassenFz(v)) v.faehrt = true; zeige(); };
  $("wahl").onchange = e => { const o = ORTE[+e.target.value]; if (o) { folgen = true; fahreZu(akt(), o); } };
  $("raffer").onclick = () => { raffer = RAFFER[(RAFFER.indexOf(raffer) + 1) % 3]; zeige(); };
  $("plus").onclick = () => (sicht === "oben" ? setzStufe(stufe + 1) : raum.zoom(0.75)); $("minus").onclick = () => (sicht === "oben" ? setzStufe(stufe - 1) : raum.zoom(1.33)); $("mitte").onclick = () => { if (AUF && sicht === "oben" && folgen) return uebersichtAuf(); if (AUF) AUF.weit = false; folgen = true; if (sicht !== "oben" && raum) raum.mitte(); };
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
      q.beginPath(); WELT.SEG.forEach(s => { if (s.netz === "bahn") return; const p = s.e.p; for (let i = 0; i < p.length; i += 2) i ? q.lineTo(p[i], p[i + 1]) : q.moveTo(p[i], p[i + 1]); }); q.setLineDash([(4 * dpr) / k, (4 * dpr) / k]); q.lineWidth = (1 * dpr) / k; q.strokeStyle = "#2f62b8"; q.stroke(); q.setLineDash([]);
      [[[3], "#b9b9b9", 0.7], [[2], "#8a8a8a", 1.1], [[7], "#8a5a2b", 1.5], [[1], "#444", 1.8], [[0], "#c25a3a", 2.4]].forEach(([K, col, w]) => { q.beginPath(); D.L.forEach(e => { if (K.includes(e.k)) for (let i = 0; i < e.p.length; i += 2) i ? q.lineTo(e.p[i], e.p[i + 1]) : q.moveTo(e.p[i], e.p[i + 1]); }); q.lineWidth = (w * dpr) / k; q.strokeStyle = col; q.stroke(); });
      q.setTransform(1, 0, 0, 1, ox, oy); q.font = `${15 * dpr}px "Patrick Hand",sans-serif`; q.textAlign = "center"; q.lineJoin = "round"; ORTE.forEach(o => { if (/Altstadt/.test(o.n)) return; const l = o.n.replace(" Bahnhof", ""), x = Math.max(q.measureText(l).width / 2 + 3, Math.min(D.br * k - q.measureText(l).width / 2 - 3, o.x * k)); q.strokeStyle = "#fff"; q.lineWidth = 4 * dpr; q.strokeText(l, x, o.y * k - 6 * dpr); q.fillStyle = INK; q.fillText(l, x, o.y * k - 6 * dpr); q.beginPath(); q.arc(o.x * k, o.y * k, 2.5 * dpr, 0, 7); q.fill(); });
    }
    c.drawImage(ubild, 0, 0); c.translate(ox, oy);
    c.strokeStyle = "#1d1d1d"; c.lineWidth = 1.2 * dpr; const w = (BL * 150 * k) / f, hh = (BL * R.RH * k) / f; blaetter.forEach(q => { if (q.da) { c.fillStyle = "#ffd23a55"; c.fillRect(q.sx * w, q.sy * hh, w, hh); c.strokeRect(q.sx * w, q.sy * hh, w, hh); } });
    const v = akt(); c.beginPath(); for (let i = v.i; i < v.K.length; i += 3) { const p = R.mitte(v.K[i]); i === v.i ? c.moveTo((p[0] * k) / f, (p[1] * k) / f) : c.lineTo((p[0] * k) / f, (p[1] * k) / f); } c.strokeStyle = v.farbe; c.lineWidth = 3 * dpr; c.stroke();
    [...FZ].sort((a, b) => (a === v) - (b === v)).forEach(q => { if (q.in) return; const i = q.i, p = punkt(q, q.s); q.i = i; c.beginPath(); c.arc((p.x * k) / f, (p.y * k) / f, (q === v ? 7.5 : 4) * dpr, 0, 7); c.fillStyle = q.farbe; c.fill(); c.strokeStyle = INK; c.lineWidth = 2 * dpr; c.stroke(); });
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
          raum = D3.starte($("raum"), { get R() { return R; }, kachel, boden, pflanzen, inStadt, imKreisel, blaetter, gueltig, hash, striche, breite, punkt, lage, spur, fahrzeuge: FZ, team: () => (AUF ? AUF.team.map(t => t.v) : []), get verkehr() { return [...verkehr, ...WELT.graueSchiffe]; }, get fussvolk() { return [...fussvolk, ...FZ.filter(v => v.w === "fuss" && !v.in && v !== (sicht === "cockpit" ? akt() : null))]; }, get zuege() { return WELT.alleZuege(); }, zugWagen, zugPunkt, WELT, glieder, blinker, zeit: () => spielzeit, f: () => f, V, tafeln, lose, ampelOrt, streifen: () => streifenNah, stand: () => stand, masse: () => [spalten, zeilen], haeuser: hausIn, tippe: (x, y) => fahreZu(akt(), { x: x / f, y: y / f }), test: window.__test }, HAND ? "handy" : "schoen"); raum.schaerfe(schaerfe); M.start3d = performance.now() - t0;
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
  /* ---------- Wiederholung: die letzten rund 60 Sekunden von oben ---------- */
  const FILM = []; let filmT = 0, spielFilm = null;
  function filme() { if (spielzeit - filmT < 0.25 && spielzeit >= filmT) return; filmT = spielzeit; const v0 = akt(), p0 = lage(v0); FILM.push({ v: v0, L: [...FZ, ...verkehr, ...WELT.graueSchiffe].filter(v => v.K && !v.in && !v.person).map(v => { const p = lage(v); return Math.hypot(p.x - p0.x, p.y - p0.y) < 2600 ? [v, p.x, p.y, p.tx, p.ty] : null; }).filter(Boolean) }); if (FILM.length > 240) FILM.shift(); }
  $("wieder").onclick = async () => { $("blatt").hidden = true; if (FILM.length < 8) return melde("Fahre zuerst ein Stück."); await setzSicht("oben"); spielFilm = 0; folgen = true; melde("Wiederholung"); };
  function zeigeFilm(dt) { spielFilm += dt * 8; const i = Math.floor(spielFilm), a = FILM[i], b = FILM[i + 1]; if (!b) { spielFilm = null; male2 = null; melde("Ende der Wiederholung"); return; } const u = spielFilm - i, N = new Map(b.L.map(q => [q[0], q])), lagen = a.L.map(q => { const n = N.get(q[0]) || q; return [q[0], q[1] + (n[1] - q[1]) * u, q[2] + (n[2] - q[2]) * u, n[3], n[4]]; }), ich = lagen.find(q => q[0] === a.v); if (ich) cam = { x: ich[1], y: ich[2] };
    male2 = () => lagen.forEach(([v, x, y, tx, ty]) => { g.save(); g.translate(x, y); g.rotate(Math.atan2(ty, tx)); const S = !v.zug && !v.glieder && v.bild && sprite(v.bild, z * (v.bk || (v.L > 200 ? v.L / 200 : 1))); if (S) { g.scale(1 / z, 1 / z); g.drawImage(S, -S.width / 2, -S.height / 2); } else { g.fillStyle = v.farbe; g.strokeStyle = INK; g.lineWidth = 2; const l = v.zug ? 158 : v.L; g.fillRect(-l / 2, -v.W / 2, l, v.W); g.strokeRect(-l / 2, -v.W / 2, l, v.W); } g.restore(); }); }
/*AUFTRAEGE*/
  /* ---------- Los ---------- */
  setzStufe(3); groesse(); neuesRaster(false, 25); setzVerkehr(1); zeige();
  function rundeFertig() { if (AUF && !AUF.fertig) auftragRunde(); else if (!AUF && runden) freieRunde(); zeige(); }
  addEventListener("keydown", e => { if (e.key === "Escape") wzu(); });
  function runde() { if (rundeRest > 0) return; if (AUF) { if (AUF.fertig) return; AUF.team.forEach(t => { const { v, da } = t; if (t.halt && !t.gehalten && v.marken.some(m => m.o === t.halt && v.C[m.i] + 75 - v.s > -5)) v.haltBei = t.halt; v.faehrt = !da && v.tempo > 0; if (v.faehrt && strassenFz(v) && !v.rueck && !v.ziel && v.K.length - v.i < 3) weiter(v); }); rundeRest = 10.8 / f; if (sicht !== "oben") folgen = true; return zeige(); } FZ.forEach((v, i) => { if (v.in || (v.parkt && i !== nun)) return; if (i === nun) v.parkt = false; if (!strassenFz(v) && i !== nun && !v.faehrt) return; v.faehrt = v.tempo > 0; if (strassenFz(v) && v.faehrt && !v.ziel && v.K.length - v.i < 3) weiter(v); }); rundeRest = 10.8 / f; folgen = true; zeige(); }
  let vorgebaut = 0, fertigGebaut = false;
  let vor = performance.now(), takt = 0, schwer = 0; /* Rechenzeit eines Zeitschritts in ms: wird sie gross, gibt es im Zeitraffer weniger Zwischenschritte */
  const bild = jetzt => {
    const t00 = performance.now();
    const dt = Math.min(0.1, (jetzt - vor) / 1000); vor = jetzt;
    /* Spielzeit: im Fluss läuft sie mit, bei Runden nur, solange eine Runde fährt. 1 Runde = 1 Minute = 1 Feld (3 cm) pro 10 km/h */
    if (spielFilm !== null) { zeigeFilm(dt); ladeBlaetter(); male(); requestAnimationFrame(bild); return; }
    let sek = dt * raffer; if (AUF && !AUF.gebaut) auftragBau(); if (AUF && rundeRest > 0 && !kartenDa()) sek = 0; else if (runden) { const T = 10.8 / f; sek = Math.min(rundeRest, ((dt * T) / 1.6) * (lauf > 1 && gleitet > 2 ? 2 : 1)); rundeRest -= sek; if (sek > 0 && rundeRest < 1e-6) { rundeRest = 0; rundeFertig(); } }
    for (let r = sek, n = Math.max(1, Math.min(schwer > 5 ? 2 : schwer > 2.5 ? 3 : 5, Math.ceil(sek / 0.07))), h = sek / n; r > 1e-9 && n--; r -= h) { const t0 = performance.now(); welt(h); schwer += (performance.now() - t0 - schwer) * 0.05; } if (sek > 0) filme();
    if (folgen) { const p = punkt(akt(), akt().s), q = 1 - Math.exp(-dt * 7 * Math.sqrt(raffer)); if (Math.hypot(p.x - cam.x, p.y - cam.y) > 3000) cam = { x: p.x, y: p.y }; else { cam.x += (p.x - cam.x) * q; cam.y += (p.y - cam.y) * q; } }
    ladeBlaetter(); if (sicht === "oben") male(); if (++takt % 12 === 0) { schild(); if (!$("blatt").hidden) messung(); if (!$("ueber").hidden && takt % 36 === 0) uebersicht(); }
    /* im Stand die 3D-Fahrzeuge vorbauen, höchstens drei pro Sekunde und nie, während jemand tippt oder fährt */
    if (raum && !fertigGebaut && jetzt - vorgebaut > 330 && !F.size && !(runden ? rundeRest > 0 : FZ.some(v => v.v > 0.5))) { fertigGebaut = !raum.vorbauen(); vorgebaut = performance.now(); }
    M.rechnen = performance.now() - t00;
    requestAnimationFrame(bild);
  };
  requestAnimationFrame(bild);
  if (typeof BENCH === "function") setTimeout(BENCH, 0);
  window.__atlas = { get R() { return R; }, get fertigGebaut() { return fertigGebaut; }, /* eine Runde sofort rechnen, für Tests */ blaetterDa: () => !AUF || kartenDa(), sofort() { lauf = 0; runde(); while (rundeRest > 0) { const h = Math.min(0.07, rundeRest); rundeRest = rundeRest - h < 1e-6 ? 0 : rundeRest - h; welt(h); } rundeFertig(); }, WELT, KURZ, auftragLos, auftragWeg, auftragTaten, andererWeg, punkte, get AUF() { return AUF; }, set lauf(n) { lauf = n; }, zeigeSheet: kurzListe, get schwer() { return schwer; }, get spielzeit() { return spielzeit; }, rollen, waehle, zeigeTaten, get TATEN() { return TATEN; }, bei, messe, gesperrt, glieder, setzSchiffe: n => { sch = n; WELT.graue(n); }, M, FZ, D, blaetter, akt, get R() { return R; }, fahreZu, ORTE, setRaffer: n => (raffer = n), setRunden: n => { runden = n; rundeRest = 0; }, runde, get rundeRest() { return rundeRest; }, setRegeln: n => (regeln = n), fussvolk, fgOrt, fgPlan, fgSchritt, streifen: () => streifenNah, zuege, V, tafeln, lose, bahn, zugPunkt, setzVerkehr, welt, kachel, get schaerfe() { return schaerfe; }, neuAnfang, akteure: () => [verkehr.filter(v => v.K).length, fussvolk.filter(v => v.K).length, zuege.length], neuesRaster, setzStufe, punkt, route, naechste, KERN, lage, setzSicht, get raum() { return raum; }, get sicht() { return sicht; }, verkehrZahl, verkehr: () => verkehr, zeige, gitterMass: () => [spalten, zeilen], offen: () => gewollt + (sicht === "oben" ? luecken : raum ? raum.offen : 1), an: i => { nun = i; folgen = true; zeige(); }, zipKB: zip.length / 1024 };
})();
