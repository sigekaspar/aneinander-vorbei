/* Kanalwelt · Engine (ohne Bildschirm, läuft auch in Node).
   Wasserwege aus Feldern, Schleusen mit zwei Toren, Schiffe verschiedener Breite und ein oder mehrere Kontrollschiffe.
   Regeln (gleich wie in der Druckvorlage «Kanalwelt»), Stand nach dem ersten Kindertest (3.12.2026):
   - 1 Runde = 1 Minute. Feine Felder: F = 2 Felder pro früheres Feld (1 Feld ≈ 7,5 mm auf dem Plan).
   - Tempo = Felder pro Runde (1 Feld pro Runde = 5 km/h). Schneller pro Runde höchstens um 4, bremsen beliebig (bis 0).
   - Vier Tempos (von den Kindern): gross (Seeschiffe) 20 km/h, klein (Paddel-, Segelboot, Yacht) 30, mittel (Frachtschiff,
     Flusskreuzer) 40, Kontrollschiff 60.
   - Jedes Feld hat eine Breite (Platz). Alle Schiffe in einem Feld zusammen dürfen nicht breiter sein:
     Kanal 3, Ausweichstelle 4, Vorhafen 5, Fluss 4, Seekanal 4, See 8, Meer und Hafen 12, Kammer je nach Schleuse.
     Schiffsbreite: kleine Boote 1, Frachtschiff und Flusskreuzer 2, Seeschiffe 3.
   - Höchsttempo (km/h): Hafen 10, in die Kammer 10, vor der Kammer 20, Kanal und Seekanal 30, Fluss 40 (gegen die Strömung 30), See 50, Meer 60.
   - Schleuse: Wasser unten oder oben. Ein Tor geht nur auf, wenn das Wasser auf seiner Seite steht.
     Wasser wechseln nur mit beiden Toren zu, dauert 2 Runden. Bedienen nur, wenn ein Kontrollschiff an der Schleuse ist
     (im Feld vor oder hinter der Kammer). Offenes Tor = grünes Licht.
   - Kontrollschiffe fahren über die Bootsrampe neben der Schleuse (1 Runde), nie durch die Kammer.
   - Selbst gesteuerte Schiffe: an geschlossenes Tor oder zu schnell → bremst (bleibt davor stehen, keine Strafminuten,
     zählt aber gegen den Stern «ohne Bremsen»). Kein Platz im Feld → Zusammenstoss, die Runde gilt nicht.
   - Zwillingsschleuse: zwei gleichwertige Kammern, jede einzeln bedienbar, beide in beide Richtungen.
     Ein Schiff fährt in die Kammer, deren Tor auf seiner Seite offen ist (sonst in die, die am schnellsten bereit ist).
   - Schiffe, die selbst fahren: so schnell es geht, halten vor geschlossenen Toren, warten, wenn vorne kein Platz ist,
     und fahren nicht in eine enge Strecke, in der ihnen ein Schiff entgegenkommt, an dem sie nicht vorbeikommen (Begegnungsregel).
   - Ankunft: Tempo 0 im Zielhafen, alle Halte erledigt. Halt: Tempo 0 im Hafen, so viele Minuten wie verlangt. */

export const F = 2; /* Felder pro früheres Feld (Levels und eigene Netze sind in groben Feldern beschrieben) */
export const KMH = 5; /* 1 Feld pro Runde = 5 km/h (nur zur Anzeige) */
/* Tempos wie von den Kindern festgelegt: grosse Schiffe 20 km/h, kleine 30, mittlere 40, Kontrollschiff (Leitung) 60 */
export const TYP = {
  Paddelboot: { name: "Paddelboot", b: 1, v: 6, wendig: true, icon: "🛶", klasse: "klein" },
  Segelboot: { name: "Segelboot", b: 1, v: 6, icon: "⛵", klasse: "klein" },
  Yacht: { name: "Yacht", b: 1, v: 6, icon: "🛥", klasse: "klein" },
  Frachtschiff: { name: "Frachtschiff", b: 2, v: 8, icon: "🚢", klasse: "mittel" },
  Flusskreuzer: { name: "Flusskreuzfahrtschiff", b: 2, v: 8, icon: "🛳", klasse: "mittel" },
  Containerschiff: { name: "Containerschiff", b: 3, v: 4, icon: "🚢", klasse: "gross" },
  Kreuzfahrtschiff: { name: "Kreuzfahrtschiff", b: 3, v: 4, icon: "🛳", klasse: "gross" },
  Kontrollschiff: { name: "Kontrollschiff", b: 1, v: 12, wendig: true, ks: true, icon: "🚤", klasse: "Leitung" }
};
/* Höchsttempo in Feldern pro Runde (×5 = km/h) */
export const ART = {
  kanal: { name: "Kanal", b: 3, lim: 6 },
  fluss: { name: "Fluss", b: 4, lim: 8 },
  seekanal: { name: "Seekanal", b: 4, lim: 6 },
  see: { name: "See", b: 8, lim: 10 },
  meer: { name: "Meer", b: 12, lim: 12 },
  hafen: { name: "Hafen", b: 12, lim: 2 },
  vorhafen: { name: "Vorhafen", b: 5, lim: 4 },
  kammer: { name: "Schleusenkammer", b: 2, lim: 2 }
};
export const ANZIEHEN = 4; /* so viel schneller pro Runde (bremsen geht beliebig) */
export const STROM = 2; /* gegen die Strömung so viel langsamer */
export const VMAX = Math.max(...Object.values(TYP).map(t => t.v));
export const FUELL = 2; /* Wasser wechseln: 2 Runden */
export const NOT = 2; /* Notstopp: 2 Runden stehen */
export const HALT = 2;

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export function plen(pts) {
  let s = 0;
  for (let i = 0; i < pts.length - 1; i++) s += dist(pts[i], pts[i + 1]);
  return s;
}
export function at(pts, s) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i],
      b = pts[i + 1],
      d = dist(a, b);
    if (s <= d || i === pts.length - 2) {
      const t = d ? s / d : 0;
      return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], d: d ? [(b[0] - a[0]) / d, (b[1] - a[1]) / d] : [1, 0] };
    }
    s -= d;
  }
  return { p: pts[pts.length - 1], d: [1, 0] };
}
export function subpath(pts, s0, s1) {
  const out = [at(pts, s0).p];
  let acc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    acc += dist(pts[i], pts[i + 1]);
    if (acc > s0 && acc < s1) out.push(pts[i + 1]);
  }
  out.push(at(pts, s1).p);
  return out;
}

