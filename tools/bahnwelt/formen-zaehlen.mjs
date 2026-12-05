// Zählt für jedes Form-Level, welche Kacheln/Waben man zum Nachbauen braucht (für tools/bahnwelt/formen.py)
import * as FB from "../../src/engine/bahnformbau.js";
import { streckeZuKacheln } from "../../src/engine/bahnform.js";
import { FORM_LEVELS } from "../../src/levels/bahn-formen.js";
const out = FORM_LEVELS.map(lv => {
  const form = lv.form === "waben" ? "waben" : "kachel",
    ks = lv.form === "strecke" ? streckeZuKacheln(lv.abschnitte) : lv.kacheln,
    n = {};
  for (const t of ks) {
    const e = FB.erkenne(form, t),
      id = e.teil.doppel ? e.teil.id : t.bahnhof ? (t.art === "ende" ? "bahnhofende" : e.teil.id === "kurve" ? "bahnhofkurve" : "bahnhof") : t.tunnel ? "tunnel" : e.teil.id;
    n[id] = (n[id] || 0) + 1;
  }
  return { name: lv.name, form: lv.form, n, zuege: lv.zuege.map(z => `${z.id} (${z.typ}) ${z.start} → ${z.ziel}${z.halte.length ? ", hält in " + z.halte.join(", ") : ""}${z.ab ? `, ab Minute ${z.ab}` : ""}`) };
});
console.log(JSON.stringify(out));
