/* Eigene Karten der Welt «Zu Fuss» aus dem alten Baukasten auf diesem Gerät: [{ name, txt }] */
export function fussKarten(form) {
  try {
    return JSON.parse(localStorage.getItem("av5-fuss-karten-" + form) || "[]");
  } catch {
    return [];
  }
}
export const loescheFuss = (form, k, karte) => loescheKarte("av5-fuss-karten-" + form, k, karte);
/* Karte k aus dem Speicher key löschen, nur wenn dort noch dieselbe Karte liegt (ein anderes Fenster kann die Liste geändert haben) */
export function loescheKarte(key, k, karte) {
  try {
    const L = JSON.parse(localStorage.getItem(key) || "[]");
    if (JSON.stringify(L[k]) !== JSON.stringify(karte)) return false;
    L.splice(k, 1);
    localStorage.setItem(key, JSON.stringify(L));
    return true;
  } catch {
    return false;
  }
}
