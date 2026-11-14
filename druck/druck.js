/* Druckvorlagen: #strasse, #welt, #fahrzeuge, #bastel, #sortiment, #varianten. Wenn fertig: window.__fertig = true */
import "./druck.css";
import K from "./karten.json";
import PROFI from "./profi.json";
import { heftStrasse } from "./heft-strasse.js";
import { heftWelt } from "./heft-welt.js";
import { bogenFlach, bogenBastel } from "./bogen.js";
import { bausteine, icon } from "./bausteine.js";
import { sortiment } from "./sortiment.js";
import { varianten } from "./varianten.js";
const h = (location.hash || "#strasse").slice(1);
(async () => {
  try { await document.fonts.load("16px 'Patrick Hand'"); await document.fonts.load("16px 'Atkinson Hyperlegible'"); await document.fonts.load("bold 16px 'Atkinson Hyperlegible'"); } catch (e) {}
  if (h === "strasse") heftStrasse(K, PROFI); else if (h === "welt") heftWelt(K, PROFI); else if (h === "fahrzeuge") bogenFlach(); else if (h === "bastel") bogenBastel(); else if (h === "sortiment") sortiment(K); else if (h === "varianten") varianten(K); else if (h === "bausteine") bausteine(); else if (h === "icon") icon();
  document.title = ({ strasse: "1 Spielheft Eine Strasse", welt: "2 Spielheft Kachelwelt", fahrzeuge: "3 Fahrzeuge und Karten zum Ausschneiden", bastel: "4 Bastelbogen zum Falten", sortiment: "5 Kachel-Sortiment", varianten: "6 Strassenvarianten" })[h] ? "Aneinander vorbei · " + ({ strasse: "1 Spielheft Eine Strasse", welt: "2 Spielheft Kachelwelt", fahrzeuge: "3 Fahrzeuge und Karten zum Ausschneiden", bastel: "4 Bastelbogen zum Falten", sortiment: "5 Kachel-Sortiment", varianten: "6 Strassenvarianten" })[h] : document.title;
  await document.fonts.ready;
  document.querySelectorAll("table.proto tbody").forEach(tb => { const pc = tb.closest(".pc"); while (pc.scrollHeight > pc.clientHeight && tb.rows.length > 4) tb.deleteRow(-1); });
  window.__fertig = true;
})().catch(e => { document.body.insertAdjacentHTML("afterbegin", `<pre style="color:red">${e.stack}</pre>`); window.__fehler = String(e.stack); window.__fertig = true; });
