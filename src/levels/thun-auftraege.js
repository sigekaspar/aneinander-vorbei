/* «Thun: kurze Aufträge» (26.12.2026, Wunsch der Person): Ausschnitte aus Reale Welt 4 mit je 4 bis 6 Fahrzeugen.
   Die Karte bleibt genau dieselbe, die Auftragszeilen nennen die Kacheln der grossen Karte und werden mit ihr verschoben.
   Fristen: Ankunft des Lösers + rund 5 Min. (LEVEL=thun LV=0 FREI=1 node tools/alle-welten-suche.mjs 40). */
import { REAL4 } from "./reale-welt-altstadt.js";

const HALB = 2; /* zwei Hex-Zeichen Häuser pro Kachel */
/* Stück x0…x1, y0…y1 (Kacheln, beide mit) aus der grossen Karte */
export function stueck(text, [x0, y0, x1, y1], kopf, zeilen) {
  const drin = (x, y) => x >= x0 && x < x1 + 1 && y >= y0 && y < y1 + 1,
    r = v => +v.toFixed(1),
    karte = [];
  text.split("\n").forEach(z => {
    const [, art, rest] = z.match(/^([^:]+): (.*)$/) || [];
    if (["kachel", "oben", "unten", "streifen", "fussweg", "fussgänger", "ampel"].includes(art)) {
      const [, x, y, mehr] = rest.match(/^(\d+) (\d+)(.*)$/);
      if (drin(+x, +y)) karte.push(`${art}: ${x - x0} ${y - y0}${mehr}`);
    } else if (art === "haeuser") {
      const [y, h] = rest.split(" ");
      if (drin(x0, +y)) karte.push(`haeuser: ${y - y0} ${h.slice(x0 * HALB, (x1 + 1) * HALB)}`);
    } else if (art === "wahrzeichen") {
      const [, name, x, y, mehr] = rest.match(/^(.*?) ([\d.]+) ([\d.]+)(.*)$/);
      if (drin(+x, +y)) karte.push(`wahrzeichen: ${name} ${r(x - x0)} ${r(y - y0)}${mehr}`);
    } else if (["gebiet", "strassenname", "ort", "haltestelle"].includes(art)) {
      const [, name, x, y, mehr] = rest.match(/^(.*?) ([\d.]+) ([\d.]+)((?: [NESW]+)?)$/);
      if (drin(+x, +y)) karte.push(`${art}: ${name} ${r(x - x0)} ${r(y - y0)}${mehr}`);
    }
  });
  /* im Auftrag stehen Kacheln als [x y] der grossen Karte */
  const hier = z => z.replace(/\[(\d+) (\d+)\]/g, (_, x, y) => `${x - x0} ${y - y0}`);
  return [
    ...kopf,
    "kapitel: Thun: kurze Aufträge",
    `karte: ${x1 - x0 + 1} ${y1 - y0 + 1}`,
    "massstab: 25",
    ...karte,
    ...zeilen.map(hier)
  ].join("\n");
}

