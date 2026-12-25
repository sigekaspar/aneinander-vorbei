# «Reale Welt 2: Bern – Interlaken – Brig in Waben» erzeugen: python3 tools/realewelt/waben_level.py  → src/levels/reale-welt-waben.js
# Karte in waben_karte.py (echte Lagen in km). Hier stehen Orte, Landschaft, Fahrzeuge; Fristen in fristen-waben.json (Ankunft + 3 Min.).
import json, os, re
import waben as w
import waben_karte as wk, waben_ausbau
from waben import OCC, SEE, HAFEN, FLUG, GATE, ORTE_BF, WEGE, FEHLER, ALLE, R6, OPP, geh, km, weit, spalte
D = os.path.dirname(os.path.abspath(__file__))
# Orte an der Strasse: Name, echte Lage (km ab Bern), «bei» = Bahnhof, Hafen oder Gate zum Umladen (höchstens 2 Waben)
ORTE = [('Bahnhof Bern', 0, -.3, 'Bern'), ('Bundeshaus', .5, -.9), ('Stadion Wankdorf', 2.9, .9), ('Bahnhof Gümligen', 5.1, -1.9, 'Gümligen'), ('Muri', 3.7, -1.6), ('Flughafen Belp', 3.8, -6.6, 'G:Belp 1'), ('Belp', 2.4, -7, 'Belp'),
 ('Bahnhof Münsingen', 9.4, -8.6, 'Münsingen'), ('Wichtrach', 10.9, -11.3), ('Kiesen', 11.9, -13.6), ('Toffen', 3.9, -10.4, 'Toffen'), ('Seftigen', 7, -17.6), ('Uetendorf', 9.6, -19.2, 'Uetendorf'), ('Heimberg', 13.6, -17), ('Steffisburg', 14.8, -18.6),
 ('Bahnhof Thun', 14.2, -22.4, 'Thun'), ('Schifflände Thun', 14.7, -21.6, 'Hafen Thun'), ('Hilterfingen', 16.9, -23.4), ('Schloss Oberhofen', 17.8, -24.3), ('Gunten', 20.2, -26), ('Merligen', 22.9, -27.8), ('Beatenbucht', 24, -28.4), ('Beatushöhlen', 26.7, -28.9), ('Neuhaus', 28.7, -29.2),
 ('Einigen', 16.6, -28.4), ('Bahnhof Spiez', 18.8, -29.6, 'Spiez'), ('Schiffstation Spiez', 19.4, -29.2, 'H:Spiez'), ('Faulensee', 21.2, -31.6), ('Leissigen', 25.6, -34), ('Därligen', 28.4, -33.4), ('Interlaken West', 31, -30.6, 'Interlaken West'), ('Interlaken Harder', 32.6, -27.8, 'Hafen Interlaken Ost'), ('Ringgenberg', 35.4, -26.7), ('Wilderswil', 33.2, -34.6),
 ('Mülenen', 20.6, -35.2), ('Bahnhof Reichenbach', 20.6, -37, 'Reichenbach'), ('Kien', 20, -39), ('Bahnhof Frutigen', 17.4, -40.4, 'Frutigen'), ('Tropenhaus Frutigen', 17.2, -43), ('Blausee', 18.2, -47), ('Autoverlad Kandersteg', 19.4, -49.6, 'Autoverlad Kandersteg'),
 ('Autoverlad Goppenstein', 25.6, -64.6, 'Autoverlad Goppenstein'), ('Goppenstein', 25, -66), ('Hohtenn', 26, -69), ('Gampel', 24.6, -71), ('Raron', 27, -73.8), ('Bahnhof Visp', 34, -74, 'Visp'), ('Visp', 35.4, -74), ('Bahnhof Brig', 41, -71.4, 'Brig'), ('Stockalperschloss', 42, -71.4)]
