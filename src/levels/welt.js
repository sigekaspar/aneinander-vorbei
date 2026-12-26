/* Kachelwelt: 20 Levels in der Stadt Seebach (tools/stadt.py + tools/stadt.mjs schreiben src/levels/stadt.js). */
import { STADT } from "./stadt.js";
/* dazu die Karte, die am Boden gezeichnet wurde (tools/bodenkarte.mjs) */
import { BODENKARTE } from "./bodenkarte.js";
/* und das erste Level mit allen Welten (Strasse, Zug, Schiff, Flugzeug) auf einer Karte */
import { ALLE_WELTEN } from "./alle-welten.js";
/* Bern – Interlaken – Brig nach der echten Karte (tools/realewelt/level.py) */
import { REALE_WELT } from "./reale-welt.js";
import { REAL4 } from "./reale-welt-altstadt.js";
import { THUN_AUFTRAEGE } from "./thun-auftraege.js";
import { REAL3 } from "./reale-welt-thun.js";
import { REAL2 } from "./reale-welt-waben.js";
const LEVELS = [...STADT, ...BODENKARTE, ...ALLE_WELTEN, ...REALE_WELT, REAL2, REAL3, REAL4, ...THUN_AUFTRAEGE];
const CUSTOM_TEMPLATE = `name: Meine Welt
start: 7:30
karte: 6 4`;
export { LEVELS, CUSTOM_TEMPLATE };
