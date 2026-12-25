# Aneinander vorbei – neue Engine (Schritte 1 und 2 von 5)

## Spielen
- **Nur Einzelspiel:** `Aneinander vorbei.html` doppelklicken. Läuft offline in jedem Browser, ohne Installation.
- **Einzel- und Mehrspiel:** «Spiel starten» doppelklicken (braucht Node.js). Die Startseite bietet beides an: *Einzelspiel* auf diesem Gerät oder *Mehrspiel* als Spielleitung mit QR-Code für die anderen Geräte.

- **Eine Strasse**: 20 Levels (5 leicht, 6 mittel, 5 schwer, 4 sehr schwer), von «Gipfeli-Alarm» bis «Der grosse Morgen». Quelltext in `tools/strasse-roh.mjs`; `node tools/strasse-neu.mjs [Nummern]` löst jedes Level mit der Strahlsuche, setzt die Fristen (Ankunft in der Lösung + Reserve) und schreibt `src/levels/strasse.js` (Zwischenstand in `tools/strasse-fristen.json`).
- **Die Kachelwelt**: 20 Levels in der Stadt **Seebach** (18 × 13 = 234 Kacheln). Level 1 zeigt nur ein Stück Dorfstrasse, jedes Level öffnet mehr (Zebrastreifen, Stopp, Sackgasse, Gasse mit Ausweichstelle, Steinschlag, Tunnel, Bus, Bahnübergang, Klappbrücke, Ostufer, langer Fluss, Veloweg und Pizza, Blaulicht, Baustelle, Feuer, Polizei, Umzug, Stadtfest), ab Level 16 die ganze Stadt. Erzeugt mit `python3 tools/stadt.py && node tools/stadt.mjs` (setzt die Fristen; `PRUEFEN=1` löst zusätzlich jedes Level mit der Strahlsuche).
- **Bodenkarte: Die Busstadt** (Dez. 2026): die grosse, von Hand am Boden gezeichnete Strassenkarte als Kachel-Level (17 × 9 Kacheln, gegenüber der Zeichnung um 90° nach links gedreht, weil die Kachelwelt höchstens 14 Zeilen hat). Grosse Schlaufe (Hauptstrasse), Dorfstrasse mit grosser Kreuzung, STOP, Fussgängerstreifen mit Inseln, Busbahnhof mit Wendeschlaufe, 12 Haltestellen und 7 Linien (1, 7, 13, 188, 467, 607, 703). Man fährt die Linien 1 und 467 und drei weitere Fahrzeuge, die anderen Linien fahren als grauer Verkehr mit Nummer. Neu dafür: eine Haltestelle kann mehreren Linien gehören (`haltestelle: Seebucht 7,13,188 4 2`), und grauer Verkehr kann eine Liniennummer tragen (`verkehr: Bus 7 | … | rund halt 1`). Erzeugt mit `node tools/bodenkarte.mjs` (setzt die Fristen; `PRUEFEN=1` löst zusätzlich alles zusammen).
- **Aufträge** (allein): mit Töff (Pizzas), Taxi (Fahrgäste) und Lastwagen (Pakete) durch ganz Seebach. 12 Aufträge von 7:30 bis 9:00, mit Verkehr, Zügen, Zebrastreifen und Schiff. Die Karte kommt auch aus `tools/stadt.py` (`tools/auftrag-roh.txt`).
- **Bahnwelt**: Züge statt Autos, in den drei Formen wie die Strasse: **Strecke** (eine Linie zum Hin- und Herfahren mit Kreuzungsstellen), **Kachel** und **Waben**. Massstab wie bei den Autos: 1 Kachel/Wabe = 15 cm = 5 Felder zu 3 cm, 1 Feld pro Runde = 20 km/h. Signale und Weichen stellt das **Stellwerk** (antippen). Regeln «fein»: bremsen 2 Felder pro Runde, beschleunigen IC 3 (+60 km/h), Regio und Güterzug 2; IC bis 10 Felder (200 km/h), Regio 7, Güterzug 5; Strecke 7, Kurve 5, Tunnel 10, Bahnhof 4, Weiche gerade 7 (140 km/h), abzweigen 4 (80 km/h); Halt 2 Minuten; der ganze Zug muss am Bahnsteig stehen; rotes Signal, zu schnell, falsche Weiche oder Gleisende = Zwangsbremsung; zwei Züge im gleichen Feld = Zusammenstoss. **18 Levels** (je 5 pro Form, dazu 3 mit Doppelspur: zwei Gleise pro Kachel/Wabe, Weiche zur Doppelspur, Spurwechsel) mit Musterlösung («💡 Lösung zeigen») und «🖨 Drucken». **✎ Bauen**: Teile (Gleis, Kurve, Prellbock, Weichen, Kreuzung) aufs Raster legen, sie drehen sich passend; Bahnhof und Tunnel pro Kachel; Strecke als Abschnitte; Züge eintragen, Wunschzeiten rechnen, ausprobieren, bei «Meine» speichern (auch als Text teilen).
  Im Mehrspiel steuert jedes Kind einen Zug, ein Kind ist das Stellwerk. Code: `src/engine/bahn.js` (Regeln, Löser `loese()`, `nachspielen()`), `src/engine/bahnform.js` (Kacheln/Waben → Netz), `src/engine/bahnformbau.js` und `src/modes/bahn-formbau.js` (Bauen), `src/levels/bahn-formen.js` (Levels), `src/levels/bahn-loesungen.js` (erzeugt mit `node tools/bahn-loesen.mjs [Levels] [Sekunden]`), `src/modes/bahn.js`. Die alten freien Netze (Talbahn usw.) gibt es nur noch als Testdaten in `test/bahn-alt.js`.
- **Spielverlauf (anonym)** in allen Welten (`src/spur.js`): pro Versuch eines Levels Welt, Level, Ergebnis (geschafft, Neustart, Levelwechsel, verlassen, Lösung angeschaut), Sterne, Runden, Dauer, Fehlermeldungen mit Spielstand und Klicks. Keine Namen, keine Gerätekennung (Zufallsnummer pro Sitzung), im Mehrspiel nur die Spielleitung. Ausschalten auf der Startseite unten. Ablage: Supabase-Tabelle `spuren` über `spur_senden` (`supabase/spuren.sql`), Auswertung: `supabase/spuren-auswertung.sql`. Ohne Internet warten bis 30 Versuche auf dem Gerät. In automatischen Tests aus (ausser `?spur`).
- **Kanalwelt** (neu): Schiffe statt Autos. Zuerst **15 Levels in den drei Formen wie die Strasse**: **Strecke** (ein Wasserweg hin und her), **Kachel** und **Waben** – 1 Kachel/Wabe = 15 cm = 5 Felder zu 3 cm, 1 Feld pro Runde = 5 km/h. Teile: Kanal, Kurve, Ausweichstelle, Fluss (mit Strömung), Seekanal, See, Meer, Hafen, Schleuse und Doppelschleuse (die ganze Kachel ist die Kammer, 5 Felder), Abzweig, Kreuzung. **✎ Bauen** in allen drei Formen (Teile drehen sich passend, Namen, Wasserart, Ausweichstelle, Strömung/untere Seite), Druckvorlage 19. Die früheren 20 freien Karten (Basel–Kembs bis Panama) sind seit 5.12.2026 entfernt. Musterlösung («💡»), «⏩ Weiter» (fährt Runden, bis etwas passiert), «🖨 Drucken», Mehrspiel (jedes Kind ein Schiff oder Kontrollschiff).
  Code: `src/engine/kanal.js` (Regeln, Selbstfahrer `fahrer()`, Schleusenmeister `meister()`, `loese()`, `nachspielen()`), `src/levels/kanal.js`, `src/levels/kanal-loesungen.js` (erzeugt mit `node tools/kanal-loesen.mjs`, Wunsch = Ankunft + 2/3 Minuten), `src/modes/kanal.js`, `test/kanal.test.mjs`. Druckvorlage 19: `python3 tools/schiffwelt/formen.py`.
