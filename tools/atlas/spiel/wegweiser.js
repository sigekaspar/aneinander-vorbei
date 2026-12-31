/* Wegweiser: welcher Ort kommt als nächster, wenn man in eine Richtung weiterfährt. Ohne Bildschirm, damit prüfbar.
   r: Region aus karte.js, ORTE: { n, x, y, r }, W: Bahnhöfe und Häfen */
import * as F from "../../../src/landschaft/fahrt.js";
const ZEIT = [0, 1, 1.3, 1.6, 2.6, 2.6, 4], WEIT = 600, KEIN_ORT = /^(Ländte|Kieswerk|Flusshafen)/;
/* Wohin es über den Kartenrand hinaus geht (Stelle in Metern von der Ecke oben links, für oberland.bin) */
const RAND = {
  S: [[4638, -687, "Bern"], [5988, -12, "Bern"], [5888, -187, "Bern"], [1213, -637, "Belp"], [1938, -112, "Belp"], [8538, -712, "Konolfingen"], [10788, -37, "Konolfingen"], [23338, -412, "Signau"], [-37, 7863, "Riggisberg"], [-62, 7513, "Riggisberg"], [34013, 18363, "Brienz"], [35763, 19713, "Brienz"], [33988, 27113, "Grindelwald"], [32763, 31388, "Lauterbrunnen"], [13713, 31638, "Frutigen"], [13513, 31213, "Frutigen"], [17938, 31938, "Kiental"], [13, 24663, "Zweisimmen"]],
  G: [[5163, -1612, "Bern"], [1563, -412, "Belp"], [7863, 13, "Konolfingen"], [10563, 63, "Konolfingen"], [10963, -87, "Konolfingen"], [13538, 31213, "Frutigen"], [12963, 33663, "Frutigen"], [13, 24613, "Zweisimmen"]]
};
export function wegweiser(r, ORTE, W) {
  const { n, N, GL, KL, wass } = r, G = N.gegen, von = Array.from({ length: n }, (_, d) => r.zu(d)), ZIEL = { S: new Map(), G: new Map(), F: new Map() };
  /* Kosten eines Schritts, 0: kein Weg */
  const w = (i, d, art) => { const p = i * n + d; return art === "S" ? (GL[p] || KL[p] > 6 ? 0 : ZEIT[KL[p]]) : art === "G" ? (GL[p] ? 1 : 0) : wass(i, d) ? 1 : 0; };
  const setze = (art, x, y, name, weit) => { const a = r.nahes(x, y, art, weit); if (a && !ZIEL[art].has(a[0])) ZIEL[art].set(a[0], name); };
  for (const o of ORTE) if (o.r < 2) setze("S", o.x, o.y, o.n, 12); for (const [i, h] of r.HALT) if (h.x === "bahnhof") ZIEL.G.set(i, h.name.replace("Bahnhof ", "").replace(/ \(.*/, "")); for (const [x, y, name] of W.hafen) if (!KEIN_ORT.test(name)) setze("F", x, y, name, 12);
  for (const art of ["S", "G"]) for (const [x, y, name] of RAND[art]) setze(art, x, y, name, 6);
  const ACH = "SGF", dist = new Float32Array(N.W * N.H), erst = new Int8Array(N.W * N.H), marke = new Uint32Array(N.W * N.H), M = new Map(); let nr = 0;
  /* Vom Stück i aus: pro Richtung die nächsten zwei Orte, zu denen man wirklich so herum fährt. [[Name, Kosten], …] nach Richtung.
     Gesucht wird in kleinen Portionen (arbeite), damit nichts ruckelt; bis dahin ist die Antwort undefined */
  const warten = new Set(); let lauf = null;
  function* suche(key) {
    const i = Math.floor(key / 3), art = ACH[key % 3], e = Array(n).fill(null), H = [], offen = new Int32Array(n), viele = art === "F" ? 1 : 2; nr++;
    const rein = (v, j, d) => { offen[d]++; let c = H.length; H.push(null); while (c) { const o = (c - 1) >> 1; if (H[o][0] <= v) break; H[c] = H[o]; c = o; } H[c] = [v, j, d]; }, raus = () => { const o = H[0], l = H.pop(); if (H.length) { let c = 0; for (;;) { let d = 2 * c + 1; if (d >= H.length) break; if (d + 1 < H.length && H[d + 1][0] < H[d][0]) d++; if (H[d][0] >= l[0]) break; H[c] = H[d]; c = d; } H[c] = l; } return o; };
    marke[i] = nr; dist[i] = 0; erst[i] = -1; const schritt = (j, v, d) => { if (marke[j] === nr && dist[j] <= v + 0.01) return; marke[j] = nr; dist[j] = v; erst[j] = d; rein(v, j, d); };
    for (let d = 0; d < n; d++) { const k = w(i, d, art); if (k) schritt(N.nb(i, d), k, d); }
    for (let z = 1; H.length; z++) {
      if (!(z % 200)) yield; const [v, j, d] = raus(); offen[d]--; if (v > WEIT) break; if (v < dist[j] + 0.01 && erst[j] === d) {
        const z = ZIEL[art].get(j); if (z && (e[d] ||= []).length < viele) e[d].push([z, v]); if (N.drin(j)) for (let a = 0; a < n; a++) { const k = w(j, a, art); if (k) schritt(N.nb(j, a), v + k, d); }
      }
      if (!offen[d] && e.every((q, a) => (q && q.length >= viele) || !offen[a])) break;
    }
    M.set(key, e);
  }
  /* rechnet höchstens so lange weiter; true, solange noch etwas zu suchen ist */
  function arbeite(ms) { const bis = performance.now() + ms; do { if (!lauf) { const [k] = warten; if (k === undefined) return false; warten.delete(k); if (M.has(k)) continue; lauf = suche(k); } if (lauf.next().done) lauf = null; } while (performance.now() < bis); return !!lauf || warten.size > 0; }
  function rund(i, art) { const k = i * 3 + ACH.indexOf(art), e = M.get(k); if (!e) warten.add(k); return e; }
  const grad = (i, art) => { let c = 0; for (let d = 0; d < n; d++) if (w(i, d, art)) c++; return c; };
  /* Was kommt, wenn man das Stück i in Richtung d verlässt? Der Strecke nach bis zur nächsten Kreuzung, dort weiter nach den Regeln des Spiels.
     Liefert undefined, solange dafür noch gesucht wird */
  function liste(i, d, art) {
    const L = [], raus = () => (L.length ? L : null);
    for (let s = 0; s < 900; s++) {
      if (!w(i, d, art)) return raus(); const j = N.nb(i, d), ein = G(d), z = ZIEL[art].get(j); if (z && L.push([z, s]) > 2) return L; if (!N.drin(j)) return raus(); const c = grad(j, art); if (c < 2) return raus();
      if (c === 2) { for (let a = 0; a < n; a++) if (a !== ein && w(j, a, art)) { d = a; break; } i = j; continue; }
      const e = rund(j, art); if (!e) return undefined; const [q, y] = r.qr(j), k = q + "," + y, p = r.eins(q, y), darf = p ? F.ausfahrten({ n, teile: new Proxy({ [k]: p }, { get: (o, x) => o[x] || p }) }, k, r.zu(ein)) : null;
      for (let a = 0; a < n; a++) if (a !== ein && e[a] && (!darf || darf.includes(r.zu(a)))) for (const [z, v] of e[a]) L.push([z, v + s]); return L.sort((a, b) => a[1] - b[1]).length ? L : null;
    }
    return raus();
  }
  /* Führen beide Seiten zum selben Ort, gilt er für die kürzere; die andere zeigt den nächsten danach. Entschieden wird das an der
     Kreuzung davor, damit die ganze Strecke bis zur nächsten Kreuzung gleich angeschrieben ist */
  function nach(i, d, art) {
    if (!w(i, d, art)) return null;
    /* auf dem See führt jede Richtung überallhin: nur die kürzeste anschreiben */
    if (art === "F") { const e = rund(i, art); return e && (e[d] ? e[d][0][0] : null); }
    const schon = new Set(); let a = i, b = d; for (let s = 0; s < 900 && grad(a, art) === 2; s++) { const z = ZIEL[art].get(a); if (z) schon.add(z); let c = 0; while (c === b || !w(a, c, art)) c++; const j = N.nb(a, c); if (!N.drin(j)) break; a = j; b = G(c); if (a === i) break; } const z = ZIEL[art].get(a); if (z) schon.add(z);
    /* an der Kreuzung davor: Orte, zu denen es wirklich hier am schnellsten geht */
    if (grad(a, art) > 2) { const e = rund(a, art); if (!e) return undefined; const q = e[b] && e[b].find(q => !schon.has(q[0])); if (q) return q[0]; }
    const L = liste(a, b, art), Z = liste(N.nb(a, b), G(b), art); if (L === undefined || Z === undefined) return undefined; if (!L) return null; const F1 = L.filter(q => !schon.has(q[0])), q = F1.find(([z, v]) => !Z || !Z.some(q => q[0] === z && q[1] < v)) || F1[0]; if (q) return q[0]; const R = liste(i, d, art); return R && (R.find(q => !schon.has(q[0])) || R[0])[0];
  }
  const sofort = (i, d, art) => { let z; while ((z = nach(i, d, art)) === undefined) arbeite(1e9); return z; };
  return { nach, sofort, arbeite, w, ZIEL, /* Richtung im Spiel → Richtung im Netz */ netz: b => von.indexOf(b), artVon: (i, d) => (GL[i * n + d] ? "G" : KL[i * n + d] && KL[i * n + d] < 7 ? "S" : wass(i, d) ? "F" : ""), klasse: (i, d) => KL[i * n + d] };
}
