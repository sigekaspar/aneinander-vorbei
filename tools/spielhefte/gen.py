#!/usr/bin/env python3
"""Spielhefte Schiene und Wasser (A4): «21 Spielheft Schiene.pdf» und «22 Spielheft Wasser.pdf».
   Regeln zum Selberlesen, Züge/Schiffe zum Ausschneiden und die 5 Levels pro Form (Normal, Kachel, Wabe)
   mit Plan, Geschichte und Fahrplan – dieselbe Auswahl wie im Spiel (src/levels/auswahl.js).
   Die Kacheln und Waben zum Bauen sind in den Druckvorlagen 18 (Schiene) und 19 (Wasser).
   Aufruf: python3 tools/spielhefte/gen.py   (braucht node, rsvg-convert, qpdf, Patrick Hand, Atkinson Hyperlegible)"""
import json, math, os, subprocess, sys

HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HIER, "..", "bahnwelt"))
from lib import T, lines, page, ppath, HAND, SANS  # noqa: E402

ROOT = os.path.abspath(os.path.join(HIER, "..", ".."))
D = json.loads(subprocess.run(["node", os.path.join(HIER, "export.mjs")], capture_output=True, text=True, check=True, cwd=ROOT).stdout)
FORMTEXT = {"strecke": "Normal: eine Strecke hin und her", "kachel": "Kachel: Quadrate", "waben": "Wabe: Sechsecke"}
BLAU, ROT, GRAU = "#2f6fd1", "#d8343a", "#555"
XCOL = ["#d8343a", "#2f6fd1", "#2e9d5b", "#8a5a2b", "#7b62c9", "#e0662e", "#1f9bb0", "#c4569b"]


def fmt(m):
    return f"{m // 60}:{m % 60:02d}"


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


def kopf(t, sub=None):
    o = [T(15, 20, t, 12, HAND)]
    if sub:
        o.append(T(15, 27, sub, 4.2, SANS, fill=GRAU))
    return o


def fuss(b, nr, txt):
    b.append(T(15, 289, f"Aneinander vorbei · {nr} · {txt}", 3, SANS, fill="#888"))


def sections(b, y, secs, size=4.0, lh=5.3, gap=4.5, breite=96):
    for head, rows in secs:
        b.append(T(15, y, head, 6.3, HAND))
        zeilen = [z for r in rows for z in (wrap(r, breite) if not isinstance(r, tuple) else [r])]
        b.append(lines(15, y + 6.3, zeilen, size, lh))
        y += 6.3 + len(zeilen) * lh + gap
    return y


def kasten(b, y, titel, rows, farbe, hg):
    h = 12 + len(rows) * 5.4
    b.append(f'<rect x="15" y="{y}" width="180" height="{h}" rx="3" fill="{hg}" stroke="{farbe}" stroke-width="0.8"/>')
    b.append(T(20, y + 8, titel, 6, HAND, fill=farbe))
    b.append(lines(20, y + 14.5, rows, 4.2, 5.4))
    return y + h + 8


# ---------- Plan eines Levels (verkleinert) ----------
def masse(lv, wmax, hmax):
    pts = [p for w in lv["wege"] for p in w["pts"]] + [(n[1], n[2]) for n in lv["namen"]]
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    w, h = max(xs) - min(xs) + 28, max(ys) - min(ys) + 20
    return h * min(wmax / w, hmax / h, 0.75) + 4


