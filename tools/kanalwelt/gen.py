#!/usr/bin/env python3
"""Kanalwelt · Druckvorlagen. Liest daten.json (node tools/kanalwelt/export.mjs) und schreibt
   Druckvorlagen/14 Spielheft Kanalwelt.pdf (A4) und Druckvorlagen/15 Kanalwelt Plaene.pdf (A3 quer).
   Aufruf: node tools/kanalwelt/export.mjs && python3 tools/kanalwelt/gen.py
   Braucht rsvg-convert, qpdf und die Schriften Patrick Hand und Atkinson Hyperlegible."""
import json, math, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "bahnwelt"))
from lib import T, lines, page, plen, at, ppath, esc, HAND, SANS  # noqa: E402

ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
D = json.load(open(os.path.join(HERE, "daten.json")))
TYP, NETZE, LEVELS = D["typ"], D["netze"], D["levels"]

WASSER, UFER, LAND = "#bfe0f5", "#7fb3d5", "#f6f3e8"
ROT, GRUEN, ORANGE = "#d8343a", "#2e9d5b", "#f2a000"
XCOL = ["#d8343a", "#2f6fd1", "#2e9d5b", "#8a5a2b", "#7b62c9", "#e0662e", "#1f9bb0", "#c4569b"]
U = 4.0  # 1 Breite = 4 mm (Schiffe und Wasser im gleichen Massstab)
LEN = {1: 8.0, 2: 12.5, 3: 13.5}


def ww(b):
    return min(8, b) * U


def fmt(m):
    return f"{m // 60}:{m % 60:02d}"


def subpath(pts, s0, s1):
    out = [at(pts, s0)[0]]
    acc = 0
    for i in range(len(pts) - 1):
        acc += math.dist(pts[i], pts[i + 1])
        if s0 < acc < s1:
            out.append(tuple(pts[i + 1]))
    out.append(at(pts, s1)[0])
    return out


def boat(x, y, d, b, col, ks=False, label=None, lw=0.4):
    """Schiff von oben, Spitze in Richtung d. Breite b*U, Länge 8–13.5 mm."""
    L = 9.0 if ks else LEN[b]
    W = b * U - 0.6
    nx, ny = -d[1], d[0]

    def P(a, c):
        return (x + d[0] * a + nx * c, y + d[1] * a + ny * c)
    pts = [P(L / 2, 0), P(L / 2 - min(W * 0.9, L * 0.4), W / 2), P(-L / 2, W / 2), P(-L / 2, -W / 2), P(L / 2 - min(W * 0.9, L * 0.4), -W / 2)]
    o = [f'<path d="{ppath(pts)}Z" fill="{col}" stroke="#1d1d1d" stroke-width="{lw}" stroke-linejoin="round"/>']
    if ks:
        o.append(f'<path d="{ppath([P(-L/2+1, 0), P(L/2-2.5, 0)])}" stroke="#fff" stroke-width="0.9"/>')
    elif b >= 2:
        o.append(f'<path d="{ppath([P(-L/2+1.5, W/2-1), P(L/2-W*0.9, W/2-1), P(L/2-W*0.9, -W/2+1), P(-L/2+1.5, -W/2+1)])}Z" fill="#fff" fill-opacity="0.55"/>')
    if label:
        o.append(T(x, y + 1.1, label, 2.8, SANS, "bold", "middle", "#fff"))
    return "\n".join(o)


