# Echtes Strassennetz einer Stadt auf quadratische Kacheln legen, Knoten für Knoten.
# Einmalig: python -I stadt_netz.py <Ordner mit seg/water/nutz/land/haus/poi.parquet (Overture Maps, OpenStreetMap, ODbL)> → thun-netz.json
# Quartier: AUS=altstadt python -I stadt_netz.py <Ordner, dazu infra.parquet und tags.json (OSM-Angaben pro Weg: Spuren, Velostreifen)> → altstadt-netz.json, eine Kachel = 25 m
# Vorgehen: Knoten = echte Kreuzungen. Zuerst See, Flüsse, Bahn und Autobahn, dann die Strassen von wichtig bis klein. Jede Strasse sucht sich
# einen Weg nahe an ihrer echten Linie, ohne eine andere zu berühren. Kreuzt sie Bahn, Fluss oder Autobahn, gibt es eine Brücke oder einen Übergang.
import collections, heapq, json, math, os, sys
import numpy as np, pyarrow.compute as pc, pyarrow.parquet as pq, shapely, shapely.ops
from shapely.strtree import STRtree
Q = sys.argv[1]
AUS = os.environ.get('AUS', 'thun'); FEIN = AUS == 'altstadt'
T, E0, N0, E1, N1 = (.025, 13.75, -20.9, 15.25, -23.05) if FEIN else (.075, 11.72, -18.3, 16.0, -25.75)      # km ab Bern, eine Kachel = T km
COLS, ROWS = round((E1 - E0) / T), round((N0 - N1) / T)
DIR = {'N': (0, -1), 'E': (1, 0), 'S': (0, 1), 'W': (-1, 0)}; OPP = dict(zip('NESW', 'SWNE'))
def km(P):
    f = (P[:, 1] * 3600 - 169028.66) / 1e4; l = (P[:, 0] * 3600 - 26782.5) / 1e4
    E = 600072.37 + 211455.93 * l - 10938.51 * l * f - .36 * l * f * f - 44.54 * l ** 3
    N = 200147.07 + 308807.95 * f + 3745.25 * l * l + 76.63 * f * f - 194.56 * l * l * f + 119.79 * f ** 3
    return np.c_[(E - 6e5) / 1e3, (N - 2e5) / 1e3]
def lies(f, cols):
    t = pq.read_table(f'{Q}/{f}.parquet', columns=cols + ['bbox', 'geometry']); b = t['bbox'].combine_chunks()
    m = pc.and_(pc.and_(pc.greater(b.field('xmax'), 7.575), pc.less(b.field('xmin'), 7.675)), pc.and_(pc.greater(b.field('ymax'), 46.715), pc.less(b.field('ymin'), 46.80)))
    out = t.filter(m).drop(['bbox']).to_pylist()
    for r in out:
        r['geo'] = shapely.transform(shapely.from_wkb(r.pop('geometry')), km)
        if 'names' in r: r['name'] = (r.pop('names') or {}).get('primary')
    return out
kach = lambda p: (math.floor((p[0] - E0) / T), math.floor((N0 - p[1]) / T))
mitte = lambda k: (E0 + (k[0] + .5) * T, N0 - (k[1] + .5) * T)
innen = lambda k: 0 <= k[0] < COLS and 0 <= k[1] < ROWS
geh = lambda k, d: (k[0] + DIR[d][0], k[1] + DIR[d][1])
FENSTER = shapely.box(E0, N1, E1, N0)
SEG = lies('seg', ['id', 'names', 'subtype', 'class', 'connectors', 'road_flags', 'rail_flags'] + (['subclass', 'sources', 'access_restrictions'] if FEIN else []))
flag = lambda r, w: [tuple(f['between'] or (0, 1)) for f in (r['road_flags'] or r['rail_flags'] or []) if w in (f['values'] or [])]
# ------------------------------------------------------------ Belegung
ARME = collections.defaultdict(set)      # Kachel → Arme (unterste Ebene)
NETZ = {}                                # Kachel → 'see' | 'fluss' | 'bahn' | 'auto' | 'str'
OBEN = {}                                # Kachel → [Netz, Achse, Rang, Art]   (Brücke darüber, Unterführung darunter)
RANG = {}                                # Kachel → kleinster Rang (wichtigste Strasse)
ARMRANG = {}                             # (Kachel, Seite) → Rang
ACHSE = lambda k: ''.join(d for d in 'NESW' if d in ARME[k])
WEGE = []                                # (Name, Rang, [Kacheln])
STAT = collections.Counter()
def suche(start, ziele, linie, netz, frei=1.6, kurve=.5, kreuz=None):
    """Weg von start zu einer der Zielkacheln, möglichst auf der echten Linie. Zustand: Kachel, Richtung, ob gerade eine Kreuzung überquert wird."""
    nah = {}
    def abw(k):
        if k not in nah: nah[k] = linie.distance(shapely.Point(mitte(k))) / T
        return nah[k]
    H = [(0, 0, start, None, False)]; best = {(start, None, False): 0}; vor = {}; n = 0
    while H:
        c, _, k, r, x = heapq.heappop(H)
        if best.get((k, r, x), 9e9) < c: continue
        if k in ziele and not x and (r or start in ziele):
            z = (k, r, x); out = [z]
            while z in vor: z = vor[z]; out.append(z)
            return out[::-1], c
        for d in DIR:
            if r and d == OPP[r]: continue
            if x and d != r: continue
            m = geh(k, d)
            if not innen(m) or abw(m) > frei + 1: continue
            y = False; a = abw(m); w = 1 + 1.6 * max(0, a - .35) ** 2 + (kurve if r and d != r else 0)
            belegt = NETZ.get(m)
            if m in ziele and belegt == netz: pass
            elif m in ziele and (not belegt or belegt == 'see' and netz == 'fluss' or belegt == 'auto' and netz == 'str'): pass
            elif belegt == 'see' and not (FEIN and netz == 'str'): continue
            elif belegt:
                if not x and d in ARME[k] and OPP[d] in ARME[m] and belegt == netz: w += .8      # läuft auf einer bestehenden Strasse mit
                else:
                    ax = ACHSE(m); quer = ax in (('EW', 'WE') if d in 'NS' else ('NS', 'SN')) and m not in OBEN and m not in FEST or FEIN and belegt in ('see', 'bahn') and m not in OBEN and m not in FEST
                    if belegt != netz:
                        if not quer or FEIN and belegt == 'see' and not linie.intersects(seeform): continue
                        y = True; w += 2.2 if not kreuz or kreuz(m, belegt) else 9
                    elif netz == 'str':
                        if quer and kreuz and kreuz(m, belegt) and TIEF: y = True; w += 3
                        else: w += 5                                                             # falsche Kreuzung
                    else: continue
            z = (m, d, y); c2 = c + w
            if c2 < best.get(z, 9e9) - 1e-9: best[z] = c2; vor[z] = (k, r, x); n += 1; heapq.heappush(H, (c2, n, m, d, y))
    return None, 9e9
