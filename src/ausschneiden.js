/* Aneinander vorbei · Zeichnungen und Ausgeschnittenes sauber vom Papier trennen (für scan.js)
   Bild B = { w, h, d } (RGBA). Ein Kreis (vom Finger gezogen) sagt, was gemeint ist; ohne Kreis wird das Grösste genommen.
   1. Papier schätzen: glatte Felder, die mit dem Papier am Kreis zusammenhängen, dazwischen ergänzt. So stören Licht und Schatten nicht.
   2. Striche: was dunkler oder farbiger ist als das Papier an dieser Stelle.
   3. Fläche: was vom Kreis her nicht erreichbar ist. Lücken im Umriss werden dabei überbrückt.
   4. Was über den Kreis hinausgeht (Tisch, Linien, Nachbarn), fällt weg.
   5. Mit etwas weissem Rand und runder Kante ausschneiden, wie mit der Schere. */

/* Abstand zum nächsten Punkt mit m = 1 (genau, zwei Durchgänge nach Felzenszwalb), im Quadrat */
export function abstand(m, w, h) {
  const n = Math.max(w, h),
    f = new Float64Array(n),
    v = new Int32Array(n),
    z = new Float64Array(n + 1),
    D = new Float32Array(w * h),
    INF = 1e9;
  const zeile = (len, lies, setze) => {
    let k = 0;
    for (let q = 0; q < len; q++) f[q] = lies(q);
    v[0] = 0;
    z[0] = -INF;
    z[1] = INF;
    for (let q = 1; q < len; q++) {
      let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) {
        k--;
        s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      }
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < len; q++) {
      while (z[k + 1] < q) k++;
      setze(q, (q - v[k]) * (q - v[k]) + f[v[k]]);
    }
  };
  for (let x = 0; x < w; x++)
    zeile(
      h,
      y => (m[y * w + x] ? 0 : 1e7),
      (y, a) => (D[y * w + x] = a)
    );
  for (let y = 0; y < h; y++)
    zeile(
      w,
      x => D[y * w + x],
      (x, a) => (D[y * w + x] = a)
    );
  return D;
}
const dick = (m, w, h, r) => abstand(m, w, h).map(a => (a <= r * r ? 1 : 0));
const nicht = m => m.map(a => (a ? 0 : 1));
const duenn = (m, w, h, r) => nicht(dick(nicht(m), w, h, r));

/* von den Startpunkten aus alles Freie erreichen */
function fluten(start, frei, w, h) {
  const o = new Uint8Array(w * h),
    st = new Int32Array(w * h);
  let top = 0;
  const hin = p => {
    if (!o[p] && frei[p]) {
      o[p] = 1;
      st[top++] = p;
    }
  };
  for (let i = 0; i < w * h; i++) if (start[i]) hin(i);
  while (top) {
    const p = st[--top],
      x = p % w;
    if (x) hin(p - 1);
    if (x < w - 1) hin(p + 1);
    if (p >= w) hin(p - w);
    if (p < w * (h - 1)) hin(p + w);
  }
  return o;
}
/* zusammenhängende Stücke: [{ n, rand, i }] und Nummer pro Punkt */
export function stuecke(m, w, h, rand) {
  const nr = new Int32Array(w * h),
    st = new Int32Array(w * h),
    L = [null];
  for (let s = 0; s < w * h; s++) {
    if (!m[s] || nr[s]) continue;
    const k = { n: 0, rand: 0 };
    let top = 0;
    st[top++] = s;
    nr[s] = L.length;
    while (top) {
      const p = st[--top],
        x = p % w;
      k.n++;
      if (rand?.[p]) k.rand++;
      for (const q of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w])
        if (q >= 0 && q < w * h && m[q] && !nr[q]) {
          nr[q] = L.length;
          st[top++] = q;
        }
    }
    L.push(k);
  }
  return { nr, L };
}
/* weich zeichnen (dreimal Quadrat, fast wie Gauss) */
export function weich(v, w, h, r) {
  let a = Float32Array.from(v),
    b = new Float32Array(w * h);
  if (r < 1) return a;
  for (let k = 0; k < 3; k++)
    for (const quer of [true, false]) {
      const [A, L, s, t] = quer ? [h, w, 1, w] : [w, h, w, 1],
        T = 1 / (2 * r + 1);
      for (let j = 0; j < A; j++) {
        const o = j * t,
          an = i => a[o + Math.max(0, Math.min(L - 1, i)) * s];
        let sum = 0;
        for (let i = -r; i <= r; i++) sum += an(i);
        for (let i = 0; i < L; i++) {
          b[o + i * s] = sum * T;
          sum += an(i + r + 1) - an(i - r);
        }
      }
      [a, b] = [b, a];
    }
  return a;
}
const hell = (d, k) => 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2];

