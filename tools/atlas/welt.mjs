/* Die Gesamtkarte für Werkzeuge in Node: laden, Ausschnitte holen, Orte finden */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { region } from "./spiel/karte.js";
export const B = "tools/atlas/spiel/", u8 = b => new Uint8Array(b[0] === 31 && b[1] === 139 ? gunzipSync(b) : b), J = f => JSON.parse(readFileSync(B + f)), Jz = f => JSON.parse(gunzipSync(readFileSync(B + f)));
export function welt(form) {
  const KERN = new Function(readFileSync("tools/atlas/kern.js", "utf8") + ";return KERN")(), D = KERN.lies(u8(readFileSync(B + "oberland.bin"))); D.tief = u8(readFileSync(B + "oberland-netz.gz")); globalThis.__D = D;
  const E = Jz("echtes.json.gz"), r = region(KERN, D, Jz("oberland-welten.json.gz"), form === "waben", J("aenderungen.json")[form], J("flug.json")[form], 25, { ...E[form], kreuz: E.kreuz });
  const ORTE = J("orte.json").map(([n, l, b]) => { const p = (b * 3600 - 169028.66) / 1e4, q = (l * 3600 - 26782.5) / 1e4; return { n, x: 2600072.37 + 211455.93 * q - 10938.51 * q * p - 0.36 * q * p * p - 44.54 * q ** 3 - D.x0, y: D.ho - (1200147.07 + 308807.95 * p + 3745.25 * q * q + 76.63 * p * p - 194.56 * q * q * p + 119.79 * p ** 3 - D.y0) }; });
  return { r, E, D, ORTE };
}
