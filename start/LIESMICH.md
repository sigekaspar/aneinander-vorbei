# Aneinander vorbei – neue Engine (Schritte 1 bis 4 von 5, mit Druckvorlagen)

## Spielen
- **Nur Einzelspiel:** `Aneinander vorbei.html` doppelklicken. Läuft offline in jedem Browser, ohne Installation.
- **Einzel- und Mehrspiel:** «Spiel starten» doppelklicken (braucht Node.js). Die Startseite bietet beides an: *Einzelspiel* auf diesem Gerät oder *Mehrspiel* als Spielleitung mit QR-Code für die anderen Geräte.

- **Eine Strasse**: 8 Levels aus Version 1.
- **Die Kachelwelt**: 9 Welten aus Version 2, mit Verkehr aus Version 4 (Knopf «Verkehr: an/aus»).
- **Aufträge** (Einzelspiel, neu): Du fährst allein durch die grosse Stadt, mit Töff (Pizzas), Taxi (Fahrgäste) und Lastwagen (Pakete). Runde für Runde Tempo wählen und «Los!». Am Abholort lädt das Fahrzeug ein und fährt selbst zum Ziel weiter. Ist ein Fahrzeug frei, im Feld «Aufträge» den nächsten Auftrag übernehmen. 12 Aufträge von 7:30 bis Feierabend 8:45, mit grauem Verkehr, Zügen und einem Unfall. Stern für jeden Auftrag, der rechtzeitig ankommt.
- Draufsicht im Filzstift-Stil D, analoge Uhr oben rechts.

## Cockpit (Schritt 3)
- Oben bei der Karte umschalten: **Draufsicht · Cockpit · beides**.
- Im Cockpit: Blick durch die Frontscheibe (3D), Rückspiegel, Navi, analoge Uhr, Tacho mit − und + (auch rückwärts), **Hupe**, **Licht**, Überholen und «Los!».
- Im Mehrspiel legt die Spielleitung die Sicht für alle fest (nur Draufsicht, nur Cockpit, beides) oder lässt jede Person selbst wählen.
- «Reihum» (ein Gerät): nach jedem «Los!» kommt die nächste Person ans Steuer.

## Bauen (Schritt 4) – gleich für «Eine Strasse» und «Die Kachelwelt»
- **«✎ Bauen»** oben neben dem Klappmenü öffnet die Bauleiste über der Karte. Eingebaute Levels und Welten bleiben, wie sie sind: du baust automatisch an einer eigenen Kopie. «Baukasten ↓» öffnet alle Einstellungen, «↶» macht rückgängig, «Fertig» schliesst.
- **Eine Strasse:** Pinsel Antippen, Strasse, Ausweichstelle, Haltestelle, Hindernis (Insel, Einengung, Unfall, Baustelle, Tunnel, Busspur, Lieferung, Sichtwand), Fahrzeug, Zeichnung, Radieren. Oben oder unten auf die Strasse tippen bestimmt die Seite bzw. die Fahrtrichtung. Mit «Antippen» alles nach links und rechts ziehen; ein Tipp öffnet ein kleines Menü (Seite, Linie, Richtung, Löschen). Auf die Strasse tippen: Strassenstück ändern, kürzer/länger, teilen, Strasse anhängen. Passt etwas nicht ins Level, wird es zurückgenommen und erklärt.
- **Die Kachelwelt:** Pinsel Antippen, Strasse (mit Strassenart), Gleis, Wasser, Park, Wald, Ort, Zeichnung, Radieren. Mit Finger oder Maus über die Kacheln streichen. Ort: auf die Strasse tippen, auf der Seite, wo das Haus stehen soll.
- **Zeichnung einscannen:** Pinsel «Zeichnung» → «📷 Zeichnung einscannen» → «Foto aufnehmen» (öffnet die Kamera) oder «Bild wählen». Das Papier wird weggeschnitten, die Zeichnung bekommt einen dünnen schwarzen Rand. Dann auf die Karte tippen, ziehen, antippen zum Vergrössern oder Löschen. Im Cockpit stehen die Zeichnungen aufrecht in der Welt.
- **Gemeinsam bauen** (über «Spiel starten»): Startseite → Mehrspiel → «Strasse bauen» oder «Kachelwelt bauen». Die anderen scannen den QR-Code und geben ihren Namen (oder den der Gruppe) ein. Die Spielleitung wählt bei «Aufteilung»: *alle zusammen* an der ganzen Welt, oder *2, 3 oder 4 Teile* – dann baut jedes Gerät (jede Gruppe) nur in seinem farbig umrandeten Teil. Bei der Strasse sind die Teile Abschnitte von links nach rechts. Grösse, Strassenstücke, Geschichte und Fahrzeuge stellt die Spielleitung ein. Auf dem Server sichern und wieder laden. Zum Spielen danach: Mehrspiel → Strasse bzw. Kachelwelt, oben bei «Eigene» wählen.

