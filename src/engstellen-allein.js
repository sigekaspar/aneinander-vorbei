/* Test «Engstellen» als eigene kleine Datei (npx vite build -c vite.engstellen.config.js).
   Auf dem Handy gibt Android nur die eine angetippte Datei frei (content://…): Neuladen oder eine neue Adresse (#…) scheitert.
   Darum startet die Aufgabe hier direkt, ohne Startseite, ohne Adresswechsel und ohne Nachladen. */
import { startIcons } from "./icons.js";
import "./style.css";
import * as Engstelle from "./modes/engstelle.js";

Engstelle.start(document.getElementById("app"), { allein: true });
try {
  startIcons();
} catch (e) {
  /* Symbole sind Zierde */
}
