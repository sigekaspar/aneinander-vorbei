/* Zeigt einen der Orte aus orte.js (Bahnhof, Schleuse, Flugplatz), wenn «platz=…» in der Adresse steht: Kamera, Knöpfe, Licht, Zeichnen */
(function () {
  const T = THREE, { klemm } = AV, PI = Math.PI;
  /* Knopfgruppe oben: von Ort zu Ort */
  AV.ortwahl = (jetzt, Z0) => {
    /* Orte und Spielformen in zwei Gruppen */
    [["Ort", [["", "Dorf"], ...Object.keys(AV.PLAETZE).filter(k => !AV.PLAETZE[k].form).map(k => [k, AV.PLAETZE[k].name])]], ["Spielform", Object.keys(AV.PLAETZE).filter(k => AV.PLAETZE[k].form && !AV.PLAETZE[k].welt).map(k => [k, AV.PLAETZE[k].name])]].filter(x => x[1].length).reverse().forEach(([titel, liste]) => {
    const g = document.createElement("div"); g.className = "wahl"; g.setAttribute("role", "group"); g.setAttribute("aria-label", titel);
    liste.forEach(([k, t]) => { const b = document.createElement("button"), an = (jetzt || "") === k; b.textContent = t; b.classList.toggle("an", an); b.setAttribute("aria-pressed", an); b.onclick = () => { if (an) return; const q = new URLSearchParams(AVADR.suche); ["platz", "ort", "schau"].forEach(x => q.delete(x)); if (k) q.set("platz", k); q.set("modus", AV.modus); q.set("zeit", (Z0.zielZeit === null ? Z0.zeit : Z0.zielZeit % 24).toFixed(1)); q.set("wetter", Z0.zielRegen ? "regen" : "sonne"); AVADR.gehe(q); }; g.appendChild(b); });
    document.getElementById("oben").prepend(g); });
    /* Die grossen Levels: jede Welt in jeder Spielform, als eine Auswahlliste */
    const L = Object.keys(AV.PLAETZE).filter(k => AV.PLAETZE[k].welt); if (!L.length) return; const s = document.createElement("select"); s.className = "grosswahl"; s.setAttribute("aria-label", "Grosse Levels"); s.append(new Option("Grosse Levels …", "")); const gr = {}; ["Alles", "Strasse", "Bahn", "Schiff", "Flug"].forEach(n => { gr[n] = document.createElement("optgroup"); gr[n].label = n === "Alles" ? "Alles zusammen" : n; s.append(gr[n]); }); const spiel = Object.keys(AV.PLAETZE).find(k => AV.PLAETZE[k].spiel && !AV.PLAETZE[k].welt); if (spiel) gr.Strasse.append(new Option("Strasse · Kachel", spiel)); L.forEach(k => gr[AV.PLAETZE[k].name.split(" ")[0]].append(new Option(AV.PLAETZE[k].name, k))); s.onchange = () => { if (!s.value) return; const q = new URLSearchParams(AVADR.suche); ["platz", "ort", "schau"].forEach(x => q.delete(x)); q.set("platz", s.value); q.set("modus", AV.modus); AVADR.gehe(q); }; document.getElementById("oben").prepend(s);
  };
  /* Kurze Pause beim Aufbau, damit die Seite dazwischen reagiert */
  AV.luft = () => new Promise(ok => setTimeout(ok, 0));
  AV.platz = async function (name) {
    if (!AV.PLAETZE[name]) name = "bahnhof";
    const Q = new URLSearchParams(AVADR.suche), PL = AV.PLAETZE[name], QU = AV.QU, schoen = QU.q > 1; AV.rand = PL.rand || 94; AV.nord = PL.nord || 46; AV.steil = PL.steil || 0; AV.zStreif = PL.zStreif || 0;
    const R = new T.WebGLRenderer({ antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: Q.has("test") }), dichte = Math.min(devicePixelRatio, QU.dichte);
    R.setPixelRatio(dichte); R.toneMapping = T.NoToneMapping; R.debug.checkShaderErrors = false; /* die Prüfung hält beim ersten Bild alles auf */ document.getElementById("bild").appendChild(R.domElement); document.title = "Aneinander vorbei – " + PL.name;
    const S = new T.Scene(), wet = AV.wetter(R, S), Z0 = wet.Z, tusche = AV.tusche(R), schatten = AV.schatten(R, S), see = AV.wasser();
    S.add(AV.gelaende(), see.m); if (!AV.steil) S.add(see.schaum);
    AV.rauch.length = 0; AV.nahWeg.value = 0; AV.M.glas.opacity = 0.2;
    AV.spaeter = PL.spiel ? [] : null; const O = await PL.bau(); await AV.luft(); S.add(O.w); O.beweg.forEach(g => S.add(g));
    const sitz = AV.sitze(R, S, schoen), cam = new T.PerspectiveCamera(38, 1, 0.12, 2600), ziel = new T.Vector3(), v = new T.Vector3(), K = {}, W = {}; cam.layers.enable(3); S.matrixWorldAutoUpdate = false;
    /* Knöpfe */
    const leiste = document.getElementById("leiste"); let folge = null, ortJetzt = null, sitzt = null, zeit = 0;
    const gehZu = (k, sofort) => { const o = O.ansichten[k] ? O.ansichten[k] : O.ansichten[(k = Object.keys(O.ansichten)[0])]; ortJetzt = k; [...leiste.children].forEach(c => { c.classList.toggle("an", c.dataset.k === k); if (c.dataset.k === k) c.scrollIntoView({ inline: "center", block: "nearest" }); }); if (!o[1]) { /* Führerstand */ folge = null; sitzt = o[2]; sitz.null0(); if (o[3]) zeit += o[3](zeit); Object.assign(W, { a: 0, h: 0.1, d: 30, y: 0 }); Object.assign(K, W); return; } if (sitzt) { sitzt = null; sitz.runter(); cam.fov = 38; AV.M.glas.opacity = 0.2; sofort = true; } folge = o[2] || null; Object.assign(W, { x: 0, z: 0 }, o[1]); if (folge) { const p = folge(); W.x = p[0]; W.z = p[2]; if (p[1] !== undefined) W.y = o[1].y + p[1]; } if (sofort || folge) Object.assign(K, W); };
    Object.keys(O.ansichten).forEach(k => { const b = document.createElement("button"); b.textContent = O.ansichten[k][0]; b.dataset.k = k; b.onclick = () => gehZu(k); leiste.appendChild(b); });
    const wahl = (id, liste, an, tun) => { const g = document.getElementById(id), zeig = k => [...g.children].forEach(c => { c.classList.toggle("an", c.dataset.k === k); c.setAttribute("aria-pressed", c.dataset.k === k); }); liste.forEach(([k, t]) => { const b = document.createElement("button"); b.textContent = t; b.dataset.k = k; b.onclick = () => { zeig(k); tun(k); }; g.appendChild(b); }); zeig(an); };
    const startZeit = Q.has("zeit") ? +Q.get("zeit") : 11, startRegen = Q.get("wetter") === "regen" ? 1 : 0; wet.stelle({ zeit: startZeit, regen: startRegen }, true);
    wahl("zeit", [["tag", "Tag"], ["nacht", "Nacht"], ["lauf", "Zeitraffer"]], startZeit > 6 && startZeit < 18 ? "tag" : "nacht", k => wet.stelle(k === "lauf" ? { laeuft: true } : { zeit: k === "tag" ? 11 : 22.5 })); wahl("wetter", [["sonne", "Sonne"], ["regen", "Regen"]], startRegen ? "regen" : "sonne", k => wet.stelle({ regen: k === "regen" ? 1 : 0 }));
    if (!PL.spiel) wahl("modus", Object.keys(AV.MODI).map(k => [k, AV.MODI[k].name]), AV.modus, k => { const q = new URLSearchParams(AVADR.suche); q.set("modus", k); q.set("zeit", (Z0.zielZeit === null ? Z0.zeit : Z0.zielZeit % 24).toFixed(1)); q.set("wetter", Z0.zielRegen ? "regen" : "sonne"); q.set("ort", ortJetzt); AVADR.gehe(q); });
    if (!PL.spiel) { AV.ortwahl(name, Z0); AV.farbwahl(); } let lauf = true; const pb = document.getElementById("pause"); pb.onclick = () => { lauf = !lauf; pb.textContent = lauf ? "Pause" : "Weiter"; };
    /* Finger und Maus */
    const Z = new Map(), el = R.domElement; let abst = 0, tippT = 0, tippX = 0, tippY = 0; const schieben = (dx, dy) => { folge = null; const s = (K.d / innerHeight) * 0.75, c = Math.cos(K.a), n = Math.sin(K.a); W.x = klemm(W.x - (dx * c + dy * n * 1.3) * s, -(PL.xm || 130), PL.xm || 130); W.z = klemm(W.z - (-dx * n + dy * c * 1.3) * s, ...(PL.z || [-64, 80])); };
    el.addEventListener("pointerdown", e => { tippT = e.timeStamp; tippX = e.clientX; tippY = e.clientY; if (O.flug) return; el.setPointerCapture(e.pointerId); Z.set(e.pointerId, [e.clientX, e.clientY, e.button, e.shiftKey]); }); const weg = e => { if (e.type === "pointerup" && O.tipp && Z.size === 1 && e.timeStamp - tippT < 400 && Math.hypot(e.clientX - tippX, e.clientY - tippY) < 9) O.tipp(e.clientX, e.clientY); Z.delete(e.pointerId); abst = 0; }; el.addEventListener("pointerup", weg); el.addEventListener("pointercancel", weg);
    el.addEventListener("pointermove", e => { const p = Z.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; if (sitzt) return sitz.blicke(dx); if (Z.size === 2) { const [a, b] = [...Z.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (abst) W.d = klemm((W.d * abst) / d, 2.2, PL.dmax || 170); abst = d; schieben(dx / 2, dy / 2); } else if (p[2] === 2 || p[3]) schieben(dx, dy); else { W.a -= dx * 0.006; W.h = klemm(W.h + dy * 0.005, -0.1, 1.45); } });
    el.addEventListener("wheel", e => { e.preventDefault(); W.d = klemm(W.d * Math.exp(e.deltaY * 0.0011), 2.2, PL.dmax || 170); }, { passive: false }); el.addEventListener("contextmenu", e => e.preventDefault());
    const groesse = () => { R.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }; addEventListener("resize", groesse); groesse();
    await AV.luft();
    /* Ruhendes bündeln, Schattenebenen, Kleinteile */
    const bewegt = new Set(O.beweg); O.w.traverse(o => o.userData.bewegt && bewegt.add(o)); AV.buendeln(O.w, bewegt, schoen ? 32 : 70);
    { const geh = (o, dyn) => { dyn = dyn || bewegt.has(o); if (o.isMesh && o.castShadow) o.layers.enable(dyn ? 2 : 1); if (o.isLOD && o.levels[0].object.isSkinnedMesh) o.layers.enable(2); o.children.forEach(c => geh(c, dyn)); }; geh(S, false); }
    { const halt = o => { if (bewegt.has(o)) return; o.updateMatrix(); o.matrixAutoUpdate = false; o.children.forEach(halt); }; halt(O.w); }
    S.updateMatrixWorld(true); const klein = []; S.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.material.type === "ShaderMaterial") return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const r = o.geometry.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis(); if (r < 0.75) klein.push([o, r, o.geometry.boundingSphere.center]); });
    let kT = 0; const gras = []; if (PL.zStreif) S.traverse(o => { if (o.isInstancedMesh && o.material === AV.M.halm) gras.push(o); }); const kleinteile = () => { gras.forEach(o => (o.visible = v.copy(o.boundingSphere.center).distanceTo(cam.position) - o.boundingSphere.radius < (schoen ? 110 : 60))); const f = innerHeight / 2 / Math.tan((cam.fov * PI) / 360) / (schoen ? 1.3 : 2); for (let i = kT++ % 4; i < klein.length; i += 4) { const [o, r, m] = klein[i]; if (r * f > v.copy(m).applyMatrix4(o.matrixWorld).distanceTo(cam.position)) o.layers.enable(0); else o.layers.disable(0); } };
    let sB = 0; const abstand = o => { const u = o.userData; if (u.sB !== sB) { u.sB = sB; const b = o.isInstancedMesh ? o.boundingSphere : o.geometry.boundingSphere; if (!b || b.radius > 400) u.sA = 1e6; else { v.copy(b.center).applyMatrix4(o.matrixWorld); u.sA = Math.max(0, v.distanceTo(cam.position) - b.radius * 0.6); } } return u.sA; }, fach = o => Math.floor(Math.log2(abstand(o) + 3) * AV.sparen.fach) * 64 + AV.sparen.rang(o);
    R.setOpaqueSort((a, b) => a.renderOrder - b.renderOrder || (S.overrideMaterial ? AV.sparen.art(a.object) - AV.sparen.art(b.object) || a.id - b.id : fach(a.object) - fach(b.object) || a.material.id - b.material.id || a.id - b.id));
    S.traverse(o => { if (o.isMesh && o.material === AV.M.krone) o.material = AV.M.kroneFest; }); if (!schoen) { AV.sparen.punkt = 3.2; AV.sparen.klein = 4; } AV.sparen.merke(S, bewegt); if (Q.has("test")) AV.sparen.tick(1e9);

    const kamera = dt => {
      if (O.flug) return O.flug(cam, K, W, ziel, dt);
      if (sitzt) { sitz.setze(sitzt()); AV.M.glas.opacity = 0.05; const p = sitz.kamera(cam, lauf ? dt : 0, zeit); K.x = W.x = p.x; K.z = W.z = p.z; K.y = W.y = Math.max(0, p.y - 2); ziel.set(p.x, K.y, p.z); return; }
      const g = 1 - Math.exp(-dt * 5); if (folge) { const p = folge(); W.x = K.x = p[0]; W.z = K.z = p[2]; if (p[1] !== undefined) W.y = K.y = O.ansichten[ortJetzt][1].y + p[1]; } ["a", "h", "d", "x", "y", "z"].forEach(k => (K[k] += (W[k] - K[k]) * g));
      ziel.set(K.x, K.y, K.z); const D = K.d * (innerWidth < innerHeight && K.d > 5 ? 1.45 : 1); cam.position.set(K.x + Math.sin(K.a) * Math.cos(K.h) * D, K.y + Math.sin(K.h) * D, K.z + Math.cos(K.a) * Math.cos(K.h) * D); cam.position.y = Math.max(cam.position.y, (O.boden ? O.boden(cam.position.x, cam.position.z) : AV.hoehe(cam.position.x, cam.position.z)) + 0.6, 0.1); cam.lookAt(ziel); cam.near = klemm(K.d * 0.03, 0.15, 1.5); cam.updateProjectionMatrix();
    };
    let uhr = 0, alt = performance.now(), n = 0, sek = alt, stufe = 1, gut = 0, warte = 3; const info = document.getElementById("info"), lampen = [];
    const zeichne = dt => {
      if (lauf) { zeit += dt; uhr += dt; let r = dt; while (r > 1e-6) { const s = Math.min(r, 0.05); O.ticks.forEach(f => f(s, zeit - r + s, Z0)); r -= s; } see.tick(zeit); }
      kamera(dt); lampen.length = 0; O.lampen.forEach(f => f(lampen, uhr)); wet.tick(dt, uhr, cam, ziel, lampen, sitzt && sitz.frei()); if (O.nebel !== undefined) AV.U.uNebel.value *= O.nebel; wet.sonne.position.copy(wet.licht); S.updateMatrixWorld(); sB++; kleinteile(); schatten.male(ziel, klemm(K.d * 1.15, 9, 95), wet.licht); if (sitzt) sitz.male(); tusche.male(S, cam, O.beweg); if (O.beschrifte) O.beschrifte(cam);
    };
    const anpassen = fps => { if (fps < 4) return; gut = fps > 52 ? gut + 1 : 0; const neu = fps < (schoen ? 26 : 38) ? Math.max(0.7, stufe * 0.9) : gut > warte ? Math.min(1, stufe * 1.1) : stufe; if (Math.abs(neu - stufe) > 0.02) { if (neu < stufe) warte = Math.min(60, warte * 2); gut = 0;  stufe = neu; R.setPixelRatio(dichte * stufe); } };
    let steht = false; const bild = t => { if (O.ruht) { steht = true; return; } if (t - alt < 9.5) return requestAnimationFrame(bild); const dt = Math.min(0.1, (t - alt) / 1000); alt = t; zeichne(dt); AV.sparen.tick(4); n++; if (t - sek > 1000) { info.textContent = Math.round((n * 1000) / (t - sek)) + " Bilder/s · " + Math.round(AV.zahl.d / 1000) + "k Dreiecke · " + AV.zahl.c + " Zeichenaufrufe"; anpassen((n * 1000) / (t - sek)); n = 0; sek = t; } requestAnimationFrame(bild); };
    /* Das erste Bild in Teilen zeichnen: So kommen Formen und Farben nach und nach auf die Grafikkarte statt alle auf einmal */
    const aufwaermen = async () => {
      const N = 10, l = [], nr = new Map(); S.traverse(o => { if (!o.isMesh || !o.visible) return; if (!nr.has(o.material)) nr.set(o.material, nr.size); l.push(o); });
      l.sort((a, b) => nr.get(a.material) - nr.get(b.material)); const art = Math.ceil(l.length / N);
      for (let k = -1; k < N; k++) { /* −1: nur Papier und Tusche */ await new Promise(ok => requestAnimationFrame(ok)); const aus = l.filter((o, i) => Math.floor(i / art) !== k && o.visible); aus.forEach(o => (o.visible = false)); try { zeichne(0); } finally { aus.forEach(o => (o.visible = true)); } }
      await new Promise(ok => requestAnimationFrame(ok)); zeichne(0);
    };
    gehZu(Q.get("ort"), true); window.AVtest = { wet, gehZu, zeichne, K, W, R, S, cam, O, vor: s => { for (let i = 0; i < s * 20; i++) { zeit += 0.05; O.ticks.forEach(f => f(0.05, zeit, Z0)); } }, zeit: () => zeit };
    document.getElementById("laden")?.remove(); const lauft = { R, S, cam, K, W, O, wet, ziel, zeichne, aufwaermen, gehZu, sitzt: () => !!sitzt, loslassen: () => { folge = null; }, weiter: () => { if (!steht || Q.has("test")) return; steht = false; requestAnimationFrame(t => { alt = sek = t; n = 0; bild(t); }); } }; if (!Q.has("test")) requestAnimationFrame(t => { alt = sek = t; bild(t); }); else zeichne(0.04); window.__fertig = true; return lauft;
  };
})();
