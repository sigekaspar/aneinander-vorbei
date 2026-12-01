#!/usr/bin/env python3
"""Druckvorlagen für Affinity: jede Seite als saubere SVG (echter Text, benannte Ebenen, A4 in mm),
dazu jede Grafik einzeln als SVG und PNG (300 dpi, transparent) und die Baustein-Bibliothek.
Voraussetzung: dist-druck/index.html gebaut (npx vite build --config vite.druck.config.js).
Aufruf: python3 tools/affinity.py [Zielordner]   (Standard: druck-affinity/)"""
import sys, re, hashlib, pathlib, json
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "druck-affinity"
DOCS = [("strasse", "1 Spielheft Strasse"), ("level", "1b Level-Anleitungen Strasse"), ("welt", "2 Spielheft Kachelwelt"),
        ("fahrzeuge", "3 Fahrzeuge und Karten zum Ausschneiden"), ("bastel", "4 Bastelbogen zum Falten"), ("waben", "11 Spielheft Wabenwelt"), ("wabenunterlage", "12 Waben-Unterlage zum Anzeichnen"), ("wabensortiment", "13 Waben-Sortiment")]
if len(sys.argv) > 2:
    DOCS = [d for d in DOCS if d[0] in sys.argv[2:]]
JS = (ROOT / "tools/svgexport.js").read_text(encoding="utf-8")
DPI = 300
import base64
def _ff(fam, rel, w=400):
    d = base64.b64encode((ROOT / "node_modules/@fontsource" / rel).read_bytes()).decode()
    return f'@font-face{{font-family:"{fam}";font-weight:{w};src:url(data:font/woff2;base64,{d}) format("woff2")}}'
FONTCSS = (_ff("Patrick Hand", "patrick-hand/files/patrick-hand-latin-400-normal.woff2")
           + _ff("Atkinson Hyperlegible", "atkinson-hyperlegible/files/atkinson-hyperlegible-latin-400-normal.woff2")
           + _ff("Atkinson Hyperlegible", "atkinson-hyperlegible/files/atkinson-hyperlegible-latin-700-normal.woff2", 700))


def clean(s):
    s = re.sub(r"[\\/:*?\"<>|«»]", "", s).replace("·", "-")
    return re.sub(r"\s+", " ", s).strip()[:60] or "Grafik"


def standalone(g):
    return (f'<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" '
            f'width="{g["wmm"]:.2f}mm" height="{g["hmm"]:.2f}mm" viewBox="{g["vb"]}">{g["inner"]}</svg>\n')


def png(pg, svgtext, path):
    pg.set_content(f"<!doctype html><style>{FONTCSS}html,body{{margin:0;background:transparent}}svg{{display:block}}</style>"
                   + svgtext.split("?>", 1)[-1])
    pg.evaluate("document.fonts.ready")
    pg.wait_for_timeout(30)
    pg.locator("svg").first.screenshot(path=str(path), omit_background=True)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    seen, liste = {}, []
    with sync_playwright() as p:
        b = p.chromium.launch()
        ren = b.new_page(device_scale_factor=DPI / 96)
        for key, doc in DOCS:
            pg = b.new_page(viewport={"width": 900, "height": 1200})
            pg.goto((ROOT / "dist-druck/index.html").as_uri() + "#" + key)
            pg.wait_for_function("window.__fertig === true", timeout=120000)
            pg.add_script_tag(content=JS)
            n = pg.evaluate("document.querySelectorAll('section.page').length")
            sdir = OUT / "Affinity (SVG pro Seite)" / doc
            gdir = OUT / "Grafiken" / doc
            sdir.mkdir(parents=True, exist_ok=True)
            gdir.mkdir(parents=True, exist_ok=True)
            for i in range(n):
                r = pg.evaluate("i => { const s = document.querySelectorAll('section.page')[i]; const h = s.querySelector('header h1'); return Object.assign(window.__pageToSVG(s, i + 1), { title: h ? h.textContent : '' }); }", i)
                title = clean(r["title"]) or "Notizen"
                (sdir / f"Seite {i + 1:02d} - {title}.svg").write_text(r["svg"], encoding="utf-8")
                for k, g in enumerate(r["graphics"]):
                    h = hashlib.sha1((g["vb"] + g["inner"]).encode()).hexdigest()
                    if h in seen:
                        continue
                    name = f"S{i + 1:02d}-{k + 1:02d} {clean(g['name'])}"
                    seen[h] = name
                    st = standalone(g)
                    (gdir / f"{name}.svg").write_text(st, encoding="utf-8")
                    png(ren, st, gdir / f"{name}.png")
                    liste.append(f"{doc}/{name}")
            print(doc, n, "Seiten,", sum(1 for x in liste if x.startswith(doc)), "Grafiken", flush=True)
            pg.close()
        if len(sys.argv) <= 2 or "bausteine" in sys.argv[2:]:
            pg = b.new_page(viewport={"width": 1200, "height": 1200})
            pg.goto((ROOT / "dist-druck/index.html").as_uri() + "#bausteine")
            pg.wait_for_function("window.__fertig === true", timeout=120000)
            pg.add_script_tag(content=JS)
            items = pg.evaluate("[...document.querySelectorAll('.bs')].map(d => ({ group: d.dataset.group, name: d.dataset.name, g: window.__pageToSVG(d, 0).graphics[0] }))")
            for it in items:
                d = OUT / "Grafiken" / "Bausteine einzeln" / it["group"]
                d.mkdir(parents=True, exist_ok=True)
                st = standalone(it["g"])
                (d / f"{clean(it['name'])}.svg").write_text(st, encoding="utf-8")
                png(ren, st, d / f"{clean(it['name'])}.png")
            print("Bausteine", len(items), flush=True)
        b.close()
    (OUT / "Grafiken" / "liste.json").write_text(json.dumps(liste, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
