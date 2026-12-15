/* Bahnwelt in den drei Formen der Strassen-Spielarten (ohne Bildschirm, läuft auch in Node):
   - «strecke»: eine Linie zum Hin- und Herfahren mit Bahnhöfen und Kreuzungsstellen (wie «Eine Strasse»)
   - «kachel»: alles in Quadraten (wie die Kachelwelt)
   - «waben»: alles in Waben (wie die Wabenwelt)
   Massstab wie bei den Autos: 1 Kachel/Wabe = 15 cm = 5 Felder zu 3 cm, beim Zug 20 km/h pro Feld (Regeln «fein»).
   Eine Form wird in ein normales Bahnwelt-Netz umgewandelt (Gleise mit Feldern, Knoten = Weichen/Kreuzungen),
   dann gelten alle Regeln der Bahnwelt (Stellwerk, Signale, Weichen, Halte).

   Kacheln/Waben: { x, y, art, arme: [...], bahnhof?, gleis?, tunnel? }
   art: «gleis» (2 Arme: gerade oder Kurve), «ende» (1 Arm, Prellbock gegenüber), «weiche» (3 Arme: Stamm, gerade, abzweigend),
        «kreuzung» (4 Arme, nur Kachel). Arme Kachel: N O S W. Arme Wabe: O NO NW W SW SO. */
import { REGELN } from "./bahn.js";

export const KACHEL = 40; /* Zeichen-Einheiten pro Kachel bzw. Wabe (über die Kanten gemessen) */
export const FELDER = 5; /* Felder pro Kachel/Wabe */
const ARM = 2; /* Felder pro Weichen-Arm (Weiche = 2 + 1 Knoten + 2) */

const RICHT = {
  kachel: { N: [0, -1], O: [1, 0], S: [0, 1], W: [-1, 0] },
  waben: { O: [1, 0], NO: [1, -1], NW: [0, -1], W: [-1, 0], SW: [-1, 1], SO: [0, 1] }
};
export const GEGEN = { N: "S", S: "N", O: "W", W: "O", NO: "SW", SW: "NO", NW: "SO", SO: "NW" };
const H = Math.sqrt(3) / 2;
export const EINHEIT = {
  N: [0, -1],
  S: [0, 1],
  O: [1, 0],
  W: [-1, 0],
  NO: [0.5, -H],
  NW: [-0.5, -H],
  SO: [0.5, H],
  SW: [-0.5, H]
};
export const norm = a => (a === "E" ? "O" : a);
/* Anschlüsse an der Kante: «O» = Mitte der Kante, «O+»/«O-» = eines von zwei parallelen Gleisen (Doppelspur).
   + liegt rechts der Richtung nach aussen (im Uhrzeigersinn gedreht), - links. */
export const SPUR = 9; /* Abstand der beiden Gleise der Doppelspur von der Mitte */
export const richtung = p => p.replace(/[+-]$/, "");
export const spur = p => (p.endsWith("+") ? 1 : p.endsWith("-") ? -1 : 0);
/* Gegenstück: beim Nachbarn (gleiche Linie über die Kante) und quer durch die Kachel (gerade) */
export const gegen = p => GEGEN[richtung(p)] + (spur(p) > 0 ? "-" : spur(p) < 0 ? "+" : "");

