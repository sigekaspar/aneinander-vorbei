/* Stadtplan (Reale Welt 3): Häuser nach echter Dichte in den Vierteln der Kacheln und Strassennamen auf der Strasse.
   Alle Häuser gleicher Farbe sind zusammen ein Pfad, damit auch 10 000 Häuser flüssig bleiben. S_: wie in welt-karte.js */
const DACH = [
    ["#d9826c", "#c86f5a"],
    ["#c99a78", "#b88866"],
    ["#cf7a62", "#bb6650"]
  ],
  GROSSBAU = ["#d6d0c4", "#c9cdd2"];
export function makeHaeuser(S_) {
  const { T, HT } = S_,
    MAX = S_.Wd.massstab && S_.Wd.massstab < 40 ? 56 : 26 /* grösste Seite eines Hauses */,
    hat = (t, d) => (t.arms || []).includes(d) || (typeof t.axis === "string" && t.axis.includes(d));
  /* halbe Breite dessen, was durch die Kachel führt, in Richtung d (0 = nichts) */
  function halb(t, d) {
    if (((S_.Wd.wege || {})[t.x + "," + t.y] || { arms: [] }).arms.includes(d) && !hat(t, d)) return 12;
    if (!hat(t, d) && !(t.rail || "").includes(d)) return 0;
    if (t.type === "wasser") return S_.MASSE.WASSER / 2 + 4;
    if (t.type !== "strasse" || (t.rail || "").includes(d)) return 30;
    return S_.STREETS[S_.armKind(t, d)].w / 2 + 3;
  }
  /* freie Fläche im Viertel (i, j) als [x0, y0, Breite, Höhe] innerhalb der Kachel, oder null */
  function platz(t, oben, i, j) {
    if (t.see || t.fk || t.piste || t.kreisel) return null;
    const A = [t, ...oben],
      dx = i ? "E" : "W",
      dy = j ? "S" : "N",
      q = d => Math.max(...A.map(a => halb(a, d)));
    let h = q(dx) /* Arm nach links/rechts schneidet unten bzw. oben ab */,
      v = q(dy);
    /* der gegenüberliegende Arm und die Mitte brauchen auch Platz */
    if (!h) h = Math.max(q(i ? "W" : "E"), v) && Math.min(HT - 26, Math.max(q(i ? "W" : "E"), 0));
    if (!v) v = Math.max(q(j ? "N" : "S"), h) && Math.min(HT - 26, Math.max(q(j ? "N" : "S"), 0));
    if (t.type === "strasse" && t.arms.length === 1) h = v = Math.max(h, v, 42);
    if (t.station) h = v = Math.max(h, v, 52);
    const w = HT - v - 5,
      k = HT - h - 5;
    if (Math.min(w, k) < 15) return null;
    /* Innenseite einer Kurve: nur die äusserste Ecke bleibt frei */
    const innen = A.some(a => (a.arms || a.axis || "").length === 2 && hat(a, dx) && hat(a, dy)),
      f = innen ? 0.62 : 1;
    return [i ? T - 3 - w * f : 3, j ? T - 3 - k * f : 3, w * f, k * f];
  }
  /* Grosse Gebäude: benachbarte Viertel wachsen zu einem Haus zusammen, der Umriss läuft nur aussen herum */
  function grosse(g, M) {
    const farbe = new Map(),
      nb = (k, dx, dy) => {
        const [x, y] = k.split(",").map(Number);
        return x + dx + "," + (y + dy);
      },
      /* Seiten: Nachbar, Index der Kante im Kasten, Rand des Viertels dort */
      S = [
        [-1, 0, 0, x => x],
        [0, -1, 1, (x, y) => y],
        [1, 0, 2, x => x + 1],
        [0, 1, 3, (x, y) => y + 1]
      ],
      rand = (k, s) => s[3](...k.split(",").map(Number)) * HT,
      zusammen = (k, s) => {
        const n = nb(k, s[0], s[1]),
          b = M.get(n);
        return !!b && Math.abs(M.get(k)[s[2]] - rand(k, s)) < 7 && Math.abs(b[(s[2] + 2) % 4] - rand(k, s)) < 7;
      };
    const flaechen = ["", ""];
    let rahmen = "";
    M.forEach((q, k0) => {
      if (farbe.has(k0)) return;
      const c = S_.hash(...k0.split(",").map(Number), 5) < 0.6 ? 0 : 1,
        O = [k0];
      farbe.set(k0, c);
      while (O.length) {
        const k = O.pop();
        S.forEach(s => {
          const n = nb(k, s[0], s[1]);
          if (zusammen(k, s) && !farbe.has(n)) {
            farbe.set(n, c);
            O.push(n);
          }
        });
      }
    });
    M.forEach((q, k) => {
      const zu = S.map(s => zusammen(k, s)),
        [a, b, c, d] = S.map((s, i) => (zu[i] ? rand(k, s) : q[i]).toFixed(1));
      flaechen[farbe.get(k)] += `M${a} ${b}H${c}V${d}H${a}z`;
      rahmen +=
        (zu[0] ? "" : `M${a} ${b}V${d}`) +
        (zu[1] ? "" : `M${a} ${b}H${c}`) +
        (zu[2] ? "" : `M${c} ${b}V${d}`) +
        (zu[3] ? "" : `M${a} ${d}H${c}`);
    });
    flaechen.forEach((d, i) => d && S_.el("path", { d, fill: GROSSBAU[i] }, g));
    if (rahmen) S_.el("path", { d: rahmen, fill: "none", stroke: S_.C.pencil, "stroke-width": 0.9 }, g);
  }
  const liste = []; /* [Mitte x, y, Breite, Höhe, gross] für die 3D-Welt */
  const belegt = {}; /* Kachel → Viertel mit Haus (dort keine Bäume) */
  return {
    belegt: (t, i, j) => ((belegt[t.x + "," + t.y] || 0) >> (i + 2 * j)) & 1,
    liste,
    haeuser(g) {
      liste.length = 0;
      const P = {},
        gross = new Map() /* Viertel «gx,gy» → freie Fläche eines grossen Gebäudes */,
        add = (k, d) => (P[k] = P[k] || []).push(d),
        r = z => z.toFixed(1),
        kasten = (x, y, w, h) => `M${r(x)} ${r(y)}h${r(w)}v${r(h)}h${r(-w)}z`;
      Object.entries(S_.Wd.haeuser || {}).forEach(([key, v]) => {
        const t = S_.Wd.tiles[key];
        if (!t) return;
        const oben = ["unten", "oben"].map(e => S_.Wd.ebenen[e][key]).filter(Boolean);
        for (let n = 0; n < 4; n++) {
          const art = (v >> (2 * n)) & 3,
            i = n & 1,
            j = n >> 1,
            p = art && platz(t, oben, i, j);
          if (!p) continue;
          const [x0, y0, w, h] = [t.x * T + p[0], t.y * T + p[1], p[2], p[3]];
          if ([0, 0.5, 1].some(a => [0, 0.5, 1].some(b => S_.inOrt(x0 + a * w, y0 + b * h)))) continue;
          belegt[key] = (belegt[key] || 0) | (1 << n);
          const z = S_.hash(t.x, t.y, n + 31);
          if (art === 3) {
            liste.push([x0 + w / 2, y0 + h / 2, w - 4, h - 4, 1]);
            gross.set(2 * t.x + i + "," + (2 * t.y + j), [x0, y0, x0 + w, y0 + h]);
            continue;
          }
          /* ein Haus oder zwei nebeneinander, First längs */
          const zwei = art === 2 && Math.max(w, h) > 30,
            quer = w >= h;
          for (let k = 0; k < (zwei ? 2 : 1); k++) {
            const bw = Math.min(MAX, (quer && zwei ? w / 2 : w) - 5),
              bh = Math.min(MAX, (!quer && zwei ? h / 2 : h) - 5),
              /* zur Strasse hin gerückt */
              cx = zwei && quer ? x0 + (w * (k + 0.5)) / 2 : i ? x0 + bw / 2 + 2 : x0 + w - bw / 2 - 2,
              cy = zwei && !quer ? y0 + (h * (k + 0.5)) / 2 : j ? y0 + bh / 2 + 2 : y0 + h - bh / 2 - 2,
              [hell, dunkel] = DACH[Math.floor(S_.hash(t.y, t.x, n + k * 5) * 3)],
              laengs = S_.hash(t.x, k, n) < 0.5,
              hh = laengs ? bh * 0.78 : bh,
              ww = laengs ? bw : bw * 0.78;
            liste.push([cx, cy, ww, hh, 0]);
            add(hell, laengs ? kasten(cx - ww / 2, cy - hh / 2, ww, hh / 2) : kasten(cx - ww / 2, cy - hh / 2, ww / 2, hh));
            add(dunkel, laengs ? kasten(cx - ww / 2, cy, ww, hh / 2) : kasten(cx, cy - hh / 2, ww / 2, hh));
          }
        }
      });
      grosse(g, gross);
      Object.entries(P).forEach(([fill, d]) => S_.el("path", { d: d.join(""), fill, stroke: S_.C.pencil, "stroke-width": 0.8 }, g));
    },
    namen(g) {
      (S_.Wd.strassennamen || []).forEach(q => {
        const x = q.x * T,
          y = q.y * T;
        S_.el(
          "text",
          {
            x,
            y: y + 4.5,
            "text-anchor": "middle",
            class: "hand",
            "font-size": 14,
            fill: "#5d5a55",
            stroke: S_.C.road || "#ececec",
            "stroke-width": 4,
            "stroke-linejoin": "round",
            "paint-order": "stroke",
            ...(q.ns ? { transform: `rotate(-90 ${x} ${y})` } : {})
          },
          g
        ).textContent = q.name;
      });
    }
  };
}

