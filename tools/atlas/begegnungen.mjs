/* Sucht an echten Orten Stellen, an denen die eigenen Fahrzeuge nur mit Überlegen aneinander vorbeikommen → spiel/begegnungen.json.gz
   node tools/atlas/begegnungen.mjs <kachel|waben> <Teil> <Teile> <Ziel.json> [Sekunden], danach: … zusammen <alle Teile>
   Aufgenommen wird nur, was mit blossem Losfahren stecken bleibt und sich nach den Regeln des Spiels nachweislich lösen lässt. Neu rechnen, wenn sich das Netz oder die Ausweichstellen ändern */
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { region } from "./spiel/karte.js";
import * as F from "../../src/landschaft/fahrt.js";
const B = "tools/atlas/spiel/", u8 = b => new Uint8Array(b[0] === 31 && b[1] === 139 ? gunzipSync(b) : b), J = f => JSON.parse(readFileSync(B + f)), Jz = f => JSON.parse(gunzipSync(readFileSync(B + f))), [, , form, teil, teile, ziel, sek = "50"] = process.argv;
if (form === "zusammen") {
  const A = { kachel: [], waben: [] }; for (const f of process.argv.slice(3)) { const d = JSON.parse(readFileSync(f)); A[d.form].push(...d.L); }
  const g = gzipSync(JSON.stringify(A), { level: 9 }); writeFileSync(B + "begegnungen.json.gz", g); const zahl = L => [2, 3, 4].map(z => L.filter(b => b.f.length === z).length).join("/"); console.log("kachel", zahl(A.kachel), "waben", zahl(A.waben), "(2/3/4 Fahrzeuge)", g.length, "Bytes"); process.exit(0);
}
const KERN = new Function(readFileSync("tools/atlas/kern.js", "utf8") + ";return KERN")(), D = KERN.lies(u8(readFileSync(B + "oberland.bin"))); D.tief = u8(readFileSync(B + "oberland-netz.gz")); globalThis.__D = D;
const E = Jz("echtes.json.gz"), r = region(KERN, D, Jz("oberland-welten.json.gz"), form === "waben", J("aenderungen.json")[form], J("flug.json")[form], 25, { ...E[form], kreuz: E.kreuz });
let s = 7919 * (+teil + 1); const zz = () => (s = (s * 16807) % 2147483647) / 2147483647, wahl = L => L[Math.floor(zz() * L.length)];
/* einfach losfahren: immer vorwärts, kürzester Weg, keine Ausweichstelle. Wahr, wenn so alle ankommen */
function gedankenlos(S) {
  const rest = F.restMerker(S); let Z = F.lauf(S); for (let t = 0; t < 40 && Z.fz.some(v => v.an === null); t++) {
    for (const v of Z.fz) { if (v.an !== null) continue; for (let i = 0; i < 4; i++) { const A = F.abzweigung(S, v); if (!A || A.jetzt !== undefined) break; F.waehle(S, v, A, A.wahl.map(b => [rest(v.art, { k: A.k, a: A.a, b }, [v.zu]), b]).sort((p, q) => p[0] - q[0])[0][1]); } v.w = F.GAS; }
    Z = F.minute(S, Z).Z;
  }
  return Z.fz.every(v => v.an !== null);
}
const KLEIN = ["auto", "auto", "kleinbus", "taxi"], GROSS = ["lastwagen", "kleinbus", "feuerwehr", "bus"], L = [], ab = Date.now(), ORTE = J("orte.json").map(([n, l, b]) => { const p = (b * 3600 - 169028.66) / 1e4, q = (l * 3600 - 26782.5) / 1e4; /* wie landkarte in main.js */ return { n, x: 2600072.37 + 211455.93 * q - 10938.51 * q * p - 0.36 * q * p * p - 44.54 * q ** 3 - D.x0, y: D.ho - (1200147.07 + 308807.95 * p + 3745.25 * q * q + 76.63 * p * p - 194.56 * q * q * p + 119.79 * p ** 3 - D.y0) }; }).filter(o => o.x > 300 && o.y > 300 && o.x < D.br - 300 && o.y < D.ho - 300).filter((_, j) => j % +teile === +teil), frei = (S, x) => x && F.platzFrei(S, x);
const mitte = o => r.qr(r.N.bei(o.x, o.y));
/* reihum, damit jeder Ort drankommt: zuerst zwei, dann drei, dann vier Fahrzeuge */
for (let runde = 0; Date.now() - ab < +sek * 1000 && runde < 12; runde++) for (const o of ORTE) {
  if (Date.now() - ab > +sek * 1000) break; const schon = L.filter(b => b.o === o.n), zahl = 2 + schon.length; if (zahl > 4) continue; const c = o.S ||= (() => { const [q, z] = mitte(o), t = {}; r.umkreis(t, q, z, 9, null); return { n: r.n, teile: t, fz: [], leute: [] }; })();
  const G = o.E ||= Object.keys(c.teile).filter(k => F.netzeAuf(c, k).includes("S") && c.teile[k].t.e.includes("e")); if (G.length < 6) continue; const S = { ...c, fz: [] }, bis = Date.now() + 700;
  for (let v = 0; v < 12 && Date.now() < bis; v++) {
    S.fz = []; const von = wahl(G), a = wahl(KLEIN), { M, ziele } = F.erreichbar(S, a, von), Z = [...ziele].filter(([, m]) => M.get(m).d >= 5 && M.get(m).d <= 16); if (!Z.length) continue; const zu = wahl(Z)[0], x = F.neuesFahrzeug(S, a, von, zu); if (!frei(S, x)) continue; S.fz.push(x);
    const y = F.neuesFahrzeug(S, zahl > 2 ? wahl(GROSS) : wahl([...KLEIN, "lastwagen"]), zu, von); if (!frei(S, y)) continue; S.fz.push(y);
    for (let i = 2; i < zahl; i++) { const N = Object.keys(S.teile).filter(k => F.netzeAuf(S, k).includes("S") && k !== von && k !== zu && Math.max(Math.abs(k.split(",")[0] - von.split(",")[0]), Math.abs(k.split(",")[1] - von.split(",")[1])) < 7), w = F.neuesFahrzeug(S, wahl(KLEIN), wahl(N), i % 2 ? von : wahl(N)); if (frei(S, w)) S.fz.push(w); }
    if (S.fz.length < zahl || gedankenlos(S)) continue; const t = F.loese(S, zz, 260); if (!t || t > 32) continue;
    /* Name: die Strasse, auf der sich die beiden begegnen */
    const names = {}; const W = r.route(r.ix(...von.split(",").map(Number)), r.ix(...zu.split(",").map(Number)), "S") || []; for (const i of W) { const q = r.name(i); if (q) names[q] = (names[q] || 0) + 1; } const str = Object.entries(names).sort((p, q) => q[1] - p[1])[0]?.[0];
    L.push({ o: o.n, s: str || "", m: t, f: S.fz.map(q => [q.art, q.von, q.zu]) }); break;
  }
}
writeFileSync(ziel, JSON.stringify({ form, L })); console.log(form, teil, [2, 3, 4].map(z => L.filter(b => b.f.length === z).length).join("/"), "von", ORTE.length, Math.round((Date.now() - ab) / 1000) + " s", JSON.stringify(L.slice(0, 2)));
