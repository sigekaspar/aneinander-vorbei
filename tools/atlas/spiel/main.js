/* Die echte Karte im echten Spiel: Ort antippen, dann öffnet sich dort eine Karte im Spiel (src/landschaft). Lädt nichts nach, ändert die Adresse nie. */
import "../../../src/style.css";
import "../../../src/bau.css";
import { start } from "../../../src/landschaft/spiel.js";
import { BEISPIEL } from "../../../src/landschaft/beispiel.js";
import * as F from "../../../src/landschaft/fahrt.js";
import * as G from "../../../src/landschaft/gehen.js";
import { mitte } from "../../../src/landschaft/regeln.js";
import { region } from "./karte.js";
import { strom } from "./strom.js";
import kern from "../kern.js?raw";
import uBin from "../thun-spiez.bin?url";
import uNetz from "../thun-spiez-kacheln.gz?url";
import uWelt from "../thun-spiez-welten.json.gz?url";

const KERN = new Function(kern + ";return KERN")(), B = 30, H = 30, warte = ms => new Promise(r => setTimeout(r, ms));
async function hol(u) {
  let b; if (u.startsWith("data:")) { const s = atob(u.slice(u.indexOf(",") + 1)); b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); } else b = new Uint8Array(await (await fetch(u)).arrayBuffer());
  return b[0] === 31 && b[1] === 139 ? new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()) : b;
}
const PLAETZE = [["Thun Bahnhof", 7.6297, 46.7549], ["Thun Altstadt", 7.6281, 46.7598], ["Steffisburg", 7.6354, 46.7775], ["Hünibach", 7.6484, 46.7471], ["Oberhofen", 7.6687, 46.7314], ["Gunten", 7.7016, 46.7135], ["Goldiwil", 7.664, 46.7632], ["Thierachern", 7.575, 46.7543], ["Amsoldingen", 7.5815, 46.7281], ["Einigen", 7.6466, 46.7107], ["Spiez Bahnhof", 7.68, 46.6864], ["Faulensee", 7.6994, 46.6779], ["Wimmis", 7.6368, 46.6734], ["Reutigen", 7.6237, 46.6943]];
const app = document.getElementById("app"), wahl = document.getElementById("wahl"), cv = wahl.querySelector("canvas"), satz = wahl.querySelector("p"), RG = {};
let D, WD, form = "kachel", ORTE, t = null, fluss = null, letzte = null;
const REGION = f => (RG[f] ||= region(KERN, D, WD, f === "waben"));

/* ---------- Übersicht ---------- */
const FARBE = { m: [238, 243, 214], w: [172, 208, 170], u: [205, 232, 200], d: [243, 214, 203], t: [226, 214, 204] };
function uebersicht() {
  const N = REGION("kachel").N, r = REGION("kachel"), s0 = N.RX, z0 = N.RA, b = Math.ceil(D.br / 25), h = Math.ceil(D.ho / 25), c = cv.getContext("2d"), I = new ImageData(b * 2, h * 2);
  for (let z = 0; z < h; z++) for (let s = 0; s < b; s++) {
    const i = (z + z0) * N.W + s + s0; let f = r.nass[i] || N.boden[i] === 1 ? [168, 214, 245] : FARBE[r.land(i)], k = 0; for (let d = 0; d < 4; d++) { const a = r.KL[i * 4 + d]; if (r.GL[i * 4 + d]) k = 9; else if (a && k < 9) k = Math.max(k, 8 - a); }
    if (k === 9) f = [70, 70, 70]; else if (k >= 5) f = k === 7 ? [226, 160, 60] : [140, 140, 140]; else if (k >= 3) f = f.map(v => v * 0.86);
    for (const o of [0, 1, 2 * b, 2 * b + 1]) { const p = 4 * ((z * 2 * b + s) * 2 + o); I.data[p] = f[0]; I.data[p + 1] = f[1]; I.data[p + 2] = f[2]; I.data[p + 3] = 255; }
  }
  cv.width = b * 2; cv.height = h * 2; c.putImageData(I, 0, 0);
}
function schilder() {
  const S = document.getElementById("schilder"); S.replaceChildren(); ORTE.forEach(o => { const e = document.createElement("button"); e.textContent = o.n; e.style.left = (100 * o.x) / D.br + "%"; e.style.top = (100 * o.y) / D.ho + "%"; e.onclick = v => { v.stopPropagation(); spiele(o.x, o.y, o.n); }; S.append(e); });
}