- **Flugwelt** (neu): Flugzeuge statt Autos, nach dem Konzept und dem Papier-Test vom 4.12.2026. 1 Feld = 3 cm: in der Luft 1 Feld pro Runde = 100 km/h, am Boden 1 Strich (3 mm) = 10 km/h; 1 Runde = 1 Minute. **Schlepper** auf dem schraffierten Vorfeld (bis 50 km/h, je Flughafen eine feste Anzahl, Antonov und Beluga brauchen zwei), Rollwege mit Buchstaben (bis 40 km/h, Gegenverkehr: warten), **Start** nur mit Startfreigabe und freier Piste (+20 pro Runde, Kleinflugzeug hebt bei 100 ab, grosse bei 140), **eine Flughöhe**, Strecken mit Zahlen (ein- oder zweispurig), ±100 pro Runde, **Warteschlaufe** 2 Minuten (besetztes Feld, Gegenverkehr), **Landen** nur mit Landefreigabe, dann −100 pro Runde (unter jeder Piste steht, bis zu welchem Tempo man landen darf), Helikopter und Zeppelin auf dem Platz H, Fallschirmspringer (1 Minute Schlaufe über dem Sprungplatz). Ein **Tower** pro Flughafen (Freigaben, Warteschlaufe) – im Mehrspiel eigene Rollen. Die **Route wählen die Spielenden selbst**: Knöpfe mit den Teilstrecken, die von hier aus weiterführen (↶ nimmt die letzte Wahl zurück); ohne nächste Strecke wartet man am Boden oder kreist in der Luft. **Neu in den Formen der Strasse** (Strecke, Kachel, Waben – 1 Kachel/Wabe = 15 cm = 5 Felder): 15 Levels vorne in der Levelwahl und ✎ Bauen mit Teilen, die sich selbst passend drehen (Strecke, Kurve, Kreuzungen, Ein-/Ausflug, Sprungplatz, Platz H, Piste, Pistenende, kurze Piste für Kleinflugzeuge, Rollweg, Vorfeld, Gate). Die früheren Karten Seebach und Genf–Bern wurden am 5.12.2026 entfernt. Alle Levels mit Musterlösung, «⏩ Weiter», «🖨 Drucken» und **✎ Bauen** (Gate, Vorfeld, Rollweg, Piste, Platz H, Strecke, Sprungplatz, Ausflug; zusammenhängender Boden = ein Flughafen mit Tower).
  Code: `src/engine/flug.js` (Regeln, `fahrer()`, Tower-Meister `meister()`, `loese()`, `nachspielen()`), `src/levels/flug.js`, `src/levels/flug-loesungen.js` (erzeugt mit `node tools/flug-loesen.mjs`), `src/modes/flug.js`, `test/flug.test.mjs`. Druckvorlagen 16/16b (Spielheft und Level-Karten Luft): `python3 tools/druck.py luft levelluft`.
- **Test: Hafenbach im Fluss** (25.12.2026, in «Alles zusammen», direkt mit `#alle/fluss` oder `/alle/leitung?test=fluss`): Die Uhr läuft von selbst («Fahren lassen»), alle halten ihr Wunschtempo, «Halt!» stoppt für alle und kommt auch von selbst vor einem Zusammenstoss. Dazu Auftragsbrett mit Ketten über mehrere Fahrzeuge, Überraschungskarten (Sturm, Tsunami, Bermudadreieck, Gesunken), Morsen mit Hupe und Licht und eine Stadt, die mit Bausteinen wächst. «Runde für Runde» bleibt wählbar. Code: `src/engine/fluss.js` (Regeln, ohne Bedienung), `src/modes/welt-fluss.js` (Bedienung), `test/fluss.test.mjs`; Level-Zeilen `fluss: ja`, `netzort:`, `sendung:`, `anfang:`.
- **Wabenwelt** (neu): Strassen auf Sechsecken mit sanften Kurven, spitzen Ecken und Kreiseln. Gleiche Fahrzeuge, Strassenbreiten und Regeln wie die Kachelwelt, eigener Motor (`src/engine/wabe.js`). Drei Lernlevels und zwei grosse Welten, Kreisel-Regel für Anfänger, Tipp, Mehrspiel und Bauen mit der Waben-Schreibweise.
- Draufsicht im Filzstift-Stil D, analoge Uhr oben rechts.
- **Hinüber** ist ein eigener Spielmodus (nur Strasse): Einzelspiel, Mehrspiel und Editor.
- **Aufträge** gibt es auch im Mehrspiel (jedes Kind fährt ein Fahrzeug, eines kann die Zentrale sein) und im Editor (eigene Welt mit eigenen Aufträgen).
- **Schnellster Weg (Dez. 2026):** Am Schluss jedes Levels, in allen Welten (Strasse, Zug, Schiff, Flug) und Formen (Normal, Kachel, Wabe), zeigt eine Box die Ankunftszeiten aller (auch im Mehrspiel bei allen Geräten), den schnellsten Weg im Vergleich und wer wo wie lange wartet, wo sich Züge treffen. Code: `src/schnellster.js`. Zug/Schiff/Flug nehmen die Musterlösungen; Strasse/Kachel/Wabe die vorausgerechneten Wege in `src/levels/schnellste.js` (`node tools/schnellste.mjs [strasse|welt|waben] [Name]`, Zwischenstand `tools/schnellste-*.json`, dauert pro Level bis 3 Minuten; Kachel und Wabe mit und ohne grauen Verkehr). Nach Änderungen an Strassen-Levels neu rechnen, sonst zeigt die Box nur die Ankunftszeiten.
- **Verkehr an / weniger / aus** (Kachel und Wabe): «weniger» lässt jedes zweite graue Fahrzeug weg. Gemerkt auf dem Gerät, im Mehrspiel stellt es die Spielleitung.
- **Wiederholung:** Am Schluss eines Levels läuft die ganze Fahrt nochmals im Zeitraffer, aber nur auf Klick («▶ Wiederholung»).
- **⚑ Problem:** Knopf in der Werkzeugleiste. Schickt ein Bild der Karte, die Welt als Text und einen kurzen Satz an die Verwaltung (Reiter «🐞 Probleme»). Das Spiel läuft weiter.
- **Scanner** (im Baukasten «📷 Einscannen»): Zeichnungen und Gegenstände fotografieren. Bilderkennung ohne Internet, Radierer, Pinsel, «Objekt antippen». Danach «Was ist das?»: Fahrzeug (Grösse und Tempo bleiben von der Art, «Wo ist vorne?»), Haus eines Orts, Hindernis oder Schmuck. Im Cockpit stehen die Bilder als Kartonfiguren. «Meine Bilder» bleiben auf dem Gerät.
- **Stempel** im Kachel-Baukasten: Bahnhof, Fluss mit Brücken, Bushaltestelle mit einem Tipp.
- **🧽 Radierer** ist in beiden Baukästen ein fester Knopf neben «👆 Antippen», in jeder Stufe. Er nimmt zuerst weg, was man antippt (Fahrzeug, Ort, Hindernis, Zeichnung), sonst die Kachel.
- **Gelenkbus** in der Kachelwelt: zwei Teile mit Gelenk; jeder Teil biegt sich in der Kurve mit und bleibt auf seiner Spur.
- **Wiederholung** gibt es auch bei Aufträgen. **Berge** sind in der Draufsicht von oben gezeichnet (Höhenlinien, Grat, Schnee).
- **Scanner:** zeigt, wie lange die Bilderkennung gebraucht hat (mit oder ohne Grafikkarte). «⚑ Problem» schickt die letzte Messung mit.

