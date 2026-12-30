/* Fahrzeugbilder aus dem Spiel (src/draw/pen.js) als SVG für die Testseite: node tools/atlas/fahrzeuge.mjs → fahrzeuge.json. Braucht Playwright. */
import { build } from "esbuild";
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || "playwright");
const js = await build({ stdin: { contents: 'import {pen,vehicleTop,NS} from "./src/draw/pen.js";window.F=L=>Object.fromEntries(L.map(([k,l,w,c])=>{const s=document.createElementNS(NS,"svg");s.setAttribute("xmlns",NS);s.setAttribute("viewBox","-110 -40 220 80");s.setAttribute("width","660");s.setAttribute("height","240");document.body.appendChild(s);pen(s);vehicleTop(s,k,l,w,c);return[k,new XMLSerializer().serializeToString(s)]}))', resolveDir: process.cwd() }, bundle: true, write: false, format: "iife" });
const b = await chromium.launch(), p = await b.newPage();
await p.setContent("<body></body>"); await p.addScriptTag({ content: js.outputFiles[0].text });
const F = await p.evaluate(() => window.F([["auto", 52, 21, "#ff5a4e"], ["bus", 115, 29, "#3aa0ff"], ["velo", 21, 7, "#41c46a"], ["lastwagen", 115, 29, "#e8eaee"], ["neunplätzer", 58, 22, "#e8eaee"], ["töff", 24, 9, "#8e939d"]]));
await b.close(); writeFileSync(new URL("./fahrzeuge.json", import.meta.url), JSON.stringify(F)); console.log(Object.entries(F).map(([k, v]) => k + " " + v.length).join(", "));
