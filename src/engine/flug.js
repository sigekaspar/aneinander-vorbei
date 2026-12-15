/* Flugwelt · Engine (ohne Bildschirm, läuft auch in Node). Version 1 (4.12.2026), nach dem Konzept
   docs/konzepte/flugwelt.md und dem analogen Test vom 4.12.2026.
   Regeln (gleich wie im Spielheft «Flugwelt»):
   - 1 Runde = 1 Minute. 1 Feld = 3 cm. In der Luft: 1 Feld pro Runde = 100 km/h.
     Auf dem Plan ist jedes Feld in 10 Striche geteilt (0,3 cm): 1 Strich pro Runde = 10 km/h. Am Boden zählt man Striche.
   - Schlepper (schraffiertes Vorfeld und Gates): zieht das Flugzeug mit 0 bis 50 km/h. Ein Schlepper zieht ein Flugzeug,
     Antonov und Beluga brauchen zwei. Jeder Flughafen hat nur so viele Schlepper, wie im Level stehen.
     Er hängt ab, sobald das Flugzeug am Rand des Vorfelds nach vorne zeigt. Nach der Landung holt er es am Rand wieder ab.
   - Rollen (Rollweg, ohne Schlepper): anfahren 0 – 20 – 40, höchstens 40 km/h. Bremsen geht am Boden immer bis 0.
   - Start auf der Piste: nur mit Startfreigabe vom Tower und nur, wenn niemand auf der Piste ist.
     Anfahren +20 pro Runde (0, 20, 40 … 140). Kleinflugzeuge heben bei 100 ab, grosse bei 140.
     Piste zu Ende, bevor man abhebt: zurück an den Anfang der Piste.
   - In der Luft: Tempo in 100er-Schritten, schneller oder langsamer je 100 pro Runde. Nur eine Flughöhe.
     Zwei Flugzeuge im gleichen Feld geht nicht: wer hineinfliegen will, muss in die Warteschlaufe (2 Minuten).
     Einspurige Strecke mit Gegenverkehr: ebenfalls Warteschlaufe. Zweispurige Strecken haben eine Spur pro Richtung.
   - Landen: nur mit Landefreigabe und freier Piste (sonst Warteschlaufe). Landen geht mit bis zu 1000 km/h,
     aber die Piste muss reichen: danach bremst das Flugzeug jede Runde um 100 bis 0 (zu schnell = durchstarten,
     Warteschlaufe). Dann rollt es zum Vorfeld, ein Schlepper zieht es zum Gate.
   - Helikopter und Zeppelin starten und landen auf ihrem eigenen Platz neben den Pisten (ohne Freigabe).
   - Fallschirmspringer: Ein Kleinflugzeug fliegt über den Sprungplatz und dreht dort eine Schlaufe (1 Minute).
   - Selbst gesteuert: Fährt man am Boden in ein Feld, in dem schon ein Flugzeug steht: Zusammenstoss, die Runde gilt nicht.
   - Ankunft: im Zielgate (oder auf dem Zielplatz, oder am Kartenrand bei «Ausflug»), alle Aufgaben erledigt. */

export const FELD = 30; /* mm pro Feld auf dem Plan */
export const STRICH = 10; /* Striche pro Feld (1 Strich = 10 km/h pro Runde) */
export const SCHLAUFE = 2; /* Warteschlaufe: 2 Minuten */
export const SPRUNG = 1; /* Absprung: 1 Minute */
export const ROLL = 40; /* Höchsttempo beim Rollen */
export const SCHLEPP = 50; /* Höchsttempo mit Schlepper */
export const NEBEL = 400; /* Nebel am Flughafen: höchstens so schnell aufsetzen */
export const ANGEKUENDIGT = 3; /* Störungen werden 3 Minuten vorher angesagt */

export const TYP = {
  Helikopter: { name: "Helikopter", v: 100, vmin: 0, platz: true, span: 22, l: 26, icon: "🚁", klein: true },
  Propeller: { name: "Propellerflugzeug", v: 200, vmin: 100, lift: 100, span: 26, l: 20, schlepper: 1, icon: "🛩", klein: true },
  Zeppelin: { name: "Zeppelin", v: 300, vmin: 0, platz: true, span: 18, l: 44, icon: "🎈", klein: true },
  A320: { name: "Airbus A320", v: 1000, vmin: 200, lift: 140, span: 36, l: 38, schlepper: 1, icon: "✈" },
  A350: { name: "Airbus A350", v: 1000, vmin: 200, lift: 140, span: 36, l: 40, schlepper: 1, icon: "✈" },
  A380: { name: "Airbus A380", v: 1000, vmin: 200, lift: 140, span: 40, l: 42, schlepper: 1, gross: true, icon: "✈" },
  Antonov: { name: "Antonov", v: 1000, vmin: 200, lift: 140, span: 44, l: 44, schlepper: 2, gross: true, icon: "✈" },
  Beluga: { name: "Beluga", v: 1000, vmin: 200, lift: 140, span: 42, l: 40, schlepper: 2, gross: true, icon: "✈" }
};
export const ART = {
  gate: { name: "Gate", boden: true, schlepp: true, b: 38 },
  vorfeld: { name: "Vorfeld", boden: true, schlepp: true, b: 60 },
  rollweg: { name: "Rollweg", boden: true, b: 38 },
  piste: { name: "Piste", piste: true, b: 60 },
  strecke: { name: "Strecke", luft: true, b: 99 },
  platz: { name: "Helikopterplatz", platz: true, b: 60 }
};
export const BREIT = 48; /* breiter Rollweg, grosses Gate */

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
const arr = x => (x == null ? [] : Array.isArray(x) ? x : [x]);
/* Name einer Strecke, Piste oder eines Rollwegs, so wie er auf dem Plan steht */
export const wegName = (N, w) => {
  const t = N.level.wege[w];
  return (t && (t.name || (t.art === "strecke" && t.station))) || w;
};

/* ---------- Netz bauen ----------
   level.wege: { id: { pts, n, a, b, art, name?, fh?, station?, halt?: [k…], spur?: 1|2, sprung?: true, breit?, gross? } }
     a / b: Nachbar am Anfang / Ende: Knoten-Id, "Weg.a" / "Weg.b", eine Liste davon, oder null (Kartenrand).
     Piste: geht in beide Richtungen; man fährt an einem Ende hinein und am anderen hinaus (Rollwege und Strecken an den Enden).
   level.knoten: { id: { pos, art: "luft"|"boden", fh? } }   (ein Knoten ist selbst ein Feld)
   level.flughaefen: { Code: { name, schlepper } }
   level.flugzeuge: [{ id, typ, start: Ort | "Weg:k", ziel: Ort, halte?: [Ort], ab?: Minute, v?: Tempo beim Einflug,
                       phase?: "A" (steht nach der Landung auf der Piste), weg?: [Weg-Ids] (feste Route) }] */
