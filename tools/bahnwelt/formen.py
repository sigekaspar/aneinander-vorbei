#!/usr/bin/env python3
"""Zugwelt · Kacheln und Waben (Druckvorlage 18).
Jede Kachel/Wabe in echter Grösse: 15 cm = 5 Felder zu 3 cm, wie die Strassen-Kacheln und -Waben.
Zeichnung wie im Spiel (Schotterbett, Schwellen, Schienen). Zählt die Teile pro Level aus den Spieldaten
(node tools/bahnwelt/formen-zaehlen.mjs). Aufruf: python3 tools/bahnwelt/formen.py"""
import json, math, os, subprocess
from lib import T, SANS, HAND, COL, page, plen, at, ppath, schienen, render, OUT, SCHOTTER

K = 40                      # Spiel-Einheiten pro Kachel/Wabe
S = 150 / K                 # mm pro Spiel-Einheit (15 cm pro Kachel)
H = math.sqrt(3) / 2
KURVE_C, TUNNEL_C, PERRON = "#f6d29a", "#6a6a6a", "#efe3b8"
E = {"N": (0, -1), "S": (0, 1), "O": (1, 0), "W": (-1, 0), "NO": (0.5, -H), "NW": (-0.5, -H), "SO": (0.5, H), "SW": (-0.5, H)}
GEG = {"N": "S", "S": "N", "O": "W", "W": "O", "NO": "SW", "SW": "NO", "NW": "SO", "SO": "NW"}
# Höchsttempo in Feldern pro Runde (Regeln «fein», src/engine/bahn.js)
LIM = {"strecke": 7, "kurve": 5, "tunnel": 10, "bahnhof": 4, "knoten": 7, "ab": 4}  # wie REGELN.fein in src/engine/bahn.js
KMH = 20
ROOT = os.path.abspath(os.path.join(OUT, "..", ".."))


SPUR = 9  # Abstand der beiden Gleise der Doppelspur von der Mitte (wie im Spiel)


def richtung(p):
    return p.rstrip("+-")


def spur(p):
    return 1 if p.endswith("+") else -1 if p.endswith("-") else 0


def gegen(p):
    return GEG[richtung(p)] + ("-" if spur(p) > 0 else "+" if spur(p) < 0 else "")


def kante(p):
    u, l = E[richtung(p)], spur(p) * SPUR
    return (u[0] * K / 2 - u[1] * l, u[1] * K / 2 + u[0] * l)


def bez(a, c, b, n=32):
    return [((1 - q) ** 2 * a[0] + 2 * (1 - q) * q * c[0] + q * q * b[0], (1 - q) ** 2 * a[1] + 2 * (1 - q) * q * c[1] + q * q * b[1])
            for q in [i / n for i in range(n + 1)]]


def weg(a, b):
    A, B = kante(a), kante(b)
    if gegen(a) == b:
        return [A, B]
    if not spur(a) and not spur(b):
        return bez(A, (0, 0), B)
    ua, ub, k = E[richtung(a)], E[richtung(b)], math.dist(A, B) * 0.42
    return cubic(A, (A[0] - ua[0] * k, A[1] - ua[1] * k), (B[0] - ub[0] * k, B[1] - ub[1] * k), B)


def bett(pts, farbe=SCHOTTER, tunnel=False):
    return (f'<path d="{ppath(pts)}" fill="none" stroke="#b9ad97" stroke-width="9.2" stroke-linejoin="round"/>'
            f'<path d="{ppath(pts)}" fill="none" stroke="{farbe}" stroke-width="8.4" stroke-linejoin="round"/>' + schienen(pts, tunnel))


def grenze(pts, s):
    """Feldgrenze, dünner als im Spiel (die Kachel ist 3,75-mal grösser)"""
    (x, y), (dx, dy) = at(pts, s)
    nx, ny = -dy, dx
    xy = f'x1="{x+nx*5.8:.2f}" y1="{y+ny*5.8:.2f}" x2="{x-nx*5.8:.2f}" y2="{y-ny*5.8:.2f}"'
    return f'<line {xy} stroke="#fff" stroke-width="0.7"/><line {xy} stroke="#2a2a2a" stroke-width="0.3"/>'


