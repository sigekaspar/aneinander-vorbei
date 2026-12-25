# Inhalt der Wabenkarte: Linien, Orte, Flugplätze. Punkte in km (Osten, Norden) ab Bern, siehe waben.py.
import sys
from waben import *
AS, H, Q = 'Autostrasse', 'Hauptstrasse', 'Dorfstrasse'
T, U = dict(eb='tief'), dict(eb='unten')
def karte():
    seen()
    for n, e, no in [('Hilterfingen', 16.4, -24), ('Oberhofen', 17.2, -24.7), ('Gunten', 19.9, -26.7), ('Merligen', 22.6, -28.4), ('Beatenbucht', 23.8, -29.2), ('Beatushöhlen', 26.6, -29.8), ('Neuhaus', 28.7, -30.4),
                     ('Spiez', 19.2, -29.1), ('Leissigen', 25.4, -32.6), ('Bönigen', 35.4, -28.8), ('Ringgenberg', 35.4, -27.7), ('Iseltwald', 39.8, -26.7)]: hafen(n, e, no)
    # Flugplätze zuerst: sie brauchen Platz
    flugplatz('Belp', 4.5, -4.3, 'C', 1, gates=(1, 2), label='Bern-Belp')
    flugplatz('Reichenbach', 16.8, -37.2, 'C', 1, n=3, gates=(1, 2))
    flugplatz('Interlaken', 33.8, -31.4, 'B', 1, gates=(1, 2))
    flugplatz('Thun', 10, -21.8, 'B', 1, n=2); flugplatz('Raron', 29.3, -72.6, 'B', 1, n=2)
    p = lambda e, n, r=1.1, **k: ('p', e, n, r, k) if k else ('p', e, n, r)
    st = lambda e, n, r=1.8, **k: p(e, n, r, **k)
    ger = lambda e, n, r=1.6, k=1, **o: ('bf', '', e, n, k, r, o)
    bf = lambda nm, e, n, r=1.3, k=2, **o: ('bf', nm, e, n, k, r, o)
    # ===== Wasser =====
    linie('Aare', 'water', [('see', 'Thunersee', 14.6, -22.6), ('hafen', 'Thun', 14.6, -21.4), p(13, -19.8), p(11.6, -17.4), p(9.7, -13.8), p(8.5, -10), p(7.2, -6.3), p(5.9, -4.3), p(2.7, -2.7), p(0.7, -0.6), p(0.6, 1.4), ('rand', 0.6, 2.2)])
    linie('Schiffskanal', 'water', [('see', 'Thunersee', 29.4, -30.2), ('hafen', 'Interlaken West', 31.2, -29.6)])
    linie('Aare Interlaken', 'water', [('see', 'Brienzersee', 34.6, -28.4), ('hafen', 'Interlaken Ost', 33.4, -28.6), p(32.2, -28.6), p(30.4, -29.4), ('see', 'Thunersee', 29.4, -29.6)])
    linie('Kander', 'water', [('see', 'Thunersee', 15, -27), p(13.8, -29, 0.8), p(14, -31.6), p(16.4, -34.4), p(18, -36), p(18.4, -38), p(16.6, -40.4), p(16, -43), p(17.4, -47), p(17.6, -51.5), p(19, -55)])
    linie('Lonza', 'water', [p(31, -58), p(26.8, -60.8), p(24.8, -63.2), p(24, -68.4), p(23.3, -71)])
    linie('Rhone', 'water', [('rand', -2, -71.7), p(10, -71.6), p(16, -71.2), p(22, -71.4), p(28, -71.3), p(31.7, -71.7), p(35.5, -72.7), p(39.2, -71.5), p(41, -70.8), ('rand', 43.5, -69.4)])
    # ===== Schiene =====
    linie('Bern-Thun', 'rail', [('rand', -4, -0.4), ger(-2.4, -0.4), bf('Bern', 0.1, -0.2), bf('Wankdorf', 1.9, 1.6), bf('Gümligen', 5.1, -1.9), bf('Münsingen', 9.2, -8.6), bf('Kiesen', 10.6, -14.6), bf('Uttigen', 11, -17.4), ger(11.8, -19.4, 1.4),
        ('gl2', 'Thun', 13, -22.4, 1.8, -1, dict(dirs='C')), ger(13.4, -25.4, 1.5, 3), p(15.6, -28.8, 1.3), ('gl2', 'Spiez', 18.4, -30.4, 2.4, 1, dict(dirs='BC')), ger(20.4, -33.3, 1, 3), ger(23, -33.3, 1), bf('Leissigen', 25.4, -33), p(28.1, -31.8, 1.6), bf('Interlaken West', 31, -30.4, 1.6), bf('Interlaken Ost', 33.4, -29.4, 1.6)])
    linie('Gürbetal', 'rail', [('an', 'rail', -2.4, -0.4, 2.5, (-4, -0.4)), p(1.8, -3.4, 1.6), bf('Belp', 3.6, -6.8, 1.8), bf('Toffen', 4.4, -10.3), bf('Seftigen', 7.8, -18), bf('Uetendorf', 9.8, -18.9, dirs='BC'), ('an', 'rail', 11.8, -19.4, 3, (15, -23))])
    linie('Lötschberg', 'rail', [('an', 'rail', 23, -33.3, 2, (17, -29)), ger(22.4, -36, 1.2, 1, dirs='D'), bf('Reichenbach', 20.4, -37.2, dirs='CD'), bf('Frutigen', 17, -40.2, dirs='CD'), ger(16.8, -42.4), ('gl2', 'Kandersteg', 18.2, -50, 2.5, 1, dict(name2='Autoverlad')), p(18.6, -53, 1.6, **U), p(23.6, -61, 1.6),
        ('gl2', 'Goppenstein', 24.4, -64.6, 2.5, -1, dict(name2='Autoverlad')), bf('Hohtenn', 25.4, -69.4), bf('Ausserberg', 31.2, -70.6), bf('Lalden', 36.3, -71.6), ger(39, -70.8, 2), bf('Brig', 41.4, -70, 1.6), ('rand', 43.8, -70.4)])
    linie('Rhonetal', 'rail', [('rand', -4, -72.6), p(14, -72.2, 1.6), bf('Gampel-Steg', 22.6, -72.2), bf('Raron', 27, -72.4), ger(30.6, -73), bf('Visp', 34.1, -73.2), p(37, -72.8, 1.6), ('an', 'rail', 39, -71, 3, (43, -70))])
    linie('Basistunnel', 'rail', [('an', 'rail', 16.8, -42.4, 3, (16.3, -39)), p(17, -45, 2, **T), p(25, -60, 2, **T), p(28.4, -70, 1.8, **T), ('an', 'rail', 30.6, -73.4, 1.9, (35, -73))])
    # ===== Strasse =====
    linie('Hauptstrasse', 'road', [('rand', -4, -1.6), st(0.3, -1.4), st(3.3, -1.6), st(7.6, -5.6), st(9.8, -8.6), st(10.6, -12.2), st(11.6, -14.8), st(13.2, -18.2), st(15, -21), st(13.6, -24.6, 2.4), st(18.6, -30.2, 2), st(22, -34.4, 2), st(25.4, -34.8), st(28.4, -33.4),
        st(31, -30.6, 1.3), st(32.4, -27.2, 1.4), st(35.6, -26.4), st(39.6, -23.4), ('rand', 43.8, -21)], H)
    linie('A6', 'road', [('rand', 6, 2.2), st(7, -1), st(9.6, -5.6), st(12, -10), st(13.4, -13.6), st(16, -17), ('an', 'road', 15.4, -20.6, 2)], AS)
    linie('A8', 'road', [('an', 'road', 23.4, -34.6, 3), st(24.6, -36, 1.8, **U), st(28.4, -34.6, 1.8), st(31, -32), st(35, -32), ('rand', 43.8, -29.6)], AS)
    linie('Seestrasse', 'road', [('an', 'road', 15, -20.6, 2.5), st(16.6, -22.6), st(17.8, -24), st(20, -25.8), st(22.8, -27.6), st(25.4, -28.6), st(28.6, -29), ('an', 'road', 32, -27.4, 2.8)], Q, bue=True)
    linie('Kandertal', 'road', [('an', 'road', 18.8, -30.6, 3), st(20, -34), st(20.4, -36), st(18.6, -40.4), st(18, -46), ('p', 21, -50, 0.8)], H, bue=True)
    linie('A6 Süd', 'road', [('an', 'road', 13, -26, 2.5), st(12.8, -29), st(14.6, -33), st(17.6, -34.8), ('an', 'road', 20.6, -35, 2.5)], AS)
    linie('Kantonsstrasse', 'road', [('rand', -4, -73.6), st(14, -73.2), st(24, -73.6), st(33.6, -74), st(38, -73.4), st(41, -71.4), ('rand', 43.8, -71.2)], H)
    linie('Lötschental', 'road', [st(25.8, -64), st(25, -68), st(24.6, -70.8), ('an', 'road', 24, -73.8, 2.5)], H, bue=True)
    linie('A9', 'road', [('rand', -4, -74.8), st(16, -74.4), st(28, -74.8), ('an', 'road', 32.6, -74, 2.6)], AS)
    linie('Gürbetalstrasse', 'road', [('an', 'road', 1, -1.4, 3), st(2.6, -5), st(4.4, -7.4), st(5, -10.4), st(8.4, -17.2), st(10.6, -20.4), ('an', 'road', 12.6, -25, 3.2)], Q, bue=True)
    linie('Flughafenstrasse', 'road', [('an', 'road', 4, -7, 2.5), ('p', 4.8, -5.8, 1.6)], Q)
    linie('Wankdorf', 'road', [('an', 'road', 3, -1, 2.5), ('p', 2.9, 0.9, 1.4)], Q, bue=True)
    linie('Rubigen', 'road', [('an', 'road', 7.6, -5, 2), ('an', 'road', 9.6, -5.6, 2)], Q, bue=True)
    linie('Thun Nord', 'road', [('an', 'road', 13.2, -16.4, 2.2), ('an', 'road', 16, -17, 2)], Q, bue=True)
    linie('Wilderswil', 'road', [('an', 'road', 33.6, -33.4, 3), ('p', 33.4, -37.2, 1)], Q)
    # ===== Luft: vom Ende der Piste zum Ende der nächsten =====
    luftlinien()
