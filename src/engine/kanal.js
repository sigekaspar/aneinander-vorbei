/* Kanalwelt · Engine (ohne Bildschirm, läuft auch in Node). Version 2 (3.12.2026).
   Wasserwege aus Feldern, Schleusen mit zwei Toren (auch lange Kammern und Doppelschleusen),
   Schiffe mit Breite UND Länge, Kontrollschiffe.
   Regeln (gleich wie in der Druckvorlage «Kanalwelt»):
   - 1 Runde = 1 Minute. Tempo = Felder pro Runde. Bremsen bis 0 jederzeit, schneller werden höchstens +4 pro Runde
     (wendige Boote: sofort jedes Tempo).
   - Tempo: Paddelboot 2, Segelboot 6, Frachtschiff/Sandschiff/Flusskreuzer/Passagierschiff/Autofähre 8,
     Yacht und Seeschiffe 10, Kontrollschiff 12.
   - Breite (Platz): Alle Schiffe in einem Feld zusammen dürfen nicht breiter sein als das Feld:
     Kanal 3, Ausweichstelle 4, Vorhafen 5, Fluss 4, Seekanal 4, See 8, Meer und Hafen 12, Kammer je nach Schleuse.
     Schiffe: kleine 1, Frachtschiff/Sandschiff/Flusskreuzer 2, Autofähre und Seeschiffe 3.
   - Länge: Ein Schiff belegt so viele Felder hintereinander, wie es lang ist (Paddelboot 1, Frachtschiff 3, Seeschiff 4).
     Eine Kammer ist mehrere Felder lang; ein Schiff passt nur hinein, wenn die Kammer lang genug ist.
   - Höchsttempo beim Hineinfahren: Hafen 2, Kammer 2, Feld vor/hinter der Kammer 4, Vorhafen 6, Kanal und Seekanal 8,
     Fluss 10 (gegen die Strömung 8), See 10, Meer 12. Zu schnell geht nicht – das Schiff fährt dann nur so weit, wie es darf.
   - Schleuse: Wasser unten oder oben. Ein Tor geht nur auf, wenn das Wasser auf seiner Seite steht, und nur zu,
     wenn kein Schiff im Tor steht. Wasser wechseln nur mit beiden Toren zu, dauert 2 Runden (in der gleichen Runde
     wieder abwählbar). Bedienen nur mit einem Kontrollschiff direkt vor oder hinter der Kammer.
   - Doppelschleuse: zwei Kammern nebeneinander, beide von beiden Seiten befahrbar. Ein Schiff fährt in die Kammer,
     deren Tor auf seiner Seite offen ist und die Platz hat.
   - Kontrollschiffe fahren über die Bootsrampe neben der Schleuse (1 Runde), nie durch die Kammer.
   - Selbst gesteuert: Vor einem geschlossenen Tor hält das Schiff an (keine Strafe). Kein Platz im Feld:
     Zusammenstoss, die Runde gilt nicht.
   - Schiffe, die selbst fahren: so schnell es geht, halten vor Toren, warten, wenn vorne kein Platz ist,
     und fahren nicht in eine enge Strecke, in der ihnen ein Schiff entgegenkommt, an dem sie nicht vorbeikommen.
   - Ankunft: Spitze im Zielhafen, Tempo 0, alle Halte erledigt. Halt: Tempo 0 im Hafen, so viele Minuten wie verlangt.
   Detailstufe (15.12.2026, wie Strasse und Zug):
   - Fahrplan: Schiff fährt erst ab Runde «ab»; Halt {at, min, ab} gilt erst ab Runde ab als erledigt.
   - Ladung: Halt {at, laden: true} belädt, {at, loeschen: true} entlädt. Beladene Schiffe mit Tiefgang (Fracht-, Sand-,
     Containerschiff) dürfen bei Niedrigwasser nicht in die betroffenen Felder.
   - Klappbrücke (Feld mit «bruecke»): hohe Schiffe (Segelboot, Container-, Kreuzfahrtschiff) kommen nur durch, wenn sie offen ist.
     Auf- und zuklappen darf man jederzeit, zu nur, wenn kein Schiff darunter ist. Solange sie offen ist, warten Autos.
   - Störungen mit Uhrzeit (3 Minuten vorher angesagt): Sperrung (Treibholz, Regatta), Niedrigwasser, Nebel (höchstens 2),
     Schleuse defekt (nicht bedienbar), Verspätung (Abfahrt später).
   - Reisende warten im Hafen und steigen in ein Schiff, das dort hält und noch zu ihrem Ziel fährt. */

