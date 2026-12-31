"""Aneinander vorbei · Gesamttest der Bedienung auf verschiedenen Geräten.
Startet einen Testserver, prüft Startseite, alle Levels, Einstellungen, Steuerung, Cockpit, Baukasten,
Speichern/Laden, Mehrspiel und gemeinsames Bauen. Schreibt test/bericht.json und Bildschirmfotos nach test/fotos/.
Aufruf:  python3 test/ui-test.py [dist/index.html]      (braucht: pip install playwright && playwright install chromium)"""
import json, os, re, shutil, subprocess, sys, time, socket, tempfile
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAME = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "dist", "index.html")
FOTO = os.path.join(ROOT, "test", "fotos"); os.makedirs(FOTO, exist_ok=True)
DEVICES = [
    ("Desktop 1280", dict(viewport={"width": 1280, "height": 900})),
    ("Laptop 1024", dict(viewport={"width": 1024, "height": 700})),
    ("Tablet hoch", dict(viewport={"width": 820, "height": 1180}, has_touch=True, is_mobile=True, device_scale_factor=2, user_agent="Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")),
    ("Tablet quer", dict(viewport={"width": 1180, "height": 820}, has_touch=True, is_mobile=True, device_scale_factor=2)),
    ("Handy iPhone", dict(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True, device_scale_factor=3, user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")),
    ("Handy klein", dict(viewport={"width": 360, "height": 640}, has_touch=True, is_mobile=True, device_scale_factor=2, user_agent="Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36")),
]
R = []          # Ergebnisse
def check(dev, area, name, ok, detail=""):
    R.append({"gerät": dev, "bereich": area, "test": name, "ok": bool(ok), "detail": str(detail)[:900]})
    if not ok: print(f"  ✗ [{dev}] {area}: {name} {detail}"[:400])

def free_port():
    s = socket.socket(); s.bind(("", 0)); p = s.getsockname()[1]; s.close(); return p

def start_server():
    d = tempfile.mkdtemp(prefix="av-test-"); shutil.copy(GAME, os.path.join(d, "Aneinander vorbei.html")); shutil.copy(os.path.join(ROOT, "server", "server.js"), d)
    port = free_port(); env = dict(os.environ, PORT=str(port))
    pr = subprocess.Popen(["node", "server.js"], cwd=d, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    time.sleep(1.0); return pr, f"http://localhost:{port}", d

# ---------- Hilfen ----------
CLOUD = []  # nachgebaute Online-Sammlung (Supabase) für die Tests
BILDER = {}  # Tabelle «bilder» (Zeichnungen getrennt)
RPC = []
def fake_cloud(target):
    import urllib.parse as up
    def h(route):
        rq = route.request; u = up.urlparse(rq.url); q = dict(up.parse_qsl(u.query)); key = rq.headers.get("x-schluessel", "")
        ident = q.get("id", "").replace("eq.", "")
        # Zeichnungen (Tabelle «bilder»): getrennt gespeichert
        if u.path.endswith("/bilder"):
            if rq.method == "GET":
                hs = q.get("hash", "")[4:-1].split(",") if q.get("hash", "").startswith("in.(") else []
                return route.fulfill(status=200, content_type="application/json", body=json.dumps([b for h_, b in BILDER.items() if h_ in hs]))
            d = json.loads(rq.post_data or "{}"); BILDER.setdefault(d.get("hash"), d); return route.fulfill(status=201, body="")
        # andere Tabellen (z. B. Spielverlauf «spuren»): nur annehmen
        if "/rest/v1/" in u.path and not u.path.endswith("/karten") and "/rpc/" not in u.path:
            return route.fulfill(status=201 if rq.method == "POST" else 200, content_type="application/json", body="[]")
        if rq.method == "GET":
            ids = ident[4:-1].split(",") if ident.startswith("in.(") else None
            rows = [r for r in CLOUD if (not ident or (r["id"] in ids if ids is not None else r["id"] == ident)) and ("art" not in q or r["art"] == q["art"][3:])]
            cols = q.get("select", "*").split(","); out = [{k: r.get(k) for k in cols} if cols != ["*"] else r for r in rows]
            return route.fulfill(status=200, content_type="application/json", body=json.dumps(out))
        if "/rpc/" in u.path:
            RPC.append((u.path.rsplit("/", 1)[-1], json.loads(rq.post_data or "{}"))); return route.fulfill(status=204, body="")
        if rq.method == "POST":
            d = json.loads(rq.post_data or "{}"); d["key"] = key; d["geaendert"] = time.strftime("%Y-%m-%dT%H:%M:%SZ"); CLOUD.insert(0, d); return route.fulfill(status=201, body="")
        if rq.method == "PATCH":
            r = next((r for r in CLOUD if r["id"] == ident and r["key"] == key), None)
            if r: r.update(json.loads(rq.post_data or "{}"))
            return route.fulfill(status=204, body="")
        if rq.method == "DELETE":
            CLOUD[:] = [r for r in CLOUD if not (r["id"] == ident and r["key"] == key)]; return route.fulfill(status=204, body="")
        return route.fulfill(status=405, body="")
    target.route("**/*supabase.co/**", h); return target

def errs_of(pg):
    E = []; pg.on("pageerror", lambda e: E.append(str(e))); pg.on("console", lambda m: m.type == "error" and E.append(m.text)); return E
def overflow(pg):
    return pg.evaluate("document.documentElement.scrollWidth - innerWidth")
def layout_issues(pg, touch):
    return pg.evaluate("""(touch)=>{const out=[];const vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=="hidden"&&!e.closest("[hidden]")&&!e.closest(".scanwrap")};
      document.querySelectorAll("button, select, a.btnlink, input[type=checkbox]").forEach(e=>{if(!vis(e))return;const r=e.getBoundingClientRect();
        const name=(e.textContent||"").trim()||e.getAttribute("aria-label")||e.title||(e.closest("label")?e.closest("label").textContent.trim():"")||(e.querySelector("img,svg")?"Bild":"");
        if(!name)out.push("ohne Beschriftung: "+e.outerHTML.slice(0,80));
        if(r.right>innerWidth+1||r.left<-1){if(!e.closest("#mapwrap,.chips,.dchips,.piclib,.levels select"))out.push("ragt hinaus: "+name.slice(0,30)+" "+Math.round(r.left)+".."+Math.round(r.right));}
        if(touch&&e.tagName!=="INPUT"&&(r.height<30||r.width<30)&&!e.closest(".frow,.step,.ilist,.insp,.vcard,.row,#ed,#bau,.bgrid,.palette,.netassign,.saves"))out.push("klein ("+Math.round(r.width)+"×"+Math.round(r.height)+"): "+name.slice(0,30));
        if(e.tagName==="BUTTON"&&e.scrollWidth>e.clientWidth+2&&e.clientWidth>0)out.push("Text abgeschnitten: "+name.slice(0,30));});
      return out;}""", touch)
def knopf_da(pg, sel):
    """Macht einen Knopf erreichbar: ☰ Menü aufklappen oder «🗂 Karten» öffnen, wenn er dort drin liegt"""
    tipp = pg.click if not pg.evaluate("navigator.maxTouchPoints") else pg.tap
    if sel == "#meineBtn":
        if not pg.query_selector("#reiter-eigene"): tipp("#kartenBtn"); pg.wait_for_timeout(250)
        tipp("#reiter-eigene"); pg.wait_for_timeout(250)
    elif pg.evaluate("s=>{const m=document.getElementById('menue'),e=document.querySelector(s);return !!(m&&m.hidden&&e&&m.contains(e))}", sel) if not re.search(r"has-text|text=", sel) else False:
        tipp("#menueBtn"); pg.wait_for_timeout(120)
    return pg.is_visible(sel)
def tap_el(pg, sel, touch):
    knopf_da(pg, sel)
    if touch: pg.tap(sel)
    else: pg.click(sel)
def svg_client(pg, x, y):
    return pg.evaluate(f"""(()=>{{const s=document.getElementById("map"),P=s.createSVGPoint();P.x={x};P.y={y};let q=P.matrixTransform(s.getScreenCTM());
      window.scrollBy(0,q.y-innerHeight*.45);const w=document.getElementById("mapwrap");w.scrollLeft+=q.x-w.getBoundingClientRect().left-w.clientWidth/2;
      q=P.matrixTransform(s.getScreenCTM());return [q.x,q.y]}})()""")
def svg_tap(pg, x, y, touch):
    X, Y = svg_client(pg, x, y); pg.wait_for_timeout(60); X, Y = svg_client(pg, x, y)
    if touch: pg.touchscreen.tap(X, Y)
    else: pg.mouse.click(X, Y)
    pg.wait_for_timeout(250)
def drag(pg, cdp, pts, touch, hold=True):
    if touch:
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": pts[0][0], "y": pts[0][1]}]})
        if hold: pg.wait_for_timeout(330)  # Finger kurz halten = malen (wischen ohne Halten scrollt)
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            for s in range(1, 5): cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x0 + (x1 - x0) * s / 4, "y": y0 + (y1 - y0) * s / 4}]}); pg.wait_for_timeout(15)
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    else:
        pg.mouse.move(*pts[0]); pg.mouse.down()
        for p in pts[1:]: pg.mouse.move(*p, steps=5)
        pg.mouse.up()
    pg.wait_for_timeout(400)
# 3D-Welt: Rahmen fertig aufgebaut? Häuser, die im Plan der 3D-Welt auf Strasse, Gleis oder Wasser stehen (gleiche Rechnung wie tools/welt3d-pruefung/plantest.mjs)
RAHMEN_DA = "() => { const f = document.querySelector('#ckView iframe'); return !!(f && f.contentWindow && f.contentWindow.__av3dRahmen); }"
HAEUSER = """() => { const P = document.querySelector('#ckView iframe').contentWindow.AV.spielstand.P;
  const auf = P.haeuser.filter(h => P.baender.some(b => /strasse|gleis|wasser/.test(b.art) && b.p.some(q => { const C = Math.cos(h.ry), S = Math.sin(h.ry), x = q[0] - h.x, z = q[1] - h.z, u = Math.abs(C * x - S * z), v = Math.abs(S * x + C * z);
    return Math.hypot(Math.max(0, u - h.l / 2), Math.max(0, v - h.t / 2)) < Math.min(q[2], q[3]) - 0.25; })));
  return { n: P.haeuser.length, auf: auf.map(h => h.name || h.x.toFixed(0) + '/' + h.z.toFixed(0)) }; }"""
