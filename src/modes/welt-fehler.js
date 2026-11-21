import { bodyAt } from "../engine/welt.js";
/* ausgelagert aus welt.js (Aufräumen 21.11.2026). X: Brücke zum Spielzustand. */
export function makeFehler(X) {
  function colOf(c) {
    let n = 0;
    for (const ch of c) n = n * 26 + (ch.charCodeAt(0) - 64);
    return n - 1;
  }
  function marksFromText(list) {
    const out = [],
      seen = new Set(),
      add = (x, y) => {
        const k = x + "," + y;
        if (seen.has(k) || !X.Wd || x < 0 || y < 0 || x >= X.Wd.cols || y >= X.Wd.rows) return;
        seen.add(k);
        out.push({ tile: true, x, y });
      };
    list.forEach(t => {
      let m;
      const r1 = /Kachel ([A-Z]{1,2})(\d+)/g;
      while ((m = r1.exec(t))) add(colOf(m[1]), +m[2] - 1);
      const r2 = /(?:Sperrung|Fussgänger|Felsbrocken|Kachel) (\d+),\s?(\d+)/g;
      while ((m = r2.exec(t))) add(+m[1], +m[2]);
      if (X.Wd && X.Wd.places)
        Object.values(X.Wd.places).forEach(p => {
          if (p.name && p.name.length > 2 && (t.includes("„" + p.name + "“") || t.includes("«" + p.name + "»"))) add(p.x, p.y);
        });
    });
    return out;
  }
  function setErr(m) {
    X.errMarks = m || [];
    drawErr();
  }
  function drawErr() {
    const g = X.svg.querySelector("#errmarks");
    if (!g) return;
    g.innerHTML = "";
    X.errMarks.forEach(m => {
      const cx = m.tile ? m.x * X.TILE + X.TILE / 2 : m.cx,
        cy = m.tile ? m.y * X.TILE + X.TILE / 2 : m.cy,
        r = m.tile ? X.TILE / 2 - 4 : m.r || 44;
      if (m.tile)
        X.el(
          "rect",
          {
            x: cx - r,
            y: cy - r,
            width: 2 * r,
            height: 2 * r,
            rx: 10,
            fill: "rgba(207,32,89,.08)",
            stroke: "#cf2059",
            "stroke-width": 4,
            "stroke-dasharray": "12 7",
            class: "errmark"
          },
          g
        );
      else
        X.el(
          "circle",
          { cx, cy, r, fill: "none", stroke: "#cf2059", "stroke-width": 3.5, "stroke-dasharray": "10 6", class: "errmark" },
          g
        );
      X.el("circle", { cx: cx + r * 0.72, cy: cy - r * 0.72, r: 11, fill: "#cf2059" }, g);
      X.el(
        "text",
        { x: cx + r * 0.72, y: cy - r * 0.72 + 5, "text-anchor": "middle", "font-size": 15, "font-weight": 700, fill: "#fff" },
        g
      ).textContent = "!";
    });
  }
  /* Stellen aus «Prüfen»: aus der Ortsangabe (at) und aus dem Text */
  function marksFromCheck(list) {
    const L = list.filter(q => q.kind !== "good"),
      out = marksFromText(L.map(q => q.t)),
      has = (x, y) => out.some(m => m.tile && m.x === x && m.y === y);
    L.forEach(q => {
      const at = q.at;
      if (!at || !X.Wd) return;
      if (at.tile && !has(at.tile[0], at.tile[1])) out.push({ tile: true, x: at.tile[0], y: at.tile[1] });
      (at.tile ? [] : at.veh || []).forEach(i => {
        const v = X.Wd.vehicles[i];
        if (!v || !v.route) return;
        try {
          const B = bodyAt(v, 0, 0);
          out.push({ cx: B.cx, cy: B.cy, r: 30 });
        } catch (er) {}
      });
    });
    return out;
  }
  window.addEventListener("av-pruefen", e => setErr(marksFromCheck(e.detail || [])));
  function showErrors(errs) {
    setErr(marksFromText(errs));
    const e = X.$("ederr");
    e.innerHTML = "";
    errs.forEach(t => {
      const li = document.createElement("li");
      li.textContent = t;
      e.appendChild(li);
    });
    e.hidden = !errs.length;
  }
  X.$("edtry").onclick = () => {
    const t = X.$("lvtext").value;
    if (t !== X.baukasten.lastText) {
      X.baukasten.undoS.push(X.baukasten.lastText);
      X.baukasten.redoS = [];
      X.baukasten.lastText = t;
    }
    X.setText(X.lvl, t);
    X.buildNav();
    if (X.loadLevel(X.lvl)) X.$("edstate").textContent = "Übernommen.";
  };
  X.$("edcopy").onclick = () => {
    const t = X.$("lvtext").value;
    const fb = () => {
      X.$("lvtext").select();
      X.$("edstate").textContent = "Text markiert, jetzt mit Ctrl+C kopieren.";
    };
    try {
      navigator.clipboard.writeText(t).then(() => {
        X.$("edstate").textContent = "Text kopiert.";
      }, fb);
    } catch (e) {
      fb();
    }
  };
  return { drawErr, setErr, showErrors };
}