# ---------- Plan eines Netzes ----------
def plan(nid, W=420, H=297, top=22, title=None):
    net = NETZE[nid]
    w0, h0 = net["size"]
    s = min((W - 16) / w0, (H - top - 8) / h0)
    ox, oy = (W - w0 * s) / 2, top + (H - top - 8 - h0 * s) / 2

    def tp(p):
        return (ox + p[0] * s, oy + p[1] * s)
    cells = net["cells"]
    deco = net.get("deco", {})
    o = [f'<rect x="{ox:.1f}" y="{oy:.1f}" width="{w0*s:.1f}" height="{h0*s:.1f}" fill="{LAND}" stroke="#ccc" stroke-width="0.3"/>']
    o.append(f'<g transform="translate({ox:.2f},{oy:.2f}) scale({s:.4f})">')
    for d in deco.get("meer", []) + deco.get("see", []):
        o.append(f'<path d="{d}" fill="{WASSER}" stroke="{UFER}" stroke-width="0.5"/>')
    if deco.get("rhein"):
        o.append(f'<path d="{deco["rhein"]}" fill="none" stroke="#d7ebf7" stroke-width="12" stroke-linecap="round"/>')
    import random
    rnd = random.Random(7)
    for cx, cy, sc in deco.get("wald", []):
        for _ in range(7):
            o.append(f'<circle cx="{cx+rnd.uniform(-14,14)*sc:.1f}" cy="{cy+rnd.uniform(-9,9)*sc:.1f}" r="{rnd.uniform(5,8)*sc:.1f}" fill="#dcefd2"/>')
    for x, y, w, h in deco.get("haeuser", []):
        o.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="0.8" fill="#e6e6e6" stroke="#bdbdbd" stroke-width="0.3"/>')
    o.append("</g>")
    wege = net["wege"]

    def cpts(c):
        t = wege[c["weg"]]
        return [tp(p) for p in subpath(t["pts"], c["s0"], c["s1"])]
    lay1, lay2 = [], []
    for c in cells:
        if c.get("kammer"):
            continue
        bw = ww(c["b"])
        if c.get("knoten"):
            x, y = tp((c["x"], c["y"]))
            lay1.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{bw/2+0.6:.2f}" fill="{UFER}"/>')
            lay2.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{bw/2:.2f}" fill="{WASSER}"/>')
            continue
        cap = "square" if c["art"] == "hafen" else "round"
        d = ppath(cpts(c))
        lay1.append(f'<path d="{d}" fill="none" stroke="{UFER}" stroke-width="{bw+1.2:.2f}" stroke-linejoin="round" stroke-linecap="{cap}"/>')
        lay2.append(f'<path d="{d}" fill="none" stroke="{WASSER}" stroke-width="{bw:.2f}" stroke-linejoin="round" stroke-linecap="{cap}"/>')
    kn = net.get("knoten") or {}
    for wid, t in wege.items():
        for e in ("a", "b"):
            nb = t.get(e)
            if nb and nb in kn:
                p = t["pts"][0] if e == "a" else t["pts"][-1]
                c = cells[net["T"][wid][0 if e == "a" else -1]]
                d = ppath([tp(kn[nb]["pos"]), tp(p)])
                lay1.append(f'<path d="{d}" stroke="{UFER}" stroke-width="{ww(c["b"])+1.2:.2f}" fill="none"/>')
                lay2.append(f'<path d="{d}" stroke="{WASSER}" stroke-width="{ww(c["b"]):.2f}" fill="none"/>')
    o += lay1 + lay2
    # Feldgrenzen, Breite, Strömung
    for wid, t in wege.items():
        if t["art"] == "kammer":
            continue
        L0 = plen(t["pts"])
        ids = net["T"][wid]
        n = len(ids)
        for k in range(1, n):
            (x, y), (dx, dy) = at(t["pts"], L0 * k / n)
            x, y = tp((x, y))
            r = ww(min(cells[ids[k]]["b"], cells[ids[k - 1]]["b"])) / 2
            o.append(f'<line x1="{x-dy*r:.2f}" y1="{y+dx*r:.2f}" x2="{x+dy*r:.2f}" y2="{y-dx*r:.2f}" stroke="#fff" stroke-width="0.8"/>')
        # Breite am ersten Feld (und an Ausweichstellen)
        shown = set()
        for k, cid in enumerate(ids):
            c = cells[cid]
            key = (c["b"], c.get("aus"))
            if key in shown or (k > 0 and not c.get("aus")):
                continue
            shown.add(key)
            (x, y), (dx, dy) = at(t["pts"], (c["s0"] + c["s1"]) / 2)
            x, y = tp((x, y))
            r = ww(c["b"]) / 2 + 3.2
            bx, by = x - dy * r, y + dx * r
            o.append(f'<circle cx="{bx:.2f}" cy="{by:.2f}" r="2.4" fill="#fff" stroke="#3a78a8" stroke-width="0.4"/>')
            o.append(T(bx, by + 1.1, str(c["b"]), 3, SANS, "bold", "middle", "#3a78a8"))
            if c.get("aus"):
                o.append(T(bx, by + 5.2, "⇆", 3.2, SANS, anchor="middle", fill="#3a78a8"))
        if t.get("strom"):
            (x, y), (dx, dy) = at(t["pts"], L0 / 2)
            x, y = tp((x, y))
            if t["strom"] != "b":
                dx, dy = -dx, -dy
            r = ww(cells[ids[0]]["b"]) / 2 + 3
            x, y = x + dy * r, y - dx * r
            o.append(f'<path d="M{x-dx*4:.2f},{y-dy*4:.2f} L{x+dx*4:.2f},{y+dy*4:.2f} M{x+dx*2-dy*1.5:.2f},{y+dy*2+dx*1.5:.2f} L{x+dx*4:.2f},{y+dy*4:.2f} L{x+dx*2+dy*1.5:.2f},{y+dy*2-dx*1.5:.2f}" stroke="#5b9cc8" stroke-width="0.7" fill="none"/>')
    # Schleusen
    for sid, S in net["SL"].items():
        k = cells[S["cell"]]
        t = wege[k["weg"]]
        pts = cpts(k)
        bw = ww(k["b"])
        o.append(f'<path d="{ppath(pts)}" fill="none" stroke="#8c8c8c" stroke-width="{bw+3:.2f}"/>')
        o.append(f'<path d="{ppath(pts)}" fill="none" stroke="#e3f1fa" stroke-width="{bw:.2f}"/>')
        unten = t["schleuse"]["unten"]
        zw = [k2 for k2, S2 in net["SL"].items() if S2["u"] == S["u"] and S2["o"] == S["o"]]
        sg = 1 if len(zw) < 2 else (-1 if zw.index(sid) == 0 else 1)
        for e in ("a", "b"):
            (x, y), (dx, dy) = at(t["pts"], 0.01 if e == "a" else plen(t["pts"]) - 0.01)
            x, y = tp((x, y))
            r = bw / 2 + 0.6
            o.append(f'<line x1="{x-dy*r:.2f}" y1="{y+dx*r:.2f}" x2="{x+dy*r:.2f}" y2="{y-dx*r:.2f}" stroke="#555" stroke-width="1.2"/>')
            gx, gy = x - dy * (r + 4.2) * sg, y + dx * (r + 4.2) * sg
            o.append(f'<circle cx="{gx:.2f}" cy="{gy:.2f}" r="3.6" fill="#fff" stroke="#555" stroke-width="0.5" stroke-dasharray="1 0.8"/>')
            side = "unten" if e == unten else "oben"
            lx, ly = x - dy * (r + 4.2) * sg + dx * (6 if e == "b" else -6), y + dx * (r + 4.2) * sg + dy * (6 if e == "b" else -6)
            o.append(T(lx, ly + 1, side, 2.8, SANS, anchor="middle", fill="#555"))
        # Wasserstand-Feld und Name
        (x, y), (dx, dy) = at(t["pts"], plen(t["pts"]) / 2)
        x, y = tp((x, y))
        r = bw / 2 + (21 if len(zw) < 2 else 9)
        wx, wy = x - dy * r * sg, y + dx * r * sg
        o.append(f'<rect x="{wx-9:.2f}" y="{wy-5:.2f}" width="18" height="10" rx="1.5" fill="#fff" stroke="#2a6a96" stroke-width="0.5" stroke-dasharray="1.2 0.8"/>')
        o.append(T(wx, wy + 1, "Wasser", 2.8, SANS, anchor="middle", fill="#2a6a96"))
        # Bootsrampe
        a, b = cells[S["u"]], cells[S["o"]]
        ax, ay = tp((a["x"], a["y"]))
        bx2, by2 = tp((b["x"], b["y"]))
        kx, ky = tp((k["x"], k["y"]))
        off = ww(max(a["b"], b["b"])) / 2 + 5
        o.append(f'<path d="M{ax:.2f},{ay:.2f} Q{kx-dy*off*1.6:.2f},{ky+dx*off*1.6:.2f} {bx2:.2f},{by2:.2f}" fill="none" stroke="#b08a5a" stroke-width="0.8" stroke-dasharray="1.5 1.2"/>')
    for row in deco.get("namen", []):
        name, x, y, size = row[0], row[1], row[2], row[3]
        anchor = row[4] if len(row) > 4 else "middle"
        fill = row[5] if len(row) > 5 else "#333"
        x, y = tp((x, y))
        o.append(T(x, y, name, size * 1.05, HAND, anchor=anchor, fill=fill))
    if title:
        o.append(T(10, 13, title, 10, HAND))
        o.append(T(W - 10, 9, "Breite: Kanal 3 · Ausweichstelle ⇆ 4 · Vorhafen 5 · Fluss 4 · Seekanal 4 · See 8 · Meer und Hafen 12 (Zahl im Kreis)", 3.4, SANS, anchor="end", fill="#555"))
        o.append(T(W - 10, 14, "Höchsttempo (Felder): Hafen 2 · in die Kammer 2 · vor der Kammer 4 · Kanal 6 · Fluss 8 (gegen die Strömung → 6) · See 10 · Meer 12", 3.4, SANS, anchor="end", fill="#555"))
        o.append(T(W - 10, 19, "Gestrichelte Kreise: Tor-Steine · «Wasser»: Wasserstand-Karte · braune Linie: Bootsrampe für Kontrollschiffe", 3.4, SANS, anchor="end", fill="#555"))
    return "\n".join(o)


