// Eigene Landschaften mit Namen auf diesem Gerät. Ohne Speicher (Handy-Datei) bleiben sie, bis die Seite geschlossen wird.
// av5-landschaften: { id: { name, n, zahl, zeit } }, av5-landschaft-<id>: die Landschaft S
const LISTE = "av5-landschaften",
  EINE = "av5-landschaft-",
  notfall = new Map();
const lies = k => {
  try {
    const v = localStorage.getItem(k);
    if (v != null) return v;
  } catch {
    /* kein Speicher */
  }
  return notfall.get(k) ?? null;
};
const schreib = (k, v) => {
  try {
    localStorage.setItem(k, v);
    notfall.delete(k);
    return true;
  } catch {
    notfall.set(k, v);
    return false;
  }
};
const json = k => {
  try {
    return JSON.parse(lies(k));
  } catch {
    return null;
  }
};
export const liste = () =>
  Object.entries(json(LISTE) || {})
    .map(([id, x]) => ({ id, ...x }))
    .sort((a, b) => b.zeit - a.zeit);
export const lade = id => {
  const S = json(EINE + id);
  return S && S.teile && (S.n === 4 || S.n === 6) ? S : null;
};
export function sichere(id, S, name) {
  const ok = schreib(EINE + id, JSON.stringify(S)),
    L = json(LISTE) || {};
  L[id] = { name, n: S.n, zahl: Object.keys(S.teile).length, zeit: Date.now() };
  return schreib(LISTE, JSON.stringify(L)) && ok;
}
export function loesche(id) {
  const L = json(LISTE) || {};
  delete L[id];
  schreib(LISTE, JSON.stringify(L));
  notfall.delete(EINE + id);
  try {
    localStorage.removeItem(EINE + id);
  } catch {
    /* kein Speicher */
  }
}
export const neueId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export function neuerName(wort) {
  const da = new Set(liste().map(x => x.name));
  if (wort !== "Landschaft" && !da.has(wort)) return wort;
  let i = wort === "Landschaft" ? 1 : 2;
  while (da.has(wort + " " + i)) i++;
  return wort + " " + i;
}
