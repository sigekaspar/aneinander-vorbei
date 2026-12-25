/* Leute zu Fuss in der Kachelwelt (Test, 25.12.2026). Regeln ohne Bedienung und Zeichnung.
   Karte aus Feldern zu 1 cm (15 pro Kachel). Eine Runde = 60 Takte; jede Person hat pro Runde eine Zahl Schritte.
   Plan = Liste der Schritte dieser Runde: 0–3 Richtung (RICHT), 4 = einen Schritt lang warten. Alle gehen gleichzeitig.
   Zustand F = [{ x, y, an }] ; an = Runde der Ankunft (als Uhrzeit in Minuten) oder null */
export const FELD = 10,
  TAKTE = 60,
  WARTEN = 4,
  RICHT = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1]
  ];
export const ART = {
  kind: { art: "kind", was: "zu Fuss", breit: 1, schritte: 6 },
  rollstuhl: { art: "rollstuhl", was: "Rollstuhl", breit: 2, schritte: 5 },
  kinderwagen: { art: "kinderwagen", was: "Kinderwagen", breit: 2, schritte: 5 },
  rollator: { art: "rollator", was: "Rollator", breit: 1, schritte: 4 }
};
/* Zeilen im Leveltext. Liefert eine Fehlermeldung oder null */
export function lies(W, key, val, zeit) {
  const Q = (W.fuss = W.fuss || { trottoir: [], zebra: [], eng: [], leute: [] });
  if (key !== "zufuss") {
    const m = val.match(/^(\d+)\s+(\d+)\s+(\d+)\s+(\d+)(?:\s+(.*))?$/);
    if (!m) return `${key}: x y breit hoch (in Feldern, 15 pro Kachel)`;
    Q[key].push({ x: +m[1], y: +m[2], w: +m[3], h: +m[4], name: m[5] || "" });
    return null;
  }
  const q = val.split("|").map(s => s.trim()),
    a = ART[(q[0] || "").toLowerCase()],
    m = (q[2] || "").match(/^(\d+)\s+(\d+)\s*(?:→|->)\s*(\d+)\s+(\d+)$/);
  if (!a || !m) return "zufuss: Rollstuhl | Herr Ott | 18 17 → 68 17 | Turnhalle | 7:42";
  Q.leute.push({ ...a, name: q[1], start: [+m[1], +m[2]], ziel: [+m[3], +m[4]], ort: q[3] || "", bis: q[4] ? zeit(q[4]) : null });
  return null;
}
export function vorbereiten(W) {
  const Q = W.fuss,
    B = W.cols * 15,
    H = W.rows * 15,
    art = new Int8Array(B * H).fill(-2) /* -2 nichts, -1 Trottoir, ab 0 Nummer des Zebrastreifens */,
    fuelle = (r, v) => {
      for (let y = r.y; y < Math.min(H, r.y + r.h); y++) for (let x = r.x; x < Math.min(B, r.x + r.w); x++) art[y * B + x] = v;
    };
  Q.trottoir.forEach(r => fuelle(r, -1));
  Q.zebra.forEach((r, k) => fuelle(r, k));
  Q.eng.forEach(r => fuelle(r, -2));
  const L = Q.leute,
    felder = (i, x, y) => {
      const r = [];
      for (let a = 0; a < L[i].breit; a++) for (let b = 0; b < L[i].breit; b++) r.push([x + a, y + b]);
      return r;
    },
    was = (x, y) => (x < 0 || y < 0 || x >= B || y >= H ? -2 : art[y * B + x]);
  return {
    W,
    L,
    n: L.length,
    B,
    H,
    felder,
    passt: (i, x, y) => felder(i, x, y).every(([a, b]) => was(a, b) > -2),
    /* Nummern der Zebrastreifen unter der Person */
    zebras: (i, x, y) => [...new Set(felder(i, x, y).map(([a, b]) => was(a, b)))].filter(k => k >= 0)
  };
}
export const neu = K => K.L.map(f => ({ x: f.start[0], y: f.start[1], an: null }));
export const fertig = F => F.every(f => f.an != null);
const beruehrt = (K, i, a, j, b) =>
  a.x < b.x + K.L[j].breit && b.x < a.x + K.L[i].breit && a.y < b.y + K.L[j].breit && b.y < a.y + K.L[i].breit;
/* Zebrastreifen als Sperrfläche für die Fahrzeuge (mm) */
export function zebraZone(K, k) {
  const r = K.W.fuss.zebra[k],
    [x0, y0, x1, y1] = [r.x * FELD, r.y * FELD, (r.x + r.w) * FELD, (r.y + r.h) * FELD];
  return {
    art: "zebra",
    dyn: 1,
    zebra: k,
    x: Math.floor(r.x / 15),
    y: Math.floor(r.y / 15),
    zone: {
      cx: (x0 + x1) / 2,
      cy: (y0 + y1) / 2,
      ax: 1,
      ay: 0,
      poly: [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1]
      ]
    }
  };
}
/* Eine Runde für alle zusammen. Liefert spur[i] = [{ t, d, x0, y0, x, y }] (Schritt ab Takt t, d Takte lang), ende (neuer Zustand ohne Uhrzeit: da[i]),
   gemacht[i] = ausgeführte Schritte, halt[i] = wer im Weg stand (oder -1), zebras = benützte Zebrastreifen */
export function runde(K, F, plan) {
  const Q = F.map(f => ({ x: f.x, y: f.y, frei: 0, k: 0, weg: f.an != null })),
    spur = F.map(() => []),
    halt = F.map(() => -1),
    da = F.map(() => false),
    zebras = new Set();
  Q.forEach((q, i) => q.weg || K.zebras(i, q.x, q.y).forEach(k => zebras.add(k)));
  for (let t = 0; t <= TAKTE; t++)
    Q.forEach((q, i) => {
      const f = K.L[i];
      if (q.weg || t < q.frei) return;
      if (q.x === f.ziel[0] && q.y === f.ziel[1]) {
        q.weg = da[i] = true;
        return;
      }
      const d = TAKTE / f.schritte,
        r = (plan[i] || [])[q.k];
      if (r == null || t + d > TAKTE) return;
      if (r === WARTEN) {
        q.frei = t + d;
        q.k++;
        return;
      }
      const neu = { x: q.x + RICHT[r][0], y: q.y + RICHT[r][1] },
        j = Q.findIndex((p, m) => m !== i && !p.weg && beruehrt(K, i, neu, m, p));
      if (j >= 0) {
        halt[i] = j;
        return;
      }
      halt[i] = -1;
      spur[i].push({ t, d, x0: q.x, y0: q.y, ...neu });
      Object.assign(q, neu, { frei: t + d, k: q.k + 1 });
      K.zebras(i, q.x, q.y).forEach(k => zebras.add(k));
    });
  return { spur, da, halt, zebras: [...zebras], gemacht: Q.map(q => q.k), ende: Q.map(q => ({ x: q.x, y: q.y })) };
}
/* Wo ist i zum Takt t? Liefert { x, y, dx, dy, geht } in Feldern */
export function lage(F, spur, i, t) {
  let p = { x: F[i].x, y: F[i].y, dx: 0, dy: 0, geht: false };
  for (const s of spur[i]) {
    if (s.t > t) break;
    const u = Math.min(1, (t - s.t) / s.d);
    p = { x: s.x0 + (s.x - s.x0) * u, y: s.y0 + (s.y - s.y0) * u, dx: s.x - s.x0, dy: s.y - s.y0, geht: u < 1 };
  }
  return p;
}
