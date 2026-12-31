/* Landschaftsbauer als eigene Datei zum Testen (npx vite build -c vite.landschaft.config.js). Lädt nichts nach und ändert die Adresse nie. */
import "./style.css";
import "./bau.css"; /* Fenster zum Einscannen */
import { start } from "./landschaft/spiel.js";

start(document.getElementById("app"), { form: undefined });
