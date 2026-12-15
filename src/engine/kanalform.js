/* Schiffswelt (Kanalwelt) in den drei Formen der Strassen-Spielarten (ohne Bildschirm, läuft auch in Node):
   - «strecke»: ein Wasserweg zum Hin- und Herfahren (wie «Eine Strasse»), aus Abschnitten
   - «kachel»: alles in Quadraten (wie die Kachelwelt)
   - «waben»: alles in Waben (wie die Wabenwelt)
   Massstab wie bei den Autos: 1 Kachel/Wabe = 15 cm = 5 Felder zu 3 cm, beim Schiff 5 km/h pro Feld.
   Eine Form wird in ein normales Kanalwelt-Netz umgewandelt (Wege mit Feldern, Knoten = Abzweig/Kreuzung),
   dann gelten alle Regeln der Kanalwelt (Breite, Länge, Schleusen, Kontrollschiffe, Strömung).

   Kacheln/Waben: { x, y, art, arme, wasser?, ausweiche?, strom?, hafen?, schleuse?, unten?, breite? }
   art: «wasser» (2 Arme: gerade oder Kurve), «hafen» (1 Arm, Hafen am Ende), «schleuse» (2 Arme, die ganze Kachel ist
        die Kammer, 5 Felder lang), «doppelschleuse» (zwei Kammern nebeneinander), «abzweig» (3 Arme), «kreuzung» (4 Arme).
   wasser: kanal (Breite 3, Standard), fluss (4), seekanal (4), see (8), meer (12).
   ausweiche: true = Ausweichstelle (breiter). strom: Arm, zu dem das Wasser fliesst (nur Fluss).
   hafen: Name des Hafens (bei «wasser»: Anlegestelle unterwegs). schleuse: Name; unten: Arm auf der unteren Seite.
   bruecke: Name einer Klappbrücke (nur «wasser»): hohe Schiffe kommen nur durch, wenn sie offen ist.
   Arme Kachel: N O S W. Arme Wabe: O NO NW W SW SO.

   Detailstufe (wie Zug): uhr «7:30» (Start), schluss, orte [{name, x, y}] (Häuser auf leeren Kacheln),
   reisende [{name, von, nach}], Schiffe mit ab (Uhrzeit oder Minuten), beladen, halte [{at, min?, ab?, laden?, loeschen?}],
   stoerungen [{art: sperrung|niedrigwasser|nebel|schleuse|verspaetung, x, y (Kachel) oder schleuse (Name), von, bis, grund,
   schiff + min (Verspätung)}]. Uhrzeiten werden Runden nach dem Start. */
import { KACHEL, FELDER, GEGEN, kante, mitte, weg, EINHEIT, uhrzeit } from "./bahnform.js";

export { KACHEL, FELDER };
export const KMH = 5; /* 1 Feld (3 cm) pro Runde = 5 km/h */
/* Zeichnen: Wasser und Schiffe pro Breite (Spiel-Einheiten, 40 pro Kachel). Kanal (3) ≈ 2,2 cm auf der 15-cm-Kachel. */
export const SCHIFF_B = 1.6;
export const wasserBreite = b => Math.min(22, 0.8 + 1.7 * b);
/* Linie seitlich verschieben (für die zwei Kammern der Doppelschleuse) */
function versetzt(pts, off) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)],
      b = pts[Math.min(pts.length - 1, i + 1)],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      l = Math.hypot(dx, dy) || 1;
    return [p[0] - (dy / l) * off, p[1] + (dx / l) * off];
  });
}
const WASSER = ["kanal", "fluss", "seekanal", "see", "meer"];
const ARM = 2; /* Felder pro Arm an Abzweig und Kreuzung (2 + Knoten + 2 = 5) */
const key = t => t.x + "," + t.y;
const id = (t, s = "") => "W" + t.x + "_" + t.y + s;

/* Nachbar über eine Kante */
const VEC = {
  kachel: { N: [0, -1], O: [1, 0], S: [0, 1], W: [-1, 0] },
  waben: { O: [1, 0], NO: [1, -1], NW: [0, -1], W: [-1, 0], SW: [-1, 1], SO: [0, 1] }
};
export const nachbar = (form, t, d) => ({ x: t.x + VEC[form][d][0], y: t.y + VEC[form][d][1] });

