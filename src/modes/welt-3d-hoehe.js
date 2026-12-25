/* Höhen der Realen Welt in 3D: echtes Geländemodell plus Fahrwege.
   Ausserhalb der Fahrwege gilt die echte Höhe. Entlang von Strasse, Gleis und Wasser liegt der Boden auf der Höhe des Talbodens,
   weil die Waben im Mittel gut 1 km neben der Wirklichkeit liegen (sonst führe man über Bergflanken).
   Reine Rechnung ohne three.js, damit der Test sie prüfen kann. Karteneinheit: 150 = 1 km. */
import { DIR, OPP, UV, center, edgeMid, railArms } from "../engine/welt.js";

export const KM = 150,
  UEBERHOEHT = 1.4 /* Berge etwas steiler als in Wirklichkeit, sonst wirken sie neben den grossen Fahrzeugen flach */,
  NULL_M = 480; /* Höhe über Meer bei y = 0 */
const BRUECKE = 44,
  TIEF = 70,
  REIHE = 129.9;
export const meterZuY = m => ((m - NULL_M) / 1000) * KM * UEBERHOEHT;
export const yZuMeter = y => (y / KM / UEBERHOEHT) * 1000 + NULL_M;
const weich = f => {
    const k = Math.max(0, Math.min(1, f));
    return k * k * (3 - 2 * k);
  },
  abstand = (a, x, y) => Math.hypot(a[0] - x, a[1] - y),
  armeVon = t => (t.type === "wasser" ? [] : t.type === "strasse" ? t.arms || [] : t.arms || railArms(t) || []);

