"""Kachel-Unterlage für die analoge Kachelwelt (A4, 1:1): Ein Papier 15 x 15 cm wird in den Rahmen gelegt,
alle Marken liegen aussen an der Kante und werden mit Bleistift aufs Papier übertragen.
    python3 tools/leerkachel.py            → druck-pdf/Kachel-Unterlage zum Anzeichnen.pdf
Masse aus dem Spielmotor (src/engine/welt.js): Kachel 150 mm, Feld 30 mm, Kurvenmitte 75 mm um die Ecke,
Strassenbreiten H 70, D 65, Q 50, G/Brücke 40, K 30, Wasser 80, Gleis 16,5 (H0), Busspur +32, Veloweg +14, Ausweichstelle +30.
Seite 1: die Unterlage (einmal drucken, immer wieder brauchen). Seite 2: Beispiele, wie die Kacheln aussehen."""
import math, os
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "druck-pdf"); os.makedirs(OUT, exist_ok=True)
FONT = os.path.join(ROOT, "node_modules", "@fontsource")
T, HT = 150.0, 75.0
HELP = "#7fb0d6"      # leichtes Blau: gut sichtbar, verschwindet unter Bleistift und Farbe
HELP2 = "#a9cbe6"
INK = "#1d1d1d"
WIDTHS = [("7", "Hauptstrasse", 70, "60"), ("6,5", "Dorfstrasse", 65, "50"), ("5", "Quartierstrasse", 50, "30"), ("4", "Gasse, Brücke", 40, "30"), ("3", "Kiesweg", 30, "20")]
WATER, GAUGE = 80, 16.5

def f(v): return f"{v:.2f}".rstrip("0").rstrip(".")

