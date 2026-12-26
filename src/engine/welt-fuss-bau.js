/* Baumodus der Welt «Zu Fuss»: Karte als einfaches Modell, passende Strassenstücke, Text schreiben und lesen. Ohne Bedienung (src/modes/fuss-bauen.js).
   form = "strecke" (eine Strasse in der Mitte), "kachel" oder "waben"; E = Motor dazu.
   Modell M: { name, stufe, story, ende, start, T: { "x,y": Feld }, orte, zebra, nische, hindernis, ohne, fz, leute, verkehr }
   Feld = { land: "Wiese" } oder { art: "dorfstrasse", arme: ["W", "E"], ak: { W: "dorfstrasse", … }, kreisel } */
import * as P from "./welt-fuss.js";

export const ARTEN = ["gasse", "quartierstrasse", "dorfstrasse", "hauptstrasse"],
  LAND = ["Wiese", "Park", "Wald"],
  LEUTE = ["Kind", "Rollstuhl", "Kinderwagen", "Rollator", "Joggerin"],
  FAHRZEUGE = ["Auto", "Velo", "Kleinbus", "Töff", "Lastwagen"],
  FORMEN = { ende: "Ende", gerade: "Gerade", kurve: "Kurve", abzweigung: "Abzweigung", kreuzung: "Kreuzung", kreisel: "Kreisel" },
  VERKEHR = { aus: "keiner", wenig: "wenig", viel: "viel" },
  MAX = { x: 12, y: 9 };
const HAUS = ["Bäckerei", "Schule", "Post", "Kiosk", "Kirche", "Laden", "Kita", "Apotheke", "Bibliothek", "Werkstatt", "Café", "Mühle"],
  NAMEN = {
    Kind: ["Mia", "Tim", "Noah", "Lara"],
    Rollstuhl: ["Herr Ott", "Frau Koller"],
    Kinderwagen: ["Lea", "Jonas"],
    Rollator: ["Rosa", "Herr Weber"],
    Joggerin: ["Sara", "Nina"],
    Auto: ["Herr Rossi", "Mama Huber", "Herr Meili"],
    Velo: ["Lina", "Beni"],
    Kleinbus: ["Frau Frei", "Herr Iten"],
    Töff: ["Reto", "Vera"],
    Lastwagen: ["Urs", "Frau Zgraggen"]
  };
const gross = s => s[0].toUpperCase() + s.slice(1),
  schl = (x, y) => x + "," + y,
  xy = k => k.split(",").map(Number);
export const hm = m => Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");

