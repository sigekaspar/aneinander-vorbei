# Holt die Baukästen aus Version 1 (Strasse) und Version 2 (Kachelwelt) zurück:
# Markup, Code und CSS (auf #bau bzw. #ed beschränkt). Einmalig ausgeführt.
import re, json
V = '/home/claude/av/out/'
def css_rules(html):
    st = '\n'.join(re.findall(r'<style>(.*?)</style>', html, re.S))
    st = re.sub(r'/\*.*?\*/', '', st, flags=re.S)
    out, i, depth, start = [], 0, 0, 0
    while i < len(st):
        ch = st[i]
        if ch == '{': depth += 1
        elif ch == '}':
            depth -= 1
            if depth == 0: out.append(st[start:i + 1].strip()); start = i + 1
        i += 1
    return out
KEY = ['.flevel', '.frow', '.palette', '.tile', '.rows', '.row', '.step', '.seg', '.vlist', '.vcard', '.vtop', '.vmini', '.bauhead', '.builder', '.bgrid',
       '.brushbar', '.brush', '.insp', '#lvtext', '.edrow', '#ederr', '#bauerr', '#edstate', '.cell', '.gridwrap', '.rng', '.lin', '.idx', '.ctl', '.hintline', '.tag', '.lab', '.meta', '.ilist', '.iblk', '.chk', '.ihead', '.mk', '.rk', '.stops', '.sp', '.vehs', '.tiles']
def scoped(html, scope):
    res = []
    for r in css_rules(html):
        if r.startswith('@media'):
            inner = r[r.index('{') + 1:-1]
            sub = [x.strip() + '}' for x in inner.split('}') if x.strip()]
            keep = [scope_rule(x, scope) for x in sub if any(k in x.split('{')[0] for k in KEY)]
            if keep: res.append(r[:r.index('{') + 1] + ''.join(keep) + '}')
        else:
            sel = r.split('{')[0]
            if any(k in sel for k in KEY) and not sel.strip().startswith(':root'): res.append(scope_rule(r, scope))
    return '\n'.join(res)
def scope_rule(r, scope):
    sel, body = r.split('{', 1)
    return ','.join(f'{scope} {s.strip()}' for s in sel.split(',')) + '{' + body

shtml = open(V + 'strasse.html').read(); whtml = open(V + 'welt.html').read()
css = '/* Baukasten Strasse (aus Version 1) */\n' + scoped(shtml, '#bau') + '\n/* Baukasten Kachelwelt (aus Version 2) */\n' + scoped(whtml, '#ed') + '\n'
open('/home/claude/av2/src/bau.css', 'w').write(css)

# ---------- Strasse ----------
m = re.search(r'(<details class="sk" id="bau">.*?</details>\s*</div>\s*</details>)', shtml, re.S)
mark_s = m.group(1).replace('class="sk"', 'class="box bau"')
code = '\n'.join(shtml.split('\n')[1084:1215])
for a, b in [(r'\btoText\(', 'E.toText('), (r'(?<![.\w])parseLevel\(', 'E.parseLevel('), (r'(?<![.\w])fmtTime\(', 'E.fmtTime('), (r'(?<![.\w])STREETS\b', 'E.STREETS'),
             (r'(?<![.\w])VT\[', 'E.VT['), (r'vcard sk', 'vcard box'), (r'Object\.entries\(VT\)', 'Object.entries(E.VT)'), (r'(?<![.\w])miniVehicle\(', 'bauMini('), (r'(?<![.\w])loadLevel\(', 'load('), (r'(?<![.\w])buildNav\(\)', 'nav()')]:
    code = re.sub(a, b, code)
