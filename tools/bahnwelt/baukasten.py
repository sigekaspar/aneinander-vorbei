#!/usr/bin/env python3
"""Bahnwelt · Baukasten – eigene Netze bauen."""
import math
from lib import *

F2 = 16  # Feld auf dem Plan (wie Talbahn)


def strip(x, y, n, w=12, kind=None):
    L = F2 * n
    o = [f'<rect x="{x}" y="{y}" width="{L}" height="{w}" fill="#fff" stroke="#999" stroke-width="0.3" stroke-dasharray="1.4 1"/>']
    pts = [(x, y + w / 2), (x + L, y + w / 2)]
    o.append(band(pts, n))
    if kind:
        o.append(zone(pts, n, 0, n - 1, kind))
    return "\n".join(o)


def kurve(cx, cy, R=40.7, a0=0, a1=45, n=2):
    """Kurvenstück (Ringsektor) mit Feldern."""
    pts = [(cx + R * math.cos(math.radians(a)), cy - R * math.sin(math.radians(a)))
           for a in [a0 + (a1 - a0) * i / 24 for i in range(25)]]
    o = []
    ro, ri = R + 6, R - 6
    def P(r, a): return (cx + r * math.cos(math.radians(a)), cy - r * math.sin(math.radians(a)))
    p1, p2, p3, p4 = P(ro, a0), P(ro, a1), P(ri, a1), P(ri, a0)
    o.append(f'<path d="M{p1[0]:.2f},{p1[1]:.2f} A{ro},{ro} 0 0 0 {p2[0]:.2f},{p2[1]:.2f} L{p3[0]:.2f},{p3[1]:.2f} '
             f'A{ri},{ri} 0 0 1 {p4[0]:.2f},{p4[1]:.2f} Z" fill="#fff" stroke="#999" stroke-width="0.3" stroke-dasharray="1.4 1"/>')
    o.append(band(pts, n))
    o.append(zone(pts, n, 0, n - 1, "kurve"))
    return "\n".join(o)


def cutcircle(cx, cy, r):
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="#999" stroke-width="0.3" stroke-dasharray="1.4 1"/>'


