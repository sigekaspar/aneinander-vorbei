/* Bahnwelt · Engine (ohne Bildschirm, läuft auch in Node).
   Ein Netz aus Feldern und Knoten. Züge fahren Feld für Feld, Weichen und Signale stellt das Stellwerk.
   Regeln wie in den Druckvorlagen «Bahnwelt» (Version 2):
   - 1 Runde = 1 Minute. Tempo = Felder pro Runde in halben Schritten (25 km/h), pro Runde nur ±1 Feld (Bremsweg).
   - Halbe Felder: Ein Zug kann zwischen zwei Feldern stehen (h = 1). Dann reicht er vorne halb ins neue Feld
     und hinten halb ins alte – er belegt also zwei Abschnitte gleichzeitig (auch über ein Signal oder eine Weiche).
   - Höchsttempo Zug: IC 4 (200 km/h), Regio 3, Güterzug 2.
   - Strecke 3, Kurve 2, Tunnel 4; Bahnhofsgleis, Knoten und Feld direkt daneben 2; Knoten abzweigend 1.
   - Rotes Signal, zu schnell, Weiche falsch oder Prellbock: Zwangsbremsung (steht 2 Runden).
   - Zwei Züge im gleichen Feld: Zusammenstoss, die Runde gilt nicht.
   - Halt am Bahnsteig 2 Runden (2 Minuten), laden je nach Halt (Kieswerk 3). Umkehren: 1 Runde stehen. */

export const KMH = 50;
export const TYP = {
  IC: { name: "Intercity", vmax: 4 },
  Regio: { name: "Regio", vmax: 3 },
  Güterzug: { name: "Güterzug", vmax: 2 }
};
export const HALT = 2;
/* Massstab: «klassisch» (1 Feld = 1 Kachel, 50 km/h) oder «fein» (1 Feld = 3 cm, 5 Felder pro Kachel/Wabe, 20 km/h pro Feld,
   wie Strasse, Kachel- und Wabenwelt). Grenzen: Tempo in Feldern pro Runde. */
export const REGELN = {
  klassisch: {
    kmh: 50,
    vmax: { IC: 4, Regio: 3, Güterzug: 2 },
    schritt: 1,
    halbe: true,
    takte: 8,
    lim: { strecke: 3, bahnhof: 2, tunnel: 4, kurve: 2, stadt: 1, neben: 2, knoten: 2, ab: 1 },
    len: { IC: 2, Regio: 1, Güterzug: 3 }
  },
  fein: {
    kmh: 20,
    vmax: { IC: 10, Regio: 7, Güterzug: 5 },
    schritt: 2,
    /* Rückmeldung 10.12.2026: Züge beschleunigen verschieden (IC +3 Felder = +60 km/h pro Runde), bremsen weiterhin 2 */
    auf: { IC: 3, Regio: 2, Güterzug: 2 },
    halbe: false,
    takte: 20,
    /* Rückmeldung 10.12.2026: Weiche gerade 140 km/h (7 Felder), abbiegen 80 km/h (4 Felder) */
    lim: { strecke: 7, bahnhof: 4, tunnel: 10, kurve: 5, stadt: 2, neben: 7, knoten: 7, ab: 4 },
    len: { IC: 10, Regio: 5, Güterzug: 15 }
  }
};
export const regeln = level => REGELN[(level && level.massstab) || "klassisch"];
export const vmaxOf = (N, typ) => (N ? N.R : REGELN.klassisch).vmax[typ];
/* Beschleunigen pro Runde (Felder); bremsen geht immer um «schritt» */
export const aufOf = (N, typ) => {
  const R = N ? N.R : REGELN.klassisch;
  return (R.auf && R.auf[typ]) || R.schritt;
};
export const TAKTE = 8; /* halbe Felder pro Runde bei Tempo 4 */
/* Felder, die ein Zug bei Tempo v neu befährt (h: steht er schon halb im nächsten Feld?) */
export const eintritte = (v, h) => (h ? Math.floor(v) : Math.ceil(v));
export const kmh = (v, N) => Math.round(v * (N && N.R ? N.R.kmh : KMH));
export const feldText = v => (v % 1 ? (Math.floor(v) || "") + "½" : String(v));
export const ZWANG = 2;

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export function plen(pts) {
  let s = 0;
  for (let i = 0; i < pts.length - 1; i++) s += dist(pts[i], pts[i + 1]);
  return s;
}
/* Punkt und Richtung bei Bogenlänge s */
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
   level.tracks: { id: { pts, n, a, b, bahnhof, station, gleis, perron: [k…] | true, zones: [[i0,i1,"tunnel"|"kurve"|"stadt"]] } – «stadt»: durch die Stadt (Gesamtmodus), höchstens 1 = 50 km/h }
     a / b: Nachbar am Anfang / Ende: Knoten-Id, "Gleis.a" / "Gleis.b" oder null (Prellbock)
   level.knoten: { id: { pos, stem, branches } } oder { pos, pairs: [[x,y],[u,v]] } (Kreuzung ohne Weiche)
   level.signals: [[gleis, "a"|"b", seite]] – Signal am Gleisende, gilt für die Fahrt über dieses Ende hinaus */
