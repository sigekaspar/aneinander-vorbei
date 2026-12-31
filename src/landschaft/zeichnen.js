// Ein Teil von oben zeichnen (weisses Papier, schwarzer Filzstift). Masse in mm, Teil 150 mm breit.
import { zufall } from "./regeln.js";
import { gehfeld } from "./gehen.js";
import { ARTEN, netz, netze, breite, laeufe, kreuzen } from "./teile.js";
export const TINTE = "#1d1d1d",
  HALB = 90;
const GRUND = { m: "#fdfdf9", w: "#e3f3de", d: "#fbf6ea", t: "#f1f0ec", i: "#f5f1e6", u: "#eaf7e2" };
const BODEN = {
  q: "#ececec",
  s: "#ececec",
  h: "#e6e6e6",
  a: "#dedede",
  e: "#f0f0f0",
  k: "#efe6d0",
  b: "#e6e6e6",
  v: "#ececec",
  g: "#e4dccd",
  z: "#e4dccd",
  f: "#8fd0ff",
  c: "#8fd0ff",
  p: "#c4c4c4",
  r: "#d2d2d2",
  n: "#f3e3bd"
};
const DACH = ["#ff5a4e", "#ff5a4e", "#c9c9c9", "#ff5a4e", "#c9c9c9"],
  FLACH = ["#c9c9c9", "#c9c9c9", "#c9c9c9", "#ff5a4e", "#c9c9c9"];
const ri = (n, i) => {
  const a = (i * 2 * Math.PI) / n;
  return [Math.cos(a), Math.sin(a)];
};
const tau = Math.PI * 2;
export function ecken(n, r = 75) {
  const R = r / Math.cos(Math.PI / n);
  return Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.5) * tau) / n;
    return [R * Math.cos(a), R * Math.sin(a)];
  });
}
const abst = (p, a, b) => {
  const x = b[0] - a[0],
    y = b[1] - a[1],
    s = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1)));
  return Math.hypot(p[0] - a[0] - s * x, p[1] - a[1] - s * y);
};
const versatz = (l, d) =>
  l.map((p, i) => {
    const a = l[Math.max(0, i - 1)],
      b = l[Math.min(l.length - 1, i + 1)],
      x = b[0] - a[0],
      y = b[1] - a[1],
      z = Math.hypot(x, y) || 1,
      v = typeof d === "function" ? d(i / (l.length - 1)) : d;
    return [p[0] - (y / z) * v, p[1] + (x / z) * v];
  });
const weich = s => {
  s = Math.max(0, Math.min(1, (s - 0.25) / 0.5));
  return s * s * (3 - 2 * s);
};
const punkt = (l, s) => {
  const f = s * (l.length - 1),
    i = Math.min(l.length - 2, Math.floor(f)),
    t = f - i,
    a = l[i],
    b = l[i + 1];
  return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, a: Math.atan2(b[1] - a[1], b[0] - a[0]) };
};

// Ufer einer Fläche (See, Vorfeld) über die Kanten eines Laufs
function flaechenForm(n, lauf) {
  if (lauf.length === n) return null;
  const w = tau / n,
    a0 = (lauf[0] - 0.5) * w,
    a1 = (lauf.at(-1) + 0.5) * w,
    R = 80 / Math.cos(Math.PI / n),
    m = (a0 + a1) / 2,
    P = R * Math.cos((lauf.length * Math.PI) / n),
    c = P > 1 ? P * 0.3 : P * 0.55;
  const A = [R * Math.cos(a0), R * Math.sin(a0)],
    B = [R * Math.cos(a1), R * Math.sin(a1)],
    C = [c * Math.cos(m), c * Math.sin(m)],
    ufer = [];
  for (let i = 0; i <= 20; i++) {
    const s = i / 20,
      u = 1 - s;
    ufer.push([u * u * B[0] + 2 * u * s * C[0] + s * s * A[0], u * u * B[1] + 2 * u * s * C[1] + s * s * A[1]]);
  }
  const aussen = [];
  for (let i = 0; i <= lauf.length; i++) {
    const a = a0 + i * w;
    aussen.push([R * 1.1 * Math.cos(a), R * 1.1 * Math.sin(a)]);
  }
  return { ufer, rand: [...aussen, ...ufer], mitte: m, tief: P > 1 ? (P + c) / 2 : 0 };
}
// Wege aller Netze: { S: { form, gerade, weg, fl, pfade: [{ l, w1, w2, k1, k2 }], ende, seen } }
const merkW = new WeakMap();
export function wege(t) {
  if (merkW.has(t)) return merkW.get(t);
  const e = t.e,
    n = e.length,
    N = netze(e),
    Z = Object.keys(N).filter(z => z !== "L"),
    eng = Z.length > 1;
  for (const z in N) {
    const W = N[z],
      arm = W.weg,
      kr = z !== "L" && Z.some(y => y !== z && kreuzen(W, N[y])),
      h = eng && z !== "L" && !kr ? 0.66 : 1 / 3;
    W.pfade = [];
    W.seen = laeufe(e, W.fl).map(l => ({ lauf: l, ...flaechenForm(n, l) }));
    const B = i => (ARTEN[e[i]].flaeche ? null : breite(e[i], n)),
      D = (a, b) => {
        const d = Math.abs(a - b);
        return Math.min(d, n - d);
      };
    const kurve = (a, b) => {
      const P = ri(n, a),
        Q = ri(n, b),
        l = [];
      for (let i = 0; i <= 24; i++) {
        const s = i / 24,
          u = 1 - s,
          f = u * u * u + 3 * u * u * s * h,
          g = s * s * s + 3 * u * s * s * h;
        l.push([80 * (f * P[0] + g * Q[0]), 80 * (f * P[1] + g * Q[1])]);
      }
      W.pfade.push({ l, a, b, w1: B(a) || B(b), w2: B(b) || B(a), k1: e[a], k2: e[b] });
    };
    const strahl = (a, bis) => {
      const [x, y] = ri(n, a),
        l = [];
      for (let i = 0; i <= 12; i++) {
        const s = 80 + ((bis - 80) * i) / 12;
        l.push([x * s, y * s]);
      }
      W.pfade.push({ l, a, w1: B(a), w2: B(a), k1: e[a], k2: e[a] });
    };
    if (t.x === "kreisel" && z === "S") {
      arm.forEach(a => strahl(a, 44));
      W.kreisel = 1;
      continue;
    }
    if (arm.length && W.fl.length) {
      const m = W.seen[0].lauf,
        ziel = m[Math.floor(m.length / 2)];
      arm.forEach(a =>
        m.length > 1 && (m.length > n - 2 || D(a, ziel) === 1 || (n === 4 && m.some(q => D(a, q) === 1)))
          ? strahl(a, n === 4 ? -30 : 0)
          : kurve(a, ziel)
      );
      continue;
    }
    if (arm.length === 1) {
      const m = eng && z !== "L" ? 44 : 0,
        w = B(arm[0]),
        [x, y] = ri(n, arm[0]);
      W.ende = {
        x: x * m,
        y: y * m,
        a: Math.atan2(y, x),
        r: z === "S" ? Math.min(eng ? 24 : 40, w / 2 + 6) : z === "F" ? (eng ? 25 : 42) : z === "G" ? 18 : 24
      };
      strahl(arm[0], z === "P" && e[arm[0]] === "p" ? -22 : t.x === "platzh" || t.x === "sprung" ? 34 : m);
      continue;
    }
    if (z === "P" && arm.some(a => e[a] === "p")) {
      const p = arm.filter(a => e[a] === "p");
      arm.filter(a => e[a] === "r").forEach(a => strahl(a, 0));
      if (p.length === 1) {
        strahl(p[0], -22);
        W.ende = { x: 0, y: 0, r: 46, a: (p[0] * tau) / n };
      } else for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) kurve(p[i], p[j]);
      continue;
    }
    if (z === "L" && arm.length > 2) {
      arm.forEach(a => strahl(a, 0));
      continue;
    }
    if (z === "G" && arm.length > 3) {
      const o = new Set();
      for (const a of arm)
        for (const b of arm)
          if (a < b && D(a, b) === n / 2) {
            kurve(a, b);
            o.add(a).add(b);
          }
      for (const a of arm)
        if (!o.has(a)) {
          const b = arm.find(q => D(a, q) > 1);
          b !== undefined && kurve(a, b);
        }
      continue;
    }
    const hat = new Set();
    for (let i = 0; i < arm.length; i++)
      for (let j = i + 1; j < arm.length; j++) {
        const a = arm[i],
          b = arm[j];
        if (n === 6 && D(a, b) === 1 && arm.length > 2) continue;
        if (z === "G" && n === 4 && arm.length === 3 && D(a, b) === 1) {
          // rechte oder linke Weiche: nur ein Bogen
          const ast = arm.find(q => arm.every(y => y === q || D(y, q) === 1)),
            st = a === ast ? b : a;
          if (((st - ast + n) % n === 1) !== (t.x === "wr")) continue;
        }
        kurve(a, b);
        hat.add(a).add(b);
      }
    for (const a of arm) if (!hat.has(a)) strahl(a, 0);
  }
  merkW.set(t, N);
  return N;
}

