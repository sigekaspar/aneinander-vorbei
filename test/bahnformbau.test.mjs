// Bahnwelt bauen in Strecke, Kachel und Waben: Teile legen, drehen, als Level spielen
import * as FB from "../src/engine/bahnformbau.js";
import { formLevel } from "../src/engine/bahnform.js";
import * as B from "../src/engine/bahn.js";
import { FORM_LEVELS } from "../src/levels/bahn-formen.js";
let bad = 0;
const ok = (n, c, x = "") => (c ? console.log("ok  ", n) : (bad++, console.log("FEHL", n, x)));

/* Jedes eingebaute Form-Level lässt sich als Kopie weiterbauen und bleibt spielbar */
for (const lv of FORM_LEVELS) {
  const L = formLevel(FB.alsLevel(FB.ausLevel(lv))),
    N = B.build(L);
  const fremd = (lv.kacheln || []).filter(t => !FB.erkenne(lv.form, t));
  ok(`${lv.name}: Kopie spielbar, alle Teile erkannt`, !L.errors.length && !N.errors.length && !fremd.length && L.trains.every((t, k) => B.allein(N, k) != null));
}
/* Vorlagen */
for (const f of ["strecke", "kachel", "waben"]) {
  const d = FB.vorlage(f),
    L = formLevel(FB.alsLevel(d));
  ok(`Vorlage ${f} ohne Fehler`, !L.errors.length, L.errors.join("; "));
  ok(`Vorlage ${f} als Text und zurück`, JSON.stringify(FB.fromText(FB.toText(d))) === JSON.stringify(d));
}
/* Teile legen: dreht sich von selbst passend */
for (const f of ["kachel", "waben"]) {
  const T = Object.fromEntries(FB.TEILE[f].map(t => [t.id, t]));
  let k = FB.lege(f, [], 0, 0, T.ende);
  for (let x = 1; x < 4; x++) k = FB.lege(f, k, x, 0, T.gerade);
  k = FB.lege(f, k, 4, 0, T.ende);
  ok(`${f}: Reihe ohne offene Enden`, k.every(t => !FB.offen(f, k, t).length), JSON.stringify(k));
  k.forEach(t => (t.x < 2 ? (t.bahnhof = "A") : t.x > 2 && (t.bahnhof = "B")));
  const L = formLevel(FB.alsLevel({ v: 2, kind: "bahnform", form: f, kacheln: k, zuege: [{ id: "R 1", typ: "Regio", start: "A", ziel: "B", ab: 0, halte: [] }] }));
  ok(`${f}: selbst gebaut spielbar`, !L.errors.length && B.allein(B.build(L), 0) != null, L.errors.join("; "));
  const d1 = FB.drehe(f, [{ x: 0, y: 0, art: "gleis", arme: f === "kachel" ? ["W", "O"] : ["W", "NO"] }], 0, 0)[0];
  ok(`${f}: drehen ändert die Lage`, d1.arme.join() !== (f === "kachel" ? "W,O" : "W,NO") && !!FB.erkenne(f, d1));
}
/* Zwei parallele Bahnhofgleise bekommen verschiedene Nummern */
{
  const lv = FORM_LEVELS.find(l => l.name.startsWith("Kachel 2"));
  const k = FB.gleiseNummerieren("kachel", JSON.parse(JSON.stringify(lv.kacheln)));
  const nr = new Set(k.filter(t => t.bahnhof === "Bergli").map(t => t.gleis));
  ok("Gleisnummern in Bergli: 2 verschiedene", nr.size === 2, [...nr].join());
}
/* Doppelspur: Weiche zur Doppelspur, zwei Gleise pro Kachel, Spurwechsel – baut, kreuzt im Doppelspur-Bahnhof */
for (const f of ["kachel", "waben"]) {
  const T = Object.fromEntries(FB.TEILE[f].map(t => [t.id, t]));
  let k = [];
  ["ende", "gerade", "yweiche", "doppel", "doppel", "spurwechsel", "yweiche", "gerade", "ende"].forEach((id, x) => (k = FB.lege(f, k, x, 1, T[id])));
  ok(`${f}: Doppelspur ohne offene Enden`, k.every(t => !FB.offen(f, k, t).length));
  ok(`${f}: Doppelspur-Teile erkannt`, k.every(t => FB.erkenne(f, t)));
  k.forEach(t => (t.x < 2 ? (t.bahnhof = "A") : t.x > 6 ? (t.bahnhof = "C") : t.x === 3 || t.x === 4 ? (t.bahnhof = "B") : 0));
  const d = { v: 2, kind: "bahnform", form: f, kacheln: k, zuege: [{ id: "R 1", typ: "Regio", start: "A", ziel: "C", ab: 0, halte: ["B"] }, { id: "R 2", typ: "Regio", start: "C", ziel: "A", ab: 0, halte: ["B"] }] };
  const L = formLevel(FB.alsLevel(d)),
    N = B.build(L),
    gl = new Set(Object.values(L.tracks).filter(t => t.station === "B").map(t => t.gleis));
  ok(`${f}: Doppelspur spielbar, Bahnhof B mit 2 Gleisen`, !L.errors.length && !N.errors.length && gl.size === 2, L.errors.concat(N.errors).join("; "));
  const r = B.loese(N, { until: performance.now() + 15000 });
  ok(`${f}: zwei Züge kreuzen auf der Doppelspur`, !!r && r.arr.every(a => a < 20), JSON.stringify(r && r.arr));
  ok(`${f}: kein Signal auf dem Spurwechsel`, Object.values(L.tracks).some(t => t.ohneSignal) && L.signals.every(([id]) => !L.tracks[id].ohneSignal));
}
/* Fahrplan im Baukasten: Abfahrten als Minuten nach dem Start, auch an Halten */
{
  const tal = FORM_LEVELS.find(l => /Morgen im Tal/.test(l.name)),
    d = FB.ausLevel(tal),
    r4 = d.zuege.find(z => z.id === "R 4"),
    r2 = d.zuege.find(z => z.id === "R 2");
  ok("Kopie: Abfahrt 7:34 wird 4 Min. nach dem Start", r4.ab === 4, JSON.stringify(r4.ab));
  const berg = r2.halte.find(h => typeof h === "object" && h.at === "Bergli");
  ok("Kopie: Halt Bergli ab 7:50 wird 20 Min.", berg && berg.ab === 20, JSON.stringify(r2.halte));
  berg.ab = 25;
  const L = formLevel(FB.alsLevel(d)),
    t = L.trains.find(z => z.id === "R 2");
  ok("Eigene Abfahrt am Halt kommt ins Spiel", t.halte.some(h => h.at === "Bergli" && h.ab === 25), JSON.stringify(t.halte));
}
console.log(bad ? `${bad} FEHLER` : "alles gut");
process.exit(bad ? 1 : 0);
