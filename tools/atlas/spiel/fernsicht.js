/* Fernsicht in 3D und im Cockpit: Wo keine Stücke des Spiels liegen, zeigt eine einfache Landschaft das echte Gelände.
   Nah (6,4 km): Höhen und Farben der Karte, dazu einfache Tannen und Häuser. Fern: grobe Höhen rundum (fern.gz) mit den echten Bergen.
   Beides lässt genau die Felder frei, auf denen ein Stück des Spiels liegt. Neu gerechnet wird in kleinen Portionen, damit nichts ruckt. */
import * as T from "three";
import { JE_METER as J } from "./hoehen.js";
import { vielecke } from "./bauwerke.js";
import { ecken } from "../../../src/landschaft/zeichnen.js";
import { feldBei, mitte } from "../../../src/landschaft/regeln.js";
const M = 0.085, WEIT = 38400, ZELL = 160, BILD = 256, MASKE = 128, RUND = 58, NAH = 7200, NBILD = 1024;
export function liesFern(u8) { let j = 0; while (u8[j] !== 10) j++; const k = JSON.parse(new TextDecoder().decode(u8.subarray(0, j))), A = new Float32Array(k.b * k.h); for (let z = 0, o = j + 1; z < k.h; z++) for (let s = 0, v = 0; s < k.b; s++, o++) { v = (v + u8[o]) & 255; A[z * k.b + s] = v * k.m; } return { ...k, A }; }
const FARBE = { m: [250, 250, 245], u: [224, 238, 214], w: [186, 212, 180], d: [250, 246, 240], t: [247, 241, 235] }, WASSER = [139, 200, 245], GLEIS = [130, 130, 136], AST = [236, 222, 190], STRASSE = [203, 203, 203];
const KOPF = `uniform sampler2D uMaske; uniform float uForm;
  bool belegt(vec2 p) { vec2 f; if (uForm < 5.) f = floor(p / 150. + .5); else { float s = p.y / 129.9038, q = p.x / 150. - s * .5; vec3 c = vec3(q, s, -q - s), r = floor(c + .5), d = abs(r - c); if (d.x > d.y && d.x > d.z) r.x = -r.y - r.z; else if (d.y > d.z) r.y = -r.x - r.z; f = r.xy; } return texelFetch(uMaske, ivec2(mod(f, ${MASKE}.)), 0).r > .5; }
`, LUFT = `uniform vec3 uDunst; uniform float uWeit;
  void fertig(vec3 c, float dist, float linie) { float neb = 1. - exp(-pow(dist / uWeit, 1.25)); aus = vec4(mix(c, uDunst, neb * .93), 1.); gInfo = vec4(.5, .5, 0., linie * (1. - smoothstep(3000., 15000., dist))); }
`, BODEN = `in vec3 w; in vec3 nn; in float hh;
  vec3 berg(vec3 c) { float steil = 1. - nn.y; c = mix(c, vec3(.80, .79, .77), smoothstep(1450., 1850., hh)); c = mix(c, vec3(.66, .67, .70), smoothstep(.12, .4, steil) * smoothstep(1300., 1700., hh)); c = mix(c, vec3(.98, .985, 1.), smoothstep(1800., 2150., hh + 500. * (.2 - steil))); return c * (.70 + .36 * clamp((dot(nn, vec3(-.55, .55, -.62)) + .1) / .7, 0., 1.)); }
`;
/* r(): Region, hol(): Höhen, ort(x, y): Meter der Karte → [Länge, Breite], karte(l, b): zurück */
export function fernsicht(W, r, hol, F, ort, karte, gross, darf) {
  const maske = new T.DataTexture(new Uint8Array(MASKE * MASKE), MASKE, MASKE, T.RedFormat); maske.unpackAlignment = 1; maske.needsUpdate = true; let G = null, g3 = null, R0 = null, lage = null, arbeit = null, stand = "", an = false, U = null, blatt = null, nLage = null, nArbeit = null;
  /* Karte des Spiels ↔ Meter: 6 Einheiten je Meter */
  let ux = 0, uz = 0; const meter = (x, z) => [(x - ux) / 6, (z - uz) / 6];
  const grob = (x, z) => { const [l, b] = ort(...meter(x, z)), a = Math.max(0, Math.min(F.b - 1.01, (l - F.lon) / F.dx)), c = Math.max(0, Math.min(F.h - 1.01, (F.lat - b) / F.dy)), i = Math.floor(a), j = Math.floor(c), s = a - i, t = c - j, o = j * F.b + i, A = F.A; return (A[o] * (1 - s) + A[o + 1] * s) * (1 - t) + (A[o + F.b] * (1 - s) + A[o + F.b + 1] * s) * t; };
  const drin = (x, z) => { const [a, b] = meter(x, z); return a > 60 && b > 60 && a < gross[0] - 60 && b < gross[1] - 60; }, hoehe = (x, z) => (drin(x, z) ? hol().bei(x, z) : grob(x, z));
  const wuerfel = (i, k) => { const h = Math.imul(i * 7 + k * 13 + 5, 2654435761) >>> 0; return ((h ^ (h >>> 13)) >>> 0) % 1000 / 1000; };
  const normalen = (p, nx, nz, N) => { for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) { const a = 3 * (z * nx + Math.max(0, x - 1)), b = 3 * (z * nx + Math.min(nx - 1, x + 1)), c = 3 * (Math.max(0, z - 1) * nx + x), d = 3 * (Math.min(nz - 1, z + 1) * nx + x), ax = p[b] - p[a], ay = p[b + 1] - p[a + 1], az = p[b + 2] - p[a + 2], bx = p[d] - p[c], by = p[d + 1] - p[c + 1], bz = p[d + 2] - p[c + 2]; let u = az * by - ay * bz, v = ax * bz - az * bx, w = ay * bx - ax * by; if (v < 0) { u = -u; v = -v; w = -w; } const l = Math.hypot(u, v, w) || 1, o = 3 * (z * nx + x); N[o] = u / l; N[o + 1] = v / l; N[o + 2] = w / l; } };
  const flaechen = (nx, nz) => { const I = []; for (let z = 0; z < nz - 1; z++) for (let x = 0; x < nx - 1; x++) { const a = z * nx + x; I.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1); } return I; };
  function richteEin(g) {
    g3 = g; const AV = g.AV; U = { uMaske: { value: maske }, uForm: { value: 4 }, uDunst: { value: new T.Vector3(1, 1, 1) }, uWeit: { value: 6500 }, uBild: { value: null }, uFeld: { value: new T.Vector4() }, uNah: { value: null }, uNFeld: { value: new T.Vector4(1e9, 1e9, 1, 0) } };
    const c = document.createElement("canvas"); c.width = c.height = NBILD; blatt = c.getContext("2d"); const t = new T.CanvasTexture(c); t.anisotropy = 4; t.flipY = false; U.uNah.value = t; nLage = null; nArbeit = null;
    const VERT = "in float meer; out vec3 w; out vec3 nn; out float hh; void main() { w = (modelMatrix * vec4(position, 1.)).xyz; nn = normal; hh = meer; /* Berge in der Ferne kräftiger, sonst verschwinden sie im flacher gemachten Gelände */ w.y += max(0., hh - 750.) * .5 * smoothstep(500., 6000., distance(w.xz, cameraPosition.xz)); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }";
    const nah = AV.eigen({ uniforms: U, side: T.DoubleSide }, VERT, KOPF + LUFT + BODEN + `uniform sampler2D uBild, uNah; uniform vec4 uFeld, uNFeld;
      void main() { vec2 p = w.xz / ${M}; const float r = 28.; if (belegt(p + vec2(r, r)) && belegt(p - vec2(r, r)) && belegt(p + vec2(r, -r)) && belegt(p + vec2(-r, r))) discard; vec3 f = texture(uBild, (p - uFeld.xy) / uFeld.z).rgb; vec2 q = (p - uNFeld.xy) / uNFeld.z; vec3 g = texture(uNah, q).rgb; f = mix(f, g, smoothstep(0., .03, min(min(q.x, q.y), min(1. - q.x, 1. - q.y)))); vec3 c = berg(f); fertig(c, distance(w, cameraPosition), .7); }`);
    const fern = AV.eigen({ uniforms: U, side: T.DoubleSide }, VERT, KOPF + LUFT + BODEN + `uniform vec4 uFeld;
      void main() { vec2 p = w.xz / ${M}, q = (p - uFeld.xy) / uFeld.z; if (min(min(q.x, q.y), min(1. - q.x, 1. - q.y)) > .012) discard; float wald = smoothstep(750., 950., hh) * (1. - smoothstep(1550., 1850., hh)); fertig(berg(mix(vec3(.94, .955, .90), vec3(.74, .84, .73), wald * .8)), distance(w, cameraPosition), .8); }`);
    const ding = AV.eigen({ uniforms: U, side: T.DoubleSide }, KOPF + "in vec3 farbe; out vec3 c; out vec3 w; void main() { w = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz; vec2 o = instanceMatrix[3].xz / " + M + "; c = farbe; float d = distance(w, cameraPosition); gl_Position = belegt(o) ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(w, 1.); }", LUFT + "in vec3 c; in vec3 w; void main() { float d = distance(w, cameraPosition); fertig(c, d, .75 * (1. - .85 * smoothstep(150., 700., d))); }");
    /* Wahrzeichen: alle in einem Netz, jedes verschwindet, sobald sein genaues Stück da ist */
    const stein = AV.eigen({ uniforms: U, side: T.DoubleSide }, KOPF + "in vec3 farbe; in vec2 ort; out vec3 c; out vec3 w; void main() { w = (modelMatrix * vec4(position, 1.)).xyz; c = farbe; gl_Position = belegt(ort) ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(w, 1.); }", LUFT + "in vec3 c; in vec3 w; void main() { fertig(c, distance(w, cameraPosition), .7); }");
    const netz = (nx, nz, m) => { const q = new T.BufferGeometry(); for (const [k, s] of [["position", 3], ["normal", 3], ["meer", 1]]) q.setAttribute(k, new T.BufferAttribute(new Float32Array(nx * nz * s), s)); q.setIndex(flaechen(nx, nz)); const e = new T.Mesh(q, m); e.frustumCulled = false; return e; };
    /* Dreiecke mit fester Schattierung: Tanne als Kegel, Haus mit Dach */
    const form = D => { const p = [], f = []; for (const [c, ...E] of D) for (let i = 1; i < E.length - 1; i++) for (const e of [E[0], E[i], E[i + 1]]) { p.push(...e); f.push(...c); } const q = new T.BufferGeometry(); q.setAttribute("position", new T.Float32BufferAttribute(p, 3)); q.setAttribute("farbe", new T.Float32BufferAttribute(f, 3)); return q; };
    const ring = [0, 1, 2, 3, 4].map(i => [Math.cos(i * 1.2566) * 2.1, 0.6, Math.sin(i * 1.2566) * 2.1]), baum = form(ring.map((a, i) => [[0.36 + i * 0.03, 0.6 + (i % 3) * 0.05, 0.4 + i * 0.02], a, ring[(i + 1) % 5], [0, 6.4, 0]]));
    const x = 1.35, z = 1, h = 1.7, d = 2.7, wand = [0.95, 0.93, 0.89], w2 = [0.86, 0.84, 0.81], hausform = (rot, rot2) => form([[wand, [-x, -2, z], [x, -2, z], [x, h, z], [-x, h, z]], [w2, [-x, -2, -z], [x, -2, -z], [x, h, -z], [-x, h, -z]], [w2, [x, -2, -z], [x, -2, z], [x, h, z], [x, d, 0], [x, h, -z]], [wand, [-x, -2, -z], [-x, -2, z], [-x, h, z], [-x, d, 0], [-x, h, -z]], [rot, [-x, h, z], [x, h, z], [x, d, 0], [-x, d, 0]], [rot2, [-x, h, -z], [x, h, -z], [x, d, 0], [-x, d, 0]]]);
    const viele = (q, n) => { const e = new T.InstancedMesh(q, ding, n); e.count = 0; e.frustumCulled = false; return e; };
    G = new T.Group(); G.nah = netz(ZELL + 1, ZELL + 1, nah); G.fern = netz(F.b, F.h, fern); G.baum = viele(baum, 5200); G.haus = viele(hausform([0.88, 0.45, 0.38], [0.78, 0.38, 0.33]), 4600); G.haus2 = viele(hausform([0.62, 0.62, 0.65], [0.53, 0.53, 0.57]), 2600); G.wahr = new T.Mesh(new T.BufferGeometry(), stein); G.wahr.frustumCulled = false; G.add(G.nah, G.fern, G.baum, G.haus, G.haus2, G.wahr); G.visible = false; g.s.add(G); lage = null; R0 = null;
  }
  function form(R) {
    R0 = R; const i = R.ix(...feldBei(R.n, 60000, 60000)), [mx, mz] = mitte(R.n, ...R.qr(i)), [a, b] = R.xy(i); ux = mx - 6 * a; uz = mz - 6 * b; U.uForm.value = R.n;
    const p = G.fern.geometry.attributes.position.array, h = G.fern.geometry.attributes.meer.array; for (let z = 0; z < F.h; z++) for (let s = 0; s < F.b; s++) { const o = z * F.b + s, k = karte(F.lon + s * F.dx, F.lat - z * F.dy); p[3 * o] = (k.x * 6 + ux) * M; p[3 * o + 2] = (k.y * 6 + uz) * M; h[o] = F.A[o]; p[3 * o + 1] = F.A[o] * J - 2; }
    { const P = [], C = [], O = []; for (const [i, [, art]] of R.WAHR) { const [mx, mz] = mitte(R.n, ...R.qr(i)), y = hoehe(mx, mz) * J, f = [1, 3, 5]; for (const [farbe, ...E] of vielecke(art)) { const c = f.map(k => parseInt(farbe.slice(k, k + 2), 16) / 255); for (let k = 1; k < E.length - 1; k++) for (const e of [E[0], E[k], E[k + 1]]) { P.push(e[0] + mx * M, e[1] + y, e[2] + mz * M); C.push(...c); O.push(mx, mz); } } }
      const q = new T.BufferGeometry(); q.setAttribute("position", new T.Float32BufferAttribute(P, 3)); q.setAttribute("farbe", new T.Float32BufferAttribute(C, 3)); q.setAttribute("ort", new T.Float32BufferAttribute(O, 2)); G.wahr.geometry.dispose(); G.wahr.geometry = q; }
    normalen(p, F.b, F.h, G.fern.geometry.attributes.normal.array); for (const q of Object.values(G.fern.geometry.attributes)) q.needsUpdate = true; lage = null; arbeit = null; nLage = null; nArbeit = null;
  }
  /* die nahe Landschaft um einen Punkt, in Portionen */
  function* baue(cx, cz) {
    const R = R0, X0 = cx - WEIT / 2, Z0 = cz - WEIT / 2, N = ZELL + 1, sz = WEIT / ZELL, p = new Float32Array(N * N * 3), h = new Float32Array(N * N), nn = new Float32Array(N * N * 3), B = new Uint8Array(BILD * BILD * 4), Bm = [], Hs = [], Hg = [], tr = new T.Matrix4(), dreh = new T.Quaternion(), oben = new T.Vector3(0, 1, 0), gr = new T.Vector3(), pos = new T.Vector3();
    for (let z = 0; z < N; z++) { for (let x = 0; x < N; x++) { const o = z * N + x, a = X0 + x * sz, b = Z0 + z * sz, e = hoehe(a, b) - (drin(a, b) ? hol().tief(a, b) : 0), rd = !x || !z || x === ZELL || z === ZELL; h[o] = e; p[3 * o] = a * M; p[3 * o + 1] = e * J - 0.14 - (rd ? 50 : 0); p[3 * o + 2] = b * M; } yield; }
    normalen(p, N, N, nn); yield;
    for (let z = 0; z < BILD; z++) { for (let x = 0; x < BILD; x++) { const a = X0 + ((x + 0.5) * WEIT) / BILD, b = Z0 + ((z + 0.5) * WEIT) / BILD, o = 4 * (z * BILD + x); let f = FARBE.m; if (drin(a, b)) { const i = R.ix(...feldBei(R.n, a, b)); let k = 9, g = 0, v = 0; for (let d = 0; d < R.n; d++) { const c = R.KL[i * R.n + d]; if (c && c < k) k = c; if (R.GL[i * R.n + d]) g = 1; if (R.wass(i, d)) v = 1; } f = R.nass[i] || R.N.boden[i] === 1 || v ? WASSER : g ? GLEIS : k < 4 ? STRASSE : k < 7 ? AST : FARBE[R.land(i)]; } B[o] = f[0]; B[o + 1] = f[1]; B[o + 2] = f[2]; B[o + 3] = 255; } if (z % 2) yield; }
    /* Tannen und Häuser rund um die Mitte */
    const [q0, s0] = feldBei(R.n, cx, cz); for (let s = -RUND; s <= RUND; s++) { for (let q = -RUND; q <= RUND; q++) {
      const Q = q0 + q - (R.n === 6 ? Math.round(s / 2) : 0), S = s0 + s, [mx, mz] = mitte(R.n, Q, S); if (!drin(mx, mz) || q * q + s * s > RUND * RUND) continue; const i = R.ix(Q, S), l = R.land(i); if (R.nass[i] || !"wdt".includes(l)) continue; let weg = 0; for (let d = 0; d < R.n && !weg; d++) weg = R.KL[i * R.n + d] || R.GL[i * R.n + d]; const wald = l === "w", nah = q * q + s * s < 1300, n = wald ? (weg ? 1 : 2) : weg ? 2 : (l === "t" ? 4 : 3) - (nah ? 0 : 1);
      /* Häuser wie auf den genauen Stücken: klein, locker verteilt, rote und graue Dächer */
      for (let k = 0; k < n; k++) { const L = wald ? Bm : wuerfel(i, k + 11) < 0.36 ? Hg : Hs; if (L.length >= (wald ? 5200 : L === Hg ? 2600 : 4600)) continue; const a = mx + (weg ? (wuerfel(i, k) < 0.5 ? -58 : 58) : wald ? (k ? 34 : -34) + 30 * (wuerfel(i, k) - 0.5) : (k & 1 ? 32 : -32) + 40 * (wuerfel(i, k) - 0.5)), b = mz + (weg ? (wuerfel(i, k + 3) < 0.5 ? -58 : 58) : wald ? 90 * (wuerfel(i, k + 5) - 0.5) : (k & 2 ? 32 : -32) + 40 * (wuerfel(i, k + 5) - 0.5)), u = 0.8 + wuerfel(i, k + 9) * 0.45; if (Math.abs(a - mx) > 62 || Math.abs(b - mz) > 62) continue; pos.set(a * M, hoehe(a, b) * J - 0.2, b * M); gr.set(u, u, u); dreh.setFromAxisAngle(oben, wuerfel(i, k + 7) * 3.14); L.push(tr.compose(pos, dreh, gr).toArray()); }
    } yield; }
    const A = G.nah.geometry.attributes; A.position.array.set(p); A.normal.array.set(nn); A.meer.array.set(h); for (const q of Object.values(A)) q.needsUpdate = true;
    if (U.uBild.value) U.uBild.value.dispose(); const t = new T.DataTexture(B, BILD, BILD); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; U.uBild.value = t; U.uFeld.value.set(X0, Z0, WEIT, 0);
    for (const [e, L] of [[G.baum, Bm], [G.haus, Hs], [G.haus2, Hg]]) { L.forEach((m, i) => e.instanceMatrix.array.set(m, 16 * i)); e.count = L.length; e.instanceMatrix.needsUpdate = true; } lage = [cx, cz];
  }
  /* der Boden in der Nähe mit Strassen, Gleisen und Wasser als Linien */
  function* zeichne(cx, cz) {
    const R = R0, n = R.n, c = blatt, k = NBILD / NAH, X0 = cx - NAH / 2, Z0 = cz - NAH / 2, E = ecken(n), [q0, s0] = feldBei(n, cx, cz), r = Math.ceil(NAH / 2 / (n === 6 ? 129.9 : 150)) + 1, farbe = f => `rgb(${f})`, L = []; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = farbe(FARBE.m); c.fillRect(0, 0, NBILD, NBILD); c.setTransform(k, 0, 0, k, -X0 * k, -Z0 * k); c.lineCap = "round";
    for (let s = -r; s <= r; s++) { for (let q = -r - 1; q <= r + 1; q++) { const Q = q0 + q - (n === 6 ? Math.round(s / 2) : 0), S = s0 + s, [mx, mz] = mitte(n, Q, S); if (!drin(mx, mz)) continue; const i = R.ix(Q, S), arme = []; let nass = R.nass[i] || R.N.boden[i] === 1; for (let d = 0; d < n; d++) { const b = (2 * Math.PI * R.zu(d)) / n, a = R.KL[i * n + d], g = R.GL[i * n + d]; if (a || g) arme.push([b, a, g]); else if (R.wass(i, d) && !nass) arme.push([b, 0, 0, 1]); } const l = R.land(i); if (nass || l !== "m") { c.fillStyle = farbe(nass ? WASSER : FARBE[l]); c.beginPath(); E.forEach(([x, z], j) => c[j ? "lineTo" : "moveTo"](mx + x * 1.02, mz + z * 1.02)); c.fill(); } if (arme.length) L.push([mx, mz, arme]); } yield; }
    /* zuerst alle Ränder, dann die Fahrbahnen, damit Kreuzungen offen bleiben */
    for (const [stil, breit, ja] of [[farbe(WASSER), () => 62, a => a[3]], ["#f1e2bd", a => (a[1] < 4 ? 122 : 88), a => a[1]], ["#d9d9d9", a => (a[1] < 4 ? 84 : 52), a => a[1] && a[1] < 7], ["#cbb79a", () => 48, a => a[2]], ["#8d8d92", () => 30, a => a[2]], ["#cbb79a", () => 22, a => a[2]]]) { c.strokeStyle = stil; let z = 0; for (const [mx, mz, A] of L) { const B = A.filter(ja); if (!B.length) continue; c.lineWidth = Math.max(...B.map(breit)); c.beginPath(); if (B.length === 2) { c.moveTo(mx + 75 * Math.cos(B[0][0]), mz + 75 * Math.sin(B[0][0])); c.quadraticCurveTo(mx, mz, mx + 75 * Math.cos(B[1][0]), mz + 75 * Math.sin(B[1][0])); } else for (const [b] of B) { c.moveTo(mx, mz); c.lineTo(mx + 75 * Math.cos(b), mz + 75 * Math.sin(b)); } c.stroke(); if (++z % 200 === 0) yield; } yield; }
    U.uNah.value.needsUpdate = true; U.uNFeld.value.set(X0, Z0, NAH, 0); nLage = [cx, cz];
  }
  return {
    /* Gipfel für namen.js: Welt-Lage der Stelle (x, y) in Metern der Karte, von der Kamera v aus gesehen, und ob ein Berg davorsteht */
    gipfel(x, y, v) {
      const a = x * 6 + ux, b = y * 6 + uz, hub = (h, d) => { const t = Math.max(0, Math.min(1, (d - 500) / 5500)); return Math.max(0, h - 750) * 0.5 * t * t * (3 - 2 * t); }, d = Math.hypot(a * M - v.x, b * M - v.z); let h = 0; for (let i = 0; i < 9; i++) h = Math.max(h, hoehe(a + ((i % 3) - 1) * 900, b + (Math.floor(i / 3) - 1) * 900)); const nul = -G.position.y, Y = h * J + hub(h, d) - nul; let frei = true;
      for (let i = 1; i < 26 && frei; i++) { const t = i / 27, p = v.x / M + (a - v.x / M) * t, q = v.z / M + (b - v.z / M) * t, H = hoehe(p, q); if (H * J + hub(H, d * t) - nul > v.y + (Y - v.y) * t + 2 + d * 0.004) frei = false; }
      return { x: a * M, y: Y, z: b * M, d, frei };
    },
    get an() { return an; }, get gruppe() { return G; }, get lage() { return lage; },
    /* vor jedem Bild: g Zeichnung, nul Höhe des Nullpunkts, m Flugzeug oder null */
    bild(g, nul, m) {
      const R = r(); an = !!(R && hol() && darf()); if (g.blatt) g.blatt.visible = !an; if (!W.sitz) g.wetter.kuppel.visible = an; if (!an) { if (G && g === g3) G.visible = false; return; }
      if (g !== g3) richteEin(g); if (R !== R0) form(R); const flug = m && m.userData.luft, x = flug ? m.position.x : W.x, z = flug ? m.position.z : W.z, a = m ? m.rotation.y : 0, w = flug ? 3500 : 0, zx = Math.round((x + Math.cos(a) * w) / 1500) * 1500, zz = Math.round((z - Math.sin(a) * w) / 1500) * 1500;
      if (!lage || Math.max(Math.abs(lage[0] - x), Math.abs(lage[1] - z)) > 16000) { arbeit = null; for (const q of baue(zx, zz)) void q; }
      else if (!arbeit && Math.hypot(lage[0] - zx, lage[1] - zz) > 3600) arbeit = baue(zx, zz);
      if (arbeit) { const ab = performance.now(); let q; do q = arbeit.next(); while (!q.done && performance.now() - ab < 3); if (q.done) arbeit = null; W.neu(); }
      const nx = Math.round((x + (Math.cos(a) * w) / 2) / 300) * 300, nz = Math.round((z - (Math.sin(a) * w) / 2) / 300) * 300; if (!nLage || Math.max(Math.abs(nLage[0] - x), Math.abs(nLage[1] - z)) > 6000) { nArbeit = null; for (const q of zeichne(nx, nz)) void q; } else if (!nArbeit && Math.hypot(nLage[0] - nx, nLage[1] - nz) > (flug ? 1500 : 900)) nArbeit = zeichne(nx, nz);
      if (nArbeit) { const ab = performance.now(); let q; do q = nArbeit.next(); while (!q.done && performance.now() - ab < 2); if (q.done) nArbeit = null; W.neu(); }
      const D = maske.image.data; let s = ""; for (const k of g.teile.keys()) s += k + ";"; if (s !== stand) { stand = s; D.fill(0); for (const k of g.teile.keys()) { const [u, v] = k.split(",").map(Number), f = j => ((j % MASKE) + MASKE) % MASKE; D[f(v) * MASKE + f(u)] = 255; } maske.needsUpdate = true; W.neu(); }
      G.visible = true; G.position.y = -nul; U.uDunst.value.copy(W.sitz ? g.AV.U.uDunst.value : new T.Vector3(1, 1, 1)); U.uWeit.value = 26000;
    }
  };
}
