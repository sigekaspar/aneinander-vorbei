/* Flugwelt in den drei Formen der Strassen-Spielarten (ohne Bildschirm, läuft auch in Node):
   «strecke» (eine Linie hin und her), «kachel» (Quadrate), «waben» (Waben).
   Massstab wie überall: 1 Kachel/Wabe = 15 cm = 5 Felder zu 3 cm. In der Luft 1 Feld pro Runde = 100 km/h,
   am Boden 1 Strich (3 mm) pro Runde = 10 km/h. Eine Form wird in ein normales Flugwelt-Netz umgewandelt
   (src/engine/flug.js), alle Regeln bleiben (Tower, Freigaben, Schlepper, Warteschlaufe, Anrollen, Bremsweg).

   Kacheln/Waben: { x, y, art, arme, name?, spur?, breit?, gross?, gate?, ort?, sprung?, flughafen? }
   art (Luft):  «strecke» (2 Arme), «luftkreuzung» (3–4 Arme), «ort» (1 Arm: Ein-/Ausflug am Rand, mit sprung: Sprungplatz),
                «platz» (1 Arm: Helikopter- und Zeppelinplatz)
   art (Boden): «rollweg» (2 Arme), «rollkreuzung» (3–4 Arme), «vorfeld» (2 Arme, in der Mitte ein Gate zur Seite),
                «gate» (1 Arm: Vorfeld mit Gate am Ende), «piste» (2 Arme, gerade), «pistenende» (3 Arme: aussen, innen, Rollweg),
                «kurzpiste» (3 Arme: Piste in einer Kachel für Kleinflugzeuge, Rollweg zur dritten Seite)
   Gleiche Teile hintereinander werden zu einem Weg zusammengefügt: Strecken von Kreuzung zu Kreuzung, Rollwege, Pisten.
   Strecken bekommen Zahlen, Rollwege Buchstaben, Pisten Nummern (oder den Namen aus einer Kachel). */
import { KACHEL as K40, FELDER, GEGEN, kante, mitte, weg, EINHEIT, uhrzeit } from "./bahnform.js";

export const KACHEL = 150; /* mm pro Kachel/Wabe auf dem Plan (wie im Spiel: 1 Feld = 30 mm) */
const M = KACHEL / K40;
const ARM = 2;
const key = t => t.x + "," + t.y;
const sc = p => [p[0] * M, p[1] * M];
const VEC = {
  kachel: { N: [0, -1], O: [1, 0], S: [0, 1], W: [-1, 0] },
  waben: { O: [1, 0], NO: [1, -1], NW: [0, -1], W: [-1, 0], SW: [-1, 1], SO: [0, 1] }
};
export const nachbar = (form, t, d) => ({ x: t.x + VEC[form][d][0], y: t.y + VEC[form][d][1] });
export const LUFT = ["strecke", "luftkreuzung", "ort", "platz"];
export const BODEN = ["rollweg", "rollkreuzung", "vorfeld", "gate", "piste", "pistenende", "kurzpiste"];
const GATES = ["A", "B", "D", "E", "F", "H", "J", "K", "L", "M"];
const ROLLWEGE = ["C", "G", "R", "S", "T", "U", "V", "W", "X", "Y", "Z"];

const P = (form, t, d) => sc(kante(form, t, d));
const Mi = (form, t) => sc(mitte(form, t));
const zur = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];

