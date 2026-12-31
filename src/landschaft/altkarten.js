// Karten aus dem alten Baukasten (Text oder Kacheldaten) in Landschaften umwandeln. Ohne Bildschirm, damit prüfbar.
// wandle(art, karte) → { S, name, fehlt: [Sätze] } oder { fehlt } ohne S, wenn es nicht geht.
// art: strasse, hinueber, welt, auftrag, fuss (Kachel und Normal), waben, waben-auftrag, waben-fuss, bahn, kanal, flug
import * as E4 from "../engine/welt.js";
import * as E6 from "../engine/wabe.js";
import * as ES from "../engine/strasse.js";
import { teileVon, streckeZuKacheln as bahnReihe } from "../engine/bahnform.js";
import { streckeZuKacheln as kanalReihe } from "../engine/kanalform.js";
import { streckeZuKacheln as flugReihe } from "../engine/flugform.js";
import * as R from "./regeln.js";
import * as F from "./fahrt.js";
import * as G from "./gehen.js";
import * as Ev from "./ereignis.js";
import * as B from "./bilder.js";
import { mitLuft } from "./loesung.js";
import { schleusen } from "./anlagen.js";
import { wege } from "./zeichnen.js";
import { ARTEN, SONDER, netz, istNetz, netze, kreuzen } from "./teile.js";
const SEITEN = { 4: ["O", "S", "W", "N"], 6: ["O", "SO", "SW", "W", "NW", "NO"] },
  STRASSE = {
    hauptstrasse: "h",
    dorfstrasse: "s",
    quartierstrasse: "q",
    gasse: "e",
    kiesweg: "k",
    autostrasse: "a",
    brücke: "e",
    kreisel: "q"
  },
  LAND = { wiese: "m", wald: "w", park: "u", berg: "i", stadt: "t" },
  FZ = {
    velo: "velo",
    töff: "toeff",
    pizza: "pizza",
    auto: "auto",
    polizei: "polizei",
    ambulanz: "ambulanz",
    feuerwehr: "feuerwehr",
    neunplätzer: "kleinbus",
    kleinbus: "kleinbus",
    bus: "bus",
    lastwagen: "lastwagen",
    gelenkbus: "bus",
    tram: "bus",
    zug: "zug",
    flugzeug: "jet",
    schiff: "boot",
    Regio: "zug",
    IC: "ic",
    Güterzug: "gueterzug",
    Paddelboot: "paddelboot",
    Segelboot: "segelboot",
    Yacht: "boot",
    Frachtschiff: "frachter",
    Sandschiff: "frachter",
    Flusskreuzer: "boot",
    Passagierschiff: "boot",
    Autofaehre: "faehre",
    Containerschiff: "container",
    Kreuzfahrtschiff: "container",
    Kontrollschiff: "kontroll",
    Helikopter: "helikopter",
    Propeller: "propeller",
    Zeppelin: "zeppelin",
    A320: "jet",
    A350: "jet",
    A380: "gross",
    Antonov: "gross",
    Beluga: "gross"
  };
const mod = (a, n) => ((a % n) + n) % n,
  // Himmelsrichtung → Kante. Die Kachelwelt schreibt E, die Schienen auch W+ und O- für die Seite der Doppelspur
  kanteVon = (n, d) => SEITEN[n].indexOf(String(d).replace("E", "O").replace(/[+-]/, "")),
  vec = (n, i) => [Math.cos((i * 2 * Math.PI) / n), Math.sin((i * 2 * Math.PI) / n)],
  saat = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

