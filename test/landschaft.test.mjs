/* Landschaftsbauer (src/landschaft): Vorschläge, Strecke einfügen/wegnehmen, gehen und fahren ohne Berührung, Beispiele lösbar */
import assert from "node:assert";
import * as R from "../src/landschaft/regeln.js";
import * as F from "../src/landschaft/fahrt.js";
import * as G from "../src/landschaft/gehen.js";
import * as V from "../src/landschaft/verkehr.js";
import * as Anl from "../src/landschaft/anlagen.js";
import * as Ev from "../src/landschaft/ereignis.js";
import * as P from "../src/landschaft/paket.js";
import * as T from "../src/landschaft/teile.js";
import { pruefe, mindestens, mitLuft } from "../src/landschaft/loesung.js";
import { BEISPIEL } from "../src/landschaft/beispiel.js";

const FORMEN = process.argv[2] ? [process.argv[2]] : ["strecke", "kachel", "waben"],
  z = R.zufall(+process.argv[3] || 26),
  wahl = l => l[Math.floor(z() * l.length)],
  arten = Object.keys(T.ARTEN),
  sonder = Object.keys(T.SONDER);
const leer = () => ({ arten: new Set(), welt: "", form: "", x: "", ort: false });
function wunsch() {
  const w = leer(),
    u = z();
  if (u < 0.35) {
    w.x = wahl(sonder);
    w.welt = T.SONDER[w.x].welt;
  } else if (u < 0.75) w.arten.add(wahl(arten));
  else if (u < 0.85) w.ort = true;
  return w;
}
const passt = S =>
  Object.values(S.teile).every(p =>
    R.nachbarn(S, p.q, p.r).every((k, i) => {
      const e = R.kante(S.n, p.t, p.rot, i);
      return !k || k === e || (!T.istNetz(k) && !T.istNetz(e));
    })
  );
/* Namen gibt es für jede Welt */
for (const w of T.WELTEN) {
  const l = R.vorschlaege(R.neu("waben"), 1, 0, { ...leer(), welt: w.netze.length ? w.id : "", ort: true }).liste;
  assert(l.length && l.every(g => g.t.a.name), "Ort in " + w.n);
}
/* Jedes Sonderteil passt neben ein gerades Stück seiner eigenen Art, in jeder Form */
for (const form of FORMEN)
  for (const x of form === "strecke" ? sonder.filter(R.aufStrecke) : sonder) {
    const S = R.neu(form),
      so = T.SONDER[x],
      frei = R.plaetze(S),
      w = { ...leer(), x, welt: so.welt };
    let da = frei.some(p => R.vorschlaege(S, ...p, w).liste.length);
    for (const k of new Set(so.std)) {
      const e = S.teile["0,0"].t.e.map(i => (T.istNetz(i) ? k : i));
      if (da || T.ARTEN[k].flaeche) continue;
      const S2 = R.neu(form);
      S2.teile["0,0"].t = { e, s: 5 };
      da = R.plaetze(S2).some(p => R.vorschlaege(S2, ...p, w).liste.length);
    }
    assert(da, form + ": " + so.n + " passt nirgends");
  }
function lege(S, q, r) {
  let l = R.vorschlaege(S, q, r, wunsch()).liste;
  if (!l.length) l = R.vorschlaege(S, q, r, leer()).liste;
  assert(l.length, `${R.formVon(S)}: kein Vorschlag bei ${q},${r} ${R.nachbarn(S, q, r)}`);
  const g = l[Math.floor(z() * z() * Math.min(8, l.length))];
  R.setze(S, q, r, g.t, g.rots[0]);
}

/* 1. Überall gibt es einen Vorschlag, alles passt zusammen; auf der Strecke lässt sich überall etwas einfügen */
for (const form of FORMEN) {
  let felder = 0;
  for (const bis = Date.now() + 5000; Date.now() < bis;) {
    const S = R.neu(form);
    for (let i = 0; i < 26; i++, felder++) {
      if (form === "strecke" && z() < 0.4) {
        const Q = Object.values(S.teile).map(p => p.q),
          q = Math.min(...Q) + 1 + Math.floor(z() * (Q.length - 1));
        if (S.teile[R.key(q - 1, 0)] && S.teile[R.key(q, 0)]) {
          const vorher = JSON.stringify(Object.keys(S.teile).sort());
          R.verschiebe(S, q, 1);
          if (z() < 0.3) {
            assert(R.schliesse(S, q), "leere Lücke geht wieder zu");
            assert.equal(JSON.stringify(Object.keys(S.teile).sort()), vorher);
          } else lege(S, q, 0);
          continue;
        }
      }
      const P = R.plaetze(S);
      if (form === "strecke") assert(P.every(p => p[1] === 0));
      lege(S, ...wahl(P));
    }
    assert(passt(S), form + ": Kanten passen nicht");
    if (form === "strecke")
      for (const p of Object.values(S.teile)) {
        const e = [0, 1, 2, 3].map(i => T.istNetz(R.kante(4, p.t, p.rot, i)));
        assert.deepEqual(e, [true, false, true, false], "auf der Strecke geht jedes Teil von links nach rechts");
        const [l, r] = [2, 0].map(i => R.luft(T.netz(R.kante(4, p.t, p.rot, i))));
        assert.equal(l, r, "auf der Strecke bleibt der Weg links und rechts derselbe");
      }
    G.gehnetz(S);
  }
  console.log(form, "Vorschläge:", felder, "Felder");
}

