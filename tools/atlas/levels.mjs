/* Sucht für jede Idee die knifflige Aufstellung auf der Gesamtkarte → spiel/levels.json
   node tools/atlas/levels.mjs <kachel|waben> <Idee> <Ziel.json> [Sekunden] [Zufall], danach: … zusammen <alle Teile>
   Die Ideen stehen unten: Ort, Geschichte, Fahrzeuge, Störungen. Gewürfelt wird nur, wo genau alle starten. Aufgenommen wird, was mit blossem Losfahren
   stecken bleibt und der Computer mit den Regeln des Spiels löst. Bewertet wird, wie viele aufeinander warten müssen. */
import { readFileSync, writeFileSync } from "node:fs";
import { welt, B } from "./welt.mjs";
import * as F from "../../src/landschaft/fahrt.js";
import * as R from "../../src/landschaft/regeln.js";
import * as G from "../../src/landschaft/gehen.js";
import * as Ev from "../../src/landschaft/ereignis.js";
import * as L from "../../src/landschaft/loesung.js";
import { wege } from "../../src/landschaft/zeichnen.js";
const [, , form, idee, ziel, sek = "50", samen = "1"] = process.argv;
if (form === "zusammen") {
  const A = { kachel: [], waben: [] }, RANG = ["strasse", "stadt", "schiene", "wasser", "luft", "fuss", "alles"];
  for (const f of process.argv.slice(3)) { const d = JSON.parse(readFileSync(f)); A[d.form].push(d.L); }
  for (const k in A) A[k].sort((a, b) => RANG.indexOf(a.id) - RANG.indexOf(b.id));
  writeFileSync(B + "levels.json", JSON.stringify(A)); for (const k in A) console.log(k, A[k].map(l => `${l.id} ${l.best} Min.`).join(", ")); process.exit(0);
}
const { r } = welt(form);
let s = 7919 * +samen + 13; const zz = () => (s = (s * 16807) % 2147483647) / 2147483647, eins = X => X[Math.floor(zz() * X.length)], misch = X => X.map(x => [zz(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const weit = (S, a, b) => { const [p, q] = [a, b].map(k => S.teile[k]), m = t => (r.n === 6 ? [t.q + t.r / 2, t.r * 0.866] : [t.q, t.r]); return Math.hypot(m(p)[0] - m(q)[0], m(p)[1] - m(q)[1]); };
/* Werkzeug für die Ideen: h.f(art, von, zu, via, mehr) stellt ein Fahrzeug auf, h.p eine Person, h.ev eine Störung. Geht etwas nicht, ist der Versuch verloren */
function versuch(I, T0) {
  const S = { n: r.n, teile: { ...T0 }, fz: [], leute: [], grau: I.grau || 0, ...(I.anl ? { anl: 1 } : {}) }, weg = () => { if (process.env.WO) { const k = new Error().stack.split("\n").slice(2, 4).map(l => l.match(/(\d+:\d+)\)?$/)?.[1]).join("<"); WO[k] = (WO[k] || 0) + 1; } throw 0; }; let K = null;
  const auf = z => T0.auf[z] ||= Object.keys(T0).filter(k => F.netzeAuf(S, k).includes(z));
  const h = {
    S, T0, eins, misch, zz, weit: (a, b) => weit(S, a, b), weg, auf,
    rand: z => auf(z).filter(k => { const p = S.teile[k], N = wege(p.t)[z]; return N && [...Array(r.n).keys()].some(b => N.weg.includes((b - p.rot + r.n) % r.n) && !F.nachbar(S, k, b)); }),
    enden: z => auf(z).filter(k => wege(S.teile[k].t)[z]?.weg.length === 1),
    halt: (z, x) => auf(z).filter(k => S.teile[k].t.x === x), orte: re => Object.keys(S.teile).filter(k => (S.teile[k].orte || []).some(o => re.test(o))),
    f(art, von, zu, via = [], mehr = {}) { if (!von || !zu || von === zu || F.buchtTeil(S.teile[von].t)) weg(); /* wer auf der Ausweichstelle startet, kann nicht mehr hinein */ const x = F.neuesFahrzeug(S, art, von, zu, via); if (!x || !F.platzFrei(S, x)) weg(); S.fz.push(Object.assign(x, mehr)); return x; },
    p(art, von, zu, via = [], mehr = {}) { K ||= G.gehnetz(S); if (!von || !zu) weg(); const x = G.neuePerson(K, S.leute, art, von, zu, via); if (!x) weg(); S.leute.push(Object.assign(x, mehr)); return x; },
    zu(art, von, d0, d1 = 99, in_ = null) { const { M, ziele } = F.erreichbar(S, art, von); return eins([...ziele].filter(([k, m]) => (!in_ || in_.includes(k)) && M.get(m).d >= d0 && M.get(m).d <= d1).map(q => q[0])) || weg(); },
    weglang: x => F.allein(S, x) ?? weg(),
    spur(x) { const o = []; for (const p of F.linienweg(S, x)) { const k = R.feldBei(r.n, p.x, p.y).join(); if (k in S.teile && o.at(-1) !== k) o.push(k); } return o; },
    ev(k, art, mehr = {}) { const p = S.teile[k]; if (!p || p.ev || !Ev.moeglich(p).includes(art)) weg(); S.teile[k] = { ...p, ev: { ...Ev.neu(art), ...mehr } }; return k; }
  };
  const t = I.baue(h); if (t === false) return null; for (const k in S.teile) if (k === "auf") delete S.teile[k]; return S;
}
/* einfach drauflos: immer Gas, kürzester Weg. Kommen alle an, ist es zu leicht */
function gedankenlos(S0) {
  const S = { ...S0 }, rest = F.restMerker(S); let Z = F.lauf(S); for (const v of Z.fz) { const x = S.fz.find(q => q.nr === v.nr); if (x.nach !== undefined) v.wart = x.ab || 12; }
  const alle = Z.fz.length; for (let t = 0; t < 60 && Z.fz.some(v => v.an === null); t++) {
    for (const v of Z.fz) { if (v.an !== null) continue; for (let i = 0; i < 4; i++) { const A = F.abzweigung(S, v); if (!A || A.jetzt !== undefined) break; F.waehle(S, v, A, A.wahl.map(b => [rest(v.art, { k: A.k, a: A.a, b }, [v.zu]), b]).sort((p, q) => p[0] - q[0])[0][1]); } v.w = F.GAS; }
    Z = F.minute(S, Z, Ev.sperren(S, Z)).Z;
  }
  return Z.fz.filter(v => v.an !== null).length / Math.max(1, alle);
}
const löse = (S, zeit) => { const g = L.pruefe(S, G.gehnetz(S), zz, zeit, I.hoechst || 70); let q; do q = g.next(); while (!q.done); return q.value; };
const ort = (S, k) => (S.teile[k].orte || [])[0];
const WO = {};
const IDEEN = {
  strasse: { w: 13, luft: 14, lang: 42, zeit: 3000, hoechst: 75, grau: 1, mitte: [23209, 20815], titel: "Postauto im Steinschlag", ort: "Beatenberg",
    text: "Auf zwei Stellen der Bergstrasse rollen immer wieder Steine, und ein Unfall versperrt den Weg. Zwei Postautos, der Milchlastwagen und die Polizei sind weit unterwegs und müssen aneinander vorbei. Niemand bremst von selbst.",
    baue(h) { const E = h.misch(h.rand("S").concat(h.enden("S"))), a = E[0], b = h.zu("bus", a, 15, 25); const bus = h.f("bus", a, b, [], { text: "fährt als Postauto" }), W = h.spur(bus).slice(3, -3), ok = h.misch(W).filter(k => !h.S.teile[k].t.x);
      h.f("lastwagen", b, a, [], { text: "bringt Milch ins Tal" }); h.ev(ok[0], "fels", { alle: 5, dauer: 2 }); const u = ok.find(k => h.weit(k, ok[0]) > 4) || h.weg(); h.ev(u, "unfall"); const v = ok.find(k => h.weit(k, ok[0]) > 3 && h.weit(k, u) > 3) || h.weg(); h.ev(v, "fels", { alle: 7, dauer: 2 });
      const c = E.find(k => k !== a && k !== b && h.weit(k, u) > 6) || h.weg(); h.f("polizei", c, h.eins([a, b]), [], { text: "räumt zuerst den Unfall" }); const d = E.find(k => ![a, b, c].includes(k)) || h.weg(); h.f("bus", d, h.zu("bus", d, 9, 20), [], { text: "fährt als zweites Postauto" }); const g = h.misch(W).find(k => !h.S.teile[k].ev); h.f("auto", g, h.eins([a, b])); } },
  /* viele Strassen: Lieferungen mit Halten, ein Brand, eine Sperre, alle über dieselben Engstellen */
  stadt: { w: 11, luft: 5, lang: 42, zeit: 3000, hoechst: 75, grau: 1, mitte: [11321, 13626], titel: "Feierabend in Thun", ort: "Thun",
    text: "Alle wollen quer durch die Stadt: Die Feuerwehr muss zum Brand, der Bus holt Gäste ab, Pizza und Pakete werden geliefert. Eine Strasse ist gesperrt. Welcher Weg ist frei, und wer lässt wen durch? Niemand bremst von selbst.",
    baue(h) { const A = h.misch(h.auf("S")), O = A.filter(k => h.S.teile[k].orte), a = A[0], b = h.zu("bus", a, 12, 22), halt = O.find(k => h.weit(k, a) > 3 && h.weit(k, a) < 9) || h.weg(); const bus = h.f("bus", a, b, [halt], { was: { [halt]: "h" } });
      const W = h.spur(bus).slice(3, -3), ok = h.misch(W).filter(k => !h.S.teile[k].t.x && k !== halt); const br = ok.find(k => !h.S.teile[k].t.e.some(x => "ek".includes(x))) || h.weg(); h.ev(br, "brand"); const f = A.find(k => !W.includes(k) && h.weit(k, br) > 2.5 && h.weit(k, br) < 7) || h.weg(); h.f("feuerwehr", f, h.zu("feuerwehr", f, 9, 24), [], { text: "löscht zuerst den Brand" });
      const p = O.find(k => k !== halt) || h.weg(), pz = h.zu("pizza", p, 4, 9, O), c = h.zu("pizza", p, 2, 5); h.f("pizza", c, pz, [p], { was: { [p]: "h" } }); const lw = h.zz() < 0.4 ? b : A[1]; h.f("lastwagen", lw, lw === b ? a : h.zu("lastwagen", lw, 12, 24), [], { text: "bringt Pakete" });
      const d = A.find(k => h.weit(k, br) > 5) || h.weg(); h.f("taxi", d, h.zu("taxi", d, 10, 22), [], { text: "hat es eilig" }); const s2 = h.misch(h.spur(h.S.fz.at(-1)).slice(3, -3)).find(k => Ev.moeglich(h.S.teile[k]).includes("gesperrt") && !h.S.teile[k].ev && k !== p && k !== pz && k !== halt) || h.weg(); h.ev(s2, "gesperrt", { von: 0, bis: 14 }); } },
  schiene: { w: 9, lang: 32, mitte: [32163, 27515], titel: "Vier Züge, ein Gleis", ort: "Zweilütschinen",
    text: "In Zweilütschinen teilt sich die Bahn nach Lauterbrunnen und Grindelwald. Überall gibt es nur ein Gleis, und auf einer Strecke liegt ein Baum. Wer darf zuerst?",
    baue(h) { const R = h.rand("G"), B = h.halt("G", "bahnhof")[0], oben = R.slice().sort((a, b) => h.S.teile[a].r - h.S.teile[b].r), y = k => h.S.teile[k].r, nord = oben[0], sued = oben.at(-1), ost = R.filter(k => k !== nord && k !== sued).sort((a, b) => h.S.teile[b].q + h.S.teile[b].r / 2 - h.S.teile[a].q - h.S.teile[a].r / 2)[0]; if (!ost || !B || y(nord) === y(sued)) h.weg();
      const P = h.misch([["zug", nord, sued], ["zug", ost, nord], ["gueterzug", sued, nord], ["zug", nord, ost], ["gueterzug", nord, ost], ["zug", sued, ost]]).slice(0, 4);
      for (const [a, v, z] of P) { const frei = h.misch(h.auf("G").filter(k => h.weit(k, v) < 5)); const x = h.f(a, h.zz() < 0.5 ? v : frei[0], z, a === "zug" && B !== v ? [] : []); if (a === "zug") x.text = "nach " + (z === nord ? "Interlaken" : z === sued ? "Lauterbrunnen" : "Grindelwald"); else x.text = "fährt Holz nach " + (z === nord ? "Interlaken" : "Grindelwald"); }
      const W = h.spur(h.S.fz[0]).slice(4, -4).filter(k => !h.S.teile[k].t.x); h.ev(h.eins(W), "gleis", { von: 3, bis: 11 }); } },
  wasser: { w: 11, lang: 32, anl: 1, mitte: [11654, 13830], titel: "Stau vor der Schleuse", ort: "Thun",
    text: "Alle wollen gleichzeitig durch die Schleuse: das Kursschiff hinauf, das Segelboot hinunter, und dazwischen paddelt jemand gemütlich. Ihr bedient die Tore selbst, und es treibt Holz.",
    baue(h) { const C = h.halt("F", "schleuse")[0]; if (!C) h.weg(); const A = h.misch(h.auf("F").filter(k => h.weit(k, C) > 2)), ende = h.zu("boot", A[0], 5, 24), x = h.f("boot", A[0], ende, [], { text: "bringt Gäste" }); const W = h.spur(x); if (!W.includes(C)) h.weg();
      const nahA = h.misch(A.filter(k => h.weit(k, A[0]) < 5)), nahB = h.misch(A.filter(k => h.weit(k, ende) < 5)); h.f("segelboot", nahB[0], nahA[0], [], { text: "will noch vor dem Abend heim" }); h.f("paddelboot", nahA.find(k => k !== A[0] && h.weit(k, C) < 4), nahB.find(k => k !== ende && h.weit(k, C) < 4), [], { text: "nimmt es gemütlich" }); if (h.zz() < 0.6) h.f(h.eins(["boot", "segelboot"]), nahB[2], nahA[2]);
      if (h.S.fz.slice(1).some(q => !h.spur(q).includes(C))) h.weg(); const T = h.misch(W.slice(2, -2)).find(k => !h.S.teile[k].t.x && Ev.moeglich(h.S.teile[k]).includes("treibholz")); if (T) h.ev(T, "treibholz", { von: 2, bis: 10 }); } },
  luft: { w: 14, anl: 1, mitte: [15100, 29350], titel: "Rettung vor dem Gewitter", ort: "Flugplatz Reichenbach",
    text: "Ein Gewitter zieht durchs Kandertal. Der Helikopter bringt jemanden vom Berg, unten wartet die Ambulanz. Auf der einzigen Piste wollen noch andere starten und landen. Ihr seid auch der Tower.",
    baue(h) { const A = h.auf("P").concat(h.auf("L")).filter((k, i, X) => X.indexOf(k) === i), P = A.filter(k => h.S.teile[k].t.e.includes("p")), Lu = A.filter(k => !P.includes(k)); if (!Lu.length) h.weg(); const fern = Lu.slice().sort((a, b) => Math.min(...P.map(p => h.weit(b, p))) - Math.min(...P.map(p => h.weit(a, p)))).slice(0, 4), nah = h.misch(P);
      const he = h.f("helikopter", h.eins(Lu), nah[0], [], { text: "bringt jemanden vom Berg" }); h.f(h.eins(["propeller", "jet"]), nah[1], h.eins(fern), [], { text: "will vor dem Gewitter weg" }); h.f("propeller", h.eins(Lu), nah[2], [], { text: "hat nicht mehr viel Benzin" }); if (h.zz() < 0.6) h.f("zeppelin", nah[3], h.eins(fern), [], { text: "fliegt langsam" });
      const str = h.misch(h.auf("S").filter(k => h.weit(k, he.zu) < 2.05)), w = h.misch(h.rand("S").concat(h.enden("S"))).find(k => h.weit(k, he.zu) > 7); h.f("ambulanz", str[0], w, [], { nach: he.nr, text: "wartet auf den Helikopter" });
      h.ev(h.eins(Lu.filter(k => Ev.moeglich(h.S.teile[k]).includes("gewitter"))), "gewitter", { von: 6, bis: 16 }); } },
  fuss: { w: 7, luft: 5, lang: 38, grau: 1, mitte: [11321, 13626], titel: "Markttag in der Altstadt", ort: "Thun",
    text: "Am Markttag ist es eng auf den Trottoirs. Rollstuhl und Kinderwagen brauchen zwei Felder Platz. Lasst einander durch, und geht nur über die Fussgängerstreifen.",
    /* fünf Wege, die sich kreuzen: alle beginnen und enden anderswo, Ziele mit Namen zuerst */
    baue(h) { const K = h.T0.gehnetz ||= G.gehnetz(h.S), A = h.misch(Object.keys(h.S.teile).filter(k => G.platzAuf(K, k, 2, null, new Set()))), O = A.filter(k => h.S.teile[k].orte), a = O[0], n = k => h.S.teile[k].orte, da = new Set([a]), nimm = (L, k, d0, d1) => { const q = L.find(x => !da.has(x) && h.weit(x, k) >= d0 && h.weit(x, k) <= d1); if (!q) h.weg(); da.add(q); return q; };
      const b = nimm(O, a, 2, 4.5), heim = (k, t) => (n(k) ? {} : { text: t + " nach Hause" }) /* Ziele mit Namen nennt das Spiel selbst */; h.p("rollstuhl", a, b, []); const c = nimm(A, a, 1, 2.3), d = nimm(A, b, 1, 2.3); h.p("kinderwagen", d, c, [], heim(c, "geht")); const e = nimm(A, b, 1, 2.5), f = nimm(A, a, 1, 2.5); h.p("rollator", e, f, [], heim(f, "geht langsam"));
      const v = nimm(O, c, 1, 3), g = nimm(A, d, 1, 3); h.p("kind", a, g, [v], { was: { [v]: "h" } }); h.p("joggerin", b, c, [], heim(c, "joggt")); } },
  alles: { w: 8, zeit: 4000, grau: 1, mitte: [29767, 21094], titel: "Umsteigen in Interlaken", ort: "Interlaken Ost",
    text: "Zug, Schiff, Bus und Leute zu Fuss treffen sich in Interlaken Ost. Der Bus wartet auf den Zug, und wer vom Schiff kommt, geht zu Fuss weiter. Ein Güterzug will auch noch durch.",
    baue(h) { const B = h.halt("G", "bahnhof")[0], R = h.misch(h.rand("G")); if (!B || R.length < 2) h.weg(); const z = h.f("zug", R[0], B, [], { text: "bringt Gäste für den Bus" }), nahB = h.misch(h.auf("S").filter(k => h.weit(k, B) < 2.05)), ES = h.misch(h.rand("S").concat(h.enden("S")));
      h.f("bus", nahB[0], h.zu("bus", nahB[0], 5, 15), [], { nach: z.nr, text: "wartet auf den Zug" }); h.f("gueterzug", R[1], R.find(k => k !== R[1] && k !== R[0]) || R[0], [], { text: "fährt ohne Halt durch" });
      const K = G.gehnetz(h.S), W = h.auf("F"), steg = h.misch(W).find(k => h.auf("S").some(q => h.weit(q, k) < 2.05)), fern = h.zu("boot", steg, 3, 9), s = h.f("boot", fern, steg, [], { text: "legt bald an" });
      const an = h.misch(Object.keys(h.S.teile).filter(k => h.weit(k, steg) < 2.05)).find(k => G.platzAuf(K, k, 1, null, new Set())), zu = h.misch(h.S.leute.length ? [] : Object.keys(h.S.teile).filter(k => h.weit(k, an) > 1.5 && h.weit(k, an) < 6)).slice(0, 12); let ok = null; for (const q of zu) { ok = G.neuePerson(K, [], "person", an, q); if (ok) break; } if (!ok) h.weg(); h.p("person", an, ok.zu, [], { nach: s.nr, text: "kommt mit dem Schiff" });
      const lv = h.misch(h.auf("S").filter(k => h.weit(k, B) < 6))[0]; h.f(h.eins(["auto", "taxi", "kleinbus", "lastwagen"]), lv, h.zu("lastwagen", lv, 6, 15), [], { text: "muss am Bahnhof vorbei" }); } }
};
const I = IDEEN[idee], [q, z] = r.qr(r.N.bei(...I.mitte)), T0 = {}; r.umkreis(T0, q, z, I.w, null); for (const k of ["auf", "gehnetz"]) Object.defineProperty(T0, k, { value: k === "auf" ? {} : null, writable: true, enumerable: false });
const ab = Date.now(), Z = { v: 0, auf: 0, leicht: 0, geht: 0 }; let best = null; const TOP = [];
while (Date.now() - ab < +sek * 1000) {
  Z.v++; let S; try { S = versuch(I, T0); } catch (e) { if (e) { console.log(e.stack.slice(0, 400)); break; } continue; } if (!S) continue; Z.auf++;
  const lang = [...L.mindestens(S).values()]; if (Math.max(...lang) > (I.lang || 26)) { Z.lang = (Z.lang || 0) + 1; continue; }
  const g = S.fz.length ? gedankenlos(S) : 0; if (g > 0.75) { Z.leicht++; continue; }
  const E = löse(S, I.zeit || 1500); if (!E || E.t > (I.hoechst ? 62 : 45)) { if (process.env.WO) console.log("ungelöst", E?.t, S.fz.map(x => x.art + " " + x.von + ">" + x.zu + " " + F.allein(S, x)).join("; ")); continue; } Z.geht++; const M = L.mindestens(S), alle = [...S.fz, ...S.leute], warten = alle.map(x => E.an.get(x.nr) - (x.nach !== undefined ? E.an.get(x.nach) : 0) - M.get(x.nr)), viele = warten.filter(w => w >= 2).length;
  const P = viele * 3 + Math.min(12, warten.reduce((a, b) => a + Math.max(0, b), 0) / 2) + alle.length * 2 + (1 - g) * 5 - Math.max(0, E.t - (I.hoechst ? 45 : 28)) * 0.7 - Math.max(0, 9 - E.t) * 2;
  TOP.push({ P, S, E, viele, g });
}
/* die beste nehmen, die auch auf einem grösseren Ausschnitt mit Zeiten zweimal hintereinander aufgeht, so wie im Spiel */
const T1 = {}; r.umkreis(T1, q, z, I.w + 6, null); for (const c of TOP.sort((a, b) => b.P - a.P).slice(0, 6)) {
  for (const x of [...c.S.fz, ...c.S.leute]) x.frist = L.mitLuft(c.E.an.get(x.nr)) + (I.luft || 0); const S = { ...c.S, teile: { ...T1, ...c.S.teile } }, P = [löse(S, 2500), löse(S, 2500)]; if (P.every(p => p && !p.spaet)) { best = c; break; }
}
if (process.env.WO) console.log(Object.entries(WO).sort((a, b) => b[1] - a[1]).slice(0, 5).join(" | "));
if (!best) { console.log(form, idee, "nichts gefunden", JSON.stringify(Z)); process.exit(1); }
{ const { S, E } = best; const ev = Object.fromEntries(Object.entries(S.teile).filter(([, p]) => p.ev).map(([k, p]) => [k, p.ev])); writeFileSync(ziel, JSON.stringify({ form, L: { id: idee, titel: I.titel, ort: I.ort, text: I.text, q, z, w: I.w, best: E.t, grau: I.grau || 0, ...(I.anl ? { anl: 1 } : {}), ev, fz: S.fz, leute: S.leute } }));
  console.log(form, idee, JSON.stringify(Z), "Minuten", E.t, "warten müssen", best.viele, "von", S.fz.length + S.leute.length, "drauflos kommen an", Math.round(best.g * 100) + "%", S.fz.map(x => x.art).join(","), S.leute.map(x => x.art).join(",")); }