// ---------- Raster: Felder mit Kantenarten, noch ohne Regeln
class Raster {
  constructor(n) {
    this.n = n;
    this.F = new Map();
    this.fehlt = new Set();
  }
  bei = (q, r) => this.F.get(R.key(q, r));
  neben = (f, i) => this.bei(f.q + R.DIRS[this.n][i][0], f.r + R.DIRS[this.n][i][1]);
  feld(q, r, land) {
    const f = { q, r, land, e: Array(this.n).fill(null), x: [], orte: [] };
    this.F.set(R.key(q, r), f);
    return f;
  }
  arme(f, arme, k) {
    for (const d of arme) {
      const i = kanteVon(this.n, d);
      if (i >= 0) f.e[i] = typeof k === "function" ? k(d) : k;
    }
  }
  gegen = i => (i + this.n / 2) % this.n;
  // Ausweichstelle, Engstelle und so weiter brauchen eine Strasse, die auf beiden Seiten gleich breit ist
  gleichBreit() {
    for (const f of this.F.values()) {
      const x = f.x.find(x => /^(ausweich|eng|insel|halt|bauS)$/.test(x.x)),
        A = f.e.flatMap((k, i) => (k && netz(k) === "S" ? [i] : []));
      if (x && A.length === 2 && f.art) A.forEach(i => (f.e[i] = f.art));
    }
  }
  // Am Rand zweier Felder muss derselbe Weg gleich breit weitergehen
  angleichen() {
    const { F, n } = this;
    // Wege, die am Nachbarn nicht weitergehen
    for (let weiter = true; weiter;) {
      weiter = false;
      for (const f of F.values())
        f.e.forEach((k, i) => {
          const g = this.neben(f, i),
            j = this.gegen(i);
          if (!k || !g || (g.e[j] && netz(g.e[j]) === netz(k))) return;
          weiter = true;
          const gleich = f.e.filter(x => x && netz(x) === netz(k)).length;
          if (gleich > 1 || g.e.some(Boolean)) f.e[i] = null;
          else F.delete(R.key(g.q, g.r)); // Sackgasse in eine leere Wiese: dort bleibt der Platz frei
        });
    }
    // Zwei Breiten: das Schmalere gilt, ausser ein Stück verlöre dadurch seine ganze eigene Breite
    const w = k => ARTEN[k].w || 200,
      streit = [];
    for (const f of F.values())
      for (let i = 0; i < n / 2; i++) {
        const g = this.neben(f, i),
          j = this.gegen(i);
        if (f.e[i] && g && f.e[i] !== g.e[j]) streit.push({ f, i, g, j, a: f.e[i], b: g.e[j] });
      }
    const eigen = f => f.e.filter((k, i) => k && !streit.some(s => (s.f === f && s.i === i) || (s.g === f && s.j === i))).length;
    for (const s of streit) s.k = w(s.a) < w(s.b) ? s.a : s.b;
    const hat = (f, ohne) => eigen(f) + streit.filter(s => s !== ohne && ((s.f === f && s.k === s.a) || (s.g === f && s.k === s.b))).length;
    for (const s of streit) {
      const breit = s.k === s.a ? s.g : s.f,
        schmal = s.k === s.a ? s.f : s.g;
      if (!hat(breit) && hat(schmal, s)) s.k = s.k === s.a ? s.b : s.a;
    }
    for (const s of streit) s.f.e[s.i] = s.g.e[s.j] = s.k;
  }
  // Fertige Landschaft: zuerst die Kanten, dann das Sonderteil, das darauf passt
  landschaft() {
    this.gleichBreit();
    this.angleichen();
    const S = { n: this.n, teile: {} };
    for (const f of this.F.values()) {
      if (!f.land && !f.e.some(Boolean)) f.land = "m";
      const e = f.e.map((k, i) => {
        if (k) return k;
        if (f.land) return f.land;
        const g = this.neben(f, i);
        return g?.land && !g.e.some(Boolean) ? g.land : f.haus?.has(i) ? "d" : "m";
      });
      legen(S, f, e, this.fehlt);
    }
    ereignisse(S, this.F.values(), this.fehlt);
    return S;
  }
}
// Legt ein Stück. x: gewünschte Sonderteile der Reihe nach, das erste passende gilt. seite: Richtung auf der Karte
function legen(S, f, e, fehlt) {
  const N = netze(e),
    k = R.key(f.q, f.r),
    n = S.n;
  let da = null;
  for (const x of f.x) {
    if (!da && SONDER[x.x].ok(N, e) && (S.form !== "strecke" || R.aufStrecke(x.x))) da = x;
    else if (!x.still)
      fehlt.add(`${SONDER[x.x].n}${f.orte[0] ? ` bei «${f.orte[0]}»` : ""}: fällt weg, weil auf diesem Stück schon etwas anderes ist`);
  }
  const t = { e, s: saat(k + e.join("")) },
    G3 = N.G?.weg;
  if (da) t.x = da.x;
  else if (n === 4 && G3?.length === 3) {
    const ast = G3.find(q => G3.every(y => y === q || Math.abs(y - q) % 2 === 1)),
      spitze = f.spitze ?? G3.find(q => q !== ast);
    t.x = mod(spitze - ast, 4) === 1 ? "wr" : "wl";
  }
  if (f.orte.length) t.a = { k: Object.keys(N).find(z => z !== "L") || (N.L ? "L" : f.land || "m"), name: f.orte[0] };
  let p = { q: f.q, r: f.r, rot: 0, t };
  if (da?.seite && SONDER[da.x].seite) {
    // Das Sonderteil liegt immer rechts vom Weg. Liegt es auf der falschen Seite, das Stück umdrehen
    const w = wege(t).S?.pfade[0]?.l;
    if (w) {
      const m = w.length >> 1,
        rechts = [-(w[m + 1][1] - w[m - 1][1]), w[m + 1][0] - w[m - 1][0]];
      if (rechts[0] * da.seite[0] + rechts[1] * da.seite[1] < 0) {
        const h = n / 2;
        p = { ...p, rot: h, t: { ...t, e: e.map((_, i) => e[(i + h) % n]) } };
      }
    }
  }
  if (f.orte.length) p.orte = [...new Set(f.orte)];
  if (f.stop) p.stop = f.stop.filter(a => Ev.arme(n, p).includes(a));
  if (!p.stop?.length) delete p.stop;
  S.teile[k] = p;
}

// Ereignisse kommen zuletzt: Auf Kreuzungen und Haltestellen geht keines, dann liegt es ein Stück daneben (zuerst nach f.hin)
function ereignisse(S, L, fehlt) {
  const E = [...L].filter(f => f.ev),
    schon = f => {
      const p = S.teile[R.key(f.q, f.r)];
      if (p.ev || !Ev.moeglich(p).includes(f.ev.art)) return false;
      p.ev = f.ev;
      return true;
    };
  for (const f of E.filter(f => !schon(f))) {
    const D = R.DIRS[S.n],
      geht = k => S.teile[k] && !S.teile[k].ev && Ev.moeglich(S.teile[k]).includes(f.ev.art),
      hier = R.key(f.q, f.r),
      daneben = [f.hin, ...D.keys()].filter(i => i >= 0 && istNetz(R.kante(S.n, S.teile[hier].t, S.teile[hier].rot, i))),
      k = [hier, ...daneben.map(i => R.key(f.q + D[i][0], f.r + D[i][1]))].find(geht);
    if (!k) fehlt.add(`${Ev.EREIGNIS[f.ev.art].n}: fällt weg, hier geht das nicht`);
    else {
      S.teile[k].ev = f.ev;
      if (k !== hier) fehlt.add(`${Ev.EREIGNIS[f.ev.art].n}: liegt jetzt ein Stück daneben, weil es auf diesem Stück nicht geht`);
    }
  }
}