def marks(s=1.0, labels=True):
    """Hilfslinien einer Kachel, Ursprung oben links, Grösse 150*s"""
    o = []; k = s
    L = lambda x1, y1, x2, y2, w=.18, c=HELP, d=None: o.append(f'<line x1="{f(x1*k)}" y1="{f(y1*k)}" x2="{f(x2*k)}" y2="{f(y2*k)}" stroke="{c}" stroke-width="{f(w*max(k,.6))}"' + (f' stroke-dasharray="{d}"' if d else "") + ' stroke-linecap="round"/>')
    txt = lambda x, y, t, sz=1.9, anc="middle", c=HELP, rot=0: o.append(f'<text x="{f(x*k)}" y="{f(y*k)}" font-size="{f(sz*max(k,.7))}" text-anchor="{anc}" fill="{c}" font-family="Atkinson Hyperlegible" font-weight="700"' + (f' transform="rotate({rot} {f(x*k)} {f(y*k)})"' if rot else "") + f'>{t}</text>')
    # 1) Mittellinien (auch die Viertel der Kreuzungsmitte)
    L(HT, 0, HT, T, .2, HELP, "0.6 1.4"); L(0, HT, T, HT, .2, HELP, "0.6 1.4")
    # 2) Feld-Raster 3 cm: kleine Kreuzchen, am Rand längere Striche
    for i in range(1, 5):
        for j in range(1, 5):
            x, y = i * 30, j * 30; L(x - 1.4, y, x + 1.4, y, .16, HELP2); L(x, y - 1.4, x, y + 1.4, .16, HELP2)
        a = i * 30
        for (x1, y1, x2, y2) in [(a, 0, a, 4), (a, T, a, T - 4), (0, a, 4, a), (T, a, T - 4, a)]: L(x1, y1, x2, y2, .2, HELP)
    # 3) Massstab am Rand: alle 5 mm ein Strichlein (Busspur, Veloweg, Ausweichstelle abmessen)
    for m in range(5, 150, 5):
        if m % 30 == 0 or m == 75: continue
        ln = 1.6 if m % 10 == 0 else 1.0
        for (x1, y1, x2, y2) in [(m, 0, m, ln), (m, T, m, T - ln), (0, m, ln, m), (T, m, T - ln, m)]: L(x1, y1, x2, y2, .12, HELP2)
    # 4) Strassenränder an jeder Kante (immer in der Kantenmitte): H D Q G K, Wasser, Gleis
    edges = [("N", lambda d: (HT + d, 0), (0, 1)), ("S", lambda d: (HT + d, T), (0, -1)), ("W", lambda d: (0, HT + d), (1, 0)), ("E", lambda d: (T, HT + d), (-1, 0))]
    ticks = [(w / 2, ch, 7.5 if ch in ("7", "5", "3") else 5.2) for ch, _, w, _ in WIDTHS] + [(WATER / 2, "8", 9.5), (GAUGE / 2, "", 3.2)]
    for side, P, (nx, ny) in edges:
        for half, ch, ln in ticks:
            for sg in (-1, 1):
                x, y = P(sg * half); L(x, y, x + nx * ln, y + ny * ln, .22 if ch else .3, HELP if ch != "8" else HELP2)
                if labels and ch:
                    if side in "NS": txt(x, y + ny * (ln + 2.2) + .6, ch, 1.7)
                    else: txt(x + nx * (ln + 1.0), y + .6, ch, 1.7, "start" if nx > 0 else "end")
        if labels:  # Gleis-Zeichen zwischen den Schienen-Strichen
            x, y = P(0); txt(x + nx * 4.8, y + ny * 4.8 + .6, "Gleis", 1.3)
    # 5) Kurven: Zirkelpunkt in jeder Ecke, Mittelbogen (Radius 7,5 cm), auf der Diagonale die Ränder jeder Strasse
    corners = [(0, 0, 1, 1), (T, 0, -1, 1), (0, T, 1, -1), (T, T, -1, -1)]
    for cx, cy, sx, sy in corners:
        o.append(f'<circle cx="{f(cx*k + sx*1.6*k)}" cy="{f(cy*k + sy*1.6*k)}" r="{f(.55*max(k,.6))}" fill="{HELP}"/>')
        a0 = math.atan2(sy, 0); a1 = math.atan2(0, sx)
        x1, y1 = cx + sx * 0, cy + sy * HT; x2, y2 = cx + sx * HT, cy
        sweep = 1 if sx * sy < 0 else 0
        o.append(f'<path d="M{f(x1*k)} {f(y1*k)} A{f(HT*k)} {f(HT*k)} 0 0 {sweep} {f(x2*k)} {f(y2*k)}" fill="none" stroke="{HELP2}" stroke-width="{f(.16*max(k,.6))}" stroke-dasharray="0.6 1.6" stroke-linecap="round"/>')
        # Felder in der Kurve: 4 gleich lange Stücke auf dem Mittelbogen
        for q in (1, 2, 3):
            ang = q * math.pi / 8; ux, uy = sx * math.sin(ang), sy * math.cos(ang)
            L(cx + ux * (HT - 2.2), cy + uy * (HT - 2.2), cx + ux * (HT + 2.2), cy + uy * (HT + 2.2), .2, HELP)
    return "".join(o)

def tile(x, y, s=1.0, labels=True, cut=True, extra="", inner=True):
    S = T * s
    g = f'<g transform="translate({f(x)} {f(y)})"><rect x="0" y="0" width="{f(S)}" height="{f(S)}" fill="#fff"/>{marks(s, labels) if inner else ""}{extra}'
    if cut:
        g += f'<rect x="0" y="0" width="{f(S)}" height="{f(S)}" fill="none" stroke="#6f6f6f" stroke-width="{.3 if s >= 1 else .25}"/>'
    return g + "</g>"

def cropmarks(x, y, S, d=4, gap=1.5):
    o = []
    for cx, cy, sx, sy in [(x, y, -1, -1), (x + S, y, 1, -1), (x, y + S, -1, 1), (x + S, y + S, 1, 1)]:
        o.append(f'<line x1="{f(cx + sx*gap)}" y1="{f(cy)}" x2="{f(cx + sx*(gap+d))}" y2="{f(cy)}" stroke="#555" stroke-width=".2"/>')
        o.append(f'<line x1="{f(cx)}" y1="{f(cy + sy*gap)}" x2="{f(cx)}" y2="{f(cy + sy*(gap+d))}" stroke="#555" stroke-width=".2"/>')
    return "".join(o)

