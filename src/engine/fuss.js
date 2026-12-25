/* Regeln der Fussgängerwelt (Test, 25.12.2026). Ohne Bedienung und Zeichnung, damit test/ und tools/ dieselben Regeln brauchen.
   Die Spielenden steuern eine Figur nach der anderen, Schritt für Schritt. Wer schon gesteuert ist, geht seinen Weg gleichzeitig mit.
   Die Zeit läuft nur, wenn jemand einen Schritt macht oder wartet. Wer von einer anderen Figur aufgehalten wird, bleibt stehen, bis der Weg frei ist.

   Spur = Liste der Schritte einer Figur: 0–3 = Richtung (RICHT), 4 = einen Schritt lang warten.
   Zustand Z (nur Daten): t = Takte seit dem Start (12 = 1 Minute), f[i] = { x, y, vx, vy, t0 (letzter Schritt), k (nächster Schritt der Spur), an, grund, auf },
   offen = Autos halten am Zebrastreifen, luege = Takte, die schon jemand am Rand wartet, autos = [{ spur, x }] */
export const MIN = 12;
export const RICHT = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1]
  ],
  WARTEN = 4;
const AUTO = { lang: 4, tempo: 0.55, runde: 46, luecke: 1.2 };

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
        for (const [dx, dy] of RICHT) {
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
    }
  };
  const merk = new Map();
  /* kürzester Weg ohne die anderen */
  K.allein = F.map((f, i) => {
    const Z = neu(K, [i]),
      spur = [];
    let { x, y } = Z.f[i];
    for (const d = K.fest(i, f.ziel); d[y * B + x] > 0;) {
      const r = RICHT.findIndex(([a, b]) => K.passt(i, x + a, y + b) && d[(y + b) * B + x + a] === d[y * B + x] - 1);
      spur.push(r);
      x += RICHT[r][0];
      y += RICHT[r][1];
    }
    while (Z.f[i].an == null && Z.t < 5000) takt(K, Z, { [i]: spur });
    return Z.f[i].an;
  });
  return K;
}
/* da = welche Figuren unterwegs sind; die übrigen sind noch nicht gesteuert und stehen niemandem im Weg */
export const neu = (K, da) => ({
  t: 0,
  f: K.F.map((f, i) => ({
    x: f.start[0],
    y: f.start[1],
    vx: f.start[0],
    vy: f.start[1],
    t0: -99,
    k: 0,
    da: da.includes(i),
    an: null,
    grund: null,
    auf: null
  })),
  offen: false,
  luege: 0,
  autos: [0, 1].flatMap(spur => [2, 17, 33].map(x => ({ spur, x: x + spur * 6 })))
});
export const kopie = Z => ({ ...Z, f: Z.f.map(q => ({ ...q })), autos: Z.autos.map(a => ({ ...a })) });
const beruehrt = (K, i, x, y, j, u, v) => x < u + K.F[j].breit && u < x + K.F[i].breit && y < v + K.F[j].breit && v < y + K.F[i].breit;
/* Wer steht dort, wo i hinwill? */
export const wer = (K, Z, i, x, y) => Z.f.findIndex((g, j) => j !== i && g.da && g.an == null && beruehrt(K, i, x, y, j, g.x, g.y));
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

/* Ist i bereit für den nächsten Schritt, wenn jetzt ein Takt vergeht? */
export const bereit = (K, Z, i) => Z.t + 1 - Z.f[i].t0 >= K.F[i].takte;

/* Ein Takt für alle. spuren[i] = Spur der Figur i. Liefert, ob sich jemand bewegt hat oder noch freiwillig wartet */
export function takt(K, Z, spuren) {
  let lebt = false,
    amRand = false;
  Z.t++;
  Z.f.forEach((f, i) => {
    if (!f.da || f.an != null) return;
    if (Z.t - f.t0 < K.F[i].takte) {
      lebt = true;
      return;
    }
    const s = spuren[i] || [];
    f.grund = f.auf = null;
    if (f.k >= s.length) return;
    if (s[f.k] === WARTEN) {
      Object.assign(f, { t0: Z.t, vx: f.x, vy: f.y, k: f.k + 1 });
      lebt = true;
      return;
    }
    const x = f.x + RICHT[s[f.k]][0],
      y = f.y + RICHT[s[f.k]][1],
      j = wer(K, Z, i, x, y);
    if (j >= 0) {
      f.grund = "steht";
      f.auf = j;
      return;
    }
    if (K.aufZebra(i, x, y) && !K.aufZebra(i, f.x, f.y) && !Z.offen) {
      f.grund = "luege";
      amRand = lebt = true;
      return;
    }
    Object.assign(f, { vx: f.x, vy: f.y, x, y, t0: Z.t, k: f.k + 1 });
    lebt = true;
  });
  /* angekommen: der letzte Schritt ist fertig */
  Z.f.forEach((f, i) => {
    if (f.da && f.an == null && f.x === K.F[i].ziel[0] && f.y === K.F[i].ziel[1] && bereit(K, Z, i)) f.an = Z.t;
  });
  /* Zebrastreifen: erst luege, dann halten die Autos */
  const drauf = Z.f.some((f, i) => f.da && f.an == null && (K.aufZebra(i, f.x, f.y) || K.aufZebra(i, f.vx, f.vy)));
  if (amRand) Z.luege++;
  if (!Z.offen && Z.luege >= 6 && !autoAufZebra(K, Z)) Z.offen = true;
  else if (Z.offen && !drauf && !amRand && Z.luege-- < 0) Z.offen = false;
  if (Z.offen && (drauf || amRand)) Z.luege = 6;
  autos(K, Z, Z.offen || drauf || amRand);
  return lebt;
}
/* Den neuesten Schritt der Figur i ganz ausführen (bis sie wieder bereit ist). false = jemand war im selben Moment schneller auf dem Feld */
export function schritt(K, Z, spuren, i) {
  const f = Z.f[i],
    soll = spuren[i].length;
  for (let k = 0; k < 200 && f.an == null && !(f.k >= soll && bereit(K, Z, i)); k++) {
    takt(K, Z, spuren);
    if (f.grund === "steht" && f.k < soll) return false;
  }
  return true;
}
/* Alle Spuren zusammen von vorne. Liefert { Z, fest } ; fest = [i, …] wer nicht mehr weiterkommt */
export function alle(K, spuren) {
  const Z = neu(K, Object.keys(spuren).map(Number));
  let still = 0;
  while (Z.f.some(f => f.da && f.an == null) && still < 2 * MIN && Z.t < 200 * MIN) still = takt(K, Z, spuren) ? 0 : still + 1;
  return { Z, fest: Z.f.map((f, i) => i).filter(i => Z.f[i].da && Z.f[i].an == null) };
}
export const minuten = t => Math.ceil(t / MIN - 1e-6);
export const verloren = (K, Z) => Math.round(Z.f.reduce((a, f, i) => a + (f.an == null ? 0 : Math.max(0, f.an - K.allein[i])), 0) / MIN);
export const puenktlich = (K, Z, i) => Z.f[i].an != null && K.L.start + minuten(Z.f[i].an) <= K.F[i].bis;
