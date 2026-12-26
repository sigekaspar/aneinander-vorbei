/* Zeichnet die ruhenden Schichten grosser Karten im Hintergrund (Web Worker) als Bildkacheln.
   Nachrichten hinein: {art:"liste", liste, bilder, schrift} einmal pro Karte, {art:"bild", nr, x, y, w, h, px, py} pro Bildkachel.
   Heraus: {nr, bild: ImageBitmap}. Die Liste entsteht in welt-kartenbild.js aus der fertigen SVG-Zeichnung. */
let liste = [],
  bilder = {},
  bereit = Promise.resolve();

/* Umriss eines Pfads, grosszügig: Stützpunkte zählen mit, Bögen mit ihrem Radius */
const ZAHLEN = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };
function umriss(d) {
  const T = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) || [];
  let k = 0,
    x = 0,
    y = 0,
    sx = 0,
    sy = 0,
    b = "M",
    x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9;
  const nimm = (a, c, r = 0) => {
    if (a - r < x0) x0 = a - r;
    if (a + r > x1) x1 = a + r;
    if (c - r < y0) y0 = c - r;
    if (c + r > y1) y1 = c + r;
  };
  while (k < T.length) {
    if (/[a-zA-Z]/.test(T[k])) b = T[k++];
    const l = b.toLowerCase(),
      rel = l === b,
      n = ZAHLEN[l];
    if (l === "z") {
      x = sx;
      y = sy;
      continue;
    }
    const v = T.slice(k, k + n).map(Number);
    if (v.length < n) break;
    k += n;
    const ox = rel ? x : 0,
      oy = rel ? y : 0;
    if (l === "h") x = ox + v[0];
    else if (l === "v") y = oy + v[0];
    else if (l === "a") {
      nimm(x, y, 2 * Math.max(v[0], v[1]));
      x = ox + v[5];
      y = oy + v[6];
    } else {
      for (let j = 0; j < n; j += 2) nimm(ox + v[j], oy + v[j + 1]);
      x = ox + v[n - 2];
      y = oy + v[n - 1];
    }
    nimm(x, y);
    if (l === "m") {
      sx = x;
      sy = y;
      b = rel ? "l" : "L";
    }
  }
  return [x0, y0, x1, y1];
}
/* Grenzen in Kartenkoordinaten, mit Strichbreite und Drehung */
function grenzen(o) {
  let [a, b, c, d] =
    o.t === "p"
      ? umriss(o.d)
      : o.t === "t"
        ? [o.x - o.gr * o.s.length * 0.7, o.y - o.gr * 1.2, o.x + o.gr * o.s.length * 0.7, o.y + o.gr * 0.5]
        : [o.x, o.y, o.x + o.w, o.y + o.h];
  const r = (o.st ? o.sw || 1 : 0) + 1;
  ((a -= r), (b -= r), (c += r), (d += r));
  if (!o.m) return [a, b, c, d];
  const M = o.m,
    P = [
      [a, b],
      [c, b],
      [c, d],
      [a, d]
    ].map(([x, y]) => [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]]);
  return [Math.min(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[0])), Math.max(...P.map(p => p[1]))];
}
function zeichne({ x, y, w, h, px, py }) {
  const f = new OffscreenCanvas(px, py),
    g = f.getContext("2d", { willReadFrequently: true }) /* rechnet ohne Grafikspeicher, davon haben Handys wenig */,
    kx = px / w,
    ky = py / h;
  liste.forEach(o => {
    const B = o.B;
    if (B[0] > x + w || B[2] < x || B[1] > y + h || B[3] < y) return;
    /* was kleiner als ein halber Bildpunkt wäre, sieht man nicht */
    if (o.t === "t" && o.gr * kx < 1.5) return;
    g.setTransform(kx, 0, 0, ky, -x * kx, -y * ky);
    if (o.m) g.transform(...o.m);
    g.globalAlpha = o.o;
    if (o.t === "b") {
      if (bilder[o.b]) g.drawImage(bilder[o.b], o.x, o.y, o.w, o.h);
      return;
    }
    if (o.st) {
      g.strokeStyle = o.st;
      g.lineWidth = o.sw;
      g.lineCap = o.cap;
      g.lineJoin = o.join;
      g.setLineDash(o.da);
    }
    if (o.t === "t") {
      g.font = `${o.fett} ${o.gr}px ${o.fam}`;
      g.textAlign = o.an;
      if (o.st && o.vor) g.strokeText(o.s, o.x, o.y);
      if (o.f) ((g.fillStyle = o.f), g.fillText(o.s, o.x, o.y));
      if (o.st && !o.vor) g.strokeText(o.s, o.x, o.y);
      return;
    }
    const P = o.P || (o.P = new Path2D(o.d));
    if (o.f) ((g.fillStyle = o.f), g.fill(P, o.regel));
    if (o.st) g.stroke(P);
  });
  return f.transferToImageBitmap();
}
self.onmessage = e => {
  const q = e.data;
  if (q.art === "liste") {
    liste = q.liste;
    bilder = q.bilder;
    liste.forEach(o => (o.B = grenzen(o)));
    bereit = Promise.all(
      q.schrift.map(s =>
        new FontFace(s.fam, s.src, { weight: s.fett })
          .load()
          .then(f => self.fonts.add(f))
          .catch(() => {})
      )
    );
    return;
  }
  bereit.then(() => {
    let bild = null;
    try {
      bild = zeichne(q);
    } catch (e) {
      /* null: Die Seite zeigt an dieser Stelle das Bild der ganzen Karte */
    }
    self.postMessage({ nr: q.nr, bild }, bild ? [bild] : []);
  });
};
