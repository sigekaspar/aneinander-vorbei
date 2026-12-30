// Was auf der Strasse geschieht: Unfall, Brand, Steinschlag, offene Brücke … und Stopptafeln.
// Auf dem Teil: p.ev = { art, alle?: jede wievielte Minute, von?, bis?: Minuten ab Start }, p.stop = [Richtungen der Karte, aus denen man halten muss].
// Im Spielstand: Z.frei = { Teil: Minute, in der es geräumt wurde }. Ohne Bildschirm, damit prüfbar.
import * as F from "./fahrt.js";
import * as R from "./regeln.js";
import { mitteVon } from "./gehen.js";
import { wege } from "./zeichnen.js";
// braucht: dieses Fahrzeug räumt, wenn es eine Minute lang direkt daneben hält. dauer: so viele Minuten ist jeweils zu
export const EREIGNIS = {
  unfall: { n: "Unfall", wem: "Unfall", braucht: "polizei", l: 52, satz: "Die Polizei räumt den Unfall" },
  brand: { n: "Brand", wem: "Brand", braucht: "feuerwehr", l: 52, satz: "Die Feuerwehr löscht den Brand" },
  verletzt: { n: "Verletzte", wem: "Unfallort", braucht: "ambulanz", l: 40, satz: "Die Ambulanz hilft den Verletzten" },
  gesperrt: { n: "Strasse gesperrt", l: 30, von: 0, bis: 15 },
  fels: { n: "Steinschlag", l: 40, alle: 10, dauer: 2 },
  leute: { n: "Viele Leute", l: 30, alle: 6, dauer: 2 },
  bruecke: { n: "Brücke geht auf", l: 0, alle: 10, dauer: 3 },
  // andere Netze (z), mit Uhrzeit. nur: hält nur diese Fahrzeuge auf
  gleis: { n: "Baum auf dem Gleis", z: "G", l: 40, von: 5, bis: 15 },
  treibholz: { n: "Treibholz", z: "F", l: 40, von: 5, bis: 15 },
  niedrig: { n: "Niedrigwasser", z: "F", l: 100, von: 5, bis: 20, nur: ["frachter", "container"] },
  schnee: { n: "Schneeräumung", z: "P", l: 60, von: 5, bis: 15 },
  gewitter: { n: "Gewitter", z: "L", l: 110, von: 5, bis: 15 },
  nebel: { n: "Nebel", l: 120, von: 5, bis: 20 }
};
export const RAND = 36; // ein Feld und etwas Spielraum
const NUR = { zebra: ["leute"], klapp: ["bruecke"] },
  AUCH = ["eng", "parkiert", "bauS", "bauT", "bank", "insel"],
  FREI = ["unfall", "brand", "verletzt", "gesperrt", "fels", "nebel"],
  NETZ = { G: ["gleis", "nebel"], F: ["treibholz", "niedrig", "nebel"], P: ["schnee"], L: ["gewitter", "nebel"] };