/* ---------- Netz bauen ----------
   level.wege: { id: { pts, n, a, b, art, breite?, lim?, station?, halt?: [k…], strom?: "a"|"b", zones?: [[i0,i1,"ausweiche"]],
                       schleuse?: { name, unten: "a"|"b", breite } } }   (Schleuse: art "kammer", n = 1)
     a / b: Nachbar am Anfang / Ende: Knoten-Id, "Weg.a" / "Weg.b" oder null (Ufer)
   level.knoten: { id: { pos, art? } }
   level.schiffe: [{ id, typ, start: Ort|Weg, ziel, halte?: [Ort | {at, min}], ab?, schleusen?: [Id…] (nur Kontrollschiff) }] */
export function build(level) {
  const errors = [];
  const cells = [],
    T = {},
    K = {};
  for (const [id, t] of Object.entries(level.wege)) {
    const L = plen(t.pts),
      art = ART[t.art] ? t.art : "kanal";
    if (!ART[t.art]) errors.push(`Weg ${id}: unbekannte Art ${t.art}`);
    T[id] = [];
    const n = art === "kammer" ? 1 : t.n * F;
    for (let k = 0; k < n; k++) {
      const s0 = (L * k) / n,
        s1 = (L * (k + 1)) / n,
        mid = at(t.pts, (s0 + s1) / 2);
      let b = t.breite || ART[art].b,
        lim = t.lim ? t.lim * F : ART[art].lim,
        aus = false;
      for (const [i0, i1, z] of t.zones || [])
        if (k >= i0 * F && k <= i1 * F + F - 1 && z === "ausweiche") {
          b = art === "seekanal" ? 7 : Math.max(b, 4);
          aus = true;
        }
      if (art === "kammer") b = (t.schleuse && t.schleuse.breite) || ART.kammer.b;
      const st = t.station && (!t.halt || t.halt.includes(Math.floor(k / F))) ? t.station : null;
      cells.push({ id: cells.length, weg: id, k, art, x: mid.p[0], y: mid.p[1], s0, s1, b, lim, aus, station: st, strom: t.strom || null, nb: [] });
      T[id].push(cells.length - 1);
    }
  }
  for (const [id, k] of Object.entries(level.knoten || {})) {
    const art = k.art || "kanal";
    cells.push({ id: cells.length, knoten: id, art, x: k.pos[0], y: k.pos[1], b: k.breite || Math.max(ART[art].b, 4), lim: ART[art].lim, nb: [] });
    K[id] = cells.length - 1;
  }
  const link = (a, b) => {
    if (a == null || b == null || a === b) return;
    if (!cells[a].nb.includes(b)) cells[a].nb.push(b);
    if (!cells[b].nb.includes(a)) cells[b].nb.push(a);
  };
  const endCell = (id, e) => (e === "a" ? T[id][0] : T[id][T[id].length - 1]);
  const resolve = spec => {
    if (spec == null) return null;
    const m = /^(.+)\.(a|b)$/.exec(spec);
    if (m) {
      if (!T[m[1]]) {
        errors.push("Weg fehlt: " + m[1]);
        return null;
      }
      return endCell(m[1], m[2]);
    }
    if (K[spec] == null) {
      errors.push("Knoten fehlt: " + spec);
      return null;
    }
    return K[spec];
  };
  for (const cs of Object.values(T)) for (let k = 1; k < cs.length; k++) link(cs[k - 1], cs[k]);
  for (const [id, t] of Object.entries(level.wege)) {
    link(endCell(id, "a"), resolve(t.a));
    link(endCell(id, "b"), resolve(t.b));
  }
  /* Schleusen */
  const SL = {};
  for (const [id, t] of Object.entries(level.wege)) {
    if (t.art !== "kammer") continue;
    if (!t.schleuse) {
      errors.push(`Kammer ${id} ohne Schleuse`);
      continue;
    }
    if (t.n !== 1) errors.push(`Kammer ${id}: genau 1 Feld`);
    const c = T[id][0],
      ua = t.schleuse.unten === "a",
      u = resolve(ua ? t.a : t.b),
      o = resolve(ua ? t.b : t.a);
    if (u == null || o == null) {
      errors.push(`Schleuse ${id}: oben und unten braucht Wasser`);
      continue;
    }
    cells[c].kammer = id;
    SL[id] = { id, name: t.schleuse.name || id, cell: c, u, o, b: cells[c].b, hoehe: t.schleuse.hoehe || null };
    /* Feld direkt neben der Kammer: höchstens 2 */
    cells[u].lim = Math.min(cells[u].lim, 4);
    cells[o].lim = Math.min(cells[o].lim, 4);
    cells[u].an = cells[o].an = id;
  }
  /* Zwillingsschleusen: zwei Kammern zwischen den gleichen Vorhäfen. Im festen Weg steht bergauf die erste, bergab die zweite;
     beim Hineinfahren wählt das Schiff die Kammer, die bereit ist (siehe kammerWahl). */
  for (const s of Object.values(SL)) s.zwilling = Object.values(SL).filter(x => x.u === s.u && x.o === s.o).map(x => x.id);
  const stations = [...new Set(cells.filter(c => c.station).map(c => c.station))];
  const N = { level, cells, T, K, SL, errors, stations, dm: {}, zw: Object.values(SL).some(s => s.zwilling.length > 1) };
  /* Wege der Schiffe */
  N.routes = (level.schiffe || []).map((s, i) => {
    const typ = TYP[s.typ];
    if (!typ) {
      errors.push(`Schiff ${s.id}: unbekannte Art ${s.typ}`);
      return [];
    }
    const c0 = startCell(N, s.start);
    if (c0 == null) {
      errors.push(`Schiff ${s.id}: Start ${s.start} fehlt`);
      return [];
    }
    if (typ.ks) {
      for (const id of s.schleusen || []) if (!SL[id]) errors.push(`${s.id}: Schleuse ${id} fehlt`);
      return [c0];
    }
    let r = [c0];
    for (const h of [...(s.halte || []), s.ziel]) {
      const at_ = typeof h === "string" ? h : h.at;
      const p = pathTo(N, r[r.length - 1], c => cells[c].station === at_);
      if (!p) {
        errors.push(`Schiff ${s.id}: kein Weg nach ${at_}`);
        return r;
      }
      r = r.concat(p.slice(1));
    }
    for (let k = 1; k < r.length - 1; k++) {
      const kid = cells[r[k]].kammer;
      if (!kid || SL[kid].zwilling.length < 2) continue;
      const z = SL[kid].zwilling,
        von = r[k - 1] === SL[kid].u ? 0 : 1;
      r[k] = SL[z[Math.min(von, z.length - 1)]].cell;
    }
    for (let k = 0; k < r.length; k++) {
      const c = cells[r[k]];
      if (c.b < typ.b) errors.push(`${s.id} (${typ.name}, Breite ${typ.b}) passt nicht durch ${c.kammer ? "Schleuse " + SL[c.kammer].name : c.weg || c.knoten} (Breite ${c.b})`);
      if (c.kammer && c.b < typ.b) break;
    }
    return r;
  });
  return N;
}
function startCell(N, start) {
  const st = N.cells.find(c => c.station === start);
  if (st) return st.id;
  if (N.T[start]) return N.T[start][0];
  const m = /^(.+):(\d+)$/.exec(start || "");
  if (m && N.T[m[1]]) return N.T[m[1]][Math.min(N.T[m[1]].length - 1, +m[2] * F)];
  return null;
}
/* kürzester Weg (Breitensuche), ohne Bootsrampen */
export function pathTo(N, from, goal) {
  if (goal(from)) return [from];
  const prev = new Map([[from, -1]]),
    q = [from];
  while (q.length) {
    const c = q.shift();
    for (const n of N.cells[c].nb) {
      if (prev.has(n)) continue;
      prev.set(n, c);
      if (goal(n)) {
        const p = [n];
        for (let x = c; x !== -1; x = prev.get(x)) p.unshift(x);
        return p;
      }
      q.push(n);
    }
  }
  return null;
}
/* Kontrollschiff: Nachbarn ohne Kammern, dazu die Bootsrampe neben jeder Schleuse */
function ksNb(N, c) {
  const out = N.cells[c].nb.filter(n => !N.cells[n].kammer);
  for (const s of Object.values(N.SL)) {
    if (c === s.u) out.push(s.o);
    if (c === s.o) out.push(s.u);
  }
  return out;
}
export const isRampe = (N, a, b) => Object.values(N.SL).some(s => (a === s.u && b === s.o) || (a === s.o && b === s.u));
/* Abstand jedes Felds zum Ziel für Kontrollschiffe (zwischengespeichert) */
export function ksDist(N, ziel) {
  if (N.dm[ziel]) return N.dm[ziel];
  const d = new Map([[ziel, 0]]),
    q = [ziel];
  while (q.length) {
    const c = q.shift();
    for (const n of ksNb(N, c))
      if (!d.has(n)) {
        d.set(n, d.get(c) + 1);
        q.push(n);
      }
  }
  return (N.dm[ziel] = d);
}
function ksNext(N, c, ziel) {
  if (ziel == null || c === ziel) return null;
  const d = ksDist(N, ziel);
  if (!d.has(c)) return null;
  let best = null;
  for (const n of ksNb(N, c)) if (d.has(n) && d.get(n) < d.get(c) && (best == null || d.get(n) < d.get(best) || (d.get(n) === d.get(best) && !isRampe(N, c, n)))) best = n;
  return best;
}

