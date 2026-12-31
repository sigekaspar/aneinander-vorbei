# Echte Linien einer Region klein verpacken (für die Testdatei «Atlas», siehe README.md in diesem Ordner):
#   python3 -I tools/atlas/linien.py <Ordner mit seg/water/land/nutz/haus.parquet> <Ziel.bin> xmin ymin xmax ymax
# Quelle: Overture Maps (OpenStreetMap, ODbL). Gespeichert wird in Metern ab der Ecke unten links, nicht in Kacheln:
# Kachelgrösse und Form (Quadrat, Wabe) entstehen erst auf dem Gerät (kern.js).
import collections, json, math, sys, zlib
import numpy as np, pyarrow.parquet as pq, shapely, shapely.ops
O, ZIEL = sys.argv[1:3]; BOX = tuple(map(float, sys.argv[3:7]))
def lv(P):      # WGS84 → Schweizer Landeskoordinaten in m
    f = (P[:, 1] * 3600 - 169028.66) / 1e4; l = (P[:, 0] * 3600 - 26782.5) / 1e4
    return np.c_[2600072.37 + 211455.93 * l - 10938.51 * l * f - .36 * l * f * f - 44.54 * l ** 3, 1200147.07 + 308807.95 * f + 3745.25 * l * l + 76.63 * f * f - 194.56 * l * l * f + 119.79 * f ** 3]
ecken = lv(np.array([(BOX[i], BOX[j]) for i in (0, 2) for j in (1, 3)])); X0, Y0 = np.floor(ecken.min(0)); X1, Y1 = np.ceil(ecken.max(0)); FENSTER = shapely.box(0, 0, X1 - X0, Y1 - Y0)
BR, HO = int(X1 - X0), int(Y1 - Y0)
geo = lambda b: shapely.transform(shapely.from_wkb(b), lambda P: (lv(P) - [X0, Y0]) * [1, -1] + [0, HO])      # y nach unten, wie auf der Karte
lies = lambda f: pq.read_table(f'{O}/{f}.parquet').to_pylist()
class Bytes:
    def __init__(s): s.b = bytearray()
    def u(s, n):
        n = int(n); assert n >= 0
        while n > 127: s.b.append(n & 127 | 128); n >>= 7
        s.b.append(n)
    def i(s, n): n = int(n); s.u(2 * n if n >= 0 else -2 * n - 1)
