/* Aneinander vorbei · Einscannen (Fotos von Zeichnungen und Gegenständen)
   Ablauf: Foto → freistellen → nachbessern (Objekt antippen, Radierer, Pinsel) → «Was ist das?» → übernehmen.
   - Zeichnung (flach): Papier finden, Licht und Schatten ausgleichen, Striche und Farben behalten (auch heller Farbstift).
   - Gegenstand (3D): eingebaute Bilderkennung (U²-Netp, läuft ohne Internet, siehe scan-ml.js). Ohne sie: Farbe gegen den Hintergrund.
   Ergebnis: PNG mit dünnem schwarzem Rand (wie ein Aufkleber). Läuft ganz im Browser. */
const MAXW = 900,
  OUT = 260;
/* Dauer der Bilderkennung messen und auf dem Gerät merken («⚑ Problem» schickt sie mit) */
let mlZeit = "";
export function mlMerken(ms, be) {
  const t = `Bilderkennung ${(ms / 1000).toFixed(1).replace(".", ",")} s (${be === "webgl" ? "mit Grafikkarte" : "ohne Grafikkarte"})`;
  try {
    localStorage.setItem("av-bilderkennung", JSON.stringify({ ms: Math.round(ms), be, t: Date.now() }));
  } catch (e) {
    /* voll */
  }
  return t;
}
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export function loadImage(file) {
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(file),
      img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      ok(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      no(new Error("Bild"));
    };
    img.src = url;
  });
}
const lumOf = (d, k) => 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2];

/* Bild auf Arbeitsgrösse bringen */
function work(img) {
  const sc = Math.min(1, MAXW / Math.max(img.width, img.height)),
    w = Math.max(8, Math.round(img.width * sc)),
    h = Math.max(8, Math.round(img.height * sc));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const x = c.getContext("2d", { willReadFrequently: true });
  x.drawImage(img, 0, 0, w, h);
  return { c, w, h, d: x.getImageData(0, 0, w, h).data };
}

/* ---------- Hilfen auf Masken ---------- */
function otsu(vals, n) {
  const hist = new Float64Array(256);
  for (let i = 0; i < n; i++) hist[Math.max(0, Math.min(255, vals[i] | 0))]++;
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * hist[i];
  let sB = 0,
    wB = 0,
    best = 0,
    th = 40;
  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (!wB) continue;
    const wF = n - wB;
    if (!wF) break;
    sB += t * hist[t];
    const mB = sB / wB,
      mF = (sum - sB) / wF,
      v = wB * wF * (mB - mF) * (mB - mF);
    if (v > best) {
      best = v;
      th = t;
    }
  }
  return th;
}
/* Mittelwert in einem Quadrat (Radius r) – über ein Summenbild, schnell auch bei grossem r */
function boxBlur(v, w, h, r) {
  const S = new Float64Array((w + 1) * (h + 1)),
    out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += v[y * w + x];
      S[(y + 1) * (w + 1) + x + 1] = S[y * (w + 1) + x + 1] + row;
    }
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r),
        x1 = Math.min(w, x + r + 1),
        y0 = Math.max(0, y - r),
        y1 = Math.min(h, y + r + 1);
      out[y * w + x] =
        (S[y1 * (w + 1) + x1] - S[y0 * (w + 1) + x1] - S[y1 * (w + 1) + x0] + S[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0));
    }
  return out;
}
function dilate(m, w, h, r) {
  const o = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!m[y * w + x]) continue;
      for (let dy = -r; dy <= r; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= h) continue;
        for (let dx = -r; dx <= r; dx++) {
          const xx = x + dx;
          if (xx >= 0 && xx < w && dx * dx + dy * dy <= r * r) o[yy * w + xx] = 1;
        }
      }
    }
  return o;
}
function erode(m, w, h, r) {
  const inv = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) inv[i] = m[i] ? 0 : 1;
  const d = dilate(inv, w, h, r);
  for (let i = 0; i < w * h; i++) d[i] = d[i] ? 0 : 1;
  return d;
}
/* Löcher füllen: alles, was vom Rand nicht erreichbar ist, gehört dazu */
function fillHoles(m, w, h) {
  const out = new Uint8Array(w * h),
    st = new Int32Array(w * h);
  let top = 0;
  const push = p => {
    if (!out[p] && !m[p]) {
      out[p] = 1;
      st[top++] = p;
    }
  };
  for (let x = 0; x < w; x++) {
    push(x);
    push((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    push(y * w);
    push(y * w + w - 1);
  }
  while (top) {
    const p = st[--top],
      x = p % w;
    if (x > 0) push(p - 1);
    if (x < w - 1) push(p + 1);
    if (p >= w) push(p - w);
    if (p < w * (h - 1)) push(p + w);
  }
  const r = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) r[i] = out[i] ? 0 : 1;
  return r;
}
/* zusammenhängende Teile */
function labels(m, w, h) {
  const lab = new Int32Array(w * h),
    st = new Int32Array(w * h),
    comps = [null];
  let n = 0;
  for (let i0 = 0; i0 < w * h; i0++) {
    if (!m[i0] || lab[i0]) continue;
    n++;
    let top = 0,
      cnt = 0,
      edge = false;
    st[top++] = i0;
    lab[i0] = n;
    while (top) {
      const p = st[--top],
        x = p % w,
        y = (p / w) | 0;
      cnt++;
      if (x < 2 || y < 2 || x > w - 3 || y > h - 3) edge = true;
      if (x > 0 && m[p - 1] && !lab[p - 1]) {
        lab[p - 1] = n;
        st[top++] = p - 1;
      }
      if (x < w - 1 && m[p + 1] && !lab[p + 1]) {
        lab[p + 1] = n;
        st[top++] = p + 1;
      }
      if (y > 0 && m[p - w] && !lab[p - w]) {
        lab[p - w] = n;
        st[top++] = p - w;
      }
      if (y < h - 1 && m[p + w] && !lab[p + w]) {
        lab[p + w] = n;
        st[top++] = p + w;
      }
    }
    comps.push({ n: cnt, edge });
  }
  return { lab, comps };
}
function keepMain(m, w, h, keepSmall) {
  const { lab, comps } = labels(m, w, h);
  let big = 0;
  comps.forEach(c => {
    if (c && !c.edge && c.n > big) big = c.n;
  });
  if (!big)
    comps.forEach(c => {
      if (c && c.n > big) big = c.n;
    });
  const o = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++)
    if (m[i]) {
      const c = comps[lab[i]];
      if (c.n >= big * (keepSmall ? 0.006 : 0.02) && !(c.edge && c.n < big)) o[i] = 1;
    }
  return o;
}

