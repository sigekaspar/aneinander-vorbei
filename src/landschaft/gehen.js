// Leute zu Fuss auf der gebauten Landschaft: wo man gehen kann und die Schritte. Ohne Bildschirm, damit prüfbar.
// Wie in der Welt «Zu Fuss» sind die Schritte 1 cm lang: Kacheln haben ein Quadratraster (4 Richtungen),
// Waben kleine Sechsecke (6 Richtungen). Beide liegen genau auf dem Teil (15 Schritte breit).
// Trottoirs entstehen von selbst neben den Strassen (ausser Autostrasse und Tunnel), 2 Schritte breit, in Kurven etwas mehr.
import { kreuzen } from "./teile.js";
import { wege, dinge, imVieleck, flaechenArt } from "./zeichnen.js";
import * as R from "./regeln.js";
export const SCHRITT = 10;
const H3 = Math.sqrt(3) / 2;
const RICHT = {
  4: [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1]
  ],
  6: [
    [1, 0],
    [0, 1],
    [-1, 1],
    [-1, 0],
    [0, -1],
    [1, -1]
  ]
}; // im Uhrzeigersinn ab rechts
export const richtungen = n => RICHT[n];
export const LEUTE = {
  kind: { n: "Kind", breit: 1, schritte: 6 },
  person: { n: "Person", breit: 1, schritte: 5 },
  joggerin: { n: "Joggerin", breit: 1, schritte: 8 },
  rollator: { n: "Rollator", breit: 1, schritte: 4 },
  rollstuhl: { n: "Rollstuhl", breit: 2, schritte: 5 },
  kinderwagen: { n: "Kinderwagen", breit: 2, schritte: 5 }
};
const NAMEN = ["Lina", "Ben", "Frau Moser", "Tim", "Herr Ott", "Zoe", "Nino", "Anna"],
  FARBEN = ["#e754b8", "#2aa7b8", "#b5651d", "#7d5cff", "#4c9a2a", "#c2452d", "#3f6fb5", "#d98a00"];
export const mm = (n, x, y) => (n === 6 ? [SCHRITT * (x + y / 2), SCHRITT * H3 * y] : [SCHRITT * x, SCHRITT * y]);
const weich = s => {
  s = Math.max(0, Math.min(1, (s - 0.25) / 0.5));
  return s * s * (3 - 2 * s);
};

