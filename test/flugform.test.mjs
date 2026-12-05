/* Flugwelt in den Formen Strecke, Kachel, Waben: Levels, Kopien zum Bauen, Teile legen und drehen. Aufruf: node test/flugform.test.mjs */
import * as K from "../src/engine/flug.js";
import { formLevel } from "../src/engine/flugform.js";
import * as FB from "../src/engine/flugformbau.js";
import { FORM_LEVELS } from "../src/levels/flug-formen.js";
let bad = 0;
const ok = (name, c, info = "") => {
  if (!c) bad++;
  console.log((c ? "ok   " : "FEHLER ") + name + (c ? "" : " " + info));
};
for (const lv of FORM_LEVELS) {
  const L = formLevel(FB.alsLevel(FB.ausLevel(lv))),
    N = K.build({ ...L, start: 480 });
  ok(`${lv.name}: Kopie zum Bauen spielbar`, !L.errors.length && !N.errors.length, L.errors.concat(N.errors).join("; "));
  if (lv.kacheln)
    ok(
      `${lv.name}: alle Teile erkannt, keine offenen Enden`,
      lv.kacheln.every(t => FB.erkenne(lv.form, t) && !FB.offen(lv.form, lv.kacheln, t).length)
    );
}
/* Massstab: 1 Kachel = 5 Felder; zwei Pistenkacheln = 10 Felder, Landen bis 400 km/h; kurze Piste 5 Felder */
const N2 = K.build({ ...formLevel(FORM_LEVELS.find(l => /Springer/.test(l.name) && l.form === "kachel")), start: 480 });
const pisten = Object.values(N2.PI)
  .map(p => p.n + ":" + p.vland)
  .sort();
ok("Pisten: 10 Felder (bis 400) und kurze Piste 5 Felder (bis 200)", pisten.join(" ") === "10:400 5:200", pisten.join(" "));
/* Bauen: Teile legen sich passend, Drehen und Spiegeln, Flughafen bekommt einen Namen */
for (const f of ["kachel", "waben"]) {
  const T = Object.fromEntries(FB.TEILE[f].map(t => [t.id, t]));
  const D = f === "waben" ? { u: "SO", v: "SW" } : { u: "S", v: "S" };
  let k = [];
  k = FB.lege(f, k, 0, 1, T.ort);
  k = FB.lege(f, k, 1, 1, T.pistenende);
  k = FB.lege(f, k, 2, 1, T.pistenende);
  k = FB.lege(f, k, 3, 1, T.strecke);
  k = FB.lege(f, k, 4, 1, T.ort);
  /* Pistenenden: aussen Luft, Seite nach unten (notfalls weiterdrehen) */
  for (const [x, aussen, seite] of [
    [1, "W", D.u],
    [2, "O", D.v]
  ])
    for (let r = 0; r < 12; r++) {
      const t = k.find(q => q.x === x && q.y === 1);
      if (t.arme[0] === aussen && t.arme[2] === seite) break;
      k = FB.drehe(f, k, x, 1);
    }
  if (f === "waben") k = FB.lege(f, k, 1, 2, T.vorfeldecke);
  else {
    k = FB.lege(f, k, 1, 2, T.vorfeldecke);
    k = FB.lege(f, k, 2, 2, T.vorfeldecke);
  }
  k = FB.benenneFlughafen(
    f,
    k,
    k.find(t => t.art === "vorfeld"),
    "Seebach"
  );
  ok(
    `${f}: Flughafen ohne offene Enden`,
    k.every(t => !FB.offen(f, k, t).length),
    JSON.stringify(k.filter(t => FB.offen(f, k, t).length))
  );
  const d = { ...FB.leer(f), kacheln: k, flugzeuge: [{ id: "Säntis", typ: "A320", start: "Seebach A", ziel: k.find(t => t.x === 4).ort }] };
  const L = formLevel(FB.alsLevel(d)),
    N = K.build({ ...L, start: 480 }),
    r = !L.errors.length && !N.errors.length && K.loese(N);
  ok(`${f}: selbst gebauter Flughafen lösbar`, !!r, L.errors.concat(N.errors).join("; "));
}
const st = formLevel(
  FB.alsLevel({ ...FB.leer("strecke"), flugzeuge: [{ id: "S", typ: "A320", start: "Seebach A", ziel: "Richtung Wien" }] })
);
ok("Strecke leer: Seebach → Wien spielbar", !st.errors.length && !!K.loese(K.build({ ...st, start: 480 })));
console.log(bad ? `${bad} FEHLER` : "alles gut");
process.exit(bad ? 1 : 0);
