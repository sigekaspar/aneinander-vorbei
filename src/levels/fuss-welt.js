/* Welt «Zu Fuss» (ab 25.12.2026): Leute zu Fuss mit den Pfeiltasten, Fahrzeuge wie in der Strassenwelt. Je fünf Levels für Normal (eine
   Strecke), Kachel und Wabe. Zeilen für Trottoir, Zebrastreifen usw.: src/engine/welt-fuss.js.
   Fristen: tools/fuss-welt-loesen.mjs sucht eine Lösung; die Wunschzeiten liegen 1 bis 3 Minuten nach der dort gefundenen Ankunft. */
const reihe = (n, art, extra = {}) => Array.from({ length: n }, (_, x) => `kachel: ${x} 1 ${extra[x] || art + " EW"}`).join("\n");

const NORMAL = [
  `name: Normal 1: Brötchen holen
stufe: leicht
start: 7:30
karte: 6 3
geschichte: Herr Ott im Rollstuhl und Lea mit dem Kinderwagen kommen sich auf dem Trottoir entgegen. Zusammen sind sie zu breit. Und Mia muss über die Strasse.
ende: Alle sind da, und niemand musste drängeln.
${reihe(6, "Dorfstrasse")}
kachel: 1 0 Wiese
kachel: 4 0 Park
kachel: 2 2 Wiese
ort: Bäckerei 1 1 N
ort: Kiosk 4 1 N
ort: Zuhause Mia 1 1 S
ort: Schule 4 1 S
ort: Garage 0 1 S
ort: Brunnen 5 1 N
trottoir: alle
zebra: 2 1 M
nische: 3 1 N 0
hindernis: 3 1 S 4 abfall
fahrzeug: Auto | Herr Rossi | Garage → Schule | 7:38 | Bringt Bälle in die Schule.
fahrzeug: Velo | Lina | Brunnen → Bäckerei | 7:43 | Hat Hunger.
fahrzeug: Kleinbus | Frau Frei | Garage → Kiosk | 7:44 | Bringt die zweite Post. | ab 7:36
fahrzeug: Auto | Mama Huber | Brunnen → Garage | 7:48 | Fährt nach Hause. | ab 7:39
zufuss: Rollstuhl | Herr Ott | Bäckerei → Kiosk | 7:43 | Holt die Zeitung.
zufuss: Kinderwagen | Lea | Kiosk → Bäckerei | 7:47 | Kauft Brot.
zufuss: Kind | Mia | Zuhause Mia → Bäckerei → Schule | 7:50 | Holt zuerst ein Gipfeli.`,
  `name: Normal 2: Nur auf einer Seite
stufe: leicht
start: 7:30
karte: 7 3
geschichte: In der Mitte gibt es nur auf einer Seite ein Trottoir, einmal oben und einmal unten. Alle müssen hinüber. Der Lieferwagen hält unterwegs beim Laden.
ende: Hinüber und herüber, alle sind angekommen.
${reihe(7, "Dorfstrasse")}
kachel: 1 0 Park
kachel: 5 2 Wiese
kachel: 3 0 Wiese
ort: Post 0 1 N
ort: Laden 2 1 S
ort: Café 6 1 N
ort: Kita 5 1 S
ort: Zuhause Rosa 1 1 S
ort: Spielplatz 6 1 S
trottoir: alle
ohne: 2 1 N
ohne: 4 1 S
zebra: 1 1 M
zebra: 3 1 M
zebra: 5 1 M
nische: 3 1 S -4
nische: 4 1 N 3
fahrzeug: Kleinbus | Frau Frei | Post → Laden → Kita | 7:40 | Liefert Pakete aus.
fahrzeug: Auto | Herr Rossi | Café → Post | 7:42 | Bringt einen Brief zur Post.
fahrzeug: Auto | Mama Huber | Post → Spielplatz | 7:49 | Holt Tim ab. | ab 7:39
fahrzeug: Velo | Lina | Café → Zuhause Rosa | 7:57 | Bringt Rosa die Brille nach. | ab 7:42
zufuss: Rollator | Rosa | Zuhause Rosa → Café | 7:56 | Trifft ihre Freundin.
zufuss: Kinderwagen | Lea | Kita → Post | 7:55 | Holt ein Paket.
zufuss: Kind | Mia | Post → Spielplatz | 7:54 | Will auf die Schaukel.`,
  `name: Normal 3: Die Baustelle
stufe: mittel
start: 7:30
karte: 7 3
geschichte: Das Trottoir ist an zwei Stellen aufgerissen. Durch die Lücke passt immer nur eine Person. Das Postauto fährt dreimal an den Rand.
ende: Trotz Baustelle sind alle da. Das Loch ist morgen zu.
${reihe(7, "Quartierstrasse")}
kachel: 2 0 Wiese
kachel: 4 2 Park
ort: Post 0 1 S
ort: Zuhause Ott 1 1 N
ort: Apotheke 3 1 N
ort: Bibliothek 5 1 N
ort: Schule 6 1 S
ort: Laden 3 1 S
ort: Werkstatt 6 1 N
trottoir: alle
zebra: 1 1 M
zebra: 4 1 M
hindernis: 2 1 N 0 baustelle
hindernis: 5 1 S 0 baustelle
hindernis: 4 1 N -4 velo
nische: 2 1 N -4
nische: 4 1 N 4
nische: 2 1 S 0
fahrzeug: Kleinbus | Frau Frei | Post → Laden → Schule | 7:44 | Fährt die Post aus.
fahrzeug: Auto | Herr Rossi | Werkstatt → Zuhause Ott | 7:46 | Repariert den Lift.
fahrzeug: Velo | Lina | Schule → Post | 7:46 | Bringt eine Karte zur Post.
fahrzeug: Auto | Beni | Werkstatt → Laden → Post | 7:51 | Bringt eine Schaufel für das Loch. | ab 7:37
zufuss: Rollstuhl | Herr Ott | Zuhause Ott → Bibliothek | 7:50 | Bringt drei Bücher zurück.
zufuss: Kinderwagen | Lea | Bibliothek → Apotheke → Zuhause Ott | 7:46 | Holt Hustensaft.
zufuss: Kind | Mia | Post → Schule | 7:48 | Darf nicht zu spät kommen.
zufuss: Rollator | Rosa | Laden → Werkstatt | 7:47 | Holt ihren Rollator-Korb.`,
  `name: Normal 4: Grauer Morgenverkehr
stufe: schwer
start: 7:30
karte: 7 3
geschichte: Jetzt fahren auch graue Autos durch, und die steuert niemand von euch. Sie halten nur, wenn jemand schon am Zebrastreifen wartet.
ende: Luege, lose, laufe: Alle sind sicher drüben.
${reihe(7, "Dorfstrasse")}
kachel: 1 2 Wiese
kachel: 5 0 Park
ort: Bäckerei 1 1 N
ort: Kiosk 3 1 S
ort: Schule 5 1 S
ort: Bank 5 1 N
ort: Coiffeur 1 1 S
ort: Garage 6 1 N
ort: Tor West 0 1 N
ort: Tor Ost 6 1 S
trottoir: alle
zebra: 2 1 M
zebra: 4 1 M
hindernis: 3 1 N 0 tisch
nische: 3 1 N -4
nische: 3 1 N 4
fahrzeug: Kleinbus | Frau Frei | Garage → Bäckerei | 7:38 | Holt zwanzig Brote.
fahrzeug: Auto | Herr Rossi | Coiffeur → Kiosk → Schule | 7:37 | Bringt Zeitungen.
verkehr: Auto | Tor West → Tor Ost | 7:32 | alle 4 bis 7:50
verkehr: Auto | Tor Ost → Tor West | 7:34 | alle 5 bis 7:50
fahrzeug: Velo | Lina | Garage → Coiffeur | 7:50 | Will kurze Haare. | ab 7:37
zufuss: Rollstuhl | Herr Ott | Bäckerei → Bank | 7:45 | Hebt Geld ab.
zufuss: Kinderwagen | Lea | Bank → Coiffeur | 7:48 | Hat einen Termin.
zufuss: Kind | Mia | Coiffeur → Bäckerei → Schule | 7:50 | Holt ein Gipfeli für die Pause.
zufuss: Rollator | Rosa | Schule → Kiosk | 7:40 | Kauft ein Los.`,
  `name: Normal 5: Samstagsmarkt
stufe: schwer
start: 9:00
karte: 8 3
geschichte: Markt an der Dorfstrasse! Überall stehen Tische, alle haben etwas zu erledigen, und dazwischen fährt der graue Verkehr.
ende: Der Markt ist aus. Alle haben, was sie brauchten.
${reihe(8, "Dorfstrasse")}
kachel: 1 0 Park
kachel: 4 2 Wiese
kachel: 6 0 Wiese
ort: Kirche 0 1 N
ort: Käsestand 2 1 N
ort: Blumenstand 5 1 N
ort: Post 7 1 N
ort: Schulhaus 1 1 S
ort: Kiosk 3 1 S
ort: Brunnen 6 1 S
ort: Tor West 0 1 S
ort: Tor Ost 7 1 S
trottoir: alle
zebra: 1 1 M
zebra: 4 1 M
zebra: 6 1 M
hindernis: 3 1 N 0 tisch
hindernis: 5 1 S 0 tisch
hindernis: 2 1 S 3 velo
nische: 3 1 N -4
nische: 4 1 N 4
nische: 4 1 S 3
nische: 2 1 S -3
fahrzeug: Kleinbus | Frau Frei | Kirche → Kiosk → Brunnen | 9:11 | Verteilt die Post.
fahrzeug: Auto | Herr Rossi | Post → Blumenstand → Käsestand | 9:14 | Bringt Kisten an die Stände.
fahrzeug: Velo | Lina | Brunnen → Schulhaus | 9:16 | Muss zur Probe.
verkehr: Auto | Tor West → Tor Ost | 9:03 | alle 5 bis 9:25
verkehr: Töff | Tor Ost → Tor West | 9:05 | alle 6 bis 9:25
zufuss: Rollstuhl | Herr Ott | Kirche → Blumenstand | 9:21 | Kauft Tulpen.
zufuss: Kinderwagen | Lea | Post → Käsestand | 9:18 | Nimmt ein Stück Bergkäse.
zufuss: Kind | Mia | Schulhaus → Brunnen → Post | 9:19 | Füllt die Flasche.
zufuss: Rollator | Rosa | Blumenstand → Kiosk | 9:12 | Kauft die Zeitung.
zufuss: Joggerin | Sara | Brunnen → Kirche | 9:15 | Dreht ihre Runde.`
];