# ---------- Beispiele (Bleistift-Look) für Seite 2 ----------
def pencil(d, w=.45): return f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def dash(d, w=.3): return f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{w}" stroke-dasharray="2 2"/>'
def fill(d, c): return f'<path d="{d}" fill="{c}" stroke="none"/>'
ROAD = "#e9e9e9"

def ex_gerade(k, w=70, mitte=True, bus=False, bay=False):
    h = w / 2; o = []
    top, bot = HT - h, HT + h
    if bus: bot += 32
    if bay:
        o.append(fill(f"M{f(15*k)} {f(bot*k)} L{f(35*k)} {f((bot+30)*k)} L{f(115*k)} {f((bot+30)*k)} L{f(135*k)} {f(bot*k)} Z", ROAD))
        o.append(pencil(f"M0 {f(bot*k)} L{f(15*k)} {f(bot*k)} L{f(35*k)} {f((bot+30)*k)} L{f(115*k)} {f((bot+30)*k)} L{f(135*k)} {f(bot*k)} L{f(T*k)} {f(bot*k)}"))
    o.insert(0, fill(f"M0 {f(top*k)} H{f(T*k)} V{f(bot*k)} H0 Z", ROAD))
    o.append(pencil(f"M0 {f(top*k)} H{f(T*k)}"))
    if not bay: o.append(pencil(f"M0 {f(bot*k)} H{f(T*k)}"))
    if mitte: o.append(dash(f"M0 {f(HT*k)} H{f(T*k)}", .35))
    if bus:
        o.append(pencil(f"M0 {f((HT+h)*k)} H{f(T*k)}", .3)); o.append(f'<text x="{f(HT*k)}" y="{f((HT+h+20)*k)}" font-size="{f(9*k)}" text-anchor="middle" fill="{INK}" font-family="Patrick Hand">BUS</text>')
    for a in (30, 60, 90, 120): o.append(f'<path d="M{f(a*k)} {f(top*k)} V{f((HT+h)*k)}" stroke="{INK}" stroke-width=".22" stroke-dasharray="1 1.6"/>')
    return "".join(o)

def ex_kurve(k, w=65):
    h = w / 2; ri, ro = HT - h, HT + h  # Ecke unten links (Arme W und S)
    d = f"M0 {f((T-ro)*k)} A{f(ro*k)} {f(ro*k)} 0 0 1 {f(ro*k)} {f(T*k)} L{f(ri*k)} {f(T*k)} A{f(ri*k)} {f(ri*k)} 0 0 0 0 {f((T-ri)*k)} Z"
    o = [fill(d, ROAD), pencil(f"M0 {f((T-ro)*k)} A{f(ro*k)} {f(ro*k)} 0 0 1 {f(ro*k)} {f(T*k)}"), pencil(f"M0 {f((T-ri)*k)} A{f(ri*k)} {f(ri*k)} 0 0 1 {f(ri*k)} {f(T*k)}"),
         dash(f"M0 {f((T-HT)*k)} A{f(HT*k)} {f(HT*k)} 0 0 1 {f(HT*k)} {f(T*k)}", .35)]
    # Zirkel
    o.append(f'<circle cx="{f(1.6*k)}" cy="{f((T-1.6)*k)}" r="{f(1.6)}" fill="none" stroke="#c4302b" stroke-width=".35"/>')
    o.append(f'<path d="M{f(1.6*k)} {f((T-1.6)*k)} L{f(ro*.707*k)} {f((T-ro*.707)*k)}" stroke="#c4302b" stroke-width=".3" stroke-dasharray="1.2 1"/>')
    return "".join(o)

