/* 3D-Stücke auf Vorrat: Gleiche Stücke werden nur einmal gebaut, in kleinen Schritten zwischen den Bildern, und danach nur noch auf ihre Höhe gelegt.
   Vorher hielt ein einziges Stück mit vielen Häusern das Bild kurz an. Das Vereinfachen für die Ferne (sparen.js) rechnet ein zweiter Prozess. */
import * as T from "three";
import ORDNE from "virtual:ordne";
import Maler from "./maler.js?worker&inline";
import { dinge, ecken, teilBild } from "../../../src/landschaft/zeichnen.js";
const LEER = new T.BufferAttribute(new Uint16Array(0), 1), M = 0.085, STUFE = 200, TEIL = 4;
const schluessel = t => t.e.join("") + (t.x || "") + "." + t.s + (t.leer || "") + "v" + (t.v || "") + "b" + (t.b || "") + (t.w || "") + "g" + (t.g || "");
export function vorrat(W) {
  const L = new Map(), handy = matchMedia("(pointer:coarse)").matches; let job = null, dazu = 0, takt = 0, zuletzt = 0, uhr = 0, frist = 0, rest = false, arbeiter = null, nr = 0; const wartet = new Map(), Z = { gebaut: 0, schritt: 0, gelegt: 0, formen: 0, art: {} };
  try { const u = URL.createObjectURL(new Blob([ORDNE], { type: "text/javascript" })); arbeiter = new Worker(u); arbeiter.onerror = () => { arbeiter = null; }; arbeiter.onmessage = e => { const { nr, J, sp } = e.data, v = wartet.get(nr); wartet.delete(nr); if (!v || !J) return; v.index = new T.BufferAttribute(J, 1); v.sp = sp; for (const g of v.lebt) { g.setIndex(v.index); g.userData.sp = sp; } }; } catch (e) { arbeiter = null; }
  let maler = null, mnr = 0; const malt = new Map(); try { maler = new Maler(); maler.onerror = () => { maler = null; }; maler.onmessage = e => { const f = malt.get(e.data.nr); malt.delete(e.data.nr); if (f) f.bild = e.data.bild; else e.data.bild.close(); }; } catch (e) { maler = null; }
  /* Gleiche Häuser und Beete nur einmal rechnen, danach verschieben und drehen. Ein Haus dauert sonst auf dem Handy bis zu einer Fünftelsekunde */
  const FORM = new Map(), WAGEN = new Map();
  function setze(g3, b, d0, y) {
    const d = d0.o === "haus" ? { ...d0, w: 30, h: 24, r: 0, z: [0.1, 0.4, 0.55, 0.65, 0.8][d0.z > 0.667 ? 4 : d0.z > 0.6 ? 3 : d0.z > 0.5 ? 2 : d0.z > 0.333 ? 1 : 0], f: /^#(c9|d9|a3)/.test(d0.f || "") ? "#c9" : "#fff" } : d0.o === "stadt" ? { ...d0, w: 32, h: 26, r: 0, z: (Math.floor(d0.z * 4) + 0.5) / 4 } : d0; /* Häuser unterscheiden sich nur in Grösse, Dach und Vorderseite, darum sind dieselbe Form, etwas gestreckt */
    const k = [d.o, d.k, d.w, d.h, d.r, d.f, d.z, d.hoch].join(); let v = FORM.get(k); if (!v) { if (!g3) return true; const h = new g3.AV.Bau(1); h.grob = b.grob; g3.ding(h, { ...d, x: 0, y: 0, a: 0 }); FORM.set(k, (v = h)); if (FORM.size > 400) FORM.delete(FORM.keys().next().value); Z.formen++; }
    const sx = d0.w / d.w || 1, sz = d0.h / d.h || 1, C = Math.cos(-d.a), S = Math.sin(-d.a), X = d.x * M, V = d.y * M;
    for (const m in v.t) { const q = v.t[m], z = b.t[m] || (b.t[m] = { p: [], n: [], c: [], u: [], i: [], k: [] }), o = z.p.length / 3, { p, n } = q; for (let i = 0; i < p.length; i += 3) { const x = p[i] * sx, w = p[i + 2] * sz; z.p.push(C * x + S * w + X, p[i + 1] + y, C * w - S * x + V); z.n.push(C * n[i] + S * n[i + 2], n[i + 1], C * n[i + 2] - S * n[i]); } for (const e of ["c", "u", "k"]) { const A = q[e], B = z[e]; for (let i = 0; i < A.length; i++) B.push(A[i]); } for (let i = 0; i < q.i.length; i++) z.i.push(q.i[i] + o); }
    for (const e of v.extra) { const c = e.clone(); c.applyMatrix4(new T.Matrix4().makeRotationY(-d.a).setPosition(X, y, V)); b.extra.push(c); }
  }
  const FARBEN = ["#8fc3e6", "#e9b44c", "#c9c9c9", "#b7d3a8"], wagen = (AV, c) => { let f = WAGEN.get(c); if (!f) { f = AV.auto({ farbe: c }); AV.giesse(f.g); WAGEN.set(c, f); } return f; };
  /* Im Stehen vorarbeiten: Autos und Häuser der ganzen geladenen Karte. gibt false zurück, wenn alles da ist */
  const STADT = ["#c9c9c9", "#c9c9c9", "#c9c9c9", "#ff5a4e", "#c9c9c9"].map((f, i) => ({ o: "stadt", x: 0, y: 0, a: 0, w: 32, h: 26, r: 0, f, hoch: 24 + (i % 4) * 9, z: (i % 4) / 4 + 0.1 }));
  const gesehen = new Set(); function warm(g3, liste, ms) {
    const ab = performance.now(), AV = g3.AV;
    /* zuerst die Blöcke der Städte: Der erste kostete sonst mitten in der Fahrt am meisten */
    for (const d of STADT) { const b = new AV.Bau(1); b.grob = 0.05; if (setze(null, b, d, 0)) { farben(() => setze(g3, b, d, 0)); if (performance.now() - ab > ms) return true; } }
    for (const t of liste) { const k = schluessel(t); if (gesehen.has(k)) continue; for (const d of dinge(t)) { if (d.aus || d.auto || d.o === "baum" || d.o === "tanne") continue; const b = new AV.Bau(1); b.grob = 0.05; if (setze(null, b, d, 0)) { farben(() => setze(g3, b, d, 0)); if (performance.now() - ab > ms) return true; } } gesehen.add(k); if (performance.now() - ab > ms) return true; }
    return false;
  }
  /* Beim ersten Wechsel in 3D: die vier Autos und zehn Hausformen, die überall vorkommen */
  /* Jeden Stoff einmal winzig zeichnen: Sonst übersetzt die Grafik ihn erst, wenn er in der Fahrt zum ersten Mal vorkommt (erste Brücke, erster Bahnhof), und das hält an */
  let proben = null, probt = 0; function probe(g3) {
    const AV = g3.AV; proben = new T.Group(); for (const k of Object.keys(AV.M)) { if (/^(krone|kroneFest|halm|fern)$/.test(k)) continue; const b = new AV.Bau(1); try { b.kiste(k, "#888888", 0, 0, 0, 1, 1, 1); proben.add(b.fertig()); } catch (e) { /* dieser Stoff braucht es nicht */ } }
    proben.traverse(o => (o.frustumCulled = false)); proben.scale.setScalar(0.0001); proben.position.set(W.x * M, -3, W.z * M); g3.ebene(proben, 1); g3.s.add(proben); probt = 12;
  }
  let grund = false; function grundlage(g3) { grund = true; farben(() => { probe(g3); for (const c of FARBEN) wagen(g3.AV, c); for (const f of ["#c9", "#fff"]) for (const z of [0.1, 0.4, 0.55, 0.65, 0.8]) { const b = new g3.AV.Bau(1); b.grob = 0.05; setze(g3, b, { o: "haus", x: 0, y: 0, a: 0, w: 30, h: 24, r: 0, f, z }, 0); } }); }
  /* Jedes Ding wird um eine eigene Stufe angehoben gebaut. So weiss man nachher bei jedem Punkt, zu welchem Ding er gehört */
  function* baue(g3, n, t, e) {
    const AV = g3.AV, b = new AV.Bau(1), E = ecken(n), px = AV.QU.q > 1 ? 640 : 384; b.grob = 0.05; if (maler && !e.sofort && !/^(platzh|parkplatz)$/.test(t.x || "")) { e.malt = ++mnr; malt.set(mnr, e); maler.postMessage({ nr: mnr, t, px }); }
    if (!t.e.every(k => k === "o")) E.forEach((a, i) => { const c = E[(i + 1) % n], q = j => [(a[0] + ((c[0] - a[0]) * j) / 8) * M, (a[1] + ((c[1] - a[1]) * j) / 8) * M]; for (let j = 0; j < 8; j++) { const [x, z] = q(j), [u, v] = q(j + 1); b.viereck("matt", "#efe4cc", [x, -0.3, z], [u, -0.3, v], [u, -0.01, v], [x, -0.01, z]); } }); /* in acht Teilen, damit der Rand dem Boden folgt, auch im Einschnitt unter einer Brücke */
    for (const d of dinge(t)) {
      if (d.aus) continue; if (d.o === "baum" || d.o === "tanne") { e.baeume.push(d); continue; }
      if (d.auto) { if (d.auto === 1) { const f = wagen(AV, d.f), g = f.g.clone(true); g.scale.setScalar((d.w * M) / f.laenge); e.autos.push([d, g]); yield "auto"; } continue; }
      e.D.push(d); setze(g3, b, d, STUFE * e.D.length); yield "ding " + d.o + (d.k || d.art || "");
    }
    AV.rauch.length = 0; const g = b.fertig(); yield "giessen " + e.D.length;
    for (const m of g.children) {
      const P = m.geometry.attributes.position.array, y = new Float32Array(P.length / 3), an = new Uint16Array(y.length); if (Math.abs(m.position.y) > STUFE / 2) { const j = Math.floor((m.position.y + 50) / STUFE); an.fill(j); m.position.y -= j * STUFE; y.forEach((_, i) => (y[i] = P[3 * i + 1])); } else for (let i = 0; i < y.length; i++) { const j = Math.floor((P[3 * i + 1] + 50) / STUFE); an[i] = j; y[i] = P[3 * i + 1] - j * STUFE; }
      if (y.length > 4000) yield "punkte";
      m.geometry.computeBoundingSphere(); const kugel = m.geometry.boundingSphere; if (an.some(j => j)) { const V = new T.Vector3(), B = new T.Box3(); for (let i = 0; i < y.length; i++) B.expandByPoint(V.set(P[3 * i], y[i], P[3 * i + 2])); B.getBoundingSphere(kugel); if (y.length > 4000) yield "punkte"; }
      const v = { m, kugel, y, an, sp: undefined, index: m.geometry.index, lebt: new Set() }; e.V.push(v); const I = v.index && v.index.array, N = m.geometry.attributes.normal;
      if (arbeiter && I && N && I.length >= 360 && !m.geometry.groups.length) { v.sp = null; const Q = P.slice(); for (let i = 0; i < y.length; i++) Q[3 * i + 1] = y[i] + an[i] * 60; wartet.set(++nr, v); arbeiter.postMessage({ nr, P: Q, N: N.array, I, w3: N.itemSize }, [Q.buffer]); } yield "punkte";
    }
    while (maler && e.malt && !e.bild && !e.sofort) yield "wartet";
    let tx; if (e.bild) { tx = new T.Texture(e.bild); tx.flipY = false; tx.needsUpdate = true; tx.onUpdate = () => { tx.onUpdate = null; e.bild.close(); }; } else { malt.delete(e.malt); tx = new T.CanvasTexture(teilBild(t, px, true)); } tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = W.aniso; e.boden = AV.farbstift({ map: tx, vertexColors: false }, 9, { tusche: 0 }); yield "boden"; W.r.initTexture(tx); /* als eigener Schritt zur Grafik, sonst kämen mehrere Bodenbilder im selben Bild */ e.fertig = true; e.zeit = ++uhr; Z.gebaut++; return "hochladen";
  }
  const farben = f => { const alt = T.ColorManagement.enabled; T.ColorManagement.enabled = true; try { return f(); } finally { T.ColorManagement.enabled = alt; } };
  const neu = (g3, n, t) => { const e = { D: [], V: [], autos: [], baeume: [], boden: null, fertig: false, zahl: 0, zeit: 0, n }; e.lauf = baue(g3, n, t, e); return e; };
  const schritt = e => { const a = performance.now(), q = farben(() => e.lauf.next()); const ms = performance.now() - a; Z.schritt = Math.max(Z.schritt, ms); const o = (Z.art[q.value] ||= [0, 0, 0]); o[0]++; o[1] += ms; o[2] = Math.max(o[2], ms); if (q.value !== "wartet") merke(q.value.split(" ")[0]); e.wartet = q.value === "wartet"; return q.done; };
  const merke = k => { if (W.tat) W.tat[k] = (W.tat[k] || 0) + 1; }; /* für den Benchmark: was geschah in diesem Bild? */
  function raeume() { const max = handy ? 90 : 160; if (L.size <= max) return; for (const [k, e] of [...L].filter(q => q[1].fertig && !q[1].zahl).sort((a, b) => a[1].zeit - b[1].zeit)) { for (const v of e.V) v.m.geometry.dispose(); e.boden.map.dispose(); e.boden.dispose(); L.delete(k); if (L.size <= max * 0.85) return; } }
  /* der Boden als Fächer mit wenigen Punkten, jeder nur einmal gerechnet */
  function boden(n, m) {
    const E = ecken(n), H = W.hoch, h = (x, z) => (H ? H.lokal(x, z) : 0), K = TEIL * 2, p = [], uv = [], N = [], I = [];
    for (let i = 0; i < n; i++) { const a = E[i], c = E[(i + 1) % n], o = p.length / 3; for (let r = 0; r <= TEIL; r++) for (let j = 0; j <= K; j++) { const u = r / TEIL, s = j / K, x = u * (c[0] + (a[0] - c[0]) * s), z = u * (c[1] + (a[1] - c[1]) * s), y = h(x, z), gx = (h(x + 3, z) - y) / (3 * M), gz = (h(x, z + 3) - y) / (3 * M), l = Math.hypot(gx, gz, 1); p.push(x * M, y, z * M); uv.push(0.5 + x / 180, 0.5 - z / 180); N.push(-gx / l, 1 / l, -gz / l); }
      for (let r = 0; r < TEIL; r++) for (let j = 0; j < K; j++) { const A = o + r * (K + 1) + j, B = A + K + 1; I.push(A, B, B + 1); if (r) I.push(A, B + 1, A + 1); } }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(I); return new T.Mesh(g, m);
  }
  const api = {
    /* Grafikspeicher verloren: alles neu bauen, die Bodenbilder gibt es nur dort */
    vergiss() { L.clear(); malt.clear(); FORM.clear(); WAGEN.clear(); gesehen.clear(); job = proben = null; grund = false; },
    Z, warm, FORM, get offen() { return !!job || rest; }, bereit: t => !!L.get(schluessel(t))?.fertig,
    /* darf dieses Stück in diesem Bild noch dazu? */
    darf(t) { if (!api.bereit(t)) return false; if (performance.now() > frist || (W.anim.size && dazu >= Math.max(W.fliegt ? 2 : 1, Math.round(takt / 28)))) { rest = true; return false; } dazu++; merke("dazu"); return true; },
    /* einmal pro Bild: bis ms am Vorrat bauen, das nächste fehlende zuerst. wunsch: Liste von [n, t] */
    arbeite(g3, wunsch, ms) { if (!grund) grundlage(g3); else if (proben && !--probt) { g3.s.remove(proben); proben.traverse(o => o.geometry && o.geometry.dispose()); proben = null; } const ab = performance.now(); rest = false; dazu = 0; takt = Math.min(140, ab - zuletzt); zuletzt = ab; for (const [n, t] of wunsch) { const k = schluessel(t); let e = L.get(k); if (e && e.fertig) continue; if (!e) L.set(k, (e = neu(g3, n, t))); if (e.wartet && !e.bild && maler) { job = e; continue; } if (!e.malt && malt.size > 5) { rest = true; break; } job = e; while (!schritt(e) && !e.wartet) if (performance.now() - ab > ms) { frist = performance.now() + ms / 2; return true; } if (e.wartet) continue; job = null; raeume(); if (performance.now() - ab > ms) break; } if (job && job.fertig) job = null; frist = performance.now() + ms; return !!job || rest; },
    /* fertiges Stück für einen Platz; q0 ist in hoch3d.js schon gesetzt */
    teil(g3, n, t, tief) {
      const k = schluessel(t); let e = L.get(k); if (!e) L.set(k, (e = neu(g3, n, t))); if (!e.fertig) e.sofort = true; while (!e.fertig) schritt(e); const H = W.hoch, g = new T.Group(), h = [0], fl = [1]; e.zahl++; e.zeit = ++uhr; Z.gelegt++;
      e.D.forEach(d => { h.push(H ? H.fuss(d) : 0); fl.push(tief.includes(d) ? 0.1 : 1); }); const eigene = [], hub = H ? 7 + Math.max(...h.map(Math.abs)) : 0;
      for (const v of e.V) {
        const a = v.m.geometry.attributes, P = a.position.array.slice(), q = new T.BufferGeometry(); for (let i = 0; i < v.y.length; i++) { const j = v.an[i]; P[3 * i + 1] = j ? v.y[i] * fl[j] + h[j] : v.y[i] + (H ? H.lokal(P[3 * i] / M, P[3 * i + 2] / M) : 0); }
        for (const x in a) q.setAttribute(x, x === "position" ? new T.BufferAttribute(P, 3) : a[x]); q.setIndex(v.index); q.boundingSphere = new T.Sphere(v.kugel.center.clone(), v.kugel.radius + hub); if (v.sp !== undefined) q.userData.sp = v.sp; const m = new T.Mesh(q, v.m.material); m.position.copy(v.m.position); m.castShadow = v.m.castShadow; m.receiveShadow = v.m.receiveShadow; m.renderOrder = v.m.renderOrder; v.lebt.add(q); eigene.push([v, q]); g.add(m);
      }
      for (const [d, f] of e.autos) { const c = f.clone(true); c.position.set(d.x * M, H ? H.lokal(d.x, d.y) : 0, d.y * M); c.rotation.y = -d.a; g.add(c); }
      const B = boden(n, e.boden); g.add(B); g3.ebene(g, 1); g.userData.baeume = e.baeume;
      /* Geteiltes bleibt im Speicher, nur die eigenen Punkte gehen weg */
      g.userData.weg = () => { for (const [v, q] of eigene) { v.lebt.delete(q); q.index = LEER; for (const x of Object.keys(q.attributes)) if (x !== "position") delete q.attributes[x]; q.dispose(); } B.geometry.dispose(); e.zahl--; e.zeit = ++uhr; };
      return g;
    }
  };
  return api;
}