/* Kacheln → Wege und Knoten der Kanalwelt */
export function netzAusKacheln(form, kacheln) {
  const errors = [],
    wege = {},
    knoten = {},
    PORT = new Map(), // "x,y|Richtung" → Ende eines Wegs ("Id.a"/"Id.b")
    offen = []; // [Weg-Ende, Kachel, Richtung]
  const M = new Map(kacheln.map(t => [key(t), t]));
  const rand = (t, d, ende) => {
    if (!PORT.has(key(t) + "|" + d)) PORT.set(key(t) + "|" + d, ende);
    offen.push([ende, t, d]);
  };
  for (const t of kacheln) {
    const art = t.art || "wasser",
      typ = WASSER.includes(t.wasser) ? t.wasser : "kanal",
      [a, b] = t.arme || [];
    if (!VEC[form] || (t.arme || []).some(d => !VEC[form][d])) {
      errors.push(`Kachel ${key(t)}: unbekannte Richtung ${(t.arme || []).join(",")}`);
      continue;
    }
    const strom = t.strom ? (t.strom === b ? "b" : t.strom === a ? "a" : null) : null;
    if (art === "wasser") {
      const w = { pts: weg(form, t, a, b), n: FELDER, art: typ, a: null, b: null };
      if (t.ausweiche) w.zones = [[0, FELDER - 1, "ausweiche"]];
      if (strom) w.strom = strom;
      if (t.hafen) w.station = t.hafen;
      if (t.bruecke) w.bruecke = t.bruecke;
      wege[id(t)] = w;
      rand(t, a, id(t) + ".a");
      rand(t, b, id(t) + ".b");
    } else if (art === "hafen") {
      /* 4 Felder Wasser, dann der Hafen (1 Feld, breit, langsam) */
      const A = kante(form, t, a),
        u = EINHEIT[a],
        B = [A[0] - (u[0] * KACHEL * 4) / 5, A[1] - (u[1] * KACHEL * 4) / 5],
        C = [A[0] - u[0] * KACHEL, A[1] - u[1] * KACHEL];
      wege[id(t)] = { pts: [A, B], n: FELDER - 1, art: typ === "kanal" ? "vorhafen" : typ, a: null, b: id(t, "h") + ".a" };
      wege[id(t, "h")] = { pts: [B, C], n: 1, art: "hafen", station: t.hafen || "Hafen", a: id(t) + ".b", b: null };
      rand(t, a, id(t) + ".a");
    } else if (art === "schleuse" || art === "doppelschleuse") {
      const unten = t.unten === b ? "b" : "a",
        name = t.schleuse || "Schleuse",
        breite = t.breite || 3;
      if (art === "schleuse") {
        wege[id(t)] = { pts: weg(form, t, a, b), n: FELDER, art: "kammer", a: null, b: null, schleuse: { name, unten, breite } };
        rand(t, a, id(t) + ".a");
        rand(t, b, id(t) + ".b");
      } else {
        /* zwei Kammern nebeneinander, beide mit den gleichen Nachbarn */
        /* ohne Lücke: die Mauern der beiden Kammern liegen aneinander */
        const off = wasserBreite(breite) / 2 + 1.5,
          mitte0 = weg(form, t, a, b);
        [
          ["", -1, " links"],
          ["b", 1, " rechts"]
        ].forEach(([s, seite, zusatz]) => {
          const pts = versetzt(mitte0, seite * off);
          wege[id(t, s)] = { pts, n: FELDER, art: "kammer", a: null, b: null, schleuse: { name: name + zusatz, unten, breite } };
          rand(t, a, id(t, s) + ".a");
          rand(t, b, id(t, s) + ".b");
        });
      }
    } else if (art === "abzweig" || art === "kreuzung") {
      const k = "K" + t.x + "_" + t.y,
        C = mitte(form, t);
      knoten[k] = { pos: C, art: typ === "kanal" ? "kanal" : typ };
      for (const d of t.arme) {
        const A = kante(form, t, d),
          u = EINHEIT[d],
          r = KACHEL / 2 - KACHEL / 10; // bis knapp vor die Mitte
        const E = [A[0] - u[0] * r, A[1] - u[1] * r];
        wege[id(t, d)] = { pts: [A, E], n: ARM, art: typ, a: null, b: k };
        rand(t, d, id(t, d) + ".a");
      }
    } else errors.push(`Kachel ${key(t)}: unbekannte Art ${art}`);
  }
  /* Verbinden: jedes Ende mit dem Gegenstück beim Nachbarn */
  for (const [ende, t, d] of offen) {
    const nb = nachbar(form, t, d),
      n = M.get(key(nb));
    if (!n) continue;
    const gegen = PORT.get(key(nb) + "|" + GEGEN[d]);
    if (!gegen) {
      errors.push(`Kachel ${key(t)}: bei ${d} passt der Nachbar nicht`);
      continue;
    }
    const [wid, e] = ende.split(".");
    if (wege[wid][e] == null) wege[wid][e] = gegen;
  }
  return { wege, knoten, errors };
}