## Programme: Spiel und Server mit einem Doppelklick
Für jedes System gibt es eine Datei. Sie startet Spiel und Server zusammen, Node.js braucht man nicht mehr. Das Spiel ist eingebaut; die Druckvorlagen holt die Startseite online (immer die neuste Version). Die Dateien liegen im Ordner `Programme`.
- **Windows:** «Aneinander-vorbei-Windows.exe» doppelklicken. Beim ersten Mal warnt Windows: «Weitere Informationen» → «Trotzdem ausführen».
- **Mac:** ZIP öffnen («Apple Silicon» für neuere Macs ab 2020, sonst «Intel»), «Aneinander vorbei» doppelklicken. Beim ersten Mal: Systemeinstellungen → Datenschutz & Sicherheit → «Trotzdem öffnen».
- **Linux:** entpacken, «Aneinander vorbei» doppelklicken oder im Terminal starten.
- **Android:** «Aneinander-vorbei-Android.apk» auf dem Gerät öffnen und installieren. Android fragt einmal, ob Apps aus dieser Quelle erlaubt sind. Danach das Symbol antippen: Der Server startet und das Spiel öffnet sich im Browser. Die App läuft im Hintergrund weiter, bis man in der App oder in der Benachrichtigung «Beenden» tippt. Ohne WLAN: Hotspot einschalten, die anderen verbinden sich damit.
- **iPhone und iPad:** spielen im Browser mit (QR-Code scannen).

Es öffnet sich ein Fenster, das zeigt, dass das Spiel läuft (zum Beenden schliessen), dazu der Browser. Spielstände liegen im Ordner «spielstaende» neben der Programmdatei (Android: in der App).
Alle Dateien baut GitHub automatisch bei jeder Änderung: Repository «aneinander-vorbei», Seite «Releases» → «Neuste Version».

Notlösung ohne App: Android mit Termux, siehe `spiel-starten-android.sh`.