// Abstand eines Punkts vom Rand eines Netzes (innen negativ), dazu die Kantenart und ob der Rand gerade zum Raster liegt
function abstand(W, p, n) {
  let d = 1e9,
    k = null,
    gerade = false;
  for (const q of W.pfade)
    for (let i = 1; i < q.l.length; i++) {
      const a = q.l[i - 1],
        b = q.l[i],
        x = b[0] - a[0],
        y = b[1] - a[1],
        L = x * x + y * y || 1,
        s = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / L)),
        u = (i - 1 + s) / (q.l.length - 1);
      const e = Math.hypot(p[0] - a[0] - s * x, p[1] - a[1] - s * y) - (q.w1 + (q.w2 - q.w1) * weich(u)) / 2;
      if (e < d) {
        d = e;
        k = u < 0.5 ? q.k1 : q.k2;
        const w = (Math.atan2(y, x) * n) / (2 * Math.PI);
        gerade = Math.abs(w - Math.round(w)) < 0.04;
      }
    }
  const rund = (x, y, r) => {
    const e = Math.hypot(p[0] - x, p[1] - y) - r;
    if (e < d) {
      d = e;
      gerade = false;
      k ||= "q";
    }
  };
  if (W.ende) rund(W.ende.x, W.ende.y, W.ende.r);
  if (W.kreisel) rund(0, 0, 64);
  for (const s of W.seen)
    if (!s.rand || imVieleck(p, s.rand)) d = -9;
    else for (let i = 1; i < s.ufer.length; i++) d = Math.min(d, Math.hypot(s.ufer[i][0] - p[0], s.ufer[i][1] - p[1]));
  return { d, k, gerade };
}
export const mitteVon = W => {
  const l = W.pfade[0].l,
    i = Math.floor(l.length / 2),
    a = l[i - 1],
    b = l[i + 1];
  return { x: l[i][0], y: l[i][1], a: Math.atan2(b[1] - a[1], b[0] - a[0]) };
};
const lokal = (m, p) => {
  const c = Math.cos(m.a),
    s = Math.sin(m.a),
    x = p[0] - m.x,
    y = p[1] - m.y;
  return [x * c + y * s, -x * s + y * c];
};
const rechteck = (p, l, w) => {
  const x = Math.abs(p[0]) - l / 2,
    y = Math.abs(p[1]) - w / 2;
  return x > 0 && y > 0 ? Math.hypot(x, y) : Math.max(x, y);
};
// Wo hat es auf einem Teil Zebrastreifen? In der Mitte (Sonderteil), sonst an jedem Arm einer Kreuzung und am Kreisel
function zebraLage(t, N) {
  const n = t.e.length,
    S = N.S,
    o = [];
  if (!S || S.seen.length) return o;
  if (t.x === "zebra") o.push({ ...mitteVon(S), l: 15 });
  else if (S.weg.length > 2 || S.kreisel)
    for (const a of S.weg)
      if (t.e[a] !== "a") {
        const w = (a * 2 * Math.PI) / n,
          c = S.kreisel ? 75 : 55;
        o.push({ x: Math.cos(w) * c, y: Math.sin(w) * c, a: w, l: 10.1 });
      }
  return o;
}
// Begehbares eines Teils, ungedreht: feld "x,y" → { a: Art, z: Nummer der Zone oder -1 }. Zonen: Zebrastreifen und Übergänge
// Arten: t Trottoir, n Fussweg, p Platz, u Park, z Zebrastreifen, g Übergang über Gleis oder Rollweg, b Klappbrücke
const merk = new WeakMap();
// So weit neben der Fahrbahn beginnt das Trottoir. Bei Waben näher: sonst reissen in Kurven die 2 Schritte breiten Wege ab
const STEIN = { 4: 2.5, 6: 1 };
export function gehfeld(t) {
  if (merk.has(t)) return merk.get(t);
  const n = t.e.length,
    N = wege(t),
    F = new Map(),
    zonen = zebraLage(t, N).map(z => ({ ...z, art: "z", gegen: "S", von: 0, bis: 0 })),
    sperre = new Set();
  const S = N.S,
    W = N.W,
    quer = (A, B) => !!kreuzen(A, B),
    mS = S && mitteVon(S),
    mW = W && W.pfade.length && mitteVon(W),
    hS = S ? S.pfade[0].w1 / 2 : 0;
  const lot = t.x === "parkplatz" || t.x === "busbahnhof",
    bucht = { ausweich: [24, 48, 30], halt: [16, 50, 34] }[t.x],
    ohne = t.x === "tunnelS";
  const D = dinge(t),
    klotz = D.filter(d => d.o === "kiste" && d.y0 < 9 && !d.duenn),
    baum = D.filter(d => d.o !== "kiste"),
    art = flaechenArt(t);
  const zone = (art, gegen, m) => {
    let i = zonen.findIndex(z => z.art === art && z.gegen === gegen && z.seite === m.seite);
    if (i < 0) {
      zonen.push({ ...m, art, gegen, von: 0, bis: 0, l: 0, frei: 1 });
      i = zonen.length - 1;
    }
    return i;
  };
  const innen = (p, r) => {
    for (let i = 0; i < n; i++) {
      const w = (i * 2 * Math.PI) / n;
      if (p[0] * Math.cos(w) + p[1] * Math.sin(w) > r) return false;
    }
    return true;
  };
  for (let y = -11; y <= 11; y++)
    for (let x = -14; x <= 14; x++) {
      const p = mm(n, x, y);
      if (Math.abs(p[0]) > 95 || Math.abs(p[1]) > 95) continue;
      const drin = innen(p, 75.1);
      if (!drin && !S?.kreisel) continue;
      const k = x + "," + y;
      let s = S ? abstand(S, p, n) : { d: 1e9 };
      if (S && lot) {
        const q = lokal({ x: 0, y: 0, a: S.ende.a + Math.PI / 2 }, p),
          e = rechteck(q, 96, 66);
        s = { ...s, d: Math.min(e, abstand({ ...S, ende: null }, p, n).d) };
      }
      if (S && bucht) {
        const [l, q] = lokal(mS, p),
          [tief, l1, l2] = bucht,
          rand = hS + tief * Math.max(0, Math.min(1, (l1 - Math.abs(l)) / (l1 - l2)));
        if (q > 0 && Math.abs(l) < l1 + 12 && q - rand < s.d) s = { d: q - rand, k: s.k, gerade: Math.abs(l) < l2 - 8 };
      }
      const w = W ? (t.x === "platz" ? Math.min(Math.hypot(...p) - 52, abstand(W, p, n).d) : abstand(W, p, n).d) : 1e9,
        f = N.F ? abstand(N.F, p, n).d : 1e9,
        g = N.G ? abstand(N.G, p, n).d : 1e9,
        l = N.P ? abstand(N.P, p, n).d : 1e9;
      if (s.d < STEIN[n]) {
        // auf der Strasse: nur auf dem Zebrastreifen
        let i = zonen.findIndex(z => {
          if (z.art !== "z" || z.frei) return false;
          const q = lokal(z, p);
          return (
            Math.abs(q[0]) < z.l &&
            (z.l > 12 ||
              Math.abs(
                Math.atan2(p[1], p[0]) -
                  z.a +
                  (Math.atan2(p[1], p[0]) - z.a > 3.2 ? -6.2832 : Math.atan2(p[1], p[0]) - z.a < -3.2 ? 6.2832 : 0)
              ) <
                Math.PI / n + 0.02)
          );
        });
        if (i < 0 && w < 0.1 && quer(S, W)) i = zone("z", "S", { ...mS });
        if (i >= 0) {
          const z = zonen[i],
            q = lokal(z, p);
          z.von = Math.min(z.von, q[1] - 5);
          z.bis = Math.max(z.bis, q[1] + 5);
          if (z.frei) z.l = Math.max(z.l, Math.abs(q[0]) + 5);
          F.set(k, { a: "z", z: i });
        } else if (drin) sperre.add(k);
        continue;
      }
      if (!drin) continue;
      let a = null;
      const aufT = !ohne && s.k !== "a" && s.d < (s.gerade ? 22.6 : 30),
        aufW = w < 0.1;
      if (aufT) a = "t";
      else if (aufW) a = t.x === "platz" ? "p" : "n";
      if (t.x === "bank" && !a && s.d < 42.6 && Math.abs(lokal(mS, p)[0]) < 20) a = "t";
      if (t.x === "bauT" && a === "t") {
        const q = lokal(mS, p);
        if (q[1] > 0 && s.d > 12.4 && Math.abs(q[0]) < 15) a = null;
      }
      if (a)
        for (const [e, z, geg] of [
          [g, "G", "G"],
          [l, "P", "P"],
          [f, "F", "F"]
        ]) {
          if (e > 1) continue;
          const A = aufT && quer(S, N[z]) ? S : aufW && quer(W, N[z]) ? W : null;
          if (!A) {
            a = null;
            break;
          }
          if (z === "F" && t.x !== "klapp") continue; // auf der Brücke
          const m = mitteVon(N[z]),
            i = zone(z === "F" ? "b" : "g", geg, { ...m, seite: A === S ? Math.sign(lokal(mS, p)[1]) : 0 }),
            Z = zonen[i],
            q = lokal(Z, p);
          Z.vor = Math.min(Z.vor ?? 1e9, q[0] - 5);
          Z.nach = Math.max(Z.nach ?? -1e9, q[0] + 5);
          Z.von = Math.min(Z.von, q[1] - 5);
          Z.bis = Math.max(Z.bis, q[1] + 5);
          F.set(k, { a: "g", z: i });
          a = "-";
          break;
        }
      if (a === "-") continue;
      if (!a && art(...p) === "u" && f > 4 && g > 4 && l > 4 && s.d > 2.5 && s.k !== "a" && innen(p, 75.1)) a = "u";
      if (a && klotz.some(d => rechteck(lokal({ x: d.x, y: d.y, a: d.a }, p), d.w, d.h) < 3)) a = null;
      if (
        a === "u" &&
        baum.some(d => (d.w ? rechteck(lokal({ x: d.x, y: d.y, a: d.a }, p), d.w, d.h) < 5 : Math.hypot(d.x - p[0], d.y - p[1]) < d.r + 3))
      )
        a = null;
      if (a) F.set(k, { a, z: -1 });
      else if (Math.min(s.d, f, g, l) < 0) sperre.add(k);
    }
  for (const z of zonen)
    if (z.vor !== undefined) {
      const m = (z.vor + z.nach) / 2;
      z.x += Math.cos(z.a) * m;
      z.y += Math.sin(z.a) * m;
      z.l = (z.nach - z.vor) / 2;
    }
  const o = { F, zonen, sperre };
  merk.set(t, o);
  return o;
}