/* Strecke: Abschnitte von links nach rechts in eine Reihe Kacheln
   ["hafen", Name, wasser?] am Anfang/Ende · [wasser, n] mit wasser = kanal|fluss|seekanal|see|meer
   ["fluss", n, strom "O"|"W"] · ["ausweiche", n] · ["halt", Name, wasser?] (Anlegestelle)
   ["schleuse", Name, unten "W"|"O", breite?] · ["doppelschleuse", Name, unten, breite?] */
export function streckeZuKacheln(abschnitte) {
  const K = [];
  let x = 0;
  const y = 0;
  abschnitte.forEach((ab, i) => {
    const [art] = ab,
      erst = i === 0;
    if (art === "hafen") {
      K.push({ x: x++, y, art: "hafen", arme: [erst ? "O" : "W"], hafen: ab[1], wasser: ab[2] });
    } else if (art === "halt") K.push({ x: x++, y, art: "wasser", arme: ["W", "O"], hafen: ab[1], wasser: ab[2] || "kanal" });
    else if (art === "schleuse" || art === "doppelschleuse")
      K.push({ x: x++, y, art, arme: ["W", "O"], schleuse: ab[1], unten: ab[2] || "W", ...(ab[3] ? { breite: ab[3] } : {}) });
    else if (art === "ausweiche") for (let q = 0; q < ab[1]; q++) K.push({ x: x++, y, art: "wasser", arme: ["W", "O"], ausweiche: true });
    else if (WASSER.includes(art))
      for (let q = 0; q < ab[1]; q++)
        K.push({ x: x++, y, art: "wasser", arme: ["W", "O"], wasser: art, ...(ab[2] ? { strom: ab[2] } : {}) });
  });
  return K;
}

/* Ein Form-Level in ein Kanalwelt-Level umwandeln.
   lv: { form, name, story, kacheln | abschnitte, wasser: { Schleuse: "u"|"o" }, schiffe: [...] }
   Schiffe wie in der Kanalwelt; Kontrollschiffe: start = Hafen oder [x, y] (Kachel), schleusen = Namen. */