const durch = W => !!W && W.weg.length === 2 && !W.seen.length && !W.fl.length && !W.kreisel && W.pfade.length > 0;
// Auf welchem Netz des Teils liegt ein Ereignis?
const netzVon = (p, art) => EREIGNIS[art].z || "SGFLP".split("").find(z => durch(wege(p.t)[z])) || "S";
// Welche Ereignisse gehen auf diesem Teil?
export function moeglich(p) {
  const N = wege(p.t);
  if (N.S) return !durch(N.S) ? [] : NUR[p.t.x] || (p.t.x && !AUCH.includes(p.t.x) ? [] : FREI);
  if (p.t.x && !/^(tunnelG|bahnhof|ausweichF|fernG|fernL)$/.test(p.t.x)) return [];
  const o = [];
  for (const z in NETZ) if (durch(N[z])) o.push(...NETZ[z].filter(a => !o.includes(a)));
  return o;
}
// Aus welchen Richtungen der Karte könnte hier eine Stopptafel stehen?
export function arme(n, p) {
  const S = wege(p.t).S;
  return !S || S.weg.length < 3 || S.kreisel ? [] : S.weg.map(a => (a + p.rot) % n).sort((a, b) => a - b);
}
// Nach dem Bauen: was nicht mehr geht, fällt weg
export function pruefe(S) {
  for (const p of Object.values(S.teile)) {
    if (p.ev && !moeglich(p).includes(p.ev.art)) delete p.ev;
    if (p.stop) {
      const A = arme(S.n, p);
      p.stop = p.stop.filter(a => A.includes(a));
      if (!p.stop.length) delete p.stop;
    }
  }
}
export const neu = art => ({
  art,
  ...(EREIGNIS[art].alle ? { alle: EREIGNIS[art].alle } : {}),
  ...(EREIGNIS[art].bis ? { von: EREIGNIS[art].von, bis: EREIGNIS[art].bis } : {})
});
// Fläche auf der Karte, die gesperrt ist
export function zone(S, k) {
  const p = S.teile[k],
    N = wege(p.t),
    z = netzVon(p, p.ev.art),
    m = mitteVon(N[z]),
    w = (p.rot * 2 * Math.PI) / S.n,
    [mx, my] = R.mitte(S.n, p.q, p.r),
    q = N[z].pfade[0],
    E = EREIGNIS[p.ev.art];
  return {
    x: mx + m.x * Math.cos(w) - m.y * Math.sin(w),
    y: my + m.x * Math.sin(w) + m.y * Math.cos(w),
    a: m.a + w,
    l: E.l || Math.min(96, (N.F?.pfade[0].w1 || 60) + 16),
    w: z === "L" ? 130 : Math.max(q.w1, q.w2),
    gegen: z === "L" ? "P" : z,
    ...(z === "L" ? { luft: 1 } : {}),
    ...(E.nur ? { nur: E.nur } : {}),
    k
  };
}
export const liste = S => Object.keys(S.teile).filter(k => S.teile[k].ev);
// Ist es in Minute t zu? Im Takt immer am Ende eines Abstands, damit am Anfang freie Fahrt ist
export function zuUm(S, k, t, frei) {
  const v = S.teile[k].ev,
    E = EREIGNIS[v.art];
  if (E.braucht) return !frei?.[k];
  if (v.bis) return t >= (v.von || 0) && t < v.bis;
  return t % v.alle >= v.alle - E.dauer;
}
// Minuten, bis es wechselt (nur im Takt oder mit fester Zeit)
export function wechsel(S, k, t) {
  const z = zuUm(S, k, t);
  for (let i = 1; i < 130; i++) if (zuUm(S, k, t + i) !== z) return i;
  return null;
}
// Steht oder geht gerade jemand darauf, wartet die Sperre im Takt
function besetzt(S, Z, z, K) {
  if (Z.fz.some(v => v.an === null && F.trifftZone(F.koerper(S, v), z))) return true;
  return !!K && S.teile[z.k].ev.art === "bruecke" && K.gesperrt(Z.leute || []).some(q => q.k === z.k);
}
// Alle Sperren, die in der nächsten Minute gelten. auf(leute) liefert die Übergänge mit Leuten darauf
export function sperren(S, Z, auf) {
  const o = [];
  for (const k of liste(S)) {
    if (S.teile[k].ev.art === "nebel" || !zuUm(S, k, Z.t, Z.frei)) continue; // Nebel macht nur langsam (anlagen.js)
    const z = zone(S, k),
      E = EREIGNIS[S.teile[k].ev.art];
    if (E.dauer && besetzt(S, Z, z, auf && { gesperrt: auf })) continue;
    o.push({ ...z, ev: k });
  }
  return o;
}
// Nach der Minute: Hat das richtige Fahrzeug eine Minute lang direkt daneben gehalten? E ist das Ergebnis von F.minute
export function raeume(S, Z, E) {
  const neu = [];
  for (const k of liste(S)) {
    const b = EREIGNIS[S.teile[k].ev.art].braucht;
    if (!b || Z.frei?.[k]) continue;
    const z = zone(S, k),
      gross = { ...z, l: z.l + 2 * RAND, w: z.w + 2 * RAND },
      i = Z.fz.findIndex((v, i) => v.art === b && v.an === null && !v.wart && !E.e[i] && F.trifftZone(F.koerper(S, v), gross));
    if (i < 0) continue;
    E.Z.frei = { ...E.Z.frei, [k]: E.Z.t };
    neu.push({ k, nr: Z.fz[i].nr });
  }
  return neu;
}
// Fahrzeuge, die es braucht, aber die niemand steuert
export const fehlt = S => [
  ...new Set(
    liste(S)
      .map(k => EREIGNIS[S.teile[k].ev.art].braucht)
      .filter(a => a && !S.fz.some(x => x.art === a))
  )
];
// Für die Probe: wer räumen muss, fährt dort vorbei. null, wenn jemand nicht hinkommt
export function mitRaeumern(S) {
  const T = { ...S, fz: [...S.fz] };
  for (const k of liste(S)) {
    const b = EREIGNIS[S.teile[k].ev.art].braucht;
    if (!b || T.fz.some(x => x.art === b && [x.zu, ...(x.via || [])].includes(k))) continue;
    let ok = false;
    for (const [i, x] of T.fz.entries()) {
      if (x.art !== b || x.von === k) continue;
      const via = x.via || [];
      for (let j = 0; j <= via.length && !ok; j++) {
        const y = F.neuesFahrzeug({ ...S, fz: [] }, x.art, x.von, x.zu, [...via.slice(0, j), k, ...via.slice(j)]);
        if (!y || y.start.b !== x.start.b) continue;
        T.fz[i] = Object.assign(y, F.behalte(x));
        ok = true;
      }
      if (ok) break;
    }
    if (!ok) return null;
  }
  return T;
}
// Ein Räumfahrzeug aufstellen: möglichst weit weg, mit Halt an allen passenden Orten (was: "e" = Einsatz)
export function raeumer(S, art) {
  const T = Object.keys(S.teile).filter(k => F.netzeAuf(S, k).includes("S")),
    da = liste(S).filter(k => EREIGNIS[S.teile[k].ev.art].braucht === art),
    enden = T.filter(k => F.strassenende(S, k)),
    lage = k => R.mitte(S.n, S.teile[k].q, S.teile[k].r),
    weit = k => Math.hypot(lage(k)[0] - lage(da[0])[0], lage(k)[1] - lage(da[0])[1]);
  if (!da.length) return null;
  // Strassenenden zuerst, davon die am weitesten weg
  const starts = T.filter(k => !S.teile[k].ev).sort((a, b) => enden.includes(b) - enden.includes(a) || weit(b) - weit(a));
  for (const von of starts)
    for (const zu of [...enden, ...da, ...T])
      for (const D of da.length > 1 ? [da, [...da].reverse()] : [da]) {
        if (zu === von || (S.teile[zu].ev && !da.includes(zu))) continue;
        const via = D.filter(k => k !== zu),
          x = F.neuesFahrzeug(S, art, von, zu, via);
        if (!x || !F.platzFrei(S, x)) continue;
        if (via.length) x.was = Object.fromEntries(via.map(k => [k, "e"]));
        return x;
      }
  return null;
}
