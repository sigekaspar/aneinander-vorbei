// Eigene Zeichnungen auf der Karte. In der Landschaft steht nur ein Schlüssel, das Bild selbst liegt einmal auf dem Gerät (av5-bild-<Schlüssel>).
// p.bild: [{ k, x, y, g } frei auf dem Stück (mm ab Mitte, Höhe g) | { k, haus: 1 } statt des Hauses | { k, sperrt: 1 } statt des parkierten Autos]
// x.bild: { k, v } bei einem Fahrzeug, v = Richtung nach vorne im Bild in Grad (0 = rechts)
import * as T from "three";
import { mitte } from "./regeln.js";
import { dinge } from "./zeichnen.js";
const PRE = "av5-bild-",
  GUT = /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/,
  da = new Map(); // Schlüssel → { u: Bild, v: vorne }
export const GROSS = [22, 30, 40, 54, 72],
  HOECHST = 3; // Zeichnungen pro Stück
const schluessel = s => {
  let a = 0x811c9dc5,
    b = 5381;
  for (let i = 0; i < s.length; i++) {
    a = Math.imul(a ^ s.charCodeAt(i), 0x01000193);
    b = (Math.imul(b, 33) + s.charCodeAt(i)) | 0;
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
};
export function hole(k) {
  if (!da.has(k))
    try {
      const o = JSON.parse(localStorage.getItem(PRE + k));
      if (o && GUT.test(o.u)) da.set(k, o);
    } catch {
      /* kein Speicher */
    }
  return da.get(k);
}
// Liefert den Schlüssel; gespeichert = false: hier ist kein Platz, das Bild bleibt bis zum Schliessen
export function merke(u, v = 0) {
  if (!GUT.test(u)) return null;
  const k = schluessel(u),
    o = { u, v: Math.round(+v) || 0 };
  da.set(k, o);
  try {
    localStorage.setItem(PRE + k, JSON.stringify(o));
    return { k, gespeichert: true };
  } catch {
    return { k, gespeichert: false };
  }
}
// Alle Zeichnungen auf diesem Gerät
export function liste() {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const n = localStorage.key(i);
      if (n.startsWith(PRE)) hole(n.slice(PRE.length));
    }
  } catch {
    /* kein Speicher */
  }
  return [...da.keys()];
}
export function loesche(k) {
  da.delete(k);
  try {
    localStorage.removeItem(PRE + k);
  } catch {
    /* kein Speicher */
  }
}
// Für andere Geräte: die Bilder zu allem, was in x vorkommt
export function zu(x) {
  const o = {};
  for (const [, k] of JSON.stringify(x || 0).matchAll(/"k":"(\w+)"/g)) if (hole(k)) o[k] = hole(k);
  return Object.keys(o).length ? o : undefined;
}
export function nimm(o) {
  for (const b of Object.values(o || {})) if (b && !da.has(schluessel(String(b.u)))) merke(String(b.u), b.v);
}
// WebP braucht viel weniger Platz als PNG. Kann es das Gerät nicht, bleibt das PNG
export const klein = u =>
  new Promise(ok => {
    const i = new Image();
    i.onerror = () => ok(u);
    i.onload = () => {
      const c = document.createElement("canvas");
      c.width = i.width;
      c.height = i.height;
      c.getContext("2d").drawImage(i, 0, 0);
      const w = c.toDataURL("image/webp", 0.88);
      ok(w.startsWith("data:image/webp") && w.length < u.length ? w : u);
    };
    i.src = u;
  });

// ---------- Auf einem Stück
const hausVon = t => dinge(t).find(d => d.o === "ort"),
  autoVon = t => t.x === "parkiert" && dinge(t).find(d => d.auto === 1);