# ---------- Spielheft A4 ----------
def kopf(t, sub=None):
    o = [T(15, 20, t, 12, HAND)]
    if sub:
        o.append(T(15, 27, sub, 4.2, SANS, fill="#555"))
    return o


def p_titel():
    b = kopf("Kanalwelt", "Schiffe, Kanäle und Schleusen · 1–8 Personen · ab 8 Jahren · Spielheft")
    # kleine Schleuse als Bild
    y0 = 60
    b.append(f'<rect x="15" y="{y0-22}" width="180" height="44" rx="3" fill="{LAND}"/>')
    b.append(f'<path d="M20,{y0} L100,{y0}" stroke="{UFER}" stroke-width="{3*U+1.2}"/><path d="M20,{y0} L100,{y0}" stroke="{WASSER}" stroke-width="{3*U}"/>')
    b.append(f'<path d="M100,{y0} L120,{y0}" stroke="#8c8c8c" stroke-width="{2*U+3}"/><path d="M100,{y0} L120,{y0}" stroke="#7cc0ea" stroke-width="{2*U}"/>')
    b.append(f'<path d="M120,{y0} L190,{y0}" stroke="{UFER}" stroke-width="{3*U+1.2}"/><path d="M120,{y0} L190,{y0}" stroke="{WASSER}" stroke-width="{3*U}"/>')
    b.append(f'<line x1="100" y1="{y0-5}" x2="100" y2="{y0+5}" stroke="{ROT}" stroke-width="1.6"/><line x1="120" y1="{y0-5}" x2="120" y2="{y0+5}" stroke="{GRUEN}" stroke-width="1.6"/>')
    b.append(boat(110, y0, (1, 0), 2, XCOL[0]))
    b.append(boat(70, y0 - 2, (1, 0), 1, XCOL[1]))
    b.append(boat(55, y0 + 2, (-1, 0), 2, XCOL[2]))
    b.append(boat(150, y0 + 3, (-1, 0), 1, ORANGE, ks=True))
    b.append(T(110, y0 - 12, "Schleuse", 5, HAND, anchor="middle"))
    b.append(T(40, y0 + 14, "unten", 4, SANS, anchor="middle", fill="#555"))
    b.append(T(160, y0 + 14, "oben", 4, SANS, anchor="middle", fill="#555"))
    y = 95
    b.append(f'<rect x="15" y="{y}" width="180" height="24" rx="3" fill="#e8f4ff" stroke="#2f6fd1" stroke-width="0.8"/>')
    b.append(T(20, y + 8, "Der wichtigste Satz", 6, HAND, fill="#2f6fd1"))
    b.append(lines(20, y + 14.5, ["Schiffe kommen nur aneinander vorbei, wenn das Wasser breit genug ist.",
                                  "Und durch eine Schleuse kommt nur, wer ein offenes Tor hat."], 4.3, 5.4))
    y = 130
    secs = [
        ("Das braucht ihr", ["Einen Plan aus «Kanalwelt Pläne» (A3) – oder ein Level im Spiel mit «🖨 Drucken».",
                             "Die Schiffe, Tor-Steine und Wasserstand-Karten zum Ausschneiden (Seiten 5 und 6).",
                             "Eine Uhr (oder einen Zettel): Das Spiel beginnt um 8:00, jede Runde ist 1 Minute."]),
        ("Rollen", ["Kontrollschiffe (1–3 Personen): fahren zu den Schleusen und bedienen die Tore und das Wasser.",
                    "Kapitän:innen (je 1 Schiff): steuern ihr Schiff selbst.",
                    "Schiffe ohne Kapitän:in fahren selbst nach festen Regeln (Seite 4).",
                    "Allein spielen: Du bist das Kontrollschiff, alle Schiffe fahren selbst."]),
        ("Eine Runde = 1 Minute", ["1. Kontrollschiffe an einer Schleuse: Tore öffnen oder schliessen, Wasser wechseln.",
                                   "2. Alle sagen ihr Tempo, dann fahren alle Schiffe gleichzeitig, Feld für Feld.",
                                   "3. Wasser, das läuft, eine Minute weiter. Uhr eine Minute weiter."]),
        ("Ziel", ["Jedes Schiff kommt in seinen Zielhafen (mit allen Halten) – möglichst bis zur Wunschzeit.",
                  "★ für jedes Schiff bis zur Wunschzeit, ★ wenn kein Schiff bremsen musste."]),
    ]
    for head, rows in secs:
        b.append(T(15, y, head, 6.5, HAND))
        b.append(lines(15, y + 6.5, rows, 4.1, 5.5))
        y += 6.5 + len(rows) * 5.5 + 5
    b.append(T(15, 288, "Digital: Startseite → Schiff → Kanalwelt (20 Levels). Druckvorlagen immer neu auf der Download-Seite.", 3.6, SANS, fill="#777"))
    return page(210, 297, "\n".join(b))