export function formLevel(lv) {
  const form = lv.form === "waben" ? "waben" : "kachel",
    kacheln = lv.form === "strecke" ? streckeZuKacheln(lv.abschnitte || []) : lv.kacheln || [],
    { wege, knoten, errors } = netzAusKacheln(form, kacheln);
  /* Schleusen-Namen → Kammern (Doppelschleuse: beide) */
  const kammern = name =>
    Object.entries(wege)
      .filter(([, w]) => w.schleuse && (w.schleuse.name === name || w.schleuse.name.replace(/ (links|rechts)$/, "") === name))
      .map(([k]) => k);
  const wasser = {};
  for (const [name, st] of Object.entries(lv.wasser || {})) {
    const ks = kammern(name);
    if (!ks.length) errors.push(`Schleuse ${name} fehlt`);
    ks.forEach((k, j) => (wasser[k] = Array.isArray(st) ? st[j] || st[0] : st));
  }
  /* ohne Angabe: Wasser unten; bei der Doppelschleuse die zweite Kammer oben */
  for (const [k, w] of Object.entries(wege)) if (w.schleuse && !wasser[k]) wasser[k] = / rechts$/.test(w.schleuse.name) ? "o" : "u";
  /* Uhr: Runde 0 = Startzeit; Uhrzeiten («7:42») werden Runden */
  const start = uhrzeit(lv.uhr || "") || 480,
    runde = t => (t == null || t === "" ? null : typeof t === "number" ? t : uhrzeit(t) != null ? uhrzeit(t) - start : null);
  const schiffe = (lv.schiffe || []).map(s => {
    const o = { ...s };
    if (s.ab != null) o.ab = runde(s.ab) || 0;
    if (s.halte) o.halte = s.halte.map(h => (typeof h === "string" ? h : { ...h, ...(h.ab != null ? { ab: runde(h.ab) } : {}) }));
    if (Array.isArray(s.start)) {
      const t = kacheln.find(q => q.x === s.start[0] && q.y === s.start[1]);
      const w = t && Object.keys(wege).find(k => k === id(t) || k.startsWith(id(t)));
      if (!w) errors.push(`${s.id}: keine Kachel bei ${s.start}`);
      o.start = w ? w + ":" + Math.floor(wege[w].n / 2) : "";
    }
    if (s.schleusen) o.schleusen = s.schleusen.flatMap(n => (wege[n] ? [n] : kammern(n)));
    return o;
  });
  /* Grösse und Namen */
  const pts = Object.values(wege).flatMap(w => w.pts),
    xs = pts.map(p => p[0]),
    ys = pts.map(p => p[1]),
    rand = KACHEL / 2;
  const x0 = Math.min(...xs) - rand,
    y0 = Math.min(...ys) - rand;
  const sh = p => [p[0] - x0, p[1] - y0];
  for (const w of Object.values(wege)) w.pts = w.pts.map(sh);
  for (const k of Object.values(knoten)) k.pos = sh(k.pos);
  const namen = [],
    gesehen = new Set();
  for (const t of kacheln) {
    const c = sh(mitte(form, t)),
      n = t.art === "schleuse" || t.art === "doppelschleuse" ? t.schleuse : t.hafen;
    if (!n || gesehen.has(n)) continue;
    gesehen.add(n);
    if (t.art === "hafen" && !["O", "W"].includes(t.arme[0])) namen.push([n, c[0] + 14, c[1] + 2, 6, "start"]);
    else if (t.art !== "hafen" && t.art !== "wasser" && !(t.arme.includes("O") && t.arme.includes("W")))
      namen.push([n, c[0] + KACHEL / 2 + 2, c[1] - KACHEL / 2 + 5, 4.6, "start"]);
    else namen.push([n, c[0], c[1] - KACHEL / 2 + (t.art === "hafen" ? 6 : 3), t.art === "hafen" ? 6 : 4.6]);
  }
  const tiles = kacheln.map(t => ({ x: t.x, y: t.y, c: sh(mitte(form, t)) }));
  /* Störungen: Kachel → Wege (alle Wege, deren Id mit der Kachel beginnt) */
  const wegeBei = (x, y) => Object.keys(wege).filter(k => new RegExp(`^W${x}_${y}(?![0-9])`).test(k));
  const stoerungen = (lv.stoerungen || []).map(st => {
    const o = { art: st.art, grund: st.grund || "", von: runde(st.von) || 0, bis: runde(st.bis), x: st.x, y: st.y };
    if (st.art === "verspaetung") {
      const sch = schiffe.find(z => z.id === st.schiff);
      if (!sch) errors.push(`Störung: Schiff ${st.schiff} fehlt`);
      else ((sch.ab = (sch.ab || 0) + (st.min || 0)), (sch.verspaetet = { min: st.min || 0, grund: st.grund || "" }));
      return { ...o, schiff: st.schiff, min: st.min || 0, wege: [] };
    }
    if (st.art === "schleuse") {
      o.wege = st.schleuse ? kammern(st.schleuse) : wegeBei(st.x, st.y).filter(k => wege[k].schleuse);
      o.schleuse = st.schleuse || (o.wege[0] && wege[o.wege[0]].schleuse.name.replace(/ (links|rechts)$/, ""));
      if (!o.wege.length) errors.push(`Störung: keine Schleuse ${st.schleuse || st.x + "," + st.y}`);
    } else {
      o.wege = wegeBei(st.x, st.y);
      if (!o.wege.length) errors.push(`Störung: keine Kachel bei ${st.x},${st.y}`);
    }
    if (st.x == null && o.wege.length) {
      const t = kacheln.find(q => wegeBei(q.x, q.y).includes(o.wege[0]));
      if (t) ((o.x = t.x), (o.y = t.y));
    }
    const t = kacheln.find(q => q.x === o.x && q.y === o.y);
    if (t) o.p = sh(mitte(form, t));
    return o;
  });
  /* Orte (Häuser mit Namen) auf leeren Kacheln, Brücken mit Strasse */
  const gebaeude = (lv.orte || []).map(o => {
    const [cx, cy] = sh(mitte(form, o));
    return [cx - 9, cy - 5, 18, 11, o.name];
  });
  return {
    form: lv.form,
    kmh: KMH,
    name: lv.name,
    story: lv.story || "",
    kap: lv.kap,
    size: [Math.max(...xs) - x0 + rand, Math.max(...ys) - y0 + rand],
    wege,
    knoten,
    wasser,
    schiffe,
    kacheln: tiles,
    deco: { namen, ...(gebaeude.length ? { gebaeude } : {}) },
    start,
    ...(lv.schluss ? { schluss: lv.schluss } : {}),
    ...(lv.reisende ? { reisende: lv.reisende } : {}),
    ...(stoerungen.length ? { stoerungen } : {}),
    errors
  };
}
