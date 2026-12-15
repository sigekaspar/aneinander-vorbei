/* Am Schluss eines Levels: Ankunftszeiten aller und der schnellste Weg, kurz erklärt (Rückmeldungen 29.11. und 10.12.2026).
   Gilt für alle Welten (Strasse, Zug, Schiff, Flug) und alle Formen (Normal, Kachel, Wabe).
   Der schnellste Weg kommt aus den Musterlösungen: Zug/Schiff/Flug aus *-loesungen.js, Strasse/Kachel/Wabe aus schnellste.js
   (node tools/schnellste.mjs). Die Motoren werden hereingereicht, damit diese Datei klein bleibt. */
import LOES from "./levels/schnellste.js";

const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/* Kennung eines Leveltexts (gleich im Spiel und im Werkzeug) */
export function kennung(txt) {
  const s = String(txt || "")
    .replace(/\r/g, "")
    .trim();
  let h = 5381;
  for (let k = 0; k < s.length; k++) h = ((h * 33) ^ s.charCodeAt(k)) >>> 0;
  return h.toString(36) + "-" + s.length.toString(36);
}

const minuten = n => (n === 1 ? "1 Minute" : n + " Minuten");
const liste = a => (a.length <= 1 ? a.join("") : a.slice(0, -1).join(", ") + " und " + a[a.length - 1]);
const artikel = name => (/(e|ung|heit|keit)$/i.test(name) ? "der" : "dem");
const auf = name => (/gasse$|tunnel$/i.test(name) ? "in " : "auf ") + artikel(name) + " " + name;

/* Aus dem Ablauf (pro Runde und Fahrzeug: fest = stand still, halt = Pflichthalt, done = schon da, wo = Ort, zurueck)
   werden die Wartezeiten: zusammenhängende Runden, in denen ein Fahrzeug steht, ohne dass es muss. */
export function wartezeiten(T, n, start) {
  const W = Array.from({ length: n }, () => []);
  for (let i = 0; i < n; i++) {
    let run = null;
    T.forEach((row, r) => {
      const x = row[i];
      const wartet = x && !x.done && (x.fest || x.schlaufe) && !x.halt;
      if (wartet && run && run.wo === x.wo && run.bis === r - 1) {
        run.n++;
        run.bis = r;
      } else if (wartet) {
        run = { ab: start + r, r0: r, bis: r, n: 1, wo: x.wo || null, schlaufe: !!x.schlaufe };
        W[i].push(run);
      }
      if (x && !x.done && x.zurueck && !W[i].some(w => w.zurueck)) W[i].push({ ab: start + r, r0: r, bis: r, n: 0, wo: x.wo || null, zurueck: true });
    });
    /* wer fährt, während i wartet? (höchstens zwei Namen, sonst keine) */
    W[i].forEach(w => {
      const wer = new Set();
      for (let r = w.r0; r <= w.bis; r++)
        T[r].forEach((y, j) => {
          if (j !== i && y && !y.done && !y.fest && !y.schlaufe) wer.add(j);
        });
      w.fuer = [...wer];
    });
  }
  return W;
}

/* HTML der Auswertung.
   fz: [{ name, du, best, wunsch }] (Uhrzeit in Minuten oder null), warte: aus wartezeiten(), fmt: Minuten → «7:42» */
