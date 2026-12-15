import LOESUNGEN from "./flug-loesungen.js";
import { FORM_LEVELS } from "./flug-formen.js";
import { formLevel } from "../engine/flugform.js";

/* Flugwelt · Levels in den drei Formen wie die Strasse: Strecke, Kachel, Waben (src/levels/flug-formen.js).
   Die früheren freien Karten Seebach und Genf–Bern wurden am 5.12.2026 entfernt (für die Regel-Tests: test/flug-alt.js). */
export const LEVELS = FORM_LEVELS;
export const FORM_ANZAHL = FORM_LEVELS.length;

export function levelKey(i) {
  const lv = LEVELS[i];
  const extra = [lv.uhr, lv.reisende, lv.stoerungen].some(x => x != null)
    ? [lv.uhr || null, lv.reisende || null, lv.stoerungen || null]
    : [];
  const txt = JSON.stringify(["f1", lv.form, lv.kacheln || lv.abschnitte, lv.flughaefen || null, lv.flugzeuge, ...extra]);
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
    start: L.start || 480,
    netzName: lv.name,
    loesung: ok ? sol.replay : null,
    flugzeuge: L.flugzeuge.map((f, k) => ({ ...f, wunsch: (ok && sol.wunsch[k]) || f.wunsch || 90 }))
  };
}
