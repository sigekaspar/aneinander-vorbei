/* Wegweiser auf dem Bildschirm: am Bildrand, wo Strassen, Gleise und Schiffswege weitergehen, an den Abbiegeknöpfen und als Tafel im Cockpit.
   Was angeschrieben wird, bestimmt wegweiser.js. */
import * as F from "../../../src/landschaft/fahrt.js";
import { mitte, DIRS } from "../../../src/landschaft/regeln.js";
const STIL = `.tafel{position:absolute;left:0;top:0;display:flex;align-items:center;gap:5px;font:17px/1.15 var(--hand);white-space:nowrap;border-radius:6px;padding:2px 8px;border:1.5px solid #fff;box-shadow:0 0 0 1.5px var(--ink);background:#4c74a3;color:#fff;pointer-events:none}
.tafel i,#tafel i{font:16px/1 var(--body);display:inline-block}.tafel.auto{background:#4f8263}.tafel.neben{background:#fff;color:var(--ink)}.tafel.bahn{background:#5b5b63}.tafel.schiff{background:#dcebf5;color:var(--ink)}
.tafel.steil{background:#fff1b8;color:var(--ink);font-size:16px}#hoehe{position:absolute;left:88px;top:13px;font:16px/1.2 var(--hand);background:rgba(255,255,255,.85);border-radius:6px;padding:0 6px;pointer-events:none}
#tafel{position:absolute;right:8px;top:8px;background:#4c74a3;color:#fff;border:1.5px solid #fff;box-shadow:0 0 0 1.5px var(--ink);border-radius:8px;padding:4px 10px;font:19px/1.3 var(--hand);pointer-events:none;max-width:62%}#tafel div{display:flex;gap:8px;align-items:center}#tafel .an{text-decoration:underline;text-underline-offset:3px}
#steuer .ab{gap:7px}#steuer .ab small{font:15px/1.05 var(--hand);color:#555}`;
/* weg(): { r, g } Region und Wegweiser, liegt(k): ist das Stück da?, im Cockpit: sitz(), wer() gewähltes Fahrzeug */
export function tafeln(t, weg, liegt, wer, hoehe) {
  const W = t.W, P = document.createElement("div"), B = document.createElement("div"), E = new Map(), st = document.createElement("style"); st.textContent = STIL; t.$("#app").before(st); P.style.cssText = "position:absolute;inset:0;pointer-events:none;overflow:hidden"; B.id = "tafel"; B.hidden = true; t.$("#schilder").after(P, B);
  const ST = [], HO = document.createElement("div"); HO.id = "hoehe"; t.$("#uhr").after(HO);
  const breite = new Map(), mass = document.createElement("canvas").getContext("2d"), lang = s => { if (!breite.has(s)) { mass.font = "17px " + getComputedStyle(P).getPropertyValue("--hand"); breite.set(s, mass.measureText(s).width + 42); } return breite.get(s); };
  /* Alle Stellen, wo ein Weg das Bild verlässt: Schnitt der Strecke Mitte–Mitte mit dem Rahmen */
  function stellen() {
    const { r, g } = weg(), n = r.n, L = [], x0 = 10, x1 = W.w - 10, y0 = 52, y1 = W.h - 66, weit = W.drei ? Math.min(1000, W.d * 0.5) : 1e9, h = W.drei ? weit : W.d * Math.tan((14 * Math.PI) / 180) + 160, b = W.drei ? weit : (h * W.w) / Math.max(1, W.h) + 160, RH = n === 6 ? 129.9 : 150;
    const drin = (x, y, a, c) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && Math.hypot(a - W.x, c - W.z) < weit;
    for (let z = Math.floor((W.z - h) / RH); z <= (W.z + h) / RH; z++) { const s = n === 6 ? z / 2 : 0; for (let q = Math.floor((W.x - b) / 150 - s); q <= (W.x + b) / 150 - s; q++) {
      const i = r.ix(q, z); if (!r.N.drin(i) || !liegt(q + "," + z)) continue; let A = null;
      for (let d = 0; d < n; d++) {
        const art = g.artVon(i, d); if (!art) continue; if (!A) { const [a, c] = mitte(n, q, z); A = [a, c, ...W.schirm(a, 0, c)]; if (!drin(A[2], A[3], A[0], A[1])) break; }
        const D = DIRS[n][r.zu(d)], [a, c] = mitte(n, q + D[0], z + D[1]), [x, y] = W.schirm(a, 0, c); if (drin(x, y, a, c) && liegt(q + D[0] + "," + (z + D[1]))) continue;
        let u = 1; const X = x - A[2], Y = y - A[3]; if (X > 0) u = Math.min(u, (x1 - A[2]) / X); if (X < 0) u = Math.min(u, (x0 - A[2]) / X); if (Y > 0) u = Math.min(u, (y1 - A[3]) / Y); if (Y < 0) u = Math.min(u, (y0 - A[3]) / Y);
        const k = art === "S" ? g.klasse(i, d) : art === "G" ? 2.5 : 3.5; if (k > 6 || (art === "F" && (q + 2 * z) % 3)) continue; L.push({ k, art, i, d, x: A[2] + X * u, y: A[3] + Y * u, w: (Math.atan2(Y, X) * 180) / Math.PI + 90 });
      }
    } }
    return L.sort((a, b) => a.k - b.k);
  }
  function rand() {
    const da = new Set(), L = []; if (!W.sitz && W.d < 5200 && t.$('[data-modus="fahren"]')) {
      const g = weg().g, viel = W.w < 600 ? 6 : 9; const Q = [...t.$("#marken").querySelectorAll(".ziel,.pfeil")].map(e => { const m = /translate\(([-\d.]+)px, ?([-\d.]+)px/.exec(e.style.transform); return m && [+m[1], +m[2], e.textContent ? lang(e.textContent) / 2 : 18, ""]; }).filter(Boolean);
      for (const s of stellen()) {
        if (L.length >= viel) break; if (s.k > 4 && L.length > 3) break; const name = g.nach(s.i, s.d, s.art); if (!name) continue;
        const x = (s.art === "G" ? "Bahn " : s.art === "F" ? "Schiff " : "") + name, b = lang(x) / 2, X = Math.max(b + 4, Math.min(W.w - b - 4, s.x)), nah = q => Math.abs(q[0] - X) < q[2] + b + 4 && Math.abs(q[1] - Y) < 30; let Y = s.y; for (const q of Q) if (nah(q)) Y = q[1] + (Y > W.h / 2 ? -36 : 36); if (L.some(q => nah(q) || (q[3] === x && (s.art === "F" || Math.hypot(q[0] - X, q[1] - Y) < 160)))) continue;
        L.push([X, Y, b, x]); let j = 0, key; do key = x + "|" + j++; while (da.has(key)); da.add(key); let e = E.get(key); if (!e) { e = document.createElement("div"); e.append(document.createElement("i"), x); e.firstChild.textContent = "↑"; P.append(e); E.set(key, e); }
        e.className = "tafel" + (s.art === "G" ? " bahn" : s.art === "F" ? " schiff" : s.k === 1 ? " auto" : s.k > 3 ? " neben" : ""); e.firstChild.style.transform = `rotate(${Math.round(s.w)}deg)`; e.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-50%)`;
      }
    }
    for (const [k, e] of E) if (!da.has(k)) { e.remove(); E.delete(k); }
  }
  /* Steile Strecken: Pfeil hinauf und Steigung, höchstens zwei Schilder */
  function steil() {
    const L = [], h = hoehe(); if (h && !W.sitz && W.d < 3300) {
      const { r, g } = weg(), n = r.n, K = [], b = W.d * 0.22, a = (b * W.w) / Math.max(1, W.h), RH = n === 6 ? 129.9 : 150;
      for (let z = Math.ceil((W.z - b) / RH); z <= (W.z + b) / RH; z++) { const s = n === 6 ? z / 2 : 0; for (let q = Math.ceil((W.x - a) / 150 - s); q <= (W.x + a) / 150 - s; q++) {
        const i = r.ix(q, z); if (!r.N.drin(i) || !liegt(q + "," + z)) continue; const D = []; for (let d = 0; d < n; d++) if (g.artVon(i, d) === "S" && g.klasse(i, d) < 7) D.push(d); if (D.length !== 2) continue; const u = h.steigung(i, D[0]), v = h.steigung(i, D[1]), p = Math.abs(u - v) / 2; if (p >= 9 && u * v < 0) K.push([p, q, z, u > v ? D[0] : D[1]]);
      } }
      for (const [p, q, z, d] of K.sort((x, y) => y[0] - x[0])) { if (L.length > 1) break; const [x, y] = mitte(n, q, z), [X, Y] = W.schirm(x, 0, y), e = DIRS[n][r.zu(d)], [x1, y1] = mitte(n, q + e[0], z + e[1]), [X1, Y1] = W.schirm(x1, 0, y1); if (X < 40 || X > W.w - 40 || Y < 80 || Y > W.h - 90 || L.some(l => Math.hypot(l[0] - X, l[1] - Y) < 150)) continue; L.push([X, Y, Math.round(p) + " %", (Math.atan2(Y1 - Y, X1 - X) * 180) / Math.PI + 90]); }
    }
    for (let i = 0; i < 2; i++) { const e = (ST[i] ||= (() => { const e = document.createElement("div"); e.className = "tafel steil"; e.append(document.createElement("i"), ""); e.firstChild.textContent = "↑"; P.append(e); return e; })()), l = L[i]; e.hidden = !l; e.style.display = l ? "" : "none"; if (!l) continue; e.lastChild.data = l[2]; e.firstChild.style.transform = `rotate(${Math.round(l[3])}deg)`; e.style.transform = `translate(${l[0].toFixed(1)}px,${l[1].toFixed(1)}px) translate(16px,-50%)`; }
    const o = h && h.bei(W.x, W.z), x = o ? Math.round(o) + " m ü. M." : ""; if (HO.textContent !== x) HO.textContent = x; HO.hidden = !x;
  }
  /* Ort hinter dem Stück k in Richtung b (Richtung im Spiel) */
  function wohin(k, b) { const { r, g } = weg(), i = r.ix(...k.split(",").map(Number)), d = g.netz(b); if (!r.N.drin(i) || d < 0) return ""; const art = g.artVon(i, d); return art ? g.nach(i, d, art) : null; }
  let stand = "";
  function tafel() {
    const f = W.sitz && wer(); if (!f || f.v.an !== null || !f.v.weg) { B.hidden = true; stand = ""; return; }
    const { S, v } = f, n = S.n, A = F.abzweigung(S, v), k = F.koerper(S, v)[0].seg[0], g = v.weg.find(q => q.k === k) || v.weg[0], neu = v.nr + k + (A ? A.k + A.jetzt : ""); if (neu === stand) return;
    const dreh = (a, b) => { let x = (b - a - n / 2 + 2 * n) % n; if (x > n / 2) x -= n; return x; }, L = A ? A.wahl.filter(b => b !== A.a).sort((a, b) => dreh(A.a, a) - dreh(A.a, b)).map(b => [dreh(A.a, b), wohin(A.k, b), b === A.jetzt]) : [[0, wohin(g.k, g.b), false]];
    if (L.every(q => q[1] !== undefined)) stand = neu;
    B.replaceChildren(...L.filter(q => q[1]).map(([w, name, an]) => { const e = document.createElement("div"), i = document.createElement("i"), s = document.createElement("span"); i.textContent = "↑"; i.style.transform = `rotate(${(w * 360) / n}deg)`; s.textContent = name; if (an) s.className = "an"; e.append(i, s); return e; })); B.hidden = !B.childNodes.length;
  }
  /* Abbiegeknöpfe: der Name kommt nach, sobald er gefunden ist */
  globalThis.__wohin = (k, b) => { const e = document.createElement("small"); e.dataset.wohin = k + "|" + b; fuell(e); return e; };
  const fuell = e => { const [k, b] = e.dataset.wohin.split("|"), o = weg() && wohin(k, +b); if (o === undefined) return; delete e.dataset.wohin; if (o) e.textContent = o; else e.remove(); };
  const male = W.male; W.male = function (...a) { male.apply(this, a); if (!weg()) return; rand(); steil(); tafel(); for (const e of t.$("#steuer").querySelectorAll("[data-wohin]")) fuell(e); if (weg().g.arbeite(3)) this.neu(); };
  return { neu() { stand = ""; W.neu(); }, get liste() { return [...E.keys()]; } };
}
