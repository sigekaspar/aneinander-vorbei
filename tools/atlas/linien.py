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
    if r['subtype'] == 'rail': return 7 if r['class'] == 'standard_gauge' else None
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
kanten = zusammenlegen(kanten); kanten.sort(key=lambda q: zelle(*q[4][0])); S = Bytes(); S.u(len(kanten)); p = np.zeros(2, int)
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
