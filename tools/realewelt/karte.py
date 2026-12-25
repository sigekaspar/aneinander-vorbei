# Reale Welt Bern – Interlaken – Brig: Kachelkarte, etwa 1 km pro Kachel, Norden oben.
# Reihenfolge und Kreuzungen nach OpenStreetMap (Overture Maps 2026-12-16, ODbL). Ebenen: tief, unten, base, oben, luft.
DIRS = {'N': (0, -1), 'S': (0, 1), 'E': (1, 0), 'W': (-1, 0)}
OPP = {'N': 'S', 'S': 'N', 'E': 'W', 'W': 'E'}
COLS, ROWS = 41, 68
ARMS, KIND, ATTR = {}, {}, {}     # (ebene, netz, (x,y)) -> …
def inside(p): return 0 <= p[0] < COLS and 0 <= p[1] < ROWS
def cells(pts):
    out = []
    for a, b in zip(pts, pts[1:]):
        dx = (b[0] > a[0]) - (b[0] < a[0]); dy = (b[1] > a[1]) - (b[1] < a[1])
        assert (dx == 0) != (dy == 0), (a, b)
        x, y = a
        while (x, y) != tuple(b): out.append((x, y)); x += dx; y += dy
    return out + [tuple(pts[-1])]
def L(net, pts, eb='', kind=None, uk=(), ub='oben', **attr):
    """Linienzug auf Ebene eb; uk = Kacheln, die auf Ebene ub liegen (Brücke darüber oder Tunnel darunter)"""
    c = cells(pts); E = lambda q: ub if q in uk else eb
    for i, q in enumerate(c):
        if not inside(q): continue
        k = (E(q), net, q); A = ARMS.setdefault(k, set())
        for j in (i - 1, i + 1):
            if 0 <= j < len(c): A.add([d for d, v in DIRS.items() if v == (c[j][0] - q[0], c[j][1] - q[1])][0])
        if kind: KIND.setdefault(k, kind)
        if attr: ATTR.setdefault(k, {}).update(attr)
    for q in uk: assert q in c, ('Brücke nicht auf der Linie', q)
def S(net, p, eb='', **a): ATTR.setdefault((eb, net, tuple(p)), {}).update(a)
def V(p, name, spitze): S('rail', p, weiche=name, spitze=spitze)
A_, H, Q = 'Autostrasse', 'Hauptstrasse', 'Dorfstrasse'
R = lambda a, b: [(x, y) for x in range(a[0], b[0] + 1) for y in range(a[1], b[1] + 1)]
# ================= Wasser =================
SEE = {}
def see(y, a, b):
    for x in range(a, b + 1): SEE[(x, y)] = None
for y, a, b in [(20, 16, 17), (21, 16, 17), (22, 16, 18), (23, 16, 19), (24, 16, 20), (25, 17, 21), (26, 20, 23), (27, 22, 27), (28, 22, 28), (29, 23, 27), (30, 24, 26)]: see(y, a, b)   # Thunersee
for y, a, b in [(27, 36, 37), (26, 36, 38), (25, 37, 39), (24, 38, 40), (23, 39, 40), (22, 40, 40)]: see(y, a, b)   # Brienzersee
HAFEN = {(17, 21): 'Hilterfingen', (18, 22): 'Oberhofen', (16, 24): 'Gwatt', (20, 24): 'Gunten', (23, 26): 'Merligen', (22, 28): 'Spiez', (24, 27): 'Beatenbucht',
         (26, 27): 'Beatushöhlen', (28, 28): 'Neuhaus', (25, 30): 'Leissigen', (37, 27): 'Bönigen', (36, 26): 'Ringgenberg', (39, 25): 'Iseltwald'}
