#!/usr/bin/env python3
"""Kampagne «Unsere Stadt»: eine Stadt (16 × 12 Kacheln), 20 Levels.
Jedes Level zeigt einen Ausschnitt; der Ausschnitt wird von Level zu Level grösser.
Aufruf: python3 tools/stadt.py  → tools/stadt-roh.json  (danach: node tools/stadt.mjs)"""
import json, os

KARTE = [  # x 0 … 15
    "^^^w.....#...~.w",  # 0
    "TTKKKKG..#...~ww",  # 1
    "^^^.QwG..#...~.^",  # 2
    "p.Q.Q.G..#...~.^",  # 3
    "DDDDDDDDD=DDDBDD",  # 4
    "..P.Q...w#.Q.~.Q",  # 5
    "HHHHHHHHH=HHHBHH",  # 6
    ".Q..Q....#.Qw~.Q",  # 7
    "~B~~B~~~~I~B~~.Q",  # 8
    ".Q..Q..P.#.Qp..Q",  # 9
    "QQQQQQQQQ=QQQQQQ",  # 10
    "w..w.P...#.wwp..",  # 11
]
COLS, ROWS = 16, 12
KIND = {"H": "Hauptstrasse", "D": "Dorfstrasse", "Q": "Quartierstrasse", "G": "Gasse", "K": "Kiesweg", "T": "Kiesweg", "B": "Brücke"}
ROAD = set("HDQGKTB=")
RAIL = set("#I=")
WATER = set("~BI")
EDGE = {(0, 1): "W", (0, 4): "W", (15, 4): "E", (0, 6): "W", (15, 6): "E", (0, 10): "W", (15, 10): "E", (9, 0): "N", (9, 11): "S", (13, 0): "N", (0, 8): "W"}
OPT = {  # Zusätze pro Kachel
    (0, 1): "tunnel", (1, 1): "tunnel", (6, 2): "ausweichstelle=E", (4, 6): "stop=NS", (4, 1): "vortritt=WE",
    (6, 6): "busspur=S", (7, 6): "busspur=S", (8, 6): "busspur=S",
    (5, 10): "veloweg=N", (6, 10): "veloweg=N", (7, 10): "veloweg=N", (8, 10): "veloweg=N",
}
NOQUER = {(4, 4)}  # reine Rechtsvortritt-Kreuzung
D = {"N": (0, -1), "E": (1, 0), "S": (0, 1), "W": (-1, 0)}
OPP = {"N": "S", "S": "N", "E": "W", "W": "E"}
c = lambda x, y: KARTE[y][x] if 0 <= x < COLS and 0 <= y < ROWS else " "

def kind_of(x, y):
    ch = c(x, y)
    if ch == "=": # Bahnübergang: Art der Nachbarn
        for d in "WE":
            n = c(x + D[d][0], y + D[d][1])
            if n in KIND: return KIND[n]
    return KIND.get(ch)

def arms(x, y, ok):
    a = [d for d in "NESW" if c(x + D[d][0], y + D[d][1]) in ok]
    if (x, y) in EDGE and EDGE[(x, y)] not in a: a.append(EDGE[(x, y)])
    return "".join(d for d in "NESW" if d in a)

TILES = {}
for y in range(ROWS):
    for x in range(COLS):
        ch = c(x, y)
        if ch == "^": TILES[(x, y)] = "Berg"
        elif ch == "w": TILES[(x, y)] = "Wald"
        elif ch == "p": TILES[(x, y)] = "Park"
        elif ch == "P": TILES[(x, y)] = "Parkplatz"
        elif ch == "~":
            a = arms(x, y, WATER)
            if len(a) == 1: a += OPP[a]
            TILES[(x, y)] = "Wasser " + a
        elif ch in "#I":
            a = arms(x, y, RAIL)
            o = ""
            if (x, y) == (9, 2): o = " bahnhof=Seebach"
            if ch == "I": o = " brücke"
            TILES[(x, y)] = f"Gleis {a}{o}"
        elif ch in ROAD:
            a = arms(x, y, ROAD)
            k = kind_of(x, y)
            o = []
            if ch == "=": o.append("bahn=NS")
            if (x, y) in OPT: o.append(OPT[(x, y)])
            if len(a) >= 3 and (x, y) not in NOQUER:  # Einmündung mit anderer Strassenart
                ew = "W" in a and "E" in a
                q = [kind_of(x + D[d][0], y + D[d][1]) for d in a if (d in "NS") == ew]
                q = [k2 for k2 in q if k2 and k2 != k and k2 != "Brücke"]
                if q: o.append("quer=" + q[0])
            if len(a) == 2 and a in ("NS", "EW") and ch not in "B=":
                last = "E" if a == "EW" else "S"
                n = kind_of(x + D[last][0], y + D[last][1])
                if n and n != k and n != "Brücke": o.append("bis=" + n)
            TILES[(x, y)] = f"{k} {a}" + ("".join(" " + s for s in o))