def enden(name):
    P = [p for p, t in FLUG.items() if f'flughafen={name}' in t][0]; d = FLUG[P].split()[1][1]; n = 0
    q = P
    while FLUG.get(geh(q, d), '').startswith('Piste'): q = geh(q, d)
    return geh(P, OPP[d]), OPP[d], geh(q, d), d          # Wabe und Flugrichtung vor dem Anfang bzw. nach dem Ende
def luftlinien():
    a = lambda n: dict(abschnitt=n)
    b0, bd0, b1, bd1 = enden('Bern-Belp'); r0, rd0, r1, rd1 = enden('Reichenbach'); i0, id0, i1, id1 = enden('Interlaken')
    linie('Bern Nord', 'air', [('rand', 0, 2.2), ('hex', b0, OPP[bd0])], eb0='luft', attr=a('Bern Nord'))
    linie('Gürbetal Luft', 'air', [('hex', b1, bd1), ('p', 11, -14, 2), ('p', 15, -21, 2)], eb0='luft', attr=a('Aaretal'))
    e = letzte('Gürbetal Luft'); linie('Thunersee Luft', 'air', [('hex', geh(e[0], e[1]), e[1]), ('p', 21.4, -30.4, 2)], eb0='luft', attr=a('Thunersee'))
    e = letzte('Thunersee Luft'); linie('Kandertal Luft', 'air', [('hex', geh(e[0], e[1]), e[1]), ('hex', r0, OPP[rd0])], eb0='luft', attr=a('Kandertal'))
    linie('Interlaken Luft', 'air', [('an', 'air', 21.4, -30.4, 3), ('hex', i0, OPP[id0])], eb0='luft', attr=a('Leissigen'))
    linie('Brienzersee Luft', 'air', [('hex', i1, id1), ('rand', 43.5, -29)], eb0='luft', attr=a('Brienzersee'))