/* 2. Spielen: Leute berühren sich nie, Fahrzeuge halten vor besetzten Übergängen, und niemand betritt einen Übergang mit Fahrzeug */
function spiele(S, hoechst) {
  const K = G.gehnetz(S),
    M = new Map(S.leute.map(x => [x.nr, G.flut(K, G.LEUTE[x.art].breit, ...x.ziel)]));
  let Z = F.lauf(S),
    gewartet = 0;
  Z.leute = G.stand(S.leute);
  const steht = zone => (Z.fz.find(v => v.an === null && F.trifftZone(F.koerper(S, v), zone)) || { nr: null }).nr,
    stau = new Map();
  for (; Z.t < hoechst && [...Z.fz, ...Z.leute].some(x => x.an === null);) {
    for (const p of Z.leute) {
      const x = S.leute.find(y => y.nr === p.nr);
      if (p.an !== null) continue;
      const s0 = stau.get(p.nr) || 0;
      let weg = 0;
      for (let i = 0; i < G.LEUTE[p.art].schritte && !G.amZiel(S.n, p, x); i++) {
        const D = G.richtungen(S.n)
          .map(([a, b], r) => [(M.get(p.nr).get(p.x + a + "," + (p.y + b)) ?? 1e9) + z() * (s0 ? 1 + s0 * 3 : 0.5), r])
          .sort((a, b) => a[0] - b[0]);
        for (const [d, r] of D) {
          if (d > 1e8) break;
          const vorher = M.get(p.nr).get(p.x + "," + p.y),
            g = G.geh(K, Z.leute, p, r, steht);
          if (!g) {
            weg += vorher - M.get(p.nr).get(p.x + "," + p.y);
            break;
          }
          if (g.art === "fahrzeug") {
            gewartet++;
            break;
          }
        }
        const B = Z.leute.filter(q => q.an === null).flatMap(q => G.felderVon(S.n, G.LEUTE[q.art].breit, q.x, q.y).map(String));
        assert.equal(new Set(B).size, B.length, "zwei Leute auf demselben Feld");
      }
      stau.set(p.nr, weg > 0 ? 0 : s0 + 1);
    }
    /* Zuletzt nicht auf dem Übergang stehen bleiben, wenn es geht, ist Sache der Spielenden */
    const sperren = G.gesperrt(K, Z.leute),
      schon = sperren.filter(s => Z.fz.some(v => v.an === null && F.trifftZone(F.koerper(S, v), s)));
    assert.equal(schon.length, 0, "Fahrzeug und Person auf demselben Übergang");
    for (const v of Z.fz) {
      const A = v.an === null && F.abzweigung(S, v);
      if (!A) continue;
      const x = S.fz.find(y => y.nr === v.nr),
        L = A.wahl.map(b => [F.restzeit(S, x.art, { k: A.k, a: A.a, b }, x.zu), b]).sort((a, b) => a[0] - b[0]);
      F.waehle(S, v, A, L[0][1]);
    }
    const E = F.minute(S, Z, sperren);
    for (let s = 0; s <= 1; s += 0.125)
      E.bild(s).forEach(k => k && sperren.forEach(q => assert(!F.trifftZone(k, q), "Fahrzeug fährt über besetzten Übergang")));
    G.minuteVorbei(S.n, E.Z.leute, S.leute, E.Z.t);
    Z = E.Z;
  }
  return { t: Z.t, fuss: Z.leute.filter(p => p.an !== null).length, fz: Z.fz.filter(v => v.an !== null).length, gewartet };
}
/* Hindernisse am Strassenrand: jedes Fahrzeug weicht aus, in beide Richtungen, ohne sie oder den Rand zu berühren */
for (const x of Object.keys(T.HINDERNIS))
  for (const k of "qsh")
    for (const rot of [0, 2]) {
      const S = R.neu("strecke", k);
      for (const q of [1, 2, 3, 4])
        S.teile[R.key(q, 0)] = { q, r: 0, rot: q === 2 ? rot : 0, t: { e: [k, "m", k, "m"], s: q, ...(q === 2 ? { x } : {}) } };
      for (const art of Object.keys(F.FAHRZEUGE).filter(a => F.FAHRZEUGE[a].z === "S"))
        for (const [von, zu] of [
          ["0,0", "4,0"],
          ["4,0", "0,0"]
        ]) {
          S.fz = [F.neuesFahrzeug(S, art, von, zu)];
          S.leute = [];
          const b = T.breite(k, 4) / 2,
            oben = rot ? -1 : 1; // Seite ohne Hindernis
          let Z = F.lauf(S);
          while (Z.t < 60 && Z.fz[0].an === null) {
            const E = F.minute(S, Z);
            for (let u = 0; u <= 1; u += 0.05)
              for (const c of E.bild(u)[0] || [])
                for (const [l, w] of [
                  [1, 1],
                  [1, -1],
                  [-1, 1],
                  [-1, -1]
                ]) {
                  const X = c.x + (Math.cos(c.a) * l * c.l) / 2 - (Math.sin(c.a) * w * c.w) / 2,
                    Y = c.y + (Math.sin(c.a) * l * c.l) / 2 + (Math.cos(c.a) * w * c.w) / 2;
                  assert(Math.abs(Y) < b + 2.5, `${art} fährt neben die Strasse (${x} ${k} ${rot}): ${Y}`);
                  if (Math.abs(X - 300) < 20)
                    assert(Y * oben > -(b - T.HINDERNIS[x]) - 1.5, `${art} berührt ${x} (${k} ${rot} ${von}): ${Y * oben}`);
                }
            Z = E.Z;
          }
          assert(Z.fz[0].an !== null, art + " kommt nicht vorbei");
        }
    }
