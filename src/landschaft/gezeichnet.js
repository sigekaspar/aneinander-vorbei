// 3D-Ansicht im Stil der neuen gezeichneten 3D-Welt (Bausteine: src/welt3d/lade.js).
// Spiegelt, was in der einfachen Szene von welt3d.js liegt: Teile, Fahrzeuge, Leute und Markierungen. Darum bleibt die Bedienung gleich.
// Masse: 1 mm auf der Karte = 0.085 m in der 3D-Welt.
import * as T from "three";
import { neueWelt } from "../welt3d/lade.js";
import { teilBild, dinge, ecken } from "./zeichnen.js";
import { Bau as Einfach, berg, turm } from "./welt3d.js";
import { FAHRZEUGE } from "./fahrt.js";
import { stoppBild } from "./ereignisbild.js";
import { textur } from "./bilder.js";
const M = 0.085,
  HAUS = 1.5, // die Häuser der 3D-Welt sind grösser als die auf der Karte
  RUHE = 22; // so viele Bilder braucht die Zeichnung, bis sie ganz ruhig ist
const HAAR = ["#3a2618", "#c9a05a", "#8a4a2a", "#1d1410", "#5b4636"],
  KRONE = ["#52c465", "#77cf5a", "#3fb060"];
// Die 3D-Welt rechnet mit Farbräumen, der Baumodus nicht: nur beim Bauen umstellen
const mitFarben = f => {
  const alt = T.ColorManagement.enabled;
  T.ColorManagement.enabled = true;
  try {
    return f();
  } finally {
    T.ColorManagement.enabled = alt;
  }
};
const loesche = (g, bilder) =>
  g.traverse(o => {
    if (!o.geometry || o.isInstancedMesh) return;
    o.geometry.dispose();
    if (bilder && o.userData.eigen) {
      o.material.map && o.material.map.dispose();
      o.material.dispose();
    }
  });

export class Gezeichnet {
  constructor(W) {
    this.W = W;
    mitFarben(() => this.richteEin());
  }
  richteEin() {
    const W = this.W,
      klein = matchMedia("(pointer:coarse)").matches || innerWidth < 700,
      AV = (this.AV = neueWelt(klein ? "handy" : "schoen", W.w, W.h));
    AV.ohneNah = true;
    this.dichte = Math.min(window.devicePixelRatio || 1, klein ? 1.5 : AV.QU.dichte);
    this.grob = 1;
    const S = (this.s = new T.Scene());
    this.wetter = AV.wetter(W.r, S);
    this.wetter.kuppel.visible = this.wetter.wolken.visible = false;
    this.wetter.stelle({ zeit: 11, regen: 0 }, true);
    this.tusche = AV.tusche(W.r);
    this.schatten = AV.schatten(W.r, S);
    AV.nahWeg.value = 0;
    AV.M.glas.opacity = 0.2;
    this.k = new T.PerspectiveCamera(28, 1, 1, 4000);
    this.k.layers.enable(3);
    this.ziel = new T.Vector3();
    this.teile = new Map();
    this.fz = new Map();
    this.leute = new Map();
    this.dinge = new Map();
    this.karton = new Map();
    this.zeichen = new Map();
    this.flach = new Map();
    this.beweg = [];
    this.wald = new T.Group();
    S.add(this.wald);
    const fein = AV.QU.q > 1;
    this.baum = KRONE.map((c, i) => AV.pflanzen.laubbaum(i + 2, c, fein));
    this.tanne = AV.pflanzen.tanne(1, fein ? 1 : 0);
    // weisses Blatt unter der Landschaft
    const b = new AV.Bau(0);
    b.gitter("fern", "#ffffff", [
      [
        [-4000, -1.07, -4000],
        [-4000, -1.07, 4000]
      ],
      [
        [4000, -1.07, -4000],
        [4000, -1.07, 4000]
      ]
    ]);
    S.add(b.fertig(false));
    this.zeit = 0;
    this.rest = RUHE;
  }
  ebene(g, nr) {
    g.traverse(o => o.isMesh && o.castShadow && o.layers.enable(nr));
  }

