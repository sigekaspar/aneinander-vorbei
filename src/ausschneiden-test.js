/* Testseite nur fürs Einscannen: Ausgeschnittenes landet auf einer Wiese und lässt sich verschieben */
import "./style.css";
import "./bau.css";
import { openScanner } from "./scan.js";
document.body.innerHTML = `<main style="max-width:900px;margin:auto;padding:12px;display:grid;gap:10px">
  <h1 class="hand" style="margin:0">Zeichnung ausschneiden</h1>
  <button type="button" class="go" id="neu">📷 Zeichnung einscannen</button>
  <div id="wiese" style="position:relative;height:65vh;overflow:hidden;border:2px solid #333;border-radius:14px;background:#dfe9cf;touch-action:none">
    <div style="position:absolute;left:0;right:0;top:55%;height:17%;background:#d9d6cf;border:solid #555;border-width:2px 0"></div></div>
  <p class="meta" style="margin:0">Ausgeschnittenes kannst du mit dem Finger verschieben.</p></main>`;
const W = document.getElementById("wiese");
let n = 0;
document.getElementById("neu").onclick = () =>
  openScanner(r => {
    const i = new Image();
    i.src = r.url;
    i.alt = r.name || "Zeichnung";
    i.draggable = false;
    i.style.cssText = `position:absolute;left:${8 + ((n * 27) % 60)}%;top:${10 + ((n * 17) % 35)}%;max-width:38%;max-height:45%;cursor:grab;touch-action:none`;
    n++;
    i.onpointerdown = e => {
      i.setPointerCapture(e.pointerId);
      const x = e.clientX - i.offsetLeft,
        y = e.clientY - i.offsetTop;
      i.onpointermove = m => {
        i.style.left = m.clientX - x + "px";
        i.style.top = m.clientY - y + "px";
      };
      i.onpointerup = i.onpointercancel = () => (i.onpointermove = null);
    };
    W.append(i);
  });