def ex_einm(k, wa=50, wb=50, kreuz=False):
    ha, hb = wa / 2, wb / 2; o = []
    rect = f"M0 {f((HT-ha)*k)} H{f(T*k)} V{f((HT+ha)*k)} H0 Z"
    stem = f"M{f((HT-hb)*k)} {f((HT)*k)} V{f(T*k)} H{f((HT+hb)*k)} V{f(HT*k)} Z"
    o.append(fill(rect, ROAD)); o.append(fill(stem, ROAD))
    if kreuz: o.append(fill(f"M{f((HT-hb)*k)} 0 V{f(HT*k)} H{f((HT+hb)*k)} V0 Z", ROAD))
    o.append(pencil(f"M0 {f((HT-ha)*k)} H{f((HT-hb)*k)}" + (f" V0 M{f((HT+hb)*k)} 0 V{f((HT-ha)*k)} H{f(T*k)}" if kreuz else f" H{f(T*k)}")))
    o.append(pencil(f"M0 {f((HT+ha)*k)} H{f((HT-hb)*k)} V{f(T*k)} M{f((HT+hb)*k)} {f(T*k)} V{f((HT+ha)*k)} H{f(T*k)}"))
    # Mitte in Viertel
    o.append(f'<path d="M{f((HT-hb)*k)} {f(HT*k)} H{f((HT+hb)*k)} M{f(HT*k)} {f((HT-ha)*k)} V{f((HT+ha)*k)}" stroke="{INK}" stroke-width=".22" stroke-dasharray="1 1.4"/>')
    return "".join(o)

def ex_gleis(k, ueber=False):
    o = []
    if ueber: o.append(fill(f"M{f((HT-25)*k)} 0 V{f(T*k)} H{f((HT+25)*k)} V0 Z", ROAD)); o.append(pencil(f"M{f((HT-25)*k)} 0 V{f(T*k)} M{f((HT+25)*k)} 0 V{f(T*k)}"))
    for x in range(4, 150, 9):
        if ueber and HT - 27 < x < HT + 27: continue
        o.append(f'<path d="M{f(x*k)} {f((HT-13)*k)} V{f((HT+13)*k)}" stroke="#8a7a66" stroke-width="{f(1.6*k)}"/>')
    for d in (-GAUGE / 2, GAUGE / 2): o.append(pencil(f"M0 {f((HT+d)*k)} H{f(T*k)}", .4))
    if ueber:
        for x in (HT - 31, HT + 31): o.append(f'<path d="M{f(x*k)} {f((HT-22)*k)} V{f((HT+22)*k)}" stroke="#c4302b" stroke-width=".5" stroke-dasharray="1.6 1.2"/>')
    return "".join(o)

def ex_fluss(k):
    o = [fill(f"M{f((HT-40)*k)} 0 V{f(T*k)} H{f((HT+40)*k)} V0 Z", "#d6ebf7"), pencil(f"M{f((HT-40)*k)} 0 V{f(T*k)} M{f((HT+40)*k)} 0 V{f(T*k)}", .35)]
    o.append(fill(f"M0 {f((HT-20)*k)} H{f(T*k)} V{f((HT+20)*k)} H0 Z", ROAD)); o.append(pencil(f"M0 {f((HT-20)*k)} H{f(T*k)} M0 {f((HT+20)*k)} H{f(T*k)}"))
    o.append(pencil(f"M{f((HT-40)*k)} {f((HT-23)*k)} H{f((HT+40)*k)} M{f((HT-40)*k)} {f((HT+23)*k)} H{f((HT+40)*k)}", .6))
    return "".join(o)

