# Wie weit liegt jeder Ort auf der Karte von seiner echten Lage weg? python3 tools/realewelt/abweichung.py
# Echte Lage in km ab Bern (LV95 2600/1200, Ost und Nord), aus Overture Maps / OpenStreetMap; Kartenlage in Kacheln (Kachelmitte).
import numpy as np
O = {'Bern': (.1,-.2, 1.5,3.5), 'Flughafen Belp': (4.5,-4.3, 7.5,9), 'Münsingen': (9.2,-8.6, 13,9.5), 'Thun': (14.6,-21.8, 14.5,22), 'Hilterfingen': (16.7,-24, 18.5,20.5),
 'Gunten': (20,-26.5, 21.5,24), 'Merligen': (22.8,-28.3, 23.5,25.5), 'Beatenbucht': (23.5,-29.4, 24.5,26.5), 'Spiez': (18.5,-29.4, 17,28.5), 'Leissigen': (25.4,-32.8, 26,31.5),
 'Interlaken West': (31.6,-29.7, 30.5,29.5), 'Interlaken Ost': (32.9,-28.9, 35,28.5), 'Reichenbach': (19.2,-36.2, 18.5,36.5), 'Frutigen': (16.3,-40.2, 16.5,42.5),
 'Kandersteg': (17.9,-50.6, 20.5,50.5), 'Goppenstein': (24.3,-64.8, 24.5,57.5), 'Visp': (34.1,-72.9, 34.5,65.5), 'Brig': (42.3,-70.1, 39.5,61.5)}
n = list(O); A = np.array([O[k] for k in n])
kx, x0 = np.polyfit(A[:,0], A[:,2], 1); ky, y0 = np.polyfit(-A[:,1], A[:,3], 1)
print(f'1 Kachel = {1/kx:.2f} km West–Ost, {1/ky:.2f} km Nord–Süd')
dx = (A[:,2]-x0)/kx - A[:,0]; dy = (A[:,3]-y0)/ky + A[:,1]; d = np.hypot(dx, dy)
for i in np.argsort(-d): print(f'{n[i]:16s} {d[i]:.1f} km (Ost {dx[i]:+.1f}, Süd {dy[i]:+.1f})')
print(f'Mittel {d.mean():.1f} km')
