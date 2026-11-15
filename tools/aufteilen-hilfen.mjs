/* Werkzeug zum Aufteilen grosser Spielart-Dateien. Aufruf: node tools/aufteilen-hilfen.mjs src/modes/welt.js src/modes/welt-hilfen.js ./welt-hilfen.js [dry]; SKIP=a,b schliesst Namen aus. */
/* Zieht reine Hilfen (const/function ohne Zustand) aus start() einer Spielart in ein eigenes Modul. */
import fs from "fs"; import * as espree from "espree"; import { Linter } from "eslint"; import globals from "globals";
const [file, outFile, importPath, dry] = process.argv.slice(2);
const src = fs.readFileSync(file, "utf8");
const ast = espree.parse(src, { ecmaVersion: 2022, sourceType: "module", range: true });
const L = new Linter({ configType: "flat" });
const ex = ast.body.find(n => n.type === "ExportNamedDeclaration" && n.declaration && n.declaration.type === "FunctionDeclaration" && n.declaration.id.name === "start");
const imported = new Set(), importNodes = [];
ast.body.filter(n => n !== ex).forEach(n => { if (n.type === "ImportDeclaration") { importNodes.push(n); n.specifiers.forEach(s => imported.add(s.local.name)); } else if (n.type === "VariableDeclaration") n.declarations.forEach(d => { if (d.id.type === "ObjectPattern") d.id.properties.forEach(p => imported.add(p.value.name)); else imported.add(d.id.name); }); else if (n.type === "FunctionDeclaration") imported.add(n.id.name); });
const body = ex.declaration.body.body, decl = [];
for (const n of body) { if (n.type === "FunctionDeclaration") decl.push({ names: [n.id.name], n, fn: true }); else if (n.type === "VariableDeclaration" && n.declarations.every(d => d.id.type === "Identifier")) decl.push({ names: n.declarations.map(d => d.id.name), n, kind: n.kind }); }
const ES = { ...globals.es2021 };
const free = (d) => { const code = src.slice(...d.n.range); const g = d.fn || /^\s*(const|let)\s+\w+\s*=\s*(\([^)]*\)|\w+)\s*=>/.test(code) && d.names.length === 1 ? { ...globals.browser } : ES;
  const msgs = L.verify(code, { languageOptions: { ecmaVersion: 2022, sourceType: "module", globals: g }, rules: { "no-undef": "error" } });
  return [...new Set(msgs.map(m => (m.message.match(/'([^']+)'/) || [])[1]).filter(Boolean))]; };
const info = new Map(); decl.forEach(d => d.names.forEach(nm => info.set(nm, d)));
const F = new Map(decl.map(d => [d, free(d)]));
const rest = (d) => src.slice(ex.declaration.body.range[0], ex.declaration.body.range[1]);
const SKIP = new Set((process.env.SKIP || "").split(",")); let cand = new Set(decl.filter(d => d.kind !== "let" && d.kind !== "var" && !d.names.some(n => SKIP.has(n))));
// keine Namen, die irgendwo neu zugewiesen werden
let ch = true; while (ch) { ch = false; for (const d of [...cand]) if (F.get(d).some(x => !imported.has(x) && !(info.has(x) && cand.has(info.get(x))))) { cand.delete(d); ch = true; } }
const moved = [...cand].sort((a, b) => a.n.range[0] - b.n.range[0]);
let tot = 0; moved.forEach(d => tot += d.n.range[1] - d.n.range[0]);
console.log(moved.length, "Teile,", tot, "Zeichen:", moved.map(d => d.names.join(",")).join(" "));
if (dry) process.exit(0);
const names = moved.flatMap(d => d.names);
// neues Modul: gleiche Importe (nur benutzte), dann die Teile mit export
const movedCode = moved.map(d => "export " + src.slice(...d.n.range)).join("\n");
const usedImp = importNodes.map(n => { const sp = n.specifiers.filter(s => new RegExp("\\b" + s.local.name + "\\b").test(movedCode)); if (!sp.length) return null;
  const rel = n.source.value.startsWith(".") ? n.source.value : n.source.value; return src.slice(...n.range).replace(/\{[^}]*\}/, m => m) ; }).filter(Boolean);
// lokale const-Destrukturierungen oben (z.B. const {..}=E) mitnehmen, wenn benutzt
const topConsts = ast.body.filter(n => n !== ex && n.type === "VariableDeclaration").map(n => src.slice(...n.range)).filter(c => true);
fs.writeFileSync(outFile, "/* Aus " + file.split("/").pop() + " herausgelöst: reine Hilfen ohne Spielzustand (automatisch verschoben). */\n" + usedImp.join("\n") + "\n" + topConsts.join("\n") + "\n" + movedCode + "\n");
// aus der Datei entfernen (von hinten nach vorne)
let out = src; [...moved].reverse().forEach(d => { let [a, b] = d.n.range; if (out[b] === "\n") b++; out = out.slice(0, a) + out.slice(b); });
const lastImp = importNodes[importNodes.length - 1].range[1];
out = out.slice(0, lastImp) + `\nimport { ${names.join(", ")} } from "${importPath}";` + out.slice(lastImp);
fs.writeFileSync(file, out);
