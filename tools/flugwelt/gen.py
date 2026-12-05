#!/usr/bin/env python3
"""Flugwelt · Druckvorlagen. Liest daten.json (node tools/flugwelt/export.mjs) und schreibt
   Druckvorlagen/16 Spielheft Flugwelt.pdf (A4) und Druckvorlagen/17 Flugwelt Plaene.pdf (A3, Pläne 1:1 zum Zusammenkleben).
   Aufruf: node tools/flugwelt/export.mjs && python3 tools/flugwelt/gen.py
   Braucht rsvg-convert, qpdf und die Schriften Patrick Hand und Atkinson Hyperlegible."""
import json, math, os, random, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "bahnwelt"))
from lib import T as _T, lines as _lines, page, plen, at, ppath, HAND, SANS  # noqa: E402
import re  # noqa: E402

_EMO = re.compile("[\U0001F000-\U0001FFFF\u2600-\u2604\u2606-\u26FF\uFE0F]\\s?")


def T(x, y, s, *a, **k):
    return _T(x, y, _EMO.sub("", s), *a, **k)


def lines(x, y, rows, *a, **k):
    return _lines(x, y, [(_EMO.sub("", r[0]),) if isinstance(r, tuple) else _EMO.sub("", r) for r in rows], *a, **k)

ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
D = json.load(open(os.path.join(HERE, "daten.json")))
TYP, NETZE, LEVELS, FELD = D["typ"], D["netze"], D["levels"], D["feld"]

LAND, GRAS, BETON, PISTE, LUFT = "#f6f3e8", "#e3efd8", "#c9c9c9", "#6f6f6f", "#2a6a96"
ROT, GRUEN, GELB, BLAU = "#d8343a", "#2e9d5b", "#f2c200", "#2f6fd1"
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


def cut(x, y, w, h):
    return f'<rect x="{x:.2f}" y="{y:.2f}" width="{w:.2f}" height="{h:.2f}" fill="none" stroke="#999" stroke-width="0.25" stroke-dasharray="1.2 0.9"/>'


# ---------- Flugzeug von oben, 1:1 (Masse in mm wie im Spiel) ----------
def plane(x, y, d, typ, col, lw=0.4, schlepper=False):
    t = TYP[typ] if isinstance(typ, str) else typ
    l, s = t["l"], t["span"]
    ang = math.degrees(math.atan2(d[1], d[0]))
    st = f'stroke="#1d1d1d" stroke-width="{lw}" stroke-linejoin="round"'
    o = [f'<g transform="translate({x:.2f},{y:.2f}) rotate({ang:.1f})">']
    if t["name"] == "Helikopter":
        o.append(f'<circle r="{s/2}" fill="none" stroke="#555" stroke-width="0.5" stroke-dasharray="2 1.5"/>')
        o.append(f'<path d="M-6,0 L{-l/2},0" stroke="#1d1d1d" stroke-width="1.4"/>')
        o.append(f'<ellipse rx="7" ry="4.5" fill="{col}" {st}/>')
    elif t["name"] == "Zeppelin":
        o.append(f'<path d="M{-l/2+2},{-(s/2-1)} L{-l/2-3},{-(s/2+2)} L{-l/2-3},{s/2+2} L{-l/2+2},{s/2-1} Z" fill="{col}" {st}/>')
        o.append(f'<ellipse rx="{l/2}" ry="{s/2}" fill="{col}" {st}/>')
        o.append('<rect x="-4" y="-2" width="8" height="4" rx="1" fill="#fff" stroke="#1d1d1d" stroke-width="0.4"/>')
    else:
        fw = max(3.2, l * 0.11)
        prop = t["name"] == "Propellerflugzeug"
        wx = 2 if prop else l * 0.06
        sw = 0 if prop else l * 0.2
        ch = l * 0.18 if prop else l * 0.16
        o.append(f'<path d="M{wx},{-fw/2} L{wx-sw},{-s/2} L{wx-sw-ch},{-s/2} L{wx-ch*1.6},{-fw/2} Z M{wx},{fw/2} L{wx-sw},{s/2} L{wx-sw-ch},{s/2} L{wx-ch*1.6},{fw/2} Z" fill="{col}" {st}/>')
        tx, ts = -l / 2 + 3, s * 0.36
        o.append(f'<path d="M{tx+3},{-fw/2} L{tx-1},{-ts/2} L{tx-4},{-ts/2} L{tx-3},0 L{tx-4},{ts/2} L{tx-1},{ts/2} L{tx+3},{fw/2} Z" fill="{col}" {st}/>')
        o.append(f'<path d="M{l/2},0 C{l/2},{-fw/2} {l/2-4},{-fw/2} {l/2-6},{-fw/2} L{-l/2+1},{-fw/2+0.6} L{-l/2+1},{fw/2-0.6} L{l/2-6},{fw/2} C{l/2-4},{fw/2} {l/2},{fw/2} {l/2},0 Z" fill="{col}" {st}/>')
        if prop:
            o.append(f'<line x1="{l/2+0.6}" y1="-5" x2="{l/2+0.6}" y2="5" stroke="#1d1d1d" stroke-width="0.9"/>')
        if t.get("gross"):
            o.append(f'<path d="M{-l/2+6},0 L{l/2-8},0" stroke="#fff" stroke-width="0.8" opacity="0.7"/>')
    if schlepper:
        o.append(f'<rect x="{-l/2-9}" y="-3" width="7" height="6" rx="1" fill="{GELB}" stroke="#1d1d1d" stroke-width="0.4"/>')
    o.append("</g>")
    return "\n".join(o)


def schlepper_bild(x, y, w=14, h=9):
    return (f'<rect x="{x-w/2:.2f}" y="{y-h/2:.2f}" width="{w}" height="{h}" rx="1.5" fill="{GELB}" stroke="#1d1d1d" stroke-width="0.4"/>'
            f'<rect x="{x-w/2+2:.2f}" y="{y-h/2+1.5:.2f}" width="4" height="{h-3}" rx="0.6" fill="#fff" stroke="#1d1d1d" stroke-width="0.3"/>'
            f'<line x1="{x+w/2:.2f}" y1="{y:.2f}" x2="{x+w/2+4:.2f}" y2="{y:.2f}" stroke="#1d1d1d" stroke-width="0.8"/>')


