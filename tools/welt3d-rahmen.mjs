/* Bau-Plugin für die 3D-Welt: packt three.js und die Skripte aus src/welt3d/lib in eine einzige Seite als Text.
   Im Spiel: import rahmen from "virtual:welt3d-rahmen"; Der Text läuft in einem Rahmen (srcdoc), darum bleiben
   die globalen Namen der Skripte (THREE, AV) vom Spiel getrennt. Gebraucht von src/welt3d.js. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { transformWithEsbuild } from "vite";

const WURZEL = fileURLToPath(new URL("..", import.meta.url)),
  LIB = path.join(WURZEL, "src/welt3d/lib"),
  ID = "virtual:welt3d-rahmen";
/* Reihenfolge wie in der Musterszene; «:» = kurzer Zwischentext statt einer Datei */
const TEILE = [
  "adresse",
  "three",
  "stift",
  "basis",
  "sparen",
  "wetter",
  "personen",
  "fahrzeuge",
  "cockpit",
  "welt",
  "detail",
  "fahrzeuge2",
  "schiene",
  "wasserluft",
  "leute",
  "cockpit2",
  "orte",
  "orte2",
  "fahren",
  "formen-daten",
  "formen",
  ":AV.WELTEN={};AV.WART={};AV.SCHAU={wasser:[0,[]],luft:[0,[]]};",
  "weltplan",
  "weltspiel",
  "gesamtwelt",
  "weltbau",
  "platz",
  "weltfahrzeuge",
  "einbau"
];
const CSS = `html,body{margin:0;height:100%;overflow:hidden;background:#fdfcf7;font-family:"Patrick Hand","Segoe Print","Bradley Hand","Comic Sans MS",cursive;color:#1d1d1d}
#bild canvas{display:block;touch-action:none}#oben,#leiste,#info{display:none}
#laden{position:fixed;inset:0;display:grid;place-items:center;font-size:22px;text-align:center;padding:12px;background:#fdfcf7}`;

export default function welt3dRahmen() {
  let klein = true;
  return {
    name: "welt3d-rahmen",
    configResolved(c) {
      klein = c.command === "build";
    },
    resolveId: id => (id === ID ? "\0" + ID : null),
    async load(id) {
      if (id !== "\0" + ID) return null;
      const s = [];
      for (const t of TEILE) {
        const datei = t === "three" ? path.join(WURZEL, "node_modules/three/build/three.min.js") : path.join(LIB, t + ".js");
        let code = t[0] === ":" ? t.slice(1) : fs.readFileSync(datei, "utf8");
        if (t[0] !== ":") this.addWatchFile(datei);
        if (klein && t !== "three" && t[0] !== ":")
          code = (await transformWithEsbuild(code, t + ".js", { minify: true, target: "es2020", sourcemap: false })).code;
        s.push("<script>\n" + code.replace(/<\/script/gi, "<\\/script") + "\n</script>");
      }
      const html = `<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>3D-Welt</title><style>${CSS}</style></head>
<body><div id="bild"></div><div id="info"></div>
<div id="oben"><div id="zeit"></div><div id="wetter"></div><div id="farben"></div><div id="modus"></div><button id="pause">Pause</button></div>
<div id="leiste"></div><div id="laden">Die Welt wird gezeichnet …</div>
${s.join("\n")}
</body></html>`;
      /* «<» wird umschrieben, damit die Einzeldatei keine Skript-Enden mitten im Text enthält */
      return "export default " + JSON.stringify(html).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029") + ";";
    }
  };
}
