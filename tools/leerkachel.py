"""Kachel-Unterlage für die analoge Kachelwelt (A4, 1:1).
Ein Papier 15 x 15 cm wird in den Rahmen gelegt. Alle Marken liegen aussen an der Kante und tragen Buchstaben;
man überträgt sie mit Bleistift aufs Papier.
    python3 tools/leerkachel.py            → druck-pdf/Kachel-Unterlage zum Anzeichnen.pdf
Seite 1: Unterlage mit Legende. Seite 2: alle 23 Kachelarten mit Strassen, Wasser und Gleis (wie im Spiel), kleiner.
Masse aus dem Spielmotor (src/engine/welt.js, src/modes/welt*.js):
  Kachel 150 mm, Feld 30 mm, Strassen H 70, D 65, Q 50, G 40 (Brücke 40), K 30, Wasser 80, Gleis 16,5,
  Kurven um die Ecke (Mitte 75 mm), Busspur +32 (Anfang schräg 10–40 mm), Veloweg +14, Ausweichstelle +30 (schräg 25–45),
  Insel 12 mm (Strasse beidseits +6, schräg 35–55), Engstelle −20 (schräg 35–55), Strassenwechsel 65–85,
  Wendeplatz um die Kachelmitte: Platz 38 + halbe Breite (höchstens 71), Insel 38 − halbe Breite (mindestens 6)."""
import math, os, json, subprocess
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "druck-pdf"); os.makedirs(OUT, exist_ok=True)
FONT = os.path.join(ROOT, "node_modules", "@fontsource")
# Masse aus dem Spielmotor (eine Quelle für Spiel und Druck): node tools/masse.mjs
M = json.loads(subprocess.run(["node", os.path.join(ROOT, "tools", "masse.mjs")], capture_output=True, text=True, check=True).stdout)
T = float(M["KACHEL"]); HT = T / 2
INK, GR, BL, LB, BR, RD, OR, GN = "#1d1d1d", "#8a8a8a", "#2f6fa8", "#3c86bf", "#8a5a2b", "#c4302b", "#d0761c", "#5f9a4a"
ROAD, WAT, LAWN = "#e6e6e6", "#cfe6f5", "#e9f3df"
BUCH = {"autostrasse": "AS", "hauptstrasse": "H", "dorfstrasse": "D", "quartierstrasse": "Q", "gasse": "G", "kiesweg": "K"}
KR = M["KREISEL"]
STR = sorted([(BUCH[s["k"]], s["n"], s["w"], s["v"]) for s in M["STRASSEN"] if s["k"] in BUCH] + [("Br", "Brücke", M["BRUECKE"], 30)], key=lambda r: -r[2])
GAUGE = M["GLEIS"]; WASSER = M["WASSER"]; BUSW, VELOW, AUSW, INSELW, ENGW, WENDE_R = M["BUS"], M["VELO"], M["AUSWEICH"], M["INSEL"], M["ENG"], M["WENDE_R"]
def f(v): return f"{v:.2f}".rstrip("0").rstrip(".")
def cm(mm): return f(mm / 10).replace(".", ",")
def tx(x, y, t, sz=2.6, anc="middle", c=INK, wt=700, fam="Atkinson Hyperlegible", extra=""):
    return f'<text x="{f(x)}" y="{f(y)}" font-size="{f(sz)}" text-anchor="{anc}" fill="{c}" font-family="{fam}" font-weight="{wt}"{extra}>{t}</text>'
def ln(x1, y1, x2, y2, w=.3, c=INK, d=None):
    return f'<line x1="{f(x1)}" y1="{f(y1)}" x2="{f(x2)}" y2="{f(y2)}" stroke="{c}" stroke-width="{f(w)}"' + (f' stroke-dasharray="{d}"' if d else "") + ' stroke-linecap="round"/>'
def wende(w): return min(71, WENDE_R + w / 2), max(6, WENDE_R - w / 2)