export function build(level) {
  const errors = [],
    R = regeln(level),
    LIM = R.lim;
  const cells = [],
    T = {},
    K = {};
  for (const [id, t] of Object.entries(level.tracks)) {
    const L = plen(t.pts);
    T[id] = [];
    for (let k = 0; k < t.n; k++) {
      const s0 = (L * k) / t.n,
        s1 = (L * (k + 1)) / t.n,
        mid = at(t.pts, (s0 + s1) / 2);
      let base = t.bahnhof ? LIM.bahnhof : LIM.strecke;
      for (const [i0, i1, z] of t.zones || [])
        if (k >= i0 && k <= i1)
          base =
            z === "tunnel" ? (t.bahnhof ? LIM.bahnhof : LIM.tunnel) : z === "stadt" ? Math.min(base, LIM.stadt) : Math.min(base, LIM.kurve);
      const perron = t.perron === true || (Array.isArray(t.perron) && t.perron.includes(k));
      cells.push({
        id: cells.length,
        track: id,
        k,
        x: mid.p[0],
        y: mid.p[1],
        s0,
        s1,
        base,
        perron,
        station: perron ? t.station || null : null,
        nb: []
      });
      T[id].push(cells.length - 1);
    }
  }
  for (const [id, k] of Object.entries(level.knoten)) {
    cells.push({ id: cells.length, knoten: id, x: k.pos[0], y: k.pos[1], base: LIM.knoten, nb: [] });
    K[id] = cells.length - 1;
  }
  const link = (a, b) => {
    if (a == null || b == null) return;
    if (!cells[a].nb.includes(b)) cells[a].nb.push(b);
    if (!cells[b].nb.includes(a)) cells[b].nb.push(a);
  };
  /* Zelle am Ende e eines Gleises */
  const endCell = (id, e) => (e === "a" ? T[id][0] : T[id][T[id].length - 1]);
  const resolve = spec => {
    if (spec == null) return null;
    const m = /^(.+)\.(a|b)$/.exec(spec);
    if (m) {
      if (!T[m[1]]) errors.push("Gleis fehlt: " + m[1]);
      return T[m[1]] ? endCell(m[1], m[2]) : null;
    }
    if (K[spec] == null) {
      errors.push("Knoten fehlt: " + spec);
      return null;
    }
    return K[spec];
  };
  for (const cs of Object.values(T)) for (let k = 1; k < cs.length; k++) link(cs[k - 1], cs[k]);
  for (const [id, t] of Object.entries(level.tracks)) {
    const ra = resolve(t.a),
      rb = resolve(t.b);
    link(endCell(id, "a"), ra);
    link(endCell(id, "b"), rb);
    /* Seiten jedes Felds (für halbe Felder): A zum Gleisanfang, B zum Gleisende */
    T[id].forEach((c, k) => {
      cells[c].A = k > 0 ? T[id][k - 1] : ra;
      cells[c].B = k < T[id].length - 1 ? T[id][k + 1] : rb;
    });
  }
  /* Knoten: Stamm und Äste als Zellen (Gleisende zum Knoten hin oder anderer Knoten) */
  const toward = (kid, ref) => {
    if (K[ref] != null) return K[ref];
    const t = level.tracks[ref];
    if (!t) {
      errors.push(`Knoten ${kid}: unbekannt ${ref}`);
      return null;
    }
    if (t.a === kid) return endCell(ref, "a");
    if (t.b === kid) return endCell(ref, "b");
    errors.push(`Knoten ${kid}: Gleis ${ref} hängt nicht daran`);
    return null;
  };
  const KD = {};
  for (const [id, k] of Object.entries(level.knoten)) {
    const d = { id, cell: K[id], pos: k.pos };
    if (k.pairs) d.pairs = k.pairs.map(p => p.map(r => toward(id, r)));
    else {
      d.stem = toward(id, k.stem);
      d.branches = k.branches.map(r => toward(id, r));
      d.names = k.labels || k.branches.map((r, i) => String(i + 1));
    }
    for (const c of d.pairs ? d.pairs.flat() : [d.stem, ...d.branches]) link(K[id], c);
    KD[id] = d;
  }
  /* Feld direkt neben einem Knoten: höchstens 2 */
  for (const c of cells) if (!c.knoten && c.nb.some(n => cells[n].knoten)) c.base = Math.min(c.base, LIM.neben);
  /* Signale */
  const SG = [];
  /* ohne Liste: an jedem Gleisende, das nicht am Prellbock endet, ein Signal */
  const sigList =
    level.signals ||
    Object.entries(level.tracks).flatMap(([id, t]) => [t.a != null ? [id, "a"] : null, t.b != null ? [id, "b"] : null].filter(Boolean));
  for (const [tid, e, side] of sigList) {
    if (!T[tid]) {
      errors.push("Signal an unbekanntem Gleis " + tid);
      continue;
    }
    const from = endCell(tid, e),
      to = cells[from].nb.find(n => !(cells[n].track === tid && Math.abs(cells[n].k - cells[from].k) === 1));
    if (to == null) {
      errors.push(`Signal ${tid}.${e}: dahinter ist nichts`);
      continue;
    }
    const t = level.tracks[tid],
      L = plen(t.pts),
      s = e === "a" ? 6 : L - 6,
      q = at(t.pts, s),
      dir = e === "a" ? [-q.d[0], -q.d[1]] : q.d,
      sd = side == null ? level.signalSide || 1 : side;
    SG.push({ key: from + ">" + to, from, to, track: tid, end: e, p: q.p, dir, side: sd });
  }
  const stations = [...new Set(cells.filter(c => c.station).map(c => c.station))];
  const N = { level, R, cells, T, K, KD, SG, errors, stations };
  stoerungenBauen(N);
  return N;
}

/* ---------- Störungen, Fahrplan und Reisende (Dez. 2026: Detailstufe wie die Strasse) ----------
   level.stoerungen: [{ art, von, bis, grund, ... }] – von/bis in Runden ab Spielbeginn, gilt für Runden von ≤ r < bis.
     «sperrung»: Gleis gesperrt (Baustelle, Steinschlag, Baum, Kuh, Traktor am Bahnübergang). mitte: [x, y] der Kachel,
                 mitten: alle Kachelmitten (jedes Feld gehört zur nächsten Kachel). Hineinfahren = Zwangsbremsung.
     «weiche»: Weiche klemmt (eingefroren, Störung): knoten, stellung (0 = gerade, 1 = abzweigend). Umstellen geht nicht.
     Angekündigt wird jede Störung ANGEKUENDIGT Runden vorher (auf der Karte gestrichelt).
   level.reisende: [{ name, von, nach }] – steigen in einen Zug, der in «von» hält und noch nach «nach» fährt. */
