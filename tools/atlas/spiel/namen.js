/* Namen von Gewässern und Gipfeln im Spiel und das Schild mit dem erlaubten Tempo. Wenig auf einmal, damit es ruhig bleibt.
   EC().namen: [Name, x, y, see|fluss|bach, Grösse], EC().gipfel: [Name, x, y, Meter], alles in Metern der Karte */
import * as T from "three";
import * as F from "../../../src/landschaft/fahrt.js";
import { mitte } from "../../../src/landschaft/regeln.js";
const STIL = `.wname,.berg3{position:absolute;left:0;top:0;white-space:nowrap;pointer-events:none;font:italic 18px/1 var(--hand);color:#2c6f9c;text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 3px #fff}.berg3{font-style:normal;font-size:16px;color:#4d4238;text-align:center;background:rgba(255,255,255,.6);border-radius:6px;padding:1px 5px 0;text-shadow:none}.berg3 small{display:block;font-size:13px;color:#6b5a48}.berg3:after{content:"";position:absolute;left:50%;top:100%;width:1.5px;height:10px;background:#6b5a48}
#limit{position:absolute;left:10px;top:50px;width:38px;height:38px;box-sizing:border-box;border-radius:50%;background:#fff;border:5px solid #c8503c;font:19px/28px var(--hand);text-align:center;pointer-events:none}
#haupt{position:absolute;left:58px;top:55px;width:22px;height:22px;box-sizing:border-box;transform:rotate(45deg);background:#ffd23a;border:4px solid #fff;outline:1.5px solid #6b5a48;border-radius:3px;pointer-events:none}`;
export function namen(t, EC, reg, fern, ort) {
  const W = t.W, P = document.createElement("div"), S = document.createElement("div"), st = document.createElement("style"), E = new Map(); st.textContent = STIL; t.$("#app").before(st); P.style.cssText = "position:absolute;inset:0;pointer-events:none;overflow:hidden"; S.id = "limit"; S.hidden = true; t.$("#schilder").after(P); t.$("#uhr").after(S); const HS = document.createElement("div"); HS.id = "haupt"; HS.title = "Hauptstrasse"; HS.hidden = true; S.after(HS);
  const v = new T.Vector3(), faehrt = () => t.$('[data-modus="spielen"]').getAttribute("aria-pressed") === "true"; let sicht = [], bei = "", R1 = null, ux = 0, uz = 0;
  const lage = R => { if (R === R1) return; R1 = R; bei = ""; const i = R.N.bei(16000, 16000), [a, b] = R.xy(i), [x, z] = mitte(R.n, ...R.qr(i)); ux = x - 6 * a; uz = z - 6 * b; };
  /* Gipfel: welche man von hier sieht, nur neu rechnen, wenn man ein Stück weiter ist */
  function gipfel(cam) {
    const f = fern(); if (!f || !f.an || !f.gipfel) return []; const k = Math.round(cam.position.x / 40) + "," + Math.round(cam.position.z / 40) + "," + Math.round(cam.position.y / 25);
    if (k !== bei) { bei = k; const x = (cam.position.x / 0.085 - ux) / 6, y = (cam.position.z / 0.085 - uz) / 6; sicht = EC().gipfel.map(g => ({ g, m: Math.hypot(g[1] - x, g[2] - y) })).filter(q => q.m > 900 && q.m < 45000).map(q => ({ ...q, w: (q.g[3] - 500) / (q.m + 4000) })).sort((a, b) => b.w - a.w).slice(0, 90).map(q => ({ ...q, p: f.gipfel(q.g[1], q.g[2], cam.position) })).filter(q => q.p.frei); }
    const L = []; for (const q of sicht) { if (L.length >= (W.w < 600 ? 4 : 7)) break; v.set(q.p.x, q.p.y, q.p.z).project(cam); if (v.z > 1 || v.z < -1) continue; const X = ((v.x + 1) / 2) * W.w, Y = ((1 - v.y) / 2) * W.h - 13, b = q.g[0].length * 4 + 6; if (X < b || X > W.w - b || Y < 92 || Y > W.h * 0.62 || L.some(o => Math.abs(o.X - X) < o.b + b && Math.abs(o.Y - Y) < 40)) continue; L.push({ X, Y, b, n: q.g[0], m: q.g[3] + " m", art: "berg3", unten: 1 }); }
    return L;
  }
  function oben() {
    const L = [], drei = W.kipp > 0.02, weit = drei ? 1300 : 1e9, viel = W.w < 600 ? 3 : 6; if (W.d > 9000) return L;
    const nimm = (n, x, y, art, m) => { const a = x * 6 + ux, b = y * 6 + uz; if (Math.hypot(a - W.x, b - W.z) > weit) return; const [X, Y] = W.schirm(a, 0, b), h = n.length * 4.4 + 6; if (X < h || X > W.w - h || Y < 60 || Y > W.h - 70 || L.some(o => (o.n === n && Math.hypot(o.X - X, o.Y - Y) < 380) || (Math.abs(o.X - X) < o.b + h && Math.abs(o.Y - Y) < 26))) return; L.push({ X, Y, b: h, n, m, art }); };
    const r = (W.d * 0.8 + 400) / 6, x = (W.x - ux) / 6, y = (W.z - uz) / 6; for (const q of EC().namen) if (L.length < viel && Math.abs(q[1] - x) < r && Math.abs(q[2] - y) < r) nimm(q[0], q[1], q[2], "wname"); if (!drei) for (const q of EC().gipfel) if (L.length < viel + 2 && Math.abs(q[1] - x) < r && Math.abs(q[2] - y) < r) nimm("▲ " + q[0], q[1], q[2], "berg3", q[3] + " m");
    return L;
  }
  /* was hier höchstens erlaubt ist, nur für Fahrzeuge auf der Strasse */
  let stand = 0; function limit() {
    const o = ort(), Z = t.fahrt.Z, X = t.fahrt.S, f = o && Z && X && o.f && Z.fz.find(q => q.nr === o.nr); let l = 0, hs = false; if (f && f.an === null && F.zNetz(X, f) === "S") { const k = F.koerper(X, f)[0].seg[0]; l = (X.teile[k]?.lim || F.grundTempo(X, f.weg.find(g => g.k === k) || f.weg[0])) * 10; const g = f.weg.find(g => g.k === k), T = X.teile[k], K = b => T && T.t.e[(b - T.rot + X.n) % X.n]; hs = !!g && [g.a, g.b].some(b => b >= 0 && "hs".includes(K(b) || "-")) && ![g.a, g.b].some(b => b >= 0 && "qekn".includes(K(b) || "-")); }
    if (HS.hidden === hs) HS.hidden = !hs;
    if (l !== stand) { stand = l; S.textContent = l || ""; S.hidden = !l; }
  }
  const male = W.male; W.male = function (...a) {
    male.apply(this, a); const R = reg(); P.hidden = !R; if (!R || !EC()) { S.hidden = HS.hidden = true; stand = null; return; } const an = faehrt(); S.style.display = HS.style.display = an ? "" : "none"; let L = []; if (an) { lage(R); const drei = W.kipp > 0.5; if (!W.sitz) L = oben(); if (drei && (W.sitz ? W.sicht : W.g3)) L.push(...gipfel(W.sitz ? W.sicht : W.g3.k)); if (t.fahrt.Z) limit(); }
    const da = new Set(); for (const q of L) { let j = 0, k; do k = q.n + "|" + j++; while (da.has(k)); da.add(k); let e = E.get(k); if (!e) { e = document.createElement("div"); e.className = q.art; e.append(q.n); if (q.m) { const s = document.createElement("small"); s.textContent = q.m; e.append(s); } P.append(e); E.set(k, e); } e.style.transform = `translate(${q.X.toFixed(1)}px,${q.Y.toFixed(1)}px) translate(-50%,${q.unten ? "-100%" : "-50%"})`; } for (const [k, e] of E) if (!da.has(k)) { e.remove(); E.delete(k); }
  };
}
