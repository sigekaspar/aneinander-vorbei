#!/usr/bin/env python3
"""Kampagne «Seebach»: eine Stadt (18 × 13 = 234 Kacheln), 20 Levels.
Jedes Level zeigt einen Ausschnitt; der Ausschnitt wächst von Level zu Level, bis die ganze Stadt zu sehen ist.
Aufruf: python3 tools/stadt.py  → tools/stadt-roh.json  (danach: node tools/stadt.mjs)"""
import json, os

KARTE = [  # x 0 … 17
    "^^^^^^w..#..~...^^",  # 0
    "TTKKKG...#..~..Q^^",  # 1
    "^^^..G.p.#..~..Q.w",  # 2
    "DDDDDDDDD=DDBDDDDD",  # 3
    "sQsQsD..P#ss~..Q..",  # 4
    "sQ.QsD..w#ss~..Q.P",  # 5  (3,5): Wendeplatz am Ende von Grosis Sackgässli
    "HHHHHHHHH=HHBHHHHH",  # 6
    "..QsssGss#ss~.Q.p.",  # 7
    "~~B~~~B~~I~~~^Q^^^",  # 8  (14,8): Tunnel durch den Hügel im Osten
    "..QsssGss#....Q...",  # 9
    "QQQQQQQQQ=QQQQQQQQ",  # 10
    ".p..P..w.#.P...p.w",  # 11
    "...w.....#....ww..",  # 12
]
COLS, ROWS = 18, 13
KIND = {"H": "Hauptstrasse", "D": "Dorfstrasse", "Q": "Quartierstrasse", "G": "Gasse", "K": "Kiesweg", "T": "Kiesweg", "B": "Brücke"}
ROAD = set("HDQGKTB=")
RAIL = set("#I=")
WATER = set("~BI")
EDGE = {(0, 1): "W", (0, 3): "W", (17, 3): "E", (0, 6): "W", (17, 6): "E", (0, 10): "W", (17, 10): "E", (9, 0): "N", (9, 12): "S", (12, 0): "N", (0, 8): "W"}
OPT = {  # Zusätze pro Kachel
    (0, 1): "tunnel", (1, 1): "tunnel", (14, 8): "tunnel", (5, 2): "ausweichstelle=E", (5, 6): "stop=N", (1, 6): "stop=N",
    (3, 6): "busspur=S", (4, 6): "busspur=S", (7, 6): "busspur=S", (8, 6): "busspur=S",
    (2, 10): "veloweg=N", (3, 10): "veloweg=N", (4, 10): "veloweg=N", (5, 10): "veloweg=N", (6, 10): "veloweg=N", (7, 10): "veloweg=N", (8, 10): "veloweg=N",
}
CUT = {((3, 5), "S")}  # nicht verbunden: Grosis Sackgässli endet vor der Hauptstrasse
NOQUER = {(5, 3)}  # Rechtsvortritt-Kreuzung beim Lindenplatz
D = {"N": (0, -1), "E": (1, 0), "S": (0, 1), "W": (-1, 0)}
OPP = {"N": "S", "S": "N", "E": "W", "W": "E"}
c = lambda x, y: KARTE[y][x] if 0 <= x < COLS and 0 <= y < ROWS else " "
assert all(len(r) == COLS for r in KARTE) and len(KARTE) == ROWS

def kind_of(x, y):
    ch = c(x, y)
    if ch == "=":  # Bahnübergang: Art der Nachbarn
        for d in "WE":
            n = c(x + D[d][0], y + D[d][1])
            if n in KIND: return KIND[n]
    return KIND.get(ch)

def arms(x, y, ok):
    a = [d for d in "NESW" if c(x + D[d][0], y + D[d][1]) in ok and ((x, y), d) not in CUT and ((x + D[d][0], y + D[d][1]), OPP[d]) not in CUT]
    if (x, y) in EDGE and EDGE[(x, y)] not in a: a.append(EDGE[(x, y)])
    return "".join(d for d in "NESW" if d in a)

