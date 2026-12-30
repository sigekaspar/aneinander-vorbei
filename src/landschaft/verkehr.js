// Grauer Verkehr: Autos im Hintergrund, die von selbst fahren. Sie stehen im Spielstand hinter den eigenen Fahrzeugen (grau: 1)
// und halten sich an dieselben Regeln. Am Ziel verschwinden sie und kommen an einem Strassenende neu herein.
import * as F from "./fahrt.js";
import * as G from "./gehen.js";
import * as Anl from "./anlagen.js";
import * as Ev from "./ereignis.js";
const ARTEN = ["auto", "auto", "kleinbus", "velo", "toeff"],
  FARBEN = ["#b9bcc0", "#a3a7ac", "#c9cbce", "#8f9499", "#b0a99f", "#9aa6ad"];
export const MENGE = ["kein", "wenig", "viel"];
const strassen = S => Object.keys(S.teile).filter(k => F.netzeAuf(S, k).includes("S"));
export const wieviele = S => {
  const n = strassen(S).length;
  return n < 3 ? 0 : S.grau === 2 ? Math.max(2, Math.min(7, Math.round(n / 5))) : S.grau ? Math.max(1, Math.min(3, Math.round(n / 10))) : 0;
};
// Wo Autos herein- und hinausfahren: Strassenenden am Kartenrand, Parkplätze, Wendeplätze. Ohne solche: irgendwo
function tore(S) {
  const T = strassen(S),
    R = T.filter(k => F.strassenende(S, k));
  return R.length > 1 ? R : T;
}
const wahl = (l, zz) => l[Math.floor(zz() * l.length)];
function setz(S, Z, v, T, zz) {
  const K = Z.fz.filter(x => x !== v && x.an === null).map(x => F.koerper(S, x));
  for (let i = 0; i < 6; i++) {
    const von = wahl(T, zz),
      zu = wahl(T, zz);
    if (von === zu) continue;
    const x = F.neuesFahrzeug({ ...S, fz: [] }, v.art, von, zu);
    if (!x) continue;
    const n = F.lauf({ ...S, fz: [x] }).fz[0],
      k = F.koerper(S, n);
    if (K.some(q => F.beruehrt(S, q, k))) continue;
    return Object.assign(v, n, { nr: v.nr, grau: 1, an: null, stau: 0, ruhe: 0 });
  }
  return null;
}
export function dazu(S, Z, zz = Math.random) {
  const T = tore(S);
  for (let i = 0, n = wieviele(S); i < n; i++) {
    const v = { nr: 200 + i, art: ARTEN[i % ARTEN.length], farbe: FARBEN[i % FARBEN.length], grau: 1, an: 0 };
    Z.fz.push(v);
    // Fahrzeuge brauchen auch ohne freien Platz einen gültigen Stand
    if (!setz(S, Z, v, T, zz)) Z.fz.pop();
  }
}
// Vor jeder Minute: Richtung wählen, bei Stau warten oder zurückfahren
export function lenke(S, Z, rest, zz = Math.random) {
  for (const v of Z.fz) {
    if (!v.grau || v.an !== null) continue;
    if (v.ruhe > 0) {
      v.ruhe--;
      continue;
    }
    const A = F.abzweigung(S, v);
    if (A) {
      const L = A.wahl.map(b => [rest(v.art, { k: A.k, a: A.a, b }, [v.zu]), b]).sort((p, q) => p[0] - q[0]);
      F.waehle(S, v, A, L[v.stau > 1 && zz() < 0.3 && L[1][0] < 1e8 ? 1 : 0][1]);
    }
    v.w = F.GAS;
    const b = F.buchtVoraus(S, v);
    if (b > 0) v.weg[b].bucht = v.stau > 0 || zz() < 0.5 ? 1 : 0;
    if (v.stau > 0 && zz() < 0.6) {
      v.w = zz() < 0.3 ? 0 : -9;
      v.ruhe = 1 + Math.floor(zz() * 4);
    }
  }
}
// Übergänge, vor denen der graue Verkehr hält, weil jemand am Rand wartet. Nach einer Minute fährt er wieder, sonst staut es sich
export function vortritt(K, Z) {
  const o = new Map();
  for (const p of Z.leute)
    if (p.an === null) {
      const b = G.LEUTE[p.art].breit;
      for (const [x, y] of G.richtungen(K.n))
        for (const z of G.zonenVon(K, b, p.x + x, p.y + y))
          if (!(Z.liess || []).includes(z)) o.set(z, { ...K.zonen[z], nr: p.nr, grau: 1 });
    }
  return o;
}
// Nach der Minute: Stau merken und am Ziel (oder nach langem Stau) neu hereinkommen. E ist das Ergebnis von F.minute
export function nach(S, Z, E, zz = Math.random) {
  let T = null;
  E.Z.fz.forEach((v, i) => {
    if (!v.grau) return;
    if (v.an === null) {
      v.stau = E.grund[i] && !E.e[i] && !E.grund[i].fuss ? v.stau + 1 : 0;
      v.steht = E.e[i] ? 0 : (v.steht || 0) + 1;
      if (v.ruhe && Z.fz[i].w < 0) v.w = -9;
      if (v.steht < 9) return;
    }
    v.steht = 0;
    v.an = E.Z.t;
    setz(S, E.Z, v, (T ||= tore(S)), zz);
  });
}
// Eine ganze Minute mit Leuten, eigenen Fahrzeugen und grauem Verkehr
export function minute(S, K, Z, rest, zz = Math.random) {
  const grau = Z.fz.some(v => v.grau),
    V = grau ? vortritt(K, Z) : new Map();
  if (grau) lenke(S, Z, rest, zz);
  const E = F.minute(S, Z, [...G.gesperrt(K, Z.leute), ...V.values(), ...Ev.sperren(S, Z, L => G.gesperrt(K, L))]);
  E.geraeumt = Ev.raeume(S, Z, E);
  E.Z.liess = [...V.keys()];
  if (grau) nach(S, Z, E, zz);
  Anl.weiter(S, E.Z);
  return E;
}
