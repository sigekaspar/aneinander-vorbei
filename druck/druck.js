/* Druckvorlagen: #strasse, #level, #welt, #fahrzeuge, #bastel, #sortiment, #varianten, #ausmalen, #spielkarten, #schiene, #wasser, #luft, #levelschiene, #levelwasser, #levelluft. Wenn fertig: window.__fertig = true */
import "./druck.css";
import K from "./karten.json";
import PROFI from "./profi.json";
import { heftStrasse, levelKarten } from "./heft-strasse.js";
import { heftWelt } from "./heft-welt.js";
import { heftWaben, wabenUnterlage, wabenSortiment } from "./heft-waben.js";
import { bogenFlach, bogenBastel } from "./bogen.js";
import { bausteine, icon } from "./bausteine.js";
import { sortiment } from "./sortiment.js";
import { varianten } from "./varianten.js";
import { bastelZweirad } from "./zweirad.js";
import { ausmalen } from "./ausmalen.js";
import { spielkarten } from "./spielkarten.js";
import { heftSchiene, heftWasser, heftLuft, levelKartenSchiene, levelKartenWasser, levelKartenLuft } from "./heft-welten.js";
const h = (location.hash || "#strasse").slice(1);
(async () => {
  try { await document.fonts.load("16px 'Patrick Hand'"); await document.fonts.load("16px 'Atkinson Hyperlegible'"); await document.fonts.load("bold 16px 'Atkinson Hyperlegible'"); } catch (e) {}
  if (h === "strasse") heftStrasse(K); else if (h === "waben") heftWaben();
  else if (h === "wabenunterlage") wabenUnterlage();
  else if (h === "wabensortiment") wabenSortiment(); else if (h === "level") levelKarten(K); else if (h === "welt") heftWelt(K, PROFI); else if (h === "fahrzeuge") bogenFlach(); else if (h === "bastel") bogenBastel(); else if (h === "bastelzweirad") bastelZweirad(); else if (h === "sortiment") sortiment(K); else if (h === "varianten") varianten(K); else if (h === "bausteine") bausteine(); else if (h === "icon") icon(); else if (h === "ausmalen") ausmalen(); else if (h === "spielkarten") spielkarten();
  else if (h === "schiene") heftSchiene(); else if (h === "wasser") heftWasser(); else if (h === "luft") heftLuft();
  else if (/^level(schiene|wasser|luft)$/.test(h)) { const KW = (await import("./karten-welten.json")).default; ({ levelschiene: levelKartenSchiene, levelwasser: levelKartenWasser, levelluft: levelKartenLuft })[h](KW); }
  const NAME = { waben: "11 Spielheft Wabenwelt", wabenunterlage: "12 Waben-Unterlage zum Anzeichnen", wabensortiment: "13 Waben-Sortiment", strasse: "1 Spielheft Strasse", level: "1b Level-Anleitungen Strasse", welt: "2 Spielheft Kachelwelt", fahrzeuge: "3 Fahrzeuge und Karten zum Ausschneiden", bastel: "4 Bastelbogen zum Falten", sortiment: "5 Kachel-Sortiment", varianten: "6 Strassenvarianten", ausmalen: "23 Ausmalbogen Fahrzeuge", spielkarten: "24 Spielkarten Schiene, Wasser, Luft", schiene: "21 Spielheft Schiene", levelschiene: "21b Level-Karten Schiene", wasser: "22 Spielheft Wasser", levelwasser: "22b Level-Karten Wasser", luft: "16 Spielheft Luft", levelluft: "16b Level-Karten Luft" };
  if (NAME[h]) document.title = "Aneinander vorbei · " + NAME[h];
  await document.fonts.ready;
  document.querySelectorAll("table.proto tbody").forEach(tb => { const pc = tb.closest(".pc"); while (pc.scrollHeight > pc.clientHeight && tb.rows.length > 4) tb.deleteRow(-1); });
  window.__fertig = true;
})().catch(e => { document.body.insertAdjacentHTML("afterbegin", `<pre style="color:red">${e.stack}</pre>`); window.__fehler = String(e.stack); window.__fertig = true; });
