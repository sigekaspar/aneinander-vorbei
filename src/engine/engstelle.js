/* Regeln für «Engstellen» (Test, 25.12.2026): Fahrzeuge Minute für Minute selber steuern und aneinander vorbeikommen.
   Alles geht auf ganze Minuten und ganze Felder auf, damit es auf dem Boden genau gleich gespielt werden kann:
   - 1 Feld = 3 cm. Tempo 30 = 3 Felder pro Minute, Tempo 80 = 8 Felder pro Minute.
   - Tempostab: So schnell darf man fahren, dass das ganze Stück dieser Minute auf Strasse liegt, wo dieses Tempo erlaubt ist
     (dieselbe Regel wie in der Kachelwelt).
   - Spur: rechts oder links (überholen, in die Ausweichstelle links ausweichen). Spurwechsel nur beim Fahren, ab 2 Feldern.
   - Rückwärts höchstens rv Felder pro Minute.
   - Wer sonst jemanden berühren würde, bremst von selbst und bleibt vorher stehen.
   - Hindernis (Kühe, Baustelle): Von der einen bis zur anderen Uhrzeit fährt niemand auf diese Kachel. Wer schon drauf ist, darf weg.
   Ohne Bedienung und ohne Zeichnung, damit test/ und tools/ dieselben Regeln brauchen.

   Zustand Z (nur Daten): t = Minuten, fz[i] = { v (Weg), s (Feld der Nase), ov (Spur jetzt: 0 rechts, 1 links), an (Ankunft oder null),
   w (Wunsch: Felder pro Minute, GAS = so schnell wie erlaubt, 0 = halt, < 0 = rückwärts), l (gewünschte Spur) }, brems = Vollbremsungen. */
import * as E from "./welt.js";

export const GAS = 99,
  MAXZEIT = 90;
const TEILE = 10; /* Zwischenschritte pro Minute für Berührungen */