FEST = set(); TIEF = False
def quer_art():
    out = []; B_ = [r for r in SEG if r['subtype'] == 'rail' and r['class'] == 'standard_gauge' and r['geo'].intersects(FENSTER)]; tr = STRtree([r['geo'] for r in B_])
    for r in SEG:
        if r['subtype'] != 'road' or r['class'] in ('footway', 'steps', 'path', 'cycleway'): continue
        for i in tr.query(r['geo'], predicate='intersects'):
            q = B_[i]; p = r['geo'].intersection(q['geo']).centroid; hat = lambda z, w: any(a - .02 <= z['geo'].project(p, normalized=True) <= b + .02 for a, b in flag(z, w))
            out.append((p.x, p.y, 'brücke' if hat(r, 'is_bridge') or hat(q, 'is_tunnel') else 'unten' if hat(r, 'is_tunnel') or hat(q, 'is_bridge') else 'übergang'))
    return out
QUER = quer_art(); print('Bahnkreuzungen echt', collections.Counter(q[2] for q in QUER))
def art_von(k):
    q = min(QUER, key=lambda q: math.dist(q[:2], mitte(k))); return ('unten' if FEIN and q[2] == 'übergang' and len(ARME[k]) == 2 and ACHSE(k) not in ('NS', 'EW') else q[2]) if NETZ[k] == 'bahn' and math.dist(q[:2], mitte(k)) < (5 if FEIN else 2.5) * T else 'brücke'
def lege(weg, netz, rang, name=None, art=None):
    art = art or (art_von if netz == 'str' else 'brücke'); K = [z[0] for z in weg]
    for i, (k, r, x) in enumerate(weg):
        ein = OPP[r] if r else None; aus = weg[i + 1][1] if i + 1 < len(weg) else None
        if x: OBEN[k] = [netz, 'NS' if r in 'NS' else 'EW', rang, art(k) if callable(art) else art]; STAT[f'{netz} über {NETZ[k]}'] += 1; continue
        if NETZ.get(k) == netz and netz == 'str' and i and i + 1 < len(weg) and not ({ein, aus} & ARME[k]): STAT['falsche Kreuzung'] += 1
        NETZ.setdefault(k, netz)
        for d in (ein, aus):
            if d: ARME[k].add(d); ARMRANG[k, d] = min(rang, ARMRANG.get((k, d), 99))
        RANG[k] = min(rang, RANG.get(k, 99))
    WEGE.append((name, rang, K)); return K
def rand(p):
    k = kach(p); return (min(max(k[0], 0), COLS - 1), min(max(k[1], 0), ROWS - 1))
def aussen(k, p):
    """Arm über den Kartenrand"""
    d = [d for d in DIR if not innen(geh(k, d))]
    if d:
        m = max(d, key=lambda d: (p[0] - mitte(k)[0]) * DIR[d][0] - (p[1] - mitte(k)[1]) * DIR[d][1]); ARME[k].add(m); return m
# ------------------------------------------------------------ Wasser
W = lies('water', ['names', 'subtype', 'class'])
fl = [r['geo'] for r in W if r['geo'].geom_type in ('Polygon', 'MultiPolygon')]
seeform = shapely.union_all([r['geo'] for r in W if r['geo'].geom_type in ('Polygon', 'MultiPolygon') and (FEIN and r['geo'].area > .002 or (r['name'] or '').startswith('Thunersee'))])
print('See', round(seeform.area, 1), 'km² im Ausschnitt', round(seeform.intersection(FENSTER).area, 2))
for x in range(COLS):
    for y in range(ROWS):
        z = shapely.box(E0 + x * T, N0 - (y + 1) * T, E0 + (x + 1) * T, N0 - y * T)
        if seeform.intersection(z).area > .5 * T * T: NETZ[x, y] = 'see'; ARME[x, y] = set('NESW')
def linie(P, schritt):      # ausgedünnte echte Linie
    return [P.interpolate(i * schritt).coords[0] for i in range(int(P.length / schritt) + 1)] + [P.coords[-1]]
# einzelne Uferkacheln oben an der Aare gehören zum Fluss
def flut(k):
    S, o = {k}, [k]
    while o:
        q = o.pop()
        for d in DIR:
            m = geh(q, d)
            if m not in S and NETZ.get(m) == 'see': S.add(m); o.append(m)
    return S
if FEIN:      # schmale Stellen: Kacheln unter der Mittellinie der Aare gehören auch dazu
    for r in W:
        if r['name'] in ('Aare', 'Innere Aare', 'Äussere Aare') and r['geo'].geom_type == 'LineString':
            v = None
            for p in linie(r['geo'], .004):
                k = kach(p); K = [k] + ([(v[0], k[1])] if v and v[0] != k[0] and v[1] != k[1] else []); v = k
                for q in K: innen(q) and (NETZ.setdefault(q, 'see'), ARME[q].update('NESW'))
gross = flut((COLS - 1, ROWS - 1))
if FEIN: gross = {k for k in NETZ if len(flut(k)) > 8}
for k in [k for k in NETZ if k not in gross or not FEIN and mitte(k)[1] > -22.55]: del NETZ[k], ARME[k]
def zug(P, netz, rang, name, an=0, **a):
    """Linienzug durch feste Punkte (km); dazwischen auf der Geraden"""
    L = shapely.LineString(P); s = kach(P[0]); s = s if innen(s) else rand(P[0]); K = [s]
    for p, q in zip(P, P[1:]):
        z = kach(q); z = z if innen(z) else rand(q)
        if z == K[-1]: continue
        zz = {k for k, n in NETZ.items() if an and q == P[-1] and n == netz and k not in OBEN and k not in K and ACHSE(k) in ('NS', 'EW') and math.dist(k, z) < 4} or {z}      # mündet in eine bestehende Linie
        w, c = suche(K[-1], zz, L, netz, **a)
        if not w: print('KEIN WEG', name, p, q, K[-1], z); continue
        K += lege(w, netz, rang, name)[1:]
    if not innen(kach(P[0])): aussen(K[0], P[0])
    if not innen(kach(P[-1])): aussen(K[-1], P[-1])
    return K