/* Fläche im Kreis (Vieleck in Bildpunkten) */
export function imKreis(P, w, h) {
  const m = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const X = [];
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [ax, ay] = P[i],
        [bx, by] = P[j];
      if (ay > y !== by > y) X.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
    }
    X.sort((a, b) => a - b);
    for (let k = 0; k + 1 < X.length; k += 2)
      for (let x = Math.max(0, Math.ceil(X[k])); x <= Math.min(w - 1, X[k + 1]); x++) m[y * w + x] = 1;
  }
  return m;
}

/* Papier an jeder Stelle: { P: RGB pro Punkt, rausch } */
function papier({ w, h, d }, innen, kreis) {
  const c = Math.max(6, Math.round(Math.max(w, h) / 110)),
    W = Math.ceil(w / c),
    H = Math.ceil(h / c),
    F = [];
  for (let Y = 0; Y < H; Y++)
    for (let X = 0; X < W; X++) {
      const L = [],
        s = [0, 0, 0];
      let dazu = 0;
      for (let y = Y * c; y < Math.min(h, Y * c + c); y++)
        for (let x = X * c; x < Math.min(w, X * c + c); x++) {
          const k = (y * w + x) * 4;
          L.push(hell(d, k));
          s[0] += d[k];
          s[1] += d[k + 1];
          s[2] += d[k + 2];
          dazu += innen[y * w + x];
        }
      const n = L.length,
        mitte = L.reduce((a, b) => a + b) / n,
        st = Math.sqrt(L.reduce((a, b) => a + (b - mitte) ** 2, 0) / n),
        l = Math.max(1, mitte);
      F.push({ l, st: st / l, rgb: s.map(a => a / n), q: s.map(a => a / n / l), da: dazu > 0, rand: dazu > 0 && dazu < n });
    }
  const da = F.filter(f => f.da),
    glatt = da.map(f => f.st).sort((a, b) => a - b),
    ruhig = Math.max(0.012, Math.min(0.05, glatt[Math.floor(glatt.length * 0.3)] * 1.9)),
    fern = (a, b) => Math.hypot(a.q[0] - b.q[0], a.q[1] - b.q[1], a.q[2] - b.q[2]);
  const nb = j => [j % W ? j - 1 : -1, j % W < W - 1 ? j + 1 : -1, j - W, j + W].filter(q => q >= 0 && q < W * H);
  /* glatte Felder, die weich ineinander übergehen, gehören zusammen; das Papier ist die Gruppe am Kreis (sonst die grösste helle) */
  const gr = new Int32Array(W * H),
    G = [];
  F.forEach((f, j0) => {
    if (gr[j0] || !f.da || f.st > ruhig) return;
    const g = { n: 0, l: 0, rand: 0, F: [] },
      st = [j0];
    gr[j0] = G.push(g);
    while (st.length) {
      const j = st.pop(),
        a = F[j];
      g.n++;
      g.l += a.l;
      g.F.push(j);
      if (a.rand) g.rand++;
      for (const q of nb(j)) {
        const b = F[q];
        if (!gr[q] && b.da && b.st <= ruhig && Math.abs(a.l - b.l) < 0.09 * a.l && fern(a, b) < 0.05) {
          gr[q] = gr[j0];
          st.push(q);
        }
      }
    }
  });
  if (!G.length) return null;
  const wert = g => (kreis ? g.rand * 6 + g.n * 0.3 : g.n) * (g.l / g.n + 20) ** 2,
    best = G.reduce((a, b) => (wert(b) > wert(a) ? b : a)),
    med = L => L.sort((a, b) => a - b)[L.length >> 1],
    ton = { q: [0, 1, 2].map(k => med(best.F.map(j => F[j].q[k]))) },
    hl = med(best.F.map(j => F[j].l)),
    /* andere glatte Flächen mit gleichem Farbton (jenseits eines Strichs oder Schattens) sind auch Papier */
    ok = F.map((f, j) => gr[j] > 0 && fern(f, ton) < 0.055 && (G[gr[j] - 1] === best || (f.l > hl * 0.5 && f.l < hl * 1.35)));
  const wo = ok.map(a => a),
    V = F.map(f => f.rgb.slice());
  /* Lücken ergänzen: grob von aussen füllen, dann glätten */
  const da2 = ok.slice();
  for (let lauf = 0; lauf < W + H; lauf++) {
    const neu = [];
    V.forEach((v, j) => {
      if (da2[j]) return;
      const N = nb(j).filter(q => da2[q]);
      if (N.length) neu.push([j, [0, 1, 2].map(k => N.reduce((s, q) => s + V[q][k], 0) / N.length)]);
    });
    if (!neu.length) break;
    for (const [j, v] of neu) {
      V[j] = v;
      da2[j] = true;
    }
  }
  for (let lauf = 0; lauf < 150; lauf++)
    V.forEach((v, j) => {
      if (wo[j]) return;
      const N = nb(j);
      for (let k = 0; k < 3; k++) v[k] = N.reduce((s, q) => s + V[q][k], 0) / N.length;
    });
  const P = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++) {
    const fy = Math.max(0, Math.min(H - 1, (y + 0.5) / c - 0.5)),
      Y = Math.min(H - 2, fy | 0),
      ty = H > 1 ? fy - Y : 0;
    for (let x = 0; x < w; x++) {
      const fx = Math.max(0, Math.min(W - 1, (x + 0.5) / c - 0.5)),
        X = Math.min(W - 2, fx | 0),
        tx = fx - X,
        j = Y * W + X;
      for (let k = 0; k < 3; k++)
        P[(y * w + x) * 3 + k] = (V[j][k] * (1 - tx) + V[j + 1][k] * tx) * (1 - ty) + (V[j + W][k] * (1 - tx) + V[j + W + 1][k] * tx) * ty;
    }
  }
  const R = best.F.map(j => F[j].st);
  return { P, rausch: med(R), sicher: i => ok[((((i / w) | 0) / c) | 0) * W + (((i % w) / c) | 0)] };
}