export function build(level) {
  const errors = [];
  const cells = [],
    T = {},
    K = {};
  for (const [id, t] of Object.entries(level.wege)) {
    const L = plen(t.pts),
      art = ART[t.art] ? t.art : "rollweg";
    if (!ART[t.art]) errors.push(`Weg ${id}: unbekannte Art ${t.art}`);
    const A = ART[art];
    T[id] = [];
    const n = t.n || Math.max(1, Math.round(L / FELD));
    for (let k = 0; k < n; k++) {
      const s0 = (L * k) / n,
        s1 = (L * (k + 1)) / n,
        mid = at(t.pts, (s0 + s1) / 2);
      const st = t.station && (!t.halt || t.halt.includes(k)) ? t.station : null;
      let b = A.b;
      if ((art === "rollweg" && t.breit) || (art === "gate" && t.gross)) b = BREIT;
      cells.push({
        id: cells.length,
        weg: id,
        k,
        n,
        art,
        x: mid.p[0],
        y: mid.p[1],
        s0,
        s1,
        b,
        fh: t.fh || null,
        station: st,
        sprung: !!(st && t.sprung),
        spur: art === "strecke" ? t.spur || 1 : 0,
        boden: !!A.boden,
        schlepp: !!A.schlepp,
        luft: !!A.luft,
        piste: !!A.piste,
        platz: !!A.platz,
        nb: []
      });
      T[id].push(cells.length - 1);
    }
    t.n = n;
  }
  for (const [id, k] of Object.entries(level.knoten || {})) {
    const luft = k.art !== "boden" && k.art !== "vorfeld",
      vf = k.art === "vorfeld";
    cells.push({ id: cells.length, knoten: id, art: luft ? "kreuzung" : vf ? "vorfeld" : "rollweg", x: k.pos[0], y: k.pos[1], b: luft ? 99 : vf ? 60 : k.breit ? BREIT : 38, fh: k.fh || null, spur: 0, boden: !luft, luft, schlepp: vf, piste: false, platz: false, nb: [] });
    K[id] = cells.length - 1;
  }
  const link = (a, b) => {
    if (a == null || b == null || a === b) return;
    if (!cells[a].nb.includes(b)) cells[a].nb.push(b);
    if (!cells[b].nb.includes(a)) cells[b].nb.push(a);
  };
  const endCell = (id, e) => (e === "a" ? T[id][0] : T[id][T[id].length - 1]);
  const resolve = spec => {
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
    for (const s of arr(t.a)) link(endCell(id, "a"), resolve(s));
    for (const s of arr(t.b)) link(endCell(id, "b"), resolve(s));
  }
  /* Pisten: wie schnell darf man landen? (Anflug-Tempo + Bremsweg 100er-Schritte bis 0 muss auf die Piste passen) */
  const PI = {};
  for (const [id, t] of Object.entries(level.wege)) {
    if (t.art !== "piste") continue;
    const n = T[id].length;
    let vland = 0;
    for (let V = 100; V <= 1000; V += 100) if (bremsStriche(V) <= n * STRICH) vland = V;
    PI[id] = { id, name: t.name || id, fh: t.fh || null, cells: T[id].slice(), n, vland };
    if (!t.fh) errors.push(`Piste ${id}: Flughafen fehlt`);
  }
  const fhs = level.flughaefen || {};
  for (const c of cells) if (c.fh && !fhs[c.fh]) errors.push(`Flughafen ${c.fh} fehlt in «flughaefen»`);
  const stations = [...new Set(cells.filter(c => c.station).map(c => c.station))];
  const N = { level, cells, T, K, PI, errors, stations, fhs, towers: Object.keys(fhs) };
  N.routes = [];
  N.alts = [];
  (level.flugzeuge || []).forEach((f, i) => {
    const typ = TYP[f.typ];
    if (!typ) {
      errors.push(`Flugzeug ${f.id}: unbekannte Art ${f.typ}`);
      N.routes[i] = [];
      N.alts[i] = [];
      return;
    }
    const c0 = startCell(N, f);
    if (c0 == null) {
      errors.push(`Flugzeug ${f.id}: Start ${f.start} fehlt`);
      N.routes[i] = [];
      N.alts[i] = [];
      return;
    }
    const r = route(N, f, c0, f.weg || null, null);
    if (!r) {
      errors.push(`Flugzeug ${f.id}: kein Weg nach ${f.ziel}${f.weg ? " über " + f.weg.join(", ") : ""} (Spannweite ${typ.span / 10} cm)`);
      N.routes[i] = [c0];
      N.alts[i] = [[c0]];
      return;
    }
    N.routes[i] = r;
    N.alts[i] = f.feste ? [r] : alternativen(N, f, c0, r);
    /* Piste lang genug zum Abheben? */
    if (typ.lift) {
      const pid = r.map(c => cells[c]).find(c => c.piste);
      if (pid && startPh(N, f, c0) === "B" && liftStriche(typ.lift) > PI[pid.weg].n * STRICH - 1) errors.push(`${f.id}: Piste ${PI[pid.weg].name} ist zu kurz zum Abheben`);
    }
  });
  stoerungenBauen(N);
  return N;
}
/* ---------- Störungen (Detailstufe wie die Strasse, 15.12.2026) ----------
   level.stoerungen: [{ art, grund?, von, bis, bereich?: [x, y, r], piste?, flughafen? }] (von/bis in Runden ab Spielbeginn)
   art «gewitter» und «voegel»: die Luft-Felder im Bereich sind gesperrt (hineinfliegen geht nicht: Warteschlaufe,
   starten in den Bereich auch nicht). «sperrung»: Piste gesperrt (z. B. Schneeräumung, keine Freigabe).
   «nebel»: am Flughafen setzt man höchstens mit 400 km/h auf. «verspaetung» wirkt schon im Level (späterer Abflug). */
function stoerungenBauen(N) {
  N.stoer = (N.level.stoerungen || []).map(st => {
    const o = { ...st, zellen: [], pisten: [] };
    if (st.bereich) {
      const [x, y, r] = st.bereich;
      o.zellen = N.cells.filter(c => (st.art === "sperrung" ? c.piste : c.luft) && Math.hypot(c.x - x, c.y - y) < r).map(c => c.id);
    }
    if (st.art === "sperrung") {
      o.pisten = [...new Set(o.zellen.map(c => N.cells[c].weg))];
      if (st.piste) for (const [id, p] of Object.entries(N.PI)) if (p.name === String(st.piste) || id === st.piste) o.pisten.push(id);
      o.zellen = [];
    }
    if ((st.art === "gewitter" || st.art === "voegel") && !o.zellen.length) N.errors.push(`Störung ${st.grund || st.art}: keine Strecke im Bereich`);
    if (st.art === "sperrung" && !o.pisten.length) N.errors.push(`Störung ${st.grund || st.art}: keine Piste gefunden`);
    o.set = new Set(o.zellen);
    return o;
  });
}
export const aktiv = (st, r) => st.von <= r && (st.bis == null || r < st.bis);
export const stoerungenBei = (N, g) => (N.stoer || []).filter(st => st.art !== "verspaetung" && aktiv(st, g.round));
export const angekuendigt = (N, g) =>
  (N.stoer || []).filter(st => st.art !== "verspaetung" && g.round < st.von && g.round >= st.von - ANGEKUENDIGT);
/* Luft-Feld gesperrt (Gewitter, Vogelschwarm)? Gibt die Störung zurück oder null */
export function luftZu(N, g, c) {
  for (const st of N.stoer || []) if (st.set && st.set.has(c) && aktiv(st, g.round)) return st;
  return null;
}
export function pisteZu(N, g, pid) {
  for (const st of N.stoer || []) if (st.art === "sperrung" && st.pisten.includes(pid) && aktiv(st, g.round)) return st;
  return null;
}
export function nebelBei(N, g, fh) {
  for (const st of N.stoer || []) if (st.art === "nebel" && st.flughafen === fh && aktiv(st, g.round)) return st;
  return null;
}
/* Landetempo einer Piste im Moment (Nebel: höchstens NEBEL) */
export function vlandJetzt(N, g, pid) {
  const p = N.PI[pid];
  return nebelBei(N, g, p.fh) ? Math.min(p.vland, NEBEL) : p.vland;
}
/* Striche, die man beim Bremsen von V (100er-Schritte) noch fliegt, inklusive der Runde mit V */
export function bremsStriche(V) {
  let s = 0;
  for (let u = V; u > 0; u -= 100) s += u / 10;
  return s;
}
export function liftStriche(lift) {
  let s = 0;
  for (let u = 20; u <= lift; u += 20) s += u / 10;
  return s;
}
const startPh = (N, f, c0) => (f.phase ? f.phase : N.cells[c0].luft ? "L" : "B");
function startCell(N, f) {
  const start = f.start;
  const st = N.cells.filter(c => c.station === start);
  if (st.length) {
    /* Einflug: das Feld am offenen Ende der Strecke */
    const rand = st.find(c => c.luft && c.weg && c.nb.length < 2);
    return (rand || st[0]).id;
  }
  if (N.T[start]) return N.T[start][0];
  const mm = /^(.+):(-?\d+)$/.exec(start || "");
  if (mm && N.T[mm[1]]) {
    const n = N.T[mm[1]].length,
      k = +mm[2] < 0 ? n + +mm[2] : +mm[2];
    return N.T[mm[1]][Math.max(0, Math.min(k, n - 1))];
  }
  return null;
}
/* Darf ein Flugzeug in Phase ph von Feld a nach b? Gibt die neue Phase zurück oder null.
   Phasen: B = am Boden vor dem Start, L = in der Luft, A = nach der Landung. */
/* Pisten gehen in beide Richtungen: man fährt an einem Ende hinein und am anderen Ende hinaus.
   pd = Richtung auf der Piste (+1 zum Ende b, −1 zum Ende a, 0 = nicht prüfen) */
