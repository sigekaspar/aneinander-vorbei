import { defineConfig } from "vite";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import basis from "../../../vite.config.js";

/* Kleine Ergänzungen am Spiel, nur für diese Datei. Passt eine Stelle nicht mehr, bricht der Bau ab. */
const AENDERUNG = {
  "landschaft/teile.js": [
    /* Fehler im Spiel (main e795b21): Ein Stück, das ringsum an Wasser grenzt, bleibt weiss */
    ["export const laeufe = (e, liste) =>\n  liste", "export const laeufe = (e, liste) =>\n  liste.length === e.length ? [[...liste]] : liste"]
  ],
  /* Auf der echten Karte sind alle Felder gleich lang (1 Feld = 10 km/h). Im Spiel zählt eines in der Luft 100 km/h, darum waren Flugzeuge hier langsamer als Autos */
  "landschaft/fahrt.js": [
    /* Brücken: t.b nennt die zwei Arme, die oben liegen (gezählt am ungedrehten Stück), siehe BR in karte.js */
    ["            if (n === 6 && D(6, a, b) === 1 && arm.length > 2 && !wasser && !W.kreisel) continue;", "            if (n === 6 && D(6, a, b) === 1 && arm.length > 2 && !wasser && !W.kreisel) continue;\n            if (t.b && arm.length > 2 && t.b.includes(a) !== t.b.includes(b)) continue;"],
    ["seg: [v.weg[a.i].k, v.weg[b.i].k] });", "seg: [v.weg[a.i].k, v.weg[b.i].k], st: [stufeVon(S, v.weg[a.i]), stufeVon(S, v.weg[b.i])] });"],
    ["export function koerper(S, v,", "/* 1 auf der Brücke, -1 darunter, 0 sonst */\nexport const stufeVon = (S, g) => {\n  const p = teil(S, g.k);\n  return p?.t.b ? (p.t.b.includes(mod((g.b >= 0 ? g.b : g.a) - p.rot, S.n)) ? 1 : -1) : 0;\n};\nexport function koerper(S, v,"],
    ["      if (a.z !== b.z) {\n        // andere", "      if (a.seg.some((k, i) => a.st[i] && b.seg.some((q, j) => q === k && b.st[j] && b.st[j] !== a.st[i]))) continue; // eines oben, eines unten\n      if (a.z !== b.z) {\n        // andere"],
    ["if (!N || N.weg.length < 3) continue;", "if (!N || N.weg.length < 3 || teil(S, k).t.b) continue;"],
    ["export function verdeckt(S, kk, z) {", "export function verdeckt(S, kk, z, stufe) {"],
    ["  if ((t.x === \"tunnelS\" && z === \"S\")", "  if (t.b) {\n    if (stufe !== -1) return null;\n    const q = Object.values(N).flatMap(W => W.pfade || []).find(q => t.b.includes(q.a) && q.b !== undefined);\n    return { ...lage({ a: (q.a * 2 * Math.PI) / n / ((2 * Math.PI) / n) }, q.w1 / 2 + (\"ag\".includes(q.k1) || q.k1 === \"z\" ? 5 : 26)), quer: 1 };\n  }\n  if ((t.x === \"tunnelS\" && z === \"S\")"],
    /* Wegsuche mit einem Haufen statt der ganzen Liste: Auf dem offenen See dauerte sie sonst über eine halbe Sekunde */
    /* und beim einzigen Ziel aufhören, sobald es erreicht ist */
    ["function dijkstra(S, art, von) {", "function dijkstra(S, art, von, halt) {"],
    ["    if (d > x.d) continue;\n    const k = nachbar(S, x.g.k, x.g.b),", "    if (d > x.d) continue;\n    if (halt && x.g.k === halt) break;\n    const k = nachbar(S, x.g.k, x.g.b),"],
    ["  const M = dijkstra(S, art, von);\n  let best = null;", "  const M = dijkstra(S, art, von, Z.length === 1 && Z[0]);\n  let best = null;"],
    ["    Q.push([d, i]);\n", "    let c = Q.length; const e = [d, i]; while (c) { const u = (c - 1) >> 1; if (Q[u][0] <= d) break; Q[c] = Q[u]; c = u; } Q[c] = e;\n"],
    ["    let b = 0;\n    for (let i = 1; i < Q.length; i++) if (Q[i][0] < Q[b][0]) b = i;\n    const [d, i] = Q.splice(b, 1)[0],\n", "    const oben = Q[0], e = Q.pop(); if (Q.length) { let c = 0; for (;;) { let j = 2 * c + 1; if (j >= Q.length) break; if (j + 1 < Q.length && Q[j + 1][0] < Q[j][0]) j++; if (Q[j][0] >= e[0]) break; Q[c] = Q[j]; c = j; } Q[c] = e; }\n    const [d, i] = oben,\n"],
    /* Hauptstrasse: t.v nennt die Arme ohne Vortritt (gezählt am ungedrehten Stück), siehe vorfahrt in karte.js. Anders als bei der Stopptafel hält man nur, wenn jemand kommt */
    ["const s = teil(S, k).stop || [];", "const s = teil(S, k).stop || [...(teil(S, k).t.v || \"\")].map(j => (+j + teil(S, k).rot) % S.n);"],
    /* Wer an den Haifischzähnen steht, ist noch nicht auf der Kreuzung */
    ["const drinA = A.f > felderBis(S, A, i),\n      drinB = B.f > felderBis(S, B, j);", "const zahn = a => ([...(teil(S, k).t.v || \"\")].some(q => (+q + teil(S, k).rot) % S.n === a) ? 1 : 0),\n      drinA = A.f > felderBis(S, A, i) + zahn(x),\n      drinB = B.f > felderBis(S, B, j) + zahn(y);"],
    /* echte Tempolimits: Ein Stück mit lim gilt statt der Strassenart, wo sonst nichts bremst */
    ["const segWeg = (S, g) => {", "export const tempoVon = (S, g, w) => {\n  const l = \"SG\".includes(w.z) && S.teile[g.k]?.lim;\n  return !l ? w.v : w.v === Math.min(LIMIT[w.k1], LIMIT[w.k2]) ? l : Math.min(l, w.v);\n};\nexport const grundTempo = (S, g) => { const w = segInfo(S, g); return Math.min(LIMIT[w.k1], LIMIT[w.k2]); };\nconst segWeg = (S, g) => {"],
    ["w.felder / Math.min(F.max, w.v)", "w.felder / Math.min(F.max, tempoVon(S, g, w))"],
    ["Math.min(2, w.v) : w.v) < T", "Math.min(2, w.v) : tempoVon(S, g, w)) < T"],
    ['toeff: { n: "Töff", z: "S", W: 9, L: 24, max: 8', 'toeff: { n: "Töff", z: "S", W: 9, L: 24, max: 12'],
    ['auto: { n: "Auto", z: "S", W: 21, L: 52, max: 8', 'auto: { n: "Auto", z: "S", W: 21, L: 52, max: 12'],
    ['taxi: { n: "Taxi", z: "S", W: 21, L: 52, max: 8', 'taxi: { n: "Taxi", z: "S", W: 21, L: 52, max: 12'],
    ['polizei: { n: "Polizei", z: "S", W: 21, L: 52, max: 8', 'polizei: { n: "Polizei", z: "S", W: 21, L: 52, max: 12'],
    ['ambulanz: { n: "Ambulanz", z: "S", W: 24, L: 62, max: 8', 'ambulanz: { n: "Ambulanz", z: "S", W: 24, L: 62, max: 12'],
    ['kleinbus: { n: "Kleinbus", z: "S", W: 24, L: 62, max: 7', 'kleinbus: { n: "Kleinbus", z: "S", W: 24, L: 62, max: 10'],
    ['lastwagen: { n: "Lastwagen", z: "S", W: 28, L: 88, max: 6', 'lastwagen: { n: "Lastwagen", z: "S", W: 28, L: 88, max: 8'],
    ['bus: { n: "Gelenkbus", z: "S", W: 28, L: 116, max: 6', 'bus: { n: "Gelenkbus", z: "S", W: 28, L: 116, max: 8'],
    ["F: 5, L: 100 }", "F: 5, L: 10 }"],
    ["p: 6, r: 2, x: 2, l: 8 }", "p: 20, r: 2, x: 2, l: 40 }"],
    ['z: "P", W: 62, L: 78, max: 8,', 'z: "P", W: 62, L: 78, max: 40,'],
    ['z: "P", W: 44, L: 50, max: 5,', 'z: "P", W: 44, L: 50, max: 25,'],
    ['z: "P", W: 65, L: 90, max: 8,', 'z: "P", W: 65, L: 90, max: 40,'],
    ['z: "P", W: 26, L: 38, max: 4,', 'z: "P", W: 26, L: 38, max: 20,'],
    ['z: "P", W: 28, L: 90, max: 2,', 'z: "P", W: 28, L: 90, max: 12,']
  ],
  /* Graue Autos wählen an der Kreuzung die Strasse, die grob zum Ziel zeigt. Den ganzen Weg zu suchen kostete auf der grossen Karte am meisten Zeit pro Minute */
  "landschaft/loesung.js": [
    /* «Hinüber» mit vielen Fahrzeugen: zuerst Seite für Seite probieren */
    ['import * as F from "./fahrt.js";', 'import * as F from "./fahrt.js";\nimport { gruppen } from "../../tools/atlas/spiel/gruppen.js";'],
    ["  if (!S) return null;\n", "  if (!S) return null;\n  if (S.hin) {\n    const H = gruppen(S);\n    if (H) return H;\n  }\n"]
  ],
  "landschaft/verkehr.js": [
    /* graue Autos im Gegenverkehr geben eine verfahrene Lage früher frei */
    /* steht eines einem eigenen Fahrzeug im Weg, schon nach zwei Minuten */
    ["if (v.steht < 9) return;", "if (v.steht < (E.grund[i] && E.grund[i].nr < 100 ? 2 : 5)) return;"],
    ["  for (let i = 0; i < 6; i++) {\n    const von = wahl(T, zz),\n      zu = wahl(T, zz);", "  const gegen = globalThis.__gegen?.(S);\n  for (let i = 0; i < 6; i++) {\n    const g = gegen && i < 3 && v.nr % 2,\n      von = wahl(g ? gegen.von : T, zz),\n      zu = wahl(g ? gegen.zu : T, zz);"],
    ["const L = A.wahl.map(b => [rest(v.art, { k: A.k, a: A.a, b }, [v.zu]), b])", "const ort = k => { const [q, r] = k.split(\",\").map(Number); return S.n === 6 ? [q + r / 2, r * 0.866] : [q, r]; }, [zx, zy] = ort(v.zu), L = A.wahl.map(b => { const k = F.nachbar(S, A.k, b); if (!k) return [1e6, b]; const [x, y] = ort(k); return [Math.hypot(x - zx, y - zy) + ((v.nr * 7 + x * 13 + y * 29 + b * 5) & 7) / 5, b]; })"]
  ],
  "landschaft/fahrspiel.js": [
    /* Ausweichstelle: sagen, warum es nicht geht, statt den Knopf wegzulassen */
    ["      mehr.push(k);\n    }\n    D.append(feld(...mehr));", "      mehr.push(k);\n    } else if (FZ.z === \"S\" && f.weg.some((g, i) => i < 3 && !g.bucht && F.buchtTeil(S.teile[g.k].t))) {\n      const passt = FZ.W <= 25 && FZ.L <= 66,\n        k = knopf(\"Ausweichstelle\", () => h.sage(passt ? `${kf(wahl).name} ist schon zu weit vorne. Fahre rückwärts, bis die Ausweichstelle vor dir liegt.` : `${kf(wahl).name} ist zu gross für die Ausweichstelle. Ein kleineres Fahrzeug muss ausweichen.`, \"nein\"));\n      k.style.opacity = 0.5;\n      mehr.push(k);\n    }\n    D.append(feld(...mehr));"],
    ["T.append(vorne || frage, los);", "T.append(...[vorne, frage, los].filter(Boolean));"],
    /* Niemand bremst von selbst: Wer in jemanden oder in eine Sperre fahren würde, hat einen Zusammenstoss. Die Minute gilt nicht und wird nochmals gefahren.
       Hinter grauen Autos wird weiter gewartet, denn die sieht man nicht voraus */
    ["    G.minuteVorbei(S.n, E.Z.leute, S.leute, E.Z.t);\n    Anl.anschluss(E.Z);\n    alt.push(", "    const krach = Z.fz.findIndex((f, i) => { const g = E.grund[i]; if (f.grau || f.an !== null || !g || g === \"wohin\" || (g.nr >= 200)) return false; const soll = F.erlaubt(S, f, f.w); return soll !== 0 && Math.abs(E.e[i]) < Math.abs(soll); }),\n      womit = krach < 0 ? null : E.grund[krach];\n    G.minuteVorbei(S.n, E.Z.leute, S.leute, E.Z.t);\n    Anl.anschluss(E.Z);\n    alt.push("],
    ["        $(\"#fahr\").inert = false;\n        Z = E.Z;\n", "        $(\"#fahr\").inert = false;\n        if (womit) {\n          const ich = kf(Z.fz[krach].nr),\n            wen = womit.ev ? \"in die Sperre: \" + Ev.EREIGNIS[S.teile[womit.ev].ev.art].n : womit.fuss ? \"fast in \" + kf(womit.nr).name : \"in \" + kf(womit.nr).name;\n          alt.pop();\n          globalThis.__krach = (globalThis.__krach || 0) + 1;\n          globalThis.__halt?.();\n          wahl = ich.nr;\n          lageZeigen();\n          stand = `Zusammenstoss! ${ich.name} fährt ${wen}. Die Minute gilt nicht: Bremse oder warte.`;\n          zeige();\n          hin();\n          h.sage(stand, \"nein\");\n          return;\n        }\n        Z = E.Z;\n"],
    /* Tempo beim Fliegen in grösseren Schritten */
    ["Math.min(hoechst, e + 1) >= hoechst ? GAS : e + 1)", "Math.min(hoechst, e + (hoechst > 12 ? 5 : 1)) >= hoechst ? GAS : e + (hoechst > 12 ? 5 : 1))"],
    ["setze(Math.max(0, e - 1))", "setze(Math.max(0, e - (hoechst > 12 ? 5 : 1)))"],
    /* echte Linien, siehe linien.js */
    ["  const uhr = t => {\n", "  const uhr = t => {\n    if (globalThis.__uhr) return globalThis.__uhr(t);\n"],
    ["knopf(\"Minute zurück\",", "knopf(globalThis.__uhr ? \"Stück zurück\" : \"Minute zurück\","],
    ["h.sage(\"Eine Minute zurück.\")", "h.sage(globalThis.__uhr ? \"Ein Stück zurück.\" : \"Eine Minute zurück.\")"],
    ["wären es ${min(ideal)}.`));", "wären es ${min(ideal)}.` + (globalThis.__krach ? ` Zusammenstösse: ${globalThis.__krach}.` : \" Ohne Zusammenstoss!\")));"],
    ["el(\"p\", \"satz\", `Alle sind da. Ihr", "el(\"p\", \"satz\", globalThis.__uhr ? globalThis.__uhr.da(Z.t) : `Alle sind da. Ihr"],
    ["? \"1 Minute fahren\" :", "? (globalThis.__uhr ? \"Ein Stück fahren\" : \"1 Minute fahren\") :"],
    ["    if (x.linie)\n      return", "    if (x.nummer) return `${x.name} ${x.text}`;\n    if (x.linie)\n      return"],
    /* nach einer Minute beim gewählten Fahrzeug bleiben, solange es unterwegs ist */
    ["const wie = [...Z.leute].find(q => q.an === null);", "const wie = wahl >= 900 || stehtVon(wahl)?.an === null ? { nr: wahl } : [...Z.leute].find(q => q.an === null);"],
    /* Abbiegeknöpfe mit dem nächsten Ort, siehe tafeln.js */
    ["k.append(i, richtung(A, x));", "k.append(i, richtung(A, x));\n              if (globalThis.__rat?.(A) === x) {\n                k.dataset.rat = 1;\n                k.append(el(\"b\", \"rat\", \"zum Ziel\"));\n              }\n              const ort = globalThis.__wohin?.(A.k, x);\n              if (ort) k.append(ort);"],
    /* die Karte wächst mit, siehe reise.js */
    ["        Z = E.Z;\n", "        Z = E.Z;\n        globalThis.__nachMinute?.();\n"],
    ["    laeuft = true;\n    offen = false;", "    laeuft = true;\n    globalThis.__krach = 0;\n    globalThis.__nachMinute?.();\n    offen = false;"],
    ["    get ziele() {", "    get S() {\n      return S;\n    },\n    neuNetz(ohneZurueck) {\n      rest = F.restMerker(S);\n      if (ohneZurueck) alt = [];\n    },\n    rest: (...a) => rest(...a),\n    get ziele() {"],
    ['{ h: "holt etwas ab", b: "hat geliefert" }', '{ h: ["kleinbus", "ambulanz", "taxi"].includes(x.art) ? "holt jemanden ab" : "holt etwas ab", b: "hat geliefert" }'],
    /* unterwegs liegt das Ziel des Spiels irgendwo auf dem Weg: nicht anzeigen, das Schild aus zielweiser.js zeigt das richtige */
    ["    marke(\"ziel\" + i, text, a, 7, b, \"ziel\", x.farbe);", "    if (i >= n && x.fern) return;\n    marke(\"ziel\" + i, text, a, 7, b, \"ziel\", x.farbe);"]
  ],
  "landschaft/welt3d.js": [["if (this.h && !this.anim.size) this.d", "if (this.h) this.d"], /* sonst wandert die Karte mit jeder Runde weiter weg, weil nur das Grösserwerden zählt */ ["PerspectiveCamera(28, 1, 20, 20000)", "PerspectiveCamera(28, 1, 20, 60000)"], /* lange Linien am Schluss ganz zeigen */ ["  for (const d of dinge(t)) {\n", "  for (const d of dinge(t)) {\n    if ([\"tafel\", \"bruecke\", \"wahr\", \"schilf\", \"steg\", \"fels\"].includes(d.o)) continue;\n"]],
  "landschaft/gehen.js": [["export function pruefeLeute(S, K) {", "export function pruefeLeute(S, K) {\n  if (globalThis.__level) return;"], ["    if (!LEUTE[x.art] || !S.teile[x.von] || !S.teile[x.zu]) continue;", "    if (!LEUTE[x.art] || !S.teile[x.von] || !S.teile[x.zu]) continue;\n    if (x.start && x.ziel) {\n      const P = [x.start, ...(x.halte || []), x.ziel];\n      if (P.slice(1).reduce((a, q, j) => a + (flut(K, LEUTE[x.art].breit, ...P[j]).get(q + \"\") ?? NaN), 0) === x.d) {\n        S.leute.push(x);\n        continue;\n      }\n    }"], /* wer seinen Weg noch hat, bleibt stehen */ /* Levels: Leute bleiben, wo sie geprüft wurden */ 
    ["if (z === \"F\" && t.x !== \"klapp\") continue; // auf der Brücke", "if (t.b || (z === \"F\" && t.x !== \"klapp\")) continue; // auf der Brücke"],
    ["else if (S.weg.length > 2 || S.kreisel)", "else if ((S.weg.length > 2 && !t.b) || S.kreisel)"],
    ["let s = S ? abstand(S, p, n) : { d: 1e9 };", "let s = S ? abstand(S.fuss || S, p, n) : { d: 1e9 };"],
    ['baum = D.filter(d => d.o !== "kiste"),', 'baum = D.filter(d => d.o !== "kiste" && d.o !== "tafel" && d.o !== "bruecke"),']],
  /* Vortritt: Die Mittellinie der Hauptstrasse läuft durch die Kreuzung, an den Nebenstrassen stehen Haifischzähne und die Tafel «Kein Vortritt» (nicht an Feld- und Fusswegen) */
  "landschaft/zeichnen.js": [
    /* See und Wald, siehe natur.js */
    ["  netzFlaeche(c, W, \"#8fd0ff\");\n", "  natur.kies(c, t, { F: W }, R);\n  netzFlaeche(c, W, natur.farbe(t));\n  natur.flach(c, t, { F: W });\n"],
    ["  if (W.seen.length)\n    for (let i = 0; i < 46; i++) {", "  if (natur.tief(t) > 1) natur.wellen(c, t, R);\n  else if (W.seen.length)\n    for (let i = 0; i < 46; i++) {"],
    ["    if (k === \"w\" ? true :", "    if (k === \"w\" ? t.g !== \"k\" : t.g === \"k\" ? false :"],
    ["      if (frei(x, y, k === \"u\" && z < 0.12 ? 4 : r, 1))", "      if (frei(x, y, k === \"u\" && z < 0.12 ? 4 : k === \"w\" ? r * 0.84 : r, 1))"],
    ["o: k === \"u\" || R() < 0.5 ? \"baum\" : \"tanne\"", "o: R() < (natur.TANNEN[t.g] ?? 0.5) * (k === \"u\" && t.g !== \"n\" ? 0 : 1) ? \"tanne\" : \"baum\""],
    /* Wahrzeichen, siehe bauwerke.js */
    ["export const TINTE = \"#1d1d1d\",", "import { zeichne as wahrzeichen } from \"../../tools/atlas/spiel/bauwerke.js\";\nimport * as natur from \"../../tools/atlas/spiel/natur.js\";\nexport const TINTE = \"#1d1d1d\","],
    /* Brücken: t.b nennt die zwei Arme, die oben liegen (gezählt am ungedrehten Stück), siehe BR in karte.js */
    ["        if (n === 6 && D(a, b) === 1 && arm.length > 2) continue;\n        if (z === \"G\"", "        if (n === 6 && D(a, b) === 1 && arm.length > 2) continue;\n        if (t.b && arm.length > 2 && t.b.includes(a) !== t.b.includes(b)) continue;\n        if (z === \"G\""],
    ["    for (const a of arm) if (!hat.has(a)) strahl(a, 0);\n  }\n  merkW", "    for (const a of arm) if (!hat.has(a)) strahl(a, 0);\n    if (t.b && arm.length > 2) W.fuss = { ...W, pfade: W.pfade.filter(p => p.k1 !== \"a\") }; // zu Fuss nur an der Strasse, nicht an der Autobahn\n  }\n  merkW"],
    ["  if (kreuzen(N.S, N.G)) {", "  if (kreuzen(N.S, N.G) && !t.b) {"],
    ["  if (W.S || W.W) gehwege(c, t, W);\n  if (W.S) strasse(c, t, W.S, n);\n  if (W.G) gleis(c, t, W.G, !!W.S || !!W.W);", "  if (t.b) bruecke(c, t, W, n, nurBoden);\n  if ((W.S || W.W) && !t.b) gehwege(c, t, W);\n  if (W.S && !t.b) strasse(c, t, W.S, n);\n  if (W.G && !t.b) gleis(c, t, W.G, !!W.S || !!W.W);"],
    ["function zebras(c, t) {", "/* Zwei Wege übereinander: zuerst der untere, dann Schatten, Brücke und Geländer. In 3D nur der untere, die Brücke steht dort als eigenes Ding (gezeichnet.js) */\nfunction ebenen(t) {\n  const W = wege(t),\n    L = [];\n  for (const z of \"SG\")\n    for (const p of W[z]?.pfade || []) L.push({ z, p, W: { ...W[z], weg: [p.a, p.b], pfade: [p], gerade: true }, oben: t.b.includes(p.a), fuss: z === \"S\" && p.k1 !== \"a\" });\n  return L.sort((a, b) => a.oben - b.oben);\n}\nfunction bruecke(c, t, W, n, nurBoden) {\n  const [u, o] = ebenen(t),\n    male = e => {\n      if (e.fuss) gehwege(c, t, W);\n      e.z === \"S\" ? strasse(c, t, e.W, n) : gleis(c, t, e.W, false);\n    };\n  male(u);\n  if (nurBoden) return;\n  const b = o.p.w1 / 2 + (o.fuss ? 25 : 4);\n  zug(c, o.p.l, \"rgba(40,35,30,.28)\", 2 * b + 18);\n  zug(c, o.p.l, \"#d9d2c4\", 2 * b);\n  male(o);\n  for (const s of [-1, 1]) {\n    zug(c, versatz(o.p.l, s * b), TINTE, 5.5);\n    zug(c, versatz(o.p.l, s * b), \"#cfc6b4\", 2.6);\n  }\n}\nfunction zebras(c, t) {"],
    ["  merk.set(t, alles);\n  return alles;", "  if (!t.w) alles.push(...natur.wuchs(t, W, R, imVieleck, frei));\n  if (t.w) alles.splice(0, alles.length, { o: \"wahr\", x: 0, y: 0, r: 40, a: 0, k: t.w }, ...o.filter(d => \"baum tanne\".includes(d.o) && Math.hypot(d.x, d.y) > 62));\n  if (t.b) {\n    const [u, q] = ebenen(t);\n    alles.push({ o: \"bruecke\", x: 0, y: 0, r: 1, a: (q.p.a * tau) / n, k: [q.z, q.p.k1, q.p.w1, q.fuss ? 1 : 0, u.p.w1 + (u.fuss ? 44 : 6), n].join() });\n  }\n  merk.set(t, alles);\n  return alles;"],
    ["function ding(c, d) {\n", "function ding(c, d) {\n  if (d.o === \"bruecke\") return;\n  if (d.o === \"wahr\") return wahrzeichen(c, d.k);\n  if ([\"schilf\", \"steg\", \"fels\"].includes(d.o)) {\n    c.save();\n    c.translate(d.x, d.y);\n    c.rotate(d.a);\n    natur.zeichne(c, d);\n    return c.restore();\n  }\n"],
    ["const kurz = W.weg.length > 2 && !W.kreisel,", "const kurz = W.weg.length > 2 && !W.kreisel && !(t.v && !t.v.includes(p.a) && !t.v.includes(p.b)),"],
    ["  zebras(c, t);\n  // Platz H", "  zebras(c, t);\n  for (const j of t.v || \"\") {\n    const w = breite(e[j], n) / 2;\n    inLage(c, { x: 0, y: 0, a: (j * tau) / n }, () => {\n      for (let y = -w + 5; y < -1; y += 7) {\n        linie(c, [[75, y - 2.8], [75, y + 2.8], [68, y]]);\n        c.closePath();\n        c.fillStyle = \"#fff\";\n        c.strokeStyle = \"#3a3a3a\";\n        c.lineWidth = 0.9;\n        c.fill();\n        c.stroke();\n      }\n    });\n  }\n  // Platz H"],
    ["  const alles = [...fest, ...o];", "  const alles = [...fest, ...o];\n  for (const j of t.v || \"\")\n    if (!\"kn\".includes(t.e[j])) {\n      const a = (j * tau) / n;\n      for (const s of [-1, 1]) {\n        const h = s * (breite(t.e[j], n) / 2 + 8),\n          x = Math.cos(a) * 65 - Math.sin(a) * h,\n          y = Math.sin(a) * 65 + Math.cos(a) * h;\n        if (W.S.weg.some(i => i !== +j && x * Math.cos((i * tau) / n) + y * Math.sin((i * tau) / n) > 0 && Math.abs(y * Math.cos((i * tau) / n) - x * Math.sin((i * tau) / n)) < breite(t.e[i], n) / 2 + 4)) continue;\n        alles.push({ o: \"tafel\", x, y, r: 2, a });\n        break;\n      }\n    }"],
    ["  if (d.o === \"kiste\") {\n    rechteck(c, -d.w / 2", "  if (d.o === \"tafel\") {\n    linie(c, [[7, -8], [7, 8], [-7, 0]]);\n    c.closePath();\n    c.fillStyle = \"#fff\";\n    c.strokeStyle = \"#c8503c\";\n    c.lineWidth = 3;\n    c.fill();\n    c.stroke();\n  } else if (d.o === \"kiste\") {\n    rechteck(c, -d.w / 2"]
  ],
  /* echte Höhen in der 3D-Welt, siehe hoch3d.js. Ohne Höhen (W.hoch leer) bleibt alles wie im Spiel */
  "landschaft/flotte.js": [
    /* von oben gezeichnet wie in den Levels, siehe vonoben.js */
    ["import { flachesBild, hole } from \"./bilder.js\";", "import { flachesBild, hole } from \"./bilder.js\";\nimport { vonOben } from \"../../tools/atlas/spiel/vonoben.js\";"],
    ["      roh.traverse(o => {\n        if (o.isMesh || o.isLineSegments) {\n          o.material = o.material.clone();", "      if (!(x.bild && hole(x.bild.k))) {\n        roh.visible = false;\n        m.add(vonOben(x, F, l, i, n, planes, () => this.W.neu()));\n      }\n      roh.traverse(o => {\n        if (o.isMesh || o.isLineSegments) {\n          o.material = o.material.clone();"],
    /* Fahrweg fein und ohne schwarzen Rand */
    ["        band(w.breit + 1.4, \"#1d1d1d\", 0.6, 5);\n        band(w.breit, w.farbe, 0.7, 6);", "        band(w.breit * 0.35, w.farbe, 0.7, 5);"],
    ["        kreise(w.punkte, w.breit + 3.2, \"#1d1d1d\", 0.8, 7);\n        kreise(w.punkte, w.breit + 1.8, \"#ffffff\", 0.9, 8);", "        kreise(w.punkte, 2.2, w.farbe, 0.8, 5);"],
    ["        kreise([w.ende], w.breit + 7, \"#1d1d1d\", 1, 9);\n        kreise([w.ende], w.breit + 5.4, w.farbe, 1.1, 10);", "        kreise([w.ende], 4.6, w.farbe, 1, 5);\n        kreise([w.ende], 2.8, \"#ffffff\", 1.1, 5);"],
    ["for (const s of new Set(k.seg)) v ||= verdeckt(S, s, f.z);", "k.seg.forEach((s, i) => (v ||= verdeckt(S, s, f.z, k.st && k.st[i])));"],
    ["line: String(x.linie ||", "line: String(/^Bus (.+)/.exec(x.name)?.[1] || x.linie ||"]],
  "landschaft/gezeichnet.js": [
    /* Schärfe und Schatten, siehe schaerfe.js */
    ["klein ? 1.5 : AV.QU.dichte);\n    this.grob = 1;", "klein ? 1.75 : AV.QU.dichte);\n    this.grob = klein ? 0.86 : 1;"],
    ["  miss(t) {\n", "  miss(t) {\n    return schaerfe(this, t);\n  }\n  missAlt(t) {\n"],
    ["const r = an ? this.dichte * this.grob", "const r = an ? this.zielDichte || this.dichte * this.grob"],
    ["    if (baum || neu) this.schatten.neu();", "    if (baum || neu) this.schattig = true;"],
    ["import { teilBild, dinge, ecken } from \"./zeichnen.js\";", "import { teilBild, dinge, ecken } from \"./zeichnen.js\";\nimport { bruecke3d } from \"../../tools/atlas/spiel/bruecke3d.js\";\nimport { schaerfe } from \"../../tools/atlas/spiel/schaerfe.js\";\nimport { bergbahn, BERGBAHN } from \"../../tools/atlas/spiel/bergbahn.js\";\nimport { baue as wahrzeichen3d } from \"../../tools/atlas/spiel/bauwerke.js\";\nimport { baue as natur3d } from \"../../tools/atlas/spiel/natur.js\";"],
    ["linie: String(x.linie ||", "linie: String(/^Bus (.+)/.exec(x.name)?.[1] || x.linie ||"],
    ["        const v = neu(i),", "        const v = BERGBAHN[f.x.name] && f.x.art === \"zug\" ? bergbahn(AV, f.x, i) : neu(i),"],
    ["    if (d.o === \"beet\") {", "    if (d.o === \"tafel\") {\n      b.zyl(\"metall\", \"#8b9197\", [0, 0, 0], [0, 2.75, 0], 0.05, 0.05, 6);\n      b.bei(0.08, 2.3, 0, 0, Math.PI / 2, 0, 1, () => {\n        const D = (r, y) => [[-r * 0.87, y + r / 2], [0, y - r], [r * 0.87, y + r / 2]];\n        b.platte(\"lack\", \"#c8503c\", D(0.72, 0), 0, 0.04);\n        b.platte(\"lack\", \"#ffffff\", D(0.42, 0), 0.035, 0.03);\n      });\n    } else if (d.o === \"bruecke\") bruecke3d(b, d);\n    else if (d.o === \"wahr\") wahrzeichen3d(b, d.k);\n    else if ([\"schilf\", \"steg\", \"fels\"].includes(d.o)) natur3d(b, d);\n    else if (d.o === \"beet\") {"],
    /* 3D-Stücke auf Vorrat, siehe vorrat.js */
    ["  teil(n, t, tief = []) {\n", "  teil(n, t, tief = []) {\n    if (this.W.vorrat) return this.W.vorrat.teil(this, n, t, tief);\n"],
    ["      if (!e) {\n        e = this.stelleTeil(k, q);", "      if (!e && this.W.vorrat && !this.W.vorrat.darf(q.userData.t)) continue;\n      if (!e) {\n        e = this.stelleTeil(k, q);"],
    ["        this.s.remove(e.g);\n        loesche(e.g, true);\n        this.teile.delete(k);", "        this.s.remove(e.g);\n        e.g.userData.weg ? e.g.userData.weg() : loesche(e.g, true);\n        this.teile.delete(k);"],
    ["      this.s.remove(e.g);\n      loesche(e.g, true);\n      this.stelleTeil(k, e.q, tief)", "      this.s.remove(e.g);\n      e.g.userData.weg ? e.g.userData.weg() : loesche(e.g, true);\n      this.stelleTeil(k, e.q, tief)"],
    /* früher gröber zeichnen, wenn es stockt */
    ["/ 12 > 48", "/ 12 > 30"],
    ["        [a[0] * M, -1.05, a[1] * M],\n        [c[0] * M, -1.05, c[1] * M],\n        [c[0] * M, -0.01, c[1] * M],\n        [a[0] * M, -0.01, a[1] * M]", "        [a[0] * M, H(a) - 1.05, a[1] * M],\n        [c[0] * M, H(c) - 1.05, c[1] * M],\n        [c[0] * M, H(c) - 0.01, c[1] * M],\n        [a[0] * M, H(a) - 0.01, a[1] * M]"],
    ["    b.grob = 0.05;", "    b.grob = 0.05;\n    const hoch = this.W.hoch,\n      H = p => (hoch ? hoch.lokal(p[0], p[1]) : 0),\n      HD = d => (hoch ? hoch.fuss(d) : 0);"],
    ["f.g.position.set(d.x * M, 0, d.y * M);", "f.g.position.set(d.x * M, H([d.x, d.y]), d.y * M);"],
    ["b.bei(d.x * M, 0, d.y * M, 0, -d.a", "b.bei(d.x * M, HD(d), d.y * M, 0, -d.a"],
    ["    const g = new T.BufferGeometry();\n    g.setAttribute(\"position\", new T.Float32BufferAttribute(p, 3));\n    g.setAttribute(\"normal\"", "    this.W.hoch?.boden(n, p, uv, norm, M);\n    const g = new T.BufferGeometry();\n    g.setAttribute(\"position\", new T.Float32BufferAttribute(p, 3));\n    g.setAttribute(\"normal\""],
    ["    const g = mitFarben(() => this.teil(q.userData.n, q.userData.t, tief)),", "    this.W.hoch?.stueck(q);\n    const g = mitFarben(() => this.teil(q.userData.n, q.userData.t, tief)),"],
    ["g.position.set(q.position.x * M, q.position.y * M, q.position.z * M);", "g.position.set(q.position.x * M, q.position.y * M + (this.W.hoch ? this.W.hoch.mitte(q) : 0), q.position.z * M);"],
    ["      const y = q.position.y * M;", "      const y = q.position.y * M + (this.W.hoch ? this.W.hoch.mitte(q) : 0);"],
    ["          g.position.x + x * c + z * s,\n          0,", "          g.position.x + x * c + z * s,\n          this.W.hoch ? this.W.hoch.y((g.position.x + x * c + z * s) / M, (g.position.z - x * s + z * c) / M) - 0.05 : 0,"],
    ["        g.position.set(x, (m.userData.hoch || 0) * M, z);\n        g.rotation.y = m.rotation.y;", "        g.position.set(x, (m.userData.hoch || 0) * M, z);\n        g.rotation.y = m.rotation.y;\n        this.W.hoch?.stelle(g, m, karte === this.fz);"],
    ["        m = new T.Mesh(q.geometry, this.flach.get(k));", "        m = new T.Mesh(this.W.hoch ? this.W.hoch.form(q) : q.geometry, this.flach.get(k));"],
    ["      m.scale.copy(q.scale).multiplyScalar(M);", "      m.scale.copy(q.scale).multiplyScalar(M);\n      this.W.hoch?.marke(m, q);"],
    ["((w.m.userData.hoch = w.hoch * 95), w.m)", "((w.m.userData.hoch = w.hoch * 95), (w.m.userData.luft = f.z === \"P\"), (w.m.userData.frei = /helikopter|zeppelin/.test(f.x.art)), w.m)"],
    ["    this.miss(jetzt);\n    if (bewegt) {", "    this.miss(jetzt);\n    const Y = this.W.hoch ? this.W.hoch.blick(this) : 0;\n    if (bewegt) {"],
    ["    k.up.copy(W.k.up);\n    k.lookAt(W.x * M, 0, W.z * M);", "    k.position.y += Y;\n    k.up.copy(W.k.up);\n    k.lookAt(W.x * M, Y, W.z * M);"],
    ["k.far = W.d * M * 5 + 200;", "k.far = this.W.hoch?.fern?.an ? 32000 : W.d * M * 5 + 200;"],
    ["    this.ziel.set(W.x * M, 0, W.z * M);", "    this.ziel.set(W.x * M, Y, W.z * M);"]
  ],
  /* Schatten: die Mitte folgt der Höhe */
  "welt3d/lib/stift.js": [
    ["mitte.set(x, 0, z); stelle(cS", "mitte.set(x, ziel.y || 0, z); stelle(cS"],
    ["mitte.set(Math.round(ziel.x / p) * p, 0, Math.round(ziel.z / p) * p)", "mitte.set(Math.round(ziel.x / p) * p, ziel.y || 0, Math.round(ziel.z / p) * p)"]
  ],
  /* Rückspiegel und Tacho der 3D-Welt auch hier brauchen */
  "welt3d/ansicht.js": [["function makeSpiegel(", "export function makeSpiegel("]]
};
/* ordne aus src/welt3d/lib/sparen.js als eigener Prozess */
const ordne = {
  name: "atlas-ordne",
  resolveId: id => (id === "virtual:ordne" ? "\0ordne" : null),
  load(id) {
    if (id !== "\0ordne") return;
    const s = readFileSync(new URL("../../../src/welt3d/lib/sparen.js", import.meta.url), "utf8"),
      kopf = s.match(/MASCHE = \[[^\]]*\], STUF = \d+, dStufe = [^;]+;/),
      a = s.indexOf("  const ordne = g => {"),
      b = s.indexOf("  const v = new T.Vector3();", a);
    if (!kopf || a < 0 || b < 0) this.error("Stelle im Spiel hat sich geändert: sparen.js");
    const code = `const T = { BufferAttribute: class { constructor(a) { this.array = a; } } }, ${kopf[0]}\n${s.slice(a, b)}
onmessage = e => { const { nr, P, N, I, w3 } = e.data, g = { userData: {}, groups: [], index: { array: I }, attributes: { position: { array: P }, normal: { array: N, itemSize: w3 } }, setIndex(x) { this.J = x.array; }, setDrawRange() {} }; ordne(g); postMessage({ nr, J: g.J, sp: g.userData.sp }, g.J ? [g.J.buffer] : []); };`;
    return "export default " + JSON.stringify(code);
  }
};
const ergaenze = {
  name: "atlas-ergaenzungen",
  enforce: "pre",
  transform(code, id) {
    const n = Object.keys(AENDERUNG).find(k => id.split("?")[0].endsWith("/src/" + k));
    if (!n) return;
    for (const [a, b] of AENDERUNG[n]) {
      if (code.split(a).length !== 2) this.error("Stelle im Spiel hat sich geändert: " + n + ": " + a);
      code = code.replace(a, () => b);
    }
    return code;
  }
};
/* Eine Datei, die nichts nachlädt: npx vite build -c tools/atlas/spiel/vite.config.js → build/atlas-spiel/tools/atlas/spiel/index.html */
export default defineConfig({
  ...basis,
  assetsInclude: ["**/*.bin", "**/*.gz"],
  plugins: [ordne, ergaenze, ...basis.plugins],
  worker: { format: "iife", plugins: () => [ergaenze] },
  build: { ...basis.build, outDir: "build/atlas-spiel", rollupOptions: { input: fileURLToPath(new URL("index.html", import.meta.url)) } }
});
