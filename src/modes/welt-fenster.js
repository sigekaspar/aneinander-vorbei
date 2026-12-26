/* Grosse Stadtkarten in 3D: Die 3D-Welt baut nicht alle 5000 Kacheln, sondern ein Fenster rund um das gewählte Fahrzeug.
   Das Fenster bleibt stehen, bis das Fahrzeug dem Rand nahe kommt. X: Brücke zum Spielzustand (siehe welt-cockpit.js). */
const RAND = 5; /* so viele Kacheln muss man vor dem Fahrzeug noch sehen */
export function makeFenster(X) {
  let f = null,
    karte = null;
  return i => {
    const W = X.Wd,
      v = W.vehicles[i],
      s = X.S && X.S[i];
    if (!W.haeuser || !v || !s) return null;
    /* kleine Ausschnitte (Thun: kurze Aufträge) werden ganz gebaut */
    if (W.cols * W.rows <= 28 * 28) return { x0: 0, y0: 0, x1: W.cols, y1: W.rows };
    const p = X.E.sample(v.route, s.s),
      x = Math.max(0, Math.min(W.cols - 1, Math.floor(p.x / X.T))),
      y = Math.max(0, Math.min(W.rows - 1, Math.floor(p.y / X.T))),
      n = Math.min(screen.width, screen.height) < 900 ? 20 : 28 /* Handy: kleiner, damit es schnell aufgebaut ist */,
      nahe = (k, a, b, ende) => (a > 0 && k < a + RAND) || (b < ende && k >= b - RAND) || k < a || k >= b;
    if (karte !== W || !f || nahe(x, f.x0, f.x1, W.cols) || nahe(y, f.y0, f.y1, W.rows)) {
      const von = (k, ende) => Math.max(0, Math.min(ende - n, k - (n >> 1)));
      karte = W;
      f = { x0: von(x, W.cols), y0: von(y, W.rows) };
      f.x1 = Math.min(W.cols, f.x0 + n);
      f.y1 = Math.min(W.rows, f.y0 + n);
    }
    return f;
  };
}
