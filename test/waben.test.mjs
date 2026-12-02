/* Wabenwelt: alle Levels lesbar, Lernlevels lösbar, Kreisel-Regel greift. Aufruf: node test/waben.test.mjs */
import * as E from "../src/engine/wabe.js";
import { strahl } from "../src/engine/waben-loeser.js";
import { LEVELS, CUSTOM_TEMPLATE } from "../src/levels/waben.js";
let bad = 0;
const ok = (c, m) => {
  console.log((c ? "ok   " : "FEHL ") + m);
  if (!c) bad++;
};
[...LEVELS, CUSTOM_TEMPLATE].forEach(t => {
  const L = E.parseWorld(t);
  ok(!L.errors.length && L.vehicles.every(v => v.route), `${L.name}: ${Object.keys(L.tiles).length} Waben, ${L.vehicles.length} Fahrzeuge${L.errors.length ? " · " + L.errors.join(" · ") : ""}`);
});
/* Lernlevels: lösbar und pünktlich (mit Kreisel-Regel wie im Spiel, mit grauem Verkehr) */
LEVELS.filter(t => !/^name: (Am Kreisel|Am Fluss)$/m.test(t)).forEach(t => {
  const L = E.parseWorld(t);
  L.regelB = true;
  /* zuerst schnell, dann gründlicher (auf langsamen Rechnern braucht die gründliche Suche länger) */
  let b = strahl(L, E.newStates(L), 0, { K: 20, maxR: 40, samp: 300, regel: true, bis: 60000 });
  if (!b.rounds || b.spaet) b = strahl(L, E.newStates(L), 0, { K: 40, maxR: 40, samp: 600, regel: true, bis: 240000 });
  ok(b.rounds && !b.spaet, `${L.name}: lösbar in ${b.rounds} Runden, alle pünktlich${(L.traffic || []).length ? " (mit Verkehr)" : ""}`);
});
/* Autostrasse: Überholen in die Mittelspur, Gegenrichtung bleibt auf ihrer Spur */
{
  const L = E.parseWorld(
    "name: A\nstart: 7:30\nkachel: 0 0 Autostrasse W,O zwei=O\nkachel: 1 0 Autostrasse W,O zwei=O\nkachel: 2 0 Autostrasse W,O zwei=O\nort: West 0 0 NW\nort: Ost 2 0 NW\nfahrzeug: Auto | Ina | West → Ost | 7:40 |\nfahrzeug: Velo | Mira | West → Ost | 7:50 |\nfahrzeug: Lastwagen | Ben | Ost → West | 7:50 |"
  );
  const S = E.newStates(L);
  S[1] = { ...S[1], s: S[0].s + 3 };
  const p = E.sample(L.vehicles[0].route, 2),
    q = E.sample(L.vehicles[2].route, 2);
  ok(!L.errors.length && p.drei === 2 && q.drei === 1, "Autostrasse: zwei Spuren nach Osten, eine zurück");
  ok(Math.abs(E.lane(L.vehicles[0], p, 1).y - E.sample(L.vehicles[0].route, 2).y) < 1 && E.lane(L.vehicles[2], q, 1).y === E.lane(L.vehicles[2], q, 0).y, "Autostrasse: Überholen = Mittelspur, Gegenrichtung nie in die Mitte");
  ok(E.simulate(L, S, [6, 2, 5], 10, 0, [0, 0, 0], null).fail && !E.simulate(L, S, [6, 2, 5], 10, 0, [1, 0, 0], null).fail, "Autostrasse: Auto überholt das Velo, der Lastwagen kommt entgegen");
}
/* Grafischer Baukasten: Strasse ziehen, Kreisel, Ort, Fahrzeug, Radieren ergeben eine gültige Welt */
{
  const B = await import("../src/wabenbau.js");
  let t = "name: Test\nstart: 7:30\n";
  const st = r => (r.fehler ? (ok(false, "Baukasten: " + r.fehler), t) : (t = r.text));
  st(B.verbinden(t, { q: 0, r: 0 }, { q: 1, r: 0 }, "Quartierstrasse"));
  st(B.verbinden(t, { q: 1, r: 0 }, { q: 2, r: 0 }, "Quartierstrasse"));
  st(B.verbinden(t, { q: 1, r: 0 }, { q: 1, r: 1 }, "Dorfstrasse"));
  st(B.verbinden(t, { q: 1, r: 0 }, { q: 0, r: 1 }, "Quartierstrasse"));
  st(B.kreisel(t, { q: 1, r: 0 }));
  st(B.ort(t, { q: 0, r: 0 }, "Schule"));
  st(B.ort(t, { q: 2, r: 0 }, "Laden"));
  st(B.fahrzeug(t, { typ: "Auto", name: "Ina", von: "Schule", nach: "Laden", bis: "7:40" }));
  st(B.verkehr(t, { typ: "Velo", von: "Laden", nach: "Schule", ab: "7:31", alle: 5, bis: "7:45" }));
  let L = E.parseWorld(t);
  ok(!L.errors.length && L.tiles["1,0"].kreisel && L.vehicles.length === 1 && L.traffic.length === 3, "Baukasten: Welt mit Kreisel, Orten, Fahrzeug und Verkehr" + (L.errors.length ? " · " + L.errors[0] : ""));
  st(B.radieren(t, { q: 1, r: 1 }));
  L = E.parseWorld(t);
  ok(!L.errors.length && !L.tiles["1,1"] && L.tiles["1,0"].arms.length === 3, "Baukasten: Radieren nimmt die Strasse beim Nachbarn mit");
  ok(!!B.verbinden(t, { q: 0, r: 0 }, { q: 2, r: 0 }, "Gasse").fehler, "Baukasten: nur Nachbarwaben verbinden");
}
{
  const L = E.parseWorld(`name: K\nstart: 7:30\nkachel: 0 1 Quartierstrasse W,O\nkachel: 1 1 Kreisel W,O,NO,SW\nkachel: 2 1 Quartierstrasse W,O\nkachel: 2 0 Quartierstrasse SW,NO\nkachel: 0 2 Quartierstrasse NO,SW\nort: A 0 1 NO\nort: B 2 1 NO\nort: C 2 0 W\nort: D 0 2 W\nfahrzeug: Bus | Ina | C → D\nfahrzeug: Velo | Ben | A → B\n`);
  L.regelB = true;
  const st = E.newStates(L),
    [a, b] = L.vehicles,
    T = L.tiles["1,1"];
  let sa = 0;
  for (let s = 0; s < 20; s += 0.1)
    if (E.ringSectors(a, s, T).has("W") || E.ringSectors(a, s, T).has("SW")) {
      sa = s;
      break;
    }
  st[0] = { ...st[0], s: sa };
  st[1] = { ...st[1], s: b.route.segs.find(g => g.tile === T).s0 - 0.3 };
  ok(E.kreiselRegel(L, st, [0, 2], null).length === 1, "Kreisel-Regel: Bus im Kreisel, Velo wartet");
}
if (bad) process.exit(1);
