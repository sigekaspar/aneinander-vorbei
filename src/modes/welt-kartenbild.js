/* Schnelle grosse Karten (Rückmeldung 26.12.2026: Laden, Zoomen und Schieben dauern auf dem Handy zu lange).
   Alles, was sich nie bewegt (Boden, Strassen, Häuser, Schilder), wird im Hintergrund als Bildkacheln gezeichnet
   (kartenbild-arbeiter.js) und liegt unter der SVG-Karte. Die SVG behält nur Fahrzeuge, Ampeln und Tippflächen.
   Zuunterst liegt immer ein Bild der ganzen Karte, darüber kommen scharfe Kacheln für den sichtbaren Ausschnitt.
   Geht der Arbeiter nicht, bleibt die gewohnte SVG-Zeichnung stehen. */
import Arbeiter from "./kartenbild-arbeiter.js?worker&inline";
const KANTE = 512 /* Bildpunkte pro Kachel */,
  GANZ = 2200 /* Bildpunkte der ganzen Karte, längere Seite */,
  HOECHSTENS = 70 /* so viele Kacheln bleiben im Speicher */,
  ERBT = [
    "fill",
    "stroke",
    "stroke-width",
    "stroke-dasharray",
    "stroke-linecap",
    "stroke-linejoin",
    "font-size",
    "font-weight",
    "text-anchor",
    "paint-order",
    "fill-rule",
    "font-family"
  ];
const kannEs = () => typeof Worker === "function" && typeof OffscreenCanvas === "function" && typeof createImageBitmap === "function";