def clock(pg): return pg.text_content("#clocktxt")
def lvpick(pg, *a, **kw):  # Klappmenü ist in Kachel/Strasse versteckt (Levelwahl über die zwei Ordner)
    pg.evaluate("document.getElementById('lvsel').hidden=false"); pg.select_option("#lvsel", *a, **kw)
    pg.evaluate("e=>{e=document.getElementById('lvsel');if(e)e.hidden=true}")
def sel_label(pg): return pg.eval_on_selector("#lvsel", "e=>e.options[e.selectedIndex].textContent")

# ---------- Teile des Tests ----------
def t_start(dev, pg, base, touch):
    A = "Startseite"; pg.goto(base); pg.wait_for_timeout(500)
    tap_el(pg, '[data-wo="digital"]', touch)
    check(dev, A, "Fünf Schritte: Form, Verkehrsmittel, Einzeln/Mehrspieler, Spielen/Bauen, Digital/Analog", all(pg.is_visible(f"text={t}") for t in ["Spiel wählen", "Normal", "Schiene", "Einzeln", "Mehrspieler", "Bauen", "Digital", "Analog"]))
    pg.wait_for_timeout(600); links = []
    # Auswahl in vier Schritten: Form → Verkehrsmittel (+ Hinüber/Aufträge) → Einzeln/Mehrspieler → Spielen/Bauen → «Los!»
    for wie in ("einzel", "mehr"):
        tap_el(pg, f'[data-wie="{wie}"]', touch)
        for was in ("spielen", "bauen"):
            tap_el(pg, f'[data-was="{was}"]', touch)
            for form in ("normal", "kachel", "wabe"):
                tap_el(pg, f'[data-form="{form}"]', touch)
                for vm in ("strasse", "schiene", "wasser", "luft", "alle"):
                    if vm == "alle" and was == "spielen" and form != "kachel":  # fertige Karten gibt es nur als Kachel, bauen geht überall
                        check(dev, A, f"{wie}/{form}: «Alles zusammen» nur beim Bauen", not pg.query_selector('[data-vm="alle"]')); continue
                    tap_el(pg, f'[data-vm="{vm}"]', touch)
                    zus = vm == "strasse"
                    check(dev, A, f"{form}/{vm}: Zusatz nur bei Strasse (Normal: Hinüber, Kachel/Wabe: Aufträge)", pg.is_visible("button.zusatz:not([disabled])") == zus)
                    for z in ((False, True) if zus else (False,)):
                        if z: tap_el(pg, "button.zusatz", touch)
                        links += pg.eval_on_selector_all("#wahl a.los", "e=>e.map(a=>a.textContent+'|'+a.getAttribute('href'))")
                        if z: tap_el(pg, "button.zusatz", touch)
            check(dev, A, f"{wie}/{was}: «Los!» da", pg.eval_on_selector_all("#wahl .los", "e=>e.filter(x=>x.offsetWidth>0).length") == 1)
    check(dev, A, "alle Spielarten verlinkt", all(any(k in l for l in links) for k in ["strasse/allein", "welt/allein", "auftrag/allein", "landschaft/allein?form=strecke", "landschaft/allein?form=kachel", "strasse/leitung", "welt/leitung", "bauen-landschaft/leitung?form=strecke&welt=strasse", "bauen-landschaft/leitung?form=kachel&welt=alle", "bauen-landschaft/leitung?form=strecke&welt=strasse&art=hinueber", "bauen-landschaft/leitung?form=kachel&welt=strasse&art=auftrag", "hinueber/allein", "waben/allein", "bahn/allein?form=strecke", "kanal/allein?form=kachel", "flug/allein?form=waben", "landschaft/allein?form=kachel&welt=schiene", "flug/leitung?form=strecke", "waben-auftrag/allein", "waben-auftrag/leitung", "landschaft/allein?form=waben&welt=strasse&art=auftrag", "bauen-landschaft/leitung?form=waben&welt=strasse&art=auftrag", "bauen-landschaft/leitung?form=kachel&welt=schiene", "bauen-landschaft/leitung?form=waben&welt=strasse"]), links)
    check(dev, A, "kein Zeichnungssymbol bei «Bauen»", not any("✎" in l for l in links))
    check(dev, A, "nichts ragt seitlich hinaus", overflow(pg) <= 1, overflow(pg))
    check(dev, A, "Server-Gerät: Kachel «Verwaltung» mit Link", pg.is_visible("#vwlink") and pg.get_attribute("#vwlink", "href") == "/verwaltung")
    check(dev, A, "Server-Gerät: Kachel «Geräte»", pg.is_visible("#geraete"))
    tap_el(pg, '[data-wo="analog"]', touch); pg.wait_for_timeout(150)
    check(dev, A, "Analog: Downloadseite sichtbar, QR-Code versteckt", pg.is_visible("text=Dokumente zum Downloaden") and not pg.is_visible("#hubqr"))
    dl = pg.eval_on_selector_all("a.druck", "e=>e.map(a=>a.href)")
    tap_el(pg, '[data-wo="digital"]', touch); pg.wait_for_timeout(150)
    check(dev, A, "Analog: immer die neuste Version online", len(dl) >= 8 and all("/releases/latest/download/Druckvorlage-" in u and " " not in u and "%20" not in u for u in dl), dl[:2])
    # Vollbild: nur auf Handy und Tablet, an und wieder aus
    if touch:
        vis = pg.is_visible("#vollbild"); check(dev, A, "Vollbild-Knopf da (Handy, Tablet)", vis)
        if vis:
            tap_el(pg, "#vollbild", touch); pg.wait_for_timeout(400)
            on = pg.evaluate("!!document.fullscreenElement"); check(dev, A, "Vollbild geht an", on and pg.get_attribute("#vollbild", "aria-pressed") == "true")
            tap_el(pg, "#vollbild", touch); pg.wait_for_timeout(400)
            check(dev, A, "Vollbild geht wieder aus", not pg.evaluate("!!document.fullscreenElement"))
    else: check(dev, A, "kein Vollbild-Knopf am Computer", not pg.query_selector("#vollbild"))
    li = layout_issues(pg, touch); check(dev, A, "Knöpfe beschriftet, gross genug, nicht abgeschnitten", not li, li[:6])
    pg.screenshot(path=os.path.join(FOTO, f"{dev}-start.png"), full_page=True)

def play_to_end(pg, touch, n=60):
    """Spielt das Level fertig: eines nach dem anderen fährt, die anderen warten. So kommt niemand jemandem in die Quere."""
    dran = 0
    for _ in range(n):
        if "Wiederholung" in pg.text_content("#msg"): return True
        offen = [k for k in range(pg.eval_on_selector_all("#dchips button", "e=>e.length")) if not pg.eval_on_selector(f"#card{k}", "e=>e.classList.contains('done')")]
        if offen and dran not in offen: dran = offen[0]
        for k in offen:
            pg.evaluate("([k,b])=>{document.querySelectorAll('#dchips button')[k].click();for(let i=0;i<12;i++)document.getElementById(b).click()}", [k, "dplus" if k == dran else "dminus"])  # gesperrte Knöpfe tun nichts
        if pg.is_enabled("#go"): pg.click("#go")
        pg.wait_for_timeout(650)
        if "gilt nicht" in pg.text_content("#msg") and offen: dran = offen[(offen.index(dran) + 1) % len(offen)]
    return "Wiederholung" in pg.text_content("#msg")

def t_wiederholung(dev, pg, base, touch):
    E = errs_of(pg)
    for mode, A in (("strasse", "Eine Strasse"), ("welt", "Kachelwelt")):
        pg.goto(f"{base}/{mode}/allein"); pg.wait_for_timeout(1200)
        ok = play_to_end(pg, touch); c_end = clock(pg); pg.wait_for_timeout(1500)
        check(dev, A, "Schluss: «▶ Wiederholung» da, läuft nicht von selbst", ok and clock(pg) == c_end and "Wiederholung im Zeitraffer" not in pg.text_content("#msg"))
        if not ok: continue
        pg.click("#msg button:has-text('Wiederholung')"); pg.wait_for_timeout(300); c1 = clock(pg)
        check(dev, A, "Wiederholung beginnt am Anfang", "Zeitraffer" in pg.text_content("#msg") and c1 != c_end and pg.is_disabled("#go") and pg.is_disabled("#undo"), (c1, c_end))
        pg.click("#msg button:has-text('schneller')"); pg.wait_for_timeout(150)
        check(dev, A, "Wiederholung: «🐇 schneller» wählbar", "schnell" in pg.text_content("#msg") and pg.is_visible("#msg button:has-text('langsamer')"))
        pg.wait_for_timeout(1500)
        check(dev, A, "Wiederholung: Spur der gefahrenen Wege", pg.eval_on_selector_all(".trail polyline", "e=>e.length") > 0)
        for _ in range(60):
            pg.wait_for_timeout(300)
            if "Zeitraffer" not in pg.text_content("#msg"): break
        check(dev, A, "Wiederholung endet beim Schluss", clock(pg) == c_end and "Alle" in pg.text_content("#msg"), (clock(pg), pg.text_content("#msg")[:60]))
        pg.click("#msg button:has-text('Wiederholung')"); pg.wait_for_timeout(900); pg.click("#msg button:has-text('Stopp')"); pg.wait_for_timeout(300)
        check(dev, A, "Wiederholung: «■ Stopp» springt zum Schluss", clock(pg) == c_end and "Wiederholung" in pg.text_content("#msg"))
    if dev.startswith("Desktop"):  # Aufträge: eigene kleine Welt mit Feierabend 7:36, dann Wiederholung
        A = "Aufträge"; TA = "name: Kurz\nstart: 7:30\nkarte: 3 1\nkachel: 0 0 Dorfstrasse E\nkachel: 1 0 Dorfstrasse EW\nkachel: 2 0 Dorfstrasse W\nort: A 0 0 N\nort: B 2 0 N\nfahrzeug: Pizzakurier | P | A → B | |\nfeierabend: 7:36\nauftrag: pizza | 7:30 | A → B | 7:45 | Zwei Pizzas"
        pg.goto(f"{base}/"); pg.evaluate("t=>localStorage.setItem('av4-custom-auf',JSON.stringify([t]))", TA)
        pg.goto(f"{base}/auftrag/allein"); pg.wait_for_timeout(1200)
        if pg.is_visible("#audlg"): tap_el(pg, '#audlg .aucard[data-k="pizza"]', touch); tap_el(pg, '#audlg .austufe [data-st="1"]', touch); tap_el(pg, "#auGo", touch); pg.wait_for_timeout(600)
        check(dev, A, "Aufträge: Knopf «🗂 Karten» mit Reiter «Eigene Karten» wie in der Kachelwelt", pg.is_visible("#kartenBtn") and knopf_da(pg, "#meineBtn")); pg.click("#lcX")
        v = pg.eval_on_selector("#lvsel", "e=>([...e.options].find(o=>o.textContent.includes('Kurz'))||{}).value")
        if v is not None: lvpick(pg, v); pg.wait_for_timeout(1000)
        for _ in range(20):
            if "Feierabend um" in pg.text_content("#msg"): break
            if pg.is_enabled("#go"): pg.click("#go")
            pg.wait_for_timeout(600)
        c_end = clock(pg); ok = "Wiederholung" in pg.text_content("#msg")
        check(dev, A, "Feierabend: «▶ Wiederholung» da, läuft nicht von selbst", ok, pg.text_content("#msg")[:90])
        if ok:
            pg.click("#msg button:has-text('Wiederholung')"); pg.wait_for_timeout(400)
            check(dev, A, "Wiederholung beginnt am Anfang", "Zeitraffer" in pg.text_content("#msg") and clock(pg) != c_end)
            pg.click("#msg button:has-text('Stopp')"); pg.wait_for_timeout(400)
            check(dev, A, "«■ Stopp»: zurück zum Feierabend", clock(pg) == c_end and "Feierabend" in pg.text_content("#msg"))
    check(dev, "Wiederholung", "keine Fehler im Browser", not E, E[:3])