export function mitte(form, t) {
  if (form === "waben") return [KACHEL * (t.x + t.y / 2) + KACHEL, KACHEL * H * t.y + KACHEL];
  return [KACHEL * t.x + KACHEL / 2, KACHEL * t.y + KACHEL / 2];
}
export const kante = (form, t, p) => {
  const c = mitte(form, t),
    u = EINHEIT[richtung(p)],
    l = spur(p) * SPUR;
  return [c[0] + (u[0] * KACHEL) / 2 - u[1] * l, c[1] + (u[1] * KACHEL) / 2 + u[0] * l];
};
const kubisch = (A, c1, c2, B, n = 16) => {
  const out = [];
  for (let q = 0; q <= n; q++) {
    const v = q / n,
      w = 1 - v;
    out.push([
      w * w * w * A[0] + 3 * w * w * v * c1[0] + 3 * w * v * v * c2[0] + v * v * v * B[0],
      w * w * w * A[1] + 3 * w * w * v * c1[1] + 3 * w * v * v * c2[1] + v * v * v * B[1]
    ]);
  }
  return out;
};
/* Weg durch eine Kachel von Anschluss a nach b: gerade oder weicher Bogen */
export function weg(form, t, a, b) {
  const A = kante(form, t, a),
    B = kante(form, t, b),
    C = mitte(form, t);
  if (gegen(a) === b) return [A, B];
  if (!spur(a) && !spur(b)) {
    const out = [];
    for (let s = 0; s <= 10; s++) {
      const q = s / 10,
        u = 1 - q;
      out.push([u * u * A[0] + 2 * u * q * C[0] + q * q * B[0], u * u * A[1] + 2 * u * q * C[1] + q * q * B[1]]);
    }
    return out;
  }
  /* Doppelspur: Bogen mit den Richtungen der beiden Kanten (konzentrische Kurven, Spurwechsel) */
  const ua = EINHEIT[richtung(a)],
    ub = EINHEIT[richtung(b)],
    k = Math.hypot(B[0] - A[0], B[1] - A[1]) * 0.42;
  return kubisch(A, [A[0] - ua[0] * k, A[1] - ua[1] * k], [B[0] - ub[0] * k, B[1] - ub[1] * k], B);
}
const plen = pts => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
function teil(pts, s0, s1) {
  const out = [];
  let acc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i],
      b = pts[i + 1],
      d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9,
      p = s => [a[0] + ((b[0] - a[0]) * (s - acc)) / d, a[1] + ((b[1] - a[1]) * (s - acc)) / d];
    if (acc + d >= s0 && acc <= s1) {
      if (!out.length) out.push(p(Math.max(s0, acc)));
      out.push(acc + d <= s1 ? b : p(s1));
      if (acc + d > s1) break;
    }
    acc += d;
  }
  return out;
}

/* Weiche wie eine echte: Die Zungen liegen nahe beim Stamm, beide Äste gehen dort gerade weg und
   der abzweigende biegt erst danach sanft zur Kante. So liegen die Schienen am Anfang übereinander.
   Gibt Knotenpunkt und für jeden Arm die Punkte vom Knoten (etwas weg) zur Kante.
   zunge: Abstand des Knotenpunkts von der Stamm-Kante (Spurwechsel: kürzer). */
const ZUNGE = 12,
  LUECKE = 4; /* Abstand der Gleisstücke vom Knotenpunkt */
export function weicheForm(form, t, zunge = ZUNGE) {
  const [stamm, ...aeste] = t.arme,
    s = EINHEIT[GEGEN[richtung(stamm)]],
    S0 = kante(form, t, stamm),
    pos = [S0[0] + s[0] * zunge, S0[1] + s[1] * zunge],
    start = [pos[0] + s[0] * LUECKE, pos[1] + s[1] * LUECKE],
    arm = { [stamm]: [[pos[0] - s[0] * LUECKE, pos[1] - s[1] * LUECKE], S0] };
  for (const a of aeste) {
    if (a === "X") continue;
    const E = kante(form, t, a);
    if (gegen(stamm) === a) {
      arm[a] = [start, E];
      continue;
    }
    const u = EINHEIT[richtung(a)],
      d = Math.hypot(E[0] - start[0], E[1] - start[1]);
    arm[a] = kubisch(start, [start[0] + s[0] * d * 0.45, start[1] + s[1] * d * 0.45], [E[0] - u[0] * d * 0.35, E[1] - u[1] * d * 0.35], E);
  }
  return { pos, arm, start, s };
}
/* Spurwechsel: zwei Weichen auf einer Doppelspur-Kachel, dazwischen ein Verbindungsgleis.
   arme: [Stamm 1, gerade 1, Stamm 2, gerade 2] – Stamm 1 und Stamm 2 liegen auf verschiedenen Gleisen und Seiten. */
const SW_ZUNGE = 7;
export function spurwechselForm(form, t) {
  const [a1, b1, a2, b2] = t.arme,
    w1 = weicheForm(form, { ...t, arme: [a1, b1, "X"] }, SW_ZUNGE),
    w2 = weicheForm(form, { ...t, arme: [a2, b2, "X"] }, SW_ZUNGE),
    d = Math.hypot(w2.start[0] - w1.start[0], w2.start[1] - w1.start[1]) * 0.45,
    x = kubisch(
      w1.start,
      [w1.start[0] + w1.s[0] * d, w1.start[1] + w1.s[1] * d],
      [w2.start[0] + w2.s[0] * d, w2.start[1] + w2.s[1] * d],
      w2.start
    );
  return { w1, w2, x };
}

/* Kachel → Teile: Eine Kachel hat ein Teil (art, arme) oder mehrere (teile: [...], z.B. Doppelspur).
   Bahnhof, Gleis und Tunnel gelten für alle Teile, wenn das Teil nichts eigenes hat. */
