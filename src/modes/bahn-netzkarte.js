/* Bahnwelt · Netzkarte: alle Strecken und Bahnhöfe der Bahnwelt auf einer Übersicht, im Stil einer Bahn-Netzkarte
   (rote Hauptstrecke, schwarze Nebenstrecken, Doppelspur, Tunnel gestrichelt, Relief, See und Fluss).
   Antippen einer Strecke, eines Bahnhofs oder eines Netzes zeigt die Levels dazu; ein Level antippen lädt es. */
import { el, txt } from "../draw/pen.js";
import { h, esc } from "../ui.js";
import { LEVELS, NETZE } from "../levels/bahn.js";

const ROT = "#e2001a",
  SCHWARZ = "#1d1d1d",
  WASSER = "#cfe3f3",
  WASSER_RAND = "#8db8dc",
  BLAU_TEXT = "#3a78b5";

/* Bahnhöfe: [x, y, Namensseite, gross] */
const BHF = {
  Seedorf: [70, 222, "w", true],
  Mühle: [160, 238, "s"],
  Bergli: [262, 196, "se"],
  Abzweig: [330, 160, "w"],
  Kieswerk: [374, 192, "e"],
  Talstadt: [352, 62, "n", true],
  Wiesen: [120, 112, "n"],
  Hof: [222, 140, "w"],
  Wald: [345, 118, "w", false, true]
};

/* Strecken: Punkte, Art (haupt | neben), Tunnel [s0, s1] als Anteil, Doppelspur, Netze, die sie benutzen */
const STRECKEN = [
  {
    id: "SM",
    von: "Seedorf",
    bis: "Mühle",
    pts: [
      [70, 222],
      [110, 236],
      [160, 238]
    ],
    art: "haupt",
    doppel: true,
    netze: ["kurz", "abzweig", "kreuz", "talbahn", "doppel", "talbahn2"]
  },
  {
    id: "MB",
    von: "Mühle",
    bis: "Bergli",
    pts: [
      [160, 238],
      [212, 232],
      [240, 213],
      [262, 196]
    ],
    art: "haupt",
    bruecke: 0.42,
    netze: ["abzweig", "kreuz", "talbahn", "doppel", "talbahn2"]
  },
  {
    id: "BA",
    von: "Bergli",
    bis: "Abzweig",
    pts: [
      [262, 196],
      [300, 190],
      [330, 160]
    ],
    art: "haupt",
    netze: ["abzweig", "kreuz", "talbahn", "doppel", "talbahn2"]
  },
  {
    id: "AT",
    von: "Abzweig",
    bis: "Talstadt",
    pts: [
      [330, 160],
      [342, 135],
      [347, 105],
      [352, 62]
    ],
    art: "haupt",
    tunnel: [0.28, 0.62],
    netze: ["abzweig", "kreuz", "talbahn", "doppel", "talbahn2"]
  },
  {
    id: "AK",
    von: "Abzweig",
    bis: "Kieswerk",
    pts: [
      [330, 160],
      [356, 172],
      [374, 192]
    ],
    art: "neben",
    netze: ["abzweig", "talbahn"]
  },
  {
    id: "BH",
    von: "Bergli",
    bis: "Hof",
    pts: [
      [262, 196],
      [246, 170],
      [222, 140]
    ],
    art: "neben",
    netze: ["talbahn2"]
  },
  {
    id: "SW",
    von: "Seedorf",
    bis: "Wiesen",
    pts: [
      [70, 222],
      [66, 182],
      [82, 140],
      [120, 112]
    ],
    art: "neben",
    netze: ["bogen", "block"]
  },
  {
    id: "WT",
    von: "Wiesen",
    bis: "Talstadt",
    pts: [
      [120, 112],
      [168, 96],
      [205, 88],
      [258, 80],
      [310, 68],
      [352, 62]
    ],
    art: "neben",
    tunnel: [0.6, 0.78],
    bruecke: 0.47,
    netze: ["bogen", "block"]
  }
];

