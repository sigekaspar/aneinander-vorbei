# Aneinander vorbei – neue Engine (Schritte 1 und 2 von 5)

## Spielen
- **Nur Einzelspiel:** `Aneinander vorbei.html` doppelklicken. Läuft offline in jedem Browser, ohne Installation.
- **Einzel- und Mehrspiel:** «Spiel starten» doppelklicken (braucht Node.js). Die Startseite bietet beides an: *Einzelspiel* auf diesem Gerät oder *Mehrspiel* als Spielleitung mit QR-Code für die anderen Geräte.

- **Eine Strasse**: 8 Levels aus Version 1.
- **Die Kachelwelt**: 9 Welten aus Version 2, mit Verkehr aus Version 4 (Knopf «Verkehr: an/aus»).
- **Aufträge** (allein): mit Töff (Pizzas), Taxi (Fahrgäste) und Lastwagen (Pakete) durch die grosse Stadt. 12 Aufträge von 7:30 bis 8:45, mit Verkehr und Zügen.
- Draufsicht im Filzstift-Stil D, analoge Uhr oben rechts.

## Auf Android starten
Android kann `server.js` mit der kostenlosen App **Termux** starten. Dann ist das Handy oder Tablet die Spielleitung, auch ohne WLAN: einfach den Hotspot einschalten, die anderen verbinden sich damit.
1. **Termux** installieren, am besten von F-Droid (f-droid.org) oder GitHub. Die Version im Play Store ist veraltet. Für eine Abkürzung auf dem Startbildschirm zusätzlich **Termux:Widget** installieren.
2. Den ganzen Ordner «Aneinander vorbei_Engine» auf das Gerät kopieren, zum Beispiel nach `Download/Aneinander vorbei` (per Kabel, OneDrive-App oder USB-Stick).
3. Termux öffnen und einmalig eingeben: `termux-setup-storage` (Zugriff auf Dateien erlauben).
4. Starten: `bash "/sdcard/Download/Aneinander vorbei/spiel-starten-android.sh"`
   Beim ersten Mal wird Node.js installiert. Das braucht einmal Internet und dauert etwa 1 Minute.
5. Der Browser öffnet sich mit der Startseite. Die anderen scannen den QR-Code. Zum Beenden in Termux «Ctrl» + «C» oder Termux schliessen.

Ab dem zweiten Mal: Termux-Widget auf den Startbildschirm ziehen und «Aneinander vorbei» antippen. Das Startskript legt diese Abkürzung selbst an.
Nur Einzelspiel ohne Termux: Die Datei `Aneinander vorbei.html` im Browser öffnen. Manche Android-Browser öffnen lokale Dateien nicht, dann geht der Weg über Termux.
Eine richtige Android-App ohne Termux folgt bei der Verpackung/Veröffentlichung.

## Analog spielen (Druckvorlagen)
Im Ordner `Druckvorlagen` neben dem Spiel liegen vier PDFs (A4). Die Startseite verlinkt sie im Feld «Analog spielen», auch über den Server.
1. **Spielheft Eine Strasse** (18 Seiten, doppelseitig): Runde, Spielfeld zeichnen, Fahrzeuge, alle Regeln mit Bildern, die 8 Levels (je eine Seite mit Karte aus dem Spiel, Personen, Masse zum Zeichnen, Tipp, Profi-Ziel und Runden-Protokoll), eigenes Level bauen, gemeinsam bauen in Gruppen, Level-Bogen, Tempo-Scheiben.
2. **Spielheft Kachelwelt** (24 Seiten, doppelseitig): Kacheln, Vortritt und Engstellen, Regeln, Verkehr, Zug, Schranke, Busse, Zufallswelt würfeln, die 9 Welten mit Karte und Fahrplan, Aufträge (Spiel für eine Person, mit Auftragsliste), eigene Welt bauen, gemeinsam bauen, Welt-Bogen, Tempo-Scheiben.
3. **Fahrzeuge und Karten zum Ausschneiden** (6 Seiten, 1:1 im Massstab 1:87): alle Fahrzeuge flach, Gelenkbus, Tram und Zug in Teilen, Tempo-Lineal, Minutenleisten, Querstreifen, Sperrungen, Schranken, 12 Auftragskarten, 8 Personenkarten.
4. **Bastelbogen zum Falten** (11 Seiten): alle Fahrzeuge als Faltnetz mit Klebelaschen.

Beim Drucken «Tatsächliche Grösse» (100 %) wählen. Unten auf den Bögen ist ein 10-cm-Strich zum Nachmessen.

Für die eigene Bearbeitung liegen in `Druckvorlagen` auch: «Affinity (SVG pro Seite).zip» (jede Seite mit bearbeitbarem Text), «Grafiken (PNG und SVG).zip» (alle Bilder einzeln, dazu Bausteine 1:1) und der Ordner `Schriften`. Anleitung: «Affinity - so gehts.md».

