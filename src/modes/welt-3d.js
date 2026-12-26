/* 3D-Ansicht der Realen Welt: gleiches Spiel, gleicher Stand, nur ein anderer Blick. Umschalten jederzeit mit «Draufsicht | 3D».
   Blicke: «Ganze Welt» (schieben, zoomen, drehen), «Mitfahren» (hinter dem gewählten Fahrzeug) und «Von vorne» (Führerstand).
   Gezeichnet wird nur, wenn sich etwas bewegt: das spart Akku. */
import * as THREE from "three";
import { bodyAt } from "../engine/welt.js";
import { HOEHEN } from "../levels/reale-hoehen.js";
import { REAL2_KURZ } from "../levels/reale-welt-waben.js";
import { fahrzeug3d, fahrzeugTeil3d, NEU3D_TEILE } from "../fahrzeuge3d.js";
import { baueSzene, schild } from "./welt-3d-szene.js";
import { yZuMeter } from "./welt-3d-hoehe.js";

const HIMMEL = "#dcecf5",
  DUNKEL = "#2b2723",
  klemm = (v, a, b) => Math.max(a, Math.min(b, v)),
  drehe = (a, b, f) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * f;

export function makeWelt3d({ A, welt, zeichne }) {
  const $ = id => document.getElementById(id);
  let an = false,
    R = null,
    W3 = null /* gebaute Welt */,
    gebaut = null /* für welchen Level und welche Qualität */,
    autos = [],
    graue = [],
    blick = "frei",
    schoen = !matchMedia("(pointer: coarse)").matches,
    faul = 0,
    letzte = 0,
    warte = false;
  const kam = new THREE.PerspectiveCamera(48, 1, 6, 30000),
    frei = { x: 3400, z: 5400, dist: 11500, yaw: 0, nick: 0.95 },
    mit = { yaw: 0, nick: 0.36, dist: 330, ang: null, x: 0, y: 0, z: 0 };

  /* ---------- Oberfläche ---------- */
  const kasten = document.createElement("div"),
    schalter = document.createElement("span");
  kasten.className = "welt3d";
  kasten.hidden = true;
  kasten.innerHTML = `<canvas></canvas>
    <div class="w3knoepfe" role="group" aria-label="Blick">
      <button type="button" data-b="frei">🗺 Ganze Welt</button><button type="button" data-b="mit">🎥 Mitfahren</button><button type="button" data-b="vorne">👁 Von vorne</button>
    </div>
    <button type="button" class="w3stufe" aria-label="Darstellung wechseln"></button>
    <p class="w3text" role="status"></p>
    <p class="w3quelle">Karte © OpenStreetMap (Overture) · Höhen: Terrain Tiles (Mapzen; EU-DEM © Copernicus, SRTM)</p>`;
  schalter.className = "viewsw";
  schalter.id = "sicht3d";
  schalter.hidden = true;
  schalter.setAttribute("role", "group");
  schalter.setAttribute("aria-label", "Sicht");
  schalter.innerHTML = `<button type="button" data-s="0" aria-pressed="true">Draufsicht</button><button type="button" data-s="1" aria-pressed="false">3D</button>`;
  $("mapbox").append(kasten);
  const leiste = document.querySelector(".toolbar");
  if (leiste) leiste.insertBefore(schalter, leiste.firstChild);
  const flaeche = kasten.querySelector("canvas"),
    text = kasten.querySelector(".w3text"),
    stufe = kasten.querySelector(".w3stufe");
  schalter.onclick = e => {
    const b = e.target.closest("button");
    if (b) zeige(b.dataset.s === "1");
  };
  kasten.querySelector(".w3knoepfe").onclick = e => {
    const b = e.target.closest("button");
    if (b) setBlick(b.dataset.b);
  };
  stufe.onclick = () => {
    schoen = !schoen;
    baue();
  };
  function setBlick(b) {
    if (b !== "frei" && blick === "frei") mit.ang = null;
    if (b === "frei" && blick !== "frei") {
      /* dort weiterschauen, wo man gerade war */
      Object.assign(frei, { x: mit.x, z: mit.z, dist: 2200, nick: 0.8 });
    } else if (b === "frei") Object.assign(frei, ganz());
    blick = b;
    mit.yaw = 0;
    knoepfe();
    wach();
  }
  function ganz() {
    const hochkant = kasten.clientWidth < kasten.clientHeight;
    return { x: W3 ? W3.B / 2 : 3600, z: W3 ? W3.L / 2 + 700 : 5800, dist: hochkant ? 15800 : 12600, yaw: 0, nick: 1.05 };
  }
  function knoepfe() {
    kasten.querySelectorAll(".w3knoepfe button").forEach(b => b.setAttribute("aria-pressed", b.dataset.b === blick));
    stufe.textContent = schoen ? "Stufe: Schön" : "Stufe: Handy";
  }
  const wach = () => (faul = 0);

  window.__av3dAlt = () => pruefe; /* für die Prüfung */
  function zeige(ja) {
    if (ja === an) return;
    if (ja && !starte()) return;
    an = ja;
    kasten.hidden = !ja;
    document.body.classList.toggle("mit3d", ja);
    schalter.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", (b.dataset.s === "1") === ja));
    if (!ja) return zeichne();
    text.textContent = "Die Landschaft wird gebaut …";
    if (!gebaut || gebaut !== kennung()) {
      warte = true;
      setTimeout(() => {
        baue();
        Object.assign(frei, ganz());
        warte = false;
      }, 60);
    }
    wach();
  }
  function starte() {
    if (R) return true;
    try {
      R = new THREE.WebGLRenderer({ canvas: flaeche, antialias: true });
    } catch (e) {
      $("msg").textContent = "Dieses Gerät kann keine 3D-Ansicht zeigen. Die Draufsicht funktioniert trotzdem.";
      return false;
    }
    new ResizeObserver(wach).observe(kasten);
    return true;
  }
  const kennung = () => (welt() ? welt().name : "") + "|" + schoen;

  /* ---------- Welt und Fahrzeuge bauen ---------- */
  function raeume() {
    if (!W3) return;
    W3.szene.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) [].concat(o.material).forEach(m => (m.map && m.map.dispose(), m.dispose()));
    });
    W3 = null;
  }
  function baue() {
    if (!R || !welt()) return;
    raeume();
    W3 = baueSzene(welt(), HOEHEN, schoen, REAL2_KURZ);
    W3.szene.background = new THREE.Color(HIMMEL);
    W3.szene.fog = new THREE.Fog(HIMMEL, 9000, 30000);
    R.setPixelRatio(Math.min(devicePixelRatio || 1, schoen ? 2 : 1.4));
    autos = A.vehs().map((v, i) => {
      const f = A.info(i),
        punkt = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: punktBild(f.color), sizeAttenuation: false, depthTest: false, transparent: true, fog: false })
        );
      punkt.renderOrder = 80;
      W3.szene.add(punkt);
      const name = schild(f.person, { farbe: "#222", rahmen: f.color, gross: 0.8 });
      name.renderOrder = 81;
      name.material.depthTest = false;
      W3.szene.add(name);
      return { f, punkt, name, teile: [], sig: "", schatten: null };
    });
    graue = [];
    gebaut = kennung();
    knoepfe();
    wach();
  }
  function punktBild(farbe) {
    const c = document.createElement("canvas");
    c.width = c.height = 48;
    const x = c.getContext("2d");
    x.fillStyle = farbe;
    x.strokeStyle = "#fff";
    x.lineWidth = 6;
    x.beginPath();
    x.arc(24, 24, 18, 0, 7);
    x.fill();
    x.stroke();
    x.strokeStyle = "#3b3733";
    x.lineWidth = 2;
    x.beginPath();
    x.arc(24, 24, 21.5, 0, 7);
    x.stroke();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  /* Auf welcher Wabe (mit Ebene) der eigenen Strecke liegt dieser Punkt? */
  const strecken = new WeakMap();
  function kachel(v, x, y) {
    if (!v.route || !v.route.segs) return null;
    let M = strecken.get(v.route);
    if (!M) {
      M = new Map();
      v.route.segs.forEach(s => {
        const k = s.tile.x + "," + s.tile.y;
        if (!M.has(k) || s.tile.eb) M.set(k, s.tile);
      });
      strecken.set(v.route, M);
    }
    /* Sechseck unter dem Punkt */
    const ze = Math.round((y - 86.6) / 129.9);
    let best = null,
      bd = 1e9;
    for (let b = ze - 1; b <= ze + 1; b++) {
      const sp = Math.round(x / 150 + 44.5 - b / 2),
        d = Math.hypot((sp + b / 2 - 44.5) * 150 - x, b * 129.904 + 86.6 - y);
      if (d < bd) ((bd = d), (best = sp + "," + b));
    }
    return M.get(best) || null;
  }
  const imTunnel = (v, x, y) => {
    const t = kachel(v, x, y);
    return !!t && (t.eb === "tief" || t.eb === "unten");
  };
  const hoeheVon = (v, x, y) => W3.H.fahrbahn(kachel(v, x, y), x, y);
  function stelle(o, v, i, P, farbe) {
    const sig = P.map(p => Math.round(p.len)).join();
    if (o.sig !== sig) {
      o.teile.forEach(t => W3.szene.remove(t));
      o.teile = P.map(p => {
        const lang = NEU3D_TEILE[o.f.key],
          g = lang
            ? fahrzeugTeil3d(o.f.key, o.f, farbe, p.len, p.first !== false, p.last !== false)
            : fahrzeug3d(o.f.key, { ...o.f, L: p.len }, farbe, i);
        g.rotation.order = "YXZ";
        W3.szene.add(g);
        return g;
      });
      o.sig = sig;
    }
    P.forEach((p, k) => {
      const ca = Math.cos(p.ang),
        sa = Math.sin(p.ang),
        l = p.len * 0.42,
        hv = hoeheVon(v, p.cx + ca * l, p.cy + sa * l),
        hh = hoeheVon(v, p.cx - ca * l, p.cy - sa * l),
        g = o.teile[k];
      g.visible = true;
      g.position.set(p.cx, (hv + hh) / 2 + 0.6, p.cy);
      g.rotation.set(0, -p.ang, Math.atan2(hv - hh, 2 * l));
      p.y = (hv + hh) / 2;
      p.steigt = (hv - hh) / (2 * l);
    });
  }
  const weg = o => {
    o.teile.forEach(t => (t.visible = false));
    if (o.schatten) o.schatten.visible = false;
  };

  /* ---------- gewähltes Fahrzeug, geplanter Halt ---------- */
  const gewaehlt = () => {
    const b = document.querySelector('#dchips .dchip[aria-pressed="true"]'),
      i = b ? +b.dataset.i : 0;
    return i < autos.length ? i : 0;
  };
  let geist = null,
    geistSig = "";
  function zeichneGeist(i) {
    const G = A.ghost(i),
      sig = G ? i + JSON.stringify(G.polys) + G.bad : "";
    if (sig === geistSig && (!geist || geist.parent === W3.szene)) return;
    geistSig = sig;
    if (geist) {
      W3.szene.remove(geist);
      geist.geometry.dispose();
      geist = null;
    }
    if (!G) return;
    const P = [],
      v = A.vehs()[i];
    G.polys.forEach(Q => {
      const p = Q.map(q => [q[0], hoeheVon(v, q[0], q[1]) + 4, q[1]]);
      for (let k = 1; k < p.length - 1; k++) P.push(...p[0], ...p[k], ...p[k + 1]);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    geist = new THREE.Mesh(
      g,
      new THREE.MeshBasicMaterial({
        color: G.bad ? "#d8382c" : autos[i].f.color,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    geist.renderOrder = 30;
    W3.szene.add(geist);
  }

  /* ---------- Ein Bild ---------- */
  const v3 = new THREE.Vector3();
  function bild(now, bewegt) {
    if (!an || warte || !W3) return;
    if (gebaut !== kennung()) return baue();
    const dt = Math.min(0.1, (now - letzte) / 1000 || 0.016),
      i = gewaehlt();
    letzte = now;
    if (bewegt || bild.i !== i || bild.g !== JSON.stringify(A.ghost(i))) wach();
    bild.i = i;
    bild.g = JSON.stringify(A.ghost(i));
    if (faul++ > 45) return;
    const b = kasten.clientWidth,
      h = kasten.clientHeight;
    if (!b || !h) return;
    if (bild.b !== b || bild.h !== h || bild.q !== R.getPixelRatio()) {
      R.setSize(b, h, false);
      kam.aspect = b / h;
      kam.updateProjectionMatrix();
      bild.b = b;
      bild.h = h;
      bild.q = R.getPixelRatio();
    }
    const F = A.frame(now);
    /* Prüfung: Fahrzeug an eine Stelle seiner Strecke setzen, ohne das Spiel zu ändern */
    Object.entries(pruefe.stellen).forEach(([k, s]) => {
      const T = bodyAt(A.vehs()[k], s, 0).parts;
      F.vehs[k] = { parts: T.map((p, n) => ({ ...p, len: p.Lp || p.len, first: !n, last: n === T.length - 1 })) };
    });
    F.vehs.forEach((q, k) => {
      const o = autos[k];
      if (!o) return;
      o.da = q;
      if (!q) return weg(o);
      const v = A.vehs()[k];
      stelle(o, v, k, q.parts, o.f.color);
      if (o.f.key === "flugzeug") {
        /* Schatten am Boden zeigt, wo das Flugzeug gerade ist */
        if (!o.schatten) {
          o.schatten = new THREE.Mesh(
            new THREE.CircleGeometry(34, 18).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.22, depthWrite: false })
          );
          W3.szene.add(o.schatten);
        }
        const p = q.parts[0];
        o.schatten.visible = true;
        o.schatten.position.set(p.cx, Math.max(W3.boden(p.cx, p.cy), W3.H.weghoehe(p.cx, p.cy)) + 3, p.cy);
      }
    });
    (F.npcs || []).forEach((q, k) => {
      const o = (graue[k] = graue[k] || { f: A.npcInfo(k), teile: [], sig: "" });
      if (!q) return weg(o);
      stelle(o, (welt().traffic || [])[k], k, q.parts, o.f.color);
    });
    zeichneGeist(i);
    const unten = kamera(i, dt);
    /* im Tunnel: nur die Röhre, draussen dunkel */
    W3.innen.visible = unten;
    W3.spurM.visible = !unten && blick === "frei";
    W3.flugM.visible = blick === "frei" || (blick === "mit" && autos[i] && autos[i].f.key === "flugzeug");
    /* kurz vor dem Ausgang sieht man vorne das Licht */
    let dunkel = unten;
    if (unten) {
      const p = autos[i].da.parts[0];
      for (let l = p.len / 2; l < p.len / 2 + 330; l += 60)
        if (!imTunnel(A.vehs()[i], p.cx + Math.cos(p.ang) * l, p.cy + Math.sin(p.ang) * l)) dunkel = false;
      autos.forEach(
        (o, k) => o.da && o.da.parts.forEach((q, n) => o.teile[n] && (o.teile[n].visible = k === i || imTunnel(A.vehs()[k], q.cx, q.cy)))
      );
    }
    W3.aussen.forEach(o => (o.visible = !unten));
    W3.szene.background.set(dunkel ? DUNKEL : HIMMEL);
    W3.szene.fog.color.set(dunkel ? DUNKEL : HIMMEL);
    W3.szene.fog.near = dunkel ? 150 : 9000;
    W3.szene.fog.far = dunkel ? 1500 : 30000;
    kam.updateMatrixWorld();
    const px = (2 * Math.tan((kam.fov * Math.PI) / 360)) / h;
    /* Namen: wichtige zuerst, und keiner über einem anderen */
    const belegt = [],
      gr = b < 500 ? 0.8 : 1;
    [...W3.namen]
      .sort((p, q) => q.userData.rang - p.userData.rang)
      .forEach(s => {
        const u = s.userData,
          d = s.position.distanceTo(kam.position),
          m = 25 * gr;
        s.visible = false;
        if (u.rang) s.material.depthTest = blick !== "frei";
        if (unten || d > u.nah || d < u.fern || (blick !== "frei" && d > 6500)) return;
        v3.copy(s.position).project(kam);
        if (v3.z > 1 || Math.abs(v3.x) > 1.1 || Math.abs(v3.y) > 1.1) return;
        const w = (u.mass[0] * m) / 2 + 2,
          hh = u.mass[1] * m,
          sx = ((v3.x + 1) / 2) * b,
          sy = ((1 - v3.y) / 2) * h;
        if (belegt.some(q => Math.abs(q[0] - sx) < q[2] + w && Math.abs(q[1] - sy) < Math.max(q[3], hh))) return;
        belegt.push([sx, sy, w, hh]);
        s.visible = true;
        s.scale.set(u.mass[0] * m * px, u.mass[1] * m * px, 1);
      });
    autos.forEach((o, k) => {
      const q = o.da;
      o.punkt.visible = o.name.visible = false;
      if (!q) return;
      const p = q.parts[Math.floor(q.parts.length / 2)],
        d = v3.set(p.cx, p.y, p.cy).distanceTo(kam.position),
        w = o.f.key === "flugzeug" ? 40 : 60;
      /* weit weg genügt der farbige Punkt */
      if (d > 3200) o.teile.forEach(t => (t.visible = false));
      if (blick !== "frei" && k === i) return;
      if (d > 900 && !unten) {
        o.punkt.visible = true;
        o.punkt.position.set(p.cx, p.y + 14, p.cy);
        const g = (k === i ? 20 : 14) * px;
        o.punkt.scale.set(g, g, 1);
      } else if (d <= 900 && (!unten || d < 500)) {
        o.name.visible = true;
        o.name.position.set(p.cx, p.y + w, p.cy);
        o.name.scale.set(o.name.userData.mass[0] * 21 * px, o.name.userData.mass[1] * 21 * px, 1);
      }
    });
    R.render(W3.szene, kam);
    schreibe(i, unten);
  }
  /* Brücken sind im Modell übertrieben hoch: für die Meereshöhe abziehen */
  const hebung = (i, p) => {
    const t = kachel(A.vehs()[i], p.cx, p.cy);
    return t && (!t.eb || t.eb === "oben") ? W3.H.hebung(t, p.cx, p.cy) : 0;
  };
  function schreibe(i, unten) {
    const o = autos[i];
    let t = "";
    if (o && o.da && blick !== "frei") {
      const p = o.da.parts[0];
      t = `${o.f.person} · ${o.f.label} · ${unten ? "im Tunnel" : Math.round(yZuMeter(p.y - hebung(i, p)) / 10) * 10 + " m über Meer"}`;
    } else if (o && !o.da && blick !== "frei") t = `${o.f.person} ist schon angekommen.`;
    if (text.textContent !== t) text.textContent = t;
    text.hidden = !t;
  }

  /* ---------- Kamera ---------- */
  function kamera(i, dt) {
    const o = autos[i],
      q = o && o.da;
    if (blick === "frei" || !q) {
      const y = Math.max(0, W3.boden(klemm(frei.x, 0, W3.B), klemm(frei.z, 0, W3.L))) * klemm(2500 / frei.dist, 0, 1),
        r = Math.cos(frei.nick) * frei.dist,
        x = frei.x + Math.sin(frei.yaw) * r,
        z = frei.z + Math.cos(frei.yaw) * r;
      kam.position.set(x, Math.max(y + Math.sin(frei.nick) * frei.dist, W3.boden(x, z) + 40), z);
      kam.lookAt(frei.x, y, frei.z);
      kam.near = klemm(frei.dist / 60, 4, 120);
      kam.updateProjectionMatrix();
      return false;
    }
    const P = q.parts,
      v = A.vehs()[i],
      kopf = P[0],
      ende = P[P.length - 1],
      mitte = P[Math.floor(P.length / 2)];
    const ziel = blick === "vorne" ? kopf : mitte,
      sprung = mit.ang == null || Math.hypot(ziel.cx - mit.x, ziel.cy - mit.z) > 900,
      f = sprung ? 1 : 1 - Math.exp(-dt * 7);
    mit.ang = sprung ? kopf.ang : drehe(mit.ang, kopf.ang, sprung ? 1 : 1 - Math.exp(-dt * 3.2));
    mit.x += (ziel.cx - mit.x) * (sprung ? 1 : f);
    mit.z += (ziel.cy - mit.z) * (sprung ? 1 : f);
    mit.y += (ziel.y - mit.y) * (sprung ? 1 : f);
    if (!sprung && Math.abs(ziel.cx - mit.x) + Math.abs(ziel.cy - mit.z) > 0.3) wach();
    kam.near = 3;
    kam.updateProjectionMatrix();
    if (blick === "vorne") {
      const a = kopf.ang + mit.yaw,
        schiff = o.f.key === "schiff" /* Blick von der Brücke über den Bug */,
        l = schiff ? -kopf.len * 0.1 : kopf.len / 2 + 3,
        hoch = { zug: 25, schiff: 58, flugzeug: 24, velo: 26, töff: 24, auto: 17 }[o.f.key] || 24;
      kam.position.set(kopf.cx + Math.cos(kopf.ang) * l, kopf.y + hoch, kopf.cy + Math.sin(kopf.ang) * l);
      const x = kam.position.x + Math.cos(a) * 200,
        z = kam.position.z + Math.sin(a) * 200;
      kam.lookAt(x, kam.position.y + 200 * (kopf.steigt * 0.8 - Math.tan(mit.nick - 0.3)), z);
      return imTunnel(v, kam.position.x, kam.position.z);
    }
    if (imTunnel(v, ende.cx, ende.cy)) {
      /* in der Röhre: knapp über dem Dach, vom hinteren Ende nach vorne */
      const l = ende.len / 2 + 46;
      kam.position.set(ende.cx - Math.cos(ende.ang) * l, ende.y + 57, ende.cy - Math.sin(ende.ang) * l);
      kam.lookAt(kopf.cx + Math.cos(kopf.ang) * 60, kopf.y + 26, kopf.cy + Math.sin(kopf.ang) * 60);
      return imTunnel(v, kam.position.x, kam.position.z);
    }
    const a = mit.ang + mit.yaw,
      d = mit.dist + (P.length > 1 ? 90 : 0),
      r = Math.cos(mit.nick) * d,
      x = mit.x - Math.cos(a) * r,
      z = mit.z - Math.sin(a) * r;
    kam.position.set(x, Math.max(mit.y + 14 + Math.sin(mit.nick) * d, W3.boden(x, z) + 14), z);
    kam.lookAt(mit.x, mit.y + 18, mit.z);
    return false;
  }

  /* ---------- Finger und Maus ---------- */
  const finger = new Map();
  let weit = 0,
    getippt = null;
  flaeche.addEventListener("pointerdown", e => {
    flaeche.setPointerCapture(e.pointerId);
    finger.set(e.pointerId, [e.clientX, e.clientY]);
    weit = 0;
    getippt = finger.size === 1 ? [e.clientX, e.clientY] : null;
    wach();
  });
  const los = e => {
    if (finger.delete(e.pointerId) && getippt && weit < 9 && e.type === "pointerup") tippe(e);
    getippt = null;
  };
  flaeche.addEventListener("pointerup", los);
  flaeche.addEventListener("pointercancel", los);
  flaeche.addEventListener("contextmenu", e => e.preventDefault());
  flaeche.addEventListener("pointermove", e => {
    const alt = finger.get(e.pointerId);
    if (!alt) return;
    const dx = e.clientX - alt[0],
      dy = e.clientY - alt[1],
      vorher = [...finger.values()].map(p => p.slice());
    weit += Math.abs(dx) + Math.abs(dy);
    finger.set(e.pointerId, [e.clientX, e.clientY]);
    wach();
    if (finger.size >= 2) {
      const [a, b] = vorher,
        [c, d] = [...finger.values()],
        l = p => Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) || 1,
        w = p => Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]);
      zoome(l([a, b]) / l([c, d]));
      const dw = Math.atan2(Math.sin(w([c, d]) - w([a, b])), Math.cos(w([c, d]) - w([a, b])));
      if (blick === "frei") {
        frei.yaw += dw;
        frei.nick = klemm(frei.nick + dy * 0.0022, 0.18, 1.5);
      }
      return;
    }
    if (blick !== "frei") {
      mit.yaw += dx * 0.007 * (blick === "vorne" ? -1 : 1);
      mit.nick = klemm(mit.nick + dy * 0.005, blick === "vorne" ? -0.1 : 0.06, blick === "vorne" ? 0.8 : 1.4);
    } else if (e.buttons === 2 || e.shiftKey) {
      frei.yaw -= dx * 0.006;
      frei.nick = klemm(frei.nick + dy * 0.005, 0.18, 1.5);
    } else {
      const s = (2 * Math.tan((kam.fov * Math.PI) / 360) * frei.dist) / flaeche.clientHeight,
        c = Math.cos(frei.yaw),
        n = Math.sin(frei.yaw),
        vor = (dy * s) / Math.max(0.35, Math.sin(frei.nick));
      frei.x = klemm(frei.x - dx * s * c - vor * n, -200, W3.B + 200);
      frei.z = klemm(frei.z + dx * s * n - vor * c, -200, W3.L + 200);
    }
  });
  const zoome = f => {
    if (blick === "frei") frei.dist = klemm(frei.dist * f, 260, 19000);
    else mit.dist = klemm(mit.dist * f, 130, 2600);
    wach();
  };
  flaeche.addEventListener(
    "wheel",
    e => {
      e.preventDefault();
      zoome(Math.exp(e.deltaY * 0.0012));
    },
    { passive: false }
  );
  /* Fahrzeug antippen: wählen und mitfahren */
  function tippe(e) {
    const r = flaeche.getBoundingClientRect();
    let best = -1,
      bd = 34;
    autos.forEach((o, k) => {
      if (!o.da) return;
      o.da.parts.forEach(p => {
        v3.set(p.cx, p.y + 12, p.cy).project(kam);
        if (v3.z > 1) return;
        const d = Math.hypot(((v3.x + 1) / 2) * r.width - (e.clientX - r.left), ((1 - v3.y) / 2) * r.height - (e.clientY - r.top));
        if (d < bd) ((bd = d), (best = k));
      });
    });
    if (best < 0) return;
    const c = document.querySelector(`#dchips .dchip[data-i="${best}"]`);
    if (c) {
      c.click();
      c.scrollIntoView({ block: "nearest", inline: "center" });
    }
    if (blick === "frei") setBlick("mit");
  }
  /* «Wo?» in der Steuerleiste: in 3D hinfliegen */
  $("dwo") &&
    $("dwo").addEventListener("click", () => {
      if (an && blick === "frei") setBlick("mit");
    });

  const pruefe = {
    stellen: {},
    frei,
    mit,
    setBlick,
    wach,
    bereit: () => !!W3 && !warte,
    zahlen: () => R && { ...R.info.render },
    stufe: s => ((schoen = s), baue())
  };
  return {
    an: () => an,
    /* neuer Level: 3D gibt es nur für die Reale Welt in Waben (dafür sind die echten Höhen da) */
    neu() {
      const ja = !!welt() && !!welt().wabe && (welt().gebiete || []).length > 0;
      schalter.hidden = !ja;
      if (!ja && an) zeige(false);
      gebaut = null;
      if (an) wach();
    },
    bild
  };
}
