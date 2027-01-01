# Echte Fahrplanzeiten zu den Linien der Karte. Quelle: offizieller Sollfahrplan der Schweiz im Format GTFS (opentransportdata.swiss).
# python3 -I fahrplan.py <gtfs.zip> <linien.json> <JJJJMMTT, ein Werktag> <Zwischenablage.json> <Ziel.json>
# Ziel: je Linie [[Minuten ab dem ersten Halt je Halt], [Abfahrten am ersten Halt in Minuten ab Mitternacht]] oder 0
import zipfile, csv, io, sys, re, json, os, datetime
from collections import Counter
z = zipfile.ZipFile(sys.argv[1]); rd = lambda n: csv.DictReader(io.TextIOWrapper(z.open(n), 'utf-8-sig')); tag = sys.argv[3]; lager = sys.argv[4]
if not os.path.exists(lager):
    ST = {r['stop_id']: r['stop_name'] for r in rd('stops.txt') if r['stop_lat'] and 46.5 < float(r['stop_lat']) < 46.95 and 7.3 < float(r['stop_lon']) < 8.15}
    RO = {r['route_id']: r['route_short_name'] for r in rd('routes.txt')}
    wt = datetime.date(int(tag[:4]), int(tag[4:6]), int(tag[6:])).strftime('%A').lower()
    D = {r['service_id'] for r in rd('calendar.txt') if r[wt] == '1' and r['start_date'] <= tag <= r['end_date']}
    with z.open('calendar_dates.txt') as f:
        for L in f:
            if tag.encode() in L: s, d, e = L.decode().strip().replace('"', '').split(','); (D.add if e == '1' else D.discard)(s)
    TR = {r['trip_id']: RO[r['route_id']] for r in rd('trips.txt') if r['service_id'] in D}
    T = {}
    with z.open('stop_times.txt') as f:
        f.readline()
        for L in f:
            p = L.split(b'","'); s = p[3].decode()
            if s in ST:
                t = p[0][1:].decode()
                if t in TR: T.setdefault(t, []).append((int(p[4]), int(p[2][:2]) * 60 + int(p[2][3:5]), ST[s]))
    TAKT = {}  # Bergbahnen: ein Muster und «alle so viele Sekunden»
    for q in rd('frequencies.txt'): TAKT.setdefault(q['trip_id'], []).append([int(q['start_time'][:2]) * 60 + int(q['start_time'][3:5]), int(q['end_time'][:2]) * 60 + int(q['end_time'][3:5]), max(1, int(q['headway_secs']) // 60)])
    json.dump([[TR[t], sorted(v), TAKT.get(t)] for t, v in T.items()], open(lager, 'w'))
F = json.load(open(lager)); glatt = lambda s: re.sub(r'\W+', ' ', re.sub(r'\(.*?\)', '', s).lower()).strip(); nr = lambda s: re.sub(r'\W', '', s).upper()
for f in F: f[0] = nr(f[0]); f[1] = [(t, glatt(n)) for _, t, n in f[1]]
aus = []; fehlt = []
for l in (l for l in json.load(open(sys.argv[2])) if l['nr'] != '2360' and len(l['halte']) >= (4 if l['art'] == 'bus' else 2)):  # dieselbe Auswahl wie linienwege.mjs
    H = [{glatt(h[3]), glatt(h[0])} for h in l['halte']]; gut = []; anders = []
    for n, V, takt in F:
        selbe = l['art'] == 'seil' or n == nr(l['nr'])
        if not selbe and l['art'] != 'zug': continue
        j = 0; M = {}
        for t, s in V:
            for k in range(j, len(H)):
                if s in H[k]: M[k] = t; j = k + 1; break
        if len(M) < 2: continue
        if 0 not in M:  # der erste Halt heisst anders oder fehlt: je Halt davor eine Minute
            k = min(M); M[0] = M[k] - k
        if selbe and len(M) >= max(2, 0.6 * len(H)): gut.append(M); M['takt'] = takt
        # Züge haben im Fahrplan teils neue Nummern: gleich viele Halte in derselben Reihenfolge
        elif len(M) == len(H) and sum(V[0][0] <= t <= V[-1][0] and M[0] <= t <= M[len(H) - 1] for t, _ in V) == len(H): anders.append(M); M['takt'] = takt
    gut = gut or anders
    if not gut: aus.append(0); fehlt.append(l['nr'] + ' ' + l['von'] + '>' + l['nach']); continue
    P = []
    for k in range(len(H)):
        c = Counter(M[k] - M[0] for M in gut if k in M); P.append(c.most_common(1)[0][0] if c else None)
    for k in range(1, len(P)):  # ohne Zeit: zwischen den Nachbarn; nie rückwärts
        if P[k] is None: w = next((q for q in range(k, len(P)) if P[q] is not None), None); P[k] = P[k - 1] if w is None else P[k - 1] + (P[w] - P[k - 1]) // (w - k + 1)
        P[k] = max(P[k], P[k - 1])
    aus.append([P, sorted({t for M in gut for t in ([M[0]] if not M['takt'] else [x for a, b, c in M['takt'] for x in range(a, b, c)])})])
json.dump(aus, open(sys.argv[5], 'w')); print(len(aus), 'Linien, ohne Fahrplan', len(fehlt), '|', '; '.join(fehlt)); print(aus[0])
