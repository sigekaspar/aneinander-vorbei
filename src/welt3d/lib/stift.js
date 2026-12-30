/* Der Zeichenstift für die 3D-Welt, passend zur Draufsicht des Spiels (Stil D):
   weisses Papier, schwarzer Filzstift für die Konturen, farbige Schraffur, die leicht neben der Linie liegt.
   1. Jede Fläche wird im Shader als Farbstift-Schraffur gemalt; die Striche kleben am Gegenstand, nicht am Bildschirm.
   2. Ein zweiter Durchgang zieht aus Tiefe, Flächenrichtung und Farbe die Tuschelinien.
   Dazu kommt das Licht: Sonne oder Mond mit Schatten, Laternen, Scheinwerfer, Fenster, nasser Boden. */
(function () {
  const T = THREE, AV = (window.AV = window.AV || {}), Q = new URLSearchParams(AVADR.suche);
  /* ---------- Zwei Qualitätsstufen: «Handy» lässt sichtbar weg, damit es überall flüssig läuft ---------- */
  const MODI = {
    handy: { name: "Handy", q: 1, dichte: 1, schatten: 1024, samples: 0, lichter: 4, gras: 700, blumen: 100, wald: 750, steine: 130, schilf: 90, regen: 420, fern: 0.5, zwei: 0 },
    schoen: { name: "Schön", q: 2, dichte: 1.5, schatten: 2048, samples: 0, lichter: 10, gras: 6500, blumen: 800, wald: 3200, steine: 800, schilf: 380, regen: 1600, fern: 1, zwei: 1 }
  };
  AV.modus = MODI[Q.get("modus")] ? Q.get("modus") : matchMedia("(pointer:coarse)").matches || innerWidth < 700 ? "handy" : "schoen";
  AV.MODI = MODI;
  /* ---------- Zwei Farbwelten: «Ruhig» wie die bisherige Draufsicht (weisses Papier, hellgraue Strassen, schwarze Linien, rote Dächer, grüne Bäume), «Bunt» voll ausgemalt ---------- */
  AV.ruhig = Q.get("farben") !== "bunt"; if (AV.ruhig) Object.values(MODI).forEach(m => { m.gras = Math.round(m.gras * 0.3); m.blumen = Math.round(m.blumen * 0.3); });
  AV.farbwahl = () => { const g = document.getElementById("farben"); [["ruhig", "Ruhig"], ["bunt", "Bunt"]].forEach(([k, t]) => { const b = document.createElement("button"), an = (k === "ruhig") === AV.ruhig; b.textContent = t; b.classList.toggle("an", an); b.setAttribute("aria-pressed", an); b.onclick = () => { if (an) return; const q = new URLSearchParams(AVADR.suche); q.set("farben", k); AVADR.suche = "?" + q; AV.farbNeu = 1; document.querySelector("#modus .an").click(); }; g.append(b); }); };
  /* Auf den drei grossen Plätzen brennen mehr Lampen; beim Flugplatz liegt das Lichtraster weiter hinten */
  const PLATZ = new URLSearchParams(AVADR.suche).get("platz"); if (PLATZ) MODI.schoen.lichter = 18; AV.LZ = { flugplatz: 92, kachel: 112, schwabibunz: 112, wabe: 72 }[PLATZ] || 64;
  const QU = (AV.QU = MODI[AV.modus]), L = QU.lichter;

  /* ---------- Strich-Vorlage: einmal gezeichnet, überall verwendet ----------
     Rot = breiter Filzstift, Grün = feine Schattenstriche, Blau = Kreuzschraffur */
  const zufall = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const N = 512;
  const striche = (seed, n, steig, breit, deck, lang) => {
    const c = document.createElement("canvas"); c.width = c.height = N;
    const x = c.getContext("2d", { willReadFrequently: true }), r = zufall(seed);
    x.fillStyle = "#000"; x.fillRect(0, 0, N, N); x.lineCap = "round"; x.lineJoin = "round";
    for (let k = 0; k < n; k++) {
      const y0 = (k * N) / n, schritte = lang ? 1 : 2;
      for (let s = 0; s < schritte; s++) {
        const a = r() * N, l = lang ? N * (0.97 + r() * 0.02) : N * (0.36 + r() * 0.16), b = breit * (0.8 + r() * 0.4), w = (r() - 0.5) * 3.5, w2 = (r() - 0.5) * 3.5, dy = (r() - 0.5) * 2.4;
        x.strokeStyle = `rgba(255,255,255,${deck * (0.8 + r() * 0.2)})`; x.lineWidth = b;
        const p = u => [a + u * l, y0 + dy + steig * (a + u * l)];
        for (let i = -2; i <= 2; i++) for (let j = -3; j <= 3; j++) {
          const A = p(0), B = p(0.33), C = p(0.66), D = p(1), X = i * N, Y = j * N;
          x.beginPath(); x.moveTo(A[0] + X, A[1] + Y); x.bezierCurveTo(B[0] + X, B[1] + Y + w, C[0] + X, C[1] + Y + w2, D[0] + X, D[1] + Y); x.stroke();
        }
      }
    }
    return x.getImageData(0, 0, N, N).data;
  };
  const strichTex = () => {
    const a = striche(3, 24, -5 / 6, 14.5, 0.95, false), b = striche(8, 36, -5 / 6, 3.6, 0.95, false), c = striche(5, 30, 6 / 5, 3.4, 0.95, false), d = new Uint8Array(N * N * 4);
    for (let i = 0; i < N * N * 4; i += 4) { d[i] = a[i]; d[i + 1] = b[i]; d[i + 2] = c[i]; d[i + 3] = 255; }
    const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = AV.modus === "handy" ? 2 : 4; t.needsUpdate = true; return t;
  };
  /* Weiches Rauschen, kachelbar: R grob, G fein, B Papierfaser */
  const rauschTex = () => {
    const n = 256, d = new Uint8Array(n * n * 4), r = zufall(17), feld = k => { const g = Array.from({ length: k * k }, r); return (x, y) => { const u = (x / n) * k, v = (y / n) * k, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, f = a * a * (3 - 2 * a), h = b * b * (3 - 2 * b), w = (p, q) => g[(q % k) * k + (p % k)]; return (w(i, j) * (1 - f) + w(i + 1, j) * f) * (1 - h) + (w(i, j + 1) * (1 - f) + w(i + 1, j + 1) * f) * h; }; };
    const a = feld(8), b = feld(16), c = feld(32), e = feld(64), f = feld(13), h = feld(27);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; d[i] = 255 * (a(x, y) * 0.55 + b(x, y) * 0.3 + c(x, y) * 0.15); d[i + 1] = 255 * (f(x, y) * 0.6 + h(x, y) * 0.4); d[i + 2] = 255 * (e(x, y) * 0.45 + r() * 0.55); d[i + 3] = 255; }
    const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  };

  /* ---------- Gemeinsame Werte für alle Stifte ---------- */
  const U = (AV.U = {
    uH: { value: strichTex() }, uR: { value: rauschTex() }, uPx: { value: 0.001 }, uZeit: { value: 0 },
    uAmb: { value: new T.Vector3(0.8, 0.82, 0.86) }, uDirF: { value: new T.Vector3(0.26, 0.23, 0.17) }, uDirekt: { value: 1 }, uSonne: { value: new T.Vector3(0.5, 0.62, 0.55).normalize() },
    uNacht: { value: 0 }, uNass: { value: 0 }, uDunst: { value: new T.Vector3(0.9, 0.95, 0.98) }, uNebel: { value: 1 / 900 }, uHimmel: { value: new T.Vector3(0.6, 0.8, 1) },
    uLn: { value: 0 }, 
    /* Guckloch: Was in der Übersicht zwischen der Kamera und jemandem steht, wird dort nicht gezeichnet. xyz = Ort, w = Halbmesser */
    uGuck: { value: [0, 1, 2, 3].map(() => new T.Vector4()) }, uGuckN: { value: 0 },
    nahWeg: { value: 0 }, uSchS: { value: null }, uSchD: { value: null }, uMS: { value: new T.Matrix4() }, uMD: { value: new T.Matrix4() },
    /* Lichtgitter: welche Lampe reicht in welches Feld (4 × 4 m)? So rechnet jeder Punkt nur mit den Lampen in seiner Nähe */
    uLm: { value: (() => { const t = new T.DataTexture(new Uint8Array(64 * 32 * 4), 64, 32); t.needsUpdate = true; return t; })() }
  });
  AV.nahWeg = U.nahWeg;
  AV.LAMPEN = { d: new Float32Array(L * 12), b: null, lade(R) { const g = R.getContext(), B = g.UNIFORM_BUFFER; if (!this.b) { this.b = g.createBuffer(); g.bindBuffer(B, this.b); g.bufferData(B, this.d, g.DYNAMIC_DRAW); g.bindBufferBase(B, 0, this.b); } else { g.bindBuffer(B, this.b); g.bufferSubData(B, 0, this.d); } } };

  const KOPF = `
#define LICHTER ${L}
layout(location = 1) out highp vec4 gInfo;
uniform sampler2D uH, uR;
uniform float uPx, uZeit, uDirekt, uNacht, uNass, uNebel, nahWeg;
uniform vec3 uAmb, uDirF, uSonne, uDunst, uHimmel;
uniform int uLn;
#ifdef GUCK
uniform vec4 uGuck[4]; uniform int uGuckN;
#endif
uniform sampler2D uLm;
/* Lampen stehen in einem gemeinsamen Block (Ort+Reichweite, Richtung+Öffnung, Farbe): einmal pro Bild geladen statt für jedes Material neu */
layout(std140) uniform Lampen { highp vec4 uLt[LICHTER * 3]; };
#define LP(i) uLt[i]
#define LD(i) uLt[LICHTER + i]
#define LC(i) uLt[LICHTER * 2 + i].rgb
uniform highp sampler2DShadow uSchS, uSchD; uniform mat4 uMS, uMD;
varying vec3 vOrt; varying vec3 vON; varying vec3 vW;
#if ART == 10
varying vec4 vArt;
#endif
const vec3 PAPIER = vec3(.994, .988, .970);
float hell(vec3 c) { return dot(c, vec3(.30, .59, .11)); }
#ifdef RUHIG
/* Farben der bisherigen Draufsicht. c = Farbe der Fläche, art = Sorte, w = Deckkraft (Laub 0.45, Halme 0.8), oben = Fläche schaut nach oben */
vec3 ruhigeFarbe(vec3 c, int art, float w, float oben) {
  float ho = max(c.r, max(c.g, c.b)), ti = min(c.r, min(c.g, c.b)), s = (ho - ti) / max(ho, .001), h = hell(c); bool gruen = c.g >= ho - .001 && s > .12, rot = c.r >= ho - .001 && s > .34 && c.g < c.r * .72;
  if (art >= 3 && art != 5) return c;
  if (abs(w - .45) < .02 || abs(w - .42) < .01 || abs(w - .80) < .01) return gruen ? mix(vec3(.18, .545, .29), vec3(.27, .78, .43), smoothstep(.20, .62, h)) : mix(vec3(h), c, .75);
  if (oben > .9 && vW.y < .10 && vW.y > -.2 && s < .06 && h > .9 && art == 0) return vec3(.13);
  if (gruen) return mix(vec3(1.), vec3(.75, .92, .66), smoothstep(.5, 1., s) * .5);
  vec3 g = mix(vec3(h), c, s > .55 ? .82 : .30); return s > .55 ? g : 1. - (1. - g) * .72;
}
#endif
/* Striche in der Ebene p (Meter). Die Strichbreite bleibt auf dem Blatt etwa gleich, darum wechselt die Vorlage mit dem Abstand */
/* Zwei Vorlagen wechseln sich ab: jede ändert ihre Grösse nur, während sie unsichtbar ist. So genügt der schnelle Textur-Zugriff */
vec4 striche(vec2 p, float dist) {
  float l = log2(max(dist * uPx * 300., .02)), m = smoothstep(.2, .8, 1. - abs(fract(l * .5) * 2. - 1.));
  return mix(texture(uH, p * exp2(-2. * floor((l + 1.) * .5))), texture(uH, p * exp2(-2. * floor(l * .5) - 1.)), m);
}
/* Schatten: ruhende Dinge (selten neu gezeichnet) und bewegte Dinge (jedes Bild) liegen auf getrennten Karten */
float schattenwurf(vec3 p) {
  vec3 a = (uMS * vec4(p, 1.)).xyz, b = (uMD * vec4(p, 1.)).xyz; float s = 1.;
  if (all(greaterThan(a, vec3(0.))) && all(lessThan(a, vec3(1.)))) {
    ${QU.zwei ? "vec2 t = .8 / vec2(textureSize(uSchS, 0)); s = .25 * (texture(uSchS, a + vec3(t.x, t.y * .4, 0.)) + texture(uSchS, a + vec3(-t.x * .4, t.y, 0.)) + texture(uSchS, a + vec3(-t.x, -t.y * .4, 0.)) + texture(uSchS, a + vec3(t.x * .4, -t.y, 0.)));" : "s = texture(uSchS, a);"}
  }
  if (all(greaterThan(b, vec3(0.))) && all(lessThan(b, vec3(1.)))) s = min(s, texture(uSchD, b));
  return s;
}
float hz(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
/* Ringe von Regentropfen */
float ringe(vec2 p, float mass) {
  float s = 0.;
  for (int k = 0; k < 2; k++) { vec2 q = p * mass + float(k) * 7.31, z = floor(q); float h = hz(z + float(k)), t = fract(uZeit * .9 + h); vec2 m = vec2(.5) + (vec2(hz(z + 3.1), hz(z + 9.7)) - .5) * .3; float d = abs(length(fract(q) - m) - t * .34); s += (1. - smoothstep(.015, .045, d)) * (1. - t); }
  return s;
}
`;
  const MALEN = `
  float dist = length(vViewPosition);
  #ifdef NAHWEG
  float nahT = dist < nahWeg ? smoothstep(nahWeg * .72, nahWeg, dist) : 1.;
  if (nahT < 1. && fract((gl_FragCoord.x * .8 + gl_FragCoord.y) / 15. + (texture(uR, gl_FragCoord.xy / 300.).r - .5) * .5) > nahT * .98) discard;
  #endif
  #ifdef GUCK
  float guT = 1.;
  for (int i = 0; i < uGuckN; i++) {
    vec3 gq = vW - uGuck[i].xyz, gd = cameraPosition - uGuck[i].xyz; float gl = length(gd); gd /= gl; float gt = dot(gq, gd);
    if (gt > uGuck[i].w * .7 && gt < gl) guT = min(guT, smoothstep(uGuck[i].w * .7, uGuck[i].w, length(gq - gd * gt)));
  }
  guT = max(guT, 1. - smoothstep(.35, .6, vW.y));
  if (guT < 1. && fract((gl_FragCoord.x * .8 + gl_FragCoord.y) / 15. + (texture(uR, gl_FragCoord.xy / 300.).r - .5) * .5) > guT * .98) discard;
  #endif
  vec3 af = pow(max(farbe, vec3(0.)), vec3(.4545));
  #if ART == 10
  int art = int(vArt.x * 16. + .5); float waschW = vArt.y, tuscheW = vArt.z;
  #else
  const int art = ART; float waschW = WASCH, tuscheW = TUSCHE;
  #endif
  #ifdef RUHIG
  #if ART == 10 /* Fahrzeuge (0) und Leute (0.7) behalten ihre Farben */
  if (vArt.w > .85) af = ruhigeFarbe(af, art, waschW, vON.y); else
  #elif defined(STOFF)
  { vec3 gf = pow(max(vColor.rgb, vec3(0.)), vec3(.4545)); float li = clamp(hell(af) / max(hell(gf), .01), 0., 1.), ho = max(gf.r, max(gf.g, gf.b)), sa = (ho - min(gf.r, min(gf.g, gf.b))) / max(ho, .001), h = hell(gf);
    #if STOFF == 1 /* Strasse und Trottoir */
    af = vec3(h > .86 ? 1. : h > .79 ? .955 : .925) * mix(1., li, .6);
    #elif STOFF == 2 /* Wiese: weisses Papier mit einzelnen Grasbüscheln */
    af = gf.g >= ho - .001 && sa > .12 ? mix(vec3(.50, .70, .42), vec3(1.), smoothstep(.55, .97, li)) : mix(vec3(1.), gf, gf.b > gf.r ? 1. : .38);
    #elif STOFF == 3 /* Dach */
    af = (sa > .3 ? vec3(1., .353, .306) : vec3(.80)) * li;
    #elif STOFF == 4 /* Putz */
    af = mix(vec3(1.), gf, .14) * li;
    #else /* Holz, Stein */
    af = (1. - (1. - mix(vec3(h), gf, .42)) * .62) * li;
    #endif
  }
  #elif ART == 0
  af = ruhigeFarbe(af, 0, waschW, vON.y);
  #endif
  #endif
  #if !defined(RUHIG)
  af = clamp(mix(vec3(hell(af)), af, 1.32) * 1.05, 0., 1.);
  #elif ART == 10
  af = clamp(mix(vec3(hell(af)), af, 1.2) * 1.03, 0., 1.);
  #endif
  /* Von weitem treten Fahrzeuge hervor: volle Tusche und kräftige Farbe, der Rest wird zarter */
  float weg = smoothstep(45., 150., dist);
  #if ART == 10
  if (vArt.w < .5) { waschW = mix(waschW, .96, weg); af = clamp(mix(vec3(hell(af)), af, 1. + .22 * weg), 0., 1.); }
  #endif
  if (art < 3 || art == 11) af = .10 + .90 * af;
  vec3 nW = normalize(inverseTransformDirection(normal, viewMatrix));
  vec3 aug = normalize(vW - cameraPosition);
  float rel = clamp(reflectedLight.directDiffuse.r, 0., 1.);
  if (rel > .01 && uDirekt > .01) rel *= schattenwurf(vW + nW * .035);
  /* Lampen */
  vec3 lok = vec3(0.), spieg = vec3(0.);
  #if ART == 5
  float eben = smoothstep(.85, .95, nW.y) * uNass;
  vec3 rv = reflect(aug, normalize(vec3((texture(uR, vW.xz * .9 + uZeit * .11).rg - .5) * .10, 1.).xzy));
  #endif
  ivec2 lz = ivec2(floor((vW.xz + vec2(128., ${AV.LZ}.)) * .25)); uint lm = 0u;
  if (uLn > 0 && lz.x >= 0 && lz.y >= 0 && lz.x < 64 && lz.y < 32) { uvec3 lb = uvec3(texelFetch(uLm, lz, 0).rgb * 255. + .5); lm = lb.r | (lb.g << 8) | (lb.b << 16); }
  for (int i = 0; i < LICHTER; i++) {
    uint lr = lm >> uint(i); if (lr == 0u) break; if ((lr & 1u) == 0u) continue;
    vec4 lp = LP(i); vec3 d = lp.xyz - vW; float q = length(d); d /= max(q, .001);
    if (q < lp.w) { float k = 1. - q / lp.w; k *= k; vec4 ld = LD(i); float c = ld.w < -1.5 ? 1. : smoothstep(ld.w, ld.w + .16, dot(-d, ld.xyz)); lok += LC(i) * (k * c * (.22 + .78 * max(dot(nW, d), 0.))); }
  }
  #if ART == 5
  if (eben > .01) for (int i = 0; i < LICHTER; i++) {
    if (i >= uLn) break;
    vec3 d = LP(i).xyz - vW; float q = length(d); d /= max(q, .001);
    if (q < 70.) { float a = max(dot(normalize(rv.xz + 1e-4), normalize(d.xz + 1e-4)), 0.); a *= a; a *= a; a *= a; a *= a; a *= a; a *= a; spieg += LC(i) * (a * exp(-abs(rv.y - d.y) * 4.) * eben * (1. - q / 70.)); }
  }
  #endif
  float lokH = hell(lok);
  /* Schatten entstehen durch zusätzliche Striche, nicht durch Grau */
  float schatt = max((1. - smoothstep(.03, .55, rel)) * uDirekt * .92, .42 * (.5 - .5 * nW.y));
  schatt = clamp(schatt - lokH * .8, 0., 1.);
  vec3 bn = abs(vON);
  vec2 pl = bn.y >= max(bn.x, bn.z) ? vOrt.xz : (bn.x > bn.z ? vOrt.zy : vOrt.xy);
  vec4 st = striche(pl, dist);
  vec3 dun = af * vec3(.52, .55, .68);
  float info = hell(af), tusche = tuscheW, deckt = 1.;
  vec3 licht = min((uAmb + uDirF * rel) * (1. - .5 * uNacht * min(lokH, 1.)) + lok, vec3(1.45));
  vec3 c;
  #if ART == 7
    /* Wasser: helles Blau mit geschwungenen Strichen wie auf der Karte */
    vec2 w = vW.xz; float bogen = sin(w.x * .42 + sin(w.y * .13) * 2.) * .34 + (texture(uR, w * .012 + uZeit * .004).r - .5) * 3.;
    float gr = exp2(floor(max(0., log2(dist / 26.)))), z = (w.y + bogen * gr) / (1.15 * gr) - uZeit * .10 / gr, id = floor(z);
    float lueck = texture(uR, vec2(w.x * .021 / gr + id * .37, id * .173)).r;
    float brt = fwidth(z), strich = (1. - smoothstep(.055, .055 + max(brt, .02) * 1.4, abs(fract(z) - .5))) * smoothstep(.47, .52, lueck) * (1. - smoothstep(.25, .7, brt));
    vec3 seicht = mix(vec3(.80, .93, .985), vec3(.60, .83, .95), smoothstep(16., 60., w.y));
    c = mix(seicht, vec3(.55, .80, .94), st.r * .35);
    vec3 rr = reflect(aug, normalize(vec3((texture(uR, w * .05 + uZeit * .02).rg - .5) * .5, 1.).xzy));
    float fr = pow(1. - max(-aug.y, 0.), 3.);
    c = mix(c, uHimmel, fr * .45);
    #ifdef RUHIG
    c = mix(vec3(.70, .875, 1.), vec3(.56, .816, 1.), st.r * .6); c = mix(c, vec3(.23, .60, .82), strich * .55);
    #else
    c = mix(c, vec3(.16, .52, .74), strich * .9);
    #endif
    c = mix(c, vec3(.20, .50, .72), st.g * schatt * .8);
    float gl = smoothstep(.955, .985, dot(rr, uSonne)) * uDirekt;
    c = mix(c * licht, vec3(1., .99, .93) * mix(1., .75, uNacht), gl * .85);
    if (uNass > .02 && dist < 70.) c = mix(c, vec3(1.) * max(licht, vec3(.5)), clamp(ringe(w, 1.1), 0., 1.) * uNass * .8 * (1. - dist / 70.));
    if (uNacht > .04 || uNass > .3) for (int i = 0; i < LICHTER; i++) { if (i >= uLn) break; vec3 d = LP(i).xyz - vW; float q = length(d); if (q > 90.) continue; d /= q; float a = max(dot(normalize(rr.xz + 1e-4), normalize(d.xz)), 0.); a = pow(a, 40.); c += LC(i) * a * exp(-abs(rr.y - d.y) * 5.) * .30 * (1. - q / 90.); }
    info = .8;
  #elif ART == 3
    /* Glas: hauchblau mit weissen Glanzstrichen */
    vec3 R = reflect(aug, nW);
    float bl = smoothstep(.72, .80, sin((R.x * 1.1 + R.y * 1.6 + R.z * .7) * 6.3));
    c = mix(af * vec3(.86, .95, 1.), vec3(1.), bl * .85) * mix(licht, vec3(1.), .25 * (1. - uNacht));
    deckt = opacity + bl * .26 * (1. - .6 * uNacht) + clamp(lokH, 0., 1.) * .12;
    if (uNass > .05 && dist < 9.) { vec2 q = pl * 40., zl = floor(q); float h = hz(zl), gr = .10 + .22 * fract(h * 7.3), tr = length(fract(q) - .5 - (vec2(h, fract(h * 13.7)) - .5) * .35); float da = step(fract(h * 3.1 + floor(uZeit * .35 + h * 5.) * .37), .26) * uNass; float ring = smoothstep(gr, gr - .06, tr); c = mix(c, mix(vec3(.45, .55, .66), vec3(1.), smoothstep(gr * .85, gr * .3, tr)) * max(licht, vec3(.35)), ring * da); deckt = max(deckt, ring * da * .55); }
    info = 0.; tusche = 0.;
  #elif ART == 9
    c = mix(af, mix(PAPIER, af, .9 + .1 * st.r), .5) * mix(licht, vec3(1.), LEUCHT);
    c = mix(c, c * .72, st.g * schatt * (1. - LEUCHT));
    deckt = diffuseColor.a; if (deckt < .99) tusche = 0.;
  #else
  if (art == 4) {
    c = mix(af, min(af * 1.25, vec3(1.)), uNacht); tusche *= .8;
  } else if (art == 8) {
    /* Zimmer hinter dem Fenster: abends geht in vielen das Licht an */
    float zi = fract((farbe.g / max(farbe.r, .001)) * 17.31 + (farbe.b / max(farbe.r, .001)) * 9.7), an = zi < .3 ? 0. : smoothstep(zi * .7, zi * .7 + .08, max(uNacht, uNass * .38));
    c = mix(mix(PAPIER, af, .55 + .45 * st.r) * (1. - .3 * st.g) * licht, vec3(1., .84, .46) * (.72 + .28 * st.r + .1 * af), an);
  } else if (art == 11) {
    /* Haut, Augen, Lippen: weich ausgemalt statt schraffiert, damit Gesichter klar lesbar bleiben. Schatten in zwei Tönen mit Handkante */
    bool haut = waschW < .97; vec3 t1 = haut ? vec3(.94, .86, .86) : vec3(.93, .94, .97), t2 = haut ? vec3(.92, .83, .83) : vec3(.95, .95, .97); if (haut) af = mix(vec3(hell(af)), af, .80) * 1.05;
    float kante = (st.r - .5) * .16, unten = -nW.y * .75 + (1. - abs(dot(nW, aug))) * .42;
    c = mix(af, mix(PAPIER, af, .82), (1. - st.r) * (haut ? .5 : 0.));
    c *= mix(vec3(1.), t1, smoothstep(.30, .62, schatt + kante));
    c *= mix(vec3(1.), t2, smoothstep(.26, .46, unten + kante));
    if (haut) { c = mix(c, c * vec3(.80, .66, .64), st.g * smoothstep(.62, .95, schatt + max(unten, 0.) * .45) * .5); c = mix(c, min(c * 1.12 + .04, vec3(1.)), smoothstep(.62, .85, rel) * uDirekt * .6); }
    c *= licht;
  } else {
    vec3 wasch = mix(PAPIER, af, waschW + (1. - waschW) * .75 * smoothstep(.55, .15, hell(af)));
    c = mix(wasch, af, st.r * .92);
    c = mix(c, dun, st.g * smoothstep(.12, .5, schatt) * .78);
    c = mix(c, dun * .82, st.b * smoothstep(.55, .95, schatt) * .62);
    c *= 1. - .10 * schatt;
    if (art == 1) {
      vec3 R = reflect(aug, nW);
      float gl = smoothstep(.90, .93, dot(R, uSonne)) * uDirekt * step(.15, rel);
      gl = max(gl, smoothstep(.80, .84, sin((R.y * 2.2 + R.x * .6) * 4.4)) * .34 * smoothstep(.1, .5, R.y));
      c = mix(c, vec3(1.), gl * .92);
    } else if (art == 2) {
      vec3 R = reflect(aug, nW);
      c = mix(c * .82, mix(vec3(1.), af, .35), smoothstep(-.02, .08, R.y) * (1. - smoothstep(.45, .6, R.y)) * .85);
      c = mix(c, vec3(1.), smoothstep(.9, .93, dot(R, uSonne)) * uDirekt);
      c = mix(c, af * .4, (1. - smoothstep(.03, .10, abs(R.y + .09))) * .6);
    }
    #if ART == 5
      float pf = smoothstep(.60, .66, texture(uR, vW.xz * .045).r) * eben;
      c = mix(c, c * vec3(.70, .74, .82), eben * .85);
      c *= licht;
      vec3 sp = mix(uHimmel, vec3(1.), st.r * .25) * (.6 + .4 * min(hell(licht), 1.));
      c = mix(c, sp, eben * .16 + pf * .62 * smoothstep(0., .5, 1. + aug.y));
      if (eben > .02 && dist < 60.) c = mix(c, vec3(1.) * max(licht, vec3(.45)), clamp(ringe(vW.xz, 1.7), 0., 1.) * eben * .75 * (1. - dist / 60.));
      c += spieg * (.55 + .35 * st.r);
      licht = vec3(1.);
    #endif
    c *= licht;
  }
  #endif
  float ueber = max(c.r, max(c.g, c.b)); if (ueber > 1.) c = mix(c / ueber, vec3(1.), min((ueber - 1.) * .55, .6));
  float neb = 1. - exp(-pow(dist * uNebel, 1.6));
  c = mix(c, uDunst, neb * NEBEL);
  gl_FragColor = vec4(c, clamp(deckt, 0., 1.));
  #if ART == 3
  gInfo = vec4(0.);
  #else
  #ifdef NAHWEG
  tusche *= step(.999, nahT);
  #endif
  #ifdef GUCK
  tusche *= step(.999, guT);
  #endif
  gInfo = vec4(normalize(normal).xy * .5 + .5, info, tusche * (1. - neb * .7 * NEBEL));
  #endif
`;
  /* Aus einem Lambert-Material wird ein Farbstift. art: 0 matt, 1 Lack, 2 Metall, 3 Glas, 4 Lampe, 5 Boden (kann nass sein), 7 Wasser, 8 Zimmer, 9 Bild */
  AV.farbstift = (o = {}, art = 0, p = {}) => {
    const f = v => Number(v).toFixed(3), m = new T.MeshLambertMaterial(Object.assign({ vertexColors: true, side: T.DoubleSide }, o));
    m.defines = { ART: art, TUSCHE: f(p.tusche ?? 1), WASCH: f(p.wasch ?? 0.5), LEUCHT: f(p.leucht ?? 0), NEBEL: f(p.nebel ?? 1) };
    if (p.nah) m.defines.NAHWEG = 1; if (AV.ruhig) m.defines.RUHIG = 1; if (p.stoff) m.defines.STOFF = p.stoff;
    m.toneMapped = false; m.fog = false;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vOrt; varying vec3 vON; varying vec3 vW;" + (art === 10 ? "\nattribute vec4 art; varying vec4 vArt;" : ""))
        .replace("#include <project_vertex>", `#include <project_vertex>
        vec4 wOrt = vec4(transformed, 1.); vOrt = position; vON = normal;
        #ifdef USE_INSTANCING
        wOrt = instanceMatrix * wOrt; vOrt = wOrt.xyz; vON = mat3(instanceMatrix) * normal;
        #endif
        vW = (modelMatrix * wOrt).xyz;` + (art === 10 ? "\nvArt = art;" : ""));
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\n" + KOPF)
        .replace("#include <lights_lambert_fragment>", "vec3 farbe = diffuseColor.rgb; diffuseColor.rgb = vec3(1.);\n#include <lights_lambert_fragment>")
        .replace("#include <opaque_fragment>", MALEN)
        .replace("#include <tonemapping_fragment>", "").replace("#include <colorspace_fragment>", "").replace("#include <fog_fragment>", "").replace("#include <dithering_fragment>", "");
    };
    return m;
  };
  /* Häuser, Bäume und andere hohe Dinge unter wurzel bekommen das Guckloch. Boden, Wasser und Gras nicht: dort kostet es nur Zeit.
     guckt(liste) mit [{ x, y, z, r }] sagt jedes Bild, wen man sehen soll (höchstens vier) */
  AV.guckloch = (wurzel, nicht = new Set()) => {
    const neu = new Map(), k = new T.Box3();
    const geh = o => {
      if (nicht.has(o)) return;
      o.children.forEach(geh);
      const m = o.material; if (!o.isMesh || o.isSkinnedMesh || !m || !m.defines || m.defines.ART === undefined || m.defines.ART === 5 || m.defines.ART === 7 || m === AV.M.halm) return;
      if (!o.isInstancedMesh) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); if (k.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).max.y < 1.2) return; }
      if (!neu.has(m)) { const c = m.clone(); c.defines = { ...m.defines, GUCK: 1 }; c.onBeforeCompile = m.onBeforeCompile; c.toneMapped = false; c.fog = false; neu.set(m, c); }
      o.material = neu.get(m);
    };
    geh(wurzel);
  };
  AV.guckt = l => { U.uGuckN.value = Math.min(4, l.length); l.slice(0, 4).forEach((p, i) => U.uGuck.value[i].set(p.x, p.y, p.z, p.r)); };
  /* Eigene Shader schreiben ebenfalls in beide Blätter (Farbe und Angaben für die Tusche) */
  AV.eigen = (o, vert, frag) => new T.ShaderMaterial(Object.assign({ glslVersion: T.GLSL3, vertexShader: vert, fragmentShader: "layout(location = 0) out highp vec4 aus;\nlayout(location = 1) out highp vec4 gInfo;\n" + frag, toneMapped: false }, o));

  /* ---------- Schattenkarten: Ebene 1 = ruhend, Ebene 2 = bewegt ---------- */
  AV.schatten = function (R, S) {
    const karte = n => { const z = new T.WebGLRenderTarget(n, n, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }), t = new T.DepthTexture(n, n, T.UnsignedIntType); t.compareFunction = T.LessEqualCompare; t.minFilter = t.magFilter = T.LinearFilter; z.depthTexture = t; return z; };
    const st = karte(QU.schatten), dy = karte(AV.modus === "handy" ? 512 : 1024), cS = new T.OrthographicCamera(-1, 1, 1, -1, 1, 420), cD = cS.clone(), tiefe = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide }), mitte = new T.Vector3(), alt = { d: 0, r: new T.Vector3(), x: 1e9, z: 1e9 }, ri = new T.Vector3(), bias = new T.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.4996, 0, 0, 0, 1);
    cS.layers.set(1); cD.layers.set(2);
    U.uSchS.value = st.depthTexture; U.uSchD.value = dy.depthTexture;
    const stelle = (c, d, m, mat) => { c.left = c.bottom = -d; c.right = c.top = d; c.updateProjectionMatrix(); c.position.copy(m).addScaledVector(ri, 190); c.lookAt(m); c.updateMatrixWorld(); mat.value.copy(bias).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse.copy(c.matrixWorld).invert()); };
    const zeichne = (z, c) => { AV.sparen.kamera(c, z.width); S.overrideMaterial = tiefe; R.setRenderTarget(z); R.render(S, c); S.overrideMaterial = null; };
    let takt = 0;
    /* Lichter auf allen Ebenen: sonst meint three.js nach jeder Schattenkarte, die Beleuchtung habe geändert, und prüft alle Materialien neu */
    let lichter = 0; const alleEbenen = () => { let n = 0; S.traverse(o => { if (o.isLight) { o.layers.enableAll(); n++; } }); lichter = n; };
    return {
      neu() { alt.d = 0; },
      male(ziel, dRoh, richtung) {
        if (!lichter) alleEbenen(); if (U.uDirekt.value < 0.012) return; /* bei Regen und Dunkelheit gibt es keine harten Schatten */
        const d = Math.pow(1.25, Math.ceil(Math.log(dRoh) / Math.log(1.25) - 0.05)), sch = d * 0.3, x = Math.round(ziel.x / sch) * sch, z = Math.round(ziel.z / sch) * sch;
        let ruhig = alt.d === d && alt.x === x && alt.z === z;
        if (alt.r.dot(richtung) < 0.99994) { alt.r.copy(richtung); ruhig = false; }
        ri.copy(alt.r);
        if (!ruhig) { alt.d = d; alt.x = x; alt.z = z; mitte.set(x, 0, z); stelle(cS, d * 1.15, mitte, U.uMS); zeichne(st, cS); }
        if (AV.modus === "handy" && ruhig && takt++ % 3) return; /* bewegte Schatten auf dem Handy nur jedes dritte Bild */
        const p = (2 * d) / dy.width * 4; mitte.set(Math.round(ziel.x / p) * p, 0, Math.round(ziel.z / p) * p); stelle(cD, d, mitte, U.uMD); zeichne(dy, cD);
      }
    };
  };

  /* ---------- Zweiter Durchgang: Tusche und Papier ---------- */
  AV.tusche = function (R) {
    const ziel = new T.WebGLMultipleRenderTargets(4, 4, 2, { samples: QU.samples, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
    ziel.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
    ziel.texture[1].minFilter = ziel.texture[1].magFilter = T.LinearFilter;
    const u = { tC: { value: ziel.texture[0] }, tG: { value: ziel.texture[1] }, tD: { value: ziel.depthTexture }, uR: U.uR, px: { value: new T.Vector2() }, dpr: { value: 1 }, nah: { value: 0.1 }, fern: { value: 1000 }, uNacht: U.uNacht };
    const mat = new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: "out vec2 uvv; void main() { uvv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: `
      precision highp sampler2D;
      in vec2 uvv; out highp vec4 aus;
      uniform sampler2D tC, tG, tD, uR; uniform vec2 px; uniform float dpr, nah, fern, uNacht;
      float tief(vec2 p) { return nah * fern / (fern - texture(tD, p).r * (fern - nah)); }
      float weit;
      float strich(vec2 p) {
        float d0 = tief(p), w = dpr * mix(1.05, .62, smoothstep(6., 90., d0));
        vec2 dx = vec2(px.x * w, 0.), dy = vec2(0., px.y * w);
        vec2 q = (floor(p / px) + .5) * px, ex = vec2(px.x, 0.) * max(1., floor(w + .5)), ey = vec2(0., px.y) * max(1., floor(w + .5)); d0 = tief(q);
        float a = tief(q - ex), b = tief(q + ex), c = tief(q - ey), d = tief(q + ey);
        vec4 g0 = texture(tG, p), ga = texture(tG, p - dx), gb = texture(tG, p + dx), gc = texture(tG, p - dy), gd = texture(tG, p + dy);
        float n = min(min(a, b), min(c, min(d, d0))); weit = n;
        float k = d0 == n ? g0.a : a == n ? ga.a : b == n ? gb.a : c == n ? gc.a : gd.a;
        float eD = smoothstep(.010, .032, max(abs(1. / a + 1. / b - 2. / d0), abs(1. / c + 1. / d - 2. / d0)) * n);
        float eN = smoothstep(.22, .62, length(ga.xy - gb.xy) + length(gc.xy - gd.xy));
        float eF = smoothstep(.07, .20, abs(ga.z - gb.z) + abs(gc.z - gd.z));
        return max(eD * k, max(eN * .9, eF * .78) * min(k, max(g0.a, max(ga.a, gc.a))));
      }
      void main() {
        vec2 blatt = gl_FragCoord.xy / dpr;
        vec2 zit = texture(uR, blatt / 640.).rg - .5;
        /* die Hand zittert ein wenig */
        vec2 p = uvv + zit * 5.5 * px * dpr;
        ${QU.zwei ? "float e = (strich(p + vec2(.33, .16) * px) + strich(p - vec2(.33, .16) * px)) * .5;" : "float e = strich(p);"}
        e *= mix(1., .5, smoothstep(140., 480., weit)) * (.86 + zit.x * .5);
        /* die Farbe liegt leicht neben der Linie, wie mit dem Filzstift ausgemalt */
        vec3 farb = texture(tC, uvv + (vec2(1.5, -1.05) + zit * 4.5) * px * dpr).rgb;
        vec3 t = mix(vec3(.105, .105, .115), vec3(.02, .03, .075), uNacht);
        vec3 o = mix(farb, t, clamp(e, 0., 1.) * .95);
        aus = vec4(o, 1.);
      }` });
    /* Dritter Durchgang: Jedes Bild wird um einen Bruchteil eines Punkts versetzt gezeichnet und mit den vorigen gemittelt.
       So bleiben Drähte, Geleise und Zäune ruhig, die dünner sind als ein Punkt. Kamera und Fahrzeuge werden dabei mitgerechnet, damit nichts verschmiert. */
    const NB = AV.modus === "handy" ? 10 : 20, halb = R.extensions.has("EXT_color_buffer_float") || R.extensions.has("EXT_color_buffer_half_float");
    const blattZiel = art => new T.WebGLRenderTarget(4, 4, { depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, type: art });
    const neuZ = blattZiel(T.UnsignedByteType), alteZ = [0, 1].map(() => blattZiel(halb ? T.HalfFloatType : T.UnsignedByteType));
    const uM = { tN: { value: neuZ.texture }, tA: { value: null }, tD: { value: ziel.depthTexture }, px: u.px, uInv: { value: new T.Matrix4() }, uVor: { value: new T.Matrix4() }, uNeu: { value: 1 }, uNass: U.uNass, uA: { value: Array.from({ length: NB }, () => new T.Vector4()) }, uB: { value: Array.from({ length: NB }, () => new T.Vector4()) }, uC: { value: Array.from({ length: NB }, () => new T.Vector4()) }, uN: { value: 0 }, uPunkt: U.uPx };
    const VERT = "out vec2 uvv; void main() { uvv = uv; gl_Position = vec4(position.xy, 0., 1.); }", pass = (uniforms, fragmentShader) => new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: VERT, fragmentShader });
    const mittel = pass(uM, `
      precision highp sampler2D;
      in vec2 uvv; out highp vec4 aus;
      uniform sampler2D tN, tA, tD; uniform vec2 px; uniform mat4 uInv, uVor; uniform float uNeu, uNass, uPunkt; uniform vec4 uA[${NB}], uB[${NB}], uC[${NB}]; uniform int uN;
      vec3 alt(vec2 p) { /* scharf nachschlagen, sonst wird das Bild beim Schwenken weich */
        vec2 s = p / px, m = floor(s - .5) + .5, f = s - m, w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w = w1 + w2, a = (m - 1.) * px, b = (m + w2 / w) * px, c = (m + 2.) * px;
        vec4 e = vec4(texture(tA, vec2(b.x, a.y)).rgb, 1.) * w.x * w0.y + vec4(texture(tA, vec2(a.x, b.y)).rgb, 1.) * w0.x * w.y + vec4(texture(tA, b).rgb, 1.) * w.x * w.y + vec4(texture(tA, vec2(c.x, b.y)).rgb, 1.) * w3.x * w.y + vec4(texture(tA, vec2(b.x, c.y)).rgb, 1.) * w.x * w3.y;
        return max(e.rgb / e.a, vec3(0.)); }
      void main() {
        vec3 c = texture(tN, uvv).rgb, lo = c, hi = c, su = c; float z = texture(tD, uvv).r; vec2 zp = uvv;
        for (int i = 0; i < 9; i++) { if (i == 4) continue; vec2 p = uvv + vec2(i % 3 - 1, i / 3 - 1) * px; vec3 e = texture(tN, p).rgb; lo = min(lo, e); hi = max(hi, e); su += e; if (i % 2 == 0) { float t = texture(tD, p).r; if (t < z) { z = t; zp = p; } } }
        vec4 w = uInv * vec4(vec3(zp, z) * 2. - 1., 1.); w /= w.w; vec3 q = w.xyz; float fahrt = 0.;
        for (int i = 0; i < uN; i++) { vec4 a = uA[i]; vec3 d = w.xyz - a.xyz; vec4 e = uC[i]; if (abs(d.x * e.x - d.z * e.y) < a.w && abs(d.x * e.y + d.z * e.x) < e.z && d.y > .08) { vec4 b = uB[i]; float s = sin(b.w), k = cos(b.w); q = a.xyz + b.xyz + vec3(k * d.x + s * d.z, d.y, k * d.z - s * d.x); fahrt = .24; break; } }
        vec4 v = uVor * vec4(q, 1.); vec2 p = v.xy / v.w * .5 + .5 + uvv - zp;
        float r = max(uNeu, fahrt); if (v.w <= 0. || any(lessThan(p, vec2(0.))) || any(greaterThan(p, vec2(1.)))) r = 1.;
        if (r < 1.) { float dist = 1. / max(v.w, .1); r = max(r, .34 * smoothstep(1. / 30., 1. / 7., dist)); r = max(r, uNass * .3); r = max(r, .14 * smoothstep(.1, .6, length((p - uvv) / px))); r = max(r, .5 * smoothstep(3., 16., length((p - uvv) / px)) * smoothstep(1. / 90., 1. / 40., dist)); vec3 h = clamp(alt(p), lo, hi); c = mix(h, c, r); }
        aus = vec4(c, 1.);
      }`);
    const zeigen = pass({ tN: { value: null }, uR: U.uR, dpr: u.dpr, px: u.px, uScharf: { value: 1 } }, `
      precision highp sampler2D;
      in vec2 uvv; out highp vec4 aus; uniform sampler2D tN, uR; uniform float dpr, uScharf; uniform vec2 px;
      void main() { vec2 blatt = gl_FragCoord.xy / dpr; float faser = texture(uR, blatt / 128.).b * .6 + texture(uR, blatt / 331.).b * .4; /* Mitteln macht weich: Kanten nachziehen, aber nie über die Nachbarn hinaus, sonst flimmert es wieder */
        vec3 c = texture(tN, uvv).rgb, a = texture(tN, uvv + vec2(px.x, 0.)).rgb, b = texture(tN, uvv - vec2(px.x, 0.)).rgb, d = texture(tN, uvv + vec2(0., px.y)).rgb, e = texture(tN, uvv - vec2(0., px.y)).rgb;
        vec3 lo = min(c, min(min(a, b), min(d, e))), hi = max(c, max(max(a, b), max(d, e))); c = clamp(c + (c * 4. - a - b - d - e) * .38 * uScharf, lo - .05, hi + .05);
        aus = vec4(clamp(c, 0., 1.) * (.965 + .055 * faser), 1.); }`);
    /* Was hat sich seit dem letzten Bild bewegt? Nur die obersten bewegten Gruppen (Fahrzeug, Wagen, Mensch) */
    const box = new T.Box3(), b1 = new T.Box3(), m1 = new T.Matrix4(), inv = new T.Matrix4(), mitte = new T.Vector3(), bew = [], gier = m => Math.atan2(-m[2], m[0]); let bildNr = 0;
    const sammle = (o, tief) => {
      if (!o.visible) return; const d = o.userData, m = o.matrixWorld.elements; if (!d.tv) { d.tv = [m[12], m[13], m[14], gier(m), bildNr]; } const v = d.tv, dx = v[0] - m[12], dy = v[1] - m[13], dz = v[2] - m[14], g = gier(m), dg = v[3] - g, frisch = v[4] >= bildNr - 1; v[0] = m[12]; v[1] = m[13]; v[2] = m[14]; v[3] = g; v[4] = bildNr;
      const l = Math.hypot(dx, dy, dz); if (frisch && (l > 5e-4 || Math.abs(dg) > 5e-4)) { if (l > 6) return; if (!d.tm) { /* Grundriss in der eigenen Richtung, damit das Fahrzeug daneben nicht mitgezogen wird */ box.makeEmpty(); inv.copy(o.matrixWorld).invert(); o.traverse(c => { if (!c.isMesh || !c.geometry.attributes.position) return; if (!c.geometry.boundingBox) c.geometry.computeBoundingBox(); b1.copy(c.geometry.boundingBox).applyMatrix4(m1.multiplyMatrices(inv, c.matrixWorld)); box.union(b1); }); if (box.isEmpty()) return; box.getCenter(mitte); const sk = o.matrixWorld.getMaxScaleOnAxis(); d.tr = ((box.max.x - box.min.x) / 2) * sk + 0.15; d.tb = ((box.max.z - box.min.z) / 2) * sk + 0.15; d.tm = mitte.setY(0).clone(); } mitte.copy(d.tm).applyMatrix4(o.matrixWorld); const ex = mitte.x - m[12], ez = mitte.z - m[14], s = Math.sin(dg), k = Math.cos(dg); bew.push([mitte.x, m[13], mitte.z, d.tr, dx + k * ex + s * ez - ex, dy, dz + k * ez - s * ex - ez, dg, Math.cos(g), Math.sin(g), d.tb]); return; }
      if (tief && !o.isMesh && !o.isLOD) for (const c of o.children) if (!c.isMesh) sammle(c, tief - 1);
    };
    const VP = new T.Matrix4(), VPalt = new T.Matrix4(); let wo = 0, erst = true;
    const HX = [0.5, 0.25, 0.75, 0.125, 0.625, 0.375, 0.875, 0.0625], HY = [1 / 3, 2 / 3, 1 / 9, 4 / 9, 7 / 9, 2 / 9, 5 / 9, 8 / 9];
    const qs = new T.Scene(), qc = new T.Camera(), q = new T.Mesh(new T.PlaneGeometry(2, 2), mat); q.frustumCulled = false; qs.add(q);
    const g = new T.Vector2();
    return {
      ziel, u, mittel: (AV.mittelWerte = uM), zeigen,
      male(S, cam, bewegte) {
        R.getDrawingBufferSize(g);
        if (ziel.width !== g.x || ziel.height !== g.y) { ziel.setSize(g.x, g.y); neuZ.setSize(g.x, g.y); alteZ.forEach(z => z.setSize(g.x, g.y)); erst = true; }
        u.px.value.set(1 / g.x, 1 / g.y); u.dpr.value = Math.max(0.75, R.getPixelRatio()); u.nah.value = cam.near; u.fern.value = cam.far;
        U.uPx.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / (g.y / R.getPixelRatio());
        AV.sparen.kamera(cam, g.y); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); VPalt.copy(VP); VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
        const ruhig = !AV.ohneMittel, pe = cam.projectionMatrix.elements, p8 = pe[8], p9 = pe[9], hj = bildNr++ % 8; if (ruhig) { pe[8] += ((HX[hj] - 0.5) * 2) / g.x; pe[9] += ((HY[hj] - 0.5) * 2) / g.y; }
        R.setRenderTarget(ziel); R.render(S, cam);
        AV.zahl = { d: R.info.render.triangles, c: R.info.render.calls };
        pe[8] = p8; pe[9] = p9; q.material = mat; R.setRenderTarget(neuZ); R.render(qs, qc);
        bew.length = 0; if (bewegte) bewegte.forEach(o => sammle(o, 2)); if (bew.length > NB) { const c = cam.position; bew.sort((a, b) => Math.hypot(a[0] - c.x, a[2] - c.z) - a[3] * 6 - Math.hypot(b[0] - c.x, b[2] - c.z) + b[3] * 6); bew.length = NB; } bew.forEach((b, i) => { uM.uA.value[i].set(b[0], b[1], b[2], b[3]); uM.uB.value[i].set(b[4], b[5], b[6], b[7]); uM.uC.value[i].set(b[8], b[9], b[10], 0); }); uM.uN.value = bew.length;
        uM.uInv.value.copy(VP).invert(); uM.uVor.value.copy(VPalt); uM.uNeu.value = erst || !ruhig ? 1 : 0.075; uM.tA.value = alteZ[wo].texture; erst = false; wo = 1 - wo;
        q.material = mittel; R.setRenderTarget(alteZ[wo]); R.render(qs, qc);
        zeigen.uniforms.tN.value = alteZ[wo].texture; q.material = zeigen; R.setRenderTarget(null); R.render(qs, qc);
      }
    };
  };
})();
