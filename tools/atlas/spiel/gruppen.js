/* «Hinüber» lösen: eine Seite wartet vor der Engstelle, die andere fährt ganz durch, dann umgekehrt. Das gewürfelte Suchen des Spiels findet das bei vielen Fahrzeugen kaum */
import * as F from "../../../src/landschaft/fahrt.js";
export function gruppen(S0) {
  let best = null;
  for (const zuerst of [0, 1]) {
    const S = { ...S0, anl: undefined }, seite = x => (parseInt(x.zu) > parseInt(x.von) ? 0 : 1);
    let Z = F.lauf(S), still = 0;
    while (Z.t < 150 && Z.fz.some(v => v.an === null)) {
      const offen = Z.fz.some((v, i) => v.an === null && seite(S.fz[i]) === zuerst);
      Z.fz.forEach((v, i) => { v.w = offen && seite(S.fz[i]) !== zuerst ? 0 : F.GAS; v.l = 0; });
      const E = F.minute(S, Z); still = E.e.some(Boolean) ? 0 : still + 1; Z = E.Z; if (still > 6) break;
    }
    if (Z.fz.every(v => v.an !== null) && (!best || Z.t < best.t)) best = { spaet: 0, t: Z.t, an: new Map(Z.fz.map(v => [v.nr, v.an])), hz: new Map(Z.fz.map(v => [v.nr, v.hz || {}])) };
  }
  return best;
}
