/* Flugwelt: Regeln (Schlepper, Abheben, Landen, Warteschlaufe, Freigaben), Levels mit Musterlösungen, Baukasten.
   Aufruf: node test/flug.test.mjs */
import * as K from "../src/engine/flug.js";
import * as NB from "../src/engine/netzbau.js";
import * as F from "../src/levels/flug.js";
import * as A from "./flug-alt.js";
/* Die Formen-Levels aus dem Spiel und die alten Karten (nur noch für die Regel-Tests) */
const LEVELS = [...F.LEVELS, ...A.LEVELS];
const levelOf = i => (i < F.LEVELS.length ? F.levelOf(i) : A.levelOf(i - F.LEVELS.length));
const alt = i => i + F.LEVELS.length;
let bad = 0;
const ok = (c, m) => {
  console.log((c ? "ok   " : "FEHL ") + m);
  if (!c) bad++;
};

/* Massstab und Tempo-Summen */
ok(K.FELD === 30 && K.STRICH === 10, "1 Feld = 3 cm = 10 Striche (1 Strich = 10 km/h)");
ok(K.bremsStriche(300) === 60, "Bremsen von 300 in 100er-Schritten: 30 + 20 + 10 = 60 Striche");
ok(K.liftStriche(100) === 30 && K.liftStriche(140) === 56, "Anrollen 20, 40, 60 … bis 100 (30 Striche) bzw. 140 (56 Striche)");
ok(
  K.TYP.Antonov.schlepper === 2 && K.TYP.A320.lift === 140 && K.TYP.Propeller.lift === 100,
  "Antonov braucht 2 Schlepper; A320 hebt bei 140 ab, Kleinflugzeug bei 100"
);
ok(K.TYP.Helikopter.platz && K.TYP.Zeppelin.platz, "Helikopter und Zeppelin auf dem Platz H");

/* alle Levels (15 in den Formen, 20 Karten): Netz ohne Fehler, Musterlösung pünktlich, jedes Flugzeug allein schaffbar */
ok(F.LEVELS.length === 17 && F.FORM_ANZAHL === 17, "17 Levels im Spiel (5 Strecke, 7 Kachel mit der gezeichneten Karte und «Ein Morgen über dem See», 5 Waben)");
LEVELS.forEach((lv, i) => {
  const L = levelOf(i),
    N = K.build(L);
  ok(!N.errors.length && L.loesung, `${lv.name}: Netz ohne Fehler, Musterlösung vorhanden${N.errors.length ? " · " + N.errors[0] : ""}`);
  if (!L.loesung) return;
  const r = K.nachspielen(N, L.loesung);
  ok(!r.error && r.arr.every((a, k) => a != null && a <= L.flugzeuge[k].wunsch), `${lv.name}: Musterlösung pünktlich ${r.error || ""}`);
});

/* Seebach 1: Schlepper fährt höchstens 50 km/h = 5 Striche pro Runde */
{
  const N = K.build(levelOf(alt(0)));
  let g = K.newGame(N);
  ok(K.modus(N, g, 0) === "schlepp", "Am Gate zieht der Schlepper");
  ok(Math.max(...K.allowed(N, g, 0)) <= K.SCHLEPP, "Mit Schlepper höchstens 50 km/h");
  const r = K.step(N, g, [null]);
  ok(r.g.S[0].f + r.g.S[0].k * 10 <= 5 || r.g.S[0].k <= 1, "In einer Runde höchstens 5 Striche weit");
}

/* Schlepper fährt an: 0 – 20 – 40 – 50 */
{
  const N = K.build(levelOf(alt(0)));
  let g = K.newGame(N);
  const vs = [];
  for (let r = 0; r < 3; r++) {
    g = K.step(N, g, [null]).g;
    vs.push(g.S[0].v);
  }
  ok(vs.join() === "20,40,50", "Schlepper fährt an: 20, 40, 50 (" + vs.join() + ")");
}

/* Tower tippt die Route ein */
{
  const i = LEVELS.findIndex(l => /Seebach 5: Der erste Start/.test(l.name));
  const N = K.build(levelOf(i));
  const g = K.newGame(N);
  ok(K.tippeRoute(N, g, 0, "C 2 1 150").ok && K.folgeText(N, g.S[0].r).startsWith("C · 2 · 1 · 150"), "Route eintippen: C 2 1 150");
  ok(
    K.tippeRoute(N, g, 0, "g 3 7 14 150").ok && K.folgeText(N, g.S[0].r).startsWith("G · 3 · 7 · 14"),
    "Route eintippen, klein geschrieben: g 3 7 14 150"
  );
  ok(!!K.tippeRoute(N, g, 0, "C 99").err, "Unbekannte Strecke: Fehlermeldung");
  ok(!!K.tippeRoute(N, g, 0, "C 2 100").err, "Route, die nicht zum Ziel führt: Fehlermeldung");
}
/* Genf–Bern: Pisten heissen an beiden Orten «2» – die Route findet die richtige */
{
  const i = LEVELS.findIndex(l => /Der erste Linienflug/.test(l.name));
  const N = K.build(levelOf(i));
  const g = K.newGame(N);
  ok(K.tippeRoute(N, g, 0, "C 2 20 2 R").ok && K.folgeText(N, g.S[0].r).includes("20"), "Route über Strecke 20 mit zwei Pisten «2»");
}

