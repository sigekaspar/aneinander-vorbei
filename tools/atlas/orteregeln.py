# Orte für Aufträge, Fussgängerstreifen und Tempolimits: python3 -I tools/atlas/orteregeln.py <Ordner> <Ziel.json> xmin ymin xmax ymax
# Quellen (Overture): hausname.parquet, nutz.parquet, infra.parquet, tempo.parquet stammen aus OpenStreetMap, platz.parquet aus Overture Places (nur sichere Einträge)
import sys, json, re, math, collections, numpy as np, pyarrow.parquet as pq, shapely, shapely.ops
O, ZIEL = sys.argv[1:3]; BOX = tuple(map(float, sys.argv[3:7]))
def lv(P):
    f = (P[:, 1] * 3600 - 169028.66) / 1e4; l = (P[:, 0] * 3600 - 26782.5) / 1e4
    return np.c_[2600072.37 + 211455.93 * l - 10938.51 * l * f - .36 * l * f * f - 44.54 * l ** 3, 1200147.07 + 308807.95 * f + 3745.25 * l * l + 76.63 * f * f - 194.56 * l * l * f + 119.79 * f ** 3]
e = lv(np.array([(BOX[i], BOX[j]) for i in (0, 2) for j in (1, 3)])); X0, Y0 = np.floor(e.min(0)); X1, Y1 = np.ceil(e.max(0))
def ort(b): p = lv(np.array([shapely.from_wkb(b).centroid.coords[0]]))[0]; return round(p[0] - X0), round(Y1 - p[1])
drin = lambda p: 0 < p[0] < X1 - X0 and 0 < p[1] < Y1 - Y0
lies = lambda f: pq.read_table(f'{O}/{f}.parquet').to_pylist(); name = lambda r: ((r['names'] or {}).get('primary') or '').strip()
NACH = [('feuerwehr', r'^(regio-?)?feuerwehr(?!.*(verein|ausbildung|rigoni|weiher))'), ('polizei', r'^(kantons)?polizei|^polizeiwache'), ('spital', r'spital(?!.*(acker|weg|tier))|^klinik|reha'), ('post', r'^post( filiale| rosenau| spiez|$)'),
        ('laden', r'^(coop|migros|denner|volg|aldi|lidl|spar|landi)\b(?!.*(tankstell|pronto|verteil|restaurant|bank|fitness|bau|city))'), ('pizza', r'pizz(a|eria)'), ('baecker', r'b(ä|ae)ckerei|^beck '), ('kaese', r'käserei|chäsi'), ('schloss', r'^schloss (?!.*(gut|str|park))|^schloss$'),
        ('schule', r'schul(haus|e|zentrum|anlage)|gymnasium'), ('kinder', r'kindergarten|^kita\b'), ('apotheke', r'apotheke|drogerie'), ('museum', r'museum'), ('camping', r'^(tcs )?camping'), ('bad', r'(frei|hallen|strand|schwimm|fluss)bad\b|^badi\b'), ('werkhof', r'^werkhof'), ('hotel', r'^hotel ')]
ERSATZ = dict(school='schule', kindergarten='kinder', hospital='spital', post_office='post', supermarket='laden', camp_site='camping', hotel='hotel', church='kirche', chapel='kirche')
KAT = dict(gas_station='tank', post_office='post', shipping_or_delivery_service='post', pharmacy_and_drug_store='apotheke', museum='museum', swimming_pool='bad', campground='camping', hospital='spital', police_station='polizei', elementary_school='schule', preschool='kinder')
SCHLECHT = re.compile(r'fahrschule|alte[rs]? |ehemalig|immobilien|verein|verband|gmbh| ag$|dhl|praxis|ferienwohnung|partyservice|flugschule|kochschule|für schule|musikschule|tanzschule|ibem|massnahmen|krankenheim|pflege|seniorin|haltestelle|parkplatz|turnhalle|spielplatz|[^\x00-\u024f’–]', re.I)
def art(n, fest):
    if len(n) > 42 or len(n) < 3 or SCHLECHT.search(n): return None
    return next((a for a, w in NACH if re.search(w, n, re.I)), None) or fest