zelle = lambda x, y: (int(y) // 500, int(x) // 500)
# ---------------------------------------------------------------- Strassen, Wege, Gleise
KL = dict(motorway=0, trunk=0, primary=1, secondary=1, tertiary=2, unclassified=3, residential=3, living_street=4, pedestrian=4, service=4, track=5, footway=6, path=6, cycleway=6, steps=6, bridleway=6)
def klasse(r):
    if r['subtype'] == 'rail': # auch Schmalspur (Interlaken) und Standseilbahnen (Niesen, Beatenberg, Harder), aber keine Schräglifte und Hallengleise
        if r['class'] not in ('standard_gauge', 'narrow_gauge', 'funicular'): return None
        if r['class'] == 'funicular' and not ((r['names'] or {}).get('primary') or r['geometry'] and shapely.from_wkb(r['geometry']).length * 9e4 > 80): return None
        if r['class'] == 'funicular' and 'Lift' in ((r['names'] or {}).get('primary') or ''): return None
        return 7 if r['class'] == 'standard_gauge' or not any('is_covered' in (f['values'] or []) and (f['between'] or (0, 1))[1] - (f['between'] or (0, 1))[0] > .6 for f in r['rail_flags'] or []) else None
    if r['subtype'] != 'road' or r['subclass'] in ('driveway', 'parking_aisle', 'sidewalk', 'crosswalk'): return None
    return KL.get(r['class'])
SEG = [(r, k) for r in lies('seg') if (k := klasse(r)) is not None]; nutz = collections.Counter(c['connector_id'] for r, _ in SEG for c in r['connectors'])
NAMEN = ['']; NR = {'': 0}; kanten = []
for r, k in SEG:
    g = geo(r['geometry'])
    if not g.intersects(FENSTER): continue
    n = ((r['names'] or {}).get('primary') or '')
    if n not in NR: NR[n] = len(NAMEN); NAMEN.append(n)
    eb = [(*(f['between'] or (0, 1)), 1 if 'is_bridge' in f['values'] else 2) for f in (r['road_flags'] or r['rail_flags'] or []) if f['values'] and ('is_bridge' in f['values'] or 'is_tunnel' in f['values'])]
    ein = 0
    for z in r['access_restrictions'] or []:
        c = z['when'] or {}
        if z['access_type'] == 'denied' and c.get('heading') and not c.get('mode') and not c.get('using'): ein = 1 if c['heading'] == 'backward' else 2
    at = sorted({(c['at'], c['connector_id']) for c in r['connectors'] if c['at'] in (0, 1) or nutz[c['connector_id']] > 1}); at = [a for a, _ in at]
    for a, b in zip(at, at[1:]):
        if b - a < 1e-9: continue
        h = shapely.ops.substring(g, a, b, normalized=True)
        if h.geom_type != 'LineString' or not h.intersects(FENSTER) or h.length < .5: continue
        L = h.length; e = [(max(0, (p - a) / (b - a)) * L, min(1, (q - a) / (b - a)) * L, w) for p, q, w in eb if q > a and p < b]
        c = np.round(np.array(h.simplify(1.2).coords)).astype(int)
        if ein == 2: c = c[::-1]; e = [(L - q, L - p, w) for p, q, w in e]
        kanten.append((k, int(ein > 0), NR[n], e, c))
# ---------------------------------------------------------------- Linien, die dicht nebeneinander laufen (Gegenfahrbahn, zweites Gleis, Gehweg), zu einer zusammenlegen.
# Sonst verhaken sie sich auf den Kacheln zu einem Gitter. Wer wegfällt, übergibt seine Anschlüsse an die Linie daneben.
def zusammenlegen(kanten):
    laenge = lambda c: float(np.hypot(*np.diff(c, axis=0).T).sum()); Z = 16; netz = collections.defaultdict(list); behalten = []; um = {}; schnitt = collections.defaultdict(set); weg = 0
    def proben(c):
        l = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]; q = np.linspace(0, l[-1], max(2, int(l[-1] / 5) + 1)); P = np.c_[np.interp(q, l, c[:, 0]), np.interp(q, l, c[:, 1])]; j = np.clip(np.searchsorted(l, q, 'right') - 1, 0, len(c) - 2); d = c[j + 1] - c[j]; return P, d / np.maximum(1e-9, np.hypot(*d.T))[:, None], q
    def nah(p, r, bahn, d=None):
        b = None; bd = r; x, y = int(p[0] // Z), int(p[1] // Z); n = int(r // Z) + 1
        for i in range(x - n, x + n + 1):
            for j in range(y - n, y + n + 1):
                for (a, u, v, s, dx, dy) in netz.get((i, j, bahn), ()):
                    t = math.hypot(u - p[0], v - p[1])
                    if t < bd and (d is None or abs(dx * d[0] + dy * d[1]) > .8 and abs((u - p[0]) * dx + (v - p[1]) * dy) < 3.2): bd = t; b = (a, s, dx, dy, t)      # wirklich daneben, nicht dahinter
        return b
    for q in sorted(kanten, key=lambda q: (q[0], q[1], -laenge(q[4]))):
        if q[0] == 7: behalten.append(list(q)); continue      # Gleise: siehe buendeln()
        k, ein, n, e, c = q; bahn = k == 7; r = 19 if bahn else 9 if k == 6 else 36 if k == 0 else 14; P, d, s = proben(c); T = [nah(a, r, bahn, b) for a, b in zip(P, d)]; L = laenge(c)
        A = [nah(z, 45 if k == 0 else 26, bahn) for z in (tuple(c[0]), tuple(c[-1]))]
        if L > 8 and all(A) and sum(t is not None for t in T) > .75 * len(T) and sum(t is not None and t[4] > 1.2 for t in T) > .5 * len(T) and not any(w for *_, w in e if k == 6):
            weg += 1; gegen = collections.Counter(t[0] for t, b in zip(T, d) if t and t[2] * b[0] + t[3] * b[1] < 0)
            for a, m in gegen.items():
                if m > 2 and k < 6: behalten[a][1] = 0      # Gegenrichtung: die verbleibende Linie gilt in beide Richtungen
            for z in (tuple(c[0]), tuple(c[-1])):
                if z not in um: um[z] = A[z == tuple(c[-1])][:2]
            continue
        a = len(behalten); behalten.append(list(q))
        for (x, y), (dx, dy), t in zip(P, d, s): netz[int(x // Z), int(y // Z), bahn].append((a, x, y, t, dx, dy))
    ends = {z for q in behalten for z in (tuple(q[4][0]), tuple(q[4][-1]))}; ziel = {}
    for z, (a, s) in um.items():
        c = behalten[a][4]; L = laenge(c); i, j = tuple(c[0]), tuple(c[-1])
        if z in (i, j) or z not in ends: continue
        if s < 6: ziel[z] = i
        elif s > L - 6: ziel[z] = j
        else: g = shapely.LineString(c).interpolate(s); ziel[z] = (round(g.x), round(g.y)); schnitt[a].add(s)
    def end(z):
        for _ in range(5):
            if z not in ziel or ziel[z] == z: break
            z = ziel[z]
        return z
    out = []
    for a, (k, ein, n, e, c) in enumerate(behalten):
        L = laenge(c); S_ = [0, *sorted(schnitt[a]), L]
        for s, t in zip(S_, S_[1:]):
            g = shapely.ops.substring(shapely.LineString(c), s, t) if len(S_) > 2 else None; h = np.round(np.array(g.coords)).astype(int) if g is not None else c.copy()
            if len(h) < 2: continue
            h[0] = end(tuple(h[0])); h[-1] = end(tuple(h[-1]))
            if tuple(h[0]) == tuple(h[-1]) and laenge(h) < 40: continue
            out.append((k, ein, n, [(max(0, p - s), min(t, q) - s, w) for p, q, w in e if q > s and p < t], h))
    # Inseln ohne Verbindung zum grossen Netz (nur Fahrstrassen) weglassen
    el = {}
    def f(x):
        el.setdefault(x, x)
        while el[x] != x: el[x] = el[el[x]]; x = el[x]
        return x
    for k, *_, c in out:
        if k < 7: el[f(tuple(c[0]))] = f(tuple(c[-1]))
    gross = collections.Counter(f(tuple(c[0])) for k, *_, c in out if k < 7).most_common(1)[0][0]; rest = [q for q in out if q[0] > 5 or f(tuple(q[4][0])) == gross]
    print('zusammengelegt', weg, 'von', len(kanten), 'ohne Anschluss weg', len(out) - len(rest)); return rest
# ---------------------------------------------------------------- Gleise: Alles, was nebeneinander läuft, wird ein Band mit 1 bis 4 Gleisen.
# Zuerst lange durchgehende Züge bilden, die längsten zuerst. Wer näher als 45 m daneben liegt, zählt nur noch als weiteres Gleis;
# wer wirklich abzweigt, beginnt auf dem Band. Die Zahl der Gleise steht wie Brücke und Tunnel als Abschnitt bei der Linie: 3, 4, 5 = zwei, drei, vier Gleise.
def buendeln(kanten):
    laenge = lambda c: float(np.hypot(*np.diff(c, axis=0).T).sum()); offen = [q for q in kanten if q[0] == 7]; an = collections.defaultdict(list); W, NAH, AB = 5, 45, 18
    for i, q in enumerate(offen):
        for ende in (0, 1): an[tuple(q[4][-ende])].append((i, ende))
    def ri(i, ende):      # Richtung vom Knoten weg
        c = offen[i][4]; c = c if ende == 0 else c[::-1]; j = min(len(c) - 1, next((j for j in range(1, len(c)) if np.hypot(*(c[j] - c[0])) > 12), len(c) - 1)); d = (c[j] - c[0]).astype(float); return d / max(1e-9, np.hypot(*d))
    weiter = {}
    for l in an.values():
        for w, a, b in sorted((float(ri(*a) @ ri(*b)), a, b) for i, a in enumerate(l) for b in l[i + 1:] if a[0] != b[0]):
            if w < -.9 and a not in weiter and b not in weiter: weiter[a] = b; weiter[b] = a
    fertig = set(); zuege = []
    for i in range(len(offen)):
        if i in fertig: continue
        a = (i, 0); da = {i}
        while a in weiter and weiter[a][0] not in da: j, e = weiter[a]; a = (j, 1 - e); da.add(j)
        c = None; eb = []; s = 0
        while True:
            j, e = a; fertig.add(j); q = offen[j]; L = laenge(q[4]); eb += [(s + (u if e == 0 else L - v), s + (v if e == 0 else L - u), w) for u, v, w in q[3]]; s += L
            h = q[4] if e == 0 else q[4][::-1]; c = h if c is None else np.r_[c, h[1:]]; a = weiter.get((j, 1 - e))
            if a is None or a[0] in fertig: break
        zuege.append((offen[i][2], eb, c))
    Z = 50; netz = collections.defaultdict(list); band = []; zahl = []
    def nah(p, d):
        b = None; bd = NAH; x, y = int(p[0] // Z), int(p[1] // Z)
        for i in range(x - 1, x + 2):
            for j in range(y - 1, y + 2):
                for a, k, u, v, dx, dy in netz.get((i, j), ()):
                    t = math.hypot(u - p[0], v - p[1])
                    if t < bd and abs(dx * d[0] + dy * d[1]) > .8: bd = t; b = (a, k, t)
        return b
    def proben(c):
        l = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]; q = np.arange(0, l[-1] + W, W).clip(0, l[-1]); P = np.c_[np.interp(q, l, c[:, 0]), np.interp(q, l, c[:, 1])]; a = np.clip(np.arange(len(q)) - 2, 0, None); b = np.clip(np.arange(len(q)) + 2, None, len(q) - 1); d = P[b] - P[a]; return P, d / np.maximum(1e-9, np.hypot(*d.T))[:, None], q
    def laeufe(B):
        r = []; i = 0
        while i < len(B):
            j = i
            while j < len(B) and B[j] == B[i]: j += 1
            r.append([i, j, B[i]]); i = j
        return r
    for n, eb, c in sorted(zuege, key=lambda z: -laenge(z[2])):
        P, d, q = proben(c); T = [nah(a, b) for a, b in zip(P, d)]; frei = [t is None for t in T]
        for wert, kurz in ((True, 80), (False, 60)):      # kurze Lücken schliessen, kurze Begegnungen (Kreuzung) nicht zählen
            for i, j, w in laeufe(frei):
                if w == wert and (j - i) * W < kurz and (i or j < len(frei)): frei[i:j] = [not wert] * (j - i)
        for i, j, w in laeufe(frei):
            if not w: continue
            a, b = i, j - 1
            if (j - i) * W < 120 and any(T): frei[i:j] = [False] * (j - i); continue      # kurze Stumpen
            while a > 0 and T[a - 1] and T[a - 1][2] > AB: a -= 1
            while b < len(T) - 1 and T[b + 1] and T[b + 1][2] > AB: b += 1
            frei[a:b + 1] = [True] * (b + 1 - a); h = np.array(shapely.ops.substring(shapely.LineString(c), q[a], q[b]).coords) if b > a else None
            if h is None: continue
            vorn = a > 0 and T[a - 1]; hinten = b < len(T) - 1 and T[b + 1]; an_ = lambda t: band[t[0]][3][t[1]]
            if vorn: h = np.r_[[an_(vorn)], h]
            if hinten: h = np.r_[h, [an_(hinten)]]
            m = len(band); band.append([n, [(max(u, q[a]) - q[a], min(v, q[b]) - q[a], w) for u, v, w in eb if v > q[a] and u < q[b]], h, None]); PP, dd, _ = proben(h); band[m][3] = PP; zahl.append(np.ones(len(PP), int))
            for k, (u, v) in enumerate(zip(PP, dd)): netz[int(u[0] // Z), int(u[1] // Z)].append((m, k, *u, *v))
        for a in {t[0] for t, w in zip(T, frei) if t and not w}:
            k = sorted(t[1] for t, w in zip(T, frei) if t and not w and t[0] == a); D_ = np.zeros(len(zahl[a]), bool)
            for u, v in zip(k, k[1:]):
                if v - u < 16: D_[u:v + 1] = True
            zahl[a] += D_
    out = []
    for (n, eb, c, _), z in zip(band, zahl):
        z = z.clip(1, 4)
        for _ in range(6):      # ruhige Übergänge: kein Wechsel unter 80 m
            for i, j, w in sorted(laeufe(z), key=lambda l: l[1] - l[0]):
                if (j - i) * W < 80 and (i or j < len(z)): v = [z[k] for k in (i - 1, j) if 0 <= k < len(z)]; z[i:j] = min(v, key=lambda x: abs(x - w)); break
        out.append((7, 0, n, [*eb, *((i * W, j * W, 1 + w) for i, j, w in laeufe(z) if w > 1)], np.round(np.array(shapely.LineString(c).simplify(1.2).coords)).astype(int)))
    # Ein kurzes Stück kann zwischen zwei Bändern wegfallen (vor Spiez): Enden, die sich auf höchstens 200 m ansehen, wieder verbinden
    def raus(c, e): c = c if e else c[::-1]; d = (c[-1] - c[max(0, len(c) - 3)]).astype(float); return c[-1], d / max(1e-9, np.hypot(*d))
    for i in range(len(out)):
        for j in range(len(out)):
            for e in (0, 1):
                for g in (0, 1):
                    if i >= j: continue
                    (p1, d1), (p2, d2) = raus(out[i][4], e), raus(out[j][4], g); v = (p2 - p1).astype(float); l = np.hypot(*v)
                    if not 1 < l < 200 or d1 @ v / l < .85 or d2 @ -v / l < .85: continue
                    if any(0 < shapely.LineString(q[4]).distance(shapely.Point(*x)) < 1.5 or tuple(x) in (tuple(q[4][0]), tuple(q[4][-1])) for x in (p1, p2) for m, q in enumerate(out) if m not in (i, j)) and l > 130: continue
                    k, o, n, eb, c = out[i]; print('  Lücke geschlossen:', round(l), 'm bei', p1); c = np.r_[c, [p2]] if e else np.r_[[p2], c]
                    out[i] = (k, o, n, eb if e else [(a + l, b + l, w) for a, b, w in eb], c)
    print('Gleise: aus', len(offen), 'Stücken', len(zuege), 'Züge, daraus', len(out), 'Bänder,', round(sum(laenge(q[4]) for q in out) / 1000, 1), 'km'); return [q for q in kanten if q[0] < 7] + out
kanten = zusammenlegen(buendeln(kanten)); kanten.sort(key=lambda q: zelle(*q[4][0])); S = Bytes(); S.u(len(kanten)); p = np.zeros(2, int)
for k, ein, n, e, c in kanten:
    S.u(k + 8 * ein + 16 * bool(n) + 32 * len(e)); n and S.u(n)
    for a, b, w in e: S.u(round(a)); S.u(max(1, round(b - a))); S.u(w)
    S.u(len(c))
    for q in c: S.i(q[0] - p[0]); S.i(q[1] - p[1]); p = q
# ---------------------------------------------------------------- Flächen: 0 Wasser, 1 Wald, 2 Park
F = Bytes(); fl = []
for f, k, ok, tol in (('water', 0, lambda r: r['class'] not in ('swimming_pool', 'wastewater'), 2), ('land', 1, lambda r: r['subtype'] == 'forest', 5), ('nutz', 2, lambda r: r['subtype'] in ('park', 'recreation', 'cemetery'), 5)):
    for r in lies(f):
        if not ok(r): continue
        g = shapely.from_wkb(r['geometry'])
        if 'olygon' not in g.geom_type: continue
        g = shapely.make_valid(geo(r['geometry'])).intersection(FENSTER.buffer(200)).simplify(tol)
        fl += [(k, q) for q in getattr(g, 'geoms', [g]) if q.geom_type == 'Polygon' and q.area > 150]
fl.sort(key=lambda q: zelle(max(0, q[1].bounds[0]), max(0, q[1].bounds[1]))); F.u(len(fl)); p = np.zeros(2, int)
for k, g in fl:
    R = [g.exterior, *[r for r in g.interiors if shapely.Polygon(r).area > 150]]; F.u(k); F.u(len(R))
    for r in R:
        c = np.round(np.array(r.coords[:-1])).astype(int); F.u(len(c))
        for q in c: F.i(q[0] - p[0]); F.i(q[1] - p[1]); p = q
# ---------------------------------------------------------------- Häuser als Rechtecke: Mitte, Breite, Tiefe, Winkel in 6°-Schritten
H = Bytes(); ha = []
for r in lies('haus'):
    g = geo(r['geometry'])
    if g.area < 45 or not FENSTER.contains(g.centroid): continue
    m = g.minimum_rotated_rectangle
    if m.geom_type != 'Polygon': continue
    c = np.array(m.exterior.coords); d, e = c[1] - c[0], c[2] - c[1]; f = math.sqrt(g.area / m.area); ha.append((*zelle(g.centroid.x, g.centroid.y), round(g.centroid.x), round(g.centroid.y), round(np.hypot(*d) * f), round(np.hypot(*e) * f), int(round(math.degrees(math.atan2(d[1], d[0])) / 6)) % 30))
ha.sort(); H.u(len(ha)); x = y = 0
for *_, a, b, w, t, q in ha: H.i(a - x); H.i(b - y); H.u(w); H.u(t); H.u(q); x, y = a, b
N = json.dumps(NAMEN, ensure_ascii=False, separators=(',', ':')).encode(); teile = dict(linien=bytes(S.b), flaechen=bytes(F.b), haeuser=bytes(H.b), namen=N); kopf = Bytes()
for v in (BR, HO, int(X0), int(Y0), len(S.b), len(F.b), len(H.b), len(N)): kopf.u(v)
roh = bytes(kopf.b) + b''.join(teile.values()); co = zlib.compressobj(9, zlib.DEFLATED, 31); z = co.compress(roh) + co.flush(); open(ZIEL, 'wb').write(z)
print(BR, 'x', HO, 'm', round(BR * HO / 1e6), 'km²', len(kanten), 'Strassenstücke', len(fl), 'Flächen', len(ha), 'Häuser', len(NAMEN), 'Namen'); print({k: (len(v), len(zlib.compress(v, 9))) for k, v in teile.items()}, 'zusammen', len(z), 'Bytes gzip,', round(len(z) / (BR * HO / 1e6)), 'Bytes pro km²')