/* Kein Festfahren: auch mit einem Tower, der Freigaben zufällig gibt, kommen alle an */
{
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let fest = 0;
  LEVELS.forEach((lv, i) => {
    const N = K.build(levelOf(i));
    for (let t = 0; t < 6; t++) {
      let g = K.newGame(N);
      for (let r = 0; r < 260 && !K.fertig(N, g); r++) {
        g.S.forEach((s, j) => {
          const b = K.braucht(N, g, j);
          if (b && !s.frei[b.art] && rnd() < 0.4) K.freigabe(N, g, j, b.art);
        });
        g = K.step(
          N,
          g,
          g.S.map(() => null)
        ).g;
      }
      if (!K.fertig(N, g)) fest++;
    }
  });
  ok(fest === 0, `Zufälliger Tower: alle Levels kommen an (${fest} hängen)`);
}

/* Startfreigabe: ohne Freigabe bleibt das Flugzeug vor der Piste stehen */
{
  const i = LEVELS.findIndex(l => /Abheben/.test(l.name));
  const N = K.build(levelOf(i));
  let g = K.newGame(N);
  for (let r = 0; r < 40; r++) g = K.step(N, g, [null]).g;
  ok(!g.S[0].done && g.S[0].ph === "B", "Ohne Startfreigabe kein Start");
  const b = K.braucht(N, g, 0);
  ok(b && b.art === "s", "Der Tower sieht: braucht Startfreigabe");
  K.freigabe(N, g, 0, "s");
  for (let r = 0; r < 40 && !g.S[0].done; r++) g = K.step(N, g, [null]).g;
  ok(g.S[0].done, "Mit Startfreigabe hebt es ab und fliegt hinaus");
}

/* Warteschlaufe: 2 Minuten, nur in der Luft */
{
  const i = LEVELS.findIndex(l => /Seebach 7/.test(l.name));
  const N = K.build(levelOf(i));
  const g = K.newGame(N);
  ok(g.S[0].ph === "L", "Einflug startet in der Luft");
  ok(K.warteschlaufe(N, g, 0).ok && g.S[0].loop === K.SCHLAUFE, "Warteschlaufe = 2 Minuten");
  ok(!!K.warteschlaufe(N, g, 0).err, "Nicht zweimal Warteschlaufe");
}

/* Baukasten: Vorlage Flugwelt gibt einen spielbaren Flughafen */
{
  const { level, errors } = NB.toLevel(NB.VORLAGE.flug);
  ok(!errors.length, "Baukasten-Vorlage ohne Fehler " + errors.join(", "));
  const N = K.build(level);
  ok(!N.errors.length, "Baukasten-Flughafen baut " + N.errors.join(", "));
  ok(N.towers.length === 1, "Ein Flughafen = ein Tower");
  const r = K.loese(N, { maxR: 150 });
  ok(r && r.arr.every(a => a != null), "Baukasten-Flughafen ist lösbar");
  ok(NB.fromText(NB.toText(NB.VORLAGE.flug)).kind === "flug", "Als Text teilen und zurück");
  const leer = NB.toLevel({ v: 1, kind: "flug", segs: [{ a: [0, 0], b: [3, 0], art: "strecke" }], fz: [] });
  ok(leer.errors.length > 0, "Ohne Flughafen und Flugzeug: Fehler");
}

/* Route selbst wählen: Knöpfe mit den nächsten Teilstrecken; wer die Strecken der Lösung wählt, kommt in allen Levels ans Ziel */
{
  const ohneOrt = (N, ws) => ws.filter(w => !(N.level.wege[w].art === "strecke" && N.level.wege[w].station));
  let alle = true;
  for (let li = 0; li < LEVELS.length; li++) {
    const L = levelOf(li),
      N = K.build(L);
    const fol = N.routes.map(rt => ohneOrt(N, K.folge(N, rt)));
    let g = K.newGame(N, { manuell: true });
    for (let r = 0; r < 300 && !K.fertig(N, g); r++) {
      g.S.forEach((s, j) => {
        const o = K.optionen(N, g, j);
        if (!o.length || s.r.length - s.k > 6) return;
        const nxt = fol[j].slice(ohneOrt(N, K.folge(N, s.r)).length);
        const pick = o.find(x => x.ws.every((w, q) => nxt[q] === w)) || o[0];
        if (K.waehle(N, g, j, pick.key).err) alle = false;
      });
      g.S.forEach((s, j) => {
        const b = K.braucht(N, g, j);
        if (b && !s.frei[b.art]) K.freigabe(N, g, j, b.art);
      });
      const res = K.step(
        N,
        g,
        g.S.map(() => null)
      );
      if (res.crash) break;
      g = res.g;
    }
    if (!K.fertig(N, g)) {
      alle = false;
      console.log("     nicht am Ziel: " + LEVELS[li].name);
    }
  }
  ok(alle, "Route selbst wählen: alle Levels kommen ans Ziel");
  const N = K.build(levelOf(alt(1))),
    g = K.newGame(N, { manuell: true });
  const o = K.optionen(N, g, 0);
  ok(o.length > 0 && o.every(x => x.text), "Knöpfe für die nächste Teilstrecke");
  const vorher = g.S[0].r.length;
  ok(!K.waehle(N, g, 0, o[0].key).err && g.S[0].r.length > vorher, "Wahl verlängert die Route");
  ok(!K.waehleZurueck(N, g, 0).err && g.S[0].r.length === vorher, "↶ nimmt die Wahl zurück");
  ok(!!K.waehle(N, g, 0, "gibtsnicht").err, "Falsche Strecke wird abgelehnt");
}

console.log(bad ? `${bad} Fehler` : "Flugwelt: alles ok");
if (bad) process.exit(1);
