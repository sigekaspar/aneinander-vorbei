/* Legt Echtes auf das Netz der Karte: Flüsse, Haltestellen, Linien (buslinien.py), Orte, Fussgängerstreifen, Tempo (orteregeln.py)
   node tools/atlas/linienwege.mjs <linien.json> <echt.json> → spiel/echtes.json.gz, oder nur eine Form: … kachel|waben <Ziel>, dann: … zusammen <kachel> <waben>
   Pro Form: Haltestellen [q, r, Name] und je Linie den ganzen Weg als Richtungen. Neu rechnen, wenn sich Netz, aenderungen.json oder flug.json ändern */
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { region } from "./spiel/karte.js";
import { reise } from "./spiel/reise.js";
import { SONDER, netze, istNetz } from "../../src/landschaft/teile.js";
const B = "tools/atlas/spiel/", u8 = b => new Uint8Array(b[0] === 31 && b[1] === 139 ? gunzipSync(b) : b), KERN = new Function(readFileSync("tools/atlas/kern.js", "utf8") + ";return KERN")(), WD = JSON.parse(gunzipSync(readFileSync(B + "oberland-welten.json.gz"))), FEST = JSON.parse(readFileSync(B + "aenderungen.json")), FLUG = JSON.parse(readFileSync(B + "flug.json")), L = JSON.parse(readFileSync(process.argv[2])).filter(l => l.nr !== "2360" && l.halte.length >= (l.art === "bus" ? 4 : 2)), EC = JSON.parse(readFileSync(process.argv[3])), nur = process.argv[4], ziel = process.argv[5], ORTSLISTE = JSON.parse(readFileSync(B + "orte.json"));
const kurz = s => s.replace(/^(Thun|Steffisburg|Spiez|Münsingen|Interlaken|Unterseen|Matten b\. I\.), (?!Bahnhof)/, "").replace(/, Bahnhof$/, " Bahnhof");
const KREUZ = JSON.parse(readFileSync(process.argv[3].replace(/[^/]*$/, "br.json"))); /* aus bruecken.py, im selben Ordner wie echt.json */
function lege(f) {
  const frisch = () => { const D = KERN.lies(u8(readFileSync(B + "oberland.bin"))); D.tief = u8(readFileSync(B + "oberland-netz.gz")); return (globalThis.__D = D); }, bau = x => region(KERN, frisch(), WD, f === "waben", FEST[f], FLUG[f], 25, { kreuz: KREUZ, ...x }), festF = new Set(Object.keys(FEST[f] || {}));
  /* Ein Fluss verschiebt Strassen ein wenig, darum danach nochmals legen, bis keiner mehr unterbrochen ist */
  let fluss = null, lw = 1e9; for (let z = 0, x = {}; z < 3 && lw; z++) { const F = fluesse(bau(x), festF, f), l = luecken(bau({ fluss: F }), f); if (l < lw) { lw = l; fluss = F; } else break; x = { fluss: F }; }
  let kreis = []; const erst = legen(); if (f === "waben" && erst.scharf.length) { /* Kreuzungen, an denen ein Bus scharf abbiegen müsste, werden Kreisel. Nur behalten, was mehr Halte bringt */ kreis = erst.scharf; const zweit = legen(); return zweit.zahl > erst.zahl ? zweit.aus : erst.aus; } return erst.aus;
  function legen() {
  const r0 = bau({ fluss, kreis }), n = r0.n, { arme, drin } = r0.bau, O = new Map(), fest = new Set(Object.keys(FEST[f] || {}));
  /* Haltestellen: Mitte aller Orte mit demselben Namen (beide Strassenseiten), dann das nächste gerade Strassenstück */
  for (const l of L) if (l.art === "bus") for (const [n, x, y, u] of l.halte) { const o = O.get(u) || O.set(u, { n, P: new Map() }).get(u); o.P.set(x + "," + y, [x, y]); }
  const HST = [], WO = new Map(), belegt = new Set();
  for (const [u, o] of O) {
    const P = [...o.P.values()], x = P.reduce((s, p) => s + p[0], 0) / P.length, y = P.reduce((s, p) => s + p[1], 0) / P.length, i0 = r0.N.bei(x, y); let b = null, bw = 1e9;
    for (let a = -7; a <= 7; a++) for (let c = -7; c <= 7; c++) { const i = i0 + a * r0.N.W + c; if (!drin(i) || belegt.has(i) || r0.HALT.has(i) || arme(r0.GL, i).length) continue; const s = arme(r0.KL, i); if (s.length !== 2 || s[1] - s[0] !== n / 2) continue; const k = Math.max(...s.map(d => r0.KL[i * n + d])); if (k > 6 || k === 1) continue; const [q, z] = r0.qr(i); if (fest.has(q + "," + z)) continue; const e = r0.kanten(i), ok = SONDER.halt.ok(netze(e), e), [v, w] = r0.xy(i), g = Math.hypot(v - x, w - y) + (ok ? 0 : 60) + [0, 0, 0, 0, 25, 60, 120][k]; if (g < bw) { bw = g; b = i; } }
    if (b === null || bw > 330) continue; belegt.add(b); WO.set(u, b); HST.push([...r0.qr(b), kurz(o.n)]);
  }
  const orte = plaetze(r0, belegt, fest), zebra = streifen(r0, belegt), tempo = limits(r0), r = bau({ fluss, halte: HST, kreis }), R = reise({ fahrt: {} }, r, () => null, null), DI = n === 6 ? [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]] : [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const BA = new Map(); for (const [i, h] of r.HALT) if (h.x === "bahnhof") BA.set(h.name.replace(/^Bahnhof /, ""), i);
  const W = [], aus = [], scharf = new Set(), pruefe = (a, b) => { const g = a !== undefined && b !== undefined && a !== b && r.route(a, b, "S"); if (g) for (let j = 1; j < g.length - 1; j++) { const i = g[j], x = r.N.richtung(i, g[j - 1]), y = r.N.richtung(i, g[j + 1]), d = Math.abs(x - y) % n; if (Math.min(d, n - d) === 1 && arme(r.KL, i).filter(q => r.KL[i * n + q] < 7).length > 2 && !r.SCHARF.has(i) && !r.N.kreisel.has(i)) scharf.add(i); } }; for (const l of L) {
    let H = l.halte.map(h => (l.art === "bus" ? WO.get(h[3]) : BA.get(h[0]) ?? r.nahes(h[1], h[2], "G", 20)?.[0])); if (l.nr === "Harderbahn") H = allein(r, l.halte);
    const J = H.map((h, j) => j).filter(j => H[j] !== undefined), s = J.length > 1 && R.strecke(J.map(j => H[j]), l.art === "bus" ? "S" : "G");
    if (!s || s.H.length < Math.min(3, l.halte.length)) { W.push(0); aus.push(`${l.nr} ${l.von}>${l.nach} (${J.length}/${l.halte.length})`); continue; }
    const q = s.P.map(k => k.split(",").map(Number)); if (l.art === "bus") { const da = new Set(s.H.map(([j]) => J[j])); H.forEach((h, j) => { if (!da.has(j)) { pruefe(H[j - 1], h); pruefe(h, H[j + 1]); } }); } W.push({ a: q[0], w: q.slice(1).map(([x, y], j) => DI.findIndex(d => d[0] === x - q[j][0] && d[1] === y - q[j][1])).join(""), h: s.H.map(([j, p]) => [J[j], p]) }); if (/-/.test(W.at(-1).w)) throw new Error("Lücke " + l.nr);
  }
  const da = W.filter(Boolean).length, H1 = L.reduce((s, l, j) => s + (W[j] ? l.halte.length : 0), 0), H2 = W.reduce((s, w) => s + (w ? w.h.length : 0), 0); console.log(f, HST.length, "Haltestellen von", O.size, "|", da, "Linien von", L.length, "| Halte", H2, "von", H1, "| nicht:", aus.join("; "));
  luecken(r, f); console.log(f, orte.length, "Orte von", EC.orte.length, "|", zebra.split(",").length, "Streifen von", EC.zebra.length, "| Tempo", Object.entries(tempo).map(([v, s]) => v + ": " + s.split(",").length).join(" "), "|", fluss.length, "Flüsse von", EC.fluss.length); return { zahl: H2, scharf: [...scharf], aus: { fluss, kreis, halte: HST, orte, wahr: wahrzeichen(r), zebra, tempo, wege: W } };
  }
}
/* Eine Bahn für sich: ihr ganzes Gleis suchen, ihre Enden sind die Bahnhöfe */
function allein(r, halte) {
  const oben = halte.find(h => h[0] === "Harder Kulm"), a = r.nahes(oben[1], oben[2], "G", 20)[0], S = new Set([a]), T = [a]; while (T.length) { const i = T.pop(); for (const d of r.bau.arme(r.GL, i)) { const j = r.N.nb(i, d); if (!S.has(j)) { S.add(j); T.push(j); } } } if (S.size > 400) throw new Error("Harderbahn hängt an anderem Gleis");
  return halte.map(h => [...S].map(i => [Math.hypot(r.xy(i)[0] - h[1], r.xy(i)[1] - h[2]), i]).sort((x, y) => x[0] - y[0])[0][1]);
}
const kette36 = L => { let a = 0; return L.sort((x, y) => x - y).map(i => { const s = (i - a).toString(36); a = i; return s; }).join(","); };
/* Flüsse: der Mittellinie nach, um Strassenecken herum, Strassen und Gleise nur gerade kreuzen. So bleibt jeder Fluss am Stück */
function fluesse(r, fest, f) {
  const { arme, drin } = r.bau, N = r.N, n = r.n, G = d => (d + n / 2) % n, da = new Set(), aus = [], luft = i => [...Array(n).keys()].filter(d => r.LU.has(i * n + d)), pisten = new Set(r.FLUG ? r.FLUG.P.filter((i, j, P) => { const l = luft(i); return j < r.FLUG.start || j >= P.length - r.FLUG.ziel || l.length !== 2 || l[1] - l[0] !== n / 2; }) : []); /* unter der Luftstrecke darf ein Fluss gerade durch */
  const art = i => { if (!drin(i) || pisten.has(i)) return 0; const [q, z] = r.qr(i); if (fest.has(q + "," + z) && !r.nass[i]) return 0; const s = arme(r.KL, i), g = arme(r.GL, i); if (r.LU.size && luft(i).length) return s.length || g.length ? 0 : 5; if (!s.length && !g.length) return 1; if (s.length && g.length) return 0; const L = s.length ? s : g, grad = L => L.length === 2 && L[1] - L[0] === n / 2; if (grad(L)) return 2; if (g.length) return 0; /* kleine Wege dürfen am Fluss enden */ const R = s.filter(d => r.KL[i * n + d] < 5); return !R.length ? 3 : grad(R) ? 4 : 0; }, quer = h => h === 2 || h > 3;
  const T = EC.fluss.map(f => [...f]); for (const [name, p] of T) {
    const M = new Map(), l = []; for (let j = 0; j < p.length - 2; j += 2) { const [a, b, c, d] = p.slice(j, j + 4), k = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / 10)); for (let q = 0; q < k; q++) l.push([a + ((c - a) * q) / k, b + ((d - b) * q) / k]); } l.push(p.slice(-2));
    let gut = null; for (const weit of [3, 6, 12, 20]) {
      M.clear(); for (const [x, y] of l) { const i0 = N.bei(x, y); for (let a = -weit; a <= weit; a++) for (let b = -weit; b <= weit; b++) { const i = i0 + a * N.W + b, [u, v] = r.xy(i), d = Math.hypot(u - x, v - y); if (d < weit * 25 && !(M.get(i) <= d)) M.set(i, d); } }
      const nah = ([x, y]) => [...M.keys()].map(i => { const [u, v] = r.xy(i); return [Math.hypot(u - x, v - y), i]; }).filter(q => q[0] < 160 && art(q[1]) === 1).sort((a, b) => a[0] - b[0]), A = nah(l[0]), E = nah(l.at(-1)), bei = L => L.find(q => q[0] < 90 && da.has(q[1])) || L[0], a = bei(A), e = bei(E); if (!a || !e || a[1] === e[1]) continue;
      const K = new Map(), H = [], rein = (w, i, d, vor) => { const k = quer(art(i)) ? i * 8 + d + 1 : i * 8, o = K.get(k); if (o && o.w <= w) return; K.set(k, { w, i, d, vor }); let c = H.length; H.push(null); while (c) { const u = (c - 1) >> 1; if (H[u][0] <= w) break; H[c] = H[u]; c = u; } H[c] = [w, k]; }, raus = () => { const o = H[0], u = H.pop(); if (H.length) { let c = 0; for (;;) { let j = 2 * c + 1; if (j >= H.length) break; if (j + 1 < H.length && H[j + 1][0] < H[j][0]) j++; if (H[j][0] >= u[0]) break; H[c] = H[j]; c = j; } H[c] = u; } return o; };
      rein(0, a[1], -1, null); let fertig = null; while (H.length) { const [w, k] = raus(), o = K.get(k); if (o.w < w) continue; if (o.i === e[1]) { fertig = k; break; } const q = quer(art(o.i)); for (let d = 0; d < n; d++) { if (q && d !== o.d) continue; const j = N.nb(o.i, d), t = M.get(j), h = t === undefined ? 0 : art(j); if (!h || (quer(h) && ((h === 2 ? r.KL[j * n + d] : r.KL[j * n + d] && r.KL[j * n + d] < 5) || r.GL[j * n + d] || r.LU.has(j * n + d)))) continue; rein(w + (h > 2 ? 14 : h === 2 ? 2.5 : r.nass[j] || da.has(j) ? 0.6 : 1) + (t / 25) ** 1.5 * 0.5, j, d, k); } }
      if (fertig === null) continue; const L = []; for (let k = fertig; k !== null; k = K.get(k).vor) L.unshift(K.get(k)); gut = L; break;
    }
    if (!gut) { /* geht es nicht am Stück, in zwei Hälften versuchen: So bleibt höchstens eine kurze Lücke */ if (l.length > 30) { const m = l.length >> 1; T.push([name, l.slice(0, m + 1).flat()], [name, l.slice(m).flat()]); } else console.log(f, "Lücke:", name || "Kanal", l.length * 10 + " m bei", l[0].map(Math.round) + ""); continue; } gut.forEach(o => da.add(o.i)); aus.push([gut[0].i, gut.slice(1).map(o => o.d).join("")]);
  }
  return aus;
}
function luecken(r, f) { let l = 0, a = 0, k = 0; for (const L of r.KETTE) for (let j = 1; j < L.length; j++) { a++; if (r.quer(L[j][0])) k++; if (!r.wass(L[j - 1][0], L[j][1])) l++; } console.log(f, "Flüsse:", a, "Stücke, Brücken", k, "Lücken", l); return l; }
/* Orte: das nächste Strassenstück, eines pro Ort. Allerweltsnamen bekommen den Ortsnamen dazu */
function plaetze(r, belegt, fest) {
  const { arme, drin } = r.bau, n = r.n, L = [], doppelt = {}; EC.orte.forEach(o => (doppelt[o[2]] = (doppelt[o[2]] || 0) + 1)); const x0 = rx(r);
  EC.orte.forEach(([x, y, name, art], j) => {
    const i0 = r.N.bei(x, y); let b = null, bw = 1e9; for (let a = -8; a <= 8; a++) for (let c = -8; c <= 8; c++) { const i = i0 + a * r.N.W + c; if (!drin(i) || belegt.has(i) || r.HALT.has(i) || arme(r.GL, i).length) continue; const s = arme(r.KL, i), k = s.length ? Math.max(...s.map(d => r.KL[i * n + d])) : 9, [q, z] = r.qr(i); if (k > 6 || k < 2 || s.length > 2 || r.SCHARF.has(i) || fest.has(q + "," + z)) continue; const [u, v] = r.xy(i), g = Math.hypot(u - x, v - y) + (k === 6 ? 60 : 0) + (r.quer(i) ? 80 : 0); if (g < bw) { bw = g; b = i; } }
    if (b === null || bw > 200) return; belegt.add(b); L.push([...r.qr(b), (doppelt[name] > 1 || /^(post|coop|migros|aldi|lidl|denner|volg|landi|feuerwehr|feuerwehrmagazin|werkhof|käserei|schulhaus|kindergarten|kirche)$/i.test(name)) && !x0.some(o => name.includes(o.n)) ? name + " " + x0.map(o => [Math.hypot(o.x - x, o.y - y), o.n]).sort((p, q) => p[0] - q[0])[0][1] : name, art]);
  }); return L;
}
let ORTE = null; const rx = () => ORTE ||= ORTSLISTE.filter(o => o[3] < 2).map(([n, l, b]) => { const p = (b * 3600 - 169028.66) / 1e4, q = (l * 3600 - 26782.5) / 1e4, D = globalThis.__D; return { n, x: 2600072.37 + 211455.93 * q - 10938.51 * q * p - 0.36 * q * p * p - 44.54 * q ** 3 - D.x0, y: D.ho - (1200147.07 + 308807.95 * p + 3745.25 * q * q + 76.63 * p * p - 194.56 * q * q * p + 119.79 * p ** 3 - D.y0) }; });
function streifen(r, belegt) {
  const L = new Set(); for (const [x, y] of EC.zebra) { const i0 = r.N.bei(x, y); let b = null, bw = 45; for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) { const i = i0 + a * r.N.W + c; if (!r.bau.drin(i) || belegt.has(i) || r.HALT.has(i)) continue; const e = r.kanten(i); if (!SONDER.zebra.ok(netze(e), e) || e.some(k => k === "a")) continue; const [u, v] = r.xy(i), g = Math.hypot(u - x, v - y); if (g < bw) { bw = g; b = i; } } if (b !== null) L.add(b); } return kette36([...L]);
}
/* Wahrzeichen: das nächste freie Stück ohne Strasse, Gleis und Wasser */
function wahrzeichen(r) {
  const L = [], da = new Set(), fluss = new Set(r.KETTE.flatMap(k => k.map(p => p[0])));
  for (const [name, x, y, art] of JSON.parse(readFileSync(process.argv[3].replace(/[^/]*$/, "wahr.json")))) { const i0 = r.N.bei(x, y); let b = null, bw = 110; for (let a = -6; a <= 6; a++) for (let c = -6; c <= 6; c++) { const i = i0 + a * r.N.W + c; if (!r.bau.drin(i) || da.has(i) || r.nass[i] || r.quer(i) || fluss.has(i) || r.kanten(i).some(istNetz)) continue; const [u, v] = r.xy(i), w = Math.hypot(u - x, v - y); if (w < bw) { bw = w; b = i; } } if (b === null) { console.log("Wahrzeichen ohne Platz:", name); continue; } da.add(b); L.push([...r.qr(b), name, art]); }
  return L;
}
/* Tempo: für jedes Strassenstück das Limit der nächsten echten Strasse gleicher Art. Was dem Tempo im Spiel entspricht, wird weggelassen */
function limits(r) {
  const n = r.n, G = new Map(), T = {}, FEST = [0, 80, 60, 50, 30, 30, 20]; for (const [v, k, P] of EC.tempo) for (let j = 0; j < P.length; j += 2) { const s = (P[j] >> 5) + "," + (P[j + 1] >> 5); (G.get(s) || G.set(s, []).get(s)).push([P[j], P[j + 1], k, v]); }
  for (let i = 0; i < r.N.W * r.N.H; i++) { if (!r.bau.drin(i)) continue; let k = 9; for (let d = 0; d < n; d++) if (r.KL[i * n + d]) k = Math.min(k, r.KL[i * n + d]); if (k > 6) continue; const [x, y] = r.xy(i); let b = 0, bw = 55; for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) for (const [u, w, K, v] of G.get((x >> 5) + a + "," + ((y >> 5) + c)) || []) if (K === k) { const g = Math.hypot(u - x, w - y); if (g < bw) { bw = g; b = v; } } if (b && b !== FEST[k]) (T[b] ||= []).push(i); }
  for (const v in T) T[v] = kette36(T[v]); return T;
}
if (nur === "zusammen") { const ZEIT = JSON.parse(readFileSync(process.argv[3].replace(/[^/]*$/, "fahrplan.json"))); /* aus fahrplan.py, im selben Ordner wie echt.json */ const [k, w] = process.argv.slice(5, 7).map(f => JSON.parse(readFileSync(f))); const b = gzipSync(JSON.stringify({ namen: EC.namen, gipfel: EC.gipfel, kreuz: KREUZ, linien: L.map((l, j) => ({ ...(ZEIT[j] ? { zeit: [ZEIT[j][0], ZEIT[j][1].map((t, i, A) => t - (A[i - 1] || 0))] } : {}), art: l.art, nr: l.nr, von: l.von, nach: l.nach, halte: l.halte.map(h => kurz(h[0])) })), kachel: k, waben: w }), { level: 9 }); writeFileSync(B + "echtes.json.gz", b); console.log("echtes.json.gz", b.length, "Bytes"); }
else if (nur) writeFileSync(ziel, JSON.stringify(lege(nur)));
