/* Bahnwelt · Gleise im Stil eines Gleisplans: Schotterbett, Schwellen und zwei Schienen.
   Ecken werden gerundet, Weichen bekommen Bögen statt Knicke. Gleiche Zeichnung für Bahnwelt und Gesamtmodus. */
import * as B from "../engine/bahn.js";
import { el, hatch, hatchBereit } from "./pen.js";

export const SCHOTTER = "#e6e0d3",
  KURVE = "#f6d29a",
  TUNNEL = "#6a6a6a",
  STADT = "#d9d9d9";
const RAND = "#b9ad97",
  SCHWELLE = "#a8957a",
  SCHIENE = "#3a3a3a";

export const P = pts => "M" + pts.map(p => p[0].toFixed(2) + "," + p[1].toFixed(2)).join(" L");
const norm = v => {
  const l = Math.hypot(v[0], v[1]) || 1;
  return [v[0] / l, v[1] / l];
};

/* Ecken eines Linienzugs abrunden (Radius r), Endpunkte bleiben */
export function rund(pts, r = 7) {
  if (pts.length < 3) return pts.map(p => p.slice());
  const out = [pts[0].slice()];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1],
      b = pts[i],
      c = pts[i + 1],
      la = Math.hypot(b[0] - a[0], b[1] - a[1]),
      lc = Math.hypot(c[0] - b[0], c[1] - b[1]),
      k = Math.min(r, la / 2, lc / 2),
      p0 = [b[0] + ((a[0] - b[0]) * k) / la, b[1] + ((a[1] - b[1]) * k) / la],
      p1 = [b[0] + ((c[0] - b[0]) * k) / lc, b[1] + ((c[1] - b[1]) * k) / lc];
    for (let s = 0; s <= 8; s++) {
      const t = s / 8,
        u = 1 - t;
      out.push([u * u * p0[0] + 2 * u * t * b[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * b[1] + t * t * p1[1]]);
    }
  }
  out.push(pts[pts.length - 1].slice());
  return out;
}

/* Bogen von p0 (Richtung t0) nach p1 (dort ankommend in Richtung t1) */
export function bogen(p0, t0, p1, t1) {
  const d = [p1[0] - p0[0], p1[1] - p0[1]],
    a0 = Math.max(0, d[0] * t0[0] + d[1] * t0[1]) * 0.5,
    a1 = Math.max(0, d[0] * t1[0] + d[1] * t1[1]) * 0.5,
    c0 = [p0[0] + t0[0] * a0, p0[1] + t0[1] * a0],
    c1 = [p1[0] - t1[0] * a1, p1[1] - t1[1] * a1],
    out = [];
  for (let s = 0; s <= 16; s++) {
    const t = s / 16,
      u = 1 - t;
    out.push([
      u * u * u * p0[0] + 3 * u * u * t * c0[0] + 3 * u * t * t * c1[0] + t * t * t * p1[0],
      u * u * u * p0[1] + 3 * u * u * t * c0[1] + 3 * u * t * t * c1[1] + t * t * t * p1[1]
    ]);
  }
  return out;
}

/* Gezeichnete Form des Netzes: gerundete Gleise und Bögen von jedem Knoten zu seinen Nachbarn.
   Liefert { sp: {gleis: pts}, at(tid, s) → Punkt auf dem gerundeten Gleis (s auf dem Originalgleis),
   sub(tid, s0, s1), arm: {knoten: {nachbar: pts vom Knoten weg}} } */
