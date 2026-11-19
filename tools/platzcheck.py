"""Platzplan-Prüfung über alle eingebauten Welten und Strassen:
- Bäume: wie viele fielen weg (lagen auf Strasse, Busspur, Gleis, Wasser, Ort), bleibt einer auf belegter Fläche?
- Häuser im 3D (Cockpit): steht ein Haus (Eckpunkt) auf belegter Fläche?
Aufruf: npx vite build && python3 tools/platzcheck.py [--bilder]
Ergebnis: Tabelle; Fehler → Rückgabewert 1. Mit --bilder: Bilder der Karten nach test/platz/."""
import importlib.util, os, sys, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("ut", os.path.join(ROOT, "test", "ui-test.py")); U = importlib.util.module_from_spec(spec); spec.loader.exec_module(U)
from playwright.sync_api import sync_playwright
BILDER = bool(os.environ.get("BILDER")); sys.argv = sys.argv[:1]
# EIGENE=datei.json: zusätzlich eigene Karten prüfen (Liste von {art, inhalt}), z. B. aus «Alle Karten»
EIGENE = json.load(open(os.environ["EIGENE"])) if os.environ.get("EIGENE") else []
OUT = os.path.join(ROOT, "test", "platz"); os.makedirs(OUT, exist_ok=True)

def run():
    bad = 0; rows = []
    pr, base, d = U.start_server()
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader"])
            pg = U.fake_cloud(b.new_page(viewport={"width": 1280, "height": 900}))
            pg.goto(base + "/"); pg.evaluate("""(L)=>{localStorage.setItem('av4-custom',JSON.stringify(L.filter(k=>k.art==='welt').map(k=>k.inhalt)));localStorage.setItem('av-custom-1',JSON.stringify(L.filter(k=>k.art==='strasse').map(k=>k.inhalt)));}""", EIGENE)
            for mode in ("welt", "strasse"):
                pg.goto(base + f"/{mode}/allein"); pg.wait_for_timeout(1200)
                opts = pg.eval_on_selector("#lvsel", "e=>[...e.options].map(o=>[o.value,o.textContent])")
                ZUF = int(os.environ.get("ZUFALL", "6"))
                if os.environ.get("LEVELS") == "0": opts = [o for o in opts if o[1].startswith("✎")]
                for v, name in opts + [("zufall%d" % k, "⚄ Zufall %d" % (k + 1)) for k in range(ZUF)]:
                    if v.startswith("zufall"):
                        if pg.is_visible('#viewsw button[data-v="karte"]'): pg.click('#viewsw button[data-v="karte"]')
                        pg.click("text=⚄ Zufall"); pg.wait_for_timeout(3500 if mode == "strasse" else 2500)
                    else: pg.select_option("#lvsel", v); pg.wait_for_timeout(700)
                    pl = pg.evaluate("window.__avA && window.__avA.platz ? window.__avA.platz() : null")
                    hs = None
                    if pg.is_visible('#viewsw button[data-v="cockpit"]'):
                        pg.click('#viewsw button[data-v="cockpit"]'); pg.wait_for_timeout(1600)
                        hs = pg.evaluate("window.__avHouses ? window.__avHouses() : null")
                        pg.click('#viewsw button[data-v="karte"]') if pg.is_visible('#viewsw button[data-v="karte"]') else None; pg.wait_for_timeout(300)
                    hb = [h for h in (hs or []) if h["on"] >= 2]
                    err = (pl is None) or pl["left"] != 0 or bool(hb)
                    bad += err
                    rows.append((mode, name, pl, len(hs or []), hb[:3], err))
                    if BILDER or err:
                        try: pg.query_selector("#map").screenshot(path=os.path.join(OUT, f"{mode}-{v}.png"))
                        except Exception: pass
            b.close()
    finally: pr.kill()
    for mode, name, pl, nh, hb, err in rows:
        print(("✗ " if err else "  ") + f"{mode:7} {name[:34]:34} Bäume {pl and pl['trees']:>4} weg {pl and pl['pruned']:>3} übrig belegt {pl and pl['left']:>2} · Häuser 3D {nh:>3} auf belegt {len(hb)} {hb if hb else ''}")
    print(f"\n{len(rows)} Karten, {bad} mit Fehler"); return bad

if __name__ == "__main__": sys.exit(1 if run() else 0)
