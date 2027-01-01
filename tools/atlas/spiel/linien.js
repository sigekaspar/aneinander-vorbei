/* Echte Linien und Aufträge an echten Orten. EC = echtes.json.gz: { linien, kachel|waben: { halte, orte, wege, … } }, siehe ../linienwege.mjs und ../README.md */
import { BERGBAHN } from "./bergbahn.js";
const RI = { 6: [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]], 4: [[1, 0], [0, 1], [-1, 0], [0, -1]] }, k = q => q[0] + "," + q[1];
const STI = /^(\d|[2345]\d)$/, FARBE = { bus: "#c8503c", zug: "#c8503c", seil: "#4f8263" };
export function linien(EC, r, form) {
  const A = EC[form], xy = (q, z) => r.xy(r.ix(q, z)); let ALLE = null;
  const weg = i => { const w = A.wege[i], P = [w.a]; let [q, z] = w.a; for (const c of w.w) { const d = RI[r.n][+c]; q += d[0]; z += d[1]; P.push([q, z]); } return P; };
  const titel = i => { const l = EC.linien[i]; return (l.art === "bus" ? "Bus " + l.nr : l.nr === "68" ? "Schynige-Platte-Bahn" : l.nr === "GPX" ? "GoldenPass" : l.nr) + " nach " + ende(i); };
  const ende = i => EC.linien[i].halte[A.wege[i].h.at(-1)[0]].replace(/^Bahnhof /, "").replace(/ \(Niesenbahn\)/, "");
  /* alle Halte aller Linien mit Ort auf der Karte */
  const alle = () => ALLE ||= A.wege.flatMap((w, i) => { if (!w) return []; const P = weg(i); return w.h.map(([h, p], j) => { const [x, y] = xy(...P[p]); return { i, j, x, y, name: EC.linien[i].halte[h], letzter: j === w.h.length - 1 }; }); });
  return {
    titel, alle,
    /* Linien, die in der Nähe halten: je Linie der nächste Halt */
    bei(o, weit = 350) { const M = new Map(); for (const h of alle()) { if (h.letzter) continue; const d = Math.hypot(h.x - o.x, h.y - o.y); if (d < weit && !(M.has(h.i) && M.get(h.i).d <= d)) M.set(h.i, { ...h, d }); } return [...M.values()].sort((a, b) => a.i - b.i); },
    fahrt(i, j) {
      const l = EC.linien[i], w = A.wege[i], P = weg(i); for (const [h, p] of w.h) { const i = r.ix(...P[p]); if (!r.HALT.has(i) && !r.PLATZ.has(i)) r.PLATZ.set(i, l.halte[h]); } if (l.art === "seil") for (const p of P) r.TEMPO[r.ix(...p)] = 2; /* Bergbahnen fahren gemütlich */ const ab = w.h[j][1], art = l.art === "bus" ? (STI.test(l.nr) || /^10[1-5]$/.test(l.nr) ? "bus" : "kleinbus") : /^(IC|EC)/.test(l.nr) ? "ic" : "zug", n = w.h.length - j; /* nächste Abfahrt ab 7.30 Uhr an diesem Halt */ let um = null; if (l.zeit) { const [D, A] = l.zeit, h0 = w.h[j][0]; let s = 0; const T = A.map(d => (s += d) + D[h0]), ab = T.find(t => t >= 450) ?? T[0]; um = h => ab - D[h0] + D[h]; }
      return { ab: um && um(w.h[j][0]), ende: um && um(w.h.at(-1)[0]), abText: um ? uhr(um(w.h[j][0])) : "", art, z: l.art === "bus" ? "S" : "G", name: ende(i), titel: titel(i), l: { P: P.slice(ab).map(k), H: w.h.slice(j).map(([h, p]) => ({ p: p - ab, name: l.halte[h], um: um ? uhr(um(h)) : "", min: um ? um(h) : null })), wer: l.art === "bus" ? "Bus " + l.nr : l.nr === "68" ? "Zahnradbahn" : l.nr === "GPX" ? "GoldenPass" : l.nr, linie: l.nr, farbe: BERGBAHN[l.nr === "68" ? "Zahnradbahn" : l.nr]?.[0] || FARBE[l.art], text: `nach ${ende(i)}, ${n} Halte` } };
    }
  };
}
const uhr = m => Math.floor(m / 60) % 24 + ":" + String(Math.floor(m % 60)).padStart(2, "0");
/* Die Uhr nach Fahrplan: Ein Feld sind 5 m und je 10 km/h, also ist eine Runde 1,8 Sekunden lang */
/* Wer zu früh an einem Halt ist, wartet dort bis zur Abfahrt: Die Uhr springt auf die Zeit im Fahrplan */
export const fahrplanUhr = (ab, ende) => { let L = []; const jetzt = t => ab + (t * 1.8) / 60 + L.reduce((s, [a, d]) => s + (a <= t ? d : 0), 0), f = t => uhr(jetzt(t)); f.halt = (um, t) => { L = L.filter(q => q[0] < t); const d = um - jetzt(t); if (d > 0) L.push([t, d]); }; f.da = t => `Angekommen um ${f(t)} Uhr. Im Fahrplan steht ${uhr(ende)} Uhr.`; return f; };
/* Aufträge: holen, bringen, Einsatz. Orte sind echt, Adressen sind echte Strassen mit erfundener Hausnummer */
export function auftraege(EC, r, form, o, wuerfel = Math.random) {
  const P = EC[form].orte.map(([q, z, name, art]) => { const i = r.ix(q, z), [x, y] = r.xy(i); return { i, name, art, d: Math.hypot(x - o.x, y - o.y), x, y }; }).sort((a, b) => a.d - b.d), nah = (arten, weit = 6000, ausser) => P.find(p => arten.includes(p.art) && p.d < weit && p !== ausser), aus = L => L[Math.floor(wuerfel() * L.length)];
  const S = [...r.strassen()].map(([n, i]) => { const [x, y] = r.xy(i); return { i, name: `${n} ${1 + Math.floor(wuerfel() * 40)}`, x, y }; }).filter(s => !r.PLATZ.has(s.i) && !r.HALT.has(s.i) && !r.bau.arme(r.GL, s.i).length && !/autobahn|bahn \d|^a ?\d|^[a-z]{1,2}-|tunnel|brücke/i.test(s.name));
  const adresse = (p, von = 200, bis = 900, weg = []) => aus(S.filter(s => { const d = Math.hypot(s.x - p.x, s.y - p.y); return d > von && d < bis && !weg.includes(s); })), start = p => adresse(p, 150, 700) || adresse(p, 100, 1500), L = [], dazu = (titel, art, H, wer) => { if (H.every(h => h && h[0]) && new Set(H.map(h => h[0].i)).size === H.length) L.push({ titel, art, wer, o, H: H.map(([p, was]) => ({ i: p.i, name: p.name, was })) }); };
  let p = nah(["pizza"], 5000); if (p) { const a = adresse(p); dazu(`Pizza bei «${p.name}» holen und zu «${a?.name}» bringen`, "pizza", [[start(p)], [p, "h"], [a, "b"]], "Pizzakurier"); }
  p = nah(["schule"], 5000); if (p) { const a = adresse(p), b = adresse(p, 200, 900, [a]); dazu(`Zwei Kinder abholen und zu «${p.name}» fahren`, "kleinbus", [[start(p)], [a, "h"], [b, "h"], [p, "b"]], "Schulbus"); }
  p = nah(["baecker", "kaese"], 6000); if (p) { const a = nah(["hotel", "camping", "spital", "kinder"], 9000); dazu(`Bei «${p.name}» laden und zu «${a?.name}» liefern`, "lastwagen", [[start(p)], [p, "h"], [a, "b"]], "Lieferung"); }
  p = nah(["post"], 6000); if (p) { const a = adresse(p), b = adresse(p, 200, 900, [a]); dazu(`Pakete von «${p.name}» an zwei Adressen bringen`, "auto", [[p], [a, "b"], [b, "b"]], "Post"); }
  p = nah(["feuerwehr"], 9000); if (p) { const a = adresse(p, 700, 3000); dazu(`Von «${p.name}» zum Einsatz bei «${a?.name}»`, "feuerwehr", [[p], [a, "e"]], "Feuerwehr"); }
  p = nah(["spital"], 9000); if (p) { const a = adresse(p, 700, 3000); dazu(`Jemanden bei «${a?.name}» abholen und zu «${p.name}» fahren`, "ambulanz", [[start(p)], [a, "h"], [p, "b"]], "Ambulanz"); }
  p = nah(["hotel", "camping"], 6000); if (p) { const b = [...r.HALT].filter(([, h]) => h.x === "bahnhof").map(([i, h]) => { const [x, y] = r.xy(i); return { h, x, y, d: Math.hypot(x - p.x, y - p.y) }; }).sort((a, c) => a.d - c.d)[0], g = b && b.d < 9000 && r.nahes(b.x, b.y, "S"); if (g) dazu(`Vom ${b.h.name} zu «${p.name}» fahren`, "taxi", [[{ i: g[0], name: b.h.name }], [p, "b"]], "Taxi"); }
  return L;
}
export function auftragFahrt(a, r, strecke) {
  for (const h of a.H) if (!r.PLATZ.has(h.i) && !r.HALT.has(h.i) && h.was) r.PLATZ.set(h.i, h.name);
  const s = strecke(a.H.map(h => h.i), "S"); if (!s || s.H.length < a.H.length) return null;
  const Q = s.H.map(([j, p]) => ({ p, ...a.H[j] })), was = {}, wo = {}; for (const h of Q) if (h.was) { was[s.P[h.p]] = h.was; wo[s.P[h.p]] = h.name; }
  return { art: a.art, z: "S", auftrag: 1, name: Q.at(-1).name, titel: a.titel, l: { P: s.P, H: Q, wer: a.wer, text: a.titel, was, wo } };
}
