// Fahren auf der gebauten Landschaft, Minute für Minute selber gesteuert. Ohne Bildschirm, damit prüfbar.
// - 1 Feld = 3 cm. Ein gerades Stück hat 5 Felder. Alles geht auf ganze Felder und ganze Minuten auf.
// - Tempo: nur so schnell, wie es auf dem ganzen Stück dieser Minute erlaubt ist.
// - Wer sonst jemanden berühren würde, bremst von selbst und bleibt vorher stehen.
// - An einer Abzweigung ohne Wahl hält das Fahrzeug davor an.
import * as R from "./regeln.js";
import { ARTEN, netz, breite, SONDER, kreuzen, HINDERNIS } from "./teile.js";
import { wege } from "./zeichnen.js";
export const FELD = 30,
  GAS = 99;
// max und Grenzen in Feldern pro Minute; kmh = km/h pro Feld wie im Spiel (Strasse 10, Schiene 20, Wasser 5, Luft 100)
export const FAHRZEUGE = {
  velo: { n: "Velo", z: "S", W: 7, L: 21, max: 2, rv: 1 },
  toeff: { n: "Töff", z: "S", W: 9, L: 24, max: 8, rv: 1 },
  auto: { n: "Auto", z: "S", W: 21, L: 52, max: 8, rv: 2 },
  // selten: kommt beim zufälligen Verteilen nicht vor
  taxi: { n: "Taxi", z: "S", W: 21, L: 52, max: 8, rv: 2 },
  pizza: { n: "Pizzakurier", z: "S", W: 9, L: 26, max: 7, rv: 1 },
  polizei: { n: "Polizei", z: "S", W: 21, L: 52, max: 8, rv: 2, selten: 1 },
  ambulanz: { n: "Ambulanz", z: "S", W: 24, L: 62, max: 8, rv: 2, selten: 1 },
  feuerwehr: { n: "Feuerwehr", z: "S", W: 28, L: 88, max: 7, rv: 1, selten: 1 },
  kleinbus: { n: "Kleinbus", z: "S", W: 24, L: 62, max: 7, rv: 2 },
  lastwagen: { n: "Lastwagen", z: "S", W: 28, L: 88, max: 6, rv: 1 },
  bus: { n: "Gelenkbus", z: "S", W: 28, L: 116, max: 6, rv: 1, wagen: 2 },
  zug: { n: "Regiozug", z: "G", W: 29, L: 126, max: 7, rv: 2, wagen: 2 },
  gueterzug: { n: "Güterzug", z: "G", W: 29, L: 138, max: 5, rv: 2, wagen: 2 },
  ic: { n: "Intercity", z: "G", W: 29, L: 146, max: 9, rv: 2, wagen: 2 },
  boot: { n: "Kursschiff", z: "F", W: 19, L: 62, max: 4, rv: 1 },
  frachter: { n: "Frachtschiff", z: "F", W: 28, L: 100, max: 2, rv: 1 },
  faehre: { n: "Autofähre", z: "F", W: 26, L: 78, max: 3, rv: 2 },
  container: { n: "Containerschiff", z: "F", W: 28, L: 116, max: 3, rv: 1 },
  segelboot: { n: "Segelboot", z: "F", W: 12, L: 34, max: 3, rv: 1 },
  // bleibt: kommt nie an, sondern bedient die Schleusen und fährt über die Bootsrampe daneben
  kontroll: { n: "Kontrollschiff", z: "F", W: 11, L: 32, max: 6, rv: 6, selten: 1, bleibt: 1 },
  paddelboot: { n: "Paddelboot", z: "F", W: 8, L: 24, max: 1, rv: 1 },
  jet: { n: "Jet", z: "P", W: 62, L: 78, max: 8, rv: 1 },
  propeller: { n: "Propellerflugzeug", z: "P", W: 44, L: 50, max: 5, rv: 1 },
  gross: { n: "Grossflugzeug", z: "P", W: 65, L: 90, max: 8, rv: 1 },
  // frei: braucht keine Freigabe vom Tower
  helikopter: { n: "Helikopter", z: "P", W: 26, L: 38, max: 4, rv: 1, frei: 1 },
  zeppelin: { n: "Zeppelin", z: "P", W: 28, L: 90, max: 2, rv: 1, frei: 1 }
};
export const KMH = { S: 10, G: 20, F: 5, L: 100 };
export const bleibt = x => !!FAHRZEUGE[x.art]?.bleibt;
const LIMIT = { a: 8, h: 6, s: 5, q: 3, e: 3, k: 2, b: 6, v: 5, g: 7, z: 7, f: 4, c: 3, o: 4, p: 6, r: 2, x: 2, l: 8 };
const LX = {
  kreisel: 2,
  zebra: 3,
  eng: 3,
  parkiert: 3,
  bauS: 2,
  klapp: 3,
  parkplatz: 2,
  busbahnhof: 2,
  tunnelS: 5,
  bahnhof: 4,
  wechsel: 4,
  schleuse: 2,
  doppelschleuse: 2,
  hafen: 2,
  gate: 1,
  halt: 5
};
const NAMEN = ["Mia", "Bruno", "Lea", "Jan", "Rosa", "Emil", "Nora", "Hans"],
  FARBEN = ["#ff5a4e", "#3a8fff", "#ff9a3a", "#35b864", "#a777ff", "#d9a900", "#a0673a", "#1f9e94"];
const key = R.key,
  mod = (a, n) => ((a % n) + n) % n;
const D = (n, a, b) => {
  const d = Math.abs(a - b) % n;
  return Math.min(d, n - d);
};
const gruppe = z => (z === "L" ? "P" : z); // Flugzeuge benutzen Boden und Luft

