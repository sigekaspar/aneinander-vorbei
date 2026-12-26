/* ausgelagert aus strasse.js (Aufräumen 21.11.2026). X: Brücke zum Spielzustand. */
export function makeStrasseKarte(X) {
  function buildMap() {
    X.svg.innerHTML = "";
    X.pen(X.svg);
    X.CK_PL.length = 0;
    X.CK_TR.length = 0;
    let mt = 0,
      mb = 0;
    for (let x = 0; x <= X.L.length; x += 5) {
      mt = Math.min(mt, X.E.topE(X.L, x));
      mb = Math.max(mb, X.E.botE(X.L, x));
    }
    const DKK = window.DRUCK_KARTE ? Math.max(1, X.L.length / 820) : 1,
      MT = 104 * DKK,
      MB = window.DRUCK_KARTE ? 104 * DKK : 108;
    X.VB = { x: -14, y: mt - MT, w: X.L.length + 28, h: mb + MB - (mt - MT) };
    X.svg.setAttribute("viewBox", `${X.VB.x} ${X.VB.y} ${X.VB.w} ${X.VB.h}`);
    X.el("rect", { x: X.VB.x, y: X.VB.y, width: X.VB.w, height: X.VB.h, fill: "#fff" }, X.svg);
    const map = X.el("g", {}, X.svg),
      BLK = []; /* Platzplan: Strasse und Bach – dort steht kein Baum */
    // Bach unter der Brücke
    X.L.sections
      .filter(s => s.bridge)
      .forEach(s => {
        const a = s.x0 + 16,
          b = s.x1 - 16,
          lb = [],
          rb = [];
        for (let y = X.VB.y; y <= X.VB.y + X.VB.h; y += 4) {
          lb.push([a + Math.sin(y / 13) * 3, y]);
          rb.push([b + Math.sin(y / 11 + 1) * 3, y]);
        }
        BLK.push(
          X.el(
            "polygon",
            {
              points: lb
                .concat(rb.slice().reverse())
                .map(p => p.join(","))
                .join(" "),
              fill: X.C.water,
              opacity: 0.7
            },
            map
          )
        );
        [lb, rb].forEach(bk =>
          X.el("polyline", { points: bk.map(p => p.join(",")).join(" "), fill: "none", stroke: X.INK, "stroke-width": 1 }, map)
        );
        X.txt(map, (a + b) / 2, X.VB.y + X.VB.h - 14, "Bach", { size: 9, fill: "#555" });
      });
    // Strasse: exakt, hellgrau, klare Ränder
    const tp = [],
      bp = [];
    for (let x = 0; x <= X.L.length; x += 5) {
      tp.push([x, X.E.topE(X.L, x)]);
      bp.push([x, X.E.botE(X.L, x)]);
    }
    const road = X.el(
      "polygon",
      {
        points: tp
          .concat(bp.slice().reverse())
          .map(p => p.join(","))
          .join(" "),
        fill: X.ROAD,
        class: "road"
      },
      map
    );
    BLK.push(road);
    road.addEventListener("click", e => {
      const s = X.E.sectionAt(X.L, X.svgX(e));
      X.say(X.STREET_INFO[s.key] || s.n);
    });
    [tp, bp].forEach(pts =>
      X.el(
        "polyline",
        { points: pts.map(p => p.join(",")).join(" "), fill: "none", stroke: X.INK, "stroke-width": 2.2, "stroke-linejoin": "round" },
        map
      )
    );
    X.L.sections.forEach(s => {
      if (s.c) for (let x = s.x0 + 12; x + 18 < s.x1 - 8; x += 32) X.line(map, x, 0, x + 18, 0, { sw: 1.4 });
    });
    X.L.sections.forEach(s => {
      if (s.key !== "kiesweg") return;
      for (let x = s.x0 + 3, k = 0; x < s.x1 - 3; x += 4, k++)
        X.el("circle", { cx: x + ((k * 13) % 7) / 2, cy: (((k * 37) % 100) / 100 - 0.5) * (s.w - 4), r: 0.7, fill: "#999" }, map);
    });
    X.L.sections.forEach(s => {
      if (!s.bridge) return;
      const x0 = s.x0 + 4,
        x1 = s.x1 - 4,
        m = (x0 + x1) / 2;
      [
        [X.E.topE(X.L, m) - 3, -1],
        [X.E.botE(X.L, m) + 3, 1]
      ].forEach(([ry, sd]) => {
        X.el("rect", { x: x0, y: sd < 0 ? ry - 3 : ry, width: x1 - x0, height: 3, fill: "#fff", stroke: X.INK, "stroke-width": 0.8 }, map);
        for (let x = x0; x <= x1; x += 10) X.el("rect", { x: x - 1, y: sd < 0 ? ry - 4 : ry - 1, width: 2, height: 5, fill: X.INK }, map);
      });
    });
    // Verkehrsinsel, Einengung
    (X.L.islands || []).forEach(o => {
      X.el(
        "polygon",
        {
          points: [
            [o.x - 37, 0],
            [o.x - 20, -6],
            [o.x + 20, -6],
            [o.x + 37, 0],
            [o.x + 20, 6],
            [o.x - 20, 6]
          ]
            .map(p => p.join(","))
            .join(" "),
          fill: "#fff",
          stroke: X.INK,
          "stroke-width": 1.2
        },
        map
      );
      [-28, 28].forEach(dx => {
        X.el("circle", { cx: o.x + dx, cy: 0, r: 3.4, fill: "#2f6fc0", stroke: "#fff", "stroke-width": 0.6 }, map);
      });
      X.txt(map, o.x, -X.E.half(X.L, o.x) - 14, "Verkehrsinsel", { size: 9, fill: "#555" });
    });
    (X.L.narrows || []).forEach(o => {
      const sg = o.side,
        pts = [];
      for (let x = o.x - 42; x <= o.x + 42; x += 3) pts.push([x, sg > 0 ? X.E.botE(X.L, x) : X.E.topE(X.L, x)]);
      const e = sg * X.E.half(X.L, o.x);
      pts.push([o.x + 42, e], [o.x - 42, e]);
      X.el(
        "polygon",
        { points: pts.map(p => p.map(n => n.toFixed(1)).join(",")).join(" "), fill: "#fff", stroke: X.INK, "stroke-width": 1.2 },
        map
      );
      X.shape(map, "rectangle", [o.x - 9, e - sg * 16 - 6, 18, 12], "#c99a6b", { sw: 0.9 });
      X.ckTree(map, o.x, e - sg * 16, 0.45);
    });
    X.L.bays.forEach(b =>
      X.txt(map, (b.x0 + b.x1) / 2, b.side * (X.E.half(X.L, (b.x0 + b.x1) / 2) + X.BAYD * 0.55) + 3, "Ausweichstelle", {
        size: 9,
        fill: "#555"
      })
    );
    (X.L.buses || []).forEach(b => {
      const sg = b.side,
        pts = [];
      for (let x = b.x0; x <= b.x1; x += 5) pts.push([x, sg * X.E.half(X.L, x)]);
      X.el(
        "polyline",
        { points: pts.map(p => p.map(n => n.toFixed(1)).join(",")).join(" "), fill: "none", stroke: X.INK, "stroke-width": 1.6 },
        map
      );
      for (let x = b.x0 + 40; x < b.x1 - 30; x += 200)
        X.txt(map, x, sg * (X.E.half(X.L, x) + X.E.BUSW / 2) + 4, "BUS", { size: 12, bold: 1, fill: "#999" });
    });
    (X.L.deliveries || []).forEach(d => {
      const pz = X.L.vehicles.find(v => v.key === "pizza"),
        side = pz && pz.dir > 0 ? 1 : -1,
        cx = (d.x0 + d.x1) / 2,
        ey = side < 0 ? X.E.topE(X.L, cx) : X.E.botE(X.L, cx),
        sy = ey + side * 20;
      X.line(map, cx, ey, cx, sy, { sw: 0.8 });
      X.el(
        "rect",
        { x: cx - 24, y: side < 0 ? sy - 16 : sy, width: 48, height: 16, rx: 3, fill: X.C.yel, stroke: X.INK, "stroke-width": 0.8 },
        map
      );
      X.txt(map, cx, (side < 0 ? sy - 16 : sy) + 11.5, "Pizza: " + d.name, { size: 9 });
    });
    X.L.stops.forEach(st => {
      const v = X.L.vehicles.find(v => v.line === st.line),
        side = v && v.dir > 0 ? 1 : -1,
        pts = [];
      for (let x = st.x0, k = 0; x <= st.x1 + 0.1; x += 7.5, k++) {
        const hw = X.E.half(X.L, x);
        pts.push([x, side * (k % 2 ? hw - 8 : hw - 1.5)]);
      }
      X.el(
        "polyline",
        { points: pts.map(p => p.join(",")).join(" "), fill: "none", stroke: "#e7b416", "stroke-width": 1.8, "stroke-linejoin": "round" },
        map
      );
      const cx = (st.x0 + st.x1) / 2,
        ey = side < 0 ? X.E.topE(X.L, cx) : X.E.botE(X.L, cx),
        sy = ey + side * 22;
      X.line(map, cx, ey + side * 2, cx, sy, { sw: 0.8 });
      X.el(
        "rect",
        { x: cx - 17, y: side < 0 ? sy - 18 : sy, width: 34, height: 18, rx: 2, fill: X.C.yel, stroke: X.INK, "stroke-width": 0.8 },
        map
      );
      X.txt(map, cx, (side < 0 ? sy - 18 : sy) + 13, st.line, { size: 12, cls: "num", bold: 1 });
    });
    if (X.L.wall) {
      X.line(map, X.L.wall.x, X.VB.y + 4, X.L.wall.x, X.VB.y + X.VB.h - 14, { stroke: "#a777ff", sw: 2, dash: "7 4" });
      X.txt(map, X.L.wall.x + 4, X.VB.y + 14, "Sichtwand", { size: 10, fill: "#7b55c9", anchor: "start" });
    }
    // Wegweiser und Tempotafeln
    X.L.sections.forEach(s => {
      const name = s.n,
        w = name.length * 5.4 + 12,
        x = s.x0 + 12,
        y = Math.min(X.E.topE(X.L, x), X.E.topE(X.L, x + w)) - 27;
      const tag = X.el(
        "polygon",
        {
          points: [
            [x, y - 9],
            [x + w, y - 9],
            [x + w + 8, y],
            [x + w, y + 9],
            [x, y + 9]
          ]
            .map(p => p.join(","))
            .join(" "),
          fill: "#fff",
          stroke: X.INK,
          "stroke-width": 1,
          class: "road"
        },
        map
      );
      tag.addEventListener("click", () => X.say(X.STREET_INFO[s.key]));
      X.line(map, x + 6, y + 9, x + 6, y + 16, { sw: 0.8 });
      X.txt(map, x + 5, y + 4, name, { size: 11, anchor: "start" });
      X.speedSign(map, s.x0 + 20, X.E.botE(X.L, s.x0 + 20) + 16, s.v);
      if (s.x1 - s.x0 > 150) X.speedSign(map, s.x1 - 20, X.E.topE(X.L, s.x1 - 20) - 16, s.v);
    });
    // Orte und Zielfahnen: Orte stehen direkt am Strassenrand, beim Start und gleich nach dem Ziel des Fahrzeugs
    /* gemeinsamer Platzplan: je Strassenseite ein Streifen (oben/unten), belegt wird ein Stück von x0 bis x1 */
    const platz = X.makePlatz(),
      seite = bt => (bt ? "unten" : "oben"),
      belege = (bt, x0, x1) => platz.reserve({ x: x0, y: 0, w: x1 - x0, h: 1 }, seite(bt)),
      free = (bt, x0, x1) =>
        x0 > -12 &&
        x1 < X.L.length + 12 &&
        platz.free({ x: x0, y: 0, w: x1 - x0, h: 1 }, [seite(bt)]) &&
        !X.L.sections.some(sc => sc.bridge && x1 > sc.x0 - 10 && x0 < sc.x1 + 10);
    X.L.sections.forEach(sc => {
      const w = sc.n.length * 5.4 + 12;
      belege(false, sc.x0 + 4, sc.x0 + 26 + w);
      belege(true, sc.x0 + 6, sc.x0 + 34);
      if (sc.x1 - sc.x0 > 150) belege(false, sc.x1 - 34, sc.x1 - 6);
    });
    X.L.stops.concat(X.L.deliveries || []).forEach(o => {
      const cx = (o.x0 + o.x1) / 2;
      belege(true, cx - 28, cx + 28);
      belege(false, cx - 28, cx + 28);
    });
    const edgeY = (bt, x0, x1) => {
      let e = bt ? -1e9 : 1e9;
      for (let x = Math.max(0, x0); x <= Math.min(X.L.length, x1); x += 5)
        e = bt ? Math.max(e, X.E.botE(X.L, x)) : Math.min(e, X.E.topE(X.L, x));
      return e === 1e9 || e === -1e9 ? (bt ? 40 : -40) : e;
    };
    const DK = !!window.DRUCK_KARTE,
      DKS = DKK; /* Druckvorlage: Orte als gedrehte Schrift mit Linie, ohne Häuser und ohne Feld-Lineal */
    const house = (bt, want, kind, label, col) => {
      if (DK) {
        if (!label) return false;
        const fs = Math.min(17, 92 / (label.length * 0.5)) * DKS;
        for (let d = 0; d <= 600; d += 6)
          for (const sg of d ? [1, -1] : [1]) {
            const x = want + 50 + sg * d;
            const hw = 12 * DKS;
            if (!free(bt, x - hw, x + hw)) continue;
            const e = edgeY(bt, x - 4, x + 4),
              y0 = bt ? e + 3 : e - 3,
              y1 = bt ? e + 13 : e - 13;
            belege(bt, x - hw - 1, x + hw + 1);
            X.line(map, x, y0, x, y1, { stroke: col, sw: 2.4 * DKS });
            X.txt(map, x + fs * 0.35, bt ? y1 + 2 : y1 - 2, label, { size: fs, anchor: bt ? "end" : "start", rot: -90 });
            return true;
          }
        return false;
      }
      for (let d = 0; d <= 600; d += 10)
        for (const sg of d ? [1, -1] : [1]) {
          const x = want + sg * d;
          if (!free(bt, x - 4, x + 104)) continue;
          const e = edgeY(bt, x, x + 100),
            y = bt ? e + 10 : e - 70;
          belege(bt, x - 4, x + 104);
          const OL = label ? X.ortLookOf(X.L, label) : null;
          if (OL) {
            const g2 = X.el("g", { class: "p3d" }, map);
            X.lookImage(g2, OL, x + 50, y + 30, 64, 0);
            X.CK_PL.push({ g: g2, kind: "bild", url: OL, x, y, up: bt });
          } else X.ckPlace(map, kind, x, y, bt);
          X.CK_PL[X.CK_PL.length - 1].name = label;
          if (label) {
            const ly = bt ? y + 74 : y - 4;
            X.txt(map, x + 50, ly, label, { size: 12 });
            X.line(map, x + 50 - label.length * 2.8, ly + 3, x + 50 + label.length * 2.8, ly + 3, { stroke: col, sw: 2 });
          }
          return true;
        }
      return false;
    };
    const seen = {};
    X.L.vehicles.forEach(v => {
      const c = X.pcol(v.pi),
        bt = v.dir > 0;
      const gx = v.goal,
        y0 = v.dir > 0 ? 0 : X.E.topE(X.L, gx),
        y1 = v.dir > 0 ? X.E.botE(X.L, gx) : 0;
      X.line(map, gx, y0, gx, y1, { stroke: c, sw: 1.4, dash: "3 2" });
      const fy = v.dir > 0 ? y1 + 4 : y0 - 16;
      X.line(map, gx, fy, gx, fy + 12, { sw: 0.8 });
      X.el(
        "polygon",
        { points: `${gx},${fy} ${gx + v.dir * 10},${fy + 3} ${gx},${fy + 6}`, fill: c, stroke: X.INK, "stroke-width": 0.6 },
        map
      );
      belege(bt, gx - 6, gx + 16);
    });
    X.L.vehicles.forEach(v => {
      const c = X.pcol(v.pi),
        bt = v.dir > 0;
      if (v.from && !seen[v.from]) {
        seen[v.from] = 1;
        house(bt, v.x - (v.dir * v.L) / 2 - 50, X.kindOf(v.from), v.from, c);
      }
      if (v.to && !seen[v.to]) {
        seen[v.to] = 1;
        house(bt, v.dir > 0 ? v.goal + 12 : v.goal - 112, X.kindOf(v.to), v.to, c);
      }
      (v.via || []).forEach(w => {
        /* über: Haltestrich auf der Strasse und das Haus daneben */
        const y0 = X.E.topE(X.L, w.x),
          y1 = X.E.botE(X.L, w.x);
        X.line(map, w.x, y0 + 2, w.x, y1 - 2, { stroke: c, sw: 2.2, dash: "2 3" });
        if (!seen[w.name]) {
          seen[w.name] = 1;
          house(bt, w.x - 50, X.kindOf(w.name), w.name, c);
        }
      });
    });
    /* Kulisse: Häuser ohne Namen und Bäume am Strassenrand */
    let k = 0;
    [false, true].forEach(bt => {
      for (let x = 10; x < X.L.length - 60; x += 24) {
        if (!free(bt, x - 4, x + 104)) continue;
        if (!DK && (x * 13 + (bt ? 7 : 0)) % 9 < 4) {
          house(bt, x, "haus", "", "");
          x += 90;
          continue;
        }
        if (free(bt, x - 4, x + 30)) {
          const e = edgeY(bt, x, x + 24);
          X.ckTree(map, x + 12, bt ? e + 34 + ((k * 7) % 14) : e - 34 - ((k * 7) % 14), 0.9, k++ % 2);
          belege(bt, x - 4, x + 30);
          x += 20;
        }
      }
    });
    try {
      /* eingescannte Bilder belegen ihren Platz: keine Bäume und keine Cockpit-Häuser darunter */
      const PR = (X.L.pics || [])
        .filter(q => (X.L.bilder || {})[q.id])
        .map(q => {
          const s = (q.s || 1) * X.PIC * 0.7;
          return { x: q.x - s / 2, y: q.y - s / 2, w: s, h: s };
        });
      X.PLAN_R = X.makePlan(X.svg, BLK, 150, PR);
      X.LAST_PRUNED = X.pruneTrees(X.PLAN_R, X.CK_TR, t => t.s > 0.5);
    } catch (e) {
      X.LAST_PRUNED = -1;
      X.PLAN_R = null;
    }
    const ty = X.VB.y + X.VB.h - 9;
    if (!DK)
      for (let x = 0; x <= X.L.length; x += X.FELD) {
        X.line(map, x, ty, x, ty + (x % 150 === 0 ? 6 : 3.5), { stroke: "#888", sw: 0.6 });
        X.txt(map, x, ty - 1.5, String(x / 10), { size: x % 150 === 0 ? 8.5 : 7, fill: x % 150 === 0 ? "#444" : "#888", anchor: "middle" });
      }
    if (!DK) X.txt(map, X.L.length * 0.42 + 15, ty - 11, "Zahlen in cm · ein Feld = 3 cm = 10 km/h", { size: 7.5, fill: "#777" });
    X.gGhost = X.el("g", {}, X.svg);
    X.gBlk = X.el("g", {}, X.svg);
    X.gVeh = X.el("g", {}, X.svg);
    X.gBub = X.el("g", {}, X.svg);
    const gTop = X.el("g", {}, X.svg);
    (X.L.tunnels || []).forEach(o => {
      const hh = Math.max(-X.E.topE(X.L, (o.x0 + o.x1) / 2), X.E.botE(X.L, (o.x0 + o.x1) / 2)) + 10;
      X.el(
        "rect",
        { x: o.x0, y: -hh, width: o.x1 - o.x0, height: 2 * hh, rx: 4, fill: "#d9d9d9", stroke: X.INK, "stroke-width": 1.4 },
        gTop
      );
      X.hatch(gTop, "rectangle", [o.x0, -hh, o.x1 - o.x0, 2 * hh], "#9a9a9a", { gap: 5, off: 0 });
      [o.x0, o.x1 - 6].forEach(x => X.el("rect", { x, y: -hh, width: 6, height: 2 * hh, fill: X.INK, opacity: 0.75 }, gTop));
      X.txt(gTop, (o.x0 + o.x1) / 2, 4, "Tunnel", { size: 13, halo: 3 });
    });
    X.gFog = X.el("g", {}, X.svg);
    X.gFx = X.el("g", {}, X.svg);
    X.gHit = X.el("g", {}, X.svg);
    X.gErr = X.el("g", { "pointer-events": "none" }, X.svg);
    X.drawErr();
    X.vehG = X.L.vehicles.map((v, i) => {
      const LK = X.lookOf(X.L, v);
      if (!LK && v.key === "gelenkbus") {
        /* zwei Hälften; die hintere dreht sich beim Spurwechsel um das Gelenk (Knick) */
        const g = X.el("g", { class: "veh gelenk" }, X.gVeh),
          h = v.L / 2,
          col = X.pcol(v.pi),
          r = X.el("g", { class: "hinten" }, g);
        X.vehicleTop(X.el("g", { transform: `translate(${-h / 2 - 0.5} 0)` }, r), "seg", h - 1, v.W, col, { last: true, cab2: false });
        X.el("rect", { x: -2.5, y: -v.W / 2 + 1.5, width: 5, height: v.W - 3, rx: 1, fill: "#3a3a3a" }, g);
        X.vehicleTop(X.el("g", { transform: `translate(${h / 2 + 0.5} 0)` }, g), "seg", h - 1, v.W, col, {
          first: true,
          line: v.line,
          person: col
        });
        return g;
      }
      if (!LK) return X.vehicleTop(X.gVeh, v.key, v.L, v.W, X.pcol(v.pi), { line: v.line, person: X.pcol(v.pi) });
      const g = X.el("g", {}, X.gVeh);
      X.lookImage(g, LK.url, 0, 0, Math.max(v.L, v.W) * 1.15, -LK.deg, { shadow: true });
      return g;
    });
    X.hits = X.L.vehicles.map((v, i) => {
      const r = X.el("rect", { class: "hit", fill: "transparent", "data-i": i }, X.gHit);
      r.addEventListener("pointerdown", e => X.startDrag(e, i));
      return r;
    });
    try {
      X.drawPics(X.svg, X.L, X.gGhost);
    } catch (e) {
      console.warn(e);
    }
    X.CK_BUILD++;
    if (X.CK) X.CK.onBuild();
    if (X.BAU) X.BAU.afterMap();
  }

  return { buildMap };
}
