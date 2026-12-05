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
const EINHEIT = {
  N: [0, -1],
  S: [0, 1],
  O: [1, 0],
  W: [-1, 0],
  NO: [0.5, -H],
  NW: [-0.5, -H],
  SO: [0.5, H],
  SW: [-0.5, H]
};
const norm = a => (a === "E" ? "O" : a);

export function mitte(form, t) {
  if (form === "waben") return [KACHEL * (t.x + t.y / 2) + KACHEL, KACHEL * H * t.y + KACHEL];
  return [KACHEL * t.x + KACHEL / 2, KACHEL * t.y + KACHEL / 2];
}
export const kante = (form, t, d) => {
  const c = mitte(form, t),
    u = EINHEIT[d];
  return [c[0] + (u[0] * KACHEL) / 2, c[1] + (u[1] * KACHEL) / 2];
};
/* Weg durch eine Kachel von Kante a nach Kante b: gerade oder weicher Bogen (Bezier über die Mitte) */
export function weg(form, t, a, b) {
  const A = kante(form, t, a),
    B = kante(form, t, b),
    C = mitte(form, t);
  if (GEGEN[a] === b) return [A, B];
  const out = [];
  for (let s = 0; s <= 10; s++) {
    const q = s / 10,
      u = 1 - q;
    out.push([u * u * A[0] + 2 * u * q * C[0] + q * q * B[0], u * u * A[1] + 2 * u * q * C[1] + q * q * B[1]]);
  }
  return out;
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
   Gibt Knotenpunkt und für jeden Arm die Punkte vom Knoten (etwas weg) zur Kante. */
const ZUNGE = 8, /* Knotenpunkt so weit von der Mitte zum Stamm hin */
  LUECKE = 4; /* Abstand der Gleisstücke vom Knotenpunkt */
export function weicheForm(form, t) {
  const c = mitte(form, t),
    [stamm, ...aeste] = t.arme,
    s = EINHEIT[GEGEN[stamm]],
    pos = [c[0] - s[0] * ZUNGE, c[1] - s[1] * ZUNGE],
    start = [pos[0] + s[0] * LUECKE, pos[1] + s[1] * LUECKE],
    arm = { [stamm]: [[pos[0] - s[0] * LUECKE, pos[1] - s[1] * LUECKE], kante(form, t, stamm)] };
  for (const a of aeste) {
    const E = kante(form, t, a);
    if (GEGEN[stamm] === a) {
      arm[a] = [start, E];
      continue;
    }
    const u = EINHEIT[a],
      d = Math.hypot(E[0] - start[0], E[1] - start[1]),
      c1 = [start[0] + s[0] * d * 0.45, start[1] + s[1] * d * 0.45],
      c2 = [E[0] - u[0] * d * 0.35, E[1] - u[1] * d * 0.35],
      out = [];
    for (let q = 0; q <= 16; q++) {
      const v = q / 16,
        w = 1 - v;
      out.push([
        w * w * w * start[0] + 3 * w * w * v * c1[0] + 3 * w * v * v * c2[0] + v * v * v * E[0],
        w * w * w * start[1] + 3 * w * w * v * c1[1] + 3 * w * v * v * c2[1] + v * v * v * E[1]
      ]);
    }
    arm[a] = out;
  }
  return { pos, arm };
}

/* Kacheln/Waben → Netz (Level ohne Züge). Gibt { tracks, knoten, size, errors } */
export function netzAusKacheln(form, kacheln) {
  const errors = [],
    R = RICHT[form],
    T = {},
    k = (x, y) => x + "," + y;
  for (const t of kacheln) {
    const u = { ...t, arme: (t.arme || []).map(norm) };
    if (u.arme.some(a => !R[a])) errors.push(`Kachel ${t.x},${t.y}: unbekannte Richtung (${t.arme.join(" ")})`);
    T[k(t.x, t.y)] = u;
  }
  const nach = (t, d) => T[k(t.x + R[d][0], t.y + R[d][1])];
  /* Für jede Kachel und jeden Arm: Stück (Punkte, Felder) */
  const knoten = {},
    kid = t => "K" + t.x + "_" + t.y;
  for (const t of Object.values(T))
    if (t.art === "weiche" || t.art === "kreuzung") {
      const c = mitte(form, t);
      if (t.art === "kreuzung") {
        if (t.arme.length !== 4) errors.push(`Kreuzung ${t.x},${t.y}: braucht 4 Arme.`);
        const p = [];
        const frei = t.arme.slice();
        while (frei.length) {
          const a = frei.shift(),
            j = frei.indexOf(GEGEN[a]);
          if (j < 0) {
            errors.push(`Kreuzung ${t.x},${t.y}: Arme müssen gerade gegenüber liegen.`);
            break;
          }
          p.push([a, frei.splice(j, 1)[0]]);
        }
        knoten[kid(t)] = { pos: c, pairsArme: p };
      } else {
        if (t.arme.length !== 3) errors.push(`Weiche ${t.x},${t.y}: braucht 3 Arme (Stamm, gerade, abzweigend).`);
        knoten[kid(t)] = { pos: weicheForm(form, t).pos, stemArm: t.arme[0], branchArme: t.arme.slice(1) };
      }
    }
  /* Ketten: von einem Knoten-Arm oder einem Ende durch Gleis-Kacheln bis zum nächsten Knoten / Ende / Wechsel des Bahnhofs */
  const tracks = {},
    besucht = new Set(),
    endRef = {}; /* "x,y|arm" → Referenz (Knoten-Id oder "Gid.a|b") */
  let nr = 0;
  /* Startpunkt im Knoten: Arm-Stück vom Knotenpunkt (etwas weg) zur Kante, mit ARM Feldern */
  function armStueck(t, a) {
    const c = mitte(form, t),
      kn = knoten[kid(t)],
      E = kante(form, t, a);
    if (kn.stemArm) return weicheForm(form, t).arm[a];
    const s = EINHEIT[a];
    return [[c[0] + s[0] * 5, c[1] + s[1] * 5], E];
  }
  const istGleis = t => t && (t.art === "gleis" || t.art === "ende");
  const bhfKey = t => (t.bahnhof ? t.bahnhof + "|" + (t.gleis || "") : "");
  /* Eine Kette ablaufen: Stücke sammeln { pts, n, key, kurve, tunnel } bis Knoten oder Prellbock */
  function kette(startT, startArm, vomKnoten) {
    const teile = [];
    let a = null,
      b = null,
      t,
      ein,
      startRef = null;
    if (vomKnoten) {
      teile.push({ pts: armStueck(startT, startArm), n: ARM, key: "" });
      a = kid(startT);
      startRef = k(startT.x, startT.y) + "|" + startArm;
      t = nach(startT, startArm);
      ein = GEGEN[startArm];
    } else {
      t = startT;
      ein = GEGEN[t.arme[0]];
    }
    let endRefKey = null;
    for (;;) {
      if (!t) {
        errors.push("Ein Gleis endet ohne Prellbock.");
        break;
      }
      if (t.art === "weiche" || t.art === "kreuzung") {
        if (!t.arme.includes(ein)) errors.push(`Kachel ${t.x},${t.y}: passt nicht zum Gleis davor.`);
        teile.push({ pts: armStueck(t, ein).slice().reverse(), n: ARM, key: "" });
        b = kid(t);
        besucht.add(k(t.x, t.y) + "|" + ein);
        endRefKey = k(t.x, t.y) + "|" + ein;
        break;
      }
      if (!istGleis(t)) {
        errors.push(`Kachel ${t.x},${t.y}: hier fehlt ein Gleis.`);
        break;
      }
      if (besucht.has(k(t.x, t.y))) break;
      if (t.art === "gleis" && !t.arme.includes(ein)) {
        errors.push(`Kachel ${t.x},${t.y}: passt nicht zum Gleis davor.`);
        break;
      }
      besucht.add(k(t.x, t.y));
      let aus, stueck;
      if (t.art === "ende") {
        const E = kante(form, t, t.arme[0]),
          Gg = kante(form, t, GEGEN[t.arme[0]]);
        stueck = ein === t.arme[0] ? [E, Gg] : [Gg, E];
        aus = ein === t.arme[0] ? null : t.arme[0];
      } else {
        aus = t.arme.find(x => x !== ein);
        stueck = weg(form, t, ein, aus);
      }
      teile.push({
        pts: stueck,
        n: FELDER,
        key: bhfKey(t),
        station: t.bahnhof,
        gleis: t.gleis,
        kurve: t.art === "gleis" && GEGEN[ein] !== aus,
        tunnel: !!t.tunnel
      });
      if (aus == null) break;
      ein = GEGEN[aus];
      t = nach(t, aus);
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
  /* 1. Von jedem Knoten-Arm aus */
  for (const t of Object.values(T))
    if (t.art === "weiche" || t.art === "kreuzung")
      for (const a of t.arme) if (!besucht.has(k(t.x, t.y) + "|" + a)) (besucht.add(k(t.x, t.y) + "|" + a), kette(t, a, true));
  /* 2. Von Enden aus, die noch nicht erreicht wurden */
  for (const t of Object.values(T)) if (t.art === "ende" && !besucht.has(k(t.x, t.y))) kette(t, null, false);
  /* Knoten mit Referenzen */
  const kn = {};
  for (const [id, d] of Object.entries(knoten)) {
    const [x, y] = id.slice(1).split("_").map(Number),
      ref = a => endRef[k(x, y) + "|" + a];
    if (d.pairsArme) kn[id] = { pos: d.pos, pairs: d.pairsArme.map(([a, b]) => [ref(a), ref(b)].map(r => r && r.split(".")[0])) };
    else kn[id] = { pos: d.pos, stem: (ref(d.stemArm) || "").split(".")[0], branches: d.branchArme.map(a => (ref(a) || "").split(".")[0]) };
  }
  /* Grösse */
  const alle = Object.values(T).map(t => mitte(form, t));
  /* Ausschnitt: alle Kacheln mit einem Rand von einer halben Kachel (für Namen und Signale) */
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

/* Ein Form-Level in ein Bahnwelt-Level umwandeln.
   lv: { form, name, story, kacheln | abschnitte, zuege: [{ id, typ, start, ziel, halte, ab, wunsch }], deco? } */
export function formLevel(lv) {
  const form = lv.form,
    kacheln = form === "strecke" ? streckeZuKacheln(lv.abschnitte) : lv.kacheln,
    netz = netzAusKacheln(form === "waben" ? "waben" : "kachel", kacheln),
    R = REGELN.fein,
    errors = netz.errors.slice();
  const statGl = {};
  Object.entries(netz.tracks).forEach(([id, t]) => t.bahnhof && (statGl[t.station] = statGl[t.station] || []).push(id));
  const besetzt = new Set();
  const trains = (lv.zuege || []).map(z => {
    const tr = { id: z.id, typ: z.typ, len: R.len[z.typ] || 5, ab: z.ab || 0, ziel: z.ziel, halte: (z.halte || []).slice() };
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
    kacheln,
    deco: { namen, ...(lv.deco || {}) },
    trains,
    start: 480,
    errors
  };
}
export { teil, plen };