// Welche Ausfahrten gibt es auf einem Teil, wenn man über Kante a kommt? (Kanten des Teils, ungedreht)
const merkA = new WeakMap();
function paare(t) {
  if (merkA.has(t)) return merkA.get(t);
  const N = wege(t),
    n = t.e.length,
    P = new Map(),
    dazu = (a, b) => {
      if (!P.has(a)) P.set(a, new Set());
      P.get(a).add(b);
    };
  const beide = (a, b) => {
    dazu(a, b);
    if (a !== b) dazu(b, a);
  };
  for (const z in N) {
    const W = N[z],
      see = W.seen[0]?.lauf || [],
      arm = [...W.weg, ...see];
    for (const s of W.seen.slice(1)) for (const a of s.lauf) for (const b of s.lauf) if (a !== b) beide(a, b);
    if (z === "G") W.pfade.forEach(p => p.b !== undefined && beide(p.a, p.b));
    else
      for (const a of arm)
        for (const b of arm)
          if (a < b) {
            const wasser = see.includes(a) && see.includes(b);
            if (n === 6 && D(6, a, b) === 1 && arm.length > 2 && !wasser && !W.kreisel) continue;
            beide(a, b);
          }
    if (arm.length === 1 && z !== "G" && !(z === "L" && N.P) && !(z === "P" && N.L)) dazu(arm[0], arm[0]); // Wendeplatz, Hafen, Gate
    if (W.kreisel) arm.forEach(a => dazu(a, a));
  }
  if (N.P && N.L && N.L.weg.length === 1)
    for (const a of N.P.weg) if (t.e[a] === "p" && N.P.weg.filter(i => t.e[i] === "p").length === 1) beide(a, N.L.weg[0]);
  merkA.set(t, P);
  return P;
}
const lang = l => {
  const m = [0];
  for (let i = 1; i < l.length; i++) m.push(m[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]));
  return m;
};
const strecke = (l, m, s) => {
  // Punkt bei s mm, ausserhalb gerade verlängert
  const E = l.length - 1;
  if (s <= 0) {
    const d = m[1] || 1;
    return [l[0][0] + ((l[1][0] - l[0][0]) * s) / d, l[0][1] + ((l[1][1] - l[0][1]) * s) / d, l[1][0] - l[0][0], l[1][1] - l[0][1], d];
  }
  let i = 1;
  while (i < E && m[i] < s) i++;
  const d = m[i] - m[i - 1] || 1,
    t = (s - m[i - 1]) / d,
    a = l[i - 1],
    b = l[i];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, b[0] - a[0], b[1] - a[1], d];
};
// Fahrweg auf einem Teil von Kante a nach Kante b (a = -1: Start in der Mitte)
const merkF = new WeakMap();
function weg(t, a, b) {
  let M = merkF.get(t);
  if (!M) merkF.set(t, (M = new Map()));
  const k = a + ">" + b;
  if (M.has(k)) return M.get(k);
  const n = t.e.length,
    N = wege(t),
    z = netz(t.e[b]),
    W = N[z],
    w = (2 * Math.PI) / n,
    K = 75,
    P = (i, r = K) => [Math.cos(i * w) * r, Math.sin(i * w) * r];
  const bei = (x, h) => {
    const A = P(a),
      B = P(b),
      l = [];
    for (let i = 0; i <= 24; i++) {
      const s = i / 24,
        u = 1 - s,
        f = u * u * u + 3 * u * u * s * h,
        g = s * s * s + 3 * u * s * s * h;
      l.push([f * A[0] + g * B[0], f * A[1] + g * B[1]]);
    }
    return l;
  };
  let l,
    mitte = 1,
    ohneSpur = null; // ohneSpur(s): 0 im Kreisel und auf der Wendeschlaufe, sonst 1
  if (a === -1) {
    const E = W.ende && W.weg.length === 1 ? W.ende : { x: 0, y: 0 };
    l = [];
    for (let i = 0; i <= 12; i++) {
      const B = P(b),
        s = i / 12;
      l.push([E.x + (B[0] - E.x) * s, E.y + (B[1] - E.y) * s]);
    }
    mitte = 0;
  } else if (W.kreisel) {
    // rechts herum einfahren, gegen den Uhrzeigersinn im Ring, rechts wieder hinaus
    const r = 44,
      wa = a * w,
      wb = b * w,
      rein = wa - 0.42,
      dreh = (() => {
        let d = mod(wa - wb, 2 * Math.PI);
        if (d < 0.01) d = 2 * Math.PI;
        return d;
      })(),
      raus = wa - dreh + 0.42,
      X = [];
    X.push(P(a), P(a, 70));
    const m = Math.max(2, Math.round((rein - raus) / 0.18));
    for (let i = 0; i <= m; i++) {
      const q = rein + ((raus - rein) * i) / m;
      X.push([Math.cos(q) * r, Math.sin(q) * r]);
    }
    X.push(P(b, 70), P(b));
    l = glatt(X);
    ohneSpur = 1;
  } else if (a === b) {
    const E = W.ende || { x: 0, y: 0, r: 26 },
      r = Math.max(12, Math.min(26, t.x === "parkplatz" || t.x === "busbahnhof" ? 20 : E.r - 8)),
      c = Math.cos(a * w),
      s = Math.sin(a * w),
      X = [P(a)],
      tief = [E.x, E.y];
    const q0 = r + 22 + Math.hypot(E.x, E.y);
    if (q0 < 70) X.push(P(a, q0 + 4));
    for (let i = 0; i <= 14; i++) {
      const q = a * w - 0.55 - ((2 * Math.PI - 1.1) * i) / 14;
      X.push([tief[0] + Math.cos(q) * r, tief[1] + Math.sin(q) * r]);
    }
    if (q0 < 70) X.push(P(a, q0 + 4));
    X.push(P(a));
    void c;
    void s;
    l = glatt(X);
    ohneSpur = 1;
  } else {
    const p = W?.pfade.find(q => (q.a === a && q.b === b) || (q.a === b && q.b === a));
    if (p && p.b !== undefined) {
      l = kuerze(p.a === a ? p.l : [...p.l].reverse(), 5);
    } else l = bei(0, ARTEN[t.e[a]].flaeche || ARTEN[t.e[b]].flaeche ? 0.5 : 1 / 3);
  }
  const m = lang(l),
    L = m.at(-1),
    k1 = a < 0 ? t.e[b] : t.e[a],
    k2 = t.e[b],
    gerade = a >= 0 && a !== b && D(n, a, b) === n / 2;
  const p0 = W?.pfade.find(q => q.b !== undefined && ((q.a === a && q.b === b) || (q.a === b && q.b === a)));
  let v = Math.min(LIMIT[k1], LIMIT[k2]);
  if (z === "G" && !gerade) v = Math.min(v, W.weg.length > 2 ? 4 : 5);
  if (a === b || a < 0) v = Math.min(v, z === "S" ? 2 : z === "L" ? 4 : 2);
  if (LX[t.x]) v = Math.min(v, LX[t.x]);
  if (z === "L" && netz(k1) === "P") v = Math.min(v, 6);
  const felder = Math.max(1, Math.round(L / FELD));
  const o = {
    l,
    m,
    L,
    felder,
    z,
    k1,
    k2,
    v,
    gerade,
    a,
    b,
    mitte: mitte ? Math.max(1, Math.round(felder / 2)) : 0,
    ohneSpur,
    vor: p0 ? (p0.a === a ? 1 : -1) : 1,
    n
  };
  M.set(k, o);
  return o;
}
function kuerze(l, d) {
  const m = lang(l),
    L = m.at(-1),
    o = [];
  const N = l.length - 1;
  for (let i = 0; i <= N; i++) {
    const q = strecke(l, m, d + ((L - 2 * d) * i) / N);
    o.push([q[0], q[1]]);
  }
  return o;
}
function glatt(X) {
  let l = X;
  for (let k = 0; k < 2; k++) {
    const o = [l[0]];
    for (let i = 0; i < l.length - 1; i++) {
      const a = l[i],
        b = l[i + 1];
      o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    o.push(l.at(-1));
    l = o;
  }
  return l;
}

// ---------- Netz der ganzen Landschaft. Kanten hier in Weltrichtung (0 = rechts, im Uhrzeigersinn)
const teil = (S, k) => S.teile[k];
export function ausfahrten(S, k, a) {
  // Weltkanten, die ein Fahrzeug nehmen kann (nur wo es weitergeht)
  const p = teil(S, k);
  if (!p) return [];
  const n = S.n,
    Q = paare(p.t).get(mod(a - p.rot, n));
  if (!Q) return [];
  return [...Q].map(b => mod(b + p.rot, n)).filter(b => nachbar(S, k, b));
}
export function nachbar(S, k, b) {
  const p = teil(S, k),
    [x, y] = R.DIRS[S.n][b],
    q = key(p.q + x, p.r + y);
  return S.teile[q] ? q : null;
}
const segWeg = (S, g) => {
  const p = teil(S, g.k),
    n = S.n;
  return weg(p.t, g.a < 0 ? -1 : mod(g.a - p.rot, n), mod(g.b - p.rot, n));
};
// Anfangslagen auf einem Teil
function anfaenge(S, k, z) {
  const p = teil(S, k),
    n = S.n,
    o = [];
  if (!p) return o;
  const N = wege(p.t);
  for (const [a, B] of paare(p.t))
    for (const b of B) {
      if (gruppe(netz(p.t.e[a])) !== z) continue;
      const wa = mod(a + p.rot, n),
        wb = mod(b + p.rot, n);
      if (nachbar(S, k, wb)) o.push({ k, a: a === b ? -1 : wa, b: wb });
    }
  if (z === "G" && N.G && N.G.weg.length === 1) {
    const b = mod(N.G.weg[0] + p.rot, n);
    if (nachbar(S, k, b)) o.push({ k, a: -1, b });
  }
  return o;
}
export function netzeAuf(S, k) {
  const p = teil(S, k);
  return p
    ? [
        ...new Set(
          Object.keys(wege(p.t))
            .filter(z => z !== "W")
            .map(gruppe)
        )
      ]
    : [];
}
// Schnellster Weg von einer Lage zum Zielteil; liefert Segmente ab (ohne) der ersten Lage
function dijkstra(S, art, von) {
  const F = FAHRZEUGE[art],
    M = new Map(),
    Q = [],
    sid = g => g.k + "|" + g.a + "|" + g.b,
    zeit = g => {
      const w = segWeg(S, g);
      return w.felder / Math.min(F.max, w.v);
    };
  const rein = (g, d, vor) => {
    const i = sid(g);
    if (M.has(i) && M.get(i).d <= d) return;
    M.set(i, { g, d, vor });
    Q.push([d, i]);
  };
  von.forEach(g => rein(g, zeit(g) / 2, null));
  while (Q.length) {
    let b = 0;
    for (let i = 1; i < Q.length; i++) if (Q[i][0] < Q[b][0]) b = i;
    const [d, i] = Q.splice(b, 1)[0],
      x = M.get(i);
    if (d > x.d) continue;
    const k = nachbar(S, x.g.k, x.g.b),
      a = mod(x.g.b + S.n / 2, S.n);
    if (!k) continue;
    // Endstation für Züge: hineinfahren und stehen bleiben
    const A = ausfahrten(S, k, a);
    if (!A.length) {
      const g = { k, a, b: a, ende: 1 };
      if (!M.has(sid(g))) M.set(sid(g), { g, d: d + 1, vor: i });
      continue;
    }
    for (const y of A) {
      const g = { k, a, b: y };
      rein(g, d + zeit(g), i);
    }
  }
  return M;
}
export function erreichbar(S, art, k) {
  const M = dijkstra(S, art, anfaenge(S, k, FAHRZEUGE[art].z)),
    o = new Map();
  for (const [i, x] of M) if (x.g.k !== k && (!o.has(x.g.k) || M.get(o.get(x.g.k)).d > x.d)) o.set(x.g.k, i);
  return { M, ziele: o };
}
// Schnellster Weg, der die Teile in Z der Reihe nach besucht: { d: Zeit, P: Segmente } oder null
function kette(S, art, von, Z, merk = new Map()) {
  const M = dijkstra(S, art, von);
  let best = null;
  for (const [i, x] of M) {
    if (x.g.k !== Z[0]) continue;
    let nach = null;
    if (Z.length > 1) {
      // Am Kartenrand kehrt nur ein Zug um, alle anderen kommen von dort nicht mehr weg
      if (x.g.ende && FAHRZEUGE[art].z !== "G") continue;
      const m = Z.length + "|" + i;
      if (!merk.has(m)) merk.set(m, kette(S, art, [x.g], Z.slice(1), merk));
      if (!(nach = merk.get(m))) continue;
    }
    const d = x.d + (nach ? nach.d : 0);
    if (!best || d < best.d) best = { d, i, nach };
  }
  if (!best) return null;
  const P = best.nach ? best.nach.P.slice(1) : [];
  for (let i = best.i; i; i = M.get(i).vor) P.unshift(M.get(i).g);
  return { d: best.d, P };
}
const pfadZu = (S, art, von, ...Z) => kette(S, art, von, Z)?.P || null;
// Alles, was noch zu besuchen ist: Halte unterwegs, dann das Ziel
export const etappen = x => [...(x.via || []), x.zu];
// Wo kann ein Fahrzeug noch einen Halt einlegen (nach den bisherigen), sodass es danach das Ziel erreicht?
// Mit zu = null: wohin geht es nach den Halten überhaupt weiter?
export function halteFuer(S, x) {
  const z = FAHRZEUGE[x.art].z,
    da = etappen(x),
    o = new Set();
  let L = anfaenge(S, x.von, z);
  const bei = (M, k) => [...M.values()].filter(y => y.g.k === k && (!y.g.ende || z === "G")).map(y => y.g);
  for (const k of x.via || []) L = bei(dijkstra(S, x.art, L), k);
  const M = dijkstra(S, x.art, L);
  for (const k of new Set([...M.values()].map(y => y.g.k))) {
    if (k === x.von || da.includes(k)) continue;
    if (x.zu === null) {
      o.add(k);
      continue;
    }
    const W = bei(M, k);
    if (W.length && [...dijkstra(S, x.art, W).values()].some(y => y.g.k === x.zu)) o.add(k);
  }
  return o;
}
// Endet hier eine Strasse (am Kartenrand oder auf einem Wendeplatz)?
export const strassenende = (S, k) => {
  const N = wege(teil(S, k).t).S;
  return !!N && (N.weg.length === 1 || N.weg.some(i => !nachbar(S, k, mod(i + teil(S, k).rot, S.n))));
};
// Fahrweg eines aufgestellten Fahrzeugs über alle Halte, als Punkte zum Zeichnen
export function linienweg(S, x) {
  const P = pfadZu(S, x.art, anfaenge(S, x.von, FAHRZEUGE[x.art].z), ...etappen(x));
  if (!P) return [];
  const v = { art: x.art, weg: P, f: 0, ov: 0 },
    m = segInfo(S, P[0]).mitte;
  return wegPunkte(S, v, m, felderBis(S, v, P.length - 1) + segInfo(S, P.at(-1)).mitte);
}

// ---------- Lage eines Fahrzeugs: v.weg = Segmente, v.f = Feld der Nase ab Anfang des ersten Segments
// Züge am Prellbock: Segment mit ende=1 reicht nur bis zur Mitte
function segInfo(S, g) {
  if (!g.ende) return segWeg(S, g);
  const p = teil(S, g.k),
    i = mod(g.a - p.rot, S.n);
  let M = merkF.get(p.t);
  if (!M) merkF.set(p.t, (M = new Map()));
  const k = "e" + i;
  if (M.has(k)) return M.get(k);
  // rückwärts gelesener Startweg; bei offenen Rändern bis kurz vor den Rand
  const N = wege(p.t),
    z = netz(p.t.e[i]),
    W = N[z],
    w = (2 * Math.PI) / S.n,
    E = W.ende && W.weg.length === 1 ? W.ende : null,
    zu = E ? [E.x + Math.cos(E.a) * 5, E.y + Math.sin(E.a) * 5] : [0, 0],
    l = [];
  for (let j = 0; j <= 12; j++)
    l.push([Math.cos(i * w) * 75 * (1 - j / 12) + (zu[0] * j) / 12, Math.sin(i * w) * 75 * (1 - j / 12) + (zu[1] * j) / 12]);
  // Geht der Weg auf dem Stück weiter und erst am Kartenrand nicht mehr, dem Weg bis zur Hälfte folgen
  const durch = [...(paare(p.t).get(i) || [])].filter(b => b !== i).sort((x, y) => D(S.n, y, i) - D(S.n, x, i))[0];
  if (durch !== undefined) {
    const q = weg(p.t, i, durch);
    for (let j = 0; j <= 12; j++) {
      const r = strecke(q.l, q.m, (q.L * 0.55 * j) / 12);
      l[j] = [r[0], r[1]];
    }
  }
  const m = lang(l),
    f = Math.max(1, Math.round(m.at(-1) / FELD)),
    o = { l, m, L: m.at(-1), felder: f, z, k1: p.t.e[i], k2: p.t.e[i], v: 2, a: i, b: i, mitte: f, vor: 1, n: S.n };
  M.set(k, o);
  return o;
}
export const felderBis = (S, v, j) => {
  let f = 0;
  for (let i = 0; i < j; i++) f += segInfo(S, v.weg[i]).felder;
  return f;
};
const mmVon = (S, v, f) => {
  let mm = 0;
  for (let i = 0; i < v.weg.length; i++) {
    const w = segInfo(S, v.weg[i]);
    if (f <= w.felder || i === v.weg.length - 1) return mm + (f * w.L) / w.felder;
    f -= w.felder;
    mm += w.L;
  }
  return mm;
};
export const segBei = (S, v, f) => {
  let i = 0;
  while (i < v.weg.length - 1 && f > segInfo(S, v.weg[i]).felder) f -= segInfo(S, v.weg[i++]).felder;
  return i;
};
const weich = s => {
  s = Math.max(0, Math.min(1, s));
  return s * s * (3 - 2 * s);
};
export const buchtTeil = t => ({ ausweich: 24, halt: 16, ausweichF: 16 })[t.x] || 0;
// Seitlicher Abstand von der Wegmitte (plus = rechts in Fahrtrichtung)
function seite(S, g, w, s, F, ov) {
  const u = s / w.L,
    tt = teil(S, g.k).t,
    B = k => (ARTEN[k].flaeche ? 120 : breite(k, S.n)),
    bb = B(w.k1) + (B(w.k2) - B(w.k1)) * weich((u - 0.25) / 0.5);
  // In der Luft rechts fliegen, damit zwei Flugzeuge aneinander vorbeikommen. Auf Piste und Rollweg ist kein Platz.
  if (w.z === "P" || w.z === "L") {
    if (F.frei) return 33; // Helikopter und Zeppelin bleiben immer in der Luft
    const o = k => (netz(k) === "L" ? 33 : 0);
    return g.a < 0 || g.a === g.b
      ? o(w.k2) * weich(Math.max(g.a < 0 ? 0 : 1 - s / 60, 1 - (w.L - s) / 60))
      : o(w.k1) + (o(w.k2) - o(w.k1)) * weich((u - 0.1) / 0.8);
  }
  if (w.z === "G") {
    const o = k => (k === "z" ? 16 : 0);
    return (o(w.k1) + (o(w.k2) - o(w.k1)) * weich((u - 0.25) / 0.5)) * (1 - 2 * ov);
  }
  // Ein Hindernis am Rand: wer dort durch will, weicht zur anderen Seite aus
  const hart = (HINDERNIS[tt.x] || 0) * weich((66 - Math.abs(s - w.L / 2)) / 34);
  const eng = hart + (tt.x === "eng" ? 26 * weich((34 - Math.abs(s - w.L / 2)) / 14) : 0) + (tt.x === "schleuse" ? 4 : 0);
  // Abstand je nach Strassenart; wechselt die Art auf dem Stück, geht es fliessend über
  const rechts = k => {
    if (k === "v" && F.W <= 8) return bb / 2 - 6;
    if (k === "b" && F === FAHRZEUGE.bus) return bb / 2 - 16;
    let b = bb - eng;
    if (k === "v") b -= 24;
    if (k === "b") b = Math.min(b, 60);
    if (F === FAHRZEUGE.velo) return Math.max(0, b / 2 - 6);
    return Math.max(0, Math.min(b / 2 - F.W / 2 - 1, k === "a" ? b / 3 : b / 4));
  };
  const r1 = rechts(w.k1),
    r = r1 + (rechts(w.k2) - r1) * weich((u - 0.25) / 0.5);
  let o = r * (1 - 2 * ov);
  o -= (w.vor * hart) / 2;
  if (w.ohneSpur) o *= weich((Math.abs(s - w.L / 2) - w.L / 2 + 22) / 22);
  if (g.a < 0) o *= weich(s / 45);
  if (F.bleibt && istSchleuse(teil(S, g.k))) {
    // Bootsrampe: immer auf der gleichen Seite neben der Kammer
    const h = weich((w.L / 2 - Math.abs(s - w.L / 2)) / 34);
    return o + (-w.vor * ((tt.x === "schleuse" ? bb / 2 : 33) + 16) - o) * h;
  }
  // Doppelschleuse: jede Richtung in ihre Kammer
  if (tt.x === "doppelschleuse") o += (16 - o) * weich((w.L / 2 - Math.abs(s - w.L / 2)) / 14);
  const tief = g.bucht ? buchtTeil(tt) : 0;
  if (tief) {
    const ziel = (tt.x === "ausweichF" ? 1 : w.vor) * (bb / 2 + tief - 1 - F.W / 2),
      h = weich((w.L / 2 - Math.abs(s - w.L / 2)) / 46);
    o += (ziel - o) * h;
  }
  return o;
}
function weltPunkt(S, v, mm, ov) {
  let i = 0,
    x = mm;
  const F = FAHRZEUGE[v.art];
  while (i < v.weg.length - 1 && x > segInfo(S, v.weg[i]).L) x -= segInfo(S, v.weg[i++]).L;
  const g = v.weg[i],
    w = segInfo(S, g),
    p = teil(S, g.k),
    q = strecke(w.l, w.m, x),
    z = Math.hypot(q[2], q[3]) || 1,
    d = seite(S, g, w, Math.max(0, Math.min(w.L, x)), F, ov),
    X = q[0] - (q[3] / z) * d,
    Y = q[1] + (q[2] / z) * d,
    a = (p.rot * 2 * Math.PI) / S.n,
    [mx, my] = R.mitte(S.n, p.q, p.r);
  const luft = w.z === "L" || netz(w.k1) === "L" || netz(w.k2) === "L",
    u = Math.max(0, Math.min(1, x / w.L)),
    hoch = F.frei
      ? 1
      : !luft
        ? 0
        : netz(w.k1) === "P"
          ? weich(u)
          : netz(w.k2) === "P"
            ? 1 - weich(u)
            : g.a === g.b || g.a < 0 || g.ende
              ? ["platzh", "sprung"].includes(p.t.x)
                ? g.a < 0
                  ? weich(u)
                  : weich(Math.abs(u - 0.5) * 2)
                : 1
              : 1;
  return { x: mx + X * Math.cos(a) - Y * Math.sin(a), y: my + X * Math.sin(a) + Y * Math.cos(a), i, hoch };
}
// Körper: ein Rechteck pro Wagen {x, y, a, l, w, i, hoch}. f darf zwischen den Feldern liegen.
export function koerper(S, v, f = v.f, ov = v.ov) {
  const F = FAHRZEUGE[v.art],
    n = F.wagen || 1,
    l = F.L / n,
    nase = mmVon(S, v, f),
    o = [];
  for (let j = 0; j < n; j++) {
    const a = weltPunkt(S, v, nase - j * l - l * 0.14, ov),
      b = weltPunkt(S, v, nase - j * l - l * 0.86, ov),
      w = Math.atan2(a.y - b.y, a.x - b.x),
      x = (a.x + b.x) / 2,
      y = (a.y + b.y) / 2;
    o.push({ x, y, a: w, l, w: F.W, i: a.i, hoch: (a.hoch + b.hoch) / 2, z: F.z, seg: [v.weg[a.i].k, v.weg[b.i].k] });
  }
  return o;
}
function rechteckeBeruehren(A, B) {
  const dx = B.x - A.x,
    dy = B.y - A.y;
  if (dx * dx + dy * dy > ((A.l + B.l) / 2 + 32) ** 2) return false;
  for (const [P, Q] of [
    [A, B],
    [B, A]
  ])
    for (const w of [P.a, P.a + Math.PI / 2]) {
      const c = Math.cos(w),
        s = Math.sin(w),
        r = R => (Math.abs(Math.cos(R.a - w)) * R.l + Math.abs(Math.sin(R.a - w)) * R.w) / 2;
      if (Math.abs(dx * c + dy * s) >= r(A) + r(B) - 0.6) return false;
      void Q;
    }
  return true;
}
export function beruehrt(S, A, B) {
  for (const a of A)
    for (const b of B) {
      if (a.z !== b.z) {
        // andere Höhe: Schiff unter der Brücke, Flugzeug in der Luft
        if (a.hoch > 0.3 || b.hoch > 0.3) continue;
        if ((a.z === "F") !== (b.z === "F") && ![...a.seg, ...b.seg].some(k => S.teile[k].t.x === "klapp")) continue;
      } else if (a.z === "P" && Math.abs(a.hoch - b.hoch) > 0.6) continue;
      if (rechteckeBeruehren(a, b)) return a.z === b.z && Math.cos(a.a - b.a) > 0.7 ? 1 : 2;
    }
  return 0;
}

export const trifftZone = (K, z) => K.some(b => b.z === z.gegen && (z.luft ? b.hoch > 0.3 : b.hoch < 0.3) && rechteckeBeruehren(b, z));

// ---------- Fahrt
// Weg vorne verlängern, solange es nur eine Richtung gibt; gibt die offene Abzweigung zurück
export function verlaengere(S, v) {
  const F = FAHRZEUGE[v.art];
  let vorn = felderBis(S, v, v.weg.length) - v.f,
    schutz = 0;
  while (schutz++ < 30) {
    const g = v.weg.at(-1);
    if (g.ende) return null;
    const k = nachbar(S, g.k, g.b),
      a = mod(g.b + S.n / 2, S.n);
    if (!k) return null;
    const A = ausfahrten(S, k, a);
    if (A.length > 1) return { k, a, wahl: A };
    if (vorn > F.max + 6) return null;
    v.weg.push(A.length ? { k, a, b: A[0] } : { k, a, b: a, ende: 1 });
    vorn += segInfo(S, v.weg.at(-1)).felder;
  }
  return null;
}
function verlaengereHinten(S, v, felder) {
  let s = 0;
  while (v.f - Math.ceil(FAHRZEUGE[v.art].L / FELD) - felder < 0 && s++ < 6) {
    const g = v.weg[0];
    if (g.a < 0) return;
    const k = nachbar(S, g.k, g.a),
      b = mod(g.a + S.n / 2, S.n);
    if (!k) return;
    const p = teil(S, k),
      n = S.n,
      P = paare(p.t),
      an = [...P]
        .filter(([, B]) => B.has(mod(b - p.rot, n)))
        .map(([a]) => mod(a + p.rot, n))
        .filter(a => a !== b);
    if (!an.length) {
      if (!P.has(mod(b - p.rot, n)) && FAHRZEUGE[v.art].z !== "G") return;
      v.weg.unshift({ k, a: -1, b });
    } else {
      an.sort((x, y) => D(n, y, b) - D(n, x, b));
      v.weg.unshift({ k, a: an[0], b });
    }
    v.f += segInfo(S, v.weg[0]).felder;
  }
}
// Alle Abzweigungen vor der Nase, bei denen noch gewählt oder umentschieden werden kann
export function abzweigung(S, v) {
  const offen = verlaengere(S, v),
    i0 = segBei(S, v, v.f);
  // Liegt die nächste offene Abzweigung in Reichweite, geht es um sie. Sonst um die erste schon gewählte.
  if (offen && felderBis(S, v, v.weg.length) - v.f <= FAHRZEUGE[v.art].max + 2) return { ...offen, i: v.weg.length };
  return gewaehlt(S, v, i0) || (offen ? { ...offen, i: v.weg.length } : null);
}
function gewaehlt(S, v, i0 = segBei(S, v, v.f)) {
  for (let i = i0 + 1; i < v.weg.length; i++) {
    const g = v.weg[i];
    if (g.ende) continue;
    const A = ausfahrten(S, g.k, g.a);
    if (A.length > 1) return { k: g.k, a: g.a, wahl: A, jetzt: g.b, i };
  }
  return null;
}
// Alle gewählten Richtungen vergessen und an der ersten Abzweigung neu wählen
export function neuWaehlen(S, v) {
  const A = gewaehlt(S, v);
  if (A) v.weg.length = A.i;
  return !!A;
}
export const schonGewaehlt = (S, v) => !!gewaehlt(S, v);
export function waehle(S, v, A, b) {
  v.weg.length = A.i;
  v.weg.push({ k: A.k, a: A.a, b });
  verlaengere(S, v);
}
// Nach einem Umbau: der Weg gilt bis zum ersten veränderten Stück. gleich(k): Stück k ist noch wie vorher.
// felder: Felder je Wegstück, wie sie vor dem Umbau waren. Liefert false, wenn das Fahrzeug selber auf etwas Verändertem steht
export function passeWegAn(S, v, gleich, felder) {
  const w = v.weg,
    bei = f => {
      let i = 0;
      while (i < w.length - 1 && f > felder[i]) f -= felder[i++];
      return i;
    },
    a = bei(Math.max(0, v.f - FAHRZEUGE[v.art].L / FELD)),
    b = bei(v.f),
    anschluss = i => nachbar(S, w[i - 1].k, w[i - 1].b) === w[i].k;
  for (let i = a; i <= b; i++) if (!gleich(w[i].k) || (i > a && !anschluss(i))) return false;
  let von = a,
    bis = b + 1;
  while (von > 0 && gleich(w[von - 1].k) && anschluss(von)) von--;
  while (bis < w.length && gleich(w[bis].k) && anschluss(bis)) bis++;
  // Endete der Weg hier und geht jetzt weiter, oder umgekehrt: dieses Stück neu suchen
  const g = w[bis - 1];
  if (g.ende ? ausfahrten(S, g.k, g.a).length : !nachbar(S, g.k, g.b)) {
    if (bis - 1 > b) bis--;
    else if (g.ende) w[bis - 1] = { k: g.k, a: g.a, b: ausfahrten(S, g.k, g.a)[0] };
  }
  for (let i = 0; i < von; i++) v.f -= felder[i];
  v.weg = w.slice(von, bis);
  verlaengere(S, v);
  return true;
}
export function buchtVoraus(S, v) {
  const i0 = segBei(S, v, v.f),
    F = FAHRZEUGE[v.art];
  if (F.W > 25 || F.L > 66 || F.z === "G") return -1;
  for (let i = i0 + 1; i < v.weg.length; i++) if (buchtTeil(teil(S, v.weg[i].k).t)) return i;
  return -1;
}
// Feld, auf dem der nächste Halt liegt, wenn er schon auf dem gewählten Weg ist
function haltVor(S, v) {
  if (!v.via?.length) return null;
  for (let i = 0; i < v.weg.length; i++)
    if (v.weg[i].k === v.via[0]) {
      const m = felderBis(S, v, i) + segInfo(S, v.weg[i]).mitte;
      if (m > v.f) return m;
    }
  return null;
}
export const felderVon = (S, g) => segInfo(S, g).felder;
export const istSchleuse = p => p?.t.x === "schleuse" || p?.t.x === "doppelschleuse";
// Doppelschleuse: jede Richtung hat ihre eigene Kammer
export const kammer = (S, g) => g.k + (teil(S, g.k).t.x === "doppelschleuse" && g.a > g.b ? "+" : "");
export const aufPiste = (S, g) => {
  const w = segInfo(S, g);
  return w.k1 === "p" || w.k2 === "p";
};
// Bis hierhin darf die Nase wegen einer Schleuse oder einer Piste ohne Freigabe (anlagen.js)
function torVor(S, v) {
  if ((!v.tore && !v.turm) || bleibt(v)) return 1e9;
  let f = 0;
  for (const g of v.weg) {
    const w = segInfo(S, g).felder;
    if (v.tore && g.a >= 0 && istSchleuse(teil(S, g.k))) {
      const o = v.tore[kammer(S, g)];
      if (v.f <= f) return o === g.a ? f + w : f;
      if (v.f <= f + w && o !== g.b) return f + w;
    }
    if (v.turm && v.f <= f && aufPiste(S, g) && v.turm[g.k] !== v.frei) return f;
    f += w;
  }
  return 1e9;
}
// Rückwärts nicht durch ein geschlossenes Tor
function torHinten(S, v, r) {
  if (!v.tore || bleibt(v)) return r;
  let f = 0;
  const h = v.f - FAHRZEUGE[v.art].L / FELD;
  for (const g of v.weg) {
    const w = segInfo(S, g).felder;
    if (g.a >= 0 && istSchleuse(teil(S, g.k))) {
      const o = v.tore[kammer(S, g)];
      if (h >= f - 0.1 && o !== g.a) r = Math.min(r, Math.max(0, Math.floor(h - f + 0.1)));
      if (h >= f + w - 0.1 && o !== g.b) r = Math.min(r, Math.max(0, Math.floor(h - f - w + 0.1)));
    }
    f += w;
  }
  return r;
}
// Feld, auf dem die nächste Stopplinie liegt. Wer dort steht, hat gehalten und darf in der nächsten Minute weiter
function stoppVor(S, v) {
  let f = 0;
  for (const g of v.weg) {
    if (f > v.f && g.a >= 0 && teil(S, g.k).stop?.includes(g.a)) return f;
    f += segInfo(S, g).felder;
  }
  return 1e9;
}
// Vortritt auf einer Kreuzung: liefert 1, wenn A warten muss, 2, wenn B warten muss, sonst 0.
// Zuerst gilt die Stopptafel, sonst Rechtsvortritt. Im Kreisel hat Vortritt, wer schon darin ist
function wartet(S, A, B, a, b) {
  for (const k of new Set([...a[0].seg, ...b[0].seg])) {
    const N = wege(teil(S, k).t).S;
    if (!N || N.weg.length < 3) continue;
    const i = A.weg.findIndex(g => g.k === k),
      j = B.weg.findIndex(g => g.k === k);
    if (i < 0 || j < 0) continue;
    const x = A.weg[i].a,
      y = B.weg[j].a;
    if (x < 0 || y < 0 || x === y) continue;
    const drinA = A.f > felderBis(S, A, i),
      drinB = B.f > felderBis(S, B, j);
    if (N.kreisel) return drinA === drinB ? 0 : drinA ? 2 : 1;
    if (drinA !== drinB) return drinA ? 2 : 1;
    const s = teil(S, k).stop || [];
    if (s.includes(x) !== s.includes(y)) return s.includes(x) ? 1 : 2;
    const d = mod(y - x - S.n / 2, S.n); // 1 bis unter die Hälfte: B kommt von rechts
    return !d || d === S.n / 2 ? 0 : d < S.n / 2 ? 1 : 2;
  }
  return 0;
}
// Was nach dem schon gewählten Weg (bis Segment bis) noch zu besuchen bleibt
function offen(S, v, bis) {
  const Z = etappen(v);
  for (let i = 0; i < bis && Z.length > 1; i++) if (v.weg[i].k === Z[0] && felderBis(S, v, i) + segInfo(S, v.weg[i]).mitte > v.f) Z.shift();
  return Z;
}
export const zNetz = (S, v) => segInfo(S, v.weg[segBei(S, v, v.f)]).z;
// So viele Felder darf das Fahrzeug in dieser Minute höchstens fahren (Tempostab)
export function erlaubt(S, v, wunsch = GAS) {
  const F = FAHRZEUGE[v.art];
  if (v.wart || v.nach !== undefined) return 0; // noch nicht Startzeit, oder es wartet auf jemanden
  if (wunsch < 0) {
    verlaengereHinten(S, v, F.rv);
    const r = torHinten(S, v, Math.max(0, Math.floor(v.f - F.L / FELD + (v.weg[0].a < 0 ? 1 : 0.4))));
    return -Math.min(-wunsch, F.rv, r);
  }
  verlaengere(S, v);
  const ende = felderBis(S, v, v.weg.length),
    T0 = Math.min(wunsch, F.max);
  for (let T = T0; T > 0; T--) {
    let ok = true,
      f = 0;
    for (const g of v.weg) {
      const w = segInfo(S, g);
      if (f + w.felder > v.f && f < v.f + T && (v.nebel?.includes(g.k) ? Math.min(2, w.v) : w.v) < T) {
        ok = false;
        break;
      }
      f += w.felder;
    }
    if (ok) return Math.min(T, Math.max(0, ende - v.f), (haltVor(S, v) ?? 1e9) - v.f, stoppVor(S, v) - v.f, torVor(S, v) - v.f); // am Halt bleibt es für diese Minute stehen
  }
  return 0;
}
export const spurFrei = (S, v) => {
  const F = FAHRZEUGE[v.art],
    g = v.weg[segBei(S, v, v.f)],
    w = segInfo(S, g);
  return F.z === "S" || F.z === "F" ? true : F.z === "G" ? teil(S, g.k).t.x === "wechsel" : false;
};
export function neuesFahrzeug(S, art, von, zu, via = []) {
  const F = FAHRZEUGE[art],
    P = pfadZu(S, art, anfaenge(S, von, F.z), ...via, zu);
  if (!P) return null;
  const g = P[0],
    w = segInfo(S, g),
    belegt = new Set((S.fz || []).map(x => x.nr));
  let nr = 0;
  while (belegt.has(nr)) nr++;
  // Lange Fahrzeuge, die an einem Ende starten, stehen schon ein Stück weit auf dem nächsten Teil, damit hinten nichts übersteht
  let f0 = Math.min(w.felder, Math.max(1, Math.ceil((w.L / 2 + F.L / 2) / FELD - 0.3)));
  const mit = [];
  if (g.a < 0) {
    f0 = Math.max(w.felder, Math.ceil(F.L / FELD - 0.2));
    let da = w.felder;
    while (da < f0 && mit.length + 2 < P.length) {
      mit.push(P[mit.length + 1]);
      da += segInfo(S, mit.at(-1)).felder;
    }
    if (da < F.L / FELD - 0.7) return null;
    f0 = Math.min(f0, da);
  }
  return {
    nr,
    name: NAMEN[nr % 8] + (nr > 7 ? " 2" : ""),
    farbe: FARBEN[nr % 8],
    art,
    von,
    zu,
    ...(via.length ? { via } : {}),
    start: g,
    mit,
    f0
  };
}
export function lauf(S) {
  // Spielstand der Fahrt aus den aufgestellten Fahrzeugen
  const Z = {
    t: 0,
    fz: S.fz.map(x => {
      const v = {
        nr: x.nr,
        art: x.art,
        zu: x.zu,
        ...(x.via ? { via: [...x.via] } : {}),
        ...(x.ab ? { wart: x.ab } : {}),
        weg: [x.start, ...(x.mit || [])].map(g => ({ ...g })),
        f: x.f0,
        ov: 0,
        w: GAS,
        l: 0,
        an: null
      };
      verlaengereHinten(S, v, 0);
      verlaengere(S, v);
      return v;
    })
  };
  return Z;
}
export function platzFrei(S, x) {
  const Z = lauf({ ...S, fz: [...(S.fz || []), x] }),
    K = Z.fz.map(v => koerper(S, v));
  return K.slice(0, -1).every(k => !beruehrt(S, k, K.at(-1)));
}
const TEILE = 12;
// Eine Minute: gibt den neuen Stand und die Bewegung zurück. Der alte Stand bleibt unverändert.
// sperren: Übergänge, auf denen jemand zu Fuss ist (Rechtecke mit gegen = Netz und nr = Person)
export function minute(S, Z0, sperren = []) {
  const Z = JSON.parse(JSON.stringify(Z0)),
    n = Z.fz.length,
    e = [],
    grund = Array(n).fill(null),
    l1 = [];
  Z.fz.forEach((v, i) => {
    if (v.an !== null) {
      e.push(0);
      l1.push(0);
      return;
    }
    const A = abzweigung(S, v);
    e.push(erlaubt(S, v, v.w));
    if (v.w > 0 && e[i] === 0 && A && A.jetzt === undefined) grund[i] = "wohin";
    l1.push(v.l !== v.ov && Math.abs(e[i]) >= 2 && spurFrei(S, v) ? v.l : v.ov);
  });
  // Wer jemanden berühren würde, fährt weniger weit
  const nah = (i, s) => koerper(S, Z.fz[i], Z.fz[i].f + (e[i] * s) / TEILE, Z.fz[i].ov + (l1[i] - Z.fz[i].ov) * weich(s / TEILE));
  const M = new Map(),
    // Wer schon in der Sperre steht (etwa beim Start), darf hinausfahren
    steht0 = (i, q) => {
      const k = i + q.ev;
      if (!M.has(k)) M.set(k, trifftZone(koerper(S, Z.fz[i]), q));
      return M.get(k);
    };
  let schutz = 0;
  aussen: while (schutz++ < 400) {
    for (let s = 1; s <= TEILE; s++) {
      const K = Z.fz.map((v, i) => (v.an !== null ? null : nah(i, s)));
      for (let i = 0; i < n; i++)
        if (K[i] && e[i])
          for (const q of sperren)
            if ((!q.grau || Z.fz[i].grau) && (!q.nur || q.nur.includes(Z.fz[i].art)) && trifftZone(K[i], q) && !(q.ev && steht0(i, q))) {
              e[i] -= Math.sign(e[i]);
              if (Math.abs(e[i]) < 2) l1[i] = Z.fz[i].ov;
              grund[i] = q.ev ? { ev: q.ev, fuss: 1 } : { nr: q.nr, fuss: 1 };
              continue aussen;
            }
      for (let i = 0; i < n; i++)
        for (let j = i + 1; j < n; j++) {
          if (!K[i] || !K[j]) continue;
          const b = beruehrt(S, K[i], K[j]);
          if (!b) continue;
          const kuerzer = (q, wer) => {
            if (!e[q]) {
              if (l1[q] !== Z.fz[q].ov) l1[q] = Z.fz[q].ov;
              return;
            }
            e[q] -= Math.sign(e[q]);
            if (Math.abs(e[q]) < 2) l1[q] = Z.fz[q].ov;
            grund[q] = { nr: Z.fz[wer].nr };
          };
          if (!e[i] && !e[j]) {
            l1[i] = Z.fz[i].ov;
            l1[j] = Z.fz[j].ov;
            if (s === 1 || schutz > 300) continue;
            continue aussen;
          }
          if (!e[i]) kuerzer(j, i);
          else if (!e[j]) kuerzer(i, j);
          else if (b === 1) {
            const A = K[i][0],
              B = K[j][0],
              vorn = (B.x - A.x) * Math.cos(A.a) + (B.y - A.y) * Math.sin(A.a) > 0;
            if (vorn === e[i] > 0) kuerzer(i, j);
            else kuerzer(j, i);
          } else {
            const w = e[i] > 0 && e[j] > 0 ? wartet(S, Z.fz[i], Z.fz[j], K[i], K[j]) : 0;
            if (w !== 2) kuerzer(i, j);
            if (w !== 1) kuerzer(j, i);
            if (w) grund[w === 1 ? i : j].vor = 1;
          }
          continue aussen;
        }
    }
    break;
  }
  const bild = s =>
    Z0.fz.map((v, i) => (v.an !== null ? null : koerper(S, Z.fz[i], von[i] + e[i] * s, ov0[i] + (l1[i] - ov0[i]) * weich(s))));
  const von = Z.fz.map(v => v.f),
    ov0 = Z.fz.map(v => v.ov);
  const Z1 = JSON.parse(JSON.stringify(Z));
  Z1.t++;
  Z1.fz.forEach((v, i) => {
    if (v.an !== null) return;
    if (v.wart) v.wart--;
    v.f += e[i];
    v.ov = l1[i];
    if (v.w < 0) v.w = 0;
    const halt = v.via?.length;
    v.weg.forEach((x, g) => {
      if (x.k !== (halt ? v.via[0] : v.zu)) return;
      const m = felderBis(S, v, g) + segInfo(S, x).mitte;
      if (!(v.f >= m && (v.f - e[i] < m || !e[i]))) return;
      if (!halt) v.an = bleibt(v) ? null : Z1.t;
      else if (v.via.length === halt) {
        v.hz = { ...v.hz, [x.k]: Z1.t };
        v.via.shift();
      }
    });
    if (v.ov && FAHRZEUGE[v.art].z === "G" && koerper(S, v).every(b => b.seg.every(k => !S.teile[k].t.e.includes("z")))) v.ov = v.l = 0;
    if (e[i]) {
      while (v.weg.length > 1 && v.f - segInfo(S, v.weg[0]).felder > 14) v.f -= segInfo(S, v.weg.shift()).felder;
    }
  });
  return { Z: Z1, bild, e, grund };
}
// Züge dürfen im Stand die Richtung wechseln (vorne wird hinten)
export function kehre(S, v, alle = []) {
  const F = FAHRZEUGE[v.art];
  if (F.z !== "G") return false;
  const hinten = v.f - Math.round(F.L / FELD);
  const ges = felderBis(S, v, v.weg.length),
    neu = [];
  for (const g of [...v.weg].reverse()) {
    if (g.a < 0) neu.push({ k: g.k, a: g.b, b: g.b, ende: 1 });
    else if (g.ende) neu.push({ k: g.k, a: -1, b: g.a });
    else neu.push({ k: g.k, a: g.b, b: g.a });
  }
  const alt = JSON.stringify(v),
    zwei = koerper(S, v).some(b => b.seg.some(k => /z/.test(S.teile[k].t.e.join(""))));
  v.weg = neu;
  v.f = Math.min(ges, ges - hinten);
  v.ov = zwei ? 1 - v.ov : 0;
  v.l = v.ov;
  v.w = GAS;
  // Nur wenn dabei niemand berührt wird (die Länge geht nicht genau in Feldern auf)
  const andere = alle.filter(x => x.nr !== v.nr && x.an === null).map(x => koerper(S, x)),
    eng = () => andere.some(k => beruehrt(S, k, koerper(S, v)));
  if (eng()) v.f--;
  if (eng()) {
    Object.assign(v, JSON.parse(alt));
    return false;
  }
  // ab der Nase darf neu gewählt werden
  v.weg.length = Math.min(v.weg.length, segBei(S, v, v.f) + 1);
  verlaengere(S, v);
  return true;
}
// Minuten, die ein Fahrzeug allein auf dem schnellsten Weg braucht
export function allein(S, x) {
  if (x.via) return loese({ ...S, fz: [x] }, () => 0.99, 0, 200) || null;
  const Z = lauf({ ...S, fz: [x] }),
    v = Z.fz[0],
    letzt = x.mit?.at(-1) || x.start,
    P = pfadZu(S, x.art, [letzt], x.zu);
  if (!P) return null;
  const i = v.weg.findIndex(g => g.k === letzt.k && g.a === letzt.a && g.b === letzt.b);
  v.weg = [...v.weg.slice(0, i), ...P.map(g => ({ ...g }))];
  let Y = Z;
  for (let m = 0; m < 200; m++) {
    Y = minute(S, Y).Z;
    if (Y.fz[0].an !== null) return Y.fz[0].an;
  }
  return null;
}
// Restzeit mit Gedächtnis, damit viele Versuche schnell gehen
export function restMerker(S) {
  const M = new Map();
  return (art, g, Z) => {
    const k = art + Z.join(";") + "|" + g.k + g.a + "|" + g.b;
    if (!M.has(k)) M.set(k, restzeit(S, art, g, Z));
    return M.get(k);
  };
}
// Steuert alle Fahrzeuge selber: fährt den kürzesten Weg und wartet, weicht aus oder fährt zurück, wenn es eng wird.
// lenke(Z) stellt vor jeder Minute die Steuer, nach(Z, E) merkt sich, wo es klemmte.
export function fahrer(S, Z0, zz, rest) {
  let stau = Z0.fz.map(() => 0),
    rang = Z0.fz.map(() => zz());
  const ruhe = Z0.fz.map(() => 0);
  return {
    lenke(Z) {
      Z.fz.forEach((v, i) => {
        if (v.an !== null) return;
        if (v.grau) return; // steuert verkehr.js
        const x = S.fz[i];
        if (ruhe[i] > 0) {
          ruhe[i]--;
          return;
        }
        // Zug steht nach einem Halt am Prellbock: hinten wird vorne
        if (x.via && FAHRZEUGE[x.art].z === "G" && v.weg.at(-1).ende && v.f >= felderBis(S, v, v.weg.length)) kehre(S, v, Z.fz);
        const A = abzweigung(S, v);
        if (A) {
          const Y = v.via ? offen(S, v, A.i) : [x.zu],
            L = A.wahl.map(b => [rest(x.art, { k: A.k, a: A.a, b }, Y), b]).sort((p, q) => p[0] - q[0]);
          const w = L[stau[i] > 1 && zz() < 0.25 && L[1][0] < 1e8 ? 1 : 0];
          waehle(S, v, A, w[1]);
        }
        v.w = GAS;
        v.l = 0;
        const b = buchtVoraus(S, v);
        if (b > 0) v.weg[b].bucht = stau.some(s => s) || zz() < 0.5 ? 1 : 0;
        if (stau[i] > 0 && zz() < 1.2 - rang[i]) {
          v.w = zz() < 0.35 ? 0 : -9;
          ruhe[i] = Math.floor(zz() * 5);
          if (zz() < 0.3) v.l = 1;
          if (v.w < 0 && zz() < 0.4 && kehre(S, v, Z.fz)) ruhe[i] = 1 + Math.floor(zz() * 4);
        }
      });
    },
    nach(Z, E) {
      stau = E.e.map((e, i) => (Z.fz[i].an !== null ? stau[i] : E.grund[i] && !e ? stau[i] + 1 : 0));
      E.Z.fz.forEach((v, i) => {
        if (ruhe[i] && Z.fz[i].w < 0) v.w = -9;
      });
      if (E.Z.t % 20 === 0) rang = rang.map(() => zz());
    }
  };
}
// Probiert, ob alle Fahrzeuge ankommen können. Gibt die Zahl der Minuten zurück oder 0. zeit = Millisekunden, die dafür da sind.
export function loese(S, zz, zeit = 300, hoechst = 60) {
  const ende = Date.now() + zeit,
    rest = restMerker(S);
  do {
    let Z = lauf(S);
    const f = fahrer(S, Z, zz, rest);
    while (Z.t < hoechst && Z.fz.some(v => v.an === null)) {
      f.lenke(Z);
      const E = minute(S, Z);
      f.nach(Z, E);
      Z = E.Z;
    }
    if (Z.fz.every(v => v.an !== null)) return Z.t;
  } while (Date.now() < ende);
  return 0;
}
// Fahrzeuge verteilen: immer zwei, die einander entgegenkommen. Nur was nachweislich aufgeht.
// Als Schrittfolge, damit das Handy dazwischen zeichnen kann.
export function* verteile(S, zahl, zz) {
  S.fz = [];
  const T = Object.keys(S.teile),
    wahl = l => l[Math.floor(zz() * l.length)],
    ab = Date.now();
  for (let v = 0; v < 260 && S.fz.length < zahl && Date.now() - ab < 6000; v++) {
    const k = wahl(T),
      z = wahl(netzeAuf(S, k).concat(netzeAuf(S, k).includes("S") ? ["S"] : []));
    if (!z) continue;
    const art = () => wahl(Object.keys(FAHRZEUGE).filter(a => FAHRZEUGE[a].z === z && !FAHRZEUGE[a].selten)),
      a = art(),
      { M, ziele } = erreichbar(S, a, k);
    if (!ziele.size) continue;
    const Z = [...ziele].sort((x, y) => M.get(y[1]).d - M.get(x[1]).d);
    if (v < 160 && M.get(Z[0][1]).d < (z === "S" || z === "F" ? 4 : 2)) continue;
    const zu = Z[Math.floor(zz() * Math.max(1, Z.length * 0.35))][0];
    if (S.fz.some(x => (x.zu === zu && x.von === k) || x.von === k || x.von === zu)) continue;
    const vorher = [...S.fz],
      setz = (b, von, nach) => {
        const x = neuesFahrzeug(S, b, von, nach);
        if (x && platzFrei(S, x)) S.fz.push(x);
      };
    setz(a, k, zu);
    if (S.fz.length < zahl) setz(art(), zu, k);
    if (S.fz.length > vorher.length) {
      const zwei = S.fz.length - vorher.length === 2;
      if (!loese(S, zz, 120)) {
        if (zwei) S.fz.pop();
        if (!zwei || !loese(S, zz, 120)) S.fz = vorher;
      }
    }
    yield S.fz.length;
  }
  return S.fz.length;
}
// Selber gewählte Fahrzeuge: soll = { art: Zahl }. Was schon da ist, bleibt; Überzähliges geht, Fehlendes kommt dazu
export function* ergaenze(S, soll, zz) {
  const T = Object.keys(S.teile),
    wahl = l => l[Math.floor(zz() * l.length)],
    ab = Date.now();
  for (const a in FAHRZEUGE) {
    const da = S.fz.filter(x => x.art === a);
    for (const x of da.slice(soll[a] || 0)) S.fz.splice(S.fz.indexOf(x), 1);
  }
  // Lange zuerst, sie finden schwerer Platz
  const fehlt = Object.keys(FAHRZEUGE)
    .flatMap(a => Array(Math.max(0, (soll[a] || 0) - S.fz.filter(x => x.art === a).length)).fill(a))
    .sort((a, b) => FAHRZEUGE[b].L - FAHRZEUGE[a].L);
  for (const a of fehlt) {
    const z = FAHRZEUGE[a].z,
      K = T.filter(k => netzeAuf(S, k).includes(z)),
      bis = Date.now() + Math.min(2500, 7000 / fehlt.length);
    for (let v = 0; v < 200 && Date.now() < bis && Date.now() - ab < 9000; v++) {
      yield;
      // Am liebsten kommt es jemandem entgegen
      const g = zz() < 0.6 && wahl(S.fz.filter(x => FAHRZEUGE[x.art].z === z)),
        k = g ? g.zu : wahl(K);
      if (!k || S.fz.some(x => x.von === k)) continue;
      let zu = g?.von;
      if (!zu) {
        const { M, ziele } = erreichbar(S, a, k),
          Z = [...ziele].sort((x, y) => M.get(y[1]).d - M.get(x[1]).d);
        if (!Z.length) continue;
        zu = Z[Math.floor(zz() * Math.max(1, Z.length * (v < 60 ? 0.35 : 1)))][0];
      }
      const x = neuesFahrzeug(S, a, k, zu);
      if (!x || !platzFrei(S, x)) continue;
      S.fz.push(x);
      if (loese(S, zz, 150)) break;
      S.fz.pop();
    }
  }
}
// Hinüber (nur auf der Strecke): zwei Gruppen stehen hintereinander an den Enden, alle wollen auf die andere Seite
export function* hinueber(S, zahl, zz) {
  S.fz = [];
  const Q = Object.keys(S.teile).sort((a, b) => parseInt(a) - parseInt(b)),
    n = Q.length,
    z = netzeAuf(S, Q[0])[0],
    arten = Object.keys(FAHRZEUGE).filter(a => FAHRZEUGE[a].z === z && !FAHRZEUGE[a].selten),
    ab = Date.now();
  let wieviel = Math.min(zahl, 2 * Math.floor((n - 1) / 2));
  for (let v = 1; wieviel > 1 && Date.now() - ab < 8000; v++) {
    S.fz = [];
    for (let i = 0; i < wieviel; i++) {
      const j = i >> 1,
        rechts = i % 2,
        x = neuesFahrzeug(S, arten[Math.floor(zz() * arten.length)], Q[rechts ? n - 1 - j : j], Q[rechts ? 0 : n - 1]);
      if (x && platzFrei(S, x)) S.fz.push(x);
    }
    if (S.fz.length === wieviel && loese(S, zz, 250, 45)) return wieviel;
    if (v % 7 === 0) wieviel--;
    yield wieviel;
  }
  S.fz = [];
  return 0;
}
// Reihenfolge in der eigenen Gruppe: d = 1 nach vorne, -1 nach hinten. Liefert, ob getauscht wurde
export function reihenfolge(S, x, d, nur) {
  const G = S.fz
      .filter(y => y.zu === x.zu)
      .sort((a, b) => Math.abs(parseInt(a.von) - parseInt(a.zu)) - Math.abs(parseInt(b.von) - parseInt(b.zu))),
    y = G[G.indexOf(x) - d];
  if (!y) return false;
  const fz = S.fz,
    neu = { ...S, fz: fz.filter(f => f !== x && f !== y) };
  for (const [f, von] of [
    [x, y.von],
    [y, x.von]
  ]) {
    const g = neuesFahrzeug(
      neu,
      f.art,
      von,
      f.zu,
      (f.via || []).filter(k => k !== von)
    );
    if (!g) return false;
    Object.assign(g, behalte(f));
    if (!platzFrei(neu, g)) return false;
    neu.fz.push(g);
  }
  if (!nur) S.fz = fz.map(f => neu.fz.find(g => g.nr === f.nr));
  return true;
}
export const behalte = R.behalte;
export const pruefeFz = S => {
  const alle = S.fz || [];
  S.fz = [];
  if (S.hin) {
    // Die Strecke kann länger oder kürzer geworden sein: Ziel ist immer das Ende
    const Q = Object.keys(S.teile).sort((a, b) => parseInt(a) - parseInt(b));
    for (const x of alle) x.zu = parseInt(x.zu) > parseInt(x.von) ? Q.at(-1) : Q[0];
  }
  for (const x of alle) {
    if (!S.teile[x.von] || !S.teile[x.zu] || !FAHRZEUGE[x.art]) continue;
    const via = (x.via || []).filter(k => S.teile[k]),
      y = neuesFahrzeug(S, x.art, x.von, x.zu, via) || (x.von !== x.zu && via.length && neuesFahrzeug(S, x.art, x.von, x.zu));
    if (!y) continue;
    Object.assign(y, behalte(x));
    if (platzFrei(S, y)) S.fz.push(y);
  }
  if (!S.fz.length) delete S.hin;
};
export const wegPunkte = (S, v, a, b, ov = v.ov) => {
  const o = [],
    A = mmVon(S, v, a),
    B = mmVon(S, v, b),
    n = Math.max(2, Math.ceil(Math.abs(B - A) / 8));
  for (let i = 0; i <= n; i++) o.push(weltPunkt(S, v, A + ((B - A) * i) / n, ov));
  return o;
};
// Für die Zeichnung: Wo ist ein Fahrzeug verdeckt (unter der Brücke, im Tunnel)?
export function verdeckt(S, kk, z) {
  const p = teil(S, kk),
    t = p.t,
    N = wege(t),
    n = S.n;
  const lage = (q, halb) => {
    const w = (q.a * 2 * Math.PI) / n + (p.rot * 2 * Math.PI) / n,
      [x, y] = R.mitte(n, p.q, p.r);
    return { x, y, a: w, halb };
  };
  if ((t.x === "tunnelS" && z === "S") || (t.x === "tunnelG" && z === "G")) return lage(N[z].pfade[0], 47);
  if (z === "F" && t.x !== "klapp")
    for (const y of "SGW")
      if (kreuzen(N.F, N[y])) {
        const q = N[y].pfade[0];
        return { ...lage(q, q.w1 / 2 + (y === "S" && q.k1 !== "a" ? 25 : 3)), quer: 1 };
      }
  return null;
}
void SONDER;
// Zeit von einer Lage bis zum Ziel. zu: ein Teil oder mehrere der Reihe nach
export const restzeit = (S, art, g, zu) => kette(S, art, [g], [].concat(zu))?.d ?? 1e9;
