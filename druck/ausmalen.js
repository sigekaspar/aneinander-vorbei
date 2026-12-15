/* Druckvorlage 23 · Ausmalbogen Fahrzeuge: alle Fahrzeuge aus Strasse, Schiene, Wasser und Luft in Spielgrösse,
   schwarze Kontur auf Weiss. Gezeichnet mit denselben Funktionen wie im Spiel; die Filzstift-Schraffur wird entfernt
   und alle Flächen werden weiss. */
import { page, add, svg, g, veh, txt, P, VT, numberPages, setDoc } from "./lib.js";
import * as GL from "../src/draw/gleis.js";
import { schiffOben } from "../src/draw/fahrzeuge-form.js";
import { flugzeugOben } from "../src/draw/flugzeuge.js";
import { TYP as SCHIFF } from "../src/engine/kanal.js";
import { TYP as FLUG } from "../src/engine/flug.js";
import { SCHIFF_B } from "../src/engine/kanalform.js";

const INK = "#1d1d1d",
  FARBE = "#ff00fe";
const SPIEL = 150 / 40; /* Zug und Schiff: 40 Spiel-Einheiten = 1 Kachel = 15 cm */

const hell = c => {
  const m = /^#([0-9a-f]{6})$/i.exec(c || "");
  if (!m) return 1;
  const n = parseInt(m[1], 16);
  return (((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255;
};
/* Farbe weg: Schraffur löschen, Flächen weiss, Linien schwarz und (bei Zug/Schiff) dünner */
function entfaerben(root, duenner) {
  root.querySelectorAll("g[opacity]").forEach(gg => {
    const k = [...gg.children];
    if (k.length && k.every(e => e.tagName === "path" && (e.getAttribute("fill") || "none") === "none")) gg.remove();
  });
  root.querySelectorAll("*").forEach(e => {
    const f = e.getAttribute("fill"),
      s = e.getAttribute("stroke");
    if (e.tagName === "text") return;
    const punkt = e.tagName === "circle" && +e.getAttribute("r") < 0.5 && !s;
    if (f && f !== "none") e.setAttribute("fill", punkt || (hell(f) < 0.16 && f.toLowerCase() !== FARBE) ? INK : "#fff");
    if (s && s !== "none" && !/^(#fff|#ffffff|white)$/i.test(s)) e.setAttribute("stroke", INK);
    ["opacity", "fill-opacity", "stroke-opacity"].forEach(a => e.removeAttribute(a));
    const w = +e.getAttribute("stroke-width");
    if (!duenner || !w) return;
    /* breite Striche (Holzstämme, Türen) als Umriss: schwarz breit, darüber weiss schmaler */
    if (duenner < 0.5 && w >= 0.8 && e.getAttribute("stroke") === INK) {
      const innen = e.cloneNode();
      innen.setAttribute("stroke", "#fff");
      innen.setAttribute("stroke-width", w - 0.3);
      e.after(innen);
    } else e.setAttribute("stroke-width", Math.max(0.12, w * duenner));
  });
  /* Ohne Füllung angegebene Flächen (SVG-Standard schwarz) gibt es nicht: alles mit Kontur bleibt offen */
}
/* zeichnen(gruppe) in Spiel-Einheiten; mm pro Einheit; gibt ein SVG in Papier-mm zurück, zugeschnitten auf den Umriss */
function bild(zeichnen, mmPro, duenner, drehen = 0) {
  const s = svg(10, 10);
  document.body.appendChild(s);
  const aussen = g(s, null),
    gg = g(aussen, drehen ? `rotate(${drehen})` : null);
  zeichnen(gg);
  entfaerben(gg, duenner);
  const b = aussen.getBBox(),
    r = 1.2 / mmPro;
  s.remove();
  s.setAttribute("viewBox", `${b.x - r} ${b.y - r} ${b.width + 2 * r} ${b.height + 2 * r}`);
  s.setAttribute("width", ((b.width + 2 * r) * mmPro).toFixed(1) + "mm");
  s.setAttribute("height", ((b.height + 2 * r) * mmPro).toFixed(1) + "mm");
  return s;
}

/* Seiten füllen: Bilder nebeneinander, bei vollem Blatt ein neues */
function fluss(titel, sub) {
  let c, d;
  const neu = fort => {
    c = page(titel + (fort ? " (Fortsetzung)" : ""), fort ? "" : sub);
    d = add(c, `<div class="malen"></div>`);
  };
  neu(false);
  const MAXB = 180;
  const setzen = (s, name, info, breit) => {
    const box = add(d, `<figure class="${breit ? "breit" : ""}"></figure>`);
    box.appendChild(s);
    add(box, `<figcaption><b>${name}</b>${info ? " · " + info : ""}</figcaption>`);
    if (c.scrollHeight > c.clientHeight + 1) {
      box.remove();
      neu(true);
      d.appendChild(box);
    }
  };
  /* zu lang fürs Blatt: zwei Teile mit Klebelasche (gestrichelt) */
  return (s, name, info, breit) => {
    const wmm = parseFloat(s.getAttribute("width"));
    if (wmm <= MAXB) return setzen(s, name, info, breit);
    const [x, y, w, hh] = s.getAttribute("viewBox").split(" ").map(Number),
      k = wmm / w,
      lasche = 12 / k,
      half = w / 2 + lasche / 2;
    [0, 1].forEach(h => {
      const t = s.cloneNode(true),
        x0 = h ? x + w - half : x;
      t.setAttribute("viewBox", `${x0} ${y} ${half} ${hh}`);
      t.setAttribute("width", (half * k).toFixed(1) + "mm");
      if (h)
        P.el(
          "line",
          {
            x1: x0 + lasche,
            y1: y,
            x2: x0 + lasche,
            y2: y + hh,
            stroke: INK,
            "stroke-width": 0.5 / k,
            "stroke-dasharray": `${2 / k} ${1.5 / k}`
          },
          t
        );
      setzen(
        t,
        `${name}, ${h ? "hinterer" : "vorderer"} Teil`,
        h ? "bis zur gestrichelten Linie unter den vorderen Teil kleben" : info,
        true
      );
    });
  };
}

const STRASSE = [
  "velo",
  "töff",
  "pizza",
  "auto",
  "taxi",
  "polizei",
  "ambulanz",
  "neunplätzer",
  "kleinbus",
  "feuerwehr",
  "bus",
  "lastwagen",
  "paket",
  "gelenkbus"
];
function strasse() {
  const neu = fluss("Strasse", "Alle Fahrzeuge in Spielgrösse (1 Feld = 3 cm). Ausmalen, ausschneiden und mitspielen.");
  STRASSE.forEach(k => {
    const base = k === "taxi" ? "auto" : k === "paket" ? "lastwagen" : k,
      v = VT[base],
      n = k === "taxi" ? "Taxi" : k === "paket" ? "Paketdienst" : v.n;
    const s = bild(
      gg => {
        const vg = veh(gg, base, 0, 0, 0, FARBE, k === "bus" ? { line: "13" } : {});
        if (k === "taxi") {
          P.el("rect", { x: -7, y: -5, width: 10, height: 10, rx: 1.5, fill: "#fff", stroke: INK, "stroke-width": 0.8 }, vg);
          txt(vg, -2, 2.2, "T", { size: 7, bold: 1 });
        }
        if (k === "paket") {
          P.el("rect", { x: -26, y: -9, width: 20, height: 18, fill: "#fff", stroke: INK, "stroke-width": 1 }, vg);
          P.line(vg, -16, -9, -16, 9, { sw: 1 });
          P.line(vg, -26, 0, -6, 0, { sw: 1 });
        }
      },
      1,
      0.75
    );
    neu(s, n, `${v.W} × ${v.L} mm`, v.L > 150);
  });
  const t = VT.tram;
  neu(
    bild(gg => veh(gg, "tram", 0, 0, 0, FARBE), 1, 0.75),
    t.n,
    `${t.W} × ${t.L} mm`,
    true
  );
}

function schiene() {
  const neu = fluss("Schiene", "Jeder Wagen ist eine Kachel lang (15 cm). Wagen einzeln ausschneiden und hintereinander legen.");
  const ZUEGE = [
    ["IC", 3, ["Lok", "Wagen", "Steuerwagen"]],
    ["Regio", 2, ["Triebwagen", "Steuerwagen"]],
    ["Güterzug", 6, ["Lok", "Container", "Kies", "Tank", "Holz", "Autos"], ["container", "kies", "tank", "holz", "autos"]]
  ];
  ZUEGE.forEach(([typ, n, namen, ladung]) => {
    /* ganzer Zug, jeder Wagen in einer eigenen Zeile: so bleibt Lok vorne und Steuerwagen hinten */
    const voll = bild(
      gg => {
        GL.zug(
          gg,
          Array.from({ length: n }, (_, k) => [
            [40, k * 9],
            [0, k * 9]
          ]),
          FARBE,
          { typ, ladung }
        );
      },
      SPIEL,
      0.45
    );
    const [x, , w] = voll.getAttribute("viewBox").split(" ").map(Number);
    namen.forEach((nm, k) => {
      const s = voll.cloneNode(true);
      s.setAttribute("viewBox", `${x} ${k * 9 - 4} ${w} 8`);
      s.setAttribute("height", (8 * SPIEL).toFixed(1) + "mm");
      neu(
        s,
        `${typ === "Güterzug" ? "Güterzug" : typ} · ${nm}`,
        k === 0 ? (typ === "IC" ? "bis 80 km/h" : typ === "Regio" ? "bis 60 km/h" : "bis 40 km/h") : "",
        true
      );
    });
  });
}

function wasser() {
  const neu = fluss("Wasser", "Schiffe in Spielgrösse: 1 Feld = 3 cm. Die Breite passt zu den Wasserwegen der Kacheln.");
  Object.entries(SCHIFF).forEach(([k, t]) => {
    const len = t.l * 8 - 0.6,
      w = t.b * SCHIFF_B - 0.4;
    const s = bild(gg => schiffOben(gg, k, len, w, FARBE, { breite: t.ks ? null : t.b, beladen: t.tief ? true : undefined }), SPIEL, 0.45);
    neu(s, t.name, `${t.l} ${t.l === 1 ? "Feld" : "Felder"} lang, ${t.b} breit, bis ${t.v * 5} km/h`, t.l >= 4);
  });
}

function luft() {
  const neu = fluss(
    "Luft",
    "Flugzeuge in der Grösse der Flughafen-Pläne (Druckvorlage 17 und 20), dazu jedes noch einmal gross zum Ausmalen."
  );
  Object.values(FLUG).forEach(t =>
    neu(
      bild(gg => flugzeugOben(gg, t, FARBE, {}), 1, 1, -90),
      t.name,
      `bis ${t.v} km/h`,
      false
    )
  );
  Object.values(FLUG).forEach(t =>
    neu(
      bild(gg => flugzeugOben(gg, t, FARBE, {}), 2.2, 0.7, -90),
      t.name,
      "gross",
      false
    )
  );
}

export function ausmalen() {
  setDoc("23 · Ausmalbogen Fahrzeuge");
  strasse();
  schiene();
  wasser();
  luft();
  numberPages(false);
}