export function makeBau(form, E) {
  const hex = form === "waben",
    strecke = form === "strecke",
    /* im Uhrzeigersinn */
    DS = hex ? ["O", "SO", "SW", "W", "NW", "NO"] : ["N", "E", "S", "W"],
    GERADE = hex ? ["W", "O"] : ["W", "E"],
    nb = (k, d) => {
      const [x, y] = xy(k);
      return schl(x + E.DIR[d][0], y + E.DIR[d][1]);
    },
    dreh = (d, n) => DS[(DS.indexOf(d) + n) % DS.length],
    ordne = a => DS.filter(d => a.includes(d));

  /* ---------- leere Karte ---------- */
  const strasse = (arme, art) => ({ art, arme: ordne(arme), ak: Object.fromEntries(arme.map(d => [d, art])) });
  function neu(name = "Meine Karte") {
    const M = {
      name,
      stufe: "mittel",
      story: "",
      ende: "",
      start: 450,
      T: {},
      orte: [],
      zebra: [],
      nische: [],
      hindernis: [],
      ohne: [],
      fz: [],
      leute: [],
      verkehr: "aus"
    };
    if (strecke) [1, 2, 3].forEach(x => (M.T[schl(x, 1)] = strasse(GERADE, "dorfstrasse")));
    else M.T["1,1"] = strasse(GERADE, "quartierstrasse");
    return M;
  }

  /* ---------- lesen und schreiben ---------- */
  function lies(txt) {
    const W = E.parseWorld(txt),
      M = neu(W.name || "Meine Karte"),
      Q = W.fuss || {};
    M.T = {};
    Object.assign(M, { stufe: W.stufe || "mittel", story: W.story || "", ende: W.outro || "", start: W.start });
    Object.values(W.tiles).forEach(t => {
      M.T[schl(t.x, t.y)] =
        t.type === "strasse"
          ? {
              art: t.kreisel ? "kreisel" : t.kind,
              arme: ordne(t.arms),
              ak: Object.fromEntries(t.arms.map(d => [d, E.armKind(t, d)])),
              ...(t.kreisel ? { kreisel: true } : {})
            }
          : { land: gross(t.type) };
    });
    Object.values(W.places).forEach(p => M.orte.push({ n: p.name, x: p.x, y: p.y, d: p.side }));
    ["zebra", "nische", "hindernis", "ohne"].forEach(k => (M[k] = (Q[k] || []).map(z => ({ ...z }))));
    /* die Zeilen selbst lesen: der Motor lässt weg, was gerade nicht aufgeht */
    txt.split("\n").forEach(z => {
      const m = z.match(/^(fahrzeug|zufuss|verkehr):\s*(.*)$/);
      if (!m) return;
      if (m[1] === "verkehr") return void (M.verkehr = /alle [1-6] /.test(m[2]) ? "viel" : "wenig");
      const q = m[2].split("|").map(s => s.trim());
      M[m[1] === "zufuss" ? "leute" : "fz"].push({
        art: q[0],
        n: q[1],
        weg: q[2].split("→").map(s => s.trim()),
        bis: q[3] ? E.parseTime(q[3]) : null,
        text: q[4] || "",
        ...(/^ab /.test(q[5] || "") ? { ab: E.parseTime(q[5]) } : {})
      });
    });
    return ordnen(M);
  }
  function zeile(k, t) {
    const [x, y] = xy(k),
      vor = `kachel: ${x} ${y} `;
    if (t.land) return vor + t.land;
    if (hex) return vor + gross(t.art) + " " + t.arme.map(d => d + ":" + t.ak[d]).join(",");
    const arten = t.arme.map(d => t.ak[d]),
      paar = t.arme.find(d => t.arme.includes(E.OPP[d])),
      haupt = paar ? t.ak[paar] : arten[0],
      rest = t.arme.find(d => paar && d !== paar && d !== E.OPP[paar]);
    if (t.kreisel) return vor + "Kreisel " + t.arme.join("");
    if (t.arme.length === 2 && paar && t.ak[t.arme[0]] !== t.ak[t.arme[1]])
      return vor + gross(t.ak[t.arme[0]]) + " " + t.arme.join("") + " bis=" + gross(t.ak[t.arme[1]]);
    return vor + gross(haupt) + " " + t.arme.join("") + (rest && t.ak[rest] !== haupt ? " quer=" + gross(t.ak[rest]) : "");
  }
  const wer = (key, p) =>
    `${key}: ${p.art} | ${p.n} | ${p.weg.join(" → ")} | ${p.bis != null ? hm(p.bis) : ""} | ${p.text || ""}${p.ab ? " | ab " + hm(p.ab) : ""}`;
  /* grund: nur die Karte; sonst mit den Leuten und Fahrzeugen, die aufgehen */
  function grund(M) {
    const ks = Object.keys(M.T).map(xy),
      zs = (key, l) =>
        l.map(z => `${key}: ${z.x} ${z.y} ${z.d}${z.v ? " " + z.v : ""}${z.art ? " " + z.art : ""}${z.breit === 2 ? " breit" : ""}`);
    return [
      "name: " + M.name,
      "stufe: " + M.stufe,
      "start: " + hm(M.start),
      `karte: ${Math.max(...ks.map(k => k[0])) + 2} ${Math.max(...ks.map(k => k[1])) + 2} offen`,
      ...(M.story ? ["geschichte: " + M.story] : []),
      ...(M.ende ? ["ende: " + M.ende] : []),
      ...Object.keys(M.T).map(k => zeile(k, M.T[k])),
      ...M.orte.map(o => `ort: ${o.n} ${o.x} ${o.y} ${o.d}`),
      "trottoir: alle",
      ...zs("ohne", M.ohne),
      ...zs("zebra", M.zebra),
      ...zs("nische", M.nische),
      ...zs("hindernis", M.hindernis)
    ].join("\n");
  }
  const pruefe = txt => {
    const W = E.parseWorld(txt);
    let K = null;
    if (!W.errors.length && W.fuss) {
      K = P.vorbereiten(W, E);
      W.errors.push(...K.fehler);
    }
    return { W, K, fehler: W.errors };
  };
  /* Der fertige Text und zu jeder Person und jedem Fahrzeug, warum es noch nicht geht */
  function text(M) {
    let t = grund(M);
    const karte = pruefe(t).fehler,
      grundVon = { fz: [], leute: [] };
    [
      ["fz", "fahrzeug"],
      ["leute", "zufuss"]
    ].forEach(([l, key]) =>
      M[l].forEach((p, i) => {
        grundVon[l][i] = p.weg.length < 2 ? "Es fehlt noch ein Ziel." : null;
        if (grundVon[l][i]) return;
        const f = pruefe(t + "\n" + wer(key, p)).fehler;
        if (f.length > karte.length) grundVon[l][i] = f[f.length - 1];
        else t += "\n" + wer(key, p);
      })
    );
    verkehr(M).forEach(z => {
      if (pruefe(t + "\n" + z).fehler.length <= karte.length) t += "\n" + z;
    });
    return { txt: t, karte, grund: grundVon };
  }
  /* graue Autos zwischen zwei offenen Strassenenden, möglichst weit auseinander */
  function verkehr(M) {
    if (M.verkehr === "aus") return [];
    const enden = Object.keys(M.T).filter(k => M.T[k].arme && !M.T[k].kreisel && M.T[k].arme.some(d => !(M.T[nb(k, d)] || {}).arme)),
      paare = [];
    enden.forEach((a, i) =>
      enden.slice(i + 1).forEach(b => {
        const [p, q] = [
          E.center ? E.center({ x: xy(a)[0], y: xy(a)[1] }) : xy(a),
          E.center ? E.center({ x: xy(b)[0], y: xy(b)[1] }) : xy(b)
        ];
        /* am liebsten geradeaus auf einer Linie: das staut sich am wenigsten */
        const linie = DS.some(d => M.T[a].arme.includes(d) && M.T[b].arme.includes(E.OPP[d]) && xy(a).some((v, i) => v === xy(b)[i]));
        paare.push([Math.hypot(p[0] - q[0], p[1] - q[1]) + (linie ? 1e6 : 0), a, b]);
      })
    );
    paare.sort((a, b) => b[0] - a[0]);
    const n = M.verkehr === "viel" ? 5 : 8;
    for (const [, a, b] of paare.slice(0, 6)) {
      const z = (u, v, um, alle) =>
          `verkehr: Auto | ${u.replace(",", " ")} → ${v.replace(",", " ")} | ${hm(M.start + um)} | alle ${alle} bis ${hm(M.start + 25)}`,
        l = [z(a, b, 2, n), z(b, a, 4, n + 1)];
      if (l.every(q => !pruefe(grund(M) + "\n" + q).fehler.length)) return l;
    }
    return [];
  }

  /* ---------- Felder ---------- */
  /* leere Felder rund um die Karte, auf die man tippen kann */
  function rand(M) {
    const o = new Set();
    if (strecke) {
      const xs = Object.keys(M.T)
        .map(xy)
        .filter(k => k[1] === 1)
        .map(k => k[0]);
      [Math.min(...xs) - 1, Math.max(...xs) + 1].forEach(x => o.add(schl(x, 1)));
      xs.forEach(x => [0, 2].forEach(y => o.add(schl(x, y))));
    } else Object.keys(M.T).forEach(k => DS.forEach(d => o.add(nb(k, d))));
    const ks = Object.keys(M.T).map(xy),
      sp = i => [Math.min(...ks.map(k => k[i])), Math.max(...ks.map(k => k[i]))],
      [x0, x1] = sp(0),
      [y0, y1] = sp(1);
    return [...o].filter(k => {
      const [x, y] = xy(k);
      return (
        !M.T[k] &&
        Math.max(x1, x) - Math.min(x0, x) < MAX.x &&
        Math.max(y1, y) - Math.min(y0, y) < MAX.y &&
        (!strecke || (y >= 0 && y <= 2))
      );
    });
  }
  /* Alles so verschieben, dass links und oben genau ein leeres Feld bleibt. Liefert die Verschiebung */
  function schiebe(M) {
    const ks = Object.keys(M.T).map(xy),
      dx = 1 - Math.min(...ks.map(k => k[0])),
      dy = strecke ? 0 : 1 - Math.min(...ks.map(k => k[1]));
    if (dx || dy) {
      M.T = Object.fromEntries(Object.entries(M.T).map(([k, t]) => [schl(xy(k)[0] + dx, xy(k)[1] + dy), t]));
      ["orte", "zebra", "nische", "hindernis", "ohne"].forEach(l => M[l].forEach(z => ((z.x += dx), (z.y += dy))));
    }
    return [dx, dy];
  }
  /* Was verlangen die Nachbarn? muss: Seite → Strassenart, nicht: hier darf keine Strasse hinaus */
  function verlangt(M, k) {
    const muss = {},
      nicht = [];
    DS.forEach(d => {
      const t = M.T[nb(k, d)];
      if (!t) return;
      if (t.arme && t.arme.includes(E.OPP[d])) muss[d] = t.ak[E.OPP[d]];
      else nicht.push(d);
    });
    return { muss, nicht };
  }
  const formVon = t =>
    t.kreisel
      ? "kreisel"
      : t.arme.length === 1
        ? "ende"
        : t.arme.length === 2
          ? E.OPP[t.arme[0]] === t.arme[1]
            ? "gerade"
            : "kurve"
          : t.arme.length === 3
            ? "abzweigung"
            : "kreuzung";
  const gleich = (a, b) => !!a && !!b && a.arme && b.arme && !a.kreisel === !b.kreisel && a.arme.join() === b.arme.join();
  /* Passende Stücke für ein Feld: [{ form, dreh: [Feld, …] }], jede Form einmal mit allen passenden Drehungen */
  function passend(M, k, art) {
    if (strecke) {
      const y = xy(k)[1];
      if (y !== 1) return [];
      const v = verlangt(M, k).muss;
      return ARTEN.map(a => {
        const t = strasse(GERADE, a);
        return { form: "gerade", art: a, dreh: [t], passt: Object.values(v).every(q => q === a) };
      });
    }
    const { muss, nicht } = verlangt(M, k),
      gruppen = new Map(),
      n = DS.length;
    for (const kreisel of [false, true])
      for (let b = 1; b < 1 << n; b++) {
        const arme = DS.filter((_, i) => b & (1 << i));
        if (Object.keys(muss).some(d => !arme.includes(d)) || arme.some(d => nicht.includes(d))) continue;
        if (arme.length > 4 || (kreisel && arme.length < 3)) continue;
        /* ganz enge Kurven gibt es auf Waben nicht */
        if (hex && arme.length === 2 && (dreh(arme[0], 1) === arme[1] || dreh(arme[1], 1) === arme[0])) continue;
        const haupt = !kreisel && Object.values(muss)[0] && arme.length < 3 ? Object.values(muss)[0] : art,
          t = { art: kreisel ? "kreisel" : haupt, arme, ak: {}, ...(kreisel ? { kreisel } : {}) };
        arme.forEach(d => (t.ak[d] = muss[d] || (kreisel ? "quartierstrasse" : haupt)));
        if (!hex && !kreisel) {
          /* auf Kacheln: gegenüberliegende Arme gleich, ausser bei der geraden Strasse */
          const paar = arme.find(d => arme.includes(E.OPP[d]));
          if (arme.length === 2 && !paar) arme.forEach(d => (t.ak[d] = muss[arme[0]] || muss[arme[1]] || art));
          if (arme.length > 2)
            arme.forEach(d => {
              const g = arme.filter(q => (q === paar || q === E.OPP[paar]) === (d === paar || d === E.OPP[paar]));
              t.ak[d] = g.map(q => muss[q]).find(Boolean) || art;
            });
          t.art = paar ? t.ak[paar] : t.ak[arme[0]];
        }
        const probe = E.parseWorld(`name: x\nkarte: 14 11\n${zeile(k.includes("-") ? "2,2" : k, t)}`);
        if (probe.errors.length) continue;
        let id = "";
        for (let r = 0; r < n; r++) {
          const s = DS.map((_, i) => +arme.includes(DS[(i + r) % n])).join("");
          if (s > id) id = s;
        }
        id = (kreisel ? "k" : "s") + id;
        if (!gruppen.has(id)) gruppen.set(id, { form: formVon(t), dreh: [] });
        gruppen.get(id).dreh.push(t);
      }
    const rang = ["gerade", "kurve", "abzweigung", "kreuzung", "kreisel", "ende"];
    return [...gruppen.values()].sort((a, b) => rang.indexOf(a.form) - rang.indexOf(b.form));
  }
  function lege(M, k, t) {
    M.T[k] = JSON.parse(JSON.stringify(t));
    return ordnen(M);
  }
  function leere(M, k) {
    if (Object.keys(M.T).filter(q => M.T[q].arme).length < 2 && M.T[k] && M.T[k].arme) return M;
    if (strecke && xy(k)[1] === 1) {
      /* die Strasse bleibt ein Stück: nur an den Enden kürzen */
      const x = xy(k)[0];
      if (M.T[schl(x - 1, 1)] && M.T[schl(x + 1, 1)]) return M;
      [0, 2].forEach(y => delete M.T[schl(x, y)]);
    }
    delete M.T[k];
    return ordnen(M);
  }
  const strasseAn = (M, z) => {
    const t = M.T[schl(z.x, z.y)];
    return t && t.arme ? t : null;
  };
  const seiten = t => DS.filter(d => !t.arme.includes(d) && (!hex || !t.arme.every(a => a === d)));
  const amRand = t => (t.kreisel || t.arme.length === 1 || formVon(t) === "kurve" ? [] : seiten(t));
  /* nach jeder Änderung: weg, was keinen Platz mehr hat */
  function ordnen(M) {
    M.orte = M.orte.filter(o => strasseAn(M, o) && !strasseAn(M, o).arme.includes(o.d));
    M.zebra = M.zebra.filter(z => {
      const t = strasseAn(M, z);
      return t && (z.d === "M" ? formVon(t) === "gerade" : t.arme.includes(z.d));
    });
    ["nische", "hindernis"].forEach(l => (M[l] = M[l].filter(z => strasseAn(M, z) && amRand(strasseAn(M, z)).includes(z.d))));
    M.ohne = M.ohne.filter(z => strasseAn(M, z) && !strasseAn(M, z).arme.includes(z.d));
    const da = M.orte.map(o => o.n);
    [...M.fz, ...M.leute].forEach(p => (p.weg = p.weg.filter(n => da.includes(n)).filter((n, i, a) => n !== a[i - 1])));
    return M;
  }
  /* Haus auf der Seite d hinstellen oder wegnehmen */
  function haus(M, k, d) {
    const [x, y] = xy(k),
      i = M.orte.findIndex(o => o.x === x && o.y === y && o.d === d);
    if (i >= 0) M.orte.splice(i, 1);
    else {
      const frei = HAUS.find(n => !M.orte.some(o => o.n === n));
      let n = frei || "Haus",
        z = 1;
      while (M.orte.some(o => o.n === n)) n = "Haus " + ++z;
      M.orte.push({ n, x, y, d });
    }
    return ordnen(M);
  }
  function umbenennen(M, alt, n) {
    n = n
      .replace(/[|:→\n]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 18);
    if (!n || (/\d$/.test(n) && /\s\d+\s\d/.test(n)) || M.orte.some(o => o.n === n)) return false;
    M.orte.forEach(o => o.n === alt && (o.n = n));
    [...M.fz, ...M.leute].forEach(p => (p.weg = p.weg.map(w => (w === alt ? n : w))));
    return true;
  }
  /* etwas an der Stelle ein- oder ausschalten: liste = zebra, nische oder hindernis */
  function schalte(M, liste, k, z) {
    const [x, y] = xy(k),
      i = M[liste].findIndex(q => q.x === x && q.y === y && q.d === z.d && (q.v || 0) === (z.v || 0));
    if (i >= 0 && (!z.art || M[liste][i].art === z.art)) M[liste].splice(i, 1);
    else if (i >= 0) M[liste][i].art = z.art;
    else M[liste].push({ x, y, ...z });
    return M;
  }
  function dazu(M, liste, art) {
    const alle = [...M.fz, ...M.leute].map(p => p.n);
    let n = NAMEN[art].find(q => !alle.includes(q)),
      z = 1;
    while (!n || alle.includes(n)) n = art + " " + ++z;
    M[liste].push({ art, n, weg: [], bis: null, text: "" });
    return M[liste].length - 1;
  }
  return {
    hex,
    strecke,
    DS,
    neu,
    lies,
    text,
    grund,
    rand,
    schiebe,
    passend,
    lege,
    leere,
    formVon,
    gleich,
    seiten,
    amRand,
    haus,
    umbenennen,
    schalte,
    dazu,
    verlangt,
    zeile,
    xy,
    schl
  };
}
