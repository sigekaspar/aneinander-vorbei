#!/usr/bin/env python3
"""Bahnwelt · Talbahn 2 – grösseres Netz: Doppelspur, Gleiswechsel, Blocksignale,
Ausweichstelle, Abzweig Hof, Kreuzung X, drei Stellwerke."""
from lib import *

WEST, MITTE, OST = "#4f7fd0", "#3fa36a", "#7b62c9"
P = {  # Abschnitt: (Farbe/Bereich, Beschreibung, Felder)
    "S1": (WEST, "Seedorf Gleis 1", 3), "S2": (WEST, "Seedorf Gleis 2", 3), "S3": (WEST, "Seedorf Gleis 3", 2),
    "DN1": (WEST, "Doppelspur Nord 1", 4), "DN2": (WEST, "Doppelspur Nord 2", 2),
    "DS1": (WEST, "Doppelspur Süd 1", 2), "DS2": (WEST, "Doppelspur Süd 2", 3), "DS3": (WEST, "Doppelspur Süd 3", 1),
    "M1": (WEST, "Mühle Gleis 1", 2), "M2": (WEST, "Mühle Gleis 2", 2), "MB1": (WEST, "Mühle–Kreuzung", 2),
    "X": (MITTE, "Kreuzung", 1), "MB2": (MITTE, "Kreuzung–Bergli", 2),
    "B1": (MITTE, "Bergli Gleis 1", 3), "B2": (MITTE, "Bergli Gleis 2", 2),
    "YH1": (MITTE, "Hofbahn 1", 4), "YH2": (MITTE, "Hofbahn 2", 2), "HX": (MITTE, "Kreuzung–Hof", 2),
    "H1": (MITTE, "Hof Gleis 1", 3), "K": (MITTE, "Hof Kieswerk", 3),
    "BA": (OST, "Bergli–Wald", 1), "WA1": (OST, "Wald Gleis 1", 3), "WA2": (OST, "Wald Gleis 2", 2),
    "AT": (OST, "Wald–Talstadt", 2),
    "T1": (OST, "Talstadt Gleis 1", 3), "T2": (OST, "Talstadt Gleis 2", 3), "T3": (OST, "Talstadt Gleis 3", 2),
}
PLAETTCHEN.clear(); PLAETTCHEN.update(P)

TR = {
    "S2": ([(76, 224), (28, 224)], 3), "S1": ([(76, 250), (28, 250)], 3), "S3": ([(76, 276), (44, 276)], 2),
    "DN1": ([(119, 250), (183, 250)], 4), "DN2": ([(201, 250), (241, 250)], 2), "M1": ([(241, 250), (273, 250)], 2),
    "DS1": ([(126, 276), (158, 276)], 2), "DS2": ([(158, 276), (204, 276)], 3), "DS3": ([(221, 276), (241, 276)], 1),
    "M2": ([(241, 276), (273, 276)], 2),
    "MB1": ([(299, 263), (312, 263), (312, 241)], 2), "MB2": ([(312, 223), (312, 199)], 2),
    "B1": ([(321, 190), (369, 190)], 3), "B2": ([(329, 164), (361, 164)], 2),
    "BA": ([(396, 181), (396, 166)], 1),
    "WA1": ([(396, 148), (396, 100)], 3), "WA2": ([(378, 140), (378, 108)], 2),
    "AT": ([(396, 82), (396, 58)], 2),
    "T2": ([(382, 23), (334, 23)], 3), "T1": ([(382, 49), (334, 49)], 3), "T3": ([(382, 75), (350, 75)], 2),
    "YH1": ([(396, 199), (396, 224), (388, 232), (360, 232)], 4), "YH2": ([(360, 232), (321, 232)], 2),
    "HX": ([(303, 232), (284, 232), (269, 217)], 2),
    "H1": ([(253, 210), (205, 210)], 3), "K": ([(253, 184), (205, 184)], 3),
}
KN = {"S": (90, 250), "W1": (110, 250), "W2": (192, 250), "W3": (212, 276), "W4": (290, 263),
      "Bw": (312, 190), "Bo": (378, 190), "Y": (396, 190), "W5": (396, 157), "W6": (396, 91),
      "T": (396, 49), "Hk": (262, 210)}