if not FEIN:
    AARE = [(11.98, -18.2), (12.09, -18.47), (12.25, -18.84), (12.4, -19.22), (12.55, -19.58), (12.71, -19.95), (12.92, -20.29), (13.19, -20.58), (13.37, -20.94), (13.73, -21.03), (14.04, -21.03)]
    zug(AARE, 'fluss', 0, 'Aare')
    zug([(14.04, -21.03), (14.32, -21.07), (14.56, -21.33), (14.8, -21.52)], 'fluss', 0, 'Innere Aare')
    zug([(14.04, -21.03), (14.27, -21.18), (14.36, -21.38), (14.46, -21.49), (14.62, -21.52), (14.8, -21.52)], 'fluss', 0, 'Äussere Aare')
    zug([(14.8, -21.52), (15.0, -21.95), (15.06, -22.3), (15.18, -22.62)], 'fluss', 0, 'Aare')
    zug([(16.1, -18.72), (15.65, -18.91), (15.3, -19.11), (14.91, -19.17), (14.64, -19.47), (14.27, -19.62), (13.88, -19.65), (13.48, -19.67), (13.1, -19.8), (12.72, -19.69), (12.58, -19.65)], 'fluss', 0, 'Zulg')
# ------------------------------------------------------------ Bahn
if not FEIN:
    B = dict(kurve=.5, frei=1.3)
    zug([(11.6, -19.05), (11.96, -19.44), (12.19, -19.7), (12.42, -19.96), (12.88, -20.49), (13.34, -21.02), (13.66, -21.12), (13.97, -21.23), (14.36, -21.62), (14.605, -21.64), (14.605, -22.07), (14.83, -22.12), (14.85, -22.45),
         (14.72, -22.65), (14.46, -22.88), (14.27, -23.17), (14.21, -23.52), (14.07, -24.2), (13.92, -24.8), (13.83, -25.15), (13.9, -25.5), (14.1, -25.66), (14.35, -25.88)], 'bahn', 0, 'Bern – Thun – Spiez', **B)
    zug([(11.6, -19.76), (11.97, -19.79), (12.2, -19.84), (12.42, -19.96)], 'bahn', 0, 'Gürbetalbahn', an=1, **B)
    zug([(12.89, -18.2), (12.99, -18.77), (13.17, -19.07), (13.34, -19.38), (13.48, -19.81), (13.57, -20.13), (13.67, -20.47), (13.76, -20.79), (13.93, -21.23)], 'bahn', 0, 'Burgdorf – Thun', an=1, **B)
    zug([(13.03, -20.68), (12.72, -20.66), (12.63, -20.98)], 'bahn', 0, 'Anschlussgleis Allmend', **B)
def gleis(K, name):
    """Gleis durch feste Kacheln"""
    w = [(K[0], None, False)]
    for a, b in zip(K, K[1:]):
        d = next(d for d in DIR if (b[0] - a[0]) * DIR[d][0] + (b[1] - a[1]) * DIR[d][1] > 0); k = a
        while k != b: k = geh(k, d); w.append((k, d, False))
    assert all(NETZ.get(z[0]) in ((None, 'bahn', 'see') if FEIN else (None, 'bahn')) for z in w), [(z[0], NETZ.get(z[0])) for z in w]
    if FEIN: w = [(k, r, NETZ.get(k) == 'see') for k, r, _ in w]
    lege(w, 'bahn', 0, name)
if FEIN:      # Gleisfeld als Treppe aus gleichlaufenden Gleisen; Ecken in Kacheln, gerade Stücke dort, wo in echt Strassen darunter durchgehen
    for K, name in [
        ([(0, 8), (5, 8), (5, 11), (9, 11), (9, 17), (13, 17), (13, 20), (17, 20), (17, 22), (21, 22), (21, 28), (25, 28), (25, 30), (32, 30), (32, 41), (36, 41), (36, 44), (40, 44), (40, 48), (42, 48), (42, 53), (44, 53), (44, 64),
          (42, 64), (42, 68), (39, 68), (39, 71), (35, 71), (35, 75), (31, 75), (31, 78), (28, 78), (28, 81), (23, 81), (23, 85)], 'Bern – Thun – Spiez, Gleis 2'),
        ([(0, 9), (4, 9), (4, 12), (8, 12), (8, 18), (12, 18), (12, 21), (16, 21), (16, 23), (20, 23), (20, 29), (24, 29), (24, 31), (31, 31), (31, 42), (35, 42), (35, 45), (39, 45), (39, 49), (41, 49), (41, 54), (43, 54), (43, 63),
          (41, 63), (41, 67), (38, 67), (38, 70), (34, 70), (34, 74), (30, 74), (30, 77), (27, 77), (27, 80), (22, 80), (22, 85)], 'Spiez – Thun – Bern, Gleis 3'),
        ([(2, 0), (2, 7), (6, 7), (6, 10), (10, 10), (10, 16), (14, 16), (14, 19), (18, 19), (18, 21), (22, 21), (22, 27), (26, 27), (26, 29), (33, 29), (33, 41)], 'Burgdorf – Thun, Gleis 1'),
        ([(28, 31), (28, 32), (30, 32), (30, 43), (32, 43), (32, 42)], 'Thun Gleis 4'), ([(26, 30), (26, 31)], 'Gleiswechsel Thun'),
        ([(15, 15), (15, 18), (19, 18), (19, 20), (21, 20)], 'Abstellgleis Güterbahnhof'), ([(45, 51), (45, 61)], 'Abstellgleis Scherzligen')]: gleis(K, name)
    for x, d in ((0, 'W'), (2, 'N')): ARME[(x, 8) if x == 0 else (x, 0)].add(d)
    w = [((29, 33), None, False)] + [((x, 33), 'E', x < 34) for x in range(30, 35)] + [((34, y), 'N', False) for y in (32, 31, 30, 29)]; lege(w, 'str', 2, 'Frutigenstrasse', 'unten')      # Unterführung beim Bahnhof
    ARME[0, 9].add('W'); ARME[23, 85].add('S'); ARME[22, 85].add('S'); FEST |= {k for k, n in NETZ.items() if n == 'bahn' and len(ARME[k]) > 2}
else:
    gleis([(38, 45), (37, 45), (37, 49), (38, 49)], 'Thun Gleis 2')
# ------------------------------------------------------------ Autobahn
A = dict(kurve=.45, frei=1.3)
if not FEIN:
    zug([(12.27, -18.2), (12.42, -18.55), (12.53, -18.85), (12.54, -19.2), (12.3, -19.85), (12.0, -20.4), (11.87, -20.7), (11.87, -21.0), (12.0, -21.3), (12.3, -21.8), (12.47, -22.3), (12.55, -22.8), (12.5, -23.3), (12.4, -23.7),
         (12.42, -24.1), (12.6, -24.6), (12.9, -25.1), (13.1, -25.6), (13.2, -25.9)], 'auto', 1, 'A6', **A)