def felder(pts, n):
    L = plen(pts)
    return "".join(grenze(pts, L * k / n) for k in range(1, n))


def versetzt(pts, off):
    out = []
    for i, p in enumerate(pts):
        a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        l = math.hypot(dx, dy) or 1
        out.append((p[0] - dy / l * off, p[1] + dx / l * off))
    return out


def perron(pts, seite=1):
    p = versetzt(pts, seite * 9.5)
    L = plen(p)
    # etwas kürzer als die Kachel, damit benachbarte Bahnsteige sichtbar getrennt bleiben
    sp = [at(p, s)[0] for s in [L * (0.04 + 0.92 * i / 30) for i in range(31)]]
    return f'<path d="{ppath(sp)}" fill="none" stroke="{PERRON}" stroke-width="3.6" stroke-linecap="round"/>' \
           f'<path d="{ppath(sp)}" fill="none" stroke="#d8c890" stroke-width="0.25" stroke-dasharray="1 0.8"/>'


def prellbock(pts):
    (x, y), (dx, dy) = at(pts, plen(pts) - 1.2)
    nx, ny = -dy, dx
    return (f'<line x1="{x+nx*4.6:.2f}" y1="{y+ny*4.6:.2f}" x2="{x-nx*4.6:.2f}" y2="{y-ny*4.6:.2f}" '
            f'stroke="#c0392b" stroke-width="2.4" stroke-linecap="round"/>')


def umriss(form):
    if form == "waben":
        r = K / 2 / H
        return [(r * math.cos(math.pi / 3 * k + math.pi / 6), r * math.sin(math.pi / 3 * k + math.pi / 6)) for k in range(6)]
    return [(-K / 2, -K / 2), (K / 2, -K / 2), (K / 2, K / 2), (-K / 2, K / 2)]


def cubic(a, b, c, d, n=32):
    return [tuple((1 - q) ** 3 * a[i] + 3 * (1 - q) ** 2 * q * b[i] + 3 * (1 - q) * q * q * c[i] + q ** 3 * d[i] for i in (0, 1))
            for q in [k / n for k in range(n + 1)]]


def weiche_pfade(stamm, gerade, ab, zunge=12):
    # wie weicheForm in src/engine/bahnform.js: Zungen nahe beim Stamm, beide Wege gehen dort gemeinsam
    # gerade weg, der abzweigende biegt erst danach sanft zur Kante. Gibt Knoten, Startpunkt der Äste und beide Wege.
    s = E[GEG[richtung(stamm)]]
    S0 = kante(stamm)
    pos = (S0[0] + s[0] * zunge, S0[1] + s[1] * zunge)
    start = (pos[0] + s[0] * 4, pos[1] + s[1] * 4)

    def ast(a):
        if a is None:
            return []
        Ea = kante(a)
        if gegen(stamm) == a:
            return [start, Ea]
        u, d = E[richtung(a)], math.dist(start, Ea)
        return cubic(start, (start[0] + s[0] * d * 0.45, start[1] + s[1] * d * 0.45), (Ea[0] - u[0] * d * 0.35, Ea[1] - u[1] * d * 0.35), Ea)
    st = [S0, (pos[0] - s[0] * 4, pos[1] - s[1] * 4)]
    return pos, start, s, st + ast(gerade), st + ast(ab)


def betten(wege, farbe=SCHOTTER):
    o = [f'<path d="{ppath(p)}" fill="none" stroke="#b9ad97" stroke-width="9.2"/>' for p in wege]
    o += [f'<path d="{ppath(p)}" fill="none" stroke="{farbe}" stroke-width="8.4"/>' for p in wege]
    o += [schienen(p) for p in wege]
    return "".join(o)


