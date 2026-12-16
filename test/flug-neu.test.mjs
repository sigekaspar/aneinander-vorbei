/* Flugwelt auf der Detailstufe der Strasse (15.12.2026): Störungen mit Uhrzeit, Reisende mit Umsteigen, Flugplan,
   Baukasten Stufe 3, grosse Karte «Ein Morgen über dem See».
   Aufruf: node test/flug-neu.test.mjs */
import * as K from "../src/engine/flug.js";
import * as F from "../src/levels/flug.js";
import * as FB from "../src/engine/flugformbau.js";
import { formLevel } from "../src/engine/flugform.js";
import { MORGEN } from "../src/levels/flug-zeichnung.js";

let bad = 0;
const ok = (c, m) => {
  console.log((c ? "ok   " : "FEHL ") + m);
  if (!c) bad++;
};
const idx = F.LEVELS.findIndex(l => l.name === MORGEN.name);
const L = F.levelOf(idx),
  N = K.build(L);
const nr = id => L.flugzeuge.findIndex(f => f.id === id);
/* Spiel bis Runde r mit dem Tower-Meister */
const bis = (N, r, g = K.newGame(N)) => {
  for (let k = 0; k < r && !K.fertig(N, g); k++) g = K.meisterRunde(N, g, { land: 0, frueh: 6 }).res.g;
  return g;
};

/* ---------- Level ---------- */
ok(idx >= 0 && !N.errors.length, "Ein Morgen über dem See: Netz ohne Fehler " + N.errors.join(" · "));
ok(L.start === 420 && L.flugzeuge.length === 9 && L.reisende.length === 6, "Start 7:00, 9 Flugzeuge, 6 Reisende");
ok(L.flugzeuge[nr("Pilatus")].ab === 3 && L.flugzeuge[nr("Pilatus")].verspaetet.min === 3, "Verspätung: Pilatus fliegt 3 Min. später ab");
ok(L.flugzeuge[nr("Föhn")].ab === 40, "Flugplan: Föhn ab 7:40 = Minute 40");
ok(
  N.stoer.filter(s => s.art === "gewitter").every(s => s.zellen.length > 0) && N.stoer.find(s => s.art === "sperrung").pisten.length === 1,
  "Gewitter treffen Strecken, die Schneeräumung eine Piste"
);
ok(L.loesung, "Musterlösung vorhanden");
{
  const r = K.nachspielen(N, L.loesung);
  ok(!r.error && r.arr.every((a, k) => a <= L.flugzeuge[k].wunsch), "Musterlösung: alle pünktlich " + (r.error || ""));
  let g = K.newGame(N);
  for (const st of L.loesung) {
    for (const a of st.acts) K.tue(N, g, a);
    g = K.step(
      N,
      g,
      g.S.map(() => null)
    ).g;
  }
  ok(
    g.P.every(q => q.done),
    "Musterlösung: alle Reisenden kommen an"
  );
  const s = K.stars(N, g);
  ok(s.max === 10 && s.n === 10, "Sterne: 9 Flugzeuge + 1 für alle Reisenden");
}

/* ---------- Störungen ---------- */
{
  const st = N.stoer.find(s => s.grund === "Gewitter über dem See");
  const g0 = { round: st.von - 3, S: [] };
  ok(K.angekuendigt(N, g0).includes(st), "Gewitter wird 3 Minuten vorher angesagt");
  ok(K.luftZu(N, { round: st.von }, st.zellen[0]) === st && !K.luftZu(N, { round: st.bis }, st.zellen[0]), "Gewitter sperrt von … bis");
}
{
  /* Gotthard fliegt ins Gewitter über dem See: Warteschlaufe mit Grund «gewitter» */
  let g = K.newGame(N),
    grund = null;
  for (let r = 0; r < 30 && !grund; r++) {
    const res = K.meisterRunde(N, g, { land: 0, frueh: 6 }).res;
    const e = res.ev.find(x => x.type === "schlaufe" && (x.why === "gewitter" || x.why === "voegel"));
    if (e) grund = e.why;
    g = res.g;
  }
  ok(grund, "Vor einem Gewitter oder Vogelschwarm muss man in die Warteschlaufe");
}
{
  /* Piste gesperrt: keine Freigabe */
  const p = N.stoer.find(s => s.art === "sperrung");
  const pid = p.pisten[0];
  const L2 = { ...L, stoerungen: [{ art: "sperrung", grund: "Test", von: 0, bis: 99, piste: N.PI[pid].name }] };
  const N2 = K.build(L2);
  const g = K.newGame(N2);
  const i = nr("Säntis");
  g.S[i].aktiv = true;
  const r = K.freigabe(N2, g, i, "s");
  ok(r.err && /gesperrt/.test(r.err), "Gesperrte Piste: keine Startfreigabe");
  ok(K.pisteZu(N2, g, pid), "pisteZu meldet die Sperrung");
}
{
  /* Nebel: Landetempo höchstens 400 */
  const pid = Object.keys(N.PI).find(p => N.PI[p].fh === "Waldau");
  ok(K.vlandJetzt(N, { round: 0 }, pid) === N.PI[pid].vland, "Ohne Nebel: normales Landetempo");
  ok(K.vlandJetzt(N, { round: 12 }, pid) === Math.min(N.PI[pid].vland, K.NEBEL), "Im Nebel: höchstens 400 km/h aufsetzen");
}

