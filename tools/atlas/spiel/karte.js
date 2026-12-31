/* Macht aus der echten Karte (thun-spiez.bin und das fertige Kachelnetz) Karten im Format des Spiels (src/landschaft/spiel.js).
   Das Spiel zeichnet und spielt sie danach selbst: Hier gibt es keine eigene Grafik und keine eigenen Regeln.
   Buchstaben der Kanten: src/landschaft/teile.js. Ohne Bildschirm, damit prüfbar. */
import { SONDER, netze, istNetz } from "../../../src/landschaft/teile.js";
const STRASSE = ["a", "h", "s", "q", "e", "k", "n"], /* Klasse 0 bis 6 der Karte */
  WASSER = 1, WALD = 2, HAUS = 4;
const hash = (i, k) => { let h = Math.imul(i + 1, 2654435761) ^ Math.imul(k + 7, 1597334677); h = Math.imul(h ^ (h >>> 15), 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

/* KERN aus kern.js, D gelesene Region, W = { wasser, hafen, schleuse, flug, bahnhof } aus thun-spiez-welten.json */
export function region(KERN, D, W, wabe, m = 25) {
  const R = KERN.raster(wabe), N = KERN.netz(D, R, m, (m > 20 ? 0 : 2) + (wabe ? 1 : 0)), n = R.n, Z = N.W * N.H, f = 150 / m;
  /* Schifffahrtswege wie im Atlas zu Wasser machen */
  const I = new Set();
  W.wasser.forEach(([, p], i) => { const e = { nr: 1e6 + i, k: 7, eb: [], p, nass: 1, len: 0 }; for (let j = 2; j < p.length; j += 2) e.len += Math.hypot(p[j] - p[j - 2], p[j + 1] - p[j - 1]); KERN.weg(R, f, e).K.forEach(k => I.add(N.ix(k))); });
  KERN.kanal(D, R, [...I]);
  const zu = wabe ? d => (d + 5) % 6 : d => (d + 3) % 4, /* Richtung im Spiel: 0 = rechts, im Uhrzeigersinn */
    G = N.gegen, bo = N.boden, KL = new Uint8Array(Z * n), GL = new Uint8Array(Z * n), NAME = new Map(), TIEF = new Uint8Array(Z);
  D.L.forEach(e => {
    const w = N.weg.get(e.nr); if (!w) return;
    for (let j = 0; j < w.K.length; j++) {
      const i = w.K[j]; if (w.E && w.E[j] < 0) TIEF[i] = 1; if (e.k < 7 && e.n) { const a = NAME.get(i); if (!a || a[0] > e.k) NAME.set(i, [e.k, D.namen[e.n]]); }
      if (!j) continue; const v = w.K[j - 1], d = N.richtung(v, i); if (d < 0) continue;
      for (const [q, x] of [[v, d], [i, G(d)]]) { const p = q * n + x; if (e.k === 7) GL[p] = Math.max(GL[p], w.N ? w.N[j] : 1); else if (!KL[p] || KL[p] > e.k + 1) KL[p] = e.k + 1; }
    }
  });
  const ohne = (A, i, d) => { A[i * n + d] = 0; A[N.nb(i, d) * n + G(d)] = 0; }, arme = (A, i) => { const L = []; for (let d = 0; d < n; d++) if (A[i * n + d]) L.push(d); return L; }, grad = L => L.length === 2 && L[1] - L[0] === n / 2, drin = i => N.drin(i);
  /* Gleis und Strasse in derselben Richtung auf derselben Kachel: Das Gleis bleibt */
  for (let i = 0; i < Z; i++) if (drin(i)) for (let d = 0; d < n; d++) if (GL[i * n + d] && KL[i * n + d]) ohne(KL, i, d);
  /* Wo sich Strasse und Gleis nicht gerade kreuzen, endet die Strasse vor dem Gleis (Strassen, die nur anstossen, fallen dort weg) */
  for (let i = 0; i < Z; i++) if (drin(i)) { const g = arme(GL, i), s = arme(KL, i); if (g.length && s.length && !(grad(g) && grad(s))) s.forEach(d => ohne(KL, i, d)); }
  /* Kurze Stummel ohne Fortsetzung wegnehmen: ein Ende direkt neben einer Kreuzung */
  for (let i = 0; i < Z; i++) if (drin(i)) { const s = arme(KL, i); if (s.length === 1 && !arme(GL, i).length && arme(KL, N.nb(i, s[0])).length > 2) ohne(KL, i, s[0]); }
  /* Wasser: Kachel mit Strasse oder Gleis darin ist nur dann nass, wenn ein gerader Übergang quer dazu möglich ist */
  const nass = new Uint8Array(Z), quer = new Int8Array(Z).fill(-1);
  for (let i = 0; i < Z; i++) if (bo[i] === WASSER && drin(i)) nass[i] = 1;
  for (let i = 0; i < Z; i++) if (nass[i]) {
    const s = arme(KL, i), g = arme(GL, i), L = s.length ? s : g; if (!s.length && !g.length) continue; nass[i] = 0;
    if ((s.length && g.length) || !grad(L)) continue; for (let d = 0; d < n / 2; d++) if (!L.includes(d) && bo[N.nb(i, d)] === WASSER && bo[N.nb(i, G(d))] === WASSER) { quer[i] = d; }
  }
  for (let i = 0; i < Z; i++) if (quer[i] >= 0) { const d = quer[i], a = N.nb(i, d), b = N.nb(i, G(d)), geht = q => nass[q] || quer[q] === d || quer[q] === G(d); if (!geht(a) || !geht(b)) quer[i] = -1; }
  const wass = (i, d) => { const j = N.nb(i, d); if (quer[i] >= 0) return (d === quer[i] || G(d) === quer[i]) && (nass[j] || quer[j] === quer[i]) ? "f" : 0; if (!nass[i]) return 0; if (quer[j] >= 0) return d === quer[j] || G(d) === quer[j] ? "f" : 0; return nass[j] ? "o" : 0; };
  /* schmale Rinne: Fluss; wo das Wasser mindestens zwei Stücke breit ist: See */
  const nw = new Uint8Array(Z), breit = new Uint8Array(Z); for (let i = 0; i < Z; i++) if (drin(i) && nass[i]) for (let d = 0; d < n; d++) if (wass(i, d)) { nw[i]++; const a = N.nb(i, d), c = N.nb(i, (d + 1) % n); if (nass[a] && nass[c] && (wabe || nass[N.nb(a, (d + 1) % n)])) breit[i] = 1; }
  const schmal = i => !breit[i];
  /* Häuserdichte für Dorf oder Stadt */
  const dicht = new Uint8Array(Z); D.H.forEach(h => { const i = N.bei(h[0], h[1]); if (dicht[i] < 255) dicht[i]++; });
  const land = i => (bo[i] === HAUS ? (nah(i) >= 8 ? "t" : "d") : bo[i] === WALD ? "w" : bo[i] === 3 ? "u" : bo[i] === WASSER ? "u" : dicht[i] ? "d" : "m"), nah = i => { let s = dicht[i]; for (let d = 0; d < n; d++) s += dicht[N.nb(i, d)] || 0; return s; };
  const RANG = "tdwum", rand = (i, d) => { const a = land(i), b = land(N.nb(i, d)); return a === b ? a : RANG[Math.max(RANG.indexOf(a), RANG.indexOf(b))]; };
  const xy = i => [N.mx(i) / f, N.my(i) / f], sz = i => [(i % N.W) - N.RX, Math.floor(i / N.W) - N.RA], qr = i => { const [s, z] = sz(i); return wabe ? [s - (z - (z & 1)) / 2, z] : [s, z]; };
  const kanten = i => { const e = Array(n); for (let d = 0; d < n; d++) { const p = i * n + d, w = wass(i, d); e[zu(d)] = GL[p] ? (GL[p] > 1 ? "z" : "g") : KL[p] ? STRASSE[KL[p] - 1] : w ? (w === "o" && (schmal(i) || schmal(N.nb(i, d))) ? "f" : w) : rand(i, d); } return e; };

  /* Bahnhöfe und Häfen: das nächste passende Stück */
  const HALT = new Map(), such = (x, y, ok, weit = 6) => { let b = null, bd = 1e9; const i0 = N.bei(x, y); for (let dz = -weit; dz <= weit; dz++) for (let ds = -weit; ds <= weit; ds++) { const i = i0 + dz * N.W + ds; if (!drin(i) || !ok(i)) continue; const [u, v] = xy(i), d = Math.hypot(u - x, v - y); if (d < bd) { bd = d; b = i; } } return b; };
  W.bahnhof.forEach(([x, y, name]) => { if (!name) return; const i = such(x, y, i => grad(arme(GL, i)) && !arme(KL, i).length && !HALT.has(i)); if (i !== null) HALT.set(i, { x: "bahnhof", name: "Bahnhof " + name }); });
  W.schleuse.forEach(([x, y, name]) => { const i = such(x, y, i => nass[i] && quer[i] < 0 && nw[i] === 2 && SONDER.schleuse.ok(netze(kanten(i)), kanten(i))); if (i !== null) HALT.set(i, { x: "schleuse", name }); });

  /* Ein Stück im Format des Spiels. s: kleiner Zufallswert, damit gleiche Stücke nur einmal gezeichnet werden müssen */
  function stueck(i) {
    const e = kanten(i), N1 = netze(e), t = { e, s: Math.floor(hash(i, 1) * 5) }, S = N1.S, h = hash(i, 2), stadt = "dt".includes(land(i)), H = HALT.get(i), geht = x => SONDER[x].ok(N1, e); let orte = null, r = 0;
    if (H && geht(H.x)) { t.x = H.x; orte = [H.name]; }
    else if (N1.G && N1.G.weg.length === 3 && n === 4) t.x = h < 0.5 ? "wr" : "wl";
    else if (N.kreisel.has(i) && S && geht("kreisel")) t.x = "kreisel";
    else if (S && S.weg.length === 1 && geht("parkplatz") && h < 0.3) t.x = "parkplatz";
    else if (S && S.gerade && TIEF[i] && geht("tunnelS")) t.x = "tunnelS";
    else if (S && S.gerade) {
      const k = e[S.weg[0]], W1 = "qe".includes(k) ? [["ausweich", 0.16], ["parkiert", 0.24], ["bank", 0.29], ["zebra", 0.34], ["eng", 0.37], ["bauT", 0.39]] : "sh".includes(k) ? [["zebra", 0.14], ["halt", 0.2], ["insel", 0.28], ["eng", 0.31], ["parkiert", 0.34], ["bauS", 0.36]] : [];
      for (const [x, bis] of W1) if (h < bis) { if (geht(x) && (stadt || x === "ausweich")) t.x = x; break; }
      if (t.x && SONDER[t.x].seite && hash(i, 3) < 0.5) r = n / 2;
    } else if (S && S.weg.length === 2 && stadt && geht("zebra") && h < 0.1) t.x = "zebra";
    /* gedreht ablegen, damit gleiche Muster gleich aussehen */
    let b = null, rot = 0; for (let j = 0; j < n; j++) { const v = e.map((_, q) => e[(q + j) % n]).join(""); if (b === null || v < b || (v === b && j === r)) { b = v; rot = j; } }
    t.e = [...b]; const [q, z] = qr(i); return { q, r: z, rot, t, ...(orte ? { orte } : {}) };
  }
  /* Ausschnitt mit b × h Stücken um einen Punkt (Meter). Namen: höchstens einmal pro Strasse */
  function ausschnitt(x, y, b, h) {
    const T = {}, i0 = N.bei(x, y), schon = new Set(), L = [];
    for (let v = -(h >> 1); v < h - (h >> 1); v++) for (let u = -(b >> 1); u < b - (b >> 1); u++) { const i = i0 + v * N.W + u, s = (i0 % N.W) + u; if (s < 1 || s >= N.W - 1 || !drin(i)) continue; L.push(i); }
    L.forEach(i => { const p = stueck(i); T[p.q + "," + p.r] = p; });
    L.map(i => [hash(i, 9), i]).sort((a, b) => a[0] - b[0]).forEach(([, i]) => {
      const a = NAME.get(i); if (!a || a[0] > 4 || schon.has(a[1]) || !"dt".includes(land(i))) return; const [q, z] = qr(i), p = T[q + "," + z]; if (p.orte || p.t.x || !p.t.e.some(k => "dt".includes(k)) || !p.t.e.some(istNetz)) return;
      schon.add(a[1]); p.orte = [`${a[1]} ${1 + Math.floor(hash(i, 5) * 40)}`];
    });
    return { n, teile: T };
  }
  return { n, N, R, f, xy, kanten, land, stueck, ausschnitt, HALT, GL, KL, nass };
}
