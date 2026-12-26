/* ausgelagert aus welt.js (Aufräumen 21.11.2026). S_: Brücke zum Spielzustand. */
import { haltHat, haltLinien } from "../engine/welt.js";
import { makeEbenen } from "./welt-ebenen.js";
import { makeHaeuser, verschmelze } from "./welt-haeuser.js";
import { makeLandschaft, GROSS } from "./welt-landschaft.js";
import { makeMarkierungen } from "./welt-markierungen.js";
import { makeWaben } from "./welt-waben.js";
export function makeKarte(S_) {
  function buildMap() {
    S_.kartenbild.aus();
    S_.VCACHE.clear();
    S_.readColors();
    S_.seedN = 1;
    S_.placedBands = new Set();
    S_.usedTiles = new Set();
    S_.platz.clear();
    /* Platzplan: eingescannte Bilder und Parkplätze belegen ihren Platz (Bäume darunter fallen weg, Fähnchen weichen aus) */
    (S_.Wd.pics || []).forEach(q => {
      if (!(S_.Wd.bilder || {})[q.id]) return;
      const s = (q.s || 1) * S_.T * 0.9 * 0.7; /* das Bild hat einen durchsichtigen Rand */
      S_.platz.reserve({ x: q.x * S_.T - s / 2, y: q.y * S_.T - s / 2, w: s, h: s }, "bild");
    });
    Object.values(S_.Wd.tiles).forEach(t => {
      if (t.type === "parkplatz" || t.type === "busbahnhof")
        S_.platz.reserve({ x: t.x * S_.T + 4, y: t.y * S_.T + 4, w: S_.T - 8, h: S_.T - 8 }, "parkplatz");
    });
    const WB = S_.Wd.wabe ? makeWaben(S_) : null,
      [KB, KH] = S_.E.kartenMass(S_.Wd);
    S_.VB = { x: -12, y: -12, w: KB + 24, h: KH + 24 };
    S_.svg.setAttribute("viewBox", `${S_.VB.x} ${S_.VB.y} ${S_.VB.w} ${S_.VB.h}`);
    S_.svg.innerHTML = "";
    const defs = S_.el("defs", {}, S_.svg),
      pat = S_.el("pattern", { id: "karo", width: 5, height: 5, patternUnits: "userSpaceOnUse" }, defs);
    S_.el("path", { d: "M5 0H0V5", fill: "none", stroke: S_.C.grid, "stroke-width": 0.3 }, pat);
    S_.el("rect", { x: S_.VB.x, y: S_.VB.y, width: S_.VB.w, height: S_.VB.h, fill: S_.C.paper }, S_.svg);
    S_.el("rect", { x: S_.VB.x, y: S_.VB.y, width: S_.VB.w, height: S_.VB.h, fill: "url(#karo)", opacity: S_.karo ? 1 : 0 }, S_.svg);
    /* Stadtplan (mit Häusern): grüner Boden, weniger Beschriftung, Teile zusammengefasst */
    const stadtplan = !!S_.Wd.haeuser,
      schnell = stadtplan && S_.kartenbild.geht(); /* ruhende Schichten als Bilder im Hintergrund */
    if (stadtplan) S_.el("rect", { x: 0, y: 0, width: KB, height: KH, fill: "#eff8e6" }, S_.svg);
    const gW = S_.el("g", {}, S_.svg),
      gD = S_.el("g", {}, S_.svg),
      gWeg = S_.el("g", { class: "noblock" }, S_.svg),
      gF = S_.el("g", {}, S_.svg),
      gL = S_.el("g", {}, S_.svg);
    S_.gLot = S_.el("g", {}, S_.svg);
    const gS = S_.el("g", {}, S_.svg),
      gP = S_.el("g", {}, S_.svg);
    if (S_.showGrid && !WB) {
      for (let x = 0; x <= S_.Wd.cols; x++)
        S_.el(
          "line",
          { x1: x * S_.T, y1: 0, x2: x * S_.T, y2: S_.Wd.rows * S_.T, stroke: S_.C.grid2, "stroke-width": 0.6, "stroke-dasharray": "2 3" },
          gW
        );
      for (let y = 0; y <= S_.Wd.rows; y++)
        S_.el(
          "line",
          { x1: 0, y1: y * S_.T, x2: S_.Wd.cols * S_.T, y2: y * S_.T, stroke: S_.C.grid2, "stroke-width": 0.6, "stroke-dasharray": "2 3" },
          gW
        );
    }
    /* Waben: eigene Zeichnung (welt-waben.js); die Kachelteile unten bekommen dann nichts zu tun */
    const all = WB ? [] : Object.values(S_.Wd.tiles),
      EB = WB || makeEbenen(S_);
    if (WB) WB.boden({ gW, gD, gF, gS, gP });
    all.forEach(t => {
      if (t.see) EB.see(gW, t);
      else if (t.type === "wasser") S_.water(gW, t.x * S_.T, t.y * S_.T, t.axis, S_.MASSE.WASSER);
      /* Mündung oder Verzweigung: dritter Arm vom Rand bis in den Fluss */
      if (t.zufluss && stadtplan) {
        const [dx, dy] = S_.DIR[t.zufluss],
          mx = t.x * S_.T + S_.HT,
          my = t.y * S_.T + S_.HT,
          b = S_.MASSE.WASSER / 2,
          P = (u, v) => [mx + dx * u - dy * v, my + dy * u + dx * v].join(" ");
        S_.el(
          "path",
          { d: `M${P(S_.HT + 1, -b)}L${P(b - 6, -b)}L${P(b - 6, b)}L${P(S_.HT + 1, b)}z`, fill: S_.C.water, class: "noblock" },
          gW
        );
        S_.el(
          "path",
          { d: `M${P(S_.HT, -b)}L${P(b, -b)}M${P(S_.HT, b)}L${P(b, b)}`, fill: "none", stroke: S_.C.pencil, "stroke-width": 0.5 },
          gW
        );
      }
      if (t.type === "strasse" && S_.STREETS[t.kind].bridge) {
        const ax = S_.axisOf(t);
        S_.water(gW, t.x * S_.T, t.y * S_.T, ax === "EW" ? "NS" : "EW", 80);
      }
      if (t.type === "gleis" && t.bridge) S_.water(gW, t.x * S_.T, t.y * S_.T, t.arms.includes("N") ? "EW" : "NS", 80);
    });
    /* Trottoirs (Leute zu Fuss): unter den Strassen; Häuser weichen auf die Nachbarkachel, keine Bäume auf dem Streifen */
    const zuFuss = !!S_.Wd.fuss,
      rand = zuFuss ? 24 : 0;
    if (zuFuss) S_.fussKarte(gF, "trottoir");
    all.forEach(t => {
      if (t.type === "strasse") S_.drawRoad(gF, gL, t);
      if (zuFuss && t.type === "strasse") ["N", "E", "S", "W"].forEach(d => S_.placedBands.add(t.x + "," + t.y + "," + d));
    });
    /* Übergang zwischen verschieden breiten Strassen: die breitere läuft auf den letzten 30 mm schräg auf die schmalere zu */
    all.forEach(t => {
      if (t.type !== "strasse") return;
      t.arms.forEach(d => {
        const n = S_.tileAt(S_.Wd, t.x + S_.DIR[d][0], t.y + S_.DIR[d][1]);
        if (!n || n.type !== "strasse" || !n.arms.includes(S_.OPP[d])) return;
        const k1 = S_.E.armKind(t, d),
          k2 = S_.E.armKind(n, S_.OPP[d]);
        if (!k1 || !k2 || S_.STREETS[k1].bridge || S_.STREETS[k2].bridge) return;
        const h1 = S_.STREETS[k1].w / 2,
          h2 = S_.STREETS[k2].w / 2;
        if (h1 - h2 < 1) return;
        const cx = t.x * S_.T + S_.HT,
          cy = t.y * S_.T + S_.HT,
          dx = S_.DIR[d][0],
          dy = S_.DIR[d][1],
          px = -dy,
          py = dx,
          P = (u, v) => [cx + dx * u + px * v, cy + dy * u + py * v],
          L = Math.min(32, Math.max(14, (h1 - h2) * 2.2));
        [-1, 1].forEach(sd => {
          const a = P(S_.HT - L, sd * h1),
            b = P(S_.HT, sd * h2),
            c = P(S_.HT, sd * (h1 + 1.5)),
            a2 = P(S_.HT - L, sd * (h1 + 1.5));
          S_.el(
            "polygon",
            { points: [a2, a, b, c].map(q => q.map(z => z.toFixed(1)).join(",")).join(" "), fill: stadtplan ? "#eff8e6" : S_.C.paper },
            S_.gLot
          );
          S_.el(
            "line",
            { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: S_.C.pencil, "stroke-width": 1.6, "stroke-linecap": "round" },
            S_.gLot
          );
        });
      });
    });
    if (stadtplan) {
      const M = makeMarkierungen(S_);
      M.wege(gWeg);
      M.strassen(gL);
    }
    if (!WB) S_.bahnSicht.drawRailStatic(gF, gL, gS);
    all.forEach(t => {
      if (t.type === "wasser" && t.station) EB.hafen(gS, t);
    });
    /* Strasse antippen erklärt die Strasse; liegt die Karte als Bild im Hintergrund, fängt eine durchsichtige Fläche das Tippen auf */
    const tipp = schnell && S_.el("rect", { x: 0, y: 0, width: KB, height: KH, fill: "transparent" });
    const infos = schnell ? [tipp] : stadtplan ? [gF] : gF.querySelectorAll(".road");
    infos.forEach(r =>
      r.addEventListener("click", e => {
        let xy = r.dataset.t && r.dataset.t.split(",").map(Number);
        if (!xy) {
          const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(S_.svg.getScreenCTM().inverse());
          xy = [Math.floor(p.x / S_.T), Math.floor(p.y / S_.T)];
          const s = S_.tileAt(S_.Wd, ...xy),
            halb = s && S_.STREETS[s.kind] ? S_.STREETS[s.kind].w / 2 : 0;
          if (Math.min(...[p.x - xy[0] * S_.T, p.y - xy[1] * S_.T].map(q => Math.abs(q - S_.HT))) > halb) return;
        }
        const t = S_.tileAt(S_.Wd, ...xy);
        if (!t || !S_.STREET_INFO[t.kind]) return;
        S_.say(
          S_.STREET_INFO[t.kind] +
            (t.arms.length >= 3
              ? t.regel === "frei"
                ? " Diese Kreuzung hat keine feste Regel: absprechen."
                : " Hier gilt: " + (Object.keys(t.signs).length ? "Tafeln beachten, sonst Rechtsvortritt." : "Rechtsvortritt.")
              : "")
        );
      })
    );
    // Orte und Haltestellen
    Object.values(WB ? {} : S_.Wd.places).forEach(p => {
      const t = S_.tileAt(S_.Wd, p.x, p.y);
      if (!t || t.type !== "strasse") return;
      if (p.kind === "ort") {
        const nx0 = p.x + S_.DIR[p.side][0],
          ny0 = p.y + S_.DIR[p.side][1],
          pp = S_.Wd.tiles[nx0 + "," + ny0];
        if (pp && pp.type === "parkplatz") {
          if (p.auto && stadtplan) return;
          const X = nx0 * S_.T + S_.HT,
            Y = ny0 * S_.T + S_.HT - S_.HT + 16;
          S_.el(
            "text",
            {
              x: X,
              y: Y + (p.side === "N" ? S_.T - 30 : 0),
              "text-anchor": "middle",
              class: "hand",
              "font-size": 12,
              fill: S_.C.ink,
              stroke: S_.C.paper,
              "stroke-width": 3,
              "paint-order": "stroke"
            },
            gP
          ).textContent = p.name;
          return;
        }
        /* Orte am Strassenrand, klein wie die Häuser der Stadtkachel. Mehrere an derselben Stelle stehen nebeneinander. */
        const grp = Object.values(S_.Wd.places).filter(q => q.kind === "ort" && !q.auto && q.x === p.x && q.y === p.y && q.side === p.side),
          gi = grp.indexOf(p),
          gn = grp.length;
        /* Der Ort gehört zur Strassenkachel: im Streifen zwischen Strassenrand und Kachelrand */
        let b = zuFuss ? null : S_.freeBands(t)[p.side];
        if (!b && !zuFuss && !t.arms.includes(p.side)) {
          const h = S_.STREETS[t.kind].w / 2,
            x0 = t.x * S_.T,
            y0 = t.y * S_.T,
            D = S_.HT - h - 8 - (t.bay === p.side ? 30 : 0) - (t.bus === p.side ? (t.velo ? 14 : 32) : 0);
          if (D >= 14)
            b = {
              N: [x0 + 6, y0 + 4, S_.T - 12, D],
              S: [x0 + 6, y0 + S_.T - 4 - D, S_.T - 12, D],
              W: [x0 + 4, y0 + 6, D, S_.T - 12],
              E: [x0 + S_.T - 4 - D, y0 + 6, D, S_.T - 12]
            }[p.side];
        }
        if (!b) {
          /* kein Platz auf der Strassenkachel (Busspur, Ausweichstelle): auf die Nachbarkachel, wenn dort frei ist (Wiese, Park, leer) */
          const nx = p.x + S_.DIR[p.side][0],
            ny = p.y + S_.DIR[p.side][1],
            nb = S_.Wd.tiles[nx + "," + ny],
            inMap = nx >= 0 && ny >= 0 && nx < S_.Wd.cols && ny < S_.Wd.rows,
            frei = inMap && (!nb || nb.type === "wiese" || nb.type === "park");
          if (frei) {
            const D = 46,
              x0 = nx * S_.T,
              y0 = ny * S_.T,
              a = 4 + (t.bay === p.side ? 30 : 0) /* die Ausweichstelle ragt ein Stück in die Nachbarkachel */,
              c = {
                N: [x0 + 6, y0 + S_.T - a - D, S_.T - 12, D],
                S: [x0 + 6, y0 + a, S_.T - 12, D],
                W: [x0 + S_.T - a - D, y0 + 6, D, S_.T - 12],
                E: [x0 + a, y0 + 6, D, S_.T - 12]
              }[p.side];
            /* nicht auf einen anderen Ort */
            if (S_.platz.free({ x: c[0], y: c[1], w: c[2], h: c[3] }, ["ort", "bild"])) b = c;
          }
        }
        if (b) {
          S_.placedBands.add(p.x + "," + p.y + "," + p.side);
          S_.platz.reserve({ x: b[0], y: b[1], w: b[2], h: b[3] }, "ort");
        }
        if (!b) {
          /* kein Platz: Fähnchen ganz am Kachelrand (hinter Busspur oder Ausweichstelle), mehrere nebeneinander */ const lsc =
              p.side === "N" || p.side === "S",
            off = (gi - (gn - 1) / 2) * (lsc ? 46 : 22);
          const cx0 = p.x * S_.T + S_.HT + S_.DIR[p.side][0] * (S_.HT - 5) + (lsc ? off : 0),
            cy0 = p.y * S_.T + S_.HT + S_.DIR[p.side][1] * (S_.HT - 5) + (lsc ? 0 : off);
          S_.el("circle", { cx: cx0, cy: cy0, r: 5, fill: "#e8414f", stroke: S_.C.ink, "stroke-width": 1.2 }, gP);
          S_.el(
            "text",
            {
              x: cx0 + 8,
              y: cy0 + 4,
              class: "hand",
              "font-size": 10,
              fill: S_.C.ink,
              stroke: S_.C.paper,
              "stroke-width": 2.8,
              "paint-order": "stroke"
            },
            gP
          ).textContent = p.name;
          return;
        }
        const landscape = p.side === "N" || p.side === "S";
        if (gn > 1) {
          if (landscape) {
            const w = b[2] / gn;
            b = [b[0] + gi * w, b[1], w, b[3]];
          } else {
            const h = b[3] / gn;
            b = [b[0], b[1] + gi * h, b[2], h];
          }
        }
        const g = S_.el("g", {}, gP),
          bw = landscape ? b[2] : b[3],
          bh = landscape ? b[3] : b[2],
          k = Math.min(0.62, bw / 100, (bh - 12) / 60) * 0.95;
        const cx = b[0] + b[2] / 2,
          cy = b[1] + b[3] / 2,
          rot = { S: 0, N: 0, E: -90, W: 90 }[p.side],
          near = { N: 1, S: -1, E: -1, W: 1 }[p.side] * (bh / 2 - 30 * k - 2);
        const hx = landscape ? cx : cx + near,
          hy = landscape ? cy + near : cy;
        const inner = S_.el("g", { transform: `translate(${hx},${hy}) rotate(${rot}) scale(${k}) translate(-50,-30)` }, g);
        {
          const OL = S_.ortLookOf(S_.Wd, p.name);
          if (OL) {
            S_.lookImage(inner, OL, 50, 30, 64, 0);
            S_.CK_PL.push({ g: inner, kind: "bild", url: OL, x: 0, y: 0, up: p.side !== "N" });
          } else S_.drawPlace(inner, S_.kindOf(p.name), 0, 0, p.side !== "N");
        }
        const lx = landscape ? cx : hx,
          ly = landscape ? (p.side === "N" ? hy - 30 * k - 3 : hy + 30 * k + 10) : hy + 50 * k + 10;
        S_.el(
          "text",
          {
            x: lx,
            y: ly,
            "text-anchor": "middle",
            class: "hand",
            "font-size": gn > 2 ? 8.5 : 10,
            fill: S_.C.ink,
            stroke: S_.C.paper,
            "stroke-width": 2.8,
            "paint-order": "stroke"
          },
          gP
        ).textContent = p.name;
      } else {
        const users = S_.Wd.vehicles.filter(v => haltHat(p.line, v.line)),
          sides = new Set();
        users.forEach(v =>
          v.route.segs.forEach(sg => {
            if (sg.tile === t && sg.entry) {
              sides.add(S_.RIGHTOF[S_.moveDir(sg.entry)]);
            }
          })
        );
        if (!sides.size) sides.add(S_.axisOf(t) === "NS" ? "E" : "S");
        /* Stadtplan: Haltestelle in beide Richtungen, ausser in einer Einbahn */
        if (stadtplan && !t.einbahn) [...sides].forEach(sd => sides.add(S_.OPP[sd]));
        const h = S_.STREETS[t.kind].w / 2;
        sides.forEach(sd => {
          const ax = S_.axisOf(t),
            pts = [];
          for (let u = 45, k = 0; u <= 105; u += 7.5, k++) {
            const o = k % 2 ? h - 7 : h - 1.5;
            if (ax === "EW" || !ax) pts.push([t.x * S_.T + u, t.y * S_.T + S_.HT + S_.DIR[sd][1] * o]);
            else pts.push([t.x * S_.T + S_.HT + S_.DIR[sd][0] * o, t.y * S_.T + u]);
          }
          S_.el(
            "polyline",
            {
              points: pts.map(q => q.join(",")).join(" "),
              fill: "none",
              stroke: S_.C.yellow,
              "stroke-width": 1.6,
              "stroke-linejoin": "round"
            },
            gS
          );
          S_.placedBands.add(p.x + "," + p.y + "," + sd);
          const sp = [t.x * S_.T + S_.HT + S_.DIR[sd][0] * (h + 16 + rand), t.y * S_.T + S_.HT + S_.DIR[sd][1] * (h + 16 + rand)];
          /* mehrere Linien: «7 13 467», die Tafel wird breiter */
          const lt = haltLinien(p.line).join(" "),
            bw = Math.max(24, lt.length * 6 + 8);
          S_.el(
            "rect",
            { x: sp[0] - bw / 2, y: sp[1] - 8, width: bw, height: 16, rx: 2, fill: S_.C.yellow, stroke: S_.C.pencil, "stroke-width": 0.6 },
            gS
          );
          S_.el("text", { x: sp[0], y: sp[1] + 4, "text-anchor": "middle", class: "hand", "font-size": 11, fill: "#222" }, gS).textContent =
            lt;
          S_.el(
            "text",
            {
              x: sp[0],
              y: sp[1] + (S_.DIR[sd][1] < 0 ? -11 : 18),
              "text-anchor": "middle",
              class: "hand",
              "font-size": 8,
              fill: S_.C.ink,
              stroke: S_.C.paper,
              "stroke-width": 2.4,
              "paint-order": "stroke"
            },
            gS
          ).textContent = p.name;
        });
      }
    });
    // Tafeln
    all.forEach(t => {
      if (t.type !== "strasse") return;
      const lim = S_.limit2(t),
        ahw = d => S_.STREETS[S_.armKind(t, d)].w / 2;
      const boxH = d => {
        const ax = d === "N" || d === "S" ? ["W", "E"] : ["N", "S"],
          hs = ax.filter(q => t.arms.includes(q)).map(ahw);
        return hs.length ? Math.max(...hs) : ahw(d);
      };
      t.arms.forEach(d => {
        const travel = S_.OPP[d],
          rs = S_.RIGHTOF[travel],
          h = ahw(d);
        const sg = t.signs[d],
          fa = Math.atan2(S_.DIR[d][1], S_.DIR[d][0]); /* Tafel schaut den ankommenden Fahrzeugen entgegen */
        if (sg) {
          const p = S_.armPoint(t, d, t.arms.length >= 3 ? S_.HT - boxH(d) - 12 : 24, rs, h + 10 + rand);
          sg === "stop"
            ? S_.signStop(S_.s3(gS, sg, p[0], p[1], undefined, fa), p[0], p[1])
            : S_.signYield(S_.s3(gS, "yield", p[0], p[1], undefined, fa), p[0], p[1]);
        } else if (t.prio && t.prio.includes(d) && t.arms.length >= 3) {
          const p = S_.armPoint(t, d, S_.HT - boxH(d) - 12, rs, h + 10 + rand);
          S_.signPrio(S_.s3(gS, "prio", p[0], p[1], undefined, fa), p[0], p[1]);
        }
        const n = S_.tileAt(S_.Wd, t.x + S_.DIR[d][0], t.y + S_.DIR[d][1]);
        if (n && n.type === "strasse" && n.arms.includes(S_.OPP[d]) && S_.limit2(n) > lim) {
          const p = S_.armPoint(t, d, 8, rs, h + 11 + rand);
          if (zuFuss || !S_.placedBands.has(t.x + "," + t.y + "," + rs) || t.arms.length !== 2)
            S_.signSpeed(S_.s3(gS, "speed", p[0], p[1], lim, fa), p[0], p[1], lim);
        }
      });
      if (t.arms.length >= 3 && t.regel === "frei") {
        const c = [t.x * S_.T + S_.HT, t.y * S_.T + S_.HT];
        S_.el("ellipse", { cx: c[0], cy: c[1], rx: 16, ry: 10, fill: S_.C.paper, stroke: S_.C.p4, "stroke-width": 0.8 }, gS);
        S_.el("text", { x: c[0], y: c[1] + 3, "text-anchor": "middle", class: "hand", "font-size": 7, fill: S_.C.p4 }, gS).textContent =
          "absprechen";
      }
    });
    // Wegweiser mit Namen (im Stadtplan stehen die echten Strassennamen)
    all.forEach(t => {
      if (t.type !== "strasse" || stadtplan) return;
      const ax = S_.axisOf(t);
      if (!ax || (S_.STREETS[t.kind].bridge && false)) return;
      const pd = ax === "EW" ? "W" : "N",
        pv = S_.tileAt(S_.Wd, t.x + S_.DIR[pd][0], t.y + S_.DIR[pd][1]);
      if (pv && pv.type === "strasse" && pv.kind === t.kind && S_.axisOf(pv) === ax) return;
      const side = ax === "EW" ? "N" : "W";
      if (S_.placedBands.has(t.x + "," + t.y + "," + side)) return;
      const b = S_.freeBands(t)[side];
      if (!b || b[3] < 14 || b[2] < 14) return;
      S_.placedBands.add(t.x + "," + t.y + "," + side);
      const name = S_.STREETS[t.kind].n,
        w = name.length * 4.6 + 8;
      if (ax === "EW") {
        const x = t.x * S_.T + 10,
          y = b[1] + b[3] - 10,
          gg = S_.s3(gS, "name", x + w / 2, y, name, 0);
        S_.el(
          "polygon",
          {
            points: [
              [x, y - 7],
              [x + w, y - 7],
              [x + w + 6, y],
              [x + w, y + 7],
              [x, y + 7]
            ]
              .map(p => p.join(","))
              .join(" "),
            fill: S_.C.paper,
            stroke: S_.C.pencil,
            "stroke-width": 0.6
          },
          gg
        );
        S_.el("text", { x: x + 4, y: y + 3.2, class: "hand", "font-size": 9, fill: S_.C.ink }, gg).textContent = name;
      } else {
        const x = b[0] + b[2] - 10,
          y = t.y * S_.T + 10,
          g = S_.el("g", { transform: `rotate(90 ${x} ${y})` }, S_.s3(gS, "name", x, y + w / 2, name, Math.PI / 2));
        S_.el(
          "polygon",
          {
            points: [
              [x, y - 7],
              [x + w, y - 7],
              [x + w + 6, y],
              [x + w, y + 7],
              [x, y + 7]
            ]
              .map(p => p.join(","))
              .join(" "),
            fill: S_.C.paper,
            stroke: S_.C.pencil,
            "stroke-width": 0.6
          },
          g
        );
        S_.el("text", { x: x + 4, y: y + 3.2, class: "hand", "font-size": 9, fill: S_.C.ink }, g).textContent = name;
      }
    });
    // Deko: Bäume in freie Flächen
    /* keine Bäume auf dem Gleis (Bahnübergang) und nicht im Wasser (Brücken) */
    const offRail = (t, x, y) =>
      !t.rail || (t.rail === "NS" ? Math.abs(x - (t.x * S_.T + S_.HT)) > 38 : Math.abs(y - (t.y * S_.T + S_.HT)) > 38);
    const leicht = all.length > GROSS ? makeLandschaft(S_, gD) : null;
    const haus = S_.Wd.haeuser ? makeHaeuser(S_) : null;
    if (haus) {
      haus.haeuser(S_.el("g", { class: "noblock" }, gL));
      S_.Wd.haus3d = haus.liste;
    }
    if (S_.Wd.strassennamen) (haus || makeHaeuser(S_)).namen(S_.el("g", { "pointer-events": "none", class: "noblock" }, gS));
    all.forEach(t0 => {
      /* Stadtplan: zwischen den Häusern und an den Strassen keine einzelnen Bäume */
      if (haus && (t0.type === "strasse" || t0.type === "gleis" || S_.Wd.haeuser[t0.x + "," + t0.y])) return;
      if (leicht && leicht.setze(t0)) return;
      /* Flugabschnitt (Luft): darunter liegt Landschaft oder Stadt */
      const t = t0.fk === "luft" ? { x: t0.x, y: t0.y, type: ["stadt", "wald", "park"].includes(t0.unten) ? t0.unten : "wiese" } : t0;
      if (t0.fk && t0.fk !== "luft") return;
      if (t.type === "strasse" && S_.STREETS[t.kind].bridge) return;
      if (t.type === "gleis" && t.bridge) return;
      if (t.type === "strasse") {
        const B = S_.freeBands(t);
        Object.entries(B).forEach(([sd, b]) => {
          if (S_.placedBands.has(t.x + "," + t.y + "," + sd)) return;
          if (b[2] < 16 || b[3] < 16) return;
          const n = Math.floor(Math.max(b[2], b[3]) / 42);
          for (let k = 0; k < n; k++) {
            if (S_.hash(t.x, t.y, k + sd.charCodeAt(0)) < 0.45) continue;
            const along = (k + 0.5) / n,
              x = b[2] > b[3] ? b[0] + b[2] * along : b[0] + b[2] / 2,
              y = b[2] > b[3] ? b[1] + b[3] / 2 : b[1] + b[3] * along;
            if (offRail(t, x, y)) S_.tree(gD, x, y, Math.floor(S_.hash(k, t.x, t.y) * 3), Math.min(1, Math.min(b[2], b[3]) / 30));
          }
        });
        if (t.arms.length !== 2 || S_.axisOf(t) === null) {
          const h = Math.max(...t.arms.map(d => S_.STREETS[S_.armKind(t, d)].w / 2)),
            c = S_.HT - h;
          if (c > 22)
            [
              [0, 0],
              [1, 0],
              [0, 1],
              [1, 1]
            ].forEach(([i, j], k) => {
              /* Innenecke einer Kurve: die Strasse läuft im Bogen um die Ecke, der Baum muss ganz in die Ecke (Abstand zum Bogen) */
              const inner = t.arms.length === 2 && t.arms.includes(j ? "S" : "N") && t.arms.includes(i ? "E" : "W");
              let d = c / 2;
              if (inner) {
                const rr = c - 16;
                if (rr < 10) return;
                d = Math.min(c / 2, rr / Math.SQRT2);
              }
              if (S_.hash(t.x, t.y, k + 9) < 0.5)
                S_.tree(
                  gD,
                  t.x * S_.T + (i ? S_.T - d : d),
                  t.y * S_.T + (j ? S_.T - d : d),
                  Math.floor(S_.hash(k, t.y, t.x) * 3),
                  inner ? 0.7 : 0.9
                );
            });
        }
      } else if (t.type === "gleis") {
        if (!t.station)
          for (let k = 0; k < 2; k++) {
            if (S_.hash(t.x, t.y, k + 21) < 0.5) continue;
            const ns = t.arms.includes("N") && t.arms.includes("S"),
              ew = t.arms.includes("E") && t.arms.includes("W");
            if (!ns && !ew) continue;
            const o = (k ? 1 : -1) * 48,
              u = 30 + S_.hash(t.y, t.x, k) * 90;
            S_.tree(
              gD,
              ns ? t.x * S_.T + S_.HT + o : t.x * S_.T + u,
              ns ? t.y * S_.T + u : t.y * S_.T + S_.HT + o,
              Math.floor(S_.hash(k, t.x, t.y) * 3),
              0.9
            );
          }
      } else if (t.type === "berg") {
        S_.drawBerg(gD, t.x * S_.T, t.y * S_.T);
        S_.CK_PL.push({ g: gD, kind: "berg", x: t.x, y: t.y, tile: true });
      } else if (t.type === "parkplatz" || t.type === "busbahnhof") S_.bahnSicht.drawParkplatz(gD, t);
      else if (t.type === "stadt") {
        S_.drawStadt(S_.el, gD, t.x, t.y, S_.C.pencil);
        S_.CK_PL.push({ g: gD, kind: "stadt", x: t.x, y: t.y, tile: true });
      } else if (t.type === "wald") {
        /* dichter Wald: 5 × 5 Bäume, leicht verschoben */ for (let a = 0; a < 5; a++)
          for (let b = 0; b < 5; b++) {
            const k = a * 5 + b,
              tx = t.x * S_.T + 17 + a * 29 + (S_.hash(t.x, t.y, k) - 0.5) * 16,
              ty = t.y * S_.T + 19 + b * 28 + (S_.hash(t.y, t.x, k + 3) - 0.5) * 14;
            if (S_.inOrt(tx, ty)) continue;
            S_.tree(gD, tx, ty, S_.hash(k, t.y, 2) < 0.75 ? 1 : 0, 0.95 + S_.hash(t.x, k, 4) * 0.3);
          }
      } else if (t.type !== "wasser") {
        const n = t.type === "park" ? 5 : 3,
          pts = [];
        for (let k = 0; k < n * 4 && pts.length < n; k++) {
          const tx = t.x * S_.T + 20 + S_.hash(t.x, t.y, k) * 110,
            ty = t.y * S_.T + 20 + S_.hash(t.y, t.x, k + 3) * 110;
          if (S_.inOrt(tx, ty) || pts.some(p => Math.hypot(p[0] - tx, p[1] - ty) < 30)) continue;
          pts.push([tx, ty]);
          S_.tree(gD, tx, ty, t.type === "wald" ? 1 : Math.floor(S_.hash(k, t.x, 1) * 3), 1.1);
        }
      }
    });
    /* Wiese: bis 3 Bäume, die sich nicht überdecken */
    for (let x = 0; x < S_.Wd.cols && !WB; x++)
      for (let y = 0; y < S_.Wd.rows; y++)
        if (!S_.Wd.tiles[x + "," + y] && !S_.usedTiles.has(x + "," + y)) {
          const pts = [];
          for (let k = 0; k < 3; k++)
            if (S_.hash(x, y, k) < 0.55) {
              let tx = x * S_.T + 25 + S_.hash(x, y, k + 5) * 100,
                ty = y * S_.T + 25 + S_.hash(y, x, k + 7) * 100;
              for (let r = 0; r < 4 && pts.some(p => Math.hypot(p[0] - tx, p[1] - ty) < 30); r++) {
                tx = x * S_.T + 25 + S_.hash(x, y, k + 11 + r * 3) * 100;
                ty = y * S_.T + 25 + S_.hash(y, x, k + 13 + r * 3) * 100;
              }
              if (pts.some(p => Math.hypot(p[0] - tx, p[1] - ty) < 30)) continue;
              pts.push([tx, ty]);
              S_.tree(gD, tx, ty, Math.floor(S_.hash(k, x, y) * 3), 1);
            }
        }
    /* Platzplan: Bäume auf Strasse, Busspur, Ausweichstelle, Gleis, Wasser, Brücke, Haltestelle oder Ort fallen weg (Karte und Cockpit) */
    try {
      if (WB || (schnell && !S_.CK_TR.some(t => t.g === gD))) throw new Error("keine einzelnen Bäume");
      S_.PLAN_R = S_.makePlan(S_.svg, [gW, gF, gL, S_.gLot], S_.T);
      const plan = S_.makePlan(S_.svg, [gW, gF, gL, S_.gLot, gS, gP], S_.T, S_.platz.rects());
      S_.LAST_PRUNED = S_.pruneTrees(plan, S_.CK_TR, gD);
    } catch (e) {
      S_.LAST_PRUNED = -1;
      S_.PLAN_R = null;
    }
    if (stadtplan) [gW, gF, gL, S_.gLot].forEach(g => verschmelze(g, S_.T, schnell ? 3 : 12));
    // Ziele
    S_.Wd.vehicles.forEach(v => {
      const c = S_.pcol(v.pi),
        p = S_.sample(v.route, v.goal),
        q = S_.lane(v, p),
        nx = -p.ty,
        ny = p.tx;
      S_.el(
        "line",
        {
          x1: q.x - nx * 12,
          y1: q.y - ny * 12,
          x2: q.x + nx * 12,
          y2: q.y + ny * 12,
          stroke: c,
          "stroke-width": 1.3,
          "stroke-dasharray": "3 2"
        },
        gS
      );
      const fx_ = q.x + nx * 14,
        fy_ = q.y + ny * 14;
      S_.el("line", { x1: fx_, y1: fy_, x2: fx_, y2: fy_ - 12, stroke: S_.C.pencil, "stroke-width": 0.6 }, gS);
      S_.el(
        "polygon",
        { points: `${fx_},${fy_ - 12} ${fx_ + 9},${fy_ - 9} ${fx_},${fy_ - 6}`, fill: c, stroke: S_.C.pencil, "stroke-width": 0.4 },
        gS
      );
    });
    /* Aufträge: das nächste Ziel jedes Fahrzeugs gross anschreiben (abholen oder abgeben) */
    if (S_.AUF && S_.JB)
      S_.Wd.vehicles.forEach((v, i) => {
        const j = v.job != null ? S_.JB[v.job] : null,
          st = S_.SX && S_.SX[i];
        if (!j || j.state === "fertig" || !st || st.gone) return;
        const T_ = S_.AU.TYP[j.typ],
          p = S_.sample(v.route, v.goal),
          q = S_.lane(v, p),
          c = S_.pcol(v.pi),
          t = `${j.picked ? T_.drop : T_.pick} (${v.person})`,
          w = t.length * 6.2 + 26,
          x = q.x,
          y = q.y - 34;
        const g = S_.el("g", { class: "zielmarke" }, gS);
        S_.el("circle", { cx: q.x, cy: q.y, r: 13, fill: "none", stroke: c, "stroke-width": 3 }, g);
        S_.el("line", { x1: q.x, y1: q.y - 13, x2: x, y2: y + 9, stroke: c, "stroke-width": 2 }, g);
        S_.el("rect", { x: x - w / 2, y: y - 11, width: w, height: 20, rx: 10, fill: S_.C.paper, stroke: c, "stroke-width": 2 }, g);
        S_.el("text", { x, y: y + 4, "text-anchor": "middle", class: "hand", "font-size": 11.5, fill: S_.C.ink }, g).textContent =
          "🏁 " + t;
      });
    if (zuFuss) S_.fussKarte(S_.gLot, "zebra");
    const gT = S_.el("g", { "pointer-events": "none" }, S_.svg); /* Tunnel: über der Landschaft */
    const clip = S_.el("clipPath", { id: "mapclip" }, defs);
    S_.el("rect", { x: 0, y: 0, width: KB, height: KH }, clip);
    const ruhend = [...S_.svg.children].filter(e => e !== defs);
    if (tipp) S_.svg.append(tipp);
    S_.gPlan = S_.el("g", {}, S_.svg);
    S_.gGhost = S_.el("g", {}, S_.svg);
    S_.gBlk = S_.el("g", {}, S_.svg);
    S_.bahnSicht.gBar = S_.el("g", {}, S_.svg);
    S_.gNpcG = S_.el("g", { "clip-path": "url(#mapclip)" }, S_.svg);
    S_.gNpc = S_.el("g", { "clip-path": "url(#mapclip)" }, S_.svg);
    S_.gVeh = S_.el("g", { id: "gveh" }, S_.svg);
    /* Ebenen: Brücken und Flugrouten liegen über den Fahrzeugen der Karte, darüber fahren die Fahrzeuge auf der Brücke und in der Luft */
    S_.gVehO = null;
    if (EB.da()) {
      EB.tunnels(gT);
      EB.bruecken(S_.el("g", { "pointer-events": "none" }, S_.svg));
      EB.flugrouten(S_.el("g", { "pointer-events": "none" }, S_.svg));
      S_.gVehO = S_.el("g", {}, S_.svg);
    }
    S_.bahnSicht.gTrain = S_.el("g", { "clip-path": "url(#mapclip)" }, S_.svg);
    S_.gTop = S_.el("g", {}, S_.svg);
    S_.bahnSicht.drawTunnels(S_.gTop);
    /* Tunnel im Cockpit: in 3D (die flache Zeichnung fällt dort weg, siehe drawTunnels) */
    Object.values(S_.Wd.tiles).forEach(t => {
      if (t.type === "strasse" && t.tunnel)
        S_.CK_PL.push({ kind: "tunnel", x: t.x, y: t.y, ns: t.arms.includes("N"), w: S_.STREETS[t.kind].w, tile: true });
    });
    S_.gFog = S_.el("g", {}, S_.svg);
    S_.gFx = S_.el("g", {}, S_.svg);
    S_.gUeber = S_.el("g", { "pointer-events": "none" }, S_.svg); /* Übersicht grosser Karten: Städtenamen und Punkte */
    S_.gHit = S_.el("g", {}, S_.svg);
    S_.el("g", { id: "errmarks", "pointer-events": "none" }, S_.svg);
    S_.fussEbenen(S_.gFx);
    S_.drawErr();
    Object.values(S_.Wd.tiles)
      .filter(t => t.type === "parkplatz" || (t.type === "busbahnhof" && S_.E.lotKeyOf(S_.Wd, t) === t.x + "," + t.y))
      .forEach(t => {
        const key = t.x + "," + t.y;
        S_.bahnSicht.lotSlots(key).forEach((q, k) => {
          const r = S_.el(
            "rect",
            { class: "slothit", x: q.cx - q.w / 2, y: q.cy - q.h / 2, width: q.w, height: q.h, fill: "transparent", cursor: "pointer" },
            S_.gHit
          );
          r.addEventListener("click", () => S_.bahnSicht.tapSlot(key, k));
        });
      });
    S_.hits = S_.Wd.vehicles.map((v, i) => {
      const r = S_.el("polygon", { class: "hit", fill: "transparent", "data-i": i }, S_.gHit);
      r.addEventListener("pointerdown", e => S_.startDrag(e, i));
      return r;
    });
    if (schnell) S_.kartenbild.neu(S_.VB, ruhend, leicht && leicht.da());
    S_.dirty = true;
  }

  return { buildMap };
}