p = '/home/claude/av2/src/modes/strasse.js'; c = open(p).read()
c = c.replace('import { LEVELS } from "../levels/strasse.js";', 'import { LEVELS, CUSTOM_TEMPLATE } from "../levels/strasse.js";')
c = c.replace('levelNav, ', 'levelSelect, ')
# Eigene Levels (gleicher Speicher wie Version 1)
c = c.replace('''  const say = (t, k, b) => { NET.setMsg(t, k); uiSay(t, k, b); };''', '''  const say = (t, k, b) => { NET.setMsg(t, k); uiSay(t, k, b); };
  let customs = [CUSTOM_TEMPLATE]; try { const s = JSON.parse(localStorage.getItem("av-custom-1") || "null"); if (Array.isArray(s) && s.length) customs = s; } catch (e) {}
  const saveCustoms = () => { try { localStorage.setItem("av-custom-1", JSON.stringify(customs)); } catch (e) {} };
  const NB = LEVELS.length, getText = i => i < NB ? LEVELS[i] : customs[i - NB], setText = (i, t) => { if (i >= NB) { customs[i - NB] = t; saveCustoms(); } }, isCustom = i => i >= NB;
  let M = null, undoS = [], redoS = [], lastText = "";
  const pvar = i => ["--p1", "--p2", "--p3", "--p4"][i % 4];
  const bauMini = (key, pi, maxW) => miniVehicle(key, E.VT[key].L, E.VT[key].W, pcol(pi));
  const PLACES = ["Zuhause", "Grosi", "Bahnhof", "Lädeli", "Schulhaus", "Sportplatz", "Baustelle", "Kiesgrube", "Spital", "Post"];
  const VEH_INFO = { velo: "Das schmalste Fahrzeug. Langsam, leise und passt fast überall durch.", "töff": "Schmal und flink, bis 50 km/h.", pizza: "Hält bei jeder Lieferung eine Runde.",
    auto: "Das häufigste Fahrzeug. Neben ihm hat noch ein Velo Platz.", polizei: "Blaulicht: räumt Unfälle.", ambulanz: "Blaulicht.", feuerwehr: "Blaulicht: löscht Brände.",
    bus: "Füllt eine ganze Spur. Hält an seinen Haltestellen.", lastwagen: "So breit wie ein Bus, aber ohne Fahrplan.", gelenkbus: "Lang und mit Gelenk in der Mitte.", tram: "Sehr lang und auf Schienen, fährt 30 km/h oder steht, auch rückwärts." };
  function nav() { levelSelect(lvl, LEVELS.concat(customs).map((t, i) => ({ i, name: (t.match(/^name:\\s*(.*)$/m) || [, "Level"])[1], own: isCustom(i) })), (i) => load(i),
    [["✎ Bauen", () => { $("bau").open = true; $("bau").scrollIntoView({ behavior: "smooth" }); }], ["+ Neues Level", () => $("newLvl").click()]]); }''')
old_load_start = c.index('  function load(i) {'); old_load_end = c.index('  /* ---------- Karte (einmal pro Level) ---------- */')
c = c[:old_load_start] + '''  function load(i, keep) {
    const P = E.parseLevel(getText(i)); showErrors(P.errors);
    if (i !== lvl) { undoS = []; redoS = []; }
    if (P.errors.length) { say("Im Level hat es noch etwas, das nicht passt. Siehe unten beim Baukasten.", "bad");
      if (!keep) { lvl = i; M = E.toModel(P); lastText = getText(i); buildBuilder(); $("lvtext").value = getText(i); } return false; }
    lvl = i; curText = getText(i); L = P; S = E.newStates(L); plan = L.vehicles.map(() => 0); planLn = L.vehicles.map(() => 0);
    round = 0; history = []; finished = false; anim = null; fx = []; arrivedAt = L.vehicles.map(() => null);
    nav(); if (!keep) { M = E.toModel(L); lastText = getText(i); buildBuilder(); $("lvtext").value = getText(i); }
    $("lvname").textContent = L.name; $("story").textContent = L.story || ""; $("story").hidden = !L.story;
    buildMap(); buildCards(); if (keep) setZoom(zoom); else fit(); say(L.hint || "Besprecht zuerst eure Pläne. Wer will wohin und bis wann?"); update(); return true;
  }

''' + c[old_load_end:]
c = c.replace('''levelNav(LEVELS.map(t => E.parseLevel(t).name), lvl, load); $("lvname")''', '''nav(); $("lvname")''')
c = c.replace('''  NET.boot(); requestAnimationFrame(loop);''', '''  $("bauslot").innerHTML = BAU_HTML;
  /* ---------- Baukasten (aus Version 1) ---------- */
''' + code + '''
  NET.boot(); requestAnimationFrame(loop);''')
c = c.replace('''export function start(root) {''', '''const BAU_HTML = ''' + json.dumps(mark_s, ensure_ascii=False) + ''';
export function start(root) {''')
c = c.replace('''const r = el("rect", { class: "hit", fill: "transparent" }, gHit);''', '''const r = el("rect", { class: "hit", fill: "transparent", "data-i": i }, gHit);''')
open(p, 'w').write(c)

# ---------- Kachelwelt ----------
m = re.search(r'(<details class="sk" id="ed">.*?<ul id="ederr" hidden></ul>\s*</details>)', whtml, re.S)
mark_w = m.group(1).replace('class="sk"', 'class="box bau"').replace('<summary>Eigene Welten</summary>', '<summary class="hand">Eigene Welten bauen</summary>')
wb = open('/tmp/wbau.js').read()
open('/tmp/wbau_mark.json', 'w').write(json.dumps(mark_w, ensure_ascii=False))
print('ok', len(code), len(wb))