# ---------- Seite 1: Bauregeln ----------
def bauregeln():
    W, H = 210, 297
    b = [T(15, 20, "Bahnwelt · Baukasten", 12, HAND),
         T(15, 27, "Baue dein eigenes Netz – mit vielen Strecken, Weichen und Signalen.", 4.2, SANS, fill="#555")]
    b.append(f'<rect x="15" y="33" width="180" height="19" rx="3" fill="#fdecec" stroke="{COL["rot"]}" stroke-width="0.8"/>')
    b.append(T(20, 41, "Die goldene Regel bleibt", 6, HAND, fill=COL["rot"]))
    b.append(T(20, 47.5, "Ein Signal wird nur grün, wenn bis zum nächsten Signal alles frei ist.", 4.1))
    y = 62
    b.append(T(15, y, "Bauen in 5 Schritten", 6.5, HAND)); y += 7
    steps = ["1  Orte setzen: Bahnhof (2–3 Gleise) oder Halt (1 Gleis mit Bahnsteig).",
             "2  Strecken legen oder zeichnen und die Felder zählen (1 Feld = 1 Kachel = 50 km/h).",
             "3  Knoten setzen: überall, wo sich Gleise trennen oder treffen. Ein Knoten zählt als 1 Feld.",
             "4  Signale setzen: vor jedem Knoten, aus jeder Richtung. Lange Strecken mit Blocksignal teilen.",
             "5  Tempo festlegen: Kurven orange (2), Tunnel dunkel (4), sonst 3. Dann Züge und Fahrplan wählen."]
    b.append(lines(15, y, steps, 4.1, 6)); y += 6 * len(steps) + 6
    b.append(T(15, y, "Bausteine", 6.5, HAND)); y += 5
    rows = [("Baustein", "Was er bringt", "Tempo"),
            ("Streckenstück 1–4 Felder", "Strecken verlängern", "3"),
            ("Kurve (orange)", "Richtung ändern", "2"),
            ("Tunnel (dunkel)", "durch den Berg – volle Fahrt", "4"),
            ("Blocksignal", "2 Züge in gleicher Richtung hintereinander", "–"),
            ("Weiche (Knoten)", "Abzweig, Bahnhof, Anschlussgleis", "2 / ab 1"),
            ("Kreuzung ohne Weiche", "zwei Strecken kreuzen sich", "2"),
            ("Ausweichstelle", "Kreuzen mitten auf der Strecke", "2 / ab 1"),
            ("Doppelspur + Gleiswechsel", "ein Gleis pro Richtung, überholen", "3 / ab 1"),
            ("Stumpfgleis", "Anschluss (z. B. Kieswerk), Zug kehrt um", "2")]
    for i, r in enumerate(rows):
        yy = y + 6 + i * 6.3
        if i % 2 == 1:
            b.append(f'<rect x="15" y="{yy-4.4}" width="180" height="6.3" fill="#f6f6f6"/>')
        wt = "bold" if i == 0 else "normal"
        b.append(T(18, yy, r[0], 3.9, SANS, wt)); b.append(T(75, yy, r[1], 3.9, SANS, wt)); b.append(T(192, yy, r[2], 3.9, SANS, wt, "end"))
    y += 6 + len(rows) * 6.3 + 6
    b.append(T(15, y, "Bau-Regeln, damit es spielbar bleibt", 6.5, HAND)); y += 7
    rules = ["Ein Kreuzungsgleis ist so lang wie der längste Zug, der dort kreuzen soll.",
             "Vor jedem Knoten und jeder Kreuzung steht aus jeder Richtung ein Signal.",
             "Feld direkt neben einem Knoten: höchstens 2. Halt am Bahnsteig: 2 Runden.",
             "Doppelspur: Man fährt links, wie in der Schweiz. Signale stehen links vom Gleis.",
             "Gleiswechsel: nur wenn auf beiden Gleisen alles frei ist.",
             "Bahnhofsgleise brauchen an jedem Ende, das zu einem Knoten führt, ein Signal.",
             "Grosses Netz: in farbige Bereiche teilen, je ein Stellwerk. Über die Grenze nur per Funk."]
    b.append(lines(15, y, rules, 4.0, 5.6)); y += 5.6 * len(rules) + 6
    b.append(T(15, y, "Schreibweise (für später: Netz ins Spiel einlesen)", 6.5, HAND)); y += 4
    code = ["ort Seedorf         gleise S1:3 S2:3 S3:2",
            "strecke SM1  S - W1   4",
            "weiche W1    SM1 > DN1 | DS1",
            "block DS1 / DS2",
            "kurve MB 1-2",
            "tunnel SM 2-5",
            "kreuzung X   ZK / K   YH1 / YH2",
            "ausweiche Wald  WA1:3 WA2:2"]
    b.append(f'<rect x="15" y="{y}" width="180" height="{6+5*len(code)}" rx="2" fill="#f4f4f4"/>')
    b.append(lines(19, y + 6, code, 3.8, 5, font="DejaVu Sans Mono"))
    return page(W, H, "\n".join(b))