# ---------- Teile ----------
def teil(form, art):
    """SVG in Spiel-Einheiten um (0,0) und Beschriftung"""
    o = []
    D = ["W", "O"]
    if art in ("gerade", "tunnel", "bahnhof"):
        p = weg(*D)
        tun = art == "tunnel"
        o.append(bett(p, TUNNEL_C if tun else SCHOTTER, tun) + felder(p, 5))
        if tun:
            for x in (-K / 2 + 0.8, K / 2 - 0.8):
                o.append(f'<line x1="{x}" y1="-6.5" x2="{x}" y2="6.5" stroke="#3a3a3a" stroke-width="0.9" stroke-linecap="round"/>')
        if art == "bahnhof":
            o.append(perron(p, -1))
        lim = {"gerade": "strecke", "tunnel": "tunnel", "bahnhof": "bahnhof"}[art]
        return "".join(o), f"5 Felder · höchstens {LIM[lim]} pro Runde ({LIM[lim]*KMH} km/h)"
    if art in ("kurve", "bahnhofkurve"):
        p = weg("W", "N" if form == "kachel" else "NO")
        o.append(bett(p, KURVE_C) + felder(p, 5))
        if art == "bahnhofkurve":
            o.append(perron(p, -1))
            return "".join(o), f"5 Felder · im Bahnhof höchstens {LIM['bahnhof']} pro Runde ({LIM['bahnhof']*KMH} km/h)"
        return "".join(o), f"5 Felder · höchstens {LIM['kurve']} pro Runde ({LIM['kurve']*KMH} km/h)"
    if art == "bahnhofende":
        p = [kante("O"), kante("W")]
        o.append(bett(p) + felder(p, 5) + prellbock(p) + perron(p, 1))
        return "".join(o), f"5 Felder · Prellbock · höchstens {LIM['bahnhof']} pro Runde ({LIM['bahnhof']*KMH} km/h)"
    if art in ("weicheR", "weicheL"):
        if form == "kachel":
            ab = "S" if art == "weicheR" else "N"
        else:
            ab = "SO" if art == "weicheR" else "NO"
        pos, _, _, ger, abz = weiche_pfade("W", "O", ab)
        # erst beide Betten, dann beide Schienenpaare: Die Schienen liegen an der Weiche übereinander
        o.append(betten([ger, abz]))
        # Felder: Stamm 2 (Kante bis Zunge), Weiche, dann je 2 auf beiden Ästen
        L_st = math.dist(kante("W"), pos) - 4
        o.append(grenze(ger, L_st / 2) + grenze(ger, L_st))
        for pth in (ger, abz):
            Lp = plen(pth)
            o.append(grenze(pth, L_st + 8) + grenze(pth, L_st + 8 + (Lp - L_st - 8) / 2))
        return "".join(o), f"Stamm 2 + Weiche + je 2 Felder · gerade {LIM['knoten']}, abzweigen {LIM['ab']} pro Runde"
    if art == "kreuzung":
        b = ("N", "S") if form == "kachel" else ("NW", "SO")
        o.append(betten([weg(*b), weg("W", "O")]))
        for a1, a2 in (b, ("W", "O")):
            for d in (a1, a2):
                arm = [kante(d), (E[d][0] * 5, E[d][1] * 5)]
                o.append(felder(arm, 2) + grenze(arm, plen(arm)))
        return "".join(o), f"je 2 + Kreuzung + 2 Felder · höchstens {LIM['knoten']} pro Runde ({LIM['knoten']*KMH} km/h)"
    if art == "doppel":
        o.append(betten([weg("W+", "O-"), weg("W-", "O+")]) + felder(weg("W+", "O-"), 5) + felder(weg("W-", "O+"), 5))
        return "".join(o), f"Zwei Gleise nebeneinander · je 5 Felder · höchstens {LIM['strecke']} pro Runde ({LIM['strecke']*KMH} km/h)"
    if art == "doppelkurve":
        b = "N" if form == "kachel" else "NO"
        w1, w2 = weg("W+", b + "-"), weg("W-", b + "+")
        o.append(betten([w1, w2], KURVE_C) + felder(w1, 5) + felder(w2, 5))
        return "".join(o), f"Zwei Gleise in der Kurve · je 5 Felder · höchstens {LIM['kurve']} pro Runde ({LIM['kurve']*KMH} km/h)"
    if art == "yweiche":
        pos, _, _, w1, w2 = weiche_pfade("W", "O-", "O+")
        o.append(betten([w1, w2]))
        Lst = math.dist(kante("W"), pos) - 4
        o.append(grenze(w1, Lst / 2) + grenze(w1, Lst))
        for pth in (w1, w2):
            Lp = plen(pth)
            o.append(grenze(pth, Lst + 8) + grenze(pth, Lst + 8 + (Lp - Lst - 8) / 2))
        return "".join(o), f"Ein Gleis wird zu zwei · Stamm 2 + Weiche + je 2 Felder · höchstens {LIM['knoten']} pro Runde"
    if art == "spurwechsel":
        p1, s1, d1, g1, _ = weiche_pfade("W+", "O-", None, 7)
        p2, s2, d2, g2, _ = weiche_pfade("O+", "W-", None, 7)
        dd = math.dist(s1, s2) * 0.45
        x = cubic(s1, (s1[0] + d1[0] * dd, s1[1] + d1[1] * dd), (s2[0] + d2[0] * dd, s2[1] + d2[1] * dd), s2)
        quer = [kante("W+"), (p1[0] - d1[0] * 4, p1[1] - d1[1] * 4)] + x + [(p2[0] - d2[0] * 4, p2[1] - d2[1] * 4), kante("O+")]
        o.append(betten([g1, g2, quer]))
        for g, p in ((g1, p1), (g2, p2)):
            Ls = math.dist(g[0], p) - 4
            Lg = plen(g)
            o.append(grenze(g, Ls + 8) + grenze(g, Ls + 8 + (Lg - Ls - 8) / 2))
        Lq = plen(quer)
        Ls = math.dist(kante("W+"), p1) - 4
        o.append(grenze(quer, Ls + 8) + grenze(quer, Lq - Ls - 8))
        return "".join(o), f"Von einem Gleis aufs andere · 2 Weichen + 1 Feld dazwischen · abzweigen {LIM['ab']} pro Runde"
    if art == "doppelende":
        o.append(betten([[kante("O+"), kante("W-")], [kante("O-"), kante("W+")]]))
        for p in ([kante("O+"), kante("W-")], [kante("O-"), kante("W+")]):
            o.append(felder(p, 5) + prellbock(p))
        o.append(perron([kante("O"), kante("W")], 0))
        return "".join(o), f"Zwei Gleise mit Prellbock und Bahnsteig dazwischen · höchstens {LIM['bahnhof']} pro Runde"
    if art == "uebergang":
        # Strasse quer über das Gleis, Schranken auf beiden Seiten (rot-weiss)
        p = weg(*D)
        o.append(f'<rect x="-7" y="{-K/2}" width="14" height="{K}" fill="#e6e6e6"/>'
                 f'<line x1="-7" y1="{-K/2}" x2="-7" y2="{K/2}" stroke="#555" stroke-width="0.3"/><line x1="7" y1="{-K/2}" x2="7" y2="{K/2}" stroke="#555" stroke-width="0.3"/>')
        o.append(bett(p) + felder(p, 5))
        for x, y in ((-8.5, -7), (8.5, 7)):
            o.append(f'<line x1="{x}" y1="{y}" x2="{-x*0.95}" y2="{y}" stroke="#fff" stroke-width="1.1"/>'
                     f'<line x1="{x}" y1="{y}" x2="{-x*0.95}" y2="{y}" stroke="#d0302b" stroke-width="1.1" stroke-dasharray="1.6 1.6"/>'
                     f'<circle cx="{x}" cy="{y}" r="1" fill="#fff" stroke="#1d1d1d" stroke-width="0.25"/>')
        return "".join(o), f"5 Felder · höchstens {LIM['strecke']} pro Runde · Störung «Traktor steckt fest»: Gleis gesperrt"
    raise ValueError(art)


