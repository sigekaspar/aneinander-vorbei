/* Spielhefte Schiene (21), Wasser (22) und Luft (16) im Stil des Spielhefts Strasse: kurze Spielanleitung mit Bildkarten,
   Tabellen und QR-Code. Die Levels stehen auf eigenen Level-Karten (21b, 22b, 16b), 4 pro A4 quer. */
import { page, add, svg, fig, g, txt, mapBox, P, fmt, esc, numberPages, setDoc } from "./lib.js";
import { downloadQR } from "./gemeinsam.js";
import * as GL from "../src/draw/gleis.js";
import { schiffOben } from "../src/draw/fahrzeuge-form.js";
import { flugzeugOben } from "../src/draw/flugzeuge.js";
import * as B from "../src/engine/bahn.js";
import * as K from "../src/engine/kanal.js";
import * as F from "../src/engine/flug.js";
import { SCHIFF_B } from "../src/engine/kanalform.js";
import { LEVELS as BAHN, levelOf as bahnLevel } from "../src/levels/bahn.js";
import { LEVELS as KANAL, levelOf as kanalLevel } from "../src/levels/kanal.js";
import { LEVELS as FLUG, levelOf as flugLevel } from "../src/levels/flug.js";
import { formWahl } from "../src/levels/auswahl.js";
import * as BB from "../src/engine/bahnformbau.js";
import * as KB from "../src/engine/kanalformbau.js";
import * as FB from "../src/engine/flugformbau.js";

const INK = P.INK,
  WASSER = "#cfeaff",
  GRUEN = "#2e9d5b",
  ROT = "#d8343a";
/* Farben wie im Spiel (src/modes/bahn.js, kanal.js, flug.js) */
const TCOL = {
  "IC 1": "#d8343a",
  "IC 6": "#e0662e",
  "R 1": "#2f6fd1",
  "R 2": "#2f6fd1",
  "R 3": "#1f9bb0",
  "R 4": "#2e9d5b",
  "R 5": "#7b62c9",
  "G 1": "#8a5a2b",
  "G 3": "#8a5a2b"
};
const XB = ["#d8343a", "#2f6fd1", "#8a5a2b", "#2e9d5b", "#e08a2e", "#7b62c9"];
const XK = ["#d8343a", "#2f6fd1", "#2e9d5b", "#8a5a2b", "#7b62c9", "#e0662e", "#1f9bb0", "#c4569b"];
const KSCOL = ["#f2a000", "#e07b00", "#d9b100"];

/* ---------- Seiten, die sich selbst füllen ---------- */
function seiten(titel) {
  let c = page(titel, ""),
    grid = null;
  const voll = () => c.scrollHeight > c.clientHeight + 1;
  const neu = () => {
    c = page(titel, "");
    grid = null;
  };
  return {
    block(html) {
      const el = typeof html === "string" ? add(c, html) : c.appendChild(html);
      grid = null;
      if (voll()) {
        el.remove();
        neu();
        c.appendChild(el);
      }
      return el;
    },
    karte(t, x, draw) {
      if (!grid) grid = add(c, `<div class="g2"></div>`);
      const el = add(grid, `<div class="box" style="padding:2mm 3mm;gap:1mm"><h3>${t}</h3></div>`);
      if (draw) fig(el, szene(draw));
      add(el, `<p style="font-size:8.4pt">${x}</p>`);
      if (voll()) {
        el.remove();
        if (!grid.children.length) grid.remove();
        neu();
        grid = add(c, `<div class="g2"></div>`);
        grid.appendChild(el);
      }
      return el;
    },
    get c() {
      return c;
    }
  };
}
const szene = draw => {
  const s = svg(82, 26.2, "0 0 300 96");
  draw(s);
  return s;
};
function schritte(S, titel, steps) {
  S.block(`<h2>${titel}</h2>`);
  steps.forEach(([t, x, draw], i) => {
    const b = S.karte("", "", null);
    b.innerHTML = `<div class="step"><span class="n">${i + 1}</span><div><b>${t}</b>${x}</div></div>`;
    if (draw) fig(b, szene(draw));
  });
}
function tabelle(S, kopf, zeilen, cls = "kompakt", titel = "") {
  const d = document.createElement("div");
  d.innerHTML = `${titel ? `<h2>${titel}</h2>` : ""}<table class="${cls}"><thead><tr>${kopf.map(k => `<th>${k}</th>`).join("")}</tr></thead><tbody></tbody></table>`;
  const t = d.querySelector("table"),
    tb = t.querySelector("tbody");
  zeilen.forEach(z => {
    const tr = document.createElement("tr");
    z.forEach(zelle => {
      const td = document.createElement("td");
      if (zelle instanceof Element) td.appendChild(zelle);
      else td.innerHTML = zelle;
      tr.appendChild(td);
    });
    tb.appendChild(tr);
  });
  if (titel) d.style.cssText = "display:flex;flex-direction:column;gap:3.2mm";
  return S.block(titel ? d : t);
}
function titelseite(doc, titel, lead, wichtig, mat, rollen) {
  setDoc(doc);
  const c = page(titel, "");
  add(c, `<p class="lead">${lead} <b>Ihr gewinnt nur zusammen.</b></p>`);
  add(c, `<div class="box y"><p style="font-size:12pt;line-height:1.35"><b>${wichtig}</b></p></div>`);
  add(c, `<h2>Das braucht ihr</h2>`);
  const d = add(c, `<div class="g3"></div>`);
  mat.forEach(([n, t, x]) =>
    add(d, `<div class="box" style="padding:2mm 3mm"><div class="step"><span class="n">${n}</span><div><b>${t}</b>${x}</div></div></div>`)
  );
  c.rollen = rollen;
  return c;
}
/* «Wer spielt was?» steht vorne in der Spielanleitung (Seite 1 ist wie bei der Strasse fürs Spielfeld da) */
function werSpielt(S, rollen) {
  const d = document.createElement("div");
  d.style.cssText = "display:flex;flex-direction:column;gap:3.2mm";
  d.innerHTML = `<h2>Wer spielt was?</h2><div class="g3">${rollen
    .map(([t, x]) => `<div class="box" style="padding:2mm 3mm"><b>${t}</b><p class="small">${x}</p></div>`)
    .join("")}</div>`;
  S.block(d);
}
function spielfeld(c, was, quelle) {
  add(c, `<h2>Spielfeld legen</h2>`);
  const d = add(c, `<div class="g3"></div>`);
  [
    ["Normal", `Eine ${was} auf ein langes Papier zeichnen: hin und her.`],
    ["Kachel", `Quadrate mit 15 cm Seite aus «${quelle}» aneinanderlegen.`],
    ["Wabe", `Sechsecke aus «${quelle}»: Kurven werden sanfter.`]
  ].forEach(([t, x], i) =>
    add(
      d,
      `<div class="box" style="padding:2mm 3mm"><div class="step"><span class="n">${i + 1}</span><div><b>${t}</b>${x}</div></div></div>`
    )
  );
}

/* Bildtabelle wie «so breit (1:4)» im Spielheft Strasse: jede Zeile mit einem kleinen Bild */
function bildTabelle(c, kopf, zeilen) {
  const t = add(
    c,
    `<table class="kompakt"><thead><tr><th style="width:30mm">${kopf[0]}</th>${kopf
      .slice(1)
      .map(k => `<th>${k}</th>`)
      .join("")}</tr></thead><tbody></tbody></table>`
  ).querySelector("tbody");
  zeilen.forEach(([draw, ...zellen]) => {
    const tr = document.createElement("tr"),
      sv = svg(28, 12.5, "0 0 174 78");
    draw(sv);
    const td = document.createElement("td");
    td.appendChild(sv);
    tr.appendChild(td);
    tr.insertAdjacentHTML("beforeend", zellen.map((z, i) => `<td>${i === 0 ? `<b>${z}</b>` : z}</td>`).join(""));
    t.appendChild(tr);
  });
}
/* drei Bildkästen nebeneinander (wie «Breiter wird schmaler · Ausweichstelle · Brücke») */
function bildKaesten(c, liste) {
  const d = add(c, `<div class="g3"></div>`);
  liste.forEach(([draw, t, x]) => {
    const bx = add(d, `<div class="box" style="padding:2mm 3mm;gap:1mm"><h3>${t}</h3></div>`),
      sv = svg(38, 13, "0 0 200 92");
    draw(sv);
    fig(bx, sv);
    add(bx, `<p class="small">${x}</p>`);
  });
}
/* «Los!»: Fahrzeug fährt Feld für Feld, gestrichelt die nächsten Felder */
function losBild(s, bahn, ziehe, felder = 6, y = 48) {
  bahn(s, y);
  for (let k = 0; k <= felder; k++) {
    P.line(s, 40 + k * 36, y + 20, 40 + k * 36, y + 27, { sw: 0.8 });
    if (k) txt(s, 22 + k * 36, y + 38, String(k), { size: 9, cls: "num" });
  }
  ziehe(s, y);
  [1, 2, 3].forEach(k =>
    P.el("rect", { x: 4 + k * 36, y: y - 11, width: 36, height: 22, rx: 3, fill: "none", stroke: INK, "stroke-width": 1, "stroke-dasharray": "3 2.5" }, s)
  );
}

