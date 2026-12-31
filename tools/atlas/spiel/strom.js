/* Grosse Karten im Spiel: Es liegen nur die Stücke in der Szene, die man gerade sieht. Gleiche Stücke teilen sich Bild und Form.
   Ersetzt an einer Welt (src/landschaft/welt3d.js) setze, nimm und leeren; alles andere bleibt das Spiel. */
import * as T from "three";
import { teilBild, ecken } from "../../../src/landschaft/zeichnen.js";
import { mitte, feldBei } from "../../../src/landschaft/regeln.js";
const BILDER = 170; /* so viele Bilder bleiben im Speicher, grobe zählen ein Achtel */
export function strom(W) {
  const soll = new Map(), bilder = new Map(), handy = matchMedia("(pointer:coarse)").matches, geo = {}; let n = 4, uhr = 0, stufe = 0;
  const flaeche = n => (geo[n] ||= (() => { const E = ecken(n), p = [], uv = []; for (let i = 0; i < n; i++) for (const z of [[0, 0], E[(i + 1) % n], E[i]]) { p.push(z[0], 0, z[1]); uv.push(0.5 + z[0] / 180, 0.5 - z[1] / 180); } const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); return g; })());
  const stoff = (t, px) => {
    const k = px + t.e.join("") + (t.x || "") + t.s + (t.leer || ""); let b = bilder.get(k);
    if (!b) { const tx = new T.CanvasTexture(teilBild(t, px)); tx.anisotropy = W.aniso; b = { m: new T.MeshBasicMaterial({ map: tx, side: T.DoubleSide }), tx, da: 0, zeit: 0, px }; bilder.set(k, b); }
    return b;
  };
  const raeume = () => { let s = 0; for (const b of bilder.values()) s += b.px > 200 ? 1 : 0.125; if (s <= BILDER) return; for (const [k, b] of [...bilder].filter(q => !q[1].da).sort((a, b) => a[1].zeit - b[1].zeit)) { b.tx.dispose(); b.m.dispose(); bilder.delete(k); s -= b.px > 200 ? 1 : 0.125; if (s <= BILDER * 0.8) return; } };
  const weg = k => { const g = W.teile.get(k); if (!g) return; W.s.remove(g); g.userData.bild.da--; g.userData.bild.zeit = ++uhr; W.teile.delete(k); };
  const hin = (k, p) => { const b = stoff(p.t, stufe ? 128 : 384), m = new T.Mesh(flaeche(n), b.m), g = new T.Group(), [x, z] = mitte(n, p.q, p.r); b.da++; g.add(m); g.userData = { n, t: p.t, bild: b, stufe }; g.position.set(x, 0, z); g.rotation.y = (-p.rot * 2 * Math.PI) / n; W.s.add(g); W.teile.set(k, g); };
  /* Welche Stücke braucht es? Von oben das ganze Bild, in 3D die Umgebung */
  function sichtbar() {
    const h = W.d * Math.tan((14 * Math.PI) / 180) + 110, b = h * (W.w / Math.max(1, W.h)), L = [], schraeg = W.drei || W.kipp > 0.02;
    /* in 3D: rund um den Punkt etwas vor der Mitte */
    const weit = schraeg ? (W.fliegt ? 640 /* dahinter zeigt fernsicht.js eine einfache Landschaft */ : W.sitz ? (handy ? 1050 : 1400) : Math.min(handy ? 900 : 1300, Math.max(700, W.d * 0.7))) : 0, vor = W.sitz ? 0.72 : W.fliegt ? 0.9 : W.kipp > 1.05 ? 0.15 : 0.35, X = W.x - (schraeg ? Math.sin(W.yaw) * weit * vor : 0), Z = W.z - (schraeg ? Math.cos(W.yaw) * weit * vor : 0), u = schraeg ? weit : b, v = schraeg ? weit : h, RH = n === 6 ? 129.9 : 150;
    const r0 = Math.floor((Z - v) / RH), r1 = Math.ceil((Z + v) / RH);
    for (let r = r0; r <= r1; r++) { const s = n === 6 ? r / 2 : 0; for (let q = Math.floor((X - u) / 150 - s); q <= Math.ceil((X + u) / 150 - s); q++) { const k = q + "," + r, p = soll.get(k); if (!p) continue; const [x, z] = mitte(n, q, r), d = Math.hypot(x - X, z - Z); if (schraeg && d > weit) continue; L.push([d, k, p]); } }
    return L.sort((a, b) => a[0] - b[0]);
  }
  let offen = 0, lage = "";
  function fuelle(zeit) {
    const st = !W.drei && W.kipp < 0.02 && W.d > 3300 ? 1 : 0; if (st !== stufe) { stufe = st; lage = ""; }
    const jetzt = [Math.round(W.x / 40), Math.round(W.z / 40), Math.round(W.d / 60), Math.round(W.yaw * 8), W.drei, W.sitz, W.kipp > 0.02, W.w, W.h, stufe, soll.size].join(); if (jetzt === lage && !offen) return false;
    lage = jetzt; const L = sichtbar(), nah = new Set(L.map(q => q[1])), ab = performance.now(); let neu = false, dazu = 0; const viel = W.drei && W.teile.size > 20 ? 2 : 1e9; /* 3D-Stücke sind teuer: höchstens zwei pro Bild */ offen = 0;
    for (const k of [...W.teile.keys()]) if (!nah.has(k)) { weg(k); neu = true; }
    for (const [, k, p] of L) { const g = W.teile.get(k); if (g && g.userData.t === p.t && g.userData.stufe === stufe) continue; if (performance.now() - ab > zeit || dazu >= viel) { offen++; continue; } dazu++; if (g) weg(k); hin(k, p); neu = true; }
    raeume(); return neu;
  }
  W.leeren();
  W.setze = (N, p) => { n = N; const k = p.q + "," + p.r; if (soll.has(k)) return; soll.set(k, p); lage = ""; };
  W.nimm = k => { soll.delete(k); weg(k); lage = ""; };
  W.leeren = function () { soll.clear(); for (const k of [...W.teile.keys()]) weg(k); lage = ""; this.waehle(6); this.zeigePlaetze(6, []); };
  const male = W.male;
  W.male = function (t, anders = true) { const drei = W.kipp > 0.02; if (fuelle(drei ? 14 : W.anim.size ? 10 : 22)) anders = true; male.call(this, t, anders); if (offen) this.neu(); };
  return { get offen() { return offen; }, soll, bilder, fertig: () => { while (fuelle(1e9)); W.neu(); }, feldBei };
}
