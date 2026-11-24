/* Masse aus dem Spielmotor als JSON, für die Druckvorlagen (Python).  node tools/masse.mjs */
import { MASSE, STREETS, KREISEL } from "../src/engine/welt.js";
const str = Object.entries(STREETS)
  .filter(([, s]) => !s.bridge)
  .map(([k, s]) => ({ k, n: s.n, w: s.w, v: s.v }));
process.stdout.write(JSON.stringify({ ...MASSE, STRASSEN: str, BRUECKE: STREETS["brücke"].w, KREISEL }));
