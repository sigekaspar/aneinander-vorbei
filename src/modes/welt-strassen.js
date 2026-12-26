/* ausgelagert aus welt.js (Aufräumen 21.11.2026). X: Brücke zum Spielzustand. */
import { zweiOf, KREISEL } from "../engine/welt.js";
import { KIES } from "./welt-waben.js";
export function makeStrassenBild(X) {
  /* Kreisel: Ring um eine Insel mit gepflastertem Rand, Arme bis an den Kachelrand, Wartelinie bei jeder Einfahrt */
  function drawKreisel(gF, gL, t, x0, y0) {
    const cx = x0 + X.HT,
      cy = y0 + X.HT,
      Ro = KREISEL.R + KREISEL.HW,
      Ri = KREISEL.INSEL,
      Rp = KREISEL.INSEL + KREISEL.PFLASTER,
      dt = t.x + "," + t.y;
    t.arms.forEach(d => {
      const a = X.STREETS[X.armKind(t, d)].w / 2,
        ns = d === "N" || d === "S",
        e = X.HT;
      X.el(
        "rect",
        ns
          ? { x: cx - a, y: d === "N" ? y0 : cy, width: 2 * a, height: e, fill: X.ROADC, class: "road", "data-t": dt }
          : { x: d === "W" ? x0 : cx, y: cy - a, width: e, height: 2 * a, fill: X.ROADC, class: "road", "data-t": dt },
        gF
      );
    });
    X.el("circle", { cx, cy, r: Ro, fill: X.ROADC, class: "road", "data-t": dt }, gF);
    /* Aussenrand des Rings zwischen den Armen */
    const mouths = t.arms.map(d => {
      const a = X.STREETS[X.armKind(t, d)].w / 2,
        th = Math.atan2(X.DIR[d][1], X.DIR[d][0]),
        h = Math.asin(Math.min(1, (a + 1) / Ro));
      return [th - h, th + h, a, d];
    });
    const P = a => [cx + Math.cos(a) * Ro, cy + Math.sin(a) * Ro],
      ln = (a, b, c, d2, extra) =>
        X.el("line", { x1: a, y1: b, x2: c, y2: d2, stroke: X.C.pencil, "stroke-width": 0.7, "stroke-linecap": "round", ...extra }, gL);
    const gaps = mouths.map(m => [m[0], m[1]]).sort((p, q) => p[0] - q[0]);
    if (!gaps.length) X.el("circle", { cx, cy, r: Ro, fill: "none", stroke: X.C.pencil, "stroke-width": 0.7 }, gL);
    gaps.forEach((g, k) => {
      const n = gaps[(k + 1) % gaps.length],
        a0 = g[1],
        a1 = n[0] + (k + 1 === gaps.length ? 2 * Math.PI : 0);
      if (a1 - a0 < 0.01) return;
      const p0 = P(a0),
        p1 = P(a1);
      X.el(
        "path",
        {
          d: `M${p0[0].toFixed(1)} ${p0[1].toFixed(1)} A${Ro} ${Ro} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`,
          fill: "none",
          stroke: X.C.pencil,
          "stroke-width": 0.7
        },
        gL
      );
    });
    /* Armränder und Wartelinie (Haifischzähne) */
    mouths.forEach(([, , a, d]) => {
      const ns = d === "N" || d === "S",
        sg = d === "S" || d === "E" ? 1 : -1,
        inner = Math.sqrt(Math.max(0, Ro * Ro - a * a)),
        edge = X.HT;
      if (ns) {
        ln(cx - a, cy + sg * inner, cx - a, cy + sg * edge);
        ln(cx + a, cy + sg * inner, cx + a, cy + sg * edge);
      } else {
        ln(cx + sg * inner, cy - a, cx + sg * edge, cy - a);
        ln(cx + sg * inner, cy + a, cx + sg * edge, cy + a);
      }
      /* Wartelinie: gerade quer über den Arm, die Enden stossen auf den Aussenrand des Rings; Haifischzähne rechts der Einfahrt, Spitze zu den Ankommenden */
      const [ux, uy] = X.DIR[d],
        ew = Math.sqrt(Math.max(0, Ro * Ro - a * a)),
        L = o => [cx + ux * ew + uy * o, cy + uy * ew - ux * o];
      const l0 = L(-a),
        l1 = L(a);
      ln(l0[0], l0[1], l1[0], l1[1], { "stroke-dasharray": "3 2" });
      for (let k = 0; k < 4; k++) {
        const [px, py] = L((a * (k + 0.5)) / 4),
          tw = a / 8,
          qx = -uy * tw,
          qy = ux * tw;
        X.el(
          "path",
          {
            d: `M${(px - qx).toFixed(1)} ${(py - qy).toFixed(1)} L${(px + qx).toFixed(1)} ${(py + qy).toFixed(1)} L${(px + ux * 4).toFixed(1)} ${(py + uy * 4).toFixed(1)} Z`,
            fill: "#fff",
            stroke: X.C.pencil,
            "stroke-width": 0.5
          },
          gL
        );
      }
    });
    /* Insel: gepflasterter Rand (darf überfahren werden) und Grün */
    X.el("circle", { cx, cy, r: Rp, fill: "#d9d2c3", stroke: X.C.pencil, "stroke-width": 0.6, "stroke-dasharray": "2 2" }, gL);
    X.el("circle", { cx, cy, r: Ri, fill: X.C.lawn, stroke: X.C.pencil, "stroke-width": 1.2 }, gL);
    X.el("circle", { cx: cx - 3, cy: cy - 2, r: 5.5, fill: "#7fae6b", stroke: X.C.pencil, "stroke-width": 0.6 }, gL);
    X.el("circle", { cx: cx + 4, cy: cy + 3, r: 3.5, fill: "#e4b84a", stroke: X.C.pencil, "stroke-width": 0.5 }, gL);
    /* Pfeile im Ring: gegen den Uhrzeigersinn */
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + (k * Math.PI) / 2,
        R = KREISEL.R,
        p0 = [cx + Math.cos(a + 0.22) * R, cy + Math.sin(a + 0.22) * R],
        p1 = [cx + Math.cos(a - 0.22) * R, cy + Math.sin(a - 0.22) * R],
        tg = [Math.sin(a - 0.22), -Math.cos(a - 0.22)],
        nx = [-tg[1], tg[0]];
      X.el(
        "path",
        {
          d: `M${p0[0].toFixed(1)} ${p0[1].toFixed(1)} A${R} ${R} 0 0 0 ${p1[0].toFixed(1)} ${p1[1].toFixed(1)} M${(p1[0] - tg[0] * 5 + nx[0] * 3.5).toFixed(1)} ${(p1[1] - tg[1] * 5 + nx[1] * 3.5).toFixed(1)} L${p1[0].toFixed(1)} ${p1[1].toFixed(1)} L${(p1[0] - tg[0] * 5 - nx[0] * 3.5).toFixed(1)} ${(p1[1] - tg[1] * 5 - nx[1] * 3.5).toFixed(1)}`,
          fill: "none",
          stroke: X.C.muted,
          "stroke-width": 1.3,
          opacity: 0.7
        },
        gL
      );
    }
  }
  function drawRoad(gF, gL, t) {
    const x0 = t.x * X.T,
      y0 = t.y * X.T,
      k = X.STREETS[t.kind],
      h = k.w / 2,
      ax = X.axisOf(t),
      /* Stadtplan: Kieswege in eigener Farbe statt mit einzelnen Steinchen */
      plan = !!X.Wd.haeuser,
      FARBE = plan && t.kind === "kiesweg" ? KIES : X.ROADC,
      L = [],
      F = [];
    const pts = a => a.map(p => p.map(n => n.toFixed(1)).join(",")).join(" ");
    if (t.kreisel) return drawKreisel(gF, gL, t, x0, y0);
    if (ax) {
      const A = [],
        B = [],
        busF = u => {
          if (!t.bus) return 0;
          const nb = t.busNb || {},
            a0 = ax === "EW" ? "W" : "N",
            a1 = ax === "EW" ? "E" : "S";
          return (
            (t.velo ? 14 : X.BUSW) *
            Math.min(nb[a0] ? 1 : Math.max(0, Math.min(1, (u - 10) / 30)), nb[a1] ? 1 : Math.max(0, Math.min(1, (X.T - 10 - u) / 30)))
          );
        };
      for (let u = 0; u <= X.T; u += 5) {
        const hw = X.halfAt(t, u) + (t.insel ? (X.INSEL / 2) * X.obstF(u) : 0),
          bay = t.bay ? X.bayAt(u) : 0,
          bs = busF(u);
        if (ax === "EW") {
          A.push([x0 + u, y0 + X.HT - hw - (t.bay === "N" ? bay : 0) - (t.bus === "N" ? bs : 0)]);
          B.push([x0 + u, y0 + X.HT + hw + (t.bay === "S" ? bay : 0) + (t.bus === "S" ? bs : 0)]);
        } else {
          A.push([x0 + X.HT - hw - (t.bay === "W" ? bay : 0) - (t.bus === "W" ? bs : 0), y0 + u]);
          B.push([x0 + X.HT + hw + (t.bay === "E" ? bay : 0) + (t.bus === "E" ? bs : 0), y0 + u]);
        }
      }
      X.el("polygon", { points: pts(A.concat(B.slice().reverse())), fill: FARBE, class: "road", "data-t": t.x + "," + t.y }, gF);
      [A, B].forEach(P => X.el("polyline", { points: pts(P), fill: "none", stroke: X.C.pencil, "stroke-width": 2 }, gL));
      if (t.kind === "kiesweg" && !plan) {
        for (let q = 0; q < 46; q++) {
          const u = X.hash(t.x, t.y, q) * X.T,
            o = (X.hash(t.y, q, t.x) - 0.5) * 2 * (h - 2);
          X.el(
            "circle",
            { cx: ax === "EW" ? x0 + u : x0 + X.HT + o, cy: ax === "EW" ? y0 + X.HT + o : y0 + u, r: 0.7, fill: X.C.muted, opacity: 0.55 },
            gL
          );
        }
      }
      if (t.insel) {
        const P2 = (u, o) => (ax === "EW" ? [x0 + u, y0 + X.HT + o] : [x0 + X.HT + o, y0 + u]),
          pts = [P2(38, 0), P2(55, -6), P2(95, -6), P2(112, 0), P2(95, 6), P2(55, 6)];
        X.el(
          "polygon",
          { points: pts.map(p => p.map(n => n.toFixed(1)).join(",")).join(" "), fill: X.C.lawn, stroke: X.C.pencil, "stroke-width": 2 },
          gL
        );
        [50, 100].forEach((u, k) => {
          const p = P2(u, 0);
          X.el("circle", { cx: p[0], cy: p[1], r: 3.4, fill: "#2f6fc0", stroke: "#fff", "stroke-width": 0.6 }, gL);
          X.el(
            "path",
            {
              d: `M${p[0] - 1.6} ${p[1] - 1.6} L${p[0] + 1.4} ${p[1] + 1.4} M${p[0] + 1.4} ${p[1] - 0.4} L${p[0] + 1.4} ${p[1] + 1.4} L${p[0] - 0.4} ${p[1] + 1.4}`,
              stroke: "#fff",
              "stroke-width": 0.7,
              fill: "none"
            },
            gL
          );
        });
      }
      if (t.eng) {
        const sd = t.eng,
          sg = sd === "S" || sd === "E" ? 1 : -1,
          pts = [];
        for (let u = 30; u <= 120; u += 5) {
          const f = X.obstF(u),
            o = sg * (h - X.ENG * f);
          pts.push(ax === "EW" ? [x0 + u, y0 + X.HT + o] : [x0 + X.HT + o, y0 + u]);
        }
        const edge = sg * h;
        pts.push(ax === "EW" ? [x0 + 120, y0 + X.HT + edge] : [x0 + X.HT + edge, y0 + 120]);
        pts.push(ax === "EW" ? [x0 + 30, y0 + X.HT + edge] : [x0 + X.HT + edge, y0 + 30]);
        X.el(
          "polygon",
          { points: pts.map(p => p.map(n => n.toFixed(1)).join(",")).join(" "), fill: X.C.lawn, stroke: X.C.pencil, "stroke-width": 2 },
          gL
        );
        const c = ax === "EW" ? [x0 + 75, y0 + X.HT + sg * (h - 10)] : [x0 + X.HT + sg * (h - 10), y0 + 75];
        X.el(
          "rect",
          { x: c[0] - 9, y: c[1] - 6, width: 18, height: 12, rx: 2, fill: "#c99a6b", stroke: X.C.pencil, "stroke-width": 0.6 },
          gL
        );
        X.el("circle", { cx: c[0], cy: c[1], r: 4.5, fill: X.C.lawn, stroke: X.C.pencil, "stroke-width": 0.5 }, gL);
      }
      if (k.drei && !t.to && !t.insel) {
        /* Autostrasse: durchgezogen zwischen den Richtungen, gestrichelt zwischen den zwei gleichen Spuren */
        const zd = zweiOf(t),
          sg = zd === "E" || zd === "N" ? 1 : -1;
        [
          [sg * (h / 3), "16 12", 1.3],
          [-sg * (h / 3), null, 1.6]
        ].forEach(([o, dash, sw]) => {
          const a = { stroke: X.C.pencil, "stroke-width": sw };
          if (dash) a["stroke-dasharray"] = dash;
          X.el(
            "line",
            ax === "EW"
              ? { ...a, x1: x0 + 4, y1: y0 + X.HT + o, x2: x0 + X.T - 4, y2: y0 + X.HT + o }
              : { ...a, x1: x0 + X.HT + o, y1: y0 + 4, x2: x0 + X.HT + o, y2: y0 + X.T - 4 },
            gL
          );
        });
        /* Pfeile in den Spuren */
        const dirs = [
          [(sg * (h * 2)) / 3, zd],
          [0, zd],
          [(-sg * (h * 2)) / 3, { E: "W", W: "E", N: "S", S: "N" }[zd]]
        ];
        dirs.forEach(([o, d]) => {
          if (t.pfeile) return;
          const cx = ax === "EW" ? x0 + X.HT : x0 + X.HT + o,
            cy = ax === "EW" ? y0 + X.HT + o : y0 + X.HT,
            [dx, dy] = { E: [1, 0], W: [-1, 0], N: [0, -1], S: [0, 1] }[d];
          X.el(
            "path",
            {
              d: `M${cx - dx * 9} ${cy - dy * 9} L${cx + dx * 9} ${cy + dy * 9} M${cx + dx * 9 - dy * 5 - dx * 6} ${cy + dy * 9 + dx * 5 - dy * 6} L${cx + dx * 9} ${cy + dy * 9} L${cx + dx * 9 + dy * 5 - dx * 6} ${cy + dy * 9 - dx * 5 - dy * 6}`,
              stroke: X.C.muted,
              "stroke-width": 1.4,
              fill: "none",
              opacity: 0.6
            },
            gL
          );
        });
      } else if (k.c && !t.to && !t.insel) {
        if (ax === "EW")
          X.el(
            "line",
            {
              x1: x0 + 4,
              y1: y0 + X.HT,
              x2: x0 + X.T - 4,
              y2: y0 + X.HT,
              stroke: X.C.pencil,
              "stroke-width": 1.3,
              "stroke-dasharray": "18 14"
            },
            gL
          );
        else
          X.el(
            "line",
            {
              x1: x0 + X.HT,
              y1: y0 + 4,
              x2: x0 + X.HT,
              y2: y0 + X.T - 4,
              stroke: X.C.pencil,
              "stroke-width": 1.3,
              "stroke-dasharray": "18 14"
            },
            gL
          );
      }
      if (t.bus) {
        const sg = t.bus === "S" || t.bus === "E" ? 1 : -1,
          pts = [];
        for (let u = 0; u <= X.T; u += 5) {
          const f = busF(u);
          if (f <= 0.5) continue;
          pts.push(ax === "EW" ? [x0 + u, y0 + X.HT + sg * h] : [x0 + X.HT + sg * h, y0 + u]);
        }
        if (pts.length > 1)
          X.el(
            "polyline",
            { points: pts.map(p => p.map(n => n.toFixed(1)).join(",")).join(" "), fill: "none", stroke: X.C.pencil, "stroke-width": 1.6 },
            gL
          );
        const bw = t.velo ? 14 : X.BUSW,
          c = ax === "EW" ? [x0 + X.HT, y0 + X.HT + sg * (h + bw / 2) + (t.velo ? 2.5 : 3)] : [x0 + X.HT + sg * (h + bw / 2), y0 + X.HT];
        X.el(
          "text",
          {
            x: c[0],
            y: c[1],
            "text-anchor": "middle",
            class: "hand",
            "font-size": t.velo ? 7.5 : 11,
            fill: t.velo ? "#2c8549" : X.C.ink,
            opacity: t.velo ? 0.9 : 0.55,
            "font-weight": 700,
            transform: ax === "NS" ? `rotate(-90 ${c[0]} ${c[1]})` : ""
          },
          gL
        ).textContent = t.velo ? "VELO" : "BUS";
        if (t.velo)
          [30, X.T - 30].forEach(u => {
            const q = ax === "EW" ? [x0 + u, y0 + X.HT + sg * (h + bw / 2)] : [x0 + X.HT + sg * (h + bw / 2), y0 + u];
            X.el("circle", { cx: q[0] - 2.2, cy: q[1], r: 1.8, fill: "none", stroke: "#2c8549", "stroke-width": 0.6 }, gL);
            X.el("circle", { cx: q[0] + 2.2, cy: q[1], r: 1.8, fill: "none", stroke: "#2c8549", "stroke-width": 0.6 }, gL);
          });
      }
      if (t.bay) {
        const s = t.bay,
          c =
            ax === "EW" ? [x0 + X.HT, y0 + X.HT + (s === "S" ? h + 16 : -h - 12)] : [x0 + X.HT + (s === "E" ? h + 15 : -h - 15), y0 + X.HT];
        X.el(
          "text",
          {
            x: c[0],
            y: c[1],
            "text-anchor": "middle",
            class: "hand",
            "font-size": 8,
            fill: X.C.muted,
            transform: ax === "NS" ? `rotate(-90 ${c[0]} ${c[1]})` : ""
          },
          gL
        ).textContent = "Ausweichstelle";
      }
      if (k.bridge) {
        [[-1], [1]].forEach(([sg]) => {
          const off = sg * (h + 3);
          if (ax === "EW") {
            X.el(
              "rect",
              {
                x: x0 + 2,
                y: y0 + X.HT + off - (sg < 0 ? 3 : 0),
                width: X.T - 4,
                height: 3,
                fill: X.C.paper,
                stroke: X.C.pencil,
                "stroke-width": 0.6
              },
              gL
            );
            for (let u = 2; u <= X.T - 2; u += 10)
              X.el("rect", { x: x0 + u - 1, y: y0 + X.HT + off - (sg < 0 ? 4 : 1), width: 2, height: 5, fill: X.C.pencil }, gL);
          } else {
            X.el(
              "rect",
              {
                x: x0 + X.HT + off - (sg < 0 ? 3 : 0),
                y: y0 + 2,
                width: 3,
                height: X.T - 4,
                fill: X.C.paper,
                stroke: X.C.pencil,
                "stroke-width": 0.6
              },
              gL
            );
            for (let u = 2; u <= X.T - 2; u += 10)
              X.el("rect", { x: x0 + X.HT + off - (sg < 0 ? 4 : 1), y: y0 + u - 1, width: 5, height: 2, fill: X.C.pencil }, gL);
          }
        });
      }
      return;
    }
    if (t.arms.length === 2) {
      // Kurve
      const [a, b] = t.arms,
        cx = x0 + (a === "E" || b === "E" ? X.T : 0),
        cy = y0 + (a === "S" || b === "S" ? X.T : 0),
        r1 = X.HT - h,
        r2 = X.HT + h;
      const ang = d => {
        const m = [x0 + X.HT + X.DIR[d][0] * X.HT, y0 + X.HT + X.DIR[d][1] * X.HT];
        return Math.atan2(m[1] - cy, m[0] - cx);
      };
      let a0 = ang(a),
        a1 = ang(b);
      let da = a1 - a0;
      if (da > Math.PI) da -= 2 * Math.PI;
      if (da < -Math.PI) da += 2 * Math.PI;
      const sw = da > 0 ? 1 : 0;
      const P = (r, an) => [cx + Math.cos(an) * r, cy + Math.sin(an) * r].map(n => n.toFixed(1)).join(" ");
      X.el(
        "path",
        {
          d: `M${P(r2, a0)} A${r2} ${r2} 0 0 ${sw} ${P(r2, a0 + da)} L${P(r1, a0 + da)} A${r1} ${r1} 0 0 ${1 - sw} ${P(r1, a0)} Z`,
          fill: FARBE,
          class: "road",
          "data-t": t.x + "," + t.y
        },
        gF
      );
      X.el(
        "path",
        { d: `M${P(r2, a0)} A${r2} ${r2} 0 0 ${sw} ${P(r2, a0 + da)}`, fill: "none", stroke: X.C.pencil, "stroke-width": 2 },
        gL
      );
      X.el(
        "path",
        { d: `M${P(r1, a0)} A${r1} ${r1} 0 0 ${sw} ${P(r1, a0 + da)}`, fill: "none", stroke: X.C.pencil, "stroke-width": 2 },
        gL
      );
      if (k.c)
        X.el(
          "path",
          {
            d: `M${P(X.HT, a0)} A${X.HT} ${X.HT} 0 0 ${sw} ${P(X.HT, a0 + da)}`,
            fill: "none",
            stroke: X.C.pencil,
            "stroke-width": 1.3,
            "stroke-dasharray": "18 14"
          },
          gL
        );
      return;
    }
    // Kreuzung, Einmündung, Sackgasse: jeder Arm mit eigener Breite (quer=…), Mitte als Rechteck in vier Vierteln
    const ah = d => X.STREETS[X.armKind(t, d)].w / 2,
      hx = Math.max(...["N", "S"].filter(d => t.arms.includes(d)).map(ah), 0) || h,
      hy = Math.max(...["W", "E"].filter(d => t.arms.includes(d)).map(ah), 0) || h;
    X.el(
      "rect",
      { x: x0 + X.HT - hx, y: y0 + X.HT - hy, width: 2 * hx, height: 2 * hy, fill: FARBE, class: "road", "data-t": t.x + "," + t.y },
      gF
    );
    const line = (a, b, c, d) =>
      X.el("line", { x1: a, y1: b, x2: c, y2: d, stroke: X.C.pencil, "stroke-width": 0.7, "stroke-linecap": "round" }, gL);
    ["N", "E", "S", "W"].forEach(d => {
      const has = t.arms.includes(d),
        a = has ? ah(d) : 0,
        ns = d === "N" || d === "S",
        sg = d === "S" || d === "E" ? 1 : -1;
      if (ns) {
        const yb = y0 + X.HT + sg * hy,
          ye = d === "N" ? y0 : y0 + X.T;
        if (has) {
          X.el(
            "rect",
            {
              x: x0 + X.HT - a,
              y: Math.min(yb, ye),
              width: 2 * a,
              height: X.HT - hy,
              fill: FARBE,
              class: "road",
              "data-t": t.x + "," + t.y
            },
            gF
          );
          line(x0 + X.HT - a, yb, x0 + X.HT - a, ye);
          line(x0 + X.HT + a, yb, x0 + X.HT + a, ye);
          if (a < hx) {
            line(x0 + X.HT - hx, yb, x0 + X.HT - a, yb);
            line(x0 + X.HT + a, yb, x0 + X.HT + hx, yb);
          }
        } else line(x0 + X.HT - hx, yb, x0 + X.HT + hx, yb);
      } else {
        const xb = x0 + X.HT + sg * hx,
          xe = d === "W" ? x0 : x0 + X.T;
        if (has) {
          X.el(
            "rect",
            {
              x: Math.min(xb, xe),
              y: y0 + X.HT - a,
              width: X.HT - hx,
              height: 2 * a,
              fill: FARBE,
              class: "road",
              "data-t": t.x + "," + t.y
            },
            gF
          );
          line(xb, y0 + X.HT - a, xe, y0 + X.HT - a);
          line(xb, y0 + X.HT + a, xe, y0 + X.HT + a);
          if (a < hy) {
            line(xb, y0 + X.HT - hy, xb, y0 + X.HT - a);
            line(xb, y0 + X.HT + a, xb, y0 + X.HT + hy);
          }
        } else line(xb, y0 + X.HT - hy, xb, y0 + X.HT + hy);
      }
      if (has && X.STREETS[X.armKind(t, d)].c) {
        const m = [x0 + X.HT + X.DIR[d][0] * X.HT, y0 + X.HT + X.DIR[d][1] * X.HT],
          off = ns ? hy : hx,
          e = [x0 + X.HT + X.DIR[d][0] * (off + 2), y0 + X.HT + X.DIR[d][1] * (off + 2)];
        X.el("line", { x1: m[0], y1: m[1], x2: e[0], y2: e[1], stroke: X.C.pencil, "stroke-width": 1.3, "stroke-dasharray": "18 14" }, gL);
      }
    });
    if (t.arms.length >= 3) {
      const q = { stroke: X.C.muted, "stroke-width": 0.6, "stroke-dasharray": "3 3", opacity: 0.7 };
      X.el("line", { x1: x0 + X.HT - hx, y1: y0 + X.HT, x2: x0 + X.HT + hx, y2: y0 + X.HT, ...q }, gL);
      X.el("line", { x1: x0 + X.HT, y1: y0 + X.HT - hy, x2: x0 + X.HT, y2: y0 + X.HT + hy, ...q }, gL);
    }
    if (t.arms.length === 1) {
      /* Sackgasse mit Wendeplatz: runder Platz, Insel in der Mitte, offen zum Arm */
      const d = t.arms[0],
        cx = x0 + X.HT,
        cy = y0 + X.HT,
        Ro = Math.min(X.HT - 4, 38 + h),
        Ri = Math.max(6, 38 - h),
        aa = Math.atan2(X.DIR[d][1], X.DIR[d][0]),
        dl = Math.asin(Math.min(0.99, h / Ro));
      X.el("circle", { cx, cy, r: Ro, fill: FARBE, class: "road", "data-t": t.x + "," + t.y }, gF);
      X.el("circle", { cx, cy, r: Ro - 1, fill: FARBE }, gL);
      const P = an => [cx + Math.cos(an) * Ro, cy + Math.sin(an) * Ro].map(n => n.toFixed(1)).join(" ");
      X.el("path", { d: `M${P(aa + dl)} A${Ro} ${Ro} 0 1 1 ${P(aa - dl)}`, fill: "none", stroke: X.C.pencil, "stroke-width": 2 }, gL);
      const m1 = [cx + Math.cos(aa) * Ro * Math.cos(dl) - Math.sin(aa) * h, cy + Math.sin(aa) * Ro * Math.cos(dl) + Math.cos(aa) * h],
        m2 = [cx + Math.cos(aa) * Ro * Math.cos(dl) + Math.sin(aa) * h, cy + Math.sin(aa) * Ro * Math.cos(dl) - Math.cos(aa) * h];
      [m1, m2].forEach(q =>
        X.el(
          "line",
          {
            x1: q[0],
            y1: q[1],
            x2: q[0] + X.DIR[d][0] * (X.HT - Ro * Math.cos(dl)),
            y2: q[1] + X.DIR[d][1] * (X.HT - Ro * Math.cos(dl)),
            stroke: X.C.pencil,
            "stroke-width": 2
          },
          gL
        )
      );
      X.el("circle", { cx, cy, r: Ri, fill: X.C.lawn, stroke: X.C.pencil, "stroke-width": 2 }, gL);
      if (plan) return;
      X.tree(gL, cx, cy, 1, 0.55);
      X.el(
        "text",
        {
          x: cx - X.DIR[d][0] * (Ri + (Ro - Ri) / 2),
          y: cy - X.DIR[d][1] * (Ri + (Ro - Ri) / 2) + 3,
          "text-anchor": "middle",
          class: "hand",
          "font-size": 8,
          fill: X.C.muted
        },
        gL
      ).textContent = "Wendeplatz";
    }
  }
  return { drawRoad };
}