## Analog spielen (Druckvorlagen)
Im Ordner `Druckvorlagen` liegen die PDFs (A4). Der Bau stellt sie auf die Download-Seite als `Druckvorlage-<Name mit - statt Leerzeichen>.pdf`; die Startseite verlinkt im Feld «Analog spielen» immer `…/releases/latest/download/…`, also die neuste Version (braucht Internet). In den Installationsdateien sind sie nicht mehr. Die Hefte lesen die Kinder selbst; es gibt keine Spielleitung.
1. **Spielheft Strasse** (4 Seiten): Das braucht ihr, der wichtigste Satz, Strasse zeichnen (Strassen-Tabelle in Häuschen und Feldern), Spielanleitung mit allen Regeln als Bilder (1 Feld = 3 cm = 10 km/h), Fahrzeug-Tabelle mit Taxi und Paketdienst, QR-Code zum Download.
1b. **Level-Anleitungen Strasse** (5 Seiten, A4 quer): die 20 Levels als Beispiele zum Nachbauen, vier Karten pro Blatt. Strassenstücke über dem Bild, Hindernisse darunter, Orte als gedrehte Schrift.
2. **Spielheft Kachelwelt** (8 Seiten): Kacheln zeichnen (Strassenbreiten, Bauskizzen mit Feldern für Gerade, Kurve, Einmündung, Kreuzung, Gleis …), Spielanleitung mit «Wer darf zuerst?» (Rechtsvortritt, Stopp, Links abbiegen, vier Viertel, Engstelle), Züge, Busse und Kurven, Fahrzeuge, Spielmodus Aufträge (Idee), die Stadt Seebach auf A4 quer mit Kachelraster.
3. **Fahrzeuge und Karten zum Ausschneiden** (3 Seiten): alle Fahrzeuge weiss mit Schnittrahmen in echter Grösse (A4 quer, Gelenkbus, Tram und Zug in Teilen), Felderstreifen, Uhr mit zwei Zeigern, Sperrungen, Tafeln, ein Zebrastreifen zum Umfalten, Schiff, Querstreifen – alles schwarz-weiss zum Ausmalen.
4. **Bastelbogen zum Falten** (6 Seiten, A4 quer): die Faltnetze aus Affinity mit Boden (Vorlage: `druck/vorlagen/`, wird von `tools/druck.py` kopiert). Velo, Töff und Pizzakurier neu als «Zelt» mit Fahrerin (`druck/zweirad.js`, über Seite 6 gelegt).
5. **Kachel-Sortiment** (68 Seiten): alle 67 Kacheln aus dem Spiel 1:1, je eine pro A4-Seite (15 × 15 cm), mit Feldlinien (3 cm) und Schnittlinie. Liste: `druck/sortiment-liste.js`.
6. **Strassenvarianten** (7 Seiten): Strassenstücke 1:1 mit Feldmarken.
11. **Spielheft Wabenwelt** (12 Seiten): Waben zeichnen, Spielanleitung, Vortritt und Kreisel, Kurven und eigene Welten, Sonderregeln, Fahrzeuge, Welt 1 und 2 (Karten A4 quer).
12. **Waben-Unterlage zum Anzeichnen** (1 Seite, 1:1).
13. **Waben-Sortiment** (19 Seiten, 1:1): 18 Waben, je eine pro Seite, mit Anzahl pro Welt.
14./15. (entfernt 5.12.2026: Spielheft und Pläne der früheren Kanal-Karten, ersetzt durch 19.)
16. **Spielheft Luft** (4 Seiten, im Stil des Spielhefts Strasse): Das braucht ihr, Rollen, Spielfeld legen, Anrollen und Bremsweg, eine Runde in 5 Schritten, alle Regeln als Bildkarten (Schlepper, Rollen, Start, Fliegen, Warteschlaufe, Landen, Platz H, Springer, Gewitter und Vögel, Nebel, Piste gesperrt, Reisende, Verspätung), Sterne, Flugzeug-Tabelle, QR-Code. `druck/heft-welten.js`.
16b. **Level-Karten Luft** (A4 quer, 4 Karten pro Blatt; grosse Levels mit Störungen und Reisenden auf einem ganzen Blatt): Plan aus dem Spiel, Flugplan, Störungen mit Nummer im Plan, Reisende.
21./21b. **Spielheft und Level-Karten Schiene**, 22./22b. **Spielheft und Level-Karten Wasser**: gleich aufgebaut wie 16/16b. Die Kartenbilder holt `tools/karten-welten.py` aus dem gebauten Spiel (`druck/karten-welten.json`).
23. **Ausmalbogen Fahrzeuge** (8 Seiten): alle Fahrzeuge aus Strasse, Schiene, Wasser und Luft in Spielgrösse, schwarze Kontur auf Weiss (gleiche Zeichnung wie im Spiel, `druck/ausmalen.js`).
24. **Spielkarten Schiene, Wasser, Luft** (8 Seiten): Minutenleisten, Steine (Signal, Tor, Wasserstand, Brücke), Tower-Karten, Schlepper, Warteschlaufen-Steine, Reisende und Durchsagen (für die grossen Levels ausgefüllt, dazu leere), Fahr- und Flugpläne zum Ausfüllen. `druck/spielkarten.js`.
18. **Zugwelt Kacheln und Waben** (34 Seiten): Massstab und Höchsttempo, Teile pro Level, Zugkarten, Züge zum Ausmalen, 14 Kacheln und 15 Waben 1:1 (15 cm, 5 Felder), davon je 5 mit Doppelspur (zwei Gleise, Weiche zur Doppelspur, Spurwechsel) und Bahnübergang. Erzeugt mit `python3 tools/bahnwelt/formen.py`.
19. **Schiffswelt Kacheln und Waben** (31 Seiten): Regeln kurz, Teile pro Level, Schiffe 1:1 zum Ausschneiden (Länge 3 cm pro Feld, Breite 1 = 6 mm), 13 Kacheln und 13 Waben 1:1 (Kanal, Kurve, Ausweichstelle, Fluss, Seekanal, See, Meer, Hafen, Schleuse, Doppelschleuse, Abzweig, Kreuzung, Klappbrücke). Erzeugt mit `python3 tools/schiffwelt/formen.py`.
20. **Flugwelt Kacheln und Waben** (41 Seiten): Regeln kurz, Teile und Flugzeuge pro Level, 18 Kacheln und 21 Waben 1:1 (Strecke, zweispurig, Kurve, Kreuzungen, Ein-/Ausflug, Sprungplatz, Platz H, Piste, Pistenende, kurze Piste, Rollweg, Vorfeld, Gate; breite Rollwege und grosse Gates gestrichelt). Schlepper und Tower-Karten in 24. Erzeugt mit `python3 tools/flugwelt/formen.py`.
   Erzeugt mit `tools/bahnwelt/` (Python, rsvg-convert, qpdf): `python3 gen.py`, `python3 talbahn2.py`, `python3 baukasten.py`.

Beim Drucken «Tatsächliche Grösse» (100 %) wählen.

Für die eigene Bearbeitung liegen in `Druckvorlagen` auch: «Affinity (SVG pro Seite).zip» (jede Seite mit bearbeitbarem Text), «Grafiken (PNG und SVG).zip» (alle Bilder einzeln, dazu Bausteine 1:1) und der Ordner `Schriften`. Anleitung: «Affinity - so gehts.md».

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
- **Sicht**: nur Draufsicht, nur Cockpit, beides oder jede Person wählt selbst. (Das Cockpit kommt mit Schritt 3, bis dahin sehen alle die Draufsicht.)
- **Verkehr** an, weniger oder aus (Kachel und Wabe). Die Welt startet dann neu.
- **Speichern / Laden**: Spielstand mit Uhrzeit und Fahrzeugpositionen. Liegt im Ordner `spielstaende`. Beim Laden werden die Fahrzeuge neu zugeteilt.

Tunnel und Sichtwand (gilt für Mitspielende auf ihrem eigenen Gerät, schon beim Einrichten):
- **Eine Strasse:** Tunnel teilen die Strasse in Bereiche. Ein Gerät sieht nur die Bereiche, in denen eines seiner Fahrzeuge steht; wer im Tunnel ist, sieht beide Seiten dieses Tunnels. Mit zwei Tunnels gibt es drei Bereiche (Level «Zwei Tunnels»). Ohne eigenes Fahrzeug ist alles verdeckt.
- **Kachelwelt:** Berg und Tunnel verdecken die Sicht (Häuser und Wald nicht). Von Front und Heck jedes eigenen Fahrzeugs aus wird zu jeder Kachel geschaut; dahinter sieht man keine Fahrzeuge, Sperrungen und Züge, die Strassen bleiben hellgrau. Im Tunnel kreuzt man sich nicht: wer drin ist, hat ihn für sich. Neue Kachel **Berg** (im Bau-Modus). Welt «Das Tal der zwei Tunnels».
- Fahrzeuge auf der verdeckten Seite fehlen auch bei den Personenkarten und im Cockpit («… sind auf der anderen Seite. Fragt nach!»).
Ohne Server (Datei doppelgeklickt) gibt es unten «Speichern» und «Laden …» als Datei.

## Überholen und Blaulicht
- **Überholen:** Der Spurwechsel dauert einen Schritt. Das Spiel sucht selbst den besten Moment: am Anfang, am Ende oder dazwischen (in halben Schritten), so dass niemand zusammenstösst. Erst wenn kein Moment passt, gibt es «Hup!». Gilt auch für «Zurück nach rechts» und die Busspur.
- **Blaulicht:** Um jeden Unfall und Brand, der auf Polizei, Ambulanz oder Feuerwehr wartet, ist ein **blauer Bereich** gezeichnet: die Sperrung plus ein Feld rundherum. Das Blaulicht-Fahrzeug muss mit einem Stück darin stehen (Spur egal) und eine Runde 0 km/h fahren. Karte und Steuerleiste zeigen «noch 5 Felder bis zum blauen Bereich» bzw. «✓ hier richtig · 1 Runde stehen».

