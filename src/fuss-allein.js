/* Test «Fussgängerwelt» als eigene kleine Datei (npx vite build -c vite.fuss.config.js).
   Android gibt nur die eine angetippte Datei frei (content://…): kein Neuladen, kein Adresswechsel, nichts nachladen. */
import "./style.css";
import "./fuss.css";
import * as Fuss from "./modes/fuss.js";

Fuss.start(document.getElementById("app"));
