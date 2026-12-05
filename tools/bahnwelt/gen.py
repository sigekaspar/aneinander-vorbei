#!/usr/bin/env python3
"""Bahnwelt · Talbahn – erster Analog-Test. Erzeugt SVG-Seiten (mm) -> PDF."""
import math, os, subprocess

OUT = os.path.dirname(os.path.abspath(__file__))
HAND = "Patrick Hand"
SANS = "Atkinson Hyperlegible"
F = 15  # 1 Bahnfeld = 15 mm = 1 Kachel/Wabe

COL = {
    "IC 1": "#d8343a", "R 2": "#2f6fd1", "G 3": "#8a5a2b", "R 4": "#2e9d5b",
    "rot": "#d8343a", "gleis": "#e6e0d3", "rand": "#7a7a7a", "perron": "#efe3b8",
    "fluss": "#cfe6f6", "wald": "#dcefd2", "haus": "#e6e6e6", "text": "#222",
    "grau": "#8a8a8a", "gruen": "#2e9d5b",
}
PLAETTCHEN = {  # Abschnitt -> (Farbe, Beschreibung, Felder)
    "S1": ("#5b8bd6", "Seedorf Gleis 1", 3), "S2": ("#5b8bd6", "Seedorf Gleis 2", 3),
    "S3": ("#5b8bd6", "Seedorf Gleis 3", 2),
    "SM": ("#e08a2e", "Strecke Seedorf–Mühle", 7), "MB": ("#e08a2e", "Strecke Mühle–Bergli", 4),
    "B1": ("#3fa36a", "Bergli Gleis 1", 3), "B2": ("#3fa36a", "Bergli Gleis 2", 2),
    "BA": ("#c4569b", "Strecke Bergli–Abzweig", 4), "AT": ("#c4569b", "Strecke Abzweig–Talstadt", 3),
    "K": ("#8a5a2b", "Kieswerk", 3),
    "T1": ("#7b62c9", "Talstadt Gleis 1", 3), "T2": ("#7b62c9", "Talstadt Gleis 2", 3),
    "T3": ("#7b62c9", "Talstadt Gleis 3", 2),
}


def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def T(x, y, s, size=5, font=SANS, weight="normal", anchor="start", fill=COL["text"], extra=""):
    return (f'<text x="{x:.2f}" y="{y:.2f}" font-family="{font}" font-size="{size}" '
            f'font-weight="{weight}" text-anchor="{anchor}" fill="{fill}" {extra}>{esc(s)}</text>')


def lines(x, y, rows, size=4.2, lh=None, **kw):
    lh = lh or size * 1.32
    out = []
    for i, r in enumerate(rows):
        if isinstance(r, tuple):
            out.append(T(x, y + i * lh, r[0], size, weight="bold", **kw))
        else:
            out.append(T(x, y + i * lh, r, size, **kw))
    return "\n".join(out)


def page(w, h, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}mm" height="{h}mm" '
            f'viewBox="0 0 {w} {h}"><rect width="{w}" height="{h}" fill="#fff"/>\n{body}\n</svg>')


# ---------- Geometrie ----------
def plen(pts):
    return sum(math.dist(pts[i], pts[i + 1]) for i in range(len(pts) - 1))


def at(pts, s):
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        d = math.dist(a, b)
        if s <= d or i == len(pts) - 2:
            t = s / d
            return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), ((b[0] - a[0]) / d, (b[1] - a[1]) / d)
        s -= d


def ppath(pts):
    return "M" + " L".join(f"{x:.2f},{y:.2f}" for x, y in pts)


def band(pts, n=0, w=9, color=None):
    color = color or COL["gleis"]
    o = [f'<path d="{ppath(pts)}" fill="none" stroke="{COL["rand"]}" stroke-width="{w+0.9}" stroke-linejoin="round"/>',
         f'<path d="{ppath(pts)}" fill="none" stroke="{color}" stroke-width="{w}" stroke-linejoin="round"/>']
    if n:
        L = plen(pts)
        for k in range(1, n):
            (x, y), (dx, dy) = at(pts, L * k / n)
            nx, ny = -dy, dx
            o.append(f'<line x1="{x+nx*w/2:.2f}" y1="{y+ny*w/2:.2f}" x2="{x-nx*w/2:.2f}" y2="{y-ny*w/2:.2f}" '
                     f'stroke="#fff" stroke-width="0.9"/>')
    # Schienen (dünn)
    o.append(f'<path d="{ppath(pts)}" fill="none" stroke="#9a9a9a" stroke-width="0.35" stroke-dasharray="1.2 1.6"/>')
    return "\n".join(o)


def connector(a, b):
    return band([a, b], 0, 7, "#e4e4e4")


