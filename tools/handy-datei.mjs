/* Macht aus dem gebauten Spiel eine Datei, die auch auf dem Android-Handy direkt läuft (Hülle: src/handy-huelle.js):
   node tools/handy-datei.mjs [Quelle] [Ziel] [--probe]      --probe: Testdatei, schickt nichts ins Internet */
import fs from "node:fs";
import { huelle } from "../src/handy-huelle.js";
const probe = process.argv.includes("--probe"),
  [quelle = "dist/index.html", ziel = "dist/Aneinander-vorbei_Handy.html"] = process.argv.slice(2).filter(a => a !== "--probe");
fs.writeFileSync(ziel, huelle(fs.readFileSync(quelle, "utf8"), probe));
console.log(ziel, Math.round(fs.statSync(ziel).size / 1024) + " kB");