def p_regeln():
    b = kopf("So fahren die Schiffe", "Tempo, Platz und Höchsttempo")
    y = 36
    b.append(T(15, y, "Tempo", 6.5, HAND))
    b.append(lines(15, y + 6.5, ["Tempo = Felder pro Runde, 1 Feld pro Runde = 5 km/h. Pro Runde höchstens 4 Felder schneller.",
                                 "Bremsen geht immer, auch sofort bis 0. Paddelboot und Kontrollschiff dürfen auch sofort losfahren."], 4.1, 5.5))
    y += 20
    rows = [(TYP[k]["name"], TYP[k]["b"], TYP[k]["v"], TYP[k]["klasse"]) for k in
            ("Paddelboot", "Segelboot", "Yacht", "Frachtschiff", "Flusskreuzer", "Containerschiff", "Kreuzfahrtschiff", "Kontrollschiff")]
    b.append(T(32, y, "Schiff", 4, SANS, "bold"))
    b.append(T(105, y, "Breite", 4, SANS, "bold", "middle"))
    b.append(T(130, y, "Tempo", 4, SANS, "bold", "middle"))
    for k, (n, br, v, w) in enumerate(rows):
        yy = y + 7 + k * 8
        b.append(boat(22, yy - 1.2, (1, 0), br, ORANGE if n == "Kontrollschiff" else XCOL[k % len(XCOL)], ks=n == "Kontrollschiff"))
        b.append(T(32, yy, n, 4))
        b.append(T(105, yy, str(br), 4, anchor="middle"))
        b.append(T(130, yy, f"{v} = {v * 5} km/h ({w})", 4, anchor="middle"))
    y += 7 + len(rows) * 8 + 4
    b.append(T(15, y, "Platz – aneinander vorbei", 6.5, HAND))
    b.append(lines(15, y + 6.5, ["Jedes Feld hat eine Breite (Zahl im Kreis auf dem Plan). Alle Schiffe in einem Feld",
                                 "zusammen dürfen nicht breiter sein. Das gilt auch für Felder, durch die du nur fährst.",
                                 "Kanal 3 · Ausweichstelle ⇆4 · Vorhafen 5 · Fluss 4 · Seekanal 4 · See 8 · Meer und Hafen 12.",
                                 "Kammer: so breit wie auf dem Plan (meist 2, am Rhein 4, für Seeschiffe 6)."], 4.1, 5.5))
    y += 6.5 + 4 * 5.5 + 6
    # Bilder: Kanal 3
    for k, (a, bb, ok, txt_) in enumerate([(2, 1, True, "2 + 1 = 3 passt"), (2, 2, False, "2 + 2 = 4 passt nicht"), (1, 1, True, "1 + 1 passt")]):
        x0 = 15 + k * 62
        b.append(f'<path d="M{x0},{y+6} L{x0+52},{y+6}" stroke="{UFER}" stroke-width="{3*U+1.2}"/><path d="M{x0},{y+6} L{x0+52},{y+6}" stroke="{WASSER}" stroke-width="{3*U}"/>')
        b.append(boat(x0 + 17, y + 6 - bb * U / 2 if ok else y + 6 - 2, (1, 0), a, XCOL[0]))
        b.append(boat(x0 + 35, y + 6 + a * U / 2 if ok else y + 6 + 2, (-1, 0), bb, XCOL[1]))
        b.append(T(x0 + 26, y + 19, ("✓ " if ok else "✗ ") + txt_, 3.8, SANS, "bold", "middle", GRUEN if ok else ROT))
    b.append(T(15, y - 1.5, "Kanal (Breite 3):", 3.6, SANS, fill="#555"))
    y += 30
    b.append(T(15, y, "Höchsttempo", 6.5, HAND))
    b.append(lines(15, y + 6.5, ["Hafen 2 · in die Kammer hinein 2 · Feld direkt vor oder hinter der Kammer 4 · Kanal und Seekanal 6",
                                 "Fluss 8, gegen die Strömung (Pfeil) 6 · See 10 · Meer 12 (Felder pro Runde).",
                                 "Es gilt das kleinere Tempo für jedes Feld, über das du in dieser Runde fährst."], 4.1, 5.5))
    y += 6.5 + 3 * 5.5 + 6
    b.append(T(15, y, "Halten und ankommen", 6.5, HAND))
    b.append(lines(15, y + 6.5, ["Halt in einem Hafen: so viele Runden mit Tempo 0, wie verlangt (sonst 2).",
                                 "Angekommen: im Zielhafen mit Tempo 0, alle Halte erledigt. Im Hafen ist immer Platz."], 4.1, 5.5))
    return page(210, 297, "\n".join(b))