SEE.update(HAFEN)
L('water', [(3, -1), (3, 6), (8, 6), (8, 14), (13, 14), (13, 18), (16, 18), (16, 20)])      # Aare Thun – Bern
S('water', (16, 19), hafen='Thun')
L('water', [(27, 27), (36, 27)]); S('water', (34, 27), hafen='Interlaken_Ost')               # Aare zwischen den Seen
L('water', [(28, 28), (30, 28), (31, 28)]); S('water', (30, 28), hafen='Interlaken_West')    # Schiffskanal
L('water', [(16, 25), (12, 25), (12, 30), (17, 30), (17, 37), (22, 37), (22, 43), (18, 43), (18, 47), (17, 47), (17, 53)])  # Kander (ab Seeufer)
S('water', (16, 25), ende='E')
L('water', [(23, 54), (23, 62)]); S('water', (23, 62), ende='S')                              # Lonza
L('water', [(-1, 63), (36, 63), (36, 60), (41, 60)])                                          # Rhone
# ================= Schiene =================
L('rail', [(-1, 3), (4, 3), (4, 0), (8, 0), (8, 3), (12, 3), (12, 19), (14, 19), (14, 28), (20, 28), (20, 31), (22, 31), (22, 32), (25, 32), (25, 31), (27, 31), (27, 30), (28, 30), (28, 29),
           (32, 29), (32, 26), (33, 26), (33, 28), (35, 28)], uk=[(20, 29), (20, 30), (20, 31), (21, 31), (22, 31)], ub='unten')      # Bern – Thun – Spiez – Interlaken Ost
L('rail', [(0, 3), (0, 7), (4, 7), (4, 15), (8, 15), (8, 18), (12, 18)])                      # Gürbetalbahn
L('rail', [(14, 20), (13, 20), (13, 23), (14, 23)])                                           # Thun Gleis 2
L('rail', [(15, 28), (15, 27), (18, 27), (18, 28)])                                           # Spiez Gleis 2
L('rail', [(19, 28), (19, 31), (18, 31), (18, 39), (16, 39), (16, 44), (20, 44), (20, 53), (22, 53), (22, 54), (24, 54), (24, 61), (35, 61), (40, 61), (41, 61)],
  uk=[(19, 29), (19, 30), (19, 31), (18, 31), (18, 32)] + [(20, 52), (20, 53), (21, 53), (22, 53), (22, 54), (23, 54), (24, 54)] + [(24, y) for y in (59, 60, 61)], ub='unten')   # Lötschberg-Bergstrecke
L('rail', [(16, 39), (15, 39), (14, 39), (14, 52), (28, 52), (28, 62), (30, 62), (30, 64)],
  uk=[(14, y) for y in range(39, 53)] + [(x, 52) for x in range(15, 29)] + [(28, y) for y in range(53, 63)], ub='tief')              # Lötschberg-Basistunnel
L('rail', [(20, 48), (21, 48), (21, 51), (20, 51)])                                           # Autoverlad Kandersteg
L('rail', [(24, 55), (25, 55), (25, 58), (24, 58)])                                           # Autoverlad Goppenstein
L('rail', [(-1, 64), (32, 64), (32, 65), (37, 65), (37, 61)])                                 # Rhonetal (Simplonlinie)
for p, n, sp in [((14, 20), 'T1', 'N'), ((14, 23), 'T2', 'S'), ((12, 18), 'G2', 'S'), ((0, 3), 'G1', 'E'), ((15, 28), 'S1', 'W'), ((18, 28), 'S2', 'E'), ((19, 28), 'S3', 'W'),
                 ((16, 39), 'F1', 'E'), ((20, 48), 'K1', 'N'), ((20, 51), 'K2', 'S'), ((24, 55), 'P1', 'N'), ((24, 58), 'P2', 'S'), ((30, 64), 'R1', 'E'), ((37, 61), 'B1', 'E')]: V(p, n, sp)
def bf(name, *ps):
    for p in ps: S('rail', p, bahnhof=name.replace(' ', '_'))