/* Linienzug glätten (Ecken rund) */
function rund(pts, r = 14) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]],
      la = Math.hypot(b[0] - a[0], b[1] - a[1]),
      lc = Math.hypot(c[0] - b[0], c[1] - b[1]),
      k = Math.min(r, la / 2, lc / 2),
      p0 = [b[0] + ((a[0] - b[0]) * k) / la, b[1] + ((a[1] - b[1]) * k) / la],
      p1 = [b[0] + ((c[0] - b[0]) * k) / lc, b[1] + ((c[1] - b[1]) * k) / lc];
    for (let s = 0; s <= 8; s++) {
      const t = s / 8,
        u = 1 - t;
      out.push([u * u * p0[0] + 2 * u * t * b[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * b[1] + t * t * p1[1]]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
const len = pts => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
function stueck(pts, f0, f1) {
  const L = len(pts),
    s0 = L * f0,
    s1 = L * f1,
    out = [];
  let acc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i],
      b = pts[i + 1],
      d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const lerp = s => [a[0] + ((b[0] - a[0]) * (s - acc)) / d, a[1] + ((b[1] - a[1]) * (s - acc)) / d];
    if (acc + d >= s0 && acc <= s1) {
      if (!out.length) out.push(lerp(Math.max(s0, acc)));
      if (acc + d <= s1) out.push(b);
      else {
        out.push(lerp(s1));
        break;
      }
    }
    acc += d;
  }
  return out;
}
function punktBei(pts, f) {
  const s = stueck(pts, Math.max(0, f - 0.01), Math.min(1, f + 0.01)),
    a = s[0],
    b = s[s.length - 1],
    l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return { p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] };
}
const D = pts => "M" + pts.map(p => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" L");
/* Karte als SVG zeichnen. Gibt { svg, markiere(netze|null) } zurück */
export function netzkarteSvg(onTipp) {
  const NS = "http://www.w3.org/2000/svg",
    svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 420 297");
  svg.setAttribute("class", "nkarte");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Netzkarte der Bahnwelt");
  const defs = el("defs", {}, svg);
  const f = el("filter", { id: "nkweich", x: "-20%", y: "-20%", width: "140%", height: "140%" }, defs);
  el("feGaussianBlur", { stdDeviation: 6 }, f);
  el("rect", { width: 420, height: 297, fill: "#fbfaf6" }, svg);
  /* Relief: weiche Hügel und Berge */
  const relief = el("g", { filter: "url(#nkweich)" }, svg);
  for (const [cx, cy, rx, ry, c] of [
    [200, 160, 70, 34, "#e8e1d3"],
    [215, 158, 40, 18, "#ddd3c0"],
    [370, 110, 60, 70, "#e3dbcb"],
    [385, 95, 30, 40, "#d6cab4"],
    [40, 60, 60, 45, "#e8e1d3"],
    [300, 20, 90, 25, "#e6dfd0"],
    [150, 40, 60, 25, "#ece6da"],
    [290, 260, 55, 25, "#ece6da"]
  ])
    el("ellipse", { cx, cy, rx, ry, fill: c }, relief);
  /* Wald */
  let seed = 3;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280) * 2 - 1;
  for (const [cx, cy, s] of [
    [360, 125, 1.3],
    [180, 175, 1],
    [100, 70, 0.9],
    [300, 235, 0.8],
    [395, 230, 0.8]
  ])
    for (let k = 0; k < 9; k++) el("circle", { cx: cx + rnd() * 14 * s, cy: cy + rnd() * 9 * s, r: (4 + rnd()) * s, fill: "#e2eedb" }, svg);
  /* Wasser: See und Talbach */
  el(
    "path",
    {
      d: "M222,0 C214,40 238,70 232,110 S244,170 224,205 S190,250 140,262 S100,270 92,268",
      fill: "none",
      stroke: WASSER_RAND,
      "stroke-width": 4.2,
      "stroke-linecap": "round"
    },
    svg
  );
  el(
    "path",
    {
      d: "M222,0 C214,40 238,70 232,110 S244,170 224,205 S190,250 140,262 S100,270 92,268",
      fill: "none",
      stroke: WASSER,
      "stroke-width": 3.2,
      "stroke-linecap": "round"
    },
    svg
  );
  el(
    "path",
    {
      d: "M0,246 C20,238 50,244 70,252 C92,258 104,262 98,276 C92,292 60,297 30,297 L0,297 Z",
      fill: WASSER,
      stroke: WASSER_RAND,
      "stroke-width": 0.6
    },
    svg
  );
  txt(svg, 38, 276, "Seedorfer See", { size: 6.5, fill: BLAU_TEXT, cls: "nkkursiv" });
  const tb = txt(svg, 0, 0, "Talbach", { size: 5.5, fill: BLAU_TEXT, cls: "nkkursiv" });
  tb.setAttribute("transform", "translate(244,140) rotate(80)");
  for (const [n, x, y, s] of [
    ["Talberg", 205, 168, 6],
    ["Waldberg", 384, 78, 6]
  ])
    txt(svg, x, y, n, { size: s, fill: "#9a8b70", cls: "nkkursiv" });

  /* Strecken */
  const gLinien = el("g", {}, svg),
    gHit = el("g", {}, svg),
    teile = [];
  for (const s of STRECKEN) {
    const pts = rund(s.pts),
      g = el("g", { class: "nkstrecke" }, gLinien),
      farbe = s.art === "haupt" ? ROT : SCHWARZ,
      breite = s.art === "haupt" ? 3 : 1.8;
    const tun = s.tunnel ? [stueck(pts, 0, s.tunnel[0]), stueck(pts, s.tunnel[1], 1)] : [pts];
    if (s.bruecke != null) {
      const q = punktBei(pts, s.bruecke);
      for (const o of [-3.2, 3.2])
        el(
          "line",
          {
            x1: q.p[0] - q.d[0] * 6 - q.d[1] * o,
            y1: q.p[1] - q.d[1] * 6 + q.d[0] * o,
            x2: q.p[0] + q.d[0] * 6 - q.d[1] * o,
            y2: q.p[1] + q.d[1] * 6 + q.d[0] * o,
            stroke: "#555",
            "stroke-width": 0.6
          },
          g
        );
    }
    for (const t of tun) {
      if (s.doppel) {
        el("path", { d: D(t), fill: "none", stroke: farbe, "stroke-width": 4.4, "stroke-linejoin": "round" }, g);
        el("path", { d: D(t), fill: "none", stroke: "#fff", "stroke-width": 1.2, "stroke-linejoin": "round" }, g);
      } else el("path", { d: D(t), fill: "none", stroke: farbe, "stroke-width": breite, "stroke-linejoin": "round" }, g);
    }
    if (s.tunnel) {
      const t = stueck(pts, s.tunnel[0], s.tunnel[1]);
      el("path", { d: D(t), fill: "none", stroke: farbe, "stroke-width": breite * 0.75, "stroke-dasharray": "2.4 1.8" }, g);
      for (const f0 of s.tunnel) {
        const q = punktBei(pts, f0);
        el(
          "line",
          {
            x1: q.p[0] - q.d[1] * 3.2,
            y1: q.p[1] + q.d[0] * 3.2,
            x2: q.p[0] + q.d[1] * 3.2,
            y2: q.p[1] - q.d[0] * 3.2,
            stroke: farbe,
            "stroke-width": 0.9
          },
          g
        );
      }
    }
    const hit = el("path", { d: D(pts), fill: "none", stroke: "transparent", "stroke-width": 12, class: "nkhit" }, gHit);
    hit.addEventListener("click", () => onTipp({ strecke: s }));
    teile.push({ s, g });
  }
  /* Bahnhöfe */
  const gBhf = el("g", {}, svg),
    bhfTeile = [];
  for (const [name, [x, y, seite, gross, tunnelName]] of Object.entries(BHF)) {
    const g = el("g", { class: "nkbhf" }, gBhf);
    if (tunnelName) {
      txt(g, x - 7, y + 1.6, "Waldtunnel", { size: 4.6, anchor: "end", fill: "#555", cls: "nkkursiv" });
      continue;
    }
    if (gross) {
      el("circle", { cx: x, cy: y, r: 4.4, fill: "#fff", stroke: SCHWARZ, "stroke-width": 1.4 }, g);
      el("circle", { cx: x, cy: y, r: 1.6, fill: SCHWARZ }, g);
    } else el("circle", { cx: x, cy: y, r: 2.6, fill: "#fff", stroke: SCHWARZ, "stroke-width": 1 }, g);
    const d = gross ? 7.5 : 5.5,
      [tx, ty, anc] =
        seite === "w"
          ? [x - d, y + 2, "end"]
          : seite === "e"
            ? [x + d, y + 2, "start"]
            : seite === "se"
              ? [x + 4, y + d + 4, "start"]
              : seite === "n"
                ? [x, y - d + 1, "middle"]
                : [x, y + d + 4, "middle"];
    txt(g, tx, ty, name, { size: gross ? 9 : 6.6, anchor: anc, cls: "nksans", bold: !!gross, halo: 1.8, fill: SCHWARZ });
    const hit = el("circle", { cx: x, cy: y, r: 9, fill: "transparent", class: "nkhit" }, g);
    hit.addEventListener("click", () => onTipp({ bahnhof: name }));
    bhfTeile.push({ name, g });
  }
  /* Titel und Legende */
  el("rect", { x: 8, y: 8, width: 120, height: 30, rx: 2, fill: "#fff", stroke: "#cfcfcf", "stroke-width": 0.5 }, svg);
  el("rect", { x: 8, y: 8, width: 5, height: 30, fill: ROT }, svg);
  txt(svg, 18, 21, "Netzkarte Bahnwelt", { size: 9, anchor: "start", cls: "nksans", bold: true, fill: SCHWARZ });
  txt(svg, 18, 31, "Talbahn und Umgebung · schematisch", { size: 5, anchor: "start", cls: "nksans", fill: "#555" });
  const lg = el("g", { transform: "translate(300,236)" }, svg);
  el("rect", { x: 0, y: 0, width: 112, height: 54, rx: 2, fill: "#fff", stroke: "#cfcfcf", "stroke-width": 0.5 }, lg);
  const zeile = (y, zeichne, text) => {
    zeichne(y);
    txt(lg, 28, y + 1.8, text, { size: 5, anchor: "start", cls: "nksans", fill: "#333" });
  };
  zeile(8, y => el("line", { x1: 6, y1: y, x2: 22, y2: y, stroke: ROT, "stroke-width": 3 }, lg), "Hauptstrecke");
  zeile(
    17,
    y => {
      el("line", { x1: 6, y1: y, x2: 22, y2: y, stroke: ROT, "stroke-width": 4.4 }, lg);
      el("line", { x1: 6, y1: y, x2: 22, y2: y, stroke: "#fff", "stroke-width": 1.2 }, lg);
    },
    "Doppelspur"
  );
  zeile(26, y => el("line", { x1: 6, y1: y, x2: 22, y2: y, stroke: SCHWARZ, "stroke-width": 1.8 }, lg), "Nebenstrecke");
  zeile(
    35,
    y => el("line", { x1: 6, y1: y, x2: 22, y2: y, stroke: SCHWARZ, "stroke-width": 1.4, "stroke-dasharray": "2.4 1.8" }, lg),
    "Tunnel"
  );
  zeile(
    45,
    y => {
      el("circle", { cx: 10, cy: y, r: 2.6, fill: "#fff", stroke: SCHWARZ, "stroke-width": 1 }, lg);
      el("circle", { cx: 18, cy: y, r: 3.4, fill: "#fff", stroke: SCHWARZ, "stroke-width": 1.2 }, lg);
      el("circle", { cx: 18, cy: y, r: 1.2, fill: SCHWARZ }, lg);
    },
    "Bahnhof · grosser Bahnhof"
  );
  /* Nordpfeil */
  const np = el("g", { transform: "translate(404,22)" }, svg);
  el("path", { d: "M0,-9 L3.5,3 L0,0.5 L-3.5,3 Z", fill: SCHWARZ }, np);
  txt(np, 0, 11, "N", { size: 5, cls: "nksans", bold: true });

  function markiere(netze, bhf) {
    for (const t of teile) t.g.style.opacity = !netze || t.s.netze.some(n => netze.includes(n)) ? 1 : 0.18;
    for (const b of bhfTeile) b.g.style.opacity = !netze || bhf.includes(b.name) ? 1 : 0.35;
  }
  return { svg, markiere };
}