export const kannHaus = p => !!hausVon(p.t);
// Haus oder Auto, das eine Zeichnung ersetzt, wird nicht mehr gezeichnet. Liefert true, wenn sich das Stück dadurch ändert
export function passeAn(p) {
  if (p.bild)
    p.bild = p.bild.filter((b, i, L) =>
      b.haus ? hausVon(p.t) && L.findIndex(c => c.haus) === i : b.sperrt ? p.t.x === "parkiert" && L.findIndex(c => c.sperrt) === i : true
    );
  if (!p.bild?.length) delete p.bild;
  const leer = (p.bild?.some(b => b.haus && hole(b.k)) ? "h" : "") + (p.bild?.some(b => b.sperrt && hole(b.k)) ? "s" : "");
  if ((p.t.leer || "") === leer) return false;
  p.t = { ...p.t };
  if (leer) p.t.leer = leer;
  else delete p.t.leer;
  return true;
}
// Wo steht die Zeichnung auf der Karte?
function ort(S, p, b) {
  const [mx, my] = mitte(S.n, p.q, p.r),
    w = (p.rot * 2 * Math.PI) / S.n,
    dreh = (x, y) => [mx + x * Math.cos(w) - y * Math.sin(w), my + x * Math.sin(w) + y * Math.cos(w)],
    d = b.haus ? hausVon(p.t) : b.sperrt ? autoVon(p.t) : null;
  if (d) {
    const [x, y] = dreh(d.x, d.y);
    return { x, y, g: b.haus ? Math.max(34, d.w * 1.15) : 26, breit: b.haus ? 60 : 38 };
  }
  const [x, y] = dreh(b.x || 0, b.y || 0);
  return { x, y, g: b.g || 40, breit: 90 };
}
// Punkt auf der Karte → Lage auf dem Stück, nicht über den Rand hinaus
export function lage(S, p, X, Y) {
  const [mx, my] = mitte(S.n, p.q, p.r),
    w = (-p.rot * 2 * Math.PI) / S.n,
    l = Math.min(1, 62 / (Math.hypot(X - mx, Y - my) || 1)),
    a = (X - mx) * l,
    b = (Y - my) * l;
  return { x: Math.round(a * Math.cos(w) - b * Math.sin(w)), y: Math.round(a * Math.sin(w) + b * Math.cos(w)) };
}

// ---------- Zeichnen
const texturen = new Map();
// { tx, f: Breite durch Höhe }; fertig(t) kommt, sobald das Bild da ist, vielleicht sofort
export function textur(k, fertig) {
  let t = texturen.get(k);
  if (!t) {
    const b = hole(k);
    if (!b) return null;
    const i = new Image();
    t = { tx: new T.Texture(i), f: 1, i, warten: [] };
    texturen.set(k, t);
    i.onload = () => {
      t.f = i.width / Math.max(1, i.height);
      t.tx.needsUpdate = true;
      t.da = true;
      t.warten.splice(0).forEach(f => f(t));
    };
    i.src = b.u;
  }
  if (t.da) fertig(t);
  else t.warten.push(fertig);
  return t;
}
const stoff = tx => new T.MeshBasicMaterial({ map: tx, transparent: true, alphaTest: 0.05, side: T.DoubleSide, depthWrite: false });
// Flaches Bild eines Fahrzeugs in der Draufsicht: vorne zeigt nach +x
export function flachesBild({ k, v }, L, W, fertig, planes) {
  const g = new T.Group();
  textur(k, t => {
    const c = Math.abs(Math.cos((v * Math.PI) / 180)),
      s = Math.abs(Math.sin((v * Math.PI) / 180)),
      lang = c * t.f + s,
      quer = s * t.f + c,
      h = Math.min(L / lang, (W * 1.7) / quer),
      m = new T.Mesh(new T.PlaneGeometry(h * t.f, h).rotateX(-Math.PI / 2), stoff(t.tx));
    m.rotation.y = (v * Math.PI) / 180;
    if (planes) Object.assign(m.material, { clippingPlanes: planes, clipIntersection: true });
    m.position.y = 3;
    m.renderOrder = 6;
    g.add(m);
    fertig?.();
  });
  return g;
}
export class Bilder {
  constructor(W) {
    this.W = W;
    this.da = new Map();
    W.bilder = this;
  }
  zeige(S) {
    const soll = new Map();
    for (const [n, p] of Object.entries(S.teile))
      p.bild?.forEach((b, i) => {
        const o = hole(b.k) && ort(S, p, b);
        if (o) soll.set([n, i, b.k, o.x.toFixed(1), o.y.toFixed(1), o.g].join(), { ...o, k: b.k });
      });
    for (const [q, f] of this.da)
      if (!soll.has(q)) {
        this.W.s.remove(f.m);
        f.m.traverse(o => (o.geometry?.dispose(), o.material?.dispose()));
        this.da.delete(q);
      }
    for (const [q, o] of soll) {
      if (this.da.has(q)) continue;
      const m = new T.Group();
      textur(o.k, t => {
        const h = Math.min(o.g, o.breit / t.f),
          e = new T.Mesh(new T.PlaneGeometry(h * t.f, h).rotateX(-Math.PI / 2), stoff(t.tx));
        e.position.y = 0.9;
        e.renderOrder = 5;
        m.add(e);
        this.W.neu();
      });
      m.position.set(o.x, 0, o.y);
      this.W.s.add(m);
      this.da.set(q, { m, k: o.k, g: o.g, breit: o.breit });
    }
    this.W.neu();
  }
}
