/* «Zu Fuss» in der gezeichneten 3D-Welt: baut Strassen, Trottoirs, Zebrastreifen, Häuser, Leute und Fahrzeuge einer Karte auf.
   Massstab wie in der übrigen 3D-Welt: 1 mm im Spiel = 8,5 cm, x nach Osten, z nach Süden. Ein Feld (1 cm) ist also 85 cm breit.
   D = Daten des laufenden Spiels (siehe modes/welt-fuss-3d.js), AV = Zeichenwelt (lade.js), THREE = three.js */
export const F = 0.085;
const PI = Math.PI,
  hyp = Math.hypot,
  TROTT = "#f1e3c4",
  FUGE = "#c9ae80",
  WEISS = "#f7f7f2",
  GELB = "#ffd23a";

/* ---------- Karte in Metern ---------- */
function plan(AV, D) {
  const { K, W, E } = D,
    hex = K.hex,
    T = E.TILE,
    tiles = Object.values(W.tiles),
    mitte = t => (hex ? E.center(t) : [(t.x + 0.5) * T, (t.y + 0.5) * T]),
    U = d => (hex ? E.UV[d] : E.DIR[d]),
    ms = tiles.map(mitte),
    rund = hex ? 0.58 * T : 0.5 * T,
    x0 = Math.min(...ms.map(m => m[0])) - T / 2,
    x1 = Math.max(...ms.map(m => m[0])) + T / 2,
    y0 = Math.min(...ms.map(m => m[1])) - rund,
    y1 = Math.max(...ms.map(m => m[1])) + rund,
    cx = (x0 + x1) / 2,
    P = {
      hex,
      tiles,
      mitte,
      U,
      T,
      ort: (x, y) => [(x - cx) * F, (y - y1) * F - 7],
      zurueck: (x, z) => [x / F + cx, (z + 7) / F + y1],
      x0: (x0 - cx) * F,
      x1: (x1 - cx) * F,
      z0: (y0 - y1) * F - 7,
      z1: -7
    },
    { ort } = P,
    streifen = [],
    kreise = [],
    inseln = [],
    enden = [],
    da = new Set();
  tiles.forEach(t => da.add(t.x + "," + t.y));
  const strassen = tiles.filter(t => t.type === "strasse"),
    art = (t, d) => (E.armKind ? E.armKind(t, d) : t.kind),
    breit = (t, d) => E.widthAt(t, E.OPP[d], d, 1).hl;
  strassen.forEach(t => {
    const m = mitte(t),
      n = t.x + "," + t.y,
      band = (k, p, o = {}) => streifen.push({ k, t: n, p: p.map(([x, y, l, r]) => [...ort(x, y), l * F, r * F]), ...o }),
      rand = d => [m[0] + (U(d)[0] * T) / 2, m[1] + (U(d)[1] * T) / 2];
    if (t.arms.length === 2) {
      const [e, x] = t.arms,
        a = rand(e),
        b = rand(x),
        p = [];
      if (E.OPP[e] === x)
        for (let i = 0; i <= 30; i++) {
          const u = i / 30,
            w = E.widthAt(t, e, x, u);
          p.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, w.hl, w.hr]);
        }
      else {
        const c = hex ? E.arcOf(t, e, x).C : [m[0] + ((U(e)[0] + U(x)[0]) * T) / 2, m[1] + ((U(e)[1] + U(x)[1]) * T) / 2],
          R = hyp(a[0] - c[0], a[1] - c[1]),
          w0 = Math.atan2(a[1] - c[1], a[0] - c[0]);
        let dw = Math.atan2(b[1] - c[1], b[0] - c[0]) - w0;
        dw -= Math.round(dw / (2 * PI)) * 2 * PI;
        for (let i = 0; i <= 16; i++) {
          const w = E.widthAt(t, e, x, i / 16),
            q = w0 + (dw * i) / 16;
          p.push([c[0] + Math.cos(q) * R, c[1] + Math.sin(q) * R, w.hl, w.hr]);
        }
      }
      band(t.kind, p, { mitte: 1 });
    } else
      t.arms.forEach(d => {
        const h = t.kreisel ? E.STREETS[art(t, d)].w / 2 : breit(t, d);
        band(
          art(t, d),
          [
            [...rand(d), h, h],
            [...m, h, h]
          ],
          { arm: d, mitte: t.arms.length > 2 && !t.kreisel }
        );
      });
    const [X, Z] = ort(...m);
    if (t.kreisel) {
      kreise.push({ x: X, z: Z, r: 64 * F, t: n, k: "kreisel" });
      inseln.push({ x: X, z: Z, r: 24 * F });
    } else if (t.arms.length === 1) {
      const h = breit(t, t.arms[0]);
      kreise.push({ x: X, z: Z, r: (38 + h) * F, t: n, k: t.kind });
      inseln.push({ x: X, z: Z, r: Math.max(0.7, (38 - h) * F) });
    }
    /* Strassen, die am Kartenrand hinausführen */
    t.arms.forEach(d => {
      const v = U(d),
        nb = ort(m[0] + v[0] * T, m[1] + v[1] * T),
        fort = tiles.some(o => {
          const q = ort(...mitte(o));
          return hyp(q[0] - nb[0], q[1] - nb[1]) < 2 && o.type === "strasse";
        });
      if (!fort) enden.push({ m: ort(...rand(d)), v, h: breit(t, d) * F, k: art(t, d) });
    });
  });
  /* Wo die Strasse wirklich aus der Karte führt, verschwindet sie in einem Tunnel (lib/tunnel.js). Zeigt ein Ende auf ein Feld der Karte, bleibt es offen */
  const tunnel = [];
  enden.forEach(e => {
    const [x, z] = e.m,
      [u, v] = e.v,
      feld = tiles.some(t => {
        const c = ort(...mitte(t)),
          s = (c[0] - x) * u + (c[1] - z) * v;
        return s > 1 && s < 40 && Math.abs((c[1] - z) * u - (c[0] - x) * v) < (hex ? 9 : 5);
      });
    if (feld) return;
    const sued = v > 0.5,
      weg = sued ? 9 : 7,
      ow = Math.max(3.2, e.h + 0.7),
      h = Math.max(4.8, ow * 0.92 + 0.25);
    e.bis = weg + 2.6;
    tunnel.push({
      x: x + u * weg,
      z: z + v * weg,
      w: Math.atan2(v, u),
      ow,
      h,
      pb: ow + 2,
      hoch: h + 1,
      l: sued ? 25 : 40,
      breit: sued ? 5 : 9,
      mehr: sued ? 0 : 7
    });
  });
  Object.assign(P, { streifen, kreise, inseln, enden, strassen, tunnel }, AV.bergform(tunnel));

  /* ---------- Abstandsfelder: f = Strasse, b = Trottoir (innen negativ) ---------- */
  const S = (P.S = AV.FORM.feldAus(streifen, kreise, inseln, P.x0 - 9, P.x1 + 9, P.z0 - 9, P.z1 + 9)),
    G = S.G,
    N = S.nx * S.nz,
    aussen = new Float32Array(N).fill(9),
    innen = new Float32Array(N).fill(9),
    h = [5 * F, (hex ? (5 * Math.sqrt(3)) / 2 : 5) * F],
    male = (a, x, z, hx, hz, w = 0, R = 1.4) => {
      const C = Math.cos(w),
        Q = Math.sin(w),
        r = Math.max(hx, hz) + R;
      for (let j = Math.max(0, Math.floor((z - r - S.z0) / G)); j <= Math.min(S.nz - 1, (z + r - S.z0) / G); j++)
        for (let i = Math.max(0, Math.floor((x - r - S.x0) / G)); i <= Math.min(S.nx - 1, (x + r - S.x0) / G); i++) {
          const dx = S.x0 + i * G - x,
            dz = S.z0 + j * G - z,
            ax = Math.abs(dx * C + dz * Q) - hx,
            az = Math.abs(-dx * Q + dz * C) - hz,
            d = Math.max(ax, az) > 0 ? hyp(Math.max(ax, 0), Math.max(az, 0)) : Math.max(ax, az),
            o = j * S.nx + i;
          if (d < a[o]) a[o] = d;
        }
    },
    zellen = [...K.art.entries()].filter(([, a]) => a < 0).map(([k, a]) => ({ k, a, q: k.split(",").map(Number) })),
    fest = new Set(zellen.map(z => z.k)),
    NB = hex
      ? K.RICHT
      : [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
          [1, 1],
          [1, -1],
          [-1, 1],
          [-1, -1]
        ];
  /* Hindernisse stehen auf dem Trottoir: Der Boden darunter gehört dazu */
  P.hindernis = K.hindernis.map(z => {
    const t = (K.BAND / 3) * (z.breit === 2 ? 2 : 1),
      q = z.h + K.LO + K.BAND - t / 2,
      [x, zz] = ort(z.m[0] + z.n[0] * q, z.m[1] + z.n[1] * q);
    return { art: z.art || "baustelle", x, z: zz, w: Math.atan2(z.u[1], z.u[0]), l: 27 * F, t: t * F, nx: z.n[0], nz: z.n[1] };
  });
  const leer = new Set();
  zellen.forEach(c => {
    const [x, z] = ort(...K.mm(...c.q));
    c.x = x;
    c.z = z;
    male(aussen, x, z, h[0], h[1]);
    NB.forEach(([a, b]) => {
      const k = c.q[0] + a + "," + (c.q[1] + b);
      if (fest.has(k) || leer.has(k)) return;
      const p = ort(...K.mm(c.q[0] + a, c.q[1] + b));
      if (P.hindernis.some(o => hyp(o.x - p[0], o.z - p[1]) < o.l * 0.62)) return;
      leer.add(k);
      male(innen, ...p, h[0], h[1]);
    });
  });
  P.hindernis.forEach(o => male(aussen, o.x, o.z, o.l / 2 + 0.2, o.t / 2, o.w));
  P.zellen = zellen;
  P.h = h;
  const b = (S.b = new Float32Array(N));
  for (let o = 0; o < N; o++) {
    const a = aussen[o] <= 0 ? -Math.min(0.7, Math.max(0.02, innen[o])) : aussen[o];
    /* zwischen Feld und Fahrbahn bleiben 4 mm: das ist der Randstein */
    b[o] = Math.min(a, Math.max(a - 0.55, 0.01 - S.f[o]));
  }
  const an = (a, X, Z) => {
    const i = Math.round((X - S.x0) / G),
      j = Math.round((Z - S.z0) / G);
    return i < 0 || j < 0 || i >= S.nx || j >= S.nz ? 9 : a[j * S.nx + i];
  };
  P.strasse = (x, z) => an(S.f, x, z);
  P.trottoir = (x, z) => an(b, x, z);
  P.frei = (x, z) => Math.min(P.strasse(x, z), P.trottoir(x, z));
  P.aufEnde = (x, z) =>
    P.kuppe(x, z) > -1 ||
    P.portalnah(x, z) ||
    enden.some(
      e => (x - e.m[0]) * e.v[0] + (z - e.m[1]) * e.v[1] > -1 && Math.abs(-(x - e.m[0]) * e.v[1] + (z - e.m[1]) * e.v[0]) < e.h + 1.4
    );
  return P;
}