A = []
for r in lies('hausname'):
    n = name(r); a = art(n, ERSATZ.get(r['class']))
    if n and a: A.append((0, a, n, *ort(r['geometry'])))
for r in lies('nutz'):
    n = name(r); a = art(n, ERSATZ.get(r['class'])) if r['class'] in ('school', 'kindergarten', 'hospital', 'camp_site') else None
    if n and a: A.append((0, a, n, *ort(r['geometry'])))
for r in lies('platz'):
    n = name(r); k = r['basic_category'] or ''; q = r['sources'][0]['dataset']; a = art(n, KAT.get(k)); s = r['confidence'] or 0
    if not n or not a or s < (.45 if a == 'feuerwehr' and k == 'fire_station' else .75) or r['operating_status'] == 'permanently_closed' or k == 'public_transit_facility_or_service': continue
    if a in ('schule', 'kinder', 'hotel', 'spital', 'schloss', 'polizei') and k not in ('elementary_school', 'middle_school', 'high_school', 'preschool', 'hotel', 'hospital', 'castle', 'police_station'): continue
    if a == 'post': n = n if re.match('Post [A-Z][a-z]+$', n) else 'Post'
    if a == 'tank': n = n if 'tank' in n.lower() else 'Tankstelle ' + n.title()
    A.append((1 if q == 'AllThePlaces' else 2, a, n, *ort(r['geometry'])))
A = [a for a in A if drin(a[3:])]; A.sort(); L = []
for _, a, n, x, y in A:
    if any(b[3] == a and math.hypot(b[0] - x, b[1] - y) < (150 if a != 'pizza' else 40) for b in L) or any(b[2] == n and math.hypot(b[0] - x, b[1] - y) < 400 for b in L): continue
    L.append([x, y, n, a])
Z = []
for r in lies('infra'):
    if r['class'] != 'crossing': continue
    T = dict(r['source_tags'] or [])
    if T.get('crossing') in ('unmarked', None) and T.get('crossing:markings') in ('no', None): continue
    p = ort(r['geometry'])
    if drin(p): Z.append(p)
KL = dict(motorway=1, trunk=1, primary=2, secondary=2, tertiary=3, unclassified=4, residential=4, living_street=5, pedestrian=5, service=5, track=6); T = []
for r in lies('tempo'):
    k = KL.get(r['class']); S = r['speed_limits']
    if not k: continue
    ls = shapely.from_wkb(r['geometry'])
    if r['class'] == 'living_street' and not S: S = [dict(between=None, max_speed=dict(value=20, unit='km/h'))]
    for s in S or []:
        v = (s.get('max_speed') or {}).get('value')
        if not v: continue
        a, b = s.get('between') or (0, 1); g = shapely.ops.substring(ls, a, b, normalized=True) if (a, b) != (0, 1) else ls
        if g.length == 0: continue
        c = lv(np.array(g.coords)[:, :2]); l = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]; q = np.arange(0, l[-1] + 6, 12).clip(0, l[-1])
        T.append([v, k, np.c_[np.round(np.interp(q, l, c[:, 0]) - X0), np.round(Y1 - np.interp(q, l, c[:, 1]))].astype(int).ravel().tolist()])
# Flüsse und Kanäle als durchgehende Linien, nach Namen zusammengesetzt, die längsten zuerst
F = collections.defaultdict(list); BACH = collections.Counter()
for r in lies('water'):
    g = shapely.from_wkb(r['geometry'])
    if r['class'] == 'stream' and g.geom_type == 'LineString': BACH[name(r)] += shapely.transform(g, lv).length
GROSS = {n for n, l in BACH.items() if n and l > 6000}; print('grosse Bäche', GROSS)
for r in lies('water'):
    g = shapely.from_wkb(r['geometry']); n = name(r)
    if (r['class'] in ('river', 'canal') or n in GROSS) and g.geom_type == 'LineString' and 'stollen' not in n.lower(): F[n].append(shapely.transform(g, lambda c: np.c_[lv(c)[:, 0] - X0, Y1 - lv(c)[:, 1]]))
