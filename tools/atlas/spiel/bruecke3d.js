/* Brücke als festes Ding für die 3D-Welt: Fahrbahn oder Gleis, Geländer und zwei Mauern. Der untere Weg liegt auf Höhe 0, längs ist x.
   d.k: "S|G, Art, Breite, mit Trottoir 0|1, Breite des unteren Wegs, Ecken des Stücks" (aus zeichnen.js) */
import { BRUECKE, JE_METER } from "./hoehen.js";
const M = 0.085, H = 2 * BRUECKE * JE_METER;
export function bruecke3d(b, d) {
  const [z, art, w, fuss, unten, n] = d.k.split(",").map((x, i) => (i < 2 ? x : +x)), l = 150 * M, B = (w + (fuss ? 46 : 8)) * M, k = (stoff, f, x, y, q, a, h, c) => b.kiste(stoff, f, x, y, q, a, h, c);
  k("matt", "#d2c9b8", 0, H - 0.3, 0, l, 0.5, B);
  if (z === "S") {
    k("matt", "#e6e6e6", 0, H - 0.03, 0, l, 0.08, w * M); if (art !== "a" && "hs".includes(art)) for (let i = -4; i <= 4; i++) k("matt", "#3a3a3a", i * 16 * M, H + 0.015, 0, 9 * M, 0.02, 0.13);
    if (art === "a") for (const s of [-1, 0, 1]) for (let i = -3; i <= 3; i++) k("matt", s ? "#ffffff" : "#3a3a3a", i * 21 * M, H + 0.015, (s * w * M) / 6, 12 * M, 0.02, 0.17);
    if (fuss) for (const s of [-1, 1]) k("matt", "#f1e3c4", 0, H + 0.02, s * (w / 2 + 11) * M, l, 0.14, 21 * M);
  } else {
    k("matt", "#e4dccd", 0, H - 0.03, 0, l, 0.08, w * M); for (const o of art === "z" ? [-16, 16] : [0]) { for (let i = -9; i <= 9; i++) k("matt", "#a08c74", i * 7.6 * M, H + 0.02, o * M, 0.27, 0.06, 24 * M); for (const s of [-7, 7]) k("metall", "#6d6a66", 0, H + 0.09, (o + s) * M, l, 0.1, 0.12); }
  }
  for (const s of [-1, 1]) { k("matt", "#bfb5a2", 0, H + 0.12, s * (B / 2 - 0.1), l, 0.35, 0.22); k("metall", "#8b9197", 0, H + 0.95, s * (B / 2 - 0.1), l, 0.09, 0.09); for (let i = -4; i <= 4; i++) k("metall", "#8b9197", i * 17 * M, H + 0.6, s * (B / 2 - 0.1), 0.08, 0.7, 0.08); }
  /* Mauern links und rechts vom unteren Weg; in Waben kreuzt er schräg */
  const m = (unten / 2 + 5) * M, schraeg = n === 6 ? 1.155 : 1; for (const s of [-1, 1]) k("matt", "#cbbfa8", s * Math.min(m * schraeg + (n === 6 ? B * 0.29 : 0), l / 2 - 0.4), H / 2 - 0.4, 0, 0.7, H + 0.4, B - 0.5);
}
