/* Bahnwelt: halbe Tempi, Gesamtmodus (Bahn + Wabenwelt) */
import * as B from "../src/engine/bahn.js";
import * as E from "../src/engine/wabe.js";
import * as GZ from "../src/engine/gesamt.js";
import { GESAMT } from "../src/levels/gesamt.js";

let bad = 0;
const ok = (c, m, x) => {
  console.log((c ? "ok   " : "FEHL ") + m + (c || x == null ? "" : " · " + x));
  if (!c) bad++;
};

/* 1. Halbe Felder: ein Zug kann zwischen zwei Abschnitten stehen */
{
  const L = {
    name: "T",
    size: [200, 50],
    start: 480,
    tracks: { A: { pts: [[0, 20], [100, 20]], n: 5, a: null, b: "B.a" }, B: { pts: [[100, 20], [200, 20]], n: 5, a: "A.b", b: null, station: "Ziel", perron: true } },
    knoten: {},
    trains: [{ id: "R 1", typ: "Regio", len: 1, at: "A", front: "b", ab: 0, halte: [], ziel: "Ziel", wunsch: 20 }]
  };
  const N = B.build(L);
  let g = B.newGame(N);
  for (const k in g.G) g.G[k] = true;
  ok(JSON.stringify(B.allowed(N, g, 0)) === "[0,0.5,1]", "Tempo in halben Schritten (0, 25, 50 km/h)");
  const r = B.step(N, g, [0.5]);
  const s = r.g.S[0];
  ok(s.h === 1 && s.cells.length === 2 && s.cells[0] === N.T.B[0] && s.cells[1] === N.T.A[4], "Nach 25 km/h steht der Zug zwischen A und B (auf zwei Abschnitten)");
  ok(r.snaps.length === B.TAKTE + 1, "Runde in 8 halben Takten");
  const r2 = B.step(N, r.g, [1]);
  ok(r2.g.S[0].h === 1 && r2.g.S[0].cells[0] === N.T.B[1], "Mit 50 km/h bleibt er zwischen zwei Feldern (ein Feld weiter)");
  const r3 = B.step(N, r2.g, [1.5]);
  ok(r3.g.S[0].h === 0 && r3.g.S[0].cells[0] === N.T.B[2], "1½ Felder dazu: steht wieder ganz in einem Feld");
}
/* 2. Zwei Züge hintereinander: halbe Felder belegen nur ihre Hälfte */
{
  const L = {
    name: "T2",
    size: [200, 50],
    start: 480,
    tracks: { A: { pts: [[0, 20], [200, 20]], n: 10, a: null, b: null, station: "Ziel", perron: [9] } },
    knoten: {},
    trains: [
      { id: "R 1", typ: "Regio", len: 1, at: "A", front: "b", ab: 0, halte: [], ziel: "Ziel", wunsch: 20 },
      { id: "R 2", typ: "Regio", len: 1, at: "A", front: "b", ab: 0, halte: [], ziel: "Ziel", wunsch: 20 }
    ]
  };
  const N = B.build(L);
  let g = B.newGame(N);
  /* zweiten Zug direkt hinter den ersten setzen */
  g.S[1].cells = [N.T.A[8]];
  g.S[1].prev = N.T.A[7];
  g.S[0].cells = [N.T.A[9]];
  const r = B.step(N, g, [0, 0.5]);
  ok(!!r.crash, "Halb ins besetzte Feld fahren = Zusammenstoss");
  g.S[0].cells = [N.T.A[9]];
  g.S[1].cells = [N.T.A[7]];
  g.S[1].prev = N.T.A[6];
  const r2 = B.step(N, g, [0, 0.5]);
  ok(!r2.crash && r2.g.S[1].h === 1, "Halb vor ein besetztes Feld fahren geht");
}
/* 3. Stadt-Zone: höchstens 50 km/h */
{
  const N = B.build({ ...GESAMT[0].netz, name: "G", start: 480, trains: GESAMT[0].trains });
  const c = N.T.STADT[1];
  ok(B.limitIn(N, {}, c, N.T.STADT[0]) === 1, "In der Stadt höchstens Tempo 1 (50 km/h)");
}
/* 5. Gesamtmodus: Bahnzug fährt durch die Wabenwelt, Schranke geht zu, Auto darf nicht über die Gleise */
{
  const G = GESAMT[0];
  const Wd = E.parseWorld(G.waben);
  ok(!Wd.errors.length && Wd.trains.length === 2 * G.trains.length, "Gesamt: Stadt mit Hin- und Rückfahrt je Zug", Wd.errors.join(" "));
  const L = { ...G.netz, name: G.name, start: 480, trains: G.trains };
  const N = B.build(L);
  ok(!N.errors.length, "Gesamt: Bahnnetz ohne Fehler", N.errors.join(" "));
  const sol = B.loese(N, { until: performance.now() + 20000 });
  ok(!!sol, "Gesamt: Bahn allein lösbar");
  let g = B.newGame(N),
    zu = 0,
    imStadt = 0;
  let S = E.newStates(Wd),
    autoGestoppt = false;
  for (const [k, st] of (sol ? sol.replay : []).entries()) {
    Object.assign(g.W, st.W);
    for (const kk in g.G) g.G[kk] = true;
    st.turn.forEach((t, i) => t && B.turn(N, g, i));
    const res = B.step(N, g, st.plan);
    GZ.koppeln(Wd, GZ.stadtLage(N, G.gleis, g, res.g, st.plan), L.trains.map(t => t.len));
    const ts = E.trainsAt(Wd, k, 0, 1);
    if (E.closedCrossings(Wd, ts).size) zu++;
    if (ts.some((s, j) => s > Wd.trains[j].sIn)) imStadt++;
    /* Ina fährt Vollgas Richtung Bahnübergang: wenn die Schranke zu ist, muss die Runde scheitern */
    if (E.closedCrossings(Wd, ts).size && !autoGestoppt) {
      const sim = E.simulate(Wd, S, [5, 0, 0], 10, k, [0, 0, 0], null);
      autoGestoppt = !!(sim.fail && (sim.fail.type === "barrier" || sim.fail.type === "train"));
    }
    g = res.g;
  }
  ok(imStadt >= 4 && zu >= 4, `Gesamt: Züge fahren durch die Stadt (${imStadt} Runden), Schranke zu (${zu} Runden)`);
  ok(autoGestoppt, "Gesamt: Auto vor geschlossener Schranke wird aufgehalten");
}
/* Detailstufe wie die Strasse (Dez. 2026): Fahrplan, Reisende, Störungen */
{
  const { formLevel } = await import("../src/engine/bahnform.js");
  const lv = {
    form: "strecke",
    name: "T",
    uhr: "7:30",
    abschnitte: [["bahnhof", "A", 1, 2], ["strecke", 3], ["halt", "M", 1], ["strecke", 3], ["bahnhof", "Z", 1, 2]],
    zuege: [{ id: "R 1", typ: "Regio", start: "A", ziel: "Z", halte: [{ at: "M", ab: "7:45" }], ab: 0 }],
    stoerungen: [
      { art: "sperrung", x: 3, y: 2, von: "7:30", bis: "7:36", grund: "Baum" },
      { art: "verspaetung", zug: "R 1", min: 1, grund: "Tür klemmt" }
    ],
    reisende: [
      { name: "Grosi", von: "A", nach: "M" },
      { name: "Housi", von: "M", nach: "Z" }
    ]
  };
  const L = formLevel(lv);
  ok(!L.errors.length && L.start === 450, "Detail: Uhr 7:30, keine Fehler", L.errors.join(" "));
  ok(L.trains[0].halte[0].ab === 15 && L.trains[0].ab === 1, "Detail: Abfahrt nach Fahrplan (7:45 = Runde 15) und Verspätung 1 Min.");
  const N = B.build(L);
  ok(N.sperr[0].zellen.length === 5, "Detail: Sperrung belegt die 5 Felder ihrer Kachel");
  let g = B.newGame(N);
  for (const k in g.G) g.G[k] = true;
  ok(g.P[0].zug === 0 && g.P[1].zug == null, "Detail: Grosi steigt am Start ein, Housi wartet in M");
  /* Fahren bis in die Sperrung: Zwangsbremsung */
  let z = null;
  for (let r = 0; r < 6 && !z; r++) {
    const res = B.step(N, g, [B.allowed(N, g, 0).slice(-1)[0]]);
    z = res.ev.find(e => e.type === "zwang");
    g = res.g;
    for (const k in g.G) g.G[k] = true;
  }
  ok(z && z.why === "sperrung" && z.grund === "Baum", "Detail: In die Sperrung fahren = Zwangsbremsung mit Grund");
  const r = B.loese(N, { until: performance.now() + 20000 });
  ok(r && B.nachspielen(N, r.replay).arr, "Detail: Löser wartet die Sperrung und den Fahrplan ab");
  /* Lösung nachspielen: beide Reisenden kommen an, Halt in M erst ab 7:45 */
  g = B.newGame(N);
  let haltR = null;
  for (const st of r.replay) {
    for (const k in g.G) g.G[k] = true;
    const res = B.step(N, g, st.plan);
    if (res.ev.some(e => e.type === "halt")) haltR = res.g.round;
    g = res.g;
  }
  ok(g.P.every(p => p.an != null), "Detail: Grosi und Housi sind angekommen");
  ok(haltR >= 15, "Detail: Halt in M erst nach der Abfahrtszeit erledigt", haltR);
  ok(B.stars(N, g).max === 3, "Detail: ein Stern mehr für die Reisenden");
}
/* Weiche klemmt: Umstellen geht nicht, Löser hält sich daran */
{
  const { formLevel } = await import("../src/engine/bahnform.js");
  const { FORM_LEVELS } = await import("../src/levels/bahn-formen.js");
  const lv = JSON.parse(JSON.stringify(FORM_LEVELS.find(l => l.name === "Kachel 5: Durchs ganze Tal")));
  lv.stoerungen = [{ art: "weiche", x: 2, y: 3, stellung: 0, von: 0, bis: 4, grund: "Weiche eingefroren" }];
  const L = formLevel(lv),
    N = B.build(L),
    g = B.newGame(N);
  ok(!L.errors.length && B.klemmt(N, 0, "K2_3"), "Klemmt: Weiche K2_3 klemmt am Anfang", L.errors.join(" "));
  ok(!B.setWeiche(N, g, "K2_3", 1), "Klemmt: Umstellen geht nicht");
  g.round = 4;
  ok(B.setWeiche(N, g, "K2_3", 1), "Klemmt: nach der Störung geht es wieder");
  ok(B.stoerungenBei(N, 0).length === 1 && B.stoerungenBei(N, 0)[0].aktiv, "Klemmt: Störung wird gemeldet");
}
console.log(bad ? `FEHLER: ${bad}` : "Bahn neu ok");
process.exit(bad ? 1 : 0);
