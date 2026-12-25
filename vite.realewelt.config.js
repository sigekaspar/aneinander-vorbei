import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
import basis from "./vite.config.js";
/* Testdatei «Reale Welt» als einzelne HTML-Datei: npx vite build -c vite.realewelt.config.js → dist-realewelt/index.html */
export default defineConfig({
  ...basis,
  root: fileURLToPath(new URL("./tools/realewelt/test", import.meta.url)),
  build: { ...basis.build, outDir: fileURLToPath(new URL("./dist-realewelt", import.meta.url)), emptyOutDir: true }
});
