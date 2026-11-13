/* Testmodus «🔍 Prüfen»: schaut eine selbst gebaute Strasse oder Welt durch
   und meldet, was nicht geht – und ob sie lösbar ist. */
import * as S from "./engine/strasse.js";
import * as W from "./engine/welt.js";

let lastYield = 0;
const pause = () => { const n = performance.now(); if (n - lastYield < 40) return null; lastYield = n; return new Promise(r => setTimeout(r, 0)); };
const fmt = t => S.fmtTime(t);

function parse(art, txt) { return art === "strasse" ? S.parseLevel(txt) : W.parseWorld(txt); }
/* nur das i-te Fahrzeug behalten */
function soloText(txt, i) { let k = -1; return txt.split("\n").filter(l => !/^fahrzeug\s*:/.test(l) || ++k === i).join("\n"); }
const label = v => `${v.t && v.t.n ? v.t.n : "Fahrzeug"}${v.person ? " von " + v.person : ""}`;

/* Strahlsuche in kleinen Happen, damit die Seite nicht einfriert */
async function beam(art, L, { K = 40, samp = 150, maxR = 45, until }) {
  const E = art === "strasse" ? S : W, V = L.vehicles, pos = st => art === "strasse" ? st.x : st.s;
  let rnd = 7; const rand = () => { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; };
  const rem = (v, st) => { if (st.arrived) return 0; if (art === "strasse") return S.lowerBound ? S.lowerBound(L, v, st) : 1;
    let m = 0; v.route.S.forEach(p => { m = Math.max(m, Math.floor(p.v / 10)); }); const vm = Math.max(1, Math.min(v.t.max, m)); return Math.max(1, Math.ceil((v.goal - st.s - 1e-6) / vm) + (v.stops.length - st.stopIdx)); };
  const score = (st, r) => { let sc = 0; V.forEach((v, i) => { const lb = rem(v, st[i]); sc += lb * 10; if (v.deadline != null && L.start + r + lb > v.deadline) sc += 400 * (L.start + r + lb - v.deadline); }); return sc; };
  let fr = [{ st: E.newStates(L) }]; const seen = new Set();
  for (let r = 1; r <= maxR; r++) { const next = [];
    for (const node of fr) { const st = node.st;
      if (performance.now() > until) { if (globalThis.DBGP) console.log("timeout at", r, fr.length); return { rounds: null, timeout: true }; }
      const opts = V.map((v, i) => { const al = E.allowed(L, v, st[i], true).list, cur = st[i].ln || 0, fw = al.filter(s => s > 0).reverse();
        let o = fw.map(s => [s, cur]).concat([[0, cur]]); if (!v.t.fixed) o = o.concat(fw.map(s => [s, cur === 1 ? 0 : 1])); if (v.t.bus) o = o.concat(fw.map(s => [s, cur === -1 ? 0 : -1]));
        return o.concat(al.filter(s => s < 0).map(s => [s, cur])); });
      const total = opts.reduce((a, o) => a * o.length, 1); let combos;
      if (total <= samp) combos = opts.reduce((a, l) => a.flatMap(c => l.map(s => c.concat([s]))), [[]]);
      else { combos = []; const pick = o => { if (rand() < .55) { let j = 0; while (j < o.length - 1 && rand() < .45) j++; return o[j]; } return o[Math.floor(rand() * o.length)]; };
        for (let k = 0; k < samp; k++) combos.push(opts.map(pick)); }
      for (const cmb of combos) { const sp = cmb.map(c => c[0]), lp = cmb.map(c => c[1]);
        const res = art === "strasse" ? S.simulate(L, st, sp, 4, r - 1, lp) : W.simulate(L, st, sp, 3, r - 1, lp);
        if (res.fail) continue; const n = art === "strasse" ? S.applyMove(L, st, sp, res.x1, lp, r - 1) : W.applyMove(L, st, sp, res.s1, lp, r - 1);
        const key = n.map(s => pos(s).toFixed(2) + "/" + s.stopIdx + "/" + (s.arrived ? 1 : 0) + (s.gone ? "g" : "") + "/" + (s.ln || 0) + "/" + (s.clr || 0)).join(";") + "|" + r;
        if (seen.has(key)) continue; seen.add(key);
        const late = V.some((v, i) => v.deadline != null && !n[i].arrived && L.start + r + rem(v, n[i]) > v.deadline);
        if (n.every(s => s.arrived) && !late) return { rounds: r };
        if (!late) next.push({ st: n, sc: score(n, r) }); }
      const pz = pause(); if (pz) await pz; }
    next.sort((a, b) => a.sc - b.sc); fr = next.slice(0, K); if (!fr.length) return { rounds: null };
  }
  return { rounds: null };
}