/* Viele gleich aussehende Striche und Flächen einer Schicht zu wenigen Pfaden zusammenfassen (pro Gebiet von feld × feld Kacheln einer je Aussehen):
   ein ganzer Stadtplan hat sonst über 60 000 Einzelteile. Beschriftungen, Bilder und verschobene Gruppen bleiben, wie sie sind. */
const STIL = ["fill", "stroke", "stroke-width", "stroke-dasharray", "stroke-linecap", "stroke-linejoin", "opacity"];
export function verschmelze(g, T, feld = 12) {
  const cell = feld * T,
    gruppen = new Map(),
    n = (e, a) => +(e.getAttribute(a) || 0),
    bogen = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0z`;
  const form = e => {
    switch (e.tagName) {
      case "path":
        return e.getAttribute("d");
      case "line":
        return `M${n(e, "x1")} ${n(e, "y1")}L${n(e, "x2")} ${n(e, "y2")}`;
      case "polyline":
      case "polygon": {
        const P = e.getAttribute("points").trim().split(/\s+/);
        if (e.tagName === "polyline") return "M" + P.join("L");
        /* alle Flächen gleich herum: sonst heben sie sich dort auf, wo sie sich überdecken */
        const q = P.map(z => z.split(",").map(Number)),
          a = q.reduce((sum, z, k) => sum + z[0] * q[(k + 1) % q.length][1] - q[(k + 1) % q.length][0] * z[1], 0);
        return "M" + (a < 0 ? P.reverse() : P).join("L") + "z";
      }
      case "rect":
        return n(e, "rx") ? null : `M${n(e, "x")} ${n(e, "y")}h${n(e, "width")}v${n(e, "height")}h${-n(e, "width")}z`;
      case "circle":
        return bogen(n(e, "cx"), n(e, "cy"), n(e, "r"));
      default:
        return null;
    }
  };
  [...g.children].forEach(e => {
    if (e.id || e.getAttribute("transform") || e.getAttribute("style") || /url\(/.test(e.getAttribute("fill") || "")) return;
    const d = form(e),
      o = d && /M\s*(-?[\d.]+)[\s,]+(-?[\d.]+)/.exec(d);
    if (!o) return;
    const k = [
        e.getAttribute("class") || "",
        ...STIL.map(a => e.getAttribute(a) || ""),
        Math.floor(o[1] / cell),
        Math.floor(o[2] / cell)
      ].join("|"),
      q = gruppen.get(k);
    if (q) {
      q.d.push(d);
      e.remove();
    } else gruppen.set(k, { e, d: [d] });
  });
  gruppen.forEach(({ e, d }) => {
    if (d.length < 2) return;
    const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    ["class", ...STIL].forEach(a => e.hasAttribute(a) && p.setAttribute(a, e.getAttribute(a)));
    p.setAttribute("d", d.join(""));
    /* Wasserflächen zuunterst, sonst decken sie das Ufer der Nachbarkacheln zu */
    if (p.getAttribute("class") === "blk") {
      e.remove();
      g.prepend(p);
    } else e.replaceWith(p);
  });
}