/* Bahnhöfe eines Netzes (aus den Strecken) */
const bahnhoefeVon = k => [...new Set(STRECKEN.filter(s => s.netze.includes(k)).flatMap(s => [s.von, s.bis]))];

/* Netzkarte als Fenster öffnen. best: Sterne pro Level, onPick(i): Level laden */
export function openNetzkarte({ best = {}, onPick }) {
  const alt = document.getElementById("netzkarte");
  if (alt) alt.remove();
  const box = h("div", { id: "netzkarte", role: "dialog", "aria-label": "Netzkarte" });
  box.innerHTML = `<div class="nkinnen"><div class="nkkopf"><b class="hand">🗺 Netzkarte</b><span class="meta">Tippe auf eine Strecke, einen Bahnhof oder ein Netz. Dann ein Level wählen.</span><button type="button" class="small" id="nkzu" aria-label="Schliessen">✕</button></div><div class="nkkarte"></div><div class="nkliste"></div></div>`;
  document.body.appendChild(box);
  const zu = () => box.remove();
  box.querySelector("#nkzu").addEventListener("click", zu);
  box.addEventListener("click", e => {
    if (e.target === box) zu();
  });
  const liste = box.querySelector(".nkliste");
  const K = netzkarteSvg(tipp);
  box.querySelector(".nkkarte").appendChild(K.svg);
  function zeige(netze, titel) {
    K.markiere(netze, netze ? [...new Set(netze.flatMap(bahnhoefeVon))] : null);
    const alle = Object.keys(NETZE).filter(k => !netze || netze.includes(k));
    liste.innerHTML =
      (titel ? `<p class="nktitel"><b>${esc(titel)}</b> <button type="button" class="small" data-alle>alle Netze</button></p>` : "") +
      alle
        .map(k => {
          const lv = LEVELS.map((l, i) => ({ l, i })).filter(x => x.l.netz === k);
          return `<div class="nknetz" data-netz="${k}"><div class="nknetzkopf"><b>${esc(NETZE[k].name)}</b> <span class="meta">${esc(bahnhoefeVon(k).join(" · "))}</span></div>
          ${lv.map(x => `<button type="button" class="nklevel" data-i="${x.i}">${esc(x.l.name)}${best[x.i] ? " " + "★".repeat(best[x.i]) : ""}</button>`).join("")}</div>`;
        })
        .join("");
    liste.querySelectorAll("[data-i]").forEach(b =>
      b.addEventListener("click", () => {
        zu();
        onPick(+b.dataset.i);
      })
    );
    liste.querySelectorAll(".nknetzkopf").forEach(d =>
      d.addEventListener("click", () => {
        const k = d.parentNode.dataset.netz;
        zeige([k], "Netz " + NETZE[k].name);
      })
    );
    const a = liste.querySelector("[data-alle]");
    if (a) a.addEventListener("click", () => zeige(null));
  }
  function tipp(w) {
    if (w.strecke) zeige(w.strecke.netze, `Strecke ${w.strecke.von} – ${w.strecke.bis}`);
    else
      zeige(
        Object.keys(NETZE).filter(k => bahnhoefeVon(k).includes(w.bahnhof)),
        `Bahnhof ${w.bahnhof}`
      );
  }
  zeige(null);
  netzkarteStil();
}

