/* ausgelagert aus welt.js (Aufräumen 21.11.2026). X: Brücke zum Spielzustand. */
export function makeDienst(X) {
  /* ---------- Verkehrsdienst: hält den grauen Verkehr an einer Kreuzung an ---------- */
  let dienstOn = false;
  {
    const b = document.createElement("button");
    b.type = "button";
    b.id = "dienstBtn";
    b.className = "traffic";
    b.title = "Verkehrsdienst: Tippe auf eine Kreuzung. Dort hält der graue Verkehr aus einer Richtung an.";
    X.$("extra").appendChild(b);
    b.onclick = () => {
      dienstOn = !dienstOn;
      dienstUi();
      if (dienstOn)
        X.say(
          "Verkehrsdienst: Tippe auf eine Kreuzung. 1× tippen: Verkehr von oben und unten hält. 2×: von links und rechts. 3×: weg.",
          "good"
        );
    };
  }
  function dienstUi() {
    const b = X.$("dienstBtn");
    if (!b) return;
    if (X.NET.mode === "player") {
      const jm = X.$("joinme");
      if (jm && b.parentNode !== jm) jm.appendChild(b);
    }
    const can = X.NET.canDienst(),
      has = X.G.hasDienst() && !(X.Wd && X.Wd.wabe); /* Waben: noch kein Verkehrsdienst */
    b.hidden = !has || !can;
    if (!has || !can) dienstOn = false;
    b.textContent = "👮 Verkehrsdienst" + (dienstOn ? ": an" : "");
    b.classList.toggle("on", dienstOn);
    b.setAttribute("aria-pressed", dienstOn);
    X.svg.classList.toggle("dienst", dienstOn);
  }
  let dienstDown = null;
  X.svg.addEventListener(
    "pointerdown",
    e => {
      dienstDown = dienstOn ? [e.clientX, e.clientY] : null;
    },
    true
  );
  X.svg.addEventListener("pointerup", e => {
    const d0 = dienstDown;
    dienstDown = null;
    if (!d0 || Math.hypot(e.clientX - d0[0], e.clientY - d0[1]) > 12) return;
    if (!dienstOn || X.anim || X.finished || !X.NET.canDienst()) return;
    const p = X.svgPt(e),
      x = Math.floor(p.x / X.TILE),
      y = Math.floor(p.y / X.TILE),
      t = X.E.tileAt(X.Wd, x, y);
    if (!t || t.type !== "strasse" || t.arms.length < 3) {
      X.say("Der Verkehrsdienst steht nur auf Kreuzungen.", "bad");
      return;
    }
    const L = X.Wd.lotse,
      same = L && L.x === x && L.y === y,
      nx = !same
        ? { x, y, ax: t.arms.includes("N") && t.arms.includes("S") ? "NS" : "EW" }
        : L.ax === "NS" && t.arms.some(d => d === "E" || d === "W")
          ? { x, y, ax: "EW" }
          : null;
    X.NET.lotse(nx);
    if (X.NET.mode !== "player") X.G.setLotse(nx);
    X.say(
      nx
        ? `Verkehrsdienst auf ${X.E.kachelName(x, y)}: Der graue Verkehr ${nx.ax === "NS" ? "von oben und unten" : "von links und rechts"} hält an.`
        : "Der Verkehrsdienst geht von der Kreuzung weg.",
      "good"
    );
  });
  function drawLotse() {
    const L = X.Wd.lotse;
    if (!L || !X.gNpcG) return;
    const cx = L.x * X.TILE + X.TILE / 2,
      cy = L.y * X.TILE + X.TILE / 2,
      t = X.E.tileAt(X.Wd, L.x, L.y);
    if (!t) return;
    const g = X.el("g", { class: "lotse" }, X.gNpcG),
      hw = (X.STREETS[t.kind] ? X.STREETS[t.kind].w : 40) / 2;
    (L.ax === "NS" ? ["N", "S"] : ["E", "W"])
      .filter(d => t.arms.includes(d))
      .forEach(d => {
        const [dx, dy] = X.DIR[d],
          ex = cx + dx * (hw + 6),
          ey = cy + dy * (hw + 6),
          px = -dy,
          py = dx;
        X.el(
          "line",
          {
            x1: ex - px * hw,
            y1: ey - py * hw,
            x2: ex + px * hw,
            y2: ey + py * hw,
            stroke: "#d22",
            fill: "none",
            "stroke-width": 4,
            "stroke-linecap": "round",
            "stroke-dasharray": "7 5"
          },
          g
        );
      });
    X.el("circle", { cx, cy: cy - 9, r: 5, fill: "#ffd23f", stroke: "#333", "stroke-width": 1.2 }, g);
    X.el("rect", { x: cx - 5, y: cy - 4, width: 10, height: 13, rx: 3, fill: "#ffd23f", stroke: "#333", "stroke-width": 1.2 }, g);
    const arm =
      L.ax === "NS"
        ? [
            [cx - 5, cy - 1, cx - 14, cy - 1],
            [cx + 5, cy - 1, cx + 14, cy - 1]
          ]
        : [
            [cx, cy - 3, cx, cy - 16],
            [cx, cy + 8, cx, cy + 18]
          ];
    arm.forEach(([a, b, c2, d2]) =>
      X.el("line", { x1: a, y1: b, x2: c2, y2: d2, stroke: "#333", "stroke-width": 2.6, "stroke-linecap": "round" }, g)
    );
    X.el(
      "text",
      {
        x: cx,
        y: cy + 26,
        "text-anchor": "middle",
        class: "hand",
        "font-size": 9,
        fill: "#b11",
        stroke: X.C.paper,
        "stroke-width": 2.6,
        "paint-order": "stroke"
      },
      g
    ).textContent = "Halt";
  }
  return { dienstUi, drawLotse };
}
