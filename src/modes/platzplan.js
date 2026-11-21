/* Aneinander vorbei · Platzplan
   Nach dem Zeichnen der Karte: Was ist belegt (Strasse, Busspur, Ausweichstelle, Gleis, Wasser, Brücke, Parkplatz, Ort)?
   Bäume und andere Deko dürfen nur auf freie Stellen. Liegt ein Baum (auch nur am Rand) auf einer belegten Fläche, fällt er weg –
   auf der Karte und damit auch im Cockpit (3D).
   Geprüft wird mit der echten Zeichnung (isPointInFill / isPointInStroke), darum passt es auch bei Kurven, Busspuren und Ausweichstellen. */

const GEOM = new Set(["path", "rect", "polygon", "polyline", "circle", "ellipse", "line"]);

/* Matrix von einem Element in die Koordinaten der Karte (Benutzerkoordinaten des svg) */
function toRoot(svg, e) {
  const a = svg.getCTM(),
    b = e.getCTM();
  if (!a || !b) return null;
  return a.inverse().multiply(b);
}

export function makePlan(svg, groups, T, extraRects) {
  const items = [],
    grid = new Map(),
    key = (x, y) => x + "," + y;
  const add = (it, x0, y0, x1, y1) => {
    for (let x = Math.floor(x0 / T); x <= Math.floor(x1 / T); x++)
      for (let y = Math.floor(y0 / T); y <= Math.floor(y1 / T); y++) {
        const k = key(x, y);
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(it);
      }
  };
  const P = svg.createSVGPoint ? svg.createSVGPoint() : null;
  groups.forEach(g => {
    if (!g) return;
    (GEOM.has(g.tagName.toLowerCase()) ? [g] : g.querySelectorAll("*")).forEach(e => {
      const tag = e.tagName.toLowerCase();
      if (!GEOM.has(tag) || e.closest(".noblock")) return;
      const fill = e.getAttribute("fill"),
        sw = +(e.getAttribute("stroke-width") || 0),
        stroke = e.getAttribute("stroke");
      const fills =
        tag !== "line" && tag !== "polyline" && fill !== "none" && fill !== "transparent" && !(e.getAttribute("opacity") === "0");
      const strokes = stroke && stroke !== "none" && sw >= 2.5; // dünne Bleistiftlinien zählen nicht, dicke (Schienen, Schranken) schon
      if (!fills && !strokes) return;
      let bb;
      try {
        bb = e.getBBox();
      } catch (er) {
        return;
      }
      if (!bb || (bb.width < 0.5 && bb.height < 0.5 && !strokes)) return;
      const m = toRoot(svg, e);
      if (!m) return;
      const inv = m.inverse();
      const cs = [
        [bb.x, bb.y],
        [bb.x + bb.width, bb.y],
        [bb.x, bb.y + bb.height],
        [bb.x + bb.width, bb.y + bb.height]
      ].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
      const pad = strokes ? sw / 2 : 0,
        x0 = Math.min(...cs.map(c => c[0])) - pad,
        x1 = Math.max(...cs.map(c => c[0])) + pad,
        y0 = Math.min(...cs.map(c => c[1])) - pad,
        y1 = Math.max(...cs.map(c => c[1])) + pad;
      const it = { e, inv, fills, strokes, x0, y0, x1, y1 };
      items.push(it);
      add(it, x0, y0, x1, y1);
    });
  });
  (extraRects || []).forEach(r => {
    const it = { rect: r, x0: r.x, y0: r.y, x1: r.x + r.w, y1: r.y + r.h };
    items.push(it);
    add(it, it.x0, it.y0, it.x1, it.y1);
  });
  const hitOne = (it, x, y) => {
    if (x < it.x0 || x > it.x1 || y < it.y0 || y > it.y1) return false;
    if (it.rect) return true;
    if (!P) return true;
    P.x = it.inv.a * x + it.inv.c * y + it.inv.e;
    P.y = it.inv.b * x + it.inv.d * y + it.inv.f;
    try {
      if (it.fills && it.e.isPointInFill && it.e.isPointInFill(P)) return true;
      if (it.strokes && it.e.isPointInStroke && it.e.isPointInStroke(P)) return true;
    } catch (er) {
      return true;
    }
    return false;
  };
  /* belegt? Mitte und ein Ring im Radius r */
  function blocked(x, y, r) {
    const pts = [[x, y]];
    if (r > 0) for (let a = 0; a < 8; a++) pts.push([x + Math.cos((a * Math.PI) / 4) * r, y + Math.sin((a * Math.PI) / 4) * r]);
    for (const [px, py] of pts) {
      const l = grid.get(key(Math.floor(px / T), Math.floor(py / T)));
      if (l) for (const it of l) if (hitOne(it, px, py)) return true;
    }
    return false;
  }
  return { blocked, size: items.length };
}

/* Bäume prüfen: belegte fallen weg (Element und Eintrag für das Cockpit) */
export function pruneTrees(plan, trees, only) {
  const test = typeof only === "function" ? only : only ? t => t.g === only : () => true;
  let gone = 0;
  for (let i = trees.length - 1; i >= 0; i--) {
    const t = trees[i];
    if (!test(t)) continue;
    const r = 10 * (t.s || 1);
    if (!plan.blocked(t.x, t.y, r)) continue;
    (t.els || []).forEach(e => e.remove());
    trees.splice(i, 1);
    gone++;
  }
  return gone;
}

/* Gemeinsamer Platzplan beim Zeichnen: Wer etwas hinstellt (Ort, Bild, Fähnchen), reserviert ein Rechteck.
   Wer danach kommt, fragt, ob frei ist, oder nimmt den ersten freien Kandidaten.
   Rechtecke: {x, y, w, h}. kinds: nur diese Arten zählen (sonst alle). m: Abstand, der frei bleiben soll. */
export function makePlatz() {
  let R = [];
  const ov = (a, b, m) => a.x < b.x + b.w + m && a.x + a.w + m > b.x && a.y < b.y + b.h + m && a.y + a.h + m > b.y;
  const P = {
    reserve(r, kind) {
      R.push({ x: r.x, y: r.y, w: r.w, h: r.h, kind });
      return r;
    },
    free(r, kinds, m = 0) {
      return !R.some(q => (!kinds || kinds.includes(q.kind)) && ov(r, q, m));
    },
    /* ersten freien Kandidaten nehmen und reservieren; keiner frei: null */
    place(cands, kind, kinds, m = 0) {
      for (const c of cands) if (c && P.free(c, kinds, m)) return P.reserve(c, kind);
      return null;
    },
    near(x, y, m = 0, kinds) {
      return P.free({ x, y, w: 0, h: 0 }, kinds, m) === false;
    },
    rects(kinds) {
      return R.filter(q => !kinds || kinds.includes(q.kind));
    },
    clear(kind) {
      R = kind ? R.filter(q => q.kind !== kind) : [];
    }
  };
  return P;
}
