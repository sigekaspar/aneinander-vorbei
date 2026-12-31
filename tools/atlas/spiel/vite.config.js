import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
import basis from "../../../vite.config.js";

/* Fehler im Spiel (Stand main e795b21): Ein Stück, das ringsum an Wasser grenzt, bleibt weiss, weil laeufe dafür keinen Anfang findet.
   Hier nur für diese Datei ergänzt. Sobald es im Spiel behoben ist, kann das weg. */
const see = {
  name: "ganzer-see",
  transform(code, id) {
    if (!/landschaft\/teile\.js$/.test(id)) return;
    const neu = code.replace("export const laeufe = (e, liste) =>\n  liste", "export const laeufe = (e, liste) =>\n  liste.length === e.length ? [[...liste]] : liste");
    if (neu === code) this.warn("laeufe hat sich geändert: Ergänzung prüfen");
    return neu;
  }
};
/* Eine Datei, die nichts nachlädt: npx vite build -c tools/atlas/spiel/vite.config.js → build/atlas-spiel/tools/atlas/spiel/index.html */
export default defineConfig({
  ...basis,
  assetsInclude: ["**/*.bin", "**/*.gz"],
  plugins: [see, ...basis.plugins],
  build: { ...basis.build, outDir: "build/atlas-spiel", rollupOptions: { input: fileURLToPath(new URL("index.html", import.meta.url)) } }
});
