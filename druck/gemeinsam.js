/* Seiten und Kästen, die in beiden Spielheften gleich sind. */
import { add, svg, fig, g, veh, road, hup, txt, P, PC, fmt } from "./lib.js";

import qrcode from "qrcode-generator";
const DOWNLOAD = "https://github.com/sigekaspar/aneinander-vorbei-download/releases/tag/neuste";
export function material(c, mode) {
  const w = mode === "strasse";
  add(c, `<div class="box y"><p style="font-size:12pt;line-height:1.35"><b>Erklärt euren Plan und hört einander zu. Wenn es hupt, ist niemand schuld: Ihr plant die Runde einfach neu.</b></p></div>`);
  add(c, `<h2>Das braucht ihr</h2>`);
  const d = add(c, `<div class="g3"></div>`);
  [["✎", w ? "Spielfeld" : "Kacheln", w ? "Grosses Papier, Bleistift, Lineal und Radiergummi." : "Papier oder Karton, Bleistift, Lineal und Radiergummi."],
   ["▭", "Fahrzeuge", "Ausgeschnitten, gefaltet oder Spielzeugautos."],
   ["◷", "Uhr", "Minutenleiste mit Büroklammer oder eine Spieluhr."]]
    .forEach(([n, t, x]) => add(d, `<div class="box" style="padding:2mm 3mm"><div class="step"><span class="n">${n}</span><div><b>${t}</b>${x}</div></div></div>`));
}
/* QR-Code zum Spiel und zu allen Druckvorlagen */
export function downloadQR(c) {
  const q = qrcode(0, "M"); q.addData(DOWNLOAD); q.make();
  add(c, `<div class="box"><div class="row" style="align-items:center;gap:5mm"><div style="width:24mm;flex:none">${q.createSvgTag({ cellSize: 2, margin: 0, scalable: true })}</div>
    <div class="fill"><h3>Spiel und Vorlagen herunterladen</h3><p class="small">Das Spiel für Handy, Tablet und Computer und alle Druckvorlagen, zum Beispiel die Fahrzeuge zum Ausschneiden.</p></div></div></div>`);
}
export function runde(c, mode) {
  const w = mode === "welt";
  const d = add(c, `<div class="g2"></div>`);
  const steps = [
    ["Besprechen", "Wer will wohin, bis wann? Wo wird es eng?" + (w ? " Wann kommt der Zug?" : "")],
    ["Tempo wählen", "Jedes Fahrzeug wählt 0 bis 6 Felder. 1 Feld = 3 cm = 10 km/h."],
    ["Los!", "Alle fahren gleichzeitig los, Feld um Feld, bis ihr Tempo erreicht ist." + (w ? " Der Zug fährt mit." : "")],
    ["Hup!", "Berühren sich zwei Fahrzeuge" + (w ? " oder ein Fahrzeug und der Zug" : "") + "? Alle zurück und neu planen."],
    ["Uhr weiter", "Eine Minute ist vorbei. Die nächste Runde beginnt."]];
  steps.forEach(([t, x], i) => { const b = add(d, `<div class="box"><div class="step"><span class="n">${i + 1}</span><div><b>${t}</b>${x}</div></div></div>`);
    if (i === 2) { const s = svg(82, 21, "0 0 300 76"); road(s, 0, 300, 38, 45, { dash: false }); for (let k = 0; k <= 6; k++) { P.line(s, 40 + k * 30, 58, 40 + k * 30, 64, { sw: .8 }); if (k) txt(s, 25 + k * 30, 74, String(k), { size: 9, cls: "num" }); } veh(s, "auto", 14, 48, 0, PC[0]); [1, 2, 3].forEach(k => P.el("rect", { x: 14 - 26 + k * 30, y: 37.5, width: 52, height: 21, rx: 3, fill: "none", stroke: PC[0], "stroke-width": 1, "stroke-dasharray": "3 2.5" }, s)); fig(b, s); }
    if (i === 3) { const s = svg(82, 21, "0 0 300 76"); road(s, 0, 300, 38, 45, { dash: false }); veh(s, "auto", 125, 48, 0, PC[0]); veh(s, "auto", 178, 30, 180, PC[1]); hup(s, 152, 14); fig(b, s); } });
  add(d, `<div class="box"><h3>Wie schnell darf ich?</h3><p>Jedes Fahrzeug und jede Strasse hat ein Höchsttempo${w ? ", in Kurven und auf Kreuzungen sind es 3 Felder" : ""}. <b>Es gilt immer das kleinere.</b> Kommt deine Front auf eine langsamere Strasse, gilt schon ihr Tempo: Vor einer Gasse also bremsen.</p></div>`);
}
export { fmt, g };
