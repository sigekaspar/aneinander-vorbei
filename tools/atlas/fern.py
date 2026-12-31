"""Grobe Höhen rundum für die Fernsicht beim Fliegen: python3 fern.py <Ordner mit N46E007.hgt, N46E008.hgt, N47E007.hgt> <Ziel.gz>
Quelle wie hoehen.py. Ergebnis: JSON-Kopf, Zeilenende, Höhen in 20-m-Stufen, ein Byte, als Unterschied nach links. Gipfel bleiben erhalten."""
import sys, gzip, json
import numpy as np
Q, ZIEL = sys.argv[1:3]; LON, LAT, DX, DY, B, H = 7.0, 47.15, 1 / 120, 1 / 160, 181, 145
K = {(46, 7): 'N46E007', (46, 8): 'N46E008', (47, 7): 'N47E007'}; A = {k: np.fromfile(f'{Q}/{v}.hgt', '>i2').reshape(3601, 3601) for k, v in K.items()}
g = np.zeros((int(1.25 * 3600) + 1, int(1.6 * 3600) + 1), 'float32'); O = 47.2  # Nordrand; Spalten ab 7.0
for (la, lo), a in A.items():
    for z in range(g.shape[0]):
        r = round((la + 1 - (O - z / 3600)) * 3600)
        if 0 <= r <= 3600: s = (lo - 7) * 3600; b = min(3601, g.shape[1] - s); g[z, s:s + b] = a[r, :b]
s8 = 3600; nord = int((O - 47) * 3600); g[:nord, s8 + 1:] = g[nord, s8 + 1:][None, :]  # nordöstliche Ecke fehlt: weiterziehen
q = np.zeros((H, B), 'uint8')
for z in range(H):
    for s in range(B):
        a, b = round((O - LAT + z * DY) * 3600), round(s * DX * 3600); F = g[max(0, a - 11):a + 12, max(0, b - 15):b + 16]; m, x = F.mean(), F.max(); w = min(1, max(0, (m - 900) / 900)) * .6; q[z, s] = min(255, max(0, round((m * (1 - w) + x * w) / 20)))
d = np.diff(q.astype(int), axis=1, prepend=0).astype('uint8')
open(ZIEL, 'wb').write(gzip.compress(json.dumps({"lon": LON, "lat": LAT, "dx": DX, "dy": DY, "b": B, "h": H, "m": 20}).encode() + b'\n' + d.tobytes(), 9)); print(q.min() * 20, q.max() * 20, len(open(ZIEL, 'rb').read()))
