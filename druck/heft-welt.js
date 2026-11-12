/* Spielheft «Die Kachelwelt» (Version 2) mit Verkehr, Aufträgen, Bauen und Gruppen. A4 hoch, doppelseitig. */
import { page, add, svg, fig, veh, road, hup, sign, txt, crop, mapBox, P, PC, fmt, esc, numberPages, setDoc } from "./lib.js";
import * as E from "../src/engine/welt.js";
import * as AU from "../src/engine/auftrag.js";
import { LEVELS } from "../src/levels/welt.js";
import { material, wer, runde, tempoScheiben, digitalBox, bauenAnalog, zeichnungen } from "./gemeinsam.js";
import { fahrzeugTabelle, regelBoxen, regelnTakt } from "./heft-strasse.js";

const T = 150;
const STADT_I = LEVELS.length - 1; // «Seebach 20»: die ganze Stadt, Koordinaten wie in tools/stadt.py
const tile = (K, w, x, y, wmm = 40) => crop(K.welt[w === "S" ? STADT_I : w].svg, `${x * T - 3} ${y * T - 3} ${T + 6} ${T + 6}`, wmm);
const PT = p => Array.isArray(p) ? p.join(",") : (p && p.x != null ? p.x + "," + p.y : String(p));
const SIDE = { N: "oben", S: "unten", E: "rechts", W: "links" };

