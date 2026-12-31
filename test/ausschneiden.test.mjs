/* Ausschneiden: gezeichnetes Haus mit Lücke im Umriss, Schatten, Tisch und Nachbarzeichnung; ausgeschnittene Figur auf bemaltem Papier */
import assert from "node:assert";
import { saeubern, trennen } from "../src/ausschneiden.js";
let z = 7;
const zufall = () => (z = (z * 16807) % 2147483647) / 2147483647;
function foto(w, h, malen) {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const licht = (0.95 - (0.3 * y) / h) * (1 - 0.3 / (1 + Math.exp((w * 0.7 - x) / 8))), // Verlauf und weicher Schatten rechts
        f = malen(x, y) || [238, 236, 230];
      for (let k = 0; k < 3; k++) d[(y * w + x) * 4 + k] = f[k] * licht + (zufall() - 0.5) * 10;
      d[(y * w + x) * 4 + 3] = 255;
    }
  return { w, h, d };
}
const kreis = (x, y, r) => Array.from({ length: 24 }, (_, i) => [x + r * Math.cos((i / 24) * 6.283), y + r * Math.sin((i / 24) * 6.283)]);
const im = (x, y, a, b, c, e) => x >= a && x <= c && y >= b && y <= e;

/* Haus 120..280 × 140..280, Strich 4 breit, Lücke im Umriss unten, Tisch links, Nachbar rechts am Kreis */
const haus = foto(420, 420, (x, y) => {
  if (x < 25) return [120, 80, 50];
  if (im(x, y, 120, 140, 280, 280) && !im(x, y, 124, 144, 276, 276) && !im(x, y, 190, 270, 195, 290)) return [50, 50, 60];
  if (im(x, y, 140, 170, 180, 200)) return [250, 232, 150]; // heller Farbstift
  if (x > 375 && x < 380) return [50, 50, 60];
});
const T = trennen(haus, kreis(200, 210, 175)),
  bei = (T, B, x, y) => T.maske[y * B.w + x];
assert(T, "Haus gefunden");
assert(bei(T, haus, 230, 240) && bei(T, haus, 160, 185) && bei(T, haus, 122, 200), "Innenraum trotz Lücke gefüllt, Umriss dabei");
assert(
  !bei(T, haus, 90, 210) && !bei(T, haus, 320, 260) && !bei(T, haus, 30, 210) && !bei(T, haus, 377, 210),
  "Papier, Schatten, Tisch und Nachbar weg"
);
const n = T.maske.reduce((a, b) => a + b, 0);
assert(Math.abs(n / (161 * 141) - 1) < 0.06, "Grösse stimmt: " + n);
const R = saeubern(haus, T),
  farbe = (x, y) => [...R.o.slice((y * 420 + x) * 4, (y * 420 + x) * 4 + 4)];
assert(Math.min(...farbe(240, 240)) > 245, "Papier innen reinweiss " + farbe(240, 240));
assert(farbe(160, 185)[2] < 210 && farbe(160, 185)[0] > 225, "heller Farbstift bleibt " + farbe(160, 185));
assert.equal(farbe(60, 60)[3], 0, "aussen durchsichtig");

/* gelbes Kreuz auf Papier mit roten und blauen Linien darunter, daneben eine grüne Figur */
const kreuz = (x, y) => im(x, y, 180, 100, 220, 300) || im(x, y, 110, 170, 290, 205);
const papier = foto(420, 420, (x, y) => {
  if (kreuz(x, y)) return [222, 205, 140];
  if (im(x, y, 222, 260, 330, 330)) return [40, 130, 60];
  if (Math.abs(y - 240 + x * 0.2) < 3) return [220, 90, 40];
  if (Math.abs(x - 150) < 3) return [40, 120, 170];
});
const S = trennen(papier, kreis(200, 200, 150), 50, true);
let falsch = 0,
  fehlt = 0,
  soll = 0;
for (let y = 0; y < 420; y++)
  for (let x = 0; x < 420; x++) {
    const k = kreuz(x, y),
      m = bei(S, papier, x, y);
    if (k) soll++;
    if (k && !m) fehlt++;
    if (!k && m) falsch++;
  }
assert(fehlt < soll * 0.05 && falsch < soll * 0.12, `Kreuz sauber: fehlt ${fehlt}, zu viel ${falsch} von ${soll}`);

assert.equal(
  trennen(
    foto(200, 200, () => null),
    kreis(100, 100, 80)
  ),
  null,
  "leeres Blatt: nichts"
);
console.log("Ausschneiden: alles gut");