def rampe(P, name):
    """Einfahrt: von der Autobahnkachel bei P[0] zur Strassenkachel bei P[-1]"""
    a = min((k for k, n in NETZ.items() if n == 'auto' and k not in OBEN and len(ARME[k]) == 2 and ACHSE(k) in ('NS', 'EW')), key=lambda k: math.dist(mitte(k), P[0]))
    b = min((k for k, n in NETZ.items() if n == 'str' and k not in OBEN), key=lambda k: math.dist(mitte(k), P[-1])) if name != 'Zubringer' else kach(P[-1])
    w, c = suche(a, {b}, shapely.LineString([mitte(a)] + P[1:-1] + [mitte(b)]), 'str', frei=2)
    print(name, a, b, c if w else 'KEIN WEG')
    if w and len(w) > 1: lege(w, 'str', 2 if name == 'Zubringer' else 3, name)
    return b
ZUB = None if FEIN else rampe([(12.54, -19.25), (12.7, -19.5), (13.1, -19.7), (13.35, -19.85), (13.48, -20.05)], 'Zubringer')
# ------------------------------------------------------------ Strassen
KL = {'primary': 2, 'secondary': 3, 'tertiary': 4, 'unclassified': 5, 'residential': 6, 'living_street': 7, 'pedestrian': 7, 'service': 8, 'track': 9}
roh = [r for r in SEG if r['subtype'] == 'road' and r['class'] in KL and r['geo'].intersects(FENSTER) and (r['class'] != 'service' or r['name'] or FEIN and r['subclass'] not in ('driveway', 'parking_aisle') and r['geo'].length > 1.6 * T) and (r['class'] != 'track' or r['geo'].length > 2 * T)]
nutz = collections.Counter(c['connector_id'] for r in roh for c in r['connectors'])
# in Kanten zwischen Knoten zerlegen
KANT, PKT = [], {}
for r in roh:
    g = r['geo']; L = g.length; c = sorted(((c['at'], c['connector_id']) for c in r['connectors']))
    c = [q for i, q in enumerate(c) if i in (0, len(c) - 1) or nutz[q[1]] > 1]
    for a, b in zip(c, c[1:]):
        h = shapely.ops.substring(g, a[0], b[0], normalized=True)
        for q, w in (a, 0), (b, -1): PKT[q[1]] = h.coords[w]
        KANT.append([a[1], b[1], h, KL[r['class']], r['name'], (r, a[0], b[0])])
# nahe Knoten (und Kreisel) zu einem zusammenfassen
el = {k: k for k in PKT}
def find(a):
    while el[a] != a: el[a] = el[el[a]]; a = el[a]
    return a
# Kreisel: kleine runde Flächen zwischen den grösseren Strassen
KREIS = set(); rund = [f for f in shapely.ops.polygonize(shapely.union_all([h for a, b, h, k, n, r in KANT if k <= 6])) if f.area < (.0022 if FEIN else .0016) and 4 * math.pi * f.area / f.length ** 2 > .88]
for f in rund:
    q = [k for k in PKT if f.exterior.distance(shapely.Point(PKT[k])) < .003]
    for k in q: el[find(k)] = find(q[0])
    KREIS |= set(q[:1])
for a, b, h, k, n, r in KANT:
    if h.length < .36 * T or 'kreisel' in (n or '').lower() and h.length < T: el[find(a)] = find(b)
for a, b, h, k, n, r in KANT:
    if r[0]['geo'].is_ring and r[0]['geo'].length < (.12 if FEIN else .25) or 'kreisel' in (n or '').lower(): el[find(a)] = find(b); KREIS.add(a)
grp = collections.defaultdict(list)
for k in PKT: grp[find(k)].append(PKT[k])
ORT = {k: tuple(np.mean(v, axis=0)) for k, v in grp.items()}; KREIS = {find(k) for k in KREIS}
nah = lambda p: min(ORT, key=lambda k: math.dist(ORT[k], p))
kn = collections.defaultdict(list); KA = []; doppelt = {}
for a, b, h, k, n, r in KANT:
    a, b = find(a), find(b)
    if a == b: continue
    s = (min(a, b), max(a, b))
    if s in doppelt and abs(doppelt[s] - h.length) < .6 * T: continue
    doppelt[s] = h.length; i = len(KA); KA.append([a, b, h, k, n, r]); kn[a].append(i); kn[b].append(i)
# Sackgassen, die kürzer als eine Kachel sind, haben keinen Platz
print('Kanten', len(KA), 'Knoten', len(kn), 'Kreisel', len(KREIS), 'km', round(sum(k[2].length for k in KA)))
def richt(i, v):
    a, b, h, *_ = KA[i]; c = np.array(h.coords); c = c if a == v else c[::-1]; q = shapely.LineString(c).interpolate(min(.04, h.length)); d = np.array(q.coords[0]) - c[0]; return d / (np.hypot(*d) or 1)
weiter = {}
for v, L in kn.items():
    P = sorted((( -float(richt(i, v) @ richt(j, v)) + (KA[i][4] == KA[j][4] and KA[i][4] is not None) * 1.2 - abs(KA[i][3] - KA[j][3]) * .5), i, j) for x, i in enumerate(L) for j in L[x + 1:])[::-1]; bes = set()
    for w, i, j in P:
        if w > .55 and i not in bes and j not in bes: bes |= {i, j}; weiter[i, v] = j; weiter[j, v] = i
zuege, da = [], set()
for i in range(len(KA)):
    if i in da: continue
    def lauf(i, v):
        out = []
        while (i, v) in weiter and weiter[i, v] not in da: i = weiter[i, v]; da.add(i); v = KA[i][1] if KA[i][0] == v else KA[i][0]; out.append((i, v))
        return out
    da.add(i); a, b = KA[i][:2]; vor_, nach = lauf(i, a), lauf(i, b)
    V = [v for _, v in vor_[::-1]] + [a, b] + [v for _, v in nach]; E = [j for j, _ in vor_[::-1]] + [i] + [j for j, _ in nach]
    zuege.append((min(KA[j][3] for j in E), -sum(KA[j][2].length for j in E), V, E))
zuege.sort(key=lambda z: z[:2]); PLATZ = {}
SPERRLINIEN = {}
def linie_von(E, V):
    c = []
    for j, v in zip(E, V): q = list(KA[j][2].coords); c += q if KA[j][0] == v else q[::-1]
    return shapely.LineString(c) if len(c) > 1 else None
