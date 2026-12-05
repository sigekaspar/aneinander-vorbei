/* Schiffswelt in den Formen Strecke, Kachel, Waben: Levels, Kopien zum Bauen, Teile legen und drehen. Aufruf: node test/kanalform.test.mjs */
import * as K from "../src/engine/kanal.js";
import { formLevel } from "../src/engine/kanalform.js";
import * as FB from "../src/engine/kanalformbau.js";
import { FORM_LEVELS } from "../src/levels/kanal-formen.js";
let bad = 0;
const ok = (name, c, info = "") => {
  if (!c) bad++;
  console.log((c ? "ok   " : "FEHLER ") + name + (c ? "" : " " + info));
};
for (const lv of FORM_LEVELS) {
  const L = formLevel(FB.alsLevel(FB.ausLevel(lv))),
    N = K.build(L);
  ok(`${lv.name}: Kopie zum Bauen spielbar`, !L.errors.length && !N.errors.length, L.errors.concat(N.errors).join("; "));
  if (lv.kacheln)
    ok(
      `${lv.name}: alle Teile erkannt, keine offenen Enden`,
      lv.kacheln.every(t => FB.erkenne(lv.form, t) && !FB.offen(lv.form, lv.kacheln, t).length)
    );
}
/* Doppelschleuse: zwei Kammern mit den gleichen Nachbarn */
const ds = K.build(formLevel(FORM_LEVELS.find(l => /Zwei Kammern/.test(l.name))));
ok(
  "Doppelschleuse hat zwei Kammern als Zwillinge",
  Object.values(ds.SL).every(s => s.zwilling.length === 2)
);
/* Bauen: Teile legen sich passend, Drehen behält Name und untere Seite */
for (const f of ["kachel", "waben"]) {
  const T = Object.fromEntries(FB.TEILE[f].map(t => [t.id, t]));
  let k = [];
  ["hafen", "gerade", "schleuse", "gerade", "hafen"].forEach((id, x) => (k = FB.lege(f, k, x, 1, T[id])));
  ok(
    `${f}: Hafen–Schleuse–Hafen ohne offene Enden`,
    k.every(t => !FB.offen(f, k, t).length)
  );
  k.find(t => t.x === 0).hafen = "A";
  k.find(t => t.x === 4).hafen = "B";
  const s = k.find(t => t.art === "schleuse");
  const k2 = FB.drehe(f, k, s.x, s.y),
    s2 = k2.find(t => t.art === "schleuse");
  ok(`${f}: Schleuse drehen behält Namen`, s2.schleuse === s.schleuse && s2.arme.includes(s2.unten));
  const d = {
    v: 1,
    kind: "kanalform",
    form: f,
    kacheln: k,
    wasser: {},
    schiffe: [
      { id: "R", typ: "Frachtschiff", start: "A", ziel: "B" },
      { id: "KS", typ: "Kontrollschiff", start: "A", schleusen: ["Schleuse"] }
    ]
  };
  const N = K.build(formLevel(FB.alsLevel(d))),
    r = K.loese(N);
  ok(`${f}: selbst gebauter Kanal lösbar`, !N.errors.length && !!r, N.errors.join("; "));
}
const st = formLevel(FB.alsLevel({ ...FB.leer("strecke"), schiffe: [{ id: "R", typ: "Segelboot", start: "Basel", ziel: "Hamburg" }] }));
ok("Strecke leer: Basel–Hamburg spielbar", !st.errors.length && !!K.loese(K.build(st)));
console.log(bad ? `${bad} FEHLER` : "alles gut");
process.exit(bad ? 1 : 0);
