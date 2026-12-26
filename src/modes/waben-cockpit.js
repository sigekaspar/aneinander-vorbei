/* Strasse · Wabe in 3D: Anschluss an die 3D-Welt (src/welt3d.js). X: Brücke zum Spielzustand von waben.js.
   Die Wabenwelt hatte früher kein Cockpit; ohne WebGL 2 bleibt es darum bei der Draufsicht (nur3d). */
import { createCockpit } from "../welt3d.js";
import * as CHAT from "../chat.js";

export function makeWabenCockpit(X) {
  const V = () => X.Wd.vehicles;
  return createCockpit({
    nur3d: true,
    art3d: "waben",
    quelle3d: () => X,
    schluessel3d() {
      const W = X.Wd;
      return JSON.stringify([
        W.name,
        Object.values(W.tiles).map(t => ({ ...t, stop: undefined })),
        W.places,
        W.blocks,
        W.dyn,
        V().map(v => [v.key, v.pi, v.person, W.jobs ? 0 : v.goal]),
        (W.traffic || []).length
      ]);
    },
    ready: () => !!(X.Wd && !X.Wd.errors.length && X.S && X.plan && V().length && document.getElementById("card0")),
    key: () => "0|" + X.lvl,
    vehs: V,
    info: i => {
      const v = V()[i];
      return { key: v.key, L: v.L, W: v.W, person: v.person, label: v.label, from: v.from, to: v.to, color: X.col(i) };
    },
    mine: () =>
      V()
        .map((v, i) => i)
        .filter(i => (X.NET.mode === "player" ? X.NET.assign[i] === X.NET.id : true)),
    netMode: () => X.NET.mode,
    gone: i => !!X.S[i].gone,
    arrived: i => !!X.S[i].arrived,
    movable: i => !X.S[i].gone && X.NET.canCtl(i),
    plan: i => X.plan[i] || 0,
    allowed: i => X.E.allowed(X.Wd, V()[i], X.S[i], true),
    round: () => X.round,
    anim: () => !!X.anim,
    finished: () => !!X.finished,
    chat(i, t) {
      CHAT.sayFrom(i, t);
      X.NET.chat(i, t);
    }
  });
}
