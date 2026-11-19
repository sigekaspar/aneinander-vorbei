/* Eingescannte Bilder als Aussehen (Fahrzeug, Haus, Hindernis) auf der Karte von oben.
   Das Bild wird so gedreht, dass seine Vorderseite (deg, im Bild gemessen) in Fahrtrichtung zeigt. */
const NS = "http://www.w3.org/2000/svg";
export function lookImage(parent, url, cx, cy, size, rotDeg) {
  const g = document.createElementNS(NS, "g"); g.setAttribute("transform", `translate(${(+cx).toFixed(1)},${(+cy).toFixed(1)}) rotate(${(+rotDeg || 0).toFixed(1)})`); g.setAttribute("class", "look");
  const im = document.createElementNS(NS, "image"); im.setAttribute("href", url); im.setAttribute("x", (-size / 2).toFixed(1)); im.setAttribute("y", (-size / 2).toFixed(1));
  im.setAttribute("width", size.toFixed(1)); im.setAttribute("height", size.toFixed(1)); im.setAttribute("preserveAspectRatio", "xMidYMid meet"); g.appendChild(im); parent.appendChild(g); return g; }
/* Aussehen eines Fahrzeugs: {url, deg} oder null */
export function lookOf(W, v) { const l = W && W.looks && W.looks[v.person], u = l && W.bilder && W.bilder[l.id]; return u ? { url: u, deg: l.deg || 0 } : null; }
export function ortLookOf(W, name) { const id = W && W.ortLooks && W.ortLooks[name], u = id && W.bilder && W.bilder[id]; return u || null; }