# ---------- Seite 2: Bausteine ----------
def bausteine():
    W, H = 210, 297
    b = [T(15, 18, "Bausteine zum Ausschneiden", 12, HAND),
         T(15, 25, "Auf Karton kleben. Gestrichelte Linie = Schnitt. 1 Feld = 16 mm. Dunkel = Tunnel (Tempo 4).", 4.0, SANS, fill="#555")]
    b.append(T(15, 35, "Streckenstücke", 5.5, HAND))
    y = 39
    b += [strip(15, y, 4), strip(83, y, 4), strip(151, y, 3)]
    y += 15; b += [strip(15, y, 3), strip(65, y, 3), strip(115, y, 3), strip(165, y, 2)]
    y += 15; b += [strip(15, y, 2), strip(49, y, 2), strip(83, y, 2, kind="tunnel"), strip(117, y, 3, kind="tunnel")]
    y += 15
    for i in range(10):
        b.append(strip(15 + i * 18, y, 1))
    b.append(T(15, 108, "Kurven (2 Felder, 45°, Tempo 2) – 4 Stück ergeben einen Viertelkreis", 5.5, HAND))
    for i, (cx, cy) in enumerate([(10, 160), (60, 160), (110, 160), (160, 160)]):
        b.append(kurve(cx, cy))
    b.append(T(15, 172, "Knoten-Scheiben (Weiche) – Namen draufschreiben", 5.5, HAND))
    for i in range(8):
        cx = 26 + i * 22
        b.append(cutcircle(cx, 184, 9.6))
        b.append(f'<circle cx="{cx}" cy="184" r="9" fill="#fff" stroke="#333" stroke-width="1.1"/>')
        b.append(f'<line x1="{cx-5}" y1="186" x2="{cx+5}" y2="186" stroke="#bbb" stroke-width="0.3"/>')
    b += [T(15, 206, "Kreuzung (X)", 5.5, HAND), T(75, 206, "Gleiswechsel", 5.5, HAND), T(175, 206, "Prellböcke", 5.5, HAND)]
    # Kreuzungen
    for k, cx in enumerate((27, 55)):
        b.append(f'<rect x="{cx-12}" y="210" width="24" height="24" fill="#fff" stroke="#999" stroke-width="0.3" stroke-dasharray="1.4 1"/>')
        if k == 0:
            b.append(band([(cx - 12, 222), (cx + 12, 222)], 0)); b.append(band([(cx, 210), (cx, 234)], 0))
        else:
            b.append(band([(cx - 11, 211), (cx + 11, 233)], 0)); b.append(band([(cx - 11, 233), (cx + 11, 211)], 0))
        b.append(f'<circle cx="{cx}" cy="222" r="4" fill="#fff" stroke="#333" stroke-width="0.6"/>' + T(cx, 223.5, "X", 4, SANS, "bold", "middle"))
    # Gleiswechsel
    for gx in (75, 125):
        b.append(f'<rect x="{gx}" y="210" width="46" height="34" fill="#fff" stroke="#999" stroke-width="0.3" stroke-dasharray="1.4 1"/>')
        b.append(band([(gx, 217), (gx + 46, 217)], 0)); b.append(band([(gx, 237), (gx + 46, 237)], 0))
        b.append(connector((gx + 13, 217), (gx + 33, 237)))
        b.append(f'<circle cx="{gx+13}" cy="217" r="5.5" fill="#fff" stroke="#333" stroke-width="0.9"/>')
        b.append(f'<circle cx="{gx+33}" cy="237" r="5.5" fill="#fff" stroke="#333" stroke-width="0.9"/>')
    for i in range(6):
        x = 178 + (i % 3) * 9; yy = 212 + (i // 3) * 16
        b.append(f'<rect x="{x-3}" y="{yy}" width="6" height="12" fill="#fff" stroke="#999" stroke-width="0.3" stroke-dasharray="1.4 1"/>')
        b.append(f'<line x1="{x}" y1="{yy+1.5}" x2="{x}" y2="{yy+10.5}" stroke="#333" stroke-width="2.2" stroke-linecap="round"/>')
    b.append(T(15, 255, "Bahnsteige", 5.5, HAND))
    for i, n in enumerate((3, 2, 2, 2, 1)):
        x = 15 + sum(F2 * m + 4 for m in (3, 2, 2, 2, 1)[:i])
        b.append(perron(x, x + F2 * n, 264, 6))
    b.append(T(15, 280, "Feld-Lineal zum Zeichnen", 5.5, HAND))
    b.append(f'<rect x="15" y="283" width="{F2*11}" height="8" fill="#fff" stroke="#999" stroke-width="0.3" stroke-dasharray="1.4 1"/>')
    for i in range(12):
        b.append(f'<line x1="{15+i*F2}" y1="283" x2="{15+i*F2}" y2="{287 if i%5 else 289}" stroke="#333" stroke-width="0.4"/>')
        if i < 11:
            b.append(T(15 + i * F2 + F2 / 2, 289.6, str(i + 1), 3, SANS, anchor="middle", fill="#666"))
    return page(W, H, "\n".join(b))


# ---------- Seite 3: Signale, Steine, Tafeln ----------
def chips():
    W, H = 210, 297
    b = [T(15, 18, "Signale, Steine, Tempo-Tafeln", 12, HAND),
         T(15, 25, "Pfeil = Fahrtrichtung. Signale neben das Gleis legen, links in Fahrtrichtung.", 4.0, SANS, fill="#555")]
    b.append(T(15, 35, "Signale (30)", 5.5, HAND))
    for i in range(30):
        r_, c_ = divmod(i, 10)
        cx, cy = 22 + c_ * 18, 46 + r_ * 16
        b.append(f'<rect x="{cx-7}" y="{cy-7}" width="18" height="14" rx="7" fill="none" stroke="#999" stroke-width="0.3" stroke-dasharray="1.4 1"/>')
        b.append(f'<circle cx="{cx}" cy="{cy}" r="5" fill="#fff" stroke="{COL["rot"]}" stroke-width="1.6"/><circle cx="{cx}" cy="{cy}" r="2.9" fill="#fbe3e3"/>')
        b.append(f'<path d="M{cx+9},{cy} l-2.6,-1.8 v3.6Z" fill="#555"/>')
    b.append(T(15, 102, "Grüne Signalsteine (24) – auf ein Signal gelegt = Fahrt frei", 5.5, HAND))
    for i in range(24):
        r_, c_ = divmod(i, 12)
        b.append(gruener_stein(22 + c_ * 15, 113 + r_ * 15, 6))
    b.append(T(15, 145, "Tempo-Tafeln – für eigene Zeichnungen neben das Gleis legen", 5.5, HAND))
    for i, v in enumerate(["1"] * 6 + ["2"] * 8 + ["3"] * 6 + ["4"] * 4):
        r_, c_ = divmod(i, 12)
        b.append(tafel(22 + c_ * 15, 155 + r_ * 12, v, 1.5))
    b.append(T(15, 186, "Weichensteine (20)", 5.5, HAND))
    for i in range(20):
        cx = 21 + i * 9
        b.append(f'<circle cx="{cx}" cy="195" r="3.6" fill="#f2cf3a" stroke="#9a7d12" stroke-width="0.5"/>' + T(cx, 196.2, "W", 3.2, SANS, "bold", "middle", "#5a4a08"))
    b.append(T(15, 212, "Leere Zugkarten", 5.5, HAND))
    for k, x in enumerate((15, 108)):
        b.append(f'<rect x="{x}" y="217" width="87" height="58" rx="3" fill="#fff" stroke="#999" stroke-width="0.4" stroke-dasharray="1.5 1"/>')
        b.append(f'<rect x="{x}" y="217" width="87" height="10" rx="3" fill="#bdbdbd"/>')
        b.append(T(x + 4, 224, "Zug ______   Typ ________", 4.2, SANS, "bold", fill="#fff"))
        b.append(T(x + 4, 233, "Länge ___ Felder · Höchsttempo ___", 3.4))
        b.append(T(x + 4, 238, "Hält in: ______________________", 3.4))
        b.append(T(x + 4, 243, "Halt am Bahnsteig: 2 Runden (2 Minuten)", 3.4))
        b.append(T(x + 4, 251.5, "Tempo:", 3.6, SANS, "bold"))
        for i in range(5):
            b.append(f'<circle cx="{x+22+i*10}" cy="250.3" r="3.8" fill="#fff" stroke="#999" stroke-width="0.8"/>' + T(x + 22 + i * 10, 251.6, str(i), 3.6, SANS, "bold", "middle"))
        b.append(T(x + 4, 260, "IC 4 · Regio 3 · Güterzug 2", 3.4, SANS, fill="#555"))
        b.append(T(x + 4, 266, "Strecke 3 · Kurve 2 · Tunnel 4 · Knoten 2 · ab 1", 3.2, SANS, fill="#555"))
    return page(W, H, "\n".join(b))


# ---------- Seite 4: Stellwerk-Karte ----------
def leere_tafel():
    return stellwerkkarte("Stellwerk ____________")


# ---------- Seite 5: Planpapier A3 ----------
def planpapier():
    W, H = 420, 297
    b = [T(15, 20, "Mein Bahnnetz: ______________________", 11, HAND),
         T(15, 28, "Punkte im Abstand von 1 Feld (16 mm). Orte als Kreise, Strecken von Punkt zu Punkt, Felder zählen.", 4.2, SANS, fill="#888")]
    for i in range(0, 25):
        for j in range(0, 16):
            x, y = 18 + i * F2, 40 + j * F2
            if x < 405 and y < 285:
                b.append(f'<circle cx="{x}" cy="{y}" r="0.6" fill="#bbb"/>')
    b.append(f'<rect x="315" y="248" width="95" height="40" rx="3" fill="#fff" stroke="#ddd" stroke-width="0.5"/>')
    b.append(lines(319, 255, ["Orte: ______________________", "Züge: ______________________",
                               "Stellwerke: _________________", "Gebaut von: _________________"], 3.8, 8))
    return page(W, H, "\n".join(b))


if __name__ == "__main__":
    render([("bk-1-regeln", bauregeln()), ("bk-2-bausteine", bausteine()), ("bk-3-chips", chips()),
            ("bk-4-tafel", leere_tafel()), ("bk-5-planpapier", planpapier())],
           f"{OUT}/out/Bahnwelt - Baukasten.pdf")
    print("ok")
