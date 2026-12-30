# Echte Dinge an der Strasse für den Atlas: python3 -I tools/atlas/dinge.py <Ordner mit infra/land.parquet> <Ziel.json.gz> xmin ymin xmax ymax
# Quelle: Overture Maps (OpenStreetMap, ODbL). Masse in Metern wie in linien.py, y nach unten.
import gzip, json, sys
import numpy as np, pyarrow.parquet as pq, shapely
O, ZIEL = sys.argv[1:3]; BOX = tuple(map(float, sys.argv[3:7]))
def lv(P):
    f = (P[:, 1] * 3600 - 169028.66) / 1e4; l = (P[:, 0] * 3600 - 26782.5) / 1e4
    return np.c_[2600072.37 + 211455.93 * l - 10938.51 * l * f - .36 * l * f * f - 44.54 * l ** 3, 1200147.07 + 308807.95 * f + 3745.25 * l * l + 76.63 * f * f - 194.56 * l * l * f + 119.79 * f ** 3]
e = lv(np.array([(BOX[i], BOX[j]) for i in (0, 2) for j in (1, 3)])); X0, Y0 = np.floor(e.min(0)); X1, Y1 = np.ceil(e.max(0))
def ort(b):
    c = shapely.from_wkb(b).centroid; x, y = lv(np.array([(c.x, c.y)]))[0]; return int(round(x - X0)), int(round(Y1 - y))
ART = dict(crossing='zebra', traffic_signals='ampel', give_way='kein', stop='stopp', bus_stop='halt', street_lamp='lampe', bench='bank', fountain='brunnen')
D = {v: [] for v in ART.values()}; D['baum'] = []; NAMEN = []
for r in pq.read_table(f'{O}/infra.parquet').to_pylist():
    a = ART.get(r['class']); t = dict(r['source_tags'] or [])
    if not a or a == 'zebra' and (t.get('crossing:markings') == 'no' or t.get('crossing') == 'unmarked') or a == 'ampel' and t.get('traffic_signals') == 'pedestrian_crossing': continue
    x, y = ort(r['geometry'])
    if not (0 <= x <= X1 - X0 and 0 <= y <= Y1 - Y0): continue
    if a == 'halt':
        n = (r['names'] or {}).get('primary') or ''
        if n not in NAMEN: NAMEN.append(n)
        D[a].append((x, y, NAMEN.index(n) * 2 + (t.get('shelter') == 'yes')))
    else: D[a].append((x, y))
for r in pq.read_table(f'{O}/land.parquet').to_pylist():
    if r['class'] != 'tree': continue
    x, y = ort(r['geometry'])
    if 0 <= x <= X1 - X0 and 0 <= y <= Y1 - Y0: D['baum'].append((x, y))
out = {k: [int(w) for p in sorted(set(v)) for w in p] for k, v in D.items()}; out['namen'] = NAMEN
b = gzip.compress(json.dumps(out, separators=(',', ':'), ensure_ascii=False).encode(), 9, mtime=0); open(ZIEL, 'wb').write(b)
print({k: len(v) for k, v in D.items()}, len(NAMEN), 'Namen', len(b) // 1024, 'KB')