barr = shapely.union_all([r['geo'] for r in SEG if (r['subtype'] == 'rail' and r['class'] == 'standard_gauge' or r['class'] in ('motorway',)) and r['geo'].intersects(FENSTER)] + ([seeform.buffer(-.004)] if FEIN else []) + [r['geo'] for r in W if r['name'] in ('Aare', 'Zulg', 'Innere Aare', 'Äussere Aare') and r['geo'].geom_type == 'LineString'])
shapely.prepare(barr)
def platz(v, eig=()):
    """Kachel für einen Knoten: möglichst die eigene, sonst eine freie daneben auf der richtigen Seite von Bahn, Fluss und Autobahn"""
    if v in PLATZ: return PLATZ[v]
    p = ORT[v]; k0 = kach(p); best = None
    if not innen(k0): return None
    for dx in range(-2, 3):
        for dy in range(-2, 3):
            k = (k0[0] + dx, k0[1] + dy)
            if not innen(k) or NETZ.get(k) not in (None, 'str') : continue
            c = math.dist(mitte(k), p) / T; c = c * c
            if NETZ.get(k) == 'str': c += 1.3
            if k != k0 and barr.intersects(shapely.LineString([p, mitte(k)])): c += 5
            if best is None or c < best[0]: best = (c, k)
    return best and best[1]
if ZUB: PLATZ[nah((13.48, -20.05))] = ZUB
LAGE = []; REST = []
ECHT = {}      # Kachel → [(echte Kanten, Kachel davor, Kachel danach)]
fehl = []; NAMEN = []; gelegt = 0.; ges = 0.
def lege_stueck(V, E):
    global gelegt, ges
    L = linie_von(E, V); rang = max({KA[j][3] for j in E}, key=lambda g: sum(KA[j][2].length for j in E if KA[j][3] == g)); name = collections.Counter(KA[j][4] for j in E).most_common(1)[0][0]
    if L.intersection(FENSTER).length < .5 * T: return
    ges += L.intersection(FENSTER).length
    if rang <= 4 and LAGE:      # Gegenfahrbahn oder Abbiegespur: läuft auf der schon gelegten Strasse mit
        alle = shapely.union_all([l for l, _ in LAGE]).buffer(.024)
        if L.intersection(alle).length > .8 * L.length:
            for v in V:
                if v not in PLATZ:
                    p = shapely.Point(ORT[v]); l, K = min(LAGE, key=lambda q: q[0].distance(p)); PLATZ[v] = min((k for k in K if NETZ.get(k) == 'str' and k not in OBEN), key=lambda k: math.dist(mitte(k), ORT[v]))
            gelegt += L.length; STAT['Gegenfahrbahn'] += 1; return
    a, b = platz(V[0]), platz(V[-1])
    if a is None or b is None: return
    if a == b and L.length < 3.5 * T: gelegt += L.length; [PLATZ.setdefault(v, a) for v in V]; return
    if len(kn[V[0]]) == 1 and L.length < .9 * T or len(kn[V[-1]]) == 1 and L.length < .9 * T: return
    br = [q for j in E for q in [KA[j][2]]]
    w, c = suche(a, {b}, L, 'str', frei=1.5, kreuz=lambda m, n: FEIN and L.intersects(barr) or L.distance(shapely.Point(mitte(m))) < T and barr.distance(shapely.Point(mitte(m))) < 1.3 * T)
    if (not w or c > 3.2 * max(1, L.length / T) + 7) and len(E) > 1:      # in kürzeren Stücken versuchen
        ges -= L.intersection(FENSTER).length; m = len(E) // 2; lege_stueck(V[:m + 1], E[:m]); lege_stueck(V[m:], E[m:]); return
    if not w and L.length < 1: w, c = suche(a, {b}, L, 'str', frei=3)
    if not w or len(w) < 2: fehl.append((name, rang, round(L.length, 2), a, b)); REST.append((L, a, b, rang, name)); return
    if c > 3.2 * max(1, L.length / T) + 7: fehl.append((name, rang, round(L.length, 2), a, b, round(c))); REST.append((L, a, b, rang, name)); return
    NETZ.setdefault(a, 'str'); NETZ.setdefault(b, 'str')
    K = lege(w, 'str', rang, name); WEGE.pop()      # Name pro Kachel: der Name der nächsten echten Strasse
    if FEIN: ECHT.setdefault(K[0], []).append((E, K[0], K[1]))
    nk = [KA[min(E, key=lambda j: KA[j][2].distance(shapely.Point(mitte(k))))][4] for k in K]; i0 = 0
    for i in range(1, len(K) + 1):
        if FEIN and i < len(K): ECHT.setdefault(K[i], []).append((E, K[i - 1], K[min(i + 1, len(K) - 1)]))
        if i == len(K) or nk[i] != nk[i0]: WEGE.append((nk[i0], rang, K[i0:i])); i0 = i
    rang <= 4 and LAGE.append((L, K)); gelegt += L.length; PLATZ.setdefault(V[0], a); PLATZ.setdefault(V[-1], b)
    x = [i for i, z in enumerate(w) if not z[2]]; i0 = 0
    for v in V[1:-1]:
        if v in PLATZ or not x: continue
        p = ORT[v]; i = min((i for i in x if i >= i0), key=lambda i: math.dist(mitte(K[i]), p)); PLATZ[v] = K[i]; i0 = i
def geschnitten(V, E):
    """Teile innerhalb der Karte"""
    T_, v, e = [], [V[0]], []
    for j, w in zip(E, V[1:]):
        if innen(kach(ORT[v[-1]])) and innen(kach(ORT[w])): e.append(j); v.append(w)
        else:
            if e: T_.append((v, e))
            v, e = [w], []
    if e: T_.append((v, e))
    return T_
RAND = []
ramp = 0
for g_, l_, V0, Ea in zuege:
    if g_ > 3 and not ramp and not FEIN:
        ramp = 1
        rampe([(12.5, -19.1), (12.43, -18.97), (12.38, -18.84)], 'Thun Nord West'); rampe([(12.56, -19.0), (12.62, -18.97), (12.68, -18.95)], 'Thun Nord Ost')
        rampe([(12.55, -23.0), (12.62, -23.06), (12.7, -23.1)], 'Thun Süd Ost'); rampe([(12.48, -23.4), (12.42, -23.3), (12.35, -23.2)], 'Thun Süd West')
    # Strasse führt über den Rand hinaus: beim letzten Knoten innen bis zur Randkachel verlängern
    for j, v, w in zip(Ea, V0, V0[1:]):
        iv, iw = innen(kach(ORT[v])), innen(kach(ORT[w]))
        if iv != iw and KA[j][3] <= 5: RAND.append((j, v if iv else w))
    for V, E in geschnitten(V0, Ea):
        i = 0
        while i < len(E):      # an schon gesetzten Kreuzungen teilen
            k = i + 1
            while k < len(E) and V[k] not in PLATZ: k += 1
            lege_stueck(V[i:k + 1], E[i:k]); i = k