for (const form of FORMEN) {
  const S = JSON.parse(JSON.stringify(BEISPIEL[form]));
  assert(passt(S), form + ": Beispiel passt nicht");
  const neu = JSON.parse(JSON.stringify(S));
  F.pruefeFz(neu);
  G.pruefeLeute(neu, G.gehnetz(neu));
  assert.equal(neu.fz.length + neu.leute.length, S.fz.length + S.leute.length, form + ": Beispiel nicht vollständig");
  let da = 0,
    runden = 0,
    gewartet = 0;
  for (let i = 0; i < 6; i++) {
    const e = spiele(S, 60);
    da = Math.max(da, e.fuss);
    runden++;
    gewartet += e.gewartet;
  }
  assert.equal(da, S.leute.length, form + ": nicht alle Leute kommen im Beispiel ans Ziel");
  assert(F.loese(S, z, 4000), form + ": Fahrzeuge im Beispiel kommen nicht durch");
  /* zufällig aufgestellte Leute */
  let leute = 0;
  for (let i = 0; i < 8; i++) {
    S.leute = G.verteileLeute(S, G.gehnetz(S), 6, z);
    leute += S.leute.length;
    spiele(S, 25);
  }
  console.log(form, "Spiele:", runden, "Beispiel,", "vor Fahrzeugen gewartet:", gewartet, "· verteilt im Schnitt", leute / 8);
}
/* 3. Eigene Aufgaben: Halte, Ankunftszeit, «Lösbar?», Ortsnamen */
const zuEnde = g => {
  let q;
  do q = g.next();
  while (!q.done);
  return q.value;
};
for (const form of FORMEN) {
  const S = JSON.parse(JSON.stringify(BEISPIEL[form])),
    K = G.gehnetz(S);
  let mitHalt = 0;
  for (const x of [...S.fz]) {
    const H = [...F.halteFuer(S, x)];
    assert(!H.includes(x.von) && !H.includes(x.zu), "Start und Ziel sind keine Halte");
    for (const k of H.slice(0, 6)) {
      const y = F.neuesFahrzeug({ ...S, fz: [] }, x.art, x.von, x.zu, [k]);
      assert(y, `${form}: ${x.name} kann bei ${k} halten`);
      const T = { ...S, fz: [y], leute: [] },
        r = F.restMerker(T);
      let Z = F.lauf(T),
        halt = null;
      const f = F.fahrer(T, Z, () => 0.99, r);
      while (Z.t < 150 && Z.fz[0].an === null) {
        f.lenke(Z);
        const E = F.minute(T, Z),
          vor = Z.fz[0].via.length;
        f.nach(Z, E);
        Z = E.Z;
        if (vor && !Z.fz[0].via.length) {
          halt = Z.t;
          assert(
            F.koerper(T, Z.fz[0]).some(b => b.seg.includes(k)),
            `${form}: ${x.art} steht beim Abhaken am Halt ${k}`
          );
        }
      }
      assert(halt && Z.fz[0].an > halt, `${form}: ${x.art} kommt über ${k} ans Ziel`);
      assert.equal(F.allein(T, y), Z.fz[0].an);
      mitHalt++;
    }
  }
  for (const x of S.leute) {
    const k = [...G.ziele(K, x.art, x.von).ziele.keys()].find(q => q !== x.zu);
    if (!k) continue;
    const y = G.neuePerson(K, [], x.art, x.von, x.zu, [k]),
      b = zuEnde(pruefe({ ...S, fz: [], leute: [y] }, K, z, 3000));
    assert(b && b.an.get(y.nr) >= G.alleinP(y), form + ": zu Fuss über einen Halt");
    mitHalt++;
  }
  assert(mitHalt || form === "strecke", form + ": kein Halt geprüft");
  /* zu knappe Zeiten erkennt «Lösbar?», angepasste gehen auf */
  const z2 = R.zufall(+process.argv[3] || 5), // eigene Zufallsfolge, damit neue Fahrzeugarten die Suche nicht verschieben
    frei = zuEnde(pruefe(S, K, z2, 8000));
  assert(frei && !frei.spaet && frei.an.size === S.fz.length + S.leute.length, form + ": Beispiel geht auf");
  for (const [nr, m] of mindestens(S)) assert(frei.an.get(nr) >= m, "niemand ist schneller als allein");
  const alle = [...S.fz, ...S.leute];
  alle.forEach(x => (x.frist = 1));
  assert(zuEnde(pruefe(S, K, z2, 300)).spaet > 0, form + ": zu knapp wird erkannt");
  alle.forEach(x => (x.frist = mitLuft(frei.an.get(x.nr))));
  // Probieren mit Glück: findet es den Weg nicht wieder, darf es noch zweimal suchen
  let wieder = null;
  for (let i = 0; i < 3 && !(wieder && !wieder.spaet); i++) wieder = zuEnde(pruefe(S, K, z2, 8000));
  assert.equal(wieder.spaet, 0, form + ": angepasste Zeiten gehen auf");
  /* Zeit, Auftrag und Ortsname bleiben beim Umbauen */
  alle[0].text = "Pizza holen";
  F.pruefeFz(S);
  G.pruefeLeute(S, K);
  assert(S.fz.every(x => x.frist) && S.leute.every(x => x.frist) && S.fz[0].text === "Pizza holen");
  const p = Object.values(S.teile)[0];
  p.orte = ["Pizzeria", "Zahnarzt"];
  R.setze(S, p.q, p.r, p.t, p.rot);
  assert.deepEqual(R.orte(S.teile[R.key(p.q, p.r)]), ["Pizzeria", "Zahnarzt"]);
}
/* 5. Grauer Verkehr, selber gewählte Fahrzeuge, Buslinie, Hindernis auf einem gelegten Stück */
for (const form of FORMEN) {
  const S = JSON.parse(JSON.stringify(BEISPIEL[form])),
    K = G.gehnetz(S);
  S.grau = 2;
  let bewegt = 0,
    neu = 0;
  for (let i = 0; i < 3; i++) {
    let Z;
    // Sind alle Strassenenden besetzt, kommt zufällig einmal niemand
    for (let j = 0; j < 9 && !(Z?.fz.length > S.fz.length); j++) {
      Z = F.lauf(S);
      Z.leute = G.stand(S.leute);
      V.dazu(S, Z, z);
    }
    const grau = Z.fz.length - S.fz.length,
      rest = F.restMerker(S);
    assert(grau > 0 && grau <= V.wieviele(S), form + ": grauer Verkehr");
    for (let t = 0; t < 40; t++) {
      Z.fz.slice(0, S.fz.length).forEach(v => (v.w = 0)); // eigene bleiben stehen
      const E = V.minute(S, K, Z, rest, z),
        P = G.gesperrt(K, Z.leute);
      for (let u = 0; u <= 1; u += 0.25) {
        const k = E.bild(u);
        k.forEach((a, m) => a && P.forEach(q => assert(!F.trifftZone(a, q), "graues Auto auf besetztem Übergang")));
        for (let m = 0; m < k.length; m++)
          for (let j = Math.max(m + 1, S.fz.length); j < k.length; j++)
            if (k[m] && k[j] && (E.e[m] || E.e[j])) assert(!F.beruehrt(S, k[m], k[j]), form + ": graues Auto berührt jemanden");
      }
      bewegt += E.e.slice(S.fz.length).filter(Boolean).length;
      neu += E.Z.fz.filter((v, j) => v.grau && v.an === null && Z.fz[j].zu !== v.zu).length;
      Z = JSON.parse(JSON.stringify(E.Z));
      assert.equal(Z.fz.length, S.fz.length + grau);
    }
  }
  assert(bewegt > 40, form + ": grauer Verkehr steht nur");
  /* Verkehr und Lösbar? zusammen */
  S.grau = 1;
  assert(zuEnde(pruefe(S, K, z, 8000)), form + ": mit wenig Verkehr geht es auf");
  /* selber wählen: wer da ist, bleibt */
  const x0 = S.fz[0],
    soll = { [x0.art]: 1, velo: x0.art === "velo" ? 2 : 1, auto: 1 };
  zuEnde(F.ergaenze(S, soll, z));
  assert(S.fz.includes(x0), "wer schon da ist, bleibt");
  for (const a in F.FAHRZEUGE) assert(S.fz.filter(x => x.art === a).length <= (soll[a] || 0), "nicht mehr als gewählt");
  assert(S.fz.length >= 2, form + ": gewählte Fahrzeuge finden Platz");
  const L = G.verteileLeute(S, K, 6, z, ["kind", "rollator"], []);
  assert(L.length && L.every(p => ["kind", "rollator"].includes(p.art)), form + ": gewählte Leute");
  /* Halte: was angeboten wird, geht auch, mit mehreren nacheinander */
  let x = S.fz.find(q => q.art === "velo") || S.fz[0];
  for (let i = 0; i < 6; i++) {
    const O = [...F.halteFuer(S, x)];
    if (!O.length) break;
    const y = F.neuesFahrzeug({ ...S, fz: [] }, x.art, x.von, x.zu, [...(x.via || []), wahl(O)]);
    assert(y, form + ": angebotener Halt geht nicht");
    x = y;
  }
  /* Hindernis dazu */
  let dazu = 0;
  for (const p of Object.values(S.teile))
    for (const g of R.zusaetze(S, p)) {
      const alt = S.teile[R.key(p.q, p.r)];
      R.setze(S, p.q, p.r, g.t, g.rots[0]);
      assert(passt(S), form + ": Hindernis ändert die Kanten");
      S.teile[R.key(p.q, p.r)] = alt;
      dazu++;
    }
  assert(dazu > 3, form + ": kaum Hindernisse möglich");
  console.log(form, "grau bewegt:", bewegt, "neu herein:", neu, "Hindernisse:", dazu);
}
if (FORMEN.includes("strecke")) {
  const S = R.neu("strecke", "h");
  for (let q = 1; q < 8; q++)
    S.teile[R.key(q, 0)] = { q, r: 0, rot: 0, t: { e: ["h", "m", "h", "m"], s: q, ...(q % 3 === 1 ? { x: "halt" } : {}) } };
  S.fz = [F.neuesFahrzeug({ ...S, fz: [] }, "bus", "1,0", "7,0", ["4,0"])];
  S.fz[0].linie = 1;
  const y = F.neuesFahrzeug(S, "bus", "7,0", "1,0", ["4,0"]);
  assert(F.linienweg(S, S.fz[0]).length > 10 && y && F.platzFrei(S, y), "Buslinie in beide Richtungen");
  S.fz.push(y);
  S.leute = [];
  assert(zuEnde(pruefe(S, G.gehnetz(S), z, 5000)), "zwei Busse kreuzen sich");
  F.pruefeFz(S);
  assert.equal(S.fz[0].linie, 1);
}
/* 4. Hinüber: zwei Gruppen an den Enden, lösbar, Reihenfolge lässt sich tauschen */
if (FORMEN.includes("strecke")) {
  const S = JSON.parse(JSON.stringify(BEISPIEL.strecke)),
    Q = Object.values(S.teile).map(p => p.q),
    enden = [R.key(Math.min(...Q), 0), R.key(Math.max(...Q), 0)];
  const n = zuEnde(F.hinueber(S, 4, z));
  assert(n >= 2 && S.fz.length === n, "Hinüber stellt auf");
  assert(S.fz.every(x => enden.includes(x.zu)) && enden.every(k => S.fz.some(x => x.zu === k)), "beide Gruppen wollen ans andere Ende");
  let getauscht = 0;
  for (const x of [...S.fz])
    for (const d of [1, -1]) {
      const vorher = S.fz.find(y => y.nr === x.nr).von,
        y = S.fz.find(q => q.nr === x.nr);
      if (!F.reihenfolge(S, y, d)) continue;
      getauscht++;
      assert.notEqual(S.fz.find(q => q.nr === x.nr).von, vorher);
      assert.equal(new Set(S.fz.map(q => q.nr)).size, n);
    }
  console.log("Hinüber:", n, "Fahrzeuge, getauscht:", getauscht);
}
/* 6. Unfall, Brand, Takt, Stopptafel, Rechtsvortritt, Startzeit, Lieferung */
const reihe = (n, art = "q", x = {}) => {
  const S = R.neu("strecke", art);
  for (let q = 0; q < n; q++)
    S.teile[R.key(q, 0)] = { q, r: 0, rot: 0, t: { e: [art, "m", art, "m"], s: q + 1, ...(x[q] ? { x: x[q] } : {}) } };
  S.fz = [];
  S.leute = [];
  return S;
};
const stelle = (S, art, von, zu, via) => {
  const x = F.neuesFahrzeug(S, art, von, zu, via);
  assert(x && F.platzFrei(S, x), art + " hat Platz");
  S.fz.push(x);
  return x;
};
// Alle fahren so schnell es geht; liefert die Stände
function fahr(S, bis, vorher = () => {}) {
  const K = G.gehnetz(S),
    rest = F.restMerker(S),
    A = [F.lauf(S)];
  A[0].leute = G.stand(S.leute);
  while (A.at(-1).t < bis && A.at(-1).fz.some(v => v.an === null)) {
    const Z = JSON.parse(JSON.stringify(A.at(-1)));
    for (const v of Z.fz) {
      const g = v.an === null && F.abzweigung(S, v);
      if (g) F.waehle(S, v, g, g.wahl.map(b => [rest(v.art, { k: g.k, a: g.a, b }, [v.zu]), b]).sort((a, b) => a[0] - b[0])[0][1]);
      v.w = F.GAS;
    }
    vorher(Z);
    const E = V.minute(S, K, Z, rest, z);
    G.minuteVorbei(S.n, E.Z.leute, S.leute, E.Z.t);
    E.Z.grund = E.grund;
    A.push(E.Z);
  }
  return A;
}
if (FORMEN.includes("strecke")) {
  const an = A => A.at(-1).fz.map(v => v.an);
  for (const [art, wer] of [
    ["unfall", "polizei"],
    ["brand", "feuerwehr"],
    ["verletzt", "ambulanz"]
  ]) {
    const S = reihe(9, "h"); // breit genug, damit auch die Feuerwehr kreuzen kann
    S.teile["4,0"].ev = Ev.neu(art);
    stelle(S, "auto", "0,0", "8,0");
    assert.deepEqual(Ev.fehlt(S), [wer]);
    assert.equal(zuEnde(pruefe(S, G.gehnetz(S), z, 200)), null, "ohne " + wer + " geht es nicht auf");
    let A = fahr(S, 40);
    assert.equal(an(A)[0], null, "das Auto kommt nicht durch");
    const zn = Ev.zone(S, "4,0");
    assert(
      A.every(Z => !F.trifftZone(F.koerper(S, Z.fz[0]), zn)),
      "niemand steht in der Sperre"
    );
    const r = Ev.raeumer(S, wer);
    assert(r && r.art === wer, wer + " wird aufgestellt");
    stelle(S, wer, "8,0", "0,0");
    A = fahr(S, 60);
    const frei = A.findIndex(Z => Z.frei);
    assert(frei > 1 && A[frei].fz[1].f === A[frei - 1].fz[1].f, wer + " hält eine Minute daneben");
    assert(an(A).every(Boolean), art + ": danach kommen alle durch");
    assert(zuEnde(pruefe(S, G.gehnetz(S), z, 6000)), art + ": «Lösbar?» findet den Weg");
  }
  /* Zeit und Takt */
  for (const [art, x] of [["gesperrt"], ["fels"], ["leute", "zebra"]]) {
    const S = reihe(9, "q", { 4: x });
    assert(Ev.moeglich(S.teile["4,0"]).includes(art));
    S.teile["4,0"].ev = { ...Ev.neu(art), ...(art === "gesperrt" ? { bis: 20 } : { alle: 5 }) };
    stelle(S, "velo", "0,0", "8,0");
    const zn = Ev.zone(S, "4,0"),
      A = fahr(S, 80);
    assert(an(A)[0], art + ": das Velo kommt durch");
    let zu = 0;
    for (let i = 1; i < A.length; i++)
      if (Ev.zuUm(S, "4,0", i - 1)) {
        zu++;
        const vor = F.trifftZone(F.koerper(S, A[i - 1].fz[0]), zn);
        if (A[i].fz[0].an === null && !vor) assert(!F.trifftZone(F.koerper(S, A[i].fz[0]), zn), art + ": fährt hinein, obwohl zu ist");
      }
    assert(zu > 1);
    if (art === "gesperrt") assert(an(A)[0] > 20);
  }
  /* Startzeit */
  const S = reihe(6);
  const x = stelle(S, "auto", "0,0", "5,0"),
    m = F.allein(S, x);
  x.ab = 5;
  assert.equal(F.allein(S, x), m + 5, "wer später startet, kommt später an");
  F.pruefeFz(S);
  assert.equal(S.fz[0].ab, 5);
  const K = G.gehnetz(S),
    p = G.neuePerson(K, [], "kind", "0,0", "2,0"),
    a = G.alleinP(p);
  p.ab = 4;
  S.leute = [p];
  assert.equal(G.alleinP(p), a + 4);
  assert.equal(G.rest(G.stand(S.leute)[0]), 0, "vor der Startzeit geht niemand");
  assert(zuEnde(pruefe(S, K, z, 3000)).an.get(p.nr) >= a + 4);
  /* Lieferung mit Zeit am Halt */
  const L = reihe(8),
    y = stelle(L, "pizza", "0,0", "7,0", ["2,0", "5,0"]);
  y.was = { "2,0": "h", "5,0": "b" };
  y.bis = { "5,0": 1 };
  F.pruefeFz(L);
  assert.deepEqual([L.fz[0].was, L.fz[0].bis], [y.was, y.bis]);
  const e = zuEnde(pruefe(L, G.gehnetz(L), z, 2500));
  assert(e.hz.get(0)["5,0"] > e.hz.get(0)["2,0"] && e.spaet === e.hz.get(0)["5,0"] - 1, "Lieferung zu spät wird gezählt");
  R.verschiebe(L, 1, 1);
  assert.deepEqual(L.fz[0].bis, { "6,0": 1 }, "die Zeit wandert beim Einfügen mit");
}
/* Kreuzung: Rechtsvortritt und Stopptafel */
for (const form of FORMEN) {
  if (form === "strecke") continue; // hier gibt es keine Kreuzungen
  const n = form === "waben" ? 6 : 4,
    S = { n, teile: {}, fz: [], leute: [] },
    leg = (q, r, e) => (S.teile[R.key(q, r)] = { q, r, rot: 0, t: { e, s: 3 } }),
    quer = [n === 6 ? 2 : 1, n === 6 ? 5 : 3]; // zweite Achse
  const E = (...a) => Array.from({ length: n }, (_, i) => (a.includes(i) ? "q" : "m"));
  leg(0, 0, E(0, n / 2, ...quer));
  for (let i = 1; i < 5; i++) {
    leg(i, 0, E(0, n / 2));
    leg(-i, 0, E(0, n / 2));
    for (const a of quer) {
      const [u, w] = R.DIRS[n][a];
      leg(u * i, w * i, E(...quer));
    }
  }
  // A kommt von links und fährt nach rechts, B kommt von unten (für A von rechts) und fährt nach oben
  const [u, w] = R.DIRS[n][quer[0]],
    unten = R.key(u * 3, w * 3),
    oben = R.key(-u * 4, -w * 4);
  stelle(S, "auto", "-3,0", "4,0");
  stelle(S, "auto", unten, oben);
  const wer = () => {
    const A = fahr(S, 40),
      g = A.flatMap(Z => (Z.grund || []).map((x, i) => x?.vor && i)).filter(i => typeof i === "number");
    assert(
      A.at(-1).fz.every(v => v.an !== null),
      form + ": beide kommen über die Kreuzung"
    );
    return [...new Set(g)];
  };
  assert.deepEqual(wer(), [0], form + ": wer von rechts kommt, fährt zuerst");
  assert.deepEqual(
    Ev.arme(n, S.teile["0,0"]),
    [0, n / 2, ...quer].sort((a, b) => a - b)
  );
  S.teile["0,0"].stop = [quer[0]];
  const A = fahr(S, 40),
    hielt = A.some((Z, i) => i && Z.fz[1].an === null && Z.fz[1].f === A[i - 1].fz[1].f);
  assert(!wer().includes(0), form + ": an der Stopptafel wartet, wer sie vor sich hat");
  assert(
    hielt ||
      F.allein({ ...S, fz: [] }, S.fz[1]) >
        F.allein({ ...S, teile: { ...S.teile, "0,0": { ...S.teile["0,0"], stop: undefined } }, fz: [] }, S.fz[1]) - 1
  );
  Ev.pruefe(S);
  assert.deepEqual(S.teile["0,0"].stop, [quer[0]]);
  S.teile["0,0"].stop = [quer[0]];
  leg(0, 0, E(0, n / 2)).stop = [0];
  Ev.pruefe(S);
  assert(!S.teile["0,0"].stop, "ohne Kreuzung keine Stopptafel");
}
/* 7. Schleuse, Tower, Umladen, Störungen auf Gleis, Wasser und in der Luft */
if (FORMEN.includes("strecke")) {
  const alle = S => Object.keys(S.teile),
    spiel = (S, bis, tu = () => {}) => {
      const K = G.gehnetz(S),
        rest = F.restMerker(S);
      let Z = F.lauf(S);
      Z.leute = G.stand(S.leute);
      Anl.start(S, Z);
      const A = [Z];
      while (Z.t < bis && Z.fz.some(v => v.an === null)) {
        Z = JSON.parse(JSON.stringify(Z));
        for (const v of Z.fz) v.w = F.GAS;
        tu(Z);
        Z = V.minute(S, K, Z, rest, z).Z;
        G.minuteVorbei(S.n, Z.leute, S.leute, Z.t);
        Anl.anschluss(Z);
        A.push(Z);
      }
      return A;
    },
    da = A => A.at(-1).fz.map(v => v.an);
  /* Schleuse: ohne Bedienung kommt niemand durch, von selbst und mit Wechseln schon */
  for (const x of ["schleuse", "doppelschleuse"]) {
    const S = reihe(9, "f", { 4: x });
    stelle(S, "boot", "0,0", "8,0");
    stelle(S, "container", "8,0", "0,0");
    let A = spiel(S, 60);
    assert(da(A).every(Boolean), x + ": von selbst kommen beide durch");
    const zuTor = A.filter(Z => Object.values(Z.tor).some(t => t.chg)).length;
    assert(zuTor >= (x === "schleuse" ? 2 : 1), x + ": das Wasser wechselt");
    S.anl = 1;
    A = spiel(S, 40);
    assert(da(A).every(a => a === null) === true, x + ": unbedient kommt niemand durch");
    let im = 0;
    A = spiel(S, 90, Z => {
      for (const v of Z.fz) {
        const w = Anl.brauchtWasser(S, Z, v);
        if (w) {
          im += !!w.drin;
          Anl.wechsle(S, Z, w.c);
        }
      }
    });
    // beide verlangen das Gegenteil, darum in der einfachen Schleuse nur zusammen mit dem Vorrang für das Schiff in der Kammer
    if (x === "doppelschleuse") assert(da(A).every(Boolean) && im, x + ": bedient kommen beide durch");
    assert(zuEnde(pruefe(S, G.gehnetz(S), z, 3000)), x + ": «Lösbar?» bedient selber");
    assert.equal(S.anl, 1);
  }
  /* Kein Schiff fährt durch ein geschlossenes Tor, auch rückwärts nicht */
  {
    const S = reihe(9, "f", { 4: "schleuse" });
    S.anl = 1;
    stelle(S, "boot", "8,0", "0,0");
    const Z = spiel(S, 12).at(-1),
      v = Z.fz[0],
      f = Z.fz[0].f;
    assert(Anl.brauchtWasser(S, Z, v).drin);
    assert.equal(Anl.warumNicht(S, Z, "4,0"), "");
    assert(Anl.wechsle(S, Z, "4,0"));
    assert.equal(F.erlaubt(S, v, F.GAS), 0, "vorne ist zu");
    let r = 0;
    while (F.erlaubt(S, v, -1) && r++ < 9) v.f--;
    assert(v.f - F.FAHRZEUGE.boot.L / F.FELD >= f - 5 - 0.1, "hinten ist auch zu");
  }
  /* Tower: immer nur eines auf der Piste, ohne Freigabe steht es davor */
  {
    const S = reihe(10, "l");
    for (const q of [4, 5]) S.teile[q + ",0"].t.e = ["p", "m", "p", "m"];
    S.teile["3,0"].t.e = ["p", "m", "l", "m"];
    S.teile["6,0"].t.e = ["l", "m", "p", "m"];
    assert.equal(new Set(Object.values(Anl.flughaefen(S))).size, 1);
    stelle(S, "jet", "0,0", "9,0");
    stelle(S, "helikopter", "2,0", "9,0");
    S.anl = 1;
    let A = spiel(S, 30);
    assert.equal(da(A)[0], null, "ohne Freigabe geht es nicht weiter");
    assert(da(A)[1], "der Helikopter braucht keine");
    A = spiel(S, 40, Z => Z.fz[0].frei === undefined && Anl.gibFrei(S, Z, Z.fz[0]));
    assert(da(A).every(Boolean), "mit Freigabe schon");
    assert(A.at(-2).fz[0].frei === undefined, "nach der Piste ist die Freigabe zurück");
    const Z = spiel(S, 5, Z => Anl.gibFrei(S, Z, Z.fz[0])).at(-1),
      kopie = { ...JSON.parse(JSON.stringify(Z.fz[0])), nr: 77 };
    delete kopie.frei;
    Z.fz.push(kopie);
    assert(!Anl.gibFrei(S, Z, kopie), "nur eines hat die Piste");
    assert(zuEnde(pruefe(S, G.gehnetz(S), z, 3000)));
  }
  /* Umladen: der Zweite startet erst, wenn der Erste da ist, auch von Fahrzeug zu Fuss */
  {
    const S = reihe(10, "q"),
      a = stelle(S, "lastwagen", "0,0", "5,0"),
      b = stelle(S, "auto", "6,0", "9,0"),
      p = G.neuePerson(G.gehnetz(S), [], "kind", "8,0", "6,0");
    S.leute.push(p);
    p.nr = 50;
    assert(Anl.vorgaenger(S, b).includes(a) && !Anl.vorgaenger(S, a).includes(b));
    b.nach = a.nr;
    p.nach = b.nr;
    Anl.pruefe(S);
    F.pruefeFz(S);
    assert.equal(S.fz[1].nach, a.nr);
    assert(!Anl.vorgaenger(S, a).includes(p), "keine Kette im Kreis");
    const A = spiel(S, 40),
      los = A.findIndex(Z => Z.fz[1].f !== A[0].fz[1].f);
    assert(A[los].t > da(A)[0], "wartet auf die Ankunft");
    const e = zuEnde(pruefe(S, G.gehnetz(S), z, 3000));
    assert(e.an.get(a.nr) < e.an.get(b.nr) && e.an.get(b.nr) < e.an.get(p.nr), "alle der Reihe nach");
    S.fz.shift();
    Anl.pruefe(S);
    assert.equal(S.fz[0].nach, undefined, "ohne Vorgänger fällt es weg");
  }
  /* Störungen */
  for (const [art, netz, wer, frei] of [
    ["gleis", "g", "zug"],
    ["treibholz", "f", "boot"],
    ["niedrig", "f", "frachter", "boot"],
    ["gewitter", "l", "jet"],
    ["schnee", "p", "jet"]
  ]) {
    const S = reihe(9, netz);
    assert(Ev.moeglich(S.teile["4,0"]).includes(art), art + " geht auf " + netz);
    S.teile["4,0"].ev = { ...Ev.neu(art), von: 0, bis: 25 };
    Ev.pruefe(S);
    stelle(S, wer, "0,0", "8,0");
    let A = spiel(S, 70);
    assert(da(A)[0] > 25, art + ": wartet bis zum Ende");
    if (frei) {
      S.fz = [];
      stelle(S, frei, "0,0", "8,0");
      A = spiel(S, 70);
      assert(da(A)[0] && da(A)[0] <= 25, art + ": hält nur schwere Schiffe auf");
    }
  }
  for (const [netz, wer] of [
    ["q", "auto"],
    ["g", "ic"],
    ["f", "boot"],
    ["l", "propeller"]
  ]) {
    const S = reihe(9, netz);
    stelle(S, wer, "0,0", "8,0");
    const ohne = da(spiel(S, 60))[0];
    S.teile["4,0"].ev = { ...Ev.neu("nebel"), von: 0, bis: 90 };
    const mit = da(spiel(S, 60))[0];
    assert(mit >= ohne && (netz === "f" || mit > ohne), "Nebel bremst " + wer);
  }
  /* Jedes neue Fahrzeug kommt an und an seinesgleichen vorbei */
  for (const [a, netz] of Object.entries({
    ic: "z",
    faehre: "f",
    container: "f",
    segelboot: "c",
    paddelboot: "c",
    gross: "l",
    helikopter: "l",
    zeppelin: "l"
  })) {
    const S = reihe(7, netz);
    stelle(S, a, "0,0", "6,0");
    stelle(S, a, "6,0", "0,0");
    assert(da(spiel(S, 60)).every(Boolean), a + " kommt an " + a + " vorbei");
    assert(alle(S).length === 7);
  }
}
/* 8. Kontrollschiff: bedient die Schleusen, fährt daneben vorbei und kommt nie an */
if (FORMEN.includes("strecke")) {
  const S = reihe(9, "f", { 4: "schleuse" }),
    K = G.gehnetz(S),
    rest = F.restMerker(S);
  S.anl = 1;
  stelle(S, "boot", "0,0", "8,0");
  stelle(S, "kontroll", "7,0", "0,0");
  let Z = F.lauf(S);
  Z.leute = [];
  Anl.start(S, Z);
  assert.match(Anl.warumNicht(S, Z, "4,0"), /Kontrollschiff/, "zu weit weg");
  let bedient = 0;
  while (Z.t < 60 && Z.fz[0].an === null) {
    const w = Anl.brauchtWasser(S, Z, Z.fz[0]);
    if (w && Anl.wechsle(S, Z, w.c)) bedient++;
    Z.fz[0].w = F.GAS;
    Z.fz[1].w = Anl.warumNicht(S, Z, "4,0").includes("Kontrollschiff") ? F.GAS : 0;
    Z = V.minute(S, K, Z, rest, z).Z;
  }
  assert(Z.fz[0].an && bedient === 2, "das Boot kommt durch, bedient: " + bedient);
  assert.equal(Z.fz[1].an, null);
  // allein bis ans Ende, vorbei an einer Schleuse, deren Tore auf seiner Seite zu sind
  S.fz.shift();
  Z = F.lauf(S);
  Z.leute = [];
  Anl.start(S, Z);
  for (let i = 0; i < 20; i++) {
    Z.fz[0].w = F.GAS;
    Z = V.minute(S, K, Z, rest, z).Z;
  }
  assert(F.koerper(S, Z.fz[0])[0].seg.includes("0,0") && Z.fz[0].an === null, "fährt an der Kammer vorbei und bleibt da");
}
/* 9. Gemeinsam bauen: Pakete zwischen Geräten */
for (const form of FORMEN) {
  const A = JSON.parse(JSON.stringify(BEISPIEL[form])),
    kopie = () => JSON.parse(JSON.stringify(A));
  assert.equal(P.unterschied(A, kopie()), null);
  assert.deepEqual(P.lies(P.text({ id: "a", name: "Zwei\nZeilen", S: A })).S, A);
  // zwei Geräte ändern gleichzeitig Verschiedenes
  const [B, C] = [kopie(), kopie()],
    [t1, t2] = Object.values(B.teile).filter(p => R.zusaetze(B, p).length > 1);
  if (t1) t1.orte = ["Bei mir"];
  B.fz.pop();
  B.anl = 1;
  C.leute.pop();
  if (t2 && form !== "strecke") C.teile[R.key(t2.q, t2.r)].orte = ["Bei dir"];
  const H = kopie();
  assert(P.einsetzen(H, P.unterschied(A, B)));
  assert(P.einsetzen(H, P.unterschied(A, C)));
  assert.equal(H.fz.length, A.fz.length - 1);
  assert.equal(H.leute.length, A.leute.length - 1);
  assert.equal(H.anl, 1);
  if (t1) assert.deepEqual(H.teile[R.key(t1.q, t1.r)].orte, ["Bei mir"]);
  if (t2 && form !== "strecke") assert.deepEqual(H.teile[R.key(t2.q, t2.r)].orte, ["Bei dir"]);
  // gleiche Nummer auf zwei Geräten: beide bleiben
  const D = kopie(),
    E = kopie(),
    neu = { ...A.fz[0], nr: 40, name: "Eins" };
  D.fz = [...D.fz.slice(0, 2), neu];
  E.fz = [...E.fz.slice(0, 2), { ...neu, name: "Zwei" }, { ...neu, nr: 41, name: "Drei", nach: 40 }];
  assert(P.einsetzen(D, { fz: { neu: E.fz.slice(2), anders: [], weg: [] } }) === false);
  const zwei = D.fz.find(x => x.name === "Zwei");
  assert(zwei.nr !== 40 && D.fz.find(x => x.name === "Drei").nach === zwei.nr);
  assert.equal(new Set(D.fz.map(x => x.nr)).size, D.fz.length);
  if (form === "strecke") continue;
  // zufällig weiterbauen auf zwei Geräten: es passt immer alles zusammen, und nach dem Abgleich haben alle dasselbe
  const host = kopie();
  let abgelehnt = 0;
  for (let i = 0; i < 25; i++) {
    const G1 = [0, 1].map(() => {
      const X = JSON.parse(JSON.stringify(host)),
        [q, r] = wahl(R.plaetze(host).slice(0, 6)),
        v = R.vorschlaege(X, q, r, wunsch()).liste;
      const g = v.length && wahl(v);
      if (g) R.setze(X, q, r, g.t, g.rots[0]);
      return passt(X) ? X : JSON.parse(JSON.stringify(host));
    });
    const alt = JSON.parse(JSON.stringify(host));
    for (const X of G1) {
      const p = P.unterschied(alt, X);
      if (p && !P.einsetzen(host, p)) abgelehnt++;
    }
    assert(passt(host), form + ": Ränder passen nach dem Zusammenführen");
    for (const X of G1) {
      const p = P.unterschied(X, host);
      if (p) P.einsetzen(X, p);
      assert.deepEqual(P.unterschied(X, host), null, form + ": beide Geräte haben dasselbe");
    }
  }
  // Aufteilung: jedes Teil gehört genau einem, fremde Teile bleiben
  const gr = P.grenzen(host, 3),
    teile = Object.values(host.teile).map(p => P.teilVon(host, gr, 3, p.q, p.r));
  assert.deepEqual([...new Set(teile)].sort(), [0, 1, 2]);
  const X = JSON.parse(JSON.stringify(host));
  for (const p of Object.values(X.teile)) p.orte = ["X"];
  assert.equal(
    P.einsetzen(host, P.unterschied(host, X), (q, r) => P.teilVon(host, gr, 3, q, r) === 1),
    false
  );
  for (const p of Object.values(host.teile)) assert.equal(p.orte?.[0] === "X", P.teilVon(host, gr, 3, p.q, p.r) === 1);
  console.log("Gemeinsam bauen:", form, "abgelehnt, weil jemand schneller war:", abgelehnt);
}
// Eingescannte Zeichnungen: bleiben beim Austauschen liegen, ersetzen ein Haus nur, wo eines steht, und reisen im Paket mit
{
  const ls = new Map();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: k => ls.get(k) ?? null,
      setItem: (k, v) => ls.set(k, v),
      removeItem: k => ls.delete(k),
      key: i => [...ls.keys()][i],
      get length() {
        return ls.size;
      }
    }
  });
  const B = await import("../src/landschaft/bilder.js"),
    { k } = B.merke("data:image/png;base64,AAAA", 1),
    S = JSON.parse(JSON.stringify({ ...BEISPIEL.kachel, teile: BEISPIEL.kachel.teile })),
    T1 = Object.values(S.teile),
    mit = T1.find(B.kannHaus),
    ohne = T1.find(p => !B.kannHaus(p));
  mit.bild = [{ k, haus: 1 }];
  ohne.bild = [
    { k, haus: 1 },
    { k, x: 0, y: 0, g: 40 }
  ];
  assert(B.passeAn(mit) && mit.t.leer === "h", "Zeichnung steht anstelle des Hauses");
  B.passeAn(ohne);
  assert.deepEqual([ohne.bild.length, ohne.t.leer], [1, undefined], "ohne Haus nur Schmuck");
  assert.deepEqual(Object.keys(B.zu(S)), [k]);
  delete mit.bild;
  assert(B.passeAn(mit) && !mit.t.leer, "ohne Zeichnung ist das Haus wieder da");
  R.setze(S, ohne.q, ohne.r, ohne.t, ohne.rot);
  assert.equal(S.teile[ohne.q + "," + ohne.r].bild?.length, 1, "Austauschen behält die Zeichnung");
}
/* See ringsum: ein Lauf über alle Kanten, sonst bleibt das Stück leer. Und wer 2 Schritte breit ist, kommt auf Waben ums Eck */
for (const n of [4, 6]) {
  const alle = [...Array(n).keys()];
  assert.deepEqual(T.laeufe(Array(n).fill("o"), alle), [alle]);
  assert.deepEqual(T.laeufe(Array(n).fill("o"), []), []);
  assert.deepEqual(T.laeufe(Array(n).fill("o"), [n - 1, 0]), [[n - 1, 0]]);
}
console.log("Landschaft: alles gut");