## Gemeinsam im WLAN (Schritt 2)
1. Auf einem Computer Node.js installieren (nodejs.org), einmalig.
2. «Spiel starten (Windows).bat» doppelklicken (Mac: «Spiel starten (Mac).command», Linux: «spiel-starten-linux.sh», Android: siehe «Auf Android starten»).
   Oder im Terminal in diesem Ordner: `node server.js`
3. Der Browser öffnet sich. Unter «Mehrspiel» Strasse oder Kachelwelt wählen.
4. Alle anderen scannen den QR-Code mit der Kamera (Handy, Tablet) oder tippen die Adresse ein. Namen eingeben, «Mitspielen».
5. Spielleitung: «Zufällig verteilen» oder von Hand zuteilen, dann «Spiel starten». Die Einstellungen klappen dann zu; «Pause» öffnet sie wieder.
   Jede Person stellt ihr Tempo ein und drückt «Bereit?». Sind alle bereit, fährt die Runde los.

Für alle Geräte stellt die Spielleitung ein:
- **Sicht**: nur Draufsicht, nur Cockpit, beides oder jede Person wählt selbst. (Das Cockpit kommt mit Schritt 3, bis dahin sehen alle die Draufsicht.)
- **Verkehr** an oder aus (Kachelwelt). Die Welt startet dann neu.
- **Speichern / Laden**: Spielstand mit Uhrzeit und Fahrzeugpositionen. Liegt im Ordner `spielstaende`. Beim Laden werden die Fahrzeuge neu zugeteilt.

Im Tunnel und hinter der Sichtwand sieht jedes Gerät die andere Seite erst, wenn das eigene Fahrzeug im Tunnel ist.
Ohne Server (Datei doppelgeklickt) gibt es unten «Speichern» und «Laden …» als Datei.

## Aufbau des Quellcodes
```
src/engine/strasse.js   Regeln «Eine Strasse» (aus V1, unverändert)
src/engine/welt.js      Regeln «Kachelwelt» mit Zug und Verkehr (aus V2/V4; neu: routeFrom für Aufträge)
src/engine/auftrag.js   Einzelspiel «Aufträge»: Welt, Auftragsliste, Abholen/Abgeben (Logik)
src/levels/*.js         Levels und Welten als Text
src/draw/pen.js         Zeichenstift Stil D: Fahrzeuge von oben, Orte, Bäume, Tafeln, Uhr
src/ui.js               gemeinsame Bedienung: Kopf, Karten, Meldungen, Töne
src/modes/strasse.js    Spielart Strasse (neu geschrieben)
src/modes/welt.js       Spielart Kachelwelt (einmal aus Version 4 übernommen und umgestellt, ab jetzt direkt hier weiterarbeiten)
src/net.js              gemeinsam spielen: Spielleitung, Beitreten, QR-Code, Sicht, Speichern
druck/*.js              Druckvorlagen (Spielhefte, Bögen) im Stil D, Karten direkt aus dem Spiel
tools/karten.py         holt die Karten aller Levels und Welten aus dem gebauten Spiel (druck/karten.json)
tools/druck.py          macht die vier PDFs in druck-pdf/ (meldet zu volle Seiten, --bilder für Vorschau)
tools/affinity.py       Seiten als SVG für Affinity, alle Grafiken als PNG/SVG, Bausteine (druck/bausteine.js, tools/svgexport.js)
src/main.js             Startseite und Weiche
server/server.js        Server ohne weitere Pakete: Spiel ausliefern, Nachrichten weiterleiten, Spielstände
test/engine.test.js     prüft, dass alle Levels und Welten gelesen und gelöst werden
tools/auftrag-autoplay.mjs  spielt «Aufträge» automatisch durch (node tools/auftrag-autoplay.mjs)
```

## Bauen (nur nötig, wenn man den Code ändert)
Node.js installieren, dann im Ordner `quellcode`:
```
npm install
npm test          # Regeln prüfen
npm run build     # ergibt dist/index.html (eine Datei)
npm run druck     # Druckvorlagen neu machen (Python mit Playwright), ergibt druck-pdf/*.pdf
```
Nach Änderungen an Levels oder Zeichnungen `npm run druck` laufen lassen und die PDFs in den Ordner `Druckvorlagen` kopieren.

## Nächste Schritte
3. Cockpit auf der neuen Engine.
4. Welten-Editor für Gruppen, mit Einscannen von Zeichnungen.
5. Apps für Desktop (Tauri) und Android (Capacitor).

## Prüfen
- `npm test` – Code auf fehlende Namen (eslint) und alle Levels, Welten und Aufträge lösbar.
- `npm run test:geraete` – baut das Spiel und testet die ganze Bedienung auf sechs nachgestellten Geräten plus Mehrspiel und gemeinsames Bauen (Python mit `pip install playwright pillow` und `playwright install chromium`). Ergebnis: `test/bericht.json`, Fotos in `test/fotos/`.
