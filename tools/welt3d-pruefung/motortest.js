/* Prüft Zug, Schiff und Flug im gebauten Spiel: spielt mit «Lösung zeigen» jedes Level durch (eigene Uhr, darum schnell) und misst
   im 3D-Rahmen Sprünge, seitliches Rutschen, ruckartiges Drehen und Fehler. In der Seite laden, dann: motorreihe([Level…]) */
(() => {
  const echt = performance.now.bind(performance), st0 = window.setTimeout.bind(window), ct0 = window.clearTimeout.bind(window), warte = ms => new Promise(r => st0(r, ms));
  let uhr = null, plan = [], nr = 5e6;
  performance.now = () => (uhr == null ? echt() : uhr);
  window.setTimeout = (f, ms = 0, ...a) => { if (uhr == null) return st0(f, ms, ...a); plan.push({ n: ++nr, t: uhr + ms, f, a }); return nr; };
  window.clearTimeout = n => { if (n > 5e6) plan = plan.filter(q => q.n !== n); else ct0(n); };
  const vor = ms => { const bis = uhr + ms; for (let k = 0; k < 500; k++) { const q = plan.filter(p => p.t <= bis).sort((a, b) => a.t - b.t || a.n - b.n)[0]; if (!q) break; plan.splice(plan.indexOf(q), 1); uhr = Math.max(uhr, q.t); q.f(...q.a); } uhr = bis; };
  const dreh = a => Math.atan2(Math.sin(a), Math.cos(a));
  window.motortest = async (lv, bilder = 1) => {
    const X = window.__av3d.quelle(), o = { lv, runden: 0, n: 0, spr: 0, seit: 0, dreh: 0, nan: 0, sitz: 0, crash: 0, bsp: [], fehler: [] }, alt = console.error; console.error = (...a) => o.fehler.push(a.map(String).join(" ").slice(0, 220));
    try {
      if (X.lvl !== lv) { const f0 = document.querySelector("#ckView iframe"), kn = [...document.querySelectorAll("button")].find(x => /Hauptkarten/.test(x.textContent)); if (!document.querySelector(".lccard")) { kn.click(); await warte(200); } const k = document.querySelector(`.lccard[data-i="${lv}"]`); if (!k) throw Error("Level fehlt " + lv); k.click(); await warte(200); if (X.lvl !== lv) { const go = [...document.querySelectorAll(".lcprev button")].find(b => /spiel|los|öffn/i.test(b.textContent)); if (go) go.click(); await warte(200); } if (X.lvl !== lv) throw Error("Level nicht geladen: " + X.lvl); const t = echt(); while (document.querySelector("#ckView iframe") === f0 && echt() - t < 3000) await warte(50); }
      let r, w; for (const t = echt(); ; ) { const f = document.querySelector("#ckView iframe"); w = f && f.contentWindow; r = w && w.__av3dRahmen; if (r && w.AV.WELTEN.einbau.titel === X.L.name) break; if (!document.getElementById("w3Zettel")) throw Error("3D-Welt abgebrochen"); if (echt() - t > 20000) throw Error("Rahmen nicht fertig"); await warte(80); }
      o.name = X.L.name; o.fz = X.fz().length; w.addEventListener("error", e => o.fehler.push(e.message)); r.ruhe(true); const G = r.G, l = r.l;
      if (bilder) { r.sicht("welt"); l.zeichne(0.04); o.zeichen = l.R.info.render.calls; o.dreiecke = l.R.info.render.triangles; for (const c of [...document.querySelectorAll("#dchips .dchip")]) { const i = +c.dataset.i; if (i >= o.fz) continue; c.click(); r.sicht("sitz"); l.zeichne(0.04); o.sitz++; } r.sicht("welt"); }
      uhr = echt(); plan = []; const demo = document.getElementById("demo"); if (!demo || demo.hidden) throw Error("keine Lösung"); demo.click(); let letzte = null, rd = X.g.round, still = 0;
      for (let k = 0; k < 9000 && !X.finished; k++) {
        const war = X.anim; vor(33); const L = G.lage(), jetzt = L.s.map((s, i) => (L.da[i] ? s.map(p => [p.x, p.z, p.w, p.y || 0, p.l]) : null)); if (X.g.round !== rd) { rd = X.g.round; still = 0; } else if (++still > 400) { o.fehler.push("steht still"); break; }
        jetzt.forEach((s, i) => { if (!s) return; s.forEach((p, j) => { if (p.some(v => !Number.isFinite(v))) { o.nan++; return; } const q = letzte && letzte[i] && letzte[i][j]; if (!q) return; const dx = p[0] - q[0], dz = p[1] - q[1], d = Math.hypot(dx, dz), a = Math.atan2(dz, dx); if (d > 0.02) o.n++; const quer = Math.abs(-dx * Math.sin(q[2]) + dz * Math.cos(q[2])), dw = Math.abs(dreh(p[2] - q[2])), wer = `R${rd} ${X.fz()[i].id}/${j} d=${d.toFixed(2)} quer=${quer.toFixed(2)} w=${dw.toFixed(2)}`; void a;
          if (d > 2.2 || Math.abs(p[3] - q[3]) > 1.2) { o.spr++; if (o.bsp.length < 6) o.bsp.push("spr " + wer); } else if (quer > 0.12 + d * 0.45) { o.seit++; if (o.bsp.length < 6) o.bsp.push("seit " + wer); } else if (dw > 0.22) { o.dreh++; if (o.bsp.length < 6) o.bsp.push("dreh " + wer); } }); });
        letzte = jetzt; void war; if (bilder && k % 60 === 0) l.zeichne(0.04); if (k % 200 === 0) await warte(0);
      }
      o.runden = X.g.round; o.da = X.g.S.filter(s => s.done).length; o.fertig = X.finished;
    } catch (e) { o.abbruch = String(e.message || e); } finally { console.error = alt; uhr = null; plan.forEach(q => st0(q.f, 0, ...q.a)); plan = []; } return o; };
  window.__E = []; window.kurz = e => [e.lv, e.name, "fz" + e.fz, "R" + e.runden, "da" + e.da, e.fertig ? "fertig" : "offen", "n" + e.n, "spr" + e.spr, "seit" + e.seit, "dreh" + e.dreh, "nan" + e.nan, "sitz" + e.sitz, "z" + e.zeichen, "d" + e.dreiecke, e.sek + "s", e.abbruch || "", e.fehler.slice(0, 2).join("|"), e.bsp.slice(0, 4).join(" ; ")].join(" ");
  window.motorreihe = async (liste, bilder = 1) => { window.__fertig = 0; for (const i of liste) { const t = Date.now(), r = await window.motortest(i, bilder); r.sek = Math.round((Date.now() - t) / 1000); window.__E.push(r); } window.__fertig = 1; };
})();