export const ANGEKUENDIGT = 3;
function stoerungenBauen(N) {
  const L = N.level;
  N.sperr = [];
  N.klemm = {};
  N.zeitEnde = 0;
  for (const st of L.stoerungen || []) {
    const von = st.von || 0,
      bis = st.bis == null ? 9999 : st.bis;
    if (st.art === "sperrung") {
      const mitten = st.mitten || [st.mitte],
        nah = (x, y) => {
          let best = null,
            bd = 1e9;
          mitten.forEach((m, k) => {
            const d = Math.hypot(m[0] - x, m[1] - y);
            if (d < bd) ((bd = d), (best = k));
          });
          return mitten[best];
        };
      const zellen = st.mitte ? N.cells.filter(c => nah(c.x, c.y) === nah(st.mitte[0], st.mitte[1])).map(c => c.id) : [];
      if (!zellen.length) N.errors.push(`Sperrung ${st.grund || ""}: kein Gleis auf dieser Kachel.`);
      N.sperr.push({ ...st, von, bis, zellen });
    } else if (st.art === "weiche") {
      if (!N.KD[st.knoten] || N.KD[st.knoten].pairs) N.errors.push(`Störung: keine Weiche ${st.knoten}.`);
      else N.klemm[st.knoten] = { ...st, von, bis, stellung: st.stellung || 0 };
    }
    if (bis < 9999) N.zeitEnde = Math.max(N.zeitEnde, bis);
    else N.zeitEnde = Math.max(N.zeitEnde, von);
  }
  for (const tr of L.trains || []) for (const h of tr.halte || []) if (h && h.ab != null) N.zeitEnde = Math.max(N.zeitEnde, h.ab);
}
/* Sperrung, die in Runde r das Feld c sperrt (oder null) */
export function gesperrt(N, r, c) {
  return (N.sperr || []).find(s => r >= s.von && r < s.bis && s.zellen.includes(c)) || null;
}
/* Klemmt die Weiche kid in Runde r? Gibt die Störung zurück (mit stellung) */
export function klemmt(N, r, kid) {
  const k = N.klemm && N.klemm[kid];
  return k && r >= k.von && r < k.bis ? k : null;
}
/* Störungen, die in Runde r angekündigt (noch nicht aktiv) oder aktiv sind */
export function stoerungenBei(N, r) {
  const alle = [...(N.sperr || []), ...Object.entries(N.klemm || {}).map(([kid, k]) => ({ ...k, knoten: kid }))];
  return alle
    .filter(s => r >= s.von - ANGEKUENDIGT && r < s.bis)
    .map(s => ({ ...s, aktiv: r >= s.von }));
}
/* Halt erledigt? Bahnhof, Mindestzeit und Abfahrt nach Fahrplan (h.ab, Runde ab Start) */
const haltAt = h => (typeof h === "string" ? h : h.gleis ? "gleis:" + h.gleis : h.at);
const haltMin = h => (typeof h === "string" ? HALT : h.min == null ? HALT : h.min);
/* Fährt Zug i (Zustand s) noch nach «ort»? (noch nicht erledigter Halt oder Ziel) */
export function faehrtNach(tr, s, ort) {
  if (s.done) return false;
  if (tr.ziel === ort) return true;
  return (tr.halte || []).some((h, k) => !s.halts[k] && haltAt(h) === ort);
}
/* Reisende ein- und aussteigen lassen (nach jeder Runde und am Anfang) */
export function reisendeRunde(N, g, ev) {
  const L = N.level;
  if (!L.reisende || !g.P) return;
  L.reisende.forEach((p, k) => {
    const q = g.P[k];
    if (q.an != null) return;
    if (q.zug == null) {
      const i = g.S.findIndex((s, j) => s.v === 0 && stationOf(N, s) === p.von && faehrtNach(L.trains[j], s, p.nach));
      if (i >= 0) {
        q.zug = i;
        ev && ev.push({ type: "ein", p: k, i });
      }
      return;
    }
    const s = g.S[q.zug];
    if (s.v === 0 && stationOf(N, s) === p.nach) {
      q.an = g.round;
      ev && ev.push({ type: "aus", p: k, i: q.zug });
    }
  });
}

/* ---------- Spielstand ---------- */
export function newGame(N) {
  const L = N.level,
    W = {},
    G = {};
  for (const [id, d] of Object.entries(N.KD)) if (!d.pairs) W[id] = (L.weichen && L.weichen[id]) || 0;
  for (const s of N.SG) G[s.key] = false;
  const S = L.trains.map(tr => {
    const cs = N.T[tr.at],
      len = tr.len || 1,
      fromA = (tr.front || "a") === "a",
      k = Math.max(0, Math.min(tr.k || 0, cs.length - len)) /* Felder zwischen Gleisende und Zugspitze */,
      seq = fromA ? cs.slice(k, k + len) : cs.slice(cs.length - k - len, cs.length - k).reverse();
    const behind = fromA ? cs[k + len] : cs[cs.length - 1 - k - len];
    return {
      cells: seq,
      prev: len > 1 ? seq[1] : behind != null ? behind : seq[0],
      h: 0,
      v: 0,
      zw: 0,
      halts: (tr.halte || []).map(() => false),
      haltSt: null,
      haltN: 0,
      done: false,
      arr: null,
      turned: false
    };
  });
  const g = { W, G, S, round: 0, zwang: 0, log: [] };
  if (L.reisende) {
    g.P = L.reisende.map(() => ({ zug: null, an: null }));
    reisendeRunde(N, g, null);
  }
  for (const [kid, k] of Object.entries(N.klemm || {})) if (k.von <= 0) W[kid] = k.stellung;
  return g;
}
export const clone = g => JSON.parse(JSON.stringify(g));