ORTE = [  # Name, x, y, Seite
    ("Bäckerei", 3, 4, "N"), ("Lädeli", 3, 4, "S"), ("Schulhaus", 5, 4, "S"), ("Kirche", 5, 4, "N"),
    ("Zuhause Huber", 4, 3, "W"), ("Zuhause Rossi", 6, 3, "W"), ("Post", 4, 5, "E"), ("Kiosk", 4, 5, "W"),
    ("Parkplatz Altstadt", 2, 4, "S"), ("Grosi", 2, 3, "E"), ("Rathaus", 5, 6, "N"), ("Spital", 3, 6, "N"), ("Garage", 2, 6, "S"),
    ("Mühle", 6, 2, "W"), ("Bauernhof", 3, 1, "S"), ("Kiesgrube", 5, 1, "N"), ("Sägerei", 2, 1, "N"), ("Bergbeiz", 1, 1, "S"),
    ("Bahnhof", 8, 4, "N"), ("Fabrik", 7, 4, "S"), ("Kino", 8, 6, "N"), ("Bauer Moser", 1, 4, "N"), ("Tankstelle", 0, 6, "N"),
    ("Velogeschäft", 10, 4, "N"), ("Café", 11, 4, "S"), ("Zoo", 12, 4, "N"), ("Campingplatz", 14, 4, "N"), ("Seebad", 15, 4, "S"),
    ("Feuerwehr", 10, 6, "S"), ("Polizeiposten", 11, 6, "N"), ("Werkhof", 12, 6, "S"), ("Rettungswache", 14, 6, "N"),
    ("Freibad", 1, 7, "E"), ("Turnhalle", 4, 7, "W"), ("Zuhause Keller", 1, 9, "W"), ("Gärtnerei", 4, 9, "E"),
    ("Pizzeria", 2, 10, "N"), ("Kindergarten", 3, 10, "S"), ("Parkplatz Süd", 5, 10, "S"), ("Einkaufszentrum", 7, 10, "N"),
    ("Museum", 11, 10, "N"), ("Bibliothek", 12, 10, "S"), ("Zuhause Meier", 14, 10, "N"), ("Altersheim", 15, 8, "W"), ("Stadion", 15, 9, "W"),
]
HALTE = [  # Name, Linie, x, y
    ("Westtor", "3", 0, 6), ("Lindenplatz", "3", 2, 6), ("Stadthaus", "3", 7, 6), ("Bahnhofplatz", "3", 11, 6), ("Ostbrücke", "3", 14, 6),
    ("Bergli", "8", 4, 2), ("Altstadt", "8", 4, 5), ("Badweg", "8", 4, 7), ("Südplatz", "8", 4, 9),
    ("Westend", "5", 0, 10), ("Kellerweg", "5", 1, 10), ("Markthalle", "5", 8, 10), ("Museumsplatz", "5", 12, 10), ("Stadion Süd", "5", 15, 10),
]
LINIEN = {"3": ["Westtor", "Lindenplatz", "Stadthaus", "Bahnhofplatz", "Ostbrücke"], "8": ["Bergli", "Altstadt", "Badweg", "Südplatz"],
          "5": ["Westend", "Kellerweg", "Markthalle", "Museumsplatz", "Stadion Süd"]}