/* ---------- Spielstand ---------- */
export function newGame(N) {
  const L = N.level,
    SS = {};
  for (const [id, s] of Object.entries(N.SL)) {
    const w = (L.wasser && L.wasser[id]) || "u";
    SS[id] = { stand: w, tor: { u: false, o: false }, fuell: 0, seit: -1 };
  }
  const S = (L.schiffe || []).map((s, i) => ({
    c: N.routes[i][0],
    k: 0,
    v: 0,
    zw: 0,
    halts: (s.halte || []).map(() => false),
    haltSt: null,
    haltN: 0,
    done: false,
    arr: null,
    ziel: TYP[s.typ] && TYP[s.typ].ks ? null : undefined
  }));
  return { SS, S, round: 0, notstopp: 0, log: [] };
}
export const clone = g => JSON.parse(JSON.stringify(g));
export const isKS = (N, i) => !!TYP[N.level.schiffe[i].typ].ks;
export const typOf = (N, i) => TYP[N.level.schiffe[i].typ];
const ab = (N, i) => N.level.schiffe[i].ab || 0;

/* Tor zwischen a und b: welches Tor, ist es offen? */
export function torZwischen(N, g, a, b) {
  const ca = N.cells[a],
    cb = N.cells[b];
  const k = ca.kammer || cb.kammer;
  if (!k) return null;
  const s = N.SL[k],
    out = ca.kammer ? b : a;
  const side = out === s.u ? "u" : out === s.o ? "o" : null;
  if (!side) return null;
  return { id: k, side, offen: !!g.SS[k].tor[side] };
}
/* Höchsttempo beim Hineinfahren in b (von a aus), mit Strömung */
export function limitIn(N, a, b) {
  const cb = N.cells[b];
  let lim = cb.lim;
  if (cb.strom && !isRampe(N, a, b)) {
    const ca = N.cells[a];
    let toB;
    if (ca.weg === cb.weg) toB = cb.k > ca.k;
    else toB = cb.k === 0;
    const mitStrom = (cb.strom === "b") === toB;
    if (!mitStrom) lim = Math.max(1, lim - STROM);
  }
  return lim;
}
/* Platz: Breite aller Schiffe in Feld c (ohne Schiff i) */
export function belegt(N, g, c, ohne) {
  let s = 0;
  g.S.forEach((x, j) => {
    if (j !== ohne && x.c === c && !(x.done && N.cells[c].station)) s += typOf(N, j).b;
  });
  return s;
}
export function hatPlatz(N, g, i, c) {
  return belegt(N, g, c, i) + typOf(N, i).b <= N.cells[c].b;
}
/* Zwillingsschleuse: in welche der Kammern fährt Schiff i, wenn es von Feld prev aus zur Schleuse kid kommt?
   Zuerst eine Kammer mit offenem Tor auf seiner Seite, dann eine, in der das Wasser auf seiner Seite steht, sonst die im festen Weg. */