CONN = [("S", (76, 224)), ("S", (76, 250)), ("S", (76, 276)), ("S", "W1"), ("W1", (126, 276)), ("W1", (119, 250)),
        ("W2", "W3"), ("W2", (183, 250)), ("W2", (201, 250)), ("W3", (204, 276)), ("W3", (221, 276)),
        ("W4", (273, 250)), ("W4", (273, 276)), ("W4", (299, 263)),
        ("Bw", (312, 199)), ("Bw", (321, 190)), ("Bw", (329, 164)), ("Bo", (361, 164)), ("Bo", (369, 190)), ("Bo", "Y"),
        ("Y", (396, 181)), ("Y", (396, 199)), ("W5", (396, 166)), ("W5", (396, 148)), ("W5", (378, 140)),
        ("W6", (396, 100)), ("W6", (378, 108)), ("W6", (396, 82)),
        ("T", (396, 58)), ("T", (382, 23)), ("T", (382, 49)), ("T", (382, 75)),
        ("Hk", (269, 217)), ("Hk", (253, 210)), ("Hk", (253, 184))]
WEICHEN = {"S": [("1", 180), ("2", 118), ("3", 242)], "W1": [("N", 0), ("S", 300)],
           "W2": [("G", 0), ("W", 300)], "W3": [("G", 180), ("W", 120)], "W4": [("1", 143), ("2", 217)],
           "Bw": [("1", 0), ("2", 60)], "Bo": [("1", 180), ("2", 120)], "Y": [("T", 90), ("H", 270)],
           "W5": [("1", 90), ("2", 135)], "W6": [("1", 270), ("2", 225)],
           "T": [("1", 180), ("2", 118), ("3", 242)], "Hk": [("H", 180), ("K", 120)]}
SIG = [("S2", 0), ("S1", 0), ("S3", 0), ("DN1", 1), ("DN2", 1), ("M1", 1),
       ("DS1", 0), ("DS2", 0), ("DS3", 0), ("M2", 0), ("DS3", 1), ("M2", 1), ("MB1", 0), ("MB1", 1),
       ("MB2", 0), ("MB2", 1), ("B1", 0), ("B2", 0), ("B1", 1), ("B2", 1),
       ("BA", 0), ("BA", 1), ("WA1", 0), ("WA1", 1, 1), ("WA2", 0, 1), ("WA2", 1),
       ("AT", 0), ("AT", 1, 1), ("T2", 0), ("T1", 0), ("T3", 0),
       ("YH1", 0), ("YH1", 1), ("YH2", 0), ("YH2", 1), ("HX", 0), ("HX", 1), ("H1", 0), ("K", 0)]


