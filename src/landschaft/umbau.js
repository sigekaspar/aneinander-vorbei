// Mitten im Spiel umbauen und weiterspielen: überträgt den Spielstand auf die veränderte Landschaft. Ohne Bildschirm, damit prüfbar.
// Wer auf unveränderten Stücken steht, bleibt genau dort. Der gewählte Weg gilt bis zum ersten veränderten Stück.
// Wem das Stück unter den Rädern oder Füssen fehlt, der beginnt am Start.
import * as R from "./regeln.js";
import * as F from "./fahrt.js";
import * as G from "./gehen.js";
import * as V from "./verkehr.js";
import * as Anl from "./anlagen.js";
const kopie = x => JSON.parse(JSON.stringify(x)),
  bild = p => p && JSON.stringify([p.rot, p.t.e, p.t.x || "", p.t.s]),
  form = p => p && JSON.stringify([p.rot, p.t.e, p.t.x || ""]);
// Auf der Strecke rücken beim Einfügen und Wegnehmen alle folgenden Abschnitte. Altes Stück → wo es jetzt liegt (längste gemeinsame Folge)
function gerueckt(A, S) {
  const M = new Map();
  if (S.form !== "strecke") return M;
  const folge = X => Object.keys(X.teile).sort((a, b) => parseInt(a) - parseInt(b)),
    a = folge(A),
    b = folge(S),
    p = a.map(k => bild(A.teile[k])),
    q = b.map(k => bild(S.teile[k])),
    L = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--) L[i][j] = p[i] === q[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  for (let i = 0, j = 0; i < a.length && j < b.length;)
    if (p[i] === q[j]) M.set(a[i++], b[j++]);
    else L[i + 1][j] >= L[i][j + 1] ? i++ : j++;
  return M;
}
// verloren: Nummern, die beim Umbau Start, Ziel oder Weg verloren haben. Wer sonst fehlt, wurde absichtlich weggenommen.
// A: Landschaft, auf der bisher gespielt wurde, Z0: Spielstand darauf. S: neue Landschaft, eine eigene Kopie für diese Fahrt, K: ihr Gehnetz.
// Liefert { Z, neu: [beginnt am Start], ohne: [hat am Start keinen Platz], weg: [Start oder Ziel fehlt] }. Alles Namen
// Wer schon unterwegs ist und nur seinen Start verloren hat, fährt weiter: Sein Start ist jetzt dort, wo er gerade ist
export function uebertrage(S, K, A, Z0, verloren = new Set()) {
  const ruecke = gerueckt(A, S),
    ort = k => ruecke.get(k) ?? k,
    // Stück nach neuer Lage, wie es vorher war
    war = new Map(Object.entries(A.teile).map(([k, p]) => [S.form === "strecke" ? (ruecke.get(k) ?? "") : k, p])),
    gleich = k => !!S.teile[k] && form(S.teile[k]) === form(war.get(k)),
    t = Z0.t,
    neu = [],
    ohne = [],
    weg = [],
    gerettet = new Set(),
    felderAlt = v => v.weg.map(g => F.felderVon(A, g)),
    dabei = (x, L) => gerettet.has(x.nr) || L.some(y => y.nr === x.nr && y.art === x.art && ort(y.von) === x.von),
    // Aufgabe von x0 mit Start k. rest: Halte, die noch kommen. Ohne Start und Ziel: null
    neuerStart = (x0, k, rest, mach) => {
      const zu = ort(x0.zu),
        x =
          S.teile[k] &&
          S.teile[zu] &&
          mach(
            k,
            zu,
            rest.map(ort).filter(q => S.teile[q])
          );
      if (!x) return null;
      const b = R.behalte(kopie(x0));
      for (const f of ["was", "bis", "wo"])
        if (b[f] && typeof b[f] === "object") b[f] = Object.fromEntries(Object.entries(b[f]).map(([q, m]) => [ort(q), m]));
      delete b.ab;
      return Object.assign(x, b, { gerettet: 1 });
    },
    geloescht = x0 => !x0.gerettet && !verloren.has(x0.nr),
    spaeter = v => {
      if (v.wart) v.wart = Math.max(0, v.wart - t);
      if (!v.wart) delete v.wart;
      return v;
    },
    // Halte, die noch kommen
    halte = (x, alt, rest) => {
      const schon = new Set((alt.via || []).slice(0, (alt.via || []).length - rest).map(ort));
      return (x.via || []).filter(k => !schon.has(k));
    };
  for (const x0 of A.fz) {
    const v = Z0.fz.find(q => q.nr === x0.nr && !q.grau);
    if (!v || v.an !== null || S.fz.some(q => q.nr === x0.nr) || geloescht(x0)) continue;
    const da = v.weg[Math.max(0, F.segBei(A, v, v.f))].k,
      x = neuerStart(x0, ort(da), v.via || [], (k, zu, via) => F.neuesFahrzeug(S, x0.art, k, zu, via));
    x ? (S.fz.push(x), gerettet.add(x.nr)) : weg.push(x0.name);
  }
  for (const x0 of A.leute) {
    const p = Z0.leute.find(q => q.nr === x0.nr);
    if (!p || p.an !== null || S.leute.some(q => q.nr === x0.nr) || geloescht(x0)) continue;
    const da = R.key(...R.feldBei(S.n, ...G.punkt(S.n, G.LEUTE[p.art].breit, p.x, p.y))),
      x = neuerStart(x0, ort(da), (x0.via || []).slice(p.h || 0), (k, zu, via) => G.neuePerson(K, S.leute, x0.art, k, zu, via));
    x ? (S.leute.push(x), gerettet.add(x.nr)) : weg.push(x0.name);
  }
  const frisch = F.lauf(S),
    leute = G.stand(S.leute);
  const fz = S.fz.map((x, i) => {
    const v0 = Z0.fz.find(v => v.nr === x.nr && !v.grau);
    if (!v0 || !dabei(x, A.fz)) return (neu.push(x), spaeter(frisch.fz[i]));
    const v = kopie(v0);
    v.weg = v.weg.map(g => ({ ...g, k: S.form === "strecke" && !ruecke.has(g.k) ? "" : ort(g.k) }));
    v.zu = x.zu;
    if (v.hz) v.hz = Object.fromEntries(Object.entries(v.hz).map(([k, m]) => [ort(k), m]));
    const via = halte(
      x,
      A.fz.find(y => y.nr === x.nr),
      (v.via || []).length
    );
    if (via.length) v.via = via;
    else delete v.via;
    if (v.wart) v.wart = Math.max(0, (x.ab || 0) - t);
    if (!v.wart) delete v.wart;
    delete v.nach; // setzt Anl.start neu
    if (v.an !== null) return v;
    return F.passeWegAn(S, v, gleich, felderAlt(v0)) ? v : (neu.push(x), spaeter(frisch.fz[i]));
  });
  const geher = S.leute.map((x, i) => {
    const p0 = Z0.leute.find(p => p.nr === x.nr);
    if (!p0 || !dabei(x, A.leute)) return (neu.push(x), spaeter(leute[i]));
    const p = kopie(p0),
      alt = A.leute.find(y => y.nr === x.nr),
      b = G.LEUTE[p.art].breit,
      // Auf der Strecke mitrücken: das Stück unter den Füssen bestimmt, wie weit
      k = Object.keys(A.teile).find(q => Math.abs(p.x - 15 * parseInt(q)) <= 7),
      d = S.form === "strecke" && k ? 15 * (parseInt(ort(k)) - parseInt(k)) : 0;
    p.x += d;
    p.zug = p.zug.map(([a, c, w]) => (G.passt(K, b, a + d, c) ? [a + d, c, w] : [p.x, p.y, w])); // schon gemachte Schritte zählen weiter
    const rest = halte(x, alt, (alt.via || []).length - (p.h || 0));
    p.h = (x.via || []).length - rest.length;
    if (!p.h) delete p.h;
    if (p.hz) p.hz = Object.fromEntries(Object.entries(p.hz).map(([q, m]) => [ort(q), m]));
    if (p.wart) p.wart = Math.max(0, (x.ab || 0) - t);
    if (!p.wart) delete p.wart;
    delete p.nach;
    if (p.an !== null) return p;
    if (S.form === "strecke" && k && !ruecke.has(k)) return (neu.push(x), spaeter(leute[i]));
    if (!G.passt(K, b, p.x, p.y)) return (neu.push(x), spaeter(leute[i]));
    p.zonen = [...new Set([...p.zug, [p.x, p.y]].flatMap(([a, c]) => G.zonenVon(K, b, a, c)))];
    return p;
  });
  // Am Start steht vielleicht schon jemand anderes
  const amStart = new Set(neu.map(x => x.nr)),
    da = [];
  // Zusammengerückte Abschnitte: stehen zwei jetzt aneinander an, beginnt eines am Start
  fz.forEach((v, i) => {
    if (amStart.has(v.nr) || v.an !== null) return;
    const k = F.koerper(S, v);
    if (!da.some(q => F.beruehrt(S, q, k))) return da.push(k);
    fz[i] = spaeter(frisch.fz[i]);
    neu.push(S.fz[i]);
    amStart.add(v.nr);
  });
  const fertigFz = fz.filter(v => {
      if (!amStart.has(v.nr)) return true;
      const k = F.koerper(S, v);
      if (da.some(q => F.beruehrt(S, q, k))) return (ohne.push(v.nr), false);
      return da.push(k);
    }),
    B = new Set(
      geher.filter(p => !amStart.has(p.nr) && p.an === null).flatMap(p => G.felderVon(S.n, G.LEUTE[p.art].breit, p.x, p.y).map(String))
    ),
    fertigLeute = geher.filter(p => {
      if (!amStart.has(p.nr)) return true;
      const f = G.felderVon(S.n, G.LEUTE[p.art].breit, p.x, p.y).map(String);
      if (f.some(q => B.has(q))) return (ohne.push(p.nr), false);
      return (f.forEach(q => B.add(q)), true);
    });
  S.fz = S.fz.filter(x => !ohne.includes(x.nr));
  S.leute = S.leute.filter(x => !ohne.includes(x.nr));
  const Z = { ...kopie(Z0), fz: fertigFz, leute: fertigLeute };
  delete Z.liess; // Nummern von Übergängen, neu gezählt
  if (Z.frei)
    Z.frei = Object.fromEntries(
      Object.entries(Z.frei)
        .map(([k, m]) => [ort(k), m])
        .filter(([k]) => S.teile[k]?.ev)
    );
  // Grauer Verkehr: wer nicht mehr auf der Strasse steht, kommt in der nächsten Minute neu herein
  const grau = Z0.fz
    .filter(v => v.grau)
    .map(v => {
      const g = kopie(v);
      g.weg = g.weg.map(w => ({ ...w, k: ort(w.k) }));
      g.zu = ort(g.zu);
      if (g.an !== null) return g;
      const k = S.teile[g.zu] && F.passeWegAn(S, g, gleich, felderAlt(v)) && F.koerper(S, g);
      if (k && !da.some(q => F.beruehrt(S, q, k))) da.push(k);
      else g.an = t;
      return g;
    });
  if (grau.length > V.wieviele(S)) grau.length = V.wieviele(S);
  if (grau.length < V.wieviele(S)) V.dazu(S, Z);
  else Z.fz.push(...grau);
  const tor = Object.fromEntries(Object.entries(Z0.tor || {}).map(([c, x]) => [ort(c.replace("+", "")) + (c.endsWith("+") ? "+" : ""), x]));
  Anl.start(S, Z, tor);
  Anl.anschluss(Z);
  const name = nr => neu.find(x => x.nr === nr).name;
  return { Z, neu: neu.filter(x => !ohne.includes(x.nr)).map(x => x.name), ohne: ohne.map(name), weg };
}