/* nächste Zelle von c aus, wenn man von prev kommt */
export function next(N, W, c, prev) {
  const cell = N.cells[c];
  if (cell.knoten) {
    const d = N.KD[cell.knoten];
    if (d.pairs) {
      for (const [x, y] of d.pairs) {
        if (x === prev) return { c: y };
        if (y === prev) return { c: x };
      }
      return { weiche: true };
    }
    const br = d.branches[W[cell.knoten]];
    if (prev === d.stem) return { c: br, ab: W[cell.knoten] !== 0 };
    if (prev === br) return { c: d.stem, ab: W[cell.knoten] !== 0 };
    return { weiche: true };
  }
  const o = cell.nb.filter(n => n !== prev);
  return o.length ? { c: o[0] } : { prellbock: true };
}
/* Höchsttempo beim Hineinfahren in Zelle c (von prev aus) */
export function limitIn(N, W, c, prev) {
  const cell = N.cells[c];
  if (cell.knoten) {
    const d = N.KD[cell.knoten];
    if (d.pairs) return N.R.lim.knoten;
    const r = next(N, W, c, prev);
    return r.ab ? N.R.lim.ab : N.R.lim.knoten;
  }
  return cell.base;
}
export function haltDone(s) {
  return s.halts.every(Boolean);
}
export const startOf = (L, tr) => tr.ab || 0;

/* Mögliches Tempo für die nächste Runde */
export function allowed(N, g, i) {
  const s = g.S[i],
    tr = N.level.trains[i],
    vmax = N.R.vmax[tr.typ],
    sch = N.R.schritt,
    auf = aufOf(N, tr.typ);
  if (s.done || s.zw > 0 || g.round < startOf(N.level, tr)) return [0];
  const out = [];
  for (let v = Math.max(0, s.v - sch); v <= Math.min(vmax, s.v + auf) + 1e-9; v += N.R.halbe ? 0.5 : 1) out.push(v);
  return out;
}

/* Umkehren: nur im Stand. Der Zug steht diese Runde. */
export function canTurn(N, g, i) {
  const s = g.S[i];
  return !s.done && s.v === 0 && s.zw === 0;
}
export function turn(N, g, i) {
  const s = g.S[i];
  if (!canTurn(N, g, i)) return false;
  const front = s.cells[0],
    ahead = next(N, g.W, front, s.prev);
  if (s.cells.length > 1) {
    s.cells.reverse();
    s.prev = s.cells[1];
  } else {
    const nb = N.cells[front].nb.filter(n => n !== s.prev);
    s.prev = ahead.c != null ? ahead.c : nb.length ? nb[0] : s.prev;
  }
  s.turned = true;
  return true;
}

/* Vorschau für die Zugkarte: Tempo der nächsten Felder und Abstand zum nächsten roten Signal */
export function vorschau(N, g, i, n = 8) {
  const s = g.S[i];
  let c = s.cells[0],
    p = s.prev;
  const lim = [];
  let rot = null,
    ende = null,
    weiche = null,
    sperr = null;
  for (let k = 1; k <= n; k++) {
    const r = next(N, g.W, c, p);
    if (r.prellbock) {
      ende = k;
      break;
    }
    if (r.weiche) {
      weiche = k;
      break;
    }
    const key = c + ">" + r.c;
    if (gesperrt(N, g.round, r.c)) {
      sperr = k;
      break;
    }
    if (key in g.G && !g.G[key] && rot == null) rot = k;
    if (N.cells[r.c].knoten && next(N, g.W, r.c, c).weiche) {
      weiche = k;
      break;
    }
    lim.push(limitIn(N, g.W, r.c, c));
    p = c;
    c = r.c;
    if (rot != null) break;
  }
  return { lim, rot, ende, weiche, sperr };
}

/* Belegte Halbfelder eines Zugs: «c:a», «c:b» (Gleis) oder «c:k» (Knoten, immer ganz) */
function halbe(N, c, n) {
  const x = N.cells[c];
  if (x.knoten) return c + ":k";
  return c + (x.A === n && x.B !== n ? ":a" : x.B === n && x.A !== n ? ":b" : n === x.A ? ":a" : ":b");
}
export function slots(N, s) {
  const out = [],
    cs = s.cells;
  cs.forEach((c, k) => {
    const x = N.cells[c];
    const part = s.h && cs.length > 1 && (k === 0 || k === cs.length - 1);
    if (!part) {
      if (x.knoten) out.push(c + ":k");
      else out.push(c + ":a", c + ":b");
    } else out.push(halbe(N, c, k === 0 ? cs[1] : cs[k - 1]));
  });
  return out;
}
const snap = g => g.S.map(s => ({ cells: s.cells.slice(), h: s.h || 0 }));

/* ---------- Eine Runde fahren ----------
   plan[i] = Tempo (in halben Schritten). Gibt das Ergebnis zurück; g selbst bleibt unverändert.
   Gefahren wird in 8 Takten zu je einem halben Feld. snaps[t] = Lage aller Züge nach Takt t. */
