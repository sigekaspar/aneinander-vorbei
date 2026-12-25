/* Fussgängerwelt: Level prüfen (node tools/fuss-suche.mjs). In jeder Reihenfolge sucht jede Figur nacheinander ihren schnellsten Weg
   zwischen den schon gesteuerten hindurch. Zeigt die verlorenen Minuten pro Reihenfolge */
import * as G from "../src/engine/fuss.js";
import { SCHULWEG } from "../src/levels/fuss-schulweg.js";

/* Breitensuche über Schritte und Warten. Von den schnellsten Wegen der, der die anderen am wenigsten aufhält */
export function schnellster(K, spuren, i) {
  const sp = { ...spuren, [i]: [] },
    d = K.fest(i, K.F[i].ziel);
  let schicht = [{ Z: G.neu(K, Object.keys(sp).map(Number)), s: [] }];
  for (let n = 0; n < 140; n++) {
    const neu = new Map(),
      da = [];
    for (const { Z, s } of schicht) {
      const f = Z.f[i];
      for (let r = 0; r <= 4; r++) {
        if (r < 4) {
          const x = f.x + G.RICHT[r][0],
            y = f.y + G.RICHT[r][1];
          if (!K.passt(i, x, y) || d[y * K.B + x] < 0 || G.wer(K, Z, i, x, y) >= 0) continue;
        }
        const Y = G.kopie(Z),
          s2 = [...s, r];
        if (!G.schritt(K, Y, { ...sp, [i]: s2 }, i)) continue;
        if (Y.f[i].an != null) da.push(s2);
        /* frühere Figuren, die aufgehalten wurden, zählen im Schlüssel mit */
        else {
          const key = Y.f.map(q => q.x + "," + q.y).join() + Y.offen + (Y.t >> 1);
          if (!neu.has(key))
            neu.set(key, {
              Z: Y,
              s: s2,
              w: d[Y.f[i].y * K.B + Y.f[i].x] - Y.f.reduce((a, q, j) => a + (j === i ? 0 : q.k * K.F[j].takte * 0.5), 0)
            });
        }
      }
    }
    if (da.length) {
      const wert = s => {
        const r = G.alle(K, { ...sp, [i]: s });
        return (r.fest.length ? 1e6 : 0) + r.Z.f.reduce((a, f) => a + (f.an || 0), 0);
      };
      return da.map(s => [wert(s), s]).sort((a, b) => a[0] - b[0])[0][1];
    }
    schicht = [...neu.values()].sort((a, b) => a.w - b.w).slice(0, 250);
  }
  return null;
}
export function loese(K, folge) {
  const sp = {};
  for (const i of folge) if (!(sp[i] = schnellster(K, sp, i))) return null;
  const r = G.alle(K, sp);
  return r.fest.length ? null : { sp, w: G.verloren(K, r.Z), an: r.Z.f.map(f => G.minuten(f.an)) };
}
if (process.argv[1].endsWith("fuss-suche.mjs")) {
  const K = G.vorbereiten(SCHULWEG),
    teil = +process.argv[2] || 0,
    von = +process.argv[3] || 1,
    perm = a => (a.length ? a.flatMap(x => perm(a.filter(y => y !== x)).map(p => [x, ...p])) : [[]]);
  if (!teil) console.log("allein", K.allein.map(G.minuten));
  perm(K.F.map((f, i) => i)).forEach((p, k) => {
    if (k % von !== teil) return;
    const r = loese(K, p);
    console.log(
      p.join(""),
      r
        ? r.w +
            " " +
            r.an +
            " " +
            Object.values(r.sp)
              .map(s => s.join(""))
              .join(" ")
        : "–"
    );
  });
}
