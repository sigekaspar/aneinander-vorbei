/* Auswahl von Welt, Tageszeit, Qualität. In der Einzeldatei läuft das Spiel in einem Rahmen; ein Wechsel öffnet die Datei nie neu,
   denn Handys geben oft nur die eine geöffnete Adresse frei («Zugriff auf die Datei nicht möglich»). */
window.AVADR = {
  suche: window.__SUCHE === undefined ? location.search : window.__SUCHE,
  gehe(q) { const f = new URLSearchParams(this.suche).get("farben"); if (f && !q.has("farben")) q.set("farben", f); if (window.__SUCHE === undefined) location.search = q; else parent.postMessage({ musterszene: String(q) }, "*"); }
};
/* Fehler beim Aufbau sichtbar machen */
addEventListener("error", e => { const l = document.getElementById("laden"); if (l) l.textContent = "Das hat nicht geklappt: " + e.message; });
