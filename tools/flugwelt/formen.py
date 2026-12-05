#!/usr/bin/env python3
"""Flugwelt · Kacheln und Waben (Druckvorlage 20).
Jede Kachel/Wabe in echter Grösse: 15 cm = 5 Felder zu 3 cm, wie die Strassen-, Zug- und Schiff-Kacheln und -Waben.
Gezeichnet wie die Pläne der Flugwelt (tools/flugwelt/gen.py). Teile und Zahlen kommen aus den Spieldaten
(node tools/flugwelt/formen-daten.mjs). Aufruf: python3 tools/flugwelt/formen.py
Flugzeuge, Schlepper und Freigabe-Karten zum Ausschneiden sind im Spielheft (Druckvorlage 16)."""
import json, math, os, shutil, subprocess, sys

HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
sys.path.insert(0, os.path.join(HIER, "..", "bahnwelt"))
import gen  # noqa: E402
from lib import T, SANS, HAND, page  # noqa: E402

ROOT = os.path.abspath(os.path.join(HIER, "..", ".."))
D = json.loads(subprocess.run(["node", os.path.join(HIER, "formen-daten.mjs")], capture_output=True, text=True, check=True, cwd=ROOT).stdout)
K = D["K"]
H = math.sqrt(3) / 2
KURZ = {"strecke": "Str.", "zweispurig": "2-sp.", "kurve": "Kurve", "abzweig": "Abzw.", "kreuzung": "Kreuz.", "stern": "Kr. ⟋", "ypsilon": "Y",
        "ort": "Ein/Aus", "sprung": "Sprung", "platz": "H", "piste": "Piste", "pistenende": "P.-Ende", "kurzpiste": "Kurz-P.",
        "rollweg": "Rollw.", "rollkurve": "R. ⌒", "rollkreuzung": "R. Abzw.", "vorfeld": "Vorf.", "vorfeldecke": "V. Ecke",
        "vorfeldkurve": "V. ⌒", "vorfeldabzweig": "V. Abzw.", "gate": "Gate"}
INFO = {
    "strecke": "5 Felder in der Luft · 1 Feld pro Runde = 100 km/h · einspurig: kein Gegenverkehr",
    "zweispurig": "5 Felder · eine Spur pro Richtung, hier gibt es nie Gegenverkehr",
    "kurve": "5 Felder in der Luft · in der Kurve gleich schnell wie geradeaus",
    "abzweig": "Mitte = 1 Feld, jeder Arm 2 Felder · hier wählt man die nächste Strecke",
    "kreuzung": "Mitte = 1 Feld, jeder Arm 2 Felder · hier wählt man die nächste Strecke",
    "stern": "Mitte = 1 Feld, jeder Arm 2 Felder",
    "ypsilon": "Mitte = 1 Feld, jeder Arm 2 Felder",
    "ort": "Ein- und Ausflug am Rand der Karte: 5 Felder, der Ort steht am äussersten Feld · Name hineinschreiben",
    "sprung": "Fallschirmspringer: über dem Sprungplatz eine Schlaufe (1 Minute), dann zurück · nur Kleinflugzeuge",
    "platz": "Platz H für Helikopter und Zeppelin: starten und landen ohne Schlepper und ohne Freigabe",
    "piste": "5 Felder Piste · 2 Kacheln (10 Felder): Landen bis 400 km/h, grosse Flugzeuge heben bei 140 ab",
    "pistenende": "Pistenende: aussen die Luft, an der Seite der Rollweg zum Vorfeld (2 Felder) · gestrichelt: breit für A380 und Antonov",
    "kurzpiste": "Kurze Piste: 5 Felder, nur für Kleinflugzeuge (abheben bei 100, landen bis 200) · zwei kurze Rollwege zur Seite",
    "rollweg": "5 Felder Rollweg · rollen höchstens 40 km/h (1 Strich = 3 mm = 10 km/h) · gestrichelt: breit für A380 und Antonov",
    "rollkurve": "5 Felder Rollweg in der Kurve · gestrichelt: breit",
    "rollkreuzung": "Mitte = 1 Feld, jeder Arm 2 Felder · gestrichelt: breit",
    "vorfeld": "Vorfeld (schraffiert): hier zieht der Schlepper, bis 50 km/h · in der Mitte ein Gate",
    "vorfeldecke": "Vorfeld um die Ecke, mit Gate",
    "vorfeldkurve": "Vorfeld in der Kurve, mit Gate",
    "vorfeldabzweig": "Vorfeld mit drei Armen, mit Gate",
    "gate": "3 Felder Vorfeld und ein Gate am Ende · gestrichelt: grosses Gate für A380 und Antonov",
}


def umriss(form, cx, cy):
    if form == "waben":
        r = K / 2 / H
        return [(cx + r * math.cos(math.pi / 3 * k + math.pi / 6), cy + r * math.sin(math.pi / 3 * k + math.pi / 6)) for k in range(6)]
    return [(cx - K / 2, cy - K / 2), (cx + K / 2, cy - K / 2), (cx + K / 2, cy + K / 2), (cx - K / 2, cy + K / 2)]


