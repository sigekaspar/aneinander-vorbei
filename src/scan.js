/* Aneinander vorbei · Zeichnung einscannen (Schritt 4)
   Foto oder Bild einer Kinderzeichnung → Papier weg, Zeichnung freistellen, dünner schwarzer Rand.
   Läuft ganz im Browser. «Foto aufnehmen» öffnet die Kamera-App des Geräts (geht auch ohne https). */
const MAXW = 1000, OUT = 220;

function loadImage(file) {
  return new Promise((ok, no) => { const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); ok(img); }; img.onerror = () => { URL.revokeObjectURL(url); no(new Error("Bild")); }; img.src = url; });
}
const lumOf = (d, k) => .299 * d[k] + .587 * d[k + 1] + .114 * d[k + 2];

/* Papier im Bild finden: grösste helle Fläche, ihr Rahmen */
function paperBox(d, w, h) {
  let sum = 0; const L = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) { L[i] = lumOf(d, i * 4); sum += L[i]; }
  const thr = Math.max(110, sum / (w * h) * .82), seen = new Uint8Array(w * h); let best = null;
  const st = new Int32Array(w * h);
  for (let s = 0; s < w * h; s += 7) { if (seen[s] || L[s] < thr) continue; let n = 0, top = 0, x0 = w, x1 = 0, y0 = h, y1 = 0; st[top++] = s; seen[s] = 1;
    while (top) { const p = st[--top], x = p % w, y = (p / w) | 0; n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const q of [p - 1, p + 1, p - w, p + w]) { if (q < 0 || q >= w * h || seen[q]) continue; if ((q === p - 1 && x === 0) || (q === p + 1 && x === w - 1)) continue; if (L[q] >= thr) { seen[q] = 1; st[top++] = q; } } }
    if (!best || n > best.n) best = { n, x0, x1, y0, y1 }; }
  if (!best || best.n < w * h * .12) return { x0: 0, y0: 0, x1: w - 1, y1: h - 1 };
  const ix = (best.x1 - best.x0) * .02, iy = (best.y1 - best.y0) * .02;
  return { x0: Math.round(best.x0 + ix), y0: Math.round(best.y0 + iy), x1: Math.round(best.x1 - ix), y1: Math.round(best.y1 - iy) };
}

