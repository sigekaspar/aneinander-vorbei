# «Reale Welt 4: Thun Altstadt und Bahnhof» erzeugen: python3 tools/realewelt/quartier_level.py → src/levels/reale-welt-altstadt.js
# Netz aus altstadt-netz.json (AUS=altstadt stadt_netz.py), Fristen in fristen-altstadt.json (Löser: LEVEL=real LV=3 FREI=1 …, Ankunft + 3 Min.)
import json, math, os
from stadt_level import ART, DIR, OPP, namen
D = os.path.dirname(os.path.abspath(__file__)); N = json.load(open(os.path.join(D, 'altstadt-netz.json')))
T, E0, N0, COLS, ROWS = (N[k] for k in ('T', 'E0', 'N0', 'cols', 'rows'))
NETZ = {(x, y): (n, a, r, ar) for x, y, n, a, r, ar in N['netz']}; OBEN = {(x, y): (n, a, r, k) for x, y, n, a, r, k in N['oben']}; KREISEL = {tuple(k) for k in N['kreisel']}
F = {k: {(x, y): v for x, y, v in N[k]} for k in ('einbahn', 'tempo', 'velo', 'spur', 'bus', 'stop', 'park')}
RECHTS = dict(zip('NESW', 'ESWN')); geh = lambda k, d: (k[0] + DIR[d][0], k[1] + DIR[d][1]); kach = lambda e, n: (math.floor((e - E0) / T), math.floor((N0 - n) / T)); E_ = lambda p: f'{p[0]} {p[1]}'
Z, UEBER = {}, {}
def strasse(p, a, r, ar):
    k = lambda ds: ART[min(ar.get(d, r) for d in ds)]; o = ''
    if len(a) < 3: t = f'{ART[r]} {a}'
    else:
        haupt = 'EW' if 'E' in a and 'W' in a else 'NS'; h, q = k(haupt), k([d for d in a if d not in haupt]); t = f'{h} {a}' + (f' quer={q.lower()}' if h != q else '')
        if p in KREISEL: return t + ' kreisel'
        s = [d for d in F['stop'].get(p, '') if d not in haupt]
        if s: t += f" vortritt={haupt} stop={''.join(s)}"
    if a in ('NS', 'EW') and p in F['spur']:
        z, w = F['spur'][p]; o = 'pfeile=' + ','.join(''.join({'left': 'L', 'through': 'G', 'right': 'R'}.get(q, '') for q in s.split(';')) or 'G' for s in (w.split('|') if '|' in w else ['through', 'through'])); t = f'Autostrasse {a} zwei={z} {o}'
    if a in ('NS', 'EW') and p in F['bus']: t += f" busspur={F['bus'][p]}"
    if p in F['velo'] and a in ('NS', 'EW'): t += f" velostreifen={F['velo'][p]}"
    if p in F['einbahn']: t += f" einbahn={F['einbahn'][p]}"
    if len(a) == 2 and (p in F['tempo'] or r <= 4): t += f" tempo={max(20, F['tempo'].get(p, 50))}"
    return t
NAME = {(26, 30): 'W1', (26, 31): 'W2', (28, 31): 'W3', (32, 42): 'W4', (33, 41): 'W5'}; STAMM = {(26, 30): 'W', (26, 31): 'E', (28, 31): 'W', (32, 42): 'E', (33, 41): 'E'}
for p, (n, a, r, ar) in NETZ.items():
    if n == 'see': Z[p] = 'See'
    elif n == 'bahn':
        if len(a) == 3: g = 'NS' if 'N' in a and 'S' in a else 'EW'; Z[p] = f'Gleis {g} weiche={NAME[p]} abzweig={STAMM[p]}{[d for d in a if d not in g][0]}'
        else: Z[p] = 'Gleis ' + (a if len(a) == 2 else ''.join(d for d in 'NESW' if d in (a, OPP[a])))
    else: Z[p] = strasse(p, a, r, ar)
def lauf(p, a):
    """alle Kacheln der gleichen Brücke oder Unterführung"""
    out = [p]
    for d in a:
        q = geh(p, d)
        while q in OBEN and OBEN[q][1] == a: out.append(q); q = geh(q, d)
    return out
for p in list(OBEN):      # eine Unterführung bleibt auf der ganzen Länge unten
    if OBEN[p][0] == 'str' and NETZ[p][0] == 'bahn' and any(OBEN[q][3] == 'unten' for q in lauf(p, OBEN[p][1])): OBEN[p] = (*OBEN[p][:3], 'unten')