def teil_svg(form, t, nid):
    """Das Teil wie auf den Plänen zeichnen (Koordinaten in mm), an der Kachel/Wabe abgeschnitten."""
    gen.NETZE[nid] = {**t, "deco": {}}
    W = t["size"][0]
    poly = " ".join(f"{x:.2f},{y:.2f}" for x, y in umriss(form, W / 2, W / 2))
    o = [f'<clipPath id="c{nid}"><polygon points="{poly}"/></clipPath>', f'<g clip-path="url(#c{nid})">', gen.netz(nid)]
    # breit / gross gestrichelt
    for w in t["wege"].values():
        if w["art"] == "rollweg":
            for off in (8.4, -8.4):
                o.append(f'<path d="{gen.ppath(gen.offset_pts(w["pts"], off))}" fill="none" stroke="#555" stroke-width="0.35" stroke-dasharray="1.6 1.2"/>')
        if w["art"] == "gate":
            (x, y), (dx, dy) = gen.at(w["pts"], gen.plen(w["pts"]) / 2)
            for off in (19, -19):
                o.append(f'<path d="{gen.ppath(gen.offset_pts(w["pts"], off))}" fill="none" stroke="#555" stroke-width="0.35" stroke-dasharray="1.6 1.2"/>')
    o.append("</g>")
    o.append(f'<polygon points="{poly}" fill="none" stroke="#999" stroke-width="0.35" stroke-dasharray="2 1.4"/>')
    return "\n".join(o)


def fuss(nr, txt):
    return (T(15, 287, f"Aneinander vorbei · 20 Flugwelt · {txt}", 3, SANS, fill="#888") +
            '<line x1="110" y1="285.5" x2="200" y2="285.5" stroke="#1d1d1d" stroke-width="0.5"/>'
            '<line x1="110" y1="284" x2="110" y2="287" stroke="#1d1d1d" stroke-width="0.5"/><line x1="200" y1="284" x2="200" y2="287" stroke="#1d1d1d" stroke-width="0.5"/>'
            + T(155, 289.8, "9 cm – bitte nachmessen", 2.6, SANS, anchor="middle", fill="#888") + T(200, 281.5, str(nr), 3.6, SANS, anchor="end"))


def kachelseite(form, t, nr):
    W = t["size"][0]
    cx, cy = 105, 154
    rand = K / 2 / (H if form == "waben" else 1)
    wort = "Kachel" if form == "kachel" else "Wabe"
    b = [T(15, 20, f"{wort} · {t['name']}", 9, HAND),
         T(15, 27, INFO.get(t["id"], ""), 3.4, SANS, fill="#555"),
         f'<g transform="translate({cx - W / 2:.2f},{cy - W / 2:.2f})">{teil_svg(form, t, f"{form}-{t["id"]}")}</g>',
         T(cx, cy + rand + 8, "✂ Gestrichelt ausschneiden. Weisse Striche = Felder (3 cm), kleine Striche am Boden = 10 km/h.", 3.1, SANS, anchor="middle", fill="#888")]
    if t["art"] in ("ort", "piste", "pistenende", "kurzpiste", "vorfeld", "gate"):
        lab = {"ort": "Ort", "vorfeld": "Flughafen", "gate": "Flughafen"}.get(t["art"], "Piste")
        b.append(T(cx, cy - rand - 4, f"{lab}: ____________________", 4, SANS, anchor="middle"))
    b.append(fuss(nr, f"{wort} {t['name']}"))
    return page(210, 297, "\n".join(b))


def absatz(b, x, y, text, n=80, size=3.7, lh=5):
    for z in gen.wrap(text, n):
        b.append(T(x, y, z, size))
        y += lh
    return y