/* ---------- Zeichnung (flach) ---------- */
/* Papier im Bild finden: grösste helle Fläche, ihr Rahmen */
function paperBox(d, w, h) {
  const L = new Float32Array(w * h);
  let sum = 0;
  for (let i = 0; i < w * h; i++) {
    L[i] = lumOf(d, i * 4);
    sum += L[i];
  }
  const thr = Math.max(110, (sum / (w * h)) * 0.82),
    seen = new Uint8Array(w * h),
    st = new Int32Array(w * h);
  let best = null;
  for (let s = 0; s < w * h; s += 7) {
    if (seen[s] || L[s] < thr) continue;
    let n = 0,
      top = 0,
      x0 = w,
      x1 = 0,
      y0 = h,
      y1 = 0;
    st[top++] = s;
    seen[s] = 1;
    while (top) {
      const p = st[--top],
        x = p % w,
        y = (p / w) | 0;
      n++;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      for (const q of [p - 1, p + 1, p - w, p + w]) {
        if (q < 0 || q >= w * h || seen[q]) continue;
        if ((q === p - 1 && x === 0) || (q === p + 1 && x === w - 1)) continue;
        if (L[q] >= thr) {
          seen[q] = 1;
          st[top++] = q;
        }
      }
    }
    if (!best || n > best.n) best = { n, x0, x1, y0, y1 };
  }
  if (!best || best.n < w * h * 0.12) return null;
  const ix = (best.x1 - best.x0) * 0.015,
    iy = (best.y1 - best.y0) * 0.015;
  return { x0: Math.round(best.x0 + ix), y0: Math.round(best.y0 + iy), x1: Math.round(best.x1 - ix), y1: Math.round(best.y1 - iy) };
}
/* Hintergrund (Papier mit Licht und Schatten) schätzen: stark verkleinern, Striche wegfiltern (heller Wert pro Feld), wieder vergrössern */
function background(W, box) {
  const { w, h, d } = W,
    bw = 32,
    bh = Math.max(2, Math.round((32 * (box.y1 - box.y0)) / Math.max(1, box.x1 - box.x0)));
  const acc = new Float32Array(bw * bh * 3),
    cnt = new Float32Array(bw * bh);
  const cw = (box.x1 - box.x0 + 1) / bw,
    ch = (box.y1 - box.y0 + 1) / bh;
  /* pro Feld: Mittel der helleren Hälfte = Papier */
  for (let by = 0; by < bh; by++)
    for (let bx = 0; bx < bw; bx++) {
      const L = [];
      for (let y = Math.floor(box.y0 + by * ch); y < Math.min(h, box.y0 + (by + 1) * ch); y += 2)
        for (let x = Math.floor(box.x0 + bx * cw); x < Math.min(w, box.x0 + (bx + 1) * cw); x += 2) {
          const k = (y * w + x) * 4;
          L.push([lumOf(d, k), d[k], d[k + 1], d[k + 2]]);
        }
      if (!L.length) continue;
      L.sort((a, b) => b[0] - a[0]);
      const top = L.slice(0, Math.max(1, Math.floor(L.length * 0.45))),
        j = by * bw + bx;
      top.forEach(q => {
        acc[j * 3] += q[1];
        acc[j * 3 + 1] += q[2];
        acc[j * 3 + 2] += q[3];
      });
      cnt[j] = top.length;
    }
  /* Felder, die ganz in einer ausgemalten Fläche liegen, sind kein Papier: deutlich farbig (anders als das übrige Papier) oder sehr dunkel.
     Sie bekommen den Papierwert aus den Nachbarfeldern (Schatten bleiben so erhalten, ausgemalte Flächen heben sich ab). */
  {
    const n = bw * bh,
      col = j => [acc[j * 3] / (cnt[j] || 1), acc[j * 3 + 1] / (cnt[j] || 1), acc[j * 3 + 2] / (cnt[j] || 1)],
      lum = c => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2],
      nrm = c => {
        const l = Math.max(1, lum(c));
        return [c[0] / l, c[1] / l, c[2] / l];
      };
    const L = [];
    for (let j = 0; j < n; j++) if (cnt[j]) L.push(lum(col(j)));
    L.sort((a, b) => a - b);
    const ref = L.length ? L[Math.floor(L.length * 0.75)] : 255,
      paper = [0, 1, 2].map(c => {
        const v = [];
        for (let j = 0; j < n; j++) if (cnt[j] && lum(col(j)) >= ref * 0.9) v.push(nrm(col(j))[c]);
        v.sort((a, b) => a - b);
        return v.length ? v[v.length >> 1] : 1;
      });
    const good = new Uint8Array(n);
    for (let j = 0; j < n; j++) {
      if (!cnt[j]) continue;
      const c = col(j),
        q = nrm(c);
      good[j] = lum(c) > ref * 0.45 && Math.hypot(q[0] - paper[0], q[1] - paper[1], q[2] - paper[2]) < 0.16 ? 1 : 0;
    }
    if (good.some(Boolean))
      for (let pass = 0; pass < bw + bh; pass++) {
        let changed = false;
        for (let y = 0; y < bh; y++)
          for (let x = 0; x < bw; x++) {
            const j = y * bw + x;
            if (good[j]) continue;
            let sr = 0,
              sg = 0,
              sb = 0,
              k = 0;
            for (const [dx, dy] of [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1]
            ]) {
              const xx = x + dx,
                yy = y + dy;
              if (xx < 0 || yy < 0 || xx >= bw || yy >= bh) continue;
              const m = yy * bw + xx;
              if (good[m] !== 1) continue;
              const c = col(m);
              sr += c[0];
              sg += c[1];
              sb += c[2];
              k++;
            }
            if (!k) continue;
            acc[j * 3] = sr / k;
            acc[j * 3 + 1] = sg / k;
            acc[j * 3 + 2] = sb / k;
            cnt[j] = 1;
            good[j] = 2; /* in dieser Runde gefüllt, zählt ab der nächsten */
            changed = true;
          }
        for (let j = 0; j < n; j++) if (good[j] === 2) good[j] = 1;
        if (!changed) break;
      }
  }
  const s = document.createElement("canvas");
  s.width = bw;
  s.height = bh;
  const sx = s.getContext("2d"),
    id = sx.createImageData(bw, bh);
  for (let j = 0; j < bw * bh; j++) {
    const c = cnt[j] || 1;
    id.data[j * 4] = acc[j * 3] / c;
    id.data[j * 4 + 1] = acc[j * 3 + 1] / c;
    id.data[j * 4 + 2] = acc[j * 3 + 2] / c;
    id.data[j * 4 + 3] = 255;
  }
  sx.putImageData(id, 0, 0);
  const big = document.createElement("canvas");
  big.width = w;
  big.height = h;
  const bx = big.getContext("2d", { willReadFrequently: true });
  bx.imageSmoothingEnabled = true;
  bx.imageSmoothingQuality = "high";
  bx.fillStyle = "#fff";
  bx.fillRect(0, 0, w, h);
  bx.drawImage(s, box.x0, box.y0, box.x1 - box.x0 + 1, box.y1 - box.y0 + 1);
  return bx.getImageData(0, 0, w, h).data;
}
/* strength 0..100: höher = mehr Papier weg */
export function maskFlat(W, strength = 50) {
  const { w, h, d } = W,
    box = paperBox(d, w, h) || { x0: 0, y0: 0, x1: w - 1, y1: h - 1 },
    B = background(W, box),
    n = w * h,
    mg = Math.round(Math.max(w, h) * 0.012);
  const dl = new Float32Array(n),
    dc = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const k = i * 4,
      x = i % w,
      y = (i / w) | 0;
    if (x < box.x0 + mg || x > box.x1 - mg || y < box.y0 + mg || y > box.y1 - mg)
      continue; /* schmaler Rand am Papier: dort liegt oft der Tisch */
    const l = lumOf(d, k),
      lb = lumOf(B, k);
    dl[i] = (Math.max(0, lb - l) * 255) / Math.max(60, lb);
    /* Farbe: Abstand der Farbe zum Papier (Farbstift auf farbigem Papier geht so auch) */
    const r = d[k] / Math.max(1, l),
      g = d[k + 1] / Math.max(1, l),
      b = d[k + 2] / Math.max(1, l),
      rb = B[k] / Math.max(1, lb),
      gb = B[k + 1] / Math.max(1, lb),
      bb = B[k + 2] / Math.max(1, lb);
    dc[i] = Math.min(255, Math.hypot(r - rb, g - gb, b - bb) * 260 * Math.min(1, l / 80));
  }
  const tl = Math.max(10, otsu(dl, n) * (1.25 - strength / 100)),
    tc = Math.max(18, otsu(dc, n) * (1.3 - strength / 100) + 10);
  let ink = new Uint8Array(n);
  for (let i = 0; i < n; i++) ink[i] = dl[i] > tl || dc[i] > tc ? 1 : 0;
  /* kleine Flecken weg, kleine Lücken in den Strichen zu */
  ink = erode(dilate(ink, w, h, 1), w, h, 1);
  const area = fillHoles(dilate(ink, w, h, 2), w, h);
  return { mask: keepMain(erode(area, w, h, 1), w, h, true), ink, box, bg: B };
}