/* ---------- Häuser: suchen sich an der Strasse einen freien Platz ---------- */
function haeuser(P, D) {
  const { K, W } = D,
    alle = [],
    inR = (r, X, Z, rand) => {
      const dx = X - r.x,
        dz = Z - r.z,
        c = Math.cos(r.ry),
        s = Math.sin(r.ry);
      return Math.abs(dx * c - dz * s) < r.l / 2 + rand && Math.abs(dx * s + dz * c) < r.t / 2 + rand;
    },
    frei = (r, luft) => {
      const c = Math.cos(r.ry),
        s = Math.sin(r.ry);
      for (let i = -4; i <= 4; i++)
        for (let j = -3; j <= 3; j++) {
          const a = (i / 8) * (r.l + 0.3),
            e = (j / 6) * (r.t + 0.1),
            X = r.x + a * c + e * s,
            Z = r.z - a * s + e * c;
          if (P.strasse(X, Z) < 0.5 || P.trottoir(X, Z) < luft || P.aufEnde(X, Z) || Z > 9 || alle.some(k => inR(k, X, Z, 0.6)))
            return false;
        }
      return !alle.some(k => inR(r, k.x, k.z, 0));
    },
    GR = [
      [7.4, 5.4],
      [6.6, 5],
      [5.8, 4.4],
      [5, 4],
      [4.2, 3.4],
      [3.4, 2.8]
    ],
    /* (u, v) = Richtung vom Trottoir weg; die Front schaut zurück zur Strasse */
    suche = (x, z, u, v, o = {}) => {
      let best = null;
      GR.slice(o.ab || 0).forEach(([l, t], gi) => {
        for (let d = o.von ?? 2.5; d < (o.bis || 11); d += 0.3)
          for (let i = 0; i < (o.seit || 13); i++) {
            const s = (i & 1 ? 1 : -1) * Math.ceil(i / 2) * 0.7,
              w = d + Math.abs(s) * 0.7 + gi * 1.3;
            if (best && w >= best.w) continue;
            const r = { x: x + u * (d + t / 2) - v * s, z: z + v * (d + t / 2) + u * s, l, t, ry: Math.atan2(-u, -v) };
            if (frei(r, o.luft ?? 0.25)) best = { ...r, w };
          }
      });
      if (best) alle.push(best);
      return best;
    };
  /* Hauseingänge zuerst: Das Haus steht genau hinter der rosa Nische */
  K.nische.forEach(z => {
    const q = z.h + K.LO + K.BAND + (P.hex ? 18 : 20),
      [x, zz] = P.ort(z.m[0] + z.n[0] * q + z.u[0] * 5, z.m[1] + z.n[1] * q + z.u[1] * 5),
      h = suche(x, zz, z.n[0], z.n[1], { von: 0.1, bis: 2.2, seit: 3, luft: 0.02 });
    if (h) h.eingang = 1;
  });
  const gruppen = new Map();
  Object.entries(W.places).forEach(([name, p]) => {
    if (!p.side || !W.tiles[p.x + "," + p.y]) return;
    const k = [p.x, p.y, p.side].join();
    (gruppen.get(k) || gruppen.set(k, []).get(k)).push(p.name || name);
  });
  gruppen.forEach((namen, k) => {
    const [x, y, s] = k.split(","),
      t = W.tiles[x + "," + y],
      v = P.U(s),
      [mx, mz] = P.ort(...P.mitte(t));
    /* ein Haus hinter der Nische am gleichen Ort bekommt den Namen */
    const nah = alle.find(h => h.eingang && !h.name && hyp(h.x - mx, h.z - mz) < 9 && (h.x - mx) * v[0] + (h.z - mz) * v[1] > 2),
      h = nah || suche(mx, mz, v[0], v[1], { bis: 13 });
    if (h) h.name = namen.join(" · ");
    else (P.tafeln = P.tafeln || []).push({ namen, x: mx + v[0] * 5.6, z: mz + v[1] * 5.6 });
  });
  /* Dörfer und Strassenränder: ein paar Häuser ohne Namen */
  P.tiles
    .filter(t => t.type === "stadt")
    .forEach(t => {
      const [x, z] = P.ort(...P.mitte(t));
      [
        [0, -1],
        [0, 1],
        [1, 0]
      ].forEach(([u, v]) => suche(x - u * 3, z - v * 3, u, v, { von: 0, ab: 2 }));
    });
  P.strassen.forEach((t, i) => {
    if (t.arms.length !== 2) return;
    const [x, z] = P.ort(...P.mitte(t));
    (P.hex ? ["NO", "SW"] : ["N", "S", "E", "W"]).forEach((d, j) => {
      const v = P.U(d);
      if (t.arms.includes(d) || !v || (i + j) % 2) return;
      const [nx, nz] = [x + v[0] * P.T * F, z + v[1] * P.T * F];
      if (
        P.tiles.some(o => ["wiese", "park", "wald"].includes(o.type) && hyp(P.ort(...P.mitte(o))[0] - nx, P.ort(...P.mitte(o))[1] - nz) < 3)
      )
        return;
      suche(x, z, v[0], v[1], { von: 5, bis: 9, ab: 1, seit: 9 });
    });
  });
  return alle;
}