export const THUN_AUFTRAEGE = [
  stueck(
    REAL4,
    [21, 4, 38, 21],
    [
      "name: Thun 1: Pizza für den Rathausplatz",
      "stufe: leicht",
      "start: 11:30",
      "geschichte: Mittag in Thun. Luca bringt eine Pizza von der Insel Bälliz über die Aare zum Rathausplatz. In den Gassen ist es eng, und der Bus kommt vom Berntor entgegen.",
      "ende: Die Pizza ist noch warm. Alle sind in der engen Altstadt aneinander vorbeigekommen!"
    ],
    [
      "linie: A | Berntor, Berntorplatz, Marktgasse",
      "fahrzeug: Pizzakurier | Luca | Bälliz Post → Rathausplatz | 12:00 | Bringt die Pizza über die Brücke zum Rathausplatz.",
      "fahrzeug: Bus A | Chauffeur Beat | | 11:59 | Vom Berntor über den Berntorplatz zur Marktgasse.",
      "fahrzeug: Auto | Frau Zbinden | Rathausplatz → Sternenplatz | 12:04 | Fährt aus der Altstadt hinaus.",
      "fahrzeug: Velo | Jonas | Marktgasse → Berntor | 12:06 | Fährt dem Bus entgegen."
    ]
  ),
  stueck(
    REAL4,
    [22, 24, 41, 46],
    [
      "name: Thun 2: Umsteigen am Bahnhof",
      "stufe: mittel",
      "start: 7:30",
      "geschichte: Am Bahnhof Thun kommen zwei Züge an. Tim steigt von der S-Bahn in den Bus um. Unter den Gleisen fahren Autos und Velos durch.",
      "ende: Tim hat den Bus erwischt. Alle sind am Bahnhof aneinander vorbeigekommen!"
    ],
    [
      "ort: Bahnhofbrücke [35 25] W",
      "fahrzeug: Zug S-Bahn | Lokführerin Sara | [26 27] → [33 36] | 7:46 | Kommt aus Bern, hält auf Gleis 1.",
      "fahrzeug: Zug Regio | Lokführerin Heidi | [39 46] → [31 36] | 7:53 | Kommt aus Spiez, hält auf Gleis 3.",
      "fahrzeug: Bus B | Chauffeurin Mira | Bahnhof → Bahnhofbrücke | 8:09 | Wartet am Bahnhof auf Tim und bringt ihn zur Aare.",
      "fahrzeug: Auto | Herr Käser | Bahnhof Thun → Arena Thun Shuttle | 8:00 | Fährt unter den Gleisen durch.",
      "fahrzeug: Velo | Jonas | Arena Thun Shuttle → Bahnhof | 8:09 | Will auf den Zug.",
      "fracht: Reisender Tim | Lokführerin Sara → Chauffeurin Mira | Kommt mit der S-Bahn und will an die Aare."
    ]
  ),
  stueck(
    REAL4,
    [31, 4, 46, 22],
    [
      "name: Thun 3: Mit Blaulicht ins Spital",
      "stufe: mittel",
      "start: 15:00",
      "geschichte: Bei der Stadtkirche ist jemand gestürzt. Mia fährt mit der Ambulanz hinauf ins Spital. Frau Rieder kommt ihr entgegen, und auf dem engen Schlossberg sind noch mehr Leute unterwegs.",
      "ende: Die Ambulanz ist rechtzeitig im Spital. Alle haben gut aufeinander geachtet!"
    ],
    [
      "fahrzeug: Ambulanz | Mia | Stadtkirche → Spital Thun | 15:28 | Den Schlossberg hinunter und hinauf ins Spital.",
      "fahrzeug: Auto | Frau Rieder | Spital Thun → Stadtkirche | 15:31 | Kommt der Ambulanz entgegen.",
      "fahrzeug: Töff | Leni | Lauitor → Schloss Thun | 15:38 | Hinauf zum Schloss.",
      "fahrzeug: Velo | Jonas | Schloss Thun → Lauitor | 15:40 | Hinunter in die Stadt.",
      "fahrzeug: Polizei | Reto | Berntor → Spital | 15:40 | Schaut beim Spital zum Rechten."
    ]
  ),
  stueck(
    REAL4,
    [25, 32, 48, 50],
    [
      "name: Thun 4: Das Schiff wartet",
      "stufe: mittel",
      "start: 9:20",
      "geschichte: Frau Globus sitzt im Bus und will aufs Dampfschiff. Der Intercity fährt nach Spiez, und unter den Gleisen durch wollen alle zur gleichen Zeit.",
      "ende: Frau Globus ist an Bord und winkt. Alle sind bei der Schifflände aneinander vorbeigekommen!"
    ],
    [
      "linie: D | Arena Thun Shuttle, Schifflände Thun",
      "fahrzeug: Bus D | Chauffeurin Rosa | | 9:53 | Bringt Frau Globus zur Schifflände.",
      "fahrzeug: Schiff Blümlisalp | Kapitänin Lina | [39 39] → [48 50] | 10:13 | Wartet auf Frau Globus und fährt dann Richtung Thunersee.",
      "fahrzeug: Zug IC | Lokführer Noah | [32 37] → [42 50] | 9:46 | Intercity nach Spiez.",
      "fahrzeug: Auto | Herr Käser | Schifflände Thun → Arena Thun Shuttle | 10:00 | Fährt dem Bus entgegen.",
      "fahrzeug: Velo | Jonas | Bahnhof → Schifflände Thun | 9:38 | Will dem Schiff zuschauen.",
      "fracht: Reisende Frau Globus | Chauffeurin Rosa → Kapitänin Lina | Mit dem Bus zur Schifflände und aufs Schiff."
    ]
  ),
  stueck(
    REAL4,
    [23, 3, 41, 21],
    [
      "name: Thun 5: Zu Fuss aufs Schloss",
      "stufe: leicht",
      "start: 14:00",
      "geschichte: Frau Moser steigt vom Rathausplatz auf den kleinen Wegen hinauf zum Schloss. Jonas kommt ihr mit dem Velo entgegen, auf dem Fussweg schiebt er es. Unten in den Gassen fahren Autos, dort muss man vor dem Überqueren gut schauen.",
      "ende: Frau Moser geniesst die Aussicht vom Schloss. Auf den Wegen und in den Gassen sind alle aneinander vorbeigekommen!"
    ],
    [
      "fahrzeug: Fussgängerin koffer | Frau Moser | Rathausplatz → Schloss Thun | 14:50 | Geht auf den Wegen hinauf zum Schloss.",
      "fahrzeug: Velo | Jonas | Schloss Thun → Berntor | 15:02 | Schiebt das Velo auf dem Weg hinunter und fährt dann zum Berntor.",
      "fahrzeug: Fussgänger | Nico | Stadtkirche → Schloss Thun | 14:26 | Geht von der Kirche zum Schloss.",
      "fahrzeug: Auto | Frau Zbinden | Rathausplatz → Sternenplatz | 14:34 | Fährt aus der Altstadt hinaus.",
      "fahrzeug: Pizzakurier | Luca | Berntor → Rathausplatz | 14:46 | Bringt eine Pizza in die Altstadt."
    ]
  ),
  stueck(
    REAL4,
    [35, 9, 53, 26],
    [
      "name: Thun 6: Die Abkürzung zur Kirche",
      "stufe: mittel",
      "start: 9:40",
      "geschichte: Gleich beginnt die Probe in der Stadtkirche. Jonas nimmt mit dem Velo die Abkürzung über die Wege, Frau Moser geht zu Fuss hinunter in die Stadt. Mia muss mit der Ambulanz durch die gleichen Strassen.",
      "ende: Jonas ist rechtzeitig bei der Probe. Zu Fuss, mit dem Velo und mit Blaulicht sind alle aneinander vorbeigekommen!"
    ],
    [
      "fahrzeug: Velo | Jonas | Göttibach → Stadtkirche | 10:47 | Nimmt am Schluss die Abkürzung über den Weg.",
      "fahrzeug: Fussgängerin wandern | Frau Moser | Stadtkirche → Lauitor | 10:26 | Geht auf den Wegen hinunter in die Stadt.",
      "fahrzeug: Ambulanz | Mia | Hofstetten → Spital Thun | 10:43 | Fährt ins Spital.",
      "fahrzeug: Töff | Leni | Stadtkirche → Göttibach | 10:28 | Kommt Jonas entgegen.",
      "fahrzeug: Auto | Herr Käser | Freienhof → Hofstetten | 10:29 | Fährt nach Hause an den Hang."
    ]
  )
];
