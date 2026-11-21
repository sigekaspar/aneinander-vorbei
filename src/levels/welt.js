/* Kachelwelt: 20 Levels in der Stadt Seebach (tools/stadt.py + tools/stadt.mjs schreiben src/levels/stadt.js). */
import { STADT } from "./stadt.js";
const LEVELS = [...STADT];
const CUSTOM_TEMPLATE = `name: Meine Welt
start: 7:30
karte: 6 4`;
export { LEVELS, CUSTOM_TEMPLATE };
