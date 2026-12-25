# Reale Welt als Wabenkarte: 1 Wabe = 1 km, Norden oben. Alle Punkte stehen als echte Lage in km (Osten, Norden) ab Bern (LV95 2600/1200).
# Wer etwas verschieben will, ändert nur den Punkt; der Weg dazwischen wird gesucht (nur sanfte Kurven, Kreuzungen gerade und als Brücke).
# Lage nach OpenStreetMap (Overture Maps 2026-12-16, ODbL); Seeufer in seen.json.
import heapq, json, math, os
D = os.path.dirname(os.path.abspath(__file__))
# Die leeren Alpen sind gekürzt (Wunsch 25.12.2026): Norden in Wirklichkeit → Norden auf der Karte, dazwischen gleichmässig
KURZ = [(10, 10), (-42, -42), (-49, -46), (-52.5, -49.5), (-62, -54.5), (-67, -59.5), (-69.5, -61.5), (-90, -82)]
def _um(n, i, j):
    for a, b in zip(KURZ, KURZ[1:]):
        if n >= b[i] or b is KURZ[-1]: return a[j] + (n - a[i]) * (b[j] - a[j]) / (b[i] - a[i])
def auf(q): return (q[0], _um(q[1], 0, 1))      # echte km → km auf der Karte
def echt(q): return (q[0], _um(q[1], 1, 0))     # km auf der Karte → echte km
COLS, ROWS, E0, N0, SX = 48, 81, -4.2, 2.2, 45
R6 = 'ABCDFG'                       # Seiten im Uhrzeigersinn: oben rechts, rechts, unten rechts, unten links, links, oben links
DIR = {'A': (1, -1), 'B': (1, 0), 'C': (0, 1), 'D': (-1, 1), 'F': (-1, 0), 'G': (0, -1)}
rot = lambda d, k: R6[(R6.index(d) + k) % 6]
OPP = {d: rot(d, 3) for d in R6}
W32 = math.sqrt(3) / 2
def km(p): return (p[0] + p[1] / 2 - SX + E0, N0 - p[1] * W32)
def spalte(p): return p[0] + p[1] // 2 - SX
def innen(p): return 0 <= spalte(p) < COLS and 0 <= p[1] < ROWS
def geh(p, d, n=1): return (p[0] + DIR[d][0] * n, p[1] + DIR[d][1] * n)
# q: Wabe (zwei ganze Zahlen aus der Karte) oder Punkt in km (Kommazahlen)
def weit(p, q): a, b = km(p), (km(q) if isinstance(q[0], int) else auf(q)); return math.hypot(a[0] - b[0], a[1] - b[1])
def alle(): return [(c - r // 2 + SX, r) for r in range(ROWS) for c in range(COLS)]
ALLE = alle()
def nahe(o, r): o = (float(o[0]), float(o[1])); return sorted((p for p in ALLE if weit(p, o) <= r), key=lambda p: weit(p, o))
FEHLER = []
OCC = {}        # (ebene, hex) -> {net: dict(arms=[…], kind, attr={…})}
SEE = {}        # hex -> See-Name
ORTE_BF = {}    # Name -> Liste der Bahnhofswaben
WEGE = {}       # Name der Linie -> Liste (hex, ein, aus, ebene)
def frei(eb, p): return (eb, p) not in OCC and not (eb == '' and p in SEE)
def kreuzbar(net, p, h):
    """Darf ein neuer Weg in Richtung h gerade über die belegte Wabe p? (Brücke oder Bahnübergang)"""
    o = OCC.get(('', p))
    if not o or p in SEE or len(o) != 1 or ('oben', p) in OCC: return False
    n, t = next(iter(o.items()))
    return len(t['arms']) == 2 and OPP[t['arms'][0]] == t['arms'][1] and h not in t['arms'] and not (set(t['attr']) - {'schnell', 'zwei'})
# ---------- Weg suchen ----------
# Punkte: ('p', E, N, r) Wabe im Umkreis r · ('bf', Name, E, N, n, r) n gerade Waben (Bahnhof) · ('gl2', Name, E, N, r, seite) 5 gerade Waben mit Ausweichgleis
#         ('rand', E, N) Kartenrand · ('an', netz, E, N, r, nach) Anschluss an eine bestehende Linie · ('hex', p, h) feste Wabe in Richtung h
#         ('see', See, E, N) Mündung in den See · ('hafen', Name, E, N) Schiffstation am Fluss
#         zuletzt optional dict(eb='tief') = Ebene des Stücks NACH diesem Punkt
def linie(name, net, pts, kind=None, bue=False, eb0='', attr=None):
    zahl = lambda p: p if p[0] == 'hex' else tuple(float(q) if isinstance(q, int) else tuple(map(float, q)) if isinstance(q, tuple) else q for q in p)
    P = [zahl(tuple(q for q in p if not isinstance(q, dict))) for p in pts]
    X = [next((q for q in p if isinstance(q, dict)), {}) for p in pts]
    eb_nach = [x.get('eb', eb0) for x in X]
    def ort(p): return km(p[1]) if p[0] == 'hex' else auf(lage(p))
    def lage(p): return {'p': lambda: p[1:3], 'bf': lambda: p[2:4], 'gl2': lambda: p[2:4], 'rand': lambda: p[1:3], 'an': lambda: p[2:4], 'see': lambda: p[2:4], 'hafen': lambda: p[2:4]}[p[0]]()
    O = [ort(p) for p in P]
    korridor = {}
    for p in ALLE:
        k = km(p); m = 99
        for a, b in zip(O, O[1:]):
            dx, dy = b[0] - a[0], b[1] - a[1]; l = dx * dx + dy * dy or 1
            t = max(0, min(1, ((k[0] - a[0]) * dx + (k[1] - a[1]) * dy) / l))
            m = min(m, math.hypot(k[0] - a[0] - t * dx, k[1] - a[1] - t * dy))
        if m < 5: korridor[p] = m
    def an_ok(p, d, nach):
        """Darf an der bestehenden Linie bei p in Richtung d (Seite von p) angeschlossen werden?"""
        e = 'luft' if net == 'air' else ''
        o = OCC.get((e, p))
        if not o or set(o) != {net}: return False
        t = o[net]
        if d in t['arms'] or set(t['attr']) - {'schnell', 'zwei', 'abschnitt'}: return False
        if net == 'rail':
            if len(t['arms']) != 2 or OPP[t['arms'][0]] != t['arms'][1]: return False
            s = next((a for a in t['arms'] if R6.index(a) in ((R6.index(d) + 2) % 6, (R6.index(d) + 4) % 6)), None)
            if not s: return False
            if nach and weit(geh(p, s), nach) > weit(geh(p, OPP[s]), nach): return False
        elif len(t['arms']) >= 4: return False
        return True
    def bloecke(p, dirs=R6):
        """[(Waben, Richtung, Kosten)] für Bahnhöfe"""
        n, r = (int(p[4]), p[5]) if p[0] == 'bf' else (1, 1.6) if p[0] == 'hafen' else (5, p[4]); out = []
        for m in nahe(p[2:4], r):
            for d in dirs:
                h = [geh(m, d, k - n // 2) for k in range(n)]
                if not all(innen(q) and frei('', q) for q in h): continue
                c = min(weit(h[n // 2], p[2:4]), weit(h[(n - 1) // 2], p[2:4]))
                if p[0] == 'gl2':
                    s = gleis2(h, d, int(p[5]))
                    if not all(innen(q) and frei('', q) for q in s): continue
                out.append((h, d, c * 2))
        return out
    B = {i: bloecke(p, X[i].get('dirs', R6)) for i, p in enumerate(P) if p[0] in ('bf', 'gl2', 'hafen')}
    BE = {i: {} for i in B}
    for i in B:
        for h, d, c in B[i]: BE[i].setdefault((h[0], d), []).append((h, c))
    Q, best, prev, zaehl = [], {}, {}, 0
    def add(c, st, pr, rec):
        nonlocal zaehl
        if c < best.get(st, 1e9) - 1e-9:
            best[st] = c; prev[st] = (pr, rec); zaehl += 1; heapq.heappush(Q, (c, zaehl, st))
    s = P[0]
    if s[0] == 'rand':
        for p in nahe(s[1:3], 3.2):
            for h in R6:
                if not innen(geh(p, OPP[h])) and frei(eb0, p): add(weit(p, s[1:3]) * 1.5, (1, p, h), None, [])
    elif s[0] == 'see':
        for p in SEE:
            if SEE[p] == s[1] and weit(p, s[2:4]) <= 3:
                for d in R6:
                    if geh(p, d) not in SEE and frei('', geh(p, d)): add(weit(p, s[2:4]) * 1.5, (1, geh(p, d), d), None, [])
    elif s[0] == 'hex': add(0, (1, s[1], s[2]), None, [])
    elif s[0] == 'p':
        for p in nahe(s[1:3], s[3]):
            if frei(eb0, p): add(weit(p, s[1:3]) * 1.5, (1, p, None), None, [])
    elif s[0] == 'an':
        for p in nahe(s[2:4], s[4]):
            for d in R6:
                q = geh(p, d)
                if an_ok(p, d, s[5] if len(s) > 5 else None) and innen(q): add(weit(p, s[2:4]) * 1.5, (1, q, d), None, [('an', p, d)])
    else:
        for h, d, c in B[0]: add(c, (1, geh(h[-1], d), d), None, [('b', 0, h, d)])
    ziel = None
    while Q:
        c, _, st = heapq.heappop(Q)
        if c > best[st] + 1e-9: continue
        i, p, h = st
        if i == len(P): ziel = st; break
        w = P[i]; eb = eb_nach[i - 1]
        # Anschluss am Ende
        if w[0] == 'an' and i == len(P) - 1:
            if h and weit(p, w[2:4]) <= w[4] and an_ok(p, OPP[h], w[5] if len(w) > 5 else None):
                add(c + weit(p, w[2:4]) * 1.5, (len(P), p, h), st, [('an', p, OPP[h])]); continue
        if w[0] == 'see' and i == len(P) - 1 and h and SEE.get(p) == w[1] and weit(p, w[2:4]) <= 3: add(c + weit(p, w[2:4]) * 1.5, (len(P), p, h), st, []); continue
        if not innen(p): continue
        # Bahnhof
        if i in BE:
            for hh, k in BE[i].get((p, h), []):
                if h and all(q in korridor for q in hh): add(c + k + len(hh), (i + 1, geh(hh[-1], h), h), st, [('b', i, hh, h)]) if i < len(P) - 1 else add(c + k, (len(P), hh[-1], h), st, [('b', i, hh, h)])
        if p not in korridor: continue
        fr = frei(eb, p); kr = not fr and eb == '' and h and kreuzbar(net, p, h)
        if not fr and not kr: continue
        # Ende
        if i == len(P) - 1 and fr:
            if w[0] == 'p' and weit(p, w[1:3]) <= w[3]: add(c + weit(p, w[1:3]) * 1.5, (len(P), p, h), st, [('w', p, h, None, eb)])
            if w[0] == 'hex' and p == w[1] and h in (w[2], rot(w[2], 1), rot(w[2], -1)): add(c, (len(P), p, h), st, [('w', p, h, w[2], eb)])
            if w[0] == 'rand' and weit(p, w[1:3]) <= 3.2:
                for x in ([h, rot(h, 1), rot(h, -1)] if h else R6):
                    if not innen(geh(p, x)): add(c + weit(p, w[1:3]) * 1.5, (len(P), p, x), st, [('w', p, h, x, eb)])
        for x in ([h] if kr else R6 if h is None else [h, rot(h, 1), rot(h, -1)]):
            k = 1 + (0 if x == h else 0.2) + (3.5 if kr else 0) + korridor[p] * 0.12
            rec = [('w', p, h, x, 'X' if kr else eb)]
            add(c + k, (i, geh(p, x), x), st, rec)
            if w[0] == 'p' and i < len(P) - 1 and fr and weit(p, w[1:3]) <= w[3]: add(c + k + weit(p, w[1:3]) * 1.5, (i + 1, geh(p, x), x), st, rec)
    if not ziel: FEHLER.append(('kein Weg', name, max((s[0] for s in best), default=0), P[min(max((s[0] for s in best), default=0), len(P) - 1)])); return
    R = []; st = ziel
    while st: pr, rec = prev[st]; R = rec + R; st = pr
    weg = []
    for r in R:
        if r[0] == 'w':
            _, p, h, x, eb = r; weg.append((p, OPP[h] if h else None, x, eb))
        elif r[0] == 'b':
            for q in r[2]: weg.append((q, OPP[r[3]], r[3], ''))
    # eintragen
    for p, e, x, eb in weg:
        arms = [a for a in (e, x) if a]
        T = dict(arms=arms, kind=kind, attr=dict(attr or {}))
        if kind == 'Autostrasse' and x: T['attr']['zwei'] = x
        if eb == 'X':
            o = OCC[('', p)]
            if bue and set(o) == {'rail'}: o[net] = T; continue
            eb = 'oben'
        if (eb, p) in OCC: FEHLER.append(('doppelt', name, p)); continue
        OCC[(eb, p)] = {net: T}
    for r in R:
        if r[0] == 'an':
            e = 'luft' if net == 'air' else ''; t = OCC[(e, r[1])][net]
            if net == 'rail':
                s = next(a for a in t['arms'] if R6.index(a) in ((R6.index(r[2]) + 2) % 6, (R6.index(r[2]) + 4) % 6))
                t['attr'].update(weiche=weiche_name(name), spitze=s, ast=r[2])
            t['arms'].append(r[2])
        if r[0] == 'b':
            w = P[r[1]]; h, d = r[2], r[3]
            if w[0] == 'hafen':
                OCC[('', h[0])][net]['attr']['hafen'] = w[1]; ORTE_BF['Hafen ' + w[1]] = h
            elif w[0] == 'bf':
                if w[1]:                       # ohne Namen: nur gerades Gleis (für eine Weiche)
                    for q in h: OCC[('', q)][net]['attr']['bahnhof'] = w[1]
                    ORTE_BF[w[1]] = h
            else:
                n2 = X[r[1]].get('name2'); s = gleis2(h, d, int(w[5])); a = rot(d, int(w[5])); z = rot(d, -int(w[5]))
                for q in h[1:4]: OCC[('', q)][net]['attr']['bahnhof'] = w[1]
                ORTE_BF[w[1]] = h[1:4]; ORTE_BF[f"{n2} {w[1]}" if n2 else w[1] + ' 2'] = s[1:3]
                OCC[('', h[0])][net]['attr'].update(weiche=weiche_name(w[1]), spitze=OPP[d], ast=a); OCC[('', h[0])][net]['arms'].append(a)
                OCC[('', h[4])][net]['attr'].update(weiche=weiche_name(w[1]), spitze=d, ast=OPP[z]); OCC[('', h[4])][net]['arms'].append(OPP[z])
                for q, ar in zip(s, ([OPP[a], d], [OPP[d], d], [OPP[d], d], [OPP[d], z])): OCC[('', q)] = {net: dict(arms=ar, kind=None, attr={})}
                for q in s[1:3]: OCC[('', q)][net]['attr']['bahnhof'] = X[r[1]].get('name2', w[1])
    WEGE[name] = weg
def gleis2(h, d, seite):
    a = geh(h[0], rot(d, seite)); return [geh(a, d, k) for k in range(4)]
WN = {}
def weiche_name(n):
    b = ''.join(c for c in n if c.isalpha())[0].upper(); WN[b] = WN.get(b, 0) + 1; return f'{b}{WN[b]}'
# ---------- Seen ----------
def im(poly, p):
    x, y = p; r = False
    for (x1, y1), (x2, y2) in zip(poly, poly[1:] + poly[:1]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: r = not r
    return r
def seen():
    for n, poly in json.load(open(os.path.join(D, 'seen.json')))['seen'].items():
        for p in ALLE:
            x, y = echt(km(p)); k = [(x + dx * 0.2, y + dy * 0.2) for dx in range(-2, 3) for dy in range(-2, 3)]
            if sum(im(poly, q) for q in k) >= 12: SEE[p] = n
HAFEN = {}
def hafen(name, E, N):
    """nächste Seewabe mit Ufer"""
    c = [p for p in SEE if any(geh(p, d) not in SEE for d in R6) and p not in HAFEN]
    HAFEN[min(c, key=lambda p: weit(p, (float(E), float(N))))] = name
# ---------- Flugplätze ----------
FLUG, GATE = {}, {}
def flugplatz(name, E, N, d, seite, n=4, gates=(1, 2), label=None):
    """Piste aus n Waben in Richtung d; das Vorfeld liegt auf der Seite (1 rechts, -1 links) zwischen zweiter und dritter Wabe"""
    def lage(m):
        P = [geh(m, d, k - 1) for k in range(n)]
        if n < 3: return P, None, {}
        V = geh(P[1], rot(d, seite)); G = {rot(d, seite * k): geh(V, rot(d, seite * k)) for k in gates}
        return P, V, G
    for m in nahe((E, N), 4):
        P, V, G = lage(m); a = P + ([V] if V else []) + list(G.values())
        if all(innen(q) and frei('', q) for q in a) and not any(geh(q, x) in SEE for q in P for x in R6): break
    else: return FEHLER.append(('Flugplatz', name))
    b = lambda p, t: (FLUG.__setitem__(p, t), OCC.__setitem__(('', p), {'flug': dict(arms=[], kind=None, attr={'fest': 1})}))
    for k, p in enumerate(P):
        t = f'Piste {OPP[d]}{d}' + (f' flughafen={label or name}' if k == 0 else '')
        if V and k == 1: t += f' ausfahrt={rot(d, seite)}'
        if V and k == 2: t += f' ausfahrt={rot(d, 2 * seite)}'
        b(p, t)
    if V: b(V, 'Vorfeld ABCDFG')
    for i, (g, p) in enumerate(G.items()): b(p, f'Gate {OPP[g]} name={name[0]}{i + 1}'); GATE[f'{name} {i + 1}'] = p
    return P
