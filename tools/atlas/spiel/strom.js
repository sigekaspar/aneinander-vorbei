/* Grosse Karten im Spiel: Es liegen nur die Stücke in der Szene, die man gerade sieht. Gleiche Stücke teilen sich Bild und Form.
   Ersetzt an einer Welt (src/landschaft/welt3d.js) setze, nimm und leeren; alles andere bleibt das Spiel. */
import * as T from "three";
import { teilBild, ecken } from "../../../src/landschaft/zeichnen.js";
import { vorrat } from "./vorrat.js";
import { mitte, feldBei } from "../../../src/landschaft/regeln.js";
const BILDER = 170; /* so viele Bilder bleiben im Speicher, grobe zählen ein Achtel */
export function strom(W) {
  const soll = new Map(), bilder = new Map(), handy = matchMedia("(pointer:coarse)").matches, geo = {}; let n = 4, uhr = 0, stufe = 0;
  const flaeche = n => (geo[n] ||= (() => { const E = ecken(n), p = [], uv = []; for (let i = 0; i < n; i++) for (const z of [[0, 0], E[(i + 1) % n], E[i]]) { p.push(z[0], 0, z[1]); uv.push(0.5 + z[0] / 180, 0.5 - z[1] / 180); } const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); return g; })());
  const stoff = (t, px) => {
    const k = px + t.e.join("") + (t.x || "") + t.s + (t.leer || "") + "v" + (t.v || "") + "b" + (t.b || "") + (t.w || "") + "g" + (t.g || ""); let b = bilder.get(k);
    if (!b) { const tx = new T.CanvasTexture(teilBild(t, px)); tx.anisotropy = W.aniso; b = { m: new T.MeshBasicMaterial({ map: tx, side: T.DoubleSide }), tx, da: 0, zeit: 0, px }; bilder.set(k, b); }
    return b;
  };
  const raeume = () => { let s = 0; for (const b of bilder.values()) s += b.px > 200 ? 1 : 0.125; if (s <= BILDER) return; for (const [k, b] of [...bilder].filter(q => !q[1].da).sort((a, b) => a[1].zeit - b[1].zeit)) { b.tx.dispose(); b.m.dispose(); bilder.delete(k); s -= b.px > 200 ? 1 : 0.125; if (s <= BILDER * 0.8) return; } };
  const weg = k => { const g = W.teile.get(k); if (!g) return; W.s.remove(g); if (g.userData.bild) { g.userData.bild.da--; g.userData.bild.zeit = ++uhr; } W.teile.delete(k); };
  /* In 3D (Stufe 2) braucht es kein Bild von oben, nur den Platz */
  const hin = (k, p) => { const b = stufe === 2 ? null : stoff(p.t, stufe ? 128 : 384), g = new T.Group(), [x, z] = mitte(n, p.q, p.r); if (b) { b.da++; g.add(new T.Mesh(flaeche(n), b.m)); } g.userData = { n, t: p.t, bild: b, stufe }; g.position.set(x, 0, z); g.rotation.y = (-p.rot * 2 * Math.PI) / n; W.s.add(g); W.teile.set(k, g); };
  /* Welche Stücke braucht es? Von oben das ganze Bild, in 3D die Umgebung */
  function sichtbar() {
    const h = W.d * Math.tan((14 * Math.PI) / 180) + 110, b = h * (W.w / Math.max(1, W.h)), L = [], schraeg = W.drei || W.kipp > 0.02;
    /* in 3D: rund um den Punkt etwas vor der Mitte */
    const weit = schraeg ? (soll.size < 60 ? 4000 /* ein Streifen: ganz */ : W.sitz || W.fliegt ? (handy ? 640 : 900) : Math.min(handy ? 760 : 1100, Math.max(620, W.d * 0.6))) * W.guete /* dahinter zeigt fernsicht.js eine einfache Landschaft */ : 0, vor = W.sitz ? 0.72 : W.fliegt ? 0.9 : W.kipp > 1.05 ? 0.15 : 0.35, X = W.x - (schraeg ? Math.sin(W.yaw) * weit * vor : 0), Z = W.z - (schraeg ? Math.cos(W.yaw) * weit * vor : 0), u = schraeg ? weit : b, v = schraeg ? weit : h, RH = n === 6 ? 129.9 : 150;
    const r0 = Math.floor((Z - v) / RH), r1 = Math.ceil((Z + v) / RH);
    for (let r = r0; r <= r1; r++) { const s = n === 6 ? r / 2 : 0; for (let q = Math.floor((X - u) / 150 - s); q <= Math.ceil((X + u) / 150 - s); q++) { const k = q + "," + r, p = soll.get(k); if (!p) continue; const [x, z] = mitte(n, q, r), d = Math.hypot(x - X, z - Z); if (schraeg && d > weit) continue; L.push([schraeg && !W.fliegt ? Math.hypot(x - W.x, z - W.z) : d, k, p]); } } /* beim Fahrzeug zuerst */
    return L.sort((a, b) => a[0] - b[0]);
  }
  let offen = 0, lage = "";
  /* Stockt es, wird der genaue Umkreis kleiner, läuft es gut, wieder grösser */
  W.guete = 1; W.vorrat = vorrat(W); let letzte = 0, T0 = []; function takt() { const t = performance.now(), d = t - letzte; letzte = t; if (d > 500 || !W.anim.size || W.gueteFest) return; T0.push(d); if (T0.length < 40) return; const m = T0.sort((a, b) => a - b)[24]; T0 = []; if (m > 30 && W.guete > 0.45) W.guete = Math.max(0.45, W.guete - 0.15); else if (m < 19 && W.guete < 1) W.guete = Math.min(1, W.guete + 0.05); }
  function fuelle(zeit) {
    const st = W.drei || W.kipp > 0.02 ? 2 : W.d > 3300 ? 1 : 0; if (st === 2) takt(); if (st !== stufe) { stufe = st; lage = ""; }
    const jetzt = [Math.round(W.x / 40), Math.round(W.z / 40), Math.round(W.d / 60), Math.round(W.yaw * 8), W.guete, W.drei, W.sitz, W.kipp > 0.02, W.w, W.h, stufe, soll.size].join(); if (jetzt === lage && !offen) return false;
    lage = jetzt; const L = sichtbar(), nah = new Set(L.map(q => q[1])), ab = performance.now(); let neu = false; offen = 0;
    if (st === 2 && W.zeichnung()) { W.vorrat.arbeite(W.g3, L.map(q => [n, q[2].t]), W.anim.size ? (handy ? 5 : 7) : 20); if (!W.anim.size && !W.vorrat.offen && W.vorrat.warm(W.g3, [...soll.values()].map(p => p.t), 12)) { offen++; neu = true; } for (const q of L) if (!W.g3.teile.has(q[1])) { offen++; neu = true; } }
    for (const k of [...W.teile.keys()]) if (!nah.has(k)) { weg(k); neu = true; }
    for (const [, k, p] of L) { const g = W.teile.get(k); if (g && g.userData.t === p.t && (g.userData.stufe === stufe || stufe === 2)) continue; if (st !== 2 && performance.now() - ab > zeit) { offen++; continue; } if (g) weg(k); hin(k, p); neu = true; }
    raeume(); return neu;
  }
  /* Im Stehen die weiteren Stücke ringsum bauen, ohne dabei zu zeichnen. So ist beim Losfahren schon viel da */
  let baut = 0; function vorbau() { baut = 0; if (W.anim.size || stufe !== 2 || !W.g3 || offen) return; const L = [...soll.values()].map(p => { const [x, z] = mitte(n, p.q, p.r); return [Math.hypot(x - W.x, z - W.z), p.t]; }).sort((a, b) => a[0] - b[0]).slice(0, handy ? 75 : 130).map(q => [n, q[1]]); if (W.vorrat.arbeite(W.g3, L, 8)) baut = setTimeout(vorbau, 24); }
  /* Wechselt man auf dem Handy die App, wirft es oft alle Bilder aus dem Grafikspeicher. Die Stücke waren danach schwarz: alle neu zeichnen, die in der Bildmitte zuerst */
  W.r.domElement.addEventListener("webglcontextrestored", () => { for (const k of [...W.teile.keys()]) weg(k); for (const b of bilder.values()) { b.tx.dispose(); b.m.dispose(); } bilder.clear(); W.vorrat.vergiss(); lage = ""; offen = 1; W.neu(); });
  W.leeren();
  W.setze = (N, p) => { n = N; const k = p.q + "," + p.r; if (soll.has(k)) return; soll.set(k, p); lage = ""; };
  W.nimm = k => { soll.delete(k); weg(k); lage = ""; };
  W.leeren = function () { soll.clear(); for (const k of [...W.teile.keys()]) weg(k); lage = ""; this.waehle(6); this.zeigePlaetze(6, []); };
  const male = W.male;
  W.male = function (t, anders = true) { const drei = W.kipp > 0.02, ab0 = performance.now(); if (fuelle(drei ? 14 : W.anim.size ? 10 : 22)) anders = true; male.call(this, t, anders); this.rechnet = performance.now() - ab0; if (offen) this.neu(); else if (!baut && !W.anim.size && stufe === 2) baut = setTimeout(vorbau, 250); };
  return { get offen() { return offen; }, soll, bilder, fertig: () => { for (let i = 0; i < 40 && fuelle(1e9) && stufe !== 2; i++); W.neu(); } /* in 3D kommen die Stücke erst mit den Bildern */, feldBei };
}