def p_schleuse():
    b = kopf("Die Schleuse", "So kommt ein Schiff bergauf – in 5 Schritten")
    steps = [("1", "Wasser unten, unteres Tor auf.", "u", True, False, 0),
             ("2", "Schiff fährt hinein (höchstens Tempo 2).", "u", True, False, 1),
             ("3", "Tor zu. Wasser hinein: 2 Minuten.", "w", False, False, 1),
             ("4", "Wasser oben. Oberes Tor auf.", "o", False, True, 1),
             ("5", "Schiff fährt hinaus, oben weiter.", "o", False, True, 2)]
    y = 36
    for k, (n, t_, st, tu, to, pos) in enumerate(steps):
        yy = y + k * 27
        b.append(f'<circle cx="21" cy="{yy+8}" r="5" fill="#2f6fd1"/>')
        b.append(T(21, yy + 10, n, 6, SANS, "bold", "middle", "#fff"))
        x0 = 32
        lo, hi = "#dff0fa", "#7cc0ea"
        kam = hi if st == "o" else ("#aad6f2" if st == "w" else lo)
        b.append(f'<rect x="{x0}" y="{yy+2}" width="34" height="12" fill="{lo}" stroke="{UFER}" stroke-width="0.4"/>')
        b.append(f'<rect x="{x0+34}" y="{yy+1}" width="22" height="14" fill="{kam}" stroke="#8c8c8c" stroke-width="1"/>')
        b.append(f'<rect x="{x0+56}" y="{yy+2}" width="34" height="12" fill="{hi}" stroke="{UFER}" stroke-width="0.4"/>')
        b.append(f'<line x1="{x0+34}" y1="{yy}" x2="{x0+34}" y2="{yy+16}" stroke="{GRUEN if tu else ROT}" stroke-width="1.8"/>')
        b.append(f'<line x1="{x0+56}" y1="{yy}" x2="{x0+56}" y2="{yy+16}" stroke="{GRUEN if to else ROT}" stroke-width="1.8"/>')
        bx = [x0 + 24, x0 + 45, x0 + 74][pos]
        b.append(boat(bx, yy + 8, (1, 0), 2, XCOL[0]))
        b.append(T(x0 + 17, yy + 20.5, "unten", 3, SANS, anchor="middle", fill="#555"))
        b.append(T(x0 + 73, yy + 20.5, "oben", 3, SANS, anchor="middle", fill="#555"))
        if st == "w":
            b.append(T(x0 + 45, yy - 1.2, "≈ Wasser läuft 2 Min.", 3.2, SANS, "bold", "middle", "#2a6a96"))
        b.append(lines(x0 + 96, yy + 9, [t_], 4.2, 5))
    y = 36 + 5 * 27 + 4
    secs = [("Regeln für die Schleuse", ["Ein Tor geht nur auf, wenn das Wasser auf seiner Seite steht (unten oder oben).",
                                         "Wasser wechseln nur, wenn beide Tore zu sind. Es dauert 2 Runden (bis «Los» abwählbar):",
                                         "Wasserstand-Karte auf «läuft 2», nach der Runde «läuft 1», dann umdrehen.",
                                         "Offenes Tor = grüner Stein = Fahrt frei. Geschlossenes Tor = roter Stein = Halt.",
                                         "In der Kammer haben nur so viele Schiffe Platz, wie die Breite erlaubt.",
                                         "Zwillingsschleuse: zwei Kammern nebeneinander, jede für sich, beide in beide Richtungen.",
                                         "Ein Schiff fährt in die Kammer, deren Tor auf seiner Seite offen ist."]),
            ("Das Kontrollschiff", ["Bedient eine Schleuse nur, wenn es direkt vor oder hinter der Kammer steht.",
                                    "Fährt nie durch die Kammer, sondern über die Bootsrampe daneben (braune Linie):",
                                    "eine ganze Runde, danach steht es auf der anderen Seite.",
                                    "Kann wegfahren, während das Wasser läuft – und muss zurück, um das Tor zu öffnen.",
                                    "Jedes Kontrollschiff hat seine Schleusen (steht im Level)."]),
            ("Tipps", ["Fahr voraus! Wenn das Schiff vor der Schleuse ankommt, sollte das Tor schon offen sein.",
                       "Kleine Boote passen zu zweit in die Kammer – warte kurz, dann reicht eine Schleusung.",
                       "Kommt ein Schiff von oben und eins von unten: Wer zuerst? Die leere Kammer muss auch fahren."])]
    for head, rows in secs:
        b.append(T(15, y, head, 6.5, HAND))
        b.append(lines(15, y + 6.5, rows, 4.0, 5.3))
        y += 6.5 + len(rows) * 5.3 + 5
    return page(210, 297, "\n".join(b))