/* ---------- Eine Karte öffnen ---------- */
/* Fahrzeuge und Leute mit den Regeln des Spiels verteilen, nahe beieinander, damit sie sich begegnen */
function besetze(S, x, y) {
  const nah = (a, b) => { const T = {}; for (const [k, p] of Object.entries(S.teile)) { const [u, v] = mitte(S.n, p.q, p.r); if (Math.max(Math.abs(u - x), Math.abs(v - y)) < 150 * a + b) T[k] = p; } return { n: S.n, teile: T, fz: [], leute: [] }; };
  let s = (Math.random() * 2147483646) | 1; const zz = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const T = nah(5, 0), ab = performance.now(); for (const n of F.verteile(T, 6, zz)) if (performance.now() - ab > 2500 && n > 2) break;
  const U = nah(4, 20); S.fz = T.fz; S.leute = G.verteileLeute(U, G.gehnetz(U), 4, zz); S.grau = 1;
}
async function spiele(x, y, name) {
  wahl.classList.add("laedt"); satz.textContent = "Die Karte wird gelegt …"; await warte(40);
  try {
    const r = REGION(form), S = r.ausschnitt(x, y, B, H), i = r.N.bei(x, y), mx = Object.values(S.teile), c = mitte(S.n, ...(() => { const [s, z] = [(i % r.N.W) - r.N.RX, Math.floor(i / r.N.W) - r.N.RA]; return form === "waben" ? [s - (z - (z & 1)) / 2, z] : [s, z]; })());
    if (!mx.length) throw new Error("Hier ist die Karte zu Ende.");
    besetze(S, ...c); letzte = { x, y, name };
    if (!t) { app.style.visibility = "visible"; start(app, { form, heim: zurueck }); t = window.__t; fluss = strom(t.W); }
    const alt = t.S && t.A.liste().filter(q => /^Beispiel/.test(q.name)).map(q => q.id); BEISPIEL[form] = S;
    if (t.$('[data-modus="fahren"]').getAttribute("aria-pressed") === "true") t.$('[data-modus="bauen"]').click();
    t.beispiel(form); alt.forEach(id => t.A.loesche(id)); /* nicht jede besuchte Karte aufheben */
    /* gleiche Stücke zusammenlegen, damit das Spiel sie nur einmal ausrechnet */
    const M = new Map(); for (const p of Object.values(t.S.teile)) { const k = JSON.stringify(p.t); M.has(k) ? (p.t = M.get(k)) : M.set(k, p.t); }
    t.$('[data-modus="fahren"]').click(); t.$("#titel").textContent = name || "Thun–Spiez"; wahl.hidden = true; app.style.visibility = "visible"; await warte(120); t.W.anim.clear(); t.W.x = c[0]; t.W.z = c[1]; t.W.d = 2600; anfang(); fluss.fertig();
  } catch (e) { satz.textContent = e.message; console.error(e); return; } finally { wahl.classList.remove("laedt"); }
  satz.textContent = "Tippe an, wo du spielen willst.";
}
function zurueck() { stopp(); wahl.hidden = false; satz.textContent = "Tippe an, wo du spielen willst."; }
/* Zuerst jemanden zu Fuss oder das erste Fahrzeug zeigen */
function anfang() { const b = t.$("#wer button"); if (b) b.click(); }

