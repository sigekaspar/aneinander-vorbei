/* Regeln der Fussgängerwelt (Test, 25.12.2026). Ohne Bedienung und Zeichnung, damit test/ und tools/ dieselben Regeln brauchen.
   Die Spielenden schicken jede Figur selbst an einen Ort. Alle gehen gleichzeitig; wo genug Platz ist, weichen sie sich von selbst aus.
   Passen zwei nicht aneinander vorbei, hält die Uhr und die Spielenden machen ab, wer Platz macht.

   Zustand Z (nur Daten): t = Takte seit dem Start (12 = 1 Minute), f[i] = { x, y, vx, vy, t0 (letzter Schritt), plan: [x, y] | null, an, grund, wartet },
   offen = Autos halten am Zebrastreifen, luege = Takte, die schon jemand am Rand wartet, autos = [{ spur, x }] */
export const MIN = 12;
const NACHBAR = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1]
  ],
  UMWEG = 6 /* so viele Felder Umweg nimmt eine Figur zum Ausweichen von selbst */,
  AUTO = { lang: 4, tempo: 0.55, runde: 46, luecke: 1.2 };

export function vorbereiten(L) {
  const B = L.karte[0].length,
    H = L.karte.length,
    feld = (x, y) => (L.karte[y] && L.karte[y][x]) || "#",
    F = L.figuren,
    n = F.length,
    zx = [L.karte.find(r => r.includes("Z")).indexOf("Z"), L.karte.find(r => r.includes("Z")).lastIndexOf("Z") + 1],
    felder = (i, x, y) => {
      const r = [];
      for (let a = 0; a < F[i].breit; a++) for (let b = 0; b < F[i].breit; b++) r.push([x + a, y + b]);
      return r;
    },
    platz = F.map((f, i) => {
      const r = new Uint8Array(B * H);
      for (let y = 0; y < H; y++)
        for (let x = 0; x < B; x++)
          r[y * B + x] = felder(i, x, y).every(([a, b]) => !"#=x".includes(feld(a, b)) && !(f.keineTreppe && feld(a, b) === "S")) ? 1 : 0;
      return r;
    });
  const K = {
    L,
    B,
    H,
    F,
    n,
    feld,
    zx,
    felder,
    passt: (i, x, y) => x >= 0 && y >= 0 && x < B && y < H && !!platz[i][y * B + x],
    aufZebra: (i, x, y) => felder(i, x, y).some(([a, b]) => feld(a, b) === "Z"),
    /* Schritte bis zum Ziel von jedem Feld aus. zu(x, y) = gesperrt */
    distanz(i, ziel, zu) {
      const d = new Int16Array(B * H).fill(-1),
        q = [ziel[1] * B + ziel[0]];
      d[q[0]] = 0;
      for (let k = 0; k < q.length; k++) {
        const x = q[k] % B,
          y = (q[k] - x) / B;
        for (const [dx, dy] of NACHBAR) {
          const a = x + dx,
            b = y + dy;
          if (!K.passt(i, a, b) || d[b * B + a] >= 0 || (zu && zu(a, b))) continue;
          d[b * B + a] = d[q[k]] + 1;
          q.push(b * B + a);
        }
      }
      return d;
    },
    fest(i, ziel) {
      const key = i + "," + ziel;
      if (!merk.has(key)) merk.set(key, K.distanz(i, ziel, null));
      return merk.get(key);
    },
    /* Weg als Liste von Feldern. Geradeaus vor Abbiegen */
    weg(i, x, y, ziel) {
      const d = K.fest(i, ziel),
        r = [[x, y]];
      let dir = null;
      if (d[y * B + x] < 0) return r;
      while (d[y * B + x] > 0) {
        dir = schrittZu(K, d, x, y, dir);
        x += dir[0];
        y += dir[1];
        r.push([x, y]);
      }
      return r;
    }
  };
  const merk = new Map();
  K.allein = F.map((f, i) => {
    const Z = neu(K);
    Z.f.forEach((q, j) => j !== i && (q.an = 0));
    Z.f[i].plan = f.ziel;
    while (Z.f[i].an == null && Z.t < 5000) schritt(K, Z);
    return Z.f[i].an;
  });
  return K;
}
function schrittZu(K, d, x, y, dir) {
  const hier = d[y * K.B + x],
    gut = NACHBAR.filter(([a, b]) => {
      const u = x + a,
        v = y + b;
      return u >= 0 && v >= 0 && u < K.B && v < K.H && d[v * K.B + u] === hier - 1;
    });
  return (dir && gut.find(q => q[0] === dir[0] && q[1] === dir[1])) || gut[0] || null;
}
export const neu = K => ({
  t: 0,
  f: K.F.map(f => ({
    x: f.start[0],
    y: f.start[1],
    vx: f.start[0],
    vy: f.start[1],
    t0: -99,
    dir: null,
    plan: null,
    an: null,
    grund: null,
    auf: null,
    wartet: false,
    best: 999,
    seit: 0
  })),
  offen: false,
  luege: 0,
  staus: 0,
  autos: [0, 1].flatMap(spur => [2, 17, 33].map(x => ({ spur, x: x + spur * 6 })))
});
export const kopie = Z => ({ ...Z, f: Z.f.map(q => ({ ...q })), autos: Z.autos.map(a => ({ ...a })) });
export const fertig = Z => Z.f.every(f => f.an != null);
export const amZiel = (K, i, p) => !!p && p[0] === K.F[i].ziel[0] && p[1] === K.F[i].ziel[1];
export function schicke(K, Z, i, plan) {
  Object.assign(Z.f[i], { plan, grund: null, auf: null, wartet: false, best: 999, seit: Z.t });
}
const beruehrt = (K, i, x, y, j, u, v) => x < u + K.F[j].breit && u < x + K.F[i].breit && y < v + K.F[j].breit && v < y + K.F[i].breit;
const wer = (K, Z, i, x, y) => Z.f.findIndex((g, j) => j !== i && g.an == null && beruehrt(K, i, x, y, j, g.x, g.y));

