# Dichtes Netz für die Wabenkarte (Wunsch 25.12.2026: in Tälern und Ortschaften rund 70 % Verkehrswege).
# Welche Waben verbunden werden, sagt die Wirklichkeit: strassen-echt.json nennt jede Wabenkante, die eine echte Strasse überquert.
import collections, heapq, json, os
from waben import *
KIND = {1: 'Hauptstrasse', 2: 'Hauptstrasse', 3: 'Hauptstrasse', 4: 'Dorfstrasse', 5: 'Quartierstrasse', 6: 'Quartierstrasse', 7: 'Kiesweg'}
def bahnen():
    """Weitere echte Bahnlinien"""
    p = lambda e, n, r=1.3, **k: ('p', e, n, r, k) if k else ('p', e, n, r)
    bf = lambda nm, e, n, r=1.8, k=2, **o: ('bf', nm, e, n, k, r, o)
    ger = lambda e, n, r=1.6, k=1, **o: ('bf', '', e, n, k, r, o)
    # Simmentalbahn (BLS): Spiez – Wimmis – Erlenbach – Boltigen
    linie('Simmental', 'rail', [('an', 'rail', 16.4, -28.4, 3, (12, -23)), bf('Wimmis', 13.6, -31), bf('Erlenbach', 8.9, -32.4), bf('Weissenburg', 3, -32.4), bf('Boltigen', -2.6, -35.4), ('rand', -4.6, -38)])
    # Bern – Konolfingen – Langnau und Konolfingen – Thun
    linie('Emmental', 'rail', [('an', 'rail', 6.6, -3.4, 2.6, (2, 1)), bf('Worb', 9.6, -4), bf('Konolfingen', 13.9, -7.8, 2), bf('Zäziwil', 17.1, -5.9), bf('Signau', 21.9, -3.4), bf('Langnau', 26, -1.3), bf('Trubschachen', 31, -3), bf('Escholzmatt', 37.9, -3.9), ('rand', 43.5, -2.6)])
    linie('Konolfingen-Thun', 'rail', [('an', 'rail', 15, -7.2, 3, (20, -4)), bf('Oberdiessbach', 14.8, -12.4), bf('Brenzikofen', 14, -15.2), ('bf', 'Steffisburg', 15.6, -19, 2, 2.4)])
    # Berner Oberland-Bahn und Brünigbahn (in echt Schmalspur)
    linie('Berner Oberland-Bahn', 'rail', [bf('Wilderswil', 34.6, -33.6, 2), bf('Zweilütschinen', 35.3, -36), bf('Lauterbrunnen', 36, -39.4)])
    linie('Grindelwald', 'rail', [('p', 36.6, -35.4, 1.2), bf('Lütschental', 39.1, -35), bf('Burglauenen', 41.4, -35), ('rand', 43.8, -35.6)])
    linie('Brünigbahn', 'rail', [bf('Oberried', 39.8, -22.6, 2.4), ('rand', 43.6, -19.6)])
    # Worblental (RBS) und Matterhorn-Gotthard-Bahn (in echt Schmalspur)
    linie('Worblental', 'rail', [bf('Ostermundigen', 6.4, 1.6), bf('Stettlen', 9.4, .4), ('p', 13, -.6, 1.8)])
    linie('Köniz', 'rail', [('p', -1.6, -2.6, 1.4), bf('Niederscherli', -3.2, -6.4, 1.6), ('rand', -4.8, -8)])