STADT = [('Bern', .4, .2, 2.2), ('Köniz', -2, -2.4, 1), ('Ostermundigen', 4, .6, 1.2), ('Belp', 2.4, -7.4, 1), ('Münsingen', 10.4, -9, 1), ('Thun', 14.8, -20.4, 2), ('Steffisburg', 15.6, -18, 1.2), ('Spiez', 19.6, -30.4, 1.6), ('Interlaken', 32.4, -29.6, 2), ('Unterseen', 31, -28, 1.2), ('Matten', 31.6, -31.6, 1),
 ('Frutigen', 16, -41, 1.1), ('Kandersteg', 19.6, -51, 1), ('Reichenbach', 21.6, -37.6, .9), ('Visp', 34.6, -75, 1.4), ('Brig', 42.2, -71.8, 1.6), ('Naters', 42.4, -69, 1), ('Steg', 23, -73, .9)]
GEBIET = [('Bern', -1.6, 1.4), ('Gürbetal', 1, -12), ('Münsingen', 13, -8.6), ('Thun', 10, -23.6), ('Thunersee', 20.4, -28.2), ('Spiez', 14.6, -31.6), ('Interlaken', 30.6, -26), ('Brienzersee', 38.4, -26), ('Reichenbach', 24, -38.6), ('Frutigen', 13, -41), ('Kandersteg', 24, -49), ('Lötschberg', 17.6, -60), ('Goppenstein', 20, -65), ('Lötschental', 33, -60.6), ('Rhonetal', 8, -70), ('Visp', 34.4, -69), ('Brig', 38, -68.6)]
# Fahrzeuge: [Name#i] = i-te Wabe des Bahnhofs in Fahrtrichtung der Linie, [Linie^i] = i-te Wabe der Linie, [H:Name] = Schiffstation im See, [Gate Name] = Standplatz
FZ = [
 'Flugzeug Propeller | Pilotin Lea | [Bern Nord^0] → [Belp 1] | | Landet von Norden in Bern-Belp und bringt Frau Globus.',
 'Bus | Chauffeur Beat | Flughafen Belp → Belp | | Fährt Frau Globus vom Flughafen zum Bahnhof Belp.',
 'Zug S-Bahn | Lokführerin Heidi | [Belp#-1] → [Thun 2#-1] | | S-Bahn durch das Gürbetal nach Thun, auf Gleis 2.',
 'Kleinbus | Gerda | Bahnhof Thun → Schifflände Thun | | Kurze Fahrt vom Bahnhof Thun zum Schiff.',
 'Schiff Blümlisalp | Kapitänin Lina | [Hafen Thun#0] → halt [H:Oberhofen] → halt [H:Spiez] → [Hafen Interlaken West#0] | | Dampfschiff: hält in Oberhofen und Spiez und fährt durch den Schiffskanal bis Interlaken West.',
 'Auto | Frau Berger | Bahnhof Frutigen → Autoverlad Kandersteg | | Fährt das Kandertal hinauf und auf den Autozug.',
 'Zug Autozug | Lokführerin Nadia | [Autoverlad Kandersteg#-1] → [Autoverlad Goppenstein#-1] | | Autoverlad: bringt das Auto durch den alten Lötschbergtunnel nach Goppenstein.',
 'Auto | Herr Berger | Autoverlad Goppenstein → Bahnhof Visp | | Fährt vom Autozug hinunter ins Rhonetal, über Rhone und Bahn, nach Visp.',
 'Zug IC | Lokführer Noah | [Bern#-1] → halt [Thun#-1] → halt [Spiez#-1] → halt [Visp#-1] → halt [Brig#-1] → [Lötschberg^-1] | | Intercity: hält in Thun, Spiez, Visp und Brig. Fährt durch den Lötschberg-Basistunnel.',
 'Zug Regio | Lokführerin Mia | [Reichenbach#-1] → halt [Frutigen#-1] → halt [Kandersteg#-1] → halt [Goppenstein#-1] → halt [Ausserberg#-1] → halt [Brig#-1] → [Lötschberg^-1] | | Fährt die alte Bergstrecke: Reichenbach, Frutigen, Kandersteg, Goppenstein, Ausserberg, Brig und weiter nach Domodossola.',
 'Zug Regio | Lokführer Ole | [Leissigen#0] → halt [Interlaken West#-1] → [Interlaken Ost#-1] | | Dem Thunersee entlang nach Interlaken West und Interlaken Ost.',
 'Zug Güter | Lokführer Leo | [Raron#-1] → [Lötschberg^-1] | | Güterzug durch das Rhonetal, durch Visp und Brig nach Italien.',
 'Schiff Berner Oberland | Kapitän Sepp | [H:Neuhaus] → halt [H:Merligen] → [H:Gunten] | | Von Neuhaus dem rechten Ufer entlang: Merligen und Gunten.',
 'Schiff Brienz | Kapitänin Mara | [Hafen Interlaken Ost#0] → halt [H:Bönigen] → [H:Iseltwald] | | Auf dem Brienzersee von Interlaken Ost über Bönigen nach Iseltwald.',
 'Flugzeug Klein | Pilot Ben | [Belp 2] → [Reichenbach 1] | | Fliegt von Bern-Belp über den Thunersee nach Reichenbach im Kandertal.',
 'Flugzeug Klein | Pilotin Nina | [Reichenbach 2] → [Interlaken 1] | | Fliegt von Reichenbach das Kandertal hinaus nach Interlaken.',
 'Flugzeug Jet | Pilot Marco | [Interlaken 2] → [Brienzersee Luft^-1] | | Startet in Interlaken nach Osten, Richtung Brienzersee.',
 'Töff | Leni | Muri → Bahnhof Münsingen | | Auf der Hauptstrasse über die Bahn nach Münsingen.',
 'Lastwagen | Fritz | Bahnhof Reichenbach → Bahnhof Spiez | | Durch das Kandertal hinaus nach Spiez.',
 'Auto | Herr Gerber | Einigen → Leissigen | | Am linken Seeufer entlang nach Leissigen.',
 'Bus | Frau Huber | Hilterfingen → Beatushöhlen | | Am rechten Seeufer entlang: Gunten, Merligen, Beatenbucht, Beatushöhlen.',
 'Velo | Tim | Interlaken Harder → Ringgenberg | | Von Interlaken über die Aare dem Brienzersee entlang nach Ringgenberg.',
 'Bus | Chauffeurin Rosa | Köniz → Riggisberg | | Postauto von Köniz über den Längenberg nach Riggisberg.',
 'Auto | Frau Zbinden | Konolfingen → Worb | | Kurze Fahrt durch das Hügelland nach Worb.',
 'Zug Regio | Lokführerin Sara | [Worb#-1] → halt [Konolfingen#-1] → halt [Langnau#-1] → [Emmental^-1] | | Durch das Emmental: Konolfingen, Langnau und weiter Richtung Luzern.',
 'Lastwagen | Herr Käser | Langnau → Signau | | Bringt Emmentaler Käse von Langnau nach Signau.',
 'Töff | Jonas | Schwarzenegg → Steffisburg | | Von Schwarzenegg hinunter nach Steffisburg.',
 'Zug Regio | Lokführer Urs | [Boltigen#0] → halt [Erlenbach#0] → [Wimmis#-1] | | Simmentalbahn: von Boltigen das Simmental hinaus nach Wimmis.',
 'Auto | Frau Mani | Wimmis → Diemtigen | | Von Wimmis hinauf nach Diemtigen.',
 'Zug Regio | Lokführerin Anna | [Wilderswil#-1] → halt [Zweilütschinen#-1] → [Lauterbrunnen#-1] | | Berner Oberland-Bahn in das Lauterbrunnental.',
 'Kleinbus | Herr von Allmen | Lauterbrunnen → Zweilütschinen | | Fährt Gäste durch das Lauterbrunnental hinaus.',
 'Bus | Chauffeur Beni | Leuk → Leukerbad | | Postauto von Leuk hinauf nach Leukerbad.',
 'Auto | Frau Rieder | Blatten → Wiler | | Im Lötschental von Blatten nach Wiler.',
 'Velo | Lea Moser | Gerzensee → Kirchdorf | | Mit dem Velo von Gerzensee nach Kirchdorf.',
]
from level import FRACHT
VERKEHR = ['verkehr: Auto | [A8^-1] → [A6^0] | 7:31 | alle 14 immer', 'verkehr: Lastwagen | [Kantonsstrasse^0] → [Kantonsstrasse^-1] | 7:32 | alle 17 immer', 'verkehr: Auto | [Emmentalstrasse^-1] → [Emmentalstrasse^0] | 7:33 | alle 13 immer', 'verkehr: Auto | [Simmentalstrasse^-1] → [Simmentalstrasse^0] | 7:34 | alle 15 immer', 'verkehr: Lastwagen | [Rhone Nord^0] → [Rhone Nord^-1] | 7:36 | alle 16 immer']
def bei(n):
    if n.startswith('G:'): return [p for g, p in GATE.items() if g.startswith(n[2:])]
    if n.startswith('H:'): return [p for p, h in HAFEN.items() if h == n[2:]]
    return ORTE_BF[n]
