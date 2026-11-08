# Aneinander vorbei · Gerätetest

Stand 2026-11-07 18:21 · 782 von 782 Prüfungen bestanden · Dauer 18 Min.

Automatisch mit `python3 test/ui-test.py` (Chromium, Geräte nachgestellt: Bildschirmgrösse, Touch, Pixeldichte). Echte Safari- und Firefox-Browser waren in der Testumgebung nicht verfügbar.

## Übersicht

| Bereich | Desktop 1280 | Laptop 1024 | Tablet hoch | Tablet quer | Handy iPhone | Handy klein |
|---|---|---|---|---|---|---|
| Startseite | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 |
| Eine Strasse | 27/27 | 27/27 | 27/27 | 27/27 | 27/27 | 27/27 |
| Kachelwelt | 28/28 | 28/28 | 28/28 | 28/28 | 28/28 | 28/28 |
| Aufträge | 28/28 | 28/28 | 28/28 | 28/28 | 28/28 | 28/28 |
| Editor Strasse | 24/24 | 24/24 | 24/24 | 24/24 | 24/24 | 24/24 |
| Editor Kachelwelt | 12/12 | 12/12 | 12/12 | 12/12 | 12/12 | 12/12 |

## Server (mehrere Geräte gleichzeitig)

- **Mehrspiel Strasse**: 10/10 – Spielleitung: QR-Code und Geräteliste; zwei Geräte verbunden; Fahrzeuge zugeteilt, jedes Gerät sieht seine Karte; alle bereit → fährt automatisch los; Geräte zeigen die gleiche Zeit; Sicht «nur Cockpit» gilt auf den Geräten; Sicht «frei»: Geräte dürfen umschalten; Spielstand auf dem Server speichern; Spielstand laden; keine Fehler im Browser
- **Mehrspiel Kachelwelt**: 10/10 – Spielleitung: QR-Code und Geräteliste; zwei Geräte verbunden; Fahrzeuge zugeteilt, jedes Gerät sieht seine Karte; alle bereit → fährt automatisch los; Geräte zeigen die gleiche Zeit; Sicht «nur Cockpit» gilt auf den Geräten; Sicht «frei»: Geräte dürfen umschalten; Spielstand auf dem Server speichern; Spielstand laden; keine Fehler im Browser
- **Gemeinsam bauen Strasse**: 9/9 – Spielleitung: QR-Code, Aufteilung, Bauleiste; 2 Teile: jedes Gerät hat einen Teil; Gruppe A baut in Teil A, Spielleitung sieht es; Gruppe B baut in Teil B, Gruppe A sieht es; Gruppe B kann nicht in Teil A bauen; eingescannte Zeichnung erscheint bei allen; «alle zusammen»; auf dem Server sichern; keine Fehler im Browser
- **Gemeinsam bauen Kachelwelt**: 9/9 – Spielleitung: QR-Code, Aufteilung, Bauleiste; 2 Teile: jedes Gerät hat einen Teil; Gruppe A baut in Teil A, Spielleitung sieht es; Gruppe B baut in Teil B, Gruppe A sieht es; Gruppe B kann nicht in Teil A bauen; eingescannte Zeichnung erscheint bei allen; «alle zusammen»; auf dem Server sichern; keine Fehler im Browser

## Was geprüft wird

