// Spielregeln: Landschaft bauen, Vorschläge pro Feld. Ohne Bildschirm, damit prüfbar.
import { ARTEN, NETZE, WELTEN, SONDER, ORTE, netz, istNetz, netze, laeufe, kreuzen } from "./teile.js";
export const DIRS = {
  6: [
    [1, 0],
    [0, 1],
    [-1, 1],
    [-1, 0],
    [0, -1],
    [1, -1]
  ],
  4: [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1]
  ]
};
export const key = (q, r) => q + "," + r;
export const mitte = (n, q, r) => (n === 6 ? [150 * (q + r / 2), 150 * Math.sin(Math.PI / 3) * r] : [150 * q, 150 * r]);
export function feldBei(n, x, y) {
  if (n === 4) return [Math.round(x / 150), Math.round(y / 150)];
  const r = y / (150 * Math.sin(Math.PI / 3)),
    q = x / 150 - r / 2,
    s = -q - r;
  let a = Math.round(q),
    b = Math.round(r);
  const c = Math.round(s);
  const da = Math.abs(a - q),
    db = Math.abs(b - r),
    dc = Math.abs(c - s);
  if (da > db && da > dc) a = -b - c;
  else if (db > dc) b = -a - c;
  return [a, b];
}
export function zufall(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const kante = (n, t, rot, i) => t.e[(((i - rot) % n) + n) % n];
export function plaetze(S) {
  if (S.form === "strecke") {
    const Q = Object.values(S.teile).map(p => p.q),
      o = [];
    for (let q = Math.min(...Q) - 1; q <= Math.max(...Q) + 1; q++) if (!S.teile[key(q, 0)]) o.push([q, 0]);
    return o;
  }
  const out = new Map();
  for (const p of Object.values(S.teile))
    for (const [a, b] of DIRS[S.n]) {
      const k = key(p.q + a, p.r + b);
      if (!S.teile[k]) out.set(k, [p.q + a, p.r + b]);
    }
  return [...out.values()];
}

// form: "waben", "kachel" oder "strecke" (Normal: Abschnitte in einer Reihe, r ist immer 0)
export const formVon = S => (S.form === "strecke" ? "strecke" : S.n === 6 ? "waben" : "kachel");
export function neu(form, art = "q") {
  if (form !== "strecke") return neueWelt(form === "waben" ? 6 : 4);
  const S = { form, ...neueWelt(4) };
  S.teile["0,0"].t.e = [art, "d", art, "w"];
  return S;
}
// Netz, das auf der Strecke von links nach rechts läuft (S, G, F, W, P oder L)
export function streckenNetz(S) {
  const p = Object.values(S.teile)[0];
  return [0, 2, 1, 3].map(i => netz(kante(4, p.t, p.rot, i))).find(Boolean);
}
// Piste und Luftstrasse zählen auf der Strecke als derselbe Weg
export const luft = z => (z === "P" ? "L" : z);
// Auf der Strecke geht jedes Teil von links nach rechts: links und rechts ein Weg, oben und unten nur Landschaft
const reihum = (S, e) =>
  S.form !== "strecke" || (!!netz(e[0]) && luft(netz(e[0])) === luft(netz(e[2])) && !istNetz(e[1]) && !istNetz(e[3]));
// Sonderteile, die auf der Strecke Sinn ergeben: durchgehend, mit anderer Breite oder einem Hindernis
export const aufStrecke = x =>
  x !== "kreisel" &&
  x !== "gate" &&
  SONDER[x].std.some(k => [k, ...SONDER[x].std].some(j => netz(k) && netz(j) && SONDER[x].ok(netze([k, "m", j, "m"]), [k, "m", j, "m"])));
// Was beim Neuaufstellen gleich bleibt. frist: Ankunft, ab: Startzeit, wo: genauer Ort, was: h holen oder b bringen, bis: Zeit am Halt
export const JE_HALT = ["wo", "was", "bis"];
export const behalte = x => {
  const o = { nr: x.nr, name: x.name, farbe: x.farbe };
  for (const f of ["frist", "ab", "text", "linie", "bild", ...JE_HALT]) if (x[f]) o[f] = x[f];
  if (x.nach !== undefined) o.nach = x.nach; // wartet, bis diese Nummer angekommen ist
  return o;
};
// Alle Abschnitte ab q um d verschieben, samt Start und Ziel der Leute und Fahrzeuge
export function verschiebe(S, ab, d) {
  const um = k => {
      const [q, r] = k.split(",").map(Number);
      return key(q >= ab ? q + d : q, r);
    },
    T = {};
  for (const [k, p] of Object.entries(S.teile)) {
    T[um(k)] = p;
    if (p.q >= ab) p.q += d;
  }
  S.teile = T;
  for (const x of [...(S.fz || []), ...(S.leute || [])]) {
    x.von = um(x.von);
    x.zu = um(x.zu);
    if (x.via) x.via = x.via.map(um);
    for (const f of JE_HALT) if (x[f]) x[f] = Object.fromEntries(Object.entries(x[f]).map(([k, n]) => [um(k), n]));
  }
}
// Lücke bei q schliessen, wenn links und rechts zusammenpassen. Liefert true, wenn sie weg ist
export function schliesse(S, q) {
  const a = S.teile[key(q - 1, 0)],
    b = S.teile[key(q + 1, 0)];
  if (S.teile[key(q, 0)] || !a || !b) return false;
  const x = kante(4, a.t, a.rot, 0),
    y = kante(4, b.t, b.rot, 2);
  if (x !== y && (istNetz(x) || istNetz(y))) return false;
  verschiebe(S, q + 1, -1);
  return true;
}
export function neueWelt(n) {
  return { n, teile: { "0,0": { q: 0, r: 0, rot: 0, t: { e: n === 6 ? ["q", "d", "d", "q", "w", "w"] : ["q", "d", "q", "w"], s: 5 } } } };
}
// Was die Nachbarn an den Kanten eines Feldes verlangen (null = frei)
export const nachbarn = (S, q, r) =>
  DIRS[S.n].map(([a, b], i) => {
    const p = S.teile[key(q + a, r + b)];
    return p ? kante(S.n, p.t, p.rot, i + S.n / 2) : null;
  });
const abstand = (n, a, b) => {
  const d = Math.abs(a - b) % n;
  return Math.min(d, n - d);
};
// Wie unschön wäre die Zeichnung? 0 = sauber. Was die Nachbarn erzwingen, zählt bei allen gleich, darum bleibt immer etwas übrig.
function unschoen(e, N) {
  const n = e.length,
    Z = Object.keys(N).filter(z => z !== "L");
  let u = Math.max(0, Z.length - 2) * 3;
  for (const z of [...Z, ...(N.L ? ["L"] : [])]) {
    const { weg, fl } = N[z];
    if (n === 6 && weg.length > 1) for (const i of weg) if (weg.every(j => j === i || abstand(6, i, j) === 1)) u += 2;
    if (fl.length) {
      const l = laeufe(e, fl);
      u += (l.length - 1) * 2;
      if (weg.length > 1) u += weg.length - 1;
    }
    if (Z.length > 1 && z !== "L" && weg.length === 1 && !fl.length) u += 1;
    if (z === "G" && weg.length > 4) u += 2;
    if (z === "P") {
      const p = weg.filter(i => e[i] === "p");
      if (p.length > 2 || (p.length === 2 && abstand(n, p[0], p[1]) !== n / 2)) u += 3;
      if (p.length && fl.length) u += 2;
      if (p.length === 1 && weg.length > 2) u += 1;
      if (p.length === 2 && weg.length > 3) u += 1;
      if (p.length === 1) for (const r of weg) if (e[r] === "r" && abstand(n, r, p[0]) === n / 2) u += 1;
    }
    if (weg.length > 1 && z === "S" && weg.filter(i => "ab".includes(e[i])).length > 2) u += 1;
  }
  if (N.W && N.P) u += 4;
  if (N.W && N.S && N.S.weg.some(i => e[i] === "a") && kreuzen(N.S, N.W)) u += 8; // kein Fussweg über die Autostrasse
  for (let i = 0; i < Z.length; i++)
    for (let j = i + 1; j < Z.length; j++) {
      const A = N[Z[i]],
        B = N[Z[j]],
        paar = Z[i] + Z[j];
      if (kreuzen(A, B)) {
        if (/P/.test(paar) && !/S/.test(paar)) u += 2;
        if (/P/.test(paar) && !["p", "r"].includes(e[N.P.weg[0]])) u += 1;
        continue;
      }
      const a = [...A.weg, ...A.fl],
        b = [...B.weg, ...B.fl];
      let w = 0,
        v = null;
      for (let k = 0; k < n; k++) {
        const x = a.includes(k) ? 1 : b.includes(k) ? 2 : 0;
        if (x) {
          if (v && x !== v) w++;
          v = x;
        }
      }
      if (
        w >= 3 ||
        a.length > 3 ||
        b.length > 3 ||
        A.weg.length > 2 ||
        B.weg.length > 2 ||
        (A.gerade && B.weg.length > 1) ||
        (B.gerade && A.weg.length > 1)
      )
        u += 2;
      const breit = X => X.weg.some(k => ARTEN[e[k]].w > 65);
      if (breit(A) || breit(B)) u += 1;
      if (A.gerade || B.gerade) u += 1;
    }
  return u;
}
const hash = t => {
  let h = 7;
  for (const c of t) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
};
const dreh = (e, k) => e.map((_, i) => e[(i - k + e.length * 2) % e.length]);
// Alle Drehungen eines Teils, die an diesem Platz passen (weich: Landschaft darf wechseln)
export function drehungen(S, q, r, t, weich) {
  const fix = nachbarn(S, q, r),
    rots = [],
    da = new Set();
  for (let i = 0; i < S.n; i++) {
    const e = fix.map((_, k) => kante(S.n, t, i, k));
    if (!reihum(S, e)) continue;
    if (!e.every((x, k) => !fix[k] || x === fix[k] || (weich && !istNetz(x) && !istNetz(fix[k])))) continue;
    const j = e.join("");
    if (da.has(j) && !(t.x && (SONDER[t.x]?.seite || t.x === "wl" || t.x === "wr"))) continue;
    da.add(j);
    rots.push(i);
  }
  return rots;
}
// wunsch: { arten: Set, welt: "" | id, form: "", x: "" | Sonderteil, ort: bool }  →  { liste: [{ t, rots }], weich }
export function vorschlaege(S, q, r, wunsch) {
  const eng = suche(S, q, r, wunsch, false);
  return eng.length || ![...wunsch.arten].some(k => !istNetz(k))
    ? { liste: eng, weich: false }
    : { liste: suche(S, q, r, wunsch, true), weich: true };
}
const KOSTEN = { gerade: 0, kurve: 0.5, abzweig: 2, kreuzung: 2.6, ende: 2.8, muendung: 0.7, flaeche: 0.3 };
function suche(S, q, r, wunsch, weich) {
  const n = S.n,
    fix = nachbarn(S, q, r),
    W = wunsch.arten,
    welt = WELTEN.find(w => w.id === wunsch.welt),
    so = SONDER[wunsch.x];
  const wl = [...W].filter(istNetz),
    wf = [...W].filter(k => !istNetz(k));
  const fest = [...new Set(fix.filter(k => k && istNetz(k)))],
    zNetze = so
      ? [...new Set(so.std.map(netz))]
      : welt
        ? S.form === "strecke" && welt.id === "fuss" && fest.some(k => netz(k) === "S") && !W.has("n")
          ? ["S"] // zu Fuss auf der Strecke heisst: auf dem Trottoir
          : welt.netze
        : [];
  // Welche Kantenarten dürfen an freien Kanten vorkommen?
  const abc = new Set(wl);
  const ergaenze = (netzListe, std) => {
    for (const z of netzListe)
      if (![...wl].some(k => netz(k) === z)) {
        const f = fest.filter(k => netz(k) === z);
        (f.length ? f : std.filter(k => netz(k) === z)).forEach(k => abc.add(k));
      }
  };
  if (so) {
    ergaenze([...new Set(so.std.map(netz))], so.std);
    if (!wl.length) so.std.forEach(k => abc.size < 4 && abc.add(k));
  } else if (zNetze.length)
    ergaenze(
      zNetze,
      zNetze.flatMap(z => NETZE[z].std)
    );
  for (const k of fest) if (abc.size < 5) abc.add(k);
  const gewollt = new Set([...wl, ...abc].map(netz));
  if (!wl.length && !zNetze.length && !so && !wf.length && !fest.length) for (const k of "qgf") abc.add(k);
  if (abc.has("p") && !so) abc.add("r");
  // Auf der Strecke geht es um die Breite: alle Arten desselben Wegs anbieten
  if (S.form === "strecke" && !wl.length && !so)
    for (const z of fest.length ? new Set(fest.map(netz)) : zNetze)
      for (const k in ARTEN) if (netz(k) === z && !ARTEN[k].flaeche) abc.add(k);
  const erlaubt = [null, ...abc],
    roh = [],
    e = Array(n).fill(null);
  const pruef = () => {
    for (const k of wl) if (!e.includes(k)) return;
    const voll = e.map(k => k || "m"),
      N = netze(voll);
    if (zNetze.length && !zNetze.some(z => N[z])) return;
    if (so && !so.ok(N, voll)) return;
    if (!reihum(S, voll)) return;
    const da = Object.keys(N);
    // nichts Unnötiges: Netze, die weder verlangt noch gewünscht sind, höchstens eines
    const extra = da.filter(z => !gewollt.has(z)).length;
    if (extra > 1) return;
    if (wunsch.form) {
      const z = zNetze.length ? zNetze : [...new Set(wl.map(netz))];
      if (!(z.length ? z : da).some(k => N[k] && N[k].form === wunsch.form)) return;
    }
    let p = extra * 3;
    for (const z of da) {
      p += KOSTEN[N[z].form] + N[z].weg.length * 0.05 + (N[z].fl.length ? Math.abs(N[z].fl.length - n / 2) * 0.2 : 0);
      if (!fest.some(k => netz(k) === z) && !wl.some(k => netz(k) === z) && !zNetze.includes(z)) p += 0.4;
    }
    // Wechsel der Strassenart nur, wenn verlangt
    p += Math.max(0, new Set(e.filter(Boolean)).size - da.length) * 0.6;
    roh.push([[...e], unschoen(voll, N), p]);
  };
  const geh = i => {
    if (i === n) return pruef();
    if (fix[i]) {
      e[i] = istNetz(fix[i]) ? fix[i] : null;
      return geh(i + 1);
    }
    for (const k of S.form === "strecke" && i % 2 ? [null] : erlaubt) {
      e[i] = k;
      geh(i + 1);
    }
  };
  geh(0);
  if (!roh.length) return [];
  const min = roh.reduce((m, x) => Math.min(m, x[1]), 99),
    gruppen = new Map(),
    zahl = k => fix.filter(x => x === k).length;
  const flaeche = [...new Set([...fix.filter(k => k && !istNetz(k)), ..."mwd"])].sort((a, b) => zahl(b) - zahl(a));
  const wegNamen = wunsch.ort
    ? new Set(
        Object.values(S.teile)
          .filter(z => !(z.q === q && z.r === r))
          .map(z => z.t.a && z.t.a.name)
      )
    : null;
  for (const [l, u, p] of roh) {
    if (u > min) continue;
    const basis = l.map((x, i) => x || (!weich && fix[i] && !istNetz(fix[i]) ? fix[i] : null)),
      offen = basis.flatMap((x, i) => (x ? [] : [i])),
      muster = [];
    if (wf.length > 1 && offen.length > 1) {
      const fehlt = wf.filter(k => !basis.includes(k)),
        M = (fehlt.length > 1 ? fehlt : wf).slice(0, 4);
      const perm = a => (a.length < 2 ? [a] : a.flatMap((x, i) => perm([...a.slice(0, i), ...a.slice(i + 1)]).map(z => [x, ...z])));
      for (const m of perm(M))
        for (let v = 0; v < (n === 6 ? 2 : 1); v++)
          muster.push([offen.map((_, j) => m[Math.min(m.length - 1, Math.floor(((j + v * 0.5) * m.length) / offen.length))]), 0]);
    }
    const F = wf.length ? wf : flaeche;
    for (const k of offen.length ? F : ["m"]) muster.push([offen.map(() => k), F.indexOf(k) * 0.8]);
    for (const [m, c] of muster) {
      const w = [...basis];
      offen.forEach((i, j) => (w[i] = m[j]));
      if (wf.some(k => !w.includes(k))) continue;
      const N = netze(w);
      let a = null;
      if (wunsch.ort) {
        const z =
          [...new Set([...wl.map(netz), ...zNetze, "G", "F", "P", "S", "L"])].find(x => N[x]) || [..."dtiwum"].find(x => w.includes(x));
        if (!z) continue;
        a = { k: z, name: ORTE[z].find(x => !wegNamen.has(x)) || ORTE[z][0] };
      }
      let kan = null,
        rot = 0;
      for (let i = 0; i < n; i++) {
        const d = dreh(w, -i).join("");
        if (kan === null || d < kan) {
          kan = d;
          rot = i;
        }
      }
      // Weiche auf der Kachel: gleiche Kanten, aber rechts oder links
      const varianten = so ? [wunsch.x] : N.G && N.G.weg.length === 3 && n === 4 ? ["wr", "wl"] : [""];
      for (const x of varianten) {
        const g = gruppen.get(kan + x) || {
          t: { e: [...kan], s: hash(kan + x + q + "," + r), ...(x ? { x } : {}), ...(a ? { a } : {}) },
          p: 1e9,
          rot
        };
        if (p + c < g.p) {
          g.p = p + c;
          g.rot = rot;
        }
        gruppen.set(kan + x, g);
      }
    }
  }
  return [...gruppen.values()]
    .sort((a, b) => a.p - b.p)
    .map(g => {
      const R = drehungen(S, q, r, g.t, weich);
      return { t: g.t, rots: [g.rot, ...R.filter(z => z !== g.rot)] };
    });
}
// orte: eigene Namen (mehrere im gleichen Haus), bleiben beim Austauschen des Teils
export const setze = (S, q, r, t, rot) => {
  const { orte, ev, stop, bild } = S.teile[key(q, r)] || {};
  S.teile[key(q, r)] = {
    q,
    r,
    rot,
    t,
    ...(orte ? { orte } : {}),
    ...(ev ? { ev } : {}),
    ...(stop ? { stop } : {}),
    ...(bild ? { bild } : {})
  };
};
export const orte = p => p?.orte || (p?.ort ? [p.ort] : p?.t.a ? [p.t.a.name] : []); // p.ort: Karten aus der Testdatei vom 30.12.
// Sonderteile, die auf ein gelegtes Stück passen, ohne dass sich seine Kanten ändern: Hindernisse, Haltestelle, Zebrastreifen …
export function zusaetze(S, p) {
  if (p.t.x && !SONDER[p.t.x]) return []; // Weichen auf der Kachel
  const e = p.t.e,
    N = netze(e),
    o = [{ x: "", rots: [] }];
  for (const x in SONDER) if ((S.form !== "strecke" || aufStrecke(x)) && SONDER[x].ok(N, e)) o.push({ x, rots: [] });
  if (o.length < 2) return [];
  return o
    .map(({ x }) => {
      const t = { e, s: p.t.s, ...(p.t.a ? { a: p.t.a } : {}), ...(x ? { x } : {}) },
        r = drehungen(S, p.q, p.r, t);
      return { t, rots: r.includes(p.rot) ? [p.rot, ...r.filter(z => z !== p.rot)] : r, n: x ? SONDER[x].n : "ohne" };
    })
    .filter(g => g.rots.length);
}
