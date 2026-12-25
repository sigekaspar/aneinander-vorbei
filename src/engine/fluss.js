/* «Im Fluss» (Test in Hafenbach, 25.12.2026): reine Logik ohne Zeichnen. Benutzt von src/modes/welt-fluss.js und test/fluss.test.mjs.
   - Auftragsbrett: Sendungen mit mehreren Etappen (Schiff → Lastwagen → Zug …). Wer frei ist, nimmt die nächste Etappe.
   - Fahren lassen: Die Uhr läuft von selbst, jedes Fahrzeug hält sein Wunschtempo (bremsen() rechnet das Tempo der nächsten Runde).
   - Überraschungskarten: Sturm, Tsunami, Bermudadreieck, Gesunken.
   - Stadt: Bausteine verdienen und damit leere Kacheln bebauen.
   Der ganze Stand liegt in F (nur Zahlen, Texte, Listen), damit Speichern, «Runde zurück» und Mehrspieler ihn als JSON weitergeben können.
   Leveltext (nur in Welten mit «fluss: ja»):
     netzort: Hafen | schiff | N 13 3 | S 13 2        Anlegestelle: Kachel je nach Seite, von der man kommt (mehrere Gleise mit Komma)
     netzort: Meer | schiff | rand S 17 8             Kartenrand
     sendung: 🍌 | Bananen | schiff: Meer → Hafen, lastwagen: Hafen → Bäckerei | Text */
import * as E from "./welt.js";
import { auftragLogik } from "./auftrag.js";
const { TILE, bodyAt, allowed, simulate, netzRoute, routeFrom, VT } = E;
const { retarget } = auftragLogik(E);

export const OFFEN_MAX = 5;
export const TEMPI = [6, 4.5, 3, 2, 1.3];
/* Wie lange eine Etappe etwa dauern darf (Minuten), nach Fahrzeug */
const DAUER = { schiff: 45, zug: 25, flugzeug: 22, lastwagen: 30, auto: 25, velo: 40 };
export const ART_NAME = { schiff: "Schiff", zug: "Zug", flugzeug: "Flugzeug", lastwagen: "Lastwagen", auto: "Auto", velo: "Velo" };
export const KARTEN = {
  sturm: {
    icon: "🌪️",
    name: "Sturm",
    text: "Sechs Minuten lang stürmt es. Velo und Schiffe kommen nur langsam voran. Flugzeuge kreisen 🌀, bis der Tower sie einzeln landen lässt.",
    ziel: "Geschafft, wenn am Schluss kein Flugzeug mehr kreist und ihr nie fast zusammengestossen seid."
  },
  tsunami: {
    icon: "🌊",
    name: "Tsunami",
    text: "Eine Riesenwelle kommt! Alle Schiffe müssen in den Hafen oder aus der Karte hinaus. Sie dürfen jetzt doppelt so schnell fahren. Das Kontrollschiff muss die Schleuse rechtzeitig bedienen.",
    ziel: "Geschafft, wenn alle Schiffe in Sicherheit sind, bevor die Welle da ist. Sonst sinkt, wer noch unterwegs ist."
  },
  bermuda: {
    icon: "🔺",
    name: "Bermudadreieck",
    text: "Ein Schiff ist verschwunden! Es sendet Morsezeichen mit dem Anfangsbuchstaben des Ortes, wo es wieder auftaucht. Hört hin und sucht den Buchstaben in der Morsetafel.",
    ziel: "Geschafft, wenn ihr den richtigen Ort antippt. Sonst taucht es nach zehn Minuten von selbst wieder auf."
  },
  gesunken: {
    icon: "🛟",
    name: "Gesunken",
    text: "Ein Schiff hat ein Leck und sinkt. Allen geht es gut! Das Schiff startet neu im letzten Hafen. Die Ladung schwimmt an Land zur Werft: Ein Lastwagen oder ein Auto muss sie dort holen.",
    ziel: "Geschafft, wenn die gerettete Ladung wieder im Hafen ist."
  }
};
/* Morsealphabet: kurz «.», lang «-» */
export const MORSE = {
  A: ".-",
  B: "-...",
  C: "-.-.",
  D: "-..",
  E: ".",
  F: "..-.",
  G: "--.",
  H: "....",
  I: "..",
  J: ".---",
  K: "-.-",
  L: ".-..",
  M: "--",
  N: "-.",
  O: "---",
  P: ".--.",
  Q: "--.-",
  R: ".-.",
  S: "...",
  T: "-",
  U: "..-",
  V: "...-",
  W: ".--",
  X: "-..-",
  Y: "-.--",
  Z: "--.."
};
/* Bauteile für die Stadt. «ort»: braucht eine Strasse daneben und bringt neue Aufträge */
export const BAUTEILE = {
  haus: { icon: "🏘️", name: "Häuser", kachel: "Stadt", kosten: 1 },
  park: { icon: "🌳", name: "Park", kachel: "Park", kosten: 1 },
  wald: { icon: "🌲", name: "Wald", kachel: "Wald", kosten: 1 },
  zoo: { icon: "🐘", name: "Zoo", kachel: "Park", kosten: 2, ort: "Zoo" },
  kino: { icon: "🎬", name: "Kino", kachel: "Stadt", kosten: 2, ort: "Kino" },
  museum: { icon: "🦕", name: "Museum", kachel: "Stadt", kosten: 2, ort: "Museum" },
  zirkus: { icon: "🎪", name: "Zirkus", kachel: "Park", kosten: 3, ort: "Zirkus" }
};

