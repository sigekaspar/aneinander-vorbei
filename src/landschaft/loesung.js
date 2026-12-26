// «Lösbar?»: spielt die Landschaft mit allen Leuten und Fahrzeugen selber durch, mit denselben Regeln wie beim Spielen.
import * as F from "./fahrt.js";
import * as G from "./gehen.js";
const { LEUTE } = G;
// Zeiten, die jemand allein mindestens braucht: nr → Minuten
export const mindestens = S => new Map([...S.leute.map(x => [x.nr, G.alleinP(x)]), ...S.fz.map(x => [x.nr, F.allein(S, x) ?? 0])]);
// Als Schrittfolge, damit das Handy dazwischen zeichnen kann.
// Ergebnis: null (niemand fand einen Weg) oder { spaet: Minuten zu spät (0 = alle pünktlich), t, an: Map nr → Minute }
export function* pruefe(S, K, zz, zeit = 5000, hoechst = 90) {
  const ende = Date.now() + zeit,
    rest = F.restMerker(S),
    alle = [...S.leute, ...S.fz],
    wege = new Map(S.leute.map(x => [x.nr, [...(x.halte || []), x.ziel].map(z => G.flut(K, LEUTE[x.art].breit, ...z))]));
  let best = null;
  do {
    let Z = F.lauf(S);
    Z.leute = G.stand(S.leute);
    const f = F.fahrer(S, Z, zz, rest),
      stau = new Map(),
      steht = zone => Z.fz.find(v => v.an === null && F.trifftZone(F.koerper(S, v), zone))?.nr ?? null;
    while (Z.t < hoechst && [...Z.fz, ...Z.leute].some(x => x.an === null)) {
      for (const p of Z.leute) if (p.an === null) gehe(S, K, Z, p, wege.get(p.nr)[p.h || 0], stau, steht, zz);
      f.lenke(Z);
      const E = F.minute(S, Z, G.gesperrt(K, Z.leute));
      f.nach(Z, E);
      G.minuteVorbei(S.n, E.Z.leute, S.leute, E.Z.t);
      Z = E.Z;
      yield;
    }
    if ([...Z.fz, ...Z.leute].some(x => x.an === null)) continue;
    const an = new Map([...Z.fz, ...Z.leute].map(x => [x.nr, x.an])),
      spaet = alle.reduce((s, x) => s + (x.frist ? Math.max(0, an.get(x.nr) - x.frist) : 0), 0);
    if (!best || spaet < best.spaet) best = { spaet, t: Z.t, an };
  } while (Date.now() < ende && !(best && !best.spaet));
  return best;
}
// Eine Person geht ihre Minute: möglichst direkt, und wenn es klemmt auch einmal zur Seite
function gehe(S, K, Z, p, M, stau, steht, zz) {
  const x = S.leute.find(y => y.nr === p.nr),
    s0 = stau.get(p.nr) || 0,
    hier = () => M.get(p.x + "," + p.y),
    vorher = hier();
  for (let i = 0; i < LEUTE[p.art].schritte && !G.amZiel(S.n, p, x); i++) {
    const D = G.richtungen(S.n)
      .map(([a, b], r) => [(M.get(p.x + a + "," + (p.y + b)) ?? 1e9) + zz() * (s0 ? 1 + s0 * 3 : 0.5), r])
      .sort((a, b) => a[0] - b[0]);
    for (const [d, r] of D) {
      if (d > 1e8) break;
      const g = G.geh(K, Z.leute, p, r, steht);
      if (!g || g.art === "fahrzeug") break;
    }
  }
  stau.set(p.nr, hier() < vorher ? 0 : s0 + 1);
}
