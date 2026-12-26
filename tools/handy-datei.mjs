/* Macht aus dem gebauten Spiel eine Datei, die auf dem Android-Handy direkt läuft: node tools/handy-datei.mjs [Quelle] [Ziel]
   Die Hülle bleibt offen, das Spiel läuft als Text in einem Rahmen. Beim Wechsel der Welt wird nur der Rahmen neu aufgebaut, nie die Datei neu geladen. */
import fs from "node:fs";
const [quelle = "dist/index.html", ziel = "dist/Aneinander-vorbei_Handy.html"] = process.argv.slice(2);
const spiel = fs.readFileSync(quelle, "utf8");
if (!spiel.includes("<head>")) throw Error("Kein <head> in " + quelle);
const text = JSON.stringify(spiel).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
fs.writeFileSync(
  ziel,
  `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Aneinander vorbei</title>
<style>
html,body{margin:0;height:100%;overflow:hidden;background:#fdfcf7;color:#1d1d1d;font:22px "Patrick Hand","Segoe Print","Comic Sans MS",cursive}
#warte{position:fixed;inset:0;display:grid;place-items:center}
iframe{position:fixed;inset:0;width:100%;height:100%;border:0}
</style>
</head>
<body>
<div id="warte">Das Spiel wird geöffnet …</div>
<script>
const SPIEL = ${text};
let rahmen = null;
const zeige = h => {
  if (rahmen) {
    /* Grafikspeicher sofort freigeben, auch in der 3D-Welt im Spiel */
    const frei = d => {
      d.querySelectorAll("canvas").forEach(c => { const g = c.getContext("webgl2"), x = g && g.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); });
      d.querySelectorAll("iframe").forEach(f => { if (f.contentDocument) frei(f.contentDocument); });
    };
    try { frei(rahmen.contentDocument); } catch (e) { /* dann räumt der Browser selbst auf */ }
    rahmen.remove();
    rahmen = null;
  }
  setTimeout(() => {
    const f = document.createElement("iframe");
    f.title = "Aneinander vorbei";
    f.allow = "fullscreen";
    f.srcdoc = SPIEL.replace("<head>", () => "<head><script>window.__AVHASH=" + JSON.stringify(h ? "#" + h : "").replace(/</g, "\\\\u003c") + "<\\/script>");
    rahmen = f;
    document.body.appendChild(f);
  }, 60);
};
addEventListener("message", e => { if (rahmen && e.source === rahmen.contentWindow && e.data && typeof e.data.aneinander === "string") zeige(e.data.aneinander); });
zeige(location.hash.slice(1));
</script>
</body>
</html>
`
);
console.log(ziel, Math.round(fs.statSync(ziel).size / 1024) + " kB");