/* ---------- Zufall: im Stand gespeichert, damit überall dasselbe herauskommt ---------- */
function wuerfel(F) {
  F.rng = (Math.imul(F.rng, 1664525) + 1013904223) >>> 0;
  return F.rng / 4294967296;
}
const zahl = (F, a, b) => a + Math.floor(wuerfel(F) * (b - a + 1));
function mische(F, a) {
  const q = a.slice();
  for (let i = q.length - 1; i > 0; i--) {
    const j = Math.floor(wuerfel(F) * (i + 1));
    [q[i], q[j]] = [q[j], q[i]];
  }
  return q;
}

/* ---------- Stadt weiterbauen: aus dem Leveltext und der Liste F.bau den neuen Text machen ---------- */
export function bauText(basis, bau) {
  let z = basis.split("\n");
  (bau || []).forEach(b => {
    const T = BAUTEILE[b.art];
    if (!T) return;
    const neu = `kachel: ${b.x} ${b.y} ${T.kachel}`,
      re = new RegExp(`^kachel: ${b.x} ${b.y} `),
      i = z.findIndex(l => re.test(l));
    if (i >= 0) z[i] = neu;
    else
      z.splice(
        z.findIndex(l => /^kachel:/.test(l)),
        0,
        neu
      );
    if (T.ort && b.an) z.push(`ort: ${T.ort} ${b.an[0]} ${b.an[1]} ${b.an[2]}`);
  });
  return z.join("\n");
}
const GRUEN = ["wiese", "wald", "park"];
/* Wo darf ein Bauteil hin? null = nicht, sonst {an: [x, y, Seite] | null} */
export function bauPlatz(W, F, art, x, y) {
  const T = BAUTEILE[art];
  if (!T || x < 0 || y < 0 || x >= W.cols || y >= W.rows) return null;
  if (F.bau.some(b => b.x === x && b.y === y)) return null;
  const t = W.tiles[x + "," + y];
  if (t && !GRUEN.includes(t.type)) return null;
  if (!T.ort) return { an: null };
  if (F.bau.some(b => b.art === art)) return null;
  for (const [d, dx, dy, s] of [
    ["N", 0, -1, "S"],
    ["S", 0, 1, "N"],
    ["W", -1, 0, "E"],
    ["E", 1, 0, "W"]
  ]) {
    const r = W.tiles[x + dx + "," + (y + dy)];
    if (!r || r.type !== "strasse" || r.rail || r.kind === "brücke" || r.arms.length !== 2) continue;
    if (r.arms.includes(s) || E.OPP[r.arms[0]] !== r.arms[1]) continue;
    if (Object.values(W.places).some(p => p.x === r.x && p.y === r.y && p.side === s)) continue;
    return { an: [r.x, r.y, s], von: d };
  }
  return null;
}

/* ---------- Neuer Stand ---------- */
export function neuerStand(W, seed, bau) {
  return {
    rng: seed >>> 0 || 1,
    nr: 1,
    modus: "fluss" /* oder "runde" */,
    lauf: false,
    tempo: 2 /* Stelle in TEMPI */,
    serie: 0,
    rekord: 0,
    fertig: 0,
    etappen: 0,
    steine: 0,
    bau: (bau || []).slice(),
    jobs: [],
    stapel: [],
    fz: W.vehicles.map(v => ({ ort: v.netz ? null : v.from, seite: null, k: 0, rand: false, job: null, w: 0, ln: null, rr: null })),
    ueber: true /* Überraschungskarten an */,
    naechste: 14,
    kstapel: [],
    karte: null /* aufgedeckte Karte: wartet auf «Weiter» */,
    ev: null /* laufendes Ereignis */,
    funk: false /* Funkstille: nur Morsen */,
    halt: null
  };
}
const netzort = (W, name, art) => (W.netzorte || []).find(o => o.name === name && o.art === art);
const uhr = (W, r) => W.start + r;

