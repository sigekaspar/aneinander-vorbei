/* Benchmark: acht Stufen von leicht bis extrem, dazu reine Rechenaufgaben. Misst auf dem Gerät, sendet nichts.
   Ergebnis: eine Textdatei, oben lesbar, unten dieselben Zahlen als JSON. Während des Laufs ist die Bildschärfe fest, damit die Stufen vergleichbar sind. */
async function BENCH() {
  const $ = id => document.getElementById(id), A = window.__atlas, TEST = window.__benchTest || {}, SEK = TEST.sek || 10, MERK = "atlas-bench-1", VERSION = "Atlas-Benchmark 1 (26.12.2026)";
  /* sicht, Wabe, Meter pro Kachel, Zeitraffer, graue Autos, Sichtweite in Stücken (8 Kacheln), feine Teile bis, scharf = volle Bildschirmauflösung */
  const STUFEN = [
    { n: "Leicht", s: "oben", w: false, m: 25, r: 1, a: 0, t: "Karte von oben, Kacheln 25 m" },
    { n: "Karte schnell", s: "oben", w: true, m: 13.05, r: 20, a: 60, z: 1, t: "Karte von oben, Waben 13 m, 20-mal so schnell, 60 Autos" },
    { n: "3D normal", s: "drei", w: false, m: 25, r: 1, a: 0, weit: 3, t: "3D, Kacheln 25 m, wie bisher" },
    { n: "Cockpit normal", s: "cockpit", w: false, m: 13.05, r: 1, a: 10, weit: 3, t: "Cockpit, Kacheln 13 m, 10 Autos" },
    { n: "3D mit Verkehr", s: "drei", w: true, m: 13.05, r: 5, a: 30, weit: 4, t: "3D, Waben 13 m, 5-mal so schnell, 30 Autos" },
    { n: "Cockpit weit", s: "cockpit", w: true, m: 13.05, r: 5, a: 60, weit: 5, fein: 3.3, t: "Cockpit, Waben 13 m, 5-mal so schnell, 60 Autos, weite Sicht" },
    { n: "Schwer", s: "drei", w: false, m: 13.05, r: 5, a: 120, weit: 6, fein: 4, scharf: true, t: "3D, Kacheln 13 m, 120 Autos, sehr weite Sicht, volle Schärfe" },
    { n: "Extrem", s: "drei", w: true, m: 25, r: 20, a: 200, weit: 7, fein: 6, scharf: true, t: "3D, Waben 25 m, 20-mal so schnell, 200 Autos, grösste Sicht" }
  ];
  const URTEIL = ["flüssig", "spielbar", "ruckelt", "nicht gemessen"], zahl = (n, k = 0) => (n == null || !isFinite(n) ? "–" : n.toLocaleString("de-CH", { maximumFractionDigits: k, minimumFractionDigits: k }));
  const warte = ms => new Promise(r => setTimeout(r, ms)), rund = (n, k = 1) => Math.round(n * 10 ** k) / 10 ** k;
  const merke = o => { try { o ? localStorage.setItem(MERK, JSON.stringify(o)) : localStorage.removeItem(MERK); } catch (e) { /* ohne Speicher geht es auch */ } };
  const gemerkt = () => { try { return JSON.parse(localStorage.getItem(MERK)); } catch (e) { return null; } };
  let E = null, stopp = false, versteckt = false, laeuft = false, dicht = 1, setzDicht = null, sperre = null;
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
      const D = [], P = [], kanal = new MessageChannel(), t0 = performance.now(); let a = 0, start = 0, letzte = 0;
      kanal.port1.onmessage = () => P.push(performance.now() - start);
      const bild = () => {
        const n = performance.now(); if (a) D.push(n - a); a = n; start = n; kanal.port2.postMessage(0);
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
  const strecke = () => { const v = A.FZ[0]; v.ziel = null; v.K = null; v.ort = A.ORTE[0]; v.v = 30; A.fahreZu(v, A.ORTE[1], true); v.faehrt = true; A.an(0); };
  async function stufe(i) {
    const S = STUFEN[i], t = `Stufe ${i + 1} von ${STUFEN.length}: ${S.n}`; anzeige(t, "lädt …", 0);
    A.verkehrZahl(0); A.setRaffer(1); A.FZ.forEach(v => (v.faehrt = false)); await A.setzSicht("oben"); A.neuesRaster(S.w, S.m); A.setzStufe(S.z ?? 3); strecke(); A.FZ[0].faehrt = false;
    if (S.s !== "oben") {
      await A.setzSicht(S.s); if (!A.raum) return { stufe: i + 1, name: S.n, aufgabe: S.t, fehler: "3D startet nicht" };
      const R = A.raum.A.R; if (!setzDicht) { setzDicht = R.setPixelRatio.bind(R); R.setPixelRatio = () => setzDicht(dicht); }
      dicht = Math.min(devicePixelRatio || 1, S.scharf ? 3 : A.raum.AV.QU.dichte); setzDicht(dicht); A.raum.stelleWeit(S.weit, S.fein); A.raum.mitte(); if (S.scharf) Object.assign(A.raum.A.Z, { d: 140, h: 0.34 }); /* flacher Blick: mehr Karte im Bild */
    }
    A.verkehrZahl(S.a); const t0 = performance.now(); let ruhig = 0;
    while (performance.now() - t0 < 25000 && ruhig < 4 && !stopp && !versteckt) { await warte(80); if (S.s !== "oben") A.raum.fuelle(25); ruhig = A.offen() === 0 ? ruhig + 1 : 0; }
    const laden = performance.now() - t0; A.setRaffer(S.r); A.FZ[0].faehrt = true; A.zeige(); await warte(700);
    const M = A.M, B0 = { b: M.blaetter, w: M.warten, z: M.wartezeit, st: A.raum ? A.raum.M.stuecke : 0, bs: M.stueck }, s0 = A.FZ[0].s, d = await miss(SEK, q => anzeige(t, `noch ${Math.max(0, Math.ceil(SEK * (1 - q)))} s`, q));
    const r = { stufe: i + 1, name: S.n, aufgabe: S.t, ladezeit_s: rund(laden / 1000), geladen: ruhig >= 4, ...auswerten(d), blaetterGebaut: M.blaetter - B0.b, aufBlattGewartet: M.warten - B0.w, wartezeit_s: rund(M.wartezeit - B0.z), gefahrenKacheln: Math.round((A.FZ[0].s - s0) / 150), autos: A.verkehr().filter(v => v.K).length, blaetterImSpeicher: A.blaetter.size, speicherMB: speicher() };
    if (S.s !== "oben") { const Q = A.raum, c = Q.A.R.domElement; Object.assign(r, { bildpunkte: `${c.width}×${c.height}`, stuecke3d: Q.stuecke.size, stueckeGebaut: Q.M.stuecke - B0.st, dreiecke: Q.AV.zahl ? Q.AV.zahl.d : null, zeichenaufrufe: Q.AV.zahl ? Q.AV.zahl.c : null, formenImSpeicher: Q.A.R.info.memory.geometries }); } else { const c = $("karte"); r.bildpunkte = `${c.width}×${c.height}`; r.bildstueckeGezeichnet = M.stueck - B0.bs; }
    r.urteil = URTEIL[urteil(r)]; return r;
  }
  /* ---------- reine Rechenaufgaben ---------- */
  async function rechnen() {
    const o = { auspacken_ms: rund(A.M.lesen, 0), start3d_ms: A.M.start3d ? rund(A.M.start3d, 0) : null, blatt: [] }, K = A.KERN;
    A.verkehrZahl(0); await A.setzSicht("oben"); A.FZ.forEach(v => (v.faehrt = false));
    for (const [w, m] of [[false, 25], [true, 25], [false, 13.05], [true, 13.05]]) {
      const R = K.raster(w), n = Math.ceil((A.D.br * 150) / m / 150 / K.BLATT), h = Math.ceil((A.D.ho * 150) / m / R.RH / K.BLATT), T = [];
      for (let i = 0; i < 8 && !stopp; i++) { anzeige("Rechnen: Blätter bauen", `${w ? "Waben" : "Kacheln"} ${Math.round(m)} m`, i / 8); await warte(15); const t = performance.now(); K.blatt(A.D, R, m, Math.floor((n * (0.2 + 0.6 * ((i * 0.618) % 1)))), Math.floor(h * (0.1 + (0.8 * i) / 8))); T.push(performance.now() - t); }
      if (T.length) o.blatt.push({ form: w ? "Waben" : "Kacheln", meter: m, mittel_ms: rund(T.reduce((a, b) => a + b, 0) / T.length), hoechstens_ms: rund(Math.max(...T)) });
    }
    anzeige("Rechnen: Wege suchen", "", 0.5); await warte(30); const W = [], v = A.FZ[0];
    for (let i = 1; i < 11 && !stopp; i++) { const a = A.naechste(v, A.ORTE[i - 1].x, A.ORTE[i - 1].y), b = A.naechste(v, A.ORTE[i].x, A.ORTE[i].y); if (!a || !b) continue; const t = performance.now(); A.route(v, [a], b); W.push(performance.now() - t); await warte(5); }
    if (W.length) Object.assign(o, { wegSuchen_ms: rund(W.reduce((a, b) => a + b, 0) / W.length), wegSuchenHoechstens_ms: rund(Math.max(...W)) });
    /* das ganze Gebiet auf einmal, wie eine sehr grosse Karte */
    const R = K.raster(false), n = Math.ceil(A.D.br / 25 / K.BLATT), h = Math.ceil(A.D.ho / 25 / K.BLATT), alle = [], vor = speicher(), t = performance.now(); let pause = 0;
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
    const alt = { form: A.R.wabe, m: 150 / A.R.f };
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
    A.verkehrZahl(0); A.setRaffer(1); if (A.raum) { dicht = Math.min(devicePixelRatio || 1, A.raum.AV.QU.dichte); setzDicht && setzDicht(dicht); A.raum.stelleWeit(3); } await A.setzSicht("oben"); A.neuesRaster(alt.form, alt.m); A.setzStufe(3); strecke(); A.FZ[0].faehrt = false; A.FZ[0].v = 0; A.zeige();
    try { sperre && sperre.release(); } catch (e) { /* schon frei */ }
    wahl.forEach(e => (e.inert = false)); $("blauf").hidden = true; laeuft = false; ergebnis();
  }
  /* ---------- Ergebnis ---------- */
  function text() {
    const g = E.geraet, L = [E.version, new Date(E.datum).toLocaleString("de-CH"), "", `Gerät: ${g.modell || "unbekannt"}, ${g.system || ""}`, `Grafik: ${g.grafik || "–"}`, `Bildschirm: ${g.bildschirm}, Dichte ${zahl(g.punktdichte, 2)}, ${g.bildfrequenz || "–"} Bilder pro Sekunde möglich`, `Kerne: ${g.kerne || "–"}, Speicher: ${g.arbeitsspeicherGB || "–"} GB`, ""];
    E.stufen.forEach(r => L.push(`Stufe ${r.stufe} ${r.name}: ${r.urteil}${r.bilderProSek ? `, ${zahl(r.bilderProSek)} Bilder/s, langsamste 5 % ${zahl(r.langsamste5Prozent_ms)} ms, laden ${zahl(r.ladezeit_s, 1)} s` : ""}${r.fehler ? " (" + r.fehler + ")" : ""}`));
    if (E.rechnen) { L.push(""); E.rechnen.blatt.forEach(b => L.push(`Blatt ${b.form} ${b.meter} m: ${zahl(b.mittel_ms)} ms, höchstens ${zahl(b.hoechstens_ms)} ms`)); L.push(`Weg suchen: ${zahl(E.rechnen.wegSuchen_ms)} ms`, `Ganzes Gebiet auf einmal: ${zahl(E.rechnen.ganzesGebiet.sekunden, 1)} s für ${E.rechnen.ganzesGebiet.blaetter} Blätter`); }
    if (E.abgestuerztBei.length) L.push(`Abgestürzt bei Stufe ${E.abgestuerztBei.join(", ")}`); if (E.abgebrochen) L.push("Von Hand abgebrochen"); if (E.fehler) L.push("Fehler: " + E.fehler);
    return L.join("\n") + "\n\n--- Zahlen für Claude ---\n" + JSON.stringify(E, null, 1) + "\n";
  }
  const name = () => `Atlas-Benchmark ${E.datum.slice(0, 16).replace("T", " ").replace(":", "-")}.txt`;
  function ergebnis() {
    const T = text(), datei = () => new File([T], name(), { type: "text/plain" }); let teilbar = false; try { teilbar = !!navigator.canShare && navigator.canShare({ files: [datei()] }); } catch (e) { /* geht hier nicht */ }
    $("binhalt").innerHTML = `<h1>${E.abgebrochen ? "Benchmark abgebrochen" : "Benchmark fertig"}</h1><p>Speichere die Datei und lade sie im Chat hoch.</p><button class="los" id="bspeichern">Datei speichern</button>${teilbar ? '<button id="bteilen">Datei teilen</button>' : ""}<button id="bkopie">Text kopieren</button><p id="bhinweis" role="status"></p>
<table>${E.stufen.map(r => `<tr><td>${r.stufe}. ${r.name}<small>${r.aufgabe}</small></td><td><span class="wert w${Math.max(0, URTEIL.indexOf(r.urteil))}">${r.urteil}</span><small>${r.bilderProSek ? zahl(r.bilderProSek) + " Bilder/s" : ""}</small></td></tr>`).join("")}</table>
${E.rechnen ? `<h2>Rechnen</h2><table>${E.rechnen.blatt.map(b => `<tr><td>Ein Blatt, ${b.form} ${Math.round(b.meter)} m</td><td>${zahl(b.mittel_ms)} ms</td></tr>`).join("")}<tr><td>Einen Weg suchen</td><td>${zahl(E.rechnen.wegSuchen_ms)} ms</td></tr><tr><td>Ganzes Gebiet auf einmal</td><td>${zahl(E.rechnen.ganzesGebiet.sekunden, 1)} s</td></tr></table>` : ""}
<h2>Inhalt der Datei</h2><textarea id="btext" readonly></textarea><button id="bnochmal">Nochmals messen</button><button id="bfrei">Frei fahren</button>`;
    $("btext").value = T; $("bench").hidden = false; $("bench").scrollTop = 0; const sag = t => ($("bhinweis").textContent = t);
    $("bspeichern").onclick = () => { try { const a = document.createElement("a"), u = URL.createObjectURL(datei()); a.href = u; a.download = name(); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); sag(`«${name()}» liegt bei deinen Downloads. Falls nicht: «Text kopieren» und im Chat einfügen.`); } catch (e) { sag("Speichern geht hier nicht. Nimm «Text kopieren»."); } };
    if (teilbar) $("bteilen").onclick = () => navigator.share({ files: [datei()] }).catch(() => {});
    $("bkopie").onclick = async () => { let ok = false; try { await navigator.clipboard.writeText(T); ok = true; } catch (e) { $("btext").focus(); $("btext").select(); try { ok = document.execCommand("copy"); } catch (f) { ok = false; } } sag(ok ? "Kopiert. Füge den Text im Chat ein." : "Der Text ist markiert. Kopiere ihn von Hand."); };
    $("bnochmal").onclick = () => lauf(false); $("bfrei").onclick = () => ($("bench").hidden = true);
  }
  function anfang() {
    const g = gemerkt(), tot = g && g.laeuft != null;
    $("binhalt").innerHTML = `<h1>Benchmark: Was schafft dein Gerät?</h1><p>Acht Stufen von leicht bis extrem, danach ein paar Rechenaufgaben. Es dauert etwa drei Minuten und läuft von allein.</p><p>Lass den Bildschirm an und wechsle nicht zu einer anderen App. Am besten ist der Akku über 30 % und der Stromsparmodus aus. In den letzten Stufen darf es ruckeln.</p>
${tot ? `<p><b>Der letzte Lauf brach ${g.laeuft < STUFEN.length ? `bei Stufe ${g.laeuft + 1} («${STUFEN[g.laeuft].n}»)` : "beim Rechnen"} ab.</b> Auch das ist ein Ergebnis.</p><button class="los" id="bweiter">Ergebnis bis dahin zeigen</button>` : ""}<button class="${tot ? "" : "los"}" id="blos">Benchmark starten</button>${g && !tot ? '<button id="balt">Letztes Ergebnis zeigen</button>' : ""}<button id="bfrei">Frei fahren</button>
<h2>Die Stufen</h2><table>${STUFEN.map((s, i) => `<tr><td>${i + 1}. ${s.n}<small>${s.t}</small></td><td></td></tr>`).join("")}</table><p><small>Alles bleibt auf dem Gerät. In der Datei stehen die Messwerte und Angaben zum Gerät (Modell, Browser, Grafik, Bildschirm), sonst nichts.</small></p>`;
    $("bench").hidden = false; $("blos").onclick = () => lauf(false); $("bfrei").onclick = () => ($("bench").hidden = true);
    if (tot) $("bweiter").onclick = () => { E = g.E; E.abgestuerztBei = [g.laeuft + 1]; if (g.laeuft < STUFEN.length) E.stufen.push({ stufe: g.laeuft + 1, name: STUFEN[g.laeuft].n, aufgabe: STUFEN[g.laeuft].t, urteil: URTEIL[3], fehler: "abgestürzt" }); merke({ E, laeuft: null }); ergebnis(); };
    if ($("balt")) $("balt").onclick = () => { E = g.E; ergebnis(); };
  }
  $("bstopp").onclick = () => { stopp = true; };
  $("zumbench").onclick = () => { if (!laeuft) { $("blatt").hidden = true; anfang(); } };
  if (!window.__still) anfang();
}
