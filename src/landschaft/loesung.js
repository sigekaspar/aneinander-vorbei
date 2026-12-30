// «Lösbar?»: spielt die Landschaft mit allen Leuten und Fahrzeugen selber durch, mit denselben Regeln wie beim Spielen.
import * as F from "./fahrt.js";
import * as G from "./gehen.js";
import * as V from "./verkehr.js";
import * as Anl from "./anlagen.js";
import * as Ev from "./ereignis.js";
const { LEUTE } = G;
// Zeiten, die jemand allein mindestens braucht: nr → Minuten
export const mindestens = S => new Map([...S.leute.map(x => [x.nr, G.alleinP(x)]), ...S.fz.map(x => [x.nr, F.allein(S, x) ?? 0])]);
// Zeit zum Vorgeben, wenn der gefundene Weg m Minuten braucht: etwas Luft, weil Menschen nicht rechnen wie der Computer
export const mitLuft = m => m + Math.max(2, Math.ceil(m / 5));
// Minuten zu spät, am Ziel und bei allen Lieferungen zusammen
export const verspaetung = (x, an, hz = {}) =>
  (x.frist ? Math.max(0, an - x.frist) : 0) + Object.entries(x.bis || {}).reduce((s, [k, b]) => s + Math.max(0, (hz[k] ?? 0) - b), 0);
// Als Schrittfolge, damit das Handy dazwischen zeichnen kann.
// Ergebnis: null (niemand fand einen Weg) oder { spaet: Minuten zu spät (0 = alle pünktlich), t, an: Map nr → Minute }
export function* pruefe(S0, K, zz, zeit = 5000, hoechst = 90) {
  const S = Ev.mitRaeumern(S0);
  if (!S) return null;
  if (S.anl) S.anl = 2; // der Computer bedient Schleusen und Tower
  S.fz = S.fz.filter(x => !F.bleibt(x)); // darum braucht es dafür kein Kontrollschiff
  const ende = Date.now() + zeit,
    rest = F.restMerker(S),
    alle = [...S.leute, ...S.fz],
    wege = new Map(S.leute.map(x => [x.nr, [...(x.halte || []), x.ziel].map(z => G.flut(K, LEUTE[x.art].breit, ...z))]));
  // Haben alle eine Zeit, genügt der erste pünktliche Weg. Sonst noch etwas weitersuchen, damit die Zeiten nicht zu lang werden
  const fest = alle.every(x => x.frist);
  hoechst += Math.max(0, ...alle.map(x => x.ab || 0));
  let best = null,
    bis = ende;
  do {
    let Z = F.lauf(S);
    Z.leute = G.stand(S.leute);
    V.dazu(S, Z, zz);
    Anl.start(S, Z);
    const eigene = () => [...Z.fz.slice(0, S.fz.length), ...Z.leute];
    const f = F.fahrer(S, Z, zz, rest),
      stau = new Map();
    let offen = [];
    const steht = zone =>
      Z.fz.find(v => v.an === null && F.trifftZone(F.koerper(S, v), zone))?.nr ??
      (offen.some(q => q.k === zone.k && zone.art === "b") ? -1 : null);
    while (Z.t < hoechst && eigene().some(x => x.an === null)) {
      offen = Ev.sperren(S, Z, L => G.gesperrt(K, L));
      for (const p of Z.leute) if (p.an === null) gehe(S, K, Z, p, wege.get(p.nr)[p.h || 0], stau, steht, zz);
      f.lenke(Z);
      const E = V.minute(S, K, Z, rest, zz);
      f.nach(Z, E);
      G.minuteVorbei(S.n, E.Z.leute, S.leute, E.Z.t);
      Anl.anschluss(E.Z);
      Z = E.Z;
      yield;
    }
    if (eigene().some(x => x.an === null)) continue;
    const an = new Map(eigene().map(x => [x.nr, x.an])),
      hz = new Map(eigene().map(x => [x.nr, x.hz || {}])),
      spaet = alle.reduce((s, x) => s + verspaetung(x, an.get(x.nr), hz.get(x.nr)), 0);
    if (!best) bis = Math.min(ende, Date.now() + zeit / 3);
    if (!best || spaet < best.spaet || (spaet === best.spaet && Z.t < best.t)) best = { spaet, t: Z.t, an, hz };
  } while (Date.now() < (best && !best.spaet ? bis : ende) && !(best && !best.spaet && fest));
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
