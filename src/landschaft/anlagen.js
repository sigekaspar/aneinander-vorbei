// Schleusen, Tower und Umladen. Ohne Bildschirm, damit prüfbar.
// S.anl: 1 = Schleusen und Tower selber bedienen, sonst geht das Wasser von selbst und Pisten sind immer frei.
//   2 braucht nur «Lösbar?»: alles nach denselben Regeln, aber der Computer bedient.
// Z.tor = { Kammer: { a: offene Kante (-1 = Wasser wechselt), zu?: Kante danach, chg?: Minuten } }. Doppelschleuse: eine Kammer pro Richtung.
// An den Fahrzeugen: v.tore { Kammer: offene Kante }, v.turm { Teil: Flughafen }, v.frei Flughafen mit Freigabe, v.nebel [Teile],
//   v.nach Nummer, auf deren Ankunft gewartet wird. So rechnet fahrt.js ohne den ganzen Stand.
import * as F from "./fahrt.js";
import * as R from "./regeln.js";
import * as Ev from "./ereignis.js";
import { mitteVon } from "./gehen.js";
import { wege } from "./zeichnen.js";
const { FAHRZEUGE, FELD, istSchleuse, kammer } = F;
export const DAUER = 2; // so lange wechselt das Wasser
const kanten = (S, k) => {
  const p = S.teile[k];
  return wege(p.t)
    .F.weg.map(a => (a + p.rot) % S.n)
    .sort((a, b) => a - b);
};
export const schleusen = S => Object.keys(S.teile).filter(k => istSchleuse(S.teile[k]));
export const hatPiste = S => Object.values(S.teile).some(p => p.t.e.includes("p"));
export const hatAnlagen = S => schleusen(S).length > 0 || hatPiste(S);
// Zusammenhängende Pisten sind ein Flughafen: Teil → Name (das erste Teil)
export function flughaefen(S) {
  const o = {},
    da = k => S.teile[k]?.t.e.includes("p");
  for (const k of Object.keys(S.teile)) {
    if (o[k] || !da(k)) continue;
    const Q = [k];
    o[k] = k;
    while (Q.length) {
      const q = Q.pop(),
        p = S.teile[q];
      p.t.e.forEach((e, i) => {
        const w = e === "p" && F.nachbar(S, q, (i + p.rot) % S.n);
        if (w && da(w) && !o[w]) {
          o[w] = k;
          Q.push(w);
        }
      });
    }
  }
  return o;
}
const hinten = v => v.f - FAHRZEUGE[v.art].L / FELD;
// Wo steht ein Schiff zu jeder Kammer auf seinem Weg?
function anKammern(S, v) {
  const o = [];
  let f = 0;
  for (const g of v.weg) {
    const w = F.felderVon(S, g);
    if (istSchleuse(S.teile[g.k]) && g.a >= 0)
      o.push({
        c: kammer(S, g),
        g,
        weit: f - v.f,
        drin: v.f > f && hinten(v) < f + w - 0.1,
        imTor: (v.f > f && hinten(v) < f - 0.1) || (v.f > f + w && hinten(v) < f + w - 0.1)
      });
    f += w;
  }
  return o;
}
const schiffe = (S, Z) =>
  Z.fz.filter(v => v.an === null && !F.bleibt(v) && FAHRZEUGE[v.art].z === "F").map(v => ({ v, K: anKammern(S, v) }));
// Mit einem Kontrollschiff auf der Karte bedient nur dieses die Schleusen, und zwar von der Kammer oder dem Stück daneben aus
export const kontrolle = Z => Z.fz.filter(F.bleibt);
const beiSchleuse = (S, v, k) =>
  F.koerper(S, v).some(b => b.seg.some(s => s === k || Array.from({ length: S.n }, (_, a) => F.nachbar(S, s, a)).includes(k)));