/* Kommen sich i und j auf ihren Wegen entgegen, ohne dass beide nebeneinander Platz haben? */
export function entgegen(K, Z, i, j, planI = K.F[i].ziel) {
  const a = Z.f[i],
    b = Z.f[j];
  if (a.an != null || b.an != null) return false;
  const wi = K.weg(i, a.x, a.y, planI),
    wj = K.weg(j, b.x, b.y, b.plan || [b.x, b.y]),
    zeit = new Map();
  wj.forEach(([x, y], k) => K.felder(j, x, y).forEach(([u, v]) => zeit.has(v * K.B + u) || zeit.set(v * K.B + u, k)));
  let erst = null,
    letzt = null;
  wi.forEach(([x, y]) =>
    K.felder(i, x, y).forEach(([u, v]) => {
      const k = zeit.get(v * K.B + u);
      if (k === undefined || K.F[i].breit + K.F[j].breit <= breite(K, u, v)) return;
      if (erst == null) erst = k;
      letzt = k;
    })
  );
  return erst != null && (erst > letzt || (erst === letzt && wj.length === 1));
}
/* Wie viele Felder ist der Weg hier breit? (die schmalere der beiden Richtungen) */
export function breite(K, x, y) {
  const frei = (a, b) => !"#=x".includes(K.feld(a, b)) && !"NB".includes(K.feld(a, b)),
    lauf = (dx, dy) => {
      let n = 1;
      for (const s of [1, -1]) for (let k = 1; k < 9 && frei(x + s * k * dx, y + s * k * dy); k++) n++;
      return n;
    };
  return "NB".includes(K.feld(x, y)) ? 2 : Math.min(lauf(1, 0), lauf(0, 1));
}
function autos(K, Z, halten) {
  for (const a of Z.autos) {
    /* Weg ab dem Kartenrand gemessen, auf beiden Spuren gleich: Front = x */
    const linie = a.spur ? K.B - K.zx[1] - 0.6 : K.zx[0] - 0.6;
    let nx = a.x + AUTO.tempo;
    if (halten && a.x <= linie && nx > linie) nx = a.x;
    for (const b of Z.autos)
      if (b !== a && b.spur === a.spur) {
        const vor = (b.x - AUTO.lang - a.x + 2 * AUTO.runde) % AUTO.runde;
        if (vor < AUTO.luecke + AUTO.tempo) nx = a.x;
      }
    a.x = nx > 34 ? nx - AUTO.runde : nx;
  }
}
const autoAufZebra = (K, Z) =>
  Z.autos.some(a => {
    const l = a.spur ? K.B - K.zx[1] : K.zx[0],
      r = l + K.zx[1] - K.zx[0];
    return a.x > l - 0.5 && a.x - AUTO.lang < r;
  });
export const AUTOLANG = AUTO.lang;

/* Ein Takt. Liefert null oder den Grund, warum die Uhr hält:
   { art: "fest", i, j } passen nicht aneinander vorbei · { art: "da", i } am Zwischenort · { art: "frei", i } Weg wieder frei · { art: "still" } niemand geht */
