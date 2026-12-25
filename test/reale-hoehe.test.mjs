/* Höhen der Realen Welt (3D): echte Höhen, flache Seen, fahrbare Wege, Tunnel unter dem Boden */
import assert from "node:assert";
import { center, edgeMid, parseWorld } from "../src/engine/welt.js";
import { HOEHEN } from "../src/levels/reale-hoehen.js";
import { REAL2, REAL2_KURZ } from "../src/levels/reale-welt-waben.js";
import { makeHoehen, meterZuY, yZuMeter } from "../src/modes/welt-3d-hoehe.js";
const W = parseWorld(REAL2),
  H = makeHoehen(W, HOEHEN, REAL2_KURZ);
/* echtes Relief: km ab Bern */
const m = (e, n) => H.meter(H.karteX(e), H.karteY(n));
assert(Math.abs(m(0, 0) - 550) < 40, "Bern");
assert(m(25.5, -51.5) > 3200, "Blüemlisalp ist hoch");
/* Seen */
assert.equal(H.seen.length, 2);
assert.deepEqual(
  H.seen.map(s => Math.round(yZuMeter(s.y))),
  [558, 564]
);
const armeVon = H.armeVon;
let geprueft = 0;
["", ...Object.keys(W.ebenen)].forEach(eb =>
  Object.values(eb ? W.ebenen[eb] : W.tiles).forEach(t => {
    if (!["strasse", "gleis"].includes(t.type)) return;
    const c = center(t),
      h = H.fahrbahn(t, c[0], c[1]);
    assert(Number.isFinite(h));
    armeVon(t).forEach(a => {
      /* von der Kante zur Mitte darf es nirgends wie an einer Wand hochgehen (Flugzeuge steiler) */
      const e = edgeMid(t, a),
        d = Math.abs(H.fahrbahn(t, e[0], e[1]) - h) / 75;
      assert(d < (eb === "luft" ? 2.5 : 1.1), `zu steil: ${eb} ${t.x} ${t.y} ${a} ${d.toFixed(2)}`);
      geprueft++;
    });
    if (!eb && !H.hebung(t, c[0], c[1])) assert(H.boden(c[0], c[1]) < h, `Gelände über der Fahrbahn: ${t.x} ${t.y}`);
    if (eb === "luft") assert(h > H.boden(c[0], c[1]) + 20, `Flug im Berg: ${t.x} ${t.y}`);
  })
);
assert(geprueft > 1000);
/* Tunnel liegen unter dem Boden */
const unter = H.tunnel().filter(w => w.h < H.boden(w.c[0], w.c[1]) - 20).length;
assert(unter >= H.tunnel().length - 2, `nur ${unter} von ${H.tunnel().length} Tunnelstücken unter dem Boden`);
assert(Math.abs(yZuMeter(meterZuY(1234)) - 1234) < 0.01);
console.log("reale-hoehe: alles gut");
