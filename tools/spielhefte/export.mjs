/* Spielhefte Schiene und Wasser: die 5 Levels pro Form (Auswahl wie im Spiel, src/levels/auswahl.js)
   mit Plan, Geschichte und Fahrplan als JSON für tools/spielhefte/gen.py. Schreibt auf stdout. */
import * as BL from "../../src/levels/bahn.js";
import * as KL from "../../src/levels/kanal.js";
import * as BE from "../../src/engine/bahn.js";
import * as KE from "../../src/engine/kanal.js";
import { formWahl } from "../../src/levels/auswahl.js";

function welt(mod, name, fz) {
  const out = [];
  for (const form of ["strecke", "kachel", "waben"]) {
    const AW = formWahl(mod.LEVELS, name, form);
    AW.zeig.forEach(i => {
      const roh = mod.LEVELS[i],
        L = mod.levelOf(i),
        wege = Object.values(L.tracks || L.wege).map(w => ({ pts: w.pts, art: w.art || (w.bahnhof ? "bahnhof" : "gleis"), tunnel: !!w.tunnel, schleuse: !!w.schleuse })),
        fahr = fz(roh, L);
      out.push({ form, name: AW.name(i), story: roh.story || "", wege, namen: (L.deco && L.deco.namen) || [], fahr });
    });
  }
  return out;
}
const bahn = welt(BL, "bahn", (roh, L) =>
  roh.zuege.map((z, k) => ({ id: z.id, typ: z.typ, von: z.start, nach: z.ziel, halte: z.halte || [], ab: z.ab || 0, wunsch: L.trains[k].wunsch }))
);
const kanal = welt(KL, "kanal", (roh, L) =>
  roh.schiffe.map((s, k) => ({
    id: s.id, typ: s.typ, von: s.start, nach: s.ziel || "", halte: s.halte || [], schleusen: s.schleusen || [], ab: s.ab || 0,
    wunsch: s.typ === "Kontrollschiff" ? null : (L.schiffe[k] || {}).wunsch
  }))
);
console.log(JSON.stringify({ bahn, kanal, regelnBahn: BE.REGELN.fein, typKanal: KE.TYP, artKanal: KE.ART }));
