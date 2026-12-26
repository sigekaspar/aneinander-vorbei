# Atlas (Versuch, 26.12.2026)

Echte Linien statt Kacheln speichern, Kacheln und Waben erst auf dem Gerät bilden. Eigenständige Testseite, nicht mit dem Spiel verbunden.

1. `holen.py` lädt eine Region (Overture Maps / OpenStreetMap, ODbL, © OpenStreetMap-Mitwirkende).
2. `linien.py` verpackt sie (`thun-spiez.bin`: Länge 7.55–7.72, Breite 46.66–46.79) und legt dicht parallele Linien zusammen.
3. `kern.js` baut daraus Blätter von 64 × 64 Kacheln oder Waben. Jede Strasse bestimmt ihren Kachelweg allein, darum passen die Blattränder.
4. `seite.html`, `seite.js`: Zeichnen, Fahren, Übersicht. `fahrzeuge.mjs` holt die Fahrzeugbilder aus `src/draw/pen.js`.
5. Bauen: `node tools/atlas/baue.mjs tools/atlas/thun-spiez.bin <Ziel.html>`

Noch nicht dabei: Zusammenstösse, Runden, Züge, Ampeln, Vortritt, 3D. Nahe parallele Strassen können sich auf den Kacheln noch berühren.
