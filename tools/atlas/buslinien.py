# Echte Bus-, Zug- und Bergbahnlinien mit ihren Halten: python3 -I tools/atlas/buslinien.py <Ordner> <linien.json> <Ziel.json> xmin ymin xmax ymax
# linien.json: Linien aus OpenStreetMap (Relationen route=bus|train|funicular), siehe README. Haltestellen und Koordinaten: Overture (infra.parquet mit sources).
import sys, json, re, collections, numpy as np, pyarrow.parquet as pq, shapely
O, LIN, ZIEL = sys.argv[1:4]; BOX = tuple(map(float, sys.argv[4:8]))
def lv(P):
    f = (P[:, 1] * 3600 - 169028.66) / 1e4; l = (P[:, 0] * 3600 - 26782.5) / 1e4
    return np.c_[2600072.37 + 211455.93 * l - 10938.51 * l * f - .36 * l * f * f - 44.54 * l ** 3, 1200147.07 + 308807.95 * f + 3745.25 * l * l + 76.63 * f * f - 194.56 * l * l * f + 119.79 * f ** 3]
e = lv(np.array([(BOX[i], BOX[j]) for i in (0, 2) for j in (1, 3)])); X0, Y0 = np.floor(e.min(0)); X1, Y1 = np.ceil(e.max(0))
def ort(b): c = shapely.from_wkb(b).centroid.coords[0]; p = lv(np.array([c]))[0]; return round(p[0] - X0), round(Y1 - p[1])
H, BHF = {}, {}
for r in pq.read_table(f'{O}/halt.parquet').to_pylist():
    if r['class'] not in ('bus_stop', 'platform', 'stop_position', 'railway_station', 'railway_halt', 'bus_station'): continue
    T = dict(r['source_tags'] or []); n = (r['names'] or {}).get('primary') or T.get('uic_name') or ''; x, y = ort(r['geometry'])
    if not (0 < x < X1 - X0 and 0 < y < Y1 - Y0): continue
    for s in r['sources'] or []:
        i = s['record_id'] or ''
        if i[:1] in ('n', 'w', 'r'): H[i.split('@')[0]] = (n, T.get('uic_name') or n, x, y)
    if r['class'] in ('railway_station', 'railway_halt') and n: BHF[n] = (x, y)
L = []; fehlt = 0
for r in json.load(open(LIN)):
    T = r['tags']; art = T['route']
    if T.get('operator') == 'Flixbus' or art == 'railway' or T.get('ref', '').startswith('M'): continue
    if art == 'bus' and T.get('operator') in ('BALA',): continue
    S = []
    for typ, ref, rolle in r['m']:
        if not ('stop' in rolle or 'platform' in rolle): continue
        h = H.get(typ + str(ref))
        if not h: fehlt += 1; continue
        n = h[0]; u = h[1] or n
        if not n: continue
        if art != 'bus': n = re.sub(r'(,? Bahnhof$)|^Bahnhof ', '', re.sub(r' \(.*?\)$', '', n)); b = BHF.get(n)
        if art != 'bus' and not b: b = min(((np.hypot(q[0] - h[2], q[1] - h[3]), m, q) for m, q in BHF.items()), default=None); n, b = (b[1], b[2]) if b and b[0] < 250 else (n, None)
        x, y = (b if art != 'bus' and b else h[2:])
        if S and any(q[0] == n for q in S[-2:]):
            continue
        S.append([n, x, y, u])
    if not S and art == 'funicular': S = [[n, *BHF[n], n] for n in ('Mülenen (Niesenbahn)', 'Schwandegg', 'Niesen Kulm')] if T.get('ref') == '2405' else []
    if len(S) < 2: continue
    nr = T.get('ref') or ''; nr = nr.split('.')[-1].lstrip('0') if nr.startswith('31.') else nr
    if art == 'funicular': nr = {'2355': 'Beatenbergbahn', '2361': 'Harderbahn', '2405': 'Niesenbahn'}.get(nr, nr)
    L.append(dict(art='bus' if art == 'bus' else 'seil' if art == 'funicular' or nr == '68' else 'zug', nr=nr, von=T.get('from'), nach=T.get('to'), wer=T.get('operator') or '', farbe=T.get('colour') or '', halte=S))
# Gegenrichtung der Niesenbahn
for l in [l for l in L if l['nr'] == 'Niesenbahn']: L.append({**l, 'von': l['nach'], 'nach': l['von'], 'halte': l['halte'][::-1]})
# Varianten: pro Nummer, Betreiber und Endpunkt nur die mit den meisten Halten; was ganz in einer anderen steckt, fällt weg
def drin(a, b):
    i = 0; B = [q[0] for q in b['halte']]
    for q in a['halte']:
        if q[0] not in B[i:]: return False
        i += B[i:].index(q[0]) + 1
    return True
L.sort(key=lambda l: -len(l['halte'])); R = []
for l in L:
    if any(l['nr'] == q['nr'] and l['wer'] == q['wer'] and drin(l, q) for q in R): continue
    R.append(l)
R.sort(key=lambda l: (dict(bus=0, zug=1, seil=2)[l['art']], len(l['nr']), l['nr']))
json.dump(R, open(ZIEL, 'w'), ensure_ascii=False); print(len(L), '→', len(R), 'Linien, Halte ohne Ort', fehlt, 'verschiedene', len({(q[3]) for l in R for q in l['halte']}))
for l in R: print(l['art'], l['nr'], '|', l['von'], '>', l['nach'], '|', len(l['halte']), l['halte'][0][0], '…', l['halte'][-1][0])