def plan(b, x0, y0, wmax, hmax, lv, wasser):
    pts = [p for w in lv["wege"] for p in w["pts"]] + [(n[1], n[2]) for n in lv["namen"]]
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    mx, my = min(xs) - 14, min(ys) - 12
    w, h = max(xs) + 14 - mx, max(ys) + 8 - my
    s = min(wmax / w, hmax / h, 0.75)
    ox, oy = x0 + (wmax - w * s) / 2, y0
    P = lambda p: (ox + (p[0] - mx) * s, oy + (p[1] - my) * s)  # noqa: E731
    b.append(f'<rect x="{x0}" y="{y0-2}" width="{wmax}" height="{h*s+4:.2f}" rx="2" fill="{"#f3f9fd" if wasser else "#f7f5ef"}"/>')
    if wasser:
        A = D["artKanal"]
        for wg in sorted(lv["wege"], key=lambda q: -A.get(q["art"], {"b": 3})["b"]):
            br = min(22, 0.8 + 1.7 * A.get(wg["art"], {"b": 3})["b"]) * s
            col = "#d6ecfa" if wg["art"] in ("hafen", "meer") else "#bfe0f5"
            b.append(f'<path d="{ppath([P(p) for p in wg["pts"]])}" stroke="#7fb3d5" stroke-width="{br+0.6:.2f}" fill="none" stroke-linecap="round"/>')
            b.append(f'<path d="{ppath([P(p) for p in wg["pts"]])}" stroke="{col}" stroke-width="{br:.2f}" fill="none" stroke-linecap="round"/>')
        for wg in lv["wege"]:
            if wg["art"] == "kammer":
                a, e = P(wg["pts"][0]), P(wg["pts"][-1])
                b.append(f'<path d="{ppath([a, e])}" stroke="#4a7fa6" stroke-width="{0.8 + 1.7 * 2 * s:.2f}" fill="none" stroke-dasharray="1.2 0.8"/>')
                for q in (a, e):
                    b.append(f'<circle cx="{q[0]:.2f}" cy="{q[1]:.2f}" r="1" fill="{ROT}"/>')
    else:
        for wg in lv["wege"]:
            d = ppath([P(p) for p in wg["pts"]])
            if wg["art"] == "bahnhof":
                b.append(f'<path d="{d}" stroke="#efe3b8" stroke-width="4" fill="none"/>')
            b.append(f'<path d="{d}" stroke="{"#444" if wg["tunnel"] else "#8a8a8a"}" stroke-width="1.1" fill="none"'
                     f'{" stroke-dasharray=\"2 1\"" if wg["tunnel"] else ""}/>')
    for n in lv["namen"]:
        x, y = P((n[1], n[2]))
        b.append(T(x, y, n[0], 3.2, SANS, "bold", "middle", "#333"))
    return y0 + h * s + 4


def levelseiten(welt, nr, titel, kopfzeile, zeile):
    seiten, b, y = [], None, 0

    def neu(sub):
        nonlocal b, y
        if b:
            fuss(b, nr, titel)
            seiten.append(page(210, 297, "\n".join(b)))
        b = kopf("Levels", sub)
        y = 38
    neu("5 Levels pro Form, wie im Spiel. Alle starten um 8:00. Wunsch = bis dann sollte es am Ziel sein.")
    form = None
    for lv in D[welt]:
        st = wrap(lv["story"], 100)
        hoehe = 8 + len(st) * 4.6 + masse(lv, 180, 64) + 6 + 4.6 * (len(lv["fahr"]) + 1) + 8 + (9 if lv["form"] != form else 0)
        if y + hoehe > 280:
            neu("Fortsetzung")
        if lv["form"] != form:
            form = lv["form"]
            b.append(T(15, y, FORMTEXT[form], 7, HAND, fill=BLAU))
            y += 9
        b.append(T(15, y, lv["name"], 6, HAND))
        b.append(lines(15, y + 6, st, 3.7, 4.6))
        y += 6 + len(st) * 4.6 + 2
        y = plan(b, 15, y, 180, 64, lv, welt == "kanal") + 4
        for t_, x in kopfzeile:
            b.append(T(x, y, t_, 3.3, SANS, "bold"))
        y += 4.6
        for k, f in enumerate(lv["fahr"]):
            b.append(f'<circle cx="16.5" cy="{y-1.2}" r="1.4" fill="{XCOL[k % len(XCOL)]}"/>')
            for txt_, (_, x) in zip(zeile(f), kopfzeile):
                b.append(T(x, y, txt_, 3.3))
            y += 4.6
        y += 7
    fuss(b, nr, titel)
    seiten.append(page(210, 297, "\n".join(b)))
    return seiten


