"""Druckblatt «Engstellen» (A4 quer, 1:1): Regeln, Tempostäbe, Minutenplättchen, Plan mit Aufgaben.
python3 tools/engstellen-blatt.py <build/engstellen/engstellen.html> <Ausgabe.pdf>"""
import base64, json, subprocess, sys
from playwright.sync_api import sync_playwright
seite, ziel = sys.argv[1:3]
L = json.loads(subprocess.check_output(["node", "--input-type=module", "-e",
  'import {ENGSTELLEN,ARTEN} from "./src/levels/engstellen.js";console.log(JSON.stringify({a:ENGSTELLEN,t:ARTEN}))']))
FARBE = ["#1f7a45", "#8a5a00", "#c2362b", "#6a3fb5", "#1d1d1d"]
def stab(name, n, rv, c):
    f = "".join(f'<i style="background:{c if k % 2 else "#fff"};color:{"#fff" if k % 2 else c}"><b>{k*10}</b></i>' for k in range(1, n + 1))
    return f'<div class="reihe"><div class="stab" style="--c:{c}">{f}</div><span>{name}<br><small>rückwärts {rv} {"Feld" if rv == 1 else "Felder"}</small></span></div>'
staebe = "".join(stab(k, t["max"], t["rv"], c) for (k, t), c in zip(L["t"].items(), FARBE))
chips = "".join("<div>" + "".join(f'<u style="border-color:{c};color:{c}">{k}</u>' for k in range(1, 14)) + "</div>" for c in ["#d8392c", "#1f7fe0", "#e07b00", "#7d4fe0"])
aufg = "".join(f'<div><h3>{i+1}. {a["name"]}</h3><table>' + "".join(f"<tr><td>{f[1]}</td><td>{f[0]}</td><td>{f[2]} → {f[3]}</td><td>bis {f[4]}</td></tr>" for f in a["fahrzeuge"]) + "</table>" + "".join(f"<p>{h[4]} auf der Kachel {h[0]+1} von links, {h[1]+1} von oben: {h[2]} bis {h[3]}</p>" for h in a.get("hindernisse", [])) + "</div>" for i, a in enumerate(L["a"]))
CSS = """@page{size:A4 landscape;margin:0}*{box-sizing:border-box}body{margin:0;font:11.5pt/1.4 'Atkinson Hyperlegible',Arial,sans-serif;color:#1d1d1d;-webkit-print-color-adjust:exact}
section{width:297mm;height:209.5mm;padding:11mm 13mm;break-after:page;overflow:hidden}section:last-child{break-after:auto}h1{font-size:21pt;margin:0 0 3mm}h2{font-size:14pt;margin:4mm 0 2mm}h3{font-size:12pt;margin:0 0 1mm}p,ol{margin:0 0 2mm}li{margin-bottom:1.2mm}small{color:#555}
.reihe{display:flex;align-items:center;gap:4mm;margin-bottom:2.5mm;line-height:1.2;font-size:10pt}.stab{display:flex;height:11mm;outline:.3mm solid var(--c)}.stab i{width:30mm;height:11mm;display:flex;justify-content:flex-end;align-items:center;padding-right:1.5mm;font-style:normal;font-size:14pt;border-right:.4mm solid #1d1d1d}
.chips div{display:flex;gap:2.5mm;margin-bottom:3mm}.chips u{width:18mm;height:18mm;border-radius:50%;border:1.1mm solid;display:grid;place-items:center;font-size:19pt;font-weight:700;text-decoration:none}
.plan{display:block;margin:0 auto 3mm;height:98mm}.auf{display:grid;grid-template-columns:repeat(3,1fr);gap:3mm 6mm;font-size:8.5pt;line-height:1.25}td{padding:0 2mm 0 0;vertical-align:top}"""
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome")
    pg = b.new_page(viewport={"width": 1366, "height": 950}, device_scale_factor=3)
    pg.goto("file://" + seite)
    pg.wait_for_timeout(600)
    pg.add_style_tag(content=".beweglich{display:none}.enmap svg{max-height:none!important}")
    bild = base64.b64encode(pg.locator("#enmap svg").first.screenshot()).decode()
    html = f"""<!doctype html><html lang=de><meta charset=utf-8><title>Engstellen auf dem Boden</title><style>{CSS}</style>
<section><h1>Engstellen auf dem Boden</h1>
<p><b>Eine Runde ist eine Minute. Ein Feld ist 3 cm.</b> Eine gerade Kachel hat 5 Felder, eine Kurve 4. Tempo 30 heisst 3 Felder pro Minute.</p>
<ol><li><b>Einstellen:</b> Jede Runde legt ihr für jedes Fahrzeug den Tempostab vor die Nase. Wählt ein Tempo, höchstens die grösste Zahl, bei der das ganze Stück davor mindestens dieses Tempo erlaubt. Langsamer fahren und anhalten geht immer.</li>
<li><b>Spur:</b> Links fahren, zum Überholen oder in eine Ausweichstelle auf der linken Seite, geht ab Tempo 20. Wer zurück nach rechts will, braucht ebenfalls 2 Felder.</li>
<li><b>Rückwärts:</b> So viele Felder pro Runde, wie auf dem Stab steht. So kommt ihr auch wieder vor eine Kreuzung und könnt anders abbiegen.</li>
<li><b>Fahren:</b> Alle fahren gleichzeitig. Wer dabei jemanden berühren würde, bleibt vorher stehen.</li>
<li><b>Vorausdenken:</b> Wer will, legt Plättchen: 1 dorthin, wo die Nase nach einer Runde steht, 2 nach zwei Runden. Treffen sich gleiche Zahlen in einer Gasse oder auf einer Brücke, wird es eng.</li>
<li><b>Hindernis:</b> Auf eine Kachel mit Kühen oder Baustelle fährt in dieser Zeit niemand. Am Ziel ist, wer zwei Felder weit in der Zielkachel steht.</li></ol>
<h2>Tempostäbe, auf 100 % drucken und ausschneiden</h2>{staebe}</section>
<section><h1>Minutenplättchen</h1><p>Ein Satz pro Fahrzeug, eine Farbe pro Spielerin oder Spieler. Nach der 13 geht es wieder mit der 1 weiter. Für mehr als fünf Fahrzeuge dieses Blatt zweimal drucken.</p><div class=chips>{chips}{chips.split("</div>")[0]}</div></div>
<p>Kontrolle: Dieser Strich ist genau 10 cm lang.</p><div style="width:100mm;height:1mm;background:#1d1d1d"></div></section>
<section><h1>Plan und Aufgaben</h1><img class=plan src="data:image/png;base64,{bild}"><div class=auf>{aufg}</div></section></html>"""
    q = b.new_page(); q.set_content(html); q.wait_for_timeout(300)
    q.pdf(path=ziel, prefer_css_page_size=True, print_background=True)
    b.close()
