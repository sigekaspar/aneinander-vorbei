import LOESUNGEN from "./bahn-loesungen.js";
import { FORM_LEVELS } from "./bahn-formen.js";
import { formLevel } from "../engine/bahnform.js";

/* Bahnwelt · Levels in den drei Formen wie die Strasse (Strecke, Kachel, Waben), je 5.
   Die Netze stehen in src/levels/bahn-formen.js; Musterlösungen in bahn-loesungen.js (node tools/bahn-loesen.mjs). */
export const LEVELS = FORM_LEVELS;

export function levelKey(i) {
  const lv = LEVELS[i];
  /* Störungen, Reisende und Uhr zählen nur mit, wenn das Level welche hat (ältere Schlüssel bleiben gleich) */
  const mehr = lv.stoerungen || lv.reisende || lv.uhr ? [lv.stoerungen || null, lv.reisende || null, lv.uhr || null] : [];
  const txt = JSON.stringify(["v3", lv.form, lv.kacheln || lv.abschnitte, lv.zuege, ...mehr]);
  let h = 5381;
  for (let k = 0; k < txt.length; k++) h = ((h * 33) ^ txt.charCodeAt(k)) >>> 0;
  return h.toString(36);
}
export function levelOf(i) {
  const lv = LEVELS[i];
  const sol = LOESUNGEN[lv.name];
  const ok = sol && sol.key === levelKey(i);
  const L = formLevel(lv);
  return {
    ...L,
    netzName: lv.name.split(":")[0],
    loesung: ok ? sol.replay : null,
    allein: ok && sol.allein ? sol.allein : null,
    trains: L.trains.map((t, k) => ({ ...t, wunsch: (ok && sol.wunsch[k]) || t.wunsch || 60 }))
  };
}