# ================= Schiene =================
def schiene():
    R = D["regelnBahn"]
    v, lim, ln, kmh = R["vmax"], R["lim"], R["len"], R["kmh"]
    nr, titel = "21", "Spielheft Schiene"
    b = kopf("Schiene", "Züge, Weichen und Signale · 1–6 Personen · ab 8 Jahren · Spielheft")
    y = kasten(b, 36, "Der wichtigste Satz", ["Auf einem Gleisstück zwischen zwei Signalen fährt immer nur ein Zug.",
                                              "Das Stellwerk stellt die Signale – zusammen bringt ihr alle Züge ans Ziel."], ROT, "#fdecec")
    secs = [
        ("Das braucht ihr", ["Die Kacheln oder Waben aus «18 Zugwelt Kacheln und Waben» – oder einfach Gleise auf ein grosses Blatt zeichnen. "
                             "Die Pläne der Levels sind ab Seite 4.",
                             "Die Züge zum Ausschneiden (Seite 3), ein paar grüne Steine für grüne Signale und einen Zettel für die Uhr."]),
        ("Rollen", ["Stellwerk (1 Person): stellt Weichen und Signale und fährt keinen Zug. Es sieht den ganzen Plan.",
                    "Lokführer:innen (je 1 Zug): sagen jede Runde ihr Tempo und fahren ihren Zug.",
                    "Allein spielen: Du bist Stellwerk und fährst alle Züge."]),
        ("Eine Runde = 1 Minute", ["1. Das Stellwerk stellt die Weichen und legt grüne Steine auf die Signale, die frei sind.",
                                   "2. Alle sagen ihr Tempo und fahren gleichzeitig, Feld für Feld.",
                                   "3. Ist ein Zug am Signal vorbei, kommt der grüne Stein weg: Das Signal ist wieder rot.",
                                   "4. Die Uhr geht 1 Minute weiter."]),
        ("Ziel", ["Jeder Zug kommt an sein Ziel und hält unterwegs in allen Bahnhöfen auf seinem Fahrplan.",
                  "Ein Stern für jeden Zug, der bis zur Wunschzeit da ist, und einer fürs Stellwerk, wenn kein Zug bremsen musste. "
                  "Ihr spielt zusammen, niemand gewinnt allein."]),
    ]
    sections(b, y, secs)
    fuss(b, nr, titel)
    s1 = page(210, 297, "\n".join(b))

    b = kopf("So fährt die Bahn", f"1 Kachel oder Wabe = 15 cm = 5 Felder zu 3 cm · 1 Feld pro Runde = {kmh} km/h")
    secs = [
        ("Tempo", [f"Das Tempo ist die Zahl der Felder, die dein Zug in einer Runde fährt. Pro Runde darfst du höchstens "
                   f"{R['schritt']} schneller oder langsamer werden.",
                   f"IC bis {v['IC']} ({v['IC']*kmh} km/h) · Regio bis {v['Regio']} ({v['Regio']*kmh} km/h) · Güterzug bis {v['Güterzug']} ({v['Güterzug']*kmh} km/h)."]),
        ("Wie schnell die Gleise sind", [f"Gerade Strecke {lim['strecke']} · Kurve {lim['kurve']} · Tunnel {lim['tunnel']} · "
                                         f"Bahnhof und Weiche {lim['bahnhof']} · in die Abzweigung einer Weiche {lim['ab']}.",
                                         "Das gilt für jedes Feld, über das du in dieser Runde fährst. Darum rechtzeitig bremsen!"]),
        ("Länge", [f"Ein Zug liegt über so viele Felder, wie er lang ist: Regio {ln['Regio']}, IC {ln['IC']}, Güterzug {ln['Güterzug']}.",
                   "Am Bahnsteig muss der ganze Zug Platz haben."]),
        ("Halten", ["Am Bahnsteig hält der Zug 2 Minuten (zwei Runden Tempo 0), im Kieswerk 3 Minuten.",
                    "Umkehren: eine Runde stehen, dann in die andere Richtung."]),
        ("Die goldene Regel fürs Stellwerk", ["Ein Signal wird nur grün, wenn bis zum nächsten Signal alles frei ist und kein Zug entgegenkommt.",
                                              "Eine Weiche darf nur umgestellt werden, wenn kein Zug darauf steht."]),
        ("Zwangsbremsung", ["Fährt ein Zug über ein rotes Signal, zu schnell, über eine falsch gestellte Weiche oder ans Gleisende, "
                            "bremst er hart und steht 2 Runden still."]),
        ("Funk", ["Lokführer:in: «Hier R 1 in Seedorf, bereit nach Talstadt.»",
                  "Stellwerk: «R 1, Signal grün bis Bergli Gleis 1.» – «R 2, warte in Bergli, Gegenzug.»"]),
        ("Eigene Strecken", ["Legt eigene Strecken aus den Kacheln oder Waben. Im Spiel: «Bauen» wählen und Gleise, Weichen und Bahnhöfe antippen."]),
    ]
    sections(b, 38, secs)
    fuss(b, nr, titel)
    s2 = page(210, 297, "\n".join(b))

    b = kopf("Züge zum Ausschneiden", "1:1 wie auf den Kacheln: 3 cm pro Feld. Lange Züge bestehen aus mehreren Streifen.")
    y = 40
    zuege = [("R 1", "Regio", XCOL[0]), ("R 2", "Regio", XCOL[1]), ("R 3", "Regio", XCOL[2]),
             ("IC 1", "IC", XCOL[4]), ("IC 2", "IC", XCOL[5]), ("G 1", "Güterzug", XCOL[3])]
    for name, typ, c in zuege:
        n = ln[typ]
        teile = math.ceil(n / 5)
        for t in range(teile):
            felder = min(5, n - t * 5)
            L = felder * 30
            b.append(f'<rect x="15" y="{y}" width="{L}" height="10" rx="3" fill="{c}" stroke="#333" stroke-width="0.4"/>')
            for k in range(1, felder):
                b.append(f'<line x1="{15+k*30}" y1="{y}" x2="{15+k*30}" y2="{y+10}" stroke="#fff" stroke-width="0.6"/>')
            b.append(T(18, y + 6.8, f"{name} · {typ}" + (f" · Teil {t+1}/{teile}" if teile > 1 else ""), 3.6, SANS, "bold", fill="#fff"))
            b.append(f'<rect x="13.5" y="{y-1.5}" width="{L+3}" height="13" fill="none" stroke="#999" stroke-width="0.25" stroke-dasharray="1.2 0.9"/>')
            y += 16.5
    b.append(lines(15, y + 4, ["Tipp: Die Streifen auf Karton kleben. Ihr könnt auch Holzklötze oder Spielzeugzüge nehmen –",
                               "wichtig ist nur, dass jeder Zug so viele Felder lang ist wie hier."], 3.8, 5))
    fuss(b, nr, titel)
    s3 = page(210, 297, "\n".join(b))

    kz = [("Zug", 19), ("Art", 33), ("von", 53), ("nach", 85), ("hält in", 117), ("ab", 160), ("Wunsch", 175)]

    def zeile(f):
        return [f["id"], f["typ"], f["von"], f["nach"], ", ".join(f["halte"]) or "–", fmt(480 + f["ab"]), fmt(480 + f["wunsch"])]
    return [s1, s2, s3] + levelseiten("bahn", nr, titel, kz, zeile)


