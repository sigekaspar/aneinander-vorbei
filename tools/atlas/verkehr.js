/* Regeln auf dem Atlas: wer muss wann warten. Gilt für die eigenen Fahrzeuge und für den grauen Verkehr gleich.
   Masse und Regeln wie in der Kachelwelt (src/engine/welt.js): Breiten in mm, zwei Fahrzeuge brauchen Breite + Breite + 2,
   Rechtsvortritt, Hauptstrasse, «Kein Vortritt», Stopp, Ampel, Fussgängerstreifen, Bahnschranke, Engstelle.
   grenze(v) sagt, wie weit ein Fahrzeug jetzt fahren darf und warum nicht weiter. K = Zugriff auf die Karte (siehe seite.js). */
function VERKEHR(K) {
  const ENG = 2, LUFT = 9, SCHAU = 230, WARTEN = 40;
  let uhr = 0, alle = [], leute = [], zuege = [];
  const belegt = new Map(), naht = new Map(), zu = new Map(), sperre = new Map(), dienst = new Map(), anlage = new Map(), rang = new Map(), konf = new Map();
  let engste = [];
  const key = (k, e) => k * 3 + e + 1;
  const breite = (k, e) => { const t = K.kachel(k), A = t && (t["s" + e] || t.s0 || t.s1); if (!A) return 99; let b = 0; for (const w of A) if (w) b = Math.max(b, KERN.BREITE[(w & 15) - 1] || 0); const F = e === 0 && anlage.get(k); return (b < 20 ? 30 : b) + (F && F.bucht ? 30 : 0); };
  const arme = (k, e) => { const t = K.kachel(k), A = t && t["s" + e]; return A ? A.reduce((n, w) => n + (w && (w & 15) < 7 ? 1 : 0), 0) : 0; };
  const kreuzung = (k, e) => arme(k, e) > 2;
  const gleis = (k, e) => { const t = K.kachel(k); return !!(t && t["g" + e]); };

  /* ---------- wer steht wo ---------- */
  function belege(fahrzeuge, personen, z) {
    alle = fahrzeuge; leute = personen; zuege = z; belegt.clear(); naht.clear(); engste.length = 0;
    for (const v of alle) {
      if (!v.K) continue; v.form = null; const vorn = v.s + v.L / 2, hinten = v.s - v.L / 2; let i = v.i; while (i > 0 && v.C[i] > hinten) i--;
      for (; i < v.K.length && v.C[i] < vorn; i++) { const q = key(v.K[i], v.E[i]), L = belegt.get(q); L ? L.push(v, i) : belegt.set(q, [v, i]); if (kreuzung(v.K[i], v.E[i])) an(q, v, i, v.C[i] - vorn); }
      for (let n = 0; i < v.K.length && n < 3 && v.C[i] - vorn < 260; i++, n++) if (kreuzung(v.K[i], v.E[i])) an(key(v.K[i], v.E[i]), v, i, v.C[i] - vorn);
      if (v.eng) { if (v.i > v.engBis || !v.K[v.engBis]) v.eng = null; else engste.push(v); }
    }
    for (const p of leute) if (p.K) { const q = key(p.K[p.i], p.E[p.i]), L = belegt.get(q); L ? L.push(p, p.i) : belegt.set(q, [p, p.i]); }
  }
  const an = (q, v, i, d) => { const L = naht.get(q); L ? L.push([v, i, d]) : naht.set(q, [[v, i, d]]); };

  /* ---------- Wege zweier Fahrzeuge über eine Kreuzung: kommen sie sich zu nahe? ---------- */
  function konflikt(a, b, c, d, rund) {
    const R = K.R; if (a === c) return false; const s = (R.wabe ? 1e5 : 0) + (rund ? 2e5 : 0) + (a + 1) * 1000 + (b + 1) * 100 + (c + 1) * 10 + d + 1; let r = konf.get(s); if (r !== undefined) return r;
    const linie = (x, y) => { const g = x >= 0 ? KERN.kurve(R, x, y, null).g : KERN.kurve(R, y, -1, null).g; return Array.from({ length: 9 }, (_, i) => { const p = g(i / 8), z = x >= 0 ? 1 : -1; return [p[0] - p[3] * 14 * z, p[1] + p[2] * 14 * z]; }); };
    r = false; if (rund) { const n = R.n, z = (x, y) => ((x - y + n) % n) || n; r = a >= 0 && c >= 0 && (d < 0 || z(c, a) < z(c, d)); } else if (a >= 0 || b >= 0) { const P = linie(a, b), Q = c >= 0 || d >= 0 ? linie(c, d) : [[0, 0]]; for (const p of P) for (const q of Q) if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 23) r = true; }
    konf.set(s, r); return r;
  }
  const seiten = (v, i) => [i ? K.R.richtung(v.K[i], v.K[i - 1]) : -1, i + 1 < v.K.length ? K.R.richtung(v.K[i], v.K[i + 1]) : -1];
  /* Rang einer Zufahrt: 0 Hauptstrasse, 1 gewöhnlich, 2 Kein Vortritt, 3 Stopp */
  function zufahrt(k, e, a) {
    const s = key(k, e) * 6 + a; let r = rang.get(s); if (r !== undefined) return r;
    const t = K.kachel(k), A = t && t["s" + e], tafel = K.tafel(k, a); if (!A) return 1;
    const kl = (A[a] & 15) - 1; let best = 9; A.forEach(w => { if (w) best = Math.min(best, (w & 15) - 1); });
    r = K.kreisel(k, e) ? 1 : /* im Kreisel hat Vortritt, wer schon drin ist */ tafel === "stopp" ? 3 : tafel === "kein" ? 2 : best <= 2 && kl > 2 ? 2 : kl >= 4 && best < 4 ? 2 : best <= 2 && kl <= 2 ? 0 : 1;
    if (rang.size > 4000) rang.clear(); rang.set(s, r); return r;
  }
  /* hat o (von c nach d) Vortritt vor v (von a nach b)? */
  function vorrang(k, e, a, b, c, d) {
    const x = zufahrt(k, e, a), y = zufahrt(k, e, c); if (K.kreisel(k, e)) return null; if (x !== y) return y < x ? (x === 3 ? "Stopp" : "Kein Vortritt") : null;
    const R = K.R, A = R.ri[a], C = R.ri[c]; if (!A || !C) return null;
    const kreuz = -A[0] * C[1] + A[1] * C[0], gegen = A[0] * C[0] + A[1] * C[1] < -0.7; /* von rechts: Zufahrt c liegt rechts der Fahrtrichtung −A */
    if (gegen) { const B = R.ri[b], D = R.ri[d]; if (!B) return null; const links = (p, q) => -p[0] * q[1] + p[1] * q[0] < -0.3; return links(A, B) && !(D && links(C, D)) ? "Gegenverkehr beim Linksabbiegen" : null; }
    return kreuz > 0.3 ? "Rechtsvortritt" : null;
  }
  /* ---------- Ampel: jede Strassenachse der Kreuzung ist der Reihe nach grün ---------- */
  function ampel(k, e, a) {
    const n = K.R.n / 2, t = K.kachel(k), A = t && t["s" + e]; if (!A) return "gruen"; const achsen = []; for (let d = 0; d < n; d++) if (A[d] || A[d + n]) achsen.push(d);
    if (dienst.has(k)) { const q = dienst.get(k), d = K.R.ri[a]; return q !== "halt" && (Math.abs(d[1]) > Math.abs(d[0])) === (q === "ns") ? "gruen" : "rot"; } /* Verkehrsdienst winkt */
    const T = 9, P = (uhr + (k % 7)) % (achsen.length * T), i = Math.floor(P / T), r = P - i * T; return achsen[i] !== a % n || r > T - 1.6 ? "rot" : r > T - 3 ? "gelb" : "gruen";
  }

  /* ---------- Wie weit darf v fahren? ---------- */
  function grenze(v) {
    const vorn = v.s + v.L / 2; let frei = 1e9, warum = null, wer = null; const halt = (d, w, o) => { if (d < frei) { frei = d; warum = w; wer = o || null; } };
    const weit = Math.max(SCHAU, v.v * 3);
    for (let j = v.i; j < v.K.length && v.C[j] - vorn < Math.min(weit, frei + 1); j++) {
      const k = v.K[j], e = v.E[j], q = key(k, e), davor = v.C[j] - vorn, noch = davor > -3, L = belegt.get(q), eintritt = noch && j > 0;
      /* Fahrzeuge und Leute auf dieser Kachel */
      if (L) for (let n = 0; n < L.length; n += 2) {
        const o = L[n], oi = L[n + 1]; if (o === v) continue;
        if (o.person) {
          if (o.quert) { const d = v.C[j] + 75 - 24 - vorn; if (d > -8) halt(d, "Leute auf dem Fussgängerstreifen", o); continue; }
          /* sonst: steht oder geht jemand wirklich im Weg? */
          for (let s = Math.max(vorn, v.C[j]); s < Math.min(v.ende, v.C[j] + 150, vorn + 90); s += 15) { const p = K.punkt(v, s), b = breite(k, e) / 4; if (Math.hypot(o.x - p.x + p.ty * b, o.y - p.y - p.tx * b) < 14) { halt(s - vorn - 16, "Jemand geht über die Strasse", o); break; } }
          continue;
        }
        const gleich = (oi + 1 < o.K.length && o.K[oi + 1] === v.K[j + 1]) || (oi > 0 && j > 0 && o.K[oi - 1] === v.K[j - 1]) || (j === v.i && oi === o.i && o.K.length < 2);
        if (o === v.ueber || (v.sirene && o.v < 6 && (o.aus || 0) > 0.4 && breite(k, e) + 30 > v.W + o.W)) continue; /* das Blaulicht fährt an den Wartenden vorbei */
        if (gleich && !(oi > 0 && o.K[oi - 1] === v.K[j + 1])) {
          const os = v.C[j] + (o.s - o.C[oi]); if (os > v.s + 0.5 || (Math.abs(os - v.s) <= 0.5 && o.nr < v.nr)) halt(os - o.L / 2 - vorn - LUFT, o.zeigt || "Fahrzeug voraus", o); continue;
        }
        const gegen = (oi > 0 && o.K[oi - 1] === v.K[j + 1]) || (j > 0 && oi + 1 < o.K.length && o.K[oi + 1] === v.K[j - 1]);
        if (gegen && v.W + o.W + ENG > breite(k, e) && !(v.aus > 0.8 || o.aus > 0.8)) {
          const lang = (j + 1 < v.K.length ? v.C[j + 1] : v.ende) - v.C[j], os = v.C[j] + lang - (o.s - o.C[oi]); if (os > v.s) { const d = os - o.L / 2 - vorn - LUFT; halt(d, "Zu eng zum Kreuzen", o); if (d < 25) v.stirn = o; }
        }
      }
      if (!eintritt) continue;
      const sp = sperre.get(k); if (sp && K.zeit() > sp.ab && !(v.sirene && sp.blau)) halt(davor - (sp.blau && v.blau ? 6 : 14), sp.name);
      if (K.klapp(k) && davor > -1) halt(davor - 6, "Die Klappbrücke ist offen");
      /* Bahnübergang */
      if (gleis(k, e) && !gleis(v.K[j - 1], v.E[j - 1])) { const s = zu.get(k); if (s) halt(davor - 6, "Die Schranke ist zu"); }
      /* Fussgängerstreifen: Leute, die warten, haben Vortritt */
      const F = anlage.get(k); if (F && F.streifen && F.wartet && davor > -40) { const d = v.C[j] + 75 - 24 - vorn; if (d > 0) halt(d, "Leute wollen über die Strasse"); }
      /* Engstelle: Kommt auf dem engen Stück schon jemand entgegen, wartet man davor */
      const b = breite(k, e); if (davor < WARTEN + v.v && b < v.W + 23 && (breite(v.K[j - 1], v.E[j - 1]) > b || kreuzung(v.K[j - 1], v.E[j - 1])) && !(v.eng && v.eng.has(k))) {
        const S = new Set(); let bis = j, sperrt = null;
        for (let n = j; n < v.K.length && n < j + 34; n++) { if (n > j && (breite(v.K[n], v.E[n]) > b || kreuzung(v.K[n], v.E[n]))) break; S.add(v.K[n]); bis = n; const Q = belegt.get(key(v.K[n], v.E[n])); if (Q) for (let i = 0; i < Q.length; i += 2) { const o = Q[i], oi = Q[i + 1]; if (o === v || o.person || o.v < 0.01 && !o.faehrt) continue; if (v.W + o.W + ENG > b && ((oi > 0 && o.K[oi - 1] === v.K[n + 1]) || (oi + 1 < o.K.length && o.K[oi + 1] === v.K[n - 1]))) sperrt = v.selber && o.selber ? sperrt : o; } }
        if (!sperrt) for (const o of engste) if (o !== v && !(v.selber && o.selber) && v.W + o.W + ENG > b) { for (const x of S) if (o.eng.has(x)) { const p = o.K.indexOf(x, Math.max(0, o.i - 1)), n = v.K.indexOf(x, j); if (p >= 0 && ((p > 0 && o.K[p - 1] === v.K[n + 1]) || (o.K[p + 1] !== undefined && o.K[p + 1] === v.K[n - 1]))) sperrt = o; break; } if (sperrt) break; }
        if (sperrt && (v.wartet2 || 0) < 14) halt(davor - 4, "Engstelle, es kommt jemand entgegen", sperrt); else if (davor < 30) { v.eng = S; v.engBis = bis; engste.push(v); }
      }
      /* Kreuzung */
      if (kreuzung(k, e) && davor < 90) {
        const [a, c] = seiten(v, j), M = (F && F.ampel) || dienst.has(k); if (v.sirene) continue;
        if (M && ampel(k, e, a) === "rot") { halt(davor - 6, dienst.has(k) ? "Der Verkehrsdienst sagt Halt" : "Die Ampel ist rot"); continue; }
        const r = zufahrt(k, e, a); if (r === 3 && !M && v.gehalten !== k) { if (davor < 14 && v.v < 2) v.gehalten = k; else halt(davor - 5, "Stopp"); }
        const N = naht.get(q); let grund = null, wem = null;
        if (N) for (const [o, oi, d] of N) {
          if (o === v || o.parkt) continue; const [oa, ob] = seiten(o, oi); if (oa === a || !konflikt(a, c, oa, ob, K.kreisel(k, e))) continue;
          if (d <= -3) { if (o.s - o.L / 2 < (oi + 1 < o.C.length ? o.C[oi + 1] : o.ende) - 12) { grund = "Die Kreuzung ist besetzt"; wem = o; break; } continue; }
          if (d > 110 || (o.v < 3 && d > 14) || !o.faehrt) continue; if (M) { const g = K.R.ri[a], h = K.R.ri[oa]; if (!g || !h || g[0] * h[0] + g[1] * h[1] > -0.7) continue; }
          const w = vorrang(k, e, a, c, oa, ob); if (w) { grund = w; wem = o; }
        }
        /* Alle warten aufeinander: wer am längsten wartet, fährt zuerst */
        if (grund && grund !== "Die Kreuzung ist besetzt" && (v.wartet2 || 0) > 4 && N.every(([o, , d]) => o === v || d < -3 || o.v > 3 || d > 20 || (o.wartet2 || 0) < v.wartet2 || (o.wartet2 === v.wartet2 && o.nr > v.nr)) && !N.some(([o, , d]) => o !== v && o.v > 8 && d > -3 && d < 60)) grund = null;
        if (grund) halt(davor - 5, grund, wem);
      }
    }
    if (v.inBucht) { const j = v.K.indexOf(v.inBucht, v.i); if (j < 0) v.inBucht = null; else halt(Math.max(0, v.C[j] + 75 - v.s), "Wartet in der Ausweichstelle"); }
    const steht = !wer || wer.v < 6; /* rollt es vorne, darf man nachrücken */
    /* Würde das Fahrzeug beim Warten eine Kreuzung verstellen, wenn seine Nase bei n steht? */
    const verstellt = n => { for (let j = v.i; j < v.K.length && v.C[j] < n; j++) if ((j + 1 < v.C.length ? v.C[j + 1] : v.ende) > n - v.L && kreuzung(v.K[j], v.E[j])) return true; return false; };
    /* Grauer Verkehr bleibt nicht auf einem Zebrastreifen stehen, wenn es anders geht (wie in src/engine/welt.js). Wer schon darauf ist, darf ihn räumen */
    if (v.grau && steht && frei < weit && warum !== "Stopp" && (v.wartet2 || 0) < 9) for (let j = v.i; j < v.K.length && v.C[j] < vorn + frei; j++) {
      const F = anlage.get(v.K[j]); if (!F || !F.streifen || v.E[j]) continue; const d = v.C[j] + 75 - 24 - vorn;
      if (d > 0 && frei > d + 1 && frei - v.L < d + 48 && !verstellt(vorn + d)) { halt(d, "Der Zebrastreifen bleibt frei", wer); break; }
    }
    /* und nie auf den Gleisen */
    if (v.grau && steht && frei < weit && (v.wartet2 || 0) < 12) for (let j = v.i + 1; j < v.K.length && v.C[j] < vorn + frei; j++) {
      if (!gleis(v.K[j], v.E[j])) continue; const a = v.C[j] - vorn; while (j + 1 < v.K.length && gleis(v.K[j + 1], v.E[j + 1])) j++; const z = (j + 1 < v.C.length ? v.C[j + 1] : v.ende) - vorn;
      if (a > 2 && frei > a && frei - v.L < z + 4 && !verstellt(vorn + a - 6)) { halt(a - 6, "Der Bahnübergang bleibt frei", wer); break; }
    }
    /* Zum Schluss die echte Form: Steht vor der eigenen Nase irgendein Fahrzeug, zum Beispiel ein Heck, das noch in die Kreuzung ragt? */
    v.sperrt = null;
    if (frei > 0.5 && v.faehrt) {
      const i = v.i, nah = []; for (let j = Math.max(0, i - 1); j < v.K.length && v.C[j] < vorn + 34; j++) { const L = belegt.get(key(v.K[j], v.E[j])); if (L) for (let n = 0; n < L.length; n += 2) if (L[n] !== v && !L[n].person && !nah.includes(L[n])) nah.push(L[n]); }
      for (const o of nah) {
        if ((o.sperrt === v && v.nr < o.nr) || (v.sirene && (v.wartet2 || 0) > 8 && o.v < 6 && (o.aus || 0) > 0.4)) continue; const q = o.form || (o.form = K.form(o)), W = (v.W + o.W) / 2 - 3;
        for (const s of [4, 14, 24]) { if (vorn + s > v.ende || s - 6 > frei) break; const p = K.nase(v, vorn + s - v.W / 2), jetzt = K.nase(v, vorn - v.W / 2); let hit = false; for (const c of q) { const d = Math.hypot(c[0] - p[0], c[1] - p[1]); if (d < W && d < Math.hypot(c[0] - jetzt[0], c[1] - jetzt[1]) - 0.5) hit = true; } if (hit) { halt(Math.max(0, s - 6), "Kein Platz", o); v.sperrt = o; break; } }
      }
      v.i = i;
    }
    return { frei, warum, wer };
  }

  /* Hat die Kachel i auf dem Weg von v rechts eine Ausweichstelle? */
  const buchtBei = (v, i) => { const F = !v.E[i] && anlage.get(v.K[i]); if (!F || !F.bucht || i < 1 || i + 1 >= v.K.length) return false; const a = K.R.richtung(v.K[i], v.K[i - 1]), b = K.R.richtung(v.K[i], v.K[i + 1]); return (a < b ? 1 : -1) === F.bucht; };
  /* Kommt in den nächsten Kacheln jemand entgegen, der hier nicht am Fahrzeug vorbeikommt? */
  const kommt = v => { for (let j = v.i; j < v.K.length && j < v.i + 5; j++) { const L = belegt.get(key(v.K[j], v.E[j])); if (L) for (let n = 0; n < L.length; n += 2) { const o = L[n], oi = L[n + 1]; if (o !== v && !o.person && v.W + o.W + ENG > breite(v.K[v.i], v.E[v.i]) - 30 && ((oi > 0 && o.K[oi - 1] === v.K[j + 1]) || (j > 0 && oi + 1 < o.K.length && o.K[oi + 1] === v.K[j - 1]))) return true; } } return false; };
  /* ---------- Ausweichen: Stehen zwei Nase an Nase, geht nach kurzer Zeit eines zur Seite ---------- */
  function ausweichen(v, dt) {
    const o = v.stirn; v.stirn = null;
    if (o && v.v < 2 && !(v.selber && o.selber)) { v.nase = (v.nase || 0) + dt; if (v.nase > (v.grau || o.grau ? 1.6 : 3) && !(o.ausSoll > 0) && ((v.grau && !o.grau) || (!!v.grau === !!o.grau && v.nr > o.nr))) { v.ausSoll = 7; v.nase = 0; } } else v.nase = 0;
    if (v.ausSoll > 0) v.ausSoll -= dt; let z = v.ausSoll > 0 ? 1 : v.sirene ? -0.9 : 0;
    /* Ausweichstelle auf der eigenen Seite: ganz hinein, wenn jemand entgegenkommt oder wenn man dort wartet */
    { const B = buchtBei(v, v.i); if (B && (v.v < 3 || !v.faehrt || v.inBucht || kommt(v))) { const u = v.s - v.C[v.i]; if (u > 20 && u < 125) z = 1.7; } }
    /* Überholen: eine Spur nach links, bis man vorbei ist */
    if (v.ueber) { const u = v.ueber; z = -breite(v.K[v.i], v.E[v.i]) / 34; if (!u.K || K.zeit() > v.ueberBis || K.vorbei(v, u)) v.ueber = null; } v.aus = (v.aus || 0) + Math.max(-dt * 1.8, Math.min(dt * 1.6, z - (v.aus || 0)));
  }

  /* Wer steht direkt hinter v? (rückwärts fahren) */
  function hinten(v) { const i = v.i, s = v.s - v.L / 2 + v.W / 2, a = K.nase(v, s), b = K.nase(v, s - 9); v.i = i; return alle.find(o => o !== v && o.K && K.form(o).some(c => { const d = Math.hypot(c[0] - b[0], c[1] - b[1]); return d < (v.W + o.W) / 2 + 2 && d < Math.hypot(c[0] - a[0], c[1] - a[1]) - 0.5; })); }

  /* ---------- Steht oder fährt ein Fahrzeug auf dem Fussgängerstreifen? ---------- */
  const nahe = (o, F) => { for (let u = -1; u <= 1; u += 0.5) { const p = K.punkt(o, Math.max(0, Math.min(o.ende - 0.01, o.s + (u * o.L) / 2))); if (Math.hypot(p.x - F.x, p.y - F.y) < 26) return true; } return false; };

  /* ---------- Züge: Schranken schliessen, vor besetzten Übergängen halten ---------- */
  function schranken(dt) {
    zu.forEach((t, k) => (t - dt <= 0 ? zu.delete(k) : zu.set(k, t - dt)));
    for (const z of zuege) {
      const vorn = z.s + z.L / 2; let i = z.i; while (i > 0 && z.C[i] > z.s - z.L / 2) i--; z.frei = 1e9;
      for (; i < z.K.length && z.C[i] < vorn + 160 + z.v * (z.grau ? 9 : 15); i++) { const t = K.kachel(z.K[i]), e = z.E[i]; if (!t || e < 0 || !t["s" + e]) continue; zu.set(z.K[i], 0.7); const L = belegt.get(key(z.K[i], e)); if (L && z.C[i] > vorn) for (let n = 0; n < L.length; n += 2) if (!L[n].person && (L[n].v < 5 || z.C[i] - vorn < 60 + z.v * 5)) /* wer noch rollt, ist weg, bevor der Zug da ist */ z.frei = Math.min(z.frei, z.C[i] - vorn - 40); }
    }
  }
  return { neu: () => rang.clear(), belege, hinten, buchtBei, grenze, ausweichen, nahe: F => { const L = belegt.get(key(F.k, 0)); return !!L && L.some((o, i) => !(i & 1) && !o.person && o.K && o.C && nahe(o, F)); }, schranken, ampel, zufahrt, sperre, dienst, breite, kreuzung, belegt, zu, anlage, key, tick: dt => (uhr += dt), leer() { sperre.clear(); dienst.clear(); anlage.clear(); rang.clear(); zu.clear(); konf.clear(); } , get uhr() { return uhr; } };
}