# ------------------------------------------------------------------ Seite 1: Unterlage
def unterlage():
    x0, y0, S = 30.0, 50.0, T
    o = [f'<text x="105" y="13" font-size="8" text-anchor="middle" font-family="Patrick Hand" fill="{INK}">Kachel-Unterlage</text>',
         tx(105, 19.5, "Papier 15 × 15 cm in die vier Ecken legen, an der Kante bei den Buchstaben anzeichnen. Drucken mit 100 % («Tatsächliche Grösse»).", 3.0, wt=400, c="#555")]
    o.append(f'<rect x="{f(x0)}" y="{f(y0)}" width="{f(S)}" height="{f(S)}" fill="#f6f9fc" stroke="{INK}" stroke-width=".45"/>')
    for cx, cy, sx, sy in [(x0, y0, -1, -1), (x0 + S, y0, 1, -1), (x0, y0 + S, -1, 1), (x0 + S, y0 + S, 1, 1)]:
        o.append(f'<path d="M{f(cx + sx*.6)} {f(cy + sy*9)} V{f(cy + sy*.6)} H{f(cx + sx*9)}" fill="none" stroke="{INK}" stroke-width="1.1"/>')
    # P(a, d): Punkt an der Kante, a = Abstand vom Kantenanfang (links bzw. oben), d = Abstand vom Papier nach aussen
    sides = {"N": lambda a, d: (x0 + a, y0 - d), "S": lambda a, d: (x0 + a, y0 + S + d), "W": lambda a, d: (x0 - d, y0 + a), "E": lambda a, d: (x0 + S + d, y0 + a)}
    # Querschnitt: Ränder von der Kantenmitte aus. Länge gestaffelt, damit die Buchstaben Platz haben.
    QUER = [(w / 2, b, 13 if i % 2 == 0 else 7.5, BL) for i, (b, _, w, _) in enumerate(STR)] + [(WASSER / 2, "W", 16.5, LB), (GAUGE / 2, "S", 5, BR)]
    # Längs (orange, nur oben und unten): wo etwas schräg anfängt und aufhört, vom linken Rand gemessen
    LANG = [(10, "B"), (40, "B"), (110, "B"), (140, "B"), (25, "A"), (45, "A"), (105, "A"), (125, "A"), (35, "I"), (55, "I"), (95, "I"), (115, "I"), (65, "Ü"), (85, "Ü")]
    for side, P in sides.items():
        vert = side in "WE"; out = 1 if side in "SE" else -1
        def lab(a, d, t, c, sz=2.7):
            x, y = P(a, d)
            if vert: return tx(x + out * .3, y + .95, t, sz, "start" if side == "E" else "end", c)
            return tx(x, y + (sz * .72 if side == "S" else 0), t, sz, "middle", c)
        for m in range(5, 150, 5):  # Massstab alle 5 mm
            x1, y1 = P(m, .6); x2, y2 = P(m, 2.2 if m % 10 == 0 else 1.5); o.append(ln(x1, y1, x2, y2, .15, GR))
        for m in (30, 60, 90, 120):  # Felder alle 3 cm
            x1, y1 = P(m, .6); x2, y2 = P(m, 4.2); o.append(ln(x1, y1, x2, y2, .4, GR))
            if m in (30, 120): o.append(lab(m, 5.4, "F", GR, 2.3))
        x1, y1 = P(HT, .6); x2, y2 = P(HT, 18); o.append(ln(x1, y1, x2, y2, .55, INK)); o.append(lab(HT, 19.2, "M", INK))
        for half, t, L, c in QUER:
            for sg in (-1, 1):
                a = HT + sg * half; x1, y1 = P(a, .6); x2, y2 = P(a, L); o.append(ln(x1, y1, x2, y2, .42 if t != "S" else .5, c))
                if t != "S": o.append(lab(a, L + 1.1, t, c))
        o.append(lab(HT + 3.6, 6.4, "S", BR, 2.4))  # S neben den Schienen-Strichen
        for a in (S * math.tan(math.pi / 8), S - S * math.tan(math.pi / 8)):  # Kurvenfelder
            x, y = P(a, 2.8); o.append(f'<path d="M{f(x)} {f(y-1.1)} l1.1 1.1 l-1.1 1.1 l-1.1 -1.1 Z" fill="none" stroke="{RD}" stroke-width=".32"/>')
        if not vert:
            for a, t in LANG:
                x1, y1 = P(a, 21); x2, y2 = P(a, 23.8); o.append(ln(x1, y1, x2, y2, .45, OR)); o.append(lab(a, 25.2, t, OR, 2.5))
    # im Rahmen: kurze Anleitung (sichtbar ohne Papier)
    inside = ["So geht's", "1  Papier in die vier Ecken legen.", "2  An der Kante bei den Buchstaben der Kachel", "    kleine Striche machen (siehe Seite 2).", "3  Papier wegnehmen, mit dem Lineal verbinden.",
              "    Kurven mit dem Zirkel: Spitze in die Papierecke,", "    öffnen bis zum Strich.", "4  Längs-Marken A, I, B, Ü gibt es nur oben und", "    unten: das Papier so drehen, dass die Strasse", "    von links nach rechts geht.",
              "5  Wendeplatz: Zirkel in die Mitte, Masse unten.",
              "6  Alle Kachelarten: Seite 2."]
    yy = y0 + 26
    for i, t in enumerate(inside):
        o.append(f'<text x="{f(x0 + 16)}" y="{f(yy)}" font-size="{4.4 if i == 0 else 3.3}" font-family="{"Patrick Hand" if i == 0 else "Atkinson Hyperlegible"}" fill="#4a5a68" xml:space="preserve">{t}</text>'); yy += 8 if i == 0 else 5.5
    # Kontrolle und Legende
    yb = y0 + S + 33
    o.append(f'<path d="M30 {f(yb)} H60 M30 {f(yb-1.4)} V{f(yb+1.4)} M60 {f(yb-1.4)} V{f(yb+1.4)}" stroke="{INK}" stroke-width=".3"/>' + tx(63, yb + 1.1, "Kontrolle: genau 3 cm = 1 Feld = 10 km/h", 2.9, "start", "#555", 400))
    col1 = [("Quer: Ränder, an allen Kanten", None, None),
            *[(b, f"{n} {cm(w)} cm · {v} km/h", BL) for b, n, w, v in STR], ("W", f"Wasser {cm(WASSER)} cm", LB), ("S", f"Schienen vom Gleis {cm(GAUGE)} cm", BR),
            ("M", "Mitte: da treffen sich alle Strassen", INK)]
    col2 = [("Längs: nur oben und unten", None, None),
            ("A", f"Ausweichstelle {cm(AUSW)} cm breiter", OR), ("I", f"Insel (beidseits +{f(INSELW / 2)} mm) oder Engstelle (−{cm(ENGW)} cm)", OR),
            ("B", f"Busspur +{cm(BUSW)} cm oder Veloweg +{cm(VELOW)} cm", OR), ("Ü", "Übergang: Strasse wird schmaler", OR), ("", "Bei A, I, B: schräg vom 1. zum 2. Strich", OR),
            ("F", "Felder alle 3 cm (graue Striche)", GR), ("◇", "Kurve in 4 Felder: Lineal von der Kurvenecke", RD), ("", "durch die zwei näheren ◇ und die Ecke gegenüber", RD)]
    for ci, col in enumerate((col1, col2)):
        xx = 30 if ci == 0 else 108; yy = yb + 7.5
        for L, t, c in col:
            if c is None: o.append(tx(xx, yy, L, 3.0, "start", INK, 700)); yy += 4.6; continue
            o.append(tx(xx + 1.6, yy, L, 2.9, "middle", c, 700)); o.append(tx(xx + 4.6, yy, t, 2.7, "start", INK, 400)); yy += 3.2
    # Zirkelmass Wendeplatz
    zy = 286.5; zx = 30
    o.append(tx(zx, zy - 6.4, "Wendeplatz (Sackgasse): Zirkelspitze in die Kachelmitte, wo sich die M-Striche kreuzen. So weit öffnen:", 2.7, "start", INK, 700))
    o.append(ln(zx, zy, zx + 72, zy, .35, INK)); o.append(ln(zx, zy - 1.8, zx, zy + 1.8, .45, INK)); o.append(tx(zx - 1, zy + .9, "0", 2.4, "end", INK, 400))
    for c, _, w, _ in [r for r in STR if r[0] not in ("Br", "AS")]:
        ro, ri = wende(w)
        o.append(ln(zx + ro, zy - 2.4, zx + ro, zy, .35, BL)); o.append(ln(zx + ri, zy, zx + ri, zy + 2.4, .35, GN))
    lab_o = {}; lab_i = {}
    for c, _, w, _ in [r for r in STR if r[0] not in ("Br", "AS")]:
        ro, ri = wende(w); lab_o.setdefault(round(ro, 1), []).append(c); lab_i.setdefault(round(ri, 1), []).append(c)
    for r, cs in lab_o.items(): o.append(tx(zx + r + {"D": -1.5, "H": 1.3}.get("".join(cs), 0), zy - 3.1, "".join(cs), 2.2, "middle", BL))
    for r, cs in lab_i.items(): o.append(tx(zx + r, zy + 4.8, "".join(cs), 2.2, "middle", GN))
    o.append(tx(zx + 77, zy - 1.0, "oben: Rand vom Platz", 2.5, "start", BL, 400)); o.append(tx(zx + 77, zy + 2.9, "unten: Insel in der Mitte", 2.5, "start", GN, 400))
    return "".join(o)

