/* 3D-Stücke auf Vorrat: Gleiche Stücke werden nur einmal gebaut, in kleinen Schritten zwischen den Bildern, und danach nur noch auf ihre Höhe gelegt.
   Vorher hielt ein einziges Stück mit vielen Häusern das Bild kurz an. Das Vereinfachen für die Ferne (sparen.js) rechnet ein zweiter Prozess. */
import * as T from "three";
import ORDNE from "virtual:ordne";
import { dinge, ecken, teilBild } from "../../../src/landschaft/zeichnen.js";
const LEER = new T.BufferAttribute(new Uint16Array(0), 1), M = 0.085, STUFE = 200, TEIL = 4;
const schluessel = t => t.e.join("") + (t.x || "") + "." + t.s + (t.leer || "");
export function vorrat(W) {
  const L = new Map(), handy = matchMedia("(pointer:coarse)").matches; let job = null, uhr = 0, frist = 0, rest = false, arbeiter = null, nr = 0; const wartet = new Map(), Z = { gebaut: 0, schritt: 0, gelegt: 0 };
  try { const u = URL.createObjectURL(new Blob([ORDNE], { type: "text/javascript" })); arbeiter = new Worker(u); arbeiter.onerror = () => { arbeiter = null; }; arbeiter.onmessage = e => { const { nr, J, sp } = e.data, v = wartet.get(nr); wartet.delete(nr); if (!v || !J) return; v.index = new T.BufferAttribute(J, 1); v.sp = sp; for (const g of v.lebt) { g.setIndex(v.index); g.userData.sp = sp; } }; } catch (e) { arbeiter = null; }
  /* Jedes Ding wird um eine eigene Stufe angehoben gebaut. So weiss man nachher bei jedem Punkt, zu welchem Ding er gehört */
  function* baue(g3, n, t, e) {
    const AV = g3.AV, b = new AV.Bau(1), E = ecken(n); b.grob = 0.05;
    E.forEach((a, i) => { const c = E[(i + 1) % n]; b.viereck("matt", "#efe4cc", [a[0] * M, -1.05, a[1] * M], [c[0] * M, -1.05, c[1] * M], [c[0] * M, -0.01, c[1] * M], [a[0] * M, -0.01, a[1] * M]); });
    for (const d of dinge(t)) {
      if (d.aus) continue; if (d.o === "baum" || d.o === "tanne") { e.baeume.push(d); continue; }
      if (d.auto) { if (d.auto === 1) { const f = AV.auto({ farbe: d.f }); AV.giesse(f.g); f.g.scale.setScalar((d.w * M) / f.laenge); e.autos.push([d, f.g]); yield; } continue; }
      e.D.push(d); b.bei(d.x * M, STUFE * e.D.length, d.y * M, 0, -d.a, 0, 1, () => g3.ding(b, d)); yield;
    }
    AV.rauch.length = 0; const g = b.fertig(); yield;
    for (const m of g.children) {
      const P = m.geometry.attributes.position.array, y = new Float32Array(P.length / 3), an = new Uint16Array(y.length); if (Math.abs(m.position.y) > STUFE / 2) { const j = Math.floor((m.position.y + 50) / STUFE); an.fill(j); m.position.y -= j * STUFE; y.forEach((_, i) => (y[i] = P[3 * i + 1])); } else for (let i = 0; i < y.length; i++) { const j = Math.floor((P[3 * i + 1] + 50) / STUFE); an[i] = j; y[i] = P[3 * i + 1] - j * STUFE; }
      const v = { m, y, an, sp: undefined, index: m.geometry.index, lebt: new Set() }; e.V.push(v); const I = v.index && v.index.array, N = m.geometry.attributes.normal;
      if (arbeiter && I && N && I.length >= 360 && !m.geometry.groups.length) { v.sp = null; const Q = P.slice(); for (let i = 0; i < y.length; i++) Q[3 * i + 1] = y[i] + an[i] * 60; wartet.set(++nr, v); arbeiter.postMessage({ nr, P: Q, N: N.array, I, w3: N.itemSize }, [Q.buffer]); } yield;
    }
    const tx = new T.CanvasTexture(teilBild(t, AV.QU.q > 1 ? 640 : 384, true)); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = W.aniso; e.boden = AV.farbstift({ map: tx, vertexColors: false }, 9, { tusche: 0 }); e.fertig = true; Z.gebaut++;
  }
  const farben = f => { const alt = T.ColorManagement.enabled; T.ColorManagement.enabled = true; try { return f(); } finally { T.ColorManagement.enabled = alt; } };
  const neu = (g3, n, t) => { const e = { D: [], V: [], autos: [], baeume: [], boden: null, fertig: false, zahl: 0, zeit: 0, n }; e.lauf = baue(g3, n, t, e); return e; };
  const schritt = e => { const a = performance.now(), q = farben(() => e.lauf.next()); Z.schritt = Math.max(Z.schritt, performance.now() - a); return q.done; };
  function raeume() { const max = handy ? 90 : 160; if (L.size <= max) return; for (const [k, e] of [...L].filter(q => q[1].fertig && !q[1].zahl).sort((a, b) => a[1].zeit - b[1].zeit)) { for (const v of e.V) v.m.geometry.dispose(); for (const a of e.autos) a[1].traverse(o => o.geometry && o.geometry.dispose()); e.boden.map.dispose(); e.boden.dispose(); L.delete(k); if (L.size <= max * 0.85) return; } }
  /* der Boden als Fächer mit wenigen Punkten, jeder nur einmal gerechnet */
  function boden(n, m) {
    const E = ecken(n), H = W.hoch, h = (x, z) => (H ? H.lokal(x, z) : 0), K = TEIL * 2, p = [], uv = [], N = [], I = [];
    for (let i = 0; i < n; i++) { const a = E[i], c = E[(i + 1) % n], o = p.length / 3; for (let r = 0; r <= TEIL; r++) for (let j = 0; j <= K; j++) { const u = r / TEIL, s = j / K, x = u * (c[0] + (a[0] - c[0]) * s), z = u * (c[1] + (a[1] - c[1]) * s), y = h(x, z), gx = (h(x + 3, z) - y) / (3 * M), gz = (h(x, z + 3) - y) / (3 * M), l = Math.hypot(gx, gz, 1); p.push(x * M, y, z * M); uv.push(0.5 + x / 180, 0.5 - z / 180); N.push(-gx / l, 1 / l, -gz / l); }
      for (let r = 0; r < TEIL; r++) for (let j = 0; j < K; j++) { const A = o + r * (K + 1) + j, B = A + K + 1; I.push(A, B, B + 1); if (r) I.push(A, B + 1, A + 1); } }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(I); return new T.Mesh(g, m);
  }
  const api = {
    Z, get offen() { return !!job || rest; }, bereit: t => !!L.get(schluessel(t))?.fertig,
    /* darf dieses Stück in diesem Bild noch dazu? */
    darf(t) { if (!api.bereit(t)) return false; if (performance.now() > frist) { rest = true; return false; } return true; },
    /* einmal pro Bild: bis ms am Vorrat bauen, das nächste fehlende zuerst. wunsch: Liste von [n, t] */
    arbeite(g3, wunsch, ms) { const ab = performance.now(); rest = false; for (const [n, t] of wunsch) { const k = schluessel(t); let e = L.get(k); if (e && e.fertig) continue; if (!e) L.set(k, (e = neu(g3, n, t))); job = e; while (!schritt(e)) if (performance.now() - ab > ms) { frist = performance.now() + ms / 2; return; } job = null; raeume(); if (performance.now() - ab > ms) break; } job = null; frist = performance.now() + ms; },
    /* fertiges Stück für einen Platz; q0 ist in hoch3d.js schon gesetzt */
    teil(g3, n, t, tief) {
      const k = schluessel(t); let e = L.get(k); if (!e) L.set(k, (e = neu(g3, n, t))); while (!e.fertig) schritt(e); const H = W.hoch, g = new T.Group(), h = [0], fl = [1]; e.zahl++; e.zeit = ++uhr; Z.gelegt++;
      e.D.forEach(d => { h.push(H ? H.fuss(d) : 0); fl.push(tief.includes(d) ? 0.1 : 1); }); const eigene = [];
      for (const v of e.V) {
        const a = v.m.geometry.attributes, P = a.position.array.slice(), q = new T.BufferGeometry(); for (let i = 0; i < v.y.length; i++) { const j = v.an[i]; P[3 * i + 1] = j ? v.y[i] * fl[j] + h[j] : v.y[i] + (H ? H.lokal(P[3 * i] / M, P[3 * i + 2] / M) : 0); }
        for (const x in a) q.setAttribute(x, x === "position" ? new T.BufferAttribute(P, 3) : a[x]); q.setIndex(v.index); if (v.sp !== undefined) q.userData.sp = v.sp; const m = new T.Mesh(q, v.m.material); m.position.copy(v.m.position); m.castShadow = v.m.castShadow; m.receiveShadow = v.m.receiveShadow; m.renderOrder = v.m.renderOrder; v.lebt.add(q); eigene.push([v, q]); g.add(m);
      }
      for (const [d, f] of e.autos) { const c = f.clone(true); c.position.set(d.x * M, H ? H.lokal(d.x, d.y) : 0, d.y * M); c.rotation.y = -d.a; g.add(c); }
      const B = boden(n, e.boden); g.add(B); g3.ebene(g, 1); g.userData.baeume = e.baeume;
      /* Geteiltes bleibt im Speicher, nur die eigenen Punkte gehen weg */
      g.userData.weg = () => { for (const [v, q] of eigene) { v.lebt.delete(q); q.index = LEER; for (const x of Object.keys(q.attributes)) if (x !== "position") delete q.attributes[x]; q.dispose(); } B.geometry.dispose(); e.zahl--; e.zeit = ++uhr; };
      return g;
    }
  };
  return api;
}
