/* Eigene Karten der Welt «Zu Fuss» aus dem alten Baukasten auf diesem Gerät: [{ name, txt }] */
export function fussKarten(form) {
  try {
    return JSON.parse(localStorage.getItem("av5-fuss-karten-" + form) || "[]");
  } catch {
    return [];
  }
}
