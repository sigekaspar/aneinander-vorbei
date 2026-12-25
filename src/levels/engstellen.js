/* Levels für «Engstellen» (Test, 25.12.2026). Eine Karte, drei Aufgaben. Gesucht mit tools/engstellen.mjs */
export const KARTE = `name: Engstellen
start: 7:30
karte: 8 3
kachel: 0 0 Dorfstrasse E
kachel: 1 0 Dorfstrasse EW
kachel: 2 0 Gasse EW
kachel: 3 0 Gasse EW ausweichstelle=S
kachel: 4 0 Gasse EW
kachel: 5 0 Dorfstrasse EW
kachel: 6 0 Brücke EW
kachel: 7 0 Dorfstrasse SW
kachel: 6 1 Wasser NS
kachel: 7 1 Dorfstrasse NS
kachel: 7 2 Dorfstrasse NW
kachel: 6 2 Brücke EW
kachel: 5 2 Dorfstrasse EW
kachel: 4 2 Gasse EW
kachel: 3 2 Gasse EW ausweichstelle=N
kachel: 2 2 Gasse EW
kachel: 1 2 Dorfstrasse EW
kachel: 0 2 Dorfstrasse E
kachel: 1 1 Stadt
kachel: 4 1 Wald
ort: Bäckerei 0 0 N
ort: Schulhaus 1 0 N
ort: Kirche 5 0 N
ort: Werft 7 1 W
ort: Gärtnerei 7 2 S
ort: Post 5 2 S
ort: Spital 1 2 S
ort: Mühle 0 2 S
`;
/* beste = kleinste mögliche Wartezeit zusammen (alle Abmachungen durchgespielt, test/engstelle.test.mjs prüft es).
   Fristen = Ankunft in der besten Lösung + 3 Minuten */
export const ENGSTELLEN = [
  {
    name: "Drei am Morgen",
    story: "Der Schulbus, der Kieslaster und der Marktbus sind unterwegs. In den Gassen und auf den Brücken hat immer nur einer Platz.",
    beste: 6,
    fahrzeuge: `fahrzeug: Kleinbus | Frau Weber | Kirche → Post | 7:41 | Bringt die Kinder.
fahrzeug: Lastwagen | Beat | Mühle → Kirche | 7:49 | Bringt Kies.
fahrzeug: Kleinbus | Lea | Gärtnerei → Spital | 7:46 | Bringt Blumen.`
  },
  {
    name: "Zwei Laster, zwei Autos",
    story:
      "Die Lastwagen sind zu lang für die Ausweichstellen. Ein Auto passt hinein, aber nur eines, und nur, wenn die Ausweichstelle rechts von ihm liegt.",
    beste: 8,
    fahrzeuge: `fahrzeug: Auto | Mia | Kirche → Post | 7:41 | Holt ein Paket.
fahrzeug: Lastwagen | Beat | Spital → Kirche | 7:48 | Bringt neue Bänke.
fahrzeug: Auto | Herr Ott | Schulhaus → Post | 7:48 | Bringt Briefe.
fahrzeug: Lastwagen | Sara | Post → Schulhaus | 7:52 | Bringt Schulbücher.`
  },
  {
    name: "Alle wollen durch",
    story: "Sechs auf einmal! Wer jetzt drauflosfährt, steht bald Nase an Nase.",
    beste: 7,
    fahrzeuge: `fahrzeug: Auto | Mia | Schulhaus → Gärtnerei | 7:44 | Holt Tulpen.
fahrzeug: Kleinbus | Lea | Gärtnerei → Schulhaus | 7:45 | Bringt die Kinder.
fahrzeug: Auto | Herr Ott | Kirche → Mühle | 7:48 | Holt Mehl.
fahrzeug: Auto | Noah | Post → Bäckerei | 7:52 | Holt Gipfeli.
fahrzeug: Kleinbus | Frau Weber | Bäckerei → Werft | 7:43 | Bringt Znüni.
fahrzeug: Auto | Ida | Mühle → Kirche | 7:48 | Geht Orgel spielen.`
  }
];
export const levelText = k => KARTE.replace("name: Engstellen", "name: " + ENGSTELLEN[k].name) + ENGSTELLEN[k].fahrzeuge;