def t_mode(dev, pg, base, mode, touch):
    A = {"strasse": "Eine Strasse", "welt": "Kachelwelt", "auftrag": "Aufträge"}[mode]; E = errs_of(pg)
    pg.goto(f"{base}/{mode}/allein"); pg.wait_for_timeout(1200)
    if mode == "auftrag":
        check(dev, A, "Start: Wahl Pizza/Taxi/Pakete und Schwierigkeit", pg.is_visible("#audlg") and len(pg.query_selector_all("#audlg .aucard")) == 3 and len(pg.query_selector_all("#audlg .austufe button")) == 3)
        if pg.is_visible("#audlg"): tap_el(pg, '#audlg .aucard[data-k="taxi"]', touch); tap_el(pg, '#audlg .austufe [data-st="1"]', touch); tap_el(pg, "#auGo", touch); pg.wait_for_timeout(800)
        check(dev, A, "nach der Wahl: nur Taxi, leicht", not pg.is_visible("#audlg") and "Taxi" in pg.text_content("#msg") and "leicht" in pg.text_content("#msg"), pg.text_content("#msg")[:80])
    check(dev, A, "lädt ohne Fehler", not E, E[:3])
    check(dev, A, "nichts ragt seitlich hinaus", overflow(pg) <= 1, overflow(pg))
    if mode in ("strasse", "welt"):
        tap_el(pg, "#kartenBtn", touch); pg.wait_for_timeout(500); cards = pg.query_selector_all(".lccard")
        check(dev, A, "🗂 Karten: Kärtchen mit Mini-Karte, nur die eingebauten", 5 <= len(cards) <= 6 and not pg.query_selector(".lccard.own") and pg.query_selector(".lccard .lcmini svg") is not None, len(cards))
        check(dev, A, "🗂 Karten: Reiter «Hauptkarten» und «Eigene Karten», Knopf «Zufall»", all(pg.is_visible(q) for q in ["#reiter-haupt", "#reiter-eigene", "#zufallBtn"]))
        cards[3].click(); pg.wait_for_timeout(300)
        ok = pg.is_visible("#lcGo") and len(pg.query_selector_all(".lcveh li")) > 0; nm = pg.text_content("#lcPrev h3")
        if pg.is_visible("#lcGo"): pg.click("#lcGo"); pg.wait_for_timeout(600)
        check(dev, A, "Vorschau mit Fahrzeugen, «Spielen» lädt das Level", ok and not pg.is_visible("#lvcards") and sel_label(pg).split("·")[-1].strip()[:8] in nm, (nm, sel_label(pg)))
        lvpick(pg, index=0); pg.wait_for_timeout(300)
    li = layout_issues(pg, touch); check(dev, A, "Knöpfe beschriftet, gross genug, nicht abgeschnitten", not li, li[:8])
    check(dev, A, "Kopfzeile: Start, Titel, Levelwahl, Uhr sichtbar", all(pg.is_visible(s) for s in ["#back", "h1", "#clockbox"]) and pg.is_visible("#kartenBtn") and pg.is_visible("#menueBtn") and pg.is_visible("#grossbild"))
    dock = pg.eval_on_selector("#dock", "e=>{const r=e.getBoundingClientRect();return [r.top,r.bottom,innerHeight]}")
    check(dev, A, "Steuerleiste unten fest und ganz sichtbar", dock[1] <= dock[2] + 1 and dock[0] > dock[2] * .55, dock)
    if mode == "welt":  # ⚑ Problem melden: kleines Feld, Spiel läuft weiter, schickt Karte und Welt
        c0 = clock(pg); n0 = len(RPC); tap_el(pg, "#melden", touch); pg.wait_for_timeout(300)
        check(dev, A, "⚑ Problem: kleines Feld beim Knopf", pg.is_visible(".meldpop") and pg.is_visible("#dock"))
        pg.fill("#meldTx", "Test-Meldung"); tap_el(pg, ".meldpop [data-s]", touch); pg.wait_for_timeout(1500)
        got = [a for f, a in RPC[n0:] if f == "problem_melden"]
        check(dev, A, "⚑ Problem: gesendet mit Bild und Welt, Feld zu", bool(got) and got[0]["text"] == "Test-Meldung" and got[0]["bild"].startswith("data:image/jpeg") and len(got[0]["inhalt"]) > 50 and pg.text_content("#lvname").strip()[:12] in got[0]["inhalt"] and not pg.is_visible(".meldpop") and clock(pg) == c0,
              (len(got), got and len(got[0]["bild"]), got and len(got[0]["inhalt"])))
    pg.screenshot(path=os.path.join(FOTO, f"{dev}-{mode}.png"))
    # alle Levels durchgehen
    opts = pg.eval_on_selector_all("#lvsel option", "e=>e.map(o=>o.value)"); bad = []
    for v in opts:
        lvpick(pg, v); pg.wait_for_timeout(250)
        eigen = "✎" in sel_label(pg)  # eigene Welt startet leer
        ok = pg.eval_on_selector_all("#map *", "e=>e.length") > (5 if eigen else 30) and (eigen or (pg.eval_on_selector_all(".card", "e=>e.length") > 0 and pg.eval_on_selector_all(".dchip", "e=>e.length") > 0))
        if not ok or E: bad.append((v, sel_label(pg), E[-1:] if E else ""))
    check(dev, A, f"alle {len(opts)} Levels laden (Karte, Personen, Steuerleiste)", not bad, bad[:4])
    first = pg.evaluate("(()=>{const o=[...document.querySelectorAll('#lvsel option')].find(o=>!o.closest('optgroup')||o.closest('optgroup').label!=='Lernpfad');return o?o.value:null})()") or opts[0]
    lvpick(pg, first); pg.wait_for_timeout(300)
    # Steuern über die Leiste
    chips = pg.query_selector_all(".dchip"); k0 = pg.text_content("#dkmh")
    if chips: chips[-1].click(); pg.wait_for_timeout(100)
    check(dev, A, "Fahrzeug in der Leiste wählen", pg.eval_on_selector_all(".dchip[aria-pressed=true]", "e=>e.length") == 1)
    pg.wait_for_timeout(80)
    for _ in range(2):
        if pg.eval_on_selector("#dplus", "e=>!e.disabled"): tap_el(pg, "#dplus", touch); pg.wait_for_timeout(80)
    k1 = pg.text_content("#dkmh"); check(dev, A, "Tempo + in der Leiste", k1 != k0, f"{k0} → {k1}")
    if pg.eval_on_selector("#dminus", "e=>!e.disabled"): tap_el(pg, "#dminus", touch)
    try: pg.wait_for_function("k=>document.getElementById('dkmh').textContent!==k", arg=k1, timeout=2500)
    except Exception: pass
    check(dev, A, "Tempo − in der Leiste", pg.text_content("#dkmh") != k1, f"{k1} → {pg.text_content('#dkmh')}")
    # Ziehen auf der Karte
    pg.evaluate("document.querySelector('.hit[data-i]').scrollIntoView({block:'center',inline:'center'})"); pg.wait_for_timeout(150)
    i0 = pg.eval_on_selector(".hit[data-i]", "e=>e.dataset.i"); kb = pg.text_content(f"#kmh{i0}")
    bx = pg.eval_on_selector(".hit[data-i]", "e=>{const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,r.width,r.height]}")
    cdp = pg.context.new_cdp_session(pg); best = None
    for dx, dy in [(70, 0), (-70, 0), (0, 70), (0, -70)]:
        drag(pg, cdp, [(bx[0], bx[1]), (bx[0] + dx, bx[1] + dy)], touch)
        if pg.text_content(f"#kmh{i0}") != kb: best = (dx, dy); break
    check(dev, A, ("Fahrzeug mit dem Finger ziehen" if touch else "Fahrzeug mit der Maus ziehen") + " stellt Tempo", best is not None, f"{kb} → {pg.text_content(f'#kmh{i0}')}")
    # Runde fahren
    c0 = clock(pg)
    for c in pg.query_selector_all(".dchip"):
        c.click(); pg.wait_for_timeout(80)
        pg.evaluate("for(let k=0;k<2;k++){const b=document.getElementById('dplus');if(b&&!b.disabled)b.click();}")
    tap_el(pg, "#go", touch); pg.wait_for_timeout(4200)
    c1 = clock(pg); check(dev, A, "«Los!» fährt eine Runde (Uhr läuft weiter)", c1 != c0, f"{c0} → {c1}")
    if pg.is_enabled("#undo"): tap_el(pg, "#undo", touch); pg.wait_for_timeout(400)
    check(dev, A, "«Runde zurück»", clock(pg) == c0, f"{clock(pg)} statt {c0}")
    tap_el(pg, "#restart", touch); pg.wait_for_timeout(400); check(dev, A, "«Neu starten»", clock(pg) == c0)
    w0 = pg.eval_on_selector("#map", "e=>e.getBoundingClientRect().width"); tap_el(pg, "#zoomIn", touch); pg.wait_for_timeout(150)
    w1 = pg.eval_on_selector("#map", "e=>e.getBoundingClientRect().width"); tap_el(pg, "#zoomOut", touch)
    check(dev, A, "Karte vergrössern / verkleinern", w1 > w0, f"{w0:.0f} → {w1:.0f}")
    s0 = pg.text_content("#snd"); tap_el(pg, "#snd", touch); check(dev, A, "Ton an/aus", pg.text_content("#snd") != s0); tap_el(pg, "#snd", touch)
    st = pg.query_selector("#storybox summary")
    if st: st.click(); check(dev, A, "Geschichte auf- und zuklappen", True)
    if mode != "strasse":
        tb = pg.query_selector("#extra button:has-text('Verkehr')")
        if tb: knopf_da(pg, "#trafficBtn"); t0 = tb.text_content(); tb.click(); pg.wait_for_timeout(400); tb = pg.query_selector("#extra button:has-text('Verkehr')"); check(dev, A, "Verkehr an/aus", tb and tb.text_content() != t0); knopf_da(pg, "#trafficBtn"); tb and tb.click(); pg.wait_for_timeout(300)
    # Sicht und Cockpit
    tap_el(pg, '#viewsw button[data-v="cockpit"]', touch); pg.wait_for_timeout(1500)
    check(dev, A, "Sicht «Cockpit»: Cockpit da, Karte weg", pg.is_visible("#ck") and not pg.is_visible("#mapbox"))
    # 3D-Welt (src/welt3d.js): das Tempo kommt aus der Steuerleiste, Hupe und Sprechblase liegen im Bild
    pg.wait_for_function(RAHMEN_DA, timeout=60000)
    k0 = pg.text_content("#dkmh"); knopf = "#dplus" if pg.is_enabled("#dplus") else "#dminus"
    tap_el(pg, knopf, touch); pg.wait_for_timeout(150); check(dev, A, "Cockpit: Tempo ändern", pg.text_content("#dkmh") != k0, k0)
    tap_el(pg, "#w3Chat", touch); pg.wait_for_timeout(200); ok = pg.is_visible("#chatbox")
    if ok: pg.click("#chatbox .cbq button")
    pg.wait_for_timeout(200); check(dev, A, "Cockpit: Sprechblase schicken", ok and "Fahr du zuerst" in pg.evaluate("__av3d.name(__av3d.wahl())"))
    pg.evaluate("window.__hup=false;new MutationObserver(()=>{if(!document.getElementById('w3Hup').hidden)window.__hup=true}).observe(document.getElementById('w3Hup'),{attributes:true})")
    tap_el(pg, "#w3Hupe", touch); pg.wait_for_timeout(150); check(dev, A, "Cockpit: Hupe", pg.evaluate("window.__hup"))
    li = layout_issues(pg, touch); check(dev, A, "Cockpit: Knöpfe passen", not li, li[:6])
    pg.screenshot(path=os.path.join(FOTO, f"{dev}-{mode}-cockpit.png"))
    c0 = clock(pg); tap_el(pg, "#go", touch); pg.wait_for_timeout(4200); check(dev, A, "Cockpit: «Los!»", clock(pg) != c0)
    tap_el(pg, '#viewsw button[data-v="welt"]', touch); pg.wait_for_timeout(500); check(dev, A, "Sicht «3D»", pg.is_visible("#ck") and not pg.is_visible("#mapbox"))
    tap_el(pg, '#viewsw button[data-v="draufsicht"]', touch); pg.wait_for_timeout(300); check(dev, A, "Sicht «Draufsicht»", not pg.is_visible("#ck") and pg.is_visible("#mapbox"))
    # Speichern und Laden als Datei
    if pg.query_selector("#kartenBtn"):
        tap_el(pg, "#meineBtn", touch); pg.wait_for_timeout(200); check(dev, A, "«📁 Meine» zeigt eigene Levels und angefangene Spiele", pg.is_visible("#meine") and "Angefangene Spiele" in pg.text_content("#meine"))
        with pg.expect_download() as dl: tap_el(pg, '#meine [data-m="file"]', touch)
    else:
        with pg.expect_download() as dl: pg.evaluate("document.getElementById('solosave').click()")
    path = dl.value.path(); data = json.load(open(path)); check(dev, A, "Speichern als Datei", data.get("kind") in ("strasse", "welt", "auftrag", "hinueber"), data.get("kind"))
    tap_el(pg, "#restart", touch); pg.wait_for_timeout(200)
    pg.set_input_files("#extra input[type=file]", path); pg.wait_for_timeout(600); check(dev, A, "Laden aus Datei", "geladen" in pg.text_content("#msg").lower(), pg.text_content("#msg")[:80])
    check(dev, A, "keine Fehler im Browser", not E, E[:3])