// Darf das Wasser jetzt wechseln? "" oder der Grund, warum nicht
export function warumNicht(S, Z, c) {
  if (Z.tor[c].chg) return "Das Wasser wechselt gerade.";
  if (schiffe(S, Z).some(s => s.K.some(q => q.c === c && q.imTor))) return "Ein Schiff steht im Tor.";
  const L = S.anl === 1 ? kontrolle(Z) : [];
  return L.length && !L.some(v => beiSchleuse(S, v, c.replace("+", ""))) ? "Das Kontrollschiff muss zuerst zur Schleuse fahren." : "";
}
export function wechsle(S, Z, c) {
  if (warumNicht(S, Z, c)) return false;
  const K = kanten(S, c.replace("+", "")),
    t = Z.tor[c];
  Z.tor[c] = { a: -1, zu: K.find(a => a !== t.a), chg: DAUER };
  verteile(S, Z);
  return true;
}
// Die nächste Kammer, an der das Schiff nicht weiterkommt: { c, zu: braucht Wasser auf dieser Seite, drin }
export function brauchtWasser(S, Z, v) {
  if (FAHRZEUGE[v.art].z !== "F" || v.an !== null || F.bleibt(v)) return null;
  for (const q of anKammern(S, v)) {
    if (!q.drin && q.weit < 0) continue;
    const will = q.drin ? q.g.b : q.g.a;
    if (q.weit > FAHRZEUGE[v.art].max * 2 + 2) return null;
    return Z.tor[q.c].a === will || Z.tor[q.c].zu === will ? null : { c: q.c, drin: q.drin };
  }
  return null;
}
export const wasserKommt = (S, Z, v) => !F.bleibt(v) && anKammern(S, v).find(q => (q.drin || q.weit >= 0) && Z.tor[q.c].chg)?.c;
// Nächste Piste auf dem Weg: { ort: Flughafen, drauf } oder null
export function naechstePiste(S, v, H = flughaefen(S)) {
  if (FAHRZEUGE[v.art].z !== "P" || FAHRZEUGE[v.art].frei || v.an !== null) return null;
  let f = 0;
  for (const g of v.weg) {
    const w = F.felderVon(S, g);
    if (F.aufPiste(S, g) && hinten(v) < f + w - 0.1) return { ort: H[g.k], drauf: v.f > f };
    f += w;
  }
  return null;
}
// Wer hat die Piste gerade? Das Fahrzeug oder null
export const pisteHat = (S, Z, ort, ausser) =>
  Z.fz.find(v => {
    if (v === ausser || v.an !== null) return false;
    if (v.frei === ort) return true;
    const n = naechstePiste(S, v);
    return n?.drauf && n.ort === ort;
  }) || null;
export function gibFrei(S, Z, v) {
  const n = naechstePiste(S, v);
  if (!n || pisteHat(S, Z, n.ort, v)) return false;
  v.frei = n.ort;
  return true;
}
function verteile(S, Z) {
  const tore = Object.fromEntries(Object.entries(Z.tor).map(([c, t]) => [c, t.a])),
    H = S.anl ? flughaefen(S) : null,
    nebel = Ev.liste(S).filter(k => S.teile[k].ev.art === "nebel" && Ev.zuUm(S, k, Z.t));
  for (const v of Z.fz) {
    const z = FAHRZEUGE[v.art].z;
    if (z === "F" && Object.keys(tore).length) v.tore = tore;
    if (z === "P" && H && !FAHRZEUGE[v.art].frei) v.turm = H;
    if (nebel.length) v.nebel = nebel;
    else delete v.nebel;
  }
}
// Wer auf jemanden wartet, darf los, sobald der angekommen ist
export function anschluss(Z) {
  const L = [...Z.fz, ...(Z.leute || [])];
  for (const x of L) if (x.nach !== undefined && L.find(y => y.nr === x.nach)?.an !== null) delete x.nach;
}
// Zu Beginn der Fahrt. tor: Stand der Schleusen, wenn nach einem Umbau weitergespielt wird
export function start(S, Z, tor = {}) {
  Z.tor = {};
  for (const k of schleusen(S)) {
    const K = kanten(S, k);
    if (K.length < 2) continue;
    Z.tor[k] = { a: K[0] };
    if (S.teile[k].t.x === "doppelschleuse") Z.tor[k + "+"] = { a: K[1] };
    for (const c of [k, k + "+"]) if (Z.tor[c] && tor[c]) Z.tor[c] = { ...tor[c] };
  }
  const alle = new Set([...S.fz, ...(S.leute || [])].map(x => x.nr));
  for (const x of [...S.fz, ...(S.leute || [])])
    if (x.nach !== undefined && alle.has(x.nach)) {
      const v = [...Z.fz, ...(Z.leute || [])].find(y => y.nr === x.nr);
      if (v) v.nach = x.nach;
    }
  verteile(S, Z);
  bediene(S, Z);
}
// Nach jeder Minute
export function weiter(S, Z) {
  for (const t of Object.values(Z.tor || {}))
    if (t.chg && !--t.chg) {
      t.a = t.zu;
      delete t.zu;
      delete t.chg;
    }
  if (S.anl) for (const v of Z.fz) if (v.frei !== undefined && naechstePiste(S, v)?.ort !== v.frei) delete v.frei; // Piste verlassen
  anschluss(Z);
  if (Z.tor) {
    verteile(S, Z);
    bediene(S, Z);
  }
}
// Von selbst: Wasser zu dem Schiff, das darin wartet oder am nächsten ist. Freigabe der Reihe nach
function bediene(S, Z) {
  if (S.anl === 1) return;
  const F1 = Object.keys(Z.tor).length ? schiffe(S, Z) : [];
  for (const c in Z.tor) {
    if (Z.tor[c].chg) continue;
    const L = F1.flatMap(s => s.K.filter(q => q.c === c && (q.drin || q.weit >= 0)).map(q => ({ ...q, v: s.v }))),
      drin = L.filter(q => q.drin),
      will = drin.length
        ? drin[0].g.b
        : L.filter(q => q.weit <= FAHRZEUGE[q.v.art].max + 2 && !q.v.wart && q.v.nach === undefined).sort((a, b) => a.weit - b.weit)[0]?.g
            .a;
    if (will !== undefined && will !== Z.tor[c].a) wechsle(S, Z, c);
  }
  if (S.anl === 2)
    for (const v of Z.fz)
      if (!v.grau && FAHRZEUGE[v.art].z === "P" && v.frei === undefined && !v.wart && v.nach === undefined) gibFrei(S, Z, v);
}
// ---------- Umladen: Wer nahe beim Ziel von jemandem startet, kann Fracht oder Reisende übernehmen
const FRACHT = ["gueterzug", "frachter", "container", "lastwagen"];
export const nahe = (S, a, b) => {
  const [p, q] = [a, b].map(k => S.teile[k] && R.mitte(S.n, S.teile[k].q, S.teile[k].r));
  return !!p && !!q && Math.hypot(p[0] - q[0], p[1] - q[1]) < 310;
};
export const ware = vor => (!FAHRZEUGE[vor.art] ? "person" : FRACHT.includes(vor.art) ? "fracht" : "reisende");
// Hängt x (auch über andere) schon von y ab?
export function haengtAb(S, x, y) {
  const L = [...S.fz, ...S.leute];
  for (let i = 0; x && i < 20; i++) {
    if (x === y) return true;
    x = L.find(q => q.nr === x.nach);
  }
  return false;
}
export const vorgaenger = (S, x) =>
  [...S.fz, ...S.leute].filter(y => y !== x && !F.bleibt(y) && !F.bleibt(x) && nahe(S, y.zu, x.von) && !haengtAb(S, y, x));