for j, v in RAND:
    if v not in PLATZ: continue
    a, b, h, rang, name = KA[j][:5]; g = h.intersection(FENSTER); g = max(getattr(g, 'geoms', [g]), key=lambda q: q.length); q = max((g.coords[0], g.coords[-1]), key=lambda q: math.dist(q, ORT[v])); z = rand(q)
    if NETZ.get(z) not in (None, 'str'): continue
    if z != PLATZ[v]:
        w, c = suche(PLATZ[v], {z}, g, 'str', frei=1.5)
        if not w or c > 40: continue
        lege(w, 'str', rang, name)
    d = aussen(z, q)
    if d: ARMRANG[z, d] = rang; RANG[z] = min(rang, RANG.get(z, 99))
def nachbarn(k, e):
    """Strassenkacheln, zu denen man von k (e = auf der Brücke) fahren kann"""
    for d in (OBEN[k][1] if e else ARME[k]):
        m = geh(k, d)
        if m in OBEN and OBEN[m][0] == 'str' and d in OBEN[m][1]: yield m, True
        elif NETZ.get(m) in ('str', 'auto') and OPP[d] in ARME[m]: yield m, False
def teile():
    rest = {(k, False) for k, n in NETZ.items() if n in ('str', 'auto')} | {(k, True) for k, v in OBEN.items() if v[0] == 'str'}; out = []
    while rest:
        o = [rest.pop()]; S = set(o)
        while o:
            for m in nachbarn(*o.pop()):
                if m not in S: S.add(m); o.append(m); rest.discard(m)
        out.append(S)
    return sorted(out, key=len, reverse=True)
def verbinde(L, a, b, rang, name, frei, grenze):
    w, c = suche(a, b, L, 'str', frei=frei)
    if w and len(w) > 1 and c < grenze: lege(w, 'str', rang, name); return True
print('Teile vorher', [len(t) for t in teile()][:12]); n = 0
for L, a, b, rang, name in sorted(REST, key=lambda r: r[3]):      # Stücke ohne Platz: grösserer Umweg, wenn sie zwei getrennte Teile verbinden
    t = {k: i for i, S in enumerate(teile()) for k, e in S if not e}
    if a in t and b in t and t[a] == t[b]: continue
    n += bool(verbinde(L, a, {b}, rang, name, 5, 70))
kaputt = set()
while True:
    t = [S for S in teile() if not any(k in kaputt for k, _ in S)]
    if len(t) < 2: break
    H = {k for k, e in t[0] if not e and NETZ[k] == 'str'}; S = [k for k, e in t[1] if not e and NETZ[k] == 'str']; ok = False
    for a in sorted(S, key=lambda k: min(math.dist(k, h) for h in H))[:6]:
        b = min(H, key=lambda h: math.dist(a, h)); ok = verbinde(shapely.LineString([mitte(a), mitte(b)]), a, H, RANG[a], None, 4, 25)
        if ok: n += 1; break
    if not ok: kaputt |= {k for k, _ in t[1]}
print('nachträglich verbunden', n, 'Teile', [len(t) for t in teile()])
# Kurze Stücke, für die zwischen ihren gesetzten Kreuzungen kein Platz war: Sie dürfen an einer Nachbarkachel anfangen und enden (nur Quartier).
# Nichts Bestehendes verschiebt sich; gebaut wird nur, wenn das Stück nicht viel länger wird als in echt und höchstens eine andere Strasse kreuzt.
ALSWEG = []      # was auch so nicht passt, wird ein Weg für Velos und Leute zu Fuss, ausser es liegt unter dem verbreiterten Gleisfeld
if FEIN:
    fehl = []
    for L, a, b, rang, name in sorted(REST, key=lambda r: (r[3], -r[0].length)):
        if L.length < T: continue      # weniger als eine Kachel: hat keinen Platz
        def ufer(p, k): return sorted((q for x in range(-4, 5) for y in range(-4, 5) for q in [(kach(p)[0] + x, kach(p)[1] + y)] if NETZ.get(q) == 'str' and q not in OBEN and math.dist(mitte(q), p) < 3.2 * T), key=lambda q: math.dist(mitte(q), p))[:14]
        A_, B_ = ufer(L.coords[0], a), ufer(L.coords[-1], b); gut = None
        for q in A_:
            w, c = suche(q, set(B_) - {q}, L, 'str', frei=1.8, kreuz=lambda m, n: L.intersects(barr))
            if not w: continue
            neu = [z for z in w if z[0] not in NETZ]; fremd = [z for z in w[1:-1] if NETZ.get(z[0]) == 'str' and not z[2]]
            if any(z[2] and NETZ[z[0]] != 'str' for z in w) and not L.intersects(barr): continue      # keine erfundene Brücke
            if not neu or len(fremd) > 1 or len(w) - 1 > 1.8 * L.length / T + 3: continue
            c += 1.5 * (math.dist(mitte(q), L.coords[0]) + math.dist(mitte(w[-1][0]), L.coords[-1])) / T
            if gut is None or c < gut[0]: gut = (c, w)
        if gut: lege(gut[1], 'str', rang, name); gelegt += L.length; STAT['Nachtrag'] += 1; print('  Nachtrag', name, round(L.length, 2), 'km', [z[0] for z in gut[1]])
        else: fehl.append((name, rang, round(L.length, 2), a, b)); sum(NETZ.get(kach(L.interpolate(i / 20, normalized=True).coords[0])) == 'bahn' for i in range(21)) < 8 and ALSWEG.append(L)
for S in teile()[1:]:
    for k, e in S:      # was gar nicht erreichbar ist, weglassen
        if e: OBEN.pop(k, None)
        else: NETZ.pop(k); ARME.pop(k); RANG.pop(k, None)
print('Karte', COLS, ROWS, 'Kacheln', COLS * ROWS, collections.Counter(NETZ.values()), 'oben', len(OBEN)); print(dict(STAT)); print('gelegt km', round(gelegt, 1), 'von', round(ges, 1), 'ohne Weg', len(fehl), round(sum(f[2] for f in fehl), 1), 'km'); print(sorted(fehl, key=lambda f: (f[1], -f[2]))[:25])
# ------------------------------------------------------------ Häuser (pro Viertelkachel) und Landschaft
HA = [r['geo'] for r in lies('haus', ['id'])]; vier = collections.defaultdict(lambda: [0, 0.])
for g in HA:
    a = g.area * 1e6
    if a < 45: continue      # Gartenhaus, Garage
    c = g.centroid; q = (math.floor((c.x - E0) / T * 2), math.floor((N0 - c.y) / T * 2)); vier[q][0] += 1; vier[q][1] = max(vier[q][1], a)