# Levels: Ausschnitt (x0, y0, Breite, Höhe) in Stadt-Koordinaten. Fahrzeuge: "Art | Person | Weg | Absicht" (Frist rechnet tools/stadt.mjs aus).
# Verkehr, Sperrung: Koordinaten in Stadt-Koordinaten. zug=True: Züge auf dem Gleis x=9, soweit sichtbar.
LEVELS = [
 dict(n="Guten Morgen, Altstadt", st="leicht", r=(3, 3, 4, 2),
  g="Willkommen in unserer Stadt! Heute beginnt alles in der Altstadt. Mama Huber fährt zur Schule, Herr Rossi holt Brot, und Lina radelt zur Kirche.",
  e="Alle sind angekommen. Die Altstadt ist erwacht.", h="Auf der Dorfstrasse haben zwei Autos nebeneinander Platz. Zieht euer Fahrzeug nach vorne und drückt «Los!».",
  f=["Auto | Mama Huber | Zuhause Huber → Schulhaus | Bringt Tim zur Schule.", "Auto | Herr Rossi | Zuhause Rossi → Bäckerei | Holt frische Gipfeli.", "Velo | Lina | Lädeli → Kirche | Hilft beim Blumenschmuck."]),
 dict(n="Rechts vor links", st="leicht", r=(3, 3, 4, 3),
  g="Jetzt sieht man auch die Strasse zur Post. Bei der grossen Kreuzung in der Altstadt steht keine Tafel.",
  e="Niemand ist zusammengestossen. Ihr kennt jetzt den Rechtsvortritt.", h="Ohne Tafel gilt: Wer von rechts kommt, darf zuerst fahren.",
  f=["Auto | Herr Rossi | Zuhause Rossi → Kiosk | Kauft die Zeitung.", "Velo | Tim | Post → Kirche | Bringt einen Brief.", "Auto | Mama Huber | Zuhause Huber → Lädeli | Kauft Milch."],
  v=["Auto | 3 4 → 6 4 | 7:32"]),
 dict(n="Stopp an der Hauptstrasse", st="leicht", r=(3, 3, 4, 4),
  g="Unten taucht die Hauptstrasse auf. Dort fahren viele Autos. Wer aus der Altstadt kommt, hat eine Stopp-Tafel.",
  e="Alle haben beim Stopp gut geschaut. Das Spital und das Rathaus sind erreicht.", h="Beim Stopp ganz anhalten. Die Hauptstrasse hat Vortritt. Wartet auf eine Lücke im grauen Verkehr.",
  f=["Auto | Mama Huber | Zuhause Huber → Spital | Arbeitet heute im Spital.", "Lastwagen | Sara | Spital → Schulhaus | Bringt neue Pulte.", "Velo | Tim | Kirche → Rathaus | Holt ein Formular."],
  v=["Auto | 3 6 → 6 6 | 7:30 | alle 4 bis 7:42", "Auto | 6 6 → 3 6 | 7:31 | alle 5 bis 7:42"]),
 dict(n="Grosi in der Sackgasse", st="mittel", r=(2, 3, 5, 4),
  g="Links wohnt Grosi in einer Sackgasse. Am Ende ist ein Wendeplatz. Daneben gibt es einen Parkplatz.",
  e="Grosi hat Besuch, und das Auto steht auf dem Parkplatz.", h="Im Wendeplatz können Autos umkehren. Lange Fahrzeuge passen nicht hinein. Wer beim Parkplatz ankommt, parkiert und ist weg von der Strasse.",
  f=["Auto | Onkel Ben | Grosi → Rathaus | Hat einen Termin.", "Auto | Mama Rossi | Zuhause Rossi → Parkplatz Altstadt | Geht in die Altstadt einkaufen.", "Velo | Lina | Post → Grosi | Bringt Grosi Blumen.", "Auto | Herr Huber | Garage → Zuhause Huber | Holt das Auto aus der Garage."]),
 dict(n="Die enge Gasse", st="mittel", r=(2, 1, 5, 6),
  g="Oben geht es zur Mühle und zur Kiesgrube. Die Gasse ist so eng, dass zwei Autos nicht kreuzen können. Zum Glück gibt es eine Ausweichstelle.",
  e="Der Kies ist da, und in der Gasse gab es keinen Stau.", h="In der Gasse hat nur ein Fahrzeug Platz. Eines wartet in der Ausweichstelle, das andere fährt vorbei.",
  f=["Neunplätzer | Sara | Kiesgrube → Schulhaus | Bringt Kies für den Spielplatz.", "Auto | Herr Rossi | Zuhause Rossi → Kiesgrube | Holt Sand für den Garten.", "Velo | Lina | Bauernhof → Kirche | Bringt Eier.", "Auto | Mama Huber | Zuhause Huber → Bauernhof | Kauft Äpfel."]),
 dict(n="Der Bus kommt", st="mittel", r=(2, 1, 6, 6),
  g="Heute fahren die ersten Busse durch die Altstadt. Der Bus 3 hat auf der Hauptstrasse eine eigene Busspur.",
  e="Die Busse waren pünktlich, und alle Fahrgäste sind eingestiegen.", h="Der Bus hält bei jeder Haltestelle eine Runde. Auf der Busspur dürfen nur Busse und Blaulicht fahren.",
  f=["Bus 3 | Frau Keller | | Fährt die Linie 3.", "Bus 8 | Nico | | Fährt die Linie 8 von Bergli zur Altstadt.", "Auto | Mama Huber | Zuhause Huber → Fabrik | Arbeitet in der Fabrik.", "Velo | Tim | Mühle → Schulhaus | Ist spät dran."],
  v=["Auto | 2 6 → 7 6 | 7:31 | alle 4 bis 7:42"]),
 dict(n="Der Bahnübergang", st="mittel", r=(2, 0, 9, 7), zug=True,
  g="Rechts fährt die Eisenbahn durch die Stadt. Beim Bahnübergang gehen die Schranken zu, wenn ein Zug kommt.",
  e="Der Zug ist vorbeigefahren, und alle haben gewartet. Der Bahnhof ist erreicht.", h="Wenn die Schranken zu sind, wartet ihr vor dem Gleis. Der Fahrplan zeigt, wann der Zug kommt.",
  f=["Auto | Herr Rossi | Zuhause Rossi → Velogeschäft | Holt sein Velo aus der Reparatur.", "Velo | Lina | Feuerwehr → Bahnhof | Will den Zug erwischen.", "Lastwagen | Sara | Fabrik → Spital | Bringt neue Betten.", "Auto | Mama Huber | Velogeschäft → Schulhaus | Holt Tim ab."],
  v=["Auto | 10 6 → 2 6 | 7:32 | alle 5 bis 7:44"]),
 dict(n="Über den Fluss", st="mittel", r=(1, 0, 10, 10), zug=True,
  g="Im Süden fliesst der Fluss. Zwei schmale Brücken führen hinüber, und die Eisenbahn hat eine eigene Brücke.",
  e="Alle sind über den Fluss gekommen, ohne dass jemand auf der Brücke stecken blieb.", h="Auf den Brücken hat nur ein Fahrzeug Platz. Schaut, wer zuerst fährt.",
  f=["Auto | Papa Keller | Zuhause Keller → Bahnhof | Fährt zur Arbeit.", "Lastwagen | Sara | Gärtnerei → Bahnhof | Bringt Blumen für den Bahnhof.", "Auto | Mama Huber | Zuhause Huber → Turnhalle | Bringt die Bälle.", "Velo | Lina | Freibad → Schulhaus | Kommt vom Schwimmen."]),
 dict(n="Durch den Tunnel", st="schwer", r=(0, 0, 11, 10), zug=True,
  g="Ganz links führt ein Kiesweg durch den Berg zur Bergbeiz. Im Tunnel ist es dunkel, und nur ein Fahrzeug hat Platz.",
  e="Niemand hat sich im Tunnel getroffen. Die Bergbeiz hat ihr Mehl.", h="Im Tunnel sieht man nicht, wer entgegenkommt. Sprecht euch ab, wer zuerst durchfährt. Im Mehrspiel sieht man nicht in den Berg hinein.",
  f=["Neunplätzer | Herr Moser | Mühle → Bergbeiz | Bringt Mehl.", "Auto | Wirtin Anna | Bergbeiz → Bäckerei | Holt Brot.", "Auto | Bauer Moser | Bauer Moser → Tankstelle | Muss tanken.", "Velo | Tim | Sägerei → Schulhaus | Wohnt bei der Sägerei."]),
 dict(n="Der Veloweg", st="schwer", r=(0, 0, 11, 11), zug=True,
  g="Im Süden ist das neue Quartier mit dem Einkaufszentrum. Neben der Strasse gibt es einen Veloweg.",
  e="Die Velos waren auf dem Veloweg sicher, und das Einkaufszentrum hat geöffnet.", h="Auf dem grünen Veloweg fahren nur Velos. Autos überholen die Velos dort, ohne zu warten. Beim Einkaufszentrum ist ein Parkplatz.",
  f=["Velo | Lina | Kindergarten → Einkaufszentrum | Hat Ferienjob.", "Velo | Tim | Pizzeria → Bahnhof | Fährt zum Zug.", "Auto | Mama Keller | Zuhause Keller → Einkaufszentrum | Kauft ein und parkiert.", "Lastwagen | Sara | Einkaufszentrum → Gärtnerei | Bringt Pflanzen.", "Bus 5 | Nico | | Fährt die Linie 5."],
  v=["Auto | 0 10 → 10 10 | 7:31 | alle 5 bis 7:44"]),
 dict(n="Blaulicht auf der Hauptstrasse", st="schwer", r=(0, 0, 12, 11), zug=True,
  g="Auf der Hauptstrasse ist ein Unfall passiert. Die Ambulanz muss schnell hin und dann ins Spital.",
  e="Die Ambulanz hat geholfen. Allen geht es gut.", h="Die Ambulanz bleibt eine Runde neben dem Unfall stehen. Dann ist die Spur wieder frei. Macht Platz, wenn das Blaulicht kommt.",
  f=["Ambulanz | Rettungsdienst | Feuerwehr → Spital | Hilft beim Unfall.", "Auto | Noah | Café → Rathaus | Hat eine Sitzung.", "Bus 3 | Frau Keller | | Fährt die Linie 3.", "Auto | Mama Huber | Zuhause Huber → Polizeiposten | Meldet den Unfall.", "Velo | Lina | Turnhalle → Kino | Will den Film sehen."],
  s=["6 6 7:30 - seite=N unfall räumt=ambulanz"], v=["Auto | 11 6 → 0 6 | 7:32 | alle 5 bis 7:44"]),
 dict(n="Pizza für alle", st="schwer", r=(0, 0, 13, 11), zug=True,
  g="Luca bringt mit dem Pizzakurier Pizzas zu Grosi und in den Zoo. Die Pizzas sollen noch warm sein.",
  e="Die Pizzas waren noch heiss, und Grosi hat gestrahlt.", h="Der Pizzakurier hält bei jeder Lieferung eine Runde. Er ist schmal und kann überholt werden.",
  f=["Pizzakurier | Luca | Pizzeria → Grosi → Zoo | Zwei Pizzas, noch heiss.", "Auto | Zoowärterin Mia | Zoo → Werkhof | Holt Futter.", "Lastwagen | Sara | Werkhof → Fabrik | Bringt Steine.", "Auto | Onkel Ben | Grosi → Bibliothek | Bringt Bücher zurück.", "Velo | Tim | Kino → Turnhalle | Hat Training."],
  v=["Auto | 0 4 → 12 4 | 7:31 | alle 5 bis 7:44"]),
 dict(n="Baustelle in der Altstadt", st="schwer", r=(0, 0, 13, 12), zug=True,
  g="Heute wird die Kreuzung in der Altstadt neu gemacht. Bald kommt eine Baustelle. Dann muss man einen Umweg fahren.",
  e="Alle haben den Umweg gefunden. Die Kreuzung ist bald wieder schön.", h="Die Baustelle wird vorher angezeigt. Plant den Weg so, dass ihr nicht vor der Baustelle stecken bleibt.",
  f=["Auto | Herr Rossi | Zuhause Rossi → Parkplatz Süd | Parkiert und nimmt den Zug.", "Lastwagen | Sara | Bahnhof → Gärtnerei | Bringt Kies vom Zug.", "Auto | Mama Huber | Zuhause Huber → Museum | Führt eine Klasse.", "Velo | Lina | Post → Bergbeiz | Macht einen Ausflug.", "Bus 8 | Nico | | Fährt die Linie 8."],
  s=["4 4 7:36 7:48"]),
 dict(n="Die Ostbrücken", st="sehr schwer", r=(0, 0, 15, 12), zug=True,
  g="Im Osten fliesst der Fluss noch einmal durch die Stadt. Die Brücken dort sind schmal. Hinter dem Fluss sind der Campingplatz und die Rettungswache.",
  e="Alle sind über die Ostbrücken gekommen. Die Ferien auf dem Campingplatz können beginnen.", h="Auf den Brücken hat nur ein Fahrzeug Platz. Auf der Hauptstrasse kommt auch grauer Verkehr über die Brücke.",
  f=["Auto | Familie Meier | Zuhause Meier → Campingplatz | Fährt in die Ferien.", "Lastwagen | Sara | Campingplatz → Werkhof | Bringt den Abfall.", "Ambulanz | Rettungsdienst | Rettungswache → Spital | Bringt eine Patientin.", "Bus 3 | Frau Keller | | Fährt die Linie 3 bis zur Ostbrücke.", "Velo | Tim | Zoo → Rettungswache | Besucht Papa."],
  v=["Auto | 14 6 → 0 6 | 7:33 | alle 6 bis 7:46"]),
 dict(n="Feuer im Werkhof", st="sehr schwer", r=(0, 0, 16, 12), zug=True,
  g="Jetzt seht ihr die ganze Stadt. Beim Werkhof brennt es! Die Feuerwehr muss schnell hin. Die Strasse dort ist gesperrt, bis die Feuerwehr gelöscht hat.",
  e="Das Feuer ist gelöscht. Die ganze Stadt hat geholfen.", h="Die Feuerwehr ist lang. Macht ihr Platz. Die Sperrung geht weg, wenn die Feuerwehr eine Runde daneben stand.",
  f=["Feuerwehr | Feuerwehr Seebach | Feuerwehr → Stadion | Löscht beim Werkhof und fährt dann weiter.", "Auto | Herr Rossi | Seebad → Kino | Will den Film sehen.", "Auto | Mama Huber | Altersheim → Spital | Bringt Grosi zur Kontrolle.", "Lastwagen | Sara | Fabrik → Stadion | Bringt Sand für den Rasen.", "Velo | Lina | Bibliothek → Café | Trifft eine Freundin."],
  s=["12 6 7:30 - seite=S brand räumt=feuerwehr"], v=["Auto | 15 6 → 0 6 | 7:32 | alle 6 bis 7:44"]),
 dict(n="Polizei am Ring", st="sehr schwer", r=(0, 0, 16, 12), zug=True,
  g="Am Morgen kracht es auf der Dorfstrasse beim Zoo. Die Polizei muss hin und den Unfall aufnehmen. Gleichzeitig wollen alle zur Arbeit.",
  e="Die Polizei hat alles aufgeschrieben. Der Verkehr läuft wieder.", h="Die Polizei bleibt eine Runde beim Unfall. Bis dann ist eine Spur gesperrt. Wer schlau ist, fährt über die Hauptstrasse.",
  f=["Polizei | Polizistin Vera | Polizeiposten → Bahnhof | Nimmt den Unfall auf.", "Auto | Papa Keller | Zuhause Keller → Zoo | Arbeitet im Zoo.", "Lastwagen | Sara | Velogeschäft → Rathaus | Bringt die neuen Bänke.", "Auto | Familie Meier | Seebad → Schulhaus | Bringt die Kinder.", "Bus 3 | Frau Keller | | Fährt die Linie 3.", "Velo | Tim | Campingplatz → Kirche | Hilft beim Basar."],
  s=["12 4 7:30 - seite=N unfall räumt=polizei"], v=["Auto | 0 4 → 15 4 | 7:32 | alle 5 bis 7:44", "Auto | 15 6 → 0 6 | 7:33 | alle 6 bis 7:44"]),
 dict(n="Morgenverkehr", st="sehr schwer", r=(0, 0, 16, 12), zug=True,
  g="Es ist halb acht, und alle wollen gleichzeitig los: zur Schule, zur Arbeit, zum Bahnhof. Drei Buslinien fahren.",
  e="Was für ein Morgen! Alle sind pünktlich angekommen.", h="Plant zuerst gemeinsam: Wer fährt wo? Wo gibt es Engstellen? Lasst die Busse und die langen Fahrzeuge zuerst.",
  f=["Bus 3 | Frau Keller | | Fährt die Linie 3.", "Bus 5 | Nico | | Fährt die Linie 5.", "Bus 8 | Herr Bauer | | Fährt die Linie 8.", "Auto | Mama Huber | Zuhause Huber → Fabrik | Arbeitet in der Fabrik.", "Auto | Papa Keller | Zuhause Keller → Bahnhof | Fährt mit dem Zug weiter.", "Velo | Lina | Zuhause Meier → Museum | Hat einen Schulausflug.", "Lastwagen | Sara | Fabrik → Einkaufszentrum | Bringt Waren."],
  v=["Auto | 0 6 → 15 6 | 7:30 | alle 5 bis 7:44", "Auto | 15 10 → 0 10 | 7:31 | alle 6 bis 7:44"]),
 dict(n="Der grosse Umzug", st="sehr schwer", r=(0, 0, 16, 12), zug=True,
  g="Familie Rossi zieht von der Altstadt ins neue Quartier beim Stadion. Ein Lastwagen und ein Neunplätzer sind unterwegs. In der Gasse und auf den Brücken wird es eng.",
  e="Alle Möbel sind im neuen Haus. Willkommen beim Stadion, Familie Rossi!", h="Lange Lastwagen kommen nicht überall durch. In der Gasse hilft die Ausweichstelle. Der Wendeplatz ist zu klein für Lastwagen.",
  f=["Neunplätzer | Herr Rossi | Zuhause Rossi → Stadion | Die ersten Kisten.", "Lastwagen | Sara | Lädeli → Stadion | Das Sofa und die Betten.", "Auto | Mama Rossi | Grosi → Stadion | Bringt die Katze.", "Velo | Lina | Museum → Zuhause Rossi | Holt den letzten Karton.", "Auto | Onkel Ben | Bergbeiz → Seebad | Hilft beim Tragen."],
  v=["Auto | 15 4 → 0 4 | 7:32 | alle 6 bis 7:44"]),
 dict(n="Stadtfest", st="sehr schwer", r=(0, 0, 16, 12), zug=True,
  g="Heute ist Stadtfest! Die Hauptstrasse beim Rathaus ist für den Markt gesperrt. Trotzdem müssen die Leute zum Fest kommen.",
  e="Das Fest beginnt. Musik, Zuckerwatte und alle sind da!", h="Die Sperrung beim Rathaus dauert lange. Sucht euch einen anderen Weg. Der Pizzakurier bringt Pizza zum Festplatz und zur Feuerwehr.",
  f=["Pizzakurier | Luca | Pizzeria → Rathaus → Feuerwehr | Pizza für die Helfer.", "Auto | Mama Huber | Seebad → Kirche | Spielt in der Musik.", "Auto | Familie Meier | Zuhause Meier → Parkplatz Altstadt | Parkiert für das Fest.", "Bus 8 | Nico | | Fährt die Linie 8.", "Velo | Tim | Stadion → Post | Holt die Lose.", "Lastwagen | Sara | Werkhof → Kino | Bringt die Bühne."],
  s=["4 6 7:30 7:50"]),
 dict(n="Die ganze Stadt", st="sehr schwer", r=(0, 0, 16, 12), zug=True,
  g="Das grosse Finale: Unfall, Baustelle und viel Verkehr – alles zugleich. Zeigt, dass ihr unsere Stadt kennt!",
  e="Geschafft! Ihr seid Meisterinnen und Meister von unserer Stadt.", h="Teilt euch auf: Wer schaut auf den Bahnübergang, wer auf die Brücken? Blaulicht hat immer Vortritt.",
  f=["Ambulanz | Rettungsdienst | Rettungswache → Spital | Hilft beim Unfall.", "Bus 3 | Frau Keller | | Fährt die Linie 3.", "Bus 5 | Nico | | Fährt die Linie 5.", "Pizzakurier | Luca | Pizzeria → Grosi → Kino | Zwei Pizzas.", "Lastwagen | Sara | Bahnhof → Zoo | Bringt Steine für das neue Gehege.", "Auto | Mama Huber | Zuhause Huber → Stadion | Schaut das Spiel.", "Velo | Lina | Bergbeiz → Kino | Will den Film sehen."],
  s=["7 6 7:30 - seite=N unfall räumt=ambulanz", "9 10 7:38 7:50"], v=["Auto | 0 6 → 15 6 | 7:31 | alle 5 bis 7:44", "Auto | 15 4 → 0 4 | 7:32 | alle 6 bis 7:44"]),
]