bf('Bern', (1, 3), (2, 3)); bf('Wankdorf', (4, 1), (4, 2)); bf('Gümligen', (9, 3), (10, 3)); bf('Münsingen', (12, 8), (12, 9)); bf('Kiesen', (12, 11), (12, 12)); bf('Uttigen', (12, 15), (12, 16))
bf('Belp', (4, 9), (4, 8)); bf('Toffen', (4, 12), (4, 13)); bf('Seftigen', (6, 15), (7, 15)); bf('Uetendorf', (8, 16), (8, 17))
bf('Thun', (14, 21), (14, 22), (13, 21), (13, 22)); bf('Spiez', (16, 28), (17, 28), (16, 27), (17, 27)); bf('Leissigen', (26, 31)); bf('Interlaken West', (29, 29), (30, 29)); bf('Interlaken Ost', (34, 28), (35, 28))
bf('Reichenbach', (18, 35), (18, 36)); bf('Frutigen', (16, 41), (16, 42)); bf('Kandersteg', (20, 49), (20, 50)); bf('Autoverlad', (21, 49), (21, 50), (25, 56), (25, 57)); bf('Goppenstein', (24, 56), (24, 57))
bf('Hohtenn', (25, 61), (26, 61)); bf('Ausserberg', (31, 61), (32, 61)); bf('Raron', (28, 64), (29, 64)); bf('Visp', (33, 65), (34, 65)); bf('Brig', (38, 61), (39, 61)); bf('Gampel-Steg', (22, 64))
# ================= Strasse =================
L('road', [(7, -1), (7, 4), (9, 4), (9, 13), (14, 13), (14, 17), (10, 17), (10, 24), (13, 24), (13, 29), (18, 29), (18, 30), (22, 30)], kind=A_,
  uk=[(7, 0), (9, 5), (12, 13), (13, 17), (12, 17), (10, 18), (13, 25)])                       # A6 Bern – Spiez, A8 bis Krattigen
L('road', [(-1, 5), (11, 5), (11, 7), (13, 7), (13, 11), (15, 11), (15, 26), (19, 26), (19, 27), (21, 27), (21, 29), (22, 29), (22, 30), (23, 30), (23, 31), (24, 31), (24, 33), (28, 33), (28, 31), (29, 31), (29, 30), (33, 30), (33, 29), (36, 29), (36, 30)],
  kind=H, uk=[(3, 5), (12, 7), (15, 18), (15, 25), (24, 32)])                                  # Hauptstrasse 6 / 11