/* ---------- Wege ---------- */
/* Weg eines Fahrzeugs aus seinem Rezept rr neu rechnen (Laden, Mehrspieler, nach dem Bauen) */
export function wegSetzen(W, i, rr) {
  const v = W.vehicles[i];
  if (!rr) return true;
  let r;
  if (rr.pts) {
    v.ends = rr.pts.map(p => p.slice());
    v.halte = [];
    r = netzRoute(W, v);
  } else {
    const t = W.tiles[rr.x + "," + rr.y],
      Q = W.places[rr.n];
    r = t && Q ? routeFrom(W, t, rr.e, [Q]) : { error: "Weg fehlt" };
  }
  if (r.error) return false;
  v.route = r;
  v.goal = r.goalS;
  v.stops = [];
  v.offS = rr.pts && r.edgeS != null ? r.edgeS + v.L / 30 + 0.5 : null;
  v.rr = rr;
  return true;
}
const setz = (S, i, neu) => S.map((q, k) => (k === i ? { ...q, ...neu } : q));
/* Frei am Strassenrand, am Perron, am Steg oder am Terminal: st.lot (steht nicht im Weg, zählt nicht bei Zusammenstössen) */
const parkiert = { lot: true, arrived: true, gone: false, ln: 0, stopIdx: 0, frei: false };

/* Fahrzeug im Netz an einen Ort stellen (Anfang, Bermudadreieck, Abschleppen) */
export function stelle(W, S, F, i, name, seite) {
  const v = W.vehicles[i],
    fz = F.fz[i];
  if (!v.netz) {
    const P = W.places[name];
    if (!P) return S;
    const r = E.legTile(W, P);
    if (!r) return S;
    /* kurzer Weg irgendwohin, damit das Fahrzeug eine Lage hat */
    const ziel = Object.values(W.places).find(q => q.name !== name && !routeFrom(W, r, null, [q]).error);
    if (!ziel || !wegSetzen(W, i, { x: P.x, y: P.y, e: null, n: ziel.name })) return S;
    fz.rr = v.rr;
    Object.assign(fz, { ort: name, rand: false, w: 0 });
    v.from = v.to = name;
    let s = -2.5;
    for (const q of [-2.5, -1.5, -0.5, 0])
      if (bodyAt(v, q, 0).ok) {
        s = q;
        break;
      }
    return setz(S, i, { ...parkiert, s });
  }
  const o = netzort(W, name, v.key);
  if (!o) return S;
  fz.w = 0;
  if (o.rand) {
    /* ausserhalb der Karte */
    Object.assign(fz, { ort: name, seite: o.rand.seite, rand: true, k: 0 });
    v.from = v.to = name;
    return setz(S, i, { ...parkiert, lot: false, gone: true });
  }
  const seiten = Object.keys(o.innen),
    a = seite && o.innen[seite] ? seite : seiten[0],
    k = freierPlatz(W, F, i, o, a),
    rand = (W.netzorte || []).find(q => q.art === v.key && q.rand && q.rand.seite === a);
  if (!rand || !wegSetzen(W, i, { pts: [[rand.rand.x, rand.rand.y], o.innen[a][k]] })) return S;
  fz.rr = v.rr;
  Object.assign(fz, { ort: name, seite: a, rand: false, k });
  v.from = v.to = name;
  return setz(S, i, { ...parkiert, s: v.goal });
}
/* Freies Gleis (bzw. Steg): das erste, auf dem niemand steht und zu dem niemand unterwegs ist */
function freierPlatz(W, F, i, o, seite) {
  const n = o.innen[seite].length,
    belegt = new Set();
  F.fz.forEach((q, j) => {
    if (j === i || W.vehicles[j].key !== o.art) return;
    if ((q.ort === o.name && !q.rand && !q.nach) || q.nach === o.name) belegt.add(q.k);
  });
  for (let k = 0; k < n; k++) if (!belegt.has(k)) return k;
  return 0;
}
/* Fahrzeug i soll zum Ort «name» fahren. Gibt { S } oder { S, da: true } oder { error } */
export function fahreZu(W, S, F, i, name) {
  const v = W.vehicles[i],
    fz = F.fz[i];
  if (fz.ort === name) return { S, da: true };
  if (!v.netz) {
    /* andere Fahrzeuge nicht beachten: Es fährt erst los, wenn Platz ist */
    const allein = S.map((q, k) => (k === i ? q : { ...q, gone: true })),
      von = v.to,
      r = retarget(W, allein, null, i, name);
    if (r.error) return { error: r.error };
    if (r.same) return { S, da: true };
    fz.rr = v.rr;
    fz.nach = name;
    fz.ort = null;
    v.from = von;
    v.to = name;
    v.offS = null;
    v.via = [];
    return { S: setz(S, i, { ...r.S[i], lot: true, arrived: false, gone: false, stopIdx: 0, ln: 0 }) };
  }
  const o = netzort(W, name, v.key);
  if (!o) return { error: `${v.label} kommt nicht nach ${name}.` };
  if (fz.rand) {
    if (o.rand) {
      /* ausserhalb der Karte von Rand zu Rand */
      Object.assign(fz, { ort: name, seite: o.rand.seite });
      v.from = v.to = name;
      return { S, da: true };
    }
    const r0 = netzort(W, fz.ort, v.key),
      a = r0.rand.seite;
    if (!o.innen[a]) return { error: `Kein Weg von ${fz.ort} nach ${name}.` };
    const k = freierPlatz(W, F, i, o, a);
    if (!wegSetzen(W, i, { pts: [[r0.rand.x, r0.rand.y], o.innen[a][k]] })) return { error: `Kein Weg nach ${name}.` };
    Object.assign(fz, { rr: v.rr, k, nach: name, von: fz.ort, seite: a, rand: false, ort: null });
    v.from = v.to;
    v.to = name;
    /* wartet am Kartenrand, die Nase schaut gerade herein */
    return { S: setz(S, i, { s: -4, lot: true, arrived: false, gone: false, stopIdx: 0, ln: 0, frei: false }) };
  }
  if (!o.rand) return { error: `Kein Weg von ${fz.ort} nach ${name}.` };
  /* aus dem Bahnhof, Hafen, Flughafen hinaus: weiter in Fahrtrichtung oder umkehren (dann ist hinten vorne) */
  const B = bodyAt(v, S[i].s, 0),
    vorn = [B.f.x, B.f.y],
    hinten = [2 * B.cx - B.f.x, 2 * B.cy - B.f.y],
    P = o.rand.seite === fz.seite ? hinten : vorn,
    kachel = [Math.floor(P[0] / TILE), Math.floor(P[1] / TILE)],
    alt = v.rr;
  if (!wegSetzen(W, i, { pts: [kachel, [o.rand.x, o.rand.y]] })) {
    wegSetzen(W, i, alt);
    return { error: `Kein Weg nach ${name}.` };
  }
  let s = 0,
    best = 1e9;
  for (let q = -5; q <= 0.01; q += 0.25) {
    const f = bodyAt(v, q, 0).f,
      d = Math.hypot(f.x - P[0], f.y - P[1]);
    if (d < best - 1e-6) {
      best = d;
      s = q;
    }
  }
  Object.assign(fz, { rr: v.rr, von: fz.ort, nach: name, ort: null });
  v.from = v.to;
  v.to = name;
  return { S: setz(S, i, { s, lot: true, arrived: false, gone: false, stopIdx: 0, ln: 0, frei: false }) };
}