def level_text(i, L):
    x0, y0, w, h = L["r"]
    inside = lambda x, y: x0 <= x < x0 + w and y0 <= y < y0 + h
    out = [f"name: Unsere Stadt {i + 1}: {L['n']}", f"stufe: {L['st']}", "kapitel: Unsere Stadt", "start: 7:30",
           f"geschichte: {L['g']}", f"ende: {L['e']}", f"hinweis: {L['h']}", f"karte: {w} {h}"]
    for (x, y), t in sorted(TILES.items(), key=lambda a: (a[0][1], a[0][0])):
        if inside(x, y): out.append(f"kachel: {x - x0} {y - y0} {t}")
    for n, x, y, s in ORTE:
        if inside(x, y): out.append(f"ort: {n} {x - x0} {y - y0} {s}")
    halts = [hh for hh in HALTE if inside(hh[2], hh[3])]
    for n, l, x, y in halts: out.append(f"haltestelle: {n} {l} {x - x0} {y - y0}")
    names = {hh[0] for hh in halts}
    for l, lst in LINIEN.items():
        k = [n for n in lst if n in names]
        if len(k) >= 2: out.append(f"linie: {l} | {', '.join(k)}")
    if L.get("zug"):
        ys = [y for y in range(ROWS) if c(9, y) in RAIL and inside(9, y)]
        if ys and inside(9, ys[0]):
            a, b = min(ys) - y0, max(ys) - y0
            out.append(f"zug: S3 | 7:36 | {9 - x0} {a} → {9 - x0} {b} | alle 40")
            out.append(f"zug: S12 | 7:52 | {9 - x0} {b} → {9 - x0} {a} | alle 40")
    for s in L.get("s", []):
        p = s.split(" ", 2); out.append(f"sperrung: {int(p[0]) - x0} {int(p[1]) - y0} {p[2]}")
    for f in L["f"]:
        q = [z.strip() for z in f.split("|")]
        out.append(f"fahrzeug: {q[0]} | {q[1]} | {q[2]} | FRIST | {q[3]}")
    for v in L.get("v", []):
        q = [z.strip() for z in v.split("|")]
        pts = " → ".join(f"{int(a) - x0} {int(b) - y0}" for a, b in (pp.split() for pp in q[1].split("→")))
        out.append("verkehr: " + " | ".join([q[0], pts] + q[2:]))
    return "\n".join(out)

if __name__ == "__main__":
    texts = [level_text(i, L) for i, L in enumerate(LEVELS)]
    for i in range(1, len(LEVELS)):  # Ausschnitte wachsen
        a, b = LEVELS[i - 1]["r"], LEVELS[i]["r"]
        assert b[0] <= a[0] and b[1] <= a[1] and b[0] + b[2] >= a[0] + a[2] and b[1] + b[3] >= a[1] + a[3], (i, a, b)
    json.dump({"texte": texts, "slack": [{"leicht": 4, "mittel": 3, "schwer": 3, "sehr schwer": 2}[L["st"]] for L in LEVELS]},
              open(os.path.join(os.path.dirname(__file__), "stadt-roh.json"), "w"), ensure_ascii=False, indent=1)
    print(len(texts), "Levels geschrieben")