export const KMH = 2.5; /* 1 Feld pro Runde ≈ 2,5 km/h (nur zur Anzeige) */
export const FELD = 7.5; /* mm pro Feld auf dem Plan */
export const TYP = {
  Paddelboot: { name: "Paddelboot", b: 1, l: 1, v: 2, wendig: true, icon: "🛶" },
  Segelboot: { name: "Segelboot", b: 1, l: 1, v: 6, hoch: true, icon: "⛵" },
  Yacht: { name: "Yacht", b: 1, l: 2, v: 10, icon: "🛥" },
  Frachtschiff: { name: "Frachtschiff", b: 2, l: 3, v: 8, tief: true, icon: "🚢" },
  Sandschiff: { name: "Sandschiff", b: 2, l: 3, v: 8, tief: true, icon: "🚢" },
  Flusskreuzer: { name: "Flusskreuzfahrtschiff", b: 2, l: 3, v: 8, icon: "🛳" },
  Passagierschiff: { name: "Passagierschiff", b: 2, l: 3, v: 8, icon: "🛳" },
  Autofaehre: { name: "Autofähre", b: 3, l: 2, v: 8, icon: "⛴" },
  Containerschiff: { name: "Containerschiff", b: 3, l: 4, v: 10, hoch: true, tief: true, icon: "🚢" },
  Kreuzfahrtschiff: { name: "Kreuzfahrtschiff", b: 3, l: 4, v: 10, hoch: true, icon: "🛳" },
  Kontrollschiff: { name: "Kontrollschiff", b: 1, l: 1, v: 12, wendig: true, ks: true, icon: "🚤" }
};
export const ART = {
  kanal: { name: "Kanal", b: 3, lim: 8 },
  fluss: { name: "Fluss", b: 4, lim: 10 },
  seekanal: { name: "Seekanal", b: 4, lim: 8 },
  see: { name: "See", b: 8, lim: 10 },
  meer: { name: "Meer", b: 12, lim: 12 },
  hafen: { name: "Hafen", b: 12, lim: 2 },
  vorhafen: { name: "Vorhafen", b: 5, lim: 6 },
  kammer: { name: "Schleusenkammer", b: 2, lim: 2 }
};
export const FUELL = 2; /* Wasser wechseln: 2 Runden */
export const HALT = 2;
export const ACC = 4; /* schneller werden: höchstens +4 pro Runde */
export const ANGEKUENDIGT = 3; /* Störungen sind so viele Minuten vorher angesagt */
const VMAX = 12;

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
                       schleuse?: { name, unten: "a"|"b", breite } } }   (Schleuse: art "kammer", n = Länge in Feldern)
     a / b: Nachbar am Anfang / Ende: Knoten-Id, "Weg.a" / "Weg.b" oder null (Ufer)
   level.knoten: { id: { pos, art? } }
   level.schiffe: [{ id, typ, start: Ort|Weg|"Weg:k", ziel, halte?: [Ort | {at, min}], schleusen?: [Id…] (nur Kontrollschiff) }] */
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
    for (let k = 0; k < t.n; k++) {
      const s0 = (L * k) / t.n,
        s1 = (L * (k + 1)) / t.n,
        mid = at(t.pts, (s0 + s1) / 2);
      let b = t.breite || ART[art].b,
        lim = t.lim || ART[art].lim,
        aus = false;
      for (const [i0, i1, z] of t.zones || [])
        if (k >= i0 && k <= i1 && z === "ausweiche") {
          b = art === "seekanal" ? 7 : Math.max(b, 4);
          aus = true;
        }
      if (art === "kammer") b = (t.schleuse && t.schleuse.breite) || ART.kammer.b;
      const st = t.station && (!t.halt || t.halt.includes(k)) ? t.station : null;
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
  /* Schleusen: Kammer = alle Felder des Wegs; Tor unten/oben an den Enden */
  const SL = {};
  for (const [id, t] of Object.entries(level.wege)) {
    if (t.art !== "kammer") continue;
    if (!t.schleuse) {
      errors.push(`Kammer ${id} ohne Schleuse`);
      continue;
    }
    const ua = t.schleuse.unten === "a",
      cu = endCell(id, ua ? "a" : "b"),
      co = endCell(id, ua ? "b" : "a"),
      u = resolve(ua ? t.a : t.b),
      o = resolve(ua ? t.b : t.a);
    if (u == null || o == null) {
      errors.push(`Schleuse ${id}: oben und unten braucht Wasser`);
      continue;
    }
    for (const c of T[id]) cells[c].kammer = id;
    SL[id] = { id, name: t.schleuse.name || id, cells: T[id].slice(), cu, co, u, o, b: cells[T[id][0]].b, len: T[id].length };
    cells[u].lim = Math.min(cells[u].lim, 4);
    cells[o].lim = Math.min(cells[o].lim, 4);
    cells[u].an = cells[o].an = id;
  }
  /* Doppelschleusen: Kammern zwischen den gleichen Vorhäfen */
  for (const s of Object.values(SL)) s.zwilling = Object.values(SL).filter(x => x.u === s.u && x.o === s.o).map(x => x.id);
  const stations = [...new Set(cells.filter(c => c.station).map(c => c.station))];
  const N = { level, cells, T, K, SL, errors, stations, dm: {} };
  /* Klappbrücken: das mittlere Feld des Wegs */
  N.BR = {};
  for (const [id, t] of Object.entries(level.wege))
    if (t.bruecke) {
      const c = T[id][Math.floor(T[id].length / 2)];
      cells[c].bruecke = t.bruecke;
      (N.BR[t.bruecke] = N.BR[t.bruecke] || { name: t.bruecke, cells: [] }).cells.push(c);
    }
  /* Störungen: Wege → Felder */
  N.stoer = (level.stoerungen || []).map(st => ({
    ...st,
    zellen: (st.wege || []).flatMap(w => T[w] || []),
    kammern: st.art === "schleuse" ? (st.wege || []).filter(w => SL[w]) : []
  }));
  /* Wege der Schiffe (Doppelschleuse: zuerst die erste Kammer, im Spiel wählt das offene Tor) */
  N.routes = (level.schiffe || []).map(s => {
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
      const p = pathTo(N, r[r.length - 1], c => cells[c].station === at_, typ);
      if (!p) {
        errors.push(`Schiff ${s.id}: kein Weg nach ${at_} (Breite ${typ.b}, Länge ${typ.l})`);
        return r;
      }
      r = r.concat(p.slice(1));
    }
    return r;
  });
  return N;
}
function startCell(N, start) {
  const st = N.cells.find(c => c.station === start);
  if (st) return st.id;
  if (N.T[start]) return N.T[start][0];
  const mm = /^(.+):(-?\d+)$/.exec(start || "");
  if (mm && N.T[mm[1]]) {
    const n = N.T[mm[1]].length,
      k = +mm[2] < 0 ? n + +mm[2] : +mm[2];
    return N.T[mm[1]][Math.max(0, Math.min(k, n - 1))];
  }
  return null;
}
/* passt ein Schiff (Breite, Länge) durch Feld c? */
const passt = (N, c, typ) => {
  const x = N.cells[c];
  if (!typ) return true;
  if (x.b < typ.b) return false;
  if (x.kammer && N.SL[x.kammer].len < typ.l) return false;
  return true;
};
/* kürzester Weg (Breitensuche), ohne Bootsrampen, nur wo das Schiff hindurchpasst */
export function pathTo(N, from, goal, typ) {
  if (goal(from)) return [from];
  const prev = new Map([[from, -1]]),
    q = [from];
  while (q.length) {
    const c = q.shift();
    for (const n of N.cells[c].nb) {
      if (prev.has(n) || !passt(N, n, typ)) continue;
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
    if (c === s.u && !out.includes(s.o)) out.push(s.o);
    if (c === s.o && !out.includes(s.u)) out.push(s.u);
  }
  return out;
}
export const isRampe = (N, a, b) => Object.values(N.SL).some(s => (a === s.u && b === s.o) || (a === s.o && b === s.u));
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

/* ---------- Spielstand ----------
   S[i]: { c (Spitze), cells (Spitze zuerst, bis Länge), r (Weg), k (Index der Spitze im Weg), v, halts, haltSt, haltN, done, arr, ziel (Kontrollschiff) } */
export function newGame(N) {
  const L = N.level,
    SS = {};
  for (const id of Object.keys(N.SL)) {
    const w = (L.wasser && L.wasser[id]) || "u";
    SS[id] = { stand: w, tor: { u: false, o: false }, fuell: 0, seit: -1 };
  }
  const S = (L.schiffe || []).map((s, i) => ({
    c: N.routes[i][0],
    cells: [N.routes[i][0]],
    r: N.routes[i].slice(),
    k: 0,
    v: 0,
    halts: (s.halte || []).map(() => false),
    haltSt: null,
    haltN: 0,
    done: false,
    arr: null,
    ziel: TYP[s.typ] && TYP[s.typ].ks ? null : undefined,
    beladen: !!s.beladen
  }));
  const BR = {};
  for (const name of Object.keys(N.BR || {})) BR[name] = { offen: false, autos: 0 };
  const g = { SS, S, BR, round: 0, log: [] };
  /* Reisende: wer im Starthafen eines Schiffs wartet, das zu seinem Ziel fährt, ist schon an Bord */
  g.P = (L.reisende || []).map(p => ({ at: p.von, in: null, done: false }));
  (L.reisende || []).forEach((p, k) => {
    const j = S.findIndex((s, i) => !TYP[L.schiffe[i].typ].ks && N.cells[s.c].station === p.von && faehrtNach(N, g, i, p.nach));
    if (j >= 0) Object.assign(g.P[k], { at: null, in: j });
  });
  return g;
}
export const clone = g => JSON.parse(JSON.stringify(g));
export const isKS = (N, i) => !!TYP[N.level.schiffe[i].typ].ks;
export const typOf = (N, i) => TYP[N.level.schiffe[i].typ];

/* Tor zwischen a und b: welches Tor, ist es offen? */
export function torZwischen(N, g, a, b) {
  const ca = N.cells[a],
    cb = N.cells[b];
  const k = ca.kammer && cb.kammer === ca.kammer ? null : cb.kammer || ca.kammer;
  if (!k) return null;
  const s = N.SL[k];
  let side = null;
  if (cb.kammer === k) side = b === s.cu && a === s.u ? "u" : b === s.co && a === s.o ? "o" : null;
  else side = a === s.cu && b === s.u ? "u" : a === s.co && b === s.o ? "o" : null;
  if (!side) return null;
  return { id: k, side, offen: !!g.SS[k].tor[side] };
}
/* ---------- Störungen ---------- */
export const aktiv = (st, r) => r >= st.von && (st.bis == null || r < st.bis);
export function stoerungenBei(N, r) {
  return (N.stoer || []).filter(st => st.art !== "verspaetung" && aktiv(st, r));
}
export function angekuendigt(N, r) {
  return (N.stoer || []).filter(st => st.art !== "verspaetung" && r < st.von && r >= st.von - ANGEKUENDIGT);
}
/* Darf Schiff i in Feld c? Sonst der Grund: sperrung | seicht | bruecke */
export function sperrGrund(N, g, i, c) {
  const r = g.round,
    t = typOf(N, i),
    s = g.S[i];
  for (const st of N.stoer || []) {
    if (!aktiv(st, r) || !st.zellen.includes(c)) continue;
    if (st.art === "sperrung") return { grund: "sperrung", st };
    if (st.art === "niedrigwasser" && t.tief && s.beladen) return { grund: "seicht", st };
  }
  const br = N.cells[c].bruecke;
  if (br && t.hoch && !(g.BR && g.BR[br] && g.BR[br].offen)) return { grund: "bruecke", br };
  return null;
}
export function schleuseDefekt(N, r, id) {
  return (N.stoer || []).find(st => st.art === "schleuse" && aktiv(st, r) && st.kammern.includes(id)) || null;
}
/* Klappbrücke auf/zu (act "auf"/"zu" oder umschalten) */
export function klappe(N, g, name, act) {
  const B = N.BR[name],
    st = g.BR && g.BR[name];
  if (!B || !st) return { err: "Diese Brücke gibt es nicht." };
  const want = act === "auf" ? true : act === "zu" ? false : !st.offen;
  if (want === st.offen) return { ok: true };
  if (!want && g.S.some(s => !s.done && s.cells.some(c => B.cells.includes(c))))
    return { err: `Die ${name} geht nicht zu: Ein Schiff ist darunter.` };
  st.offen = want;
  return { ok: true, ev: want ? "auf" : "zu" };
}
/* Fährt Schiff i noch nach Ort o (Ziel oder offener Halt)? */
export function faehrtNach(N, g, i, o) {
  const sh = N.level.schiffe[i],
    s = g.S[i];
  if (isKS(N, i) || s.done) return false;
  return sh.ziel === o || (sh.halte || []).some((h, k) => !s.halts[k] && (typeof h === "string" ? h : h.at) === o);
}
function reisendeRunde(N, g, ev) {
  (N.level.reisende || []).forEach((p, k) => {
    const P = g.P[k];
    if (P.done) return;
    if (P.in != null) {
      const j = P.in,
        s = g.S[j];
      if (s.v === 0 && N.cells[s.c].station === p.nach) {
        Object.assign(P, { in: null, done: true, at: p.nach });
        ev.push({ type: "aus", p: k, i: j, at: p.nach });
      }
      return;
    }
    const j = g.S.findIndex((s, i) => !isKS(N, i) && !s.done && s.v === 0 && N.cells[s.c].station === P.at && faehrtNach(N, g, i, p.nach));
    if (j >= 0) {
      P.in = j;
      P.at = null;
      ev.push({ type: "ein", p: k, i: j, at: p.von });
    }
  });
}
/* Höchsttempo beim Hineinfahren in b (von a aus), mit Strömung (und Nebel, wenn der Spielstand g dabei ist) */
export function limitIn(N, a, b, g) {
  const cb = N.cells[b];
  let lim = cb.lim;
  if (cb.strom && !isRampe(N, a, b)) {
    const ca = N.cells[a];
    const toB = ca.weg === cb.weg ? cb.k > ca.k : cb.k === 0;
    const mitStrom = (cb.strom === "b") === toB;
    if (!mitStrom) lim = Math.max(2, lim - 2);
  }
  if (g && (N.stoer || []).some(st => st.art === "nebel" && aktiv(st, g.round) && st.zellen.includes(b))) lim = Math.min(lim, 2);
  return lim;
}
/* Platz: Breite aller Schiffe in Feld c (ohne Schiff i) */
export function belegt(N, g, c, ohne) {
  let s = 0;
  g.S.forEach((x, j) => {
    if (j !== ohne && !x.done && x.cells.includes(c)) s += typOf(N, j).b;
  });
  return s;
}
export function hatPlatz(N, g, i, c) {
  return belegt(N, g, c, i) + typOf(N, i).b <= N.cells[c].b;
}
export function wer(N, g, c, ohne) {
  return g.S.findIndex((x, j) => j !== ohne && !x.done && x.cells.includes(c));
}
export function naechstes(N, g, i) {
  const s = g.S[i];
  if (isKS(N, i)) return ksNext(N, s.c, s.ziel);
  return s.k + 1 < s.r.length ? s.r[s.k + 1] : null;
}
function naechsterHalt(N, g, i) {
  const s = g.S[i],
    sh = N.level.schiffe[i];
  const k = s.halts.findIndex(x => !x);
  if (k >= 0) {
    const h = sh.halte[k];
    return typeof h === "string" ? { at: h, min: HALT } : { at: h.at, min: h.min || HALT, ab: h.ab };
  }
  return { at: sh.ziel, min: 1, ziel: true };
}
export function allowed(N, g, i) {
  const s = g.S[i],
    t = typOf(N, i);
  if (s.done || g.round < (N.level.schiffe[i].ab || 0)) return [0];
  const hi = t.wendig ? t.v : Math.min(t.v, s.v + ACC);
  const out = [];
  for (let v = 0; v <= hi; v += 2) out.push(v);
  if (out[out.length - 1] !== hi) out.push(hi);
  return out;
}

/* ---------- Doppelschleuse: in welche Kammer? ----------
   Kommt die nächste Kammer im Weg zu einer Doppelschleuse, nimmt das Schiff die beste Kammer:
   1. Tor auf meiner Seite offen und Platz, 2. Wasser auf meiner Seite und leer, 3. die bisherige. */
function kammerWahl(N, g, i) {
  const s = g.S[i],
    t = typOf(N, i),
    r = s.r;
  for (let x = s.k + 1; x < r.length && x < s.k + 40; x++) {
    const kid = N.cells[r[x]].kammer;
    if (!kid) continue;
    if (x === s.k + 1 && N.cells[s.c].kammer === kid) return; /* schon drin */
    const S0 = N.SL[kid];
    if (S0.zwilling.length < 2) return;
    const vor = r[x - 1],
      side = vor === S0.u ? "u" : vor === S0.o ? "o" : null;
    if (!side) return;
    let y = x;
    while (y < r.length && N.cells[r[y]].kammer === kid) y++;
    const nach = r[y];
    const score = id => {
      const S = N.SL[id],
        st = g.SS[id];
      if (S.len < t.l || S.b < t.b) return -1;
      const ein = side === "u" ? S.cu : S.co;
      const leer = !g.S.some((o, j) => j !== i && !o.done && o.cells.some(c => N.cells[c].kammer === id));
      if (st.tor[side] && belegt(N, g, ein, i) + t.b <= S.b) return 3;
      if (st.stand === side && st.fuell === 0 && leer) return 2;
      if (leer) return 1;
      return 0;
    };
    let best = kid,
      bs = score(kid);
    for (const id of S0.zwilling) {
      const sc = score(id);
      if (sc > bs) {
        bs = sc;
        best = id;
      }
    }
    if (best !== kid) {
      const S = N.SL[best],
        cellsIn = S.cells.slice();
      if (cellsIn[0] !== (side === "u" ? S.cu : S.co)) cellsIn.reverse();
      const neu = r.slice(0, x).concat(cellsIn, r.slice(y));
      if (neu[x + cellsIn.length] === nach) s.r = neu;
    }
    return;
  }
}

/* Begegnungsregel: fährt Schiff i in die enge Strecke ab Feld r[k+d], in der ihm ein Schiff entgegenkommt? */
function engeStrecke(N, g, i, d) {
  const s = g.S[i],
    r = s.r,
    bi = typOf(N, i).b;
  for (let j = 0; j < g.S.length; j++) {
    if (j === i || isKS(N, j)) continue;
    const sj = g.S[j];
    if (sj.done) continue;
    const bj = typOf(N, j).b,
      lj = typOf(N, j).l;
    /* kommt j mir entgegen? (sein Weg führt über das Feld, auf dem ich bin oder in das ich fahre) */
    const vor = new Set(sj.r.slice(sj.k + 1));
    let entgegen = false;
    for (let x = s.k; x <= s.k + d && x < r.length; x++) if (vor.has(r[x])) entgegen = true;
    if (!entgegen) continue;
    /* eng = zu wenig Platz für beide (andere Schiffe im Feld mitgezählt). Die enge Strecke endet erst,
       wenn so viele breite Felder hintereinander kommen, dass j ganz darin warten kann. */
    let breit = 0;
    for (let x = s.k + d; x < r.length && x < s.k + d + 60; x++) {
      const c = N.cells[r[x]],
        drin = sj.cells.includes(r[x]),
        andere = belegt(N, g, r[x], i) - (drin ? bj : 0);
      if (c.b - andere >= bi + bj) {
        breit++;
        if (breit >= lj || c.station) break;
      } else {
        if (drin) return j;
        breit = 0;
      }
    }
  }
  return null;
}
/* Hat das ganze Schiff in der Kammer Platz? (freie Felder ab dem Eingang, Route-Index x) */
function kammerPlatz(N, g, i, x) {
  const s = g.S[i],
    t = typOf(N, i),
    kid = N.cells[s.r[x]].kammer;
  let n = 0;
  for (let y = x; y < s.r.length && N.cells[s.r[y]].kammer === kid; y++) {
    if (belegt(N, g, s.r[y], i) + t.b > N.cells[s.r[y]].b) break;
    n++;
  }
  return n >= t.l;
}
/* Wie weit fährt ein Schiff, das selbst fährt, in dieser Runde? (Bremsen ist frei, also nur Wände und Tempo) */
export function fahrer(N, g, i) {
  const s = g.S[i],
    t = typOf(N, i),
    al = allowed(N, g, i);
  if (al.length === 1) return al[0];
  const r = s.r,
    h = naechsterHalt(N, g, i);
  if (N.cells[s.c].station === h.at && !h.ziel && !(s.haltSt === h.at && s.haltN >= h.min && (h.ab == null || g.round >= h.ab))) return 0;
  if (N.cells[s.c].station === h.at && h.ziel) return 0;
  let best = 0;
  for (let d = 1; d <= al[al.length - 1]; d++) {
    const x = s.k + d;
    if (x >= r.length) break;
    const a = r[x - 1],
      b = r[x];
    const tor = torZwischen(N, g, a, b);
    if (tor && !tor.offen) break;
    const kb = N.cells[b].kammer;
    if (kb && N.cells[a].kammer !== kb && (g.SS[kb].fuell > 0 || !kammerPlatz(N, g, i, x))) break;
    if (belegt(N, g, b, i) + t.b > N.cells[b].b) break;
    if (engeStrecke(N, g, i, d) != null) break;
    if (limitIn(N, a, b, g) < d) break;
    if (sperrGrund(N, g, i, b)) break;
    best = d;
    if (N.cells[b].station === h.at) break;
  }
  return best;
}

/* ---------- Schleuse bedienen ---------- */
export function anSchleuse(N, g, ks, id) {
  const s = N.SL[id],
    c = g.S[ks].c;
  return c === s.u || c === s.o;
}
export function welcheSchleuse(N, g, ks) {
  return Object.keys(N.SL).find(id => anSchleuse(N, g, ks, id)) || null;
}
export function schleusenHier(N, g, ks) {
  return Object.keys(N.SL).filter(id => anSchleuse(N, g, ks, id));
}
/* steht ein Schiff im Tor (halb drin, halb draussen)? */
function imTor(N, g, id, side) {
  const S = N.SL[id],
    aussen = side === "u" ? S.u : S.o;
  return g.S.some(s => !s.done && s.cells.includes(aussen) && s.cells.some(c => N.cells[c].kammer === id));
}
/* act: "u"/"o" Tor umschalten, "u+"/"u-"/"o+"/"o-", "w" Wasser wechseln (gleiche Runde nochmals: abwählen) */
export function bediene(N, g, ks, id, act) {
  const S = N.SL[id],
    st = g.SS[id];
  if (!S) return { err: "Diese Schleuse gibt es nicht." };
  const titel = /^Schleuse/.test(S.name) ? S.name : "Schleuse " + S.name;
  if (ks == null || !isKS(N, ks) || !anSchleuse(N, g, ks, id)) return { err: `Zuerst muss ein Kontrollschiff zur ${titel} fahren.` };
  const def = schleuseDefekt(N, g.round, id);
  if (def) return { err: `Die ${titel} ist gerade defekt${def.grund ? " (" + def.grund + ")" : ""}.` };
  if (act === "w") {
    if (st.fuell > 0 && st.seit === g.round) {
      st.fuell = 0;
      st.seit = -1;
      return { ok: true, ev: "wasser-ab" };
    }
    if (st.fuell > 0) return { err: `In der ${titel} läuft das Wasser noch ${st.fuell} Minute${st.fuell > 1 ? "n" : ""}.` };
    if (st.tor.u || st.tor.o) return { err: "Zuerst beide Tore schliessen, dann Wasser wechseln." };
    st.fuell = FUELL;
    st.seit = g.round;
    return { ok: true, ev: "wasser" };
  }
  if (st.fuell > 0) return { err: `In der ${titel} läuft das Wasser noch ${st.fuell} Minute${st.fuell > 1 ? "n" : ""}.` };
  const side = act[0],
    want = act.length > 1 ? act[1] === "+" : !st.tor[side];
  if (side !== "u" && side !== "o") return { err: "?" };
  if (want && st.stand !== side) return { err: `Das ${side === "u" ? "untere" : "obere"} Tor geht nicht auf: Das Wasser steht ${st.stand === "u" ? "unten" : "oben"}.` };
  if (!want && st.tor[side] && imTor(N, g, id, side)) return { err: `Das Tor geht nicht zu: Ein Schiff steht im Tor.` };
  st.tor[side] = want;
  return { ok: true, ev: want ? "auf" : "zu" };
}
export function setZiel(N, g, ks, cell) {
  if (!isKS(N, ks)) return false;
  g.S[ks].ziel = cell;
  return true;
}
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
   plan[i] = Tempo (selbst gesteuert) oder null (fährt selbst). Kontrollschiffe fahren zu ihrem Ziel. */
export function step(N, g0, plan) {
  const g = clone(g0),
    L = N.level,
    n = g.S.length,
    ev = [],
    moves = g.S.map(() => []);
  const self = [],
    v = [];
  for (let i = 0; i < n; i++) if (!isKS(N, i) && !g.S[i].done) kammerWahl(N, g, i);
  for (let i = 0; i < n; i++) {
    const al = allowed(N, g, i),
      p = plan[i];
    self[i] = p != null && !isKS(N, i);
    if (isKS(N, i)) v[i] = Math.max(0, Math.min(p == null ? typOf(N, i).v : p, al[al.length - 1]));
    else if (p == null) v[i] = fahrer(N, g, i);
    else v[i] = Math.max(0, Math.min(p, al[al.length - 1]));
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
      const ks = isKS(N, i),
        t = typOf(N, i);
      if (ks && isRampe(N, s.c, nx)) {
        if (tick > 1 || !hatPlatz(N, g, i, nx)) {
          stop[i] = true;
          continue;
        }
        s.c = nx;
        s.cells = [nx];
        moves[i].push(nx);
        moved[i]++;
        stop[i] = rampe[i] = true;
        continue;
      }
      const sp = sperrGrund(N, g, i, nx);
      if (sp) {
        stop[i] = true;
        if (self[i] && !ev.some(e => e.type === sp.grund && e.i === i)) ev.push({ type: sp.grund, i, br: sp.br, grund: sp.st && sp.st.grund });
        continue;
      }
      const tor = torZwischen(N, g, s.c, nx);
      const kb = N.cells[nx].kammer;
      if ((tor && !tor.offen) || (kb && g.SS[kb].fuell > 0 && N.cells[s.c].kammer !== kb)) {
        stop[i] = true;
        if (self[i] && !ev.some(e => e.type === "tor" && e.i === i)) ev.push({ type: "tor", i, id: tor ? tor.id : kb });
        continue;
      }
      if (tick > limitIn(N, s.c, nx, g)) {
        stop[i] = true;
        if (self[i]) ev.push({ type: "langsam", i, lim: limitIn(N, s.c, nx, g) });
        continue;
      }
      if (!hatPlatz(N, g, i, nx)) {
        if (self[i]) return { crash: { a: i, b: wer(N, g, nx, i), cell: nx, tick }, g: g0, ev, moves };
        stop[i] = true;
        continue;
      }
      if (!self[i] && !ks && kb && N.cells[s.c].kammer !== kb && !kammerPlatz(N, g, i, s.k + 1)) {
        stop[i] = true;
        continue;
      }
      if (!self[i] && !ks && engeStrecke(N, g, i, 1) != null) {
        stop[i] = true;
        continue;
      }
      s.c = nx;
      s.cells = [nx, ...s.cells.filter(c => c !== nx)].slice(0, t.l);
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
        st.seit = -1;
        ev.push({ type: "wasser", id, stand: st.stand });
      }
    }
  for (let i = 0; i < n; i++) {
    const s = g.S[i],
      sh = L.schiffe[i];
    s.v = rampe[i] ? 0 : moved[i];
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
      if (!s.halts[k] && st === at_ && s.haltN >= need && (k === 0 || s.halts[k - 1]) && (typeof h === "string" || h.ab == null || g.round >= h.ab)) {
        s.halts[k] = true;
        ev.push({ type: "halt", i, at: at_ });
        if (typeof h === "object" && h.laden && !s.beladen) ((s.beladen = true), ev.push({ type: "laden", i, at: at_ }));
        if (typeof h === "object" && h.loeschen && s.beladen) ((s.beladen = false), ev.push({ type: "loeschen", i, at: at_ }));
      }
    });
    if (st && st === sh.ziel && s.halts.every(Boolean) && s.k === s.r.length - 1) {
      s.done = true;
      s.arr = g.round;
      ev.push({ type: "ziel", i, round: g.round });
    }
  }
  if (g.P) reisendeRunde(N, g, ev);
  /* Autos vor offenen Klappbrücken */
  for (const b of Object.values(g.BR || {})) if (b.offen) b.autos++;
  /* neue Ansagen */
  for (const st of N.stoer || []) if (st.art !== "verspaetung" && st.von - ANGEKUENDIGT === g.round) ev.push({ type: "ansage", st });
  return { g, ev, moves };
}
export function fertig(N, g) {
  return g.S.every((s, i) => s.done || isKS(N, i));
}

