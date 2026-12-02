/* Gesamtmodus: Bahnwelt + Wabenwelt.
   Die Bahnwelt (Netz, Stellwerk, Züge) fährt wie immer. Ein Gleis des Netzes führt durch die Stadt («stadt»):
   1 Bahnfeld = 1 Wabe = 5 Felder der Wabenwelt. Steht ein Zug auf diesem Gleis, fährt er in der Wabenwelt auf den Schienen,
   schliesst die Schranken und kann mit Autos zusammenstossen. Die Lage pro Runde kommt aus dem Schritt der Bahnwelt.
   Für jeden Bahnzug gibt es in der Stadt zwei Züge (hin: Gleis-Anfang a → Ende b, her: b → a); jeweils einer ist sichtbar. */

export const FELDER_PRO_WABE = 5;

/* Wo ist die Spitze von Zug s auf dem Stadtgleis? { dir: "ab" | "ba", p } (p = Bahnfelder ab der Einfahrt, auch über die Ausfahrt hinaus) */
export function stadtPos(N, s, gleis) {
  const T = N.T[gleis];
  if (!T) return null;
  const n = T.length,
    idx = s.cells.map(c => T.indexOf(c));
  const j0 = idx.findIndex(k => k >= 0);
  if (j0 < 0) return null;
  let dir = null;
  for (let j = j0; j + 1 < idx.length && idx[j + 1] >= 0; j++) {
    dir = idx[j] > idx[j + 1] ? "ab" : "ba";
    break;
  }
  if (!dir) {
    if (j0 > 0) dir = idx[j0] === n - 1 ? "ab" : "ba";
    else {
      const pk = T.indexOf(s.prev);
      if (pk >= 0) dir = idx[0] > pk ? "ab" : "ba";
      else dir = idx[0] === 0 ? "ab" : "ba";
    }
  }
  let p = (dir === "ab" ? idx[j0] + 1 : n - idx[j0]) + j0;
  if (s.h && s.cells.length > 1) p -= 0.5;
  return { dir, p };
}

/* Lage der Stadtzüge für eine Runde: g0 vorher, g1 nachher (aus B.step), v[i] = gefahrene Felder */
export function stadtLage(N, gleis, g0, g1, v) {
  return g0.S.map((s0, i) => {
    const a = stadtPos(N, s0, gleis),
      b = stadtPos(N, g1.S[i], gleis);
    if (!a && !b) return null;
    const dir = (b || a).dir;
    const pa = a && a.dir === dir ? a.p : (b ? b.p : 0) - (v[i] || 0),
      pb = b && b.dir === dir ? b.p : pa + (v[i] || 0);
    return { dir, a: pa * FELDER_PRO_WABE, b: pb * FELDER_PRO_WABE };
  });
}

/* Stadtzüge der Wabenwelt an die Bahn hängen. lage: aus stadtLage (oder Stillstand), Wd.trains = [hin0, her0, hin1, her1 …] */
export function koppeln(Wd, lage, len) {
  (Wd.trains || []).forEach((tr, k) => {
    const i = k >> 1,
      dir = k % 2 ? "ba" : "ab",
      q = lage[i];
    tr.L = (len[i] || 1) * 150;
    tr.ext = () => {
      if (!q || q.dir !== dir) return { a: tr.sIn - 12, sp: 0, on: false };
      /* s = sIn ist die Kante, an der das Gleis in die Stadt kommt */
      const a = tr.sIn + q.a,
        b = tr.sIn + q.b;
      return { a, sp: b - a, on: Math.max(a, b) > tr.sIn && Math.min(a, b) - tr.L / 30 < tr.sOut };
    };
  });
}
/* Stillstand (zwischen den Runden, Anzeige): Lage aus dem jetzigen Stand */
export function stand(N, gleis, g) {
  return g.S.map(s => {
    const p = stadtPos(N, s, gleis);
    return p && { dir: p.dir, a: p.p * FELDER_PRO_WABE, b: p.p * FELDER_PRO_WABE };
  });
}