/* ---------- Aufträge ---------- */
export const frei = (F, i) => F.fz[i].job == null && F.fz[i].ort != null;
export const jobVon = (F, i) => F.jobs.find(j => j.id === F.fz[i].job) || null;
export const etappe = j => j.etappen[j.k];
export const passt = (W, i, e) => e.art.split("/").includes(W.vehicles[i].key);
const orteDa = (W, s) =>
  s.etappen.every(e =>
    e.art
      .split("/")
      .some(a =>
        ["zug", "schiff", "flugzeug"].includes(a) ? netzort(W, e.von, a) && netzort(W, e.nach, a) : W.places[e.von] && W.places[e.nach]
      )
  );
/* Das Brett auffüllen. Zuerst Sendungen, deren erste Etappe eine Fahrzeugart braucht, die gerade fehlt */
export function auffuellen(W, F) {
  const neu = [];
  let sicher = 0;
  /* fünf offene Aufträge, auch wenn viele schon unterwegs sind: Bei zehn Fahrzeugen soll niemand leer ausgehen */
  while (F.jobs.filter(j => j.wer == null).length < OFFEN_MAX && F.jobs.length < 14 && sicher++ < 60) {
    if (!F.stapel.length)
      F.stapel = mische(
        F,
        W.sendungen.map((s, k) => k).filter(k => orteDa(W, W.sendungen[k]))
      );
    if (!F.stapel.length) break;
    const da = new Set(F.jobs.map(j => j.nr)),
      arten = F.jobs.filter(j => j.wer == null).map(j => etappe(j).art);
    let p = F.stapel.findIndex(k => !da.has(k) && !arten.includes(W.sendungen[k].etappen[0].art));
    if (p < 0) p = F.stapel.findIndex(k => !da.has(k));
    if (p < 0) {
      F.stapel = [];
      if (da.size >= W.sendungen.length) break;
      continue;
    }
    const k = F.stapel.splice(p, 1)[0],
      s = W.sendungen[k];
    const j = {
      id: F.nr++,
      nr: k,
      icon: s.icon,
      name: s.name,
      text: s.text,
      etappen: s.etappen.map(e => ({ ...e })),
      k: 0,
      wer: null,
      geladen: false,
      bis: null
    };
    F.jobs.push(j);
    neu.push(j);
  }
  return neu;
}
/* Fahrzeug i nimmt die nächste Etappe von Auftrag id */
export function nimm(W, S, F, i, id, runde) {
  const j = F.jobs.find(q => q.id === id);
  if (!j || j.wer != null) return { error: "Diesen Auftrag fährt schon jemand." };
  if (!frei(F, i)) return { error: `${W.vehicles[i].person} ist noch unterwegs.` };
  if (!passt(W, i, etappe(j))) return { error: `Das kann ${W.vehicles[i].label} nicht fahren.` };
  if (j.bis == null) j.bis = uhr(W, runde) + j.etappen.reduce((a, e) => a + (DAUER[e.art.split("/")[0]] || 25), 0);
  j.wer = i;
  j.geladen = false;
  F.fz[i].job = j.id;
  const m = [],
    r = weiter(W, S, F, i, runde, m);
  if (r.error) {
    j.wer = null;
    F.fz[i].job = null;
    return r;
  }
  return { S: r.S, msgs: m };
}
/* Fahrzeug i steht irgendwo: laden, abgeben oder losfahren */
function weiter(W, S, F, i, runde, msgs) {
  const v = W.vehicles[i],
    fz = F.fz[i];
  for (let n = 0; n < 4; n++) {
    const j = jobVon(F, i);
    if (!j) return { S };
    const e = etappe(j),
      ziel = j.geladen ? e.nach : e.von,
      r = fahreZu(W, S, F, i, ziel);
    if (r.error) return { error: r.error, S };
    S = r.S;
    if (!r.da) {
      v.deadline = j.bis;
      return { S };
    }
    if (!j.geladen) {
      j.geladen = true;
      msgs.push({ i, kind: "laden", t: `${v.person} hat geladen: ${j.icon} ${j.name}. Jetzt nach ${e.nach}.` });
      continue;
    }
    /* Etappe fertig */
    F.etappen++;
    fz.job = null;
    fz.w = 0;
    v.deadline = null;
    j.wer = null;
    j.geladen = false;
    if (F.ev && F.ev.art === "gesunken" && F.ev.job === j.id && e.rettung) ereignisEnde(F, true, msgs, "Die Ladung ist gerettet!");
    j.k++;
    if (j.k < j.etappen.length) {
      const q = etappe(j);
      msgs.push({ i, kind: "etappe", t: `${j.icon} ${j.name} ist in ${e.nach}. Weiter mit: ${artText(q.art)} nach ${q.nach}.` });
    } else {
      const puenktlich = uhr(W, runde) <= j.bis,
        st = puenktlich ? 2 : 1;
      F.steine += st;
      F.fertig++;
      F.jobs = F.jobs.filter(q => q !== j);
      msgs.push({
        i,
        kind: "fertig",
        t: `Geschafft! ${j.icon} ${j.name} ist am Ziel${puenktlich ? ", pünktlich" : ""}. Ihr bekommt ${st} ${st === 1 ? "Baustein" : "Bausteine"} 🧱.`
      });
      auffuellen(W, F).forEach(q => msgs.push({ kind: "neu", t: `Neuer Auftrag: ${q.icon} ${q.name}.` }));
    }
    return { S };
  }
  return { S };
}
export const artText = a =>
  a
    .split("/")
    .map(k => ART_NAME[k] || k)
    .join(" oder ");