export function teileVon(t) {
  const list = t.teile && t.teile.length ? t.teile : [t];
  return list.map((p, i) => ({
    x: t.x,
    y: t.y,
    i,
    art: p.art,
    arme: (p.arme || []).map(norm),
    bahnhof: p.bahnhof !== undefined ? p.bahnhof : t.bahnhof,
    gleis: p.gleis !== undefined ? p.gleis : t.gleis,
    tunnel: p.tunnel !== undefined ? p.tunnel : t.tunnel
  }));
}

/* Zeichnung einer Kachel (Baukasten, Vorschau): alle Wege und Prellböcke, ohne Felder.
   Gibt { wege: [{ pts, tunnel }], prell: [{ p, d }] } (d = Richtung zum Prellbock hin) */
export function kachelWege(form, t) {
  const wege = [],
    prell = [];
  for (const e of teileVon(t)) {
    const tun = !!e.tunnel;
    if (e.art === "gleis") wege.push({ pts: weg(form, e, e.arme[0], e.arme[1]), tunnel: tun });
    else if (e.art === "ende") {
      const E = kante(form, e, e.arme[0]),
        G = kante(form, e, gegen(e.arme[0])),
        l = Math.hypot(E[0] - G[0], E[1] - G[1]),
        d = [(G[0] - E[0]) / l, (G[1] - E[1]) / l];
      wege.push({ pts: [E, G], tunnel: tun });
      prell.push({ p: [G[0] - d[0] * 1.5, G[1] - d[1] * 1.5], d });
    } else if (e.art === "weiche") {
      const W = weicheForm(form, e),
        st = W.arm[e.arme[0]].slice().reverse();
      for (const a of e.arme.slice(1)) wege.push({ pts: st.concat(W.arm[a]) });
    } else if (e.art === "spurwechsel") {
      const S = spurwechselForm(form, e);
      for (const [w, a, b] of [
        [S.w1, e.arme[0], e.arme[1]],
        [S.w2, e.arme[2], e.arme[3]]
      ])
        wege.push({ pts: w.arm[a].slice().reverse().concat(w.arm[b]) });
      const a1 = S.w1.arm[e.arme[0]].slice().reverse(),
        a2 = S.w2.arm[e.arme[2]];
      wege.push({ pts: a1.concat(S.x, a2) });
    } else if (e.art === "kreuzung") {
      wege.push({ pts: weg(form, e, e.arme[0], e.arme[1]) }, { pts: weg(form, e, e.arme[2], e.arme[3]) });
    }
  }
  return { wege, prell };
}