TILES = {}
STADT_T = {}
for y in range(ROWS):
    for x in range(COLS):
        ch = c(x, y)
        if ch == "^": TILES[(x, y)] = "Berg"
        elif ch == "w": TILES[(x, y)] = "Wald"
        elif ch == "p": TILES[(x, y)] = "Park"
        elif ch == "P": TILES[(x, y)] = "Parkplatz"
        elif ch == "s": STADT_T[(x, y)] = "Stadt"  # nur Häuser: ändert das Fahren nicht, darum separat (Fristen-Zwischenstand bleibt gültig)
        elif ch == "~":
            a = arms(x, y, WATER)
            if len(a) == 1: a += OPP[a]
            TILES[(x, y)] = "Wasser " + a
        elif ch in "#I":
            a = arms(x, y, RAIL)
            o = ""
            if (x, y) == (9, 5): o = " bahnhof=Seebach"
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
    ("Bauer Moser", 0, 3, "N"), ("Bäckerei Krümel", 2, 3, "N"), ("Lädeli", 2, 3, "S"), ("Kirche", 4, 3, "N"), ("Coiffeur Locke", 4, 3, "N"),
    ("Pfarrhaus", 6, 3, "N"), ("Zuhause Huber", 6, 3, "S"), ("Schulhaus", 7, 3, "S"), ("Turnhalle", 7, 3, "N"), ("Parkplatz Schule", 8, 3, "S"),
    ("Velogeschäft", 10, 3, "N"), ("Café Seeblick", 11, 3, "N"), ("Bootshaus", 13, 3, "S"), ("Hotel Krone", 14, 3, "N"), ("Zoo", 16, 3, "N"), ("Bauernhof Sonnenhang", 17, 3, "N"),
    ("Mühle", 5, 1, "E"), ("Steinbruch", 3, 1, "S"), ("Kiesgrube", 4, 1, "S"), ("Bergbeiz", 0, 1, "S"),
    ("Gärtnerei", 1, 4, "E"), ("Tankstelle", 1, 5, "W"), ("Grosi", 3, 4, "W"), ("Post", 5, 4, "W"), ("Kiosk", 5, 4, "E"), ("Polizeiposten", 5, 5, "E"),
    ("Garage", 0, 6, "N"), ("Spital", 3, 6, "N"), ("Rathaus", 4, 6, "N"), ("Fabrik", 7, 6, "N"), ("Bahnhof", 8, 6, "N"), ("Kino", 10, 6, "N"),
    ("Feuerwehr", 11, 6, "N"), ("Rettungswache", 13, 6, "S"), ("Werkhof", 16, 6, "N"), ("Parkplatz Ost", 17, 6, "N"),
    ("Freibad", 2, 7, "E"), ("Zuhause Keller", 2, 9, "W"), ("Wasserwerk", 6, 7, "W"), ("Gemüsegarten", 6, 9, "E"),
    ("Minigolf", 14, 7, "E"), ("Altersheim", 14, 9, "W"), ("Campingplatz", 15, 2, "W"), ("Sternwarte", 15, 2, "E"), ("Museum", 15, 4, "W"), ("Bibliothek", 15, 5, "E"),
    ("Pizzeria", 1, 10, "S"), ("Kindergarten", 3, 10, "S"), ("Parkplatz Süd", 4, 10, "S"), ("Einkaufszentrum", 7, 10, "N"), ("Spielplatz", 8, 10, "S"),
    ("Parkplatz Stadion", 11, 10, "S"), ("Hallenbad", 12, 10, "N"), ("Stadion", 13, 10, "S"), ("Zuhause Meier", 16, 10, "N"), ("Tierheim", 17, 10, "S"),
]
HALTE = [  # Name, Linie, x, y
    ("Westtor", "3", 0, 6), ("Spitalplatz", "3", 4, 6), ("Stadthaus", "3", 7, 6), ("Bahnhofplatz", "3", 10, 6), ("Ostend", "3", 16, 6),
    ("Bergli", "8", 0, 3), ("Lindenplatz", "8", 4, 3), ("Schule", "8", 10, 3), ("Seeblick", "8", 11, 3), ("Zoo Eingang", "8", 16, 3),
    ("Westend", "5", 0, 10), ("Hallenbad", "5", 12, 10), ("Tierheim Halt", "5", 16, 10),
]
LINIEN = {"3": ["Westtor", "Spitalplatz", "Stadthaus", "Bahnhofplatz", "Ostend"], "8": ["Bergli", "Lindenplatz", "Schule", "Seeblick", "Zoo Eingang"],
          "5": ["Westend", "Hallenbad", "Tierheim Halt"]}
# Hindernisse im Takt (Stadt-Koordinaten). Ein Level nimmt nur die, die es nennt (d=[…]).
DYN = {
    "zebra": "fussgänger: 7 3 7:32 schritte=5 pause=5",
    "zebra2": "fussgänger: 3 6 7:34 schritte=4 pause=6",
    "fels": "fels: 3 1 7:33 alle=9 von=N",
    "schiff": "schiff: 12 0 → 12 5 7:34 pause=6",
    "schiff2": "schiff: 12 0 → 0 8 7:33 pause=6",
}

