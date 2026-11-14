/* 6 Strassenvarianten: jede Strasse 1:1, 27 cm lang (eine A4-Länge mit Rand), hochkant nebeneinander. Feldmarken (3 cm) nur als kleine Striche am Rand. */
import { page, add, P, setDoc } from "./lib.js";
import * as E from "../src/engine/strasse.js";
const PAD = 5.2, W0 = 190;
function strip(v, k) {
  const L = E.parseLevel(v.text); let mt = 0, mb = 0;
  for (let x = 0; x <= L.length; x += 2) { mt = Math.min(mt, E.topE(L, x)); mb = Math.max(mb, E.botE(L, x)); }
  (L.buses || []).forEach(() => { mb = Math.max(mb, mb); });
  const y0 = mt - PAD, h = mb - mt + 2 * PAD, len = L.length;
  const s = P.el("svg", { width: h + "mm", height: len + "mm", viewBox: `0 0 ${h} ${len}`, xmlns: P.NS });
  const tmp = document.createElementNS(P.NS, "svg"); tmp.innerHTML = v.svg; const src = tmp.querySelector("svg") || tmp;
  const cp = P.el("clipPath", { id: `vc${k}` }, s); P.el("rect", { x: 0, y: y0, width: len, height: h }, cp);
  const g = P.el("g", { transform: `matrix(0,1,-1,0,${-y0},0)` }, s), inner = P.el("g", { "clip-path": `url(#vc${k})` }, g);
  [...src.childNodes].forEach(n => inner.appendChild(n.cloneNode(true)));
  inner.querySelectorAll('circle[r="10"][stroke-width="2.8"], text.num').forEach(e => e.remove()); /* Tempotafeln weg */
  for (let x = 0; x <= len + .1; x += 30) { const t = E.topE(L, Math.min(len, x)), b = E.botE(L, Math.min(len, x));
    P.el("line", { x1: x, y1: t - .8, x2: x, y2: t - 4.2, stroke: "#222", "stroke-width": .45 }, g); P.el("line", { x1: x, y1: b + .8, x2: x, y2: b + 4.2, stroke: "#222", "stroke-width": .45 }, g); }
  const tx = P.el("text", { x: 6, y: mt - 2.2, "font-size": 3.1, fill: "#333", "font-family": "Patrick Hand, sans-serif" }, g); tx.textContent = v.name;
  return { s, w: h };
}
export function varianten(K) {
  setDoc("6 · Strassenvarianten 1:1 · für Eine Strasse");
  const list = (K.varianten || []).map((v, k) => strip(v, k));
  /* möglichst wenige Seiten: breiteste zuerst, jede in die erste Seite, wo sie noch Platz hat */
  const bins = []; list.map((o, k) => ({ ...o, k })).sort((a, b) => b.w - a.w).forEach(o => { let bn = bins.find(x => x.used + o.w <= W0); if (!bn) { bn = { used: 0, items: [] }; bins.push(bn); } bn.items.push(o); bn.used += o.w + 2; });
  bins.forEach(bn => { const pg = page("", "", { cards: true }), c = add(pg, `<div class="vrow"></div>`); bn.items.sort((a, b) => a.k - b.k).forEach(o => c.appendChild(o.s)); });
}
