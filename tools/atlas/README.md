# Atlas (Versuch, 26.12.2026)

## Atlas im Menü des Spiels (Beispiel) und 20 Strassenkarten

`beispiel.vite.config.js` baut das unveränderte Spiel und ergänzt dabei nur die Startseite um den Schritt «Karten» (Berner Oberland oder bisherige Karten). `beispiel.mjs` packt dieses Spiel und den Atlas (`spiel/`) in eine Datei, jedes in einem eigenen Rahmen. Die Wahl geht per `postMessage` an `menue()` in `spiel/main.js`.

    npx vite build -c tools/atlas/beispiel.vite.config.js && npx vite build -c tools/atlas/spiel/vite.config.js && node tools/atlas/beispiel.mjs Ziel.html

Je fünf Strassenkarten für Normal, Hinüber, Kachel und Wabe, alle aus `levels.mjs`. «Normal» und «Hinüber» (`REIHEN`) sind abgewickelte echte Strassen: Umgebung und Strassennamen kommen von der Karte, Engstellen, Tunnel und Baustellen sind erfunden. «Hinüber» löst `spiel/gruppen.js` Seite für Seite.

## Echte Linien, Orte, Tempo, Flüsse, Namen (31.12., Nacht)

Alles steht in `spiel/echtes.json.gz` und wird vorher gerechnet, damit das Handy nur noch liest.

