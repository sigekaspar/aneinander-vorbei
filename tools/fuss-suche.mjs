/* Fussgängerwelt: Level durch viele Zufallsspiele prüfen (node tools/fuss-suche.mjs [Spiele]). Zeigt die beste gefundene Wartezeit, Ankünfte und den Durchschnitt */
import * as G from "../src/engine/fuss.js";
import { SCHULWEG } from "../src/levels/fuss-schulweg.js";
export const ORTE = [
  [12, 8],
  [5, 10],
  [4, 23],
  [2, 13],
  [18, 13],
  [4, 3],
  [17, 3],
  [12, 3],
  [2, 21],
  [18, 21],
  [12, 13],
  [6, 21]
];
/* klug = Anteil überlegter Entscheide am Anfang. Liefert { Z, zuege } ; zuege = [[Halt-Nummer, Figur, Ziel]] */
export function zufallsspiel(K, R, immerZiel = false) {
  const Z = G.neu(K),
    zuege = [];
  let h = null,
    n = 0;
  const geh = (i, p) => {
      G.schicke(K, Z, i, p);
      zuege.push([n, i, p]);
    },
    orte = i => ORTE.filter(p => K.passt(i, p[0], p[1])),
    aus = a => a[Math.floor(R() * a.length)];
  K.F.forEach((f, i) => {
    const r = R();
    geh(i, immerZiel || r < 0.6 ? f.ziel : r < 0.7 ? null : aus(orte(i)));
  });
  for (; n < 60;) {
    h = G.bisHalt(K, Z);
    n++;
    if (!h) break;
    if (h.art === "da" || h.art === "frei") geh(h.i, K.F[h.i].ziel);
    else if (h.art === "still") {
      const w = Z.f.map((f, i) => i).filter(i => Z.f[i].an == null);
      geh(aus(w), null);
      const i = aus(w);
      geh(i, K.F[i].ziel);
    } else {
      const [i, j] = R() < 0.5 ? [h.i, h.j] : [h.j, h.i],
        f = Z.f[i],
        nah = orte(i)
          .map(p => [G.kopie(Z), p, K.fest(i, p)[f.y * K.B + f.x]])
          .filter(q => q[2] > 0)
          .sort((a, b) => a[2] - b[2]);
      if (!Z.f[j].plan) geh(j, K.F[j].ziel);
      geh(i, nah[Math.floor(R() * R() * nah.length)][1]);
    }
  }
  return { Z, zuege, fertig: G.fertig(Z) };
}
export const wuerfel = a => () => (a = (a * 48271) % 2147483647) / 2147483647;
if (process.argv[1].endsWith("fuss-suche.mjs")) {
  const K = G.vorbereiten(SCHULWEG),
    N = +process.argv[2] || 2000,
    R = wuerfel(+process.argv[3] || 4711),
    w = [];
  let best = null,
    tot = 0;
  console.log("allein", K.allein.map(G.minuten));
  for (let k = 0; k < N; k++) {
    const r = zufallsspiel(K, R);
    if (!r.fertig) {
      tot++;
      continue;
    }
    r.w = G.wartezeit(K, r.Z);
    w.push(r.w);
    if (!best || r.w < best.w) best = r;
  }
  w.sort((a, b) => a - b);
  console.log(
    "nicht fertig",
    tot,
    "Quantile",
    [0, 0.05, 0.25, 0.5, 0.75, 0.95].map(q => w[Math.floor(q * w.length)])
  );
  console.log(
    "beste",
    best.w,
    "staus",
    best.Z.staus,
    best.Z.f.map(f => G.minuten(f.an)),
    JSON.stringify(best.zuege)
  );
  const q = zufallsspiel(K, R, true);
  console.log("erst alle zum Ziel:", G.wartezeit(K, q.Z), q.Z.staus);
  const Z = G.neu(K);
  K.F.forEach((f, i) => G.schicke(K, Z, i, f.ziel));
  console.log(
    "erster Halt",
    G.bisHalt(K, Z),
    Z.t / 12,
    Z.f.map(f => [f.x, f.y])
  );
}
