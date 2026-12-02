// Netz-Baukasten: Vorlagen werden zu spielbaren Levels (Bahnwelt und Kanalwelt)
import * as NB from "../src/engine/netzbau.js";
import * as B from "../src/engine/bahn.js";
import * as K from "../src/engine/kanal.js";
let bad = 0;
const ok = (n, c, x = "") => (c ? console.log("ok  ", n) : (bad++, console.log("FEHL", n, x)));
const klon = o => JSON.parse(JSON.stringify(o));

/* Bahn-Vorlage */
const db = klon(NB.VORLAGE.bahn);
let { level, errors } = NB.toLevel(db);
ok("Bahn-Vorlage ohne Fehler", level && !errors.length, errors.join("; "));
const N = B.build(level);
ok("Bahn-Vorlage baut", !N.errors.length, N.errors.join("; "));
const sol = B.loese(N, { until: performance.now() + 15000 });
const chk = sol && B.nachspielen(N, sol.replay);
ok("Bahn-Vorlage lösbar und nachspielbar", !!chk && !chk.error, JSON.stringify(chk));
/* Text hin und zurück */
ok("Als Text und zurück", JSON.stringify(NB.fromText(NB.toText(db))) === JSON.stringify(db));
/* zwei Züge im selben Startbahnhof: verschiedene Gleise */
const d2 = klon(db);
d2.fz.push({ id: "R 3", typ: "Regio", start: d2.fz[0].start, ziel: d2.fz[0].ziel, ab: 0, halte: [] });
const L2 = NB.toLevel(d2).level;
ok("Gleiche Startstation → verschiedene Gleise", L2.trains[0].at !== L2.trains[2].at, L2.trains.map(t => t.at).join());
/* drei Züge im selben Bahnhof mit zwei Gleisen: Fehler */
const d3 = klon(d2);
d3.fz.push({ id: "R 4", typ: "Regio", start: d2.fz[0].start, ziel: d2.fz[0].ziel, ab: 0, halte: [] });
ok("Zu wenig Gleise wird gemeldet", NB.toLevel(d3).errors.some(e => /kein Gleis mehr frei/.test(e)));
/* leeres Netz */
ok("Leeres Netz meldet Fehler", NB.toLevel({ v: 1, kind: "bahn", segs: [], fz: [] }).errors.length > 0);

/* Kanal-Vorlage */
const dk = klon(NB.VORLAGE.kanal);
({ level, errors } = NB.toLevel(dk));
ok("Kanal-Vorlage ohne Fehler", level && !errors.length, errors.join("; "));
const NK = K.build ? K.build(level) : null;
ok("Kanal-Vorlage baut", !NK || !(NK.errors || []).length);
const rk = K.loese(NK || level);
ok("Kanal-Vorlage lösbar", !!rk);

if (bad) {
  console.log("FEHLER:", bad);
  process.exit(1);
} else console.log("Alles ok");
