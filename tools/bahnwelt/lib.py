#!/usr/bin/env python3
"""Bahnwelt · gemeinsame Zeichen-Bausteine für die Druckvorlagen (SVG in mm -> PDF)."""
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


SCHOTTER = "#e6e0d3"  # wie im Spiel: Schotterbett, Schwellen, zwei Schienen


def versetzt(pts, off, step=1.2):
    L = plen(pts)
    n = max(1, math.ceil(L / step))
    out = []
    for k in range(n + 1):
        (x, y), (dx, dy) = at(pts, min(L * k / n, L - 0.001))
        out.append((x - dy * off, y + dx * off))
    return out


def schienen(pts, tunnel=False):
    """Schwellen und zwei Schienen auf einem Linienzug"""
    L = plen(pts)
    n = max(1, round(L / 2.4))
    d = ""
    for k in range(n):
        (x, y), (dx, dy) = at(pts, L * (k + 0.5) / n)
        nx, ny = -dy * 3.4, dx * 3.4
        d += f"M{x+nx:.2f},{y+ny:.2f} L{x-nx:.2f},{y-ny:.2f}"
    o = [f'<path d="{d}" stroke="{"#8a8a8a" if tunnel else "#a8957a"}" stroke-width="0.9"/>']
    for off in (-1.9, 1.9):
        o.append(f'<path d="{ppath(versetzt(pts, off))}" fill="none" stroke="{"#cfcfcf" if tunnel else "#3a3a3a"}" stroke-width="0.6"/>')
    return "\n".join(o)


def grenze(pts, s):
    """Feldgrenze: Strich quer über das Gleis"""
    (x, y), (dx, dy) = at(pts, s)
    nx, ny = -dy, dx
    xy = f'x1="{x+nx*5.6:.2f}" y1="{y+ny*5.6:.2f}" x2="{x-nx*5.6:.2f}" y2="{y-ny*5.6:.2f}"'
    return f'<line {xy} stroke="#fff" stroke-width="1.6"/><line {xy} stroke="#2a2a2a" stroke-width="0.5"/>'


def band(pts, n=0, w=8.4, color=None):
    color = color or SCHOTTER
    if len(pts) > 2:
        pts = rund(pts)
    o = [f'<path d="{ppath(pts)}" fill="none" stroke="#b9ad97" stroke-width="{w+0.8}" stroke-linejoin="round"/>',
         f'<path d="{ppath(pts)}" fill="none" stroke="{color}" stroke-width="{w}" stroke-linejoin="round"/>',
         schienen(pts)]
    if n:
        L = plen(pts)
        for k in range(1, n):
            o.append(grenze(pts, L * k / n))
    return "\n".join(o)


