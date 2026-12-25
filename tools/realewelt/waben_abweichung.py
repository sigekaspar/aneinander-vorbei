# Wie weit liegt jeder Bahnhof der Wabenkarte von seiner echten Lage weg? python3 tools/realewelt/waben_abweichung.py
import waben_karte as wk
from waben import HAFEN, ORTE_BF, echt, km
import math
ECHT = {'Bern': (.1, -.2), 'Münsingen': (9.2, -8.6), 'Thun': (14.6, -21.8), 'Spiez': (18.5, -29.4), 'Leissigen': (25.4, -32.8), 'Interlaken West': (31.6, -29.7), 'Interlaken Ost': (32.9, -28.9),
 'Reichenbach': (19.2, -36.2), 'Frutigen': (16.3, -40.2), 'Kandersteg': (17.9, -50.6), 'Goppenstein': (24.3, -64.8), 'Visp': (34.1, -72.9), 'Brig': (42.3, -70.1),
 'Oberhofen': (17.2, -24.7), 'Gunten': (20, -26.5), 'Merligen': (22.8, -28.3), 'Beatenbucht': (23.5, -29.4)}
wk.karte(); D = {}
for n, p in ECHT.items():
    W = ORTE_BF.get(n) or [h for h, m in HAFEN.items() if m == n]
    x, y = (sum(q) / len(W) for q in zip(*map(km, W))); D[n] = math.hypot(x - p[0], echt((x, y))[1] - p[1])
for n, d in sorted(D.items(), key=lambda q: -q[1]): print(f'{n:16s} {d:.1f} km')
print(f'Mittel {sum(D.values()) / len(D):.1f} km')