# ------------------------------------------------------------------ Seiten 2 und 3: alle Kachelarten
PEN = 1.5
def pen(d, w=PEN, c=INK, extra=""): return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{f(w)}" stroke-linecap="round" stroke-linejoin="round"{extra}/>'
def area(d, c): return f'<path d="{d}" fill="{c}"/>'
def dashl(d, w=.9, c=INK, da="5 5"): return pen(d, w, c, f' stroke-dasharray="{da}"')
def poly(pts, close=True): return "M" + " L".join(f"{f(x)} {f(y)}" for x, y in pts) + (" Z" if close else "")
def ramp(u, a, b, c, d):  # 0 vor a, steigt bis b, 1 bis c, fällt bis d
    if u <= a or u >= d: return 0.0
    if u < b: return (u - a) / (b - a)
    if u <= c: return 1.0
    return (d - u) / (d - c)
def road_ew(top, bot, fields=True, mitte=False):
    """gerade Strasse von links nach rechts; top(u), bot(u) = Abstand des Randes von der Mittellinie"""
    us = list(range(0, 151, 1))
    up = [(u, HT - top(u)) for u in us]; dn = [(u, HT + bot(u)) for u in us]
    s = area(poly(up + dn[::-1]), ROAD) + pen(poly(up, False)) + pen(poly(dn, False))
    if mitte: s += dashl(f"M4 {HT} H146", 1.1, INK, "16 12")
    if fields:
        for a in (30, 60, 90, 120): s += dashl(f"M{a} {f(HT - top(a))} V{f(HT + bot(a))}", .7, INK, "2.5 3.5")
    return s
