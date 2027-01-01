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
import { gruppen } from "./spiel/gruppen.js";
import { wege } from "../../src/landschaft/zeichnen.js";
import { SONDER, netze } from "../../src/landschaft/teile.js";
const SONDER_BREIT = "hsqek"; /* an der Grenze zweier Arten gilt die schmalere */
/* «Normal» und «Hinüber»: eine Strasse von links nach rechts, abgewickelt von einer echten Strasse. orte: ab wo nach wo, Umgebung und Strassennamen kommen von dort.
   teile: je Abschnitt die Strassenart (src/landschaft/teile.js) und das Hindernis; die Engstellen sind erfunden */
const REIHEN = {
  gipfeli: { ab: "Gunten", bis: "Sigriswil", titel: "Der Bäcker ist spät dran", ort: "Sigriswil", stufe: 1, lang: 20, teile: "s s q+parkiert q e+ausweich e q q+zebra s s",
    text: "Alle warten in Sigriswil auf das frische Brot. Der Lastwagen mit dem Mehl und die Autos kommen in der Gasse nicht aneinander vorbei. Dort hilft nur die Ausweichstelle.",
    baue(h) { const [a, z] = h.enden2(); h.f("auto", a(0), z(0), [], { text: "bringt das Brot" }); h.f("lastwagen", z(0), a(0), [], { text: "bringt Mehl" }); h.f("auto", z(2), a(0)); if (h.zz() < 0.6) h.f("velo", a(2), z(0)); } },
  tunnel: { ab: "Merligen", bis: "Sundlauenen", titel: "Was ist im Tunnel?", ort: "Merligen", stufe: 2, lang: 26, grau: 0, teile: "h s s+halt s q+tunnelS e+tunnelS s s q+tunnelS e+ausweich q+bauS s s h",
    text: "Die Seestrasse geht durch drei Tunnel, und hinter dem letzten ist eine Baustelle. Im Tunnel sieht man niemanden kommen. Postauto und Lastwagen müssen genau abmachen, wer wartet.",
    baue(h) { const [a, z] = h.enden2(); h.f("bus", a(0), z(0), [h.mit("halt")], { text: "fährt als Postauto", was: { [h.mit("halt")]: "h" } }); h.f("lastwagen", z(0), a(0), [], { text: "bringt Kies" }); h.f("auto", z(2), a(0)); h.f("toeff", a(3), z(0)); } },
  blaulicht: { ab: "Steffisburg", bis: "Fahrni bei Thun", titel: "Blaulicht am Berg", ort: "Steffisburg", stufe: 3, lang: 28, teile: "s s s+zebra q+parkiert e+ausweich e s s e e+ausweich q+eng s s s",
    text: "Am Hang hat es gekracht. Die Polizei muss zum Unfall und die Ambulanz zu den Verletzten, aber alle anderen stehen schon im Weg. Macht Platz!",
    baue(h) { const [a, z] = h.enden2(); const u = h.eins([5, 6].map(h.nr)), v = h.eins([7, 8].map(h.nr)); h.ev(u, "unfall"); h.ev(v, "verletzt"); h.f("polizei", a(2), z(0), [], { text: "räumt zuerst den Unfall" }); h.f("ambulanz", z(2), a(0), [], { text: "hilft den Verletzten" }); h.f("auto", z(0), a(0)); h.f("lastwagen", a(0), z(0)); } },
  steine: { ab: "Reichenbach im Kandertal", bis: "Scharnachtal", titel: "Steine auf der Bergstrasse", ort: "Scharnachtal", stufe: 4, lang: 30, teile: "h s s q+insel e+ausweich e s s k+ausweich k e s s h",
    text: "Nach dem Regen rollen an zwei Stellen Steine auf die schmale Strasse. Der Milchlastwagen will ins Tal, das Postauto hinauf. Wer zu früh losfährt, steht vor den Steinen.",
    baue(h) { const [a, z] = h.enden2(); h.ev(h.nr(5), "fels", { alle: 7, dauer: 2 }); h.ev(h.nr(9), "fels", { alle: 8, dauer: 2 }); h.f("kleinbus", a(0), z(0), [], { text: "fährt als Postauto" }); h.f("lastwagen", z(0), a(0), [], { text: "bringt Milch ins Tal" }); h.f("auto", a(2), z(0)); h.f("auto", z(2), a(0)); if (h.zz() < 0.7) h.f("toeff", a(1), z(0)); } },
  morgen: { ab: "Oberhofen", bis: "Gunten", titel: "Der grosse Morgen am See", ort: "Oberhofen", stufe: 5, lang: 34, hoechst: 60, grau: 0, teile: "h s+halt s q+parkiert e+ausweich e s s q+bauS q+zebra e+ausweich e s s+halt s h",
    text: "Um halb acht wollen in Oberhofen alle gleichzeitig durch. Es brennt ein Auto, der Bus hat zwei Halte, und der Zebrastreifen ist voller Kinder. Sechs Fahrzeuge, eine Strasse.",
    baue(h) { const [a, z] = h.enden2(), H = h.halt("S", "halt"); h.ev(h.nr(6), "brand"); h.ev(h.mit("zebra"), "leute", { alle: 7, dauer: 2 }); h.f("feuerwehr", a(3), z(0), [], { text: "löscht zuerst den Brand" }); h.f("kleinbus", z(0), a(0), H.slice().reverse(), { text: "fährt als Ortsbus", was: Object.fromEntries(H.map(k => [k, "h"])) }); h.f("auto", z(1), a(0)); h.f("taxi", a(2), z(0), [], { text: "hat es eilig" }); h.f("toeff", a(0), z(0)); h.f("auto", z(3), a(0)); } },
  stau: { hin: 2, ab: "Spiez", bis: "Faulensee", titel: "Die enge Gasse", ort: "Spiez", stufe: 1, teile: "s s q e e+ausweich e q s s", text: "Zwei wollen von links hinüber, zwei von rechts. In der Mitte ist die Gasse so eng, dass nur eines durchpasst. Wer fährt zuerst?" },
  brunnen: { hin: 3, ab: "Unterseen", bis: "Interlaken", titel: "Beim Stadthaus", ort: "Unterseen", stufe: 2, teile: "s s s s q+eng e+ausweich q+parkiert s s s s", text: "In Unterseen wird es beim Stadthaus eng. Drei kommen von links, drei von rechts. In der Ausweichstelle hat nur ein kleines Fahrzeug Platz." },
  aeschi: { hin: 3, ab: "Aeschi bei Spiez", bis: "Mülenen", titel: "Zwei Ausweichstellen", ort: "Aeschi", stufe: 3, teile: "s s s s e e+ausweich e e e+ausweich e s s s s", text: "Die Strasse hinunter nach Mülenen ist lang und schmal. Es gibt zwei Ausweichstellen. Wer wartet wo?" },
  bruecke: { hin: 4, ab: "Wimmis", bis: "Oey", titel: "Tunnel und Baustelle", ort: "Wimmis", stufe: 4, teile: "s s s s s e e+ausweich e s q+bauS s e+tunnelS e+ausweich e s s s s s", text: "Zuerst die Gasse, dann eine Baustelle, dann der Tunnel. Nur dazwischen kommen zwei aneinander vorbei. Vier Fahrzeuge auf jeder Seite wollen hinüber." },
  gross: { hin: 5, ab: "Interlaken", bis: "Wilderswil", titel: "Der grosse Stau", ort: "Interlaken", stufe: 5, teile: "s s s s s s e e+ausweich e e+ausweich e s s s s s s", text: "Auf beiden Seiten stehen fünf Fahrzeuge und alle wollen hinüber. Bestimmt zuerst die Reihenfolge, sonst geht gar nichts mehr." }
};
const [, , form, idee, ziel, sek = "50", samen = "1"] = process.argv;
if (form === "zusammen") {
  const A = { strecke: [], hin: [], kachel: [], waben: [] }, RANG = [...Object.keys(REIHEN), "schule", "stadt", "markt", "nebel", "strasse", "schiene", "wasser", "luft", "fuss", "alles"];
  for (const f of process.argv.slice(3)) { const d = JSON.parse(readFileSync(f)); A[d.form].push({ stufe: { stadt: 2, strasse: 5 }[d.L.id] ?? 3, ...d.L }); }
  for (const k in A) A[k].sort((a, b) => RANG.indexOf(a.id) - RANG.indexOf(b.id));
  writeFileSync(B + "levels.json", JSON.stringify(A)); for (const k in A) console.log(k, A[k].map(l => `${l.id} ${l.best} Min.`).join(", ")); process.exit(0);
}
const reihig = REIHEN[idee], W0 = welt(reihig ? "kachel" : form), { r } = W0;
/* echte Strasse abwickeln: Umgebung links und rechts, Strassennamen */
function strecke(I) {
  const o = n => W0.ORTE.find(q => q.n === n), a = o(I.ab), b = o(I.bis), A = r.nahes(a.x, a.y, "S", 14)[0], P = r.route(A, r.nahes(b.x, b.y, "S", 14)[0], "S"), T = I.teile.split(" ").map(t => { const [k, x] = t.replace("?", "").split("+"); return { k, x }; }), teile = {};
  T.forEach((t, j) => { if (t.x && !SONDER[t.x].ok(netze([t.k, "m", t.k, "m"]), [t.k, "m", t.k, "m"])) delete t.x; });
  T.forEach((t, j) => {
    const i = P[Math.min(P.length - 2, 2 + j)], d = [0, 1, 2, 3].find(d => r.N.nb(i, d) === P[P.indexOf(i) + 1]) ?? 0, land = j => { const e = r.nass[j] ? "u" : r.land(j); return e; }, seite = [land(r.N.nb(i, (d + 1) % 4)), land(r.N.nb(i, (d + 3) % 4))], g = (x, y) => (!y || x.k === y.k ? x.k : x.x ? x.k : y.x ? y.k : SONDER_BREIT.indexOf(x.k) > SONDER_BREIT.indexOf(y.k) ? x.k : y.k), name = r.name(i);
    teile[j + ",0"] = { q: j, r: 0, rot: 0, t: { e: [g(t, T[j + 1]), seite[0], T[j - 1] ? g(T[j - 1], t) : t.k, seite[1]], s: (i * 7919) % 97, ...(t.x ? { x: t.x } : {}) }, ...(name && j % 3 === 1 ? { orte: [`${name} ${1 + ((i * 31) % 40)}`] } : {}) };
  });
  const [x, y] = r.xy(A); return { teile, x, y };
}
let s = 7919 * +samen + 13; const zz = () => (s = (s * 16807) % 2147483647) / 2147483647, eins = X => X[Math.floor(zz() * X.length)], misch = X => X.map(x => [zz(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const weit = (S, a, b) => { const [p, q] = [a, b].map(k => S.teile[k]), m = t => (r.n === 6 ? [t.q + t.r / 2, t.r * 0.866] : [t.q, t.r]); return Math.hypot(m(p)[0] - m(q)[0], m(p)[1] - m(q)[1]); };
/* Werkzeug für die Ideen: h.f(art, von, zu, via, mehr) stellt ein Fahrzeug auf, h.p eine Person, h.ev eine Störung. Geht etwas nicht, ist der Versuch verloren */
function versuch(I, T0) {
  const S = { n: r.n, ...(reihig ? { form: "strecke" } : {}), teile: { ...T0 }, fz: [], leute: [], grau: I.grau || 0, ...(I.anl ? { anl: 1 } : {}) }, weg = () => { if (process.env.WO) { const k = new Error().stack.split("\n").slice(2, 4).map(l => l.match(/(\d+:\d+)\)?$/)?.[1]).join("<"); WO[k] = (WO[k] || 0) + 1; } throw 0; }; let K = null;
  const auf = z => T0.auf[z] ||= Object.keys(T0).filter(k => F.netzeAuf(S, k).includes(z));
  const h = {
    S, T0, eins, misch, zz, weit: (a, b) => weit(S, a, b), weg, auf,
    rand: z => auf(z).filter(k => { const p = S.teile[k], N = wege(p.t)[z]; return N && [...Array(r.n).keys()].some(b => N.weg.includes((b - p.rot + r.n) % r.n) && !F.nachbar(S, k, b)); }),
    enden: z => auf(z).filter(k => wege(S.teile[k].t)[z]?.weg.length === 1),
    nr: j => j + ",0", mit: x => h.halt("S", x)[0], /* Startplätze von links und von rechts */ enden2: () => { const n = Object.keys(T0).length; return [j => j + ",0", j => n - 1 - j + ",0"]; },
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
  strasse: { stufe: 5, w: 13, luft: 14, lang: 42, zeit: 3000, hoechst: 75, grau: 1, mitte: [23209, 20815], titel: "Postauto im Steinschlag", ort: "Beatenberg",
    text: "Auf zwei Stellen der Bergstrasse rollen immer wieder Steine, und ein Unfall versperrt den Weg. Zwei Postautos, der Milchlastwagen und die Polizei sind weit unterwegs und müssen aneinander vorbei. Niemand bremst von selbst.",
    baue(h) { const E = h.misch(h.rand("S").concat(h.enden("S"))), a = E[0], b = h.zu("bus", a, 15, 25); const bus = h.f("bus", a, b, [], { text: "fährt als Postauto" }), W = h.spur(bus).slice(3, -3), ok = h.misch(W).filter(k => !h.S.teile[k].t.x);
      h.f("lastwagen", b, a, [], { text: "bringt Milch ins Tal" }); h.ev(ok[0], "fels", { alle: 5, dauer: 2 }); const u = ok.find(k => h.weit(k, ok[0]) > 4) || h.weg(); h.ev(u, "unfall"); const v = ok.find(k => h.weit(k, ok[0]) > 3 && h.weit(k, u) > 3) || h.weg(); h.ev(v, "fels", { alle: 7, dauer: 2 });
      const c = E.find(k => k !== a && k !== b && h.weit(k, u) > 6) || h.weg(); h.f("polizei", c, h.eins([a, b]), [], { text: "räumt zuerst den Unfall" }); const d = E.find(k => ![a, b, c].includes(k)) || h.weg(); h.f("bus", d, h.zu("bus", d, 9, 20), [], { text: "fährt als zweites Postauto" }); const g = h.misch(W).find(k => !h.S.teile[k].ev); h.f("auto", g, h.eins([a, b])); } },
  schule: { w: 9, luft: 5, lang: 40, zeit: 3000, hoechst: 70, stufe: 1, grau: 1, mitte: "Spiez", titel: "Schulbus in Spiez", ort: "Spiez",
    text: "Der Schulbus holt zwei Kinder ab. Gleichzeitig kommen das Postauto, die Müllabfuhr und jemand mit dem Velo. Wer lässt den Schulbus durch?",
    baue(h) { const A = h.misch(h.auf("S")), O = A.filter(k => h.S.teile[k].orte), a = A[0], k1 = O.find(k => h.weit(k, a) > 2 && h.weit(k, a) < 6) || h.weg(), k2 = O.find(k => k !== k1 && h.weit(k, k1) > 2 && h.weit(k, k1) < 6) || h.weg(), zu = h.zu("kleinbus", k2, 3, 9); h.f("kleinbus", a, zu, [k1, k2], { text: "fährt als Schulbus", was: { [k1]: "h", [k2]: "h" } });
      const W = h.spur(h.S.fz[0]); const B = h.zz() < 0.4 ? W.at(-3) || h.weg() : A.find(k => h.weit(k, k1) < 5 && ![a, k1, k2, zu].includes(k)) || h.weg(); h.f("bus", B, h.zu("bus", B, 8, 20), [], { text: "fährt als Postauto" }); const g = h.zz() < 0.4 ? zu : A.find(k => h.weit(k, k2) < 5 && ![a, k1, k2, zu, B].includes(k)) || h.weg(); h.f("lastwagen", g, g === zu ? a : h.zu("lastwagen", g, 6, 16), [], { text: "holt den Abfall" }); const v = A.find(k => h.weit(k, k1) < 4 && k !== a && k !== zu && k !== k1) || h.weg(); h.f("velo", v, h.zu("velo", v, 3, 8)); } },
  markt: { w: 9, luft: 6, lang: 40, zeit: 3000, hoechst: 70, stufe: 3, grau: 1, mitte: "Unterseen", titel: "Viele Leute in Unterseen", ort: "Unterseen",
    text: "Am Markt laufen dauernd Leute über die Fussgängerstreifen, und jemand hat sich verletzt. Die Ambulanz muss durch, der Bus hat Verspätung, und zwei Lieferungen stehen im Weg.",
    baue(h) { const A = h.misch(h.auf("S")), br = A.find(k => Ev.moeglich(h.S.teile[k]).includes("verletzt") && !h.S.teile[k].t.e.some(x => "ek".includes(x))) || h.weg(); h.ev(br, "verletzt"); const f = A.find(k => h.weit(k, br) > 3 && h.weit(k, br) < 7) || h.weg(); h.f("ambulanz", f, h.zu("ambulanz", f, 8, 20), [], { text: "hilft zuerst den Verletzten" }); const a = A.find(k => k !== f && h.weit(k, br) > 3), b = h.zu("bus", a, 10, 20); h.f("bus", a, b, [], { text: "hat Verspätung" }); const W = h.spur(h.S.fz[1]); if (!W.includes(br)) h.weg(); const g = h.misch(W.slice(4)).find(k => k !== br && k !== b) || h.weg(); h.f("lastwagen", g, h.zu("lastwagen", g, 6, 18), [], { text: "bringt Gemüse" });
      for (const k of h.misch(W).filter(k => Ev.moeglich(h.S.teile[k]).includes("leute")).slice(0, 2)) h.ev(k, "leute", { alle: 7, dauer: 2 }); const c = A.find(k => ![a, b, f].includes(k)); h.f("pizza", c, h.zu("pizza", c, 4, 10)); } },
  nebel: { w: 11, luft: 7, lang: 42, zeit: 3000, hoechst: 75, stufe: 4, grau: 1, mitte: "Aeschi bei Spiez", titel: "Nebel über Aeschi", ort: "Aeschi",
    text: "Am Hang liegt dicker Nebel, darin fährt man nur langsam. Oben brennt es, unten hat es gekracht. Feuerwehr und Polizei sind unterwegs, Milch und Gäste auch.",
    baue(h) { const A = h.misch(h.auf("S")), a = A[0], b = h.zu("lastwagen", a, 10, 22); h.f("lastwagen", a, b, [], { text: "bringt Milch" }); const W = h.misch(h.spur(h.S.fz[0]).slice(2, -2)).filter(k => Ev.moeglich(h.S.teile[k]).includes("nebel")); h.ev(W[0], "nebel", { von: 0, bis: 25 }); h.ev(W[1], "brand"); h.ev(W[2], "unfall"); if (h.weit(W[1], W[2]) < 2) h.weg(); h.f("feuerwehr", b, a, [], { text: "löscht zuerst den Brand" }); const p = A.find(k => h.weit(k, W[2]) > 2.5 && h.weit(k, W[2]) < 8 && ![a, b].includes(k)) || h.weg(); h.f("polizei", p, h.zu("polizei", p, 6, 20), [], { text: "räumt zuerst den Unfall" }); const c = A.find(k => ![a, b, p].includes(k) && h.weit(k, W[0]) < 8); h.f("kleinbus", c, h.zu("kleinbus", c, 8, 20), [], { text: "bringt Gäste ins Hotel" }); h.f("auto", h.eins(h.spur(h.S.fz[1]).slice(5)), a); } },
  /* viele Strassen: Lieferungen mit Halten, ein Brand, eine Sperre, alle über dieselben Engstellen */
  stadt: { stufe: 2, w: 11, luft: 5, lang: 42, zeit: 3000, hoechst: 75, grau: 1, mitte: [11321, 13626], titel: "Feierabend in Thun", ort: "Thun",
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
const I = reihig || IDEEN[idee], RE = reihig && strecke(I), mitteVon = m => (typeof m === "string" ? (({ x, y }) => [x, y])(W0.ORTE.find(o => o.n === m)) : m), [q, z] = reihig ? [0, 0] : r.qr(r.N.bei(...mitteVon(I.mitte))), T0 = {}; if (reihig) Object.assign(T0, RE.teile); else r.umkreis(T0, q, z, I.w, null); for (const k of ["auf", "gehnetz"]) Object.defineProperty(T0, k, { value: k === "auf" ? {} : null, writable: true, enumerable: false });
/* Hinüber: zwei Gruppen hintereinander, gemischte Fahrzeuge, höchstens ein langsames und ein langes je Seite */
if (I.hin) {
  const n = Object.keys(T0).length, POOL = ["auto", "taxi", "kleinbus", "lastwagen", "toeff", "pizza", "auto"]; let best = null, v = 0;
  for (const ab = Date.now(); Date.now() - ab < +sek * 1000; ) { v++; const S = { n: 4, form: "strecke", teile: { ...T0 }, fz: [], leute: [], grau: 0, hin: true }, A = [0, 1].map(s => misch([I.hin > 2 && (s || zz() < 0.5) ? "bus" : "lastwagen", ...misch(POOL).slice(0, I.hin - 1)]));
    for (let j = 0; j < I.hin; j++) for (const s of [0, 1]) { const x = F.neuesFahrzeug(S, A[s][j], (s ? n - 1 - j : j) + ",0", (s ? 0 : n - 1) + ",0"); if (x && F.platzFrei(S, x)) S.fz.push(x); } if (S.fz.length < 2 * I.hin) continue;
    const E = gruppen(S); if (!E) continue; const H = G.gehnetz(S), g = L.pruefe(S, H, zz, 300, E.t - 1); let p; do p = g.next(); while (!p.done); const t = Math.min(E.t, p.value?.t ?? 999), P = new Set(S.fz.map(x => x.art)).size * 3 - t / 3 + Math.min(10, E.t - t); if (!best || P > best.P) best = { S, t, P, zwei: E.t }; }
  if (!best) { console.log(idee, "nichts gefunden"); process.exit(1); }
  for (const x of best.S.fz) delete x.frist; writeFileSync(ziel, JSON.stringify({ form: "hin", L: { id: idee, titel: I.titel, ort: I.ort, text: I.text, stufe: I.stufe, x: RE.x, y: RE.y, teile: RE.teile, hin: 1, best: best.t, grau: 0, ev: {}, fz: best.S.fz, leute: [] } })); console.log(idee, "Minuten", best.t, "gruppenweise", best.zwei, "Versuche", v, best.S.fz.map(x => x.art).join(",")); process.exit(0);
}
const ab = Date.now(), Z = { v: 0, auf: 0, leicht: 0, geht: 0 }; let best = null; const TOP = [];
while (Date.now() - ab < +sek * 1000) {
  Z.v++; let S; try { S = versuch(I, T0); } catch (e) { if (e) { console.log(e.stack.slice(0, 400)); break; } continue; } if (!S) continue; Z.auf++;
  const lang = [...L.mindestens(S).values()]; if (Math.max(...lang) > (I.lang || 26)) { Z.lang = (Z.lang || 0) + 1; continue; }
  const g = S.fz.length ? gedankenlos(S) : 0; if (g > 0.75) { Z.leicht++; continue; }
  const E = löse(S, I.zeit || 1500); if (!E || E.t > (I.hoechst ? 62 : 45)) { if (process.env.WO) console.log("ungelöst", E?.t, S.fz.map(x => x.art + " " + x.von + ">" + x.zu + " " + F.allein(S, x)).join("; ")); continue; } Z.geht++; const M = L.mindestens(S), alle = [...S.fz, ...S.leute], warten = alle.map(x => E.an.get(x.nr) - (x.nach !== undefined ? E.an.get(x.nach) : 0) - M.get(x.nr)), viele = warten.filter(w => w >= 2).length;
  const P = viele * 3 + Math.min(12, warten.reduce((a, b) => a + Math.max(0, b), 0) / 2) + alle.length * 2 + (1 - g) * 5 - Math.max(0, E.t - (I.hoechst ? 45 : 28)) * 0.7 - Math.max(0, 9 - E.t) * 2;
  TOP.push({ P, S, E, viele, g });
}
/* die beste nehmen, die auch auf einem grösseren Ausschnitt mit Zeiten viermal hintereinander schnell aufgeht, so gut es geht, so wie im Spiel */
const T1 = {}; if (reihig) Object.assign(T1, RE.teile); else r.umkreis(T1, q, z, I.w + 6, null); for (const c of TOP.sort((a, b) => b.P - a.P).slice(0, 12)) {
  for (const x of [...c.S.fz, ...c.S.leute]) x.frist = L.mitLuft(c.E.an.get(x.nr)) + (I.luft || 0); const S = { ...c.S, teile: { ...T1, ...c.S.teile } }, gut = [1, 2, 3, 4].findIndex(() => { const p = löse(S, 1300); return !p || p.spaet; }), zahl = gut < 0 ? 4 : gut; if (zahl > (best?.zahl ?? 1)) best = { ...c, zahl }; if (zahl === 4) break;
}
if (process.env.WO) console.log(Object.entries(WO).sort((a, b) => b[1] - a[1]).slice(0, 5).join(" | "));
if (!best) { console.log(form, idee, "nichts gefunden", JSON.stringify(Z)); process.exit(1); }
{ const { S, E } = best; const ev = Object.fromEntries(Object.entries(S.teile).filter(([, p]) => p.ev).map(([k, p]) => [k, p.ev])); writeFileSync(ziel, JSON.stringify({ form: reihig ? "strecke" : form, L: { id: idee, titel: I.titel, ort: I.ort, text: I.text, stufe: I.stufe, ...(reihig ? { x: RE.x, y: RE.y, teile: RE.teile } : { q, z, w: I.w }), best: E.t, grau: I.grau || 0, ...(I.anl ? { anl: 1 } : {}), ev, fz: S.fz, leute: S.leute } }));
  console.log(form, idee, JSON.stringify(Z), "Minuten", E.t, "sicher", best.zahl, "warten müssen", best.viele, "von", S.fz.length + S.leute.length, "drauflos kommen an", Math.round(best.g * 100) + "%", S.fz.map(x => x.art).join(","), S.leute.map(x => x.art).join(",")); }
