/* Cockpit und Augenhöhe in der gezeichneten 3D-Welt des Baumodus (src/landschaft/gezeichnet.js). Innenräume, Spiegel, Tacho und Navi sind die der Levels
   (src/welt3d). Es ändert nur, von wo aus gezeichnet wird: W.sitz ist gesetzt, solange jemand im Fahrzeug sitzt. */
import * as T from "three";
import { makeSpiegel } from "../../../src/welt3d/ansicht.js";
import { FAHRZEUGE } from "../../../src/landschaft/fahrt.js";
import { mitte } from "../../../src/landschaft/regeln.js";
const M = 0.085, PI = Math.PI, SITZ = { velo: "velo", toeff: "moto", pizza: "moto", bus: "bus", lastwagen: "bus", feuerwehr: "bus", kleinbus: "bus" }, AUGE = { kind: 1.05, rollstuhl: 1.15 };
const farben = f => { const a = T.ColorManagement.enabled; T.ColorManagement.enabled = true; try { return f(); } finally { T.ColorManagement.enabled = a; } };
/* daten(): { S, weg: [[x, z]] in Karteneinheiten, ziel: [x, z] oder null, name } fürs Navi */
export function cockpit(t, kam, daten, tempo) {
  const W = t.W, raeume = new Map(); let g3 = null, cam = null, spiegel = null, zuletzt = null, naviKey = "", naviOrt = null, zeit = 0;
  const schiebe = (c, L, dx, q = 1) => { const h = new T.Group(); h.add(c.g); c.g.position.x = dx; c.g.scale.setScalar(q); if (c.spiegel && c.spiegel.gr) c.spiegel.gr.visible = false; return { g: h, laenge: L, augen: [c.augen[0] * q + dx, c.augen[1] * q, c.augen[2] * q], tief: c.tief, tick(w, v = 0) { const n = performance.now() / 1000; try { c.tick && c.tick(0.03, { v, dreh: 0, soll: 60, zeit: n, halt: "" }); } catch (e) { c.tick = null; } } }; };
  /* Innenraum eines Fahrzeugs, Nase wie beim gezeichneten Fahrzeug */
  function raum(f) {
    const AV = g3.AV, x = f.x, A = FAHRZEUGE[x.art], L = (A.L * M) / f.wagen.length, o = { farbe: x.farbe, ich: 1 }, q0 = AV.QU.q, nah = AV.ohneNah; AV.ohneNah = false; AV.QU.q = 2;
    try {
      return farben(() => {
        let r;
        if (A.z === "G") r = schiebe(AV.raumLok(), L, L / 2 - 7.7);
        else if (A.z === "P") r = schiebe(AV.raumFlugzeug(), L, L / 2 - 10.9);
        else if (A.z === "F") {
          if (["paddelboot", "segelboot"].includes(x.art)) { const b = x.art === "paddelboot" ? AV.paddelboot(o) : AV.segelschiff(o); b.g.scale.setScalar(L / b.laenge); r = { g: b.g, laenge: L, augen: x.art === "paddelboot" ? [0.3, 1.25, 0] : [-1, 1.9, 0.3], tief: 0.14, tick: w => b.tick && b.tick(w) }; }
          else { const s = AV.salonschiff(o), c = AV.raumSchiff(), k = L / s.laenge; [].concat(s.haus || []).forEach(h => h && (h.visible = false)); r = schiebe(c, L, 0); r.g.add(s.g); r.g.children.forEach(h => h.scale.setScalar(k)); r.augen = c.augen.map(a => a * k); }
        } else {
          const s = SITZ[x.art] || "auto", v = s === "velo" ? AV.velo(o) : s === "moto" ? AV.motorrad(o) : s === "bus" ? AV.bus({ ...o, oben: x.farbe, linie: String(x.linie || x.nr + 1) }) : AV.auto({ typ: "kombi", leute: 1, ...o }), h = new T.Group();
          h.add(v.g); if (v.tausch) v.tausch(true); const dx = (L - v.laenge) / 2, k = v.laenge > L * 1.05 && s !== "bus" ? L / v.laenge : 1; v.g.position.x = k < 1 ? 0 : dx; v.g.scale.setScalar(k);
          r = { ...v, g: h, laenge: L, zwei: s === "velo" || s === "moto", augen: v.augen.map((a, i) => a * k + (i || k < 1 ? 0 : dx)), tick: w => v.tick(w) }; if (k < 1 || dx) { if (dx && s === "bus") r.sp = null; }
          if (AV.QU.q && matchMedia("(pointer:coarse)").matches && r.sp) r.sp = { ...r.sp, aussen: null };
        }
        r.g.traverse(m => (m.castShadow = false)); r.g.traverse(m => m.isMesh && m.layers.enable(2)); r.g.visible = false; g3.s.add(r.g); r.g.updateMatrixWorld(true); AV.sparen.merke(r.g, new Set([r.g])); r.tick(0); return r;
      });
    } finally { AV.ohneNah = nah; AV.QU.q = q0; }
  }
  const zu = r => { if (!r) return; r.g.visible = false; };
  function navi(p, kurs) {
    const AV = g3.AV, D = daten(), S = D.S, k = Object.keys(S.teile).length + "|" + S.n; if (!naviOrt || naviKey !== k || Math.hypot(p.x - naviOrt[0], p.z - naviOrt[1]) > 500) {
      naviKey = k; naviOrt = [p.x, p.z]; const B = []; for (const q of Object.values(S.teile)) { const [x, z] = mitte(S.n, q.q, q.r); if (Math.max(Math.abs(x - p.x), Math.abs(z - p.z)) > 1300) continue; q.t.e.forEach((b, i) => { const art = "qshaekb".includes(b) ? "strasse" : "gz".includes(b) ? "gleis" : "foc".includes(b) ? "wasser" : ""; if (!art) return; const w = ((i + q.rot) * 2 * PI) / S.n, h = { strasse: "ah".includes(b) ? 2.6 : 2, gleis: 0.8, wasser: b === "o" ? 5 : 3 }[art]; B.push({ art, p: [[x * M, z * M, h, h], [(x + Math.cos(w) * 76) * M, (z + Math.sin(w) * 76) * M, h, h]] }); }); } AV.navi.baender = B.sort((a, b) => (a.art === "wasser" ? 0 : 1) - (b.art === "wasser" ? 0 : 1));
    }
    AV.navi.zeig({ x: p.x * M, z: p.z * M, kurs, weg: D.weg.map(([x, z]) => [x * M, z * M]), ziel: D.ziel && { x: D.ziel[0] * M, z: D.ziel[1] * M, name: D.name || "" } });
  }
  function richte() {
    g3 = W.zeichnung(); if (!g3) return false; if (g3.sitzt) return true; g3.sitzt = true; cam = new T.PerspectiveCamera(66, 1, 0.1, 900); cam.layers.enable(3); spiegel = makeSpiegel(T, g3.AV, W.r, g3.s); raeume.clear();
    const male = g3.male, verdeckt = g3.verdeckt; g3.verdeckt = function () { return W.sitz ? () => false : verdeckt.call(this); };
    g3.male = function (bewegt) { return W.sitz ? bild(bewegt) : male.call(this, bewegt); };
    return true;
  }
  const v = new T.Vector3(), z3 = new T.Vector3();
  function bild(bewegt) {
    const AV = g3.AV, o = kam.ort(), jetzt = performance.now(), dt = Math.min(0.1, (jetzt - zeit) / 1000); zeit = jetzt; g3.miss(jetzt); if (W.hoch) W.hoch.blick(g3); if (bewegt) { g3.gleiche(); g3.rest = 22; }
    if (!o) { return --g3.rest > 0; }
    /* Rahmen und Ring zeigen, wer gewählt ist: von innen stören sie */
    for (const [q, m] of g3.zeichen) m.visible = !(q === W.leute.ring || (o.f && o.f.wagen.some(w => w.rahmen === q)));
    const hoch = W.w < W.h, blick = W.sitz.blick, m = o.m; let r = null, kurs = m.rotation.y;
    if (o.f) {
      const k = o.f.x.nr + o.f.x.art + o.f.x.farbe; if (!raeume.has(k)) raeume.set(k, raum(o.f)); r = raeume.get(k); if (zuletzt && zuletzt !== r) zu(zuletzt); zuletzt = r;
      const aussen = g3.fz.get(o.f); if (aussen) { aussen.teile[0].visible = false; r.g.position.copy(aussen.teile[0].position); r.g.rotation.y = kurs; r.g.rotation.z = aussen.teile[0].rotation.z; r.tick(aussen.weg, tempo() / 3.6); }
      r.g.visible = true; r.g.updateMatrixWorld(true); v.set(...r.augen); if (m.userData.luft) v.y += 0.18; /* über das Armaturenbrett hinunter sehen */ r.g.localToWorld(v); cam.fov = hoch ? 80 : 66; const w = -kurs - blick + (hoch && !r.zwei ? 0.16 : 0); cam.position.copy(v); cam.lookAt(v.x + Math.cos(w), v.y - (r.tief || 0.15) + Math.tan(r.g.rotation.z) * Math.cos(w + kurs), v.z + Math.sin(w)); W.yaw = Math.atan2(-Math.cos(w), -Math.sin(w)); z3.set(v.x + Math.cos(w) * 12, W.hoch ? v.y : 0, v.z + Math.sin(w) * 12);
      spiegel.setze(r.sp ? r : null, tempo()); navi(m.position, kurs); AV.M.glas.opacity = 0.05;
    } else {
      zu(zuletzt); zuletzt = null; spiegel.setze(null); const l = g3.leute.get(o.p); if (l) l.teile.forEach(q => (q.visible = false)); const y = (AUGE[o.p.x.art] || 1.55) + (W.hoch ? W.hoch.yp(m.position.x, m.position.z) : 0), w = -kurs - blick; cam.fov = hoch ? 84 : 72; cam.position.set(m.position.x * M + Math.cos(-kurs) * 0.16, y, m.position.z * M + Math.sin(-kurs) * 0.16); cam.lookAt(cam.position.x + Math.cos(w), y - (hoch ? 0.42 : 0.34), cam.position.z + Math.sin(w)); W.yaw = Math.atan2(-Math.cos(w), -Math.sin(w)); z3.set(cam.position.x + Math.cos(w) * 7, 0, cam.position.z + Math.sin(w) * 7);
    }
    cam.aspect = W.w / W.h; cam.near = m.userData.luft ? 0.2 : 0.1; cam.far = W.hoch && W.hoch.fern && W.hoch.fern.an ? 32000 : 900; /* Fernsicht, siehe fernsicht.js */ cam.updateProjectionMatrix(); cam.updateMatrixWorld(); W.sicht = cam; g3.wetter.kuppel.visible = g3.wetter.wolken.visible = true;
    g3.wetter.tick(dt, jetzt / 1000, cam, z3, [], o.f ? { bus: 1 } : null); AV.U.uNebel.value = W.hoch && W.hoch.fern && W.hoch.fern.an ? 1 / 2600 : 1 / 75; g3.wetter.sonne.position.copy(g3.wetter.licht); g3.s.updateMatrixWorld(); g3.schatten.male(z3, 26, g3.wetter.licht); spiegel.male(); g3.tusche.male(g3.s, cam, g3.beweg); AV.sparen.tick(4); return --g3.rest > 0;
  }
  /* Das weisse Blatt unter der Karte wandert mit, die Karte ist grösser als das Blatt */
  const zeichnung = W.zeichnung; W.zeichnung = function () {
    const neu = this.g3 === undefined, g = zeichnung.call(this); if (g && neu) { let blatt = null; g.s.traverse(m => { if (m.isMesh && m.geometry) { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; if (b.max.x - b.min.x > 7900 && Math.abs(b.max.y + 1.07) < 0.01) blatt = m; } }); g.blatt = blatt; if (blatt) { blatt.frustumCulled = false; blatt.matrixAutoUpdate = true; } }
    if (g && g.blatt) { g.blatt.position.set(Math.round(this.x * M), W.hoch ? W.hoch.tief(g) : 0, Math.round(this.z * M)); g.blatt.updateMatrixWorld(true); } return g;
  };
  return {
    an() { if (!richte()) return false; const o = kam.ort(); W.drei = true; W.kipp = W.schraeg = 0.98; W.sitz = { blick: 0 }; if (o) { W.x = o.m.position.x; W.z = o.m.position.z; } naviOrt = null; W.neu(); return true; },
    aus() { if (!W.sitz) return; W.sitz = null; for (const m of g3.zeichen.values()) m.visible = true; zu(zuletzt); zuletzt = null; spiegel.setze(null); g3.AV.M.glas.opacity = 0.2; g3.wetter.kuppel.visible = g3.wetter.wolken.visible = false; g3.duckKey = null; W.yaw = 0; W.neu(); },
    gradaus() { if (W.sitz) { W.sitz.blick = 0; W.neu(); } },
    /* vor jedem Bild: Mitte beim Fahrzeug, damit die Karte dort geladen ist */
    mit() { if (W.sitz) W.kipp = W.schraeg = 0.98; const o = W.sitz && kam.ort(); if (o) { W.x = o.m.position.x; W.z = o.m.position.z; } }
  };
}