def prellbock(p, d):
    x, y = p
    nx, ny = -d[1], d[0]
    return (f'<line x1="{x+nx*5.5:.2f}" y1="{y+ny*5.5:.2f}" x2="{x-nx*5.5:.2f}" y2="{y-ny*5.5:.2f}" '
            f'stroke="#333" stroke-width="2.2" stroke-linecap="round"/>')


def signal(p, d, off=11, r=6):
    """Signal rechts der Fahrtrichtung. Leer = rot (Halt). Plättchen darauf = Fahrt frei."""
    x, y = p
    nx, ny = -d[1], d[0]
    cx, cy = x + nx * off, y + ny * off
    ax, ay = cx + d[0] * (r + 2.2), cy + d[1] * (r + 2.2)
    tri = [(ax + d[0] * 2.2, ay + d[1] * 2.2), (ax + nx * 1.7, ay + ny * 1.7), (ax - nx * 1.7, ay - ny * 1.7)]
    return (f'<line x1="{x+nx*4.8:.2f}" y1="{y+ny*4.8:.2f}" x2="{cx-nx*r:.2f}" y2="{cy-ny*r:.2f}" stroke="#555" stroke-width="0.6"/>'
            f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{r}" fill="#fff" stroke="{COL["rot"]}" stroke-width="1.8"/>'
            f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{r-2.4}" fill="#fbe3e3"/>'
            f'<path d="M{tri[0][0]:.2f},{tri[0][1]:.2f} L{tri[1][0]:.2f},{tri[1][1]:.2f} L{tri[2][0]:.2f},{tri[2][1]:.2f}Z" fill="#555"/>')


def knoten(c, name, pos):
    """Weichen-Knoten (zählt als 1 Feld). pos = [(label,(x,y))] Weichenstellungen."""
    x, y = c
    o = [f'<circle cx="{x}" cy="{y}" r="6.5" fill="#fff" stroke="#333" stroke-width="1.1"/>',
         T(x, y + 1.6, name, 4.6, HAND, anchor="middle")]
    for lab, (px, py) in pos:
        o.append(f'<circle cx="{px}" cy="{py}" r="3.1" fill="#fff8d6" stroke="#b59a2a" stroke-width="0.5"/>')
        o.append(T(px, py + 1.2, lab, 3.2, SANS, "bold", "middle", "#6b5a12"))
    return "\n".join(o)


def badge(x, y, code, sub=None):
    c = PLAETTCHEN[code][0]
    w = 5 + 3.2 * len(code)
    o = [f'<rect x="{x-w/2:.2f}" y="{y-4.5:.2f}" width="{w:.2f}" height="8" rx="4" fill="{c}"/>',
         T(x, y + 1.6, code, 5, SANS, "bold", "middle", "#fff")]
    if sub:
        o.append(T(x, y + 8.3, sub, 3.3, SANS, anchor="middle", fill="#555"))
    return "\n".join(o)


def perron(x1, x2, y, h=4.5):
    return f'<rect x="{x1}" y="{y-h/2}" width="{x2-x1}" height="{h}" rx="1" fill="{COL["perron"]}" stroke="#c9b67a" stroke-width="0.3"/>'


def wald(cx, cy, n=7, s=1.0, seed=1):
    import random
    rnd = random.Random(seed)
    o = []
    for _ in range(n):
        o.append(f'<circle cx="{cx+rnd.uniform(-14,14)*s:.1f}" cy="{cy+rnd.uniform(-9,9)*s:.1f}" r="{rnd.uniform(5,8)*s:.1f}" fill="{COL["wald"]}"/>')
    for _ in range(n):
        x, y = cx + rnd.uniform(-13, 13) * s, cy + rnd.uniform(-8, 8) * s
        o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="1.6" fill="#a9d39a"/>')
    return "\n".join(o)


def haeuser(lst):
    return "\n".join(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="0.8" fill="{COL["haus"]}" stroke="#bdbdbd" stroke-width="0.3"/>'
                     for x, y, w, h in lst)