/* Vorschau für Karte und Schiffskarte: die Felder, die das Schiff in dieser Runde fährt (Spur) */
export function spur(N, g, i, v) {
  const s = g.S[i],
    out = [];
  if (s.done) return out;
  if (isKS(N, i)) {
    let c = s.c;
    for (let d = 1; d <= v; d++) {
      const nx = ksNext(N, c, s.ziel);
      if (nx == null) break;
      if (isRampe(N, c, nx)) {
        if (d === 1) out.push(nx);
        break;
      }
      if (limitIn(N, c, nx, g) < d) break;
      out.push(nx);
      c = nx;
    }
    return out;
  }
  for (let d = 1; d <= v && s.k + d < s.r.length; d++) {
    const a = s.r[s.k + d - 1],
      b = s.r[s.k + d],
      t = torZwischen(N, g, a, b);
    if (t && !t.offen) break;
    if (limitIn(N, a, b, g) < d) break;
    if (sperrGrund(N, g, i, b)) break;
    out.push(b);
  }
  return out;
}
export function vorschau(N, g, i, n = 12) {
  const s = g.S[i],
    out = { lim: [], tor: null, eng: null };
  if (isKS(N, i)) return out;
  for (let d = 1; d <= n && s.k + d < s.r.length; d++) {
    const a = s.r[s.k + d - 1],
      b = s.r[s.k + d];
    const t = torZwischen(N, g, a, b);
    if (t && !t.offen) {
      out.tor = { d, id: t.id };
      break;
    }
    const sp = sperrGrund(N, g, i, b);
    if (sp) {
      out.sperr = { d, ...sp };
      break;
    }
    out.lim.push(limitIn(N, a, b, g));
    if (out.eng == null && belegt(N, g, b, i) + typOf(N, i).b > N.cells[b].b) out.eng = d;
  }
  return out;
}