EXAMPLES = [
    ("Gerade · Hauptstrasse", "Links und rechts bei 7 anzeichnen, gerade verbinden. Felder alle 3 cm.", lambda k: ex_gerade(k, 70)),
    ("Kurve · Dorfstrasse", "Bei 6,5 anzeichnen. Zirkelspitze in die Papierecke, zweimal: innen und aussen.", lambda k: ex_kurve(k, 65)),
    ("Einmündung · Quartierstrasse", "Ränder bei 5. Die Mitte (Striche «Mitte») teilt die Kreuzung in Viertel.", lambda k: ex_einm(k, 50, 50)),
    ("Kreuzung · Haupt mit Gasse", "Die breitere Strasse läuft durch, die Gasse (4) stösst an.", lambda k: ex_einm(k, 70, 40, True)),
    ("Busspur · Hauptstrasse", "Auf einer Seite 3,2 cm dazu (Massstab: Strichlein alle 5 mm).", lambda k: ex_gerade(k, 70, True, True)),
    ("Ausweichstelle · Gasse", "3 cm breiter, mit schrägen Anfängen.", lambda k: ex_gerade(k, 40, False, False, True)),
    ("Gleis", "Zwei Schienen bei den braunen Strichen (1,65 cm Abstand).", lambda k: ex_gleis(k)),
    ("Bahnübergang", "Strasse quer über das Gleis, rot gestrichelt: Schranke.", lambda k: ex_gleis(k, True)),
    ("Fluss mit Brücke", "Wasser bei 8. Die Brücke ist 4 cm breit wie eine Gasse.", lambda k: ex_fluss(k)),
]

