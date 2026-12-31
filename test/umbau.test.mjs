/* Mitten im Spiel umbauen (src/landschaft/umbau.js): Wer nicht betroffen ist, bleibt genau stehen, niemand berührt sich, niemand geht still verloren */
import assert from "node:assert";
import * as R from "../src/landschaft/regeln.js";
import * as F from "../src/landschaft/fahrt.js";
import * as G from "../src/landschaft/gehen.js";
import * as V from "../src/landschaft/verkehr.js";
import * as Anl from "../src/landschaft/anlagen.js";
import { istNetz } from "../src/landschaft/teile.js";
import { BEISPIEL } from "../src/landschaft/beispiel.js";
import { uebertrage } from "../src/landschaft/umbau.js";
const kopie = x => JSON.parse(JSON.stringify(x)),
  z = R.zufall(+process.argv[2] || 5),
  wahl = l => l[Math.floor(z() * l.length)],
  alles = { arten: new Set(), welt: "", form: "", x: "", ort: false },
  passt = S =>
    Object.values(S.teile).every(p =>
      R.nachbarn(S, p.q, p.r).every((k, i) => {
        const e = R.kante(S.n, p.t, p.rot, i);
        return !k || k === e || (!istNetz(k) && !istNetz(e));
      })
    ),
  pruefe = S => {
    F.pruefeFz(S);
    G.pruefeLeute(S, G.gehnetz(S));
    Anl.pruefe(S);
  },
  alle = S => [...S.fz, ...S.leute],
  neu = form => {
    const S = { ...kopie(BEISPIEL[form]), grau: 2 };
    S.fz ||= [];
    S.leute ||= [];
    pruefe(S);
    return S;
  },
  beginne = A => {
    const Z = F.lauf(A);
    Z.leute = G.stand(A.leute);
    V.dazu(A, Z, z);
    Anl.start(A, Z);
    return Z;
  };
function fahre(A, Z, minuten) {
  const K = G.gehnetz(A),
    rest = F.restMerker(A);
  while (minuten--) {
    for (const v of Z.fz) {
      if (v.an !== null || v.grau) continue;
      const X = F.abzweigung(A, v);
      if (X) F.waehle(A, v, X, wahl(X.wahl));
      v.w = F.GAS;
    }
    const E = V.minute(A, K, Z, rest);
    G.minuteVorbei(A.n, E.Z.leute, A.leute, E.Z.t);
    Anl.anschluss(E.Z);
    Z = E.Z;
  }
  return Z;
}
function baueUm(S) {
  const [q, r] = wahl(Object.keys(S.teile)).split(",").map(Number),
    vorher = kopie(S);
  if (z() < 0.5 && Object.keys(S.teile).length > 3) {
    delete S.teile[R.key(q, r)];
    if (S.form === "strecke") R.schliesse(S, q);
  } else {
    const g = wahl(R.vorschlaege(S, q, r, alles).liste);
    if (g) R.setze(S, q, r, g.t, g.rots[0]);
  }
  return passt(S) ? S : vorher;
}
const zahl = { umbauten: 0, neu: 0, weg: 0, ohne: 0 };
for (const form of ["strecke", "kachel", "waben"])
  for (let lauf = 0; lauf < 8; lauf++) {
    let S = neu(form),
      A = kopie(S),
      Z = beginne(A);
    for (let runde = 0; runde < 4; runde++) {
      Z = fahre(A, Z, 3);
      const S0 = kopie(A),
        o0 = uebertrage(S0, G.gehnetz(S0), kopie(A), kopie(Z));
      assert.deepEqual([o0.neu, o0.weg, o0.ohne, o0.Z.t], [[], [], [], Z.t], form + ": ohne Umbau ändert nichts");
      for (const v of o0.Z.fz) {
        const w = Z.fz.find(x => x.nr === v.nr);
        if (v.grau || v.an !== null) continue;
        const a = F.koerper(S0, v)[0],
          b = F.koerper(A, w)[0];
        assert(Math.hypot(a.x - b.x, a.y - b.y) < 0.01, form + ": Fahrzeug bleibt stehen");
      }
      o0.Z.leute.forEach((p, i) => assert.deepEqual([p.x, p.y, p.zug], [Z.leute[i].x, Z.leute[i].y, Z.leute[i].zug]));
      for (let i = 0; i < 3; i++) S = baueUm(S);
      const vor = alle(S).map(x => x.nr);
      pruefe(S);
      const verloren = new Set(vor.filter(nr => !alle(S).some(x => x.nr === nr))),
        B = kopie(S),
        unterwegs = [...Z.fz.filter(v => !v.grau), ...Z.leute].filter(x => x.an === null).map(x => x.nr),
        o = uebertrage(B, G.gehnetz(B), A, Z, verloren);
      zahl.umbauten++;
      for (const k of ["neu", "weg", "ohne"]) zahl[k] += o[k].length;
      B.fz.forEach((x, i) => assert.equal(o.Z.fz[i].nr, x.nr));
      B.leute.forEach((x, i) => assert.equal(o.Z.leute[i].nr, x.nr));
      const fehlen = unterwegs.filter(nr => !alle(B).some(x => x.nr === nr)).length;
      assert(fehlen <= o.weg.length + o.ohne.length, form + ": Wer nicht mehr dabei ist, wird genannt");
      const K = o.Z.fz.filter(v => v.an === null).map(v => F.koerper(B, v));
      K.forEach((a, i) => {
        for (const b of a) assert(Number.isFinite(b.x) && b.seg.every(k => B.teile[k]), form + ": steht auf einem Stück");
        for (const c of K.slice(0, i)) assert(!F.beruehrt(B, a, c), form + ": niemand berührt sich");
      });
      A = B;
      Z = o.Z;
    }
  }
/* Strecke: vor dem Auto einfügen und hinter ihm wegnehmen, es rückt mit seinem Abschnitt */
{
  const S = neu("strecke"),
    A = kopie(S),
    Z = fahre(A, beginne(A), 2),
    i = Z.fz.findIndex(v => !v.grau && v.an === null),
    k = Z.fz[i].weg[F.segBei(A, Z.fz[i], Z.fz[i].f)].k,
    q = parseInt(k),
    ende = Math.max(...Object.keys(S.teile).map(x => parseInt(x)));
  R.verschiebe(S, 0, 1); // vorne kommt ein Abschnitt dazu
  const g = R.vorschlaege(S, 0, 0, alles).liste[0];
  R.setze(S, 0, 0, g.t, g.rots[0]);
  pruefe(S);
  const o = uebertrage(S, G.gehnetz(S), A, Z),
    v = o.Z.fz.find(x => x.nr === Z.fz[i].nr),
    a = F.koerper(S, v)[0],
    b = F.koerper(A, Z.fz[i])[0];
  assert.equal(Math.max(...Object.keys(S.teile).map(x => parseInt(x))), ende + 1);
  assert.equal(v.weg[F.segBei(S, v, v.f)].k, q + 1 + ",0");
  assert(Math.abs(a.x - b.x - 150) < 0.01 && Math.abs(a.y - b.y) < 0.01, "Strecke: rückt genau einen Abschnitt");
}
assert(zahl.umbauten === 96);
console.log("Umbauen im Spiel: alles gut", zahl);