export function step(N, g0, plan) {
  const g = clone(g0),
    L = N.level,
    ev = [],
    moves = g.S.map(() => []);
  /* klemmende Weichen bleiben in ihrer Stellung */
  for (const [kid, k] of Object.entries(N.klemm || {})) if (klemmt(N, g.round, kid)) g.W[kid] = k.stellung;
  const snaps = [snap(g)];
  const v = g.S.map((s, i) => {
    const a = allowed(N, g0, i);
    return a.some(x => Math.abs(x - plan[i]) < 1e-9) ? plan[i] : Math.max(0, Math.min(plan[i] || 0, ...a));
  });
  const stop = g.S.map(() => false);
  for (let tick = 1; tick <= N.R.takte; tick++) {
    const old = g.S.map(s => slots(N, s));
    let any = false;
    for (let i = 0; i < g.S.length; i++) {
      const s = g.S[i];
      if (stop[i] || 2 * v[i] < tick - 1e-9) continue;
      any = true;
      if (s.h) {
        /* hinten das alte Feld ganz verlassen */
        s.cells.pop();
        s.h = 0;
        continue;
      }
      const front = s.cells[0],
        r = next(N, g.W, front, s.prev);
      let why = null;
      if (r.prellbock) why = "prellbock";
      else if (r.weiche) why = "weiche";
      else {
        const key = front + ">" + r.c;
        if (gesperrt(N, g.round, r.c)) why = "sperrung";
        else if (key in g.G && !g.G[key]) why = "signal";
        else if (N.cells[r.c].knoten && next(N, g.W, r.c, front).weiche) why = "weiche";
        else if (v[i] > limitIn(N, g.W, r.c, front)) why = "tempo";
      }
      if (why) {
        stop[i] = true;
        v[i] = (tick - 1) / 2; /* tatsächlich gefahrene Felder */
        g.S[i].zw = ZWANG + 1; /* wird am Rundenende um 1 kleiner */
        g.zwang++;
        ev.push({
          type: "zwang",
          i,
          why,
          cell: front,
          lim: r.c != null ? limitIn(N, g.W, r.c, front) : null,
          ...(why === "sperrung" ? { grund: gesperrt(N, g.round, r.c).grund } : {})
        });
        continue;
      }
      const key = front + ">" + r.c;
      if (key in g.G && g.G[key]) {
        g.G[key] = false; /* Signal fällt hinter dem Zug auf Rot */
        ev.push({ type: "signal", i, key });
      }
      /* vorne halb ins nächste Feld */
      s.cells.unshift(r.c);
      s.prev = front;
      s.h = 1;
      moves[i].push(r.c);
    }
    if (!any) {
      snaps.push(snap(g));
      continue;
    }
    /* Zusammenstoss? Gleiches Halbfeld, oder zwei Züge, die im gleichen Takt aneinander vorbei durchfahren würden */
    const now_ = g.S.map(s => slots(N, s));
    for (let i = 0; i < g.S.length; i++)
      for (let j = i + 1; j < g.S.length; j++)
        if (
          now_[i].some(c => !old[i].includes(c)) &&
          now_[j].some(c => !old[j].includes(c)) &&
          now_[i].some(c => old[j].includes(c)) &&
          now_[j].some(c => old[i].includes(c))
        )
          return { crash: { a: i, b: j, cell: g.S[i].cells[0], tick }, g: g0, ev, moves, snaps };
    const occ = new Map();
    for (let i = 0; i < g.S.length; i++)
      for (const c of now_[i]) {
        if (occ.has(c) && occ.get(c) !== i)
          return { crash: { a: occ.get(c), b: i, cell: +c.split(":")[0], tick }, g: g0, ev, moves, snaps };
        occ.set(c, i);
      }
    snaps.push(snap(g));
  }
  /* Rundenende: Tempo, Halte, Ankunft */
  g.round++;
  for (let i = 0; i < g.S.length; i++) {
    const s = g.S[i],
      tr = L.trains[i];
    s.v = stop[i] ? 0 : v[i];
    if (s.zw > 0) s.zw--;
    s.turned = false;
    if (s.done) continue;
    const st = s.v === 0 ? placeOf(N, s) : null;
    if (st) {
      s.haltN = s.haltSt === st ? s.haltN + 1 : 1;
      s.haltSt = st;
    } else {
      s.haltN = 0;
      s.haltSt = null;
    }
    (tr.halte || []).forEach((h, k) => {
      const at = haltAt(h),
        need = haltMin(h),
        abOk = typeof h === "string" || h.ab == null || g.round >= h.ab;
      if (!s.halts[k] && st === at && s.haltN >= need && abOk && (k === 0 || s.halts[k - 1] || typeof h === "string" || h.any)) {
        s.halts[k] = true;
        ev.push({ type: "halt", i, at });
      }
    });
    if (st && st === tr.ziel && haltDone(s) && g.round > startOf(L, tr)) {
      s.done = true;
      s.arr = g.round;
      ev.push({ type: "ziel", i, round: g.round });
    }
  }
  reisendeRunde(N, g, ev);
  return { g, ev, moves, snaps };
}
/* Ort, an dem der Zug steht: Bahnhof, sonst ein ganzes Gleis («gleis:WA2») – für Wartehalte des Lösers */
export function placeOf(N, s) {
  const st = stationOf(N, s);
  if (st) return st;
  if (!s.cells.length) return null;
  const t = N.cells[s.cells[0]].track;
  return t && s.cells.every(c => N.cells[c].track === t) ? "gleis:" + t : null;
}
/* Bahnhof, an dem der Zug steht: der ganze Zug muss am Bahnsteig stehen (nicht auf der Weiche) */
export function stationOf(N, s) {
  if (!s.cells.length) return null;
  const st = N.cells[s.cells[0]].station;
  return st && s.cells.every(c => N.cells[c].station === st) ? st : null;
}

/* Weiche umstellen: nur wenn kein Zug auf dem Knoten steht */
export function occupied(g, c) {
  return g.S.some(s => s.cells.includes(c));
}
export function setWeiche(N, g, kid, idx) {
  const d = N.KD[kid];
  if (!d || d.pairs) return false;
  if (occupied(g, d.cell) || klemmt(N, g.round, kid)) return false;
  g.W[kid] = idx == null ? (g.W[kid] + 1) % d.branches.length : idx;
  return true;
}
export function setSignal(g, key, on) {
  if (!(key in g.G)) return false;
  g.G[key] = on == null ? !g.G[key] : !!on;
  return true;
}

