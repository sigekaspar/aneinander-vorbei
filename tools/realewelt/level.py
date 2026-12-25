# «Reale Welt 1: Bern – Interlaken – Brig» erzeugen: python3 tools/realewelt/level.py  → src/levels/reale-welt.js
# Fristen in fristen.json (Löser: LEVEL=real FREI=1 node tools/alle-welten-suche.mjs …, Ankunft + 3 Min.)
import json, os, sys
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
from karte import kacheln, ORTE, COLS, ROWS, FEHLER
FZ = [
 'Flugzeug Propeller | Pilotin Lea | 7 0 → 6 9 | | Landet von Norden in Bern-Belp und bringt Frau Globus.',
 'Bus | Chauffeur Beat | Flughafen Belp → Belp | | Fährt Frau Globus vom Flughafen zum Bahnhof Belp.',
 'Zug S-Bahn | Lokführerin Heidi | 4 9 → 13 22 | | S-Bahn durch das Gürbetal nach Thun, auf Gleis 2.',
 'Kleinbus | Gerda | Bahnhof Thun → Schifflände Thun | | Kurze Fahrt vom Bahnhof Thun zum Schiff.',
 'Schiff Blümlisalp | Kapitänin Lina | 16 19 → halt 18 22 → 19 25 → halt 22 28 → 30 28 | | Dampfschiff: hält in Oberhofen und Spiez und fährt durch den Schiffskanal bis Interlaken West.',
 'Auto | Frau Berger | Bahnhof Frutigen → Autoverlad Kandersteg | | Fährt das Kandertal hinauf und auf den Autozug.',
 'Zug Autozug | Lokführerin Nadia | 21 50 → 25 57 | | Autoverlad: bringt das Auto durch den alten Lötschbergtunnel nach Goppenstein.',
 'Auto | Herr Berger | Autoverlad Goppenstein → Bahnhof Visp | | Fährt vom Autozug hinunter ins Rhonetal, über Rhone und Bahn, nach Visp.',
 'Zug IC | Lokführer Noah | 1 3 → 12 8 → halt 14 22 → halt 17 28 → halt 34 65 → halt 39 61 → 40 61 | | Intercity: hält in Thun, Spiez, Visp und Brig. Fährt durch den Lötschberg-Basistunnel.',
 'Zug Regio | Lokführerin Mia | 18 34 → halt 18 36 → halt 16 42 → halt 20 50 → halt 24 57 → halt 32 61 → halt 39 61 → 40 61 | | Fährt die alte Bergstrecke: Reichenbach, Frutigen, Kandersteg, Goppenstein, Ausserberg, Brig und weiter nach Domodossola.',
 'Zug Regio | Lokführer Ole | 17 27 → halt 26 31 → halt 30 29 → 35 28 | | Von Spiez dem Thunersee entlang: Leissigen, Interlaken West, Interlaken Ost. Überquert zweimal die Aare.',
 'Zug Güter | Lokführer Leo | 14 64 → 40 61 | | Güterzug durch das Rhonetal, durch Visp und Brig nach Italien.',
 'Schiff Berner Oberland | Kapitän Sepp | 28 28 → halt 26 27 → halt 23 26 → 20 24 | | Von Neuhaus dem rechten Ufer entlang: Beatushöhlen, Merligen, Gunten.',
 'Schiff Brienz | Kapitänin Mara | 34 27 → halt 37 27 → 39 25 | | Auf dem Brienzersee von Interlaken Ost über Bönigen nach Iseltwald.',
 'Flugzeug Klein | Pilot Ben | 6 7 → 21 40 | | Fliegt von Bern-Belp über den Thunersee nach Reichenbach im Kandertal.',
 'Flugzeug Klein | Pilotin Nina | 21 41 → 35 31 | | Fliegt von Reichenbach das Kandertal hinaus nach Interlaken.',
 'Flugzeug Jet | Pilot Marco | 37 31 → 40 32 | | Startet in Interlaken nach Osten, Richtung Brienzersee.',
 'Töff | Leni | Muri → Bahnhof Münsingen | | Auf der Hauptstrasse über die Autobahn und die Bahn.',
 'Lastwagen | Fritz | Bahnhof Reichenbach → Bahnhof Spiez | | Durch das Kandertal hinaus und beim Autobahnanschluss nach Spiez.',
 'Auto | Herr Gerber | Einigen → Leissigen | | Am linken Seeufer entlang nach Leissigen.',
 'Bus | Frau Huber | Hilterfingen → Beatushöhlen | | Am rechten Seeufer entlang: Gunten, Merligen, Beatenbucht, Beatushöhlen.',
 'Velo | Tim | Interlaken West → Wilderswil | | Unter der Autobahn durch nach Wilderswil.',
]
FRACHT = [
 'fracht: Reisende Frau Globus | Pilotin Lea → Chauffeur Beat → Lokführerin Heidi → Gerda → Kapitänin Lina | Landet in Bern und will nach Interlaken: mit Flugzeug, Bus, S-Bahn, Kleinbus und Dampfschiff.',
 'fracht: Auto von Familie Berger | Frau Berger → Lokführerin Nadia → Herr Berger | Fährt auf der Strasse nach Kandersteg, auf dem Autozug durch den Berg und auf der Strasse nach Visp.',
]
VERKEHR = ['verkehr: Auto | 40 30 → 0 5 | 7:31 | alle 14 immer', 'verkehr: Lastwagen | 0 65 → 40 62 | 7:32 | alle 17 immer']
GEBIET = [('Bern', 4, 2.2), ('Belp', 3.5, 11), ('Münsingen', 14.5, 9), ('Thun', 14.5, 20.5), ('Thunersee', 23, 29.6), ('Spiez', 18, 27.6),
 ('Interlaken', 32, 31.5), ('Brienzersee', 37, 25), ('Reichenbach', 18, 36.6), ('Frutigen', 15, 42), ('Kandersteg', 23, 47.6), ('Lötschberg', 28, 53.6),
 ('Goppenstein', 25, 58.6), ('Rhonetal', 9, 63.6), ('Visp', 33, 67), ('Brig', 38.5, 63.4)]