export function kammerWahl(N, g, i, prev, kid) {
  const S = N.SL[kid];
  if (S.zwilling.length < 2) return S.cell;
  const side = prev === S.u ? "u" : prev === S.o ? "o" : null;
  if (!side) return S.cell;
  const b = typOf(N, i).b,
    z = S.zwilling.filter(id => N.SL[id].b >= b),
    frei = id => belegt(N, g, N.SL[id].cell, i) + b <= N.SL[id].b,
    st = id => g.SS[id];
  const pick =
    z.find(id => st(id).tor[side] && !st(id).fuell && frei(id)) ||
    (st(kid).stand === side || st(kid).fuell ? null : z.find(id => id !== kid && st(id).stand === side && !st(id).fuell && frei(id)));
  return pick ? N.SL[pick].cell : S.cell;
}
/* Weg eines Schiffs ab jetzt, mit der Kammerwahl an Zwillingsschleusen */
export function wegVon(N, g, i) {
  const r = N.routes[i];
  if (!N.zw || isKS(N, i)) return r;
  const s = g.S[i],
    out = r.slice();
  out[s.k] = s.c;
  for (let k = s.k + 1; k < out.length; k++) {
    const kid = N.cells[out[k]].kammer;
    if (kid && N.SL[kid].zwilling.length > 1) out[k] = kammerWahl(N, g, i, out[k - 1], kid);
  }
  return out;
}
/* nächstes Feld eines Schiffs */
export function naechstes(N, g, i) {
  const s = g.S[i];
  if (isKS(N, i)) return ksNext(N, s.c, s.ziel);
  const r = N.routes[i];
  if (s.k + 1 >= r.length) return null;
  const kid = N.zw && N.cells[r[s.k + 1]].kammer;
  return kid ? kammerWahl(N, g, i, s.c, kid) : r[s.k + 1];
}
/* Ziel des Halts, der als nächster dran ist (sonst das Ziel) */
function naechsterHalt(N, g, i) {
  const s = g.S[i],
    sh = N.level.schiffe[i];
  const k = s.halts.findIndex(x => !x);
  if (k >= 0) {
    const h = sh.halte[k];
    return typeof h === "string" ? { at: h, min: HALT } : { at: h.at, min: h.min || HALT };
  }
  return { at: sh.ziel, min: 1, ziel: true };
}
export function allowed(N, g, i) {
  const s = g.S[i],
    t = typOf(N, i);
  if (s.done || s.zw > 0 || g.round < ab(N, i)) return [0];
  const out = [];
  const lo = 0 /* bremsen geht immer, bis 0 */,
    hi = t.wendig ? t.v : Math.min(t.v, s.v + ANZIEHEN);
  for (let v = lo; v <= hi; v++) out.push(v);
  return out;
}