# Levels: Ausschnitt (x0, y0, Breite, Höhe). Fahrzeuge: "Art | Person | Weg | Absicht" (Frist rechnet tools/stadt.mjs aus).
# v: grauer Verkehr, s: Sperrungen, d: Hindernisse im Takt, zug=True: Züge auf dem Gleis x=9.
LEVELS = [
 dict(n="Erster Schultag", st="leicht", r=(3, 3, 4, 3),
  g="Willkommen in Seebach! Heute ist der erste Schultag. Mama Huber bringt Tim zur Schule, und Herr Locke, der Coiffeur, will sein Geschäft aufmachen. Er hat den Schlüssel vergessen.",
  e="Tim ist in der Schule, Herr Locke hat den Schlüssel gefunden: in seiner Hosentasche.", h="Auf der Dorfstrasse haben zwei Autos nebeneinander Platz. Zieht euer Fahrzeug nach vorne und drückt «Los!».",
  f=["Auto | Mama Huber | Zuhause Huber → Kirche | Bringt Tim zur Schule. Tim will lieber in die Kirche, dort ist es ruhig.",
     "Velo | Herr Locke | Kiosk → Coiffeur Locke | Will sein Geschäft aufmachen."]),
 dict(n="Der Zebrastreifen", st="leicht", r=(3, 2, 5, 4), d=["zebra"],
  g="Vor dem Schulhaus ist ein Zebrastreifen. Um 7:32 kommt die ganze erste Klasse, Hand in Hand, und in der Mitte winken alle von der Insel.",
  e="Alle Kinder sind drüben. Die Lehrerin hat gezählt: 21, keines fehlt.", h="Über den Zebrastreifen darf niemand fahren, solange dort Kinder gehen. Schaut die Uhr an.",
  f=["Auto | Herr Rossi | Kiosk → Pfarrhaus | Bringt dem Pfarrer die Zeitung.", "Velo | Lina | Turnhalle → Coiffeur Locke | Will eine Frisur wie ein Pferd.", "Auto | Mama Huber | Kirche → Schulhaus | Tim hat den Thek vergessen. Schon wieder."]),
 dict(n="Stopp an der Hauptstrasse", st="leicht", r=(3, 2, 5, 5), v=["Auto | 3 6 → 7 6 | 7:30 | alle 4 bis 7:42", "Auto | 7 6 → 3 6 | 7:31 | alle 5 bis 7:42"],
  g="Unten taucht die Hauptstrasse auf. Dort fahren viele Autos. Wer aus der Altstadt kommt, hat eine Stopp-Tafel.",
  e="Alle haben beim Stopp gut geschaut. Das Spital und das Rathaus sind erreicht.", h="Beim Stopp ganz anhalten. Die Hauptstrasse hat Vortritt. Wartet auf eine Lücke im grauen Verkehr.",
  f=["Auto | Mama Huber | Zuhause Huber → Spital | Arbeitet heute im Spital.", "Lastwagen | Sara | Rathaus → Post | Bringt 300 Pakete. Alle für den Bürgermeister.", "Velo | Tim | Kirche → Fabrik | Will zuschauen, wie Schokolade gemacht wird."]),
 dict(n="Grosi im Sackgässli", st="leicht", r=(2, 2, 6, 5),
  g="Grosi wohnt in einem Sackgässli, ganz hinten vor dem Wendeplatz. Dort kann man wenden, aber nur mit kleinen Fahrzeugen. Heute hat Grosi Geburtstag, und alle kommen.",
  e="Grosi hat Kuchen, Blumen und einen Kuss bekommen. Und das Sackgässli war nie verstopft.", h="Im Wendeplatz können Autos umkehren. Wer zuerst hineinfährt, muss auch wieder heraus.",
  f=["Auto | Onkel Ben | Grosi → Spital | Hat zu viel Kuchen gegessen. Nur ein Witz, er arbeitet dort.", "Velo | Lina | Lädeli → Grosi | Bringt Blumen.", "Auto | Mama Rossi | Post → Grosi | Bringt den Kuchen. Vorsichtig fahren!"]),
 dict(n="Die Gasse zur Mühle", st="leicht", r=(2, 1, 6, 6),
  g="Oben in der Gasse steht die alte Mühle. Die Gasse ist so eng, dass zwei Autos nicht kreuzen können. Zum Glück gibt es eine Ausweichstelle.",
  e="Das Mehl ist in der Bäckerei, die Gasse war nie verstopft. Herr Krümel backt schon.", h="In der Gasse hat nur ein Fahrzeug Platz. Eines wartet in der Ausweichstelle, das andere fährt vorbei.",
  f=["Neunplätzer | Herr Krümel | Mühle → Bäckerei Krümel | Holt Mehl, sonst gibt es keine Gipfeli.", "Auto | Müllerin Vreni | Coiffeur Locke → Mühle | Hat eine neue Frisur und will sie dem Esel zeigen.", "Velo | Tim | Kiesgrube → Schulhaus | Hat einen Stein für die Steinsammlung."]),
 dict(n="Steinschlag", st="mittel", r=(1, 0, 7, 7), d=["fels", "zebra"],
  g="Am Kiesweg unter dem Berg rollen manchmal Steine herunter. Heute um 7:33, und dann alle 9 Minuten. Die Leute vom Steinbruch sagen: «Das ist ganz normal.»",
  e="Niemand hat einen Stein abbekommen. Der Steinbruch hat seine Steine, die Kiesgrube ihren Kies.", h="Das Warnzeichen zeigt, wann der Felsbrocken kommt. Fahrt vorher durch oder wartet, bis er vorbei ist.",
  f=["Neunplätzer | Herr Stein | Steinbruch → Post | Heisst wirklich Stein. Bringt Steine zur Post.", "Auto | Frau Kies | Kirche → Kiesgrube | Heisst wirklich Kies. Holt Kies.", "Velo | Lina | Kiesgrube → Schulhaus | Hat den Bus verpasst.", "Auto | Mama Huber | Zuhause Huber → Steinbruch | Bringt Herrn Stein das Znüni."]),
 dict(n="Der dunkle Tunnel", st="mittel", r=(0, 0, 8, 7), d=["fels"],
  g="Ganz links geht der Kiesweg durch den Berg zur Bergbeiz. Im Tunnel ist es dunkel, und nur ein Fahrzeug hat Platz. Die Wirtin sagt, im Tunnel wohnt ein Gespenst. Das glaubt aber niemand.",
  e="Niemand hat sich im Tunnel getroffen. Und das Gespenst? War eine Fledermaus.", h="Im Tunnel sieht man nicht, wer entgegenkommt. Macht ab, wer zuerst durchfährt.",
  f=["Neunplätzer | Herr Krümel | Bäckerei Krümel → Bergbeiz | Bringt 40 Brote.", "Auto | Wirtin Anna | Bergbeiz → Tankstelle | Hat fast kein Benzin mehr.", "Auto | Bauer Moser | Bauer Moser → Garage | Der Traktor ist kaputt, darum das Auto.", "Velo | Tim | Gärtnerei → Kiesgrube | Sucht Fossilien."]),
 dict(n="Der Bus kommt", st="mittel", r=(0, 0, 9, 7), v=["Auto | 0 6 → 8 6 | 7:31 | alle 5 bis 7:44"],
  g="Ab heute fahren in Seebach Busse! Der Bus 3 hat auf der Hauptstrasse eine eigene Busspur. Der Bus 8 fährt auf der Dorfstrasse. Beide Chauffeure sind sehr stolz.",
  e="Die Busse waren pünktlich, und alle Fahrgäste haben applaudiert.", h="Der Bus hält bei jeder Haltestelle eine Runde. Auf der Busspur dürfen nur Busse und Blaulicht fahren.",
  f=["Bus 3 | Frau Keller | | Fährt die Linie 3.", "Bus 8 | Nico | | Fährt die Linie 8 durchs Dorf.", "Auto | Mama Huber | Zuhause Huber → Fabrik | Arbeitet in der Schokoladenfabrik.", "Velo | Tim | Kirche → Tankstelle | Muss die Velopneus aufpumpen."]),
 dict(n="Schranken zu!", st="mittel", r=(0, 0, 11, 7), zug=True,
  g="Rechts fährt die Eisenbahn durch Seebach. Beim Bahnübergang gehen die Schranken zu, wenn ein Zug kommt. Herr Rossi will unbedingt den Zug erwischen. Er hat das Billett aber zu Hause vergessen.",
  e="Der Zug ist vorbei, alle haben gewartet. Herr Rossi hat ein neues Billett gekauft.", h="Wenn die Schranken zu sind, wartet ihr vor dem Gleis. Der Fahrplan zeigt, wann der Zug kommt.",
  f=["Auto | Herr Rossi | Kirche → Bahnhof | Will den Zug erwischen.", "Velo | Lina | Velogeschäft → Schulhaus | Hat ein neues Velo. Mit Klingel!", "Lastwagen | Sara | Fabrik → Velogeschäft | Bringt Schokolade für die Velofahrer. Viel Schokolade.", "Auto | Mama Huber | Velogeschäft → Spital | Hat beim Velohändler zu lange geplaudert."]),
 dict(n="Die Klappbrücke", st="mittel", r=(0, 0, 14, 7), zug=True, d=["schiff"],
  g="Über den Fluss führt eine Klappbrücke. Um 7:34 kommt das Ausflugsschiff «Möwe». Auf dem Schiff spielt eine Blaskapelle, und alle müssen warten, bis es durch ist.",
  e="Alle sind drüben. Die Blaskapelle spielt immer noch. Sie kann nur ein Lied.", h="Wenn das Schiff kommt, klappt die Brücke hoch. Wer muss vorher rüber? Wer wartet?",
  f=["Auto | Kapitän Kuno | Bootshaus → Kirche | Hat das Schiff verpasst. Er ist der Kapitän.", "Bus 8 | Nico | | Fährt die Linie 8 bis zum Seeblick.", "Velo | Tim | Turnhalle → Bootshaus | Will der Blaskapelle zuwinken.", "Neunplätzer | Herr Krümel | Bäckerei Krümel → Café Seeblick | Bringt Kuchen fürs Café."]),
 dict(n="Ferien am Ostufer", st="mittel", r=(0, 0, 18, 7), zug=True, d=["schiff"], v=["Auto | 17 6 → 0 6 | 7:32 | alle 6 bis 7:44"],
  g="Hinter dem Fluss liegen der Zoo, der Campingplatz und der Bauernhof Sonnenhang. Familie Meier fährt in die Ferien, mit Wohnwagen-Gefühl, aber ohne Wohnwagen.",
  e="Die Ferien beginnen! Der Zoo hat seine Bananen, der Campingplatz seine Gäste.", h="Der Campingplatz liegt in einer Sackgasse. Gewendet wird im Wendeplatz am Ende, aber lange Fahrzeuge passen dort nicht hinein.",
  f=["Auto | Familie Meier | Zuhause Huber → Campingplatz | Fährt in die Ferien. Zwei Kilometer weit.", "Lastwagen | Sara | Bahnhof → Zoo | Bringt 500 Bananen für die Affen.", "Velo | Lina | Zoo → Kirche | Hat beim Zoo einem Lama Hallo gesagt.", "Auto | Bauer Sepp | Bauernhof Sonnenhang → Post | Schickt ein Paket mit Eiern. Vorsichtig!", "Bus 3 | Frau Keller | | Fährt die Linie 3 bis Ostend."]),
 dict(n="Der lange Fluss", st="schwer", r=(0, 0, 18, 9), zug=True, d=["schiff2", "zebra"],
  g="Im Süden fliesst der Fluss quer durch die Stadt. Heute fährt das grosse Schiff den ganzen Fluss entlang. Unter allen Brücken durch! Wer vorher noch rüber muss, muss schnell sein.",
  e="Das Schiff ist durch, alle sind angekommen. Der Kapitän hat jedem gewinkt.", h="Das Schiff fährt unter mehreren Brücken durch. Jede klappt hoch, wenn es kommt. Schaut, wann welche Brücke offen ist.",
  f=["Auto | Papa Keller | Hotel Krone → Freibad | Ist Bademeister und hat verschlafen.", "Lastwagen | Sara | Fabrik → Zoo | Bringt Futter für die Pinguine.", "Bus 8 | Nico | | Fährt die Linie 8.", "Velo | Lina | Wasserwerk → Café Seeblick | Trifft ihre Freundin.", "Auto | Mama Huber | Café Seeblick → Wasserwerk | Prüft, ob das Wasser nass ist."]),
 dict(n="Pizza Express", st="schwer", r=(0, 0, 18, 11), zug=True, v=["Auto | 0 10 → 17 10 | 7:31 | alle 5 bis 7:44"],
  g="Luca bringt Pizzas: eine in den Kindergarten und eine ins Hallenbad. Die Kinder wollen Pizza mit Smileys aus Oliven, der Bademeister ohne alles. Die Pizzas sollen noch warm sein, und im Süden gibt es einen neuen Veloweg. Im Osten führt die Quartierstrasse durch den Hügel: Im Tunnel kann man nicht kreuzen.",
  e="Die Pizzas waren noch heiss. Der Bademeister hat seine am Beckenrand gegessen.", h="Der Pizzakurier hält bei jeder Lieferung eine Runde. Auf dem grünen Veloweg fahren nur Velos.",
  f=["Pizzakurier | Luca | Pizzeria → Kindergarten → Hallenbad | Eine Pizza für den Kindergarten, eine für den Bademeister.", "Auto | Mama Keller | Zuhause Keller → Einkaufszentrum | Kauft Zahnpasta. Nur Zahnpasta.", "Velo | Tim | Kindergarten → Spielplatz | Hat seinen kleinen Bruder abgegeben.", "Lastwagen | Sara | Einkaufszentrum → Pizzeria | Bringt 100 Kilo Mehl. Luca braucht viel.", "Kleinbus | Herr Meier | Altersheim → Einkaufszentrum | Fährt die Grosis zum Einkaufen."], res=4),
 dict(n="Blaulicht", st="schwer", r=(0, 0, 18, 11), zug=True, s=["6 6 7:30 - seite=N unfall räumt=ambulanz"], v=["Auto | 17 6 → 0 6 | 7:32 | alle 5 bis 7:44"],
  g="Auf der Hauptstrasse beim Wasserwerk ist ein Velo umgefallen. Der Velofahrer hat ein aufgeschlagenes Knie. Die Ambulanz kommt mit Blaulicht und Pflaster.",
  e="Das Knie hat ein Pflaster mit Dinosauriern. Allen geht es gut.", h="Die Ambulanz bleibt eine Runde neben dem Unfall stehen. Dann ist die Spur wieder frei. Macht Platz, wenn das Blaulicht kommt.",
  f=["Ambulanz | Rettungsdienst | Rettungswache → Spital | Hilft beim Unfall.", "Bus 3 | Frau Keller | | Fährt die Linie 3.", "Auto | Herr Rossi | Kino → Rathaus | Hat eine Sitzung. Über Velowege.", "Auto | Mama Huber | Freibad → Polizeiposten | Meldet, dass ihr Badetuch gestohlen wurde. Es liegt im Auto.", "Velo | Lina | Turnhalle → Kino | Will den Film sehen."]),
 dict(n="Die Baustelle kommt", st="schwer", r=(0, 0, 18, 12), zug=True, s=["5 3 7:36 7:50"], d=["zebra"],
  g="Heute wird die Kreuzung beim Lindenplatz neu gemacht. Um 7:36 kommt der Bagger, und dann ist die Kreuzung zu. Wer bis dann nicht durch ist, muss einen Umweg fahren.",
  e="Alle haben den Umweg gefunden. Der Bagger hat zum Abschied gehupt.", h="Die Baustelle beginnt erst um 7:36. Plant den Weg so, dass ihr nicht vor der Baustelle stecken bleibt.",
  f=["Auto | Herr Rossi | Post → Bootshaus | Will Kanu fahren.", "Lastwagen | Sara | Bahnhof → Gärtnerei | Bringt Blumenerde.", "Auto | Mama Huber | Kiosk → Museum | Führt eine Klasse durch die Dinosaurier.", "Velo | Lina | Polizeiposten → Bergbeiz | Macht einen Ausflug.", "Töff | Nico | Garage → Velogeschäft | Holt eine neue Hupe."]),
 dict(n="Es brennt im Werkhof", st="sehr schwer", r=(0, 0, 18, 13), zug=True, s=["16 6 7:30 - seite=S brand räumt=feuerwehr"], v=["Auto | 0 6 → 17 6 | 7:32 | alle 6 bis 7:44"],
  g="Jetzt seht ihr ganz Seebach. Beim Werkhof brennt ein Haufen Laub. Die Feuerwehr muss schnell hin. Bis sie gelöscht hat, ist die Strasse dort zu.",
  e="Das Feuer ist gelöscht. Die Feuerwehrleute riechen nach Rauch und sind sehr zufrieden.", h="Die Feuerwehr ist lang. Macht ihr Platz. Die Sperrung geht weg, wenn die Feuerwehr eine Runde daneben stand.",
  f=["Feuerwehr | Feuerwehr Seebach | Feuerwehr → Tierheim | Löscht beim Werkhof und fährt dann weiter.", "Auto | Herr Rossi | Bibliothek → Kino | Hat das Buch zum Film gelesen.", "Kleinbus | Herr Meier | Altersheim → Spital | Fährt sieben Grosis zur Kontrolle.", "Lastwagen | Sara | Fabrik → Stadion | Bringt neuen Rasen.", "Velo | Lina | Tierheim → Café Seeblick | Hat einen Hund adoptiert. Er sitzt im Körbli."]),
 dict(n="Polizei auf der Dorfstrasse", st="sehr schwer", r=(0, 0, 18, 13), zug=True, s=["14 3 7:34 - seite=N unfall räumt=polizei"], d=["schiff"], v=["Auto | 0 6 → 17 6 | 7:32 | alle 5 bis 7:44"],
  g="Um 7:34 rutscht beim Hotel Krone eine Kiste Äpfel von einem Velo. Hunderte Äpfel rollen über die Strasse! Die Polizei muss hin. Und das Schiff kommt auch noch.",
  e="Die Äpfel sind aufgelesen. Der Polizist hat einen gegessen.", h="Die Äpfel liegen ab 7:34 auf der oberen Spur, bis die Polizei kommt. Das Schiff kommt auch um 7:34.",
  f=["Polizei | Polizistin Vera | Polizeiposten → Bauernhof Sonnenhang | Liest die Äpfel auf.", "Auto | Papa Keller | Zuhause Keller → Zoo | Arbeitet im Zoo. Bei den Lamas.", "Neunplätzer | Herr Krümel | Bäckerei Krümel → Hotel Krone | Bringt Zopf fürs Frühstück.", "Bus 8 | Nico | | Fährt die Linie 8.", "Velo | Tim | Campingplatz → Schulhaus | Hat im Zelt geschlafen.", "Auto | Familie Meier | Museum → Freibad | Braucht nach dem Museum eine Abkühlung."]),
 dict(n="Der grosse Umzug", st="sehr schwer", r=(0, 0, 18, 13), zug=True, d=["fels", "zebra2"], v=["Auto | 17 3 → 0 3 | 7:32 | alle 6 bis 7:44"],
  g="Familie Rossi zieht von Grosis Sackgässli ins neue Haus beim Tierheim. Ein Lastwagen, ein Neunplätzer und ein Velo mit Anhänger sind unterwegs. Die Katze will nicht mit.",
  e="Alle Möbel sind im neuen Haus. Die Katze auch. Sie schläft schon im Karton.", h="Lange Lastwagen kommen nicht überall durch. In der Gasse hilft die Ausweichstelle. Der Wendeplatz ist zu klein für Lastwagen.",
  f=["Neunplätzer | Herr Rossi | Grosi → Zuhause Meier | Die ersten Kisten.", "Lastwagen | Sara | Lädeli → Tierheim | Das Sofa und die Betten.", "Auto | Mama Rossi | Steinbruch → Tierheim | Hat die Katze im Steinbruch gefunden.", "Velo | Lina | Post → Grosi | Holt den letzten Karton.", "Auto | Onkel Ben | Bergbeiz → Kino | Hilft beim Tragen. Aber erst nach dem Film.", "Töff | Luca | Garage → Mühle | Bringt Mehl für die Umzugs-Pizza."]),
 dict(n="Stadtfest", st="sehr schwer", r=(0, 0, 18, 13), zug=True, s=["7 6 7:30 7:50"], d=["schiff2", "zebra"], v=["Auto | 17 10 → 0 10 | 7:31 | alle 6 bis 7:44"],
  g="Heute ist Stadtfest! Vor der Fabrik ist die Hauptstrasse für das grosse Schokoladen-Zelt gesperrt. Das Schiff fährt mit der Blaskapelle den Fluss hinunter. Und alle wollen zum Fest.",
  e="Das Fest beginnt. Musik, Zuckerwatte und gratis Schokolade für alle!", h="Die Sperrung vor der Fabrik dauert lange. Sucht euch einen anderen Weg. Das Schiff öffnet eine Brücke nach der anderen.",
  f=["Pizzakurier | Luca | Pizzeria → Rathaus → Polizeiposten | Pizza für die Helfer und die Polizei.", "Auto | Mama Huber | Hotel Krone → Kirche | Spielt in der Musik die Pauke.", "Kleinbus | Herr Meier | Altersheim → Parkplatz Schule | Bringt die Grosis zum Fest.", "Bus 8 | Frau Keller | | Fährt die Linie 8.", "Velo | Tim | Turnhalle → Post | Holt die Lose für die Tombola.", "Lastwagen | Sara | Werkhof → Bahnhof | Bringt die Bühne."], res=7),
 dict(n="Der verrückteste Morgen", st="sehr schwer", r=(0, 0, 18, 13), zug=True, s=["7 6 7:30 - seite=N unfall räumt=ambulanz", "15 10 7:38 7:50 seite=N"], d=["fels", "zebra", "schiff2"],
  v=["Auto | 0 6 → 17 6 | 7:31 | alle 5 bis 7:44", "Auto | 17 3 → 0 3 | 7:32 | alle 6 bis 7:44"],
  g="Das grosse Finale: Steinschlag am Berg, Kinder auf dem Zebrastreifen, ein Schiff auf dem Fluss, ein Unfall und eine Baustelle. Alles an einem Morgen. Zeigt, dass ihr Seebach kennt!",
  e="Geschafft! Ihr seid die Verkehrsprofis von Seebach. Der Bürgermeister will euch eine Medaille geben.", h="Teilt euch auf: Wer schaut auf den Bahnübergang, wer auf die Brücken, wer auf den Berg? Blaulicht hat immer Vortritt.",
  f=["Ambulanz | Rettungsdienst | Rettungswache → Spital | Hilft beim Unfall.", "Bus 3 | Frau Keller | | Fährt die Linie 3.", "Bus 8 | Nico | | Fährt die Linie 8.", "Pizzakurier | Luca | Pizzeria → Freibad | Pizza für den Bademeister, der das Schiff zählt.", "Lastwagen | Sara | Bahnhof → Zoo | Bringt Steine für das neue Gehege.", "Auto | Mama Huber | Zuhause Huber → Stadion | Schaut das Spiel.", "Velo | Lina | Turnhalle → Kiosk | Fährt freihändig. Fast."]),
]