export function heftWelt(K, PROFI) {
  setDoc("Spielheft Die Kachelwelt");
  /* 1 Titel */
  let c = page("Aneinander vorbei", "Die Kachelwelt · Spielheft zum Ausdrucken (doppelseitig, nichts ausschneiden)");
  add(c, `<p class="lead">Jede Person hat einen Plan: wohin, warum und bis wann. Die Wege kreuzen sich, die Strassen sind eng, Busse halten, Züge fahren nach Fahrplan, und graue Autos sind auch noch unterwegs. Niemand gewinnt allein. <b>Ihr sprecht euch ab, damit alle rechtzeitig ankommen.</b></p>`);
  { const s = crop(K.welt[STADT_I].svg, `${2 * T - 3} ${2 * T - 3} ${5 * T + 6} ${3 * T + 6}`, 160); fig(c, s); }
  material(c, "welt"); wer(c);
  add(c, `<p class="small">Für den Anfang reichen die Seiten 1 bis 4, eine Welt, eine Tempo-Scheibe pro Person und die Fahrzeuge. Für Seebach mit vielen Fahrzeugen: Bogen 3 zweimal drucken.</p>`);
  digitalBox(c, "Die Kachelwelt");

  /* 2 Runde */
  c = page("Eine Runde ist eine Minute", "Gleich wie bei «Eine Strasse». Neu: Kurven, Kreuzungen, Züge und graue Fahrzeuge.");
  runde(c, "welt");

  /* 3 Kacheln */
  c = page("Die Kachelwelt", "Jede Kachel ist 15 × 15 cm (30 × 30 Häuschen). Strasse und Gleis liegen immer genau in der Mitte. Die Bilder sind aus dem Spiel, verkleinert.");
  { const d = add(c, `<div class="g4"></div>`);
    [[13, 6, "Gerade", "5 Felder, je 6 Häuschen"], [5, 1, "Kurve", "4 Felder entlang der Mitte"], [2, 6, "Einmündung", "Nebenstrasse: kein Vortritt"], [5, 3, "Kreuzung", "keine Tafel: Rechtsvortritt"],
     [4, 1, "Übergang", "breit zu schmal, 4 Häuschen schräg"], [5, 2, "Ausweichstelle", "6 tief, 4 schräg"], [2, 8, "Brücke", "über den Fluss, einspurig"], [5, 6, "Einmündung mit Stopp", "ganz anhalten, dann schauen"],
     [9, 7, "Gleis", "5 Felder, Spur 16,5 mm"], [9, 3, "Bahnübergang", "Schranken (Seite 6)"], [9, 5, "Bahnhof", "Perron und Namensschild"], [1, 1, "Kiesweg im Tunnel", "nur ein Auto, 20 km/h"],
     [3, 4, "Sackgasse", "Wendeplatz zum Kehren"], [8, 4, "Parkplatz", "wer hier ankommt, parkiert"], [8, 6, "Busspur", "nur Bus, Tram, Blaulicht"], [6, 10, "Veloweg", "grüne Spur nur für Velos"]]
      .forEach(([x, y, t, s]) => { const b = add(d, `<div class="box" style="padding:1.6mm;gap:.8mm;align-items:center"></div>`); b.appendChild(tile(K, STADT_I, x, y, 22)); add(b, `<b class="hand" style="font-size:12pt">${t}</b>`); add(b, `<span class="small" style="text-align:center">${s}</span>`); }); }
  { const t = add(c, `<div class="box"><h3>Strassenbreiten</h3><div class="chips"></div></div>`).querySelector(".chips");
    ["hauptstrasse", "dorfstrasse", "quartierstrasse", "gasse", "brücke", "kiesweg"].forEach(k => { const st = E.STREETS[k]; t.insertAdjacentHTML("beforeend", `<span class="chip"><b>${st.n}</b> ${st.w / 5} H · ${st.v} km/h</span>`); }); }
  add(c, `<div class="g2"><div class="box"><div class="step"><span class="n">1</span><div><b>Quadrat</b>15 × 15 cm. Strasse mit dem Lineal: halb links, halb rechts der Mitte (Breiten oben).</div></div><div class="step"><span class="n">2</span><div><b>Kurven</b>mit dem Zirkel: Spitze in die Kachelecke, Radius 75 mm minus und plus die halbe Strassenbreite.</div></div></div>
    <div class="box"><div class="step"><span class="n">3</span><div><b>Gleis</b>Schienen 16,5 mm auseinander, Schwellen 6 Häuschen lang. Bahnübergang: Schranken 8 Häuschen neben der Gleismitte.</div></div><div class="step"><span class="n">4</span><div><b>Zusammenlegen</b>Verschiedene Strassen einfach aneinanderlegen: Der Übergang ist die Kachelkante. Wer auf die schmalere Kachel fährt, muss vorher schon in seiner Spur sein. Leere Kacheln: Häuser, Wiese, Wald, Bach.</div></div></div></div>`);

  /* 4 Vortritt und Engstellen */
  c = page("Wer darf zuerst?", "An Kreuzungen und Engstellen sprecht ihr euch ab. Die Regeln helfen dabei.");
  { const d = add(c, `<div class="g2"></div>`);
    [["Rechtsvortritt", "Keine Tafel: Wer von rechts kommt, fährt zuerst.", "S", 4, 4], ["Stopp", "Ganz anhalten und die anderen zuerst lassen. Wer beim Stopp steht, wartet eine Runde mit 0 km/h, dann fährt er, wenn frei ist.", "S", 4, 6],
     ["Kein Vortritt", "Dreieck mit roter Spitze nach unten: die anderen zuerst lassen. Ist frei, muss man nicht ganz anhalten.", "S", 1, 6], ["Kreuzung mit «?»", "Keine Regel. Ihr entscheidet gemeinsam, wer zuerst fährt. Erklärt euren Plan und hört den anderen zu.", 2, 1, 2]]
      .forEach(([t, x, w, a, b]) => { const bx = add(d, `<div class="box"><div class="row"></div></div>`), r = bx.querySelector(".row"); { const t = tile(K, w, a, b, 34); t.style.flex = "0 0 auto"; r.appendChild(t); } r.insertAdjacentHTML("beforeend", `<div><h3>${t}</h3><p>${x}</p></div>`); }); }
  add(c, `<div class="box"><h3>Links abbiegen</h3><p>Wer links abbiegt, lässt den Gegenverkehr zuerst, auch wenn er sonst Vortritt hätte. Die Kreuzungsmitte hat vier Viertel: rechts abbiegen braucht 1, geradeaus 2, links 3. Wer verschiedene Viertel braucht, darf gleichzeitig hinein. Kreuzt eine schmale Strasse eine breite, hat die breite Vortritt.</p></div>`);
  add(c, `<h2>Engstellen</h2>`);
  { const d = add(c, `<div class="g2"></div>`);
    [["Gasse und Brücke", "Nur 8 Häuschen breit. Auto und Velo kommen knapp aneinander vorbei, zwei Autos nicht. Wer wartet vor der Engstelle?", "S", 1, 8], ["Ausweichstelle", "Eine Bucht von 6 Häuschen auf einer Seite. Wer auf dieser Seite fährt, kann dort warten und die anderen vorbeilassen.", "S", 6, 2],
     ["Quartierstrasse", "Zwei Autos kommen aneinander vorbei, Auto und Bus oder Lastwagen nicht.", "S", 4, 9], ["Kiesweg", "Nur 6 Häuschen breit und 20 km/h. Ein Auto hat Platz. Velo und Töff kreuzen sich gerade noch.", "S", 3, 1]]
      .forEach(([t, x, w, a, b]) => { const bx = add(d, `<div class="box"><div class="row"></div></div>`), r = bx.querySelector(".row"); { const t = tile(K, w, a, b, 30); t.style.flex = "0 0 auto"; r.appendChild(t); } r.insertAdjacentHTML("beforeend", `<div><h3>${t}</h3><p>${x}</p></div>`); }); }

  /* 5 Regeln */
  c = page("Überholen, Busspur und Hindernisse", "Gleich wie bei «Eine Strasse». Lest nur, was in eurer Welt vorkommt.");
  regelBoxen(c, ["Überholen", "Rückwärts fahren", "Am Ziel stehen bleiben", "Busspur", "Blaulicht", "Pizzakurier", "Verkehrsinsel", "Unfall, Brand, Baustelle"], true);

  /* 6 Verkehr, Zug, Busse */
  c = page("Verkehr, Züge und Busse", "Graue Fahrzeuge, Züge und Busse fahren nach Fahrplan. Wer im Weg steht, hupt.");
  add(c, `<div class="box y"><h2>Graue Fahrzeuge (Verkehr)</h2><div class="row"><div class="fill">
    <p>In vielen Welten sind auch graue Autos, Velos oder Lastwagen unterwegs. Niemand steuert sie, die Spielleitung bewegt sie nach diesen Regeln:</p>
    <p><span class="n">1</span> Sie kommen zur angegebenen Zeit am Kartenrand herein, zum Beispiel «Auto von 4,2 nach 0,2 um 7:31, alle 3 Minuten bis 7:40».</p>
    <p><span class="n">2</span> Sie fahren so schnell, wie es die Strasse erlaubt, halten sich an Vortritt und Stopp und fahren nie in jemanden hinein: Lieber warten sie.</p>
    <p><span class="n">3</span> Die Spielleitung bewegt sie zuletzt, wenn alle anderen ihr Tempo gesagt haben. Am anderen Kartenrand fahren sie hinaus.</p>
    <p class="small">Im Spiel stehen die nächsten grauen Fahrzeuge mit Uhrzeit am Kartenrand. Ohne Verkehr ist es leichter: Startseite → «Verkehr» ausschalten, oder hier einfach weglassen.</p></div></div></div>`);
  add(c, `<div class="g2"><div class="box"><h3>Der Zug</h3>
    <p><span class="n">1</span> Der Zug fährt 60 km/h: jede Runde 6 Felder. Beim Zählen rückt er bei 1 bis 6 je ein Feld vor.</p>
    <p><span class="n">2</span> Er wartet auf niemanden. Die Spielleitung bewegt ihn genau nach Fahrplan.</p>
    <p><span class="n">3</span> Hat er einen Bahnhof, steht er eine Minute vor der Abfahrt mit der Spitze am Ende der Bahnhofkachel, wartet eine Runde und fährt zur Abfahrtszeit weiter.</p>
    <p><span class="n">4</span> Rechnet rückwärts: Jede Minute früher war die Spitze 6 Felder weiter hinten.</p></div>
    <div class="box"><h3>Die Schranke</h3><p>Die Schranke geht zu, sobald die Zugspitze 4 Felder vor der Übergangskachel ist. Sie bleibt zu, bis das Zugende die Übergangskachel verlassen hat. Der Zug ist 29 cm lang, fast 10 Felder.</p>
    <p>Ist die Schranke zu, darf niemand in den Gleisbereich (12 Häuschen in der Mitte). Wer dort steht, wenn sie zugeht: Hup! Die Spielleitung ruft «Schranke zu!» und legt ein Stäbchen quer über die Strasse.</p></div></div>`);
  add(c, `<div class="g2"><div class="box"><h3>Haltestelle</h3><p>Gelbe Tafel mit der Liniennummer. Der Bus hält dort eine ganze Runde mit 0 km/h, die Front im 3. oder 4. Feld der Kachel.</p></div>
    <div class="box"><h3>Linie und Rundkurs</h3><p>Eine Linie fährt ihre Haltestellen der Reihe nach ab. Ein Rundkurs endet dort, wo er begonnen hat.</p></div></div>`);
  add(c, `<div class="box"><h3>Um die Kurve</h3><p>In Kurven und auf Kreuzungen höchstens 30 km/h. Auto, Velo und Töff bleiben in ihrer Spur. Bus, Lastwagen und Feuerwehr holen aus und brauchen Platz auf der Gegenspur: Wer entgegenkommt, wartet vor der Kurve. Gelenkbus, Tram und Zug knicken: Jeder Teil folgt der Strasse. Der Bus passt geradeaus durch die Gasse, aber nicht um ihre Kurve.</p></div>`);
  regelBoxen(c, ["Tunnel und Sichtwand", "Tram"], true);
  c = page("Hindernisse im Takt", "Fussgänger auf dem Zebrastreifen, Felsbrocken am Berg und das Schiff unter der Klappbrücke kommen immer wieder. Jede Runde gehen sie einen Schritt (eine Kachel beim Schiff) weiter.");
  regelnTakt(c);
  add(c, `<div class="box y"><p><b>Vorwarnung:</b> Die Spielleitung sagt 3 Runden vorher an, wann es losgeht. In der Kachelwelt fährt das Schiff jede Runde eine Kachel weit. Die Klappbrücke ist offen, wenn das Schiff auf der Kachel davor, darunter oder danach ist. Figuren zum Ausschneiden: Bogen 3.</p></div>`);

  /* 7 Fahrzeuge */
  c = page("Fahrzeuge", "Von oben gesehen, Front nach rechts. Zum Ausschneiden: Bogen 3 (flach) oder Bogen 4 (zum Falten).");
  fahrzeugTabelle(c, ["velo", "töff", "pizza", "auto", "neunplätzer", "kleinbus", "polizei", "ambulanz", "feuerwehr", "bus", "lastwagen", "gelenkbus", "tram", "zug"]);

  /* 8 Zufallswelt */
  c = page("Zufallswelt würfeln", "Mit einem Würfel entsteht jedes Mal eine neue Welt. Würfelt Schritt für Schritt und zeichnet gleich mit. Im Spiel: «⚄ Zufallswelt».");
  zufall(c);

  /* Welten */
  stadtSeite(K);

  /* Aufträge */
  auftraege(K);

  /* Bauen */
  c = page("Eigene Welt bauen", "Erfindet eine eigene Welt, mit eigenen Kacheln, Personen und Zeichnungen.");
  bauenAnalog(c, "welt"); zeichnungen(c, "welt");
  c = page("Gemeinsam bauen", "Die ganze Gruppe baut zusammen, oder jede Gruppe baut einen Teil der Welt.");
  gruppenWelt(c);
  c = page("Welt-Bogen", "Ausfüllen, Kacheln zeichnen, spielen. Jedes Feld unten ist eine Kachel.");
  weltBogen(c);
  c = page("Tempo-Scheiben", "Nicht ausschneiden: eine Büroklammer an den Rand stecken und auf das Tempo drehen. Jede Person nimmt eine Scheibe.");
  tempoScheiben(c);
  numberPages();
}

