/* Rohfassung der 20 Strassen-Levels. FRIST wird von tools/strasse-neu.mjs gesetzt.
   reserve: Minuten Luft über der gefundenen gemeinsamen Lösung (leicht viel, sehr schwer wenig). */
export const ROH = [
{ reserve: 4, txt: `name: Gipfeli-Alarm
stufe: leicht
start: 7:30
geschichte: Samstag, 7:30. In der Bäckerei liegen noch genau zwei Schoggigipfeli. Mira will beide. Jonas will auch nur kurz zum Bahnhof, aber er hat noch die Hausschuhe an. Beide müssen durch die Gasse beim Brunnen, und dort hat nur ein Auto Platz.
ende: Mira hat ihre Schoggigipfeli, Jonas sitzt im Zug, mit Hausschuhen. Ihr habt euch abgesprochen, das ist der ganze Trick.
hinweis: In der Gasse hat nur ein Auto Platz. Wer fährt zuerst, wer wartet davor?
strasse: Dorfstrasse 300
strasse: Gasse 210
strasse: Dorfstrasse 300
fahrzeug: Auto | Mira | Zuhause → Bäckerei | rechts | 70 | FRIST | Will die letzten zwei Schoggigipfeli.
fahrzeug: Auto | Jonas | Sportplatz → Bahnhof | links | 740 | FRIST | Hat noch die Hausschuhe an. Egal, der Zug fährt.` },

{ reserve: 4, txt: `name: Opa Fritz pfeift
stufe: leicht
start: 7:30
geschichte: Opa Fritz fährt mit seinem Velo zum Markt. Er pfeift und hat es überhaupt nicht eilig. Hinter ihm will Lea mit dem Auto zum Tierarzt, der Hamster hat Schluckauf. Von vorne knattert Luca mit dem Töff.
ende: Der Hamster ist beim Tierarzt, Opa Fritz am Markt, und Luca hat gewunken. Überholen geht, wenn die andere Spur frei ist.
hinweis: Beim Auto «⇆ Überholen» drücken. Es wechselt auf die linke Spur, sobald dort Platz ist. Aber Achtung: Luca kommt entgegen.
strasse: Dorfstrasse 960
fahrzeug: Velo | Opa Fritz | Zuhause → Markt | rechts | 170 | FRIST | Pfeift ein Lied und hat Zeit.
fahrzeug: Auto | Lea | Zuhause → Tierarzt | rechts | 60 | FRIST | Der Hamster hat Schluckauf.
fahrzeug: Töff | Luca | Garage → Kiosk | links | 860 | FRIST | Holt die Zeitung für den Chef.` },

{ reserve: 4, txt: `name: Der Gartenzwerg-Platz
stufe: leicht
start: 7:30
geschichte: Die Gasse am Bach ist lang und schmal. Nur beim Gartentor mit den sieben Gartenzwergen gibt es eine Ausweichstelle. Lea bringt Grosi Eier, Herr Brunner fährt den Schulbus zurück.
ende: Grosi hat ihre Eier, der Bus ist am Bahnhof. Die Gartenzwerge haben zugeschaut und nichts gesagt.
hinweis: Die Gasse ist lang. In der Ausweichstelle beim Gartentor kann das Auto den Bus vorbeilassen.
strasse: Dorfstrasse 250
strasse: Gasse 500
strasse: Dorfstrasse 280
ausweichstelle: 460 570 unten
fahrzeug: Auto | Lea | Zuhause → Grosi | rechts | 60 | FRIST | Bringt Grosi zehn Eier. Nicht bremsen!
fahrzeug: Bus | Herr Brunner | Schulhaus → Bahnhof | links | 900 | FRIST | Am Bahnhof wartet der Anschluss.` },

{ reserve: 4, txt: `name: Der Kindergarten kommt
stufe: leicht
start: 7:30
geschichte: Um 7:31 kommt der Kindergarten zum Zebrastreifen. Die Kinder gehen langsam, Hand in Hand, und in der Mitte bleiben sie auf der Insel stehen und winken. Auf der Strasse wollen alle an ihnen vorbei.
ende: Alle Kinder sind sicher drüben, und alle Fahrzeuge sind angekommen. Beim Zebrastreifen gilt: Kinder zuerst.
hinweis: Über den Zebrastreifen darf niemand, solange dort jemand geht. Schaut die Uhr an: Wann ist welche Seite frei?
strasse: Dorfstrasse 900
insel: 450
fussgänger: 450 7:31 schritte=5 pause=6
fahrzeug: Auto | Mira | Zuhause → Schulhaus | rechts | 90 | FRIST | Bringt Tims vergessenes Znüni.
fahrzeug: Velo | Lea | Kiosk → Bäckerei | links | 840 | FRIST | Holt Brot.
fahrzeug: Auto | Jonas | Garage → Bahnhof | rechts | 240 | FRIST | Muss den Zug erwischen.` },

{ reserve: 3, txt: `name: Linie 13 hält überall
stufe: leicht
start: 7:30
geschichte: Frau Keller fährt die Linie 13. An der Haltestelle Post steigen heute zwölf Kinder mit Laternen ein, das dauert. Nico bringt einen Sack Schrauben zur Baustelle. Ohne Schrauben wackelt das neue Haus.
ende: Das Haus wackelt nicht mehr, und die Laternenkinder sind am Bahnhof. Zwei Pläne, die sich gestört haben, passen jetzt zusammen.
hinweis: Der Bus hält eine Runde an der Haltestelle. Solange er dort steht, ist die Quartierstrasse zu.
strasse: Dorfstrasse 300
strasse: Quartierstrasse 320
strasse: Gasse 340
strasse: Dorfstrasse 240
ausweichstelle: 760 860 unten
haltestelle: 13 440 500
fahrzeug: Auto | Nico | Zuhause → Baustelle | rechts | 60 | FRIST | Bringt Schrauben, sonst wackelt das Haus.
fahrzeug: Bus 13 | Frau Keller | Schulhaus → Bahnhof | links | 1080 | FRIST | Hält an der Post, zwölf Kinder steigen ein.` },

{ reserve: 3, txt: `name: Ein Schiff wird kommen
stufe: mittel
start: 7:30
geschichte: Über den Fluss führt eine Klappbrücke. Immer wenn ein Schiff kommt, klappt sie hoch. Heute fährt das Ausflugsschiff «Möwe» mit einer Blaskapelle an Bord. Die spielt sehr laut.
ende: Alle sind drüben, die Blaskapelle spielt noch immer. Wer die Brücke im Blick hatte, musste nicht lange warten.
hinweis: Das Schiff kommt um 7:34 und dann alle 12 Minuten. Solange es durchfährt, ist die Brücke oben. Wer muss vorher noch rüber?
strasse: Dorfstrasse 390
strasse: Brücke 150
strasse: Dorfstrasse 390
haltestelle: 13 600 660
schiff: 7:34 alle=12
fahrzeug: Bus 13 | Nico | Bahnhof → Dorfplatz | rechts | 240 | FRIST | Fährt die Linie 13 und hält am Fluss.
fahrzeug: Lastwagen | Sara | Kieswerk → Baustelle | links | 810 | FRIST | Bringt Kies.
fahrzeug: Auto | Mira | Zuhause → Laden | rechts | 90 | FRIST | Kauft Ohrenstöpsel.
fahrzeug: Velo | Tim | Fluss → Schule | links | 720 | FRIST | Will die Blaskapelle nicht verpassen.` },

{ reserve: 3, txt: `name: Das Tram fährt rückwärts
stufe: mittel
start: 7:30
geschichte: Das Tram 4 hat vorne eine Panne mit der Klingel und fährt darum heute rückwärts ins Depot. Ein Tram kann nicht ausweichen und nicht überholen. Mira bringt Grosi ins Spital, und Elin muss mit dem Velo in die Musikschule.
ende: Das Tram ist im Depot, Grosi im Spital, Elin spielt Blockflöte. Wer dem Tram Platz macht, kommt am schnellsten durch.
hinweis: Das Tram fährt nur auf seinen Schienen. Die anderen müssen ihm ausweichen, wo die Strasse breit ist.
strasse: Hauptstrasse 300
strasse: Quartierstrasse 300
strasse: Hauptstrasse 420
fahrzeug: Tram 4 | Frau Keller | Dorfplatz → Depot | links | 560 | FRIST | Fährt rückwärts, die Klingel ist kaputt.
fahrzeug: Auto | Mira | Zuhause → Spital | rechts | 60 | FRIST | Bringt Grosi ins Spital.
fahrzeug: Velo | Elin | Zuhause → Musikschule | rechts | 160 | FRIST | Hat die Blockflöte dabei.` },

{ reserve: 3, txt: `name: Blaulicht!
stufe: mittel
start: 7:30
geschichte: Auf der Hauptstrasse ist ein Auto in einen Heuballen gefahren. Niemand ist verletzt, aber der Heuballen liegt mitten auf der Spur. Die Polizei kommt und räumt ihn weg. Bis dann ist die Spur zu.
ende: Der Heuballen ist weg, der Gelenkbus voll, Grosi im Spital. Blaulicht zuerst, dann geht es für alle schneller.
hinweis: Die Sperrung geht erst weg, wenn die Polizei dort ist. Macht ihr Platz.
strasse: Dorfstrasse 300
strasse: Hauptstrasse 700
sperrung: 620 700 7:30 - unten unfall räumt=polizei
haltestelle: 2 420 500
fahrzeug: Polizei | Wachtmeister Keller | Wache → Posten | rechts | 60 | FRIST | Räumt den Heuballen weg.
fahrzeug: Auto | Mira | Zuhause → Spital | rechts | 150 | FRIST | Bringt Grosi ins Spital.
fahrzeug: Gelenkbus 2 | Nico | Fabrik → Bahnhof | links | 780 | FRIST | Viele Leute wollen zum Bahnhof.` },

{ reserve: 3, txt: `name: Die Baustelle wartet auf den Kies
stufe: mittel
start: 7:30
geschichte: Die Bauleute brauchen Kies. Sara bringt ihn mit dem Lastwagen. Das Lustige: Bis 7:38 steht die Baustelle selbst auf der Strasse und versperrt die halbe Fahrbahn. Und um 7:36 kommt noch ein Kran dazu.
ende: Der Kies ist da, die Bauleute klatschen. Wer die Uhr der Baustelle kennt, findet die Lücke.
hinweis: Zwei Sperrungen mit Uhrzeit: Die erste ist ab sofort bis 7:38 zu, die zweite ab 7:36. Wer fährt vorher, wer nachher?
strasse: Dorfstrasse 420
strasse: Quartierstrasse 300
strasse: Dorfstrasse 420
sperrung: 200 300 7:30 7:38 oben baustelle
sperrung: 820 900 7:36 7:42 unten baustelle
fahrzeug: Lastwagen | Sara | Kieswerk → Baustelle | links | 960 | FRIST | Bringt den Kies, die Baustelle wartet.
fahrzeug: Kleinbus | Herr Meier | Altersheim → Turnhalle | rechts | 80 | FRIST | Fährt sieben Grosis zum Seniorenturnen.
fahrzeug: Auto | Ben | Zuhause → Zahnarzt | rechts | 170 | FRIST | Hat Angst vor dem Zahnarzt. Fährt trotzdem.` },

{ reserve: 3, txt: `name: Was ist im Tunnel?
stufe: mittel
start: 7:30
geschichte: Im Tunnel sieht man nicht, was entgegenkommt. Darum müssen alle vorher abmachen, wer wann hineinfährt. Ach ja: Mitten im Tunnel wohnt eine Fledermaus. Die ist aber harmlos.
ende: Alle sind durch, die Fledermaus schläft weiter. Abmachen ist besser als hoffen.
hinweis: Im Tunnel kommen zwei nicht aneinander vorbei. Wer wartet vor dem Tunnel?
strasse: Dorfstrasse 300
strasse: Kiesweg 300
strasse: Dorfstrasse 300
insel: 160
einengung: 760 oben
tunnel: 330 570
sichtwand: 450
fahrzeug: Auto | Noah | Zuhause → Bahnhof | rechts | 60 | FRIST | Will den Zug erwischen.
fahrzeug: Velo | Elin | Kiosk → Grosi | links | 680 | FRIST | Bringt Grosi die Zeitung.
fahrzeug: Töff | Luca | Garage → Bäckerei | links | 850 | FRIST | Hat frische Brötchen dabei.` },

{ reserve: 3, txt: `name: Pizza für Grosi
stufe: mittel
start: 7:30
geschichte: Grosi hat Geburtstag und bestellt um halb acht am Morgen eine Pizza Hawaii. Luca liefert. Auf der Hauptstrasse gibt es eine Busspur, die gehört dem Bus. Und dem Pizzakurier? Leider nicht.
ende: Grosi isst Pizza zum Frühstück, der Bus ist pünktlich. Happy Birthday!
hinweis: Der Pizzakurier hält bei jeder Lieferung eine Runde. Die Busspur ist nur für Busse.
strasse: Hauptstrasse 1000
busspur: 80 900 unten
haltestelle: 7 330 410
haltestelle: 7 650 730
lieferung: 700 740 Grosi
lieferung: 300 340 Nachbar
fahrzeug: Bus 7 | Frau Keller | Depot → Bahnhof | rechts | 130 | FRIST | Fährt die Linie 7 auf der Busspur.
fahrzeug: Auto | Lea | Zuhause → Schulhaus | rechts | 200 | FRIST | Will vor dem Läuten in der Schule sein.
fahrzeug: Pizzakurier | Luca | Pizzeria → Dorfplatz | links | 800 | FRIST | Pizza Hawaii, noch heiss, und ein Stück für den Nachbarn.` },

{ reserve: 2, txt: `name: Steinschlag am Berg
stufe: schwer
start: 7:30
geschichte: Am Berg rollt alle 9 Minuten ein Felsbrocken über die Strasse. Gleichzeitig wandert eine Schulklasse über den Zebrastreifen zum Picknick. Und alle wollen genau jetzt durch.
ende: Kein Kratzer, kein Stein im Auto, und die Schulklasse picknickt. Wer die Uhr im Auge behält, ist im Vorteil.
hinweis: Der Felsbrocken rollt um 7:31, 7:40, 7:49. Schaut, wann die Stelle frei ist. Die Warnzeichen zeigen, was bald kommt.
strasse: Quartierstrasse 360
strasse: Dorfstrasse 600
fussgänger: 180 7:32 schritte=4 pause=5
fels: 660 7:31 alle=9
fahrzeug: Lastwagen | Sara | Steinbruch → Dorf | links | 840 | FRIST | Bringt Steine. Ausgerechnet.
fahrzeug: Auto | Mira | Dorf → Berghof | rechts | 120 | FRIST | Besucht Grosi auf dem Berghof.
fahrzeug: Töff | Luca | Garage → Berghof | rechts | 300 | FRIST | Holt Alpkäse.
fahrzeug: Velo | Lea | Berghof → Schule | links | 780 | FRIST | Hat Schule.` },

{ reserve: 2, txt: `name: Zwei Tunnels und ein Kiosk
stufe: schwer
start: 7:30
geschichte: Zwischen Bauernhof und Bahnhof liegen zwei Tunnels. In der Mitte steht der Kiosk, und dort ist genug Platz zum Warten. Elin holt Zeitungen, Luca bringt den Töff in die Garage, Noah und Mira fahren quer durch.
ende: Alle sind durch beide Tunnels. Der Kiosk in der Mitte war der beste Warteplatz.
hinweis: Zwischen den Tunnels ist die Strasse breit. Dort könnt ihr aufeinander warten.
strasse: Dorfstrasse 270
strasse: Kiesweg 240
strasse: Dorfstrasse 360
strasse: Kiesweg 240
strasse: Dorfstrasse 270
tunnel: 285 495
tunnel: 885 1095
fahrzeug: Auto | Noah | Zuhause → Bahnhof | rechts | 70 | FRIST | Will den Zug erwischen.
fahrzeug: Auto | Mira | Bauernhof → Schulhaus | links | 1320 | FRIST | Bringt Tims Turnsack in die Schule.
fahrzeug: Velo | Elin | Mühle → Kiosk | links | 760 | FRIST | Holt Zeitungen am Kiosk.
fahrzeug: Töff | Luca | Mühle → Garage | rechts | 640 | FRIST | Bringt den Töff in die Garage.` },

{ reserve: 2, txt: `name: Es brennt in der Würstchenbude
stufe: schwer
start: 7:30
geschichte: Bei der Würstchenbude an der Hauptstrasse raucht es. Die Feuerwehr kommt mit Blaulicht. Gleichzeitig fährt der Bus auf seiner Busspur, und Lea muss zur Schule. Und dann, um 7:34, fällt auch noch eine Kiste Äpfel von einem Lastwagen.
ende: Das Feuer ist aus, die Äpfel sind aufgelesen, alle sind angekommen. Die Würstchen? Leider schwarz.
hinweis: Die Feuerwehr räumt den Brand. Die Äpfel liegen ab 7:34 auf der unteren Spur, bis die Polizei kommt.
strasse: Hauptstrasse 1100
busspur: 80 1000 unten
haltestelle: 7 330 410
sperrung: 520 600 7:30 - oben brand räumt=feuerwehr
sperrung: 760 840 7:34 - unten unfall räumt=polizei
fahrzeug: Bus 7 | Frau Keller | Depot → Bahnhof | rechts | 130 | FRIST | Fährt die Linie 7 auf der Busspur.
fahrzeug: Auto | Lea | Zuhause → Schulhaus | rechts | 230 | FRIST | Hat heute eine Probe.
fahrzeug: Feuerwehr | Feuerwehr Dorf | Feuerwache → Bahnhof | links | 980 | FRIST | Löscht die Würstchenbude.
fahrzeug: Polizei | Wachtmeister Keller | Posten → Depot | links | 900 | FRIST | Liest die Äpfel auf. Alle.` },

{ reserve: 2, txt: `name: Ambulanz in der Gasse
stufe: schwer
start: 7:30
geschichte: Beim Velofahren ist jemand umgefallen und hat sich das Knie aufgeschlagen. Die Ambulanz kommt. Aber in der Gasse kommt ihr der Bus 13 entgegen, und Jonas will auch noch Brot holen.
ende: Das Knie hat ein Pflaster, der Bus ist am Schulhaus, Jonas hat sein Brot. Die Ausweichstelle hat allen geholfen.
hinweis: Die Ambulanz hat Vortritt. Wer wartet in der Ausweichstelle?
strasse: Dorfstrasse 300
strasse: Gasse 360
strasse: Dorfstrasse 420
ausweichstelle: 430 540 unten
haltestelle: 13 700 760
sperrung: 820 900 7:30 - unten unfall räumt=ambulanz
fahrzeug: Ambulanz | Rettungsdienst | Rettungswache → Spital | rechts | 80 | FRIST | Muss zum Unfall, dann ins Spital.
fahrzeug: Auto | Jonas | Zuhause → Bäckerei | rechts | 200 | FRIST | Will frisches Brot holen.
fahrzeug: Bus 13 | Frau Keller | Bahnhof → Schulhaus | links | 930 | FRIST | Hält an der Haltestelle Linde.` },

{ reserve: 2, txt: `name: Der lange Gelenkbus
stufe: schwer
start: 7:30
geschichte: Heute fährt zum ersten Mal der neue Gelenkbus durchs Dorf. Er ist so lang wie vier Autos. Die Dorfstrasse hat zwei Verkehrsinseln und eine enge Stelle. Passt das? Herr Meier fährt mit dem Neunplätzer die Fussballmannschaft, und Tim fährt Velo.
ende: Der Gelenkbus hat es geschafft, um beide Inseln herum. Die Fussballer sind auf dem Platz. Tor!
hinweis: Beim Gelenkbus biegt sich die Mitte. An der Einengung kommen grosse Fahrzeuge nicht aneinander vorbei.
strasse: Hauptstrasse 400
strasse: Dorfstrasse 700
insel: 250
insel: 650
einengung: 900 oben
haltestelle: 3 470 560
fahrzeug: Gelenkbus 3 | Nico | Depot → Bahnhof | rechts | 260 | FRIST | Erste Fahrt mit dem neuen Bus.
fahrzeug: Neunplätzer | Herr Meier | Fussballplatz → Schulhaus | links | 1020 | FRIST | Fährt die Fussballmannschaft.
fahrzeug: Lastwagen | Sara | Kieswerk → Baustelle | links | 760 | FRIST | Bringt Kies.
fahrzeug: Velo | Tim | Zuhause → Fussballplatz | rechts | 300 | FRIST | Ist der Torhüter.` },

{ reserve: 1, txt: `name: Markttag
stufe: sehr schwer
start: 7:30
geschichte: Heute ist Markttag. Mira bringt Gemüse, Sara holt Kies, Luca bringt Brötchen, Tim muss zur Schule, und der Gelenkbus ist voll mit Leuten, die einkaufen wollen. Alle müssen durch die Gasse und über die Brücke.
ende: Der Markt ist eröffnet. Fünf Pläne, eine Gasse, eine Brücke, und alle sind rechtzeitig da.
hinweis: Plant zuerst, wer in der Ausweichstelle wartet. Der Gelenkbus braucht lange.
strasse: Hauptstrasse 300
strasse: Dorfstrasse 300
strasse: Gasse 420
strasse: Brücke 150
strasse: Dorfstrasse 330
ausweichstelle: 760 870 unten
haltestelle: 2 380 440
fahrzeug: Gelenkbus 2 | Nico | Depot → Markt | rechts | 230 | FRIST | Hält am Dorfplatz, dann zum Markt.
fahrzeug: Lastwagen | Sara | Baustelle → Kiesgrube | links | 1250 | FRIST | Holt Kies, die Baustelle wartet.
fahrzeug: Auto | Mira | Bauernhof → Markt | links | 1420 | FRIST | Bringt 30 Kürbisse an den Markt.
fahrzeug: Velo | Tim | Mühle → Schulhaus | rechts | 650 | FRIST | Will vor dem Läuten in der Schule sein.
fahrzeug: Töff | Luca | Bäckerei → Dorfplatz | links | 1120 | FRIST | Bringt frische Brötchen.` },

{ reserve: 1, txt: `name: Hochzeit am Fluss
stufe: sehr schwer
start: 7:30
geschichte: Heute heiraten Anna und Ben, in der Kapelle am anderen Ufer. Der Kleinbus bringt die Gäste, der Neunplätzer die Musik, und Grosi kommt mit dem Velo, wie immer. Dummerweise kommt genau jetzt das Schiff, und beim Zebrastreifen läuft die Hochzeitsgesellschaft.
ende: Alle sind in der Kapelle. Anna sagt Ja, Ben auch. Und Grosi war die Erste.
hinweis: Die Brücke ist offen, wenn das Schiff kommt. Der Zebrastreifen ist besetzt, wenn die Gäste gehen. Beides gleichzeitig im Kopf behalten!
strasse: Dorfstrasse 420
strasse: Brücke 150
strasse: Dorfstrasse 480
insel: 820
fussgänger: 820 7:35 schritte=5 pause=4
schiff: 7:33 alle=11
fahrzeug: Kleinbus | Herr Meier | Hotel → Kapelle | rechts | 90 | FRIST | Bringt die Hochzeitsgäste.
fahrzeug: Neunplätzer | Musikgruppe | Probelokal → Kapelle | rechts | 250 | FRIST | Hat die Trompeten dabei.
fahrzeug: Velo | Grosi | Zuhause → Kapelle | rechts | 360 | FRIST | Hat den Hut mit den Blumen auf.
fahrzeug: Lastwagen | Sara | Kieswerk → Kiesgrube | links | 920 | FRIST | Hat mit der Hochzeit nichts zu tun. Will nur durch.` },

{ reserve: 1, txt: `name: Der Zirkus kommt ins Dorf
stufe: sehr schwer
start: 7:30
geschichte: Der Zirkus zieht ins Dorf! Zwei Lastwagen mit dem Zelt und dem Futter für die Lamas kommen von beiden Seiten. Das Tram will auch durch, und auf dem Dorfplatz wird ab 7:37 das Zelt aufgebaut. Mittendrin: Mira mit dem Auto und Luca mit der Pizza für den Clown.
ende: Das Zelt steht, die Lamas fressen, der Clown isst Pizza. Heute Abend ist Vorstellung!
hinweis: Der Platz ab 7:37 ist lange zu. Das Tram kann nicht ausweichen. Wer muss vorher durch?
strasse: Hauptstrasse 420
strasse: Dorfstrasse 300
strasse: Hauptstrasse 480
sperrung: 560 660 7:37 7:50 unten baustelle
lieferung: 880 920 Clown
fahrzeug: Tram 6 | Frau Keller | Dorfplatz → Depot | links | 820 | FRIST | Fährt die Linie 6.
fahrzeug: Lastwagen | Sara | Zirkus → Festplatz | rechts | 130 | FRIST | Bringt das Zirkuszelt.
fahrzeug: Lastwagen | Ben | Bauernhof → Zirkus | links | 690 | FRIST | Bringt Heu für die Lamas.
fahrzeug: Auto | Mira | Zuhause → Bahnhof | links | 560 | FRIST | Holt die Zirkusdirektorin am Bahnhof ab.
fahrzeug: Pizzakurier | Luca | Pizzeria → Kiosk | rechts | 250 | FRIST | Pizza Salami für den Clown.` },

{ reserve: 1, txt: `name: Der grosse Morgen
stufe: sehr schwer
start: 7:30
geschichte: Alles auf einmal! Der Berg mit dem Felsbrocken, der Fluss mit der Klappbrücke, die Gasse mit der Ausweichstelle, und mitten auf der Hauptstrasse ein Unfall. Das ist die Meisterprüfung des Dorfes.
ende: Geschafft! Wer das zusammen schafft, kann jeden Verkehr im Dorf planen. Ihr seid Verkehrsprofis.
hinweis: Teilt die Strasse in Stücke: Berg, Fluss, Gasse, Unfall. Für jedes Stück abmachen, wer zuerst fährt.
strasse: Quartierstrasse 300
strasse: Dorfstrasse 300
strasse: Brücke 150
strasse: Dorfstrasse 240
strasse: Gasse 360
strasse: Hauptstrasse 300
fels: 160 7:32 alle=10
schiff: 7:36 alle=12
ausweichstelle: 1060 1170 unten
haltestelle: 5 1280 1340
sperrung: 1500 1580 7:30 - oben unfall räumt=polizei
fahrzeug: Polizei | Wachtmeister Keller | Wache → Posten | links | 1400 | FRIST | Muss zum Unfall.
fahrzeug: Bus 5 | Frau Keller | Berghof → Bahnhof | rechts | 250 | FRIST | Hält bei der Linde.
fahrzeug: Auto | Mira | Fluss → Bergdorf | links | 900 | FRIST | Bringt Grosi Medizin.
fahrzeug: Velo | Tim | Zuhause → Fluss | rechts | 330 | FRIST | Will das Schiff sehen.
fahrzeug: Töff | Luca | Garage → Kiosk | links | 1180 | FRIST | Bringt die Zeitung.` }
];
export const VORLAGE = `name: Mein Level
start: 7:30
strasse: Dorfstrasse 900`;