/* ---------- Weiter fahren: mehrere Minuten, bis jemand etwas entscheiden muss ---------- */
let laeuft = 0; const stopp = () => (laeuft = 0);
const text = () => [...t.$("#wer").querySelectorAll("button")].map(b => ({ b, wer: b.querySelector("b")?.textContent, was: b.querySelector("small")?.textContent || "" }));
function grund(vorher) {
  const L = text(), w = L.find(q => q.was === "wohin?"); if (w) return [w, `Wohin fährt ${w.wer}?`];
  const s = L.find(q => q.was === "steht" && vorher && vorher.some(v => v.wer === q.wer && v.was !== "steht")); if (s) return [s, `${s.wer} kommt nicht weiter.`];
  const da = L.find(q => /^da um/.test(q.was) && vorher && vorher.some(v => v.wer === q.wer && !/^da um/.test(v.was))); if (da) return [null, `${da.wer} ist angekommen.`];
  return null;
}
async function weiter() {
  if (laeuft) return stopp(); const nr = (laeuft = performance.now());
  for (let i = 0; i < 40 && laeuft === nr; i++) {
    const vor = text(), b = [...t.$("#fahrtun").querySelectorAll("button")].find(b => /Minute fahren/.test(b.textContent)); if (!b) break; b.click(); do await warte(60); while (t.$("#fahr").inert && laeuft === nr);
    const g = grund(vor); if (g) { if (g[0]) { const q = text().find(v => v.wer === g[0].wer); q && q.b.click(); } t.$("#sag").textContent = g[1]; break; }
    if (vor.every((v, j) => v.was === "steht" && text()[j]?.was === "steht")) break;
  }
  if (laeuft === nr) laeuft = 0; knopf();
}
/* Knopf neben «1 Minute fahren», wenn ein Fahrzeug gewählt ist und niemand abbiegen muss (wer zu Fuss ist, wartet so lange) */
function knopf() {
  const T = t && t.$("#fahrtun"); if (!T) return; let k = T.querySelector(".weiter"); const m = [...T.querySelectorAll("button")].find(b => /Minute fahren/.test(b.textContent)), an = m && (laeuft || !text().some(q => q.was === "wohin?" || (/^noch \d+ Schritt/.test(q.was) && q.b.getAttribute("aria-pressed") === "true")));
  if (!an) return k && k.remove(); if (!k) { k = document.createElement("button"); k.className = "haupt weiter"; k.onclick = weiter; T.append(k); } const s = laeuft ? "Anhalten" : "Weiter fahren"; if (k.textContent !== s) k.textContent = s;
}
setInterval(() => wahl.hidden && knopf(), 250);

/* ---------- Beginn ---------- */
(async () => {
  try {
    const [b, n, w] = await Promise.all([hol(uBin), hol(uNetz), hol(uWelt)]); D = KERN.lies(b); D.tief = n; WD = JSON.parse(new TextDecoder().decode(w));
    ORTE = PLAETZE.map(([n, l, b]) => { const p = (b * 3600 - 169028.66) / 1e4, q = (l * 3600 - 26782.5) / 1e4; return { n, x: 2600072.37 + 211455.93 * q - 10938.51 * q * p - 0.36 * q * p * p - D.x0, y: D.ho - (1200147.07 + 308807.95 * p + 3745.25 * q * q + 76.63 * p * p - 194.56 * q * q * p + 119.79 * p ** 3 - D.y0) }; });
    uebersicht(); schilder(); satz.textContent = "Tippe an, wo du spielen willst."; const o = ORTE[0], R = document.getElementById("rolle"); R.scrollTo((o.x / D.br) * cv.clientWidth - R.clientWidth / 2, (o.y / D.ho) * cv.clientHeight - R.clientHeight / 2);
  } catch (e) { satz.textContent = "Die Karte lässt sich nicht öffnen: " + e.message; console.error(e); }
})();
cv.onclick = e => { const b = cv.getBoundingClientRect(); spiele(((e.clientX - b.left) / b.width) * D.br, ((e.clientY - b.top) / b.height) * D.ho, ""); };
wahl.querySelectorAll("[data-form]").forEach(b => (b.onclick = () => { form = b.dataset.form; wahl.querySelectorAll("[data-form]").forEach(q => q.setAttribute("aria-pressed", q === b)); }));
window.__karte = { spiele, REGION, get t() { return t; }, get fluss() { return fluss; }, get ORTE() { return ORTE; }, setzForm: f => (form = f), weiter, text, get letzte() { return letzte; } };
