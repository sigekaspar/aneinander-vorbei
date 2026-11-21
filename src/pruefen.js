/* Testmodus «🔍 Prüfen»: schaut eine selbst gebaute Strasse oder Welt durch
   und meldet, was nicht geht – und ob sie lösbar ist. */
import * as S from "./engine/strasse.js";
import * as W from "./engine/welt.js";

let lastYield = 0,
  noYield = false;
export const setNoYield = v => {
  noYield = v;
};
const pause = () => {
  if (noYield) return null;
  const n = performance.now();
  if (n - lastYield < 40) return null;
  lastYield = n;
  return new Promise(r => setTimeout(r, 0));
};
const fmt = t => S.fmtTime(t);

function parse(art, txt) {
  return art === "strasse" ? S.parseLevel(txt) : W.parseWorld(txt);
}
/* nur das i-te Fahrzeug behalten */
function soloText(txt, i, key) {
  let k = -1;
  return txt
    .split("\n")
    .filter(l => {
      if (/^sperrung\s*:/.test(l) && /räumt=/.test(l)) return new RegExp("räumt=" + key, "i").test(l); // nur der Retter räumt
      return !/^fahrzeug\s*:/.test(l) || ++k === i;
    })
    .join("\n");
}
const label = v => `${v.t && v.t.n ? v.t.n : "Fahrzeug"}${v.person ? " von " + v.person : ""}`;