// Sperrzonen und feste Bauten der Sonderteile (Kisten: gleiche Liste für Draufsicht und 3D)
function bauten(t, N) {
  const n = t.e.length,
    Z = [],
    o = [],
    kiste = (x, y, a, w, h, y0, y1, f, mehr) => o.push({ o: "kiste", x, y, a, w, h, y0, y1, f, r: 0, ...mehr });
  const an = (p, vor, seit) => [p.x + Math.cos(p.a) * vor - Math.sin(p.a) * seit, p.y + Math.sin(p.a) * vor + Math.cos(p.a) * seit];
  const K = (p, vor, seit, ...r) => {
    const [x, y] = an(p, vor, seit);
    kiste(x, y, p.a, ...r);
  };
  const A = z => N[z]?.pfade[0],
    mi = z => punkt(A(z).l, 0.5);
  for (const z of "SGPW")
    if (kreuzen(N.F, N[z])) {
      const p = mi(z),
        b = Math.max(A(z).w1, A(z).w2) / 2 + 2 + (z === "S" && A(z).k1 !== "a" ? 21 : 0),
        L = N.F.pfade[0].w1 / 2 + 8;
      for (const s of [-1, 1]) K(p, 0, s * b, L * 2, 2.6, 0, 7, "#c9c2b4", { duenn: 1 });
      if (t.x === "klapp") {
        for (const s of [-1, 1])
          for (const v of [-1, 1]) {
            K(p, v * (L + 2), s * (b + 5), 9, 8, 0, 20, "#e9ddc0");
            K(p, v * (L + 1), s * b * 0.5, 2.4, b * 0.9, 9, 11, "#e5372a", { streif: 1 });
          }
      }
    }
  if (kreuzen(N.S, N.G)) {
    const p = mi("S"),
      b = A("S").w1 / 2,
      g = A("G").w1 / 2 + 7;
    for (const v of [-1, 1]) {
      K(p, v * g, v * (b + 1), 3, 3, 0, 13, "#e5372a", { duenn: 1 });
      K(p, v * g, v * b * 0.5, 2.4, b, 9, 11, "#e5372a", { streif: 1 });
    }
  }
  if (kreuzen(N.S, N.P)) {
    const p = mi("S"),
      b = A("S").w1 / 2,
      g = A("P").w1 / 2 + 5;
    for (const v of [-1, 1]) K(p, v * g, 0, 3, b * 2, 6, 8, "#ffd23a", { streif: 1 });
  }
  const x = t.x;
  if (x === "kreisel") Z.push([0, 0, 66]);
  if (x === "ausweich" || x === "halt") {
    const p = mi("S"),
      b = A("S").w1 / 2;
    for (const v of [-24, 0, 24]) {
      const q = an(p, v, b + 12);
      Z.push([...q, 20]);
    }
    if (x === "halt") {
      K(p, 4, b + 24, 26, 9, 0, 12, "#b9d7ea");
      K(p, 4, b + 24, 30, 12, 12, 14, "#4d6b80");
      K(p, -20, b + 24, 3, 3, 0, 15, "#ffd23a");
    }
  }
  if (x === "parkplatz" || x === "busbahnhof") Z.push([0, 0, 58]);
  if (x === "busbahnhof") {
    const p = { x: 0, y: 0, a: N.S.ende.a + Math.PI / 2 };
    for (const s of [-12, 12]) {
      K(p, 0, s, 76, 5, 0, 2.5, "#d9d2c3");
      K(p, 0, s, 50, 9, 12, 14, "#7fa9c4");
      for (const v of [-20, 20]) K(p, v, s, 2, 2, 2.5, 12, "#555555");
    }
  }
  if (x === "tunnelS" || x === "tunnelG") {
    const z = x === "tunnelS" ? "S" : "G",
      p = mi(z),
      b = A(z).w1 / 2 + 5;
    Z.push([0, 0, 56]);
    o.push({ o: "berg", x: p.x, y: p.y, a: p.a, r: 50, hoch: 58, dicht: 1, z: 0.4 });
    for (const v of [-1, 1]) {
      const [bx, by] = an(p, v * 14, v * 30);
      o.push({ o: "berg", x: bx, y: by, a: 1, r: 30, hoch: 36, dicht: 1, z: 0.7 });
    }
    for (const v of [-1, 1]) {
      K(p, v * 45, 0, 9, b * 2, 0, 27, "#a39a8a");
      K(p, v * 49.8, 0, 0.8, b * 2 - 9, 0.2, 21, "#2b2b2b");
    }
  }
  if (x === "bahnhof") {
    const p = N.G.gerade ? mi("G") : punkt(A("G").l, 0.42),
      L = N.G.gerade ? 124 : 66,
      b = A("G").w1 / 2;
    for (const s of [-1, 1]) {
      K(p, 0, s * (b + 8), L, 14, 0, 3.4, "#efe0a8");
      K(p, 0, s * (b + 8), L * 0.55, 12, 17, 19, "#8b98a3");
      for (const v of [-0.22, 0.22]) K(p, v * L, s * (b + 8), 2, 2, 3.4, 17, "#555555");
      for (const v of [-0.4, -0.2, 0, 0.2, 0.4]) Z.push([...an(p, v * L, s * (b + 8)), 12]);
    }
  }
  if (x === "schleuse" || x === "doppelschleuse") {
    const p = mi("F"),
      b = x === "schleuse" ? A("F").w1 / 2 : 33,
      L = 148;
    for (const s of [-1, 1]) {
      K(p, 0, s * (b + 3.5), L, 7, 0, 6, "#cfc7b6");
      for (const v of [-0.4, -0.2, 0, 0.2, 0.4]) Z.push([...an(p, v * L, s * (b + 4)), 7]);
    }
    // Die Tore stehen in anlagen.js, weil sie auf- und zugehen
    if (x === "doppelschleuse") K(p, 0, 0, L, 3, 0, 6, "#cfc7b6");
    K(p, 0, -(b + 16), 112, 15, 0, 1.2, "#e9dfc8", { duenn: 1 }); // Bootsrampe für das Kontrollschiff
    Z.push(...[-40, 0, 40].map(v => [...an(p, v, -(b + 16)), 12]));
    K(p, -20, b + 16, 13, 12, 0, 13, "#ffd9a0");
    K(p, -20, b + 16, 16, 15, 13, 16, "#d8352a");
    Z.push([...an(p, -20, b + 16), 12]);
  }
  if (x === "hafen") {
    const E = N.F.ende,
      p = { x: E.x, y: E.y, a: E.a },
      R = E.r;
    Z.push([E.x, E.y, R + 12]);
    K(p, -R - 5, 0, 13, 66, 0, 4, "#d6d0c2");
    for (const v of [-22, 0, 22]) K(p, -R + 11, v, 22, 5, 0.6, 3, "#c98a4b");
    K(p, -R - 5, 16, 5, 5, 4, 40, "#ffd23a");
    K(p, -R + 8, 16, 34, 4, 34, 38, "#ffd23a");
    K(p, -R - 5, -14, 9, 18, 4, 12, "#d8352a");
    K(p, -R - 5, -14, 8, 12, 12, 19, "#3a7bff");
    for (const v of [-24, 0, 24]) Z.push([...an(p, -R - 5, v), 13]);
  }
  if (x === "kurz") {
    const a = N.P.weg[0] * (tau / n),
      p = { x: -Math.cos(a) * 14, y: -Math.sin(a) * 14, a: a + Math.PI / 2 };
    for (const v of [-46, -23, 0, 23, 46]) Z.push([...an(p, v, 0), 24]);
  }
  if (x === "gate") {
    const a = [...N.P.weg, ...N.P.fl][0] * (tau / n),
      p = { x: 0, y: 0, a };
    K(p, -40, 0, 26, 84, 0, 20, "#e8eef2");
    K(p, -40, 0, 30, 88, 20, 23, "#8b98a3");
    K(p, -14, 16, 28, 7, 9, 16, "#b9d7ea");
    for (const v of [-32, 0, 32]) Z.push([...an(p, -40, v), 20]);
    Z.push([0, 0, 40]);
  }
  if (x === "platzh" || x === "sprung") Z.push([0, 0, 40]);
  if (x === "bank") {
    const p = mi("S"),
      b = A("S").w1 / 2;
    for (const s of [-1, 1]) {
      K(p, 0, s * (b + 38), 20, 5, 0, 5, "#c98a4b");
      for (const v of [-18, 0, 18]) Z.push([...an(p, v, s * (b + 32)), 13]);
    }
  }
  if (x === "bauT") {
    const p = mi("S"),
      b = A("S").w1 / 2;
    K(p, 0, b + 18, 28, 8, 0, 9, "#ffffff", { streif: 1, f: "#ff9a3a" });
  }
  if (x === "parkiert") {
    const p = mi("S"),
      b = A("S").w1 / 2;
    K(p, 0, b - 10, 40, 17, 0, 8, ["#8fc3e6", "#e9b44c", "#c9c9c9", "#b7d3a8"][t.s % 4], { auto: 1, aus: /s/.test(t.leer) });
    K(p, -2, b - 10, 21, 14, 8, 14, "#4d6b80", { auto: 2, aus: /s/.test(t.leer) });
  }
  if (x === "bauS") {
    const p = mi("S"),
      b = A("S").w1 / 2;
    K(p, 0, b - 9, 30, 11, 0, 3, "#b08d5b", { duenn: 1 });
    K(p, 0, b - 17.5, 42, 3, 3, 10, "#ffffff", { streif: 1, f: "#ff9a3a" });
    for (const v of [-20, 20]) K(p, v, b - 9, 3, 16, 3, 10, "#ffffff", { streif: 1, f: "#ff9a3a" });
  }
  if (x === "platz") {
    Z.push([0, 0, 55]);
    o.push({ o: "beet", x: 0, y: 0, r: 13, a: 0, f: "#6db7ff" });
    for (const v of [45, 135, 225, 315]) {
      const w = (v * Math.PI) / 180;
      K({ x: 0, y: 0, a: w }, 36, 0, 4, 15, 0, 5, "#c98a4b");
    }
  }
  if (x === "insel") K(mi("S"), 0, 0, 3, 3, 0, 10, "#ffd23a");
  return { Z, o };
}
const merk = new WeakMap();
export function dinge(t) {
  if (merk.has(t)) return merk.get(t);
  const n = t.e.length,
    R = zufall(t.s + 13),
    W = wege(t),
    { Z, o: fest } = bauten(t, W),
    o = [];
  const Zs = [...Z];
  for (const z in W) if (z !== "L" && W[z].ende) Zs.push([W[z].ende.x, W[z].ende.y, W[z].ende.r + (z === "S" ? 24 : 3)]);
  const frei = (x, y, r, rand) => {
    for (let i = 0; i < n; i++) {
      const [a, b] = ri(n, i);
      if (x * a + y * b > 75 - r - rand) return false;
    }
    for (const [a, b, c] of Zs) if (Math.hypot(x - a, y - b) < r + c + 1) return false;
    for (const z in W) {
      if (z === "L") {
        if (r > 12)
          for (const p of W.L.pfade) for (let i = 1; i < p.l.length; i++) if (abst([x, y], p.l[i - 1], p.l[i]) < r * 0.5) return false;
        continue;
      }
      for (const p of W[z].pfade) {
        const br =
          Math.max(p.w1, p.w2) / 2 +
          r +
          2.5 +
          (z === "S" && !(p.k1 === "a" && p.k2 === "a") && t.x !== "tunnelS" ? (p.w1 < 95 ? 21 : 10) : 0);
        for (let i = 1; i < p.l.length; i++) if (abst([x, y], p.l[i - 1], p.l[i]) < br) return false;
      }
      for (const s of W[z].seen) {
        if (!s.ufer) return false;
        for (let i = 1; i < s.ufer.length; i++) if (abst([x, y], s.ufer[i - 1], s.ufer[i]) < r + 3) return false;
        if (imVieleck([x, y], s.rand)) return false;
      }
    }
    return o.every(d => Math.hypot(d.x - x, d.y - y) > d.r + r);
  };
  const art = flaechenArt(t);
  const pkt = () => [(R() * 2 - 1) * 82, (R() * 2 - 1) * 82];
  const winkel = (x, y) => {
    let d = 1e9,
      w = Math.atan2(y, x) + Math.PI / 2;
    for (const z in W)
      if (z !== "L")
        for (const { l } of W[z].pfade)
          for (let i = 1; i < l.length; i++) {
            const q = abst([x, y], l[i - 1], l[i]);
            if (q < d) {
              d = q;
              w = Math.atan2(l[i][1] - l[i - 1][1], l[i][0] - l[i - 1][0]);
            }
          }
    return w;
  };
  if (t.a) {
    const F = { d: "#ffd23a", t: "#ffd23a", w: "#c98a4b", i: "#c98a4b", m: "#c98a4b", F: "#6db7ff", f: "#6db7ff" }[t.a.k] || "#ffd23a";
    for (let s = 1; s > 0.35; s -= 0.08) {
      let ok = 0;
      for (let i = 0; i < 150 && !ok; i++) {
        const [x, y] = pkt();
        if (frei(x, y, 24 * s, 2)) {
          o.push({
            o: "ort",
            k: t.a.name === "Tower" ? "T" : t.a.k,
            x,
            y,
            r: 24 * s,
            w: 42 * s,
            h: 28 * s,
            a: winkel(x, y),
            f: F,
            aus: /h/.test(t.leer)
          });
          ok = 1;
        }
      }
      if (ok) break;
    }
  }
  if (t.e.includes("i"))
    for (const s of [38, 28, 20])
      for (let i = 0; i < 90; i++) {
        const [x, y] = pkt();
        if (art(x, y) === "i" && frei(x, y, s * 0.86, 0))
          o.push({ o: "berg", x, y, r: s * 0.92, a: R() * 6, hoch: s * (1.1 + R() * 0.5), z: R() });
      }
  if (t.e.includes("t"))
    for (const s of [1, 0.82])
      for (let i = 0; i < 160; i++) {
        const [x, y] = pkt();
        if (art(x, y) === "t" && frei(x, y, 18 * s, 1))
          o.push({
            o: "stadt",
            x,
            y,
            r: 18 * s,
            w: (30 + R() * 5) * s,
            h: (24 + R() * 5) * s,
            a: winkel(x, y),
            hoch: 24 + Math.floor(R() * 4) * 9,
            f: FLACH[Math.floor(R() * 5)],
            z: R()
          });
      }
  if (t.e.includes("d")) {
    let z = 0;
    for (const s of [1, 0.8])
      for (let i = 0; i < 130 && z < 7; i++) {
        const [x, y] = pkt();
        if (art(x, y) === "d" && frei(x, y, 21 * s, 2)) {
          z++;
          o.push({
            o: "haus",
            x,
            y,
            r: 20 * s,
            w: (30 + R() * 5) * s,
            h: (22 + R() * 4) * s,
            a: winkel(x, y),
            f: DACH[Math.floor(R() * 5)],
            z: R()
          });
        }
      }
  }
  for (let i = 0; i < 380; i++) {
    const [x, y] = pkt(),
      k = art(x, y),
      z = R(),
      r = 6.5 + R() * 3.2;
    if (k === "w" ? true : k === "u" ? z < 0.3 : k === "d" || k === "t" || k === "i" ? z < 0.07 : !ARTEN[k].netz && z < 0.012) {
      if (frei(x, y, k === "u" && z < 0.12 ? 4 : r, 1))
        o.push(
          k === "u" && z < 0.12
            ? { o: "beet", x, y, r: 4, a: 0, f: ["#ff8fb0", "#ffd23a", "#a777ff"][Math.floor(R() * 3)] }
            : { o: k === "u" || R() < 0.5 ? "baum" : "tanne", x, y, r, a: R() * 6, z: R() }
        );
    }
  }
  const alles = [...fest, ...o];
  merk.set(t, alles);
  return alles;
}
// Landschaftsart an einem Punkt. Unter Luftstrecken und Fusswegen gilt die Landschaft daneben
export function flaechenArt(t) {
  const n = t.e.length,
    F = t.e.map((k, i) =>
      netz(k) !== "L" && netz(k) !== "W" ? k : [1, -1, 2, -2, 3].map(d => t.e[(i + d + n * 2) % n]).find(q => !netz(q)) || "m"
    );
  return (x, y) => {
    const i = Math.round((Math.atan2(y, x) * n) / tau);
    return F[((i % n) + n) % n];
  };
}
export const imVieleck = (p, v) => {
  let d = false;
  for (let i = 0, j = v.length - 1; i < v.length; j = i++)
    if (v[i][1] > p[1] !== v[j][1] > p[1] && p[0] < ((v[j][0] - v[i][0]) * (p[1] - v[i][1])) / (v[j][1] - v[i][1]) + v[i][0]) d = !d;
  return d;
};
function linie(c, l) {
  c.beginPath();
  l.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
}
const zug = (c, l, farbe, w, strich = []) => {
  c.strokeStyle = farbe;
  c.lineWidth = w;
  c.setLineDash(strich);
  linie(c, l);
  c.stroke();
  c.setLineDash([]);
};

