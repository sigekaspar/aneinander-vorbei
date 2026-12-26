/* global __RW__ */
/* Testdatei «Reale Welt»: öffnet direkt das Level, lädt nichts nach und öffnet sich nie neu */
import "../../../src/style.css";
import "../../../src/bau.css";
import * as Welt from "../../../src/modes/welt.js";
window.fetch = () => Promise.reject(new Error("offline"));
/* Thun Altstadt öffnet mit dem ersten kurzen Auftrag, die grosse Karte steht in der Levelwahl */
const ERSTES = __RW__ === "4" ? "Thun 1:" : "Reale Welt " + __RW__,
  WAHL = { 3: "3 · Thun und", 4: "1 · Pizza" }[__RW__] || __RW__ + " · Bern";
Welt.start(document.getElementById("app"), { verkehr: true, alle: true, erstes: ERSTES });
/* Die Levelwahl entsteht erst, wenn die Schrift geladen ist */
const warte = setInterval(() => {
  const s = document.getElementById("lvsel"),
    o = s && [...s.options].find(q => q.textContent.startsWith(WAHL));
  if (!o) return;
  clearInterval(warte);
  if (s.value !== o.value) {
    s.value = o.value;
    s.dispatchEvent(new Event("change"));
  }
  /* Waben: gleich in 3D öffnen (Draufsicht mit einem Tipp) */
  if (__RW__ === "2")
    setTimeout(() => {
      document.querySelector('#sicht3d [data-s="1"]').click();
      document.querySelector(".welt3d").scrollIntoView({ block: "start" });
    }, 200);
}, 60);
document.querySelector("h1").textContent = "Reale Welt";
document.title =
  "Reale Welt: " + ({ 3: "Thun und Steffisburg", 4: "Thun Altstadt und Bahnhof" }[__RW__] || "Bern – Interlaken – Brig") + " (Test)";
window.scrollTo(0, 0);
