# «Reale Welt 3: Thun und Steffisburg» erzeugen: python3 tools/realewelt/stadt_level.py → src/levels/reale-welt-thun.js
# Netz aus thun-netz.json (stadt_netz.py), Fristen in fristen-thun.json (Löser: LEVEL=real LV=2 GATE=1 FREI=1 …, Ankunft + 3 Min.)
import collections, json, math, os
D = os.path.dirname(os.path.abspath(__file__)); N = json.load(open(os.path.join(D, 'thun-netz.json')))
T, E0, N0, COLS, ROWS = (N[k] for k in ('T', 'E0', 'N0', 'cols', 'rows'))
DIR = {'N': (0, -1), 'E': (1, 0), 'S': (0, 1), 'W': (-1, 0)}; OPP = dict(zip('NESW', 'SWNE'))
kach = lambda e, n: (math.floor((e - E0) / T), math.floor((N0 - n) / T))
NETZ = {(x, y): (n, a, r, ar) for x, y, n, a, r, ar in N['netz']}; OBEN = {(x, y): (n, a, r, k) for x, y, n, a, r, k in N['oben']}; KREISEL = {tuple(k) for k in N['kreisel']}
# Die Bahnhofbrücke hatte im Netz keinen eigenen Platz; der Weg daneben übernimmt ihre Breite, sonst kommen sich Bus und Auto dort nicht aneinander vorbei
for p, r in {(40, 41): 3, (40, 42): 3, (40, 43): 3, (40, 44): 3, (40, 45): 5, (41, 45): 5, (41, 46): 5}.items():
    if p in OBEN: OBEN[p] = (*OBEN[p][:2], r, OBEN[p][3])
    if NETZ.get(p, ' ')[0] == 'str': n, a, r0, ar = NETZ[p]; NETZ[p] = (n, a, min(r, r0), {d: min(r, ar.get(d, r0)) for d in a})
ART = {1: 'Autostrasse', 2: 'Hauptstrasse', 3: 'Hauptstrasse', 4: 'Dorfstrasse', 5: 'Quartierstrasse', 6: 'Quartierstrasse', 7: 'Gasse', 8: 'Gasse', 9: 'Kiesweg'}
Z, UEBER, W = {}, {}, collections.Counter()      # Kachel → Text
FEST = {}
def strasse(p, a, r, ar):
    k = lambda ds: ART[min(ar.get(d, r) for d in ds)]
    if len(a) < 3: return f'{ART[r]} {a}'
    haupt = 'EW' if 'E' in a and 'W' in a else 'NS'; rest = [d for d in a if d not in haupt]; h, q = k(haupt), k(rest)
    return f'{h} {a}' + (f' quer={q.lower()}' if h != q else '') + (' kreisel' if p in KREISEL and 'Autostrasse' not in (h, q) else '')
def spitze(p, a):
    """Weiche: der gemeinsame Stamm ist der gerade Arm, zu dem beide Züge kommen"""
    return STAMM[p]
STAMM = {(28, 38): 'E', (38, 45): 'N', (38, 49): 'S'}
for p, (n, a, r, ar) in NETZ.items():
    if n == 'see': Z[p] = 'See'
    elif n == 'fluss':
        if len(a) > 2:
            g = 'NS' if 'N' in a and 'S' in a else 'EW'; z = [d for d in a if d not in g][0]; Z[p] = f'Wasser {g} zufluss={z}'
        else: Z[p] = f"Wasser {a if len(a) == 2 else ''.join(d for d in 'NESW' if d in (a, OPP[a]))}"
    elif n == 'bahn':
        if len(a) == 3:
            g = 'NS' if 'N' in a and 'S' in a else 'EW'; ast = [d for d in a if d not in g][0]; W['w'] += 1; st = STAMM.get(p, 'S' if g == 'NS' else 'E'); Z[p] = f'Gleis {g} weiche=W{W["w"]} abzweig={st}{ast}'
        else: a = a if len(a) == 2 else ''.join(d for d in 'NESW' if d in (a, OPP[a])); Z[p] = f'Gleis {a}' + (' schnell' if a in ('NS', 'EW') and p not in OBEN else '')
    elif n == 'auto': Z[p] = f'Autostrasse {a}' + (' quer=hauptstrasse' if len(a) > 2 else '')
    else: Z[p] = strasse(p, a, r, ar)
