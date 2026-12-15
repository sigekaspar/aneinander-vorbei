/* Landschaft der Flugwelt im Stil der gezeichneten Flugkarte (Foto 15.12.2026, Vorlage für die Flugwelt):
   See blau mit geschwungenen Strichen, Land grün schraffiert, gelbes Ufer, Inseln mit Strand, schwarze Stadt,
   dazu Fische und Boote als Verzierung. Rechnet nur mit Zahlen; zeichnet in ein SVG (el aus pen.js).
   G: { zeilen: ["LLWW…"], inseln: [[x, y, rx, ry]], deko: [[art, x, y, grösse]], k: Grösse einer Kachel, o: [x, y] der Ecke }
   Zeichen: L Land, W See, T tiefer See, S Stadt, F dichter Wald, P Punkte (Kies/Steine). */
import { el } from "./pen.js";

export const FARBE = {
  wasser: "#cfe9f6",
  wasserStrich: "#3aa3d4",
  tief: "#8fcbe8",
  land: "#dcefd0",
  landStrich: "#2f9a55",
  wald: "#9fd1a4",
  ufer: "#f3d54e",
  stadt: "#2a2a2a"
};

const hash = (a, b, s = 0) => {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(s, 2246822519)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/* Muster: geschwungene Filzstift-Striche wie auf dem Papier */
export function muster(defs, id, grund, strich, art) {
  const p = el("pattern", { id, width: 60, height: 60, patternUnits: "userSpaceOnUse" }, defs);
  el("rect", { width: 60, height: 60, fill: grund }, p);
  const d =
    art === "wasser"
      ? "M-4 14 Q30 2 64 14 M-4 34 Q30 22 64 34 M-4 54 Q30 42 64 54 M10 24 Q30 18 50 24 M14 44 Q30 38 46 44"
      : "M6 64 Q2 30 10 -4 M20 64 Q16 30 24 -4 M34 64 Q30 30 38 -4 M48 64 Q44 30 52 -4";
  el("path", { d, fill: "none", stroke: strich, "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0.45 }, p);
  return `url(#${id})`;
}

/* Feld 0/1 pro Unterpunkt (n pro Kachel), weichgezeichnet, dann Umriss bei 0,5 (Marching Squares) */
function umriss(zeilen, treffer, n, k, o) {
  const H = zeilen.length,
    W = zeilen[0].length,
    gw = W * n,
    gh = H * n,
    R = 2; /* Rand ausserhalb des Blatts: Wert vom nächsten Rand */
  const roh = (i, j) => {
    const x = Math.min(W - 1, Math.max(0, Math.floor(i / n))),
      y = Math.min(H - 1, Math.max(0, Math.floor(j / n)));
    return treffer(zeilen[y][x]) ? 1 : 0;
  };
  const w = gw + 2 * R * n,
    h = gh + 2 * R * n;
  let f = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) f[j * w + i] = roh(i - R * n, j - R * n);
  /* zweimal Kastenfilter (Radius n/2): runde Ufer */
  const r = Math.max(1, Math.round(n / 2));
  for (let pass = 0; pass < 2; pass++) {
    const g = new Float32Array(w * h);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        let s = 0,
          c = 0;
        for (let dx = -r; dx <= r; dx++) {
          const ii = i + dx;
          if (ii < 0 || ii >= w) continue;
          s += f[j * w + ii];
          c++;
        }
        g[j * w + i] = s / c;
      }
    const g2 = new Float32Array(w * h);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        let s = 0,
          c = 0;
        for (let dy = -r; dy <= r; dy++) {
          const jj = j + dy;
          if (jj < 0 || jj >= h) continue;
          s += g[jj * w + i];
          c++;
        }
        g2[j * w + i] = s / c;
      }
    f = g2;
  }
  const v = (i, j) => (i < 0 || j < 0 || i >= w || j >= h ? 0 : f[j * w + i]);
  /* Punkt (Gitter i, j) → Zeichnung: Unterpunkt-Mitten */
  const P = (i, j) => [o[0] + ((i - R * n + 0.5) / n) * k, o[1] + ((j - R * n + 0.5) / n) * k];
  const segs = [];
  const lerp = (a, b) => (0.5 - a) / (b - a || 1e-9);
  for (let j = -1; j < h; j++)
    for (let i = -1; i < w; i++) {
      const a = v(i, j),
        b = v(i + 1, j),
        c = v(i + 1, j + 1),
        d = v(i, j + 1);
      const idx = (a > 0.5 ? 8 : 0) | (b > 0.5 ? 4 : 0) | (c > 0.5 ? 2 : 0) | (d > 0.5 ? 1 : 0);
      if (idx === 0 || idx === 15) continue;
      const top = [i + lerp(a, b), j],
        right = [i + 1, j + lerp(b, c)],
        bottom = [i + lerp(d, c), j + 1],
        left = [i, j + lerp(a, d)];
      const L = {
        1: [[left, bottom]],
        2: [[bottom, right]],
        3: [[left, right]],
        4: [[top, right]],
        5: [
          [left, top],
          [bottom, right]
        ],
        6: [[top, bottom]],
        7: [[left, top]],
        8: [[left, top]],
        9: [[top, bottom]],
        10: [
          [left, bottom],
          [top, right]
        ],
        11: [[top, right]],
        12: [[left, right]],
        13: [[bottom, right]],
        14: [[left, bottom]]
      }[idx];
      for (const s of L) segs.push(s);
    }
  /* Stücke zu geschlossenen Linien verbinden */
  const kk = p => p[0].toFixed(3) + "," + p[1].toFixed(3);
  const an = new Map();
  segs.forEach((s, q) => {
    for (const e of [0, 1]) {
      const key = kk(s[e]);
      if (!an.has(key)) an.set(key, []);
      an.get(key).push(q);
    }
  });
  const used = new Uint8Array(segs.length),
    linien = [];
  for (let q0 = 0; q0 < segs.length; q0++) {
    if (used[q0]) continue;
    used[q0] = 1;
    const line = [segs[q0][0], segs[q0][1]];
    for (let guard = 0; guard < segs.length; guard++) {
      const end = kk(line[line.length - 1]);
      const nx = (an.get(end) || []).find(q => !used[q]);
      if (nx == null) break;
      used[nx] = 1;
      const s = segs[nx];
      line.push(kk(s[0]) === end ? s[1] : s[0]);
    }
    if (line.length > 3) linien.push(line.map(p => P(p[0], p[1])));
  }
  return linien
    .map(
      l =>
        "M" +
        l
          .filter((_, i) => i % 2 === 0 || i === l.length - 1)
          .map(p => p[0].toFixed(1) + " " + p[1].toFixed(1))
          .join("L") +
        "Z"
    )
    .join("");
}

