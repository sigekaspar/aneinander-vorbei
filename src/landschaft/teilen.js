// Eigene Landschaften online teilen. Der Text ist wie bei den früheren Karten aufgebaut («name:», «bilddaten:»),
// darum laufen Zeichnungen, Umbenennen in der Verwaltung und Sicherung gleich.
// Was von anderen kommt, wird geprüft, bevor es auf das Gerät darf.
import * as R from "./regeln.js";
import * as F from "./fahrt.js";
import * as G from "./gehen.js";
import * as Ev from "./ereignis.js";
import * as Anl from "./anlagen.js";
import { ARTEN, SONDER } from "./teile.js";
import { lies } from "./paket.js";
export const ART = "landschaft",
  HOECHST = 600000; // Zeichen, mehr nimmt die Sammlung nicht an
const TEILE = 3000,
  WEICHEN = ["wl", "wr"];
// bilder: { Schlüssel: { u: Bild, v: Richtung } }
export function alsText(S, name, bilder = {}) {
  const v = Object.fromEntries(Object.entries(bilder).map(([k, b]) => [k, b.v || 0]));
  return [
    "name: " + name.replace(/\s+/g, " "),
    "landschaft: " + JSON.stringify({ v: 1, S, bilder: v }),
    ...Object.entries(bilder).map(([k, b]) => `bilddaten: ${k} ${b.u}`)
  ].join("\n");
}
// Nur einfache Werte, nichts Tiefes und keine langen Texte
function sauber(x, tief = 0) {
  if (tief > 9) throw new Error("zu tief");
  if (typeof x === "string") return x.slice(0, 200);
  if (x === null || typeof x === "boolean" || Number.isFinite(x)) return x;
  if (Array.isArray(x)) return x.slice(0, 500).map(y => sauber(y, tief + 1));
  if (typeof x !== "object") throw new Error("fremder Wert");
  return Object.fromEntries(
    Object.entries(x)
      .filter(([k]) => k !== "__proto__")
      .map(([k, y]) => [k, sauber(y, tief + 1)])
  );
}
const eigen = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
// Liefert eine geprüfte Kopie oder null
export function geprueft(S0) {
  try {
    const S = sauber(S0),
      ganz = Number.isInteger,
      P = Object.entries(S.teile);
    if (![4, 6].includes(S.n) || !P.length || P.length > TEILE) return null;
    if (S.form !== undefined && (S.form !== "strecke" || S.n !== 4)) return null;
    for (const [k, p] of P) {
      const t = p.t;
      if (!ganz(p.q) || !ganz(p.r) || Math.abs(p.q) > 9999 || Math.abs(p.r) > 9999 || k !== R.key(p.q, p.r)) return null;
      if (S.form && p.r) return null;
      if (!ganz(p.rot) || p.rot < 0 || p.rot >= S.n || !Number.isFinite(t.s)) return null;
      if (!Array.isArray(t.e) || t.e.length !== S.n || !t.e.every(e => typeof e === "string" && eigen(ARTEN, e))) return null;
      if (t.x !== undefined && !(typeof t.x === "string" && (WEICHEN.includes(t.x) || eigen(SONDER, t.x)))) return null;
      if (t.a !== undefined && typeof t.a?.name !== "string") return null;
      if (p.orte && !(Array.isArray(p.orte) && p.orte.every(o => typeof o === "string"))) return null;
      if (p.bild && !(Array.isArray(p.bild) && p.bild.every(b => typeof b?.k === "string"))) delete p.bild;
    }
    for (const p of Object.values(S.teile))
      if (
        !R.nachbarn(S, p.q, p.r).every((k, i) => {
          const e = R.kante(S.n, p.t, p.rot, i);
          return !k || k === e || (!ARTEN[k].netz && !ARTEN[e].netz);
        })
      )
        return null;
    for (const f of ["fz", "leute"]) if (S[f] !== undefined && !Array.isArray(S[f])) return null;
    // Was nicht fahren oder gehen kann, fällt weg, gleich wie nach einem Umbau
    Ev.pruefe(S);
    F.pruefeFz(S);
    G.pruefeLeute(S, G.gehnetz(S));
    Anl.pruefe(S);
    return S;
  } catch {
    return null;
  }
}
// Text einer geteilten Landschaft → { S, name, bilder } oder null
export function ausText(t) {
  const o = lies(t),
    S = o && geprueft(o.S);
  if (!S) return null;
  const bilder = {};
  for (const [, k, u] of String(t).matchAll(/^bilddaten:\s*(\w+)\s+(data:image\/\S+)\s*$/gm)) bilder[k] = { u, v: +o.bilder?.[k] || 0 };
  return { S, name: (/^name:\s*(.+)$/m.exec(t)?.[1] || "Landschaft").trim().slice(0, 40) || "Landschaft", bilder };
}

// ---------- Was dieses Gerät geteilt und geholt hat
// av5-landschaften-online: { Nummer online: { id: hier, eigen: 1, text: Prüfzahl des hochgeladenen Stands } | { id, zeit: Stand der geholten Karte } }
const MERK = "av5-landschaften-online";
const alle = () => {
  try {
    return JSON.parse(localStorage.getItem(MERK)) || {};
  } catch {
    return {};
  }
};
const schreib = o => {
  try {
    localStorage.setItem(MERK, JSON.stringify(o));
    return true;
  } catch {
    return false;
  }
};
export const zahl = s => {
  let a = 5381;
  for (let i = 0; i < s.length; i++) a = (Math.imul(a, 33) ^ s.charCodeAt(i)) >>> 0;
  return a.toString(36) + s.length.toString(36);
};
export const online = nr => alle()[nr];
// Unter welcher Nummer ist diese Landschaft von hier aus geteilt?
export const nummer = id => Object.entries(alle()).find(([, x]) => x.eigen && x.id === id)?.[0];
export const merke = (nr, x) => schreib({ ...alle(), [nr]: x });
export function vergiss(nr) {
  const o = alle();
  delete o[nr];
  schreib(o);
}