/* ---------- Karte, Fahrzeuge, Wege ---------- */
export function vorbereiten(L) {
  const W = E.parseWorld(L.karte);
  Object.entries(L.tempo || {}).forEach(([k, v]) => (W.tiles[k].vmax = v));
  W.vehicles = L.fahrzeuge.map(([art, person, von, nach, frist, text], i) => {
    const F = L.arten[art],
      t = { ...E.VT[F.key], ...F, n: art };
    return {
      t,
      key: F.key,
      id: i,
      pi: i,
      label: art,
      person,
      from: von,
      to: nach,
      via: [von, nach],
      stops: [],
      W: t.W,
      L: t.L,
      deadline: frist ? E.parseTime(frist) : 0,
      intent: text || ""
    };
  });
  const K = { W, L, n: W.vehicles.length, namen: L.namen || {} };
  K.zu = (L.hindernisse || []).map(([x, y, von, bis, was]) => ({
    x,
    y,
    von: E.parseTime(von) - W.start,
    bis: E.parseTime(bis) - W.start,
    was
  }));
  K.wege = W.vehicles.map(v => alleWege(K, v));
  W.vehicles.forEach((v, i) => {
    if (K.wege[i].length) Object.assign(v, { route: K.wege[i][0].v.route, goal: K.wege[i][0].ziel }); /* für die Zeichnung (Zielfahne) */
    else W.errors.push(`${v.person}: kein Weg von ${v.from} nach ${v.to}`);
  });
  const kv = new Map();
  /* ov in Zehnteln, damit der Speicher greift */
  K.koerper = (i, a, s, ov = 0) => {
    const k = ((i * 512 + a) * 4096 + Math.round(s * 10) + 400) * 16 + Math.round(ov * 10);
    let b = kv.get(k);
    if (!b) kv.set(k, (b = E.bodyAt(K.wege[i][a].v, s, Math.round(ov * 10) / 10)));
    return b;
  };
  /* 0 = frei, 1 = berührt in gleicher Richtung, 2 = berührt entgegen oder quer */
  K.beruehrt = (A, B) => {
    const dx = A.cx - B.cx,
      dy = A.cy - B.cy;
    if (dx * dx + dy * dy > 28900) return 0; /* 170: halber Lastwagen + halber Lastwagen + Reserve */
    return !E.touch(A, B) ? 0 : A.ax * B.ax + A.ay * B.ay > 0.7 ? 1 : 2;
  };
  K.frei = K.wege.map(w => (w.length ? w[0].zeit : 0));
  return K;
}
/* Alle Wege ohne Kachel zweimal, die schnellsten zuerst. Die Geometrie entsteht erst, wenn ein Weg gebraucht wird. */
function alleWege(K, v, viel = 300) {
  const W = K.W,
    P = W.places[v.from],
    Q = W.places[v.to];
  if (!P || !Q) return [];
  const A = E.roadTile(W, P.x, P.y),
    Z = E.roadTile(W, Q.x, Q.y),
    funde = [];
  const geh = (t, entry, segs, da) => {
    if (segs.length > 34) return;
    if (t === Z) {
      funde.push([...segs, { tile: t, entry, exit: null, mark: Q, goal: true }]);
      return;
    }
    t.arms.forEach(d => {
      if (d === entry) return;
      const n = E.roadTile(W, t.x + E.DIR[d][0], t.y + E.DIR[d][1]);
      if (!n || !n.arms.includes(E.OPP[d]) || da.has(n)) return;
      if (entry && !E.fitsTile(t, entry, d, v)) return;
      geh(n, E.OPP[d], [...segs, { tile: t, entry, exit: d }], new Set([...da, n]));
    });
  };
  geh(A, null, [], new Set([A]));
  const bau = segs => {
    /* Tempo pro Feld und Anfang jeder Kachel: gerade 5 Felder, Kurve 4 (wie E.geometry) */
    const tempo = [],
      anf = [0];
    let s = 0;
    segs.slice(1).forEach(q => {
      anf.push(s);
      const n = !q.exit || E.OPP[q.entry] === q.exit ? 5 : 4;
      for (let k = 0; k < n; k++) tempo.push(E.limit(q.tile) / 10);
      s += n;
    });
    const w = { segs, anf, tempo, ziel: anf[anf.length - 1] + 2, max: v.t.max, rv: v.t.rv };
    w.zu = [];
    segs.forEach((q, k) => k && K.zu.forEach(h => h.x === q.tile.x && h.y === q.tile.y && w.zu.push({ s: anf[k], ...h })));
    w.zeit = punkte(w, 0).length - 1;
    w.name = wegName(K, w);
    let fz = null;
    Object.defineProperty(w, "v", {
      get() {
        if (!fz) {
          const sg = segs.map(q => ({ ...q })),
            g = sg[sg.length - 1],
            ext = E.exitPath(W, g.tile, g.entry, v);
          if (ext && ext[0].exit !== g.entry) {
            g.exit = ext[0].exit;
            sg.push(...ext.slice(1));
            sg[sg.length - 1].off = true;
            if (ext.length === 1) g.off = true;
          }
          const r = E.geometry(W, sg, [P, Q]);
          fz = { ...v, route: r, goal: r.goalS };
        }
        return fz;
      }
    });
    return w;
  };
  const wege = funde.map(bau).sort((a, b) => a.zeit - b.zeit || a.ziel - b.ziel);
  return wege.slice(0, viel);
}
function wegName(K, w, ab = 0) {
  const out = [];
  w.segs.slice(ab).forEach(q => {
    const n = K.namen[q.tile.x + "," + q.tile.y];
    if (n && !out.includes(n)) out.push(n);
  });
  return out.join(", ");
}
/* ---------- Tempo ---------- */
/* So viele Felder darf die Nase in dieser Minute höchstens: der längste Tempostab, der überall erlaubt ist */
export function stab(w, s) {
  for (let k = w.max; k > 1; k--) {
    let ok = true;
    for (let j = 0; j < k && ok; j++) if ((w.tempo[s + j] ?? 9) < k) ok = false;
    if (ok) return k;
  }
  return 1;
}
/* Nase nach jeder ganzen Minute, wenn niemand im Weg steht: [s, s1, s2, …, Ziel]. hoechst = gewünschtes Tempo */
export function punkte(w, s, hoechst = GAS, t = null) {
  const out = [s];
  while (s < w.ziel && out.length < MAXZEIT) {
    let d = Math.min(stab(w, s), hoechst, w.ziel - s);
    if (t != null) d = vorHindernis(w, s, d, t + out.length - 1);
    out.push((s += d));
  }
  return out;
}
const vorHindernis = (w, s, d, t) => {
  for (const h of w.zu) if (t >= h.von && t < h.bis && s <= h.s && s + d > h.s) d = h.s - s;
  return d;
};
/* ---------- Ablauf ---------- */
export const neu = (K, wege) => ({
  t: 0,
  fz: K.W.vehicles.map((v, i) => ({ v: wege ? wege[i] : 0, s: 0, ov: 0, an: null, w: GAS, l: 0 })),
  brems: 0
});
export const kopie = Z => ({ t: Z.t, fz: Z.fz.map(q => ({ ...q })), brems: Z.brems });
export const fertig = Z => Z.fz.every(f => f.an != null);
/* Was will i in dieser Minute? { d: Felder, ov: Spur am Ende } */
export function absicht(K, Z, i) {
  const f = Z.fz[i],
    w = K.wege[i][f.v];
  if (f.an != null) return { d: 0, ov: f.ov };
  const d = f.w < 0 ? -Math.min(-f.w, w.rv, f.s) : vorHindernis(w, f.s, Math.min(f.w, stab(w, f.s), w.ziel - f.s), Z.t);
  return { d, ov: Math.abs(d) >= 2 ? f.l : f.ov };
}
/* Eine Minute. Ändert Z. Liefert { von: [{ s, ov }], d, paare: [[i, j]] (wer musste wegen wem bremsen, i bremst), bewegt } */
export function minute(K, Z) {
  const n = K.n,
    fz = Z.fz,
    von = fz.map(f => ({ s: f.s, ov: f.ov })),
    plan = fz.map((f, i) => absicht(K, Z, i)),
    d = plan.map(q => q.d),
    paare = new Map(),
    /* wer bremst, wechselt die Spur nur noch, wenn er mindestens 2 Felder fährt */
    spur = i => (Math.abs(d[i]) >= 2 ? plan[i].ov : von[i].ov),
    bei = (i, u) => K.koerper(i, fz[i].v, von[i].s + (d[i] * u) / TEILE, von[i].ov + ((spur(i) - von[i].ov) * u) / TEILE);
  for (let runde = 0; runde < 300; runde++) {
    let treffer = null;
    for (let u = 1; u <= TEILE && !treffer; u++)
      for (let i = 0; i < n && !treffer; i++) {
        if (fz[i].an != null) continue;
        for (let j = i + 1; j < n; j++) {
          if (fz[j].an != null || (!d[i] && !d[j])) continue;
          const r = K.beruehrt(bei(i, u), bei(j, u));
          if (r) {
            treffer = [i, j, r];
            break;
          }
        }
      }
    if (!treffer) break;
    const [i, j, r] = treffer,
      A = bei(i, 0),
      B = bei(j, 0),
      dx = B.cx - A.cx,
      dy = B.cy - A.cy;
    let wer;
    if (r === 1) wer = dx * (A.ax + B.ax) + dy * (A.ay + B.ay) > 0 === d[i] >= 0 ? i : j; /* der Hintere bremst (rückwärts der Vordere) */
    else if (d[i] < 0 !== d[j] < 0) wer = d[i] < 0 ? j : i; /* wer rückwärts Platz macht, wird nicht gebremst */
    else if (Math.abs(A.ax * B.ax + A.ay * B.ay) < 0.7) wer = -A.ay * dx + A.ax * dy > 0 ? i : j; /* quer: Rechtsvortritt */
    else wer = Math.abs(d[i]) >= Math.abs(d[j]) ? i : j; /* entgegen: beide bis dicht heran */
    if (!d[wer]) wer = wer === i ? j : i;
    d[wer] -= Math.sign(d[wer]);
    const wen = wer === i ? j : i;
    paare.set(wer + "," + wen, [wer, wen]);
  }
  fz.forEach((f, i) => {
    if (f.an != null) return;
    const ov = spur(i);
    f.s += d[i];
    f.ov = ov;
    if (f.s >= K.wege[i][f.v].ziel) f.an = Z.t + 1;
  });
  Z.t++;
  /* Vollbremsung: wollte fahren, steht jetzt wegen jemand anderem (zählt einmal, bis es wieder rollt) */
  fz.forEach((f, i) => {
    const steht = f.an == null && plan[i].d > 0 && !d[i];
    if (steht && !f.st) Z.brems++;
    f.st = steht;
  });
  return { von, d, paare: [...paare.values()], bewegt: d.some(q => q) };
}
/* Was passiert in den nächsten m Minuten, wenn niemand etwas ändert? Erste Minute, in der jemand bremsen muss: { in, paare } */
export function warnung(K, Z0, m = 2) {
  const Z = kopie(Z0);
  for (let k = 1; k <= m && !fertig(Z); k++) {
    const r = minute(K, Z);
    if (r.paare.length) return { in: k, paare: r.paare };
  }
  return null;
}
/* ---------- Abbiegen ---------- */
/* Was i jetzt entscheiden kann: vor dem Start die Richtung, in die man die Startkachel verlässt, und immer die nächste Kreuzung
   vor der Nase. Je { k: Nummer auf dem Weg, tile, entry, felder, wahl: [{ exit, v, an, name }] }, nur wenn es etwas zu wählen gibt */
