/* Aneinander vorbei · Cockpit-Boden aus Vektoren (Versuch, Dezember 2026)
   Statt die Draufsicht als grosses Bild abzumalen, werden ihre Formen (Strassen, Striche, Wasser, Orte …)
   direkt in flache 3D-Dreiecke verwandelt. Das ist auf jede Entfernung scharf und braucht nur wenig Speicher.
   Alles landet in EINER Form: die Dreiecke liegen in der Reihenfolge der Zeichnung, gezeichnet wird ohne Tiefentest,
   so überdeckt (wie auf Papier) das später Gezeichnete das frühere. */
import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";

const SVGNS = "http://www.w3.org/2000/svg";

/* Strichmuster (stroke-dasharray) kennt SVGLoader nicht: Linie selbst in Stücke teilen */
function dashes(pts, arr, off) {
  if (!arr || !arr.length) return [pts];
  const total = arr.reduce((a, b) => a + b, 0);
  if (!(total > 0)) return [pts];
  const out = [];
  let k = 0,
    left = arr[0],
    on = true,
    cur = [pts[0]];
  /* Startversatz */
  let o = (((off || 0) % total) + total) % total;
  while (o > 0) {
    if (o >= left) {
      o -= left;
      k = (k + 1) % arr.length;
      left = arr[k];
      on = !on;
    } else {
      left -= o;
      o = 0;
    }
  }
  if (!on) cur = null;
  for (let i = 1; i < pts.length; i++) {
    let a = pts[i - 1];
    const b = pts[i];
    let seg = a.distanceTo(b);
    while (seg > 0) {
      if (seg < left) {
        left -= seg;
        if (on) cur.push(b);
        seg = 0;
      } else {
        const p = a.clone().lerp(b, left / seg);
        if (on) {
          cur.push(p);
          if (cur.length > 1) out.push(cur);
          cur = null;
        } else cur = [p];
        seg -= left;
        a = p;
        k = (k + 1) % arr.length;
        left = arr[k];
        on = !on;
      }
    }
  }
  if (on && cur && cur.length > 1) out.push(cur);
  return out;
}

/* Strichmuster eines Elements (auch vom Elternteil geerbt) */
function dashOf(node) {
  for (let n = node; n && n.getAttribute; n = n.parentNode) {
    const d = n.getAttribute("stroke-dasharray");
    if (d && d !== "none") {
      const arr = d
        .split(/[\s,]+/)
        .map(Number)
        .filter(v => v >= 0);
      if (arr.length % 2) arr.push(...arr);
      return { arr, off: +(n.getAttribute("stroke-dashoffset") || 0) };
    }
  }
  return null;
}

/* Der Boden muss VOR den Häusern und Bäumen gezeichnet werden (ohne Tiefentest). three.js zeichnet «durchsichtige»
   Materialien immer zuletzt; darum: nicht als durchsichtig melden, aber trotzdem mit Deckkraft mischen. */
function durchscheinendVorn(m) {
  m.transparent = false;
  m.blending = THREE.CustomBlending;
  m.blendSrc = THREE.SrcAlphaFactor;
  m.blendDst = THREE.OneMinusSrcAlphaFactor;
  m.blendSrcAlpha = THREE.OneFactor;
  m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
}
const tmpC = new THREE.Color();
function rgba(css, alpha) {
  if (!css || css === "none" || css.startsWith("url") || css === "currentColor" || css === "transparent") return null;
  try {
    tmpC.setStyle(css);
  } catch (e) {
    return null;
  }
  return [tmpC.r, tmpC.g, tmpC.b, alpha];
}

/* svgText: eine vorbereitete Draufsicht (ohne Fahrzeuge usw.).
   Gibt eine BufferGeometry in der x/z-Ebene zurück (SVG-y = Welt-z), Farben mit Deckkraft pro Ecke. */
/* ---------- Relief (Wunsch 17.12.2026): Fluss tiefer, Bahn höher, Strassen mit Bordstein ----------
   Die Arten erkennt man an der Zeichnung: Wasser = Farbe #8fd0ff, Schotter = grauer, halb durchsichtiger Streifen,
   Strasse = Klasse «road». Für jede Art merken wir die Umrisse und fragen später: liegt ein Punkt darin? */
