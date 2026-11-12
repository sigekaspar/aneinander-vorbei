import {STADT} from "./stadt.js";
const LEVELS=[
`name: Erste Kurve
stufe: leicht
start: 7:30
geschichte: Lea fährt mit dem Velo zum Schulhaus. Papa bringt mit dem Auto Gipfeli zu Grosi. Ihre Wege treffen sich bei den zwei Kurven am Wald.
ende: Lea ist in der Schule, Grosi hat ihre Gipfeli. Die Strasse war breit genug für beide.
hinweis: Zieht euer Fahrzeug nach vorne und drückt «Los!». In Kurven gilt höchstens 30 km/h. Auf der Quartierstrasse kommen Velo und Auto aneinander vorbei.
karte: 4 3
kachel: 0 0 Quartierstrasse WE
kachel: 1 0 Quartierstrasse WE
kachel: 2 0 Quartierstrasse WS
kachel: 2 1 Quartierstrasse NS
kachel: 2 2 Quartierstrasse NE
kachel: 3 2 Quartierstrasse WE
kachel: 1 1 Wald
kachel: 0 2 Park
kachel: 3 0 Wiese
ort: Zuhause 0 0 S
ort: Schulhaus 0 0 N
ort: Grosi 3 2 N
ort: Garten 3 2 S
fahrzeug: Auto | Papa | Zuhause → Grosi | 7:42 | Bringt Grosi frische Gipfeli.
fahrzeug: Velo | Lea | Garten → Schulhaus | 7:46 | Will vor dem Läuten in der Schule sein.`,
`name: Die Kreuzung
stufe: leicht
start: 7:30
geschichte: Mira fährt zum Lädeli, Jonas zum Bahnhof. Mitten im Dorf kreuzen sich ihre Wege. Es gibt keine Tafeln, also gilt: Wer von rechts kommt, darf zuerst.
ende: Beide sind rechtzeitig angekommen, ohne an der Kreuzung zu hupen.
hinweis: Mira kommt für Jonas von rechts. Wer muss an der Kreuzung warten? Neu: Graue Autos kommen von rechts, ein graues Velo von unten. Sie fahren von selbst und zeigen vorher, was sie tun.
karte: 5 5
kachel: 0 2 Dorfstrasse WE
kachel: 1 2 Dorfstrasse WE
kachel: 2 2 Dorfstrasse NESW
kachel: 3 2 Dorfstrasse WE
kachel: 4 2 Dorfstrasse WE
kachel: 2 0 Dorfstrasse NS
kachel: 2 1 Dorfstrasse NS
kachel: 2 3 Dorfstrasse NS
kachel: 2 4 Dorfstrasse NS
ort: Zuhause 0 2 N
ort: Lädeli 4 2 S
ort: Schulhaus 2 0 E
ort: Bahnhof 2 4 W
fahrzeug: Auto | Mira | Zuhause → Lädeli | 7:36 | Will die letzten Gipfeli holen.
fahrzeug: Auto | Jonas | Schulhaus → Bahnhof | 7:36 | Muss den Zug um 7:37 erwischen.
verkehr: Auto | 4 2 → 0 2 | 7:31 | alle 3 bis 7:40
verkehr: Velo | 2 4 → 2 0 | 7:32`,
`name: Rundkurs der Linie 13
stufe: mittel
start: 7:30
geschichte: Frau Keller fährt die Linie 13 im Kreis: vom Bahnhof zur Post, zum Schulhaus und zurück. Nico bringt Schrauben zur Baustelle. Lea radelt von Grosi zur Schule. An der unteren Einmündung gibt es keine Tafel, dort müsst ihr euch absprechen.
ende: Der Bus war pünktlich, die Baustelle hat ihre Schrauben und Lea sitzt in der Schule.
hinweis: Der Bus hält an jeder Haltestelle eine Runde lang. Oben gilt Stopp, unten sprecht ihr euch ab. Neu: Ein graues Velo fährt vom Bahnhof los, später ein graues Auto vom Schulhaus.
karte: 4 3
kachel: 0 0 Dorfstrasse ES
kachel: 1 0 Dorfstrasse WES stop=S
kachel: 2 0 Dorfstrasse WE
kachel: 3 0 Dorfstrasse WS
kachel: 0 1 Dorfstrasse NS
kachel: 1 1 Dorfstrasse NS
kachel: 2 1 Wasser NS
kachel: 3 1 Dorfstrasse NSE
kachel: 0 2 Dorfstrasse NEW
kachel: 1 2 Dorfstrasse WEN regel=frei
kachel: 2 2 Dorfstrasse WE
kachel: 3 2 Dorfstrasse NW
haltestelle: Bahnhof 13 2 0
haltestelle: Post 13 3 1
haltestelle: Schulhaus 13 2 2
linie: 13 | Bahnhof, Post, Schulhaus, Bahnhof
ort: Zuhause 0 1 W
ort: Baustelle 1 1 E
ort: Grosi 1 1 W
ort: Schule 2 2 S
fahrzeug: Bus 13 | Frau Keller | Bahnhof → Bahnhof | 7:47 | Fährt die ganze Runde nach Fahrplan.
fahrzeug: Auto | Nico | Zuhause → Baustelle | 7:36 | Bringt Schrauben, die Baustelle wartet.
fahrzeug: Velo | Lea | Grosi → Schule | 7:38 | Will vor dem Läuten in der Schule sein.
verkehr: Velo | 2 0 → 3 2 | 7:31
verkehr: Auto | 2 2 → 0 1 | 7:35`,
`name: Stopp an der Hauptstrasse
stufe: mittel
start: 7:30
geschichte: Sara bringt mit dem Lastwagen Kies zur Baustelle und fährt auf der Hauptstrasse. Familie Huber kommt aus dem Quartier: Mama fährt mit dem Auto ins Spital, Tim mit dem Velo zur Schule. Bei der Einmündung steht eine Stopp-Tafel.
ende: Der Beton wird gemischt, Mama ist im Spital, Tim im Schulzimmer. Die Stopp-Tafel hat allen geholfen.
hinweis: Wer aus dem Quartier kommt, hält beim Stopp und lässt die Hauptstrasse zuerst. Im Quartier kann das Auto das Velo nicht überholen. Neu: Auf der Hauptstrasse fährt grauer Verkehr in beide Richtungen. Wartet beim Stopp auf eine Lücke.
karte: 6 4
kachel: 0 1 Hauptstrasse WE
kachel: 1 1 Hauptstrasse WE
kachel: 2 1 Hauptstrasse WE
kachel: 3 1 Hauptstrasse WES stop=S
kachel: 4 1 Hauptstrasse WE
kachel: 5 1 Hauptstrasse WE
kachel: 3 2 Hauptstrasse NS bis=Quartierstrasse
kachel: 3 3 Quartierstrasse NW
kachel: 2 3 Quartierstrasse WE
kachel: 1 3 Quartierstrasse WE
kachel: 0 3 Quartierstrasse WE
ort: Kiesgrube 0 1 N
ort: Schulhaus 4 1 S
ort: Baustelle 5 1 N
ort: Spital 5 1 S
ort: Zuhause 1 3 N
ort: Veloständer 2 3 S
fahrzeug: Lastwagen | Sara | Kiesgrube → Baustelle | 7:37 | Bringt Kies, die Betonmischer warten.
fahrzeug: Auto | Familie Huber | Zuhause → Spital | 7:41 | Mama beginnt um 7:40 ihren Dienst.
fahrzeug: Velo | Familie Huber | Veloständer → Schulhaus | 7:40 | Tim will vor dem Läuten da sein.
verkehr: Auto | 0 1 → 5 1 | 7:30 | alle 3 bis 7:42
verkehr: Lastwagen | 5 1 → 0 1 | 7:31 | alle 4 bis 7:42
verkehr: Velo | 5 1 → 0 1 | 7:33`,
`name: Der Bahnübergang
stufe: mittel
start: 7:30
geschichte: Mira bringt Grosi mit dem Auto zum Bahnhof. Der Zug S3 fährt um 7:36. Sara holt mit dem Lastwagen Mehl in der Mühle. Kurz bevor der Zug kommt, geht beim Bahnübergang die Schranke zu.
ende: Grosi winkt aus dem Zug, und das Mehl ist geladen. Die Schranke hat alle sicher warten lassen.
hinweis: Schaut auf den Fahrplan: Wann geht die Schranke zu? Mira muss vorher über die Gleise. Auf der Quartierstrasse kommen Auto und Lastwagen nur bei der Ausweichstelle aneinander vorbei. Wer am Ziel ist, bleibt stehen oder fährt zum Kartenrand weiter. Neu: Hinter Sara fahren graue Autos über die Gleise. Auch der Verkehr wartet vor der Schranke.
karte: 6 4
kachel: 0 2 Quartierstrasse WE
kachel: 1 2 Quartierstrasse WE ausweichstelle=N
kachel: 2 2 Quartierstrasse WE
kachel: 3 2 Quartierstrasse WE bahn=NS
kachel: 4 2 Quartierstrasse WE
kachel: 5 2 Quartierstrasse WE
kachel: 3 0 Gleis NS
kachel: 3 1 Gleis NS bahnhof=Seebach
kachel: 3 3 Gleis NS
kachel: 0 0 Wald
kachel: 5 0 Park
ort: Werkhof 0 2 S
ort: Bahnhof 2 2 N
ort: Zuhause 5 2 S
ort: Mühle 5 2 N
zug: S3 | 7:36 | 3 0 → 3 3
fahrzeug: Auto | Mira | Zuhause → Bahnhof | 7:34 | Grosi braucht noch zwei Minuten bis aufs Perron.
fahrzeug: Lastwagen | Sara | Werkhof → Mühle | 7:43 | Der Müller wartet mit dem Mehl.
verkehr: Velo | 0 2 → 5 2 | 7:31
verkehr: Auto | 0 2 → 5 2 | 7:33 | alle 4 bis 7:41
verkehr: Velo | 5 2 → 0 2 | 7:34`,
`name: Über die alte Brücke
stufe: mittel
start: 7:30
geschichte: Mira bringt Brot zur Mühle, Herr Brunner kommt ihr von der Mühle entgegen. Über den Bach führt nur eine schmale Gasse mit einer alten Brücke. Vor Mira radelt Lea zur Schule.
ende: Brot, Schule, Abholung: alles hat geklappt. Mira hat Lea überholt und die Ausweichstelle hat Platz geschaffen.
hinweis: Mira schafft es nur, wenn sie Lea auf der Dorfstrasse überholt (Knopf „Überholen“). In der Gasse kommen zwei Autos nicht aneinander vorbei: Wer wartet in der Ausweichstelle? Neu: Ein graues Velo kommt Mira entgegen, später fährt ein graues Auto in die Gasse.
karte: 6 3
kachel: 0 1 Dorfstrasse WE
kachel: 1 1 Dorfstrasse WE engstelle=S
kachel: 2 1 Dorfstrasse WE bis=Gasse
kachel: 3 1 Gasse WE ausweichstelle=N
kachel: 4 1 Brücke WE
kachel: 5 1 Gasse WE
kachel: 4 0 Wasser NS
kachel: 4 2 Wasser NS
kachel: 0 0 Park
kachel: 5 2 Wald
ort: Zuhause 0 1 S
ort: Kiosk 1 1 N
ort: Schulhaus 5 1 N
ort: Mühle 5 1 S
fahrzeug: Auto | Mira | Zuhause → Mühle | 7:37 | Bringt frisches Brot zur Mühle.
fahrzeug: Velo | Lea | Kiosk → Schulhaus | 7:41 | Will vor dem Läuten da sein.
fahrzeug: Auto | Herr Brunner | Mühle → Zuhause | 7:39 | Holt Mira zum Znüni ab.
verkehr: Velo | 5 1 → 0 1 | 7:31
verkehr: Auto | 0 1 → 5 1 | 7:35`,
`name: Am Fluss
stufe: mittel
start: 7:30
geschichte: Am Fluss ist viel los. Tim radelt auf dem neuen Veloweg zum Bahnhof. Mama stellt das Auto auf den Parkplatz. Papa holt Lia beim Spielplatz in der Sackgasse ab, und Oma fährt zum Spielplatz und kehrt dort im Wendeplatz um. Über den Fluss führen eine Strassenbrücke und eine Eisenbahnbrücke.
ende: Tim ist am Bahnhof, das Auto steht auf dem Parkplatz, und alle haben im Wendeplatz umgekehrt, ohne sich zu treffen.
hinweis: Velos fahren von selbst auf dem Veloweg. Wer beim Parkplatz ankommt, parkiert und steht nicht mehr im Weg. In der Sackgasse kehrt man im Wendeplatz um, dort hat nur ein Auto Platz.
karte: 6 4
kachel: 0 2 Dorfstrasse WE veloweg=S
kachel: 1 2 Dorfstrasse WE veloweg=S
kachel: 2 2 Brücke WE
kachel: 3 2 Dorfstrasse WEN quer=Quartierstrasse
kachel: 4 2 Dorfstrasse WE bahn=NS
kachel: 5 2 Dorfstrasse WE
kachel: 3 1 Quartierstrasse NS
kachel: 3 0 Quartierstrasse S
kachel: 5 1 Parkplatz
kachel: 4 0 Gleis NS bahnhof=Seebach
kachel: 4 1 Gleis NS
kachel: 4 3 Gleis NS brücke
kachel: 0 0 Wasser EW
kachel: 1 0 Wasser EW
kachel: 2 0 Wasser SW
kachel: 2 1 Wasser NS
kachel: 2 3 Wasser NE
kachel: 3 3 Wasser EW
kachel: 5 3 Wasser EW
kachel: 0 1 Wald
kachel: 1 1 Park
kachel: 0 3 Wiese
kachel: 5 0 Wald
ort: Zuhause 1 2 N
ort: Schulhaus 0 2 S
ort: Spielplatz 3 0 E
ort: Parkplatz 5 2 N
ort: Bahnhof 5 2 S
zug: S5 | 7:38 | 4 0 → 4 3 | alle 20
fahrzeug: Velo | Tim | Schulhaus → Bahnhof | 7:46 | Will den Zug um 7:47 erwischen.
fahrzeug: Auto | Mama | Zuhause → Parkplatz | 7:42 | Parkiert und geht zu Fuss ins Büro.
fahrzeug: Auto | Papa | Spielplatz → Bahnhof | 7:44 | Bringt Lia vom Spielplatz zum Zug.
fahrzeug: Auto | Oma | Bahnhof → Spielplatz | 7:48 | Bringt Lia den vergessenen Sonnenhut.`,
`name: Stadt: Erster Schultag
stufe: mittel
start: 7:30
geschichte: Heute ist der erste Schultag. Mama Huber bringt die neuen Schulsachen mit dem Auto ins Schulhaus. Tim radelt von der Kirche zur Turnhalle. Nico fährt den Bus 13 über den Ring. Lernt die grosse Stadt kennen, bevor es voll wird.
ende: Alle sind pünktlich: Die Schulsachen sind da, Tim turnt, und der Bus 13 war am Spitalweg. Jetzt kennt ihr die Stadt.
hinweis: Schaut die gestrichelten Linien an: So fährt jedes Fahrzeug. Bei den Kreuzungen gilt Rechtsvortritt, ausser es steht eine Tafel. Beim Bahnübergang hat der Zug Vortritt.
karte: 10 10
kachel: 0 0 Dorfstrasse ES
kachel: 9 0 Hauptstrasse WS
kachel: 0 9 Dorfstrasse NE
kachel: 9 9 Hauptstrasse NW
kachel: 1 0 Dorfstrasse WE
kachel: 1 9 Dorfstrasse WE
kachel: 2 0 Dorfstrasse WE
kachel: 2 9 Dorfstrasse WE
kachel: 3 0 Dorfstrasse WE
kachel: 3 9 Dorfstrasse WE
kachel: 5 0 Dorfstrasse WE
kachel: 5 9 Dorfstrasse WE
kachel: 6 0 Dorfstrasse WE
kachel: 6 9 Dorfstrasse WE
kachel: 8 0 Dorfstrasse WE bis=Hauptstrasse
kachel: 8 9 Dorfstrasse WE bis=Hauptstrasse
kachel: 4 0 Dorfstrasse NESW
kachel: 4 9 Dorfstrasse NESW
kachel: 7 0 Dorfstrasse WE bahn=NS
kachel: 7 9 Dorfstrasse WE bahn=NS
kachel: 0 1 Dorfstrasse NS
kachel: 9 1 Hauptstrasse NS
kachel: 0 3 Dorfstrasse NS
kachel: 9 3 Hauptstrasse NS
kachel: 0 8 Dorfstrasse NS
kachel: 9 8 Hauptstrasse NS
kachel: 0 2 Dorfstrasse NES
kachel: 9 2 Hauptstrasse NSW
kachel: 0 7 Dorfstrasse NES
kachel: 9 7 Hauptstrasse NSW
kachel: 0 4 Dorfstrasse NS bis=Hauptstrasse
kachel: 0 6 Hauptstrasse NS bis=Dorfstrasse
kachel: 9 4 Hauptstrasse NS
kachel: 9 6 Hauptstrasse NS insel
kachel: 0 5 Hauptstrasse NESW vortritt=NS
kachel: 9 5 Hauptstrasse NESW vortritt=NS
kachel: 1 5 Hauptstrasse WE
kachel: 2 5 Hauptstrasse WE
kachel: 3 5 Hauptstrasse WE
kachel: 5 5 Hauptstrasse WE
kachel: 8 5 Hauptstrasse WE
kachel: 6 5 Hauptstrasse WE
kachel: 7 5 Hauptstrasse WE bahn=NS
kachel: 4 5 Hauptstrasse NESW vortritt=WE
kachel: 4 1 Dorfstrasse NS bis=Quartierstrasse
kachel: 4 2 Quartierstrasse NESW
kachel: 4 3 Quartierstrasse NS
kachel: 4 4 Quartierstrasse NS bis=Hauptstrasse
kachel: 4 6 Hauptstrasse NS bis=Quartierstrasse
kachel: 4 7 Quartierstrasse NESW
kachel: 4 8 Quartierstrasse NS bis=Dorfstrasse
kachel: 1 2 Dorfstrasse WE bis=Gasse
kachel: 2 2 Gasse WE ausweichstelle=S
kachel: 3 2 Gasse WE bis=Quartierstrasse
kachel: 5 2 Quartierstrasse WE bis=Kiesweg
kachel: 6 2 Kiesweg WE tunnel
kachel: 7 2 Kiesweg WE bahn=NS
kachel: 8 2 Kiesweg WE bis=Hauptstrasse
kachel: 1 7 Dorfstrasse WE bis=Gasse
kachel: 2 7 Brücke WE
kachel: 3 7 Gasse WE bis=Quartierstrasse
kachel: 5 7 Quartierstrasse WE
kachel: 6 7 Quartierstrasse WE
kachel: 7 7 Quartierstrasse WE bahn=NS
kachel: 8 7 Quartierstrasse WE bis=Hauptstrasse
kachel: 7 1 Gleis NS
kachel: 7 3 Gleis NS bahnhof=Seebach
kachel: 7 4 Gleis NS
kachel: 7 6 Gleis NS
kachel: 7 8 Gleis NS
kachel: 2 6 Wasser NS
kachel: 2 8 Wasser NS
kachel: 1 1 Park
kachel: 6 1 Wald
kachel: 5 6 Park
kachel: 8 4 Wald
ort: Zuhause Huber 1 0 S
ort: Lädeli 3 0 S
ort: Bäckerei 6 0 S
ort: Grosi 8 0 S
ort: Kiesgrube 0 3 E
ort: Mühle 2 2 N
ort: Kirche 3 2 S
ort: Zuhause Rossi 5 2 S
ort: Spital 9 3 W
ort: Kiosk 3 5 N
ort: Baustelle 5 5 N
ort: Feuerwehr 0 6 E
ort: Garage 0 8 E
ort: Werkhof 9 8 W
ort: Schulhaus 5 9 N
ort: Turnhalle 3 9 N
ort: Fabrik 8 7 S
ort: Bahnhof 8 2 S
haltestelle: Linde 4 1 5
haltestelle: Rathaus 4 3 5
haltestelle: Seepark 4 5 5
haltestelle: Ostring 9 8 5
haltestelle: Marktplatz 9 3 5
haltestelle: Westtor 9 1 5
haltestelle: Sonnenhof 13 5 0
haltestelle: Spitalweg 13 9 4
haltestelle: Kirchweg 2 4 3
haltestelle: Ostende 2 9 7
haltestelle: Fabrikstrasse 2 6 7
linie: 4 | Linde, Rathaus, Seepark
linie: 9 | Ostring, Marktplatz, Westtor
linie: 13 | Sonnenhof, Spitalweg
linie: 2 | Kirchweg, Fabrikstrasse, Ostende
zug: S3 | 7:36 | 7 0 → 7 9 | alle 40
zug: S12 | 7:56 | 7 9 → 7 0 | alle 40
fahrzeug: Auto | Familie Huber | Zuhause Huber → Schulhaus | 7:47 | Mama bringt die neuen Schulsachen.
fahrzeug: Velo | Familie Huber | Kirche → Turnhalle | 8:02 | Tim hat Turnen.
fahrzeug: Bus 13 | Verkehrsbetriebe | | 7:52 | Nico fährt den Bus 13 über den Ring zum Spitalweg.
verkehr: Auto | Spital → Lädeli | 7:34`,
`name: Der Tunnel
stufe: schwer
start: 7:30
geschichte: Noah fährt mit dem Auto zum Bahnhof. Elin auf dem Velo und Luca auf dem Töff kommen ihm entgegen. Mitten im Wald führt ein schmaler Kiesweg durch einen Tunnel. Man sieht nicht hinein und nicht auf die andere Seite.
ende: Alle sind durch den Tunnel gekommen, ohne sich darin zu treffen.
hinweis: Im Tunnel hat nur ein Auto Platz. Velo und Töff kreuzen sich gerade noch. Mit der Sichtwand seht ihr nur eure Seite: Sagt laut, wann ihr in den Tunnel fahrt. Neu: Ein graues Velo fährt hinter Noah in den Tunnel.
karte: 5 3
kachel: 0 1 Quartierstrasse WE
kachel: 1 1 Quartierstrasse WE bis=Kiesweg
kachel: 2 1 Kiesweg WE tunnel
kachel: 3 1 Kiesweg WE bis=Quartierstrasse
kachel: 4 1 Quartierstrasse WE
kachel: 2 0 Wald
kachel: 2 2 Wald
kachel: 1 0 Wald
kachel: 3 2 Wald
sichtwand: x 2.5
ort: Zuhause 0 1 S
ort: Bahnhof 4 1 N
ort: Kiosk 3 1 N
ort: Garage 4 1 S
fahrzeug: Auto | Noah | Zuhause → Bahnhof | 7:43 | Will den Zug erwischen.
fahrzeug: Velo | Elin | Kiosk → Zuhause | 7:36 | Bringt Grosi die Zeitung.
fahrzeug: Töff | Luca | Garage → Zuhause | 7:38 | Hat frische Brötchen dabei.
verkehr: Velo | 0 1 → 4 1 | 7:32`,
`name: Grosser Verkehr
stufe: schwer
start: 7:30
geschichte: Auf der Hauptstrasse ist ein Unfall passiert. Die Spur nach links bleibt zu, bis die Polizei da war. Das Tram 4 fährt vom Bahnhof zum Werk, der Gelenkbus 2 von der Fabrik zum Dorfplatz. Wachtmeister Keller kommt mit dem Polizeiauto aus der Wache.
ende: Die Polizei hat den Unfall aufgenommen, Tram und Bus sind durch. Die Hauptstrasse ist wieder frei.
hinweis: Die Polizei muss neben dem Unfall eine Runde stehen bleiben, dann ist die Spur frei. Der Gelenkbus will genau dorthin. Das Tram kann auch rückwärts fahren. Neu: Graue Autos fahren auf der Hauptstrasse. Beim Unfall bleiben auch sie stehen, bis die Polizei da war.
karte: 6 4
kachel: 0 1 Hauptstrasse WE
kachel: 1 1 Hauptstrasse WE
kachel: 2 1 Hauptstrasse WE
kachel: 3 1 Hauptstrasse WES vortritt=WE
kachel: 4 1 Hauptstrasse WE insel
kachel: 5 1 Hauptstrasse WE
kachel: 3 2 Hauptstrasse NS
kachel: 3 3 Hauptstrasse NS
kachel: 0 3 Wald
kachel: 5 3 Park
ort: Polizeiwache 0 1 S
ort: Baustelle 3 3 W
haltestelle: Bahnhof 4 5 1
haltestelle: Werk 4 3 3
haltestelle: Fabrik 2 3 2
haltestelle: Dorfplatz 2 2 1
linie: 4 | Bahnhof, Werk
linie: 2 | Fabrik, Dorfplatz
sperrung: 2 1 7:30 - seite=N unfall räumt=polizei
fahrzeug: Polizei | Wachtmeister Keller | Polizeiwache → Baustelle | 7:40 | Nimmt den Unfall auf und sichert dann die Baustelle.
fahrzeug: Tram 4 | Frau Keller | | 7:40 | Fährt die Linie 4 zum Werk.
fahrzeug: Gelenkbus 2 | Nico | | 7:40 | Fährt die Linie 2, viele Leute wollen zum Dorfplatz.
verkehr: Auto | 5 1 → 0 1 | 7:31 | alle 3 bis 7:40
verkehr: Auto | 0 1 → 5 1 | 7:32 | alle 4 bis 7:40`,
`name: Blaulicht und Pizza
stufe: schwer
start: 7:30
geschichte: Auf der Hauptstrasse ist ein Unfall passiert. Die Spur nach links ist zu, bis die Ambulanz da war. Der Bus 7 hat eine eigene Busspur. Luca bringt mit dem Töff Pizzas zu Grosi und ins Büro.
ende: Die Ambulanz hat geholfen, der Bus war pünktlich und die Pizzas sind noch warm.
hinweis: Die Ambulanz muss neben dem Unfall eine Runde stehen bleiben. Noah steht ihr im Weg: Wer macht Platz? Auf der Busspur dürfen nur Bus und Blaulicht fahren. Der Pizzakurier hält bei jeder Lieferung eine Runde. Neu: Auf der Dorfstrasse fahren graue Autos. Sie warten hinter dem Pizzakurier, wenn er liefert.
karte: 7 4
kachel: 0 1 Hauptstrasse WE busspur=S
kachel: 1 1 Hauptstrasse WE busspur=S
kachel: 2 1 Hauptstrasse WE busspur=S
kachel: 3 1 Hauptstrasse WES
kachel: 4 1 Hauptstrasse WE busspur=S
kachel: 5 1 Hauptstrasse WE busspur=S
kachel: 6 1 Hauptstrasse WE busspur=S
kachel: 3 2 Hauptstrasse NS bis=Dorfstrasse
kachel: 0 3 Dorfstrasse WE
kachel: 1 3 Dorfstrasse WE
kachel: 2 3 Dorfstrasse WE
kachel: 3 3 Dorfstrasse WEN
kachel: 4 3 Dorfstrasse WE
kachel: 5 3 Dorfstrasse WE
kachel: 6 3 Dorfstrasse WE
kachel: 1 2 Park
kachel: 5 2 Wald
ort: Spital 0 1 N
ort: Rettungswache 6 1 N
ort: Garage 4 1 N
ort: Pizzeria 0 3 S
ort: Grosi 2 3 N
ort: Büro 6 3 N
haltestelle: West 7 0 1
haltestelle: Post 7 2 1
haltestelle: Markt 7 5 1
linie: 7 | West, Post, Markt
sperrung: 1 1 7:30 - seite=N unfall räumt=ambulanz
fahrzeug: Ambulanz | Rettungsdienst | Rettungswache → Spital | 7:39 | Hilft beim Unfall und fährt dann ins Spital.
fahrzeug: Auto | Noah | Garage → Spital | 7:40 | Besucht Grosi im Spital.
fahrzeug: Bus 7 | Frau Keller | | 7:40 | Fährt die Linie 7 auf der Busspur.
fahrzeug: Auto | Mira | Grosi → Garage | 7:40 | Bringt das Auto in die Garage.
fahrzeug: Pizzakurier | Luca | Pizzeria → Grosi → Büro | 7:40 | Zwei Pizzas, noch heiss.
verkehr: Auto | 0 3 → 6 3 | 7:31 | alle 3 bis 7:40
verkehr: Auto | 6 3 → 0 3 | 7:32 | alle 4 bis 7:40`,
`name: Stadt: Unfall am Ring
stufe: schwer
start: 7:30
geschichte: Auf der Hauptstrasse beim Seepark ist ein Unfall passiert. Die Spur nach rechts bleibt zu, bis die Polizei da war. Die Polizei fährt von der Feuerwehr los. Gleichzeitig wollen alle zur Arbeit, zur Schule und zum Zug.
ende: Die Polizei hat den Unfall aufgenommen, und trotzdem sind alle rechtzeitig angekommen. Ihr habt dem Blaulicht Platz gemacht.
hinweis: Die Polizei muss in den blauen Bereich beim Unfall und dort eine Runde mit 0 km/h stehen. Bis dann ist die Spur zu. Wer kann einen Umweg fahren?
karte: 10 10
kachel: 0 0 Dorfstrasse ES
kachel: 9 0 Hauptstrasse WS
kachel: 0 9 Dorfstrasse NE
kachel: 9 9 Hauptstrasse NW
kachel: 1 0 Dorfstrasse WE
kachel: 1 9 Dorfstrasse WE
kachel: 2 0 Dorfstrasse WE
kachel: 2 9 Dorfstrasse WE
kachel: 3 0 Dorfstrasse WE
kachel: 3 9 Dorfstrasse WE
kachel: 5 0 Dorfstrasse WE
kachel: 5 9 Dorfstrasse WE
kachel: 6 0 Dorfstrasse WE
kachel: 6 9 Dorfstrasse WE
kachel: 8 0 Dorfstrasse WE bis=Hauptstrasse
kachel: 8 9 Dorfstrasse WE bis=Hauptstrasse
kachel: 4 0 Dorfstrasse NESW
kachel: 4 9 Dorfstrasse NESW
kachel: 7 0 Dorfstrasse WE bahn=NS
kachel: 7 9 Dorfstrasse WE bahn=NS
kachel: 0 1 Dorfstrasse NS
kachel: 9 1 Hauptstrasse NS
kachel: 0 3 Dorfstrasse NS
kachel: 9 3 Hauptstrasse NS
kachel: 0 8 Dorfstrasse NS
kachel: 9 8 Hauptstrasse NS
kachel: 0 2 Dorfstrasse NES
kachel: 9 2 Hauptstrasse NSW
kachel: 0 7 Dorfstrasse NES
kachel: 9 7 Hauptstrasse NSW
kachel: 0 4 Dorfstrasse NS bis=Hauptstrasse
kachel: 0 6 Hauptstrasse NS bis=Dorfstrasse
kachel: 9 4 Hauptstrasse NS
kachel: 9 6 Hauptstrasse NS insel
kachel: 0 5 Hauptstrasse NESW vortritt=NS
kachel: 9 5 Hauptstrasse NESW vortritt=NS
kachel: 1 5 Hauptstrasse WE
kachel: 2 5 Hauptstrasse WE
kachel: 3 5 Hauptstrasse WE
kachel: 5 5 Hauptstrasse WE
kachel: 8 5 Hauptstrasse WE
kachel: 6 5 Hauptstrasse WE
kachel: 7 5 Hauptstrasse WE bahn=NS
kachel: 4 5 Hauptstrasse NESW vortritt=WE
kachel: 4 1 Dorfstrasse NS bis=Quartierstrasse
kachel: 4 2 Quartierstrasse NESW
kachel: 4 3 Quartierstrasse NS
kachel: 4 4 Quartierstrasse NS bis=Hauptstrasse
kachel: 4 6 Hauptstrasse NS bis=Quartierstrasse
kachel: 4 7 Quartierstrasse NESW
kachel: 4 8 Quartierstrasse NS bis=Dorfstrasse
kachel: 1 2 Dorfstrasse WE bis=Gasse
kachel: 2 2 Gasse WE ausweichstelle=S
kachel: 3 2 Gasse WE bis=Quartierstrasse
kachel: 5 2 Quartierstrasse WE bis=Kiesweg
kachel: 6 2 Kiesweg WE tunnel
kachel: 7 2 Kiesweg WE bahn=NS
kachel: 8 2 Kiesweg WE bis=Hauptstrasse
kachel: 1 7 Dorfstrasse WE bis=Gasse
kachel: 2 7 Brücke WE
kachel: 3 7 Gasse WE bis=Quartierstrasse
kachel: 5 7 Quartierstrasse WE
kachel: 6 7 Quartierstrasse WE
kachel: 7 7 Quartierstrasse WE bahn=NS
kachel: 8 7 Quartierstrasse WE bis=Hauptstrasse
kachel: 7 1 Gleis NS
kachel: 7 3 Gleis NS bahnhof=Seebach
kachel: 7 4 Gleis NS
kachel: 7 6 Gleis NS
kachel: 7 8 Gleis NS
kachel: 2 6 Wasser NS
kachel: 2 8 Wasser NS
kachel: 1 1 Park
kachel: 6 1 Wald
kachel: 5 6 Park
kachel: 8 4 Wald
ort: Zuhause Huber 1 0 S
ort: Lädeli 3 0 S
ort: Bäckerei 6 0 S
ort: Grosi 8 0 S
ort: Kiesgrube 0 3 E
ort: Mühle 2 2 N
ort: Kirche 3 2 S
ort: Zuhause Rossi 5 2 S
ort: Spital 9 3 W
ort: Kiosk 3 5 N
ort: Baustelle 5 5 N
ort: Feuerwehr 0 6 E
ort: Garage 0 8 E
ort: Werkhof 9 8 W
ort: Schulhaus 5 9 N
ort: Turnhalle 3 9 N
ort: Fabrik 8 7 S
ort: Bahnhof 8 2 S
haltestelle: Linde 4 1 5
haltestelle: Rathaus 4 3 5
haltestelle: Seepark 4 5 5
haltestelle: Ostring 9 8 5
haltestelle: Marktplatz 9 3 5
haltestelle: Westtor 9 1 5
haltestelle: Sonnenhof 13 5 0
haltestelle: Spitalweg 13 9 4
haltestelle: Kirchweg 2 4 3
haltestelle: Ostende 2 9 7
haltestelle: Fabrikstrasse 2 6 7
linie: 4 | Linde, Rathaus, Seepark
linie: 9 | Ostring, Marktplatz, Westtor
linie: 13 | Sonnenhof, Spitalweg
linie: 2 | Kirchweg, Fabrikstrasse, Ostende
zug: S3 | 7:36 | 7 0 → 7 9 | alle 40
zug: S12 | 7:56 | 7 9 → 7 0 | alle 40
sperrung: 6 5 7:30 - seite=S unfall räumt=polizei
fahrzeug: Polizei | Polizei | Feuerwehr → Werkhof | 7:45 | Nimmt den Unfall auf.
fahrzeug: Auto | Familie Rossi | Zuhause Rossi → Bahnhof | 7:46 | Papa bringt Nonna zum Zug.
fahrzeug: Lastwagen | Baufirma Brunner | Kiesgrube → Baustelle | 7:50 | Bringt Kies, die Betonmischer warten.
fahrzeug: Auto | Familie Huber | Garage → Spital | 7:50 | Mama beginnt ihren Dienst im Spital.
fahrzeug: Velo | Familie Rossi | Turnhalle → Kiosk | 8:00 | Mia holt Zeitungen am Kiosk.
verkehr: Auto | Kirche → Werkhof | 7:33
verkehr: Velo | Kiosk → Bahnhof | 7:36`,
`name: Das Tal der zwei Tunnels
stufe: sehr schwer
start: 7:30
geschichte: Das Tal mit der Mühle und dem Schulhaus liegt zwischen zwei Bergen. Von Westen und von Osten führt je ein enger Kiesweg durch einen Tunnel hinein. Fünf Pläne, und niemand sieht über den Berg.
ende: Alle sind durch die Berge gekommen, ohne sich in einem Tunnel zu treffen. Ihr habt euch nur mit Reden abgesprochen.
hinweis: Jedes Gerät sieht nur sein Tal. Berg, Wald und Tunnel verdecken die Sicht. Im Tunnel hat nur ein Auto oder der Lastwagen Platz. Sagt laut, wann ihr hineinfahrt und wann ihr wieder draussen seid!
karte: 9 5
kachel: 0 2 Dorfstrasse WE
kachel: 1 2 Kiesweg WE tunnel
kachel: 2 2 Dorfstrasse WE
kachel: 3 2 Dorfstrasse WE
kachel: 4 2 Dorfstrasse NESW
kachel: 5 2 Dorfstrasse WE
kachel: 6 2 Dorfstrasse WE
kachel: 7 2 Kiesweg WE tunnel
kachel: 8 2 Dorfstrasse WE
kachel: 4 1 Quartierstrasse NS
kachel: 4 0 Quartierstrasse NS
kachel: 4 3 Quartierstrasse NS
kachel: 4 4 Quartierstrasse NS
kachel: 1 0 Berg
kachel: 1 1 Berg
kachel: 1 3 Berg
kachel: 1 4 Berg
kachel: 7 0 Berg
kachel: 7 1 Berg
kachel: 7 3 Berg
kachel: 7 4 Berg
kachel: 2 0 Wald
kachel: 6 4 Wald
kachel: 5 1 Park
kachel: 3 3 Wiese
ort: Zuhause 0 2 S
ort: Bauernhof 0 2 N
ort: Bahnhof 8 2 N
ort: Kiosk 8 2 S
ort: Mühle 4 0 E
ort: Säge 4 1 W
ort: Schulhaus 4 4 W
fahrzeug: Auto | Noah | Zuhause → Bahnhof | 7:52 | Will den Zug um 7:53 erwischen.
fahrzeug: Auto | Mira | Kiosk → Bauernhof | 7:52 | Holt Eier auf dem Bauernhof.
fahrzeug: Lastwagen | Sara | Mühle → Zuhause | 7:54 | Bringt Mehl ins Dorf.
fahrzeug: Velo | Elin | Schulhaus → Kiosk | 7:58 | Holt Zeitungen am Kiosk.
fahrzeug: Töff | Luca | Säge → Bahnhof | 7:50 | Bringt Grosi den vergessenen Schirm.`,
`name: Die grosse Stadt
stufe: sehr schwer
start: 7:30
geschichte: Um halb acht erwacht die Stadt. Trams, Busse und Züge fahren nach Fahrplan, Familien bringen Kinder zur Schule, die Baufirma liefert Kies und Mehl. Vier Teams, sechzehn Fahrzeuge, zwei Züge: Schafft ihr es, dass alle rechtzeitig ankommen, ohne dass sich jemand berührt?
ende: Die ganze Stadt ist angekommen. Kein Kratzer, kein Hupen: Ihr habt den Verkehr gemeinsam gelenkt.
hinweis: Am Ziel bleibt jedes Fahrzeug stehen, bis es zum Kartenrand weiterfährt. In Kurven und Kreuzungen gilt höchstens 30 km/h. Lange Fahrzeuge holen in der Kurve aus und brauchen Platz von der Gegenspur. Gelenkbus, Tram und Zug knicken in den Gelenken. Beim Bahnübergang hat der Zug immer Vortritt. Neu: Fünf graue Fahrzeuge fahren von selbst durch die Stadt.
karte: 10 10
kachel: 0 0 Dorfstrasse ES
kachel: 9 0 Hauptstrasse WS
kachel: 0 9 Dorfstrasse NE
kachel: 9 9 Hauptstrasse NW
kachel: 1 0 Dorfstrasse WE
kachel: 1 9 Dorfstrasse WE
kachel: 2 0 Dorfstrasse WE
kachel: 2 9 Dorfstrasse WE
kachel: 3 0 Dorfstrasse WE
kachel: 3 9 Dorfstrasse WE
kachel: 5 0 Dorfstrasse WE
kachel: 5 9 Dorfstrasse WE
kachel: 6 0 Dorfstrasse WE
kachel: 6 9 Dorfstrasse WE
kachel: 8 0 Dorfstrasse WE bis=Hauptstrasse
kachel: 8 9 Dorfstrasse WE bis=Hauptstrasse
kachel: 4 0 Dorfstrasse NESW
kachel: 4 9 Dorfstrasse NESW
kachel: 7 0 Dorfstrasse WE bahn=NS
kachel: 7 9 Dorfstrasse WE bahn=NS
kachel: 0 1 Dorfstrasse NS
kachel: 9 1 Hauptstrasse NS
kachel: 0 3 Dorfstrasse NS
kachel: 9 3 Hauptstrasse NS
kachel: 0 8 Dorfstrasse NS
kachel: 9 8 Hauptstrasse NS
kachel: 0 2 Dorfstrasse NES
kachel: 9 2 Hauptstrasse NSW
kachel: 0 7 Dorfstrasse NES
kachel: 9 7 Hauptstrasse NSW
kachel: 0 4 Dorfstrasse NS bis=Hauptstrasse
kachel: 0 6 Hauptstrasse NS bis=Dorfstrasse
kachel: 9 4 Hauptstrasse NS
kachel: 9 6 Hauptstrasse NS insel
kachel: 0 5 Hauptstrasse NESW vortritt=NS
kachel: 9 5 Hauptstrasse NESW vortritt=NS
kachel: 1 5 Hauptstrasse WE
kachel: 2 5 Hauptstrasse WE
kachel: 3 5 Hauptstrasse WE
kachel: 5 5 Hauptstrasse WE
kachel: 8 5 Hauptstrasse WE
kachel: 6 5 Hauptstrasse WE
kachel: 7 5 Hauptstrasse WE bahn=NS
kachel: 4 5 Hauptstrasse NESW vortritt=WE
kachel: 4 1 Dorfstrasse NS bis=Quartierstrasse
kachel: 4 2 Quartierstrasse NESW
kachel: 4 3 Quartierstrasse NS
kachel: 4 4 Quartierstrasse NS bis=Hauptstrasse
kachel: 4 6 Hauptstrasse NS bis=Quartierstrasse
kachel: 4 7 Quartierstrasse NESW
kachel: 4 8 Quartierstrasse NS bis=Dorfstrasse
kachel: 1 2 Dorfstrasse WE bis=Gasse
kachel: 2 2 Gasse WE ausweichstelle=S
kachel: 3 2 Gasse WE bis=Quartierstrasse
kachel: 5 2 Quartierstrasse WE bis=Kiesweg
kachel: 6 2 Kiesweg WE tunnel
kachel: 7 2 Kiesweg WE bahn=NS
kachel: 8 2 Kiesweg WE bis=Hauptstrasse
kachel: 1 7 Dorfstrasse WE bis=Gasse
kachel: 2 7 Brücke WE
kachel: 3 7 Gasse WE bis=Quartierstrasse
kachel: 5 7 Quartierstrasse WE
kachel: 6 7 Quartierstrasse WE
kachel: 7 7 Quartierstrasse WE bahn=NS
kachel: 8 7 Quartierstrasse WE bis=Hauptstrasse
kachel: 7 1 Gleis NS
kachel: 7 3 Gleis NS bahnhof=Seebach
kachel: 7 4 Gleis NS
kachel: 7 6 Gleis NS
kachel: 7 8 Gleis NS
kachel: 2 6 Wasser NS
kachel: 2 8 Wasser NS
kachel: 1 1 Park
kachel: 6 1 Wald
kachel: 5 6 Park
kachel: 8 4 Wald
ort: Zuhause Huber 1 0 S
ort: Lädeli 3 0 S
ort: Bäckerei 6 0 S
ort: Grosi 8 0 S
ort: Kiesgrube 0 3 E
ort: Mühle 2 2 N
ort: Kirche 3 2 S
ort: Zuhause Rossi 5 2 S
ort: Spital 9 3 W
ort: Kiosk 3 5 N
ort: Baustelle 5 5 N
ort: Feuerwehr 0 6 E
ort: Garage 0 8 E
ort: Werkhof 9 8 W
ort: Schulhaus 5 9 N
ort: Turnhalle 3 9 N
ort: Fabrik 8 7 S
ort: Bahnhof 8 2 S
haltestelle: Linde 4 1 5
haltestelle: Rathaus 4 3 5
haltestelle: Seepark 4 5 5
haltestelle: Ostring 9 8 5
haltestelle: Marktplatz 9 3 5
haltestelle: Westtor 9 1 5
haltestelle: Sonnenhof 13 5 0
haltestelle: Spitalweg 13 9 4
haltestelle: Kirchweg 2 4 3
haltestelle: Ostende 2 9 7
haltestelle: Fabrikstrasse 2 6 7
linie: 4 | Linde, Rathaus, Seepark
linie: 9 | Ostring, Marktplatz, Westtor
linie: 13 | Sonnenhof, Spitalweg
linie: 2 | Kirchweg, Fabrikstrasse, Ostende
zug: S3 | 7:36 | 7 0 → 7 9 | alle 40
zug: S12 | 7:56 | 7 9 → 7 0 | alle 40
sperrung: 5 7 7:37 7:42 seite=S unfall
fahrzeug: Tram 4 | Verkehrsbetriebe | | 7:59 | Frau Keller fährt die Linie 4 nach Seepark.
fahrzeug: Tram 9 | Verkehrsbetriebe | | 7:54 | Herr Meier fährt die Linie 9 zum Westtor.
fahrzeug: Bus 13 | Verkehrsbetriebe | | 7:50 | Nico fährt den Bus 13 über den Ring zum Spitalweg.
fahrzeug: Gelenkbus 2 | Verkehrsbetriebe | | 8:15 | Sara fährt den Gelenkbus 2 zur Fabrik und ans Ostende.
fahrzeug: Auto | Familie Huber | Zuhause Huber → Spital | 7:51 | Mama beginnt ihren Dienst im Spital.
fahrzeug: Velo | Familie Huber | Kirche → Schulhaus | 8:15 | Tim will vor dem Läuten in der Schule sein.
fahrzeug: Velo | Familie Huber | Mühle → Turnhalle | 8:16 | Lea hat Turnen.
fahrzeug: Töff | Familie Huber | Garage → Bahnhof | 7:58 | Luca holt Grosi am Bahnhof ab.
fahrzeug: Auto | Familie Rossi | Zuhause Rossi → Bahnhof | 7:43 | Papa bringt Nonna zum Zug.
fahrzeug: Auto | Familie Rossi | Feuerwehr → Lädeli | 7:46 | Gianni holt Gipfeli für die Feuerwehr.
fahrzeug: Velo | Familie Rossi | Turnhalle → Kiosk | 8:04 | Mia holt Zeitungen am Kiosk.
fahrzeug: Töff | Familie Rossi | Grosi → Garage | 7:56 | Marco bringt den Töff in die Garage.
fahrzeug: Lastwagen | Baufirma Brunner | Kiesgrube → Baustelle | 8:07 | Bringt Kies, die Betonmischer warten.
fahrzeug: Lastwagen | Baufirma Brunner | Werkhof → Schulhaus | 7:38 | Bringt neue Tische ins Schulhaus.
fahrzeug: Lastwagen | Baufirma Brunner | Bäckerei → Fabrik | 7:53 | Holt Kisten für die Fabrik.
fahrzeug: Auto | Baufirma Brunner | Lädeli → Werkhof | 7:59 | Der Chef fährt zum Werkhof.
verkehr: Velo | Kiosk → Bahnhof | 7:32
verkehr: Auto | Bäckerei → Turnhalle | 7:35
verkehr: Auto | Spital → Lädeli | 7:40
verkehr: Töff | Fabrik → Mühle | 7:45
verkehr: Auto | Kirche → Werkhof | 7:50`,
`name: Fluss, Fels und Zebrastreifen
stufe: mittel
start: 7:30
geschichte: Im Tal gibt es eine Klappbrücke über den Fluss, einen Zebrastreifen vor dem Schulhaus und einen Berg, von dem manchmal Steine rollen. Heute ist alles gleichzeitig los.
ende: Schiff, Fussgänger und Felsbrocken sind vorbei, und alle sind angekommen.
hinweis: Das Schiff fährt jede Runde eine Kachel. Die Brücke ist offen, wenn es davor, darunter oder dahinter ist. Der Fussgänger macht jede Runde einen Schritt. Der Fels kommt alle 10 Minuten.
karte: 6 4
kachel: 0 1 Dorfstrasse WE
kachel: 1 1 Dorfstrasse WE insel
kachel: 2 1 Brücke WE
kachel: 3 1 Dorfstrasse WE
kachel: 4 1 Dorfstrasse WE
kachel: 5 1 Dorfstrasse WS
kachel: 5 2 Quartierstrasse NS
kachel: 5 3 Quartierstrasse NW
kachel: 4 3 Quartierstrasse WE
kachel: 3 3 Quartierstrasse E
kachel: 2 0 Wasser NS
kachel: 2 2 Wasser NS
kachel: 2 3 Wasser NS
kachel: 4 0 Berg
kachel: 3 0 Wald
kachel: 0 3 Wiese
ort: Bäckerei 0 1 N
ort: Schulhaus 1 1 S
ort: Hafen 3 1 S
ort: Berghof 4 1 S
ort: Kiosk 5 2 W
ort: Grosi 3 3 N
fussgänger: 1 1 7:32 schritte=5 pause=5
fels: 4 1 7:33 alle=10 von=N
schiff: 2 0 → 2 3 7:31 pause=4
fahrzeug: Auto | Mira | Bäckerei → Grosi | 7:51 | Besucht Grosi.
fahrzeug: Velo | Tim | Grosi → Schulhaus | 7:53 | Hat Schule.
fahrzeug: Lastwagen | Sara | Kiosk → Bäckerei | 7:43 | Bringt Mehl.
fahrzeug: Auto | Ben | Hafen → Kiosk | 7:39 | Holt die Zeitung.`];
const CUSTOM_TEMPLATE=`name: Meine Welt
start: 7:30
karte: 6 4`;
LEVELS.push(...STADT);
export {LEVELS,CUSTOM_TEMPLATE};