def t_net(b, base, mode):
    dev = "Mehrspiel"; A = {"strasse": "Mehrspiel Strasse", "welt": "Mehrspiel Kachelwelt"}[mode]
    h = fake_cloud(b.new_page(viewport={"width": 1280, "height": 900})); He = errs_of(h); h.goto(f"{base}/{mode}/leitung"); h.wait_for_timeout(1500)
    fv = h.evaluate("(()=>{const o=[...document.querySelectorAll('#lvsel option')].find(o=>!o.closest('optgroup')||o.closest('optgroup').label!=='Lernpfad');return o?o.value:null})()")
    if fv is not None: lvpick(h, fv); h.wait_for_timeout(1000)
    check(dev, A, "Spielleitung: QR-Code und Geräteliste", h.is_visible("#netqr svg") and h.is_visible("#netassign"))
    players = []
    for n, ctx in [("Lea", dict(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)), ("Tim", dict(viewport={"width": 820, "height": 1180}, has_touch=True, is_mobile=True))]:
        c = fake_cloud(b.new_context(**ctx)); pg = c.new_page(); errs = errs_of(pg); pg.goto(f"{base}/{mode}"); pg.wait_for_timeout(800)
        pg.fill("#joinname", n); pg.press("#joinname", "Enter"); pg.wait_for_timeout(1000); players.append((pg, errs))
    h.wait_for_timeout(500); check(dev, A, "zwei Geräte verbunden", h.eval_on_selector_all("#netdevs .chip, #netdevs span", "e=>e.length") >= 2, h.text_content("#netdevs"))
    h.click("#netrandom"); h.wait_for_timeout(600)
    # das erste Level der Kachelwelt hat nur zwei Fahrzeuge: der Reihe nach verteilen, damit beide Geräte sicher eines bekommen
    h.evaluate("[...document.querySelectorAll('#netassign select')].filter(e=>/^na\\d+$/.test(e.id)).forEach((e,i)=>{e.selectedIndex=1+i%2;e.dispatchEvent(new Event('change',{bubbles:true}))})"); h.wait_for_timeout(400)
    h.click("#netstart"); h.wait_for_timeout(800)
    mine = [p.eval_on_selector_all(".card.mine", "e=>e.length") for p, _ in players]
    check(dev, A, "Fahrzeuge zugeteilt, jedes Gerät sieht seine Karte", all(m >= 1 for m in mine), mine)
    p0 = players[0][0]; ci = p0.eval_on_selector(".card.mine", "e=>e.id.replace('card','')")
    p0.evaluate("()=>{const d=document.getElementById('people');if(d)d.open=true;}"); p0.click(f"#chat{ci}"); p0.wait_for_timeout(200); p0.click("#chatbox .cbq button"); h.wait_for_timeout(900)
    check(dev, A, "Sprechblase kommt bei den anderen an", "Fahr du zuerst" in h.inner_html("#map") and "Fahr du zuerst" in players[1][0].inner_html("#map"))
    c0 = h.text_content("#clocktxt")
    # schlechte Verbindung: beim ersten Gerät geht der erste Sendeversuch verloren; «bereit» muss trotzdem ankommen
    lost = {"n": 0}
    def flaky(route):
        if lost["n"] == 0: lost["n"] += 1; route.abort()
        else: route.continue_()
    p0.route("**/send*", flaky)
    for p, _ in players:
        p.evaluate("(()=>{const b=document.getElementById('dplus');if(b&&!b.disabled)b.click();})()")
        p.wait_for_timeout(200); p.click("#go"); p.wait_for_timeout(300)
    h.wait_for_timeout(5000); check(dev, A, "alle bereit → fährt automatisch los (auch wenn ein Senden verloren ging)", h.text_content("#clocktxt") != c0 and lost["n"] == 1, f"{c0} → {h.text_content('#clocktxt')}, verloren: {lost['n']}")
    p0.unroute("**/send*")
    check(dev, A, "Geräte zeigen die gleiche Zeit", all(p.text_content("#clocktxt") == h.text_content("#clocktxt") for p, _ in players), [p.text_content("#clocktxt") for p, _ in players])
    # Verbindung kurz weg (WLAN): das Gerät verbindet sich wieder und bekommt die Änderungen
    p1 = players[1][0]; p1.context.set_offline(True); p1.wait_for_timeout(2500); p1.context.set_offline(False); p1.wait_for_timeout(4000)
    if not h.is_visible("#netview"): h.click("#nettoggle"); h.wait_for_timeout(200)
    h.select_option("#netview", "cockpit"); h.wait_for_timeout(1200)
    check(dev, A, "Sicht «nur Cockpit» gilt auf den Geräten (auch nach kurzer Funkstille)", all(p.is_visible("#ck") and not p.is_visible("#mapbox") for p, _ in players))
    h.select_option("#netview", "frei"); h.wait_for_timeout(800); check(dev, A, "Sicht «frei»: Geräte dürfen umschalten", all(p.is_visible("#viewsw") for p, _ in players))
    h.select_option("#netview", "draufsicht"); h.wait_for_timeout(600)
    h.click("#netsave"); h.wait_for_timeout(600); check(dev, A, "Spielstand auf dem Server speichern", "gespeichert" in h.text_content("#msg").lower() or "spielstand" in h.text_content("#msg").lower(), h.text_content("#msg")[:80])
    h.click("#netload"); h.wait_for_timeout(600); bt = h.query_selector("#netsaves button")
    if bt: bt.click(); h.wait_for_timeout(800)
    check(dev, A, "Spielstand laden", bt is not None and "geladen" in h.text_content("#msg").lower(), h.text_content("#msg")[:80])
    netz = lambda e: "net::ERR" in e or "Failed to load resource" in e  # absichtlich unterbrochene Verbindung
    pe = [x for _, e in players for x in e if not netz(x)]
    check(dev, A, "keine Fehler im Browser", not He and not pe, (He + pe)[:3])
    for p, _ in players: p.context.close()
    h.close()

