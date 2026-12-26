/* Prüft den Kartenplan der 3D-Welt für alle Kachel-Levels des Spiels: node pruefung/plantest.mjs <Pfad zu src> [Musterszene-Ordner] [zeig] */
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import path from "node:path";
const require = createRequire(import.meta.url), src = path.resolve(process.argv[2]), E = await import(pathToFileURL(src + "/engine/welt.js")), { LEVELS } = await import(pathToFileURL(src + "/levels/welt.js"));
const klemm = (v, a = 0, c = 1) => Math.max(a, Math.min(c, v)); global.window = global;
global.AV = { klemm, misch: (a, c, u) => a + (c - a) * u, zufall: s => () => (s = (s * 16807) % 2147483647) / 2147483647, rausch: (x, y) => { const s = Math.sin(x * 12.9 + y * 78.2) * 43758.5; return s - Math.floor(s); }, weich: (a, c, x) => { const u = klemm((x - a) / (c - a)); return u * u * (3 - 2 * u); }, WELTEN: {}, WART: {} };
const B = process.argv[3] || path.join(import.meta.dirname, "..", "musterszene"); for (const f of ["weltplan", "gesamtwelt"]) require(path.join(B, f + ".js"));
const text = l => (typeof l === "string" ? l : l.text || l.t || l.lv); let schlecht = 0;
LEVELS.forEach((l, i) => {
  const W = E.parseWorld(text(l));
  try {
    AV.quelle = { M: E, W }; const P = AV.weltplan("gesamt"), A = AV.WART.gesamt(P, {}), nan = []; const pruef = (o, w) => { for (const k in o) { const v = o[k]; if (typeof v === "number" && !Number.isFinite(v)) nan.push(w + "." + k); } };
    P.baender.forEach(b => b.p.forEach(q => q.forEach(v => Number.isFinite(v) || nan.push(b.art)))); P.dinge.forEach(d => pruef(d, d.a)); P.haeuser.forEach(h => pruef(h, "haus"));
    let sprung = 0, quer = 0, n = 0; W.vehicles.concat(W.traffic || []).forEach(v => { let a = null; const S0 = v.route.S; for (let s = S0[0].s; s < S0[S0.length - 1].s; s += 0.1) { const t = A.werk.bei(v, s, 0); t.forEach((q, k) => { if (![q.x, q.z, q.w].every(Number.isFinite)) nan.push("fahrt " + v.key); if (a) { const dx = q.x - a[k].x, dz = q.z - a[k].z, d = Math.hypot(dx, dz), w = q.w, st = Math.abs(-dx * Math.sin(w) + dz * Math.cos(w)); n++; if (d > 1.2) sprung++; else if (d > 0.05 && st > 0.35 * d + 0.12) quer++; } }); a = t; } });
    /* Häuser auf Strasse, Gleis oder Wasser? */
    const auf = P.haeuser.filter(h => P.baender.some(b => /strasse|gleis|wasser/.test(b.art) && b.p.some(q => { const C = Math.cos(h.ry), S = Math.sin(h.ry), x = q[0] - h.x, z = q[1] - h.z, u = Math.abs(C * x - S * z), v = Math.abs(S * x + C * z); return Math.hypot(Math.max(0, u - h.l / 2), Math.max(0, v - h.t / 2)) < Math.min(q[2], q[3]) - 0.25; }))).map(h => h.name || "Stadt " + h.x.toFixed(0) + "/" + h.z.toFixed(0));
    const z = {}; P.dinge.forEach(d => (z[d.a] = (z[d.a] || 0) + 1)); const typ = {}; Object.values(W.tiles).forEach(t => (typ[t.type] = 1)); const ok = !nan.length && !sprung && !auf.length; if (!ok) schlecht++;
    console.log((ok ? "✓ " : "✗ ") + String(i).padStart(2), (W.name || "").slice(0, 26).padEnd(26), W.cols + "x" + W.rows, "Fz", W.vehicles.length, "ungültig", nan.length ? [...new Set(nan)].join() : 0, "Sprünge", sprung, "quer", quer + "/" + n, auf.length ? "| auf der Bahn: " + auf.join(", ") : "", process.argv[4] ? JSON.stringify(z) + Object.keys(typ) : "");
  } catch (e) { schlecht++; console.log("✗", i, W.name, e.stack.split("\n").slice(0, 3).join(" ")); }
});
process.exitCode = schlecht ? 1 : 0;