def W(k): return [w for c, _, w, _ in STR if c == k][0] / 2
def rails_ew(x1=0, x2=150, y=HT, skip=None):
    s = ""
    for x in range(int(x1) + 4, int(x2), 9):
        if skip and skip[0] < x < skip[1]: continue
        s += pen(f"M{x} {f(y-12)} V{f(y+12)}", 2.4, "#a08a70")
    return s + pen(f"M{f(x1)} {f(y-GAUGE/2)} H{f(x2)}", 1.3) + pen(f"M{f(x1)} {f(y+GAUGE/2)} H{f(x2)}", 1.3)
def arc_ws(r): return f"M0 {f(T-r)} A{f(r)} {f(r)} 0 0 1 {f(r)} {T}"  # Bogen um die Ecke unten links
def hand(x, y, t, sz=10): return tx(x, y, t, sz, extra=' font-family="Patrick Hand" font-weight="400"').replace('font-family="Atkinson Hyperlegible" font-weight="700" ', "")

def k_gerade(): return road_ew(lambda u: W("H"), lambda u: W("H"), True, True)
def k_kies(): return road_ew(lambda u: W("K"), lambda u: W("K"), True) + "".join(f'<circle cx="{x}" cy="{y}" r="1" fill="#9a9a9a"/>' for x in range(7, 150, 13) for y in (69, 81))
def k_kurve():
    h = W("D"); ri, ro = HT - h, HT + h
    s = area(f"M0 {f(T-ro)} A{f(ro)} {f(ro)} 0 0 1 {f(ro)} {T} L{f(ri)} {T} A{f(ri)} {f(ri)} 0 0 0 0 {f(T-ri)} Z", ROAD)
    s += pen(arc_ws(ro)) + pen(arc_ws(ri)) + dashl(arc_ws(HT), 1.1, INK, "16 12")
    for q in (1, 2, 3):
        a = q * math.pi / 8; s += dashl(f"M{f(ri*math.sin(a))} {f(T-ri*math.cos(a))} L{f(ro*math.sin(a))} {f(T-ro*math.cos(a))}", .7, INK, "2.5 3.5")
    return s + f'<circle cx="3" cy="{T-3}" r="3" fill="none" stroke="{RD}" stroke-width="1"/>'