def t_verwaltung(b, base):
    dev = "Server"; A = "Verwaltung: Probleme"
    W = "name: Gemeldet\nstart: 7:30\nkarte: 3 1\nkachel: 0 0 Dorfstrasse E\nkachel: 1 0 Dorfstrasse EW\nkachel: 2 0 Dorfstrasse W\nort: A 0 0 N\nort: B 2 0 N\nfahrzeug: Auto | Mira | A → B | 7:45 |"
    img = "data:image/svg+xml;base64," + __import__("base64").b64encode(b'<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"><rect width="800" height="500" fill="#cde"/></svg>').decode()
    P = [{"id": "p1", "text": "Bus kommt nicht durch", "art": "welt", "seite": "Kachelwelt", "version": "lokal", "erstellt": "2026-11-20T10:00:00Z", "erledigt": False, "bild": img, "inhalt": W},
         {"id": "p2", "text": "alt", "art": "strasse", "seite": "Eine Strasse", "version": "lokal", "erstellt": "2026-11-19T10:00:00Z", "erledigt": True, "bild": "", "inhalt": ""}]
    pg = b.new_page(viewport={"width": 1280, "height": 900}); E = errs_of(pg)
    def h(route):
        n = route.request.url.rsplit("/", 1)[-1].split("?")[0]
        body = {"verwaltung_liste": [], "verwaltung_probleme": P}.get(n)
        return route.fulfill(status=200, content_type="application/json", body=json.dumps(body)) if body is not None else route.fulfill(status=204, body="")
    pg.route("**/*supabase.co/**", h)
    pg.goto(f"{base}/verwaltung"); pg.wait_for_timeout(600)
    if pg.is_visible("#vwcode"): pg.fill("#vwcode", "1"); pg.press("#vwcode", "Enter"); pg.wait_for_timeout(800)
    pg.click('[data-f="probleme"]'); pg.wait_for_timeout(300)
    check(dev, A, "«nur offene» ist an: nur die offene Meldung", len(pg.query_selector_all(".vwprob")) == 1 and pg.get_attribute("#vwpnur", "aria-pressed") == "true")
    pg.click("#vwpnur"); pg.wait_for_timeout(200); check(dev, A, "«nur offene» aus: alle Meldungen", len(pg.query_selector_all(".vwprob")) == 2)
    h0 = pg.eval_on_selector(".vwprob .vwmini img", "e=>e.getBoundingClientRect().height"); pg.click(".vwprob .vwmini img"); pg.wait_for_timeout(200)
    h1 = pg.eval_on_selector(".vwprob .vwmini img", "e=>e.getBoundingClientRect().height")
    check(dev, A, "Bild antippen: gross", h1 > h0 * 1.5, (h0, h1))
    with pg.context.expect_page() as np: pg.click('.vwprob [data-p="spiel"]')
    g = np.value; g.wait_for_load_state(); g.wait_for_timeout(1800)
    check(dev, A, "«▶ Im Spiel öffnen»: die gemeldete Welt läuft", "/welt/allein" in g.url or "Gemeldet" in (g.text_content("#lvname") or ""), (g.url[:80], g.text_content("#lvname") if g.query_selector("#lvname") else ""))
    check(dev, A, "keine Fehler im Browser", not E, E[:3])
    g.close(); pg.close()

def t_teilen(b, base):
    import base64
    dev = "Mehrspiel"; A = "Level per QR-Code teilen"
    txt = "name: Geteilte Testwelt\nkarte: 3 3\nkachel: 0 1 Dorfstrasse EW\nkachel: 1 1 Dorfstrasse WS\nkachel: 1 2 Dorfstrasse NS\nort: Zuhause 0 1 N\nort: Schule 1 2 E\nfahrzeug: Auto | Mira | Zuhause → Schule | 7:45"
    code = "t" + base64.urlsafe_b64encode(txt.encode()).decode().rstrip("=")
    c = fake_cloud(b.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)); pg = c.new_page(); E = errs_of(pg)
    pg.goto(f"{base}/welt/allein?level={code}"); pg.wait_for_timeout(1800)
    check(dev, A, "geteiltes Level startet auf dem anderen Gerät", "Geteilte Testwelt" in pg.text_content("#lvname") and "level=" not in pg.url, pg.text_content("#lvname"))
    tap_el(pg, "#meineBtn", True); pg.wait_for_timeout(400)
    row = pg.query_selector("#meine .mrow:has-text('Geteilte Testwelt') [data-m=qr]")
    check(dev, A, "liegt bei «Meine» mit Knopf «QR teilen»", row is not None)
    if row: row.tap(); pg.wait_for_timeout(1200)
    check(dev, A, "QR-Code-Fenster mit Adresse zum Level", pg.is_visible("#teilendlg svg"))
    t2 = "name: Geteilte Teststrasse\nstart: 7:30\nstrasse: Dorfstrasse 600\nfahrzeug: Auto | Mira | Zuhause → Bäckerei | rechts | 70 | 7:40"
    pg.goto(f"{base}/strasse/allein?level=t" + base64.urlsafe_b64encode(t2.encode()).decode().rstrip("=")); pg.wait_for_timeout(1800)
    check(dev, A, "auch bei «Eine Strasse»", "Geteilte Teststrasse" in pg.text_content("#lvname"), pg.text_content("#lvname"))
    check(dev, A, "keine Fehler im Browser", not E, E[:3]); c.close()

def t_dienst(b, base):
    dev = "Mehrspiel"; A = "Verkehrsdienst"
    h = fake_cloud(b.new_page(viewport={"width": 1280, "height": 900})); He = errs_of(h); h.goto(f"{base}/welt/leitung"); h.wait_for_timeout(1500)
    v = h.eval_on_selector("#lvsel", "e=>{const o=[...e.options].find(o=>o.textContent.includes('Blaulicht'));return o?o.value:null}")
    lvpick(h, v); h.wait_for_timeout(1000)
    c = fake_cloud(b.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)); pg = c.new_page(); errs = errs_of(pg)
    pg.goto(f"{base}/welt"); pg.wait_for_timeout(800); pg.fill("#joinname", "Pia"); pg.press("#joinname", "Enter"); pg.wait_for_timeout(1200)
    check(dev, A, "Spielleitung kann den Verkehrsdienst zuteilen", h.query_selector("#nadienst") is not None)
    pid = h.eval_on_selector("#nadienst", "e=>{const o=[...e.options].find(o=>o.textContent.includes('Pia'));return o?o.value:''}")
    h.select_option("#nadienst", pid); h.wait_for_timeout(300); h.click("#netstart"); h.wait_for_timeout(1000)
    check(dev, A, "Gerät sieht den Knopf «👮 Verkehrsdienst»", knopf_da(pg, "#dienstBtn") and "Verkehrsdienst" in pg.text_content("#netstatus"), pg.text_content("#netstatus"))
    tap_el(pg, "#dienstBtn", True); pg.wait_for_timeout(200); svg_tap(pg, 5 * 150 + 100, 3 * 150 + 100, True); h.wait_for_timeout(1200)
    check(dev, A, "Spielleitung sieht den Verkehrsdienst auf der Kreuzung", h.eval_on_selector_all("g.lotse", "e=>e.length") == 1 and pg.eval_on_selector_all("g.lotse", "e=>e.length") == 1, pg.text_content("#msg")[:120])
    check(dev, A, "keine Fehler im Browser", not He and not errs, (He + errs)[:3])
    c.close(); h.close()