export function schritt(K, Z) {
  let halt = null;
  Z.t++;
  const amRand = [];
  Z.f.forEach((f, i) => {
    if (f.an != null || !f.plan) return;
    if (Z.t - f.t0 < K.F[i].takte) return;
    if (f.x === f.plan[0] && f.y === f.plan[1]) {
      if (amZiel(K, i, f.plan)) f.an = Z.t;
      else {
        f.plan = null;
        f.wartet = Z.f.some((g, j) => j !== i && entgegen(K, Z, i, j));
        if (!f.wartet) halt = halt || { art: "da", i };
      }
      return;
    }
    f.grund = f.auf = null;
    const d0 = K.fest(i, f.plan),
      hier = f.y * K.B + f.x,
      nah = (x, y) =>
        Z.f.some((g, j) => j !== i && g.an == null && Math.abs(g.x - f.x) + Math.abs(g.y - f.y) < 8 && beruehrt(K, i, x, y, j, g.x, g.y)),
      d1 = K.distanz(i, f.plan, nah);
    let dir = d1[hier] >= 0 && d1[hier] <= d0[hier] + UMWEG ? schrittZu(K, d1, f.x, f.y, f.dir) : null;
    if (!dir) {
      dir = schrittZu(K, d0, f.x, f.y, f.dir);
      const j = wer(K, Z, i, f.x + dir[0], f.y + dir[1]);
      if (j >= 0) {
        f.grund = "steht";
        f.auf = j;
        return;
      }
    }
    const x = f.x + dir[0],
      y = f.y + dir[1];
    if (K.aufZebra(i, x, y) && !K.aufZebra(i, f.x, f.y) && !Z.offen) {
      f.grund = "luege";
      amRand.push(i);
      return;
    }
    Object.assign(f, { vx: f.x, vy: f.y, x, y, dir, t0: Z.t });
    if (d0[y * K.B + x] < f.best) {
      f.best = d0[y * K.B + x];
      f.seit = Z.t;
    }
  });
  /* Zebrastreifen: erst luege, dann halten die Autos */
  const drauf = Z.f.some((f, i) => f.an == null && (K.aufZebra(i, f.x, f.y) || K.aufZebra(i, f.vx, f.vy)));
  if (amRand.length) Z.luege++;
  if (!Z.offen && Z.luege >= 6 && !autoAufZebra(K, Z)) Z.offen = true;
  else if (Z.offen && !drauf && !amRand.length && Z.luege-- < 0) Z.offen = false;
  if (Z.offen && (drauf || amRand.length)) Z.luege = 6;
  autos(K, Z, Z.offen || drauf || amRand.length > 0);

  /* Wer wird von wem aufgehalten? Im Kreis oder von jemandem, der steht: die Uhr hält */
  if (!halt)
    for (let i = 0; i < K.n && !halt; i++) {
      const f = Z.f[i];
      if (f.an != null || f.grund !== "steht") continue;
      const kette = [i];
      for (let j = f.auf; ; j = Z.f[j].auf) {
        if (kette.includes(j) || !Z.f[j].plan) {
          const b = !Z.f[j].plan ? j : kette[kette.length - 1];
          halt = { art: "fest", i: !Z.f[j].plan ? kette[kette.length - 1] : j, j: b };
          break;
        }
        if (Z.f[j].an != null || Z.f[j].grund !== "steht") break;
        kette.push(j);
      }
    }
  if (!halt)
    Z.f.forEach((f, i) => {
      if (halt || f.an != null) return;
      if (f.plan && f.grund == null && Z.t - f.seit > 4 * MIN && Z.t - f.t0 < 8) {
        const j = Z.f.findIndex((g, k) => k !== i && g.an == null && Math.abs(g.x - f.x) + Math.abs(g.y - f.y) < 5);
        if (j >= 0) halt = { art: "fest", i, j };
        f.seit = Z.t;
      }
      if (!f.plan && f.wartet && !Z.f.some((g, j) => j !== i && entgegen(K, Z, i, j))) {
        f.wartet = false;
        halt = { art: "frei", i };
      }
    });
  if (!halt && !fertig(Z) && !Z.f.some(f => f.an == null && f.plan)) halt = { art: "still" };
  if (halt && halt.art === "fest") Z.staus++;
  return halt;
}
/* Vor dem Losgehen: Wer steht und wartet, bis jemand vorbei ist? */
export function losgehen(K, Z) {
  Z.f.forEach((f, i) => (f.wartet = f.an == null && !f.plan && Z.f.some((g, j) => j !== i && entgegen(K, Z, i, j))));
}
export function bisHalt(K, Z) {
  losgehen(K, Z);
  while (!fertig(Z) && Z.t < 120 * MIN) {
    const h = schritt(K, Z);
    if (h) return h;
  }
  return null;
}
export const minuten = t => Math.ceil(t / MIN - 1e-6);
export const wartezeit = (K, Z) => Math.round(Z.f.reduce((a, f, i) => a + Math.max(0, (f.an ?? Z.t) - K.allein[i]), 0) / MIN);
export const puenktlich = (K, Z, i) => Z.f[i].an != null && K.L.start + minuten(Z.f[i].an) <= K.F[i].bis;
