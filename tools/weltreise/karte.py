import sys; import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import Karte
K = Karte()
L = K.line
H = 'Hauptstrasse'
# ---------- Schiene ----------
L('rail', [(-1, 3), (26, 3), (26, -1)])                         # West – Hafenstadt – Seeflug – Nord
L('rail', [(4, 3), (4, 4), (11, 4), (11, 3)])                    # Hafenstadt Gleis 2
L('rail', [(21, 3), (21, 4), (25, 4), (25, 3)])                  # Seeflug Gleis 2
L('rail', [(13, 3), (13, 24), (40, 24)])                         # Hafenstadt – Bergstadt – Hafenbach – Ost
L('rail', [(13, 18), (12, 18), (12, 22), (13, 22)])              # Bergstadt Gleis 2
L('rail', [(13, 23), (-1, 23)])                                  # Bergbahn nach Westen
L('rail', [(23, 24), (23, 25), (27, 25), (27, 24)])              # Hafenbach Gleis 2
L('rail', [(20, 3), (20, 24)])                                   # Mittellinie Seeflug – Hafenbach
for x in range(6, 10): K.set((x, 3), bahnhof='Hafenstadt'); K.set((x, 4), bahnhof='Hafenstadt')
for x in range(22, 25): K.set((x, 3), bahnhof='Seeflug'); K.set((x, 4), bahnhof='Seeflug')
for y in range(19, 22): K.set((12, y), bahnhof='Bergstadt'); K.set((13, y), bahnhof='Bergstadt')
for x in range(24, 27): K.set((x, 24), bahnhof='Hafenbach'); K.set((x, 25), bahnhof='Hafenbach')
for y in (7, 8): K.set((13, y), bahnhof='Güterbahnhof')
W = {(4, 3): ('H1', 'W'), (11, 3): ('H2', 'E'), (13, 3): ('H3', 'E'), (20, 3): ('S1', 'E'), (21, 3): ('S2', 'W'), (25, 3): ('S3', 'E'),
     (13, 18): ('B1', 'N'), (13, 22): ('B2', 'S'), (13, 23): ('B3', 'N'), (20, 24): ('M1', 'E'), (23, 24): ('F1', 'W'), (27, 24): ('F2', 'E')}
for p, (n, sp) in W.items(): K.set(p, weiche=n, spitze=sp)
for x in range(15, 19): K.set((x, 3), fern=30)
for y in range(15, 17): K.set((13, y), fern=25)
for x in range(14, 17): K.set((x, 24), fern=40)
for y in list(range(4, 12)) + [15, 16, 18, 19, 21, 22, 23]: K.set((20, y), fern=35)
# ---------- Wasser ----------
L('water', [(-1, 10), (19, 10), (19, 20), (40, 20)])            # Grosser Kanal
L('water', [(-1, 16), (7, 16), (7, 20), (-1, 20)])               # Bergsee
K.set((19, 14), schleuse='Schleuse_Mitte', oben='N')
K.set((34, 20), schleuse='Schleuse_Hafenbach', oben='W')
K.set((7, 18), schleuse='Schleuse_Bergsee', oben='N')
# ---------- Luft ----------
L('air', [(-1, 28), (1, 28)], 'luft', ends=False, abschnitt='Bergstadt_West')
L('air', [(1, 28), (9, 28)], 'piste')
L('air', [(9, 28), (26, 28)], 'luft', ends=False, abschnitt='Bergstadt_Ost')
L('air', [(26, 28), (33, 28)], 'piste')
L('air', [(33, 28), (40, 28)], 'luft', ends=False, abschnitt='Hafenbach_Ost')
L('air', [(28, 8), (36, 8)], 'piste')
L('air', [(36, 8), (40, 8)], 'luft', ends=False, abschnitt='Seeflug_Ost')
for x in range(10, 18): K.set((x, 28), fern=40, abschnitt='Fern_West')
for x in range(18, 26): K.set((x, 28), fern=40, abschnitt='Fern_Ost')
K.set((4, 28), flughafen='Bergstadt'); K.set((30, 28), flughafen='Hafenbach'); K.set((32, 8), flughafen='Seeflug')
def flughafen(px, py, d, gates):
    dy = -1 if d == 'N' else 1
    L('air', [(px, py), (px, py + dy)], 'rollweg', ends=False)
    L('air', [(px, py + dy), (px, py + 2 * dy)], 'rollweg', ends=False)
    K.kind[('air', (px, py + 2 * dy))] = 'vorfeld'
    for (gx, gy), name in gates:
        L('air', [(gx, gy), (px, py + 2 * dy)], 'gate', ends=False); K.kind[('air', (gx, gy))] = 'gate'; K.set((gx, gy), gate=name)
    K.kind[('air', (px, py + dy))] = 'rollweg'
