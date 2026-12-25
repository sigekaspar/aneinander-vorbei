# Welche Nachbarwaben verbindet in Wirklichkeit eine Strasse? Einmalig: python -I strassen_echt.py seg.parquet waben.py → strassen-echt.json
# seg.parquet = Overture Maps, transportation/segment (OpenStreetMap, ODbL). Gezählt wird, wo eine Strasse die gemeinsame Wabenkante überquert.
import collections, importlib.util, json, math, os, sys
import pyarrow.parquet as pq, numpy as np, shapely
sp = importlib.util.spec_from_file_location('waben', sys.argv[2]); w = importlib.util.module_from_spec(sp); sp.loader.exec_module(w)
RANG = {'motorway': 1, 'trunk': 1, 'primary': 2, 'secondary': 3, 'tertiary': 4, 'unclassified': 5, 'residential': 6, 'living_street': 6, 'track': 7}
t = pq.read_table(sys.argv[1], columns=['class', 'geometry']); K = t['class'].to_pylist(); G = t['geometry'].to_pylist()
def lv95km(P):      # WGS84 → km ab Bern (Näherungsformel swisstopo)
    f = (P[:, 1] * 3600 - 169028.66) / 1e4; l = (P[:, 0] * 3600 - 26782.5) / 1e4
    E = 600072.37 + 211455.93 * l - 10938.51 * l * f - 0.36 * l * f * f - 44.54 * l ** 3
    N = 200147.07 + 308807.95 * f + 3745.25 * l * l + 76.63 * f * f - 194.56 * l * l * f + 119.79 * f ** 3
    return np.c_[(E - 6e5) / 1e3, (N - 2e5) / 1e3]
def wabe(e, n):
    n = w.auf((e, n))[1]
    r = round((w.N0 - n) / w.W32)
    return min(((round(e - w.E0 + w.SX - q / 2), q) for q in (r - 1, r, r + 1)), key=lambda p: math.dist(w.km(p), (e, n)))
kante, laenge = {}, collections.defaultdict(float)
for k, g in zip(K, G):
    if k not in RANG: continue
    P = lv95km(shapely.get_coordinates(shapely.from_wkb(g))); alt = None
    for a, b in zip(P, P[1:]):
        d = math.hypot(*(b - a)); n = max(1, int(d / 0.05))
        for i in range(n):
            q = a + (b - a) * (i + .5) / n; h = wabe(*q)
            if not w.innen(h): alt = None; continue
            laenge[h] += d / n * (RANG[k] < 7 or .5)
            if alt and alt != h:
                for x in w.R6:
                    if w.geh(alt, x) == h:
                        s = (alt, x) if x in 'ABC' else (h, w.OPP[x]); kante[s] = min(kante.get(s, 9), RANG[k])
            alt = h
json.dump({'kanten': sorted([p[0], p[1], x, r] for (p, x), r in kante.items()), 'laenge': sorted([p[0], p[1], round(l, 1)] for p, l in laenge.items())}, open(os.path.join(os.path.dirname(sys.argv[2]), 'strassen-echt.json'), 'w'), separators=(',', ':'))
print(len(kante), 'Kanten', len(laenge), 'Waben mit Strasse von', len(w.ALLE))
