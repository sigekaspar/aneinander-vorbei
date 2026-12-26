/* Hülle für das Spiel als Datei: Android erlaubt einer geöffneten Datei nicht, sich neu zu laden.
   Die Hülle bleibt offen, das Spiel läuft als Text in einem Rahmen. Beim Wechsel der Welt wird nur der Rahmen neu aufgebaut.
   spiel: das gebaute Spiel (HTML-Text). probe: Testdatei, die nichts an die Sammlung und den Spielverlauf schickt. */
export function huelle(spiel, probe = false) {
  if (!spiel.includes("<head>")) throw Error("Das ist nicht das gebaute Spiel (kein <head>)");
  const text = JSON.stringify(spiel).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
  return `<!DOCTYPE html>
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
/* Woher die Datei kommt: im Rahmen steht sonst nur about:srcdoc */
const WO = { protocol: location.protocol, search: ${probe ? '"?offline"' : "location.search"}, pathname: location.pathname };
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
    f.srcdoc = SPIEL.replace("<head>", () => "<head><script>window.__AVWO=" + JSON.stringify(WO).replace(/</g, "\\\\u003c") + ";window.__AVHASH=" + JSON.stringify(h ? "#" + h : "").replace(/</g, "\\\\u003c") + "<\\/script>");
    rahmen = f;
    document.body.appendChild(f);
  }, 60);
};
addEventListener("message", e => { if (rahmen && e.source === rahmen.contentWindow && e.data && typeof e.data.aneinander === "string") {
  const h = e.data.aneinander;
  /* damit die Zurück-Taste zur vorigen Seite im Spiel führt und nicht aus dem Spiel hinaus */
  try { history.pushState(null, "", location.href.replace(/#.*$/, "") + "#" + h); } catch (x) { /* dann ohne Verlauf */ }
  zeige(h);
} });
addEventListener("popstate", () => zeige(location.hash.slice(1)));
zeige(location.hash.slice(1));
</script>
</body>
</html>
`;
}
