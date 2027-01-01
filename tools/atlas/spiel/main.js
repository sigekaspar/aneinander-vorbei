/* Die echte Karte im echten Spiel: Ort wählen, dann läuft dort das Spiel (src/landschaft). Beim Fahren wächst die Karte mit (reise.js).
   Lädt nichts nach, ändert die Adresse nie. */
import "../../../src/style.css";
import "../../../src/bau.css";
import { start } from "../../../src/landschaft/spiel.js";
import { BEISPIEL } from "../../../src/landschaft/beispiel.js";
import * as F from "../../../src/landschaft/fahrt.js";
import * as G from "../../../src/landschaft/gehen.js";
import { mitte } from "../../../src/landschaft/regeln.js";
import { gehfeld } from "../../../src/landschaft/gehen.js";
import { region } from "./karte.js";
import { strom } from "./strom.js";
import { reise } from "./reise.js";
import { kamera } from "./kamera.js";
import { cockpit } from "./cockpit.js";
import { wegweiser } from "./wegweiser.js";
import { tafeln } from "./tafeln.js";
import { namen } from "./namen.js";
import { hoehen, hoehenLauf, lies as liesHoehen } from "./hoehen.js";
import { hoehenlinien } from "./hoehenlinien.js";
import { hoch3d } from "./hoch3d.js";
import { fernsicht, liesFern } from "./fernsicht.js";
import { pruefung } from "./pruefung.js";
import { vorschlaege } from "./vorschlag.js";
import LEVELS from "./levels.json";
import ORTSLISTE from "./orte.json";
import FEST from "./aenderungen.json";
import FLUGWEG from "./flug.json";
import kern from "../kern.js?raw";
import uBin from "./oberland.bin?url";
import uNetz from "./oberland-netz.gz?url";
import uHoch from "./oberland-hoehen.gz?url";
import uFern from "./fern.gz?url";
import uWelt from "./oberland-welten.json.gz?url";
import uEcht from "./echtes.json.gz?url";
import uTreff from "./begegnungen.json.gz?url";
import { zielweiser } from "./zielweiser.js";
import { linien, auftraege, auftragFahrt, fahrplanUhr } from "./linien.js";

const KERN = new Function(kern + ";return KERN")(), WEIT = 15, warte = ms => new Promise(r => setTimeout(r, ms)), $ = s => document.querySelector(s);
async function hol(u) {
  let b; if (u.startsWith("data:")) { const s = atob(u.slice(u.indexOf(",") + 1)); b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); } else b = new Uint8Array(await (await fetch(u)).arrayBuffer());
  return b[0] === 31 && b[1] === 139 ? new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()) : b;
}
const app = $("#app"), wahl = $("#wahl"), cv = $("#blatt canvas"), satz = wahl.querySelector("p"), rolle = $("#rolle"), blatt = $("#blatt"), RG = {}, V = vorschlaege();
let D, WD, EC = null, TREFF = null, form = "kachel", ORTE = [], t = null, fluss = null, kam = null, ck = null, R0 = null, fahrt = null, hoch = null, suchliste = null;
const REGION = f => (RG[f] ||= region(KERN, D, WD, f === "waben", FEST[f], FLUGWEG[f], 25, { ...EC[f], kreuz: EC.kreuz, meer })), LI = {}, LINIEN = f => (LI[f] ||= linien(EC, REGION(f), f)), WG = {}, WEGW = f => (WG[f] ||= wegweiser(REGION(f), ORTE, WD));
const landkarte = (l, b) => { const p = (b * 3600 - 169028.66) / 1e4, q = (l * 3600 - 26782.5) / 1e4; return { x: 2600072.37 + 211455.93 * q - 10938.51 * q * p - 0.36 * q * p * p - 44.54 * q ** 3 - D.x0, y: D.ho - (1200147.07 + 308807.95 * p + 3745.25 * q * q + 76.63 * p * p - 194.56 * q * q * p + 119.79 * p ** 3 - D.y0) }; };

/* Höhen: einmal pro Form gerechnet, wenn die erste Karte aufgeht */
let HD = null, FERN = null; const meer = (x, y) => { if (!HD) return 800; const [l, b] = grad(x, y), i = Math.max(0, Math.min(HD.b - 1, Math.round((l - HD.lon) / HD.grad))), j = Math.max(0, Math.min(HD.h - 1, Math.round((HD.lat - b) / HD.grad))); return HD.A[j * HD.b + i]; }; const HO = {}, grad = (x, y) => { let l = 7.7, b = 46.74; for (let k = 0; k < 6; k++) { const p = landkarte(l, b); l += (x - p.x) / 76500; b -= (y - p.y) / 111200; } return [l, b]; }, HOEHEN = f => HD && (HO[f] ||= hoehen(REGION(f), HD, grad));

