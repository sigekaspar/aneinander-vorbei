/* Kachel-Sortiment: alle Kacheln, die es im Spiel gibt. Je eine Kachel pro A4-Seite, 15 × 15 cm.
   Die Bilder kommen aus dem Spiel (tools/karten.py zeichnet die Welt «sortimentText()», Eintrag «sortiment» in karten.json). */
const ST = ["Hauptstrasse", "Dorfstrasse", "Quartierstrasse", "Gasse"];
export const KACHELN = [];
const k = (g, n, spec, info = "") => KACHELN.push({ g, n, spec, info, durch: /busspur|veloweg/.test(spec) });
ST.forEach(s => {
  k(s, `${s} · Gerade`, `${s} WE`); k(s, `${s} · Kurve`, `${s} SE`, "Die Felder zählen entlang der Mitte.");
  k(s, `${s} · Einmündung`, `${s} WES`, "Die Mitte hat vier Viertel: rechts abbiegen 1, geradeaus 2, links 3.");
  k(s, `${s} · Kreuzung`, `${s} NESW`, "Ohne Tafel gilt Rechtsvortritt. Die Mitte hat vier Viertel.");
  k(s, `${s} · Sackgasse`, `${s} W`, "Im Wendeplatz kehren die Fahrzeuge. Lange Fahrzeuge passen nicht."); });
k("Kiesweg", "Kiesweg · Gerade", "Kiesweg WE", "Nur ein Auto hat Platz."); k("Kiesweg", "Kiesweg · Kurve", "Kiesweg SE"); k("Kiesweg", "Kiesweg · Einmündung", "Kiesweg WES");
k("Kiesweg", "Kiesweg · Sackgasse", "Kiesweg W"); k("Kiesweg", "Kiesweg · Tunnel", "Kiesweg WE tunnel", "Im Tunnel sieht man die andere Seite nicht. Analog: ein Buch als Sichtwand.");
k("Brücke", "Brücke über den Fluss", "Brücke WE", "Nur ein Fahrzeug hat Platz.");
k("Varianten", "Hauptstrasse mit Verkehrsinsel", "Hauptstrasse WE insel"); k("Varianten", "Dorfstrasse mit Verkehrsinsel", "Dorfstrasse WE insel");
k("Varianten", "Hauptstrasse mit Busspur", "Hauptstrasse WE busspur=S", "Die Busspur läuft durch: mehrere Kacheln hintereinander ergeben eine lange Spur. Nur Bus, Tram und Blaulicht.");
k("Varianten", "Dorfstrasse mit Busspur", "Dorfstrasse WE busspur=S", "Nur Bus, Tram und Blaulicht.");
k("Varianten", "Hauptstrasse mit Veloweg", "Hauptstrasse WE veloweg=S", "Auf dem Veloweg fahren nur Velos."); k("Varianten", "Dorfstrasse mit Veloweg", "Dorfstrasse WE veloweg=S", "Auf dem Veloweg fahren nur Velos.");
k("Varianten", "Quartierstrasse mit Veloweg", "Quartierstrasse WE veloweg=S", "Auf dem Veloweg fahren nur Velos.");
k("Varianten", "Dorfstrasse mit Blumentopf", "Dorfstrasse WE engstelle=S", "Die Strasse wird an einer Stelle schmaler."); k("Varianten", "Quartierstrasse mit Blumentopf", "Quartierstrasse WE engstelle=S", "Die Strasse wird an einer Stelle schmaler.");
k("Varianten", "Quartierstrasse mit Ausweichstelle", "Quartierstrasse WE ausweichstelle=S", "Hier hat auch ein Bus Platz zum Warten."); k("Varianten", "Gasse mit Ausweichstelle", "Gasse WE ausweichstelle=S");
k("Varianten", "Kiesweg mit Ausweichstelle", "Kiesweg WE ausweichstelle=S");
[["Hauptstrasse", "Dorfstrasse"], ["Hauptstrasse", "Quartierstrasse"], ["Hauptstrasse", "Gasse"], ["Dorfstrasse", "Quartierstrasse"], ["Dorfstrasse", "Gasse"], ["Quartierstrasse", "Gasse"], ["Gasse", "Kiesweg"]].forEach(([a, b]) => {
  k("Verschiedene Breiten", `${a} mit ${b} · Einmündung`, `${a} WES quer=${b}`, "Die breitere Strasse hat Vortritt.");
  k("Verschiedene Breiten", `${a} mit ${b} · Kreuzung`, `${a} NESW quer=${b}`, "Die breitere Strasse hat Vortritt."); });
k("Eisenbahn", "Hauptstrasse mit Bahnübergang", "Hauptstrasse WE bahn=NS", "Schranken: Stäbchen hinlegen, wenn der Zug kommt.");
k("Eisenbahn", "Dorfstrasse mit Bahnübergang", "Dorfstrasse WE bahn=NS"); k("Eisenbahn", "Quartierstrasse mit Bahnübergang", "Quartierstrasse WE bahn=NS");
k("Eisenbahn", "Gleis · Gerade", "Gleis WE", "Spur 16,5 mm."); k("Eisenbahn", "Gleis · Kurve", "Gleis SE");
k("Eisenbahn", "Bahnhof", "Gleis WE bahnhof=Seebach", "Den Namen könnt ihr überkleben."); k("Eisenbahn", "Eisenbahnbrücke über den Fluss", "Gleis WE brücke");
k("Landschaft", "Fluss · Gerade", "Wasser NS"); k("Landschaft", "Fluss · Kurve", "Wasser SE"); k("Landschaft", "Parkplatz", "Parkplatz", "Sechs Felder. Wer hier startet oder ankommt, steht auf einem Feld und ist nicht im Weg. Legt ihn neben eine Strasse.");
k("Landschaft", "Stadt", "Stadt", "Nur Häuser, keine Strasse. Verdeckt die Sicht.");
k("Landschaft", "Wald", "Wald", "Wald verdeckt die Sicht."); k("Landschaft", "Berg", "Berg", "Der Berg verdeckt die Sicht."); k("Landschaft", "Park", "Park"); k("Landschaft", "Wiese", "Wiese");

/* Lage in der Sortiment-Welt: jede zweite Kachel, dazwischen leer, damit sich nichts berührt.
   Busspur und Veloweg bekommen links und rechts die gleiche Kachel, damit die Spur durchläuft (letzte Zeile). */
export const COLS = 10;
const POS = (() => { let a = 0, b = 0; const n = KACHELN.filter(t => !t.durch).length, yD = 2 * Math.ceil(n / COLS) - 1;
  return KACHELN.map(t => t.durch ? [1 + 3 * b++, yD] : [2 * (a % COLS), 2 * Math.floor(a++ / COLS)]); })();
export const pos = i => POS[i];
export function sortimentText() {
  const rows = Math.max(...POS.map(p => p[1])) + 1, cols = Math.max(...POS.map(p => p[0])) + 2;
  const L = [`name: Kachel-Sortiment`, `start: 7:30`, `karte: ${Math.max(cols, 2 * COLS - 1)} ${rows}`];
  KACHELN.forEach((t, i) => { const [x, y] = POS[i]; L.push(`kachel: ${x} ${y} ${t.spec}`); if (t.durch) [x - 1, x + 1].forEach(xx => L.push(`kachel: ${xx} ${y} ${t.spec}`)); });
  return L.join("\n");
}