/* Strahlsuche in kleinen Happen, damit die Seite nicht einfriert */
async function beam(art, L, { K = 40, samp = 150, maxR = 45, until }) {
  const E = art === "strasse" ? S : W,
    V = L.vehicles,
    big = V.length >= 6 && K <= 40 /* viele Fahrzeuge: weniger Zufall, dafür die gezielten Vorschläge */,
    pos = st => (art === "strasse" ? st.x : st.s);
  if (big) {
    K = 14;
    samp = 40;
  }
  let rnd = 7;
  const rand = () => {
    rnd = (rnd * 16807) % 2147483647;
    return rnd / 2147483647;
  };
  const rem = (v, st) => {
    if (st.arrived) return 0;
    if (art === "strasse") return S.lowerBound ? S.lowerBound(L, v, st) : 1;
    let m = 0;
    v.route.S.forEach(p => {
      m = Math.max(m, Math.floor(p.v / 10));
    });
    const vm = Math.max(1, Math.min(v.t.max, m));
    return Math.max(1, Math.ceil((v.goal - st.s - 1e-6) / vm) + (v.stops.length - st.stopIdx));
  };
  const score = (st, r) => {
    let sc = 0;
    V.forEach((v, i) => {
      const lb = rem(v, st[i]);
      sc += lb * 10;
      if (v.deadline != null && L.start + r + lb > v.deadline) sc += 400 * (L.start + r + lb - v.deadline);
    });
    return sc;
  };
  let fr = [{ st: E.newStates(L) }];
  const seen = new Set();
  /* Wo stossen die Versuche zusammen? Später in der Suche zählt mehr. Ergibt die Stelle, wo es am meisten klemmt. */
  const jam = new Map();
  const noteFail = (st, sp, res, r) => {
    const ids = (res.fail && (res.fail.ids || res.fail.who)) || [];
    if (!ids.length) return;
    const i = ids[0],
      v = V[i];
    let key, at;
    try {
      if (art === "strasse") {
        const x = Math.round(S.posAt(L, st, sp, res.t, r - 1)[i] / 30) * 30;
        key = "x" + x;
        at = { x, veh: ids.slice(0, 2) };
      } else {
        const s = W.posAt(L, st, sp, res.t, r - 1)[i],
          B = W.bodyAt(v, s, st[i].ln || 0),
          t = B.tile;
        if (!t) return;
        key = t.x + "," + t.y;
        at = { tile: [t.x, t.y], veh: ids.slice(0, 2) };
      }
    } catch (e) {
      return;
    }
    const o = jam.get(key) || { n: 0, at };
    o.n += r;
    jam.set(key, o);
  };
  const jamAt = () => {
    let best = null;
    jam.forEach(o => {
      if (!best || o.n > best.n) best = o;
    });
    return best ? best.at : null;
  };
  for (let r = 1; r <= maxR; r++) {
    const next = [];
    for (const node of fr) {
      const st = node.st;
      if (performance.now() > until) {
        if (globalThis.DBGP) console.log("timeout at", r, fr.length);
        return { rounds: null, timeout: true, jam: jamAt() };
      }
      const opts = V.map((v, i) => {
        const al = E.allowed(L, v, st[i], true).list,
          cur = st[i].ln || 0,
          fw = al.filter(s => s > 0).reverse();
        let o = fw.map(s => [s, cur]).concat([[0, cur]]);
        if (!v.t.fixed) o = o.concat(fw.map(s => [s, cur === 1 ? 0 : 1]));
        if (v.t.bus) o = o.concat(fw.map(s => [s, cur === -1 ? 0 : -1]));
        return o.concat(al.filter(s => s < 0).map(s => [s, cur]));
      });
      const total = opts.reduce((a, o) => a * o.length, 1);
      let combos;
      if (total <= samp) combos = opts.reduce((a, l) => a.flatMap(c => l.map(s => c.concat([s]))), [[]]);
      else {
        combos = [];
        const pick = o => {
          if (rand() < 0.55) {
            let j = 0;
            while (j < o.length - 1 && rand() < 0.45) j++;
            return o[j];
          }
          return o[Math.floor(rand() * o.length)];
        };
        for (let k = 0; k < samp; k++) combos.push(opts.map(pick));
      }
      /* Gezielte Vorschläge (wichtig bei vielen Fahrzeugen, wo Zufall fast immer zusammenstösst):
         alle so schnell wie möglich; wer dabei zusammenstösst, gibt nach (langsamer oder warten). Mehrmals, mit wechselndem Nachgeben. */
      const sim = (sp, lp) => (art === "strasse" ? S.simulate(L, st, sp, 4, r - 1, lp) : W.simulate(L, st, sp, 3, r - 1, lp));
      const known = new Map();
      if (total > samp)
        for (let rep = 0; rep < Math.min(8, 2 + V.length); rep++) {
          const k = opts.map(() => 0),
            lim = 4 * V.length;
          for (let t = 0; t < lim; t++) {
            const cmb = opts.map((o, i) => o[k[i]]),
              sp = cmb.map(c => c[0]),
              lp = cmb.map(c => c[1]),
              res = sim(sp, lp);
            if (res.fail) noteFail(st, sp, res, r);
            if (!res.fail) {
              known.set(cmb.map(c => c.join(",")).join(";"), res);
              combos.unshift(cmb);
              break;
            }
            const ids = (res.fail.ids || res.fail.who || []).filter(i => opts[i] && opts[i][k[i]][0] !== 0);
            if (!ids.length) break;
            const i = rep === 0 ? ids[ids.length - 1] : ids[Math.floor(rand() * ids.length)];
            /* langsamer: nächste kleinere Vorwärts-Geschwindigkeit, sonst warten */
            const o = opts[i],
              cur = o[k[i]][0];
            let j = o.findIndex((q, n) => n > k[i] && q[0] >= 0 && q[0] < cur && q[1] === o[k[i]][1]);
            if (j < 0) j = o.findIndex(q => q[0] === 0);
            if (j < 0) break;
            k[i] = j;
          }
        }
      for (const cmb of combos) {
        const sp = cmb.map(c => c[0]),
          lp = cmb.map(c => c[1]);
        const res = known.get(cmb.map(c => c.join(",")).join(";")) || sim(sp, lp);
        if (res.fail) {
          noteFail(st, sp, res, r);
          continue;
        }
        const n = art === "strasse" ? S.applyMove(L, st, sp, res.x1, lp, r - 1) : W.applyMove(L, st, sp, res.s1, lp, r - 1);
        const key =
          n
            .map(
              s =>
                pos(s).toFixed(2) +
                "/" +
                s.stopIdx +
                "/" +
                (s.arrived ? 1 : 0) +
                (s.gone ? "g" : "") +
                "/" +
                (s.ln || 0) +
                "/" +
                (s.clr || 0)
            )
            .join(";") +
          "|" +
          r;
        if (seen.has(key)) continue;
        seen.add(key);
        const late = V.some((v, i) => v.deadline != null && !n[i].arrived && L.start + r + rem(v, n[i]) > v.deadline);
        if (n.every(s => s.arrived) && !late) return { rounds: r };
        if (!late) next.push({ st: n, sc: score(n, r) });
      }
      const pz = pause();
      if (pz) await pz;
    }
    next.sort((a, b) => a.sc - b.sc);
    if (globalThis.DBGP) console.log("Runde", r, "Kandidaten", next.length, Math.round(performance.now()), "best", next[0] && next[0].sc);
    fr = next.slice(0, K);
    if (!fr.length) return { rounds: null, jam: jamAt() };
  }
  return { rounds: null, jam: jamAt() };
}