/* ---------- Übersicht ---------- */
const FARBE = { m: [238, 243, 214], w: [172, 208, 170], u: [205, 232, 200], d: [243, 214, 203], t: [226, 214, 204] };
function uebersicht() {
  const r = REGION("kachel"), N = r.N, s0 = N.RX, z0 = N.RA, b = Math.ceil(D.br / 25), h = Math.ceil(D.ho / 25), c = cv.getContext("2d"), I = new ImageData(b, h);
  for (let z = 0; z < h; z++) for (let s = 0; s < b; s++) {
    const i = (z + z0) * N.W + s + s0; let f = r.nass[i] || N.boden[i] === 1 ? [168, 214, 245] : FARBE[r.land(i)], k = 0; for (let d = 0; d < 4; d++) { const a = r.KL[i * 4 + d]; if (r.GL[i * 4 + d]) k = 9; else if (a && k < 9) k = Math.max(k, 8 - a); }
    if (k === 9) f = [70, 70, 70]; else if (k >= 5) f = k === 7 ? [226, 160, 60] : [140, 140, 140]; else if (k >= 3) f = f.map(v => v * 0.9);
    const p = 4 * (z * b + s); I.data[p] = f[0]; I.data[p + 1] = f[1]; I.data[p + 2] = f[2]; I.data[p + 3] = 255;
  }
  cv.width = b; cv.height = h; c.putImageData(I, 0, 0);
}
let breite = 900; const el = (n, k, x) => { const e = document.createElement(n); if (k) e.className = k; if (x !== undefined) e.textContent = x; return e; }, knopf = (x, tun, k = "") => { const b = el("button", "knopf " + k, x); b.onclick = tun; return b; };
/* Namen: wichtige zuerst, nur wo Platz ist */
function schilder() {
  const S = $("#schilder"), da = [], h = (breite * D.ho) / D.br; S.replaceChildren();
  for (const o of nadeln()) { const x = (o.x / D.br) * breite; let y = (o.y / D.ho) * h; while (da.some(q => Math.hypot(q[0] - x, q[1] - y) < 34)) y += 12; da.push([x, y, 36]); const e = el("button", "nr" + (level0 === o.l.id ? " an" : ""), o.nr); e.style.left = x + "px"; e.style.top = y + "px"; e.setAttribute("aria-label", `Level ${o.nr}: ${o.l.titel}`); e.onclick = v => { v.stopPropagation(); level0 = o.l.id; levels(); }; S.append(e); }
  for (const o of ORTE) { if (o.r > (breite > 2600 ? 3 : breite > 1500 ? 1 : 1)) continue; const x = (o.x / D.br) * breite, y = (o.y / D.ho) * h, w = o.n.length * 8.4 + 20; if (x < w / 2 || x > breite - w / 2 || y < 18 || y > h - 18 || da.some(q => Math.abs(q[0] - x) < (q[2] + w) / 2 + 3 && Math.abs(q[1] - y) < 34)) continue; da.push([x, y, w]); if (wahl.classList.contains("levelwahl")) { const e = el("i", "ort", o.n); e.style.left = x + "px"; e.style.top = y + "px"; S.append(e); continue; } const e = el("button", "", o.n); e.style.left = x + "px"; e.style.top = y + "px"; e.onclick = v => { v.stopPropagation(); waehle(o); }; S.append(e); }
  /* Seen, Flüsse und Gipfel, nur zum Lesen */
  if (EC) for (const [n, x0, y0, art, g] of [...EC.namen.filter(q => q[3] === "see" ? q[4] > (breite > 2600 ? 150 : 900) : breite > 1500 && q[3] === "fluss"), ...(breite > 1500 ? EC.gipfel.filter(q => q[3] > (breite > 2600 ? 900 : 1700)).map(q => ["▲ " + q[0] + (breite > 2600 ? " " + q[3] : ""), q[1], q[2], "berg", 0]) : [])]) { const x = (x0 / D.br) * breite, y = (y0 / D.ho) * h, w = n.length * 7.6 + 10; if (x < w / 2 || x > breite - w / 2 || y < 18 || y > h - 18 || da.some(q => (q[3] === n && Math.hypot(q[0] - x, q[1] - y) < 420) || (Math.abs(q[0] - x) < (q[2] + w) / 2 + 4 && Math.abs(q[1] - y) < 28))) continue; da.push([x, y, w, n]); const e = el("i", art === "berg" ? "berg" : "nass", n); e.style.left = x + "px"; e.style.top = y + "px"; S.append(e); }
  for (const [p, k] of [[von, ""], [nach, " ziel"]]) if (p) { const e = el("div", "nadel" + k); e.style.left = (100 * p.x) / D.br + "%"; e.style.top = (100 * p.y) / D.ho + "%"; S.append(e); }
}
function zoom(f, px = rolle.clientWidth / 2, py = rolle.clientHeight / 2) {
  const min = Math.max(rolle.clientWidth, 340), neu = Math.max(min, Math.min(9000, breite * f)), q = neu / breite, x = (rolle.scrollLeft + px) * q - px, y = (rolle.scrollTop + py) * q - py; breite = neu; blatt.style.width = neu + "px"; rolle.scrollTo(x, y); clearTimeout(zoom.t); zoom.t = setTimeout(schilder, 120);
}
const zeigAuf = o => rolle.scrollTo((o.x / D.br) * breite - rolle.clientWidth / 2, ((o.y / D.ho) * breite * D.ho) / D.br - rolle.clientHeight / 2);
wahl.querySelectorAll("[data-zoom]").forEach(b => (b.onclick = () => zoom(+b.dataset.zoom)));
let fing = 0; const ab = e => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
rolle.addEventListener("touchstart", e => { if (e.touches.length === 2) fing = ab(e); }, { passive: true });
rolle.addEventListener("touchmove", e => { if (e.touches.length !== 2 || !fing) return; e.preventDefault(); const a = ab(e), k = rolle.getBoundingClientRect(); if (Math.abs(a / fing - 1) < 0.03) return; zoom(a / fing, (e.touches[0].clientX + e.touches[1].clientX) / 2 - k.left, (e.touches[0].clientY + e.touches[1].clientY) / 2 - k.top); fing = a; }, { passive: false });
rolle.addEventListener("wheel", e => { if (!e.ctrlKey) return; e.preventDefault(); const k = rolle.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * 0.004), e.clientX - k.left, e.clientY - k.top); }, { passive: false });

