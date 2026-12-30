# Atlas (Versuch, 26.12.2026)

Echte Linien statt Kacheln speichern, Kacheln und Waben erst auf dem Gerät bilden. Eigenständige Testseite, nicht mit dem Spiel verbunden.

1. `holen.py` lädt eine Region (Overture Maps / OpenStreetMap, ODbL, © OpenStreetMap-Mitwirkende).
2. `linien.py` verpackt sie (`thun-spiez.bin`: Länge 7.55–7.72, Breite 46.66–46.79) und legt dicht parallele Linien zusammen. Gleise werden zu Bändern mit 1 bis 4 Gleisen (`buendeln`), die Zahl steht als Abschnitt bei der Linie.
3. `kern.js` baut daraus Blätter von 64 × 64 Kacheln oder Waben. Jede Strasse bestimmt ihren Kachelweg allein, darum passen die Blattränder.
4. `seite.html`, `seite.js`: Zeichnen, Fahren, Übersicht. `fahrzeuge.mjs` holt die Fahrzeugbilder aus `src/draw/pen.js`.
5. `drei.js`: 3D und Cockpit mit der Zeichenwelt des Spiels (`src/welt3d/lade.js`, `ansicht.js`, unverändert). Boden pro Blatt, alles andere in Stücken von 8 × 8 Kacheln rund um das Fahrzeug. Brücken steigen über mehrere Kacheln an (`hoehe`, `seite`), im Tunnel wird nur die Röhre gezeigt. Der Teil liegt gepackt in der Seite und wird erst beim ersten Umschalten ausgepackt.
6. Bauen: `node tools/atlas/baue.mjs tools/atlas/thun-spiez.bin <Ziel.html>`

Übergänge: Jede Strasse und jedes Gleis wechselt genau in der Seitenmitte zur nächsten Kachel oder Wabe. Nur die Richtung dort ist gerade, halb schräg oder schräg (`weg` → `Q`). `schraeg` ordnet die Schritte so, dass Schrägen entstehen; `zuege` macht daraus die Kurven einer Kachel samt Abbiegeecken. Zeichnung, 3D und Fahrzeuge benutzen dieselben Kurven.

Dinge und Regeln (30.12.2026):

- `dinge.py` holt Fussgängerstreifen, Ampeln, Tafeln, Haltestellen, Laternen, Bänke, Brunnen und Bäume aus OpenStreetMap (`thun-spiez-dinge.json.gz`). `seite.js` hängt sie beim Laden eines Blatts an die richtige Kachel (`setzDing`).
- `verkehr.js`: eine Auswertung pro Zeitschritt für alle Fahrzeuge (`grenze`: wie weit darf es fahren und warum nicht weiter). Rechtsvortritt, Kein Vortritt, Stopp, Ampel, Fussgängerstreifen, Schranke, Engstelle, Ausweichen. Am Schluss zählt die echte Form der anderen («Kein Platz»).
- «In Runden»: dieselbe Rechnung, sie hält nach jeder Runde an. 1 Runde = 1 Minute = 1 Feld (30 Einheiten) pro 10 km/h.
- Züge fahren Thun–Spiez auf den Gleisbändern, links (`bahn`, `zugWagen`). Grauer Verkehr, Leute und Züge sind Hintergrund und fahren selbst.
- 3D: `dinge` (feste Teile pro Stück), `graue`, `personen`, `zuege`, `regelbild` (Ampellichter, Schranken), `schaerfe` (Ausgangsschärfe, das Bild regelt bei Bedarf selbst zurück).

`bench.js`: Benchmark mit acht Stufen (alle mit Regeln) und Rechenaufgaben, Ergebnis als Textdatei (unten JSON). Zum Prüfen vor dem Laden setzen: `window.__benchTest = { sek: 4, nur: [5, 8] }`, ohne Startseite `window.__still = 1`.

Noch nicht dabei: Aufträge und Fristen, Mehrspieler, Gelände mit echten Höhen. Bei sehr dichtem Verkehr berühren sich graue Fahrzeuge selten kurz. Nahe parallele Strassen können sich auf den Kacheln noch berühren.
