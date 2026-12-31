import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
import basis from "../../../vite.config.js";

/* Kleine Ergänzungen am Spiel, nur für diese Datei. Passt eine Stelle nicht mehr, bricht der Bau ab. */
const AENDERUNG = {
  "landschaft/teile.js": [
    /* Fehler im Spiel (main e795b21): Ein Stück, das ringsum an Wasser grenzt, bleibt weiss */
    ["export const laeufe = (e, liste) =>\n  liste", "export const laeufe = (e, liste) =>\n  liste.length === e.length ? [[...liste]] : liste"]
  ],
  "landschaft/fahrspiel.js": [
    /* nach einer Minute beim gewählten Fahrzeug bleiben, solange es unterwegs ist */
    ["const wie = [...Z.leute].find(q => q.an === null);", "const wie = wahl >= 900 || stehtVon(wahl)?.an === null ? { nr: wahl } : [...Z.leute].find(q => q.an === null);"],
    /* auch bei «Los!» */
    ["    wahl = (S.leute[0] || S.fz[0]).nr;", "    if (![...S.leute, ...S.fz].some(q => q.nr === wahl)) wahl = (S.leute[0] || S.fz[0]).nr;"],
    /* Abbiegeknöpfe mit dem nächsten Ort, siehe tafeln.js */
    ["k.append(i, richtung(A, x));", "k.append(i, richtung(A, x));\n              const ort = globalThis.__wohin?.(A.k, x);\n              if (ort) k.append(ort);"],
    /* die Karte wächst mit, siehe reise.js */
    ["        Z = E.Z;\n", "        Z = E.Z;\n        globalThis.__nachMinute?.();\n"],
    ["    laeuft = true;\n    offen = false;", "    laeuft = true;\n    globalThis.__nachMinute?.();\n    offen = false;"],
    ["    get ziele() {", "    get S() {\n      return S;\n    },\n    neuNetz(ohneZurueck) {\n      rest = F.restMerker(S);\n      if (ohneZurueck) alt = [];\n    },\n    rest: (...a) => rest(...a),\n    get ziele() {"],
    ["`Ziel ${x.name}${x.frist", "`${x.fern ? \"Richtung \" + x.fern : \"Ziel \" + x.name}${x.frist"]
  ],
  /* Rückspiegel und Tacho der 3D-Welt auch hier brauchen */
  "welt3d/ansicht.js": [["function makeSpiegel(", "export function makeSpiegel("]]
};
const ergaenze = {
  name: "atlas-ergaenzungen",
  enforce: "pre",
  transform(code, id) {
    const n = Object.keys(AENDERUNG).find(k => id.split("?")[0].endsWith("/src/" + k));
    if (!n) return;
    for (const [a, b] of AENDERUNG[n]) {
      if (code.split(a).length !== 2) this.error("Stelle im Spiel hat sich geändert: " + n + ": " + a);
      code = code.replace(a, () => b);
    }
    return code;
  }
};
/* Eine Datei, die nichts nachlädt: npx vite build -c tools/atlas/spiel/vite.config.js → build/atlas-spiel/tools/atlas/spiel/index.html */
export default defineConfig({
  ...basis,
  assetsInclude: ["**/*.bin", "**/*.gz"],
  plugins: [ergaenze, ...basis.plugins],
  build: { ...basis.build, outDir: "build/atlas-spiel", rollupOptions: { input: fileURLToPath(new URL("index.html", import.meta.url)) } }
});
