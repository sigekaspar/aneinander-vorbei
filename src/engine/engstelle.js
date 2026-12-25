/* Regeln für «Engstellen» (Test, 25.12.2026): Aneinander vorbei mit Tempo, Distanz und freier Streckenwahl.
   Alles geht auf ganze Minuten und ganze Felder auf, damit es auf dem Boden genau gleich gespielt werden kann:
   - 1 Feld = 3 cm. Tempo 30 = 3 Felder pro Minute, Tempo 80 = 8 Felder pro Minute.
   - In einer Minute fährt jedes Fahrzeug den längsten Tempostab, der ganz auf Strasse liegt, wo dieses Tempo erlaubt ist
     (dieselbe Regel wie in der Kachelwelt: es gilt die langsamste Strasse, auf die die Front in dieser Minute kommt).
   - Rückwärts höchstens rv Felder pro Minute.
   Jedes Fahrzeug hat mehrere Strecken (Varianten). Bis zur Verzweigung sind sie gleich, darum bleibt die Position s beim Wechsel gleich.
   Ohne Bedienung und ohne Zeichnung, damit test/ und tools/ dieselben Regeln brauchen.

   Zustand Z (nur Daten): t = Minuten, fz[i] = { v (Strecke), s, an (Ankunft oder null), warte (Feld oder null), auf (Fahrzeug, auf das gewartet wird),
   halt (von Hand angehalten), zurueck (Feld oder null), dann (Strecke nach dem Zurückfahren) }, staus = wie oft Nase an Nase. */
import * as E from "./welt.js";

export const MAXZEIT = 90;
const TEILE = 10; /* Zwischenschritte pro Minute für Berührungen */

