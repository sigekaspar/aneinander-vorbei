#!/usr/bin/env python3
"""Schiffswelt · Kacheln und Waben (Druckvorlage 19).
Jede Kachel/Wabe in echter Grösse: 15 cm = 5 Felder zu 3 cm, wie die Strassen-, Zug-Kacheln und -Waben.
Wasser so breit wie im Spiel (Breite 1 = 6 mm). Teile und Zahlen kommen aus den Spieldaten
(node tools/schiffwelt/daten.mjs). Aufruf: python3 tools/schiffwelt/formen.py"""
import json, math, os, subprocess, sys

HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HIER, "..", "bahnwelt"))
from lib import T, SANS, HAND, page, plen, at, ppath, render  # noqa: E402

ROOT = os.path.abspath(os.path.join(HIER, "..", ".."))
D = json.loads(subprocess.run(["node", os.path.join(HIER, "daten.mjs")], capture_output=True, text=True, check=True, cwd=ROOT).stdout)
K = D["K"]
S = 150 / K                 # mm pro Spiel-Einheit
H = math.sqrt(3) / 2
KMH = 5
WASSER, UFER, KAMMER, ROT = "#bfe0f5", "#7fb3d5", "#dff0fa", "#d0302b"
NAMEN = {"gerade": "Kanal", "kurve": "Kanal in der Kurve", "ausweiche": "Ausweichstelle", "fluss": "Fluss", "flusskurve": "Fluss in der Kurve",
         "seekanal": "Seekanal", "see": "See", "meer": "Meer", "hafen": "Hafen", "schleuse": "Schleuse", "doppelschleuse": "Doppelschleuse",
         "abzweig": "Abzweig", "kreuzung": "Kreuzung", "bruecke": "Kanal mit Klappbrücke"}
KURZ = ["Kanal", "Kurve", "Ausw.", "Fluss", "Fl. ⌒", "Seek.", "See", "Meer", "Hafen", "Schl.", "Doppel", "Abzw.", "Kreuz.", "Brücke"]
ART = D["art"]


def wb(b):
    return min(22, 0.8 + 1.7 * b)  # wie wasserBreite in src/engine/kanalform.js


def umriss(form):
    if form == "waben":
        r = K / 2 / H
        return [(r * math.cos(math.pi / 3 * k + math.pi / 6), r * math.sin(math.pi / 3 * k + math.pi / 6)) for k in range(6)]
    return [(-K / 2, -K / 2), (K / 2, -K / 2), (K / 2, K / 2), (-K / 2, K / 2)]


def quer(pts, s, r, farbe="#fff", w=0.35):
    (x, y), (dx, dy) = at(pts, s)
    nx, ny = -dy, dx
    return f'<line x1="{x+nx*r:.2f}" y1="{y+ny*r:.2f}" x2="{x-nx*r:.2f}" y2="{y-ny*r:.2f}" stroke="{farbe}" stroke-width="{w}"/>'


def zahl(x, y, b):
    return (f'<circle cx="{x:.2f}" cy="{y:.2f}" r="1.5" fill="#fff" stroke="#3a78a8" stroke-width="0.12"/>'
            + T(x, y + 0.65, str(b), 1.8, SANS, "bold", "middle", fill="#3a78a8"))