NAMEN = {"gerade": "Gleis gerade", "kurve": "Kurve", "weicheR": "Weiche rechts", "weicheL": "Weiche links", "kreuzung": "Kreuzung",
         "tunnel": "Tunnel", "bahnhof": "Bahnhof", "bahnhofende": "Bahnhof mit Prellbock", "bahnhofkurve": "Bahnhof in der Kurve",
         "doppel": "Doppelspur", "doppelkurve": "Doppelspur in der Kurve", "yweiche": "Weiche zur Doppelspur",
         "spurwechsel": "Spurwechsel", "doppelende": "Doppelspur-Bahnhof mit Prellbock", "uebergang": "Bahnübergang"}
DOPPEL_TEILE = ["doppel", "doppelkurve", "yweiche", "spurwechsel", "doppelende"]
KACHEL_TEILE = ["gerade", "kurve", "weicheR", "weicheL", "kreuzung", "tunnel", "bahnhof", "bahnhofende"] + DOPPEL_TEILE + ["uebergang"]
WABEN_TEILE = ["gerade", "kurve", "weicheR", "weicheL", "kreuzung", "tunnel", "bahnhof", "bahnhofende", "bahnhofkurve"] + DOPPEL_TEILE + ["uebergang"]


def fuss(nr, txt):
    return (T(15, 287, f"Aneinander vorbei · 18 Zugwelt · {txt}", 3, SANS, fill="#888") +
            '<line x1="110" y1="285.5" x2="200" y2="285.5" stroke="#1d1d1d" stroke-width="0.5"/>'
            '<line x1="110" y1="284" x2="110" y2="287" stroke="#1d1d1d" stroke-width="0.5"/><line x1="200" y1="284" x2="200" y2="287" stroke="#1d1d1d" stroke-width="0.5"/>'
            + T(155, 289.8, "9 cm – bitte nachmessen", 2.6, SANS, anchor="middle", fill="#888") + T(200, 281.5, str(nr), 3.6, SANS, anchor="end"))