export function baueSzene(THREE, AV, D) {
  const T = THREE,
    { K, W } = D,
    { Bau, klemm, misch, weich } = AV,
    PF = AV.pflanzen,
    FO = AV.FORM,
    { neuerOrt, natur, bankl, tafel, kandelaber } = AV.ORT,
    { HOCH, Y0 } = FO,
    P = plan(AV, D),
    S = P.S,
    schoen = AV.QU.q > 1;
  AV.rand = P.x1 + 24;
  AV.nord = 14 - P.z0;
  AV.kuppe = P.kuppe;
  AV.ruecken = P.ruecken;
  AV.ohneNah = !schoen;
  const O = neuerOrt(),
    { b, q } = O,
    flach = new Bau(q),
    zf = AV.zufall(11),
    art = k => FO.ART[k] || FO.ART.dorfstrasse;
  O.P = P;
  /* Viereck am Boden, immer nach oben gerichtet */
  const platte = (ziel, mat, farbe, p, y) => {
      const fl = p.reduce((s, a, i) => s + a[0] * p[(i + 1) % 4][1] - p[(i + 1) % 4][0] * a[1], 0),
        l = (fl > 0 ? [...p].reverse() : p).map(a => [a[0], y, a[1]]);
      ziel.viereck(mat, farbe, ...l);
    },
    /* Rechteck: Mitte, Richtung (u, v), halbe Länge und Breite */
    recht = (ziel, mat, farbe, x, z, u, v, hl, hb, y) =>
      platte(
        ziel,
        mat,
        farbe,
        [
          [1, 1],
          [1, -1],
          [-1, -1],
          [-1, 1]
        ].map(([i, j]) => [x + u * hl * i - v * hb * j, z + v * hl * i + u * hb * j]),
        y
      );

  /* ================= Strasse und Trottoir ================= */
  const fl = (o, k) => ({ a: S[o], s: k || 1, o: 0 }),
    stein = k => art(S.arten[k]).stein;
  S.flaeche(
    flach,
    "asphalt",
    (x, y, z) => art(S.art(x, z)).f,
    Y0,
    [fl("f")],
    k => !stein(k)
  );
  S.flaeche(flach, "pflaster", (x, y, z) => art(S.art(x, z)).f, Y0, [fl("f")], stein);
  S.flaeche(flach, "halm", TROTT, HOCH, [fl("b")], null, [[0, Y0 - 0.04]]);
  /* Randstein: heller Streifen dort, wo das Trottoir an die Fahrbahn stösst */
  S.flaeche(flach, "matt", "#cfc8ba", HOCH + 0.006, [fl("b"), { a: S.f, s: 1, o: 0.24 }]);
  /* Felder: dünne Fugen, so zählt man die Schritte; Hauseingänge rosa */
  P.zellen.forEach(c => {
    if (c.a === -3) recht(flach, "matt", "#ff9f8a", c.x, c.z, 1, 0, P.h[0], P.h[1], HOCH + 0.007);
  });
  const fugen = new Set();
  P.zellen.forEach(c => {
    const [hx, hz] = P.h,
      e = P.hex
        ? Array.from({ length: 6 }, (_, i) => [c.x + Math.cos(((i + 0.5) * PI) / 3) * 0.49, c.z + Math.sin(((i + 0.5) * PI) / 3) * 0.49])
        : [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1]
          ].map(([i, j]) => [c.x + i * hx, c.z + j * hz]);
    e.forEach((a, i) => {
      const d = e[(i + 1) % e.length],
        x = (a[0] + d[0]) / 2,
        z = (a[1] + d[1]) / 2,
        k = Math.round(x * 20) + "," + Math.round(z * 20),
        l = hyp(d[0] - a[0], d[1] - a[1]);
      if (fugen.has(k)) return;
      fugen.add(k);
      recht(flach, "halm", FUGE, x, z, (d[0] - a[0]) / l, (d[1] - a[1]) / l, l / 2, 0.028, HOCH + 0.012);
    });
  });
  /* Zebrastreifen: gleiche Balken wie auf der Karte */
  K.zebra.forEach(z => {
    const n = Math.floor((2 * z.h - 2) / 9),
      von = (-(n - 1) * 9) / 2;
    for (let k = 0; k < n; k++) {
      const s = von + k * 9,
        [x, zz] = P.ort(z.m[0] + z.n[0] * s, z.m[1] + z.n[1] * s);
      recht(flach, "matt", GELB, x, zz, z.u[0], z.u[1], (z.l - 1.5) * F, 2.9 * F, Y0 + 0.016);
    }
    /* Tafel auf jeder Seite, für beide Richtungen */
    [1, -1].forEach(s => {
      for (const [aus, vor] of [
        [2, 3],
        [3, 4],
        [3, 6],
        [4, 8],
        [6, 5],
        [9, 3]
      ]) {
        const q2 = (z.h + aus) * s,
          l = (z.l + vor) * s,
          [x, zz] = P.ort(z.m[0] + z.n[0] * q2 - z.u[0] * l, z.m[1] + z.n[1] * q2 - z.u[1] * l);
        if (P.trottoir(x, zz) > 0.1 || P.strasse(x, zz) < 0.12) continue;
        PF.schild(b, x, zz, Math.atan2(-z.u[0] * s, -z.u[1] * s), [["zebra", 0.6, 0.6]]);
        break;
      }
    });
  });
  /* Mittellinien; nicht auf dem Zebrastreifen */
  const aufZebra = (x, z) =>
    K.zebra.some(k => {
      const [a, c] = P.ort(...k.m),
        dx = x - a,
        dz = z - c;
      return Math.abs(dx * k.u[0] + dz * k.u[1]) < (k.l + 2) * F + 0.7 && Math.abs(dx * k.n[0] + dz * k.n[1]) < k.h * F + 0.5;
    });
  P.streifen.forEach(s => {
    if (!s.mitte || !art(s.k).c) return;
    let weg = 0.6;
    for (let i = 1; i < s.p.length; i++) {
      const a = s.p[i - 1],
        e = s.p[i],
        l = hyp(e[0] - a[0], e[1] - a[1]),
        n = Math.max(1, Math.round(l / 0.45));
      for (let k = 0; k < n; k++, weg += l / n) {
        if (weg % 2.55 > 1.45 || (s.arm && weg > 3.4)) continue;
        const u = (k + 0.5) / n,
          x = misch(a[0], e[0], u),
          z = misch(a[1], e[1], u);
        if (!aufZebra(x, z)) recht(flach, "matt", WEISS, x, z, (e[0] - a[0]) / l, (e[1] - a[1]) / l, l / n / 2 + 0.01, 0.07, Y0 + 0.012);
      }
    }
  });
  /* hinaus aus der Karte, dem Gelände nach */
  AV.bergtunnel(O, b, P.tunnel);
  P.enden.forEach(({ m, v, h, k, bis }) => {
    if (bis) {
      flach.gitter(
        "asphalt",
        art(k).f,
        [-0.1, bis / 2, bis].map(s => [h, -h].map(q => [m[0] + v[0] * s - v[1] * q, Y0 + 0.004, m[1] + v[1] * s + v[0] * q]))
      );
      return;
    }
    const y = (x, z) => Math.max(0, ...[-1.5, 0, 1.5].flatMap(i => [-1.5, 0, 1.5].map(j => AV.hoehe(x + i, z + j) + 0.12))),
      p = Array.from({ length: 32 }, (_, i) => [m[0] + v[0] * (i * 1.75 - 0.1), m[1] + v[1] * (i * 1.75 - 0.1)]),
      e = p.findIndex(a => a[1] > 11),
      w = e < 0 ? p : p.slice(0, Math.max(2, e));
    flach.gitter(
      "asphalt",
      art(k).f,
      w.map(([x, z]) => [h, -h].map(s => [x - v[1] * s, y(x, z) + Y0 + 0.004, z + v[0] * s]))
    );
  });
  P.inseln.forEach((c, i) => {
    b.zyl("laub", "#5fbf5e", [c.x, 0, c.z], [c.x, HOCH + 0.12, c.z], c.r, Math.max(0.2, c.r - 0.3), 26);
    for (let k = 0; k < 14; k++) {
      const r = (c.r - 0.45) * Math.sqrt((k + 0.5) / 14);
      if (r > 0.1)
        b.kugel(
          "laub",
          ["#ff5a6e", GELB, "#ffffff"][(k + i) % 3],
          c.x + Math.cos(k * 2.4) * r,
          HOCH + 0.22,
          c.z + Math.sin(k * 2.4) * r,
          0.1,
          0.08,
          0.1,
          6
        );
    }
  });

  /* ================= Hindernisse ================= */
  P.hindernis.forEach(o =>
    b.bei(o.x, HOCH, o.z, 0, -o.w, 0, 1, () => {
      const l = o.l / 2 - 0.12,
        t = o.t / 2 - 0.1;
      if (o.art === "abfall") {
        [-0.75, 0, 0.72].forEach((x, i) => {
          b.kugel("matt", ["#59626c", "#6d7681", "#4f5760"][i], x, 0.3, i % 2 ? 0.06 : -0.05, 0.36, 0.34, 0.31, 12);
          b.zyl("matt", "#4a525b", [x, 0.6, 0], [x + 0.04, 0.8, 0], 0.07, 0.12, 8);
        });
      } else if (o.art === "tisch") {
        [-0.62, 0.62].forEach((x, i) => {
          b.zyl("holz", "#d9a566", [x, 0.72, 0], [x, 0.76, 0], 0.42, 0.42, 20);
          b.zyl("metall", "#8d949a", [x, 0, 0], [x, 0.72, 0], 0.04, 0.04, 8);
          b.zyl("metall", "#8d949a", [x, 0, 0], [x, 0.03, 0], 0.22, 0.2, 14);
          [
            [-0.12, 0.08],
            [0.13, -0.1]
          ].forEach(([u, w]) => b.zyl("lack", "#ffffff", [x + u, 0.76, w], [x + u, 0.85, w], 0.04, 0.05, 9));
          b.kugel("laub", ["#ff5a6e", GELB][i], x, 0.9, 0.05, 0.1, 0.09, 0.1, 7);
        });
        b.zyl("holz", "#8a6a45", [0, 0, 0], [0, 2.35, 0], 0.03, 0.03, 7);
        b.zyl("matt", "#ff8a7a", [0, 2.05, 0], [0, 2.5, 0], 1.15, 0.05, 10);
      } else if (o.art !== "velo") {
        /* Baustelle: Loch, Erdhaufen, Latten rundum */
        b.kiste("matt", "#8a7460", 0, 0.012, 0, 2 * l - 0.5, 0.02, 2 * t - 0.25);
        b.kugel("stein", "#c9a56b", 0.45, 0, 0, 0.5, 0.42, Math.min(0.4, t), 10);
        b.beide(s => {
          for (let i = 0; i < 6; i++)
            b.kiste("lack", i % 2 ? "#ffffff" : "#ff7a1e", -l + ((i + 0.5) * 2 * l) / 6, 0.86, s * t, (2 * l) / 6, 0.2, 0.05);
          b.kiste("lack", "#ff7a1e", s * l, 0.86, 0, 0.05, 0.2, 2 * t);
          [-l, l].forEach(x => b.zyl("metall", "#8d949a", [x, 0, s * t], [x, 1, s * t], 0.03, 0.03, 6));
          b.zyl("licht", "#ffb13a", [s * l, 1, t], [s * l, 1.14, t], 0.07, 0.07, 10);
        });
      }
    })
  );
  P.hindernis
    .filter(o => o.art === "velo")
    .forEach((o, i) => {
      const f = AV.velo({ farbe: ["#3fa7d6", "#e2622a"][i % 2], leer: 1 });
      if (f.person) f.person.visible = false;
      O.park(f, o.x, HOCH, o.z, -o.w);
    });

  /* ================= Häuser: jedes für sich, damit es sich ducken kann, wenn es jemanden verdeckt ================= */
  const HA = haeuser(P, D).map((h, i) => {
    const c = new Bau(Math.min(1, q)),
      tafeln = new T.Group(),
      hilf = { w: tafeln };
    FO.haus(c, hilf, { x: 0, z: 0, ry: 0, l: h.l, t: h.t, name: h.name || "", tief: h.t < 3.5 || (Math.cos(h.ry) < -0.5 ? 1 : 0) }, i);
    if (h.eingang)
      c.bei(0, 0, h.t / 2, 0, 0, 0, 1, () => {
        c.kiste("holz", "#8a5b38", 0, 1.1, 0.04, 1.05, 2.2, 0.08, 0.02);
        c.kiste("lack", "#ff8a7a", 0, 2.5, 0.45, 1.9, 0.1, 0.95, 0.03);
      });
    const g = c.fertig();
    [...tafeln.children].forEach(t => g.add(t));
    g.position.set(h.x, 0, h.z);
    g.rotation.y = h.ry;
    O.beweg.push(g);
    return { ...h, g, u: 1, hoch: h.tief ? 5 : 8 };
  });
  (P.tafeln || []).forEach(t => {
    const w = Math.min(3.4, 1 + t.namen.join(" · ").length * 0.16);
    b.zyl("holz", "#8a6a45", [t.x, 0, t.z], [t.x, 2.3, t.z], 0.05, 0.05, 7);
    b.bild(
      tafel(512, Math.round(358 / w), "#fffbe8", "#1d1d1d", [[t.namen.join(" · "), 200 / w, Math.min(150, 280 / w)]]),
      t.x,
      2.1,
      t.z + 0.07,
      w,
      0.7,
      0
    );
  });

  /* ================= Natur ================= */
  const verdeckt = (x, z) => [1, 2, 3, 4, 5].some(k => P.trottoir(x, z - k) < 0.3),
    haus = (x, z, r) => HA.some(h => hyp(h.x - x, h.z - z) < Math.max(h.l, h.t) / 2 + r),
    baumplatz = (x, z) => P.frei(x, z) > 1.2 && !verdeckt(x, z) && !haus(x, z, 1.4) && !P.aufEnde(x, z) && z < 9,
    baeume = [];
  P.tiles.forEach(t => {
    const n = { wald: 9, park: 4, wiese: 1 }[t.type];
    if (!n) return;
    const [x, z] = P.ort(...P.mitte(t));
    for (let k = 0, v = 0; k < n && v < 60; v++) {
      const X = x + (zf() - 0.5) * 11,
        Z = z + (zf() - 0.5) * 11;
      if (!baumplatz(X, Z) || baeume.some(a => hyp(a[0] - X, a[1] - Z) < 2.1)) continue;
      baeume.push([X, Z, 0.55 + zf() * 0.3, t.type === "wald" && zf() < 0.5]);
      k++;
    }
    if (t.type === "park" && P.frei(x, z) > 1.5 && !haus(x, z, 1.5)) bankl(b, x, 0, z, 0);
  });
  for (let v = 0, n = 0; v < 400 && n < 26; v++) {
    const X = misch(P.x0 - 14, P.x1 + 14, zf()),
      Z = misch(P.z0 - 9, 7, zf());
    if (!baumplatz(X, Z) || P.frei(X, Z) < 2.5 || baeume.some(a => hyp(a[0] - X, a[1] - Z) < 3)) continue;
    baeume.push([X, Z, 0.6 + zf() * 0.35, zf() < 0.3]);
    n++;
  }
  natur(O, (x, z) => P.frei(x, z) > 0.4 && !P.aufEnde(x, z) && !haus(x, z, 0) && z < 12, baeume, {
    hoehe: (x, z) => Math.max(AV.hoehe(x, z), P.kuppe(x, z)),
    huegel: P.kuppe,
    ohneWald: P.portalnah,
    breit: P.x1 - P.x0 + 40,
    z0: P.z0 - 14,
    tief: 26 - P.z0
  });
  /* Laternen am Trottoirrand */
  P.strassen.forEach((t, i) => {
    if (i % (schoen ? 2 : 3) || t.arms.length !== 2) return;
    const s = P.streifen.find(o => o.t === t.x + "," + t.y),
      m = Math.floor(s.p.length * 0.22),
      a = s.p[m],
      e = s.p[m + 1],
      l = hyp(e[0] - a[0], e[1] - a[1]),
      nx = -(e[1] - a[1]) / l,
      nz = (e[0] - a[0]) / l,
      sd = nz < 0 ? 1 : -1;
    let d = 1;
    while (P.frei(a[0] + nx * d * sd, a[1] + nz * d * sd) < 0.25 && d < 9) d += 0.1;
    const x = a[0] + nx * d * sd,
      z = a[1] + nz * d * sd;
    if (d < 9 && !haus(x, z, 0.1)) kandelaber(b, x, 0, z, 4.4, -nx * sd, -nz * sd);
  });
  O.w.add(flach.zellen(34));
  O.fertig();

  /* ================= Leute ================= */
  const L = AV.leute,
    frau = n => /^(Frau|Mama|Oma)\b/.test(n) || (!/^(Herr|Papa|Opa)\b/.test(n) && /(a|e|i|ia)$/.test(n.split(" ")[0])),
    HAAR = ["#3a2618", "#c9a05a", "#8a4a2a", "#1d1410", "#5b4636"],
    figur = (f, i) => {
      const alt = AV.person,
        w = frau(f.name),
        eigen = { jacke: D.farbe(i), haar: f.art === "rollator" ? "#e6e6e6" : HAAR[i % 5] };
      if (f.art === "kinderwagen") Object.assign(eigen, w ? { bart: undefined, frau: 1, frisur: "lang" } : {});
      if (f.art === "rollator")
        Object.assign(eigen, w ? {} : { frau: 0, frisur: "glatze", rock: undefined, hose: "#54483c", ohrring: 0, bart: "schnauz" });
      if (f.art === "rollstuhl") Object.assign(eigen, w ? { frau: 1, frisur: "lang" } : { frisur: "seite" });
      if (f.art === "joggerin" && !w) Object.assign(eigen, { frau: 0, frisur: "kurz" });
      if (f.art === "kind") Object.assign(eigen, { leucht: undefined, frau: w ? 1 : 0, frisur: w ? "zopf" : "kurz", gross: 0.74 });
      AV.person = o => alt({ ...o, ...eigen });
      const p = { kind: L.kindergarten, joggerin: L.rennen, rollator: L.rollator, rollstuhl: L.rollstuhl, kinderwagen: L.kinderwagen }[
        f.art
      ];
      const r = (p || (w ? L.kopftuch : L.geschaeft))();
      AV.person = alt;
      return r;
    },
    AUGE = { kind: 1.13, rollstuhl: 1.27, rollator: 1.5 },
    LE = K.L.map((f, i) => {
      const p = figur(f, i),
        g = new T.Group();
      /* Kinderwagen und Rollator stehen vor der Person: Mitte des Ganzen = Mitte der Felder */
      const vor = { kinderwagen: -0.5, rollator: -0.22 }[f.art] || 0;
      p.g.position.x = vor;
      g.add(p.g);
      O.dazu(g);
      return { p, g, f, vor, auge: AUGE[f.art] || 1.58, weg: 0, alt: null, y: HOCH };
    });

  /* ================= Fahrzeuge ================= */
  const FZ = {
      velo: o => AV.velo(o),
      töff: o => AV.motorrad(o),
      kleinbus: o => AV.kleinbus(o),
      neunplätzer: o => AV.neunplaetzer(o),
      lastwagen: o => AV.lastwagen({ ...o, typ: "plane" }),
      bus: o => AV.bus({ ...o, oben: o.farbe }),
      gelenkbus: o => AV.gelenkbus(o),
      polizei: o => AV.polizei(o),
      ambulanz: o => AV.ambulanz(o),
      feuerwehr: o => AV.feuerwehr(o),
      pizza: o => AV.pizza(o)
    },
    wagen = (v, farbe, o = {}) => {
      const f = (FZ[v.key] || (x => AV.auto({ ...x, leute: 1 })))({
          farbe,
          linie: v.line && String(v.line.name || v.line),
          ziel: v.to,
          ...o
        }),
        g = new T.Group(),
        s = (v.L * F) / f.laenge;
      f.g.scale.setScalar(s);
      g.add(f.g);
      return { v, f, g, s, werk: f.glieder ? null : AV.fahrwerk(f), alt: null, tempo: 0, weg: 0 };
    },
    dazu = c => {
      O.dazu(c.g);
      c.g.visible = false;
      return c;
    },
    /* alle Fahrzeuge fahren von selbst (grauer Verkehr) */
    GRAU = "#b9bec4",
    GR = (W.traffic || []).map(v => dazu(wagen(v, GRAU))),
    /* Verkehrsdienst auf der Strasse */
    PO = AV.leute.polizei(),
    fahre = (c, k, dt, t) => {
      c.g.visible = !!k;
      if (!k) {
        c.alt = null;
        return;
      }
      const p = k.teile[0],
        e = k.teile[k.teile.length - 1],
        [x, z] = P.ort((p.cx + e.cx) / 2, (p.cy + e.cy) / 2),
        zit = k.hup ? Math.sin(t * 60) * 0.05 : 0;
      let m = 0;
      if (c.alt) m = (x - c.alt[0]) * Math.cos(p.ang) + (z - c.alt[1]) * Math.sin(p.ang);
      if (Math.abs(m) > 3) m = 0;
      c.weg += m;
      if (dt > 0) c.tempo += (m / dt - c.tempo) * Math.min(1, dt * 12);
      if (c.f.glieder && k.teile.length > 1) {
        c.g.position.set(0, Y0, 0);
        const n = k.teile.length;
        c.f.glieder.forEach(gl => {
          const u = 0.5 - (gl.userData.x0 ?? (gl.userData.x0 = gl.position.x)) / c.f.laenge,
            j = klemm(Math.floor(u * n), 0, n - 1),
            a = k.teile[j],
            [X, Z] = P.ort(a.cx, a.cy),
            o = ((j + 0.5) / n - u) * c.v.L * F;
          gl.position.set((X + Math.cos(a.ang) * o + zit) / c.s, 0, (Z + Math.sin(a.ang) * o) / c.s);
          gl.rotation.y = -a.ang;
        });
      } else {
        c.g.position.set(x + zit, Y0, z);
        c.g.rotation.y = -p.ang;
        if (c.werk && dt > 0) {
          let d = c.wa === undefined ? 0 : p.ang - c.wa;
          d -= Math.round(d / (2 * PI)) * 2 * PI;
          const lenk =
            Math.abs(m) < 1e-4
              ? 0
              : klemm(Math.atan(Math.tan(klemm(Math.atan2(d, Math.abs(m)), -1.2, 1.2)) * (c.werk.rad || 2) * c.s), -0.6, 0.6);
          c.f.g.rotation.z = c.werk.tick(dt, c.tempo, m < 0 ? -lenk : lenk, c.s);
        }
        c.wa = p.ang;
      }
      c.alt = [x, z];
      c.f.tick(c.weg / c.s);
    };

  /* ================= Zeichen am Boden: Wege, Ziele, Absichten ================= */
  const dyn = new T.Group(),
    ruhig = g => {
      g.traverse(o => {
        if (o.isMesh) {
          o.castShadow = o.receiveShadow = false;
          o.userData.bewegt = 1;
        }
      });
      return g;
    },
    weg = g => {
      if (!g) return;
      g.removeFromParent();
      g.traverse(o => o.geometry && o.geometry.dispose());
    },
    rahmen = (c, farbe, x, z, u, v, hl, hb, y, d = 0.09) => {
      [1, -1].forEach(s => {
        recht(c, "licht", farbe, x - v * hb * s, z + u * hb * s, u, v, hl + d / 2, d / 2, y);
        recht(c, "licht", farbe, x + u * hl * s, z + v * hl * s, u, v, d / 2, hb + d / 2, y);
      });
    };
  O.dazu(dyn);
  O.dazu(PO.g);
  PO.g.visible = false;
  const ring = [];
  K.L.forEach((f, i) => {
    /* Ring um die gesteuerte Person */
    const c = new Bau(1),
      r = f.breit * 0.5 + 0.28;
    c.gitter(
      "licht",
      D.farbe(i),
      [r, r + 0.13]
        .map(q2 => Array.from({ length: 41 }, (_, k) => [Math.cos((-k / 40) * PI * 2) * q2, 0, Math.sin((-k / 40) * PI * 2) * q2]))
        .reverse()
    );
    const g = ruhig(c.fertig(false));
    g.visible = false;
    O.dazu(g);
    ring.push(g);
  });
  let zeichen = null,
    zKey = "";
  const hoehe = (x, y) => (P.trottoir(...P.ort(x, y)) < 0.1 ? HOCH : Y0),
    bodenzeichen = () => {
      const z = D.zeichen();
      if (z.key === zKey) return;
      zKey = z.key;
      weg(zeichen);
      const c = new Bau(1);
      z.wege.forEach(w => {
        w.p.forEach((p, k) => {
          const y = hoehe(...p) + 0.03;
          if (k) {
            const a = w.p[k - 1];
            for (let n = 1; n <= 3; n++) {
              const [x, zz] = P.ort(misch(a[0], p[0], n / 3), misch(a[1], p[1], n / 3));
              c.zyl("licht", w.farbe, [x, y, zz], [x, y + 0.02, zz], 0.085, 0.085, 9);
            }
          }
        });
        const e = w.p[w.p.length - 1],
          [x, zz] = P.ort(...e),
          h = w.breit * 5 * F - 0.09;
        if (w.p.length > 1) rahmen(c, w.farbe, x, zz, 1, 0, h, h, hoehe(...e) + 0.035, 0.12);
      });
      z.ziele.forEach(w => {
        const [x, zz] = P.ort(...w.p),
          h = w.breit * 5 * F - 0.06,
          y = hoehe(...w.p) + 0.02;
        recht(c, "licht", w.hell, x, zz, 1, 0, h, h, y);
        rahmen(c, w.farbe, x, zz, 1, 0, h, h, y + 0.006, 0.1);
        c.zyl("holz", "#8a6a45", [x, HOCH, zz], [x, 2.5, zz], 0.04, 0.03, 7);
        c.kugel("metall", "#f0c63a", x, 2.52, zz, 0.07, 0.07, 0.07, 8);
        c.gitter(
          "matt",
          w.farbe,
          Array.from({ length: 6 }, (_, k) =>
            [0, 1].map(e => [x + k * 0.22, 2.45 - e * (0.75 - k * 0.04) - k * 0.02, zz + Math.sin(k) * 0.06])
          )
        );
      });
      zeichen = ruhig(c.fertig(false));
      dyn.add(zeichen);
    };

  /* ================= Jedes Bild ================= */
  const drehe = (a, soll, dt) => {
    let d = soll - a;
    d -= Math.round(d / (2 * PI)) * 2 * PI;
    return a + klemm(d, -16 * dt, 16 * dt);
  };
  O.leute = LE;
  O.autos = GR;
  O.stelle = (dt, t) => {
    const now = performance.now();
    D.leute(now).forEach((p, i) => {
      const c = LE[i];
      c.g.visible = !p.weg;
      c.da = !p.weg;
      ring[i].visible = false;
      if (p.weg) {
        c.alt = null;
        return;
      }
      const [x, z] = P.ort(p.x, p.y);
      if (c.alt) {
        const l = hyp(x - c.alt[0], z - c.alt[1]);
        if (l < 3) c.weg += l;
      }
      c.alt = [x, z];
      const boden = P.trottoir(x, z) < 0.12 ? HOCH : Y0;
      c.y += (boden - c.y) * (dt ? Math.min(1, dt * 14) : 1);
      c.w = c.w === undefined || !dt ? p.w : drehe(c.w, p.w, dt);
      c.x = x;
      c.z = z;
      c.g.position.set(x, c.y, z);
      c.g.rotation.y = -c.w;
      c.p.tick(c.weg);
      if (p.ring) {
        const [X, Z] = P.ort(...p.ring);
        ring[i].visible = true;
        ring[i].position.set(X, hoehe(...p.ring) + 0.045, Z);
      }
    });
    const fz = D.fahrzeuge(now);
    GR.forEach((c, i) => fahre(c, fz.graue[i], dt, t));
    const po = D.dienst();
    PO.g.visible = !!po;
    if (po) {
      const [x, z] = P.ort(...po.p);
      PO.g.position.set(x, Y0, z);
      PO.g.rotation.y = -po.w;
      PO.tick(t);
    }
    bodenzeichen();
  };
  /* Häuser, die in der Übersicht jemanden verdecken, ducken sich. Bäume, Laternen und alles andere Hohe bekommt dort ein Guckloch (stift.js) */
  O.ducke = (cam, dt, an) => {
    const q2 = [];
    AV.guckt(an ? LE.filter(c => c.da).map(c => ({ x: c.x, y: c.y + 0.8, z: c.z, r: 1.7 })) : []);
    if (an) LE.forEach(c => c.da && q2.push([c.x, c.z]));
    HA.forEach(h => {
      const C = Math.cos(h.ry),
        Q = Math.sin(h.ry),
        lok = (x, z) => [(x - h.x) * C - (z - h.z) * Q, (x - h.x) * Q + (z - h.z) * C],
        [kx, kz] = lok(cam.position.x, cam.position.z),
        zu = q2.some(([x, z]) => {
          const [a, e] = lok(x, z);
          /* Sehstrahl bis zur Höhe des Dachs gegen den Grundriss */
          const bis = Math.min(1, h.hoch / Math.max(0.1, cam.position.y)),
            bx = a + (kx - a) * bis,
            bz = e + (kz - e) * bis;
          let u0 = 0,
            u1 = 1;
          for (const [p, r, g] of [
            [a, bx - a, h.l / 2 + 0.7],
            [e, bz - e, h.t / 2 + 0.7]
          ]) {
            if (Math.abs(r) < 1e-6) {
              if (Math.abs(p) > g) return false;
              continue;
            }
            const m = (-g - p) / r,
              n = (g - p) / r;
            u0 = Math.max(u0, Math.min(m, n));
            u1 = Math.min(u1, Math.max(m, n));
          }
          return u0 < u1;
        });
      h.u += klemm((zu ? 0.07 : 1) - h.u, -dt * 4, dt * 2.5);
      h.g.scale.y = weich(0, 1, h.u) * 0.94 + 0.06;
    });
  };
  /* Sitzplatz im Fahrzeug: Beim Einsteigen entsteht das genau gezeichnete Innere.
     Kleinbus wie in der Strassenwelt (strassenSitz in einbau.js): der Bus-Führerstand, vorne bündig */
  O.sitz = i => {
    const c = GR[i];
    if (!c || !c.g.visible) return null;
    if (c.ich === undefined) {
      c.ich = null;
      /* das Innere gibt es nur in der genauesten Stufe, auch auf dem Handy (wie genau() in einbau.js) */
      const ohne = AV.ohneNah;
      AV.ohneNah = false;
      const art = c.v.key in FZ ? c.v.key : "auto";
      if (["auto", "bus", "kleinbus", "velo", "töff"].includes(art)) {
        const n = wagen(art === "kleinbus" ? { ...c.v, key: "bus" } : c.v, GRAU, { ich: 1 });
        if (n.f.augen) {
          c.ich = n;
          if (art === "kleinbus") n.f.g.position.x = ((c.f.laenge - n.f.laenge) / 2) * c.s;
          n.f.g.visible = false;
          if (n.f.tausch) n.f.tausch(true);
          c.g.add(n.f.g);
        }
      }
      AV.ohneNah = ohne;
    }
    return c;
  };
  /* Navi im Cockpit: Strassen der Karte und der Weg des Fahrzeugs, in dem man mitfährt */
  AV.navi.baender = P.streifen
    .map(b => ({ art: "strasse", p: b.p }))
    .concat(P.kreise.filter(k => k.r > 3).map(k => ({ art: "strasse", p: Array.from({ length: 25 }, (_, i) => [k.x + Math.cos((i * PI) / 12) * k.r * 0.75, k.z + Math.sin((i * PI) / 12) * k.r * 0.75, k.r * 0.25, k.r * 0.25]) })));
  O.navi = i => {
    const c = GR[i],
      l = c.v.route.S.map(q => P.ort(q.x, q.y)),
      n = l.reduce((b, q, j) => (Math.hypot(q[0] - c.g.position.x, q[1] - c.g.position.z) < Math.hypot(l[b][0] - c.g.position.x, l[b][1] - c.g.position.z) ? j : b), 0);
    return { weg: l.slice(n + 1) };
  };
  const mitteX = (P.x0 + P.x1) / 2;
  O.sicht = { x: mitteX, z: (P.z0 + P.z1) / 2, d: Math.max(P.x1 - P.x0, (P.z1 - P.z0) * 1.5) };
  return O;
}
