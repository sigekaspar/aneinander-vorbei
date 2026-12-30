/* Landschaftsbauer (src/landschaft): Vorschläge, Strecke einfügen/wegnehmen, gehen und fahren ohne Berührung, Beispiele lösbar */
import assert from "node:assert";
import * as R from "../src/landschaft/regeln.js";
import * as F from "../src/landschaft/fahrt.js";
import * as G from "../src/landschaft/gehen.js";
import * as V from "../src/landschaft/verkehr.js";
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
  const frei = zuEnde(pruefe(S, K, z, 8000));
  assert(frei && !frei.spaet && frei.an.size === S.fz.length + S.leute.length, form + ": Beispiel geht auf");
  for (const [nr, m] of mindestens(S)) assert(frei.an.get(nr) >= m, "niemand ist schneller als allein");
  const alle = [...S.fz, ...S.leute];
  alle.forEach(x => (x.frist = 1));
  assert(zuEnde(pruefe(S, K, z, 300)).spaet > 0, form + ": zu knapp wird erkannt");
  alle.forEach(x => (x.frist = mitLuft(frei.an.get(x.nr))));
  assert.equal(zuEnde(pruefe(S, K, z, 15000)).spaet, 0, form + ": angepasste Zeiten gehen auf");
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
    let Z = F.lauf(S);
    Z.leute = G.stand(S.leute);
    V.dazu(S, Z, z);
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
console.log("Landschaft: alles gut");
