/* Fenster in die gezeichnete 3D-Welt: Zeichenfläche, Kamera, Finger und Maus. Nach platz.js der Musterszene, aber in einem beliebigen
   Kasten der Seite statt über den ganzen Bildschirm, und ohne die Adresse je zu ändern.
   sicht: "drei" (Übersicht, drehbar), "auge" (Augenhöhe einer Person), "cockpit" (aus dem Fahrzeug) */
export function macheAnsicht(THREE, AV, kasten, baue, o = {}) {
  const T = THREE,
    PI = Math.PI,
    { klemm } = AV,
    schoen = AV.QU.q > 1,
    B = () => Math.max(2, kasten.clientWidth),
    H = () => Math.max(2, kasten.clientHeight),
    dichte = Math.min(devicePixelRatio || 1, AV.QU.dichte),
    R = new T.WebGLRenderer({ antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: !!o.test });
  R.setPixelRatio(dichte);
  R.toneMapping = T.NoToneMapping;
  kasten.append(R.domElement);
  const S = new T.Scene(),
    wet = AV.wetter(R, S),
    tusche = AV.tusche(R),
    schatten = AV.schatten(R, S),
    see = AV.wasser();
  AV.M.glas.opacity = 0.2;
  AV.nahWeg.value = 0;
  const O = baue();
  S.add(AV.gelaende(), see.m, see.schaum, O.w);
  O.beweg.forEach(g => S.add(g));
  wet.stelle(o.wetter || { zeit: 11, regen: 0 }, true);
  const cam = new T.PerspectiveCamera(38, 1, 0.12, 2600),
    ziel = new T.Vector3(),
    v = new T.Vector3(),
    K = { a: 0.12, h: 0.95, d: 60, x: O.sicht.x, y: 0, z: O.sicht.z },
    Z = { ...K };
  cam.layers.enable(3);
  S.matrixWorldAutoUpdate = false;
  let sicht = "drei",
    wer = 0,
    blick = 0,
    lebt = true,
    zeit = 0,
    alt = 0,
    folgt = false;
  /* ganze Karte ins Bild */
  const uebersicht = (sofort, ganz) => {
      const hoch = H() / B(),
        P = O.P,
        breit = P.x1 - P.x0 + 6,
        tief = (P.z1 - P.z0 + 4) * Math.sin(0.95) + 5,
        t = Math.tan((38 * PI) / 360) * 2;
      Object.assign(Z, { a: 0.12, h: 0.95, x: O.sicht.x, y: 0, z: O.sicht.z, d: Math.max(breit / (t / hoch), tief / t) * 0.98 });
      folgt = false;
      /* kleines Bild: nah heran und der gesteuerten Person folgen */
      if (B() < 640 && !ganz) {
        Z.d = Math.min(Z.d, 34);
        folgt = true;
      }
      if (sofort) Object.assign(K, Z);
    },
    groesse = () => {
      AV.B = B();
      AV.HB = H();
      R.setSize(B(), H());
      cam.aspect = B() / H();
      cam.updateProjectionMatrix();
    };
  groesse();
  uebersicht(true);
  const RO = new ResizeObserver(() => {
    groesse();
    if (sicht === "drei" && !beruehrt) uebersicht(true);
  });
  let beruehrt = false;
  RO.observe(kasten);

  /* ---------- Finger und Maus ---------- */
  const fing = new Map(),
    el = R.domElement;
  let abst = 0,
    tipp = null;
  el.style.touchAction = "none";
  const schieben = (dx, dy) => {
    folgt = false;
    const s = (K.d / H()) * 0.75,
      c = Math.cos(K.a),
      n = Math.sin(K.a);
    Z.x = klemm(Z.x - (dx * c + dy * n * 1.3) * s, O.P.x0 - 8, O.P.x1 + 8);
    Z.z = klemm(Z.z - (-dx * n + dy * c * 1.3) * s, O.P.z0 - 8, 4);
  };
  el.addEventListener("pointerdown", e => {
    tipp = [e.clientX, e.clientY, e.timeStamp];
    try {
      el.setPointerCapture(e.pointerId);
    } catch (x) {
      /* Zeiger schon weg */
    }
    fing.set(e.pointerId, [e.clientX, e.clientY, e.button, e.shiftKey]);
  });
  const los = e => {
    if (
      e.type === "pointerup" &&
      tipp &&
      fing.size === 1 &&
      e.timeStamp - tipp[2] < 400 &&
      Math.hypot(e.clientX - tipp[0], e.clientY - tipp[1]) < 9 &&
      o.tipp
    ) {
      const r = el.getBoundingClientRect(),
        s = new T.Raycaster();
      s.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), cam);
      const p = s.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -0.6), new T.Vector3());
      if (p) o.tipp(...O.P.zurueck(p.x, p.z));
    }
    fing.delete(e.pointerId);
    abst = 0;
  };
  el.addEventListener("pointerup", los);
  el.addEventListener("pointercancel", los);
  el.addEventListener("pointermove", e => {
    const p = fing.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p[0],
      dy = e.clientY - p[1];
    p[0] = e.clientX;
    p[1] = e.clientY;
    if (sicht !== "drei") {
      blick = klemm(blick - dx * 0.005, -1.9, 1.9);
      return;
    }
    beruehrt = true;
    if (fing.size === 2) {
      const [a, b] = [...fing.values()],
        d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (abst) Z.d = klemm((Z.d * abst) / d, 7, 150);
      abst = d;
      schieben(dx / 2, dy / 2);
    } else if (p[2] === 2 || p[3]) schieben(dx, dy);
    else {
      Z.a -= dx * 0.006;
      Z.h = klemm(Z.h + dy * 0.005, 0.12, 1.5);
    }
  });
  el.addEventListener(
    "wheel",
    e => {
      if (sicht !== "drei") return;
      e.preventDefault();
      beruehrt = true;
      Z.d = klemm(Z.d * Math.exp(e.deltaY * 0.0011), 7, 150);
    },
    { passive: false }
  );
  el.addEventListener("contextmenu", e => e.preventDefault());

  /* ---------- Ruhendes bündeln, Schattenebenen, Kleinteile (wie in platz.js) ---------- */
  O.stelle(0, 0);
  const bewegt = new Set(O.beweg);
  O.w.traverse(x => x.userData.bewegt && bewegt.add(x));
  AV.buendeln(O.w, bewegt, schoen ? 32 : 70);
  const ebenen = (x, dyn) => {
    dyn = dyn || bewegt.has(x);
    if (x.isMesh && x.castShadow) x.layers.enable(dyn ? 2 : 1);
    if (x.isLOD && x.levels[0].object.isSkinnedMesh) x.layers.enable(2);
    x.children.forEach(c => ebenen(c, dyn));
  };
  ebenen(S, false);
  const halt = x => {
    if (bewegt.has(x)) return;
    x.updateMatrix();
    x.matrixAutoUpdate = false;
    x.children.forEach(halt);
  };
  halt(O.w);
  S.updateMatrixWorld(true);
  const klein = [];
  S.traverse(x => {
    if (!x.isMesh || x.isSkinnedMesh || x.isInstancedMesh || x.material.type === "ShaderMaterial") return;
    if (!x.geometry.boundingSphere) x.geometry.computeBoundingSphere();
    const r = x.geometry.boundingSphere.radius * x.matrixWorld.getMaxScaleOnAxis();
    if (r < 0.75) klein.push([x, r, x.geometry.boundingSphere.center]);
  });
  let kT = 0;
  const kleinteile = () => {
    const f = H() / 2 / Math.tan((cam.fov * PI) / 360) / (schoen ? 1.3 : 2);
    for (let i = kT++ % 4; i < klein.length; i += 4) {
      const [x, r, m] = klein[i];
      if (r * f > v.copy(m).applyMatrix4(x.matrixWorld).distanceTo(cam.position)) x.layers.enable(0);
      else x.layers.disable(0);
    }
  };
  R.setOpaqueSort(
    (a, b) =>
      a.renderOrder - b.renderOrder ||
      (S.overrideMaterial
        ? AV.sparen.art(a.object) - AV.sparen.art(b.object) || a.id - b.id
        : a.material.id - b.material.id || a.z - b.z || a.id - b.id)
  );
  S.traverse(x => {
    if (x.isMesh && x.material === AV.M.krone) x.material = AV.M.kroneFest;
  });
  if (!schoen) {
    AV.sparen.punkt = 3.2;
    AV.sparen.klein = 4;
  }
  AV.guckloch(O.w, bewegt);
  AV.sparen.merke(S, bewegt);

  /* ---------- Spiegel und Tacho im genau gezeichneten Fahrzeug ---------- */
  const spiegel = makeSpiegel(THREE, AV, R, S);

  /* ---------- Kamera ---------- */
  let versteckt = null;
  const zeigWagen = c => {
      if (versteckt === c) return;
      if (versteckt) {
        versteckt.f.g.visible = true;
        if (versteckt.ich) versteckt.ich.f.g.visible = false;
      }
      versteckt = c;
      if (c && c.ich) {
        c.f.g.visible = false;
        c.ich.f.g.visible = true;
        ebenen(c.g, true);
      }
    },
    auge = { x: 0, y: 1.5, z: 0, w: 0, neu: true },
    winkel = (a, z, k) => {
      let d = z - a;
      d -= Math.round(d / (2 * PI)) * 2 * PI;
      return a + d * k;
    },
    kamera = dt => {
      const hoch = B() < H();
      if (sicht === "cockpit") {
        const c = O.sitz(wer);
        if (c) {
          zeigWagen(c);
          const f = c.ich ? c.ich.f : c.f,
            zwei = f.laenge < 2.6;
          if (c.ich) {
            f.g.scale.copy(c.f.g.scale);
            f.g.rotation.copy(c.f.g.rotation);
            f.tick(c.weg / c.s);
          }
          /* ohne gezeichnetes Inneres: knapp vor der Frontscheibe */
          const a = c.ich ? f.augen : zwei ? [0.35, 1.5, 0] : [f.laenge / 2 + 0.1, f.laenge > 5 ? 1.95 : 1.35, -0.35];
          f.g.updateWorldMatrix(true, false);
          v.set(...a);
          f.g.localToWorld(v);
          cam.position.copy(v);
          const w = -c.g.rotation.y - blick + (hoch && c.ich && !zwei ? 0.16 : 0);
          cam.fov = hoch ? 80 : 66;
          cam.near = 0.1;
          cam.lookAt(v.x + Math.cos(w), v.y - (f.tief || (f.bus ? 0.36 : c.ich ? 0.14 : 0.2)), v.z + Math.sin(w));
          cam.updateProjectionMatrix();
          ziel.set(v.x + Math.cos(w) * 12, 0, v.z + Math.sin(w) * 12);
          AV.M.glas.opacity = 0.05;
          spiegel.setze(c.ich ? c.ich.f : null, c.tempo * 3.6 * 2.35);
          K.d = 26;
          if (c.ich && O.navi) AV.navi.zeig({ x: v.x, z: v.z, kurs: c.g.rotation.y, ...O.navi(wer) });
          return;
        }
      }
      zeigWagen(null);
      spiegel.setze(null);
      AV.M.glas.opacity = 0.2;
      if (sicht === "auge") {
        const p = O.auge(wer);
        if (p) {
          const k = auge.neu ? 1 : 1 - Math.exp(-dt * 9);
          auge.neu = false;
          auge.x += (p.x - auge.x) * k;
          auge.y += (p.y - auge.y) * k;
          auge.z += (p.z - auge.z) * k;
          auge.w = winkel(auge.w, p.w, k);
          const w = auge.w - blick;
          cam.position.set(auge.x + Math.cos(auge.w) * 0.16, auge.y, auge.z + Math.sin(auge.w) * 0.16);
          cam.fov = hoch ? 84 : 72;
          cam.near = 0.1;
          cam.lookAt(cam.position.x + Math.cos(w), auge.y - (hoch ? 0.42 : 0.34), cam.position.z + Math.sin(w));
          cam.updateProjectionMatrix();
          ziel.set(auge.x + Math.cos(w) * 7, 0, auge.z + Math.sin(w) * 7);
          K.d = 20;
          return;
        }
      }
      const g = 1 - Math.exp(-dt * 5);
      if (folgt) {
        const p = O.mitte();
        if (p) {
          Z.x = p[0];
          Z.z = p[1];
        }
      }
      ["a", "h", "d", "x", "y", "z"].forEach(k => (K[k] += (Z[k] - K[k]) * g));
      ziel.set(K.x, K.y, K.z);
      cam.fov = 38;
      cam.position.set(K.x + Math.sin(K.a) * Math.cos(K.h) * K.d, K.y + Math.sin(K.h) * K.d, K.z + Math.cos(K.a) * Math.cos(K.h) * K.d);
      cam.position.y = Math.max(cam.position.y, AV.hoehe(cam.position.x, cam.position.z) + 0.6, AV.kuppe(cam.position.x, cam.position.z) + 0.8, 0.4);
      cam.near = klemm(K.d * 0.03, 0.15, 1.5);
      cam.lookAt(ziel);
      cam.updateProjectionMatrix();
    };
  const lampen = [],
    zeichne = dt => {
      zeit += dt;
      O.stelle(dt, zeit);
      see.tick(zeit);
      kamera(dt);
      O.ducke(cam, dt, sicht === "drei");
      lampen.length = 0;
      wet.tick(dt, zeit, cam, ziel, lampen, sicht === "cockpit" ? { bus: 1 } : null);
      wet.sonne.position.copy(wet.licht);
      S.updateMatrixWorld();
      kleinteile();
      schatten.male(ziel, klemm(K.d * 1.15, 9, 95), wet.licht);
      spiegel.male();
      tusche.male(S, cam, O.beweg);
      if (o.beschrifte) o.beschrifte(cam, B(), H(), v);
    };
  /* Tempo messen: zu langsam → gröberes Bild */
  let n = 0,
    sek = 0,
    stufe = 1,
    gut = 0,
    warte = 3,
    rufe = 0;
  const anpassen = fps => {
      if (fps < 3) return;
      gut = fps > 50 ? gut + 1 : 0;
      const neu = fps < (schoen ? 26 : 32) ? Math.max(0.6, stufe * 0.88) : gut > warte ? Math.min(1, stufe * 1.1) : stufe;
      if (Math.abs(neu - stufe) < 0.02) return;
      if (neu < stufe) warte = Math.min(60, warte * 2);
      gut = 0;
      stufe = neu;
      R.setPixelRatio(dichte * stufe);
    },
    bild = t => {
      rufe = 0;
      if (!lebt || !o.sichtbar()) return;
      rufe = requestAnimationFrame(bild);
      if (t - alt < 9.5) return;
      const dt = Math.min(0.1, (t - alt) / 1000);
      alt = t;
      zeichne(dt);
      AV.sparen.tick(4);
      if (++n && t - sek > 1000) {
        anpassen((n * 1000) / (t - sek));
        n = 0;
        sek = t;
      }
    };
  const weiter = () => {
    if (rufe || !lebt || o.test) return;
    alt = sek = performance.now();
    n = 0;
    rufe = requestAnimationFrame(bild);
  };
  document.addEventListener("visibilitychange", weiter);
  return {
    O,
    R,
    S,
    cam,
    K,
    Z,
    zeichne,
    weiter,
    uebersicht: () => {
      beruehrt = true;
      uebersicht(false, true);
    },
    setze(s, i) {
      if (s !== sicht || i !== wer) {
        blick = 0;
        auge.neu = s !== sicht;
      }
      if (s === "drei" && sicht !== "drei" && !beruehrt) uebersicht(true);
      sicht = s;
      wer = i;
    },
    gradaus: () => (blick = 0),
    /* { zeit: 11 oder 22.5, regen: 0 oder 1 } */
    wetter: w => wet.stelle(w),
    weg() {
      lebt = false;
      cancelAnimationFrame(rufe);
      document.removeEventListener("visibilitychange", weiter);
      RO.disconnect();
      S.traverse(x => x.geometry && x.geometry.dispose());
      R.dispose();
      R.forceContextLoss();
      el.remove();
    }
  };
}