const pEnde = B => (B.n === 1 ? 1 : B.k === 0 ? 1 : B.k === B.n - 1 ? -1 : 0);
const pRaus = (A, pd) => (pd > 0 ? A.k === A.n - 1 : pd < 0 ? A.k === 0 : A.k === 0 || A.k === A.n - 1);
const pWeiter = (A, B, pd) => B.weg === A.weg && (pd ? B.k === A.k + pd : Math.abs(B.k - A.k) === 1);
export function schritt(N, a, b, ph, typ, pd = 0) {
  const x = schrittPd(N, a, b, ph, typ, pd);
  return x ? x[0] : null;
}
function schrittPd(N, a, b, ph, typ, pd) {
  const A = N.cells[a],
    B = N.cells[b];
  if (B.b < typ.span) return null;
  const rein = () => {
    const e = pEnde(B);
    return e ? e : null;
  };
  if (ph === "B") {
    if (A.platz) return B.luft && typ.platz ? ["L", 0] : null;
    if (typ.platz) return null;
    if (A.boden && B.boden) return ["B", 0];
    if (A.boden && B.piste) {
      if (typ.lift && liftStriche(typ.lift) > B.n * STRICH - 1) return null;
      const e = rein();
      return e ? ["B", e] : null;
    }
    if (A.piste && B.piste) return pWeiter(A, B, pd) ? ["B", pd] : null;
    if (A.piste && B.luft) return pRaus(A, pd) ? ["L", 0] : null;
    return null;
  }
  if (ph === "L") {
    if (A.luft && B.luft) return ["L", 0];
    if (A.piste && B.piste) return pWeiter(A, B, pd) ? ["L", pd] : null;
    if (A.piste && B.luft) return pRaus(A, pd) ? ["L", 0] : null;
    if (A.luft && B.piste) {
      if (typ.platz || (N.PI[B.weg] && N.PI[B.weg].vland < typ.vmin)) return null;
      /* gelandet wird nur auf einer Piste, auf der man auch starten könnte (grosse Flugzeuge nicht auf der kleinen Piste) */
      if (typ.lift && liftStriche(typ.lift) > B.n * STRICH - 1) return null;
      const e = rein();
      return e ? ["A", e] : null;
    }
    if (A.luft && B.platz) return typ.platz ? ["A", 0] : null;
    return null;
  }
  if (ph === "A") {
    if (A.piste && B.piste) return pWeiter(A, B, pd) ? ["A", pd] : null;
    if (A.piste && B.boden) return pRaus(A, pd) ? ["A", 0] : null;
    if (A.boden && B.boden) return ["A", 0];
    return null;
  }
  return null;
}
const FREI_ART = { gate: 1, vorfeld: 1, platz: 1 };
/* Route suchen (Breitensuche über Feld, Phase, erledigte Aufgaben, Stand in der festen Wegfolge) */
export function route(N, f, c0, seq, verboten, st = null, anfang = false) {
  const typ = TYP[f.typ],
    halte = f.halte || [],
    cells = N.cells,
    L = N.level.wege;
  /* Gates, Vorfeld, Platz und Orte am Rand (Ausflug, Sprungplatz) muss man in der Wegfolge nicht nennen */
  const zaehlt = w => w && L[w] && !FREI_ART[L[w].art] && !(L[w].art === "strecke" && L[w].station);
  /* ein Eintrag der Wegfolge ist eine Weg-Id oder eine Liste möglicher Wege (gleicher Name an zwei Orten) */
  const ist = (e, w) => (Array.isArray(e) ? e.includes(w) : e === w);
  const ph0 = st ? st.ph : startPh(N, f, c0);
  let q0 = -1;
  if (seq && zaehlt(cells[c0].weg)) q0 = seq.findIndex(e => ist(e, cells[c0].weg));
  const key = (c, ph, h, q, pd) => c + "|" + ph + "|" + h + "|" + q + "|" + pd;
  const pd0 = st ? st.pd || 0 : cells[c0].piste ? f.pd || 1 : 0;
  const h0 = st ? st.h : 0;
  const start = { c: c0, ph: ph0, h: h0, q: q0, pd: pd0 };
  const prev = new Map([[key(c0, ph0, h0, q0, pd0), null]]),
    Q = [start];
  while (Q.length) {
    const s = Q.shift();
    for (const n of cells[s.c].nb) {
      const x = schrittPd(N, s.c, n, s.ph, typ, s.pd);
      if (!x) continue;
      const [ph, pd] = x;
      const w = cells[n].weg;
      if (verboten && w && verboten.has(w)) continue;
      let q = s.q;
      if (seq && zaehlt(w) && w !== cells[s.c].weg) {
        if (q >= seq.length) {
          /* anfang: nach der Wegfolge frei weiter */
        } else if (q + 1 < seq.length && ist(seq[q + 1], w)) q++;
        else if (q >= 0 && ist(seq[q], w)) {
          /* gleicher Weg wie vorher */
        } else if (anfang && q === seq.length - 1) q = seq.length;
        else continue;
      }
      let h = s.h;
      if (h < halte.length && cells[n].station === halte[h]) h++;
      const k = key(n, ph, h, q, pd);
      if (prev.has(k)) continue;
      prev.set(k, s);
      const ns = { c: n, ph, h, q, pd };
      if (cells[n].station === f.ziel && h === halte.length && (!seq || q >= seq.length - 1)) {
        const out = [];
        for (let y = ns; y; y = prev.get(key(y.c, y.ph, y.h, y.q, y.pd))) out.unshift(y.c);
        return out;
      }
      Q.push(ns);
    }
  }
  return null;
}
/* Wegfolge einer Route: Rollwege, Pisten und Strecken der Reihe nach (Namen wie auf dem Plan) */
export function folge(N, r) {
  const out = [];
  for (const c of r) {
    const w = N.cells[c].weg;
    if (!w || FREI_ART[N.level.wege[w].art]) continue;
    if (out[out.length - 1] !== w) out.push(w);
  }
  return out;
}
/* Route zum Eintippen: nur Rollwege, Pisten und Strecken, mit Leerschlag getrennt (z. B. «C 2 1 150») */
export const routeText = (N, r) =>
  folge(N, r)
    .filter(w => !(N.level.wege[w].art === "strecke" && N.level.wege[w].station))
    .map(w => wegName(N, w))
    .join(" ");
export const folgeText = (N, r) => folge(N, r).map(w => wegName(N, w)).join(" · ");
/* bis zu drei verschiedene Routen (andere Strecken oder Piste) für den Tower */
function alternativen(N, f, c0, r0) {
  const out = [r0],
    seen = new Set([folge(N, r0).join(",")]);
  const kand = folge(N, r0).filter(w => ["strecke", "piste"].includes(N.level.wege[w].art));
  const tries = [];
  for (const w of kand) tries.push(new Set([w]));
  for (let a = 0; a < kand.length; a++) for (let b = a + 1; b < kand.length; b++) tries.push(new Set([kand[a], kand[b]]));
  for (const v of tries) {
    if (out.length >= 3) break;
    const r = route(N, f, c0, null, v);
    if (!r) continue;
    const k = folge(N, r).join(",");
    if (seen.has(k)) continue;
    if (r.length > r0.length * 2 + 12) continue;
    seen.add(k);
    out.push(r);
  }
  return out;
}

/* ---------- Spielstand ----------
   S[i]: { r (Route: Felder), k (Index des Bugs in r), f (Strich im Feld 0–9), v (km/h), ph, loop (Runden in der Schlaufe),
           neu (Schlaufe erst in dieser Runde begonnen), h (erledigte Aufgaben), frei: { s, l }, aktiv, done, arr, alt (Route-Nummer) } */
export function newGame(N, opts = {}) {
  const L = N.level;
  const S = (L.flugzeuge || []).map((f, i) => {
    const r = N.routes[i] || [];
    const c0 = r[0];
    const ph = c0 == null ? "B" : startPh(N, f, c0);
    const t = TYP[f.typ];
    return {
      r: r.slice(),
      k: 0,
      f: 0,
      v: ph === "L" ? Math.min(t.v, f.v || 400) : ph === "A" ? f.v || 0 : 0,
      ph,
      loop: 0,
      neu: false,
      sprung: false,
      h: 0,
      frei: { s: false, l: false },
      aktiv: !(f.ab > 0) && ph !== "L" ? true : false,
      done: false,
      arr: null,
      alt: 0
    };
  });
  const g = { S, round: 0 };
  if ((L.reisende || []).length) {
    g.P = L.reisende.map(p => ({ at: p.von, in: null, leg: 0, done: false, arr: null }));
    reisendeRunde(N, g, []);
  }
  /* Selbst planen: die Pilot:innen wählen Teilstrecke für Teilstrecke; am Anfang nur bis zur ersten Wahl */
  if (opts.manuell)
    S.forEach((s, i) => {
      if (!s.r.length || N.level.flugzeuge[i].feste) return;
      s.man = true;
      s.r = [s.r[0]];
      s.ext = [];
      verlaengere(N, g, i, []);
      s.ext = [];
    });
  /* Einflug zur Zeit 0 sofort zeigen */
  aktivieren(N, g);
  return g;
}
export const clone = g => JSON.parse(JSON.stringify(g));
/* ---------- Reisende (Umsteigen) ----------
   level.reisende: [{ name, von, nach, ueber?, ab? }] – von/nach/ueber sind Flughäfen (Name) oder Orte am Rand.
   Reisende steigen in ein Flugzeug, das an ihrem Flughafen noch beim Gate/Vorfeld steht (oder von ihrem Ort einfliegt
   und noch nicht unterwegs ist) und zu ihrem nächsten Ziel fliegt (erst «ueber», dann «nach»). Sie steigen aus,
   wenn das Flugzeug angekommen ist. */