for p, (n, a, r, k) in OBEN.items():
    if n == 'bahn': Z[p] = f'Gleis {a} brücke'
    elif k == 'übergang' and NETZ[p][0] == 'bahn': Z[p] = f"{ART[r]} {a} bahn={NETZ[p][1]}"
    else: UEBER[p] = ('unten' if k == 'unten' else 'oben', f"{'Autostrasse' if n == 'auto' else ART[r]} {a}")
def bahnhof(name, *ps):
    for p in ps: assert Z[p].split()[0] == 'Gleis' and Z[p].split()[1] in ('NS', 'EW') and 'weiche' not in Z[p], (name, p, Z[p]); Z[p] = ' '.join(Z[p].split()[:2]) + f" bahnhof={name.replace(' ', '_')}"
def naechste(e, n, gut):
    q = kach(e, n); return min((p for p in Z if gut(p)), key=lambda p: math.dist(p, (q[0], q[1])))
gerade = lambda p: Z[p].split()[0] == 'Gleis' and Z[p].split()[1] in ('NS', 'EW') and 'weiche' not in Z[p] and 'brücke' not in Z[p] and p not in OBEN
BF = {}
def halt(name, e, n, gut=lambda p: True):
    p = naechste(e, n, lambda p: gerade(p) and gut(p)); a = Z[p].split()[1]; BF[name] = p; q = [geh for geh in ((p[0] + DIR[d][0], p[1] + DIR[d][1]) for d in a) if geh in Z and gerade(geh)]; bahnhof(name, p, *q[:1])
bahnhof('Thun', (38, 47), (38, 48), (37, 47), (37, 48))
for q in (('Steffisburg', 13.47, -19.78), ('Lädeli', 13.01, -18.83), ('Schwäbis', 13.8, -20.93, lambda p: p[1] < 36 and p[0] > 24)): halt(*q)
# Schiffstationen
def hafen(name, e, n, gut): p = naechste(e, n, gut); Z[p] += f" hafen={name.replace(' ', '_')}"; BF[name] = p
hafen('Schifflände Thun', 14.78, -21.75, lambda p: Z[p] in ('Wasser NS', 'Wasser EW') and p not in OBEN)
land = lambda p: Z[p] == 'See' and any((p[0] + d[0], p[1] + d[1]) not in Z or Z[p[0] + d[0], p[1] + d[1]].split()[0] not in ('See', 'Wasser') for d in DIR.values() if 0 <= p[0] + d[0] < COLS)
hafen('Hünibach', 15.59, -23.05, land); hafen('Strandbad', 14.95, -23.5, land)
# Flugplatz auf der Allmend: Piste, Standplatz, Luftweg nach Norden
PX = 11; P0, P1 = 42, 47
for y in range(P0, P1 + 1): assert (PX, y) not in Z, ('Piste belegt', PX, y, Z[PX, y]); Z[PX, y] = 'Piste NS' + (' flughafen=Thun' if y == P1 else ' ausfahrt=E' if y == P1 - 1 else '')
assert (PX + 1, P1 - 1) not in Z; Z[PX + 1, P1 - 1] = 'Gate W name=T1'
LUFT = [(PX, y) for y in range(P0)]
# Orte: nächste Strassenkachel mit freier Seite
ORTE = [('Bahnhof Thun', 14.68, -21.86), ('Schifflände Thun', 14.75, -21.8), ('Schloss Thun', 14.61, -21.24), ('Rathausplatz', 14.5, -21.27), ('Stadtkirche', 14.72, -21.36), ('Spital Thun', 14.79, -21.12), ('Bälliz', 14.45, -21.38),
 ('Stockhorn Arena', 12.88, -22.95), ('Panorama Center', 12.7, -22.92), ('Strandbad Thun', 14.74, -23.42), ('Schloss Schadau', 15.1, -22.76), ('KKThun', 14.6, -23.1), ('Stadion Lachen', 14.46, -23.63), ('Gymnasium Seefeld', 14.04, -21.95),
 ('Empa', 12.36, -20.95), ('Polizei Thun', 14.12, -21.24), ('RUAG', 13.41, -21.17), ('Dorfplatz Steffisburg', 14.95, -19.25), ('Schwimmbad Steffisburg', 15.51, -18.91), ('Polizei Steffisburg', 15.1, -19.21), ('Bahnhof Steffisburg', 13.52, -19.78),
 ('Deltapark', 14.6, -25.7), ('Camping Gwatt', 14.51, -24.8), ('Lerchenfeld', 12.37, -20.72), ('Haltestelle Lädeli', 13.05, -18.83), ('Haltestelle Schwäbis', 13.85, -20.93), ('Hünibach', 15.66, -22.95), ('Allmendingen', 12.0, -23.07),
 ('Goldiwilstrasse', 15.6, -21.6), ('Schulhaus Schönau', 14.34, -19.52), ('Oberland Center', 13.46, -22.92), ('Johanneskirche', 14.19, -22.6), ('Migros Dürrenast', 14.37, -22.88), ('Coop Heimberg', 13.0, -18.99), ('Schule Bernstrasse', 13.89, -20.25),
 ('Buchholz', 13.2, -24.0), ('Schule Gwatt', 13.81, -25.04), ('Glockental', 14.72, -19.88), ('Lauenen', 15.0, -20.9), ('Flühli', 14.72, -18.5), ('Schönau', 13.5, -21.95), ('Flugplatz Thun', 12.7, -21.85)]