def level():
    p = os.path.join(D, 'fristen.json'); F = json.load(open(p)) if os.path.exists(p) else {}
    fz = []
    for l in FZ:
        q = l.split(' | '); q[3] = F.get(q[1], ''); fz.append('fahrzeug: ' + ' | '.join(q))
    return ['name: Reale Welt 1: Bern – Interlaken – Brig', 'stufe: schwer', 'kapitel: Reale Welt', 'start: 7:30',
      'geschichte: Das ist die echte Schweiz: von Bern durch das Aaretal nach Thun, am Thunersee entlang nach Interlaken und durch den Lötschberg nach Brig. Eine Kachel ist etwa ein Kilometer, Norden ist oben. Flüsse, Bahnlinien und Strassen kreuzen sich in der gleichen Reihenfolge wie in Wirklichkeit. Durch den Berg gibt es zwei Wege: den Basistunnel und die alte Bergstrecke mit dem Autoverlad. Frau Globus landet in Bern und will nach Interlaken, Familie Berger fährt mit dem Auto ins Wallis.',
      'ende: Frau Globus ist in Interlaken, Familie Berger in Visp, und der Intercity ist durch Brig gefahren. Alle sind aneinander vorbeigekommen!',
      f'karte: {COLS} {ROWS}'] + [f'gebiet: {n} {x} {y}' for n, x, y in GEBIET] + kacheln() + [f'ort: {n} {x} {y} {s}' for n, x, y, s in ORTE] + fz + FRACHT + VERKEHR
if __name__ == '__main__':
    L = level(); assert not FEHLER, FEHLER
    out = os.path.join(D, '../../src/levels/reale-welt.js')
    open(out, 'w').write('/* Erzeugt mit python3 tools/realewelt/level.py – nicht von Hand ändern.\n   Lage und Kreuzungen nach OpenStreetMap (© OpenStreetMap-Mitwirkende, ODbL, über Overture Maps 2026-12-16). */\nconst REAL1 = [\n'
      + ',\n'.join('  ' + json.dumps(l, ensure_ascii=False) for l in L) + '\n].join("\\n");\nexport const REALE_WELT = [REAL1];\n')
    print(len(L), 'Zeilen')
