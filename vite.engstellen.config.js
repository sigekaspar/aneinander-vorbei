import { defineConfig } from "vite";
import basis from "./vite.config.js";

/* Baut nur den Test «Engstellen» als eine Datei: build/engstellen/engstellen.html */
export default defineConfig({
  ...basis,
  build: { ...basis.build, outDir: "build/engstellen", rollupOptions: { input: "engstellen.html" } },
});
