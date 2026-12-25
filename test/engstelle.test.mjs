/* «Engstellen»: beste Wartezeit stimmt, Fristen sind damit zu schaffen, und schlechte Abmachungen kosten spürbar mehr */
import assert from "node:assert";
import * as E from "../src/engine/welt.js";
import * as G from "../src/engine/engstelle.js";
import { ENGSTELLEN, levelText } from "../src/levels/engstellen.js";
import { loese } from "../tools/engstellen.mjs";

ENGSTELLEN.forEach((L, k) => {
  const W = E.parseWorld(levelText(k));
  assert.deepEqual(W.errors, []);
  const K = G.vorbereiten(W),
    r = loese(K, 5000);
  assert(r.n < 5000, "alles durchgespielt");
  assert.equal(r.best.w, L.beste, `${L.name}: beste Wartezeit`);
  const Z = G.spielen(K, (q, z, n) => r.best.pfad[n]).Z;
  W.vehicles.forEach((v, i) =>
    assert(G.puenktlich(K, Z, i), `${L.name}: ${v.person} kommt ${E.fmtTime(W.start + Z.fz[i].an)}, Frist ${E.fmtTime(v.deadline)}`)
  );
  assert.equal(Z.staus, 0);
  /* wahllos antippen */
  let a = 7,
    zu = 0,
    spaet = 0,
    sum = 0,
    gesperrt = 0;
  const N = 200;
  for (let m = 0; m < N; m++) {
    const q = G.spielen(K, f => (a = (a * 48271) % 2147483647) % f.wahl.length);
    if (q.fehler) {
      gesperrt++;
      continue;
    }
    sum += G.wartezeit(K, q.Z);
    if (q.Z.staus) zu++;
    if (!W.vehicles.every((v, i) => G.puenktlich(K, q.Z, i))) spaet++;
  }
  console.log(
    `${L.name}: beste ${r.best.w} Min. mit ${r.best.fragen} Fragen. Wahllos: im Schnitt ${(sum / (N - gesperrt)).toFixed(0)} Min., ${(zu / N) * 100} % mit Stau, ${(spaet / N) * 100} % jemand zu spät, ${(gesperrt / N) * 100} % ganz blockiert`
  );
  assert(sum / (N - gesperrt) > r.best.w * 1.5, "schlechte Abmachungen kosten mehr");
  assert(spaet / N > 0.4);
});
console.log("Engstellen: alles in Ordnung");
