/* Zug, Schiff und Flug in 3D: gemeinsamer Anschluss an die 3D-Welt (src/welt3d.js).
   X ist die Brücke zum Spielzustand der Spielart: art ("bahn" | "schiff" | "flug"), E (Motor), NET, L, N, g,
   plan(i), anim ({ vor, sp, t0, dur } während einer Runde), finished, ev (Ereignisse der letzten Runde), lvl, fz() (Fahrzeuge),
   col(i), tue(code) (Signal, Weiche, Schleuse …) und wahlweise taten(i) (Knöpfe zum Fahrzeug).
   Früher gab es hier kein Cockpit; ohne WebGL 2 bleibt es darum bei der Draufsicht (nur3d). */
import { createCockpit } from "../welt3d.js";
import * as CHAT from "../chat.js";

export function makeMotorCockpit(X) {
  return createCockpit({
    nur3d: true,
    art3d: X.art,
    quelle3d: () => X,
    tue: c => X.tue(c),
    taten: X.taten,
    /* «Neu starten» baut im Spiel ein neues, aber gleiches Netz: Die 3D-Welt bleibt dann stehen */
    schluessel3d: () => netzText(X.N),
    ready: () => !!(X.L && X.N && X.g && X.N.level === X.L && X.g.S.length === X.fz().length && document.getElementById("card0")),
    key: () => "0|" + X.lvl,
    vehs: () => X.fz().map(f => ({ person: f.id, to: f.ziel || "" })),
    info: i => ({ person: X.fz()[i].id, to: X.fz()[i].ziel || "", color: X.col(i) }),
    mine: () =>
      X.fz()
        .map((f, i) => i)
        .filter(i => (X.NET.mode === "player" ? X.NET.assign[i] === X.NET.id : true)),
    netMode: () => X.NET.mode,
    gone: i => !!X.g.S[i].done,
    arrived: i => !!X.g.S[i].done,
    movable: i => !X.g.S[i].done && X.NET.canCtl(i),
    plan: i => X.plan(i) || 0,
    allowed: i => ({ list: X.E.allowed(X.N, X.g, i) }),
    round: () => X.g.round,
    anim: () => !!X.anim,
    finished: () => !!X.finished,
    chat(i, t) {
      CHAT.sayFrom(i, t);
      X.NET.chat(i, t);
    }
  });
}
/* Dauer einer Runde: In 3D braucht die Fahrt etwas mehr Zeit als auf der Karte, sonst rucken kurze Wege */
export const taktDauer = (ck, bilder, ms) =>
  ck && ck.view() !== "draufsicht" && bilder ? Math.max(ms, Math.round(1300 / bilder)) : ms;

const texte = new WeakMap();
function netzText(N) {
  if (!texte.has(N)) {
    const L = N.level;
    texte.set(N, JSON.stringify([L.name, L.tracks, L.wege, L.knoten, L.trains, L.schiffe, L.flugzeuge, L.stoerungen, L.deco]));
  }
  return texte.get(N);
}