# ---------- Seite 1: Spielplan A3 ----------
def knoten2(c, branches, r=9):
    """Knoten = 1 Feld. Gelbe Punkte innen = Weichenstellungen (Richtung zum Gleis)."""
    x, y = c
    o = [f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" stroke="#333" stroke-width="1.1"/>']
    for lab, ang in branches:
        a = math.radians(ang)
        px, py = x + math.cos(a) * 5.3, y - math.sin(a) * 5.3
        o.append(f'<circle cx="{px:.2f}" cy="{py:.2f}" r="2.4" fill="#fff3b8" stroke="#b59a2a" stroke-width="0.4"/>')
        o.append(T(px, py + 1.0, lab, 2.8, SANS, "bold", "middle", "#5a4a08"))
    return "\n".join(o)


def spielplan():
    W, H = 420, 297
    f = 16
    b = []
    # Landschaft
    b.append(f'<path d="M205,18 C250,60 180,110 205,160 S262,215 236,236 S220,268 246,297" fill="none" stroke="{COL["fluss"]}" stroke-width="16" stroke-linecap="round"/>')
    b.append(T(214, 52, "Talbach", 6, HAND, fill="#6fa3c8", extra='transform="rotate(68 214 52)"'))
    b += [wald(140, 185, 9, 1.2, 3), wald(300, 255, 8, 1.1, 5), wald(290, 115, 6, 1.0, 8),
          wald(406, 175, 6, 0.9, 11), wald(160, 282, 6, 0.9, 13), wald(395, 255, 7, 1.0, 21)]
    b.append(haeuser([(88, 276, 10, 7), (102, 279, 8, 6), (116, 275, 11, 8), (100, 287, 9, 6),
                      (300, 12, 10, 8), (314, 14, 9, 7), (328, 11, 12, 9), (346, 15, 8, 7),
                      (178, 266, 10, 8)]))
    b.append(f'<rect x="398" y="46" width="18" height="26" rx="1.5" fill="#efe6da" stroke="#b9a68c" stroke-width="0.4"/>')
    b.append(f'<path d="M400,72 l4,-9 l4,9 Z M407,72 l4,-7 l4,7 Z" fill="#d9c9b0"/>')
    b.append(T(407, 42, "Kieswerk", 5.5, HAND, anchor="middle"))

    yS, yB = 250, 190
    S, Bw, Bo, A, Tk = (86, yS), (262, yB), (344, yB), (372, 131), (372, 67)
    tr = {  # Abschnitt-Gleise: Punkte (von Knoten weg bzw. in Fahrtrichtung West->Ost) und Felder
        "S2": ([(72, yS - 26), (24, yS - 26)], 3), "S1": ([(72, yS), (24, yS)], 3), "S3": ([(72, yS + 26), (40, yS + 26)], 2),
        "SM": ([(94, yS), (206, yS)], 7),
        "MB": ([(206, yS), (218, yS), (256.5, yB + 5.5)], 4),
        "B1": ([(279, yB), (327, yB)], 3), "B2": ([(287, yB - 26), (319, yB - 26)], 2),
        "BA": ([(352, yB), (368, yB), (372, yB - 4), (372, 139)], 4),
        "AT": ([(372, 123), (372, 75)], 3),
        "K": ([(377.7, 125.3), (392, 111), (400, 103), (400, 80)], 3),
        "T2": ([(352, 41), (304, 41)], 3), "T1": ([(352, 67), (304, 67)], 3), "T3": ([(352, 93), (320, 93)], 2),
    }
    # Bahnsteige
    b += [perron(24, 72, yS - 35.5), perron(24, 56, yS - 9.5), perron(40, 56, yS + 16.5),
          perron(174, 200, yS - 9.5),
          perron(303, 319, yB - 35.5), perron(279, 311, yB + 9.5),
          perron(304, 336, 31.5), perron(304, 336, 57.5), perron(320, 336, 83.5)]
    # Brücke
    b.append(f'<path d="M222,244 L240,217" fill="none" stroke="#e7dac2" stroke-width="18" stroke-linecap="butt"/>')
    # Verbindungen (ohne Felder)
    for yy in (yS - 26, yS, yS + 26):
        b.append(connector(S, (72, yy)))
    b += [connector(Bw, (279, yB)), connector(Bw, (287, yB - 26)), connector((319, yB - 26), Bo), connector((327, yB), Bo)]
    for yy in (41, 67, 93):
        b.append(connector(Tk, (352, yy)))
    b.append(huegel(142, yS, 44, 19))
    b.append(T(142, yS - 14, "Tunnel", 4.5, HAND, anchor="middle", fill="#9a8460"))
    for code, (pts, n) in tr.items():
        b.append(band(pts, n))
    b.append(zone(tr["SM"][0], 7, 1, 4, "tunnel"))
    b.append(zone(tr["MB"][0], 4, 0, 1, "kurve"))
    b.append(zone(tr["BA"][0], 4, 0, 1, "kurve"))
    b += [prellbock((24, yS - 26), (-1, 0)), prellbock((24, yS), (-1, 0)), prellbock((40, yS + 26), (-1, 0)),
          prellbock((304, 41), (-1, 0)), prellbock((304, 67), (-1, 0)), prellbock((320, 93), (-1, 0)),
          prellbock((400, 80), (0, -1))]
    # Knoten
    b.append(knoten2(S, [("1", 180), ("2", 118), ("3", 242)]))
    b.append(knoten2(Bw, [("1", 0), ("2", 60)]))
    b.append(knoten2(Bo, [("1", 180), ("2", 120)]))
    b.append(knoten2(A, [("T", 95), ("K", 35)]))
    b.append(knoten2(Tk, [("1", 180), ("2", 118), ("3", 242)]))

    # Signale: (Gleis, Ende 0=Anfang/1=Ende, Seite +1 rechts / -1 links)
    def sig(code, end, side=1, dist=8):
        pts, _ = tr[code]
        L = plen(pts)
        s = dist if end == 0 else L - dist
        p, d = at(pts, s)
        if end == 0:
            d = (-d[0], -d[1])
        if side < 0:
            d2 = (-d[0], -d[1])
            out = signal(p, d2)
            # Pfeil trotzdem in Fahrtrichtung: Signal links zeichnen
            x, y = p; nx, ny = d[1], -d[0]
            cx, cy = x + nx * 11, y + ny * 11
            r = 6
            ax, ay = cx + d[0] * (r + 2.2), cy + d[1] * (r + 2.2)
            px_, py_ = -d[1], d[0]
            tri = [(ax + d[0] * 2.2, ay + d[1] * 2.2), (ax + px_ * 1.7, ay + py_ * 1.7), (ax - px_ * 1.7, ay - py_ * 1.7)]
            return (f'<line x1="{x+nx*4.8:.2f}" y1="{y+ny*4.8:.2f}" x2="{cx-nx*r:.2f}" y2="{cy-ny*r:.2f}" stroke="#555" stroke-width="0.6"/>'
                    f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{r}" fill="#fff" stroke="{COL["rot"]}" stroke-width="1.8"/>'
                    f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{r-2.4}" fill="#fbe3e3"/>'
                    f'<path d="M{tri[0][0]:.2f},{tri[0][1]:.2f} L{tri[1][0]:.2f},{tri[1][1]:.2f} L{tri[2][0]:.2f},{tri[2][1]:.2f}Z" fill="#555"/>')
        return signal(p, d)
    sigs = [("S2", 0), ("S1", 0), ("S3", 0),          # Seedorf Ausfahrt Richtung Osten
            ("SM", 0), ("SM", 1), ("MB", 0), ("MB", 1),
            ("B1", 0), ("B2", 0), ("B1", 1), ("B2", 1),
            ("BA", 0), ("BA", 1), ("AT", 0), ("AT", 1), ("K", 0, -1),
            ("T2", 0), ("T1", 0), ("T3", 0)]
    for s_ in sigs:
        b.append(sig(*s_))

    # Beschriftung
    b.append(T(48, yS - 41, "Seedorf", 8, HAND, anchor="middle"))
    b.append(T(187, yS - 15, "Mühle", 7, HAND, anchor="middle"))
    b.append(T(300, yB - 52, "Bergli", 8, HAND, anchor="middle"))
    b.append(T(326, 25, "Talstadt", 8, HAND, anchor="middle"))
    b.append(T(390, 141, "Abzweig", 5.5, HAND, anchor="start"))
    b.append(T(95, 150, "Platz zum Zeichnen: Häuser, Berge, Tiere …", 5, HAND, anchor="middle", fill="#b5b5b5"))
    for (x, y, g) in ((18, yS - 26, "2"), (18, yS, "1"), (34, yS + 26, "3"), (298, 41, "2"), (298, 67, "1"), (314, 93, "3"),
                      (281, yB - 26, "2"),):
        b.append(T(x, y + 1.8, g, 5, SANS, "bold", "end", "#555"))
    b.append(T(409, 76, "K", 5, SANS, "bold", "start", "#555"))

    # Titel + Legende
    b.append(T(15, 22, "Bahnwelt · Talbahn", 13, HAND))
    b.append(T(15, 30, "Spielplan für den Analog-Test · Version 2 · A3, 100 % drucken", 4.2, SANS, fill="#555"))
    lx, ly = 18, 44
    b.append(f'<rect x="{lx-5}" y="{ly-8}" width="150" height="110" rx="3" fill="#fafafa" stroke="#ddd" stroke-width="0.4"/>')
    b.append(knoten2((lx + 8, ly + 1), [("1", 180), ("2", 45)]))
    b.append(lines(lx + 20, ly + 0, ["Knoten mit Weiche – zählt als 1 Feld.", "Weichenstein auf die gelbe Zahl legen."], 3.7, 4.8))
    b.append(f'<circle cx="{lx+8}" cy="{ly+16}" r="6" fill="#fff" stroke="{COL["rot"]}" stroke-width="1.8"/><circle cx="{lx+8}" cy="{ly+16}" r="3.6" fill="#fbe3e3"/>')
    b.append(gruener_stein(lx + 25, ly + 16, 5))
    b.append(lines(lx + 34, ly + 15, ["Signal leer = rot = HALT.", "Grüner Stein darauf = Fahrt frei."], 3.7, 4.8))
    b.append(perron(lx + 1, lx + 15, ly + 28))
    b.append(T(lx + 20, ly + 29.3, "Bahnsteig: halten 2 Runden (2 Minuten).", 3.7))
    b.append(T(lx, ly + 41, "Streckentempo (Felder pro Runde)", 5, HAND))
    tl, th = tempo_legende(lx, ly + 48, 3.6, 7)
    b.append(tl)
    b.append(T(lx, ly + 86, "Zug: IC 4 (200 km/h) · Regio 3 · Güterzug 2", 3.8, SANS, "bold"))
    b.append(T(lx, ly + 92, "Es gilt immer das kleinere Tempo von Zug und Strecke.", 3.6, SANS, fill="#555"))
    return page(W, H, "\n".join(b))


# ---------- Seite 2: Stellwerktafel A4 quer ----------
def box(x, y, w, h, code, vertical=False):
    c, desc, n = PLAETTCHEN[code]
    o = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="3" fill="#fff" stroke="{c}" stroke-width="1.4"/>']
    if vertical:
        cx, cy = x + w / 2, y + h - 11
        o.append(T(x + w / 2, y + 7, code, 5.5, SANS, "bold", "middle", c))
        o.append(T(x + w / 2, y + 12, f"{n} Felder", 3.2, SANS, anchor="middle", fill="#666"))
    else:
        cx, cy = x + w - 10.5, y + h / 2
        o.append(T(x + 3, y + h / 2 + 0.5, code, 5.5, SANS, "bold", "start", c))
        o.append(T(x + 3, y + h / 2 + 5, f"{n} Felder", 3, SANS, fill="#666"))
    o.append(f'<circle cx="{cx}" cy="{cy}" r="8.3" fill="#f6f6f6" stroke="{c}" stroke-width="0.6" stroke-dasharray="1.2 1"/>')
    return "\n".join(o)


def stellwerk():
    return stellwerkkarte("Bahnwelt · Stellwerk")


# ---------- Seite 3: Regeln ----------
def regeln():
    W, H = 210, 297
    b = [T(15, 20, "Bahnwelt · So gehts", 12, HAND),
         T(15, 27, "Analog-Test · Talbahn · 2–5 Personen · ab 9 Jahren", 4.2, SANS, fill="#555")]
    b.append(f'<rect x="15" y="33" width="180" height="24" rx="3" fill="#fdecec" stroke="{COL["rot"]}" stroke-width="0.8"/>')
    b.append(T(20, 41, "Die goldene Regel", 6, HAND, fill=COL["rot"]))
    b.append(lines(20, 47.5, ["Das Stellwerk legt einen grünen Stein nur dann aufs Signal, wenn bis zum nächsten",
                              "Signal alles frei ist und kein Zug von vorne kommen kann. Leeres Signal = Halt."], 4.2, 5.4))
    y = 66
    secs = [
        ("Rollen", ["Stellwerk (1 Person): stellt Weichen und Signale, sieht alles, fährt keinen Zug.",
                    "Lokführer:innen (je 1 Zug): melden sich per Funk, fahren, halten.",
                    "Zu zweit: ein Stellwerk, eine Person fährt alle Züge. Danach Rollen tauschen."]),
        ("Eine Runde = 1 Minute", ["1. Stellwerk: Weichensteine legen, grüne Steine legen oder wegnehmen.",
                                   "2. Lokführer:innen: Tempo ansagen, dann fahren alle gleichzeitig.",
                                   "3. Uhrstein 1 weiter."]),
        ("Tempo", ["Tempo = Felder pro Runde. Pro Runde nur 1 schneller oder 1 langsamer (Bremsweg!).",
                   "Zug: IC höchstens 4 (200 km/h), Regio 3 (150 km/h), Güterzug 2 (100 km/h).",
                   "Strecke: offen 3, Kurve 2, Tunnel 4. Bahnhof, Knoten und Feld daneben 2, abzweigen 1.",
                   "Es gilt das kleinere Tempo – für jedes Feld, über das du in dieser Runde fährst."]),
        ("Halten und Signale", ["Bahnsteig: 2 Runden mit Tempo 0 (2 Minuten). Kieswerk: 3 Runden laden.",
                                "Umkehren: 1 Runde stehen, dann fährt der Zug in die andere Richtung.",
                                "Vor einem leeren Signal anhalten. Ist der Zug vorbei, nimmt das Stellwerk den Stein weg.",
                                "Zeigt die Weiche nicht dorthin, wo du hinwillst: anhalten und funken."]),
        ("Fehler", ["Fährt ein Zug an einem leeren Signal vorbei: Zwangsbremsung. Der Zug steht sofort",
                    "und wartet 2 Runden. Zu schnell gefahren: ebenfalls Zwangsbremsung.",
                    "Stehen zwei Züge auf dem gleichen Stück zwischen zwei Signalen: Zusammenstoss – neu starten."]),
        ("Sterne", ["★ für jeden Zug, der bis zur Wunschzeit ankommt.",
                    "★ für das Stellwerk, wenn es keine Zwangsbremsung gab."]),
    ]
    for head, rows in secs:
        b.append(T(15, y, head, 6, HAND))
        b.append(lines(15, y + 6, rows, 4.0, 5.3))
        y += 6 + len(rows) * 5.3 + 4.5
    b.append(f'<rect x="15" y="{y}" width="180" height="27" rx="3" fill="#f2f8ef" stroke="#bcdcae" stroke-width="0.5"/>')
    b.append(T(20, y + 7.5, "Passt zur Kachelwelt und zur Wabenwelt", 5.5, HAND, fill="#2e7a4a"))
    b.append(lines(20, y + 13.5, ["1 Bahnfeld = 1 Kachel oder 1 Wabe (15 cm) = 5 Felder der Kachelwelt.",
                                  "1 Bahnfeld pro Runde = 5 Kachelfelder pro Runde = 50 km/h – gleiche Runde, gleiches Tempo."], 4.0, 5.2))
    return page(W, H, "\n".join(b))


# ---------- Seite 4: Szenarien ----------
def szenarien():
    W, H = 210, 297
    b = [T(15, 20, "Bahnwelt · Szenarien", 12, HAND),
         T(15, 27, "Startzeit 8:00. Wunschzeiten nachgerechnet (Zug allein + Reserve) – nach dem Test anpassen.", 4.2, SANS, fill="#555")]
    y = 38
    sz = [
        ("1  Kreuzen in Bergli", "2 Züge · 1 Stellwerk", [
            ("IC 1", "Seedorf Gleis 1", "8:00", "Talstadt", "8:18", "nur Seedorf, Talstadt"),
            ("R 2", "Talstadt Gleis 3", "8:00", "Seedorf", "8:28", "überall")],
         ["Auf der Talbahn gibt es nur ein Gleis. Wo können die zwei Züge aneinander vorbei?",
          "Tipp: Zeichne zuerst den Bildfahrplan."]),
        ("2  Der Kieszug", "3 Züge · 1 Stellwerk", [
            ("IC 1", "Seedorf Gleis 1", "8:00", "Talstadt", "8:18", "nur Seedorf, Talstadt"),
            ("R 2", "Talstadt Gleis 3", "8:00", "Seedorf", "8:28", "überall"),
            ("G 3", "Seedorf Gleis 2", "8:01", "Kieswerk, laden, zurück nach Seedorf", "8:40", "Kieswerk (3 Runden)")],
         ["Der Güterzug ist 3 Felder lang. Er passt in Bergli nur auf Gleis 1.",
          "Ins Kieswerk kommt er nur von Bergli her. Zurück fährt er rückwärts hinaus (umkehren)."]),
        ("3  Zwei Stellwerke", "4 Züge · 2 Stellwerke", [
            ("IC 1", "Seedorf Gleis 1", "8:00", "Talstadt", "8:18", "nur Seedorf, Talstadt"),
            ("R 2", "Talstadt Gleis 3", "8:00", "Seedorf", "8:28", "überall"),
            ("G 3", "Seedorf Gleis 2", "8:01", "Kieswerk und zurück", "8:40", "Kieswerk (3 Runden)"),
            ("R 4", "Seedorf Gleis 3", "8:12", "Talstadt", "8:40", "überall")],
         ["Stellwerk West: Seedorf bis Bergli. Stellwerk Ost: Abzweig, Kieswerk, Talstadt.",
          "Ein Signal stellt das Stellwerk, in dessen Bereich der Zug hineinfährt. Nur Funk!"]),
    ]
    for title, sub, rows, notes in sz:
        h = 18 + 7 * (len(rows) + 1) + 6 + 5.2 * len(notes)
        b.append(f'<rect x="15" y="{y}" width="180" height="{h}" rx="3" fill="#fafafa" stroke="#ddd" stroke-width="0.5"/>')
        b.append(T(20, y + 9, title, 7, HAND)); b.append(T(190, y + 9, sub, 4, SANS, anchor="end", fill="#666"))
        cols = [20, 34, 66, 80, 136, 153]
        ty = y + 18
        for cx, hd in zip(cols, ["Zug", "Start", "ab", "nach", "Wunsch", "hält in"]):
            b.append(T(cx, ty, hd, 3.6, SANS, "bold", fill="#666"))
        for i, r in enumerate(rows):
            yy = ty + 7 * (i + 1)
            c = COL[r[0]]
            b.append(f'<rect x="19" y="{yy-4.2}" width="12" height="5.6" rx="1.5" fill="{c}"/>')
            b.append(T(25, yy, r[0], 3.6, SANS, "bold", "middle", "#fff"))
            for cx, val in zip(cols[1:], r[1:]):
                size = 3.6 if len(val) < 26 else 3.2
                b.append(T(cx, yy, val, size))
        b.append(lines(20, ty + 7 * (len(rows) + 1) + 3, notes, 4.0, 5.2))
        y += h + 7
    # Ausbau-Ideen
    b.append(T(15, y + 4, "Wenn es läuft – zum Ausprobieren", 6, HAND))
    b.append(lines(15, y + 11, ["Verspätung: Zu Beginn würfelt jeder Zug. Bei 6 fährt er 3 Minuten später ab.",
                                "Baudienst: Strecke Mühle–Bergli ist 8:10–8:20 gesperrt (Radiergummi drauf).",
                                "Nebel: Lokführer:innen sehen den Plan nicht, nur ihre Zugkarte – alles per Funk.",
                                "Eigene Strecke: Punkte (Bahnhöfe) in eine Landschaft zeichnen, Felder dazwischen zählen."], 4.0, 5.3))
    return page(W, H, "\n".join(b))


# ---------- Seite 5: Bildfahrplan ----------
def bildfahrplan():
    W, H = 210, 297
    b = [T(15, 20, "Bildfahrplan", 12, HAND),
         T(15, 27, "Jeder Zug ist eine Linie. Wo sich zwei Linien kreuzen, müssen die Züge in Bergli sein.", 4.2, SANS, fill="#555")]
    x0, x1, y0 = 28, 196, 46
    nF = 29
    fx = lambda f: x0 + (x1 - x0) * f / nF
    rowh = 5.6
    ys = lambda m: y0 + m * rowh
    stations = [("Seedorf", 0, 1, "#5b8bd6"), ("Mühle", 7, 8, "#e08a2e"), ("Bergli", 13, 17, "#3fa36a"),
                ("Abzweig", 22, 22, "#c4569b"), ("Talstadt", 26, 29, "#7b62c9")]
    for name, a, c, col in stations:
        xa, xc = fx(a) - 1.5, fx(c) + 1.5
        b.append(f'<rect x="{xa:.2f}" y="{y0}" width="{xc-xa:.2f}" height="{40*rowh}" fill="{col}" opacity="0.14"/>')
        b.append(T((xa + xc) / 2, y0 - 7, name, 5, HAND, anchor="middle"))
    b.append(T(fx(15), y0 - 2.5, "hier kreuzen", 3.3, SANS, "bold", "middle", "#2e7a4a"))
    for m in range(41):
        yy = ys(m)
        strong = m % 5 == 0
        b.append(f'<line x1="{x0}" y1="{yy:.2f}" x2="{x1}" y2="{yy:.2f}" stroke="{"#bbb" if strong else "#e4e4e4"}" stroke-width="{0.4 if strong else 0.25}"/>')
        if strong:
            b.append(T(x0 - 2, yy + 1.3, f"8:{m:02d}", 3.4, SANS, "bold", "end", "#555"))
    for f in range(nF + 1):
        b.append(f'<line x1="{fx(f):.2f}" y1="{y0}" x2="{fx(f):.2f}" y2="{ys(40):.2f}" stroke="#eee" stroke-width="0.2"/>')
        if f % 5 == 0:
            b.append(T(fx(f), ys(40) + 4.5, str(f), 3, SANS, anchor="middle", fill="#888"))
    b.append(T((x0 + x1) / 2, ys(40) + 9.5, "Felder ab Seedorf", 3.4, SANS, anchor="middle", fill="#888"))
    # Beispiel IC 1 (ohne Gegenzug)
    ic = [0, 1, 3, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 29, 29]
    pts = [(fx(f), ys(m)) for m, f in enumerate(ic)]
    b.append(f'<path d="{ppath(pts)}" fill="none" stroke="{COL["IC 1"]}" stroke-width="0.9" stroke-dasharray="2 1.4" opacity="0.8"/>')
    b.append(T(fx(20) + 6, ys(7), "Beispiel: IC 1 allein,", 3.4, SANS, fill=COL["IC 1"]))
    b.append(T(fx(20) + 6, ys(7) + 4.2, "ohne Gegenzug", 3.4, SANS, fill=COL["IC 1"]))
    b.append(T(15, H - 14, "Halt = senkrechtes Stück (Zeit vergeht, Ort bleibt). Steil = langsam, flach = schnell.", 3.8, SANS, fill="#555"))
    return page(W, H, "\n".join(b))


# ---------- Seite 6: Ausschneiden ----------
def zugteil(x, y, name, n, c):
    L = F * n - 2
    o = [f'<rect x="{x}" y="{y}" width="{L}" height="8" rx="3" fill="{c}" stroke="#333" stroke-width="0.4"/>']
    for k in range(1, n):
        o.append(f'<line x1="{x+F*k-1}" y1="{y}" x2="{x+F*k-1}" y2="{y+8}" stroke="#fff" stroke-width="0.8"/>')
    for k in range(n):
        o.append(f'<rect x="{x+F*k+2}" y="{y+2.6}" width="{F-6}" height="2.8" rx="1" fill="#fff" opacity="0.75"/>')
    o.append(T(x + L / 2, y + 12.5, name, 3.6, SANS, "bold", "middle"))
    return "\n".join(o)


def zugkarte(x, y, name, typ, n, vmax, halt):
    c = COL[name]
    w, h = 87, 58
    o = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="3" fill="#fff" stroke="#999" stroke-width="0.4" stroke-dasharray="1.5 1"/>',
         f'<rect x="{x}" y="{y}" width="{w}" height="10" rx="3" fill="{c}"/>',
         T(x + 4, y + 7.3, name, 6, SANS, "bold", fill="#fff"), T(x + w - 4, y + 7, typ, 4, SANS, anchor="end", fill="#fff"),
         T(x + 4, y + 16, f"Länge {n} Feld{'er' if n > 1 else ''} · höchstens {vmax} pro Runde ({vmax*50} km/h)", 3.4),
         T(x + 4, y + 21, f"Hält in: {halt}", 3.4),
         T(x + 4, y + 28.5, "Tempo:", 3.6, SANS, "bold")]
    for i in range(vmax + 1):
        cx = x + 22 + i * 10
        o.append(f'<circle cx="{cx}" cy="{y+27.3}" r="3.8" fill="#fff" stroke="{c}" stroke-width="0.8"/>')
        o.append(T(cx, y + 28.6, str(i), 3.6, SANS, "bold", "middle"))
    o.append(T(x + 4, y + 37.5, "Meine Plättchen:", 3.6, SANS, "bold"))
    for i in range(3):
        o.append(f'<circle cx="{x+16+i*20}" cy="{y+47}" r="8.3" fill="#fafafa" stroke="#bbb" stroke-width="0.5" stroke-dasharray="1.2 1"/>')
    return "\n".join(o)