/* Kacheln/Waben → Netz (Level ohne Züge). Gibt { tracks, knoten, size, origin, errors } */
export function netzAusKacheln(form, kacheln) {
  const errors = [],
    R = RICHT[form],
    k = (x, y) => x + "," + y,
    TEILE = [],
    PORT = {}; /* "x,y|Anschluss" → Teil (bei Spurwechsel: die halbe Weiche) */
  const kid = e => "K" + e.x + "_" + e.y + (e.i ? "_" + e.i : "") + (e.halb === 2 ? "w" : "");
  for (const t of kacheln)
    for (const e of teileVon(t)) {
      if (e.arme.some(a => !R[richtung(a)])) errors.push(`Kachel ${t.x},${t.y}: unbekannte Richtung (${e.arme.join(" ")})`);
      if (e.art === "spurwechsel") {
        if (e.arme.length !== 4) errors.push(`Spurwechsel ${t.x},${t.y}: braucht 4 Anschlüsse.`);
        const h1 = { ...e, art: "weiche", arme: [e.arme[0], e.arme[1], "X"], halb: 1, sw: e },
          h2 = { ...e, art: "weiche", arme: [e.arme[2], e.arme[3], "X"], halb: 2, sw: e };
        TEILE.push(h1, h2);
        for (const h of [h1, h2]) for (const a of h.arme) if (a !== "X") PORT[k(e.x, e.y) + "|" + a] = h;
        continue;
      }
      TEILE.push(e);
      for (const a of e.arme) {
        if (PORT[k(e.x, e.y) + "|" + a]) errors.push(`Kachel ${t.x},${t.y}: zwei Gleise am selben Anschluss ${a}.`);
        PORT[k(e.x, e.y) + "|" + a] = e;
      }
    }
  /* Teil auf der anderen Seite des Anschlusses a, und dort der Anschluss */
  const nach = (e, a) => {
    const d = R[richtung(a)],
      g = gegen(a);
    return { e: PORT[k(e.x + d[0], e.y + d[1]) + "|" + g], ein: g };
  };
  const istKnoten = e => e.art === "weiche" || e.art === "kreuzung";
  const knoten = {};
  for (const e of TEILE)
    if (istKnoten(e)) {
      if (e.art === "kreuzung") {
        if (e.arme.length !== 4) errors.push(`Kreuzung ${e.x},${e.y}: braucht 4 Arme.`);
        const p = [],
          frei = e.arme.slice();
        while (frei.length) {
          const a = frei.shift(),
            j = frei.indexOf(gegen(a));
          if (j < 0) {
            errors.push(`Kreuzung ${e.x},${e.y}: Arme müssen gerade gegenüber liegen.`);
            break;
          }
          p.push([a, frei.splice(j, 1)[0]]);
        }
        knoten[kid(e)] = { e, pos: mitte(form, e), pairsArme: p };
      } else {
        if (e.arme.length !== 3) errors.push(`Weiche ${e.x},${e.y}: braucht 3 Arme (Stamm, gerade, abzweigend).`);
        const W = e.sw ? spurwechselForm(form, e.sw)[e.halb === 1 ? "w1" : "w2"] : weicheForm(form, e);
        knoten[kid(e)] = { e, pos: W.pos, stemArm: e.arme[0], branchArme: e.arme.slice(1), W };
      }
    }
  const tracks = {},
    besucht = new Set(),
    endRef = {}; /* "Knoten|Anschluss" → Referenz ("Gid.a|b") */
  let nr = 0;
  /* Arm-Stück vom Knotenpunkt (etwas weg) zur Kante, mit ARM Feldern */
  function armStueck(e, a) {
    const kn = knoten[kid(e)];
    if (kn.stemArm) return kn.W.arm[a];
    const c = mitte(form, e),
      s = EINHEIT[richtung(a)];
    return [[c[0] + s[0] * 5, c[1] + s[1] * 5], kante(form, e, a)];
  }
  const istGleis = e => e && (e.art === "gleis" || e.art === "ende");
  const bhfKey = e => (e.bahnhof ? e.bahnhof + "|" + (e.gleis || "") : "");
  const eKey = e => k(e.x, e.y) + "#" + e.i;
  /* Eine Kette ablaufen: Stücke sammeln { pts, n, key, kurve, tunnel } bis Knoten oder Prellbock */
  function kette(startE, startArm, vomKnoten) {
    const teile = [];
    let a = null,
      b = null,
      e,
      ein,
      startRef = null;
    if (vomKnoten) {
      teile.push({ pts: armStueck(startE, startArm), n: ARM, key: "" });
      a = kid(startE);
      startRef = a + "|" + startArm;
      ({ e, ein } = nach(startE, startArm));
    } else {
      e = startE;
      ein = gegen(e.arme[0]);
    }
    let endRefKey = null;
    for (;;) {
      if (!e) {
        errors.push("Ein Gleis endet ohne Prellbock.");
        break;
      }
      if (istKnoten(e)) {
        teile.push({ pts: armStueck(e, ein).slice().reverse(), n: ARM, key: "" });
        b = kid(e);
        besucht.add(b + "|" + ein);
        endRefKey = b + "|" + ein;
        break;
      }
      if (!istGleis(e)) {
        errors.push(`Kachel ${e.x},${e.y}: hier fehlt ein Gleis.`);
        break;
      }
      if (besucht.has(eKey(e))) break;
      besucht.add(eKey(e));
      let aus, stueck;
      if (e.art === "ende") {
        const E = kante(form, e, e.arme[0]),
          Gg = kante(form, e, gegen(e.arme[0]));
        stueck = ein === e.arme[0] ? [E, Gg] : [Gg, E];
        aus = ein === e.arme[0] ? null : e.arme[0];
      } else {
        if (!e.arme.includes(ein)) {
          errors.push(`Kachel ${e.x},${e.y}: passt nicht zum Gleis davor.`);
          break;
        }
        aus = e.arme.find(x => x !== ein);
        stueck = weg(form, e, ein, aus);
      }
      teile.push({
        pts: stueck,
        n: FELDER,
        key: bhfKey(e),
        station: e.bahnhof,
        gleis: e.gleis,
        kurve: e.art === "gleis" && richtung(gegen(ein)) !== richtung(aus),
        tunnel: !!e.tunnel
      });
      if (aus == null) break;
      ({ e, ein } = nach(e, aus));
    }
    /* Kurze Verbindungen ohne Bahnhof (bis 1 Kachel) zwischen Knoten und Bahnhof gehören zum Bahnhofgleis */
    const laeufe = [];
    teile.forEach(p => {
      const l = laeufe[laeufe.length - 1];
      if (l && l.key === p.key) l.teile.push(p);
      else laeufe.push({ key: p.key, teile: [p] });
    });
    const felder = l => l.teile.reduce((s, p) => s + p.n, 0);
    for (let i = 0; i < laeufe.length; i++) {
      const l = laeufe[i];
      if (l.key || laeufe.length < 2) continue;
      const amRand = i === 0 || i === laeufe.length - 1;
      if (amRand && felder(l) <= ARM + FELDER) {
        const nb = i === 0 ? laeufe[1] : laeufe[i - 1];
        if (nb && nb.key) l.merge = nb;
      }
    }
    const gruppen = [];
    laeufe.forEach(l => {
      const ziel = l.merge || l;
      if (gruppen.length && gruppen[gruppen.length - 1].ziel === ziel) gruppen[gruppen.length - 1].teile.push(...l.teile);
      else gruppen.push({ ziel, teile: l.teile.slice() });
    });
    const ids = gruppen.map(() => "G" + ++nr);
    gruppen.forEach((gr, j) => {
      let pts = [],
        n = 0;
      const zones = [],
        perron = [];
      let station = null,
        gleis = null;
      for (const p of gr.teile) {
        pts = pts.concat(pts.length ? p.pts.slice(1) : p.pts);
        if (p.kurve) zones.push([n, n + p.n - 1, "kurve"]);
        if (p.tunnel) zones.push([n, n + p.n - 1, "tunnel"]);
        if (p.station) {
          station = p.station;
          gleis = p.gleis || null;
          for (let q = 0; q < p.n; q++) perron.push(n + q);
        }
        n += p.n;
      }
      const tr = { pts, n, a: j === 0 ? a : ids[j - 1] + ".b", b: j === gruppen.length - 1 ? b : ids[j + 1] + ".a" };
      if (zones.length) tr.zones = zones;
      if (station) Object.assign(tr, { station, bahnhof: true, perron: perron.length === n ? true : perron }, gleis ? { gleis } : {});
      tracks[ids[j]] = tr;
    });
    if (startRef) endRef[startRef] = ids[0] + ".a";
    if (endRefKey) endRef[endRefKey] = ids[ids.length - 1] + ".b";
    return ids[0];
  }
  /* 0. Verbindungsgleise der Spurwechsel (1 Feld, von Weiche zu Weiche) */
  for (const e of TEILE)
    if (e.halb === 1) {
      const id = "G" + ++nr,
        k1 = kid(e),
        k2 = kid(TEILE.find(h => h.sw === e.sw && h.halb === 2));
      tracks[id] = { pts: spurwechselForm(form, e.sw).x, n: 1, a: k1, b: k2, ohneSignal: true };
      endRef[k1 + "|X"] = id + ".a";
      endRef[k2 + "|X"] = id + ".b";
      besucht.add(k1 + "|X");
      besucht.add(k2 + "|X");
    }
  /* 1. Von jedem Knoten-Arm aus */
  for (const e of TEILE)
    if (istKnoten(e)) for (const a of e.arme) if (!besucht.has(kid(e) + "|" + a)) (besucht.add(kid(e) + "|" + a), kette(e, a, true));
  /* 2. Von Enden aus, die noch nicht erreicht wurden */
  for (const e of TEILE) if (e.art === "ende" && !besucht.has(eKey(e))) kette(e, null, false);
  /* Knoten mit Referenzen */
  const kn = {};
  for (const [id, d] of Object.entries(knoten)) {
    const ref = a => endRef[id + "|" + a];
    if (d.pairsArme) kn[id] = { pos: d.pos, pairs: d.pairsArme.map(([a, b]) => [ref(a), ref(b)].map(r => r && r.split(".")[0])) };
    else kn[id] = { pos: d.pos, stem: (ref(d.stemArm) || "").split(".")[0], branches: d.branchArme.map(a => (ref(a) || "").split(".")[0]) };
  }
  /* Ausschnitt: alle Kacheln mit einem Rand (für Namen und Signale) */
  const alle = kacheln.map(t => mitte(form, t));
  const x0 = Math.min(...alle.map(p => p[0])) - KACHEL,
    y0 = Math.min(...alle.map(p => p[1])) - KACHEL * 1.1,
    x1 = Math.max(...alle.map(p => p[0])) + KACHEL,
    y1 = Math.max(...alle.map(p => p[1])) + KACHEL;
  return { tracks, knoten: kn, size: [x1 - x0, y1 - y0], origin: [x0, y0], errors };
}