function netzkarteStil() {
  if (document.getElementById("nkstil")) return;
  const s = document.createElement("style");
  s.id = "nkstil";
  s.textContent = `
  #netzkarte{position:fixed;inset:0;z-index:60;background:rgba(30,30,30,.45);display:flex;align-items:center;justify-content:center;padding:12px}
  #netzkarte .nkinnen{background:#fff;border-radius:14px;max-width:1200px;width:100%;max-height:100%;overflow:auto;padding:12px 14px;display:grid;grid-template-columns:minmax(0,2fr) minmax(220px,1fr);grid-template-rows:auto 1fr;gap:10px}
  #netzkarte .nkkopf{grid-column:1/-1;display:flex;gap:10px;align-items:baseline}
  #netzkarte .nkkopf b{font-size:22px}
  #netzkarte .nkkopf button{margin-left:auto}
  #netzkarte .nkkarte svg{width:100%;height:auto;border:1px solid #ddd;border-radius:6px;display:block}
  #netzkarte .nkliste{overflow:auto;max-height:70vh}
  #netzkarte .nknetz{border-top:1px solid #eee;padding:6px 0}
  #netzkarte .nknetzkopf{cursor:pointer}
  #netzkarte .nknetzkopf:hover b{text-decoration:underline}
  #netzkarte .nklevel{display:block;width:100%;text-align:left;margin:3px 0;padding:5px 8px;border:1px solid #ddd;border-radius:8px;background:#fafafa;font:inherit;cursor:pointer}
  #netzkarte .nklevel:hover{background:#fff4c4}
  #netzkarte .nktitel{margin:0 0 6px}
  .nkkarte .nksans{font-family:"Atkinson Hyperlegible",system-ui,sans-serif}
  .nkkarte .nkkursiv{font-family:"Atkinson Hyperlegible",system-ui,sans-serif;font-style:italic}
  .nkkarte .nkhit{cursor:pointer}
  .nkkarte .nkstrecke,.nkkarte .nkbhf{transition:opacity .2s}
  @media (max-width:760px){#netzkarte .nkinnen{grid-template-columns:1fr}#netzkarte .nkliste{max-height:none}}`;
  document.head.appendChild(s);
}