def taeler():
    """Talstrassen, an denen die kleinen Strassen der Seitentäler hängen"""
    st = lambda e, n, r=1.8: ('p', e, n, r); an = lambda e, n, r=3: ('an', 'road', e, n, r)
    H, Q = 'Hauptstrasse', 'Dorfstrasse'
    linie('Simmentalstrasse', 'road', [an(12.8, -29), st(9.4, -31.4), st(3.6, -31.4), st(-1.6, -33.6), ('rand', -4.6, -36.6)], H, bue=True)
    linie('Diemtigtal', 'road', [an(9.4, -31.4), st(8.6, -34.4), st(6.4, -38), ('p', 5.6, -42, 1.4)], Q, bue=True)
    linie('Lauterbrunnental', 'road', [an(33.4, -36), st(34.4, -38), st(35, -41), ('p', 35.6, -44.6, 1.4)], H, bue=True)
    linie('Grindelwaldstrasse', 'road', [an(33.6, -36.6), st(37, -36.6), st(41, -36.4), ('rand', 43.8, -37)], H, bue=True)
    linie('Emmentalstrasse', 'road', [an(9, -4.6), st(13, -6), st(18, -7), st(23, -4.4), st(27, -2.4), st(33, -4.2), ('rand', 43.6, -5)], H, bue=True)
    linie('Schangnau', 'road', [an(30, -4), st(30, -9), st(33.6, -14), ('p', 37, -17, 1.6)], Q, bue=True)
    linie('Rhone Nord', 'road', [('rand', -4, -70.4), st(4, -70.2), st(12, -70), st(18, -70.2), an(23.4, -70.4)], Q, bue=True)
    linie('Leukerbad', 'road', [an(15, -70, 3.4), st(14.6, -67), ('p', 13.4, -63, 1.6)], Q, bue=True)
    linie('Kandersteg Süd', 'road', [an(20, -47), st(21.8, -52), ('p', 21.6, -55, 1.6)], Q, bue=True)
    linie('Lötschental hinten', 'road', [an(25.8, -64), st(28.6, -61), ('p', 32.4, -58.6, 1.8)], Q, bue=True)
    linie('Brig Nord', 'road', [an(24.6, -70.8), st(28, -69.6), st(33, -70), st(38, -70), ('rand', 43.6, -68.4)], Q, bue=True)
