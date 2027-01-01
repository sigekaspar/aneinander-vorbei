/* Benchmark: fährt von selbst durch neun kurze Stufen, misst jedes Bild und macht daraus eine Textdatei zum Hochladen. */
const STUFEN = [
  { n: "Auto von oben", art: "auto", z: "S", von: "Thun", nach: "Spiez", sicht: "2" },
  { n: "Auto in 3D", art: "auto", z: "S", von: "Thun", nach: "Spiez", sicht: "3" },
  { n: "Auto im Cockpit", art: "auto", z: "S", von: "Thun", nach: "Spiez", sicht: "c" },
  { n: "Zug im Cockpit", art: "ic", z: "G", von: "Thun", nach: "Spiez", sicht: "c" },
  { n: "Schiff in 3D", art: "boot", z: "F", von: "Spiez", nach: "Oberhofen", sicht: "3" },
  { n: "Jet in 3D", art: "jet", z: "L", sicht: "3" },
  { n: "Jet im Cockpit", art: "jet", z: "L", sicht: "c" },
  { n: "Jet im Cockpit, gröberes Bild", art: "jet", z: "L", sicht: "c", grob: 0.6 },
  { n: "Jet im Cockpit, wenig genaue Stücke", art: "jet", z: "L", sicht: "c", guete: 0.3 }
];
const warte = ms => new Promise(r => setTimeout(r, ms)), r1 = x => Math.round(x * 10) / 10;
/* K: { form(), spiele, weiter, stopp, sicht, t(), ORTE(), REGION, flugEnden }, sag(text), dauer in ms je Stufe */
export async function pruefung(K, sag, abbruch, dauer = 9000, nur = null) {
  const form = K.form(), aus = { titel: "Benchmark 15, Atlas im echten Spiel", form, zeit: new Date().toISOString(), geraet: {}, stufen: [] };
  const n = navigator; aus.geraet = { bildschirm: [innerWidth, innerHeight], pixel: devicePixelRatio, kerne: n.hardwareConcurrency, speicherGB: n.deviceMemory, browser: n.userAgent };
  for (let i = 0; i < STUFEN.length && !abbruch(); i++) {
    if (nur && !nur.includes(i)) continue; const s = STUFEN[i], e = { nr: i + 1, name: s.n }; aus.stufen.push(e); sag(`Stufe ${i + 1} von ${STUFEN.length}: ${s.n}`);
    try {
      const o = x => K.ORTE().find(q => q.n === x), a = o(s.von || "Flugplatz Thun"), b = o(s.nach || "Flugplatz Reichenbach"), R = K.REGION(form), E = s.z === "L" ? K.flugEnden(R, a, b, s.art) : [R.nahes(a.x, a.y, s.z, 34)[0], R.nahes(b.x, b.y, s.z, 34)[0]]; let T0 = performance.now();
      if (!(await K.spiele(a.x, a.y, a.n, { art: s.art, z: s.z, a: E[0], b: E[1], name: b.n }))) throw new Error("Karte ging nicht auf"); e.karte_ms = Math.round(performance.now() - T0);
      const t = K.t(), W = t.W, los = [...t.$("#fahrtun").querySelectorAll("button")].find(q => /Los!/.test(q.textContent)); if (los) los.click(); T0 = performance.now(); W.guete = s.guete || 1; W.gueteFest = !!s.guete; K.sicht(s.sicht); await warte(60); e.umschalten_ms = Math.round(performance.now() - T0);
      const g = s.sicht === "2" ? null : W.g3; if (g) { if (!e.nr0 && !aus.geraet.grafik) { const c = W.r.getContext(), x = c.getExtension("WEBGL_debug_renderer_info"); aus.geraet.grafik = x ? c.getParameter(x.UNMASKED_RENDERER_WEBGL) : "?"; } g.fest = !!s.grob; g.zielDichte = 0; g.grob = s.grob || 0.86; if (g.S) Object.assign(g.S, { decke: 1, sperre: 0, D: [], J: [] }); g.scharf(true); }
      await warte(700); K.weiter(); await warte(1800);
      const L = [], J = [], A = [], male = W.male, pf = globalThis.__nachMinute; let js = 0, min = 0, minL = 0, neu = false; W.male = function (...x) { const q = performance.now(), y = male.apply(this, x); js += performance.now() - q; return y; }; globalThis.__nachMinute = function () { neu = true; const q = performance.now(); pf(); js += performance.now() - q; };
      const v = W.vorrat && { ...W.vorrat.Z }, uhr = t.$("#uhr").textContent; if (W.vorrat) W.vorrat.Z.schritt = 0; T0 = performance.now(); let q = T0; while (performance.now() - T0 < dauer && !abbruch()) { js = 0; W.tat = {}; await new Promise(r => requestAnimationFrame(r)); const x = performance.now(); L.push(x - q); J.push(js); if (neu) W.tat.minute = 1; A.push(W.tat); if (neu) { min++; minL = Math.max(minL, x - q); neu = false; } q = x; }
      W.tat = null; W.male = male; globalThis.__nachMinute = pf; K.stopp(); const S = [...L].sort((x, y) => x - y), an = x => S[Math.min(S.length - 1, Math.floor(S.length * x))], sek = (performance.now() - T0) / 1000, SJ = [...J].sort((x, y) => x - y);
      Object.assign(e, { bilder_pro_s: r1(L.length / sek), mitte_ms: r1(an(0.5)), langsamste_5_prozent_ms: r1(an(0.95)), laengstes_ms: Math.round(S[S.length - 1]), ueber_50ms: L.filter(x => x > 50).length, ueber_100ms: L.filter(x => x > 100).length, rechnen_mitte_ms: r1(SJ[SJ.length >> 1]), rechnen_max_ms: Math.round(SJ[SJ.length - 1]), minuten: min, minutenwechsel_max_ms: Math.round(minL), uhr: uhr + "-" + t.$("#uhr").textContent, tempo: K.tempo() });
      /* Was geschah in den langsamen Bildern? [in so vielen langsamen, in so vielen insgesamt] */
      { const l = L.map((x, i) => i).filter(i => L[i] > 40), d = {}; A.forEach((a, i) => { for (const k in a) { d[k] ||= [0, 0]; d[k][1]++; if (L[i] > 40) d[k][0]++; } }); e.langsam = { bilder: l.length, von: L.length, dauer_mitte_ms: r1(l.map(i => L[i]).sort((x, y) => x - y)[l.length >> 1] || 0), rechnen_mitte_ms: r1(l.map(i => J[i]).sort((x, y) => x - y)[l.length >> 1] || 0), ohne_besonderes: l.filter(i => !Object.keys(A[i]).length).length, dabei: d, laengste: l.sort((a, b) => L[b] - L[a]).slice(0, 4).map(i => [i, Math.round(L[i]), Math.round(J[i]), Object.keys(A[i]).join("+")]) }; }
      if (g) Object.assign(e, { schaerfe: Math.round(W.r.getPixelRatio() * 100) / 100, schaerfe_im_stand: g.S && g.S.still, dreiecke: g.AV.zahl && g.AV.zahl.d, aufrufe: g.AV.zahl && g.AV.zahl.c, umkreis: Math.round(W.guete * 100) / 100, stuecke_da: g.teile.size, stuecke_offen: Math.max(0, W.teile.size - g.teile.size), gebaut: W.vorrat.Z.gebaut - v.gebaut, gelegt: W.vorrat.Z.gelegt - v.gelegt, laengster_schritt_ms: r1(W.vorrat.Z.schritt) }); if (performance.memory) e.speicher_MB = Math.round(performance.memory.usedJSHeapSize / 1e6);
      for (let j = 0; j < 60 && t.$("#fahr").inert; j++) await warte(50);
    } catch (x) { e.fehler = String(x.message || x).slice(0, 200); }
  }
  const t = K.t(); if (t) t.W.gueteFest = false; aus.abgebrochen = abbruch() || undefined; return aus;
}
