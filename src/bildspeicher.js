/* Zeichnungen getrennt vom Welttext speichern.
   Im Browser-Speicher steht im Leveltext statt «bilddaten: id data:image/…» nur «bilddaten: id #schlüssel»;
   das Bild selbst liegt einmal unter «av-bild-schlüssel». Gleiche Bilder in mehreren Welten brauchen so nur einmal Platz,
   und Speichern schreibt nur noch den kurzen Text.
   Im Spiel, beim Teilen und im Mehrspiel ist der Text immer vollständig (einlagern beim Laden). */
const PRE = "av-bild-";

function hash(s) {
  let a = 0x811c9dc5,
    b = 5381;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193);
    b = (Math.imul(b, 33) + c) | 0;
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36) + s.length.toString(36);
}

/* vor dem Speichern: Bilder auslagern (ist der Speicher voll, bleibt das Bild im Text) */
export function auslagern(t) {
  if (typeof t !== "string" || t.indexOf("bilddaten:") < 0) return t;
  return t
    .split("\n")
    .map(l => {
      const m = l.match(/^bilddaten:\s*(\S+)\s+(data:image\/\S+)\s*$/);
      if (!m) return l;
      const h = hash(m[2]);
      try {
        if (localStorage.getItem(PRE + h) !== m[2]) localStorage.setItem(PRE + h, m[2]);
      } catch (e) {
        return l;
      }
      return `bilddaten: ${m[1]} #${h}`;
    })
    .join("\n");
}

/* nach dem Laden: Bilder wieder einsetzen */
export function einlagern(t) {
  if (typeof t !== "string" || t.indexOf("bilddaten:") < 0) return t;
  return t
    .split("\n")
    .map(l => {
      const m = l.match(/^bilddaten:\s*(\S+)\s+#(\w+)\s*$/);
      if (!m) return l;
      let u = null;
      try {
        u = localStorage.getItem(PRE + m[2]);
      } catch (e) {}
      return u ? `bilddaten: ${m[1]} ${u}` : l;
    })
    .join("\n");
}

export const auslagernListe = a => (Array.isArray(a) ? a.map(t => auslagern(t)) : a);
export const einlagernListe = a => (Array.isArray(a) ? a.map(t => einlagern(t)) : a);

/* Bilder löschen, auf die kein gespeicherter Text mehr zeigt */
export function aufraeumen() {
  try {
    const used = new Set(),
      bilder = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k.startsWith(PRE)) {
        bilder.push(k);
        continue;
      }
      const v = localStorage.getItem(k) || "";
      if (v.indexOf("bilddaten:") < 0) continue;
      const re = /bilddaten:\s*\S+\s+#(\w+)/g;
      let m;
      while ((m = re.exec(v))) used.add(PRE + m[1]);
    }
    bilder.forEach(k => {
      if (!used.has(k)) localStorage.removeItem(k);
    });
  } catch (e) {}
}
