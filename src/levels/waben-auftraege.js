/* Strasse · Wabe · Aufträge: 5 Schichten im Dorf am Kreisel (Karte wie «Am Kreisel», dazu die Pizzeria).
   Wie die Aufträge in der Kachelwelt: Pizza (Töff), Fahrgäste (Taxi) und Pakete (Lastwagen). Neue Aufträge kommen laufend dazu.
   Zeilen «auftrag:» und «feierabend:» liest der Modus selbst (src/modes/waben.js), der Rest ist eine normale Wabenwelt.
   Wunschzeiten aus den Fahrzeiten berechnet (Weg allein × 1,3 + Reserve); der Lastwagen fährt nur Wege ohne zu spitze Ecken. */
const KARTE = `kachel: 1 3 Hauptstrasse W,O
kachel: 2 3 Hauptstrasse W,O,NO:Dorfstrasse
kachel: 3 3 Hauptstrasse W,O
kachel: 4 3 Kreisel W:Hauptstrasse,O:Hauptstrasse,NO:Quartierstrasse,SW:Quartierstrasse
kachel: 5 3 Hauptstrasse W,O
kachel: 6 3 Hauptstrasse W,O,SO:Quartierstrasse
kachel: 7 3 Hauptstrasse W,O
kachel: 3 2 Dorfstrasse SW,NO
kachel: 4 1 Dorfstrasse SW,O:Quartierstrasse,NW:Quartierstrasse
kachel: 4 0 Quartierstrasse SO,NW
kachel: 5 1 Quartierstrasse W,SO
kachel: 5 2 Kreisel SW,NW,O:Gasse
kachel: 6 2 Gasse W,O ausweichstelle=L
kachel: 7 2 Gasse W
kachel: 3 4 Kreisel NO,W,SO
kachel: 2 4 Quartierstrasse O,SW
kachel: 1 5 Quartierstrasse NO
kachel: 3 5 Quartierstrasse NW,O
kachel: 4 5 Quartierstrasse W,O ausweichstelle=R
kachel: 5 5 Quartierstrasse W,NO
kachel: 6 4 Quartierstrasse SW,NW,O:Kiesweg
kachel: 7 4 Kiesweg W
kachel: 4 2 Park
kachel: 4 4 Wiese
kachel: 5 4 Wiese
kachel: 2 2 Wald
kachel: 3 1 Wald
kachel: 2 5 Wiese
kachel: 6 1 Wald
kachel: 3 0 Wald
kachel: 5 0 Wald
kachel: 0 4 Wiese
kachel: 0 5 Wiese
kachel: 7 1 Wald
ort: Steffisburg 1 3 SW
ort: Bahnhof 7 3 NO
ort: Schulhaus 7 2 NO
ort: Bäckerei 1 5 W
ort: Bauernhof 6 4 O
ort: Sonnhalde 3 5 SW
ort: Sägerei 7 4 O
ort: Waldegg 4 0 NO
ort: Kirche 3 2 W
ort: Turnhalle 6 2 NO
ort: Pizzeria 5 5 SO`;
const schicht = (kopf, zeilen) => kopf.trim() + "\n" + KARTE + "\n" + zeilen.trim();