/* ---------- Gegenstand (3D) ---------- */
/* ohne Bilderkennung: Farbe des Hintergrunds am Bildrand, alles klar Andere ist der Gegenstand */
export function maskColor(W, strength = 50) {
  const { w, h, d } = W,
    n = w * h,
    ring = [];
  for (let x = 0; x < w; x += 3) {
    ring.push(x, (h - 1) * w + x);
  }
  for (let y = 0; y < h; y += 3) {
    ring.push(y * w, y * w + w - 1);
  }
  /* zwei Hintergrundfarben (hell/dunkel) aus dem Rand */
  const cols = ring.map(i => [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]).sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2])),
    q = k => cols[Math.floor(cols.length * k)];
  const C = [q(0.25), q(0.75)],
    dist = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const k = i * 4;
    let m = 1e9;
    for (const c of C) {
      const dr = d[k] - c[0],
        dg = d[k + 1] - c[1],
        db = d[k + 2] - c[2];
      m = Math.min(m, Math.sqrt(0.3 * dr * dr + 0.59 * dg * dg + 0.11 * db * db));
    }
    dist[i] = Math.min(255, m * 1.6);
  }
  const t = Math.max(14, otsu(dist, n) * (1.3 - strength / 100));
  let m = new Uint8Array(n);
  for (let i = 0; i < n; i++) m[i] = dist[i] > t ? 1 : 0;
  m = dilate(erode(m, w, h, 2), w, h, 2);
  m = erode(dilate(m, w, h, 3), w, h, 3);
  return keepMain(fillHoles(m, w, h), w, h, false);
}
/* mit Bilderkennung (U²-Netp): Wahrscheinlichkeit pro Pixel → Maske */
export function maskFromProb(P, w, h, strength = 50) {
  const t = 0.65 - (strength / 100) * 0.4,
    m = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) m[i] = P[i] > t ? 1 : 0;
  return keepMain(fillHoles(erode(dilate(m, w, h, 1), w, h, 1), w, h), w, h, false);
}

