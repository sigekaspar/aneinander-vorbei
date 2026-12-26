/* Eine einzige HTML-Datei, die nichts nachlädt: node tools/atlas/baue.mjs <region.bin> <Ziel.html> */
import { readFileSync, writeFileSync } from "node:fs";
const h = f => readFileSync(new URL(f, import.meta.url), "utf8"), [, , bin, ziel] = process.argv;
const T = { "/*SCHRIFT*/": readFileSync(new URL("../../node_modules/@fontsource/patrick-hand/files/patrick-hand-latin-400-normal.woff2", import.meta.url)).toString("base64"), "/*KERN*/": h("kern.js"), "/*FAHRZEUGE*/0": h("fahrzeuge.json").replaceAll("</", "<\\/"), "/*DATEN*/": readFileSync(bin).toString("base64"), "/*SEITE*/": h("seite.js") };
let s = h("seite.html"); for (const [k, v] of Object.entries(T)) s = s.replace(k, () => v);
writeFileSync(ziel, s); console.log(ziel, Math.round(s.length / 1024), "KB");