flughafen(8, 28, 'N', [((7, 26), 'B1'), ((9, 26), 'B2'), ((8, 25), 'B3')])
flughafen(27, 28, 'N', [((26, 26), 'C1'), ((28, 26), 'C2')])
flughafen(31, 8, 'N', [((30, 6), 'A1'), ((32, 6), 'A2'), ((31, 5), 'A3')])
# ---------- Strassen ----------
L('road', [(-1, 1), (40, 1)], H)
L('road', [(2, -1), (2, 30)], H)
L('road', [(2, 6), (17, 6)])
L('road', [(8, 6), (8, 12)])
L('road', [(2, 8), (8, 8)])
L('road', [(2, 12), (37, 12)])
L('road', [(17, 5), (17, 26)])
L('road', [(2, 17), (39, 17)], H)
L('road', [(6, 17), (6, 30)])
L('road', [(2, 22), (11, 22)])
L('road', [(11, 17), (11, 26)])
L('road', [(11, 26), (24, 26), (24, 27), (22, 27), (22, 26)])
L('road', [(22, 17), (22, 26)])
L('road', [(22, 22), (37, 22)])
L('road', [(33, 1), (33, 30)])
L('road', [(37, 12), (37, 26)])
L('road', [(29, 26), (37, 26)])
L('road', [(23, 5), (23, 12)])
L('road', [(27, 1), (27, 12)])
L('road', [(29, 1), (29, 12)])
L('road', [(35, 1), (35, 12)])
L('road', [(27, 4), (37, 4)])
L('road', [(23, 5), (27, 5)])
L('road', [(2, 14), (17, 14)])
L('road', [(15, 6), (15, 14)])
L('road', [(5, 6), (5, 14)])
L('road', [(23, 10), (37, 10)])
L('road', [(17, 15), (37, 15)])
L('road', [(22, 15), (22, 17)])
L('road', [(26, 15), (26, 22)])
L('road', [(30, 15), (30, 22)])
L('road', [(2, 24), (11, 24)])
L('road', [(4, 17), (4, 24)])
L('road', [(9, 17), (9, 24)])
L('road', [(14, 17), (14, 22), (17, 22)])
L('road', [(37, 4), (38, 4)])
L('road', [(38, 1), (38, 7)])
L('water', [(36, -1), (36, 2), (40, 2)])
L('rail', [(20, 13), (31, 13), (31, 14), (20, 14)])         # Schlaufe Mittelland
K.set((20, 13), weiche='M2', spitze='N'); K.set((20, 14), weiche='M3', spitze='S')
for x in range(24, 28): K.set((x, 13), bahnhof='Mittelland')
for y in (19, 20): K.set((11, y), tunnel=True)
# Parkplätze (Umladen: wer wartet, steht dort; wer ankommt, parkiert)
PARK = {(4, 9): 'E', (12, 7): 'N', (10, 21): 'E', (5, 26): 'E', (15, 20): 'W', (8, 18): 'N', (7, 21): 'W', (25, 27): 'W', (23, 21): 'W'}
for p, z in PARK.items():
    assert p not in K.nets, p
    K.nets[p] = {'park'}; K.set(p, custom=f'Parkplatz zufahrt={z}')
if __name__ == '__main__':
    print(K.ascii()); print(K.check())