def teil_svg(t):
    o = []
    for k in t["knoten"]:
        o.append(f'<circle cx="{k["pos"][0]:.2f}" cy="{k["pos"][1]:.2f}" r="{wb(k["b"])/2+0.6:.2f}" fill="{UFER}"/>')
    for w in t["wege"]:
        b = wb(w["b"])
        cap = "square" if w["art"] == "hafen" else "butt"
        if w["art"] == "kammer":
            o.append(f'<path d="{ppath(w["pts"])}" fill="none" stroke="#8c8c8c" stroke-width="{b+3:.2f}"/>')
        else:
            o.append(f'<path d="{ppath(w["pts"])}" fill="none" stroke="{UFER}" stroke-width="{b+1.2:.2f}" stroke-linecap="{cap}"/>')
    for k in t["knoten"]:
        o.append(f'<circle cx="{k["pos"][0]:.2f}" cy="{k["pos"][1]:.2f}" r="{wb(k["b"])/2:.2f}" fill="{WASSER}"/>')
    for w in t["wege"]:
        b, pts = wb(w["b"]), w["pts"]
        cap = "square" if w["art"] == "hafen" else "butt"
        o.append(f'<path d="{ppath(pts)}" fill="none" stroke="{KAMMER if w["art"] == "kammer" else WASSER}" stroke-width="{b:.2f}" stroke-linecap="{cap}"/>')
        L = plen(pts)
        for k in range(1, w["n"]):
            o.append(quer(pts, L * k / w["n"], b / 2))
        if w["art"] == "kammer":
            # Tor-Steine und «oben/unten» auf der Aussenseite (bei der Doppelschleuse weg von der anderen Kammer)
            (mx, my), (mdx, mdy) = at(pts, L / 2)
            aus = -1 if (-mdy * mx + mdx * my) < -0.5 else 1
            for s, e in ((0.01, "a"), (L - 0.01, "b")):
                o.append(quer(pts, s, b / 2 + 0.6, ROT, 1.2))
                (x, y), (dx, dy) = at(pts, s)
                inn = 1 if e == "a" else -1
                # Kreis für den Tor-Stein (offen/zu) und «unten»/«oben»
                cx, cy = x + dx * inn * 3.2 - dy * aus * (b / 2 + 3.2), y + dy * inn * 3.2 + dx * aus * (b / 2 + 3.2)
                o.append(f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="1.6" fill="#fff" stroke="{ROT}" stroke-width="0.15"/>')
                lab = "unten" if w["unten"] == e else "oben"
                o.append(T(x + dx * inn * 7 - dy * aus * (b / 2 + 3.2), y + dy * inn * 7 + dx * aus * (b / 2 + 3.2) + 0.4, lab, 1.2, SANS, "normal", "middle", fill="#2a6a96"))
        if w["strom"]:
            a, z = (pts[0], pts[-1]) if w["strom"] == "b" else (pts[-1], pts[0])
            m = at(pts, L / 2)[0]
            dx, dy = z[0] - a[0], z[1] - a[1]
            l = math.hypot(dx, dy) or 1
            ux, uy = dx / l, dy / l
            px, py = m[0] + uy * (b / 2 + 4), m[1] - ux * (b / 2 + 4)
            o.append(f'<path d="M{px-ux*4:.2f},{py-uy*4:.2f} L{px+ux*4:.2f},{py+uy*4:.2f} M{px+ux*1.5-uy*1.5:.2f},{py+uy*1.5+ux*1.5:.2f} '
                     f'L{px+ux*4:.2f},{py+uy*4:.2f} L{px+ux*1.5+uy*1.5:.2f},{py+uy*1.5-ux*1.5:.2f}" stroke="#3a78a8" stroke-width="0.5" fill="none"/>')
    # Breite als Zahl im Kreis (einmal pro Wasser, nicht bei Kammern)
    gesehen = set()
    for w in t["wege"]:
        if w["art"] == "kammer" or (w["b"], w["art"]) in gesehen:
            continue
        gesehen.add((w["b"], w["art"]))
        (x, y), (dx, dy) = at(w["pts"], plen(w["pts"]) * 0.3)
        o.append(zahl(x - dy * (wb(w["b"]) / 2 + 2.2), y + dx * (wb(w["b"]) / 2 + 2.2), w["b"]))
    if t["id"] == "bruecke":
        # Strasse quer über den Kanal, zwei Brückenklappen (Stein darauf = zu, Autos fahren; weg = offen, Schiffe fahren)
        o.append(f'<rect x="-6" y="{-K/2}" width="12" height="{K}" fill="#e6e6e6" opacity="0.75"/>'
                 f'<line x1="-6" y1="{-K/2}" x2="-6" y2="{K/2}" stroke="#555" stroke-width="0.3"/><line x1="6" y1="{-K/2}" x2="6" y2="{K/2}" stroke="#555" stroke-width="0.3"/>')
        for y in (-3.7, 0.2):
            o.append(f'<rect x="-6" y="{y}" width="12" height="3.5" fill="#fff" stroke="#1d1d1d" stroke-width="0.3"/>')
        o.append(f'<circle cx="11" cy="-9" r="1.6" fill="#fff" stroke="{ROT}" stroke-width="0.15"/>' + T(11, -5.6, "zu", 1.2, SANS, "normal", "middle", fill="#2a6a96"))
    return "".join(o)


def info(t):
    ws = [w for w in t["wege"] if w["art"] != "kammer"]
    if any(w["art"] == "kammer" for w in t["wege"]):
        n = sum(1 for w in t["wege"] if w["art"] == "kammer")
        kb = t["wege"][0]["b"]
        return f"{'Zwei Kammern' if n == 2 else 'Kammer'} 5 Felder lang, {kb} breit · hinein höchstens 2 ({2*KMH} km/h) · Wasser wechseln 2 Min."
    if t["id"] == "bruecke":
        return "5 Felder · Breite 3 · hohe Schiffe nur bei offener Brücke · Stein im Kreis = zu (Autos fahren)"
    if t["id"] == "hafen":
        return f"4 Felder Wasser, dann der Hafen (Breite 12, Höchsttempo 2 = {2*KMH} km/h) · Name hineinschreiben"
    w = ws[0]
    txt = f"5 Felder · Breite {w['b']} · Höchsttempo {w['lim']} ({w['lim']*KMH} km/h)"
    if t["knoten"]:
        txt = f"2 Felder pro Arm + Mitte (Breite {t['knoten'][0]['b']}) · Breite {w['b']} · Höchsttempo {w['lim']}"
    if w["strom"]:
        txt += f" · gegen die Strömung 2 langsamer"
    return txt


def fuss(nr, txt):
    return (T(15, 287, f"Aneinander vorbei · 19 Schiffswelt · {txt}", 3, SANS, fill="#888") +
            '<line x1="110" y1="285.5" x2="200" y2="285.5" stroke="#1d1d1d" stroke-width="0.5"/>'
            '<line x1="110" y1="284" x2="110" y2="287" stroke="#1d1d1d" stroke-width="0.5"/><line x1="200" y1="284" x2="200" y2="287" stroke="#1d1d1d" stroke-width="0.5"/>'
            + T(155, 289.8, "9 cm – bitte nachmessen", 2.6, SANS, anchor="middle", fill="#888") + T(200, 281.5, str(nr), 3.6, SANS, anchor="end"))


def kachelseite(form, t, nr):
    cx, cy = 105, 152
    pts = " ".join(f"{cx+x*S:.2f},{cy+y*S:.2f}" for x, y in umriss(form))
    rand = K / 2 / (H if form == "waben" else 1) * S
    b = [T(15, 20, f"{'Kachel' if form == 'kachel' else 'Wabe'} · {NAMEN[t['id']]}", 9, HAND),
         T(15, 27, info(t), 3.6, SANS, fill="#555"),
         f'<polygon points="{pts}" fill="#fbfaf4" stroke="#999" stroke-width="0.35" stroke-dasharray="2 1.4"/>',
         f'<g transform="translate({cx},{cy}) scale({S})">{teil_svg(t)}</g>',
         T(cx, cy + rand + 8, "✂ Gestrichelt ausschneiden. Weisse Striche quer über das Wasser = Felder (3 cm). Zahl im Kreis = Breite.", 3.1, SANS, anchor="middle", fill="#888")]
    if t["id"] in ("hafen", "schleuse", "doppelschleuse"):
        b.append(T(cx, cy - rand - 5, ("Hafen" if t["id"] == "hafen" else "Schleuse") + ": ____________________", 4, SANS, anchor="middle"))
    b.append(fuss(nr, f"{'Kachel' if form == 'kachel' else 'Wabe'} {NAMEN[t['id']]}"))
    return page(210, 297, "\n".join(b))


def uebersicht():
    b = [T(15, 22, "Schiffswelt in Kacheln und Waben", 12, HAND),
         T(15, 30, "Wie die Strassen- und Zug-Kacheln: 1 Kachel oder Wabe = 15 cm = 5 Felder zu 3 cm.", 3.8, SANS, fill="#555"),
         T(15, 35, "1 Feld pro Runde = 5 km/h. 1 Runde = 1 Minute.", 3.8, SANS, fill="#555")]
    y = 46
    regeln = [
        ("Tempo", "Tempo = Felder pro Runde. Schneller werden höchstens 4 pro Runde, bremsen jederzeit bis 0. Wendige Boote (Paddelboot, Kontrollschiff) sofort jedes Tempo."),
        ("Breite", "Alle Schiffe in einem Feld zusammen dürfen nicht breiter sein als das Feld (Zahl im Kreis). Kanal 3, Ausweichstelle 4, Fluss und Seekanal 4, See 8, Meer und Hafen 12."),
        ("Länge", "Ein Schiff belegt so viele Felder hintereinander, wie es lang ist. In die Kammer (5 Felder) passt es nur, wenn genug Platz ist."),
        ("Höchsttempo", "Hafen 2, in die Kammer 2, vor und hinter der Kammer 4, Vorhafen 6, Kanal und Seekanal 8, Fluss 10 (gegen die Strömung 8), See 10, Meer 12."),
        ("Schleuse", "Ein Tor geht nur auf, wenn das Wasser auf seiner Seite steht. Wasser wechseln nur mit beiden Toren zu, dauert 2 Minuten. Bedienen kann nur ein Kontrollschiff direkt vor oder hinter der Kammer."),
        ("Doppelschleuse", "Zwei Kammern nebeneinander, beide von beiden Seiten. Ein Schiff fährt in die Kammer, deren Tor auf seiner Seite offen ist."),
        ("Kontrollschiff", "Fährt nie durch die Kammer, sondern über die Bootsrampe neben der Schleuse (1 Runde)."),
        ("Abzweig, Kreuzung", "In der Mitte ist ein grosses Feld (Breite 4). Die Arme haben je 2 Felder."),
    ]
    for k, v in regeln:
        b.append(T(15, y, k, 4.2, SANS, "bold"))
        words, line, yy = v.split(), "", y
        for wd in words:
            if len(line) + len(wd) > 78:
                b.append(T(55, yy, line, 3.7)); yy += 5; line = ""
            line += ("" if not line else " ") + wd
        b.append(T(55, yy, line, 3.7))
        y = yy + 8
    y += 4
    b.append(T(15, y, "Was in dieser Vorlage ist", 7, HAND)); y += 7
    n = len(D["teile"]["kachel"])
    b.append(T(15, y, f"Seite 2: Teile pro Level · Seite 3: Schiffe zum Ausschneiden", 3.8)); y += 6
    b.append(T(15, y, f"Seiten 4–{3+n}: Kacheln · Seiten {4+n}–{3+2*n}: Waben.", 3.8)); y += 6
    b.append(T(15, y, "Die Strecke («hin und her») baut ihr mit den Kacheln.", 3.8)); y += 6
    b.append(T(15, y, "In 100 % drucken, nicht an die Seite anpassen.", 3.8)); y += 6
    b.append(T(15, y, "Tore: ein roter Stein im Kreis = zu, kein Stein = offen.", 3.8)); y += 6
    b.append(T(15, y, "Wasserstand der Kammer mit einem hellen (unten) oder dunklen (oben) Stein anzeigen.", 3.8))
    b.append(fuss(1, "Übersicht"))
    return page(210, 297, "\n".join(b))


def liste():
    b = [T(15, 22, "So viele Teile braucht ihr", 12, HAND),
         T(15, 30, "Für jedes Level aus dem Spiel. «Ausw.» = Ausweichstelle, «Seek.» = Seekanal.", 4, SANS, fill="#555")]
    ids = [t["id"] for t in D["teile"]["kachel"]]
    CX = lambda i: 76 + i * 9.4
    y = 42
    b.append(T(15, y, "Level", 3.6, SANS, "bold"))
    for i, k in enumerate(KURZ):
        b.append(T(CX(i), y, k, 2.4, SANS, "bold", "middle"))
    form0 = None
    for lv in D["levels"]:
        y += 6
        if lv["form"] != form0:
            form0 = lv["form"]
            y += 3
            b.append(T(15, y, {"strecke": "Strecke (mit Kacheln)", "kachel": "Kachel", "waben": "Waben"}[form0], 5.2, HAND)); y += 6
        b.append(T(15, y, lv["name"].split(": ", 1)[1], 3.5))
        for i, c in enumerate(ids):
            v = lv["n"].get(c, 0)
            b.append(T(CX(i), y, str(v), 3.4, SANS, "bold", "middle") if v else T(CX(i), y, "·", 3.4, SANS, "normal", "middle", fill="#bbb"))
        b.append(f'<line x1="15" y1="{y+2}" x2="196" y2="{y+2}" stroke="#eee" stroke-width="0.3"/>')
    y += 10
    b.append(T(15, y, "Schiffe in den Levels", 7, HAND)); y += 2
    for lv in D["levels"]:
        y += 4.0
        if y > 278:
            break
        b.append(T(15, y, lv["name"] + ": " + " · ".join(lv["schiffe"]), 2.7, SANS, fill="#444"))
    b.append(fuss(2, "Teile pro Level"))
    return page(210, 297, "\n".join(b))


FARBEN = ["#c0392b", "#2f6fb2", "#2a9d5b", "#8e5a2b", "#7b4fa0", "#d4880f", "#16808a", "#a0306a", "#555555", "#3b7d3b", "#e67e22"]


def schiffe():
    b = [T(15, 22, "Schiffe zum Ausschneiden", 12, HAND),
         T(15, 30, "In echter Grösse: Länge in Feldern zu 3 cm, Breite 1 = 6 mm. Ausschneiden und auf Karton kleben.", 3.8, SANS, fill="#555")]
    y = 42
    for i, (k, t) in enumerate(D["typ"].items()):
        c = FARBEN[i % len(FARBEN)]
        L, B = t["l"] * 30, t["b"] * 6
        b.append(f'<rect x="15" y="{y}" width="{L:.1f}" height="{B:.1f}" rx="{min(B/2, 3):.1f}" fill="{c}" opacity="0.85" stroke="#333" stroke-width="0.3"/>')
        for q in range(1, t["l"]):
            b.append(f'<line x1="{15+q*30}" y1="{y}" x2="{15+q*30}" y2="{y+B:.1f}" stroke="#fff" stroke-width="0.3" stroke-dasharray="1 1"/>')
        x = 15 + L + 4
        b.append(T(x, y + 3.6, f"{t['name']}", 4, SANS, "bold"))
        b.append(T(x, y + 8, f"Breite {t['b']} · Länge {t['l']} · bis {t['v']} pro Runde ({t['v']*KMH} km/h){' · wendig' if t.get('wendig') else ''}", 3.2, SANS, fill="#555"))
        y += max(B, 10) + 3.5
    b.append(fuss(3, "Schiffe"))
    return page(210, 297, "\n".join(b))


if __name__ == "__main__":
    seiten = [("sw-1", uebersicht()), ("sw-2", liste()), ("sw-3", schiffe())]
    nr = 4
    for form in ("kachel", "waben"):
        for t in D["teile"][form]:
            seiten.append((f"sw-{nr:02d}-{form}-{t['id']}", kachelseite(form, t, nr)))
            nr += 1
    os.makedirs(os.path.join(HIER, "out"), exist_ok=True)
    render(seiten, os.path.join(HIER, "out", "Schiffswelt - Kacheln und Waben.pdf"))
    print("ok", len(seiten), "Seiten")