W = []
for n, G in F.items():
    g = shapely.line_merge(shapely.union_all(G)); g = shapely.intersection(g, shapely.box(60, 60, X1 - X0 - 60, Y1 - Y0 - 60)); g = shapely.line_merge(g) if g.geom_type == 'MultiLineString' else g
    for l in getattr(g, 'geoms', [g]):
        if l.geom_type == 'LineString' and l.length > 250: W.append([n, np.round(np.array(l.simplify(4).coords)).astype(int).ravel().tolist(), l.length])
W.sort(key=lambda w: -w[2]); print(len(W), 'Flüsse', [(w[0], round(w[2])) for w in W[:14]])
# Namen: Seen in der Mitte, Flüsse und grössere Bäche alle 900 m, Gipfel auch weit rundum (für den Blick in die Berge)
N = []; linien = collections.defaultdict(list); gesehen = set()
for r in lies('water'):
    n = name(r); g = shapely.from_wkb(r['geometry'])
    if not n or re.search(r'brunn|reservoir|feuerwehr|biotop|schwallstrecke|stollen|bad|pool|weiher$', n, re.I): continue
    if 'Polygon' in g.geom_type and r['class'] not in ('river', 'canal', 'stream'):
        h = shapely.transform(g, lambda c: np.c_[lv(c)[:, 0] - X0, Y1 - lv(c)[:, 1]])
        if h.area < 4000 or n in gesehen: continue
        h = shapely.intersection(h, shapely.box(0, 0, X1 - X0, Y1 - Y0)); gesehen.add(n)
        if h.is_empty: continue
        for q in ([h.representative_point()] if h.area < 3e6 else [shapely.intersection(h, shapely.box(x, 0, x + 2000, Y1 - Y0)).representative_point() for x in range(0, int(X1 - X0), 2000) if shapely.intersection(h, shapely.box(x, 0, x + 2000, Y1 - Y0)).area > 6e5]): N.append([n, round(q.x), round(q.y), 'see', round(math.sqrt(h.area))])
    elif g.geom_type == 'LineString': linien[n].append(shapely.transform(g, lambda c: np.c_[lv(c)[:, 0] - X0, Y1 - lv(c)[:, 1]]))
for n, G in linien.items():
    g = shapely.line_merge(shapely.union_all(G)); ln = g.length
    if n not in F or ln < 1500: continue
    for l in getattr(g, 'geoms', [g]):
        for d in np.arange(min(400, l.length / 2), l.length, 900):
            q = l.interpolate(d)
            if drin((q.x, q.y)): N.append([n, round(q.x), round(q.y), 'fluss' if ln > 7000 else 'bach', round(ln)])
P = []
for r in lies('gipfel'):
    n = name(r); h = r['elevation'] or float(re.sub(r'[^0-9.]', '', dict(r['source_tags'] or []).get('ele', '')) or 0)
    if n and h > 600 and len(n) < 26: p = ort(r['geometry']); P.append([n, *p, round(h)])
P.sort(key=lambda p: -p[3]); G = []
for p in P: # Nebengipfel dicht neben höheren weglassen
    if not any(math.hypot(p[1] - q[1], p[2] - q[2]) < (700 if p[3] < 3900 else 350) for q in G): G.append(p)
print(len(N), 'Gewässernamen', len({q[0] for q in N}), len(G), 'Gipfel, auf der Karte', sum(drin(p[1:]) for p in G))
json.dump(dict(namen=N, gipfel=G, orte=L, zebra=Z, tempo=T, fluss=[w[:2] for w in W]), open(ZIEL, 'w'), ensure_ascii=False); print(len(L), 'Orte', collections.Counter(b[3] for b in L), len(Z), 'Streifen', len(T), 'Tempostrecken')
for a in ('feuerwehr', 'polizei', 'spital', 'post', 'laden', 'pizza', 'kaese', 'schule', 'tank', 'hotel','schloss'): print(a, [b[2] for b in L if b[3] == a][:26])
