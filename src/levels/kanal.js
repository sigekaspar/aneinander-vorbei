import LOESUNGEN from "./kanal-loesungen.js";
import { FORM_LEVELS } from "./kanal-formen.js";
import { formLevel } from "../engine/kanalform.js";

/* Schiffswelt (Kanalwelt) · Levels in den drei Formen wie die Strasse: Strecke, Kachel, Waben (src/levels/kanal-formen.js).
   Die früheren freien Karten (Basel–Kembs bis Panama) wurden am 5.12.2026 entfernt. */
export const LEVELS = FORM_LEVELS;
export const FORM_ANZAHL = FORM_LEVELS.length;

export function levelKey(i) {
  const lv = LEVELS[i];
  const teile = ["f1", lv.form, lv.kacheln || lv.abschnitte, lv.wasser || null, lv.schiffe];
  /* Detailstufe: nur wenn vorhanden (die Schlüssel der älteren Levels bleiben gleich) */
  if (lv.stoerungen || lv.reisende || lv.uhr) teile.push(lv.stoerungen || null, lv.reisende || null, lv.uhr || null);
  const txt = JSON.stringify(teile);
  let h = 5381;
  for (let k = 0; k < txt.length; k++) h = ((h * 33) ^ txt.charCodeAt(k)) >>> 0;
  return h.toString(36);
}
export function levelOf(i) {
  const lv = LEVELS[i];
  const L = formLevel(lv);
  const sol = LOESUNGEN[lv.name];
  const ok = sol && sol.key === levelKey(i);
  return {
    ...L,
    start: L.start || 480,
    netzName: lv.name,
    loesung: ok ? sol.replay : null,
    schiffe: L.schiffe.map((s, k) => ({ ...s, wunsch: (ok && sol.wunsch[k]) || s.wunsch || 90 }))
  };
}