// ---------- Ganze Landschaft: alle Teile gedreht zusammensetzen
const dreh = (n, x, y, r) => {
  for (let i = 0; i < r; i++) [x, y] = n === 6 ? [-y, x + y] : [-y, x];
  return [x, y];
};
const RANG = { z: 6, g: 6, b: 6, n: 3, p: 3, t: 2, u: 1 };
export function gehnetz(S) {
  const n = S.n,
    F = new Map(),
    zonen = [];
  for (const [k, p] of Object.entries(S.teile)) {
    const G = gehfeld(p.t),
      ab = zonen.length,
      [mx, my] = R.mitte(n, p.q, p.r),
      w = (p.rot * 2 * Math.PI) / n,
      c = Math.cos(w),
      s = Math.sin(w);
    for (const z of G.zonen) {
      const v = (z.von + z.bis) / 2,
        X = z.x - Math.sin(z.a) * v,
        Y = z.y + Math.cos(z.a) * v;
      zonen.push({ x: mx + X * c - Y * s, y: my + X * s + Y * c, a: z.a + w, l: 2 * z.l, w: z.bis - z.von, gegen: z.gegen, art: z.art, k });
    }
    const setz = (kk, a, z) => {
      const [x, y] = dreh(n, ...kk.split(",").map(Number), p.rot),
        q = x + 15 * p.q + "," + (y + 15 * p.r),
        alt = F.get(q),
        r = a ? RANG[a] : 5;
      if (alt && alt.r >= r) return;
      F.set(q, { a, r, z, k });
    };
    for (const [kk, f] of G.F) setz(kk, f.a, f.z < 0 ? -1 : f.z + ab);
    for (const kk of G.sperre) setz(kk, null, -1);
  }
  for (const [k, f] of F) if (!f.a) F.delete(k);
  return { n, F, zonen, S };
}
const FORM = {
  4: [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1]
  ],
  6: [
    [0, 0],
    [1, 0],
    [0, 1]
  ]
};
export const felderVon = (n, breit, x, y) => (breit === 1 ? [[x, y]] : FORM[n].map(([a, b]) => [x + a, y + b]));
export const passt = (K, breit, x, y) => felderVon(K.n, breit, x, y).every(([a, b]) => K.F.has(a + "," + b));
export const punkt = (n, breit, x, y) => {
  const f = felderVon(n, breit, x, y).map(([a, b]) => mm(n, a, b));
  return [f.reduce((s, q) => s + q[0], 0) / f.length, f.reduce((s, q) => s + q[1], 0) / f.length];
};
export const zonenVon = (K, breit, x, y) =>
  [...new Set(felderVon(K.n, breit, x, y).map(([a, b]) => K.F.get(a + "," + b)?.z ?? -1))].filter(z => z >= 0);