function koords(s, W) { const gg = P.el("g", {}, s);
  for (let y = 0; y < W.rows; y++) for (let x = 0; x < W.cols; x++) txt(gg, x * T + 4, y * T + 12, `${x},${y}`, { size: 10, anchor: "start", cls: "num", fill: "#8a8a8a", halo: 2.6 }); }
/* Statt Level-Beschreibungen: die ganze Stadt Seebach auf einer Seite. Die 20 Levels spielt ihr im Spiel, jedes zeigt einen grösseren Ausschnitt. */
function stadtSeite(K) {
  const W = E.parseWorld(LEVELS[STADT_I]);
  const c = page("Die Stadt Seebach", `${W.cols} × ${W.rows} Kacheln. Im Spiel wächst die Stadt von Level zu Level, bis ihr alles kennt.`);
  mapBox(c, K.welt[STADT_I].svg, 170);
  add(c, `<div class="g2"><div class="box"><h3>Analog spielen</h3><p>Zeichnet die Kacheln, die ihr braucht, mit dem <b>Kachel-Sortiment</b> (Druckvorlage 5): Es zeigt alle möglichen Kacheln zum Ausschneiden. Legt einen Ausschnitt der Stadt aus und erfindet selbst, wer wohin will. Oder würfelt eine Welt (Seite «Zufallswelt würfeln»).</p></div>
    <div class="box y"><h3>Orte in Seebach</h3><p class="small">${Object.values(W.places).filter(p => p.kind === "ort").map(p => esc(p.name)).join(" · ")}</p></div></div>`);
}
function weltSeite(K, W, i, text, profi) {
  const big = W.cols * W.rows > 50;
  let c = page(`Welt ${i + 1} · ${W.name}`, esc(W.story || ""));
  const s = mapBox(c, K.welt[i].svg, big ? 215 : 150); koords(s, W);
  if (big) c = page(`Welt ${i + 1} · ${W.name}`, "Wer will was, Fahrplan und Kacheln.");
  const rows = W.vehicles.map(v => `<tr><td><span class="dot" style="background:${PC[v.pi % PC.length]}"></span><b>${esc(v.person)}</b> · ${esc(v.label)}</td><td>${esc(v.from)} → ${esc(v.to)}${v.stops && v.stops.length ? `<br><span class="small">${v.key === "pizza" ? "Lieferung" : "Halte"}: ${v.stops.map(q => esc(q.name || q)).join(", ")}</span>` : ""}</td><td>${v.deadline != null ? "bis " + fmt(v.deadline) : "–"}</td><td class="small">${esc(v.intent || "")}</td></tr>`).join("");
  add(c, `<table><thead><tr><th>Wer</th><th>will wohin</th><th>bis</th><th>Plan</th></tr></thead><tbody>${rows}</tbody></table>`);
  const fp = [];
  (W.trainsRaw || []).forEach(z => fp.push(`<b>Zug ${esc(z.name)}</b> ab ${fmt(z.dep)}, fährt von ${PT(z.a)} nach ${PT(z.b)}`));
  (W.trafficRaw || []).forEach(v => fp.push(`<b>grau: ${E.VT[v.key].n}</b> von ${PT(v.pts[0])} nach ${PT(v.pts[v.pts.length - 1])} um ${fmt(v.from)}${v.every ? `, alle ${v.every} Min. bis ${fmt(v.until)}` : ""}`));
  (W.blocks || []).forEach(b => fp.push(`<b>${b.art === "unfall" ? "Unfall" : b.art === "brand" ? "Brand" : "Baustelle"}</b> auf ${b.x},${b.y} ${SIDE[b.side] ? "Spur " + SIDE[b.side] : "ganze Strasse"} ab ${fmt(b.from)} ${b.to == null ? "bis " + (E.VT[b.need] ? E.VT[b.need].n : "Blaulicht") + " da war" : "bis " + fmt(b.to)}`));
  if (fp.length) add(c, `<div class="box"><h3>Fahrplan und Sperrungen</h3><p>${fp.join(" · ")}</p></div>`);
  const tiles = text.split("\n").filter(l => /^kachel:/.test(l)).map(l => l.replace(/^kachel:\s*(\d+)\s+(\d+)\s+/, "$1,$2 ")).map(esc);
  add(c, `<p class="small"><b>Kacheln legen</b> (Spalte,Reihe von oben links): ${tiles.join(" · ")}</p>`);
  add(c, `<p class="tip"><b>Tipp:</b> ${esc(W.hint || "")}${profi ? ` <b>Profi-Ziel:</b> alle sind nach ${profi} Runden da, um ${fmt(W.start + profi)}.` : ""}</p>`);
}

