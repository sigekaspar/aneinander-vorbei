/* Sparsam zeichnen, ohne dass man es sieht: Was auf dem Blatt kleiner als etwa ein Punkt ist, wird vereinfacht oder weggelassen.
   Jede Form behält ihre Punkte; dazu kommen gröbere Dreieckslisten (Maschenweite 1,6 cm bis 60 cm). In jeder Liste stehen grosse Teile vorn, winzige hinten.
   Beim Zeichnen wird je nach Abstand und Bildschärfe die passende Liste gewählt und am Ende abgeschnitten – auch für Spiegel und Schatten. */
(function () {
  const T = THREE, MASCHE = [0, 0.016, 0.04, 0.1, 0.25, 0.6], STUF = 14, dStufe = i => 0.01 * 1.6 ** i; /* 1 cm … 4,5 m */
  const ordne = g => {
    if (g.userData.sp !== undefined) return; g.userData.sp = null;
    const I = g.index && g.index.array, P = g.attributes.position.array, N = g.attributes.normal && g.attributes.normal.array, w3 = g.attributes.normal ? g.attributes.normal.itemSize : 3; if (!I || !N || I.length < 360 || g.groups.length || g.attributes.position.isInterleavedBufferAttribute) return;
    const n = P.length / 3, nt = I.length / 3, u = new Int32Array(n); for (let i = 0; i < n; i++) u[i] = i;
    const f = x => { while (u[x] !== x) x = u[x] = u[u[x]]; return x; };
    for (let i = 0; i < I.length; i += 3) { const a = f(I[i]); u[f(I[i + 1])] = a; u[f(I[i + 2])] = a; }
    /* Teile, ihre Grösse und Dicke */
    const nr = new Int32Array(n).fill(-1), box = [], fl = [], gew = new Float32Array(n), tn = new Int32Array(nt); let m = 0;
    for (let i = 0; i < n; i++) { const r = f(i); if (nr[r] < 0) { nr[r] = m++; box.push([1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); fl.push(0); } const b = box[nr[r]]; for (let k = 0; k < 3; k++) { const v = P[i * 3 + k]; if (v < b[k]) b[k] = v; if (v > b[k + 3]) b[k + 3] = v; } }
    const anz = new Int32Array(m);
    for (let t = 0; t < nt; t++) {
      const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, x1 = P[b] - P[a], y1 = P[b + 1] - P[a + 1], z1 = P[b + 2] - P[a + 2], x2 = P[c] - P[a], y2 = P[c + 1] - P[a + 1], z2 = P[c + 2] - P[a + 2], F = Math.hypot(y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2) / 2;
      const k = (tn[t] = nr[f(a / 3)]); fl[k] += F; anz[k]++; gew[a / 3] += F; gew[b / 3] += F; gew[c / 3] += F;
    }
    const D = box.map(b => Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2])), folge = Array.from({ length: m }, (_, i) => i).filter(i => anz[i]).sort((a, b) => D[b] - D[a]);
    /* Dreiecke nach Teilen sortieren */
    const ab = new Int32Array(m); { let s = 0; folge.forEach(k => { ab[k] = s; s += anz[k]; }); }
    const lauf = ab.slice(), I0 = new Uint32Array(I.length); for (let t = 0; t < nt; t++) { const z = lauf[tn[t]]++ * 3; I0[z] = I[t * 3]; I0[z + 1] = I[t * 3 + 1]; I0[z + 2] = I[t * 3 + 2]; }
    const listen = [I0], schnitt = []; 
    const schneide = ende => Array.from({ length: STUF }, (_, i) => { let a = 0, b = folge.length; const d = dStufe(i); while (a < b) { const c = (a + b) >> 1; D[folge[c]] >= d ? (a = c + 1) : (b = c); } return a ? ende[a - 1] : 0; });
    schnitt.push(schneide(folge.map(k => (ab[k] + anz[k]) * 3)));
    const rep = new Int32Array(n), maschen = [0]; let vorher = I0.length;
    for (let l = 1; l < MASCHE.length; l++) {
      const c = MASCHE[l], aus = [], ende = [];
      folge.forEach(k => {
        const b = box[k], dick = fl[k] / (Math.PI * Math.max(D[k], 1e-6)), z = Math.min(c, dick * 0.5), von = ab[k] * 3, bis = von + anz[k] * 3;
        if (anz[k] < 3 || z < c * 0.08 || D[k] / z > 4000) { for (let i = von; i < bis; i++) aus.push(I0[i]); ende.push(aus.length); return; }
        const F = new Map(), ox = b[0] - z * 0.5, oy = b[1] - z * 0.5, oz = b[2] - z * 0.5;
        const zelle = e => Math.floor((P[e * 3] - ox) / z) + Math.floor((P[e * 3 + 1] - oy) / z) * 4096 + Math.floor((P[e * 3 + 2] - oz) / z) * 16777216, pk = new Map();
        for (let i = von; i < bis; i++) { const e = I0[i]; if (pk.has(e)) continue; const s = zelle(e); pk.set(e, s); let q = F.get(s); if (!q) F.set(s, (q = [0, 0, 0, -1e9, 0])); const w = gew[e] + 1e-9; q[0] += N[e * w3] * w; q[1] += N[e * w3 + 1] * w; q[2] += N[e * w3 + 2] * w; }
        pk.forEach((s, e) => { const q = F.get(s), w = (gew[e] + 1e-9) * (N[e * w3] * q[0] + N[e * w3 + 1] * q[1] + N[e * w3 + 2] * q[2]); if (w > q[3]) { q[3] = w; q[4] = e; } });
        pk.forEach((s, e) => (rep[e] = F.get(s)[4]));
        const start = aus.length;
        for (let i = von; i < bis; i += 3) { const x = rep[I0[i]], y = rep[I0[i + 1]], w = rep[I0[i + 2]]; if (x !== y && y !== w && x !== w) aus.push(x, y, w); }
        if (aus.length === start) for (let i = von; i < bis; i++) aus.push(I0[i]); /* nie ganz verschwinden lassen */
        ende.push(aus.length);
      });
      if (aus.length < vorher * 0.88) { listen.push(new Uint32Array(aus)); schnitt.push(schneide(ende)); maschen.push(c); vorher = aus.length; }
    }
    const L = listen.reduce((s, a) => s + a.length, 0), J = n < 65536 ? new Uint16Array(L) : new Uint32Array(L), st = []; let o = 0; listen.forEach(a => { J.set(a, o); st.push(o); o += a.length; });
    g.setIndex(new T.BufferAttribute(J, 1)); g.setDrawRange(0, I0.length); g.userData.sp = { st, schnitt, maschen };
  };
  const v = new T.Vector3();
  function wahl(r, s, cam) {
    const g = this.geometry, sp = g.userData.sp; if (!sp) return; const mp = cam.userData.mp; if (!mp || AV.sparen.aus) return g.setDrawRange(0, sp.schnitt[0][0]);
    let e = mp; const gr = this.userData.spG;
    if (!cam.isOrthographicCamera) { const b = this.isInstancedMesh ? this.boundingSphere : g.boundingSphere; let d; if (this.userData.spB) d = this.userData.spB.distanceToPoint(v.setFromMatrixPosition(cam.matrixWorld)); else { const k = this.matrixWorld.getMaxScaleOnAxis(); d = v.copy(b.center).applyMatrix4(this.matrixWorld).distanceTo(sW.setFromMatrixPosition(cam.matrixWorld)) - b.radius * k; } e *= Math.max(0.2, d); }
    e /= gr; let l = 0; while (l + 1 < sp.maschen.length && sp.maschen[l + 1] <= e * AV.sparen.punkt) l++;
    const i = Math.min(STUF - 1, Math.floor(Math.log((e * AV.sparen.klein) / 0.01) / Math.log(1.6))); g.setDrawRange(sp.st[l], sp.schnitt[l][Math.max(0, i)]);
    if (i < 0) { /* so nah, dass alles zählt */ g.setDrawRange(sp.st[l], (sp.st[l + 1] ?? g.index.count) - sp.st[l]); }
  }
  const sW = new T.Vector3(), warte = [];
  /* Gelenk-, Wald- und feste Formen brauchen verschiedene Shader-Fassungen. Teilen sie sich ein Material, wird bei jedem Wechsel neu gesucht – darum bekommt jede Sorte ihr eigenes */
  const sorten = new Map(), eigenes = p => {
    const s = p.isSkinnedMesh ? "s" : p.isInstancedMesh ? "i" : "", m = p.material; if (!s || !m.defines || m === AV.M.krone || m === AV.M.kroneFest || m.isShaderMaterial) return;
    const k = m.uuid + s; if (!sorten.has(k)) { const c = m.clone(); c.defines = m.defines; c.onBeforeCompile = m.onBeforeCompile; c.toneMapped = false; c.fog = false; sorten.set(k, c); } p.material = sorten.get(k);
  };
  const folge = new Map(), rang = o => { const m = o.material; if (m.userData.rang === undefined) { const k = m.type + JSON.stringify(m.defines || {}) + (o.isSkinnedMesh ? "s" : o.isInstancedMesh ? "i" : ""); if (!folge.has(k)) folge.set(k, folge.size); m.userData.rang = folge.get(k); } return m.userData.rang; };
  let ruhe = 0;
  AV.sparen = {
    rang, art: o => (o.isSkinnedMesh ? 2 : o.isInstancedMesh ? 1 : 0), fach: 2.5, punkt: 1, klein: 1.2,
    /* alles unter o vormerken; fest = bewegt sich nie */
    merke(o, bewegt) {
      const m4 = new T.Matrix4(), geh = (p, fest) => {
        fest = fest && !(bewegt && bewegt.has(p)) && !p.userData.bewegt;
        if (p.isMesh) eigenes(p);
        if (p.isMesh && p.material.type !== "ShaderMaterial" && p.geometry.index && p.geometry.index.count >= 360) {
          let k = 1; if (p.isInstancedMesh) { for (let i = 0; i < p.count; i++) { p.getMatrixAt(i, m4); k = Math.max(k, m4.getMaxScaleOnAxis()); } if (!p.boundingSphere) p.computeBoundingSphere(); }
          else if (!p.geometry.boundingSphere) p.geometry.computeBoundingSphere();
          p.userData.spG = k * (p.isInstancedMesh ? p.matrixWorld.getMaxScaleOnAxis() : p.matrixWorld.getMaxScaleOnAxis());
          if (fest && !p.isInstancedMesh) { p.geometry.computeBoundingBox(); p.userData.spB = p.geometry.boundingBox.clone().applyMatrix4(p.matrixWorld); }
          p.onBeforeRender = wahl; warte.push(p.geometry);
        }
        p.children.forEach(c => geh(c, fest));
      }; geh(o, true);
      warte.sort((a, b) => a.index.count - b.index.count);
    },
    /* Nach und nach vorbereiten, damit der Start nicht länger dauert */
    tick(ms) { const t = performance.now(); if (AV.spaeter && AV.spaeter.length && (ms > 1e6 || ++ruhe % 6 === 0)) { do warte.push(AV.spaeter.shift()()); while (ms > 1e6 && AV.spaeter.length); if (ms < 1e6) return 1; } while (warte.length && performance.now() - t < ms) ordne(warte.pop()); return warte.length; },
    /* Grösse eines Bildpunkts in 1 m Abstand (oder fest bei der Schattenkamera) */
    kamera(c, h) { c.userData.mp = c.isOrthographicCamera ? (c.top - c.bottom) / h : (2 * Math.tan((c.fov * Math.PI) / 360)) / h; }
  };
})();
