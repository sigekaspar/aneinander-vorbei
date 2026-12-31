import { defineConfig } from "vite";
import basis from "./vite.config.js";

/* Baut nur das Einscannen als eine Datei zum Ausprobieren: build/ausschneiden/ausschneiden.html */
export default defineConfig({
  ...basis,
  build: { ...basis.build, outDir: "build/ausschneiden", rollupOptions: { input: "ausschneiden.html" } }
});