def spielplan2():
    W, H = 420, 297
    b = []
    b.append(f'<path d="M178,22 C204,80 140,140 165,200 S138,262 150,297" fill="none" stroke="{COL["fluss"]}" stroke-width="16" stroke-linecap="round"/>')
    b.append(T(184, 60, "Talbach", 6, HAND, fill="#6fa3c8", extra='transform="rotate(70 184 60)"'))
    b += [wald(230, 120, 9, 1.2, 3), wald(300, 120, 6, 1.0, 5), wald(352, 125, 4, 0.7, 8),
          wald(110, 200, 6, 0.9, 13), wald(340, 285, 7, 1.0, 21), wald(408, 255, 4, 0.7, 4)]
    b.append(haeuser([(96, 272, 10, 7), (110, 280, 8, 6), (262, 30, 10, 8), (276, 33, 8, 6), (176, 232, 9, 7)]))
    b.append(f'<rect x="207" y="158" width="44" height="14" rx="1.5" fill="#efe6da" stroke="#b9a68c" stroke-width="0.4"/>')
    b.append(f'<path d="M213,172 l6,-10 l6,10 Z M226,172 l5,-8 l5,8 Z" fill="#d9c9b0"/>')
    b.append(T(229, 155, "Kieswerk", 5, HAND, anchor="middle"))
    # Brücke Doppelspur
    b.append(f'<rect x="138" y="240" width="24" height="46" fill="#e7dac2"/>')
    # Bahnsteige
    b += [perron(28, 60, 233.5), perron(28, 60, 259.5), perron(44, 76, 285.5),
          perron(245, 258, 263, 5),
          perron(337, 361, 199.5), perron(329, 345, 154.5),
          perron(334, 366, 32.5), perron(334, 366, 58.5), perron(350, 366, 84.5),
          perron(205, 237, 219.5)]
    pt = lambda k: KN[k] if isinstance(k, str) else k
    for a, c in CONN:
        b.append(connector(pt(a), pt(c)))
    # Kreuzung X: Bänder durch
    b.append(band([(303, 232), (321, 232)], 0)); b.append(band([(312, 223), (312, 241)], 0))
    b.append(huegel(400, 124, 15, 36))
    for code, (pts, n) in TR.items():
        b.append(band(pts, n))
    b.append(zone(TR["WA1"][0], 3, 0, 2, "tunnel"))
    b.append(zone(TR["MB1"][0], 2, 0, 1, "kurve"))
    b.append(zone(TR["HX"][0], 2, 0, 1, "kurve"))
    b.append(zone(TR["YH1"][0], 4, 1, 2, "kurve"))
    b += [prellbock((28, 224), (-1, 0)), prellbock((28, 250), (-1, 0)), prellbock((44, 276), (-1, 0)),
          prellbock((334, 23), (-1, 0)), prellbock((334, 49), (-1, 0)), prellbock((350, 75), (-1, 0)),
          prellbock((205, 210), (-1, 0)), prellbock((205, 184), (-1, 0))]
    for k, c in KN.items():
        b.append(knoten2(c, WEICHEN[k]))
    b.append(f'<circle cx="312" cy="232" r="7.5" fill="#fff" stroke="{MITTE}" stroke-width="1.6"/>' + T(312, 234.2, "X", 6, SANS, "bold", "middle", MITTE))
    for s_ in SIG:
        code, end = s_[0], s_[1]
        side = s_[2] if len(s_) > 2 else -1
        pts, _ = TR[code]
        L = plen(pts)
        s = 6 if end == 0 else L - 6
        p, d = at(pts, s)
        if end == 0:
            d = (-d[0], -d[1])
        b.append(sig2(p, d, side))
    # Blocksignal-Markierung
    for x, y in ((158, 276), (360, 232)):
        b.append(f'<line x1="{x}" y1="{y-6.5}" x2="{x}" y2="{y+6.5}" stroke="{COL["rot"]}" stroke-width="1"/>')
    # Namen
    b += [T(30, 207, "Seedorf", 8, HAND), T(286, 293, "Mühle", 7, HAND, anchor="middle"),
          T(345, 146, "Bergli", 8, HAND, anchor="middle"), T(300, 13, "Talstadt", 8, HAND, anchor="end"),
          T(416, 125, "Wald", 6.5, HAND, anchor="end"), T(188, 200, "Hof", 7, HAND, anchor="middle"),
          T(150, 270, "Brücke", 4, HAND, anchor="middle", fill="#9a8460")]
    for (x, y, g) in ((22, 224, "2"), (22, 250, "1"), (38, 276, "3"), (328, 23, "2"), (328, 49, "1"), (344, 75, "3"),
                      (200, 210, "1"), (200, 184, "K"), (325, 160, "2"), (371, 124, "2")):
        b.append(T(x, y + 1.8, g, 5, SANS, "bold", "end", "#555"))
    b.append(T(416, 132, "Tunnel", 4.2, HAND, anchor="end", fill="#9a8460"))
    # Stellwerk-Grenzen
    for (x1, y1, x2, y2, c1, c2, lab, lx_, ly_) in ((300, 247, 324, 247, WEST, MITTE, "West | Mitte", 326, 249.5),
                                                    (386, 179.5, 406, 179.5, MITTE, OST, "Mitte | Ost", 408, 182)):
        b.append(f'<line x1="{x1}" y1="{y1-0.9}" x2="{x2}" y2="{y2-0.9}" stroke="{c1}" stroke-width="1.6" stroke-dasharray="2.5 1.5"/>')
        b.append(f'<line x1="{x1}" y1="{y1+0.9}" x2="{x2}" y2="{y2+0.9}" stroke="{c2}" stroke-width="1.6" stroke-dasharray="2.5 1.5"/>')
    # Titel + Legende
    b.append(T(13, 20, "Bahnwelt · Talbahn 2", 13, HAND))
    b.append(T(13, 28, "Grösseres Netz mit drei Stellwerken · Version 2 · A3, 100 % drucken", 4.2, SANS, fill="#555"))
    lx, ly = 16, 40
    b.append(f'<rect x="{lx-4}" y="{ly-6}" width="148" height="152" rx="3" fill="#fafafa" stroke="#ddd" stroke-width="0.4"/>')
    b.append(T(lx, ly, "Neu in Talbahn 2", 5.5, HAND))
    rows = ["Doppelspur: links fahren, wie in der Schweiz.", "Oberes Gleis nach Osten, unteres nach Westen.",
            "Gleiswechsel G/W: in Mühle überholen.",
            "Rote Linie quer = Blocksignal.",
            "Wald: Ausweichstelle, Gleis 1 im Tunnel.",
            "X: Kreuzung ohne Weiche, Signale von 4 Seiten.",
            "Hof: Gleis 1 und Kieswerk K (3 Runden laden)."]
    b.append(lines(lx, ly + 7, rows, 3.7, 5))
    yy = ly + 46
    b.append(T(lx, yy, "Drei Stellwerke", 5.5, HAND))
    for i, (c, n, t) in enumerate(((WEST, "West", "Seedorf, Doppelspur, Mühle"),
                                  (MITTE, "Mitte", "Kreuzung X, Bergli, Hofbahn, Hof"),
                                  (OST, "Ost", "Wald, Talstadt"))):
        y2 = yy + 8 + i * 7
        b.append(f'<rect x="{lx}" y="{y2-4.5}" width="16" height="6.5" rx="3" fill="{c}"/>' + T(lx + 8, y2, n, 3.6, SANS, "bold", "middle", "#fff"))
        b.append(T(lx + 20, y2, t, 3.7))
    b.append(T(lx, yy + 34, "Bunte Doppellinie = Grenze. Signal dort stellt, wohin der Zug fährt.", 3.4, SANS, fill="#555"))
    yy += 42
    b.append(f'<circle cx="{lx+6}" cy="{yy}" r="5" fill="#fff" stroke="{COL["rot"]}" stroke-width="1.6"/><circle cx="{lx+6}" cy="{yy}" r="2.9" fill="#fbe3e3"/>')
    b.append(gruener_stein(lx + 19, yy, 5))
    b.append(lines(lx + 28, yy - 1, ["Signal leer = Halt.", "Grüner Stein = Fahrt frei."], 3.7, 4.6))
    yy += 12
    b.append(T(lx, yy, "Streckentempo (Felder pro Runde)", 5, HAND))
    tl, th = tempo_legende(lx, yy + 7, 3.5, 6.8)
    b.append(tl)
    b.append(T(lx, yy + 7 + th + 1, "Zug: IC 4 · Regio 3 · Güterzug 2. Halt: 2 Runden.", 3.7, SANS, "bold"))
    return page(W, H, "\n".join(b))


