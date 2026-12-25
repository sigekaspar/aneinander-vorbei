/* Die Reale Welt als 3D-Modell: Gelände, Seen, Flüsse, Strassen, Gleise, Brücken, Tunnel, Flugplätze, Häuser, Wald, Namen.
   Gleiche Farben wie die Draufsicht, Höhenlinien und dunkle Umrisse wie von Hand gezeichnet.
   Alles Gleichartige steckt in einem einzigen Netz: so bleibt es auch auf dem Handy flüssig. */
import * as THREE from "three";
import {
  DIR,
  OPP,
  STREETS,
  UV,
  WABE_R,
  armKind,
  center,
  edgeMid,
  kartenMass,
  railArms,
  segPoint,
  waterArms,
  zweiOf
} from "../engine/welt.js";
import { C, ROAD } from "../draw/pen.js";
import { seeUmriss } from "./welt-waben.js";
import { UEBERHOEHT, makeHoehen, yZuMeter } from "./welt-3d-hoehe.js";

const SEITEN = ["A", "B", "C", "D", "F", "G"],
  TINTE = "#3b3733",
  BETON = "#c9c9c9",
  /* Bekannte Gipfel, km ab Bern (Landeskoordinaten) und Höhe über Meer */
  GIPFEL = [
    ["Niesen", 16.3, -34.0, 2362],
    ["Stockhorn", 7.6, -28.6, 2190],
    ["Eiger", 43.3, -41.5, 3967],
    ["Mönch", 42.7, -43.6, 4110],
    ["Jungfrau", 40.0, -46.1, 4158],
    ["Blüemlisalp", 25.6, -51.4, 3661],
    ["Balmhorn", 19.5, -58.5, 3697],
    ["Bietschhorn", 31.6, -62.1, 3934],
    ["Niederhorn", 25.7, -26.7, 1963],
    ["Schilthorn", 30.3, -43.8, 2970],
    ["Schynige Platte", 35.8, -33.2, 2076],
    ["Brienzer Rothorn", 46.4, -18.2, 2350]
  ];
const zufall = (x, y, k) => {
  let h = (x * 73856093) ^ (y * 19349663) ^ (k * 83492791);
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/* Sammelt farbige Vierecke zu einem Netz */
function netz() {
  const P = [],
    F = [],
    c = new THREE.Color();
  return {
    leer: () => !P.length,
    viereck(a, b, d, e, farbe) {
      c.set(farbe);
      P.push(...a, ...b, ...d, ...a, ...d, ...e);
      for (let i = 0; i < 6; i++) F.push(c.r, c.g, c.b);
    },
    dreieck(a, b, d, farbe) {
      c.set(farbe);
      P.push(...a, ...b, ...d);
      for (let i = 0; i < 3; i++) F.push(c.r, c.g, c.b);
    },
    mesh(mat) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(F, 3));
      g.computeVertexNormals();
      return new THREE.Mesh(g, mat);
    }
  };
}
/* Beschriftung, immer zur Kamera gewandt und immer gleich gross */
export function schild(text, { farbe = TINTE, gross = 1, rahmen = null } = {}) {
  const c = document.createElement("canvas"),
    px = 44,
    x = c.getContext("2d"),
    schrift = `700 ${px}px "Patrick Hand", "Segoe Print", "Comic Sans MS", sans-serif`;
  x.font = schrift;
  c.width = Math.ceil(x.measureText(text).width) + 34;
  c.height = px + 24;
  x.font = schrift;
  x.textAlign = "center";
  x.textBaseline = "middle";
  if (rahmen) {
    x.fillStyle = "#fff";
    x.strokeStyle = rahmen;
    x.lineWidth = 4;
    x.beginPath();
    x.roundRect(3, 3, c.width - 6, c.height - 6, 12);
    x.fill();
    x.stroke();
  } else {
    x.strokeStyle = "#fff";
    x.lineWidth = 11;
    x.lineJoin = "round";
    x.strokeText(text, c.width / 2, c.height / 2 + 2);
  }
  x.fillStyle = farbe;
  x.fillText(text, c.width / 2, c.height / 2 + 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: t, sizeAttenuation: false, depthWrite: false, transparent: true, fog: false })
  );
  s.userData.mass = [(c.width / c.height) * gross, gross];
  s.center.set(0.5, 0);
  s.renderOrder = 60;
  return s;
}