- Daten: `echtholen.py` (Haltestellen, Tempolimits, benannte Gebäude, Orte, Gipfel). Die Linien sind Relationen `route=bus|train|funicular` aus dem OpenStreetMap-Planeten (offizieller S3-Spiegel, nur der hinterste Teil der Datei mit den Relationen), gespeichert als Liste `{ id, tags, m: [[Art, Nummer, Rolle], …] }`.
- `buslinien.py`: Linien mit Halten in Reihenfolge, Varianten zusammengelegt. `orteregeln.py`: Orte für Aufträge, Fussgängerstreifen, Tempolimits, Flusslinien, Namen von Gewässern und Gipfeln.
- `linienwege.mjs` legt alles auf Kacheln und Waben. Neu rechnen, wenn sich Netz, `aenderungen.json` oder `flug.json` ändert: je Form `node tools/atlas/linienwege.mjs <linien.json> <echt.json> kachel|waben <Ziel>`, dann `… zusammen <kachel> <waben>`.
- Flüsse sind Ketten von Stücken (`KETTE` in `karte.js`): Sie gehen um Strassenecken herum und kreuzen Strassen nur gerade. Kleine Wege enden am Fluss, wenn sie ihn sonst unterbrächen. Wo es nicht am Stück geht, bleibt eine Lücke von höchstens rund 300 m, das Skript nennt sie.
- `linien.js`: Linie ab einem Halt und Aufträge (Pizza, Schulbus, Lieferung, Post, Feuerwehr, Ambulanz, Taxi). Orte und Strassen sind echt, Hausnummern gewürfelt. `reise.js` gibt dem Spiel die nächsten Halte als `via` und sucht nach einem Umweg den Weg zum nächsten Halt.
- Tempo: Ein Stück mit `lim` gilt statt der Strassenart, ausser ein Fussgängerstreifen oder eine Engstelle bremst stärker. Autos fahren hier bis 120 km/h, Bergbahnen 40.
- `namen.js`: Gewässer, Gipfel (nur sichtbare, mit Blick über das Gelände geprüft) und das Tempo-Schild.
- Übergang in 3D: Die einfache Landschaft (`fernsicht.js`) liegt nur noch knapp unter den genauen Stücken, hat dieselben Farben und kleine Häuser mit roten und grauen Dächern. Die Seitenwände der Stücke sind niedriger (`vorrat.js`).
- Vortritt: `vorfahrt` in `karte.js` bestimmt an jeder Kreuzung die zwei Arme der Hauptstrasse (Klasse 1 bis 3). Die übrigen Arme stehen als `t.v` im Stück: Wer von dort kommt, lässt die Hauptstrasse durch, hält aber nur, wenn jemand kommt. Ohne `t.v` gilt Rechtsvortritt. Kurze Lücken in Hauptstrassen werden geschlossen. In Waben ersetzt wo möglich ein Dreieck aus kurzen Stücken den erfundenen Kreisel.
- Brücken: `bruecken.py <Ordner> br.json xmin ymin xmax ymax` sucht echte Kreuzungen auf zwei Ebenen (`br.json` neben `echt.json`, `linienwege.mjs` nimmt sie mit). `BR` in `karte.js` legt fest, welche Stücke Brücken sind, `t.b` nennt die zwei Arme oben. `hoehen.js` hebt den oberen und senkt den unteren Weg, `bruecke3d.js` baut die Brücke, die Regeln stehen in `vite.config.js` (`stufeVon`). Nur gerade Kreuzungen, nicht über Wasser.
- Lücken der Hauptstrassen: `klappe` in `karte.js` dreht eine Ecke einer schrägen Gleistreppe um, damit die Strasse gerade kreuzen kann. `fuehre` legt fehlende Stücke echter Hauptstrassen neu (höchstens 22). Am See schüttet sie nötigenfalls ein Uferstück auf. In Waben keine.
- Wahrzeichen: `wahrzeichen.py <Ordner> wahr.json xmin ymin xmax ymax` sucht Schlösser, Kirchen, Ruinen, Türme und bekannte Hotels (`wahr.json` neben `echt.json`). `linienwege.mjs` stellt jedes auf das nächste freie Stück, höchstens 110 m daneben. `t.w` nennt die Art, die Formen stehen in `spiel/bauwerke.js` und gelten von oben, in 3D und in der Ferne. Formen und Farben sind vereinfacht und frei gezeichnet, nicht vermessen.
- See und Wald: `spiel/natur.js`. `t.g` nennt bei Seen die Tiefe nach dem Abstand zum Ufer (0 bis 7, `SEE` in `karte.js`), an Land die Höhenstufe (`zone`: bis 720 m Laubwald, ab 1050 m Tannen, ab 1880 m keine Bäume, dafür Felsen). Die Tiefe ist keine gemessene Seetiefe. Schilf, Kies und Stege am Ufer sind erfunden und nach `t.s` verteilt. Die Fernsicht nimmt dieselben Farben und Baumarten.
- Schärfe: `spiel/schaerfe.js` ersetzt `miss` des Spiels. In Fahrt wird das Bild nur gröber, wenn die Grafik bremst (nicht der Rechner), und danach wieder feiner. Im Stand zeichnet es einige Bilder mit höherer Schärfe. Gegen Ruckler: Bodenbilder gehen einzeln zur Grafik (`initTexture` in `vorrat.js`), in Fahrt kommen nur ein oder zwei neue Stücke pro Bild dazu, das Bodenbild der Fernsicht wechselt in acht Streifen.
- Ruckler: `spiel/maler.js` malt die Bodenbilder der 3D-Stücke in einem eigenen Prozess. `vorbau` in `strom.js` baut im Stehen weitere Stücke ringsum, ohne zu zeichnen. `probe` in `vorrat.js` zeichnet beim Wechsel in 3D jeden Stoff einmal winzig, damit die Grafik ihn nicht erst in der Fahrt übersetzt. Der Benchmark nennt unter `langsam`, was in den Bildern über 40 ms geschah.
- Aneinander vorbei: `begegnungen.mjs` sucht an echten Orten enge Stellen mit 2 bis 4 eigenen Fahrzeugen (`spiel/begegnungen.json.gz`). Aufgenommen wird nur, was mit blossem Losfahren stecken bleibt und nach den Regeln des Spiels lösbar ist. Nach jeder Änderung am Netz oder an den Ausweichstellen neu rechnen. Gassen haben auf geraden Stücken alle vier Stücke eine Ausweichstelle. Auf weiten Fahrten kommt ein Teil der grauen Autos auf dem geplanten Weg entgegen (`__gegen` in `reise.js`).
- Waben ohne spitze Kreuzungen: Kommen zwei Strassen nebeneinander an, rückt eine davon über das freie Stück daneben (`ruecke`, `loese` in `karte.js`), zuerst Hauptstrassen, dann alle. Ein Kreisel steht nur, wo eine Hauptstrasse sonst nicht weiterginge (19) oder ein Bus scharf abbiegen muss (`kreis`, 13, sucht `linienwege.mjs`).
- Engen im Wasser mit zweimal Land dazwischen zählen als Fluss, sonst käme kein Schiff durch (`breit` in `karte.js`).
- Muster-Levels: `levels.mjs` sucht zu sechs Ideen (Ort, Geschichte, Fahrzeuge, Störungen) eine Aufstellung, die mit blossem Losfahren stecken bleibt und sich lösen lässt → `spiel/levels.json`. `welt.mjs` lädt die Karte für solche Werkzeuge. Neu rechnen, wenn sich das Netz ändert.
- Niemand bremst von selbst (`krach` in `vite.config.js`): Wer in eine eigene Figur, jemanden zu Fuss oder eine Sperre fahren würde, hat einen Zusammenstoss, und die Minute wird nochmals gefahren. Hinter grauen Autos wird weiter gewartet.
- `vonoben.js`: Fahrzeuge in der Draufsicht mit den Zeichnungen der fertigen Levels (`src/draw`).
- `zielweiser.js`: Schild zum nächsten Halt oder Ziel und Stücke, die beim Verschieben nachwachsen. Bei Aufträgen ist das Navi aus: Jede Abzweigung wird selbst gewählt, «zum Ziel» ist ein Hinweis.
- `__nachMinute`, `__gegen` und `__rat` setzt nur die gespielte Reise (`an()` in `reise.js`). Eine Reise, die nur Wege sucht, darf sie nicht überschreiben.
- App-Wechsel auf dem Handy leert den Grafikspeicher (`webglcontextrestored`): `strom.js`, `vorrat.js`, `vonoben.js` und das Cockpit bauen neu auf.
- Kacheln: kleine Wasserbecken, die nur aus einer Stufe im Fluss entstehen, werden zur Rinne (`karte.js`).
- Fahrplan: `fahrplan.py` liest den offiziellen Fahrplan 2026 (GTFS, Stand 30.5.2026, aus der Mobility Database) und ordnet ihn den Linien zu (`fahrplan.json` neben `echt.json`). Gerechnet für den 9.6. und, wo dann nichts fährt, den 11.7.2026. Auf Linien läuft die Uhr nach Fahrplan: eine Runde sind 1,8 Sekunden (5 m pro Feld, 10 km/h pro Feld und Runde). Wer zu früh ist, wartet am Halt (`fahrplanUhr` in `linien.js`).
- Flüsse dürfen gerade unter der Luftstrecke durch, und `linienwege.mjs` legt sie so oft neu, bis keine Strasse sie mehr unterbricht.
- `bergbahn.js`: eigene, vereinfachte Modelle für Niesen-, Harder- und Beatenbergbahn und die Schynige Platte.
- `vorarbeiten` in `main.js`: Solange die Übersicht offen ist, rechnet die Datei in kleinen Portionen Höhen und Trottoirs rund um den gewählten Ort.
- `linien.py` nimmt jetzt auch Schmalspur und Standseilbahnen, sonst fehlt die Niesenbahn.

