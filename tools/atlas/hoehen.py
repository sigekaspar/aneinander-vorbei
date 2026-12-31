"""Höhen für spiel/: python3 hoehen.py <N46E007.hgt> <Ziel.gz> <lon0> <lat0> <lon1> <lat1>
Quelle: elevation-tiles-prod (skadi, 1 Bogensekunde). Ergebnis: JSON-Kopf, Zeilenende, Höhen in ganzen Metern (Raster 2 Bogensekunden),
zweifach als Unterschied (links, oben), int16."""
import sys, gzip, json
import numpy as np
Q, ZIEL = sys.argv[1:3]; lo0, la0, lo1, la1 = map(float, sys.argv[3:7]); GRAD = 1 / 1800
a = np.fromfile(Q, '>i2').reshape(3601, 3601); LAT, LON = 47, 7
z0, z1, s0, s1 = int((LAT - la1) * 3600) // 2 * 2 - 4, int((LAT - la0) * 3600) + 6, int((lo0 - LON) * 3600) // 2 * 2 - 4, int((lo1 - LON) * 3600) + 6
b = a.astype(float); m = (b[z0-1:z1-1, s0:s1] + b[z0+1:z1+1, s0:s1] + b[z0:z1, s0-1:s1-1] + b[z0:z1, s0+1:s1+1] + 2 * b[z0:z1, s0:s1]) / 6
q = np.round(m[::2, ::2]).astype('int16'); d = np.diff(np.diff(q, axis=1, prepend=0), axis=0, prepend=0).astype('<i2')
kopf = json.dumps({"lon": LON + s0 / 3600, "lat": LAT - z0 / 3600, "grad": GRAD, "b": q.shape[1], "h": q.shape[0]})
roh = d.tobytes(); roh = roh[0::2] + roh[1::2]
open(ZIEL, 'wb').write(gzip.compress(kopf.encode() + b'\n' + roh, 9)); print(q.shape, q.min(), q.max(), len(open(ZIEL, 'rb').read()) // 1024, 'KB')
