/* Zeichenwelt der 3D-Ansicht: Papier, Filzstift, Leute, Fahrzeuge, Häuser. Die Bausteine in lib/ stammen unverändert aus der 3D-Musterszene
   (siehe tools/welt3d-rahmen.mjs). neueWelt() liefert bei jedem Aufruf einen frischen Satz AV. */
import * as THREE from "three";
import CODE from "virtual:welt3d-teile";

/* Jeder Baustein wird zu einer Funktion (THREE, AV, AVADR, window), damit nichts global liegt und jede Karte eine frische Zeichenwelt bekommt.
   innerWidth/innerHeight meinen dort das Bild, nicht das Fenster: darum AV.B und AV.HB (setzt die Ansicht). */
const NAMEN =
  "stift basis sparen wetter personen fahrzeuge cockpit welt detail fahrzeuge2 leute cockpit2 orte fahren formen schiene wasserluft weltfahrzeuge tunnel".split(
    " "
  );
let teile = null;
const TEILE = () =>
  teile ||
  (teile = NAMEN.map(
    n => new Function("THREE", "AV", "AVADR", "window", CODE[n].replace(/\binnerWidth\b/g, "AV.B").replace(/\binnerHeight\b/g, "AV.HB"))
  ));
export { THREE };
/* modus: "handy" oder "schoen" */
export function neueWelt(modus, breite, hoehe) {
  /* die Beispiele der Musterszene werden nicht gebraucht, formen.js liest aber ihre Namen und weltfahrzeuge.js trägt sich in die Schau ein */
  const leer = { name: "" },
    AV = { B: breite, HB: hoehe, FORMEN: { normal: leer, kachel: leer, wabe: leer }, SCHAU: { wasser: [0, []], luft: [0, []] } };
  TEILE().forEach(f => f(THREE, AV, { suche: "?platz=kachel&modus=" + modus }, { AV }));
  return AV;
}