## Flüssig, Benchmark, Bergsicht für alle (31.12., Abend)

- `spiel/vorrat.js`: 3D-Stücke werden nur einmal und in kleinen Schritten zwischen den Bildern gebaut, danach nur noch auf ihre Höhe gelegt. Vorher hielt ein Stück mit vielen Häusern das Bild kurz an. `strom.js` legt die Stücke beim Fahrzeug zuerst und verkleinert den genauen Umkreis (`W.guete`), wenn es stockt.
- `spiel/fernsicht.js` gilt jetzt für alle Fahrzeuge und Leute in 3D und Cockpit. Strassen, Gleise und Wasser in der Nähe sind gezeichnete Linien (`zeichne`, in Portionen).
- `karte.js` `vor` und `reise.js` `voraus`: Stücke für die nächste Minute werden während der Fahrt gerechnet.
- Wegsuche des Spiels nur in diesem Bau mit Haufen und frühem Ende (`vite.config.js`), weil sie auf dem offenen See zu lange dauerte.
- Nach dem Benchmark 6 vom Handy (Auto in 3D 27 Bilder pro Sekunde, längster Bauschritt 228 ms): Häuser, Beete und parkierte Autos sind in `vorrat.js` feste Formen (`FORM`, `WAGEN`), die nur verschoben, gedreht und gestreckt werden. Graue Autos wählen an Kreuzungen die Strasse, die grob zum Ziel zeigt, statt den ganzen Weg zu suchen.
- `spiel/pruefung.js`: Knopf «Benchmark» auf der Übersicht, neun Stufen zu 9 Sekunden, Ergebnis als Textdatei. Im Skript: `__karte.messen(dauer, [Stufen])`.

## Neuster Stand 31.12.2026: das echte Spiel auf der echten Karte (`spiel/`)