def tafel2():
    extra = (f'<rect x="12" y="146" width="273" height="8" rx="2" fill="#fff"/>'
             + T(12, 151.5, "Drei Stellwerke: West (Seedorf–Mühle), Mitte (X, Bergli, Hof), Ost (Wald, Talstadt). Über die Grenze nur per Funk.", 3.6, SANS, "bold"))
    return stellwerkkarte("Talbahn 2 · Stellwerke", extra)


def regeln2():
    W, H = 210, 297
    b = [T(15, 20, "Talbahn 2 · Regeln und Szenarien", 12, HAND),
         T(15, 27, "Es gelten alle Regeln der Talbahn (Version 2). Dazu kommt:", 4.2, SANS, fill="#555")]
    rules = [("Doppelspur",), "Man fährt links, wie in der Schweiz: oberes Gleis nach Osten, unteres Gleis nach Westen.",
             ("Gleiswechsel G/W",), "Nur Richtung Osten, um in Mühle auf Gleis 2 zu überholen. Beide Gleise müssen frei sein.",
             ("Blocksignale",), "Rote Linie quer (unteres Doppelspurgleis, Hofbahn): Zwei Züge in gleicher Richtung hintereinander.",
             ("Ausweichstelle Wald",), "Zwischen Bergli und Talstadt kreuzen. Gleis 1 hat 3 Felder, Gleis 2 nur 2.",
             ("Kreuzung X",), "Zählt als 1 Feld. Vor X stehen Signale von 4 Seiten – grün immer nur für einen Zug.",
             ("Drei Stellwerke",), "Jedes stellt die Weichen und Signale in seinem Bereich. Grenzsignale stellt das Stellwerk,",
             "in dessen Bereich der Zug hineinfährt. Über die Grenze nur per Funk.",
             ("Tempo und Halt",), "Wie Talbahn: IC 4, Regio 3, Güterzug 2; Strecke 3, Kurve 2, Tunnel 4, Knoten 2, abzweigen 1. Halt 2 Runden."]
    b.append(lines(15, 37, rules, 4.0, 5.4)); y = 37 + 5.4 * len(rules) + 6
    sz = [("1  Links fahren", "3 Züge · 1 Stellwerk", [
              ("IC 1", "Seedorf Gleis 1", "8:00", "Talstadt", "8:23", "Seedorf, Talstadt"),
              ("R 2", "Talstadt Gleis 3", "8:00", "Seedorf", "8:31", "überall"),
              ("R 4", "Hof Gleis 1", "8:02", "Seedorf", "8:30", "Mühle")],
           ["Die Hofbahn führt über Bergli und kreuzt bei X zweimal. Wo kreuzen IC 1 und R 2?"]),
          ("2  Überholen in Mühle", "3 Züge · 1–2 Stellwerke", [
              ("R 4", "Seedorf Gleis 3", "8:00", "Hof", "8:27", "Mühle"),
              ("IC 1", "Seedorf Gleis 1", "8:02", "Talstadt", "8:25", "Seedorf, Talstadt"),
              ("R 2", "Talstadt Gleis 3", "8:00", "Seedorf", "8:31", "überall")],
           ["R 4 hält in Mühle Gleis 1. IC 1 überholt über den Gleiswechsel auf Gleis 2."]),
          ("3  Drei Stellwerke", "4 Züge · 3 Stellwerke", [
              ("IC 1", "Seedorf Gleis 1", "8:00", "Talstadt", "8:23", "Seedorf, Talstadt"),
              ("R 2", "Talstadt Gleis 3", "8:00", "Seedorf", "8:31", "überall"),
              ("G 3", "Seedorf Gleis 2", "8:02", "Hof Kieswerk (laden)", "8:34", "Kieswerk (3 Runden)"),
              ("R 4", "Hof Gleis 1", "8:06", "Seedorf", "8:34", "Mühle")],
           ["Nur Funk zwischen den Stellwerken. Wer schafft es ohne Zwangsbremsung?"])]
    for title, sub, rows, notes in sz:
        h = 16 + 6.5 * (len(rows) + 1) + 4 + 5.2 * len(notes)
        b.append(f'<rect x="15" y="{y}" width="180" height="{h}" rx="3" fill="#fafafa" stroke="#ddd" stroke-width="0.5"/>')
        b.append(T(20, y + 8.5, title, 6.5, HAND)); b.append(T(190, y + 8.5, sub, 3.8, SANS, anchor="end", fill="#666"))
        cols = [20, 34, 66, 80, 136, 153]
        ty = y + 16
        for cx, hd in zip(cols, ["Zug", "Start", "ab", "nach", "Wunsch", "hält in"]):
            b.append(T(cx, ty, hd, 3.5, SANS, "bold", fill="#666"))
        for i, r in enumerate(rows):
            yy = ty + 6.5 * (i + 1)
            b.append(f'<rect x="19" y="{yy-4.2}" width="12" height="5.6" rx="1.5" fill="{COL[r[0]]}"/>' + T(25, yy, r[0], 3.5, SANS, "bold", "middle", "#fff"))
            for cx, val in zip(cols[1:], r[1:]):
                b.append(T(cx, yy, val, 3.5 if len(val) < 24 else 3.1))
        b.append(lines(20, ty + 6.5 * (len(rows) + 1) + 2, notes, 3.9, 5.2))
        y += h + 6
    b.append(T(15, y + 3, "Wunschzeiten wie im digitalen Spiel (Fahrzeit allein + Reserve) – nach dem Test anpassen.", 3.8, SANS, fill="#777"))
    return page(W, H, "\n".join(b))


