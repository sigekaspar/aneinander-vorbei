/* Seiten und Kästen, die in beiden Spielheften gleich sind. */
import { add, svg, fig, g, veh, road, hup, txt, P, PC, fmt } from "./lib.js";

export function material(c, mode) {
  const w = mode === "strasse";
  add(c, `<div class="box"><h3>Was ihr braucht</h3><div class="mat">
    <div><span class="n">✎</span><div><b>${w ? "Spielfeld" : "Kachelwelt"}</b>${w ? "grosses Papier, Bleistift, Lineal (Seite 3)" : "Papier oder Karton, Kacheln von 15 cm (Seite 3)"}</div></div>
    <div><span class="n">▭</span><div><b>Fahrzeuge</b>Bogen 3 (flach ausschneiden) oder Bogen 4 (zum Falten)</div></div>
    <div><span class="n">⟷</span><div><b>Tempo-Lineal</b>auf Bogen 3, oder ein Lineal: 3 cm = 10 km/h</div></div>
    <div><span class="n">◷</span><div><b>Minutenleiste</b>auf Bogen 3, eine Büroklammer zeigt die Uhrzeit</div></div>
    <div><span class="n">◎</span><div><b>Tempo-Scheiben</b>hinten im Heft, eine pro Fahrzeug, mit Büroklammer</div></div>
    <div><span class="n">⚀</span><div><b>Würfel, Radiergummi${w ? ", ein Buch" : ", Holzstäbchen"}</b>Auslosen, Sperrungen${w ? ", Sichtwand" : ", Schranken"}</div></div></div></div>`);
}
export function wer(c) {
  add(c, `<div class="g2"><div class="box"><h3>Spielleitung</h3><p>Liest die Geschichte vor, verteilt die Fahrzeuge, führt die Uhr und zählt die Schritte. Legt Sperrungen hin und nimmt sie weg. Fahrzeuge ohne Person (graue Fahrzeuge, Zug) bewegt sie selbst.</p></div>
    <div class="box"><h3>Alle anderen</h3><p>Jede Person steuert ein Fahrzeug. Sie erklärt ihren Plan, hört den anderen zu, stellt jede Runde ihr Tempo ein und sagt «bereit». Bei vielen Kindern: zu zweit ein Fahrzeug.</p></div></div>`);
}
export function digitalBox(c, name) {
  add(c, `<div class="box y"><h3>Auch digital</h3><p>Alle Levels gibt es auch im Spiel <b>«Aneinander vorbei.html»</b>: allein, mit mehreren Geräten im gleichen Raum (Spiel starten, QR-Code scannen), mit Cockpit-Sicht und einem Baukasten für eigene Levels. Die Regeln sind genau gleich wie in diesem Heft. Dieses Heft gehört zu «${name}».</p></div>`);
}
export function runde(c, mode) {
  const d = add(c, `<div class="g2"></div>`);
  const steps = [
    ["Besprechen", "Wer will wohin, bis wann? Wo kreuzen sich die Wege, wo wird es eng? Wer wartet wo?" + (mode === "welt" ? " Schaut auf den Fahrplan von Zug und Verkehr." : "")],
    ["Tempo einstellen", "Jede Person stellt ihre Tempo-Scheibe ein und sagt «bereit». 10 km/h = 1 Feld. Wer wartet, nimmt 0. Wer überholen will, sagt es jetzt."],
    ["Los! Schritte zählen", "Die Spielleitung zählt: eins, zwei, drei … Bei jeder Zahl rückt jedes Fahrzeug, das mindestens so schnell ist, ein Feld vor. Mit 30 km/h also bei 1, 2 und 3." + (mode === "welt" ? " Graue Fahrzeuge und der Zug rücken mit." : "")],
    ["Hup!", "Berühren sich zwei Fahrzeuge" + (mode === "welt" ? ", fährt jemand auf die geschlossene Schranke oder vor den Zug" : "") + ": Hup! Alle zurück an den Anfang der Runde und neu planen."],
    ["Minute weiter", "Klappt die Runde, rückt die Büroklammer auf der Minutenleiste eine Minute weiter. Wer am Ziel ist, schreibt die Uhrzeit auf."],
    ["Fertig", "Sind alle da, zählt die Sterne: alle rechtzeitig = 3 Sterne, mehr als die Hälfte = 2, sonst 1. Wie viele Runden habt ihr gebraucht?"]];
  steps.forEach(([t, x], i) => { const b = add(d, `<div class="box"><div class="step"><span class="n">${i + 1}</span><div><b>${t}</b>${x}</div></div></div>`);
    if (i === 2) { const s = svg(78, 20, "0 0 300 76"); road(s, 0, 300, 38, 45, { dash: false }); for (let k = 0; k <= 6; k++) { P.line(s, 40 + k * 30, 58, 40 + k * 30, 64, { sw: .8 }); if (k) txt(s, 25 + k * 30, 74, String(k), { size: 9, cls: "num" }); } veh(s, "auto", 14, 48, 0, PC[0]); [1, 2, 3].forEach(k => P.el("rect", { x: 14 - 26 + k * 30, y: 37.5, width: 52, height: 21, rx: 3, fill: "none", stroke: PC[0], "stroke-width": 1, "stroke-dasharray": "3 2.5" }, s)); fig(b, s); }
    if (i === 3) { const s = svg(78, 20, "0 0 300 76"); road(s, 0, 300, 38, 45, { dash: false }); veh(s, "auto", 125, 48, 0, PC[0]); veh(s, "auto", 178, 30, 180, PC[1]); hup(s, 152, 14); fig(b, s); } });
  add(c, `<div class="g2"><div class="box"><h3>Tempo in Feldern</h3><p>10 km/h sind ein Feld: 6 Häuschen oder 3 cm.${mode === "welt" ? " Eine gerade Kachel hat 5 Felder, eine Kurve 4." : ""} Alle können auch 0 km/h fahren.</p>
      <p><b>Bremsen:</b> Es gilt die langsamste Strasse, auf die die Front in dieser Runde kommt. 3 Felder vor der Gasse also höchstens 30 km/h.${mode === "welt" ? " In Kurven und auf Kreuzungen höchstens 30 km/h." : ""}</p></div>
    <div class="box"><h3>Wer fährt was? Würfeln!</h3><p>Die Fahrzeuge des Levels von 1 an nummerieren. Reihum würfelt jede Person: Die Zahl ist ihr Fahrzeug. Schon vergeben: nochmals würfeln. Mehr als 6 Fahrzeuge: zwei Würfel zusammenzählen. Übrige Fahrzeuge steuert die Spielleitung.</p></div></div>`);
  add(c, `<div class="box y"><h3>Der wichtigste Satz</h3><p>Erklärt euren Plan und hört den anderen zu. Wer wartet, hilft allen. Wenn es hupt, ist niemand schuld: Ihr plant die Runde einfach neu.</p></div>`);
}
export function tempoScheiben(c) {
  const d = add(c, `<div class="g2" style="gap:4mm 6mm"></div>`);
  for (let k = 0; k < 6; k++) { const s = svg(76, 68, "-50 -46 100 90");
    P.el("circle", { r: 40, fill: "#fff", stroke: P.INK, "stroke-width": 1.2 }, s);
    for (let v = 0; v <= 8; v++) { const a = (-210 + v * 30) * Math.PI / 180, x = Math.cos(a), y = Math.sin(a);
      P.line(s, x * 33, y * 33, x * 40, y * 40, { sw: 1 }); txt(s, x * 26, y * 26 + 2.4, String(v * 10), { size: 6.4, cls: "num", bold: 1 }); txt(s, x * 45, y * 45 + 1.6, v + " F", { size: 4.2, cls: "num" }); }
    P.el("circle", { r: 3, fill: PC[k % PC.length], stroke: P.INK, "stroke-width": .6 }, s); txt(s, 0, 16, "km/h", { size: 5, cls: "num" });
    txt(s, 0, 36, "R = rückwärts: Scheibe umdrehen", { size: 3.6, cls: "num" });
    const b = add(d, `<div class="box" style="align-items:center"></div>`); fig(b, s); add(b, `<p class="small">Name / Fahrzeug: ______________________</p>`); }
}
export function bauenAnalog(c, mode) {
  const w = mode === "welt";
  add(c, `<div class="g2">
    <div class="box"><div class="step"><span class="n">1</span><div><b>Geschichte</b>Wer wohnt hier? Wer muss wohin und warum? Ein Schulweg, ein Zug, eine Pizza, ein Unfall …</div></div></div>
    <div class="box"><div class="step"><span class="n">2</span><div><b>${w ? "Kacheln" : "Strassen"}</b>${w ? "Welche Kacheln braucht ihr? Strassen, Kurven, Kreuzungen, Gleis, Bach. Zeichnet die Kacheln und legt sie zusammen." : "Welche Strassenstücke, wie lang? Wo wird es eng: Gasse, Brücke, Einengung? Wo gibt es eine Ausweichstelle?"}</div></div></div>
    <div class="box"><div class="step"><span class="n">3</span><div><b>Orte und Häuser</b>Zuhause, Schulhaus, Bahnhof, Grosi, Pizzeria … Zeichnet sie neben die Strasse oder klebt eure Zeichnungen hin.</div></div></div>
    <div class="box"><div class="step"><span class="n">4</span><div><b>Personen und Zeiten</b>2 bis 4 Personen, jede mit Fahrzeug, Start, Ziel und Uhrzeit. Die Wege müssen sich kreuzen, sonst ist es zu leicht.</div></div></div>
    <div class="box"><div class="step"><span class="n">5</span><div><b>Probe</b>Fahrt einmal alle mit Vollgas. Klappt es ohne Hupen? Dann eine Zeit eine Minute knapper machen. Jetzt braucht es Absprachen.</div></div></div>
    <div class="box"><div class="step"><span class="n">6</span><div><b>Weitergeben</b>Gebt das Level einer anderen Gruppe. Schafft sie es? Was war schwierig?</div></div></div></div>`);
}
export function zeichnungen(c, mode) {
  const b = add(c, `<div class="box"><h2>Eigene Zeichnungen</h2><div class="row"><div class="fill"><p>Häuser, Bäume, Tiere, Menschen: Zeichnet sie auf weisses Papier, schneidet sie aus und legt sie neben die ${mode === "welt" ? "Kacheln" : "Strasse"}. Am besten mit dickem Stift und kräftigen Farben, nicht grösser als eine Handfläche.</p>
    <p><b>Ins Spiel holen:</b> Im Spiel «✎ Bauen» → Pinsel «Zeichnung» → «📷 Zeichnung einscannen». Das Gerät fotografiert die Zeichnung, schneidet das Papier weg und gibt ihr einen dünnen schwarzen Rand. Dann tippt ihr auf die Karte, wo sie hin soll. Im Cockpit steht sie dann aufrecht am Strassenrand.</p>
    <p class="small">Tipp fürs Foto: Zeichnung flach auf den Tisch, von oben, gutes Licht, kein Schatten. Das Papier darf ruhig am Rand sichtbar sein.</p></div><div class="sk" style="flex:none"></div></div></div>`);
  const s = svg(54, 44, "0 0 160 130"); P.el("rect", { x: 6, y: 8, width: 120, height: 100, fill: "#fff", stroke: "#999", "stroke-width": 1, transform: "rotate(-4 66 58)" }, s);
  P.el("path", { d: "M40 70 L66 46 L92 70 V96 H40 Z", fill: "#ffe9a8", stroke: P.INK, "stroke-width": 2.4 }, s); P.el("path", { d: "M36 72 L66 42 L96 72", fill: "none", stroke: P.C.red, "stroke-width": 4 }, s); P.el("rect", { x: 60, y: 78, width: 12, height: 18, fill: P.C.blue, stroke: P.INK, "stroke-width": 1.6 }, s);
  P.el("circle", { cx: 112, cy: 30, r: 10, fill: P.C.yel, stroke: P.INK, "stroke-width": 1.6 }, s); txt(s, 120, 124, "→ einscannen", { size: 12 });
  b.querySelector(".sk").appendChild(s);
}
export { fmt, g };