if FEIN:      # Viertelkachel = 12,5 m: jedes Viertel, das ein echtes Haus zu mehr als 40 % bedeckt
    HA = [g for g in HA if g.area * 1e6 > 45]; tr = STRtree(HA)
    for x in range(2 * COLS):
        for y in range(2 * ROWS):
            z = shapely.box(E0 + x * T / 2, N0 - (y + 1) * T / 2, E0 + (x + 1) * T / 2, N0 - y * T / 2); q = [HA[i] for i in tr.query(z, predicate='intersects')]; f = [(g.intersection(z).area, g.area * 1e6) for g in q]
            if sum(a for a, _ in f) > .4 * z.area: vier[x, y] = [1, max(f)[1]]
            elif (x, y) in vier: del vier[x, y]
def art_haus(q):
    n, m = vier.get(q, (0, 0)); return 0 if not n else 3 if m > 450 else 2 if n > 2 else 1      # 1 ein Haus, 2 mehrere, 3 grosses Gebäude
HAUS = [''.join('%02x' % sum(art_haus((2 * x + i, 2 * y + j)) << 2 * (i + 2 * j) for i in (0, 1) for j in (0, 1)) for x in range(COLS)) for y in range(ROWS)]
wald = shapely.union_all([r['geo'] for r in lies('land', ['subtype', 'class']) if r['subtype'] in ('forest', 'tree') and 'Polygon' in r['geo'].geom_type]); park = shapely.union_all([r['geo'] for r in lies('nutz', ['subtype', 'class']) if r['subtype'] in ('park', 'recreation', 'golf', 'cemetery') or r['class'] in ('pitch', 'park', 'garden')])
shapely.prepare(wald); shapely.prepare(park)
BODEN = [''.join('w' if wald.contains(p) else 'p' if park.contains(p) else '.' for x in range(COLS) for p in [shapely.Point(mitte((x, y)))]) for y in range(ROWS)]
print('Häuser', len(HA), 'Wald', sum(z.count('w') for z in BODEN), 'Park', sum(z.count('p') for z in BODEN))
KR = sorted({PLATZ[v] for v in KREIS if v in PLATZ and len(ARME[PLATZ[v]]) > 2 and NETZ.get(PLATZ[v]) == 'str'})
# ------------------------------------------------------------ Quartier: Einbahnen, Spuren, Velostreifen, Übergänge, Ampeln, Haltestellen, Wege, Parkplätze
RECHTS = dict(zip('NESW', 'ESWN')); EXTRA = {}
if FEIN:
    TAGS = json.load(open(f'{Q}/tags.json')); einbahn, tempo, velo, spur, bus = {}, {}, {}, {}, {}
    gerade = lambda k: NETZ.get(k) == 'str' and k not in OBEN and ACHSE(k) in ('NS', 'EW')
    for k, L in ECHT.items():
        if NETZ.get(k) != 'str' or len(ARME[k]) != 2 or len(L) != 1: continue
        E, v, n = L[0]; p = shapely.Point(mitte(k)); nah_ = sorted(E, key=lambda j: KA[j][2].distance(p))
        if v == k or n == k: d = next((d for d in DIR if geh(v, d) == n), None)
        else: d = next(d for d in DIR if geh(k, d) == n)
        if not d: continue
        r, s0, s1 = KA[nah_[0]][5]; g = r['geo']; at = g.project(p, normalized=True); w = next((q['record_id'][1:].split('@')[0] for q in r['sources'] if q['record_id'][0] == 'w' and (q['between'] or (0, 1))[0] <= at <= (q['between'] or (0, 1))[1]), None); t = (TAGS.get(w) or [{}])[0]
        a, b = g.interpolate(max(0, at * g.length - .012)), g.interpolate(min(g.length, at * g.length + .012)); m, o = mitte(v), mitte(n)
        vor = (b.x - a.x) * (o[0] - m[0]) + (b.y - a.y) * (o[1] - m[1]) > 0; e0 = next(x for x in ARME[k] if x != d); hin, her = (d, e0) if vor else (e0, d)      # Fahrtrichtung der echten Linie
        rang = RANG[k]
        for z in r['access_restrictions'] or []:
            c = z['when'] or {}
            if z['access_type'] == 'denied' and c.get('heading') and not c.get('mode') and not c.get('using') and rang > 4: einbahn[k] = hin if c['heading'] == 'backward' else her
        if (t.get('maxspeed') or '').isdigit(): tempo[k] = int(t['maxspeed'])
        if not gerade(k): continue
        lane = lambda s: any(str(t.get(q)) in ('lane', 'opposite_lane') for q in (f'cycleway:{s}', 'cycleway:both', 'cycleway')); S = {RECHTS[hin]} if lane('right') else set()
        if lane('left') and t.get('oneway') != 'yes': S.add(RECHTS[OPP[hin]])
        if t.get('oneway') == 'yes' and rang <= 4 and S: S |= {RECHTS[OPP[hin]]}      # Gegenfahrbahn hat den gleichen Streifen
        if S: velo[k] = ''.join(sorted(S))
        f, b_ = t.get('lanes:forward'), t.get('lanes:backward')
        if rang <= 6 and '2' in (f, b_) and t.get('oneway') != 'yes':
            zwei = hin if f == '2' else her; q = 'forward' if f == '2' else 'backward'
            if 'designated' in t.get(f'psv:lanes:{q}', '') + t.get(f'bus:lanes:{q}', ''): bus[k] = RECHTS[zwei]
            else: spur[k] = [zwei, t.get(f'turn:lanes:{q}', '')]
    # Einbahnen nur dort, wo man danach noch überall hin und weg kommt
    def erreicht(s, rueck):
        S, o = {s}, [s]
        while o:
            q = o.pop()
            for m in nachbarn(*q):
                a, b = (m, q) if rueck else (q, m); d = next(x for x in DIR if geh(a[0], x) == b[0])
                if not a[1] and einbahn.get(a[0], d) != d or not b[1] and einbahn.get(b[0]) == OPP[d] or m in S: continue
                S.add(m); o.append(m)
        return S
    start = next((k, False) for k in sorted(NETZ, key=lambda k: math.dist(mitte(k), (14.61, -21.63))) if NETZ[k] == 'str' and len(ARME[k]) > 2); weg_ = 0
    for _ in range(60):
        gut = erreicht(start, False) & erreicht(start, True); schl = [k for k in einbahn if (k, False) not in gut or any(m not in gut for m in nachbarn(k, False))]
        if len(gut) == sum(map(len, teile())) or not schl: break
        for k in schl: del einbahn[k]; weg_ += 1
    print('Einbahn-Kacheln', len(einbahn), 'weggelassen', weg_, 'Velostreifen', len(velo), 'drei Spuren', len(spur), 'Busspur', len(bus), 'erreichbar', len(gut), 'von', sum(map(len, teile())))
    INF = lies('infra', ['names', 'subtype', 'class', 'source_tags'])
    def auf(p, weit, gut=gerade, besetzt=()):
        K_ = [k for x in range(-3, 4) for y in range(-3, 4) for k in [(kach(p)[0] + x, kach(p)[1] + y)] if gut(k) and k not in besetzt]
        k = min(K_, key=lambda k: math.dist(mitte(k), p), default=None); return k if k and math.dist(mitte(k), p) < weit * T else None
    zebra, ampel, halte, stop = set(), set(), {}, {}
    for r in INF:
        c = r['geo'].centroid; p = (c.x, c.y); t = dict(r['source_tags'] or []); 
        if not innen(kach(p)): continue
        if r['class'] == 'traffic_signals' or r['class'] == 'crossing' and t.get('crossing') == 'traffic_signals': k = auf(p, 2); k and ampel.add(k)
        elif r['class'] == 'crossing' and (t.get('crossing') in ('zebra', 'marked', 'uncontrolled') or t.get('crossing:markings') == 'zebra'): k = auf(p, 1.5) or auf(p, 2.1, besetzt=zebra); k and zebra.add(k)
        elif r['class'] == 'bus_stop': halte.setdefault((t.get('uic_name') or r['name'] or '').replace('Thun, ', '').strip(), []).append(p)
        elif r['class'] == 'stop':
            k = min((k for k in NETZ if NETZ[k] == 'str' and len(ARME[k]) > 2 and k not in KR), key=lambda k: math.dist(mitte(k), p))
            if math.dist(mitte(k), p) < 2.2 * T:
                d = max(ARME[k], key=lambda d: (p[0] - mitte(k)[0]) * DIR[d][0] - (p[1] - mitte(k)[1]) * DIR[d][1]); stop.setdefault(k, set()).add(d)
    HALT = []; k = None; voll = set(zebra) | ampel
    for n, P in halte.items():
        if not n: continue
        for g_ in (4, 6): k = auf(np.mean(P, axis=0), 3, lambda k: gerade(k) and RANG[k] <= g_ and k not in spur and k not in einbahn, voll) if g_ == 4 or not k else k
        if not k:
            for p in P: k = k or auf(p, 2, lambda k: gerade(k) and k not in spur, voll)
        if k: HALT.append([n, *k]); voll.add(k)
    # Fuss- und Velowege: liegen als Linien auf der Karte, Kachel für Kachel
    FW = collections.defaultdict(set); VW = set()
    for r in SEG + [dict(subtype='road', geo=L) | {'class': 'cycleway', 'subclass': None} for L in ALSWEG]:
        if r['subtype'] != 'road' or r['class'] not in ('footway', 'path', 'steps', 'cycleway', 'track') and not (r['class'] == 'service' and r['subclass'] == 'driveway') or r['subclass'] in ('sidewalk', 'crosswalk') or not r['geo'].intersects(FENSTER): continue
        g = r['geo']; n = max(2, int(g.length / .003)); K = []
        for i in range(n + 1):
            k = kach(g.interpolate(i / n, normalized=True).coords[0])
            if K and k != K[-1] and abs(k[0] - K[-1][0]) + abs(k[1] - K[-1][1]) == 2: K.append((k[0], K[-1][1]) if NETZ.get((k[0], K[-1][1])) != 'see' else (K[-1][0], k[1]))
            if not K or k != K[-1]: K.append(k)
        if all(NETZ.get(k) in ('str', 'bahn') for k in K) or len(K) < 2 or r['class'] == 'service' and len(K) < 3: continue
        for a, b in zip(K, K[1:]):
            d = next(d for d in DIR if geh(a, d) == b)
            if innen(a) and innen(b) and not (NETZ.get(a) in ('str', 'bahn') and NETZ.get(b) in ('str', 'bahn')): FW[a].add(d); FW[b].add(OPP[d]); r['class'] == 'cycleway' and VW.update((a, b))
    PARK = {}
    for r in INF:
        if r['class'] != 'parking' or r['geo'].area < .0003: continue
        c = r['geo'].representative_point(); k = kach((c.x, c.y)); K_ = [q for q in ((k[0] + x, k[1] + y) for x in (0, -1, 1) for y in (0, -1, 1)) if innen(q) and q not in NETZ and q not in PARK and r['geo'].distance(shapely.Point(mitte(q))) < .6 * T]
        for q in K_:
            z = [d for d in DIR if NETZ.get(geh(q, d)) == 'str' and geh(q, d) not in OBEN and len(ARME[geh(q, d)]) == 2 and d not in ARME[geh(q, d)] and OPP[d] not in ARME[geh(q, d)]]
            if z: PARK[q] = z[0]; FW.pop(q, None); break
    KM = lambda D: [[*k, v] for k, v in sorted(D.items())]
    EXTRA = dict(einbahn=KM(einbahn), tempo=KM(tempo), velo=KM(velo), spur=KM(spur), bus=KM(bus), zebra=sorted(zebra - ampel), ampel=sorted(ampel), halt=HALT, stop=[[*k, ''.join(sorted(v))] for k, v in sorted(stop.items())],
      fuss=[[*k, ''.join(d for d in 'NESW' if d in v), int(k in VW)] for k, v in sorted(FW.items())], park=KM(PARK))
    print({k: len(v) for k, v in EXTRA.items()}, sorted(ampel))
print('Weichen', [(k, ''.join(ARME[k])) for k, n in NETZ.items() if n == 'bahn' and len(ARME[k]) > 2], 'Enden', [k for k, n in NETZ.items() if n == 'bahn' and len(ARME[k]) < 2])
json.dump(dict(T=T, E0=E0, N0=N0, cols=COLS, rows=ROWS, netz=[[*k, n, ''.join(d for d in 'NESW' if d in ARME[k]), RANG.get(k, 0), {d: ARMRANG[k, d] for d in ARME[k] if (k, d) in ARMRANG}] for k, n in sorted(NETZ.items())], oben=[[*k, *v] for k, v in sorted(OBEN.items())],
  kreisel=KR, haus=HAUS, boden=BODEN, wege=[[n, r, k] for n, r, k in WEGE], **EXTRA), open(os.path.join(os.path.dirname(os.path.abspath(__file__)), f'{AUS}-netz.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