for p, (n, a, r, k) in OBEN.items():
    if k == 'übergang' and NETZ[p][0] == 'bahn' and NETZ[p][1] in ('NS', 'EW') and NETZ[p][1] != a: Z[p] = f'{ART[r]} {a} bahn={NETZ[p][1]}'
    else: UEBER[p] = ('unten' if k in ('unten', 'übergang') else 'oben', f"{'Gleis' if n == 'bahn' else ART[r]} {a}")
for p in Z:
    if Z[p] in ('Gleis NS', 'Gleis EW') and p not in OBEN: Z[p] += ' schnell'
for x in (30, 31, 32, 33):      # vier Perrongleise
    for y in (36, 37): Z[x, y] = Z[x, y].replace(' schnell', '') + ' bahnhof=Thun'
def hafen(name, p): assert Z[p] == 'See', (name, Z.get(p)); Z[p] += f" hafen={name.replace(' ', '_')}"
hafen('Schifflände Thun', (39, 39))
for p, d in F['park'].items():
    if p not in Z: Z[p] = f'Parkplatz {d}'
for h in N['halt']:
    if h[0] == 'Bahnhof': h[1:] = [34, 35]      # Busbahnhof am Bahnhofplatz, gleich neben Gleis 1
# Stege, die mitten im Wasser aufhören, weglassen
FUSS = {(x, y): [set(a), v] for x, y, a, v in N['fuss']}
while weg := [k for k, (a, _) in FUSS.items() if len(a) < 2 and NETZ.get(k, ' ')[0] == 'see']:
    for k in weg:
        for d in FUSS.pop(k)[0]: geh(k, d) in FUSS and FUSS[geh(k, d)][0].discard(OPP[d])
FUSS = {k: v for k, v in FUSS.items() if v[0]}
belegt = {tuple(k[1:]) for k in N['halt']} | {tuple(k) for k in N['zebra'] + N['ampel']}
ORTE = [('Schifflände Thun', 14.68, -21.87), ('Bahnhof Thun', 14.62, -21.80), ('Schloss Thun', 14.61, -21.24), ('Rathausplatz', 14.5, -21.27), ('Stadtkirche', 14.72, -21.36), ('Spital Thun', 14.79, -21.12), ('Bälliz Post', 14.40, -21.42), ('Gymnasium Seefeld', 14.04, -21.95), ('Polizei Thun', 14.12, -21.24),
 ('Güterbahnhof', 14.2, -21.36), ('Kunstmuseum', 15.0, -21.72), ('Schloss Schadau', 15.1, -22.76), ('Lachenkanal', 14.95, -22.5), ('Johanneskirche', 14.19, -22.6), ('Migros Dürrenast', 14.37, -22.88), ('Kaserne', 13.8, -21.25), ('Schule Pestalozzi', 14.02, -21.7), ('Länggasse', 13.85, -22.25), ('Schule Hohmad', 14.1, -22.45),
 ('Göttibach', 14.98, -21.55), ('Lauenen', 15.05, -21.05), ('Seefeld', 14.6, -22.3), ('Berntor', 14.6, -20.98), ('Aarequai', 15.17, -22.1), ('Schwäbis', 14.05, -20.97), ('Hofstetten', 15.0, -21.4), ('Schule Neufeld', 13.85, -22.6), ('Feuerwehr', 13.95, -22.0)]
ALT = {'Schloss Thun', 'Rathausplatz', 'Stadtkirche', 'Bälliz Post'}; O = {'Bälliz Post': (25, 16, 'E'), 'Bahnhof Thun': (37, 36, 'N'), 'Schifflände Thun': (37, 38, 'W')}; voll = {q[:2] for q in O.values()}
for name, e, n in ORTE:
    if name in O: continue
    def gut(p):
        w = Z[p].split(); return w[0] in ({'Hauptstrasse', 'Dorfstrasse', 'Quartierstrasse'} | ({'Gasse'} if name in ALT else set())) and w[1] in ('NS', 'EW') and 'bahn=' not in Z[p] and p not in OBEN and p not in voll and p not in belegt and 'busspur' not in Z[p]
    q = kach(e, n); p = min((p for p in Z if gut(p)), key=lambda p: math.dist(p, q)); S = [d for d in 'NESW' if d not in Z[p].split()[1]]
    s = max(S, key=lambda d: (geh(p, d) not in Z, (q[0] - p[0]) * DIR[d][0] + (q[1] - p[1]) * DIR[d][1])); O[name] = (*p, s); voll.add(p)
    if math.dist(p, q) > 5: print('weit weg', name, round(math.dist(p, q) * T, 2), 'km')