def junction(main, cross, arms, prio=True):
    hm, hc = W(main), W(cross); s = area(f"M0 {HT-hm} H150 V{HT+hm} H0 Z", ROAD)
    if "S" in arms: s += area(f"M{HT-hc} {HT} V150 H{HT+hc} V{HT} Z", ROAD)
    if "N" in arms: s += area(f"M{HT-hc} 0 V{HT} H{HT+hc} V0 Z", ROAD)
    top = f"M0 {HT-hm} H{HT-hc} V0 M{HT+hc} 0 V{HT-hm} H150" if "N" in arms else f"M0 {HT-hm} H150"
    bot = f"M0 {HT+hm} H{HT-hc} V150 M{HT+hc} 150 V{HT+hm} H150" if "S" in arms else f"M0 {HT+hm} H150"
    s += pen(top) + pen(bot) + dashl(f"M{HT-hc} {HT} H{HT+hc} M{HT} {HT-hm} V{HT+hm}", .8, INK, "3 3")
    if prio and cross != main:  # Haifischzähne: die schmalere Strasse wartet
        for d in [a for a in arms if a in "NS"]:
            sg = 1 if d == "S" else -1; y = HT + sg * (hm + 3)
            for i in range(int(-hc) + 3, int(hc) - 2, 7): s += area(poly([(HT + i, y), (HT + i + 5, y), (HT + i + 2.5, y + sg * 5)]), INK)
    return s
def k_einm(): return junction("Q", "Q", "S", False)
def k_kreuz(): return junction("H", "G", "NS")
def k_stop():
    y = HT + W("D") + 4
    return junction("D", "G", "S", False) + pen(f"M{HT-W('G')} {y} H{HT+W('G')}", 2.4) + hand(HT, y + 14, "STOP", 9)
def k_sack():
    h = W("Q"); ro, ri = wende(2 * h); dl = math.asin(h / ro); x = HT - ro * math.cos(dl)
    s = area(f"M0 {HT-h} H{HT} V{HT+h} H0 Z", ROAD) + f'<circle cx="{HT}" cy="{HT}" r="{f(ro)}" fill="{ROAD}"/>'
    s += pen(f"M0 {HT-h} H{f(x)} A{f(ro)} {f(ro)} 0 1 1 {f(x)} {f(HT+h)} H0")
    return s + f'<circle cx="{HT}" cy="{HT}" r="{f(ri)}" fill="{LAWN}" stroke="{INK}" stroke-width="{PEN}"/><circle cx="{HT}" cy="{HT}" r="1.8" fill="{RD}"/>'
def k_wechsel():
    a, b = W("H"), W("Q"); g = lambda u: a + (b - a) * max(0, min(1, (u - 65) / 20))
    return road_ew(g, g, True)
def k_bus(velo=False):
    h = W("D") if velo else W("H"); extra = VELOW if velo else BUSW
    s = road_ew(lambda u: h, lambda u: h + extra * ramp(u, 10, 40, 110, 140), True, True) + pen(f"M40 {HT+h} H110", .9)
    return s + hand(HT, HT + h + (11 if velo else 21), "VELO" if velo else "BUS", 8 if velo else 10)
def k_bay():
    h = W("G"); return road_ew(lambda u: h, lambda u: h + AUSW * ramp(u, 25, 45, 105, 125), False)
def k_insel():
    h = W("H"); g = lambda u: h + 6 * ramp(u, 35, 55, 95, 115)
    return road_ew(g, g, False) + f'<path d="{poly([(38, HT), (55, HT-INSELW/2), (95, HT-INSELW/2), (112, HT), (95, HT+INSELW/2), (55, HT+INSELW/2)])}" fill="{LAWN}" stroke="{INK}" stroke-width="{PEN}"/>'
def k_eng():
    h = W("D"); s = road_ew(lambda u: h, lambda u: h - ENGW * ramp(u, 35, 55, 95, 115), False, True)
    return s + f'<path d="M35 {HT+h} L55 {HT+h-ENGW} L95 {HT+h-ENGW} L115 {HT+h} Z" fill="#f2d7a6" stroke="{INK}" stroke-width="1"/>'
def k_tunnel():
    q = W("Q"); s = road_ew(lambda u: q, lambda u: q, False)
    s += f'<path d="M40 22 Q75 4 110 22 L110 128 Q75 146 40 128 Z" fill="#c9b9a3" stroke="{INK}" stroke-width="{PEN}"/>'
    return s + pen(f"M40 {HT-q-3} V{HT+q+3} M110 {HT-q-3} V{HT+q+3}", 3) + hand(HT, HT + 3.5, "Tunnel", 11)