function zufall(c) {
  const T2 = (n, rows) => `<div class="box"><div class="step"><span class="n">${n[0]}</span><div><b>${n[1]}</b><table style="font-size:8.4pt">${rows.map(r => `<tr><td style="width:12mm"><b>${r[0]}</b></td><td>${r[1]}</td></tr>`).join("")}</table></div></div></div>`;
  add(c, `<div class="g2" style="gap:2mm 3mm">
    ${T2([1, "Grösse der Karte"], [["1–2", "4 × 3 Kacheln"], ["3–4", "5 × 4 Kacheln"], ["5–6", "6 × 4 Kacheln"]])}
    ${T2([2, "Strassenart"], [["1–3", "Dorfstrasse (13 H, 50 km/h)"], ["4–5", "Quartierstrasse (10 H, 30 km/h)"], ["6", "Kiesweg (6 H, 20 km/h)"]])}
    ${T2([3, "Strassen"], [["1–3", "eine quer, eine längs"], ["4–5", "zwei quer, eine längs"], ["6", "eine quer, zwei längs"], ["", "Für jede Strasse würfeln: welche Reihe oder Spalte. Dazwischen mindestens eine Kachel Platz."]])}
    ${T2([4, "Jede Kreuzung"], [["1–2", "Rechtsvortritt"], ["3", "Stopp für oben und unten"], ["4", "Hauptstrasse links–rechts"], ["5", "absprechen (?)"], ["6", "Rechtsvortritt"]])}
    ${T2([5, "Engstelle"], [["1", "keine"], ["2", "Verkehrsinsel"], ["3", "Einengung"], ["4", "Gasse mit Ausweichstelle"], ["5", "Gasse ohne Ausweichstelle"], ["6", "Brücke über einen Bach"]])}
    ${T2([6, "Bahn"], [["1–3", "keine Bahn"], ["4–6", "Gleis durch eine Spalte ohne Strasse. Wo es eine Strasse kreuzt: Bahnübergang. Bahnhof neben einer Strasse, Abfahrt: Start + Würfel + 3 Min."]])}
    ${T2([7, "Bus, Unfall, Verkehr"], [["1–4", "kein Bus"], ["5–6", "Linie 7 mit zwei Haltestellen"], ["", "Unfall bei 6 nochmals würfeln: Spur gesperrt ab Minute 1–3 für 3 Min."], ["", "Verkehr: Würfel = so viele graue Autos, je alle 3 Min. von einem Rand."]])}
    ${T2([8, "Orte (zweimal würfeln)"], [["1", "Zuhause · Baustelle"], ["2", "Grosi · Kiesgrube"], ["3", "Bahnhof · Spital"], ["4", "Lädeli · Post"], ["5", "Schulhaus · Bäckerei"], ["6", "Sportplatz · Park"], ["", "2. Wurf: 1–3 links, 4–6 rechts"]])}
    ${T2([9, "Personen und Fahrzeuge"], [["1–4", "zwei Personen"], ["5–6", "drei Personen"], ["Name", "1 Mira 2 Jonas 3 Lea 4 Nico 5 Sara 6 Tim"], ["Fahrz.", "1–3 Auto · 4 Velo · 5 Lastwagen · 6 Töff"]])}
    ${T2([10, "Wunschzeit"], [["", "Felder des Weges zählen (gerade Kachel 5, Kurve 4), durch das Tempo in Feldern teilen, aufrunden. Dazu Startzeit und Puffer:"], ["1–2", "+1 Minute (knapp)"], ["3–4", "+2 Minuten"], ["5–6", "+3 Minuten (gemütlich)"]])}</div>`);
  add(c, `<div class="box y"><p><b>Probe:</b> Kreuzen sich die Wege irgendwo (Kreuzung, Engstelle, Bahnübergang)? Sonst einen Weg neu würfeln. Fahrt in Gedanken alle mit Vollgas: Klappt es ohne Hupen? Dann eine Wunschzeit eine Minute knapper machen.</p></div>`);
}

