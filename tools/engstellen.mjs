/* Levels für «Engstellen» suchen: Zufällige Fahrzeuge auf derselben Karte, alle Abmachungen durchspielen, die beste merken.
   node tools/engstellen.mjs <Anzahl Fahrzeuge> [Versuche] [Startzahl]   gibt gute Zusammenstellungen mit Fristen aus */
import * as E from "../src/engine/welt.js";
import * as G from "../src/engine/engstelle.js";
import { KARTE } from "../src/levels/engstellen.js";

const [anz = 4, versuche = 200, start = 1] = process.argv.slice(2).map(Number);
let a = start * 7919 + 13;
const R = () => (a = (a * 48271) % 2147483647) / 2147483647,
  aus = L => L[Math.floor(R() * L.length)];
/* Alle Abmachungen durchspielen (Tiefensuche) */
export function loese(K, max = 3000) {
  const alle = [];
  let best = null,
    n = 0;
  const tiefe = (Z, pfad) => {
    if (n > max || pfad.length > 25) return;
    const r = G.bisFrage(K, Z);
    if (!r.frage) {
      n++;
      const w = r.fehler ? 99 : G.wartezeit(K, Z);
      alle.push([w, Z.staus, r.fehler]);
      if (!r.fehler && (!best || w < best.w)) best = { w, pfad, an: Z.fz.map(f => f.an), staus: Z.staus, fragen: pfad.length };
      return;
    }
    r.frage.wahl.forEach((w, k) => {
      const Y = G.kopie(Z);
      G.abmachen(K, Y, w, r.frage.art);
      tiefe(Y, [...pfad, k]);
    });
  };
  tiefe(G.neu(K), []);
  return { best, alle, n };
}
if (process.argv[1].endsWith("engstellen.mjs")) {
  const ORTE = { l: ["Bäckerei", "Schulhaus"], o: ["Kirche"], r: ["Werft", "Gärtnerei"], u: ["Post"], m: ["Spital", "Mühle"] },
    ART = ["Auto", "Lastwagen", "Velo", "Auto", "Lastwagen", "Kleinbus"],
    treffer = [];
  for (let v = 0; v < versuche; v++) {
    const fz = [],
      belegt = new Set();
    for (let g = 0; fz.length < anz && g < 60; g++) {
      const hin = fz.length % 2 === 0,
        z = hin ? "loru m".replace(" ", "") : "muorl".replace("uor", "uro"),
        i = Math.floor(R() * 3),
        j = Math.min(4, i + 2 + Math.floor(R() * 3)),
        von = aus(ORTE[z[i]]),
        nach = aus(ORTE[z[j]]);
      if (belegt.has(von)) continue;
      belegt.add(von);
      fz.push([aus(ART), von, nach]);
    }
    if (fz.length < anz) continue;
    const text = KARTE + fz.map(([t, x, y], k) => `fahrzeug: ${t} | P${k} | ${x} → ${y} | 9:00 | x`).join("\n"),
      W = E.parseWorld(text);
    if (W.errors.length) continue;
    const K = G.vorbereiten(W);
    let ueber = false;
    for (let i = 0; i < K.n; i++) for (let j = 0; j < i; j++) if (K.beruehrt(i, K.beginn(i), j, K.beginn(j))) ueber = true;
    if (ueber) continue;
    const r = loese(K, 600);
    if (!r.best) continue;
    const w = r.alle
        .filter(q => !q[2])
        .map(q => q[0])
        .sort((x, y) => x - y),
      gut = w.filter(x => x <= r.best.w + 1).length / w.length;
    treffer.push({
      fz,
      best: r.best,
      median: w[w.length >> 1],
      gut,
      n: r.n,
      fehler: r.alle.filter(q => q[2]).length,
      stau: r.alle.filter(q => q[1]).length / r.alle.length
    });
  }
  /* gut: ohne Stau lösbar, mehrere echte Fragen, wenige gute Wege, aber keine Sackgassen */
  const note = t =>
    (t.best.staus ? -50 : 0) -
    t.fehler * 3 +
    Math.min(5, t.best.fragen) * 8 -
    t.gut * 60 +
    Math.min(20, t.median - t.best.w) -
    Math.max(0, t.best.w - 12) * 2 +
    new Set(t.best.pfad).size * 5;
  treffer.sort((x, y) => note(y) - note(x));
  treffer
    .slice(0, 4)
    .forEach(t =>
      console.log(
        `beste ${t.best.w} Min. (${t.best.fragen} Fragen, ${t.best.staus} Stau) · Mitte ${t.median} · gut ${(t.gut * 100).toFixed(0)} % von ${t.n} · Stau ${(t.stau * 100).toFixed(0)} % · Fehler ${t.fehler}\n   ${t.fz.map((f, k) => f.join(" ") + " an " + t.best.an[k]).join(" | ")}  pfad ${t.best.pfad}`
      )
    );
}