def stadt_lines(L):
    x0, y0, w, h = L["r"]
    return [f"kachel: {x - x0} {y - y0} Stadt" for (x, y) in sorted(STADT_T, key=lambda a: (a[1], a[0])) if x0 <= x < x0 + w and y0 <= y < y0 + h]

def level_text(i, L):
    x0, y0, w, h = L["r"]
    inside = lambda x, y: x0 <= x < x0 + w and y0 <= y < y0 + h
    out = [f"name: Seebach {i + 1}: {L['n']}", f"stufe: {L['st']}", "kapitel: Seebach", "start: 7:30",
           f"geschichte: {L['g']}", f"ende: {L['e']}", f"karte: {w} {h}"]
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
        p = s.split(" ", 2); assert inside(int(p[0]), int(p[1])), (i, s); out.append(f"sperrung: {int(p[0]) - x0} {int(p[1]) - y0} {p[2]}")
    for k in L.get("d", []):
        art, rest = DYN[k].split(": ", 1); q = rest.split(" "); n = 0
        for z in range(len(q)):
            if q[z].isdigit(): q[z] = str(int(q[z]) - (x0 if n % 2 == 0 else y0)); n += 1
        nums = [int(z) for z in q if z.lstrip("-").isdigit()]
        for a, b in zip(nums[0::2], nums[1::2]): assert inside(a + x0, b + y0), (i, k)
        out.append(f"{art}: {' '.join(q)}")
    for f in L["f"]:
        q = [z.strip() for z in f.split("|")]
        out.append(f"fahrzeug: {q[0]} | {q[1]} | {q[2]} | FRIST | {q[3]}")
    for v in L.get("v", []):
        q = [z.strip() for z in v.split("|")]
        pts = " → ".join(f"{int(a) - x0} {int(b) - y0}" for a, b in (pp.split() for pp in q[1].split("→")))
        out.append("verkehr: " + " | ".join([q[0], pts] + q[2:]))
    return "\n".join(out)