/* ---------- Start und Ziel wählen ---------- */
let von = null, nach = null, sucheZiel = false; const FAHRT = [["auto", "Auto", "S"], ["bus", "Gelenkbus", "S"], ["velo", "Velo", "S"], ["ic", "Intercity", "G"], ["zug", "Regiozug", "G"], ["boot", "Kursschiff", "F"], ["propeller", "Propellerflugzeug", "L"], ["jet", "Jet", "L"], ["helikopter", "Helikopter", "L"], ["zeppelin", "Zeppelin", "L"]], km = (a, b) => Math.round(Math.hypot(a.x - b.x, a.y - b.y) / 100) / 10;
/* Beispielflug: Flugzeuge beginnen und enden auf der Piste, Helikopter und Zeppelin bleiben in der Luft */
const flugEnden = (r, a, b, art) => { const f = r.FLUG; if (!f) return null; const l = f.P.length, nah = o => { const w = i => { const [x, y] = r.xy(i); return Math.hypot(x - o.x, y - o.y); }; return w(f.P[f.start >> 1]) < 1500 ? 0 : w(f.P[l - (f.ziel >> 1)]) < 1500 ? 1 : -1; }, u = nah(a), v = nah(b); if (u < 0 || v < 0 || u === v) return null; const frei = art === "helikopter" || art === "zeppelin", E = frei ? [f.P[f.start + 3], f.P[l - f.ziel - 4]] : [f.P[0], f.P[l - 1]]; return u ? E.reverse() : E; };
/* Geht es zur gewürfelten Adresse nicht durch, eine andere nehmen */
const auftragSuche = (a, r) => { const s = reise({ fahrt: {} }, r, () => null, null).strecke, o = von; let best = null; /* kurze Wege vorziehen: über 150 Stücke nochmals würfeln */ for (let i = 0; i < 6 && a; i++) { const f = auftragFahrt(a, r, s); if (f && (!best || f.l.P.length < best.l.P.length)) best = f; if (best && best.l.P.length <= 150) return best; a = auftraege(EC, r, form, o || a.o).find(b => b.wer === a.wer); } return best; };
/* Aneinander vorbei: geprüfte Stellen in der Nähe (begegnungen.mjs), die nächsten zwei je Zahl der Fahrzeuge */
const ZAHL = { 2: "Zwei", 3: "Drei", 4: "Vier" }, treffen = o => { const r = REGION(form); return TREFF[form].map(b => { const [q, z] = b.f[0][1].split(",").map(Number), [x, y] = r.xy(r.ix(q, z)); return { ...b, q, z, x, y, d: Math.hypot(x - o.x, y - o.y) }; }).filter(b => b.d < 5000).sort((a, b) => a.d - b.d).filter((b, i, L) => L.slice(0, i).filter(c => c.f.length === b.f.length).length < 2).sort((a, b) => a.f.length - b.f.length).map(b => ({ ...b, titel: `${ZAHL[b.f.length]} Fahrzeuge: ${b.s || b.o}${b.s && b.o !== o.n ? ", " + b.o : ""}` })); };
let gefragt = null; const ANFANG = "Tippe an, wo du beginnen willst, oder suche den Ort.";
function waehle(o) { if (wahl.classList.contains("levelwahl")) return; level0 = null; $("#treffer").replaceChildren(); if (sucheZiel && von) { nach = o; sucheZiel = false; } else { von = o; nach = null; } karte(); }
function karte() {
  if (wahl.classList.contains("levelwahl") && !von) { if (level0 || wunsch?.liste) return levels(); } wahl.classList.remove("levelwahl");
  const K = $("#karte0"); K.classList.remove("liste"); K.replaceChildren(); K.hidden = !von; $("#flug").hidden = !!von; schilder(); if (!von) { satz.textContent = wunsch?.was === "bauen" ? "Tippe einen Ort an. Was du dort baust, wird ein Vorschlag für die Gesamtkarte." : wunsch?.zusatz ? "Tippe einen Ort an. Dort warten Aufträge." : ANFANG; $("#flug").hidden = !!wunsch && wunsch.was !== "frei"; return; }
  const zu = knopf("Abbrechen", () => { von = nach = null; sucheZiel = false; karte(); });
  if (sucheZiel) { satz.textContent = "Wohin soll es gehen? Tippe das Ziel an oder suche es."; K.append(el("b", "", "Start: " + von.n), zu); return; }
  if (!nach && wunsch?.was === "bauen") { satz.textContent = "Hier bauen?"; K.append(el("b", "", von.n), knopf("Hier bauen", async () => { if (await spiele(von.x, von.y, von.n)) t.$('[data-modus="bauen"]').click(); }, "haupt"), zu); return; }
  if (!nach) { satz.textContent = "Hier spielen oder weit fahren?"; K.append(el("b", "", von.n), knopf("Hier spielen", () => spiele(von.x, von.y, von.n), "haupt"), knopf("Aneinander vorbei …", () => { const L = treffen(von); kleine(L.length ? "Alle Fahrzeuge steuerst du. Wer wartet, wer weicht aus?" : "Hier in der Nähe gibt es keine enge Stelle.", L.map(b => knopf(b.titel, () => spiele(b.x, b.y, b.o, null, b)))); }), knopf("Weit fahren …", () => { sucheZiel = true; karte(); }));
    let tunAuftrag; const LB = LINIEN(form).bei(von).filter(h => von.linie === undefined || h.i === von.linie), kleine = (t, L) => { satz.textContent = t; K.classList.add("liste"); K.replaceChildren(el("b", "", von.n), ...L, knopf("Zurück", () => { delete von.linie; karte(); })); };
    const ab = h => { const f = LINIEN(form).fahrt(h.i, h.j); return knopf(`${f.titel}${von.n.endsWith(h.name) ? "" : `, ab «${h.name}»`}${f.abText ? `, ${f.abText} Uhr` : ""}`, () => spiele(von.x, von.y, von.n, f)); };
    if (LB.length) K.append(knopf(LB.length === 1 ? LINIEN(form).titel(LB[0].i) : `Linie fahren … (${LB.length})`, () => LB.length === 1 ? spiele(von.x, von.y, von.n, LINIEN(form).fahrt(LB[0].i, LB[0].j)) : kleine("Welche Linie fährst du?", LB.map(ab))));
    K.append(knopf("Auftrag …", tunAuftrag = () => { const r = REGION(form), L = auftraege(EC, r, form, von); kleine(L.length ? "Welchen Auftrag nimmst du?" : "Hier in der Nähe gibt es keine Aufträge.", L.map(a => knopf(a.titel, async () => { satz.textContent = "Der Weg wird gesucht …"; await warte(30); const f = auftragSuche(a, r); if (f) spiele(von.x, von.y, von.n, f); else satz.textContent = "Dafür führt hier kein Weg durch. Nimm einen anderen Auftrag."; }))); }), zu); if (wunsch?.zusatz && von !== gefragt) { gefragt = von; tunAuftrag(); } return; }
  const r = REGION(form), da = {}; for (const z of "SGF") { const a = r.nahes(von.x, von.y, z, z === "S" ? 14 : 34), b = r.nahes(nach.x, nach.y, z, z === "S" ? 14 : 34); da[z] = a && b && a[0] !== b[0] && (r.route(a[0], b[0], z) || []).length > 4 ? [a[0], b[0]] : null; }
  satz.textContent = "Womit fährst du?"; K.append(el("b", "", `${von.n} bis ${nach.n}, ${String(km(von, nach)).replace(".", ",")} km Luftlinie`));
  const wo = (art, z) => (z === "L" ? flugEnden(r, von, nach, art) : da[z]), L = FAHRT.filter(f => wo(f[0], f[2])); if (!L.length) satz.textContent = "Dazwischen führt hier kein Weg."; for (const [art, n, z] of L) K.append(knopf(n, () => spiele(von.x, von.y, von.n, { art, z, a: wo(art, z)[0], b: wo(art, z)[1], name: nach.n }), art === "auto" ? "haupt" : "")); K.append(zu);
}
cv.onclick = e => { const b = cv.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width) * D.br, y = ((e.clientY - b.top) / b.height) * D.ho; let n = null, d = 1e9; for (const o of ORTE) { const l = Math.hypot(o.x - x, o.y - y); if (l < d) { d = l; n = o; } } waehle({ x, y, n: d < 400 ? n.n : "Bei " + n.n }); };
const flach = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
$("#suche input").oninput = e => {
  const q = flach(e.target.value.trim()), T = $("#treffer"); T.replaceChildren(); if (q.length < 2) return;
  if (!suchliste) { const r = REGION("kachel"); suchliste = ORTE.map(o => ({ ...o, f: flach(o.n) })); for (const [n, i] of r.strassen()) { const [x, y] = r.xy(i); let b = null, d = 1e9; for (const o of ORTE) if (o.r < 2) { const l = Math.hypot(o.x - x, o.y - y); if (l < d) { d = l; b = o; } } suchliste.push({ x, y, n: `${n}, ${b.n}`, f: flach(n), r: 5 }); }
    for (const f in FEST) for (const p of Object.values(FEST[f])) for (const n of (p && p.orte) || []) { const R = REGION(f), [x, y] = R.xy(R.ix(p.q, p.r)); suchliste.push({ x, y, n, f: flach(n), r: 4 }); }
    for (const [q, z, n] of EC.kachel.orte) { const [x, y] = r.xy(r.ix(q, z)); suchliste.push({ x, y, n, f: flach(n), r: 4 }); } const HS = new Set(); for (const h of LINIEN("kachel").alle()) { if (h.j === 0) suchliste.push({ x: h.x, y: h.y, n: h.name, z: LINIEN("kachel").titel(h.i) + ", ab " + h.name, f: flach(LINIEN("kachel").titel(h.i)), r: 2, linie: h.i }); if (HS.has(h.name)) continue; HS.add(h.name); suchliste.push({ x: h.x, y: h.y, n: h.name, z: "Haltestelle " + h.name, f: flach(h.name), r: 4 }); } }
  const L = suchliste.filter(o => o.f.includes(q)).sort((a, b) => (a.f.startsWith(q) ? 0 : 1) - (b.f.startsWith(q) ? 0 : 1) || a.r - b.r || a.n.localeCompare(b.n)).slice(0, 12);
  for (const o of L) { const b = el("button", "", o.z || o.n); b.onclick = () => { e.target.value = ""; e.target.blur(); if (breite < 1800) zoom(1800 / breite); zeigAuf(o); waehle(o); }; T.append(b); } if (!L.length) T.append(el("button", "", "Nichts gefunden"));
};