export const RELIEF = { wasser: -4, schotter: 1.8, bord: 1.5 };
const istKlasse = (node, k) => {
  for (let n = node; n && n.getAttribute; n = n.parentNode) {
    const c = n.getAttribute("class");
    if (c && (" " + c + " ").includes(" " + k + " ")) return true;
  }
  return false;
};
function artVon(path) {
  const st = path.userData.style,
    f = String(st.fill || "").toLowerCase(),
    fo = (st.opacity == null ? 1 : st.opacity) * (st.fillOpacity == null ? 1 : st.fillOpacity);
  if (f === "#8fd0ff") return "wasser";
  if (f === "#bdbdbd" && fo > 0.4 && fo < 0.7) return "schotter";
  if (f && f !== "none" && istKlasse(path.userData.node, "road")) return "strasse";
  return null;
}
/* Vielecke einer Art mit Raster, damit die Abfrage schnell bleibt */
function flaechenTester(polys, cell = 120) {
  const grid = new Map(),
    key = (i, j) => i * 73856093 + j * 19349663;
  polys.forEach((P, pi) => {
    let x0 = 1e9,
      y0 = 1e9,
      x1 = -1e9,
      y1 = -1e9;
    P.forEach(([x, y]) => {
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    });
    P.bb = [x0, y0, x1, y1];
    for (let i = Math.floor(x0 / cell); i <= Math.floor(x1 / cell); i++)
      for (let j = Math.floor(y0 / cell); j <= Math.floor(y1 / cell); j++) {
        const k = key(i, j);
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(pi);
      }
  });
  return (x, y) => {
    const l = grid.get(key(Math.floor(x / cell), Math.floor(y / cell)));
    if (!l) return false;
    for (const pi of l) {
      const P = polys[pi],
        b = P.bb;
      if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue;
      let c = false;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const a = P[i],
          q = P[j];
        if (a[1] > y !== q[1] > y && x < ((q[0] - a[0]) * (y - a[1])) / (q[1] - a[1]) + a[0]) c = !c;
      }
      if (c) return true;
    }
    return false;
  };
}
function sammleArten(data) {
  const A = { wasser: [], schotter: [], strasse: [] };
  for (const path of data.paths) {
    if (path.userData.style.visibility === "hidden") continue;
    const art = artVon(path);
    if (!art) continue;
    for (const sh of SVGLoader.createShapes(path)) {
      const pts = sh.getPoints(4).map(v => [v.x, v.y]);
      if (pts.length > 2) A[art].push(pts);
    }
  }
  const T = {};
  for (const k in A) T[k] = flaechenTester(A[k]);
  return { A, T };
}
/* Wände, Böschungen und Bordsteine entlang der Umrisse (nur wo draussen etwas anderes liegt) */
function reliefGeo(A, T) {
  const P = [],
    C = [],
    quad = (a, b, c, d, col) => {
      for (const v of [a, b, c, a, c, d]) P.push(v[0], v[1], v[2]);
      for (let i = 0; i < 6; i++) C.push(col[0], col[1], col[2]);
    };
  const hex = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
  const ERDE = hex("#b49f7c"),
    ERDE2 = hex("#9c8866"),
    SCH = hex("#b3aea4"),
    BORD = hex("#d9d6ce"),
    BORD2 = hex("#bcb8ae");
  const kanten = (polys, fn) =>
    polys.forEach(Pl => {
      /* Umlaufsinn: aussen liegt links oder rechts der Kante */
      let ar = 0;
      for (let i = 0, j = Pl.length - 1; i < Pl.length; j = i++) ar += (Pl[j][0] - Pl[i][0]) * (Pl[j][1] + Pl[i][1]);
      const sg = ar > 0 ? 1 : -1;
      for (let i = 0; i < Pl.length; i++) {
        const a = Pl[i],
          b = Pl[(i + 1) % Pl.length],
          dx = b[0] - a[0],
          dy = b[1] - a[1],
          L = Math.hypot(dx, dy);
        if (L < 0.05) continue;
        /* Normale nach aussen */
        const nx = (dy / L) * sg,
          ny = (-dx / L) * sg;
        fn(a, b, nx, ny, L);
      }
    });
  const W = RELIEF.wasser,
    S = RELIEF.schotter,
    Bh = RELIEF.bord;
  kanten(A.wasser, (a, b, nx, ny) => {
    const mx = (a[0] + b[0]) / 2 + nx * 2,
      my = (a[1] + b[1]) / 2 + ny * 2;
    if (T.wasser(mx, my) || T.strasse(mx, my)) return;
    /* Uferwand: oben am Rand (0), unten auf dem Wasser; schaut zum Wasser hin */
    quad([a[0], 0.02, a[1]], [a[0], W, a[1]], [b[0], W, b[1]], [b[0], 0.02, b[1]], Math.abs(nx) > Math.abs(ny) ? ERDE : ERDE2);
  });
  kanten(A.schotter, (a, b, nx, ny) => {
    const mx = (a[0] + b[0]) / 2 + nx * 2,
      my = (a[1] + b[1]) / 2 + ny * 2;
    if (T.schotter(mx, my) || T.strasse(mx, my) || T.wasser(mx, my)) return;
    /* Böschung des Bahndamms: vom Schotter schräg hinunter zur Wiese */
    const o = 2.6;
    quad([a[0], S, a[1]], [a[0] + nx * o, 0.02, a[1] + ny * o], [b[0] + nx * o, 0.02, b[1] + ny * o], [b[0], S, b[1]], SCH);
  });
  kanten(A.strasse, (a, b, nx, ny) => {
    const mx = (a[0] + b[0]) / 2 + nx * 1.5,
      my = (a[1] + b[1]) / 2 + ny * 1.5;
    if (T.strasse(mx, my) || T.schotter(mx, my)) return;
    /* Bordstein: kleine Stufe am Strassenrand, oben flach */
    const w = 1.4;
    quad([a[0], 0.02, a[1]], [a[0], Bh, a[1]], [b[0], Bh, b[1]], [b[0], 0.02, b[1]], BORD2);
    quad([a[0], Bh, a[1]], [a[0] + nx * w, Bh, a[1] + ny * w], [b[0] + nx * w, Bh, b[1] + ny * w], [b[0], Bh, b[1]], BORD);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
  g.computeBoundingSphere();
  return g;
}
export function svgZuBoden(svgText, grasOk, mitRelief) {
  const data = new SVGLoader().parse(svgText);
  const ART = mitRelief ? sammleArten(data) : null;
  /* Höhe eines Bodenpunkts: Strasse 0, im Wasser tiefer, auf dem Schotter höher */
  let artJetzt = null;
  const hoehe = (x, y) => {
    if (!ART || artJetzt === "strasse") return 0;
    if (artJetzt === "wasser") return RELIEF.wasser;
    if (artJetzt === "schotter") return RELIEF.schotter;
    if (ART.T.strasse(x, y)) return 0;
    if (ART.T.wasser(x, y)) return RELIEF.wasser;
    if (ART.T.schotter(x, y)) return RELIEF.schotter;
    return 0;
  };
  let pos = new Float32Array(1 << 20),
    col = new Uint8Array((1 << 20) * (4 / 3)),
    gras = new Uint8Array((1 << 20) / 3),
    n = 0; /* Anzahl Ecken */
  const grow = need => {
    if ((n + need) * 3 <= pos.length) return;
    let s = pos.length;
    while ((n + need) * 3 > s) s *= 2;
    const p2 = new Float32Array(s);
    p2.set(pos.subarray(0, n * 3));
    pos = p2;
    const c2 = new Uint8Array((s / 3) * 4);
    c2.set(col.subarray(0, n * 4));
    col = c2;
    const g2 = new Uint8Array(s / 3);
    g2.set(gras.subarray(0, n));
    gras = g2;
  };
  /* geo: Dreiecke (x,y) mit oder ohne Index */
  const push = (P, I, c, gr) => {
    const cnt = I ? I.length : P.count;
    grow(cnt);
    const st = P.itemSize,
      a = P.array,
      r = Math.round(c[0] * 255),
      g = Math.round(c[1] * 255),
      b = Math.round(c[2] * 255),
      al = Math.round(c[3] * 255);
    for (let k = 0; k < cnt; k++) {
      const j = (I ? I[k] : k) * st;
      pos[n * 3] = a[j];
      pos[n * 3 + 1] = ART ? hoehe(a[j], a[j + 1]) : 0;
      pos[n * 3 + 2] = a[j + 1];
      col[n * 4] = r;
      col[n * 4 + 1] = g;
      col[n * 4 + 2] = b;
      col[n * 4 + 3] = al;
      gras[n] = gr ? 255 : 0;
      n++;
    }
  };
  for (const path of data.paths) {
    const st = path.userData.style,
      node = path.userData.node;
    if (st.visibility === "hidden") continue;
    artJetzt = ART ? artVon(path) : null;
    const op = st.opacity == null ? 1 : st.opacity;
    let fc = rgba(st.fill, op * (st.fillOpacity == null ? 1 : st.fillOpacity));
    /* Halb durchsichtige Flächen (Piste 0.55, Wasser 0.85 …) wie auf Papier mit Weiss mischen und deckend machen,
       sonst scheint das Wiesenmuster darunter durch (Rückmeldung 16.12.2026: Gras auf der Piste). Ganz feine
       Überzüge (unter 0.5) bleiben durchsichtig. */
    if (fc && fc[3] >= 0.5 && fc[3] < 1) fc = [fc[0] * fc[3] + 1 - fc[3], fc[1] * fc[3] + 1 - fc[3], fc[2] * fc[3] + 1 - fc[3], 1];
    if (fc && fc[3] > 0.003) {
      const shapes = SVGLoader.createShapes(path);
      if (shapes.length) {
        const geo = new THREE.ShapeGeometry(shapes, 6);
        /* Weisses Papier wird zur Wiese, aber nie auf der Strasse (Fussgängerstreifen, Markierungen bleiben weiss) */
        let gr = false;
        if (grasOk && Math.min(fc[0], fc[1], fc[2]) > 0.9) {
          geo.computeBoundingBox();
          const b = geo.boundingBox;
          gr = grasOk((b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.max.x - b.min.x) * (b.max.y - b.min.y));
        }
        push(geo.attributes.position, geo.index ? geo.index.array : null, fc, gr);
        geo.dispose();
      }
    }
    const sw = st.strokeWidth == null ? 1 : st.strokeWidth;
    const sc = rgba(st.stroke, op * (st.strokeOpacity == null ? 1 : st.strokeOpacity));
    if (sc && sc[3] > 0.003 && sw > 0) {
      const d = dashOf(node);
      for (const sp of path.subPaths) {
        const pts = sp.getPoints();
        if (pts.length < 2) continue;
        for (const part of d ? dashes(pts, d.arr, d.off) : [pts]) {
          const geo = SVGLoader.pointsToStroke(part, st, 6, 0.01);
          if (geo) {
            const a0 = artJetzt;
            artJetzt = null; /* Striche (Ufer, Schwellen, Schienen) nach ihrer Lage */
            push(geo.attributes.position, geo.index ? geo.index.array : null, sc);
            artJetzt = a0;
            geo.dispose();
          }
        }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos.slice(0, n * 3), 3));
  g.setAttribute("color", new THREE.BufferAttribute(col.slice(0, n * 4), 4, true));
  g.setAttribute("gras", new THREE.BufferAttribute(gras.slice(0, n), 1, true));
  g.computeBoundingSphere();
  if (ART) g.userData.relief = reliefGeo(ART.A, ART.T);
  return g;
}

/* Material für den Vektorboden: Farben pro Ecke; fast Weisses wird zur Wiese (gleiche Grastextur wie rundherum) */
export function bodenMaterial(grass, grassMM, floorSize) {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, depthWrite: false, depthTest: false });
  durchscheinendVorn(m);
  m.onBeforeCompile = sh => {
    sh.uniforms.grassMap = { value: grass };
    sh.uniforms.gMM = { value: grassMM };
    sh.uniforms.gHalf = { value: floorSize / 2 };
    sh.vertexShader =
      "attribute float gras;varying float vGras;varying vec2 vGp;\n" +
      sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvGp=position.xz;vGras=gras;");
    sh.fragmentShader =
      "uniform sampler2D grassMap;uniform float gMM;uniform float gHalf;varying vec2 vGp;varying float vGras;\n" +
      sh.fragmentShader.replace(
        "#include <color_fragment>",
        "#include <color_fragment>\nfloat wh=vGras*smoothstep(.93,.985,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)));vec4 gc=texture2D(grassMap,vec2((vGp.x+gHalf)/gMM,(gHalf-vGp.y)/gMM));diffuseColor.rgb=mix(diffuseColor.rgb,gc.rgb,wh);"
      );
  };
  return m;
}

/* Schriften der Karte: alle in ein Bild (Atlas), jede Schrift als flaches Viereck am richtigen Ort.
   list: [{ text, x, y, size, anchor, weight, family, fill, stroke, sw, m (Matrix [a,b,c,d,e,f]) }] */
export function schriftBoden(list, px = 7) {
  if (!list.length) return null;
  const W = 2048,
    meas = document.createElement("canvas").getContext("2d"),
    boxes = [];
  let x = 0,
    y = 0,
    rowH = 0;
  list.forEach(t => {
    meas.font = `${t.weight || 400} ${t.size * px}px ${t.family}`;
    const pad = Math.ceil((t.sw || 0) * px) + 2,
      w = Math.ceil(meas.measureText(t.text).width) + 2 * pad,
      h = Math.ceil(t.size * px * 1.3) + 2 * pad;
    if (x + w > W) {
      x = 0;
      y += rowH;
      rowH = 0;
    }
    boxes.push({ t, x, y, w, h, pad });
    x += w;
    rowH = Math.max(rowH, h);
  });
  const H = Math.min(4096, THREE.MathUtils.ceilPowerOfTwo(Math.max(1, y + rowH)));
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const cx = c.getContext("2d");
  cx.textBaseline = "alphabetic";
  const pos = [],
    uv = [];
  boxes.forEach(({ t, x, y, w, h, pad }) => {
    if (y + h > H) return;
    cx.font = `${t.weight || 400} ${t.size * px}px ${t.family}`;
    const base = y + pad + t.size * px * 1.0;
    if (t.stroke && t.sw) {
      cx.lineJoin = "round";
      cx.lineWidth = t.sw * px;
      cx.strokeStyle = t.stroke;
      cx.strokeText(t.text, x + pad, base);
    }
    cx.fillStyle = t.fill || "#222";
    cx.fillText(t.text, x + pad, base);
    /* Viereck in Kartenkoordinaten */
    const tw = (w - 2 * pad) / px,
      x0 = (t.anchor === "middle" ? t.x - tw / 2 : t.anchor === "end" ? t.x - tw : t.x) - pad / px,
      y0 = t.y - t.size * 1.0 - pad / px,
      x1 = x0 + w / px,
      y1 = y0 + h / px,
      m = t.m,
      P = (a, b) => [m[0] * a + m[2] * b + m[4], m[1] * a + m[3] * b + m[5]];
    const q = [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)],
      u0 = x / W,
      u1 = (x + w) / W,
      v0 = 1 - y / H,
      v1 = 1 - (y + h) / H,
      U = [
        [u0, v0],
        [u1, v0],
        [u1, v1],
        [u0, v1]
      ];
    [0, 1, 2, 0, 2, 3].forEach(i => {
      pos.push(q[i][0], 0, q[i][1]);
      uv.push(U[i][0], U[i][1]);
    });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, depthWrite: false, depthTest: false });
  durchscheinendVorn(mat);
  const mesh = new THREE.Mesh(g, mat);
  mesh.userData.px = W * H;
  return mesh;
}

