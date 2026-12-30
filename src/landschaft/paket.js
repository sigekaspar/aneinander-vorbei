// Gemeinsam bauen, ohne Bildschirm und Netz, damit prüfbar: was hat sich an einer Landschaft geändert, und wie kommt es
// in eine andere Fassung derselben Landschaft hinein, an der inzwischen auch gebaut wurde?
// Paket: { teile?: { "q,r": Teil oder 0 (weg) }, ganz? (Strecke: alle Teile), fz?, leute?: { neu, anders, weg: [Nummern] }, rest?: { Feld: Wert oder null } }
import * as R from "./regeln.js";
import * as Ev from "./ereignis.js";
import { istNetz } from "./teile.js";
const REST = ["hin", "grau", "mix", "anl"],
  gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b),
  kopie = x => JSON.parse(JSON.stringify(x)),
  HOECHST = { fz: 8, leute: 6 };
// Was ist von A nach B anders? null = nichts
export function unterschied(A, B) {
  const P = {};
  if (A.form === "strecke") {
    // Einfügen verschiebt alle Abschnitte, darum die ganze Reihe
    if (!gleich(A.teile, B.teile)) Object.assign(P, { teile: kopie(B.teile), ganz: 1 });
  } else {
    const t = {};
    for (const k of new Set([...Object.keys(A.teile), ...Object.keys(B.teile)]))
      if (!gleich(A.teile[k], B.teile[k])) t[k] = B.teile[k] ? kopie(B.teile[k]) : 0;
    if (Object.keys(t).length) P.teile = t;
  }
  for (const f of ["fz", "leute"]) {
    const a = A[f] || [],
      b = B[f] || [],
      alt = new Map(a.map(x => [x.nr, x])),
      jetzt = new Set(b.map(x => x.nr)),
      p = {
        neu: b.filter(x => !alt.has(x.nr)),
        anders: b.filter(x => alt.has(x.nr) && !gleich(alt.get(x.nr), x)),
        weg: a.filter(x => !jetzt.has(x.nr)).map(x => x.nr)
      };
    if (p.neu.length || p.anders.length || p.weg.length) P[f] = kopie(p);
  }
  const r = {};
  for (const f of REST) if (!gleich(A[f], B[f])) r[f] = B[f] ?? null;
  if (Object.keys(r).length) P.rest = r;
  return Object.keys(P).length ? P : null;
}
// Passen alle Ränder dieses Teils zu den Nachbarn?
const passt = (S, p) =>
  R.nachbarn(S, p.q, p.r).every((k, i) => {
    const e = R.kante(S.n, p.t, p.rot, i);
    return !k || k === e || (!istNetz(k) && !istNetz(e));
  });
// Setzt das Paket in S ein (S selber wird geändert). darf(q, r): nur dort wird gebaut.
// Liefert true, wenn alles übernommen ist, sonst false: jemand war schneller oder es liegt im Teil von jemand anderem
export function einsetzen(S, P, darf = () => true) {
  let alles = true;
  if (P.ganz) S.teile = kopie(P.teile);
  else if (P.teile) {
    const war = {};
    for (const [k, p] of Object.entries(P.teile)) {
      if (!darf(...k.split(",").map(Number))) {
        alles = false;
        continue;
      }
      war[k] = S.teile[k];
      if (p) S.teile[k] = kopie(p);
      else delete S.teile[k];
    }
    const zurueck = k => {
      if (war[k]) S.teile[k] = war[k];
      else delete S.teile[k];
      delete war[k];
      alles = false;
    };
    // Was am Rand nicht zu dem passt, was andere inzwischen gelegt haben, gilt nicht
    for (let weiter = true; weiter;) {
      weiter = false;
      for (const k of Object.keys(war))
        if (S.teile[k] && !passt(S, S.teile[k])) {
          zurueck(k);
          weiter = true;
        }
    }
    if (!Object.keys(S.teile).length) for (const k of Object.keys(war)) zurueck(k);
  }
  const nummer = new Map(),
    L = f => S[f] || (S[f] = []);
  for (const f of ["fz", "leute"]) {
    const p = P[f];
    if (!p) continue;
    for (const nr of p.weg) {
      const i = L(f).findIndex(x => x.nr === nr);
      if (i >= 0) L(f).splice(i, 1);
    }
    for (const x of p.anders) {
      const i = L(f).findIndex(y => y.nr === x.nr);
      if (i >= 0) L(f)[i] = kopie(x);
    }
  }
  const neue = [];
  for (const f of ["fz", "leute"])
    for (const x of P[f]?.neu || []) {
      if (L(f).length >= HOECHST[f]) {
        alles = false;
        continue;
      }
      // Zwei Geräte können gleichzeitig dieselbe Nummer vergeben
      const da = new Set([...L("fz"), ...L("leute")].map(y => y.nr)),
        y = kopie(x);
      if (da.has(y.nr)) {
        let n = 0;
        while (da.has(n)) n++;
        nummer.set(y.nr, n);
        y.nr = n;
        alles = false; // das andere Gerät muss die neue Nummer erfahren
      }
      L(f).push(y);
      neue.push(y);
    }
  for (const x of neue) if (nummer.has(x.nach)) x.nach = nummer.get(x.nach);
  for (const [f, w] of Object.entries(P.rest || {})) {
    if (w === null) delete S[f];
    else S[f] = w;
  }
  Ev.pruefe(S);
  return alles;
}
// ---------- Aufteilen in 2 bis 4 Teile, von links nach rechts
const spalte = (n, q, r) => (n === 6 ? q + r / 2 : q);
// Feste Grenzen, damit sie beim Weiterbauen nicht wandern: [links, Breite pro Teil]
export function grenzen(S, zahl) {
  const X = Object.values(S.teile).map(p => spalte(S.n, p.q, p.r)),
    a = Math.min(...X) - 0.5,
    b = Math.max(...X) + 0.5,
    breit = Math.max(4, (b - a) / zahl);
  return [Math.round((a + b - breit * zahl) / 2), breit];
}
export const teilVon = (S, G, zahl, q, r) => Math.max(0, Math.min(zahl - 1, Math.floor((spalte(S.n, q, r) - G[0]) / G[1])));
// ---------- Der ganze Stand als Text (baunet.js verschickt Text und liest daraus den Namen)
export const text = o => `name: ${String(o.name).replace(/\s+/g, " ")}\nlandschaft: ${JSON.stringify(o)}`;
export function lies(t) {
  const m = String(t || "").match(/^landschaft:\s*(.*)$/m);
  try {
    const o = m && JSON.parse(m[1]);
    return o && o.S && o.S.teile && (o.S.n === 4 || o.S.n === 6) ? o : null;
  } catch {
    return null;
  }
}
