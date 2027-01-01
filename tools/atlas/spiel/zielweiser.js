/* Zum Ziel finden und frei herumschauen: ein Schild, das immer zum nächsten Halt oder zum Ziel zeigt, und Stücke, die beim Verschieben der Karte nachwachsen */
import { mitte } from "../../../src/landschaft/regeln.js";
const STIL = `#zielschild{position:absolute;left:0;top:0;display:flex;align-items:center;gap:7px;min-height:36px;max-width:82%;padding:3px 11px;font:17px/1.15 var(--hand);text-align:left;color:var(--ink);background:#fff;border:2px dashed #e2604f;border-radius:10px;cursor:pointer;z-index:3}
#zielschild i{font:19px/1 var(--body);display:inline-block;flex:none}#zielschild[hidden]{display:none}#steuer .ab .rat{font:15px/1.05 var(--hand);background:#ffd23a;border-radius:6px;padding:2px 6px}`;
const WAS = { h: "Abholen", b: "Abgeben", e: "Einsatz" };
/* plan(): laufende Fahrt oder null, r(): Region, spielt(): Modus Spielen ohne laufende Minute, fest(k): Stück darf nicht weg */
export function zielweiser(t, kam, plan, r, V, spielt) {
  const W = t.W, B = document.createElement("button"), I = document.createElement("i"), T = document.createElement("span"), st = document.createElement("style"); st.textContent = STIL; t.$("#app").before(st); B.id = "zielschild"; B.hidden = true; I.textContent = "↑"; B.append(I, T); t.$("#schilder").after(B);
  const ort = k => mitte(r().n, ...k.split(",").map(Number));
  /* nächster Halt, sonst das Ziel */
  const naechstes = () => { const p = plan(); if (!p || !t.fahrt.Z) return null; const v = t.fahrt.Z.fz.find(q => q.nr === p.nr); if (!v || v.an !== null) return null; const h = p.H && p.H[0], k = h ? p.P[h.p] : p.P.at(-1), name = h ? h.name : p.name; return { k, text: `${h ? WAS[h.was] || "Halt" : "Ziel"}: ${name}` }; };
  function zeig() {
    const z = !W.sitz && spielt() && naechstes(); B.hidden = !z; if (!z) return;
    const [x, y] = ort(z.k), dx = x - W.x, dy = y - W.z, l = Math.hypot(dx, dy), nah = Math.min(1, (W.d * 0.12) / (l || 1)), [mx, my] = W.schirm(W.x, 0, W.z), [nx, ny] = W.schirm(W.x + dx * nah, 0, W.z + dy * nah), o = kam.ort(), m = Math.round(((o ? Math.hypot(x - o.m.position.x, y - o.m.position.z) : l) / 6) / 50) * 50;
    const s = `${z.text}, ${m < 1000 ? m + " m" : (m / 1000).toFixed(1).replace(".", ",") + " km"}`; if (T.textContent !== s) T.textContent = s;
    const b = B.offsetWidth / 2 + 6, h = B.offsetHeight / 2, u0 = 54 + h, u1 = W.h - 64 - h, [zx, zy] = l < W.d * 0.6 ? W.schirm(x, 0, y) : [1e9, 1e9], drin = zx > 20 && zx < W.w - 20 && zy > u0 && zy < u1;
    let X, Y, grad; if (drin) { X = zx; Y = zy - 34 > u0 ? zy - 34 : zy + 34; grad = zy - 34 > u0 ? 180 : 0; } else { const a = nx - mx, c = ny - my, f = Math.min(Math.abs(a) > 0.01 ? (W.w / 2 - 14) / Math.abs(a) : 1e9, Math.abs(c) > 0.01 ? (u1 - u0) / 2 / Math.abs(c) : 1e9); X = W.w / 2 + a * f; Y = (u0 + u1) / 2 + c * f; grad = (Math.atan2(c, a) * 180) / Math.PI + 90; }
    X = Math.max(b, Math.min(W.w - b, X)); I.style.transform = `rotate(${Math.round(grad)}deg)`; B.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-50%)`;
  }
  /* Antippen: hinschauen, nochmals antippen: zurück zum Fahrzeug */
  B.onclick = () => { const z = naechstes(); if (!z) return; const [x, y] = ort(z.k), o = kam.ort(); if (Math.hypot(x - W.x, y - W.z) < 300 && o) { kam.folgen = true; return; } kam.folgen = false; W.anim.clear(); W.x = x; W.z = y; W.neu(); };
  /* Rings um die Bildmitte nachlegen, innen zuerst, immer nur ein Ring pro Mal. So bleibt die Karte beim Schieben ohne Rand */
  function schau() {
    const S = t.fahrt.S, Z = t.fahrt.Z; if (!S || !Z || W.sitz || !spielt() || t.$("#fahr").inert) return; const R = r(); if (!R || R.n !== S.n) return;
    const z = Math.round(W.z / (S.n === 6 ? 129.904 : 150)), q = Math.round(W.x / 150 - (S.n === 6 ? z / 2 : 0)), h = W.d * Math.tan((14 * Math.PI) / 180), weit = Math.min(W.drei ? 11 : 20, Math.ceil(Math.max(h, (h * W.w) / Math.max(1, W.h)) / (S.n === 6 ? 130 : 150)) + 2);
    for (let w = 1; w <= weit; w++) if (R.umkreisFehlt(S.teile, q, z, w, V())) {
      for (const p of R.umkreis(S.teile, q, z, w, V())) W.setze(S.n, p); let weg = false; const K = Object.keys(S.teile);
      if (K.length > 5000) { const da = Z.fz.filter(v => v.an === null && !v.grau).map(v => v.weg[0].k.split(",").map(Number)), fern = k => { const [a, b] = k.split(",").map(Number), d = (c, e) => Math.max(Math.abs(a - c), Math.abs(b - e), Math.abs(a - c + b - e)); return d(q, z) > 45 && da.every(([c, e]) => d(c, e) > 30); }, unter = new Set(Z.fz.flatMap(v => v.weg.map(g => g.k))); for (const k of K) if (!S.fest?.has(k) && !unter.has(k) && fern(k)) { delete S.teile[k]; W.nimm(k); weg = true; } }
      t.fahrt.neuNetz(weg); W.neu(); return;
    }
  }
  setInterval(schau, 70); const male = W.male; W.male = function (...a) { male.apply(this, a); if (r()) zeig(); };
  return { schau, naechstes };
}