/* Sterne: je Zug bis zur Wunschzeit (mit allen Halten), dazu einer fürs Stellwerk ohne Zwangsbremsung */
export function stars(N, g) {
  const L = N.level;
  let n = 0;
  L.trains.forEach((tr, i) => {
    const s = g.S[i];
    if (s.done && s.arr <= tr.wunsch) n++;
  });
  if (g.zwang === 0 && g.S.every(s => s.done)) n++;
  /* ein Stern, wenn alle Reisenden angekommen sind */
  const mitR = !!(L.reisende && L.reisende.length && g.P);
  if (mitR && g.P.every(p => p.an != null)) n++;
  return { n, max: L.trains.length + 1 + (mitR ? 1 : 0) };
}

/* Suche auf grossen Karten: pro Runde höchstens BEAM Zustände weiterverfolgen, die besten nach Abstand zum
   nächsten Halt bzw. Ziel (Felder im Netz, ohne Richtung) und Tempo (zuerst die Zahl der noch fehlenden Halte). Kleine Karten bleiben genau wie bisher. */
export const BEAM = 1500;
function abstandZu(N, ort) {
  N._ab = N._ab || {};
  if (N._ab[ort]) return N._ab[ort];
  const d = new Array(N.cells.length).fill(1e6),
    q = [];
  N.cells.forEach((c, k) => {
    if (c.station === ort) {
      d[k] = 0;
      q.push(k);
    }
  });
  for (let h = 0; h < q.length; h++) for (const n of N.cells[q[h]].nb) if (d[n] > d[q[h]] + 1) ((d[n] = d[q[h]] + 1), q.push(n));
  return (N._ab[ort] = d);
}
function wertung(N, x, i) {
  const tr = N.level.trains[i],
    s = x.S[i];
  const k = (tr.halte || []).findIndex((h, j) => !s.halts[j]);
  const ort = k >= 0 ? haltAt(tr.halte[k]) : tr.ziel;
  const offen = k >= 0 ? (tr.halte || []).length - k : 0;
  /* zuerst: wie viele Halte noch fehlen; dann der Weg bis zum nächsten; Tempo nur knapp (sonst verdrängen schnelle Vorbeifahrten das Halten) */
  return offen * 1e4 + abstandZu(N, ort)[s.cells[0]] - s.v * 0.1;
}
function beam(N, layer, i, g = n => n.g) {
  if (layer.length <= BEAM) return layer;
  return layer
    .map(n => [wertung(N, g(n), i), n])
    .sort((a, b) => a[0] - b[0])
    .slice(0, BEAM)
    .map(x => x[1]);
}
/* mögliche Stellungen einer Weiche in der Suche (klemmt sie, nur die eine) */
const stellungen = (N, x, k) => {
  const kl = klemmt(N, x.round, k);
  return kl ? [kl.stellung] : N.KD[k].branches.map((_, b) => b);
};
/* Knoten vor dem Zug (für die Suche) */
function knotenVorne(N, g, i, n = Math.max(5, Math.max(...Object.values(N.R.vmax)) + Math.max(N.R.schritt, ...Object.values(N.R.auf || {})))) {
  const s = g.S[i],
    out = [];
  let c = s.cells[0],
    p = s.prev;
  for (let k = 0; k < n; k++) {
    const r = next(N, g.W, c, p);
    if (r.c == null) {
      /* falsch gestellte Weiche: der nächste Knoten ist der Knoten selbst */
      if (r.weiche && N.cells[c].knoten && !out.includes(N.cells[c].knoten)) out.push(N.cells[c].knoten);
      break;
    }
    const kn = N.cells[r.c].knoten;
    if (kn && !N.KD[kn].pairs && !out.includes(kn)) out.push(kn);
    p = c;
    c = r.c;
  }
  return out.slice(0, 2);
}
/* Schnellste Fahrt eines Zugs allein: alle Signale grün, Weichen und Umkehren wählt die Suche – für Tests und Fristen */
/* Suche: halbe Tempi nur, wenn verlangt (sonst wird die Suche sehr gross). Ganze Tempi sind immer erlaubt. */
let halbeSuche = false;
const tempi = (N, x, i) => allowed(N, x, i).filter(v => halbeSuche || v % 1 === 0);
export function allein(N, i, maxR = 90, halbe = false) {
  const alt = halbeSuche;
  halbeSuche = halbe;
  try {
    return allein0(N, i, maxR);
  } finally {
    halbeSuche = alt;
  }
}
function allein0(N, i, maxR) {
  let g = newGame(N);
  for (const k in g.G) g.G[k] = true;
  g.S.forEach((s, k) => {
    if (k !== i) s.cells = [];
  });
  const key = x =>
    JSON.stringify([
      x.S[i].cells,
      x.S[i].prev,
      x.S[i].h,
      x.S[i].v,
      x.S[i].zw,
      x.S[i].halts,
      x.S[i].haltN,
      x.round >= startOf(N.level, N.level.trains[i]),
      Math.min(x.round, N.zeitEnde || 0),
      /* nur Weichen unter dem Zug gehören zum Zustand: alle anderen stellt die Suche vor dem Zug neu */
      x.S[i].cells.map(c => N.cells[c].knoten).filter(Boolean).map(k => x.W[k])
    ]);
  let front = [g];
  const seen = new Set([key(g)]);
  for (let r = 0; r < maxR; r++) {
    const nx = [];
    for (const x of front) {
      const ks = knotenVorne(N, x, i);
      let combos = [{}];
      for (const k of ks) combos = combos.flatMap(c => stellungen(N, x, k).map(b => ({ ...c, [k]: b })));
      const turns = canTurn(N, x, i) && stationOf(N, x.S[i]) ? [false, true] : [false];
      for (const tu of turns)
        for (const W of combos)
          for (const v of tu ? [0] : tempi(N, x, i)) {
            const y = clone(x);
            Object.assign(y.W, W);
            for (const k in y.G) y.G[k] = true;
            if (tu) turn(N, y, i);
            const plan = y.S.map(() => 0);
            plan[i] = v;
            const res = step(N, y, plan);
            if (res.crash || res.ev.some(e => e.type === "zwang")) continue;
            if (res.g.S[i].done) return res.g.round;
            const kk = key(res.g);
            if (seen.has(kk)) continue;
            seen.add(kk);
            nx.push(res.g);
          }
    }
    front = beam(N, nx, i, x => x);
    if (!front.length) return null;
  }
  return null;
}

