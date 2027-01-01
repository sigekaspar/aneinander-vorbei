/* Das ganze Spiel mit dem Atlas im Menü, als eine Datei:
   npx vite build -c tools/atlas/beispiel.vite.config.js && npx vite build -c tools/atlas/spiel/vite.config.js && node tools/atlas/beispiel.mjs <Ziel.html>
   Beide laufen in eigenen Rahmen, damit sich ihre Fassungen des Spiels nicht in die Quere kommen. Der Atlas wird beim ersten Mal ausgepackt und bleibt danach offen */
import { readFileSync, writeFileSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { huelle } from "../../src/handy-huelle.js";
const lies = f => readFileSync(new URL("../../build/" + f, import.meta.url), "utf8"), ziel = process.argv[2];
const atlas = gzipSync(lies("atlas-spiel/tools/atlas/spiel/index.html"), { level: 9 }).toString("base64");
const dazu = `<style>#atlas{z-index:5;background:#fff}#atlas[hidden]{display:none}#warte2{position:fixed;inset:0;z-index:6;background:#fdfcf7;display:grid;place-items:center}#warte2[hidden]{display:none}</style>
<div id="warte2" hidden>Das Berner Oberland wird geöffnet …</div><script type="text/plain" id="gepackt">${atlas}</script>
<script>
{
  let f = null, wunsch = null, da = false; const W = document.getElementById("warte2");
  const zeig = async () => {
    W.hidden = da; if (f) { f.hidden = false; if (da) f.contentWindow.postMessage({ atlasWahl: wunsch }, "*"); return; }
    f = document.createElement("iframe"); f.id = "atlas"; f.title = "Berner Oberland"; f.allow = "fullscreen"; document.body.append(f);
    try {
      await new Promise(r => setTimeout(r, 50)); const s = atob(document.getElementById("gepackt").textContent), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
      f.srcdoc = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
    } catch (e) { f.remove(); f = null; W.textContent = "Die Karte lässt sich nicht öffnen: " + e.message; W.onclick = () => (W.hidden = true); }
  };
  const heim = () => { if (f) f.hidden = true; W.hidden = true; };
  addEventListener("message", e => {
    const a = e.data && e.data.atlas; if (!a) return;
    if (f && e.source === f.contentWindow) { if (a === "da") { da = true; W.hidden = true; if (!f.hidden) f.contentWindow.postMessage({ atlasWahl: wunsch }, "*"); } if (a === "heim") { if (history.state && history.state.atlas) history.back(); else heim(); } }
    else if (rahmen && e.source === rahmen.contentWindow && typeof a === "object") { wunsch = a; try { history.pushState({ atlas: 1 }, ""); } catch (x) { /* dann ohne Verlauf */ } zeig(); }
  });
  /* Zurück-Taste: vom Atlas zur Startseite, ohne das Spiel neu aufzubauen */
  addEventListener("popstate", e => { if (f && !f.hidden) { e.stopImmediatePropagation(); heim(); } }, true);
}
</script>
`;
/* vor dem Teil der Hülle, damit die Zurück-Taste zuerst hier ankommt */
const H = huelle(lies("atlas-menue/index.html"), true), i = H.indexOf("<script>\nconst SPIEL"); if (i < 0) throw Error("Die Hülle sieht anders aus");
writeFileSync(ziel, H.slice(0, i) + dazu + H.slice(i)); console.log(ziel, (statSync(ziel).size / 1e6).toFixed(1) + " MB");