/* kleine Bilder von der Zeichnung (Designideen): Fisch, Boot, Segelboot, Rettungsring, Haus, Punkte, Seeschlange */
function deko(g, art, x, y, s) {
  const t = el("g", { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(3)})` }, g);
  if (art === "fisch") {
    el("path", { d: "M-18 0 Q-6 -9 10 0 Q-6 9 -18 0 Z", fill: "#b5432a", stroke: "#6e2412", "stroke-width": 1 }, t);
    el("path", { d: "M10 0 L20 -7 L18 0 L20 7 Z", fill: "#b5432a", stroke: "#6e2412", "stroke-width": 1 }, t);
    el("circle", { cx: -12, cy: -1.5, r: 1.4, fill: "#fff" }, t);
  } else if (art === "boot") {
    el("path", { d: "M-12 0 L12 0 L8 6 L-8 6 Z", fill: "#8a4b22", stroke: "#4a250c", "stroke-width": 1 }, t);
    el("line", { x1: -6, y1: 3, x2: 6, y2: 3, stroke: "#d9a066", "stroke-width": 1 }, t);
  } else if (art === "segel") {
    el("path", { d: "M-12 4 L12 4 L8 10 L-8 10 Z", fill: "#8a4b22", stroke: "#4a250c", "stroke-width": 1 }, t);
    el("path", { d: "M0 3 L0 -18 L11 2 Z", fill: "#ffffff", stroke: "#4a4a4a", "stroke-width": 1 }, t);
  } else if (art === "ring") {
    el("circle", { r: 10, fill: "none", stroke: "#f5f5f5", "stroke-width": 6 }, t);
    el("circle", { r: 10, fill: "none", stroke: "#d8343a", "stroke-width": 6, "stroke-dasharray": "7.85 7.85" }, t);
    el("circle", { r: 13, fill: "none", stroke: "#6b5a4a", "stroke-width": 0.8 }, t);
  } else if (art === "haus") {
    el("rect", { x: -11, y: -6, width: 22, height: 16, fill: "#d8343a", stroke: "#6e1a12", "stroke-width": 1 }, t);
    el("path", { d: "M-14 -6 L0 -16 L14 -6 Z", fill: "#8a2a1a", stroke: "#4a0c06", "stroke-width": 1 }, t);
  } else if (art === "punkte") {
    for (let q = 0; q < 26; q++) {
      const a = hash(q, 3, 7) * Math.PI * 2,
        r = Math.sqrt(hash(q, 5, 9)) * 40;
      el("ellipse", { cx: Math.cos(a) * r * 1.3, cy: Math.sin(a) * r * 0.8, rx: 2.6, ry: 3.4, fill: "#1f2f2f" }, t);
    }
  } else if (art === "schlange") {
    el(
      "path",
      {
        d: "M-20 10 q6 -14 12 0 t12 0 t12 0 M16 10 q6 -12 4 -22",
        fill: "none",
        stroke: "#2b2a8a",
        "stroke-width": 3,
        "stroke-linecap": "round"
      },
      t
    );
    el("circle", { cx: 20, cy: -12, r: 3, fill: "#2b2a8a" }, t);
  }
}

/* Stadt: schwarzes Feld mit hellen Dächern (wie auf der Zeichnung) */
function stadt(g, x, y, k) {
  el("rect", { x: x + k * 0.08, y: y + k * 0.08, width: k * 0.84, height: k * 0.84, rx: k * 0.04, fill: FARBE.stadt }, g);
  for (let q = 0; q < 9; q++) {
    const i = q % 3,
      j = Math.floor(q / 3),
      w = k * (0.12 + hash(q, 1, 4) * 0.1),
      h = k * (0.08 + hash(q, 2, 4) * 0.08);
    el(
      "rect",
      {
        x: x + k * (0.16 + i * 0.25) + hash(q, 3, 4) * k * 0.05,
        y: y + k * (0.16 + j * 0.25) + hash(q, 4, 4) * k * 0.05,
        width: w,
        height: h,
        fill: "#f1efe6",
        transform: `rotate(${((hash(q, 5, 4) - 0.5) * 40).toFixed(0)} ${(x + k * (0.25 + i * 0.25)).toFixed(1)} ${(y + k * (0.25 + j * 0.25)).toFixed(1)})`
      },
      g
    );
  }
}

/* Ist an der Stelle (x, y) Wasser? (für Bäume und Häuser) */
export function istWasser(G, x, y) {
  if (!G) return false;
  const u = (x - G.o[0]) / G.k,
    v = (y - G.o[1]) / G.k;
  for (const [ix, iy, rx, ry] of G.inseln || []) if (((u - ix) / rx) ** 2 + ((v - iy) / ry) ** 2 <= 1.05) return false;
  const z = G.zeilen[Math.floor(v)];
  const c = z && z[Math.floor(u)];
  return c === "W" || c === "T";
}

export function gelaende(svg, parent, defs, G, groesse) {
  const { zeilen, k, o } = G,
    g = el("g", { class: "gelaende", "pointer-events": "none" }, parent);
  const land = muster(defs, "g-land", FARBE.land, FARBE.landStrich, "land"),
    wasser = muster(defs, "g-wasser", FARBE.wasser, FARBE.wasserStrich, "wasser"),
    tief = muster(defs, "g-tief", FARBE.tief, "#1f7fb3", "wasser"),
    wald = muster(defs, "g-wald", FARBE.wald, "#1d7a3e", "land");
  const clip = el("clipPath", { id: "g-blatt" }, defs);
  el("rect", { x: 0, y: 0, width: groesse[0], height: groesse[1] }, clip);
  const gc = el("g", { "clip-path": "url(#g-blatt)" }, g);
  el("rect", { x: 0, y: 0, width: groesse[0], height: groesse[1], fill: land }, gc);
  const n = 6;
  const dW = umriss(zeilen, c => c === "W" || c === "T", n, k, o);
  if (dW) {
    el("path", { d: dW, fill: "none", stroke: FARBE.ufer, "stroke-width": k * 0.09, "stroke-linejoin": "round" }, gc);
    el("path", { d: dW, fill: wasser, "fill-rule": "evenodd" }, gc);
  }
  const dT = umriss(zeilen, c => c === "T", n, k, o);
  if (dT) el("path", { d: dT, fill: tief, "fill-rule": "evenodd", opacity: 0.8 }, gc);
  const dF = umriss(zeilen, c => c === "F", n, k, o);
  if (dF) el("path", { d: dF, fill: wald, "fill-rule": "evenodd" }, gc);
  /* Inseln mit gelbem Strand */
  for (const [x, y, rx, ry] of G.inseln || [])
    el(
      "ellipse",
      {
        cx: o[0] + x * k,
        cy: o[1] + y * k,
        rx: rx * k,
        ry: ry * k,
        fill: land,
        stroke: FARBE.ufer,
        "stroke-width": Math.min(k * 0.07, rx * k * 0.35)
      },
      gc
    );
  /* kleine Inseln: in der Mitte ein dunkelgrüner Busch (wie auf der Zeichnung) */
  for (const [x, y, rx, ry] of G.inseln || [])
    if (rx < 0.5) el("ellipse", { cx: o[0] + x * k, cy: o[1] + y * k, rx: rx * k * 0.45, ry: ry * k * 0.45, fill: "#1f7a3c" }, gc);
  /* Stadt und Punkte-Felder */
  zeilen.forEach((z, y) =>
    [...z].forEach((c, x) => {
      if (c === "S") stadt(gc, o[0] + x * k, o[1] + y * k, k);
    })
  );
  for (const [art, x, y, s] of G.deko || []) deko(gc, art, o[0] + x * k, o[1] + y * k, (s * k) / 60);
  return g;
}