## Programme: Spiel und Server mit einem Doppelklick
Für jedes System gibt es eine Datei. Sie startet Spiel und Server zusammen, Node.js braucht man nicht mehr. Spiel und Druckvorlagen sind eingebaut. Die Dateien liegen im Ordner `Programme`.
- **Windows:** «Aneinander-vorbei-Windows.exe» doppelklicken. Beim ersten Mal warnt Windows: «Weitere Informationen» → «Trotzdem ausführen».
- **Mac:** ZIP öffnen («Apple Silicon» für neuere Macs ab 2020, sonst «Intel»), «Aneinander vorbei» doppelklicken. Beim ersten Mal: Systemeinstellungen → Datenschutz & Sicherheit → «Trotzdem öffnen».
- **Linux:** entpacken, «Aneinander vorbei» doppelklicken oder im Terminal starten.
- **Android:** «Aneinander-vorbei-Android.apk» auf dem Gerät öffnen und installieren. Android fragt einmal, ob Apps aus dieser Quelle erlaubt sind. Danach das Symbol antippen: Der Server startet und das Spiel öffnet sich im Browser. Die App läuft im Hintergrund weiter, bis man in der App oder in der Benachrichtigung «Beenden» tippt. Ohne WLAN: Hotspot einschalten, die anderen verbinden sich damit.
- **iPhone und iPad:** spielen im Browser mit (QR-Code scannen).

Es öffnet sich ein Fenster, das zeigt, dass das Spiel läuft (zum Beenden schliessen), dazu der Browser. Spielstände liegen im Ordner «spielstaende» neben der Programmdatei (Android: in der App).
Alle Dateien baut GitHub automatisch bei jeder Änderung: Repository «aneinander-vorbei», Seite «Releases» → «Neuste Version».

Notlösung ohne App: Android mit Termux, siehe `spiel-starten-android.sh`.

## Analog spielen (Druckvorlagen)
Im Ordner `Druckvorlagen` neben dem Spiel liegen vier PDFs (A4). Die Startseite verlinkt sie im Feld «Analog spielen», auch über den Server.
1. **Spielheft Eine Strasse** (18 Seiten, doppelseitig): Runde, Spielfeld zeichnen, Fahrzeuge, alle Regeln mit Bildern, die 8 Levels (je eine Seite mit Karte aus dem Spiel, Personen, Masse zum Zeichnen, Tipp, Profi-Ziel und Runden-Protokoll), eigenes Level bauen, gemeinsam bauen in Gruppen, Level-Bogen, Tempo-Scheiben.
2. **Spielheft Kachelwelt** (24 Seiten, doppelseitig): Kacheln, Vortritt und Engstellen, Regeln, Verkehr, Zug, Schranke, Busse, Zufallswelt würfeln, die 9 Welten mit Karte und Fahrplan, Aufträge (Spiel für eine Person, mit Auftragsliste), eigene Welt bauen, gemeinsam bauen, Welt-Bogen, Tempo-Scheiben.
3. **Fahrzeuge und Karten zum Ausschneiden** (6 Seiten, 1:1 im Massstab 1:87): alle Fahrzeuge flach, Gelenkbus, Tram und Zug in Teilen, Tempo-Lineal, Minutenleisten, Querstreifen, Sperrungen, Schranken, 12 Auftragskarten, 8 Personenkarten.
4. **Bastelbogen zum Falten** (11 Seiten): alle Fahrzeuge als Faltnetz mit Klebelaschen.

Beim Drucken «Tatsächliche Grösse» (100 %) wählen. Unten auf den Bögen ist ein 10-cm-Strich zum Nachmessen.

Für die eigene Bearbeitung liegen in `Druckvorlagen` auch: «Affinity (SVG pro Seite).zip» (jede Seite mit bearbeitbarem Text), «Grafiken (PNG und SVG).zip» (alle Bilder einzeln, dazu Bausteine 1:1) und der Ordner `Schriften`. Anleitung: «Affinity - so gehts.md».

## Test
`Testbericht.md` zeigt den letzten Gerätetest (Desktop, Laptop, Tablet hoch und quer, Handy, kleines Handy, dazu Mehrspiel und gemeinsames Bauen mit mehreren Geräten). Wiederholen im Ordner `quellcode`: `npm test` (Regeln und Code) und `npm run test:geraete` (alle Geräte, ca. 20 Min., braucht Python mit Playwright).