export function auswertung({ fz, warte, fmt, hinweis = "", wort = "Fahrzeug", treffen = [] }) {
  const hatBest = fz.some(f => f.best != null);
  const zeile = f =>
    `<tr><th scope="row">${esc(f.name)}</th><td>${f.du != null ? fmt(f.du) : "–"}${
      f.wunsch != null && f.du != null ? (f.du <= f.wunsch ? " ✓" : " ⏰") : ""
    }</td>${hatBest ? `<td>${f.best != null ? fmt(f.best) : "–"}</td>` : ""}<td>${f.wunsch != null ? fmt(f.wunsch) : "–"}</td></tr>`;
  /* wer nirgends ankommen muss (z. B. Kontrollschiff), steht nicht in der Tabelle */
  const zeilen = fz.filter(f => f.du != null || f.best != null);
  const tab = `<table class="schnelltab"><thead><tr><th scope="col">${esc(wort)}</th><th scope="col">Ihr</th>${
    hatBest ? '<th scope="col">Schnellster Weg</th>' : ""
  }<th scope="col">Wunschzeit</th></tr></thead><tbody>${zeilen.map(zeile).join("")}</tbody></table>`;
  if (!hatBest)
    return `<details class="schnell" open><summary>🏁 Ankunftszeiten</summary>${tab}<p class="meta">Für diese Karte kennt das Spiel den schnellsten Weg noch nicht.</p></details>`;
  /* Vergleich: wann sind alle da? */
  const ende = a => (a.some(x => x == null) ? null : Math.max(...a));
  const duEnde = ende(zeilen.map(f => f.du)),
    bestEnde = ende(zeilen.map(f => f.best)),
    duSum = zeilen.reduce((a, f) => a + (f.du || 0), 0),
    bestSum = zeilen.reduce((a, f) => a + (f.best || 0), 0);
  let vergleich = "";
  if (duEnde != null && bestEnde != null) {
    if (duEnde < bestEnde || (duEnde === bestEnde && duSum < bestSum))
      vergleich = "Ihr wart sogar schneller als unser schnellster Weg. Super!";
    else if (duEnde === bestEnde && duSum === bestSum) vergleich = "Ihr wart genau so schnell wie der schnellste Weg. Super!";
    else
      vergleich = `Auf dem schnellsten Weg sind alle um ${fmt(bestEnde)} da${
        duEnde !== bestEnde ? `, bei euch waren alle um ${fmt(duEnde)} da` : ""
      }.${duSum > bestSum ? ` Alle Fahrten zusammengezählt sind das ${minuten(duSum - bestSum)} weniger.` : ""}`;
  }
  const saetze = fz.map((f, i) => {
    const w = (warte[i] || []).filter(x => !x.zurueck),
      z = (warte[i] || []).find(x => x.zurueck),
      da = f.best != null ? ` Ankunft ${fmt(f.best)}.` : "";
    const zur = z ? ` Fährt um ${fmt(z.ab)} ein Stück zurück.` : "";
    if (f.best == null && f.du == null) return "";
    if (!w.length && f.allein != null && f.best != null && f.best > f.allein)
      return `<li><b>${esc(f.name)}</b> fährt langsamer, als es allein ginge (${minuten(f.best - f.allein)} länger), damit es aufgeht.${zur}${da}</li>`;
    if (!w.length) return `<li><b>${esc(f.name)}</b> ${f.flug ? "fliegt" : "fährt"} ohne Warten durch.${zur}${da}</li>`;
    /* höchstens drei Stellen nennen, die längsten */
    const gezeigt = w.length > 3 ? w.slice().sort((a, b) => b.n - a.n).slice(0, 3).sort((a, b) => a.ab - b.ab) : w;
    const teile = gezeigt.map((x, k) => {
      const fuer = x.fuer.length === 1 ? ` und lässt ${fz[x.fuer[0]].name} zuerst fahren` : "";
      const verb = x.schlaufe ? "fliegt " : k === 0 || gezeigt[k - 1].schlaufe ? "wartet " : "";
      return `${verb}${minuten(x.n)}${x.wo ? " " + x.wo : ""} (ab ${fmt(x.ab)})${fuer}`;
    });
    const total = w.reduce((a, x) => a + x.n, 0);
    const mehr = w.length > 3 ? ` Insgesamt wartet ${f.name} ${minuten(total)}.` : "";
    return `<li><b>${esc(f.name)}</b> ${esc(teile.join(", dann "))}.${esc(mehr)}${zur}${da}</li>`;
  });
  const treff = treffen
    .slice(0, 4)
    .map(t => `<li>${esc(`${fz[t.a].name} und ${fz[t.b].name} treffen sich um ${fmt(t.um)} in ${t.wo} und kommen dort aneinander vorbei.`)}</li>`);
  return `<details class="schnell" open><summary>🏁 Ankunftszeiten und schnellster Weg</summary>${tab}<p><b>So geht es am schnellsten:</b> ${esc(
    vergleich
  )}</p><ul>${treff.join("")}${saetze.join("")}</ul>${hinweis ? `<p class="meta">${esc(hinweis)}</p>` : ""}</details>`;
}

