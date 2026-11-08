/* Baustein-Bibliothek: jedes grafische Element einzeln, 1:1 in mm (Massstab 1:87), für PNG/SVG-Export (#bausteine). */
import { svg, g, veh, road, sign, hup, txt, lineal, minuten, P, PC, VT } from "./lib.js";
import * as E from "../src/engine/strasse.js";
import { net, HT, ZUG, WHITE } from "./bogen.js";

const FARBE = ["rot", "blau", "orange", "violett", "gruen", "gelb"];
const FW = "#e5372a";

function item(group, name, w, h, vb, draw) {
  const d = document.createElement("div"); d.className = "bs"; d.dataset.group = group; d.dataset.name = name;
  d.style.cssText = "display:inline-block;margin:4mm;vertical-align:top";
  const s = svg(w, h, vb); draw(s); d.appendChild(s); document.body.appendChild(d);
}

export function bausteine() {
  document.body.style.background = "#fff";
  /* Fahrzeuge von oben, 1:1 */
  const keys = [...Object.keys(VT), "zug"];
  keys.forEach(k => { const t = k === "zug" ? ZUG : VT[k], m = 1.5, w = t.L + 2 * m, h = t.W + 2 * m;
    const name = k === "zug" ? "Zug" : t.n;
    const cols = k === "polizei" || k === "ambulanz" ? [["", WHITE]] : k === "feuerwehr" ? [["", FW]] : [...PC.map((c, i) => [FARBE[i], c]), ["Verkehr weiss", WHITE]];
    cols.forEach(([cn, c]) => item("Fahrzeuge von oben", `${name}${cn ? " " + cn : ""}`, w, h, `0 0 ${w} ${h}`, s => veh(s, k, w / 2, h / 2, 0, c, k === "bus" ? { line: "13" } : {}))); });

  /* Faltnetze */
  const one = (key, col, label, o = {}) => { const t = key === "zug" ? ZUG : VT[key], H = HT[key], w = (o.L || t.L) + 2 * H + (o.tongL ? 12 : 0) + (o.tongR ? 12 : 0) + 4, h = t.W + 2 * H + 10;
    item("Faltnetze", label, w, h, `0 0 ${w} ${h}`, s => net(s, key, 2, 7, col, { label, ...o })); };
  PC.forEach((c, i) => one("auto", c, "Auto " + FARBE[i])); one("auto", WHITE, "Auto Verkehr weiss");
  PC.forEach((c, i) => { one("velo", c, "Velo " + FARBE[i]); one("töff", c, "Töff " + FARBE[i]); });
  one("pizza", PC[2], "Pizzakurier"); one("polizei", WHITE, "Polizei"); one("ambulanz", WHITE, "Ambulanz"); one("feuerwehr", FW, "Feuerwehr");
  PC.forEach((c, i) => { one("bus", c, "Bus " + FARBE[i], { top: { line: "13" } }); one("lastwagen", c, "Lastwagen " + FARBE[i]); });
  const seg = (key, n, col, nm) => { const t = key === "zug" ? ZUG : VT[key], l = t.L / n;
    for (let k = 0; k < n; k++) one(key, col, `${nm} ${k === 0 ? "vorne" : k === n - 1 ? "hinten" : "Teil " + (k + 1)}`, { L: l - .5, seg: { first: k === 0, last: k === n - 1, cab2: key !== "gelenkbus" }, tongR: k > 0, tongL: k < n - 1 }); };
  seg("gelenkbus", 2, PC[3], "Gelenkbus"); seg("tram", 5, PC[1], "Tram"); seg("zug", 4, PC[0], "Zug");

  /* Tafeln und Zeichen (Grösse wie im Spiel) */
  [["stop", "Stopp"], ["vortritt", "Kein Vortritt"], ["rechts", "Rechtsvortritt"], ["frage", "Kreuzung ohne Regel"], ["halt", "Haltestelle"], ["unfall", "Unfall"]]
    .forEach(([k, n]) => item("Tafeln und Zeichen", n, 26, 26, "-13 -13 26 26", s => sign(s, k, 0, 0, 1)));
  [20, 30, 40, 50, 60, 80].forEach(v => item("Tafeln und Zeichen", `Tempo ${v}`, 26, 26, "-13 -13 26 26", s => P.speedSign(s, 0, 0, v)));
  item("Tafeln und Zeichen", "Hup", 34, 34, "-17 -17 34 34", s => hup(s, 0, 0));

  /* Orte und Natur */
  [["haus", "Haus"], ["grosi", "Grosi"], ["post", "Post"], ["laden", "Lädeli"], ["schule", "Schulhaus"], ["sport", "Sportplatz"], ["bau", "Baustelle"], ["kies", "Kiesgrube"], ["spital", "Spital"], ["bahnhof", "Bahnhof"]]
    .forEach(([k, n]) => { item("Orte", n + " (unter der Strasse)", 104, 64, "-2 -2 104 64", s => P.place(s, k, 0, 0, false)); item("Orte", n + " (über der Strasse)", 104, 64, "-2 -2 104 64", s => P.place(s, k, 0, 0, true)); });
  item("Natur", "Laubbaum", 28, 28, "-14 -14 28 28", s => P.tree(s, 0, 0, 1, 0));
  item("Natur", "Tanne", 28, 28, "-14 -14 28 28", s => P.tree(s, 0, 0, 1, 1));

  /* Strassen 1:1, 15 cm lang (eine Kachel) */
  Object.entries(E.STREETS || {}).forEach(([k, st]) => { const h = st.w + 6;
    item("Strassen 15 cm", `${st.n} ${st.w} mm`, 150, h, `0 0 150 ${h}`, s => road(s, 0, 150, h / 2, st.w, { dash: k !== "gasse" && k !== "kiesweg" && k !== "brücke" })); });

  /* Spielhilfen */
  item("Spielhilfen", "Tempo-Lineal", 190, 16, "0 0 190 16", s => lineal(s, 1, 1, 6));
  item("Spielhilfen", "Minutenleiste 7.30 bis 8.45", 184, 13, "0 0 184 13", s => minuten(s, 1, 1, 450, 525, 182));
  item("Spielhilfen", "Tempo-Scheibe", 76, 68, "-50 -46 100 90", s => {
    P.el("circle", { r: 40, fill: "#fff", stroke: P.INK, "stroke-width": 1.2 }, s);
    for (let v = 0; v <= 8; v++) { const a = (-210 + v * 30) * Math.PI / 180, x = Math.cos(a), y = Math.sin(a);
      P.line(s, x * 33, y * 33, x * 40, y * 40, { sw: 1 }); txt(s, x * 26, y * 26 + 2.4, String(v * 10), { size: 6.4, cls: "num", bold: 1 }); txt(s, x * 45, y * 45 + 1.6, v + " F", { size: 4.2, cls: "num" }); }
    P.el("circle", { r: 3, fill: "#fff", stroke: P.INK, "stroke-width": .6 }, s); txt(s, 0, 16, "km/h", { size: 5, cls: "num" }); });
  void g;
}

/* App-Symbol: Bus und Auto kreuzen sich auf einer schmalen Strasse */
export function icon() {
  document.body.style.background = "transparent";
  const s = svg(100, 100, "0 0 160 160"); s.id = "icon";
  P.el("rect", { x: 0, y: 0, width: 160, height: 160, rx: 34, fill: "#ffd23a" }, s);
  road(s, -2, 162, 80, 60, { dash: true });
  veh(s, "bus", 62, 94, 0, PC[1], { line: "13" });
  veh(s, "auto", 122, 65, 180, PC[0]);
  P.tree(s, 26, 30, 1.1, 0); P.tree(s, 136, 132, 1, 1);
  document.body.appendChild(s);
}