export function ortVon(N, station) {
  const c = N.cells.find(x => x.station === station);
  return c && c.fh && !c.luft ? c.fh : station;
}
export const startOrt = (N, i) => {
  const f = N.level.flugzeuge[i];
  return N.cells[(N.routes[i] || [])[0]] ? ortVon(N, N.cells[N.routes[i][0]].station || f.start) : f.start;
};
export const zielOrt = (N, i) => ortVon(N, N.level.flugzeuge[i].ziel);
export const naechstesZiel = (p, q) => (p.ueber && q.leg === 0 ? p.ueber : p.nach);
function anBordMoeglich(N, g, i) {
  const s = g.S[i];
  if (s.done) return false;
  if (!s.aktiv) return true;
  const c = N.cells[s.r[s.k]];
  return s.ph === "B" && (s.k === 0 || ((c.schlepp || c.platz) && N.cells[s.r[0]].fh === c.fh));
}
function reisendeRunde(N, g, ev) {
  const R = N.level.reisende || [];
  R.forEach((p, k) => {
    const q = g.P[k];
    if (q.done) return;
    if (q.in != null) {
      const s = g.S[q.in];
      if (!s.done) return;
      const wo = zielOrt(N, q.in);
      ev.push({ type: "aus", p: k, i: q.in, at: wo });
      q.in = null;
      q.at = wo;
      if (wo === p.nach) {
        q.done = true;
        q.arr = s.arr;
      } else if (p.ueber && wo === p.ueber) q.leg = 1;
      return;
    }
    if ((p.ab || 0) > g.round) return;
    const nz = naechstesZiel(p, q);
    const i = g.S.findIndex((s, j) => anBordMoeglich(N, g, j) && startOrt(N, j) === q.at && zielOrt(N, j) === nz);
    if (i < 0) return;
    q.in = i;
    ev.push({ type: "ein", p: k, i, at: q.at });
  });
}
export const typOf = (N, i) => TYP[N.level.flugzeuge[i].typ];
export const cellOf = (g, i) => g.S[i].r[g.S[i].k];
function aktivieren(N, g) {
  g.S.forEach((s, i) => {
    if (s.aktiv || s.done) return;
    const f = N.level.flugzeuge[i];
    if ((f.ab || 0) > g.round) return;
    if (s.r[0] == null) return;
    if (wer(N, g, s.r[0], i, null) >= 0) return; /* Feld besetzt: eine Runde später */
    s.aktiv = true;
  });
}
/* Richtung eines Flugzeugs in seinem Feld (+1: zum Ende b des Wegs, −1: zum Anfang a) */
export function richtung(N, s) {
  const c = N.cells[s.r[s.k]];
  if (!c.weg) return 0;
  const nx = s.r[s.k + 1] != null ? N.cells[s.r[s.k + 1]] : null,
    pv = s.k > 0 ? N.cells[s.r[s.k - 1]] : null;
  if (nx && nx.weg === c.weg) return nx.k > c.k ? 1 : -1;
  if (pv && pv.weg === c.weg) return pv.k < c.k ? 1 : -1;
  if (nx) return c.k === c.n - 1 ? 1 : -1;
  if (pv) return c.k === 0 ? 1 : -1;
  return 1;
}
/* Wer steht in Feld c (ohne i)? Zweispurige Strecke: nur wer in Richtung dir fliegt. Schlaufen und Angekommene zählen nicht. */
export function wer(N, g, c, ohne, dir) {
  const cell = N.cells[c];
  return g.S.findIndex((s, j) => {
    if (j === ohne || s.done || s.loop > 0) return false;
    if (!s.aktiv && (s.ph === "L" || j > ohne + 1e9)) return false; /* noch nicht eingeflogen */
    if (s.r[s.k] !== c) return false;
    if (cell.spur === 2 && dir) return richtung(N, s) === dir;
    return true;
  });
}
/* Auch ein Flugzeug, das direkt über der Piste kreist (nach dem Abheben in die Warteschlaufe), belegt sie noch:
   sonst landet ein anderes darauf und beide stehen sich gegenüber (Rückmeldung 8.12.2026, «hängt»). */
export function pisteBelegt(N, g, pid, ohne) {
  return g.S.findIndex((s, j) => j !== ohne && s.aktiv && !s.done && N.cells[s.r[s.k]].piste && N.cells[s.r[s.k]].weg === pid);
}
/* Gegenverkehr: fliegt auf der einspurigen Strecke w jemand in Richtung −dir? */
function gegenverkehr(N, g, i, w, dir) {
  return g.S.findIndex((s, j) => {
    if (j === i || !s.aktiv || s.done || s.loop > 0 || s.ph !== "L") return false;
    const c = N.cells[s.r[s.k]];
    return c.weg === w && richtung(N, s) === -dir;
  });
}
export function modus(N, g, i) {
  const s = g.S[i];
  if (s.done) return "fertig";
  if (!s.aktiv) return "warten";
  const c = N.cells[s.r[s.k]],
    nx = s.r[s.k + 1] != null ? N.cells[s.r[s.k + 1]] : null;
  if (s.ph === "L") return "luft";
  if (c.platz) return s.ph === "B" ? "platz" : "fertig";
  if (c.piste) return s.ph === "A" ? (s.v >= 100 ? "ausrollen" : "rollen") : "anrollen";
  if (nx && nx.schlepp && (c.schlepp || s.f === STRICH - 1)) return "schlepp";
  if (c.schlepp && !nx) return "schlepp";
  return "rollen";
}
const range = (lo, hi, st) => {
  const o = [];
  for (let v = lo; v <= hi; v += st) o.push(v);
  return o;
};
export function allowed(N, g, i) {
  const s = g.S[i],
    t = typOf(N, i),
    m = modus(N, g, i);
  if (m === "fertig" || m === "warten") return [0];
  if (s.loop > 0) return [s.v];
  if (m === "luft") {
    const o = [];
    for (let h = 0; h <= t.v; h += 100) if (h >= t.vmin && Math.abs(h - s.v) <= 100) o.push(h);
    return o.length ? o : [Math.max(t.vmin, Math.min(t.v, Math.round(s.v / 100) * 100))];
  }
  if (m === "platz") return [0, Math.min(100, t.v)];
  if (m === "schlepp") return range(0, Math.min(SCHLEPP, Math.floor((s.v + 20) / 10) * 10), 10);
  if (m === "ausrollen") return [Math.max(0, s.v - 100)];
  if (m === "anrollen") return range(0, Math.floor((s.v + 20) / 20) * 20, 20);
  return range(0, Math.min(ROLL, Math.floor((s.v + 20) / 20) * 20), 20);
}
/* Zuständiger Tower (Flughafen-Code): am Boden der Flughafen, wo es steht; in der Luft der Flughafen der nächsten Piste
   bzw. des nächsten Platzes, sonst der letzte. */
export function towerOf(N, g, i) {
  const s = g.S[i];
  for (let x = s.k; x < s.r.length; x++) {
    const c = N.cells[s.r[x]];
    if ((c.piste || c.platz) && c.fh) return c.fh;
    if (s.ph !== "L" && c.fh) return c.fh;
  }
  for (let x = s.k; x >= 0; x--) if (N.cells[s.r[x]].fh) return N.cells[s.r[x]].fh;
  return N.towers[0] || null;
}
/* nächste Piste im Weg (für Freigaben) */
export function naechstePiste(N, g, i) {
  const s = g.S[i];
  if (N.cells[s.r[s.k]].piste) return N.cells[s.r[s.k]].weg;
  for (let x = s.k + 1; x < s.r.length; x++) if (N.cells[s.r[x]].piste) return N.cells[s.r[x]].weg;
  return null;
}
export function braucht(N, g, i) {
  const s = g.S[i],
    t = typOf(N, i);
  if (s.done || t.platz) return null;
  const p = naechstePiste(N, g, i);
  if (!p) return null;
  if (s.ph === "B" && !N.cells[s.r[s.k]].piste) return { art: "s", piste: p };
  if (s.ph === "L") return { art: "l", piste: p };
  return null;
}

/* ---------- Darf das Flugzeug ins nächste Feld? ----------
   Gibt { ok } oder { stop, why } (am Boden anhalten) oder { loop, why } (Warteschlaufe) oder { zurueck } zurück. */
