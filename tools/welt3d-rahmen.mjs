/* Bau-Plugin für die 3D-Welt: packt three.js und die Skripte aus src/welt3d/lib in eine einzige Seite als Text.
   Im Spiel: import rahmen from "virtual:welt3d-rahmen"; Der Text läuft in einem Rahmen (srcdoc), darum bleiben
   die globalen Namen der Skripte (THREE, AV) vom Spiel getrennt. Gebraucht von src/welt3d.js. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { transformWithEsbuild } from "vite";

const WURZEL = fileURLToPath(new URL("..", import.meta.url)),
  LIB = path.join(WURZEL, "src/welt3d/lib"),
  ID = "virtual:welt3d-rahmen",
  /* die einzelnen Skripte als Text: { Name: Code }. «Zu Fuss» (src/welt3d/lade.js) nimmt dieselben, so stehen sie nur einmal in der Spieldatei */
  IDT = "virtual:welt3d-teile";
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
  "wahrzeichen",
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
    resolveId: id => (id === ID || id === IDT ? "\0" + id : null),
    async load(id) {
      const klar = s => JSON.stringify(s).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
      if (id === "\0" + IDT) {
        const o = {};
        for (const t of TEILE) {
          if (t === "three" || t[0] === ":") continue;
          const datei = path.join(LIB, t + ".js");
          let code = fs.readFileSync(datei, "utf8").replace(/^\uFEFF/, "");
          this.addWatchFile(datei);
          if (klein) code = (await transformWithEsbuild(code, t + ".js", { minify: true, target: "es2020", sourcemap: false })).code;
          o[t] = code;
        }
        return "export default " + klar(o) + ";";
      }
      if (id !== "\0" + ID) return null;
      const three = fs.readFileSync(path.join(WURZEL, "node_modules/three/build/three.min.js"), "utf8"),
        kopf = `<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>3D-Welt</title><style>${CSS}</style></head>
<body><div id="bild"></div><div id="info"></div>
<div id="oben"><div id="zeit"></div><div id="wetter"></div><div id="farben"></div><div id="modus"></div><button id="pause">Pause</button></div>
<div id="leiste"></div><div id="laden">Die Welt wird gezeichnet …</div>
`;
      /* «<» wird umschrieben, damit die Einzeldatei keine Skript-Enden mitten im Text enthält */
      return `import T from "${IDT}";
const three = ${klar(three)}, skript = c => ${klar("<script>\n")} + c.replace(/<\\/script/gi, "<\\\\/script") + ${klar("\n</script>\n")};
export default ${klar(kopf)} + ${JSON.stringify(TEILE)}.map(t => skript(t === "three" ? three : t[0] === ":" ? t.slice(1) : T[t])).join("") + ${klar("</body></html>")};`;
    }
  };
}
