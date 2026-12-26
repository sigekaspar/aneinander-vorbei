// Prüft, ob man überall gehen kann: auf jedem Strassenteil hängen alle Trottoirs zusammen, auch für breite Leute. node gehen-pruefen.mjs 4|6
import * as R from "../../src/landschaft/regeln.js";
import * as G from "../../src/landschaft/gehen.js";
import * as T from "../../src/landschaft/teile.js";
const n = +process.argv[2],
  z = R.zufall(n),
  alle = Object.keys(T.ARTEN).slice(6),
  son = Object.keys(T.SONDER),
  X = {},
  t0 = Date.now();
let teile = 0,
  welten = 0,
  felder = 0,
  rand = 0,
  randNein = 0;
const leer = () => ({ arten: new Set(), welt: "", form: "", x: "", ort: false });
const gesehen = new Set();
while (Date.now() - t0 < 20000) {
  const S = R.neueWelt(n);
  for (let i = 0; i < 30; i++) {
    const P = R.plaetze(S),
      [q, r] = P[Math.floor(z() * P.length * 0.6)],
      w = leer(),
      u = z();
    if (u < 0.4) {
      w.x = son[Math.floor(z() * son.length)];
      w.welt = T.SONDER[w.x].welt;
    } else if (u < 0.8) w.arten.add(alle[Math.floor(z() * alle.length)]);
    let l = R.vorschlaege(S, q, r, w).liste;
    if (!l.length) l = R.vorschlaege(S, q, r, leer()).liste;
    const g = l[Math.floor(z() * z() * Math.min(8, l.length))];
    R.setze(S, q, r, g.t, g.rots[0]);
  }
  welten++;
  const K = G.gehnetz(S);
  felder += K.F.size;
  for (const [k, p] of Object.entries(S.teile)) {
    const nam = p.t.e.join("") + (p.t.x ? " " + p.t.x : "");
    if (gesehen.has(nam)) continue;
    gesehen.add(nam);
    teile++;
    const N = T.netze(p.t.e);
    if (!N.S && !N.W) continue;
    // Jeder Strassen- und Wegrand muss vom Halteplatz aus innerhalb des Teils erreichbar sein (nur dieses Teil allein)
    const K1 = G.gehnetz({ n, teile: { "0,0": { q: 0, r: 0, rot: 0, t: p.t } } });
    for (const b of [1, 2]) {
      const C = [];
      const da = new Set();
      for (const kk of K1.F.keys()) {
        const [x, y] = kk.split(",").map(Number);
        if (da.has(kk) || !G.passt(K1, b, x, y)) continue;
        const M = G.flut(K1, b, x, y);
        for (const q of M.keys()) da.add(q);
        if (M.size > (b === 1 ? 5 : 3) && [...M.keys()].some(q => K1.F.get(q)?.a !== "u")) C.push(M.size);
      }
      // gerade Strasse ohne Zebra: zwei Seiten sind normal
      const seiten =
        N.S && !N.S.weg.some(i => p.t.e[i] === "a")
          ? N.S.weg.length === 2 && !["zebra", "kreisel"].includes(p.t.x) && !(N.W && N.W.gerade)
            ? 2
            : 1
          : 9;
      if (C.length > seiten || (!C.length && seiten < 9 && p.t.x !== "tunnelS")) {
        const q = b + (C.length ? " getrennt " : " nichts ") + (p.t.x || Object.keys(N).join("") + " " + N.S?.form);
        (X[q] ||= [0, nam, C.join()])[0]++;
      }
    }
  }
}
void rand;
void randNein;
console.log(n, "Welten", welten, "Teile", teile, "Felder/Welt", Math.round(felder / welten));
console.log(
  Object.entries(X)
    .sort((a, b) => b[1][0] - a[1][0])
    .slice(0, 30)
    .map(x => x[0] + "  " + x[1].join(" | "))
    .join("\n")
);
