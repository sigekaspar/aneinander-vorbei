/* Höhenlinien in der Ansicht Oben: fein alle 10 m, kräftiger alle 50 m. Eine einzige Form, neu gebaut, wenn das Bild den Rand erreicht */
import * as T from "three";
export function hoehenlinien(W, hol, liegt) {
  const stoff = new T.MeshBasicMaterial({ color: "#b98a5a", transparent: true, opacity: 0.5, side: T.DoubleSide, depthWrite: false }), m = new T.Mesh(new T.BufferGeometry(), stoff); m.frustumCulled = false; m.position.y = 0.6; m.renderOrder = 1; m.visible = false; W.s.add(m);
  let da = null, was = null, zahl = 0;
  function baue(r, h, b, v, breit, schritt) {
    const p = [], n = r.n, RH = n === 6 ? 129.9 : 150;
    for (let z = Math.floor((W.z - v) / RH); z <= (W.z + v) / RH; z++) { const s = n === 6 ? z / 2 : 0; for (let q = Math.floor((W.x - b) / 150 - s); q <= (W.x + b) / 150 - s; q++) {
      if (!liegt(q + "," + z)) continue; const L = h.linien(q, z, schritt);
      for (let i = 0; i < L.length; i += 5) { const [x0, z0, x1, z1, hoch] = L.slice(i, i + 5), l = Math.hypot(x1 - x0, z1 - z0) || 1, w = (hoch % 50 ? 0.5 : 1.3) * breit, a = (-(z1 - z0) / l) * w, c = ((x1 - x0) / l) * w; p.push(x0 + a, 0, z0 + c, x1 + a, 0, z1 + c, x1 - a, 0, z1 - c, x0 + a, 0, z0 + c, x1 - a, 0, z1 - c, x0 - a, 0, z0 - c); }
    } }
    m.geometry.dispose(); m.geometry = new T.BufferGeometry(); m.geometry.setAttribute("position", new T.Float32BufferAttribute(p, 3)); zahl = p.length / 18;
  }
  return {
    /* vor jedem Bild; stand: Zahl der Stücke, damit neue Ränder auch Linien bekommen */
    male(r, stand) {
      const h = hol(), an = h && !W.sitz && W.kipp < 0.02; m.visible = !!an; if (!an) return; const v = W.d * 0.25, b = (v * W.w) / Math.max(1, W.h), gross = W.d > 3300;
      if (da && was === h && da.stand === stand && da.gross === gross && Math.abs(da.d / W.d - 1) < 0.25 && Math.abs(W.x - da.x) + b < da.b && Math.abs(W.z - da.z) + v < da.v) return;
      da = { x: W.x, z: W.z, d: W.d, b: b * 1.3 + 400, v: v * 1.3 + 400, stand, gross }; was = h; baue(r, h, da.b, da.v, W.d / 520, gross ? 50 : 10);
    },
    get zahl() { return zahl; }
  };
}