def strassen(ort=(), orte=()):
    imort = lambda p: any(weit(p, (float(a), float(b))) <= r + .6 for _, a, b, r in ort)
    J = json.load(open(os.path.join(D, 'strassen-echt.json')))
    R = {}
    for x, y, d, r in J['kanten']: R[((x, y), d)] = r; R[(geh((x, y), d), OPP[d])] = r
    LG = {(x, y): l for x, y, l in J['laenge']}
    road = lambda p: (OCC.get(('', p)) or {}).get('road') if len(OCC.get(('', p)) or {}) == 1 else None
    leer = lambda p: innen(p) and p not in SEE and ('', p) not in OCC and p not in SPERR
    winkel = lambda a, b: min((R6.index(a) - R6.index(b)) % 6, (R6.index(b) - R6.index(a)) % 6)
    def darf(p, d):
        """Kann an p auf der Seite d eine Strasse anschliessen?"""
        if leer(p): return True
        t = road(p)
        if not t or ('oben', p) in OCC or d in t['arms'] or len(t['arms']) >= 4 or set(t['attr']) - {'zwei', 'neu'}: return False
        if t['kind'] == 'Autostrasse': return False          # Anschlüsse nur, wo sie von Hand gesetzt sind
        return True
    def schritte(p):
        """(Nachbar, Seite, Kosten, Wabe der Brücke) – auch gerade über Fluss oder Bahn"""
        for d in R6:
            if not darf(p, d): continue
            q = geh(p, d); r = R.get((p, d))
            t = road(p); eng = t and any(winkel(a, d) == 1 for a in t['arms'])
            k = 1.2 if eng else 0
            if not r and LG.get(p, 0) >= .3 and LG.get(q, 0) >= .3: r = 9      # Waben liegen bis 1 km daneben: auch zwischen zwei Waben mit echter Strasse
            if r and darf(q, OPP[d]): yield q, d, r + k, None
            elif innen(q) and kreuzbar('road', q, d) and 'neu' not in next(iter(OCC[('', q)].values()))['attr']:
                z = geh(q, d); n = next(iter(OCC[('', q)]))
                if (n != 'road' or road(q)['kind'] == 'Autostrasse') and innen(z) and darf(z, OPP[d]) and (R.get((p, d)) or R.get((q, d))): yield z, d, (r or 7) + k + 3, q
    def kante(p, d, q, b, rang):
        for a, s in ((p, d), (q, OPP[d])):
            t = road(a)
            if t: t['arms'].append(s); t['kind'] = min(t['kind'], KIND[rang], key=ORD.index) if t['attr'].get('neu') else t['kind']
            else: OCC[('', a)] = {'road': dict(arms=[s], kind=KIND[rang], attr={'neu': 1})}
        if b: OCC[('oben', b)] = {'road': dict(arms=[OPP[d], d], kind=KIND[rang], attr={'neu': 1})}
    ORD = ['Autostrasse', 'Hauptstrasse', 'Dorfstrasse', 'Quartierstrasse', 'Kiesweg']
    # 1. vom bestehenden Netz aus wachsen, wichtige Strassen zuerst; so hängt alles zusammen
    Q, n = [], 0
    def rein(p):
        nonlocal n
        for q, d, k, b in schritte(p): n += 1; heapq.heappush(Q, (k, n, p, d, q, b))
    for (eb, p), t in list(OCC.items()):
        if not eb and 'road' in t: rein(p)
    genug = lambda p: LG.get(p, 0) >= .3
    while Q:
        k, _, p, d, q, b = heapq.heappop(Q)
        if not leer(q) or not genug(q): continue
        neu = next((s for s in schritte(p) if s[1] == d and s[0] == q), None)
        if not neu: continue
        if neu[2] > k + 1e-9: n += 1; heapq.heappush(Q, (neu[2], n, p, d, q, b)); continue
        kante(p, d, q, neu[3], R.get((p, d), R.get((geh(p, d), d), 7))); rein(q)
    # spitze Ecke: nur gut, wenn die Kreuzung auch eine gerade Durchfahrt hat
    def spitz(A, d): B = A + [d]; return any(winkel(a, d) == 1 for a in A) and not any(OPP[a] in B for a in B)
    # 2. Sackgassen, die in Wirklichkeit weitergehen, verbinden; danach wichtige Strassen zu Runden schliessen
    def grad(p): t = road(p); return len(t['arms']) if t else 0
    neue = [p for (eb, p), t in OCC.items() if not eb and 'road' in t]
    for runde in (1, 3, 2):
        for p in sorted(neue):
            if runde != 2 and grad(p) != 1: continue
            for q, d, k, b in sorted(schritte(p)):
                if leer(q) or grad(p) > ((3 if imort(p) else 2) if runde == 2 else 1) or grad(q) > ((3 if imort(q) else 2) if runde == 2 else 3): continue
                if runde == 2 and R.get((p, d), 9) > (6 if imort(p) else 4): continue
                t, u = road(p), road(q)
                if not b and {geh(p, a) for a in t['arms']} & {geh(q, a) for a in u['arms']}: continue      # keine Mini-Dreiecke
                if runde != 3 and (spitz(t['arms'], d) or spitz(u['arms'], OPP[d])): continue
                kante(p, d, q, b, R.get((p, d), R.get((geh(p, d), d), 7)))
    # 3. Umwege: Nachbarn mit echter Verbindung, die auf der Karte weit auseinander liegen, direkt verbinden
    def nachbarn(p):
        t = road(p)
        for d in (t or {}).get('arms', []):
            q = geh(p, d)
            if road(q) and OPP[d] in road(q)['arms']: yield q
            elif 'road' in (OCC.get(('oben', q)) or OCC.get(('', q)) or {}): yield geh(q, d)      # Brücke, Bahnübergang
    def nah(p, z, m):
        S, F = {p}, [p]
        for _ in range(m):
            F = [q for f in F for q in nachbarn(f) if q not in S and (S.add(q) or True)]
            if z in S: return True
        return False
    for m in (16, 9, 6):
        for r, p, q, d, b in sorted((R.get((p, d), 7), p, q, d, b) for p in sorted(neue) for q, d, k, b in schritte(p) if road(q)):
            if not darf(p, d) or not darf(q, OPP[d]) or (b and ('oben', b) in OCC) or grad(p) > 3 or grad(q) > 3: continue
            if spitz(road(p)['arms'], d) or spitz(road(q)['arms'], OPP[d]) or nah(p, q, m): continue
            kante(p, d, q, b, R.get((p, d), R.get((geh(p, d), d), 7)))
    # bei den Ortschaften sind auch die kleinen Wege richtige Strassen, breit genug für Bus und Lastwagen
    for (eb, p), t in OCC.items():
        x = t.get('road')
        if x and x['kind'] == 'Kiesweg' and any(weit(p, o) <= 2.6 for o in orte): x['kind'] = 'Quartierstrasse'
    for t in OCC.values():
        for x in t.values(): x['attr'].pop('neu', None)
SPERR = set()