/* Hilfe: leeres SVG-Element mit gleichem viewBox, in das nur einzelne Gruppen kopiert werden (für die Sperrungen) */
export function svgHuelle(vb) {
  const s = document.createElementNS(SVGNS, "svg");
  s.setAttribute("xmlns", SVGNS);
  s.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  return s;
}

/* ---------- Häuser, Schilder, Tunnel … zusammenfassen ----------
   Jedes Haus besteht aus vielen Teilen (Wände, Dach, Kamin, Balkone, Umrisslinien). Einzeln gezeichnet sind das
   in der Busstadt über 2000 Zeichenaufträge pro Bild. Hier werden alle festen Teile mit gleichem Material zu EINER
   Form verschmolzen. Damit Häuser vor der Nase trotzdem durchsichtig werden können, trägt jede Ecke die Nummer
   ihres Hauses; ein kleines Bild (eine Zeile, ein Punkt pro Haus) sagt dem Zeichner, welche Häuser gerade
   ausgeblendet sind. Ausgeblendete Häuser werden gerastert (jeder fünfte Bildpunkt bleibt), Linien verschwinden. */
export function zusammenfassen(world, houses) {
  world.updateMatrixWorld(true);
  const N = Math.max(1, houses.length),
    data = new Uint8Array(N * 4),
    fadeTex = new THREE.DataTexture(data, N, 1, THREE.RGBAFormat);
  fadeTex.needsUpdate = true;
  const hidOf = new Map();
  houses.forEach((h, i) => h.g.traverse(o => hidOf.set(o, i + 1)));
  const gruppen = new Map(),
    weg = [];
  world.traverse(o => {
    if (o.isInstancedMesh || o.isSprite || o.isSkinnedMesh || o.isPoints) return;
    if (!o.isMesh && !o.isLineSegments) return;
    if (o.userData.bleibt || !o.visible) return;
    for (let p = o.parent; p && p !== world; p = p.parent) if (!p.visible) return;
    const g = o.geometry;
    if (!g || !g.attributes.position) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const stuecke = Array.isArray(o.material) && g.groups.length ? g.groups.map(gr => [gr, mats[gr.materialIndex]]) : [[null, mats[0]]];
    stuecke.forEach(([gr, m]) => {
      if (!m) return;
      const key = (o.isLineSegments ? "L" : "M") + m.uuid;
      if (!gruppen.has(key)) gruppen.set(key, { m, linie: !!o.isLineSegments, teile: [] });
      gruppen.get(key).teile.push({ o, gr, hid: hidOf.get(o) || 0 });
    });
    weg.push(o);
  });
  const neu = [];
  gruppen.forEach(({ m, linie, teile }) => {
    const brauchtUV = !!(m.map || m.alphaMap),
      brauchtN = !linie && !m.isMeshBasicMaterial,
      brauchtC = !!m.vertexColors;
    const P = [],
      UV = [],
      NO = [],
      CO = [],
      HID = [];
    const v = new THREE.Vector3(),
      nm = new THREE.Matrix3();
    teile.forEach(({ o, gr, hid }) => {
      let g = o.geometry;
      if (brauchtN && !g.attributes.normal) {
        g = g.clone();
        g.computeVertexNormals();
      }
      const idx = g.index ? g.index.array : null,
        a = g.attributes,
        cnt = idx ? idx.length : a.position.count,
        s = gr ? gr.start : 0,
        e = gr ? Math.min(cnt, gr.start + gr.count) : cnt,
        M = o.matrixWorld;
      nm.getNormalMatrix(M);
      for (let k = s; k < e; k++) {
        const j = idx ? idx[k] : k;
        v.fromBufferAttribute(a.position, j).applyMatrix4(M);
        P.push(v.x, v.y, v.z);
        if (brauchtUV) UV.push(a.uv ? a.uv.getX(j) : 0, a.uv ? a.uv.getY(j) : 0);
        if (brauchtN) {
          v.fromBufferAttribute(a.normal, j).applyMatrix3(nm).normalize();
          NO.push(v.x, v.y, v.z);
        }
        if (brauchtC) {
          const c = a.color;
          CO.push(c ? c.getX(j) : 1, c ? c.getY(j) : 1, c ? c.getZ(j) : 1);
        }
        HID.push(hid);
      }
    });
    if (!P.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    if (brauchtUV) g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2));
    if (brauchtN) g.setAttribute("normal", new THREE.Float32BufferAttribute(NO, 3));
    if (brauchtC) g.setAttribute("color", new THREE.Float32BufferAttribute(CO, 3));
    g.setAttribute("hid", new THREE.Float32BufferAttribute(HID, 1));
    g.computeBoundingSphere();
    const m2 = m.clone();
    m2.onBeforeCompile = sh => {
      sh.uniforms.fadeTex = { value: fadeTex };
      sh.uniforms.fadeN = { value: N };
      sh.vertexShader =
        "attribute float hid;uniform sampler2D fadeTex;uniform float fadeN;varying float vFade;\n" +
        sh.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvFade=hid>0.5?texture2D(fadeTex,vec2((hid-0.5)/fadeN,0.5)).r:0.0;"
        );
      sh.fragmentShader =
        "varying float vFade;\n" +
        sh.fragmentShader.replace(
          "void main() {",
          linie
            ? "void main() {\nif(vFade>0.5)discard;"
            : "void main() {\nif(vFade>0.5&&mod(floor(gl_FragCoord.x)+2.0*floor(gl_FragCoord.y),5.0)>0.5)discard;"
        );
    };
    m2.customProgramCacheKey = () => (linie ? "hidL" : "hidM") + (m.customProgramCacheKey ? m.customProgramCacheKey() : "");
    const mesh = linie ? new THREE.LineSegments(g, m2) : new THREE.Mesh(g, m2);
    mesh.renderOrder = teile[0].o.renderOrder;
    neu.push(mesh);
  });
  weg.forEach(o => {
    o.parent && o.parent.remove(o);
    o.geometry.dispose();
  });
  neu.forEach(m => world.add(m));
  return {
    teile: weg.length,
    formen: neu.length,
    setFade(i, on) {
      if (i < 0 || i >= N) return;
      data[i * 4] = on ? 255 : 0;
      fadeTex.needsUpdate = true;
    },
    dispose() {
      fadeTex.dispose();
      neu.forEach(m => m.material.dispose());
    }
  };
}