// ---------- Fahrzeuge, Leute, Bilder
// Das Kontrollschiff bleibt da: nahe an seine Schleuse stellen, den Bug zu ihr
function kontrolle(S, v) {
  const s = v.schleuse || schleusen(S)[0];
  if (!S.teile[s]) return false;
  const weit = k => Math.hypot(...R.mitte(S.n, S.teile[k].q, S.teile[k].r).map((x, i) => x - R.mitte(S.n, S.teile[s].q, S.teile[s].r)[i])),
    L = Object.keys(S.teile)
      .filter(k => k !== s && F.netzeAuf(S, k).includes("F") && !SONDER[S.teile[k].t.x]?.n.endsWith("chleuse"))
      .sort((a, b) => weit(a) - weit(b));
  for (const von of L.slice(0, 6))
    for (const zu of [s, ...L]) {
      const x = zu !== von && F.neuesFahrzeug(S, "kontroll", von, zu);
      if (!x || !F.platzFrei(S, x)) continue;
      x.name = String(v.name || x.name).slice(0, 24);
      S.fz.push(x);
      S.anl = 1;
      return true;
    }
  return false;
}
// v: { art, name, von, zu, via, frist, ab, text, linie, was, bis, neben: Ausweichplätze für den Start }
function aufstellen(S, V, fehlt) {
  S.fz = [];
  let zuviel = 0,
    neuer = 0;
  for (const v of V) {
    const art = FZ[v.art],
      wer = `${v.name} (${F.FAHRZEUGE[art]?.n || v.art})`;
    if (S.fz.length >= 8) {
      zuviel++;
      continue;
    }
    if (!art || !S.teile[v.von] || !S.teile[v.zu]) {
      fehlt.add(`${wer}: Start oder Ziel gibt es nicht mehr`);
      continue;
    }
    const via = (v.via || []).filter((k, i, l) => S.teile[k] && k !== v.von && k !== v.zu && l.indexOf(k) === i);
    if (art === "kontroll") {
      if (!kontrolle(S, v)) fehlt.add(`${wer}: hat an der Schleuse keinen Platz`);
      continue;
    }
    let x = null,
      weg = false,
      ohne = false;
    const p = S.teile[v.von],
      starts = [v.von, ...(v.neben || []), ...R.DIRS[S.n].map(([a, b]) => R.key(p.q + a, p.r + b))].filter(
        k => S.teile[k] && !via.includes(k)
      );
    for (const H of via.length ? [via, []] : [[]]) {
      for (const von of starts) {
        if (von === v.zu && !H.length) continue;
        const y = F.neuesFahrzeug(S, art, von, v.zu, H);
        if (!y) continue;
        weg = true;
        if (!F.platzFrei(S, y)) continue;
        x = y;
        ohne = H !== via && via.length > 0;
        break;
      }
      if (x) break;
    }
    if (!x) {
      fehlt.add(`${wer}: ${weg ? "am Start ist kein Platz" : "findet im neuen Baukasten keinen Weg"}`);
      continue;
    }
    if (ohne) fehlt.add(`${wer}: fährt ohne die Halte unterwegs`);
    x.name = String(v.name || x.name).slice(0, 24);
    if (v.text) x.text = v.text;
    if (v.ab > 0) x.ab = Math.round(v.ab);
    if (v.linie && x.via) x.linie = v.linie;
    for (const f of R.JE_HALT)
      if (v[f] && x.via) {
        const o = Object.fromEntries(Object.entries(v[f]).filter(([k]) => x.via.includes(k) || k === x.zu));
        if (Object.keys(o).length) x[f] = o;
      }
    if (v.bild && B.hole(v.bild.k)) x.bild = v.bild;
    S.fz.push(x);
    if (v.frist > 0) {
      const m = (x.ab || 0) + (F.allein(S, x) ?? 0);
      x.frist = Math.round(v.frist);
      if (x.frist < m) {
        x.frist = (x.ab || 0) + mitLuft(m - (x.ab || 0));
        neuer++;
      }
    }
  }
  if (zuviel) fehlt.add(`Es haben höchstens 8 Fahrzeuge Platz, ${zuviel} ${zuviel > 1 ? "fallen" : "fällt"} weg`);
  if (neuer)
    fehlt.add(`${neuer > 1 ? neuer + " Ankunftszeiten waren zu knapp und sind" : "Eine Ankunftszeit war zu knapp und ist"} jetzt später`);
}
function leuteDazu(S, L, start, fehlt) {
  S.leute = [];
  if (!L.length) return;
  const K = G.gehnetz(S);
  for (const l of L) {
    const [von, ...rest] = l.weg,
      zu = rest.pop() || von; // auf dem gleichen Stück
    if (S.leute.length >= 6) {
      fehlt.add("Zu Fuss haben höchstens 6 Leute Platz, die anderen fallen weg");
      break;
    }
    let x = von && zu && G.neuePerson(K, S.leute, l.art, von, zu, rest);
    if (!x && von && zu) {
      /* Start und Ziel auf dem gleichen Stück, oder von dort führt kein genug breiter Weg weiter: ein Stück daneben versuchen */
      const daneben = k => R.DIRS[S.n].map(([a, b]) => R.key(S.teile[k].q + a, S.teile[k].r + b)).filter(q => S.teile[q]);
      const nah = k => {
        const eins = daneben(k);
        return [k, ...new Set([...eins, ...eins.flatMap(daneben)].filter(q => q !== k))].map(q => [
          q,
          q === k ? 0 : eins.includes(q) ? 1 : 2
        ]);
      };
      const paare = nah(von)
        .flatMap(([a, i]) => nah(zu).map(([b, j]) => [a, b, i + j]))
        .filter(([a, b]) => a !== b)
        .sort((p, q) => p[2] - q[2]);
      for (const [a, b] of paare) if ((x = G.neuePerson(K, S.leute, l.art, a, b, rest))) break;
      if (x) fehlt.add(`${l.name}: Start oder Ziel liegt etwas daneben`);
    }
    if (!x) {
      fehlt.add(`${l.name}: findet zu Fuss keinen Weg`);
      continue;
    }
    x.name = l.name;
    if (l.text) x.text = l.text;
    if (l.bis) x.frist = Math.max(l.bis - start, mitLuft(G.alleinP(x)));
    S.leute.push(x);
  }
}
const bildVon = (W, id, v) => (W.bilder?.[id] ? (B.merke(W.bilder[id], v)?.k ?? null) : null);
function bilderDazu(S, W, wo) {
  for (const b of W.pics || []) {
    const k = bildVon(W, b.id);
    if (!k) continue;
    const { x, y, g } = wo(b),
      [q, r] = S.form === "strecke" ? [Math.round(x / 150), 0] : R.feldBei(S.n, x, y),
      p = (S.teile[R.key(q, r)] ||= { q, r, rot: 0, t: { e: Array(S.n).fill("m"), s: 3 } });
    if (S.form === "strecke" && !istNetz(p.t.e[0])) {
      delete S.teile[R.key(q, r)];
      continue;
    }
    (p.bild ||= []).push({ k, ...B.lage(S, p, x, y), g: B.GROSS.reduce((a, c) => (Math.abs(c - g) < Math.abs(a - g) ? c : a)) });
  }
  for (const p of Object.values(S.teile)) {
    const o = (p.orte || []).find(o => W.ortLooks?.[o]),
      k = o && bildVon(W, W.ortLooks[o]);
    if (k) (p.bild ||= []).push({ k, haus: 1 });
    if (p.bild) B.passeAn(p);
  }
}
const aussehen = (W, person) => {
  const l = W.looks?.[person],
    k = l && bildVon(W, l.id, l.deg);
  return k ? { k, v: l.deg || 0 } : undefined;
};
const uhrzeit = m => Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
function allgemein(W, fehlt) {
  if (W.start !== 450) fehlt.add(`Die Uhr beginnt um 7:30 statt um ${uhrzeit(W.start)}. Alle Zeiten sind gleich verschoben`);
  if (W.wall) fehlt.add("Die Sichtwand fällt weg");
  if (W.trafficRaw?.length) fehlt.add("Die grauen Autos fahren frei herum statt nach Fahrplan");
}
const verkehr = n => (n > 3 ? 2 : n ? 1 : 0);

