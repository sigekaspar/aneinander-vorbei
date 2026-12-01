/* Tipp für die Wabenwelt: rechnet im Hintergrund eine Lösung ab dem aktuellen Spielstand. */
import * as W from "./engine/wabe.js";
import { strahl } from "./engine/waben-loeser.js";
self.onmessage = e => {
  const { txt, S, round, regel, regelB } = e.data;
  const L = W.parseWorld(txt);
  L.regelB = regelB;
  let b = strahl(L, S, round, { K: 30, maxR: 40, samp: 500, regel, bis: 12000 });
  if (!b.rounds && !b.best) b = strahl(L, S, round, { K: 30, maxR: 40, samp: 500, regel, frist: false, bis: 12000 });
  const first = b.path ? b.path[0] : b.best ? b.best.path[0] : null;
  self.postMessage({ ok: !!first, rounds: b.rounds, spaet: !!b.spaet, first, n: b.path ? b.path.length : null });
};