/* Kacheln → Wege und Knoten der Flugwelt */
export function netzAusKacheln(form, kacheln, flughaefen = {}) {
  const errors = [],
    T = new Map(kacheln.map(t => [key(t), t]));
  /* 1. Flughäfen: zusammenhängende Boden-Kacheln */
  const fhVon = new Map(),
    namen = [];
  let nr = 0;
  for (const t0 of kacheln) {
    if (!BODEN.includes(t0.art) || fhVon.has(key(t0))) continue;
    const comp = [],
      st = [t0];
    fhVon.set(key(t0), null);
    while (st.length) {
      const t = st.pop();
      comp.push(t);
      for (const d of t.arme) {
        const n = T.get(key(nachbar(form, t, d)));
        if (n && BODEN.includes(n.art) && n.arme.includes(GEGEN[d]) && !fhVon.has(key(n))) {
          fhVon.set(key(n), null);
          st.push(n);
        }
      }
    }
    const nm = (comp.find(t => t.flughafen) || {}).flughafen || Object.keys(flughaefen)[nr] || "Flughafen " + (nr + 1);
    nr++;
    namen.push(nm);
    comp.forEach(t => fhVon.set(key(t), nm));
  }
  const fhs = {};
  for (const nm of namen) fhs[nm] = { name: nm, schlepper: (flughaefen[nm] && flughaefen[nm].schlepper) ?? 2 };
  const fhOf = t => fhVon.get(key(t)) || (t.flughafen && fhs[t.flughafen] ? t.flughafen : namen[0] || null);

  /* 2. Stücke pro Kachel: { id, pts, n, art, ends: [Ende a, Ende b], merge?, props }
        Ende: { port: "x,y|D" } | { knoten: id } | { seg: id, e: "a"|"b" } | { pisteEnde: "x,y|D" } | null */
  const segs = [],
    knoten = {},
    gateNr = {};
  const seg = (s, t) => {
    s.id = "s" + segs.length;
    s.tile = t;
    s.fh = fhOf(t);
    segs.push(s);
    return s;
  };
  const port = (t, d) => ({ port: key(t) + "|" + d });
  for (const t of kacheln) {
    const a = t.arme[0],
      b = t.arme[1],
      C = Mi(form, t),
      fh = fhOf(t);
    const arme = (art, kid, merge, extra = {}) =>
      t.arme.forEach(d => {
        const A = P(form, t, d);
        seg({ pts: [A, zur(A, C, 0.8)], n: ARM, art, ends: [port(t, d), { knoten: kid }], merge, ...extra }, t);
      });
    if (t.art === "strecke") {
      const sp = t.spur === 2 ? 2 : 1;
      seg(
        {
          pts: weg(form, t, a, b).map(sc),
          n: FELDER,
          art: "strecke",
          ends: [port(t, a), port(t, b)],
          merge: "strecke" + sp,
          spur: sp,
          name: t.name
        },
        t
      );
    } else if (t.art === "luftkreuzung") {
      const kid = "K" + t.x + "_" + t.y;
      knoten[kid] = { pos: C, art: "luft" };
      arme("strecke", kid, "strecke1");
    } else if (t.art === "ort") {
      const A = P(form, t, a),
        E = zur(A, P(form, t, GEGEN[a]), 0.9);
      seg(
        {
          pts: [A, E],
          n: FELDER,
          art: "strecke",
          ends: [port(t, a), null],
          station: t.ort || "Ausflug",
          halt: [FELDER - 1],
          sprung: !!t.sprung
        },
        t
      );
    } else if (t.art === "platz") {
      const A = P(form, t, a),
        B = zur(A, C, 1.15),
        E = zur(A, C, 1.55);
      const s1 = seg({ pts: [A, B], n: ARM, art: "strecke", ends: [port(t, a), null], merge: "strecke1" }, t);
      const s2 = seg(
        { pts: [E, B], n: 1, art: "platz", ends: [null, { seg: s1.id, e: "b" }], station: (fh || "Platz") + " H", name: "H" },
        t
      );
      void s2;
    } else if (t.art === "rollweg") {
      seg(
        {
          pts: weg(form, t, a, b).map(sc),
          n: FELDER,
          art: "rollweg",
          ends: [port(t, a), port(t, b)],
          merge: "rollweg" + (t.breit ? "b" : ""),
          breit: !!t.breit,
          name: t.name,
          ortName: t.ort
        },
        t
      );
    } else if (t.art === "rollkreuzung") {
      const kid = "K" + t.x + "_" + t.y;
      knoten[kid] = { pos: C, art: "boden", fh, breit: !!t.breit };
      arme("rollweg", kid, "rollweg" + (t.breit ? "b" : ""), { breit: !!t.breit });
    } else if (t.art === "vorfeld" || t.art === "gate") {
      const g = t.gate === false ? null : t.gate || GATES[(gateNr[fh] = (gateNr[fh] || 0) + 1) - 1];
      const station = (fh || "Flughafen") + " " + g;
      if (t.art === "vorfeld") {
        const kid = "K" + t.x + "_" + t.y;
        knoten[kid] = { pos: C, art: "vorfeld", fh };
        arme("vorfeld", kid, "vorfeld");
        /* Gate zur Seite: t.gs (Richtung) oder die freie Seite, die am weitesten nach unten zeigt */
        if (t.gate !== false) {
          const frei = Object.keys(EINHEIT).filter(
            d => !t.arme.some(x => x === d || EINHEIT[x][0] * EINHEIT[d][0] + EINHEIT[x][1] * EINHEIT[d][1] > 0.6)
          );
          const gs = t.gs || frei.sort((p, q) => EINHEIT[q][1] - EINHEIT[p][1])[0] || "S",
            s = EINHEIT[gs],
            G0 = [C[0] + s[0] * KACHEL * 0.42, C[1] + s[1] * KACHEL * 0.42],
            G1 = [C[0] + s[0] * KACHEL * 0.2, C[1] + s[1] * KACHEL * 0.2];
          seg({ pts: [G0, G1], n: 1, art: "gate", ends: [null, { knoten: kid }], station, gross: !!t.gross, gate: g }, t);
        }
      } else {
        const A = P(form, t, a),
          E = zur(A, P(form, t, GEGEN[a]), 0.95),
          B = zur(A, E, 0.72);
        const v = seg({ pts: [A, B], n: FELDER - 2, art: "vorfeld", ends: [port(t, a), null], merge: "vorfeld" }, t);
        seg({ pts: [E, B], n: 1, art: "gate", ends: [null, { seg: v.id, e: "b" }], station, gross: !!t.gross, gate: g }, t);
      }
    } else if (t.art === "piste" || t.art === "pistenende") {
      if (GEGEN[a] !== b) errors.push(`Kachel ${key(t)}: eine Piste muss gerade sein`);
      seg(
        { pts: [P(form, t, a), P(form, t, b)], n: FELDER, art: "piste", ends: [port(t, a), port(t, b)], merge: "piste", name: t.name },
        t
      );
      if (t.art === "pistenende") {
        const c = t.arme[2],
          A = P(form, t, c),
          E = zur(P(form, t, a), C, 0.12);
        seg(
          {
            pts: [A, zur(A, E, 0.55), E],
            n: ARM,
            art: "rollweg",
            ends: [port(t, c), { pisteEnde: key(t) + "|" + a }],
            merge: "rollweg" + (t.breit ? "b" : ""),
            breit: !!t.breit,
            ...(t.ort ? { station: t.ort, halt: [ARM - 1] } : {})
          },
          t
        );
      }
    } else if (t.art === "kurzpiste") {
      /* kleine Piste in einer Kachel (5 Felder, nur für Kleinflugzeuge): zwei kurze Rollwege von beiden Enden
         treffen sich auf einer Rollweg-Kreuzung, von dort geht ein Rollweg zur dritten Seite */
      if (GEGEN[a] !== b) errors.push(`Kachel ${key(t)}: eine Piste muss gerade sein`);
      const c = t.arme[2],
        kid = "K" + t.x + "_" + t.y,
        Pc = P(form, t, c),
        u = [(Pc[0] - C[0]) / (KACHEL / 2), (Pc[1] - C[1]) / (KACHEL / 2)],
        Kp = [C[0] + u[0] * KACHEL * 0.28, C[1] + u[1] * KACHEL * 0.28];
      knoten[kid] = { pos: Kp, art: "boden", fh };
      seg({ pts: [P(form, t, a), P(form, t, b)], n: FELDER, art: "piste", ends: [port(t, a), port(t, b)], name: t.name }, t);
      for (const d of [a, b]) {
        const E = zur(P(form, t, d), C, 0.14),
          E1 = [E[0] + u[0] * 13, E[1] + u[1] * 13];
        seg({ pts: [Kp, zur(Kp, E1, 0.6), E1, E], n: 1, art: "rollweg", ends: [{ knoten: kid }, { pisteEnde: key(t) + "|" + d }] }, t);
      }
      seg(
        {
          pts: [Pc, zur(Pc, Kp, 0.6)],
          n: 1,
          art: "rollweg",
          ends: [port(t, c), { knoten: kid }],
          merge: "rollweg",
          ...(t.ort ? { station: t.ort, halt: [0] } : {})
        },
        t
      );
    } else errors.push(`Kachel ${key(t)}: unbekannte Art ${t.art}`);
  }

  /* 3. Gegenüberliegende Enden finden (über die Kante) */
  const anPort = new Map();
  for (const s of segs) s.ends.forEach((e, i) => e && e.port && anPort.set(e.port, { s, i }));
  const gegenueber = p => {
    const [xy, d] = p.split("|"),
      [x, y] = xy.split(",").map(Number),
      n = nachbar(form, { x, y }, d);
    return anPort.get(key(n) + "|" + GEGEN[d]) || null;
  };
  /* 4. Zusammenfügen: gleiche Teile hintereinander (gleiches merge) */
  const ketten = [],
    inKette = new Set();
  for (const s0 of segs) {
    if (inKette.has(s0)) continue;
    /* an den Anfang der Kette gehen */
    let s = s0,
      i = 0,
      guard = 0;
    const weiter = (s, i) => {
      const e = s.ends[i];
      if (!s.merge || !e || !e.port) return null;
      const o = gegenueber(e.port);
      if (!o || o.s.merge !== s.merge || o.s === s0 || inKette.has(o.s)) return null;
      return o;
    };
    for (let o = weiter(s, 0); o && guard++ < 999; o = weiter(s, i)) {
      if (o.s === s0) break;
      s = o.s;
      i = 1 - o.i;
    }
    /* s ist der Anfang, i das freie Ende: von dort aus vorwärts */
    const kette = [];
    let cur = s,
      vorn = i; /* Ende von cur, das am Anfang liegt */
    guard = 0;
    while (cur && guard++ < 999) {
      kette.push({ s: cur, rev: vorn === 1 });
      inKette.add(cur);
      const hinten = 1 - vorn,
        e = cur.ends[hinten];
      if (!cur.merge || !e || !e.port) break;
      const o = gegenueber(e.port);
      if (!o || o.s.merge !== cur.merge || inKette.has(o.s)) break;
      cur = o.s;
      vorn = o.i;
    }
    ketten.push(kette);
  }
  /* 5. Wege aus den Ketten */
  const wege = {},
    endeVon = new Map(); /* "seg|i" → "Weg.a|b" */
  const zaehler = { strecke: 0, rollweg: 0, piste: 0 };
  const benannt = new Set(kacheln.map(t => t.name).filter(Boolean));
  const neuerName = art => {
    for (;;) {
      const nm =
        art === "strecke"
          ? String((zaehler.strecke += 1))
          : art === "piste"
            ? String((zaehler.piste += 1) + 1)
            : ROLLWEGE[zaehler.rollweg++] || "R" + zaehler.rollweg;
      if (!benannt.has(nm)) return nm;
    }
  };
  ketten.forEach((kette, k) => {
    const s0 = kette[0].s,
      wid =
        (s0.art === "piste"
          ? "P"
          : s0.art === "strecke"
            ? "S"
            : s0.art === "rollweg"
              ? "R"
              : s0.art === "gate"
                ? "G"
                : s0.art === "vorfeld"
                  ? "V"
                  : "H") + k;
    let pts = [],
      n = 0,
      halt = null;
    const w = { art: s0.art, a: [], b: [] };
    for (const { s, rev } of kette) {
      const p = rev ? s.pts.slice().reverse() : s.pts;
      pts = pts.length ? pts.concat(p.slice(1)) : p.slice();
      if (s.station) {
        w.station = s.station;
        halt = (s.halt || [0]).map(h => n + (rev ? s.n - 1 - h : h));
      }
      if (s.ortName) {
        w.station = s.ortName;
        halt = [n + Math.floor(s.n / 2)];
      }
      for (const f of ["name", "spur", "breit", "gross", "sprung", "gate"]) if (s[f] && w[f] === undefined) w[f] = s[f];
      n += s.n;
    }
    if (halt && kette.length > 1) w.halt = halt;
    else if (halt && !(halt.length === 1 && n === 1)) w.halt = halt;
    w.pts = pts;
    w.n = n;
    if (s0.fh && w.art !== "strecke") w.fh = s0.fh;
    if (["strecke", "rollweg", "piste"].includes(w.art) && !w.name && !(w.art === "strecke" && w.station)) w.name = neuerName(w.art);
    if (w.spur === 1) delete w.spur;
    wege[wid] = w;
    const erst = kette[0],
      letzt = kette[kette.length - 1];
    endeVon.set(erst.s.id + "|" + (erst.rev ? 1 : 0), wid + ".a");
    endeVon.set(letzt.s.id + "|" + (letzt.rev ? 0 : 1), wid + ".b");
    w._ends = [erst.s.ends[erst.rev ? 1 : 0], letzt.s.ends[letzt.rev ? 0 : 1]];
    w._tiles = kette.map(x => x.s);
  });
  /* 6. Enden verbinden */
  const pisteEnden = new Map(); /* "x,y|D" → "Weg.a|b" (Ende der Piste an dieser Kante) */
  for (const [wid, w] of Object.entries(wege)) {
    if (w.art !== "piste") continue;
    w._ends.forEach((e, i) => e && e.port && pisteEnden.set(e.port, wid + "." + (i ? "b" : "a")));
  }
  for (const [wid, w] of Object.entries(wege)) {
    w._ends.forEach((e, i) => {
      const f = i ? "b" : "a";
      if (!e) return;
      if (e.knoten) w[f].push(e.knoten);
      else if (e.seg) {
        const r = endeVon.get(e.seg + "|" + (e.e === "a" ? 0 : 1));
        if (r) w[f].push(r);
      } else if (e.pisteEnde) {
        const r = pisteEnden.get(e.pisteEnde);
        if (r) w[f].push(r);
        else errors.push(`Rollweg bei ${e.pisteEnde.split("|")[0]}: kommt nicht an ein Pistenende`);
      } else if (e.port) {
        const o = gegenueber(e.port);
        if (o) {
          const r = endeVon.get(o.s.id + "|" + o.i);
          if (r && r.split(".")[0] !== wid) w[f].push(r);
        }
      }
    });
    w.a = w.a.length === 0 ? null : w.a.length === 1 ? w.a[0] : w.a;
    w.b = w.b.length === 0 ? null : w.b.length === 1 ? w.b[0] : w.b;
    delete w._ends;
    delete w._tiles;
  }
  const fhKacheln = {};
  for (const t of kacheln) {
    const nm = fhVon.get(key(t));
    if (nm) (fhKacheln[nm] = fhKacheln[nm] || []).push(t);
  }
  return { wege, knoten, flughaefen: fhs, fhKacheln, errors };
}

