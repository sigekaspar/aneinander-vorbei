/* Test (25.12.2026): Seebach 2 mit Fussgängern, die man mit den Pfeiltasten steuert. Strassen, Orte und Fahrzeuge sind die von «Seebach 2:
   Der Zebrastreifen»; statt der Schulklasse, die von selbst geht, gibt es Trottoirs, Zebrastreifen und vier Personen zu Fuss.
   Masse der Zeilen trottoir, zebra, eng und zufuss in Feldern (1 Feld = 1 cm auf der Karte, 15 pro Kachel): x y breit hoch */
import { STADT } from "./stadt.js";

const S2 = STADT.find(t => t.startsWith("name: Seebach 2:"));
const ZU_FUSS = `trottoir: 0 16 34 3
trottoir: 41 16 34 3
trottoir: 0 26 5 3
trottoir: 10 26 24 3
trottoir: 41 26 34 3
trottoir: 2 29 3 14
trottoir: 10 29 3 14
trottoir: 31 29 3 31
trottoir: 41 29 3 31
trottoir: 22 14 2 2 Eingang
trottoir: 51 14 2 2 Eingang
zebra: 34 16 7 3
zebra: 34 26 7 3
zebra: 5 26 5 3
zebra: 16 19 3 7
zebra: 53 19 3 7
eng: 47 16 3 1
zufuss: Kind | Mia | 31 30 → 71 16 | Turnhalle | 7:40
zufuss: Rollstuhl | Herr Ott | 18 17 → 68 17 | Turnhalle | 7:42
zufuss: Kinderwagen | Lea | 71 17 → 25 17 | Coiffeur Locke | 7:43
zufuss: Rollator | Rosa | 42 30 → 32 40 | Post | 7:37`;
export const SEEBACH_ZU_FUSS = S2.replace(/^name: .*$/m, "name: Seebach 2 zu Fuss")
  .replace(
    /^geschichte: .*$/m,
    "geschichte: Heute sind in Seebach auch Leute zu Fuss unterwegs. Auf dem Zebrastreifen haben sie Vortritt: Solange jemand darauf geht, warten die Fahrzeuge. Auf dem Trottoir kommen Herr Ott im Rollstuhl und Lea mit dem Kinderwagen nicht aneinander vorbei."
  )
  .replace(/^ende: .*$/m, "ende: Alle sind da, zu Fuss und auf Rädern. Niemand musste rennen.")
  .replace(/^fussgänger: .*\n/m, "")
  .concat("\n" + ZU_FUSS);