L('road', [(24, 33), (24, 34), (28, 34), (28, 33)], kind=A_, uk=[(25, 34), (26, 34), (27, 34)], ub='unten')   # A8 Leissigentunnel
L('road', [(29, 31), (34, 31), (34, 30), (41, 30)], kind=A_, uk=[(32, 31)])                    # A8 Interlaken – Brienzersee
L('road', [(1, 5), (1, 4), (2, 4), (2, 5)], kind=Q)                                            # Bahnhofplatz Bern
L('road', [(5, 5), (5, 2), (7, 2)], kind=Q)                                                    # Wankdorf
L('road', [(10, 5), (10, 4), (11, 4), (11, 5)], kind=Q)                                        # Gümligen
L('road', [(9, 7), (11, 7)], kind=Q)                                                           # Anschluss Rubigen
L('road', [(14, 17), (15, 17)], kind=Q)                                                        # Anschluss Thun Nord
L('road', [(2, 5), (2, 8), (3, 8), (3, 16), (7, 16), (7, 19), (10, 19)], kind=Q)                  # Gürbetal, Anschluss Thun Süd
L('road', [(3, 10), (6, 10)], kind=Q)                                                          # Flughafen Belp
L('road', [(15, 17), (18, 17), (18, 21), (19, 21), (19, 22), (20, 22), (20, 23), (21, 23), (21, 24), (22, 24), (22, 25), (24, 25), (24, 26), (31, 26), (31, 30)], kind=Q, uk=[(31, 27), (31, 28)])  # rechtes Seeufer
L('road', [(32, 30), (32, 33), (36, 33)], kind=Q)              # Wilderswil
L('road', [(18, 30), (18, 32), (19, 32), (19, 40), (17, 40), (17, 46), (19, 46), (19, 47), (22, 47), (22, 51)], kind=H, uk=[(19, 37), (17, 44), (18, 46)])   # Kandertal
L('road', [(26, 55), (26, 59), (24, 59), (24, 67)], kind=H, uk=[(24, 63), (24, 64)])           # Goppenstein – Gampel
L('road', [(-1, 65), (31, 65), (31, 67)], kind=A_)                                             # A9
L('road', [(-1, 67), (32, 67), (32, 66), (38, 66), (38, 62), (41, 62)], kind=H)                # Kantonsstrasse 9 / 19
# ================= Luft =================
PISTE = {**{(7, y): 'NS' for y in range(7, 11)}, **{(20, y): 'NS' for y in range(39, 42)}, **{(x, 32): 'EW' for x in range(34, 39)}, (11, 21): 'NS', (11, 22): 'NS', (29, 66): 'EW', (30, 66): 'EW'}
FLUG = {(7, 8): 'Piste NS ausfahrt=W', (7, 9): 'Piste NS flughafen=Bern-Belp', (6, 8): 'Vorfeld NESW', (6, 7): 'Gate S name=B1', (6, 9): 'Gate N name=B2', (5, 8): 'Gate E name=B3',
        (20, 40): 'Piste NS ausfahrt=E flughafen=Reichenbach', (20, 41): 'Piste NS ausfahrt=E', (21, 40): 'Gate W name=R1', (21, 41): 'Gate W name=R2',
        (35, 32): 'Piste EW flughafen=Interlaken', (36, 32): 'Piste EW ausfahrt=N', (36, 31): 'Vorfeld ESW', (35, 31): 'Gate E name=I1', (37, 31): 'Gate W name=I2',
        (11, 21): 'Piste NS flughafen=Thun', (29, 66): 'Piste EW flughafen=Raron'}
LUFT = [([(7, -1), (7, 6)], 'Bern Nord'), ([(7, 11), (7, 22)], 'Gürbetal'), ([(7, 22), (7, 26), (20, 26)], 'Thunersee'), ([(20, 26), (20, 32)], 'Spiez'), ([(20, 32), (20, 38)], 'Kandertal'), ([(20, 32), (33, 32)], 'Leissigen'), ([(39, 32), (41, 32)], 'Interlaken Ost')]
AB = {}
for pts, n in LUFT:
    L('air', pts, 'luft')
    for c in cells(pts): AB.setdefault(c, n)
for p, d in (((7, 6), 'S'), ((7, 11), 'N'), ((20, 38), 'S'), ((33, 32), 'E'), ((39, 32), 'W')): ARMS[('luft', 'air', p)].add(d)
# ================= Orte =================
ORTE = [('Bahnhof Bern', 2, 4, 'N'), ('Bundeshaus', 1, 5, 'S'), ('Stadion Wankdorf', 5, 3, 'E'), ('Bahnhof Gümligen', 10, 4, 'N'), ('Muri', 6, 5, 'N'), ('Belp', 3, 9, 'W'), ('Flughafen Belp', 5, 10, 'N'),
 ('Bahnhof Münsingen', 13, 9, 'W'), ('Wichtrach', 13, 10, 'E'), ('Kiesen', 14, 11, 'N'), ('Toffen', 3, 12, 'W'), ('Seftigen', 5, 16, 'S'), ('Uetendorf', 7, 18, 'W'), ('Heimberg', 15, 14, 'E'),
 ('Bahnhof Thun', 15, 21, 'W'), ('Schifflände Thun', 15, 20, 'E'), ('Schloss Thun', 17, 17, 'N'), ('Hilterfingen', 18, 20, 'E'), ('Schloss Oberhofen', 19, 22, 'S') , ('Gwatt', 15, 24, 'E'), ('Gunten', 21, 24, 'N'), ('Merligen', 24, 25, 'E'),
 ('Beatenbucht', 24, 26, 'S'), ('Beatushöhlen', 26, 26, 'N'), ('Neuhaus', 28, 26, 'S'), ('Einigen', 16, 26, 'S'), ('Bahnhof Spiez', 17, 26, 'S'), ('Schiffstation Spiez', 21, 28, 'E'), ('Faulensee', 23, 30, 'N'), ('Leissigen', 26, 33, 'N'), ('Därligen', 28, 32, 'E'),
 ('Interlaken West', 30, 30, 'N'), ('Interlaken Ost', 35, 29, 'N'), ('Wilderswil', 33, 33, 'S'), ('Flugplatz Interlaken', 35, 33, 'N'),
 ('Mülenen', 19, 34, 'E'), ('Bahnhof Reichenbach', 19, 35, 'W'), ('Flugplatz Reichenbach', 19, 39, 'E'), ('Bahnhof Frutigen', 17, 42, 'W'), ('Tropenhaus Frutigen', 17, 41, 'E'), ('Blausee', 19, 47, 'S') , ('Kandersteg', 22, 48, 'E'), ('Autoverlad Kandersteg', 22, 50, 'W'),
 ('Autoverlad Goppenstein', 26, 56, 'W'), ('Goppenstein', 26, 57, 'E'), ('Hohtenn', 24, 62, 'E'), ('Gampel', 24, 66, 'W'), ('Flugplatz Raron', 29, 67, 'N'), ('Bahnhof Visp', 34, 66, 'N'), ('Visp', 35, 66, 'S'), ('Bahnhof Brig', 38, 63, 'E'), ('Stockalperschloss', 39, 62, 'S')]