const KACHEL = [
  `name: Kachel 1: Seebach zu Fuss
stufe: leicht
start: 7:30
karte: 5 4
geschichte: Heute sind in Seebach auch Leute zu Fuss unterwegs. Solange jemand auf dem Zebrastreifen geht, warten die Fahrzeuge. Herr Ott und Lea kommen auf dem Trottoir nicht aneinander vorbei.
ende: Alle sind da, zu Fuss und auf Rädern. Niemand musste rennen.
kachel: 2 0 Gasse NS bis=Dorfstrasse
kachel: 4 0 Park
kachel: 0 1 Dorfstrasse ESW quer=Quartierstrasse
kachel: 1 1 Dorfstrasse EW
kachel: 2 1 Dorfstrasse NESW
kachel: 3 1 Dorfstrasse EW
kachel: 4 1 Dorfstrasse EW
kachel: 0 2 Quartierstrasse NS
kachel: 2 2 Dorfstrasse NS
kachel: 0 3 Quartierstrasse N
kachel: 2 3 Dorfstrasse NS
kachel: 1 2 Park
ort: Kirche 1 1 N
ort: Coiffeur Locke 1 1 S
ort: Pfarrhaus 3 1 N
ort: Schulhaus 4 1 S
ort: Turnhalle 4 1 N
ort: Post 2 2 W
ort: Kiosk 2 2 E
ort: Grosi 0 2 E
trottoir: alle
zebra: 2 1 N
zebra: 2 1 S
zebra: 0 1 S
zebra: 1 1 M
zebra: 3 1 M
nische: 1 1 N 5
nische: 3 1 N -5
hindernis: 3 1 N -1 baustelle
fahrzeug: Auto | Herr Rossi | Kiosk → Pfarrhaus | 7:40 | Bringt die Zeitung ins Pfarrhaus.
fahrzeug: Velo | Lina | Turnhalle → Coiffeur Locke | 7:40 | Hat einen Termin beim Coiffeur.
fahrzeug: Auto | Mama Huber | Kirche → Schulhaus | 7:38 | Bringt den vergessenen Turnsack.
fahrzeug: Kleinbus | Frau Frei | Turnhalle → Kirche | 7:43 | Fährt den Chor zur Kirche. | ab 7:35
fahrzeug: Auto | Herr Meili | Grosi → Schulhaus | 7:46 | Holt seine Enkelin. | ab 7:36
zufuss: Kind | Mia | Post → Turnhalle | 7:45 | Hat Turnen.
zufuss: Rollstuhl | Herr Ott | Kirche → Turnhalle | 7:44 | Schaut beim Training zu.
zufuss: Kinderwagen | Lea | Turnhalle → Coiffeur Locke | 7:46 | Will zum Coiffeur.
zufuss: Rollator | Rosa | Kiosk → Post | 7:42 | Bringt einen Brief zur Post.`,
  `name: Kachel 2: Rund ums Viertel
stufe: leicht
start: 7:30
karte: 5 4
geschichte: Vier Strassen rund um den Park. Der Postbus dreht seine Runde und hält bei drei Häusern. Wer zu Fuss geht, sucht den kürzesten Weg.
ende: Einmal rundherum, und alle sind da.
kachel: 1 1 Quartierstrasse ES
kachel: 2 1 Quartierstrasse EW
kachel: 3 1 Quartierstrasse ESW
kachel: 4 1 Quartierstrasse EW
kachel: 1 2 Quartierstrasse NES
kachel: 2 2 Quartierstrasse EW
kachel: 3 2 Quartierstrasse NSW
kachel: 0 3 Quartierstrasse EW
kachel: 1 3 Quartierstrasse NEW
kachel: 2 3 Quartierstrasse EW
kachel: 3 3 Quartierstrasse NW
ort: Bäckerei 2 1 N
ort: Post 1 2 W
ort: Laden 2 2 S
ort: Kita 3 2 E
ort: Zuhause Rosa 4 1 N
ort: Schule 0 3 N
ort: Werkstatt 4 1 S
trottoir: alle
zebra: 3 1 E
zebra: 1 2 E
zebra: 3 2 W
zebra: 1 3 W
zebra: 1 3 N
zebra: 2 1 M
nische: 2 1 N -5
nische: 2 3 N 0
hindernis: 2 1 N 3 abfall
fahrzeug: Kleinbus | Frau Frei | Post → Bäckerei → Kita → Laden | 7:43 | Dreht die Postrunde.
fahrzeug: Auto | Herr Rossi | Werkstatt → Schule | 7:43 | Bringt den Beamer zurück.
fahrzeug: Velo | Lina | Werkstatt → Bäckerei → Schule | 7:54 | Holt Znüni für die Klasse. | ab 7:36
zufuss: Rollstuhl | Herr Ott | Post → Bäckerei → Zuhause Rosa | 7:48 | Bringt Rosa Kuchen.
zufuss: Kinderwagen | Lea | Zuhause Rosa → Kita | 7:40 | Bringt Tim in die Kita.
zufuss: Kind | Mia | Bäckerei → Schule | 7:45 | Hat um Viertel vor acht Schule.
zufuss: Rollator | Rosa | Werkstatt → Bäckerei | 7:46 | Holt Brot.`,
  `name: Kachel 3: Die enge Gasse
stufe: mittel
start: 7:30
karte: 6 4
geschichte: In der Gasse gibt es nur auf einer Seite ein Trottoir. Die Autos kommen dort auch nicht aneinander vorbei. Wer wartet, wer geht zuerst?
ende: Durch die Gasse gekommen, ohne Hupen.
kachel: 0 1 Dorfstrasse EW
kachel: 1 1 Dorfstrasse ESW quer=Gasse
kachel: 2 1 Dorfstrasse EW
kachel: 3 1 Dorfstrasse EW
kachel: 4 1 Dorfstrasse ESW quer=Quartierstrasse
kachel: 5 1 Dorfstrasse EW
kachel: 1 2 Gasse NS
kachel: 4 2 Quartierstrasse NS
kachel: 0 3 Quartierstrasse EW
kachel: 1 3 Quartierstrasse NEW
kachel: 2 3 Quartierstrasse EW
kachel: 3 3 Quartierstrasse EW
kachel: 4 3 Quartierstrasse NW
kachel: 2 0 Wiese
kachel: 5 2 Park
ort: Rathaus 0 1 N
ort: Käserei 3 1 N
ort: Schule 5 1 N
ort: Museum 5 1 S
ort: Mühle 0 3 N
ort: Laden 2 3 N
ort: Zuhause Mia 4 2 E
trottoir: alle
ohne: 1 2 W
zebra: 1 1 S
zebra: 1 1 E
zebra: 4 1 S
zebra: 4 1 W
zebra: 1 3 E
zebra: 1 3 W
nische: 1 2 E 0
nische: 2 1 N 4
hindernis: 3 1 S 0 velo
hindernis: 3 1 N 5 abfall
fahrzeug: Auto | Herr Rossi | Rathaus → Mühle | 7:39 | Holt zwei Säcke Mehl.
fahrzeug: Auto | Mama Huber | Laden → Käserei | 7:45 | Bringt Milch.
fahrzeug: Kleinbus | Frau Frei | Museum → Rathaus | 7:42 | Fährt eine Gruppe ins Rathaus.
fahrzeug: Velo | Lina | Schule → Mühle | 7:56 | Mahlt Korn mit der Klasse. | ab 7:38
fahrzeug: Auto | Herr Meili | Mühle → Rathaus | 7:48 | Bringt Brot ins Rathaus. | ab 7:40
zufuss: Rollstuhl | Herr Ott | Mühle → Rathaus | 7:50 | Bringt dem Gemeinderat Brot.
zufuss: Kinderwagen | Lea | Rathaus → Laden | 7:47 | Geht einkaufen.
zufuss: Kind | Mia | Zuhause Mia → Käserei → Schule | 7:45 | Holt ein Joghurt.
zufuss: Rollator | Rosa | Schule → Museum | 7:45 | Geht ins Museum.`,
  `name: Kachel 4: Schulbeginn
stufe: schwer
start: 7:40
karte: 6 4
geschichte: Vor der Schule wollen alle gleichzeitig über die Strasse, und der graue Verkehr rollt. Wer am Zebrastreifen wartet, bekommt in der nächsten Runde Vortritt.
ende: Es läutet. Alle sind drinnen.
kachel: 0 1 Dorfstrasse EW
kachel: 1 1 Dorfstrasse NEW quer=Quartierstrasse
kachel: 2 1 Dorfstrasse EW
kachel: 3 1 Dorfstrasse ESW quer=Quartierstrasse
kachel: 4 1 Dorfstrasse EW
kachel: 5 1 Dorfstrasse EW
kachel: 1 0 Quartierstrasse NS
kachel: 3 2 Quartierstrasse NS
kachel: 3 3 Quartierstrasse NEW
kachel: 4 3 Quartierstrasse EW
kachel: 5 3 Quartierstrasse EW
kachel: 2 3 Quartierstrasse EW
kachel: 1 3 Quartierstrasse EW
kachel: 0 3 Quartierstrasse EW
kachel: 5 2 Wiese
ort: Schule 2 1 S
ort: Kita 4 1 N
ort: Tor West 0 1 N
ort: Tor Ost 5 1 N
ort: Zuhause Mia 1 0 W
ort: Bäckerei 0 1 S
ort: Turnhalle 4 1 S
ort: Post 1 3 N
ort: Zuhause Rosa 5 3 N
trottoir: alle
zebra: 1 1 N
zebra: 1 1 E
zebra: 3 1 S
zebra: 3 1 W
zebra: 3 3 E
zebra: 3 3 W
zebra: 4 1 M
nische: 2 1 N 2
nische: 3 2 W 0
nische: 1 1 S 2
hindernis: 2 1 N -3 baustelle
fahrzeug: Kleinbus | Frau Frei | Post → Schule → Zuhause Mia | 7:55 | Bringt Bastelkisten und ein Paket.
fahrzeug: Velo | Lina | Zuhause Rosa → Schule | 7:53 | Lina ist die Lehrerin.
verkehr: Auto | Tor West → Tor Ost | 7:42 | alle 4 bis 8:05
verkehr: Auto | Tor Ost → Tor West | 7:43 | alle 5 bis 8:05
zufuss: Kind | Mia | Zuhause Mia → Bäckerei → Schule | 7:55 | Holt noch ein Gipfeli.
zufuss: Rollstuhl | Herr Ott | Bäckerei → Kita | 7:57 | Liest in der Kita vor.
zufuss: Kinderwagen | Lea | Kita → Post | 7:58 | Gibt ein Paket auf.
zufuss: Rollator | Rosa | Zuhause Rosa → Turnhalle | 7:56 | Macht beim Seniorenturnen mit.`,
  `name: Kachel 5: Dorffest
stufe: schwer
start: 14:00
karte: 6 5
geschichte: Das halbe Dorf ist auf den Beinen. Fünf Leute zu Fuss, drei Fahrzeuge, grauer Verkehr und viele Tische auf dem Trottoir.
ende: Die Musik spielt, und alle sind da!
kachel: 0 1 Dorfstrasse EW
kachel: 1 1 Dorfstrasse ESW quer=Quartierstrasse
kachel: 2 1 Dorfstrasse EW
kachel: 3 1 Dorfstrasse EW
kachel: 4 1 Dorfstrasse ESW quer=Quartierstrasse
kachel: 5 1 Dorfstrasse EW
kachel: 1 2 Quartierstrasse NS
kachel: 4 2 Quartierstrasse NS
kachel: 0 3 Quartierstrasse EW
kachel: 1 3 Quartierstrasse NEW
kachel: 2 3 Quartierstrasse EW
kachel: 3 3 Quartierstrasse EW
kachel: 4 3 Quartierstrasse NEW
kachel: 5 3 Quartierstrasse EW
kachel: 2 2 Park
kachel: 3 2 Park
kachel: 1 4 Wiese
ort: Tor West 0 1 N
ort: Tor Ost 5 1 N
ort: Kirche 2 1 N
ort: Festzelt 3 1 S
ort: Glacewagen 1 2 W
ort: Bühne 4 2 E
ort: Schulhaus 2 3 S
ort: Post 0 3 S
ort: Käserei 5 3 S
ort: Bahnhof 0 1 S
trottoir: alle
zebra: 1 1 S
zebra: 1 1 W
zebra: 4 1 S
zebra: 4 1 E
zebra: 1 3 N
zebra: 1 3 E
zebra: 4 3 N
zebra: 4 3 W
zebra: 2 1 M
nische: 3 1 N 0
nische: 2 3 S -5
nische: 3 3 S 2
nische: 1 2 E 0
hindernis: 3 1 S -5 tisch
hindernis: 2 3 N 0 tisch
hindernis: 3 1 N 5 tisch
fahrzeug: Kleinbus | Frau Frei | Post → Schulhaus → Bühne → Festzelt | 14:18 | Bringt Bänke, Kabel und Lampen.
fahrzeug: Auto | Herr Rossi | Käserei → Glacewagen | 14:09 | Bringt Rahm.
fahrzeug: Velo | Lina | Festzelt → Käserei | 14:10 | Holt mehr Käse.
verkehr: Auto | Tor West → Tor Ost | 14:03 | alle 5 bis 14:30
verkehr: Auto | Tor Ost → Tor West | 14:05 | alle 6 bis 14:30
zufuss: Rollstuhl | Herr Ott | Bahnhof → Festzelt | 14:12 | Trifft alte Freunde.
zufuss: Kinderwagen | Lea | Bühne → Glacewagen | 14:18 | Will ein Vanilleglace.
zufuss: Kind | Mia | Schulhaus → Glacewagen → Bühne | 14:21 | Singt im Chor.
zufuss: Rollator | Rosa | Kirche → Festzelt | 14:09 | Backt Waffeln.
zufuss: Joggerin | Sara | Käserei → Kirche | 14:15 | Sammelt für den Sponsorenlauf.`
];