/* Freistellen. strength 0..100: höher = mehr Papier weg. fill: Innenflächen weiss lassen (Aufkleber) */
export function cutout(img, strength = 50, fill = true) {
  const sc = Math.min(1, MAXW / Math.max(img.width, img.height)), W0 = Math.round(img.width * sc), H0 = Math.round(img.height * sc);
  const c0 = document.createElement("canvas"); c0.width = W0; c0.height = H0; const x0 = c0.getContext("2d", { willReadFrequently: true }); x0.drawImage(img, 0, 0, W0, H0);
  const full = x0.getImageData(0, 0, W0, H0), pb = paperBox(full.data, W0, H0);
  const w = pb.x1 - pb.x0 + 1, h = pb.y1 - pb.y0 + 1, id = x0.getImageData(pb.x0, pb.y0, w, h), d = id.data;
  // Hintergrund (Licht, Schatten) grob schätzen: Bild stark verkleinern und wieder vergrössern
  const s = document.createElement("canvas"), bw = 24, bh = Math.max(2, Math.round(24 * h / w)); s.width = bw; s.height = bh;
  const sx = s.getContext("2d", { willReadFrequently: true }); const t = document.createElement("canvas"); t.width = w; t.height = h; t.getContext("2d").putImageData(id, 0, 0);
  sx.filter = "blur(1px)"; sx.drawImage(t, 0, 0, bw, bh);
  const bg = document.createElement("canvas"); bg.width = w; bg.height = h; const bx = bg.getContext("2d", { willReadFrequently: true }); bx.imageSmoothingEnabled = true; bx.drawImage(s, 0, 0, w, h);
  const B = bx.getImageData(0, 0, w, h).data;
  const T = 62 - strength * .5, ink = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) { const k = i * 4, l = lumOf(d, k), lb = Math.max(lumOf(B, k), l), mx = Math.max(d[k], d[k + 1], d[k + 2]), mn = Math.min(d[k], d[k + 1], d[k + 2]);
    ink[i] = (lb - l > T || (mx - mn > 60 - strength * .3 && l < 245)) ? 1 : 0; }
  // kleine Flecken weg (einmal öffnen)
  const er = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; let n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) n += ink[i + dy * w + dx]; er[i] = n >= 3 && ink[i] ? 1 : 0; }
  // Aussen = vom Rand her erreichbar ohne Strich
  const keep = new Uint8Array(w * h);
  if (fill) { const out = new Uint8Array(w * h), st = new Int32Array(w * h); let top = 0;
    const push = p => { if (!out[p] && !er[p]) { out[p] = 1; st[top++] = p; } };
    for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); } for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
    while (top) { const p = st[--top], x = p % w; if (x > 0) push(p - 1); if (x < w - 1) push(p + 1); if (p >= w) push(p - w); if (p < w * (h - 1)) push(p + w); }
    for (let i = 0; i < w * h; i++) keep[i] = out[i] ? 0 : 1; }
  else keep.set(er);
  // Teile, die den Rand berühren (Papierkante, Tisch, Schatten), und kleine Flecken weg
  { const lab = new Int32Array(w * h), st = new Int32Array(w * h), comps = []; let nl = 0;
    for (let i0 = 0; i0 < w * h; i0++) { if (!keep[i0] || lab[i0]) continue; nl++; let top = 0, n = 0, edge = false; st[top++] = i0; lab[i0] = nl;
      while (top) { const p = st[--top], x = p % w, y = (p / w) | 0; n++; if (x < 2 || y < 2 || x > w - 3 || y > h - 3) edge = true;
        const nb = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1];
        for (const q of nb) if (q >= 0 && keep[q] && !lab[q]) { lab[q] = nl; st[top++] = q; } }
      comps[nl] = { n, edge }; }
    let big = 0; comps.forEach(c => { if (c && !c.edge && c.n > big) big = c.n; });
    if (!big) comps.forEach(c => { if (c && c.n > big) big = c.n; });
    for (let i = 0; i < w * h; i++) if (keep[i]) { const c = comps[lab[i]]; if ((c.edge && c.n < big * 3) || c.n < big * .006 || (c.edge && big > 0 && c.n !== big)) keep[i] = 0; } }
  // Rahmen um die Zeichnung
  let ax = w, ay = h, bx2 = 0, by2 = 0, any = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (keep[y * w + x]) { any++; if (x < ax) ax = x; if (y < ay) ay = y; if (x > bx2) bx2 = x; if (y > by2) by2 = y; }
  if (any < 30) return null;
  const pad = 6, cw = bx2 - ax + 1, ch = by2 - ay + 1, f = Math.min(1, OUT / Math.max(cw, ch)), ow = Math.max(4, Math.round(cw * f)) + pad * 2, oh = Math.max(4, Math.round(ch * f)) + pad * 2;
  // Zeichnung mit Maske in voller Grösse
  const m = document.createElement("canvas"); m.width = cw; m.height = ch; const mx = m.getContext("2d"); const mi = mx.createImageData(cw, ch);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const i = (y + ay) * w + x + ax, k = i * 4, o = (y * cw + x) * 4;
    if (!keep[i]) continue; const isInk = er[i];
    // Papier innen: reines Weiss, Striche: etwas kräftiger
    if (!isInk) { mi.data[o] = mi.data[o + 1] = mi.data[o + 2] = 255; }
    else { for (let c = 0; c < 3; c++) mi.data[o + c] = Math.max(0, Math.min(255, (d[k + c] - 128) * 1.25 + 118)); }
    mi.data[o + 3] = 255; }
  mx.putImageData(mi, 0, 0);
  const o = document.createElement("canvas"); o.width = ow; o.height = oh; const ox = o.getContext("2d");
  const sw = Math.round(cw * f), sh = Math.round(ch * f);
  // dünner schwarzer Rand: Silhouette in Schwarz leicht versetzt, dann Zeichnung darüber
  const sil = document.createElement("canvas"); sil.width = sw; sil.height = sh; const sl = sil.getContext("2d"); sl.drawImage(m, 0, 0, sw, sh); sl.globalCompositeOperation = "source-in"; sl.fillStyle = "#1d1d1d"; sl.fillRect(0, 0, sw, sh);
  for (let a = 0; a < 16; a++) { const r = 1.6, dx = Math.cos(a / 16 * Math.PI * 2) * r, dy = Math.sin(a / 16 * Math.PI * 2) * r; ox.drawImage(sil, pad + dx, pad + dy); }
  ox.imageSmoothingQuality = "high"; ox.drawImage(m, pad, pad, sw, sh);
  return o.toDataURL("image/png");
}

