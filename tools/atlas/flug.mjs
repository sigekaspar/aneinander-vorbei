/* Beispielflug Thun–Reichenbach für beide Formen suchen: node tools/atlas/flug.mjs → spiel/flug.json. Neu rechnen, wenn sich das Netz oder aenderungen.json ändert */
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { region } from "./spiel/karte.js";
import { hoehen, lies } from "./spiel/hoehen.js";
const B = "tools/atlas/spiel/", u8 = b => new Uint8Array(b[0] === 31 && b[1] === 139 ? gunzipSync(b) : b), KERN = new Function(readFileSync("tools/atlas/kern.js", "utf8") + ";return KERN")(), D = KERN.lies(u8(readFileSync(B + "oberland.bin")));
D.tief = u8(readFileSync(B + "oberland-netz.gz")); const WD = JSON.parse(gunzipSync(readFileSync(B + "oberland-welten.json.gz"))), FEST = JSON.parse(readFileSync(B + "aenderungen.json")), HD = lies(u8(readFileSync(B + "oberland-hoehen.gz")));
const lk = (l, b) => { const p = (b * 3600 - 169028.66) / 1e4, q = (l * 3600 - 26782.5) / 1e4; return { x: 2600072.37 + 211455.93 * q - 10938.51 * q * p - 0.36 * q * p * p - 44.54 * q ** 3 - D.x0, y: D.ho - (1200147.07 + 308807.95 * p + 3745.25 * q * q + 76.63 * p * p - 194.56 * q * q * p + 119.79 * p ** 3 - D.y0) }; };
const grad = (x, y) => { let l = 7.7, b = 46.74; for (let k = 0; k < 6; k++) { const p = lk(l, b); l += (x - p.x) / 76500; b -= (y - p.y) / 111200; } return [l, b]; };
function suche(f) {
  const r = region(KERN, D, WD, f === "waben", FEST[f]), { n, N, GL, KL, nass, wass } = r, { arme, ohne, drin, G } = r.bau, H0 = hoehen(r, HD, grad).H, LU = new Map(), m0 = 25;
  /* Beispielflug: die Pisten der Flugplätze gerade auf die Stücke gelegt, dazwischen eine Luftstrecke. Sie geht nur über Kanten ohne Weg und Wasser,
     Strassen und Bäche quert sie gerade. Hohe Berge sind teuer, darum folgt sie den Tälern */
  const setzL = (i, d, c) => { LU.set(i * n + d, c); LU.set(N.nb(i, d) * n + G(d), c); }, frei = (i, d) => { const p = i * n + d; return !GL[p] && !KL[p] && !wass(i, d) && !LU.has(p); };
  function piste(p, lang, um) {
    const l = p.length, P = um ? [p[l - 2], p[l - 1], p[0], p[1]] : [p[0], p[1], p[l - 2], p[l - 1]], X = P[2] - P[0], Y = P[3] - P[1], L = Math.hypot(X, Y); let d = 0, w = -9; const m = N.bei(P[0], P[1]); for (let k = 0; k < n; k++) { const j = N.nb(m, k), u = N.mx(j) - N.mx(m), v = N.my(j) - N.my(m), c = (u * X + v * Y) / Math.hypot(u, v); if (c > w) { w = c; d = k; } }
    const vor = (i, k, z) => { for (; z > 0; z--) i = N.nb(i, k); return i; }, z = N.bei((P[0] + P[2]) / 2, (P[1] + P[3]) / 2), halb = Math.min(lang, Math.round(L / m0)) >> 1; let b = null, bw = 1e9;
    for (let s = -7; s <= 7; s++) { const quer = (d + (s < 0 ? n - 1 : 1)) % n, a = vor(vor(z, quer, Math.abs(s)), G(d), halb), K = [a]; for (let k = 0; k < 2 * halb; k++) K.push(N.nb(K[K.length - 1], d)); let c = Math.abs(s) * 0.7; for (const i of K) { c += arme(KL, i).length + 6 * arme(GL, i).length + (nass[i] ? 9 : 0); } if (c < bw) { bw = c; b = K; } }
    for (const i of b) for (let k = 0; k < n; k++) { if (KL[i * n + k]) ohne(KL, i, k); if (GL[i * n + k]) ohne(GL, i, k); nass[i] = 0; } return { K: b, d };
  }
  function flug(p1, um1, p2, um2) {
    const A = piste(p1, 18, um1), B = piste(p2, 18, um2), [a, da] = [A.K[A.K.length - 1], A.d], [b, db] = [B.K[0], B.d]; for (const { K, d } of [A, B]) for (let j = 1; j < K.length; j++) setzL(K[j - 1], d, "p"); const sperr = new Set([...A.K, ...B.K]);
    if (!frei(a, da) || !frei(N.nb(b, G(db)), db)) return null; const a1 = N.nb(a, da), b1 = N.nb(b, G(db)), K = new Map(), H = [[0, a1 * n + da]], zx = N.mx(b1), zy = N.my(b1), rest = i => Math.hypot(N.mx(i) - zx, N.my(i) - zy) / 150; K.set(a1 * n + da, [0, -1]); let ende = -1;
    /* Zustand: Stück und Flugrichtung; Kurven kosten, scharfe gibt es nicht */
    const rein = (v, s) => { let c = H.length; H.push(null); while (c) { const o = (c - 1) >> 1; if (H[o][0] <= v) break; H[c] = H[o]; c = o; } H[c] = [v, s]; }, raus = () => { const o = H[0], l = H.pop(); if (H.length) { let c = 0; for (;;) { let d = 2 * c + 1; if (d >= H.length) break; if (d + 1 < H.length && H[d + 1][0] < H[d][0]) d++; if (H[d][0] >= l[0]) break; H[c] = H[d]; c = d; } H[c] = l; } return o; };
    while (H.length) { const [, s] = raus(), i = Math.floor(s / n), d = s % n, g = K.get(s)[0]; if (i === b1 && d === db) { ende = s; break; } const eng = arme(KL, i).length > 2 || arme(GL, i).length > 2 || nass[i]; for (let t = 0; t < n; t++) { const w = Math.min((t - d + n) % n, (d - t + n) % n); if (w > 1 || !frei(i, t)) continue; const j = N.nb(i, t); if (!drin(j) || (sperr.has(j) && j !== b)) continue; if (j === b) continue; const v = g + 1 + w * 1.6 + (eng ? 2 : 0) + Math.max(0, H0[j] - 640) / 25, q = j * n + t, x = K.get(q); if (x && x[0] <= v) continue; K.set(q, [v, s]); rein(v + rest(j), q); } }
    if (ende < 0) return null; const W = []; for (let s = ende; s >= 0; s = K.get(s)[1]) W.unshift(s); setzL(a, da, "l"); for (let j = 0; j < W.length; j++) setzL(Math.floor(W[j] / n), j + 1 < W.length ? W[j + 1] % n : db, "l");
    return { P: [...A.K, ...W.map(s => Math.floor(s / n)), ...B.K], start: A.K.length, ziel: B.K.length };
  }
  const PI = WD.flug.piste, F = flug(PI[1], false, PI[0], true); if (!F) throw new Error("kein Weg: " + f); console.log(f, F.P.length, "Stücke, höchster Punkt", Math.round(Math.max(...F.P.map(i => H0[i]))), "m"); return { ...F, P: F.P.map(i => r.qr(i)) };
}
writeFileSync(B + "flug.json", JSON.stringify({ kachel: suche("kachel"), waben: suche("waben") }) + "\n");