/* SVG-Schichten → flache Liste von Pfaden, Texten und Bildern in Zeichenreihenfolge */
export function zeichenliste(schichten, hand) {
  const aus = [],
    z = (e, a) => +(e.getAttribute(a) || 0),
    mal = (A, B) =>
      A
        ? [
            A[0] * B[0] + A[2] * B[1],
            A[1] * B[0] + A[3] * B[1],
            A[0] * B[2] + A[2] * B[3],
            A[1] * B[2] + A[3] * B[3],
            A[0] * B[4] + A[2] * B[5] + A[4],
            A[1] * B[4] + A[3] * B[5] + A[5]
          ]
        : B,
    rund = (x, y, rx, ry) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`;
  const pfad = e => {
    switch (e.tagName) {
      case "path":
        return e.getAttribute("d");
      case "line":
        return `M${z(e, "x1")} ${z(e, "y1")}L${z(e, "x2")} ${z(e, "y2")}`;
      case "polyline":
      case "polygon": {
        const P = (e.getAttribute("points") || "").trim().split(/[\s,]+/);
        return P.length < 4 ? "" : "M" + P.join(" ") + (e.tagName === "polygon" ? "z" : "");
      }
      case "circle":
        return rund(z(e, "cx"), z(e, "cy"), z(e, "r"), z(e, "r"));
      case "ellipse":
        return rund(z(e, "cx"), z(e, "cy"), z(e, "rx"), z(e, "ry"));
      case "rect": {
        const x = z(e, "x"),
          y = z(e, "y"),
          w = z(e, "width"),
          h = z(e, "height"),
          r = Math.min(z(e, "rx") || z(e, "ry"), w / 2, h / 2);
        return r
          ? `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`
          : `M${x} ${y}h${w}v${h}h${-w}z`;
      }
      default:
        return "";
    }
  };
  const gang = (e, erbe, m, o) => {
    const s = { ...erbe };
    ERBT.forEach(a => {
      const v = e.getAttribute(a);
      if (v != null && v !== "") s[a] = v;
    });
    if (e.classList.contains("hand")) s["font-family"] = hand;
    const op = e.getAttribute("opacity");
    if (op != null && op !== "") o *= +op;
    if (!(o > 0) || e.getAttribute("display") === "none") return;
    if (e.getAttribute("transform")) {
      const M = e.transform.baseVal.consolidate().matrix;
      m = mal(m, [M.a, M.b, M.c, M.d, M.e, M.f]);
    }
    if (e.tagName === "g") return [...e.children].forEach(k => gang(k, s, m, o));
    const farbe = a => (s[a] && s[a] !== "none" && s[a] !== "transparent" ? s[a] : null),
      q = { m, o, f: s.fill ? farbe("fill") : "#000", st: farbe("stroke") };
    if (/^url\(/.test(q.f || "")) q.f = null;
    if (q.f && e.getAttribute("fill-opacity")) q.o *= +e.getAttribute("fill-opacity");
    if (q.st)
      Object.assign(q, {
        sw: +(s["stroke-width"] || 1),
        cap: s["stroke-linecap"] || "butt",
        join: s["stroke-linejoin"] || "miter",
        da: s["stroke-dasharray"] && s["stroke-dasharray"] !== "none" ? s["stroke-dasharray"].split(/[\s,]+/).map(Number) : []
      });
    if (e.tagName === "image")
      return aus.push({ ...q, t: "b", b: e.getAttribute("href"), x: z(e, "x"), y: z(e, "y"), w: z(e, "width"), h: z(e, "height") });
    if (e.tagName === "text")
      return aus.push({
        ...q,
        t: "t",
        s: e.textContent.trim(),
        x: z(e, "x"),
        y: z(e, "y"),
        gr: parseFloat(s["font-size"] || 16),
        fett: s["font-weight"] || "400",
        fam: s["font-family"] || "sans-serif",
        an: { middle: "center", end: "right" }[s["text-anchor"]] || "left",
        vor: /^stroke/.test(s["paint-order"] || "")
      });
    const d = pfad(e);
    if (d && (q.f || q.st)) aus.push({ ...q, t: "p", d, regel: s["fill-rule"] || "nonzero" });
  };
  schichten.forEach(e => gang(e, {}, null, 1));
  return aus;
}
/* Die in der Seite eingebetteten Schriften, für den Arbeiter */
function schriften() {
  const aus = [];
  [...document.styleSheets].forEach(b => {
    try {
      [...b.cssRules].forEach(r => {
        if (!(r instanceof CSSFontFaceRule)) return;
        const u = /url\("?([^")]+)"?\)/.exec(r.style.getPropertyValue("src"));
        if (u)
          aus.push({
            fam: r.style.getPropertyValue("font-family").replace(/["']/g, ""),
            fett: r.style.getPropertyValue("font-weight") || "400",
            src: `url(${new URL(u[1], b.href || document.baseURI).href})`
          });
      });
    } catch (e) {
      /* fremdes Stylesheet */
    }
  });
  return aus;
}

/* huelle: Rollfeld um die Karte (#mapwrap), svg: die Karte */
export function makeKartenbild(huelle, svg) {
  let arbeiter = null,
    VB = null,
    zoom = 1,
    feld = null,
    kacheln = new Map(),
    unterwegs = 0,
    lauf = 0,
    geplant = 0,
    ganzDa = false,
    kaputt = false;
  const weg = c => {
    c.width = c.height = 0; /* gibt den Speicher sofort frei */
    c.remove();
  };
  function aus() {
    lauf++;
    if (arbeiter) arbeiter.terminate();
    arbeiter = null;
    kacheln.forEach(k => k.c && weg(k.c));
    kacheln = new Map();
    if (feld) feld.remove();
    feld = null;
    ganzDa = false;
    unterwegs = 0;
    svg.style.position = "";
  }
  function leinwand(bild, x, y, w, h, z) {
    const c = document.createElement("canvas");
    c.width = bild.width;
    c.height = bild.height;
    c.style.cssText = `position:absolute;left:${x - VB.x}px;top:${y - VB.y}px;width:${w}px;height:${h}px;z-index:${z}`;
    c.getContext("bitmaprenderer").transferFromImageBitmap(bild);
    feld.append(c);
    return c;
  }
  /* Schärfestufe: halbe Zweierschritte, damit kleine Zoomschritte dieselben Kacheln weiterbrauchen */
  const stufeVon = () => Math.ceil(2 * Math.log2(zoom * Math.min(3, window.devicePixelRatio || 1)) - 0.05);
  function sicht() {
    const r = svg.getBoundingClientRect(),
      w = huelle.getBoundingClientRect(),
      x0 = Math.max(0, w.left) - r.left,
      x1 = Math.min(window.innerWidth, w.right) - r.left,
      y0 = Math.max(0, w.top) - r.top,
      y1 = Math.min(window.innerHeight, w.bottom) - r.top;
    return [x0 / zoom, Math.max(0, y0 / zoom), Math.min(VB.w, x1 / zoom), Math.min(VB.h, y1 / zoom)];
  }
  function schau() {
    cancelAnimationFrame(geplant);
    geplant = 0;
    if (!arbeiter || !ganzDa || !feld) return;
    const st = stufeVon(),
      k = 2 ** (st / 2),
      m = KANTE / k,
      [x0, y0, x1, y1] = sicht();
    if (x1 <= x0 || y1 <= y0) return;
    if (k <= (GANZ / Math.max(VB.w, VB.h)) * 1.05) {
      /* weit draussen genügt das Bild der ganzen Karte */
      kacheln.forEach((q, n) => q.c && (weg(q.c), kacheln.delete(n)));
      return;
    }
    const mx = (x0 + x1) / 2,
      my = (y0 + y1) / 2,
      jetzt = performance.now(),
      sichtbar = [],
      rand = [];
    for (let j = Math.max(0, Math.floor(y0 / m) - 1); j * m < Math.min(VB.h, y1 + m); j++)
      for (let i = Math.max(0, Math.floor(x0 / m) - 1); i * m < Math.min(VB.w, x1 + m); i++) {
        const n = st + "|" + i + "|" + j,
          q = kacheln.get(n),
          innen = i * m < x1 && (i + 1) * m > x0 && j * m < y1 && (j + 1) * m > y0;
        if (q) {
          q.t = jetzt;
          if (q.c) continue;
          if (innen) sichtbar.fehlt = true;
          continue;
        }
        (innen ? sichtbar : rand).push({ n, i, j, d: Math.hypot((i + 0.5) * m - mx, (j + 0.5) * m - my) });
      }
    /* höchstens vier Aufträge gleichzeitig: beim schnellen Schieben entsteht so kein Rückstau */
    const offen = [...sichtbar.sort((a, b) => a.d - b.d), ...rand.sort((a, b) => a.d - b.d)];
    while (unterwegs < 4 && offen.length) {
      const q = offen.shift();
      kacheln.set(q.n, { st, x: q.i * m, y: q.j * m, w: m, t: jetzt, c: null });
      unterwegs++;
      arbeiter.postMessage({ art: "bild", nr: q.n, x: q.i * m + VB.x, y: q.j * m + VB.y, w: m, h: m, px: KANTE, py: KANTE });
    }
    /* Kacheln anderer Schärfe erst weg, wenn der Ausschnitt vollständig scharf ist */
    if (!sichtbar.length && !sichtbar.fehlt) kacheln.forEach((q, n) => q.c && q.st !== st && (weg(q.c), kacheln.delete(n)));
    if (kacheln.size > HOECHSTENS)
      [...kacheln]
        .filter(([, q]) => q.c)
        .sort((a, b) => a[1].t - b[1].t)
        .slice(0, kacheln.size - HOECHSTENS)
        .forEach(([n, q]) => (weg(q.c), kacheln.delete(n)));
  }
  const plane = () => {
    if (!geplant && arbeiter) geplant = requestAnimationFrame(schau);
  };
  huelle.addEventListener("scroll", plane, { passive: true });
  addEventListener("scroll", plane, { passive: true });
  addEventListener("resize", plane);

  return {
    geht: () => !kaputt && kannEs(),
    aus,
    /* Schichten aus der Karte nehmen und im Hintergrund zeichnen lassen; warten: Versprechen, bis die Landschaftsbilder da sind */
    neu(vb, schichten, warten) {
      aus();
      if (kaputt || !kannEs()) return false;
      VB = vb;
      const meins = lauf,
        zurueck = () => {
          if (meins !== lauf) return;
          kaputt = true;
          schichten.forEach(e => (e.style.display = ""));
          aus();
        };
      try {
        arbeiter = new Arbeiter();
      } catch (e) {
        kaputt = true;
        return false;
      }
      arbeiter.onerror = zurueck;
      const frist = setTimeout(() => !ganzDa && zurueck(), 15000);
      schichten.forEach(e => (e.style.display = "none"));
      if (getComputedStyle(huelle).position === "static") huelle.style.position = "relative";
      svg.style.position = "relative";
      svg.style.zIndex = 1;
      feld = document.createElement("div");
      feld.className = "kartenbild";
      feld.setAttribute("aria-hidden", "true");
      feld.style.cssText = `position:absolute;overflow:hidden;transform-origin:0 0;pointer-events:none;z-index:0;background:#eff8e6;width:${VB.w}px;height:${VB.h}px;left:${svg.offsetLeft}px;top:${svg.offsetTop}px`;
      huelle.prepend(feld);
      this.zoom(zoom);
      arbeiter.onmessage = e => {
        if (meins !== lauf) return e.data.bild.close();
        if (e.data.nr === "ganz") {
          clearTimeout(frist);
          leinwand(e.data.bild, VB.x, VB.y, VB.w, VB.h, 0);
          ganzDa = true;
          schichten.forEach(q => q.remove());
        } else {
          unterwegs--;
          const q = kacheln.get(e.data.nr);
          if (q) q.c = leinwand(e.data.bild, q.x + VB.x, q.y + VB.y, q.w, q.w, 20 + q.st);
          else e.data.bild.close();
        }
        schau(); /* gleich weiter, ohne auf das nächste Bild zu warten */
      };
      Promise.resolve(warten)
        .then(async () => {
          if (meins !== lauf) return;
          const liste = zeichenliste(schichten, getComputedStyle(document.documentElement).getPropertyValue("--hand") || "cursive"),
            bilder = {};
          await Promise.all(
            [...new Set(liste.filter(o => o.t === "b" && o.b).map(o => o.b))].map(async u => {
              const im = new Image();
              im.src = u;
              await im.decode();
              bilder[u] = await createImageBitmap(im);
            })
          );
          if (meins !== lauf) return;
          /* lange Bild-Adressen durch kurze Namen ersetzen */
          const namen = Object.keys(bilder),
            kurz = Object.fromEntries(namen.map((u, k) => [u, "b" + k]));
          liste.forEach(o => o.t === "b" && (o.b = kurz[o.b]));
          arbeiter.postMessage(
            { art: "liste", liste, bilder: Object.fromEntries(namen.map(u => [kurz[u], bilder[u]])), schrift: schriften() },
            Object.values(bilder)
          );
          const k = GANZ / Math.max(VB.w, VB.h);
          arbeiter.postMessage({
            art: "bild",
            nr: "ganz",
            x: VB.x,
            y: VB.y,
            w: VB.w,
            h: VB.h,
            px: Math.round(VB.w * k),
            py: Math.round(VB.h * k)
          });
        })
        .catch(zurueck);
      return true;
    },
    zoom(z) {
      zoom = z;
      if (feld) feld.style.transform = `scale(${z})`;
      plane();
    }
  };
}