def rest(x, y):
    h = (x * 7 + y * 13 + x * y) % 10
    stadt = {(0, 2), (1, 2), (2, 2), (0, 1), (1, 1), (2, 1), (1, 0), (2, 0), (0, 4), (4, 4), (6, 4), (6, 3), (6, 1), (4, 5), (1, 6), (5, 6), (14, 9), (14, 10), (16, 16), (17, 16), (14, 18), (16, 21), (12, 20), (12, 21), (12, 22), (14, 24),
             (30, 25), (32, 28), (31, 29), (34, 29), (35, 26), (34, 26), (18, 26), (17, 25), (33, 67), (34, 67), (35, 67), (36, 66), (39, 63), (39, 64), (40, 63), (39, 65), (16, 40), (15, 41), (15, 42), (23, 48), (23, 49)}
    if (x, y) in stadt: return 'Stadt'
    if y < 20 and x < 26: return ['Wiese', 'Park', 'Wald', 'Wiese', 'Park', 'Wald', 'Wiese', 'Park', 'Wald', 'Wiese'][h]
    tal = (y >= 62) or (x, y) in {(33, 31), (39, 31), (40, 31), (37, 33), (38, 33), (34, 33)}
    if tal: return ['Wiese', 'Park', 'Wald', 'Wiese', 'Park'][h % 5]
    nah = any((x + dx, y + dy) in BELEGT for dx in (-1, 0, 1) for dy in (-1, 0, 1))
    if y < 40 and nah: return ['Wald', 'Wiese', 'Park', 'Wald', 'Berg'][h % 5]
    if nah: return ['Berg', 'Wald', 'Berg', 'Wald', 'Berg'][h % 5]
    return 'Wald' if y < 34 and h < 4 else 'Berg'