Entscheid: Der Atlas baut das Spiel nicht mehr nach. `spiel/` rechnet die echte Karte ins Kartenformat des Spiels um und öffnet sie mit `src/landschaft` (Grafik, Regeln, Leute, 3D unverändert).

- Bauen: `npx vite build -c tools/atlas/spiel/vite.config.js` → `build/atlas-spiel/tools/atlas/spiel/index.html`, eine Datei, lädt nichts nach.
- Region: Länge 7.48–7.92, Breite 46.60–46.88 (Münsingen bis Interlaken, 34 × 31 km). Neu erzeugen: `holen.py <Daten> <Box>`, `linien.py <Daten> spiel/oberland.bin <Box>`, `welten.py <Daten> <Ziel> <Box>`, `kacheln.mjs spiel/oberland.bin <Formen mit "/"> spiel/oberland-netz.gz` (nur 25 m, Kacheln und Waben).
- `karte.js`: `region` macht aus dem Netz von `kern.js` Spielstücke; `umkreis` legt die Umgebung eines Stücks, `eins` ein einzelnes, `route` sucht einen groben Weg ohne Abbiegeregeln. Weichen zeigen dorthin, wo die Linie in echt weitergeht. Bei Waben steht dort ein Kreisel, wo sich zwei grosse Strassen in scharfem Winkel träfen (Abbiegen wäre sonst verboten).
- `reise.js`: weite Fahrten. Die Karte wächst um jedes eigene Fahrzeug und fällt weit hinten weg. `genau` sucht den Weg nach den Regeln des Spiels, das Spiel bekommt immer ein Zwischenziel auf der Karte. «Navi» stellt Abzweigungen ein.
- `kamera.js`: Bedienung wie in den Levels (3D: ein Finger dreht, zwei schieben und zoomen; Oben: ein Finger schiebt) und «Folgen».
- `cockpit.js`: Sicht aus jedem Fahrzeug und zu Fuss, mit Innenraum, Spiegel, Tacho und Navi aus `src/welt3d`.
- `vorschlag.js`: «Ändern» merkt Unterschiede zur echten Karte als Vorschläge (localStorage), wendet sie überall an und sichert sie als Datei.
- `wegweiser.js`: welcher Ort (Bahnhof, Hafen) kommt als nächster, wenn man in eine Richtung weiterfährt; gesucht wird in kleinen Portionen. `RAND` nennt die Orte ausserhalb der Karte und gilt nur für `oberland.bin`. `tafeln.js` schreibt es an: Bildrand, Abbiegeknöpfe, Cockpit.
- `aenderungen.json`: angenommene Vorschläge, gehören fest zur Gesamtkarte (auch für Wegsuche und Wegweiser). Neue Vorschlagsdatei: ihre Stücke unter der gleichen Form eintragen. Auf dem Gerät verschwinden sie dann aus der Liste der Vorschläge.
- Höhen: `hoehen.py` macht aus dem Höhenraster (elevation-tiles-prod, skadi N46E007) `oberland-hoehen.gz`. `hoehen.js` gibt jedem Stück eine Höhe, glättet Strassen, Gleise und Bäche und hält Seen flach (die Pegel 558 und 564 m gelten nur für `oberland.bin`). `hoch3d.js` setzt die 3D-Welt darauf: `gezeichnet.js` fragt über die Ergänzungen in `vite.config.js` `W.hoch`; ohne Höhen bleibt alles wie im Spiel. `hoehenlinien.js` zeichnet die Linien in der Ansicht Oben, `tafeln.js` Steigung und Meereshöhe. Keine neuen Kacheln, keine anderen Regeln.. Wege steigen nur in Fahrtrichtung, quer sind sie flach (`bei`); `JE_METER` stellt ein, wie steil alles zusammen wirkt (0,51 wäre massstäblich, jetzt 0,3)
- Beispielflug: `node tools/atlas/flug.mjs` sucht für beide Formen die Luftstrecke Thun–Reichenbach entlang der Täler und schreibt `spiel/flug.json` (neu rechnen, wenn sich das Netz oder `aenderungen.json` ändert). `karte.js` legt daraus Pisten `p` und Luftstrecke `l`, `hoehen.js` (`flug`) die ruhige Flughöhe. Wege unter den Pisten fallen weg
- Tempo beim Fliegen: Auf der echten Karte sind alle Felder gleich lang, also zählt auch in der Luft 1 Feld = 10 km/h (`vite.config.js`: Propeller 25, Jet 40, Helikopter 20, Zeppelin 12 Felder; im Spiel selbst bleibt es bei 100 km/h je Feld)
- Fernsicht: `fernsicht.js` zeigt beim Fliegen überall dort, wo kein Stück des Spiels liegt, eine einfache Landschaft (nah aus der Karte, fern aus `fern.gz`, gebaut mit `fern.py`). Berge werden in der Ferne überhöht. Stücke des Spiels liegen dann nur noch in einem kleinen Umkreis (`strom.js`)
- `strom.js`: zeichnet nur sichtbare Stücke und teilt gleiche Bilder.
- `main.js`: Übersicht mit Suche, «Hier spielen», «Weit fahren …», «Weiter fahren».
- `vite.config.js` ergänzt das Spiel nur für diese Datei (Wasserstück ringsum weiss, beim gewählten Fahrzeug bleiben, Zugriffe für `reise.js`). Passt eine Stelle nicht mehr, bricht der Bau ab.
- Bahn und Strasse kreuzen sich immer als Bahnübergang (keine Brücken übereinander). Ausweichstellen und Hausnummern sind erfunden.

