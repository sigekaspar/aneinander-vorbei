/* Levels für «Engstellen» suchen: zufällige Fahrzeuge auf der Karte, alle Strecken am Start und alle Abmachungen durchspielen.
   node tools/engstellen.mjs <Arten, z. B. Auto,Velo,Lastwagen> [Sekunden] [Startzahl] */
import * as G from "../src/engine/engstelle.js";
import { level } from "../src/levels/engstellen.js";

/* Kleinste verlorene Zeit über alle Strecken am Start und alle Abmachungen (ohne Umplanen unterwegs). Schranke: der Umweg allein. */
export function loese(K, max = 20000) {
  const wahlen = K.wege.reduce((a, w) => a.flatMap(x => w.map((q, k) => [...x, k])), [[]]),
    umweg = x => x.reduce((a, k, i) => a + K.wege[i][k].zeit - K.frei[i], 0);
  wahlen.sort((a, b) => umweg(a) - umweg(b));
  let best = null,
    n = 0;
  for (const x of wahlen) {
    if (best && umweg(x) >= best.w) break;
    const tiefe = (Z, pfad) => {
      if (n > max || pfad.length > 14) return;
      const r = G.bisFrage(K, Z);
      if (!r.frage) {
        n++;
        const w = G.verloren(K, Z);
        if (!r.fehler && (!best || w < best.w)) best = { w, start: x, pfad, an: Z.fz.map(f => f.an), staus: Z.staus };
        return;
      }
      if (
        best &&
        G.verloren(K, { fz: Z.fz.map((f, i) => ({ ...f, an: f.an ?? Z.t + G.punkte(K.wege[i][f.v], f.s).length - 1 })) }) >= best.w
      )
        return;
      r.frage.wahl.forEach((w, k) => {
        const Y = G.kopie(Z);
        G.abmachen(K, Y, w, r.frage.art);
        tiefe(Y, [...pfad, k]);
      });
    };
    tiefe(G.neu(K, x), []);
  }
  return { best, n };
}
/* Wahllos spielen: Mittel der verlorenen Zeit, wenn alle mit start losfahren (null = auch zufällig) */
export function wahllos(K, start, N = 60) {
  let a = 7;
  const z = m => (a = (a * 48271) % 2147483647) % m,
    werte = [];
  for (let k = 0; k < N; k++) {
    const r = G.spielen(K, f => z(f.wahl.length), G.neu(K, start || K.wege.map(w => z(w.length))));
    werte.push({ w: r.fehler ? 60 : G.verloren(K, r.Z), stau: r.Z.staus, fehler: r.fehler, fragen: r.fragen });
  }
  const m = f => werte.reduce((s, q) => s + f(q), 0) / N;
  return {
    w: m(q => q.w),
    stau: m(q => (q.stau ? 1 : 0)),
    fehler: m(q => (q.fehler ? 1 : 0)),
    fragen: m(q => q.fragen),
    min: Math.min(...werte.map(q => q.w))
  };
}
if (process.argv[1].endsWith("engstellen.mjs")) {
  const arten = (process.argv[2] || "Auto,Velo,Lastwagen").split(","),
    sek = +(process.argv[3] || 30);
  let a = +(process.argv[4] || 1) * 7919 + 13;
  const R = m => Math.floor(((a = (a * 48271) % 2147483647) / 2147483647) * m),
    orte = ["Schulhaus", "Mühle", "Spital", "Hof", "Post", "Kirche", "Werft", "Bäckerei", "Gärtnerei", "Bahnhof"],
    links = 4,
    treffer = [],
    ende = Date.now() + sek * 1000;
  let vers = 0;
  while (Date.now() < ende) {
    vers++;
    const von = new Set(),
      fz = arten.map((art, i) => {
        const hin = i % 2 === 0,
          p = () => (hin ? orte[R(links)] : orte[links + R(6)]),
          q = () => (hin ? orte[links + R(6)] : orte[R(links)]);
        let s = p();
        for (let g = 0; von.has(s) && g < 20; g++) s = p();
        von.add(s);
        return [art, "P" + i, s, q()];
      });
    if (von.size < arten.length) continue;
    const K = G.vorbereiten(level(fz));
    if (K.W.errors.length) continue;
    const kurz = wahllos(
      K,
      K.wege.map(() => 0),
      16
    );
    if (kurz.w < 4 || kurz.fragen < 1) continue;
    const schnell = wahllos(
      K,
      K.wege.map((w, i) => w.findIndex(q => q.zeit === K.frei[i])),
      16
    );
    const r = loese(K, 3000);
    if (!r.best || r.best.staus) continue;
    const anders = r.best.start.filter((k, i) => k).length;
    treffer.push({
      fz,
      r,
      kurz,
      schnell,
      note:
        Math.min(12, (kurz.w + schnell.w) / 2 - r.best.w) +
        Math.min(4, r.best.pfad.length) * 4 +
        Math.min(2, anders) * 3 -
        Math.max(0, r.best.w - 8) -
        (kurz.fehler + schnell.fehler) * 12
    });
  }
  treffer.sort((x, y) => y.note - x.note);
  console.log(vers, "Versuche");
  treffer.slice(0, 5).forEach(t => {
    const f = q => `${q.w.toFixed(0)} (min ${q.min}, Stau ${(q.stau * 100).toFixed(0)} %, Fehler ${(q.fehler * 100).toFixed(0)} %)`;
    console.log(
      `beste ${t.r.best.w} · Start ${t.r.best.start} · Pfad ${t.r.best.pfad} · an ${t.r.best.an} · alle kürzester Weg: ${f(t.kurz)} · alle schnellster: ${f(t.schnell)}\n   ${t.fz.map(q => q.join(" ")).join(" | ")}`
    );
  });
}