function auftraege(K) {
  const W = E.parseWorld(AU.AUFTRAG_TEXT);
  let c = page("Aufträge", "Ein Spiel für eine Person (oder ein Team): Taxi, Pizza und Pakete in Seebach, bis Feierabend um 9:00.");
  add(c, `<p class="lead">Ihr seid die Zentrale. Drei Fahrzeuge warten auf Aufträge: der <b>Pizza-Töff</b> bei der Pizzeria, das <b>Taxi</b> am Bahnhof und der <b>Lastwagen</b> bei der Post. Über den Morgen kommen 12 Aufträge herein. Wer schafft am meisten rechtzeitig?</p>`);
  mapBox(c, K.auftrag.svg, 118);
  add(c, `<div class="g3">
    <div class="box"><div class="step"><span class="n">1</span><div><b>Auftrag nehmen</b>Ist ein Fahrzeug frei, legt ihr eine passende Auftragskarte daneben (Bogen 3): Pizza nur für den Töff, Fahrgäste nur fürs Taxi, Pakete nur für den Lastwagen.</div></div></div>
    <div class="box"><div class="step"><span class="n">2</span><div><b>Abholen, bringen</b>Zuerst zum Abholort, dort eine Runde mit 0 km/h stehen (einladen). Dann zum Ziel, wieder eine Runde stehen. Ein stehendes Fahrzeug darf dafür wenden.</div></div></div>
    <div class="box"><div class="step"><span class="n">3</span><div><b>Sterne</b>Wer vor der Zeit auf der Karte ankommt, bekommt einen Stern. Zu spät: Auftrag trotzdem fertig machen, aber ohne Stern. Feierabend um 9:00.</div></div></div></div>`);
  add(c, `<p class="small">Gleiche Regeln wie in den Welten: Tempo-Scheibe für jedes Fahrzeug, graue Fahrzeuge und der Zug fahren nach Fahrplan (nächste Seite), Unfall 7:37–7:44, Kinder auf dem Zebrastreifen ab 7:33, Schiff ab 7:41. Mit mehreren Kindern: jedes Kind ein Fahrzeug, die Zentrale verteilt die Aufträge.</p>`);
  c = page("Aufträge · Liste und Fahrplan", "Die Spielleitung liest jeden Auftrag ab seiner Uhrzeit vor. Die ersten drei haben die Fahrzeuge schon beim Start.");
  const rows = AU.JOBS.map((j, k) => `<tr><td>${k + 1}</td><td>${j[1]}</td><td>${AU.TYP[j[0]].n}</td><td>${esc(j[2])} → ${esc(j[3])}</td><td>bis ${j[4]}</td><td class="small">${esc(j[5])}</td></tr>`).join("");
  add(c, `<table><thead><tr><th>Nr</th><th>ab</th><th>Was</th><th>von → nach</th><th>Zeit</th><th>Geschichte</th></tr></thead><tbody>${rows}</tbody></table>`);
  const fp = [];
  (W.trainsRaw || []).forEach(z => fp.push(`<b>Zug ${esc(z.name)}</b> ab ${fmt(z.dep)} von ${PT(z.a)} nach ${PT(z.b)}`));
  (W.trafficRaw || []).forEach(v => fp.push(`<b>grau: ${E.VT[v.key].n}</b> ${v.raw.split("|")[1].trim().replace(/(\d) (\d)/g, "$1,$2")} um ${fmt(v.from)}${v.every ? `, alle ${v.every} Min. bis ${fmt(v.until)}` : ""}`));
  (W.blocks || []).forEach(b => fp.push(`<b>${b.art === "unfall" ? "Unfall" : "Baustelle"}</b> auf ${b.x},${b.y} ab ${fmt(b.from)}${b.to != null ? " bis " + fmt(b.to) : ""}`));
  add(c, `<div class="box"><h3>Fahrplan und Sperrungen</h3><p>${fp.join(" · ")}</p></div>`);
  add(c, `<div class="box y"><h3>Wie viele Sterne?</h3><p>12 Sterne sind fast nicht zu schaffen. Ein schlauer Plan schafft etwa 10. Tipp: Nicht jeden Auftrag sofort nehmen. Welcher Auftrag liegt auf dem Weg? Wer ist gerade frei?</p></div>`);
}

