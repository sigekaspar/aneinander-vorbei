# Schiffswege, Häfen, Schleusen, Flugplatz und Bahnhöfe für den Atlas: python3 -I tools/atlas/welten.py <Ordner mit infra/seg/water.parquet> <Ziel.json.gz> xmin ymin xmax ymax
# Quelle: Overture Maps (OpenStreetMap, ODbL). Masse in Metern wie in linien.py, y nach unten. Erfunden: die Schleusen (sie stehen bei echten Wehren), der Weg vom See in die Aare, der Güterhafen am Kanderdelta, die Flugrouten.
import gzip, heapq, json, sys
import numpy as np, pyarrow.parquet as pq, shapely
from shapely.geometry import LineString, Point
O, ZIEL = sys.argv[1:3]; BOX = tuple(map(float, sys.argv[3:7]))
def lv(P):
    f = (P[:, 1] * 3600 - 169028.66) / 1e4; l = (P[:, 0] * 3600 - 26782.5) / 1e4
    return np.c_[2600072.37 + 211455.93 * l - 10938.51 * l * f - .36 * l * f * f - 44.54 * l ** 3, 1200147.07 + 308807.95 * f + 3745.25 * l * l + 76.63 * f * f - 194.56 * l * l * f + 119.79 * f ** 3]
e = lv(np.array([(BOX[i], BOX[j]) for i in (0, 2) for j in (1, 3)])); X0, Y0 = np.floor(e.min(0)); X1, Y1 = np.ceil(e.max(0))
m = lambda P: np.c_[lv(np.asarray(P, float)[:, :2])[:, 0] - X0, Y1 - lv(np.asarray(P, float)[:, :2])[:, 1]]
geo = lambda r: shapely.transform(shapely.from_wkb(r['geometry']), m)
name = lambda r: (r['names'] or {}).get('primary') or ''
infra = pq.read_table(f'{O}/infra.parquet').to_pylist(); wasser = pq.read_table(f'{O}/water.parquet').to_pylist(); seg = pq.read_table(f'{O}/seg.parquet').to_pylist()
B, H = X1 - X0, Y1 - Y0; drin = lambda x, y, r=0: r <= x <= B - r and r <= y <= H - r
hafen = [(*geo(r).centroid.coords[0], name(r)) for r in infra if r['class'] == 'ferry_terminal']
hafen = [(x, y, n.split(',')[0].replace(' Schifflände', '').replace(' Schiffstation', '').replace(' Schiffländte', '').replace(' (See)', '')) for x, y, n in hafen if drin(x, y)]
hafen = [h for i, h in enumerate(hafen) if h[2] not in [q[2] for q in hafen[:i]]]
p = lambda lo, la: m([(lo, la)])[0]
hafen.append((*p(7.6478, 46.7172), 'Kieswerk Kanderdelta'))
# ---------- See: echte Kurslinien, an Kreuzungen geteilt ----------
WEG = ['Gwatt - Thun', 'Thun - Hünibach', 'Einigen (See) - Spiez', 'Oberhofen - Gwatt', 'Hünibach - Hilterfingen', 'Thun - Spiez', 'Oberhofen - Gunten', 'Spiez - Faulensee', 'Gunten - Spiez', 'Thun - Oberhofen']
L = [(geo(r).simplify(9), 'kanal' if not name(r) else 'see') for r in seg if r['subtype'] == 'water' and (name(r) in WEG or not name(r))]
poly = shapely.union_all([shapely.make_valid(geo(r)) for r in wasser if 'Polygon' in shapely.from_wkb(r['geometry']).geom_type])
# Weg vom See in die Aare: über freies Wasser, mit Abstand zum Ufer
def frei(a, b, z=12):
    mx, my = min(a[0], b[0]) - 250, min(a[1], b[1]) - 250; nx, ny = int((abs(a[0] - b[0]) + 500) / z), int((abs(a[1] - b[1]) + 500) / z)
    P = shapely.points(*np.meshgrid(mx + np.arange(nx) * z, my + np.arange(ny) * z)); w = shapely.contains(poly, P); d = shapely.distance(poly.boundary, P); k = np.where(w, 1 + 60 / (d + 3), 60)
    i = lambda q: (int(round((q[1] - my) / z)), int(round((q[0] - mx) / z))); s, t = i(a), i(b); C = {s: 0}; V = {}; Q = [(0, s)]
    while Q:
        c, u = heapq.heappop(Q)
        if u == t: break
        if c > C[u]: continue
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                v = (u[0] + dy, u[1] + dx)
                if (dx or dy) and 0 <= v[0] < ny and 0 <= v[1] < nx:
                    n = c + np.hypot(dx, dy) * k[v]
                    if n < C.get(v, 1e18): C[v] = n; V[v] = u; heapq.heappush(Q, (n, v))
    r = [t]
    while r[-1] != s: r.append(V[r[-1]])
    return LineString([a] + [(mx + x * z, my + y * z) for y, x in r[::-1]][1:-1] + [b]).simplify(8)