// Von einem Feld aus alle erreichbaren Felder: "x,y" → Schritte
export function flut(K, breit, x, y) {
  const M = new Map([[x + "," + y, 0]]),
    Q = [[x, y]];
  for (let i = 0; i < Q.length; i++) {
    const [a, b] = Q[i],
      d = M.get(a + "," + b) + 1;
    for (const [u, v] of RICHT[K.n]) {
      const k = a + u + "," + (b + v);
      if (!M.has(k) && passt(K, breit, a + u, b + v)) {
        M.set(k, d);
        Q.push([a + u, b + v]);
      }
    }
  }
  return M;
}
// Guter Halteplatz auf einem Teil: vor einem Haus, sonst möglichst in der Mitte; nie auf einem Übergang
export function platzAuf(K, k, breit, nur, besetzt) {
  const p = K.S.teile[k],
    n = K.n;
  if (!p) return null;
  const [mx, my] = R.mitte(n, p.q, p.r),
    H = dinge(p.t),
    h = H.find(d => d.o === "ort") || H.find(d => d.o === "haus" || d.o === "stadt"),
    w = (p.rot * 2 * Math.PI) / n;
  const X = h ? mx + h.x * Math.cos(w) - h.y * Math.sin(w) : mx,
    Y = h ? my + h.x * Math.sin(w) + h.y * Math.cos(w) : my;
  let best = null;
  for (let y = -11; y <= 11; y++)
    for (let x = -14; x <= 14; x++) {
      const a = 15 * p.q + x,
        b = 15 * p.r + y,
        f = K.F.get(a + "," + b);
      if (
        !f ||
        f.k !== k ||
        !passt(K, breit, a, b) ||
        zonenVon(K, breit, a, b).length ||
        (nur && !nur.has(a + "," + b)) ||
        (besetzt && felderVon(n, breit, a, b).some(q => besetzt.has(q + "")))
      )
        continue;
      const m = punkt(n, breit, a, b),
        d = Math.hypot(m[0] - X, m[1] - Y);
      if (!best || d < best[0]) best = [d, a, b];
    }
  return best && [best[1], best[2]];
}
const belegt = (K, L, ausser) => {
  const B = new Set();
  for (const p of L) if (p !== ausser && p.an == null) for (const q of felderVon(K.n, LEUTE[p.art].breit, p.x, p.y)) B.add(q + "");
  return B;
};
// Wohin kann jemand von einem Teil aus gehen? Teil → Schritte
export function ziele(K, art, k, L = []) {
  const b = LEUTE[art].breit,
    s = platzAuf(K, k, b, null, belegt(K, L)),
    o = new Map();
  if (!s) return { start: null, ziele: o };
  const M = flut(K, b, ...s);
  for (const q of Object.keys(K.S.teile))
    if (q !== k) {
      const z = platzAuf(K, q, b, M);
      if (z) o.set(q, { d: M.get(z + ""), z });
    }
  return { start: s, ziele: o };
}
// via: Teile, die unterwegs besucht werden
export function neuePerson(K, L, art, von, zu, via = []) {
  const Z = ziele(
      K,
      art,
      von,
      L.map(p => ({ ...p, x: p.start[0], y: p.start[1], an: null }))
    ),
    z = zu === von && via.length ? { z: Z.start, d: 0 } : Z.ziele.get(zu),
    H = via.map(k => Z.ziele.get(k)?.z);
  if (!Z.start || !z || H.some(h => !h)) return null;
  const nrs = new Set(L.map(p => p.nr));
  let i = 0;
  while (nrs.has(100 + i)) i++;
  const p = { nr: 100 + i, name: NAMEN[i % 8], farbe: FARBEN[i % 8], art, von, zu, start: Z.start, ziel: z.z, d: z.d };
  if (via.length) {
    const P = [Z.start, ...H, z.z];
    p.via = via;
    p.halte = H;
    p.lang = P.slice(1).map((q, j) => flut(K, LEUTE[art].breit, ...P[j]).get(q + "")); // Schritte je Etappe
    p.d = p.lang.reduce((a, b) => a + b, 0);
  }
  return p;
}
export const stand = L =>
  L.map(p => ({
    nr: p.nr,
    art: p.art,
    ...(p.ab ? { wart: p.ab } : {}),
    x: p.start[0],
    y: p.start[1],
    w: 0.5 * Math.PI,
    zug: [],
    zonen: [],
    an: null
  }));
