# Kartenbau mit Linienzügen: jede Linie verbindet Kacheln eines Netzes; Kreuzungen verschiedener Netze werden erkannt.
DIRS = {'N': (0, -1), 'S': (0, 1), 'E': (1, 0), 'W': (-1, 0)}
OPP = {'N': 'S', 'S': 'N', 'E': 'W', 'W': 'E'}
COLS, ROWS = 40, 30
class Karte:
    def __init__(s):
        s.arms = {}   # (net,(x,y)) -> set
        s.kind = {}   # (net,(x,y)) -> art (road kind / 'luft' / 'piste' / 'rollweg' / 'vorfeld')
        s.attr = {}   # (x,y) -> dict extra
        s.nets = {}   # (x,y) -> set(net)
    def _add(s, net, p, d, kind):
        if not (0 <= p[0] < COLS and 0 <= p[1] < ROWS): return
        s.arms.setdefault((net, p), set()).add(d)
        s.nets.setdefault(p, set()).add(net)
        if kind: s.kind[(net, p)] = kind
    def line(s, net, pts, kind=None, ends=True, **attr):
        """pts: Eckpunkte; ausserhalb der Karte = Ausgang zum Rand"""
        cells = []
        for a, b in zip(pts, pts[1:]):
            dx = (b[0] > a[0]) - (b[0] < a[0]); dy = (b[1] > a[1]) - (b[1] < a[1])
            assert dx == 0 or dy == 0, (a, b)
            x, y = a
            while (x, y) != tuple(b):
                cells.append((x, y)); x += dx; y += dy
        cells.append(tuple(pts[-1]))
        for i, c in enumerate(cells):
            if i > 0:
                p = cells[i - 1]
                d = [k for k, v in DIRS.items() if v == (p[0] - c[0], p[1] - c[1])][0]
                kc = kind if (ends or i < len(cells) - 1) else None
                kp = kind if (ends or i - 1 > 0) else None
                s._add(net, c, d, kc); s._add(net, p, OPP[d], kp)
            if not ends and i in (0, len(cells) - 1): continue
            if 0 <= c[0] < COLS and 0 <= c[1] < ROWS:
                s.nets.setdefault(c, set()).add(net)
                if kind: s.kind[(net, c)] = kind
                if attr:
                    s.attr.setdefault(c, {}).update(attr)
        return cells
    def set(s, p, **a): s.attr.setdefault(tuple(p), {}).update(a)
    def tile(s, p):
        A = lambda n: ''.join(d for d in 'NESW' if d in s.arms.get((n, p), set()))
        nets = s.nets.get(p, set()); at = s.attr.get(p, {})
        if not nets: return None
        if 'custom' in at: return at['custom']
        if nets == {'park'}: return at['custom']
        if nets == {'road'}:
            k = s.kind.get(('road', p), 'Dorfstrasse')
            r = f"{k} {A('road')}"
            if at.get('tunnel'): r += ' tunnel'
            if at.get('extra'): r += ' ' + at['extra']
            return r
        if nets == {'rail'}:
            a = A('rail')
            if at.get('fern'): return f"Fern Gleis {a} km={at['fern']}"
            if len(a) == 3:
                w = at['weiche']; sp = at['spitze']
                straight = [d for d in a if OPP[d] in a]
                ast = [d for d in a if d not in straight][0]
                g = ''.join(d for d in 'NS' if d in straight) or ''.join(d for d in 'EW' if d in straight)
                g = g if len(g) == 2 else ''.join(straight)
                return f"Gleis {'NS' if 'N' in straight else 'EW'} weiche={w} abzweig={sp}{ast}"
            r = f"Gleis {a}"
            if at.get('bahnhof'): r += f" bahnhof={at['bahnhof']}"
            return r
        if nets == {'water'}:
            a = A('water')
            if at.get('schleuse'):
                return f"Schleuse {a} oben={at['oben']} stand={at.get('stand','unten')} name={at['schleuse']}"
            return f"Wasser {a}"
        if nets == {'air'}:
            a = A('air'); k = s.kind.get(('air', p))
            if k == 'piste':
                r = 'Piste EW'
                if 'N' in a: r += ' ausfahrt=N'
                if 'S' in a: r += ' ausfahrt=S'
                if at.get('flughafen'): r += f" flughafen={at['flughafen']}"
                return r
            if k == 'luft':
                r = (f"Fern Luft {a} km={at['fern']}" if at.get('fern') else f"Luft {a}") + f" abschnitt={at['abschnitt']}"
                return r
            if k == 'rollweg': return f"Rollweg {a}"
            if k == 'vorfeld': return f"Vorfeld {a}"
            if k == 'gate': return f"Gate {a} name={at['gate']}"
        if nets == {'road', 'rail'}:
            k = s.kind.get(('road', p), 'Dorfstrasse'); ra = A('rail')
            return f"{k} {A('road')} bahn={'NS' if 'N' in ra else 'EW'}"
        if nets == {'road', 'water'}:
            return f"Brücke {A('road')}"
        if nets == {'rail', 'water'}:
            return f"Gleis {A('rail')} brücke"
        if nets == {'road', 'air'}:
            k = s.kind.get(('road', p), 'Dorfstrasse')
            return f"{k} {A('road')} piste=EW"
        raise Exception(f"Kreuzung geht nicht bei {p}: {nets}")
    def check(s):
        bad = []
        for (n, p), a in s.arms.items():
            if n in ('rail', 'water') and len(a) not in (2, 3): bad.append((p, n, a))
            if n == 'water' and len(a) != 2: bad.append((p, n, a))
            if n == 'rail' and len(a) == 3 and 'weiche' not in s.attr.get(p, {}): bad.append((p, 'weiche fehlt', a))
        return bad
    def ascii(s):
        ch = {'road': '+', 'rail': 'G', 'water': '~', 'air': 'P'}
        out = ['   ' + ''.join(str(x % 10) for x in range(COLS))]
        for y in range(ROWS):
            row = ''
            for x in range(COLS):
                n = s.nets.get((x, y), set()); at = s.attr.get((x, y), {})
                if not n: c = '.'
                elif n == {'park'}: c = 'p'
                elif len(n) == 2: c = {frozenset({'road','rail'}): 'X', frozenset({'road','water'}): 'K', frozenset({'rail','water'}): '=', frozenset({'road','air'}): 'Y'}.get(frozenset(n), '?')
                else:
                    net = list(n)[0]; c = ch[net]
                    if net == 'rail' and at.get('fern'): c = 'F'
                    if net == 'rail' and at.get('bahnhof'): c = 'B'
                    if net == 'rail' and 'weiche' in at: c = 'W'
                    if net == 'water' and at.get('schleuse'): c = 'S'
                    if net == 'air':
                        c = {'piste': 'P', 'luft': 'f' if at.get('fern') else 'l', 'rollweg': 'r', 'vorfeld': 'v', 'gate': 'g'}[s.kind[('air', (x, y))]]
                    if net == 'road' and at.get('tunnel'): c = 't'
                row += c
            out.append(f'{y:2} ' + row)
        return '\n'.join(out)