def hexweit(a, b): dx, dy = a[0] - b[0], a[1] - b[1]; return (abs(dx) + abs(dy) + abs(dx + dy)) // 2
def stelle(m):
    n = m.group(1); xy = lambda p: f'{p[0]} {p[1]}'
    if '#' in n: a, i = n.split('#'); return xy(ORTE_BF[a][int(i)])
    if '^' in n: a, i = n.split('^'); return xy(WEGE[a][int(i)][0])
    if n.startswith('H:'): return xy(bei(n)[0])
    return xy(GATE[n])
# Dörfer am dichten Netz (gesetzt, wenn alle Strassen liegen)
DOERFER = [('Köniz', -1.9, -3.2), ('Worb', 9.6, -2.2), ('Vechigen', 9.5, -.2), ('Biglen', 14.4, -2.7), ('Grosshöchstetten', 15.2, -4.8), ('Konolfingen', 13.9, -8), ('Zäziwil', 17, -5.5), ('Signau', 21.9, -3.5), ('Langnau', 26.6, -1.3), ('Trub', 33.5, -.9),
 ('Escholzmatt', 37.8, -4), ('Eggiwil', 27.4, -8.4), ('Röthenbach', 23.3, -10.8), ('Schangnau', 32.2, -13.6), ('Linden', 18.2, -11.4), ('Oberdiessbach', 13.8, -12.3), ('Schwarzenegg', 21.1, -17.1), ('Sigriswil', 21.2, -26), ('Habkern', 32.6, -24.8),
 ('Beatenberg', 26.4, -28.6), ('Zimmerwald', 2.4, -7.8), ('Riggisberg', 3.1, -15.6), ('Wattenwil', 5.3, -20.2), ('Blumenstein', 6.3, -23.3), ('Gerzensee', 8, -12.6), ('Kirchdorf', 8.4, -14.6), ('Wimmis', 15.2, -30.8), ('Erlenbach', 8.8, -32.2),
 ('Diemtigen', 9.8, -33.5), ('Boltigen', -3.7, -35.7), ('Aeschi', 19.7, -32.5), ('Kiental', 21.9, -40.3), ('Zweilütschinen', 35.4, -35.5), ('Lauterbrunnen', 36, -39.6), ('Leuk', 15.1, -70.5), ('Leukerbad', 14.5, -63.5), ('Salgesch', 10.1, -71.1),
 ('Turtmann', 20.3, -72.2), ('Naters', 42.3, -69.5), ('Mund', 38.7, -70.6), ('Blatten', 29.3, -58.9), ('Wiler', 26.5, -60.8)]
