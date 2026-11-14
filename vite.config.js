import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { fileURLToPath } from "node:url";

/* Baut eine einzige HTML-Datei (dist/index.html), die ohne Internet und direkt vom Datenträger läuft. */
export default defineConfig({
  plugins: [viteSingleFile()],
  /* Bau-Nummer aus GitHub Actions (für die Update-Prüfung); lokal «lokal» */
  define: { __AV_VERSION__: JSON.stringify(process.env.AV_VERSION || "lokal") },
  resolve: { alias: { "@fontsource": fileURLToPath(new URL("./node_modules/@fontsource", import.meta.url)) } },
  build: { assetsInlineLimit: 100000000, cssCodeSplit: false },
});
