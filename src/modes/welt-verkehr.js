/* ausgelagert aus welt.js (Aufräumen 21.11.2026). X: Brücke zum Spielzustand. */
export function makeVerkehrBild(X) {
  /* ---------- Verkehr zeichnen (V4) ---------- */
  function curNpc(now) {
    if (X.anim) {
      const p = X.anim.dur ? Math.min(1, (now - X.anim.t0) / X.anim.dur) : 1;
      if (X.anim.sp) return X.npcPos(X.NST, X.anim.nsp || [], p * X.anim.tEnd, X.anim.T);
      if (X.anim.nFrom) {
        const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        return X.anim.nFrom.map((a, i) => a + (X.anim.nTo[i] - a) * e);
      }
    }
    return X.holdNpc || X.NST.map(q => q.s);
  }
  function npcSide(v) {
    if (v.s0 >= 0) return "ab " + v.dir.split(" → ")[0];
    const p = X.sample(v.route, -5),
      W2 = X.Wd.cols * X.TILE,
      H2 = X.Wd.rows * X.TILE;
    return p.x <= 2 ? "von links" : p.x >= W2 - 2 ? "von rechts" : p.y <= 2 ? "von oben" : p.y >= H2 - 2 ? "von unten" : "";
  }
  function drawNpc(now, seed) {
    if (!X.gNpc) return;
    X.gNpc.innerHTML = "";
    X.gNpcG.innerHTML = "";
    const TV = X.Wd.traffic || [];
    if (!TV.length) return;
    X.drawLotse();
    const ns = curNpc(now),
      c = X.Wd.start + X.round,
      ink = "#6f6f6f";
    TV.forEach((v, i) => {
      if (!X.npcActive(X.NST[i])) return;
      const B = X.bodyAt(v, ns[i]);
      X.drawVehicle(X.gVehO && X.E.ebeneVon(B) === "oben" ? X.gVehO : X.gNpc, v, B, seed + 50 + i * 5, { color: X.C.npc });
      /* Blinker vor dem Abbiegen */
      const tn = X.E.turnAhead(v, ns[i]);
      if (tn) {
        const sx = tn === "R" ? -B.ay : B.ay,
          sy = tn === "R" ? B.ax : -B.ax,
          hw = (v.W || 20) / 2;
        [
          [B.f.x, B.f.y],
          [B.r.x, B.r.y]
        ].forEach(([x, y]) =>
          X.el(
            "circle",
            { cx: x + sx * hw, cy: y + sy * hw, r: 3.2, fill: "#ffa31a", stroke: "#8a5a00", "stroke-width": 0.8, class: "blinker" },
            X.gNpc
          )
        );
      }
    });
    if (X.anim || X.finished) return;
    const tag = (B, t, col) => {
      const h2 = Math.abs(B.ax) > 0.5,
        x = B.f.x + B.ax * (h2 ? 5 : 0),
        y = B.f.y + B.ay * (h2 ? 0 : 12) + (h2 ? 3 : B.ay > 0 ? 6 : 0);
      return (X.el(
        "text",
        {
          x,
          y,
          "text-anchor": h2 ? (B.ax > 0 ? "start" : "end") : "middle",
          class: "hand",
          "font-size": 9,
          fill: col || ink,
          stroke: X.C.paper,
          "stroke-width": 2.8,
          "paint-order": "stroke"
        },
        X.gNpcG
      ).textContent = t);
    };
    TV.forEach((v, i) => {
      const st = X.NST[i];
      if (!X.npcActive(st)) return;
      const k = X.NP.sp[i] || 0;
      if (k > 0) {
        const B = X.bodyAt(v, st.s + k),
          pts = [];
        for (let q = st.s; q <= st.s + k + 0.01; q += 0.25) {
          const L2 = X.lane(v, X.sample(v.route, q), 0);
          pts.push(L2.x.toFixed(1) + "," + L2.y.toFixed(1));
        }
        X.el("polyline", { points: pts.join(" "), fill: "none", stroke: ink, "stroke-width": 1.2, opacity: 0.8 }, X.gNpcG);
        (B.polys || [B.poly]).forEach(P =>
          X.el(
            "polygon",
            {
              points: P.map(p => p.map(n => n.toFixed(1)).join(",")).join(" "),
              fill: "rgba(160,160,160,.12)",
              stroke: ink,
              "stroke-width": 0.8,
              "stroke-dasharray": "2.5 2"
            },
            X.gNpcG
          )
        );
        tag(B, k * 10 + " km/h");
      } else if (!X.npcWaiting(v, st)) {
        const B0 = X.bodyAt(v, st.s),
          w = X.WHY_DE[X.NP.why[i]] || "";
        tag(B0, "wartet" + (w ? ": " + w : ""), "#8a5a00");
      }
    });
    /* Wer kommt bald dazu? Marke am Kartenrand */
    const groups = new Map();
    TV.forEach((v, i) => {
      const st = X.NST[i];
      if (st.gone || !X.npcWaiting(v, st) || v.from > c + 4) return;
      if (st.on && X.NP.sp[i] > 0) return;
      const sp0 = X.sample(v.route, v.s0 < 0 ? -3.6 : -0.8),
        o = sp0.hr + 16,
        q = { x: sp0.x - sp0.ty * o, y: sp0.y + sp0.tx * o },
        key = Math.round(q.x / 20) + "," + Math.round(q.y / 20);
      if (!groups.has(key)) groups.set(key, { q, v, items: [] });
      groups.get(key).items.push({ v, st });
    });
    groups.forEach(g => {
      const lines = g.items
        .slice(0, 3)
        .map(o => `${o.v.label} ${o.v.from <= c ? (o.st.on ? "wartet" : "sobald Platz") : X.fmtTime(o.v.from)}`);
      const w = Math.max(...lines.map(t => t.length)) * 4.6 + 12,
        h = lines.length * 11 + 5,
        x = Math.max(3, Math.min(X.Wd.cols * X.TILE - w - 3, g.q.x - w / 2)),
        y = Math.max(3, Math.min(X.Wd.rows * X.TILE - h - 3, g.q.y - h / 2));
      X.el(
        "rect",
        { x, y, width: w, height: h, rx: 4, fill: "#f1f1f1", stroke: ink, "stroke-width": 0.7, "stroke-dasharray": "3 2" },
        X.gNpcG
      );
      lines.forEach(
        (t, k) =>
          (X.el(
            "text",
            { x: x + w / 2, y: y + 11 + k * 11, "text-anchor": "middle", class: "hand", "font-size": 9, fill: "#333" },
            X.gNpcG
          ).textContent = t)
      );
    });
  }
  function verkehrHTML() {
    const TV = X.Wd.traffic || [];
    if (!TV.length) return "";
    const c = X.Wd.start + X.round;
    const on = TV.filter((v, i) => X.npcActive(X.NST[i]) && !X.npcWaiting(v, X.NST[i])).length;
    const next = TV.map((v, i) => ({ v, st: X.NST[i] }))
      .filter(o => !o.st.gone && X.npcWaiting(o.v, o.st))
      .slice(0, 3);
    return `<span class="train"><b>Verkehr</b> <span class="npcchip" aria-hidden="true"></span> ${on} unterwegs${next.length ? ` <span class="meta">· kommt: ${next.map(o => `${X.esc(o.v.label)} ${o.v.from <= c ? "jetzt" : X.fmtTime(o.v.from)} ${npcSide(o.v)}`).join(", ")}</span>` : ""}</span>`;
  }
  return { curNpc, drawNpc, verkehrHTML };
}