def k_fluss():
    w = WASSER / 2; return area(f"M{HT-w} 0 V150 H{HT+w} V0 Z", WAT) + pen(f"M{HT-w} 0 V150 M{HT+w} 0 V150", 1.1)
def k_flusskurve():
    ri, ro = HT - WASSER / 2, HT + WASSER / 2
    return area(f"M0 {f(T-ro)} A{f(ro)} {f(ro)} 0 0 1 {f(ro)} {T} L{f(ri)} {T} A{f(ri)} {f(ri)} 0 0 0 0 {f(T-ri)} Z", WAT) + pen(arc_ws(ro), 1.1) + pen(arc_ws(ri), 1.1)
def k_bruecke():
    return k_fluss() + area(f"M0 {HT-20} H150 V{HT+20} H0 Z", ROAD) + pen(f"M0 {HT-20} H150 M0 {HT+20} H150") + pen(f"M{HT-40} {HT-24} H{HT+40} M{HT-40} {HT+24} H{HT+40}", 2.2)
def k_gleis(): return rails_ew()
def k_gleiskurve():
    s = ""
    for q in range(1, 17):
        a = (q - .5) * math.pi / 32; s += pen(f"M{f((HT-12)*math.sin(a))} {f(T-(HT-12)*math.cos(a))} L{f((HT+12)*math.sin(a))} {f(T-(HT+12)*math.cos(a))}", 2.4, "#a08a70")
    return s + pen(arc_ws(HT - GAUGE / 2), 1.3) + pen(arc_ws(HT + GAUGE / 2), 1.3)
def k_bue():
    h = W("Q"); s = area(f"M{HT-h} 0 V150 H{HT+h} V0 Z", ROAD) + pen(f"M{HT-h} 0 V150 M{HT+h} 0 V150") + rails_ew(skip=(HT - h - 2, HT + h + 2))
    return s + pen(f"M{HT-h-6} {HT-22} V{HT+22} M{HT+h+6} {HT-22} V{HT+22}", 1.6, RD, ' stroke-dasharray="4 3"')
def k_bahnhof():
    return rails_ew() + f'<rect x="12" y="{HT+16}" width="126" height="20" fill="#d9d2c6" stroke="{INK}" stroke-width="1.2"/>' + hand(HT, HT + 31, "Bahnhof", 11)
def k_ebruecke(): return k_fluss() + area(f"M0 {HT-14} H150 V{HT+14} H0 Z", "#ffffff") + rails_ew() + pen(f"M{HT-40} {HT-16} H{HT+40} M{HT-40} {HT+16} H{HT+40}", 2.2)
def k_parkplatz():
    s = area("M10 10 H140 V140 H10 Z", ROAD) + pen("M90 140 H140 V10 H10 V140 H60")
    for x in range(10, 141, 26): s += pen(f"M{x} 10 V48 M{x} 102 V140", 1)
    return s + tx(HT, 83, "P", 22) + pen("M60 140 V150 M90 140 V150", 1.2)