/* Begegnungsregel: fährt Schiff i in die enge Strecke ab Feld route[k+d], in der ihm ein Schiff entgegenkommt? */
function engeStrecke(N, g, i, d) {
  const r = wegVon(N, g, i),
    s = g.S[i],
    bi = typOf(N, i).b;
  for (let j = 0; j < g.S.length; j++) {
    if (j === i || isKS(N, j)) continue;
    const sj = g.S[j];
    if (sj.done) continue;
    const bj = typOf(N, j).b,
      rj = wegVon(N, g, j);
    /* kommt j durch das Feld, in dem i gerade ist? */
    const vor = rj.slice(sj.k + 1);
    if (!vor.includes(s.c)) continue;
    for (let x = s.k + d; x < r.length && x < s.k + d + 30 * F; x++) {
      const c = N.cells[r[x]];
      if (c.b >= bi + bj) break;
      if (sj.c === r[x]) return j;
    }
  }
  return null;
}
/* Wie weit kann ein Schiff, das selbst fährt, sicher fahren? Gibt das Tempo für diese Runde zurück. */
export function fahrer(N, g, i) {
  const s = g.S[i],
    t = typOf(N, i),
    al = allowed(N, g, i);
  if (al.length === 1) return al[0];
  const r = wegVon(N, g, i),
    h = naechsterHalt(N, g, i);
  /* steht im Halt und ist noch nicht fertig */
  if (s.v === 0 && N.cells[s.c].station === h.at && s.haltSt === h.at && s.haltN < h.min && !h.ziel) return 0;
  if (N.cells[s.c].station === h.at && s.v <= 1 && !(s.haltSt === h.at && s.haltN >= h.min)) return 0;
  const H = 12 * F,
    lim = [],
    wall = { d: H + 1 };
  for (let d = 1; d <= H; d++) {
    const x = s.k + d;
    if (x >= r.length) {
      wall.d = Math.min(wall.d, d);
      break;
    }
    const a = r[x - 1],
      b = r[x];
    const tor = torZwischen(N, g, a, b);
    if (tor && !tor.offen) {
      wall.d = d;
      break;
    }
    if (g.SS[N.cells[b].kammer || ""] && g.SS[N.cells[b].kammer].fuell > 0) {
      wall.d = d;
      break;
    }
    if (belegt(N, g, b, i) + t.b > N.cells[b].b) {
      wall.d = d;
      break;
    }
    if (engeStrecke(N, g, i, d) != null) {
      wall.d = d;
      break;
    }
    lim[d] = limitIn(N, a, b);
    if (N.cells[b].station === h.at) {
      wall.d = d + 1;
      break;
    }
  }
  /* Bremsen geht immer bis 0: es reicht, dass diese Runde frei ist */
  const okMove = u => {
    for (let d = 1; d <= u; d++) if (d >= wall.d || (lim[d] || 0) < u) return false;
    return true;
  };
  for (let k = al.length - 1; k >= 0; k--) {
    const v = al[k];
    if (v === 0) return 0;
    if (okMove(v)) return v;
  }
  return al[0];
}

/* ---------- Schleuse bedienen ----------
   act: "u" / "o" Tor auf/zu (Umschalten) oder "u+" / "u-" usw., "w" Wasser wechseln. Kontrollschiff ks muss da sein. */
export function anSchleuse(N, g, ks, id) {
  const s = N.SL[id],
    c = g.S[ks].c;
  return c === s.u || c === s.o || c === s.cell;
}
export function welcheSchleuse(N, g, ks) {
  return Object.keys(N.SL).find(id => anSchleuse(N, g, ks, id)) || null;
}
/* alle Schleusen, die das Kontrollschiff gerade bedienen kann (bei Zwillingsschleusen zwei) */
export function schleusenHier(N, g, ks) {
  return Object.keys(N.SL).filter(id => anSchleuse(N, g, ks, id));
}
export function bediene(N, g, ks, id, act) {
  const S = N.SL[id],
    st = g.SS[id];
  if (!S) return { err: "Diese Schleuse gibt es nicht." };
  if (ks == null || !isKS(N, ks) || !anSchleuse(N, g, ks, id)) return { err: `Zuerst muss ein Kontrollschiff zur Schleuse ${S.name} fahren.` };
  if (st.fuell > 0) {
    /* in der gleichen Runde (vor «Los» bzw. «Bereit») lässt es sich noch abwählen */
    if (act === "w" && st.seit === g.round && st.fuell === FUELL) {
      st.fuell = 0;
      return { ok: true, ev: "stopp" };
    }
    return { err: `In der Schleuse ${S.name} läuft das Wasser noch ${st.fuell} Minute${st.fuell > 1 ? "n" : ""}.` };
  }
  if (act === "w") {
    if (st.tor.u || st.tor.o) return { err: "Zuerst beide Tore schliessen, dann Wasser wechseln." };
    st.fuell = FUELL;
    st.seit = g.round;
    return { ok: true, ev: "wasser" };
  }
  const side = act[0],
    want = act.length > 1 ? act[1] === "+" : !st.tor[side];
  if (side !== "u" && side !== "o") return { err: "?" };
  if (want && st.stand !== side) return { err: `Das ${side === "u" ? "untere" : "obere"} Tor geht nicht auf: Das Wasser steht ${st.stand === "u" ? "unten" : "oben"}.` };
  st.tor[side] = want;
  return { ok: true, ev: want ? "auf" : "zu" };
}
export function setZiel(N, g, ks, cell) {
  if (!isKS(N, ks)) return false;
  g.S[ks].ziel = cell;
  return true;
}
/* Feld, von dem aus ein Kontrollschiff eine Schleuse am schnellsten erreicht */
export function schleusenPlatz(N, g, ks, id) {
  const S = N.SL[id],
    c = g.S[ks].c;
  if (c === S.u || c === S.o) return c;
  const du = ksDist(N, S.u).get(c),
    dO = ksDist(N, S.o).get(c);
  if (du == null) return S.o;
  if (dO == null) return S.u;
  return dO < du ? S.o : S.u;
}