def t_modi(b, base):
    """Hinüber und Aufträge als eigene Spielmodi: Startseite, Einzelspiel, Editor, Mehrspiel mit Zentrale."""
    dev = "Mehrspiel"; A = "Spielmodi Hinüber und Aufträge"
    c = fake_cloud(b.new_context(viewport={"width": 1280, "height": 900})); pg = c.new_page(); E = errs_of(pg)
    pg.goto(base + "/hinueber/allein"); pg.wait_for_timeout(1500)
    names = pg.eval_on_selector("#lvsel", "e=>[...e.options].map(o=>o.textContent)")
    check(dev, A, "Hinüber: nur Hinüber-Levels", bool(names) and pg.is_visible("#queue"), names[:3])
    # vor dem Start einstellen: dazunehmen, wegnehmen, zufällig
    nv = lambda: pg.eval_on_selector_all("#queue li", "e=>e.length")
    n0 = nv(); pg.select_option('#queue .hinadd[data-dir="1"]', "lastwagen"); pg.wait_for_timeout(300)
    check(dev, A, "Hinüber: Fahrzeug dazunehmen", nv() == n0 + 1 and "Lastwagen" in pg.text_content("#queue"), (n0, nv()))
    pg.click("#queue [data-weg]"); pg.wait_for_timeout(300)
    check(dev, A, "Hinüber: Fahrzeug wegnehmen", nv() == n0, (n0, nv()))
    pg.click("#hinZufall"); pg.wait_for_timeout(400); n1 = nv()
    check(dev, A, "Hinüber: zufällig verteilen (2–5 pro Seite), spielbar", 4 <= n1 <= 10 and "Neu verteilt" in pg.text_content("#msg") and not pg.is_visible("#ederr"), (n1, pg.text_content("#msg")[:80]))
    pg.click("#go"); pg.wait_for_timeout(1500)
    check(dev, A, "Hinüber: nach «Los!» keine Einstellungen mehr", not pg.is_visible("#queue"))
    pg.goto(base + "/strasse/allein"); pg.wait_for_timeout(1200)
    n2 = pg.eval_on_selector("#lvsel", "e=>[...e.options].map(o=>o.textContent)")
    check(dev, A, "Eine Strasse: keine Hinüber-Levels mehr", not set(names) & set(n2), [x for x in names if x in n2][:3])
    c.close()
    h = fake_cloud(b.new_page(viewport={"width": 1280, "height": 900})); He = errs_of(h); h.goto(f"{base}/auftrag/leitung"); h.wait_for_timeout(2000)
    m = fake_cloud(b.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)).new_page(); Me = errs_of(m)
    m.goto(f"{base}/auftrag"); m.wait_for_timeout(800); m.fill("#joinname", "Leo"); m.press("#joinname", "Enter"); m.wait_for_timeout(1500)
    check(dev, A, "Aufträge Mehrspiel: Rolle «Zentrale» wählbar", h.query_selector("#nazentrale") is not None)
    pid = h.eval_on_selector("#nazentrale", "e=>{const o=[...e.options].find(o=>o.textContent.includes('Leo'));return o?o.value:''}") if h.query_selector("#nazentrale") else ""
    if pid: h.select_option("#nazentrale", pid); h.wait_for_timeout(300)
    if h.query_selector("#netstart"): h.click("#netstart"); h.wait_for_timeout(1500)
    au = m.text_content("#auftraege") if m.query_selector("#auftraege") else ""
    check(dev, A, "Mitspieler sieht die Aufträge der Spielleitung", "Aufträge" in au and "Pizzeria" in au, au[:120])
    check(dev, A, "Zentrale steht im Status", "Zentrale" in (m.text_content("#netstatus") or "") or m.is_visible("#auftraege"), (m.text_content("#netstatus") or "")[:100])
    if h.is_enabled("#go"): h.click("#go"); h.wait_for_timeout(6500)
    check(dev, A, "nach einer Runde gleiche Uhrzeit auf beiden Geräten", h.text_content("#clocktxt") == m.text_content("#clocktxt"), (h.text_content("#clocktxt"), m.text_content("#clocktxt")))
    check(dev, A, "keine Fehler im Browser", not E and not He and not Me, (E + He + Me)[:3])
    m.context.close(); h.close()

def t_platz(b, base):
    """Platzplan: Bäume nie auf Strasse, Busspur, Veloweg, Gleis, Wasser; Häuser im 3D nie auf belegter Fläche (Stresswelt mit allem)."""
    A = "Platzplan"; dev = "Server"
    W = open(os.path.join(ROOT, "test", "platz-stress.txt")).read()
    c = fake_cloud(b.new_context(viewport={"width": 1280, "height": 900})); pg = c.new_page(); E = errs_of(pg)
    pg.goto(base + "/"); pg.evaluate("t=>localStorage.setItem('av4-custom',JSON.stringify([t]))", W)
    pg.goto(base + "/welt/allein"); pg.wait_for_timeout(1200)
    v = pg.eval_on_selector("#lvsel", "e=>{const o=[...e.options].find(o=>o.textContent.includes('Stresstest'));return o?o.value:null}")
    check(dev, A, "Stresswelt geladen", v is not None)
    if v is None: c.close(); return
    lvpick(pg, v); pg.wait_for_timeout(900)
    pl = pg.evaluate("window.__avA.platz()")
    check(dev, A, "Bäume auf Busspur/Veloweg/Gleis/Wasser fallen weg, keiner bleibt auf belegter Fläche", pl["pruned"] > 0 and pl["left"] == 0, pl)
    pg.click('#viewsw button[data-v="cockpit"]'); pg.wait_for_timeout(1800)
    pg.wait_for_function(RAHMEN_DA, timeout=60000)
    hs = pg.evaluate(HAEUSER)
    check(dev, A, "3D: kein Haus auf Strasse, Gleis oder Wasser", hs["n"] > 0 and not hs["auf"], hs)
    pg.goto(base + "/strasse/allein"); pg.wait_for_timeout(1000)
    for k in range(3):
        tap_el(pg, "#kartenBtn", False); pg.wait_for_timeout(250); pg.click("#zufallBtn"); pg.wait_for_timeout(3000); pl = pg.evaluate("window.__avA.platz()")
        check(dev, A, f"Strasse Zufall {k + 1}: kein Baum auf Strasse oder Bach", pl["left"] == 0, pl)
    check(dev, A, "keine Fehler im Browser", not E, E[:3]); c.close()

def t_lock():
    """Spielleitung gesperrt: anderes Gerät braucht den Code, fremde Leitungs-Nachrichten werden verworfen."""
    import urllib.request, urllib.error, http.cookiejar, threading
    d = tempfile.mkdtemp(prefix="av-lock-"); shutil.copy(GAME, os.path.join(d, "Aneinander vorbei.html")); shutil.copy(os.path.join(ROOT, "server", "server.js"), d)
    port = free_port(); env = dict(os.environ, PORT=str(port), AV_NOLOCAL="1", AV_CODE="2468", AV_OPEN="0")
    pr = subprocess.Popen(["node", "server.js"], cwd=d, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT); time.sleep(1)
    base = f"http://127.0.0.1:{port}"
    def st(url, data=None, opener=None):
        try: r = (opener or urllib.request.build_opener()).open(urllib.request.Request(base + url, data=data), timeout=5); return r.status, r.read().decode("utf-8", "ignore")
        except urllib.error.HTTPError as e: return e.code, e.read().decode("utf-8", "ignore")
    try:
        check("Server", "Sperre", "Leitung ohne Code gesperrt", st("/welt/leitung")[0] == 403)
        check("Server", "Sperre", "Mitspielen ohne Code offen", st("/welt")[0] == 200)
        check("Server", "Sperre", "falscher Code abgelehnt", "stimmt nicht" in st("/leitung-code", b"code=1111&back=/welt/leitung")[1])
        jar = http.cookiejar.CookieJar(); op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
        s, t = st("/leitung-code", b"code=2468&back=/welt/leitung", op)
        check("Server", "Sperre", "richtiger Code öffnet die Leitung", s == 200 and 'action="/leitung-code"' not in t)
        check("Server", "Sperre", "Code nur für die Leitung sichtbar", st("/leitcode")[0] == 403 and "2468" in st("/leitcode", None, op)[1])
        got = []
        def listen(): 
            r = urllib.request.urlopen(base + "/events?id=spieler&role=host&g=welt&name=S", timeout=6)
            try:
                for line in r: got.append(line.decode())
            except Exception: pass
        th = threading.Thread(target=listen, daemon=True); th.start(); time.sleep(.6)
        st("/send?g=welt", b'{"from":"spieler","type":"state","x":1}')
        st("/send?g=welt", b'{"from":"spieler","type":"ready","x":2}'); time.sleep(.8)
        txt = "".join(got)
        check("Server", "Sperre", "fremdes Gerät wird nicht Spielleitung", '"role":"player"' in txt and '"role":"host"' not in txt)
        check("Server", "Sperre", "fremde Leitungs-Nachricht verworfen", '"x":1' not in txt and '"x":2' in txt)
        check("Server", "Sperre", "Speichern nur Spielleitung", st("/save", b"{}")[0] == 403)
    finally:
        pr.terminate(); shutil.rmtree(d, ignore_errors=True)

def t_hub(b):
    """Startschirm der Mitspielenden: eine Adresse für laufende Spiele, Einzelspiele und Downloads."""
    import urllib.request, http.cookiejar, threading
    d = tempfile.mkdtemp(prefix="av-hub-"); shutil.copy(GAME, os.path.join(d, "Aneinander vorbei.html")); shutil.copy(os.path.join(ROOT, "server", "server.js"), d)
    port = free_port(); env = dict(os.environ, PORT=str(port), AV_NOLOCAL="1", AV_CODE="2468", AV_OPEN="0")
    pr = subprocess.Popen(["node", "server.js"], cwd=d, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT); time.sleep(1)
    base = f"http://127.0.0.1:{port}"; A = "Startschirm Mitspielende"
    try:
        pg = fake_cloud(b.new_page(viewport={"width": 390, "height": 844})); E = errs_of(pg)
        pg.goto(base + "/"); pg.wait_for_timeout(1200)
        check("Server", A, "Startschirm: Mitspielen, Einzelspiel, Druckvorlagen", all(t in pg.text_content("body") for t in ["Mitspielen", "Einzeln", "Analog"]))
        check("Server", A, "Kinder sehen keine Verwaltung", pg.query_selector("#vwlink") is None and "Verwaltung" not in pg.text_content("body"))
        check("Server", A, "keine Leitungs-Knöpfe für Mitspielende", not pg.query_selector('a[href="/welt/leitung"]'))
        check("Server", A, "ohne laufendes Spiel ein Hinweis", "läuft kein gemeinsames Spiel" in pg.text_content("#laufend"))
        pg.click('[data-form="kachel"]'); pg.click('[data-wo="analog"]'); pg.wait_for_timeout(300)
        check("Server", A, "Kachel-Sortiment bei den Downloads", pg.query_selector('a[href*="Kachel-Sortiment"]') is not None)
        pg.click('[data-form="normal"]'); pg.click('[data-wo="digital"]'); pg.wait_for_timeout(300)
        jar = http.cookiejar.CookieJar(); op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
        op.open(urllib.request.Request(base + "/leitung-code", data=b"code=2468&back=/strasse/leitung"), timeout=5).read()
        def host():
            try:
                r = op.open(base + "/events?id=leitung&role=host&g=strasse&name=L", timeout=8)
                for _ in r: pass
            except Exception: pass
        ger = json.loads(op.open(base + "/laufend", timeout=5).read()).get("geraete", [])
        check("Server", A, "Spielleitung sieht das Gerät auf der Startseite", any(g.get("wo") == "start" for g in ger), ger)
        threading.Thread(target=host, daemon=True).start(); time.sleep(.5)
        op.open(urllib.request.Request(base + "/send?g=strasse", data=b'{"from":"leitung","type":"state","game":{"name":"Gipfeli-Alarm"}}'), timeout=5).read()
        pg.wait_for_timeout(3600)
        t = pg.text_content("#laufend")
        check("Server", A, "laufendes Spiel erscheint von selbst", "Strasse · Normal mitspielen" in t and "Gipfeli-Alarm" in t, t[:120])
        pg.click("#laufend a"); pg.wait_for_timeout(800)
        check("Server", A, "Klick führt ins laufende Spiel", pg.url.rstrip("/").endswith("/strasse"))
        check("Server", A, "keine Fehler im Browser", not E, E[:3]); pg.close()
    finally:
        pr.terminate(); shutil.rmtree(d, ignore_errors=True)