// ---------- Kachel- und Wabenwelt
function ausWelt(n, txt) {
  const E = n === 6 ? E6 : E4,
    W = E.parseWorld(txt),
    X = new Raster(n),
    fehlt = X.fehlt,
    T = Object.values(W.tiles),
    dir = E.DIR,
    neben = (t, d) => W.tiles[t.x + dir[d][0] + "," + (t.y + dir[d][1])],
    wasserArme = t =>
      !t
        ? null
        : t.type === "wasser"
          ? t.arms || E4.waterArms(t)
          : (t.kind === "brücke" || t.bridge) && t.arms.length > 1
            ? Object.keys(dir).filter(d => !t.arms.includes(d) && !t.arms.includes(E.OPP?.[d]))
            : null,
    gegen = d => SEITEN[n].map(s => (n === 4 ? s.replace("O", "E") : s))[(kanteVon(n, d) + n / 2) % n],
    lotVon = new Map();
  allgemein(W, fehlt);
  for (const t of T) {
    const f = X.feld(t.x, t.y, LAND[t.type]);
    if (t.type === "strasse") {
      X.arme(f, t.arms, d => (t.bus ? (t.velo ? "v" : "b") : STRASSE[E.armKind(t, d)] || "q"));
      if (!t.bus) f.art = STRASSE[t.kind];
      const r = d => (d === "L" || d === "R" ? null : vec(n, kanteVon(n, d)));
      if (t.kreisel || t.kind === "kreisel") f.x.push({ x: "kreisel" });
      if (t.tunnel) f.x.push({ x: "tunnelS" });
      if (t.bay) f.x.push({ x: "ausweich", seite: seitlich(t, t.bay) || r(t.bay) });
      if (t.eng) f.x.push({ x: "eng" });
      if (t.insel) f.x.push({ x: "insel" });
      const st = Object.keys(t.signs || {}).filter(d => t.signs[d] === "stop" || (t.signs[d] === "kein" && !t.prioAuto));
      if (st.length) f.stop = st.map(d => kanteVon(n, d));
      if (st.some(d => t.signs[d] === "kein")) fehlt.add("Vortrittstafeln: Wer warten muss, hat jetzt eine Stopptafel");
      if (t.rail) X.arme(f, Array.isArray(t.rail) ? t.rail : t.rail.split(""), t.piste ? "p" : "g");
      if (t.kind === "brücke") bruecke(t, f);
    } else if (t.type === "gleis") {
      const k = t.piste ? "p" : { rollweg: "r", vorfeld: "x", gate: "r", luft: "l" }[t.fk] || "g";
      X.arme(f, t.arms, d => (t.piste && t.ausfahrt?.includes(d) ? "r" : k));
      if (t.weiche) f.spitze = kanteVon(n, t.spitze);
      if (t.fk === "gate") f.x.push({ x: "gate" });
      if (t.unten && LAND[t.unten]) f.land = LAND[t.unten];
      if (t.station) {
        f.orte.push(t.station);
        if (k === "g") f.x.push({ x: "bahnhof", still: 1 });
      }
      if (t.bridge) bruecke(t, f);
    } else if (t.type === "wasser") {
      X.arme(f, wasserArme(t), "f");
      if (t.schleuse) {
        f.x.push({ x: "schleuse" });
        f.orte.push(t.schleuse);
      }
    }
  }
  function seitlich(t, s) {
    // Waben sagen links und rechts vom Weg, vom ersten Arm aus gesehen
    if (s !== "L" && s !== "R") return null;
    const [a, b] = vec(n, kanteVon(n, t.arms[1] || t.arms[0]));
    return s === "R" ? [-b, a] : [b, -a];
  }
  function bruecke(t, f) {
    // Das Wasser geht nur unten durch, wenn es auf beiden Seiten weitergehen kann
    const quer = Object.keys(dir).filter(d => !t.arms.includes(d)),
      geht = d => {
        const w = wasserArme(neben(t, d));
        return !neben(t, d) || !!w?.includes(gegen(d));
      },
      d = quer.find(d => geht(d) && geht(gegen(d)) && (neben(t, d) || neben(t, gegen(d))));
    if (d && t.arms.length === 2) {
      X.arme(f, [d, gegen(d)], "f");
      if (!kreuzen(netze(f.e.map(k => k || "m")).F, netze(f.e.map(k => k || "m"))[t.type === "gleis" ? "G" : "S"]))
        X.arme(f, [d, gegen(d)], null);
    }
  }
  // Parkplätze und Busbahnhöfe: eine Zufahrt, dafür bekommt die Strasse davor einen Arm
  for (const t of T) {
    if (t.type !== "parkplatz" && t.type !== "busbahnhof") continue;
    const f = X.bei(t.x, t.y),
      zuf = (typeof t.zuf === "string" ? t.zuf.split("") : t.zuf || []).concat(Object.keys(dir)),
      d = zuf.find(d => neben(t, d)?.type === "strasse");
    f.land = null;
    if (!d) {
      f.land = "t";
      fehlt.add("Ein Parkplatz ohne Zufahrt fällt weg");
      continue;
    }
    const g = X.bei(t.x + dir[d][0], t.y + dir[d][1]),
      j = kanteVon(n, gegen(d)),
      art = STRASSE[neben(t, d).kind] || "q";
    if (
      t.type === "busbahnhof" &&
      T.some(u => u.type === "busbahnhof" && u !== t && lotVon.has(u) && Math.abs(u.x - t.x) + Math.abs(u.y - t.y) === 1)
    ) {
      f.land = "t"; // zweite Hälfte
      continue;
    }
    g.e[j] ||= art;
    X.arme(f, [d], g.e[j]);
    f.x.push({ x: t.type });
    lotVon.set(t, f);
  }
  // Orte und Haltestellen
  const wo = {};
  for (const p of Object.values(W.places)) {
    let f = X.bei(p.x, p.y);
    if (!f) continue;
    const s = p.side && neben(p, p.side),
      lot = s && lotVon.get(s);
    if (lot) f = lot;
    f.orte.push(p.name);
    if (p.kind === "halt") f.x.push({ x: "halt", still: 1 });
    else if (!lot && p.side) (f.haus ||= new Set()).add(kanteVon(n, p.side));
    wo[p.name] = f;
  }
  // Was geschieht
  for (const b of W.blocks) {
    const f = X.bei(b.x, b.y);
    if (!f) continue;
    if (b.side) f.hin = kanteVon(n, b.side);
    if (b.need) f.ev = { art: { polizei: "unfall", feuerwehr: "brand", ambulanz: "verletzt" }[b.need] };
    else if (b.side) {
      f.x.push({ x: "bauS", seite: seitlich(W.tiles[b.x + "," + b.y], b.side) || vec(n, kanteVon(n, b.side)) });
      fehlt.add("Halbseitige Sperrungen haben keine Uhrzeit mehr. Dort steht die ganze Zeit eine Baustelle");
    } else f.ev = { art: "gesperrt", von: Math.max(0, b.from - W.start), bis: b.to - W.start };
  }
  for (const d of W.dyn) {
    if (d.art === "schiff") {
      const t = (d.path || []).map(q => W.tiles[q.join()]).find(t => t?.kind === "brücke"),
        f = t && X.bei(t.x, t.y);
      if (!f?.e.includes("f")) fehlt.add("Ein Schiff, das von selbst fuhr, fällt weg");
      else {
        if (f.x.some(x => x.x === "klapp")) continue;
        f.x.push({ x: "klapp" });
        f.ev = { art: "bruecke", alle: 10 };
        fehlt.add("Das Schiff fährt nicht mehr von selbst. Die Brücke geht aber weiterhin auf");
      }
      continue;
    }
    const f = X.bei(d.x, d.y);
    if (d.art === "fels") f.ev = { art: "fels", alle: Math.min(30, d.every) };
    else {
      f.x.unshift({ x: "zebra" });
      f.ev = { art: "leute", alle: Math.min(30, Math.max(4, d.n + d.p)) };
    }
  }
  for (const z of W.fuss?.zebra || []) if (z.d === "M" && X.bei(z.x, z.y)) X.bei(z.x, z.y).x.push({ x: "zebra", still: 1 });
  if (W.fuss && (W.fuss.nische.length || W.fuss.hindernis.length || W.fuss.ohne.length))
    fehlt.add("Nischen, Hindernisse und Lücken im Trottoir fallen weg. Die Trottoirs entstehen jetzt von selbst");
  const S = X.landschaft(),
    feld = o => {
      const f = Array.isArray(o) ? X.bei(...o) : wo[o] || (/^\d+ \d+$/.test(o || "") ? X.bei(...o.split(" ").map(Number)) : null);
      return f && S.teile[R.key(f.q, f.r)] ? R.key(f.q, f.r) : null;
    },
    V = [];
  // In der Fusswelt fahren alle Fahrzeuge von selbst
  for (const v of W.fuss ? [] : W.vehicles) {
    const halte = v.netz ? v.ends : v.line && W.lines[v.line] ? W.lines[v.line] : v.via?.length > 1 ? v.via : [v.from, v.to],
      K = halte.map(feld);
    V.push({
      art: v.key,
      name: v.person,
      von: K[0],
      zu: K.at(-1),
      via: K.slice(1, -1).filter(Boolean),
      frist: v.deadline && v.deadline - W.start,
      ab: v.ab && v.ab - W.start,
      text: v.intent,
      linie: v.line && W.lines[v.line] ? v.line : undefined,
      bild: aussehen(W, v.person)
    });
    if (v.key === "tram") fehlt.add("Trams gibt es noch nicht. Dafür fährt ein Bus");
  }
  for (const z of W.trainsRaw) {
    V.push({ art: z.flug ? "flugzeug" : "zug", name: z.name, von: feld(z.a), zu: feld(z.b), ab: z.dep - W.start });
    fehlt.add("Züge und Flugzeuge mit Fahrplan fahren nicht mehr von selbst. Ihr steuert sie, ab der gleichen Zeit");
    if (z.takt) fehlt.add("Jeder Zug fährt nur noch einmal statt im Takt");
  }
  auftraege(W, V, feld, fehlt);
  aufstellen(S, V, fehlt);
  leuteDazu(
    S,
    (W.fuss?.leute || []).map(l => ({ ...l, weg: l.weg.map(feld).filter((k, i, a) => k && k !== a[i - 1]) })),
    W.start,
    fehlt
  );
  if (W.fracht?.length) fracht(W, S, fehlt);
  const g = verkehr((W.trafficRaw || []).length + (W.fuss ? W.vehicles.length : 0));
  if (g) S.grau = g;
  bilderDazu(S, W, b => (n === 4 ? { x: b.x * 150 - 75, y: b.y * 150 - 75, g: 100 * b.s } : { x: b.x, y: b.y, g: 100 * b.s }));
  return { S, W, fehlt };
}
// Aufträge: holen und bringen als Halte unterwegs, reihum auf die passenden Fahrzeuge verteilt
function auftraege(W, V, feld, fehlt) {
  let weg = 0;
  for (const [typ, , a, b, bis] of W.jobs || []) {
    const A = feld(a),
      Z = feld(b),
      art = { pizza: "pizza", paket: "lastwagen", taxi: "auto" }[typ],
      v = V.filter(v => v.art === art).sort((x, y) => (x.via?.length || 0) - (y.via?.length || 0))[0],
      belegt = v && [v.von, v.zu, ...(v.via || [])];
    if (!v || !A || !Z || A === Z || belegt.includes(A) || belegt.includes(Z) || v.via.length > 5) {
      weg++;
      continue;
    }
    v.via.push(A, Z);
    v.was = { ...v.was, [A]: "h", [Z]: "b" };
    const t = E4.parseTime(bis);
    if (t) v.bis = { ...v.bis, [Z]: t - W.start };
  }
  if (weg) fehlt.add(`Aufträge, die wegfallen: ${weg}. Ein Fahrzeug kann jeden Ort nur einmal anfahren und höchstens 8 Halte haben`);
  if (W.jobs?.length > weg) fehlt.add("Die Aufträge sind jetzt fest auf die Fahrzeuge verteilt");
}
function fracht(W, S) {
  for (const f of W.fracht)
    for (let i = 1; i < f.namen.length; i++) {
      const a = S.fz.find(x => x.name === f.namen[i - 1]),
        b = S.fz.find(x => x.name === f.namen[i]);
      if (a && b && a !== b) b.nach = a.nr;
    }
}

