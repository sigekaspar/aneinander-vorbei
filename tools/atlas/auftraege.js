  /* ---------- Kurze Aufträge in Runden: zwei bis vier eigene Fahrzeuge kommen auf einem kleinen Stück der echten Karte aneinander vorbei ----------
     Alles steuern die Spielenden selbst: Tempo, Halt, rückwärts, Weg. Unter eigenen Fahrzeugen wartet hier niemand von selbst vor einer Engstelle (selber, siehe verkehr.js).
     von/nach = Meter auf der Karte, bis = Runde, in der man da sein soll, umweg = Strassen, die «Anderer Weg» meidet, vor = Meter vor dem Halt oder Hafen. */
  const KURZ = [
    { name: "Eng im Kornfeldweg", welt: "Strasse", text: "Lastwagen und Auto passen im Kornfeldweg nicht aneinander vorbei. Wer fährt zuerst, wer wartet, wer nimmt den anderen Weg?", tipp: "In den Schnitterweg kann man ausweichen.", gut: 25, umweg: ["Kornfeldweg"], eng: ["Kornfeldweg"],
      fz: [{ n: "Lastwagen", von: [5345, 4754], nach: [5363, 4965], zu: "Talackerstrasse", bis: 28, tempo: 6 }, { n: "Lia", von: [5272, 4816], nach: [5330, 5002], zu: "Tannenhofstrasse", bis: 28, tempo: 2 }, { n: "Anna", von: [5342, 4972], nach: [5184, 4907], zu: "Hohmadstrasse", bis: 18, tempo: 5 }, { n: "Traktor", von: [5390, 4954], nach: [5215, 4866], zu: "Hohmadstrasse", bis: 24, tempo: 3 }] },
    { name: "Der Zug kommt", welt: "Strasse und Bahn", text: "Bei Steffisburg gibt es zwei Bahnübergänge. Der Regio will pünktlich am Bahnhof sein, die Ambulanz muss auf die andere Seite.", tipp: "Der Zug kommt zuerst zum Töpferweg, dann zur Unteren Zulgstrasse.", gut: 24, umweg: ["Untere Zulgstrasse"], umweg2: ["Töpferweg"],
      fz: [{ n: "Regio", halt: "Steffisburg", vor: 760, nord: 1, bis: 20, tempo: 5 }, { n: "Ambulanz", von: [4935, 1512], nach: [4713, 1877], zu: "Untere Zulgstrasse", bis: 24, tempo: 6 }, { n: "Lastwagen", von: [4761, 1849], nach: [5046, 1732], zu: "Bernstrasse", bis: 28, tempo: 5 }] },
    { name: "Umsteigen in Thun", welt: "Wasser, Strasse und Bahn", text: "Frau Keller kommt mit dem Schiff und will auf den Regio. Die Pakete kommen mit dem Regio und müssen aufs Schiff.", tipp: "Umladen geht, wenn zwei Fahrzeuge nahe beieinander stehen.", gut: 26,
      fz: [{ n: "Passagierschiff", hafen: "Thun", vor: 95, tempo: 3 }, { n: "Taxi", von: [6170, 3971], tempo: 0 }, { n: "Lieferwagen", von: [6108, 3862], tempo: 0 }, { n: "Regio", halt: "Thun", vor: 340, sued: 1, tempo: 4 }],
      fracht: [{ name: "Frau Keller", person: 1, in: "Passagierschiff", zu: "Regio", bis: 26 }, { name: "Pakete", in: "Regio", zu: "Passagierschiff", bis: 26 }] }
  ];
  const RUHIG = /hinüber|^Halt in|^Anlegen in/; /* kein Aufenthalt, sondern gewollt */
  const EIGENFARBE = { Lastwagen: ["#e8eaee", "#9a6fd0"], Traktor: ["#5fae4a", "#c98a2b"], Lieferwagen: ["#ffd23a", "#4fae6a"] };
  let AUF = null, alteFracht = null, lauf = 0;
  /* Alle Blätter des Auftrags sind gebaut: vorher fährt keine Runde, damit niemand wegen der Karte stehen bleibt */
  const kartenDa = () => AUF.blaetter.every(n => blaetter.get(n)?.da);
  const FZN = n => FZ.find(v => v.name === n), teamVon = v => AUF && AUF.team.find(t => t.v === v), abstand = (a, b) => { const p = lage(a), q = lage(b); return Math.hypot(p.x - q.x, p.y - q.y); };
  const kanten = L => (L || []).flatMap(n => AUF.nah.filter(e => D.namen[e.n] === n).map(e => e.nr));
  /* kürzester Abstand zweier Fahrzeuge, auf der ganzen Länge gemessen */
  const spalt = (a, b) => { const P = v => { const i = v.i, L = []; for (let u = -v.L / 2; u <= v.L / 2 + 1; u += Math.max(20, v.L / 8)) { const p = punkt(v, Math.max(0, Math.min(v.ende - 0.01, v.s + u))); L.push(p); } v.i = i; return L; }; let d = 1e9; const B = P(b); P(a).forEach(p => B.forEach(q => (d = Math.min(d, Math.hypot(p.x - q.x, p.y - q.y))))); return d; };
  /* Zug oder Schiff m Meter vor den Halt stellen: vom Halt aus rückwärts gemessen */
  function davor(v, o, m, hin) { WELT.stelleAuf(v, o.seg, o.m, !hin); WELT.weiterW(v, m * f + 2000); v.s = Math.min(v.ende - 2, v.s + m * f); v.i = bei(v, v.s); const g = WELT.lageM(v), n = WELT.gliedBei(v, v.i), W = v.kette.slice(0, n + 1).map(q => [q.s, q.hin]);
    if (v.w === "bahn") for (let j = n; j > 0; j--) { const [a, ha] = W[j], [b, hb] = W[j - 1], za = ha ? 0 : 1, zb = hb ? 1 : 0, x = WELT.wahl(a, za).findIndex(q => q[0] === b), y = WELT.wahl(b, zb).findIndex(q => q[0] === a); if (x >= 0) WELT.WEICHE.set(WELT.wKey(a, za), x); if (y >= 0) WELT.WEICHE.set(WELT.wKey(b, zb), y); }
    WELT.stelleAuf(v, g.s, g.m, !g.hin); }
  function auftragLos(i) {
    const d = KURZ[i]; wzu(); $("blatt").hidden = $("ueber").hidden = true; auftragWeg(true); neuAnfang(form, 25); WELT.WEICHE.clear(); gesperrt.clear();
    AUF = { d, i, runde: 0, team: [], fertig: false, dichte, ueber: WELT.ueberraschung, warten: 0, blaetter: [] }; WELT.ueberraschung = false; runden = true; rundeRest = 0; raffer = 1; lauf = 0; sch = 0; WELT.graue(0); verkehrZahl(0, 0, 0); if (sicht === "oben") V.leer();
    const P = d.fz.flatMap(q => (q.von ? [q.von, q.nach || q.von] : [])), mx = P.reduce((s, p) => s + p[0], 0) / P.length, my = P.reduce((s, p) => s + p[1], 0) / P.length; AUF.nah = D.L.filter(e => { const p = e.p, n = p.length >> 2 << 1; return Math.hypot(p[n] - mx, p[n + 1] - my) < 700; });
    { const W = new Set(); brauche((Math.min(...P.map(p => p[0])) - 250) * f, (Math.min(...P.map(p => p[1])) - 250) * f, (Math.max(...P.map(p => p[0])) + 250) * f, (Math.max(...P.map(p => p[1])) + 250) * f, W); AUF.blaetter = [...W]; }
    /* andere eigene Fahrzeuge aus dem Weg: sie parkieren weiter weg */
    const Z = new Set(d.fz.map(q => q.n)); FZ.forEach((v, j) => { if (Z.has(v.name)) return; v.faehrt = false; v.v = 0; v.ziel = null; if (v.w !== "strasse") return; v.parkt = true; const p = punkt(v, v.s); v.i = p.i; if (Math.hypot(p.x / f - mx, p.y / f - my) < 900) { const o = ORTE[7 + (j % 3)]; parkPlatz(v, { x: o.x + 60 * Math.cos(j), y: o.y + 60 * Math.sin(j) }); } });
    d.fz.forEach(q => {
      const v = FZN(q.n), t = { v, q, da: 0, weg: 0 }; AUF.team.push(t); Object.assign(v, { selber: true, parkt: false, faehrt: false, v: 0, rueck: false, eng: null, warum: null, haltBei: null, bei: null, gewartet: 0, in: null, sirene: false });
      if (q.von) { v.K = null; v.ziel = null; const o = q.nach ? { x: q.nach[0], y: q.nach[1], n: q.zu } : null; v.ort = { x: q.von[0], y: q.von[1] }; t.o = o; if (o) fahreZu(v, o, true); else { const e = naechste(v, ...q.von), w = KERN.weg(R, f, e.e), j = Math.min(w.K.length - 2, stelle(e.e, w, e.s)); Object.assign(v, { K: w.K.slice(j), E: w.E.slice(j), Q: w.Q.slice(j), C: null, i: 0, s: 0, kl: e.e.k }); v.Q[0] = null; messe(v); } v.s = Math.min(v.ende - 1, v.L / 2 + 6); v.i = bei(v, v.s); }
      else { const o = WELT.PLATZ.find(p => p.art === (q.halt ? "halt" : "hafen") && p.name === (q.halt || q.hafen)); const lies = h => { davor(v, o, q.vor, h); const p = punkt(v, v.s); v.i = p.i; return p; }; let p = lies(true); if ((q.nord && p.y / f > o.y) || (q.sued && p.y / f < o.y) || (q.hafen && !v.marken.some(m => m.o === o && v.C[m.i] + 75 > v.s))) p = lies(false); v.haltBei = o; if (q.hafen) fahreZu(v, { x: o.x, y: o.y, n: o.name }); v.faehrt = false; t.halt = o; }
      v.tempo = q.tempo;
      /* jedes Fahrzeug im Auftrag hat eine eigene, gut unterscheidbare Farbe */
      const F = EIGENFARBE[v.name]; if (F) { v.farbe = F[1]; if (raum) raum.vergiss(v); v.bild = Object.assign(new Image(), { src: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(FZBILD[v.typ].replaceAll(F[0], F[1])) }); }
    });
    if (d.eng) { AUF.eng = kanten(d.eng).map(n => { const w = KERN.weg(R, f, D.L[n]), v = { K: w.K, E: w.E, Q: [null, ...w.Q.slice(1)], C: null, i: 0, s: 0 }, P = []; messe(v); for (let s = 0; s < v.ende; s += 20) { const p = punkt(v, s); P.push([p.x, p.y]); } return P; }); }
    alteFracht = WELT.FRACHT.splice(0); (d.fracht || []).forEach(q => { const a = FZN(q.in); WELT.FRACHT.push({ name: q.name, person: q.person, von: a.name, nach: q.zu, zuFz: FZN(q.zu), mit: ["Passagierschiff", "auto", "lieferwagen", "Regio"], A: { x: 0, y: 0 }, Z: { x: 0, y: 0 }, ort: null, in: a, fertig: false, start: (spielzeit * f) / 10.8, frist: q.bis, bis: q.bis }); });
    document.body.classList.add("kurz"); $("team").hidden = false; nun = FZ.indexOf(AUF.team[0].v); groesse(); uebersichtAuf(); AUF.sieht = lageBild(); fertigGebaut = false; zeige();
    sheet(`${i + 1}. ${d.name}`, `<p>${d.text}</p><p><small>${d.tipp}</small></p><div class="fzl">${AUF.team.map(t => `<div class="ziel1"><i style="background:${t.v.farbe}"></i>${t.v.name}<small>${t.q.bis ? `${t.q.zu || "Bahnhof " + t.q.halt}, bis Runde ${t.q.bis}` : t.halt ? (t.q.halt ? "hält am Bahnhof " : "legt an in ") + t.halt.name : "hilft beim Umsteigen"}</small></div>`).join("")}</div>${(d.fracht || []).map(q => `<p>${q.name}: ${q.in} → ${q.zu}, bis Runde ${q.bis}</p>`).join("")}<p><small>Stelle für jedes Fahrzeug das Tempo ein. Auf 0 bleibt es stehen. Die Punkte auf der Strasse zeigen, wo es nach 1, 2, 3 und 4 Runden ist.</small></p><button class="los" data-a="los">Los</button>`, wzu);
  }
  /* Ausschnitt so wählen, dass alle Fahrzeuge und Ziele zu sehen sind */
  function uebersichtAuf() { const P = AUF.team.flatMap(t => { const p = punkt(t.v, t.v.s); t.v.i = p.i; return [...(t.v.w === "bahn" ? [] : [[p.x, p.y]]), ...(t.o ? [[t.o.x * f, t.o.y * f]] : []), ...(t.halt && AUF.d.fracht ? [[t.halt.x * f, t.halt.y * f]] : [])]; }), x0 = Math.min(...P.map(p => p[0])), x1 = Math.max(...P.map(p => p[0])), y0 = Math.min(...P.map(p => p[1])), y1 = Math.max(...P.map(p => p[1])); let s = 2; const ob = $("oben").offsetHeight * dpr; while (s > 0 && ((x1 - x0 + 160) * STUFEN[s] * dpr / 150 > ansicht.w || (y1 - y0 + 160) * STUFEN[s] * dpr / 150 > ansicht.h - unten - ob)) s--; setzStufe(s); folgen = false; cam = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 - ob / 2 / z }; AUF.weit = true; }
  function auftragWeg(still) {
    if (!AUF) return; const a = AUF; AUF = null; lauf = 0; WELT.FRACHT.splice(0, WELT.FRACHT.length, ...alteFracht); WELT.ueberraschung = a.ueber; FZ.forEach(v => { if (raum && v.selber && EIGENFARBE[v.name]) raum.vergiss(v); v.selber = v.rueck = false; }); fertigGebaut = false; document.body.classList.remove("kurz"); $("team").hidden = true; if (still) { dichte = a.dichte; return; } runden = false; neuAnfang(form, 25); setzVerkehr(a.dichte); groesse(); zeige();
  }
  /* Wer ist gerade wem nahe, wer wartet, wer ist da? Ändert sich etwas, hält «Weiter» an */
  function lageBild() {
    const L = AUF.team.filter(t => !t.da), S = []; L.forEach((t, i) => { if (t.v.warum && !RUHIG.test(t.v.warum) && t.v.v < 3) S.push(t.v.name + ":" + t.v.warum); if (t.v.bei) S.push(t.v.name + "=" + t.v.bei.name); if (t.v.faehrt && strassenFz(t.v) && !t.v.ziel && !t.o) S.push(t.v.name + "?"); L.forEach((u, j) => { if (j > i && strassenFz(t.v) === strassenFz(u.v) && abstand(t.v, u.v) < 620 && t.v.W + u.v.W > 40) S.push(t.v.name + "+" + u.v.name); }); });
    AUF.team.forEach(t => { if (WELT.taten(t.v).some(q => /^Umladen/.test(q[0]))) S.push("um" + t.v.name); }); return S;
  }
  function auftragRunde() {
    AUF.runde++; const neu = [];
    AUF.team.forEach(t => {
      const v = t.v; if (t.da) return; if (v.tempo && v.warum && v.v < 1 && !RUHIG.test(v.warum)) AUF.warten++;
      if (v.bei && !v.faehrt && t.gehalten !== v.bei) { t.gehalten = v.bei; v.tempo = 0; if (t.q.bis && v.bei === t.halt) { t.da = AUF.runde; neu.push(v.name); } }
      if (t.o && !v.faehrt && !v.rueck && v.tempo) { const p = lage(v); if (Math.hypot(p.x - t.o.x * f, p.y - t.o.y * f) < 260) { t.da = AUF.runde; v.parkt = true; neu.push(v.name); } else if (!v.ziel) v.tempo = 0; }
      if (!t.o && strassenFz(v) && !v.ziel && !v.faehrt) v.tempo = 0;
    });
    WELT.FRACHT.forEach(o => { if (!o.fertig && o.in === o.zuFz) { o.fertig = true; o.da = AUF.runde; neu.push(o.name); } });
    const jetzt = lageBild(), anders = jetzt.some(s => !AUF.sieht.includes(s)); AUF.sieht = jetzt; if (neu.length) melde(neu.join(" und ") + (neu.length > 1 ? " sind da." : " ist da."));
    if (AUF.team.every(t => !t.q.bis || t.da) && WELT.FRACHT.every(o => o.fertig)) { lauf = 0; return ende(); }
    if (teamVon(akt())?.da) { const t = AUF.team.find(t => !t.da); if (t) { nun = FZ.indexOf(t.v); if (raum) raum.setze(sicht, nun); } }
    if (anders || neu.length || !AUF.team.some(t => !t.da && t.v.tempo)) lauf = 0; if (lauf > 0 && --lauf > 0) setTimeout(() => AUF && lauf > 0 && runde(), 0);
  }
  function ende() {
    AUF.fertig = true; $("meld").hidden = true; const d = AUF.d, Z = [...AUF.team.filter(t => t.q.bis).map(t => [t.v.name, t.da, t.q.bis]), ...WELT.FRACHT.map(o => [o.name, o.da, o.bis])], spaet = Z.filter(q => q[1] > q[2]).length, n = spaet ? 1 : AUF.warten <= 2 ? 3 : 2;
    sheet("Geschafft!", `<p class="sterne" aria-label="${n} von 3 Sternen">${"★".repeat(n)}${"☆".repeat(3 - n)}</p><table>${Z.map(q => `<tr><td>${q[0]}</td><td>Runde ${q[1]}${q[1] > q[2] ? `, ${q[1] - q[2]} zu spät` : ", pünktlich"}</td></tr>`).join("")}<tr><td>Unterwegs aufgehalten</td><td>${AUF.warten} ${AUF.warten === 1 ? "Runde" : "Runden"}</td></tr></table><p><small>★ alle sind da, ★★ alle pünktlich, ★★★ pünktlich und höchstens 2 Runden aufgehalten. Wer selber auf Halt stellt, wird nicht aufgehalten.</small></p><button class="los" data-a="n">Nochmals</button>${KURZ[AUF.i + 1] ? `<button data-a="w">Nächster Auftrag: ${KURZ[AUF.i + 1].name}</button>` : ""}<button data-a="a">Alle Aufträge</button><button data-a="f">Frei fahren</button>`, a => { const i = AUF.i; a === "n" ? auftragLos(i) : a === "w" ? auftragLos(i + 1) : a === "f" ? (wzu(), auftragWeg()) : kurzListe(); });
  }
  function kurzListe() { sheet("Kurze Aufträge", `<p>Zusammen an einem Gerät. Ihr steuert alle Fahrzeuge selbst, Runde für Runde.</p>` + KURZ.map((d, i) => `<button class="auf" data-a="${i}"><b>${i + 1}. ${d.name}</b><span>${d.welt}</span><small>${d.fz.length} Fahrzeuge, etwa ${d.gut} Runden</small></button>`).join("") + (AUF ? `<button class="auf" data-a="f"><b>Frei fahren</b><small>Auftrag beenden</small></button>` : `<button class="auf" data-a="l"><b>Lange Aufträge</b><small>Pakete, Leute und Waren quer durch die ganze Karte</small></button>`), a => { if (a === "f") { wzu(); auftragWeg(); } else if (a === "l") langeListe(); else auftragLos(+a); }); }
  /* Knöpfe im Auftrag: anderer Weg, rückwärts, zum Ziel */
  function auftragTaten(v) {
    const t = teamVon(v), L = WELT.taten(v).filter(q => /^(Umladen|Überholen|Blaulicht)/.test(q[0])); if (!t || t.da) return []; if (!strassenFz(v)) return L; if (t.o && v.ziel !== t.o) L.push(["Zum Ziel", () => fahreZu(v, t.o)]);
    if (t.o && AUF.d.umweg) L.push(["Anderer Weg", () => andererWeg(t)]); L.push([v.rueck ? "Vorwärts" : "Rückwärts", () => { v.rueck = !v.rueck; if (v.rueck) { t.vorher = v.tempo; v.tempo = 2; } else v.tempo = t.vorher || 3; }]);
    if (AUF.d.fracht) ["Hafen", "Bahnhof"].forEach((n, i) => L.push([`Zum ${n}`, () => { if (!v.tempo) v.tempo = 5; fahreZu(v, i ? { x: 6108, y: 3911, n: "Bahnhof Thun" } : { x: 6212, y: 4010, n: "Hafen Thun" }); }])); return L.slice(0, 4);
  }
  function andererWeg(t) { const v = t.v, war = v.K.slice(v.i).join(), A = [[], AUF.d.umweg, AUF.d.umweg2].filter(Boolean); for (let n = 1; n <= A.length; n++) { const w = (t.weg + n) % A.length; kanten(A[w]).forEach(e => gesperrt.add(e)); const ok = fahreZu(v, t.o); gesperrt.clear(); if (!ok) return; if (v.K.slice(v.i).join() !== war) { t.weg = w; v.faehrt = false; const len = Math.round((v.ende - v.s) / 150); return melde(`Neuer Weg: noch ${len} ${form ? "Waben" : "Kacheln"}.`); } } melde("Von hier gibt es keinen anderen Weg."); }
  /* Rückwärts in der eigenen Spur, bis jemand hinter dem Fahrzeug steht */
  function rueckwaerts(v, dt) { let d = (Math.min(2, v.tempo) * 10 * f * dt) / 3.6; const a = V.hinten(v); v.warum = null; if (a) { d = 0; v.warum = `Hinter dir ist ${a.name || "jemand"}`; } if (v.s - d < v.L / 2 + 1) { d = Math.max(0, v.s - v.L / 2 - 1); if (d < 0.01) v.warum = "Weiter zurück geht es nicht"; } v.v = d / dt / f * 3.6; v.s -= d; v.i = bei(v, v.s); v.eng = null; }
  /* Wo ist das Fahrzeug nach 1 bis n Runden, wenn nichts dazwischenkommt? */
  function punkte(v, n) { const i0 = v.i, A = []; let s = v.s, r = 10.8 / f; if (v.rueck) { for (let q = 1; q <= n; q++) A.push(Math.max(v.L / 2 + 1, v.s - q * 30 * Math.min(2, v.tempo))); return A; } for (let q = 0; A.length < n && q < 400; q++) { v.i = Math.min(v.K.length - 1, bei(v, s)); const t = kachel(v.K[v.i]), W = arme(t, v.E[v.i]); if (!t) break; let k = 9; W && W.forEach(w => w && erlaubt(v, klasse(w)) && (k = Math.min(k, klasse(w)))); const km = Math.min(v.max, KERN.TEMPO[k === 9 ? 2 : k] + (v.sirene ? 30 : 0), v.tempo * 10); if (!km) break; const c = v.i + 1 < v.C.length ? v.C[v.i + 1] + 0.01 : v.ende, z = (c - s) / ((km / 3.6) * f); if (z >= r) { s += r * (km / 3.6) * f; r = 10.8 / f; A.push(s); } else { r -= z; s = c; if (s >= v.ende - 0.02) { A.push(v.ende - 0.02); break; } } } v.i = i0; return A; }
  function maleAuftrag(c) {
    if (AUF.eng) { c.save(); c.lineJoin = "round"; c.lineCap = "butt"; c.strokeStyle = "#ffb52e66"; c.lineWidth = 46; AUF.eng.forEach(P => { c.beginPath(); P.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }); c.restore(); }
    const h = (9 * dpr) / z, a = akt(); c.textAlign = "center"; c.textBaseline = "middle"; c.font = `${h * 1.5}px "Patrick Hand",sans-serif`;
    AUF.team.forEach(t => { if (!t.o || t.da) return; const x = t.o.x * f, y = t.o.y * f; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h * 3.4); c.lineWidth = h / 4; c.strokeStyle = INK; c.stroke(); c.beginPath(); c.moveTo(x, y - h * 3.4); c.lineTo(x + h * 2.4, y - h * 2.6); c.lineTo(x, y - h * 1.8); c.closePath(); c.fillStyle = t.v.farbe; c.fill(); c.lineWidth = h / 6; c.stroke(); });
    [...AUF.team].sort((p, q) => (p.v === a) - (q.v === a)).forEach(t => { const v = t.v; if (t.da || !strassenFz(v) || !v.K || rundeRest > 0) return; const i = v.i; punkte(v, 4).forEach((s, n) => { const p = punkt(v, Math.min(v.ende - 0.01, s)), w = spur(v), x = p.x - p.ty * w, y = p.y + p.tx * w, r = v === a ? h * 0.95 : h * 0.72; c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = v === a ? "#fff" : v.farbe; c.fill(); c.lineWidth = r * 0.28; c.strokeStyle = v === a ? v.farbe : "#fff"; c.stroke(); c.fillStyle = INK; c.font = `${r * 1.5}px "Patrick Hand",sans-serif`; c.fillText(n + 1, x, y + r * 0.06); }); v.i = i; });
  }
  function zeigeTeam() {
    const h = AUF.team.map(t => { const v = t.v; return `<button data-f="${FZ.indexOf(v)}" class="${v === akt() ? "an" : ""}"${t.da ? " disabled" : ""}><span><i style="background:${v.farbe}"></i>${v.name}</span><small>${t.da ? "✓ da" : v.rueck ? "rückwärts" : v.tempo ? v.tempo * WELT.je(v) + " km/h" : "Halt"}</small></button>`; }).join(""); if (h !== AUF.html) { AUF.html = h; $("team").innerHTML = h; $("team").style.gridTemplateColumns = `repeat(${AUF.team.length},1fr)`; }
  }
  $("team").onclick = e => { const b = e.target.closest("[data-f]"); if (!b || b.disabled) return; const w = AUF.weit && sicht === "oben", c = cam; waehle(+b.dataset.f); if (w) { folgen = false; cam = c; } zeige(); };
  $("weiterk").onclick = () => { if (rundeRest > 0) return void (lauf = 0); lauf = 8; runde(); };
  $("aufmenu").onclick = () => kurzListe();