/* Sterne: je Schiff bis zur Wunschzeit */
export function stars(N, g) {
  let n = 0,
    max = 0;
  N.level.schiffe.forEach((sh, i) => {
    if (isKS(N, i)) return;
    max++;
    const s = g.S[i];
    if (s.done && s.arr <= sh.wunsch) n++;
  });
  if ((N.level.reisende || []).length) {
    max++;
    if (g.P && g.P.every(p => p.done)) n++;
  }
  return { n, max };
}

/* ---------- Schleusenmeister (für Musterlösung und Wunschzeiten) ---------- */
function wuensche(N, g, P) {
  const out = {};
  for (const [id, S] of Object.entries(N.SL)) {
    const st = g.SS[id],
      inside = [],
      appr = { u: [], o: [] };
    g.S.forEach((s, j) => {
      if (isKS(N, j) || s.done) return;
      const r = s.r,
        t = typOf(N, j);
      if (s.cells.some(c => N.cells[c].kammer === id)) {
        let y = s.k + 1;
        while (y < r.length && N.cells[r[y]].kammer === id) y++;
        const nx = r[y];
        const ganz = s.cells.every(c => N.cells[c].kammer === id);
        inside.push({ j, exit: nx === S.u ? "u" : "o", b: t.b, ganz });
        return;
      }
      let idx = -1;
      for (let x = s.k + 1; x < r.length; x++) {
        if (N.cells[r[x]].kammer === id) {
          idx = x;
          break;
        }
        if (N.cells[r[x]].kammer) break; /* zuerst eine andere Schleuse */
      }
      if (idx < 0) return;
      const side = r[idx - 1] === S.u ? "u" : r[idx - 1] === S.o ? "o" : null;
      if (!side) return;
      const d = idx - s.k,
        eta = Math.ceil(d / t.v) + (s.halts.some(x => !x) ? 1 : 0);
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
        const more = appr[st.stand].filter(x => x.eta <= P.warte);
        const alleDrin = inside.every(x => x.ganz);
        if (!alleDrin || (more.length && (st.hold || 0) < P.warte)) want = { [st.stand]: true, hold: alleDrin };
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
  for (const side of ["u", "o"]) if (want[side] === false && st.tor[side] && !imTor(N, g, id, side)) acts.push(side + "-");
  for (const side of ["u", "o"]) if (want[side] === true && !st.tor[side] && st.stand === side) acts.push(side + "+");
  if (want.w && !(st.tor.u && !acts.includes("u-")) && !(st.tor.o && !acts.includes("o-"))) acts.push("w");
  return acts;
}
export function meister(N, g, P = {}) {
  P = { warte: 1, vor: 2, prio: "frueh", ...P };
  /* Doppelschleusen: Wahl der Kammer wie beim Fahren, damit der Meister die richtige Kammer vorbereitet */
  g = clone(g);
  g.S.forEach((s, i) => !isKS(N, i) && !s.done && kammerWahl(N, g, i));
  const W = wuensche(N, g, P),
    acts = [],
    ks = {};
  const kss = g.S.map((_, i) => i).filter(i => isKS(N, i));
  const frei = new Set(Object.keys(N.SL));
  for (const i of kss) {
    const mine = (N.level.schiffe[i].schleusen || Object.keys(N.SL)).filter(id => frei.has(id));
    const hier = schleusenHier(N, g, i).filter(id => mine.includes(id));
    for (const h of hier) {
      const a = aktionen(N, g, h, W[h].want);
      for (const act of a) acts.push([i, h, act]);
    }
    let best = null,
      bs = Infinity;
    for (const id of mine) {
      const w = W[id];
      if (w.need === Infinity) continue;
      const plc = schleusenPlatz(N, g, i, id),
        dd = ksDist(N, plc).get(g.S[i].c);
      if (dd == null) continue;
      const travel = Math.ceil(dd / 8) + (dd > 0 ? 1 : 0);
      const pending = w.want && !w.want.later && aktionen(N, g, id, w.want).length > 0;
      const score = Math.max(w.need, travel) + (pending ? 0 : 0.5) + dd * 0.01 + (hier.includes(id) ? -0.3 : 0) - (P.gew || 0) * w.wartend - (P.fern || 0) * travel;
      if (score < bs) {
        bs = score;
        best = id;
      }
    }
    if (best) {
      ks[i] = { ziel: schleusenPlatz(N, g, i, best), v: typOf(N, i).v };
      for (const z of N.SL[best].zwilling) frei.delete(z);
    } else {
      /* nichts zu tun: zur nächsten eigenen Schleuse fahren und dort warten (nicht im engen Kanal stehen bleiben) */
      const own = N.level.schiffe[i].schleusen || Object.keys(N.SL);
      let z = g.S[i].c,
        dz = Infinity;
      if (!N.cells[z].an)
        for (const id of own) {
          const plc = schleusenPlatz(N, g, i, id),
            dd = ksDist(N, plc).get(g.S[i].c);
          if (dd != null && dd < dz) {
            dz = dd;
            z = plc;
          }
        }
      ks[i] = { ziel: z, v: z === g.S[i].c ? 0 : typOf(N, i).v };
    }
  }
  return { acts, ks, W };
}
/* Brückenwärter für die Musterlösung: auf, wenn ein hohes Schiff bald kommt; zu, sobald keines mehr da ist */
function brueckenWuensche(N, g) {
  const out = [];
  for (const [name, B] of Object.entries(N.BR || {})) {
    const need = g.S.some((s, i) => {
      if (s.done || isKS(N, i) || !typOf(N, i).hoch) return false;
      if (s.cells.some(c => B.cells.includes(c))) return true;
      return s.r.slice(s.k + 1, s.k + 1 + typOf(N, i).v + 2).some(c => B.cells.includes(c));
    });
    if (need !== g.BR[name].offen) out.push(["BR:" + name, need ? "auf" : "zu"]);
  }
  return out;
}
/* Eine Aktion aus der Musterlösung: Schleuse (Kontrollschiff i) oder Brücke («BR:Name») */
export function tueAktion(N, g, i, id, act) {
  return String(id).startsWith("BR:") ? klappe(N, g, id.slice(3), act) : bediene(N, g, i, id, act);
}
export function meisterRunde(N, g, P) {
  const m = meister(N, g, P);
  const y = clone(g);
  const ok = [];
  for (const [id, act] of brueckenWuensche(N, y)) if (klappe(N, y, id.slice(3), act).ok) ok.push([-1, id, act]);
  for (const [i, id, act] of m.acts) {
    const x = bediene(N, y, i, id, act);
    if (x.ok) ok.push([i, id, act]);
  }
  /* «hold»: wie lange schon auf weitere Schiffe gewartet */
  for (const [id, w] of Object.entries(m.W)) y.SS[id].hold = w.want && w.want.hold ? (y.SS[id].hold || 0) + 1 : 0;
  for (const [i, k] of Object.entries(m.ks)) y.S[i].ziel = k.ziel;
  const plan = y.S.map((_, i) => (isKS(N, i) ? (m.ks[i] ? m.ks[i].v : 0) : null));
  const res = step(N, y, plan);
  return { res, rec: { acts: ok, ks: Object.fromEntries(Object.entries(m.ks).map(([i, k]) => [i, [k.ziel, k.v]])) } };
}
export function loese(N, opts = {}) {
  const maxR = opts.maxR || 150;
  let best = null;
  const params = [];
  for (const warte of [0, 1, 2])
    for (const vor of [1, 2, 4]) for (const prio of ["frueh", "stand"]) for (const gew of [0, 3]) for (const fern of [0, 0.5]) params.push({ warte, vor, prio, gew, fern });
  for (const P of params) {
    let g = newGame(N);
    const replay = [];
    let bad = false,
      still = 0;
    for (let r = 0; r < maxR && !fertig(N, g); r++) {
      const { res, rec } = meisterRunde(N, g, P);
      if (res.crash) {
        bad = true;
        break;
      }
      replay.push(rec);
      const same = JSON.stringify(res.g.S.map(s => s.cells)) === JSON.stringify(g.S.map(s => s.cells));
      still = same ? still + 1 : 0;
      g = res.g;
      if (still > 25) {
        bad = true;
        break;
      }
    }
    if (bad || !fertig(N, g)) continue;
    const arr = g.S.map(s => s.arr);
    const score = arr.reduce((a, x) => a + (x || 0), 0) + Math.max(...arr.map(x => x || 0)) * 2;
    if (!best || score < best.score) best = { score, arr, replay, P };
  }
  return best;
}
export function nachspielen(N, replay) {
  let g = newGame(N);
  for (const [r, st] of replay.entries()) {
    for (const [i, id, act] of st.acts) {
      const x = tueAktion(N, g, +i, id, act);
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