/* ---------- Löser für mehrere Züge (Prioritätsplanung) ----------
   Die Züge werden nacheinander geplant. Schon geplante Züge sind Hindernisse (Feld für Feld, Takt für Takt),
   noch nicht geplante stehen an ihrem Start. Signale sind in der Lösung immer genau dann grün, wenn ein Zug
   durchfährt – das kann das Stellwerk so stellen. Ergebnis: Ankunftsrunden je Zug und der Fahrplan. */
const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
function perms(a) {
  if (a.length <= 1) return [a];
  const out = [];
  a.forEach((x, k) => perms(a.slice(0, k).concat(a.slice(k + 1))).forEach(p => out.push([x, ...p])));
  return out;
}
export function loese(N, opts = {}) {
  const alt = halbeSuche;
  halbeSuche = !!opts.halbe;
  try {
    return loese0(N, opts);
  } finally {
    halbeSuche = alt;
  }
}
function loese0(N, opts) {
  const L = N.level,
    n = L.trains.length,
    maxR = opts.maxR || 70,
    until = opts.until || now() + 20000;
  const idx = L.trains.map((_, i) => i);
  let orders;
  if (opts.orders) orders = opts.orders;
  else if (n <= 3) orders = perms(idx);
  else {
    const by = f => idx.slice().sort((a, b) => f(a) - f(b));
    const T = L.trains;
    orders = [
      by(i => T[i].ab || 0),
      by(i => -N.R.vmax[T[i].typ]),
      by(i => (T[i].ab || 0) * 10 - N.R.vmax[T[i].typ]),
      by(i => T[i].wunsch || 0),
      idx
    ];
  }
  const orig = L.trains.map(t => t.halte);
  /* Warteplätze: Bahnhöfe und Ausweichgleise */
  const plaetze = [
    ...N.stations.map(at => ({ at })),
    ...Object.entries(L.tracks)
      .filter(([, t]) => t.ausweiche)
      .map(([id]) => ({ gleis: id }))
  ];
  const evalX = (ord, extra) => {
    L.trains.forEach((t, i) => (t.halte = extra[i] ? [...(orig[i] || []), { ...extra[i], any: true }] : orig[i]));
    const r = planOrder(N, ord, maxR, until) || planOrder(N, ord, maxR, until, true);
    L.trains.forEach((t, i) => (t.halte = orig[i]));
    if (r) {
      r.extra = extra.slice();
      r.score =
        r.arr.reduce((a, b) => a + b, 0) + (opts.target ? r.arr.reduce((a, x, i) => a + 10 * Math.max(0, x - opts.target[i]), 0) : 0);
    }
    return r;
  };
  let best = null;
  const seen = new Set();
  /* untere Schranke: jeder Zug allein */
  const lb = opts.lb || idx.map(i => allein0(N, i, 90) || 0);
  const lbSum = lb.reduce((a, b) => a + b, 0);
  const done = () => best && best.score <= lbSum;
  for (const ord of orders) {
    if (now() > until || done()) break;
    const key = ord.join(",");
    if (seen.has(key)) continue;
    seen.add(key);
    let cur = evalX(ord, new Array(n).fill(null));
    if (cur && (!best || cur.score < best.score)) best = cur;
    /* geht diese Reihenfolge gar nicht, helfen auch Wartezeiten selten: zuerst die anderen Reihenfolgen probieren */
    if (opts.noWait || (!cur && orders.length > 1)) continue;
    /* Verbessern: einem Zug eine Wartezeit an einem Kreuzungsplatz geben */
    let base = cur ? cur.extra : new Array(n).fill(null),
      improved = true;
    while (improved && now() < until && !done()) {
      improved = false;
      for (const i of ord.slice(0, -1)) {
        for (const p of plaetze)
          for (const min of [1, 2, 3, 5, 8]) {
            if (now() > until) break;
            const ex = base.slice();
            ex[i] = { ...p, min };
            const r = evalX(ord, ex);
            if (r && (!cur || r.score < cur.score)) {
              cur = r;
              improved = true;
            }
          }
      }
      if (cur) base = cur.extra;
      if (cur && (!best || cur.score < best.score)) best = cur;
    }
  }
  if (best) {
    best.replay = replayOf(N, best);
    best.allein = lb;
  }
  return best;
}
/* Fahrplan Runde für Runde: Tempo, Umkehren und Weichen, die in dieser Runde befahren werden */
function replayOf(N, res) {
  const n = res.plans.length,
    R = Math.max(...res.plans.map(p => p.length)),
    out = [];
  for (let r = 0; r < R; r++) {
    const W = {},
      plan = [],
      turnP = [];
    for (let i = 0; i < n; i++) {
      const a = res.plans[i][r];
      plan.push(a ? a.v : 0);
      turnP.push(!!(a && a.turn));
    }
    for (const [rr, k, s] of res.knoten || []) if (rr === r) W[k] = s;
    out.push({ W, plan, turn: turnP });
  }
  return out;
}
/* Lösung nachspielen (alle Signale vor jeder Runde grün): gibt die Ankunftsrunden zurück oder einen Fehler */
export function nachspielen(N, replay) {
  let g = newGame(N);
  for (const step_ of replay) {
    Object.assign(g.W, step_.W);
    for (const k in g.G) g.G[k] = true;
    step_.turn.forEach((t, i) => t && turn(N, g, i));
    const res = step(N, g, step_.plan);
    if (res.crash) return { error: "Zusammenstoss in Runde " + (g.round + 1) };
    const z = res.ev.find(e => e.type === "zwang");
    if (z) return { error: `Zwangsbremsung ${N.level.trains[z.i].id} in Runde ${g.round + 1} (${z.why})` };
    g = res.g;
  }
  if (!g.S.every(s => s.done)) return { error: "nicht alle angekommen" };
  return { arr: g.S.map(s => s.arr) };
}
function planOrder(N, order, maxR, until, frei) {
  const n = N.level.trains.length,
    g0 = newGame(N),
    start = g0.S.map(s => slots(N, s)),
    traj = new Array(n).fill(null),
    wres = {},
    arr = new Array(n).fill(null),
    plans = new Array(n).fill(null);
  const occ = (j, r, t) => {
    const T = traj[j];
    /* frei: noch nicht geplante Züge stehen nicht im Weg – sie prüfen später selbst gegen die geplanten */
    if (!T) return frei ? [] : start[j];
    if (r < T.length) return T[r][t];
    return T[T.length - 1][N.R.takte];
  };
  for (const i of order) {
    const p = planTrain(N, i, n, occ, wres, maxR, until);
    if (!p) return null;
    traj[i] = p.ticks;
    arr[i] = p.arr;
    plans[i] = p.acts;
    p.knoten.forEach(([r, k, s]) => ((wres[r] = wres[r] || {}), (wres[r][k] = s)));
  }
  const knoten = [];
  for (const r in wres) for (const k in wres[r]) knoten.push([+r, k, wres[r][k]]);
  return { order, arr, plans, knoten, score: arr.reduce((a, b) => a + b, 0) };
}
function planTrain(N, i, n, occ, wres, maxR, until) {
  let g = newGame(N);
  for (const k in g.G) g.G[k] = true;
  g.S.forEach((s, k) => {
    if (k !== i) s.cells = [];
  });
  /* Weiche unter der Zugspitze gehört zum Zustand (unter einem Zug lässt sie sich nicht umstellen) */
  const key = x => {
    const s = x.S[i],
      kf = N.cells[s.cells[0]].knoten;
    return JSON.stringify([
      s.cells,
      s.prev,
      s.h,
      s.v,
      s.halts,
      s.haltN,
      x.round >= startOf(N.level, N.level.trains[i]),
      kf ? x.W[kf] : null
    ]);
  };
  let layer = [{ g, parent: null }];
  const others = [...Array(n).keys()].filter(j => j !== i);
  const clash = (r, mine) => {
    for (const j of others)
      for (let t = 0; t <= N.R.takte; t++) {
        const o = occ(j, r, t);
        if (!o.length) continue;
        if (mine[t].some(c => o.includes(c))) return true;
        if (t > 0) {
          const op = occ(j, r, t - 1);
          if (mine[t].some(c => op.includes(c)) && o.some(c => mine[t - 1].includes(c))) return true;
        }
      }
    return false;
  };
  for (let r = 0; r < maxR; r++) {
    if (now() > until) return null;
    const next_ = [],
      seen = new Set();
    for (const node of layer) {
      if (now() > until) return null;
      const x = node.g;
      const ks = knotenVorne(N, x, i);
      let combos = [{}];
      for (const k of ks) combos = combos.flatMap(c => stellungen(N, x, k).map(b => ({ ...c, [k]: b })));
      const turns = canTurn(N, x, i) && stationOf(N, x.S[i]) ? [false, true] : [false];
      for (const tu of turns)
        for (const W of combos)
          for (const v of tu ? [0] : tempi(N, x, i)) {
            const y = clone(x);
            Object.assign(y.W, W);
            for (const k in y.G) y.G[k] = true;
            if (tu) turn(N, y, i);
            const plan = y.S.map(() => 0);
            plan[i] = v;
            const res = step(N, y, plan);
            if (res.crash || res.ev.some(e => e.type === "zwang")) continue;
            /* Halbfelder Takt für Takt */
            const mine = res.snaps.map(sn => slots(N, sn[i])),
              kn = [];
            /* jede Weiche, auf der der Zug in dieser Runde steht oder fährt, muss so bleiben */
            for (const c of new Set(res.snaps.flatMap(sn => sn[i].cells))) {
              const kk = N.cells[c].knoten;
              if (kk && !N.KD[kk].pairs && !kn.some(q => q[1] === kk)) kn.push([r, kk, y.W[kk]]);
            }
            if (clash(r, mine)) continue;
            if (kn.some(([rr, k, s]) => wres[rr] && wres[rr][k] != null && wres[rr][k] !== s)) continue;
            const nd = { g: res.g, parent: node, act: { v, turn: tu, W }, mine, kn };
            if (res.g.S[i].done) {
              /* nach der Ankunft bleibt der Zug stehen: darf keinem geplanten Zug im Weg sein */
              const fin = mine[N.R.takte];
              let ok = true;
              for (let rr = r + 1; rr < maxR + 30 && ok; rr++)
                for (const j of others) for (let t = 0; t <= N.R.takte && ok; t++) if (occ(j, rr, t).some(c => fin.includes(c))) ok = false;
              if (!ok) continue;
              const ticks = [],
                acts = [],
                knoten = [];
              for (let q = nd; q.parent; q = q.parent) {
                ticks.unshift(q.mine);
                acts.unshift(q.act);
                knoten.push(...q.kn);
              }
              return { ticks, acts, knoten, arr: res.g.round };
            }
            const kk = key(res.g);
            if (seen.has(kk)) continue;
            seen.add(kk);
            next_.push(nd);
          }
    }
    layer = beam(N, next_, i);
    if (!layer.length) return null;
  }
  return null;
}