/* Auftrag zurück aufs Brett (nur solange noch nichts geladen ist und das Fahrzeug noch nicht losgefahren ist) */
export function darfAbgeben(S, F, i) {
  const j = jobVon(F, i);
  return !!(j && !j.geladen && S[i].lot && !S[i].arrived);
}
/* Abschleppen: zurück an den Ort, von dem es losgefahren ist. Ladung und Auftrag bleiben */
export function abschleppen(W, S, F, i, runde) {
  const v = W.vehicles[i],
    fz = F.fz[i];
  if (!fz.nach) return { error: `${v.person} steht schon an einem Ort.` };
  const von = v.netz ? fz.von : v.from,
    seite = fz.seite;
  fz.nach = null;
  S = stelle(W, S, F, i, von, seite);
  if (fz.ort == null) return { error: "Abschleppen geht hier nicht." };
  return weiter(W, S, F, i, runde, []);
}

/* ---------- Eine Runde ---------- */
/* Tempo der nächsten Runde aus den Wunschtempi. Bremst vor Schranken, Brücken, Sperrungen und hinter langsameren Fahrzeugen von selbst.
   Kommen sich zwei in die Quere, gibt es { halt: { ids, text } } und niemand fährt. */
export function bremsen(W, S, F, runde) {
  const wart = {},
    lp = S.map((s, i) => (F.fz[i].ln != null && !W.vehicles[i].netz ? F.fz[i].ln : s.ln || 0)),
    sp = S.map((s, i) => {
      const w = F.fz[i].w;
      if (!w || s.gone || (s.arrived && W.vehicles[i].offS == null)) return 0;
      const l = allowed(W, W.vehicles[i], s).list;
      if (w < 0) return l.filter(q => q <= 0 && q >= w)[0] || 0;
      return Math.max(0, ...l.filter(q => q <= w));
    });
  for (let n = 0; n < 60; n++) {
    const res = simulate(W, S, sp, 10, runde, lp, null);
    if (!res.fail) return { sp, lp, res, wart };
    const f = res.fail,
      i = f.ids[0],
      name = k => W.vehicles[k].person;
    if (["block", "barrier", "train", "brücke", "verkehr", "road"].includes(f.type)) {
      /* Spurwechsel geht hier nicht: auf der Spur bleiben */
      if (f.type === "road" && lp[i] !== (S[i].ln || 0)) lp[i] = S[i].ln || 0;
      else if (sp[i] > 0) sp[i]--;
      else if (sp[i] < 0) sp[i]++;
      else return { halt: { ids: [i], text: `${name(i)} kommt nicht weiter.` } };
      wart[i] = f.type === "road" ? "eng" : f.block ? f.block.art : f.type;
      continue;
    }
    /* steht noch am Rand: erst losfahren, wenn Platz ist */
    const amRand = f.ids.find(k => S[k].lot && sp[k] !== 0);
    if (amRand != null) {
      sp[amRand] = 0;
      wart[amRand] = "platz";
      continue;
    }
    const hinter = hintereinander(W, S, sp, f.ids);
    if (hinter != null && sp[hinter] > 0) {
      sp[hinter]--;
      wart[hinter] = "vorne";
      continue;
    }
    return {
      halt: {
        ids: f.ids.slice(),
        text:
          f.type === "tunnel"
            ? `${name(f.ids[0])} und ${name(f.ids[1])} wollen beide in den Tunnel.`
            : `${name(f.ids[0])} und ${name(f.ids[1])} kommen sich in die Quere.`
      }
    };
  }
  return { halt: { ids: [], text: "Hier geht es gerade nicht weiter." } };
}
/* Fährt einer der beiden hinter dem anderen her (gleiche Richtung)? Gibt den hinteren */
function hintereinander(W, S, sp, [a, b]) {
  const A = bodyAt(W.vehicles[a], S[a].s, S[a].ln || 0),
    B = bodyAt(W.vehicles[b], S[b].s, S[b].ln || 0);
  if (A.ax * B.ax + A.ay * B.ay < 0.7) return null;
  const vor = (B.cx - A.cx) * A.ax + (B.cy - A.cy) * A.ay,
    quer = Math.abs((B.cx - A.cx) * A.ay - (B.cy - A.cy) * A.ax);
  if (quer > 24) return null;
  return vor > 0 ? a : b;
}
/* Muss die Uhr überhaupt laufen? Nein, wenn alle stehen und nichts im Gang ist */
export function ruhig(W, S, F, sp) {
  if (sp.some(q => q !== 0) || F.ev) return false;
  const a = E.anlOf(W, S);
  return !(a && Object.keys(a.chg).length);
}
/* Nach der Runde: Ankünfte, Aufträge, Karten. runde = neue Rundenzahl. Gibt { S, msgs } */
export function nachRunde(W, S, F, runde) {
  const msgs = [];
  F.fz.forEach((fz, i) => {
    const v = W.vehicles[i],
      st = S[i];
    if (fz.ln === (st.ln || 0)) fz.ln = null; /* Spurwechsel ist gemacht */
    if (fz.weg) return;
    /* konnte vorher nicht losfahren: nochmals versuchen */
    if (!fz.nach && fz.job != null) S = weiter(W, S, F, i, runde, msgs).S;
    if (!fz.nach) return;
    const zielRand = v.netz && v.offS != null;
    if (zielRand ? !st.gone : !st.arrived) return;
    const o = v.netz ? netzort(W, fz.nach, v.key) : null;
    fz.ort = fz.nach;
    fz.nach = null;
    if (o && o.rand) {
      fz.rand = true;
      fz.seite = o.rand.seite;
    }
    S = setz(S, i, fz.rand ? { ...parkiert, lot: false, gone: true } : parkiert);
    const r = weiter(W, S, F, i, runde, msgs);
    S = r.S;
    if (r.error) msgs.push({ i, kind: "warte", t: `${v.person}: ${r.error}` });
  });
  S = ereignisse(W, S, F, runde, msgs);
  return { S, msgs };
}