def p_selbst():
    b = kopf("Schiffe, die selbst fahren", "Für Schiffe ohne Kapitän:in – und für das Spiel allein")
    y = 38
    secs = [("Sie fahren so", ["1. So schnell es geht (Höchsttempo beachten, pro Runde höchstens 4 schneller).",
                               "2. Sie halten rechtzeitig vor einem geschlossenen Tor und warten dort.",
                               "3. Ist vorne kein Platz (Breite!), warten sie.",
                               "4. Begegnungsregel: Sie fahren nicht in eine enge Strecke hinein, in der ihnen ein Schiff",
                               "    entgegenkommt, an dem sie nicht vorbeipassen. Sie warten davor, wo es breit ist.",
                               "5. In einem Hafen mit Halt bleiben sie stehen, bis der Halt erledigt ist."]),
            ("Selbst steuern", ["Wer ein Schiff selbst steuert, sagt jede Runde das Tempo an.",
                                "Fährst du an ein geschlossenes Tor oder zu schnell: Du musst bremsen und bleibst davor stehen.",
                                "Keine Strafminuten – aber der Stern «ohne Bremsen» ist weg.",
                                "Fährst du in ein Feld, in dem kein Platz mehr ist: Zusammenstoss! Die Runde gilt nicht,",
                                "alle Schiffe zurück auf ihren Platz, neu überlegen."]),
            ("Wer fährt zuerst?", ["Erst fahren die selbst gesteuerten Schiffe, dann die Schiffe, die selbst fahren,",
                                   "dann die Kontrollschiffe. Feld für Feld: alle mit Tempo 1 oder mehr rücken 1 vor,",
                                   "dann alle mit Tempo 2 oder mehr, und so weiter."]),
            ("Sterne", ["★ für jedes Schiff, das bis zur Wunschzeit ankommt (mit allen Halten).",
                        "★ für alle zusammen, wenn kein Schiff bremsen musste.",
                        "Die Wunschzeiten sind im Spiel nachgerechnet: So schnell geht es sicher – oft auch schneller."]),
            ("Eigene Ideen", ["Zeichnet eigene Kanäle! Gleiche Felder (7,5 mm), Breite mit 4 mm pro Breite.",
                              "Schleusen brauchen davor und dahinter einen breiten Vorhafen zum Warten.",
                              "Später kommt alles zusammen: Kanalwelt, Bahnwelt und die Stadt."])]
    for head, rows in secs:
        b.append(T(15, y, head, 6.5, HAND))
        b.append(lines(15, y + 6.5, rows, 4.1, 5.5))
        y += 6.5 + len(rows) * 5.5 + 6
    return page(210, 297, "\n".join(b))


