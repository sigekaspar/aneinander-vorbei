import { defineConfig } from "vite";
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
    ["F: 5, L: 100 }", "F: 5, L: 10 }"],
    ["p: 6, r: 2, x: 2, l: 8 }", "p: 20, r: 2, x: 2, l: 40 }"],
    ['z: "P", W: 62, L: 78, max: 8,', 'z: "P", W: 62, L: 78, max: 40,'],
    ['z: "P", W: 44, L: 50, max: 5,', 'z: "P", W: 44, L: 50, max: 25,'],
    ['z: "P", W: 65, L: 90, max: 8,', 'z: "P", W: 65, L: 90, max: 40,'],
    ['z: "P", W: 26, L: 38, max: 4,', 'z: "P", W: 26, L: 38, max: 20,'],
    ['z: "P", W: 28, L: 90, max: 2,', 'z: "P", W: 28, L: 90, max: 12,']
  ],
  "landschaft/fahrspiel.js": [
    /* Tempo beim Fliegen in grösseren Schritten */
    ["Math.min(hoechst, e + 1) >= hoechst ? GAS : e + 1)", "Math.min(hoechst, e + (hoechst > 9 ? 5 : 1)) >= hoechst ? GAS : e + (hoechst > 9 ? 5 : 1))"],
    ["setze(Math.max(0, e - 1))", "setze(Math.max(0, e - (hoechst > 9 ? 5 : 1)))"],
    /* nach einer Minute beim gewählten Fahrzeug bleiben, solange es unterwegs ist */
    ["const wie = [...Z.leute].find(q => q.an === null);", "const wie = wahl >= 900 || stehtVon(wahl)?.an === null ? { nr: wahl } : [...Z.leute].find(q => q.an === null);"],
    /* auch bei «Los!» */
    ["    wahl = (S.leute[0] || S.fz[0]).nr;", "    if (![...S.leute, ...S.fz].some(q => q.nr === wahl)) wahl = (S.leute[0] || S.fz[0]).nr;"],
    /* Abbiegeknöpfe mit dem nächsten Ort, siehe tafeln.js */
    ["k.append(i, richtung(A, x));", "k.append(i, richtung(A, x));\n              const ort = globalThis.__wohin?.(A.k, x);\n              if (ort) k.append(ort);"],
    /* die Karte wächst mit, siehe reise.js */
    ["        Z = E.Z;\n", "        Z = E.Z;\n        globalThis.__nachMinute?.();\n"],
    ["    laeuft = true;\n    offen = false;", "    laeuft = true;\n    globalThis.__nachMinute?.();\n    offen = false;"],
    ["    get ziele() {", "    get S() {\n      return S;\n    },\n    neuNetz(ohneZurueck) {\n      rest = F.restMerker(S);\n      if (ohneZurueck) alt = [];\n    },\n    rest: (...a) => rest(...a),\n    get ziele() {"],
    ["`Ziel ${x.name}${x.frist", "`${x.fern ? \"Richtung \" + x.fern : \"Ziel \" + x.name}${x.frist"]
  ],
  /* echte Höhen in der 3D-Welt, siehe hoch3d.js. Ohne Höhen (W.hoch leer) bleibt alles wie im Spiel */
  "landschaft/gezeichnet.js": [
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
    ["k.far = W.d * M * 5 + 200;", "k.far = this.W.fliegt ? 32000 : W.d * M * 5 + 200;"],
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
  plugins: [ergaenze, ...basis.plugins],
  build: { ...basis.build, outDir: "build/atlas-spiel", rollupOptions: { input: fileURLToPath(new URL("index.html", import.meta.url)) } }
});
