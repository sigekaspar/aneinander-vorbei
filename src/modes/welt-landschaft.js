/* Leichte Landschaft für sehr grosse Karten: Berg, Wald, Park und Wiese werden je ein paar Mal gezeichnet,
   in Bilder umgewandelt und dann pro Kachel als ein einziges Bild gesetzt. So bleibt die Karte auf dem Handy flüssig. */
export const GROSS = 1500; /* ab so vielen Kacheln */
import { center, DIR, seiten, WABE_R } from "../engine/welt.js";
const NS = "http://www.w3.org/2000/svg",
  VARIANTEN = { berg: 9, wald: 4, park: 4, wiese: 4 },
  PX = 480,
  RAND = 0.12 /* Bilder dürfen etwas über die Kachel hinaus */,
  fertig = new Map(); /* "berg3" → Versprechen auf eine Bild-Adresse */
function bild(name, T, zeichne) {
  if (!fertig.has(name))
    fertig.set(
      name,
      new Promise((ok, nein) => {
        const s = document.createElementNS(NS, "svg");
        s.setAttribute("xmlns", NS);
        s.setAttribute("width", PX);
        s.setAttribute("height", PX);
        zeichne(s);
        const img = new Image();
        img.onload = () => {
          const c = document.createElement("canvas");
          c.width = c.height = PX;
          c.getContext("2d").drawImage(img, 0, 0, PX, PX);
          ok(c.toDataURL("image/png"));
        };
        img.onerror = nein;
        img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(s));
      })
    );
  return fertig.get(name);
}
export function makeLandschaft(S_, g) {
  const { T } = S_;
  function baeume(s, x, y, art) {
    if (art === "wald")
      for (let k = 0; k < 25; k++)
        S_.tree(
          s,
          x * T + 17 + Math.floor(k / 5) * 29 + (S_.hash(x, y, k) - 0.5) * 16,
          y * T + 19 + (k % 5) * 28 + (S_.hash(y, x, k + 3) - 0.5) * 14,
          S_.hash(k, y, 2) < 0.75 ? 1 : 0,
          0.95 + S_.hash(x, k, 4) * 0.3
        );
    else {
      const n = art === "park" ? 5 : 3,
        pts = [];
      for (let k = 0; k < n * 4 && pts.length < n; k++) {
        const p = [x * T + 20 + S_.hash(x, y, k) * 110, y * T + 20 + S_.hash(y, x, k + 3) * 110];
        if (pts.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 30)) continue;
        pts.push(p);
        S_.tree(s, p[0], p[1], Math.floor(S_.hash(k, x, 1) * 3), 1.1);
      }
    }
  }
  /* Boden: Berge beige, Wald hellgrün, damit man die Täler von Weitem sieht */
  const BODEN = { berg: "#f1ebde", wald: "#dff0d2", park: "#eff8e6", wiese: "#eff8e6" },
    hoch = (x, y) => ["berg", "wald"].includes((S_.tileAt(S_.Wd, x, y) || {}).type),
    gB = S_.el("g", { class: "noblock" }, g),
    gI = S_.el("g", { class: "noblock" }, g),
    warten = new Set(),
    waben = {}; /* Bodenart → Umrisse aller Waben (eine Fläche pro Art) */
  return {
    /* fertig, sobald alle Landschaftsbilder gesetzt sind */
    da: () => Promise.all(warten),
    /* Waben: Boden als wenige grosse Flächen; «rest» sind die Waben ohne Landschaft (Strasse, Gleis …) */
    fertig(rest) {
      S_.el("path", { d: rest, fill: "#f6faf0" }, gB);
      Object.entries(waben).forEach(([k, d]) => S_.el("path", { d: d.join(""), fill: k }, gB));
    },
    /* true: Kachel ist erledigt */
    setze(t) {
      const n = VARIANTEN[t.type];
      if (!n) return false;
      const v = Math.floor(S_.hash(t.x, t.y, 77) * n),
        vx = 3 + v * 5,
        vy = 2 + v * 3,
        /* mitten im Gebirge grösser und verschoben: sonst sieht man das Raster */
        frei =
          t.type === "berg" &&
          (t.wabe
            ? seiten(S_.Wd).every(d => hoch(t.x + DIR[d][0], t.y + DIR[d][1]))
            : [-1, 0, 1].every(a => [-1, 0, 1].every(b => hoch(t.x + a, t.y + b)))),
        m = center(t),
        s = (frei ? 1.35 + S_.hash(t.y, t.x, 5) * 0.5 : 1) * (1 + 2 * RAND),
        ab = k => (frei ? (S_.hash(t.x, t.y, k) - 0.5) * 60 : 0),
        im = S_.el("image", { x: m[0] - (s * T) / 2 + ab(8), y: m[1] - (s * T) / 2 + ab(9), width: s * T, height: s * T }, gI);
      if (t.wabe) {
        const e = [0, 1, 2, 3, 4, 5].map(k => [Math.sin((k * Math.PI) / 3), -Math.cos((k * Math.PI) / 3)]);
        (waben[BODEN[t.type]] = waben[BODEN[t.type]] || []).push(
          "M" + e.map(q => (m[0] + q[0] * (WABE_R + 0.4)).toFixed(1) + " " + (m[1] + q[1] * (WABE_R + 0.4)).toFixed(1)).join("L") + "Z"
        );
      } else S_.el("rect", { x: t.x * T - 0.3, y: t.y * T - 0.3, width: T + 0.6, height: T + 0.6, fill: BODEN[t.type] }, gB);
      const p = bild(t.type + v, T, s => {
        s.setAttribute("viewBox", `${(vx - RAND) * T} ${(vy - RAND) * T} ${(1 + 2 * RAND) * T} ${(1 + 2 * RAND) * T}`);
        if (t.type === "berg") S_.drawBerg(s, vx * T, vy * T);
        else baeume(s, vx, vy, t.type);
      })
        .then(u => im.setAttribute("href", u))
        .catch(() => {});
      warten.add(p);
      return true;
    }
  };
}