# ================= Wasser =================
def wasser():
    TY, A = D["typKanal"], D["artKanal"]
    nr, titel = "22", "Spielheft Wasser"
    b = kopf("Wasser", "Schiffe, Kanäle und Schleusen · 1–6 Personen · ab 8 Jahren · Spielheft")
    y = kasten(b, 36, "Der wichtigste Satz", ["In einem Feld dürfen alle Schiffe zusammen nicht breiter sein als das Wasser.",
                                              "Die Kontrollschiffe öffnen die Schleusen – zusammen bringt ihr alle Schiffe in ihren Hafen."], BLAU, "#e8f4ff")
    secs = [
        ("Das braucht ihr", ["Die Kacheln oder Waben aus «19 Schiffswelt Kacheln und Waben» – oder Kanäle auf ein grosses Blatt malen. "
                             "Die Pläne der Levels sind ab Seite 4.",
                             "Die Schiffe zum Ausschneiden (Seite 3) und einen Zettel für die Uhr."]),
        ("Rollen", ["Schiffsführer:innen (je 1 Schiff): sagen jede Runde ihr Tempo und fahren.",
                    "Kontrollschiff (1 Person oder mehr): fährt zu den Schleusen, öffnet und schliesst die Tore und wechselt das Wasser.",
                    "Schiffe ohne Person fahren selbst (Seite 2). Allein spielen: Du fährst das Kontrollschiff."]),
        ("Eine Runde = 1 Minute", ["1. Die Kontrollschiffe bedienen die Schleusen, bei denen sie gerade sind.",
                                   "2. Alle sagen ihr Tempo und fahren gleichzeitig, Feld für Feld.",
                                   "3. Die Uhr geht 1 Minute weiter."]),
        ("Ziel", ["Jedes Schiff kommt in seinen Hafen, möglichst bis zur Wunschzeit. Ein Stern für jedes Schiff, das rechtzeitig da ist.",
                  "Ihr spielt zusammen, niemand gewinnt allein."]),
    ]
    sections(b, y, secs)
    fuss(b, nr, titel)
    s1 = page(210, 297, "\n".join(b))

    b = kopf("So fahren die Schiffe", "1 Kachel oder Wabe = 15 cm = 5 Felder zu 3 cm · 1 Feld pro Runde = 5 km/h")
    breiten = " · ".join(f'{A[k]["name"]} {A[k]["b"]}' for k in ("kanal", "fluss", "seekanal", "vorhafen", "see", "meer", "hafen"))
    tempo = " · ".join(f'{A[k]["name"]} {A[k]["lim"]}' for k in ("hafen", "kammer", "vorhafen", "kanal", "fluss", "see", "meer"))
    secs = [
        ("Tempo", ["Das Tempo ist die Zahl der Felder pro Runde. Bremsen geht immer bis 0, schneller werden nur um 4 pro Runde.",
                   "Das Wasser hat ein Höchsttempo: " + tempo + ". Vor der Kammer höchstens 4."]),
        ("Breite", ["Jedes Wasser hat eine Breite (Zahl im Kreis auf der Kachel): " + breiten + ", Ausweichstelle 4.",
                    "Schiffe: klein 1, Frachtschiff und Passagierschiff 2, Autofähre und Seeschiffe 3. Passen zwei Schiffe nicht nebeneinander, wartet eines."]),
        ("Länge", ["Ein Schiff liegt über so viele Felder, wie es lang ist. In die Kammer fährt es nur, wenn es ganz hineinpasst."]),
        ("Die Schleuse", ["Ein Tor geht nur auf, wenn das Wasser auf seiner Seite gleich hoch steht.",
                          "Wasser wechseln geht nur mit beiden Toren zu und dauert 2 Minuten.",
                          "Bedienen kann nur ein Kontrollschiff direkt vor oder hinter der Kammer. Es fährt nie durch die Kammer, "
                          "sondern über die Bootsrampe daneben (1 Runde).",
                          "Doppelschleuse: zwei Kammern nebeneinander. Ein Schiff nimmt die Kammer, deren Tor auf seiner Seite offen ist."]),
        ("Schiffe, die selbst fahren", ["Sie fahren so schnell sie dürfen, warten vor geschlossenen Toren und fahren nicht in eine enge Stelle, "
                                        "wenn ihnen ein Schiff entgegenkommt, das nicht vorbeipasst."]),
        ("Eigene Kanäle", ["Legt eigene Kanäle aus den Kacheln oder Waben. Im Spiel: «Bauen» wählen und Kanal, Schleuse und Hafen antippen."]),
    ]
    sections(b, 38, secs)
    fuss(b, nr, titel)
    s2 = page(210, 297, "\n".join(b))

    b = kopf("Schiffe zum Ausschneiden", "1:1 wie auf den Kacheln: 3 cm pro Feld lang, 6 mm pro Breite.")
    reihen = ["Paddelboot", "Segelboot", "Yacht", "Kontrollschiff", "Kontrollschiff", "Frachtschiff", "Frachtschiff",
              "Sandschiff", "Passagierschiff", "Flusskreuzer", "Autofaehre", "Containerschiff", "Kreuzfahrtschiff"]
    x, y, zh = 15, 40, 0
    for k, typ in enumerate(reihen):
        t = TY[typ]
        L, Bm = t["l"] * 30 - 2, t["b"] * 6
        if x + L > 195:
            x, y, zh = 15, y + zh + 9, 0
        c = XCOL[k % len(XCOL)]
        b.append(f'<rect x="{x-1.5}" y="{y-1.5}" width="{L+3}" height="{Bm+3}" fill="none" stroke="#999" stroke-width="0.25" stroke-dasharray="1.2 0.9"/>')
        b.append(f'<path d="M{x},{y} L{x+L-Bm*0.6},{y} Q{x+L},{y+Bm/2} {x+L-Bm*0.6},{y+Bm} L{x},{y+Bm} Z" fill="{c}" stroke="#333" stroke-width="0.4"/>')
        b.append(T(x, y + Bm + 5, f'{t["name"]} · Breite {t["b"]} · {t["l"]} Feld{"er" if t["l"] > 1 else ""} · bis {t["v"]}', 2.9, SANS, fill="#333"))
        x += max(L, 52) + 8
        zh = max(zh, Bm + 5)
    fuss(b, nr, titel)
    s3 = page(210, 297, "\n".join(b))

    kz = [("Schiff", 19), ("Art", 40), ("von", 75), ("nach", 105), ("ab", 160), ("Wunsch", 175)]

    def zeile(f):
        if f["typ"] == "Kontrollschiff":
            return [f["id"], "Kontrollschiff", f["von"] if isinstance(f["von"], str) else "bei der Schleuse", "Schleusen: " + ", ".join(f["schleusen"]), fmt(480 + f["ab"]), "–"]
        nach = f["nach"] + (" über " + ", ".join(f["halte"]) if f["halte"] else "")
        return [f["id"], TY[f["typ"]]["name"].replace("Flusskreuzfahrtschiff", "Flusskreuzer"), f["von"], nach, fmt(480 + f["ab"]),
                fmt(480 + f["wunsch"]) if f["wunsch"] else "–"]
    return [s1, s2, s3] + levelseiten("kanal", nr, titel, kz, zeile)


def render(seiten, name):
    tmp = os.path.join(HIER, "svg")
    os.makedirs(tmp, exist_ok=True)
    for alt in os.listdir(tmp):
        if alt.startswith(name[:2] + "-"):
            os.remove(os.path.join(tmp, alt))
    pdfs = []
    for k, svg in enumerate(seiten):
        p = os.path.join(tmp, f"{name[:2]}-{k:02d}.svg")
        open(p, "w").write(svg)
        subprocess.run(["rsvg-convert", "-f", "pdf", "-o", p[:-4] + ".pdf", p], check=True)
        pdfs.append(p[:-4] + ".pdf")
    out = os.path.join(ROOT, "Druckvorlagen", name)
    subprocess.run(["qpdf", "--empty", "--pages", *pdfs, "--", out], check=True)
    print("geschrieben:", out, f"({len(pdfs)} Seiten)")


if __name__ == "__main__":
    render(schiene(), "21 Spielheft Schiene.pdf")
    render(wasser(), "22 Spielheft Wasser.pdf")