AUFTRAG_KOPF = """name: Aufträge in Seebach
start: 7:30
geschichte: Du arbeitest allein in Seebach. Mit dem Töff bringst du Pizzas, mit dem Taxi Fahrgäste und mit dem Lastwagen Pakete. Neue Aufträge kommen laufend dazu, manche sind ziemlich seltsam. Der graue Verkehr fährt von selbst.
hinweis: Wähle für jedes Fahrzeug ein Tempo und drücke «Los». Kommt ein Fahrzeug am Abholort an, lädt es ein und fährt zum Ziel weiter. Ist es frei, wählst du bei «Aufträge» den nächsten Auftrag."""
AUFTRAG_REST = """verkehr: Velo | Kiosk → Bahnhof | 7:32
verkehr: Auto | Bäckerei Krümel → Kino | 7:35 | alle 20 bis 8:20
verkehr: Auto | Spital → Zoo | 7:40 | alle 20 bis 8:20
verkehr: Töff | Fabrik → Zoo | 7:45
verkehr: Auto | Kirche → Werkhof | 7:50 | alle 20 bis 8:20
verkehr: Bus | Garage → Rettungswache | 7:38 | alle 25 bis 8:20
sperrung: 4 10 7:37 7:44 seite=S unfall
fussgänger: 7 3 7:33 schritte=5 pause=7
schiff: 12 0 → 0 8 7:41 pause=8
fahrzeug: Pizzakurier | Pizza Napoli | Pizzeria → Freibad | | Zwei Pizzas für den Bademeister.
fahrzeug: Auto | Taxi Blitz | Bahnhof → Hotel Krone | | Ein Gast mit drei Koffern und einem Papagei.
fahrzeug: Lastwagen | Paketdienst | Post → Zoo | | Ein Paket mit 100 Bananen für die Affen."""

