import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
/* Druckvorlagen: eine HTML-Datei, die je nach #heft die Seiten setzt. tools/druck.py macht daraus PDFs. */
export default defineConfig({
  root: "druck", base: "./",
  plugins: [viteSingleFile()],
  build: { outDir: "../dist-druck", emptyOutDir: true, assetsInlineLimit: 100000000, cssCodeSplit: false, chunkSizeWarningLimit: 20000 },
});