export function kreuzungen(K, Z, i) {
  const f = Z.fz[i],
    w = K.wege[i][f.v];
  if (f.an != null) return [];
  const k = w.segs.findIndex((q, m) => m && !q.goal && w.anf[m] >= f.s && q.tile.arms.length > 2);
  return [Z.t === 0 && f.s === 0 ? 0 : -1, k]
    .filter(m => m >= 0)
    .map(m => stelleAn(K, i, f, w, m))
    .filter(q => q.wahl.length > 1);
}
function stelleAn(K, i, f, w, k) {
  const gleich = q => {
      for (let m = 0; m < k; m++) if (q.segs[m].tile !== w.segs[m].tile || q.segs[m].exit !== w.segs[m].exit) return false;
      return q.segs[k] && q.segs[k].tile === w.segs[k].tile && !q.segs[k].goal;
    },
    wahl = [];
  K.wege[i].forEach((q, v) => {
    if (!gleich(q)) return;
    const x = wahl.find(y => y.exit === q.segs[k].exit),
      jetzt = q === w;
    if (!x) wahl.push({ exit: q.segs[k].exit, v, an: jetzt, name: wegName(K, q, k + 1) });
    else if (jetzt) Object.assign(x, { v, an: true, name: wegName(K, q, k + 1) });
  });
  return { k, tile: w.segs[k].tile, entry: w.segs[k].entry, felder: w.anf[k] - f.s, wahl };
}
/* ---------- Auswertung ---------- */
/* Verlorene Zeit = Ankunft minus schnellste Fahrzeit ohne die anderen */
export const verloren = (K, Z) => Z.fz.reduce((a, f, i) => a + Math.max(0, (f.an ?? Z.t) - K.frei[i]), 0);
export const puenktlich = (K, Z, i) => Z.fz[i].an != null && K.W.start + Z.fz[i].an <= K.W.vehicles[i].deadline;