/* ---------- Eine Karte öffnen ---------- */
/* Fahrzeuge und Leute mit den Regeln des Spiels verteilen, nahe beieinander, damit sie sich begegnen */
function besetze(S, x, y) {
  const nah = (a, b) => { const T = {}; for (const [k, p] of Object.entries(S.teile)) { const [u, v] = mitte(S.n, p.q, p.r); if (Math.max(Math.abs(u - x), Math.abs(v - y)) < 150 * a + b) T[k] = p; } return { n: S.n, teile: T, fz: [], leute: [] }; };
  let s = (Math.random() * 2147483646) | 1; const zz = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const T = nah(5, 0), ab = performance.now(); for (const n of F.verteile(T, 6, zz)) if (performance.now() - ab > 2500 && n > 2) break;
  const U = nah(4, 20); S.fz = T.fz; S.leute = G.verteileLeute(U, G.gehnetz(U), 4, zz); S.grau = 1;
}
/* Solange die Übersicht offen ist, in kleinen Portionen vorarbeiten: Höhen und Trottoirs rund um den gewählten Ort. Sonst wartet man beim ersten Öffnen auf dem Handy viele Sekunden */
let vorlauf = null, vorFuer = "";
function* vorarbeiten(f, o) {
  const r = REGION(f); yield; if (!HO[f]) { const L = hoehenLauf(r, HD, grad); let q; while (!(q = L.next()).done) { yield; if (HO[f]) break; } HO[f] ||= q.value; }
  const [q0, z0] = r.qr(r.N.bei(o.x, o.y)), F = []; for (let z = -WEIT; z <= WEIT; z++) for (let q = -WEIT; q <= WEIT; q++) F.push([q * q + z * z, q0 + (r.n === 6 ? q - Math.floor(z / 2) : q), z0 + z]); for (const [, q, z] of F.sort((a, b) => a[0] - b[0])) { const p = r.eins(q, z, {}); if (p) gehfeld(p.t); yield; }
}
setInterval(() => {
  if (wahl.hidden || !ORTE.length || wahl.classList.contains("laedt")) return; const o = von || ORTE.find(q => q.n === "Thun"), k = form + o.x + "," + o.y; if (k !== vorFuer) { vorFuer = k; vorlauf = vorarbeiten(form, o); } if (!vorlauf) return;
  const ab = performance.now(); try { do if (vorlauf.next().done) { vorlauf = null; break; } while (performance.now() - ab < 12); } catch (e) { vorlauf = null; console.error(e); }
}, 30);
/* Muster-Levels (levels.mjs): ein Level ist ein Ort auf der Karte mit Fahrzeugen, Auftrag und Störungen */
/* wunsch: Wahl auf der Startseite des Spiels (beispiel.mjs), { form, vm, zusatz, was }. Ohne sie zeigt die Übersicht alle Levels der Form */
let level0 = null, aktLevel = null, wunsch = null; const STRASSEN = ["schule", "stadt", "markt", "nebel", "strasse"], artVon = l => (STRASSEN.includes(l.id) || l.teile ? "strasse" : l.id), ARTEN = { strasse: "Strasse", schiene: "Schiene", wasser: "Wasser", luft: "Luft", fuss: "Zu Fuss", alle: "Alles zusammen" }, FORMN = { strecke: "Normal", hin: "Hinüber", kachel: "Kachel", waben: "Wabe" };
const ortVon = l => { if (l.teile) return { x: l.x, y: l.y, n: l.ort }; const r = REGION(form), [x, y] = r.xy(r.ix(l.q, l.z)); return { x, y, n: l.ort }; }, starte = l => { const o = ortVon(l); return spiele(o.x, o.y, l.titel, null, null, l); };
let gruppe = null; const gruppen = () => (wunsch ? [wunsch.form === "normal" ? (wunsch.zusatz ? "hin" : "strecke") : form] : [form, "strecke", "hin"]), liste = g => LEVELS[g].filter(l => !wunsch || artVon(l) === (wunsch.vm === "alle" ? "alles" : wunsch.vm));
const nadeln = () => (wahl.classList.contains("levelwahl") && gruppe ? liste(gruppe).map((l, i) => ({ ...ortVon(l), nr: i + 1, l })) : []);
/* wie die Levelwahl im Spiel: oben die Karte mit nummerierten Nadeln, darunter die Levels */
function levels() {
  const K = $("#karte0"), G = gruppen(); if (!G.includes(gruppe)) gruppe = G[0]; const L = liste(gruppe), l = L.find(q => q.id === level0); wahl.classList.add("levelwahl"); $("#treffer").replaceChildren(); K.hidden = false; $("#flug").hidden = true; K.replaceChildren(); K.classList.toggle("liste", !l);
  const waehl = q => { level0 = q.id; levels(); }, zu = knopf("Zurück", () => { von = null; wahl.classList.remove("levelwahl"); karte(); });
  if (!l) {
    satz.textContent = "Welches Level spielt ihr?"; if (G.length > 1) { const P = el("div", "paar"); for (const g of G) { const b = el("button", "", FORMN[g]); b.setAttribute("aria-pressed", g === gruppe); b.onclick = () => { gruppe = g; levels(); }; P.append(b); } K.append(P); }
    K.append(...L.map((q, i) => { const b = knopf("", () => waehl(q), "level"), x = el("span"), a = artVon(q); x.append(el("b", "", q.titel), el("small", "", `${!wunsch && a !== "strasse" ? (ARTEN[a] || ARTEN.alle) + ", " : ""}${q.ort}, rund ${q.best} Spielminuten`)); const s = el("i", "", "●".repeat(q.stufe) + "○".repeat(5 - q.stufe)); s.title = `Schwierigkeit ${q.stufe} von 5`; b.append(el("em", "", i + 1), x, s); return b; }), ...(wunsch ? [] : [zu])); /* mit Startseite führt ‹ zurück */
    schilder(); const P = L.map(ortVon), X = P.map(p => p.x), Y = P.map(p => p.y), b = Math.max(...X) - Math.min(...X), h = Math.max(...Y) - Math.min(...Y); if (P.length) { zoom(Math.min((rolle.clientWidth * D.br) / (b + 5000), (rolle.clientHeight * D.br) / (h + 5000), 4200) / breite); zeigAuf({ x: (Math.min(...X) + Math.max(...X)) / 2, y: (Math.min(...Y) + Math.max(...Y)) / 2 }); schilder(); } return;
  }
  satz.textContent = l.text; schilder(); zeigAuf(ortVon(l)); K.append(el("b", "", `${L.indexOf(l) + 1}. ${l.titel}, ${l.ort}`), knopf("Spielen", () => starte(l), "haupt"), knopf("Andere Levels", () => { level0 = null; levels(); }));
}
let urS = null; /* Stand beim Öffnen, um Änderungen zu finden */
async function spiele(x, y, name, fern, treff, level) {
  wahl.classList.add("laedt"); satz.textContent = "Die Karte wird gelegt …"; await warte(40);
  try {
    for (let i = 0; t && t.$("#fahr").inert && i < 60; i++) await warte(40); /* laufende Minute zu Ende */
    const reihe = level && level.teile, f0 = reihe ? "strecke" : form, r = REGION(form); if (!r.N.drin(r.N.bei(x, y)) || x < 0 || y < 0 || x > D.br || y > D.ho) throw new Error("Hier ist die Karte zu Ende.");
    if (!t) { app.style.visibility = "visible"; start(app, { form: f0, heim: zurueck }); t = window.__t; richteEin(); }
    if (reihe) { /* ein Streifen aus der echten Strasse, ohne die Landkarte ringsum */ R0 = fahrt = null; hoch.neu(); for (const k of ["__nachMinute", "__gegen", "__rat", "__uhr"]) globalThis[k] = null; } else { if (!R0 || R0.n !== r.n) fahrt = null; R0 = r; HOEHEN(form); hoch.neu(); if (!fahrt || fahrt.r !== r) { fahrt = reise(t, r, () => V.von(form), fluss); fahrt.r = r; } fahrt.ohne(); fahrt.an(); fahrt.navi = !(fern && fern.auftrag); navi.setAttribute("aria-pressed", fahrt.navi); /* bei Aufträgen wählt ihr jede Abzweigung selbst */ }
    globalThis.__uhr = typeof fern?.ab === "number" ? fahrplanUhr(fern.ab, fern.ende) : null;
    const i = fern ? fern.a ?? r.ix(...fern.l.P[0].split(",").map(Number)) : r.N.bei(x, y), [q, z] = r.qr(i), S = { n: r.n, teile: {}, fz: [], leute: [] }, c = reihe ? [0, 0] : mitte(r.n, q, z); if (reihe) Object.assign(S, { n: 4, form: "strecke", teile: JSON.parse(JSON.stringify(level.teile)), ...(level.hin ? { hin: true } : {}) }); else r.umkreis(S.teile, q, z, WEIT + (fern ? 2 : 0), V.von(form));
    if (fern) { S.grau = 2; if (!fahrt.plane(S, fern.art, fern.a, fern.b, fern.z, fern.name, fern.l)) throw new Error(fern.z === "G" ? "Der Zug müsste unterwegs die Richtung wechseln. Fahre in zwei Stücken oder nimm ein anderes Fahrzeug." : "Von hier führt damit kein Weg dorthin. Nimm ein anderes Fahrzeug."); } else if (treff) { for (const [art, a, b] of treff.f) { const x = F.neuesFahrzeug(S, art, a, b); if (!x || !F.platzFrei(S, x)) throw new Error("Hier wurde die Karte geändert. Nimm eine andere Stelle."); S.fz.push(x); } S.grau = 0; } else if (level) {
      const weg = () => { throw new Error("Hier hast du die Karte geändert. Dieses Level geht nur auf der unveränderten Karte."); }; for (const [k, ev] of Object.entries(level.ev)) S.teile[k] ? (S.teile[k] = { ...S.teile[k], ev: { ...ev } }) : weg(); /* eigene Fassung, sonst brennt es auch im nächsten Level */
      for (const q of level.fz) { const x = F.neuesFahrzeug(S, q.art, q.von, q.zu, q.via); if (!x || !F.platzFrei(S, x)) weg(); S.fz.push(JSON.parse(JSON.stringify(q))); } S.leute = JSON.parse(JSON.stringify(level.leute)); globalThis.__level = level; S.grau = level.grau; if (level.anl) S.anl = level.anl;
    } else besetze(S, ...c);
    for (let i = 0; i < 60 && t.fahrt.bewegt?.(); i++) await warte(50);
    const alt = t.S ? t.A.liste().filter(q => /^Beispiel/.test(q.name)).map(q => q.id) : []; sicht("2"); BEISPIEL[f0] = S;
    if (t.$('[data-modus="spielen"]').getAttribute("aria-pressed") === "true") t.$('[data-modus="bauen"]').click();
    aktLevel = level || null;
    t.beispiel(f0); alt.forEach(id => t.A.loesche(id)); /* nicht jede besuchte Karte aufheben */
    if (!reihe) for (const p of Object.values(t.S.teile)) p.t = r.teilen(p.t); /* gleiche Stücke nur einmal, auch die schon vorbereiteten */
    urS = new Set(Object.keys(t.S.teile)); t.$('[data-modus="spielen"]').click(); t.$("#titel").textContent = fern ? fern.titel || "Nach " + fern.name : treff ? treff.titel : level ? level.titel : name || "Karte"; wahl.hidden = true; app.style.visibility = "visible"; await warte(120);
    t.W.anim.clear(); t.W.x = c[0]; t.W.z = c[1]; t.W.d = fern && fern.z === "L" ? 1300 : treff ? 1900 : 2600; const b = t.$("#wer button"); if (fern && t.S.fz[0] && fahrt.plan.j < fahrt.plan.P.length - 1) t.S.fz[0].fern = fern.name; if (b) b.click(); if (fern) t.fahrt.zeige(); kam.folgen = !level;
    t.$("#sag").textContent = level ? level.hin ? "Wer fährt zuerst? Macht die Reihenfolge ab." : "Niemand bremst von selbst. Schaut voraus!" : "Gute Fahrt! Niemand bremst von selbst.";
    if (level) { /* zuerst das ganze Level zeigen, ab «Los!» der gewählten Figur folgen */ t.W.anim.clear(); const P = [...level.fz, ...level.leute].flatMap(q => [q.von, q.zu]).concat(Object.keys(level.ev)).map(k => mitte(S.n, ...k.split(",").map(Number))), X = P.map(p => p[0]), Y = P.map(p => p[1]), u = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)], W = t.W; W.x = (u[0] + u[1]) / 2; W.z = (u[2] + u[3]) / 2; W.d = Math.max(900, (u[3] - u[2] + 330) / 0.4987, ((u[1] - u[0] + 260) / 0.4987) * (W.h / W.w)); if (reihe) { /* lange Strasse: nah beginnen, bei der gewählten Figur. «Alles zeigen» zeigt die ganze */ const q = level.fz[0], m = parseInt(q.von), v = Math.sign(parseInt(q.zu) - m); W.d = Math.max(1300, (900 / 0.4987) * (W.h / W.w)); W.x = (m + v * 2) * 150; W.z = 0; } W.neu(); } fluss.fertig();
  } catch (e) { satz.textContent = e.message; console.error(e); return false; } finally { globalThis.__level = null; wahl.classList.remove("laedt"); }
  von = nach = null; karte(); return true;
}
/* ---------- Benchmark ---------- */
async function messen(dauer, nur) {
  const K = $("#messen"), x = el("span"); let halt = false; K.className = "klein"; K.hidden = false; K.replaceChildren(x, knopf("Abbrechen", () => { halt = true; x.textContent = "Wird beendet …"; }));
  const E = await pruefung({ form: () => form, spiele, weiter, stopp, sicht, t: () => t, ORTE: () => ORTE, REGION, flugEnden, tempo: () => text()[0]?.was || "" }, s => (x.textContent = s), () => halt, dauer, nur);
  zurueck(); K.className = ""; const T = el("table"), z = (a, k = "td") => { const q = el("tr"); a.forEach(v => q.append(el(k, "", v))); T.append(q); }; z(["Stufe", "Bilder/s", "längstes"], "th"); for (const e of E.stufen) z([`${e.nr} ${e.name}`, e.fehler ? "Fehler" : String(e.bilder_pro_s).replace(".", ","), e.fehler ? "" : e.laengstes_ms + " ms"]);
  const datei = () => { const a = el("a"), u = URL.createObjectURL(new Blob([JSON.stringify(E, null, 1)], { type: "text/plain" })); a.href = u; a.download = `Benchmark 17 ${form === "waben" ? "Waben" : "Kacheln"}.txt`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); };
  K.replaceChildren(el("h1", "", "Benchmark fertig"), el("p", "", "Sichere das Ergebnis und lade die Datei im Chat hoch."), T, knopf("Als Datei sichern", datei, "haupt"), " ", knopf("Schliessen", () => (K.hidden = true))); return E;
}
$("#mess").onclick = () => messen();
function merkeVorschlag() {
  if (!t || !urS || !R0) return 0; /* Störungen eines Levels sind keine Änderung an der Karte */ const S = aktLevel ? { ...t.S, teile: { ...t.S.teile } } : t.S; if (aktLevel) for (const [k, ev] of Object.entries(aktLevel.ev)) if (S.teile[k]?.ev?.art === ev.art) { S.teile[k] = { ...S.teile[k] }; delete S.teile[k].ev; } const n = V.merke(form, S, urS, (q, z) => R0.eins(q, z, null)); return n;
}
/* Anschluss an die Startseite des Spiels: Sie schickt die Wahl, ‹ führt dorthin zurück */
const heim = () => parent.postMessage({ atlas: "heim" }, "*"); let bereit = false, post = null;
function menue(w) {
  post = w; if (!bereit) return; if (!wahl.hidden === false) zurueck(); $("#heim0").hidden = false; level0 = von = nach = null; sucheZiel = false; V.zahl(); const f = w.form === "wabe" ? "waben" : w.form === "kachel" ? "kachel" : form; form = f; wahl.querySelectorAll("[data-form]").forEach(q => q.setAttribute("aria-pressed", q.dataset.form === f));
  wunsch = { ...w, liste: w.was === "spielen" && !(w.zusatz && w.form !== "normal") }; $(".kopf .paar").hidden = wunsch.liste; $("h1").textContent = w.was === "frei" ? "Berner Oberland" : w.was === "bauen" ? "Bauen" : w.vm === "alle" ? "Alles zusammen" : `${ARTEN[w.vm]} ${{ normal: "Normal", kachel: "Kachel", wabe: "Wabe" }[w.form]}${w.zusatz ? (w.form === "normal" ? ", Hinüber" : ", Aufträge") : ""}`; if (wunsch.liste) return levels(); wahl.classList.remove("levelwahl"); karte(); zoom(1500 / breite); zeigAuf(ORTE.find(o => o.n === "Thun"));
}
addEventListener("message", e => { if (e.source === parent && parent !== window && e.data?.atlasWahl) menue(e.data.atlasWahl); });
$("#heim0").onclick = heim;
function zurueck() { stopp(); sicht("2"); if (t.$('[data-modus="bauen"]').getAttribute("aria-pressed") === "true") merkeVorschlag(); wahl.hidden = false; zeigVorschlaege(); karte(); }
function zeigVorschlaege() {
  const K = $("#vor"), n = V.zahl(); K.hidden = !n; K.replaceChildren(); if (!n) return;
  const weg = knopf("Verwerfen", () => { if (weg.textContent !== "Wirklich weg?") return void (weg.textContent = "Wirklich weg?"); V.leere(); zeigVorschlaege(); }); K.append(el("span", "", n === 1 ? "1 Änderungsvorschlag" : n + " Änderungsvorschläge"), knopf("Als Datei sichern", () => V.sichere()), weg);
}