/* In die Meldung unter der Karte hängen (und fürs Mehrspiel mitschicken, damit alle die Zeiten sehen) */
export function anhaengen(html, NET) {
  const m = document.getElementById("msg");
  if (m && html) {
    const d = document.createElement("div");
    d.className = "schnellbox";
    d.innerHTML = html;
    m.appendChild(d);
    m.hidden = false;
  }
  if (NET && NET.lastMsg) NET.lastMsg.h = html || "";
}

/* ---------- Abläufe der Musterlösungen pro Welt ---------- */

/* Strasse (eine Strasse hin und her): Plan pro Runde wie «3», «2L» (links), «1B» (Busbucht) */
function woStrasse(L, v, st) {
  const x = st.x,
    d = v.dir || 1;
  const bay = (L.bays || []).find(b => x >= b.x0 - 5 && x <= b.x1 + 5);
  if (bay && (st.ln || 0) !== 0) return "in der Ausweichstelle";
  if (bay) return "bei der Ausweichstelle";
  const sec = (L.sections || []).find(s => x >= s.x0 && x < s.x1);
  const vor = (L.sections || []).find(s => (d > 0 ? s.x0 > x && s.x0 - x < 90 : s.x1 < x && x - s.x1 < 90) && s.c === 0);
  if (vor && (!sec || sec.c !== 0)) return `vor ${artikel(vor.n)} ${vor.n}`;
  const tun = (L.tunnels || []).find(t => (d > 0 ? t.x0 > x && t.x0 - x < 90 : t.x1 < x && x - t.x1 < 90));
  if (tun) return "vor dem Tunnel";
  return sec ? auf(sec.n) : null;
}
export function ablaufStrasse(S, txt, path) {
  const L = S.parseLevel(txt);
  if (L.errors.length) return null;
  let st = S.newStates(L);
  const T = [],
    arr = L.vehicles.map(() => null);
  for (const [r, mv] of path.entries()) {
    const sp = mv.map(m => parseInt(m)),
      lp = mv.map(m => (/L$/.test(m) ? 1 : /B$/.test(m) ? -1 : 0));
    const res = S.simulate(L, st, sp, 4, r, lp);
    if (res.fail) return null;
    const n = S.applyMove(L, st, sp, res.x1, lp, r);
    T.push(
      L.vehicles.map((v, i) => ({
        done: st[i].arrived || st[i].gone,
        fest: sp[i] === 0,
        zurueck: sp[i] < 0,
        halt: n[i].stopIdx !== st[i].stopIdx,
        wo: woStrasse(L, v, st[i])
      }))
    );
    n.forEach((s, i) => {
      if (s.arrived && arr[i] == null) arr[i] = L.start + r + 1;
    });
    st = n;
  }
  return { T, arr, start: L.start };
}

/* Kachel und Wabe (gleiche Schnittstelle): Plan pro Runde [Tempi, Spuren] */
function woWelt(E, L, v, st) {
  const P = v.route && v.route.S;
  if (!P || !P.length) return null;
  const near = s => {
    let best = P[0];
    for (const p of P) if (Math.abs(p.s - s) < Math.abs(best.s - s)) best = p;
    return best;
  };
  const p = near(st.s),
    t = p.t;
  if (!t) return null;
  if (t.bay) return "bei der Ausweichstelle";
  const q = near(st.s + 3).t;
  if (q && (q.x !== t.x || q.y !== t.y) && (q.arms || []).length >= 3) return q.kind === "kreisel" ? "vor dem Kreisel" : "vor der Kreuzung";
  const ort = Object.entries(L.places || {}).find(([, o]) => o && o.x === t.x && o.y === t.y);
  if (ort) return "bei " + ort[0];
  if (E.kachelName) return "auf Feld " + E.kachelName(t.x, t.y);
  return null;
}
export function ablaufWelt(E, txt, path, mitV) {
  const L = E.parseWorld(txt);
  if (L.errors.length) return null;
  L.regelB = true;
  if (!mitV) L.traffic = [];
  let st = E.newStates(L),
    N = (L.traffic || []).length ? E.npcSpawn(L, st, E.newNpc(L), L.start) : null;
  const T = [],
    arr = L.vehicles.map(() => null);
  for (const [k, [sp, lp]] of path.entries()) {
    const NP = N ? E.npcPlan(L, st, N, k) : null;
    L._npcT = NP ? NP.T : 0;
    const res = E.simulate(L, st, sp, 3, k, lp, NP ? { N, sp: NP.sp } : null);
    if (res.fail) return null;
    const n = E.applyMove(L, st, sp, res.s1, lp, k);
    N = NP ? E.npcSpawn(L, n, E.npcApply(L, N, NP.sp), L.start + k + 1) : null;
    T.push(
      L.vehicles.map((v, i) => ({
        done: st[i].arrived || st[i].gone,
        fest: sp[i] === 0,
        zurueck: sp[i] < 0,
        halt: n[i].stopIdx !== st[i].stopIdx,
        wo: woWelt(E, L, v, st[i])
      }))
    );
    n.forEach((s, i) => {
      if (s.arrived && arr[i] == null) arr[i] = L.start + k + 1;
    });
    st = n;
  }
  return { T, arr, start: L.start };
}