export function form(L) {
  const sp = {},
    fak = {};
  for (const [id, t] of Object.entries(L.tracks)) {
    sp[id] = rund(t.pts);
    fak[id] = B.plen(sp[id]) / (B.plen(t.pts) || 1);
  }
  /* Ende eines Gleises / Knotens zum Nachbarn r, von Knoten kid aus gesehen: Punkt und Richtung ins Gleis */
  const ziel = (kid, r) => {
    if (L.knoten[r]) return { p: L.knoten[r].pos, knoten: r };
    const t = L.tracks[r],
      pts = sp[r];
    if (!t) return null;
    if (t.a === kid) return { p: pts[0], d: B.at(pts, 0.01).d };
    const q = B.at(pts, B.plen(pts) - 0.01);
    return { p: pts[pts.length - 1], d: [-q.d[0], -q.d[1]] };
  };
  const roh = {};
  for (const [kid, k] of Object.entries(L.knoten)) {
    const pos = k.pos,
      dir = r => {
        const z = ziel(kid, r);
        return z ? norm([z.p[0] - pos[0], z.p[1] - pos[1]]) : [1, 0];
      };
    const t = {};
    if (k.pairs)
      for (const [x, y] of k.pairs) {
        const dx = dir(x),
          dy = dir(y),
          m = norm([dx[0] - dy[0], dx[1] - dy[1]]);
        t[x] = m;
        t[y] = [-m[0], -m[1]];
      }
    else {
      /* Stamm geht gerade weg, die Zweige starten in der Gegenrichtung und biegen dann ab */
      const m = dir(k.stem);
      t[k.stem] = m;
      for (const b of k.branches) t[b] = [-m[0], -m[1]];
    }
    roh[kid] = t;
  }
  const arm = {};
  for (const [kid, k] of Object.entries(L.knoten)) {
    arm[kid] = {};
    for (const [r, t0] of Object.entries(roh[kid])) {
      const z = ziel(kid, r);
      if (!z) continue;
      const t1 = z.knoten ? (roh[z.knoten][kid] || t0).map(v => -v) : z.d;
      arm[kid][r] = bogen(k.pos, t0, z.p, t1);
    }
  }
  const at = (tid, s) => B.at(sp[tid], s * fak[tid]);
  const sub = (tid, s0, s1) => B.subpath(sp[tid], s0 * fak[tid], s1 * fak[tid]);
  return { sp, at, sub, arm };
}

/* Punkte entlang eines Linienzugs, seitlich um off verschoben */
function versetzt(pts, off, step = 1.2) {
  const L0 = B.plen(pts),
    n = Math.max(1, Math.ceil(L0 / step)),
    out = [];
  for (let k = 0; k <= n; k++) {
    const q = B.at(pts, Math.min((L0 * k) / n, L0 - 0.001));
    out.push([q.p[0] - q.d[1] * off, q.p[1] + q.d[0] * off]);
  }
  return out;
}

/* Ein Gleis zeichnen: Schotter (farbig für Zonen), Schwellen, Schienen. bett = Farbe des Schotters */
export function gleis(parent, pts, o = {}) {
  const L0 = B.plen(pts);
  if (L0 < 0.5) return;
  const bett = o.bett || SCHOTTER,
    w = o.breite || 8.4,
    tunnel = bett === TUNNEL;
  if (!o.ohneBett) {
    if (!o.ohneRand) el("path", { d: P(pts), fill: "none", stroke: RAND, "stroke-width": w + 0.8, "stroke-linejoin": "round" }, parent);
    el("path", { d: P(pts), fill: "none", stroke: bett, "stroke-width": w, "stroke-linejoin": "round" }, parent);
  }
  if (o.nurBett) return;
  const g = el("g", {}, parent),
    n = Math.max(1, Math.round(L0 / 2.4));
  let d = "";
  for (let k = 0; k < n; k++) {
    const q = B.at(pts, (L0 * (k + 0.5)) / n),
      nx = -q.d[1] * 3.4,
      ny = q.d[0] * 3.4;
    d += `M${(q.p[0] + nx).toFixed(2)},${(q.p[1] + ny).toFixed(2)} L${(q.p[0] - nx).toFixed(2)},${(q.p[1] - ny).toFixed(2)}`;
  }
  el("path", { d, stroke: tunnel ? "#8a8a8a" : SCHWELLE, "stroke-width": 0.9 }, g);
  for (const s of [-1.9, 1.9])
    el("path", { d: P(versetzt(pts, s)), fill: "none", stroke: tunnel ? "#cfcfcf" : SCHIENE, "stroke-width": 0.6 }, g);
}

/* Feldgrenzen: kurzer Strich quer über das Gleis bei Bogenlänge s */
export function grenze(parent, q, farbe = "#2a2a2a") {
  const nx = -q.d[1],
    ny = q.d[0];
  el(
    "line",
    { x1: q.p[0] + nx * 5.6, y1: q.p[1] + ny * 5.6, x2: q.p[0] - nx * 5.6, y2: q.p[1] - ny * 5.6, stroke: "#fff", "stroke-width": 1.6 },
    parent
  );
  el(
    "line",
    { x1: q.p[0] + nx * 5.6, y1: q.p[1] + ny * 5.6, x2: q.p[0] - nx * 5.6, y2: q.p[1] - ny * 5.6, stroke: farbe, "stroke-width": 0.5 },
    parent
  );
}