function darf(N, g, i, n, v, rest, self, m0) {
  const s = g.S[i],
    t = typOf(N, i),
    a = s.r[s.k],
    A = N.cells[a],
    B = N.cells[n];
  if (s.ph === "B" && A.piste && B.luft && v < t.lift) return { zurueck: true, why: "piste" };
  const np = schritt(N, a, n, s.ph, t);
  if (!np) return { stop: true, why: "weg" };
  /* Schlepperzone: selbst rollen geht nicht hinein, der Schlepper fährt nicht hinaus */
  if (B.schlepp && m0 !== "schlepp") return { stop: true, why: "vorfeld" };
  if (!B.schlepp && m0 === "schlepp") return { stop: true, why: "abhaengen" };
  /* Gewitter oder Vogelschwarm: nicht hineinfliegen (wer schon drin ist, fliegt hinaus) */
  if (B.luft && s.ph === "L") {
    const st = luftZu(N, g, n);
    if (st && !(A.luft && st.set.has(a))) return { loop: true, why: st.art };
  }
  /* Piste betreten */
  if (B.piste && !A.piste) {
    const fr = s.ph === "L" ? s.frei.l : s.frei.s;
    const luft = s.ph === "L";
    if (pisteZu(N, g, B.weg)) return luft ? { loop: true, why: "pistezu" } : { stop: true, why: "pistezu" };
    if (!luft) {
      const st = startInsGewitter(N, g, i);
      if (st) return { stop: true, why: st.art };
    }
    if (luft && v > NEBEL && nebelBei(N, g, B.fh)) return { loop: true, why: "nebel" };
    if (!fr) return luft ? { loop: true, why: "landefreigabe" } : { stop: true, why: "startfreigabe" };
    if (pisteBelegt(N, g, B.weg, i) >= 0) return luft ? { loop: true, why: "piste" } : { stop: true, why: "piste" };
    if (luft && rest - 1 + bremsStriche(v - 100) > B.n * STRICH - 1) return { loop: true, why: "schnell" };
    /* Landen nur, wenn auf dem Rollweg hinaus niemand zur Piste rollt (sonst kämen beide nie aneinander vorbei) */
    if (luft && ausgangBesetzt(N, g, i)) return { loop: true, why: "ausgang" };
  }
  /* Platz: höchstens 100 km/h */
  if (B.platz && s.ph === "L" && v > 100) return { loop: true, why: "schnell" };
  const j = voll(N, g, n, i, B.spur === 2 ? dirIn(N, s, n) : 0);
  if (j >= 0) {
    if (B.luft) return { loop: true, why: "besetzt", j };
    return self ? { crash: true, j } : { stop: true, why: "besetzt", j };
  }
  /* Rollweg betreten: kommt auf ihm jemand entgegen? Dann warten (am Boden kann man nicht ausweichen) */
  if (B.boden && !B.schlepp && B.weg && A.weg !== B.weg) {
    const k = gegenBoden(N, g, i, n);
    if (k >= 0) return { stop: true, why: "gegenueber", j: k };
  }
  /* einspurige Strecke betreten: Gegenverkehr? */
  if (B.luft && B.spur === 1 && B.weg && A.weg !== B.weg) {
    const d = dirIn(N, s, n);
    const k = gegenverkehr(N, g, i, B.weg, d);
    if (k >= 0) return { loop: true, why: "gegen", j: k };
  }
  return { ok: true, ph: np };
}
/* Führt der Start direkt in ein Gewitter (erstes Luft-Feld nach der nächsten Piste gesperrt)? */
function startInsGewitter(N, g, i) {
  const s = g.S[i];
  let x = s.k;
  while (x < s.r.length && !N.cells[s.r[x]].piste) x++;
  while (x < s.r.length && N.cells[s.r[x]].piste) x++;
  if (x >= s.r.length || !N.cells[s.r[x]].luft) return null;
  for (let y = x; y < Math.min(s.r.length, x + 3); y++) {
    const st = luftZu(N, g, s.r[y]);
    if (st) return st;
  }
  return null;
}
/* Ist Feld n voll? Vorfeld: Platz für zwei Flugzeuge, sonst eines. Gibt ein Flugzeug zurück, das dort steht, oder −1. */
function voll(N, g, n, i, dir) {
  const c = N.cells[n];
  if (c.art !== "vorfeld") return wer(N, g, n, i, dir);
  const da = g.S.map((s, j) => j).filter(j => j !== i && !g.S[j].done && g.S[j].loop === 0 && (g.S[j].aktiv || g.S[j].ph !== "L") && g.S[j].r[g.S[j].k] === n);
  return da.length >= 2 ? da[0] : -1;
}
/* Rollweg: kommt auf dem Rollweg von Feld n jemand entgegen? Gezählt wird, wer schon auf dem Rollweg ist oder
   gerade auf der Piste ausrollt und danach diesen Rollweg nimmt (am Boden kann man nicht ausweichen). */
function gegenBoden(N, g, i, n) {
  const s = g.S[i],
    w = N.cells[n].weg,
    von = s.r[s.k],
    lw = N.T[w].length;
  return g.S.findIndex((o, j) => {
    if (j === i || o.done || !o.aktiv || o.ph === "L") return false;
    const c = N.cells[o.r[o.k]];
    if (c.weg !== w && !c.piste) return false;
    const fen = c.piste ? 14 : lw + 1;
    let x0 = -1;
    for (let x = o.k; x < Math.min(o.r.length, o.k + fen); x++)
      if (N.cells[o.r[x]].weg === w) {
        x0 = x;
        break;
      }
    if (x0 < 0) return false;
    if (x0 === o.k) {
      /* er ist schon drauf: kommt er auf mich zu? (sein Weg führt zu meinem Feld oder hinter n) */
      const sein = o.r.slice(o.k + 1, o.k + 1 + lw + 1);
      return sein.includes(von) || (sein.length > 0 && !sein.includes(n) && s.r.slice(s.k + 1, s.k + 1 + lw).includes(o.r[o.k]));
    }
    const prev = o.r[x0 - 1];
    return o.r[x0] !== n || prev !== von;
  });
}
/* Richtung, in der das Flugzeug durch Feld n fliegt (n ist das nächste Feld seiner Route) */
function dirIn(N, s, n) {
  const B = N.cells[n];
  if (!B.weg) return 0;
  const x = s.r.indexOf(n, s.k);
  const nx = x >= 0 && s.r[x + 1] != null ? N.cells[s.r[x + 1]] : null;
  if (nx && nx.weg === B.weg) return nx.k > B.k ? 1 : -1;
  const pv = N.cells[s.r[x - 1 >= 0 ? x - 1 : 0]];
  if (pv && pv.weg === B.weg) return pv.k < B.k ? 1 : -1;
  if (B.n === 1) return 1;
  return B.k === 0 ? 1 : -1;
}

/* ---------- Selbst fliegen: wie schnell? ----------
   So schnell es geht, aber: nicht in ein Feld, das gerade besetzt ist, nicht ohne Freigabe auf die Piste,
   und in der Luft immer so, dass man die Landegeschwindigkeit der Piste noch erreicht. */
function probe(N, g, i, v) {
  const s = g.S[i],
    m0 = modus(N, g, i);
  let k = s.k,
    f = s.f,
    moved = 0;
  const need = v / 10;
  const x = { ...s, frei: s.frei };
  while (moved < need) {
    if (f < STRICH - 1) {
      f++;
      moved++;
      continue;
    }
    const n = s.r[k + 1];
    if (n == null) return { ok: true, moved, end: true };
    x.k = k;
    x.f = f;
    const gg = { ...g, S: g.S.map((y, j) => (j === i ? x : y)) };
    const d = darf(N, gg, i, n, v, need - moved, false, m0);
    if (d.zurueck) return { ok: false, moved };
    if (!d.ok) return { ok: false, why: d.why, loop: !!d.loop, moved };
    k++;
    f = 0;
    moved++;
    if (N.cells[n].station && N.cells[n].station === (N.level.flugzeuge[i].halte || [])[s.h]) return { ok: true, moved };
  }
  return { ok: true, moved, k, f };
}
/* Striche bis zum Aufsetzen auf der nächsten Piste (bzw. Platz), oder null */
function bisLandung(N, s) {
  let d = STRICH - 1 - s.f;
  for (let x = s.k + 1; x < s.r.length; x++) {
    const c = N.cells[s.r[x]];
    if (c.piste || c.platz) return { d: d + 1, cell: c };
    d += STRICH;
    if (d > 3000) return null;
  }
  return null;
}
/* Kann ein Flugzeug mit Tempo v (diese Runde) danach so bremsen, dass es beim Aufsetzen höchstens vl fliegt? */
function bremstRechtzeitig(d, v, vl, vmin) {
  let u = v;
  for (let r = 0; r < 30; r++) {
    if (d <= u / 10) return u <= vl;
    if (u <= vl) return true;
    d -= u / 10;
    u = Math.max(vmin, u - 100);
  }
  return true;
}
export function fahrer(N, g, i) {
  const s = g.S[i],
    t = typOf(N, i),
    al = allowed(N, g, i),
    m = modus(N, g, i);
  if (al.length === 1) return al[0];
  const cand = al.slice().sort((a, b) => b - a);
  /* am Boden: so schnell es geht, angehalten wird vor dem Hindernis (Bremsen geht immer) */
  if (m === "rollen" || m === "schlepp" || m === "platz") {
    const p = probe(N, g, i, cand[0]);
    return p.ok || p.moved > 0 ? cand[0] : 0;
  }
  let lim = Infinity;
  if (m === "luft") {
    const bl = bisLandung(N, s);
    if (bl) {
      const vl = bl.cell.platz ? 100 : vlandJetzt(N, g, bl.cell.weg);
      for (const v of cand)
        if (bremstRechtzeitig(bl.d, v, vl, t.vmin)) {
          lim = v;
          break;
        }
    }
  }
  for (const v of cand) {
    if (v > lim) continue;
    if (v === 0) return 0;
    const p = probe(N, g, i, v);
    if (p.ok) return v;
  }
  /* in der Luft: so langsam wie möglich (vielleicht reicht es nächste Runde). Fehlt aber nur die Landefreigabe
     (oder die Piste ist besetzt oder gesperrt), wartet man ohnehin in der Schlaufe: dann das Tempo halten,
     sonst kommt man nachher zu langsam auf die Piste und rollt sehr lange aus. */
  const pl = m === "luft" ? probe(N, g, i, cand[cand.length - 1]) : null;
  if (pl && !pl.ok && ["landefreigabe", "piste", "pistezu", "ausgang"].includes(pl.why)) {
    const keep = cand.filter(v => v <= Math.min(s.v, lim));
    if (keep.length) return keep[0];
  }
  return cand[cand.length - 1];
}