/* Antippen: Teil unter dem Finger behalten (auf der Maske) oder ähnliche Farbe dazunehmen (neben der Maske) */
export function tapSelect(W, mask, px, py) {
  const { w, h, d } = W,
    i0 = py * w + px;
  if (px < 0 || py < 0 || px >= w || py >= h) return mask;
  if (mask[i0]) {
    const { lab } = labels(mask, w, h),
      L = lab[i0],
      o = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) o[i] = lab[i] === L ? 1 : 0;
    return o;
  }
  /* Fläche mit ähnlicher Farbe vom Finger aus */
  const k0 = i0 * 4,
    seed = [d[k0], d[k0 + 1], d[k0 + 2]],
    o = mask.slice(),
    seen = new Uint8Array(w * h),
    st = new Int32Array(w * h);
  let top = 0,
    cnt = 0;
  st[top++] = i0;
  seen[i0] = 1;
  while (top && cnt < w * h * 0.6) {
    const p = st[--top],
      x = p % w;
    o[p] = 1;
    cnt++;
    for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) {
      if (q < 0 || q >= w * h || seen[q]) continue;
      seen[q] = 1;
      const k = q * 4;
      if (Math.hypot(d[k] - seed[0], d[k + 1] - seed[1], d[k + 2] - seed[2]) < 46) st[top++] = q;
    }
  }
  return fillHoles(o, w, h);
}

