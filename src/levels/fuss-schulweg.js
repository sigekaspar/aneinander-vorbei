/* Fussgängerwelt (Test, 25.12.2026), Level «Schulweg». 4 × 5 Kacheln zu 5 × 5 Feldern; 1 Feld = 1 Schritt (3 cm) wie in der Kachelwelt.
   . Trottoir   S Treppe   R Rampe   B Bänkli-Platz an der Rampe   N Hauseingang   Z Zebrastreifen   = Strasse   x Baustelle   # Haus, Garten, Mauer */
export const SCHULWEG = {
  name: "Schulweg",
  start: 7 * 60 + 30,
  karte: [
    "####################",
    "####################",
    "....................",
    "....................",
    "....................",
    "#SS#####RR##########",
    "#SS#####RRRRRRRRRRR#",
    "#SS#####RRRRRRRRRRR#",
    "#SS#########BB###RR#",
    "#SS#########BB###RR#",
    "#SS##NN##########RR#",
    "#SS##NN##########RR#",
    "....................",
    "....................",
    "....................",
    "========ZZZ=========",
    "========ZZZ=========",
    "========ZZZ=========",
    "========ZZZ=========",
    "========ZZZ=========",
    "............xxx.....",
    "....................",
    "....................",
    "####NN##############",
    "####NN##############"
  ],
  /* breit = Felder, takte = Rechenschritte pro Feld (12 = 1 Minute), start/ziel = Feld oben links */
  figuren: [
    { name: "Mia", art: "kind", was: "Schulkind", breit: 1, takte: 3, start: [18, 20], ziel: [4, 2], ort: "Schulhaus", bis: 7 * 60 + 43 },
    {
      name: "Herr Ott",
      art: "rollstuhl",
      was: "Rollstuhl",
      breit: 2,
      takte: 4,
      start: [12, 2],
      ziel: [17, 21],
      ort: "Bäckerei",
      bis: 7 * 60 + 53,
      keineTreppe: true
    },
    {
      name: "Lea",
      art: "kinderwagen",
      was: "Kinderwagen",
      breit: 2,
      takte: 4,
      start: [16, 21],
      ziel: [17, 2],
      ort: "Kita",
      bis: 7 * 60 + 60,
      keineTreppe: true
    },
    {
      name: "Rosa",
      art: "rollator",
      was: "Rollator",
      breit: 1,
      takte: 6,
      start: [9, 3],
      ziel: [1, 22],
      ort: "Post",
      bis: 7 * 60 + 57,
      keineTreppe: true
    }
  ],
  /* beste gefundene Wartezeit in 17000 Zufallsspielen (tools/fuss-suche.mjs). Fristen = Ankunft in dieser Lösung + 2 bis 4 Minuten */
  beste: 8
};