voll, besetzt = set(), set()
def orte(ORTE):
    """Jeder Ort kommt an die nächste freie Strassenwabe; seine Seite ist eine Seite ohne Strasse, die am besten zur echten Lage passt"""
    out = []
    for n, e, no, *b in ORTE:
        e, no = float(e), float(no)
        c = []
        for (eb, p), nets in OCC.items():
            if eb or set(nets) != {'road'} or ('oben', p) in OCC: continue
            t = nets['road']; a = t['arms']
            if t['kind'] == 'Autostrasse' or len(a) != 2: continue
            k = weit(p, (e, no)) + (0 if OPP[a[0]] == a[1] else 0.4) + (3 if p in besetzt else 0)
            if b:
                h = min(hexweit(p, q) for q in bei(b[0]))
                if h > 2: continue
                k += h * 0.5
            for d in R6:
                if d in a or (p, d) in voll: continue
                q = geh(p, d); s = weit(q, (e, no))
                c.append((k + s * 0.3 + (0.6 if ('', q) in OCC and not b else 0), p, d))
        if not c: FEHLER.append(('Ort ohne Strasse', n)); continue
        k, p, d = min(c); voll.add((p, d)); besetzt.add(p); out.append((n, p, d))
        if weit(p, (e, no)) > 3: print('weit weg:', n, round(weit(p, (e, no)), 1), 'km')
    return out