/* Ergebnis: zuschneiden, dünner schwarzer Rand. white: Papier innen weiss (Zeichnung wie ein Aufkleber) */
export function render(W, mask, ink, white, bg) {
  const { w, h, d } = W;
  let ax = w,
    ay = h,
    bx = 0,
    by = 0,
    any = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (mask[y * w + x]) {
        any++;
        if (x < ax) ax = x;
        if (y < ay) ay = y;
        if (x > bx) bx = x;
        if (y > by) by = y;
      }
  if (any < 30) return null;
  /* Helligkeit des Papiers nur aus Papier-Stellen (ausserhalb der Zeichnung) schätzen und unter die Zeichnung hineinziehen */
  let gain = null;
  if (bg) {
    const n = w * h,
      lp = new Float32Array(n),
      wt = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      wt[i] = mask[i] ? 0 : 1;
      lp[i] = mask[i] ? 0 : lumOf(bg, i * 4);
    }
    const R = Math.max(8, Math.round(Math.max(w, h) / 10)),
      num = boxBlur(boxBlur(lp, w, h, R), w, h, R) /* zweimal: weicher Verlauf ohne Kanten */,
      den = boxBlur(boxBlur(wt, w, h, R), w, h, R),
      pb = new Float32Array(n);
    const L = [];
    for (let i = 0; i < n; i++) {
      pb[i] = den[i] > 0.02 ? num[i] / den[i] : 0;
      if (pb[i] > 0 && !(i % 7)) L.push(pb[i]);
    }
    L.sort((a, b) => a - b);
    const ref = L.length ? L[Math.floor(L.length * 0.9)] : 0;
    if (ref > 60) {
      gain = new Float32Array(n);
      for (let i = 0; i < n; i++) gain[i] = pb[i] > 0 ? Math.max(1, Math.min(1.8, ref / pb[i])) : 1;
    }
  }
  /* weiche Kante: Maske leicht verwischen (Rand wird halb durchsichtig statt treppig) */
  const rs = Math.max(1, Math.round(Math.max(bx - ax, by - ay) / 260)),
    soft = boxBlur(mask, w, h, rs);
  const pad = 6,
    cw = bx - ax + 1,
    ch = by - ay + 1,
    f = Math.min(1, OUT / Math.max(cw, ch)),
    sw = Math.max(4, Math.round(cw * f)),
    sh = Math.max(4, Math.round(ch * f));
  const m = document.createElement("canvas");
  m.width = cw;
  m.height = ch;
  const mx = m.getContext("2d"),
    mi = mx.createImageData(cw, ch);
  for (let y = 0; y < ch; y++)
    for (let x = 0; x < cw; x++) {
      const i = (y + ay) * w + x + ax,
        k = i * 4,
        o = (y * cw + x) * 4;
      if (!mask[i] && !(soft && soft[i] > 0.02)) continue;
      if (white && ink && !ink[i]) {
        mi.data[o] = mi.data[o + 1] = mi.data[o + 2] = 255;
      } else {
        /* Schatten weg: dort, wo das Papier dunkler ist (Schatten), alle Farben gleich stark aufhellen */
        const gn = gain ? gain[i] : 1;
        for (let c = 0; c < 3; c++) {
          const v = Math.min(255, d[k + c] * gn);
          mi.data[o + c] = white ? Math.max(0, Math.min(255, (v - 128) * 1.25 + 118)) : v;
        }
      }
      mi.data[o + 3] = soft ? Math.round(255 * Math.min(1, soft[i] * 1.6)) : 255;
    }
  mx.putImageData(mi, 0, 0);
  const o = document.createElement("canvas");
  o.width = sw + pad * 2;
  o.height = sh + pad * 2;
  const ox = o.getContext("2d");
  const sil = document.createElement("canvas");
  sil.width = sw;
  sil.height = sh;
  const sl = sil.getContext("2d");
  sl.drawImage(m, 0, 0, sw, sh);
  sl.globalCompositeOperation = "source-in";
  sl.fillStyle = "#1d1d1d";
  sl.fillRect(0, 0, sw, sh);
  for (let a = 0; a < 16; a++) {
    const r = 1.6;
    ox.drawImage(sil, pad + Math.cos((a / 16) * Math.PI * 2) * r, pad + Math.sin((a / 16) * Math.PI * 2) * r);
  }
  ox.imageSmoothingQuality = "high";
  ox.drawImage(m, pad, pad, sw, sh);
  return { url: o.toDataURL("image/png"), box: [ax, ay, cw, ch] };
}

/* Alte Schnittstelle (Tests, Werkzeuge): Zeichnung freistellen */
export function cutout(img, strength = 50, fill = true) {
  const W = work(img),
    r = maskFlat(W, strength),
    out = render(W, r.mask, r.ink, fill, r.bg);
  return out ? out.url : null;
}