## Bedienen
- **Level wählen**: Klappmenü oben. Daneben «✎ Bauen», «+ Neues Level» / «+ Neue Welt» und (Kachelwelt) «⚄ Zufallswelt».
- **Steuerleiste unten** bleibt immer sichtbar: Fahrzeug antippen (auf der Karte oder als Knopf), Tempo mit − und +, Überholen/Spur, «Los!».
- **Ziehen** geht mit Maus und mit dem Finger: Fahrzeug auf der Karte nach vorn oder hinten ziehen stellt das Tempo ein.
- **Baukasten** (unten auf der Seite): Strasse wie in Version 1, Kachelwelt wie in Version 2, mit «Zufallswelt würfeln». Eigene Levels bleiben im Browser gespeichert; «Als Text bearbeiten oder weitergeben» zum Austauschen.

## Gemeinsam im WLAN (Schritt 2)
1. Auf einem Computer Node.js installieren (nodejs.org), einmalig.
2. «Spiel starten (Windows).bat» doppelklicken (Mac: «Spiel starten (Mac).command», Linux: «spiel-starten-linux.sh», Android: siehe «Programme»).
   Oder im Terminal in diesem Ordner: `node server.js`
3. Der Browser öffnet sich. Unter «Mehrspiel» Strasse oder Kachelwelt wählen.
4. Alle anderen scannen den QR-Code mit der Kamera (Handy, Tablet) oder tippen die Adresse ein. Namen eingeben, «Mitspielen».
5. Spielleitung: «Zufällig verteilen» oder von Hand zuteilen, dann «Spiel starten». Die Einstellungen klappen dann zu; «Pause» öffnet sie wieder.
   Jede Person stellt ihr Tempo ein und drückt «Bereit?». Sind alle bereit, fährt die Runde los.

**Spielleitung gesperrt:** Spielleitung ist nur das Gerät, auf dem das Spiel gestartet wurde. Wer auf einem anderen Gerät `…/leitung` eingibt, braucht den 4-stelligen **Leitungs-Code**. Er steht bei der Spielleitung unter dem QR-Code und im Fenster des Servers und ist bei jedem Start neu. Ohne Code kann man nur mitspielen. Nach 5 falschen Versuchen ist eine Minute Pause. Der Server lässt Spielstand-Nachrichten nur von der Spielleitung durch, und nur sie kann speichern.

Für alle Geräte stellt die Spielleitung ein:
- **Sicht**: nur Draufsicht, nur Cockpit, beides oder jede Person wählt selbst.
- **Verkehr** an oder aus (Kachelwelt). Die Welt startet dann neu.
- **Speichern / Laden**: Spielstand mit Uhrzeit und Fahrzeugpositionen. Liegt im Ordner `spielstaende`. Beim Laden werden die Fahrzeuge neu zugeteilt.

Im Tunnel und hinter der Sichtwand sieht jedes Gerät die andere Seite erst, wenn das eigene Fahrzeug im Tunnel ist.
Ohne Server (Datei doppelgeklickt) gibt es unten «Speichern» und «Laden …» als Datei.

## Aufbau des Quellcodes
```
src/engine/strasse.js   Regeln «Eine Strasse» (aus V1, unverändert)
src/engine/welt.js      Regeln «Kachelwelt» mit Zug und Verkehr (aus V2/V4, unverändert)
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
server/server.js        derselbe Server für alle Systeme (auch als Programmdatei und in der Android-App)
tools/build-desktop.mjs Programmdatei für Windows/Mac/Linux (Node.js + Server + Spiel in einer Datei)
app/android/            Android-App: startet server.js mit nodejs-mobile, öffnet das Spiel im Browser
app/icon/               App-Symbol (tools/icon.py)
.github/workflows/      automatischer Bau aller Dateien und Test der App im Android-Emulator
src/main.js             Startseite und Weiche
server/server.js        Server ohne weitere Pakete: Spiel ausliefern, Nachrichten weiterleiten, Spielstände
test/engine.test.js     prüft, dass alle Levels und Welten gelesen und gelöst werden
```

## Bauen (nur nötig, wenn man den Code ändert)
Node.js installieren, dann im Ordner `quellcode`:
```
npm install
npm test          # Regeln prüfen
npm run build     # ergibt dist/index.html (eine Datei)
```

## Nächste Schritte
3. ✓ Cockpit auf der neuen Engine (3D aus Version 3, Stil D, Hupe, Licht, analoge Uhr).
4. ✓ Bauen auf der Karte für Strasse und Kachelwelt, Einscannen von Zeichnungen, gemeinsam bauen (zusammen oder in Teilen), Gerätetest.
5. Apps für Desktop (Tauri) und Android (Capacitor).