def letzte(n):
    p, e, x, _ = WEGE[n][-1]; x = x or OPP[e]; t = OCC[('luft', p)]['air']
    if x not in t['arms']: t['arms'].append(x)
    return p, x
FARBE = {'rail': '#222', 'road': '#d33', 'water': '#48c', 'air': '#a5f'}
def bild(datei):
    from PIL import Image, ImageDraw
    S = 26; im_ = Image.new('RGB', (int(COLS * S + 40), int(ROWS * S * W32 + 40)), '#fff'); d = ImageDraw.Draw(im_)
    c = lambda p: ((spalte(p) + (p[1] % 2) / 2 + .5) * S + 10, p[1] * S * W32 + 20)
    for p in ALLE:
        x, y = c(p); g = [(x + S / math.sqrt(3) * math.cos(math.radians(60 * k - 90)), y + S / math.sqrt(3) * math.sin(math.radians(60 * k - 90))) for k in range(6)]
        d.polygon(g, fill='#79b8f0' if p in SEE else '#ddd' if p in FLUG else '#f6f4ea', outline='#ccc')
    for eb in ('tief', 'unten', '', 'oben', 'luft'):
        for (e, p), nets in OCC.items():
            if e != eb: continue
            for n, t in nets.items():
                if n == 'flug': continue
                x, y = c(p); w = {'Autostrasse': 6, 'Hauptstrasse': 4}.get(t['kind'], 3)
                f = FARBE[n] if e not in ('tief', 'unten') else '#999'
                for a in t['arms']:
                    ax, ay = {'A': (.5, -W32), 'B': (1, 0), 'C': (.5, W32), 'D': (-.5, W32), 'F': (-1, 0), 'G': (-.5, -W32)}[a]
                    d.line([(x, y), (x + ax * S / 2, y + ay * S / 2)], fill=f, width=w)
                if 'bahnhof' in t['attr']: d.ellipse([x - 5, y - 5, x + 5, y + 5], fill='#fc0', outline='#000')
                if 'weiche' in t['attr']: d.rectangle([x - 3, y - 3, x + 3, y + 3], fill='#0a0')
                if e == 'oben': d.ellipse([x - 3, y - 3, x + 3, y + 3], outline='#000')
    for p in HAFEN: x, y = c(p); d.rectangle([x - 4, y - 4, x + 4, y + 4], fill='#025')
    im_.save(datei)
if __name__ == '__main__':
    karte(); print(*FEHLER, sep='\n')
    if len(sys.argv) > 1: bild(sys.argv[1])