/* Strecke: Abschnitte von links nach rechts in eine Reihe Kacheln (y = 1), Gates darunter, Luft an den Enden.
   ["ort", Name] am Anfang/Ende · ["strecke", n] · ["piste", n, Flughafen, { name?, halte?, gross? }] (Vorfeld mit Gates darunter) ·
   ["kurzpiste", Flugplatz, { name?, halte? }] (kleine Piste, 1 Kachel) · ["sprung", Name] (Sprungplatz unterwegs, oben) ·
   ["heli", Flughafen?] (Helikopterplatz H unten an einer Luftkreuzung) */
export function streckeZuKacheln(abschnitte) {
  const K = [];
  let x = 0;
  const y = 1;
  abschnitte.forEach((ab, i) => {
    const [art] = ab,
      erst = i === 0;
    if (art === "ort") K.push({ x: x++, y, art: "ort", arme: [erst ? "O" : "W"], ort: ab[1] });
    else if (art === "strecke") for (let q = 0; q < ab[1]; q++) K.push({ x: x++, y, art: "strecke", arme: ["W", "O"] });
    else if (art === "sprung") {
      K.push({ x, y, art: "luftkreuzung", arme: ["W", "O", "N"] });
      K.push({ x, y: y - 1, art: "ort", arme: ["S"], ort: ab[1], sprung: true });
      x++;
    } else if (art === "heli") {
      K.push({ x, y, art: "luftkreuzung", arme: ["W", "O", "S"] });
      K.push({ x, y: y + 1, art: "platz", arme: ["N"], ...(ab[1] ? { flughafen: ab[1] } : {}) });
      x++;
    } else if (art === "kurzpiste") {
      /* kleiner Flugplatz: Kurzpiste in der Reihe, darunter Vorfeld mit zwei Gates */
      const o = ab[2] || {};
      K.push({
        x,
        y,
        art: "kurzpiste",
        arme: ["W", "O", "S"],
        flughafen: ab[1] || "Flugplatz",
        ...(o.halte ? { ort: o.halte } : {}),
        ...(o.name ? { name: o.name } : {})
      });
      K.push({ x, y: y + 1, art: "vorfeld", arme: ["N", "O"] });
      K.push({ x: x + 1, y: y + 1, art: "gate", arme: ["W"] });
      x++;
    } else if (art === "piste") {
      /* Flughafen: Piste mit Pistenende links und rechts, darunter das Vorfeld mit Gates (Seitenwege zum Vorfeld) */
      const n = Math.max(2, ab[1] || 2),
        fh = ab[2] || "Flughafen",
        o = ab[3] || {};
      for (let q = 0; q < n; q++)
        K.push({
          x: x + q,
          y,
          art: q === 0 || q === n - 1 ? "pistenende" : "piste",
          arme: q === 0 ? ["W", "O", "S"] : q === n - 1 ? ["O", "W", "S"] : ["W", "O"],
          ...(q === 0 ? { flughafen: fh, ...(o.halte ? { ort: o.halte } : {}) } : {}),
          ...(o.breit && (q === 0 || q === n - 1) ? { breit: true } : {}),
          ...(o.name ? { name: o.name } : {})
        });
      for (let q = 0; q < n; q++) {
        const arme = q === 0 ? ["N", "O"] : q === n - 1 ? ["W", "N"] : ["W", "O"];
        if (q > 0 && q < n - 1 && o.gates != null && q >= o.gates - 1) K.push({ x: x + q, y: y + 1, art: "vorfeld", arme, gate: false });
        else K.push({ x: x + q, y: y + 1, art: "vorfeld", arme, ...(o.gross && q === 0 ? { gross: true } : {}) });
      }
      x += n;
    }
  });
  return K;
}