/* ---------- Eine Runde fahren ----------
   plan[i] = Tempo oder null (fährt selbst). Kontrollschiffe fahren zu ihrem Ziel (g.S[i].ziel).
   Gibt das Ergebnis zurück; g selbst bleibt unverändert. */
export function step(N, g0, plan) {
  const g = clone(g0),
    L = N.level,
    n = g.S.length,
    ev = [],
    moves = g.S.map(() => []);
  const self = [],
    v = [];
  for (let i = 0; i < n; i++) {
    const al = allowed(N, g0, i);
    const p = plan[i];
    self[i] = p != null && !isKS(N, i);
    if (isKS(N, i)) v[i] = Math.max(0, Math.min(p == null ? typOf(N, i).v : p, ...al.slice(-1)));
    else if (p == null) v[i] = fahrer(N, g0, i);
    else v[i] = al.includes(p) ? p : Math.max(al[0], Math.min(p, al[al.length - 1]));
  }
  const order = [...Array(n).keys()].sort((a, b) => (self[b] ? 1 : 0) - (self[a] ? 1 : 0) || a - b);
  const moved = new Array(n).fill(0),
    stop = new Array(n).fill(false),
    rampe = new Array(n).fill(false);
  for (let tick = 1; tick <= VMAX; tick++) {
    for (const i of order) {
      const s = g.S[i];
      if (stop[i] || v[i] < tick || s.done) continue;
      const nx = naechstes(N, g, i);
      if (nx == null) {
        stop[i] = true;
        continue;
      }
      const ks = isKS(N, i);
      if (ks && isRampe(N, s.c, nx)) {
        /* Bootsrampe: nur am Anfang der Runde, danach steht das Kontrollschiff */
        if (tick > 1 || !hatPlatz(N, g, i, nx)) {
          stop[i] = true;
          continue;
        }
        s.c = nx;
        moves[i].push(nx);
        moved[i]++;
        stop[i] = rampe[i] = true;
        continue;
      }
      let why = null;
      const tor = torZwischen(N, g, s.c, nx);
      if (tor && !tor.offen) why = "tor";
      else if ((ks ? tick : v[i]) > limitIn(N, s.c, nx)) why = "tempo";
      if (why) {
        stop[i] = true;
        if (self[i]) {
          /* bremst und bleibt davor stehen – keine Strafminuten, kostet aber den Stern «ohne Bremsen» */
          g.notstopp++;
          ev.push({ type: "not", i, why, cell: s.c, lim: limitIn(N, s.c, nx), tor });
        }
        continue;
      }
      if (!hatPlatz(N, g, i, nx)) {
        if (self[i]) {
          const j = g.S.findIndex((x, jj) => jj !== i && x.c === nx);
          return { crash: { a: i, b: j, cell: nx, tick }, g: g0, ev, moves };
        }
        stop[i] = true;
        continue;
      }
      if (!self[i] && !ks && engeStrecke(N, g, i, 1) != null) {
        stop[i] = true;
        continue;
      }
      s.c = nx;
      if (!ks) s.k++;
      moves[i].push(nx);
      moved[i]++;
    }
  }
  /* Rundenende */
  g.round++;
  for (const [id, st] of Object.entries(g.SS))
    if (st.fuell > 0) {
      st.fuell--;
      if (st.fuell === 0) {
        st.stand = st.stand === "u" ? "o" : "u";
        ev.push({ type: "wasser", id, stand: st.stand });
      }
    }
  for (let i = 0; i < n; i++) {
    const s = g.S[i],
      sh = L.schiffe[i];
    s.v = rampe[i] || (self[i] && s.zw > NOT) ? 0 : moved[i];
    if (s.zw > 0) s.zw--;
    if (s.done || isKS(N, i)) continue;
    const st = s.v === 0 ? N.cells[s.c].station : null;
    if (st) {
      s.haltN = s.haltSt === st ? s.haltN + 1 : 1;
      s.haltSt = st;
    } else {
      s.haltN = 0;
      s.haltSt = null;
    }
    (sh.halte || []).forEach((h, k) => {
      const at_ = typeof h === "string" ? h : h.at,
        need = typeof h === "string" ? HALT : h.min || HALT;
      if (!s.halts[k] && st === at_ && s.haltN >= need && (k === 0 || s.halts[k - 1])) {
        s.halts[k] = true;
        ev.push({ type: "halt", i, at: at_ });
      }
    });
    if (st && st === sh.ziel && s.halts.every(Boolean) && s.k === N.routes[i].length - 1 && g.round > ab(N, i)) {
      s.done = true;
      s.arr = g.round;
      ev.push({ type: "ziel", i, round: g.round });
    }
  }
  return { g, ev, moves };
}
export function fertig(N, g) {
  return g.S.every((s, i) => s.done || isKS(N, i));
}

