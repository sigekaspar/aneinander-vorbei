/* Bahnwelt · Gleise im Stil eines Gleisplans: Schotterbett, Schwellen und zwei Schienen.
   Ecken werden gerundet, Weichen bekommen Bögen statt Knicke. Gleiche Zeichnung für Bahnwelt und Gesamtmodus. */
import * as B from "../engine/bahn.js";
import { el } from "./pen.js";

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

/* Zug zeichnen: ein Wagen pro Feld, mit Lücke dazwischen; der erste Wagen (Lok) hat eine runde Nase vorne.
   wagen: Liste von Linienzügen, von der Spitze nach hinten, jeweils in Fahrtrichtung (vorne zuerst) */
export function zug(parent, wagen, farbe, o = {}) {
  const lk = 0.9;
  wagen.forEach((pts, k) => {
    const L0 = B.plen(pts);
    if (L0 < 1.6) return;
    const s = B.subpath(pts, k === 0 && !o.ohneNase ? lk + 2.6 : lk, L0 - lk);
    if (k === 0 && !o.ohneNase) {
      /* Nase: runde Spitze vorne */
      const q = B.at(pts, lk + 2.6);
      el("circle", { cx: q.p[0], cy: q.p[1], r: 3.5, fill: farbe, stroke: "#1d1d1d", "stroke-width": 0.7 }, parent);
    }
    el("path", { d: P(s), fill: "none", stroke: "#1d1d1d", "stroke-width": 7, "stroke-linejoin": "round" }, parent);
    const innen = B.subpath(pts, k === 0 && !o.ohneNase ? lk + 2.6 : lk + 0.7, L0 - lk - 0.7);
    el("path", { d: P(innen), fill: "none", stroke: farbe, "stroke-width": 5.6, "stroke-linejoin": "round" }, parent);
    /* Wagen von oben wie die Fahrzeuge der Strasse: Dach, Fenster an beiden Seiten, beim Güterzug die Ladung */
    const gueter = /Güter|Kies/i.test(o.typ || "");
    if (gueter && !(k === 0 && !o.ohneNase)) {
      el("path", { d: P(innen), fill: "none", stroke: "#8a7a62", "stroke-width": 3.4, "stroke-linejoin": "round" }, parent);
      el(
        "path",
        { d: P(innen), fill: "none", stroke: "#6d5f4a", "stroke-width": 3.4, "stroke-dasharray": "0.5 1.6", "stroke-linejoin": "round" },
        parent
      );
    } else {
      el(
        "path",
        { d: P(innen), fill: "none", stroke: "#fff", "stroke-width": 1.6, "stroke-opacity": 0.35, "stroke-linejoin": "round" },
        parent
      );
      for (const d of [-2.1, 2.1])
        el(
          "path",
          {
            d: P(versetzt(innen, d)),
            fill: "none",
            stroke: "#e8f4ff",
            "stroke-width": 0.9,
            "stroke-dasharray": "1.9 1.1",
            "stroke-linejoin": "round"
          },
          parent
        );
    }
    if (k === 0 && !o.ohneNase) {
      /* Führerstand: Frontscheibe dunkel */
      const q = B.at(pts, lk + 3.2),
        d = q.d || [1, 0],
        nx = -d[1],
        ny = d[0];
      el(
        "line",
        {
          x1: q.p[0] + nx * 2.4,
          y1: q.p[1] + ny * 2.4,
          x2: q.p[0] - nx * 2.4,
          y2: q.p[1] - ny * 2.4,
          stroke: "#2c3e50",
          "stroke-width": 1.3,
          "stroke-linecap": "round"
        },
        parent
      );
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