def rund(pts, r=7):
    """Ecken eines Linienzugs abrunden"""
    out = [pts[0]]
    for i in range(1, len(pts) - 1):
        a, b, c = pts[i - 1], pts[i], pts[i + 1]
        la, lc = math.dist(a, b), math.dist(b, c)
        k = min(r, la / 2, lc / 2)
        p0 = (b[0] + (a[0] - b[0]) * k / la, b[1] + (a[1] - b[1]) * k / la)
        p1 = (b[0] + (c[0] - b[0]) * k / lc, b[1] + (c[1] - b[1]) * k / lc)
        for s in range(9):
            t = s / 8
            u = 1 - t
            out.append((u * u * p0[0] + 2 * u * t * b[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * b[1] + t * t * p1[1]))
    out.append(pts[-1])
    return out


def bogen(a, b, steps=16):
    """Weichenbogen von a nach b: beginnt und endet in der Hauptrichtung (waagrecht oder senkrecht)"""
    dx, dy = b[0] - a[0], b[1] - a[1]
    if abs(dx) >= abs(dy) * 0.5 and dx:
        c0, c1 = (a[0] + dx / 2, a[1]), (b[0] - dx / 2, b[1])
    else:
        c0, c1 = (a[0], a[1] + dy / 2), (b[0], b[1] - dy / 2)
    out = []
    for s in range(steps + 1):
        t = s / steps
        u = 1 - t
        out.append((u**3 * a[0] + 3 * u * u * t * c0[0] + 3 * u * t * t * c1[0] + t**3 * b[0],
                    u**3 * a[1] + 3 * u * u * t * c0[1] + 3 * u * t * t * c1[1] + t**3 * b[1]))
    return out


def connector(a, b):
    pts = bogen(a, b)
    return (f'<path d="{ppath(pts)}" fill="none" stroke="#b9ad97" stroke-width="9.2" stroke-linejoin="round"/>'
            f'<path d="{ppath(pts)}" fill="none" stroke="{SCHOTTER}" stroke-width="8.4" stroke-linejoin="round"/>' + schienen(pts))


def prellbock(p, d):
    x, y = p
    nx, ny = -d[1], d[0]
    return (f'<line x1="{x+nx*5.5:.2f}" y1="{y+ny*5.5:.2f}" x2="{x-nx*5.5:.2f}" y2="{y-ny*5.5:.2f}" '
            f'stroke="#c0392b" stroke-width="2.4" stroke-linecap="round"/>')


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


def box(x, y, w, h, code, vertical=False):
    c, desc, n = PLAETTCHEN[code]
    o = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="3" fill="#fff" stroke="{c}" stroke-width="1.4"/>']
    if vertical:
        cx, cy = x + w / 2, y + h - 11
        o.append(T(x + w / 2, y + 7, code, 5.5, SANS, "bold", "middle", c))
        o.append(T(x + w / 2, y + 12, f"{n} Feld" + ("er" if n != 1 else ""), 3.2, SANS, anchor="middle", fill="#666"))
    else:
        cx, cy = x + w - 10.5, y + h / 2
        o.append(T(x + 3, y + h / 2 + 0.5, code, 5.5, SANS, "bold", "start", c))
        o.append(T(x + 3, y + h / 2 + 5, f"{n} Feld" + ("er" if n != 1 else ""), 3, SANS, fill="#666"))
    o.append(f'<circle cx="{cx}" cy="{cy}" r="8.3" fill="#f6f6f6" stroke="{c}" stroke-width="0.6" stroke-dasharray="1.2 1"/>')
    return "\n".join(o)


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




def render(pages, outpdf):
    os.makedirs(f"{OUT}/svg", exist_ok=True)
    pdfs = []
    for name, svg in pages:
        p = f"{OUT}/svg/{name}.svg"
        open(p, "w").write(svg)
        pdf = f"{OUT}/svg/{name}.pdf"
        subprocess.run(["rsvg-convert", "-f", "pdf", "-o", pdf, p], check=True)
        pdfs.append(pdf)
    os.makedirs(os.path.dirname(outpdf), exist_ok=True)
    subprocess.run(["qpdf", "--empty", "--pages", *pdfs, "--", outpdf], check=True)


def sig2(p, d, side=-1, off=9.5, r=5):
    """Signal; side -1 = links der Fahrtrichtung (wie SBB), +1 = rechts."""
    x, y = p
    nx, ny = -d[1] * side, d[0] * side
    cx, cy = x + nx * off, y + ny * off
    px, py = -d[1], d[0]
    ax, ay = cx + d[0] * (r + 1.8), cy + d[1] * (r + 1.8)
    tri = [(ax + d[0] * 2, ay + d[1] * 2), (ax + px * 1.5, ay + py * 1.5), (ax - px * 1.5, ay - py * 1.5)]
    return (f'<line x1="{x+nx*4.8:.2f}" y1="{y+ny*4.8:.2f}" x2="{cx-nx*r:.2f}" y2="{cy-ny*r:.2f}" stroke="#555" stroke-width="0.5"/>'
            f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{r}" fill="#fff" stroke="{COL["rot"]}" stroke-width="1.6"/>'
            f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{r-2.1}" fill="#fbe3e3"/>'
            f'<path d="M{tri[0][0]:.2f},{tri[0][1]:.2f} L{tri[1][0]:.2f},{tri[1][1]:.2f} L{tri[2][0]:.2f},{tri[2][1]:.2f}Z" fill="#555"/>')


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




# ================= Version ohne Plättchen (26.11. abends) =================
ZUGTEMPO = {"IC": 4, "Regio": 3, "Güterzug": 2}
KURVE_C, TUNNEL_C = "#f6d29a", "#6a6a6a"


def subpath(pts, s0, s1):
    out, acc = [], 0.0
    p0, _ = at(pts, s0)
    out.append(p0)
    for i in range(len(pts) - 1):
        d = math.dist(pts[i], pts[i + 1])
        if s0 < acc + d < s1:
            out.append(pts[i + 1])
        acc += d
    p1, _ = at(pts, s1)
    out.append(p1)
    return out


def zone(pts, n, i0, i1, kind):
    """Felder i0..i1 (inkl.) eines Gleises als Kurve (2) oder Tunnel (frei) markieren."""
    if len(pts) > 2:
        pts = rund(pts)
    L = plen(pts)
    s0, s1 = L * i0 / n, L * (i1 + 1) / n
    sp = subpath(pts, s0, s1)
    col = KURVE_C if kind == "kurve" else TUNNEL_C
    sep = "#fff" if kind == "kurve" else "#9a9a9a"
    o = [f'<path d="{ppath(sp)}" fill="none" stroke="{col}" stroke-width="8.4" stroke-linejoin="round"/>', schienen(sp, kind == "tunnel")]
    for k in range(i0, i1 + 2):
        if 0 < k < n:
            o.append(grenze(pts, L * k / n))
    if kind == "tunnel":
        for s in (s0, s1):
            (x, y), (dx, dy) = at(pts, min(max(s, 0.01), L - 0.01))
            nx, ny = -dy, dx
            o.append(f'<line x1="{x+nx*7:.2f}" y1="{y+ny*7:.2f}" x2="{x-nx*7:.2f}" y2="{y-ny*7:.2f}" stroke="#3a3a3a" stroke-width="2.4" stroke-linecap="round"/>')
    return "\n".join(o)


def huegel(cx, cy, rx, ry, rot=0):
    return (f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="#eadfca" transform="rotate({rot} {cx} {cy})"/>'
            f'<ellipse cx="{cx}" cy="{cy}" rx="{rx*0.62}" ry="{ry*0.55}" fill="#e0d2b6" transform="rotate({rot} {cx} {cy})"/>')


def tafel(x, y, txt, s=1.0):
    w = (5.5 + 2.4 * (len(txt) - 1)) * s
    return (f'<rect x="{x-w/2:.2f}" y="{y-3.6*s:.2f}" width="{w:.2f}" height="{7.2*s:.2f}" rx="1" fill="#fff" stroke="#222" stroke-width="0.5"/>'
            + T(x, y + 1.5 * s, txt, 4.4 * s, SANS, "bold", "middle"))


def gruener_stein(cx, cy, r=6):
    return (f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{COL["gruen"]}" stroke="#1d6b3c" stroke-width="0.5"/>'
            f'<circle cx="{cx}" cy="{cy}" r="{r*0.55}" fill="#7fd19d"/>')


def tempo_legende(x, y, size=3.7, lh=7.2):
    """Tempo-Tabelle mit Mustern. Gibt (svg, höhe) zurück."""
    o = []
    rows = [("band", "#d6d6d6", "3", "offene Strecke"),
            ("band", KURVE_C, "2", "Kurve"),
            ("band", TUNNEL_C, "4", "Tunnel: so schnell der Zug kann"),
            ("knoten", None, "2", "Bahnhofsgleis, Knoten und Feld direkt daneben"),
            ("knoten", None, "1", "Knoten abzweigend (Gleis 2/3, K …)")]
    for i, (k, c, v, t) in enumerate(rows):
        yy = y + i * lh
        if k == "band":
            o.append(f'<rect x="{x}" y="{yy-3.6}" width="14" height="7" fill="{c}" stroke="#7a7a7a" stroke-width="0.4"/>')
        else:
            o.append(f'<circle cx="{x+7}" cy="{yy}" r="3.6" fill="#fff" stroke="#333" stroke-width="0.8"/>')
        o.append(tafel(x + 20, yy, v))
        o.append(T(x + 26, yy + 1.3, t, size))
    return "\n".join(o), len(rows) * lh


def zugkarte2(x, y, name, typ, n, vmax, halt):
    c = COL[name]
    w, h = 87, 58
    o = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="3" fill="#fff" stroke="#999" stroke-width="0.4" stroke-dasharray="1.5 1"/>',
         f'<rect x="{x}" y="{y}" width="{w}" height="10" rx="3" fill="{c}"/>',
         T(x + 4, y + 7.3, name, 6, SANS, "bold", fill="#fff"), T(x + w - 4, y + 7, typ, 4, SANS, anchor="end", fill="#fff"),
         T(x + 4, y + 16, f"Länge {n} Feld{'er' if n > 1 else ''} · Höchsttempo {vmax} ({vmax*50} km/h)", 3.4),
         T(x + 4, y + 21, f"Hält in: {halt}", 3.4),
         T(x + 4, y + 26, "Halt am Bahnsteig: 2 Runden (2 Minuten)", 3.4),
         T(x + 4, y + 34.5, "Tempo:", 3.6, SANS, "bold")]
    for i in range(vmax + 1):
        cx = x + 22 + i * 10
        o.append(f'<circle cx="{cx}" cy="{y+33.3}" r="3.8" fill="#fff" stroke="{c}" stroke-width="0.8"/>')
        o.append(T(cx, y + 34.6, str(i), 3.6, SANS, "bold", "middle"))
    o.append(T(x + 4, y + 43, "Nie schneller als die Strecke erlaubt:", 3.2, SANS, fill="#555"))
    items = [("#d6d6d6", "3"), (KURVE_C, "2"), (TUNNEL_C, "4")]
    for i, (col, v) in enumerate(items):
        xx = x + 4 + i * 17
        o.append(f'<rect x="{xx}" y="{y+46.5}" width="8" height="5" fill="{col}" stroke="#7a7a7a" stroke-width="0.3"/>')
        o.append(T(xx + 10, y + 50.4, v, 3.4, SANS, "bold"))
    o.append(T(x + 55, y + 50.4, "Knoten 2 · ab- 1", 3.2, SANS, fill="#555"))
    return "\n".join(o)