def k_kreisel():
    R, hw, ri, rp = KR["R"], KR["HW"], KR["INSEL"], KR["INSEL"] + KR["PFLASTER"]; ro = R + hw; h = W("Q")
    s = area(f"M{HT-h} 0 V150 H{HT+h} V0 Z M0 {HT-h} H150 V{HT+h} H0 Z", ROAD) + f'<circle cx="{HT}" cy="{HT}" r="{f(ro)}" fill="{ROAD}"/>'
    dl = math.asin(min(1, h / ro))
    for k in range(4):
        a0 = k * math.pi / 2 + dl; a1 = (k + 1) * math.pi / 2 - dl
        s += pen(f"M{f(HT+ro*math.cos(a0))} {f(HT+ro*math.sin(a0))} A{f(ro)} {f(ro)} 0 0 1 {f(HT+ro*math.cos(a1))} {f(HT+ro*math.sin(a1))}")
    e = math.sqrt(ro * ro - h * h)
    s += pen(f"M{HT-h} 0 V{f(HT-e)} M{HT+h} 0 V{f(HT-e)} M{HT-h} 150 V{f(HT+e)} M{HT+h} 150 V{f(HT+e)} M0 {HT-h} H{f(HT-e)} M0 {HT+h} H{f(HT-e)} M150 {HT-h} H{f(HT+e)} M150 {HT+h} H{f(HT+e)}")
    s += f'<circle cx="{HT}" cy="{HT}" r="{f(rp)}" fill="#e3dccd" stroke="{INK}" stroke-width=".8" stroke-dasharray="3 2"/><circle cx="{HT}" cy="{HT}" r="{f(ri)}" fill="{LAWN}" stroke="{INK}" stroke-width="{PEN}"/>'
    # Wartelinie gerade quer über den Arm, die Enden auf dem Aussenrand; Haifischzähne rechts der Einfahrt, Spitze zu den Ankommenden
    ew = math.sqrt(ro * ro - h * h)
    for d, (ux, uy) in {"S": (0, 1), "N": (0, -1), "E": (1, 0), "W": (-1, 0)}.items():
        px, py = -uy, ux
        Lp = lambda o: (HT + ux * ew - px * o, HT + uy * ew - py * o)
        s += dashl(f"M{f(Lp(-h)[0])} {f(Lp(-h)[1])} L{f(Lp(h)[0])} {f(Lp(h)[1])}", .9, INK, "3 2")
        for k in range(4):
            o = (k + .5) * h / 4; cx, cy = Lp(o)
            s += f'<path d="M{f(cx-px*2.2)} {f(cy-py*2.2)} L{f(cx+px*2.2)} {f(cy+py*2.2)} L{f(cx+ux*3.2)} {f(cy+uy*3.2)} Z" fill="#fff" stroke="{INK}" stroke-width=".5"/>'
    # Feste Felder: der Ring in 8 Achtel, Grenzen 22,5° neben jedem Arm (gleich für alle Strassenarten)
    for k in range(8):
        a = math.pi / 8 + k * math.pi / 4
        s += dashl(f"M{f(HT+rp*math.cos(a))} {f(HT+rp*math.sin(a))} L{f(HT+ro*math.cos(a))} {f(HT+ro*math.sin(a))}", .8, INK, "2.5 2.5")
    return s
def k_autostrasse():
    h = W("AS"); s = road_ew(lambda u: h, lambda u: h, True)
    return s + dashl(f"M4 {f(HT+h/3)} H146", 1.1, INK, "16 12") + pen(f"M4 {f(HT-h/3)} H146", 1.3)
def k_busbahnhof():
    s = area("M10 10 H150 V140 H10 Z", ROAD) + pen("M150 10 H10 V140 H150")
    for y in (29, 75, 121): s += f'<rect x="22" y="{y-17}" width="128" height="34" fill="none" stroke="#d4a017" stroke-width="1.6" stroke-dasharray="8 4"/>'
    return s + tx(42, 80, "BUS", 11) + hand(105, 148, "→ 2. Kachel", 9)
ALLE = [
    ("Gerade · Hauptstrasse", "Ränder H. Mittellinie, Felder F.", k_gerade),
    ("Kurve · Dorfstrasse", "Ränder D, Zirkel in die Ecke. Felder ◇.", k_kurve),
    ("Einmündung · Quartier", "Ränder Q. Die Mitte M in Viertel.", k_einm),
    ("Kreuzung · Haupt + Gasse", "H gerade durch, G quer. G wartet.", k_kreuz),
    ("Stopp · Dorf + Gasse", "D gerade durch, G mit Stopplinie.", k_stop),
    ("Sackgasse, Wendeplatz", "Q bis zur Mitte, Zirkelmass Seite 1.", k_sack),
    ("Strasse wird schmaler", "Links H, rechts Q, schräg Ü–Ü.", k_wechsel),
    ("Busspur · Hauptstrasse", "H, unten +3,2 cm, schräg B–B.", k_bus),
    ("Veloweg · Dorfstrasse", "D, unten +1,4 cm, schräg B–B.", lambda: k_bus(True)),
    ("Ausweichstelle · Gasse", "G, unten +3 cm, schräg A–A.", k_bay),
    ("Insel · Hauptstrasse", "H, beidseits +6 mm, schräg I–I.", k_insel),
    ("Engstelle · Dorfstrasse", "D, unten −2 cm, schräg I–I.", k_eng),
    ("Tunnel · Quartierstrasse", "Ränder Q, Berg darüber.", k_tunnel),
    ("Kiesweg", "Ränder K, ohne Mittellinie.", k_kies),
    ("Fluss gerade", "Ufer W.", k_fluss),
    ("Fluss mit Kurve", "Ufer W, Zirkel in die Ecke.", k_flusskurve),
    ("Brücke über den Fluss", "Ufer W, Brücke Br (4 cm).", k_bruecke),
    ("Gleis gerade", "Schienen S.", k_gleis),
    ("Gleis mit Kurve", "Schienen S, Zirkel in die Ecke.", k_gleiskurve),
    ("Bahnübergang", "Strasse Q quer über die Schienen S.", k_bue),
    ("Bahnhof", "Schienen S, Perron daneben.", k_bahnhof),
    ("Eisenbahnbrücke", "Ufer W, Schienen S gerade.", k_ebruecke),
    ("Parkplatz", "Einfahrt bei der Mitte M.", k_parkplatz),
    ("Kreisel", "Zirkel in M: 6,4 / 2,4 / 1,6 cm. Felder: vor der Wartelinie 1, Einfahrt 1, je Achtel 1, Ausfahrt 1 → rechts 4, gerade 6, links 8, wenden 10", k_kreisel),
    ("Autostrasse", "Ränder AS, zwei Spuren hin, eine zurück.", k_autostrasse),
    ("Busbahnhof (2 Kacheln)", "Drei Kanten, die über beide Kacheln gehen.", k_busbahnhof),
]