/* «Eine Strecke»: Abschnitte von links nach rechts → Kacheln
   [["bahnhof", Name, Gleise, Kacheln], ["strecke", Kacheln], ["tunnel", Kacheln], ["kreuzung", Name, Kacheln], ["halt", Name, Kacheln]]
   Ein Bahnhof am Anfang/Ende ist ein Kopfbahnhof (Prellböcke), in der Mitte ein Kreuzungsbahnhof mit zwei Gleisen. */
export function streckeZuKacheln(abschnitte) {
  const K = [];
  let x = 0;
  const y = 2;
  const add = (xx, yy, art, arme, o = {}) => K.push({ x: xx, y: yy, art, arme, ...o });
  abschnitte.forEach((ab, i) => {
    const [art] = ab,
      erst = i === 0,
      letzt = i === abschnitte.length - 1;
    if (art === "bahnhof" && (erst || letzt)) {
      const [, name, gleise, lang] = ab;
      /* Kopfbahnhof: Gleis 1 auf der Linie, weitere darüber, Weichen zur Linie hin */
      const g = Math.max(1, gleise || 1);
      if (erst) {
        for (let j = 0; j < g; j++) {
          const yy = y - j;
          for (let q = 0; q < lang; q++)
            add(x + q, yy, q === 0 ? "ende" : "gleis", q === 0 ? ["O"] : ["W", "O"], { bahnhof: name, gleis: String(j + 1) });
        }
        /* Weichen-Leiter: auf der Linie je eine Weiche pro weiteres Gleis */
        for (let j = 1; j < g; j++) {
          add(x + lang + j - 1, y, "weiche", ["O", "W", "N"]);
          for (let r = 1; r < j; r++) add(x + lang + j - 1, y - r, "gleis", ["S", "N"]);
          add(x + lang + j - 1, y - j, "gleis", ["W", "S"]);
          for (let q = lang; q < lang + j - 1; q++) add(x + q, y - j, "gleis", ["W", "O"]);
        }
        x += lang + g - 1;
      } else {
        for (let j = 1; j < g; j++) {
          add(x + g - 1 - j, y, "weiche", ["W", "O", "N"]);
          for (let r = 1; r < j; r++) add(x + g - 1 - j, y - r, "gleis", ["S", "N"]);
          add(x + g - 1 - j, y - j, "gleis", ["O", "S"]);
          for (let q = g - j; q < g - 1; q++) add(x + q, y - j, "gleis", ["W", "O"]);
        }
        x += g - 1;
        for (let j = 0; j < g; j++)
          for (let q = 0; q < lang; q++)
            add(x + q, y - j, q === lang - 1 ? "ende" : "gleis", q === lang - 1 ? ["W"] : ["W", "O"], {
              bahnhof: name,
              gleis: String(j + 1)
            });
        x += lang;
      }
    } else if (art === "bahnhof" || art === "kreuzung") {
      const name = ab[1],
        lang = art === "bahnhof" ? ab[3] : ab[2];
      add(x, y, "weiche", ["W", "O", "N"]);
      add(x, y - 1, "gleis", ["S", "O"]);
      for (let q = 1; q <= lang; q++) {
        add(x + q, y, "gleis", ["W", "O"], { bahnhof: name, gleis: "1" });
        add(x + q, y - 1, "gleis", ["W", "O"], { bahnhof: name, gleis: "2" });
      }
      add(x + lang + 1, y, "weiche", ["O", "W", "N"]);
      add(x + lang + 1, y - 1, "gleis", ["W", "S"]);
      x += lang + 2;
    } else if (art === "doppelspur") {
      /* zwei Gleise nebeneinander auf denselben Kacheln, mit flachen Weichen an beiden Enden */
      const lang = ab[1];
      add(x, y, "weiche", ["W", "O-", "O+"]);
      for (let q = 1; q <= lang; q++)
        K.push({
          x: x + q,
          y,
          teile: [
            { art: "gleis", arme: ["W+", "O-"] },
            { art: "gleis", arme: ["W-", "O+"] }
          ]
        });
      add(x + lang + 1, y, "weiche", ["O", "W-", "W+"]);
      x += lang + 2;
    } else if (art === "halt") {
      const [, name, lang] = ab;
      for (let q = 0; q < lang; q++) add(x + q, y, "gleis", ["W", "O"], { bahnhof: name, gleis: "1" });
      x += lang;
    } else {
      const lang = ab[1];
      for (let q = 0; q < lang; q++) add(x + q, y, "gleis", ["W", "O"], art === "tunnel" ? { tunnel: true } : {});
      x += lang;
    }
  });
  return K;
}