export function baueSzene(Wd, daten, schoen) {
  const H = makeHoehen(Wd, daten),
    szene = new THREE.Scene(),
    [B, L] = kartenMass(Wd),
    alle = eb => Object.values(eb ? (Wd.ebenen || {})[eb] || {} : Wd.tiles),
    nb = (t, d) => Wd.tiles[t.x + DIR[d][0] + "," + (t.y + DIR[d][1])],
    lam = o => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, ...o }),
    lage = k => ({ polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k * 4 });
  szene.add(new THREE.HemisphereLight("#ffffff", "#c9c2a8", 1.9));
  const sonne = new THREE.DirectionalLight("#fff4dc", 1.9);
  sonne.position.set(-0.7, 0.9, -0.5);
  szene.add(sonne);

  /* ---------- Gelände ---------- */
  const RAND = 160,
    S = schoen ? 40 : 50,
    nx = Math.ceil((B + 2 * RAND) / S),
    ny = Math.ceil((L + 2 * RAND) / S),
    pos = new Float32Array((nx + 1) * (ny + 1) * 3),
    far = new Float32Array((nx + 1) * (ny + 1) * 3),
    c = new THREE.Color(),
    c2 = new THREE.Color(),
    FARB = [
      [500, "#c9e3a4"],
      [900, "#bfdc9a"],
      [1250, "#9fca86"],
      [1750, "#a9cd8b"],
      [2150, "#cdd6a4"],
      [2500, "#d3cbb8"],
      [2850, "#dcd7cd"],
      [3150, "#ffffff"]
    ].map(([m, f]) => [m, new THREE.Color(f)]);
  const HOCH = new Float32Array((nx + 1) * (ny + 1));
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) HOCH[j * (nx + 1) + i] = H.boden(i * S - RAND, j * S - RAND);
  const hAt = (i, j) => HOCH[Math.max(0, Math.min(ny, j)) * (nx + 1) + Math.max(0, Math.min(nx, i))];
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const k = j * (nx + 1) + i,
        h = HOCH[k],
        steil = Math.hypot(hAt(i + 1, j) - hAt(i - 1, j), hAt(i, j + 1) - hAt(i, j - 1)) / (2 * S);
      pos.set([i * S - RAND, h, j * S - RAND], k * 3);
      const m = yZuMeter(h) + (zufall(i, j, 1) - 0.5) * 120;
      let q = 0;
      while (q < FARB.length - 2 && m > FARB[q + 1][0]) q++;
      c.copy(FARB[q][1]).lerp(FARB[q + 1][1], Math.max(0, Math.min(1, (m - FARB[q][0]) / (FARB[q + 1][0] - FARB[q][0]))));
      /* steile Flanken: Fels */
      if (m > 1300) c.lerp(c2.set("#b9b0a0"), Math.max(0, Math.min(0.75, (steil - 0.85) * 1.1)));
      far.set([c.r, c.g, c.b], k * 3);
    }
  const idx = new Uint32Array(nx * ny * 6);
  let n = 0;
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i,
        d = a + nx + 1;
      idx.set([a, d, a + 1, a + 1, d, d + 1], n);
      n += 6;
    }
  const gelGeo = new THREE.BufferGeometry();
  gelGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  gelGeo.setAttribute("color", new THREE.BufferAttribute(far, 3));
  gelGeo.setIndex(new THREE.BufferAttribute(idx, 1));
  gelGeo.computeVertexNormals();
  /* Höhenlinien alle 200 m, jede fünfte kräftiger; an steilen Schattenhängen Schraffur */
  const gelMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  gelMat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vOrt; varying vec3 vN2;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvOrt = position; vN2 = normal;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vOrt; varying vec3 vN2;").replace(
      "#include <color_fragment>",
      `#include <color_fragment>
      {
        float m = vOrt.y / ${((200 / 1000) * 150 * UEBERHOEHT).toFixed(3)} + ${(480 / 200).toFixed(3)};
        float w = fwidth(m);
        float li = 1.0 - smoothstep(0.7, 1.5, abs(fract(m - 0.5) - 0.5) / max(w, 1e-4));
        float dick = step(abs(mod(floor(m + 0.5), 5.0)), 0.1);
        float weg = 1.0 - smoothstep(0.18, 0.45, w);
        float hang = smoothstep(0.10, 0.28, 1.0 - normalize(vN2).y);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.45, 0.33, 0.22), li * weg * (0.18 + 0.27 * dick) * (0.35 + 0.65 * hang));
        float schatten = smoothstep(0.05, 0.75, dot(normalize(vN2), normalize(vec3(0.7, -0.15, 0.5))));
        float st = (vOrt.x - vOrt.z + vOrt.y * 1.6) / 17.0;
        float ws = fwidth(st);
        float sl = 1.0 - smoothstep(0.6, 1.5, abs(fract(st) - 0.5) / max(ws, 1e-4));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.28, 0.25, 0.24), sl * schatten * 0.42 * (1.0 - smoothstep(0.16, 0.4, ws)));
      }`
    );
  };
  szene.add(new THREE.Mesh(gelGeo, gelMat));
  /* Rand des Modells: Seitenwand wie bei einem Gipsmodell */
  const wand = netz(),
    UNTEN = -190,
    seite = (i0, j0, i1, j1) => {
      const a = [i0 * S - RAND, hAt(i0, j0), j0 * S - RAND],
        b = [i1 * S - RAND, hAt(i1, j1), j1 * S - RAND];
      wand.viereck(a, b, [b[0], UNTEN, b[2]], [a[0], UNTEN, a[2]], "#d9c9a6");
    };
  for (let i = 0; i < nx; i++) (seite(i + 1, 0, i, 0), seite(i, ny, i + 1, ny));
  for (let j = 0; j < ny; j++) (seite(0, j, 0, j + 1), seite(nx, j + 1, nx, j));
  szene.add(wand.mesh(lam({ side: THREE.FrontSide })));

  /* ---------- Bänder: Wege als flache Streifen auf der Höhe der Fahrbahn ---------- */
  const punkte = (t, a, b) => {
    /* b = null: nur bis zur Mitte */
    const n = b == null ? 3 : OPP[a] === b ? 6 : 9,
      o = [];
    for (let i = 0; i <= n; i++) {
      let q;
      if (b == null) {
        const e = edgeMid(t, a),
          m = center(t),
          u = i / n;
        q = { x: e[0] + (m[0] - e[0]) * u, y: e[1] + (m[1] - e[1]) * u, tx: -UV[a][0], ty: -UV[a][1] };
      } else q = segPoint(t, a, b, i / n);
      o.push({ ...q, h: H.fahrbahn(t, q.x, q.y), k: !t.eb && t.type === "strasse" && t.arms.length > 2 ? t : null });
    }
    return o;
  };
  const neben = (q, o, y) => {
    const x = q.x - q.ty * o,
      z = q.y + q.tx * o;
    /* Kreuzung an einer Brücke: jede Ecke auf ihrer eigenen Höhe, sonst durchdringen sich die Fahrbahnen */
    return [x, (q.k ? H.fahrbahn(q.k, x, z) : q.h) + y, z];
  };
  /* Streifen von Abstand o−w/2 bis o+w/2; strich = [lang, Lücke] */
  function band(N, P, w, farbe, { o = 0, y = 0, strich = null } = {}) {
    if (!strich) {
      for (let i = 1; i < P.length; i++)
        N.viereck(
          neben(P[i - 1], o - w / 2, y),
          neben(P[i - 1], o + w / 2, y),
          neben(P[i], o + w / 2, y),
          neben(P[i], o - w / 2, y),
          farbe
        );
      return;
    }
    let s = strich[1] / 2;
    for (let i = 1; i < P.length; i++) {
      const A = P[i - 1],
        Z = P[i],
        l = Math.hypot(Z.x - A.x, Z.y - A.y),
        mix = u => ({
          k: A.k,
          x: A.x + (Z.x - A.x) * u,
          y: A.y + (Z.y - A.y) * u,
          h: A.h + (Z.h - A.h) * u,
          tx: A.tx + (Z.tx - A.tx) * u,
          ty: A.ty + (Z.ty - A.ty) * u
        });
      while (s < l) {
        band(N, [mix(Math.max(0, s / l)), mix(Math.min(1, (s + strich[0]) / l))], w, farbe, { o, y });
        s += strich[0] + strich[1];
      }
      s -= l;
    }
  }
  const satz = () => ({ wasser: netz(), rand: netz(), belag: netz(), linie: netz(), schiene: netz(), bau: netz() }),
    DRAUSSEN = satz(),
    DRUNTER = satz();
  let N = DRAUSSEN;
  const paare = A => A.flatMap((a, i) => A.slice(i + 1).map(b => [a, b])),
    breite = (t, a) => STREETS[armKind(t, a)].w;
  const kreis = (Nz, t, r, farbe, y) => {
    const m = center(t),
      h = H.fahrbahn(t, m[0], m[1]) + y,
      p = k => [m[0] + Math.cos((k * Math.PI) / 9) * r, h, m[1] + Math.sin((k * Math.PI) / 9) * r];
    for (let k = 0; k < 18; k++) Nz.dreieck([m[0], h, m[1]], p(k + 1), p(k), farbe);
  };
  /* Damm (Rampe) oder Brückenkörper unter einem Weg */
  function unterbau(t, P, w) {
    const oben = t.eb === "oben";
    for (let i = 1; i < P.length; i++) {
      const A = P[i - 1],
        Z = P[i],
        ha = H.hebung(t, A.x, A.y),
        hz = H.hebung(t, Z.x, Z.y);
      if (ha + hz < 0.6) continue;
      [-1, 1].forEach(s => {
        const o = (s * w) / 2,
          ua = oben ? -Math.min(11, ha + 4) : -ha - 5,
          uz = oben ? -Math.min(11, hz + 4) : -hz - 5;
        N.bau.viereck(
          neben(A, o, 0.3),
          neben(Z, o, 0.3),
          neben(Z, o * (oben ? 1 : 1.12), uz),
          neben(A, o * (oben ? 1 : 1.12), ua),
          oben ? "#d8cfbd" : "#bcd49a"
        );
        if (oben) {
          /* Geländer */
          N.bau.viereck(neben(A, o, 9), neben(Z, o, 9), neben(Z, o, 6.5), neben(A, o, 6.5), TINTE);
          N.bau.viereck(neben(A, o - 0.8, 9), neben(A, o + 0.8, 9), neben(A, o + 0.8, 0), neben(A, o - 0.8, 0), TINTE);
        }
      });
      if (oben) N.bau.viereck(neben(A, -w / 2, -11), neben(Z, -w / 2, -11), neben(Z, w / 2, -11), neben(A, w / 2, -11), "#b9b0a0");
    }
  }
  const strassenWeg = (t, a, b) => {
    const w = b == null ? breite(t, a) : Math.min(breite(t, a), breite(t, b)),
      P = punkte(t, a, b),
      drei = b != null && STREETS[t.kind].drei;
    unterbau(t, P, w + 8);
    band(N.rand, P, w + 7, t.eb === "oben" ? "#d8cfbd" : TINTE);
    band(N.belag, P, w, ROAD, { y: 0.4 });
    if (b == null || (t.arms.length > 2 && OPP[a] !== b)) return;
    if (drei) {
      const z = zweiOf(t),
        s = z === a ? 1 : -1;
      band(N.linie, P, 2.2, "#8b857c", { o: (-s * -w) / 6, y: 0.8 });
      band(N.linie, P, 1.8, "#a39c92", { o: (s * -w) / 6, y: 0.8, strich: [18, 14] });
    } else band(N.linie, P, 1.6, "#8b857c", { y: 0.8, strich: [18, 14] });
  };
  const gleisWeg = (t, a, b) => {
    const P = punkte(t, a, b),
      auf = t.type === "strasse";
    if (!auf) {
      unterbau(t, P, 46);
      band(N.rand, P, 38, "#d2cdc3");
      band(N.linie, P, 28, "#8a7a66", { y: 0.7, strich: [3, 7] });
    }
    [-8.2, 8.2].forEach(o => band(N.schiene, P, 2.2, "#4a4a4a", { o, y: 1.6 }));
  };
  const gleisWege = t => {
    if (t.weiche)
      return [
        [t.spitze, OPP[t.spitze]],
        [t.spitze, t.ast]
      ];
    const A = railArms(t) || H.armeVon(t);
    return [[A[0], A[1]]];
  };

  /* ---------- Wasser ---------- */
  seeUmriss(Wd).forEach(R => {
    const mx = R.reduce((s, p) => s + p[0], 0) / R.length,
      h = [...H.seen].sort((a, b) => Math.abs(a.x - mx) - Math.abs(b.x - mx))[0].y,
      flaeche = f => {
        const g = new THREE.ShapeGeometry(new THREE.Shape(f.map(p => new THREE.Vector2(p[0], p[1]))));
        g.rotateX(Math.PI / 2);
        g.translate(0, h, 0);
        return g;
      };
    const see = new THREE.Mesh(flaeche(R), new THREE.MeshLambertMaterial({ color: C.water, side: THREE.DoubleSide, ...lage(2) }));
    see.renderOrder = 1;
    szene.add(see);
    R.forEach((p, i) => {
      const q = R[(i + 1) % R.length],
        d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1,
        nx1 = (q[1] - p[1]) / d,
        ny1 = -(q[0] - p[0]) / d,
        e = (z, o, y) => [z[0] + nx1 * o, h + y, z[1] + ny1 * o];
      N.wasser.viereck(e(p, -9, 0.3), e(p, 9, 0.3), e(q, 9, 0.3), e(q, -9, 0.3), "#efe3bd");
    });
  });
  alle("")
    .filter(t => t.see)
    .forEach(t => {
      const m = center(t),
        h = H.weghoehe(m[0], m[1]) + 0.6;
      for (let k = 0; k < 3; k++) {
        const x = m[0] - 55 + zufall(t.x, t.y, k) * 100,
          y = m[1] - 50 + zufall(t.y, t.x, k + 4) * 95;
        N.linie.viereck([x, h, y], [x + 16, h, y - 2], [x + 16, h, y - 0.2], [x, h, y + 1.8], "#ffffff");
      }
    });
  alle("")
    .filter(t => t.type === "wasser" && !t.see)
    .forEach(t => {
      const [a, b] = waterArms(t),
        P = punkte(t, a, b);
      [a, b].forEach((d, k) => {
        /* Mündung in den See: bis ans Ufer verlängern */
        const e = k ? P[P.length - 1] : P[0],
          v = { ...e, x: e.x + UV[d][0] * 34, y: e.y + UV[d][1] * 34 };
        if (k) P.push(v);
        else P.unshift(v);
      });
      band(N.wasser, P, 86, "#8f9c86", { y: -0.8 });
      band(N.wasser, P, 80, C.water, { y: -0.4 });
      [-22, 8, 24].forEach(o => band(N.linie, P, 1.3, "#d3ecff", { o, y: 0, strich: [9, 47] }));
    });
  /* Stege und Schiffstationen */
  const tafeln = [];
  alle("")
    .filter(t => t.type === "wasser" && t.station)
    .forEach(t => {
      const m = center(t),
        land = SEITEN.filter(d => (nb(t, d) || {}).type !== "wasser"),
        d = land[Math.floor(land.length / 2)] || "A",
        e = edgeMid(t, d),
        h = H.weghoehe(m[0], m[1]) + 5,
        l = t.see ? 40 : 43,
        r = [-UV[d][1] * 8, UV[d][0] * 8],
        i = [e[0] - UV[d][0] * l, e[1] - UV[d][1] * l],
        a = [e[0] + UV[d][0] * 8, e[1] + UV[d][1] * 8];
      N.bau.viereck(
        [i[0] - r[0], h, i[1] - r[1]],
        [a[0] - r[0], h, a[1] - r[1]],
        [a[0] + r[0], h, a[1] + r[1]],
        [i[0] + r[0], h, i[1] + r[1]],
        "#d9b98a"
      );
      tafeln.push({ text: "⚓ " + t.station, x: e[0], y: h + 30, z: e[1], farbe: "#1f5f96", rahmen: "#1f5f96", nah: 1900 });
    });

  /* ---------- Strasse, Bahn, Flugplatz ---------- */
  const fahrwege = eb => {
    alle(eb).forEach(t => {
      if (t.type === "strasse") {
        if (t.arms.length === 1) {
          strassenWeg(t, t.arms[0], null);
          kreis(N.rand, t, 56, TINTE, 0);
          kreis(N.belag, t, 53, ROAD, 0.4);
          kreis(N.linie, t, 14, "#bcd49a", 1);
        } else paare(t.arms).forEach(([a, b]) => strassenWeg(t, a, b));
        if (t.rail) gleisWeg(t, ...railArms(t));
      } else if (t.type === "gleis" && !t.piste && !t.fk) gleisWege(t).forEach(([a, b]) => gleisWeg(t, a, b));
    });
  };
  fahrwege("");
  fahrwege("oben");
  alle("").forEach(t => {
    if (t.piste) {
      const [a, b] = t.arms,
        P = punkte(t, a, b);
      (t.ausfahrt || t.arms.slice(2)).forEach(d => band(N.rand, punkte(t, d, null), 40, BETON));
      band(N.belag, P, 74, "#a9a9a9");
      [-33, 33].forEach(o => band(N.linie, P, 2.2, "#ffffff", { o, y: 0.6 }));
      band(N.linie, P, 3, "#ffffff", { y: 0.6, strich: [18, 19.5] });
      if (t.station) {
        const m = center(t);
        tafeln.push({
          text: "✈ " + t.station,
          x: m[0],
          y: H.weghoehe(m[0], m[1]) + 60,
          z: m[1],
          farbe: "#2f6fb0",
          rahmen: "#2f6fb0",
          nah: 4200
        });
      }
    } else if (t.fk && t.fk !== "luft") {
      const m = center(t),
        h = H.weghoehe(m[0], m[1]) + 0.2,
        p = k => [m[0] + Math.cos(((60 * k - 90) * Math.PI) / 180) * WABE_R, h, m[1] + Math.sin(((60 * k - 90) * Math.PI) / 180) * WABE_R];
      for (let k = 0; k < 6; k++) N.rand.dreieck([m[0], h, m[1]], p(k + 1), p(k), BETON);
      t.arms.forEach(d => band(N.linie, punkte(t, d, null), 2.2, "#e8b800", { y: 0.8 }));
    }
  });
  /* Perrons */
  const bahnhof = new Map();
  alle("")
    .filter(t => t.type === "gleis" && t.station && !t.piste && !t.fk && OPP[t.arms[0]] === t.arms[1])
    .forEach(t => {
      const m = center(t),
        [a, b] = t.arms,
        P = punkte(t, a, b),
        frei = s =>
          !SEITEN.some(
            d => (UV[b][0] * UV[d][1] - UV[b][1] * UV[d][0]) * s > 0.1 && ["gleis", "strasse", "wasser"].includes((nb(t, d) || {}).type)
          ),
        s = frei(1) || !frei(-1) ? 1 : -1;
      band(N.belag, P, 22, "#e8e2d4", { o: s * 34, y: 6 });
      band(N.linie, P, 2, "#ffd23a", { o: s * 25, y: 6.5 });
      const o = s * 23;
      for (let i = 1; i < P.length; i++)
        N.bau.viereck(neben(P[i - 1], o, 6), neben(P[i], o, 6), neben(P[i], o, -3), neben(P[i - 1], o, -3), "#b9b0a0");
      if (!bahnhof.has(t.station)) bahnhof.set(t.station, []);
      bahnhof.get(t.station).push(m);
    });
  bahnhof.forEach((M, name) => {
    const x = M.reduce((s, m) => s + m[0], 0) / M.length,
      z = M.reduce((s, m) => s + m[1], 0) / M.length;
    tafeln.push({ text: name, x, y: H.weghoehe(x, z) + 66, z, farbe: "#1f4e9c", rahmen: "#1f4e9c", nah: 2600 });
  });

  /* ---------- Tunnel: Röhre mit Lampen; dazu gestrichelt durch den Berg sichtbar ---------- */
  const roehre = netz(),
    spur = netz(),
    tunnelLicht = netz();
  H.tunnel().forEach(({ t, A, portale }) => {
    const bahn = t.type !== "strasse",
      w = bahn ? 62 : STREETS[t.kind].w + 16,
      hoch = 74,
      BOGEN = [
        [-1, -1],
        [-1, 0.55],
        [-0.72, 0.86],
        [0, 1],
        [0.72, 0.86],
        [1, 0.55],
        [1, -1]
      ];
    (t.weiche ? gleisWege(t) : paare(A)).forEach(([a, b]) => {
      const P = punkte(t, a, b);
      N = DRUNTER;
      if (bahn) gleisWeg(t, a, b);
      else strassenWeg(t, a, b);
      N = DRAUSSEN;
      band(roehre, P, w, "#6f675c", { y: -0.6 });
      for (let i = 1; i < P.length; i++)
        for (let k = 1; k < BOGEN.length; k++) {
          if (A.length > 2 && (k === 1 || k === BOGEN.length - 1)) continue;
          const q = (z, g) => neben(z, (g[0] * w) / 2, Math.max(-1, g[1] * hoch)),
            hell = ["#8d8374", "#9a907f", "#a89d8a", "#a89d8a", "#9a907f", "#8d8374"][k - 1];
          roehre.viereck(
            q(P[i - 1], BOGEN[k - 1]),
            q(P[i], BOGEN[k - 1]),
            q(P[i], BOGEN[k]),
            q(P[i - 1], BOGEN[k]),
            i % 3 ? hell : "#7d7466"
          );
        }
      [-1, 1].forEach(s => band(tunnelLicht, P, 4, "#fff3a0", { o: s * w * 0.4, y: hoch * 0.8, strich: [12, 38] }));
      band(spur, P, bahn ? 12 : 26, bahn ? "#3b3733" : "#6b655c", { strich: [22, 15] });
    });
    portale.forEach(a => {
      /* Portal: gemauerter Bogen am Eingang */
      const e = edgeMid(t, a),
        q = { x: e[0], y: e[1], h: H.fahrbahn(t, e[0], e[1]), tx: UV[a][0], ty: UV[a][1] },
        aus = { ...q, x: e[0] + UV[a][0] * 26, y: e[1] + UV[a][1] * 26 };
      /* dunkles Loch: die Röhre selbst sieht man erst, wenn man drin ist */
      const tor = { ...q, x: e[0] - UV[a][0] * 6, y: e[1] - UV[a][1] * 6 };
      for (let k = 1; k < BOGEN.length; k++)
        N.bau.dreieck(
          neben(tor, 0, 0),
          neben(tor, (BOGEN[k - 1][0] * w) / 2, Math.max(-6, BOGEN[k - 1][1] * hoch)),
          neben(tor, (BOGEN[k][0] * w) / 2, Math.max(-6, BOGEN[k][1] * hoch)),
          "#1f1c19"
        );
      for (let k = 1; k < BOGEN.length; k++) {
        const p = (z, g, f) => neben(z, (g[0] * w * f) / 2, Math.max(-6, g[1] * hoch * (f > 1 ? 1.18 : 1)));
        N.bau.viereck(p(aus, BOGEN[k - 1], 1), p(aus, BOGEN[k], 1), p(aus, BOGEN[k], 1.3), p(aus, BOGEN[k - 1], 1.3), "#b8ae9c");
        N.bau.viereck(
          p(aus, BOGEN[k - 1], 1.3),
          p(aus, BOGEN[k], 1.3),
          p({ ...q, x: e[0] - UV[a][0] * 40, y: e[1] - UV[a][1] * 40 }, BOGEN[k], 1.3),
          p({ ...q, x: e[0] - UV[a][0] * 40, y: e[1] - UV[a][1] * 40 }, BOGEN[k - 1], 1.3),
          "#a59b88"
        );
      }
    });
  });

  /* ---------- Flugrouten ---------- */
  const flug = netz();
  alle("luft").forEach(t => {
    const A = H.armeVon(t),
      W = A.length === 2 ? [[A[0], A[1]]] : A.map(a => [a, null]);
    W.forEach(([a, b]) => band(flug, punkte(t, a, b), 4, "#2f6fb0", { strich: [16, 18] }));
  });

  const innen = new THREE.Group();
  [
    ["wasser", 3],
    ["rand", 5],
    ["belag", 7],
    ["linie", 9],
    ["schiene", 10]
  ].forEach(([k, o]) => {
    [
      [DRAUSSEN, szene],
      [DRUNTER, innen]
    ].forEach(([Q, wohin]) => {
      if (Q[k].leer()) return;
      const m = Q[k].mesh(lam(lage(o)));
      m.renderOrder = o;
      wohin.add(m);
    });
  });
  szene.add(N.bau.mesh(lam()));
  innen.add(roehre.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  innen.add(tunnelLicht.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })));
  innen.visible = false;
  szene.add(innen);
  const spurM = spur.mesh(
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.6, depthTest: false })
  );
  spurM.renderOrder = 40;
  szene.add(spurM);
  const flugM = flug.mesh(
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.55, depthWrite: false })
  );
  flugM.renderOrder = 41;
  szene.add(flugM);

  /* ---------- Bäume und Häuser ---------- */
  const baeume = [],
    laub = [],
    haeuser = [];
  const setzeHaus = (x, y, ang, s, wandF, dachF, hoch = 1) => haeuser.push({ x, y, h: H.boden(x, y), ang, s, wandF, dachF, hoch });
  const WAND = ["#ffe9a8", "#fff6e0", "#f4d9c0", "#e8e4da", "#dbe7ee", "#f7e3c2"],
    DACH = ["#c8553d", "#a8503c", "#8f5a44", "#b5523f", "#7a5a4a"],
    wahl = (Q, z) => Q[Math.floor(z * Q.length)],
    orte = Object.values(Wd.places)
      .filter(p => p.kind === "ort")
      .map(p => center({ x: p.x, y: p.y, wabe: true })),
    ortNah = (x, y) => Math.min(...orte.map(o => Math.hypot(o[0] - x, o[1] - y)));
  const mehr = schoen ? 1 : 0.55;
  alle("").forEach(t => {
    const m = center(t),
      z = k => zufall(t.x, t.y, k);
    if (t.type === "wald" || t.type === "berg" || t.type === "park" || t.type === "wiese") {
      const zahl = { wald: 11, berg: 6, park: 3, wiese: 1.5 }[t.type] * mehr;
      for (let k = 0; k < zahl; k++) {
        const w = z(k * 3 + 1) * 6.283,
          r = Math.sqrt(z(k * 3 + 2)) * 74,
          x = m[0] + Math.cos(w) * r,
          y = m[1] + Math.sin(w) * r,
          me = H.meter(x, y);
        if (me > 1950 + z(k + 90) * 150) continue;
        const tanne = t.type === "berg" || (t.type === "wald" && z(k * 3 + 3) < 0.65);
        (tanne ? baeume : laub).push([x, H.boden(x, y) - 1, y, 0.75 + z(k * 3 + 3) * 0.6]);
      }
      if (t.type === "wiese" && z(70) < 0.35 && H.meter(m[0], m[1]) < 1500)
        setzeHaus(m[0], m[1], z(71) * 3, 0.8, "#b98a5a", wahl(DACH, z(72)));
    } else if (t.type === "stadt") {
      for (let k = 0; k < 9; k++) {
        const x = m[0] + ((k % 3) - 1) * 42 + (z(k) - 0.5) * 9,
          y = m[1] + (Math.floor(k / 3) - 1) * 42 + (z(k + 20) - 0.5) * 9;
        setzeHaus(x, y, z(k + 30) < 0.5 ? 0 : Math.PI / 2, 0.95, wahl(WAND, z(k + 40)), wahl(DACH, z(k + 50)), 1 + z(k + 60) * 0.9);
      }
    } else if (t.type === "strasse" && !t.rail) {
      /* Häuser neben der Strasse, dichter bei den Ortschaften */
      const nah = ortNah(m[0], m[1]),
        dicht = nah < 40 ? 1 : nah < 190 ? 0.55 : nah < 340 ? 0.18 : 0.03;
      SEITEN.forEach((d, k) => {
        if (t.arms.includes(d) || z(k + 5) > dicht) return;
        const q = edgeMid(t, d),
          x = q[0] + UV[d][0] * 6,
          y = q[1] + UV[d][1] * 6,
          neben1 = nb(t, d);
        if (neben1 && ["gleis", "strasse", "wasser"].includes(neben1.type)) return;
        setzeHaus(x, y, Math.atan2(UV[d][1], UV[d][0]), 0.85, wahl(WAND, z(k + 40)), wahl(DACH, z(k + 50)), 1 + z(k + 60) * 0.4);
      });
    }
  });
  const M4 = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    HOCHACHSE = new THREE.Vector3(0, 1, 0),
    viele = (geo, mat, Lg, matrix, farbe) => {
      if (!Lg.length) return null;
      const I = new THREE.InstancedMesh(geo, mat, Lg.length);
      Lg.forEach((o, i) => {
        I.setMatrixAt(i, matrix(o));
        if (farbe) I.setColorAt(i, c.set(farbe(o, i)));
      });
      I.computeBoundingSphere();
      szene.add(I);
      return I;
    },
    baumM = ([x, y, z, s]) => M4.compose(new THREE.Vector3(x, y, z), Q.identity(), new THREE.Vector3(s, s, s)),
    voll = o => new THREE.MeshLambertMaterial(o);
  const kegel = new THREE.ConeGeometry(10, 34, schoen ? 7 : 5);
  kegel.translate(0, 19, 0);
  const kugel = new THREE.IcosahedronGeometry(11, schoen ? 1 : 0);
  kugel.translate(0, 17, 0);
  viele(kegel, voll({ color: "#ffffff", flatShading: true }), baeume, baumM, (o, i) => ["#5f9a5b", "#558c55", "#6ba562"][i % 3]);
  viele(kugel, voll({ color: "#ffffff", flatShading: true }), laub, baumM, (o, i) => ["#8cc76f", "#7dba66", "#9bd07b"][i % 3]);
  const kiste = new THREE.BoxGeometry(30, 24, 24);
  kiste.translate(0, 10, 0);
  const dach = new THREE.BufferGeometry();
  {
    const a = [-17, 0, -14.5],
      b = [17, 0, -14.5],
      e = [17, 0, 14.5],
      f = [-17, 0, 14.5],
      g = [-17, 13, 0],
      h = [17, 13, 0];
    dach.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([a, g, h, a, h, b, f, e, h, f, h, g, a, f, g, b, h, e, a, b, e, a, e, f].flat(), 3)
    );
    dach.computeVertexNormals();
  }
  const hausM = (o, f = 1) =>
      M4.compose(
        new THREE.Vector3(o.x, o.h, o.y),
        Q.setFromAxisAngle(HOCHACHSE, -o.ang),
        new THREE.Vector3(o.s * f, o.s * o.hoch * f, o.s * f)
      ),
    dachM = o =>
      hausM(o)
        .clone()
        .multiply(new THREE.Matrix4().makeTranslation(0, 22, 0));
  viele(
    kiste,
    voll({ color: "#ffffff" }),
    haeuser,
    o => hausM(o),
    o => o.wandF
  );
  viele(dach, voll({ color: "#ffffff", side: THREE.DoubleSide, flatShading: true }), haeuser, dachM, o => o.dachF);
  if (schoen) {
    const kontur = new THREE.MeshBasicMaterial({ color: TINTE, side: THREE.BackSide });
    viele(kiste, kontur, haeuser, o => hausM(o, 1.045));
    viele(kegel, kontur, baeume, o => baumM([o[0], o[1] - 0.6, o[2], o[3] * 1.07]));
  }

  /* ---------- Namen ---------- */
  const namen = [];
  const tafel = o => {
    const s = schild(o.text, o);
    s.position.set(o.x, o.y, o.z);
    s.userData.nah = o.nah || 1e9;
    s.userData.fern = o.fern || 0;
    s.userData.rang = o.rang || 0;
    s.userData.text = o.text;
    s.material.depthTest = !o.rang;
    szene.add(s);
    namen.push(s);
  };
  (Wd.gebiete || []).forEach(q => {
    const m = center({ x: q.x, y: q.y, wabe: true });
    tafel({ text: q.name, x: m[0], y: H.boden(m[0], m[1]) + 70, z: m[1], gross: 1.25, fern: 1700, rang: 3 });
  });
  Object.values(Wd.places)
    .filter(p => p.kind === "ort" && !bahnhof.has(p.name) && !bahnhof.has(p.name.replace("Bahnhof ", "")))
    .forEach(p => {
      const m = center({ x: p.x, y: p.y, wabe: true }),
        x = m[0] + UV[p.side][0] * 70,
        y = m[1] + UV[p.side][1] * 70;
      setzeOrt(p, x, y);
    });
  function setzeOrt(p, x, y) {
    tafel({ text: p.name, x, y: H.boden(x, y) + 46, z: y, gross: 0.85, nah: 1700 });
  }
  tafeln.forEach(o => tafel({ ...o, gross: 0.85 }));
  GIPFEL.forEach(([name, e, no, m]) => {
    /* höchsten Punkt des Rasters in der Nähe suchen */
    let best = [-1, 0, 0];
    for (let a = -1; a <= 1; a += 0.25)
      for (let b = -1; b <= 1; b += 0.25) {
        const x = H.karteX(e + a),
          y = H.karteY(no + b),
          h = H.boden(x, y);
        if (h > best[0]) best = [h, x, y];
      }
    if (best[1] < -100 || best[1] > B + 100 || best[2] < -100 || best[2] > L + 100) return;
    tafel({
      text: `▲ ${name} ${m} m`,
      x: best[1],
      y: Math.max(best[0], 0) + 18,
      z: best[2],
      farbe: "#6b4a2f",
      gross: 0.8,
      nah: 20000,
      rang: 1
    });
  });

  return {
    szene,
    /* alles, was man im Tunnel nicht sieht */
    aussen: szene.children.filter(o => o.isMesh && o !== spurM && o !== flugM),
    H,
    B,
    L,
    namen,
    innen,
    spurM,
    flugM,
    /* Höhe des gezeichneten Geländes */
    boden: (x, y) => {
      const i = Math.max(0, Math.min(nx - 1, Math.floor((x + RAND) / S))),
        j = Math.max(0, Math.min(ny - 1, Math.floor((y + RAND) / S)));
      return Math.max(hAt(i, j), hAt(i + 1, j), hAt(i, j + 1), hAt(i + 1, j + 1));
    }
  };
}
