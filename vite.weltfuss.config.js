import { defineConfig } from "vite";
import basis from "./vite.config.js";

/* Baut nur den Test «Seebach zu Fuss» als eine Datei: build/weltfuss/welt-fuss.html */
export default defineConfig({
  ...basis,
  build: { ...basis.build, outDir: "build/weltfuss", rollupOptions: { input: "welt-fuss.html" } },
});
