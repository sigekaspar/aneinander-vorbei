/* Legt das ganze Netz einer Region einmal am Computer auf Kacheln und Waben und schreibt es als kleine Datei neben die Linien:
     node tools/atlas/kacheln.mjs tools/atlas/thun-spiez.bin
   Es gelten die Regeln des Spiels: Jede Strasse geht von Seitenmitte zu Seitenmitte, es gibt nur Gerade, Kurve, Einmündung, Kreuzung,
   Kreisel und Sackgasse, Strassen kreuzen das Gleis nur gerade. Wichtige Strassen kommen zuerst, die anderen weichen aus oder fahren
   auf der schon gelegten Strasse mit. Zu kleine Wege fallen weg. Das Gerät liest nur noch das Ergebnis (kern.js). */
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
const KERN = new Function(readFileSync(new URL("kern.js", import.meta.url), "utf8") + ";return KERN")();
const bin = process.argv[2] || "tools/atlas/thun-spiez.bin", nur = process.argv[3];
const D = KERN.lies(new Uint8Array((await import("node:zlib")).gunzipSync(readFileSync(bin))), true);
const popc = n => { let c = 0; while (n) { c += n & 1; n >>= 1; } return c; };

/* Kreisel: kurze Runden aus Einbahnstrassen */
const kreiselRinge = (() => {
  const kn = (x, y) => x * 100000 + y, an = new Map(), RINGE = [], drin = new Set(), ende = e => [kn(e.p[0], e.p[1]), kn(e.p[e.p.length - 2], e.p[e.p.length - 1])];
  D.L.forEach(e => { if (e.k < 6 && e.ein) { const a = ende(e)[0]; (an.get(a) || an.set(a, []).get(a)).push(e); } });
  D.L.forEach(e => {
    if (!e.ein || e.k > 5 || e.len > 130 || drin.has(e.nr)) return; let gefunden = null;
    const geh = (q, l, W) => { if (gefunden || l > 170 || W.length > 12) return; if (ende(q)[1] === ende(e)[0]) { gefunden = W; return; } for (const o of an.get(ende(q)[1]) || []) if (!W.includes(o) && !drin.has(o.nr)) geh(o, l + o.len, [...W, o]); };
    geh(e, e.len, [e]); if (!gefunden) return;
    /* rund: die Fläche passt etwa zum Umfang (keine schmale Schlaufe) */
    const P = gefunden.flatMap(q => Array.from({ length: q.p.length / 2 - 1 }, (_, i) => [q.p[2 * i], q.p[2 * i + 1]])), u = gefunden.reduce((n, q) => n + q.len, 0); let f = 0; P.forEach((a, i) => { const b = P[(i + 1) % P.length]; f += a[0] * b[1] - b[0] * a[1]; });
    if ((Math.abs(f) / 2) * 4 * Math.PI < 0.55 * u * u) return; gefunden.forEach(q => drin.add(q.nr)); RINGE.push(gefunden);
  });
  return { RINGE, drin };
})();