/* ---------- kleine Zeichnungen ---------- */
/* Gleis: Bett, Schwellen, zwei Schienen (breiter schwarzer Strich, darüber ein schmalerer heller) */
function gleis(s, d) {
  P.el("path", { d, fill: "none", stroke: "#e4e4e4", "stroke-width": 20 }, s);
  P.el("path", { d, fill: "none", stroke: "#8a8a8a", "stroke-width": 16, "stroke-dasharray": "1.6 5" }, s);
  P.el("path", { d, fill: "none", stroke: INK, "stroke-width": 11.5 }, s);
  P.el("path", { d, fill: "none", stroke: "#e4e4e4", "stroke-width": 9.5 }, s);
}
const KZ = 2; /* Spiel-Einheiten → Bild: Zug */
/* Zug mit Spitze bei x (nach rechts, dir 1) oder nach links (dir -1), n Wagen à wl Bild-Einheiten */
function zugS(s, x, y, typ, col, n = 2, dir = 1, wl = 52, ladung) {
  const gg = g(s, `translate(${x} ${y}) scale(${dir * KZ} ${KZ})`);
  const w = Array.from({ length: n }, (_, k) => [
    [-(k * wl) / KZ, 0],
    [-((k + 1) * wl) / KZ, 0]
  ]);
  GL.zug(gg, w, col, { typ, ladung });
  return gg;
}
function signal(s, x, y, gruen, oben = true) {
  const yy = oben ? y - 17 : y + 17;
  P.line(s, x, y + (oben ? -10 : 10), x, yy, { sw: 1 });
  P.el("circle", { cx: x, cy: yy + (oben ? -4 : 4), r: 4.6, fill: gruen ? GRUEN : ROT, stroke: INK, "stroke-width": 0.9 }, s);
}
function bahnsteig(s, x0, x1, y, name) {
  P.el("rect", { x: x0, y, width: x1 - x0, height: 10, rx: 1.5, fill: "#fff", stroke: INK, "stroke-width": 0.9 }, s);
  if (name) txt(s, (x0 + x1) / 2, y + 7.6, name, { size: 8 });
}
const stein = (s, x, y, t, col = P.C.yel) => {
  const w = Math.max(26, String(t).length * 6.2 + 8);
  P.el("rect", { x: x - w / 2, y: y - 8, width: w, height: 16, rx: 3, fill: col, stroke: INK, "stroke-width": 0.9 }, s);
  txt(s, x, y + 3.6, t, { size: 9, cls: "num", bold: 1 });
};
const uhr = (s, x, y, t) => {
  P.el("circle", { cx: x, cy: y, r: 11, fill: "#fff", stroke: INK, "stroke-width": 1 }, s);
  P.line(s, x, y, x, y - 7, { sw: 1.2 });
  P.line(s, x, y, x + 5, y + 2, { sw: 1.2 });
  if (t) txt(s, x, y + 23, t, { size: 9, cls: "num", bold: 1 });
};
function figur(s, x, y, name, col = P.C.org) {
  P.el("circle", { cx: x, cy: y - 9, r: 3.6, fill: "#fff", stroke: INK, "stroke-width": 0.9 }, s);
  P.el("path", { d: `M${x - 5} ${y + 4} Q${x} ${y - 9} ${x + 5} ${y + 4} Z`, fill: col, stroke: INK, "stroke-width": 0.9 }, s);
  if (name) txt(s, x, y + 13, name, { size: 8 });
}
function warnung(s, x, y, t) {
  P.el(
    "path",
    { d: `M${x} ${y - 12} L${x + 12} ${y + 8} H${x - 12} Z`, fill: P.C.yel, stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" },
    s
  );
  txt(s, x, y + 6, "!", { size: 12, cls: "num", bold: 1 });
  if (t) txt(s, x, y + 21, t, { size: 8.5 });
}
function sprechblase(s, x, y, w, t) {
  P.el("path", { d: `M${x} ${y} h${w} v18 h-${w - 14} l-8 7 v-7 h-6 Z`, fill: "#fff", stroke: INK, "stroke-width": 0.9 }, s);
  txt(s, x + w / 2, y + 12.5, t, { size: 8.5 });
}
const KS = 6; /* Schiff */
function wasserS(s, x0, x1, y, b) {
  const h = b * SCHIFF_B * KS + 6;
  P.el("rect", { x: x0, y: y - h / 2, width: x1 - x0, height: h, fill: WASSER }, s);
  P.line(s, x0, y - h / 2, x1, y - h / 2, { sw: 1.3 });
  P.line(s, x0, y + h / 2, x1, y + h / 2, { sw: 1.3 });
  return h;
}
function schiffS(s, x, y, typ, col, dir = 1, o = {}) {
  const t = K.TYP[typ],
    gg = g(s, `translate(${x} ${y}) scale(${KS}) rotate(${dir < 0 ? 180 : 0})`);
  schiffOben(gg, typ, t.l * 8 - 0.6, t.b * SCHIFF_B - 0.4, col, { breite: t.ks ? null : t.b, ...o });
  return gg;
}
function tor(s, x, y, h, offen) {
  if (offen) {
    P.line(s, x, y - h / 2, x + 9, y - h / 2 + 5, { sw: 2.4 });
    P.line(s, x, y + h / 2, x + 9, y + h / 2 - 5, { sw: 2.4 });
  } else P.line(s, x, y - h / 2, x, y + h / 2, { sw: 3 });
}
const KF = 1.25; /* Flugzeug */
function flugS(s, x, y, typ, col, ang = 0) {
  const gg = g(s, `translate(${x} ${y}) rotate(${ang}) scale(${KF})`);
  flugzeugOben(gg, F.TYP[typ], col);
  return gg;
}
function piste(s, x0, x1, y, name) {
  P.el("rect", { x: x0, y: y - 13, width: x1 - x0, height: 26, fill: "#9a9a9a", stroke: INK, "stroke-width": 1 }, s);
  P.line(s, x0 + 8, y, x1 - 8, y, { sw: 1.4, stroke: "#fff", dash: "9 7" });
  if (name) txt(s, x0 + 14, y + 4, name, { size: 9, fill: "#fff", cls: "num", bold: 1 });
}
function rollweg(s, d) {
  P.el("path", { d, fill: "none", stroke: "#c8c8c8", "stroke-width": 16 }, s);
  P.el("path", { d, fill: "none", stroke: "#e7b416", "stroke-width": 1.2 }, s);
}
function strecke(s, d, nr) {
  P.el("path", { d, fill: "none", stroke: "#ff9a3a", "stroke-width": 2.2, "stroke-dasharray": "7 4" }, s);
  if (nr) {
    const m = d.match(/-?\d+(\.\d+)?/g).map(Number);
    stein(s, (m[0] + m[m.length - 2]) / 2, (m[1] + m[m.length - 1]) / 2, nr, "#fff");
  }
}
function wolke(s, x, y, blitz) {
  P.el(
    "path",
    {
      d: `M${x - 22} ${y + 8} Q${x - 30} ${y - 4} ${x - 16} ${y - 8} Q${x - 12} ${y - 22} ${x + 2} ${y - 14} Q${x + 14} ${y - 22} ${x + 18} ${y - 8} Q${x + 30} ${y - 4} ${x + 22} ${y + 8} Z`,
      fill: "#e6e6e6",
      stroke: INK,
      "stroke-width": 1
    },
    s
  );
  if (blitz)
    P.el(
      "path",
      {
        d: `M${x + 2} ${y - 2} L${x - 6} ${y + 14} L${x} ${y + 14} L${x - 6} ${y + 28} L${x + 10} ${y + 8} L${x + 3} ${y + 8} L${x + 8} ${y - 2} Z`,
        fill: P.C.yel,
        stroke: INK,
        "stroke-width": 0.9
      },
      s
    );
}
function voegel(s, x, y) {
  [
    [0, 0],
    [14, -8],
    [26, 4],
    [8, 14],
    [-12, 10]
  ].forEach(([dx, dy]) =>
    P.el(
      "path",
      {
        d: `M${x + dx - 5} ${y + dy - 2} Q${x + dx - 2} ${y + dy - 5} ${x + dx} ${y + dy} Q${x + dx + 2} ${y + dy - 5} ${x + dx + 5} ${y + dy - 2}`,
        fill: "none",
        stroke: INK,
        "stroke-width": 1.2
      },
      s
    )
  );
}
function kreisPfeil(s, x, y, r) {
  P.el("circle", { cx: x, cy: y, r, fill: "none", stroke: INK, "stroke-width": 1, "stroke-dasharray": "4 3" }, s);
  P.el(
    "path",
    { d: `M${x + r - 4} ${y - 4} L${x + r} ${y + 3} L${x + r + 4} ${y - 4}`, fill: "none", stroke: INK, "stroke-width": 1.2 },
    s
  );
}

/* ======================= Schiene ======================= */
export function heftSchiene() {
  const c = titelseite(
    "21 · Spielheft Schiene",
    "Spielheft: Aneinander vorbei – Schiene",
    "Jeder Zug hat einen Fahrplan: Er hält in Bahnhöfen und soll zur Wunschzeit am Ziel sein. Die meisten Strecken haben nur ein Gleis. Das Stellwerk stellt Weichen und Signale, damit sich die Züge in den Bahnhöfen kreuzen.",
    "Zwischen zwei Signalen fährt immer nur ein Zug. Wenn es eng wird, ist niemand schuld: Ihr plant die Runde einfach neu.",
    [
      ["✎", "Spielfeld", "Kacheln aus «18 Zugwelt», oder Gleise auf ein langes Papier zeichnen."],
      ["▭", "Züge", "Aus «23 Ausmalbogen» oder «18 Zugwelt», ausmalen und ausschneiden. Dazu grüne Steine für die Signale."],
      ["◷", "Uhr und Karten", "Minutenleiste, Reisende und Durchsagen aus «24 Spielkarten»."]
    ],
    [
      ["Stellwerk (1 Person)", "Stellt Weichen und Signale und fährt keinen Zug. Sieht den ganzen Plan."],
      ["Lokführer:innen", "Je ein Zug: sagen jede Runde ihr Tempo und fahren ihn."],
      ["Allein spielen", "Du bist das Stellwerk und fährst alle Züge."]
    ]
  );
  spielfeld(c, "Strecke mit Gleis", "18 Zugwelt Kacheln und Waben");
  bildTabelle(
    c,
    ["so sieht es aus", "Gleis", "Tempo", "Was gilt?"],
    [
      [sv => gleis(sv, "M0 39 H174"), "Strecke", "bis 7 Felder", "Ein Gleis: Züge kreuzen sich nur im Bahnhof."],
      [sv => gleis(sv, "M0 64 H50 C110 64 110 14 174 14"), "Kurve", "bis 5 Felder", "Vorher bremsen."],
      [
        sv => {
          gleis(sv, "M0 39 H174");
          P.el("rect", { x: 50, y: 14, width: 74, height: 50, fill: "#7a7a7a", opacity: 0.45, stroke: INK, "stroke-width": 1 }, sv);
        },
        "Tunnel",
        "bis 10 Felder",
        "Nur der IC fährt so schnell."
      ],
      [
        sv => {
          gleis(sv, "M0 26 H174");
          gleis(sv, "M0 58 H174");
          bahnsteig(sv, 30, 144, 37, "");
        },
        "Bahnhof",
        "bis 4 Felder",
        "2 Runden halten. Mit zwei Gleisen kreuzen sich hier die Züge."
      ],
      [
        sv => {
          gleis(sv, "M0 60 H174");
          gleis(sv, "M40 60 C90 60 100 20 150 20 H174");
          P.el("rect", { x: 46, y: 68, width: 16, height: 6, fill: GRUEN, stroke: INK, "stroke-width": 0.6 }, sv);
        },
        "Weiche",
        "gerade bis 7, abbiegen bis 4",
        "Das Stellwerk stellt sie, wenn kein Zug darauf steht."
      ],
      [
        sv => {
          P.el("rect", { x: 70, y: 0, width: 34, height: 78, fill: P.ROAD }, sv);
          P.line(sv, 70, 0, 70, 78, { sw: 1 });
          P.line(sv, 104, 0, 104, 78, { sw: 1 });
          gleis(sv, "M0 39 H174");
        },
        "Bahnübergang",
        "wie die Strecke",
        "Hier kreuzt eine Strasse. Ein Traktor kann das Gleis sperren."
      ]
    ]
  );
  bildKaesten(c, [
    [
      sv => {
        gleis(sv, "M0 46 H200");
        for (let k = 0; k <= 5; k++) {
          P.line(sv, 10 + k * 36, 64, 10 + k * 36, 72, { sw: 0.9 });
          if (k) txt(sv, -8 + k * 36, 86, String(k), { size: 10, cls: "num" });
        }
      },
      "1 Kachel = 5 Felder",
      "Ein Feld ist 3 cm. Ein Regio ist 1 Kachel lang, ein IC 2, ein Güterzug 3."
    ],
    [
      sv => {
        gleis(sv, "M0 50 H200");
        signal(sv, 100, 50, true);
        signal(sv, 150, 50, false, false);
      },
      "Signal",
      "Teilt die Strecke in Abschnitte. Grüner Stein = frei bis zum nächsten Signal."
    ],
    [
      sv => {
        gleis(sv, "M0 50 H170");
        P.el("rect", { x: 168, y: 36, width: 8, height: 28, fill: INK }, sv);
      },
      "Gleisende",
      "Ein Prellbock. Hier hält der Zug an und kehrt um."
    ]
  ]);
  add(c, `<p class="small">1 Kachel oder Wabe = 15 cm = 5 Felder zu 3 cm. 1 Feld pro Runde = 20 km/h. 1 Runde = 1 Minute.</p>`);

  const S = seiten("Spielanleitung");
  werSpielt(S, c.rollen);
  schritte(S, "Eine Runde = 1 Minute", [
    ["Besprechen", "Wer fährt wann wohin? Wo kreuzen sich zwei Züge? Wer wartet?"],
    [
      "Stellwerk",
      "Weichen stellen und grüne Steine auf die Signale legen, hinter denen alles frei ist.",
      sv => {
        gleis(sv, "M0 66 H300");
        gleis(sv, "M120 66 C170 66 180 26 240 26 H300");
        signal(sv, 90, 66, true);
        P.el("rect", { x: 128, y: 74, width: 18, height: 6, fill: GRUEN, stroke: INK, "stroke-width": 0.6 }, sv);
        zugS(sv, 70, 66, "Regio", TCOL["R 1"], 1);
      }
    ],
    ["Tempo wählen", "Alle sagen ihr Tempo: so viele Felder fährt der Zug in dieser Runde."],
    [
      "Los!",
      "Alle fahren gleichzeitig, Feld für Feld. Ist ein Zug am Signal vorbei, kommt der grüne Stein weg.",
      sv =>
        losBild(
          sv,
          (q, y) => gleis(q, `M0 ${y} H300`),
          (q, y) => zugS(q, 40, y, "Regio", TCOL["R 2"], 1, 1, 36)
        )
    ],
    ["Uhr weiter", "Eine Minute ist vorbei. Reisende steigen ein und aus, Durchsagen werden vorgelesen."]
  ]);
  S.karte(
    "Wie schnell darf ich?",
    "Jeder Zug und jedes Gleis hat ein Höchsttempo. <b>Es gilt immer das kleinere</b>, für alle Felder, über die der Zug in dieser Runde fährt. Vor Kurve, Bahnhof und Weiche also rechtzeitig bremsen: höchstens 2 Felder pro Runde.",
    null
  );
  S.block(`<h2>Regeln</h2>`);
  S.karte(
    "Signal",
    "Ein Zug fährt nur bei Grün in den nächsten Abschnitt. Das Stellwerk gibt Grün nur, wenn bis zum nächsten Signal frei ist und niemand entgegenkommt.",
    s => {
      gleis(s, "M0 50 H300");
      zugS(s, 110, 50, "IC", TCOL["IC 1"], 2);
      signal(s, 125, 50, true);
      zugS(s, 300, 50, "Regio", TCOL["R 1"], 1, -1);
      signal(s, 230, 50, false, false);
    }
  );
  S.karte(
    "Weiche",
    "Gerade bis 7 Felder (140 km/h), in die Abzweigung höchstens 4 (80 km/h). Umstellen nur, wenn kein Zug darauf steht.",
    s => {
      gleis(s, "M0 66 H300");
      gleis(s, "M110 66 C160 66 170 26 230 26 H300");
      zugS(s, 100, 66, "Regio", TCOL["R 4"], 2);
      P.el("rect", { x: 118, y: 74, width: 18, height: 6, fill: GRUEN, stroke: INK, "stroke-width": 0.6 }, s);
      txt(s, 240, 52, "abbiegen: 4", { size: 9 });
      txt(s, 240, 92, "gerade: 7", { size: 9 });
    }
  );
  S.karte(
    "Schneller und langsamer",
    "Pro Runde wird der IC 3 Felder schneller, Regio und Güterzug 2. Bremsen geht immer nur 2 pro Runde: früh genug anfangen!",
    s => {
      gleis(s, "M0 50 H300");
      zugS(s, 150, 50, "IC", TCOL["IC 1"], 2);
      [
        [170, "4"],
        [205, "7"],
        [240, "10"]
      ].forEach(([x, t]) => stein(s, x, 82, t, "#fff"));
      txt(s, 205, 24, "+3   +3", { size: 10 });
    }
  );
  S.karte(
    "Länge und Bahnsteig",
    "Ein Regio ist 5 Felder lang, ein IC 10, ein Güterzug 15. Am Bahnsteig muss der ganze Zug Platz haben.",
    s => {
      gleis(s, "M0 50 H300");
      bahnsteig(s, 60, 250, 64, "Bergli");
      zugS(s, 240, 50, "Regio", TCOL["R 2"], 2, 1, 70);
      P.line(s, 100, 24, 240, 24, { sw: 0.8 });
      txt(s, 170, 20, "5 Felder = 15 cm", { size: 9 });
    }
  );
  S.karte(
    "Halten nach Fahrplan",
    "Im Bahnhof hält der Zug 2 Runden (Tempo 0). Steht beim Halt «ab 7:50», fährt er nicht früher weiter.",
    s => {
      gleis(s, "M0 50 H300");
      bahnsteig(s, 50, 230, 64, "Wiesen");
      zugS(s, 210, 50, "Regio", TCOL["R 5"], 2);
      uhr(s, 260, 30, "ab 7:50");
    }
  );
  S.karte(
    "Kreuzen",
    "Auf einem Gleis kommt niemand aneinander vorbei. Züge kreuzen sich im Bahnhof mit zwei Gleisen: Einer wartet, der andere fährt durch.",
    s => {
      gleis(s, "M0 62 H300");
      gleis(s, "M70 62 C100 62 100 28 130 28 H180 C210 28 210 62 240 62");
      zugS(s, 175, 28, "Regio", TCOL["R 1"], 1);
      zugS(s, 300, 62, "IC", TCOL["IC 1"], 2, -1);
    }
  );
  S.karte(
    "Zwangsbremsung",
    "Über ein rotes Signal, zu schnell, über eine falsch gestellte Weiche oder in ein gesperrtes Gleis: Der Zug steht 2 Runden still.",
    s => {
      gleis(s, "M0 50 H300");
      signal(s, 170, 50, false);
      zugS(s, 200, 50, "Güterzug", TCOL["G 1"], 2, 1, 52, ["kies"]);
      stein(s, 250, 82, "2 Runden");
    }
  );
  S.karte("Umkehren", "Ein Zug kann am Gleisende oder im Bahnhof umkehren: eine Runde stehen, dann fährt er in die andere Richtung.", s => {
    gleis(s, "M0 50 H260");
    P.el("rect", { x: 258, y: 36, width: 8, height: 28, fill: INK }, s);
    zugS(s, 240, 50, "Regio", TCOL["R 3"], 2);
    P.el("path", { d: "M150 84 H230 M150 84 l8 -5 M150 84 l8 5", fill: "none", stroke: INK, "stroke-width": 1.3 }, s);
  });
  S.karte(
    "Reisende",
    "Eine Figur wartet im Bahnhof. Sie steigt in einen Zug, der dort hält und zu ihrem Ziel fährt. Umsteigen ist erlaubt. Am Ziel steigt sie aus.",
    s => {
      gleis(s, "M0 44 H300");
      bahnsteig(s, 40, 240, 58, "");
      zugS(s, 200, 44, "IC", TCOL["IC 1"], 2);
      figur(s, 250, 78, "Grosi → Mühle");
    }
  );
  S.karte(
    "Durchsagen und Störungen",
    "Störungen stehen mit Uhrzeit auf dem Level. 3 Minuten vorher liest jemand die Durchsage vor und legt die Karte auf den Plan.",
    s => {
      sprechblase(s, 20, 10, 190, "Achtung: Kuh auf dem Gleis bei Wiesen!");
      gleis(s, "M0 74 H300");
      warnung(s, 240, 64, "");
      uhr(s, 270, 28, "");
    }
  );
  S.karte(
    "Gleis gesperrt",
    "Baustelle, Kuh oder ein Traktor am Bahnübergang: Das Gleis auf dieser Kachel ist bis zur Uhrzeit gesperrt. Wer hineinfährt, macht eine Zwangsbremsung.",
    s => {
      gleis(s, "M0 50 H300");
      P.el("rect", { x: 150, y: 20, width: 70, height: 60, fill: "none", stroke: ROT, "stroke-width": 2, "stroke-dasharray": "6 4" }, s);
      P.el("rect", { x: 128, y: 38, width: 8, height: 24, fill: "#fff", stroke: INK, "stroke-width": 0.8 }, s);
      P.line(s, 132, 40, 132, 60, { sw: 3, stroke: ROT, dash: "4 4" });
      txt(s, 185, 94, "7:37 bis 7:41", { size: 9 });
      zugS(s, 120, 50, "Regio", TCOL["R 4"], 2);
    }
  );
  S.karte(
    "Weiche klemmt",
    "Eingefroren oder kaputt: Die Weiche bleibt bis zur Uhrzeit so, wie sie steht. Das Stellwerk sucht einen anderen Weg.",
    s => {
      gleis(s, "M0 66 H300");
      gleis(s, "M110 66 C160 66 170 26 230 26 H300");
      P.el("text", { x: 140, y: 56, "font-size": 18 }, s).textContent = "❄";
      txt(s, 240, 92, "bis 7:54", { size: 9 });
    }
  );
  S.karte("Verspätung", "Der Zug fährt ein paar Minuten später los, als im Fahrplan steht. Die Durchsage sagt, warum.", s => {
    gleis(s, "M0 56 H300");
    bahnsteig(s, 40, 220, 70, "Seedorf");
    zugS(s, 200, 56, "IC", TCOL["IC 1"], 2);
    stein(s, 250, 24, "+2 Min.", "#fff");
  });
  S.karte("Bahnübergang", "Hier kreuzt eine Strasse das Gleis. Bleibt dort ein Traktor stecken, ist das Gleis gesperrt (Störung).", s => {
    P.el("rect", { x: 130, y: 0, width: 40, height: 96, fill: P.ROAD }, s);
    P.line(s, 130, 0, 130, 96, { sw: 1 });
    P.line(s, 170, 0, 170, 96, { sw: 1 });
    gleis(s, "M0 50 H300");
    [
      [118, 22],
      [182, 78]
    ].forEach(([x, y]) => {
      P.el("rect", { x: x - 2, y: y - 14, width: 4, height: 28, fill: "#fff", stroke: INK, "stroke-width": 0.7 }, s);
      P.line(s, x, y - 12, x, y + 12, { sw: 2.4, stroke: ROT, dash: "4 4" });
    });
    zugS(s, 90, 50, "Regio", TCOL["R 2"], 1);
  });
  S.block(
    `<div class="box y"><h3>Sterne</h3><p>★ für jeden Zug, der mit allen Halten bis zur Wunschzeit am Ziel ist. ★ fürs Stellwerk, wenn kein Zug zwangsbremsen musste. ★ wenn alle Reisenden angekommen sind.</p></div>`
  );
  /* Bild 1:10 wie im Spiel: 1 Feld = 3 mm, Regio 15 mm, IC 30 mm, Güterzug 45 mm (4 Bild-Einheiten pro mm) */
  const Z = [
    ["IC", "Intercity", 2, 10, "bis 10 Felder", "+3 / −2", "hält nur in grossen Bahnhöfen"],
    ["Regio", "Regio", 1, 5, "bis 7 Felder", "+2 / −2", "hält überall"],
    ["Güterzug", "Güterzug", 3, 15, "bis 5 Felder", "+2 / −2", "Kieswerk: 3 Runden laden"]
  ];
  {
    S.block(`<h2>Züge</h2>`);
    const t = S.block(
      `<table class="kompakt"><thead><tr><th style="width:50mm">Bild (1:10)</th><th>Zug</th><th>Länge</th><th>Tempo</th><th>schneller / langsamer</th><th>Besonderes</th></tr></thead><tbody></tbody></table>`
    ).querySelector("tbody");
    Z.forEach(([typ, n, kach, fe, v, a, x]) => {
      const tr = document.createElement("tr"),
        sv = svg(48, 6.5, "0 -13 192 26"),
        wagen = typ === "Güterzug" ? 3 : 2,
        wl = (fe * 3 * 4) / wagen;
      zugS(sv, fe * 12, 0, typ, typ === "IC" ? TCOL["IC 1"] : typ === "Regio" ? TCOL["R 1"] : TCOL["G 1"], wagen, 1, wl, ["container", "kies"]);
      const td = document.createElement("td");
      td.appendChild(sv);
      tr.appendChild(td);
      tr.insertAdjacentHTML(
        "beforeend",
        `<td><b>${n}</b></td><td>${fe} Felder (${kach} ${kach === 1 ? "Kachel" : "Kacheln"})</td><td>${v}</td><td>${a}</td><td>${x}</td>`
      );
      t.appendChild(tr);
    });
  }
  S.block(
    `<div class="box"><h3>Funk</h3><p>Lokführer:in: «Hier R 1 in Seedorf, bereit nach Talstadt.» Stellwerk: «R 1, Signal grün bis Bergli Gleis 1.» – «R 2, warte in Bergli auf den Gegenzug.»</p></div>`
  );
  S.block(
    `<div class="box soft"><h3>Levels und eigene Strecken</h3><p class="small">Die Levels stehen auf den Karten «21b Level-Karten Schiene». Eigene Strecken: Kacheln frei legen, oder im Spiel «Bauen» wählen.</p></div>`
  );
  downloadQR(S.c);
  numberPages(false);
}

/* ======================= Wasser ======================= */
export function heftWasser() {
  const c = titelseite(
    "22 · Spielheft Wasser",
    "Spielheft: Aneinander vorbei – Wasser",
    "Jedes Schiff hat einen Hafen als Ziel, manche laden unterwegs oder nehmen Reisende mit. Die Kanäle sind schmal, die Schleusen langsam. Die Kontrollschiffe bedienen Schleusen und Brücken, damit alle durchkommen.",
    "In einem Feld dürfen alle Schiffe zusammen nicht breiter sein als das Wasser. Wenn es kracht, ist niemand schuld: Ihr plant die Runde einfach neu.",
    [
      ["✎", "Spielfeld", "Kacheln aus «19 Schiffswelt», oder Kanäle auf ein langes Papier malen."],
      ["▭", "Schiffe", "Aus «23 Ausmalbogen» oder «19 Schiffswelt», ausmalen und ausschneiden."],
      ["◷", "Uhr und Karten", "Minutenleiste, Reisende, Durchsagen und Klappbrücke aus «24 Spielkarten»."]
    ],
    [
      ["Schiffsführer:innen", "Je ein Schiff: sagen jede Runde ihr Tempo und fahren."],
      ["Kontrollschiff", "Fährt zu den Schleusen und Brücken, öffnet und schliesst Tore, wechselt das Wasser."],
      ["Allein spielen", "Du fährst alle Schiffe und bedienst mit den Kontrollschiffen die Schleusen."]
    ]
  );
  spielfeld(c, "Wasserstrasse mit Ufern", "19 Schiffswelt Kacheln und Waben");
  /* Wasser im Bild: 1 Breite = 12 Bild-Einheiten */
  const band = (sv, b, y = 39, x0 = 0, x1 = 174) => {
    const h = b * 12;
    P.el("rect", { x: x0, y: y - h / 2, width: x1 - x0, height: h, fill: WASSER }, sv);
    P.line(sv, x0, y - h / 2, x1, y - h / 2, { sw: 1.3 });
    P.line(sv, x0, y + h / 2, x1, y + h / 2, { sw: 1.3 });
  };
  bildTabelle(
    c,
    ["so breit", "Wasser", "Breite", "Tempo", "Was gilt?"],
    [
      [sv => band(sv, 3), "Kanal", "3", "bis 8 Felder", "Frachtschiff und Boot passen nebeneinander."],
      [
        sv => {
          band(sv, 4);
          P.el("path", { d: "M60 39 H110 M110 39 l-8 -5 M110 39 l-8 5", fill: "none", stroke: "#3a7bd5", "stroke-width": 1.5 }, sv);
        },
        "Fluss",
        "4",
        "bis 10 Felder, gegen die Strömung 8",
        "Mit der Strömung geht es schneller."
      ],
      [sv => band(sv, 4), "Seekanal", "4", "bis 8 Felder", "Zwei Frachtschiffe kommen aneinander vorbei."],
      [
        sv => {
          band(sv, 3, 45);
          P.el("path", { d: "M50 28.4 L58 15 H116 L124 28.4 Z", fill: WASSER }, sv);
          P.el("path", { d: "M0 27 H50 L58 15 H116 L124 27 H174", fill: "none", stroke: INK, "stroke-width": 1.3 }, sv);
        },
        "Ausweichstelle",
        "4",
        "wie der Kanal",
        "Einer wartet, der andere fährt vorbei."
      ],
      [
        sv => {
          band(sv, 5, 39, 0, 110);
          band(sv, 2, 39, 110, 174);
          tor(sv, 112, 39, 24, false);
        },
        "Vorhafen",
        "5",
        "bis 6, vor der Kammer 4",
        "Hier auf das offene Tor warten."
      ],
      [
        sv => {
          band(sv, 2, 39, 0, 174);
          P.el("rect", { x: 50, y: 27, width: 74, height: 24, fill: "#a9d6ff" }, sv);
          tor(sv, 50, 39, 24, false);
          tor(sv, 124, 39, 24, false);
        },
        "Schleusenkammer",
        "je nach Schleuse",
        "bis 2 Felder",
        "Tor zu, Wasser wechseln, Tor auf."
      ],
      [
        sv => P.el("rect", { x: 0, y: 4, width: 174, height: 70, fill: WASSER }, sv),
        "See · Meer · Hafen",
        "8 · 12 · 12",
        "bis 10 · 12 · 2",
        "Viel Platz. Im Hafen nur langsam."
      ]
    ]
  );
  bildKaesten(c, [
    [
      sv => {
        P.el("rect", { x: 0, y: 28, width: 200, height: 36, fill: WASSER }, sv);
        P.line(sv, 0, 28, 200, 28, { sw: 1.3 });
        P.line(sv, 0, 64, 200, 64, { sw: 1.3 });
        P.el("circle", { cx: 100, cy: 46, r: 12, fill: "#fff", stroke: INK, "stroke-width": 1.2 }, sv);
        txt(sv, 100, 51, "3", { size: 13, cls: "num", bold: 1 });
      },
      "Zahl im Kreis",
      "So breit ist das Wasser auf dieser Kachel."
    ],
    [
      sv => {
        P.el("rect", { x: 0, y: 28, width: 200, height: 36, fill: WASSER }, sv);
        P.el("rect", { x: 80, y: 0, width: 40, height: 92, fill: P.ROAD, stroke: INK, "stroke-width": 1 }, sv);
        P.el("rect", { x: 80, y: 30, width: 40, height: 32, fill: "#fff", stroke: INK, "stroke-width": 1, "stroke-dasharray": "4 3" }, sv);
      },
      "Klappbrücke",
      "Hohe Schiffe kommen nur durch, wenn die Brücke offen ist."
    ],
    [
      sv => {
        P.el("rect", { x: 0, y: 28, width: 200, height: 36, fill: WASSER }, sv);
        for (let k = 0; k <= 5; k++) {
          P.line(sv, 10 + k * 36, 64, 10 + k * 36, 72, { sw: 0.9 });
          if (k) txt(sv, -8 + k * 36, 86, String(k), { size: 10, cls: "num" });
        }
      },
      "1 Kachel = 5 Felder",
      "Ein Feld ist 3 cm. 1 Feld pro Runde = 5 km/h. 1 Runde = 1 Minute."
    ]
  ]);

  const S = seiten("Spielanleitung");
  werSpielt(S, c.rollen);
  schritte(S, "Eine Runde = 1 Minute", [
    ["Besprechen", "Wer fährt wohin? Wo passt man nicht aneinander vorbei? Wer braucht die Schleuse?"],
    [
      "Kontrollschiff",
      "Bedient die Schleuse oder Brücke, bei der es gerade ist: Tor auf, Tor zu, Wasser wechseln.",
      sv => {
        wasserS(sv, 0, 300, 50, 2);
        P.el("rect", { x: 140, y: 36, width: 90, height: 28, fill: "#a9d6ff" }, sv);
        tor(sv, 140, 50, 28, true);
        tor(sv, 230, 50, 28, false);
        schiffS(sv, 110, 50, "Kontrollschiff", KSCOL[0]);
      }
    ],
    ["Tempo wählen", "Alle sagen ihr Tempo: so viele Felder fährt das Schiff in dieser Runde."],
    [
      "Los!",
      "Alle fahren gleichzeitig, Feld für Feld.",
      sv =>
        losBild(
          sv,
          (q, y) => wasserS(q, 0, 300, y, 3),
          (q, y) => schiffS(q, 22, y, "Yacht", XK[1])
        )
    ],
    ["Uhr weiter", "Eine Minute ist vorbei. Reisende steigen ein und aus, Durchsagen werden vorgelesen."]
  ]);
  S.karte(
    "Wie schnell darf ich?",
    "Jedes Schiff und jedes Wasser hat ein Höchsttempo. <b>Es gilt immer das kleinere.</b> Vor dem Vorhafen und der Schleuse also rechtzeitig langsamer werden.",
    null
  );
  S.block(`<h2>Regeln</h2>`);
  S.karte(
    "Breite",
    "Kleine Boote sind 1 breit, Fracht- und Passagierschiffe 2, Fähre und Seeschiffe 3. Zusammen nicht breiter als das Wasser, sonst wartet einer.",
    s => {
      wasserS(s, 0, 300, 48, 4);
      schiffS(s, 130, 38, "Frachtschiff", XK[0]);
      schiffS(s, 190, 58, "Segelboot", XK[1], -1);
      P.el("circle", { cx: 270, cy: 48, r: 9, fill: "#fff", stroke: INK, "stroke-width": 1 }, s);
      txt(s, 270, 52, "4", { size: 11, cls: "num", bold: 1 });
    }
  );
  S.karte(
    "Länge",
    "Ein Schiff liegt über so viele Felder, wie es lang ist: Paddelboot 1, Frachtschiff 3, Seeschiff 4. In die Kammer fährt es nur, wenn es ganz hineinpasst.",
    s => {
      wasserS(s, 0, 300, 48, 3);
      schiffS(s, 150, 48, "Containerschiff", XK[2]);
      P.line(s, 56, 16, 244, 16, { sw: 0.8 });
      txt(s, 150, 14, "4 Felder = 12 cm", { size: 9 });
    }
  );
  S.karte(
    "Schneller und langsamer",
    "Pro Runde höchstens 4 Felder schneller. Bremsen geht sofort bis 0. Paddelboot und Kontrollschiff sind wendig: jedes Tempo sofort.",
    s => {
      wasserS(s, 0, 300, 48, 3);
      schiffS(s, 110, 48, "Yacht", XK[3]);
      [
        [170, "4"],
        [210, "8"],
        [250, "10"]
      ].forEach(([x, t]) => stein(s, x, 84, t, "#fff"));
    }
  );
  S.karte(
    "Schleuse",
    "Ein Tor geht nur auf, wenn das Wasser auf beiden Seiten gleich hoch ist. Wasser wechseln: beide Tore zu, dauert 2 Runden.",
    s => {
      const h = wasserS(s, 0, 300, 48, 3);
      P.el("rect", { x: 70, y: 48 - h / 2, width: 160, height: h, fill: "#a9d6f5" }, s);
      tor(s, 70, 48, h, false);
      tor(s, 230, 48, h, false);
      schiffS(s, 150, 48, "Frachtschiff", XK[0]);
      uhr(s, 268, 14, "");
      txt(s, 268, 88, "2 Runden", { size: 9 });
    }
  );
  S.karte(
    "Kontrollschiff und Bootsrampe",
    "Es bedient eine Schleuse nur direkt davor oder dahinter. Es fährt nie durch die Kammer, sondern in 1 Runde über die Bootsrampe daneben.",
    s => {
      const h = wasserS(s, 0, 300, 40, 3);
      P.el("rect", { x: 110, y: 40 - h / 2, width: 90, height: h, fill: "#a9d6f5" }, s);
      tor(s, 110, 40, h, false);
      tor(s, 200, 40, h, false);
      P.el("path", { d: "M95 62 Q155 92 215 62", fill: "none", stroke: INK, "stroke-width": 1, "stroke-dasharray": "4 3" }, s);
      schiffS(s, 80, 40, "Kontrollschiff", KSCOL[0]);
    }
  );
  S.karte(
    "Doppelschleuse",
    "Zwei Kammern nebeneinander. Ein Schiff nimmt die Kammer, deren Tor auf seiner Seite offen ist und die Platz hat.",
    s => {
      P.el("rect", { x: 0, y: 8, width: 300, height: 80, fill: WASSER }, s);
      [30, 66].forEach(y => {
        P.el("rect", { x: 100, y: y - 14, width: 110, height: 28, fill: "#a9d6f5", stroke: INK, "stroke-width": 1 }, s);
      });
      tor(s, 100, 30, 28, true);
      tor(s, 210, 30, 28, false);
      tor(s, 100, 66, 28, false);
      tor(s, 210, 66, 28, false);
      schiffS(s, 50, 30, "Yacht", XK[3]);
    }
  );
  S.karte(
    "Klappbrücke",
    "Hohe Schiffe (Segelboot, Container- und Kreuzfahrtschiff) kommen nur durch, wenn sie offen ist. Zu nur, wenn kein Schiff darunter ist. Solange sie offen ist, warten die Autos.",
    s => {
      wasserS(s, 0, 300, 48, 3);
      P.el("rect", { x: 140, y: 0, width: 36, height: 96, fill: P.ROAD, opacity: 0.6 }, s);
      P.el("rect", { x: 130, y: 20, width: 12, height: 56, fill: "#fff", stroke: INK, "stroke-width": 1 }, s);
      P.el("rect", { x: 174, y: 20, width: 12, height: 56, fill: "#fff", stroke: INK, "stroke-width": 1 }, s);
      schiffS(s, 100, 48, "Segelboot", XK[1]);
    }
  );
  S.karte(
    "Laden und löschen",
    "Im Hafen eine Runde halten: laden oder löschen (entladen). Beladene Fracht-, Sand- und Containerschiffe liegen tief im Wasser.",
    s => {
      wasserS(s, 0, 300, 48, 3);
      P.el("rect", { x: 60, y: 66, width: 180, height: 22, fill: "#fff", stroke: INK, "stroke-width": 1 }, s);
      txt(s, 150, 81, "Hafen Breisach: laden", { size: 9 });
      schiffS(s, 150, 44, "Sandschiff", XK[3], 1, { beladen: true });
    }
  );
  S.karte(
    "Niedrigwasser",
    "Das Wasser ist zu flach: Beladene Schiffe mit Tiefgang dürfen bis zur Uhrzeit nicht in diese Felder. Leere Schiffe schon.",
    s => {
      wasserS(s, 0, 300, 48, 3);
      P.el("rect", { x: 180, y: 30, width: 80, height: 36, fill: "#e9dfc9", opacity: 0.8 }, s);
      schiffS(s, 100, 48, "Frachtschiff", XK[0], 1, { beladen: true });
      warnung(s, 282, 20, "");
    }
  );
  S.karte("Nebel", "Man sieht kaum etwas: In diesen Feldern fahren alle höchstens 2 Felder pro Runde.", s => {
    wasserS(s, 0, 300, 48, 3);
    schiffS(s, 120, 48, "Passagierschiff", XK[4]);
    for (let k = 0; k < 5; k++)
      P.el("path", { d: `M${140 + k * 8} ${18 + k * 14} q20 -8 40 0 t40 0`, fill: "none", stroke: "#888", "stroke-width": 1.4 }, s);
    stein(s, 270, 80, "≤ 2", "#fff");
  });
  S.karte(
    "Sperrung und Schleuse kaputt",
    "Treibholz oder eine Regatta sperren ein Stück Wasser. Bei «Schleuse defekt» lässt sich bis zur Uhrzeit nichts bedienen.",
    s => {
      wasserS(s, 0, 300, 48, 3);
      P.el("rect", { x: 140, y: 28, width: 70, height: 40, fill: "none", stroke: ROT, "stroke-width": 2, "stroke-dasharray": "6 4" }, s);
      [150, 170, 190].forEach((x, k) =>
        P.el("rect", { x, y: 38 + k * 6, width: 18, height: 4, rx: 2, fill: "#b58a5a", stroke: INK, "stroke-width": 0.6 }, s)
      );
      schiffS(s, 90, 48, "Yacht", XK[3]);
    }
  );
  S.karte(
    "Reisende und Fahrplan",
    "Reisende warten im Hafen und steigen in ein Schiff, das dort hält und zu ihrem Ziel fährt. Steht «ab 8:10», fährt das Schiff nicht früher.",
    s => {
      wasserS(s, 0, 300, 40, 3);
      P.el("rect", { x: 40, y: 58, width: 200, height: 14, fill: "#fff", stroke: INK, "stroke-width": 1 }, s);
      schiffS(s, 140, 40, "Passagierschiff", XK[4]);
      figur(s, 200, 86, "");
      uhr(s, 270, 26, "ab 8:10");
    }
  );
  S.karte(
    "Schiffe, die selbst fahren",
    "Sie fahren so schnell sie dürfen, halten vor geschlossenen Toren und warten vor einer engen Stelle, wenn ihnen jemand entgegenkommt.",
    null
  );
  S.block(
    `<div class="box y"><h3>Sterne</h3><p>★ für jedes Schiff, das mit allen Halten bis zur Wunschzeit im Hafen ist. ★ wenn alle Reisenden angekommen sind. Zusammenstoss (kein Platz im Feld): Die Runde gilt nicht, alle zurück.</p></div>`
  );
  tabelle(
    S,
    ["Bild (1:4)", "Schiff", "Länge", "Breite", "Tempo", "Besonderes"],
    Object.entries(K.TYP).map(([k, t], i) => {
      /* 1:4 wie die Fahrzeuge im Spielheft Strasse: 1 Feld = 7,5 mm, 6,4 Bild-Einheiten pro mm */
      const hm = t.b * 1.5 + 1.6,
        s = svg(32, hm, `0 ${(-hm * 6.4) / 2} 204.8 ${hm * 6.4}`);
      schiffS(s, (t.l * 48) / 2 + 3, 0, k, t.ks ? KSCOL[0] : XK[i % XK.length]);
      const bes = [
        t.wendig ? "wendig" : "",
        t.hoch ? "hoch: Klappbrücke" : "",
        t.tief ? "Tiefgang, wenn beladen" : "",
        t.ks ? "bedient Schleusen" : ""
      ]
        .filter(Boolean)
        .join(", ");
      return [s, `<b>${t.name}</b>`, `${t.l} ${t.l === 1 ? "Feld" : "Felder"}`, String(t.b), `bis ${t.v} Felder`, bes];
    }),
    "kompakt",
    "Schiffe"
  );
  S.block(
    `<div class="box soft"><h3>Levels und eigene Kanäle</h3><p class="small">Die Levels stehen auf den Karten «22b Level-Karten Wasser». Eigene Kanäle: Kacheln frei legen, oder im Spiel «Bauen» wählen.</p></div>`
  );
  downloadQR(S.c);
  numberPages(false);
}

/* ======================= Luft ======================= */
export function heftLuft() {
  const c = titelseite(
    "16 · Spielheft Luft",
    "Spielheft: Aneinander vorbei – Luft",
    "Jedes Flugzeug startet an einem Gate oder kommt von weit her und soll zur Wunschzeit landen oder weiterfliegen. Pisten, Rollwege und Strecken in der Luft sind knapp. Der Tower gibt die Freigaben, die Pilot:innen wählen ihre Route.",
    "Auf jeder Piste ist nur ein Flugzeug, in jedem Feld der Luft auch. Wenn es eng wird, ist niemand schuld: Ihr plant die Runde einfach neu.",
    [
      ["✎", "Spielfeld", "Kacheln aus «20 Flugwelt» oder die Pläne aus «17», Strecken mit Zahlen."],
      ["▭", "Flugzeuge", "Aus «23 Ausmalbogen» oder «20 Flugwelt». Dazu Schlepper und Freigabe-Karten aus «24»."],
      ["◷", "Uhr und Karten", "Minutenleiste, Reisende und Durchsagen aus «24 Spielkarten»."]
    ],
    [
      ["Tower (1 pro Flughafen)", "Gibt Start- und Landefreigaben und schickt in die Warteschlaufe."],
      ["Pilot:innen", "Je ein Flugzeug: wählen Strecke für Strecke die Route und sagen ihr Tempo."],
      ["Allein spielen", "Du fliegst alle Flugzeuge und bist dazu der Tower."]
    ]
  );
  spielfeld(c, "Piste mit Rollwegen und Strecken", "20 Flugwelt Kacheln und Waben");
  bildTabelle(
    c,
    ["so sieht es aus", "Teil", "Tempo", "Was gilt?"],
    [
      [sv => piste(sv, 0, 174, 39, "07"), "Piste", "anrollen bis 140, landen", "Nur ein Flugzeug auf der Piste. Braucht eine Freigabe vom Tower."],
      [sv => rollweg(sv, "M0 39 H174"), "Rollweg", "bis 40 km/h", "Kommt jemand entgegen, wartet man davor."],
      [
        sv => {
          P.el("path", { d: "M0 39 H174", fill: "none", stroke: "#c8c8c8", "stroke-width": 30 }, sv);
          P.el("path", { d: "M0 39 H174", fill: "none", stroke: "#e7b416", "stroke-width": 1.2 }, sv);
        },
        "Breiter Rollweg",
        "bis 40 km/h",
        "Nur hier rollen A380, Antonov und Beluga."
      ],
      [
        sv => {
          P.el("rect", { x: 0, y: 12, width: 174, height: 54, fill: "#f0f0f0" }, sv);
          for (let x = -60; x < 174; x += 12) P.line(sv, x, 66, x + 54, 12, { sw: 0.5, stroke: "#bbb" });
          P.el("rect", { x: 120, y: 30, width: 34, height: 26, fill: "#fff", stroke: INK, "stroke-width": 1 }, sv);
          txt(sv, 137, 47, "A", { size: 11, cls: "num", bold: 1 });
        },
        "Vorfeld und Gate",
        "Schlepper bis 50 km/h",
        "Am Gate steigen Reisende ein und aus. Ein Schlepper zieht das Flugzeug."
      ],
      [sv => strecke(sv, "M0 39 H174", "3"), "Strecke in der Luft", "1 Feld = 100 km/h", "Nummeriert von Kreuzung zu Kreuzung. In jedem Feld nur ein Flugzeug."],
      [
        sv => {
          strecke(sv, "M0 39 H174", "");
          strecke(sv, "M87 0 V78", "");
          P.el("circle", { cx: 87, cy: 39, r: 7, fill: "#fff", stroke: INK, "stroke-width": 1.1 }, sv);
        },
        "Kreuzung in der Luft",
        "",
        "Hier wählt die Pilot:in die nächste Strecke. Wer nicht weiter darf, kreist."
      ]
    ]
  );
  add(
    c,
    `<p class="small">1 Feld = 3 cm. In der Luft: 1 Feld pro Runde = 100 km/h. Am Boden zählt man Striche: 1 Strich = 3 mm = 10 km/h. 1 Runde = 1 Minute.</p>`
  );
  tabelle(
    { block: h => c.appendChild(h) },
    ["Tempo", "20", "40", "60", "80", "100", "120", "140"],
    [["Anrollen auf der Piste: Striche bis dahin", "2", "6", "12", "20", "30", "42", "56"]]
  );
  tabelle(
    { block: h => c.appendChild(h) },
    ["Landen mit", "100", "200", "300", "400", "500"],
    [["Bremsweg auf der Piste", "1 Feld", "3 Felder", "6 Felder", "10 Felder", "15 Felder"]]
  );

  const S = seiten("Spielanleitung");
  werSpielt(S, c.rollen);
  schritte(S, "Eine Runde = 1 Minute", [
    ["Besprechen", "Wer fliegt wohin? Welche Strecke ist frei? Wer muss warten?"],
    [
      "Tower",
      "Legt Freigabe-Karten neben die Flugzeuge, die starten oder landen dürfen, oder schickt eines in die Warteschlaufe.",
      sv => {
        piste(sv, 0, 300, 52, "07");
        flugS(sv, 70, 52, "A320", XK[0], 0);
        stein(sv, 150, 20, "frei: Start 07", "#fff");
        kreisPfeil(sv, 250, 30, 16);
      }
    ],
    ["Route und Tempo", "An jeder Kreuzung wählt die Pilot:in die nächste Strecke. Alle sagen ihr Tempo."],
    [
      "Los!",
      "Alle ziehen gleichzeitig, Strich für Strich, in der Luft Feld für Feld.",
      sv =>
        losBild(
          sv,
          (q, y) => strecke(q, `M0 ${y} H300`, ""),
          (q, y) => flugS(q, 22, y, "A320", XK[1], 0)
        )
    ],
    ["Uhr weiter", "Eine Minute ist vorbei. Warteschlaufen zählen weiter, Reisende steigen ein und aus."]
  ]);
  S.karte(
    "Wie schnell darf ich?",
    "Am Boden höchstens 40 km/h, mit dem Schlepper 50. In der Luft so schnell das Flugzeug kann. Landen nur so schnell, wie die Piste lang ist: Bremsweg auf Seite 1.",
    null
  );
  S.block(`<h2>Regeln</h2>`);
  S.karte(
    "Schlepper",
    "Auf dem schraffierten Vorfeld zieht ein Schlepper das Flugzeug: 0, 20, 40, 50 km/h. Antonov und Beluga brauchen zwei. Er hängt ab, sobald das Flugzeug auf den Rollweg zeigt.",
    s => {
      P.el("rect", { x: 0, y: 10, width: 300, height: 76, fill: "#f0f0f0" }, s);
      for (let x = -80; x < 300; x += 12) P.line(s, x, 86, x + 76, 10, { sw: 0.5, stroke: "#bbb" });
      flugS(s, 150, 48, "A320", XK[1], 0);
      P.el("rect", { x: 186, y: 43, width: 14, height: 10, rx: 2, fill: P.C.yel, stroke: INK, "stroke-width": 0.8 }, s);
    }
  );
  S.karte(
    "Rollen",
    "Auf Rollwegen höchstens 40 km/h, anfahren in 20er-Schritten. Kommt jemand entgegen, wartet man davor. A380 und Antonov nur auf breiten Rollwegen.",
    s => {
      rollweg(s, "M0 48 H300");
      flugS(s, 90, 48, "A320", XK[0], 0);
      flugS(s, 240, 48, "A350", XK[2], 180);
      stein(s, 165, 84, "≤ 40", "#fff");
    }
  );
  S.karte(
    "Start",
    "Nur mit Startfreigabe und freier Piste. Auf der Piste jede Runde 20 km/h schneller. Kleine heben bei 100 ab, grosse bei 140.",
    s => {
      piste(s, 0, 300, 50, "07");
      flugS(s, 210, 50, "A320", XK[0], 0);
      [60, 100, 140].forEach((x, k) => txt(s, x, 84, String((k + 1) * 20), { size: 9, cls: "num" }));
      txt(s, 255, 84, "140: abheben", { size: 9 });
    }
  );
  S.karte(
    "Fliegen",
    "Es gibt nur eine Flughöhe. Jede Runde höchstens 100 km/h schneller oder langsamer. Strecken haben Zahlen. Auf einspurigen Strecken ist Gegenverkehr verboten.",
    s => {
      strecke(s, "M0 48 H300", "");
      stein(s, 150, 22, "Strecke 4", "#fff");
      flugS(s, 90, 48, "A320", XK[0], 0);
      flugS(s, 240, 48, "A380", XK[4], 0);
    }
  );
  S.karte(
    "Warteschlaufe",
    "Wäre das nächste Feld besetzt oder kommt jemand entgegen: 2 Minuten kreisen. Der Tower kann jederzeit in die Warteschlaufe schicken.",
    s => {
      strecke(s, "M0 48 H300", "");
      kreisPfeil(s, 150, 48, 34);
      flugS(s, 150, 14, "A320", XK[1], 0);
      stein(s, 250, 80, "2 Min.", P.C.yel);
    }
  );
  S.karte(
    "Landen",
    "Nur mit Landefreigabe und freier Piste. Unter jeder Piste steht das höchste Landetempo. Danach bremst das Flugzeug jede Runde 100 km/h bis 0. Zu schnell: durchstarten.",
    s => {
      piste(s, 0, 300, 56, "25");
      flugS(s, 90, 56, "A320", XK[2], 0);
      stein(s, 230, 20, "Landen ✓", P.C.yel);
    }
  );
  S.karte(
    "Helikopter und Zeppelin",
    "Starten und landen auf dem Platz H, ohne Schlepper und ohne Freigabe. Sie fliegen auf den gleichen Strecken wie alle.",
    s => {
      P.el("circle", { cx: 100, cy: 48, r: 34, fill: "#fff", stroke: INK, "stroke-width": 1.2 }, s);
      txt(s, 100, 58, "H", { size: 28, cls: "num", bold: 1, fill: "#ccc" });
      flugS(s, 100, 48, "Helikopter", XK[6], 0);
      flugS(s, 220, 48, "Zeppelin", XK[7], 0);
    }
  );
  S.karte(
    "Fallschirmspringer",
    "Ein Auftrag für Kleinflugzeuge: zum Sprungplatz, dort eine Schlaufe fliegen (1 Minute), die Springer springen ab, zurück zum Flughafen.",
    s => {
      P.el("circle", { cx: 200, cy: 48, r: 30, fill: "none", stroke: ROT, "stroke-width": 2 }, s);
      flugS(s, 90, 48, "Propeller", XK[0], 0);
      figur(s, 200, 50, "");
    }
  );
  S.karte(
    "Mehrere Flughäfen",
    "Jeder Flughafen hat einen Tower: Start fragt beim Tower am Start, Landen beim Tower am Ziel. «Richtung Wien» am Rand ist ein Ziel ohne Landung.",
    null
  );
  S.karte(
    "Gewitter und Vögel",
    "Über diesen Kacheln fliegt bis zur Uhrzeit niemand: umfliegen oder in die Warteschlaufe. Wer schon drin ist, fliegt hinaus.",
    s => {
      strecke(s, "M0 60 H300", "");
      wolke(s, 150, 40, true);
      voegel(s, 240, 30);
      flugS(s, 50, 60, "A320", XK[0], 0);
    }
  );
  S.karte("Nebel", "Am Flughafen im Nebel landet man höchstens mit 400 km/h.", s => {
    piste(s, 0, 300, 56, "25");
    for (let k = 0; k < 4; k++)
      P.el("path", { d: `M${40 + k * 50} 20 q20 -8 40 0 t40 0`, fill: "none", stroke: "#888", "stroke-width": 1.4 }, s);
    stein(s, 260, 86, "≤ 400", "#fff");
  });
  S.karte("Piste gesperrt", "Eine Baustelle oder ein Schaden: Bis zur Uhrzeit startet und landet auf dieser Piste niemand.", s => {
    piste(s, 0, 300, 50, "07");
    P.el("rect", { x: 120, y: 30, width: 80, height: 40, fill: "none", stroke: ROT, "stroke-width": 2, "stroke-dasharray": "6 4" }, s);
    txt(s, 160, 88, "8:10 bis 8:25", { size: 9 });
  });
  S.karte(
    "Reisende",
    "Reisende warten am Flughafen und steigen in ein Flugzeug, das dort startet und zu ihrem Ziel fliegt. Manche steigen unterwegs um.",
    s => {
      piste(s, 0, 300, 40, "");
      flugS(s, 150, 40, "A320", XK[1], 0);
      figur(s, 240, 76, "Mira → Waldau");
    }
  );
  S.karte("Verspätung", "Das Flugzeug kommt ein paar Minuten später, als im Flugplan steht. Die Durchsage sagt, warum.", s => {
    strecke(s, "M0 48 H300", "");
    flugS(s, 120, 48, "A320", XK[0], 0);
    stein(s, 230, 20, "+3 Min.", "#fff");
  });
  S.block(
    `<div class="box y"><h3>Sterne</h3><p>★ für jedes Flugzeug, das bis zur Wunschzeit ankommt. ★ wenn alle Reisenden angekommen sind. Zusammenstoss am Boden (zwei in einem Feld, Vorfeld: drei): Die Runde gilt nicht, alle zurück.</p></div>`
  );
  tabelle(
    S,
    ["Bild (1:4)", "Flugzeug", "bis km/h", "hebt ab bei", "Spannweite", "Schlepper"],
    Object.values(F.TYP).map((t, i) => {
      /* 1:4 wie die Fahrzeuge im Spielheft Strasse, Nase nach rechts */
      const hm = t.span / 4 + 1.4,
        s = svg(14, hm, `-28 ${-hm * 2} 56 ${hm * 4}`);
      flugS(s, 0, 0, Object.keys(F.TYP)[i], XK[i % XK.length], 0).setAttribute("transform", "");
      return [
        s,
        `<b>${t.name}</b>`,
        String(t.v),
        t.platz ? "Platz H" : String(t.lift),
        (t.span / 10).toFixed(1).replace(".", ",") + " cm",
        t.schlepper ? String(t.schlepper) : "–"
      ];
    }),
    "kompakt",
    "Flugzeuge"
  );
  S.block(
    `<div class="box soft"><h3>Levels und eigene Flughäfen</h3><p class="small">Die Levels stehen auf den Karten «16b Level-Karten Luft». Eigene Flughäfen: Pisten so lang wie nötig (A320 mindestens 6 Felder, Kleinflugzeug 3), oder im Spiel «Bauen» wählen.</p></div>`
  );
  downloadQR(S.c);
  numberPages(false);
}

/* ======================= Level-Karten ======================= */
const FORMN = { strecke: "Normal", kachel: "Kachel", waben: "Wabe" };
const marke = (s, nr, x, y) => {
  const vb = s
      .getAttribute("viewBox")
      .split(/[\s,]+/)
      .map(Number),
    r = Math.max(vb[2], vb[3]) * 0.022;
  P.el("circle", { cx: x, cy: y, r, fill: P.C.yel, stroke: INK, "stroke-width": r * 0.15 }, s);
  P.el(
    "text",
    { x, y: y + r * 0.45, "text-anchor": "middle", "font-size": r * 1.25, "font-weight": 700, "font-family": "Atkinson Hyperlegible" },
    s
  ).textContent = nr;
};
const ROMAN = ["①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨"];
/* das Level, wie es gespeichert ist (Kacheln oder Abschnitte), für Bauanleitung und Schwierigkeit */
let ROH = null,
  WELT = null;
const BAU = { bahn: BB, kanal: KB, flug: FB };
/* Schwierigkeit wie bei der Strasse: nach Zahl der Fahrzeuge, Störungen und Reisenden */
function stufe(roh) {
  const fz = (roh.zuege || roh.schiffe || roh.flugzeuge || []).filter(f => f.typ !== "Kontrollschiff").length;
  if (fz >= 5 || (roh.stoerungen && roh.stoerungen.length) || (roh.reisende && roh.reisende.length)) return "schwer";
  return fz <= 2 ? "leicht" : "mittel";
}
/* Abschnitte der Form «Normal» als Text: «Bahnhof Seedorf (2 Gleise, 1 Kachel), 6 Kacheln Strecke, …» */
const ABNAME = {
  bahnhof: "Bahnhof",
  strecke: "Strecke",
  tunnel: "Tunnel",
  doppelspur: "Doppelspur",
  kreuzung: "Kreuzungsbahnhof",
  halt: "Halt",
  hafen: "Hafen",
  kanal: "Kanal",
  fluss: "Fluss",
  see: "See",
  seekanal: "Seekanal",
  meer: "Meer",
  schleuse: "Schleuse",
  doppelschleuse: "Doppelschleuse",
  ausweiche: "Ausweichstelle",
  bruecke: "Klappbrücke",
  ort: "Ein-/Ausflug",
  piste: "Piste",
  kurzpiste: "Kurze Piste",
  sprung: "Sprungplatz",
  heli: "Platz H"
};
const kach = n => `${n} ${n === 1 ? "Kachel" : "Kacheln"}`;
function abschnittText(a) {
  const [art, ...r] = a,
    name = r.find(x => typeof x === "string" && x.length > 2),
    zahlen = r.filter(x => typeof x === "number");
  const teil = ABNAME[art] || art;
  if (art === "strecke" || art === "doppelspur" || art === "kanal" || art === "fluss" || art === "see" || art === "seekanal" || art === "meer")
    return `${kach(zahlen[0] || 1)} ${teil}`;
  const z = zahlen.length === 2 ? ` (${zahlen[0]} ${zahlen[0] === 1 ? "Gleis" : "Gleise"}, ${kach(zahlen[1])})` : zahlen.length === 1 ? ` (${kach(zahlen[0])})` : "";
  return `${teil}${name ? " " + name : ""}${z}`;
}
/* Kacheln zählen: «12× Gleis, 4× Kurve, 2× Weiche rechts» */
function bauText(roh, form) {
  if (form === "strecke" && roh.abschnitte) return `<b>Von links nach rechts:</b> ${roh.abschnitte.map(abschnittText).map(esc).join(", ")}.`;
  const kacheln = roh.kacheln || [];
  if (!kacheln.length) return "";
  const bau = BAU[WELT],
    n = new Map();
  kacheln.forEach(t => {
    const e = bau.erkenne(form, t),
      name = e ? e.teil.name : ABNAME[t.art] || t.art;
    n.set(name, (n.get(name) || 0) + 1);
  });
  const xs = kacheln.map(t => t.x),
    ys = kacheln.map(t => t.y),
    w = Math.max(...xs) - Math.min(...xs) + 1,
    h = Math.max(...ys) - Math.min(...ys) + 1;
  const liste = [...n].sort((a, b) => b[1] - a[1]).map(([name, k]) => `${k}× ${name}`);
  const namen = [
    ...new Set(kacheln.map(t => t.bahnhof || t.hafen || t.flughafen || t.schleuse || "").filter(Boolean))
  ];
  return `<b>${form === "waben" ? "Waben" : "Kacheln"} legen (Feld ${w} × ${h}, ${kacheln.length} Stück):</b> ${liste.map(esc).join(", ")}.${
    namen.length ? ` <b>Namen:</b> ${namen.map(esc).join(", ")}.` : ""
  }`;
}
function karteKopf(c, nr, L, form) {
  const k = add(
    c,
    `<div class="card"><div class="ch"><b>${nr}</b><span>${esc(L.name.replace(/^[^:]*:\s*/, ""))}</span><i>${ROH ? stufe(ROH) : FORMN[form]}</i></div></div>`
  );
  if (L.story) add(k, `<p class="cs">${esc(L.story)}</p>`);
  const bau = ROH ? bauText(ROH, form) : "";
  if (bau) add(k, `<p class="cb">${bau}</p>`);
  return k;
}
function karteFuss(k, L, start, stoer, reisende) {
  const z = [];
  if (stoer.length) z.push(`<b>Störungen</b> (3 Minuten vorher ansagen): ${stoer.map((t, i) => `${ROMAN[i]} ${t}`).join(" · ")}`);
  if (reisende.length) z.push(`<b>Reisende:</b> ${reisende.join(" · ")}`);
  if (/^\d+:\d\d$/.test(L.schluss || "")) z.push(`<b>Spielende:</b> ${L.schluss}`);
  if (z.length) add(k, `<div class="cb">${z.map(x => `<p style="margin:0 0 .6mm">${x}</p>`).join("")}</div>`);
}
const istGross = (L, m) => !!(L.stoerungen || L.reisende || (m && m.svg.length > 1e6));
const bis = (start, st) => `${fmt(start + (st.von || 0))}${st.bis == null ? "" : "–" + fmt(start + st.bis)}`;
function blaetter(doc, welt, liste, karte, KW) {
  setDoc(doc);
  let c,
    n = 0;
  ["strecke", "kachel", "waben"].forEach(form => {
    const zeig = formWahl(liste.LEVELS, welt === "bahn" ? "bahn" : welt, form).zeig;
    zeig.forEach((i, k) => {
      const L = liste.levelOf(i),
        m = ((KW || {})[welt] || []).find(e => e.i === i),
        gross = istGross(L, m);
      /* grosse Levels (mit Störungen und Reisenden) bekommen ein ganzes Blatt */
      if (gross || n % 4 === 0) {
        const pg = page("", "", { cards: true, quer: true });
        c = add(pg, `<div class="cards quer"></div>`);
        n = 0;
      }
      n = gross ? 4 : n + 1;
      ROH = liste.LEVELS[i];
      WELT = welt;
      karte(c, L, i, k + 1, form);
      if (gross) c.lastElementChild.classList.add("gross");
    });
  });
}
function kartenBild(k, KW, welt, i, L) {
  const m = (KW[welt] || []).find(e => e.i === i);
  if (!m) {
    add(k, `<p class="small">(Plan im Spiel: «🖨 Drucken»)</p>`);
    return null;
  }
  const s = mapBox(k, m.svg);
  /* wie bei der Strasse: nur Wege, Wasser, Pisten und Namen, ohne Bäume, Häuser und Landschaft */
  s.querySelectorAll('.umgebung, [fill*="-g-land"]').forEach(e => e.remove());
  s.style.maxHeight = istGross(L, m) ? "100mm" : "52mm";
  return s;
}
export function levelKartenSchiene(KW) {
  blaetter(
    "21b · Level-Karten Schiene",
    "bahn",
    { LEVELS: BAHN, levelOf: bahnLevel },
    (c, L, i, nr, form) => {
      const N = B.build(L),
        G = B.newGame(N),
        start = L.start || 480;
      const k = karteKopf(c, nr, L, form),
        s = kartenBild(k, KW, "bahn", i, L);
      const halt = h => (typeof h === "string" ? h : (h.at || "Gleis " + h.gleis) + (h.ab != null ? " ab " + fmt(start + h.ab) : ""));
      const rows = L.trains
        .map((tr, j) => {
          const col = TCOL[tr.id] || XB[j % XB.length];
          return `<tr><td><span class="dot" style="background:${col}"></span><b>${esc(tr.id)}</b></td><td>${esc(B.TYP[tr.typ] ? B.TYP[tr.typ].name : tr.typ)}</td><td>${esc(B.stationOf(N, G.S[j]) || "Start im Plan")} → ${esc(tr.ziel)}</td><td>${(tr.halte || []).map(halt).map(esc).join(", ") || "–"}</td><td>ab ${fmt(start + (tr.ab || 0))}</td><td><b>bis ${fmt(start + tr.wunsch)}</b></td></tr>`;
        })
        .join("");
      add(
        k,
        `<table class="ct"><thead><tr><th>Zug</th><th>Art</th><th>von → nach</th><th>hält in</th><th>ab</th><th>Wunsch</th></tr></thead><tbody>${rows}</tbody></table>`
      );
      const st = (L.stoerungen || []).map((x, j) => {
        if (s && x.art === "sperrung" && x.mitte) marke(s, ROMAN[j], x.mitte[0], x.mitte[1]);
        if (s && x.art === "weiche" && N.KD[x.knoten]) marke(s, ROMAN[j], N.KD[x.knoten].pos[0], N.KD[x.knoten].pos[1]);
        if (x.art === "verspaetung" || x.zug) return `${esc(x.zug || "")} ${x.min || ""} Min. später: ${esc(x.grund || "")}`;
        return `${bis(start, x)} ${esc(x.grund || "")}${x.art === "weiche" ? " (Weiche klemmt)" : " (Gleis gesperrt)"}`;
      });
      L.trains.forEach(
        tr => tr.verspaetet && st.push(`${esc(tr.id)} fährt ${tr.verspaetet.min} Min. später: ${esc(tr.verspaetet.grund || "")}`)
      );
      karteFuss(
        k,
        L,
        start,
        st,
        (L.reisende || []).map(r => `${esc(r.name)} ${esc(r.von)} → ${esc(r.nach)}`)
      );
    },
    KW
  );
  numberPages(false);
}
export function levelKartenWasser(KW) {
  blaetter(
    "22b · Level-Karten Wasser",
    "kanal",
    { LEVELS: KANAL, levelOf: kanalLevel },
    (c, L, i, nr, form) => {
      const start = L.start || 480,
        k = karteKopf(c, nr, L, form),
        s = kartenBild(k, KW, "kanal", i, L);
      let ks = 0;
      const halt = h =>
        typeof h === "string"
          ? h
          : h.at + (h.laden ? " (laden)" : h.loeschen ? " (löschen)" : "") + (h.ab != null ? " ab " + fmt(start + h.ab) : "");
      const rows = L.schiffe
        .map((sc, j) => {
          const t = K.TYP[sc.typ],
            col = t.ks ? KSCOL[ks++ % KSCOL.length] : XK[j % XK.length];
          if (t.ks)
            return `<tr><td><span class="dot" style="background:${col}"></span><b>${esc(sc.id)}</b></td><td>Kontrollschiff</td><td colspan="4">startet in ${esc(sc.start)}, bedient Schleusen und Brücken</td></tr>`;
          return `<tr><td><span class="dot" style="background:${col}"></span><b>${esc(sc.id)}</b></td><td>${esc(t.name)}${sc.beladen ? ", beladen" : ""}</td><td>${esc(sc.start)} → ${esc(sc.ziel)}</td><td>${(sc.halte || []).map(halt).map(esc).join(", ") || "–"}</td><td>ab ${fmt(start + (sc.ab || 0))}</td><td><b>bis ${fmt(start + sc.wunsch)}</b></td></tr>`;
        })
        .join("");
      add(
        k,
        `<table class="ct"><thead><tr><th>Schiff</th><th>Art</th><th>von → nach</th><th>Halt</th><th>ab</th><th>Wunsch</th></tr></thead><tbody>${rows}</tbody></table>`
      );
      const NAME = { sperrung: "gesperrt", niedrigwasser: "Niedrigwasser", nebel: "Nebel, höchstens 2", schleuse: "Schleuse defekt" };
      const st = [];
      (L.stoerungen || []).forEach(x => {
        if (x.art === "verspaetung") return st.push(`${esc(x.schiff || "")} fährt ${x.min || ""} Min. später: ${esc(x.grund || "")}`);
        if (s && x.p) marke(s, ROMAN[st.length], x.p[0], x.p[1]);
        st.push(`${bis(start, x)} ${esc(x.grund || "")} (${NAME[x.art] || x.art}${x.schleuse ? " " + esc(x.schleuse) : ""})`);
      });
      karteFuss(
        k,
        L,
        start,
        st,
        (L.reisende || []).map(r => `${esc(r.name)} ${esc(r.von)} → ${esc(r.nach)}`)
      );
    },
    KW
  );
  numberPages(false);
}
export function levelKartenLuft(KW) {
  blaetter(
    "16b · Level-Karten Luft",
    "flug",
    { LEVELS: FLUG, levelOf: flugLevel },
    (c, L, i, nr, form) => {
      const start = L.start || 480,
        k = karteKopf(c, nr, L, form),
        s = kartenBild(k, KW, "flug", i, L);
      const rows = (L.flugzeuge || [])
        .map((f, j) => {
          const t = F.TYP[f.typ];
          return `<tr><td><span class="dot" style="background:${XK[j % XK.length]}"></span><b>${esc(f.id)}</b></td><td>${esc(t ? t.name : f.typ)}</td><td>${esc(f.start)} → ${esc(f.ziel)}</td><td>${
            (f.halte || [])
              .map(h => (typeof h === "string" ? "Sprung " + h : h.at))
              .map(esc)
              .join(", ") || (f.v ? "in der Luft mit " + f.v : "–")
          }</td><td>ab ${fmt(start + (f.ab || 0))}</td><td><b>bis ${fmt(start + f.wunsch)}</b></td></tr>`;
        })
        .join("");
      add(
        k,
        `<table class="ct"><thead><tr><th>Flug</th><th>Art</th><th>von → nach</th><th>Besonderes</th><th>ab</th><th>Wunsch</th></tr></thead><tbody>${rows}</tbody></table>`
      );
      const NAME = { gewitter: "Luft gesperrt", voegel: "Luft gesperrt", sperrung: "Piste gesperrt", nebel: "Landen höchstens 400" };
      const st = [];
      (L.stoerungen || []).forEach(x => {
        if (x.art === "verspaetung") return st.push(`${esc(x.flugzeug || "")} ${x.min || ""} Min. später: ${esc(x.grund || "")}`);
        if (s && x.p) marke(s, ROMAN[st.length], x.p[0], x.p[1]);
        st.push(
          `${bis(start, x)} ${esc(x.grund || "")} (${NAME[x.art] || x.art}${x.piste ? " " + esc(x.piste) : ""}${x.flughafen ? " " + esc(x.flughafen) : ""})`
        );
      });
      karteFuss(
        k,
        L,
        start,
        st,
        (L.reisende || []).map(r => `${esc(r.name)} ${esc(r.von)} → ${esc(r.nach)}${r.ueber ? " über " + esc(r.ueber) : ""}`)
      );
    },
    KW
  );
  numberPages(false);
}
