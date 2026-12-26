/* Zeichenwelt der 3D-Ansicht: Papier, Filzstift, Leute, Fahrzeuge, Häuser. Die Bausteine in lib/ stammen unverändert aus der 3D-Musterszene
   (siehe tools/welt3d-plugin.mjs). neueWelt() liefert bei jedem Aufruf einen frischen Satz AV. */
import * as THREE from "three";
import stift from "./lib/stift.js";
import basis from "./lib/basis.js";
import sparen from "./lib/sparen.js";
import wetter from "./lib/wetter.js";
import personen from "./lib/personen.js";
import fahrzeuge from "./lib/fahrzeuge.js";
import cockpit from "./lib/cockpit.js";
import welt from "./lib/welt.js";
import detail from "./lib/detail.js";
import fahrzeuge2 from "./lib/fahrzeuge2.js";
import leute from "./lib/leute.js";
import cockpit2 from "./lib/cockpit2.js";
import orte from "./lib/orte.js";
import fahren from "./lib/fahren.js";
import formen from "./lib/formen.js";

const TEILE = [stift, basis, sparen, wetter, personen, fahrzeuge, cockpit, welt, detail, fahrzeuge2, leute, cockpit2, orte, fahren, formen];
export { THREE };
/* modus: "handy" oder "schoen" */
export function neueWelt(modus, breite, hoehe) {
  /* die Beispiele der Musterszene werden nicht gebraucht, formen.js liest aber ihre Namen */
  const leer = { name: "" },
    AV = { B: breite, HB: hoehe, FORMEN: { normal: leer, kachel: leer, wabe: leer } };
  TEILE.forEach(f => f(THREE, AV, { suche: "?platz=kachel&modus=" + modus }, { AV }));
  return AV;
}
