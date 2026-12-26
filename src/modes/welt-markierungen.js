/* Quartierplan (Reale Welt 4): was auf und neben den Strassen gemalt ist – Velostreifen, Zebrastreifen, Abbiegepfeile, Einbahnpfeile –
   und die Fuss- und Velowege. S_: wie in welt-karte.js */
const GELB = "#e9b321",
  WEG = "#eadfc6",
  STEG = "#d9b78a";
export function makeMarkierungen(S_) {
  const { T, HT } = S_,
    W = S_.Wd,
    strassen = () => Object.values(W.tiles).filter(t => t.type === "strasse"),
    r = z => +z.toFixed(1);
  /* Punkt auf einer geraden Kachel: u entlang der Richtung d ab der Mitte, v nach rechts */
  const lokal = (t, d) => {
    const [dx, dy] = S_.DIR[d],
      cx = t.x * T + HT,
      cy = t.y * T + HT;
    return (u, v) => [r(cx + dx * u - dy * v), r(cy + dy * u + dx * v)].join(" ");
  };
  /* Abbiegepfeil: L links, R rechts, G geradeaus, auch zusammen («GR») */
  function pfeil(g, t, d, v, wohin) {
    const P = lokal(t, d);
    let q = `M${P(-26, v)}L${P(0, v)}`;
    if (/G/.test(wohin) || !wohin) q += `M${P(0, v)}L${P(24, v)}M${P(15, v - 5)}L${P(24, v)}L${P(15, v + 5)}`;
    [
      ["L", -1],
      ["R", 1]
    ].forEach(([k, s]) => {
      if (wohin.includes(k)) q += `M${P(0, v)}Q${P(9, v)} ${P(9, v + s * 10)}M${P(4, v + s * 4)}L${P(9, v + s * 11)}L${P(14, v + s * 4)}`;
    });
    S_.el("path", { d: q, fill: "none", stroke: "#fff", "stroke-width": 4.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    S_.el("path", { d: q, fill: "none", stroke: "#6b6862", "stroke-width": 1.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
  }
  return {
    strassen(g) {
      strassen().forEach(t => {
        const h = S_.STREETS[t.kind].w / 2;
        /* Velostreifen: gelb gestrichelt am Rand der Fahrbahn */
        (t.velostreifen || []).forEach(d => {
          if (t.bus === d) return;
          const P = lokal(t, d);
          S_.el(
            "path",
            { d: `M${P(h - 12, -HT)}L${P(h - 12, HT)}`, fill: "none", stroke: GELB, "stroke-width": 2, "stroke-dasharray": "12 8" },
            g
          );
        });
        if (t.pfeile && S_.STREETS[t.kind].drei) {
          const z = S_.E.zweiOf(t);
          pfeil(g, t, z, 0, t.pfeile[0]);
          pfeil(g, t, z, (h * 2) / 3, t.pfeile[1]);
          pfeil(g, t, S_.OPP[z], (h * 2) / 3, "G");
        }
        if (t.einbahn && S_.axisOf(t) && !(W.zebras || []).some(z => z[0] === t.x && z[1] === t.y)) {
          const P = lokal(t, t.einbahn);
          S_.el(
            "path",
            {
              d: `M${P(-20, -2.5)}L${P(6, -2.5)}L${P(6, -7)}L${P(20, 0)}L${P(6, 7)}L${P(6, 2.5)}L${P(-20, 2.5)}Z`,
              fill: "#fff",
              stroke: "#6b6862",
              "stroke-width": 0.9
            },
            g
          );
        }
      });
      (W.zebras || []).forEach(([x, y]) => {
        const t = W.tiles[x + "," + y],
          ax = t && S_.axisOf(t);
        if (!ax) return;
        const P = lokal(t, ax === "NS" ? "S" : "E"),
          h = S_.STREETS[t.kind].w / 2 - 2,
          n = Math.round(h / 4.5);
        let d = "";
        for (let k = 0; k < n; k++) {
          const a = -h + (2 * h * k) / n,
            b = a + (1.1 * h) / n;
          d += `M${P(-14, a)}L${P(14, a)}L${P(14, b)}L${P(-14, b)}Z`;
        }
        S_.el("path", { d, fill: GELB }, g);
      });
    },
    /* unter den Strassen und Gleisen: dort sieht ein Weg wie eine Einmündung oder Unterführung aus */
    wege(g) {
      const arten = { weg: ["", WEG], velo: ["", "#e6cfc4"], steg: ["", STEG] };
      Object.entries(W.wege || {}).forEach(([k, w]) => {
        const [x, y] = k.split(",").map(Number),
          t = W.tiles[k],
          cx = x * T + HT,
          cy = y * T + HT,
          E = w.arms.map(d => `${cx + S_.DIR[d][0] * (HT + 0.5)} ${cy + S_.DIR[d][1] * (HT + 0.5)}`),
          a = arten[t && t.type === "wasser" ? "steg" : w.velo ? "velo" : "weg"];
        a[0] += E.length === 2 ? `M${E[0]}Q${cx} ${cy} ${E[1]}` : E.map(e => `M${cx} ${cy}L${e}`).join("");
      });
      Object.values(arten).forEach(([d, farbe]) => {
        if (!d) return;
        const a = { d, fill: "none", "stroke-linecap": "round" };
        S_.el("path", { ...a, stroke: "#a39c8c", "stroke-width": 20 }, g);
        S_.el("path", { ...a, stroke: farbe, "stroke-width": 17.5 }, g);
      });
    }
  };
}
