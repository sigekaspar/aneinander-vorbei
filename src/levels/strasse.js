const LEVELS=[
`name: Erste Fahrt
start: 7:30
geschichte: Es ist Samstagmorgen. Mira will frische Gipfeli im Lädeli holen, bevor sie weg sind. Jonas kommt vom Training und will den Zug erwischen. Beide müssen durch die alte Gasse beim Brunnen, und dort hat nur ein Auto Platz.
ende: Mira hat ihre Gipfeli, Jonas sitzt im Zug. Weil sie sich abgesprochen haben, hat es für beide gereicht.
hinweis: In der Gasse hat nur ein Auto Platz. Wer fährt zuerst, wer wartet davor?
strasse: Dorfstrasse 300
strasse: Gasse 210
strasse: Dorfstrasse 300
fahrzeug: Auto | Mira | Zuhause → Lädeli | rechts | 70 | 7:41 | Will die letzten frischen Gipfeli holen.
fahrzeug: Auto | Jonas | Sportplatz → Bahnhof | links | 740 | 7:42 | Muss den Zug um 7:43 erwischen.`,
`name: Die Ausweichstelle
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
`name: Die Brücke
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
`name: Blaulicht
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
`name: Das Tram fährt zurück
start: 7:30
geschichte: Frau Keller fährt das Tram 4 zum Dorfplatz. Mira bringt Grosi mit dem Auto ins Spital, sie muss schnell durch. Auf der schmalen Quartierstrasse haben Tram und Auto nicht nebeneinander Platz, und das Tram steht schon ein Stück darin.
ende: Grosi ist im Spital, das Tram am Dorfplatz. Das Tram hat Platz gemacht.
hinweis: Das Tram kann rückwärts fahren (−30 km/h). So kommt Mira rechtzeitig durch.
strasse: Hauptstrasse 300
strasse: Quartierstrasse 300
strasse: Hauptstrasse 400
fahrzeug: Tram 4 | Frau Keller | Depot → Dorfplatz | links | 560 | 7:42 | Fährt die Linie 4 zum Dorfplatz.
fahrzeug: Auto | Mira | Zuhause → Spital | rechts | 60 | 7:37 | Bringt Grosi ins Spital.`,
`name: Pizza und Busspur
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
fahrzeug: Feuerwehr | Feuerwehr Dorf | Feuerwache → Depot | links | 880 | 7:45 | Löscht den Brand.`];
const CUSTOM_TEMPLATE=`name: Mein Level
start: 7:30
geschichte: Hier baut ihr eure eigene Geschichte. Wer will wohin, und warum?
strasse: Dorfstrasse 300
strasse: Gasse 240
strasse: Dorfstrasse 300
fahrzeug: Auto | Person A | Zuhause → Lädeli | rechts | 70 | 7:45 | 
fahrzeug: Auto | Person B | Schulhaus → Bahnhof | links | 770 | 7:45 | `;
export {LEVELS,CUSTOM_TEMPLATE};
