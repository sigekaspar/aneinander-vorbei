"""Holt die Kartenbilder der Schienen-, Wasser- und Luftwelt aus dem fertigen Spiel (dist/index.html) für die Level-Karten
der Druckvorlagen 21b, 22b und 16b. Ergebnis: druck/karten-welten.json {bahn|kanal|flug: [{i, name, svg}]} (i = Index in LEVELS).
Aufruf: npx vite build && CHROME=/usr/bin/google-chrome python3 tools/karten-welten.py"""
import json, os, re
from playwright.sync_api import sync_playwright
LAUNCH = {"executable_path": os.environ["CHROME"], "args": ["--no-sandbox"]} if os.environ.get("CHROME") else {}
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAME = "file://" + os.path.join(ROOT, "dist", "index.html")
# Karte ohne Griffe, Klickflächen und Fahrzeugnamen-Kästchen; Grösse aus der viewBox
CLEAN = """(()=>{const s=document.getElementById('map').cloneNode(true);
  s.querySelectorAll('.hit,.bauhit,.pichit,.bauov,.selhit,.vlab,.kship.hit>title').forEach(e=>{if(!e.classList.contains('kship')&&!e.classList.contains('kzug'))e.remove()});
  ['width','height','style','id','class'].forEach(a=>s.removeAttribute(a));
  return s.outerHTML;})()"""
# Die Levelwahl ist ein verstecktes Klappmenü (sichtbar sind die Ordner): Wert setzen und «change» auslösen
def waehle(pg, v):
    pg.evaluate("v=>{const s=document.getElementById('lvsel');s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}))}", str(v))
# Zahlen auf 1 Nachkommastelle (die Karten werden sonst mehrere MB gross)
def kurz(svg):
    return re.sub(r"(-?\d+\.\d)\d+", r"\1", svg)
def prefix(svg, p):
    for i in set(re.findall(r'id="([^"]+)"', svg)):
        svg = svg.replace(f'id="{i}"', f'id="{p}-{i}"').replace(f'url(#{i})', f'url(#{p}-{i})').replace(f'href="#{i}"', f'href="#{p}-{i}"')
    return svg
out = {}
with sync_playwright() as pw:
    b = pw.chromium.launch(**LAUNCH); pg = b.new_page(viewport={"width": 1400, "height": 900})
    for welt in ["bahn", "kanal", "flug"]:
        out[welt] = []
        for form in ["strecke", "kachel", "waben"]:
            pg.close(); pg = b.new_page(viewport={"width": 1400, "height": 900})
            pg.goto(GAME + "#" + welt + "/" + form); pg.wait_for_timeout(1500)
            opts = pg.evaluate("[...document.querySelectorAll('#lvsel option')].map(o=>[o.value,o.textContent])")
            for v, t in opts:
                waehle(pg, v); pg.wait_for_timeout(700)
                out[welt].append({"i": int(v), "form": form, "name": t, "svg": kurz(prefix(pg.evaluate(CLEAN), f"{welt[0]}{v}"))})
                print(welt, form, v, t, len(out[welt][-1]["svg"]))
    b.close()
json.dump(out, open(os.path.join(ROOT, "druck", "karten-welten.json"), "w"), ensure_ascii=False)
print("ok")
