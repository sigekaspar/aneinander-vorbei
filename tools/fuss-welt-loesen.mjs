/* Welt «Zu Fuss»: sucht für jedes Level eine Lösung (Leute und Fahrzeuge zusammen, mit grauem Verkehr) und schlägt Wunschzeiten vor.
   Leute: gemeinsame Wegplanung mit Vorrang in zufälliger Reihenfolge, jede Runde neu. Fahrzeuge: so schnell, wie es ohne Hupen geht.
   node tools/fuss-welt-loesen.mjs [strecke|kachel|waben] [Nummer] [Sekunden] [schreiben]   */
import { writeFileSync } from "node:fs";
import * as EW from "../src/engine/welt.js";
import * as EH from "../src/engine/wabe.js";
import * as P from "../src/engine/welt-fuss.js";
import { fussLevels } from "../src/levels/fuss-welt.js";

const { TAKTE, WARTEN } = P;
/* Entfernung aller Felder zu einem Ziel */
function felder(K, i, z) {
  const d = new Map([[z + "", 0]]),
    Q = [z];
  for (let q = 0; q < Q.length; q++) {
    const [x, y] = Q[q],
      n = d.get(x + "," + y);
    K.RICHT.forEach(([a, b]) => {
      const k = x + a + "," + (y + b);
      if (!d.has(k) && K.passt(i, x + a, y + b)) (d.set(k, n + 1), Q.push([x + a, y + b]));
    });
  }
  return d;
}
/* Weg für i ab Takt 0, ohne die schon geplanten Wege zu berühren. belegt(x, y, von, bis) → true, wenn dort jemand ist */
function weg(K, D, i, f, belegt, zu, grenze = 9000) {
  const A = K.L[i],
    d = TAKTE / A.schritte,
    L = A.halte.length,
    nach = A.halte.map((z, k) => A.halte.slice(k + 1).reduce((s, q, m) => s + D[i][k + 1 + m].get(A.halte[k + m] + ""), 0)),
    h = (x, y, k) => D[i][k].get(x + "," + y) + nach[k],
    eimer = [],
    rein = (n, p) => (eimer[p] = eimer[p] || []).push(n),
    da = new Set();
  let n0 = { x: f.x, y: f.y, h: f.h, t: 0, v: null, r: null };
  rein(n0, h(f.x, f.y, f.h));
  let zahl = 0,
    beste = n0,
    bw = 1e9;
  for (let p = 0; p < 600; p++)
    while (eimer[p] && eimer[p].length) {
      const n = eimer[p].pop();
      let k = n.h;
      const z = A.halte[k];
      if (n.x === z[0] && n.y === z[1]) {
        if (++k === L) return pfad(n);
        n.h = k;
      }
      const s = n.x + "," + n.y + "," + k + "," + n.t;
      if (da.has(s)) continue;
      da.add(s);
      const w = h(n.x, n.y, k);
      if (w < bw) ((bw = w), (beste = n));
      if (++zahl > grenze) return pfad(beste);
      [...K.RICHT, [0, 0]].forEach(([a, b], r) => {
        const x = n.x + a,
          y = n.y + b,
          warten = r === K.RICHT.length;
        if (!warten && !D[i][k].has(x + "," + y)) return;
        if (belegt(x, y, n.t * d, (n.t + 1) * d)) return;
        if (!warten && n.t < A.schritte && zu(n, x, y)) return;
        rein({ x, y, h: k, t: n.t + 1, v: n, r: warten ? WARTEN : r }, n.t + 1 + h(x, y, k));
      });
    }
  return pfad(beste);
  function pfad(n) {
    const o = [];
    for (; n; n = n.v) o.unshift(n);
    return o;
  }
}
export function lauf(txt, E, zufall, maxR = 45) {
  const W = E.parseWorld(txt);
  if (W.errors.length) throw new Error(W.errors.join(" · "));
  const K = P.vorbereiten(W, E);
  if (K.fehler.length) throw new Error(K.fehler.join(" · "));
  W.regelB = true;
  const D = K.L.map((f, i) => f.halte.map(z => felder(K, i, z)));
  let F = P.neu(K),
    S = E.newStates(W),
    N = E.npcSpawn(W, S, E.newNpc(W), W.start),
    ordnung = K.L.map((_, i) => i).sort(() => zufall() - 0.5);
  const an = W.vehicles.map(() => null),
    protokoll = [],
    geduld = W.vehicles.map(() => (zufall() < 0.5 ? 0 : Math.floor(zufall() * 6)));
  for (let r = 0; r < maxR; r++) {
    W.fussSperren = P.wartend(K, F).map(k => P.zebraZone(K, k));
    const NP = E.npcPlan(W, S, N, r);
    W._npcT = NP.T;
    W.fussSperren = null;
    /* Zebrastreifen, die in dieser Runde nicht betreten werden dürfen */
    const zu = new Set();
    K.zebra.forEach((_, k) => {
      const z = P.zebraZone(K, k).zone;
      if (W.vehicles.some((v, i) => !S[i].gone && !S[i].lot && E.touch(E.bodyAt(v, S[i].s, S[i].ln || 0), z))) zu.add(k);
      (W.traffic || []).forEach((v, i) => {
        if (!E.npcActive(N[i])) return;
        for (let q = 0; q <= (NP.sp[i] || 0) + 1e-6; q += 0.25) if (E.touch(E.bodyAt(v, N[i].s + q), z)) return zu.add(k);
      });
    });
    if (r && zufall() < 0.15) ordnung = ordnung.slice().sort(() => zufall() - 0.5);
    const wege = [],
      plan = K.L.map(() => []);
    ordnung.forEach(i => {
      if (F[i].an != null) return;
      const besetzt = new Map();
      wege.forEach(({ j, w }) => {
        const d = TAKTE / K.L[j].schritte;
        w.forEach((n, k) => {
          const ende = k === w.length - 1 ? (w.fertig ? n.t * d : 1e9) : (n.t + 1) * d;
          K.felder(j, n.x, n.y).forEach(([a, b]) => {
            const q = a + "," + b;
            (besetzt.get(q) || besetzt.set(q, []).get(q)).push([n.t * d, ende]);
          });
        });
      });
      /* wer noch nicht geplant ist, steht am Anfang der Runde noch da */
      ordnung.forEach(j => {
        if (j === i || F[j].an != null || wege.some(w => w.j === j)) return;
        K.felder(j, F[j].x, F[j].y).forEach(([a, b]) => {
          const q = a + "," + b;
          (besetzt.get(q) || besetzt.set(q, []).get(q)).push([0, TAKTE / 4]);
        });
      });
      const belegt = (x, y, a, b) =>
        K.felder(i, x, y).some(([u, v]) => (besetzt.get(u + "," + v) || []).some(([p, q]) => p <= b && q >= a));
      const w = weg(K, D, i, F[i], belegt, (n, x, y) => K.zebras(i, x, y).some(k => zu.has(k) && !K.zebras(i, n.x, n.y).includes(k)));
      const e = w[w.length - 1],
        z = K.L[i].halte[K.L[i].halte.length - 1];
      w.fertig = e.x === z[0] && e.y === z[1] && e.h >= K.L[i].halte.length - 1;
      wege.push({ j: i, w });
      plan[i] = w.slice(1, 1 + K.L[i].schritte).map(n => n.r);
    });
    /* so eingeben wie im Spiel: eine Person nach der anderen, nur Schritte, die gehen */
    const ein = K.L.map(() => []);
    let offen = ordnung.filter(i => plan[i].length),
      weiter = true;
    while (weiter && offen.length) {
      weiter = false;
      for (const i of offen) {
        const probe = ein.map((q, j) => (j === i ? plan[i] : q)),
          R = P.runde(K, F, probe);
        if (R.gemacht.every((g, j) => g === probe[j].length)) {
          ein[i] = plan[i];
          offen = offen.filter(j => j !== i);
          weiter = true;
          break;
        }
      }
    }
    offen.forEach(i => {
      for (const s of plan[i]) {
        ein[i].push(s);
        const R = P.runde(K, F, ein);
        if (!R.gemacht.every((g, j) => g === ein[j].length)) {
          ein[i].pop();
          break;
        }
      }
    });
    const R = P.runde(K, F, ein);
    W.fussSperren = R.zebras.map(k => P.zebraZone(K, k));
    /* Fahrzeuge */
    const wahl = W.vehicles.map((v, i) =>
        (S[i].gone
          ? [0]
          : E.allowed(W, v, S[i], false)
              .list.filter(s => s >= 0)
              .slice(-4)
              .concat(0)
        ).filter((s, k, a) => a.indexOf(s) === k)
      ),
      alle = [];
    (function rek(i, sp) {
      if (i === wahl.length) return void alle.push(sp);
      wahl[i].forEach(s => (geduld[i] > r && s ? null : rek(i + 1, sp.concat(s))));
    })(0, []);
    alle.sort((a, b) => b.reduce((s, x) => s + x, 0) - a.reduce((s, x) => s + x, 0) || zufall() - 0.5);
    const lp = W.vehicles.map(() => 0);
    let gut = null;
    for (const sp of alle.slice(0, 500)) {
      if (E.kreiselRegel && E.kreiselRegel(W, S, sp, null).length) continue;
      const q = E.simulate(W, S, sp, 10, r, lp, { N, sp: NP.sp });
      if (!q.fail) {
        gut = { sp, q };
        break;
      }
    }
    if (!gut) return { grund: "Fahrzeuge blockiert in Runde " + r };
    W.fussSperren = null;
    S = E.applyMove(W, S, gut.sp, gut.q.s1, lp, r);
    S.forEach((s, i) => s.arrived && an[i] == null && (an[i] = W.start + r + 1));
    F = P.danach(K, F, R, W.start + r + 1);
    N = E.npcSpawn(W, S, E.npcApply(W, N, NP.sp), W.start + r + 1);
    protokoll.push({ sp: gut.sp, plan: ein });
    if (P.fertig(F) && S.every(s => s.arrived)) return { runden: r + 1, an, leute: F.map(f => f.an), protokoll, W, K };
  }
  return { grund: "zu lang", F, S: S.map(s => s.s + (s.arrived ? "✓" : "")) };
}
export const wuerfel = a => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
if (process.argv[1] && process.argv[1].endsWith("fuss-welt-loesen.mjs")) {
  const [, , form, nr, sek = "20", schreiben] = process.argv,
    hm = m => Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
  for (const f of form ? [form] : ["strecke", "kachel", "waben"])
    fussLevels(f).forEach((txt, n) => {
      if (nr && nr !== "0" && +nr !== n + 1) return;
      const t0 = Date.now(),
        E = f === "waben" ? EH : EW,
        name = txt.match(/^name: (.*)$/m)[1];
      let best = null,
        laeufe = 0,
        gut = 0,
        grund = {},
        summen = [];
      while (Date.now() - t0 < +sek * 1000) {
        const q = lauf(txt, E, wuerfel(++laeufe));
        if (!q.runden) {
          grund[q.grund] = (grund[q.grund] || 0) + 1;
          if (process.env.ZEIG) console.log(JSON.stringify([q.F, q.S]));
          continue;
        }
        gut++;
        const summe = q.leute.concat(q.an).reduce((a, b) => a + b, 0) + q.runden;
        summen.push(q.runden);
        if (!best || summe < best.summe) best = { ...q, summe, lauf: laeufe };
      }
      console.log(
        `${name}: ${gut}/${laeufe} gelöst, Runden ${Math.min(...summen)}–${Math.max(...summen)}`,
        best
          ? best.K.L.map((p, i) => `${p.name} ${hm(best.leute[i])}`)
              .concat(best.W.vehicles.map((v, i) => `${v.person} ${hm(best.an[i])}`))
              .join(", ")
          : JSON.stringify(grund)
      );
      if (best && schreiben) {
        /* leicht +4, mittel +3, schwer +2 Minuten */
        const plus = { leicht: 4, mittel: 3, schwer: 2 }[txt.match(/^stufe: (.*)$/m)[1]] || 3;
        let neu = txt;
        const frist = (key, wer, um) =>
          (neu = neu.replace(new RegExp(`^(${key}: [^|]*\\| ${wer} \\|[^|]*\\| )[\\d:]+`, "m"), (_, a) => a + hm(um + plus)));
        best.K.L.forEach((p, i) => frist("zufuss", p.name, best.leute[i]));
        best.W.vehicles.forEach((v, i) => frist("fahrzeug", v.person, best.an[i]));
        writeFileSync(`/tmp/frist-${f}-${n}.json`, JSON.stringify({ alt: txt, neu, lauf: best.lauf, protokoll: best.protokoll }));
      }
    });
}