/* Signale: an jedem Gleisende ausser Prellbock und Verbindungsgleis im Spurwechsel.
   Seite: rechts in Fahrtrichtung, ausser dort liegt ein anderes Gleis (Doppelspur) – dann links. */
function signale(tracks) {
  const bei = (pts, s) => {
    let acc = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i],
        b = pts[i + 1],
        d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9;
      if (acc + d >= s || i === pts.length - 2) {
        const q = Math.max(0, Math.min(1, (s - acc) / d));
        return { p: [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q], d: [(b[0] - a[0]) / d, (b[1] - a[1]) / d] };
      }
      acc += d;
    }
    return { p: pts[0], d: [1, 0] };
  };
  const proben = Object.entries(tracks).flatMap(([id, t]) => {
    const L = plen(t.pts),
      n = Math.max(2, Math.ceil(L / 3));
    return Array.from({ length: n + 1 }, (_, k) => ({ id, p: bei(t.pts, (L * k) / n).p }));
  });
  const out = [];
  for (const [id, t] of Object.entries(tracks)) {
    if (t.ohneSignal) continue;
    const L = plen(t.pts);
    for (const e of ["a", "b"]) {
      if (t[e] == null) continue;
      const q = bei(t.pts, e === "a" ? 6 : L - 6),
        dir = e === "a" ? [-q.d[0], -q.d[1]] : q.d,
        fuss = [q.p[0] - dir[0] * 7, q.p[1] - dir[1] * 7],
        frei = side => {
          const c = [fuss[0] - dir[1] * side * 10, fuss[1] + dir[0] * side * 10];
          return Math.min(...proben.filter(x => x.id !== id).map(x => Math.hypot(x.p[0] - c[0], x.p[1] - c[1])), 99);
        };
      out.push([id, e, frei(1) >= 9 || frei(1) >= frei(-1) ? 1 : -1]);
    }
  }
  return out;
}