// ---------- Eine Strasse und Hinüber
function ausStrasse(txt, hin) {
  const M = ES.toModel(ES.parseLevel(txt)),
    fehlt = new Set(),
    S = { form: "strecke", n: 4, teile: {} },
    T = [], // Abschnitte mit Anfang und Ende in mm der alten Strasse
    dir = M.art === "hinueber" || hin;
  allgemein({ ...M, trafficRaw: M.traffic }, fehlt);
  let x0 = 0;
  for (const s of M.sections) {
    const n = Math.max(1, Math.round(s.len / 150));
    for (let i = 0; i < n; i++)
      T.push({ k: STRASSE[s.key] || "q", a: x0 + (s.len * i) / n, b: x0 + (s.len * (i + 1)) / n, x: [], orte: [] });
    x0 += s.len;
  }
  if (T.length < 2) T.push({ ...T[0], a: x0, b: x0 + 150, x: [], orte: [] });
  if (M.sections.some(s => s.key === "brücke")) fehlt.add("Der Fluss unter der Brücke fällt weg. Dort ist jetzt eine Gasse");
  const bei = x => {
      const i = T.findIndex(t => x < t.b);
      return i < 0 ? T.length - 1 : i;
    },
    mitte = o => (o.x != null ? o.x : (o.x0 + o.x1) / 2);
  for (const b of M.buses || []) for (const t of T) if (t.a >= b.x0 - 80 && t.b <= b.x1 + 80 && ARTEN[t.k].mitte) t.k = "b";
  // Zwei Breiten nebeneinander: der Übergang liegt im breiteren Stück (l und r: Kante links und rechts)
  T.forEach(t => (t.l = t.r = t.k));
  T.slice(1).forEach((t, i) => {
    const v = T[i];
    if (v.k === t.k) return;
    if (ARTEN[v.k].w > ARTEN[t.k].w && v.l === v.k) v.r = t.k;
    else t.l = v.k;
  });
  // Jedes Stück trägt nur ein Sonderteil: sonst ein freies daneben nehmen oder das Stück teilen
  const dazu = (x, o, seite) => {
    const i = bei(mitte(o)),
      geht = t => t && !t.x.length && SONDER[x].ok(netze([t.r, "m", t.l, "m"]), [t.r, "m", t.l, "m"]);
    let t = [T[i], T[i - 1], T[i + 1]].find(t => geht(t) && t.k === T[i].k);
    if (!t && geht({ ...T[i], l: T[i].k, r: T[i].k, x: [] })) {
      const v = T[i],
        m = (v.a + v.b) / 2;
      t = { ...v, a: m, l: v.k, x: [], orte: [], ev: undefined };
      T.splice(i + 1, 0, t);
      Object.assign(v, { b: m, r: v.k });
      if (!geht(t)) t = geht(v) ? v : null;
      if (!t) return dazu(x, o, seite);
    }
    if (!t) {
      fehlt.add(`${SONDER[x].n}: fällt weg, geht auf dieser Strassenart nicht`);
      return null;
    }
    t.x.push({ x, seite: seite && [0, seite] });
    return t;
  };
  for (const o of M.tunnels || []) dazu("tunnelS", o);
  for (const o of M.bays || []) dazu("ausweich", o, o.side);
  for (const o of M.stops || []) dazu("halt", o, o.side || 1)?.orte.push("Haltestelle " + o.line);
  for (const o of M.narrows || []) dazu("eng", o);
  for (const o of M.islands || []) dazu("insel", o);
  for (const o of M.deliveries || []) T[bei(mitte(o))].orte.push(o.name);
  for (const o of M.blocks || []) {
    if (o.need) T[bei(mitte(o))].ev = { art: { polizei: "unfall", feuerwehr: "brand", ambulanz: "verletzt" }[o.need] };
    else if (o.side) {
      dazu("bauS", o, o.side);
      fehlt.add("Halbseitige Sperrungen haben keine Uhrzeit mehr. Dort steht die ganze Zeit eine Baustelle");
    } else T[bei(mitte(o))].ev = { art: "gesperrt", von: Math.max(0, o.from - M.start), bis: o.to - M.start };
  }
  for (const o of M.dyn || []) {
    if (o.art === "schiff") fehlt.add("Das Schiff fällt weg, und die Brücke geht nicht mehr auf");
    else if (o.art === "fels") T[bei(o.x)].ev = { art: "fels", alle: Math.min(30, o.every) };
    else {
      const t = dazu("zebra", o);
      if (t) t.ev = { art: "leute", alle: Math.min(30, Math.max(4, o.n + o.p)) };
    }
  }
  const V = M.vehicles.map(v => {
    const i = bei(v.x),
      z = v.dir > 0 ? T.length - 1 : 0,
      via = [
        ...(v.via || []).filter(w => w.x != null),
        ...(v.key === "pizza" && !v.via?.some(w => w.x != null) ? M.deliveries || [] : []).map(d => ({ x: (d.x0 + d.x1) / 2 }))
      ]
        .filter(w => (w.x - v.x) * v.dir > 0)
        .sort((a, b) => (a.x - b.x) * v.dir)
        .map(w => bei(w.x));
    if (!dir) {
      if (v.from && !v.line) T[i].orte.push(v.from);
      if (v.to && !v.line) T[z].orte.push(v.to);
      (v.via || []).forEach(w => w.x != null && T[bei(w.x)].orte.push(w.name));
    }
    return {
      art: v.key,
      name: v.person,
      von: R.key(i, 0),
      zu: R.key(z, 0),
      via: via.map(j => R.key(j, 0)),
      neben: [1, -1, 2, -2, 3, -3].map(d => R.key(i + d * v.dir, 0)),
      frist: v.deadline && v.deadline - M.start,
      text: v.intent,
      bild: aussehen(M, v.person)
    };
  });
  T.forEach((t, i) => legen(S, { q: i, r: 0, x: t.x, orte: t.orte }, [t.r, "m", t.l, "m"], fehlt));
  ereignisse(
    S,
    T.map((t, i) => ({ q: i, r: 0, ev: t.ev })),
    fehlt
  );
  aufstellen(S, V, fehlt);
  if (dir && S.fz.length) S.hin = 1;
  bilderDazu(S, M, b => ({ x: (bei(b.x) + (b.x - T[bei(b.x)].a) / (T[bei(b.x)].b - T[bei(b.x)].a) - 0.5) * 150, y: b.y, g: 70 * b.s }));
  return { S, W: M, fehlt };
}