def cut(x, y, w, h):
    return f'<rect x="{x:.2f}" y="{y:.2f}" width="{w:.2f}" height="{h:.2f}" fill="none" stroke="#999" stroke-width="0.25" stroke-dasharray="1.2 0.9"/>'


def p_schiffe():
    b = kopf("Ausschneiden: Schiffe", "1:1 – passen genau in die Pläne. Breite 1 = 4 mm. Ausmalen erlaubt!")
    names = {}
    for lv in LEVELS:
        for s in lv["schiffe"]:
            names.setdefault(s["typ"], [])
            if s["id"] not in names[s["typ"]]:
                names[s["typ"]].append(s["id"])
    y = 38
    order = ["Paddelboot", "Segelboot", "Yacht", "Frachtschiff", "Flusskreuzer", "Containerschiff", "Kreuzfahrtschiff", "Kontrollschiff"]
    for k, typ in enumerate(order):
        t = TYP[typ]
        lst = names.get(typ, [])
        while len(lst) < 4:
            lst.append("")
        b.append(T(15, y, f'{t["name"]} · Breite {t["b"]} · Tempo bis {t["v"]} ({t["v"] * 5} km/h)', 4.2, SANS, "bold"))
        x = 15
        for j, nm in enumerate(lst[:8]):
            w_ = (9 if t.get("ks") else LEN[t["b"]]) + 3
            h_ = t["b"] * U + 2.5
            b.append(cut(x, y + 3, w_, h_))
            col = ORANGE if t.get("ks") else XCOL[(k + j) % len(XCOL)]
            b.append(boat(x + w_ / 2, y + 3 + h_ / 2, (1, 0), t["b"], col, ks=t.get("ks")))
            b.append(T(x + w_ / 2, y + 3 + h_ + 3.6, nm, 3, SANS, anchor="middle", fill="#333"))
            x += w_ + 6
        y += t["b"] * U + 14
    b.append(T(15, y + 2, "Tipp: Auf Karton kleben. Die Spitze zeigt, wohin das Schiff fährt.", 3.8, SANS, fill="#555"))
    return page(210, 297, "\n".join(b))


