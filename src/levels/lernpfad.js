/* Lernpfad: kurze Einführungslevels, jedes zeigt genau eine Regel. Fristen grosszügig. */
export const LERN_STRASSE = [
  `name: Lernpfad 1: Los geht's
stufe: leicht
kapitel: Lernpfad
start: 7:30
geschichte: Mira fährt zur Bäckerei. Stell mit + ein, wie schnell sie fährt, und drück «Los!». Eine Runde ist eine Minute. Je schneller, desto weiter.
ende: Angekommen! So einfach geht es, wenn niemand sonst unterwegs ist.
strasse: Dorfstrasse 600
fahrzeug: Auto | Mira | Zuhause → Bäckerei | rechts | 70 | 7:40 | Will frische Brötchen.`,
  `name: Lernpfad 2: Gegenverkehr
stufe: leicht
kapitel: Lernpfad
start: 7:30
geschichte: Jetzt kommt Jonas entgegen. Jedes Fahrzeug hat seine eigene Spur. Stellt beide ein und drückt zusammen «Los!».
ende: Aneinander vorbei, ohne zu bremsen. Auf einer breiten Strasse ist das leicht.
strasse: Dorfstrasse 600
fahrzeug: Auto | Mira | Zuhause → Bäckerei | rechts | 70 | 7:40 | Will frische Brötchen.
fahrzeug: Auto | Jonas | Bahnhof → Schule | links | 540 | 7:40 | Muss in die Schule.`,
  `name: Lernpfad 3: Überholen
stufe: leicht
kapitel: Lernpfad
start: 7:30
geschichte: Opa Fritz fährt gemütlich Velo. Lea will schneller vorwärts. Mit «⇆ Überholen» wechselt sie auf die linke Spur – aber nur, wenn dort niemand entgegenkommt!
ende: Gut überholt. Erst schauen, dann hinüber, dann zurück auf die eigene Spur.
strasse: Dorfstrasse 840
fahrzeug: Velo | Opa Fritz | Zuhause → Markt | rechts | 200 | 7:50 | Hat es nicht eilig.
fahrzeug: Auto | Lea | Zuhause → Tierarzt | rechts | 80 | 7:40 | Der Hamster wartet.`,
  `name: Lernpfad 4: Die enge Gasse
stufe: leicht
kapitel: Lernpfad
start: 7:30
geschichte: In der Gasse hat nur ein Auto Platz. Bei der Ausweichstelle kann eines warten. Sprecht ab: Wer fährt zuerst?
ende: Abgesprochen und aneinander vorbei. Das ist der ganze Trick des Spiels.
strasse: Dorfstrasse 210
strasse: Gasse 330
strasse: Dorfstrasse 210
ausweichstelle: 330 420 unten
fahrzeug: Auto | Mira | Zuhause → Bäckerei | rechts | 70 | 7:44 | Will frische Brötchen.
fahrzeug: Auto | Jonas | Bahnhof → Schule | links | 690 | 7:44 | Muss in die Schule.`
];

export const LERN_WELT = [
  `name: Lernpfad 1: Um die Kurve
stufe: leicht
kapitel: Lernpfad
start: 7:30
geschichte: In der Kachelwelt fährt jedes Fahrzeug seinem Weg nach. Stell das Tempo ein und drück «Los!». In der Kurve geht es langsamer.
ende: Angekommen. Die Strichlinie auf der Karte zeigt immer den Weg.
karte: 3 3
kachel: 0 1 Dorfstrasse EW
kachel: 1 1 Dorfstrasse WS
kachel: 1 2 Dorfstrasse NS
ort: Zuhause 0 1 N
ort: Schule 1 2 E
fahrzeug: Auto | Mira | Zuhause → Schule | 7:45 | Will pünktlich in der Schule sein.`,
  `name: Lernpfad 2: Rechts vor links
stufe: leicht
kapitel: Lernpfad
start: 7:30
geschichte: An der Kreuzung ohne Tafeln gilt: Wer von rechts kommt, darf zuerst. Schaut genau, wer wem Vortritt geben muss.
ende: Rechts vor links – das gilt auf jeder Kreuzung ohne Tafel.
karte: 3 3
kachel: 1 0 Dorfstrasse NS
kachel: 0 1 Dorfstrasse EW
kachel: 1 1 Dorfstrasse NESW
kachel: 2 1 Dorfstrasse EW
kachel: 1 2 Dorfstrasse NS
ort: Bäckerei 0 1 N
ort: Post 2 1 S
ort: Kiosk 1 0 E
ort: Schule 1 2 W
fahrzeug: Auto | Mira | Bäckerei → Post | 7:45 | Bringt einen Brief.
fahrzeug: Auto | Jonas | Kiosk → Schule | 7:45 | Hat die Zeitung geholt.`,
  `name: Lernpfad 3: Stopp!
stufe: leicht
kapitel: Lernpfad
start: 7:30
geschichte: Bei der Stopp-Tafel muss man ganz anhalten (0 km/h) und schauen. Erst dann darf man weiter, wenn frei ist.
ende: Angehalten, geschaut, gefahren. So geht Stopp.
karte: 3 3
kachel: 0 1 Dorfstrasse EW
kachel: 1 1 Dorfstrasse ESW stop=S
kachel: 2 1 Dorfstrasse EW
kachel: 1 2 Dorfstrasse NS
ort: Bäckerei 0 1 N
ort: Post 2 1 N
ort: Schule 1 2 W
fahrzeug: Auto | Mira | Bäckerei → Post | 7:45 | Bringt einen Brief.
fahrzeug: Auto | Jonas | Schule → Bäckerei | 7:45 | Will ein Gipfeli.`
];