def rest(p):
    e, n = w.echt(km(p)); h = (p[0] * 7 + p[1] * 13 + p[0] * p[1]) % 10
    if any(weit(p, (float(a), float(b))) <= r for _, a, b, r in STADT): return 'Stadt'
    nah = any(('', geh(p, d)) in OCC for d in R6)
    # Hügel und Berge beginnen nicht an einer geraden Linie: südlich von Bern sanft, ab dem Thunersee hoch
    g = -19.5 - 3 * ((p[0] * 37 + p[1] * 17 + p[0] * p[1] * 5) % 11) / 11 - (4 if 9 < e < 17 else 0) + (3 if e > 24 else 0)
    if g < n < -11 and e > 17 and not nah: return ['Wald', 'Wald', 'Wiese', 'Wald', 'Park', 'Wald', 'Wald', 'Wiese', 'Berg', 'Wald'][h]
    if n > g: return ['Wiese', 'Park', 'Wald', 'Wiese', 'Wald', 'Wald', 'Wiese', 'Park', 'Wald', 'Wiese'][h]
    if n < -70.6 and n > -75: return ['Wiese', 'Park', 'Wald', 'Wiese', 'Park'][h % 5]
    if nah: return ['Wald', 'Wiese', 'Park', 'Wald', 'Berg'][h % 5] if n > -45 else ['Berg', 'Wald', 'Wald', 'Wiese', 'Berg'][h % 5]
    return 'Wald' if (n > -38 and h < 5) or h < 1 else 'Berg'
order = lambda a: ''.join(d for d in R6 if d in a)
def achse(a): return a + [OPP[a[0]]] if len(a) == 1 else a
def text(eb, p, nets):
    n = set(nets); T = lambda k: nets[k]
    if n == {'flug'}: return FLUG[p]
    if n == {'road'}:
        t = T('road'); a = t['arms']; z = t['attr'].get('zwei')
        if len(a) > 2:              # Hauptachse zuerst
            g = next(([x, OPP[x]] for x in a if OPP[x] in a), []); a = g + [x for x in a if x not in g]
        q = {(OCC.get((eb, geh(p, x))) or {}).get('road', t)['kind'] for x in a[2:]} - {t['kind']}   # schmalere Seitenstrasse
        return f"{t['kind']} {''.join(a)}" + (f' zwei={z}' if z else '') + (f' quer={q.pop()}' if len(q) == 1 else '')
    if n == {'rail'}:
        t = T('rail'); a = achse(t['arms']); q = t['attr']
        if 'weiche' in q:
            assert len(a) == 3, (p, t); g = q['spitze'] + OPP[q['spitze']]
            return f"Gleis {order(g)} weiche={q['weiche']} abzweig={q['spitze']}{q['ast']}"
        assert len(a) == 2, (p, t)
        g = OPP[a[0]] == a[1]
        return f"{'Fern ' if eb else ''}Gleis {order(a)}" + (f" bahnhof={q['bahnhof'].replace(' ', '_')}" if q.get('bahnhof') else ' schnell' if g and not eb else '')
    if n == {'water'}:
        t = T('water'); a = achse(t['arms']); h = t['attr'].get('hafen')
        return f"Wasser {order(a)}" + (f" hafen={h.replace(' ', '_')}" if h else '')
    if n == {'rail', 'road'}: return f"{T('road')['kind']} {order(T('road')['arms'])} bahn={order(T('rail')['arms'])}"
    if n == {'air'}: t = T('air'); return f"Fern Luft {order(achse(t['arms']))} abschnitt={t['attr']['abschnitt'].replace(' ', '_')}"
    raise Exception((eb, p, nets))