/* ---------- Ergänzungen an der Bedienung des Spiels ---------- */
const kmh = () => { const q = text().find(q => q.b.getAttribute("aria-pressed") === "true"), m = q && /(\d+) km\/h/.exec(q.was); return m ? +m[1] : 0; };
let art = "2", folge, navi;
function sicht(a) {
  if (!t) return; if (a === "c" && !kam.ort()) a = "3"; if (a === art) return; const alt = art; art = a; if (alt === "c") ck.aus(); if (a === "c" && !ck.an()) { art = a = "3"; }
  if (a !== "c") { t.W.schraeg = t.fahrt.S && fahrt && fahrt.plan && fahrt.plan.z === "L" ? 1.3 : 0.98; t.W.ansicht(a === "3"); } t.$("#karte").classList.toggle("sitz", a === "c"); zeigSicht();
}
function zeigSicht() { for (const b of t.$("#sicht").children) b.setAttribute("aria-pressed", b.dataset.sicht === art); folge.hidden = art === "c"; folge.setAttribute("aria-pressed", kam.folgen); t.$("#ganz").hidden = art === "c"; }
function richteEin() {
  const P0 = t.$('[data-modus="spielen"]');
  fluss = strom(t.W); const holH = () => R0 && HOEHEN(R0.n === 6 ? "waben" : "kachel"); hoch = hoch3d(t.W, holH); kam = kamera(t); hoch.fern = fernsicht(t.W, () => R0, holH, FERN, grad, landkarte, [D.br, D.ho], () => t.$('[data-modus="spielen"]').getAttribute("aria-pressed") === "true"); hoch.gewaehlt = () => { const o = kam.ort(); return o ? o.m : null; }; hoch.wer = () => { const o = (kam.folgen || t.W.sitz) && kam.ort(); return o ? o.m : null; };
  ck = cockpit(t, kam, () => { const S = t.fahrt.S || t.S, Z = t.fahrt.Z, v = Z && Z.fz.find(q => q.nr === kam.wer), x = S.fz.find(q => q.nr === kam.wer), P = fahrt && fahrt.plan && v && v.nr === fahrt.plan.nr ? fahrt.plan.P.slice(fahrt.plan.c, fahrt.plan.c + 16) : [], m = k => { const [a, b] = k.split(",").map(Number); return mitte(S.n, a, b); }; return { S, weg: P.length ? P.map(m) : v ? v.weg.map(g => m(g.k)) : [], ziel: x && S.teile[x.zu] ? m(x.zu) : null, name: x ? x.fern || "" : "" }; }, kmh);
  kam.vorBild(() => { if (!kam.ort()) { setTimeout(() => sicht("3")); return; } ck.mit(); }); kam.bei(() => zeigSicht());
  const stil = el("style"); stil.textContent = ".sitz #marken,.sitz #schilder{display:none}#mehr button[aria-pressed=true]{background:#ffe7a3}#sicht button{padding-left:10px;padding-right:10px}#fahrtun{flex-wrap:nowrap;justify-content:space-between;border-top:1.5px solid #ddd;margin-top:10px;padding-top:14px}#fahrtun button{flex:0 1 auto;font-size:18px}#fahrtun .haupt{flex:0 1 48%;margin-left:auto}header{justify-content:flex-start}#titel{margin-left:auto;font-size:16px}@media(max-width:759px){#modus button{font-size:16px;padding:2px 7px}#heim{min-width:38px;padding:2px 6px}}"; t.$("#app").before(stil);
  const wegw = () => R0 && { r: R0, g: WEGW(R0.n === 6 ? "waben" : "kachel") }; tafeln(t, wegw, k => fluss.soll.has(k), () => { const v = t.fahrt.Z && t.fahrt.S && t.fahrt.Z.fz.find(q => q.nr === kam.wer); return v && { S: t.fahrt.S, v }; }, holH); namen(t, () => EC, () => R0, () => hoch.fern, () => { const o = kam.ort(); return o && { f: o.f, nr: kam.wer }; }); const HL = hoehenlinien(t.W, holH, k => fluss.soll.has(k)), male = t.W.male; t.W.male = function (...a) { if (this.anim.size && fahrt) fahrt.voraus(2); if (R0) HL.male(R0, fluss.soll.size); male.apply(this, a); };
  const S = t.$("#sicht"), c = document.createElement("button"); S.children[0].textContent = "Oben"; c.dataset.sicht = "c"; c.textContent = "Cockpit"; S.append(c); for (const b of S.children) { b.onclick = null; b.addEventListener("click", () => sicht(b.dataset.sicht)); }
  zielweiser(t, kam, () => fahrt && fahrt.plan, () => R0, () => R0 && V.von(R0.n === 6 ? "waben" : "kachel"), () => wahl.hidden && P0.getAttribute("aria-pressed") === "true");
  /* nach einem App-Wechsel steht das Cockpit neu auf */
  t.$("#c").addEventListener("webglcontextrestored", () => { if (art === "c") { sicht("3"); setTimeout(() => sicht("c"), 300); } });
  let tipp = 0; globalThis.__halt = stopp; t.$("#fahr").addEventListener("click", e => { const k = e.target.closest("button"); if (k && !k.closest("#fahrtun")) tipp = performance.now(); }, true);
  t.$("#fahrtun").addEventListener("click", e => { const k = e.target.closest("button"); if (!k) return; if (k.matches(".haupt,.weiter") && performance.now() - tipp < 450) { e.stopPropagation(); return; } /* gleich nach einem anderen Knopf: aus Versehen */ if (/fahren|Minute/.test(k.textContent) && !/zurück/.test(k.textContent)) kam.folgen = true; }, true);
  folge = document.createElement("button"); folge.textContent = "Folgen"; folge.onclick = () => (kam.folgen = !kam.folgen); navi = document.createElement("button"); navi.textContent = "Navi"; navi.onclick = () => { fahrt.navi = !fahrt.navi; navi.setAttribute("aria-pressed", fahrt.navi); }; navi.setAttribute("aria-pressed", true); t.$("#mehr").prepend(navi, folge);
  t.$("#ganz").addEventListener("click", () => (kam.folgen = false), true);
  t.$("#titel").onclick = zurueck; t.$("#titel").title = "Zur Übersicht";
  const B = t.$('[data-modus="bauen"]'), P = t.$('[data-modus="spielen"]'); const G0 = t.$('[data-modus="gestalten"]'); t.$("#modus").after(t.$("#titel"));
  G0.addEventListener("click", () => { stopp(); if (art === "c") sicht("3"); c.hidden = true; kam.folgen = false; if (wahl.hidden) merkeVorschlag(); });
  B.addEventListener("click", () => { stopp(); if (art === "c") sicht("3"); c.hidden = true; kam.folgen = false; if (!wahl.hidden) return; t.$("#sag").textContent = "Was du hier änderst, wird ein Vorschlag für die Gesamtkarte."; });
  P.addEventListener("click", () => { c.hidden = false; if (!wahl.hidden) return; const n = merkeVorschlag(); if (n) t.$("#sag").textContent = n === 1 ? "1 Änderung als Vorschlag gemerkt." : n + " Änderungen als Vorschlag gemerkt."; });
  /* Beim Weiterfahren gleichmässig und schneller, sonst wie im Spiel */
  const bewege = t.W.bewege; t.W.bewege = function (dauer, f, ende) { if (!laeuft || dauer !== 1500) return bewege.call(this, dauer, f, ende); const flug = fahrt && fahrt.plan && fahrt.plan.z === "L"; return bewege.call(this, art === "c" ? (flug ? 1200 : 1000) : art === "3" ? (flug ? 1100 : 700) : flug ? 700 : 480, s => f(s <= 0 ? 0 : s >= 1 ? 1 : 0.5 - Math.sin(Math.asin(1 - 2 * s) / 3)), ende); };
  zeigSicht();
}