const WABEN = [
  `name: Wabe 1: Auf dem Hügelweg
stufe: leicht
start: 7:30
karte: 6 4
geschichte: Auf den Waben gehen die Wege schräg. Mit ▲ und ▼ geht es dem Trottoir entlang. Herr Ott und Lea brauchen auch hier Platz zum Ausweichen.
ende: Schräg, aber gut: Alle sind da.
kachel: 0 2 Dorfstrasse W,O
kachel: 1 2 Dorfstrasse W,O
kachel: 2 2 Dorfstrasse W,NO
kachel: 3 1 Dorfstrasse SW,O
kachel: 4 1 Dorfstrasse W,O
kachel: 1 1 Wiese
kachel: 2 1 Wald
kachel: 3 0 Wiese
kachel: 4 0 Wiese
kachel: 5 0 Park
kachel: 0 1 Wiese
kachel: 3 2 Wiese
kachel: 4 2 Park
kachel: 0 3 Wiese
kachel: 1 3 Wiese
kachel: 2 3 Wiese
ort: Bäckerei 1 2 NW
ort: Kiosk 4 1 NO
ort: Schule 4 1 SO
ort: Zuhause Mia 0 2 SO
ort: Garage 0 2 NW
trottoir: alle
zebra: 1 2 M
zebra: 3 1 O
nische: 1 2 NW 5
nische: 3 1 NO 4
fahrzeug: Auto | Herr Rossi | Garage → Kiosk | 7:40 | Bringt die Zeitungen.
fahrzeug: Velo | Lina | Schule → Bäckerei | 7:40 | Holt Gipfeli für alle.
fahrzeug: Kleinbus | Frau Frei | Garage → Schule | 7:48 | Bringt Bücher. | ab 7:35
fahrzeug: Auto | Mama Huber | Kiosk → Zuhause Mia | 7:46 | Hat Mias Znüni dabei. | ab 7:37
zufuss: Rollstuhl | Herr Ott | Bäckerei → Kiosk | 7:44 | Holt die Zeitung.
zufuss: Kinderwagen | Lea | Kiosk → Bäckerei | 7:44 | Kauft Brot.
zufuss: Kind | Mia | Zuhause Mia → Bäckerei → Schule | 7:47 | Holt zuerst ein Gipfeli.`,
  `name: Wabe 2: Die Y-Kreuzung
stufe: leicht
start: 7:30
karte: 6 5
geschichte: Drei Strassen, drei Zebrastreifen. An der Y-Kreuzung wollen alle in eine andere Ecke. Der Postbus hält unterwegs.
ende: Alle Ecken erreicht!
kachel: 0 2 Quartierstrasse W,O
kachel: 1 2 Quartierstrasse W,O
kachel: 2 2 Quartierstrasse W,NO,SO
kachel: 3 1 Quartierstrasse SW,NO
kachel: 4 0 Quartierstrasse SW,NO
kachel: 2 3 Quartierstrasse NW,SO
kachel: 2 4 Quartierstrasse NW,SO
kachel: 1 1 Wiese
kachel: 2 1 Wald
kachel: 3 0 Wiese
kachel: 0 1 Wiese
kachel: 3 2 Park
kachel: 4 1 Wiese
kachel: 3 3 Wiese
kachel: 0 3 Wiese
kachel: 1 3 Wiese
kachel: 1 4 Wiese
kachel: 3 4 Wiese
kachel: 5 0 Wiese
ort: Post 0 2 NW
ort: Laden 1 2 SO
ort: Museum 3 1 O
ort: Schule 4 0 W
ort: Bäckerei 2 3 W
ort: Zuhause Rosa 2 4 O
trottoir: alle
zebra: 2 2 W
zebra: 2 2 NO
zebra: 2 2 SO
nische: 1 2 NW 2
nische: 3 1 W 0
nische: 2 3 O 0
hindernis: 1 2 SO 4 abfall
fahrzeug: Kleinbus | Frau Frei | Post → Laden → Zuhause Rosa | 7:41 | Bringt die Post.
fahrzeug: Auto | Herr Rossi | Zuhause Rosa → Museum | 7:41 | Hängt ein Bild auf.
fahrzeug: Velo | Lina | Schule → Post | 7:46 | Schickt ein Paket.
fahrzeug: Auto | Mama Huber | Schule → Zuhause Rosa | 7:46 | Bringt Rosa Suppe. | ab 7:35
zufuss: Rollstuhl | Herr Ott | Post → Museum | 7:48 | Schaut sich Bilder an.
zufuss: Kinderwagen | Lea | Schule → Laden | 7:43 | Kauft Windeln.
zufuss: Kind | Mia | Bäckerei → Schule | 7:42 | Kommt fast zu spät.
zufuss: Rollator | Rosa | Zuhause Rosa → Bäckerei | 7:45 | Holt Kuchen.`,
  `name: Wabe 3: Rund um den Weiher
stufe: mittel
start: 7:30
karte: 6 5
geschichte: Sechs Strassen rund um den Weiher. Innen herum ist der Weg kürzer, aber dort ist es auch enger.
ende: Eine schöne Runde. Alle sind da.
kachel: 1 1 Quartierstrasse O,SW,W
kachel: 2 1 Quartierstrasse W,SO
kachel: 2 2 Quartierstrasse NW,SW,O
kachel: 1 3 Quartierstrasse NO,W
kachel: 0 3 Quartierstrasse O,NW
kachel: 0 2 Quartierstrasse SO,NO
kachel: 0 1 Quartierstrasse W,O
kachel: 3 2 Quartierstrasse W,O
kachel: 1 2 Park
kachel: 1 0 Wiese
kachel: 2 0 Wiese
kachel: 3 0 Wiese
kachel: 0 0 Wiese
kachel: 3 1 Wiese
kachel: 4 1 Wiese
kachel: 2 3 Wiese
kachel: 3 3 Wiese
kachel: 0 4 Wiese
kachel: 1 4 Wiese
ort: Post 0 1 NW
ort: Café 2 1 NO
ort: Bootshaus 1 3 SO
ort: Schule 3 2 SO
ort: Laden 3 2 NO
ort: Mühle 0 3 SW
trottoir: alle
zebra: 1 1 SW
zebra: 1 1 O
zebra: 2 2 O
zebra: 2 2 SW
zebra: 0 1 M
zebra: 3 2 M
nische: 0 1 NW 3
nische: 3 2 NO -3
hindernis: 3 2 SO -3 baustelle
fahrzeug: Kleinbus | Frau Frei | Post → Café → Bootshaus → Mühle | 7:46 | Bringt an jedes Haus ein Paket.
fahrzeug: Auto | Herr Rossi | Schule → Post | 7:39 | Fährt zur Post.
fahrzeug: Velo | Lina | Laden → Post | 7:49 | Verschickt eine Karte. | ab 7:36
zufuss: Rollstuhl | Herr Ott | Post → Laden | 7:46 | Kauft Brot für die Enten.
zufuss: Kinderwagen | Lea | Laden → Mühle | 7:45 | Will die Enten sehen.
zufuss: Kind | Mia | Mühle → Café → Schule | 7:49 | Holt den Znüni.
zufuss: Rollator | Rosa | Café → Bootshaus | 7:45 | Setzt sich ans Wasser.`,
  `name: Wabe 4: Am Kreisel
stufe: schwer
start: 7:30
karte: 6 5
geschichte: Mitten im Dorf liegt ein Kreisel, und der graue Verkehr dreht seine Runden. Die Zebrastreifen liegen gleich dahinter.
ende: Rund ist rund. Alle sind durch.
kachel: 0 2 Dorfstrasse W,O
kachel: 1 2 Dorfstrasse W,O
kachel: 2 2 Kreisel W:dorfstrasse,O:dorfstrasse,NO,SW
kachel: 3 2 Dorfstrasse W,O
kachel: 4 2 Dorfstrasse W,O
kachel: 3 1 Quartierstrasse SW,NO
kachel: 1 3 Quartierstrasse NO,SW
kachel: 0 4 Quartierstrasse NO,SW
kachel: 0 1 Wiese
kachel: 1 1 Wiese
kachel: 2 1 Wiese
kachel: 4 1 Wiese
kachel: 5 1 Wiese
kachel: 0 3 Wiese
kachel: 2 3 Wiese
kachel: 3 3 Wiese
kachel: 4 3 Wiese
kachel: 1 4 Wiese
ort: Tor West 0 2 SO
ort: Tor Ost 4 2 NO
ort: Rathaus 1 2 NW
ort: Post 3 2 SO
ort: Schule 4 2 SO
ort: Kita 3 1 O
ort: Zuhause Mia 0 4 W
ort: Bäckerei 1 3 O
trottoir: alle
zebra: 2 2 W
zebra: 2 2 O
zebra: 2 2 NO
zebra: 2 2 SW
nische: 1 2 NW 3
nische: 3 2 SO -2
nische: 1 3 O 0
fahrzeug: Kleinbus | Frau Frei | Rathaus → Post → Schule | 7:45 | Bringt Pakete.
fahrzeug: Auto | Herr Rossi | Kita → Bäckerei → Zuhause Mia | 7:43 | Holt die Torte.
verkehr: Auto | Tor West → Tor Ost | 7:32 | alle 5 bis 7:55
verkehr: Auto | Tor Ost → Tor West | 7:34 | alle 6 bis 7:55
zufuss: Rollstuhl | Herr Ott | Rathaus → Schule | 7:45 | Erzählt in der Schule von früher.
zufuss: Kinderwagen | Lea | Schule → Bäckerei | 7:40 | Holt Brot.
zufuss: Kind | Mia | Zuhause Mia → Bäckerei → Schule | 7:45 | Holt ein Gipfeli.
zufuss: Rollator | Rosa | Kita → Post | 7:39 | Verschickt einen Schal.`,
  `name: Wabe 5: Das ganze Tal
stufe: schwer
start: 9:00
karte: 7 6
geschichte: Zwei Kreuzungen, viele Wege und fünf Leute zu Fuss. Dazu drei Fahrzeuge und der graue Verkehr auf der Dorfstrasse.
ende: Das ganze Tal ist angekommen.
kachel: 0 2 Dorfstrasse W,O
kachel: 1 2 Dorfstrasse W,O,SO:quartierstrasse
kachel: 2 2 Dorfstrasse W,O
kachel: 3 2 Dorfstrasse W,O,SW:quartierstrasse
kachel: 4 2 Dorfstrasse W,O
kachel: 1 3 Quartierstrasse NW,SO
kachel: 2 3 Quartierstrasse NO,SW
kachel: 1 4 Quartierstrasse NO,NW,SO
kachel: 1 5 Quartierstrasse NW,SO
kachel: 0 1 Wiese
kachel: 1 1 Wiese
kachel: 2 1 Wald
kachel: 3 1 Wiese
kachel: 4 1 Wiese
kachel: 5 1 Wiese
kachel: 0 3 Wiese
kachel: 3 3 Wiese
kachel: 4 3 Wiese
kachel: 0 4 Wiese
kachel: 2 4 Wiese
kachel: 0 5 Wiese
kachel: 2 5 Wiese
ort: Tor West 0 2 SW
ort: Tor Ost 4 2 NO
ort: Kirche 1 2 NW
ort: Käserei 2 2 NO
ort: Schule 4 2 SO
ort: Post 0 2 NW
ort: Laden 1 3 W
ort: Mühle 2 3 O
ort: Badi 1 5 O
trottoir: alle
zebra: 1 2 SO
zebra: 1 2 O
zebra: 3 2 SW
zebra: 3 2 W
zebra: 1 4 NW
zebra: 1 4 NO
zebra: 1 4 SO
zebra: 4 2 M
nische: 2 2 NW 0
nische: 3 2 NO 0
nische: 1 3 W 2
nische: 2 3 O 2
hindernis: 3 2 NW -5 tisch
fahrzeug: Kleinbus | Frau Frei | Post → Käserei → Schule | 9:15 | Fährt die Post aus.
fahrzeug: Auto | Herr Rossi | Badi → Laden → Post | 9:18 | Bringt Handtücher.
fahrzeug: Velo | Lina | Schule → Mühle → Badi | 9:14 | Geht schwimmen.
verkehr: Auto | Tor West → Tor Ost | 9:03 | alle 5 bis 9:30
verkehr: Auto | Tor Ost → Tor West | 9:04 | alle 6 bis 9:30
zufuss: Rollstuhl | Herr Ott | Kirche → Schule | 9:15 | Trifft seine Enkelin.
zufuss: Kinderwagen | Lea | Schule → Käserei → Laden | 9:29 | Macht den Wocheneinkauf.
zufuss: Kind | Mia | Post → Laden → Badi | 9:17 | Nimmt die Badehose mit.
zufuss: Rollator | Rosa | Badi → Mühle | 9:10 | Mahlt ihr eigenes Mehl.
zufuss: Joggerin | Sara | Mühle → Badi → Kirche | 9:20 | Trainiert für den Lauf.`
];
const ALLE = { strecke: NORMAL, kachel: KACHEL, waben: WABEN };
export const fussLevels = form => ALLE[form] || KACHEL;
