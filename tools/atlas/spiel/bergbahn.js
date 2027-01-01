/* Eigene Modelle für die Bergbahnen, in der Bauweise der 3D-Welt des Spiels (Bau). Formen und Farben sind vereinfacht, nicht nach Plan.
   Standseilbahnen (Niesen, Harder, Beatenberg): Wagen mit Stufen, Abteil für Abteil höher. Schynige Platte: kleine alte Lok mit Holzwagen */
export const BERGBAHN = { Niesenbahn: ["#c8503c", "treppe"], Harderbahn: ["#a8483c", "treppe"], Beatenbergbahn: ["#4f7f9c", "treppe"], Zahnradbahn: ["#b5503f", "zahnrad"] };
const HELL = "#f4ecd8", GRAU = "#7f878e", DUNKEL = "#454b52", GLAS = "#4d6b80";
/* x: Fahrzeug im Spiel, i: wievielter Wagen von vorne. Name und Text bleiben beim Ablegen der Karte erhalten, darum zählen sie. Die Stufen zeigen zum Berg */
export function bergbahn(AV, x, i) {
  const steigt = /Kulm|nach Beatenberg,|Schynige/.test(x.text), [farbe, art] = BERGBAHN[x.name], b = new AV.Bau(1); let laenge;
  const fenster = (x, y, l, h, z) => b.beide(s => b.kiste("raum", GLAS, x, y, s * z, l, h, 0.05, 0.02)), rad = x => b.beide(s => b.zyl("metall", DUNKEL, [x, 0.42, s * 0.72], [x, 0.42, s * 0.86], 0.4, 0.4, 14));
  if (art === "treppe") {
    laenge = 9.4; const n = 4, l = 2.2, r = steigt ? 1 : -1;
    b.platte("matt", DUNKEL, [[-4.5, r > 0 ? 0.6 : 1.7], [4.5, r > 0 ? 1.7 : 0.6], [4.5, r > 0 ? 1.35 : 0.3], [-4.5, r > 0 ? 0.3 : 1.35]], 0, 1.7);
    for (let k = 0; k < n; k++) {
      const x = (k - 1.5) * l, y = 0.75 + (r > 0 ? k : n - 1 - k) * 0.38;
      b.kiste("lack", farbe, x, y + 0.55, 0, l - 0.04, 1.1, 2.56, 0.05); b.kiste("lack", HELL, x, y + 1.62, 0, l - 0.04, 1.06, 2.5, 0.05); b.kiste("matt", GRAU, x, y + 2.25, 0, l + 0.12, 0.18, 2.66, 0.05);
      fenster(x - 0.48, y + 1.62, 0.78, 0.8, 1.25); fenster(x + 0.48, y + 1.2, 0.72, 1.7, 1.27);
    }
    for (const d of [-1, 1]) { const y = 0.75 + (d * r > 0 ? n - 1 : 0) * 0.38; b.kiste("raum", GLAS, d * 4.4, y + 1.62, 0, 0.05, 0.84, 2, 0.02); b.beide(s => b.zyl("licht", "#fff6d8", [d * 4.38, y + 0.5, s * 0.85], [d * 4.45, y + 0.5, s * 0.85], 0.14, 0.14, 12)); }
    rad(-3.6); rad(3.6);
  } else if (!i) {
    laenge = 7; b.kiste("matt", DUNKEL, 0, 0.75, 0, 6.6, 0.4, 2.3, 0.05); b.kiste("lack", farbe, 0.1, 1.55, 0, 5.6, 1.3, 2.36, 0.08); b.kiste("lack", HELL, 0.1, 2.6, 0, 5.6, 0.9, 2.3, 0.05); b.kiste("matt", GRAU, 0.1, 3.15, 0, 6.2, 0.2, 2.6, 0.08);
    for (const x of [-1.9, 0, 1.9]) fenster(x + 0.1, 2.6, 1.2, 0.66, 1.16); for (const d of [-1, 1]) { b.beide(s => { b.kiste("raum", GLAS, 0.1 + d * 2.8, 2.6, s * 0.56, 0.05, 0.66, 0.84, 0.02); b.zyl("licht", "#fff6d8", [0.1 + d * 2.78, 1.3, s * 0.75], [0.1 + d * 2.9, 1.3, s * 0.75], 0.15, 0.15, 12); }); }
    b.beide(s => b.zyl("metall", GRAU, [-0.7, 3.3, s * 0.5], [0.4, 4.1, s * 0.5], 0.04, 0.04, 6)); b.kiste("metall", GRAU, 0.4, 4.12, 0, 0.12, 0.06, 1.7, 0.02); rad(-2); rad(0); rad(2);
  } else {
    laenge = 9; b.kiste("matt", DUNKEL, 0, 0.75, 0, 8.6, 0.3, 2.3, 0.05); b.kiste("lack", farbe, 0, 1.4, 0, 8.4, 1, 2.44, 0.05); b.kiste("matt", HELL, 0, 3.05, 0, 9, 0.18, 2.66, 0.08);
    for (let k = 0; k <= 6; k++) b.beide(s => b.kiste("matt", HELL, -4.05 + k * 1.35, 2.42, s * 1.16, 0.16, 1.1, 0.1, 0.02)); for (let k = 0; k < 6; k++) { b.kiste("matt", "#a8764a", -3.37 + k * 1.35, 1.95, 0, 0.14, 0.5, 2.1, 0.03); }
    for (const d of [-1, 1]) b.kiste("lack", HELL, d * 4.1, 2.42, 0, 0.08, 1.1, 2.3, 0.02); rad(-2.9); rad(2.9);
  }
  return { g: b.fertig(), laenge };
}