/* ---------- Weiter fahren: mehrere Minuten, bis jemand etwas entscheiden muss ---------- */
let laeuft = 0; const stopp = () => (laeuft = 0);
const text = () => [...t.$("#wer").querySelectorAll("button")].map(b => ({ b, wer: b.querySelector("b")?.textContent, was: b.querySelector("small")?.textContent || "" }));
function grund(vorher) {
  const L = text(), w = L.find(q => q.was === "wohin?"); if (w) return `Wohin fährt ${w.wer}? Tippe ${w.wer} an.`;
  const s = L.find(q => q.was === "steht" && vorher && vorher.some(v => v.wer === q.wer && v.was !== "steht")); if (s) return `${s.wer} kommt nicht weiter.`;
  const da = L.find(q => /^da um/.test(q.was) && vorher && vorher.some(v => v.wer === q.wer && !/^da um/.test(v.was))); if (da) return `${da.wer} ist angekommen.`;
  return "";
}
async function weiter() {
  if (laeuft) return stopp(); const nr = (laeuft = performance.now()); knopfWeiter();
  for (let i = 0; i < 3000 && laeuft === nr; i++) {
    const vor = text(), b = [...t.$("#fahrtun").querySelectorAll("button")].find(b => /(Minute|Stück) fahren/.test(b.textContent)); if (!b) break; b.click(); do await new Promise(r => requestAnimationFrame(r)); while (t.$("#fahr").inert && laeuft === nr); knopfWeiter();
    const g = grund(vor); if (g) { t.$("#sag").textContent = g; break; } if (vor.every((v, j) => v.was === "steht" && text()[j]?.was === "steht")) break; if (fahrt && fahrt.plan) t.$("#sag").textContent = `${fahrt.halt() ? `Nächster Halt: ${fahrt.halt()}. ` : ""}Noch ${(fahrt.rest() / 1000).toFixed(1).replace(".", ",")} km bis ${fahrt.plan.name}.`;
  }
  if (laeuft === nr) laeuft = 0; knopfWeiter();
}
/* Knopf neben «1 Minute fahren» (bei Linien «Ein Stück fahren»), wenn ein Fahrzeug gewählt ist und niemand abbiegen muss (wer zu Fuss ist, wartet so lange) */
function knopfWeiter() {
  const T = t && t.$("#fahrtun"); if (!T) return; navi.hidden = !(fahrt && fahrt.plan); let k = T.querySelector(".weiter"); const m = [...T.querySelectorAll("button")].find(b => /(Minute|Stück) fahren/.test(b.textContent)), an = m && (laeuft || !text().some(q => q.was === "wohin?" || (/^noch \d+ Schritt/.test(q.was) && q.b.getAttribute("aria-pressed") === "true")));
  if (!an) return k && k.remove(); if (!k) { k = document.createElement("button"); k.className = "weiter"; k.onclick = weiter; T.append(k); } const s = laeuft ? "Anhalten" : "Weiter fahren"; if (k.textContent !== s) k.textContent = s;
}
setInterval(() => wahl.hidden && knopfWeiter(), 250);