PARK = """name: Parkieren
start: 7:30
karte: 3 2
kachel: 0 0 Dorfstrasse EW
kachel: 1 0 Dorfstrasse EW
kachel: 2 0 Dorfstrasse EW
kachel: 1 1 Parkplatz
ort: Laden 0 0 N
ort: Parkplatz Mitte 1 0 S
fahrzeug: Auto | Mira | Laden → Parkplatz Mitte | 7:50 |"""

def t_parkplatz(dev, pg, base, touch):
    A = "Parkplatz: Feld wählen"; E = errs_of(pg)
    pg.goto(f"{base}/welt/allein"); pg.wait_for_timeout(1200)
    pg.evaluate("t=>localStorage.setItem('av4-custom',JSON.stringify([t]))", PARK); pg.reload(); pg.wait_for_timeout(1200)
    v = pg.eval_on_selector("#lvsel", "e=>{const o=[...e.options].find(o=>o.textContent.includes('Parkieren'));return o?o.value:null}")
    lvpick(pg, v); pg.wait_for_timeout(1200)
    n = pg.eval_on_selector_all(".slothit", "e=>e.length"); check(dev, A, "Parkfelder sind antippbar", n >= 2, n)
    if n >= 2:
        pg.evaluate("(e=>{e.id='feld2';e.scrollIntoView({block:'center',inline:'center'})})(document.querySelectorAll('.slothit')[1])"); pg.wait_for_timeout(200)
        tap_el(pg, "#feld2", touch); pg.wait_for_timeout(400)
        check(dev, A, "Feld gewählt: Meldung mit Feldnummer", "im Feld 2" in pg.text_content("#msg"), pg.text_content("#msg")[:80])
    check(dev, A, "keine Fehler im Browser", not E, E[:3])

NEU_WELT = """name: Neu 24.11
start: 22:40
karte: 6 5
kachel: 2 0 Quartierstrasse NS
kachel: 2 1 Quartierstrasse NS
kachel: 0 2 Autostrasse EW zwei=E
kachel: 1 2 Autostrasse EW zwei=E bis=Quartierstrasse
kachel: 2 2 Quartierstrasse NESW kreisel
kachel: 3 2 Quartierstrasse EW
kachel: 4 2 Quartierstrasse ESW
kachel: 5 2 Quartierstrasse EW
kachel: 2 3 Quartierstrasse NS
kachel: 2 4 Quartierstrasse NE
kachel: 3 4 Quartierstrasse EW
kachel: 4 4 Quartierstrasse NW
kachel: 4 3 Quartierstrasse NS
kachel: 3 1 Busbahnhof
kachel: 4 1 Busbahnhof
ort: Süd 3 4 S
ort: Ost 5 2 S
ort: Nord 2 0 W
ort: West 0 2 N
fahrzeug: Auto | Mira | West → Ost | 23:05 |
fahrzeug: Velo | Tom | Ost → Süd → Ost | 23:20 |
fahrzeug: Bus | Ida | Nord → Busbahnhof | 23:15 |
verkehr: Auto | zufällig | 22:41 | alle 6 immer"""

def t_neu_welt(dev, pg, base, touch):
    """24.11.: Kreisel, Autostrasse, Busbahnhof, Verkehr zufällig, 24 Stunden, «Wo?»"""
    A = "Neue Kachelwelt-Teile"; E = errs_of(pg)
    pg.goto(f"{base}/welt/allein"); pg.wait_for_timeout(1000)
    pg.evaluate("t=>localStorage.setItem('av4-custom',JSON.stringify([t]))", NEU_WELT); pg.reload(); pg.wait_for_timeout(1200)
    v = pg.eval_on_selector("#lvsel", "e=>{const o=[...e.options].find(o=>o.textContent.includes('Neu 24.11'));return o?o.value:null}")
    if v: lvpick(pg, v); pg.wait_for_timeout(1000)
    check(dev, A, "Digitaluhr 24 h", pg.text_content("#clocktxt").strip() == "22:40", pg.text_content("#clocktxt"))
    check(dev, A, "Nacht: Mond im Zifferblatt", "nachts" in (pg.get_attribute("#clockface svg", "aria-label") or ""), pg.get_attribute("#clockface svg", "aria-label"))
    if pg.is_visible("#dwo"):
        tap_el(pg, "#dwo", touch); pg.wait_for_timeout(300)
        check(dev, A, "«Wo?» sagt, wo das Fahrzeug ist", "Mira" in pg.text_content("#msg"), pg.text_content("#msg")[:80])
    check(dev, A, "keine Fehler im Browser", not E, E[:3])

GETEILT = {"strasse": "name: Geteilt strasse\nstart: 7:30\nstrasse: Dorfstrasse 600\nfahrzeug: Auto | Mira | Zuhause → Bäckerei | rechts | 70 | 7:40",
           "welt": "name: Geteilt welt\nkarte: 3 3\nkachel: 0 1 Dorfstrasse EW\nkachel: 1 1 Dorfstrasse WS\nkachel: 1 2 Dorfstrasse NS\nort: Zuhause 0 1 N\nort: Schule 1 2 E\nfahrzeug: Auto | Mira | Zuhause → Schule | 7:45"}

def t_baukasten(dev, pg, base, touch):
    """Eigene und geteilte Karten aus dem alten Baukasten: im Spiel wählbar, im neuen Baukasten offen und änderbar"""
    A = "Baukasten"; E = errs_of(pg); teile = "Object.keys(__t.S.teile).length"
    pg.goto(base + "/welt/allein"); pg.evaluate("t=>localStorage.setItem('av4-custom',JSON.stringify([t]))", GETEILT["welt"].replace("Geteilt welt", "Meine alte Karte")); pg.reload(); pg.wait_for_timeout(1200)
    v = pg.eval_on_selector("#lvsel", "e=>([...e.options].find(o=>o.textContent.includes('Meine alte Karte'))||{}).value||null")
    check(dev, A, "alte eigene Karte bleibt im Spiel", v is not None)
    if v: lvpick(pg, v); pg.wait_for_timeout(600)
    pg.evaluate("document.getElementById('bauBtn').click()"); pg.wait_for_function("window.__t&&__t.S"); pg.wait_for_timeout(800)
    check(dev, A, "«✎ Bauen» öffnet genau diese Karte im neuen Baukasten", "Meine alte Karte" in pg.evaluate("__t.$('#titel').textContent") and pg.evaluate(teile) >= 3, pg.evaluate("__t.$('#titel').textContent"))
    CLOUD[:] = [{"id": "geteilt-strasse", "key": "x", "art": "strasse", "name": "Geteilt strasse", "autor": "Leo", "inhalt": GETEILT["strasse"], "geaendert": "2026-12-01T10:00:00Z"}]
    pg.goto(base + "/landschaft/allein?form=kachel&welt=strasse"); pg.wait_for_function("window.__t&&__t.S"); pg.locator("#titel").click()
    pg.get_by_role("button", name="Geteilte Karten zeigen").click(); pg.locator(".karte .auf", has_text="Geteilt strasse").click(); pg.wait_for_timeout(800)
    check(dev, A, "geteilte Karte geht im neuen Baukasten auf", "Geteilt strasse" in pg.evaluate("__t.$('#titel').textContent"), pg.evaluate("__t.$('#titel').textContent"))
    for alt in ("/welt-bauen/allein", "/bahn-bauen/allein", "/bauen-waben/leitung"):
        pg.goto(base + alt); pg.wait_for_function("window.__t&&__t.S", timeout=8000)
        check(dev, A, f"alte Adresse {alt} führt in den neuen", "landschaft" in pg.url, pg.url)
    check(dev, A, "keine Fehler im Browser", not E, E[:3])