/* ---------- Tower ---------- */
export function freigabe(N, g, i, art) {
  const s = g.S[i],
    b = braucht(N, g, i);
  if (!b || b.art !== art) return { err: art === "s" ? "Startfreigabe gibt es nur am Boden vor dem Start." : "Landefreigabe gibt es nur in der Luft vor der Landung." };
  const zu = !s.frei[art] && pisteZu(N, g, b.piste);
  if (zu) return { err: `Piste ${N.PI[b.piste].name} ist gesperrt${zu.grund ? " (" + zu.grund + ")" : ""}: keine Freigabe bis die Piste wieder frei ist.` };
  s.frei[art] = !s.frei[art];
  return { ok: true, an: s.frei[art] };
}
export function warteschlaufe(N, g, i) {
  const s = g.S[i];
  if (s.ph !== "L" || !s.aktiv || s.done) return { err: "Warteschlaufe geht nur in der Luft." };
  if (s.loop > 0) return { err: "Das Flugzeug ist schon in der Warteschlaufe." };
  if (N.cells[s.r[s.k]].piste) return { err: "Über der Piste geht keine Warteschlaufe." };
  s.loop = SCHLAUFE;
  s.neu = false;
  return { ok: true };
}
/* andere Route wählen: geht, solange das Flugzeug noch auf dem gemeinsamen Anfang der Routen ist */
export function kannRoute(N, g, i, a) {
  const s = g.S[i],
    r = N.alts[i][a];
  if (!r || s.done) return false;
  for (let x = 0; x <= s.k; x++) if (r[x] !== s.r[x]) return false;
  return true;
}
export function setRoute(N, g, i, a) {
  if (!kannRoute(N, g, i, a)) return { err: "Diese Route geht nicht mehr: Das Flugzeug ist schon auf einem anderen Weg." };
  g.S[i].r = N.alts[i][a].slice();
  g.S[i].alt = a;
  return { ok: true };
}
/* Tower tippt eine Route ein: Namen wie auf dem Plan (Rollwege, Pisten, Strecken), z. B. «G 3 7 14 150».
   Sie gilt ab dem Feld, auf dem das Flugzeug gerade ist; das Ziel bleibt. Schon geflogene Wege darf man mittippen. */
export function wegeZuName(N, wort) {
  const t = String(wort).trim().toLowerCase();
  return Object.keys(N.level.wege).filter(w => {
    const x = N.level.wege[w];
    if (FREI_ART[x.art]) return false;
    return String(wegName(N, w)).toLowerCase() === t || w.toLowerCase() === t;
  });
}
export function tippeRoute(N, g, i, text) {
  const s = g.S[i],
    f = N.level.flugzeuge[i];
  if (s.done) return { err: `${f.id} ist schon angekommen.` };
  const toks = String(text || "")
    .split(/[\s,;·>→–-]+/)
    .filter(Boolean);
  if (!toks.length) return { err: "Bitte eine Route eintippen, z. B. «C 2 1 150»." };
  const seq = [];
  for (const t of toks) {
    const ws = wegeZuName(N, t);
    if (!ws.length) return { err: `«${t}» gibt es nicht auf dem Plan (Rollwege mit Buchstaben, Pisten und Strecken mit Zahlen).` };
    seq.push(ws.length === 1 ? ws[0] : ws);
  }
  const c = s.r[s.k],
    cell = N.cells[c];
  const pd = cell.piste ? richtung(N, s) : 0;
  /* in der Warteschlaufe oder mitten im Feld: weiter ab dem aktuellen Feld */
  const r = route(N, f, c, seq, null, { ph: s.ph, h: s.h, pd });
  if (!r) return { err: `Mit der Route «${toks.join(" ")}» kommt ${f.id} nicht nach ${f.ziel}${(f.halte || []).length ? " (über " + f.halte.join(", ") + ")" : ""}. Die Wege müssen der Reihe nach zusammenhängen.` };
  s.r = s.r.slice(0, s.k).concat(r);
  s.alt = -1;
  return { ok: true };
}
/* ---------- Selbst planen: nächste Teilstrecke wählen ---------- */
const amZiel = (N, s, f) => N.cells[s.r[s.k]].station === f.ziel && s.h >= (f.halte || []).length;
const zaehltW = (N, w) => {
  const t = w && N.level.wege[w];
  return !!t && !FREI_ART[t.art] && !(t.art === "strecke" && t.station);
};
/* Zustand (Phase, erledigte Halte, Pistenrichtung) am Ende der geplanten Route */
function zustandEnde(N, g, i) {
  const s = g.S[i],
    f = N.level.flugzeuge[i],
    typ = TYP[f.typ],
    halte = f.halte || [];
  let ph = s.ph,
    h = s.h,
    pd = N.cells[s.r[s.k]].piste ? richtung(N, s) : 0;
  for (let x = s.k; x < s.r.length - 1; x++) {
    const st = schrittPd(N, s.r[x], s.r[x + 1], ph, typ, pd);
    if (!st) break;
    [ph, pd] = st;
    if (h < halte.length && N.cells[s.r[x + 1]].station === halte[h]) h++;
  }
  return { ph, h, pd };
}
/* Route verlängern um die Wege ws (Liste von Weg-Ids): bis zum Ende der gewählten Wege, oder bis ins Ziel,
   wenn danach keine Wahl mehr nötig ist (Vorfeld, Gate, Ausflug). */
function verlaengere(N, g, i, ws) {
  const s = g.S[i],
    f = N.level.flugzeuge[i],
    last = s.r[s.r.length - 1],
    lw = N.cells[last].weg;
  const seq = zaehltW(N, lw) ? [lw, ...ws] : ws;
  const p = route(N, f, last, seq.length ? seq : null, null, zustandEnde(N, g, i), true);
  if (!p) return false;
  const gew = new Set(seq);
  let x = 1;
  while (x < p.length && !(zaehltW(N, N.cells[p[x]].weg) && !gew.has(N.cells[p[x]].weg))) x++;
  if (x < p.length) while (x > 1 && !zaehltW(N, N.cells[p[x - 1]].weg)) x--;
  if (x <= 1 && !ws.length) return true;
  s.ext.push(s.r.length);
  s.r = s.r.concat(p.slice(1, x));
  return true;
}
/* Welche Teilstrecken kann man als nächste wählen (nur solche, mit denen man noch ans Ziel kommt)?
   Eine Piste kommt immer zusammen mit dem Weg danach (auf der Piste kann man nicht anhalten). */
export function optionen(N, g, i) {
  const s = g.S[i],
    f = N.level.flugzeuge[i];
  if (!s.man || s.done) return [];
  const last = s.r[s.r.length - 1];
  if (N.cells[last].station === f.ziel && zustandEnde(N, g, i).h >= (f.halte || []).length) return [];
  const st = zustandEnde(N, g, i),
    lw = N.cells[last].weg,
    vor = zaehltW(N, lw) ? [lw] : [];
  const W = Object.keys(N.level.wege).filter(w => zaehltW(N, w));
  const geht = ws => !!route(N, f, last, vor.concat(ws), null, st, true);
  const out = [];
  for (const w of W) {
    if (w === lw || !geht([w])) continue;
    if (N.level.wege[w].art === "piste") {
      const n0 = out.length;
      for (const w2 of W) if (w2 !== w && geht([w, w2])) out.push([w, w2]);
      /* direkt nach der Piste der Ausflug (Kartenrand): die Piste allein */
      if (out.length === n0) out.push([w]);
    } else out.push([w]);
  }
  return out.map(ws => ({ ws, key: ws.join("|"), text: ws.map(w => wegName(N, w)).join(" · ") }));
}
export function waehle(N, g, i, key) {
  const s = g.S[i];
  if (!s.man || s.done) return { err: "Hier gibt es nichts zu wählen." };
  const o = optionen(N, g, i).find(x => x.key === key);
  if (!o) return { err: "Diese Strecke geht von hier aus nicht." };
  return verlaengere(N, g, i, o.ws) ? { ok: true, text: o.text } : { err: "Diese Strecke geht von hier aus nicht." };
}
/* letzte Wahl zurücknehmen, solange das Flugzeug noch nicht dort ist */
export function waehleZurueck(N, g, i) {
  const s = g.S[i];
  const from = s.ext && s.ext[s.ext.length - 1];
  if (!s.man || from == null || s.k >= from) return { err: "Diese Strecke fliegt das Flugzeug schon." };
  s.r = s.r.slice(0, from);
  s.ext.pop();
  return { ok: true };
}
export const geplant = (N, g, i) => routeText(N, g.S[i].r.slice(g.S[i].k));
/* Schlepper: wie viele sind an einem Flughafen frei? (Flugzeuge im Schleppmodus, die diese Runde fahren) */
function flughafen(N, g, i) {
  const s = g.S[i];
  return N.cells[s.r[s.k]].fh || (s.r[s.k + 1] != null && N.cells[s.r[s.k + 1]].fh) || null;
}

