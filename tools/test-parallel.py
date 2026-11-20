#!/usr/bin/env python3
"""Alle UI-Tests, mehrere Geräte gleichzeitig (nur Entwicklung, im Spiel unsichtbar).

    python3 tools/test-parallel.py            # alle Geräte und Netz, so viele gleichzeitig wie Prozessoren (höchstens 3)
    JOBS=2 python3 tools/test-parallel.py Desktop "Handy klein"

Jedes Gerät läuft als eigener Prozess mit eigenem Testserver (eigener Port).
Am Schluss: Fehler aller Geräte und die Summe. Ausgabe je Gerät in test/logs/.
"""
import os, re, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.argv, args = sys.argv[:1], sys.argv[1:]
src = open(os.path.join(ROOT, "test", "ui-test.py"), encoding="utf-8").read()
devices = re.findall(r'^\s*\("([^"]+)", dict\(', src[src.index("DEVICES = ["):], re.M)
groups = args or devices + ["netz"]
jobs = max(1, int(os.environ.get("JOBS", str(min(3, os.cpu_count() or 2)))))  # mehr als Prozessoren: das 3D-Cockpit wird zu langsam
logs = os.path.join(ROOT, "test", "logs"); os.makedirs(logs, exist_ok=True)

t0 = time.time(); todo = list(groups); running = {}; result = {}
while todo or running:
    while todo and len(running) < jobs:
        g = todo.pop(0); f = open(os.path.join(logs, re.sub(r"\W+", "-", g) + ".txt"), "w")
        env = dict(os.environ, NUR=g, NUR_EXAKT="1")
        running[g] = (subprocess.Popen([sys.executable, "-u", os.path.join(ROOT, "test", "ui-test.py")], cwd=ROOT, env=env, stdout=f, stderr=subprocess.STDOUT), f, time.time())
    time.sleep(2)
    for g, (p, f, ts) in list(running.items()):
        if p.poll() is None: continue
        f.close(); del running[g]
        out = open(f.name, encoding="utf-8").read()
        m = re.search(r"(\d+) von (\d+) Prüfungen bestanden", out)
        fails = [l for l in out.splitlines() if "✗" in l]
        result[g] = (m.group(1) if m else "?", m.group(2) if m else "?", fails, p.returncode)
        print(f"{g:16} {result[g][0]}/{result[g][1]}  ({time.time() - ts:.0f} s){'  ✗ ' + str(len(fails)) if fails else ''}", flush=True)

ok = sum(int(r[0]) for r in result.values() if r[0] != "?"); tot = sum(int(r[1]) for r in result.values() if r[1] != "?")
for g, r in result.items():
    for l in r[2]: print(l)
print(f"\nZusammen: {ok} von {tot} Prüfungen bestanden ({time.time() - t0:.0f} s, {jobs} gleichzeitig).")
sys.exit(0 if ok == tot and all(r[0] != "?" for r in result.values()) else 1)
