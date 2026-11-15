/* Löst einen Abschnitt aus start() einer Spielart in ein eigenes Modul: export function NAME(X){...}.
   Aufruf: node extract.mjs datei.js vonZeile bisZeile neu.js NAME ./import-pfad.js */
import fs from "fs"; import * as espree from "espree"; import * as eslintScope from "eslint-scope"; import estraverse from "estraverse";
const [file, l0, l1, outFile, NAME, importPath] = process.argv.slice(2);
const src = fs.readFileSync(file, "utf8");
const ast = espree.parse(src, { ecmaVersion: 2022, sourceType: "module", range: true, loc: true });
const sm = eslintScope.analyze(ast, { ecmaVersion: 2022, sourceType: "module" });
const ex = ast.body.find(n => n.type === "ExportNamedDeclaration" && n.declaration && n.declaration.type === "FunctionDeclaration" && n.declaration.id.name === "start");
const fnode = ex.declaration, fscope = sm.acquire(fnode);
const body = fnode.body.body, sec = body.filter(n => n.loc.start.line >= +l0 && n.loc.end.line <= +l1);
const a = sec[0].range[0], b = sec[sec.length - 1].range[1];
const inSec = r => r[0] >= a && r[1] <= b;
const vars = fscope.variables.filter(v => v.name !== "arguments");
const D = vars.filter(v => v.defs.length && v.defs.every(d => inSec(d.node.range || d.name.range)));
const Dset = new Set(D);
// parents for shorthand detection
const parent = new Map(); estraverse.traverse(ast, { enter(n, p) { parent.set(n, p); }, fallback: "iteration" });
const edits = []; // {r:[s,e], text}
const O = new Map(), U = new Map();
const repl = (id, obj) => { const p = parent.get(id); if (p && p.type === "Property" && p.shorthand && p.value === id) edits.push({ r: id.range, text: `${id.name}:${obj}.${id.name}` }); else edits.push({ r: id.range, text: `${obj}.${id.name}` }); };
for (const v of vars) for (const ref of v.references) { const id = ref.identifier, here = inSec(id.range);
  if (here && !Dset.has(v)) { O.set(v.name, v); repl(id, "X"); }
  else if (!here && Dset.has(v)) { U.set(v.name, v); repl(id, NAME); } }
const isLet = v => v.defs.some(d => d.type === "Variable" && d.parent && d.parent.kind === "let") || v.references.some(r => r.isWrite() && !r.init);
const acc = (n, v, obj) => `get ${n}(){return ${obj?obj+".":""}${n};}` + (isLet(v) ? `,set ${n}(q){${obj?obj+".":""}${n}=q;}` : "");
const apply = (text, off, es) => { es = es.filter(e => e.r[0] >= off && e.r[1] <= off + text.length).sort((x, y) => y.r[0] - x.r[0]); for (const e of es) text = text.slice(0, e.r[0] - off) + e.text + text.slice(e.r[1] - off); return text; };
const secCode = apply(src.slice(a, b), a, edits);
const imports = ast.body.filter(n => n.type === "ImportDeclaration").map(n => src.slice(...n.range)).map(s => s.replace(/from "\.\/(.*)"/, 'from "./$1"'));
const topConsts = ast.body.filter(n => n !== ex && n.type === "VariableDeclaration").map(n => src.slice(...n.range));
const ret = [...U.entries()].map(([n, v]) => acc(n, v, "")).join(",\n  ");
fs.writeFileSync(outFile, `/* Aus ${file.split("/").pop()} herausgelöst (${NAME}). X = Zugang zum Spielzustand der Spielart. */\n${imports.join("\n")}\n${topConsts.join("\n")}\nexport function ${NAME}(X){\n${secCode}\nreturn {\n  ${ret}};\n}\n`);
// in der Datei: Abschnitt ersetzen; X mit Zugriffen
const xo = [...O.entries()].map(([n, v]) => acc(n, v, "")).join(",\n  ");
const repText = `const ${NAME}=${NAME}Fn({\n  ${xo}});`;
let out = src.slice(0, a) + repText + src.slice(b);
// Zugriffe ausserhalb umschreiben (Positionen nach b verschieben sich)
const delta = repText.length - (b - a);
const outsideEdits = edits.filter(e => !inSec(e.r)).map(e => e.r[0] >= b ? { r: [e.r[0] + delta, e.r[1] + delta], text: e.text } : e).sort((x, y) => y.r[0] - x.r[0]);
for (const e of outsideEdits) out = out.slice(0, e.r[0]) + e.text + out.slice(e.r[1]);
const lastImp = ast.body.filter(n => n.type === "ImportDeclaration").pop().range[1];
out = out.slice(0, lastImp) + `\nimport { ${NAME} as ${NAME}Fn } from "${importPath}";` + out.slice(lastImp);
fs.writeFileSync(file, out);
console.log("Abschnitt", b - a, "Zeichen; aussen benutzt:", [...U.keys()].join(" "), "| braucht:", [...O.keys()].length, "Namen");