## Hindernisse im Takt
Jede Runde (Minute) ein Schritt, immer wieder, mit Vorwarnung 3 Minuten vorher:
- **Fussgänger** auf dem Zebrastreifen: `fussgänger: 450 7:32 schritte=5 pause=5` (Strasse) bzw. `fussgänger: x y 7:32` (Kachelwelt, gerade Strasse). Mit Verkehrsinsel ist nur die Hälfte zu, auf der er geht, sonst die ganze Strasse.
- **Felsbrocken**: `fels: 660 7:31 alle=9 [von=unten]` bzw. `fels: x y 7:33 alle=10 [von=N]` – 1 Runde am Rand, dann 1 Runde obere, 1 Runde untere Spur.
- **Schiff und Klappbrücke**: `schiff: 7:34 alle=12` (Strasse mit Stück «Brücke») bzw. `schiff: x y → x y 7:31 pause=4` (Kachelwelt, Weg auf dem Wasser). Die Brücke ist 1 Runde vor, während und nach dem Durchfahren offen.
Wer schon dort steht, darf weiterfahren. In den Editoren als Baustein (Strasse: Hindernis; Kachelwelt: Stufe 4, «Im Takt»), analog im Spielheft und auf Bogen 3.

## Cockpit und Sprechblasen
- **Neuer Boden (seit Dez. 2026 Standard):** Haken «Neuer Boden» in der Cockpit-Leiste (ohne Haken: altes Bodenbild). Der Boden wird aus den Formen der Karte als 3D-Dreiecke gebaut (`src/cockpit-vektor.js`): scharf in jeder Entfernung, wenig Speicher. Häuser, Schilder und Tunnel werden zu wenigen Formen verschmolzen. Weisses wird nur neben der Strasse zur Wiese; Grasbüschel nie auf Strasse, Gleis oder Wasser. `?boden=neu` oder `?boden=alt` in der Adresse erzwingt eine Variante.
- **Lebendiger (neuer Boden):** Häuser in sechs Wandfarben und fünf Dachfarben, teils mit Fensterläden oder Blumenkisten; Blumen in der Wiese, Gras im Wind, ziehende Wolken, Vögel; der Blick dreht weich nach.
- **↔ Blick:** normal, breit, sehr breit (bleibt auf dem Gerät).
- **Umherschauen:** im Cockpit mit Maus oder Finger ziehen; der Blick dreht nach gut einer Sekunde von selbst zurück (Doppelklick: sofort). In Kurven schaut der Kopf etwas voraus.
- **3D-Welt:** neue Sicht neben Draufsicht/Cockpit: die ganze Karte in 3D. Ziehen dreht, Mausrad oder zwei Finger zoomen, rechte Taste/Shift schiebt; «🎯 Folgen» hängt die Kamera an das gewählte Fahrzeug, «⌂ Ganze Karte» (oder Doppelklick) zeigt wieder alles.
- Alles liegt im Bild: Zettel mit Person, Weg und Frist (Auto: auf dem Armaturenbrett, Velo und Töff: am Lenker), kleiner Tacho, Navi und Uhr oben rechts.
- **Tempo-Schieber** senkrecht rechts: oben schneller, unten rückwärts, antippen oder ziehen (▲ ▼ geht auch).
- **Hupe**: Mitte vom Lenkrad bzw. Klingel am Lenker. Auf dem Handy liegen Hupe, Überholen, 💬 und «Los!» in einer Leiste unten im Bild.
- **💬 Sprechblase**: Schnellsätze («Fahr du zuerst!», «Ich warte.» …) oder eigener Text bis 60 Zeichen. Alle sehen sie 8 Sekunden über dem Fahrzeug, in der Draufsicht und im 3D, im Mehrspiel auf allen Geräten. Auch auf jeder Fahrzeugkarte gibt es 💬.

## Meine Levels, Spielstände und «Alle Karten»
«📁 Meine» zeigt eigene Levels/Welten (spielen, ✎ bauen, umbenennen, löschen), **Alle Karten** und angefangene Spiele (weiterspielen, löschen). Ein Spiel speichert sich von selbst beim Wechseln oder Verlassen; als Datei sichern und laden geht dort auch.
- **✎ Bauen beginnt immer mit einer leeren Strasse bzw. Welt.** Es gibt keine Startkarten mehr. Eine eigene Karte weiterbauen: in «📁 Meine» bei der Karte «✎ Bauen».
- **Alle Karten (online):** Jede eigene Karte geht automatisch in eine gemeinsame Sammlung (Supabase-Projekt «aneinander-vorbei», Tabelle `karten`). Alle Apps (Browser, Windows, Mac, Linux, Android) sehen dieselben Karten. Ohne Internet bleibt alles auf dem Gerät und wird später hochgeladen. Ändern und löschen kann nur das Gerät, das die Karte gemacht hat (geheimer Schlüssel pro Gerät, Zeile `x-schluessel`). Wer eine fremde Karte verändert, macht daraus eine eigene Kopie. Code: `src/sammlung.js`.

## Fahrzeuge
Neu: **Kleinbus** (24 × 62 mm, kann eine Linie fahren, z. B. `fahrzeug: Kleinbus 4 | …`) und **Neunplätzer** (grosses Auto, 22 × 58 mm). Lange Lastwagen kommen nicht durch Gassen und enge Kurven; dafür gibt es den Neunplätzer.

## Levels prüfen
- Jeder Bau prüft alle eingebauten Levels: `npm run levels` (`tools/levels-check.mjs`). Fehler im Text oder eine Frist, die ein Fahrzeug allein nicht schafft, brechen den Bau ab. Ob alle zusammen lösbar sind, kommt aus `tools/fristen-check.json` oder wird kurz nachgerechnet; sonst gibt es eine Warnung.
- Im Bau-Modus (Strasse und Kachelwelt): Knopf **🔍 Prüfen**. Er meldet, was nicht geht: Fahrzeug kommt nicht um die Kurve, schafft die Frist allein nicht, kommt allein nicht ans Ziel, zwei stehen aufeinander, nicht lösbar – oder «Lösbar – schnellste Lösung in N Runden». Bei «Eine Strasse» auch: «passt bei … cm nicht durch». Die Prüfung läuft im Hintergrund (höchstens 45 s, mit «Abbrechen»); bei «Fertig» läuft sie 3 s mit (Code: `src/pruefen.js`, `src/pruefen-ui.js`).
- `node tools/level-check.mjs strasse 3 5` – Breitensuche (kürzeste Lösung), für kleine Levels.
- `node tools/beam.mjs strasse 12 40 1 300` bzw. `welt 12 …` – Strahlsuche, findet bei grossen Levels eine Lösung und gibt den Plan Runde für Runde aus.
- Neue Levels brauchen die Zeile `stufe: leicht | mittel | schwer | sehr schwer`.