def kachelseite(form, art, nr):
    svg, info = teil(form, art)
    cx, cy = 105, 152
    pts = " ".join(f"{cx+x*S:.2f},{cy+y*S:.2f}" for x, y in umriss(form))
    b = [T(15, 20, f"{'Kachel' if form == 'kachel' else 'Wabe'} · {NAMEN[art]}", 9, HAND),
         T(15, 27, info, 3.8, SANS, fill="#555"),
         f'<polygon points="{pts}" fill="#fbfaf6" stroke="#999" stroke-width="0.35" stroke-dasharray="2 1.4"/>',
         f'<g transform="translate({cx},{cy}) scale({S})">{svg}</g>',
         T(cx, cy + (K / 2 / (H if form == "waben" else 1)) * S + 8, "✂ Gestrichelt ausschneiden. Striche quer über das Gleis = Felder (3 cm).", 3.2, SANS, anchor="middle", fill="#888")]
    if art.startswith("bahnhof") or art == "doppelende":
        b.append(T(cx, cy - (K / 2 / (H if form == "waben" else 1)) * S - 5, "Bahnhof: ____________________   Gleis: ____", 4, SANS, anchor="middle"))
    b.append(fuss(nr, f"{'Kachel' if form == 'kachel' else 'Wabe'} {NAMEN[art]}"))
    return page(210, 297, "\n".join(b))