/* ---------- Überraschungskarten ---------- */
const unterwegs = (W, S, i, art) => W.vehicles[i].key === art && !S[i].gone && !S[i].lot;
const restFelder = (W, S, i) => Math.max(0, (W.vehicles[i].offS != null ? W.vehicles[i].offS : W.vehicles[i].goal) - S[i].s);
/* Welche Karten passen gerade? */
export function moegliche(W, S, F) {
  const schiffe = W.vehicles.map((v, i) => i).filter(i => unterwegs(W, S, i, "schiff"));
  return Object.keys(KARTEN).filter(a => {
    if (a === "sturm") return true;
    if (a === "gesunken") return schiffe.some(i => (jobVon(F, i) || {}).geladen) && W.places.Werft && W.places.Hafen;
    return schiffe.length > 0;
  });
}
/* Eine Karte aufdecken: F.karte zeigt sie, die Wirkung beginnt mit karteWeiter() */
export function ziehen(W, S, F, art) {
  if (F.ev || F.karte) return false;
  const m = moegliche(W, S, F);
  if (!F.kstapel.length) F.kstapel = mische(F, Object.keys(KARTEN));
  let k = art && m.includes(art) ? art : null;
  if (!k && !art) k = F.kstapel.find(q => m.includes(q)) || null;
  if (!k) {
    if (art) F.vor = art; /* vorgemerkt: kommt, sobald sie passt */
    return false;
  }
  if (F.vor === k) F.vor = null;
  F.kstapel = F.kstapel.filter(q => q !== k);
  F.karte = k;
  return true;
}
/* Die Wirkung der Karte beginnt */
export function karteWeiter(W, S, F, runde) {
  const art = F.karte,
    msgs = [];
  F.karte = null;
  if (!art) return { S, msgs };
  const schiffe = W.vehicles.map((v, i) => i).filter(i => unterwegs(W, S, i, "schiff"));
  if (art !== "sturm" && !schiffe.length) return { S, msgs };
  if (art === "sturm") F.ev = { art, von: runde, bis: runde + 6, knapp: false };
  if (art === "tsunami") {
    /* so viel Zeit, dass es knapp reicht: Restweg mit doppeltem Tempo, plus Zeit für die Schleuse; mindestens 5 Minuten */
    const n = Math.max(...schiffe.map(i => Math.ceil(restFelder(W, S, i) / 4) + 5));
    F.ev = { art, von: runde, bis: runde + Math.max(5, n) };
  }
  if (art === "bermuda") {
    const i = schiffe[zahl(F, 0, schiffe.length - 1)],
      B = bodyAt(W.vehicles[i], S[i].s, 0),
      orte = W.netzorte.filter(o => o.art === "schiff");
    F.ev = { art, von: runde, bis: runde + 10, i, x: B.cx, y: B.cy, wo: orte[zahl(F, 0, orte.length - 1)].name, falsch: [] };
    F.fz[i].weg = true;
    S = setz(S, i, { gone: true, lot: false });
  }
  if (art === "gesunken") {
    const i = schiffe.find(q => (jobVon(F, q) || {}).geladen);
    if (i != null) S = sinken(W, S, F, i, runde, msgs, true);
  }
  wetter(W, F);
  return { S, msgs };
}
/* Ein Schiff sinkt: Es startet neu im letzten Hafen. Hat es Ladung, schwimmt sie zur Werft und muss dort geholt werden */
function sinken(W, S, F, i, runde, msgs, karte) {
  const v = W.vehicles[i],
    fz = F.fz[i],
    j = jobVon(F, i),
    B = bodyAt(v, S[i].s, 0),
    von = fz.von;
  if (j && j.geladen) {
    const e = etappe(j),
      r = { art: "lastwagen/auto", von: "Werft", nach: "Hafen", rettung: true };
    /* nach dem Retten: war der Hafen das Ziel, ist diese Etappe damit erledigt; sonst fährt wieder ein Schiff ab Hafen */
    j.etappen.splice(j.k, 1, ...(e.nach === "Hafen" ? [r] : [r, { art: "schiff", von: "Hafen", nach: e.nach }]));
    j.wer = null;
    j.geladen = false;
    j.bis = Math.max(j.bis, uhr(W, runde)) + 20;
    fz.job = null;
    v.deadline = null;
    if (karte) F.ev = { art: "gesunken", von: runde, bis: runde + 40, job: j.id, x: B.cx, y: B.cy };
    msgs.push({
      i,
      kind: "sinkt",
      t: `${v.person}s Schiff ist gesunken und startet neu. ${j.icon} ${j.name} schwimmt zur Werft: Wer holt es?`
    });
  } else msgs.push({ i, kind: "sinkt", t: `${v.person}s Schiff ist gesunken und startet neu in ${von}.` });
  fz.nach = null;
  fz.weg = false;
  S = stelle(W, S, F, i, von, fz.seite);
  if (fz.job != null) S = weiter(W, S, F, i, runde, msgs).S;
  return S;
}
/* Bermudadreieck: Schiff taucht am Ort «wo» auf und fährt von dort weiter */
function auftauchen(W, S, F, runde, msgs) {
  const { i, wo } = F.ev;
  F.fz[i].weg = false;
  F.fz[i].nach = null;
  S = stelle(W, S, F, i, wo, null);
  const j = jobVon(F, i);
  if (j) {
    /* beladen und schon zu weit (zum Beispiel wieder am Anfang): einfach von hier weiter */
    const r = weiter(W, S, F, i, runde, msgs);
    S = r.S;
  }
  return S;
}
export function raten(W, S, F, ort, runde) {
  const msgs = [];
  if (!F.ev || F.ev.art !== "bermuda") return { S, msgs };
  if (ort !== F.ev.wo) {
    if (!F.ev.falsch.includes(ort)) F.ev.falsch.push(ort);
    msgs.push({ kind: "warte", t: `In ${ort} ist kein Schiff zu sehen. Hört nochmals genau hin.` });
    return { S, msgs };
  }
  S = auftauchen(W, S, F, runde, msgs);
  ereignisEnde(F, true, msgs, `Gefunden! Das Schiff ist in ${ort} aufgetaucht.`);
  wetter(W, F);
  return { S, msgs };
}
function ereignisEnde(F, gut, msgs, t) {
  if (gut) F.steine++;
  msgs.push({ kind: gut ? "gut" : "schade", t: t + (gut ? " Ihr bekommt einen Baustein 🧱." : "") });
  F.ev = null;
  F.naechste = null;
}
export const kreist = (W, S, i) =>
  W.vehicles[i].key === "flugzeug" && S[i].lot && !S[i].arrived && !S[i].frei && S[i].s < 0 && W.vehicles[i].offS == null;