/* Dialog */
export function openScanner(onDone) {
  const dlg = document.createElement("div"); dlg.className = "scanwrap";
  dlg.innerHTML = `<div class="scan box" role="dialog" aria-label="Zeichnung einscannen">
    <div class="scanhead"><b class="hand">Zeichnung einscannen</b><button type="button" class="small" data-x>Schliessen</button></div>
    <p class="meta">Zeichnung auf weisses Papier, gut beleuchtet, von oben fotografieren. Das Papier wird weggeschnitten, die Zeichnung bekommt einen dünnen schwarzen Rand.</p>
    <div class="opts"><label class="btnlink">Foto aufnehmen<input type="file" accept="image/*" capture="environment" hidden data-f></label>
      <label class="btnlink">Bild wählen<input type="file" accept="image/*" hidden data-f></label></div>
    <div class="scanprev" hidden><div class="scanimg"><img alt="Vorschau" data-p></div>
      <label class="frow"><span class="lab">Papier weg</span><input type="range" min="0" max="100" value="50" data-s></label>
      <label><input type="checkbox" checked data-fill> Innen weiss lassen (wie ein Aufkleber)</label>
      <label class="frow"><span class="lab">Name</span><input data-n placeholder="z.B. Haus von Lea" maxlength="30"></label>
      <div class="opts"><button type="button" class="go" data-ok>Übernehmen</button></div></div>
    <p class="meta" data-m></p></div>`;
  document.body.appendChild(dlg);
  const q = s => dlg.querySelector(s); let img = null, url = null;
  const close = () => dlg.remove();
  q("[data-x]").onclick = close; dlg.onclick = e => { if (e.target === dlg) close(); };
  const run = () => { if (!img) return; q("[data-m]").textContent = "Einen Moment …";
    setTimeout(() => { try { url = cutout(img, +q("[data-s]").value, q("[data-fill]").checked); } catch (e) { url = null; }
      q("[data-m]").textContent = url ? "" : "Keine Zeichnung gefunden. Regler «Papier weg» nach links schieben oder ein helleres Foto nehmen.";
      if (url) q("[data-p]").src = url; q(".scanprev").hidden = false; q("[data-ok]").disabled = !url; }, 20); };
  dlg.querySelectorAll("[data-f]").forEach(inp => inp.onchange = async () => { const f = inp.files && inp.files[0]; if (!f) return; try { img = await loadImage(f); run(); } catch (e) { q("[data-m]").textContent = "Das Bild konnte nicht geöffnet werden."; } });
  q("[data-s]").onchange = run; q("[data-fill]").onchange = run;
  q("[data-ok]").onclick = () => { if (!url) return; onDone({ url, name: q("[data-n]").value.trim() }); close(); };
}
