/* Echte Höhen in der 3D-Welt des Spiels. gezeichnet.js fragt W.hoch (Ergänzungen in vite.config.js): Jedes Stück wird mit seinem Boden gebaut,
   Häuser stehen senkrecht darauf, Fahrzeuge neigen sich. Gerechnet wird ab einem Nullpunkt in der Nähe, der auf langen Fahrten mitwandert. */
import * as T from "three";
import { JE_METER as J } from "./hoehen.js";
const M = 0.085, WAND = 24, TEIL = 4;
/* hol(): Höhen aus hoehen.js oder null */
export function hoch3d(W, hol) {
  let nul = null, q0 = null, c = 1, s = 0, unten = 0; const y = (x, z) => hol().bei(x, z) * J - nul, welt = (x, z) => [q0.position.x + x * c + z * s, q0.position.z - x * s + z * c], hier = q => hol().bei(q.position.x, q.position.z) * J;
  const da = () => { const h = hol(); if (!h) return null; if (nul === null) nul = h.bei(W.x, W.z) * J; return api; };
  /* Flughöhe, neben der Flugstrecke der Boden */
  let hub = 0; const flug = (x, z) => { const f = hol().flug(x, z), b = y(x, z); return f === null ? b : Math.max(b, f * J - nul); };
  /* Höhe für jemanden, der mit Winkel a (Drehung der Figur) fährt, und für Leute: auf der Brücke oder darunter */
  const yv = (x, z, a) => { const b = hol().bruecke(x, z, -a); return b && b.oben ? b.h * J - nul : y(x, z); }, yp = (x, z) => { const b = hol().bruecke(x, z); return b && b.fuss && b.l < 60 ? b.h * J - nul : y(x, z); };
  const yb = (x, z) => { const m = api.wer && api.wer(); return m && Math.hypot(m.position.x - x, m.position.z - z) < 40 ? yv(x, z, m.rotation.y) : y(x, z); };
  const api = {
    y, yp,
    /* Stück, das gerade gebaut wird: alles darin zählt ab seiner Mitte */
    stueck(q) { q0 = q; c = Math.cos(q.rotation.y); s = Math.sin(q.rotation.y); q.userData.h = hier(q); },
    mitte: q => (q.userData.h ?? (q.userData.h = hier(q))) - nul,
    lokal: (x, z) => hol().bei(...welt(x, z)) * J - q0.userData.h,
    /* ein Haus steht auf seiner tiefsten Ecke, damit nichts schwebt */
    fuss(d) { const a = (d.w || (d.r || 4) * 2) / 2, b = (d.h || (d.r || 4) * 2) / 2, u = Math.cos(d.a || 0), v = Math.sin(d.a || 0); let m = 1e9; for (const [i, j] of [[0, 0], [a, b], [-a, b], [a, -b], [-a, -b]]) m = Math.min(m, api.lokal(d.x + i * u - j * v, d.y + i * v + j * u)); return m; },
    /* flachen Fächer feiner teilen und auf die Höhe legen */
    boden(n, p, uv, norm) {
      const P = p.splice(0), U = uv.splice(0); norm.length = 0; const punkt = (o, a, b) => { const k = 1 - a - b, x = P[o] * k + P[o + 3] * a + P[o + 6] * b, z = P[o + 2] * k + P[o + 5] * a + P[o + 8] * b, u = (o / 3) * 2; return [x, z, U[u] * k + U[u + 2] * a + U[u + 4] * b, U[u + 1] * k + U[u + 3] * a + U[u + 5] * b]; };
      const setze = (x, z, a, b) => { const h = api.lokal(x / M, z / M), e = 3, hx = api.lokal(x / M + e, z / M) - h, hz = api.lokal(x / M, z / M + e) - h, l = Math.hypot(hx, hz, e * M); p.push(x, h, z); uv.push(a, b); norm.push(-hx / l, (e * M) / l, -hz / l); };
      for (let o = 0; o < P.length; o += 9) { /* Dreieck Mitte, Ecke, Ecke: zuerst an der Kantenmitte teilen */
        for (let i = 0; i < TEIL; i++) for (let j = 0; j < TEIL * 2; j++) { const r0 = i / TEIL, r1 = (i + 1) / TEIL, t0 = j / (TEIL * 2), t1 = (j + 1) / (TEIL * 2), q = (r, t) => punkt(o, r * (1 - t), r * t), A = q(r0, t0), B = q(r1, t0), C = q(r1, t1), D = q(r0, t1); for (const v of i ? [A, B, C, A, C, D] : [A, B, C]) setze(...v); }
      }
    },
    /* Fahrzeuge und Leute: auf den Boden, Fahrzeuge mit Neigung */
    stelle(g, m, neigt) {
      const x = m.position.x, z = m.position.z; g.rotation.z = 0;
      if (neigt && m.userData.luft) { const a = m.rotation.y, u = Math.cos(a) * 150, v = -Math.sin(a) * 150, h = (m.userData.hoch || 0) * M; g.position.y = flug(x, z) + h; if (h > 0.01 && !m.userData.frei) g.rotation.z = Math.max(-0.3, Math.min(0.3, Math.atan2(flug(x + u, z + v) - flug(x - u, z - v), 300 * M))); return; }
      if (!neigt) { g.position.y += yp(x, z); return; } const a = m.rotation.y, u = Math.cos(a) * WAND, v = -Math.sin(a) * WAND, h = yv(x, z, a), f = yv(x + u, z + v, a), b = yv(x - u, z - v, a); g.rotation.z = Math.atan2(f - b, 2 * WAND * M); g.position.y += h + ((f + b) / 2 - h) * 0.5;
    },
    /* Fahrwege liegen als ganze Streifen in der Karte: Kopie auf dem Boden */
    form(q) { if (q.parent !== W.flotte?.wege) return q.geometry; const g = q.geometry.clone(), p = g.attributes.position; const B = new Map(), an = []; for (let i = 0; i < p.count; i++) { const b = hol().bruecke(p.getX(i), p.getZ(i)); an.push(b); if (b) { const e = B.get(b.i) || B.set(b.i, [0, 0]).get(b.i); e[0] = Math.max(e[0], Math.abs(b.v)); e[1] = Math.max(e[1], Math.abs(b.vu)); } }
      for (let i = 0; i < p.count; i++) { const b = an[i], e = b && B.get(b.i); p.setY(i, p.getY(i) + ((e && e[0] > e[1] ? b.h * J - nul : y(p.getX(i), p.getZ(i))) + 0.12) / M); } return g; },
    marke(m, q) { if (q.parent === W.flotte?.wege) return; const w = q.parent && q.rotation.y; m.position.y += (W.leute?.ring === q ? yp(q.position.x, q.position.z) : yv(q.position.x, q.position.z, w || 0)) + 0.05; if (w !== undefined && W.leute?.ring !== q) { const u = Math.cos(w) * WAND, v = -Math.sin(w) * WAND; m.rotation.z = Math.atan2(y(q.position.x + u, q.position.z + v) - y(q.position.x - u, q.position.z - v), 2 * WAND * M); } },
    /* Höhe des Punkts, den die Kamera ansieht. Ist er weit vom Nullpunkt weg, wandert dieser nach */
    blick(g3) {
      let Y = yb(W.x, W.z); if (Math.abs(Y) > 30) { nul += Y; Y = 0; for (const e of g3.teile.values()) { e.g.position.y = e.q.position.y * M + api.mitte(e.q); e.g.updateMatrixWorld(true); } for (const [q, m] of g3.zeichen) if (m.geometry !== q.geometry) { g3.s.remove(m); m.geometry.dispose(); g3.zeichen.delete(q); } g3.gleiche(); g3.pflanze(); g3.schatten.neu(); }
      /* wer fliegt, bleibt in der Mitte des Bildes */
      const m = api.wer && api.wer(), soll = m && m.userData.luft && W.kipp > 0.02 ? flug(m.position.x, m.position.z) + (m.userData.hoch || 0) * M - yb(W.x, W.z) : 0; hub += (soll - hub) * (Math.abs(soll - hub) > 60 ? 1 : 0.25); if (Math.abs(soll - hub) > 0.05) W.neu(); const w = api.gewaehlt && api.gewaehlt(); W.fliegt = !!(w && w.userData.luft); if (api.fern) api.fern.bild(g3, nul, w); return Y + hub;
    },
    tief(g3) { unten = 0; for (const e of g3.teile.values()) unten = Math.min(unten, e.g.position.y); return unten - 6; },
    /* Meter über Meer für die Anzeige: wer fliegt, sieht die Flughöhe */
    meter() { const h = hol(), m = api.wer && api.wer(); return m && m.userData.luft ? (flug(m.position.x, m.position.z) + (m.userData.hoch || 0) * M + nul) / J : h.bei(W.x, W.z); },
    neu() { nul = null; }
  };
  Object.defineProperty(W, "hoch", { get: da });
  /* Beschriftung und Tippen: gleiche Rechnung wie das Spiel, mit Höhe */
  const schirm = W.schirm, boden = W.boden, an = () => W.kipp > 0.02 && W.hoch;
  W.schirm = function (x, h, z) { if (!an()) return schirm.call(this, x, h, z); const f = h > 36 && api.wer && api.wer(); if (f && f.userData.luft && Math.hypot(f.position.x - x, f.position.z - z) < 90) h += (flug(x, z) - y(x, z)) / M; const v = new T.Vector3(x, h * Math.min(1, W.kipp / W.schraeg) + (y(x, z) - yb(W.x, W.z) - hub) / M, z).project(this.k); return [((v.x + 1) / 2) * this.w, ((1 - v.y) / 2) * this.h]; };
  W.boden = function (px, py) {
    if (!an()) return boden.call(this, px, py); const P = this.k.position, v = new T.Vector3((px / this.w) * 2 - 1, 1 - (py / this.h) * 2, 0.5).unproject(this.k).sub(P).normalize(), h0 = yb(W.x, W.z) + hub; if (v.y > -0.02) return null;
    /* dem Blick nach, bis er unter dem Boden ist, dann genauer */
    const ueber = t => P.y + v.y * t - (y(P.x + v.x * t, P.z + v.z * t) - h0) / M; let a = this.d * 0.3, b = a; const st = this.d / 24; while (ueber(b) > 0) { a = b; b += st; if (b > this.d * 6) return null; } for (let i = 0; i < 10; i++) { const t = (a + b) / 2; if (ueber(t) > 0) a = t; else b = t; } return [P.x + v.x * b, P.z + v.z * b];
  };
  return api;
}
