/* Zeichnung der Ebenen (Reale Welt): Seen, Tunnel unter der Landschaft, Brücken darüber, Flugrouten in der Luft.
   S_: Brücke zum Spielzustand wie in welt-karte.js. */
import { EBENEN, railArms, waterArms } from "../engine/welt.js";
const SEITEN = ["N", "E", "S", "W"];
export function makeEbenen(S_) {
  const { T, HT, DIR, OPP } = S_;
  const nb = (t, d) => S_.tileAt(S_.Wd, t.x + DIR[d][0], t.y + DIR[d][1]);
  const kante = (t, d, u = HT) => [t.x * T + HT + DIR[d][0] * u, t.y * T + HT + DIR[d][1] * u];
  const wasserHin = (t, d) => {
    const n = nb(t, d);
    return !!n && n.type === "wasser" && (n.see || (waterArms(n) || []).includes(OPP[d]));
  };
  const amRand = (t, d) => {
    const x = t.x + DIR[d][0],
      y = t.y + DIR[d][1];
    return x < 0 || y < 0 || x >= S_.Wd.cols || y >= S_.Wd.rows;
  };
  const schild = (g, x, y, txt, farbe, dreh) => {
    const w = txt.length * 6.4 + 14,
      q = S_.el("g", dreh ? { transform: `rotate(${dreh} ${x} ${y})` } : {}, g);
    S_.el("rect", { x: x - w / 2, y: y - 10, width: w, height: 20, rx: 4, fill: "#fff", stroke: farbe, "stroke-width": 1.4 }, q);
    S_.el(
      "text",
      { x, y: y + 4.4, "text-anchor": "middle", class: "hand", "font-size": 12, "font-weight": 700, fill: farbe },
      q
    ).textContent = txt;
  };
  /* Steg auf der Seite, an der Land ist; das Namensschild steht daneben im Wasser */
  function hafen(g, t) {
    const land = SEITEN.filter(d => !wasserHin(t, d) && !amRand(t, d)),
      d = land.find(q => (nb(t, q) || {}).type === "strasse") || land[0] || "N",
      a = kante(t, d),
      b = kante(t, d, t.see ? 34 : S_.MASSE.WASSER / 2 - 8),
      ns = d === "N" || d === "S",
      w = 16;
    S_.el(
      "rect",
      {
        x: Math.min(a[0], b[0]) - (ns ? w / 2 : 0),
        y: Math.min(a[1], b[1]) - (ns ? 0 : w / 2),
        width: ns ? w : Math.abs(a[0] - b[0]),
        height: ns ? Math.abs(a[1] - b[1]) : w,
        fill: "#d9b98a",
        stroke: S_.C.pencil,
        "stroke-width": 1.2
      },
      g
    );
    const m = kante(t, d, 60);
    if (ns) schild(g, m[0], m[1], "⚓ " + t.station, "#1f5f96");
    else schild(g, t.x * T + HT, t.y * T + (wasserHin(t, "N") ? 18 : T - 18), "⚓ " + t.station, "#1f5f96");
  }
  /* See: ganze Kachel Wasser, Ufer nur dort, wo Land ist */
  function see(gW, t) {
    const x0 = t.x * T,
      y0 = t.y * T,
      C = S_.C;
    S_.el("rect", { x: x0 - 0.5, y: y0 - 0.5, width: T + 1, height: T + 1, fill: C.water, class: "blk" }, gW);
    const land = d => !wasserHin(t, d) && !amRand(t, d),
      SAND = "#efe3bd",
      ufer = (d, von, bis) => {
        const ns = d === "N" || d === "S",
          fix = d === "S" ? y0 + T : d === "E" ? x0 + T : ns ? y0 : x0,
          nach = d === "S" || d === "E" ? -1 : 1,
          p = [];
        for (let u = von; u <= bis + 0.1; u += (bis - von) / 24) {
          /* Welle, an den Enden 0: so schliessen Nachbarn sauber an */
          const w = fix + nach * (Math.sin((Math.PI * (u - von)) / (bis - von)) * (5 + 3 * Math.sin((x0 + y0 + u) / 11)));
          p.push(ns ? [x0 + u, w] : [w, y0 + u]);
        }
        const f = p.map(q => q.map(z => z.toFixed(1)).join(",")).join(" "),
          ecke = ns ? `${x0 + bis},${fix} ${x0 + von},${fix}` : `${fix},${y0 + bis} ${fix},${y0 + von}`;
        S_.el("polygon", { points: f + " " + ecke, fill: SAND, class: "noblock" }, gW);
        S_.el("polyline", { points: f, fill: "none", stroke: C.pencil, "stroke-width": 0.9 }, gW);
      };
    const R = 58;
    /* Landzunge in der Ecke: das Ufer läuft im Bogen statt im rechten Winkel */
    const rund = (a, b) => land(a) && land(b);
    SEITEN.forEach(d => {
      const ns = d === "N" || d === "S",
        [e0, e1] = ns ? ["W", "E"] : ["N", "S"];
      if (land(d)) return ufer(d, rund(d, e0) ? R : 0, rund(d, e1) ? T - R : T);
      /* Mündung: links und rechts vom Fluss ist Ufer */
      const n = nb(t, d);
      if (n && n.type === "wasser" && !n.see) {
        const m = S_.MASSE.WASSER / 2;
        ufer(d, land(e0) ? R : 0, HT - m);
        ufer(d, HT + m, land(e1) ? T - R : T);
      }
    });
    [
      ["N", "W"],
      ["N", "E"],
      ["S", "W"],
      ["S", "E"]
    ].forEach(([a, b]) => {
      const ex = b === "E" ? x0 + T : x0,
        ey = a === "S" ? y0 + T : y0,
        sx = b === "E" ? -1 : 1,
        sy = a === "S" ? -1 : 1;
      if (rund(a, b)) {
        const bogen = `M${ex + sx * R} ${ey} Q${ex} ${ey} ${ex} ${ey + sy * R}`,
          innen = `M${ex + sx * R} ${ey} Q${ex + sx * 10} ${ey + sy * 10} ${ex} ${ey + sy * R}`;
        S_.el("path", { d: `${innen} L${ex} ${ey} Z`, fill: SAND, class: "noblock" }, gW);
        S_.el("path", { d: `${bogen} L${ex} ${ey} Z`, fill: S_.Wd.haeuser ? "#eff8e6" : C.paper, class: "noblock" }, gW);
        S_.el("path", { d: innen, fill: "none", stroke: C.pencil, "stroke-width": 0.9 }, gW);
      }
      /* Bucht: Land zwischen zwei Seekacheln bekommt eine runde Innenecke */
      const q = nb(t, a),
        w = nb(t, b);
      if (q && q.see && w && w.see && !(S_.tileAt(S_.Wd, t.x + DIR[b][0], t.y + DIR[a][1]) || {}).see) {
        const r = 34,
          d = `M${ex - sx * 0} ${ey - sy * r} Q${ex} ${ey} ${ex - sx * r} ${ey}`;
        S_.el("path", { d: `${d} L${ex} ${ey} Z`, fill: C.water, class: "blk" }, gW);
        S_.el("path", { d, fill: "none", stroke: C.pencil, "stroke-width": 0.9 }, gW);
      }
    });
    for (let k = 0; k < 3; k++) {
      const x = x0 + 18 + S_.hash(t.x, t.y, k) * 105,
        y = y0 + 22 + S_.hash(t.y, t.x, k + 4) * 105;
      S_.el("path", { d: `M${x.toFixed(1)} ${y.toFixed(1)} q3 -2.5 6 0 t6 0`, fill: "none", stroke: C.pencil, "stroke-width": 0.5 }, gW);
    }
  }
  const armeVon = t => (t.type === "strasse" ? t.arms : t.arms || railArms(t) || []);
  const weg = (t, a, b) => {
    const p = kante(t, a),
      q = b ? kante(t, b) : [t.x * T + HT, t.y * T + HT];
    return b && OPP[a] !== b ? `M${p[0]} ${p[1]} Q${t.x * T + HT} ${t.y * T + HT} ${q[0]} ${q[1]}` : `M${p[0]} ${p[1]} L${q[0]} ${q[1]}`;
  };
  const wege = t => {
    const A = armeVon(t);
    return A.length === 2 ? [weg(t, A[0], A[1])] : A.map(a => weg(t, a, null));
  };
  /* Tunnel: Röhre, durch die Landschaft hindurch gezeichnet; am Übergang zur Karte ein Portal */
  function tunnel(g, t) {
    const bahn = t.type !== "strasse",
      B = bahn ? 44 : S_.STREETS[t.kind].w + 8,
      C = S_.C;
    wege(t).forEach(d => {
      S_.el("path", { d, fill: "none", stroke: "#5b5348", "stroke-width": B, opacity: 0.34 }, g);
      S_.el("path", { d, fill: "none", stroke: bahn ? "#e9e3d6" : "#d8d3c8", "stroke-width": B - 7, opacity: 0.55 }, g);
      if (bahn) {
        S_.el("path", { d, fill: "none", stroke: C.pencil, "stroke-width": 17, "stroke-dasharray": "2 9", opacity: 0.45 }, g);
        S_.el("path", { d, fill: "none", stroke: C.ink, "stroke-width": 3, "stroke-dasharray": "12 8", opacity: 0.65 }, g);
      } else S_.el("path", { d, fill: "none", stroke: C.pencil, "stroke-width": 1.4, "stroke-dasharray": "14 12", opacity: 0.6 }, g);
    });
    armeVon(t).forEach(a => {
      const n = nb(t, a);
      if (!n || !armeVon(n).includes(OPP[a]) || (n.type === "strasse") === bahn) return;
      if (S_.Wd.ebenen[t.eb][n.x + "," + n.y]) return;
      const p = kante(t, a),
        ns = a === "N" || a === "S",
        w = B + 12;
      S_.el(
        "rect",
        {
          x: p[0] - (ns ? w / 2 : 7),
          y: p[1] - (ns ? 7 : w / 2),
          width: ns ? w : 14,
          height: ns ? 14 : w,
          rx: 3,
          fill: "#8d8577",
          stroke: C.pencil,
          "stroke-width": 1.4
        },
        g
      );
    });
  }
  /* Brücke: Schatten, Fahrbahn oder Gleis, Geländer auf beiden Seiten */
  function bruecke(gB, gR, t) {
    const bahn = t.type !== "strasse",
      B = (bahn ? 46 : S_.STREETS[t.kind].w) + 14;
    wege(t).forEach(d => {
      S_.el("path", { d, fill: "none", stroke: "#000", "stroke-width": B + 8, opacity: 0.13, transform: "translate(5 6)" }, gB);
      S_.el("path", { d, fill: "none", stroke: S_.C.pencil, "stroke-width": B + 3 }, gB);
      S_.el("path", { d, fill: "none", stroke: "#e6dfd0", "stroke-width": B }, gB);
    });
    if (bahn) S_.drawTrack(gB, gR, t, false);
    else S_.drawRoad(gB, gR, t);
  }
  /* Flugroute: blau gestrichelt, auch als Verzweigung mit drei oder vier Armen */
  function luft(g, t) {
    wege(t).forEach(d => {
      S_.el("path", { d, fill: "none", stroke: "#5b9bd5", "stroke-width": 30, opacity: 0.17 }, g);
      S_.el("path", { d, fill: "none", stroke: "#2f6fb0", "stroke-width": 4, "stroke-dasharray": "14 10", opacity: 0.8 }, g);
    });
    const vor = (dx, dy) => (S_.Wd.ebenen.luft[t.x + dx + "," + (t.y + dy)] || {}).abschnitt === t.abschnitt;
    if (t.abschnitt && !vor(-1, 0) && !vor(0, -1)) schild(g, t.x * T + HT, t.y * T + HT - 24, "✈ " + t.abschnitt, "#2f6fb0");
  }
  const alle = eb => Object.values((S_.Wd.ebenen || {})[eb] || {});
  return {
    da: () => EBENEN.some(e => alle(e).length),
    see,
    hafen,
    tunnels: g => ["tief", "unten"].forEach(e => alle(e).forEach(t => tunnel(g, t))),
    bruecken: g => {
      const gB = S_.el("g", {}, g),
        gR = S_.el("g", {}, g);
      alle("oben").forEach(t => bruecke(gB, gR, t));
    },
    flugrouten: g => alle("luft").forEach(t => luft(g, t))
  };
}