export const rest = p => (p.wart || p.nach !== undefined ? 0 : LEUTE[p.art].schritte - p.zug.length); // wart: Minuten bis zur Startzeit
// Ein Schritt. koerper = Fahrzeugteile, die jetzt auf der Karte stehen. Liefert null (gegangen) oder den Grund
export function geh(K, L, p, r, beruehrt) {
  const b = LEUTE[p.art].breit,
    [u, v] = RICHT[K.n][r],
    x = p.x + u,
    y = p.y + v;
  if (rest(p) < 1) return { art: "fertig" };
  if (!passt(K, b, x, y)) return { art: "rand" };
  const B = belegt(K, L, p);
  if (felderVon(K.n, b, x, y).some(q => B.has(q + ""))) {
    const j = L.find(
      q =>
        q !== p &&
        q.an == null &&
        felderVon(K.n, LEUTE[q.art].breit, q.x, q.y).some(([a, c]) => felderVon(K.n, b, x, y).some(([d, e]) => d === a && e === c))
    );
    return { art: "person", nr: j.nr };
  }
  const jetzt = zonenVon(K, b, p.x, p.y);
  for (const z of zonenVon(K, b, x, y))
    if (!jetzt.includes(z)) {
      const f = beruehrt(K.zonen[z]);
      if (f != null) return { art: "fahrzeug", nr: f };
    }
  if (!p.zug.length) p.zonen = jetzt;
  p.zug.push([p.x, p.y, p.w]);
  p.x = x;
  p.y = y;
  p.w = Math.atan2(...mm(K.n, u, v).reverse());
  for (const z of zonenVon(K, b, x, y)) if (!p.zonen.includes(z)) p.zonen.push(z);
  return null;
}
export function schrittZurueck(K, p) {
  if (!p.zug.length) return false;
  const q = p.zug.pop();
  [p.x, p.y, p.w] = q;
  const b = LEUTE[p.art].breit;
  p.zonen = [...new Set([...p.zug.map(z => [z[0], z[1]]), [p.x, p.y]].flatMap(([a, c]) => zonenVon(K, b, a, c)))];
  return true;
}
// Übergänge, auf denen in dieser Minute jemand geht oder steht: dort hält der Verkehr
export const gesperrt = (K, L) => {
  const o = new Map();
  for (const p of L)
    if (p.an == null) for (const z of new Set([...p.zonen, ...zonenVon(K, LEUTE[p.art].breit, p.x, p.y)])) if (!o.has(z)) o.set(z, p.nr);
  return [...o].map(([z, nr]) => ({ ...K.zonen[z], nr }));
};
// Wohin es jetzt geht: der nächste Halt oder das Ziel. p.h = schon besuchte Halte
export const wohin = (p, x) => x.halte?.[p.h || 0] || x.ziel;
// Dort ist, wer das Feld oder eines daneben erreicht
export const amZiel = (n, p, x) => {
  const b = LEUTE[p.art].breit,
    u = punkt(n, b, p.x, p.y),
    v = punkt(n, b, ...wohin(p, x));
  return Math.hypot(u[0] - v[0], u[1] - v[1]) < 1.2 * SCHRITT;
};
export function minuteVorbei(n, L, P, t) {
  for (const p of L) {
    const x = P.find(q => q.nr === p.nr);
    if (p.an == null && amZiel(n, p, x)) {
      if (x.halte && (p.h || 0) < x.halte.length) {
        p.hz = { ...p.hz, [x.via[p.h || 0]]: t };
        p.h = (p.h || 0) + 1;
      } else p.an = t;
    }
    if (p.wart) p.wart--;
    p.zug = [];
    p.zonen = [];
  }
}
export const alleinP = x =>
  (x.ab || 0) + (x.lang || [x.d]).reduce((s, d, i) => s + Math.max(1, Math.ceil((d - (i ? 2 : 1)) / LEUTE[x.art].schritte)), 0); // am Halt genügt das Feld daneben