// Band mit weichem Übergang der Breite (Strassenart wechselt in der Mitte)
function band(c, p, extra, farbe) {
  const w = s => (p.w1 + (p.w2 - p.w1) * weich(s)) / 2 + extra;
  const L = versatz(p.l, w),
    R = versatz(p.l, s => -w(s));
  c.fillStyle = farbe;
  linie(c, [...L, ...R.reverse()]);
  c.closePath();
  c.fill();
}
const kreis = (c, x, y, r, f, rand, w) => {
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  if (f) {
    c.fillStyle = f;
    c.fill();
  }
  if (rand) {
    c.strokeStyle = rand;
    c.lineWidth = w || 1.6;
    c.stroke();
  }
};
const rechteck = (c, x, y, w, h, f, rand, lw) => {
  c.beginPath();
  c.rect(x, y, w, h);
  if (f) {
    c.fillStyle = f;
    c.fill();
  }
  if (rand) {
    c.strokeStyle = rand;
    c.lineWidth = lw || 1.6;
    c.stroke();
  }
};
const inLage = (c, p, f) => {
  c.save();
  c.translate(p.x, p.y);
  c.rotate(p.a);
  f();
  c.restore();
};
const schrift = (c, s, x, y, px, f = TINTE) => {
  c.font = `700 ${px}px "Atkinson Hyperlegible",sans-serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = f;
  c.fillText(s, x, y);
};

function netzFlaeche(c, W, farbeEnde) {
  // zuerst alle Ränder, dann alle Flächen: Kreuzungen fliessen zusammen
  for (const x of [1.7, 0]) {
    for (const s of W.seen) {
      c.fillStyle = farbeEnde;
      if (!s.rand) {
        c.fillRect(-HALB, -HALB, 180, 180);
        continue;
      }
      linie(c, s.rand);
      c.closePath();
      if (x) {
        c.strokeStyle = TINTE;
        c.lineWidth = 3.4;
        c.stroke();
      } else c.fill();
    }
    for (const p of [...W.pfade].sort((a, b) => a.w1 - b.w1)) band(c, p, x, x ? TINTE : BODEN[p.k1] || BODEN[p.k2] || farbeEnde);
    if (!x)
      for (const p of W.pfade)
        if (p.k1 !== p.k2 && BODEN[p.k1] && BODEN[p.k2] && BODEN[p.k1] !== BODEN[p.k2])
          band(c, { ...p, l: p.l.slice(12), w1: (p.w1 + p.w2) / 2 }, 0, BODEN[p.k2]);
  }
}
// c ist so skaliert, dass 1 Einheit = 1 mm und (0,0) die Mitte ist
// nurBoden: ohne Häuser, Bäume und Bauten (die stehen in der 3D-Ansicht darauf)
export function zeichneTeil(c, t, nurBoden) {
  const e = t.e,
    n = e.length,
    R = zufall(t.s + 5),
    E = ecken(n),
    W = wege(t);
  c.save();
  c.lineJoin = c.lineCap = "round";
  linie(c, ecken(n, 79));
  c.closePath();
  c.clip();
  c.fillStyle = GRUND.m;
  c.fillRect(-HALB, -HALB, 180, 180);
  for (let i = 0; i < n; i++) {
    let k = e[i];
    if (k === "l" || k === "n") k = [1, -1, 2, -2, 3].map(d => e[(i + d + n * 2) % n]).find(q => !netz(q)) || "m";
    if (!GRUND[k] || k === "m") continue;
    const a = E[(i + n - 1) % n],
      b = E[i];
    c.fillStyle = c.strokeStyle = GRUND[k];
    c.lineWidth = 1;
    linie(c, [
      [0, 0],
      [a[0] * 1.1, a[1] * 1.1],
      [b[0] * 1.1, b[1] * 1.1]
    ]);
    c.closePath();
    c.fill();
    c.stroke();
  }
  for (let i = 0; i < 26; i++) {
    const x = (R() * 2 - 1) * 80,
      y = (R() * 2 - 1) * 80;
    zug(
      c,
      [
        [x - 3, y - 4],
        [x, y],
        [x + 1, y - 5]
      ],
      "#8fb87a",
      1.1
    );
  }
  c.lineCap = "butt";
  if (W.F) wasser(c, t, W.F, R);
  if (W.P) flughafen(c, t, W.P, n);
  if (W.S || W.W) gehwege(c, t, W);
  if (W.S) strasse(c, t, W.S, n);
  if (W.G) gleis(c, t, W.G, !!W.S || !!W.W);
  zebras(c, t);
  // Platz H und Sprungplatz liegen unter Bäumen und Strecke
  if (t.x === "platzh") {
    kreis(c, 0, 0, 34, "#dcdcdc", TINTE, 2);
    kreis(c, 0, 0, 27, null, "#ffffff", 3);
    schrift(c, "H", 0, 1, 36, "#ffffff");
  }
  if (t.x === "sprung") {
    kreis(c, 0, 0, 34, "#ffffff", TINTE, 1.6);
    kreis(c, 0, 0, 24, "#ff8a7f");
    kreis(c, 0, 0, 14, "#ffffff");
    kreis(c, 0, 0, 6, "#e5372a");
  }
  c.lineCap = "round";
  if (!nurBoden)
    for (const d of dinge(t)
      .filter(d => !d.aus)
      .sort((a, b) => (a.y1 || a.hoch || 9) - (b.y1 || b.hoch || 9)))
      ding(c, d);
  if (/^tunnel/.test(t.x || "")) {
    const p = (W.S || W.G).pfade[0];
    for (const s of [-1, 1]) zug(c, versatz(p.l, (s * p.w1) / 2).slice(6, 19), TINTE, 1.4, [5, 5]);
  }
  if (W.L) luft(c, t, W.L);
  c.restore();
  zug(c, [...ecken(n, 74.6), ecken(n, 74.6)[0]], "rgba(120,105,80,.34)", 0.9);
}
// Trottoirs, Fusswege und Plätze: genau die Felder, auf denen man gehen kann
function gehwege(c, t, W) {
  const n = t.e.length,
    G = gehfeld(t),
    H = Math.sqrt(3) / 2,
    zelle = (x, y, r) => {
      if (n === 4) return c.rect(10 * x - 5 * r, 10 * y - 5 * r, 10 * r, 10 * r);
      const u = 10 * (x + y / 2),
        v = 10 * H * y;
      for (let i = 0; i < 6; i++) {
        const a = ((i + 0.5) * tau) / 6,
          q = (5 * r) / H;
        (i ? c.lineTo : c.moveTo).call(c, u + Math.cos(a) * q, v + Math.sin(a) * q);
      }
      c.closePath();
    };
  const male = (arten, rand, f, linie) => {
    const Z = [...G.F].filter(([, q]) => arten.includes(q.a)).map(([k]) => k.split(",").map(Number));
    if (!Z.length) return;
    if (rand) {
      c.beginPath();
      Z.forEach(([x, y]) => zelle(x, y, 1.3));
      c.fillStyle = rand;
      c.fill();
    }
    c.beginPath();
    Z.forEach(([x, y]) => zelle(x, y, 1.02));
    c.fillStyle = f;
    c.fill();
    if (linie) {
      c.lineWidth = 0.5;
      c.strokeStyle = linie;
      c.stroke();
    }
  };
  if (W.W) {
    male("np", "#a58f5f", BODEN.n, "#dcc898");
    netzFlaecheWeg(c, t, W.W);
  }
  male("tgb", "#8f897c", "#f1e3c4", "#c9ae80");
}
function netzFlaecheWeg(c, t, W) {
  if (t.x === "platz") {
    kreis(c, 0, 0, 55, BODEN.n, "#a58f5f", 1.6);
    kreis(c, 0, 0, 30, null, "#d9c48e", 1.4);
  }
  for (const p of W.pfade) band(c, p, 1.4, "#a58f5f");
  if (t.x === "platz") kreis(c, 0, 0, 54, BODEN.n);
  if (W.ende && t.x !== "platz") kreis(c, W.ende.x, W.ende.y, 16.4, "#a58f5f");
  for (const p of W.pfade) band(c, p, 0, BODEN.n);
  if (W.ende && t.x !== "platz") kreis(c, W.ende.x, W.ende.y, 15, BODEN.n);
  const R = zufall(t.s + 9);
  c.fillStyle = "#c9b27a";
  for (const p of W.pfade)
    for (let i = 0; i < 16; i++) {
      const q = versatz(p.l, (R() - 0.5) * 24)[Math.floor(R() * p.l.length)];
      c.fillRect(q[0], q[1], 1.5, 1.5);
    }
}
function zebras(c, t) {
  for (const z of gehfeld(t).zonen)
    if (z.art === "z")
      inLage(c, z, () => {
        const n = Math.max(2, Math.floor((z.bis - z.von - 2) / 9)),
          h = (z.bis - z.von - 2) / n;
        for (let i = 0; i < n; i++) rechteck(c, -z.l + 1.5, z.von + 1 + i * h + h * 0.2, 2 * z.l - 3, h * 0.6, "#ffd23a", "#8a6d00", 0.7);
      });
}
function welle(c, x, y) {
  c.beginPath();
  c.moveTo(x - 5, y);
  c.quadraticCurveTo(x - 2.5, y - 3, x, y);
  c.quadraticCurveTo(x + 2.5, y + 3, x + 5, y);
  c.stroke();
}
function wasser(c, t, W, R) {
  const ende = W.ende;
  if (ende) kreis(c, ende.x, ende.y, ende.r + 1.7, TINTE);
  if (t.x === "ausweichF") {
    const p = punkt(W.pfade[0].l, 0.5),
      b = W.pfade[0].w1 / 2;
    inLage(c, p, () => {
      linie(c, [
        [-44, -b],
        [-28, -b - 16],
        [28, -b - 16],
        [44, -b],
        [44, b],
        [28, b + 16],
        [-28, b + 16],
        [-44, b]
      ]);
      c.closePath();
      c.fillStyle = BODEN.f;
      c.strokeStyle = TINTE;
      c.lineWidth = 3.4;
      c.stroke();
    });
  }
  netzFlaeche(c, W, "#8fd0ff");
  if (ende) kreis(c, ende.x, ende.y, ende.r, "#8fd0ff");
  if (t.x === "ausweichF") {
    const p = punkt(W.pfade[0].l, 0.5),
      b = W.pfade[0].w1 / 2;
    inLage(c, p, () => {
      linie(c, [
        [-44, -b],
        [-28, -b - 16],
        [28, -b - 16],
        [44, -b],
        [44, b],
        [28, b + 16],
        [-28, b + 16],
        [-44, b]
      ]);
      c.closePath();
      c.fillStyle = BODEN.f;
      c.fill();
      for (const s of [-1, 1]) for (const x of [-16, 0, 16]) kreis(c, x, s * (b + 12), 1.8, "#7a4a2a");
    });
  }
  c.strokeStyle = "#4b9fe0";
  c.lineWidth = 1.3;
  c.lineCap = "round";
  for (const p of W.pfade)
    for (let i = 3; i < p.l.length - 1; i += 4) {
      const q = versatz(p.l, (R() * 2 - 1) * (p.w1 / 2 - 9))[i];
      welle(c, q[0], q[1]);
    }
  if (W.seen.length)
    for (let i = 0; i < 46; i++) {
      const x = (R() * 2 - 1) * 76,
        y = (R() * 2 - 1) * 76;
      if (W.seen.some(s => !s.rand || (imVieleck([x, y], s.rand) && s.ufer.every(u => Math.hypot(u[0] - x, u[1] - y) > 9)))) welle(c, x, y);
    }
  c.lineCap = "butt";
  if (/schleuse/.test(t.x || "")) {
    const p = punkt(W.pfade[0].l, 0.5),
      b = t.x === "schleuse" ? W.pfade[0].w1 / 2 : 33;
    inLage(c, p, () => {
      rechteck(c, -71, -b, 142, 2 * b, "#6fbdf2");
    });
  }
}
function strasse(c, t, W, n) {
  const p0 = W.pfade[0],
    x = t.x,
    lot = x === "parkplatz" || x === "busbahnhof",
    mit = f => inLage(c, punkt(p0.l, 0.5), f),
    b = p0.w1 / 2;
  const bucht = (tief, l1, l2) => rand => {
    linie(c, [
      [-l1, b - 3],
      [-l2, b + tief],
      [l2, b + tief],
      [l1, b - 3]
    ]);
    if (rand) {
      c.strokeStyle = TINTE;
      c.lineWidth = 3.4;
      c.stroke();
    } else {
      c.closePath();
      c.fillStyle = "#ececec";
      c.fill();
    }
  };
  const B = x === "ausweich" ? bucht(24, 48, 30) : x === "halt" ? bucht(16, 50, 34) : null;
  if (B) mit(() => B(1));
  if (W.ende && !lot) kreis(c, W.ende.x, W.ende.y, W.ende.r + 1.7, TINTE);
  if (W.kreisel) kreis(c, 0, 0, 65.7, TINTE);
  netzFlaeche(c, W, "#ececec");
  if (B) mit(() => B(0));
  if (W.ende && !lot) kreis(c, W.ende.x, W.ende.y, W.ende.r, BODEN[p0.k1]);
  // Markierungen
  for (const p of W.pfade) {
    const kurz = W.weg.length > 2 && !W.kreisel,
      halbe = (k, l, w) => {
        const A = ARTEN[k],
          gr = "#3a3a3a";
        if (A.mitte) zug(c, l, gr, 1.5, [9, 7]);
        if (k === "a") for (const s of [-1, 1]) zug(c, versatz(l, (s * w) / 6), "#ffffff", 2.2, [12, 9]);
        if (k === "b")
          for (const s of [-1, 1]) {
            zug(c, versatz(l, s * (w / 2 - 20)), "#e0a800", 2, [10, 5]);
          }
        if (k === "v")
          for (const s of [-1, 1]) {
            zug(c, versatz(l, s * (w / 2 - 6)), "rgba(229,120,95,.38)", 11);
            zug(c, versatz(l, s * (w / 2 - 12)), "#e0a800", 1.6, [7, 5]);
          }
        if (k === "k") {
          const R = zufall(t.s + 3);
          c.fillStyle = "#a08c5e";
          for (let i = 0; i < 46; i++) {
            const q = versatz(l, (R() - 0.5) * (w - 7))[Math.floor(R() * l.length)];
            c.fillRect(q[0] + R() * 5, q[1] + R() * 5, 1.4, 1.4);
          }
        }
      };
    const m = Math.floor(p.l.length / 2),
      v = p.l.slice(0, kurz ? Math.round(m * 0.62) : p.k1 === p.k2 ? undefined : m + 1);
    halbe(p.k1, v, p.w1);
    if (p.b !== undefined && (kurz || p.k1 !== p.k2)) halbe(p.k2, [...p.l].reverse().slice(0, kurz ? Math.round(m * 0.62) : m + 1), p.w2);
  }
  if (W.kreisel) {
    kreis(c, 0, 0, 64, "#ececec");
    kreis(c, 0, 0, 24, "#d6cdbb", TINTE, 1.8);
    kreis(c, 0, 0, 16, "#a8dc9c", TINTE, 1.4);
    for (const a of W.weg) {
      const w = breite(t.e[a], n) / 2;
      inLage(c, { x: 0, y: 0, a: (a * tau) / n }, () => {
        for (let y = -w + 5; y < -1; y += 7) {
          linie(c, [
            [66, y - 2.6],
            [66, y + 2.6],
            [60, y]
          ]);
          c.closePath();
          c.fillStyle = "#fff";
          c.strokeStyle = "#3a3a3a";
          c.lineWidth = 0.9;
          c.fill();
          c.stroke();
        }
      });
    }
    for (let i = 0; i < 8; i++)
      inLage(c, { x: 0, y: 0, a: (i + 0.5) * (tau / 8) }, () =>
        zug(
          c,
          [
            [27, 0],
            [61, 0]
          ],
          "#c4c4c4",
          1,
          [3, 3]
        )
      );
  }
  if (x === "insel")
    mit(() => {
      c.beginPath();
      c.moveTo(-22, 0);
      c.quadraticCurveTo(0, -13, 22, 0);
      c.quadraticCurveTo(0, 13, -22, 0);
      c.fillStyle = "#cfe8b8";
      c.strokeStyle = TINTE;
      c.lineWidth = 2;
      c.fill();
      c.stroke();
    });
  if (x === "eng")
    mit(() => {
      for (const s of [-1, 1]) {
        linie(c, [
          [-26, s * (b + 2)],
          [-14, s * (b - 11)],
          [14, s * (b - 11)],
          [26, s * (b + 2)]
        ]);
        c.closePath();
        c.fillStyle = "#cfe8b8";
        c.strokeStyle = TINTE;
        c.lineWidth = 1.8;
        c.fill();
        c.stroke();
        kreis(c, 0, s * (b - 4), 4, "#41c46a", TINTE, 1.1);
      }
    });
  if (x === "halt")
    mit(() => {
      const z = [];
      for (let i = 0; i <= 10; i++) z.push([-25 + i * 5, b + (i % 2 ? 9 : 3)]);
      zug(c, z, "#e0a800", 2);
    });
  if (lot)
    inLage(c, { x: 0, y: 0, a: W.ende.a + Math.PI / 2 }, () => {
      rechteck(c, -48, -33, 96, 66, "#ececec", TINTE, 2);
      c.fillStyle = "#ececec";
      c.fillRect(-b, -36, 2 * b, 8);
      if (x === "parkplatz") {
        for (let i = -2; i <= 2; i++)
          zug(
            c,
            [
              [i * 18, 33],
              [i * 18, 9]
            ],
            "#ffffff",
            2.4
          );
        zug(
          c,
          [
            [-46, 9],
            [46, 9]
          ],
          "#c9c9c9",
          1
        );
        rechteck(c, -44, -28, 15, 15, "#2f6fd8", TINTE, 1.2);
        schrift(c, "P", -36.5, -20, 12, "#fff");
      } else {
        for (const y of [-24, 0, 24]) {
          c.setLineDash([7, 5]);
          rechteck(c, -40, y - 7, 80, 14, null, "#e0a800", 1.8);
          c.setLineDash([]);
        }
        rechteck(c, -46, -7, 5, 14, "#ffd23a", TINTE, 1);
      }
    });
}
function gleis(c, t, W, ueberStrasse) {
  const P = W.pfade,
    strang = [];
  for (const p of P) {
    const o1 = p.k1 === "z" ? 16 : 0,
      o2 = p.k2 === "z" ? 16 : 0;
    const S = [
      [o1, o2],
      [-o1, -o2]
    ];
    if (t.x === "wechsel") S.push([16, -16], [-16, 16]);
    if (!o1 && !o2) S.pop();
    for (const [a, b] of S) strang.push(versatz(p.l, s => a + (b - a) * (t.x === "wechsel" && a !== b ? weich(s) : weich(s))));
  }
  for (const p of P) band(c, p, 0.9, "#8d857a");
  for (const p of P) band(c, p, 0, ueberStrasse ? "#e0dcd4" : "#e4dccd");
  for (const l of strang) {
    let rest = 3;
    for (let i = 1; i < l.length; i++) {
      const a = l[i - 1],
        b = l[i],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        x = (b[0] - a[0]) / L,
        y = (b[1] - a[1]) / L;
      let s = rest;
      for (; s < L; s += 7.6) {
        const q = [a[0] + x * s, a[1] + y * s];
        zug(
          c,
          [
            [q[0] - y * 12, q[1] + x * 12],
            [q[0] + y * 12, q[1] - x * 12]
          ],
          "#a08c74",
          3.2
        );
      }
      rest = s - L;
    }
  }
  for (const l of strang) for (const d of [-7, 7]) zug(c, versatz(l, d), TINTE, 2);
  if (W.ende) {
    const w = P[0].w1 / 2 - 3;
    inLage(c, { x: W.ende.x, y: W.ende.y, a: W.ende.a }, () => {
      zug(
        c,
        [
          [0, -w],
          [0, w]
        ],
        "#d8352a",
        6
      );
    });
  }
  if (t.x === "fernG") bruch(c, punkt(P[0].l, 0.5), P[0].w1 / 2 + 6);
}
// Unterbruch-Zeichen: Eine Fernkachel steht für eine lange Strecke
function bruch(c, p, w) {
  inLage(c, p, () => {
    const z = x => [
      [x - 4, -w],
      [x + 4, -w / 3],
      [x - 4, w / 3],
      [x + 4, w]
    ];
    linie(c, [...z(-7), ...z(7).reverse()]);
    c.closePath();
    c.fillStyle = GRUND.m;
    c.fill();
    zug(c, z(-7), TINTE, 1.8);
    zug(c, z(7), TINTE, 1.8);
  });
}
function flughafen(c, t, W, n) {
  const roll = W.pfade.filter(p => p.k1 !== "p" && p.k2 !== "p"),
    pist = W.pfade.filter(p => p.k1 === "p" || p.k2 === "p"),
    gelb = "#e8b400";
  const rund = W.ende && !pist.length && t.x !== "kurz" && t.x !== "gate",
    gA = [...W.weg, ...W.fl][0] * (tau / n);
  if (rund) kreis(c, W.ende.x, W.ende.y, W.ende.r + 1.7, TINTE);
  if (t.x === "gate") inLage(c, { x: 0, y: 0, a: gA }, () => rechteck(c, -30, -40, W.fl.length ? 110 : 78, 80, "#d2d2d2", TINTE, 1.8));
  netzFlaeche(c, { ...W, pfade: roll, seen: t.x === "gate" ? [] : W.seen }, "#d2d2d2");
  if (rund) kreis(c, W.ende.x, W.ende.y, W.ende.r, "#d2d2d2");
  if (t.x === "gate" && W.fl.length)
    for (const f of W.seen) {
      c.fillStyle = "#d2d2d2";
      if (!f.rand) {
        c.fillRect(-HALB, -HALB, 180, 180);
        continue;
      }
      linie(c, f.rand);
      c.closePath();
      c.fill();
    }
  if (roll.length) for (const p of roll) band(c, { ...p, l: p.l.slice(-4) }, 0, "#d2d2d2");
  if (!pist.length && !roll.length)
    for (const s of W.seen)
      if (t.x !== "gate" && s.ufer) {
        const r = [Math.cos(s.mitte), Math.sin(s.mitte)];
        zug(
          c,
          [
            [r[0] * 80, r[1] * 80],
            [r[0] * s.tief * 1.25, r[1] * s.tief * 1.25]
          ],
          gelb,
          2
        );
      }
  for (const p of roll) zug(c, p.l, gelb, 2);
  if (pist.length) {
    netzFlaeche(c, { seen: [], pfade: pist }, "#c4c4c4");
    for (const p of pist) {
      const w = p.w1 / 2;
      for (const s of [-1, 1]) zug(c, versatz(p.l, s * (w - 5)), "#ffffff", 2.4);
      zug(c, p.b === undefined ? p.l.slice(0, 7) : p.l, "#ffffff", 3, [18, 12]);
      if (p.b === undefined) {
        const [x, y] = ri(n, p.a),
          a = Math.atan2(y, x);
        zug(
          c,
          [
            [-x * 22 - y * w, -y * 22 + x * w],
            [-x * 22 + y * w, -y * 22 - x * w]
          ],
          TINTE,
          3
        );
        inLage(c, { x: 0, y: 0, a }, () => {
          for (let i = -3; i <= 3; i++) if (i) rechteck(c, -17, i * (w / 4.4) - 2.6, 24, 5.2, "#ffffff");
        });
      }
    }
    // Haltebalken am Rollweg
    for (const p of roll)
      if (p.b === undefined) {
        const [x, y] = ri(n, p.a),
          r = 55;
        zug(
          c,
          [
            [x * r - y * 18, y * r + x * 18],
            [x * r + y * 18, y * r - x * 18]
          ],
          gelb,
          3,
          [5, 3]
        );
      }
  }
  if (t.x === "kurz") {
    const a = W.weg[0] * (tau / n),
      l = n === 6 ? 57 : 64;
    inLage(c, { x: -Math.cos(a) * 14, y: -Math.sin(a) * 14, a: a + Math.PI / 2 }, () => {
      rechteck(c, -l, -22, 2 * l, 44, "#c4c4c4", TINTE, 2);
      zug(
        c,
        [
          [-l + 26, 0],
          [l - 26, 0]
        ],
        "#fff",
        2.6,
        [12, 8]
      );
      for (const s of [-1, 1]) for (const y of [-14, -5, 5, 14]) rechteck(c, s > 0 ? l - 20 : -l + 5, y - 2.2, 15, 4.4, "#fff");
    });
  }
  if (t.x === "gate") {
    const a = [...W.weg, ...W.fl][0] * (tau / n);
    inLage(c, { x: 0, y: 0, a }, () => {
      zug(
        c,
        [
          [78, 0],
          [-14, 0]
        ],
        gelb,
        2.4
      );
      zug(
        c,
        [
          [-14, -13],
          [-14, 13]
        ],
        gelb,
        3
      );
    });
  }
}
function luft(c, t, W) {
  for (const p of W.pfade) band(c, p, 0, "rgba(120,185,240,.34)");
  if (W.ende && t.x !== "platzh" && t.x !== "sprung") kreis(c, 0, 0, 20, "rgba(120,185,240,.4)", "#2f6fb0", 1.8);
  for (const p of W.pfade) zug(c, p.l, "#2f6fb0", 3.2, [11, 7]);
  if (W.weg.length > 2) kreis(c, 0, 0, 9, "#ffffff", "#2f6fb0", 2.6);
  if (t.x === "fernL") bruch(c, punkt(W.pfade[0].l, 0.5), 20);
  else if (!t.x) {
    const p = W.ende ? { x: 0, y: 0, a: W.ende.a } : W.weg.length === 2 ? punkt(W.pfade[0].l, 0.5) : null;
    if (p)
      inLage(c, p, () => {
        c.fillStyle = "#2f6fb0";
        c.strokeStyle = "#fff";
        c.lineWidth = 1.4;
        linie(c, [
          [13, 0],
          [9, -2],
          [4, -2],
          [-3, -12],
          [-6, -12],
          [-2, -2],
          [-8, -2],
          [-11, -6],
          [-13, -6],
          [-11, 0],
          [-13, 6],
          [-11, 6],
          [-8, 2],
          [-2, 2],
          [-6, 12],
          [-3, 12],
          [4, 2],
          [9, 2]
        ]);
        c.closePath();
        c.stroke();
        c.fill();
      });
  }
}
export const bergRand = (d, f = 1) => {
  const n = 9,
    R = zufall(Math.floor(d.z * 1e6) + 7);
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * tau,
      r = d.r * f * (0.84 + R() * 0.3);
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
};
function ding(c, d) {
  c.save();
  c.translate(d.x, d.y);
  c.rotate(d.a || 0);
  if (d.o === "kiste") {
    rechteck(c, -d.w / 2, -d.h / 2, d.w, d.h, d.f, TINTE, Math.min(1.5, Math.min(d.w, d.h) * 0.3 + 0.3));
    if (d.streif) {
      const q = d.h > d.w;
      for (let i = -Math.max(d.w, d.h) / 2 + 3; i < Math.max(d.w, d.h) / 2 - 2; i += 9)
        q ? rechteck(c, -d.w / 2, i, d.w, 4.5, d.f === "#ffd23a" ? TINTE : "#fff") : rechteck(c, i, -d.h / 2, 4.5, d.h, "#fff");
    }
  } else if (d.o === "berg") {
    const F = ["#e3d9bd", "#d5c7a2", "#c5b48a", "#f7f5ee"];
    [1, 0.74, 0.48, 0.24].forEach((f, i) => {
      linie(c, bergRand(d, f));
      c.closePath();
      c.fillStyle = F[i];
      c.strokeStyle = i ? "#8a7a55" : TINTE;
      c.lineWidth = i ? 1 : 1.8;
      c.fill();
      c.stroke();
    });
  } else if (d.o === "haus" || d.o === "ort" || d.o === "stadt") {
    const w = d.w / 2,
      h = d.h / 2,
      f = Math.max(2, w - h);
    c.fillStyle = "rgba(0,0,0,.13)";
    c.fillRect(-w + 2.5, -h + 2.5, d.w, d.h);
    rechteck(c, -w, -h, d.w, d.h, d.f, TINTE, d.o === "ort" ? 2.4 : 1.8);
    if (d.o === "stadt" || d.k === "T") rechteck(c, -w * 0.3, -h * 0.35, w * 0.6, h * 0.6, null, TINTE, 1);
    else {
      for (const [a, b] of [
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1]
      ])
        zug(
          c,
          [
            [a * w, b * h],
            [a * f, 0]
          ],
          TINTE,
          1.1
        );
      zug(
        c,
        [
          [-f, 0],
          [f, 0]
        ],
        TINTE,
        1.1
      );
    }
  } else if (d.o === "beet") {
    kreis(c, 0, 0, d.r, d.f, TINTE, 1);
    kreis(c, 0, 0, d.r * 0.35, "#fff");
  } else if (d.o === "baum") {
    linie(
      c,
      Array.from({ length: 15 }, (_, i) => {
        const a = (i / 14) * tau,
          r = d.r * (1 + 0.06 * Math.sin(a * 3 + d.z * 9));
        return [Math.cos(a) * r, Math.sin(a) * r];
      })
    );
    c.closePath();
    c.fillStyle = "#41c46a";
    c.strokeStyle = TINTE;
    c.lineWidth = 1.5;
    c.fill();
    c.stroke();
    c.lineWidth = 1;
    c.beginPath();
    c.arc(0, 0, d.r * 0.4, 0, 5);
    c.stroke();
  } else {
    linie(
      c,
      Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * tau,
          r = i % 2 ? d.r * 0.6 : d.r * 1.1;
        return [Math.cos(a) * r, Math.sin(a) * r];
      })
    );
    c.closePath();
    c.fillStyle = "#2c8549";
    c.strokeStyle = TINTE;
    c.lineWidth = 1.3;
    c.fill();
    c.stroke();
  }
  c.restore();
}
export function teilBild(t, px, nurBoden) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = px;
  const c = cv.getContext("2d");
  c.scale(px / 180, px / 180);
  c.translate(HALB, HALB);
  zeichneTeil(c, t, nurBoden);
  return cv;
}