/* Ergebnis: Liste von {t, kind:"bad"|"good"|"warn", at?}. at sagt, wo es klemmt (für die Markierung auf der Karte):
   {tile:[x,y]} Kachel, {x} Stelle auf der Strasse (cm×10), {veh:[i,…]} Fahrzeuge beim Start */
export async function pruefen(art, txt, { ms = 8000 } = {}) {
  const until = performance.now() + ms,
    out = [],
    bad = (t, at) => out.push(at ? { t, kind: "bad", at } : { t, kind: "bad" }),
    warn = (t, at) => out.push(at ? { t, kind: "warn", at } : { t, kind: "warn" });
  const L = parse(art, txt);
  if (L.errors.length) {
    L.errors.slice(0, 4).forEach(e => bad(e));
    return out;
  }
  if (!L.vehicles.length) {
    bad("Es gibt noch kein Fahrzeug.");
    return out;
  }
  const E = art === "strasse" ? S : W;
  // 0. Orte nicht auf Wendeplatz, Haltestelle oder Ausweichstelle
  if (art === "welt")
    W.ortKonflikte(L).forEach(k =>
      bad(
        `Der Ort „${k.p.name}“ ${k.why} (Kachel ${W.kachelName(k.p.x, k.p.y)}). Dort darf kein Ort sein – eine Kachel weiter oder auf die andere Strassenseite setzen.`,
        { tile: [k.p.x, k.p.y] }
      )
    );
  // 1. Kommt jedes Fahrzeug um die Kurven? (nur Welt: lange Fahrzeuge in engen Kurven)
  /* auch Linienbusse (Meldung 20.11.2026: Bus F kam nicht durch, Prüfen sagte nichts) */
  if (art === "welt")
    L.vehicles.forEach((v, i) => {
      if (!v.route) return;
      for (let s = 0; s <= v.goal; s += 0.5) {
        const B = W.bodyAt(v, s, 0);
        if (!B.ok) {
          const t = B.tile;
          bad(
            `${label(v)} kommt nicht um die Kurve${t ? ` (Kachel ${W.kachelName(t.x, t.y)})` : ""}.`,
            t ? { tile: [t.x, t.y] } : { veh: [i] }
          );
          return;
        }
      }
    });
  if (art === "strasse")
    L.vehicles.forEach((v, i) => {
      const sg = Math.sign(v.goal - v.x) || 1,
        ovs = [0, 1].concat(v.t.bus ? [-1] : []);
      for (let x = v.x; sg * (v.goal - x) >= 0; x += (sg * S.FELD) / 2)
        if (!ovs.some(o => S.placeY(L, v, x, o).ok)) {
          bad(`${label(v)} passt bei ${Math.round(x / 10)} cm nicht durch – zu breit für diese Stelle.`, { x, veh: [i] });
          return;
        }
    });
  // 2. Stehen zwei schon beim Start aufeinander?
  {
    const st = E.newStates(L),
      z = L.vehicles.map(() => 0),
      res = art === "strasse" ? S.simulate(L, st, z, 4, 0, z) : W.simulate(L, st, z, 3, 0, z);
    if (res.fail && res.fail.type !== "late") {
      const ids = res.fail.ids || res.fail.who || [];
      bad(
        ids.length >= 2
          ? `${label(L.vehicles[ids[0]])} und ${label(L.vehicles[ids[1]])} stehen aufeinander.`
          : "Zwei Fahrzeuge stehen schon beim Start aufeinander.",
        ids.length ? { veh: ids.slice(0, 2) } : null
      );
    }
  }
  if (out.length) return out;
  // 3. Schafft jedes Fahrzeug seine Frist, wenn es allein unterwegs ist?
  let soloOffen = false;
  for (let i = 0; i < L.vehicles.length; i++) {
    const v = L.vehicles[i];
    if (performance.now() > until) {
      soloOffen = true;
      break;
    }
    const Ls = parse(art, soloText(txt, i, v.key));
    if (Ls.errors.length || !Ls.vehicles.length) continue;
    const all = { rev: [0], bus: [0], until: Math.min(until, performance.now() + 1500) },
      r = E.solve(Ls, 45, 3e4, [0], all);
    if (r === undefined) soloOffen = true;
    if (r === null) {
      const dl = Ls.vehicles[0].deadline;
      Ls.vehicles[0].deadline = null;
      all.until = Math.min(until, performance.now() + 1500);
      const r2 = E.solve(Ls, 45, 3e4, [0], all);
      if (r2 === undefined) {
        soloOffen = true;
        continue;
      }
      if (r2 === null) bad(`${label(v)} kommt allein nicht ans Ziel.`, { veh: [i] });
      else
        bad(`${label(v)} schafft die Frist ${fmt(dl)} nicht allein (braucht ${r2} Runden, ankommen um ${fmt(L.start + r2)}).`, {
          veh: [i]
        });
    }
    const pz = pause();
    if (pz) await pz;
  }
  if (out.length) return out;
  // 4. Zusammen lösbar?
  const quick = E.solve(L, 45, 1.2e5, [], { until: performance.now() + Math.min(2500, (until - performance.now()) * 0.35) });
  if (quick != null) {
    out.push({ t: `Lösbar – schnellste Lösung in ${quick} Runden.`, kind: "good" });
    return out;
  }
  let b = await beam(art, L, { until });
  if (b.rounds == null && !b.timeout && performance.now() < until - 1500) b = await beam(art, L, { until, K: 140, samp: 300 });
  /* Wo klemmt es am meisten? (Stelle, an der die Versuche am häufigsten zusammenstossen) */
  const J = b.jam,
    wo = !J
      ? ""
      : J.tile
        ? ` Am meisten klemmt es bei Kachel ${W.kachelName(J.tile[0], J.tile[1])}${J.veh && J.veh.length > 1 ? ` (${label(L.vehicles[J.veh[0]])} und ${label(L.vehicles[J.veh[1]])})` : ""}.`
        : ` Am meisten klemmt es bei ${Math.round(J.x / 10)} cm${J.veh && J.veh.length > 1 ? ` (${label(L.vehicles[J.veh[0]])} und ${label(L.vehicles[J.veh[1]])})` : ""}.`;
  if (b.rounds != null) out.push({ t: `Lösbar – schnellste gefundene Lösung: ${b.rounds} Runden.`, kind: "good" });
  else if (b.timeout)
    warn(
      `Nicht fertig geprüft – ${art === "strasse" ? "die Strasse" : "die Welt"} ist gross. ${soloOffen ? "Ich konnte nicht jedes Fahrzeug allein ausprobieren, und zusammen" : "Allein schafft es jedes Fahrzeug; zusammen"} habe ich in der Zeit keine Lösung gefunden.` +
        wo,
      J
    );
  else
    bad(
      "Keine Lösung gefunden – wahrscheinlich nicht lösbar: Zusammen schaffen es nicht alle rechtzeitig. Fristen lockern oder Platz zum Ausweichen schaffen." +
        wo,
      J
    );
  return out;
}
