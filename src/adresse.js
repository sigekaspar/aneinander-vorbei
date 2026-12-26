/* Welche Welt ist offen? Normal steht sie in der Adresse (#welt). Als Handy-Datei (tools/handy-datei.mjs) läuft das Spiel in einem Rahmen:
   Android erlaubt einer geöffneten Datei nicht, sich neu zu laden. Dort steht die Welt in window.__AVHASH, und die Hülle baut den Rahmen neu auf. */
const imRahmen = typeof window !== "undefined" && typeof window.__AVHASH === "string";
/* Herkunft der Datei (protocol, search, pathname), auch im Rahmen der Hülle */
export const wo = (imRahmen && window.__AVWO) || (typeof location === "undefined" ? { protocol: "", search: "", pathname: "" } : location);
export const hash = () => (imRahmen ? window.__AVHASH : location.hash);
export const geheZu = h => {
  if (imRahmen) parent.postMessage({ aneinander: h }, "*");
  else location.hash = h;
};
if (imRahmen)
  addEventListener("click", e => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented) return;
    e.preventDefault();
    geheZu(a.getAttribute("href").slice(1));
  });