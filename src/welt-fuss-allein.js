/* Test «Seebach 2 zu Fuss» als eigene Datei (npx vite build -c vite.weltfuss.config.js): die Kachelwelt mit nur diesem Level, ohne Startseite.
   Startet direkt und lädt nichts nach (Handy gibt nur die eine Datei frei). */
import { startIcons } from "./icons.js";
import "./style.css";
import "./bau.css";
import "./welt-fuss.css";
import * as Welt from "./modes/welt.js";

/* kein Netz: die gemeinsame Kartensammlung gehört nicht zu diesem Test */
window.fetch = () => Promise.reject(new Error("ohne Netz"));
document.body.classList.add("nurtest");
Welt.start(document.getElementById("app"), { fuss: true });
/* kleiner Bildschirm: Karte gross genug für die Figuren, der Ausschnitt folgt der gesteuerten Person */
if (matchMedia("(max-width: 600px)").matches) for (let i = 0; i < 4; i++) document.getElementById("zoomIn").click();
try {
  startIcons();
} catch (e) {
  /* Symbole sind Zierde */
}
