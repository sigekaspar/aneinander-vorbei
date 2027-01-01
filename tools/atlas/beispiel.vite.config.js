import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
import basis from "../../vite.config.js";

/* Beispiel: die Startseite des Spiels mit dem neuen Schritt «Karten». Das Spiel selbst bleibt unverändert, ergänzt wird nur beim Bauen. Passt eine Stelle nicht mehr, bricht der Bau ab. */
const STELLEN = [
  ["    wo = store.get(\"start-wo\", \"digital\"),\n", "    wo = store.get(\"start-wo\", \"digital\"),\n    karten = store.get(\"start-karten\", \"berner\"),\n"],
  ["  const alleDa = () => was", "  const atlas = () => karten === \"berner\" && wo === \"digital\";\n  const alleDa = () => atlas() ? form !== \"normal\" : was"],
  ["      if (zuletzt === \"form\") store.set", "      if (zuletzt === \"form\" || atlas()) store.set"],
  ["    const w = wahlNow(),\n      [zk, zn]", "    if (atlas()) {\n      wie = \"einzel\";\n      if (form === \"normal\") {\n        vm = \"strasse\";\n        was = \"spielen\";\n      }\n    }\n    const w = wahlNow(),\n      [zk, zn]"],
  ["      schritt(1, \"Form\",", "      schritt(1, \"Karten\", seg(\"karten\", karten, [[\"berner\", \"Berner Oberland (neu)\", \"🗺\"], [\"alt\", \"Bisherige Karten\"]])) +\n      schritt(2, \"Form\","],
  ["        2,\n        \"Verkehrsmittel\"", "        3,\n        \"Verkehrsmittel\""],
  ["        3,\n        \"Wer spielt?\"", "        4,\n        \"Wer spielt?\""],
  ["        4,\n        \"Spielen oder bauen?\"", "        5,\n        \"Spielen oder bauen?\""],
  ["        5,\n        \"Digital oder analog?\"", "        6,\n        \"Digital oder analog?\""],
  ["    else {\n      const z = ziel(w),", "    else if (atlas()) {\n      const b = was === \"bauen\", txt = b ? `Bauen · ${formName()} · Berner Oberland` : `${w.name} · Berner Oberland`;\n      html += `<button type=\"button\" class=\"btnlink los\" data-atlas=\"${was}\">▶ Los! <span>${esc(txt)}</span></button><button type=\"button\" class=\"small ganzekarte\" data-atlas=\"frei\">🗺 Ganze Karte frei erkunden</button>`;\n    } else {\n      const z = ziel(w),"],
  ["    el.innerHTML = html;\n", "    el.innerHTML = html;\n    if (atlas()) {\n      const aus = (q, grund) => el.querySelectorAll(q).forEach(b => { b.disabled = true; b.title = grund; });\n      aus('[data-wie=\"mehr\"]', \"Kommt noch\");\n      if (form === \"normal\") aus('[data-vm]:not([data-vm=\"strasse\"]),[data-was=\"bauen\"]', \"Kommt noch\");\n      el.querySelectorAll(\"[data-atlas]\").forEach(b => (b.onclick = () => parent.postMessage({ atlas: { form: form === \"normal\" && b.dataset.atlas === \"frei\" ? \"kachel\" : form, vm, zusatz: vm === \"strasse\" && b.dataset.atlas === \"spielen\" && zusatz[zk], was: b.dataset.atlas } }, \"*\")));\n      el.querySelector(\".los\").insertAdjacentHTML(\"beforebegin\", '<p class=\"meta\">Ausgegraut: kommt noch.</p>');\n    }\n"],
  ["    knopf(\"form\", v =>", "    knopf(\"karten\", v => {\n      store.set(\"start-karten\", (karten = v));\n      wie = store.get(\"start-wie\", \"einzel\");\n    });\n    knopf(\"form\", v =>"]
];
const STIL = ".wahlseg button:disabled{opacity:.38;cursor:default}button.los{width:100%;font-family:inherit;cursor:pointer}.ganzekarte{display:block;width:100%;margin-top:10px}";
export default defineConfig({
  ...basis,
  plugins: [
    { name: "atlas-menue", enforce: "pre",
      transform(text, id) {
        if (!id.split("?")[0].replace(/\\/g, "/").endsWith("/src/main.js")) return null;
        for (const [alt, neu] of STELLEN) { if (text.split(alt).length !== 2) throw Error("Stelle passt nicht mehr: " + alt.slice(0, 60)); text = text.replace(alt, () => neu); }
        return text + `\ndocument.head.append(Object.assign(document.createElement("style"), { textContent: ${JSON.stringify(STIL)} }));\n`;
      } },
    ...basis.plugins
  ],
  build: { ...basis.build, outDir: fileURLToPath(new URL("../../build/atlas-menue", import.meta.url)), emptyOutDir: true }
});