/* die Farbe, die in der Mitte des Kreises am meisten vorkommt, und alles, was so aussieht */
function einfarbig(K, strich, innen, w, h, gross, f) {
  const kern = duenn(strich, w, h, Math.max(2, gross * 0.006)),
    n = w * h,
    Z = new Map();
  let sx = 0,
    sy = 0,
    z = 0;
  for (let i = 0; i < n; i++)
    if (innen[i]) {
      sx += i % w;
      sy += (i / w) | 0;
      z++;
    }
  const R = z / Math.PI,
    wohin = i => K.map(k => Math.min(15, (k[i] * 12) | 0)),
    schl = a => a[0] * 256 + a[1] * 16 + a[2];
  for (let i = 0; i < n; i += 2)
    if (kern[i]) {
      const g = Math.exp((-2.5 * (((i % w) - sx / z) ** 2 + (((i / w) | 0) - sy / z) ** 2)) / R),
        k = schl(wohin(i));
      Z.set(k, (Z.get(k) || 0) + g);
    }
  if (!Z.size) return null;
  const top = [...Z].reduce((a, b) => (b[1] > a[1] ? b : a))[0],
    s = [0, 0, 0];
  let c = 0;
  for (let i = 0; i < n; i += 2)
    if (kern[i] && schl(wohin(i)) === top) {
      for (let k = 0; k < 3; k++) s[k] += K[k][i];
      c++;
    }
  const F = s.map(a => a / c),
    /* gegen das Papier abwägen: im Farbton näher bei dieser Farbe als bei Weiss, die Helligkeit zählt weniger (Falten, Licht) */
    ton = (r, g, b) => {
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      return [r - l, g - l, b - l, l * 0.35];
    },
    T = ton(...F),
    W = ton(1, 1, 1),
    weit = Math.hypot(...T.map((a, k) => a - W[k])),
    m = new Uint8Array(n),
    G = K.map(k => weich(k, w, h, 1));
  for (let i = 0; i < n; i++) {
    if (!innen[i]) continue;
    const t = ton(G[0][i], G[1][i], G[2][i]),
      a = Math.hypot(...t.map((a, k) => a - T[k])),
      b = Math.hypot(...t.map((a, k) => a - W[k]));
    m[i] = a * f < b && a < Math.max(0.12, weit * 0.75) ? 1 : 0;
  }
  const r = Math.max(1.5, gross * 0.0035);
  return dick(duenn(m, w, h, r), w, h, r);
}