// Kommen zwei aneinander vorbei? Sucht alle gemeinsamen Stellungen ab, bis beide am Ziel sind
export function paarGeht(K, p, q, hoechst = 150000) {
  const X = [p, q].map(x => {
    const b = LEUTE[x.art].breit,
      M = flut(K, b, ...x.start),
      Z = flut(K, b, ...x.ziel),
      D = M.get(x.ziel + ""),
      F = [...M.keys()].filter(k => M.get(k) + (Z.get(k) ?? 1e9) <= D + 24),
      nr = new Map(F.map((k, i) => [k, i]));
    return { b, F: F.map(k => k.split(",").map(Number)), nr, D: F.map(k => Z.get(k)) };
  });
  const [A, B] = X,
    feld = X.map(x => x.F.map(([a, c]) => felderVon(K.n, x.b, a, c).map(f => f + ""))),
    frei = (i, j) => !feld[0][i].some(f => feld[1][j].includes(f)),
    nb = X.map(x => x.F.map(([a, c]) => RICHT[K.n].map(([u, v]) => x.nr.get(a + u + "," + (c + v))).filter(i => i !== undefined)));
  const N = B.F.length,
    da = new Set(),
    E = [];
  const rein = (i, j) => {
    const k = i * N + j;
    if (da.has(k)) return;
    da.add(k);
    (E[A.D[i] + B.D[j]] ||= []).push(k);
  };
  const s = [A.nr.get(p.start + ""), B.nr.get(q.start + "")];
  if (!frei(...s)) return false;
  rein(...s);
  for (let z = 0; z < hoechst; z++) {
    let d = 0;
    while (d < E.length && !E[d]?.length) d++;
    if (d >= E.length) return false;
    const k = E[d].pop(),
      i = Math.floor(k / N),
      j = k % N;
    if (!A.D[i] || !B.D[j]) return true;
    for (const u of nb[0][i]) if (frei(u, j)) rein(u, j);
    for (const u of nb[1][j]) if (frei(i, u)) rein(i, u);
  }
  return false;
}
// Leute verteilen: immer zwei, die einander entgegenkommen
// soll: Arten, die noch fehlen (selber gewählt); da: wer schon da ist und bleibt
export function verteileLeute(S, K, zahl, zz, soll = null, da = []) {
  const L = [...da],
    T = Object.keys(S.teile),
    wahl = l => l[Math.floor(zz() * l.length)],
    arten = ["kind", "kind", "person", "joggerin", "rollator", "rollstuhl", "kinderwagen"];
  const offen = soll && [...soll],
    nimm = l => (offen ? offen[0] : wahl(l));
  for (let v = 0; v < (offen ? 150 : 60) && L.length < zahl; v++) {
    if (offen && !offen.length) break;
    let a = nimm(arten);
    if (!offen && LEUTE[a].breit === 2 && L.some(p => LEUTE[p.art].breit === 2)) a = "kind";
    // Selber gewählte kommen gern jemandem entgegen, der noch niemanden hat
    const g = offen && zz() < 0.6 && L.find(p => !L.some(q => q.von === p.zu)),
      k = g ? g.zu : wahl(T);
    if (!g && L.some(p => p.von === k || p.zu === k)) continue;
    const Z = g
      ? [[g.von]]
      : [...ziele(K, a, k).ziele].filter(([q, z]) => z.d >= 14 && z.d <= 48 && !L.some(p => p.von === q || p.zu === q));
    if (!Z.length) continue;
    const zu = wahl(Z)[0],
      p = neuePerson(K, L, a, k, zu),
      ja = x => x && L.every(y => (LEUTE[x.art].breit === 1 && LEUTE[y.art].breit === 1) || paarGeht(K, x, y));
    if (!ja(p)) continue;
    L.push(p);
    offen?.shift();
    if (!offen && L.length < zahl) {
      const q = neuePerson(K, L, wahl(["kind", "person", "rollator"]), zu, k);
      if (ja(q)) L.push(q);
    }
  }
  return L;
}
export function pruefeLeute(S, K) {
  const alt = S.leute || [];
  S.leute = [];
  for (const x of alt) {
    if (!LEUTE[x.art] || !S.teile[x.von] || !S.teile[x.zu]) continue;
    const via = (x.via || []).filter(k => S.teile[k]),
      p = neuePerson(K, S.leute, x.art, x.von, x.zu, via) || (via.length && neuePerson(K, S.leute, x.art, x.von, x.zu));
    if (!p) continue;
    Object.assign(p, R.behalte(x));
    S.leute.push(p);
  }
}