function ereignisse(W, S, F, runde, msgs) {
  const ev = F.ev;
  if (ev) {
    if (ev.art === "tsunami") {
      const drin = W.vehicles.map((v, i) => i).filter(i => unterwegs(W, S, i, "schiff"));
      if (!drin.length) ereignisEnde(F, true, msgs, "Alle Schiffe sind in Sicherheit!");
      else if (runde >= ev.bis) {
        drin.forEach(i => (S = sinken(W, S, F, i, runde, msgs, false)));
        ereignisEnde(F, false, msgs, "Die Welle war schneller.");
      }
    } else if (runde >= ev.bis) {
      if (ev.art === "sturm") {
        const k = W.vehicles.some((v, i) => kreist(W, S, i));
        if (!k && !ev.knapp) ereignisEnde(F, true, msgs, "Der Sturm ist vorbei, und alles ging gut!");
        else ereignisEnde(F, false, msgs, k ? "Der Sturm ist vorbei. Ein Flugzeug kreist noch." : "Der Sturm ist vorbei.");
      } else if (ev.art === "bermuda") {
        const wo = ev.wo;
        S = auftauchen(W, S, F, runde, msgs);
        ereignisEnde(F, false, msgs, `Das Schiff ist von selbst wieder aufgetaucht: in ${wo}.`);
      } else ereignisEnde(F, false, msgs, "Die Rettung hat lange gedauert. Die Ladung wartet immer noch in der Werft.");
    }
    wetter(W, F);
  }
  if (!F.ev && F.naechste == null) F.naechste = runde + zahl(F, 14, 22);
  if (F.vor && !F.ev && !F.karte) ziehen(W, S, F, F.vor);
  if (!F.ev && !F.karte && F.ueber && runde >= F.naechste && !ziehen(W, S, F)) F.naechste = runde + 3;
  return S;
}
/* Sturm macht langsam, Tsunami macht die Schiffe schnell. Aus F.ev abgeleitet, darum überall gleich */
export function wetter(W, F) {
  const a = F.ev && F.ev.art;
  W.vehicles.forEach(v => {
    const T = VT[v.key];
    v.t =
      a === "sturm" && ["velo", "schiff"].includes(v.key) ? { ...T, max: 1 } : a === "tsunami" && v.key === "schiff" ? { ...T, max: 4 } : T;
  });
}
/* Anfang: alle frei an ihren Orten */
export function aufstellen(W, S, F) {
  W.vehicles.forEach((v, i) => {
    v.deadline = null;
    v.via = [];
    v.park = false;
    if (v.netz) {
      const o =
        (W.netzorte || []).find(q => q.art === v.key && q.name === (W.anfang || {})[v.person]) ||
        (W.netzorte || []).find(q => q.art === v.key);
      S = stelle(W, S, F, i, o.name);
    } else {
      v.offS = null;
      v.to = v.from;
      S = setz(S, i, parkiert);
    }
  });
  auffuellen(W, F);
  return S;
}
/* Fahrzeuge und Wege für JSON (Mehrspieler, Speichern, Runde zurück) */
export const wegListe = W =>
  W.vehicles.map(v => ({ rr: v.rr || null, from: v.from, to: v.to, deadline: v.deadline == null ? null : v.deadline }));
export function wegeSetzen(W, L) {
  W.vehicles.forEach((v, i) => {
    const q = L[i];
    if (!q) return;
    if (q.rr && JSON.stringify(q.rr) !== JSON.stringify(v.rr)) wegSetzen(W, i, q.rr);
    v.park = false;
    v.via = [];
    if (!v.netz) v.offS = null;
    v.from = q.from;
    v.to = q.to;
    v.deadline = q.deadline;
  });
}