def order(a): return ''.join(d for d in 'NESW' if d in a)
def bau():
    """{(ebene,(x,y)): Text}"""
    T, W = {}, {}
    base = {}
    for (eb, net, p) in ARMS: base.setdefault((eb, p), []).append(net)
    for (eb, p), nets in base.items():
      try:
        A = {n: order(ARMS[(eb, n, p)]) for n in nets}; at = {n: ATTR.get((eb, n, p), {}) for n in nets}; n = set(nets)
        if eb == '' and p in SEE: n -= {'water'}; assert not n, ('See', p, n); continue
        if n == {'road'}:
            k = KIND.get((eb, 'road', p), Q); r = f"{k} {A['road']}"
            assert not (eb and eb != 'luft' and len(A['road']) != 2) , (eb, p, A)
        elif n == {'rail'}:
            a, t = A['rail'], at['rail']
            if len(a) == 3:
                assert 'weiche' in t, ('Weiche fehlt', p, a)
                ger = 'NS' if 'N' in a and 'S' in a else 'EW'; ast = [d for d in a if d not in ger][0]
                r = f"Gleis {ger} weiche={t['weiche']} abzweig={t['spitze']}{ast}"
            else:
                if len(a) == 1: a = order({a, OPP[a]})
                assert len(a) == 2, ('Gleis', eb, p, a)
                r = f"Gleis {a}" + (f" bahnhof={t['bahnhof']}" if t.get('bahnhof') else '' if eb or a not in ('NS', 'EW') else ' schnell')
        elif n == {'water'}:
            a, t = A['water'], at['water']
            if 'ende' in t: a = order(set(a) | {t['ende']})
            if len(a) == 1: a = order({a, OPP[a]})
            assert len(a) == 2, ('Wasser', p, a)
            r = f"Wasser {a}" + (f" hafen={t['hafen']}" if t.get('hafen') else '')
        elif n == {'rail', 'water'}:
            assert A['rail'] in ('NS', 'EW') and set(A['rail']).isdisjoint(A['water']), ('Bahnbrücke', p, A)
            r = f"Gleis {A['rail']} brücke"
        elif n == {'rail', 'road'}:
            assert A['rail'] in ('NS', 'EW') and len(A['road']) == 2, ('Übergang', p, A)
            r = f"{KIND.get((eb, 'road', p), Q)} {A['road']} bahn={A['rail']}"
        elif n == {'air'}: 
            r = f"Luft {A['air']} abschnitt={AB[p].replace(' ', '_')}"
        else: raise Exception(('Kreuzung geht nicht', eb, p, A))
        T[(eb, p)] = r
      except Exception as e: FEHLER.append(e.args[0])
    for p, h in SEE.items(): T[('', p)] = 'See' + (f' hafen={h}' if h else '')
    for p, a in PISTE.items(): FLUG.setdefault(p, f'Piste {a}')
    for p, r in FLUG.items():
        if ('', p) in T: FEHLER.append(('Flugplatz belegt', p, T[('', p)]))
        T[('', p)] = r
    return T
FEHLER = []
BELEGT = set()
def kacheln():
    T = bau(); BELEGT.update(p for eb, p in T if eb in ('', 'oben'))
    out = []
    for y in range(ROWS):
        for x in range(COLS):
            t = T.get(('', (x, y)))
            out.append(f"kachel: {x} {y} {t or rest(x, y)}")
    fern = lambda eb, r: 'Fern ' + r if r.split()[0] in ('Gleis', 'Luft') else r
    for (eb, p), r in sorted(T.items()):
        if eb: out.append(f"{eb}: {p[0]} {p[1]} {fern(eb, r)}")
    return out
def ascii():
    T = bau(); z = []
    for y in range(ROWS):
        r = ''
        for x in range(COLS):
            t = T.get(('', (x, y))); c = '.'
            if t:
                w = t.split()[0]; c = {'Gleis': 'G', 'Wasser': '~', 'See': 's', 'Autostrasse': 'A', 'Hauptstrasse': 'H', 'Dorfstrasse': '+', 'Piste': 'P'}.get(w, 'f')
                if 'weiche' in t: c = 'W'
                if 'bahnhof' in t: c = 'B'
                if 'hafen=' in t and w in ('See', 'Wasser'): c = 'h'
                if 'bahn=' in t: c = 'X'
            for e, m in (('tief', 't'), ('unten', 'u')):
                if (e, (x, y)) in T and c == '.': c = m
            if ('oben', (x, y)) in T: c = 'O'
            r += c
        z.append(f'{y:2} {r}')
    return '   ' + ''.join(str(i % 10) for i in range(COLS)) + '\n' + '\n'.join(z)
if __name__ == '__main__': print(ascii()); print(*FEHLER, sep='\n')
