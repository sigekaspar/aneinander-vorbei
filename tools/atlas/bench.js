/* Benchmark: zehn Stufen von leicht bis extrem durch alle Welten, dazu reine Rechenaufgaben. Misst auf dem Gerät, sendet nichts.
   Ergebnis: eine Textdatei, oben lesbar, unten dieselben Zahlen als JSON. Während des Laufs ist die Bildschärfe fest, damit die Stufen vergleichbar sind. */
async function BENCH() {
  const $ = id => document.getElementById(id), A = window.__atlas, TEST = window.__benchTest || {}, SEK = TEST.sek || 10, MERK = "atlas-bench-5", VERSION = "Atlas-Benchmark 5 (31.12.2026)";
  /* sicht, Wabe, Meter pro Kachel, Zeitraffer, Fahrzeuge, Leute, Züge, Sichtweite in Stücken (8 Kacheln), feine Teile bis, Schärfe (0 normal, 1 schärfer, 2 voll), Figuren höchstens.
     Alle Stufen laufen mit Verkehrsregeln. */
  const F = n => A.FZ.find(v => v.name === n), W = A.WELT;
  /* los: welches Fahrzeug fährt und was rundherum geschieht. alle: auch die eigenen Fahrzeuge aller Welten sind unterwegs. g: graue Schiffe */
  const anna = () => { const v = F("Anna"); v.ziel = null; v.K = null; v.ort = A.ORTE[0]; v.v = 30; v.gewartet = 0; A.fahreZu(v, A.ORTE[1], true); return v; };
  const STUFEN = [
    { n: "Leicht", s: "oben", w: false, m: 25, r: 1, a: 30, p: 14, z3: 3, t: "Karte von oben, Kacheln 25 m, normaler Verkehr mit Regeln" },
    { n: "Karte schnell", s: "oben", w: true, m: 13.05, r: 20, a: 120, p: 40, z3: 4, z: 1, g: 4, t: "Karte von oben, Waben 13 m, 20-mal so schnell, 120 Fahrzeuge" },
    { n: "Strasse", s: "drei", w: false, m: 25, r: 1, a: 30, p: 14, z3: 3, weit: 4, fein: 2.3, sch: 0, fig: 16, t: "3D, Kacheln 25 m, 30 Fahrzeuge, dazu Unfall, Baustelle, Polizei und Ambulanz", los() { const v = anna(), i = A.punkt(v, v.s).i; W.ereignis("unfall", v.K[i + 7], true); W.ereignis("bau", v.K[i + 10], true); ["Polizei", "Ambulanz"].forEach((n, j) => { const q = F(n); q.K = null; q.parkt = false; q.sirene = true; q.ort = A.ORTE[2 + j]; A.fahreZu(q, A.ORTE[0], true); q.faehrt = true; }); return v; } },
    { n: "Bahn", s: "cockpit", w: false, m: 13.05, r: 1, a: 30, p: 14, z3: 6, weit: 4, fein: 2.3, sch: 0, fig: 16, t: "Cockpit im IC, Kacheln 13 m, Signale, Schranken und weitere Züge", los() { const v = F("IC"); v.tempo = 6; ["Regio", "Güterzug"].forEach(n => (F(n).faehrt = true)); return v; } },
    { n: "Schiff und Schleuse", s: "drei", w: true, m: 25, r: 1, a: 30, p: 14, z3: 3, g: 6, weit: 4, fein: 2.3, sch: 0, fig: 16, t: "3D, Waben 25 m, Flusskreuzer fährt in die Schleuse, Kontrollschiff und weitere Schiffe", los() { const v = F("Flusskreuzer"), S = W.SCHLEUSE[0]; W.stelleAuf(F("Kontrollschiff"), S.seg, Math.max(20, S.tore[0].m - 190), true); W.stelleAuf(v, S.seg, Math.max(30, S.tore[0].m - 90), true); S.stand[0] = 0; S.tore[0].zu = false; v.tempo = 8; return v; } },
    { n: "Flugplatz", s: "cockpit", w: false, m: 25, r: 1, a: 30, p: 14, z3: 3, weit: 5, fein: 2.7, sch: 1, fig: 16, t: "Cockpit im A320, Kacheln 25 m, Start von der Piste, weitere Sicht, Helikopter in der Luft", los() { const v = F("A320"), P = W.SEG.find(s => s.netz === "flug" && s.art === "piste"); W.stelleAuf(v, P, P.a + 30, true); v.frei = true; v.gelandet = false; v.schlepp = false; v.tempo = 4; ["Helikopter", "Zeppelin"].forEach(n => (F(n).faehrt = true)); return v; } },
    { n: "Zu Fuss", s: "cockpit", w: true, m: 13.05, r: 1, a: 70, p: 60, z3: 4, weit: 5, fein: 2.7, sch: 1, fig: 30, t: "Mit den Augen von Mia, Waben 13 m, schärferes Bild, 70 Fahrzeuge, 60 Leute", los() { const v = F("Mia"); A.fahreZu(v, A.ORTE[2], true); return v; } },
    { n: "Alle Welten zusammen", s: "drei", w: false, m: 25, r: 5, a: 70, p: 30, z3: 6, g: 6, alle: true, weit: 5, fein: 2.7, sch: 1, fig: 26, t: "3D, Kacheln 25 m, 5-mal so schnell, alle 41 eigenen Fahrzeuge unterwegs, dazu 70 graue" },
    { n: "Schwer", s: "drei", w: false, m: 25, r: 5, a: 120, p: 60, z3: 6, g: 8, alle: true, weit: 6, fein: 4, sch: 2, fig: 36, flach: true, t: "Wie vorher mit voller Schärfe, 120 graue Fahrzeuge, 60 Leute, weite Sicht" },
    { n: "Extrem", s: "drei", w: true, m: 25, r: 5, a: 200, p: 100, z3: 8, g: 12, alle: true, weit: 7, fein: 6, sch: 2, fig: 50, flach: true, t: "Waben 25 m, volle Schärfe, 200 graue Fahrzeuge, 100 Leute, grösste Sicht" }
  ];
  const URTEIL = ["flüssig", "spielbar", "ruckelt", "nicht gemessen"], zahl = (n, k = 0) => (n == null || !isFinite(n) ? "–" : n.toLocaleString("de-CH", { maximumFractionDigits: k, minimumFractionDigits: k }));
  const warte = ms => new Promise(r => setTimeout(r, ms)), rund = (n, k = 1) => Math.round(n * 10 ** k) / 10 ** k;
  const merke = o => { try { o ? localStorage.setItem(MERK, JSON.stringify(o)) : localStorage.removeItem(MERK); } catch (e) { /* ohne Speicher geht es auch */ } };
  const gemerkt = () => { try { return JSON.parse(localStorage.getItem(MERK)); } catch (e) { return null; } };
  let E = null, stopp = false, versteckt = false, laeuft = false, sperre = null;
  document.addEventListener("visibilitychange", () => { if (document.hidden) versteckt = true; });

  /* ---------- Gerät ---------- */
  async function geraet() {
    const g = { browser: navigator.userAgent, bildschirm: `${screen.width}×${screen.height}`, fenster: `${innerWidth}×${innerHeight}`, punktdichte: devicePixelRatio, kerne: navigator.hardwareConcurrency || null, arbeitsspeicherGB: navigator.deviceMemory || null };
    try { const h = await navigator.userAgentData?.getHighEntropyValues(["model", "platformVersion"]); if (h) Object.assign(g, { modell: h.model || null, system: `${h.platform} ${h.platformVersion}` }); } catch (e) { /* nicht überall erlaubt */ }
    return g;
  }
  const grafik = () => { try { const c = A.raum.A.R.getContext(), x = c.getExtension("WEBGL_debug_renderer_info"); return x ? c.getParameter(x.UNMASKED_RENDERER_WEBGL) : c.getParameter(c.RENDERER); } catch (e) { return null; } };
  const speicher = () => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null);

  /* ---------- Bilder messen: Abstand zwischen zwei Bildern und Rechenzeit der Seite pro Bild ---------- */
  function miss(sek, takt) {
    return new Promise(ok => {
      const D = [], P = [], t0 = performance.now(); let a = 0, letzte = 0;
      const bild = () => {
        const n = performance.now(); if (a) D.push(n - a); a = n; P.push(A.M.rechnen);
        if (n - letzte > 250) { letzte = n; takt && takt((n - t0) / 1000 / sek); }
        if (n - t0 > sek * 1000 || stopp || versteckt) { setTimeout(() => ok({ D, P }), 0); return; } requestAnimationFrame(bild);
      };
      requestAnimationFrame(bild);
    });
  }
  const teil = (L, q) => (L.length ? [...L].sort((a, b) => a - b)[Math.min(L.length - 1, Math.floor(L.length * q))] : null);
  const auswerten = ({ D, P }) => { const s = D.reduce((a, b) => a + b, 0); return { bilder: D.length, bilderProSek: rund((D.length * 1000) / s), mittleresBild_ms: rund(teil(D, 0.5)), langsamste5Prozent_ms: rund(teil(D, 0.95)), laengstes_ms: rund(Math.max(...D)), ueber50ms: D.filter(d => d > 50).length, ueber100ms: D.filter(d => d > 100).length, rechnen_ms: rund(teil(P, 0.5)), rechnen5Prozent_ms: rund(teil(P, 0.95)) }; };
  const urteil = r => (!r || r.bilderProSek == null ? 3 : r.bilderProSek >= 45 && r.langsamste5Prozent_ms <= 40 ? 0 : r.bilderProSek >= 24 && r.langsamste5Prozent_ms <= 84 ? 1 : 2);

  /* ---------- eine Stufe ---------- */
  async function stufe(i) {
    const S = STUFEN[i], t = `Stufe ${i + 1} von ${STUFEN.length}: ${S.n}`; anzeige(t, "lädt …", 0);
    A.verkehrZahl(0); A.setRaffer(1); A.FZ.forEach(v => (v.faehrt = false)); await A.setzSicht("oben"); A.neuAnfang(S.w, S.m); W.ueberraschung = false; A.setzStufe(S.z ?? 3); const v = S.los ? S.los() : anna(); v.faehrt = false; A.waehle(A.FZ.indexOf(v));
    if (S.s !== "oben") {
      await A.setzSicht(S.s); if (!A.raum) return { stufe: i + 1, name: S.n, aufgabe: S.t, fehler: "3D startet nicht" };
      const hand = A.raum.AV.QU.q < 2; A.raum.fest(Math.min(devicePixelRatio || 1, [A.raum.AV.QU.dichte, hand ? 1.6 : 2, 3][S.sch])); A.raum.stelleWeit(S.weit, S.fein); A.raum.stelleFiguren(S.fig); A.raum.mitte(); if (S.flach) Object.assign(A.raum.A.Z, { d: 140, h: 0.34 }); /* flacher Blick: mehr Karte im Bild */
    }
    A.verkehrZahl(S.a, S.p, S.z3); A.setzSchiffe(S.g || 0); const t0 = performance.now(); let ruhig = 0;
    while (performance.now() - t0 < 25000 && ruhig < 4 && !stopp && !versteckt) { await warte(80); if (S.s !== "oben") A.raum.fuelle(25); if (S.s !== "oben" && A.raum.vorbauen()) { ruhig = 0; continue; } ruhig = A.offen() === 0 ? ruhig + 1 : 0; }
    const laden = performance.now() - t0; A.setRaffer(S.r); if (S.alle) W.alleLos(); v.faehrt = true; A.zeige(); await warte(S.s === "oben" ? 700 : 1500);
    const M = A.M, B0 = { b: M.blaetter, w: M.warten, z: M.wartezeit, st: A.raum ? A.raum.M.stuecke : 0, bs: M.stueck }, p0 = A.punkt(v, v.s), g0 = v.gewartet || 0, sz = A.spielzeit, d = await miss(SEK, q => anzeige(t, `noch ${Math.max(0, Math.ceil(SEK * (1 - q)))} s`, q));
    const r = { stufe: i + 1, name: S.n, aufgabe: S.t, ladezeit_s: rund(laden / 1000), geladen: ruhig >= 4, ...auswerten(d), blaetterGebaut: M.blaetter - B0.b, aufBlattGewartet: M.warten - B0.w, wartezeit_s: rund(M.wartezeit - B0.z), fahrzeug: v.name, vomStart_Kacheln: Math.round(Math.hypot(A.punkt(v, v.s).x - p0.x, A.punkt(v, v.s).y - p0.y) / 150), spielzeit_s: rund(A.spielzeit - sz), regelnProSchritt_ms: rund(A.schwer, 2), eigeneUnterwegs: A.FZ.filter(q => q.v > 1).length, graueSchiffe: W.graueSchiffe.length, fahrzeuge: A.akteure()[0], leute: A.akteure()[1], zuege: A.akteure()[2], figuren3d: A.raum && S.s !== "oben" ? A.raum.FIGUR.filter(f => !f.frei).length : null, eigenesGewartet_s: rund((v.gewartet || 0) - g0), blaetterImSpeicher: A.blaetter.size, speicherMB: speicher() };
    if (S.s !== "oben") { const Q = A.raum, c = Q.A.R.domElement; Object.assign(r, { schaerfe: rund(Q.dichte, 2), bildpunkte: `${c.width}×${c.height}`, stuecke3d: Q.stuecke.size, stueckeGebaut: Q.M.stuecke - B0.st, dreiecke: Q.AV.zahl ? Q.AV.zahl.d : null, zeichenaufrufe: Q.AV.zahl ? Q.AV.zahl.c : null, formenImSpeicher: Q.A.R.info.memory.geometries }); } else { const c = $("karte"); r.bildpunkte = `${c.width}×${c.height}`; r.bildstueckeGezeichnet = M.stueck - B0.bs; }
    r.urteil = URTEIL[urteil(r)]; return r;
  }
  /* ---------- reine Rechenaufgaben ---------- */
  async function rechnen() {
    const o = { auspacken_ms: rund(A.M.lesen, 0), start3d_ms: A.M.start3d ? rund(A.M.start3d, 0) : null, blatt: [] }, K = A.KERN;
    A.verkehrZahl(0); await A.setzSicht("oben"); A.FZ.forEach(v => (v.faehrt = false));
    for (const [w, m] of [[false, 25], [true, 25], [false, 13.05], [true, 13.05]]) {
      const R = K.raster(w), n = Math.ceil((A.D.br * 150) / m / 150 / K.BLATT), h = Math.ceil((A.D.ho * 150) / m / R.RH / K.BLATT), T = []; K.netz(A.D, R, m, (m > 20 ? 0 : 2) + (w ? 1 : 0));
      for (let i = 0; i < 8 && !stopp; i++) { anzeige("Rechnen: Blätter bauen", `${w ? "Waben" : "Kacheln"} ${Math.round(m)} m`, i / 8); await warte(15); const t = performance.now(); K.blatt(A.D, R, m, Math.floor((n * (0.2 + 0.6 * ((i * 0.618) % 1)))), Math.floor(h * (0.1 + (0.8 * i) / 8))); T.push(performance.now() - t); }
      if (T.length) o.blatt.push({ form: w ? "Waben" : "Kacheln", meter: m, mittel_ms: rund(T.reduce((a, b) => a + b, 0) / T.length), hoechstens_ms: rund(Math.max(...T)) });
    }
    /* Verkehrsregeln allein, ohne Zeichnen */
    o.regeln = [];
    A.neuAnfang(false, 25); for (const [n, alle] of [[30], [200], [200, true]]) { anzeige("Rechnen: Verkehrsregeln", `${n} Fahrzeuge${alle ? " und alle Welten" : ""}`, 0.5); A.setzStufe(3); A.verkehrZahl(n, n / 2, 4); if (alle) { A.setzSchiffe(12); W.alleLos(); } for (let i = 0, da = 0; i < 100 && da < 3 && !stopp; i++) { await warte(80); da = A.offen() === 0 ? da + 1 : 0; } for (let i = 0; i < 200 && (i < 40 || A.akteure()[0] < n * 0.9); i++) A.welt(0.07); const T = []; for (let i = 0; i < 80 && !stopp; i++) { const t = performance.now(); for (let q = 0; q < 3; q++) A.welt(0.07); T.push((performance.now() - t) / 3); if (i % 10 === 9) await warte(5); } if (T.length) o.regeln.push({ fahrzeuge: A.akteure()[0], alleWelten: !!alle, mittel_ms: rund(T.reduce((a, b) => a + b, 0) / T.length, 2), hoechstens_ms: rund(Math.max(...T), 2) }); }
    A.verkehrZahl(0);
    anzeige("Rechnen: Wege suchen", "", 0.5); await warte(30); const Z = [], v = A.FZ[0];
    for (let i = 1; i < 11 && !stopp; i++) { const a = A.naechste(v, A.ORTE[i - 1].x, A.ORTE[i - 1].y), b = A.naechste(v, A.ORTE[i].x, A.ORTE[i].y); if (!a || !b) continue; const t = performance.now(); A.route(v, [a], b); Z.push(performance.now() - t); await warte(5); }
    if (Z.length) Object.assign(o, { wegSuchen_ms: rund(Z.reduce((a, b) => a + b, 0) / Z.length), wegSuchenHoechstens_ms: rund(Math.max(...Z)) });
    /* das ganze Gebiet auf einmal, wie eine sehr grosse Karte */
    const R = K.raster(false); K.netz(A.D, R, 25, 0); const n = Math.ceil(A.D.br / 25 / K.BLATT), h = Math.ceil(A.D.ho / 25 / K.BLATT), alle = [], vor = speicher(), t = performance.now(); let pause = 0;
    for (let i = 0; i < n * h && !stopp; i++) { alle.push(K.blatt(A.D, R, 25, i % n, Math.floor(i / n))); if (i % 3 === 2) { anzeige("Rechnen: ganzes Gebiet auf einmal", `${i + 1} von ${n * h} Blättern`, i / (n * h)); const p = performance.now(); await warte(0); pause += performance.now() - p; } }
    o.ganzesGebiet = { blaetter: alle.length, km2: Math.round((A.D.br * A.D.ho) / 1e6), sekunden: rund((performance.now() - t - pause) / 1000), kacheln: alle.reduce((s, b) => s + b.kacheln.length, 0), haeuser: alle.reduce((s, b) => s + b.haus.length, 0), mehrSpeicherMB: speicher() == null ? null : speicher() - vor };
    return o;
  }
  /* ---------- Ablauf ---------- */
  const anzeige = (t, z, q) => { $("btitel").textContent = t; $("bzeit").textContent = z; $("bbalken").style.width = Math.round(q * 100) + "%"; };
  async function lauf(weiter) {
    laeuft = true; stopp = false; $("bench").hidden = true; $("blatt").hidden = true; $("blauf").hidden = false; const wahl = [...document.querySelectorAll("#oben,#unten,#rechts")]; wahl.forEach(e => (e.inert = true)); if (sperre) sperre = null; try { sperre = await navigator.wakeLock?.request("screen"); } catch (e) { /* Bildschirm kann ausgehen, dann wird die Stufe wiederholt */ }
    if (!weiter) {
      E = { version: VERSION, datum: new Date().toISOString(), geraet: await geraet(), stufen: [], rechnen: null, abgestuerztBei: [] };
      anzeige("Vorbereiten", "", 0); versteckt = false; await warte(300);
    }
    const alt = { form: A.R.wabe, m: 150 / A.R.f }, ue = W.ueberraschung;
    try {
      if (!E.geraet.bildfrequenz) { const l = []; await new Promise(ok => { let a = 0; const f = t => { a && l.push(t - a); a = t; l.length < 40 ? requestAnimationFrame(f) : ok(); }; requestAnimationFrame(f); }); E.geraet.bildfrequenz = Math.round(1000 / teil(l, 0.5)); }
      for (let i = E.stufen.length; i < STUFEN.length && !stopp; i++) {
        if (TEST.nur && !TEST.nur.includes(i + 1)) { E.stufen.push({ stufe: i + 1, name: STUFEN[i].n, aufgabe: STUFEN[i].t, urteil: URTEIL[3] }); continue; }
        const S = STUFEN[i], v = E.stufen.filter(r => r.bilderProSek < 7 && STUFEN[r.stufe - 1].s !== "oben");
        if (S.s !== "oben" && v.length > 1 && !TEST.nur) { E.stufen.push({ stufe: i + 1, name: S.n, aufgabe: S.t, urteil: URTEIL[3], fehler: "übersprungen, zwei leichtere Stufen waren schon viel zu langsam" }); continue; }
        merke({ E, laeuft: i }); let r = null;
        for (let n = 0; n < 4 && !stopp; n++) { while (document.hidden) await warte(300); versteckt = false; r = await stufe(i); if (!versteckt) break; r.fehler = "App war im Hintergrund"; }
        if (!stopp) { E.stufen.push(r); if (S.s !== "oben") E.geraet.grafik = grafik(); }
      }
      if (!stopp) { merke({ E, laeuft: STUFEN.length }); E.rechnen = await rechnen(); }
    } catch (e) { E.fehler = String((e && e.stack) || e).slice(0, 600); }
    if (stopp) E.abgebrochen = true; else merke({ E, laeuft: null });
    if (stopp) merke({ E, laeuft: null });
    /* zurück zum normalen Spiel */
    A.verkehrZahl(0); A.setRaffer(1); if (A.raum) { A.raum.stelleFiguren(A.raum.AV.QU.q < 2 ? 16 : 26); A.raum.schaerfe(A.schaerfe); } await A.setzSicht("oben"); A.neuAnfang(alt.form, alt.m); W.ueberraschung = ue; A.setzStufe(3); A.waehle(0); A.setzVerkehr(1); A.zeige();
    try { sperre && sperre.release(); } catch (e) { /* schon frei */ }
    wahl.forEach(e => (e.inert = false)); $("blauf").hidden = true; laeuft = false; ergebnis();
  }
  /* ---------- Ergebnis ---------- */
  function text() {
    const g = E.geraet, L = [E.version, new Date(E.datum).toLocaleString("de-CH"), "", `Gerät: ${g.modell || "unbekannt"}, ${g.system || ""}`, `Grafik: ${g.grafik || "–"}`, `Bildschirm: ${g.bildschirm}, Dichte ${zahl(g.punktdichte, 2)}, ${g.bildfrequenz || "–"} Bilder pro Sekunde möglich`, `Kerne: ${g.kerne || "–"}, Speicher: ${g.arbeitsspeicherGB || "–"} GB`, ""];
    E.stufen.forEach(r => L.push(`Stufe ${r.stufe} ${r.name}: ${r.urteil}${r.bilderProSek ? `, ${zahl(r.bilderProSek)} Bilder/s, langsamste 5 % ${zahl(r.langsamste5Prozent_ms)} ms, laden ${zahl(r.ladezeit_s, 1)} s` : ""}${r.fehler ? " (" + r.fehler + ")" : ""}`));
    if (E.rechnen) { L.push(""); E.rechnen.blatt.forEach(b => L.push(`Blatt ${b.form} ${b.meter} m: ${zahl(b.mittel_ms)} ms, höchstens ${zahl(b.hoechstens_ms)} ms`)); (E.rechnen.regeln || []).forEach(b => L.push(`Verkehrsregeln für ${b.fahrzeuge} Fahrzeuge${b.alleWelten ? " und alle Welten" : ""}: ${zahl(b.mittel_ms, 2)} ms, höchstens ${zahl(b.hoechstens_ms, 1)} ms`)); L.push(`Weg suchen: ${zahl(E.rechnen.wegSuchen_ms)} ms`, `Ganzes Gebiet auf einmal: ${zahl(E.rechnen.ganzesGebiet.sekunden, 1)} s für ${E.rechnen.ganzesGebiet.blaetter} Blätter`); }
    if (E.abgestuerztBei.length) L.push(`Abgestürzt bei Stufe ${E.abgestuerztBei.join(", ")}`); if (E.abgebrochen) L.push("Von Hand abgebrochen"); if (E.fehler) L.push("Fehler: " + E.fehler);
    return L.join("\n") + "\n\n--- Zahlen für Claude ---\n" + JSON.stringify(E, null, 1) + "\n";
  }
  const name = () => `Atlas-Benchmark 5 ${E.datum.slice(0, 16).replace("T", " ").replace(":", "-")}.txt`;
  function ergebnis() {
    const T = text(), datei = () => new File([T], name(), { type: "text/plain" }); let teilbar = false; try { teilbar = !!navigator.canShare && navigator.canShare({ files: [datei()] }); } catch (e) { /* geht hier nicht */ }
    $("binhalt").innerHTML = `<h1>${E.abgebrochen ? "Benchmark abgebrochen" : "Benchmark fertig"}</h1><p>Speichere die Datei und lade sie im Chat hoch.</p><button class="los" id="bspeichern">Datei speichern</button>${teilbar ? '<button id="bteilen">Datei teilen</button>' : ""}<button id="bkopie">Text kopieren</button><p id="bhinweis" role="status"></p>
<table>${E.stufen.map(r => `<tr><td>${r.stufe}. ${r.name}<small>${r.aufgabe}</small></td><td><span class="wert w${Math.max(0, URTEIL.indexOf(r.urteil))}">${r.urteil}</span><small>${r.bilderProSek ? zahl(r.bilderProSek) + " Bilder/s" : ""}</small></td></tr>`).join("")}</table>
${E.rechnen ? `<h2>Rechnen</h2><table>${E.rechnen.blatt.map(b => `<tr><td>Ein Blatt, ${b.form} ${Math.round(b.meter)} m</td><td>${zahl(b.mittel_ms)} ms</td></tr>`).join("")}${(E.rechnen.regeln || []).map(b => `<tr><td>Verkehrsregeln, ${b.fahrzeuge} Fahrzeuge${b.alleWelten ? " und alle Welten" : ""}</td><td>${zahl(b.mittel_ms, 1)} ms</td></tr>`).join("")}<tr><td>Einen Weg suchen</td><td>${zahl(E.rechnen.wegSuchen_ms)} ms</td></tr><tr><td>Ganzes Gebiet auf einmal</td><td>${zahl(E.rechnen.ganzesGebiet.sekunden, 1)} s</td></tr></table>` : ""}
<h2>Inhalt der Datei</h2><textarea id="btext" readonly></textarea><button id="bnochmal">Nochmals messen</button><button id="bfrei">Frei spielen</button>`;
    $("btext").value = T; $("bench").hidden = false; $("bench").scrollTop = 0; const sag = t => ($("bhinweis").textContent = t);
    $("bspeichern").onclick = () => { try { const a = document.createElement("a"), u = URL.createObjectURL(datei()); a.href = u; a.download = name(); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); sag(`«${name()}» liegt bei deinen Downloads. Falls nicht: «Text kopieren» und im Chat einfügen.`); } catch (e) { sag("Speichern geht hier nicht. Nimm «Text kopieren»."); } };
    if (teilbar) $("bteilen").onclick = () => navigator.share({ files: [datei()] }).catch(() => {});
    $("bkopie").onclick = async () => { let ok = false; try { await navigator.clipboard.writeText(T); ok = true; } catch (e) { $("btext").focus(); $("btext").select(); try { ok = document.execCommand("copy"); } catch (f) { ok = false; } } sag(ok ? "Kopiert. Füge den Text im Chat ein." : "Der Text ist markiert. Kopiere ihn von Hand."); };
    $("bnochmal").onclick = () => lauf(false); $("bfrei").onclick = () => ($("bench").hidden = true);
  }
  function anfang() {
    const g = gemerkt(), tot = g && g.laeuft != null;
    $("binhalt").innerHTML = `<h1>Benchmark 5: Was schafft dein Gerät?</h1><p>Alle Welten: Strasse, Bahn, Schiffe mit Schleusen, Flugplatz und zu Fuss. Zehn Stufen von leicht bis extrem, danach ein paar Rechenaufgaben. Es dauert etwa vier Minuten und läuft von allein.</p><p>Lass den Bildschirm an und wechsle nicht zu einer anderen App. Am besten ist der Akku über 30 % und der Stromsparmodus aus. In den letzten Stufen darf es ruckeln.</p>
${tot ? `<p><b>Der letzte Lauf brach ${g.laeuft < STUFEN.length ? `bei Stufe ${g.laeuft + 1} («${STUFEN[g.laeuft].n}»)` : "beim Rechnen"} ab.</b> Auch das ist ein Ergebnis.</p><button class="los" id="bweiter">Ergebnis bis dahin zeigen</button>` : ""}<button class="${tot ? "" : "los"}" id="blos">Benchmark starten</button>${g && !tot ? '<button id="balt">Letztes Ergebnis zeigen</button>' : ""}<button id="bfrei">Frei spielen</button>
<h2>Die Stufen</h2><table>${STUFEN.map((s, i) => `<tr><td>${i + 1}. ${s.n}<small>${s.t}</small></td><td></td></tr>`).join("")}</table><p><small>Alles bleibt auf dem Gerät. In der Datei stehen die Messwerte und Angaben zum Gerät (Modell, Browser, Grafik, Bildschirm), sonst nichts.</small></p>`;
    $("bench").hidden = false; $("blos").onclick = () => lauf(false); $("bfrei").onclick = () => ($("bench").hidden = true);
    if (tot) $("bweiter").onclick = () => { E = g.E; E.abgestuerztBei = [g.laeuft + 1]; if (g.laeuft < STUFEN.length) E.stufen.push({ stufe: g.laeuft + 1, name: STUFEN[g.laeuft].n, aufgabe: STUFEN[g.laeuft].t, urteil: URTEIL[3], fehler: "abgestürzt" }); merke({ E, laeuft: null }); ergebnis(); };
    if ($("balt")) $("balt").onclick = () => { E = g.E; ergebnis(); };
  }
  $("bstopp").onclick = () => { stopp = true; };
  $("zumbench").onclick = () => { if (!laeuft) { $("blatt").hidden = true; anfang(); } };
  /* Zuerst die kurzen Aufträge zeigen. Der Benchmark steht in den Einstellungen; ist er abgebrochen, erscheint er von selbst */
  if (!window.__still) { const g = gemerkt(); (g && g.laeuft != null) || window.__benchTest ? anfang() : window.__atlas.zeigeSheet(); }
}
