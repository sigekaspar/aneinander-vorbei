/* Eine einzige HTML-Datei, die nichts nachlädt: node tools/atlas/baue.mjs <region.bin> <Ziel.html> */
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import welt3dRahmen from "../welt3d-rahmen.mjs";
const h = f => readFileSync(new URL(f, import.meta.url), "utf8"), [, , bin, ziel] = process.argv;
/* 3D-Teil: three.js und die Zeichenwelt des Spiels, gepackt; die Seite packt ihn erst beim ersten Umschalten aus */
const rahmen = welt3dRahmen(); rahmen.configResolved({ command: "build" });
const teile = { name: "teile", setup(b) { b.onResolve({ filter: /^virtual:welt3d-teile$/ }, a => ({ path: a.path, namespace: "teile" })); b.onLoad({ filter: /.*/, namespace: "teile" }, async () => ({ contents: await rahmen.load.call({ addWatchFile() {} }, "\0virtual:welt3d-teile"), loader: "js" })); } };
const drei = await build({ entryPoints: [fileURLToPath(new URL("drei.js", import.meta.url))], bundle: true, write: false, minify: true, format: "iife", globalName: "DREI3D", target: "es2020", plugins: [teile] });
/* Zeichencode des Spiels für die Karte von oben */
const zeichner = await build({ entryPoints: [fileURLToPath(new URL("zeichnen.js", import.meta.url))], bundle: true, write: false, minify: true, format: "iife", globalName: "ZEICHNER", target: "es2020", define: { document: "ERSATZDOK" } });
const T = { "/*ZEICHNER*/": Buffer.from(zeichner.outputFiles[0].contents).toString("utf8").replaceAll("</", "<\\/"), "/*NETZ*/": readFileSync(bin.replace(/\.bin$/, "-kacheln.gz")).toString("base64"), "/*SCHRIFT*/": readFileSync(new URL("../../node_modules/@fontsource/patrick-hand/files/patrick-hand-latin-400-normal.woff2", import.meta.url)).toString("base64"), "/*KERN*/": h("kern.js"), "/*FAHRZEUGE*/0": h("fahrzeuge.json").replaceAll("</", "<\\/"), "/*DATEN*/": readFileSync(bin).toString("base64"), "/*DINGE*/": readFileSync(bin.replace(/\.bin$/, "-dinge.json.gz")).toString("base64"), "/*WELTDATEN*/": readFileSync(bin.replace(/\.bin$/, "-welten.json.gz")).toString("base64"), "/*VERKEHR*/": h("verkehr.js"), "/*DREI*/": gzipSync(drei.outputFiles[0].contents, { level: 9 }).toString("base64"), "/*BENCH*/": h("bench.js"), "/*SEITE*/": h("seite.js").replace("/*WELTEN*/", () => h("welten.js")).replace("/*FUSS*/", () => h("fuss.js")).replace("/*AUFTRAEGE*/", () => h("auftraege.js")) };
let s = h("seite.html"); for (const [k, v] of Object.entries(T)) s = s.replace(k, () => v);
writeFileSync(ziel, s); console.log(ziel, Math.round(s.length / 1024), "KB");
