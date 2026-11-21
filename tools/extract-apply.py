"""Teil einer grossen Datei in ein eigenes Modul verschieben (nutzt tools/extract.mjs).
    python3 tools/extract-apply.py <datei> <von> <bis> <modul.js> <fabrik> [--extra name1,name2]
Ersetzt die Zeilen durch  const { ... } = fabrik({Brücke});  und fügt den Import hinzu.
--extra: zusätzliche Namen, die exportiert werden sollen."""
import os, re, subprocess, sys
f, a, b, mod, fab = sys.argv[1:6]
extra = sys.argv[sys.argv.index("--extra") + 1].split(",") if "--extra" in sys.argv else []
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
o = subprocess.run(["node", os.path.join(root, "tools/extract.mjs"), f, a, b, mod, fab, "x"], capture_output=True, text=True, check=True).stdout
used = [x for x in o.split("AUSSEN BENUTZT:")[1].split("|")[0].strip().split(",") if x]
lets = [x for x in o.split("davon let:")[1].split("\n")[0].strip().split(",") if x]
if lets: sys.exit("Achtung, let-Variablen werden aussen benutzt: " + ",".join(lets))
brueck = o.split("BRUECKE:")[1].strip()
exps = sorted(set(used + extra))
src = open(mod).read().replace("return { x };", "return { " + ", ".join(exps) + " };")
open(mod, "w").write(src)
L = open(f).read().split("\n")
ind = re.match(r"\s*", L[int(a) - 1]).group(0)
new = f"{ind}let {{ {', '.join(exps)} }} = {fab}({brueck});"
L = L[: int(a) - 1] + [new] + L[int(b):]
txt = "\n".join(L)
rel = "./" + os.path.relpath(mod, os.path.dirname(f)).replace(os.sep, "/")
imp = f'import {{ {fab} }} from "{rel}";'
first = min(i for i, l in enumerate(txt.split("\n")) if l.startswith("import "))
T = txt.split("\n"); T.insert(first, imp); open(f, "w").write("\n".join(T))
print("exportiert:", ", ".join(exps)); print(o.split("AUSSEN")[0])
