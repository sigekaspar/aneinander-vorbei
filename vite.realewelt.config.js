import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
import basis from "./vite.config.js";
/* Testdatei «Reale Welt» als einzelne HTML-Datei: npx vite build -c vite.realewelt.config.js → dist-realewelt/index.html
   Waben: RW=2 npx vite build -c vite.realewelt.config.js → dist-realewelt2/index.html */
const NR = process.env.RW || "1";
export default defineConfig({
  ...basis,
  define: { __RW__: JSON.stringify(NR) },
  root: fileURLToPath(new URL("./tools/realewelt/test", import.meta.url)),
  build: { ...basis.build, outDir: fileURLToPath(new URL(NR === "1" ? "./dist-realewelt" : "./dist-realewelt" + NR, import.meta.url)), emptyOutDir: true }
});