/* Ergebnis: Liste von {t, kind:"bad"|"good"|"warn"} */
export async function pruefen(art, txt, { ms = 8000 } = {}) {
  const until = performance.now() + ms, out = [], bad = t => out.push({ t, kind: "bad" }), warn = t => out.push({ t, kind: "warn" });
  const L = parse(art, txt);
  if (L.errors.length) { L.errors.slice(0, 4).forEach(bad); return out; }
  if (!L.vehicles.length) { bad("Es gibt noch kein Fahrzeug."); return out; }
  const E = art === "strasse" ? S : W;
  // 1. Kommt jedes Fahrzeug um die Kurven? (nur Welt: lange Fahrzeuge in engen Kurven)
  if (art === "welt") L.vehicles.forEach(v => { if (!v.route || v.line) return;
    for (let s = 0; s <= v.goal; s += .5) { const B = W.bodyAt(v, s, 0); if (!B.ok) { const t = B.tile; bad(`${label(v)} kommt nicht um die Kurve${t ? ` (Kachel ${t.x},${t.y})` : ""}.`); return; } } });
  // 2. Stehen zwei schon beim Start aufeinander?
  { const st = E.newStates(L), z = L.vehicles.map(() => 0), res = art === "strasse" ? S.simulate(L, st, z, 4, 0, z) : W.simulate(L, st, z, 3, 0, z);
    if (res.fail && res.fail.type !== "late") { const ids = res.fail.ids || res.fail.who || [];
      bad(ids.length >= 2 ? `${label(L.vehicles[ids[0]])} und ${label(L.vehicles[ids[1]])} stehen aufeinander.` : "Zwei Fahrzeuge stehen schon beim Start aufeinander."); } }
  if (out.length) return out;
  // 3. Schafft jedes Fahrzeug seine Frist, wenn es allein unterwegs ist?
  for (let i = 0; i < L.vehicles.length; i++) { const v = L.vehicles[i]; if (performance.now() > until) break;
    const Ls = parse(art, soloText(txt, i)); if (Ls.errors.length || !Ls.vehicles.length) continue;
    const all = { rev: [0], bus: [0], until: Math.min(until, performance.now() + 1500) }, r = E.solve(Ls, 45, 3e4, [0], all);
    if (r == null) { const dl = Ls.vehicles[0].deadline; Ls.vehicles[0].deadline = null; const r2 = E.solve(Ls, 45, 3e4, [0], all);
      if (r2 == null) bad(`${label(v)} kommt allein nicht ans Ziel.`);
      else bad(`${label(v)} schafft die Frist ${fmt(dl)} nicht allein (braucht ${r2} Runden, ankommen um ${fmt(L.start + r2)}).`); }
    const pz = pause(); if (pz) await pz; }
  if (out.length) return out;
  // 4. Zusammen lösbar?
  const quick = E.solve(L, 45, 1.2e5, [], { until: performance.now() + Math.min(2500, (until - performance.now()) * .35) });
  if (quick != null) { out.push({ t: `Lösbar – schnellste Lösung in ${quick} Runden.`, kind: "good" }); return out; }
  let b = await beam(art, L, { until });
  if (b.rounds == null && !b.timeout && performance.now() < until - 1500) b = await beam(art, L, { until, K: 140, samp: 300 });
  if (b.rounds != null) out.push({ t: `Lösbar – schnellste gefundene Lösung: ${b.rounds} Runden.`, kind: "good" });
  else if (b.timeout) warn(`Nicht fertig geprüft – ${art === "strasse" ? "die Strasse" : "die Welt"} ist gross. Allein schafft es jedes Fahrzeug; zusammen habe ich in der Zeit keine Lösung gefunden.`);
  else bad("Keine Lösung gefunden – wahrscheinlich nicht lösbar: Zusammen schaffen es nicht alle rechtzeitig. Fristen lockern oder Platz zum Ausweichen schaffen.");
  return out;
}

/* Kleines Fenster mit dem Ergebnis */
export function showPruefen(list, anchor) {
  let d = document.getElementById("pruefbox"); if (d) d.remove();
  d = document.createElement("div"); d.id = "pruefbox"; d.className = "box pruefbox"; d.setAttribute("role", "status");
  d.innerHTML = `<b>🔍 Prüfen</b><ul>${list.map(m => `<li class="${m.kind}">${m.kind === "good" ? "✓" : m.kind === "warn" ? "…" : "✗"} ${m.t.replace(/[<>&]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c]))}</li>`).join("")}</ul><button type="button" class="small" id="pruefX">OK</button>`;
  document.body.appendChild(d);
  if (anchor) { const r = anchor.getBoundingClientRect(); d.style.top = Math.min(innerHeight - 40, r.bottom + 6) + "px"; }
  d.querySelector("#pruefX").onclick = () => d.remove();
  return d;
}
export function busyPruefen(anchor) { return showPruefen([{ t: "Ich probiere aus …", kind: "warn" }], anchor); }

/* Knopf «Prüfen» (ausführlich) und schnelle Prüfung beim «Fertig» */
let running = false;
export async function runCheck(art, txt, btn, quick, say) {
  if (running) return; running = true;
  try {
    if (quick) { const r = await pruefen(art, txt, { ms: 2500 }); const b = r.filter(m => m.kind === "bad");
      if (b.length) { showPruefen(r, null); say && say("Beim Prüfen ist etwas aufgefallen – siehe Kasten.", "bad"); }
      else if (r.some(m => m.kind === "good")) say && say(r.find(m => m.kind === "good").t, "good"); return; }
    busyPruefen(btn); if (btn) btn.disabled = true;
    const r = await pruefen(art, txt, { ms: 15000 }); showPruefen(r, btn);
  } finally { running = false; if (btn) btn.disabled = false; }
}