## Kacheln: Breiten, Kreuzungen
- Kachelnamen wie in Excel: Spalte als Buchstabe, Zeile als Zahl (A1 oben links). Im Bau-Modus stehen sie auf jeder Kachel.
- Orte stehen auf der Strassenkachel (im Streifen zwischen Strassenrand und Kachelrand).
- Parkplatz: `kachel: 3 2 Parkplatz NW` = Zufahrten oben und links (1–4 Richtungen; ohne Angabe zur nächsten Strasse). Im Bau-Modus Stufe 1, Parkplatz antippen: «Zufahrt».
- Verschieden breite Strassen laufen an der Kachelkante schräg aufeinander zu (nur Optik).
- **Parkplatz**: 6 Felder (2 × 3). Wer dort startet oder ankommt, steht auf einem Feld und ist nicht im Weg. Feld wählen: auf ein freies Feld tippen.
- **Stadt**: nur Häuser bis an den Rand, nicht befahrbar. Im Cockpit Häuser 1:87 mit Balkonen, Dachaufbauten, Hof und Velo.
- Bau-Modus Kachelwelt: Fahrzeug auf der Karte antippen (ändern, löschen) oder zu einem anderen Ort ziehen (neuer Start). Mehrere Orte pro Fahrzeug («+ Halt»), die Frist gilt beim letzten Ziel. Drei Stufen: 1 «Landschaft + Strassen» (Kachel antippen: Fenster gleich bei der Kachel), 2 «Orte + Fahrzeuge» (mit den Zeiten), 3 «Feinheiten» (Strassenart, Schilder, Vortritt; freiwillig). Die Bauleiste zeigt «Was fehlt noch?». Der Leveltext liegt unter «Für Profis».
- Verschiedene Strassen dürfen direkt aneinanderstossen. Der Übergang ist die Kachelkante: Wer auf die schmalere Kachel fährt, muss schon in seiner Spur sein. `bis=…` (Übergangskachel) geht weiterhin.
- Einmündungen und Kreuzungen können zwei Strassenarten haben: `kachel: 2 1 Hauptstrasse NESW quer=Gasse`. Die Hauptstrasse läuft links–rechts (sonst oben–unten), die Arme quer dazu sind Gasse. Ohne Tafeln hat die breitere Strasse Vortritt. Im Bau-Modus: Feld «Querstrasse».
- Die Kreuzungsmitte ist in vier Viertel geteilt (gestrichelt): rechts abbiegen 1 Viertel, geradeaus 2, links 3.
- **Gasse 35 mm, Brücke 40 mm** (7 bzw. 8 Häuschen): Ambulanz oder Kleinbus kommen in der Gasse nicht mehr an Töff oder Velo vorbei, auf der Brücke schon.
- **Kreisel:** `kachel: 2 2 Quartierstrasse NESW kreisel` (Bau-Modus: Kachel antippen, «⟲ Kreisel»). Ring 40 mm breit (Mittellinie Radius 44 mm), Insel 16 mm mit 8 mm Pflaster (lange Fahrzeuge dürfen darüber). Gegen den Uhrzeigersinn, höchstens 20 km/h, wer drin ist, hat Vortritt. Felder fest und für alle Strassenarten gleich: der Ring ist in 8 Achtel geteilt (Grenzen 22,5° neben jedem Arm); 1 Feld vor der Einfahrt (bis zur Wartelinie mit den Haifischzähnen), 1 Feld Einfahrt (bis zur ersten Achtel-Grenze), 1 Feld pro Ring-Achtel, 1 Feld Ausfahrt. Rechts 4, geradeaus 6, links 8, wenden 10. Wenden im Kreisel geht immer.
- **Autostrasse:** 100 mm, drei Spuren: zwei in eine Richtung (`zwei=E`, sonst nach rechts bzw. unten), eine zurück. «Überholen» heisst dort: in die Mittelspur; die Gegenrichtung darf nicht in die Mitte. Mit `busspur=…` kommt eine Busspur (z. B. fürs Postauto) dazu.
- **Busbahnhof:** zwei Kacheln nebeneinander entlang der Strasse (`kachel: 3 1 Busbahnhof` und `kachel: 4 1 Busbahnhof`; im Bau-Modus setzt der Pinsel die zweite Kachel gleich mit). Drei lange Kanten, auch für den Gelenkbus. Bus, Gelenkbus und Kleinbus mit Start oder Ziel «Busbahnhof» stehen an einer Kante (wie beim Parkplatz).
- **Zurück zum Start:** Im Baukasten beim Fahrzeug «↩ danach zurück zum Start» (Text: `A → B → A`). Die Frist gilt für die Rückkehr.
- **24 Stunden:** Startzeit rund um die Uhr; Fristen, die mehr als 3 Stunden vor dem Start liegen, gelten als nach Mitternacht (Start 22:40, Frist 0:05). Digitaluhr (07:30) neben der Zeigeruhr; Sonne oder Mond im Zifferblatt.

