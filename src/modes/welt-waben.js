/* Zeichnung einer Wabenwelt («form: wabe» in der Kachelwelt, Reale Welt 2): Boden, Seen, Flüsse, Strassen, Gleise, Flugplätze,
   Tunnel, Brücken, Luftwege und Orte. Gleiche Farben und Striche wie die Kachelkarte. Alles Gleichartige wird zu EINER Linie
   zusammengefasst: so bleibt auch eine Karte mit über 4000 Waben auf dem Handy flüssig.
   S_: Brücke zum Spielzustand wie in welt-karte.js. */
import {
  DIR,
  EBENEN,
  STREETS,
  UV,
  OPP,
  WABE_R,
  bogen,
  center,
  draussen,
  edgeMid,
  kartenMass,
  railArms,
  seiten,
  waterArms
} from "../engine/welt.js";
import { ROAD as ROADC } from "../draw/pen.js";
import { andreas, crossingGeo, GAUGE, PISTE_B } from "./welt-hilfen.js";
import { makeLandschaft } from "./welt-landschaft.js";
const f1 = z => z.toFixed(1),
  pt = p => f1(p[0]) + " " + f1(p[1]),
  poly = P => "M" + P.map(pt).join("L") + "Z";
/* Farbe der Feld- und Bergwege */
export const KIES = "#e9dcbd";
/* Wie dicht stehen Häuser an der Strasse? In den Ortschaften überall, draussen selten (für Draufsicht und 3D gleich) */
export function hausSeiten(Wd) {
  const orte = Object.values(Wd.places)
      .filter(p => p.kind === "ort")
      .map(p => [center({ x: p.x, y: p.y, wabe: true }), p]),
    belegt = new Set(orte.map(([, p]) => p.x + "," + p.y + p.side)),
    zufall = (x, y, k) => {
      const h = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453;
      return h - Math.floor(h);
    },
    out = [];
  Object.values(Wd.tiles).forEach(t => {
    if (t.type !== "strasse" || t.rail) return;
    const c = center(t),
      d = Math.min(...orte.map(([o]) => Math.hypot(o[0] - c[0], o[1] - c[1]))),
      dicht = d < 170 ? 1 : d < 330 ? 0.6 : t.kind === "kiesweg" || t.kind === "autostrasse" ? 0.04 : 0.16;
    seiten(Wd).forEach((s, k) => {
      if (t.arms.includes(s) || belegt.has(t.x + "," + t.y + s) || zufall(t.x, t.y, k) > dicht) return;
      const breit = STREETS[t.kind].w / 2;
      if (breit > 40) return;
      /* zwischen zwei Strassenarmen ist nur Platz, wenn sie nicht direkt daneben liegen */
      const eng = t.arms.some(a => UV[a][0] * UV[s][0] + UV[a][1] * UV[s][1] > 0.4);
      out.push({
        x: c[0] + UV[s][0] * (eng ? 64 : 58),
        y: c[1] + UV[s][1] * (eng ? 64 : 58),
        dir: UV[s],
        klein: eng,
        z: zufall(t.y, t.x, k + 9)
      });
    });
  });
  return out;
}
export const wabenEcken = ([x, y], r = WABE_R) =>
  [0, 1, 2, 3, 4, 5].map(k => {
    const a = ((60 * k - 90) * Math.PI) / 180;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  });