/* Zug: Musterlösung [{W, plan, turn}] */
export function ablaufBahn(B, N, replay) {
  let g = B.newGame(N);
  const T = [],
    treffen = [],
    start = N.level.start || 0;
  const pos = s => s.cells.join(",") + "/" + s.h;
  for (const st of replay) {
    Object.assign(g.W, st.W);
    for (const k in g.G) g.G[k] = true;
    st.turn.forEach((t, i) => t && B.turn(N, g, i));
    const res = B.step(N, g, st.plan);
    if (res.crash) return null;
    T.push(
      g.S.map((s, i) => {
        const n = res.g.S[i],
          tr = N.level.trains[i],
          bhf = B.stationOf(N, s),
          ort = B.placeOf(N, n);
        /* Pflicht: Halt laut Fahrplan (bis er erledigt ist), Ankunft, vor der Abfahrtszeit, Zwangsbremsung */
        const pflicht =
          (tr.halte || []).some((h, k) => {
            const at = typeof h === "string" ? h : h.gleis ? "gleis:" + h.gleis : h.at;
            return !s.halts[k] && at === ort;
          }) ||
          (n.done && !s.done) ||
          g.round < (B.startOf ? B.startOf(N.level, tr) : 0) ||
          s.zw > 0;
        return {
          done: s.done,
          fest: pos(s) === pos(n),
          halt: pflicht,
          wo: bhf ? "in " + bhf : "auf der Strecke"
        };
      })
    );
    g = res.g;
    /* Treffpunkte: zwei Züge gleichzeitig im gleichen Bahnhof (dort kreuzen oder überholen sie) */
    const inBhf = {};
    g.S.forEach((s, i) => {
      if (s.done && s.arr < g.round) return;
      const st = new Set(s.cells.map(c => N.cells[c] && N.cells[c].station).filter(Boolean));
      st.forEach(b => (inBhf[b] = (inBhf[b] || []).concat(i)));
    });
    for (const [b, ids] of Object.entries(inBhf))
      for (let x = 0; x < ids.length; x++)
        for (let y = x + 1; y < ids.length; y++)
          if (!treffen.some(t => t.a === ids[x] && t.b === ids[y] && t.wo === b)) treffen.push({ a: ids[x], b: ids[y], wo: b, um: start + g.round });
  }
  return { T, arr: g.S.map(s => (s.arr != null ? start + s.arr : null)), start, treffen };
}