## Aufbau des Quellcodes
```
src/engine/strasse.js   Regeln «Eine Strasse» (aus V1, unverändert)
src/engine/welt.js      Regeln «Kachelwelt» mit Zug und Verkehr (aus V2/V4; neu: routeFrom für Aufträge)
src/engine/auftrag.js   Einzelspiel «Aufträge»: Welt, Auftragsliste, Abholen/Abgeben (Logik)
src/levels/*.js         Levels und Welten als Text
src/draw/pen.js         Zeichenstift Stil D: Fahrzeuge von oben, Orte, Bäume, Tafeln, Uhr
src/ui.js               gemeinsame Bedienung: Kopf, Karten, Meldungen, Töne
src/modes/strasse.js    Spielart Strasse (neu geschrieben)
src/modes/welt.js       Spielart Kachelwelt (Spielablauf, Zeichnen, Verkehrsdienst)
src/modes/welt-hilfen.js     reine Hilfen der Kachelwelt ohne Spielzustand (Farben, Tafeln, Gleise, Wasser, Texte)
src/modes/welt-baukasten.js  Baukasten der Kachelwelt; X = Zugang zum Spielzustand
src/modes/welt-bahn.js       Gleise, Züge, Schranken, Parkplatz, Tunnel, Sperrungen, Sicht
src/modes/welt-auftraege.js  Aufträge (Einzelspiel)
src/modes/welt-karte.js, welt-cockpit.js, welt-verkehr.js, welt-dienst.js, welt-fehler.js, welt-strassen.js
                             Teile der Kachelwelt (Karte zeichnen, Cockpit-Anschluss, Verkehr, Verkehrsdienst, Fehlerstellen, Strassenbild)
src/modes/strasse-karte.js, strasse-cockpit.js, strasse-sperren.js, strasse-sicht.js   Teile von «Eine Strasse»
src/modes/platzplan.js       Platzplan: belegte Flächen (Bäume weg) und makePlatz (wer etwas hinstellt, reserviert Platz)
src/wiederholung.js     Wiederholung am Schluss (Tempo, Spur), für beide Spielarten
src/pruefen.js, pruefen-ui.js   «Prüfen» (im Hintergrund, läuft beim Bauen mit; Meldungen mit Ort für die Markierung)
src/bildspeicher.js     Zeichnungen getrennt vom Leveltext im Browser-Speicher
src/teilen.js           eigenes Level per QR-Code teilen
src/modes/strasse-hilfen.js, strasse-baukasten.js  dasselbe für «Eine Strasse»
src/icons.js            handgezeichnete Symbole; ersetzen die Emoji in Knöpfen und Hinweisen automatisch
src/verwaltung.js       Verwaltung der Online-Karten (…/#verwaltung)
src/net.js              gemeinsam spielen: Spielleitung, Beitreten, QR-Code, Sicht, Speichern
druck/*.js              Druckvorlagen (Spielhefte, Bögen) im Stil D, Karten direkt aus dem Spiel
tools/karten.py         holt die Karten aller Levels und Welten aus dem gebauten Spiel (druck/karten.json)
tools/karten-welten.py  holt die Pläne der Schienen-, Wasser- und Luft-Levels (druck/karten-welten.json, für 16b/21b/22b)
tools/druck.py          macht die PDFs in druck-pdf/ (meldet zu volle Seiten, --bilder für Vorschau)
tools/leerkachel.py     Kachel-Unterlage (Masse aus dem Spielmotor über tools/masse.mjs)
tools/affinity.py       Seiten als SVG für Affinity, alle Grafiken als PNG/SVG, Bausteine (druck/bausteine.js, tools/svgexport.js)
server/server.js        derselbe Server für alle Systeme (auch als Programmdatei und in der Android-App)
tools/build-desktop.mjs Programmdatei für Windows/Mac/Linux (Node.js + Server + Spiel in einer Datei)
app/android/            Android-App: startet server.js mit nodejs-mobile, öffnet das Spiel im Browser
app/icon/               App-Symbol (tools/icon.py)
.github/workflows/      automatischer Bau aller Dateien und Test der App im Android-Emulator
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
- `python3 tools/test-parallel.py` – dieselben Gerätetests, zwei Geräte gleichzeitig (schneller).
- `python3 tools/bildvergleich.py` – zeichnet alle Karten und vergleicht sie mit `test/bilder/basis` (`--basis` macht die neuen Bilder zur Basis).
- `npm run test:geraete` – baut das Spiel und testet die ganze Bedienung auf sechs nachgestellten Geräten plus Mehrspiel und gemeinsames Bauen (Python mit `pip install playwright pillow` und `playwright install chromium`). Ergebnis: `test/bericht.json`, Fotos in `test/fotos/`.

## Updates und öffentlicher Download
- Jeder Bau hat eine Nummer («Bau N», unten auf der Startseite).
- Die Startseite fragt bei GitHub nach, ob es im öffentlichen Repo `sigekaspar/aneinander-vorbei-download` einen neueren Bau gibt. Wenn ja, erscheint ein Hinweis mit dem passenden Download (Windows, Mac, Linux, Android oder Spieldatei).
- Der Bau legt die Dateien dort ab, sobald das Secret `DOWNLOAD_TOKEN` gesetzt ist (Fine-grained Token, nur für dieses Repo, «Contents: Read and write»).

## Eine Strasse: «Hinüber»
- `art: hinüber` im Leveltext: zwei Gruppen. Wer `rechts` fährt, startet links; wer `links` fährt, startet rechts. Ziel: alle auf die andere Seite, keine Orte und Fristen.
- Die Reihenfolge der `fahrzeug:`-Zeilen ist die Aufstellung (erste Zeile = vorne). Vor dem ersten «Los!» stellt jede Seite ihre Reihenfolge mit ▲▼ um (Kasten «Reihenfolge wählen»).
- Bau-Modus: Baukasten → «Spielart: Hinüber»; bei den Fahrzeugen «▲ nach vorne / ▼ nach hinten».
- Level «Der grosse Stau» (`src/levels/hinueber.js`): 10 Fahrzeuge. Erst die eine, dann die andere Seite: 36 Runden.

## Levelwahl
- Knopf «🗂 Levels» (Strasse und Kachelwelt): Kärtchen mit Mini-Karte, Schwierigkeit (★), Anzahl Fahrzeuge und Symbolen für das Besondere (⛴ Schiff, 🚌 Bus, 🚨 Blaulicht, 🚧 Baustelle, 🪨 Steinschlag, 🚸 Fussgänger, 🍕 Lieferung, 🚂 Bahnübergang …).
- Filter nach Schwierigkeit, Anzahl Spielende und Besonderheit. Ein Kärtchen antippen: Vorschau mit grosser Karte, Geschichte, «Neu in diesem Level» und allen Fahrzeugen, dann «▶ Spielen». Code: `src/levelcards.js`.

## Wegwahl in der Kachelwelt
- Liegt auf dem Weg eines Fahrzeugs eine Kreuzung mit einem sinnvollen anderen Weg zum Ziel, erscheint auf seiner Karte «↱ Anderer Weg». Antippen: Es biegt an der nächsten Kreuzung anders ab (Meldung mit Kachel und Umweg). Nochmals antippen: zurück zum alten Weg.
- Nur Wege mit höchstens 15 Feldern Umweg (oder 60 % des Restwegs). Nicht für Linienbusse, Trams, Pizza-Töff und Fahrzeuge mit Zwischenhalten.
- Im Mehrspiel wird die Wahl an alle Geräte geschickt. Code: `routeAlternatives`, `useRoute` in `src/engine/welt.js`.

## Lernpfad
- Kapitel «Lernpfad» zuoberst in der Levelliste (`src/levels/lernpfad.js`). Eine Strasse: 1 Los geht's, 2 Gegenverkehr, 3 Überholen, 4 Die enge Gasse. Kachelwelt: 1 Um die Kurve, 2 Rechts vor links, 3 Stopp!

## Verkehr: andere Wege, Blinker, Verkehrsdienst
- Der graue Verkehr biegt ab und zu an einer der ersten Kreuzungen ab und verlässt dort die Karte (fest ausgewürfelt, alle Geräte sehen dasselbe). Einen Feldschritt vorher blinkt er (orange Punkte).
- **👮 Verkehrsdienst:** Knopf neben «Verkehr». Auf eine Kreuzung tippen: der graue Verkehr von oben/unten hält an; nochmals tippen: von links/rechts; ein drittes Mal: weg. Im Mehrspiel teilt die Spielleitung die Rolle einem Gerät zu (Zeile «👮 Verkehrsdienst»); dieses Gerät ist dann auch bei «Bereit?» dabei.
- **Verkehr selbst einstellen** (Baukasten, bei «Automatischer Verkehr»): von → nach, **Rundkurs** über Stationen (mit Halt an jeder Station) oder **zufällig** von Kartenrand zu Kartenrand; **Abstand** (alle N Minuten) und **bis** wann oder **immer wieder**. Text: `verkehr: Auto | zufällig | 7:31 | alle 4 immer`, `verkehr: Bus | Bahnhofplatz → Schule → Spitalplatz | 7:30 | rund halt 2`.
- `npm run levels` rechnet Welten mit Verkehr neu nach, wenn sich die Verkehrsregeln ändern (`NPCV` in tools/levels-check.mjs und tools/fristen-check.mjs).

## Töne und Fehlerstellen
- Töne: Fanfare bei «geschafft», «Uff, knapp!» bei einem Beinahe-Unfall an der Kreuzung, Tick-Tack bei «Frist knapp!» (einmal pro Fahrzeug).
- Nach einem Unfall bleibt die Stelle rot markiert bis zur nächsten Runde. Fehler beim Bauen und Prüfen, die eine Kachel nennen («Kachel C2», «Sperrung 3,4», „Ortname“), werden auf der Karte rot umrandet.

## Verwaltung der Online-Karten
Adresse `…/#verwaltung` (oder `/verwaltung` am Server). Nur mit dem Verwaltungs-Code; der Code steht nirgends im Spiel und nicht im Repo, die Datenbank kennt nur seinen SHA-256.
- Alle selbst gebauten Karten als Kärtchen mit Mini-Karte, Name, Autor, Datum, Spielart. Filter: Alle, Gemeldet, Zur Freigabe, Empfohlen, Archiv.
- Umbenennen, ins Archiv (unsichtbar, zurückholbar), löschen (zweimal tippen), ★ empfehlen (steht bei allen zuoberst), freigeben, «Meldung erledigt», 🔍 Prüfen, Text ansehen.
- Freigabe-Modus: neue und geänderte Karten sehen die anderen erst nach der Freigabe.
- Sicherung herunterladen (JSON) und wieder einspielen.
- Kinder können fremde Karten mit «⚑ melden» melden (einmal pro Gerät); gemeldete stehen in der Verwaltung zuoberst.
- Datenbank: `supabase/verwaltung.sql` (Spalten archiv, freigegeben, empfohlen, meldungen; Funktionen verwaltung_liste, verwaltung_aktion, verwaltung_einspielen, karte_melden). Code ändern: siehe Kopf der Datei.

