/* Flugwelt in den drei Formen wie die Strasse: «Eine Strecke», Kachel und Waben (je 5 Levels).
   Massstab: 1 Kachel/Wabe = 15 cm = 5 Felder zu 3 cm. In der Luft 1 Feld pro Runde = 100 km/h, am Boden 1 Strich = 10 km/h.
   Regeln wie in der Flugwelt (src/engine/flug.js), Kacheln siehe src/engine/flugform.js.
   17.12.2026: Alle Levels grösser und komplexer, nach dem Vorbild von «Ein Morgen über dem See» (Rückmeldung der Person):
   Landschaft, mehrere Flughäfen, Flugplan mit Uhrzeiten, Reisende, Störungen. Die Levels stehen in
   src/levels/flug-strecke.js, flug-kachel.js und flug-waben.js (Werkzeug für die Karten: flug-netz.js).
   Ganz am Schluss (damit die Sterne der anderen Levels bleiben): die nachgebaute gezeichnete Flugkarte (Kachel 6) und
   «Ein Morgen über dem See» (Kachel 7). */
import { ZEICHNUNG, MORGEN } from "./flug-zeichnung.js";
import { STRECKE_LEVELS } from "./flug-strecke.js";
import { KACHEL_LEVELS } from "./flug-kachel.js";
import { WABEN_LEVELS } from "./flug-waben.js";

export const FORM_LEVELS = [
  ...STRECKE_LEVELS,
  ...KACHEL_LEVELS,
  ...WABEN_LEVELS,
  /* ---------- Kachel 6: nach der gezeichneten Karte (Foto 15.12.2026) ---------- */
  ZEICHNUNG,
  /* ---------- Kachel 7: Detailstufe der Strasse (Flugplan, Reisende, Störungen) ---------- */
  MORGEN
];