export function makeHoehen(Wd, H, kurz = null) {
  /* gekürzte Alpen: Norden echt ↔ Norden auf der Karte */
  const um = (n, i, j) => {
    if (!kurz) return n;
    let k = 1;
    while (k < kurz.length - 1 && n < kurz[k][i]) k++;
    const a = kurz[k - 1],
      b = kurz[k];
    return a[j] + ((n - a[i]) * (b[j] - a[j])) / (b[i] - a[i]);
  };
  const roh = atob(H.daten),
    wert = (sp, ze) =>
      roh.charCodeAt(Math.max(0, Math.min(H.hoehe - 1, ze)) * H.breite + Math.max(0, Math.min(H.breite - 1, sp))) * H.meter,
    /* Karte → km ab Bern (gleiche Umrechnung wie tools/realewelt/waben_karte.py) */
    kmE = x => x / KM - 4.7,
    kmN = y => um(2.2 - (y - 86.6) / KM, 1, 0),
    raster = (x, y) => [(kmE(x) - H.E0) / H.schritt, (H.N0 - kmN(y)) / H.schritt];
  function meter(x, y) {
    const [sp, ze] = raster(x, y),
      a = Math.floor(sp),
      b = Math.floor(ze),
      u = sp - a,
      v = ze - b;
    return (wert(a, b) * (1 - u) + wert(a + 1, b) * u) * (1 - v) + (wert(a, b + 1) * (1 - u) + wert(a + 1, b + 1) * u) * v;
  }
  function talboden(x, y, km) {
    const [sp, ze] = raster(x, y),
      r = km / H.schritt;
    let m = 9999;
    for (let b = Math.ceil(ze - r); b <= ze + r; b++)
      for (let a = Math.ceil(sp - r); a <= sp + r; a++) if (Math.hypot(a - sp, b - ze) <= r) m = Math.min(m, wert(a, b));
    return m === 9999 ? meter(x, y) : m;
  }
  const key = (x, y) => x + "," + y,
    benutzt = t => t.type === "strasse" || t.type === "wasser" || t.type === "gleis",
    nachbar = (eb, t, d) => (eb ? Wd.ebenen[eb] || {} : Wd.tiles)[key(t.x + DIR[d][0], t.y + DIR[d][1])],
    seiten = Object.keys(UV).filter(d => DIR[d] && OPP[d] && ["A", "B", "C", "D", "F", "G"].includes(d));

  /* ---------- Boden der Fahrwege: Talboden, über die Nachbarn geglättet, Seen flach ---------- */
  const weg = new Map();
  Object.values(Wd.tiles)
    .filter(benutzt)
    .forEach(t => {
      const c = center(t),
        see = !!t.see;
      weg.set(key(t.x, t.y), { t, c, see, h: meterZuY(talboden(c[0], c[1], 2.3)) });
    });
  /* Seen: jeder zusammenhängende See hat einen Wasserspiegel (Thunersee 558 m, Brienzersee 564 m) */
  const seen = [],
    dran = new Set();
  weg.forEach((w, k) => {
    if (!w.see || dran.has(k)) return;
    const L = [],
      q = [w];
    dran.add(k);
    while (q.length) {
      const a = q.pop();
      L.push(a);
      seiten.forEach(d => {
        const kk = key(a.t.x + DIR[d][0], a.t.y + DIR[d][1]),
          n = weg.get(kk);
        if (n && n.see && !dran.has(kk)) {
          dran.add(kk);
          q.push(n);
        }
      });
    }
    seen.push({ L, x: L.reduce((s, a) => s + a.c[0], 0) / L.length });
  });
  seen.sort((a, b) => a.x - b.x);
  seen.forEach((s, i) => s.L.forEach(a => (a.h = meterZuY(seen.length > 1 && i === seen.length - 1 ? 564 : 558))));
  for (let r = 0; r < 14; r++) {
    const neu = new Map();
    weg.forEach((w, k) => {
      if (w.see) return;
      let s = w.h * 2,
        n = 2,
        amSee = -1e9;
      seiten.forEach(d => {
        const q = weg.get(key(w.t.x + DIR[d][0], w.t.y + DIR[d][1]));
        if (!q) return;
        s += q.h;
        n++;
        if (q.see) amSee = Math.max(amSee, q.h);
      });
      neu.set(k, Math.max(s / n, w.t.type === "wasser" ? amSee : amSee + 3));
    });
    neu.forEach((h, k) => (weg.get(k).h = h));
  }
  /* Glatte Höhe aus den Waben rundherum; d = Abstand zur nächsten benutzten Wabe */
  function wegFeld(x, y) {
    const ze = Math.round((y - 86.6) / REIHE),
      sp = x / KM + 44.5 - ze / 2;
    let s = 0,
      g = 0,
      d = 1e9;
    for (let b = ze - 3; b <= ze + 3; b++)
      for (let a = Math.floor(sp - 3.5 - (b - ze) / 2); a <= sp + 3.5 - (b - ze) / 2; a++) {
        const w = weg.get(key(a, b));
        if (!w) continue;
        const e = abstand(w.c, x, y);
        d = Math.min(d, e);
        const k = Math.exp(-(e * e) / 9800);
        s += w.h * k;
        g += k;
      }
    return g > 1e-9 ? { h: s / g, d } : { h: null, d };
  }
  const weghoehe = (x, y) => {
    const w = wegFeld(x, y);
    return w.h == null ? meterZuY(meter(x, y)) : w.h;
  };
  /* Hügel über den Tunnelstücken gleich hinter dem Portal, damit das Portal im Hang steht (wird unten gefüllt) */
  const huegel = [];
  /* Gelände: bei den Fahrwegen knapp darunter, weiter weg die echte Höhe */
  function boden(x, y) {
    const w = wegFeld(x, y),
      echt = meterZuY(meter(x, y));
    if (w.h == null) return echt;
    let b =
      w.h - 4 + (Math.max(echt, w.h - 4) - w.h + 4) * weich((w.d - 125) / 210) + Math.min(0, echt - w.h + 4) * weich((w.d - 260) / 160);
    huegel.forEach(q => {
      const d = abstand(q.c, x, y);
      if (d < 150) b += Math.max(0, q.h - b) * weich((150 - d) / 80) * weich((w.d - 92) / 30);
    });
    return b;
  }

  /* ---------- Brücken: Mitte hoch, sanfte Rampe über die Nachbarwabe ---------- */
  const armOben = (t, a) => {
    const n = nachbar("oben", t, a);
    return !!n && armeVon(n).includes(OPP[a]) && (n.type === "strasse") === (t.type === "strasse");
  };
  function hebung(t, x, y) {
    const A = armeVon(t);
    if (t.eb === "oben") {
      let h = BRUECKE;
      A.forEach(a => {
        if (!armOben(t, a)) h -= (BRUECKE / 2) * weich(1 - abstand(edgeMid(t, a), x, y) / 75);
      });
      return h;
    }
    let h = 0;
    A.forEach(a => {
      if (armOben(t, a)) h = Math.max(h, (BRUECKE / 2) * weich(1 - abstand(edgeMid(t, a), x, y) / (A.length > 2 ? 72 : 145)));
    });
    return h;
  }

  /* ---------- Tunnel: zwischen den Portalen ausgeglichen, unter fremden Fahrwegen genug tief ---------- */
  const tunnel = new Map(),
    tk = t => t.eb + ":" + key(t.x, t.y);
  ["tief", "unten"].forEach(eb =>
    Object.values((Wd.ebenen || {})[eb] || {}).forEach(t => {
      const c = center(t);
      tunnel.set(tk(t), { t, c, h: weghoehe(c[0], c[1]), A: armeVon(t) });
    })
  );
  const innen = (w, a) => {
    const n = nachbar(w.t.eb, w.t, a);
    return n && armeVon(n).includes(OPP[a]) ? tunnel.get(tk(n)) : null;
  };
  tunnel.forEach(w => {
    w.portale = w.A.filter(a => !innen(w, a));
    w.max = weg.has(key(w.t.x, w.t.y)) ? weghoehe(w.c[0], w.c[1]) - (w.portale.length ? 46 : TIEF) : 1e9;
  });
  for (let r = 0; r < 400; r++)
    tunnel.forEach(w => {
      let s = 0;
      w.A.forEach(a => {
        const n = innen(w, a);
        if (n) s += n.h;
        else {
          const e = edgeMid(w.t, a);
          s += weghoehe(e[0], e[1]) - 26;
        }
      });
      w.h = Math.min(w.max, s / w.A.length);
    });
  tunnel.forEach(w => {
    if (w.portale.length && !weg.has(key(w.t.x, w.t.y)))
      huegel.push({ c: w.c, h: Math.max(w.h, weghoehe(...edgeMid(w.t, w.portale[0]))) + 98 });
  });
  const kante = (w, a) => {
    const n = innen(w, a),
      e = edgeMid(w.t, a);
    return n ? (w.h + n.h) / 2 : weghoehe(e[0], e[1]);
  };

  /* ---------- Luft: vom Boden her steigend, immer über dem Gelände ---------- */
  const luft = new Map();
  Object.values((Wd.ebenen || {}).luft || {}).forEach(t => {
    const c = center(t),
      A = armeVon(t);
    luft.set(key(t.x, t.y), { t, c, A, n: 99, h: 0 });
  });
  const lnb = (w, a) => {
    const n = luft.get(key(w.t.x + DIR[a][0], w.t.y + DIR[a][1]));
    return n && n.A.includes(OPP[a]) ? n : null;
  };
  luft.forEach(w => {
    if (w.A.some(a => !lnb(w, a) && (nachbar("", w.t, a) || {}).type === "gleis")) w.n = 0;
  });
  for (let r = 0; r < 60; r++) luft.forEach(w => w.A.forEach(a => lnb(w, a) && (w.n = Math.min(w.n, lnb(w, a).n + 1))));
  luft.forEach(w => {
    let hoch = -1e9;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) hoch = Math.max(hoch, boden(w.c[0] + a * 80, w.c[1] + b * 80));
    w.h = Math.max(weghoehe(w.c[0], w.c[1]) + Math.min(330, 45 + w.n * 75), w.n ? hoch + 70 : -1e9);
  });
  for (let r = 0; r < 3; r++)
    luft.forEach(w => {
      const L = w.A.map(a => lnb(w, a)).filter(Boolean);
      if (w.n && L.length) w.h = Math.max(w.h, (w.h + L.reduce((s, q) => s + q.h, 0) / L.length) / 2);
    });
  const luftKante = (w, a) => {
    const n = lnb(w, a),
      e = edgeMid(w.t, a);
    return n ? (w.h + n.h) / 2 : (nachbar("", w.t, a) || {}).type === "gleis" ? weghoehe(e[0], e[1]) : w.h;
  };
  const zwischen = (w, x, y, K) => {
    let best = null,
      bd = 1e9;
    w.A.forEach(a => {
      const d = abstand(edgeMid(w.t, a), x, y);
      if (d < bd) ((bd = d), (best = a));
    });
    if (!best) return w.h;
    const k = K(w, best);
    return k + (w.h - k) * Math.min(1, bd / 75);
  };
  /* Höhe der Fahrbahn auf der Wabe t (mit ihrer Ebene) an der Stelle x, y der Karte */
  function fahrbahn(t, x, y) {
    if (t && (t.eb === "tief" || t.eb === "unten")) return zwischen(tunnel.get(tk(t)), x, y, kante);
    if (t && t.eb === "luft") return zwischen(luft.get(key(t.x, t.y)), x, y, luftKante);
    return weghoehe(x, y) + (t ? hebung(t, x, y) : 0);
  }
  return {
    meter,
    boden,
    weghoehe,
    fahrbahn,
    hebung,
    armeVon,
    seen: seen.map(s => ({ x: s.x, y: s.L[0].h })),
    imWeg: (x, y) => wegFeld(x, y).d,
    tunnel: () => [...tunnel.values()],
    kmE,
    kmN,
    karteX: e => (e + 4.7) * KM,
    karteY: n => 86.6 + (2.2 - um(n, 0, 1)) * KM
  };
}
