const LEVELS=[
`name: Erste Fahrt
stufe: leicht
start: 7:30
geschichte: Es ist Samstagmorgen. Mira will frische Gipfeli im Lädeli holen, bevor sie weg sind. Jonas kommt vom Training und will den Zug erwischen. Beide müssen durch die alte Gasse beim Brunnen, und dort hat nur ein Auto Platz.
ende: Mira hat ihre Gipfeli, Jonas sitzt im Zug. Weil sie sich abgesprochen haben, hat es für beide gereicht.
hinweis: In der Gasse hat nur ein Auto Platz. Wer fährt zuerst, wer wartet davor?
strasse: Dorfstrasse 300
strasse: Gasse 210
strasse: Dorfstrasse 300
fahrzeug: Auto | Mira | Zuhause → Lädeli | rechts | 70 | 7:41 | Will die letzten frischen Gipfeli holen.
fahrzeug: Auto | Jonas | Sportplatz → Bahnhof | links | 740 | 7:42 | Muss den Zug um 7:43 erwischen.`,
`name: Velo am Morgen
stufe: leicht
start: 7:30
geschichte: Tim radelt gemütlich zur Schule. Papa fährt mit dem Auto hinter ihm her zum Bahnhof, sein Zug fährt bald. Auf der breiten Dorfstrasse darf Papa überholen.
ende: Tim ist in der Schule, Papa sitzt im Zug. Das Überholen hat geklappt, ohne dass es eng wurde.
hinweis: Überholen: Beim Auto «⇆ Überholen» drücken. Es wechselt auf die linke Spur, sobald dort Platz ist. Ist das Velo hinter ihm, drückt ihr «↩ Zurück nach rechts».
strasse: Dorfstrasse 900
fahrzeug: Velo | Tim | Zuhause → Schulhaus | rechts | 150 | 7:45 | Will vor dem Läuten in der Schule sein.
fahrzeug: Auto | Papa | Zuhause → Bahnhof | rechts | 80 | 7:38 | Der Zug fährt um 7:39.`,
`name: Die Ausweichstelle
stufe: leicht
start: 7:30
geschichte: Lea bringt Grosi die Zeitung und frische Eier, Grosi wartet schon am Fenster. Herr Brunner fährt den Schulbus zurück zum Bahnhof, dort warten Leute auf den Anschluss. Die lange Gasse am Bach ist schmal. Nur bei der Ausweichstelle am Gartentor kommen zwei aneinander vorbei.
ende: Grosi hat ihre Zeitung, und am Bahnhof haben alle den Anschluss erwischt. Die Ausweichstelle hat beiden Plänen Platz gemacht.
hinweis: Die Gasse ist lang. In der Ausweichstelle kann das Auto den Bus vorbeilassen.
strasse: Dorfstrasse 250
strasse: Gasse 500
strasse: Dorfstrasse 280
ausweichstelle: 460 570 unten
fahrzeug: Auto | Lea | Zuhause → Grosi | rechts | 60 | 7:44 | Bringt Grosi Zeitung und Eier.
fahrzeug: Bus | Herr Brunner | Schulhaus → Bahnhof | links | 900 | 7:42 | Hat einen Fahrplan, am Bahnhof wartet der Anschluss.`,
`name: Linie 13
stufe: mittel
start: 7:30
geschichte: Nico bringt einen Sack Schrauben zur Baustelle, ohne ihn können die Bauleute nicht weitermachen. Frau Keller fährt die Linie 13 und muss unterwegs an der Haltestelle Post halten, denn dort steigen Kinder ein. Wenn der Bus hält, ist die Quartierstrasse zu.
ende: Die Bauleute schrauben weiter, und die Kinder von der Haltestelle Post sind pünktlich am Bahnhof. Zwei Pläne, die sich am Anfang gestört haben, passen jetzt zusammen.
hinweis: Der Bus hält eine Runde an der Haltestelle. Solange er dort steht, ist die Quartierstrasse zu.
strasse: Dorfstrasse 300
strasse: Quartierstrasse 320
strasse: Gasse 340
strasse: Dorfstrasse 240
ausweichstelle: 760 860 unten
haltestelle: 13 440 500
fahrzeug: Auto | Nico | Zuhause → Baustelle | rechts | 60 | 7:48 | Bringt Schrauben, die Baustelle wartet.
fahrzeug: Bus 13 | Frau Keller | Schulhaus → Bahnhof | links | 1080 | 7:50 | Hält an der Post, dann weiter zum Bahnhof.`,
`name: Überholen mit Gegenverkehr
stufe: mittel
start: 7:30
geschichte: Elin fährt mit dem Velo zu Grosi. Noah ist mit dem Auto hinter ihr und muss den Zug erwischen. Von vorne kommt Sara mit dem Lastwagen voller Kies. Hinten im Quartier wird die Strasse schmal.
ende: Elin ist bei Grosi, Noah im Zug und Sara in der Kiesgrube. Noah hat genau im richtigen Moment überholt.
hinweis: Überholen geht nur, wenn die linke Spur frei ist. Auf der Quartierstrasse kommen Auto und Lastwagen nicht aneinander vorbei. Wann und wo kommt der Lastwagen vorbei?
strasse: Dorfstrasse 600
strasse: Quartierstrasse 500
fahrzeug: Velo | Elin | Kiosk → Grosi | rechts | 200 | 7:50 | Bringt Grosi die Zeitung.
fahrzeug: Auto | Noah | Zuhause → Bahnhof | rechts | 90 | 7:40 | Will den Zug um 7:41 erwischen.
fahrzeug: Lastwagen | Sara | Baustelle → Kiesgrube | links | 980 | 7:42 | Holt neuen Kies, die Baustelle wartet.`,
`name: Die Brücke
stufe: mittel
start: 7:30
geschichte: Sara fährt mit dem Lastwagen Kies zur Baustelle, dort warten die Betonmischer. Familie Huber ist in Eile: Tim radelt zur Schule, Mama fährt zur Arbeit ins Spital. Über den Bach führt nur die alte Steinbrücke. Ein Velo kommt am Lastwagen gerade noch vorbei, ein Auto nicht.
ende: Der Beton wird gemischt, Tim sitzt im Schulzimmer und Mama ist im Spital. Auf der schmalen Brücke hat jeder Plan seinen Moment bekommen.
hinweis: Eine Person steuert hier zwei Fahrzeuge. Auf der Brücke passen Lastwagen und Velo aneinander vorbei, Lastwagen und Auto nicht.
strasse: Dorfstrasse 280
strasse: Brücke 150
strasse: Quartierstrasse 260
strasse: Dorfstrasse 250
fahrzeug: Lastwagen | Sara | Kiesgrube → Baustelle | rechts | 130 | 7:48 | Bringt Kies, die Betonmischer warten.
fahrzeug: Auto | Familie Huber | Zuhause → Spital | links | 830 | 7:44 | Mama muss um 7:45 ihren Dienst im Spital beginnen.
fahrzeug: Velo | Familie Huber | Zuhause → Schulhaus | links | 900 | 7:50 | Tim will vor dem Läuten in der Schule sein.`,
`name: Das Tram fährt zurück
stufe: mittel
start: 7:30
geschichte: Frau Keller fährt das Tram 4 zum Dorfplatz. Mira bringt Grosi mit dem Auto ins Spital, sie muss schnell durch. Auf der schmalen Quartierstrasse haben Tram und Auto nicht nebeneinander Platz, und das Tram steht schon ein Stück darin.
ende: Grosi ist im Spital, das Tram am Dorfplatz. Das Tram hat Platz gemacht.
hinweis: Das Tram kann rückwärts fahren (−30 km/h). So kommt Mira rechtzeitig durch.
strasse: Hauptstrasse 300
strasse: Quartierstrasse 300
strasse: Hauptstrasse 400
fahrzeug: Tram 4 | Frau Keller | Depot → Dorfplatz | links | 560 | 7:42 | Fährt die Linie 4 zum Dorfplatz.
fahrzeug: Auto | Mira | Zuhause → Spital | rechts | 60 | 7:37 | Bringt Grosi ins Spital.`,
`name: Blaulicht
stufe: mittel
start: 7:30
geschichte: Auf der Hauptstrasse ist ein Unfall passiert. Die untere Spur bleibt zu, bis die Polizei da war. Mira will mit dem Auto ins Spital. Nico fährt den Gelenkbus 2 zum Bahnhof und hält am Dorfplatz.
ende: Die Polizei hat den Unfall aufgenommen, Mira ist im Spital und der Bus am Bahnhof.
hinweis: Die Polizei muss neben dem Unfall eine Runde mit 0 km/h stehen bleiben, dann ist die Spur frei. Mira steht vor ihr: Wer macht Platz?
strasse: Dorfstrasse 300
strasse: Hauptstrasse 700
sperrung: 620 700 7:30 - unten unfall räumt=polizei
haltestelle: 2 420 500
fahrzeug: Polizei | Wachtmeister Keller | Wache → Posten | rechts | 60 | 7:39 | Nimmt den Unfall auf.
fahrzeug: Auto | Mira | Zuhause → Spital | rechts | 150 | 7:38 | Bringt Grosi ins Spital.
fahrzeug: Gelenkbus 2 | Nico | Fabrik → Bahnhof | links | 780 | 7:43 | Viele Leute wollen zum Bahnhof.`,
`name: Durch den Tunnel
stufe: schwer
start: 7:30
geschichte: Noah fährt zum Bahnhof. Elin auf dem Velo und Luca auf dem Töff kommen ihm entgegen. Mitten im Wald führt ein schmaler Kiesweg durch einen Tunnel, man sieht nicht auf die andere Seite.
ende: Alle sind durch den Tunnel gekommen, ohne sich darin zu treffen.
hinweis: Auf dem Kiesweg hat nur ein Auto Platz, Velo und Töff kreuzen sich gerade noch. Luca schafft es nur, wenn er Elin überholt. Analog: eine Sichtwand bei der Tunnelmitte aufstellen.
strasse: Dorfstrasse 300
strasse: Kiesweg 300
strasse: Dorfstrasse 300
insel: 160
einengung: 760 oben
tunnel: 330 570
sichtwand: 450
fahrzeug: Auto | Noah | Zuhause → Bahnhof | rechts | 60 | 7:40 | Will den Zug erwischen.
fahrzeug: Velo | Elin | Kiosk → Grosi | links | 680 | 7:47 | Bringt Grosi die Zeitung.
fahrzeug: Töff | Luca | Garage → Bäckerei | links | 850 | 7:47 | Hat frische Brötchen dabei.`,
`name: Pizza und Busspur
stufe: schwer
start: 7:30
geschichte: Der Bus 7 hat auf der Hauptstrasse eine eigene Busspur. Lea fährt zur Schule. Luca bringt mit dem Töff Pizzas zu Grosi und ins Büro. Plötzlich brennt ein Abfallcontainer auf der oberen Spur: Die Feuerwehr muss kommen.
ende: Das Feuer ist gelöscht, die Pizzas sind noch warm, und der Bus war pünktlich.
hinweis: Auf der Busspur dürfen nur Bus und Blaulicht fahren. Der Pizzakurier hält bei jeder Lieferung eine Runde. Die Feuerwehr muss neben dem Brand eine Runde stehen bleiben.
strasse: Hauptstrasse 1000
busspur: 80 900 unten
haltestelle: 7 330 410
haltestelle: 7 650 730
lieferung: 700 740 Grosi
lieferung: 300 340 Büro
sperrung: 520 600 7:30 - oben brand räumt=feuerwehr
fahrzeug: Bus 7 | Frau Keller | Depot → Bahnhof | rechts | 130 | 7:40 | Fährt die Linie 7 auf der Busspur.
fahrzeug: Auto | Lea | Zuhause → Schulhaus | rechts | 200 | 7:37 | Will vor dem Läuten in der Schule sein.
fahrzeug: Pizzakurier | Luca | Pizzeria → Dorfplatz | links | 800 | 7:47 | Zwei Pizzas, noch heiss.
fahrzeug: Feuerwehr | Feuerwehr Dorf | Feuerwache → Depot | links | 880 | 7:45 | Löscht den Brand.`,
`name: Ambulanz in der Gasse
stufe: schwer
start: 7:30
geschichte: Hinter der Gasse ist ein Unfall passiert, die untere Spur ist zu. Die Ambulanz muss hin. Jonas fährt vor ihr zur Bäckerei. Durch die enge Gasse kommt Frau Keller mit dem Bus 13 entgegen.
ende: Die Ambulanz hat geholfen, Jonas hat frisches Brot, und der Bus 13 ist am Schulhaus. Alle haben dem Blaulicht Platz gemacht.
hinweis: Die Ambulanz muss in den blauen Bereich beim Unfall und dort eine Runde mit 0 km/h stehen. Jonas ist vor ihr: Wo kann er sie vorbeilassen? In der Gasse hat nur ein Fahrzeug Platz, ausser in der Ausweichstelle.
strasse: Dorfstrasse 300
strasse: Gasse 360
strasse: Dorfstrasse 420
ausweichstelle: 430 540 unten
haltestelle: 13 700 760
sperrung: 820 900 7:30 - unten unfall räumt=ambulanz
fahrzeug: Ambulanz | Rettungsdienst | Rettungswache → Spital | rechts | 80 | 7:46 | Muss zum Unfall, dann ins Spital.
fahrzeug: Auto | Jonas | Zuhause → Bäckerei | rechts | 200 | 7:48 | Will frisches Brot holen.
fahrzeug: Bus 13 | Frau Keller | Bahnhof → Schulhaus | links | 930 | 7:48 | Hält an der Haltestelle Linde.`,
`name: Zwei Tunnels
stufe: schwer
start: 7:30
geschichte: Zwischen zwei Hügeln liegt das kleine Tal mit der Mühle. Von beiden Seiten führt nur ein enger Kiesweg durch einen Tunnel hinein. Noah fährt von links zum Bahnhof, Mira von rechts zum Schulhaus. In der Mühle starten Elin mit dem Velo und Luca mit dem Töff.
ende: Alle sind durch beide Tunnels gekommen, ohne sich darin zu treffen. Ihr habt euch durch zwei Berge hindurch abgesprochen.
hinweis: Jedes Gerät sieht nur seinen Teil der Strasse. Wer im Tal ist, sieht keine Seite draussen. Im Tunnel hat nur ein Auto Platz. Sagt laut, wann ihr hineinfahrt!
strasse: Dorfstrasse 270
strasse: Kiesweg 240
strasse: Dorfstrasse 360
strasse: Kiesweg 240
strasse: Dorfstrasse 270
tunnel: 285 495
tunnel: 885 1095
fahrzeug: Auto | Noah | Zuhause → Bahnhof | rechts | 70 | 7:50 | Will den Zug um 7:51 erwischen.
fahrzeug: Auto | Mira | Bauernhof → Schulhaus | links | 1320 | 7:50 | Bringt Tims Turnsack in die Schule.
fahrzeug: Velo | Elin | Mühle → Kiosk | links | 760 | 7:52 | Holt Zeitungen am Kiosk.
fahrzeug: Töff | Luca | Mühle → Garage | rechts | 640 | 7:48 | Bringt den Töff in die Garage.`,
`name: Markttag
stufe: sehr schwer
start: 7:30
geschichte: Heute ist Markt. Nico fährt den Gelenkbus 2 zum Markt, Sara holt mit dem Lastwagen Kies. Mira bringt Gemüse, Tim radelt zur Schule, und Luca bringt Brötchen. Alle müssen durch die lange Gasse und über die alte Brücke.
ende: Der Markt ist voll, die Baustelle hat Kies, Tim sitzt im Schulzimmer. Fünf Pläne auf einer engen Strasse, und alle haben geklappt.
hinweis: Plant gemeinsam: Wer wartet in der Ausweichstelle? Auf der Brücke passen Lastwagen und Velo aneinander vorbei, Lastwagen und Auto nicht. Der Gelenkbus kann nicht rückwärts fahren.
strasse: Hauptstrasse 300
strasse: Dorfstrasse 300
strasse: Gasse 420
strasse: Brücke 150
strasse: Dorfstrasse 330
ausweichstelle: 760 870 unten
haltestelle: 2 380 440
fahrzeug: Gelenkbus 2 | Nico | Depot → Markt | rechts | 230 | 8:00 | Hält am Dorfplatz, dann zum Markt.
fahrzeug: Lastwagen | Sara | Baustelle → Kiesgrube | links | 1250 | 7:57 | Holt Kies, die Baustelle wartet.
fahrzeug: Auto | Mira | Bauernhof → Markt | links | 1420 | 7:55 | Bringt Gemüse an den Markt.
fahrzeug: Velo | Tim | Mühle → Schulhaus | rechts | 650 | 7:58 | Will vor dem Läuten in der Schule sein.
fahrzeug: Töff | Luca | Bäckerei → Dorfplatz | links | 1120 | 7:52 | Bringt frische Brötchen.`,
`name: Der Zebrastreifen
stufe: leicht
start: 7:30
geschichte: Vor dem Schulhaus ist ein Zebrastreifen mit einer Verkehrsinsel. Frau Meier geht immer wieder über die Strasse, ganz langsam, Schritt für Schritt.
ende: Frau Meier ist sicher hinüber gekommen, und alle sind angekommen.
hinweis: Der Fussgänger macht jede Runde einen Schritt. Mit Verkehrsinsel ist nur die Seite zu, auf der er gerade geht. Steht er auf der Insel, ist alles frei.
strasse: Dorfstrasse 900
insel: 450
fussgänger: 450 7:31 schritte=5 pause=5
fahrzeug: Auto | Mira | Zuhause → Schulhaus | rechts | 90 | 7:41 | Bringt Tim zur Schule.
fahrzeug: Velo | Lea | Kiosk → Bäckerei | links | 840 | 7:49 | Holt die Gipfeli.
fahrzeug: Auto | Jonas | Garage → Bahnhof | rechts | 240 | 7:40 | Muss den Zug erwischen.`,
`name: Die Klappbrücke
stufe: mittel
start: 7:30
geschichte: Über den Fluss führt eine Klappbrücke. Wenn ein Schiff kommt, wird sie aufgeklappt, und niemand kommt hinüber.
ende: Das Schiff ist durchgefahren, und alle sind auf der anderen Seite.
hinweis: Die Brücke ist offen, wenn das Schiff 1 Runde davor, darunter oder 1 Runde danach ist. Wer schon auf der Brücke ist, darf noch hinüber. Auf der Brücke hat nur ein grosses Fahrzeug Platz.
strasse: Dorfstrasse 390
strasse: Brücke 150
strasse: Dorfstrasse 390
schiff: 7:34 alle=12
fahrzeug: Bus 13 | Nico | Bahnhof → Dorfplatz | rechts | 240 | 7:42 | Fährt die Linie 13.
fahrzeug: Lastwagen | Sara | Kieswerk → Baustelle | links | 810 | 7:42 | Bringt Kies.
fahrzeug: Auto | Mira | Zuhause → Laden | rechts | 90 | 7:42 | Kauft ein.
fahrzeug: Velo | Tim | Fluss → Schule | links | 720 | 7:47 | Hat Schule.
haltestelle: 13 600 660`,
`name: Steinschlag am Berg
stufe: schwer
start: 7:30
geschichte: Unter dem Berg rollen immer wieder Felsbrocken auf die Strasse. Im Dorf geht ein Kind über den Zebrastreifen, dort gibt es keine Insel.
ende: Kein Fels hat jemanden getroffen. Alle sind angekommen.
hinweis: Der Felsbrocken ist 1 Runde vorher am Rand zu sehen. Dann sperrt er 1 Runde oben und 1 Runde unten. Ohne Insel ist beim Zebrastreifen die ganze Strasse zu, solange das Kind auf der Strasse ist.
strasse: Quartierstrasse 360
strasse: Dorfstrasse 600
fussgänger: 180 7:32 schritte=4 pause=5
fels: 660 7:31 alle=9
fahrzeug: Lastwagen | Sara | Steinbruch → Dorf | links | 840 | 7:43 | Bringt Steine.
fahrzeug: Auto | Mira | Dorf → Berghof | rechts | 120 | 7:41 | Besucht Grosi.
fahrzeug: Töff | Luca | Garage → Berghof | rechts | 300 | 7:40 | Holt Käse.
fahrzeug: Velo | Lea | Berghof → Schule | links | 780 | 7:48 | Hat Schule.`];
const CUSTOM_TEMPLATE=`name: Mein Level
start: 7:30
strasse: Dorfstrasse 900`;
export {LEVELS,CUSTOM_TEMPLATE};