/* Ganzes Netz zeichnen (ohne Signale/Weichen): Bögen zu den Knoten, Gleise mit Feldgrenzen, Zonen, Tunnelportale, Prellböcke */
export function netz(parent, L, F, o = {}) {
  const farbe = z => (z === "tunnel" ? TUNNEL : z === "stadt" ? STADT : KURVE);
  /* Erst alle Schotterbetten (Rand, dann Fläche), dann alle Schienen: So liegen an Weichen und Kreuzungen
     die Schienen beider Wege sichtbar übereinander, statt dass ein Bett das andere Gleis zudeckt. */
  const wege = [];
  for (const [kid, a] of Object.entries(F.arm)) for (const [r, pts] of Object.entries(a)) if (!L.knoten[r] || kid < r) wege.push(pts);
  for (const tid of Object.keys(L.tracks)) wege.push(F.sp[tid]);
  for (const pts of wege)
    if (B.plen(pts) >= 0.5) el("path", { d: P(pts), fill: "none", stroke: RAND, "stroke-width": 9.2, "stroke-linejoin": "round" }, parent);
  for (const pts of wege) gleis(parent, pts, { nurBett: true, ohneRand: true });
  for (const [tid, t] of Object.entries(L.tracks)) {
    const L0 = B.plen(t.pts);
    for (const [i0, i1, z] of t.zones || [])
      gleis(parent, F.sub(tid, (L0 * i0) / t.n, (L0 * (i1 + 1)) / t.n), { bett: farbe(z), nurBett: true, ohneRand: true });
  }
  for (const pts of wege) gleis(parent, pts, { ohneBett: true });
  for (const [tid, t] of Object.entries(L.tracks)) {
    const pts = F.sp[tid],
      L0 = B.plen(t.pts);
    for (const [i0, i1, z] of t.zones || [])
      if (z === "tunnel") gleis(parent, F.sub(tid, (L0 * i0) / t.n, (L0 * (i1 + 1)) / t.n), { bett: TUNNEL, ohneBett: true });
    for (let k = 1; k < t.n; k++) grenze(parent, F.at(tid, (L0 * k) / t.n));
    for (const [i0, i1, z] of t.zones || [])
      if (z === "tunnel")
        for (const s of [(L0 * i0) / t.n, (L0 * (i1 + 1)) / t.n]) {
          const q = F.at(tid, Math.min(Math.max(s, 0.01), L0 - 0.01)),
            nx = -q.d[1],
            ny = q.d[0];
          el(
            "line",
            {
              x1: q.p[0] + nx * 7,
              y1: q.p[1] + ny * 7,
              x2: q.p[0] - nx * 7,
              y2: q.p[1] - ny * 7,
              stroke: "#3a3a3a",
              "stroke-width": 2.4,
              "stroke-linecap": "round"
            },
            parent
          );
        }
    for (const [e, nb] of [
      ["a", t.a],
      ["b", t.b]
    ])
      if (nb === null) {
        const q = e === "a" ? B.at(pts, 0.01) : B.at(pts, B.plen(pts) - 0.01),
          d = e === "a" ? q.d : [-q.d[0], -q.d[1]],
          p = e === "a" ? pts[0] : pts[pts.length - 1],
          nx = -d[1],
          ny = d[0];
        el(
          "line",
          {
            x1: p[0] + nx * 4.6,
            y1: p[1] + ny * 4.6,
            x2: p[0] - nx * 4.6,
            y2: p[1] - ny * 4.6,
            stroke: "#c0392b",
            "stroke-width": 2.4,
            "stroke-linecap": "round"
          },
          parent
        );
        if (o.gleisNr && t.gleis) o.gleisNr(p, d, t.gleis);
      }
  }
}

/* Zug zeichnen im Strich der Strassenfahrzeuge (Wunsch 15.12.2026): dünne schwarze Kontur, weisse Fläche,
   Farbe als Filzstift-Schraffur, Fenster, Türen, Dachausrüstung – so lässt er sich auch ausmalen.
   wagen: Liste von Linienzügen, von der Spitze nach hinten, jeweils in Fahrtrichtung (vorne zuerst).
   o: { typ: "IC" | "Regio" | "Güterzug", ohneNase, ladung: ["container" | "kies" | "tank" | "holz" | "autos"] } */
