/* Regeln für «Engstellen» (Test, 25.12.2026): Aneinander vorbei als Knobelspiel.
   Alle fahren von selbst so schnell wie erlaubt. Die Uhr hält, bevor sich zwei in einer Engstelle treffen; die Spielenden machen ab,
   wer wo wartet. Ob die Abmachung gut war, zeigt sich erst beim Fahren: Stehen zwei Nase an Nase, muss jemand rückwärts zurück.
   Ohne Bedienung und ohne Zeichnung, damit test/ und tools/ dieselben Regeln brauchen.

   Zustand Z (nur Daten): t = Minuten seit dem Start, fz[i] = { s, an (Ankunft in Minuten oder null), warte (Platz s oder null), auf (Fahrzeug, auf das
   gewartet wird), zurueck (Ziel beim Rückwärtsfahren oder null) }, klar = abgemachte Paare «i-j», staus = wie oft Nase an Nase. */
import * as E from "./welt.js";

export const DT = 0.1; /* Minuten pro Rechenschritt */
const RUND = s => Math.round(s * 10) / 10,
  MAXZEIT = 120;

export function vorbereiten(W) {
  const n = W.vehicles.length,
    koerper = W.vehicles.map(() => new Map()),
    beruehrt = new Map(),
    plaetze = new Map();
  const K = {
    W,
    n,
    /* Körper von i, wenn die Front bei s steht */
    koerper(i, s) {
      s = RUND(s);
      let b = koerper[i].get(s);
      if (!b) koerper[i].set(s, (b = E.bodyAt(W.vehicles[i], s, 0)));
      return b;
    },
    beruehrt(i, si, j, sj) {
      if (i > j) return K.beruehrt(j, sj, i, si);
      const key = ((i * n + j) * 2000 + Math.round(si * 10) + 100) * 2000 + Math.round(sj * 10) + 100;
      let r = beruehrt.get(key);
      if (r === undefined) {
        const a = K.koerper(i, si),
          b = K.koerper(j, sj);
        /* 170 = halber Lastwagen + halber Lastwagen + Reserve: weiter weg kann nichts berühren */
        r = Math.hypot(a.cx - b.cx, a.cy - b.cy) < 170 && E.touch(a, b);
        beruehrt.set(key, r);
      }
      return r;
    },
    ziel: i => W.vehicles[i].goal,
    beginn: i => W.vehicles[i].s0 || 0,
    tempo(i, s) {
      const v = W.vehicles[i];
      return Math.max(1, Math.min(v.t.max, Math.floor(E.sample(v.route, s + 0.02).v / 10)));
    },
    /* Fahren i und j einander entgegen? (Richtung dort, wo sie sich am nächsten kommen) */
    entgegen: (i, j) => K.weg(i).dir !== K.weg(j).dir,
    weg(i) {
      return wege[i];
    },
    /* Plätze, wo i stehen kann und j auf seinem ganzen Weg vorbeikommt. Pro zusammenhängendem freien Stück der vorderste Punkt. */
    plaetze(i, j) {
      const key = i * n + j;
      let r = plaetze.get(key);
      if (r) return r;
      r = [];
      let auf = null;
      for (let s = K.beginn(i); s <= K.ziel(i) + 1e-6; s = RUND(s + 0.2)) {
        let frei = true;
        for (let q = K.beginn(j); q <= K.ziel(j) + 1e-6 && frei; q = RUND(q + 0.2)) if (K.beruehrt(i, s, j, q)) frei = false;
        if (frei) auf = auf ? { von: auf.von, s } : { von: s, s };
        else if (auf) {
          r.push(auf);
          auf = null;
        }
      }
      if (auf) r.push(auf);
      plaetze.set(key, r);
      return r;
    }
  };
  /* Lage auf der gemeinsamen Strasse in mm: Kette der Kacheln, von beiden Enden her gleich gezählt */
  const kette = kettenLage(W);
  const wege = W.vehicles.map((v, i) => {
    const a = kette(K.koerper(i, K.beginn(i)).f),
      b = kette(K.koerper(i, K.ziel(i)).f);
    return { dir: Math.sign(b - a), a, b };
  });
  K.lage = (i, s) => kette(K.koerper(i, s).f);
  K.frei = W.vehicles.map((v, i) => alleinZeit(K, i));
  return K;
}
/* Die Strasse ist eine Kette von Kacheln ohne Abzweigung. Liefert für einen Punkt seine Lage entlang der Kette */
function kettenLage(W) {
  const T = E.TILE,
    st = Object.values(W.tiles).filter(t => t.type === "strasse"),
    nb = t => t.arms.map(d => E.tileAt(W, t.x + E.DIR[d][0], t.y + E.DIR[d][1])).filter(q => q && q.type === "strasse"),
    los = st.filter(t => nb(t).length === 1).sort((a, b) => a.y - b.y || a.x - b.x)[0],
    folge = [los];
  for (let t = los; t;) {
    t = nb(t).find(q => !folge.includes(q));
    if (t) folge.push(t);
  }
  const mitte = folge.map(t => [t.x * T + T / 2, t.y * T + T / 2]);
  return p => {
    let best = 0,
      d = Infinity;
    for (let k = 0; k + 1 < mitte.length; k++) {
      const [ax, ay] = mitte[k],
        [bx, by] = mitte[k + 1],
        u0 = ((p.x - ax) * (bx - ax) + (p.y - ay) * (by - ay)) / (T * T),
        u = Math.max(k ? 0 : -1, Math.min(k + 2 < mitte.length ? 1 : 2, u0)),
        q = Math.hypot(p.x - ax - u * (bx - ax), p.y - ay - u * (by - ay));
      if (q < d) {
        d = q;
        best = (k + u) * T;
      }
    }
    return best;
  };
}
function alleinZeit(K, i) {
  let s = K.beginn(i),
    t = 0;
  while (s < K.ziel(i) - 1e-6 && t < MAXZEIT) {
    s = RUND(s + K.tempo(i, s) * DT);
    t = RUND(t + DT);
  }
  return t;
}
export const neu = K => ({
  t: 0,
  fz: K.W.vehicles.map((v, i) => ({ s: K.beginn(i), an: null, warte: null, auf: null, zurueck: null })),
  klar: {},
  staus: 0
});
const kopie = Z => ({ t: Z.t, fz: Z.fz.map(q => ({ ...q })), klar: { ...Z.klar }, staus: Z.staus });
const paar = (i, j) => (i < j ? i + "-" + j : j + "-" + i);
/* Sind i und j ganz aneinander vorbei? Entgegenkommend: jeder ist mit dem Heck am Heck des anderen vorbei */
function vorbei(K, Z, i, j) {
  if (Z.fz[i].an != null || Z.fz[j].an != null) return true;
  const w = K.weg(i),
    li = K.lage(i, Z.fz[i].s) - w.dir * K.W.vehicles[i].L,
    lj = K.lage(j, Z.fz[j].s) + w.dir * K.W.vehicles[j].L;
  return (li - lj) * w.dir > 0;
}
/* Ein Schritt (0,1 Minuten). Liefert { stau: [i, j] | null, bewegt } und ändert Z */
export function schritt(K, Z) {
  const n = K.n,
    fz = Z.fz;
  let bewegt = false;
  const steht = {}; /* wer wird von wem gehalten */
  const hindernis = (i, s) => {
    for (let j = 0; j < n; j++)
      if (j !== i && fz[j].an == null && K.beruehrt(i, s, j, fz[j].s) && !K.beruehrt(i, fz[i].s, j, fz[j].s)) return j;
    return -1;
  };
  /* rückwärts: wer dahinter steht, muss mit zurück */
  const schieben = (i, s, tiefe) => {
    if (s < K.beginn(i) - 1e-6 || tiefe > n) return false;
    for (let guard = 0; guard < n; guard++) {
      const j = hindernis(i, s);
      if (j < 0) break;
      if (K.entgegen(i, j) || !schieben(j, RUND(fz[j].s - DT), tiefe + 1)) return false;
    }
    if (hindernis(i, s) >= 0) return false;
    fz[i].s = s;
    return true;
  };
  for (let i = 0; i < n; i++) {
    const f = fz[i];
    if (f.an != null || f.zurueck == null) continue;
    if (f.s <= f.zurueck + 1e-6) {
      f.zurueck = null;
      continue;
    }
    if (schieben(i, Math.max(f.zurueck, RUND(f.s - DT)), 0)) bewegt = true; /* rückwärts: 10 km/h */
  }
  for (let i = 0; i < n; i++) {
    const f = fz[i];
    if (f.an != null || f.zurueck != null) continue;
    if (f.auf != null && vorbei(K, Z, i, f.auf)) f.warte = f.auf = null;
    let ziel = RUND(f.s + K.tempo(i, f.s) * DT);
    if (f.warte != null) ziel = Math.min(ziel, Math.max(f.warte, f.s));
    ziel = Math.min(ziel, K.ziel(i));
    let j = -1;
    /* in kleinen Schritten bis dicht heran */
    for (let s = RUND(f.s + 0.1); s <= ziel + 1e-6; s = RUND(s + 0.1)) {
      j = hindernis(i, s);
      if (j >= 0) break;
      f.s = s;
      bewegt = true;
    }
    if (j >= 0) steht[i] = j;
    if (f.s >= K.ziel(i) - 1e-6) f.an = RUND(Z.t + DT);
  }
  Z.t = RUND(Z.t + DT);
  /* Nase an Nase: der eine wird vom Entgegenkommenden gehalten, und der andere kommt auch nicht weg */
  let stau = null;
  for (const a of Object.keys(steht)) {
    const i = +a,
      j = steht[i];
    if (!K.entgegen(i, j) || fz[j].zurueck != null || vorbei(K, Z, i, j)) continue;
    if (steht[j] === i || fz[j].warte != null || steht[j] != null) {
      stau = [i, j];
      break;
    }
  }
  return { stau, bewegt };
}
export const fertig = Z => Z.fz.every(f => f.an != null);
/* Nächste unvermeidliche Begegnung ohne Abmachung, wenn jetzt alle einfach weiterfahren: { i, j, in: Minuten bis zur letzten Gelegenheit } */
export function voraus(K, Z0) {
  const Z = kopie(Z0),
    spur = [Z.fz.map(f => f.s)];
  for (let k = 0; k < MAXZEIT / DT && !fertig(Z); k++) {
    const r = schritt(K, Z);
    spur.push(Z.fz.map(f => f.s));
    if (r.stau) {
      const [i, j] = r.stau;
      const letzte = (a, b) => {
        for (let m = spur.length - 1; m >= 0; m--)
          if (K.plaetze(a, b).some(p => spur[m][a] >= p.von - 1e-6 && spur[m][a] <= p.s + 1e-6)) return m;
        return -1;
      };
      const a = letzte(i, j),
        b = letzte(j, i);
      return { i, j, schritte: Math.min(a < 0 ? 1e9 : a, b < 0 ? 1e9 : b), bis: spur.length };
    }
    if (!r.bewegt) return { fest: true, schritte: k, bis: k };
  }
  return null;
}
/* Wo könnte i auf j warten? Plätze vor i, aber nicht mehr dort, wo j gerade selbst warten könnte (dann ist i ja schon durch) */
export function moeglich(K, Z, i, j) {
  const f = Z.fz[i],
    g = Z.fz[j],
    d = K.weg(i).dir,
    zone = K.plaetze(j, i).find(p => g.s >= p.von - 1e-6 && g.s <= p.s + 1e-6),
    grenze = K.lage(j, zone ? zone.s : g.s) * d;
  return K.plaetze(i, j)
    .filter(p => p.s >= f.s - 1e-6 && K.lage(i, p.s) * d < grenze - 1)
    .map(p => ({ wer: i, auf: j, s: p.s }));
}
/* Rückwärts zum letzten Platz, wo j vorbeikommt */
export function zurueckPlatz(K, Z, i, j) {
  const p = K.plaetze(i, j).filter(q => q.von <= Z.fz[i].s + 1e-6);
  if (!p.length) return null;
  const q = p[p.length - 1];
  return Math.min(q.s, Z.fz[i].s);
}
/* Was steht jetzt an? null = weiterfahren. { art: "treffen"|"stau"|"fest", i, j, wahl: [{wer, auf, s, zurueck?, minuten?}] } */
export function frage(K, Z, stau) {
  if (stau) {
    const [i, j] = stau;
    const wahl = [
      [i, j],
      [j, i]
    ]
      .map(([a, b]) => {
        const s = zurueckPlatz(K, Z, a, b);
        if (s == null) return null;
        const w = { wer: a, auf: b, s, zurueck: true, minuten: Math.round((Z.fz[a].s - s) * 10) / 10 };
        return zurueckGeht(K, Z, w) ? w : null;
      })
      .filter(Boolean);
    return { art: "stau", i, j, wahl };
  }
  const v = voraus(K, Z);
  if (!v) return null;
  if (v.fest) {
    if (v.schritte > 0) return null;
    const wahl = Z.fz.map((f, i) => (f.an == null && f.auf != null ? { wer: i, auf: f.auf, los: true } : null)).filter(Boolean);
    return { art: "fest", i: null, j: null, wahl };
  }
  if (Z.klar[paar(v.i, v.j)] || v.schritte > 1) return null;
  const wahl = [...moeglich(K, Z, v.i, v.j), ...moeglich(K, Z, v.j, v.i)];
  if (!wahl.length) return null;
  /* nur noch ein Ausweg (der andere steckt schon in der Engstelle): keine Frage, das Spiel sagt nur, wer warten muss */
  return { art: wahl.length > 1 ? "treffen" : "muss", i: v.i, j: v.j, wahl };
}
/* Kann a wirklich so weit zurück? (Dahinter muss für alle Platz sein) */
function zurueckGeht(K, Z0, w) {
  const Z = kopie(Z0);
  Z.fz[w.wer].zurueck = w.s;
  for (let k = 0; k < 400; k++) {
    if (Z.fz[w.wer].zurueck == null) return true;
    if (!schritt(K, Z).bewegt && Z.fz[w.wer].zurueck != null) return false;
  }
  return false;
}
/* Abmachung gilt */
export function abmachen(K, Z, w, art) {
  const f = Z.fz[w.wer],
    g = Z.fz[w.auf];
  if (w.los) {
    /* alle warten aufeinander: dieses Fahrzeug fährt, das andere bleibt */
    f.warte = f.auf = null;
    return;
  }
  f.warte = w.s;
  f.auf = w.auf;
  /* wer durchfährt, wartet nicht mehr auf dieses Fahrzeug */
  if (g.auf === w.wer) g.warte = g.auf = null;
  if (w.zurueck) {
    f.zurueck = w.s;
    g.zurueck = null;
  }
  Z.klar[paar(w.wer, w.auf)] = true;
  if (art === "stau") Z.staus++;
}
/* Wartezeit = Ankunft minus Fahrzeit ohne die anderen */
export const wartezeit = (K, Z) => Math.round(Z.fz.reduce((a, f, i) => a + Math.max(0, (f.an ?? Z.t) - K.frei[i]), 0));
export const puenktlich = (K, Z, i) => Z.fz[i].an != null && K.W.start + Z.fz[i].an <= K.W.vehicles[i].deadline + 1e-6;
/* Bis zur nächsten echten Frage fahren (für Tests und Suche). Liefert { frage } oder { fertig } oder { fehler } */
export function bisFrage(K, Z) {
  for (let k = 0; k < 3000; k++) {
    if (fertig(Z)) return { fertig: true };
    if (Z.t > MAXZEIT) return { fehler: "zu lang" };
    const q = frage(K, Z, null);
    if (q && q.art === "muss") {
      abmachen(K, Z, q.wahl[0], q.art);
      continue;
    }
    if (q) return q.wahl.length ? { frage: q } : { fehler: "keine Wahl" };
    /* bis kurz vor die nächste Begegnung ändert sich an der Vorhersage nichts */
    const v = voraus(K, Z),
      n = v && !v.fest && !Z.klar[paar(v.i, v.j)] ? Math.max(1, v.schritte - 1) : v ? (v.fest ? v.schritte : v.bis) : 3000;
    for (let m = 0; m < n && !fertig(Z); m++) {
      const r = schritt(K, Z);
      if (r.stau) {
        const f = frage(K, Z, r.stau);
        return f.wahl.length ? { frage: f } : { fehler: "Stau ohne Ausweg" };
      }
    }
  }
  return { fehler: "endlos" };
}
export function spielen(K, waehle, Z = neu(K)) {
  for (let n = 0; ; n++) {
    const r = bisFrage(K, Z);
    if (!r.frage || n > 60) return { Z, fragen: n, fehler: r.fertig ? null : r.fehler || "endlos" };
    abmachen(K, Z, r.frage.wahl[waehle(r.frage, Z, n)], r.frage.art);
  }
}
export { kopie };
