/* Aus einem laufenden Einzelspiel in den Baukasten (src/landschaft). Eine eigene Karte aus dem alten Baukasten geht dort gleich mit auf. */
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
  KARTE = "av5-landschaft-alte";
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
/* Knopf für das Levelmenü. karte(): { art, karte } der eigenen Karte, die gerade offen ist, sonst null */
export const bauKnopf = karte => (kannBauen() ? [["✎ Bauen", () => zumBauen(karte && karte()), "bauBtn"]] : []);
export function zumBauen(karte) {
  const l = lage();
  try {
    if (karte) localStorage.setItem(KARTE, JSON.stringify(karte));
    else localStorage.removeItem(KARTE);
  } catch {
    /* kein Speicher: die Karte steht im Baukasten trotzdem in der Liste */
  }
  const url = landschaftUrl(l.form, l.welt || "strasse", l.server, ZUSATZART[l.k]);
  if (l.server) location.assign(url);
  else geheZu(url.slice(1));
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