/* Rückspiegel mit echtem Bild nach hinten und Tachonadel, nach main.js der Musterszene */
function makeSpiegel(THREE, AV, R, S) {
  const T = THREE,
    PI = Math.PI,
    schoen = AV.QU.q > 1,
    mat = t =>
      AV.eigen(
        { uniforms: { t: { value: t } }, side: T.DoubleSide },
        "out vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
        "in vec2 u; uniform sampler2D t; void main() { aus = vec4(texture(t, u).rgb, 1.); gInfo = vec4(.5, .5, .5, 0.); }"
      ),
    bau = (w, h) => {
      const rt = new T.WebGLRenderTarget(w, h, { samples: schoen ? 4 : 0 }),
        m = new T.Mesh(new T.PlaneGeometry(1, 1), mat(rt.texture));
      return { rt, m, cam: new T.PerspectiveCamera(16, w / h, 0.5, 400), s: null };
    };
  let wagen = null,
    teile = null,
    nadel = null,
    takt = 0;
  const v = new T.Vector3(),
    form = (w, h) => {
      const r = Math.min(w, h) * 0.3,
        s = new T.Shape(),
        a = w / 2,
        b = h / 2;
      s.moveTo(-a + r, -b);
      s.lineTo(a - r, -b);
      s.quadraticCurveTo(a, -b, a, -b + r);
      s.lineTo(a, b - r);
      s.quadraticCurveTo(a, b, a - r, b);
      s.lineTo(-a + r, b);
      s.quadraticCurveTo(-a, b, -a, b - r);
      s.lineTo(-a, -b + r);
      s.quadraticCurveTo(-a, -b, -a + r, -b);
      const g = new T.ShapeGeometry(s, 6),
        P = g.attributes.position,
        U = g.attributes.uv;
      for (let i = 0; i < P.count; i++) U.setXY(i, 0.5 - P.getX(i) / w, P.getY(i) / h + 0.5);
      return g;
    };
  return {
    setze(f, kmh = 0) {
      if (f !== wagen) {
        if (teile) teile.forEach(t => t.m.removeFromParent());
        if (nadel) nadel.g.removeFromParent();
        wagen = f;
        takt = 0;
        if (f && f.sp) {
          teile = teile || [bau(schoen ? 512 : 320, schoen ? 128 : 80), bau(256, 170), bau(256, 170)];
          const al = [f.sp.innen, ...AV.aussenspiegel(f)];
          teile.forEach((t, i) => {
            const s = al[i];
            t.s = s;
            if (!s) return;
            t.m.geometry.dispose();
            t.m.geometry = form(s.b, s.h);
            if (s.g) {
              t.m.position.set(-0.008, 0, 0);
              t.m.rotation.y = -PI / 2;
              s.g.userData.halter.add(t.m);
            } else {
              t.m.position.set(...s.p);
              t.m.rotation.y = -PI / 2 + s.dreh;
              f.g.add(t.m);
            }
            t.cam.fov = s.fov || (i ? (s.hoch ? 32 : 17) : 16);
            t.cam.aspect = i || s.fov ? s.b / s.h : 4;
            t.cam.updateProjectionMatrix();
          });
        }
        if (f && f.tacho) {
          if (!nadel) {
            const n = new T.Mesh(
                new T.BoxGeometry(0.0015, 0.0035, 0.052).translate(0, 0, 0.022),
                AV.farbstift({ vertexColors: false, color: "#ff5a3a" }, 4, { tusche: 0 })
              ),
              g = new T.Group();
            g.add(n);
            nadel = { n, g };
          }
          nadel.g.position.set(...f.tacho.p);
          nadel.g.rotation.z = f.tacho.neig;
          nadel.n.position.set(...(f.tacho.vor || [0, 0, 0]));
          nadel.n.scale.z = f.tacho.l / 0.052;
          f.g.add(nadel.g);
        }
      }
      if (f && f.tacho && nadel) nadel.n.rotation.x = ((-225 + 270 * Math.min(1, Math.abs(kmh) / f.tacho.max)) * PI) / 180;
    },
    male() {
      if (!wagen || !teile || !wagen.sp || takt++ % 2) return;
      /* reihum: innen, links aussen, innen, rechts aussen */
      const n = takt >> 1,
        dran = teile[1].s && n > 3 ? (n % 2 ? (teile[2].s && n % 4 === 1 ? 2 : 1) : 0) : -1;
      teile.forEach((t, i) => {
        if (!t.s || (dran >= 0 && i !== dran)) return;
        wagen.g.localToWorld(v.set(...t.s.von));
        t.cam.position.copy(v);
        wagen.g.localToWorld(v.set(...t.s.nach));
        t.cam.lookAt(v);
        AV.sparen.kamera(t.cam, t.rt.height);
        wagen.g.visible = false;
        R.setRenderTarget(t.rt);
        R.render(S, t.cam);
        R.setRenderTarget(null);
        wagen.g.visible = true;
      });
    }
  };
}
