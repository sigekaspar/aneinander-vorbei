/* Fahrzeuge von oben so gezeichnet wie in den Levels des Spiels: dieselben Zeichnungen (src/draw), einmal als Bild, dann als flaches Stück auf der Karte */
import * as T from "three";
import { el, pen, vehicleTop } from "../../../src/draw/pen.js";
import { schiffOben } from "../../../src/draw/fahrzeuge-form.js";
import { flugzeugOben } from "../../../src/draw/flugzeuge.js";
import { TYP as FTYP } from "../../../src/engine/flug.js";
import { zug } from "../../../src/draw/gleis.js";
const SCHIFF = { boot: "Passagierschiff", frachter: "Frachtschiff", faehre: "Autofähre", container: "Containerschiff", segelboot: "Segelboot", paddelboot: "Paddelboot", kontroll: "Kontrollboot" },
  FLUG = { jet: "A320", propeller: "Propeller", gross: "A380", helikopter: "Helikopter", zeppelin: "Zeppelin" }, NAME = { toeff: "töff", taxi: "auto" }, RAND = 6, FEIN = 5, da = new Map(), BILDER = new Set();
/* nach einem App-Wechsel alle Zeichnungen neu an die Grafikkarte geben */
const neuLaden = () => BILDER.forEach(t => (t.needsUpdate = true)); addEventListener("webglcontextrestored", neuLaden, true);
function zeichne(g, x, F, l, i, n) {
  if (F.z === "G") { const k = F.W / 7, a = l / k; zug(el("g", { transform: `scale(${k}) translate(${a / 2 + i * a} 0)` }, g), Array.from({ length: n }, (_, j) => [[-j * a, 0], [-(j + 1) * a, 0]]), x.farbe, { typ: x.art === "ic" ? "IC" : x.art === "gueterzug" ? "Güterzug" : "" }); }
  else if (x.art === "bus") vehicleTop(g, "seg", l + 0.5, F.W, x.farbe, { first: !i, last: i === n - 1, cab2: false, line: i || !x.linie ? null : String(x.linie), person: x.farbe });
  else if (SCHIFF[x.art]) schiffOben(g, SCHIFF[x.art], F.L, F.W, x.farbe);
  else if (FLUG[x.art]) { const t = FTYP[FLUG[x.art]]; flugzeugOben(el("g", { transform: `scale(${F.L / t.l})` }, g), t, x.farbe); }
  else vehicleTop(g, NAME[x.art] || x.art, F.L, F.W, x.art === "taxi" ? "#ffd23a" : x.farbe, { person: x.farbe });
}
/* Wagen i von n eines Fahrzeugs als flaches Bild, l lang. fertig: neu zeichnen, sobald es da ist */
export function vonOben(x, F, l, i, n, planes, fertig) {
  const g = new T.Group(), breit = F.z === "P" ? Math.max(F.W, F.L) * 1.25 : F.W, w = n > 1 ? l : l + 2 * RAND, h = breit + 2 * RAND, k = [x.art, x.farbe, x.linie, i].join();
  let e = da.get(k);
  if (!e) {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("xmlns", "http://www.w3.org/2000/svg"); s.setAttribute("viewBox", `${-w / 2} ${-h / 2} ${w} ${h}`); s.setAttribute("width", Math.round(w * FEIN)); s.setAttribute("height", Math.round(h * FEIN)); pen(s); zeichne(el("g", {}, s), x, F, l, i, n);
    e = new Promise(ok => { const b = new Image(); b.onload = () => { const c = document.createElement("canvas"); c.width = b.width; c.height = b.height; c.getContext("2d", { willReadFrequently: true }).drawImage(b, 0, 0); /* im Arbeitsspeicher: Auf der Grafikkarte ginge das Bild verloren, wenn das Handy die App wechselt */ const t = new T.CanvasTexture(c); t.anisotropy = 4; BILDER.add(t); ok(t); }; b.onerror = () => { console.error("Zeichnung fehlt: " + k); ok(null); }; b.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(s)); });
    da.set(k, e);
  }
  e.then(t => { if (!t) return; const m = new T.Mesh(new T.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, clippingPlanes: planes, clipIntersection: true })); m.position.y = 3; m.renderOrder = 6; g.add(m); fertig(); });
  return g;
}
