# Wahrzeichen: python3 -I tools/atlas/wahrzeichen.py <Ordner mit hausname.parquet> <Ziel.json> xmin ymin xmax ymax → [Name, x, y, Art]. Die Arten stehen in spiel/bauwerke.js
import sys, json, re, numpy as np, pyarrow.parquet as pq, shapely
O, ZIEL = sys.argv[1:3]; BOX = tuple(map(float, sys.argv[3:7]))
def lv(P):
    f = (P[:, 1] * 3600 - 169028.66) / 1e4; l = (P[:, 0] * 3600 - 26782.5) / 1e4
    return np.c_[2600072.37 + 211455.93 * l - 10938.51 * l * f - .36 * l * f * f - 44.54 * l ** 3, 1200147.07 + 308807.95 * f + 3745.25 * l * l + 76.63 * f * f - 194.56 * l * l * f + 119.79 * f ** 3]
e = lv(np.array([(BOX[i], BOX[j]) for i in (0, 2) for j in (1, 3)])); X0, _ = np.floor(e.min(0)); X1, Y1 = np.ceil(e.max(0)); Y0 = np.floor(e.min(0))[1]
EIGEN = {'Schloss Thun': 'thun', 'Schloss Spiez': 'spiez', 'Schloss Oberhofen': 'oberhofen', 'Schloss Schadau': 'schadau', 'Schloss Hünegg': 'huenegg', 'Schloss Wimmis': 'wimmis', 'Stadtkirche Thun': 'stadtkirche', 'Kursaal Thun': 'kursaal', 'Panorama-Restaurant Harder-Kulm': 'harder',
         'Aussichtsturm Blueme': 'aussicht', 'Heimwehfluhturm': 'aussicht', 'Chutziturm': 'turm', 'Venner-Zyro-Turm': 'turm', 'Schwäbisturm': 'turm', 'Strättligturm': 'turm', 'Schlosskirche': 'kirche', 'Burgkirche': 'kirche', 'Kirchenruine Goldswil': 'ruine'}
ANDERS = {'Panorama-Restaurant Harder-Kulm': 'Harder Kulm', 'Burgkirche': 'Burgkirche Ringgenberg', 'Venner-Zyro-Turm': 'Venner-Zyro-Turm'}
def art(n, k):
    if n in EIGEN: return EIGEN[n]
    if re.match(r'Schloss [A-ZÄÖÜ]', n): return 'schloss'
    if re.match(r'Ruine ', n): return 'ruine'
    if k == 'church' and re.match(r'Kirche ', n): return 'kirche'
L = []
def dazu(n, x, y, a):
    p = lv(np.array([(x, y)]))[0]; x, y = round(p[0] - X0), round(Y1 - p[1])
    if 0 < x < X1 - X0 and 0 < y < Y1 - Y0 and not any(abs(x - q[1]) + abs(y - q[2]) < 60 and q[3] == a for q in L): L.append([n, x, y, a])
for r in pq.read_table(f'{O}/hausname.parquet').to_pylist():
    n = ((r['names'] or {}).get('primary') or '').strip(); a = art(n, r['class'])
    if a: c = shapely.from_wkb(r['geometry']).centroid; dazu({'Schlosskirche': 'Schlosskirche Spiez' if c.x < 7.75 else 'Schlosskirche Interlaken'}.get(n, ANDERS.get(n, n)), c.x, c.y, a)
# nur in den Ortsangaben (Overture Places), nicht als Gebäude benannt
for n, x, y, a in [('Niesen Kulm', 7.6513, 46.645, 'berghaus'), ('Victoria-Jungfrau', 7.8573, 46.6865, 'grandhotel'), ('Kursaal Interlaken', 7.8587, 46.6885, 'kursaal'), ('Schloss Oberdiessbach', 7.6256, 46.839, 'schloss'), ('Burgruine Unspunnen', 7.8572, 46.6687, 'ruine'), ('Chuderhüsi-Turm', 7.7184, 46.8686, 'aussicht'), ('Schloss Burgistein', 7.5053, 46.7872, 'schloss'), ('Kirche Faulensee', 7.7024, 46.6763, 'kirche')]: dazu(n, x, y, a)
WICHTIG = ['thun', 'spiez', 'oberhofen', 'schadau', 'huenegg', 'stadtkirche', 'wimmis', 'harder', 'berghaus', 'grandhotel']; L.sort(key=lambda q: WICHTIG.index(q[3]) if q[3] in WICHTIG else 99)
json.dump(L, open(ZIEL, 'w'), ensure_ascii=False); print(len(L), [q[0] for q in L if q[3] not in ('kirche',)])
