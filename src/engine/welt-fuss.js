/* Leute zu Fuss in der Kachel- und der Wabenwelt (ab 25.12.2026). Regeln ohne Bedienung und Zeichnung.
   Felder von 1 cm: in der Kachelwelt ein Quadratraster (4 Richtungen), in der Wabenwelt kleine Sechsecke (6 Richtungen).
   Trottoirs entstehen von selbst neben allen Strassen, immer drei Felder breit. Dazu Zeilen im Leveltext:
     trottoir: alle
     ohne: x y Seite                  kein Trottoir auf dieser Seite der Strasse
     zebra: x y Seite                 Zebrastreifen über diesen Arm (bei der Kreuzung); «M» = in der Mitte der Kachel
     nische: x y Seite [versatz]      Platz zum Ausweichen hinter dem Trottoir (Hauseingang)
     hindernis: x y Seite [versatz] [art] [breit]   verstellt 1 oder 2 der drei Felder
     zufuss: Rollstuhl | Herr Ott | Kirche → Post → Turnhalle | 7:42 | Text
   Eine Runde = TAKTE; jede Person hat pro Runde eine Zahl Schritte. Plan = Schritte dieser Runde: Richtung (K.RICHT) oder WARTEN.
   Zebrastreifen (ab 30.12.2026): Ein Schritt vom Trottoir auf den Streifen führt in derselben Runde ganz hinüber. Das kostet so viele Schritte,
   wie der Streifen Felder hat, höchstens aber alle der Runde: Langsame bekommen genug. Reichen die Schritte nicht mehr, wartet man am Rand.
   Fahrzeuge fahren in dieser Welt alle vom System aus (vomSystem): «fahrzeug:» wird zu grauem Verkehr.
   Alle gehen gleichzeitig. Zustand F = [{ x, y, h, an }]; h = Nummer des nächsten Halts, an = Ankunft (Uhrzeit in Minuten) oder null */
export const FELD = 10,
  TAKTE = 120,
  WARTEN = 9;
const RICHT4 = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1]
  ],
  /* Waben: rechts, links, rechts unten, links oben, rechts oben, links unten (axial) */
  RICHT6 = RICHT4.concat([
    [1, -1],
    [-1, 1]
  ]),
  H3 = Math.sqrt(3) / 2;
export const ART = {
  kind: { art: "kind", n: "Kind", breit: 1, schritte: 6 },
  person: { art: "person", n: "Person", breit: 1, schritte: 5 },
  joggerin: { art: "joggerin", n: "Joggerin", breit: 1, schritte: 8 },
  rollator: { art: "rollator", n: "Rollator", breit: 1, schritte: 4 },
  rollstuhl: { art: "rollstuhl", n: "Rollstuhl", breit: 2, schritte: 5 },
  kinderwagen: { art: "kinderwagen", n: "Kinderwagen", breit: 2, schritte: 5 }
};
export const HINDERNIS = ["baustelle", "abfall", "velo", "tisch"];
export const ZEILEN = ["trottoir", "ohne", "zebra", "nische", "hindernis", "zufuss"];
const leer = () => ({ ohne: [], zebra: [], nische: [], hindernis: [], leute: [] });
/* Eine Zeile lesen. Liefert eine Fehlermeldung oder null */
export function lies(W, key, val, zeit) {
  const Q = (W.fuss = W.fuss || leer());
  if (key === "trottoir") return null;
  if (key !== "zufuss") {
    const p = val.split(/\s+/),
      o = { x: +p[0], y: +p[1], d: (p[2] || "").toUpperCase(), v: 0 };
    if (!(o.x >= 0 && o.y >= 0) || !/^(N|E|S|W|O|NO|NW|SO|SW|M)$/.test(o.d) || (o.d === "M" && key !== "zebra"))
      return `${key}: x y Seite${key === "zebra" ? " (oder M für die Mitte)" : ""}`;
    p.slice(3).forEach(a => {
      if (HINDERNIS.includes(a.toLowerCase())) o.art = a.toLowerCase();
      else if (a === "breit") o.breit = 2;
      else if (isFinite(+a)) o.v = Math.max(-7, Math.min(7, +a));
    });
    Q[key].push(o);
    return null;
  }
  const q = val.split("|").map(s => s.trim()),
    a = ART[(q[0] || "").toLowerCase()],
    weg = (q[2] || "")
      .split(/→|->/)
      .map(s => s.trim())
      .filter(Boolean);
  if (!a)
    return `zufuss: «${q[0]}» gibt es nicht. Möglich: ${Object.values(ART)
      .map(o => o.n)
      .join(", ")}`;
  if (weg.length < 2) return "zufuss: Rollstuhl | Herr Ott | Kirche → Turnhalle | 7:42";
  Q.leute.push({ ...a, name: q[1] || a.n, weg, bis: q[3] ? zeit(q[3]) : null, text: q[4] || "" });
  return null;
}
/* Fahrzeuge steuert in dieser Welt niemand: Jedes «fahrzeug:» fährt seinen Weg als grauer Verkehr, alle 9 Minuten wieder */
const GRAU = ["velo", "töff", "auto", "lastwagen", "bus", "neunplätzer", "kleinbus"],
  TAKT_FZ = 9;
