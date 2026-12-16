"""Holt die Kartenbilder aus dem fertigen Spiel (dist/index.html) für die Druckvorlagen.
Ergebnis: druck/karten.json mit sauberen SVGs (ohne Griffe, ohne «zieh mich»), je Strassen-Level, Welt und die Auftragskarte."""
import json, os, re, sys
from playwright.sync_api import sync_playwright
# eigener Browser (z. B. CHROME=/usr/bin/google-chrome), falls der von Playwright fehlt
LAUNCH = {"executable_path": os.environ["CHROME"], "args": ["--no-sandbox"]} if os.environ.get("CHROME") else {}
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAME = "file://" + os.path.join(ROOT, "dist", "index.html")
CLEAN = """(()=>{const s=document.getElementById('map').cloneNode(true);
  s.querySelectorAll('.hit,.bauhit,.pichit,.bauov,.selhit,.vlab').forEach(e=>e.remove());
  [...s.querySelectorAll('text')].filter(t=>/zieh mich/.test(t.textContent)).forEach(t=>t.remove());
  ['width','height','style','id'].forEach(a=>s.removeAttribute(a));
  return s.outerHTML;})()"""
# Die Levelwahl ist ein verstecktes Klappmenü (sichtbar sind die Ordner): Wert setzen und «change» auslösen
def waehle(pg, v):
    pg.evaluate("v=>{const s=document.getElementById('lvsel');s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}))}", str(v))
def prefix(svg, p):
    ids = set(re.findall(r'id="([^"]+)"', svg))
    for i in ids:
        svg = svg.replace(f'id="{i}"', f'id="{p}-{i}"').replace(f'url(#{i})', f'url(#{p}-{i})').replace(f'href="#{i}"', f'href="#{p}-{i}"')
    return svg
out = {"strasse": [], "welt": [], "auftrag": None}
with sync_playwright() as pw:
    b = pw.chromium.launch(**LAUNCH); pg = b.new_page(viewport={"width": 1400, "height": 900})
    for mode in ["strasse", "welt"]:
        pg.goto(GAME + "#" + mode); pg.wait_for_timeout(1200)
        if mode == "strasse": pg.evaluate("window.DRUCK_KARTE=1"); waehle(pg, "1"); pg.wait_for_timeout(500)
        n = pg.evaluate("Math.max(...[...document.querySelectorAll('#lvsel option')].filter(o=>!o.textContent.startsWith('✎')).map(o=>+o.value))+1")
        for i in range(n):
            waehle(pg, str(i)); pg.wait_for_timeout(500)
            out[mode].append({"name": pg.text_content("#lvname"), "svg": prefix(pg.evaluate(CLEAN), f"{mode[0]}{i}")})
            print(mode, i + 1, out[mode][-1]["name"], len(out[mode][-1]["svg"]))
    import subprocess
    # Im Spiel stehen nur noch die Hauptkarten im Menü (textWahl). Die Level-Anleitungen (1b) brauchen alle Strassen-Levels:
    # die übrigen als eigene Levels laden und abholen
    alle = json.loads(subprocess.run(["node", "-e", 'import("./src/levels/strasse.js").then(S=>process.stdout.write(JSON.stringify(S.LEVELS)))'], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    da = {e["name"] for e in out["strasse"]}
    name = lambda t: re.search(r"^name:\s*(.*)$", t, re.M).group(1).strip()
    rest = [t for t in alle if name(t) not in da]
    if rest:
        pg.goto(GAME + "#strasse"); pg.wait_for_timeout(800); pg.evaluate("t=>localStorage.setItem('av-custom-1',JSON.stringify(t))", rest); pg.reload(); pg.wait_for_timeout(1200)
        pg.evaluate("window.DRUCK_KARTE=1")
        for k, t in enumerate(rest):
            v = pg.evaluate("n=>[...document.querySelectorAll('#lvsel option')].find(o=>o.textContent.trim().endsWith(n)).value", name(t)); waehle(pg, v); pg.wait_for_timeout(500)
            out["strasse"].append({"name": pg.text_content("#lvname"), "svg": prefix(pg.evaluate(CLEAN), f"s{len(out['strasse'])}")})
            print("strasse", len(out["strasse"]), out["strasse"][-1]["name"])
        pg.evaluate("localStorage.removeItem('av-custom-1')")
    # Kachel-Sortiment: eigene Welt aus druck/sortiment-liste.js
    st = subprocess.run(["node", "-e", 'import("./druck/sortiment-liste.js").then(S=>process.stdout.write(S.sortimentText()))'], cwd=ROOT, capture_output=True, text=True, check=True).stdout
    pg.goto(GAME + "#welt"); pg.wait_for_timeout(800); pg.evaluate("t=>localStorage.setItem('av4-custom',JSON.stringify([t]))", st); pg.reload(); pg.wait_for_timeout(1200)
    v = pg.evaluate("[...document.querySelectorAll('#lvsel option')].find(o=>o.textContent.includes('Kachel-Sortiment')).value"); waehle(pg, v); pg.wait_for_timeout(1200)
    out["sortiment"] = {"name": "Kachel-Sortiment", "svg": prefix(pg.evaluate(CLEAN), "k")}
    pg.evaluate("localStorage.removeItem('av4-custom')"); print("sortiment", len(out["sortiment"]["svg"]))
    # Strassenvarianten: eigene Levels aus druck/varianten-liste.js
    vr = json.loads(subprocess.run(["node", "-e", 'import("./druck/varianten-liste.js").then(S=>process.stdout.write(JSON.stringify(S.VARIANTEN)))'], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    pg.goto(GAME + "#strasse"); pg.wait_for_timeout(800); pg.evaluate("t=>localStorage.setItem('av-custom-1',JSON.stringify(t))", [t for _, t in vr]); pg.reload(); pg.wait_for_timeout(1200)
    out["varianten"] = []
    for k, (n, t) in enumerate(vr):
        v = pg.evaluate("n=>[...document.querySelectorAll('#lvsel option')].find(o=>o.textContent.trim().endsWith(n)).value", t.split("\n")[0][6:]); waehle(pg, v); pg.wait_for_timeout(500)
        out["varianten"].append({"name": n, "text": t, "svg": prefix(pg.evaluate(CLEAN), f"v{k}")})
    pg.evaluate("localStorage.removeItem('av-custom-1')"); print("varianten", len(out["varianten"]))
    pg.goto(GAME + "#auftrag"); pg.wait_for_timeout(1500)
    out["auftrag"] = {"name": "Aufträge", "svg": prefix(pg.evaluate(CLEAN), "a")}
    b.close()
os.makedirs(os.path.join(ROOT, "druck"), exist_ok=True)
json.dump(out, open(os.path.join(ROOT, "druck", "karten.json"), "w"), ensure_ascii=False)
print("ok")