## Vorher (31.12.2026, Morgen): Welt aus den Kacheln und Waben des Spiels

Entscheid: Das Spiel geht vor. Die echte Karte passt sich den Kacheln an. Wo unten noch von `schraeg`, `zuege`, `verbinde` oder `muende` die Rede ist, gilt dieser Abschnitt.

- `kacheln.mjs` legt das Netz für alle vier Formen (Kacheln und Waben, 25 m und 13,05 m) einmal fertig: `thun-spiez-kacheln.gz`. `kern.js` liest es nur noch (`netz`, `kanal`, `weg`).
- `zeichnen.js` verwendet den Zeichencode des Spiels (`baue.mjs` packt ihn als `ZEICHNER` ein, `ersatz.js` ersetzt dabei das Dokument). Nach einem Merge von main neu bauen.
- `fuss.js`: Leute gehen auf dem Trottoir ihrer Seite und wechseln die Strasse nur auf Fussgängerstreifen (`fgPlan`). Fehlt weit und breit einer, entsteht dort einer.
- Ausweichstellen: `buchtBauen` in seite.js, `V.buchtBei` und `v.inBucht` in verkehr.js.
- Aufträge: fünf in `KURZ`. `strecke` und `buchten` legen Ausweichstellen auf die Strecke, `grau` graue Fahrzeuge entgegen, `zaehleVorbei` zählt «Aneinander vorbei».
- «Fahren» lässt die Runden laufen (`losfahren`, `weiterlaufen`), bis `freieRunde` oder der Auftrag etwas zu entscheiden findet. «1 Runde» fährt genau eine.
- seite.js, welten.js, fuss.js und auftraege.js teilen sich einen Bereich: gleiche Funktionsnamen überschreiben sich still.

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
- Graue Züge fahren Thun–Spiez auf den Gleisbändern, links (`bahn`, `zugWagen`). Grauer Verkehr, Leute und graue Züge sind Hintergrund und fahren selbst.
- 3D: `dinge` (feste Teile pro Stück), `graue`, `personen`, `zuege`, `regelbild` (Ampellichter, Schranken), `schaerfe` (Ausgangsschärfe, das Bild regelt bei Bedarf selbst zurück).

Alle Welten (30.12.2026):

- `welten.py` baut `thun-spiez-welten.json.gz`: Wasserlinien, 12 Häfen, 2 Schleusen, Piste, Rollwege, Landeplätze, Bahnhöfe. Erfunden sind die Schleusen (an echten Wehren), «Kieswerk Kanderdelta», «Flusshafen Nord», Standplätze und Flugwege.
- `welten.js` wird von `baue.mjs` in `seite.js` eingesetzt. Netz aus Strecken und Knoten für Bahn, Wasser, Flug und zu Fuss; Regeln aus `src/engine`: Weichen und Signale, Schleusentore und Wasser, Klappbrücken, Schlepper, Startfreigabe, Warteschlaufe, Nebel, Fracht mit Frist und Umladen, Ein- und Aussteigen, Überholen, Ereignisse (Fels, Baustelle, Umzug, Unfall), Blaulicht, Verkehrsdienst.
- 41 eigene Fahrzeuge in `FZ` (`v.w` = strasse, bahn, wasser, flug, fuss). Auf der Strasse stehen neue Fahrzeuge zuerst parkiert (`parkPlatz` sucht Platz ohne Haus).
- 3D: Modelle entstehen erst in der Nähe (`modell`), feste Dinge in `weltdinge`. Wege über einer Schiffslinie werden zu Brücken (`ueberSchiff`). Cockpits sind die des Spiels (`innen` verschiebt sie an die Front).