export function vomSystem(W) {
  if (!W.fuss) return;
  /* so viele fahren höchstens gleichzeitig: Es bleiben grosse Lücken */
  W.maxGrau = { leicht: 3, mittel: 3, schwer: 4 }[W.stufe] || 3;
  W.trafficRaw.push(
    ...W.vehicles.map((v, i) => ({
      key: GRAU.includes(v.key) ? v.key : "auto",
      nr: null,
      pts: v.via.length > 1 ? v.via : [v.from, v.to],
      halt: 0,
      from: Math.max(v.ab || 0, W.start + (i % 3) * 2),
      every: TAKT_FZ,
      until: W.start + 45,
      line: i,
      raw: ""
    }))
  );
  W.vehicles = [];
}
/* E = Motor der Kachel- oder Wabenwelt. Liefert das Gehnetz K (K.fehler: Orte, die nicht zu Fuss erreichbar sind) */
export function vorbereiten(W, E) {
  const Q = W.fuss,
    hex = !!E.EDGES,
    T = E.TILE,
    dirs = hex ? E.EDGES : ["N", "E", "S", "W"],
    U = Object.fromEntries(dirs.map(d => [d, hex ? E.UV[d] : E.DIR[d]])),
    mitteVon = t => (hex ? E.center(t) : [(t.x + 0.5) * T, (t.y + 0.5) * T]),
    LO = hex ? 3 : 4,
    BAND = hex ? 26 : 30,
    winkel = d => Math.atan2(U[d][1], U[d][0]),
    lueckeWeite = (a, b) => (b - a + 4 * Math.PI - 1e-9) % (2 * Math.PI);
  /* ---------- Strassen als einfache Formen ---------- */
  const strassen = Object.values(W.tiles)
    .filter(t => t.type === "strasse")
    .map(t => {
      const c = mitteVon(t),
        hw = d => E.widthAt(t, E.OPP[d], d, 1).hl,
        gerade = t.arms.length === 2 && E.OPP[t.arms[0]] === t.arms[1],
        kurve = t.arms.length === 2 && !gerade,
        o = {
          t,
          c,
          gerade,
          kurve,
          arme: t.arms.map(d => ({ d, u: U[d], h: t.kreisel ? E.STREETS[E.armKind(t, d)].w / 2 : hw(d), w: winkel(d) }))
        };
      if (kurve) {
        if (hex) {
          const a = E.arcOf(t, t.arms[0], t.arms[1]);
          o.bogen = { x: a.C[0], y: a.C[1], R: a.R };
        } else
          o.bogen = {
            x: c[0] + (U[t.arms[0]][0] + U[t.arms[1]][0]) * (T / 2),
            y: c[1] + (U[t.arms[0]][1] + U[t.arms[1]][1]) * (T / 2),
            R: T / 2
          };
      }
      if (t.kreisel) o.kreis = 64;
      if (t.arms.length === 1) o.kreis = 38 + o.arme[0].h;
      o.hmax = Math.max(...o.arme.map(a => a.h));
      const sortiert = o.arme.slice().sort((a, b) => a.w - b.w);
      /* Seite der Strasse = Lücke zwischen zwei Armen, in der ein Winkel liegt */
      o.luecke = w =>
        sortiert.findIndex(
          (a, k) => lueckeWeite(a.w, w) < lueckeWeite(a.w, sortiert[(k + 1) % sortiert.length].w + 1e-6) || sortiert.length === 1
        );
      o.zu = new Set();
      if (t.bay && gerade) {
        const [e, x] = t.arms,
          q = E.widthAt(t, e, x, 0.5),
          s = q.hr > q.hl ? 1 : -1;
        o.zu.add(o.luecke(Math.atan2(U[x][0] * s, -U[x][1] * s)));
      }
      return o;
    });
  const auf = new Map(strassen.map(o => [o.t.x + "," + o.t.y, o])),
    fehler = [];
  Q.ohne.forEach(z => {
    const o = auf.get(z.x + "," + z.y);
    if (o && U[z.d]) o.zu.add(o.luecke(winkel(z.d)));
  });
  /* ---------- Zebrastreifen, Nischen, Hindernisse in mm ---------- */
  const seite = (o, d) => {
    /* Normale der Strasse auf der Seite d und die Achse dazu */
    const a = o.arme.reduce(
        (m, b) => (Math.abs(b.u[0] * U[d][0] + b.u[1] * U[d][1]) > Math.abs(m.u[0] * U[d][0] + m.u[1] * U[d][1]) ? b : m),
        o.arme[0]
      ),
      quer = o.gerade || o.arme.length > 2 ? o.arme.find(b => o.arme.some(c => c.d === E.OPP[b.d]) && b.d !== d) || a : a,
      u = quer.u[0] < -0.01 || (Math.abs(quer.u[0]) < 0.01 && quer.u[1] < 0) ? [-quer.u[0], -quer.u[1]] : quer.u,
      s = -u[1] * U[d][0] + u[0] * U[d][1] >= 0 ? 1 : -1;
    return { u, n: [-u[1] * s, u[0] * s], h: quer.h };
  };
  const zebra = [];
  Q.zebra.forEach(z => {
    const o = auf.get(z.x + "," + z.y),
      a = o && (z.d === "M" ? o.arme[0] : o.arme.find(b => b.d === z.d));
    if (!a) return fehler.push(`Zebrastreifen ${z.x} ${z.y} ${z.d}: dort ist kein Strassenarm`);
    let c = 0;
    if (z.d !== "M") {
      const andere = o.arme.filter(b => b !== a && b.d !== E.OPP[a.d]);
      if (o.kreis && o.t.kreisel) c = 80;
      else if (!andere.length) c = 40;
      else if (hex) c = Math.min(60, Math.max(...andere.map(b => b.h)) / H3 + 22);
      else c = Math.min(60, Math.floor((Math.max(...andere.map(b => b.h)) + 4) / 10 + 1) * 10 + 10);
    }
    zebra.push({ ...z, m: [o.c[0] + a.u[0] * c, o.c[1] + a.u[1] * c], u: a.u, n: [-a.u[1], a.u[0]], h: a.h, l: hex ? 18 : 15 });
  });
  const amRand = z => {
    const o = auf.get(z.x + "," + z.y);
    if (!o || !U[z.d]) {
      fehler.push(`${z.x} ${z.y} ${z.d}: dort ist keine Strasse`);
      return null;
    }
    const s = seite(o, z.d);
    return { ...z, ...s, m: [o.c[0] + s.u[0] * z.v * 10, o.c[1] + s.u[1] * z.v * 10] };
  };
  const nische = Q.nische.map(amRand).filter(Boolean),
    hindernis = Q.hindernis.map(amRand).filter(Boolean),
    lokal = (z, p) => {
      const dx = p[0] - z.m[0],
        dy = p[1] - z.m[1];
      return [dx * z.u[0] + dy * z.u[1], dx * z.n[0] + dy * z.n[1]];
    };
  /* ---------- Felder ---------- */
  const mm = hex ? (x, y) => [FELD * (x + y / 2), FELD * H3 * y] : (x, y) => [FELD * (x + 0.5), FELD * (y + 0.5)];
  const art = new Map() /* "x,y" → -1 Trottoir, -3 Nische, ab 0 Nummer des Zebrastreifens */,
    kachel = new Map();
  const pruefe = p => {
    let nah = null,
      best = 1e9,
      strasse = false;
    for (const o of strassen) {
      const dx = p[0] - o.c[0],
        dy = p[1] - o.c[1];
      if (dx * dx + dy * dy > 26000) continue;
      const r = Math.hypot(dx, dy);
      if (o.kreis) {
        if (r < o.kreis + LO) strasse = true;
        if (r - o.kreis < best) ((best = r - o.kreis), (nah = o));
      }
      if (o.bogen) {
        const drin = o.arme.every(a => dx * a.u[0] + dy * a.u[1] <= T / 2 + 1),
          q = Math.abs(Math.hypot(p[0] - o.bogen.x, p[1] - o.bogen.y) - o.bogen.R) - o.hmax;
        if (drin && q < best && Math.hypot(p[0] - o.bogen.x, p[1] - o.bogen.y) < o.bogen.R + o.hmax + 40 && r < T * 0.72)
          ((best = q), (nah = o));
        if (drin && q < LO && r < T * 0.72) strasse = true;
        /* innen die ganze Ecke */
        if (!hex && drin && Math.hypot(p[0] - o.bogen.x, p[1] - o.bogen.y) < o.bogen.R - o.hmax && best > LO) ((best = LO + 1), (nah = o));
      }
      for (const a of o.arme) {
        const l = dx * a.u[0] + dy * a.u[1],
          q = Math.abs(-dx * a.u[1] + dy * a.u[0]) - a.h,
          von = o.kurve ? -(a.h + LO + BAND) * (hex ? 0.55 : 1) : 0;
        if (l > T / 2 + 0.1 || l < von) continue;
        if (!o.kurve && q < LO) strasse = true;
        if (q < best && (!o.kurve || q >= LO)) ((best = q), (nah = o));
      }
    }
    return { nah, best, strasse };
  };
  const setze = (x, y) => {
    const p = mm(x, y);
    if (!hex && (x < 0 || y < 0 || x >= W.cols * 15 || y >= W.rows * 15)) return;
    const { nah, best, strasse } = pruefe(p);
    if (!nah) return;
    let a = null;
    if (strasse) {
      const k = zebra.findIndex(z => {
        const [l, q] = lokal(z, p);
        return Math.abs(l) < z.l && Math.abs(q) < z.h + LO;
      });
      if (k >= 0) a = k;
    } else if (best >= LO && best < LO + BAND) {
      const w = Math.atan2(p[1] - nah.c[1], p[0] - nah.c[0]);
      if (!nah.zu.has(nah.luecke(w))) a = -1;
    }
    if (
      a == null &&
      !strasse &&
      nische.some(z => {
        const [l, q] = lokal(z, p);
        return q > z.h + LO + BAND - 0.5 && q < z.h + LO + BAND + (hex ? 17 : 20) && l > (hex ? -14 : -5) && l < (hex ? 16 : 15);
      })
    )
      a = -3;
    if (
      a === -1 &&
      hindernis.some(z => {
        const [l, q] = lokal(z, p);
        return q > z.h + LO + (BAND / 3) * (z.breit === 2 ? 1 : 2) - 1 && q < z.h + LO + BAND && Math.abs(l) < 15;
      })
    )
      a = null;
    if (a != null) {
      art.set(x + "," + y, a);
      kachel.set(x + "," + y, nah.t);
    }
  };
  if (hex) {
    let x0 = 1e9,
      x1 = -1e9,
      y0 = 1e9,
      y1 = -1e9;
    strassen.forEach(o => {
      x0 = Math.min(x0, o.c[0]);
      x1 = Math.max(x1, o.c[0]);
      y0 = Math.min(y0, o.c[1]);
      y1 = Math.max(y1, o.c[1]);
    });
    for (let y = Math.floor((y0 - 110) / (FELD * H3)); y <= (y1 + 110) / (FELD * H3); y++)
      for (let x = Math.floor((x0 - 110) / FELD - y / 2); x <= (x1 + 110) / FELD - y / 2; x++) setze(x, y);
  } else for (let y = 0; y < W.rows * 15; y++) for (let x = 0; x < W.cols * 15; x++) setze(x, y);
  const RICHT = hex ? RICHT6 : RICHT4;
  /* einzelne Felder ohne Anschluss weglassen */
  [...art.keys()].forEach(k => {
    const [x, y] = k.split(",").map(Number);
    if (RICHT.filter(([a, b]) => art.has(x + a + "," + (y + b))).length < 2) art.delete(k);
  });
  /* ---------- Personen ---------- */
  const FORM = hex
      ? [
          [0, 0],
          [1, 0],
          [0, 1]
        ]
      : [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1]
        ],
    felderVon = (b, x, y) => (b === 1 ? [[x, y]] : FORM.map(([a, c]) => [x + a, y + c])),
    passtB = (b, x, y) => felderVon(b, x, y).every(([a, c]) => art.has(a + "," + c)),
    mitteB = (b, x, y) => {
      const f = felderVon(b, x, y).map(([a, c]) => mm(a, c));
      return [f.reduce((s, p) => s + p[0], 0) / f.length, f.reduce((s, p) => s + p[1], 0) / f.length];
    },
    alle = [...art.keys()].map(k => k.split(",").map(Number));
  /* Feld vor einem Ort: mitten auf dem Trottoir auf seiner Seite */
  const vorOrt = (name, b, besetzt) => {
    const p = W.places[name],
      o = p && auf.get(p.x + "," + p.y);
    if (!o) return null;
    const d = U[p.side] ? p.side : dirs.find(q => !o.t.arms.includes(q)),
      s = seite(o, d),
      along = o.kurve ? 0 : U[d][0] * s.u[0] + U[d][1] * s.u[1],
      z = [o.c[0] + s.n[0] * (s.h + LO + BAND / 2) + s.u[0] * along * 40, o.c[1] + s.n[1] * (s.h + LO + BAND / 2) + s.u[1] * along * 40];
    let best = null,
      bd = 60;
    alle.forEach(([x, y]) => {
      if (art.get(x + "," + y) !== -1 || !passtB(b, x, y)) return;
      const m = mitteB(b, x, y),
        q = Math.hypot(m[0] - z[0], m[1] - z[1]);
      if (q < bd && !(besetzt && felderVon(b, x, y).some(([a, c]) => besetzt.has(a + "," + c)))) ((bd = q), (best = [x, y]));
    });
    return best;
  };
  const besetzt = new Set(),
    L = Q.leute.map(f => {
      const start = vorOrt(f.weg[0], f.breit, besetzt),
        halte = f.weg.slice(1).map(n => vorOrt(n, f.breit));
      f.weg.forEach((n, k) => (k ? halte[k - 1] : start) || fehler.push(`${f.name}: Bei «${n}» ist kein Trottoir`));
      if (start) felderVon(f.breit, ...start).forEach(([a, c]) => besetzt.add(a + "," + c));
      return { ...f, start: start || [0, 0], halte: halte.map(h => h || [0, 0]), ort: f.weg[f.weg.length - 1], orte: f.weg.slice(1) };
    });
  const K = {
    W,
    L,
    hex,
    n: L.length,
    RICHT,
    art,
    mm,
    zebra,
    nische,
    hindernis,
    LO,
    BAND,
    fehler,
    felder: (i, x, y) => felderVon(L[i].breit, x, y),
    passt: (i, x, y) => passtB(L[i].breit, x, y),
    mitte: (i, x, y) => mitteB(L[i].breit, x, y),
    lokal: (k, p) => lokal(zebra[k], p),
    /* Nummern der Zebrastreifen unter der Person */
    zebras: (i, x, y) => [...new Set(felderVon(L[i].breit, x, y).map(([a, c]) => art.get(a + "," + c)))].filter(k => k >= 0)
  };
  W.zebraZonen = zebra.map((_, k) => zebraZone(K, k).zone);
  if (!fehler.length)
    L.forEach((f, i) => {
      let a = f.start;
      f.halte.forEach((z, k) => {
        if (!abstand(K, i, z).has(a + "")) fehler.push(`${f.name}: Von «${f.weg[k]}» nach «${f.weg[k + 1]}» gibt es keinen Weg zu Fuss`);
        a = z;
      });
    });
  return K;
}
/* Über den Zebrastreifen k, erster Schritt in Richtung r. Liefert die möglichen Wege, der geradeste zuerst: [{ x, y, felder: [[x, y], …] }] */
function hinueber(K, i, x, y, r, k) {
  const m = (K.merk = K.merk || new Map()),
    key = [K.L[i].breit, x, y, r].join();
  if (m.has(key)) return m.get(key);
  const [l0, q0] = K.lokal(k, K.mitte(i, x, y)),
    dirs = [K.RICHT[r], ...K.RICHT.filter((_, j) => j !== r)],
    a = [x + K.RICHT[r][0], y + K.RICHT[r][1]],
    von = new Map([[a + "", null]]),
    Q = [a],
    ziele = [];
  for (let n = 0; n < Q.length; n++) {
    const [u, v] = Q[n];
    for (const [dx, dy] of dirs) {
      const b = [u + dx, v + dy];
      if (von.has(b + "") || (b[0] === x && b[1] === y) || !K.passt(i, ...b)) continue;
      const [l, q] = K.lokal(k, K.mitte(i, ...b)),
        frei = !K.zebras(i, ...b).length;
      if (frei && q * q0 > 0) continue;
      von.set(b + "", [u, v]);
      if (!frei) {
        Q.push(b);
        continue;
      }
      const felder = [b];
      for (let w = [u, v]; w; w = von.get(w + "")) felder.unshift(w);
      ziele.push({ x: b[0], y: b[1], felder, ab: Math.abs(l - l0) });
    }
  }
  ziele.sort((p, q) => p.felder.length - q.felder.length || p.ab - q.ab);
  const kurz = ziele.length ? ziele[0].felder.length : 0,
    gut = ziele.filter(z => z.felder.length <= kurz + 1);
  m.set(key, gut);
  return gut;
}
/* Ein Schritt in Richtung r: null = geht nicht, sonst { kosten, k, wege: [{ x, y, felder }] } (k = Zebrastreifen oder -1) */
export function schritt(K, i, x, y, r) {
  const a = x + K.RICHT[r][0],
    b = y + K.RICHT[r][1];
  if (!K.passt(i, a, b)) return null;
  const z = K.zebras(i, a, b);
  if (!z.length || K.zebras(i, x, y).length) return { kosten: 1, k: -1, wege: [{ x: a, y: b, felder: [[a, b]] }] };
  const wege = hinueber(K, i, x, y, r, z[0]);
  return wege.length ? { kosten: Math.min(K.L[i].schritte, wege[0].felder.length), k: z[0], wege } : null;
}
/* Entfernung (in Schritten) von allen Feldern zu einem Ziel */
export function abstand(K, i, z) {
  const rueck = new Map(),
    d = new Map([[z + "", 0]]),
    eimer = [[z + ""]];
  K.art.forEach((_, s) => {
    const [x, y] = s.split(",").map(Number);
    if (!K.passt(i, x, y)) return;
    K.RICHT.forEach((_, r) => {
      const q = schritt(K, i, x, y, r);
      if (q)
        q.wege.forEach(w => {
          const t = w.x + "," + w.y;
          (rueck.get(t) || rueck.set(t, []).get(t)).push([s, q.kosten]);
        });
    });
  });
  for (let n = 0; n < eimer.length; n++)
    (eimer[n] || []).forEach(s => {
      if (d.get(s) !== n) return;
      (rueck.get(s) || []).forEach(([v, c]) => {
        if (d.has(v) && d.get(v) <= n + c) return;
        d.set(v, n + c);
        (eimer[n + c] = eimer[n + c] || []).push(v);
      });
    });
  return d;
}
export const neu = K => K.L.map(f => ({ x: f.start[0], y: f.start[1], h: 0, an: null, w: [] }));
export const fertig = F => F.every(f => f.an != null);
const beruehrt = (K, i, a, j, b) => {
  const B = K.felder(j, b.x, b.y);
  return K.felder(i, a.x, a.y).some(([x, y]) => B.some(([u, v]) => u === x && v === y));
};
/* Zebrastreifen als Sperrfläche für die Fahrzeuge (mm), mehr = auf beiden Seiten länger */
export function zebraZone(K, k, mehr = 0) {
  const z = K.zebra[k],
    L = z.l + mehr,
    P = (l, q) => [z.m[0] + z.u[0] * l + z.n[0] * q, z.m[1] + z.u[1] * l + z.n[1] * q];
  return {
    art: "zebra",
    dyn: 1,
    zebra: k,
    x: z.x,
    y: z.y,
    zone: { cx: z.m[0], cy: z.m[1], ax: z.u[0], ay: z.u[1], poly: [P(-L, -z.h), P(L, -z.h), P(L, z.h), P(-L, z.h)] }
  };
}
/* Zebrastreifen, vor denen der graue Verkehr in dieser Runde hält: Es geht jemand darauf, oder es wartet jemand daneben (F[i].w).
   Geht die Person trotzdem nicht hinüber, fahren die grauen Autos in der nächsten Runde wieder, sonst käme niemand mehr weiter. */