/* ---------- Dialog ---------- */
const ROLES = [
  ["schmuck", "🌳", "Schmuck", "steht in der Landschaft"],
  ["fahrzeug", "🚗", "Fahrzeug", "fährt mit den Regeln der gewählten Art"],
  ["ort", "🏠", "Haus / Ort", "wird das Haus eines Orts"],
  ["hindernis", "🪨", "Hindernis", "sperrt eine Spur"]
];
/* opts: { roles: true, vehTypes: [[key, name]], places: [name] } */
export function openScanner(onDone, opts = {}) {
  mlZeit = "";
  const dlg = document.createElement("div");
  dlg.className = "scanwrap";
  dlg.innerHTML = `<div class="scan box" role="dialog" aria-label="Einscannen">
    <div class="scanhead"><b class="hand">Einscannen</b><button type="button" class="small" data-x>Schliessen</button></div>
    <div class="seg scanmode" role="group" aria-label="Was fotografierst du?"><button type="button" data-mode="flach" aria-pressed="true">✏ Zeichnung (flach)</button><button type="button" data-mode="ding" aria-pressed="false">🧸 Gegenstand (3D)</button></div>
    <p class="meta" data-tip>Zeichnung auf Papier, gut beleuchtet, von oben fotografieren.</p>
    <div class="opts"><label class="btnlink">📷 Foto aufnehmen<input type="file" accept="image/*" capture="environment" hidden data-f></label>
      <label class="btnlink">Bild wählen<input type="file" accept="image/*" hidden data-f></label></div>
    <div class="scanprev" hidden>
      <div class="scanimg"><canvas data-cv aria-label="Vorschau: antippen, radieren, malen"></canvas><img alt="Vorschau" data-p hidden></div>
      <div class="seg scantools" role="group" aria-label="Werkzeug"><button type="button" data-t="tap" aria-pressed="true">👆 Objekt antippen</button><button type="button" data-t="erase" aria-pressed="false">🧽 Radierer</button><button type="button" data-t="paint" aria-pressed="false">🖌 Pinsel</button><button type="button" data-t="front" aria-pressed="false" hidden>➜ Wo ist vorne?</button></div>
      <div class="frow"><span class="lab">Grösse</span><input type="range" min="3" max="40" value="12" data-bs aria-label="Pinselgrösse"><button type="button" class="small" data-undo>↶ Zurück</button><button type="button" class="small" data-reset>Neu freistellen</button></div>
      <label class="frow"><span class="lab">Hintergrund weg</span><input type="range" min="0" max="100" value="50" data-s></label>
      <label data-wl><input type="checkbox" checked data-fill> Innen weiss lassen (wie ein Aufkleber)</label>
      ${
        opts.roles
          ? `<div><b>Was ist das?</b><div class="scanroles">${ROLES.map(([k, ic, n, s]) => `<button type="button" class="scanrole" data-r="${k}" aria-pressed="${k === "schmuck"}"><span class="ic">${ic}</span><b>${n}</b><small>${s}</small></button>`).join("")}</div>
        <div class="frow" data-vt hidden><label for="scFor" class="lab">Für</label><select id="scFor"><option value="-1">ein neues Fahrzeug</option>${(opts.vehicles || []).map(([i, n]) => `<option value="${i}">${esc(n)}</option>`).join("")}</select>
          <select id="scVeh" aria-label="Art">${(opts.vehTypes || []).map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join("")}</select><span class="meta">Grösse und Tempo kommen von der Art.</span></div>
        <div class="frow" data-pl hidden><label for="scPl" class="lab">Für den Ort</label>${(opts.places || []).length ? `<select id="scPl">${opts.places.map(n => `<option>${esc(n)}</option>`).join("")}</select>` : `<span class="meta">Zuerst einen Ort setzen (Pinsel «🏠 Ort»).</span>`}</div>
        <p class="meta" data-hi hidden>Nach «Übernehmen» auf die Strasse tippen, wo das Hindernis stehen soll.</p></div>`
          : ""
      }
      <label class="frow"><span class="lab">Name</span><input data-n placeholder="z. B. Lastwagen von Lea" maxlength="30"></label>
      <div class="opts"><button type="button" class="go" data-ok>Übernehmen</button></div></div>
    <p class="meta" data-m></p></div>`;
  document.body.appendChild(dlg);
  const q = s => dlg.querySelector(s),
    cv = q("[data-cv]"),
    cx = cv.getContext("2d");
  let W = null,
    mask = null,
    ink = null,
    bgP = null /* Papierhelligkeit (für «Schatten weg») */,
    mode = "flach",
    tool = "tap",
    role = "schmuck",
    front = null,
    undo = [],
    prob = null,
    busy = false;
  const close = () => dlg.remove();
  q("[data-x]").onclick = close;
  dlg.onclick = e => {
    if (e.target === dlg) close();
  };
  const msg = t => {
    q("[data-m]").textContent = t || "";
  };
  const tips = {
    flach: "Zeichnung auf Papier, gut beleuchtet, von oben fotografieren.",
    ding: "Gegenstand vor eine ruhige, helle Wand oder auf ein Tuch stellen und von vorne fotografieren. Für ein Fahrzeug: von oben fotografieren."
  };
  const setPressed = (sel, attr, v) =>
    dlg.querySelectorAll(sel).forEach(b => b.setAttribute("aria-pressed", String(b.dataset[attr] === v)));
  /* Vorschau: Gegenstand hell, Rest blass mit Karomuster */
  function draw() {
    if (!W) return;
    cv.width = W.w;
    cv.height = W.h;
    cx.drawImage(W.c, 0, 0);
    const id = cx.getImageData(0, 0, W.w, W.h),
      D = id.data;
    for (let i = 0; i < W.w * W.h; i++)
      if (!mask[i]) {
        const k = i * 4,
          x = i % W.w,
          y = (i / W.w) | 0,
          chk = ((x >> 3) + (y >> 3)) & 1 ? 235 : 250;
        D[k] = D[k] * 0.25 + chk * 0.75;
        D[k + 1] = D[k + 1] * 0.25 + chk * 0.75;
        D[k + 2] = D[k + 2] * 0.25 + chk * 0.75;
      }
    cx.putImageData(id, 0, 0);
    /* Umriss */
    cx.strokeStyle = "#e8414f";
    cx.lineWidth = Math.max(1, W.w / 400);
    cx.beginPath();
    for (let y = 1; y < W.h - 1; y += 1)
      for (let x = 1; x < W.w - 1; x++) {
        const i = y * W.w + x;
        if (mask[i] && (!mask[i - 1] || !mask[i + 1] || !mask[i - W.w] || !mask[i + W.w])) cx.rect(x, y, 1, 1);
      }
    cx.stroke();
    if (front != null && role === "fahrzeug") {
      const c = centroid();
      if (c) {
        const L = Math.max(W.w, W.h) * 0.18;
        cx.strokeStyle = "#2f6fc0";
        cx.lineWidth = Math.max(3, W.w / 120);
        cx.beginPath();
        cx.moveTo(c[0], c[1]);
        const ex = c[0] + Math.cos(front) * L,
          ey = c[1] + Math.sin(front) * L;
        cx.lineTo(ex, ey);
        cx.stroke();
        cx.beginPath();
        cx.arc(ex, ey, Math.max(5, W.w / 70), 0, 7);
        cx.fillStyle = "#2f6fc0";
        cx.fill();
      }
    }
    const r = render(W, mask, ink, mode === "flach" && q("[data-fill]").checked, bgP);
    const p = q("[data-p]");
    if (r) p.src = r.url;
    q("[data-ok]").disabled = !r;
    msg(r ? "" : "Nichts gefunden. Regler «Hintergrund weg» verschieben, «👆 Objekt antippen» oder mit dem Pinsel malen.");
  }
  function centroid() {
    let sx = 0,
      sy = 0,
      n = 0;
    for (let i = 0; i < W.w * W.h; i++)
      if (mask[i]) {
        sx += i % W.w;
        sy += (i / W.w) | 0;
        n++;
      }
    return n ? [sx / n, sy / n] : null;
  }
  async function cut() {
    if (!W || busy) return;
    busy = true;
    const s = +q("[data-s]").value;
    msg("Einen Moment …");
    await new Promise(r => setTimeout(r, 20));
    try {
      if (mode === "flach") {
        const r = maskFlat(W, s);
        mask = r.mask;
        ink = r.ink;
        bgP = r.bg;
      } else {
        ink = null;
        bgP = null;
        if (!prob) {
          msg("Die Bilderkennung schaut das Foto an …");
          try {
            const t0 = performance.now(),
              ML = await import("./scan-ml.js");
            prob = await ML.saliency(W.c);
            mlZeit = mlMerken(performance.now() - t0, ML.backend());
          } catch (e) {
            prob = false;
          }
        }
        mask = prob ? maskFromProb(prob, W.w, W.h, s) : maskColor(W, s);
      }
    } catch (e) {
      mask = new Uint8Array(W.w * W.h);
    }
    undo = [];
    busy = false;
    draw();
    if (mlZeit && mode !== "flach") {
      const m = q("[data-m]");
      if (m) m.textContent = (m.textContent ? m.textContent + " · " : "") + mlZeit;
    }
  }
  const pt = e => {
    const r = cv.getBoundingClientRect();
    return [Math.round(((e.clientX - r.left) / r.width) * W.w), Math.round(((e.clientY - r.top) / r.height) * W.h)];
  };
  function brush(p, on) {
    const R = Math.round((+q("[data-bs]").value * W.w) / 400);
    for (let dy = -R; dy <= R; dy++)
      for (let dx = -R; dx <= R; dx++) {
        if (dx * dx + dy * dy > R * R) continue;
        const x = p[0] + dx,
          y = p[1] + dy;
        if (x >= 0 && y >= 0 && x < W.w && y < W.h) {
          mask[y * W.w + x] = on ? 1 : 0;
          if (on && ink) ink[y * W.w + x] = 1;
        }
      }
  }
  let drawing = false,
    lastP = null;
  cv.style.touchAction = "none";
  cv.addEventListener("pointerdown", e => {
    if (!W) return;
    e.preventDefault();
    const p = pt(e);
    if (tool === "tap") {
      undo.push(mask.slice());
      mask = tapSelect(W, mask, p[0], p[1]);
      draw();
      return;
    }
    if (tool === "front") {
      const c = centroid();
      if (c) {
        front = Math.atan2(p[1] - c[1], p[0] - c[0]);
        draw();
        msg("Vorne ist markiert (blauer Pfeil).");
      }
      return;
    }
    undo.push(mask.slice());
    drawing = true;
    lastP = p;
    brush(p, tool === "paint");
    draw();
    try {
      cv.setPointerCapture(e.pointerId);
    } catch (er) {
      /* */
    }
  });
  cv.addEventListener("pointermove", e => {
    if (!drawing) return;
    const p = pt(e),
      steps = Math.max(1, Math.ceil(Math.hypot(p[0] - lastP[0], p[1] - lastP[1]) / 3));
    for (let k = 1; k <= steps; k++)
      brush(
        [Math.round(lastP[0] + ((p[0] - lastP[0]) * k) / steps), Math.round(lastP[1] + ((p[1] - lastP[1]) * k) / steps)],
        tool === "paint"
      );
    lastP = p;
    draw();
  });
  ["pointerup", "pointercancel"].forEach(ev =>
    cv.addEventListener(ev, () => {
      drawing = false;
    })
  );
  dlg.querySelectorAll("[data-mode]").forEach(
    b =>
      (b.onclick = () => {
        mode = b.dataset.mode;
        setPressed("[data-mode]", "mode", mode);
        q("[data-tip]").textContent = tips[mode];
        q("[data-wl]").hidden = mode !== "flach";
        cut();
      })
  );
  dlg.querySelectorAll("[data-t]").forEach(
    b =>
      (b.onclick = () => {
        tool = b.dataset.t;
        setPressed("[data-t]", "t", tool);
        if (tool === "front") msg("Tippe auf die Vorderseite des Fahrzeugs.");
      })
  );
  const vf = q("#scFor");
  if (vf)
    vf.onchange = () => {
      q("#scVeh").hidden = +vf.value >= 0;
    };
  dlg.querySelectorAll("[data-r]").forEach(
    b =>
      (b.onclick = () => {
        role = b.dataset.r;
        setPressed("[data-r]", "r", role);
        q("[data-vt]").hidden = role !== "fahrzeug";
        q("[data-t=front]").hidden = role !== "fahrzeug";
        q("[data-pl]").hidden = role !== "ort";
        q("[data-hi]").hidden = role !== "hindernis";
        if (role === "fahrzeug" && front == null) {
          tool = "front";
          setPressed("[data-t]", "t", tool);
          msg("Tippe auf die Vorderseite des Fahrzeugs.");
        }
        draw();
      })
  );
  q("[data-undo]").onclick = () => {
    if (undo.length) {
      mask = undo.pop();
      draw();
    }
  };
  q("[data-reset]").onclick = () => cut();
  q("[data-s]").onchange = () => cut();
  q("[data-fill]").onchange = () => draw();
  dlg.querySelectorAll("[data-f]").forEach(
    inp =>
      (inp.onchange = async () => {
        const f = inp.files && inp.files[0];
        if (!f) return;
        try {
          const img = await loadImage(f);
          W = work(img);
          prob = null;
          front = null;
          q(".scanprev").hidden = false;
          await cut();
        } catch (e) {
          msg("Das Bild konnte nicht geöffnet werden.");
        }
      })
  );
  q("[data-ok]").onclick = () => {
    if (!W) return;
    const r = render(W, mask, ink, mode === "flach" && q("[data-fill]").checked, bgP);
    if (!r) return;
    if (role === "fahrzeug" && front == null) {
      tool = "front";
      setPressed("[data-t]", "t", tool);
      msg("Zuerst antippen, wo beim Fahrzeug vorne ist.");
      return;
    }
    if (role === "ort" && !q("#scPl")) {
      msg("Zuerst einen Ort setzen, dann das Bild für den Ort einscannen.");
      return;
    }
    const deg = front == null ? 0 : Math.round((front * 180) / Math.PI);
    onDone({
      url: r.url,
      name: q("[data-n]").value.trim(),
      role,
      veh: role === "fahrzeug" ? q("#scVeh").value : null,
      target: role === "fahrzeug" && q("#scFor") ? +q("#scFor").value : -1,
      place: role === "ort" && q("#scPl") ? q("#scPl").value : null,
      front: deg,
      mode
    });
    close();
  };
}
