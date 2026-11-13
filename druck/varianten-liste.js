/* Strassenvarianten für die Übersicht (Druckvorlage 6): je 270 mm lang, ohne Fahrzeuge. */
const V = (n, z = "") => `name: ${n}\nstart: 7:30\n${z}`;
export const VARIANTEN = [
  ["Hauptstrasse", V("v1", "strasse: Hauptstrasse 270")],
  ["Dorfstrasse", V("v2", "strasse: Dorfstrasse 270")],
  ["Quartierstrasse", V("v3", "strasse: Quartierstrasse 270")],
  ["Gasse", V("v4", "strasse: Gasse 270")],
  ["Kiesweg", V("v5", "strasse: Kiesweg 270")],
  ["Brücke", V("v6", "strasse: Brücke 270")],
  ["Hauptstrasse mit Insel und Zebrastreifen", V("v7", "strasse: Hauptstrasse 270\ninsel: 135\nfussgänger: 135 8:30")],
  ["Dorfstrasse mit Insel und Zebrastreifen", V("v8", "strasse: Dorfstrasse 270\ninsel: 135\nfussgänger: 135 8:30")],
  ["Dorfstrasse mit Einengung", V("v9", "strasse: Dorfstrasse 270\neinengung: 135 oben")],
  ["Quartierstrasse mit Einengung", V("v10", "strasse: Quartierstrasse 270\neinengung: 135 unten")],
  ["Gasse mit Ausweichstelle", V("v11", "strasse: Gasse 270\nausweichstelle: 80 190 oben")],
  ["Kiesweg mit Ausweichstelle", V("v12", "strasse: Kiesweg 270\nausweichstelle: 80 190 unten")],
  ["Hauptstrasse mit Busspur und Haltestelle", V("v13", "strasse: Hauptstrasse 270\nbusspur: 0 270 unten\nhaltestelle: 1 110 170")],
  ["Dorfstrasse mit Haltestelle", V("v14", "strasse: Dorfstrasse 270\nhaltestelle: 1 110 170")],
  ["Kiesweg mit Tunnel", V("v15", "strasse: Kiesweg 270\ntunnel: 60 210")],
  ["Dorfstrasse mit Sichtwand", V("v16", "strasse: Dorfstrasse 270\nsichtwand: 135")],
];
