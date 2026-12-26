// Sucht eine dichte Beispiellandschaft mit vielen Begegnungen auf der Strasse und zu Fuss: node beispiel.mjs strecke|kachel|waben Sekunden Zufall
import * as R from "../../src/landschaft/regeln.js";
import * as F from "../../src/landschaft/fahrt.js";
import * as G from "../../src/landschaft/gehen.js";
import * as T from "../../src/landschaft/teile.js";
import fs from "node:fs";
const [form, sek, saat] = [process.argv[2], +process.argv[3], +process.argv[4]],
  reihe = form === "strecke",
  z = R.zufall(saat),
  t0 = Date.now(),
  n = form === "waben" ? 6 : 4;
const drin = (q, r) =>
  reihe
    ? r === 0 && q >= 0 && q < 10
    : n === 6
      ? Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) <= 3
      : Math.abs(q) <= 3 && Math.abs(r) <= 2.5;
const REIHE = reihe
  ? ["ausweich", "eng", "zebra", "bank", "klapp", "bauT", "halt", "platz"]
  : ["ausweich", "eng", "kreisel", "bahnhof", "klapp", "platz", "zebra", "bank", "bauT", "hafen", "start"];
let best = null,
  v = 0;
while (Date.now() - t0 < sek * 1000) {
  v++;
  const S = R.neu(form);
  let ok = true;
  const son = REIHE.filter(() => z() < 0.6).sort(() => z() - 0.5);
  while (ok) {
    const P = R.plaetze(S).filter(p => drin(...p));
    if (!P.length) break;
    const nb = p => R.nachbarn(S, ...p).filter(Boolean).length;
    P.sort((a, b) => nb(b) - nb(a) + z() - 0.5);
    const [q, r] = P[0];
    const w = { arten: new Set(), welt: "", form: "", x: "", ort: z() < 0.22 };
    let L = [];
    if (son.length && z() < 0.55) {
      w.x = son[0];
      w.welt = T.SONDER[son[0]].welt;
      w.ort = false;
      L = R.vorschlaege(S, q, r, w).liste;
      w.x = w.welt = "";
    }
    if (!L.length && reihe && z() < 0.35) {
      w.welt = ["schiene", "wasser", "fuss", "strasse"][Math.floor(z() * 4)];
      w.ort = false;
      L = R.vorschlaege(S, q, r, w).liste;
      w.welt = "";
    }
    if (!L.length) L = R.vorschlaege(S, q, r, w).liste;
    if (!L.length) {
      w.ort = false;
      L = R.vorschlaege(S, q, r, w).liste;
    }
    let b = null;
    for (const g of L)
      for (const rot of g.rots) {
        let s = z() * 1.6;
        const N = T.netze(g.t.e);
        for (let i = 0; i < n; i++) {
          const k = R.kante(n, g.t, rot, i),
            [x, y] = R.DIRS[n][i],
            nq = q + x,
            nr = r + y;
          if (T.istNetz(k) && !S.teile[R.key(nq, nr)]) {
            const y2 = T.netz(k);
            s += drin(nq, nr) ? (y2 === "S" ? 1 : y2 === "W" ? 0.8 : y2 === "L" ? 0.1 : 0.35) : reihe && nr ? -0.1 : -6;
          }
        }
        for (const k in N) {
          if (N[k].weg.length === 1 && k !== "L" && !g.t.x) s -= 1.4;
          if ((k === "S" || k === "W") && N[k].weg.length === 3) s += 0.5;
          if (N[k].weg.length > 3) s -= 1;
        }
        if (new Set(g.t.e.filter(T.istNetz)).size > 2) s -= 0.6;
        if (g.t.x) s += 1.5;
        if (!b || s > b[0]) b = [s, g, rot];
      }
    if (!b) {
      ok = false;
      break;
    }
    R.setze(S, q, r, b[1].t, b[2]);
    if (b[1].t.x && son[0] === b[1].t.x) son.shift();
  }
  if (!ok) continue;
  const X = new Set(
      Object.values(S.teile)
        .map(p => p.t.x)
        .filter(Boolean)
    ),
    K = G.gehnetz(S),
    zahl = reihe ? 4 : 5;
  if (reihe && Object.keys(S.teile).length < 10) continue;
  for (let u = 0; u < 3; u++) {
    for (const _ of F.verteile(S, zahl, z)) void _;
    if (S.fz.length < zahl) break;
    const al = S.fz.map(x => F.allein(S, x)),
      lo = F.loese(S, z, 300);
    if (!lo) continue;
    S.leute = G.verteileLeute(S, K, 4, z);
    if (S.leute.length < 4) break;
    const wege = Object.values(S.teile).filter(p => p.t.e.includes("n")).length,
      zs = new Set(S.fz.map(x => F.FAHRZEUGE[x.art].z)),
      breit = S.leute.some(x => G.LEUTE[x.art].breit === 2);
    const s =
      zs.size * 6 +
      X.size * 1.2 +
      Math.min(wege, 6) * 1.2 +
      al.reduce((a, b) => a + Math.min(b, 12), 0) / 8 +
      Math.min(6, lo - Math.max(...al)) * 0.4 +
      (X.has("ausweich") ? 3 : 0) +
      (breit ? 3 : 0) +
      new Set(S.leute.map(x => x.art)).size +
      S.leute.reduce((a, x) => a + Math.min(x.d, 45), 0) / 30 +
      S.fz.filter(x => F.FAHRZEUGE[x.art].z === "S").length;
    if (!best || s > best.s)
      best = {
        s,
        S: JSON.parse(JSON.stringify(S)),
        t:
          [...X].join(" ") +
          " | " +
          S.fz.map(x => x.art).join(" ") +
          " | " +
          S.leute.map(x => x.art + x.d).join(" ") +
          " | allein " +
          al.join() +
          " zusammen " +
          lo +
          " Wege " +
          wege
      };
  }
}
console.log(form, v, best && best.s.toFixed(1), best && best.t);
if (best) fs.writeFileSync(`/tmp/beispiel-${form}-${saat}.json`, JSON.stringify(best.S));
