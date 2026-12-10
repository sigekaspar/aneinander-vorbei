/* Grauer Verkehr in drei Stufen: an, weniger, aus (Rückmeldungen 29.11. und 10.12.2026: «Verkehr soll man auf weniger schalten können»).
   Gespeichert unter «verkehr»: "1" = an, "w" = weniger, "0" = aus. */
export const STUFEN = ["an", "weniger", "aus"];
export const ausSpeicher = v => (v === "0" ? "aus" : v === "w" ? "weniger" : "an");
export const inSpeicher = s => (s === "aus" ? "0" : s === "weniger" ? "w" : "1");
export const naechste = s => STUFEN[(STUFEN.indexOf(s) + 1) % STUFEN.length];
export const knopfText = s => "Verkehr: " + s;
/* Verkehr der Welt W auf die Stufe bringen: «weniger» = jedes zweite graue Fahrzeug (nach Startzeit), mindestens eines */
export function verkehrStufe(W, s) {
  if (!W) return W;
  if (s === "aus") W.traffic = [];
  else if (s === "weniger" && (W.traffic || []).length > 1) {
    W.traffic = W.traffic.filter((_, i) => i % 2 === 0);
    W.traffic.forEach((v, i) => (v.id = i));
  }
  return W;
}
/* auf dem Gerät merken (gleicher Schlüssel wie die Startseite: av5-verkehr) */
export function gemerkt() {
  try {
    return ausSpeicher(localStorage.getItem("av5-verkehr") || "1");
  } catch (e) {
    return "an";
  }
}
export function merke(s) {
  try {
    localStorage.setItem("av5-verkehr", inSpeicher(s));
  } catch (e) {
    /* privat */
  }
}
