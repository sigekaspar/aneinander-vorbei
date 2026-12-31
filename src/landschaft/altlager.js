// Karten aus dem alten Baukasten, die noch auf diesem Gerät liegen. Sie werden erst beim Antippen umgewandelt.
// Der alte Speicher bleibt unverändert, damit die Karten auch im bisherigen Spiel bleiben.
import * as A from "./ablage.js";
import { einlagern } from "../bildspeicher.js";
import { wandle } from "./altkarten.js";
const MERK = "av5-landschaften-alt"; // { Schlüssel der alten Karte: id der neuen Landschaft }
const LAGER = [
  ["av-custom-1", "strasse", "Normal"],
  ["av-custom-hin", "hinueber", "Hinüber"],
  ["av4-custom", "welt", "Kachel"],
  ["av4-custom-auf", "auftrag", "Kachel, Aufträge"],
  ["av4-custom-fuss", "fuss", "Zu Fuss"],
  ["av5-waben-meine", "waben", "Wabe"],
  ["av5-waben-meine-auf", "waben-auftrag", "Wabe, Aufträge"],
  ["av5-waben-meine-fuss", "waben-fuss", "Zu Fuss, Wabe"],
  ["av5-fuss-karten-strecke", "fuss", "Zu Fuss, Normal"],
  ["av5-fuss-karten-kachel", "fuss", "Zu Fuss, Kachel"],
  ["av5-fuss-karten-waben", "waben-fuss", "Zu Fuss, Wabe"],
  ["av5-bahn-meine", "bahn", "Schiene"],
  ["av5-kanal-meine", "kanal", "Wasser"],
  ["av5-flug-meine", "flug", "Luft"]
];
export const WORT = Object.fromEntries(LAGER.map(([, art, wort]) => [art, wort]));
const lies = (k, sonst) => {
  try {
    // Die Wabenwelt legte ihre Liste als Text im Text ab
    let v = JSON.parse(localStorage.getItem(k));
    if (typeof v === "string") v = JSON.parse(v);
    return v ?? sonst;
  } catch {
    return sonst;
  }
};
const hash = s => {
  let a = 5381,
    b = 52711;
  for (let i = 0; i < s.length; i++) {
    a = (Math.imul(a, 33) ^ s.charCodeAt(i)) >>> 0;
    b = (Math.imul(b, 31) + s.charCodeAt(i)) >>> 0;
  }
  return a.toString(36) + b.toString(36);
};
const text = k => (typeof k === "string" ? k.replace(/^kennung:.*\r?\n?/m, "") : JSON.stringify(k));
const nameVon = k => (typeof k === "string" ? /^name:\s*(.+)$/m.exec(k)?.[1] : k?.name)?.trim() || "Alte Karte";
export const alsAlt = (art, karte) => ({ key: hash(text(karte)), art, karte, name: nameVon(karte), wort: WORT[art] || art });
// Alle alten Karten, die es noch nicht als Landschaft gibt
export function alte() {
  const schon = lies(MERK, {}),
    da = new Set(A.liste().map(x => x.id)),
    o = new Map();
  for (const [k, art] of LAGER) {
    const L = lies(k, []);
    for (const e of Array.isArray(L) ? L : []) {
      const karte = e?.txt ?? e;
      if (!karte || (typeof karte !== "string" && typeof karte !== "object")) continue;
      const x = alsAlt(art, karte);
      if (!da.has(schon[x.key])) o.set(x.key, x);
    }
  }
  return [...o.values()];
}
// Umwandeln und speichern: { id, S, name, fehlt } oder nur { fehlt }. Schon übernommen: { id }
export function uebernimm(x) {
  const schon = lies(MERK, {});
  if (A.liste().some(l => l.id === schon[x.key])) return { id: schon[x.key], fehlt: [] };
  const o = wandle(x.art, typeof x.karte === "string" ? einlagern(x.karte) : x.karte);
  if (!o.S) return o;
  const id = A.neueId(),
    name = A.neuerName(o.name);
  A.sichere(id, o.S, name);
  try {
    localStorage.setItem(MERK, JSON.stringify({ ...schon, [x.key]: id }));
  } catch {
    /* kein Speicher */
  }
  return { ...o, id, name };
}
