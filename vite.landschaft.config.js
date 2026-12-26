import { defineConfig } from "vite";
import basis from "./vite.config.js";

/* Baut nur den Landschaftsbauer als eine Datei: build/landschaft/landschaft.html */
export default defineConfig({
  ...basis,
  build: { ...basis.build, outDir: "build/landschaft", rollupOptions: { input: "landschaft.html" } }
});