  // ---------- Teile ----------
  boden(n, t) {
    const E = ecken(n),
      p = [],
      uv = [],
      norm = [];
    for (let i = 0; i < n; i++)
      for (const z of [[0, 0], E[(i + 1) % n], E[i]]) {
        p.push(z[0] * M, 0, z[1] * M);
        uv.push(0.5 + z[0] / 180, 0.5 - z[1] / 180);
        norm.push(0, 1, 0);
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(norm, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    const tx = new T.CanvasTexture(teilBild(t, this.AV.QU.q > 1 ? 640 : 384, true));
    tx.colorSpace = T.SRGBColorSpace;
    tx.anisotropy = this.W.aniso;
    const m = new T.Mesh(g, this.AV.farbstift({ map: tx, vertexColors: false }, 9, { tusche: 0 }));
    m.userData.eigen = true;
    return m;
  }
  // tief: Häuser, die gerade jemanden verdecken, werden flach
  teil(n, t, tief = []) {
    const AV = this.AV,
      g = new T.Group(),
      b = new AV.Bau(1),
      baeume = [],
      E = ecken(n);
    b.grob = 0.05;
    E.forEach((a, i) => {
      const c = E[(i + 1) % n];
      b.viereck(
        "matt",
        "#efe4cc",
        [a[0] * M, -1.05, a[1] * M],
        [c[0] * M, -1.05, c[1] * M],
        [c[0] * M, -0.01, c[1] * M],
        [a[0] * M, -0.01, a[1] * M]
      );
    });
    for (const d of dinge(t)) {
      if (d.aus) continue;
      if (d.o === "baum" || d.o === "tanne") baeume.push(d);
      else if (d.auto) {
        if (d.auto === 1) {
          const f = AV.auto({ farbe: d.f });
          AV.giesse(f.g);
          f.g.scale.setScalar((d.w * M) / f.laenge);
          f.g.position.set(d.x * M, 0, d.y * M);
          f.g.rotation.y = -d.a;
          g.add(f.g);
        }
      } else b.bei(d.x * M, 0, d.y * M, 0, -d.a, 0, tief.includes(d) ? [1, 0.1, 1] : 1, () => this.ding(b, d));
    }
    AV.rauch.length = 0; // kein Rauch: das Bild steht still, wenn niemand etwas tut
    g.add(b.fertig(), this.boden(n, t));
    this.ebene(g, 1);
    g.userData.baeume = baeume;
    return g;
  }
  // Ein Haus, eine Kiste oder ein Berg, Mitte im Ursprung
  ding(b, d) {
    const m = v => v * M;
    if (d.o === "beet") {
      b.zyl("laub", d.f === "#6db7ff" ? "#8fd0ff" : "#5fbf5e", [0, 0, 0], [0, 0.22, 0], m(d.r), m(d.r) * 0.92, 18);
      if (d.f === "#6db7ff") {
        b.ring("stein", "#cfc8ba", 0, 0, 0, 0.01, 0.01);
        b.zyl("stein", "#cfc8ba", [0, 0.2, 0], [0, 0.9, 0], 0.16, 0.1, 10);
      } else
        for (let i = 0; i < 7; i++)
          b.kugel("laub", d.f, Math.cos(i * 2.4) * m(d.r) * 0.6, 0.27, Math.sin(i * 2.4) * m(d.r) * 0.6, 0.08, 0.07, 0.08, 6);
    } else if (d.o === "kiste") this.kiste(b, d);
    else if (d.o === "stadt") this.block(b, d);
    else if (d.o === "berg" || d.k === "T") {
      const B = new Einfach();
      (d.o === "berg" ? berg : turm)(B, { ...d, x: 0, y: 0, a: 0 });
      const p = new Float32Array(B.p.map(m)),
        f = B.f;
      b.roh(
        { attributes: { position: { array: p, count: p.length / 3 }, normal: { array: new Float32Array(B.n) } } },
        "matt",
        (x, y, z, i) =>
          "#" +
          [0, 1, 2]
            .map(j =>
              Math.round(f[i * 3 + j] * 255)
                .toString(16)
                .padStart(2, "0")
            )
            .join("")
      );
    } else {
      const l = m(d.w) / HAUS,
        t = m(d.h) / HAUS,
        grau = /^#(c9|d9|a3)/.test(d.f || ""),
        n = grau ? (d.z > 0.5 ? 1 : 4) : [0, 2, 3][Math.floor((d.z || 0) * 3)];
      b.bei(0, 0, 0, 0, 0, 0, HAUS / 2 + 0.25, () =>
        this.AV.FORM.haus(
          b,
          {},
          { x: 0, z: 0, ry: 0, l: (l * HAUS) / (HAUS / 2 + 0.25), t: (t * HAUS) / (HAUS / 2 + 0.25), name: "", tief: d.z > 0.6 ? 0 : 1 },
          n
        )
      );
      if (d.k === "d" || d.k === "G" || d.k === "g") {
        const x = -m(d.w) * 0.5 - 0.1,
          h = d.k === "d" ? 5.4 : 4.4;
        b.kiste("putz", "#ffffff", x, h / 2, 0, 0.95, h, 0.95);
        b.zyl("ziegel", d.k === "d" ? "#ff5a4e" : "#9aa5ad", [x, h, 0], [x, h + (d.k === "d" ? 2.1 : 0.8), 0], 0.8, 0.04, 4);
        b.zyl("matt", "#ffffff", [x, h - 0.6, 0.47], [x, h - 0.6, 0.52], 0.32, 0.32, 16);
        b.kiste("matt", "#1d1d1d", x, h - 0.5, 0.54, 0.05, 0.24, 0.02);
        b.kiste("matt", "#1d1d1d", x + 0.08, h - 0.6, 0.54, 0.18, 0.05, 0.02);
      }
    }
  }
  kiste(b, d) {
    const w = d.w * M,
      h = d.h * M,
      y0 = d.y0 * M,
      y1 = d.y1 * M;
    b.kiste("matt", d.f, 0, (y0 + y1) / 2, 0, w, y1 - y0, h, 0.03);
    if (!d.streif) return;
    const quer = d.h > d.w,
      L = Math.max(d.w, d.h),
      f = d.f === "#ffd23a" ? "#1d1d1d" : d.f === "#ffffff" ? "#ff9a3a" : "#ffffff";
    for (let i = -L / 2 + 5; i < L / 2 - 2; i += 9)
      b.kiste("matt", f, quer ? 0 : i * M, (y0 + y1) / 2, quer ? i * M : 0, quer ? w + 0.02 : 0.37, y1 - y0 + 0.02, quer ? 0.37 : h + 0.02);
  }
  // Stadthaus mit flachem Dach
  block(b, d) {
    const w = d.w * M - 0.14,
      h = d.h * M - 0.14,
      H = d.hoch * M,
      wand = ["#ffffff", "#fff6da", "#fdeccb", "#eef2f4"][Math.floor(d.z * 4)];
    b.kiste("putz", wand, 0, H / 2, 0, w, H, h);
    b.kiste("matt", /^#ff5/.test(d.f) ? "#ff5a4e" : "#c9c9c9", 0, H + 0.09, 0, w + 0.2, 0.18, h + 0.2, 0.03);
    b.kiste("matt", "#d8d2c6", w * 0.18, H + 0.36, 0, w * 0.3, 0.42, h * 0.3);
    const fenster = (x, y, z, quer) => {
      b.kiste("matt", "#fbfaf6", x, y, z, quer ? 0.05 : 0.42, 0.5, quer ? 0.42 : 0.05);
      b.kiste("raum", "#4d6b80", x * (quer ? 1.006 : 1), y, z * (quer ? 1 : 1.006), quer ? 0.05 : 0.32, 0.4, quer ? 0.32 : 0.05);
    };
    for (let y = 0.62; y + 0.4 < H; y += 0.77)
      for (const s of [-1, 1]) {
        for (const x of [-0.33, -0.11, 0.11, 0.33]) if (y > 1 || s < 0 || x !== 0.11) fenster(x * w, y, (s * h) / 2, false);
        for (const z of [-0.25, 0.25]) fenster((s * w) / 2, y, z * h, true);
      }
    b.kiste("holz", "#8a5b38", 0.11 * w, 0.42, h / 2, 0.42, 0.84, 0.06);
  }
  // Bäume und Häuser zwischen Kamera und einer Person ducken sich
  verdeckt() {
    const W = this.W,
      u = Math.sin(W.yaw),
      v = Math.cos(W.yaw),
      leute = W.leute ? [...W.leute.da.values()].filter(f => f.m.visible).map(f => f.m.position) : [],
      steil = Math.tan(W.schraeg);
    return (e, d, r, hoch) => {
      const g = e.q,
        c = Math.cos(g.rotation.y),
        s = Math.sin(g.rotation.y),
        x = g.position.x + d.x * c + d.y * s,
        z = g.position.z - d.x * s + d.y * c;
      return leute.some(p => {
        const a = x - p.x,
          b = z - p.z,
          vor = a * u + b * v;
        return vor > 0 && vor < hoch * steil + r && Math.abs(a * v - b * u) < r + 5;
      });
    };
  }
  ducke() {
    const W = this.W,
      l = W.leute ? [...W.leute.da.values()].filter(f => f.m.visible) : [],
      key = l.length
        ? [Math.round(W.yaw * 12), ...l.map(f => Math.round(f.m.position.x / 4) + "," + Math.round(f.m.position.z / 4))].join()
        : "";
    if (key === this.duckKey) return false;
    this.duckKey = key;
    const zu = this.verdeckt();
    let anders = false;
    for (const [k, e] of this.teile) {
      const { n, t } = e.q.userData,
        tief = dinge(t).filter(d => ["haus", "stadt", "ort"].includes(d.o) && zu(e, d, d.w / 2, d.hoch || 40)),
        neu = tief.map(d => dinge(t).indexOf(d)).join();
      if (neu === (e.tief || "")) continue;
      this.s.remove(e.g);
      loesche(e.g, true);
      this.stelleTeil(k, e.q, tief).tief = neu;
      anders = true;
    }
    return anders || !!l.length;
  }
  stelleTeil(k, q, tief) {
    const g = mitFarben(() => this.teil(q.userData.n, q.userData.t, tief)),
      e = { q, g };
    g.rotation.y = q.rotation.y;
    g.position.set(q.position.x * M, q.position.y * M, q.position.z * M);
    this.s.add(g);
    g.updateMatrixWorld(true);
    this.AV.sparen.merke(g);
    this.teile.set(k, e);
    return e;
  }
  pflanze() {
    this.wald.traverse(o => o.isInstancedMesh && o.dispose());
    this.wald.clear();
    const l = [[], [], [], []];
    const zu = this.verdeckt();
    for (const e of this.teile.values()) {
      const g = e.g;
      g.updateMatrix();
      const c = Math.cos(g.rotation.y),
        s = Math.sin(g.rotation.y);
      for (const d of g.userData.baeume) {
        const x = d.x * M,
          z = d.y * M,
          i = d.o === "tanne" ? 3 : Math.floor(d.z * 3);
        l[i].push([
          g.position.x + x * c + z * s,
          0,
          g.position.z - x * s + z * c,
          d.r * (i === 3 ? 0.062 : 0.068) * (zu(e, d, d.r * 1.4, d.r * 4) ? 0.32 : 1),
          d.z * 6,
          1 + d.z * 0.2,
          0.92 + d.z * 0.16
        ]);
      }
    }
    l.forEach(
      (p, i) =>
        p.length &&
        this.wald.add(
          this.AV.pflanzen.streu(i === 3 ? this.tanne : this.baum[i], p, true, i === 3 ? this.AV.M.laub : this.AV.M.kroneFest, 1)
        )
    );
    this.ebene(this.wald, 1);
    this.wald.updateMatrixWorld(true);
    this.AV.sparen.merke(this.wald);
  }

  // ---------- Fahrzeuge und Leute ----------
  // Eigene Zeichnung als Kartonfigur: steht aufrecht und dreht sich zur Kamera. liegt: Flugzeug von oben, bleibt flach
  pappe(k, hoch, breit, liegt) {
    const AV = this.AV,
      g = new T.Group();
    textur(k, t =>
      mitFarben(() => {
        const h = Math.min(hoch, breit / t.f) * M,
          tx = AV.leinwand(512, 512, (x, w) => x.drawImage(t.i, 0, 0, w, w)),
          m = new T.Mesh(new T.PlaneGeometry(h * t.f, h), AV.bildMat(tx));
        m.userData.eigen = true;
        m.material.alphaTest = 0.4;
        m.material.side = T.DoubleSide;
        m.frustumCulled = m.castShadow = false;
        if (liegt !== undefined) {
          m.geometry
            .rotateX(-Math.PI / 2)
            .rotateY((liegt * Math.PI) / 180)
            .translate(0, 0.6, 0);
        } else {
          m.geometry.translate(0, h / 2, 0);
          const wo = new T.Vector3();
          m.onBeforeRender = (r, sz, cam) => {
            wo.setFromMatrixPosition(g.matrixWorld);
            const c = cam.matrixWorld.elements;
            m.matrixWorld.makeRotationY(Math.atan2(c[12] - wo.x, c[14] - wo.z)).setPosition(wo);
            m.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, m.matrixWorld);
          };
        }
        g.add(m);
        this.W.neu();
      })
    );
    const aussen = new T.Group();
    aussen.add(g);
    return aussen;
  }
  wagen(f) {
    if (f.x.bild && textur(f.x.bild.k, () => {})) {
      const F = FAHRZEUGE[f.x.art],
        n = f.wagen.length,
        L = F.L / (F.z === "G" ? n : 1);
      return {
        teile: f.wagen.map((w, i) =>
          i && F.z !== "G"
            ? new T.Group()
            : F.z === "P"
              ? this.pappe(f.x.bild.k, L, L, f.x.bild.v)
              : this.pappe(f.x.bild.k, Math.min(L, 60), L, undefined)
        ),
        v: null,
        s: 1,
        weg: 0
      };
    }
    const AV = this.AV,
      x = f.x,
      F = FAHRZEUGE[x.art],
      o = { farbe: x.farbe, linie: String(x.linie || x.nr + 1) },
      neu = {
        velo: () => AV.velo(o),
        toeff: () => AV.motorrad(o),
        auto: () => AV.auto({ ...o, leute: 1 }),
        taxi: () => AV.auto({ ...o, farbe: "#f4efe2", taxi: 1, leute: 1 }),
        pizza: () => AV.pizza(o),
        polizei: () => AV.polizei({}),
        ambulanz: () => AV.ambulanz({}),
        feuerwehr: () => AV.feuerwehr({}),
        kleinbus: () => AV.kleinbus(o),
        lastwagen: () => AV.lastwagen({ ...o, typ: "plane" }),
        bus: () => AV.gelenkbus(o)
      }[x.art];
    if (!neu) return this.gleisWasserLuft(f, F, o);
    const v = neu(),
      s = (F.L * M) / v.laenge,
      // Lange Fahrzeuge sind auf der Karte gekürzt, aber gleich breit
      masse = [s, s < 0.8 ? s * 1.12 : s, s < 0.8 ? Math.min(s * 1.4, (F.W * M) / 2.55) : s];
    const teile = (v.glieder || [v.g]).map((g, i) => {
      const G = new T.Group();
      if (v.glieder) g.position.x -= ((i ? -1 : 1) * v.laenge) / 4;
      G.scale.set(...masse);
      G.add(g);
      const aussen = new T.Group();
      aussen.add(G);
      return aussen;
    });
    return { teile, v, s, weg: 0 };
  }
  // Unfall, Brand, Absperrung, Stopptafel … (Stücke aus ereignisbild.js)
  ereignis(f) {
    const AV = this.AV,
      g = new T.Group(),
      b = new AV.Bau(1),
      stell = (v, o, s, y = 0) => {
        v.position.set(o.x * M, y, o.z * M);
        v.rotation.y += o.a || 0;
        v.scale.setScalar(s);
        g.add(v);
      };
    for (const o of f.liste) {
      const x = o.x * M,
        z = o.z * M;
      if (o.f === "kiste") b.kiste(o.hell ? "licht" : "lack", o.c, x, o.y * M, z, o.l * M, o.h * M, o.w * M);
      else if (o.f === "platte") b.kiste("licht", o.c, x, 0.05, z, o.l * M, 0.06, o.w * M);
      else if (o.f === "kegel") b.zyl(o.hell ? "licht" : "lack", o.c, [x, o.y * M, z], [x, (o.y + o.h) * M, z], o.r * M, 0.02, 10);
      else if (o.f === "stein") b.kugel(o.laub ? "laub" : "matt", o.c, x, o.r * 0.55 * M, z, o.r * M, o.r * 0.8 * M, o.r * 0.9 * M, 7);
      else if (o.f === "klappe")
        b.bei(x, 0.3, z, 0, 0, -o.s * 0.75, 1, () => b.kiste("matt", o.c, (-o.s * o.l * M) / 2, 0, 0, o.l * M, 0.25, o.w * M));
      else if (o.f === "tafel") {
        b.zyl("metall", "#8b9197", [x, 0, z], [x, 2.7, z], 0.05, 0.05, 8);
        const t = new T.CanvasTexture(stoppBild());
        t.colorSpace = T.SRGBColorSpace;
        const m = new T.Mesh(
          new T.CircleGeometry(0.62, 8, Math.PI / 8),
          AV.farbstift({ map: t, vertexColors: false, side: T.DoubleSide }, 0, { tusche: 0 })
        );
        m.userData.eigen = true;
        m.position.set(x - 0.07, 2.7, z);
        m.rotation.y = -Math.PI / 2;
        g.add(m);
      } else if (o.f === "wolke") {
        const m = new T.Mesh(
          new T.SphereGeometry(o.r * M, 14, 10).scale(1, 0.5, 1),
          AV.farbstift({ vertexColors: false, color: o.c, transparent: true, opacity: o.dicht, depthWrite: false }, 0, { tusche: 0 })
        );
        m.userData.eigen = true;
        m.position.set(x, o.y * M, z);
        g.add(m);
      } else if (o.f === "mensch") stell(AV.person({ jacke: o.c }), o, 1);
      else if (o.f === "liegt") {
        const p = AV.person({ jacke: o.c });
        p.rotation.z = Math.PI / 2;
        stell(p, o, 1, 0.25);
      } else if (o.f === "velo") stell(AV.velo({ farbe: o.c }).g, o, 1);
      else {
        const v = AV.auto({ farbe: o.c, leute: 0 });
        stell(v.g, o, (44 * M) / v.laenge);
      }
    }
    g.add(b.fertig(false));
    const aussen = new T.Group();
    aussen.add(g);
    return { teile: [aussen], v: null, s: 1, weg: 0 };
  }
  // Züge, Schiffe und Flugzeuge der 3D-Welt, eingepasst in die Masse der Karte
  gleisWasserLuft(f, F, o) {
    const AV = this.AV,
      lang = (F.L * M) / f.wagen.length - (f.wagen.length > 1 ? 0.17 : 0), // Lücke zwischen den Wagen
      breit = F.W * M,
      neu = {
        zug: i => (i ? AV.personenwagen({ ...o, nr: 1, klasse: "2", ende: 1 }) : AV.lok(o)),
        gueterzug: i => (i ? AV.gueterwagen({ ...o, typ: 0, ende: 1 }) : AV.lok(o)),
        boot: () => AV.salonschiff(o),
        ic: i => (i ? AV.personenwagen({ ...o, nr: 1, klasse: "1", ende: 1 }) : AV.lok(o)),
        frachter: () => AV.kiesschiff(o),
        faehre: () => AV.faehre(o),
        container: () => AV.containerschiff(o),
        segelboot: () => AV.segelschiff(o),
        kontroll: () => AV.kontrollschiff(o),
        paddelboot: () => AV.paddelboot(o),
        gross: () => AV.grossflugzeug({ ...o, typ: "Beluga" }),
        helikopter: () => AV.helikopter({ ...o, flug: 1 }),
        zeppelin: () => AV.zeppelin(o),
        jet: () => AV.duesenflugzeug(o),
        propeller: () => AV.propellerflugzeug({ ...o, flug: 1 })
      }[f.x.art],
      alle = f.wagen.map((w, i) => {
        const v = neu(i),
          b = new T.Box3().setFromObject(v.g),
          s = lang / v.laenge,
          quer = breit / (b.max.z - b.min.z),
          G = new T.Group(),
          aussen = new T.Group();
        // Flugzeuge behalten ihre Form, Züge und Schiffe sind auf der Karte kürzer als in echt
        if (F.z === "P") G.scale.setScalar(Math.min(s, quer * 1.1));
        else G.scale.set(s, Math.min(s * 1.4, Math.max(s, quer)), Math.min(s * 1.6, quer));
        G.add(v.g);
        aussen.add(G);
        return { v, s, aussen };
      });
    return {
      teile: alle.map(a => a.aussen),
      v: {
        tick: weg =>
          alle.forEach(({ v, s }) => {
            if (v.tick) v.tick(weg / s);
            if (v.dreh) v.dreh(weg * 4);
          })
      },
      s: 1,
      weg: 0
    };
  }
  figur(x) {
    const AV = this.AV,
      L = AV.leute,
      alt = AV.person,
      w = /^(Lina|Frau|Zoe|Anna|Mama)/.test(x.name),
      e = { jacke: x.farbe, haar: x.art === "rollator" ? "#e6e6e6" : HAAR[x.nr % 5] };
    if (x.art === "kinderwagen" && w) Object.assign(e, { bart: undefined, frau: 1, frisur: "lang" });
    if (x.art === "rollator" && !w)
      Object.assign(e, { frau: 0, frisur: "glatze", rock: undefined, hose: "#54483c", ohrring: 0, bart: "schnauz" });
    if (x.art === "rollstuhl") Object.assign(e, w ? { frau: 1, frisur: "lang" } : { frisur: "seite" });
    if (x.art === "joggerin" && !w) Object.assign(e, { frau: 0, frisur: "kurz" });
    if (x.art === "kind") Object.assign(e, { leucht: undefined, frau: w ? 1 : 0, frisur: w ? "zopf" : "kurz", gross: 0.74 });
    AV.person = o => alt({ ...o, ...e });
    const p = (
      { kind: L.kindergarten, joggerin: L.rennen, rollator: L.rollator, rollstuhl: L.rollstuhl, kinderwagen: L.kinderwagen }[x.art] ||
      (w ? L.koffer : L.geschaeft)
    )();
    AV.person = alt;
    p.g.position.x = { kinderwagen: -0.5, rollator: -0.22 }[x.art] || 0;
    const g = new T.Group();
    g.add(p.g);
    return { teile: [g], v: p, s: 1, weg: 0 };
  }
  dazu(k) {
    for (const g of k.teile) {
      this.s.add(g);
      g.updateMatrixWorld(true);
      this.ebene(g, 2);
      g.traverse(o => o.isLOD && o.levels[0].object.isSkinnedMesh && o.layers.enable(2));
      this.AV.sparen.merke(g, new Set([g]));
    }
    k.v && k.v.tick(0);
    return k;
  }
  folge(karte, quelle, baue, lage) {
    for (const [q, k] of karte)
      if (!quelle.has(q)) {
        for (const g of k.teile) {
          this.s.remove(g);
          loesche(g, true);
        }
        karte.delete(q);
      }
    for (const q of quelle) {
      let k = karte.get(q);
      if (!k) karte.set(q, (k = this.dazu(mitFarben(() => baue(q)))));
      lage(q).forEach((m, i) => {
        const g = k.teile[i],
          x = m.position.x * M,
          z = m.position.z * M;
        g.visible = m.visible;
        if (!i && k.v) {
          const dx = x - g.position.x,
            dz = z - g.position.z,
            l = dx * Math.cos(m.rotation.y) - dz * Math.sin(m.rotation.y);
          if (Math.abs(l) > 1e-4 && Math.abs(l) < 6) k.v.tick((k.weg += l) / k.s);
        }
        g.position.set(x, (m.userData.hoch || 0) * M, z);
        g.rotation.y = m.rotation.y;
        if (m.visible) this.beweg.push(g);
      });
    }
  }

  // ---------- Markierungen: gleiche Formen wie in der Draufsicht, als flache Farbe auf dem Boden ----------
  markiere() {
    const W = this.W,
      l = [...W.plaetze, ...(W.rahmen ? [W.rahmen] : [])];
    if (W.flotte) {
      l.push(...W.flotte.wege.children);
      for (const f of W.flotte.fz.values()) for (const w of f.wagen) w.rahmen.visible && l.push(w.rahmen);
    }
    if (W.leute && W.leute.ring.visible) l.push(W.leute.ring);
    const da = new Set(l);
    for (const [q, m] of this.zeichen)
      if (!da.has(q)) {
        this.s.remove(m);
        this.zeichen.delete(q);
      }
    for (const q of l) {
      let m = this.zeichen.get(q);
      if (!m) {
        const c = q.material.color,
          k = q.material.map ? q.material.uuid : c.getHexString() + q.material.opacity;
        if (!this.flach.has(k)) {
          const bild = !!q.material.map;
          this.flach.set(
            k,
            this.AV.eigen(
              {
                uniforms: { f: { value: new T.Vector4(c.r, c.g, c.b, q.material.opacity) }, t: { value: q.material.map } },
                transparent: true,
                depthWrite: false,
                side: T.DoubleSide
              },
              `out vec2 u; void main() { ${bild ? "u = uv;" : "u = vec2(0.);"} gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
              `in vec2 u; uniform vec4 f; uniform sampler2D t; void main() { aus = ${bild ? "vec4(texture(t, u).rgb, 1.)" : "f"}; gInfo = vec4(0.); }`
            )
          );
        }
        m = new T.Mesh(q.geometry, this.flach.get(k));
        m.renderOrder = 1 + q.renderOrder * 0.1;
        this.s.add(m);
        this.zeichen.set(q, m);
      }
      m.position.copy(q.position).multiplyScalar(M);
      // bei weitem Abstand etwas höher, sonst flimmert die Farbe mit dem Boden
      if (q.position.y > 0) m.position.y += 0.02 + (this.W.d * M) / 6000;
      m.rotation.copy(q.rotation);
      m.scale.copy(q.scale).multiplyScalar(M);
    }
  }

  gleiche() {
    const W = this.W;
    let neu = false,
      baum = false;
    for (const [k, e] of this.teile)
      if (W.teile.get(k) !== e.q) {
        this.s.remove(e.g);
        loesche(e.g, true);
        this.teile.delete(k);
        baum = true;
      }
    for (const [k, q] of W.teile) {
      let e = this.teile.get(k);
      if (!e) {
        e = this.stelleTeil(k, q);
        this.duckKey = null;
        baum = true;
      }
      const y = q.position.y * M;
      if (e.g.position.y !== y) {
        e.g.position.y = y;
        neu = true;
      }
    }
    if (!W.anim.size && this.ducke()) baum = true;
    if (baum) this.pflanze();
    if (baum || neu) this.schatten.neu();
    this.beweg.length = 0;
    if (W.flotte)
      this.folge(
        this.fz,
        new Set(W.flotte.fz.values()),
        f => this.wagen(f),
        f => f.wagen.map(w => ((w.m.userData.hoch = w.hoch * 95), w.m))
      );
    if (W.leute)
      this.folge(
        this.leute,
        new Set(W.leute.da.values()),
        f => this.figur(f.x),
        f => [f.m]
      );
    if (W.bilder)
      this.folge(
        this.karton,
        new Set(W.bilder.da.values()),
        f => ({ teile: [this.pappe(f.k, f.g * 1.25, f.breit * 1.25)], v: null, s: 1, weg: 0 }),
        f => [f.m]
      );
    if (W.ereignis)
      this.folge(
        this.dinge,
        new Set(W.ereignis.da.values()),
        f => this.ereignis(f),
        f => [f.m]
      );
    this.markiere();
  }
  // Ein Bild zeichnen. Liefert true, solange die Zeichnung noch ruhiger wird
  male(bewegt) {
    const W = this.W,
      k = this.k,
      jetzt = performance.now();
    this.miss(jetzt);
    if (bewegt) {
      this.gleiche();
      this.rest = RUHE;
    }
    k.aspect = W.k.aspect;
    k.near = Math.max(0.5, W.d * M * 0.3);
    k.far = W.d * M * 5 + 200;
    k.position.copy(W.k.position).multiplyScalar(M);
    k.up.copy(W.k.up);
    k.lookAt(W.x * M, 0, W.z * M);
    k.updateProjectionMatrix();
    this.ziel.set(W.x * M, 0, W.z * M);
    this.wetter.tick(0, 0, k, this.ziel, [], null);
    this.AV.U.uNebel.value = 1 / 20000;
    this.wetter.sonne.position.copy(this.wetter.licht);
    this.s.updateMatrixWorld();
    this.schatten.male(this.ziel, Math.max(12, Math.min(130, W.d * M * 0.42)), this.wetter.licht);
    this.tusche.male(this.s, k, this.beweg);
    this.AV.sparen.tick(4);
    return --this.rest > 0;
  }
  // Zu langsam: gröber zeichnen
  miss(t) {
    const d = t - (this.alt || 0);
    this.alt = t;
    if (d > 400) return;
    this.zeiten = [...(this.zeiten || []), d].slice(-12);
    if (this.zeiten.length < 12 || this.grob <= 0.6) return;
    if (this.zeiten.reduce((a, b) => a + b) / 12 > 48) {
      this.grob = Math.max(0.6, this.grob * 0.85);
      this.zeiten = [];
      this.scharf(true);
    }
  }
  scharf(an) {
    const r = an ? this.dichte * this.grob : this.W.dichte;
    if (Math.abs(this.W.r.getPixelRatio() - r) > 0.01) this.W.r.setPixelRatio(r);
  }
}