GESETZT = {'Bahnhof Thun': (39, 45, 'W'), 'Schifflände Thun': (40, 46, 'S')}      # Umsteigen: höchstens zwei Kacheln
O, voll = dict(GESETZT), {q[:2] for q in GESETZT.values()}
FAHR = {'Hauptstrasse', 'Dorfstrasse', 'Quartierstrasse'}
for name, e, n in ORTE:
    if name in O: continue
    def gut(p):
        w = Z[p].split(); return w[0] in (FAHR | {'Gasse'} if name in ('Schloss Thun', 'Bälliz', 'Rathausplatz', 'Stadtkirche') else FAHR) and len(w[1]) == 2 and len(w) == 2 and p not in OBEN and p not in voll and w[1] in ('NS', 'EW')
    p = naechste(e, n, gut); q = kach(e, n); a = Z[p].split()[1]; S = [d for d in 'NESW' if d not in a]
    s = max(S, key=lambda d: (q[0] - p[0]) * DIR[d][0] + (q[1] - p[1]) * DIR[d][1]); O[name] = (*p, s); voll.add(p)
    if math.dist(p, q) > 4: print('weit weg', name, round(math.dist(p, q) * T, 2), 'km')
# Strassennamen: auf geraden Stücken, bei langen Strassen mehrmals
def namen(N, voll, weit=9):
    out, besetzt, je = [], set(), collections.defaultdict(list)
    for n, r, K in N['wege']:
        if not n or r > 8 or r < 1: continue
        K = [tuple(k) for k in K]; i = 0
        while i < len(K) - 1:
            d = (K[i + 1][0] - K[i][0], K[i + 1][1] - K[i][1]); j = i + 1
            while j + 1 < len(K) and (K[j + 1][0] - K[j][0], K[j + 1][1] - K[j][1]) == d: j += 1
            je[n].append((j - i + 1, K[i:j + 1], d)); i = j
    for n, L in sorted(je.items(), key=lambda q: -max(l[0] for l in q[1])):
        da = []
        for l, K, d in sorted(L, key=lambda q: -q[0]):
            if l * 150 < len(n) * 8 + 30 or l < 2 and da: continue
            m = ((K[0][0] + K[-1][0] + 1) / 2, (K[0][1] + K[-1][1] + 1) / 2)
            br = max(2, math.ceil(len(n) * 8 / 150)); mi = K[max(0, (len(K) - br) // 2):][:br + 1]
            if any(k in besetzt or k in voll for k in mi) or any(math.dist(m, q) < weit for q in da): continue
            besetzt |= set(mi); da.append(m); out.append(f"strassenname: {n} {m[0]:g} {m[1]:g} {'EW' if d[0] else 'NS'}")
    return out
def rest(x, y):
    h = N['haus'][y][2 * x:2 * x + 2]; v = int(h, 16); q = [v >> 2 * i & 3 for i in range(4)]
    if N['boden'][y][x] == 'w' and not any(q): return 'Wald'
    if N['boden'][y][x] == 'p': return 'Park'
    return 'Wiese'
E_ = lambda p: f'{p[0]} {p[1]}'
rand = lambda art, seite, nr=0: sorted(p for p, t in Z.items() if t.split()[0] == art and seite in t.split()[1] and (p[0] + DIR[seite][0], p[1] + DIR[seite][1]) not in Z and not (0 <= p[0] + DIR[seite][0] < COLS and 0 <= p[1] + DIR[seite][1] < ROWS))[nr]
BERN, GUERBE = sorted((p for p in Z if p[0] == 0 and Z[p].startswith('Gleis') and 'W' in Z[p].split()[1]), key=lambda p: p[1]); BURG = rand('Gleis', 'N'); SPIEZ = rand('Gleis', 'S')
AN, AS = rand('Autostrasse', 'N'), rand('Autostrasse', 'S')
H = lambda n: 'halt ' + E_(BF[n])
SEEAUS = (COLS - 1, 70)
FZ = [
 f'Bus | Chauffeurin Rosa | Dorfplatz Steffisburg → Schifflände Thun | | Fährt Frau Globus von Steffisburg durch die Stadt zur Schifflände.',
 f"Schiff Blümlisalp | Kapitänin Lina | {E_(BF['Schifflände Thun'])} → {H('Hünibach')} → {E_(SEEAUS)} | | Dampfschiff: auf der Aare hinaus auf den Thunersee, Halt in Hünibach.",
 f"Zug S-Bahn | Lokführerin Sara | {E_(BURG)} → {H('Steffisburg')} → {H('Schwäbis')} → 37 47 | | S-Bahn aus Burgdorf: Steffisburg, Schwäbis, über die Aare nach Thun, Gleis 2.",
 f'Bus | Chauffeur Beat | Bahnhof Thun → Stockhorn Arena | | Fährt Fussballfan Tim vom Bahnhof zum Stadion.',
 f'Zug IC | Lokführer Noah | {E_(BERN)} → halt 38 48 → {E_(SPIEZ)} | | Intercity Bern – Thun – Spiez, hält in Thun auf Gleis 1.',
 f'Zug S-Bahn | Lokführerin Heidi | {E_(GUERBE)} → halt 38 48 → {E_(SPIEZ)} | | S-Bahn aus dem Gürbetal, fährt hinter dem Intercity nach Thun und Spiez.',
 f'Flugzeug Klein | Pilot Ben | {PX + 1} {P1 - 1} → {PX} 0 | | Startet auf dem Flugplatz Thun nach Norden, Richtung Bern.',
 f'Ambulanz | Mia | Schule Gwatt → Spital Thun | | Durch die ganze Stadt ins Spital.',
 f'Lastwagen | Fritz | Coop Heimberg → RUAG | | Liefert von Heimberg über die Aare nach Thun.',
 f'Auto | Frau Zbinden | Allmendingen → Schloss Thun | | Unter der Autobahn durch und hinauf zum Schloss.',
 f'Auto | Herr Käser | Schwimmbad Steffisburg → Migros Dürrenast | | Quer durch Steffisburg und Thun zum Einkaufen.',
 f'Velo | Jonas | Schloss Schadau → Gymnasium Seefeld | | Vom See ins Seefeld.',
 f'Töff | Leni | Goldiwilstrasse → Strandbad Thun | | Vom Hang hinunter durch die Stadt an den See.',
 f'Kleinbus | Gerda | Hünibach → Bahnhof Steffisburg | | Dem See entlang und durch die Altstadt.',
 f'Polizei | Reto | Polizei Thun → Polizei Steffisburg | | Fährt nach Steffisburg.',
 f'Pizzakurier | Luca | Bälliz → Buchholz | | Bringt eine Pizza von der Insel ins Buchholz.',
 f'Auto | Frau Rieder | Lerchenfeld → Johanneskirche | | Vom Lerchenfeld über die Allmendstrasse.',
 f'Bus | Chauffeur Beni | Deltapark → KKThun | | Dem See entlang bis zum KKThun.',
]
FRACHT = ['fracht: Reisende Frau Globus | Chauffeurin Rosa → Kapitänin Lina | Mit dem Bus durch die Stadt und mit dem Dampfschiff auf den See.',
 'fracht: Reisender Tim | Lokführerin Sara → Chauffeur Beat | Will zum Fussballspiel in der Stockhorn Arena.']
VERKEHR = [f'verkehr: Auto | {E_(AN)} → {E_(AS)} | 7:31 | alle 9 immer', f'verkehr: Lastwagen | {E_(AS)} → {E_(AN)} | 7:33 | alle 13 immer']
GEBIET = [('Steffisburg', 14.95, -19.0), ('Thun', 14.6, -21.2), ('Heimberg', 12.95, -18.6), ('Schwäbis', 13.9, -20.7), ('Lerchenfeld', 12.4, -20.5), ('Allmendingen', 12.1, -23.1), ('Allmend', 12.5, -22.1), ('Dürrenast', 14.2, -23.2), ('Gwatt', 14.1, -25.2), ('Hünibach', 15.6, -22.5), ('Thunersee', 15.4, -24.4), ('Neufeld', 13.5, -23.6)]
def level():
    p = os.path.join(D, 'fristen-thun.json'); F = json.load(open(p)) if os.path.exists(p) else {}; fz = []
    for l in FZ: q = l.split(' | '); q[3] = F.get(q[1], ''); fz.append('fahrzeug: ' + ' | '.join(q))
    return ['name: Reale Welt 3: Thun und Steffisburg', 'stufe: schwer', 'kapitel: Reale Welt', 'start: 7:30',
      'geschichte: Das ist der echte Stadtplan von Thun und Steffisburg. Eine Kachel ist 75 Meter, Norden ist oben. Fast alle Strassen der Stadt sind da, mit ihren Namen, dazu die Bahnlinien, die Aare mit der Insel Bälliz, die Zulg und der Thunersee. Schräge Strassen laufen als Treppe, weil Kacheln viereckig sind. Frau Globus will von Steffisburg aufs Schiff, Tim will zum Fussballspiel.',
      'ende: Frau Globus ist auf dem See, Tim ist im Stadion. Alle sind aneinander vorbeigekommen!', f'karte: {COLS} {ROWS}'] \
      + [f'gebiet: {n} {(e - E0) / T:.1f} {(N0 - k) / T:.1f}' for n, e, k in GEBIET] + [f'kachel: {x} {y} {Z.get((x, y)) or rest(x, y)}' for y in range(ROWS) for x in range(COLS)] \
      + [f'{e}: {E_(p)} {t}' for p, (e, t) in sorted(UEBER.items())] + [f'luft: {E_(p)} Fern Luft NS abschnitt=Allmend' for p in LUFT] \
      + [f'haeuser: {y} {z}' for y, z in enumerate(N['haus'])] + namen(N, voll) + [f'ort: {n} {x} {y} {s}' for n, (x, y, s) in O.items()] + fz + FRACHT + VERKEHR
if __name__ == '__main__':
    L = level(); out = os.path.join(D, '../../src/levels/reale-welt-thun.js')
    open(out, 'w').write('/* Erzeugt mit python3 tools/realewelt/stadt_level.py – nicht von Hand ändern.\n   Strassen, Gleise, Gewässer und Häuser nach OpenStreetMap (© OpenStreetMap-Mitwirkende, ODbL, über Overture Maps 2026-12-16). */\nexport const REAL3 = [\n'
      + ',\n'.join('  ' + json.dumps(l, ensure_ascii=False) for l in L) + '\n].join("\\n");\n')
    print(len(L), 'Zeilen', sum(l.startswith('strassenname') for l in L), 'Strassennamen', O['Bahnhof Thun'], O['Schifflände Thun'], BF)
