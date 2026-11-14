/* 5 Kachel-Sortiment: jede Kachel aus dem Spiel 1:1 (15 × 15 cm) auf einer A4-Seite, mit Feldlinien (1 Feld = 3 cm) und Schnittlinie */
import { page, add, svg, fig, P, numberPages, setDoc } from "./lib.js";
import * as E from "../src/engine/welt.js";
import { KACHELN, pos, sortimentText } from "./sortiment-liste.js";
const T = 150, HT = 75;
const FL = { stroke: "#333", "stroke-width": .45, "stroke-dasharray": "2 1.4", fill: "none" };
function feldLinien(g, t) {
  const ln = (x1, y1, x2, y2) => P.el("line", { x1, y1, x2, y2, ...FL }, g);
  if (t.type === "gleis") { // Gleis: Spurbreite ca. 24 mm mit Schwellen
    const h = 12, a = t.arms;
    if (a.length === 2 && ((a.includes("W") && a.includes("E")) || (a.includes("N") && a.includes("S")))) { for (let x = 0; x <= T; x += 30) a.includes("W") ? ln(x, HT - h, x, HT + h) : ln(HT - h, x, HT + h, x); }
    else if (a.length === 2) curve(g, a, h);
    return; }
  if (!t.kind || !E.STREETS[t.kind]) return;
  const a = t.arms, w = d => E.STREETS[E.armKind(t, d)].w / 2, side = t.bus ? 16 : 0;
  if (a.length === 2 && a.includes("W") && a.includes("E")) { const h = w("W"); for (let x = 0; x <= T; x += 30) ln(x, HT - h - (t.bus === "N" ? side : 0), x, HT + h + (t.bus === "S" ? side : 0)); return; }
  if (a.length === 2 && a.includes("N") && a.includes("S")) { const h = w("N"); for (let y = 0; y <= T; y += 30) ln(HT - h, y, HT + h, y); return; }
  if (a.length === 2) { curve(g, a, w(a[0])); return; }
  if (a.length === 1) { const d = a[0], h = w(d), Ro = Math.min(HT - 4, 38 + h), e = HT - Ro * Math.cos(Math.asin(Math.min(.99, h / Ro)));
    [0, e].forEach(s => armLine(ln, d, s, h)); return; }
  // Einmündung, Kreuzung: Arme bis zur Mitte (die Mitte mit vier Vierteln zeichnet das Spiel)
  const hx = Math.max(...["N", "S"].filter(d => a.includes(d)).map(w), 0) || w(a[0]), hy = Math.max(...["W", "E"].filter(d => a.includes(d)).map(w), 0) || w(a[0]);
  a.forEach(d => { const c = HT - ((d === "N" || d === "S") ? hy : hx), h = w(d); (c >= 45 ? [0, c / 2, c] : [0, c]).forEach(s => armLine(ln, d, s, h)); });
}
function armLine(ln, d, s, h) { // Linie quer über den Arm, s mm vom Kachelrand
  if (d === "W") ln(s, HT - h, s, HT + h); else if (d === "E") ln(T - s, HT - h, T - s, HT + h);
  else if (d === "N") ln(HT - h, s, HT + h, s); else ln(HT - h, T - s, HT + h, T - s); }
function curve(g, a, h) { // Viertelkreis um die Ecke zwischen den zwei Armen, 4 Felder entlang der Mitte
  const M = { N: [HT, 0], S: [HT, T], W: [0, HT], E: [T, HT] }, cx = a.includes("E") ? T : 0, cy = a.includes("S") ? T : 0;
  const p1 = Math.atan2(M[a[0]][1] - cy, M[a[0]][0] - cx), p2 = Math.atan2(M[a[1]][1] - cy, M[a[1]][0] - cx);
  let d = p2 - p1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
  for (let k = 0; k <= 4; k++) { const an = p1 + d * k / 4, c = Math.cos(an), s = Math.sin(an);
    P.el("line", { x1: cx + c * (HT - h), y1: cy + s * (HT - h), x2: cx + c * (HT + h), y2: cy + s * (HT + h), ...FL }, g); }
}
export function sortiment(K) {
  setDoc("5 · Kachel-Sortiment · für die Kachelwelt");
  const W = E.parseWorld(sortimentText()), src = K.sortiment && K.sortiment.svg;
  if (!src) throw new Error("karten.json hat kein «sortiment» – zuerst python3 tools/karten.py");
  { const c = page("Kachel-Sortiment", "Alle Kacheln aus dem Spiel, je eine pro Seite in 15 × 15 cm. Einseitig und in 100 % drucken (nicht «an Seite anpassen»).", { mass: 1 });
    add(c, `<div class="box"><h3>So geht es</h3><p>Entlang der gestrichelten Linie ausschneiden. Die gestrichelten Querlinien auf der Strasse sind die Felder (3 cm = 10 km/h). Kreuzungen und Einmündungen haben in der Mitte vier Viertel: rechts abbiegen braucht 1, geradeaus 2, links 3. Kacheln verschiedener Breite legt ihr einfach aneinander. Wer auf die schmalere Kachel fährt, muss vorher schon in der Spur sein. Kreuzen sich zwei Strassen, hat die breitere Vortritt. Stopp- und Vortrittstafeln stehen im Bogen 3.</p></div>`);
    const groups = [...new Set(KACHELN.map(t => t.g))];
    add(c, `<div class="box"><h3>Inhalt (${KACHELN.length} Kacheln)</h3>${groups.map(g => `<p><b>${g}:</b> ${KACHELN.map((t, i) => t.g === g ? `${i + 2} ${t.n.replace(g + " · ", "")}` : null).filter(Boolean).join(" · ")}</p>`).join("")}</div>`);
    add(c, `<div class="box"><h3>Strassenbreiten</h3><p>${Object.values(E.STREETS).map(s => `<b>${s.n}</b> ${s.w / 5} Häuschen · ${s.v} km/h`).join(" &nbsp;·&nbsp; ")}</p></div>`); }
  KACHELN.forEach((it, i) => { const [x, y] = pos(i), t = E.tileAt(W, x, y) || {};
    const kind = t.kind && E.STREETS[t.kind], breit = kind ? `${kind.w / 5} Häuschen breit · ${kind.v} km/h` : "";
    const c = page(it.n, [breit, it.info].filter(Boolean).join(" · "), { mass: 1 });
    const s = svg(158, 158, "-4 -4 158 158"), inner = document.createElement("div"); inner.innerHTML = src;
    const m = inner.firstElementChild; m.setAttribute("viewBox", `${x * T} ${y * T} ${T} ${T}`); m.setAttribute("x", 0); m.setAttribute("y", 0); m.setAttribute("width", T); m.setAttribute("height", T); s.appendChild(m);
    const g = P.el("g", {}, s); feldLinien(g, t);
    P.el("rect", { x: 0, y: 0, width: T, height: T, fill: "none", stroke: "#111", "stroke-width": .5, "stroke-dasharray": "4 2" }, s);
    P.el("text", { x: T, y: -1, "text-anchor": "end", "font-size": 3, fill: "#555", class: "num" }, s).textContent = "✂ ausschneiden";
    fig(c, s, "fig center"); });
  numberPages(false);
}
