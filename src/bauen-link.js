/* Aus einem laufenden Einzelspiel in den Baukasten (src/landschaft). Das offene Level geht dort gleich als Kopie auf, und ‹ führt ins Spiel zurück. */
import { wo, hash, geheZu } from "./adresse.js";
export const ZUSATZART = { hinueber: "hinueber", auftrag: "auftrag", "waben-auftrag": "auftrag" };
export const landschaftUrl = (form, welt, server, art) =>
  server ? `/landschaft/allein?form=${form}&welt=${welt}${art ? "&art=" + art : ""}` : `#landschaft/${form}/${welt}${art ? "/" + art : ""}`;
const WELT = {
    strasse: "strasse",
    hinueber: "strasse",
    welt: "strasse",
    auftrag: "strasse",
    waben: "strasse",
    "waben-auftrag": "strasse",
    alle: "alle",
    fuss: "fuss",
    bahn: "schiene",
    kanal: "wasser",
    flug: "luft"
  },
  FORM = { strasse: "strecke", hinueber: "strecke", waben: "waben", "waben-auftrag": "waben" },
  KARTE = "av5-landschaft-alte",
  LEVEL = "av5-zurueck-level";
/* Welches Spiel läuft? allein: nicht im Mehrspieler */
function lage() {
  const p = wo.pathname.match(/\/(strasse|hinueber|welt|auftrag|waben-auftrag|alle|fuss|waben|bahn|kanal|flug)(\/allein)?(\/leitung)?\/?$/),
    [k, f] = p ? [p[1], new URLSearchParams(wo.search).get("form")] : hash().slice(1).split("/");
  return { k, form: FORM[k] || f || "kachel", welt: WELT[k], server: !!p, allein: !p || !!p[2] };
}
export const kannBauen = () => {
  const l = lage();
  return !!l.welt && l.allein;
};
/* Knopf für das Levelmenü. karte(): { art, karte } des Levels, das gerade offen ist */
export const bauKnopf = karte => (kannBauen() ? [["✎ Bauen", () => zumBauen(karte && karte()), "bauBtn"]] : []);
export function zumBauen(karte) {
  const l = lage();
  try {
    const s = document.getElementById("lvsel");
    localStorage.setItem(
      KARTE,
      JSON.stringify({ ...karte, von: { wo: l.server ? wo.pathname + wo.search : hash().slice(1), level: s ? s.value : "" } })
    );
  } catch {
    /* kein Speicher: die Karte steht im Baukasten trotzdem in der Liste */
  }
  const url = landschaftUrl(l.form, l.welt || "strasse", l.server, ZUSATZART[l.k]);
  if (l.server) location.assign(url);
  else geheZu(url.slice(1));
}
/* Aus dem Baukasten zurück ins Spiel, aus dem man kam, zum gleichen Level */
export function zurueckInsSpiel(von) {
  try {
    localStorage.setItem(LEVEL, String(von.level));
  } catch {
    /* ohne Speicher beginnt das Spiel beim ersten Level */
  }
  if (/^\/(?!\/)/.test(von.wo)) location.assign(von.wo);
  else geheZu(von.wo);
}
/* Nach dem Start eines Spiels: das gemerkte Level öffnen, einmal */
export function zumLevel() {
  try {
    const i = localStorage.getItem(LEVEL),
      s = i && document.getElementById("lvsel");
    localStorage.removeItem(LEVEL);
    if (!s || s.value === i || ![...s.options].some(o => o.value === i)) return;
    s.value = i;
    s.dispatchEvent(new Event("change"));
  } catch {
    /* kein Speicher */
  }
}
/* Im Baukasten: die mitgebrachte Karte, einmal */
export function mitgebracht() {
  try {
    const t = localStorage.getItem(KARTE);
    localStorage.removeItem(KARTE);
    return t && JSON.parse(t);
  } catch {
    return null;
  }
}
