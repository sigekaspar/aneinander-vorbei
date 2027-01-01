/* Eigener Prozess: malt die Bodenbilder der 3D-Stücke. Auf dem Handy hielt das Malen und Hochladen sonst die Fahrt kurz an.
   Auf dem Kopf gemalt, weil die Grafik fertige Bilder nicht mehr drehen kann */
import { zeichneTeil } from "../../../src/landschaft/zeichnen.js";
onmessage = e => {
  const { nr, t, px } = e.data, cv = new OffscreenCanvas(px, px), c = cv.getContext("2d", { willReadFrequently: true });
  c.translate(0, px); c.scale(px / 180, -px / 180); c.translate(90, 90); zeichneTeil(c, t, true);
  const bild = cv.transferToImageBitmap(); postMessage({ nr, bild }, [bild]);
};
