/* Fahrzeugbilder aus dem Spiel (src/draw/pen.js) als SVG für die Testseite: node tools/atlas/fahrzeuge.mjs → fahrzeuge.json. Braucht Playwright. */
import { build } from "esbuild";
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || "playwright");
const js = await build({ stdin: { contents: `import {pen,vehicleTop,NS} from "./src/draw/pen.js";import {schiffOben} from "./src/draw/fahrzeuge-form.js";import {flugzeugOben} from "./src/draw/flugzeuge.js";import {TYP} from "./src/engine/flug.js";
/* Bild 220 breit; bei grossen Fahrzeugen verkleinert (Länge 200). quer = halbe Höhe des Bilds */
window.F=L=>Object.fromEntries(L.map(([k,l,w,c,art])=>{const m=art?200/l:Math.min(1,200/l),quer=art==="flug"?110:40,s=document.createElementNS(NS,"svg");s.setAttribute("xmlns",NS);s.setAttribute("viewBox","-110 "+-quer+" 220 "+2*quer);s.setAttribute("width","660");s.setAttribute("height",6*quer);document.body.appendChild(s);pen(s);
if(art==="schiff"){const g=document.createElementNS(NS,"g");g.setAttribute("transform","scale(10)");s.appendChild(g);schiffOben(g,k,20,w/l*20,c,{voll:true})}
else if(art==="flug"){const t=Object.values(TYP).find(t=>t.name===k)||TYP[k],g=document.createElementNS(NS,"g");g.setAttribute("transform","scale("+200/Math.max(t.l,t.span)+")");s.appendChild(g);flugzeugOben(g,t,c,{voll:true})}
else if(k==="traktor"){vehicleTop(s,"auto",l*m,w*m,c)}else if(k==="lieferwagen"){vehicleTop(s,"kleinbus",l*m,w*m,c)}else vehicleTop(s,k,l*m,w*m,c);
return[k,new XMLSerializer().serializeToString(s)]}));window.T=TYP`, resolveDir: process.cwd() }, bundle: true, write: false, format: "iife" });
const b = await chromium.launch(), p = await b.newPage();
await p.setContent("<body></body>"); await p.addScriptTag({ content: js.outputFiles[0].text });
const S = "schiff", U = "flug", F = await p.evaluate(L => window.F(L), [["auto", 52, 21, "#ff5a4e"], ["bus", 115, 29, "#3aa0ff"], ["velo", 21, 7, "#41c46a"], ["lastwagen", 115, 29, "#e8eaee"], ["neunplätzer", 58, 22, "#e8eaee"], ["töff", 24, 9, "#8e939d"],
  ["polizei", 52, 21, "#ffffff"], ["ambulanz", 62, 24, "#ffffff"], ["feuerwehr", 100, 29, "#e2261c"], ["pizza", 26, 9, "#ff9a3a"], ["kleinbus", 62, 24, "#a777ff"], ["gelenkbus", 207, 29, "#3aa0ff"], ["tram", 345, 27, "#41c46a"], ["traktor", 44, 22, "#5fae4a"], ["lieferwagen", 62, 24, "#ffd23a"],
  ["Paddelboot", 54, 14, "#ff9d3c", S], ["Segelboot", 90, 30, "#4f9fe8", S], ["Yacht", 160, 46, "#5cc46e", S], ["Frachtschiff", 340, 74, "#4f9fe8", S], ["Sandschiff", 340, 74, "#e7b416", S], ["Flusskreuzer", 380, 74, "#a77be0", S], ["Passagierschiff", 340, 74, "#ff6a55", S], ["Autofähre", 260, 84, "#3fc0b8", S], ["Containerschiff", 460, 90, "#59606a", S], ["Kreuzfahrtschiff", 560, 104, "#ffcf3f", S], ["Kontrollschiff", 115, 38, "#ff9d3c", S],
  ["Helikopter", 110, 110, "#ff6a55", U], ["Propeller", 100, 100, "#ffd23a", U], ["Zeppelin", 300, 100, "#3fc0b8", U], ["A320", 330, 330, "#3aa0ff", U], ["A350", 440, 440, "#4f9fe8", U], ["A380", 480, 480, "#41c46a", U], ["Antonov", 500, 500, "#ff9a3a", U], ["Beluga", 400, 400, "#a777ff", U]]);
console.log(JSON.stringify(await p.evaluate(() => window.T)));
await b.close(); writeFileSync(new URL("./fahrzeuge.json", import.meta.url), JSON.stringify(F)); console.log(Object.entries(F).map(([k, v]) => k + " " + v.length).join(", "));