/* ---------- Eine Runde ----------
   plan[i] = Tempo (selbst gesteuert) oder null (fliegt selbst). */
export function step(N, g0, plan) {
  const g = clone(g0),
    L = N.level,
    n = g.S.length,
    ev = [],
    moves = g.S.map(() => []);
  aktivieren(N, g);
  const self = [],
    v = [],
    m0 = [];
  for (let i = 0; i < n; i++) {
    const al = allowed(N, g, i),
      p = plan[i];
    m0[i] = modus(N, g, i);
    self[i] = p != null;
    if (g.S[i].loop > 0 || !g.S[i].aktiv || g.S[i].done) v[i] = al[0];
    else if (p == null) v[i] = fahrer(N, g, i);
    else v[i] = al.includes(p) ? p : al.reduce((b, x) => (Math.abs(x - p) < Math.abs(b - p) ? x : b), al[0]);
  }
  /* Schlepper verteilen */
  const order = [...Array(n).keys()].sort((a, b) => (self[b] ? 1 : 0) - (self[a] ? 1 : 0) || a - b);
  const frei = {};
  for (const [k, f] of Object.entries(N.fhs)) frei[k] = f.schlepper == null ? 2 : f.schlepper;
  for (const i of order) {
    if (m0[i] !== "schlepp" || v[i] === 0) continue;
    const fh = flughafen(N, g, i),
      need = typOf(N, i).schlepper || 1;
    if (fh == null || frei[fh] == null) continue;
    if (frei[fh] >= need) frei[fh] -= need;
    else {
      v[i] = 0;
      ev.push({ type: "schlepper", i, fh, need });
    }
  }
  const moved = new Array(n).fill(0),
    stop = new Array(n).fill(false);
  const maxT = Math.max(0, ...v.map(x => x / 10));
  for (let tick = 1; tick <= maxT; tick++) {
    for (const i of order) {
      const s = g.S[i];
      if (stop[i] || v[i] / 10 < tick || s.done || !s.aktiv || s.loop > 0) continue;
      if (s.f < STRICH - 1) {
        s.f++;
        moved[i]++;
        continue;
      }
      const nx = s.r[s.k + 1];
      if (nx == null) {
        stop[i] = true;
        /* in der Luft am Ende der gewählten Strecken: kreisen, bis die nächste Strecke gewählt ist */
        if (s.ph === "L" && !amZiel(N, s, L.flugzeuge[i]) && !N.cells[s.r[s.k]].piste) {
          s.loop = SCHLAUFE;
          s.neu = true;
          ev.push({ type: "schlaufe", i, why: "route" });
        }
        continue;
      }
      const rest = v[i] / 10 - moved[i];
      const d = darf(N, g, i, nx, v[i], rest, self[i], m0[i]);
      if (d.crash) return { crash: { a: i, b: d.j, cell: nx, tick }, g: g0, ev, moves };
      if (d.zurueck) {
        const p0 = s.r.findIndex(c => N.cells[c].piste && N.cells[c].weg === N.cells[s.r[s.k]].weg);
        s.k = p0;
        s.f = 0;
        s.v = 0;
        v[i] = 0;
        stop[i] = true;
        moves[i].push(s.r[s.k]);
        ev.push({ type: "zurueck", i });
        continue;
      }
      if (d.loop) {
        s.loop = SCHLAUFE;
        s.neu = true;
        stop[i] = true;
        ev.push({ type: "schlaufe", i, why: d.why, j: d.j });
        continue;
      }
      if (d.stop) {
        stop[i] = true;
        if (self[i] || d.why === "startfreigabe") {
          if (!ev.some(e => e.type === "halt" && e.i === i)) ev.push({ type: "halt", i, why: d.why, j: d.j });
        }
        continue;
      }
      /* ins nächste Feld */
      const war = s.ph;
      s.k++;
      s.f = 0;
      moved[i]++;
      moves[i].push(s.r[s.k]);
      if (d.ph !== war) {
        s.ph = d.ph;
        if (war === "B" && d.ph === "L") ev.push({ type: "abheben", i });
        if (war === "L" && d.ph === "A") {
          ev.push({ type: "landung", i, v: v[i] });
          s.frei.l = false;
        }
      }
      if (war === "B" && N.cells[s.r[s.k]].piste && !N.cells[s.r[s.k - 1]].piste) s.frei.s = false;
      const f = L.flugzeuge[i],
        c = N.cells[s.r[s.k]];
      if (c.station && (f.halte || [])[s.h] === c.station) {
        s.h++;
        if (c.sprung) {
          s.loop = SPRUNG;
          s.neu = true;
          s.sprung = true;
          stop[i] = true;
          ev.push({ type: "sprung", i, at: c.station });
        } else ev.push({ type: "aufgabe", i, at: c.station });
      }
    }
  }
  /* Rundenende */
  g.round++;
  for (let i = 0; i < n; i++) {
    const s = g.S[i],
      t = typOf(N, i);
    if (s.done || !s.aktiv) continue;
    if (s.loop > 0) {
      if (s.neu) s.neu = false;
      else s.loop--;
      if (s.loop === 0) {
        s.sprung = false;
        const c = s.r[s.k];
        if (wer(N, g, c, i, N.cells[c].spur === 2 ? richtung(N, s) : 0) >= 0) s.loop = 1;
      }
      s.v = v[i];
      continue;
    }
    const mm = modus(N, g, i);
    if (s.ph === "L") s.v = Math.max(v[i], N.cells[s.r[s.k]].platz ? 0 : t.vmin);
    else if (m0[i] === "ausrollen") s.v = v[i];
    else s.v = stop[i] ? Math.min(v[i], moved[i] * 10) : v[i];
    /* Landung: nach dem Aufsetzen wird jede Runde um 100 gebremst – die Runde mit dem Aufsetzen zählt mit */
    if (s.ph === "A" && N.cells[s.r[s.k]].piste && m0[i] === "luft") s.v = v[i];
    if (s.ph === "A" && N.cells[s.r[s.k]].platz) s.v = 0;
    /* Abheben am Rundenende */
    if (s.ph === "B" && N.cells[s.r[s.k]].piste && t.lift && s.v >= t.lift) {
      s.ph = "L";
      ev.push({ type: "abheben", i });
    }
    if (s.ph === "L" && N.cells[s.r[s.k]].luft && s.v < t.vmin) s.v = t.vmin;
    /* Schlepper hängt ab oder an: Tempo wieder 0 */
    if ((m0[i] === "schlepp") !== (mm === "schlepp")) s.v = 0;
    const f = L.flugzeuge[i];
    if (s.k === s.r.length - 1 && amZiel(N, s, f)) {
      s.done = true;
      s.arr = g.round;
      ev.push({ type: "ziel", i, round: g.round });
    }
  }
  if (g.P) reisendeRunde(N, g, ev);
  /* Störungen: 3 Minuten vorher ansagen, beim Beginn melden */
  for (const st of N.stoer || [])
    if (st.art !== "verspaetung" && (g.round === st.von - ANGEKUENDIGT || g.round === st.von)) ev.push({ type: "ansage", st, jetzt: g.round === st.von });
  return { g, ev, moves };
}
export function fertig(N, g) {
  return g.S.every(s => s.done);
}
/* Vorschau: wie weit fährt das Flugzeug in dieser Runde (Felder mit Strich), ohne die anderen */
export function spur(N, g, i, v) {
  const s = g.S[i];
  if (s.done || !s.aktiv || s.loop > 0) return [];
  const out = [];
  let k = s.k,
    f = s.f;
  for (let x = 0; x < v / 10; x++) {
    if (f < STRICH - 1) f++;
    else {
      if (s.r[k + 1] == null) break;
      const p = probe(N, { ...g, S: g.S.map((y, j) => (j === i ? { ...y, k, f } : y)) }, i, 10);
      if (!p.ok && !p.loop) break;
      if (!p.ok && p.loop) break;
      k++;
      f = 0;
    }
    out.push([s.r[k], f]);
  }
  return out;
}
/* Sterne: je Flugzeug bis zur Wunschzeit */
export function stars(N, g) {
  let n = 0;
  N.level.flugzeuge.forEach((f, i) => {
    const s = g.S[i];
    if (s.done && s.arr <= f.wunsch) n++;
  });
  /* Reisende: ein Stern mehr, wenn alle angekommen sind */
  const R = N.level.reisende || [];
  if (R.length && g.P && g.P.every(q => q.done)) n++;
  return { n, max: N.level.flugzeuge.length + (R.length ? 1 : 0) };
}