def t_online(b, base):
    """Karte aus dem neuen Baukasten hochladen, auf einem zweiten Gerät öffnen, melden, neu hochladen, zurückziehen; Verwaltung zeigt sie"""
    dev = "Mehrspiel"; A = "Karten online teilen"; CLOUD.clear(); titel = "__t.$('#titel').textContent"; st = "JSON.stringify(Object.entries(__t.S.teile).sort())"
    neu = lambda: fake_cloud(b.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)).new_page()
    def auf(p): p.goto(base + "/landschaft/allein?form=kachel&welt=strasse"); p.wait_for_function("window.__t&&__t.S")
    def online(p): p.locator("#titel").tap(); p.get_by_role("button", name="Geteilte Karten zeigen").tap(); p.wait_for_timeout(500)
    knopf = lambda p, t: p.get_by_role("button", name=t, exact=True)
    p = neu(); E = errs_of(p); auf(p); p.evaluate("__t.beispiel('kachel')"); p.wait_for_timeout(500); p.locator("#titel").tap()
    p.locator(".karte.jetzt").get_by_role("button", name="Teilen", exact=True).tap(); p.locator(".karte .hochladen input").fill("Leo"); p.screenshot(path=os.path.join(FOTO, "online-teilen.png")); knopf(p, "Hochladen").tap(); p.wait_for_timeout(600)
    r = CLOUD[0] if CLOUD else {}
    check(dev, A, "hochgeladen mit Art, Name und Autor", r.get("art") == "landschaft" and r.get("autor") == "Leo" and r.get("name", "").startswith("Beispiel"), {k: str(v)[:60] for k, v in r.items()})
    check(dev, A, "Knopf sagt «Geteilt ✓»", p.locator(".karte.jetzt").get_by_role("button", name="Geteilt ✓").count() == 1)
    q = neu(); F = errs_of(q); auf(q); online(q); q.screenshot(path=os.path.join(FOTO, "online-liste.png")); q.locator(".geteilt .auf", has_text=r.get("name", "?")).tap(); q.wait_for_timeout(1200)
    check(dev, A, "zweites Gerät: gleiche Karte als Kopie", r.get("name", "?") in q.evaluate(titel) and q.evaluate(st) == p.evaluate(st), q.evaluate(titel))
    n = q.evaluate("Object.keys(localStorage).filter(k=>/^av5-landschaft-/.test(k)).length"); auf(q); online(q); q.locator(".geteilt .auf", has_text=r.get("name", "?")).tap(); q.wait_for_timeout(600)
    check(dev, A, "nochmals öffnen macht keine zweite Kopie", q.evaluate("Object.keys(localStorage).filter(k=>/^av5-landschaft-/.test(k)).length") == n, n)
    online(q); knopf(q, "⚑ Melden").tap(); knopf(q, "Nicht in Ordnung?").tap(); q.wait_for_timeout(400)
    check(dev, A, "melden", any(x[0] == "karte_melden" for x in RPC) and knopf(q, "gemeldet ✓").count() == 1)
    CLOUD.append({"id": "kaputt", "key": "x", "art": "landschaft", "name": "Kaputte Karte", "autor": None, "inhalt": 'name: K\nlandschaft: {"S":{"n":4,"teile":{"0,0":{"q":0,"r":0,"rot":0,"t":{"e":["zz"]}}}}}', "geaendert": "2026-12-01T10:00:00Z"})
    knopf(q, "Schliessen").tap(); vor = q.evaluate(titel); online(q); q.locator(".geteilt .auf", has_text="Kaputte Karte").tap(); q.wait_for_timeout(500)
    check(dev, A, "kaputte Karte wird abgewiesen", "beschädigt" in q.text_content(".geteilt p") and q.evaluate(titel) == vor, q.text_content(".geteilt p"))
    knopf(p, "Schliessen").tap(); p.evaluate("(()=>{for(const [q,r] of __t.R.plaetze(__t.S)){__t.waehle(q,r);if(__t.feld&&__t.liste.length)return __t.lege(__t.liste[0])}})()"); p.wait_for_timeout(300); p.locator("#titel").tap()
    t0 = r.get("inhalt"); knopf(p, "Geteilt, geändert").tap(); knopf(p, "Neu hochladen").tap(); p.wait_for_timeout(600)
    check(dev, A, "neuer Stand ersetzt den alten", len([x for x in CLOUD if x["id"] == r["id"]]) == 1 and CLOUD[0]["inhalt"] != t0)
    v = b.new_page(viewport={"width": 1280, "height": 900}); G = errs_of(v); zeile = dict(CLOUD[0], erstellt="2026-12-31T10:00:00Z", archiv=False, freigegeben=True, empfohlen=False, meldungen=0, gruende=None, freigabe_modus=False)
    v.route("**/*supabase.co/**", lambda o: o.fulfill(status=200, content_type="application/json", body=json.dumps([zeile] if "verwaltung_liste" in o.request.url else [])))
    v.goto(f"{base}/verwaltung"); v.wait_for_timeout(600)
    if v.is_visible("#vwcode"): v.fill("#vwcode", "1"); v.press("#vwcode", "Enter"); v.wait_for_timeout(900)
    farben = v.evaluate("(()=>{const c=document.querySelector('[data-land]');if(!c)return 0;const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,s=new Set();for(let i=0;i<d.length;i+=400)s.add(d[i]+','+d[i+1]+','+d[i+2]);return s.size})()")
    check(dev, A, "Verwaltung zeigt eine Vorschau", farben > 5, farben); v.screenshot(path=os.path.join(FOTO, "online-verwaltung.png")); v.close()
    p.locator(".karte.jetzt").get_by_role("button", name="Geteilt ✓").tap(); knopf(p, "Nicht mehr teilen").tap(); p.wait_for_timeout(500)
    check(dev, A, "zurückgezogen, hier bleibt sie", not any(x["id"] == r["id"] for x in CLOUD) and p.locator(".karte.jetzt").get_by_role("button", name="Teilen", exact=True).count() == 1)
    check(dev, A, "keine Fehler im Browser", not E and not F and not G, (E + F + G)[:3]); p.context.close(); q.context.close()

def t_zusammen_bauen(b, base):
    dev = "Mehrspiel"; A = "Zusammen bauen"; st = "JSON.stringify(Object.entries(__t.S.teile).sort())"
    h = fake_cloud(b.new_page(viewport={"width": 1280, "height": 900})); E = errs_of(h); h.goto(base + "/bauen-landschaft/leitung?form=kachel&welt=strasse"); h.wait_for_selector("#bauqr svg"); h.click("#mitbauZu"); h.evaluate("__t.beispiel('kachel')")
    m = fake_cloud(b.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)).new_page(); Me = errs_of(m); m.goto(base + "/bauen-landschaft"); m.fill("#bauname", "Ana"); m.click("#baujoin button"); m.wait_for_timeout(1500)
    check(dev, A, "beide sehen die gleiche Karte", h.evaluate(st) == m.evaluate(st))
    n = h.evaluate("Object.keys(__t.S.teile).length")
    m.evaluate("(()=>{for(const [q,r] of __t.R.plaetze(__t.S)){__t.waehle(q,r);if(__t.feld&&__t.liste.length)return __t.lege(__t.liste[0])}})()"); m.wait_for_timeout(1500)
    check(dev, A, "ein Stück vom Handy kommt bei der Spielleitung an", h.evaluate("Object.keys(__t.S.teile).length") == n + 1 and h.evaluate(st) == m.evaluate(st), n)
    check(dev, A, "keine Fehler im Browser", not E and not Me, (E + Me)[:3]); m.context.close(); h.close()

def t_sammlung(dev, pg, base, touch):
    A = "Alle Karten (online)"; E = errs_of(pg)
    for mode in ["strasse", "welt"]:
        mine = [{"id": "geteilt-" + mode, "key": "x", "art": mode, "name": "Geteilt " + mode, "autor": "Leo", "inhalt": GETEILT[mode], "geaendert": "2026-12-01T10:00:00Z"}]
        CLOUD[:] = mine + [r for r in CLOUD if r["id"] != mine[0]["id"]]
        pg.goto(f"{base}/{mode}/allein"); pg.wait_for_timeout(1200); tap_el(pg, "#meineBtn", touch); pg.wait_for_timeout(500)
        rows = pg.eval_on_selector_all("#meine [data-id] .mn", "e=>e.map(x=>x.textContent)")
        check(dev, A, f"{mode}: «📁 Meine» zeigt die Karten von allen", any(mine[0]["name"] in r for r in rows), rows[:4])
        li = layout_issues(pg, touch); check(dev, A, f"{mode}: Liste passt aufs Gerät", not li, li[:6])
        n = len(pg.eval_on_selector_all("#lvsel option", "e=>e"))
        tap_el(pg, f'#meine [data-id="{mine[0]["id"]}"] [data-m="aplay"]', touch); pg.wait_for_timeout(900)
        check(dev, A, f"{mode}: «▶ Spielen» lädt die Karte", mine[0]["name"] in pg.text_content("#lvname") and len(pg.eval_on_selector_all("#lvsel option", "e=>e")) == n + 1, pg.text_content("#lvname"))
    check(dev, A, "keine Fehler im Browser", not E, E[:3])

def main():
    pr, base, d = start_server(); t0 = time.time()
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(args=["--use-gl=swiftshader", "--ignore-gpu-blocklist"])
            only = os.environ.get("NUR")
            for dev, opts in DEVICES:
                if only and (only != dev if os.environ.get("NUR_EXAKT") else only not in dev): continue  # NUR=netz: nur Server-Prüfungen
                print("Gerät:", dev); touch = bool(opts.get("has_touch"))
                for fn, args in [(t_start, ()), (t_mode, ("strasse",)), (t_mode, ("welt",)), (t_mode, ("auftrag",)), (t_baukasten, ()), (t_parkplatz, ()), (t_neu_welt, ()), (t_sammlung, ()), (t_wiederholung, ())]:
                    if os.environ.get("NURTEST") and os.environ["NURTEST"] not in fn.__name__: continue
                    c = fake_cloud(b.new_context(accept_downloads=True, **opts)); pg = c.new_page()
                    try: fn(dev, pg, base, *args, touch)
                    except Exception as e: check(dev, fn.__name__ + str(args), "Ablauf", False, repr(e)[:300])
                    c.close()
            if not only or only == "netz":
                try: t_modi(b, base)
                except Exception as e: check("Server", "t_modi", "Ablauf", False, repr(e)[:300])
                try: t_platz(b, base)
                except Exception as e: check("Server", "t_platz", "Ablauf", False, repr(e)[:300])
                try: t_lock()
                except Exception as e: check("Server", "t_lock", "Ablauf", False, repr(e)[:300])
                try: t_hub(b)
                except Exception as e: check("Server", "t_hub", "Ablauf", False, repr(e)[:300])
                try: t_verwaltung(b, base)
                except Exception as e: check("Server", "t_verwaltung", "Ablauf", False, repr(e)[:300])
                try: t_teilen(b, base)
                except Exception as e: check("Server", "t_teilen", "Ablauf", False, repr(e)[:300])
                try: t_dienst(b, base)
                except Exception as e: check("Server", "t_dienst", "Ablauf", False, repr(e)[:300])
                for c in list(b.contexts): c.close()  # bricht eine Prüfung ab, bleiben sonst ihre Geräte verbunden und bekommen Fahrzeuge zugeteilt
                for mode in ["strasse", "welt"]:
                    for fn in [t_net]:
                        try: fn(b, base, mode)
                        except Exception as e: check("Server", fn.__name__ + " " + mode, "Ablauf", False, repr(e)[:1500])
                try: t_online(b, base)
                except Exception as e: check("Server", "t_online", "Ablauf", False, repr(e)[:1500])
                try: t_zusammen_bauen(b, base)
                except Exception as e: check("Server", "t_zusammen_bauen", "Ablauf", False, repr(e)[:1500])
            b.close()
    finally:
        pr.terminate(); shutil.rmtree(d, ignore_errors=True)
    ok = sum(r["ok"] for r in R); json.dump({"zeit": time.strftime("%Y-%m-%d %H:%M"), "dauer_s": round(time.time() - t0), "ok": ok, "total": len(R), "ergebnisse": R}, open(os.path.join(ROOT, "test", "bericht.json"), "w"), ensure_ascii=False, indent=1)
    print(f"\n{ok} von {len(R)} Prüfungen bestanden ({round(time.time() - t0)} s).")
    sys.exit(0 if ok == len(R) else 1)

if __name__ == "__main__": main()