function gruppenWelt(c) {
  add(c, `<div class="g2"><div class="box"><h3>Alle zusammen</h3><p>Die ganze Gruppe baut an einer Welt. Jede Person zeichnet Kacheln, ihr legt sie gemeinsam. Wer eine Kachel legt, sagt laut, was sie ist.</p></div>
    <div class="box"><h3>In Teilen</h3><p>Die Welt wird geteilt: 2 Teile (links, rechts), 3 Streifen oder 4 Viertel. Jede Gruppe baut nur ihre Kacheln. Am Schluss legt ihr alles zusammen.</p></div></div>`);
  { const s = svg(182, 66, "0 0 820 300");
    [[2, "2 Teile"], [3, "3 Teile"], [4, "4 Teile"]].forEach(([n, t], k) => { const x0 = 10 + k * 275, w = 250, h = 200, y0 = 50;
      txt(s, x0 + w / 2, 32, t, { size: 22 });
      for (let p = 0; p < n; p++) { let r; if (n === 4) r = [[0, 0], [1, 0], [0, 1], [1, 1]][p].map((v, q) => q ? y0 + v * h / 2 : x0 + v * w / 2).concat([w / 2, h / 2]); else r = [x0 + p * w / n, y0, w / n, h];
        P.el("rect", { x: r[0] + 2, y: r[1] + 2, width: r[2] - 4, height: r[3] - 4, fill: "#fff", stroke: PC[p], "stroke-width": 3, "stroke-dasharray": "9 6" }, s); txt(s, r[0] + 18, r[1] + 26, "ABCD"[p], { size: 20, fill: PC[p] }); }
      for (let q = 1; q < 5; q++) P.line(s, x0, y0 + q * 40, x0 + w, y0 + q * 40, { sw: .6, stroke: "#ccc" });
      for (let q = 1; q < 6; q++) P.line(s, x0 + q * 50, y0, x0 + q * 50, y0 + h, { sw: .6, stroke: "#ccc" });
      P.el("rect", { x: x0, y: y0 + 112, width: w, height: 16, fill: P.ROAD, stroke: P.INK, "stroke-width": 1 }, s); });
    fig(c, s); }
  add(c, `<div class="g3">
    <div class="box"><div class="step"><span class="n">1</span><div><b>Plan der Welt</b>Wie viele Kacheln? Zeichnet ein Raster auf (Welt-Bogen) und markiert die Teile mit Farbe. Legt fest, wo Strassen von einem Teil in den nächsten führen: Dort muss es auf beiden Seiten eine Strasse geben, gleiche Strassenart.</div></div></div>
    <div class="box"><div class="step"><span class="n">2</span><div><b>Jede Gruppe baut</b>Kacheln, Orte, Haltestellen und Zeichnungen nur im eigenen Teil. An den Grenzen kurz mit der Nachbargruppe sprechen: «Bei uns kommt hier die Dorfstrasse an.»</div></div></div>
    <div class="box"><div class="step"><span class="n">3</span><div><b>Zusammenlegen</b>Alle Kacheln aufs Spielfeld. Die Spielleitung setzt Personen, Ziele, Zeiten und vielleicht Zug und Verkehr. Probefahrt, dann spielen.</div></div></div></div>`);
  add(c, `<div class="box y"><h3>Im Spiel genau gleich</h3><p>Über «Spiel starten»: Mehrspiel → <b>Kachelwelt bauen</b>. Die anderen scannen den QR-Code und geben ihren Gruppennamen ein. Bei «Aufteilung» wählt die Spielleitung «alle zusammen» oder 2, 3, 4 Teile. Jedes Gerät malt nur in seinem farbig umrandeten Teil, alle sehen sofort die Kacheln der anderen. Eingescannte Zeichnungen erscheinen bei allen.</p></div>`);
}
function weltBogen(c) {
  const line = (t, n = 1) => `<div style="display:flex;gap:2mm;align-items:flex-end"><b style="white-space:nowrap">${t}</b><div style="flex:1;border-bottom:.3mm solid #888;height:${6 * n}mm"></div></div>`;
  add(c, `<div class="box" style="gap:3mm">${line("Name der Welt:")}${line("Geschichte:", 2)}${line("Startzeit:")}</div>`);
  const s = svg(182, 152, "0 0 600 500"); for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) { P.el("rect", { x: x * 100 + 1, y: y * 100 + 1, width: 98, height: 98, fill: "#fff", stroke: "#999", "stroke-width": 1 }, s); txt(s, x * 100 + 6, y * 100 + 14, `${x},${y}`, { size: 10, anchor: "start", cls: "num", fill: "#999" }); }
  fig(c, s);
  add(c, `<div class="box"><h3>Personen und Fahrzeuge</h3><table><thead><tr><th>Name</th><th>Fahrzeug</th><th>von → nach</th><th>bis</th><th>Warum?</th></tr></thead><tbody>${[1, 2, 3, 4].map(() => `<tr style="height:9mm"><td></td><td></td><td></td><td></td><td></td></tr>`).join("")}</tbody></table></div>`);
}
