/* Wie scharf wird in 3D gezeichnet? Ersetzt miss in gezeichnet.js: Dort wurde das Bild nach einem einzigen Ruckler gröber und nie wieder fein, auch wenn der Rechner und nicht die Grafik bremste.
   Fahrend: gröber nur, wenn die Grafik zu langsam ist, und wieder feiner, sobald es gut läuft. Stehend: ein paar Bilder in hoher Schärfe, dann ruht das Bild. */
const mitte = L => [...L].sort((a, b) => a - b)[L.length >> 1];
export function schaerfe(g, t) {
  const W = g.W, S = (g.S ||= { alt: 0, D: [], J: [], decke: 1, sperre: 0, takt: 0, gleich: 0, still: Math.min(devicePixelRatio || 1, matchMedia("(pointer:coarse)").matches ? 2.25 : 2.5), R: [] }), d = t - S.alt, faehrt = W.anim.size > 0; S.alt = t;
  /* Schatten nach neuen Stücken höchstens jedes vierte Bild neu */
  if (g.schattig && (!faehrt || ++S.takt % 4 === 0)) { g.schattig = false; g.schatten.neu(); if (W.tat) W.tat.schatten = 1; }
  const wo = [W.x, W.z, W.d, W.yaw, W.kipp, W.sitz && W.sitz.blick].join(); S.gleich = faehrt || wo !== S.wo ? 0 : S.gleich + 1; S.wo = wo;
  if (g.fest) return; /* Benchmark mit fester Schärfe */
  if (g.zielDichte) { if (!S.gleich) { g.zielDichte = 0; S.D = []; } else if (d < 1000) { S.R.push(d); if (S.R.length > 7) { if (mitte(S.R) > 110) S.still = Math.max(g.dichte, S.still - 0.35); S.R = []; } } }
  else if (S.gleich > 6 && S.still > g.dichte * g.grob + 0.05) { g.zielDichte = S.still; S.R = []; g.rest = Math.max(g.rest, 14); }
  if (!faehrt || d > 400) return;
  S.D.push(d); S.J.push(W.rechnet || 0); if (S.D.length < 45) return;
  const m = mitte(S.D), j = mitte(S.J); S.D = []; S.J = [];
  if (m > 27 && j < m * 0.6 && g.grob > 0.6) { S.decke = g.grob * 0.95; S.sperre = t + 25000; g.grob = Math.max(0.6, g.grob * 0.86); }
  else if (m < 20 && g.grob < 1 && (t > S.sperre || g.grob * 1.12 <= S.decke)) g.grob = Math.min(1, g.grob * 1.12);
}
