/* Eingescannte Zeichnungen auf den Karten der Strassen- und Kachelwelt */
import { drawPics, picLines } from "./baunet.js";
export { picLines };
export const PIC = 90;
export const strassenBilder = (svg, L, before) => drawPics(svg, L.pics, L.bilder, 1, PIC, before);
export const weltBilder = (svg, W, T, before) => drawPics(svg, W.pics, W.bilder, T, T * 0.9, before);
