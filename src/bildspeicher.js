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

/* ---------- Online («Alle Karten»): Zeichnungen getrennt hochladen ----------
   Im Kartentext steht dann «bilddaten: id @sha256»; das Bild liegt einmal in der Tabelle «bilder».
   Der Schlüssel ist der SHA-256 des Bildtexts – die Datenbank prüft ihn, falsche Bilder gehen nicht hinein. */
export function sha256(str) {
  const K = [];
  const isP = n => {
    for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
    return true;
  };
  const frac = x => ((x - Math.floor(x)) * 0x100000000) | 0;
  const H = [];
  for (let n = 2, k = 0; k < 64; n++)
    if (isP(n)) {
      if (k < 8) H[k] = frac(Math.pow(n, 1 / 2));
      K[k++] = frac(Math.pow(n, 1 / 3));
    }
  const bytes = [];
  for (let i = 0; i < str.length; i++) {
    let c = str.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) c = 0x10000 + ((c - 0xd800) << 10) + (str.charCodeAt(++i) - 0xdc00);
    if (c < 0x80) bytes.push(c);
    else if (c < 0x800) bytes.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else bytes.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  const l = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  for (let i = 7; i >= 0; i--) bytes.push(i >= 4 ? 0 : (l >>> (i * 8)) & 255);
  const w = new Array(64);
  for (let o = 0; o < bytes.length; o += 64) {
    for (let i = 0; i < 16; i++)
      w[i] = (bytes[o + 4 * i] << 24) | (bytes[o + 4 * i + 1] << 16) | (bytes[o + 4 * i + 2] << 8) | bytes[o + 4 * i + 3];
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15],
        b = w[i - 2];
      const s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3),
        s1 = ((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7)),
        ch = (e & f) ^ (~e & g),
        t1 = (h + S1 + ch + K[i] + w[i]) | 0,
        S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10)),
        mj = (a & b) ^ (a & c) ^ (b & c),
        t2 = (S0 + mj) | 0;
      h = g;
      g = f;
      f = e;
      e = (d + t1) | 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) | 0;
    }
    H[0] = (H[0] + a) | 0;
    H[1] = (H[1] + b) | 0;
    H[2] = (H[2] + c) | 0;
    H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0;
    H[5] = (H[5] + f) | 0;
    H[6] = (H[6] + g) | 0;
    H[7] = (H[7] + h) | 0;
  }
  return H.map(x => (x >>> 0).toString(16).padStart(8, "0")).join("");
}
const ONL = /^bilddaten:\s*(\S+)\s+(data:image\/\S+)\s*$/;
const REF = /^bilddaten:\s*(\S+)\s+@([0-9a-f]{64})\s*$/;
const cacheO = new Map();
/* Bilder aus dem Text holen: { text mit @sha, bilder: [{hash, data}] } */
export function trennen(t) {
  const bilder = [];
  if (typeof t !== "string" || t.indexOf("bilddaten:") < 0) return { text: t, bilder };
  const text = t
    .split("\n")
    .map(l => {
      const m = l.match(ONL);
      if (!m) return l;
      const h = sha256(m[2]);
      cacheO.set(h, m[2]);
      if (!bilder.some(b => b.hash === h)) bilder.push({ hash: h, data: m[2] });
      return `bilddaten: ${m[1]} @${h}`;
    })
    .join("\n");
  return { text, bilder };
}
export const verweise = t =>
  typeof t === "string"
    ? [
        ...new Set(
          t
            .split("\n")
            .map(l => (l.match(REF) || [])[2])
            .filter(Boolean)
        )
      ]
    : [];
/* @sha wieder durch die Bilder ersetzen. holen(hashes) → [{hash, data}] (aus der Datenbank) */
export async function zusammensetzen(t, holen) {
  const need = verweise(t).filter(h => !cacheO.has(h));
  if (need.length && holen) {
    const rows = (await holen(need).catch(() => [])) || [];
    rows.forEach(r => r && r.data && sha256(r.data) === r.hash && cacheO.set(r.hash, r.data));
  }
  return t
    .split("\n")
    .map(l => {
      const m = l.match(REF);
      return m && cacheO.has(m[2]) ? `bilddaten: ${m[1]} ${cacheO.get(m[2])}` : l;
    })
    .join("\n");
}