def plaettchen2():
    W, H = 210, 297
    b = [T(15, 18, "Talbahn 2 · Zum Ausschneiden", 12, HAND),
         T(15, 25, "Auf Karton kleben und ausschneiden.", 4.2, SANS, fill="#555")]
    b.append(T(15, 35, "Grüne Signalsteine (16)", 5.5, HAND))
    for i in range(16):
        r_, c_ = divmod(i, 12)
        b.append(gruener_stein(24 + c_ * 15, 46 + r_ * 15, 6))
    b.append(T(15, 80, "Weichensteine (12) und Uhrstein", 5.5, HAND))
    for i in range(12):
        cx = 21 + i * 9
        b.append(f'<circle cx="{cx}" cy="88" r="3.6" fill="#f2cf3a" stroke="#9a7d12" stroke-width="0.5"/>' + T(cx, 89.2, "W", 3.2, SANS, "bold", "middle", "#5a4a08"))
    b.append(f'<circle cx="{21+12*9+4}" cy="88" r="4" fill="#333"/>')
    b.append(T(15, 104, "Züge", 5.5, HAND))
    b += [zugteil(15, 109, "IC 1", 2, COL["IC 1"]), zugteil(53, 109, "R 2", 1, COL["R 2"]),
          zugteil(78, 109, "G 3", 3, COL["G 3"]), zugteil(131, 109, "R 4", 1, COL["R 4"])]
    b.append(T(15, 137, "Zugkarten", 5.5, HAND))
    b += [zugkarte2(15, 142, "IC 1", "Intercity", 2, 4, "Seedorf, Talstadt"),
          zugkarte2(108, 142, "R 2", "Regio", 1, 3, "überall"),
          zugkarte2(15, 206, "G 3", "Güterzug", 3, 2, "Hof Kieswerk (3 Runden laden)"),
          zugkarte2(108, 206, "R 4", "Regio", 1, 3, "überall")]
    return page(W, H, "\n".join(b))


if __name__ == "__main__":
    render([("t2-1-plan", spielplan2()), ("t2-2-stellwerke", tafel2()), ("t2-3-regeln", regeln2()),
            ("t2-4-ausschneiden", plaettchen2())], f"{OUT}/out/Bahnwelt - Talbahn 2.pdf")
    print("ok")