def ausschneiden():
    W, H = 210, 297
    b = [T(15, 18, "Zum Ausschneiden", 12, HAND),
         T(15, 25, "Auf Karton kleben. Grüne Steine, Weichensteine, Züge und Zugkarten ausschneiden.", 4.2, SANS, fill="#555")]
    b.append(T(15, 35, "Grüne Signalsteine (12) – auf ein Signal gelegt = Fahrt frei", 5.5, HAND))
    for i in range(12):
        b.append(gruener_stein(24 + i * 15, 46, 6))
    b.append(T(15, 66, "Weichensteine (6) und Uhrstein", 5.5, HAND))
    for i in range(6):
        cx = 25 + i * 12
        b.append(f'<circle cx="{cx}" cy="76" r="3.6" fill="#f2cf3a" stroke="#9a7d12" stroke-width="0.5"/>')
        b.append(T(cx, 77.2, "W", 3.2, SANS, "bold", "middle", "#5a4a08"))
    b.append(f'<circle cx="{25+6*12+6}" cy="76" r="4" fill="#333"/>')
    b.append(T(15, 94, "Züge (Pendelzüge – fahren in beide Richtungen)", 5.5, HAND))
    b += [zugteil(15, 100, "IC 1", 2, COL["IC 1"]), zugteil(53, 100, "R 2", 1, COL["R 2"]),
          zugteil(78, 100, "G 3", 3, COL["G 3"]), zugteil(131, 100, "R 4", 1, COL["R 4"])]
    b.append(T(15, 128, "Zugkarten", 5.5, HAND))
    b += [zugkarte2(15, 133, "IC 1", "Intercity", 2, 4, "Seedorf, Talstadt"),
          zugkarte2(108, 133, "R 2", "Regio", 1, 3, "überall"),
          zugkarte2(15, 197, "G 3", "Güterzug", 3, 2, "Kieswerk (3 Runden laden)"),
          zugkarte2(108, 197, "R 4", "Regio", 1, 3, "überall")]
    return page(W, H, "\n".join(b))


from lib import huegel, zone, gruener_stein, tempo_legende, zugkarte2, stellwerkkarte, tafel
from lib import band, connector, prellbock  # Gleise wie im Spiel (Schwellen, Schienen, Bögen)
pages = [("1-spielplan", spielplan()), ("2-stellwerk", stellwerk()), ("3-regeln", regeln()),
         ("4-szenarien", szenarien()), ("5-bildfahrplan", bildfahrplan()), ("6-ausschneiden", ausschneiden())]
os.makedirs(f"{OUT}/svg", exist_ok=True)
pdfs = []
for name, svg in pages:
    p = f"{OUT}/svg/{name}.svg"
    open(p, "w").write(svg)
    pdf = f"{OUT}/svg/{name}.pdf"
    subprocess.run(["rsvg-convert", "-f", "pdf", "-o", pdf, p], check=True)
    pdfs.append(pdf)
subprocess.run(["qpdf", "--empty", "--pages", *pdfs, "--", f"{OUT}/Bahnwelt - Talbahn Test 1.pdf"], check=True)
print("ok")