- **Startseite**: Einzelspiel und Mehrspiel sichtbar; alle Spielarten verlinkt; nichts ragt seitlich hinaus; Verkehr-Schalter; Knöpfe beschriftet, gross genug, nicht abgeschnitten
- **Eine Strasse**: lädt ohne Fehler; nichts ragt seitlich hinaus; Knöpfe beschriftet, gross genug, nicht abgeschnitten; Kopfzeile: Start, Titel, Klappmenü, Uhr sichtbar; Steuerleiste unten fest und ganz sichtbar; alle 9 Levels laden (Karte, Personen, Steuerleiste); Fahrzeug in der Leiste wählen; Tempo + in der Leiste; Tempo − in der Leiste; Fahrzeug mit der Maus ziehen stellt Tempo; «Los!» fährt eine Runde (Uhr läuft weiter); «Runde zurück»; «Neu starten»; Karte vergrössern / verkleinern; Ton an/aus; Geschichte auf- und zuklappen; Sicht «Cockpit»: Cockpit da, Karte weg; Cockpit: Tempo +; Cockpit: Licht; Cockpit: Hupe; Cockpit: Knöpfe passen; Cockpit: «Los!»; Sicht «beides»; Sicht «Draufsicht»; Speichern als Datei; Laden aus Datei; keine Fehler im Browser; Fahrzeug mit dem Finger ziehen stellt Tempo
- **Kachelwelt**: lädt ohne Fehler; nichts ragt seitlich hinaus; Knöpfe beschriftet, gross genug, nicht abgeschnitten; Kopfzeile: Start, Titel, Klappmenü, Uhr sichtbar; Steuerleiste unten fest und ganz sichtbar; alle 10 Levels laden (Karte, Personen, Steuerleiste); Fahrzeug in der Leiste wählen; Tempo + in der Leiste; Tempo − in der Leiste; Fahrzeug mit der Maus ziehen stellt Tempo; «Los!» fährt eine Runde (Uhr läuft weiter); «Runde zurück»; «Neu starten»; Karte vergrössern / verkleinern; Ton an/aus; Geschichte auf- und zuklappen; Verkehr an/aus; Sicht «Cockpit»: Cockpit da, Karte weg; Cockpit: Tempo +; Cockpit: Licht; Cockpit: Hupe; Cockpit: Knöpfe passen; Cockpit: «Los!»; Sicht «beides»; Sicht «Draufsicht»; Speichern als Datei; Laden aus Datei; keine Fehler im Browser; Fahrzeug mit dem Finger ziehen stellt Tempo
- **Aufträge**: lädt ohne Fehler; nichts ragt seitlich hinaus; Knöpfe beschriftet, gross genug, nicht abgeschnitten; Kopfzeile: Start, Titel, Klappmenü, Uhr sichtbar; Steuerleiste unten fest und ganz sichtbar; alle 1 Levels laden (Karte, Personen, Steuerleiste); Fahrzeug in der Leiste wählen; Tempo + in der Leiste; Tempo − in der Leiste; Fahrzeug mit der Maus ziehen stellt Tempo; «Los!» fährt eine Runde (Uhr läuft weiter); «Runde zurück»; «Neu starten»; Karte vergrössern / verkleinern; Ton an/aus; Geschichte auf- und zuklappen; Verkehr an/aus; Sicht «Cockpit»: Cockpit da, Karte weg; Cockpit: Tempo +; Cockpit: Licht; Cockpit: Hupe; Cockpit: Knöpfe passen; Cockpit: «Los!»; Sicht «beides»; Sicht «Draufsicht»; Speichern als Datei; Laden aus Datei; keine Fehler im Browser; Fahrzeug mit dem Finger ziehen stellt Tempo
- **Editor Strasse**: «✎ Bauen» öffnet die Bauleiste und macht eine eigene Kopie; Bauleiste passt aufs Gerät; Ausweichstelle setzen; Haltestelle setzen; Hindernis «insel» setzen; Hindernis «einengung» setzen; Hindernis «unfall» setzen; Hindernis «busspur» setzen; Hindernis «sichtwand» setzen; Fahrzeug setzen; Strassenart ändern; Strassenstück antippen öffnet Menü; Strasse anhängen; Insel ziehen; Radieren; Zeichnung einscannen: Vorschau; Zeichnung auf die Karte setzen; Rückgängig in der Bauleiste; «Baukasten ↓» öffnet den Baukasten; «Fertig» schliesst die Bauleiste; eigenes Level bleibt nach Neuladen; Text bearbeiten und übernehmen; + Neues Level; keine Fehler im Browser
- **Editor Kachelwelt**: «✎ Bauen» öffnet die Bauleiste und macht eine eigene Kopie; Bauleiste passt aufs Gerät; Strasse über Kacheln malen; Wasser malen; Ort: Auswahl erscheint; Ort setzen; Zeichnung setzen; Zeichnung ziehen; Radieren; Antippen öffnet die Kachel im Baukasten; ⚄ Zufallswelt; keine Fehler im Browser

## Gefunden und behoben
- Baukasten Strasse: Unfall/Baustelle einstellen stürzte ab (fehlender Name im alten Code). Dazu prüft jetzt `npm test` den ganzen Quellcode auf fehlende Namen.
- Handy: Kopfzeile lief über den Rand («+ Neues Level» abgeschnitten); Klappmenü jetzt über die ganze Breite, Knöpfe darunter.
- Kleines Handy: Bauleiste deckte die halbe Karte zu; jetzt kompakt, und beim Bauen verschwindet die Steuerleiste unten.
- Kleines Handy: − und + im Cockpit waren nur 27 px breit; jetzt mindestens 44 px.
- Hupe im Cockpit zeigt «HUP!» sofort, auch wenn das Cockpit gerade nicht im Bild ist.
- Bauen: Strassen am Kartenrand verlieren ihre Ausfahrt nicht mehr, wenn daneben gebaut wird.

## Nicht automatisch prüfbar
- Echte Kamera-Aufnahme (getestet mit einem Foto einer Zeichnung), Ton, echte iPhone/iPad-Safari und Firefox. Bitte einmal von Hand auf einem iPad und einem Android-Handy ausprobieren.
