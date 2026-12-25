/* Welt «Zu Fuss»: sucht für jedes Level eine Lösung und schlägt Wunschzeiten vor.
   node tools/fuss-welt-loesen.mjs [strecke|kachel|waben] [Nummer] [Sekunden] [schreiben]   */
import { writeFileSync } from "node:fs";
import * as EW from "../src/engine/welt.js";
import * as EH from "../src/engine/wabe.js";
import { fussLevels } from "../src/levels/fuss-welt.js";
import { lauf, wuerfel } from "../src/engine/welt-fuss-loeser.js";

{
  const [, , form, nr, sek = "20", schreiben] = process.argv,
    hm = m => Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
  for (const f of form ? [form] : ["strecke", "kachel", "waben"])
    fussLevels(f).forEach((txt, n) => {
      if (nr && nr !== "0" && +nr !== n + 1) return;
      const t0 = Date.now(),
        E = f === "waben" ? EH : EW,
        name = txt.match(/^name: (.*)$/m)[1];
      let best = null,
        laeufe = 0,
        gut = 0,
        grund = {},
        summen = [];
      while (Date.now() - t0 < +sek * 1000) {
        const q = lauf(txt, E, wuerfel(++laeufe));
        if (!q.runden) {
          grund[q.grund] = (grund[q.grund] || 0) + 1;
          if (process.env.ZEIG) console.log(JSON.stringify([q.F, q.S]));
          continue;
        }
        gut++;
        const summe = q.leute.concat(q.an).reduce((a, b) => a + b, 0) + q.runden;
        summen.push(q.runden);
        if (!best || summe < best.summe) best = { ...q, summe, lauf: laeufe };
      }
      console.log(
        `${name}: ${gut}/${laeufe} gelöst, Runden ${Math.min(...summen)}–${Math.max(...summen)}`,
        best
          ? best.K.L.map((p, i) => `${p.name} ${hm(best.leute[i])}`)
              .concat(best.W.vehicles.map((v, i) => `${v.person} ${hm(best.an[i])}`))
              .join(", ")
          : JSON.stringify(grund)
      );
      if (best && schreiben) {
        /* leicht +4, mittel +3, schwer +2 Minuten */
        const plus = { leicht: 4, mittel: 3, schwer: 2 }[txt.match(/^stufe: (.*)$/m)[1]] || 3;
        let neu = txt;
        const frist = (key, wer, um) =>
          (neu = neu.replace(new RegExp(`^(${key}: [^|]*\\| ${wer} \\|[^|]*\\| )[\\d:]+`, "m"), (_, a) => a + hm(um + plus)));
        best.K.L.forEach((p, i) => frist("zufuss", p.name, best.leute[i]));
        best.W.vehicles.forEach((v, i) => frist("fahrzeug", v.person, best.an[i]));
        writeFileSync(`/tmp/frist-${f}-${n}.json`, JSON.stringify({ alt: txt, neu, lauf: best.lauf, protokoll: best.protokoll }));
      }
    });
}
