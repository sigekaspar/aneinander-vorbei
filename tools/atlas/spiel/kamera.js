/* Kamera wie in den Levels des Spiels (src/welt3d/ansicht.js): In 3D dreht ein Finger, zwei Finger schieben und zoomen. Von oben schiebt ein Finger.
   «Folgen» hält das gewählte Fahrzeug in der Mitte, bis man selber schiebt. */
const klemm = (v, a, b) => Math.max(a, Math.min(b, v));
export function kamera(t) {
  const W = t.W, el = t.$("#c"), F = new Map(); let folgen = true, wer = -1, abst = 0, lage = null, anf = null, /* wo zwei Finger angesetzt haben */ weg = 0, zeit = 0, geaendert = () => {}, vorher = () => {};
  /* wer gewählt ist, sagt das Spiel der Flotte und den Leuten */
  for (const o of [W.flotte, W.leute]) { const alt = o.waehle; o.waehle = function (nr) { if (nr >= 0 && nr < 900) wer = nr; return alt.call(this, nr); }; }
  const ort = () => { const f = W.flotte.fz.get(wer), p = W.leute.da.get(wer), m = f ? f.wagen[0].m : p && p.m; return m && m.visible ? { m, f, p } : null; };
  const pos = e => { const b = el.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const los = () => { if (folgen) { folgen = false; geaendert(); } }, zieh = (a, b) => { const u = W.boden(...a), v = W.boden(...b); if (!u || !v) return; const l = Math.min(1, (W.d * 0.6) / (Math.hypot(u[0] - v[0], u[1] - v[1]) || 1)); W.x += (u[0] - v[0]) * l; W.z += (u[1] - v[1]) * l; };
  const eigene = () => W.drei || W.sitz, mitte = () => { const p = [...F.values()]; return p.length < 2 ? [p[0], 0] : [[(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2], Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1])]; };
  /* vor dem Spiel zugreifen: am Fenster, in der Fangphase */
  const nimm = f => e => { if (e.composedPath()[0] !== el || !eigene()) return; f(e); };
  addEventListener("pointerdown", nimm(e => { if (!F.size) weg = 0; F.set(e.pointerId, pos(e)); F.get(e.pointerId).taste = e.button; if (F.size > 1) weg = 99; [lage, abst] = mitte(); anf = lage; if (W.sitz) { e.stopPropagation(); try { el.setPointerCapture(e.pointerId); } catch (x) { /* Zeiger schon weg */ } } }), true);
  addEventListener("pointermove", nimm(e => {
    const p = F.get(e.pointerId); if (!p) return; e.stopPropagation(); const n = pos(e), dx = n[0] - p[0], dy = n[1] - p[1]; weg += Math.hypot(dx, dy); n.taste = p.taste; F.set(e.pointerId, n); if (weg < 9) return;
    if (W.sitz) { if (F.size === 1) W.sitz.blick = klemm(W.sitz.blick - dx * 0.005, -1.9, 1.9); }
    else if (F.size > 1 || p.taste === 2 || e.shiftKey) { const [m, a] = mitte(); if (Math.hypot(m[0] - lage[0], m[1] - lage[1]) > 0.5) { zieh(lage, m); if (anf && Math.hypot(m[0] - anf[0], m[1] - anf[1]) > 24) los(); } if (abst && a) W.d = klemm((W.d * abst) / a, 420, 6000); [lage, abst] = [m, a]; }
    else { W.yaw -= dx * 0.006; W.kipp = W.schraeg = klemm(W.schraeg - dy * 0.005, 0.12, W.fliegt ? 1.44 : 1.36); }
    W.neu();
  }), true);
  
  const hoch = e => { if (!F.delete(e.pointerId)) return; if (F.size) { [lage, abst] = mitte(); anf = lage; } if (W.sitz && e.composedPath()[0] === el) e.stopPropagation(); };
  addEventListener("pointerup", hoch, true); addEventListener("pointercancel", hoch, true);
  addEventListener("wheel", e => { if (e.composedPath()[0] !== el) return; if (W.sitz) { e.stopPropagation(); e.preventDefault(); } }, { capture: true, passive: false });
  /* von oben: das Spiel schiebt selber, hier nur merken, dass jemand geschoben hat */
  let oben = null; addEventListener("pointerdown", e => { if (e.composedPath()[0] === el && !eigene()) oben = pos(e); }, true); addEventListener("pointermove", e => { if (oben && e.buttons && !eigene() && Math.hypot(pos(e)[0] - oben[0], pos(e)[1] - oben[1]) > 14) { oben = null; los(); } }, true); addEventListener("pointerup", () => (oben = null), true);
  /* Folgen: vor jedem Bild nachführen */
  const male = W.male; W.male = function (z = performance.now(), anders = true) {
    const dt = klemm((z - zeit) / 1000, 0, 0.1); zeit = Math.max(zeit, z); /* die Zeit eines Bildes kann hinter performance.now() liegen */ if (W.sitz) vorher();
    if (folgen && !F.size && !W.sitz) { const o = ort(); if (o) { const k = 1 - Math.exp(-dt * 7), dx = o.m.position.x - W.x, dz = o.m.position.z - W.z, l = Math.hypot(dx, dz); if (l > 1.5) { const g = l > 5000 ? 1 : k; W.x += dx * g; W.z += dz * g; anders = true; male.call(this, z, anders); this.neu(); return; } } }
    male.call(this, z, anders);
  };
  return { ort, get wer() { return wer; }, get folgen() { return folgen; }, set folgen(n) { folgen = n; geaendert(); W.neu(); }, bei(f) { geaendert = f; }, vorBild(f) { vorher = f; } };
}
