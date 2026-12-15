/* Schiffswelt auf Strassen-Detailstufe: Fahrplan, Ladung und Tiefgang, Klappbrücke, Reisende, Störungen.
   Aufruf: node test/kanal-neu.test.mjs */
import * as K from "../src/engine/kanal.js";
import { formLevel } from "../src/engine/kanalform.js";
let bad = 0;
const ok = (name, c, info = "") => {
  if (!c) bad++;
  console.log((c ? "ok   " : "FEHLER ") + name + (c ? "" : " " + info));
};
const W = (x, o = {}) => ({ x, y: 0, art: "wasser", arme: ["W", "O"], ...o });
const H = (x, a, name) => ({ x, y: 0, art: "hafen", arme: [a], hafen: name });
/* Basel – 4 Kacheln Kanal (in der Mitte eine Klappbrücke und eine Anlegestelle) – Mannheim */
const karte = (o = {}) => [H(0, "O", "Basel"), W(1), W(2, { bruecke: o.bruecke }), W(3, { hafen: "Breisach" }), W(4), H(5, "W", "Mannheim")];
const spiel = (lv, n = 60, plan) => {
  const N = K.build(formLevel({ form: "kachel", name: "T", ...lv }));
  let g = K.newGame(N);
  const evs = [];
  for (let r = 0; r < n && !K.fertig(N, g); r++) {
    const res = K.step(N, g, plan ? plan(N, g) : g.S.map(() => null));
    if (res.crash) return { N, g, evs, crash: res.crash };
    evs.push(...res.ev.map(e => ({ ...e, r })));
    g = res.g;
  }
  return { N, g, evs };
};

