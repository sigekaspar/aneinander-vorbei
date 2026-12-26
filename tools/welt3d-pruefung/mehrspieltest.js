/* Prüft den Mehrspieler in 3D: In zwei Tabs laden (Spielleitung …/leitung und Mitspieler), gleiche Welt.
   Mitspieler: mpBeitreten(), dann mpMessen(runden). Spielleitung: mpLeiten(sicht, runden). Alles nur für das Testfenster. */
(() => {
  const w = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);
  window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 16);
  localStorage.setItem("av-spur-aus", "true");
  const X = () => window.__av3d.quelle(), runde = () => (X().g ? X().g.round : X().round);
  const rahmen = () => { const f = document.querySelector("#ckView iframe"), r = f && f.contentWindow && f.contentWindow.__av3dRahmen; return r || null; };
  const sicht = () => ((document.querySelector("#viewsw [aria-pressed=true]") || {}).dataset || {}).v;
  const tempo = () => { for (const p of document.querySelectorAll('[id^="plus"]')) if (!p.disabled && p.offsetParent !== undefined) p.click(); };
  window.mpBeitreten = async () => { if (!$("joinform").hidden) { $("joinname").value = "Testkind"; document.querySelector("#joinform button").click(); } await w(1500); return $("netslot").innerText.slice(0, 120); };
  window.mpLeiten = async (s, runden) => {
    window.__mp = null; const o = { rolle: "leitung", runden: [], fehler: [] }; const sel = $("na0"); if (sel) { const t = [...sel.options].find(q => /Testkind/.test(q.textContent)); if (t) { sel.value = t.value; sel.dispatchEvent(new Event("change", { bubbles: true })); } else o.fehler.push("kein Mitspieler"); }
    const v = $("netview"); v.value = s; v.dispatchEvent(new Event("change", { bubbles: true })); await w(400); const st = $("netstart"); if (st && /starten|weiter/i.test(st.textContent)) st.click(); await w(3500); o.sicht = sicht();
    for (let k = 0; k < runden; k++) { const r0 = runde(); tempo(); await w(1200); const g = $("go"); o.los = g.textContent.trim() + (g.disabled ? " (gesperrt)" : ""); g.click(); for (let t = 0; t < 50 && (runde() === r0 || X().anim); t++) await w(100); await w(700); o.runden.push(runde()); }
    return (window.__mp = o); };
  window.mpMessen = async sek => {
    window.__mp = null; const o = { rolle: "mitspieler", sprung: 0, bewegt: 0, bilder: 0, runden: [], bsp: [] }, t0 = performance.now(); let a = null, bereitR = -1;
    while (performance.now() - t0 < sek * 1000) { await w(33); const r = rahmen(); o.sicht = sicht(); o.sperre = (document.querySelector(".viewlock") || {}).textContent; const n = runde(); if (o.runden[o.runden.length - 1] !== n) o.runden.push(n);
      const g = $("go"); if (g && !g.disabled && !X().anim && /bereit/i.test(g.textContent) && !/✓/.test(g.textContent)) { if (bereitR !== n) tempo(); g.click(); bereitR = n; o.knopf = g.textContent.trim(); }
      if (!r || !r.G) continue; o.bilder++; const L = r.G.lage(), jetzt = performance.now(), b = L.s.map((q, i) => (L.da[i] ? { x: q[0].x, z: q[0].z } : null)); if (a) b.forEach((q, i) => { const p = a.b[i]; if (!p || !q) return; const d = Math.hypot(q.x - p.x, q.z - p.z); if (d > 0.01) o.bewegt++; if (d > 1.5 + 0.045 * (jetzt - a.t)) { o.sprung++; if (o.bsp.length < 4) o.bsp.push(`Fz${i} R${n} d=${d.toFixed(1)} in ${Math.round(jetzt - a.t)} ms`); } }); a = { b, t: jetzt }; }
    o.fehler = JSON.stringify(window.__av3d.fehler || null); return (window.__mp = o); };
})();
