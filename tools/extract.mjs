// Werkzeug zum Aufräumen: Zeilen aus einer grossen Funktion in ein eigenes Modul verschieben.
//   node tools/extract.mjs <datei> <von> <bis> <neues-modul> <fabrikname> [export1,export2,...]
// Alle Namen, die der Teil von aussen braucht, werden zu X.name (X = Brücke mit get/set im alten Code).
// Gibt aus: das neue Modul (mit export function fabrik(X) {...; return {exports}}) und die Brücke für den alten Code.
import fs from "fs";
import * as espree from "espree";
import * as eslintScope from "eslint-scope";
import globals from "globals";

const [file, from, to, out, fab, exps = ""] = process.argv.slice(2);
const lines = fs.readFileSync(file, "utf8").split("\n");
const chunk = lines.slice(+from - 1, +to).join("\n");
const exportsWanted = exps ? exps.split(",") : [];
const B = ["X", "Z_", "S_", "BR_"].find(n => !new RegExp(`(^|[^\\w$])${n.replace("$", "\\$")}([^\\w$]|$)`).test(chunk)); /* Name der Brücke: kommt im Teil nicht vor */
const wrapped = `function __f(){\n${chunk}\n}`;
const ast = espree.parse(wrapped, { ecmaVersion: 2022, sourceType: "module", range: true });
const sm = eslintScope.analyze(ast, { ecmaVersion: 2022, sourceType: "module" });
const G = new Set([...Object.keys(globals.browser), ...Object.keys(globals.builtin || globals.es2021), "undefined", "arguments", "globalThis"]);
const free = new Map(); // name -> [{start,end,write,shorthandProp}]
const topScope = sm.acquire(ast.body[0]);
for (const ref of topScope.through) {
  const n = ref.identifier.name; if (G.has(n)) continue;
  if (!free.has(n)) free.set(n, []); free.get(n).push(ref);
}
// Kurzschreibweise {a} in Objekten erkennen
const shorthand = new Set();
(function walk(node) { if (!node || typeof node.type !== "string") return;
  if (node.type === "Property" && node.shorthand && node.value.type === "Identifier") shorthand.add(node.value.range[0]);
  for (const k in node) { const v = node[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === "string") walk(v); } })(ast);
const edits = [];
for (const [n, refs] of free) for (const r of refs) { const [s, e] = r.identifier.range; edits.push([s, e, shorthand.has(s) ? `${n}: ${B}.${n}` : `${B}.${n}`]); }
edits.sort((a, b) => b[0] - a[0]);
let src = wrapped; for (const [s, e, t] of edits) src = src.slice(0, s) + t + src.slice(e);
const body = src.slice(src.indexOf("{\n") + 2, src.lastIndexOf("\n}"));
const writes = [...free].filter(([, r]) => r.some(x => x.isWrite())).map(([n]) => n);
const reads = [...free.keys()];
fs.writeFileSync(out, `/* ausgelagert aus ${file.split("/").pop()} (Aufräumen 21.11.2026). ${B}: Brücke zum Spielzustand. */\nexport function ${fab}(${B}) {\n${body}\n  return { ${exportsWanted.join(", ")} };\n}\n`);
// oben im Teil deklariert und ausserhalb benutzt → muss exportiert werden
const top = topScope; const decl = top ? top.variables.map(v => v.name).filter(n => n !== "arguments") : [];
const rest = lines.slice(0, +from - 1).concat(lines.slice(+to)).join("\n");
const used = decl.filter(n => new RegExp(`(^|[^.\\w$])${n.replace(/\$/g, "\\$")}([^\\w$]|$)`).test(rest));
const lets = top ? top.variables.filter(v => v.defs.some(d => d.parent && d.parent.kind === "let")).map(v => v.name) : [];
console.log("AUSSEN BENUTZT:", used.join(","), "| davon let:", used.filter(n => lets.includes(n)).join(","));
console.log("FREI:", reads.join(","));
console.log("GESCHRIEBEN:", writes.join(","));
console.log("BRUECKE:", "{" + reads.map(n => writes.includes(n) ? `get ${n}(){return ${n};},set ${n}(v){${n}=v;}` : `get ${n}(){return ${n};}`).join(",") + "}");