/* Ein Form-Level in ein Flugwelt-Level umwandeln.
   lv: { form, name, story, kacheln | abschnitte, flughaefen?: { Name: { schlepper } }, flugzeuge: [...],
         gelaende?: { zeilen, inseln, deko } (Landschaft wie auf der gezeichneten Karte, src/levels/flug-zeichnung.js;
                    die Zeilen sind ein Raster aus Quadraten von Kachelgrösse über das ganze Blatt, auch bei Waben) } */
export function formLevel(lv) {
  const form = lv.form === "waben" ? "waben" : "kachel",
    kacheln = lv.form === "strecke" ? streckeZuKacheln(lv.abschnitte || []) : lv.kacheln || [],
    { wege, knoten, flughaefen, fhKacheln, errors } = netzAusKacheln(form, kacheln, lv.flughaefen || {});
  const pts = Object.values(wege)
      .flatMap(w => w.pts)
      .concat(Object.values(knoten).map(k => k.pos)),
    tiles = kacheln.map(t => Mi(form, t)),
    G = lv.gelaende && lv.gelaende.zeilen ? lv.gelaende : null,
    alle = pts.concat(
      tiles.map(c => [c[0] - KACHEL / 2, c[1] - KACHEL / 2]),
      tiles.map(c => [c[0] + KACHEL / 2, c[1] + KACHEL / 2]),
      /* Landschaft (See, Land, Stadt) über das ganze Blatt */
      G
        ? [
            [0, 0],
            [G.zeilen[0].length * KACHEL, G.zeilen.length * KACHEL]
          ]
        : []
    );
  const x0 = Math.min(...alle.map(p => p[0])) - 10,
    y0 = Math.min(...alle.map(p => p[1])) - 10,
    x1 = Math.max(...alle.map(p => p[0])) + 10,
    y1 = Math.max(...alle.map(p => p[1])) + 10;
  const sh = p => [p[0] - x0, p[1] - y0];
  for (const w of Object.values(wege)) w.pts = w.pts.map(sh);
  for (const k of Object.values(knoten)) k.pos = sh(k.pos);
  /* Namen: Flughäfen unter ihrer ersten Kachel, Orte bei ihrer Kachel, Tower neben dem ersten Gate */
  const namen = [],
    tower = [],
    gesehen = new Set();
  for (const t of kacheln) {
    const c = sh(Mi(form, t));
    if (t.art === "ort" && t.sprung && t.ort && !gesehen.has(t.ort)) {
      gesehen.add(t.ort);
      namen.push([t.ort, c[0], c[1] + KACHEL * 0.36, 9]);
    }
  }
  for (const nm of Object.keys(flughaefen)) {
    const gt = (fhKacheln[nm] || []).find(t => t.art === "vorfeld" || t.art === "gate");
    if (gt) {
      const c = sh(Mi(form, gt));
      tower.push([c[0] - KACHEL * 0.32, c[1] - KACHEL * 0.3]);
      namen.push([nm, c[0] - KACHEL * 0.46, c[1] + KACHEL * 0.44, 10, "start"]);
    }
  }
  /* Detailstufe (wie Zug und Schiff, 15.12.2026): uhr «7:00» (Start), schluss, Flugzeuge mit ab (Uhrzeit oder Minuten),
     reisende [{ name, von, nach, ueber?, ab? }], orte [{ name, x, y, icon? }] (Häuser auf leeren Kacheln),
     stoerungen [{ art: gewitter|voegel|sperrung|nebel|verspaetung, x, y (Kachel) | flughafen | flugzeug, von, bis, grund, min }] */
  const start = uhrzeit(lv.uhr || "") || 480,
    runde = t => (t == null || t === "" ? null : typeof t === "number" ? t : uhrzeit(t) != null ? uhrzeit(t) - start : null);
  const flugzeuge = (lv.flugzeuge || []).map(f => ({ ...f, ...(f.ab != null ? { ab: runde(f.ab) || 0 } : {}) }));
  const tileBei = (x, y) => kacheln.find(q => q.x === x && q.y === y);
  const stoerungen = (lv.stoerungen || []).map(st => {
    const o = { art: st.art, grund: st.grund || "", von: runde(st.von) || 0, bis: runde(st.bis) };
    if (st.art === "verspaetung") {
      const f = flugzeuge.find(z => z.id === st.flugzeug);
      if (!f) errors.push(`Störung: Flugzeug ${st.flugzeug} fehlt`);
      else ((f.ab = (f.ab || 0) + (st.min || 0)), (f.verspaetet = { min: st.min || 0, grund: st.grund || "" }));
      return { ...o, flugzeug: st.flugzeug, min: st.min || 0 };
    }
    if (st.art === "nebel") {
      if (!flughaefen[st.flughafen]) errors.push(`Störung Nebel: Flughafen ${st.flughafen} fehlt`);
      const gt = (fhKacheln[st.flughafen] || []).find(t => t.art === "piste" || t.art === "pistenende" || t.art === "kurzpiste");
      return { ...o, flughafen: st.flughafen, ...(gt ? { p: sh(Mi(form, gt)), x: gt.x, y: gt.y } : {}) };
    }
    const t = tileBei(st.x, st.y);
    if (!t) {
      errors.push(`Störung ${st.grund || st.art}: keine Kachel bei ${st.x},${st.y}`);
      return o;
    }
    const c = sh(Mi(form, t));
    return { ...o, x: st.x, y: st.y, p: c, bereich: [c[0], c[1], KACHEL * (form === "waben" ? 0.5 : 0.56)] };
  });
  const gebaeude = (lv.orte || []).map(o => {
    const [cx, cy] = sh(Mi(form, o));
    return [cx, cy, o.name, o.icon || "🏠"];
  });
  return {
    form: lv.form,
    name: lv.name,
    story: lv.story || "",
    kap: lv.kap,
    size: [x1 - x0, y1 - y0],
    wege,
    knoten,
    flughaefen,
    start,
    ...(lv.schluss ? { schluss: lv.schluss } : {}),
    ...(lv.reisende ? { reisende: lv.reisende.map(p => ({ ...p, ...(p.ab != null ? { ab: runde(p.ab) || 0 } : {}) })) } : {}),
    ...(stoerungen.length ? { stoerungen } : {}),
    flugzeuge,
    kacheln: kacheln.map(t => ({ x: t.x, y: t.y, c: sh(Mi(form, t)), boden: BODEN.includes(t.art) })),
    /* Landschaft wie auf der gezeichneten Karte: Zeilen pro Kachelreihe, Inseln und Verzierung in Kacheln gemessen */
    ...(G ? { gelaende: { ...G, k: KACHEL, o: sh([0, 0]) } } : {}),
    deco: { namen, tower, ...(gebaeude.length ? { gebaeude } : {}) },
    errors
  };
}