/* staerke 0..100: höher = mehr weg. schnitt: etwas Ausgeschnittenes aus farbigem Papier. Ergebnis { maske, P } oder null */
export function trennen(B, kreis, staerke = 50, schnitt = false) {
  const { w, h, d } = B,
    n = w * h,
    gross = Math.max(w, h),
    /* der Kreis darf die Zeichnung etwas streifen */
    innen = kreis ? dick(imKreis(kreis, w, h), w, h, gross * 0.035) : new Uint8Array(n).fill(1);
  const pa = papier(B, innen, !!kreis);
  if (!pa) return null;
  const { P, rausch } = pa,
    u = new Float32Array(n),
    q = new Float32Array(n);
  /* leicht geglättet vergleichen, damit das Bildrauschen nicht zählt */
  const K = [0, 1, 2].map(k => {
    const v = new Float32Array(n);
    for (let i = 0; i < n; i++) v[i] = d[i * 4 + k] / Math.max(12, P[i * 3 + k]);
    return v;
  });
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x,
        s = [0, 0, 0];
      let z = 0;
      for (let b = Math.max(0, y - 1); b <= Math.min(h - 1, y + 1); b++)
        for (let a = Math.max(0, x - 1); a <= Math.min(w - 1, x + 1); a++, z++) for (let k = 0; k < 3; k++) s[k] += K[k][b * w + a];
      const [r, g, bl] = s.map(a => a / z),
        l = 0.299 * r + 0.587 * g + 0.114 * bl;
      u[i] = 1 - l;
      q[i] = (Math.max(r, g, bl) - Math.min(r, g, bl)) * Math.min(1, l * 2);
    }
  const f = 1.7 ** ((staerke - 50) / 25),
    hoch = Math.max(0.1, rausch * 4) * f,
    tief = Math.max(0.055, rausch * 2.4) * f,
    fh = Math.max(0.13, rausch * 4) * f,
    ft = Math.max(0.085, rausch * 3) * f,
    kann = new Uint8Array(n),
    sicher = new Uint8Array(n);
  for (let i = 0; i < n; i++)
    if (innen[i]) {
      kann[i] = u[i] > tief || u[i] < -0.22 || q[i] > ft ? 1 : 0;
      sicher[i] = u[i] > hoch || u[i] < -0.3 || q[i] > fh ? 1 : 0;
    }
  let strich = fluten(sicher, kann, w, h);
  /* Körnchen weg */
  const kl = stuecke(strich, w, h),
    min = Math.max(12, (gross / 220) ** 2 * 2);
  strich = strich.map((a, i) => (a && kl.L[kl.nr[i]].n >= min ? 1 : 0));
  /* Rand: Kreislinie oder Bildrand */
  const rand = new Uint8Array(n);
  const aussenAb = abstand(nicht(innen), w, h),
    br = Math.max(2, gross / 300);
  for (let i = 0; i < n; i++) {
    const x = i % w,
      y = (i / w) | 0;
    if (innen[i] && (aussenAb[i] <= br * br || x < br || y < br || x >= w - br || y >= h - br)) rand[i] = 1;
  }
  const flaeche = (S, knapp) => {
    const zu = r => {
      const wand = dick(S, w, h, r),
        frei = wand.map((a, i) => (a || !innen[i] ? 0 : 1)),
        start = rand.map((a, i) => (a || (pa.sicher(i) && !kreis && rand[i]) ? 1 : 0)),
        weg = fluten(start, frei, w, h);
      /* um den Strich zurück nach innen, aber den Strich selber behalten */
      const m = duenn(
        weg.map((a, i) => (a || !innen[i] ? 0 : 1)),
        w,
        h,
        r
      );
      return m.map((a, i) => (a || S[i] ? 1 : 0));
    };
    const zahl = m => m.reduce((a, b) => a + b, 0);
    let r = Math.max(1.5, gross * 0.004),
      m = zu(r),
      z = zahl(m);
    /* Lücken im Umriss: grösser überbrücken lohnt sich nur, wenn sich dadurch eine richtige Fläche schliesst */
    for (const t of knapp ? [] : [0.009, 0.016, 0.026]) {
      const m2 = zu(gross * t),
        z2 = zahl(m2);
      if (z2 > z * 1.3) {
        m = m2;
        z = z2;
        r = gross * t;
      }
    }
    return m;
  };
  /* das Gemeinte: die grösste Fläche, die nicht am Rand klebt; Kleines gleich daneben (Augen, Rauch, Räder) bleibt dabei */
  const waehle = m => {
    const { nr, L } = stuecke(m, w, h, rand),
      wert = s => s.n * (s.rand ? 0.15 : 1);
    let best = 0;
    L.forEach((s, k) => {
      if (s && (!best || wert(s) > wert(L[best]))) best = k;
    });
    if (!best) return null;
    const nah = dick(
      nr.map(k => (k === best ? 1 : 0)),
      w,
      h,
      gross * 0.06
    );
    L.forEach(s => s && (s.nah = 0));
    m.forEach((a, i) => a && nah[i] && L[nr[i]].nah++);
    const gut = L.map((s, k) => s && (k === best || (!s.rand && s.n > L[best].n * 0.002 && s.nah > (kreis ? 0 : s.n * 0.5))));
    return { m: m.map((a, i) => (a && gut[nr[i]] ? 1 : 0)), n: L[best].n, rand: L[best].rand };
  };
  if (schnitt) {
    const m = einfarbig(K, strich, innen, w, h, gross, f);
    const b = m && waehle(m);
    if (b) {
      /* der dunkle Rand (Bleistift, Schnittkante) gehört dazu, Beschriftung in der Mitte auch */
      const r = Math.max(2, gross * 0.005),
        nah = dick(b.m, w, h, r),
        voll = flaeche(
          b.m.map((s, i) => (s || (strich[i] && nah[i]) ? 1 : 0)),
          true
        );
      return { maske: duenn(dick(voll, w, h, r), w, h, r), P, innen };
    }
  }
  let a = waehle(flaeche(strich));
  if (!a) return null;
  if (a.rand) {
    const r = Math.max(2.5, gross * 0.009),
      kern = duenn(strich, w, h, r),
      b = waehle(kern),
      huelle = b && flaeche(dick(b.m, w, h, r * 1.5), true).reduce((x, y) => x + y, 0);
    if (b && !b.rand && b.n > a.n * 0.1 && b.n > huelle * 0.45) {
      /* Ausgeschnittenes auf bemaltem Papier: nur der dicke Kern zählt, Linien darunter fallen weg */
      const nah = dick(b.m, w, h, r * 0.7);
      a = waehle(
        flaeche(
          strich.map((s, i) => (s && nah[i] ? 1 : 0)),
          true
        )
      );
    } else {
      /* Linien, die von aussen bis zur Zeichnung laufen: dünne Stücke am Rand abschneiden */
      const voll = dick(duenn(a.m, w, h, r), w, h, r * 1.3),
        rest = a.m.map((s, i) => (s && !voll[i] ? 1 : 0)),
        { nr, L } = stuecke(rest, w, h, rand),
        c = waehle(a.m.map((s, i) => (s && !(rest[i] && L[nr[i]].rand) ? 1 : 0)));
      if (c && c.n > a.n * 0.3) a = c;
    }
  }
  return { maske: a.m, P, innen };
}