def unterlage():
    """Seite 1: Unterlage. Ein Papier 15 x 15 cm kommt in den Rahmen, alle Marken liegen aussen an der Kante."""
    x0, y0, S = 30.0, 52.0, T
    o = []
    L = lambda x1, y1, x2, y2, w=.3, c=INK, d=None: o.append(f'<line x1="{f(x1)}" y1="{f(y1)}" x2="{f(x2)}" y2="{f(y2)}" stroke="{c}" stroke-width="{w}"' + (f' stroke-dasharray="{d}"' if d else "") + ' stroke-linecap="round"/>')
    txt = lambda x, y, t, sz=2.6, anc="middle", c=INK, wt=700, fam="Atkinson Hyperlegible": o.append(f'<text x="{f(x)}" y="{f(y)}" font-size="{sz}" text-anchor="{anc}" fill="{c}" font-family="{fam}" font-weight="{wt}">{t}</text>')
    BL = "#2f6fa8"; GR = "#8a8a8a"
    o.append(f'<text x="105" y="15" font-size="8.5" text-anchor="middle" font-family="Patrick Hand" fill="{INK}">Kachel-Unterlage</text>')
    o.append(f'<text x="105" y="22.5" font-size="3.4" text-anchor="middle" font-family="Atkinson Hyperlegible" fill="#555">Papier 15 × 15 cm in den Rahmen legen, an der Kante anzeichnen. Drucken mit 100 % («Tatsächliche Grösse»).</text>')
    # Rahmen: Kante des Papiers, Eckwinkel aussen
    o.append(f'<rect x="{f(x0)}" y="{f(y0)}" width="{f(S)}" height="{f(S)}" fill="#f6f9fc" stroke="{INK}" stroke-width=".45"/>')
    for cx, cy, sx, sy in [(x0, y0, -1, -1), (x0 + S, y0, 1, -1), (x0, y0 + S, -1, 1), (x0 + S, y0 + S, 1, 1)]:
        o.append(f'<path d="M{f(cx + sx*.6)} {f(cy + sy*9)} V{f(cy + sy*.6)} H{f(cx + sx*9)}" fill="none" stroke="{INK}" stroke-width="1.1" stroke-linejoin="miter"/>')
    # Marken an allen vier Kanten. a = Abstand vom Kantenanfang (links bzw. oben), aussen = vom Papier weg
    sides = [(lambda a, d: (x0 + a, y0 - d), "N"), (lambda a, d: (x0 + a, y0 + S + d), "S"), (lambda a, d: (x0 - d, y0 + a), "W"), (lambda a, d: (x0 + S + d, y0 + a), "E")]
    WID = [(35, "7", 13.5), (32.5, "6,5", 8.5), (25, "5", 13.5), (20, "4", 8.5), (15, "3", 13.5), (40, "8", 18.5)]
    for P, side in sides:
        vert = side in "WE"
        def lab(a, d, t, sz=2.6, c=INK, wt=700):
            x, y = P(a, d)
            if vert: txt(x + (1 if side == "E" else -1) * .2, y + .9, t, sz, "start" if side == "E" else "end", c, wt)
            else: txt(x, y + (.0 if side == "N" else sz * .75), t, sz, "middle", c, wt)
        # Massstab: alle 5 mm
        for m in range(5, 150, 5):
            x1, y1 = P(m, .6); x2, y2 = P(m, 2.2 if m % 10 == 0 else 1.6); L(x1, y1, x2, y2, .15, GR)
        # Felder: alle 3 cm
        for m in (30, 60, 90, 120):
            x1, y1 = P(m, .6); x2, y2 = P(m, 4.5); L(x1, y1, x2, y2, .35, GR)
        # Mitte der Kante
        if vert:  # links und rechts kürzer, Wort über dem Strich (bleibt im Druckbereich)
            x1, y1 = P(HT, .6); x2, y2 = P(HT, 19); L(x1, y1, x2, y2, .5, INK); xm, ym = P(HT, 11); txt(xm, ym - 1.3, "Mitte", 2.3)
        else:
            x1, y1 = P(HT, .6); x2, y2 = P(HT, 22); L(x1, y1, x2, y2, .5, INK); lab(HT, 23.4, "Mitte", 2.4)
        # Strassenränder (Breite in cm) beidseits der Mitte
        for half, t, ln in WID:
            for sg in (-1, 1):
                a = HT + sg * half; x1, y1 = P(a, .6); x2, y2 = P(a, ln); L(x1, y1, x2, y2, .4 if t != "8" else .35, BL if t != "8" else "#5aa0d0")
                lab(a, ln + (1.1 if not vert else .9) + (.0 if side == "N" or vert else .0), t, 2.6, BL if t != "8" else "#3c86bf")
        # Gleis: Schienen 1,65 cm
        for sg in (-1, 1):
            a = HT + sg * GAUGE / 2; x1, y1 = P(a, .6); x2, y2 = P(a, 5.5); L(x1, y1, x2, y2, .45, "#8a5a2b")
        # Kurven-Felder: Lineal von der gegenüberliegenden Ecke durch diese Marke (22,5° und 67,5°)
        for a in (S * math.tan(math.pi / 8), S - S * math.tan(math.pi / 8)):
            x, y = P(a, 2.6); o.append(f'<path d="M{f(x)} {f(y-1.1)} l1.1 1.1 l-1.1 1.1 l-1.1 -1.1 Z" fill="none" stroke="#c4302b" stroke-width=".3"/>')
    # Kanten-Beschriftung «Gleis» einmal oben
    x, y = sides[0][0](HT + 12, 7.6); txt(x, y, "Gleis", 2.2, "start", "#8a5a2b", 400)
    # Text im Rahmen (sichtbar, solange kein Papier aufliegt)
    lines = ["Hier das Papier 15 × 15 cm hinlegen,", "genau in die vier Ecken.", "", "1  An der Kante mit Bleistift kleine Striche machen:", "    bei der Breite der Strasse (blau, in cm),", "    für Felder alle 3 cm (grau), Mitte (schwarz).",
             "2  Papier wegnehmen, Striche mit dem Lineal verbinden.", "3  Kurve: Zirkelspitze in die Papierecke,", "    bis zum Strich öffnen, Bogen ziehen (innen und aussen).", "4  Kurve in 4 Felder: Lineal an die Ecke der Kurve, dann", "    zur Ecke gegenüber und zu den zwei roten ◇,", "    die auf den zwei anderen Kanten näher bei der Kurve liegen.",
             "5  Busspur 3,2 cm, Veloweg 1,4 cm, Ausweichstelle 3 cm:", "    mit dem Massstab (Strichlein alle 5 mm) abmessen."]
    yy = y0 + 22
    for t in lines:
        o.append(f'<text x="{f(x0 + 12)}" y="{f(yy)}" font-size="3.3" font-family="Atkinson Hyperlegible" fill="#4a5a68" xml:space="preserve">{t}</text>'); yy += 6.6 if t == "" else 5.6
    # Kontrolle 3 cm und Legende unten
    yb = y0 + S + 30
    o.append(f'<path d="M30 {f(yb)} H60 M30 {f(yb-1.4)} V{f(yb+1.4)} M60 {f(yb-1.4)} V{f(yb+1.4)}" stroke="{INK}" stroke-width=".3"/><text x="63" y="{f(yb+1.2)}" font-size="3" font-family="Atkinson Hyperlegible" fill="#555">Kontrolle: Dieser Strich ist genau 3 cm lang (1 Feld = 10 km/h).</text>')
    leg = ["Blau, Breite in cm: 7 Hauptstrasse (60 km/h) · 6,5 Dorfstrasse (50) · 5 Quartierstrasse (30) · 4 Gasse, Brücke (30) · 3 Kiesweg (20)",
           "Hellblau 8: Wasser · Braun: die zwei Schienen vom Gleis · Schwarz: Mitte der Kante, da treffen sich alle Strassen.",
           "Tipp: Die Unterlage auf Halbkarton drucken oder auf Karton kleben, dann hält sie lange."]
    for k, t in enumerate(leg): o.append(f'<text x="30" y="{f(yb + 8 + k*4.8)}" font-size="2.85" font-family="Atkinson Hyperlegible" fill="{INK}">{t}</text>')
    return "".join(o)

