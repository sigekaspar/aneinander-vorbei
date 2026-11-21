/* Eingescannte Bilder als Aussehen (Fahrzeug, Haus, Hindernis) auf der Karte von oben.
   Das Bild wird so gedreht, dass seine Vorderseite (deg, im Bild gemessen) in Fahrtrichtung zeigt. */
const NS = "http://www.w3.org/2000/svg";
export function lookImage(parent, url, cx, cy, size, rotDeg, opt) {
  const g = document.createElementNS(NS, "g"),
    rot = `rotate(${(+rotDeg || 0).toFixed(1)})`;
  g.setAttribute("class", "look");
  const img = (par, extra) => {
    const im = document.createElementNS(NS, "image");
    im.setAttribute("href", url);
    im.setAttribute("x", (-size / 2).toFixed(1));
    im.setAttribute("y", (-size / 2).toFixed(1));
    im.setAttribute("width", size.toFixed(1));
    im.setAttribute("height", size.toFixed(1));
    im.setAttribute("preserveAspectRatio", "xMidYMid meet");
    if (extra) Object.entries(extra).forEach(([k, v]) => im.setAttribute(k, v));
    par.appendChild(im);
    return im;
  };
  if (opt && opt.shadow) {
    /* leichter Schatten unten rechts (wie die gezeichneten Fahrzeuge), dreht nicht mit */
    g.setAttribute("transform", `translate(${(+cx).toFixed(1)},${(+cy).toFixed(1)})`);
    const sh = document.createElementNS(NS, "g");
    sh.setAttribute("transform", `translate(2,2.5) ${rot}`);
    img(sh, { opacity: "0.22", style: "filter:brightness(0) blur(1.2px)" });
    g.appendChild(sh);
    const fg = document.createElementNS(NS, "g");
    fg.setAttribute("transform", rot);
    img(fg);
    g.appendChild(fg);
  } else {
    g.setAttribute("transform", `translate(${(+cx).toFixed(1)},${(+cy).toFixed(1)}) ${rot}`);
    img(g);
  }
  parent.appendChild(g);
  return g;
}
/* Aussehen eines Fahrzeugs: {url, deg} oder null */
export function lookOf(W, v) {
  const l = W && W.looks && W.looks[v.person],
    u = l && W.bilder && W.bilder[l.id];
  return u ? { url: u, deg: l.deg || 0 } : null;
}
export function ortLookOf(W, name) {
  const id = W && W.ortLooks && W.ortLooks[name],
    u = id && W.bilder && W.bilder[id];
  return u || null;
}
