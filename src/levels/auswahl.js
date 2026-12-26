/* Die 5 besten Levels pro Einstellung (Wunsch Dez. 2026: «Für jede Einstellung reichen 5 richtig gute Levels»).
   Die übrigen Levels bleiben in den Level-Dateien (für Tests, Druckvorlagen und später), werden im Spiel aber nicht angeboten.
   Reihenfolge = Reihenfolge im Spiel. Namen genau wie in den Level-Dateien. */
export const AUSWAHL = {
  /* Strasse · Normal */
  strasse: ["Gipfeli-Alarm", "Opa Fritz pfeift", "Blaulicht!", "Was ist im Tunnel?", "Der grosse Morgen"],
  /* Strasse · Normal · Hinüber */
  hinueber: ["Kleiner Stau", "Beim Brunnen", "Zwei Ausweichstellen", "Enge Brücke", "Der grosse Stau"],
  /* Strasse · Kachel (Seebach) */
  welt: [
    "Seebach 1: Erster Schultag",
    "Seebach 5: Die Gasse zur Mühle",
    "Seebach 9: Schranken zu!",
    "Seebach 14: Blaulicht",
    "Seebach 20: Der verrückteste Morgen",
    /* die am Boden gezeichnete Karte (Dez. 2026) */
    "Bodenkarte: Die Busstadt"
  ],
  /* Alles zusammen · Kachel: alle Welten auf einer Karte – Strasse, Zug, Schiff, Flugzeug (16.12.2026) */
  alle: [
    "Alle Welten 1: Hafenbach",
    "Alle Welten 2: Hafenstadt",
    "Alle Welten 3: Seeflug",
    "Alle Welten 4: Weltreise",
    "Reale Welt 1: Bern – Interlaken – Brig",
    "Reale Welt 2: Bern – Interlaken – Brig in Waben",
    "Reale Welt 3: Thun und Steffisburg",
    "Reale Welt 4: Thun Altstadt und Bahnhof",
    "Thun 1: Pizza für den Rathausplatz",
    "Thun 2: Umsteigen am Bahnhof",
    "Thun 3: Mit Blaulicht ins Spital",
    "Thun 4: Das Schiff wartet",
    "Thun 5: Zu Fuss aufs Schloss",
    "Thun 6: Die Abkürzung zur Kirche"
  ],
  /* Strasse · Wabe */
  waben: ["Der kleine Kreisel", "Die Sackgasse", "Die Autostrasse", "Zwei Kreisel", "Am Fluss"],
  /* Schiene: je Form 5 (Doppelspur gehört zur Form, auf der sie liegt) */
  bahn: {
    strecke: [
      "Strecke 1: Grünes Licht",
      "Strecke 2: Treffpunkt Bergli",
      "Strecke 3: Halt in Wiesen",
      "Strecke 4: Der schnelle IC",
      "Doppelspur 1: Zwei Gleise"
    ],
    kachel: [
      "Kachel 1: Um die Ecke",
      "Kachel 3: Der Kieszug",
      "Kachel 4: Die Kreuzung",
      "Doppelspur 2: Überholen",
      "Kachel 5: Durchs ganze Tal",
      /* grosse Karte mit Fahrplan, Reisenden und Störungen (Dez. 2026) */
      "Kachel 6: Ein Morgen im Tal"
    ],
    waben: [
      "Waben 1: Sanfte Kurven",
      "Waben 3: Abzweig zum Kieswerk",
      "Waben 4: Die Kreuzung",
      "Doppelspur 3: Begegnung in Bergli",
      "Waben 5: Das ganze Tal"
    ]
  }
};
/* Wörter wie auf der Startseite: Form «Normal / Kachel / Wabe» (intern strecke / kachel / waben) */
export const FORM_NAME = { strecke: "Normal", kachel: "Kachel", waben: "Wabe" };
const FORMEN = ["strecke", "kachel", "waben"];

/* Für die Welten mit Formen (Schiene, Wasser, Luft): welche Levels zeigen, in welcher Reihenfolge, mit welchem Namen.
   form = gewählte Form von der Startseite (oder leer: alle drei Formen nacheinander). */
export function formWahl(LEVELS, welt, form) {
  const liste = AUSWAHL[welt];
  const proForm = f => {
    const namen = liste && liste[f];
    const idx = namen
      ? namen.map(n => LEVELS.findIndex(l => l.name === n)).filter(i => i >= 0)
      : LEVELS.map((l, i) => (l.form === f ? i : -1)).filter(i => i >= 0);
    /* 5 pro Form, dazu Levels mit «extra» (nachgebaute gezeichnete Karten, Dez. 2026) */
    return idx.filter((i, k) => k < 5 || LEVELS[i].extra);
  };
  const formen = FORMEN.includes(form) ? [form] : FORMEN;
  const zeig = formen.flatMap(proForm);
  const info = {};
  formen.forEach(f =>
    proForm(f).forEach((i, k) => {
      const titel = LEVELS[i].name.replace(/^[^:]*:\s*/, "");
      info[i] = { kap: FORM_NAME[f], name: `${FORM_NAME[f]} ${k + 1}: ${titel}` };
    })
  );
  return {
    zeig,
    erster: zeig.length ? zeig[0] : 0,
    name: i => (info[i] ? info[i].name : null),
    kap: i => (info[i] ? info[i].kap : null),
    naechster: i => {
      const k = zeig.indexOf(i);
      return k >= 0 && k < zeig.length - 1 ? zeig[k + 1] : null;
    }
  };
}
/* Für die Strassen-Welten (Textlevels): nur die 5 gewählten, in dieser Reihenfolge */
export function textWahl(texte, welt) {
  const name = t => (t.match(/^name:\s*(.*)$/m) || [])[1];
  const out = (AUSWAHL[welt] || []).map(n => texte.find(t => name(t) === n)).filter(Boolean);
  return out.length ? out : texte;
}