/* Weg von Seite e nach x (oder zur Mitte), o = Abstand nach rechts. Die Enden stehen ein wenig über, damit zwischen zwei Waben keine Ritze bleibt. */
export function pfad(t, e, x, o = 0, ueber = 0.6) {
  const n = d => [-UV[d][1] * o, UV[d][0] * o],
    a = edgeMid(t, e),
    na = n(OPP[e]),
    A = [a[0] + na[0], a[1] + na[1]],
    A0 = [A[0] + UV[e][0] * ueber, A[1] + UV[e][1] * ueber];
  if (!x) {
    const c = center(t);
    return `M${pt(A0)}L${pt([c[0] + na[0], c[1] + na[1]])}`;
  }
  const b = edgeMid(t, x),
    nb = n(x),
    B = [b[0] + nb[0], b[1] + nb[1]],
    B1 = [B[0] + UV[x][0] * ueber, B[1] + UV[x][1] * ueber];
  if (OPP[e] === x) return `M${pt(A0)}L${pt(B1)}`;
  const { R, da } = bogen(t, e, x),
    r = R - Math.sign(da) * o;
  return `M${pt(A0)}L${pt(A)}A${f1(r)} ${f1(r)} 0 0 ${da > 0 ? 1 : 0} ${pt(B)}L${pt(B1)}`;
}
/* Sammelt Linien gleicher Art und zeichnet sie als eine einzige */
function sammler(S_, g) {
  const M = new Map();
  return {
    add(k, d, a) {
      if (!M.has(k)) M.set(k, { a, d: [] });
      M.get(k).d.push(d);
    },
    fertig() {
      [...M.keys()].sort().forEach(k => {
        const { a, d } = M.get(k);
        S_.el("path", { fill: "none", ...a, d: d.join("") }, g);
      });
    }
  };
}
/* Runde Seeufer: ein Ring aus Punkten pro See (auch für die 3D-Ansicht) */
export function seeUmriss(Wd) {
  /* Umriss aller Seewaben: Kanten zum Land aneinanderhängen, die Mitten der Kanten verbinden und abrunden */
  const next = new Map(),
    key = p => Math.round(p[0]) + "," + Math.round(p[1]);
  Object.values(Wd.tiles)
    .filter(t => t.see)
    .forEach(t => {
      const E = wabenEcken(center(t));
      /* Kante k → k+1 liegt an der Seite A B C D F G */
      seiten(Wd).forEach((d, k) => {
        const n = Wd.tiles[t.x + DIR[d][0] + "," + (t.y + DIR[d][1])];
        if (!n || !n.see) next.set(key(E[k]), [E[k], E[(k + 1) % 6]]);
      });
    });
  const ringe = [];
  while (next.size) {
    const start = next.keys().next().value,
      P = [];
    let k = start;
    while (next.has(k)) {
      const [a, b] = next.get(k);
      next.delete(k);
      P.push(a);
      k = key(b);
    }
    ringe.push(P);
  }
  const rund = P =>
    P.flatMap((p, i) => {
      const q = P[(i + 1) % P.length];
      return [
        [p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25],
        [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]
      ];
    });
  const mitte = P => P.map((p, i) => [(p[0] + P[(i + 1) % P.length][0]) / 2, (p[1] + P[(i + 1) % P.length][1]) / 2]);
  return ringe.map(P => rund(rund(rund(mitte(P)))));
}
export function makeWaben(S_) {
  const { el, C, T, Wd, OPP: OP, STREETS } = S_,
    alle = eb => (eb ? Object.values((Wd.ebenen || {})[eb] || {}) : Object.values(Wd.tiles)),
    nb = (t, d) => S_.tileAt(Wd, t.x + DIR[d][0], t.y + DIR[d][1]),
    B = S_.MASSE.WASSER,
    breite = (t, d) => STREETS[S_.E.armKind(t, d)].w,
    grad = d => (Math.atan2(UV[d][1], UV[d][0]) * 180) / Math.PI;
  const text = (g, x, y, s, gr, farbe, extra) =>
    (el(
      "text",
      {
        x,
        y,
        "text-anchor": "middle",
        class: "hand",
        "font-size": gr,
        fill: farbe || C.ink,
        stroke: "#fff",
        "stroke-width": gr * 0.28,
        "stroke-linejoin": "round",
        "paint-order": "stroke",
        ...extra
      },
      g
    ).textContent = s);
  const schild = (g, x, y, s, farbe) => {
    const w = s.length * 8 + 16;
    el("rect", { x: x - w / 2, y: y - 12, width: w, height: 24, rx: 4, fill: "#fff", stroke: farbe, "stroke-width": 1.4 }, g);
    text(g, x, y + 5.4, s, 15.5, farbe, { "font-weight": 700, stroke: "none" });
  };
  /* Alle Verbindungen einer Kachel: zwei Seiten = ein Weg, Kreuzung = jede Seite mit jeder */
  const paare = A => {
    const o = [];
    A.forEach((a, i) => A.slice(i + 1).forEach(b => o.push([a, b])));
    return o;
  };
  /* ---------- Wasser ---------- */
  function see(g) {
    const d = seeUmriss(Wd).map(poly).join("");
    if (!d) return;
    el("path", { d, fill: C.water, stroke: "#efe3bd", "stroke-width": 20, "stroke-linejoin": "round" }, g);
    el("path", { d, fill: C.water, stroke: C.pencil, "stroke-width": 1, "stroke-linejoin": "round" }, g);
    const w = alle("")
      .filter(t => t.see)
      .flatMap(t => {
        const c = center(t);
        return [0, 1, 2].map(
          k => `M${f1(c[0] - 50 + S_.hash(t.x, t.y, k) * 90)} ${f1(c[1] - 45 + S_.hash(t.y, t.x, k + 4) * 90)}q3 -2.5 6 0t6 0`
        );
      });
    el("path", { d: w.join(""), fill: "none", stroke: C.pencil, "stroke-width": 0.5 }, g);
  }
  function fluesse(g) {
    const S = sammler(S_, g);
    alle("")
      .filter(t => t.type === "wasser" && !t.see)
      .forEach(t => {
        const [a, b] = waterArms(t),
          muend = [a, b].filter(d => (nb(t, d) || {}).type === "wasser" && !(!nb(t, d).see && waterArms(nb(t, d)).includes(OP[d])));
        S.add("1", pfad(t, a, b), { stroke: C.pencil, "stroke-width": B + 1.6 });
        S.add("2", pfad(t, a, b, 0, muend.length ? 30 : 0.8), { stroke: C.water, "stroke-width": B });
        [-0.27, 0.1, 0.3].forEach(o =>
          S.add("3", pfad(t, a, b, o * B), { stroke: "#fff", "stroke-width": 1.6, "stroke-dasharray": "12 34", opacity: 0.75 })
        );
      });
    S.fertig();
  }
  /* Steg zum Land, Namensschild daneben */
  function hafen(g, t) {
    const land = seiten(Wd).filter(d => {
        const n = nb(t, d);
        return !(n && n.type === "wasser") && !draussen(Wd, t.x + DIR[d][0], t.y + DIR[d][1]);
      }),
      d = land.find(q => (nb(t, q) || {}).type === "strasse") || land[Math.floor(land.length / 2)] || "A",
      e = edgeMid(t, d),
      c = center(t),
      l = t.see ? 40 : T / 2 - B / 2 + 8;
    el(
      "rect",
      {
        x: -l,
        y: -8,
        width: l + 6,
        height: 16,
        transform: `translate(${pt(e)}) rotate(${f1(grad(d))})`,
        fill: "#d9b98a",
        stroke: C.pencil,
        "stroke-width": 1.2
      },
      g
    );
    schild(g, c[0], c[1] - (UV[d][1] < 0 ? -44 : 44), "⚓ " + t.station, "#1f5f96");
  }
  /* ---------- Strasse ---------- */
  function strassen(g, L) {
    const S = sammler(S_, g);
    L.forEach(t => {
      const A = t.arms,
        c = center(t),
        rand = { stroke: C.pencil },
        kies = t.kind === "kiesweg",
        bel = { stroke: kies ? KIES : ROADC },
        bk = kies ? "2a" : "2b";
      if (A.length === 1) {
        const w = breite(t, A[0]);
        S.add("1r" + w, pfad(t, A[0]), { ...rand, "stroke-width": w + 4 });
        S.add(bk + w, pfad(t, A[0]), { ...bel, "stroke-width": w });
        const kreis = r => `M${f1(c[0] - r)} ${f1(c[1])}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
        S.add("1w", kreis(kies ? 42 : 56), { fill: C.pencil });
        S.add(kies ? "2k" : "2w", kreis(kies ? 40 : 54), { fill: bel.stroke });
        S.add("4i", kreis(14), { fill: C.lawn, stroke: C.pencil, "stroke-width": 1.4 });
        return;
      }
      paare(A).forEach(([a, b]) => {
        const w = Math.min(breite(t, a), breite(t, b));
        S.add("1r" + w, pfad(t, a, b), { ...rand, "stroke-width": w + 4 });
        S.add(bk + w, pfad(t, a, b), { ...bel, "stroke-width": w });
        if (A.length > 2 && OP[a] !== b) return;
        /* kleine Strassen haben keine Leitlinie */
        if (kies || t.kind === "quartierstrasse") return;
        if (STREETS[t.kind].drei) {
          /* zwei Spuren in eine Richtung, eine zurück: Leitlinie zwischen den beiden, Sicherheitslinie zur Gegenspur */
          const z = S_.E.zweiOf(t),
            [von, nach] = z === a ? [b, a] : [a, b];
          S.add("3s", pfad(t, von, nach, -w / 6), { stroke: "#fff", "stroke-width": 2.6 });
          S.add("3a", pfad(t, von, nach, w / 6), { stroke: "#fff", "stroke-width": 2, "stroke-dasharray": "18 14" });
        } else S.add("3m", pfad(t, a, b), { stroke: C.pencil, "stroke-width": 1.3, "stroke-dasharray": "18 14" });
      });
    });
    S.fertig();
  }
  /* ---------- Gleis ---------- */
  const gleisWege = t => {
    if (t.weiche)
      return [
        [t.spitze, OP[t.spitze]],
        [t.spitze, t.ast]
      ];
    const A = railArms(t);
    return [[A[0], A[1]]];
  };
  function gleise(g, L) {
    const S = sammler(S_, g);
    L.forEach(t =>
      gleisWege(t).forEach(([a, b]) => {
        const auf = t.type === "strasse";
        if (!auf) S.add("1", pfad(t, a, b), { stroke: "#dcdcdc", "stroke-width": 38 });
        S.add(auf ? "2a" : "2", pfad(t, a, b, 0, 0), {
          stroke: auf ? C.muted : C.pencil,
          "stroke-width": 30,
          "stroke-dasharray": auf ? "1.2 5" : "2.2 6.8",
          opacity: 0.7
        });
        [-GAUGE, GAUGE].forEach(o => S.add("3", pfad(t, a, b, o), { stroke: C.ink, "stroke-width": 1.6 }));
      })
    );
    S.fertig();
  }
  /* Perron auf der Seite, wo kein anderes Gleis liegt; ein Namensschild pro Bahnhof */
  function bahnhoefe(g) {
    const L = alle("").filter(t => t.type === "gleis" && t.station && !t.piste && !t.fk),
      hat = new Set();
    L.forEach(t => {
      const [a, b] = t.arms;
      if (OP[a] !== b) return;
      const c = center(t),
        /* Seite +1 = unten in der gedrehten Zeichnung */
        belegt = s =>
          seiten(Wd).filter(d => {
            const q = UV[b][0] * UV[d][1] - UV[b][1] * UV[d][0];
            return q * s > 0.1 && ["gleis", "strasse", "wasser"].includes((nb(t, d) || {}).type);
          }).length,
        s = belegt(1) <= belegt(-1) ? 1 : -1,
        gr = grad(b),
        P = el("g", { transform: `translate(${pt(c)}) rotate(${f1(gr)})` }, g);
      el("rect", { x: -T / 2, y: s > 0 ? 22 : -46, width: T, height: 24, fill: C.paper, stroke: C.pencil, "stroke-width": 0.8 }, P);
      el(
        "line",
        { x1: -T / 2, x2: T / 2, y1: s * 24.5, y2: s * 24.5, stroke: C.yellow, "stroke-width": 1.8, "stroke-dasharray": "4 3" },
        P
      );
      /* auf der mittleren Wabe des Bahnhofs */
      const vor = nb(t, a),
        gleicher = n => !!n && n.type === "gleis" && n.station === t.station;
      if (gleicher(vor) && gleicher(nb(vor, a))) hat.add(t);
      else if (gleicher(vor) || !gleicher(nb(t, b))) hat.add(t);
      if (!hat.has(t) || (gleicher(vor) && gleicher(nb(vor, a)))) return;
      const w = Math.max(46, t.station.length * 8 + 14),
        flach = Math.abs(gr) > 90 ? 180 : 0,
        Q = el("g", { transform: `translate(0 ${s * 34}) rotate(${flach})` }, P);
      el("rect", { x: -w / 2, y: -11, width: w, height: 22, rx: 2, fill: "#fff", stroke: "#1f4e9c", "stroke-width": 1.4 }, Q);
      text(Q, 0, 5.4, t.station, 15.5, "#1f4e9c", { "font-weight": 700, stroke: "none" });
    });
  }
  function uebergaenge(g) {
    alle("")
      .filter(t => t.type === "strasse" && t.rail)
      .forEach(t =>
        crossingGeo(t).posts.forEach(P => andreas(g, P.p[0] + P.out[0] * 10 - P.dir[0] * 4, P.p[1] + P.out[1] * 10 - P.dir[1] * 4))
      );
  }
  /* ---------- Flugplatz ---------- */
  function flugplaetze(g) {
    const L = alle("").filter(t => t.piste || (t.fk && t.fk !== "luft")),
      ROLL = 40,
      BETON = "#c9c9c9";
    L.forEach(t => {
      if (!t.piste) el("path", { d: poly(wabenEcken(center(t), WABE_R - 1)), fill: BETON }, g);
    });
    L.filter(t => t.piste).forEach(t => {
      const [a, b] = t.arms;
      (t.ausfahrt || t.arms.slice(2)).forEach(d => {
        el("path", { d: pfad(t, d, null), fill: "none", stroke: BETON, "stroke-width": ROLL }, g);
        el("path", { d: pfad(t, d, null), fill: "none", stroke: C.yellow, "stroke-width": 2.2 }, g);
      });
      el("path", { d: pfad(t, a, b), fill: "none", stroke: "#a9a9a9", "stroke-width": PISTE_B }, g);
      [-1, 1].forEach(s => el("path", { d: pfad(t, a, b, s * (PISTE_B / 2 - 4)), fill: "none", stroke: "#fff", "stroke-width": 2.2 }, g));
      el(
        "path",
        {
          d: pfad(t, a, b, 0, 0),
          fill: "none",
          stroke: "#fff",
          "stroke-width": 3,
          "stroke-dasharray": "18 19.5",
          "stroke-dashoffset": -10
        },
        g
      );
    });
    L.filter(t => !t.piste).forEach(t => {
      const c = center(t);
      t.arms.forEach(d => {
        const n = nb(t, d);
        if (n && (n.fk || n.piste) && (n.arms || []).includes(OP[d]))
          el("path", { d: pfad(t, d, null), fill: "none", stroke: C.yellow, "stroke-width": 2.2 }, g);
      });
      if (t.fk !== "gate") return;
      const G = el("g", { transform: `translate(${pt(c)}) rotate(${f1(grad(t.arms[0]))})` }, g);
      el("path", { d: "M0 0H-28M-28 -16V16", stroke: C.yellow, "stroke-width": 3, fill: "none" }, G);
      el("rect", { x: -70, y: -40, width: 26, height: 80, rx: 3, fill: C.paper, stroke: C.pencil, "stroke-width": 1 }, G);
      const o = OP[t.arms[0]];
      text(g, c[0] + UV[o][0] * 57, c[1] + UV[o][1] * 57 + 4, "Gate " + t.station, 12, "#222", { "font-weight": 700 });
    });
    L.filter(t => t.piste && t.station).forEach(t => {
      const c = center(t),
        ns = Math.abs(UV[t.arms[1]][1]) > 0.1;
      schild(g, c[0] + (ns ? -64 : 0), c[1] + (ns ? 40 : 66), "✈ " + t.station, "#2f6fb0");
    });
  }
  /* ---------- Ebenen ---------- */
  const armeVon = t => (t.type === "strasse" ? t.arms : t.arms || railArms(t) || []);
  function tunnels(g) {
    const S = sammler(S_, g),
      portale = [];
    ["tief", "unten"].forEach(e =>
      alle(e).forEach(t => {
        const bahn = t.type !== "strasse",
          w = bahn ? 44 : STREETS[t.kind].w + 8,
          A = armeVon(t);
        paare(A).forEach(([a, b]) => {
          const d = pfad(t, a, b, 0, 0);
          S.add(e + "1" + w, d, { stroke: "#5b5348", "stroke-width": w, opacity: 0.34 });
          S.add(e + "2" + w, d, { stroke: bahn ? "#e9e3d6" : "#d8d3c8", "stroke-width": w - 7, opacity: 0.6 });
          if (bahn) {
            S.add(e + "3", d, { stroke: C.pencil, "stroke-width": 17, "stroke-dasharray": "2 9", opacity: 0.45 });
            S.add(e + "4", d, { stroke: C.ink, "stroke-width": 3, "stroke-dasharray": "12 8", opacity: 0.65 });
          } else S.add(e + "5", d, { stroke: C.pencil, "stroke-width": 1.4, "stroke-dasharray": "14 12", opacity: 0.6 });
        });
        A.forEach(a => {
          const n = nb(t, a);
          if (!n || !armeVon(n).includes(OP[a]) || (n.type === "strasse") === bahn || Wd.ebenen[e][n.x + "," + n.y]) return;
          portale.push([edgeMid(t, a), grad(a), w + 12]);
        });
      })
    );
    S.fertig();
    portale.forEach(([p, gr, w]) =>
      el(
        "rect",
        {
          x: -7,
          y: -w / 2,
          width: 14,
          height: w,
          rx: 3,
          transform: `translate(${pt(p)}) rotate(${f1(gr)})`,
          fill: "#8d8577",
          stroke: C.pencil,
          "stroke-width": 1.4
        },
        g
      )
    );
  }
  function bruecken(g) {
    const L = alle("oben"),
      gU = el("g", {}, g),
      S = sammler(S_, gU);
    L.forEach(t => {
      const w = (t.type === "strasse" ? STREETS[t.kind].w : 46) + 14;
      paare(armeVon(t)).forEach(([a, b]) => {
        const d = pfad(t, a, b, 0, 0);
        S.add("1" + w, d, { stroke: "#000", "stroke-width": w + 8, opacity: 0.13, transform: "translate(5 6)" });
        S.add("2" + w, d, { stroke: C.pencil, "stroke-width": w + 3 });
        S.add("3" + w, d, { stroke: "#e6dfd0", "stroke-width": w });
      });
    });
    S.fertig();
    strassen(
      el("g", {}, g),
      L.filter(t => t.type === "strasse")
    );
    gleise(
      el("g", {}, g),
      L.filter(t => t.type !== "strasse")
    );
  }
  function flugrouten(g) {
    const S = sammler(S_, g),
      nah = {};
    alle("luft").forEach(t => {
      const A = armeVon(t),
        W = A.length === 2 ? [[A[0], A[1]]] : A.map(a => [a, null]);
      W.forEach(([a, b]) => {
        S.add("1", pfad(t, a, b, 0, 0), { stroke: "#5b9bd5", "stroke-width": 30, opacity: 0.17 });
        S.add("2", pfad(t, a, b, 0, 0), { stroke: "#2f6fb0", "stroke-width": 4, "stroke-dasharray": "14 10", opacity: 0.8 });
      });
      if (t.abschnitt) (nah[t.abschnitt] = nah[t.abschnitt] || []).push(t);
    });
    S.fertig();
    Object.entries(nah).forEach(([n, L]) => {
      const c = center(L[Math.floor(L.length / 2)]);
      schild(g, c[0], c[1] - 26, "✈ " + n, "#2f6fb0");
    });
  }
  /* ---------- Orte: Häuschen neben der Strasse, Name darunter ---------- */
  function orte(g) {
    /* Häuser der Ortschaften von oben: zwei Dachhälften mit First */
    const H = sammler(S_, g),
      DACH = [
        ["#d9826c", "#c86f5a"],
        ["#c99a78", "#b88866"],
        ["#cf7a62", "#bb6650"]
      ];
    hausSeiten(Wd).forEach(({ x, y, dir, klein, z }) => {
      const l = klein ? 9 : 12.5,
        b = klein ? 7 : 9.5,
        p = (u, v) => [x - dir[1] * u + dir[0] * v, y + dir[0] * u + dir[1] * v],
        [h, d] = DACH[Math.floor(z * 3)];
      H.add("a" + h, poly([p(-l, -b), p(l, -b), p(l, 0), p(-l, 0)]), { fill: h, stroke: C.pencil, "stroke-width": 0.9 });
      H.add("b" + d, poly([p(-l, 0), p(l, 0), p(l, b), p(-l, b)]), { fill: d, stroke: C.pencil, "stroke-width": 0.9 });
    });
    H.fertig();
    Object.values(Wd.places).forEach(p => {
      const t = S_.tileAt(Wd, p.x, p.y);
      if (!t || t.type !== "strasse" || p.kind !== "ort") return;
      const c = center(t),
        r = (STREETS[t.kind].w / 2 + 25) / 0.866,
        x = c[0] + UV[p.side][0] * r,
        y = c[1] + UV[p.side][1] * r,
        k = 0.56,
        gg = el("g", { transform: `translate(${f1(x)} ${f1(y)}) scale(${k}) translate(-50 -30)` }, g),
        bild = S_.ortLookOf(Wd, p.name);
      if (bild) S_.lookImage(gg, bild, 50, 30, 64, 0);
      else S_.drawPlace(gg, S_.kindOf(p.name), 0, 0, true);
      text(g, x, y + 30 * k + 15, p.name, 16);
    });
  }
  /* ---------- Landschaft ---------- */
  function landschaft(g) {
    el("path", { d: poly(wabenEcken([0, 0])) }, el("clipPath", { id: "wabenclip" }, g));
    const L = makeLandschaft(S_, g),
      flach = [];
    alle("").forEach(t => {
      if (t.see || L.setze(t)) return;
      flach.push(poly(wabenEcken(center(t), WABE_R + 0.4)));
      if (t.type === "stadt") {
        const c = center(t),
          G = el("g", { transform: `translate(${pt(c)})` }, el("g", {}, g)),
          H = el("g", { "clip-path": "url(#wabenclip)" }, G);
        el("path", { d: poly(wabenEcken([0, 0])), fill: "#e9e4da" }, H);
        S_.drawStadt(el, el("g", { transform: `translate(${-(t.x + 0.5) * T} ${-(t.y + 0.5) * T})` }, H), t.x, t.y, C.pencil);
      }
    });
    L.fertig(flach.join(""));
  }
  return {
    /* Boden bis Orte: gW Wasser, gD Landschaft, gF Fahrbahn, gS Schilder, gP Orte */
    boden({ gW, gD, gF, gS, gP }) {
      /* die Landschaft liegt unter dem Wasser: gW steht vor gD, darum eigene Gruppe zuerst */
      landschaft(el("g", {}, gW));
      see(gW);
      fluesse(el("g", {}, gW));
      const base = alle("");
      strassen(
        el("g", {}, gF),
        base.filter(t => t.type === "strasse")
      );
      gleise(
        el("g", {}, gF),
        base.filter(t => (t.type === "gleis" && !t.piste && !t.fk) || (t.type === "strasse" && t.rail))
      );
      flugplaetze(gF);
      bahnhoefe(gS);
      base.filter(t => t.type === "wasser" && t.station).forEach(t => hafen(gS, t));
      uebergaenge(gS);
      orte(gP);
      void gD;
    },
    da: () => EBENEN.some(e => alle(e).length),
    tunnels,
    bruecken,
    flugrouten,
    mass: () => kartenMass(Wd)
  };
}
