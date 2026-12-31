# Brücken und Unterführungen: python3 -I tools/atlas/bruecken.py <Ordner mit seg.parquet> <Ziel.json> xmin ymin xmax ymax
# Wo kreuzt eine Strasse ein Gleis oder eine Autobahn, und was liegt oben? → [x, y, Klasse oben, Klasse unten, 1] oder [x, y, Strasse, 7, 0] für einen Bahnübergang. Klasse 1 Autobahn bis 6 Weg, 7 Gleis
import sys, json, collections, numpy as np, pyarrow.parquet as pq, shapely
O, ZIEL = sys.argv[1:3]; BOX = tuple(map(float, sys.argv[3:7]))
def lv(P):
    f = (P[:, 1] * 3600 - 169028.66) / 1e4; l = (P[:, 0] * 3600 - 26782.5) / 1e4
    return np.c_[2600072.37 + 211455.93 * l - 10938.51 * l * f - .36 * l * f * f - 44.54 * l ** 3, 1200147.07 + 308807.95 * f + 3745.25 * l * l + 76.63 * f * f - 194.56 * l * l * f + 119.79 * f ** 3]
e = lv(np.array([(BOX[i], BOX[j]) for i in (0, 2) for j in (1, 3)])); X0, _ = np.floor(e.min(0)); _, Y1 = np.ceil(e.max(0))
KL = dict(motorway=1, trunk=1, primary=2, secondary=2, tertiary=3, unclassified=4, residential=4, living_street=5, pedestrian=5, service=5, track=6)
S = []
for r in pq.read_table(f'{O}/seg.parquet').to_pylist():
    k = KL.get(r['class']) if r['subtype'] == 'road' else 7 if r['class'] in ('standard_gauge', 'narrow_gauge') else None
    if k is None or r['subclass'] in ('driveway', 'parking_aisle', 'sidewalk', 'crosswalk'): continue
    g = shapely.transform(shapely.from_wkb(r['geometry']), lambda c: np.c_[lv(c)[:, 0] - X0, Y1 - lv(c)[:, 1]])
    fl = [(*(f['between'] or (0, 1)), 1 if 'is_bridge' in f['values'] else -1) for f in (r['road_flags'] or r['rail_flags'] or []) if f['values'] and ('is_bridge' in f['values'] or 'is_tunnel' in f['values'])]
    S.append((k, g, fl, {c['connector_id'] for c in r['connectors']}))
hoch = lambda s, p: next((w for a, b, w in s[2] if a - .004 <= s[1].project(p, normalized=True) <= b + .004), 0)
G = [s[1] for s in S]; T = shapely.STRtree(G); aus = []
for i, s in enumerate(S):
    if s[0] not in (1, 7): continue
    for j in T.query(s[1], 'crosses'):
        o = S[j]
        if o[0] == s[0]: continue
        for p in getattr(P := s[1].intersection(o[1]), 'geoms', [P]):
            if p.geom_type != 'Point': continue
            a, b = hoch(s, p), hoch(o, p)
            if a == b:
                if s[0] == 7 and not a and o[0] != 1: aus.append((round(p.x), round(p.y), o[0], 7, 0))
                continue
            u, v = (s[0], o[0]) if a > b else (o[0], s[0]); aus.append((round(p.x), round(p.y), u, v, 1))
json.dump(sorted(set(aus)), open(ZIEL, 'w'), separators=(',', ':')); print(len(set(aus)), collections.Counter((u == 7, v == 7, u == 1 or v == 1, h) for *_, u, v, h in set(aus)))