def katalog():
    s = f'<text x="105" y="14" font-size="8" text-anchor="middle" font-family="Patrick Hand" fill="{INK}">Alle Kachelarten</text>'
    s += tx(105, 20.5, "Kleiner als echt. Alle Kacheln lassen sich drehen. Die Buchstaben sind die Marken auf der Unterlage.", 3.0, wt=400, c="#555")
    rows = -(-len(ALLE) // 5); S = 34.0 if rows <= 5 else 30.0; gy = 19 if rows <= 5 else 16.5; gx = (210 - 5 * S) / 6
    for i, (name, tip, fn) in enumerate(ALLE):
        cx = gx + (i % 5) * (S + gx); cy = 25 + (i // 5) * (S + gy)
        s += f'<g transform="translate({f(cx)} {f(cy)})"><rect width="{f(S)}" height="{f(S)}" fill="#fff"/><svg width="{f(S)}" height="{f(S)}" viewBox="0 0 150 150" overflow="hidden">{fn()}</svg>'
        s += f'<rect width="{f(S)}" height="{f(S)}" fill="none" stroke="#6f6f6f" stroke-width=".25"/></g>'
        s += f'<text x="{f(cx)}" y="{f(cy+S+4)}" font-size="3.1" font-family="Patrick Hand" fill="{INK}">{name}</text>'
        words, line, lines = tip.split(), "", []
        for w in words:
            if len(line) + len(w) > 25: lines.append(line); line = w
            else: line = (line + " " + w).strip()
        lines.append(line)
        for j, l in enumerate(lines): s += tx(cx, cy + S + 7.6 + j * 3.0, l, 2.3, "start", "#444", 400)
    return s

def html():
    ff = lambda fam, path, wt=400: f'@font-face{{font-family:"{fam}";font-weight:{wt};src:url("file://{os.path.join(FONT, path)}") format("woff2")}}'
    css = ff("Patrick Hand", "patrick-hand/files/patrick-hand-latin-400-normal.woff2") + ff("Atkinson Hyperlegible", "atkinson-hyperlegible/files/atkinson-hyperlegible-latin-400-normal.woff2") + ff("Atkinson Hyperlegible", "atkinson-hyperlegible/files/atkinson-hyperlegible-latin-700-normal.woff2", 700)
    css += "@page{size:A4;margin:0}html,body{margin:0}svg{display:block;page-break-after:always}"
    pg = lambda inner: f'<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297">{inner}</svg>'
    return f'<!doctype html><html><head><meta charset="utf-8"><style>{css}</style></head><body>{pg(unterlage())}{pg(katalog())}</body></html>'

if __name__ == "__main__":
    src = os.path.join(OUT, "leerkachel.html"); open(src, "w", encoding="utf-8").write(html())
    pdf = os.path.join(OUT, "Kachel-Unterlage zum Anzeichnen.pdf")
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(); pg.goto("file://" + src); pg.wait_for_timeout(600)
        pg.evaluate("document.fonts.ready"); pg.pdf(path=pdf, prefer_css_page_size=True, print_background=True); b.close()
    import shutil; dst = os.path.join(ROOT, "Druckvorlagen", "7 Kachel-Unterlage zum Anzeichnen.pdf"); shutil.copyfile(pdf, dst)
    print(pdf, "→", dst)
