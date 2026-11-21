/* ausgelagert aus strasse.js (Aufräumen 21.11.2026). X: Brücke zum Spielzustand. */
export function makeStrasseSperren(X) {
  function drawBlocks() {
    X.gBlk.innerHTML = "";
    const c = X.L.start + X.round,
      m = X.E.clearedMask(X.S);
    X.drawDyn();
    (X.L.blocks || []).forEach(b => {
      const on = b.from <= c && (b.to == null || c < b.to) && !(m & (1 << b.id)),
        soon = c < b.from;
      if (!on && !soon) return;
      const xm = (b.x0 + b.x1) / 2,
        top = b.side > 0 ? 0 : X.E.topE(X.L, xm),
        bot = b.side < 0 ? 0 : X.E.botE(X.L, xm);
      if (on && b.need) {
        const [z0, z1] = X.E.blauZone(b),
          zt = Math.min(X.E.topE(X.L, z0), X.E.topE(X.L, z1), X.E.topE(X.L, xm)) - 3,
          zb = Math.max(X.E.botE(X.L, z0), X.E.botE(X.L, z1), X.E.botE(X.L, xm)) + 3;
        X.el(
          "rect",
          {
            x: z0,
            y: zt,
            width: z1 - z0,
            height: zb - zt,
            rx: 6,
            fill: "#2f6fc0",
            "fill-opacity": 0.09,
            stroke: "#2f6fc0",
            "stroke-width": 1.4,
            "stroke-dasharray": "6 4"
          },
          X.gBlk
        );
        X.txt(X.gBlk, (z0 + z1) / 2, b.side > 0 ? zt - 5 : zb + 12, `${X.E.VT[b.need].n}: im blauen Bereich 1 Runde mit 0 km/h stehen`, {
          size: 9,
          fill: "#2f6fc0",
          halo: 2.4
        });
      }
      if (soon && b.from - c <= X.WARN) {
        const wy = b.side > 0 ? bot + 3 : top - 3,
          sg = b.side > 0 ? 1 : -1;
        X.el(
          "rect",
          {
            x: b.x0,
            y: top,
            width: b.x1 - b.x0,
            height: bot - top,
            fill: "#ee8620",
            "fill-opacity": 0.12,
            stroke: "#ee8620",
            "stroke-width": 1.6,
            "stroke-dasharray": "5 3"
          },
          X.gBlk
        );
        X.el("path", { d: `M${xm} ${wy + sg * 2} l9 ${sg * 15} h-18 Z`, fill: "#ffd23a", stroke: X.C.ink, "stroke-width": 0.9 }, X.gBlk);
        X.txt(X.gBlk, xm, wy + sg * 12 + 3.5, "!", { size: 10, fill: X.C.ink });
        X.txt(X.gBlk, xm, wy + sg * 26 + (sg > 0 ? 4 : 0), `ab ${X.E.fmtTime(b.from)} · noch ${b.from - c} Min.`, {
          size: 10,
          fill: "#b3560e",
          halo: 2.6
        });
        return;
      }
      X.el(
        "rect",
        {
          x: b.x0,
          y: top,
          width: b.x1 - b.x0,
          height: bot - top,
          fill: on ? "#fff" : "none",
          stroke: X.C.tail,
          "stroke-width": on ? 1.6 : 1,
          "stroke-dasharray": on ? "4 3" : "2 3",
          opacity: on ? 0.95 : 0.6
        },
        X.gBlk
      );
      if (on && b.bild && X.L.bilder && X.L.bilder[b.bild])
        X.lookImage(X.gBlk, X.L.bilder[b.bild], xm, (top + bot) / 2, Math.max(b.x1 - b.x0, bot - top) * 1.05, 0);
      else if (on)
        for (let k = 0; k < 4; k++) {
          const cx = b.x0 + ((b.x1 - b.x0) * (k + 0.5)) / 4,
            cy = (top + bot) / 2;
          X.el(
            "path",
            { d: `M${cx} ${cy - 5} L${cx + 3.5} ${cy + 4} L${cx - 3.5} ${cy + 4} Z`, fill: X.C.org, stroke: X.INK, "stroke-width": 0.5 },
            X.gBlk
          );
        }
      X.txt(
        X.gBlk,
        xm,
        b.side > 0 ? bot + 10 : top - 4,
        X.E.ARTN[b.art] + (on ? (b.to == null ? ` · ${X.E.VT[b.need].n} kommen lassen` : ` bis ${X.fmt(b.to)}`) : ` ab ${X.fmt(b.from)}`),
        { size: 9, fill: X.C.tail, halo: 2.4 }
      );
    });
  }
  return { drawBlocks };
}