/* Zwei Finger auf der Karte: zoomen, ohne dass der Punkt zwischen den Fingern wegrutscht */
export function zweiFinger(huelle, svg, { gilt, lies, setze }) {
  let z = null,
    bild = 0,
    letzte = null;
  const mass = t => ({
      d: Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY),
      x: (t[0].clientX + t[1].clientX) / 2,
      y: (t[0].clientY + t[1].clientY) / 2
    }),
    tu = () => {
      bild = 0;
      if (!z || !letzte) return;
      setze((z.zoom * letzte.d) / z.d);
      const r = svg.getBoundingClientRect(),
        k = lies(),
        dx = r.left + z.kx * k - letzte.x,
        dy = r.top + z.ky * k - letzte.y,
        t0 = huelle.scrollTop;
      huelle.scrollLeft += dx;
      huelle.scrollTop += dy;
      const rest = dy - (huelle.scrollTop - t0);
      if (Math.abs(rest) > 0.5) window.scrollBy({ top: rest, behavior: "instant" });
    };
  huelle.addEventListener(
    "touchstart",
    e => {
      if (e.touches.length !== 2 || !gilt()) return (z = null);
      e.preventDefault();
      const m = mass(e.touches),
        r = svg.getBoundingClientRect(),
        k = lies();
      z = { d: Math.max(20, m.d), zoom: k, kx: (m.x - r.left) / k, ky: (m.y - r.top) / k };
    },
    { passive: false }
  );
  huelle.addEventListener(
    "touchmove",
    e => {
      if (!z || e.touches.length !== 2) return;
      e.preventDefault();
      letzte = mass(e.touches);
      if (!bild) bild = requestAnimationFrame(tu);
    },
    { passive: false }
  );
  ["touchend", "touchcancel"].forEach(n => huelle.addEventListener(n, () => ((z = null), (letzte = null))));
}