/* ---------- Tower-Meister (für Musterlösung und Wunschzeiten) ----------
   Jede Piste hat höchstens ein Flugzeug mit Freigabe, das sie noch nicht verlassen hat.
   Die Freigabe bekommt, wer zuerst an der Piste ist (Landungen mit Bonus P.land). */
function eta(N, g, i) {
  const s = g.S[i],
    t = typOf(N, i);
  let d = 0;
  for (let x = s.k + 1; x < s.r.length; x++) {
    d++;
    if (N.cells[s.r[x]].piste) break;
  }
  const vv = s.ph === "L" ? Math.max(s.v, 100) / 100 : Math.max(s.v, 20) / 10 / STRICH;
  return (s.aktiv ? 0 : Math.max(0, (N.level.flugzeuge[i].ab || 0) - g.round)) + d / Math.max(0.1, vv) + (s.loop || 0) + (s.ph === "B" ? 0 : 0) + (t.platz ? 0 : 0);
}
/* Steht vor dem Flugzeug (auf seinem Weg bis zur Piste) ein anderes am Boden? Dann bekommt es noch keine Startfreigabe. */
function vorne(N, g, i) {
  const s = g.S[i];
  let x = s.k + 1;
  const vor = new Set();
  while (x < s.r.length && !N.cells[s.r[x]].piste) vor.add(s.r[x++]);
  return g.S.some((o, j) => j !== i && !o.done && o.aktiv && o.ph !== "L" && vor.has(o.r[o.k]));
}
/* Steht auf dem Rollweg, über den ein landendes Flugzeug die Piste verlässt, jemand, der zur Piste will? */
function ausgangBesetzt(N, g, i) {
  const s = g.S[i];
  let x = s.k;
  while (x < s.r.length && !N.cells[s.r[x]].piste) x++;
  while (x < s.r.length && N.cells[s.r[x]].piste) x++;
  const w = x < s.r.length ? N.cells[s.r[x]].weg : null;
  if (!w || N.level.wege[w].art !== "rollweg") return false;
  return g.S.some((o, j) => j !== i && !o.done && o.aktiv && o.ph === "B" && N.cells[o.r[o.k]].weg === w);
}
export function meister(N, g, P = {}) {
  P = { land: 2, frueh: 99, ...P };
  const acts = [];
  const halter = {},
    weg = new Set();
  /* Landefreigabe zurücknehmen, wenn auf dem Rollweg hinaus jemand zur Piste will (sonst warten beide ewig) */
  g.S.forEach((s, i) => {
    if (s.done || N.cells[s.r[s.k]].piste) return;
    const a = s.frei.l && s.ph === "L" && ausgangBesetzt(N, g, i) ? "l" : s.frei.s && s.ph === "B" && vorne(N, g, i) ? "s" : null;
    if (a) {
      acts.push([i, a]);
      weg.add(i);
    }
  });
  g.S.forEach((s, i) => {
    if (s.done || weg.has(i)) return;
    const p = naechstePiste(N, g, i);
    const auf = N.cells[s.r[s.k]].piste;
    if (auf) {
      halter[N.cells[s.r[s.k]].weg] = i;
      return;
    }
    if (p && (s.frei.s || s.frei.l)) halter[p] = i;
  });
  const kand = {};
  g.S.forEach((s, i) => {
    if (s.done) return;
    const b = braucht(N, g, i);
    if (!b || s.frei[b.art] || pisteZu(N, g, b.piste)) return;
    const e = eta(N, g, i) - (b.art === "l" ? P.land : 0);
    if (e > P.frueh) return;
    if (b.art === "l" && ausgangBesetzt(N, g, i)) return;
    if (b.art === "s" && vorne(N, g, i)) return;
    (kand[b.piste] = kand[b.piste] || []).push({ i, e, art: b.art });
  });
  for (const [p, list] of Object.entries(kand)) {
    if (halter[p] != null) continue;
    list.sort((a, b) => a.e - b.e || a.i - b.i);
    const best = list[0];
    acts.push([best.i, best.art]);
  }
  return acts;
}
export function meisterRunde(N, g, P) {
  const y = clone(g);
  const acts = meister(N, y, P);
  for (const [i, a] of acts) freigabe(N, y, i, a);
  const res = step(N, y, y.S.map(() => null));
  return { res, acts };
}
function kombis(N) {
  const lists = N.alts.map(a => a.map((_, k) => k));
  let out = [[]];
  for (const l of lists) {
    const nx = [];
    for (const o of out) for (const k of l) nx.push(o.concat(k));
    out = nx;
    if (out.length > 81) return null;
  }
  return out;
}
/* Ein Durchgang mit dem Tower-Meister: feste Routen rk (Nummer pro Flugzeug), Parameter P */
function probelauf(N, rk, P, maxR) {
  let g = newGame(N);
  const replay = [];
  const r0 = [];
  rk.forEach((a, i) => a && setRoute(N, g, i, a).ok && r0.push([i, "r", a]));
  for (let r = 0; r < maxR && !fertig(N, g); r++) {
    const { res, acts } = meisterRunde(N, g, P);
    if (res.crash) return null;
    replay.push({ acts: (r === 0 ? r0 : []).concat(acts) });
    g = res.g;
  }
  if (!fertig(N, g)) return null;
  const arr = g.S.map(s => s.arr);
  /* Reisende, die nicht ankommen, zählen wie eine grosse Verspätung */
  const fehlt = g.P ? g.P.filter(q => !q.done).length : 0;
  const score = arr.reduce((a, x) => a + x, 0) + Math.max(...arr) * 2 + fehlt * 60;
  return { score, arr, replay, P, rk };
}
export function loese(N, opts = {}) {
  const maxR = opts.maxR || 200;
  let best = null;
  const params = [];
  for (const land of [0, 2, 5, 9]) for (const frueh of [99, 6, 3]) params.push({ land, frueh });
  const probe = rk => {
    for (const P of params) {
      const r = probelauf(N, rk, P, maxR);
      if (r && (!best || r.score < best.score)) best = r;
    }
  };
  const alle = kombis(N);
  if (alle) for (const rk of alle) probe(rk);
  else {
    /* viele Flugzeuge: Route für Route verbessern (zwei Durchgänge) */
    probe(N.alts.map(() => 0));
    for (let pass = 0; pass < 2; pass++)
      N.alts.forEach((alts, i) => {
        for (let a = 0; a < alts.length; a++) {
          const rk = (best ? best.rk : N.alts.map(() => 0)).slice();
          if (rk[i] === a) continue;
          rk[i] = a;
          probe(rk);
        }
      });
  }
  return best;
}
export function tue(N, g, act) {
  const [i, a, k] = act;
  if (a === "r") return setRoute(N, g, +i, k);
  if (a === "t") return tippeRoute(N, g, +i, k);
  if (a === "n") return waehle(N, g, +i, k);
  if (a === "u") return waehleZurueck(N, g, +i);
  if (a === "w") return warteschlaufe(N, g, +i);
  return freigabe(N, g, +i, a);
}
export function nachspielen(N, replay) {
  let g = newGame(N);
  for (const [r, st] of replay.entries()) {
    for (const a of st.acts) {
      const x = tue(N, g, a);
      if (x.err) return { error: `Runde ${r + 1}: ${x.err}` };
    }
    const res = step(N, g, g.S.map(() => null));
    if (res.crash) return { error: "Zusammenstoss in Runde " + (r + 1) };
    g = res.g;
  }
  if (!fertig(N, g)) return { error: "nicht alle angekommen" };
  return { arr: g.S.map(s => s.arr) };
}
/* Wie schnell schafft es ein Flugzeug allein (ohne die anderen, Freigaben sofort)? */
export function allein(N, i) {
  const L = N.level;
  const L1 = { ...L, flugzeuge: [L.flugzeuge[i]] };
  const N1 = build(L1);
  let g = newGame(N1);
  for (let r = 0; r < 300 && !fertig(N1, g); r++) {
    const b = braucht(N1, g, 0);
    if (b && !g.S[0].frei[b.art]) freigabe(N1, g, 0, b.art);
    const res = step(N1, g, [null]);
    g = res.g;
  }
  return g.S[0].done ? g.S[0].arr : null;
}
