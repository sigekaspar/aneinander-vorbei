"""Bildvergleich: Karte jedes eingebauten Levels (Kachelwelt und Strasse) als Bild, verglichen mit dem letzten Lauf.
So fallen ungewollte Änderungen auf (Baum auf dem Gleis, verschobenes Haus, fehlende Strasse), bevor jemand sie sieht.
Aufruf:  npx vite build && python3 tools/bildvergleich.py          → vergleicht mit test/bilder/basis, schreibt test/bilder/neu und …/diff
         python3 tools/bildvergleich.py --basis                     → die neuen Bilder werden die Basis
Ausgabe: Liste der Levels mit Anteil geänderter Pixel; ab 0.5 % mit ✗ und rot markiertem Unterschiedsbild."""
import importlib.util, os, sys, shutil
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASIS = "--basis" in sys.argv; sys.argv = sys.argv[:1]
spec = importlib.util.spec_from_file_location("ut", os.path.join(ROOT, "test", "ui-test.py")); U = importlib.util.module_from_spec(spec); spec.loader.exec_module(U)
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops
B = os.path.join(ROOT, "test", "bilder"); D_BASIS, D_NEU, D_DIFF = (os.path.join(B, n) for n in ("basis", "neu", "diff"))
for d in (D_NEU, D_DIFF): shutil.rmtree(d, ignore_errors=True); os.makedirs(d, exist_ok=True)

def shots():
    pr, base, d = U.start_server(); names = []
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(); pg = U.fake_cloud(b.new_page(viewport={"width": 1280, "height": 900}))
            for mode in ("welt", "strasse"):
                pg.goto(base + f"/{mode}/allein"); pg.wait_for_timeout(1200)
                opts = pg.eval_on_selector("#lvsel", "e=>[...e.options].map(o=>[o.value,o.textContent])")
                for v, name in opts:
                    if name.startswith("✎"): continue
                    pg.select_option("#lvsel", v); pg.wait_for_timeout(600)
                    # Fahrzeuge, Fähnchen und Hinweise weg: nur die feste Karte vergleichen
                    pg.evaluate("()=>{const m=document.getElementById('map');if(!m)return;m.querySelectorAll('#gveh,.vlab,.veh,.hit,text').forEach(e=>e.style.visibility='hidden');document.querySelectorAll('#dock,.dock,#msg').forEach(e=>e.style.visibility='hidden');}")
                    fn = f"{mode}-{int(v):02d}.png"; pg.query_selector("#map").screenshot(path=os.path.join(D_NEU, fn)); names.append((fn, name))
            b.close()
    finally: pr.kill()
    return names

def main():
    names = shots()
    if BASIS or not os.path.isdir(D_BASIS):
        shutil.rmtree(D_BASIS, ignore_errors=True); shutil.copytree(D_NEU, D_BASIS); print(f"{len(names)} Bilder als Basis gespeichert."); return 0
    bad = 0
    for fn, name in names:
        a = os.path.join(D_BASIS, fn)
        if not os.path.exists(a): print("  neu     ", name); continue
        A, N = Image.open(a).convert("RGB"), Image.open(os.path.join(D_NEU, fn)).convert("RGB")
        if A.size != N.size: print("✗ Grösse ", name, A.size, "→", N.size); bad += 1; continue
        diff = ImageChops.difference(A, N).convert("L").point(lambda v: 255 if v > 40 else 0)
        share = sum(diff.histogram()[255:]) / (A.size[0] * A.size[1]) * 100
        mark = share >= .5; bad += mark
        print(("✗ " if mark else "  ") + f"{share:5.2f} %  {name}")
        if share > 0:
            red = Image.new("RGB", N.size, (230, 40, 40)); out = Image.composite(red, N.point(lambda v: 150 + v * 0.4), diff); out.save(os.path.join(D_DIFF, fn))
    print(f"\n{len(names)} Karten verglichen, {bad} mit grösseren Änderungen (Bilder: test/bilder/diff)"); return 1 if bad else 0

if __name__ == "__main__": sys.exit(main())