function lege(wabe, m) {
  const R = KERN.raster(wabe), f = 150 / m, n = R.n, B0 = D.L.reduce((b, e) => [Math.min(b[0], e.box[0]), Math.min(b[1], e.box[1]), Math.max(b[2], e.box[2]), Math.max(b[3], e.box[3])], [0, 0, D.br, D.ho]),
    RX = 4 - Math.floor(B0[0] / m), RAND = 4 + 2 * Math.ceil((-B0[1] * f) / R.RH / 2), W = Math.ceil(B0[2] / m) + RX + 5, H = Math.ceil((B0[3] * f) / R.RH) + RAND + 5, G = W * H; /* einzelne Linien ragen über die Region hinaus */
  const N = KERN.gitternetz(R, m, W, H, RX, RAND), { nb, drin, gegen, bei, richtung } = N, MX = new Float32Array(G), MY = new Float32Array(G); for (let i = 0; i < G; i++) { MX[i] = N.mx(i); MY[i] = N.my(i); } N.mx = i => MX[i]; N.my = i => MY[i];
  /* ---- Boden: 1 Wasser, 2 Wald, 3 Park, 4 Stadt ---- */
  const boden = new Uint8Array(G), zahl = new Uint8Array(G), PT = [[0, 0], [-45, -40], [45, -40], [-45, 40], [45, 40]];
  [2, 1, 0].forEach(art => {
    zahl.fill(0);
    D.F.forEach(q => { if (q.k !== art) return; const z0 = Math.max(0, Math.floor((q.box[1] * f) / R.RH) - 1 + RAND), z1 = Math.min(H - 1, Math.ceil((q.box[3] * f) / R.RH) + 1 + RAND);
      for (let z = z0; z <= z1; z++) PT.forEach(o => { const y = MY[z * W] + o[1], ym = y / f + 0.013, S = []; q.r.forEach(p => { for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > ym !== p[j + 1] > ym) S.push(p[i] + ((ym - p[i + 1]) * (p[j] - p[i])) / (p[j + 1] - p[i + 1])); }); S.sort((a, b) => a - b);
        const x0 = MX[z * W] + o[0]; for (let i = 0; i + 1 < S.length; i += 2) for (let s = Math.max(0, Math.ceil((S[i] * f - x0) / 150)); s < W && x0 + 150 * s <= S[i + 1] * f; s++) zahl[z * W + s]++; }); });
    for (let i = 0; i < G; i++) if (zahl[i] >= (art ? 3 : 2)) boden[i] = [1, 2, 3][art];
  });
  /* Wasser aufräumen: Zipfel und Inselchen weg */
  for (let r = 0; r < 3; r++) { const neu = boden.slice(); for (let i = 0; i < G; i++) { if (!drin(i)) continue; let w = 0; for (let d = 0; d < n; d++) if (boden[nb(i, d)] === 1) w++; if (boden[i] === 1 && w < 2 && n - w > 2) neu[i] = 0; if (boden[i] !== 1 && w >= n - 1) neu[i] = 1; } boden.set(neu); }

  /* ---- belegt: Arme je Kachel und Ebene ---- */
  const S = { 0: new Uint8Array(G), 1: new Uint8Array(G), [-1]: new Uint8Array(G) }, GL = { 0: new Uint8Array(G), 1: new Uint8Array(G), [-1]: new Uint8Array(G) }, KNOTEN = new Int32Array(G).fill(-1);
  const ERG = Array(D.L.length).fill(null);

  /* ---- Knoten zusammenfassen ---- */
  const kid = new Map(), KN = [], el = [], wurzel = a => { while (el[a] !== a) { el[a] = el[el[a]]; a = el[a]; } return a; };
  const kn = (x, y) => { const k = x * 100000 + y; let i = kid.get(k); if (i === undefined) { kid.set(k, (i = KN.length)); KN.push([x, y, 1, x, y, x, y]); el.push(i); } return i; };
  const L = D.L.filter(e => e.k < 7), E = D.L.map(e => (e.k < 7 ? [kn(e.p[0], e.p[1]), kn(e.p[e.p.length - 2], e.p[e.p.length - 1])] : null)), weg = new Uint8Array(D.L.length);
  const vereine = (a, b, gr) => { a = wurzel(a); b = wurzel(b); if (a === b) return true; const A = KN[a], B = KN[b], x0 = Math.min(A[3], B[3]), y0 = Math.min(A[4], B[4]), x1 = Math.max(A[5], B[5]), y1 = Math.max(A[6], B[6]); if (Math.hypot(x1 - x0, y1 - y0) > gr) return false; const c = A[2] + B[2]; KN[a] = [(A[0] * A[2] + B[0] * B[2]) / c, (A[1] * A[2] + B[1] * B[2]) / c, c, x0, y0, x1, y1]; el[b] = a; return true; };
  const kreisel = []; kreiselRinge.RINGE.forEach(Q => { Q.forEach(e => vereine(E[e.nr][0], E[e.nr][1], 1e9)); kreisel.push([wurzel(E[Q[0].nr][0]), Q]); });
  [...L].filter(e => e.len < 0.8 * m).sort((a, b) => a.len - b.len).forEach(e => { if (!e.eb.length) vereine(E[e.nr][0], E[e.nr][1], 1.25 * m); });
  /* tote Enden, die kürzer als eine gute Kachel sind, fallen weg */
  const grad = () => { const g = new Map(); L.forEach(e => { if (weg[e.nr]) return; E[e.nr].forEach(a => { const w = wurzel(a); g.set(w, (g.get(w) || 0) + 1); }); }); return g; };
  for (let r = 0; r < 4; r++) { const g = grad(); L.forEach(e => { if (weg[e.nr]) return; const [a, b] = E[e.nr].map(wurzel); if (a === b) return; if ((g.get(a) === 1 || g.get(b) === 1) && e.len < m * (e.k < 3 ? 1.2 : e.k === 3 ? 1.6 : e.k === 4 ? 1.9 : 2.8)) weg[e.nr] = 1; }); }

  Object.assign(N, { boden, S, GL }); const suche = (...a) => KERN.suche(N, ...a);
  const belege = (e, r) => { const B = e.k === 7 ? GL : S; r.K.forEach((i, j) => { [r.K[j - 1], r.K[j + 1]].forEach(v => { if (v !== undefined) B[r.E[j]][i] |= 1 << richtung(i, v); }); }); };

  /* ---- Gleise ---- */
  const holG = e => {
    if (ERG[e.nr]) return ERG[e.nr]; const p = e.p; let von = bei(p[0], p[1]), nach = bei(p[p.length - 2], p[p.length - 1]);
    const auf = a => { const o = holG(a.o); let b = 0, bd = 1e9; o.S.forEach((s, i) => { const d = Math.abs(s - a.s); if (d < bd && !o.E[i]) { bd = d; b = i; } }); return [o.K[b], o.K[b + a.r] === undefined ? null : richtung(o.K[b], o.K[b + a.r])]; };
    let dv = null, dn = null; if (e.an && e.an[0]) { const [k, d] = auf(e.an[0]); von = k; dv = d == null ? null : gegen(d); } if (e.an && e.an[1]) { const [k, d] = auf(e.an[1]); nach = k; dn = d; }
    const r = suche(e, p, 0, von, nach, dv, dn, { weit: 2.4, neu: 6, neben: 2.2 }) || suche(e, p, 0, von, nach, dv, dn, { weit: 4, neu: 3, neben: 0.5, not: true });
    if (!r) throw Error(["Gleis", e.nr, e.len, von, nach, W, H, p.slice(0, 4), p.slice(-4)].join(" ")); r.N = r.S.map(s => Math.min(2, e.eb.reduce((c, [a, b, w]) => (w > 2 && s >= a && s < b ? w - 1 : c), 1))); ERG[e.nr] = r; belege(e, r); return r;
  };
  D.L.filter(e => e.k === 7).sort((a, b) => b.len - a.len).forEach(holG);

  /* ---- Knoten auf Kacheln ---- */
  const wichtig = new Map(); L.forEach(e => { if (weg[e.nr]) return; E[e.nr].forEach(a => { const w = wurzel(a); wichtig.set(w, (wichtig.get(w) || 0) + (e.k < 5 ? 8 - e.k : 1)); }); });
  const platz = new Map(), KR = new Set(kreisel.map(q => wurzel(q[0]))); [...wichtig].sort((a, b) => (KR.has(b[0]) ? 100 : 0) + b[1] - (KR.has(a[0]) ? 100 : 0) - a[1]).forEach(([w]) => {
    const [x, y] = KN[w], k = bei(x, y); let b = null, bw = 1e9; const nimm = i => { if (!drin(i)) return; const d = Math.hypot(MX[i] - x * f, MY[i] - y * f) / 150, c = d + (GL[0][i] ? 5 : 0) + (KNOTEN[i] >= 0 ? 1.0 : 0) + (boden[i] === 1 ? 1.5 : 0); if (c < bw) { bw = c; b = i; } };
    nimm(k); for (let d = 0; d < n; d++) { const j = nb(k, d); nimm(j); nimm(nb(j, d)); nimm(nb(j, (d + 1) % n)); } platz.set(w, b); if (KNOTEN[b] < 0) KNOTEN[b] = w;
  });
  const ort = a => platz.get(wurzel(a));

  /* ---- Strassen: wichtige zuerst, lange vor kurzen ---- */
  const zus = new Map(), zw = a => { let v = zus.get(a); if (v === undefined) { zus.set(a, a); return a; } while (v !== a) { a = v; v = zus.get(a); } return a; };
  const amEnde = new Map(); /* Knoten und Strasse → Richtung hinein */
  let nicht = 0, dicht = 0;
  const reihe = L.filter(e => !weg[e.nr]).sort((a, b) => a.k - b.k || b.len - a.len);
  reihe.forEach(e => {
    const [a, b] = E[e.nr], von = ort(a), nach = ort(b), p = e.p;
    if (von === nach) { if (wurzel(a) !== wurzel(b) || e.len < 6 * m || e.k > 4) { ERG[e.nr] = { K: [von], E: [0], S: [0] }; return; } }
    const dir = z => { const o = e.geht && e.geht[z]; return o ? amEnde.get(o[0].nr * 2 + o[1]) : undefined; }, dv = dir(0), dn = dir(1); /* Richtung aus der schon gelegten Fortsetzung */
    const wahl = { weit: e.k > 4 ? 2.4 : 2, neu: 5, neben: e.ein ? 2 : 1.2 };
    let r = null;
    if (von === nach) { /* Schlaufe: in zwei Hälften */
      let h = 0, l = 0; while (h + 1 < p.length / 2 && l < e.len / 2) { l += Math.hypot(p[2 * h + 2] - p[2 * h], p[2 * h + 3] - p[2 * h + 1]); h++; } if (h < 1 || h > p.length / 2 - 2) { ERG[e.nr] = { K: [von], E: [0], S: [0] }; return; }
      const q = bei(p[2 * h], p[2 * h + 1]), r1 = !GL[0][q] && q !== von && suche(e, p.slice(0, 2 * h + 2), 0, von, q, dv, null, wahl); if (r1) { belege(e, r1); const r2 = suche(e, p.slice(2 * h), l, q, nach, null, dn, wahl); if (r2) r = { K: r1.K.concat(r2.K.slice(1)), E: r1.E.concat(r2.E.slice(1)), S: r1.S.concat(r2.S.slice(1)) }; else r = r1; }
      if (!r) { ERG[e.nr] = { K: [von], E: [0], S: [0] }; return; }
    } else r = suche(e, p, 0, von, nach, dv, dn == null ? null : dn, wahl) || (nicht++, suche(e, p, 0, von, nach, dv, dn, { ...wahl, weit: 3.2 })) || suche(e, p, 0, von, nach, dv, dn, { ...wahl, weit: 5, not: true });
    if (!r) { weg[e.nr] = 3; return; }
    /* Wege, die nur dicht neben einer Strasse liegen und nichts Neues verbinden, fallen weg */
    if (e.k > 3 && zw(von) === zw(nach) && r.K.length > 1) {
      let neu = 0, eng = 0; r.K.forEach((i, j) => { if (!j) return; const d = richtung(r.K[j - 1], i); if (S[r.E[j]][i] & (1 << gegen(d)) && S[r.E[j - 1]][r.K[j - 1]] & (1 << d)) return; neu++; let h = 0; for (let v = 0; v < n; v++) { const t = nb(i, v); if (S[0][t] && t !== r.K[j - 1] && t !== r.K[j + 1]) h++; } if (h || j === r.K.length - 1) eng++; });
      if (neu && (eng / neu > (e.k > 4 ? 0.5 : 0.7) || neu < (e.k > 4 ? 4 : 3))) { weg[e.nr] = 4; dicht++; return; }
    }
    zus.set(zw(von), zw(nach)); ERG[e.nr] = r; belege(e, r); const K = r.K; amEnde.set(e.nr * 2, gegen(richtung(K[0], K[1])) /* so fährt, wer am Anfang herauskommt */); amEnde.set(e.nr * 2 + 1, richtung(K[K.length - 1], K[K.length - 2])); void amEnde;
  });
  /* tote Stummel aus einer einzigen Kachel nochmals weg */
  for (let r = 0; r < 3; r++) { const g = new Map(); reihe.forEach(e => { const q = ERG[e.nr]; if (weg[e.nr] || !q || q.K.length < 2) return; [q.K[0], q.K[q.K.length - 1]].forEach(k => g.set(k, (g.get(k) || 0) + 1)); }); reihe.forEach(e => { const q = ERG[e.nr]; if (weg[e.nr] || !q || q.K.length < 2) return; const t = k => g.get(k) === 1 && popc(S[0][k]) === 1; if ((t(q.K[0]) || t(q.K[q.K.length - 1])) && q.K.length <= (e.k > 4 ? 4 : e.k > 2 ? 2 : 1)) weg[e.nr] = 5; }); Object.values(S).forEach(s => s.fill(0)); reihe.forEach(e => { if (!weg[e.nr] && ERG[e.nr]) belege(e, ERG[e.nr]); }); }
  reihe.forEach(e => { if (weg[e.nr]) ERG[e.nr] = null; });

  /* ---- Stadt: Kacheln ohne Strasse mit genug Häusern ---- */
  const frei = i => !S[0][i] && !S[1][i] && !GL[0][i] && !GL[1][i] && boden[i] !== 1, bau = new Float32Array(G), QM = m * m * (wabe ? 0.866 : 1);
  D.H.forEach(([x, y, w, t, q]) => { const c = Math.cos((q * Math.PI) / 30), s = Math.sin((q * Math.PI) / 30), a = Math.max(1, Math.round(w / (0.5 * m))), b = Math.max(1, Math.round(t / (0.5 * m))); for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const u = ((i + 0.5) / a - 0.5) * w, v = ((j + 0.5) / b - 0.5) * t, X = x + u * c - v * s, Y = y + u * s + v * c; let k = bei(X, Y); if (!frei(k)) { let bd = 1.25 * 150, bk = -1; for (let d = 0; d < n; d++) { const o = nb(k, d); if (!drin(o) || !frei(o)) continue; const l = Math.hypot(MX[o] - X * f, MY[o] - Y * f); if (l < bd) { bd = l; bk = o; } } k = bk; } if (k >= 0) bau[k] += (w * t) / a / b / QM; } });
  for (let i = 0; i < G; i++) if (bau[i] > 0.13 && frei(i)) boden[i] = 4;

  /* ---- prüfen ---- */
  let kreuz = 0, falsch = 0, klotz = 0, kurven = 0, gerade = 0, aufGleis = 0, km = 0; for (let i = 0; i < G; i++) { const a = S[0][i]; if (!a) continue; km++; const p = popc(a); if (p > 2) { kreuz++; if (KNOTEN[i] < 0) falsch++; } if (p === 2) (a & (a >> (n / 2))) & 7 ? gerade++ : kurven++; if (!wabe && a & 2 && a & 4 && S[0][i + 1] & 4 && S[0][i + W] & 2) klotz++; if (GL[0][i] && !(p === 2 && (a & (a >> (n / 2))) & 7)) aufGleis++; }
  let fehlt = [0, 0, 0, 0, 0, 0, 0]; L.forEach(e => { if (!ERG[e.nr]) fehlt[e.k] += e.len / 1000; });
  console.log(wabe ? "Waben" : "Kacheln", m, { kacheln: km, gerade, kurven, kreuz, falsch, klotz, aufGleis, kreisel: kreisel.length, weiter: nicht, dicht, weggelassenKm: fehlt.map(Math.round).join(" ") });

  /* ---- schreiben ---- */
  const A = [], u = v => { while (v > 127) { A.push((v & 127) | 128); v = Math.floor(v / 128); } A.push(v); };
  u(W); u(H); u(RX); u(RAND); let alt = 0; D.L.forEach(e => { const r = ERG[e.nr]; if (!r) return u(0); u(r.K.length); const d = r.K[0] - alt; u(d < 0 ? -2 * d - 1 : 2 * d); alt = r.K[r.K.length - 1]; let q = 0, c = 0; for (let j = 1; j < r.K.length; j++) { q |= richtung(r.K[j - 1], r.K[j]) << (3 * (c++)); if (c === 2) { A.push(q); q = c = 0; } } if (c) A.push(q); if (e.eb.length) r.K.forEach((_, j) => A.push(r.E[j] + 1 + 4 * ((r.N ? r.N[j] : 1) - 1))); });
  const KZ = kreisel.map(q => platz.get(wurzel(q[0]))).filter(k => k !== undefined && popc(S[0][k]) > 1).sort((a, b) => a - b); u(KZ.length); KZ.forEach(k => u(k));
  let i = 0; while (i < G) { let j = i; while (j < G && boden[j] === boden[i]) j++; u((j - i) * 8 + boden[i]); i = j; }
  return Buffer.from(A);
}
const FORMEN = [[false, 25], [true, 25], [false, 13.05], [true, 13.05]], teile = [];
/* geht[]: welche Strasse am Ende einer Linie weiterführt */
KERN.gitter(D);
for (const [w, m] of FORMEN) { if (nur && !nur.split("/").includes(`${+w},${m}`)) { teile.push(Buffer.alloc(0)); continue; } const t = Date.now(); const b = lege(w, m); teile.push(b); console.log("  ", Math.round((Date.now() - t) / 100) / 10, "s", Math.round(gzipSync(b, { level: 9 }).length / 1024), "KB"); }
const kopf = Buffer.alloc(16); teile.forEach((t, i) => kopf.writeUInt32LE(t.length, 4 * i));
writeFileSync(process.argv[4] || bin.replace(/\.bin$/, "-kacheln.gz"), gzipSync(Buffer.concat([kopf, ...teile]), { level: 9 }));