def fluss(n): return [geo(r) for r in wasser if name(r) == n and r['class'] == 'river' and 'Line' in shapely.from_wkb(r['geometry']).geom_type]
aare = shapely.line_merge(shapely.union_all(fluss('Äussere Aare') + fluss('Aare')))
aare = max(getattr(aare, 'geoms', [aare]), key=lambda g: g.length)
if aare.coords[0][1] < aare.coords[-1][1]: aare = aare.reverse() # vom See (Süden) weg
c = [q for q in aare.coords]; j = next((i for i, q in enumerate(c) if not drin(*q[:2], 30)), len(c)); aare = LineString([q[:2] for q in c[:j]]).simplify(6)
see = p(7.6399, 46.7445); zu = frei(tuple(see), aare.coords[0]); L += [(zu, 'fluss'), (aare, 'fluss')]
kies = hafen[-1]; g0 = [g for g, a in L if a == 'see'];
u = shapely.union_all(g0); q = u.interpolate(u.project(Point(kies[:2]))) if u.geom_type == 'LineString' else min((g.interpolate(g.project(Point(kies[:2]))) for g in u.geoms), key=lambda z: z.distance(Point(kies[:2])))
L.append((LineString([kies[:2], q.coords[0]]), 'see'))
# Häfen neben einer Linie anschliessen
for x, y, n in hafen[:-1]:
    b = min((g.interpolate(g.project(Point(x, y))) for g, a in L), key=lambda z: z.distance(Point(x, y)))
    if b.distance(Point(x, y)) > 25: L.append((LineString([(x, y), b.coords[0]]), 'see'))
raus = []
for art in ('see', 'kanal', 'fluss'):
    z = shapely.set_precision(shapely.union_all([g for g, a in L if a == art]), 1); raus += [(g, art) for g in getattr(z, 'geoms', [z])]
# nahe Endpunkte zusammenlegen
K = []
def knoten(q):
    for i, k in enumerate(K):
        if np.hypot(k[0] - q[0], k[1] - q[1]) < 70: return i
    K.append(tuple(q)); return len(K) - 1
hafen.append((*aare.coords[-1][:2], 'Flusshafen Nord'))
for x, y, n in hafen: knoten((x, y))
W, da = [], {}
for g, art in sorted(raus, key=lambda z: -z[0].length):
    a, b = knoten(g.coords[0]), knoten(g.coords[-1])
    if a == b: continue
    if (min(a, b), max(a, b)) in da and abs(da[(min(a, b), max(a, b))] - g.length) < 160: continue
    da[(min(a, b), max(a, b))] = g.length; W.append((art, [K[a]] + list(g.coords[1:-1]) + [K[b]]))
rund = lambda P: [int(round(v)) for q in P for v in q[:2]]
# ---------- Schleusen bei den echten Wehren an der Aare ----------
S = []
for lo, la, n, d in [(7.63245, 46.75644, 'Schleuse Bahnhofbrücke', 0), (7.62156, 46.76198, 'Schleuse Schwäbis', 1)]:
    q = p(lo, la); S.append((int(q[0]), int(q[1]), n, d))
# ---------- Flugplatz ----------
FL = dict(piste=[rund(geo(r).coords) for r in infra if r['class'] == 'runway' and geo(r).geom_type == 'LineString'], rollweg=[rund(geo(r).coords) for r in infra if r['class'] == 'taxiway' and geo(r).geom_type == 'LineString'], heli=[rund([geo(r).centroid.coords[0]]) for r in infra if r['class'] == 'helipad'])
BHF = [(*rund([geo(r).centroid.coords[0]]), name(r)) for r in infra if r['class'] in ('railway_station', 'railway_halt') and drin(*geo(r).centroid.coords[0])]
out = dict(wasser=[[a, rund(P)] for a, P in W], hafen=[(int(round(x)), int(round(y)), n) for x, y, n in hafen], schleuse=S, flug=FL, bahnhof=BHF)
b = gzip.compress(json.dumps(out, separators=(',', ':'), ensure_ascii=False).encode(), 9, mtime=0); open(ZIEL, 'wb').write(b)
print(len(b), 'Bytes'); [print(a, len(P), round(LineString(P).length), rund([P[0], P[-1]])) for a, P in W]; print(out['hafen'], S, FL['piste'], FL['heli'], BHF, sep='\n')