/* Uhrzeit «8:07» → Minuten nach Mitternacht (Zahlen bleiben Runden ab Start) */
export const uhrzeit = t => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(t).trim());
  return m ? +m[1] * 60 + +m[2] : null;
};
/* Zeitangabe → Runde ab Start */
const runde = (t, start) => (t == null || t === "" ? null : typeof t === "number" ? t : uhrzeit(t) != null ? uhrzeit(t) - start : null);

/* Ein Form-Level in ein Bahnwelt-Level umwandeln.
   lv: { form, name, story, kacheln | abschnitte, zuege: [{ id, typ, start, ziel, halte, ab, wunsch }], deco?,
         uhr? (Startzeit «7:30», sonst 8:00), schluss? (Satz am Ende),
         stoerungen?: [{ art: "sperrung", x, y, von, bis, grund } | { art: "weiche", x, y, stellung, von, bis, grund }
                      | { art: "verspaetung", zug, min, grund }],
         reisende?: [{ name, von, nach }], orte?: [{ name, x, y }] (Häuser mit Namen auf leeren Kacheln) }
   Halte: «Bergli» oder { at: "Bergli", min?, ab?: "8:07" (fährt nicht vor dieser Zeit ab), grund? } */
export function formLevel(lv) {
  const form = lv.form,
    kacheln = form === "strecke" ? streckeZuKacheln(lv.abschnitte) : lv.kacheln,
    netz = netzAusKacheln(form === "waben" ? "waben" : "kachel", kacheln),
    R = REGELN.fein,
    errors = netz.errors.slice(),
    start = uhrzeit(lv.uhr || "") || 480,
    kf = form === "waben" ? "waben" : "kachel";
  const statGl = {};
  Object.entries(netz.tracks).forEach(([id, t]) => t.bahnhof && (statGl[t.station] = statGl[t.station] || []).push(id));
  const besetzt = new Set();
  const trains = (lv.zuege || []).map(z => {
    const halte = (z.halte || []).map(h => (typeof h === "string" ? h : { ...h, min: h.min == null ? 2 : h.min, ab: runde(h.ab, start) }));
    const tr = { id: z.id, typ: z.typ, len: R.len[z.typ] || 5, ab: runde(z.ab, start) || 0, ziel: z.ziel, halte };
    const vs = (lv.stoerungen || []).find(st => st.art === "verspaetung" && st.zug === z.id);
    if (vs) {
      tr.ab += vs.min || 0;
      tr.verspaetet = { min: vs.min || 0, grund: vs.grund || "" };
    }
    if (z.wagen) tr.wagen = z.wagen.slice();
    if (z.wunsch) tr.wunsch = z.wunsch;
    const gl = (statGl[z.start] || []).filter(g => !besetzt.has(g) && (!z.gleis || netz.tracks[g].gleis === String(z.gleis)));
    const g = gl.find(w => netz.tracks[w].n >= tr.len) || gl[0];
    if (!g) errors.push(`${z.id}: kein freies Gleis in ${z.start}.`);
    else {
      besetzt.add(g);
      tr.at = g;
      const t = netz.tracks[g];
      /* Spitze zum Ausgang hin: dort, wo es weitergeht */
      tr.front = z.richtung || (t.a == null ? "b" : t.b == null ? "a" : "b");
      /* Zug ans hintere Ende des Bahnsteigs stellen (Spitze zum Ausgang), damit vorne noch ein Zug Platz hat */
      const P = Array.isArray(t.perron) ? t.perron : [...Array(t.n).keys()],
        p0 = Math.min(...P),
        p1 = Math.max(...P);
      tr.k = Math.max(0, tr.front === "a" ? Math.max(p0, p1 - tr.len + 1) : Math.max(t.n - 1 - p1, t.n - 1 - p0 - tr.len + 1));
    }
    return tr;
  });
  /* Namen der Bahnhöfe: über den Bahnhof-Kacheln */
  const namen = [];
  const orte = {};
  kacheln.forEach(t => t.bahnhof && (orte[t.bahnhof] = orte[t.bahnhof] || []).push(mitte(form === "waben" ? "waben" : "kachel", t)));
  for (const [nm, pts] of Object.entries(orte)) {
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length,
      oben = Math.min(...pts.map(p => p[1])),
      /* liegt direkt darüber eine andere Kachel, kommt der Name unter den Bahnhof */
      belegt = kacheln.some(t => {
        const c = mitte(form === "waben" ? "waben" : "kachel", t);
        return (
          t.bahnhof !== nm && Math.abs(c[1] - (oben - KACHEL * (form === "waben" ? 0.87 : 1))) < 4 && Math.abs(c[0] - cx) < KACHEL * 1.5
        );
      }),
      cy = belegt ? Math.max(...pts.map(p => p[1])) + KACHEL / 2 + 10 : oben - KACHEL / 2 - 4;
    namen.push([nm, cx, cy, 9]);
  }
  /* Störungen auf Kacheln: Mitte der Kachel (Sperrung) bzw. Weiche der Kachel */
  const mitten = kacheln.map(t => mitte(kf, t));
  const stoerungen = (lv.stoerungen || [])
    .filter(st => st.art === "sperrung" || st.art === "weiche")
    .map(st => {
      const o = { art: st.art, grund: st.grund || "", von: runde(st.von, start) || 0, bis: runde(st.bis, start), x: st.x, y: st.y };
      if (st.art === "sperrung") Object.assign(o, { mitte: mitte(kf, st), mitten });
      else {
        const t = kacheln.find(k => k.x === st.x && k.y === st.y);
        if (!t || teileVon(t).every(e => e.art !== "weiche")) errors.push(`Störung: auf Kachel ${st.x},${st.y} liegt keine Weiche.`);
        Object.assign(o, { knoten: "K" + st.x + "_" + st.y, stellung: st.stellung || 0 });
      }
      return o;
    });
  /* Orte (Häuser mit Namen) auf leeren Kacheln */
  const gebaeude = (lv.orte || []).map(o => {
    const [cx, cy] = mitte(kf, o);
    return [cx - 9, cy - 5, 18, 11, o.name];
  });
  const ueber = kacheln.filter(t => t.uebergang).map(t => ({ p: mitte(kf, t), strasse: t.uebergang, arme: teileVon(t)[0].arme }));
  const deco = { namen, ...(lv.deco || {}) };
  if (gebaeude.length) deco.gebaeude = [...(deco.gebaeude || []), ...gebaeude];
  if (ueber.length) deco.uebergaenge = ueber;
  return {
    id: "form-" + form,
    form,
    massstab: "fein",
    name: lv.name,
    kap: lv.kap,
    story: lv.story || "",
    size: netz.size,
    origin: netz.origin,
    tracks: netz.tracks,
    knoten: netz.knoten,
    signalSide: 1,
    signals: signale(netz.tracks),
    kacheln,
    deco,
    trains,
    start,
    ...(stoerungen.length ? { stoerungen } : {}),
    ...(lv.reisende && lv.reisende.length ? { reisende: lv.reisende.map(p => ({ ...p })) } : {}),
    ...(lv.schluss ? { schluss: lv.schluss } : {}),
    errors
  };
}
export { teil, plen };