export const wartend = (K, F) => [...new Set(F.flatMap((f, i) => (f.an != null ? [] : K.zebras(i, f.x, f.y).concat(f.w || []))))];
const daneben = (K, i, f) => [...new Set(K.RICHT.flatMap(([a, b]) => (K.passt(i, f.x + a, f.y + b) ? K.zebras(i, f.x + a, f.y + b) : [])))];
/* Zustand nach der Runde R; zeit = Uhrzeit */
export const danach = (K, F, R, zeit) =>
  F.map((f, i) => {
    const n = { ...f, ...R.ende[i], an: R.da[i] ? zeit : f.an };
    n.w = daneben(K, i, n).filter(k => !(f.w || []).includes(k));
    return n;
  });
/* Eine Runde für alle zusammen. Liefert spur[i] = [{ t, d, x0, y0, x, y, k }] (Feld ab Takt t, d Takte lang, k = Zebrastreifen),
   ende[i] = { x, y, h }, da[i] = angekommen, gemacht[i] = ausgeführte Schritte des Plans, braucht[i] = Schritte, die sie kosten,
   halt[i] = wer im Weg stand (oder -1), zebras = benützte Zebrastreifen.
   Auf dem Zebrastreifen gehen Leute aneinander vorbei; belegt ist nur das Feld, auf dem jemand ankommt */
