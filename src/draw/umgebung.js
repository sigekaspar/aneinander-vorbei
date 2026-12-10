/* Umgebung im Stil der Strassenwelt (Wunsch 10.12.2026) für Schiene, Wasser und Luft:
   Bäume und Wäldchen, Felder, Wiese mit Grasbüscheln und Häuser bei den Orten – von Hand gezeichnet (rough.js wie die Strasse).
   Nichts liegt auf Gleisen, Wasser, Pisten oder auf den Namen.
   o: { L (Level mit size/origin), K (Grösse einer Kachel in Zeichen-Einheiten), frei(x, y, r) → Platz frei?, orte: [[name, x, y]], dicht (0–1) } */
import { el, pen, tree, roofTop, shape } from "./pen.js";

/* ruhiges, wiederholbares Zufallsrauschen (gleiche Karte → gleiche Landschaft) */
const hash = (x, y, s = 0) => {
  let h = (Math.imul(Math.floor(x) | 0, 374761393) + Math.imul(Math.floor(y) | 0, 668265263) + Math.imul(s, 2246822519)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const glatt = t => t * t * (3 - 2 * t);
function rauschen(x, y, s) {
  const x0 = Math.floor(x),
    y0 = Math.floor(y),
    fx = glatt(x - x0),
    fy = glatt(y - y0);
  const a = hash(x0, y0, s),
    b = hash(x0 + 1, y0, s),
    c = hash(x0, y0 + 1, s),
    d = hash(x0 + 1, y0 + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

/* Wie weit ist (x, y) von einer Linie entfernt? */
export function abstandZuLinien(linien) {
  const seg = [];
  for (const pts of linien)
    for (let k = 1; k < pts.length; k++) seg.push([pts[k - 1][0], pts[k - 1][1], pts[k][0], pts[k][1], pts.breite || 0]);
  return (x, y) => {
    let m = Infinity;
    for (const [ax, ay, bx, by, w] of seg) {
      const dx = bx - ax,
        dy = by - ay,
        l2 = dx * dx + dy * dy || 1,
        t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)),
        d = Math.hypot(x - ax - t * dx, y - ay - t * dy) - w / 2;
      if (d < m) m = d;
    }
    return m;
  };
}

export function landschaft(svg, parent, o) {
  const { L, K } = o,
    [ox, oy] = L.origin || [0, 0],
    [W, H] = L.size,
    s = K / 150,
    g = el("g", { class: "umgebung", "pointer-events": "none" }, parent);
  pen(svg);
  const dicht = o.dicht ?? 1;
  const nameFrei = (x, y, r) =>
    !(o.namen || []).some(
      ([n, nx, ny, sz]) => Math.abs(x - nx) < String(n).length * (sz || 9) * 0.35 + r && Math.abs(y - ny) < (sz || 9) * 0.9 + r
    );
  const frei = (x, y, r) => o.frei(x, y, r) && nameFrei(x, y, r);
  /* Häuser bei den Orten: ein kleines Dorf auf der freien Seite */
  const hausPlatz = [];
  for (const [, x, y] of o.orte || []) {
    let n = 0;
    for (let k = 0; k < 14 && n < 3; k++) {
      const a = hash(x, y, k) * Math.PI * 2,
        d = K * (0.45 + hash(y, x, k) * 0.5),
        hx = x + Math.cos(a) * d,
        hy = y + Math.sin(a) * d,
        w = K * (0.2 + hash(k, x, 3) * 0.08),
        h = K * (0.14 + hash(k, y, 4) * 0.06);
      if (hx - w / 2 < ox || hy - h / 2 < oy || hx + w / 2 > ox + W || hy + h / 2 > oy + H) continue;
      if (!frei(hx, hy, Math.max(w, h) * 0.7) || hausPlatz.some(([px, py, pr]) => Math.hypot(px - hx, py - hy) < pr + Math.max(w, h) * 0.7))
        continue;
      hausPlatz.push([hx, hy, Math.max(w, h) * 0.7]);
      const hg = el(
        "g",
        { transform: `translate(${(hx - w / 2).toFixed(1)} ${(hy - h / 2).toFixed(1)}) scale(${(K / 150).toFixed(3)})` },
        g
      );
      roofTop(hg, 0, 0, w / s, h / s, ["#ff5a4e", "#c9c9c9", "#e8a05a", "#b06a4a"][Math.floor(hash(hx, hy, 9) * 4)]);
      n++;
    }
  }
  const besetzt = (x, y, r) => hausPlatz.some(([px, py, pr]) => Math.hypot(px - x, py - y) < pr + r);
  /* Felder: grosse ruhige Flächen mit Furchen (wie ein Acker von oben) */
  const step = K / 2;
  for (let y = oy + step / 2; y < oy + H; y += step)
    for (let x = ox + step / 2; x < ox + W; x += step) {
      const n = rauschen(x / (K * 1.6), y / (K * 1.6), 3);
      if (n < 0.7 || hash(x, y, 5) > 0.3 * dicht) continue;
      const w = K * 0.8,
        h = K * 0.55;
      if (!frei(x, y, Math.max(w, h) * 0.6) || besetzt(x, y, w)) continue;
      const fg = el("g", { transform: `translate(${(x - w / 2).toFixed(1)} ${(y - h / 2).toFixed(1)}) scale(${s.toFixed(3)})` }, g);
      const col = ["#efe2a6", "#dfeab3", "#e9d9b8"][Math.floor(hash(x, y, 6) * 3)];
      shape(fg, "rectangle", [0, 0, w / s, h / s], col, { sw: 0.8, ang: hash(x, y, 7) > 0.5 ? 0 : 90, gap: 6, fw: 1.4 });
      hausPlatz.push([x, y, Math.max(w, h) * 0.55]);
    }
  /* Bäume: Wäldchen dort, wo das Rauschen hoch ist, sonst einzelne */
  const ts = K / 5;
  for (let y = oy + ts / 2; y < oy + H; y += ts)
    for (let x = ox + ts / 2; x < ox + W; x += ts) {
      const jx = x + (hash(x, y, 1) - 0.5) * ts * 0.9,
        jy = y + (hash(y, x, 2) - 0.5) * ts * 0.9,
        n = rauschen(jx / (K * 1.1), jy / (K * 1.1), 1),
        p = n > 0.6 ? 0.7 : n > 0.45 ? 0.1 : 0.03;
      if (hash(jx, jy, 8) > p * dicht) continue;
      const sc = s * (0.7 + hash(jx, jy, 11) * 0.35),
        r = 22 * sc;
      if (jx - r < ox || jy - r < oy || jx + r > ox + W || jy + r > oy + H) continue;
      if (!frei(jx, jy, r + K * 0.04) || besetzt(jx, jy, r)) continue;
      const tg = el("g", { transform: `translate(${jx.toFixed(1)} ${jy.toFixed(1)}) scale(${sc.toFixed(3)})` }, g);
      tree(tg, 0, 0, 1, hash(jx, jy, 12) > 0.75 ? 1 : 0);
      hausPlatz.push([jx, jy, r * 0.75]);
    }
  /* Grasbüschel auf der Wiese */
  const gs = K / 3;
  for (let y = oy + gs / 2; y < oy + H; y += gs)
    for (let x = ox + gs / 2; x < ox + W; x += gs) {
      if (hash(x, y, 13) > 0.22 * dicht) continue;
      const jx = x + (hash(x, y, 14) - 0.5) * gs,
        jy = y + (hash(x, y, 15) - 0.5) * gs,
        a = K * 0.035;
      if (!frei(jx, jy, a * 2) || besetzt(jx, jy, a * 2)) continue;
      el(
        "path",
        {
          d: `M${jx - a} ${jy + a} l${a * 0.5} ${-a * 1.6} l${a * 0.5} ${a * 1.6} m0 0 l${a * 0.5} ${-a * 1.3} l${a * 0.5} ${a * 1.3}`,
          fill: "none",
          stroke: "#7fb36a",
          "stroke-width": K * 0.012,
          "stroke-linecap": "round",
          "stroke-linejoin": "round"
        },
        g
      );
    }
  return g;
}
