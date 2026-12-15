"""Druckvorlagen als PDF: python3 tools/druck.py [--bilder]
Vorher: npx vite build && python3 tools/karten.py && npx vite build --config vite.druck.config.js
Ergebnis: druck-pdf/*.pdf (und mit --bilder Vorschaubilder je Seite in druck-pdf/vorschau/)."""
import os, sys
from playwright.sync_api import sync_playwright
# eigener Browser (z. B. CHROME=/usr/bin/google-chrome), falls der von Playwright fehlt
LAUNCH = {"executable_path": os.environ["CHROME"], "args": ["--no-sandbox"]} if os.environ.get("CHROME") else {}
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = "file://" + os.path.join(ROOT, "dist-druck", "index.html")
OUT = os.path.join(ROOT, "druck-pdf"); os.makedirs(OUT, exist_ok=True)
DOCS = [("strasse", "1 Spielheft Strasse.pdf"), ("level", "1b Level-Anleitungen Strasse.pdf"), ("welt", "2 Spielheft Kachelwelt.pdf"), ("fahrzeuge", "3 Fahrzeuge und Karten zum Ausschneiden.pdf"), ("bastel", "4 Bastelbogen zum Falten.pdf"), ("sortiment", "5 Kachel-Sortiment.pdf"), ("varianten", "6 Strassenvarianten.pdf"), ("waben", "11 Spielheft Wabenwelt.pdf"), ("wabenunterlage", "12 Waben-Unterlage zum Anzeichnen.pdf"), ("wabensortiment", "13 Waben-Sortiment.pdf"), ("ausmalen", "23 Ausmalbogen Fahrzeuge.pdf"), ("schiene", "21 Spielheft Schiene.pdf"), ("levelschiene", "21b Level-Karten Schiene.pdf"), ("wasser", "22 Spielheft Wasser.pdf"), ("levelwasser", "22b Level-Karten Wasser.pdf"), ("luft", "16 Spielheft Luft.pdf"), ("levelluft", "16b Level-Karten Luft.pdf"), ("spielkarten", "24 Spielkarten Schiene Wasser Luft.pdf")]
only = [a for a in sys.argv[1:] if not a.startswith("--")]
# Druckvorlagen, die als fertiges PDF im Repo liegen (z. B. der Bastelbogen aus Affinity): nur kopieren, Titel setzen
VORLAGE = {"bastel": os.path.join(ROOT, "druck", "vorlagen", "4 Bastelbogen zum Falten (Affinity).pdf")}
# Überlagerungen: (Vorlage, Seite) ← eigene Druckseite, z. B. neue Velos und Töffs auf Seite 6 des Bastelbogens
UEBER = {"bastel": [(5, "bastelzweirad")]}
def kopieren(key, name, b):
    from pypdf import PdfReader, PdfWriter
    import tempfile
    r = PdfReader(VORLAGE[key]); w = PdfWriter()
    for pg in r.pages: w.add_page(pg)
    for idx, h in UEBER.get(key, []):
        pg = b.new_page(); pg.goto(SRC + "#" + h); pg.wait_for_function("window.__fertig === true", timeout=120000)
        if pg.evaluate("window.__fehler || null"): print("FEHLER", h, pg.evaluate("window.__fehler")); continue
        pg.add_style_tag(content="html,body,.page,.pc{background:transparent!important;box-shadow:none!important}")
        tmp = tempfile.mktemp(suffix=".pdf"); pg.pdf(path=tmp, prefer_css_page_size=True, print_background=True); pg.close()
        w.pages[idx].merge_page(PdfReader(tmp).pages[0])
    w.add_metadata({"/Title": "Aneinander vorbei · " + name[:-4]}); w.write(os.path.join(OUT, name))
    print(key, len(r.pages), "Seiten · Vorlage kopiert")
    if "--bilder" in sys.argv:
        import subprocess; vd = os.path.join(OUT, "vorschau"); os.makedirs(vd, exist_ok=True)
        subprocess.run(["pdftoppm", "-r", "96", "-png", os.path.join(OUT, name), os.path.join(vd, key)], check=True)
with sync_playwright() as p:
    b = p.chromium.launch(**LAUNCH)
    for key, name in DOCS:
        if only and key not in only: continue
        if key in VORLAGE: kopieren(key, name, b); continue
        pg = b.new_page(viewport={"width": 900, "height": 1200}); pg.goto(SRC + "#" + key); pg.wait_for_function("window.__fertig === true", timeout=120000)
        err = pg.evaluate("window.__fehler || null")
        if err: print("FEHLER", key, err); continue
        n = pg.evaluate("document.querySelectorAll('.page').length")
        over = pg.evaluate("""[...document.querySelectorAll('.page')].map((p,i)=>{const c=p.querySelector('.pc');return c.scrollHeight>c.clientHeight+2?(i+1)+':'+(c.scrollHeight-c.clientHeight):null}).filter(Boolean).concat([...document.querySelectorAll('.card')].map((k,i)=>k.scrollHeight>k.clientHeight+2?'Karte '+(i+1)+':'+(k.scrollHeight-k.clientHeight):null).filter(Boolean))""")
        pg.pdf(path=os.path.join(OUT, name), prefer_css_page_size=True, print_background=True)
        print(key, n, "Seiten", "· zu voll:", over or "keine")
        if "--bilder" in sys.argv:
            vd = os.path.join(OUT, "vorschau"); os.makedirs(vd, exist_ok=True)
            for i, el in enumerate(pg.query_selector_all(".page")): el.screenshot(path=os.path.join(vd, f"{key}-{i + 1:02d}.png"))
        pg.close()
    b.close()