export function runde(K, F, plan) {
  const Q = F.map(f => ({ x: f.x, y: f.y, h: f.h, frei: 0, k: 0, n: 0, weg: f.an != null })),
    spur = F.map(() => []),
    halt = F.map(() => -1),
    da = F.map(() => false),
    zebras = new Set();
  Q.forEach((q, i) => q.weg || K.zebras(i, q.x, q.y).forEach(k => zebras.add(k)));
  for (let t = 0; t <= TAKTE; t++)
    Q.forEach((q, i) => {
      const f = K.L[i];
      if (q.weg || t < q.frei) return;
      const z = f.halte[q.h];
      if (q.x === z[0] && q.y === z[1]) {
        if (++q.h === f.halte.length) {
          q.h--;
          q.weg = da[i] = true;
          return;
        }
      }
      const d = TAKTE / f.schritte,
        r = (plan[i] || [])[q.k];
      if (r == null || q.n >= f.schritte) return;
      if (r === WARTEN) {
        q.frei = t + d;
        q.k++;
        q.n++;
        return;
      }
      const s = schritt(K, i, q.x, q.y, r);
      if (!s || q.n + s.kosten > f.schritte) return;
      let j = -1;
      const w = s.wege.find(w => {
        const m = Q.findIndex((p, n) => n !== i && !p.weg && beruehrt(K, i, w, n, p));
        if (m >= 0 && j < 0) j = m;
        return m < 0;
      });
      if (!w) {
        halt[i] = j;
        return;
      }
      halt[i] = -1;
      const dauer = s.kosten * d,
        n = w.felder.length;
      let [x0, y0] = [q.x, q.y];
      w.felder.forEach(([x, y], m) => {
        spur[i].push({ t: t + (dauer * m) / n, d: dauer / n, x0, y0, x, y, k: s.k, m, n });
        [x0, y0] = [x, y];
      });
      Object.assign(q, { x: w.x, y: w.y, frei: t + dauer, k: q.k + 1, n: q.n + s.kosten });
      if (s.k >= 0) zebras.add(s.k);
    });
  return {
    spur,
    da,
    halt,
    zebras: [...zebras],
    gemacht: Q.map(q => q.k),
    braucht: Q.map(q => q.n),
    ende: Q.map(q => ({ x: q.x, y: q.y, h: q.h }))
  };
}
/* Wo ist i zum Takt t? Liefert { x, y, dx, dy, geht } in mm */
export function lage(K, F, spur, i, t) {
  const [x, y] = K.mitte(i, F[i].x, F[i].y);
  let p = { x, y, dx: 0, dy: 0, geht: false };
  for (const s of spur[i]) {
    if (s.t > t) break;
    const u = Math.min(1, (t - s.t) / s.d),
      a = K.mitte(i, s.x0, s.y0),
      b = K.mitte(i, s.x, s.y),
      /* auf dem Zebrastreifen etwas rechts gehen: Wer entgegenkommt, hat Platz */
      rechts = s.k >= 0 ? 6 * Math.sin((Math.PI * (s.m + u)) / s.n) : 0;
    if (rechts) {
      const z = K.zebra[s.k],
        q = Math.sign((b[0] - a[0]) * z.n[0] + (b[1] - a[1]) * z.n[1]);
      [a, b].forEach(o => ((o[0] -= z.n[1] * q * rechts), (o[1] += z.n[0] * q * rechts)));
    }
    p = { x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, dx: b[0] - a[0], dy: b[1] - a[1], geht: u < 1 };
  }
  return p;
}