/* Vorschau für die Schiffskarte: Tempo vorne und Abstand zum geschlossenen Tor */
export function vorschau(N, g, i, n = 8 * F) {
  const s = g.S[i],
    out = { lim: [], tor: null, eng: null };
  if (isKS(N, i)) return out;
  const r = wegVon(N, g, i);
  for (let d = 1; d <= n && s.k + d < r.length; d++) {
    const a = r[s.k + d - 1],
      b = r[s.k + d];
    const t = torZwischen(N, g, a, b);
    if (t && !t.offen) {
      out.tor = { d, id: t.id };
      break;
    }
    out.lim.push(limitIn(N, a, b));
    if (out.eng == null && belegt(N, g, b, i) + typOf(N, i).b > N.cells[b].b) out.eng = d;
  }
  return out;
}

/* Sterne: je Schiff bis zur Wunschzeit, einer ohne Notstopp */
export function stars(N, g) {
  let n = 0,
    max = 1;
  N.level.schiffe.forEach((sh, i) => {
    if (isKS(N, i)) return;
    max++;
    const s = g.S[i];
    if (s.done && s.arr <= sh.wunsch) n++;
  });
  if (g.notstopp === 0 && fertig(N, g)) n++;
  return { n, max };
}

/* ---------- Schleusenmeister (für Musterlösung und Wunschzeiten) ----------
   Entscheidet für jede Schleuse, wie die Tore stehen sollen, und schickt die Kontrollschiffe dorthin, wo sie gebraucht werden. */