`bench.js`: Benchmark 4 mit zehn Stufen durch alle Welten und Rechenaufgaben, Ergebnis als Textdatei (unten JSON). `rechnen_ms` ist die Rechenzeit der Seite pro Bild. Zum Prüfen vor dem Laden setzen: `window.__benchTest = { sek: 4, nur: [5, 8] }`, ohne Startseite `window.__still = 1`.

Noch nicht dabei: fertige Levels, Baumodus, Mehrspieler, Gelände mit echten Höhen. Bei sehr dichtem Verkehr berühren sich Fahrzeuge selten kurz. Nahe parallele Strassen können sich auf den Kacheln noch berühren.

## Stand 30.12.2026, Verkehrswege und neustes Spiel

- `verbinde` und `muende` (kern.js): Gleise münden flach ins andere Gleis, erst die letzten 230 m laufen auf dessen Kacheln. Vorher bleiben parallele Bündel getrennt.
- `schraeg`: beste Reihenfolge der Kachelschritte (lange gerade Stücke, wenig Knicke). Keine neuen Kachelformen, Übergänge immer in der Seitenmitte.
- `neben`: Strassen und Wege rücken neben das Gleis, statt auf denselben Kacheln zu laufen. Kreuzungspunkte rücken für alle ihre Strassen gleich, darum passen die Blattränder weiter.
- Regeln aus dem Spiel (Stand main d5e2cc7): grauer Verkehr hält nicht auf Zebrastreifen, wer darauf steht, räumt ihn; zu Fuss höchstens vier Fahrzeuge in der Nähe; in Runden wird eine Strasse in einer Runde ganz überquert; Navi im Cockpit mit echter Karte. Zusätzlich: kein Warten auf dem Bahnübergang.
- `drei.js` ersetzt zwei fehlende Funktionen (`griffHand`, `arm`), die `src/welt3d/lib/cockpit2.js` im Führerstand noch aufruft. Wenn das im Spiel behoben ist, kann die Zeile weg.
- Fehlt noch: fertige Levels, Baumodus, Mehrspieler, echte Höhen.

## Kurze Aufträge (auftraege.js)

Drei Aufträge in Runden auf einem kleinen Stück der echten Karte: «Eng im Kornfeldweg» (Strasse), «Der Zug kommt» (Strasse und Bahn, Steffisburg), «Umsteigen in Thun» (Schiff, Strasse, Bahn). Die Datei beginnt mit dieser Auswahl, der Benchmark steht in den Einstellungen.

- `KURZ` enthält alles, was einen Auftrag ausmacht: Fahrzeuge mit Start und Ziel in Metern, Runde (`bis`), Strassen für «Anderer Weg» (`umweg`), Fracht. Läuft immer mit 25 m pro Kachel, als Kacheln oder Waben.
- Eigene Fahrzeuge im Auftrag haben `selber`: Vor einer Engstelle wartet dann niemand von selbst und niemand weicht von selbst aus. Wer sich in der Enge trifft, muss rückwärts hinaus. Umkehren geht dort nicht.
- Die Punkte 1 bis 4 zeigen, wo ein Strassenfahrzeug nach so vielen Runden ist, wenn nichts dazwischenkommt. Bei Zug und Schiff fehlen sie, weil diese beschleunigen und bremsen.
- «Bis sich zwei treffen» fährt höchstens 8 Runden und hält an, wenn jemand warten muss, jemand ankommt oder sich zwei nahe kommen.
- Keine grauen Fahrzeuge, keine Überraschungen. Keine Runde fährt, bevor alle Blätter des Auftrags gebaut sind.
- Test: `__atlas.auftragLos(0)` und `__atlas.sofort()` (eine Runde ohne Bild).

3D-Fahrzeuge werden im Stand vorgebaut (`vorbauen` in drei.js). Vorher geschah das beim ersten Vorbeifahren und kostete auf einen Schlag bis zu einige hundert Millisekunden.