/* ---------- Karte, Fahrzeuge, Strecken ---------- */
export function vorbereiten(L) {
  const W = E.parseWorld(L.karte);
  Object.entries(L.tempo || {}).forEach(([k, v]) => (W.tiles[k].vmax = v));
  W.vehicles = L.fahrzeuge.map(([art, person, von, nach, frist, text], i) => {
    const F = L.arten[art],
      t = { ...E.VT[F.key], ...F, n: art };
    return {
      t,
      key: F.key,
      id: i,
      pi: i,
      label: art,
      person,
      from: von,
      to: nach,
      via: [von, nach],
      stops: [],
      W: t.W,
      L: t.L,
      deadline: frist ? E.parseTime(frist) : 0,
      intent: text || ""
    };
  });
  const K = { W, L, n: W.vehicles.length, namen: L.namen || {} };
  K.wege = W.vehicles.map(v => strecken(K, v));
  W.vehicles.forEach((v, i) => {
    /* für die Zeichnung (Zielfahne) */
    if (K.wege[i].length) Object.assign(v, { route: K.wege[i][0].v.route, goal: K.wege[i][0].ziel });
    else W.errors.push(`${v.person}: kein Weg von ${v.from} nach ${v.to}`);
  });
  const paare = new Map();
  /* Berührung zweier Fahrzeuge an festen Stellen: 0 = frei, 1 = berührt in gleicher Richtung, 2 = berührt entgegen oder quer */
  K.beruehrt = (i, a, si, j, b, sj) => {
    if (i > j) return K.beruehrt(j, b, sj, i, a, si);
    const kp = ((i * 8 + a) * 8 + j) * 8 + b;
    let m = paare.get(kp);
    if (!m) paare.set(kp, (m = new Map()));
    const k = (Math.round(si * 10) + 200) * 4096 + Math.round(sj * 10) + 200;
    let r = m.get(k);
    if (r === undefined) {
      const A = K.koerper(i, a, si),
        B = K.koerper(j, b, sj);
      r = !E.touch(A, B) ? 0 : A.ax * B.ax + A.ay * B.ay > 0.7 ? 1 : 2;
      m.set(k, r);
    }
    return r;
  };
  const kv = new Map();
  K.koerper = (i, a, s) => {
    const k = (i * 8 + a) * 4096 + Math.round(s * 10) + 200;
    let b = kv.get(k);
    if (!b) kv.set(k, (b = E.bodyAt(K.wege[i][a].v, s, 0)));
    return b;
  };
  /* Kreuzt der Rest des Weges von i (ab si) noch den Rest des Weges von j (ab sj)? Gleiche Richtung zählt nicht. */
  const kon = new Map();
  K.konflikt = (i, a, si, j, b, sj) => {
    const k = [i, a, j, b].join();
    let T = kon.get(k);
    const n = K.wege[i][a].ziel + 1,
      m = K.wege[j][b].ziel + 1;
    if (!T) {
      T = new Uint8Array((n + 1) * (m + 1));
      for (let x = n - 1; x >= 0; x--)
        for (let y = m - 1; y >= 0; y--)
          T[x * (m + 1) + y] =
            T[(x + 1) * (m + 1) + y] ||
            T[x * (m + 1) + y + 1] ||
            ([0, 0.2, 0.4, 0.6, 0.8].some(u => K.beruehrt(i, a, x + u, j, b, y) === 2 || K.beruehrt(i, a, x, j, b, y + u) === 2) ? 1 : 0);
      kon.set(k, T);
    }
    return !!T[Math.max(0, si) * (m + 1) + Math.max(0, sj)];
  };
  /* Plätze, wo i stehen kann, während j (ab sj) ganz vorbeifährt: vorderstes Feld jedes freien Stücks */
  const pl = new Map();
  K.plaetze = (i, a, j, b, sj) => {
    const k = [i, a, j, b, sj].join();
    let r = pl.get(k);
    if (r) return r;
    r = [];
    const n = K.wege[i][a].ziel,
      m = K.wege[j][b].ziel;
    let vor = false;
    for (let x = 0; x <= n; x++) {
      let frei = true;
      for (let y = sj * 5; y <= m * 5 && frei; y++) if (K.beruehrt(i, a, x, j, b, y / 5)) frei = false;
      if (frei) vor ? (r[r.length - 1] = x) : r.push(x);
      vor = frei;
    }
    pl.set(k, r);
    return r;
  };
  K.frei = K.wege.map(w => Math.min(...w.map(q => q.zeit)));
  return K;
}
/* Alle sinnvollen Strecken: ohne Kachel zweimal, höchstens VIEL, die schnellsten (für dieses Fahrzeug). Zuerst die kürzeste. */
function strecken(K, v, viel = 4) {
  const W = K.W,
    P = W.places[v.from],
    Q = W.places[v.to];
  if (!P || !Q) return [];
  const A = E.roadTile(W, P.x, P.y),
    Z = E.roadTile(W, Q.x, Q.y),
    funde = [];
  const geh = (t, entry, segs, da) => {
    if (segs.length > 26) return;
    if (t === Z) {
      funde.push([...segs, { tile: t, entry, exit: null, mark: Q, goal: true }]);
      return;
    }
    t.arms.forEach(d => {
      if (d === entry) return;
      const n = E.roadTile(W, t.x + E.DIR[d][0], t.y + E.DIR[d][1]);
      if (!n || !n.arms.includes(E.OPP[d]) || da.has(n)) return;
      if (entry && !E.fitsTile(t, entry, d, v)) return;
      geh(n, E.OPP[d], [...segs, { tile: t, entry, exit: d }], new Set([...da, n]));
    });
  };
  geh(A, null, [], new Set([A]));
  const wege = funde
    .map(segs => {
      const g = segs[segs.length - 1],
        ext = E.exitPath(W, g.tile, g.entry, v);
      if (ext && ext[0].exit !== g.entry) {
        g.exit = ext[0].exit;
        segs.push(...ext.slice(1));
        segs[segs.length - 1].off = true;
        if (ext.length === 1) g.off = true;
      }
      const r = E.geometry(W, segs, [P, Q]);
      const w = { v: { ...v, route: r, goal: r.goalS }, segs: r.segs, ziel: r.goalS };
      w.zeit = punkte(w, 0).length - 1;
      w.name = wegName(K, w);
      return w;
    })
    .sort((a, b) => a.zeit - b.zeit || a.ziel - b.ziel);
  const nah = wege.filter(w => w.zeit <= wege[0].zeit * 1.8 + 2).slice(0, viel);
  /* pro Name nur eine Strecke (die schnellere) */
  return nah.filter((w, k) => nah.findIndex(q => q.name === w.name) === k).sort((a, b) => a.ziel - b.ziel || a.zeit - b.zeit);
}
function wegName(K, w) {
  const out = [];
  w.segs.some(sg => {
    const n = K.namen[sg.tile.x + "," + sg.tile.y];
    if (n && !out.includes(n)) out.push(n);
    return sg.goal;
  });
  return out.join(", ") || "geradeaus";
}
/* ---------- Tempo ---------- */
/* So viele Felder fährt die Front in dieser Minute höchstens: der längste Tempostab, der überall erlaubt ist */
export function stab(w, s) {
  for (let k = w.v.t.max; k > 1; k--) {
    let ok = true;
    for (let j = 1; j <= k && ok; j++) if (E.sample(w.v.route, s + j - 0.02).v < k * 10) ok = false;
    if (ok) return k;
  }
  return 1;
}
/* Front nach jeder ganzen Minute, wenn niemand im Weg steht: [s, s1, s2, …, Ziel] */
export function punkte(w, s, bis = w.ziel) {
  const out = [s];
  while (s < bis && out.length < 200) out.push((s = Math.min(bis, s + stab(w, s))));
  return out;
}
/* ---------- Ablauf ---------- */
export const neu = (K, wahl) => ({
  t: 0,
  fz: K.W.vehicles.map((v, i) => ({
    v: wahl ? wahl[i] : 0,
    s: 0,
    an: null,
    warte: null,
    auf: null,
    halt: false,
    zurueck: null,
    dann: null
  })),
  gefragt: {},
  staus: 0
});
export const kopie = Z => ({ t: Z.t, fz: Z.fz.map(q => ({ ...q })), gefragt: { ...Z.gefragt }, staus: Z.staus });
export const fertig = Z => Z.fz.every(f => f.an != null);
/* i wartet auf j: ist j vorbei? */
const vorbei = (K, Z, i, j) => {
  const f = Z.fz[i],
    g = Z.fz[j];
  return g.an != null || (g.zurueck == null && !K.konflikt(i, f.v, f.s, j, g.v, g.s));
};
/* Eine Minute. Ändert Z. Liefert { von: [s vorher], stau: [i, j] | null, bewegt } */
export function minute(K, Z) {
  const n = K.n,
    fz = Z.fz,
    von = fz.map(f => f.s),
    voll = [];
  const d = fz.map((f, i) => {
    voll[i] = 0;
    if (f.an != null) return 0;
    const w = K.wege[i][f.v];
    if (f.zurueck != null) return -Math.min(w.v.t.rv, f.s - f.zurueck);
    if (f.halt) return 0;
    if (f.auf != null && vorbei(K, Z, i, f.auf)) f.warte = f.auf = null;
    voll[i] = Math.min(stab(w, f.s), w.ziel - f.s);
    return f.warte != null ? Math.min(voll[i], Math.max(0, f.warte - f.s)) : voll[i];
  });
  const gegner = new Map(); /* wer wurde von wem (entgegen oder quer) gebremst */
  for (let runde = 0; runde < 200; runde++) {
    let treffer = null;
    for (let u = 1; u <= TEILE && !treffer; u++)
      for (let i = 0; i < n && !treffer; i++)
        for (let j = i + 1; j < n; j++) {
          if (fz[i].an != null || fz[j].an != null || (!d[i] && !d[j])) continue;
          const r = K.beruehrt(i, fz[i].v, von[i] + (d[i] * u) / TEILE, j, fz[j].v, von[j] + (d[j] * u) / TEILE);
          if (r && !K.beruehrt(i, fz[i].v, von[i], j, fz[j].v, von[j])) {
            treffer = [i, j, r];
            break;
          }
        }
    if (!treffer) break;
    const [i, j, r] = treffer;
    /* rückwärts: wer dahinter steht, fährt mit zurück */
    const schub = (a, b) => d[a] < 0 && d[b] > d[a] && r === 1 && hinter(K, Z, b, a) && von[b] + d[a] >= 0;
    if (schub(i, j)) d[j] = d[i];
    else if (schub(j, i)) d[i] = d[j];
    else {
      let wer;
      if (r === 1) wer = hinter(K, Z, i, j) ? i : j;
      else {
        /* entgegen: beide bis dicht heran; quer: Rechtsvortritt */
        wer = r === 2 && querVon(K, Z, i, j) ? (vonRechts(K, Z, i, j) ? i : j) : Math.abs(d[i]) >= Math.abs(d[j]) ? i : j;
        /* wer rückwärts Platz macht, wird nicht gebremst */
        if (d[i] < 0 && d[j] > 0) wer = j;
        else if (d[j] < 0 && d[i] > 0) wer = i;
        gegner.set(i, j);
        gegner.set(j, i);
      }
      if (!d[wer]) wer = wer === i ? j : i;
      d[wer] -= Math.sign(d[wer]);
    }
  }
  let bewegt = false;
  fz.forEach((f, i) => {
    if (f.an != null) return;
    if (d[i]) bewegt = true;
    f.s = von[i] + d[i];
    if (f.zurueck != null && f.s <= f.zurueck) {
      f.zurueck = null;
      if (f.dann != null) f.v = f.dann;
      f.dann = null;
      bewegt = true;
    }
    if (f.zurueck == null && f.s >= K.wege[i][f.v].ziel) f.an = Z.t + 1;
  });
  Z.t++;
  let stau = null;
  for (const [i, j] of gegner)
    if (!stau && voll[i] && !d[i] && !d[j] && fz[i].warte == null && !fz[i].halt && fz[j].zurueck == null) stau = i < j ? [i, j] : [j, i];
  return { von, stau, bewegt, d };
}
const lage = (K, Z, i, j) => {
  const a = K.koerper(i, Z.fz[i].v, Z.fz[i].s),
    b = K.koerper(j, Z.fz[j].v, Z.fz[j].s);
  return { a, b, dx: b.cx - a.cx, dy: b.cy - a.cy };
};
/* i fährt hinter j */
const hinter = (K, Z, i, j) => {
  const { a, b, dx, dy } = lage(K, Z, i, j);
  return dx * (a.ax + b.ax) + dy * (a.ay + b.ay) > 0;
};
const querVon = (K, Z, i, j) => {
  const { a, b } = lage(K, Z, i, j);
  return Math.abs(a.ax * b.ax + a.ay * b.ay) < 0.7;
};
/* j kommt für i von rechts */
const vonRechts = (K, Z, i, j) => {
  const { a, dx, dy } = lage(K, Z, i, j);
  return -a.ay * dx + a.ax * dy > 0;
};
/* Was passiert, wenn alle wie abgemacht weiterfahren? Liefert { stau, spur: [Zustände pro Minute] } oder { fertig } oder { fest } */
export function voraus(K, Z0) {
  const Z = kopie(Z0),
    spur = [kopie(Z)];
  while (!fertig(Z) && Z.t < MAXZEIT) {
    const r = minute(K, Z);
    if (r.stau) return { stau: r.stau, spur };
    if (!r.bewegt) return { fest: true, spur };
    spur.push(kopie(Z));
  }
  return { fertig: fertig(Z), spur };
}
/* Wo kann i auf j warten, sodass die zwei (ohne die anderen) aneinander vorbeikommen? */
export function moeglich(K, Z, i, j) {
  const f = Z.fz[i],
    g = Z.fz[j];
  if (f.zurueck != null || g.zurueck != null) return [];
  return (
    K.plaetze(i, f.v, j, g.v, g.s)
      .filter(s => s >= f.s)
      .map(s => ({ wer: i, auf: j, s }))
      /* hinter der Engstelle zu warten nützt nichts */
      .filter(w => K.konflikt(i, f.v, w.s, j, g.v, g.s) && zuZweit(K, Z, w))
      /* zwei Plätze auf derselben Kachel sind keine echte Wahl: nur der vordere */
      .filter((w, k, L) => !L.some(q => q.s > w.s && q.s <= w.s + 5))
  );
}
const zwei = new Map();
function zuZweit(K, Z0, w) {
  const f = Z0.fz[w.wer],
    g = Z0.fz[w.auf],
    k = [w.wer, w.auf, w.s, f.v, f.s, g.v, g.s, w.zurueck ? 1 : 0].join();
  let m = zwei.get(K);
  if (!m) {
    zwei.clear();
    zwei.set(K, (m = new Map()));
  }
  if (m.has(k)) return m.get(k);
  const Z = kopie(Z0);
  Z.fz.forEach((q, i) => {
    if (i !== w.wer && i !== w.auf) q.an = 0;
    else Object.assign(q, { warte: null, auf: null, halt: false, zurueck: null, dann: null });
  });
  abmachen(K, Z, w);
  /* braucht es den Halt überhaupt noch, kommt i dort an, bevor j es blockiert? */
  const ok = !!voraus(K, Z).fertig;
  m.set(k, ok);
  return ok;
}
/* Rückwärts bis dorthin, wo j vorbeikommt */
export function zurueckPlatz(K, Z, i, j) {
  const f = Z.fz[i],
    g = Z.fz[j],
    p = K.plaetze(i, f.v, j, g.v, g.s);
  let s = null;
  for (let x = f.s; x >= 0 && s == null; x--) if (p.some((q, k) => x <= q && x >= anfang(K, i, f.v, j, g.v, g.s, p, k))) s = x;
  return s;
}
function anfang(K, i, a, j, b, sj, p, k) {
  let x = p[k];
  const m = K.wege[j][b].ziel,
    frei = s => {
      for (let y = sj * 5; y <= m * 5; y++) if (K.beruehrt(i, a, s, j, b, y / 5)) return false;
      return true;
    };
  while (x > 0 && frei(x - 1)) x--;
  return x;
}
const paar = (Z, i, j) => [i, j, Z.fz[i].v, Z.fz[j].v].join();
/* Was steht jetzt an? null = weiterfahren. { art: "treffen" | "muss" | "stau" | "fest", i, j, wahl: [{wer, auf, s, zurueck?, minuten?}] } */
export function frage(K, Z, stau) {
  if (stau) {
    const [i, j] = stau,
      wahl = [
        [i, j],
        [j, i]
      ]
        .map(([a, b]) => {
          const s = Z.fz[a].halt && Z.fz[b].halt ? null : zurueckPlatz(K, Z, a, b);
          if (s == null || s >= Z.fz[a].s) return null;
          const w = { wer: a, auf: b, s, zurueck: true, minuten: Math.ceil((Z.fz[a].s - s) / K.W.vehicles[a].t.rv) };
          return zurueckGeht(K, Z, w) ? w : null;
        })
        .filter(Boolean);
    return { art: "stau", i, j, wahl };
  }
  const v = voraus(K, Z);
  if (v.fest && v.spur.length === 1) return { art: "fest", i: null, j: null, wahl: [] };
  if (!v.stau) return null;
  const [i, j] = v.stau,
    key = paar(Z, i, j);
  if (Z.gefragt[key] != null && Z.gefragt[key] >= Z.t - 1) return null;
  const jetzt = [moeglich(K, Z, i, j), moeglich(K, Z, j, i)];
  /* letzte Gelegenheit: Können beide auch noch eine Minute später warten? Dann noch nicht fragen */
  const N = v.spur[1];
  if (N) {
    const geht = Q => [moeglich(K, Q, i, j), moeglich(K, Q, j, i)].filter(q => q.length).length;
    if (geht(N) >= jetzt.filter(q => q.length).length) return null;
  }
  const wahl = jetzt.flat();
  if (!wahl.length) return null;
  return { art: wahl.length > 1 ? "treffen" : "muss", i, j, wahl };
}
function zurueckGeht(K, Z0, w) {
  const Z = kopie(Z0);
  Z.fz[w.wer].zurueck = w.s;
  Z.fz[w.auf].halt = true;
  for (let k = 0; k < 60; k++) {
    if (Z.fz[w.wer].zurueck == null) return true;
    if (!minute(K, Z).bewegt) return false;
  }
  return false;
}
export function abmachen(K, Z, w, art) {
  const f = Z.fz[w.wer],
    g = Z.fz[w.auf];
  Object.assign(f, { warte: w.s, auf: w.auf, halt: false, dann: null, zurueck: w.zurueck ? w.s : null });
  /* wer durchfährt, wartet nicht mehr auf dieses Fahrzeug */
  if (g.auf === w.wer) g.warte = g.auf = null;
  if (w.zurueck) Object.assign(g, { zurueck: null, dann: null, halt: false });
  Z.gefragt[paar(Z, Math.min(w.wer, w.auf), Math.max(w.wer, w.auf))] = Z.t;
  if (art === "stau") Z.staus++;
}
/* ---------- Strecke wechseln ---------- */
/* Bis zu welchem Feld sind die Strecken a und b von i gleich? −1 = schon der Start geht in eine andere Richtung */
export function gemeinsam(K, i, a, b) {
  const A = K.wege[i][a].segs,
    B = K.wege[i][b].segs;
  if (A[0].exit !== B[0].exit) return -1;
  let k = 1;
  while (k < A.length && k < B.length && A[k].tile === B[k].tile && A[k].exit === B[k].exit && !A[k].goal) k++;
  return A[k].s0;
}
/* Andere Strecken von hier aus: [{ v, zurueck: null | Feld, minuten }]. Vor dem Start ist jede möglich. */
export function auswege(K, Z, i) {
  const f = Z.fz[i];
  if (f.an != null) return [];
  const jetzt = f.dann ?? f.v;
  return K.wege[i]
    .map((w, b) => {
      if (Z.t === 0) return { v: b, zurueck: null, minuten: 0, an: b === jetzt };
      if (b === f.v) return { v: b, zurueck: null, minuten: 0, an: b === jetzt };
      const g = gemeinsam(K, i, f.v, b);
      if (g < 0) return null;
      return g >= f.s
        ? { v: b, zurueck: null, minuten: 0, an: b === jetzt }
        : { v: b, zurueck: g, minuten: Math.ceil((f.s - g) / w.v.t.rv), an: b === jetzt };
    })
    .filter(Boolean);
}
export function wechseln(K, Z, i, o) {
  const f = Z.fz[i];
  Object.assign(f, { warte: null, auf: null, halt: false, zurueck: null, dann: null });
  if (o.zurueck == null) f.v = o.v;
  else Object.assign(f, { zurueck: o.zurueck, dann: o.v });
  /* wer auf dieses Fahrzeug wartet, wartet weiter, bis es vorbei ist oder anders fährt (Regel «vorbei») */
}
/* ---------- Auswertung ---------- */
/* Verlorene Zeit = Ankunft minus schnellste Fahrzeit ohne die anderen */
export const verloren = (K, Z) => Z.fz.reduce((a, f, i) => a + Math.max(0, (f.an ?? Z.t) - K.frei[i]), 0);
export const puenktlich = (K, Z, i) => Z.fz[i].an != null && K.W.start + Z.fz[i].an <= K.W.vehicles[i].deadline;
/* Bis zur nächsten echten Frage fahren (für Tests und Suche) */
export function bisFrage(K, Z) {
  while (Z.t < MAXZEIT) {
    if (fertig(Z)) return { fertig: true };
    const q = frage(K, Z, null);
    if (q && q.art === "fest") return { fehler: "alle warten" };
    if (q && q.art === "muss") {
      abmachen(K, Z, q.wahl[0], q.art);
      continue;
    }
    if (q) return { frage: q };
    const r = minute(K, Z);
    if (r.stau) {
      const f = frage(K, Z, r.stau);
      return f.wahl.length ? { frage: f } : { fehler: "Stau ohne Ausweg" };
    }
  }
  return { fehler: "zu lang" };
}
export function spielen(K, waehle, Z = neu(K)) {
  for (let n = 0; ; n++) {
    const r = bisFrage(K, Z);
    if (!r.frage || n > 60) return { Z, fragen: n, fehler: r.fertig ? null : r.fehler || "endlos" };
    abmachen(K, Z, r.frage.wahl[waehle(r.frage, Z, n)], r.frage.art);
  }
}