/* sauberes Bild: RGBA in Bildgrösse, Papier reinweiss, Farben ohne Schatten, runde Schnittkante. schere = weisser Rand (Anteil) */
export function saeubern(B, T, schere = 0.014) {
  const { w, h, d } = B,
    n = w * h,
    { maske, P } = T;
  let x0 = w,
    x1 = 0,
    y0 = h,
    y1 = 0;
  for (let i = 0; i < n; i++)
    if (maske[i]) {
      const x = i % w,
        y = (i / w) | 0;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  if (x1 - x0 < 8 && y1 - y0 < 8) return null;
  const g = Math.max(x1 - x0, y1 - y0),
    rs = Math.max(1, Math.round(g * 0.006)),
    /* Schere: erst breiter, dann rund glätten */
    r = Math.max(1.5, g * schere),
    ab = abstand(maske, w, h),
    rund = weich(
      ab.map(a => (a <= r * r ? 1 : 0)),
      w,
      h,
      rs
    ),
    da = weich(
      ab.map(a => (a <= 2 ? 1 : 0)),
      w,
      h,
      1
    ),
    kante = 0.5 / Math.max(1, rs),
    o = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) {
    const al = Math.max(0, Math.min(1, (rund[i] - 0.5) / kante + 0.5));
    if (!al) continue;
    /* blasses Papier wird weiss, blasse Farbe bleibt Farbe */
    let weiss = 1;
    if (P) {
      const v = [0, 1, 2].map(k => d[i * 4 + k] / Math.max(12, P[i * 3 + k]));
      weiss = 0.86 + 0.14 * Math.min(1, (Math.max(...v) - Math.min(...v)) / 0.12);
    }
    for (let k = 0; k < 3; k++) {
      const v = P ? d[i * 4 + k] / Math.max(12, P[i * 3 + k]) : d[i * 4 + k] / 255,
        s = P ? Math.max(0, Math.min(1, (v - 0.04) / weiss)) : v;
      o[i * 4 + k] = 255 * (1 - da[i] * (1 - s));
    }
    o[i * 4 + 3] = 255 * al;
  }
  const p = Math.ceil(r + rs * 3 + 2);
  return { o, box: [Math.max(0, x0 - p), Math.max(0, y0 - p), Math.min(w - 1, x1 + p), Math.min(h - 1, y1 + p)] };
}