# ---------- Übersicht ----------
def uebersicht(levels):
    b = [T(15, 22, "Zugwelt · Kacheln und Waben", 12, HAND),
         T(15, 30, "Züge fahren auf Kacheln und Waben in echter Grösse – wie die Strassen. Jede Seite ist eine Kachel oder Wabe.", 4, SANS, fill="#555")]
    y = 42
    b.append(f'<rect x="15" y="{y-6}" width="180" height="22" rx="3" fill="#fdecec" stroke="{COL["rot"]}" stroke-width="0.8"/>')
    b.append(T(20, y + 1, "Massstab wie bei den Autos", 6, HAND, fill=COL["rot"]))
    b.append(T(20, y + 8, "1 Kachel oder Wabe = 15 cm = 5 Felder zu 3 cm. Ein Zug, der 1 Feld pro Runde fährt, fährt 20 km/h.", 3.8))
    b.append(T(20, y + 13.5, "1 Runde = 1 Minute. Gleiches Mass für Schiffe (5 km/h pro Feld) und Flugzeuge (100 km/h pro Feld).", 3.8))
    y += 28
    b.append(T(15, y, "So fahrt ihr", 7, HAND)); y += 7
    regeln = ["1  Jeder Zug hat ein Tempo in Feldern pro Runde. Pro Runde schneller: IC 3, Regio und Güterzug 2. Bremsen: 2.",
              "2  Signale stehen vor jeder Weiche, vor jeder Kreuzung und an jedem Bahnhofsende.",
              "    Ein Signal wird nur grün, wenn bis zum nächsten Signal alles frei ist.",
              "3  An einer Weiche geht es nur vom Stamm (dicker Strich) in einen Ast – nie von Ast zu Ast.",
              "4  Halt im Bahnhof: 2 Minuten. Das Ziel ist ein Bahnhof – dort ganz anhalten.",
              "5  Kooperativ: Alle Züge sollen pünktlich ankommen. Sprecht euch ab, wer wartet."]
    for r in regeln:
        b.append(T(15, y, r, 3.8)); y += 6
    y += 4
    b.append(T(15, y, "Höchsttempo (Felder pro Runde)", 7, HAND)); y += 4
    rows = [("Strecke", LIM["strecke"], SCHOTTER), ("Kurve (orange)", LIM["kurve"], KURVE_C), ("Tunnel (dunkel)", LIM["tunnel"], TUNNEL_C),
            ("Bahnhof", LIM["bahnhof"], PERRON), ("Weiche gerade, Kreuzung", LIM["knoten"], SCHOTTER), ("abzweigen (in den Ast der Weiche)", LIM["ab"], SCHOTTER)]
    for name, v, c in rows:
        y += 7
        b.append(f'<rect x="15" y="{y-4}" width="12" height="5" fill="{c}" stroke="#b9ad97" stroke-width="0.4"/>')
        b.append(T(31, y, name, 3.9) + T(120, y, f"{v} Felder = {v*KMH} km/h", 3.9, SANS, "bold"))
    y += 12
    b.append(T(15, y, "Züge", 7, HAND)); y += 4
    for name, typ, lang, vmax, c in [("IC", "Intercity", 10, 10, COL["IC 1"]), ("R", "Regio", 5, 7, COL["R 2"]), ("G", "Güterzug", 15, 5, COL["G 3"])]:
        y += 7
        b.append(f'<rect x="15" y="{y-4}" width="12" height="5" rx="1.5" fill="{c}"/>')
        b.append(T(31, y, typ, 3.9, SANS, "bold") + T(62, y, f"{lang} Felder lang ({lang*3} cm) · höchstens {vmax} Felder pro Runde ({vmax*KMH} km/h)", 3.9))
    y += 13
    b.append(T(15, y, "Was in dieser Vorlage ist", 7, HAND)); y += 7
    b.append(T(15, y, f"Seite 3: Zugkarten · 4–5: Züge zum Ausmalen · {6}–{5 + len(KACHEL_TEILE)}: Kacheln · {6 + len(KACHEL_TEILE)}–{5 + len(KACHEL_TEILE) + len(WABEN_TEILE)}: Waben. Die Strecke («hin und her») baut ihr mit den Kacheln.", 3.8)); y += 6
    b.append(T(15, y, "Druckt die Teile so oft, wie ihr sie braucht (Liste auf Seite 2). In 100 % drucken, nicht an die Seite anpassen.", 3.8)); y += 6
    b.append(T(15, y, "Weiche rechts und links sind verschieden: Eine Weiche dreht ihr, aber ihr könnt sie nicht umdrehen.", 3.8))
    b.append(fuss(1, "Übersicht"))
    return page(210, 297, "\n".join(b))


