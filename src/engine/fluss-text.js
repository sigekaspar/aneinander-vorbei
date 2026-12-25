/* Zeilen «netzort:» und «sendung:» lesen (src/engine/fluss.js); eigene Datei, weil welt.js sie beim Einlesen braucht */
export function netzortLesen(val) {
  const q = val.split("|").map(s => s.trim()),
    o = { name: q[0], art: (q[1] || "").toLowerCase(), innen: null, rand: null };
  if (!o.name || !["zug", "schiff", "flugzeug"].includes(o.art) || !q[2]) return null;
  for (const teil of q.slice(2)) {
    const r = teil.match(/^rand\s+([NESW])\s+(\d+)\s+(\d+)$/i),
      m = teil.match(/^([NESW])\s+(.*)$/i);
    if (r) o.rand = { seite: r[1].toUpperCase(), x: +r[2], y: +r[3] };
    else if (m)
      (o.innen = o.innen || {})[m[1].toUpperCase()] = m[2].split(",").map(s => {
        const [x, y] = s.trim().split(/\s+/).map(Number);
        return [x, y];
      });
    else return null;
  }
  return o;
}
export function sendungLesen(val) {
  const q = val.split("|").map(s => s.trim());
  if (q.length < 3) return null;
  const etappen = q[2].split(",").map(s => {
    const m = s.trim().match(/^([\wäöü/]+)\s*:\s*(.*?)\s*(?:→|->)\s*(.*)$/);
    return m ? { art: m[1].toLowerCase(), von: m[2].trim(), nach: m[3].trim() } : null;
  });
  if (etappen.some(e => !e)) return null;
  return { icon: q[0], name: q[1], etappen, text: q[3] || "" };
}