/* Schiff: Musterlösung [{acts, ks}] */
const WASSER = {
  kammer: "in der Schleuse",
  vorhafen: "vor der Schleuse",
  kanal: "im Kanal",
  fluss: "auf dem Fluss",
  seekanal: "im Seekanal",
  meer: "auf dem Meer"
};
export function ablaufKanal(K, N, replay) {
  let g = K.newGame(N);
  const T = [],
    start = N.level.start || 0;
  const pos = s => (s.cells || []).join(",") + "/" + s.k + "/" + s.c;
  for (const st of replay) {
    for (const [i, id, act] of st.acts) K.tueAktion(N, g, +i, id, act);
    for (const [i, [z]] of Object.entries(st.ks)) g.S[i].ziel = z;
    const plan = g.S.map((_, i) => (st.ks[i] ? st.ks[i][1] : null));
    const res = K.step(N, g, plan);
    if (res.crash) return null;
    T.push(
      g.S.map((s, i) => {
        const n = res.g.S[i],
          c = N.cells[s.c] || {};
        return {
          done: s.done || s.aktiv === false,
          fest: pos(s) === pos(n),
          halt: (n.haltN || 0) > (s.haltN || 0),
          wo: c.art === "hafen" ? "im Hafen" + (c.station ? " " + c.station : "") : WASSER[c.art] || null
        };
      })
    );
    g = res.g;
  }
  return { T, arr: g.S.map(s => (s.arr != null ? start + s.arr : null)), start };
}

/* Flug: Musterlösung [{acts}] */
const LUFT = {
  gate: "am Gate",
  vorfeld: "auf dem Vorfeld",
  rollweg: "auf dem Rollweg",
  piste: "vor der Piste",
  kreuzung: "an der Kreuzung",
  platz: "auf dem Platz",
  strecke: "in der Luft"
};
export function ablaufFlug(F, N, replay) {
  let g = F.newGame(N);
  const T = [],
    start = N.level.start || 0;
  const pos = s => s.k + "/" + s.f + "/" + s.ph;
  for (const st of replay) {
    for (const a of st.acts) F.tue(N, g, a);
    const res = F.step(N, g, g.S.map(() => null));
    if (res.crash) return null;
    T.push(
      g.S.map((s, i) => {
        const n = res.g.S[i],
          c = N.cells[s.r ? s.r[s.k] : null] || {};
        return {
          done: s.done || !s.aktiv,
          fest: pos(s) === pos(n),
          schlaufe: (n.loop || 0) > 0,
          wo: (n.loop || 0) > 0 ? "in der Warteschlaufe" : LUFT[c.art] || null
        };
      })
    );
    g = res.g;
  }
  return { T, arr: g.S.map(s => (s.arr != null ? start + s.arr : null)), start };
}

/* Strasse, Kachel, Wabe: Auswertung für einen Leveltext.
   art: "strasse" | "welt" | "waben"; E: Motor; verkehr: "an" | "weniger" | "aus" (nur Kachel/Wabe);
   fz: [{ name, du, wunsch }] */
export function erklaereText({ art, E, txt, verkehr = "aus", fz, fmt, wort = "Fahrzeug" }) {
  const k = art + "|" + kennung(txt);
  let mitV = art !== "strasse" && verkehr !== "aus" && !!LOES[k + "|v"],
    hinweis = "";
  const path = mitV && verkehr === "an" ? LOES[k + "|v"] : LOES[k];
  if (mitV && verkehr === "an") hinweis = "Gerechnet mit dem grauen Verkehr.";
  else if (art !== "strasse" && verkehr !== "aus" && LOES[k + "|v"]) {
    mitV = false;
    hinweis = "Gerechnet ohne grauen Verkehr.";
  }
  let A = null;
  try {
    A = path ? (art === "strasse" ? ablaufStrasse(E, txt, path) : ablaufWelt(E, txt, path, mitV)) : null;
  } catch (e) {
    A = null;
  }
  const best = A ? A.arr : [];
  return auswertung({
    fz: fz.map((f, i) => ({ ...f, best: best[i] != null ? best[i] : null })),
    warte: A ? wartezeiten(A.T, fz.length, A.start) : [],
    fmt,
    hinweis,
    wort
  });
}
/* Zug, Schiff, Flug: aus der Musterlösung (ablauf* oben) */
export function erklaereAblauf({ A, fz, fmt, wort, hinweis = "" }) {
  const best = A ? A.arr : [];
  return auswertung({
    fz: fz.map((f, i) => ({ ...f, best: best[i] != null ? best[i] : null })),
    warte: A ? wartezeiten(A.T, fz.length, A.start) : [],
    treffen: (A && A.treffen) || [],
    fmt,
    hinweis,
    wort
  });
}