const INK = "#1d1d1d",
  GLAS = "#e8f4ff";
/* Linienzug mit veränderlicher Breite: Punkte links (−) und rechts (+) */
function band(pts, breite, step = 0.8) {
  const L0 = B.plen(pts),
    n = Math.max(2, Math.ceil(L0 / step)),
    li = [],
    re = [];
  for (let k = 0; k <= n; k++) {
    const s = Math.min((L0 * k) / n, L0 - 0.001),
      q = B.at(pts, s),
      w = breite(s, L0);
    li.push([q.p[0] + q.d[1] * w, q.p[1] - q.d[0] * w]);
    re.push([q.p[0] - q.d[1] * w, q.p[1] + q.d[0] * w]);
  }
  return { li, re };
}
const zu = (li, re) => P(li.concat(re.slice().reverse())) + " Z";
/* Viereck entlang der Mitte von sA bis sB, seitlich von oA bis oB */
function streifen(pts, sA, sB, oA, oB) {
  const sp = B.subpath(pts, Math.max(0, sA), Math.min(B.plen(pts), sB));
  return zu(versetzt(sp, oA, 0.6), versetzt(sp, oB, 0.6));
}
export function zug(parent, wagen, farbe, o = {}) {
  const typ = o.typ || "",
    gueter = /Güter|Kies/i.test(typ),
    ic = typ === "IC",
    W = 3.5,
    LUECKE = 0.7,
    NASE = 3.2,
    ladung = o.ladung && o.ladung.length ? o.ladung : /Kies/i.test(typ) ? ["kies"] : ["container", "kies", "tank"];
  const pfad = (d, a) => el("path", { d, ...a }, parent);
  wagen.forEach((pts0, k) => {
    const L0 = B.plen(pts0);
    if (L0 < 2) return;
    const pts = B.subpath(pts0, LUECKE, L0 - LUECKE),
      L = B.plen(pts),
      lok = k === 0 && !o.ohneNase,
      /* Personenzüge haben hinten einen Steuerwagen (auch mit Nase) */
      steuer = !gueter && k === wagen.length - 1 && wagen.length > 1 && !o.ohneNase,
      guterWagen = gueter && !lok;
    /* Umriss: vorne (und beim Steuerwagen hinten) gerundete Nase */
    const breite = (s, Lg) => {
      const r = Math.min(NASE, Lg / 3);
      let f = 1;
      if (lok && s < r) f = 0.45 + 0.55 * Math.sqrt(s / r);
      if (steuer && Lg - s < r) f = 0.45 + 0.55 * Math.sqrt((Lg - s) / r);
      return W * f;
    };
    const { li, re } = band(pts, breite),
      d = zu(li, re);
    /* weisse Fläche, Farbe als Schraffur leicht daneben (wie die Autos), darüber die Kontur */
    pfad(d, { fill: "#fff" });
    if (hatchBereit())
      hatch(parent, "path", [d], guterWagen ? "#9a8a70" : farbe, { gap: 1.05, fw: 0.9, off: 0.35, rough: 0.15, ang: -40, seed: 17 + k });
    else pfad(d, { fill: farbe, "fill-opacity": 0.35 });
    pfad(d, { fill: "none", stroke: INK, "stroke-width": 0.55, "stroke-linejoin": "round" });
    const glas = (sA, sB, oA, oB, sw = 0.3) => pfad(streifen(pts, sA, sB, oA, oB), { fill: GLAS, stroke: INK, "stroke-width": sw });
    const strich = (sA, sB, off, a = {}) =>
      pfad(P(versetzt(B.subpath(pts, Math.max(0, sA), Math.min(L, sB)), off, 0.6)), {
        fill: "none",
        stroke: INK,
        "stroke-width": 0.3,
        ...a
      });
    const quer = (s, o1, o2, a = {}) => {
      const q = B.at(pts, Math.max(0, Math.min(L - 0.01, s)));
      pfad(
        P([
          [q.p[0] + q.d[1] * o1, q.p[1] - q.d[0] * o1],
          [q.p[0] + q.d[1] * o2, q.p[1] - q.d[0] * o2]
        ]),
        {
          stroke: INK,
          "stroke-width": 0.35,
          "stroke-linecap": "round",
          ...a
        }
      );
    };
    /* Stromabnehmer: Raute auf dem Dach */
    const pantograph = s => {
      const q = B.at(pts, Math.min(L - 0.01, s)),
        n = [q.d[1], -q.d[0]],
        P0 = (a, b) => [q.p[0] + q.d[0] * a + n[0] * b, q.p[1] + q.d[1] * a + n[1] * b];
      pfad(P([P0(-1.3, 0), P0(0, -1.8), P0(1.3, 0), P0(0, 1.8), P0(-1.3, 0)]), { fill: "none", stroke: INK, "stroke-width": 0.35 });
      pfad(P([P0(0, -2.3), P0(0, 2.3)]), { stroke: INK, "stroke-width": 0.5, "stroke-linecap": "round" });
    };
    if (lok || steuer) {
      /* Führerstand: Frontscheibe quer */
      const s = lok ? 1.1 : L - 2.3;
      glas(s, s + 1.2, -W * 0.72, W * 0.72, 0.35);
      /* Scheinwerfer */
      const sv = lok ? 0.35 : L - 0.35;
      for (const sd of [-1, 1]) {
        const q = B.at(pts, sv);
        el(
          "circle",
          {
            cx: q.p[0] + q.d[1] * sd * W * 0.32,
            cy: q.p[1] - q.d[0] * sd * W * 0.32,
            r: 0.38,
            fill: "#fff3a0",
            stroke: INK,
            "stroke-width": 0.2
          },
          parent
        );
      }
    }
    if (lok && gueter) {
      /* Güterlok: zweiter Führerstand hinten, Lüftergitter, zwei Stromabnehmer */
      glas(L - 2.3, L - 1.1, -W * 0.72, W * 0.72, 0.35);
      for (let s = 4; s < L - 4; s += 1.1) quer(s, -W * 0.45, W * 0.45, { "stroke-width": 0.25 });
      pantograph(L * 0.25);
      pantograph(L * 0.75);
    } else if (!guterWagen) {
      /* Personenwagen: Fenster an beiden Seiten, Türen, Dach */
      const a0 = lok ? 3.4 : 1.4,
        a1 = steuer ? L - 3.4 : L - 1.4;
      const tuer = [a0 + 0.3, a1 - 1.3];
      for (const t of tuer) for (const sd of [-1, 1]) quer(t + 0.5, sd * (W - 0.05), sd * (W - 1), { "stroke-width": 0.9, stroke: "#555" });
      const fl = ic ? 2.2 : 2.6,
        gap = ic ? 0.7 : 0.9;
      for (let s = a0 + 1.8; s + fl < a1 - 1.6; s += fl + gap) for (const sd of [-1, 1]) glas(s, s + fl, sd * (W - 0.55), sd * (W - 1.45));
      /* Dach: IC Doppelstock mit zwei Dachkanten, Regio mit Klimagerät */
      if (ic) {
        strich(a0, a1, 1.1);
        strich(a0, a1, -1.1);
      } else pfad(streifen(pts, L / 2 - 2, L / 2 + 2, -1, 1), { fill: "#f4f4f4", stroke: INK, "stroke-width": 0.3 });
      if (lok) pantograph(Math.min(L - 3, 6.5));
    } else {
      /* Güterwagen nach Ladung */
      const art = ladung[(k - 1) % ladung.length],
        i0 = 1.2,
        i1 = L - 1.2;
      if (art === "kies") {
        pfad(streifen(pts, i0, i1, -W + 0.8, W - 0.8), { fill: "#e9dfc9", stroke: INK, "stroke-width": 0.35 });
        for (let s = i0 + 0.6; s < i1 - 0.3; s += 0.9)
          for (const off of [-1.6, -0.2, 1.2]) {
            const q = B.at(pts, s + (off > 0 ? 0.35 : 0)),
              x = q.p[0] + q.d[1] * off,
              y = q.p[1] - q.d[0] * off;
            el("circle", { cx: x, cy: y, r: 0.28, fill: "#8a7a62" }, parent);
          }
      } else if (art === "tank") {
        const { li: tl, re: tr } = band(
          B.subpath(pts, i0, i1),
          (s, Lg) => (W - 0.9) * (s < 1.6 ? 0.6 + 0.4 * Math.sqrt(s / 1.6) : Lg - s < 1.6 ? 0.6 + 0.4 * Math.sqrt((Lg - s) / 1.6) : 1)
        );
        pfad(zu(tl, tr), { fill: "#f7f7f7", stroke: INK, "stroke-width": 0.35 });
        for (const f of [0.33, 0.66]) quer(i0 + (i1 - i0) * f, -(W - 0.9), W - 0.9);
        const q = B.at(pts, L / 2);
        el("circle", { cx: q.p[0], cy: q.p[1], r: 0.9, fill: "#fff", stroke: INK, "stroke-width": 0.3 }, parent);
      } else if (art === "holz") {
        for (const off of [-1.6, 0, 1.6]) strich(i0, i1, off, { "stroke-width": 1.2, stroke: "#b07a43" });
        for (const off of [-1.6, 0, 1.6]) strich(i0, i1, off, { "stroke-width": 0.25 });
      } else if (art === "autos") {
        /* Autotransport: drei Autos von oben */
        const n = 3,
          l = (i1 - i0) / n;
        for (let a = 0; a < n; a++) {
          const s0 = i0 + a * l + 0.4,
            s1 = i0 + (a + 1) * l - 0.4;
          pfad(streifen(pts, s0, s1, -W + 1, W - 1), { fill: ["#ff5a4e", "#3aa0ff", "#ffd23a"][a], stroke: INK, "stroke-width": 0.35 });
          glas(s0 + l * 0.55, s0 + l * 0.75, -W + 1.5, W - 1.5, 0.25);
        }
      } else {
        /* Container: zwei Kisten mit Rippen */
        const m = (i0 + i1) / 2;
        for (const [a, b] of [
          [i0, m - 0.3],
          [m + 0.3, i1]
        ]) {
          pfad(streifen(pts, a, b, -W + 0.6, W - 0.6), { fill: "#fff", stroke: INK, "stroke-width": 0.35 });
          for (let s = a + 0.8; s < b - 0.4; s += 0.8) quer(s, -W + 0.9, W - 0.9, { "stroke-width": 0.2 });
        }
      }
    }
  });
}
/* Kachel- oder Wabenraster unter den Gleisen (Formen «kachel» und «waben»): jede belegte Kachel/Wabe hell mit Rand,
   dazu die leeren Nachbarn ganz blass, damit man das Raster sieht. Bei «strecke» ein Wiesenband. */
