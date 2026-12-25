/* «Zu Fuss» als eigene Datei zum Testen (npx vite build -c vite.weltfuss.config.js): Normal, Kachel und Wabe, ohne Startseite.
   Lädt nichts nach und ändert die Adresse nie (das Handy gibt nur die eine Datei frei). Jede Form läuft in einem eigenen Rahmen mit dem gleichen Inhalt. */
import { startIcons } from "./icons.js";
import "./style.css";
import "./bau.css";
import "./welt-fuss.css";
import * as Welt from "./modes/welt.js";
import * as Waben from "./modes/waben.js";

/* kein Netz: die gemeinsame Kartensammlung gehört nicht zu diesem Test */
window.fetch = () => Promise.reject(new Error("ohne Netz"));
const root = document.getElementById("app"),
  form = document.documentElement.dataset.form;

if (form) {
  document.body.classList.add("nurtest");
  if (form === "waben") Waben.start(root, { fuss: true });
  else {
    Welt.start(root, { fuss: form });
    /* kleiner Bildschirm: Karte gross genug für die Figuren */
    if (matchMedia("(max-width: 640px)").matches)
      setTimeout(() => {
        for (let i = 0; i < 4; i++) document.getElementById("zoomIn").click();
      }, 300);
  }
  try {
    startIcons();
  } catch (e) {
    /* Symbole sind Zierde */
  }
} else {
  const seite = "<!DOCTYPE html>" + document.documentElement.outerHTML,
    zeige = f => {
      root.querySelector("iframe").srcdoc = seite.replace(/<html/, () => `<html data-form="${f}"`);
      root.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.f === f)));
    };
  document.body.classList.add("formwahl");
  root.innerHTML = `<div role="group" aria-label="Form">${[
    ["strecke", "━ Normal"],
    ["kachel", "▦ Kachel"],
    ["waben", "⬡ Wabe"]
  ]
    .map(([f, t]) => `<button type="button" class="small" data-f="${f}">${t}</button>`)
    .join("")}</div><iframe title="Zu Fuss"></iframe>`;
  root.addEventListener("click", ev => {
    const b = ev.target.closest("[data-f]");
    if (b) zeige(b.dataset.f);
  });
  root.querySelector("iframe").addEventListener("load", ev => ev.target.contentWindow.focus());
  zeige("strecke");
}
