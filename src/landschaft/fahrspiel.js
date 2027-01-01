// Fahren: Fahrzeuge aufstellen und jede Minute selber steuern. Regeln stehen in fahrt.js.
import * as Bi from "./bilder.js";
import { openScanner } from "../scan.js";
import * as R from "./regeln.js";
import * as F from "./fahrt.js";
import * as G from "./gehen.js";
import * as V from "./verkehr.js";
import { uebertrage } from "./umbau.js";
import { pruefe, mitLuft, verspaetung } from "./loesung.js";
import * as Anl from "./anlagen.js";
import * as Ev from "./ereignis.js";
import { Flotte } from "./flotte.js";
import { Leute } from "./figuren.js";
import { $ } from "./dom.js";
import { SONDER } from "./teile.js";
const { FAHRZEUGE, GAS } = F;
const NETZNAME = { S: "Strasse", G: "Gleis", F: "Wasser", P: "Luft" };
// h: Zugriff auf Landschaft und Karte: S(), W, sage, sichere, beispiel(), modus(bauen, gestalten oder spielen)
export function fahrspiel(h) {
  const W = h.W,
    B = new Flotte(W),
    M = new Leute(W),
    marken = new Map();
  let S,
    Z = null,
    holt = "", // wo die Lieferung geholt wird, solange das Ziel dafür gesucht ist
    alt = [],
    wahl = 0,
    laeuft = false,
    start = null,
    art = null,
    ziele = null,
    stand = "",
    an = false,
    zahl = 5,
    zahlP = 3,
    ideal = 0,
    offen = false, // Aufgabe der gewählten Person wird geändert
    waehlt = "", // auf der Karte wird ausgesucht: halt, ziel oder linie
    gibt = null, // Nummer, von der das neue Fahrzeug Reisende oder Fracht übernimmt
    linie = [], // Haltestellen der neuen Buslinie
    soll = null, // offene Auswahl, wer mitspielt: Art → Zahl
    rest = null,
    probe = null, // Ergebnis von «Lösbar?»
    beweis = null, // letzter gefundener Weg, gilt weiter, solange nur Zeiten ändern
    sicher = "", // wartet auf das zweite Antippen, bevor eigene Aufgaben ersetzt werden
    pause = null, // angehaltenes Spiel, während umgebaut wird: { A: Landschaft, Z, wahl, alt, ideal, verloren }
    K = null; // K: wo man gehen kann
  const el = (t, k, x) => {
    const e = document.createElement(t);
    if (k) e.className = k;
    if (x !== undefined) e.textContent = x;
    return e;
  };
  const knopf = (x, tun, k) => {
    const b = el("button", k, x);
    b.onclick = tun;
    return b;
  };
  const uhr = t => {
    const m = 450 + t;
    return Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
  };
  const kf = nr => S.fz.find(x => x.nr === nr) || S.leute.find(x => x.nr === nr),
    v = () => Z?.fz.find(x => x.nr === wahl),
    pn = () => Z?.leute.find(x => x.nr === wahl),
    alle = () => [...S.leute, ...S.fz],
    stehtVon = nr => Z.fz.find(x => x.nr === nr) || Z.leute.find(x => x.nr === nr),
    artVon = x => FAHRZEUGE[x.art] || G.LEUTE[x.art],
    eigene = () => Z.fz.slice(0, S.fz.length), // ohne grauen Verkehr
    nameVon = nr => kf(nr)?.name || "Das graue Auto",
    fertig = () => [...eigene(), ...Z.leute].every(x => x.an !== null || F.bleibt(x)),
    mitZiel = () => alle().filter(x => !F.bleibt(x)),
    // Schleusen und Tower, die man selber bedient: Nummern ab 900
    anlagen = () => {
      if (!laeuft || !S.anl || !Z.tor) return [];
      const T = Object.keys(Z.tor).map(c => ({ c, n: "Schleuse" })),
        P = [...new Set(Object.values(Anl.flughaefen(S)))].map(ort => ({ ort, n: "Tower" }));
      return [...T, ...P].map((a, i, L) => {
        const G = L.filter(b => b.n === a.n);
        return { ...a, nr: 900 + i, n: a.n + (G.length > 1 ? " " + (G.indexOf(a) + 1) : "") };
      });
    },
    wartetAuf = f => (f?.nach !== undefined && kf(f.nach)) || null,
    WARE = { person: "holt ab", fracht: "übernimmt die Fracht", reisende: "übernimmt die Reisenden" },
    ruhig = () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    min = n => n + (n === 1 ? " Minute" : " Minuten");
  // Sonderteile, die kein Ziel mit Namen sind
  const OHNE_ORT = "kreisel zebra bank bauT insel ausweich eng parkiert bauS tunnelS klapp wechsel tunnelG fernG ausweichF fernL".split(
    " "
  );
  // Ort auf einem Stück. Bei mehreren im gleichen Haus der, zu dem x will
  const ortVon = (k, x) => {
    const p = S.teile[k],
      L = R.orte(p);
    return (L.includes(x?.wo?.[k]) ? x.wo[k] : L[0]) || (OHNE_ORT.includes(p.t.x) ? "" : SONDER[p.t.x]?.n) || "";
  };
  // Auftrag in einem Satz
  function auftrag(x) {
    if (F.bleibt(x)) return `${x.name}: Kontrollschiff, bedient die Schleusen`;
    const V = (x.via || []).map((k, i) => {
        const o = ortVon(k, x) ? `«${ortVon(k, x)}»` : x.via.length > 1 ? `Halt ${i + 1}` : "den Halt";
        const wo = ortVon(k, x),
          w = { h: wo ? `holt bei ${o}` : "holt etwas ab", b: wo ? `bringt es zu ${o}` : "liefert es ab", e: "muss zum Einsatz" }[
            x.was?.[k]
          ];
        return (w || o) + (x.bis?.[k] ? " bis " + uhr(x.bis[k]) : "");
      }),
      z = ortVon(x.zu, x),
      T = [artVon(x).n];
    if (x.linie)
      return `${x.name}: Linie ${x.linie} mit ${x.via?.length ? x.via.length + 2 : 2} Haltestellen${x.frist ? ", bis " + uhr(x.frist) : ""}`;
    if (x.text) T.push(x.text);
    if (S.hin) T.push(parseInt(x.zu) > parseInt(x.von) ? "will nach rechts hinüber" : "will nach links hinüber");
    else if (x.was) T.push(...V.map((t, i) => (x.was[x.via[i]] ? t : `über ${t}`)), z ? `dann zu «${z}»` : "dann ans Ziel");
    else if (V.length) T.push(`über ${V.join(", ")} ${z ? `zu «${z}»` : "ans Ziel"}`);
    else if (z) T.push(`will zu «${z}»`);
    const y = x.nach !== undefined && kf(x.nach);
    if (y) T.push(`wartet auf ${y.name} und ${WARE[Anl.ware(y)]}`);
    if (x.ab) T.push("startet um " + uhr(x.ab));
    if (x.frist) T.push("bis " + uhr(x.frist));
    return `${x.name}: ${T.join(", ")}`;
  }
  const spaet = f => {
    const x = kf(f.nr);
    return x.frist && f.an > x.frist ? f.an - x.frist : 0;
  };
  // Was am Halt geschieht: holen, bringen oder nur halten
  const WAS = { h: "Holen", b: "Bringen", e: "Einsatz" },
    haltName = (x, k, i, n) => (WAS[x.was?.[k]] || "Halt" + (n > 1 ? " " + (i + 1) : "")) + (x.bis?.[k] ? " bis " + uhr(x.bis[k]) : "");
  function marke(id, text, x, y, z, klasse, farbe, tun) {
    const e = tun ? knopf(text, tun, "marke " + klasse) : el("div", "marke " + klasse, text);
    if (farbe) e.style.setProperty("--f", farbe);
    $("#marken").append(e);
    marken.set(id, { e, x, y, z });
    return e;
  }
  const feldPx = () => 150 / ((W.d * 2 * Math.tan((14 * Math.PI) / 180)) / W.h); // Breite eines Stücks auf dem Bildschirm
  function schieb() {
    if (!an) return;
    $("#marken").classList.toggle("weit", feldPx() < 62);
    const schon = [];
    for (const m of marken.values()) {
      let [a, b] = W.schirm(m.x, m.y, m.z);
      if (m.rand) {
        const r = m.e.offsetWidth / 2 + 6;
        a = Math.max(r, Math.min(W.w - r, a));
        b = Math.max(56, Math.min(W.h - 60, b));
      } else if (m.klemm) a = Math.max(m.e.offsetWidth / 2 + 3, Math.min(W.w - m.e.offsetWidth / 2 - 3, a));
      // Schilder für Halt und Ziel nicht übereinander
      if (m.rand) {
        const w = m.e.offsetWidth / 2;
        for (let i = 0; i < schon.length; i++)
          if (Math.abs(schon[i][0] - a) < schon[i][2] + w + 2 && Math.abs(schon[i][1] - b) < 24) {
            b = schon[i][1] + 25;
            i = -1;
          }
        schon.push([a, b, w]);
      }
      m.e.style.transform = `translate(${a.toFixed(1)}px,${b.toFixed(1)}px) translate(-50%,-50%)`;
    }
  }
  const farbeBlass = "#ffe08a";
  function lageZeigen() {
    Z.fz.forEach(f => B.stelle(S, f.nr, f.an === null ? F.koerper(S, f) : null));
    Z.leute.forEach(p => M.stelle(S.n, p.nr, p.an === null ? p : null));
    h.W.ereignis.zeige(S, laeuft ? Z : null);
  }
  function flotteDazu() {
    S.fz.forEach(x => B.dazu(x));
    Z.fz.slice(S.fz.length).forEach(f => B.dazu(f));
    S.leute.forEach(x => M.dazu(x));
  }
  function netzNeu() {
    K = G.gehnetz(S);
    rest = F.restMerker(S);
  }
  function flotteNeu(Z1) {
    B.leeren();
    M.leeren();
    if (!Z1) netzNeu();
    Z = Z1 || F.lauf(S);
    if (!Z1) {
      Z.leute = G.stand(S.leute);
      V.dazu(S, Z);
      Anl.start(S, Z);
    }
    flotteDazu();
    alt = [];
    lageZeigen();
  }

  // ---------- Karte: Namen, Ziel, Pfeile, geplante Wege
  // Schild am Halt (i < n) oder am Ziel (i = n)
  function zielMarke(x, i, n, a, b) {
    const alleH = x.via || [],
      j = alleH.length - n + i,
      text = i < n ? haltName(x, alleH[j], j, alleH.length) : `Ziel ${x.name}${x.frist ? " bis " + uhr(x.frist) : ""}`;
    marke("ziel" + i, text, a, 7, b, "ziel", x.farbe);
    marken.get("ziel" + i).rand = true;
  }
  const hoch3 = k => {
    const [a, b] = R.mitte(S.n, S.teile[k].q, S.teile[k].r);
    return [a, 8, b];
  };
  function karte(Q) {
    marken.clear();
    $("#marken").replaceChildren();
    const wege = [],
      felder = [];
    if (start && !art) felder.push({ ...S.teile[start], n: S.n, farbe: "#ff9a3a" });
    // Was man antippen kann: gelb und mit Plus, benannte Orte mit Namen
    $("#schilder").hidden = !!ziele;
    if (ziele)
      for (const k of ziele.keys()) {
        const p = S.teile[k],
          [a, b] = R.mitte(S.n, p.q, p.r);
        felder.push({ n: S.n, q: p.q, r: p.r, farbe: farbeBlass });
        marke("z" + k, ["＋", R.orte(p).join(", ")].join(" ").trim().slice(0, 30), a, 4, b, "plus");
        marken.get("z" + k).klemm = true;
      }
    if (waehlt === "linie") {
      linie.forEach((k, i) => marke("l" + i, String(i + 1), ...hoch3(k), "wer an"));
      const y = linie.length > 1 && F.neuesFahrzeug({ ...S, fz: [] }, "bus", linie[0], linie.at(-1), linie.slice(1, -1));
      if (y) wege.push({ p: F.linienweg(S, y), farbe: "#ffd23a", breit: 3 });
    } else if (!ziele) {
      // Haltestellen der Buslinien
      const H = new Map();
      for (const x of S.fz) if (x.linie) for (const k of [x.von, ...F.etappen(x)]) H.set(k, new Set([...(H.get(k) || []), x.linie]));
      const g = !Q && v(),
        hier = g ? F.etappen(g) : [];
      for (const [k, L] of H) if (!hier.includes(k)) marke("h" + k, "H " + [...L].sort().join(", "), ...hoch3(k), "hs");
    }
    // Unfall, Steinschlag …: was es ist und wann es wechselt
    if (!ziele)
      for (const k of Ev.liste(S)) {
        if (laeuft && Z.frei?.[k]) continue;
        const e = S.teile[k].ev,
          E = Ev.EREIGNIS[e.art],
          zu = Ev.zuUm(S, k, Z.t, Z.frei),
          w = laeuft && !E.braucht ? Ev.wechsel(S, k, Z.t) : 0,
          [a, b] = R.mitte(S.n, S.teile[k].q, S.teile[k].r);
        if (w === null) continue;
        marke("e" + k, E.n + (w ? (zu ? `, noch ${w} Min.` : ` in ${w} Min.`) : ""), a, 0, b + 48, "hs" + (zu ? " zu" : ""));
      }
    if (!ziele)
      for (const a of anlagen()) {
        const [x, y, z] = hoch3((a.c || a.ort).replace("+", ""));
        marke(
          "a" + a.nr,
          a.n + (Z.tor[a.c]?.chg ? `, noch ${Z.tor[a.c].chg} Min.` : ""),
          x,
          y,
          z + (a.c?.endsWith("+") ? -92 : 92),
          "hs",
          "",
          () => nimm(a.nr)
        );
      }
    S.fz.forEach((x, i) => {
      const f = Z.fz[i];
      if (f.an !== null) return;
      const k = (Q ? Q[i] : F.koerper(S, f))[0];
      if (!ziele || (x.nr === wahl && waehlt !== "linie"))
        marke("n" + x.nr, x.name, k.x, 34 + k.hoch * 95, k.y, "wer" + (x.nr === wahl ? " an" : ""), x.farbe);
      if (Q || start || art) return;
      const e = laeuft ? F.erlaubt(S, f, f.w) : 0;
      if (laeuft && e) {
        const von = e > 0 ? f.f : f.f - FAHRZEUGE[f.art].L / F.FELD,
          P = F.wegPunkte(S, f, von, von + e),
          punkte = [];
        if (x.nr === wahl)
          for (let j = 1; j < Math.abs(e); j++) punkte.push(F.wegPunkte(S, f, von + Math.sign(e) * j, von + Math.sign(e) * j)[0]);
        wege.push({ p: P, farbe: x.farbe, breit: x.nr === wahl ? 3.6 : 2.4, punkte, ende: P.at(-1) });
      }
    });
    const x = kf(wahl),
      f = v();
    if (x && f && f.an === null && !start && !Q && waehlt !== "linie") {
      if (x.linie && !laeuft && !ziele) wege.push({ p: F.linienweg(S, x), farbe: x.farbe, breit: 2.4 });
      const O = f.via || [];
      (F.bleibt(x) ? [] : [...O, x.zu]).forEach((k, i) => {
        const p = S.teile[k];
        zielMarke(x, i, O.length, ...R.mitte(S.n, p.q, p.r));
        if (!ziele) felder.push({ n: S.n, q: p.q, r: p.r, farbe: x.farbe });
      });
      if (laeuft) {
        const A = F.abzweigung(S, f);
        if (A) {
          const p = S.teile[A.k],
            [mx, mz] = R.mitte(S.n, p.q, p.r);
          for (const b of A.wahl) {
            const [nx, nz] = R.mitte(S.n, p.q + R.DIRS[S.n][b][0], p.r + R.DIRS[S.n][b][1]),
              t = A.wahl.length > 4 ? 0.5 : 0.46;
            const e = marke("p" + b, "", mx + (nx - mx) * t, 2, mz + (nz - mz) * t, "pfeil" + (A.jetzt === b ? " an" : ""), x.farbe, () =>
              biege(b)
            );
            e.setAttribute("aria-label", richtung(A, b));
            e.dataset.b = b;
          }
        }
      }
    }
    B.waehle(Q ? -1 : wahl);
    M.waehle(Q ? -1 : wahl);
    Z.leute.forEach(p => {
      if (p.an !== null) return;
      const y = kf(p.nr),
        b = G.LEUTE[p.art].breit,
        [a, c] = G.punkt(S.n, b, p.x, p.y);
      if (!ziele || (p.nr === wahl && waehlt !== "linie"))
        marke("n" + p.nr, y.name, a, 22, c, "wer fuss" + (p.nr === wahl ? " an" : ""), y.farbe);
      if (p.nr !== wahl || start || Q || waehlt === "linie") return;
      const O = (y.halte || []).slice(p.h || 0),
        z = G.punkt(S.n, b, ...G.wohin(p, y)),
        P = [...p.zug, [p.x, p.y]].map(([u, w]) => G.punkt(S.n, b, u, w)).map(([u, w]) => ({ x: u, y: w }));
      [...O, y.ziel].forEach((q, i) => zielMarke(y, i, O.length, ...G.punkt(S.n, b, ...q)));
      wege.push({ p: P, farbe: y.farbe, breit: 1.2, ende: { x: z[0], y: z[1] } });
    });
    B.zeigeWege(wege, felder);
  }
  const wende = (A, b) => {
    let d = (((b - A.a - S.n / 2) % S.n) + S.n) % S.n;
    if (d > S.n / 2) d -= S.n;
    return d;
  };
  const richtung = (A, b) => {
    const d = wende(A, b);
    return b === A.a
      ? "umkehren"
      : !d
        ? "geradeaus"
        : (S.n === 6 ? (Math.abs(d) === 1 ? "halb " : "scharf ") : "") + (d > 0 ? "rechts" : "links");
  };
  function pfeile() {
    // Pfeile auf der Karte zeigen auch bei gedrehter Sicht in die richtige Richtung
    const f = v();
    if (!f || !laeuft) return;
    const A = f.an === null && F.abzweigung(S, f);
    if (!A) return;
    const p = S.teile[A.k],
      [mx, mz] = R.mitte(S.n, p.q, p.r),
      [a, b] = W.schirm(mx, 0, mz);
    for (const m of marken.values())
      if (m.e.dataset.b) {
        const [x, y] = W.schirm(m.x, 0, m.z);
        m.e.style.setProperty("--w", Math.atan2(y - b, x - a) + "rad");
      }
  }

  // ---------- Bedienfeld
  const feld = (...k) => {
    const d = el("div", "reihe");
    d.append(...k.filter(Boolean));
    return d;
  };
  function tempoText(f, e) {
    if (!e) return "steht";
    const z = F.zNetz(S, f),
      n = Math.abs(e),
      T = z === "P" ? "" : n * F.KMH[z] + " km/h";
    return (e < 0 ? "rückwärts " : "") + (T || n + (n === 1 ? " Feld" : " Felder"));
  }
  function wer() {
    const L = $("#wer"),
      s = L.scrollLeft;
    L.replaceChildren(
      ...alle().map(x => {
        const f = stehtVon(x.nr),
          fuss = !FAHRZEUGE[x.art],
          b = knopf("", () => nimm(x.nr), "fz");
        b.style.setProperty("--f", x.farbe);
        b.setAttribute("aria-pressed", x.nr === wahl && !start);
        b.disabled = f.an !== null;
        let t;
        if (f.an !== null) t = "da um " + uhr(f.an) + (spaet(f) ? ", zu spät" : "");
        else if (laeuft && wartetAuf(f)) t = "wartet auf " + wartetAuf(f).name;
        else if (laeuft && f.wart) t = "startet " + uhr(x.ab);
        else if (!laeuft) t = artVon(x).n + (x.frist ? " bis " + uhr(x.frist) : "");
        else if (fuss) t = G.amZiel(S.n, f, x) ? dort(f, x) : "noch " + schritte(G.rest(f));
        else {
          const A = F.abzweigung(S, f),
            e = F.erlaubt(S, f, f.w);
          t = A && A.jetzt === undefined && f.w > 0 && e < 3 ? "wohin?" : tempoText(f, e);
        }
        b.append(el("b", "", x.name), el("small", "", t));
        return b;
      }),
      ...anlagen().map(a => {
        const b = knopf("", () => nimm(a.nr), "fz"),
          t = Z.tor[a.c],
          h = a.ort && Anl.pisteHat(S, Z, a.ort);
        b.style.setProperty("--f", "#6d7680");
        b.setAttribute("aria-pressed", a.nr === wahl);
        b.append(
          el("b", "", a.n),
          el(
            "small",
            "",
            t ? (t.chg ? `Wasser wechselt, ${t.chg} Min.` : "offen " + wohinOffen(t.a)) : h ? "Piste: " + kf(h.nr).name : "Piste frei"
          )
        );
        return b;
      })
    );
    L.scrollLeft = s;
    const w = L.querySelector("[aria-pressed=true]");
    if (w && (w.offsetLeft < s + L.offsetLeft || w.offsetLeft + w.offsetWidth > s + L.offsetLeft + L.clientWidth))
      L.scrollLeft = w.offsetLeft - L.offsetLeft - 20;
    L.hidden = !alle().length;
  }
  // Kante in Worten, wie auf der Karte von oben gesehen
  const wohinOffen = a => {
    const [x, y] = (([u, w]) => R.mitte(S.n, u, w))(R.DIRS[S.n][a]),
      l = Math.hypot(x, y);
    return (
      "nach " +
      [y < -0.4 * l ? "oben" : y > 0.4 * l ? "unten" : "", x < -0.4 * l ? "links" : x > 0.4 * l ? "rechts" : ""].filter(Boolean).join(" ")
    );
  };
  // Eine Schleuse oder den Tower bedienen
  function bedienen(D, T, a) {
    const nameN = L => L.map(f => kf(f.nr).name).join(", ");
    if (a.c) {
      const t = Z.tor[a.c],
        warten = eigene().filter(f => Anl.brauchtWasser(S, Z, f)?.c === a.c),
        nein = Anl.warumNicht(S, Z, a.c),
        b = knopf("Wasser wechseln", () => {
          alt.push(JSON.stringify({ Z, wahl }));
          Anl.wechsle(S, Z, a.c);
          lageZeigen();
          zeige();
        });
      b.disabled = !!nein;
      D.append(
        el("p", "satz", t.chg ? `${a.n}: beide Tore sind zu, noch ${min(t.chg)}.` : `${a.n}: Das Tor ${wohinOffen(t.a)} ist offen.`),
        feld(b)
      );
      if (!stand)
        h.sage(nein || (warten.length ? `${nameN(warten)} braucht das Wasser auf der anderen Seite.` : "Gerade wartet hier niemand."));
    } else {
      const hat = Anl.pisteHat(S, Z, a.ort),
        wer = eigene().filter(f => f !== hat && Anl.naechstePiste(S, f)?.ort === a.ort);
      D.append(el("p", "satz", hat ? `Die Piste gehört ${kf(hat.nr).name}.` : "Die Piste ist frei."));
      const r = wer.map(f => {
        const b = knopf("Freigabe für " + kf(f.nr).name, () => {
          alt.push(JSON.stringify({ Z, wahl }));
          Anl.gibFrei(S, Z, f);
          zeige();
        });
        b.disabled = !!hat;
        return b;
      });
      if (hat && !Anl.naechstePiste(S, hat)?.drauf)
        r.push(
          knopf("Freigabe zurücknehmen", () => {
            alt.push(JSON.stringify({ Z, wahl }));
            delete hat.frei;
            zeige();
          })
        );
      if (r.length) D.append(feld(...r));
      if (!stand)
        h.sage(hat ? "Immer nur eines auf der Piste." : wer.length ? "Wer darf auf die Piste?" : "Gerade will niemand auf die Piste.");
    }
    minutenKnoepfe(T);
  }
  const schritte = n => n + (n === 1 ? " Schritt" : " Schritte");
  const dort = (p, x) => ((p.h || 0) < (x.halte?.length || 0) ? "am Halt" : "am Ziel");
  function nimm(nr) {
    if (nr < 900 && stehtVon(nr).an !== null) return;
    gibt = null;
    wahl = nr;
    start = art = ziele = soll = null;
    waehlt = "";
    zeige();
    hin(1);
  }
  function zeige() {
    if (!an) return;
    wer();
    const D = $("#steuer"),
      T = $("#fahrtun");
    D.replaceChildren();
    T.replaceChildren();
    D.classList.toggle("hoch", !laeuft && (!!soll || offen) && !waehlt && !start);
    $("#uhr").textContent = laeuft ? uhr(Z.t) : "";
    if (start) aufstellen(D, T);
    else if (!laeuft && waehlt) aussuchen(D, T);
    else if (!laeuft && soll) werSpielt(D, T);
    else if (!laeuft && offen && kf(wahl)) aufgabe(D, T);
    else if (!laeuft) bereit(D, T);
    else if (fertig()) ende(D, T);
    else steuern(D, T);
    karte();
  }
  function bereit(D, T) {
    const x = kf(wahl),
      gross = Object.keys(S.teile).length > 4;
    if (x)
      D.append(
        feld(
          el("span", "satz", auftrag(x)),
          knopf("Ändern", () => {
            offen = true;
            zeige();
          })
        )
      );
    if (x && S.hin) {
      const tausch = (wort, d) => {
        const b = knopf(wort, () => {
          F.reihenfolge(S, x, d);
          geaendert();
        });
        b.disabled = !F.reihenfolge(S, x, d, true);
        return b;
      };
      D.append(feld(tausch("Weiter nach vorne", 1), tausch("Weiter nach hinten", -1)));
    }
    D.append(
      feld(
        gross && knopf("Wer spielt mit?", () => ((soll = gezaehlt()), zeige())),
        gross && Object.keys(S.teile).some(k => F.netzeAuf(S, k).includes("S")) && knopf("＋ Buslinie", neueLinie),
        knopf(alle().length ? "Neu verteilen" : "Verteilen", () => ersetze("neu", verteilen)),
        S.form === "strecke" && knopf("Hinüber", () => ersetze("hin", hinueber)),
        !gross && knopf("Beispiel", h.beispiel)
      )
    );
    for (const a of S.fz.length < 8 ? Ev.fehlt(S) : [])
      D.append(
        feld(
          knopf("＋ " + FAHRZEUGE[a].n + " aufstellen", () => {
            const y = Ev.raeumer(S, a);
            if (!y) return h.sage(`Für die ${FAHRZEUGE[a].n} hat es keinen freien Weg dorthin.`, "nein");
            S.fz.push(y);
            wahl = y.nr;
            delete S.hin;
            geaendert();
            h.sage(`${y.name} fährt die ${FAHRZEUGE[a].n} und hält neben ${dem(a)}.`, "gut");
          })
        )
      );
    if (probe?.best) {
      const { an, spaet } = probe.best,
        ohne = mitZiel().some(y => !y.frist),
        hz = probe.best.hz;
      if (spaet || ohne)
        D.append(
          feld(
            knopf(spaet ? "Zeiten anpassen" : "Allen eine Zeit geben", () => {
              for (const y of mitZiel()) if (y.frist ? an.get(y.nr) > y.frist : !spaet) y.frist = mitLuft(an.get(y.nr));
              for (const y of alle()) for (const k in y.bis || {}) y.bis[k] = Math.max(y.bis[k], mitLuft(hz.get(y.nr)?.[k] || 0));
              geaendert();
              h.sage("Die Zeiten sind gesetzt, und es geht auf.", "gut");
            })
          )
        );
    }
    const los = knopf(pause ? "Weiterspielen" : "Los!", () => h.modus("spielen"), "haupt"),
      vorne =
        pause &&
        knopf("Von vorne", () => {
          pause = null;
          h.modus("spielen");
        });
    const frage = knopf("Lösbar?", loesbar);
    los.disabled = frage.disabled = !mitZiel().length;
    T.append(vorne || frage, los);
    if (sicher) return h.sage("Eure Aufgaben gehen verloren. Nochmals antippen?", "nein");
    if (probe) return h.sage(probe.text, probe.wie);
    const braucht = Ev.fehlt(S)[0];
    if (braucht && alle().length) return h.sage(`Neben ${dem(braucht)} muss die ${FAHRZEUGE[braucht].n} halten. Noch fehlt sie.`, "nein");
    h.sage(
      alle().length
        ? "Tippe auf ein Stück, wenn noch jemand starten soll."
        : gross
          ? "Tippe an, wo jemand starten soll."
          : "Baue zuerst eine Landschaft oder nimm das Beispiel."
    );
  }
  const dem = a => "dem " + Ev.EREIGNIS[S.teile[Ev.liste(S).find(k => Ev.EREIGNIS[S.teile[k].ev.art].braucht === a)].ev.art].wem;
  function zaehler(n, wort, tief, hoch, tun, text = n + " " + wort) {
    const z = el("div", "zahl"),
      a = knopf("−", () => {
        tun(n - 1);
        zeige();
      }),
      b = knopf("+", () => {
        tun(n + 1);
        zeige();
      });
    a.disabled = n <= tief;
    b.disabled = n >= hoch;
    a.setAttribute("aria-label", "weniger " + wort);
    b.setAttribute("aria-label", "mehr " + wort);
    z.append(a, el("span", "", text), b);
    return z;
  }
  // Nach jeder Änderung an Leuten und Fahrzeugen: speichern, neu aufstellen
  function geaendert() {
    probe = null;
    sicher = waehlt = "";
    ziele = gibt = null;
    Anl.pruefe(S);
    h.sichere();
    flotteNeu();
    zeige();
  }
  // Eigene Aufgaben nicht aus Versehen ersetzen: beim ersten Antippen nur fragen
  function ersetze(was, tun) {
    if (sicher !== was && alle().some(x => x.frist || x.text || x.via)) {
      sicher = was;
      return zeige();
    }
    sicher = "";
    tun();
  }

  // ---------- Aufgabe ändern: Name, Auftrag, Halte, Ankunftszeit
  let merkMin = ["", 1];
  const mindest = (x, tief = 0) => {
    const y = x.nach !== undefined && tief < 9 && kf(x.nach);
    return y ? Math.max(mindest1(x), mindest(y, tief + 1) + mindest1(x) - (x.ab || 0)) : mindest1(x);
  };
  const mindest1 = x => {
    const k = JSON.stringify([x.nr, x.art, x.von, x.zu, x.via, x.ab]);
    if (merkMin[0] !== k) merkMin = [k, Math.max(1, (FAHRZEUGE[x.art] ? F.allein(S, x) : G.alleinP(x)) || 1)];
    return merkMin[1];
  };
  // Dieselbe Person mit anderen Halten; null, wenn das nicht geht
  function mitHalten(x, via, zu = x.zu) {
    const fz = !!FAHRZEUGE[x.art],
      andere = (fz ? S.fz : S.leute).filter(y => y !== x),
      T = { ...S, fz: andere },
      y = fz ? F.neuesFahrzeug(T, x.art, x.von, zu, via) : G.neuePerson(K, andere, x.art, x.von, zu, via);
    if (!y) return null;
    Object.assign(y, F.behalte(x));
    return fz && !F.platzFrei(T, y) ? null : y;
  }
  function setzeHalte(x, via, zu = x.zu) {
    const vorher = mindest(x),
      y = mitHalten(x, via, zu);
    if (!y) return false;
    for (const f of R.JE_HALT)
      if (y[f]) y[f] = Object.fromEntries(Object.entries(y[f]).filter(([k]) => via.includes(k) || (f === "wo" && k === zu)));
    if (zu !== x.zu) delete S.hin;
    const L = FAHRZEUGE[x.art] ? S.fz : S.leute;
    L[L.indexOf(x)] = y;
    if (y.frist) y.frist += mindest(y) - vorher; // gleich viel Luft wie vorher
    geaendert();
    return true;
  }
  const haltOrte = (x, zu = x.zu) =>
    FAHRZEUGE[x.art]
      ? F.halteFuer(S, { ...x, zu })
      : new Set(
          [
            ...G.ziele(
              K,
              x.art,
              x.von,
              S.leute.filter(y => y !== x).map(y => ({ ...y, x: y.start[0], y: y.start[1] }))
            ).ziele.keys()
          ].filter(k => k !== zu && !x.via?.includes(k))
        );
  function aufgabe(D, T) {
    const x = kf(wahl);
    const eingabe = (wort, feldName, lang, leer) => {
      const z = el("div", "zeile"),
        l = el("label", "", wort),
        e = el("input");
      e.id = "e-" + feldName;
      l.htmlFor = e.id;
      e.value = x[feldName] || "";
      e.maxLength = lang;
      e.placeholder = leer;
      e.autocomplete = "off";
      // Nur Liste und Karte neu zeichnen, sonst ginge ein Antippen direkt danach verloren
      e.onchange = () => {
        const n = e.value.trim();
        if (n) x[feldName] = n;
        else if (feldName === "text") delete x.text;
        e.value = x[feldName] || "";
        h.sichere();
        wer();
        karte();
      };
      e.onkeydown = v => {
        if (v.key === "Enter") e.blur();
      };
      z.append(l, e);
      return z;
    };
    const H = x.via || [],
      m = F.bleibt(x) ? 0 : mindest(x);
    D.append(eingabe("Name", "name", 14, ""));
    if (F.bleibt(x)) {
      D.append(feld(...bildKnoepfe(x)));
      wegFertig(T, x);
      return h.sage(`${x.name} bedient die Schleusen und hat kein Ziel.`);
    }
    D.append(eingabe("Auftrag", "text", 40, "zum Beispiel Pizza holen"));
    const dazu = knopf("＋ Halte", () => sucheAus("halt"));
    dazu.disabled = H.length >= HALTE;
    const bringen = knopf("＋ Lieferung", () => sucheAus("holen"));
    bringen.disabled = H.length + 2 > HALTE;
    const heim = knopf("＋ Wieder zurück", () => {
      if (setzeHalte(x, [...H, x.zu], x.von)) h.sage(`${x.name} kommt am Schluss wieder an den Start.`, "gut");
      else h.sage(`Von dort kommt ${x.name} nicht zurück. Es braucht einen Kreisel oder Wendeplatz.`, "nein");
    });
    D.append(
      feld(...halteKnoepfe(x), dazu, !x.linie && !S.hin && bringen),
      feld(
        el("span", "wort", "Ziel"),
        knopf((x.zu === x.von ? "wieder am Start" : ortVon(x.zu, x) || "auf der Karte") + " ändern", () => sucheAus("ziel")),
        !x.linie && !S.hin && x.zu !== x.von && H.length < HALTE && heim
      )
    );
    // Mehrere Orte im gleichen Haus: welcher ist gemeint?
    for (const k of [...H, x.zu]) {
      const L = R.orte(S.teile[k]);
      if (L.length < 2) continue;
      D.append(
        feld(
          el("span", "wort", "Genau:"),
          ...L.map(n => {
            const b = knopf(n, () => {
              x.wo = { ...x.wo, [k]: n };
              h.sichere();
              zeige();
            });
            b.setAttribute("aria-pressed", ortVon(k, x) === n);
            return b;
          })
        )
      );
    }
    // Zeit für jede Lieferung
    for (const k of H)
      if (x.was?.[k] === "b") {
        const n = ortVon(k, x) || "Lieferung",
          b = x.bis?.[k];
        D.append(
          feld(
            b &&
              zaehler(
                b,
                "Zeit für " + n,
                1,
                120,
                m => {
                  x.bis = { ...x.bis, [k]: m };
                  probe = null;
                  h.sichere();
                },
                `${n} bis ${uhr(b)}`
              ),
            knopf(b ? "Ohne Zeit" : `＋ Zeit für ${n}`, () => {
              x.bis = { ...x.bis, [k]: m };
              if (b) delete x.bis[k];
              geaendert();
            })
          )
        );
      }
    if (!S.hin) D.append(feld(...umladeKnoepfe(x)));
    if (FAHRZEUGE[x.art]) D.append(feld(...bildKnoepfe(x)));
    if (x.linie && S.fz.length < 8 && !S.fz.some(y => y !== x && y.linie === x.linie))
      D.append(feld(knopf("＋ Bus in Gegenrichtung", () => busDazu([x.zu, ...[...H].reverse(), x.von], x.linie))));
    const zeit = knopf(x.frist ? "Ohne Zeit" : "＋ Ankunftszeit", () => {
      if (x.frist) delete x.frist;
      else x.frist = m + 3;
      geaendert();
    });
    D.append(
      feld(
        x.frist &&
          zaehler(
            x.frist,
            "Zeit",
            m,
            120,
            n => {
              x.frist = n;
              probe = null;
              h.sichere();
            },
            "bis " + uhr(x.frist)
          ),
        zeit
      ),
      feld(
        x.ab &&
          zaehler(
            x.ab,
            "Startzeit",
            1,
            60,
            n => {
              if (x.frist) x.frist += n - x.ab;
              x.ab = n;
              probe = null;
              h.sichere();
            },
            "ab " + uhr(x.ab)
          ),
        knopf(x.ab ? "Sofort los" : "＋ Startzeit", () => {
          if (x.frist) x.frist += x.ab ? -x.ab : 5;
          if (x.ab) delete x.ab;
          else x.ab = 5;
          geaendert();
        })
      )
    );
    wegFertig(T, x);
    if (x.nach !== undefined) h.sage(`${x.name} ist frühestens um ${uhr(m)} am Ziel.`);
    else h.sage(`${x.name} braucht allein mindestens ${min(m - (x.ab || 0))}.`);
  }
  // Eigene Zeichnung als Aussehen: einscannen oder eine nehmen, die schon da ist
  function bildKnoepfe(x) {
    const setze = (k, v) => {
        if (k) x.bild = { k, v };
        else delete x.bild;
        geaendert();
      },
      kleines = (k, tun, text) => {
        const b = knopf("", tun),
          i = el("img");
        i.src = Bi.hole(k).u;
        i.alt = "";
        b.className = "bild";
        b.append(i);
        b.setAttribute("aria-label", text);
        return b;
      };
    if (x.bild && Bi.hole(x.bild.k))
      return [
        el("span", "wort", "Aussehen"),
        kleines(x.bild.k, () => {}, "Eigene Zeichnung"),
        knopf("↻ Vorne drehen", () => setze(x.bild.k, (x.bild.v + 45) % 360)),
        knopf("Wieder normal", () => setze())
      ];
    return [
      el("span", "wort", "Aussehen"),
      knopf("📷 Einscannen", () =>
        openScanner(
          async r => {
            const m = Bi.merke(await Bi.klein(r.url), r.front);
            if (!m || !alle().includes(x)) return;
            setze(m.k, (r.front + 360) % 360);
            if (!m.gespeichert) h.sage("Dieses Gerät hat keinen Platz mehr. Beim Schliessen ist die Zeichnung weg.", "nein");
          },
          { fest: "fahrzeug" }
        )
      ),
      ...Bi.liste().map(k => kleines(k, () => setze(k, ((Bi.hole(k).v || 0) + 360) % 360), "Diese Zeichnung nehmen"))
    ];
  }
  function wegFertig(T, x) {
    T.append(
      knopf("Wegnehmen", () => {
        S.fz = S.fz.filter(y => y !== x);
        S.leute = S.leute.filter(y => y !== x);
        if (!S.fz.length) delete S.hin;
        wahl = alle()[0]?.nr ?? 0;
        offen = false;
        geaendert();
      }),
      knopf(
        "Fertig",
        () => {
          offen = false;
          zeige();
        },
        "haupt"
      )
    );
  }
  // ---------- Auf der Karte aussuchen: Halte, Ziel oder Haltestellen einer Buslinie
  const HALTE = 8;
  // Umladen: x wartet auf jemanden, der in der Nähe ankommt, oder gibt am Ziel weiter
  const umladeKnoepfe = x => [
    el("span", "wort", "Umladen"),
    ...Anl.vorgaenger(S, x).map(y => {
      const b = knopf(`wartet auf ${y.name}`, () => {
        if (x.nach === y.nr) delete x.nach;
        else x.nach = y.nr;
        if (x.frist) x.frist = Math.max(x.frist, mindest(x) + 3);
        geaendert();
        if (x.nach === y.nr) h.sage(`${x.name} startet, sobald ${y.name} da ist, und ${WARE[Anl.ware(y)]}.`, "gut");
      });
      b.setAttribute("aria-pressed", x.nach === y.nr);
      return b;
    }),
    knopf("＋ Am Ziel weitergeben", () => sucheAus("umladen"))
  ];
  const halteKnoepfe = x =>
    (x.via || []).map((k, i) => {
      const wo = [WAS[x.was?.[k]], ortVon(k, x)].filter(Boolean).join(" ") || "Halt",
        b = knopf(`${i + 1} ${wo} ✕`, () => {
          const w = waehlt,
            L = x.via.filter((_, j) => j !== i);
          if (!setzeHalte(x, L)) h.sage("Ohne diesen Halt hat es am Start keinen Platz.", "nein");
          else if (w) sucheAus(w);
        });
      b.setAttribute("aria-label", wo + " wegnehmen");
      return b;
    });
  const haltestellen = () => Object.keys(S.teile).filter(k => ["halt", "busbahnhof"].includes(S.teile[k].t.x));
  function neueLinie() {
    if (S.fz.length >= 8) return h.sage("Mehr Fahrzeuge haben nicht Platz. Nimm zuerst eines weg.", "nein");
    if (haltestellen().length < 2)
      return h.sage("Es braucht zwei Bushaltestellen: Bauen, Strasse antippen, «＋ Hindernis, Haltestelle, Unfall».", "nein");
    linie = [];
    sucheAus("linie");
  }
  function sucheAus(was) {
    const x = kf(wahl);
    let L;
    if (was === "linie") {
      const H = haltestellen(),
        [von, ...via] = linie,
        O = linie.length ? F.halteFuer(S, { art: "bus", von, via, zu: null }) : null;
      // nur wo der Bus am Anfang auch Platz hat
      const frei = (a, v, b) => {
        const y = F.neuesFahrzeug(S, "bus", a, b, v);
        return !!y && F.platzFrei(S, y);
      };
      L = H.filter(k => (O ? O.has(k) && frei(von, via, k) : H.some(b => b !== k && frei(k, [], b))));
    } else if (was === "umladen")
      L = Object.keys(S.teile).filter(
        k =>
          Anl.nahe(S, k, x.zu) &&
          ((S.fz.length < 8 &&
            Object.keys(FAHRZEUGE).some(a => F.netzeAuf(S, k).includes(FAHRZEUGE[a].z) && F.erreichbar(S, a, k).ziele.size)) ||
            (S.leute.length < 6 && G.ziele(K, "kind", k, Z.leute).ziele.size))
      );
    else if (was === "bringen") L = haltOrte({ ...x, via: [...(x.via || []), holt] });
    else L = was === "ziel" && FAHRZEUGE[x.art] ? F.halteFuer(S, { ...x, zu: null }) : haltOrte(x);
    waehlt = was;
    ziele = new Map([...L].map(k => [k, 1]));
    zeige();
  }
  function busDazu(H, nr) {
    const n = nr || [1, 2, 3, 4, 5, 6, 7, 8, 9].find(i => !S.fz.some(x => x.linie === i)),
      x = F.neuesFahrzeug(S, "bus", H[0], H.at(-1), H.slice(1, -1));
    if (!x || !F.platzFrei(S, x)) return h.sage("Dort steht schon jemand, der Bus hat keinen Platz zum Starten.", "nein");
    x.linie = n;
    x.name = nr ? `Bus ${n} zurück` : "Bus " + n;
    S.fz.push(x);
    wahl = x.nr;
    delete S.hin;
    offen = true;
    geaendert();
  }
  function aussuchen(D, T) {
    const x = kf(wahl),
      zu = () => {
        waehlt = "";
        ziele = null;
        zeige();
      };
    if (waehlt === "linie") {
      if (linie.length)
        D.append(
          feld(
            el("span", "satz", linie.map((k, i) => `${i + 1} ${ortVon(k)}`).join(", ")),
            knopf("Letzte weg", () => {
              linie.pop();
              sucheAus("linie");
            })
          )
        );
      const f = knopf("Linie fertig", () => busDazu(linie), "haupt");
      f.disabled = linie.length < 2;
      T.append(knopf("Abbrechen", zu), f);
      return h.sage(
        !linie.length
          ? ziele.size
            ? "Wo startet der Bus? Tippe ein ＋ an."
            : "An den Haltestellen steht schon jemand. Der Bus hat keinen Platz."
          : ziele.size
            ? "Wo hält er als Nächstes? Oder «Linie fertig»."
            : linie.length > 1
              ? "Weiter kommt der Bus nicht. Linie fertig?"
              : "Von hier kommt der Bus zu keiner anderen Haltestelle.",
        linie.length < 2 && !ziele.size ? "nein" : ""
      );
    }
    const V = x.via || [];
    if (waehlt === "halt" && V.length) D.append(feld(...halteKnoepfe(x)));
    T.append(knopf(waehlt === "halt" ? "Fertig" : "Abbrechen", zu, waehlt === "halt" && "haupt"));
    if (waehlt === "umladen")
      return h.sage(
        ziele.size ? `Wo wartet, wer von ${x.name} übernimmt? Tippe ein ＋ an.` : "Beim Ziel kann niemand Neues starten.",
        ziele.size ? "" : "nein"
      );
    if (WAS[waehlt[0]])
      return h.sage(
        ziele.size
          ? waehlt === "holen"
            ? `Wo holt ${x.name} etwas ab? Tippe ein ＋ an.`
            : "Und wohin bringen? Tippe ein ＋ an."
          : "Dafür hat es auf diesem Weg keinen Platz.",
        ziele.size ? "" : "nein"
      );
    h.sage(
      !ziele.size
        ? V.length
          ? "Weitere Halte gehen auf diesem Weg nicht."
          : `${x.name} kann unterwegs nirgends halten.`
        : waehlt === "ziel"
          ? `Wohin will ${x.name}? Tippe ein ＋ an.`
          : V.length
            ? "Noch ein Halt? Tippe ein ＋ an oder «Fertig»."
            : `Wo hält ${x.name}? Tippe ein ＋ an.`,
      ziele.size || V.length ? "" : "nein"
    );
  }
  // Warum geht es dort nicht?
  function warumNicht(k) {
    if (!S.teile[k]) return "Hier ist noch nichts gebaut.";
    if (waehlt === "linie")
      return linie.includes(k)
        ? "Hier hält die Linie schon."
        : haltestellen().includes(k)
          ? linie.length
            ? "Dorthin kommt der Bus von hier nicht."
            : "Hier steht schon jemand, der Bus hat keinen Platz."
          : "Hier ist keine Bushaltestelle.";
    const x = kf(wahl),
      z = FAHRZEUGE[x.art]?.z;
    if (waehlt === "umladen") return Anl.nahe(S, k, x.zu) ? "Hier kann niemand starten." : `Das ist zu weit weg vom Ziel von ${x.name}.`;
    if (k === x.von) return `Hier startet ${x.name}.`;
    if (k === x.zu) return `Das ist schon das Ziel von ${x.name}.`;
    if (x.via?.includes(k)) return `Hier hält ${x.name} schon.`;
    if (waehlt === "bringen" && k === holt) return "Hier wird es geholt.";
    if (z && !F.netzeAuf(S, k).includes(z)) return `Hier hat es für ${x.name} keinen Weg (${NETZNAME[z]}).`;
    return z && waehlt === "halt" ? `Von dort käme ${x.name} nicht mehr zum Ziel.` : `Dorthin kommt ${x.name} nicht.`;
  }

  // ---------- Wer spielt mit? Arten zählen, Menge des grauen Verkehrs
  const gezaehlt = () => {
    const o = {};
    for (const x of alle()) o[x.art] = (o[x.art] || 0) + 1;
    return o;
  };
  function werSpielt(D, T) {
    const schalter = (n, an, tun) => {
        const b = knopf(n, () => {
          tun();
          zeige();
        });
        b.setAttribute("aria-pressed", an);
        return b;
      },
      Z1 = new Set(Object.keys(S.teile).flatMap(k => F.netzeAuf(S, k)));
    if (Z1.has("S"))
      D.append(
        feld(
          el("span", "wort", "Verkehr"),
          ...V.MENGE.map((n, i) =>
            schalter(n, (S.grau || 0) === i, () => {
              S.grau = i;
              const s = soll;
              geaendert();
              soll = s;
            })
          )
        )
      );
    if (Anl.hatAnlagen(S))
      D.append(
        feld(
          el("span", "wort", [Anl.schleusen(S).length && "Schleuse", Anl.hatPiste(S) && "Tower"].filter(Boolean).join(" und ")),
          schalter("von selbst", !S.anl, () => (delete S.anl, h.sichere())),
          schalter("selber bedienen", !!S.anl, () => ((S.anl = 1), h.sichere()))
        )
      );
    D.append(
      feld(
        schalter("Zufällig", !S.mix, () => delete S.mix),
        schalter("Selber wählen", !!S.mix, () => (S.mix = 1))
      )
    );
    if (!S.mix)
      D.append(
        feld(
          zaehler(zahl, "Fahrzeuge", 0, 8, n => (zahl = n)),
          zaehler(zahlP, "zu Fuss", 0, 6, n => (zahlP = n))
        )
      );
    else {
      const d = el("div", "reihe viele"),
        summe = L => Object.keys(L).reduce((s, a) => s + (soll[a] || 0), 0);
      for (const [L, hoechst] of [
        [Object.fromEntries(Object.entries(FAHRZEUGE).filter(([, x]) => Z1.has(x.z) && (!x.bleibt || Anl.schleusen(S).length))), 8],
        [K.F.size ? G.LEUTE : {}, 6]
      ])
        for (const a in L) {
          const n = soll[a] || 0;
          d.append(zaehler(n, L[a].n, 0, summe(L) >= hoechst ? n : hoechst, m => (soll[a] = m)));
        }
      D.append(d);
    }
    T.append(
      knopf("Zurück", () => {
        soll = null;
        zeige();
      }),
      knopf(
        S.mix ? "So aufstellen" : "Verteilen",
        () => {
          const s = soll;
          if (!S.mix) return ersetze("neu", verteilen);
          soll = null;
          stelleAuf(s);
        },
        "haupt"
      )
    );
    h.sage(sicher ? "Eure Aufgaben gehen verloren. Nochmals antippen?" : "Graue Autos fahren von selbst.", sicher ? "nein" : "");
  }
  // Stellt genau diese Arten auf. Wer schon da ist, behält seine Aufgabe
  function stelleAuf(s) {
    if (sucht) return;
    const fz = S.fz,
      leute = [];
    flotteLeer();
    delete S.hin;
    rechne(F.ergaenze(S, s, Math.random), "Einen Moment, alle stellen sich auf …", () => {
      const zaehl = {};
      for (const p of S.leute) if ((zaehl[p.art] = (zaehl[p.art] || 0) + 1) <= (s[p.art] || 0)) leute.push(p);
      const fehlt = Object.keys(G.LEUTE).flatMap(a => Array(Math.max(0, (s[a] || 0) - (zaehl[a] || 0))).fill(a));
      S.leute = fehlt.length ? G.verteileLeute(S, K, 6, Math.random, fehlt, leute) : leute;
      S.fz = fz;
      if (fz.some(F.bleibt)) S.anl = 1;
      wahl = alle()[0]?.nr ?? 0;
      geaendert();
      const will = Object.values(s).reduce((a, b) => a + b, 0),
        da = alle().length;
      if (da < will) h.sage(`Nur ${da} von ${will} haben Platz oder kommen aneinander vorbei.`, "nein");
    });
  }
  function aufstellen(D, T) {
    T.append(
      knopf("Abbrechen", () => {
        start = art = ziele = gibt = null;
        zeige();
      })
    );
    if (!art) {
      const da = F.netzeAuf(S, start),
        L =
          S.fz.length < 8
            ? Object.entries(FAHRZEUGE)
                .filter(([a, x]) => da.includes(x.z) && (!x.bleibt || Anl.schleusen(S).length) && F.erreichbar(S, a, start).ziele.size)
                .map(([a, x]) => [a, x, () => F.erreichbar(S, a, start).ziele])
            : [],
        P =
          S.leute.length < 6
            ? Object.entries(G.LEUTE)
                .filter(([a]) => G.ziele(K, a, start, Z.leute).ziele.size)
                .map(([a, x]) => [a, x, () => G.ziele(K, a, start, Z.leute).ziele])
            : [];
      const reihe = l =>
        l.length &&
        D.append(
          feld(
            ...l.map(([a, x, f]) =>
              knopf(x.n, () => {
                art = a;
                ziele = f();
                if (F.bleibt({ art: a })) return kontrolleHin();
                zeige();
              })
            )
          )
        );
      reihe(L);
      reihe(P);
      h.sage(
        L.length + P.length
          ? gibt !== null
            ? `Wer übernimmt von ${kf(gibt).name}?`
            : "Wer startet hier?"
          : da.length
            ? `Von hier führt ${da.map(z => NETZNAME[z]).join(", ")} nirgends hin.`
            : "Hier kommt niemand weg.",
        L.length + P.length ? "" : "nein"
      );
    } else h.sage(`${artVon({ art }).n}: Tippe das Ziel an (gelb).`);
  }
  function steuern(D, T) {
    const anlage = anlagen().find(a => a.nr === wahl);
    if (anlage) return bedienen(D, T, anlage);
    if (!stehtVon(wahl) || stehtVon(wahl).an !== null) {
      wahl = [...Z.leute, ...eigene()].find(x => x.an === null).nr;
      wer();
    }
    const f = v();
    if (!f) return zuFuss(D, T);
    const FZ = FAHRZEUGE[f.art],
      e = F.erlaubt(S, f, f.w),
      hoechst = F.erlaubt(S, f, GAS),
      hilft = Ev.liste(S).filter(k => Ev.EREIGNIS[S.teile[k].ev.art].braucht === f.art && !Z.frei?.[k]),
      setze = w => {
        f.w = w;
        zeige();
      };
    const plus = knopf("+", () => setze(f.w <= 0 ? 1 : Math.min(hoechst, e + 1) >= hoechst ? GAS : e + 1)),
      minus = knopf("−", () => setze(Math.max(0, e - 1)));
    plus.disabled = e >= hoechst;
    minus.disabled = e <= 0;
    plus.setAttribute("aria-label", "schneller");
    minus.setAttribute("aria-label", "langsamer");
    const t = el("div", "tempo"),
      an2 = el("span");
    an2.append(
      el("b", "", tempoText(f, e)),
      el(
        "small",
        "",
        e
          ? `${Math.abs(e)} ${Math.abs(e) === 1 ? "Feld" : "Felder"}${e === hoechst && e > 0 ? ", schneller geht hier nicht" : ""}`
          : f.w > 0
            ? "wartet"
            : "angehalten"
      )
    );
    t.append(minus, an2, plus);
    const halt = knopf("Halt", () => setze(f.w === 0 ? GAS : 0)),
      rv = knopf("Rückwärts", () => setze(f.w < 0 ? GAS : -FZ.rv));
    halt.setAttribute("aria-pressed", f.w === 0);
    rv.setAttribute("aria-pressed", f.w < 0);
    rv.disabled = !F.erlaubt(S, JSON.parse(JSON.stringify(f)), -1);
    D.append(t);
    const mehr = [halt, rv];
    if (FZ.z === "G") {
      const u = knopf("Richtung wechseln", () => {
        alt.push(JSON.stringify({ Z, wahl }));
        if (F.kehre(S, f, Z.fz)) lageZeigen();
        else {
          alt.pop();
          h.sage("Hier ist es dafür zu eng.", "nein");
          return;
        }
        zeige();
      });
      mehr.push(u);
    } else if (F.spurFrei(S, f)) {
      const l = knopf(FZ.z === "F" ? "Links fahren" : "Linke Spur", () => {
        f.l = f.l ? 0 : 1;
        zeige();
      });
      l.setAttribute("aria-pressed", !!f.l);
      mehr.push(l);
    }
    if (FZ.z === "G" && F.spurFrei(S, f)) {
      const l = knopf("Gleis wechseln", () => {
        f.l = f.l === f.ov ? 1 - f.ov : f.ov;
        zeige();
      });
      l.setAttribute("aria-pressed", f.l !== f.ov);
      mehr.push(l);
    }
    const b = F.buchtVoraus(S, f);
    if (b > 0) {
      const g = f.weg[b],
        k = knopf("Ausweichstelle", () => {
          g.bucht = g.bucht ? 0 : 1;
          zeige();
        });
      k.setAttribute("aria-pressed", !!g.bucht);
      mehr.push(k);
    }
    D.append(feld(...mehr));
    const A = F.abzweigung(S, f);
    if (A)
      D.append(
        feld(
          ...[...A.wahl]
            .sort((x, y) => (x === A.a) - (y === A.a) || wende(A, x) - wende(A, y))
            .map(x => {
              const k = knopf("", () => biege(x), "ab"),
                i = el("i", "", "↑");
              i.style.transform = `rotate(${x === A.a ? 180 : (wende(A, x) * 360) / S.n}deg)`;
              k.append(i, richtung(A, x));
              k.setAttribute("aria-pressed", A.jetzt === x);
              return k;
            })
        )
      );
    if (A && A.jetzt === undefined && F.schonGewaehlt(S, f))
      D.lastChild.append(
        knopf("neu wählen", () => {
          F.neuWaehlen(S, f);
          zeige();
        })
      );
    // Wartet es auf eine Schleuse oder den Tower?
    const wasser = FZ.z === "F" && (Anl.brauchtWasser(S, Z, f)?.c || Anl.wasserKommt(S, Z, f)),
      piste = S.anl && Anl.naechstePiste(S, f),
      ohne = piste && !piste.drauf && f.frei !== piste.ort,
      zur = anlagen().find(a => (wasser ? a.c === wasser : ohne && a.ort === piste.ort));
    if (zur) D.append(feld(knopf((zur.c ? "Zur " : "Zum ") + zur.n, () => nimm(zur.nr))));
    minutenKnoepfe(T);
    if (!stand && wartetAuf(f)) h.sage(`${kf(wahl).name} wartet auf ${wartetAuf(f).name}.`);
    else if (!stand && wasser && !e)
      h.sage(
        Z.tor[wasser].chg
          ? `Das Wasser wechselt, noch ${min(Z.tor[wasser].chg)}.`
          : `${kf(wahl).name} wartet: Das Wasser steht auf der anderen Seite.`
      );
    else if (!stand && ohne && !e) h.sage(`${kf(wahl).name} wartet auf die Freigabe vom Tower.`);
    else if (!stand)
      h.sage(
        A && A.jetzt === undefined
          ? `Wohin fährt ${kf(wahl).name}?`
          : f.wart
            ? `${kf(wahl).name} startet um ${uhr(kf(wahl).ab)}.`
            : hilft.length
              ? `${Ev.EREIGNIS[S.teile[hilft[0]].ev.art].satz}: eine Minute direkt daneben halten.`
              : `Du steuerst ${kf(wahl).name}${kf(wahl).text ? ": " + kf(wahl).text : ""}.`
      );
  }
  function minutenKnoepfe(T) {
    const z = knopf("Minute zurück", () => {
      const q = JSON.parse(alt.pop());
      Z = q.Z;
      wahl = q.wahl;
      lageZeigen();
      zeige();
      h.sage("Eine Minute zurück.");
    });
    z.disabled = !alt.length;
    T.append(z, knopf(eigene().some(x => x.an === null) ? "1 Minute fahren" : "Nächste Minute", fahre, "haupt"));
  }
  // ---------- Zu Fuss: Schritt für Schritt mit Pfeilen (auf dem Bildschirm oder Tastatur)
  let halten = 0;
  const PFEILE = {
    4: [
      ["↑", 0, -1, 2, 1],
      ["←", -1, 0, 1, 2],
      ["↓", 0, 1, 2, 2],
      ["→", 1, 0, 3, 2]
    ],
    6: [
      ["↖", -0.5, -0.87, 1, 1],
      ["↗", 0.5, -0.87, 2, 1],
      ["←", -1, 0, 1, 2],
      ["→", 1, 0, 2, 2],
      ["↙", -0.5, 0.87, 1, 3],
      ["↘", 0.5, 0.87, 2, 3]
    ]
  };
  // Richtung auf dem Bildschirm → Richtung im Raster, auch wenn die Karte in 3D gedreht ist
  function richtungZu(x, y) {
    const R4 = G.richtungen(S.n),
      c = Math.cos(W.yaw),
      s = Math.sin(W.yaw),
      X = x * c + y * s,
      Y = -x * s + y * c;
    let b = 0,
      w = -9;
    R4.forEach(([u, q], i) => {
      const [a, d] = G.mm(S.n, u, q),
        z = (a * X + d * Y) / Math.hypot(a, d);
      if (z > w + 1e-6) {
        w = z;
        b = i;
      }
    });
    return b;
  }
  function anfang(p, x) {
    h.sage(
      p.an === null && G.amZiel(S.n, p, x)
        ? `${x.name} ist ${dort(p, x)}.`
        : wartetAuf(p)
          ? `${x.name} wartet auf ${wartetAuf(p).name}.`
          : p.wart
            ? `${x.name} startet um ${uhr(x.ab)}.`
            : !Z.t && x.text && !p.zug.length
              ? `${x.name}: ${x.text}. Geh mit den Pfeilen.`
              : G.rest(p)
                ? `${x.name} geht mit den Pfeilen.`
                : `${x.name} wartet auf die nächste Minute.`
    );
  }
  function zuFuss(D, T) {
    const p = pn(),
      x = kf(wahl),
      pad = el("div", "pad p" + S.n),
      t = el("div", "gang");
    t.append(el("b", "", ""), el("small", "", ""));
    const zur = knopf("Schritt zurück", schrittZurueck, "zurueck");
    t.append(zur);
    for (const [z, a, b, sp, ze] of PFEILE[S.n]) {
      const k = el("button", "", z);
      k.style.gridArea = `${ze} / ${sp}`;
      k.setAttribute(
        "aria-label",
        "Schritt " +
          {
            "↑": "hinauf",
            "↓": "hinunter",
            "←": "nach links",
            "→": "nach rechts",
            "↖": "links hinauf",
            "↗": "rechts hinauf",
            "↙": "links hinunter",
            "↘": "rechts hinunter"
          }[z]
      );
      const los = () => schritt(richtungZu(a, b));
      k.onpointerdown = e => {
        if (e.button) return;
        e.preventDefault();
        aus();
        if (los())
          halten = setTimeout(function nochmals() {
            if (los()) halten = setTimeout(nochmals, 140);
          }, 330);
      };
      k.onclick = e => {
        if (!e.detail) los();
      };
      k.onpointerup = k.onpointerleave = k.onpointercancel = aus;
      k.oncontextmenu = e => e.preventDefault();
      pad.append(k);
    }
    const d = el("div", "gehen");
    d.append(pad, t);
    D.append(d);
    gangText();
    minutenKnoepfe(T);
    if (!stand) anfang(p, x);
  }
  const aus = () => {
    clearTimeout(halten);
    halten = 0;
  };
  function gangText() {
    const p = pn(),
      t = $(".gang");
    if (!p || !t) return;
    const n = G.rest(p),
      am = G.amZiel(S.n, p, kf(p.nr));
    t.children[0].textContent = am ? dort(p, kf(p.nr)) : n ? "noch " + schritte(n) : "wartet";
    t.children[1].textContent = G.LEUTE[p.art].n + (G.LEUTE[p.art].breit === 2 ? ", braucht zwei Schritte Breite" : "");
    t.children[2].disabled = !p.zug.length;
    for (const k of $(".pad").children) k.classList.toggle("leer", !n || am);
  }
  const aufZone = z => {
    if (z.art === "b" && Ev.sperren(S, Z).some(q => q.k === z.k)) return -1;
    const f = Z.fz.find(q => q.an === null && F.trifftZone(F.koerper(S, q), z));
    return f ? f.nr : null;
  };
  // Ein Schritt. Liefert true, solange dieselbe Person weitergehen kann
  function schritt(r) {
    const p = pn();
    if (!laeuft || !p || p.an !== null || fahre.zu) return false;
    const x = kf(p.nr),
      war = G.amZiel(S.n, p, x),
      g = G.geh(K, Z.leute, p, r, aufZone);
    if (g) {
      if (g.art === "fertig") h.sage(`${x.name} hat für diese Minute keine Schritte mehr.`);
      else if (g.art === "person") h.sage(`Zu eng: Hier steht ${kf(g.nr).name}.`, "nein");
      else if (g.nr === -1) h.sage(`Die Brücke ist offen. ${x.name} muss warten.`, "nein");
      else if (g.art === "fahrzeug") h.sage(`${nameVon(g.nr)} steht auf dem Übergang. ${x.name} muss warten.`, "nein");
      else h.sage("Dort kann man nicht gehen.");
      return false;
    }
    M.stelle(S.n, p.nr, p, ruhig() ? 0 : 1);
    stand = "";
    const da = !war && G.amZiel(S.n, p, x);
    if (da) stand = `${x.name} ist ${dort(p, x)}.`;
    if (G.rest(p) && !da) {
      gangText();
      wer();
      karte();
      hin();
      anfang(p, x);
      return true;
    }
    aus();
    const n = Z.leute.find(q => q.an === null && q !== p && G.rest(q) === G.LEUTE[q.art].schritte && !G.amZiel(S.n, q, kf(q.nr))); // die Nächsten, die noch nicht gegangen sind
    if (da) h.sage(stand, "gut");
    else
      h.sage(
        n
          ? `${x.name} ist gegangen. Jetzt ${kf(n.nr).name}.`
          : eigene().some(q => q.an === null)
            ? "Alle sind gegangen. Jetzt die Fahrzeuge."
            : "Alle sind gegangen."
      );
    const f = n || eigene().find(q => q.an === null);
    stand ||= "-";
    if (f) wahl = f.nr;
    zeige();
    hin(1);
    stand = "";
    return false;
  }
  function schrittZurueck() {
    const p = pn();
    if (!p || !G.schrittZurueck(K, p)) return;
    const Bi = Z.leute.some(
      q =>
        q !== p &&
        q.an === null &&
        G.felderVon(S.n, G.LEUTE[q.art].breit, q.x, q.y).some(([a, b]) =>
          G.felderVon(S.n, G.LEUTE[p.art].breit, p.x, p.y).some(([c, d]) => a === c && b === d)
        )
    );
    if (Bi) {
      p.zug.push([p.x, p.y, p.w]);
    }
    M.stelle(S.n, p.nr, p, ruhig() ? 0 : 1);
    zeige();
  }
  function taste(e) {
    if (!an || $("#fahr").inert) return;
    const k = e.key,
      x = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k];
    if (k === "Enter") {
      if (laeuft && !fertig()) fahre();
      return;
    }
    if (/^[1-9]$/.test(k)) {
      const y = alle()[k - 1];
      if (y && laeuft) nimm(y.nr);
      return;
    }
    if (!laeuft) return;
    if (k === "Backspace") {
      e.preventDefault();
      return schrittZurueck();
    }
    if (!x) return;
    e.preventDefault();
    const p = pn();
    if (p) {
      if (S.n === 4 || !x[1]) return void schritt(richtungZu(...x)); // Waben: hinauf und hinunter im Zickzack
      const l = richtungZu(-0.5, 0.87 * x[1]),
        r = richtungZu(0.5, 0.87 * x[1]),
        geht = q => {
          const [a, b] = G.richtungen(6)[q];
          return G.passt(K, G.LEUTE[p.art].breit, p.x + a, p.y + b);
        },
        z = p.y & 1 ? [l, r] : [r, l];
      return void schritt(geht(z[0]) ? z[0] : geht(z[1]) ? z[1] : z[0]);
    }
    const f = v();
    if (!f || f.an !== null) return;
    if (x[1]) {
      const b = $("#steuer .tempo").children[x[1] < 0 ? 2 : 0];
      if (!b.disabled) b.click();
      return;
    }
    const A = F.abzweigung(S, f);
    if (!A) return;
    const L = A.wahl.filter(b => b !== A.a).sort((a, b) => wende(A, a) - wende(A, b));
    if (!L.length) return;
    const i = L.indexOf(A.jetzt),
      m = L.reduce((q, b, j) => (Math.abs(wende(A, b)) < Math.abs(wende(A, L[q])) ? j : q), 0);
    biege(
      L[
        i < 0
          ? wende(A, L[m])
            ? x[0] < 0
              ? 0
              : L.length - 1
            : Math.max(0, Math.min(L.length - 1, m + x[0]))
          : Math.max(0, Math.min(L.length - 1, i + x[0]))
      ]
    );
  }
  function ende(D, T) {
    D.append(el("p", "satz", `Alle sind da. Ihr habt ${min(Z.t)} gebraucht. Ohne die anderen auf dem Weg wären es ${min(ideal)}.`));
    // Jede Zeit zählt einzeln, am Ziel und bei jeder Lieferung
    const mit = [...Z.leute, ...eigene()].flatMap(f => {
        const x = kf(f.nr);
        return [
          ...(x.frist ? [{ n: x.name, um: spaet(f) }] : []),
          ...Object.entries(x.bis || {}).map(([k, b]) => ({
            n: `${x.name} bei ${ortVon(k, x) || "der Lieferung"}`,
            um: Math.max(0, (f.hz?.[k] ?? 0) - b)
          }))
        ];
      }),
      zu = mit.filter(q => q.um);
    if (mit.length)
      D.append(
        el(
          "p",
          "satz",
          `Pünktlich: ${mit.length - zu.length} von ${mit.length}.` +
            (zu.length ? ` Zu spät: ${zu.map(q => `${q.n} (${min(q.um)})`).join(", ")}.` : "")
        )
      );
    T.append(
      knopf("Nochmals", losfahren),
      knopf("Zu den Aufgaben", () => h.modus("gestalten"), "haupt")
    );
    h.sage(mit.length && !zu.length ? "Alle pünktlich am Ziel!" : "Alle am Ziel!", "gut");
  }
  function biege(b) {
    const f = v(),
      A = F.abzweigung(S, f);
    if (!A) return;
    F.waehle(S, f, A, b);
    if (f.w === 0) f.w = GAS;
    stand = "";
    zeige();
  }
  // Fahrzeuge und Leute an die veränderte Landschaft anpassen. Wer dabei wegfällt, wird fürs angehaltene Spiel gemerkt
  function pruefeAlle() {
    const vorher = alle().map(x => x.nr);
    F.pruefeFz(S);
    G.pruefeLeute(S, G.gehnetz(S));
    Anl.pruefe(S);
    if (pause) for (const nr of vorher) if (!kf(nr)) pause.verloren.add(nr);
  }
  const und = l => (l.length > 1 ? l.slice(0, -1).join(", ") + " und " : "") + l.at(-1);
  // Nach dem Umbauen dort weiter, wo das Spiel angehalten wurde
  function weiterspielen() {
    const p = pause;
    pause = null;
    S = JSON.parse(JSON.stringify(h.S()));
    netzNeu();
    let o = null;
    if (fuer(p.A) === fuer()) {
      S = p.A;
      netzNeu();
      flotteNeu(p.Z);
      alt = p.alt;
    } else {
      o = uebertrage(S, K, p.A, p.Z, p.verloren);
      if (o.neu.length === alle().length) return losfahren(); // niemand von vorher ist noch dabei
      netzNeu();
      flotteNeu(o.Z);
    }
    imSpiel();
    ideal = o ? Math.max(0, ...mitZiel().map(x => mindest(x))) : p.ideal;
    wahl = kf(p.wahl) ? p.wahl : (S.leute[0] || S.fz[0]).nr;
    zeige();
    const T = [`Weiter um ${uhr(Z.t)}.`];
    if (o?.weg.length)
      T.push(
        `${und(o.weg)} ${o.weg.length > 1 ? "haben" : "hat"} keinen Weg mehr und ${o.weg.length > 1 ? "sind" : "ist"} nicht mehr dabei.`
      );
    if (o?.ohne.length) T.push(`Für ${und(o.ohne)} hat es am Start gerade keinen Platz.`);
    if (o?.neu.length) T.push(`${und(o.neu)} ${o.neu.length > 1 ? "beginnen" : "beginnt"} am Start.`);
    h.sage(T.join(" "), o?.weg.length || o?.ohne.length ? "nein" : "gut");
  }
  function losfahren() {
    pause = null;
    S = JSON.parse(JSON.stringify(h.S())); // eigene Fassung, damit andere Geräte unterdessen weiterbauen können
    flotteNeu();
    imSpiel();
    ideal = Math.max(0, ...mitZiel().map(x => mindest(x)));
    if (!kf(wahl)) wahl = (S.leute[0] || S.fz[0]).nr;
    zeige();
    hin(1);
  }
  function imSpiel() {
    laeuft = true;
    offen = false;
    soll = null;
    sicher = waehlt = "";
    stand = "";
    start = art = ziele = null;
    gibt = null;
  }
  function fahre() {
    if (fahre.zu) return;
    aus();
    const E = V.minute(S, K, Z, rest);
    G.minuteVorbei(S.n, E.Z.leute, S.leute, E.Z.t);
    Anl.anschluss(E.Z);
    alt.push(JSON.stringify({ Z, wahl }));
    if (alt.length > 300) alt.shift();
    fahre.zu = true;
    $("#fahr").inert = true;
    const vorher = Z,
      still = ruhig();
    karte(E.bild(0));
    W.bewege(
      still ? 1 : E.e.some(Boolean) ? 1500 : 150,
      s => {
        const Q = E.bild(s);
        Z.fz.forEach((x, i) => {
          B.stelle(S, x.nr, Q[i]);
          const m = marken.get("n" + x.nr);
          if (m && Q[i]) {
            m.x = Q[i][0].x;
            m.z = Q[i][0].y;
            m.y = 34 + Q[i][0].hoch * 95;
          }
        });
      },
      () => {
        fahre.zu = false;
        $("#fahr").inert = false;
        Z = E.Z;
        lageZeigen();
        stand = "";
        const E0 = eigene(),
          neu = [
            ...E0.filter((f, i) => f.an !== null && vorher.fz[i].an === null),
            ...Z.leute.filter((f, i) => f.an !== null && vorher.leute[i].an === null)
          ].map(f => kf(f.nr).name),
          i = E.grund.findIndex((g, j) => g && g.nr !== undefined && !g.fuss && Z.fz[j].nr < 100),
          zu = E.grund.findIndex((g, j) => g && g.fuss && g.nr !== undefined && !Z.fz[j].grau),
          sperr = E.grund.findIndex((g, j) => g?.ev && !E.e[j] && !Z.fz[j].grau),
          frei = E.geraeumt[0],
          w = E.grund.findIndex((g, j) => g === "wohin" && !Z.fz[j].grau),
          halte = [
            ...E0.map((f, i) => (f.via || []).length < (vorher.fz[i].via || []).length && [kf(f.nr), vorher.fz[i].via[0]]),
            ...Z.leute.map((p, i) => (p.h || 0) > (vorher.leute[i].h || 0) && [kf(p.nr), kf(p.nr).via[p.h - 1]])
          ].filter(Boolean),
          vergessen = E0.find((f, i) => f.an === null && f.via?.length && E.e[i] && F.koerper(S, f)[0].seg[0] === f.zu);
        const wie = [...Z.leute].find(q => q.an === null);
        // Beim gewählten Fahrzeug bleiben, bis es am Ziel ist; dann sind zuerst die Leute dran
        const bleibt = [...Z.fz, ...Z.leute].find(q => q.nr === wahl)?.an === null;
        if (!bleibt) wahl = (wie || (i >= 0 && Z.fz[i]) || (w >= 0 && Z.fz[w]) || E0.find(f => f.an === null) || { nr: wahl }).nr;
        if (frei) {
          stand = `${Ev.EREIGNIS[S.teile[frei.k].ev.art].satz}. Die Strasse ist frei.`;
          h.sage(stand, "gut");
        } else if (i >= 0) {
          const g = E.grund[i].nr < 200 ? kf(E.grund[i].nr).name : "das graue Auto";
          const vor = E.grund[i].vor;
          stand = vor ? `${kf(Z.fz[i].nr).name} lässt ${g} zuerst fahren.` : `Hup! Hier ist es zu eng für ${kf(Z.fz[i].nr).name} und ${g}.`;
          h.sage(stand, vor ? "" : "nein");
        } else if (w >= 0) {
          stand = `${kf(Z.fz[w].nr).name} steht an einer Abzweigung. Wohin?`;
          h.sage(stand);
        } else if (zu >= 0) {
          stand = `${kf(Z.fz[zu].nr).name} wartet, bis ${kf(E.grund[zu].nr).name} drüben ist.`;
          h.sage(stand);
        } else if (sperr >= 0 && !halte.length && !neu.length) {
          const k = E.grund[sperr].ev;
          stand = `${kf(Z.fz[sperr].nr).name} wartet: ${Ev.EREIGNIS[S.teile[k].ev.art].n}.`;
          h.sage(stand);
        } else if (halte.length && !neu.length) {
          stand = halte
            .map(([x, k]) =>
              x.was?.[k] === "e"
                ? `${x.name} war beim Einsatz.`
                : `${x.name} ${{ h: "holt etwas ab", b: "hat geliefert" }[x.was?.[k]] || "war"} ${ortVon(k, x) ? `bei «${ortVon(k, x)}»` : "am Halt"}.`
            )
            .join(" ");
          h.sage(stand, "gut");
        } else if (vergessen && !neu.length) {
          stand = `${kf(vergessen.nr).name} ist am Ziel, war aber noch nicht am Halt.`;
          h.sage(stand, "nein");
        } else if (neu.length) {
          const los = [...Z.leute, ...E0].filter(f => f.nach === undefined && stehtVorher(vorher, f.nr)?.nach !== undefined);
          stand =
            `${neu.join(" und ")} ${neu.length > 1 ? "sind" : "ist"} am Ziel.` +
            los.map(f => ` ${kf(f.nr).name} ${WARE[Anl.ware(kf(stehtVorher(vorher, f.nr).nach))]}.`).join("");
          h.sage(stand, "gut");
        }
        if (an) {
          zeige();
          hin();
        }
        stand = "";
      }
    );
  }
  const stehtVorher = (V, nr) => [...V.fz, ...V.leute].find(q => q.nr === nr);
  function hin(nah) {
    // Karte nachschieben, wenn wer gewählt ist, am Rand oder ausserhalb liegt. Zu Fuss näher heran, damit man die Schritte sieht.
    const f = v(),
      p = pn(),
      o = f || p;
    if (!o || o.an !== null) return;
    const k = f ? F.koerper(S, f)[0] : (([x, y]) => ({ x, y }))(G.punkt(S.n, G.LEUTE[p.art].breit, p.x, p.y)),
      [a, b] = W.schirm(k.x, 0, k.y),
      d = W.d,
      g = feldPx(),
      [u, w] = p ? [Math.min(230, W.w * 0.62, W.h * 0.62), 600] : [74, 170],
      d1 = nah && g < u ? (d * g) / u : nah && g > w ? (d * g) / 120 : d,
      r = p ? 70 : 50;
    if (d === d1 && a > r && b > r && a < W.w - r && b < W.h - r - 10) return;
    hin.a && W.anim.delete(hin.a);
    const x = W.x,
      z = W.z,
      still = ruhig();
    hin.a = W.bewege(still ? 1 : 380, s => {
      W.d = d + (d1 - d) * s;
      W.x = x + (k.x - x) * s;
      W.z = z + (k.y - z) * s;
    });
  }
  const flotteLeer = () => {
    $("#schilder").hidden = false;
    B.leeren();
    M.leeren();
    marken.clear();
    $("#marken").replaceChildren();
  };
  let sucht = null;
  // Rechnet in kleinen Schritten, damit die Seite nicht stockt
  function rechne(V, text, danach) {
    if (sucht) return;
    const nun = S;
    h.sage(text);
    $("#fahr").inert = true;
    const weiter = () => {
      if (S !== nun) {
        sucht = null;
        $("#fahr").inert = false;
        return;
      }
      const t = performance.now();
      let q;
      do q = V.next();
      while (!q.done && performance.now() - t < 40);
      if (!q.done) return (sucht = setTimeout(weiter, 0));
      sucht = null;
      $("#fahr").inert = false;
      danach(q.value);
    };
    sucht = setTimeout(weiter, 30);
  }
  function raeume() {
    alt = [];
    laeuft = offen = false;
    waehlt = "";
    start = art = ziele = soll = null;
    delete S.hin;
    K = G.gehnetz(S);
    S.leute = [];
    flotteLeer();
  }
  function verteilen() {
    if (sucht) return;
    if (S.mix && alle().length) {
      const s = gezaehlt();
      raeume();
      S.fz = [];
      return stelleAuf(s);
    }
    raeume();
    rechne(F.verteile(S, zahl, Math.random), "Einen Moment, alle werden verteilt …", () => {
      S.leute = G.verteileLeute(S, K, zahlP, Math.random);
      for (const a of Ev.fehlt(S)) {
        const y = S.fz.length < 8 && Ev.raeumer(S, a);
        if (y) S.fz.push(y);
      }
      wahl = alle()[0]?.nr ?? 0;
      geaendert();
      if (!alle().length) h.sage("Noch kein Weg lang genug. Baue weiter.", "nein");
      else if (S.fz.length < zahl || S.leute.length < zahlP)
        h.sage(`Hier hat es Platz für ${S.fz.length} Fahrzeuge und ${S.leute.length} zu Fuss.`);
    });
  }
  // Hinüber: zwei Gruppen an den beiden Enden, alle wollen auf die andere Seite
  function hinueber() {
    if (sucht) return;
    raeume();
    const soll = Math.max(2, zahl);
    rechne(F.hinueber(S, soll, Math.random), "Einen Moment, beide Seiten stellen sich auf …", () => {
      if (S.fz.length) S.hin = true;
      wahl = alle()[0]?.nr ?? 0;
      geaendert();
      if (!S.fz.length) h.sage("Das geht nicht auf. Baue Platz zum Ausweichen.", "nein");
      else if (S.fz.length < soll) h.sage(`Hier kommen ${S.fz.length} aneinander vorbei.`);
      else h.sage("Alle wollen auf die andere Seite. Wer steht vorne?");
    });
  }
  function loesbar() {
    if (sucht) return;
    sicher = "";
    const fall = JSON.stringify([
        S.teile,
        ...alle().map(x => [x.nr, x.art, x.von, x.zu, x.via, x.start, x.ab, x.nach]),
        S.anl,
        ...Object.values(S.teile).map(p => [p.ev, p.stop])
      ]),
      klar = beweis?.fall === fall && mitZiel().every(x => x.frist && !verspaetung(x, beweis.best.an.get(x.nr), beweis.best.hz.get(x.nr)));
    const zeig = best => {
      if (best) beweis = { fall, best };
      const mit = alle().some(x => x.frist);
      probe = !best
        ? {
            text: Ev.fehlt(S).length
              ? `Es fehlt noch: ${Ev.fehlt(S)
                  .map(a => FAHRZEUGE[a].n)
                  .join(", ")}.`
              : "Kein Weg gefunden. Baue Platz zum Ausweichen.",
            wie: "nein"
          }
        : best.spaet
          ? { best, text: `${min(best.spaet)} zu spät. Zeiten anpassen?`, wie: "nein" }
          : {
              best,
              text:
                `Es geht auf: Alle sind ${mit ? "pünktlich" : "in " + min(best.t)} am Ziel.` +
                (S.fz.some(F.bleibt) ? " Die Wege des Kontrollschiffs sind nicht mitgerechnet." : ""),
              wie: "gut"
            };
      zeige();
    };
    if (klar) zeig({ ...beweis.best, spaet: 0 });
    else rechne(pruefe(S, K, Math.random), "Einen Moment, ich probiere es aus …", zeig);
  }
  function fahrzeugHin(k) {
    const n = F.neuesFahrzeug(S, art, start, k);
    if (!n || !F.platzFrei(S, n)) return false;
    S.fz.push(n);
    if (gibt !== null && !F.bleibt(n)) n.nach = gibt;
    wahl = n.nr;
    start = art = ziele = null;
    delete S.hin;
    geaendert();
    return true;
  }
  // Das Kontrollschiff hat kein Ziel, es schaut nur zu Beginn in eine Richtung: zur Schleuse
  function kontrolleHin() {
    const weit = k => Math.min(...Anl.schleusen(S).map(s => Math.hypot(...hoch3(k).map((x, i) => x - hoch3(s)[i])))),
      L = [...ziele.keys()].sort((a, b) => weit(a) - weit(b)),
      vorher = S.anl;
    S.anl = 1;
    if (L.some(fahrzeugHin)) return h.sage("Es bedient die Schleusen: Fahrt damit neben eine Schleuse und wechselt das Wasser.", "gut");
    if (!vorher) delete S.anl;
    start = art = ziele = null;
    zeige();
    h.sage("Hier hat es für das Kontrollschiff keinen Platz.", "nein");
  }
  function tippe(q, r, x, y) {
    if (fahre.zu || sucht) return;
    const k = R.key(q, r);
    if (waehlt) {
      if (!ziele.has(k)) return h.sage(warumNicht(k), "nein");
      if (waehlt === "linie") {
        linie.push(k);
        return sucheAus("linie");
      }
      const o = kf(wahl),
        w = waehlt,
        da = o.via || [];
      if (w === "umladen") {
        gibt = o.nr;
        waehlt = "";
        art = ziele = null;
        start = k;
        return zeige();
      }
      if (w === "holen") {
        holt = k;
        sucheAus("bringen");
        if (!ziele.size) h.sage("Von dort geht es auf diesem Weg nirgends mehr hin.", "nein");
        return;
      }
      if (w === "bringen") {
        if (!setzeHalte(o, [...da, holt, k])) return h.sage("So hat es am Start keinen Platz.", "nein");
        const y = kf(wahl);
        y.was = { ...y.was, [holt]: "h", [k]: "b" };
        h.sichere();
        zeige();
        return h.sage(`${y.name} holt und bringt. Soll es bis zu einer Zeit da sein?`, "gut");
      }
      if (!(w === "ziel" ? setzeHalte(o, da, k) : setzeHalte(o, [...da, k]))) return h.sage("So hat es am Start keinen Platz.", "nein");
      if (w === "halt" && da.length + 1 < HALTE) sucheAus("halt");
      return;
    }
    if (soll) return;
    if (ziele) {
      if (!ziele.has(k)) return h.sage("Dorthin führt kein Weg.", "nein");
      if (G.LEUTE[art]) {
        const p = G.neuePerson(K, S.leute, art, start, k);
        if (!p) return h.sage("Dorthin führt kein Weg.", "nein");
        S.leute.push(p);
        if (gibt !== null) p.nach = gibt;
        wahl = p.nr;
        start = art = ziele = null;
        return geaendert();
      }
      if (!fahrzeugHin(k)) h.sage("Am Start hat es dafür keinen Platz.", "nein");
      return;
    }
    let best = null;
    if (!start)
      S.fz.forEach((f, i) => {
        if (Z.fz[i].an !== null) return;
        for (const b of F.koerper(S, Z.fz[i])) {
          const d = Math.hypot(b.x - x, b.y - y) - b.l / 2;
          if (d < 22 && (!best || d < best[0])) best = [d, f.nr];
        }
      });
    if (!start)
      for (const p of Z.leute)
        if (p.an === null) {
          const [a, b] = G.punkt(S.n, G.LEUTE[p.art].breit, p.x, p.y),
            d = Math.hypot(a - x, b - y) - 14;
          if (d < 8 && (!best || d < best[0])) best = [d, p.nr];
        }
    if (laeuft) {
      const f = v(),
        A = f && f.an === null && F.abzweigung(S, f),
        b = A && A.wahl.find(c => F.nachbar(S, A.k, c) === k);
      if (best && best[1] !== wahl) return nimm(best[1]);
      if (A && b !== undefined && b !== false) return biege(b);
      return;
    }
    if (best && best[1] !== wahl) {
      wahl = best[1];
      return zeige();
    }
    if (!S.teile[k]) return;
    if (offen) return h.sage("Tippe zuerst auf «Fertig».");
    if (S.fz.length >= 8 && S.leute.length >= 6) return h.sage("Mehr haben nicht Platz. Nimm zuerst jemanden weg.", "nein");
    start = k;
    art = ziele = null;
    zeige();
  }
  let zuletzt = "";
  const fuer = (X = S) => X.n + JSON.stringify([X.teile, X.fz, X.leute, X.anl, X.grau, X.mix]);
  return {
    schieb: () => {
      schieb();
      if (an) pfeile();
    },
    tippe,
    fahre: () => laeuft && !$("#fahr").inert && fahre(),
    taste,
    // spielen: gleich losfahren oder weiterspielen. Liefert, ob gespielt wird
    oeffne(spielen) {
      an = true;
      S = h.S();
      S.fz ||= [];
      S.leute ||= [];
      const neu = fuer();
      if (neu !== zuletzt || !Z) {
        laeuft = false;
        pruefeAlle();
        wahl = alle()[0]?.nr ?? 0;
        flotteNeu();
      } else {
        flotteDazu();
        lageZeigen();
      }
      start = art = ziele = probe = soll = gibt = null;
      offen = false;
      sicher = waehlt = stand = "";
      if (spielen && mitZiel().length) {
        pause ? weiterspielen() : losfahren();
        return true;
      }
      zeige();
      return false;
    },
    // Im Baumodus: wo alle stehen, solange das Spiel wartet. Auf der Strecke nur, bis sich etwas verschiebt
    zeigePause() {
      if (!pause || an) return;
      const { A, Z: Z0 } = pause;
      B.leeren();
      M.leeren();
      if (A.form === "strecke" && JSON.stringify(Object.keys(A.teile).sort()) !== JSON.stringify(Object.keys(h.S().teile).sort())) return;
      A.fz.forEach((x, i) => {
        if (Z0.fz[i].an !== null) return;
        B.dazu(x);
        B.stelle(A, x.nr, F.koerper(A, Z0.fz[i]));
      });
      A.leute.forEach((x, i) => {
        if (Z0.leute[i].an !== null) return;
        M.dazu(x);
        M.stelle(A.n, x.nr, Z0.leute[i]);
      });
      W.neu();
    },
    wartet: () => (pause ? uhr(pause.Z.t) : ""),
    vergiss() {
      pause = null;
      $("#uhr").textContent = "";
    },
    // Ein anderes Gerät hat gebaut
    frisch() {
      if (!an || laeuft) return;
      if (start && !S.teile[start]) start = art = ziele = gibt = null;
      if (!kf(wahl)) {
        wahl = alle()[0]?.nr ?? 0;
        offen = false;
        waehlt = "";
        if (!start) ziele = null;
      }
      pruefeAlle();
      probe = null;
      flotteNeu();
      if (waehlt) sucheAus(waehlt);
      else zeige();
    },
    laeuft: () => an && laeuft,
    rechnet: () => !!sucht || !!fahre.zu,
    bewegt: () => !!fahre.zu,
    schliesse() {
      an = false;
      aus();
      clearTimeout(sucht);
      sucht = null;
      $("#fahr").inert = false;
      if (laeuft) {
        if (!fertig()) pause = { A: S, Z, wahl, alt, ideal, verloren: new Set() };
        laeuft = false; // auf der Fassung für diese Fahrt wird nicht weitergebaut
        S = h.S();
        Z = null;
      }
      $("#uhr").textContent = pause ? uhr(pause.Z.t) : "";
      zuletzt = S ? fuer() : "";
      flotteLeer();
      W.neu();
    },
    get Z() {
      return Z;
    },
    get ziele() {
      return ziele;
    },
    get wahl() {
      return wahl;
    },
    set wahl(n) {
      wahl = n;
      zeige();
    },
    zeige,
    losfahren,
    F,
    G,
    schritt,
    get K() {
      return K;
    }
  };
}