def auftrag_text():
    out = [AUFTRAG_KOPF, f"karte: {COLS} {ROWS}"]
    for (x, y), t in sorted({**TILES, **STADT_T}.items(), key=lambda a: (a[0][1], a[0][0])): out.append(f"kachel: {x} {y} {t}")
    for n, x, y, sd in ORTE: out.append(f"ort: {n} {x} {y} {sd}")
    for n, l, x, y in HALTE: out.append(f"haltestelle: {n} {l} {x} {y}")
    for l, lst in LINIEN.items(): out.append(f"linie: {l} | {', '.join(lst)}")
    out.append("zug: S3 | 7:36 | 9 0 → 9 12 | alle 40"); out.append("zug: S12 | 7:56 | 9 12 → 9 0 | alle 40")
    out.append(AUFTRAG_REST)
    return "\n".join(out)

if __name__ == "__main__":
    open(os.path.join(os.path.dirname(__file__), "auftrag-roh.txt"), "w").write(auftrag_text())
    texts = [level_text(i, L) for i, L in enumerate(LEVELS)]
    for i in range(1, len(LEVELS)):  # Ausschnitte wachsen
        a, b = LEVELS[i - 1]["r"], LEVELS[i]["r"]
        assert b[0] <= a[0] and b[1] <= a[1] and b[0] + b[2] >= a[0] + a[2] and b[1] + b[3] >= a[1] + a[3], (i, a, b)
    json.dump({"texte": texts, "stadt": [stadt_lines(L) for L in LEVELS], "slack": [L.get("res", {"leicht": 4, "mittel": 3, "schwer": 2, "sehr schwer": 2}[L["st"]]) for L in LEVELS]},
              open(os.path.join(os.path.dirname(__file__), "stadt-roh.json"), "w"), ensure_ascii=False, indent=1)
    print(len(texts), "Levels geschrieben,", COLS * ROWS, "Kacheln")