def liste(levels):
    b = [T(15, 22, "So viele Teile braucht ihr", 12, HAND),
         T(15, 30, "Für jedes Level aus dem Spiel. «2 Gl.» = Doppelspur (zwei Gleise), «Y» = Weiche zur Doppelspur.", 4, SANS, fill="#555")]
    cols = ["gerade", "kurve", "weicheR", "weicheL", "kreuzung", "tunnel", "bahnhof", "bahnhofende", "bahnhofkurve"] + DOPPEL_TEILE
    kurz = ["Gleis", "Kurve", "W. re", "W. li", "Kreuz.", "Tunnel", "Bhf", "Bhf ▌", "Bhf ⌒", "2 Gl.", "2 ⌒", "Y", "Wechs.", "2 ▌"]
    y = 42
    x0 = 15
    CX = lambda i: 84 + i * 8.1
    b.append(T(x0, y, "Level", 3.6, SANS, "bold"))
    for i, k in enumerate(kurz):
        b.append(T(CX(i), y, k, 2.5, SANS, "bold", "middle"))
    for lv in levels:
        y += 6.2
        if lv["name"].endswith("1: Grünes Licht") or lv["name"].startswith(("Kachel 1", "Waben 1", "Doppelspur 1")):
            y += 3
            form = "Doppelspur (Strecke, Kachel, Waben)" if lv["name"].startswith("Doppelspur") else {"strecke": "Strecke (mit Kacheln)", "kachel": "Kachel", "waben": "Waben"}[lv["form"]]
            b.append(T(x0, y, form, 5.2, HAND)); y += 6.2
        b.append(T(x0, y, lv["name"].split(": ", 1)[1], 3.6))
        for i, c in enumerate(cols):
            v = lv["n"].get(c, 0)
            if v:
                b.append(T(CX(i), y, str(v), 3.4, SANS, "bold", "middle"))
            else:
                b.append(T(CX(i), y, "·", 3.4, SANS, "normal", "middle", fill="#bbb"))
        b.append(f'<line x1="{x0}" y1="{y+2}" x2="195" y2="{y+2}" stroke="#eee" stroke-width="0.3"/>')
    y += 10
    b.append(T(15, y, "Züge in den Levels", 7, HAND)); y += 2
    for lv in levels:
        y += 4.0
        if y > 278:
            break
        b.append(T(15, y, lv["name"] + ": " + " · ".join(lv["zuege"]), 2.8, SANS, fill="#444"))
    b.append(fuss(2, "Teile pro Level"))
    return page(210, 297, "\n".join(b))


def zugkarten():
    b = [T(15, 22, "Zugkarten", 12, HAND),
         T(15, 30, "Eine Karte pro Zug. Tempo mit einer Büroklammer oder einem Stein anzeigen. Pro Runde höchstens 2 weiter oder zurück.", 3.8, SANS, fill="#555")]
    y = 40
    for name, typ, lang, vmax, c in [("IC", "Intercity", 10, 10, COL["IC 1"]), ("R", "Regio", 5, 7, COL["R 2"]), ("G", "Güterzug", 15, 5, COL["G 3"])]:
        h = 74
        b.append(f'<rect x="15" y="{y}" width="180" height="{h}" rx="3" fill="#fff" stroke="#999" stroke-width="0.4" stroke-dasharray="1.5 1"/>')
        b.append(f'<rect x="15" y="{y}" width="180" height="11" rx="3" fill="{c}"/>')
        b.append(T(20, y + 8, f"{typ}", 6, SANS, "bold", fill="#fff") + T(190, y + 8, "Name: ____________", 4.2, SANS, anchor="end", fill="#fff"))
        b.append(T(20, y + 19, f"{lang} Felder lang = {lang*3} cm = {lang/5:g} {'Kachel' if lang == 5 else 'Kacheln'} · höchstens {vmax} Felder pro Runde ({vmax*KMH} km/h)", 3.8))
        b.append(T(20, y + 26, "von ______________  nach ______________  hält in ______________  ab Minute ____", 3.8))
        b.append(T(20, y + 36, "Tempo:", 4, SANS, "bold"))
        for i in range(vmax + 1):
            cx = 40 + i * 14
            b.append(f'<circle cx="{cx}" cy="{y+40}" r="5.6" fill="#fff" stroke="{c}" stroke-width="0.9"/>')
            b.append(T(cx, y + 41.6, str(i), 4.6, SANS, "bold", "middle"))
            b.append(T(cx, y + 50, f"{i*KMH}", 2.8, SANS, "normal", "middle", fill="#777"))
        b.append(T(20, y + 50, "km/h", 2.8, SANS, fill="#777"))
        # Zug in Originallänge (gekürzt auf die Kartenbreite)
        b.append(T(20, y + 62, f"Wagen: {lang} Felder – baut den Zug aus {lang} Teilen zu 3 cm (oder aus Holzklötzen).", 3.4, SANS, fill="#555"))
        x = 20
        for k in range(lang):
            b.append(f'<rect x="{x:.1f}" y="{y+65}" width="9.4" height="4.6" rx="{2.2 if k == 0 else 0.6}" fill="{c}" opacity="{1 if k == 0 else 0.75}"/>')
            x += 10.6
        y += h + 8
    b.append(fuss(3, "Zugkarten"))
    return page(210, 297, "\n".join(b))