/* ---------- Reisende ---------- */
{
  const g = K.newGame(N);
  const rossi = L.reisende.findIndex(p => p.name === "Frau Rossi");
  ok(g.P[rossi].in === nr("Pilatus"), "Frau Rossi sitzt schon vor dem Einflug in der Pilatus");
  const g2 = bis(N, 120);
  ok(g2.P[rossi].leg === 1 || g2.P[rossi].done, "In Waldau steigt sie um");
  const meier = L.reisende.findIndex(p => p.name === "Familie Meier");
  const g3 = bis(N, 14);
  ok(g3.P[meier].in === nr("Säntis"), "Familie Meier steigt in Seeburg vom Zeppelin in die Säntis");
  ok(K.zielOrt(N, nr("Bodensee")) === "Seeburg" && K.startOrt(N, nr("Säntis")) === "Seeburg", "Platz H gehört zum Flughafen Seeburg");
}
{
  /* Wer den Anschluss verpasst, kommt nicht an: Föhn fliegt ohne Rossi, wenn sie sofort startet */
  const L3 = { ...L, flugzeuge: L.flugzeuge.map(f => (f.id === "Föhn" ? { ...f, ab: 0 } : f)) };
  const N3 = K.build(L3);
  const g = bis(N3, 200);
  const rossi = L.reisende.findIndex(p => p.name === "Frau Rossi");
  ok(!g.P[rossi].done, "Ohne passenden Flugplan verpasst Frau Rossi den Anschluss");
  ok(K.stars(N3, g).max === 10 && K.stars(N3, g).n <= 9, "… und der Stern für die Reisenden fehlt");
}

/* ---------- Baukasten Stufe 3 ---------- */
{
  const d = FB.ausLevel(MORGEN);
  ok(
    d.uhr === "7:00" && d.reisende.length === 6 && d.stoerungen.length === 7 && d.orte.length === 4,
    "Kopie zum Bauen: Startzeit, Reisende, Störungen, Orte"
  );
  ok(d.stoerungen.find(s => s.grund === "Schneeräumung").von === 20, "Störungszeiten im Baukasten in Minuten nach dem Start");
  ok(d.flugzeuge.find(f => f.id === "Föhn").ab === 40, "Abflugzeiten im Baukasten in Minuten");
  const L4 = formLevel(FB.alsLevel(d));
  ok(
    !L4.errors.length && L4.start === 420 && L4.stoerungen.length === 7,
    "Gebautes Level hat dieselben Störungen " + L4.errors.join(" · ")
  );
  ok(L4.flugzeuge.find(f => f.id === "Pilatus").ab === 3, "Verspätung wirkt auch im gebauten Level");
  d.stoerungen.push({ art: "gewitter", grund: "ohne Ort", von: 1, bis: 3 });
  ok(FB.alsLevel(d).stoerungen.length === 7, "Störung ohne Ort fällt weg");
  ok(
    FB.reiseOrte(d).includes("Waldau") && FB.reiseOrte(d).includes("Richtung Rom") && !FB.reiseOrte(d).includes("Waldau A"),
    "Reiseziele: Flughäfen und Orte, keine Gates"
  );
  const d2 = FB.fromText(FB.toText(d));
  ok(d2.reisende.length === 6 && d2.uhr === "7:00", "Als Text teilen und zurück, mit Reisenden");
}

console.log(bad ? bad + " Fehler" : "alles gut");
process.exit(bad ? 1 : 0);