def p_steine():
    b = kopf("Ausschneiden: Tore, Wasser, Uhr", "Tor-Steine beidseitig: vorne rot (zu), hinten grün (auf) – oder rot und grün je einmal ausschneiden")
    y = 38
    b.append(T(15, y, "Tor-Steine (je Schleuse 2)", 5.5, HAND))
    for k in range(14):
        x = 20 + k * 13
        for j, c in enumerate([ROT, GRUEN]):
            yy = y + 10 + j * 13
            b.append(f'<circle cx="{x}" cy="{yy}" r="4.5" fill="{c}" stroke="#fff" stroke-width="0.6"/>')
            b.append(f'<circle cx="{x}" cy="{yy}" r="5" fill="none" stroke="#999" stroke-width="0.25" stroke-dasharray="1 0.8"/>')
    b.append(T(15, y + 32, "rot = Tor zu (Halt) · grün = Tor auf (Fahrt frei)", 3.6, SANS, fill="#555"))
    y = 82
    b.append(T(15, y, "Wasserstand-Karten (je Schleuse 1, in der Mitte falten)", 5.5, HAND))
    for k in range(6):
        x = 15 + (k % 3) * 62
        yy = y + 5 + (k // 3) * 42
        b.append(cut(x, yy, 56, 36))
        b.append(f'<line x1="{x}" y1="{yy+18}" x2="{x+56}" y2="{yy+18}" stroke="#bbb" stroke-width="0.3"/>')
        b.append(f'<rect x="{x+2}" y="{yy+2}" width="52" height="14" rx="2" fill="#7cc0ea"/>')
        b.append(T(x + 28, yy + 11, "▲ Wasser oben", 4.6, SANS, "bold", "middle", "#fff"))
        b.append(f'<rect x="{x+2}" y="{yy+20}" width="52" height="14" rx="2" fill="#dff0fa"/>')
        b.append(T(x + 28, yy + 29, "▼ Wasser unten", 4.6, SANS, "bold", "middle", "#2a6a96"))
    y = 176
    b.append(T(15, y, "Wasser läuft (Plättchen auf die Karte legen)", 5.5, HAND))
    for k in range(6):
        x = 15 + k * 30
        for j, t_ in enumerate(["≈ läuft 2", "≈ läuft 1"]):
            b.append(cut(x, y + 4 + j * 14, 26, 11))
            b.append(T(x + 13, y + 11.5 + j * 14, t_, 4, SANS, "bold", "middle", "#2a6a96"))
    y = 216
    b.append(T(15, y, "Uhr (Stein auf die Minute legen)", 5.5, HAND))
    for k in range(60):
        x = 15 + (k % 15) * 12
        yy = y + 5 + (k // 15) * 10
        b.append(cut(x, yy, 11, 8))
        m = 480 + k * 2
        b.append(T(x + 5.5, yy + 5.5, fmt(m), 3.2, SANS, anchor="middle"))
    b.append(T(15, 290, "Die Uhr zeigt jede zweite Minute (8:00, 8:02 …). Längere Spiele: Zettel mit Strichen.", 3.6, SANS, fill="#555"))
    return page(210, 297, "\n".join(b))


def p_level(nid):
    net = NETZE[nid]
    lvs = [lv for lv in LEVELS if lv["netz"] == nid]
    b = kopf(f'Levels · {net["name"]}', f'Plan «{net["name"]}» aus «Kanalwelt Pläne». Start 8:00. Alle Tore am Anfang zu.')
    y = 36
    for lv in lvs:
        b.append(T(15, y, lv["name"], 6, HAND))
        b.append(lines(15, y + 5.5, wrap(lv["story"], 105), 3.5, 4.4))
        y += 5.5 + len(wrap(lv["story"], 105)) * 4.4 + 1
        wa = " · ".join(f'{net["SL"][k]["name"]} {"oben" if v == "o" else "unten"}' for k, v in (lv.get("wasser") or {}).items())
        b.append(T(15, y, "Wasser am Anfang: " + wa, 3.5, SANS, fill="#2a6a96"))
        y += 5.5
        hdr = [("Schiff", 15), ("Art", 38), ("Start", 85), ("ab", 112), ("nach", 125), ("Halt", 152), ("Wunsch", 182)]
        for t_, x in hdr:
            b.append(T(x, y, t_, 3.4, SANS, "bold"))
        y += 4.8
        for s in lv["schiffe"]:
            t = TYP[s["typ"]]
            if t.get("ks"):
                sl = ", ".join(net["SL"][k]["name"] for k in s.get("schleusen", []))
                cell = s["start"]
                b.append(T(15, y, s["id"], 3.4, SANS, "bold", fill="#b07000"))
                b.append(T(38, y, f"Kontrollschiff (startet bei {start_name(net, cell)}) · bedient {sl}", 3.4))
            else:
                halte = ", ".join(h if isinstance(h, str) else f'{h["at"]} ({h.get("min", 2)} Min.)' for h in s.get("halte", [])) or "–"
                row = [s["id"], f'{t["name"]} ({t["b"]}/{t["v"]})', s["start"], fmt(480 + s.get("ab", 0)), s["ziel"], halte, fmt(480 + s["wunsch"])]
                for (txt_, (_, x)) in zip(row, hdr):
                    b.append(T(x, y, txt_, 3.4))
            y += 4.6
        y += 6
    b.append(T(15, 290, "(Breite/Tempo) hinter der Schiffsart. Wunschzeiten im Spiel nachgerechnet.", 3.4, SANS, fill="#777"))
    return page(210, 297, "\n".join(b))


def start_name(net, spec):
    wid = spec.split(":")[0]
    t = net["wege"].get(wid, {})
    for sid, S in net["SL"].items():
        kw = net["cells"][S["cell"]]["weg"]
        if any((t.get(e) or "").split(".")[0] == kw for e in ("a", "b")):
            return "Schleuse " + S["name"]
    return wid


def wrap(s, n):
    out, cur = [], ""
    for w in s.split():
        if len(cur) + len(w) + 1 > n:
            out.append(cur)
            cur = w
        else:
            cur = (cur + " " + w).strip()
    if cur:
        out.append(cur)
    return out


def render(pages, outname, tmp):
    os.makedirs(tmp, exist_ok=True)
    pdfs = []
    for name, svg in pages:
        p = os.path.join(tmp, name + ".svg")
        open(p, "w").write(svg)
        pdf = os.path.join(tmp, name + ".pdf")
        subprocess.run(["rsvg-convert", "-f", "pdf", "-o", pdf, p], check=True)
        pdfs.append(pdf)
    out = os.path.join(ROOT, "Druckvorlagen", outname)
    subprocess.run(["qpdf", "--empty", "--pages", *pdfs, "--", out], check=True)
    print("geschrieben:", out)


TMP = os.path.join(HERE, "svg")
heft = [("01-titel", p_titel()), ("02-regeln", p_regeln()), ("03-schleuse", p_schleuse()), ("04-selbst", p_selbst()),
        ("05-schiffe", p_schiffe()), ("06-steine", p_steine())]
for k, nid in enumerate(NETZE):
    heft.append((f"{7+k:02d}-levels-{nid}", p_level(nid)))
render(heft, "14 Spielheft Kanalwelt.pdf", TMP)
plaene = [(f"plan-{k+1}-{nid}", page(420, 297, plan(nid, title=f'Kanalwelt · Plan {k+1}: {NETZE[nid]["name"]}'))) for k, nid in enumerate(NETZE)]
render(plaene, "15 Kanalwelt Plaene.pdf", TMP)