/* 1. Fahrplan: Abfahrt erst um 7:35 */
{
  const { g, N, evs } = spiel({ uhr: "7:30", kacheln: karte(), schiffe: [{ id: "A", typ: "Yacht", start: "Basel", ziel: "Mannheim", ab: "7:35" }] });
  ok("Uhrzeit wird Runde (7:35 → 5)", N.level.schiffe[0].ab === 5, JSON.stringify(N.level.schiffe[0]));
  ok("Schiff fährt nicht vor der Abfahrt", !evs.some(e => e.r < 5 && e.type === "ziel") && g.S[0].done && g.S[0].arr > 6, JSON.stringify(g.S[0].arr));
}
/* 2. Halt mit Abfahrtszeit */
{
  const { g } = spiel({ kacheln: karte(), schiffe: [{ id: "A", typ: "Yacht", start: "Basel", ziel: "Mannheim", halte: [{ at: "Breisach", ab: 20 }] }] });
  ok("Halt gilt erst ab der Abfahrtszeit (Ankunft nach Runde 20)", g.S[0].done && g.S[0].arr > 20, JSON.stringify(g.S[0].arr));
}
/* 3. Klappbrücke: hohes Schiff wartet, bis sie offen ist */
{
  const lv = { kacheln: karte({ bruecke: "Rheinbrücke" }), schiffe: [{ id: "Möwe", typ: "Segelboot", start: "Basel", ziel: "Mannheim" }] };
  const zu = spiel(lv, 40);
  ok("Segelboot kommt nicht durch die geschlossene Brücke", !zu.g.S[0].done);
  const N = zu.N;
  ok("Brücke liegt auf einem Feld", N.BR.Rheinbrücke && N.BR.Rheinbrücke.cells.length === 1);
  let g = K.newGame(N);
  ok("Brücke aufklappen", K.klappe(N, g, "Rheinbrücke", "auf").ok && g.BR.Rheinbrücke.offen);
  const h = K.clone(g),
    bc = N.BR.Rheinbrücke.cells[0];
  Object.assign(h.S[0], { c: bc, cells: [bc] });
  const zuVersuch = K.klappe(N, h, "Rheinbrücke", "zu");
  for (let r = 0; r < 40 && !K.fertig(N, g); r++) g = K.step(N, g, [null]).g;
  ok("Mit offener Brücke kommt es an", g.S[0].done);
  ok("Brücke geht nicht zu, solange ein Schiff darunter ist", !!zuVersuch.err, JSON.stringify(zuVersuch));
  ok("Autos warten, solange die Brücke offen ist", g.BR.Rheinbrücke.autos > 0);
  const tief = spiel({ ...lv, schiffe: [{ id: "Rhenus", typ: "Frachtschiff", start: "Basel", ziel: "Mannheim" }] });
  ok("Frachtschiff (nicht hoch) fährt unter der geschlossenen Brücke durch", tief.g.S[0].done);
  const sol = K.loese(tief.N.level.schiffe ? K.build(formLevel({ form: "kachel", name: "T", ...lv })) : null);
  ok("Musterlösung öffnet die Brücke selbst", !!sol && sol.replay.some(r => r.acts.some(a => a[1] === "BR:Rheinbrücke")), JSON.stringify(sol && sol.arr));
  const N2 = K.build(formLevel({ form: "kachel", name: "T", ...lv }));
  ok("Musterlösung lässt sich nachspielen", !K.nachspielen(N2, sol.replay).error, JSON.stringify(K.nachspielen(N2, sol.replay)));
}
/* 4. Ladung und Niedrigwasser */
{
  const lv = {
    uhr: "8:00",
    kacheln: karte(),
    schiffe: [{ id: "Rhenus", typ: "Frachtschiff", start: "Basel", ziel: "Mannheim", halte: [{ at: "Breisach", laden: true }] }],
    stoerungen: [{ art: "niedrigwasser", x: 4, y: 0, von: "8:00", bis: "8:40", grund: "Trockener Sommer" }]
  };
  const { g, evs } = spiel(lv, 60);
  ok("In Breisach beladen", evs.some(e => e.type === "laden" && e.at === "Breisach"));
  ok("Beladen wartet es vor dem Niedrigwasser (Ankunft nach 8:40)", g.S[0].done && g.S[0].arr > 40, JSON.stringify(g.S[0].arr));
  const leer = spiel({ ...lv, schiffe: [{ id: "Rhenus", typ: "Frachtschiff", start: "Basel", ziel: "Mannheim" }] });
  ok("Leer kommt es durchs Niedrigwasser", leer.g.S[0].done && leer.g.S[0].arr < 30, JSON.stringify(leer.g.S[0].arr));
  ok("Störung ab Start ist nicht «angesagt», sondern gleich da", K.angekuendigt(leer.N, 0).length === 0 && K.stoerungenBei(leer.N, 0).length === 1);
}
/* 5. Sperrung (Treibholz) mit Zeitfenster, Nebel, Verspätung */
{
  const lv = {
    uhr: "9:00",
    kacheln: karte(),
    schiffe: [{ id: "Blitz", typ: "Yacht", start: "Basel", ziel: "Mannheim", ab: "9:04" }],
    stoerungen: [{ art: "sperrung", x: 2, y: 0, von: "9:04", bis: "9:14", grund: "Treibholz" }]
  };
  const { g, evs } = spiel(lv, 40);
  ok("Treibholz: wartet bis 9:14", g.S[0].done && g.S[0].arr > 14, JSON.stringify(g.S[0].arr));
  ok("Treibholz wird um 9:01 angesagt", evs.some(e => e.type === "ansage" && e.r === 0) && K.angekuendigt(K.build(formLevel({ form: "kachel", name: "T", ...lv })), 1).length === 1);
  const neb = spiel({ ...lv, stoerungen: [{ art: "nebel", x: 2, y: 0, von: 0, bis: 30 }] });
  const frei = spiel({ ...lv, stoerungen: [] });
  ok("Nebel macht langsamer", neb.g.S[0].arr > frei.g.S[0].arr, `${neb.g.S[0].arr} / ${frei.g.S[0].arr}`);
  const sp = spiel({ ...lv, stoerungen: [{ art: "verspaetung", schiff: "Blitz", min: 4, grund: "Motor springt nicht an" }] });
  ok("Verspätung: Abfahrt 4 Minuten später", sp.g.S[0].arr === frei.g.S[0].arr + 4, `${sp.g.S[0].arr} / ${frei.g.S[0].arr}`);
}
/* 6. Reisende */
{
  const lv = {
    kacheln: karte(),
    schiffe: [
      { id: "Lörrach", typ: "Passagierschiff", start: "Basel", ziel: "Mannheim", halte: ["Breisach"] },
      { id: "Möwe", typ: "Segelboot", start: "Mannheim", ziel: "Basel" }
    ],
    reisende: [
      { name: "Lea", von: "Basel", nach: "Breisach" },
      { name: "Tom", von: "Breisach", nach: "Mannheim" },
      { name: "Ida", von: "Mannheim", nach: "Basel" }
    ]
  };
  const { g, N, evs } = spiel(lv, 80);
  ok("Lea fährt ab Basel mit (schon an Bord)", evs.some(e => e.type === "aus" && e.p === 0 && e.at === "Breisach"));
  ok("Tom steigt in Breisach ein und in Mannheim aus", evs.some(e => e.type === "ein" && e.p === 1) && g.P[1].done);
  ok("Ida fährt mit dem Segelboot", g.P[2].done, JSON.stringify(g.P));
  ok("Stern für alle Reisenden", K.stars(N, g).max === 3);
}
/* 7. Schleuse defekt */
{
  const lv = {
    kacheln: [H(0, "O", "Basel"), W(1), { x: 2, y: 0, art: "schleuse", arme: ["W", "O"], schleuse: "Kembs", unten: "W" }, W(3), H(4, "W", "Mannheim")],
    schiffe: [{ id: "Rhenus", typ: "Frachtschiff", start: "Basel", ziel: "Mannheim" }, { id: "K", typ: "Kontrollschiff", start: [1, 0], schleusen: ["Kembs"] }],
    stoerungen: [{ art: "schleuse", schleuse: "Kembs", von: 0, bis: 10, grund: "Tor klemmt" }]
  };
  const N = K.build(formLevel({ form: "kachel", name: "T", ...lv }));
  const g = K.newGame(N);
  const sl = Object.keys(N.SL)[0];
  g.S[1].c = N.SL[sl].u;
  const r = K.bediene(N, g, 1, sl, "u+");
  ok("Defekte Schleuse lässt sich nicht bedienen", !!r.err && /defekt/.test(r.err), JSON.stringify(r));
  const sol = K.loese(N);
  ok("Musterlösung wartet, bis die Schleuse wieder geht", !!sol && sol.arr[0] > 10, JSON.stringify(sol && sol.arr));
}
/* 8. Baukasten: Kopie der grossen Karte behält Fahrplan, Ladung, Brücken, Reisende und Störungen */
{
  const FB = await import("../src/engine/kanalformbau.js");
  const { FORM_LEVELS } = await import("../src/levels/kanal-formen.js");
  const strom = FORM_LEVELS.find(l => /Ein Tag am Strom/.test(l.name)),
    d = FB.ausLevel(strom);
  const eu = d.schiffe.find(z => z.id === "Europa");
  ok("Kopie: Halt Breisach ab 8:05 wird 35 Min.", eu.halte[0].ab === 35, JSON.stringify(eu.halte));
  ok("Kopie: Störung 7:44 wird 14 Min.", d.stoerungen.some(st => st.von === 14), JSON.stringify(d.stoerungen.map(st => st.von)));
  const L = formLevel(FB.alsLevel(d)),
    N = K.build(L);
  ok("Kopie: ohne Fehler, Brücken und Reisende da", !L.errors.length && !N.errors.length && Object.keys(N.BR).length === 2 && L.reisende.length === 7, JSON.stringify(L.errors));
  const sol = K.loese(N);
  ok("Kopie: lösbar", !!sol, "");
}
console.log(bad ? `${bad} FEHLER` : "alles gut");
process.exit(bad ? 1 : 0);