def stellwerkkarte(title, extra=None):
    """A4 quer: Signalregel, Rundenablauf, Funk, Tempo, Uhr (ohne Plättchen)."""
    W, H = 297, 210
    b = [T(12, 16, title, 11, HAND),
         T(12, 22.5, "Das Stellwerk sieht den ganzen Plan, stellt Weichen und Signale – und fährt keinen Zug.", 4.0, SANS, fill="#555")]
    b.append(f'<rect x="12" y="28" width="135" height="44" rx="3" fill="#fdecec" stroke="{COL["rot"]}" stroke-width="0.8"/>')
    b.append(T(16, 36, "Die goldene Regel", 6, HAND, fill=COL["rot"]))
    b.append(lines(16, 42.5, ["Ein Signal wird nur grün, wenn bis zum",
                               "nächsten Signal alles frei ist und kein",
                               "Zug von vorne kommen kann.",
                               "Ist der Zug am Signal vorbei: Stein weg (rot)."], 4.0, 5.6))
    b.append(gruener_stein(136, 36, 5))
    b.append(f'<rect x="152" y="28" width="133" height="44" rx="3" fill="#fafafa" stroke="#ddd" stroke-width="0.5"/>')
    b.append(T(156, 36, "Eine Runde = 1 Minute", 6, HAND))
    b.append(lines(156, 42.5, ["1  Stellwerk: Weichensteine legen, grüne Steine",
                                "   auf Signale legen oder wegnehmen.",
                                "2  Lokführer:innen: Tempo ansagen, alle fahren.",
                                "3  Uhrstein 1 weiter."], 4.0, 5.6))
    b.append(f'<rect x="12" y="78" width="135" height="66" rx="3" fill="#f3f8ff" stroke="#c7d9ef" stroke-width="0.5"/>')
    b.append(T(16, 86, "Funk", 6, HAND))
    b.append(lines(16, 93, [("Lokführer:in",), "«Hier IC 1 in Seedorf Gleis 1, bereit nach Talstadt.»",
                             ("Stellwerk",), "«IC 1, Signal ist grün bis Bergli Gleis 1.»",
                             "«R 2, warten in Bergli Gleis 2, Gegenzug.»",
                             ("Alle",), "«Notbremsung! Notbremsung!»"], 3.7, 5.6))
    b.append(f'<rect x="152" y="78" width="133" height="66" rx="3" fill="#fafafa" stroke="#ddd" stroke-width="0.5"/>')
    b.append(T(156, 86, "Streckentempo (Felder pro Runde)", 6, HAND))
    tl, _ = tempo_legende(158, 95, 3.6, 7.6)
    b.append(tl)
    b.append(T(156, 140, "Gilt für jedes Feld, über das du in dieser Runde fährst.", 3.4, SANS, fill="#555"))
    if extra:
        b.append(extra)
    ux, uy = 12, 160
    b.append(T(ux, uy, "Uhr – nach jeder Runde den Uhrstein 1 Feld weiter", 4.2, SANS, "bold"))
    for i in range(41):
        r_, c_ = divmod(i, 21)
        x, y = ux + c_ * 7.6, uy + 3 + r_ * 9
        b.append(f'<rect x="{x}" y="{y}" width="7" height="8" rx="1" fill="#fff" stroke="#bbb" stroke-width="0.4"/>')
        b.append(T(x + 3.5, y + 5.3, f"{i:02d}" if i % 5 else f"8:{i:02d}", 2.5 if i % 5 else 2.3, SANS,
                   "bold" if i % 5 == 0 else "normal", "middle"))
    return page(W, H, "\n".join(b))


def sim(lim, vmax, start=0, end=None, v0=0):
    """Schnellste Fahrt (Spitze) von start bis end, Tempo ±1, Ankunft mit Tempo ≤1 -> Halt.
    lim[i] = Streckentempo des Feldes i. Gibt Liste der Positionen pro Runde (ohne Start) zurück."""
    from collections import deque
    end = len(lim) - 1 if end is None else end
    q = deque([(start, v0, [])]); seen = set()
    while q:
        p, v, path = q.popleft()
        if p == end and v <= 1 and path:
            return path
        for nv in (v + 1, v, v - 1):
            if nv < 0 or nv > vmax:
                continue
            np_ = p + nv
            if np_ > end or any(lim[i] < nv for i in range(p + 1, np_ + 1)):
                continue
            key = (np_, nv)
            if key in seen:
                continue
            seen.add(key)
            q.append((np_, nv, path + [np_]))
    return None
