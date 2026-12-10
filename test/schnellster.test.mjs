/* Schluss-Auswertung «schnellster Weg» und Verkehr «weniger». Aufruf: node test/schnellster.test.mjs */
import * as SCH from "../src/schnellster.js";
import LOES from "../src/levels/schnellste.js";
import { verkehrStufe, naechste } from "../src/verkehr-stufe.js";
import * as S from "../src/engine/strasse.js";
import * as WELT from "../src/engine/welt.js";
import * as WABE from "../src/engine/wabe.js";
import { LEVELS as LS } from "../src/levels/strasse.js";
import { LERN_STRASSE, LERN_WELT } from "../src/levels/lernpfad.js";
import { HINUEBER } from "../src/levels/hinueber.js";
import { LEVELS as LW } from "../src/levels/welt.js";
import { LEVELS as LB } from "../src/levels/waben.js";
let bad = 0;
const ok = (name, c, info = "") => {
  if (!c) bad++;
  console.log((c ? "ok   " : "FEHLER ") + name + (c ? "" : " " + info));
};
const fmt = m => Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
const name = t => (t.match(/^name:\s*(.*)$/m) || [])[1];

/* Zug, Schiff, Flug: der Ablauf der Musterlösung kommt gleich an wie nachspielen() */
for (const [welt, liste] of [
  ["bahn", "trains"],
  ["kanal", "schiffe"],
  ["flug", "flugzeuge"]
]) {
  const E = await import(`../src/engine/${welt}.js`),
    LV = await import(`../src/levels/${welt}.js`);
  const ab = { bahn: SCH.ablaufBahn, kanal: SCH.ablaufKanal, flug: SCH.ablaufFlug }[welt];
  let n = 0;
  LV.LEVELS.forEach((_, i) => {
    const L = LV.levelOf(i);
    if (!L.loesung) return;
    const N = E.build(L),
      A = ab(E, N, L.loesung),
      soll = E.nachspielen(N, L.loesung);
    const gleich = A && soll.arr && soll.arr.every((r, k) => (r == null ? A.arr[k] == null : A.arr[k] === L.start + r));
    if (!gleich) ok(`${welt} ${L.name}: Ablauf wie Musterlösung`, false, JSON.stringify([A && A.arr, soll]));
    const html = SCH.erklaereAblauf({ A, fz: L[liste].map(x => ({ name: x.id, du: null, wunsch: null })), fmt, wort: "x" });
    if (!/schnellster Weg/.test(html)) ok(`${welt} ${L.name}: Erklärung`, false);
    n++;
  });
  ok(`${welt}: ${n} Musterlösungen ergeben einen Ablauf und eine Erklärung`, n > 0);
}
/* Treffpunkt Bergli: die beiden Züge treffen sich in Bergli */
{
  const B = await import("../src/engine/bahn.js"),
    LV = await import("../src/levels/bahn.js");
  const i = LV.LEVELS.findIndex(l => /Treffpunkt Bergli/.test(l.name)),
    L = LV.levelOf(i),
    A = SCH.ablaufBahn(B, B.build(L), L.loesung);
  ok("Treffpunkt Bergli: Treffpunkt erkannt", A.treffen.some(t => t.wo === "Bergli"), JSON.stringify(A.treffen));
}
/* Strasse, Kachel, Wabe: alle gespeicherten Lösungen laufen ohne Unfall durch und alle kommen an */
let gesp = 0;
for (const [art, E, texte] of [
  ["strasse", S, LERN_STRASSE.concat(LS, HINUEBER)],
  ["welt", WELT, LERN_WELT.concat(LW)],
  ["waben", WABE, LB]
])
  for (const txt of texte)
    for (const mitV of [false, true]) {
      const p = LOES[art + "|" + SCH.kennung(txt) + (mitV ? "|v" : "")];
      if (!p) continue;
      gesp++;
      const A = art === "strasse" ? SCH.ablaufStrasse(E, txt, p) : SCH.ablaufWelt(E, txt, p, mitV);
      if (!A || A.arr.some(x => x == null)) ok(`${art} ${name(txt)}${mitV ? " mit Verkehr" : ""}: Lösung läuft durch`, false, JSON.stringify(A && A.arr));
    }
ok(`${gesp} gespeicherte schnellste Wege laufen durch`, gesp > 0);
/* Auswertung: Tabelle mit allen, Vergleich */
{
  const txt = LS.find(t => /Gipfeli/.test(t));
  const html = SCH.erklaereText({ art: "strasse", E: S, txt, fz: [{ name: "Mira", du: 460, wunsch: 460 }, { name: "Jonas", du: 470, wunsch: 464 }], fmt });
  ok("Gipfeli-Alarm: Tabelle mit beiden und schnellstem Weg", /Mira/.test(html) && /Jonas/.test(html) && /Schnellster Weg/.test(html), html);
  const eigen = SCH.erklaereText({ art: "strasse", E: S, txt: "name: X\nstart: 7:30", fz: [{ name: "A", du: 455, wunsch: null }], fmt });
  ok("eigene Karte: nur Ankunftszeiten", /Ankunftszeiten/.test(eigen) && !/So geht es/.test(eigen));
}
/* Verkehr weniger: die Hälfte, mindestens eines */
{
  const W = { traffic: Array.from({ length: 7 }, (_, i) => ({ id: i, from: i })) };
  verkehrStufe(W, "weniger");
  ok("Verkehr weniger: 7 → 4", W.traffic.length === 4 && W.traffic.every((v, i) => v.id === i));
  const W1 = { traffic: [{ id: 0 }] };
  verkehrStufe(W1, "weniger");
  ok("Verkehr weniger: eines bleibt", W1.traffic.length === 1);
  ok("Stufen: an → weniger → aus → an", naechste("an") === "weniger" && naechste("weniger") === "aus" && naechste("aus") === "an");
}
console.log(bad ? bad + " Fehler" : "alles gut");
process.exit(bad ? 1 : 0);
