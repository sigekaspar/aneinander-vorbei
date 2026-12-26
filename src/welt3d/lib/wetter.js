/* Tageszeit, Wetter und Lampen: gezeichneter Himmel mit Sonne, Mond, Sternen und Wolken, Regenstriche, Lichtkreise */
(function () {
  const T = THREE, U = AV.U, { weich, misch, klemm } = AV, PI = Math.PI;
  AV.leuchten = []; /* feste Lampen: { p: [x,y,z], r: Reichweite, c: Farbe, d: Richtung, w: cos Öffnung, s: Stärke, h: Grösse des Lichtkreises } */
  AV.rauch = [];
  const V3 = (r, g, b) => new T.Vector3(r, g, b);

  AV.wetter = function (R, S) {
    const Q = AV.QU, Z = { zeit: 11, regen: 0, zielZeit: null, zielRegen: 0, laeuft: false, nacht: 0 };
    /* ---------- Sonne oder Mond ---------- */
    const sonne = new T.DirectionalLight("#ffffff", PI);
    S.add(sonne, sonne.target);
    /* ---------- Himmel ---------- */
    const hu = { uH: U.uH, uR: U.uR, uNacht: U.uNacht, uNass: U.uNass, uSo: { value: V3(0, 1, 0) }, uMo: { value: V3(0, -1, 0) }, uOben: { value: V3(0.4, 0.7, 1) }, uUnten: { value: V3(1, 1, 1) }, uGlut: { value: 0 } };
    const kuppel = new T.Mesh(new T.SphereGeometry(1500, 32, 20), AV.eigen({ uniforms: hu, side: T.BackSide, depthWrite: false }, "out vec3 r; void main() { r = position; gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.)).xyww; }", `
      in vec3 r; uniform sampler2D uH, uR; uniform float uNacht, uNass, uGlut; uniform vec3 uSo, uMo, uOben, uUnten;
      float hz(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec3 d = normalize(r); float az = atan(d.x, d.z), y = d.y;
        vec2 p = vec2(az / 6.28318 * 13., y * 2.0);
        vec2 gx = vec2(dFdx(fract(p.x)), dFdx(p.y)), gy = vec2(dFdy(fract(p.x)), dFdy(p.y)); if (abs(gx.x) > .5) gx.x = 0.; if (abs(gy.x) > .5) gy.x = 0.;
        vec3 st = textureGrad(uH, p, gx, gy).rgb, st2 = textureGrad(uH, p * vec2(2., 2.) + .3, gx * 2., gy * 2.).rgb;
        float h = smoothstep(.0, .55, y);
        vec3 pap = mix(uUnten, uOben, h * .55), far = mix(uUnten, uOben, .25 + .75 * h);
        vec3 c = mix(pap, far, st.r * .85 * smoothstep(-.02, .2, y));
        c = mix(c, uOben * .82, st.g * .30 * h);
        float zs = max(dot(d, uSo), 0.);
        c = mix(c, mix(vec3(1., .62, .30), vec3(1., .80, .45), st2.r), uGlut * pow(zs, 3.) * smoothstep(.55, .0, y) * .85);
        /* Sonne als gelber Kreis mit Strahlen */
        float a = acos(clamp(dot(d, uSo), -1., 1.)), klar = (1. - uNass);
        vec3 q = normalize(cross(uSo, vec3(0., 1., .01))), o = cross(q, uSo); float w = atan(dot(d, q), dot(d, o));
        float zit = texture(uR, vec2(w * .32, .3)).r - .5;
        float sch = smoothstep(.0475, .0455, a + zit * .004);
        c = mix(c, vec3(1., .97, .86), smoothstep(.30, .05, a) * .55 * klar * (1. - uNacht));
        c = mix(c, mix(vec3(1., .90, .45), vec3(1., .82, .23), st2.r), sch * klar);
        c = mix(c, vec3(.12), smoothstep(.0032, .0014, abs(a + zit * .004 - .0465)) * klar * .85);
        float sr = abs(fract(w / 6.28318 * 14.) - .5) * a * .45, rl = step(.5, fract(floor(w / 6.28318 * 14.) * .5)) * .02;
        c = mix(c, vec3(.98, .68, .12), smoothstep(.0026, .0012, sr - .0002) * smoothstep(.060, .063, a) * smoothstep(.094 + rl, .090 + rl, a) * klar * step(.40, abs(fract(w / 6.28318 * 14.) - .5) + .40 - sr));
        /* Mond und Sterne */
        float m = acos(clamp(dot(d, uMo), -1., 1.)); vec3 mq = normalize(cross(uMo, vec3(0., 1., .01)));
        float m2 = acos(clamp(dot(d, normalize(uMo + mq * .020 + vec3(0., .008, 0.))), -1., 1.));
        float si = smoothstep(.0415, .0400, m) * smoothstep(.0340, .0355, m2);
        c = mix(c, vec3(.75, .80, .95), smoothstep(.22, .03, m) * .28 * uNacht * klar);
        c = mix(c, mix(vec3(1., .96, .78), vec3(1., .90, .60), st2.g), si * uNacht * (1. - uNass * .85));
        vec2 z = vec2(az / 6.28318 * 90., y * 26.), zi = floor(z); float s = hz(zi);
        if (s > .80 && y > .04) { vec2 f = fract(z) - .5 - (vec2(hz(zi + 5.), hz(zi + 9.)) - .5) * .5; f.x *= max(.2, sqrt(1. - y * y)) * 1.0; float g = .05 + .10 * hz(zi + 2.); float stern = max(smoothstep(g * .22, 0., abs(f.x)) * smoothstep(g, 0., abs(f.y)), smoothstep(g * .22, 0., abs(f.y)) * smoothstep(g, 0., abs(f.x))); c = mix(c, vec3(1., .97, .82), stern * uNacht * (1. - uNass)); }
        aus = vec4(c, 1.); gInfo = vec4(.5, .5, .5, 0.);
      }`));
    kuppel.renderOrder = -10; kuppel.frustumCulled = false; S.add(kuppel);

    /* ---------- Wolken: drei Zeichnungen mit Tuscherand ---------- */
    const wolkeBild = seed => AV.leinwand(1024, 512, (x, w, h) => {
      const r = AV.zufall(seed), n = 6 + Math.floor(r() * 3), K = [];
      for (let i = 0; i < n; i++) { const t = i / (n - 1), y = Math.sin(t * PI); K.push([110 + t * 800, 350 - y * (80 + r() * 90), 62 + y * 78 + r() * 24]); }
      const pfad = d => { x.beginPath(); K.forEach(k => { x.moveTo(k[0] + k[2] + d, k[1]); x.arc(k[0], k[1], k[2] + d, 0, 7); }); x.rect(110 - d, 330, 800 + 2 * d, 82 + d); };
      x.fillStyle = "#24262b"; pfad(5); x.fill(); x.fillStyle = "#ffffff"; pfad(0); x.fill();
      x.globalCompositeOperation = "source-atop"; x.lineCap = "round";
      x.strokeStyle = "rgba(120,170,215,.55)"; x.lineWidth = 11; for (let i = 0; i < 46; i++) { const X = 60 + i * 21; x.beginPath(); x.moveTo(X, 420); x.lineTo(X + 46 + r() * 40, 366 - r() * 40); x.stroke(); }
      x.strokeStyle = "#24262b"; x.lineWidth = 5; K.forEach((k, i) => { if (i % 2 === 0) return; x.beginPath(); x.arc(k[0], k[1] + 12, k[2] * 0.66, PI * 1.12, PI * 1.62); x.stroke(); });
      x.globalCompositeOperation = "source-over";
    });
    const bilder = [21, 34, 47].map(wolkeBild), r = AV.zufall(5), wolken = new T.Group();
    for (let i = 0; i < 26; i++) {
      const m = new T.Mesh(new T.PlaneGeometry(2, 1), AV.eigen({ uniforms: { t: { value: bilder[i % 3] }, uFarb: { value: V3(1, 1, 1) }, uDeck: { value: 1 } }, transparent: true, depthWrite: false, side: T.DoubleSide }, "out vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", "in vec2 u; uniform sampler2D t; uniform vec3 uFarb; uniform float uDeck; void main() { vec4 c = texture(t, u); c.rgb = pow(c.rgb, vec3(.4545)); aus = vec4(c.rgb * uFarb, c.a * uDeck); gInfo = vec4(0.); }"));
      const immer = i < 10, a = immer ? -PI * (0.03 + 0.94 * ((i + r() * 0.5) / 10)) : r() * PI * 2, d = 760 + r() * 420, gr = immer ? 85 + r() * 75 : 170 + r() * 130;
      m.userData = { a, d, h: (immer ? 270 : 210) + r() * 260, immer, v: 0.0006 + r() * 0.0008 }; m.scale.set(gr, gr, 1); m.renderOrder = -9; wolken.add(m);
    }
    S.add(wolken);

    /* ---------- Regen: Striche rund um die Kamera ---------- */
    const rg = new T.InstancedBufferGeometry(); rg.setAttribute("position", new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); rg.setIndex([0, 1, 2, 0, 2, 3]);
    const rp = []; for (let i = 0; i < Q.regen; i++) rp.push(r(), r(), r(), r()); rg.setAttribute("ort", new T.InstancedBufferAttribute(new Float32Array(rp), 4)); rg.instanceCount = Q.regen;
    const ru = { uZeit: U.uZeit, uNass: U.uNass, uNacht: U.uNacht, uFrei: { value: 0 }, uPx: U.uPx, uBox: { value: V3(36, 20, 36) } };
    const regen = new T.Mesh(rg, AV.eigen({ uniforms: ru, transparent: true, depthWrite: false, side: T.DoubleSide }, `
      in vec4 ort; uniform float uZeit, uNass, uFrei, uPx; uniform vec3 uBox; out float al;
      void main() {
        vec3 wind = vec3(1.6, -11. - ort.w * 4., .7), k = ort.xyz * uBox + wind * uZeit;
        vec3 p = mod(k - cameraPosition, uBox) - uBox * .5 + cameraPosition;
        vec3 ri = normalize(wind); float d = length(p - cameraPosition);
        vec3 sei = normalize(cross(ri, p - cameraPosition));
        p += ri * position.y * (.38 + .5 * ort.w) + sei * position.x * max(.0022, d * uPx * .62);
        al = step(ort.w, uNass * 1.05) * smoothstep(uFrei, uFrei + 1.5, d) * (1. - smoothstep(14., 23., d)) * (.5 + .45 * ort.w);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
      }`, "in float al; uniform float uNacht; void main() { aus = vec4(mix(vec3(.30, .42, .56), vec3(.72, .80, .95), uNacht), al); gInfo = vec4(0.); }"));
    regen.frustumCulled = false; regen.renderOrder = 8; regen.visible = false; S.add(regen);

    /* ---------- Lichtkreise und Rauch als gezeichnete Punkte ---------- */
    const MAX = 160, pg = new T.BufferGeometry(), pP = new Float32Array(MAX * 3), pC = new Float32Array(MAX * 4), pG = new Float32Array(MAX * 2);
    pg.setAttribute("position", new T.BufferAttribute(pP, 3)); pg.setAttribute("farb", new T.BufferAttribute(pC, 4)); pg.setAttribute("art", new T.BufferAttribute(pG, 2));
    const pu = { uPx: U.uPx, uDpr: { value: 1 }, uR: U.uR, uNacht: U.uNacht };
    const punkte = new T.Points(pg, AV.eigen({ uniforms: pu, transparent: true, depthWrite: false }, "in vec4 farb; in vec2 art; uniform float uPx, uDpr; out vec4 fa; out float ar; void main() { fa = farb; ar = art.y; vec4 m = modelViewMatrix * vec4(position, 1.); m.xyz *= 1. - .09 / max(-m.z, 1.); gl_Position = projectionMatrix * m; gl_PointSize = clamp(2. * art.x / (max(-m.z, .3) * uPx), 1., 420.) * uDpr; }", `
      in vec4 fa; in float ar; uniform sampler2D uR; uniform float uNacht;
      void main() {
        vec2 q = gl_PointCoord * 2. - 1.; float d = length(q), w = atan(q.y, q.x);
        if (ar < .5) {
          float kern = smoothstep(.22, .10, d), hof = pow(max(1. - d, 0.), 2.4) * .50, st = pow(abs(cos(w * 4.)), 26.) * smoothstep(1., .25, d) * .34;
          aus = vec4(mix(fa.rgb, vec3(1.), kern * .8), clamp(kern + hof + st, 0., 1.) * fa.a);
        } else {
          float z = (texture(uR, vec2(w * .16 + ar, ar * 3.)).r - .5) * .35, k = d + z, rand = smoothstep(.09, .03, abs(k - .74));
          aus = vec4(mix(fa.rgb, vec3(.13), rand * .8), (smoothstep(.80, .76, k) * .62 + rand * .3) * fa.a);
        }
        gInfo = vec4(0.);
      }`));
    punkte.frustumCulled = false; punkte.renderOrder = 7; S.add(punkte);

    const mm = (a, b, t) => V3(misch(a[0], b[0], t), misch(a[1], b[1], t), misch(a[2], b[2], t)), F = new T.Color(), sD = V3(0, 1, 0), mD = V3(0, 1, 0), vz = V3(0, 0, 0);
    const srgb = c => { F.set(c); return [Math.pow(F.r, 0.4545), Math.pow(F.g, 0.4545), Math.pow(F.b, 0.4545)]; };
    let n = 0; const setz = (x, y, z, g, a, r, gr, b, al) => { if (n >= MAX || al < 0.02) return; pP.set([x, y, z], n * 3); pC.set([r, gr, b, al], n * 4); pG.set([g, a], n * 2); n++; };
    let wahl = [];
    const api = {
      Z, sonne, kuppel, wolken, licht: V3(0, 1, 0),
      /* sofort = ohne Übergang */
      stelle(o, sofort) {
        if (o.zeit !== undefined) { Z.laeuft = false; if (sofort) { Z.zeit = o.zeit; Z.zielZeit = null; } else { let z = o.zeit; while (z < Z.zeit) z += 24; Z.zielZeit = z; } }
        if (o.regen !== undefined) { Z.zielRegen = o.regen; if (sofort) Z.regen = o.regen; }
        if (o.laeuft !== undefined) { Z.laeuft = o.laeuft; Z.zielZeit = null; }
      },
      /* beweglich: Lampen der Fahrzeuge { p, d, w, r, c, s, h } */
      tick(dt, t, cam, ziel, beweglich, seat) {
        if (Z.zielZeit !== null) { const re = Z.zielZeit - Z.zeit; Z.zeit += Math.min(re, Math.max(0.35, Math.min(2.6, re * 1.1 + 0.3)) * dt); if (Z.zielZeit - Z.zeit < 0.004) { Z.zeit = Z.zielZeit % 24; Z.zielZeit = null; } }
        else if (Z.laeuft) Z.zeit = (Z.zeit + dt * 0.28) % 24;
        Z.regen += klemm(Z.zielRegen - Z.regen, -dt * 0.4, dt * 0.4);
        const w = ((Z.zeit - 6) / 12) * PI, hoch = Math.sin(w), rg1 = Z.regen, nacht = (Z.nacht = 1 - weich(-0.16, 0.24, hoch)), glut = weich(-0.18, 0.06, hoch) * (1 - weich(0.1, 0.5, hoch)) * (1 - rg1);
        sD.set(Math.cos(w) * 0.92, Math.max(hoch, -1) * 0.95 + 0.04, 0.42 + 0.3 * Math.max(0, hoch)).normalize();
        const w2 = w - PI; mD.set(-Math.cos(w2) * -0.75, Math.sin(w2) * 0.25 + 0.05, 0.62).normalize();
        const tagLicht = weich(0.0, 0.16, hoch), mondLicht = weich(0.02, 0.2, Math.sin(w2)), sicht = tagLicht > 0 ? sD : mD;
        api.licht.copy(sicht); if (api.licht.y < 0.16) { api.licht.y = 0.16; api.licht.normalize(); }
        const kraft = Math.max(tagLicht, mondLicht * (tagLicht > 0 ? 0 : 1)) * (1 - rg1 * 0.96);
        sonne.intensity = PI; sonne.visible = true;
        U.uSonne.value.copy(api.licht); U.uDirekt.value = kraft * (tagLicht > 0 ? 1 - glut * 0.4 : 0.7); U.uNacht.value = nacht; U.uNass.value = rg1; U.uZeit.value = t % 600;
        const tagA = mm([0.80, 0.82, 0.87], [0.76, 0.80, 0.86], rg1), nachtA = mm([0.25, 0.30, 0.50], [0.21, 0.25, 0.41], rg1), daemm = mm([0.90, 0.74, 0.72], [0.6, 0.62, 0.72], rg1);
        U.uAmb.value.copy(tagA).lerp(daemm, glut * 0.9).lerp(nachtA, nacht);
        const dir = tagLicht > 0 ? mm([0.27, 0.24, 0.17], [0.52, 0.30, 0.10], glut) : mm([0.15, 0.18, 0.27], [0, 0, 0], 0); U.uDirF.value.copy(dir).multiplyScalar(kraft);
        const ob = mm(AV.ruhig ? [0.72, 0.88, 1.0] : [0.36, 0.68, 0.98], AV.ruhig ? [0.74, 0.79, 0.84] : [0.60, 0.68, 0.77], rg1), un = mm([0.985, 0.985, 0.97], [0.86, 0.88, 0.90], rg1);
        hu.uOben.value.copy(ob).lerp(vz.set(0.45, 0.48, 0.78), glut * 0.6).lerp(mm([0.10, 0.14, 0.33], [0.13, 0.16, 0.27], rg1), nacht);
        hu.uUnten.value.copy(un).lerp(vz.set(1.0, 0.80, 0.60), glut * 0.75).lerp(mm([0.26, 0.33, 0.56], [0.22, 0.26, 0.38], rg1), nacht);
        hu.uSo.value.copy(sD); hu.uMo.value.copy(mD); hu.uGlut.value = glut;
        U.uDunst.value.copy(hu.uUnten.value).lerp(hu.uOben.value, 0.28); U.uHimmel.value.copy(hu.uUnten.value).lerp(hu.uOben.value, 0.55); U.uNebel.value = misch(1 / 1150, 1 / 330, rg1);
        kuppel.position.copy(cam.position);
        wolken.children.forEach(m => { const u = m.userData; u.a += u.v * dt * (1 + rg1 * 2); m.position.set(Math.cos(u.a) * u.d, u.h, Math.sin(u.a) * u.d); m.lookAt(0, u.h * 0.4, 0); const mu = m.material.uniforms; mu.uDeck.value = u.immer ? 1 - nacht * 0.25 : rg1; m.visible = mu.uDeck.value > 0.02; mu.uFarb.value.set(1, 1, 1).lerp(vz.set(1, 0.84, 0.74), glut).multiplyScalar(1 - rg1 * 0.24).lerp(vz.set(0.34, 0.40, 0.62), nacht * 0.92); });
        regen.visible = rg1 > 0.02; ru.uFrei.value = seat ? seat.frei || (seat.bus ? 2.6 : 1.9) : 0.6;
        /* Lampen auswählen: die nächsten zählen */
        const an = weich(0.35, 0.6, nacht) , halb = Math.max(an, rg1 * 0.6); n = 0; wahl = [];
        AV.leuchten.forEach(l => { const s = (l.immer ? Math.max(l.immer, an) : an) * (l.flacker ? 0.85 + 0.15 * Math.sin(t * 9 + l.p[0]) : 1); if (s < 0.03) return; const c = l.rgb || (l.rgb = srgb(l.c)); if (!l.nur) wahl.push([(l.p[0] - ziel.x) ** 2 + (l.p[2] - ziel.z) ** 2 - l.r * 8 - (l.v || 0), l, s * l.s, c]); if (l.h) setz(l.p[0], l.p[1], l.p[2], l.h, 0, c[0], c[1], c[2], s * 0.95); });
        beweglich.forEach(l => { const c = l.rgb || (l.rgb = srgb(l.c)), s = l.immer ? 1 : l.nurNacht ? an : halb; if (l.s && s * l.s > 0.03 && (an > 0.03 || l.immer || rg1 > 0.3)) wahl.push([(l.p[0] - ziel.x) ** 2 + (l.p[2] - ziel.z) ** 2 - l.r * 14, l, l.s * (l.immer ? misch(0.35, 1, an) : misch(rg1 * 0.3, 1, an)), c]); });
        beweglich.forEach(l => (l.punkte || []).forEach(p => setz(p[0], p[1], p[2], l.h, 0, l.rgb[0], l.rgb[1], l.rgb[2], (l.al || 1) * (l.immer ? 1 : misch(0.25 + 0.4 * rg1, 1, an)))));
        wahl.sort((a, b) => a[0] - b[0]); const k = Math.min(wahl.length, Q.lichter); U.uLn.value = k;
        for (let i = 0; i < k; i++) { const [, l, s, c] = wahl[i]; const t = AV.LAMPEN.d, a = i * 4, n = Q.lichter * 4; t[a] = l.p[0]; t[a + 1] = l.p[1]; t[a + 2] = l.p[2]; t[a + 3] = l.r; const d = l.d; t[n + a] = d ? d[0] : 0; t[n + a + 1] = d ? d[1] : -1; t[n + a + 2] = d ? d[2] : 0; t[n + a + 3] = d ? l.w : -2; for (let j = 0; j < 3; j++) t[2 * n + a + j] = c[j] * s; } if (k || !AV.LAMPEN.b) AV.LAMPEN.lade(R);
        { const t = U.uLm.value, D = t.image.data; if (k || t.userData.voll) { D.fill(0); for (let i = 0; i < k; i++) { const l = wahl[i][1], x = l.p[0] + 128, z = l.p[2] + AV.LZ, r = l.r, a = Math.max(0, Math.floor((x - r) / 4)), b = Math.min(63, Math.floor((x + r) / 4)), e = Math.max(0, Math.floor((z - r) / 4)), f = Math.min(31, Math.floor((z + r) / 4)); for (let X = a; X <= b; X++) for (let Z = e; Z <= f; Z++) { const dx = Math.max(X * 4 - x, 0, x - X * 4 - 4), dz = Math.max(Z * 4 - z, 0, z - Z * 4 - 4); if (dx * dx + dz * dz < r * r) D[(Z * 64 + X) * 4 + (i >> 3)] |= 1 << (i & 7); } } t.needsUpdate = true; t.userData.voll = k > 0; } }
        /* Rauch aus den Kaminen */
        AV.rauch.forEach((p, i) => { for (let j = 0; j < 5; j++) { const f = (t * 0.085 + j / 5 + i * 0.13) % 1; const g = misch(1, 0.42, nacht); setz(p[0] + f * f * 3.4 + Math.sin(f * 7 + i) * 0.3, p[1] + f * 4.6, p[2] + f * 0.8, 0.22 + f * 0.75, 1 + ((j * 0.31 + i * 0.17) % 1), g, g, g * 1.03, weich(0, 0.12, f) * (1 - weich(0.55, 1, f))); } });
        pu.uDpr.value = R.getPixelRatio(); pg.setDrawRange(0, n); ["position", "farb", "art"].forEach(a => (pg.attributes[a].needsUpdate = true));
      }
    };
    return api;
  };
})();