export function raster(parent, L, mitte, K) {
  if (!L.kacheln || !L.form) return;
  if (L.form === "strecke") return;
  const H = Math.sqrt(3) / 2,
    belegt = new Set(L.kacheln.map(t => t.x + "," + t.y)),
    form = L.form;
  const umriss = t => {
    const [cx, cy] = mitte(form, t);
    if (form === "waben") {
      const r = K / 2 / H;
      return Array.from({ length: 6 }, (_, k) => {
        const a = (Math.PI / 3) * k + Math.PI / 6;
        return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      });
    }
    return [
      [cx - K / 2, cy - K / 2],
      [cx + K / 2, cy - K / 2],
      [cx + K / 2, cy + K / 2],
      [cx - K / 2, cy + K / 2]
    ];
  };
  const xs = L.kacheln.map(t => t.x),
    ys = L.kacheln.map(t => t.y);
  for (let y = Math.min(...ys) - 1; y <= Math.max(...ys) + 1; y++)
    for (let x = Math.min(...xs) - 2; x <= Math.max(...xs) + 1; x++) {
      const t = { x, y },
        c = mitte(form, t);
      const o = L.origin || [0, 0];
      if (c[0] < o[0] - K || c[1] < o[1] - K || c[0] > o[0] + L.size[0] + K || c[1] > o[1] + L.size[1] + K) continue;
      const on = belegt.has(x + "," + y);
      el(
        "polygon",
        {
          points: umriss(t)
            .map(p => p.map(v => v.toFixed(1)).join(","))
            .join(" "),
          fill: on ? "#fbfaf6" : "none",
          stroke: on ? "#cfc8b8" : "#ece8df",
          "stroke-width": on ? 0.7 : 0.5
        },
        parent
      );
    }
}