def uebersicht(nk, nw):
    b = [T(15, 22, "Flugwelt in Kacheln und Waben", 12, HAND),
         T(15, 30, "Wie die Strassen-, Zug- und Schiff-Kacheln: 1 Kachel oder Wabe = 15 cm = 5 Felder zu 3 cm.", 3.8, SANS, fill="#555"),
         T(15, 35, "In der Luft: 1 Feld pro Runde = 100 km/h. Am Boden: 1 Strich (3 mm) pro Runde = 10 km/h. 1 Runde = 1 Minute.", 3.8, SANS, fill="#555")]
    y = 46
    regeln = [
        ("Flughafen", "Alle Boden-Teile, die zusammenhängen, sind ein Flughafen mit eigenem Tower. Namen auf das Vorfeld schreiben, die Gates heissen A, B, D, E …"),
        ("Piste", "Pistenende – Piste – Pistenende in einer Reihe. 2 Kacheln (10 Felder) reichen für grosse Flugzeuge: abheben bei 140, landen bis 400 km/h. Man fährt an einem Ende hinein und am anderen hinaus."),
        ("Kurze Piste", "Eine Kachel, nur für Kleinflugzeuge (abheben bei 100, landen bis 200). Gut für Fallschirmspringer."),
        ("Rollen", "Vom Gate zieht der Schlepper (schraffiert, bis 50 km/h). Danach rollt das Flugzeug selbst: 0 – 20 – 40 km/h. Breite Rollwege (gestrichelt) für A380 und Antonov."),
        ("Fliegen", "Tempo in 100er-Schritten. Strecken von Kreuzung zu Kreuzung, einspurig ohne Gegenverkehr. Wer nicht weiter kann, kreist in der Warteschlaufe (2 Minuten)."),
        ("Tower", "Gibt Start- und Landefreigaben. Die Route wählt jedes Flugzeug selbst, Teilstrecke für Teilstrecke."),
        ("Alle Regeln", "stehen im Spielheft Flugwelt (Druckvorlage 16). Dort sind auch die Flugzeuge, Schlepper und Freigabe-Karten zum Ausschneiden."),
    ]
    for k, v in regeln:
        b.append(T(15, y, k, 4.2, SANS, "bold"))
        y = absatz(b, 52, y, v, 78) + 3
    y += 4
    b.append(T(15, y, "Was in dieser Vorlage ist", 7, HAND)); y += 7
    for z in ["Seite 2: Teile und Flugzeuge pro Level.",
              f"Seiten 3–{2 + nk}: Kacheln · Seiten {3 + nk}–{2 + nk + nw}: Waben.",
              "Die Strecke («hin und her») baut ihr mit den Kacheln: alles in einer Reihe, Flughäfen darunter.",
              "In 100 % drucken, nicht an die Seite anpassen.",
              "Jedes Teil kann man drehen. Pistenende, kurze Piste und Abzweige auch umdrehen (gespiegelt) –",
              "dafür das Teil ein zweites Mal ausdrucken und spiegelverkehrt anmalen, oder auf die Rückseite durchpausen."]:
        b.append(T(15, y, z, 3.8)); y += 6
    b.append(fuss(1, "Übersicht"))
    return page(210, 297, "\n".join(b))


def liste():
    b = [T(15, 22, "So viele Teile braucht ihr", 12, HAND),
         T(15, 30, "Für jedes Level aus dem Spiel. Strecke und Kachel mit den Kacheln, Waben mit den Waben.", 4, SANS, fill="#555")]
    ids = list(dict.fromkeys([t["id"] for t in D["teile"]["waben"]] + [t["id"] for t in D["teile"]["kachel"]]))
    ids = [i for i in ids if any(lv["n"].get(i) for lv in D["levels"])]
    CX = lambda i: 70 + i * (126 / max(1, len(ids) - 1))
    y = 42
    b.append(T(15, y, "Level", 3.6, SANS, "bold"))
    for i, k in enumerate(ids):
        b.append(T(CX(i), y, KURZ.get(k, k), 2.2, SANS, "bold", "middle"))
    form0 = None
    for lv in D["levels"]:
        y += 5.5
        if lv["form"] != form0:
            form0 = lv["form"]
            y += 3
            b.append(T(15, y, {"strecke": "Strecke (mit Kacheln)", "kachel": "Kachel", "waben": "Waben"}[form0], 5.2, HAND)); y += 6
        b.append(T(15, y, lv["name"].split(": ", 1)[1], 3.3))
        for i, c in enumerate(ids):
            v = lv["n"].get(c, 0)
            b.append(T(CX(i), y, str(v), 3.3, SANS, "bold", "middle") if v else T(CX(i), y, "·", 3.3, SANS, "normal", "middle", fill="#bbb"))
        b.append(f'<line x1="15" y1="{y+2}" x2="196" y2="{y+2}" stroke="#eee" stroke-width="0.3"/>')
    y += 9
    b.append(T(15, y, "Flugzeuge in den Levels", 7, HAND)); y += 1
    for lv in D["levels"]:
        y += 4.2
        b.append(T(15, y, lv["name"], 2.7, SANS, "bold", fill="#333"))
        for f in lv["flugzeuge"]:
            y += 3.4
            b.append(T(19, y, f, 2.5, SANS, fill="#444"))
    b.append(fuss(2, "Teile pro Level"))
    return page(210, 297, "\n".join(b))


if __name__ == "__main__":
    seiten = [("fw-01", None), ("fw-02", liste())]
    nr = 3
    for form in ("kachel", "waben"):
        for t in D["teile"][form]:
            seiten.append((f"fw-{nr:02d}-{form}-{t['id']}", kachelseite(form, t, nr)))
            nr += 1
    seiten[0] = ("fw-01", uebersicht(len(D["teile"]["kachel"]), len(D["teile"]["waben"])))
    tmp = os.path.join(HIER, "svg-formen")
    os.makedirs(tmp, exist_ok=True)
    pdfs = []
    for name, svg in seiten:
        p = os.path.join(tmp, name + ".svg")
        open(p, "w").write(svg)
        subprocess.run(["rsvg-convert", "-f", "pdf", "-o", p[:-4] + ".pdf", p], check=True)
        pdfs.append(p[:-4] + ".pdf")
    out = os.path.join(ROOT, "Druckvorlagen", "20 Flugwelt Kacheln und Waben.pdf")
    subprocess.run(["qpdf", "--empty", "--pages", *pdfs, "--", out], check=True)
    shutil.rmtree(tmp)
    print("ok", len(seiten), "Seiten →", out)