// Nach jeder Änderung: Wartet jemand auf niemanden oder liegt es zu weit auseinander, fällt es weg
export function pruefe(S) {
  const L = [...S.fz, ...S.leute];
  for (const x of L) {
    if (x.nach === undefined) continue;
    const y = L.find(q => q.nr === x.nach);
    if (!y || y === x || !nahe(S, y.zu, x.von) || haengtAb(S, y, x)) delete x.nach;
  }
}
// ---------- Bild: Tore und Wasser einer Schleuse als Stücke (ereignisbild.js). x zeigt zur zweiten Kante
export function schleusenBild(S, k, Z) {
  const p = S.teile[k],
    W = wege(p.t).F,
    K = kanten(S, k),
    m = mitteVon(W),
    w = (p.rot * 2 * Math.PI) / S.n,
    [mx, my] = R.mitte(S.n, p.q, p.r),
    b = W.pfade[0].w1 / 2,
    doppel = p.t.x === "doppelschleuse",
    l = [];
  let a = m.a + w;
  if (Math.cos(a - (2 * Math.PI * K[1]) / S.n) < 0) a += Math.PI;
  for (const [c, u, o] of doppel
    ? [
        [k, 0, 33],
        [k + "+", -33, 0]
      ]
    : [[k, -b, b]]) {
    const t = Z?.tor?.[c] || { a: K[c === k ? 0 : 1] },
      z = (u + o) / 2,
      breit = o - u;
    if (t.chg) l.push({ f: "platte", c: "#d8f0ff", x: 0, z, l: 134, w: breit - 4 });
    for (const s of [-1, 1]) {
      const x = s * 71;
      if (t.a === K[s < 0 ? 0 : 1])
        for (const q of [u + 1.5, o - 1.5])
          l.push({ f: "kiste", c: "#7a4a2a", x: x - s * (breit / 4), y: 4, z: q, l: breit / 2, h: 8, w: 3 });
      else l.push({ f: "kiste", c: "#7a4a2a", x, y: 4, z, l: 5, h: 8, w: breit });
      l.push({
        f: "kiste",
        c: t.a === K[s < 0 ? 0 : 1] ? "#35b864" : "#e5372a",
        hell: 1,
        x: x - s * 2,
        y: 9,
        z: doppel ? (u ? u - 4 : o + 4) : o + 4,
        l: 7,
        h: 6,
        w: 6
      });
    }
  }
  return {
    x: mx + m.x * Math.cos(w) - m.y * Math.sin(w),
    y: my + m.x * Math.sin(w) + m.y * Math.cos(w),
    a,
    liste: l
  };
}
