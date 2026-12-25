/* Levels für «Engstellen» suchen und gute Lösungen finden.
   node tools/engstellen.mjs <Arten, z. B. Auto,Velo,Lastwagen> [Sekunden] [Startzahl]
   Lösung: Fahrzeuge der Reihe nach planen. Jedes sucht den schnellsten Weg (Zeit, Feld, Spur), ohne die schon geplanten zu berühren.
   Verschiedene Reihenfolgen durchprobieren und die beste behalten. */
import * as G from "../src/engine/engstelle.js";
import { level } from "../src/levels/engstellen.js";

const TEILE = 10;
/* Plan für i neben den fertigen Plänen. Liefert { v, zug: [{ s, ov }] pro Minute } oder null */
function einzeln(K, i, fertige, warten, bis = 45, wege = 6) {
  /* Fahrzeuge, die noch keinen Plan haben, stehen am Start im Weg, bis sie selbst losfahren: sie zählen als stehend nur in Minute 0 */
  const start = K.wege[i].slice(0, wege).map((w, v) => ({ v, s: 0, ov: 0, vor: null }));
  let schicht = start;
  const lage = (p, t) => p.zug[Math.min(t, p.zug.length - 1)];
  for (let t = 0; t < bis; t++) {
    const neu = new Map(),
      nah = fertige.filter(p => t < p.zug.length - 1);
    for (const q of schicht) {
      const w = K.wege[i][q.v];
      let max = Math.min(G.stab(w, q.s), w.ziel - q.s);
      for (const h of w.zu) if (t >= h.von && t < h.bis && q.s <= h.s && q.s + max > h.s) max = h.s - q.s;
      const d = [];
      for (let k = max; k >= 0; k--) d.push(k);
      if (warten && q.s > 1) d.push(-Math.min(w.rv, q.s));
      for (const k of d)
        for (const l of Math.abs(k) >= 2 ? [0, 1] : [q.ov]) {
          const s = q.s + k,
            key = q.v * 4096 + s * 2 + l;
          if (neu.has(key)) continue;
          if (frei(q, k, l, t, nah)) {
            const z = { v: q.v, s, ov: l, vor: q };
            if (s >= w.ziel) return spur(z);
            neu.set(key, z);
          }
        }
    }
    schicht = [...neu.values()];
    if (!schicht.length) return null;
  }
  return null;
  function frei(q, k, l, t, nah) {
    for (const p of nah) {
      const a = lage(p, t),
        b = lage(p, t + 1),
        A0 = K.koerper(i, q.v, q.s, q.ov),
        B0 = K.koerper(p.i, p.v, a.s, a.ov);
      if (Math.hypot(A0.cx - B0.cx, A0.cy - B0.cy) > 170 + 30 * (Math.abs(k) + Math.abs(b.s - a.s))) continue;
      for (let u = 1; u <= TEILE; u++)
        if (
          K.beruehrt(
            K.koerper(i, q.v, q.s + (k * u) / TEILE, q.ov + ((l - q.ov) * u) / TEILE),
            K.koerper(p.i, p.v, a.s + ((b.s - a.s) * u) / TEILE, a.ov + ((b.ov - a.ov) * u) / TEILE)
          )
        )
          return false;
    }
    return true;
  }
  function spur(z) {
    const zug = [];
    for (let q = z; q; q = q.vor) zug.unshift({ s: q.s, ov: q.ov });
    return { i, v: z.v, zug };
  }
}
export function plane(K, folge) {
  const P = [];
  for (const i of folge) {
    const p = einzeln(K, i, P, true);
    if (!p) return null;
    P.push(p);
  }
  return P.sort((a, b) => a.i - b.i);
}
export const kosten = (K, P) => P.reduce((a, p) => a + p.zug.length - 1 - K.frei[p.i], 0);
export function loese(K, versuche = 24, a = 5) {
  const R = m => Math.floor(((a = (a * 48271) % 2147483647) / 2147483647) * m),
    ids = K.wege.map((w, i) => i);
  let best = null,
    folge = ids.slice().sort((x, y) => K.W.vehicles[y].L - K.W.vehicles[x].L);
  for (let k = 0; k < versuche; k++) {
    const P = plane(K, folge);
    if (P) {
      const w = kosten(K, P);
      if (!best || w < best.w) best = { w, P, folge };
      if (!w) break;
    }
    /* beste Reihenfolge leicht ändern oder ganz neu mischen */
    folge = (best && k % 3 ? best.folge : ids).slice();
    for (let m = 0; m < (best && k % 3 ? 1 : folge.length); m++) {
      const x = R(folge.length),
        y = R(folge.length);
      [folge[x], folge[y]] = [folge[y], folge[x]];
    }
  }
  return best;
}
/* Lösung mit den Spielregeln nachfahren */
export function fahre(K, P) {
  const Z = G.neu(
    K,
    P.map(p => p.v)
  );
  let gebremst = 0;
  while (!G.fertig(Z) && Z.t < 60) {
    P.forEach((p, i) => {
      const a = p.zug[Z.t],
        b = p.zug[Z.t + 1];
      if (!b) return;
      Z.fz[i].w = b.s - a.s;
      Z.fz[i].l = b.ov;
    });
    gebremst += G.minute(K, Z).paare.length;
  }
  return { Z, gebremst };
}
/* Was passiert, wenn alle ohne Steuern losfahren? */
export function ohneSteuern(K) {
  const Z = G.neu(K);
  for (let k = 0; k < 40 && !G.fertig(Z); k++) G.minute(K, Z);
  return { da: Z.fz.filter(f => f.an != null).length, brems: Z.brems, w: G.verloren(K, Z) };
}
/* Wie viel wird in der Lösung wirklich gesteuert? */
export function zaehle(K, P) {
  const z = { links: 0, rueck: 0, halt: 0, langsam: 0, umweg: 0 };
  P.forEach(p => {
    if (p.v) z.umweg++;
    const w = K.wege[p.i][p.v];
    let l = false,
      r = false,
      h = false,
      g = false;
    p.zug.forEach((q, k) => {
      if (!k) return;
      const d = q.s - p.zug[k - 1].s;
      if (q.ov) l = true;
      if (d < 0) r = true;
      else if (!d) h = true;
      else if (d < Math.min(G.stab(w, p.zug[k - 1].s), w.ziel - p.zug[k - 1].s)) g = true;
    });
    z.links += l;
    z.rueck += r;
    z.halt += h;
    z.langsam += g;
  });
  return z;
}
if (process.argv[1].endsWith("engstellen.mjs")) {
  const arten = (process.argv[2] || "Auto,Velo,Lastwagen").split(","),
    sek = +(process.argv[3] || 30),
    hind = JSON.parse(process.argv[5] || "[]");
  let a = +(process.argv[4] || 1) * 7919 + 13;
  const R = m => Math.floor(((a = (a * 48271) % 2147483647) / 2147483647) * m),
    links = ["Schulhaus", "Mühle", "Spital", "Hof", "Säge"],
    rechts = ["Post", "Kirche", "Werft", "Bäckerei", "Gärtnerei", "Bahnhof", "Schwimmbad"],
    treffer = [],
    ende = Date.now() + sek * 1000;
  let vers = 0;
  while (Date.now() < ende) {
    vers++;
    const von = new Set(),
      fz = arten.map((art, i) => {
        const [A, B] = i % 2 ? [rechts, links] : [links, rechts];
        let s = A[R(A.length)];
        for (let g = 0; von.has(s) && g < 20; g++) s = A[R(A.length)];
        von.add(s);
        return [art, "P" + i, s, B[R(B.length)]];
      });
    if (von.size < arten.length) continue;
    const K = G.vorbereiten(level(fz, null, hind));
    if (K.W.errors.length) continue;
    const o = ohneSteuern(K);
    if (o.da > arten.length - 2) continue;
    const r = loese(K, 8);
    if (!r) continue;
    const z = zaehle(K, r.P);
    treffer.push({
      fz,
      r,
      o,
      z,
      note:
        (arten.length - o.da) * 2 +
        (z.links + z.rueck + z.halt + z.langsam + z.umweg) * 2 +
        Math.min(3, z.links) * 2 -
        Math.max(0, r.w - 10)
    });
  }
  treffer.sort((x, y) => y.note - x.note);
  console.log(vers, "Versuche");
  treffer.slice(0, 4).forEach(t => {
    console.log(
      `beste ${t.r.w} · an ${t.r.P.map(p => p.zug.length - 1)} · Wege ${t.r.P.map(p => p.v)} · ohne Steuern da ${t.o.da} · ${JSON.stringify(t.z)}\n   ${t.fz.map(q => q.join(" ")).join(" | ")}`
    );
  });
}