LINIEN = {'A': ['Hauptkaserne', 'Guisanplatz', 'Marktgasse', 'Berntor'], 'B': ['Bahnhof', 'Freienhof', 'Lauitor', 'Thunerhof'], 'D': ['Hohmad', 'Klosestrasse', 'Schifflände Thun']}
rest = lambda x, y: 'Wald' if N['boden'][y][x] == 'w' and N['haus'][y][2 * x:2 * x + 2] == '00' else 'Park' if N['boden'][y][x] == 'p' else 'Wiese'
FZ = [
 'Bus D | Chauffeurin Rosa | | | Von Dürrenast zum Bahnhof, hält unterwegs an zwei Haltestellen. Frau Globus will aufs Schiff.',
 'Schiff Blümlisalp | Kapitänin Lina | 39 39 → 59 68 | | Aus dem Schiffskanal auf die Aare und hinaus zum Thunersee.',
 'Zug S-Bahn | Lokführerin Sara | 2 0 → 33 36 | | S-Bahn aus Burgdorf: über die Aare und nach Thun, Gleis 1.',
 'Bus A | Chauffeur Beat | | | Von der Kaserne über die Aare zum Berntor.',
 'Zug IC | Lokführer Noah | 9 14 → halt 32 37 → 23 85 | | Intercity Bern – Thun – Spiez, hält auf Gleis 2.',
 'Zug Regio | Lokführerin Heidi | 27 77 → halt 31 36 → 0 9 | | Kommt von Spiez, hält auf Gleis 3 und fährt nach Bern.',
 'Zug Güterzug | Lokführer Urs | 22 85 → halt 30 36 → 0 9 | | Kommt hinter dem Regio, nimmt das Gleis 4.',
 'Bus B | Chauffeurin Mira | | | Bringt Tim vom Bahnhof durch die Altstadt zum Thunerhof.',
 'Ambulanz | Mia | Feuerwehr → Spital Thun | | Quer durch die Stadt ins Spital.',
 'Lastwagen | Fritz | Kaserne → Länggasse | | Liefert an die Länggasse.',
 'Auto | Frau Zbinden | Schule Pestalozzi → Schloss Thun | | Hinauf zum Schloss.',
 'Auto | Herr Käser | Lauenen → Kunstmuseum | | Vom Hang hinunter an die Aare.',
 'Velo | Jonas | Länggasse → Gymnasium Seefeld | | Von der Länggasse in die Schule.',
 'Töff | Leni | Göttibach → Lachenkanal | | Durch die Altstadt an den Kanal.',
 'Kleinbus | Gerda | Aarequai → Bahnhof Thun | | Der Aare entlang zum Bahnhof.',
 'Polizei | Reto | Polizei Thun → Berntor | | Fährt über die Aare zum Berntor.',
 'Pizzakurier | Luca | Bälliz Post → Hofstetten | | Bringt eine Pizza von der Insel an den Hang.',
 'Auto | Frau Rieder | Schwäbis → Güterbahnhof | | Über die Aare zum Güterbahnhof.',
 'Fussgängerin koffer | Frau Moser | Rathausplatz → Schloss Thun | | Zu Fuss auf den kleinen Wegen hinauf zum Schloss.',
 'Fussgänger | Nico | Schloss Thun → Stadtkirche | | Geht vom Schloss zur Kirche hinüber.',
]
FRACHT = ['fracht: Reisende Frau Globus | Chauffeurin Rosa → Kapitänin Lina | Mit dem Bus durch die Stadt und mit dem Dampfschiff auf den See.', 'fracht: Reisender Tim | Lokführerin Sara → Chauffeurin Mira | Kommt mit der S-Bahn und will zum Thunerhof.']
VERKEHR = ['verkehr: Auto | 30 0 → 59 58 | 7:32 | alle 9 immer', 'verkehr: Auto | 26 85 → 0 72 | 7:34 | alle 11 immer']
GEBIET = [('Altstadt', 14.6, -21.3), ('Bälliz', 14.45, -21.4), ('Bahnhof', 14.55, -21.75), ('Seefeld', 14.6, -22.25), ('Scherzligen', 14.95, -22.45), ('Schadau', 15.05, -22.8), ('Dürrenast', 14.2, -22.9), ('Neufeld', 13.95, -22.5), ('Hofstetten', 15.1, -21.5), ('Schwäbis', 14.0, -20.95), ('Göttibach', 14.95, -21.3), ('Thunersee', 15.1, -22.98), ('Aare', 15.05, -22.0)]
WEGE = []      # Namen nur dort, wo die Strasse nicht auf einer wichtigeren mitläuft
for n, r, K in N['wege']:
    st = [[]]
    for k in K:
        if NETZ[tuple(k)][2] < r and tuple(k) not in OBEN: st.append([])
        else: st[-1].append(k)
    WEGE += [[n, r, s] for s in st if s]
