import { defineConfig } from "vite";
import basis from "./vite.config.js";

/* Baut nur den Test «Fussgängerwelt» als eine Datei: build/fuss/fussgaenger.html */
export default defineConfig({
  ...basis,
  build: { ...basis.build, outDir: "build/fuss", rollupOptions: { input: "fussgaenger.html" } },
});