def page2():
    s = f'<text x="105" y="17" font-size="9" text-anchor="middle" font-family="Patrick Hand" fill="{INK}">So sehen die Kacheln aus</text>'
    s += f'<text x="105" y="25" font-size="3.6" text-anchor="middle" font-family="Atkinson Hyperlegible" fill="#555">Beispiele, kleiner als echt. Alle Kacheln lassen sich drehen. Gezeichnet mit der Unterlage auf der Vorderseite.</text>'
    k = 0.38; S = T * k; gx = (210 - 3 * S) / 4
    for i, (title, tip, fn) in enumerate(EXAMPLES):
        cx = gx + (i % 3) * (S + gx); cy = 34 + (i // 3) * (S + 30)
        s += tile(cx, cy, k, labels=False, extra=fn(k), inner=False)
        s += f'<text x="{f(cx)}" y="{f(cy+S+5)}" font-size="3.6" font-family="Patrick Hand" fill="{INK}">{title}</text>'
        # Tipp umbrechen
        words, line, lines = tip.split(), "", []
        for w in words:
            if len(line) + len(w) > 34: lines.append(line); line = w
            else: line = (line + " " + w).strip()
        lines.append(line)
        for j, ln in enumerate(lines): s += f'<text x="{f(cx)}" y="{f(cy+S+9.5+j*3.6)}" font-size="2.7" font-family="Atkinson Hyperlegible" fill="#444">{ln}</text>'
    return s

def html():
    ff = lambda fam, path, wt=400: f'@font-face{{font-family:"{fam}";font-weight:{wt};src:url("file://{os.path.join(FONT, path)}") format("woff2")}}'
    css = ff("Patrick Hand", "patrick-hand/files/patrick-hand-latin-400-normal.woff2") + ff("Atkinson Hyperlegible", "atkinson-hyperlegible/files/atkinson-hyperlegible-latin-400-normal.woff2") + ff("Atkinson Hyperlegible", "atkinson-hyperlegible/files/atkinson-hyperlegible-latin-700-normal.woff2", 700)
    css += "@page{size:A4;margin:0}html,body{margin:0}svg{display:block;page-break-after:always}"
    pg = lambda inner: f'<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297">{inner}</svg>'
    return f'<!doctype html><html><head><meta charset="utf-8"><style>{css}</style></head><body>{pg(unterlage())}{pg(page2())}</body></html>'

if __name__ == "__main__":
    src = os.path.join(OUT, "leerkachel.html"); open(src, "w", encoding="utf-8").write(html())
    pdf = os.path.join(OUT, "Kachel-Unterlage zum Anzeichnen.pdf")
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(); pg.goto("file://" + src); pg.wait_for_timeout(600)
        pg.evaluate("document.fonts.ready"); pg.pdf(path=pdf, prefer_css_page_size=True, print_background=True); b.close()
    print(pdf)