# Eigene Gebäude in 3D: Name, Mitte in Kacheln, Art, Achse. Lage von Schloss, Stadtkirche und Oberer Schleuse nach ihren Koordinaten (Wikipedia, interlaken.swiss, wanderlog);
# Untere Schleuse neben der Brücke beim Mühleplatz, Bahnhof auf der freien Kachel neben Gleis 1
WAHR = ['Schloss Thun 34.4 14.1 schloss EW', 'Stadtkirche 39.5 18.5 kirche EW', 'Bahnhof Thun 34.5 37.5 bahnhof NS', 'Obere Schleuse 43.5 29.5 schleuse EW 3', 'Untere Schleuse 34.5 21.5 schleuse NS 3']
def level():
    p = os.path.join(D, 'fristen-altstadt.json'); FR = json.load(open(p)) if os.path.exists(p) else {}; fz = []; start = set()
    for l in FZ: q = [z.strip() for z in l.split('|')]; q[3] = FR.get(q[1], ''); fz.append('fahrzeug: ' + ' | '.join(q))
    leute = []; AMP = {tuple(k) for k in N['ampel']}
    for z in sorted(map(tuple, N['zebra']), key=lambda z: (NETZ[z][2], z)):      # Leute auf einigen Übergängen der grossen Strassen
        if NETZ[z][2] <= 4 and all(math.dist(z, q) > 11 for q in leute) and z not in F['spur'] and len(leute) < 9: leute.append(z)
    nr = {n: ','.join(l for l, H in LINIEN.items() if n in H) or 'H' for n, *_ in N['halt']}
    return ['name: Reale Welt 4: Thun Altstadt und Bahnhof', 'stufe: schwer', 'kapitel: Reale Welt', 'start: 7:30',
      'geschichte: Das ist die Mitte von Thun, dreimal so genau wie der Stadtplan: Eine Kachel ist nur 25 Meter, Norden ist oben. Du siehst Gassen, Fusswege, Velostreifen, Abbiegespuren, Zebrastreifen, Ampeln und Einbahnen dort, wo sie auch in echt sind. Im Bahnhof liegen vier Gleise nebeneinander. Frau Globus will aufs Schiff, Tim will zum Thunerhof.',
      'ende: Frau Globus fährt auf den See hinaus und Tim ist beim Thunerhof. Alle sind aneinander vorbeigekommen!', f'karte: {COLS} {ROWS}', 'massstab: 25'] \
      + [f'gebiet: {n} {(e - E0) / T:.1f} {(N0 - k) / T:.1f}' for n, e, k in GEBIET] + [f'kachel: {x} {y} {Z.get((x, y)) or rest(x, y)}' for y in range(ROWS) for x in range(COLS)] \
      + [f'{e}: {E_(p)} {t}' for p, (e, t) in sorted(UEBER.items())] + [f'haeuser: {y} {z}' for y, z in enumerate(N['haus'])] + [f"fussweg: {x} {y} {''.join(d for d in 'NESW' if d in a)}{' velo' if v else ''}" for (x, y), (a, v) in FUSS.items()] \
      + [f'streifen: {x} {y}' for x, y in N['zebra'] if (x, y) not in leute] + [f'fussgänger: {x} {y} 7:{31 + 3 * i % 8} schritte=3 pause=6' for i, (x, y) in enumerate(leute)] \
      + [f"ampel: {x} {y} {'7:33' if NETZ[x, y][1] == 'EW' else '7:30'} rot=3 grün=3" for x, y in N['ampel']] + namen({'wege': WEGE}, voll, 14) + [f'ort: {n} {x} {y} {s}' for n, (x, y, s) in O.items()] \
      + [f'wahrzeichen: {z}' for z in WAHR] \
      + [f"haltestelle: {n.replace('Berntorplatz- Bicke-Shutle', 'Berntorplatz')} {nr[n]} {x} {y}" for n, x, y in N['halt']] + [f"linie: {l} | {', '.join(H)}" for l, H in LINIEN.items()] + fz + FRACHT + VERKEHR
if __name__ == '__main__':
    L = level(); out = os.path.join(D, '../../src/levels/reale-welt-altstadt.js')
    open(out, 'w').write('/* Erzeugt mit python3 tools/realewelt/quartier_level.py – nicht von Hand ändern.\n   Strassen, Spuren, Übergänge, Gleise, Gewässer und Häuser nach OpenStreetMap (© OpenStreetMap-Mitwirkende, ODbL, zum Teil über Overture Maps 2026-12-16). */\nexport const REAL4 = [\n'
      + ',\n'.join('  ' + json.dumps(l, ensure_ascii=False) for l in L) + '\n].join("\\n");\n')
    print(len(L), 'Zeilen', sum(l.startswith('strassenname') for l in L), 'Strassennamen', {n: o for n, o in O.items() if n in ('Bahnhof Thun', 'Schifflände Thun')})