// ---------- Schiene, Wasser, Luft: { form, kacheln | abschnitte, zuege | schiffe | flugzeuge }
function ausForm(welt, d) {
  const n = d.form === "waben" ? 6 : 4,
    X = new Raster(n),
    fehlt = X.fehlt,
    K = d.form === "strecke" ? { bahn: bahnReihe, kanal: kanalReihe, flug: flugReihe }[welt](d.abschnitte || []) : d.kacheln || [],
    wo = {},
    ort = (f, name, vorne) => {
      f.orte.push(name);
      if (!wo[name] || vorne) wo[name] = [f];
      else wo[name].push(f);
    };
  for (const t of K) {
    const f = X.feld(t.x, t.y);
    if (welt === "bahn") {
      const P = teileVon(t),
        doppelt = P.some(p => p.arme.some(a => /[+-]/.test(a)));
      for (const p of P) X.arme(f, p.arme, doppelt ? "z" : "g");
      const w = P.find(p => p.art === "weiche");
      if (w) f.spitze = kanteVon(n, w.arme[0]);
      if (P.some(p => p.art === "spurwechsel")) f.x.push({ x: "wechsel" });
      if (t.tunnel) f.x.push({ x: "tunnelG" });
      if (t.bahnhof) {
        ort(f, t.bahnhof);
        f.x.push({ x: "bahnhof", still: 1 });
      }
      if (t.uebergang && n === 4) {
        const i = f.e.findIndex(Boolean);
        for (const j of [i + 1, i + 3]) f.e[j % 4] = "q";
      }
    } else if (welt === "kanal") {
      X.arme(f, t.arme, /fluss|see|meer/.test(t.wasser || "") ? "f" : "c");
      if (/schleuse/.test(t.art)) {
        f.x.push({ x: t.art });
        if (t.schleuse) ort(f, t.schleuse);
      }
      if (t.art === "hafen") f.x.push({ x: "hafen" });
      if (t.ausweiche) f.x.push({ x: "ausweichF" });
      if (t.hafen) ort(f, t.hafen, t.art === "hafen");
      if (t.strom) fehlt.add("Der Fluss hat keine Strömung mehr");
      if (t.bruecke) fehlt.add("Brücken über dem Wasser fallen weg");
      if (/see|meer/.test(t.wasser || "")) fehlt.add("See und Meer sind jetzt ein breiter Fluss");
    } else {
      const piste = /^(piste|pistenende|kurzpiste)$/.test(t.art);
      if (t.art === "kurzpiste") {
        X.arme(f, t.arme.slice(0, 2), "l");
        fehlt.add("Die kurze Piste fällt weg. Dort ist jetzt nur noch der Ort");
      } else if (piste) {
        const [a, b, c] = t.arme;
        X.arme(f, [a, b], "p");
        if (c) X.arme(f, [c], "r");
        if (t.art === "pistenende") {
          X.arme(f, [a], "l");
          f.x.push({ x: "start", still: 1 });
        }
      } else X.arme(f, t.arme, { vorfeld: "x", gate: "r", rollweg: "r" }[t.art] || "l");
      if (t.art === "gate") f.x.push({ x: "gate" });
      if (t.art === "platz") f.x.push({ x: "platzh" });
      if (t.sprung) f.x.push({ x: "sprung" });
      if (t.flughafen) ort(f, t.flughafen, piste);
      if (t.ort) ort(f, t.ort);
    }
  }
  for (const o of d.orte || []) if (!X.bei(o.x, o.y)) X.feld(o.x, o.y, "d").orte.push(o.name);
  for (const s of d.stoerungen || []) {
    const f = s.x != null && X.bei(s.x, s.y),
      art = {
        bahn: { sperrung: "gleis" },
        kanal: { sperrung: "treibholz", niedrigwasser: "niedrig", nebel: "nebel" },
        flug: { gewitter: "gewitter", schnee: "schnee", sperrung: "schnee", nebel: "nebel" }
      }[welt][s.art];
    const von = zeit(s.von, d.uhr),
      bis = zeit(s.bis, d.uhr);
    if (f && art && bis) f.ev = { art, von: von || 0, bis };
    else fehlt.add("Eine Störung fällt weg");
  }
  if (d.reisende?.length) fehlt.add("Reisende steigen nicht mehr um");
  const S = X.landschaft(),
    feld = (name, z) => {
      const l = (wo[name] || wo[String(name).replace(/ \w$/, "")] || []).filter(f => S.teile[R.key(f.q, f.r)]);
      // Am Start hinten einsteigen: dort endet das Gleis oder das Wasser
      const f = l.find(f => F.netzeAuf(S, R.key(f.q, f.r)).includes(z) && f.e.filter(Boolean).length === 1) || l[0];
      return f ? R.key(f.q, f.r) : null;
    },
    V = (d.zuege || d.schiffe || d.flugzeuge || []).map(v => {
      const z = F.FAHRZEUGE[FZ[v.typ]]?.z,
        name = h => (typeof h === "string" ? h : h?.ort || h?.bahnhof || h?.hafen || h?.name || h?.[0]),
        von = Array.isArray(v.start) ? R.key(...v.start) : feld(v.start, z);
      return {
        art: v.typ,
        name: v.id,
        von,
        zu: v.typ === "Kontrollschiff" ? von : feld(v.ziel, z),
        via: v.typ === "Kontrollschiff" ? [] : (v.halte || []).map(h => feld(name(h), z)).filter(Boolean),
        schleuse: v.schleusen && feld(v.schleusen[0], "F"),
        neben: (wo[v.start] || wo[String(v.start).replace(/ \w$/, "")] || []).map(f => R.key(f.q, f.r)),
        ab: zeit(v.ab, d.uhr) || 0
      };
    });
  aufstellen(S, V, fehlt);
  return { S, W: d, fehlt };
}
// Minuten ab Anfang: Zahl oder Uhrzeit
function zeit(t, uhr) {
  if (typeof t !== "string") return t ?? 0;
  const m = s => {
    const q = /(\d+):(\d+)/.exec(s || "");
    return q ? +q[1] * 60 + +q[2] : null;
  };
  return m(t) == null ? +t || 0 : m(t) - (m(uhr) ?? (m(t) >= 480 ? 480 : 420));
}

export function wandle(art, karte) {
  try {
    if (typeof karte !== "string" && !/form$/.test(karte?.kind || ""))
      return { name: karte?.name, fehlt: ["Ein freies Netz ohne Kacheln lässt sich nicht auf Kacheln übertragen"] };
    const o = /^(bahn|kanal|flug)$/.test(art)
      ? ausForm(art, karte)
      : /^(strasse|hinueber)$/.test(art)
        ? ausStrasse(karte, art === "hinueber")
        : ausWelt(/^waben/.test(art) ? 6 : 4, karte);
    if (!Object.keys(o.S.teile).length) return { name: o.W.name, fehlt: ["Die Karte ist leer"] };
    if (!o.S.leute?.length) o.S.leute = [];
    return { S: o.S, name: String(o.W.name || "Alte Karte").slice(0, 40), fehlt: [...o.fehlt] };
  } catch (e) {
    return { fehlt: ["Die Karte lässt sich nicht lesen: " + e.message] };
  }
}