# ---------- Ein Netz zeichnen (Koordinaten in mm, 1:1) ----------
def offset_pts(pts, o):
    out = []
    for i, p in enumerate(pts):
        a = pts[max(0, i - 1)]
        b = pts[min(len(pts) - 1, i + 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        L = math.hypot(dx, dy) or 1
        out.append((p[0] - dy / L * o, p[1] + dx / L * o))
    return out


def netz(nid):
    net = NETZE[nid]
    W, H = net["size"]
    wege, knoten, cells, deco = net["wege"], net.get("knoten") or {}, net["cells"], net.get("deco", {})
    o = [f'<defs><pattern id="schr" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
         f'<rect width="4" height="4" fill="#e4e4e4"/><line x1="0" y1="0" x2="0" y2="4" stroke="#9a9a9a" stroke-width="1.1"/></pattern></defs>']
    o.append(f'<rect width="{W}" height="{H}" fill="{LAND}"/>')
    for x, y, w, h in deco.get("gras", []):
        o.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="6" fill="{GRAS}"/>')
    for dd in deco.get("see", []):
        o.append(f'<path d="{dd}" fill="#bfe0f5" stroke="#7fb3d5" stroke-width="0.6"/>')
    rnd = random.Random(7)
    for cx, cy, sc in deco.get("wald", []):
        for _ in range(7):
            o.append(f'<circle cx="{cx+rnd.uniform(-16,16)*sc:.1f}" cy="{cy+rnd.uniform(-10,10)*sc:.1f}" r="{rnd.uniform(6,9)*sc:.1f}" fill="#dcefd2"/>')
    for x, y, w, h in deco.get("haeuser", []):
        o.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="0.8" fill="#e6e6e6" stroke="#bdbdbd" stroke-width="0.3"/>')
    for x, y in deco.get("tower", []):
        o.append(f'<rect x="{x-6}" y="{y-6}" width="12" height="12" rx="1" fill="#fff" stroke="#555" stroke-width="0.6"/>')
        o.append(T(x, y + 2.4, "T", 7, SANS, "bold", "middle", "#555"))

    def endpt(wid, e):
        t = wege[wid]
        return t["pts"][0] if e == "a" else t["pts"][-1]

    def nbpos(spec):
        if "." in spec and spec.rsplit(".", 1)[0] in wege:
            w_, e = spec.rsplit(".", 1)
            return endpt(w_, e), wege[w_]["art"]
        if spec in knoten:
            return knoten[spec]["pos"], knoten[spec].get("art", "luft")
        return None, None
    # Luft
    for wid, t in wege.items():
        if t["art"] != "strecke":
            continue
        w2 = t.get("spur") == 2
        d = ppath(t["pts"])
        o.append(f'<path d="{d}" fill="none" stroke="#e3f1fb" stroke-width="{16 if w2 else 10}" stroke-linecap="round" stroke-linejoin="round"/>')
        o.append(f'<path d="{d}" fill="none" stroke="{LUFT}" stroke-width="0.8" stroke-dasharray="{"none" if w2 else "3 2"}"/>')
        if w2:
            for off in (-4, 4):
                o.append(f'<path d="{ppath(offset_pts(t["pts"], off))}" fill="none" stroke="{LUFT}" stroke-width="0.6" stroke-dasharray="2.5 1.5"/>')
        L0 = plen(t["pts"])
        for k in range(1, t["n"]):
            (x, y), (dx, dy) = at(t["pts"], L0 * k / t["n"])
            r = 8 if w2 else 5
            o.append(f'<line x1="{x-dy*r:.2f}" y1="{y+dx*r:.2f}" x2="{x+dy*r:.2f}" y2="{y-dx*r:.2f}" stroke="{LUFT}" stroke-width="0.7"/>')
        for e in ("a", "b"):
            for sp in ([t.get(e)] if isinstance(t.get(e), str) else (t.get(e) or [])):
                q, _ = nbpos(sp)
                p = endpt(wid, e)
                if q and math.dist(p, q) > 1:
                    o.append(f'<path d="{ppath([p, q])}" stroke="{LUFT}" stroke-width="0.8" stroke-dasharray="3 2" fill="none"/>')
        (x, y), (dx, dy) = at(t["pts"], L0 / 2)
        if t.get("station"):
            if t.get("sprung"):
                for r in (9, 5.5, 2):
                    o.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{r}" fill="{ROT if r == 2 else "none"}" stroke="{ROT}" stroke-width="0.7"/>')
                o.append(T(x, y - 12, "Sprung: " + t["station"].replace("Sprung ", ""), 4.5, SANS, "bold", "middle", "#a32"))
            else:
                o.append(T(x, y - 8, "➜ " + t["station"], 4.5, SANS, "bold", "middle", LUFT))
        elif t.get("name"):
            off = 13 if w2 else 10
            bx, by = x - dy * off, y + dx * off
            o.append(f'<circle cx="{bx:.2f}" cy="{by:.2f}" r="4.6" fill="#fff" stroke="{LUFT}" stroke-width="0.6"/>')
            o.append(T(bx, by + 1.8, t["name"], 4 if len(t["name"]) > 2 else 5, SANS, "bold", "middle", LUFT))
            if w2:
                o.append(T(bx, by + 8.5, "zweispurig", 3, SANS, anchor="middle", fill=LUFT))
    for c in cells:
        if c.get("knoten") and c["luft"]:
            o.append(f'<circle cx="{c["x"]:.2f}" cy="{c["y"]:.2f}" r="5" fill="#e3f1fb" stroke="{LUFT}" stroke-width="0.8"/>')
    # Boden: Verbindungsstücke zu Knoten
    for wid, t in wege.items():
        if t["art"] == "strecke":
            continue
        for e in ("a", "b"):
            for sp in ([t.get(e)] if isinstance(t.get(e), str) else (t.get(e) or [])):
                q, art = nbpos(sp)
                p = endpt(wid, e)
                if not q or math.dist(p, q) < 1 or art in ("luft", "strecke", None):
                    continue
                col = BETON if t["art"] in ("rollweg", "piste") else "url(#schr)"
                o.append(f'<path d="{ppath([p, q])}" stroke="{col}" stroke-width="14" fill="none"/>')
    for c in cells:
        if c.get("knoten") and c["boden"]:
            o.append(f'<rect x="{c["x"]-15:.2f}" y="{c["y"]-15:.2f}" width="30" height="30" rx="3" fill="{"url(#schr)" if c["schlepp"] else BETON}" stroke="#8a8a8a" stroke-width="0.5"/>')
    for wid, t in wege.items():
        if t["art"] == "strecke":
            continue
        d = ppath(t["pts"])
        L0 = plen(t["pts"])
        if t["art"] in ("vorfeld", "gate"):
            o.append(f'<path d="{d}" fill="none" stroke="#8a8a8a" stroke-width="30.8"/><path d="{d}" fill="none" stroke="url(#schr)" stroke-width="30"/>')
            if t["art"] == "gate":
                (x, y), _ = at(t["pts"], 0)
                o.append(T(x, y + 9, t["station"].split(" ")[-1], 11, SANS, "bold", "middle", "#333"))
                if t.get("gross"):
                    o.append(T(x, y + 15, "gross", 3.4, SANS, anchor="middle", fill="#333"))
        elif t["art"] == "rollweg":
            bw = 16 if t.get("breit") else 12
            o.append(f'<path d="{d}" fill="none" stroke="#8a8a8a" stroke-width="{bw+0.8}"/><path d="{d}" fill="none" stroke="{BETON}" stroke-width="{bw}"/>')
            o.append(f'<path d="{d}" fill="none" stroke="#e8c21c" stroke-width="0.7"/>')
            (x, y), (dx, dy) = at(t["pts"], L0 / 2)
            bx, by = x - dy * (bw / 2 + 5), y + dx * (bw / 2 + 5)
            o.append(f'<rect x="{bx-4:.2f}" y="{by-4:.2f}" width="8" height="8" rx="1" fill="#1d1d1d"/>')
            o.append(T(bx, by + 2.2, t.get("name") or wid, 6, SANS, "bold", "middle", "#e8c21c"))
            if t.get("breit"):
                o.append(T(bx, by + 8, "breit", 3, SANS, anchor="middle", fill="#333"))
        elif t["art"] == "piste":
            o.append(f'<path d="{d}" fill="none" stroke="#3d3d3d" stroke-width="23"/><path d="{d}" fill="none" stroke="{PISTE}" stroke-width="22"/>')
            o.append(f'<path d="{d}" fill="none" stroke="#fff" stroke-width="0.9" stroke-dasharray="6 4"/>')
            for s in (3, L0 - 3):
                (x, y), (dx, dy) = at(t["pts"], s)
                for k in (-3, -2, -1, 1, 2, 3):
                    of = k * 2.6
                    o.append(f'<line x1="{x-dy*of-dx*2:.2f}" y1="{y+dx*of-dy*2:.2f}" x2="{x-dy*of+dx*2:.2f}" y2="{y+dx*of+dy*2:.2f}" stroke="#fff" stroke-width="0.9"/>')
            (x, y), _ = at(t["pts"], L0 / 2)
            o.append(T(x, y - 14, "Piste " + (t.get("name") or wid), 6, SANS, "bold", "middle", "#333"))
            pi = net["PI"].get(wid)
            if pi:
                o.append(T(x, y + 18, f'{pi["n"]} Felder · landen bis {pi["vland"]} km/h', 3.6, SANS, anchor="middle", fill="#333"))
        elif t["art"] == "platz":
            (x, y), _ = at(t["pts"], L0 / 2)
            o.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="15" fill="#d9d9d9" stroke="#8a8a8a" stroke-width="0.6"/>')
            o.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="11" fill="none" stroke="#fff" stroke-width="1"/>')
            o.append(T(x, y + 4.5, "H", 13, SANS, "bold", "middle", "#fff"))
        if t["art"] in ("piste", "rollweg", "vorfeld"):
            half = 11 if t["art"] == "piste" else 15 if t["art"] == "vorfeld" else (8 if t.get("breit") else 6)
            for k in range(1, t["n"]):
                (x, y), (dx, dy) = at(t["pts"], L0 * k / t["n"])
                o.append(f'<line x1="{x-dy*half:.2f}" y1="{y+dx*half:.2f}" x2="{x+dy*half:.2f}" y2="{y-dx*half:.2f}" stroke="#fff" stroke-width="0.9"/>')
            if t["art"] != "vorfeld":
                for k in range(1, t["n"] * 10):
                    if k % 10 == 0:
                        continue
                    (x, y), (dx, dy) = at(t["pts"], L0 * k / (t["n"] * 10))
                    r = half - 1.6
                    o.append(f'<line x1="{x-dy*r:.2f}" y1="{y+dx*r:.2f}" x2="{x-dy*half:.2f}" y2="{y+dx*half:.2f}" stroke="#fff" stroke-width="0.35"/>')
            if t.get("station") and t["art"] == "rollweg":
                ids = net["T"][wid]
                c = cells[ids[(t.get("halt") or [len(ids) - 1])[0]]]
                (x, y), (dx, dy) = at(t["pts"], (c["s0"] + c["s1"]) / 2 + (c["s1"] - c["s0"]) * 0.35)
                bw = (16 if t.get("breit") else 12) / 2
                o.append(f'<line x1="{x-dy*bw:.2f}" y1="{y+dx*bw:.2f}" x2="{x+dy*bw:.2f}" y2="{y-dx*bw:.2f}" stroke="#e8c21c" stroke-width="1.4" stroke-dasharray="1.2 0.8"/>')
    for row in deco.get("namen", []):
        name, x, y, size = row[0], row[1], row[2], row[3]
        anchor = row[4] if len(row) > 4 else "middle"
        fill = row[5] if len(row) > 5 else "#333"
        o.append(T(x, y, name, size * 1.05, HAND, anchor=anchor, fill=fill))
    return "\n".join(o)


# ---------- Pläne: Übersicht + 1:1 in Blättern zum Zusammenkleben ----------
LEG = ("1 Feld = 3 cm · in der Luft: 1 Feld pro Runde = 100 km/h · am Boden: 1 Strich (3 mm) pro Runde = 10 km/h · "
       "schraffiert: Vorfeld mit Schlepper (bis 50 km/h) · Rollwege mit Buchstaben, Strecken mit Zahlen, Pisten mit Codes")


def uebersicht(nid, k):
    net = NETZE[nid]
    W0, H0 = net["size"]
    W, H, top = 420, 297, 34
    s = min((W - 20) / W0, (H - top - 12) / H0)
    ox, oy = (W - W0 * s) / 2, top + (H - top - 12 - H0 * s) / 2
    b = [T(10, 13, f'Flugwelt · Plan {k}: {net["name"]} – Übersicht', 10, HAND),
         lines(10, 19, wrap(LEG, 150) + ["Die folgenden Blätter zeigen den Plan in echter Grösse (1:1). Den grauen Rand «kleben» unter das Nachbarblatt legen."], 3.3, 4.3, fill="#555"),
         f'<g transform="translate({ox:.2f},{oy:.2f}) scale({s:.4f})">{netz(nid)}</g>',
         f'<rect x="{ox:.2f}" y="{oy:.2f}" width="{W0*s:.2f}" height="{H0*s:.2f}" fill="none" stroke="#aaa" stroke-width="0.3"/>']
    # Blätter einzeichnen
    tl = kacheln(nid)
    for (r, c, x0, y0, w, h, _) in tl["list"]:
        b.append(f'<rect x="{ox+x0*s:.2f}" y="{oy+y0*s:.2f}" width="{w*s:.2f}" height="{h*s:.2f}" fill="none" stroke="{BLAU}" stroke-width="0.4" stroke-dasharray="2 1.5"/>')
        b.append(T(ox + (x0 + 6) * s, oy + (y0 + 14) * s, f"Blatt {r*tl['cols']+c+1}", 4, SANS, "bold", fill=BLAU))
    return page(W, H, "\n".join(b))


M = 5  # Rand der Planblätter in mm


def kacheln(nid):
    W0, H0 = NETZE[nid]["size"]
    best = None
    for (pw, ph) in ((420, 297), (297, 420)):
        cw, chh = pw - 2 * M, ph - M - 17  # Inhalt je Blatt (Rand 5 mm, unten Platz für Beschriftung)
        ov = 8  # Klebefläche
        cols = max(1, math.ceil((W0 - ov) / (cw - ov)))
        rows = max(1, math.ceil((H0 - ov) / (chh - ov)))
        if not best or cols * rows < best["cols"] * best["rows"]:
            best = {"pw": pw, "ph": ph, "cw": cw, "ch": chh, "ov": ov, "cols": cols, "rows": rows}
    lst = []
    for r in range(best["rows"]):
        for c in range(best["cols"]):
            x0 = c * (best["cw"] - best["ov"])
            y0 = r * (best["ch"] - best["ov"])
            lst.append((r, c, x0, y0, best["cw"], best["ch"], (best["pw"], best["ph"])))
    best["list"] = lst
    return best


def blaetter(nid, k):
    tl = kacheln(nid)
    net = NETZE[nid]
    karte = netz(nid)
    out = []
    n = len(tl["list"])
    for (r, c, x0, y0, w, h, (pw, ph)) in tl["list"]:
        idx = r * tl["cols"] + c + 1
        cid = f"clip{nid}{idx}"
        b = [f'<defs><clipPath id="{cid}"><rect x="{M}" y="{M}" width="{w}" height="{h}"/></clipPath></defs>',
             f'<g clip-path="url(#{cid})"><g transform="translate({M-x0},{M-y0})">{karte}</g></g>',
             f'<rect x="{M}" y="{M}" width="{w}" height="{h}" fill="none" stroke="#999" stroke-width="0.25"/>']
        if c > 0:
            b.append(f'<rect x="{M}" y="{M}" width="{tl["ov"]}" height="{h}" fill="#000" fill-opacity="0.06"/>')
            b.append(T(M + 5, M + h / 2, "kleben", 3.4, SANS, anchor="middle", fill="#666", extra=f'transform="rotate(-90 {M+5} {M+h/2:.1f})"'))
        if r > 0:
            b.append(f'<rect x="{M}" y="{M}" width="{w}" height="{tl["ov"]}" fill="#000" fill-opacity="0.06"/>')
            b.append(T(M + w / 2, M + 6, "kleben", 3.4, SANS, anchor="middle", fill="#666"))
        yb = M + h + 6
        b.append(T(M, yb, f'Flugwelt · {net["name"]} · Blatt {idx} von {n} (Reihe {r+1}, Spalte {c+1}) · 1:1', 4.2, SANS, "bold"))
        b.append(f'<line x1="{pw-48}" y1="{yb-1.2}" x2="{pw-18}" y2="{yb-1.2}" stroke="#1d1d1d" stroke-width="0.8"/>')
        for xx in (pw - 48, pw - 18):
            b.append(f'<line x1="{xx}" y1="{yb-3}" x2="{xx}" y2="{yb+0.6}" stroke="#1d1d1d" stroke-width="0.5"/>')
        b.append(T(pw - 50, yb, "Prüfen: 3 cm", 3.4, SANS, anchor="end", fill="#555"))
        b.append(T(pw - M, yb + 5, "In 100 % drucken (nicht «an Seite anpassen»).", 3, SANS, anchor="end", fill="#777"))
        out.append((f"plan-{k}-{nid}-{idx:02d}", page(pw, ph, "\n".join(b))))
    return out


# ---------- Spielheft A4 ----------
def kopf(t, sub=None):
    o = [T(15, 20, t, 12, HAND)]
    if sub:
        o.append(T(15, 27, sub, 4.2, SANS, fill="#555"))
    return o


def sections(b, y, secs, size=4.1, lh=5.5, gap=5):
    for head, rows in secs:
        b.append(T(15, y, head, 6.5, HAND))
        b.append(lines(15, y + 6.5, rows, size, lh))
        y += 6.5 + len(rows) * lh + gap
    return y


def p_titel():
    b = kopf("Flugwelt", "Flugzeuge, Pisten und Tower · 1–8 Personen · ab 8 Jahren · Spielheft")
    y0 = 62
    b.append(f'<rect x="15" y="{y0-26}" width="180" height="52" rx="3" fill="{LAND}"/>')
    b.append(f'<path d="M30,{y0-12} L150,{y0-12}" stroke="#3d3d3d" stroke-width="15"/><path d="M30,{y0-12} L150,{y0-12}" stroke="{PISTE}" stroke-width="14"/>')
    b.append(f'<path d="M30,{y0-12} L150,{y0-12}" stroke="#fff" stroke-width="0.6" stroke-dasharray="5 3"/>')
    b.append(f'<path d="M150,{y0-12} L192,{y0-12}" stroke="#e3f1fb" stroke-width="9"/><path d="M150,{y0-12} L192,{y0-12}" stroke="{LUFT}" stroke-width="0.6" stroke-dasharray="3 2"/>')
    b.append(f'<path d="M30,{y0-5} L30,{y0+10} L120,{y0+10}" stroke="{BETON}" stroke-width="9" fill="none"/>')
    b.append(f'<rect x="20" y="{y0+3}" width="100" height="18" fill="url(#schr)"/>')
    b.insert(0, '<defs><pattern id="schr" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" fill="#e4e4e4"/><line x1="0" y1="0" x2="0" y2="4" stroke="#9a9a9a" stroke-width="1.1"/></pattern></defs>')
    b.append(plane(100, y0 - 12, (1, 0), "A320", XCOL[1]))
    b.append(plane(175, y0 - 12, (1, 0), "A320", XCOL[2]))
    b.append(plane(60, y0 + 12, (0, -1), "A380", XCOL[0], schlepper=True))
    b.append(plane(150, y0 + 14, (1, 0), "Propeller", XCOL[5]))
    b.append(T(90, y0 - 22, "Piste 2", 4.5, SANS, "bold", "middle", "#333"))
    y = 100
    b.append(f'<rect x="15" y="{y}" width="180" height="24" rx="3" fill="#e8f4ff" stroke="{BLAU}" stroke-width="0.8"/>')
    b.append(T(20, y + 8, "Der wichtigste Satz", 6, HAND, fill=BLAU))
    b.append(lines(20, y + 14.5, ["Auf jeder Piste ist nur ein Flugzeug, in jedem Feld der Luft auch.",
                                  "Der Tower sagt, wer starten und landen darf – zusammen findet ihr den Weg."], 4.3, 5.4))
    y = 136
    secs = [
        ("Das braucht ihr", ["Einen Plan aus «Flugwelt Pläne» (A3, 1:1 zum Zusammenkleben) – oder ein Level mit «🖨 Drucken».",
                             "Die Flugzeuge, Schlepper und Karten zum Ausschneiden (Seiten 6 und 7).",
                             "Eine Uhr (oder einen Zettel): Das Spiel beginnt um 8:00, jede Runde ist 1 Minute."]),
        ("Rollen", ["Tower (1 pro Flughafen): gibt Start- und Landefreigaben, schickt in die Warteschlaufe.",
                    "Pilot:innen (je 1 Flugzeug): wählen ihre Route Strecke für Strecke, sagen ihr Tempo und fliegen.",
                    "Flugzeuge ohne Pilot:in fliegen selbst nach festen Regeln (Seite 4).",
                    "Allein spielen: Du bist der Tower, alle Flugzeuge fliegen selbst."]),
        ("Eine Runde = 1 Minute", ["1. Der Tower gibt Freigaben (Karten neben das Flugzeug legen) oder schickt in die Warteschlaufe.",
                                   "2. Alle sagen ihr Tempo. Dann ziehen alle gleichzeitig, Strich für Strich.",
                                   "3. Warteschlaufe und Absprung zählen eine Minute weiter. Uhr eine Minute weiter."]),
        ("Ziel", ["Jedes Flugzeug kommt an sein Ziel (Gate oder Ausflug am Rand) – möglichst bis zur Wunschzeit.",
                  "★ für jedes Flugzeug, das bis zur Wunschzeit ankommt. Gemeinsam, ohne Gewinner."]),
    ]
    sections(b, y, secs)
    b.append(T(15, 288, "Digital: Startseite → Flug → Flugwelt (20 Levels, Bauen). Druckvorlagen immer neu auf der Download-Seite.", 3.6, SANS, fill="#777"))
    return page(210, 297, "\n".join(b))


def skala(x, y, felder=3, label=True):
    """Skala 3 cm = 100 km/h mit Strichen alle 3 mm (10 km/h)."""
    o = [f'<rect x="{x}" y="{y}" width="{felder*FELD}" height="8" fill="#fff" stroke="#1d1d1d" stroke-width="0.4"/>']
    for k in range(felder * 10 + 1):
        h = 8 if k % 10 == 0 else 4 if k % 5 == 0 else 2.5
        o.append(f'<line x1="{x+k*3:.2f}" y1="{y}" x2="{x+k*3:.2f}" y2="{y+h}" stroke="#1d1d1d" stroke-width="{0.5 if k % 10 == 0 else 0.25}"/>')
    if label:
        for k in range(felder + 1):
            o.append(T(x + k * FELD, y + 12, f"{k*100}", 3.2, SANS, anchor="middle"))
    return "\n".join(o)


def p_boden():
    b = kopf("Am Boden", "Schlepper, Rollwege und Start")
    y = 36
    b.append(T(15, y, "Massstab", 6.5, HAND))
    b.append(lines(15, y + 6.5, ["1 Feld = 3 cm. In der Luft ist 1 Feld pro Runde = 100 km/h.",
                                 "Am Boden zählt man Striche: 1 Strich = 3 mm = 10 km/h pro Runde."], 4.1, 5.5))
    b.append(skala(15, y + 15))
    b.append(T(110, y + 21, "← 3 cm = 1 Feld = 100 km/h in der Luft, 1 Strich = 10 km/h", 3.4, SANS, fill="#555"))
    y += 38
    secs = [
        ("Schlepper (schraffiertes Vorfeld)", ["Auf dem Vorfeld und am Gate zieht ein Schlepper das Flugzeug: anfahren 0 – 20 – 40 – 50 km/h (5 Striche).",
                                               "Ein Schlepper zieht immer nur ein Flugzeug. Antonov und Beluga brauchen zwei.",
                                               "Hat der Flughafen keinen freien Schlepper, wartet das Flugzeug am Gate.",
                                               "Er hängt ab, sobald das Flugzeug vom Vorfeld auf den Rollweg zeigt, und holt",
                                               "es nach der Landung am Rand des Vorfelds wieder ab. Im Vorfeld-Feld haben 2 Flugzeuge Platz."]),
        ("Rollen (Rollwege mit Buchstaben)", ["Anfahren in 20er-Schritten: 0 – 20 – 40 km/h. Schneller als 40 rollt niemand. Bremsen geht immer.",
                                              "Kommt auf einem Rollweg jemand entgegen, wartet man davor.",
                                              "Breite Rollwege für A380 und Antonov sind mit «breit» markiert.",
                                              "Gelbe Haltelinie vor der Piste: Hier wartet man auf die Startfreigabe."]),
    ]
    y = sections(b, y, secs)
    b.append(T(15, y, "Start", 6.5, HAND))
    b.append(lines(15, y + 6.5, ["Nur mit Startfreigabe vom Tower und nur, wenn die Piste frei ist.",
                                 "Auf der Piste jede Runde 20 km/h schneller. Kleinflugzeuge heben bei 100 ab, grosse bei 140.",
                                 "Die Piste muss so lang sein, dass man vor dem Ende abhebt. Sonst: zurück an den Anfang."], 4.1, 5.5))
    y += 6.5 + 3 * 5.5 + 4
    # Tabelle Anrollen
    b.append(T(15, y, "Anrollen auf der Piste", 4.2, SANS, "bold"))
    y += 6
    acc, x = 0, 15
    for v in range(20, 160, 20):
        acc += v // 10
        b.append(f'<rect x="{x}" y="{y}" width="22" height="13" rx="1.5" fill="{"#e8f4ff" if v in (100, 140) else "#f5f5f5"}" stroke="#bbb" stroke-width="0.3"/>')
        b.append(T(x + 11, y + 5.5, f"{v} km/h", 3.4, SANS, "bold", "middle"))
        b.append(T(x + 11, y + 10.5, f"{acc} Striche", 3, SANS, anchor="middle", fill="#555"))
        x += 24
    y += 18
    b.append(lines(15, y, ["Kleinflugzeug: 20+40+60+80+100 = 30 Striche = 3 Felder bis zum Abheben.",
                           "A320 und grössere: 20+40+…+140 = 56 Striche, also fast 6 Felder. Darum ist Piste 2 lang und Piste 3 kurz."], 3.9, 5.2))
    y += 14
    b.append(T(15, y, "Zusammenstoss", 6.5, HAND))
    b.append(lines(15, y + 6.5, ["Am Boden darf in einem Feld nur ein Flugzeug sein (Vorfeld: zwei). Wer selbst steuert und",
                                 "in ein besetztes Feld rollt: Zusammenstoss! Die Runde gilt nicht, alle zurück, neu überlegen."], 4.1, 5.5))
    return page(210, 297, "\n".join(b))


def p_luft():
    b = kopf("In der Luft und Landen", "Eine Flughöhe, Strecken mit Zahlen, Warteschlaufe")
    y = 38
    secs = [
        ("Fliegen", ["Es gibt nur eine Flughöhe: Niemand fliegt über oder unter einem anderen durch.",
                     "Tempo in 100er-Schritten: je Runde 100 km/h schneller oder langsamer (1 Feld).",
                     "Strecken haben von Kreuzung zu Kreuzung eine Zahl. Die Pilot:in wählt an jeder Kreuzung die nächste.",
                     "Zweispurige Strecken haben eine Spur pro Richtung. Einspurig mit Gegenverkehr: verboten!"]),
        ("Warteschlaufe (2 Minuten)", ["Wer in ein besetztes Feld fliegen würde, muss in die Warteschlaufe.",
                                       "Auch wer auf einer einspurigen Strecke Gegenverkehr hätte.",
                                       "Der Tower kann ein Flugzeug jederzeit in die Warteschlaufe schicken.",
                                       "Flugzeug quer legen und den Schlaufen-Stein «2» daneben, nach 1 Runde «1», dann weiter."]),
        ("Landen", ["Nur mit Landefreigabe vom Tower und nur, wenn die Piste frei ist.",
                    "Nach dem Aufsetzen bremst das Flugzeug jede Runde um 100 km/h bis 0.",
                    "Die Piste muss dafür reichen: Unter jeder Piste steht, bis zu welchem Tempo man landen darf.",
                    "Wer zu schnell ist oder keine Freigabe hat, startet durch: Warteschlaufe.",
                    "Auch wenn auf dem Rollweg hinaus jemand zur Piste rollt: erst muss er auf die Piste.",
                    "Danach rollt es zum Vorfeld, dort holt ein Schlepper es zum Gate."]),
    ]
    y = sections(b, y, secs)
    b.append(T(15, y, "Bremsweg beim Landen", 4.2, SANS, "bold"))
    y += 6
    x = 15
    for v in range(100, 600, 100):
        s, u = 0, v
        while u > 0:
            s += u // 10
            u -= 100
        b.append(f'<rect x="{x}" y="{y}" width="34" height="13" rx="1.5" fill="#f5f5f5" stroke="#bbb" stroke-width="0.3"/>')
        b.append(T(x + 17, y + 5.5, f"mit {v} km/h", 3.4, SANS, "bold", "middle"))
        b.append(T(x + 17, y + 10.5, f"{s} Striche = {s/10:g} Felder", 3, SANS, anchor="middle", fill="#555"))
        x += 36
    y += 20
    secs = [
        ("Helikopter und Zeppelin", ["Starten und landen auf dem Platz H, ohne Schlepper und ohne Freigabe.",
                                     "Sie fliegen auf den gleichen Strecken wie alle anderen (Helikopter 100, Zeppelin bis 300)."]),
        ("Fallschirmspringer", ["Eine Aufgabe für Kleinflugzeuge: hin zum Sprungplatz (roter Kreis), dort eine Schlaufe",
                                "fliegen (1 Minute), die Springer springen ab, und zurück zum Flughafen."]),
        ("Mehrere Flughäfen", ["Jeder Flughafen hat seinen Tower. Der Tower am Start gibt die Startfreigabe,",
                               "der Tower am Ziel die Landefreigabe. Ausflüge am Rand («➜ Ausflug Ost») sind Ziele ohne Landung."]),
    ]
    sections(b, y, secs)
    return page(210, 297, "\n".join(b))


def p_tower():
    b = kopf("Der Tower und Flugzeuge, die selbst fliegen", "Für Flugzeuge ohne Pilot:in – und für das Spiel allein")
    y = 38
    secs = [
        ("Der Tower", ["Gibt die Startfreigabe (Karte 🛫 neben das Flugzeug), sobald die Piste sicher frei bleibt.",
                       "Gibt die Landefreigabe (Karte 🛬), wenn das Flugzeug auf der Anflugstrecke ist.",
                       "Schickt Flugzeuge in die Warteschlaufe, damit sich niemand begegnet.",
                       "Sieht, welche Route jedes Flugzeug fliegen will, und warnt, wenn es eng wird.",
                       "Die Route wählt die Pilot:in selbst. Der Tower weiss, wie viele Schlepper der Flughafen hat."]),
        ("Flugzeuge, die selbst fliegen", ["1. Am Boden so schnell wie erlaubt; sie halten vor einem besetzten Feld.",
                                           "2. Vor der Piste warten sie auf die Startfreigabe und eine freie Piste.",
                                           "3. Rollweg mit Gegenverkehr: Sie warten davor.",
                                           "4. In der Luft fliegen sie so schnell es geht und bremsen rechtzeitig vor der Landung.",
                                           "5. Ohne Landefreigabe oder bei besetzter Piste: Warteschlaufe.",
                                           "6. Wäre das nächste Feld in der Luft besetzt: Warteschlaufe."]),
        ("Wer zieht zuerst?", ["Erst die selbst gesteuerten Flugzeuge, dann die, die selbst fliegen.",
                               "Strich für Strich: Alle mit Tempo 10 oder mehr rücken 1 Strich vor, dann alle mit 20 und so weiter."]),
        ("Sterne", ["★ für jedes Flugzeug, das bis zur Wunschzeit ankommt. Die Wunschzeiten sind im Spiel",
                    "nachgerechnet: So schnell geht es sicher – manchmal auch schneller."]),
        ("Eigene Flughäfen", ["Zeichnet eigene Flughäfen: Felder 3 cm, Pisten so lang wie nötig (A320 mindestens 6 Felder,",
                              "Kleinflugzeug 3). Im Spiel: «✎ Bauen» – Gate, Vorfeld, Rollweg, Piste, Strecke antippen."]),
    ]
    sections(b, y, secs)
    return page(210, 297, "\n".join(b))


def p_flugzeuge():
    b = kopf("Die Flugzeuge", "Tempo, Abheben, Spannweite und Schlepper")
    y = 40
    cols = [("Flugzeug", 62), ("bis km/h", 120), ("hebt ab bei", 142), ("Spannweite", 166), ("Schlepper", 188)]
    for t_, x in cols:
        b.append(T(x, y, t_, 4, SANS, "bold", "start" if x == 62 else "middle"))
    y += 6
    order = ["Helikopter", "Propeller", "Zeppelin", "A320", "A350", "A380", "Antonov", "Beluga"]
    for k, typ in enumerate(order):
        t = TYP[typ]
        h = max(t["span"], 22) + 6
        b.append(plane(35, y + h / 2, (1, 0), typ, XCOL[k % len(XCOL)]))
        yy = y + h / 2 + 1.5
        b.append(T(62, yy, t["name"], 4.2))
        b.append(T(120, yy, str(t["v"]), 4.2, anchor="middle"))
        b.append(T(142, yy, "Platz H" if t.get("platz") else str(t.get("lift", "")), 4.2, anchor="middle"))
        b.append(T(166, yy, f'{t["span"]/10:g} cm', 4.2, anchor="middle"))
        b.append(T(188, yy, "–" if t.get("platz") else str(t.get("schlepper", 1)), 4.2, anchor="middle"))
        y += h
    y += 4
    b.append(lines(15, y, ["Alle Flugzeuge sind 1:1 gezeichnet: So gross sind sie auf dem Plan (A380 4 cm, A320 3,6 cm).",
                           "A380, Antonov und Beluga brauchen ein grosses Gate und breite Rollwege.",
                           "Deltasegler, Blackbird und Kampfjet kommen vielleicht später dazu."], 3.9, 5.2))
    return page(210, 297, "\n".join(b))


def p_ausschneiden():
    """Flugzeuge 1:1 im Fluss angeordnet (mehrere Arten pro Reihe). Gibt eine oder mehrere Seiten zurück."""
    names = {}
    for lv in LEVELS:
        for f in lv["flugzeuge"]:
            names.setdefault(f["typ"], [])
            if f["id"] not in names[f["typ"]]:
                names[f["typ"]].append(f["id"])
    anzahl = {"A320": 5, "A350": 2, "A380": 3, "Antonov": 1, "Beluga": 1, "Propeller": 5, "Helikopter": 3, "Zeppelin": 2}
    items = []
    for k, typ in enumerate(["A320", "A350", "A380", "Antonov", "Beluga", "Propeller", "Helikopter", "Zeppelin"]):
        lst = [n for n in names.get(typ, []) if n != typ][: anzahl[typ]]
        while len(lst) < anzahl[typ]:
            lst.append("")
        items += [(typ, nm, XCOL[(k + j) % len(XCOL)]) for j, nm in enumerate(lst)]
    pages, b, x, y, rowh = [], None, 15, 0, 0

    def neu():
        nonlocal b, x, y, rowh
        if b:
            pages.append(page(210, 297, "\n".join(b)))
        b = kopf("Ausschneiden: Flugzeuge", "1:1 – passen genau in die Pläne. Auf Karton kleben und ausmalen! Die Spitze zeigt, wohin es fliegt.")
        x, y, rowh = 15, 34, 0
    neu()
    for typ, nm, col in items:
        t = TYP[typ]
        w_, h_ = t["l"] + 14, t["span"] + 8
        if x + w_ > 196:
            x, y, rowh = 15, y + rowh + 10, 0
        if y + h_ + 8 > 290:
            neu()
        b.append(cut(x, y, w_, h_))
        b.append(plane(x + w_ / 2 + 1, y + h_ / 2, (1, 0), typ, col))
        b.append(T(x + 2, y + 3.4, t["name"].replace("Propellerflugzeug", "Propeller"), 2.6, SANS, fill="#777"))
        b.append(T(x + w_ / 2, y + h_ + 3.6, nm, 3, SANS, "bold", "middle", "#333"))
        x += w_ + 3
        rowh = max(rowh, h_)
    pages.append(page(210, 297, "\n".join(b)))
    return pages


def p_karten():
    b = kopf("Ausschneiden: Schlepper, Karten, Skala, Uhr", "Freigabe-Karten legt der Tower neben das Flugzeug")
    y = 36
    b.append(T(15, y, "Schlepper (je Flughafen 2)", 5.5, HAND))
    for k in range(8):
        x = 22 + k * 22
        b.append(cut(x - 9, y + 4, 22, 13))
        b.append(schlepper_bild(x, y + 10.5))
    y += 26
    b.append(T(15, y, "Freigaben (Tower)", 5.5, HAND))
    for k in range(8):
        x = 15 + (k % 4) * 45
        yy = y + 4 + (k // 4) * 17
        start = k % 2 == 0
        col = GRUEN if start else BLAU
        b.append(cut(x, yy, 42, 14))
        b.append(f'<rect x="{x+1.5}" y="{yy+1.5}" width="39" height="11" rx="2" fill="{col}"/>')
        b.append(T(x + 21, yy + 9, "🛫 Startfreigabe" if start else "🛬 Landefreigabe", 4.4, SANS, "bold", "middle", "#fff"))
    y += 42
    b.append(T(15, y, "Warteschlaufe (Stein mit 2, dann umdrehen: 1)", 5.5, HAND))
    for k in range(10):
        x = 22 + k * 17
        b.append(f'<circle cx="{x}" cy="{y+10}" r="6" fill="#fff3c4" stroke="{ORANGE_}" stroke-width="0.8"/>')
        b.append(T(x, y + 12, "⟲2" if k % 2 == 0 else "⟲1", 4.2, SANS, "bold", "middle", "#8a5a00"))
        b.append(f'<circle cx="{x}" cy="{y+10}" r="6.6" fill="none" stroke="#999" stroke-width="0.25" stroke-dasharray="1 0.8"/>')
    y += 24
    b.append(T(15, y, "Tower-Karte (je Flughafen 1)", 5.5, HAND))
    for k in range(2):
        x = 15 + k * 92
        b.append(cut(x, y + 4, 88, 34))
        b.append(f'<rect x="{x+2}" y="{y+6}" width="84" height="30" rx="2" fill="#fff7e0" stroke="#f2a000" stroke-width="0.6"/>')
        b.append(T(x + 6, y + 14, "Tower ____________", 5.5, HAND))
        b.append(lines(x + 6, y + 20, ["Pisten: ______  Schlepper: ___", "Start- und Landefreigaben geben,", "Warteschlaufe ansagen."], 3.3, 4.4))
    y += 44
    b.append(T(15, y, "Tempo-Skala (3 cm = 100 km/h, 1 Strich = 10 km/h)", 5.5, HAND))
    for k in range(2):
        b.append(cut(15, y + 4 + k * 20, 186, 17))
        b.append(skala(18, y + 6 + k * 20, felder=6))
    y += 46
    b.append(T(15, y, "Uhr (Stein auf die Minute legen)", 5.5, HAND))
    for k in range(48):
        x = 15 + (k % 16) * 11.5
        yy = y + 4 + (k // 16) * 9.5
        b.append(cut(x, yy, 10.5, 8))
        b.append(T(x + 5.25, yy + 5.5, fmt(480 + k), 3.1, SANS, anchor="middle"))
    b.append(T(15, 290, "Die Uhr zeigt 8:00 bis 8:47. Längere Spiele: Zettel mit Strichen.", 3.6, SANS, fill="#555"))
    return page(210, 297, "\n".join(b))


ORANGE_ = "#f2a000"


def p_levels():
    pages, b, y = [], None, 0
    kap = None

    def neu(title):
        nonlocal b, y
        if b:
            pages.append(page(210, 297, "\n".join(b)))
        b = kopf("Levels", title)
        y = 36
    neu("Alle starten um 8:00 (oder zur Minute «ab»). Wunschzeit = bis dann sollte es da sein.")
    hdr = [("Flugzeug", 15), ("Art", 37), ("von", 60), ("nach", 82), ("ab", 124), ("Wunsch", 135), ("Route (Vorschlag)", 151)]

    def zeilen(f):
        return wrap(f["route"] or "–", 27)
    for lv in LEVELS:
        st = wrap(lv["story"], 108)
        rows = sum(max(1, len(zeilen(f))) for f in lv["flugzeuge"])
        need = 7 + len(st) * 4.4 + 6 + 4.6 + rows * 4.2 + 6 + (8 if lv["kap"] != kap else 0)
        if y + need > 282:
            neu("Fortsetzung")
        if lv["kap"] != kap:
            kap = lv["kap"]
            b.append(T(15, y, "Kapitel: " + kap, 7, HAND, fill=BLAU))
            y += 8
        net = NETZE[lv["netz"]]
        b.append(T(15, y, lv["name"], 5.8, HAND))
        b.append(T(195, y, "Plan: " + net["name"], 3.4, SANS, anchor="end", fill="#555"))
        b.append(lines(15, y + 5.5, st, 3.5, 4.4))
        y += 5.5 + len(st) * 4.4 + 1
        fh = lv.get("flughaefen") or {}
        b.append(T(15, y, " · ".join(f'Tower {v["name"]}: {v["schlepper"]} Schlepper' for v in fh.values()), 3.3, SANS, fill="#8a5a00"))
        y += 5
        for t_, x in hdr:
            b.append(T(x, y, t_, 3.2, SANS, "bold"))
        y += 4.6
        for f in lv["flugzeuge"]:
            t = TYP[f["typ"]]
            ziel = f["ziel"] + (" über " + ", ".join(h.replace("Sprung ", "") for h in f.get("halte", [])) if f.get("halte") else "")
            row = [f["id"], t["name"].replace("Propellerflugzeug", "Propeller").replace("Airbus ", ""), f["start"], ziel, fmt(480 + f.get("ab", 0)), fmt(480 + f["wunsch"])]
            for txt_, (_, x) in zip(row, hdr):
                b.append(T(x, y, txt_, 3.1))
            for j, ln in enumerate(zeilen(f)):
                b.append(T(151, y + j * 4.2, ln, 3.1))
            y += 4.2 * max(1, len(zeilen(f)))
        y += 5
    pages.append(page(210, 297, "\n".join(b)))
    return pages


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
    print("geschrieben:", out, f"({len(pdfs)} Seiten)")


if __name__ == "__main__":
    TMP = os.path.join(HERE, "svg")
    heft = [("01-titel", p_titel()), ("02-boden", p_boden()), ("03-luft", p_luft()), ("04-tower", p_tower()),
            ("05-flugzeuge", p_flugzeuge())]
    heft += [(f"06-ausschneiden-{k}", pg) for k, pg in enumerate(p_ausschneiden())]
    heft.append(("07-karten", p_karten()))
    for k, pg in enumerate(p_levels()):
        heft.append((f"{8+k:02d}-levels", pg))
    render(heft, "16 Spielheft Flugwelt.pdf", TMP)
    plaene = []
    for k, nid in enumerate(NETZE):
        plaene.append((f"plan-{k+1}-{nid}-00", uebersicht(nid, k + 1)))
        plaene += blaetter(nid, k + 1)
    render(plaene, "17 Flugwelt Plaene.pdf", TMP)