export const WABEN_AUFTRAEGE = [
  schicht(
    `name: Schicht 1: Pizza-Abend
stufe: leicht
start: 7:30
geschichte: Luigi von der Pizzeria hat heute allein Dienst. Die Bestellungen kommen eine nach der anderen. Ist der Töff frei, wählst du unten den nächsten Auftrag.`,
    `feierabend: 8:35
fahrzeug: Pizzakurier | Luigi | Pizzeria → Sonnhalde | | Eine Pizza Margherita für die Sonnhalde.
auftrag: pizza | 7:30 | Pizzeria → Sonnhalde | 7:38 | Eine Pizza Margherita für die Sonnhalde.
auftrag: pizza | 7:36 | Pizzeria → Bahnhof | 7:52 | Der Lokführer isst im Führerstand.
auftrag: pizza | 7:44 | Pizzeria → Bäckerei | 8:11 | Der Bäcker will heute auch mal Pizza.
auftrag: pizza | 7:56 | Pizzeria → Kirche | 8:32 | Der Pfarrer hat Hunger. Mit extra Oliven.`
  ),
  schicht(
    `name: Schicht 2: Pizza und Taxi
stufe: leicht
start: 7:30
geschichte: Jetzt fährt auch das Taxi. Der Töff bringt Pizzas, das Taxi bringt Leute. Wer frei ist, bekommt den nächsten Auftrag.`,
    `feierabend: 8:25
fahrzeug: Pizzakurier | Luigi | Pizzeria → Sonnhalde | | Eine Pizza für die Sonnhalde.
fahrzeug: Auto | Taxi Blitz | Bahnhof → Turnhalle | | Der Schiedsrichter kommt mit dem Zug.
auftrag: pizza | 7:30 | Pizzeria → Sonnhalde | 7:38 | Eine Pizza für die Sonnhalde.
auftrag: taxi | 7:30 | Bahnhof → Turnhalle | 7:46 | Der Schiedsrichter kommt mit dem Zug.
auftrag: pizza | 7:40 | Pizzeria → Bauernhof | 7:52 | Pizza für die Bäuerin. Die Kühe schauen zu.
auftrag: taxi | 7:44 | Schulhaus → Kirche | 8:03 | Die neue Lehrerin will die Orgel hören.
auftrag: pizza | 7:50 | Pizzeria → Bahnhof | 8:03 | Pizza für den Lokführer.
auftrag: taxi | 7:58 | Steffisburg → Waldegg | 8:16 | Ein Wanderer mit riesigem Rucksack.`
  ),
  schicht(
    `name: Schicht 3: Alle drei
stufe: mittel
start: 7:30
geschichte: Töff, Taxi und Lastwagen sind unterwegs. Der Lastwagen ist lang: In spitzen Ecken und Kreiseln braucht er viel Platz. Sprecht euch ab, wer zuerst fährt.`,
    `feierabend: 8:30
fahrzeug: Pizzakurier | Luigi | Pizzeria → Sonnhalde | | Pizza für den Kindergeburtstag.
fahrzeug: Auto | Taxi Blitz | Bahnhof → Steffisburg | | Ein Gast mit drei Koffern und einem Papagei.
fahrzeug: Lastwagen | Paketdienst | Steffisburg → Kirche | | Neue Kerzen für die Kirche.
auftrag: pizza | 7:30 | Pizzeria → Sonnhalde | 7:38 | Pizza für den Kindergeburtstag.
auftrag: taxi | 7:30 | Bahnhof → Steffisburg | 7:49 | Ein Gast mit drei Koffern und einem Papagei.
auftrag: paket | 7:30 | Steffisburg → Kirche | 7:38 | Neue Kerzen für die Kirche.
auftrag: pizza | 7:40 | Pizzeria → Sägerei | 7:56 | Pizza für die Holzfäller.
auftrag: paket | 7:44 | Kirche → Bahnhof | 8:03 | Das Kirchenfenster muss zur Reparatur.
auftrag: taxi | 7:46 | Kirche → Turnhalle | 8:07 | Der Organist will Basketball spielen.
auftrag: pizza | 7:56 | Pizzeria → Bäckerei | 8:21 | Der Bäcker hat Pizza bestellt. Peinlich.
auftrag: paket | 8:00 | Bahnhof → Steffisburg | 8:21 | Ein Klavier für Steffisburg.`
  ),
  schicht(
    `name: Schicht 4: Grauer Verkehr
stufe: schwer
start: 7:30
geschichte: Heute ist viel los im Dorf. Graue Autos und Velos fahren von selbst. Schaut, wohin sie grau eingezeichnet fahren, bevor ihr losfahrt.`,
    `feierabend: 8:30
verkehr: Auto | Steffisburg → Kirche | 7:34 | alle 10 bis 8:20
verkehr: Velo | Sonnhalde → Schulhaus | 7:35
verkehr: Auto | Turnhalle → Bäckerei | 7:40 | alle 12 bis 8:20
fahrzeug: Pizzakurier | Luigi | Pizzeria → Bahnhof | | Pizza für den Lokführer.
fahrzeug: Auto | Taxi Blitz | Steffisburg → Kirche | | Der Organist kommt zu spät.
fahrzeug: Lastwagen | Paketdienst | Sonnhalde → Bäckerei | | Mehl für die Bäckerei.
auftrag: pizza | 7:30 | Pizzeria → Bahnhof | 7:42 | Pizza für den Lokführer.
auftrag: taxi | 7:30 | Steffisburg → Kirche | 7:40 | Der Organist kommt zu spät.
auftrag: paket | 7:30 | Sonnhalde → Bäckerei | 7:46 | Mehl für die Bäckerei.
auftrag: pizza | 7:40 | Pizzeria → Sonnhalde | 7:59 | Drei Pizzas, eine davon ohne Käse.
auftrag: taxi | 7:42 | Kirche → Waldegg | 7:54 | Die Försterin muss in den Wald.
auftrag: paket | 7:48 | Bäckerei → Steffisburg | 8:16 | Frische Brote für den Markt.
auftrag: pizza | 7:52 | Pizzeria → Bauernhof | 8:06 | Pizza für die Bäuerin.
auftrag: taxi | 7:58 | Waldegg → Schulhaus | 8:21 | Ein Kind hat den Bus verpasst.
auftrag: paket | 8:04 | Steffisburg → Kirche | 8:16 | Blumen für die Hochzeit.`
  ),
  schicht(
    `name: Schicht 5: Der verrückte Morgen
stufe: sehr schwer
start: 7:30
geschichte: Alle wollen gleichzeitig etwas. Viele Aufträge, wenig Zeit und Verkehr im ganzen Dorf. Schafft ihr bis Feierabend alles?`,
    `feierabend: 8:35
verkehr: Auto | Steffisburg → Kirche | 7:32 | alle 8 bis 8:25
verkehr: Auto | Waldegg → Steffisburg | 7:36 | alle 12 bis 8:25
verkehr: Velo | Sonnhalde → Schulhaus | 7:33
verkehr: Töff | Turnhalle → Bäckerei | 7:38 | alle 10 bis 8:25
fahrzeug: Pizzakurier | Luigi | Pizzeria → Sonnhalde | | Drei Pizzas, eine davon ohne Käse.
fahrzeug: Auto | Taxi Blitz | Kirche → Bahnhof | | Ein Hochzeitspaar muss auf den Zug.
fahrzeug: Lastwagen | Paketdienst | Steffisburg → Bäckerei | | Mehl für die Bäckerei.
auftrag: pizza | 7:30 | Pizzeria → Sonnhalde | 7:40 | Drei Pizzas, eine davon ohne Käse.
auftrag: taxi | 7:30 | Kirche → Bahnhof | 7:49 | Ein Hochzeitspaar muss auf den Zug.
auftrag: paket | 7:30 | Steffisburg → Bäckerei | 7:51 | Mehl für die Bäckerei.
auftrag: pizza | 7:36 | Pizzeria → Bauernhof | 7:50 | Pizza für die Bäuerin.
auftrag: taxi | 7:40 | Bahnhof → Turnhalle | 8:00 | Der Schiedsrichter kommt mit dem Zug.
auftrag: paket | 7:46 | Bäckerei → Sonnhalde | 8:01 | Brot für das Altersheim.
auftrag: pizza | 7:46 | Pizzeria → Bahnhof | 8:01 | Pizza für den Lokführer.
auftrag: taxi | 7:52 | Turnhalle → Steffisburg | 8:13 | Die Turnlehrerin hat den Schlüssel vergessen.
auftrag: pizza | 7:58 | Pizzeria → Sägerei | 8:18 | Pizza für die Holzfäller.
auftrag: paket | 7:58 | Sonnhalde → Bahnhof | 8:18 | Ein Paket für die Stadt.
auftrag: taxi | 8:04 | Steffisburg → Kirche | 8:16 | Die Schulärztin kommt.
auftrag: pizza | 8:10 | Pizzeria → Sonnhalde | 8:26 | Letzte Pizza vor Feierabend.`
  )
];