## Orte: wo sie stehen dürfen
Ein Ort steht am Strassenrand einer Strassenkachel, aber nie auf dem Wendeplatz (Sackgasse), nie auf der Seite einer Haltestelle und nie in einer Ausweichstelle. Der Baukasten lässt das nicht zu, «🔍 Prüfen» meldet es mit Markierung auf der Karte, und `npm test` prüft alle eingebauten Welten (`ortKonflikte` in src/engine/welt.js). In Seebach ist Grosis Sackgässli darum eine Kachel länger.

## 3D-Fahrzeuge
`src/fahrzeuge3d.js`: alle Fahrzeuge ausser dem Zug, im Stil der Bastelbögen und in den Spielerfarben (Velo mit Fahrerin, Töff, Pizzakurier, Auto als Bastelbogen-Kiste/Familien-Kombi, Polizei, Ambulanz, Feuerwehr, Neunplätzer, Kleinbus, Bus als Stadtbus/Postauto-Form, Lastwagen mit Kasten/Plane, Gelenkbus und Tram mit Faltenbalg). Gleiche Fahrzeugarten wechseln ab. Vorschau: `tools/fahrzeug-vorschau/` (mit `python3 -m http.server` im Projektordner öffnen).

## Android-Datei
Die veröffentlichte App enthält Node nur für Handys (arm64, armv7) und ist darum deutlich kleiner. Für den Emulator-Test baut der Bau zusätzlich `Emulator-Test-x86_64.apk`; diese Datei wird nicht veröffentlicht.

## Level per QR-Code teilen
Bei «📁 Meine» hat jedes eigene Level den Knopf «QR teilen», jede Online-Karte «QR». Der QR-Code enthält die WLAN-Adresse des Servers und das Level (gepackt, `?level=`) bzw. die Kartennummer (`?karte=`). Das andere Gerät öffnet das Level und legt es bei «Meine» ab. Geht nur, wenn das Spiel über den Server läuft.

## Bauen: Antippen, Via, Zug (Bauplan 19.11.2026)
- **«👆 Antippen»** ist ein eigener Knopf neben den Stufen 1, 2, 3 – in beiden Baukästen und in jeder Stufe.
- **Neue Welt / neue Strasse** beginnt leer. Vorgewählt ist die breiteste Strasse (Hauptstrasse).
- **Strassen malen:** Jeder Strich ist eine eigene Strasse. Zwei gerade Strassen nebeneinander bleiben getrennt (keine Kreuzungen von selbst).
- **Via («über einen Ort»):** Fahrzeug antippen, «+ über einen Ort». In der Kachelwelt ein weiterer Ort auf dem Weg, in der Strasse eine Stelle in mm, wo das Fahrzeug kurz anhält (`A → Lädeli 450 → B`).
- **Zug:** Pinsel «Fahrzeug», Art «Zug», auf die Karte tippen. Fehlt Gleis, sagt das Spiel, auf welcher Kachel (und markiert sie).
- **Parkplatz:** Fahrzeuge fahren sichtbar aus dem Parkfeld auf die Strasse.
- **Rückwärts** folgt der Strasse durch Kurven. Wo die Strasse aufhört, geht es nicht weiter rückwärts (nie in Baum oder Haus).
- **Keine Bäume** auf Gleisen, Bahnübergängen und Brücken.
- **Fähnchen mit Namen:** Auf der Karte zeigt ein Fähnchen in der Farbe der Person, wer welches Fahrzeug fährt.
- **Gemeinsam bauen:** Änderungen der Mitbauenden kommen auch an, wenn die Welt gerade noch einen Fehler hat (z. B. zwei Fahrzeuge am gleichen Start). Vorher gingen dabei Fahrzeuge und Orte verloren.

## Tests
- `npm test`: Spielmotor und Regeln. `npm run levels`: alle Levels lösbar.
- `python3 tools/test-parallel.py`: Bedienung auf 6 Geräten und im Netz, mehrere Geräte gleichzeitig (`JOBS=3`). Ausgabe je Gerät in `test/logs/`.
- `python3 tools/bildvergleich.py`: Bilder aller Levels gegen die letzte Basis (`--basis` macht die neuen Bilder zur Basis).

## Fremde Teile

- Bilderkennung im Scanner: U²-Netp (Qin et al., Apache-2.0), aus dem rembg-Release, umgewandelt mit `tools/u2netp-export.py`.
- Rechnen der Bilderkennung: TensorFlow.js core, backend-cpu und backend-webgl (Apache-2.0).
- 3D-Ansicht: three.js (MIT).