def level():
    wk.karte(); waben_ausbau.bahnen(); assert not FEHLER, FEHLER
    O = orte(ORTE)
    for _, p, d in O: OCC[('', p)]['road']['attr']['ort'] = 1; waben_ausbau.SPERR.add(geh(p, d))      # dort kommt nichts Neues hin
    waben_ausbau.taeler(); waben_ausbau.strassen(STADT, [(float(q[1]), float(q[2])) for q in ORTE + DOERFER]); O += orte(DOERFER); assert not FEHLER, FEHLER
    f = os.path.join(D, 'fristen-waben.json'); F = json.load(open(f)) if os.path.exists(f) else {}
    L = ['name: Reale Welt 2: Bern – Interlaken – Brig in Waben', 'stufe: schwer', 'kapitel: Reale Welt', 'form: wabe', 'start: 7:30',
      'geschichte: Das ist die echte Schweiz in Waben: von Bern durch das Aaretal nach Thun, am Thunersee entlang nach Interlaken und durch den Lötschberg nach Brig. Eine Wabe ist ein Kilometer, Norden ist oben. Die Alpen sind gekürzt, dafür haben mehr Strassen und Wege Platz. Durch den Berg gibt es zwei Wege: den Basistunnel und die alte Bergstrecke mit dem Autoverlad. Frau Globus landet in Bern und will nach Interlaken, Familie Berger fährt mit dem Auto ins Wallis.',
      'ende: Frau Globus ist in Interlaken, Familie Berger in Visp, und der Intercity ist durch Brig gefahren. Alle sind aneinander vorbeigekommen!',
      f'karte: {w.COLS} {w.ROWS}']
    for n, e, no in GEBIET: no = w.auf((e, no))[1]; y = (w.N0 - no) / w.W32; L.append(f'gebiet: {n} {round(e - w.E0 + w.SX - y / 2, 1)} {round(y, 1)}')
    haus = {geh(p, d) for _, p, d in O}      # neben einem Ort keine Stadt: das Häuschen braucht Platz
    for p in sorted(ALLE, key=lambda p: (p[1], p[0])):
        t = OCC.get(('', p))
        if p in SEE: assert not t; r = 'See' + (f" hafen={HAFEN[p].replace(' ', '_')}" if p in HAFEN else '')
        else: r = text('', p, t) if t else 'Wiese' if p in haus else rest(p)
        L.append(f'kachel: {p[0]} {p[1]} {r}')
    for (eb, p), t in sorted(OCC.items()):
        if eb and t: L.append(f'{eb}: {p[0]} {p[1]} {text(eb, p, t)}')
    for n, p, d in O: L.append(f'ort: {n} {p[0]} {p[1]} {d}')
    s = lambda l: re.sub(r'\[([^\]]+)\]', stelle, l)
    for l in FZ: q = s(l).split(' | '); q[3] = F.get(q[1], ''); L.append('fahrzeug: ' + ' | '.join(q))
    assert not FEHLER, FEHLER
    return L + FRACHT + [s(v) for v in VERKEHR]
if __name__ == '__main__':
    L = level()
    open(os.path.join(D, '../../src/levels/reale-welt-waben.js'), 'w').write('/* Erzeugt mit python3 tools/realewelt/waben_level.py – nicht von Hand ändern.\n   Lage nach OpenStreetMap (© OpenStreetMap-Mitwirkende, ODbL, über Overture Maps 2026-12-16). */\nexport const REAL2 = [\n'
      + ',\n'.join('  ' + json.dumps(l, ensure_ascii=False) for l in L) + '\n].join("\\n");\n/* gekürzte Alpen: Norden in km ab Bern, echt → Karte */\nexport const REAL2_KURZ = ' + json.dumps(w.KURZ) + ';\n')
    print(len(L), 'Zeilen')