def ausmalseite(wagen, nr, titel, eigener=False):
    """Züge 1:1 (1 Wagen = 1 Kachel = 15 cm) zum Ausmalen und Ausschneiden, gezeichnet wie im Spiel, nur ohne Farbe."""
    b = [T(15, 22, titel, 12, HAND),
         T(15, 30, "1:1 – ein Wagen ist so lang wie eine Kachel (15 cm). Ausmalen, auf Karton kleben, ausschneiden.", 3.6, SANS, fill="#555")]
    y = 46
    for w in wagen:
        b.append(T(15, y - 2, w["name"], 4.2, SANS, "bold") + T(195, y - 2, "Name: ______________", 3.6, SANS, anchor="end", fill="#777"))
        b.append(f'<rect x="{30 - 2.5}" y="{y}" width="{K * S + 5:.1f}" height="{8 * S:.1f}" rx="2" fill="none" stroke="#999" stroke-width="0.3" stroke-dasharray="1.5 1"/>')
        b.append(f'<g transform="translate(30 {y + 4 * S:.2f}) scale({S})">{w["svg"]}</g>')
        y += 8 * S + 8
    if eigener:
        b.append(T(15, y - 2, "Dein eigener Wagen", 4.2, SANS, "bold") + T(195, y - 2, "Ladung: ______________", 3.6, SANS, anchor="end", fill="#777"))
        b.append(f'<rect x="30" y="{y + 0.5 * S:.2f}" width="{K * S:.1f}" height="{7 * S:.1f}" rx="1" fill="#fff" stroke="#1d1d1d" stroke-width="0.9"/>')
    b.append(fuss(nr, titel))
    return page(210, 297, "\n".join(b))


if __name__ == "__main__":
    levels = json.loads(subprocess.run(["node", os.path.join(OUT, "formen-zaehlen.mjs")], capture_output=True, text=True, check=True, cwd=ROOT).stdout)
    wagen = json.loads(subprocess.run(["node", os.path.join(OUT, "zuege-ausmalen.mjs")], capture_output=True, text=True, check=True, cwd=ROOT).stdout)
    seiten = [("fz-1", uebersicht(levels)), ("fz-2", liste(levels)), ("fz-3", zugkarten()),
              ("fz-3a", ausmalseite(wagen[:6], 4, "Züge zum Ausmalen")), ("fz-3b", ausmalseite(wagen[6:], 5, "Güterwagen zum Ausmalen", eigener=True))]
    nr = 6
    for form, teile in (("kachel", KACHEL_TEILE), ("waben", WABEN_TEILE)):
        for art in teile:
            seiten.append((f"fz-{nr:02d}-{form}-{art}", kachelseite(form, art, nr)))
            nr += 1
    render(seiten, f"{OUT}/out/Zugwelt - Kacheln und Waben.pdf")
    print("ok", len(seiten), "Seiten")