/* ---------- Beginn ---------- */
(async () => {
  try {
    const [b, n, w, h, f, e, b2] = await Promise.all([hol(uBin), hol(uNetz), hol(uWelt), hol(uHoch), hol(uFern), hol(uEcht), hol(uTreff)]); TREFF = JSON.parse(new TextDecoder().decode(b2)); EC = JSON.parse(new TextDecoder().decode(e)); FERN = liesFern(f); HD = liesHoehen(h); D = KERN.lies(b); D.tief = n; WD = JSON.parse(new TextDecoder().decode(w));
    const drin = o => o.x > 0 && o.y > 0 && o.x < D.br && o.y < D.ho; V.bereinige(FEST); ORTE = [...ORTSLISTE.map(([n, l, b, r]) => ({ n, r, ...landkarte(l, b) })), ...WD.bahnhof.filter(q => q[2]).map(([x, y, n]) => ({ n: "Bahnhof " + n, x, y, r: 3 }))].filter(drin).sort((a, b) => a.r - b.r);
    /* die beiden Flugplätze, nur zum Suchen und für den Knopf */
    const PI = WD.flug.piste.map(p => ({ x: (p[0] + p[p.length - 2]) / 2, y: (p[1] + p[p.length - 1]) / 2, r: 4 })); ORTE.push({ ...PI[1], n: "Flugplatz Thun" }, { ...PI[0], n: "Flugplatz Reichenbach" });
    $("#levels").onclick = () => { level0 = null; wunsch = null; levels(); };
    $("#flug button:not(#mess):not(#levels)").onclick = () => { sucheZiel = false; von = ORTE.find(o => o.n === "Flugplatz Thun"); nach = ORTE.find(o => o.n === "Flugplatz Reichenbach"); zeigAuf(von); karte(); };
    uebersicht(); const o = ORTE.find(o => o.n === "Thun"); zoom(1500 / breite); zeigAuf(o); zeigVorschlaege(); karte(); bereit = true; if (parent !== window) parent.postMessage({ atlas: "da" }, "*"); if (post) menue(post);
  } catch (e) { satz.textContent = "Die Karte lässt sich nicht öffnen: " + e.message; console.error(e); }
})();
wahl.querySelectorAll("[data-form]").forEach(b => (b.onclick = async () => { satz.textContent = "Einen Moment …"; wahl.querySelectorAll("[data-form]").forEach(q => q.setAttribute("aria-pressed", q === b)); await warte(30); form = b.dataset.form; REGION(form); karte(); }));
window.__karte = { LEVELS, starte, LINIEN, treffen, get TREFF() { return TREFF; }, vorlauf: () => [vorFuer, !!vorlauf, Object.keys(HO), !!von, wahl.hidden], get EC() { return EC; }, auftraege: o => auftraege(EC, REGION(form), form, o), auftragFahrt: a => auftragSuche(a, REGION(form)), messen, spiele, waehle, REGION, flugEnden, sicht, V, zurueck, weiter, text, setzForm: f => (form = f), get form() { return form; }, get t() { return t; }, get fluss() { return fluss; }, get kam() { return kam; }, get reise() { return fahrt; }, get ORTE() { return ORTE; }, HOEHEN, get laeuft() { return laeuft; } };
