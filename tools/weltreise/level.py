# Karte «Alle Welten 4: Weltreise» erzeugen: python3 tools/weltreise/level.py && python3 tools/weltreise/einsetzen.py
# Fristen in fristen.json (Löser: LV=3 SEED=9 MAXR=130 MAXD=30 FREI=1 node tools/alle-welten-suche.mjs 30, Ankunft + 3 Min.)
import sys, json; import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from karte import K
from lib import COLS, ROWS
def filler(x, y):
    h = (x * 7 + y * 13) % 5
    city = (x < 18 and y < 13) or (x >= 21 and y < 13) or (x >= 21 and y >= 15)
    if (x < 18 and y >= 15): return ['Berg', 'Wald', 'Berg', 'Stadt', 'Wald'][h]
    if city: return ['Stadt', 'Stadt', 'Park', 'Stadt', 'Wald'][h]
    return ['Wald', 'Park', 'Wald', 'Park', 'Berg'][h]
def kacheln():
    return [f'kachel: {x} {y} {K.tile((x, y)) or filler(x, y)}' for y in range(ROWS) for x in range(COLS)]
ORTE = [
 # Hafenstadt
 ('Hafen Hafenstadt', 5, 9, 'W'), ('Güterbahnhof', 12, 6, 'S'), ('Bahnhof Hafenstadt', 7, 6, 'N'), ('Schulhaus Hafenstadt', 10, 12, 'S'),
 ('Spital', 17, 8, 'E'), ('Markt', 3, 14, 'S'), ('Werft', 8, 9, 'E'),
 # Seeflug
 ('Hotel Möwe', 25, 10, 'N'), ('Post Seeflug', 34, 4, 'S'),
 ('Campingplatz', 36, 12, 'S'), ('Strandbad Seeflug', 38, 5, 'W'),
 # Bergstadt
 ('Bahnhof Bergstadt', 11, 21, 'W'), ('Bahnhof Bergstadt Ost', 14, 20, 'E'), ('Seehafen Bergsee', 8, 17, 'S'), ('Seehafen Unten', 6, 21, 'E'),
 ('Flugplatz Bergstadt', 6, 26, 'W'), ('Bergbeiz', 9, 18, 'E'), ('Käserei', 3, 24, 'S'), ('Skihütte', 4, 18, 'E'),
 # Mitte
 ('Bauernhof Mittelland', 18, 15, 'N'), ('Mühle', 16, 22, 'S'),
 # Hafenbach
 ('Flughafen Hafenbach', 24, 27, 'E'), ('Hafen Hafenbach', 22, 21, 'E'), ('Fischmarkt', 31, 22, 'S'), ('Schulhaus Hafenbach', 35, 17, 'S'),
 ('Strandbad', 37, 23, 'W'), ('Bauernhof', 22, 18, 'E'),
]
FZ = [
 # --- Container: Hafenstadt (Meer) → Bergstadt → Hafenbach → Seeflug → in die Welt ---
 'fahrzeug: Schiff Ozean | Kapitänin Mara | 1 10 → 4 10 | | Bringt den Container vom Meer in den Hafen von Hafenstadt. Die Klappbrücke muss offen sein.',
 'fahrzeug: Lastwagen | Fritz | Hafen Hafenstadt → Güterbahnhof | | Lädt den Container im Hafen auf und bringt ihn zum Güterbahnhof.',
 'fahrzeug: Zug Güter | Lokführer Leo | 13 7 → 12 21 | | Fährt den Container über die Fernstrecke in die Bergstadt, auf Gleis 2.',
 'fahrzeug: Lastwagen | Urs | Bahnhof Bergstadt → Flugplatz Bergstadt | | Bringt den Container vom Bahnhof zum Flugplatz.',
 'fahrzeug: Flugzeug Fracht | Pilotin Sina | 7 26 → 26 26 | | Fliegt den Container und Frau Globus über die Fern-Flugstrecke nach Hafenbach. Startet erst, wenn beide an Bord sind.',
 'fahrzeug: Zug Güter | Lokführerin Anna | 26 25 → 23 3 | | Holt den Container am Flughafen Hafenbach ab und fährt ihn über die Mittellinie nach Seeflug, auf Gleis 1.',
 # --- Frau Globus: Bergbahn → Postauto → Fähre → Kleinbus → Flugzeug → Bus → Schiff ---
 'fahrzeug: Zug Bergbahn | Lokführerin Heidi | 0 23 → 13 20 | | Bringt Frau Globus aus den Bergen in die Bergstadt, auf Gleis 1.',
 'fahrzeug: Bus | Chauffeur Beat | Bahnhof Bergstadt Ost → Seehafen Bergsee | | Postauto: fährt Frau Globus vom Bahnhof an den Bergsee, über die Bergbahn.',
 'fahrzeug: Schiff Edelweiss | Kapitän Sepp | 7 16 → 7 20 | | Fähre über den Bergsee: unter der Klappbrücke durch und durch die Schleuse hinunter zum unteren See.',
 'fahrzeug: Kleinbus | Gerda | Seehafen Unten → Flugplatz Bergstadt | | Fährt Frau Globus vom unteren See zum Flugplatz.',
 'fahrzeug: Bus | Frau Huber | Flughafen Hafenbach → Hafen Hafenbach | | Bringt Frau Globus vom Flughafen zum Hafen.',
 'fahrzeug: Schiff Möwe | Kapitänin Lina | 23 20 → 27 20 | | Fährt Frau Globus zum Strandbad, unter der Klappbrücke durch.',
 # --- Züge ---
 'fahrzeug: Zug IC | Lokführer Noah | 0 3 → halt 8 3 → halt 23 3 → 26 0 | | Intercity: hält in Hafenstadt und Seeflug auf Gleis 1, fährt über die Fernstrecke.',
 'fahrzeug: Zug Regio | Lokführerin Mia | 39 24 → halt 25 24 → halt 23 4 → 26 0 | | Kommt von Osten, hält in Hafenbach, fährt die Mittellinie hinauf, hält in Seeflug auf Gleis 2 und fährt nach Norden.',
 'fahrzeug: Zug Güter | Lokführer Ole | 24 13 → 26 0 | | Güterzug: steht in der Schlaufe Mittelland, fährt die Mittellinie hinauf und durch Seeflug nach Norden.',
 # --- Schiffe ---
 'fahrzeug: Schiff Kies | Kapitän Kuno | 11 10 → 16 10 | | Fährt unter der Eisenbahnbrücke und zwei Klappbrücken durch.',
 'fahrzeug: Schiff Ente | Kapitänin Eva | 19 11 → 19 17 | | Fährt durch die Schleuse Mitte, unter zwei Klappbrücken durch.',
 # --- Flugzeuge ---
 'fahrzeug: Flugzeug A320 | Pilotin Lea | 39 8 → 32 6 | | Landet in Seeflug von Osten, über die zwei Strassen auf der Piste.',
 'fahrzeug: Flugzeug Propeller | Pilot Ben | 39 28 → 28 26 | | Landet in Hafenbach von Osten.',
 'fahrzeug: Flugzeug Jet | Pilot Marco | 9 26 → 0 28 | | Startet in der Bergstadt nach Westen, über zwei Strassen auf der Piste.',
 # --- Strasse ---
 'fahrzeug: Velo | Tim | Werft → Schulhaus Hafenstadt | | Über zwei Klappbrücken zur Schule.',
 'fahrzeug: Bus | Frau Keller | Bahnhof Hafenstadt → Spital | | Über die Gleise beim Güterbahnhof.',
 'fahrzeug: Auto | Herr Gerber | Post Seeflug → Campingplatz | | Fährt über die Piste.',
 'fahrzeug: Lastwagen | Sara | Fischmarkt → Schulhaus Hafenbach | | Über die Klappbrücke und den Bahnübergang.',
 'fahrzeug: Velo | Leni | Skihütte → Käserei | | Über den Bergsee und die Bergbahn.',
 'fahrzeug: Neunplätzer | Herr Krümel | Bauernhof Mittelland → Bauernhof | | Über die Schleuse und die Mittellinie.',
]
FRACHT = [
 'fracht: Container | Kapitänin Mara → Fritz → Lokführer Leo → Urs → Pilotin Sina → Lokführerin Anna | Reist vom Meer durch alle vier Städte bis nach Seeflug: Schiff, Lastwagen, Güterzug, Lastwagen, Flugzeug und nochmals Güterzug.',
 'fracht: Reisende Frau Globus | Lokführerin Heidi → Chauffeur Beat → Kapitän Sepp → Gerda → Pilotin Sina → Frau Huber → Kapitänin Lina | Will ins Strandbad von Hafenbach: mit Bergbahn, Postauto, Fähre, Kleinbus, Flugzeug, Bus und Schiff.',
]
def level(fristen=None):
    fz = FZ
    if fristen:
        fz = []
        for l in FZ:
            p = l.split(' | '); p[3] = fristen.get(p[1], ''); fz.append(' | '.join(p))
    return ['name: Alle Welten 4: Weltreise', 'stufe: schwer', 'kapitel: Alle Welten', 'start: 7:30',
      'geschichte: Vier Städte auf einer Karte: Hafenstadt, Seeflug, die Bergstadt und Hafenbach. Schiene, Wasser, Luft und Strasse greifen überall ineinander. Ein Container reist vom Meer durch alle vier Städte, und Frau Globus will von den Bergen ins Strandbad. Beide steigen immer wieder um: Wer sie als Nächstes mitnimmt, wartet, bis sie ankommen. Auf Fernkacheln fährt ein Zug bis 2 Kacheln pro Runde, ein Flugzeug bis 4.',
      'ende: Der Container ist in Seeflug angekommen, und Frau Globus liegt im Strandbad. Alle Welten haben zusammen funktioniert!',
      'karte: 40 30'] + kacheln() + [f'ort: {n} {x} {y} {s}' for n, x, y, s in ORTE] + fz + FRACHT
if __name__ == '__main__':
    L = level()
    k = [l for l in L if l.startswith('kachel:')]
    n = sum(1 for l in k if l.split(' ')[3] in ('Stadt', 'Wald', 'Park', 'Berg', 'Wiese'))
    print(n, 'von', len(k), 'leer')
    F = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fristen.json')))
    json.dump(level(F), open('/tmp/weltreise.json', 'w'), ensure_ascii=False)