function wuensche(N, g, P) {
  const out = {};
  for (const [id, S] of Object.entries(N.SL)) {
    const st = g.SS[id],
      inside = [],
      appr = { u: [], o: [] };
    g.S.forEach((s, j) => {
      if (isKS(N, j) || s.done) return;
      const r = wegVon(N, g, j);
      if (s.c === S.cell) {
        const nx = r[s.k + 1];
        inside.push({ j, exit: nx === S.u ? "u" : "o", b: typOf(N, j).b });
        return;
      }
      const idx = r.indexOf(S.cell, s.k + 1);
      if (idx < 0) return;
      /* zuerst durch eine andere Schleuse? Dann ist diese noch nicht dran */
      for (let x = s.k + 1; x < idx; x++) if (N.cells[r[x]].kammer) return;
      const side = r[idx - 1] === S.u ? "u" : r[idx - 1] === S.o ? "o" : null;
      if (!side) return;
      const d = idx - s.k,
        t = typOf(N, j),
        eta = Math.max(0, ab(N, j) - g.round) + Math.ceil(d / t.v) + (s.halts.some(x => !x) ? 1 : 0);
      appr[side].push({ j, d, eta, b: t.b });
    });
    let want = null,
      need = Infinity;
    if (st.fuell > 0) need = st.fuell;
    else if (inside.length) {
      const ex = inside[0].exit;
      need = 0;
      if (st.stand === ex) want = { [ex]: true, [ex === "u" ? "o" : "u"]: false };
      else {
        const cap = S.b - inside.reduce((a, x) => a + x.b, 0);
        const more = appr[st.stand].filter(x => x.b <= cap && x.eta <= P.warte);
        if (more.length && (st.hold || 0) < P.warte) want = { [st.stand]: true, hold: true };
        else want = { u: false, o: false, w: true };
      }
    } else {
      const eu = appr.u.length ? Math.min(...appr.u.map(x => x.eta)) : Infinity,
        eo = appr.o.length ? Math.min(...appr.o.map(x => x.eta)) : Infinity;
      if (eu < Infinity || eo < Infinity) {
        let side = eu < eo ? "u" : eo < eu ? "o" : st.stand;
        if (P.prio === "stand" && Math.abs(eu - eo) <= 2) side = (st.stand === "u" ? eu : eo) < Infinity ? st.stand : side;
        need = Math.min(eu, eo);
        const lead = side === st.stand ? 0 : FUELL;
        if (side === st.stand) want = { [side]: true, [side === "u" ? "o" : "u"]: false };
        else want = { u: false, o: false, w: true };
        /* noch weit weg: erst später umstellen */
        if ((side === "u" ? eu : eo) > lead + P.vor) {
          need = (side === "u" ? eu : eo) - lead - P.vor;
          want = { later: true, ...want };
        }
      }
    }
    const wartend = appr.u.concat(appr.o).filter(x => x.eta <= 1).length + inside.length;
    out[id] = { want, need, wartend };
  }
  return out;
}
function aktionen(N, g, id, want) {
  const st = g.SS[id],
    acts = [];
  if (!want || want.later || st.fuell > 0) return acts;
  for (const side of ["u", "o"]) if (want[side] === false && st.tor[side]) acts.push(side + "-");
  for (const side of ["u", "o"]) if (want[side] === true && !st.tor[side] && st.stand === side) acts.push(side + "+");
  if (want.w && !(st.tor.u && !acts.includes("u-")) && !(st.tor.o && !acts.includes("o-"))) acts.push("w");
  return acts;
}
export function meister(N, g, P = {}) {
  P = { warte: 1, vor: 2, prio: "frueh", ...P };
  const W = wuensche(N, g, P),
    acts = [],
    ks = {};
  const kss = g.S.map((_, i) => i).filter(i => isKS(N, i));
  const frei = new Set(Object.keys(N.SL));
  for (const i of kss) {
    const mine = (N.level.schiffe[i].schleusen || Object.keys(N.SL)).filter(id => frei.has(id));
    const hier = schleusenHier(N, g, i).filter(id => mine.includes(id)),
      here = hier[0] || null;
    /* zuerst handeln, wo das Kontrollschiff gerade ist (bei Zwillingsschleusen an beiden Kammern) */
    for (const h of hier) {
      const a = aktionen(N, g, h, W[h].want);
      for (const act of a) acts.push([i, h, act]);
      if (W[h].want && W[h].want.hold) g.SS[h].hold = (g.SS[h].hold || 0) + 1;
      else g.SS[h].hold = 0;
    }
    /* wohin als nächstes? */
    let best = null,
      bs = Infinity;
    for (const id of mine) {
      const w = W[id];
      if (w.need === Infinity) continue;
      const plc = schleusenPlatz(N, g, i, id),
        dd = ksDist(N, plc).get(g.S[i].c);
      if (dd == null) continue;
      const travel = Math.ceil(dd / TYP.Kontrollschiff.v) + (dd > 0 ? 1 : 0);
      const pending = w.want && !w.want.later && aktionen(N, g, id, w.want).length > 0;
      const score = Math.max(w.need, travel) + (pending ? 0 : 0.5) + dd * 0.01 + (hier.includes(id) ? -0.3 : 0) - (P.gew || 0) * w.wartend - (P.fern || 0) * travel;
      if (score < bs) {
        bs = score;
        best = id;
      }
    }
    if (best) {
      ks[i] = { ziel: schleusenPlatz(N, g, i, best), v: typOf(N, i).v };
      frei.delete(best);
    } else ks[i] = { ziel: g.S[i].c, v: 0 };
  }
  return { acts, ks };
}
/* Eine Runde mit dem Schleusenmeister; alle Schiffe fahren selbst */
function meisterRunde(N, g, P) {
  const m = meister(N, g, P);
  const y = clone(g);
  for (const [i, id, act] of m.acts) bediene(N, y, i, id, act);
  for (const [i, k] of Object.entries(m.ks)) y.S[i].ziel = k.ziel;
  const plan = y.S.map((_, i) => (isKS(N, i) ? (m.ks[i] ? m.ks[i].v : 0) : null));
  const res = step(N, y, plan);
  /* Zähler hold behalten */
  for (const id of Object.keys(N.SL)) res.g.SS[id].hold = y.SS[id].hold || 0;
  return { res, rec: { acts: m.acts, ks: Object.fromEntries(Object.entries(m.ks).map(([i, k]) => [i, [k.ziel, k.v]])) } };
}
export function loese(N, opts = {}) {
  const maxR = opts.maxR || 160;
  let best = null;
  const params = [];
  for (const warte of [0, 1, 2, 3])
    for (const vor of [1, 2, 4])
      for (const prio of ["frueh", "stand"]) for (const gew of [0, 2, 6]) for (const fern of [0, 0.5]) params.push({ warte, vor, prio, gew, fern });
  for (const P of params) {
    let g = newGame(N);
    const replay = [];
    let bad = false;
    for (let r = 0; r < maxR && !fertig(N, g); r++) {
      const { res, rec } = meisterRunde(N, g, P);
      if (res.crash) {
        bad = true;
        break;
      }
      replay.push(rec);
      g = res.g;
    }
    if (bad || !fertig(N, g)) continue;
    const arr = g.S.map(s => s.arr);
    const score = arr.reduce((a, x) => a + (x || 0), 0) + Math.max(...arr.map(x => x || 0)) * 2;
    if (!best || score < best.score) best = { score, arr, replay, P };
  }
  return best;
}
/* Lösung nachspielen: alle Schiffe fahren selbst, Kontrollschiffe und Schleusen wie aufgeschrieben */
export function nachspielen(N, replay) {
  let g = newGame(N);
  for (const [r, st] of replay.entries()) {
    for (const [i, id, act] of st.acts) {
      const x = bediene(N, g, +i, id, act);
      if (x.err) return { error: `Runde ${r + 1}: ${x.err}` };
    }
    for (const [i, [z]] of Object.entries(st.ks)) g.S[i].ziel = z;
    const plan = g.S.map((_, i) => (isKS(N, i) ? (st.ks[i] ? st.ks[i][1] : 0) : null));
    const res = step(N, g, plan);
    if (res.crash) return { error: "Zusammenstoss in Runde " + (r + 1) };
    g = res.g;
  }
  if (!fertig(N, g)) return { error: "nicht alle angekommen" };
  return { arr: g.S.map(s => s.arr) };
}
/* Schnellste Fahrt eines Schiffs, wenn alle Schleusen für es bereitstehen (untere Schranke, für Tests) */
export function allein(N, i) {
  const L = { ...N.level, schiffe: N.level.schiffe.map((s, j) => (j === i || TYP[s.typ].ks ? s : null)).filter(Boolean) };
  const M = build(L),
    r = loese(M, { maxR: 200 });
  if (!r) return null;
  const k = L.schiffe.indexOf(N.level.schiffe[i]);
  return r.arr[k];
}
