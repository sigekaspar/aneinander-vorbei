// Zufallskarte: würfelt eine Landschaft samt Fahrzeugen und Leuten und behält nur, was nachweislich aufgeht. Ohne Bildschirm, damit prüfbar.
import * as R from "./regeln.js";
import * as F from "./fahrt.js";
import * as G from "./gehen.js";
import { SONDER, netz, netze, istNetz } from "./teile.js";
import { pruefe, mitLuft } from "./loesung.js";
// art: Kante des ersten Stücks, netz: wie gern ein Weg weitergeht, son: Besonderes, davon wird ein Teil eingebaut, fz und leute: so viele
const STRASSE = ["ausweich", "eng", "kreisel", "klapp", "zebra", "bank", "bauT", "parkiert"];
export const WELT = {
  strasse: { n: "Strasse", art: "q", netz: { S: 1, W: 0.4 }, son: STRASSE, fz: 4, leute: 2 },
  fuss: { n: "Zu Fuss", art: "q", netz: { S: 0.8, W: 1 }, son: ["zebra", "platz", "bank", "bauT", "zebra", "parkiert"], fz: 2, leute: 5 },
  schiene: { n: "Schiene", art: "g", netz: { G: 0.8, S: 0.1 }, son: ["bahnhof", "wechsel", "tunnelG", "bahnhof"], fz: 3, leute: 0 },
  wasser: { n: "Wasser", art: "f", netz: { F: 0.9, S: 0.1 }, son: ["hafen", "ausweichF", "schleuse", "klapp", "hafen"], fz: 3, leute: 0 },
  luft: { n: "Luft", art: "l", netz: { L: 1, P: 0.8 }, son: ["start", "platzh", "start", "sprung"], fz: 3, leute: 0 },
  alle: {
    n: "Alles zusammen",
    art: "q",
    netz: { S: 0.9, G: 0.9, F: 0.9, L: 0.7, W: 0.6, P: 0.4 },
    son: ["bahnhof", "hafen", "klapp", "start", "platzh", "zebra", "ausweich"],
    fz: 6,
    leute: 3
  }
};
const REIHE = {
  strasse: ["ausweich", "eng", "parkiert", "bauS", "insel", "bank", "halt", "ausweich"],
  fuss: ["zebra", "bank", "bauT", "zebra", "parkiert"],
  schiene: ["bahnhof", "wechsel", "tunnelG"],
  wasser: ["ausweichF", "schleuse", "ausweichF"],
  luft: []
};
// Auf der Strecke gibt es immer nur einen Weg, darum keine Karte «Alles zusammen»
export const moeglich = (form, welt) => !!WELT[welt] && (form !== "strecke" || !!REIHE[welt]);
const wahl = (l, zz) => l[Math.floor(zz() * l.length)];
// Eine leere Landschaft, bei der am Rand möglichst nichts offen bleibt. Liefert nach jedem Stück, am Ende S oder null
export function* landschaft(form, welt, zz) {
  const w0 = WELT[welt],
    reihe = form === "strecke",
    n = form === "waben" ? 6 : 4,
    [b, h] = wahl(
      welt === "alle"
        ? [[2, 2]]
        : [
            [2, 1],
            [1, 2],
            [2, 2]
          ],
      zz
    ),
    lang = 6 + Math.floor(zz() * 4),
    drin = (q, r) =>
      reihe
        ? r === 0 && q >= 0 && q < lang
        : n === 6
          ? Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) <= 2
          : Math.abs(q) <= b && Math.abs(r) <= h,
    S = R.neu(form, w0.art),
    erstes = S.teile["0,0"].t;
  if (!reihe) erstes.e = erstes.e.map(k => (k === "q" ? w0.art : k));
  erstes.s = Math.floor(zz() * 1e9);
  let son = (reihe ? REIHE[welt] : w0.son).filter(() => zz() < 0.75).sort(() => zz() - 0.5);
  for (;;) {
    const P = R.plaetze(S).filter(p => drin(...p));
    if (!P.length) return S;
    const nb = new Map(P.map(p => [p, R.nachbarn(S, ...p).filter(Boolean).length + zz() * 0.5]));
    P.sort((x, y) => nb.get(y) - nb.get(x));
    const [q, r] = P[0],
      w = { arten: new Set(), welt: "", form: "", x: "", ort: zz() < 0.22 },
      suche = () => R.vorschlaege(S, q, r, w).liste;
    let L = [];
    for (const x of zz() < 0.7 ? son.slice(0, 2) : []) {
      if (L.length) break;
      L = R.vorschlaege(S, q, r, { ...w, x, welt: SONDER[x].welt, ort: false }).liste;
    }
    if (!L.length) L = suche();
    if (!L.length) {
      w.ort = false;
      L = suche();
    }
    let best = null;
    for (const g of L)
      for (const rot of g.rots) {
        let s = zz() * 1.6;
        for (let i = 0; i < n; i++) {
          const k = R.kante(n, g.t, rot, i),
            [x, y] = R.DIRS[n][i];
          if (!istNetz(k) || S.teile[R.key(q + x, r + y)]) continue;
          s += drin(q + x, r + y) ? (w0.netz[netz(k)] ?? -0.3) : reihe ? 0 : -1.5;
        }
        const N = netze(g.t.e);
        for (const z in N) {
          if (N[z].weg.length === 1 && z !== "L" && !g.t.x) s -= 1.4;
          if (N[z].weg.length === 3 && w0.netz[z]) s += 0.5;
          if (N[z].weg.length > 3) s -= 1;
        }
        if (g.t.x) s += 1.5;
        if (!best || s > best[0]) best = [s, g, rot];
      }
    if (!best) return null;
    R.setze(S, q, r, best[1].t, best[2]);
    const x = best[1].t.x;
    if (son.includes(x)) son = son.filter((_, i) => i !== son.indexOf(x));
    yield;
  }
}
const netzVon = x => F.FAHRZEUGE[x.art].z;
// Ergebnis: spielbare Landschaft mit Ankunftszeiten, oder null. zeit: so lange wird die beste gesucht, notfalls bis zum Dreifachen
export function* wuerfle(form, welt, zz = Math.random, zeit = 5000, hin = false) {
  const W = WELT[welt],
    ab = Date.now(),
    vorbei = f => Date.now() - ab > zeit * f;
  let best = null;
  while (!vorbei(best ? 1 : 3)) {
    const S = yield* landschaft(form, welt, zz);
    if (!S) continue;
    const zahl = Math.max(2, W.fz - (zz() < 0.4 ? 1 : 0));
    yield* hin ? F.hinueber(S, 4, zz) : F.verteile(S, zahl, zz);
    const Z = S.fz.map(netzVon),
      N = new Set(Z);
    // Es muss um die gewählte Welt gehen, und mindestens zwei müssen aneinander vorbei
    if (S.fz.length < 2) continue;
    if (welt === "alle" ? N.size < 3 : !W.netz[Z[0]] || Z.filter(z => (W.netz[z] || 0) >= 0.8).length < 2) continue;
    const K = G.gehnetz(S);
    S.leute = W.leute && !hin ? G.verteileLeute(S, K, W.leute, zz) : [];
    if (welt === "fuss" && S.leute.length < 3) continue;
    yield;
    const l = yield* pruefe(S, K, zz, 700);
    if (!l) continue;
    const alle = [...S.fz, ...S.leute],
      allein = Math.max(...S.fz.map(x => F.allein(S, x) || 0));
    for (const x of alle) x.frist = mitLuft(l.an.get(x.nr));
    if (hin) S.hin = true;
    const s =
      new Set(alle.map(x => x.art)).size +
      N.size * (welt === "alle" ? 2 : 0) +
      Math.min(6, Math.max(0, l.t - allein)) + // hier muss jemand warten
      new Set(Object.values(S.teile).map(p => p.t.x)).size * 0.7 -
      Math.max(0, l.t - 25) * 0.3;
    if (!best || s > best.s) best = { s, S, t: l.t };
  }
  return best && { S: best.S, t: best.t };
}
