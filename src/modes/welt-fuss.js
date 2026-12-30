/* Leute zu Fuss in der Kachel- und der Wabenwelt (ab 25.12.2026): Bedienung und Zeichnung. Regeln: src/engine/welt-fuss.js.
   Jede Runde: Person wählen, mit den Pfeiltasten ihre Schritte machen, dann «Los!» (Enter). Die Fahrzeuge fahren von selbst.
   Verkehrsdienst (ab 30.12.2026): Wd.lotse = { zebra: k }. Er steht auf der Strasse, der Verkehr hält vor diesem Zebrastreifen.
   S_ = Brücke zu welt.js oder waben.js: E, Wd, S, anim, finished, round, svg, dirty, go, netz (Mehrspieler: Wer steuert wen?) */
import * as P from "../engine/welt-fuss.js";
import { el, txt, shape, INK, C } from "../draw/pen.js";
import { zeichneFigur } from "../draw/fuss.js";
import { esc, fmt, ding, honk, tick } from "../ui.js";
import { macheFuss3D } from "./welt-fuss-3d.js";

const FARBEN = ["#a777ff", "#41c46a", "#e7b416", "#e754b8", "#2aa7b8", "#b5651d"],
  /* o, u = nach oben, unten; Q E Y C: schräg in der Wabenwelt */
  TASTEN = { ArrowRight: 0, ArrowLeft: 1, ArrowDown: "u", ArrowUp: "o", " ": P.WARTEN, q: 3, e: 4, y: 5, c: 2 },
  KNOPF = {
    0: ["▶", "nach rechts"],
    1: ["◀", "nach links"],
    2: ["↘", "nach rechts unten"],
    3: ["↖", "nach links oben"],
    4: ["↗", "nach rechts oben"],
    5: ["↙", "nach links unten"],
    o: ["▲", "nach oben"],
    u: ["▼", "nach unten"],
    [P.WARTEN]: ["Ⅱ", "einen Schritt warten"],
    z: ["↶", "Schritt zurück"]
  };

/* in der Ansicht POV gelten die Pfeile vom Blick der Person aus */
const AUGE = {
  0: ["▶", "einen Schritt nach rechts"],
  1: ["◀", "einen Schritt nach links"],
  2: ["↘", "schräg rechts zurück"],
  3: ["↖", "schräg links vorwärts"],
  4: ["↗", "schräg rechts vorwärts"],
  5: ["↙", "schräg links zurück"],
  o: ["▲", "vorwärts"],
  u: ["▼", "rückwärts"]
};

/* Trottoirs: kommen unter die Strassen, damit der Strassenrand sichtbar bleibt */
export function zeichneTrottoirs(g, K) {
  const pfad = f => {
    let d = "";
    K.art.forEach((a, k) => {
      if (!f(a)) return;
      const [x, y] = K.mm(...k.split(",").map(Number));
      d += K.hex
        ? `M${(x - 5).toFixed(1)} ${(y - 2.89).toFixed(1)}l5 -2.89l5 2.89v5.78l-5 2.89l-5 -2.89z`
        : `M${x - 5} ${y - 5}h10v10h-10z`;
    });
    return d;
  };
  [
    [a => a === -1, "#f3efe6"],
    [a => a === -3, "#ffd9c9"]
  ].forEach(([f, fill]) => el("path", { d: pfad(f), fill, stroke: "#cfc8b8", "stroke-width": 0.35, "pointer-events": "none" }, g));
}
/* Zebrastreifen und Hindernisse: über die Strassen */
export function zeichneZebras(g0, K) {
  const g = el("g", { "pointer-events": "none" }, g0),
    lage = (z, q) =>
      `translate(${(z.m[0] + z.n[0] * q).toFixed(1)} ${(z.m[1] + z.n[1] * q).toFixed(1)}) rotate(${((Math.atan2(z.u[1], z.u[0]) * 180) / Math.PI).toFixed(1)})`;
  K.zebra.forEach(z => {
    const a = el("g", { transform: lage(z, 0) }, g),
      n = Math.floor((2 * z.h - 2) / 9),
      von = (-(n - 1) * 9) / 2;
    for (let k = 0; k < n; k++)
      el(
        "rect",
        { x: -z.l + 1.5, y: von + k * 9 - 2.9, width: 2 * z.l - 3, height: 5.8, fill: "#ffd23a", stroke: "#8a6d00", "stroke-width": 0.5 },
        a
      );
  });
  K.hindernis.forEach(z => {
    const t = (K.BAND / 3) * (z.breit === 2 ? 2 : 1),
      a = el("g", { transform: lage(z, z.h + K.LO + K.BAND - t / 2) }, g),
      S = { stroke: INK, "stroke-width": 0.9 };
    if (z.art === "abfall")
      [-9, 0, 9].forEach((x, k) =>
        el("circle", { cx: x, cy: k % 2 ? 1 : -1, r: 4.6, fill: ["#8d99a6", "#a9b4bf", "#7c8894"][k], ...S }, a)
      );
    else if (z.art === "velo") {
      [-7, 7].forEach(x => el("ellipse", { cx: x, cy: 0, rx: 5, ry: 1.6, fill: "#555", ...S }, a));
      el("path", { d: "M-7 0H7M4 -4V4", ...S, "stroke-width": 1.8 }, a);
    } else if (z.art === "tisch") {
      el("rect", { x: -12, y: -t / 2 + 1, width: 24, height: t - 2, rx: 3, fill: "#d9a566", ...S }, a);
      [-7, 7].forEach(x => el("circle", { cx: x, cy: 0, r: 2.6, fill: "#fff", ...S }, a));
    } else shape(a, "rectangle", [-13.5, -t / 2 + 1, 27, t - 2], C.org, { sw: 0.9 });
  });
}
/* Verkehrsdienst von oben: steht mitten auf der Strasse vor dem Zebrastreifen z, Arme ausgebreitet, auf beiden Seiten eine Haltelinie */
export function zeichneDienst(g0, z) {
  const w = (Math.atan2(z.u[1], z.u[0]) * 180) / Math.PI,
    g = el("g", { class: "lotse", transform: `translate(${z.m[0].toFixed(1)} ${z.m[1].toFixed(1)}) rotate(${w.toFixed(1)})` }, g0),
    S = { stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round", "stroke-linecap": "round" };
  [-1, 1].forEach(q =>
    el(
      "path",
      { d: `M${q * (z.l + 14)} ${2 - z.h}V${z.h - 2}`, stroke: "#d22", "stroke-width": 3.4, "stroke-dasharray": "6 4", "stroke-linecap": "round" },
      g
    )
  );
  const a = el("g", { transform: `translate(${z.l + 5} 0) scale(1.15)` }, g);
  el("path", { d: "M0 -4L2 -13M0 4L2 13", stroke: INK, "stroke-width": 5, "stroke-linecap": "round" }, a);
  el("path", { d: "M0 -4L2 -12M0 4L2 12", stroke: "#ffe11a", "stroke-width": 3, "stroke-linecap": "round" }, a);
  [-13.5, 13.5].forEach(y => el("circle", { cx: 2.2, cy: y, r: 2.1, fill: "#fff", ...S, "stroke-width": 0.9 }, a));
  el("ellipse", { cx: 0, cy: 0, rx: 4.6, ry: 7.4, fill: "#ffe11a", ...S }, a);
  el("path", { d: "M-3.4 -4.6V4.6", stroke: "#fff", "stroke-width": 1.8 }, a);
  el("circle", { cx: 0.8, cy: 0, r: 4.2, fill: "#1f3a63", ...S }, a);
  el("path", { d: "M3.4 -3.2A4.2 4.2 0 0 1 3.4 3.2L5.6 2.4V-2.4Z", fill: INK }, a);
  txt(g0, z.m[0] + z.u[0] * (z.l + 5), z.m[1] + z.u[1] * (z.l + 5) + 24, "Halt", { size: 9.5, halo: 3, fill: "#b11" });
}

export function makeFuss(S_) {
  let K = null,
    F = [],
    plan = [],
    R = null /* Vorschau dieser Runde mit allen Plänen */,
    wahl = 0,
    los = false /* Taste muss nach einem Personenwechsel zuerst losgelassen werden */,
    gleiten = null /* Wiederholung: von diesem Stand her gleiten */,
    neigung = 1 /* Waben: letzte Seitwärtsrichtung, für ▲ und ▼ */,
    gZ = null,
    gF = null,
    gO = null,
    figuren = [],
    winkel = [],
    D3 = null; /* 3D, POV, Cockpit: erst anlegen, wenn eine Karte da ist */
  const tippen = matchMedia("(pointer: coarse)").matches,
    an = () => !!K,
    kopie = () => F.map(f => ({ ...f })),
    rechne = () => (R = P.runde(K, F, plan)),
    leer = () => (plan = K.L.map(() => [])),
    darf = () => an() && !S_.anim && !S_.finished,
    rest = i => K.L[i].schritte - R.braucht[i],
    da = i => F[i].an != null,
    meine = i => !S_.netz || S_.netz.eigen(i),
    allein = () => !S_.netz || S_.netz.modus === "solo",
    /* nächste Person dieses Geräts, die noch unterwegs ist */
    naechste = () => F.findIndex((q, i) => q.an == null && meine(i)),
    melde = i => S_.netz && S_.netz.sende(i, plan[i].slice()),
    ort = (i, q) => K.mitte(i, q.x, q.y),
    amZiel = i => {
      const h = K.L[i].halte,
        e = R.ende[i],
        z = h[h.length - 1];
      return e.h === h.length - 1 && e.x === z[0] && e.y === z[1];
    };

  /* ---------- Bedienfeld über der Steuerleiste ---------- */
  const feld = document.createElement("div");
  feld.className = "wfpad";
  feld.hidden = true;
  document.getElementById("dock").prepend(feld);
  /* Leute dort, wo in den anderen Welten die Fahrzeuge sind */
  const leute = document.createElement("div");
  leute.className = "wfleute";
  leute.id = "wfleute";
  leute.hidden = true;
  document.getElementById("dchips").before(leute);
  const tastenfeld = () =>
    (feld.innerHTML = `<div class="wftasten${K.hex ? " hex" : ""}">${(!K.hex
      ? [1, "o", "u", 0, P.WARTEN, "z"]
      : D3 && D3.auge
        ? [3, "o", 4, P.WARTEN, 5, "u", 2, "z"]
        : [3, 4, P.WARTEN, "z", 1, 0, 5, 2]
    )
      .map(r => {
        const [zeichen, text] = (D3 && D3.auge && AUGE[r]) || KNOPF[r];
        return `<button type="button" data-r="${r}" aria-label="${text}">${zeichen}</button>`;
      })
      .join("")}</div><button type="button" class="wfdienst" id="wfdienst" aria-pressed="false" hidden>👮 <span>Verkehrsdienst</span></button><p class="wfnote" id="wfnote" role="status"></p>`);
  const note = (t, art) => {
    const n = document.getElementById("wfnote");
    n.textContent = t;
    n.className = "wfnote" + (art ? " " + art : "");
  };
  const hinweis = () => {
    if (wahl < 0 || da(wahl)) {
      const offen = F.some(q => q.an == null);
      return note(
        !offen
          ? "Alle zu Fuss sind da."
          : !S_.netz.laeuft
            ? S_.netz.modus === "host"
              ? "Teilt zuerst die Leute zu, dann «Spiel starten»."
              : "Gleich geht es los. Die Spielleitung teilt gerade zu."
            : K.L.some((f, i) => meine(i))
              ? "Deine Leute sind da. Schaut, dass auch die anderen durchkommen."
              : "Die Leute zu Fuss steuern andere. Sprecht euch ab, wer zuerst geht."
      );
    }
    const f = K.L[wahl],
      r = rest(wahl);
    if (R.gemacht[wahl] < plan[wahl].length && R.halt[wahl] >= 0)
      return note(
        `${(K.L[R.halt[wahl]] || { name: "Jemand" }).name} ist ${f.name} jetzt im Weg. Mit ↶ zurück und neu gehen, oder absprechen.`,
        "warn"
      );
    note(
      r === f.schritte
        ? `${f.name} zum Fähnchen steuern (${f.orte[R.ende[wahl].h]}): ${f.schritte} Schritte pro Runde, mit den ${tippen ? "Pfeilen. Ⅱ heisst warten" : "Pfeiltasten. Leertaste heisst warten"}.`
        : r
          ? `${f.name}: noch ${r} ${r === 1 ? "Schritt" : "Schritte"} in dieser Runde.`
          : allein()
            ? `${f.name} ist bereit. Wenn alle bereit sind: «Los!».`
            : `${f.name} ist bereit. Dann «${S_.netz.modus === "host" ? "Los!" : "Bereit?"}».`
    );
  };

  const pruefe = (i, p) =>
    (Array.isArray(p) ? p : []).filter(r => r === P.WARTEN || (Number.isInteger(r) && K.RICHT[r])).slice(0, K.L[i].schritte);
  /* nach dem Lesen der Welt, vor dem Zeichnen */
  function lade() {
    const W = S_.Wd;
    K = W.fuss && !W.errors.length ? P.vorbereiten(W, S_.E) : null;
    if (K && K.fehler.length) {
      W.errors.push(...K.fehler);
      K = null;
    }
    feld.hidden = leute.hidden = !K;
    document.body.classList.toggle("zufuss", !!K);
    if (!K) {
      if (D3) D3.zeige();
      return;
    }
    tastenfeld();
    F = P.neu(K);
    leer();
    wahl = naechste();
    gleiten = null;
    rechne();
    winkel = K.L.map(() => 0);
    K.L.forEach((f, i) => (winkel[i] = (drei().anfang(i) * 180) / Math.PI));
    if (K.n) hinweis();
    drei().neu();
  }
  const drei = () =>
    D3 ||
    (D3 = macheFuss3D({
      S_,
      get K() {
        return K;
      },
      get F() {
        return F;
      },
      get R() {
        return R;
      },
      get wahl() {
        return wahl;
      },
      farbe: i => FARBEN[i % 6],
      lagen,
      /* Richtung, in die jemand schaut (Bogenmass) */
      blick: i => (winkel[i] * Math.PI) / 180,
      blicke: (i, w) => (winkel[i] = (w * 180) / Math.PI),
      tippZebra(x, y) {
        const k = zebraBei(x, y);
        if (k >= 0 && dienst() >= 0) stelle(k);
      },
      waehle: i => darf() && waehle(i),
      neuesFeld() {
        tastenfeld();
        zeige();
      },
      karteWieder: () => folge()
    }));
  /* neue Karte: Fähnchen und Figuren vor die Ebene «vor» */
  function ebenen(vor) {
    gF = null;
    if (!K) return;
    [gZ, gF, gO] = [0, 1, 2].map(() => {
      const g = el("g", { "pointer-events": "none" });
      vor.parentNode.insertBefore(g, vor);
      return g;
    });
    figuren = K.L.map((f, i) => {
      const g = el("g", {}, gF);
      return { g, fig: zeichneFigur(el("g", { transform: `scale(${K.hex && f.breit > 1 ? 0.44 : 0.5})` }, g), f, FARBEN[i % 6]) };
    });
    faehnchen();
  }
  const weg = () => [gZ, gF, gO].forEach(g => g && g.remove());
  /* Fähnchen an allen Orten, die jemand noch besuchen muss */
  function faehnchen() {
    if (!gF) return;
    gZ.innerHTML = "";
    K.L.forEach((f, i) =>
      f.halte.forEach((z, k) => {
        if (da(i) || k < F[i].h) return;
        const [x, y] = K.mitte(i, ...z),
          b = f.breit * 5 - 1,
          c = FARBEN[i % 6];
        el(
          "rect",
          { x: x - b, y: y - b, width: 2 * b, height: 2 * b, rx: 2, fill: c, "fill-opacity": 0.35, stroke: c, "stroke-width": 1.4 },
          gZ
        );
        el("path", { d: `M${x - 2} ${y + 4}v-13l9 3.5l-9 3.5`, fill: c, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, gZ);
        if (f.halte.length > 1) txt(gZ, x + 10, y + 4, String(k + 1), { size: 8, halo: 2 });
      })
    );
  }
  /* Graues Auto, das in dieser Runde auf dem Zebrastreifen steht oder darüber fährt */
  const grauAuf = k => {
    const z = P.zebraZone(K, k).zone;
    return (S_.Wd.traffic || []).some((v, i) => {
      const st = S_.NST[i],
        sp = S_.NP.sp[i] || 0;
      if (!st || !S_.E.npcActive(st)) return false;
      for (let q = 0; q <= sp + 1e-6; q += 0.25) if (S_.E.touch(S_.E.bodyAt(v, st.s + q), z)) return true;
      return false;
    });
  };
  /* ---------- Verkehrsdienst ---------- */
  const dienst = () => (S_.Wd.lotse && K.zebra[S_.Wd.lotse.zebra] ? S_.Wd.lotse.zebra : -1);
  /* Sperre für die Fahrzeuge: etwas länger als der Zebrastreifen, damit sie vor dem Verkehrsdienst halten.
     Steht schon eines so nah, gilt nur der Zebrastreifen */
  const dienstZone = () => {
    const k = dienst();
    if (k < 0) return [];
    const b = P.zebraZone(K, k),
      lang = P.zebraZone(K, k, 13),
      nah = (S_.Wd.traffic || []).some((v, i) => {
        const st = S_.NST[i];
        return st && S_.E.npcActive(st) && S_.E.touch(S_.E.bodyAt(v, st.s), lang.zone);
      });
    return [nah ? b : lang];
  };
  /* k = Zebrastreifen oder null. Wer nach der Änderung einem Auto vor die Räder liefe, plant neu */
  function setzeDienst(k) {
    if (!darf()) return;
    S_.Wd.lotse = k == null || !K.zebra[k] ? null : { zebra: k };
    S_.refreshNpc();
    plan.forEach((p, i) => {
      const s = R.spur[i].find(q => q.k >= 0 && grauAuf(q.k));
      if (!s || da(i)) return;
      let n = 0;
      while (n < p.length && !P.runde(K, F, plan.map((q, j) => (j === i ? p.slice(0, n + 1) : q))).spur[i].some(q => q.k === s.k)) n++;
      plan[i] = p.slice(0, n);
      if (allein() || S_.netz.modus === "host") melde(i);
    });
    rechne();
  }
  const darfDienst = () => an() && K.zebra.length && (S_.Wd.traffic || []).length && (!S_.netz || S_.netz.dienst());
  function stelle(k) {
    if (!darf() || !darfDienst()) return;
    const weg = k === dienst(),
      l = weg ? null : { zebra: k };
    if (S_.netz) S_.netz.lotse(l);
    if (!S_.netz || S_.netz.modus !== "player") S_.setLotse(l);
    zeige();
    tick();
    note(
      weg
        ? "Der Verkehrsdienst geht von der Strasse. Der Verkehr fährt wieder."
        : "Der Verkehrsdienst steht vor dem Zebrastreifen und hält den Verkehr an. Einen anderen Zebrastreifen antippen: Er geht dorthin."
    );
  }
  const zebraBei = (x, y) =>
    K.zebra.findIndex((z, k) => {
      const [l, q] = K.lokal(k, [x, y]);
      return Math.abs(l) < z.l + 8 && Math.abs(q) < z.h;
    });
  /* Zebrastreifen, der am nächsten bei der gewählten Person liegt */
  const naechstesZebra = () => {
    const i = wahl < 0 ? 0 : wahl,
      [x, y] = ort(i, R.ende[i]),
      d = K.zebra.map(z => Math.hypot(z.m[0] - x, z.m[1] - y));
    return d.indexOf(Math.min(...d));
  };
  /* ▲ und ▼: im Quadratraster gerade, auf Waben schräg dorthin, wo der Weg länger weitergeht */
  function richtung(i, p, r) {
    if (!K.hex) return r === "o" ? 3 : 2;
    const weit = k => {
        let n = 0;
        while (n < 6 && K.passt(i, p.x + K.RICHT[k][0] * (n + 1), p.y + K.RICHT[k][1] * (n + 1))) n++;
        return n;
      },
      [re, li] = r === "o" ? [4, 3] : [2, 5],
      a = weit(re),
      b = weit(li);
    return a === b ? (neigung > 0 ? re : li) : a > b ? re : li;
  }
  function druecke(r) {
    if (!darf() || wahl < 0 || da(wahl) || !meine(wahl)) return;
    const i = wahl,
      f = K.L[i],
      p = R.ende[i];
    if (r === "z") {
      plan[i].pop();
      rechne();
      melde(i);
      tick();
      return zeige();
    }
    if (R.da[i] || amZiel(i)) return note(`${f.name} kommt in dieser Runde an.`);
    if (!rest(i)) return note(`${f.name} hat in dieser Runde alle ${f.schritte} Schritte gemacht. Weiter mit «Los!».`, "warn");
    r = D3.relativ(i, r);
    if (r === "o" || r === "u") r = richtung(i, p, r);
    if (r !== P.WARTEN) {
      neigung = r % 2 ? -1 : 1;
      if (r === 2 || r === 4) neigung = 1;
      const s = P.schritt(K, i, p.x, p.y, r);
      if (!s)
        return note(
          f.breit > 1 ? `Hier geht es nicht durch: ${f.name} ist 2 Felder breit.` : "Hier ist kein Trottoir und kein Zebrastreifen.",
          "warn"
        );
      if (s.k >= 0) {
        if (grauAuf(s.k)) {
          honk();
          return note(
            `Halt, ein Auto ist schon zu nah! ${f.name} wartet am Zebrastreifen. Wer am Rand wartet, wird bald durchgelassen, oder der Verkehrsdienst 👮 hält den Verkehr an.`,
            "bad"
          );
        }
        if (s.kosten > rest(i))
          return note(
            `Über den Zebrastreifen geht man in einem Zug: ${f.name} braucht dafür ${s.kosten} Schritte und hat noch ${rest(i)}. ${f.name} wartet am Rand und geht in der nächsten Runde hinüber.`,
            "warn"
          );
      }
    }
    plan[i].push(r);
    rechne();
    if (R.gemacht[i] < plan[i].length) {
      /* jemand ist im Weg */
      const j = R.halt[i];
      plan[i].pop();
      rechne();
      if (j >= 0) {
        honk();
        note(
          f.breit + K.L[j].breit > 3
            ? `${f.name} und ${K.L[j].name} kommen hier nicht aneinander vorbei: Zusammen sind sie 4 Felder breit, das Trottoir hat 3. Jemand muss zur Seite, in einen Hauseingang (rosa) oder über einen Zebrastreifen.`
            : `${K.L[j].name} ist im Weg. Daneben vorbei oder warten.`,
          "bad"
        );
      }
      return zeige(true);
    }
    melde(i);
    if (D3.gegangen(i, r)) los = true;
    /* alle Schritte gemacht oder am Ziel: nächste Person */
    if (!rest(i) || amZiel(i)) {
      const n = K.L.findIndex((q, j) => !da(j) && meine(j) && !amZiel(j) && !plan[j].length);
      if (n >= 0) {
        wahl = n;
        los = true;
      }
    }
    zeige();
  }

  /* ---------- Eingabe ---------- */
  document.addEventListener("keydown", ev => {
    if (!an() || ev.ctrlKey || ev.metaKey || ev.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((ev.target || {}).tagName || "")) return;
    if (/(^| )(bauen|fussbau)( |$)/.test(document.body.className)) return;
    const r = TASTEN[ev.key];
    if (r != null && (K.hex || !/^[a-z]$/.test(ev.key))) {
      ev.preventDefault();
      if (ev.repeat && los) return;
      los = false;
      druecke(r);
    } else if (ev.key === "Backspace") {
      ev.preventDefault();
      druecke("z");
    } else if (ev.key === "Enter" && !ev.repeat) {
      ev.preventDefault();
      if (darf()) S_.go();
    } else if (ev.key === "v") stelle(naechstesZebra());
    else if (ev.key >= "1" && ev.key <= String(K.n)) waehle(+ev.key - 1);
  });
  const waehle = i => {
    if (!an() || da(i)) return;
    if (!meine(i))
      return S_.netz.laeuft && note(`${K.L[i].name} wird von ${S_.netz.wer(i).replace(/^Spielleitung$/, "der Spielleitung")} gesteuert.`);
    wahl = i;
    zeige();
  };
  const wert = b => (/\d/.test(b.dataset.r) ? +b.dataset.r : b.dataset.r);
  let halten = 0;
  const stopp = () => clearInterval(halten);
  feld.addEventListener("pointerdown", ev => {
    const b = ev.target.closest("[data-r]");
    if (!b) return;
    ev.preventDefault();
    const r = wert(b);
    stopp();
    los = false;
    druecke(r);
    let n = 0;
    halten = setInterval(() => ++n > 2 && !los && druecke(r), 130);
  });
  ["pointerup", "pointercancel", "blur"].forEach(e => window.addEventListener(e, stopp));
  feld.addEventListener("contextmenu", ev => ev.preventDefault());
  feld.addEventListener("click", ev => {
    const b = ev.target.closest("[data-r]");
    if (ev.target.closest("#wfdienst")) stelle(dienst() >= 0 ? dienst() : naechstesZebra());
    else if (b && !ev.detail) druecke(wert(b));
    if (ev.detail && document.activeElement && feld.contains(document.activeElement)) document.activeElement.blur();
  });
  leute.addEventListener("click", ev => {
    const p = ev.target.closest("[data-p]");
    if (p) waehle(+p.dataset.p);
    if (ev.detail && document.activeElement && leute.contains(document.activeElement)) document.activeElement.blur();
  });
  S_.svg.addEventListener("pointerdown", ev => {
    if (!darf() || document.body.classList.contains("bauen")) return;
    const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(S_.svg.getScreenCTM().inverse()),
      d = K.L.map((f, i) => {
        const [x, y] = ort(i, F[i]);
        return da(i) ? 1e9 : Math.hypot(p.x - x, p.y - y);
      }),
      i = d.indexOf(Math.min(...d));
    if (d[i] < 14) return waehle(i);
    /* Zebrastreifen angetippt: Verkehrsdienst dorthin */
    tippZ = zebraBei(p.x, p.y);
    tippO = [ev.clientX, ev.clientY];
  });
  let tippZ = -1,
    tippO = [0, 0];
  S_.svg.addEventListener("pointerup", ev => {
    const k = tippZ;
    tippZ = -1;
    if (k >= 0 && dienst() >= 0 && Math.hypot(ev.clientX - tippO[0], ev.clientY - tippO[1]) < 10) stelle(k);
  });

  /* ---------- Anzeige ---------- */
  function zeige(meldungBleibt) {
    if (!an()) return;
    /* Mehrspieler: Zuteilung geändert, gestartet oder angekommen */
    if (wahl < 0 || da(wahl) || !meine(wahl)) {
      const n = naechste();
      if (n !== wahl || !allein()) meldungBleibt = false;
      wahl = n;
    }
    feld.classList.toggle("zuschauen", !allein() && !K.L.some((f, i) => meine(i)));
    const db = document.getElementById("wfdienst");
    db.hidden = !darfDienst();
    db.setAttribute("aria-pressed", String(dienst() >= 0));
    db.title = dienst() >= 0 ? "Verkehrsdienst von der Strasse nehmen" : "Verkehrsdienst zum nächsten Zebrastreifen schicken: Der Verkehr hält an";
    const zeit = S_.Wd.start + S_.round;
    document.getElementById("wfleute").innerHTML = K.L.map((f, i) => {
      const spaet = f.bis != null && (da(i) ? F[i].an > f.bis : zeit >= f.bis),
        n = f.orte.length;
      return `<button type="button" class="wfp${da(i) ? " da" : ""}" data-p="${i}" aria-pressed="${i === wahl && !da(i)}" style="--pc:${FARBEN[i % 6]}"><b>${esc(f.name)}</b><span class="${spaet ? "spaet" : ""}">${
        da(i)
          ? `${spaet ? "zu spät" : "✓ da"} ${fmt(F[i].an)}`
          : `${n > 1 ? F[i].h + 1 + "/" + n + " " : ""}${esc(f.orte[F[i].h])}${f.bis != null ? (n > 1 ? " · " : " bis ") + fmt(f.bis) : ""}`
      }</span>${allein() || !S_.netz.laeuft ? "" : `<span class="wfwer">${meine(i) ? (S_.netz.modus === "host" ? "ihr" : "du") : esc(S_.netz.wer(i))}</span>`}<i>${da(i) ? "" : "●".repeat(R.braucht[i]) + "○".repeat(rest(i))}</i></button>`;
    }).join("");
    if (!meldungBleibt) hinweis();
    folge();
    faehnchen();
    if (D3) D3.zeige();
    S_.dirty = true;
  }
  /* Kartenausschnitt nachführen, wenn die gesteuerte Figur sonst aus dem Bild ginge (Handy) */
  function folge() {
    const m = document.getElementById("mapwrap"),
      M = S_.svg.getScreenCTM();
    if (!M || wahl < 0 || (m.scrollWidth <= m.clientWidth + 1 && m.scrollHeight <= m.clientHeight + 1)) return;
    const r = m.getBoundingClientRect(),
      p = new DOMPoint(...ort(wahl, R.ende[wahl])).matrixTransform(M),
      x = p.x - r.left,
      y = p.y - r.top,
      rand = Math.min(80, r.width / 4, r.height / 4);
    if (x < rand || x > r.width - rand || y < rand || y > r.height - rand)
      m.scrollTo({ left: m.scrollLeft + x - r.width / 2, top: m.scrollTop + y - r.height / 2, behavior: "smooth" });
  }
  /* Blick zum Takt t (Grad): Die Figur dreht sich erst, während sie den ersten Schritt in die neue Richtung macht, nicht schon vorher */
  const grad = s => {
      const a = K.mitte(0, s.x0, s.y0),
        b = K.mitte(0, s.x, s.y);
      return (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
    },
    blickBei = (i, t) => {
      const l = R.spur[i],
        n = l.findLastIndex(s => s.t <= t);
      if (n < 0) return winkel[i];
      const s = l[n],
        von = n ? grad(l[n - 1]) : winkel[i],
        u = Math.min(1, (t - s.t) / (0.75 * s.d));
      let d = grad(s) - von;
      d -= Math.round(d / 360) * 360;
      return von + d * u * u * (3 - 2 * u);
    };
  /* Wo stehen alle gerade? planZeit: Stand in der geplanten Runde zu dieser Zeit (POV) */
  function lagen(now, planZeit) {
    const A = S_.anim,
      geht = !!(A && A.sp),
      u = A && A.dur ? Math.min(1, (now - A.t0) / A.dur) : 1,
      t = geht ? u * A.tEnd * P.TAKTE : planZeit;
    return K.L.map((f, i) => {
      const fort = da(i) && !(gleiten && !gleiten[i].an),
        letzter = R.spur[i][R.spur[i].length - 1],
        drin = geht && R.da[i] && letzter && t >= letzter.t + letzter.d;
      if (fort || drin) return { weg: true };
      const [x0, y0] = ort(i, F[i]);
      let p = t != null ? P.lage(K, F, R.spur, i, t) : { x: x0, y: y0, dx: 0, dy: 0 };
      if (gleiten && A && !geht) {
        const [vx, vy] = ort(i, gleiten[i]);
        p = { x: vx + (x0 - vx) * u, y: vy + (y0 - vy) * u, dx: x0 - vx, dy: y0 - vy, geht: true };
      }
      if (gleiten && p.geht) winkel[i] = (Math.atan2(p.dy, p.dx) * 180) / Math.PI;
      return { ...p, winkel: t != null ? blickBei(i, t) : winkel[i] };
    });
  }
  function render(now) {
    if (!an() || !gF) return;
    gO.innerHTML = "";
    if (dienst() >= 0) zeichneDienst(gO, K.zebra[dienst()]);
    const A = S_.anim,
      zeit = now / 90,
      wo = lagen(now);
    K.L.forEach((f, i) => {
      const { g, fig } = figuren[i],
        p = wo[i],
        col = FARBEN[i % 6];
      g.style.display = p.weg ? "none" : "";
      if (p.weg) return;
      const { x, y } = p,
        b = f.breit * 5 - 0.8;
      g.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${p.winkel.toFixed(0)})`);
      fig.schritt(p.geht ? Math.sin(zeit) : 0);
      if (!A && !S_.finished) {
        /* geplanter Weg dieser Runde */
        const [ex, ey] = ort(i, R.ende[i]);
        if (R.spur[i].length) {
          el(
            "polyline",
            {
              points: [[x, y], ...R.spur[i].map(s => ort(i, s))].join(" "),
              fill: "none",
              stroke: col,
              "stroke-width": 2,
              "stroke-dasharray": "1 3.5",
              "stroke-linecap": "round"
            },
            gO
          );
          el(
            "rect",
            { x: ex - b, y: ey - b, width: 2 * b, height: 2 * b, rx: 3, fill: col, "fill-opacity": 0.45, stroke: col, "stroke-width": 1.6 },
            gO
          );
        }
        if (i === wahl) el("circle", { cx: ex, cy: ey, r: f.breit * 6 + 3, fill: "none", stroke: col, "stroke-width": 1.8 }, gO);
      }
      const w = f.name.length * 5 + 8,
        oben = y - f.breit * 6 - 6;
      el("rect", { x: x - w / 2, y: oben - 9, width: w, height: 11, rx: 5.5, fill: "#fff", stroke: col, "stroke-width": 1.2 }, gO);
      txt(gO, x, oben - 0.4, f.name, { size: 9.5 });
    });
  }
  return {
    lade,
    ebenen,
    weg,
    render,
    zeige,
    an,
    /* für die Karte: "trottoir" unter die Strassen, "zebra" darüber */
    karte: (g, teil) => K && (teil === "zebra" ? zeichneZebras : zeichneTrottoirs)(g, K),
    fertig: () => !an() || P.fertig(F),
    stand: () => (an() ? { F: kopie(), wfPlan: plan.map(p => p.slice()), wfDienst: S_.Wd.lotse || null } : {}),
    /* Mehrspieler */
    rollen: () =>
      an()
        ? K.L.map((f, i) => ({
            key: "fuss" + i,
            label: `<span class="chip" style="background:${FARBEN[i % 6]}"></span> 🚶 ${esc(f.name)} · ${esc(f.ort)}`
          }))
        : [],
    angekommen: i => !an() || !F[i] || da(i),
    plaene: () => (an() ? plan.map(p => p.slice()) : null),
    allePlaene(p) {
      if (!an()) return;
      plan = K.L.map((q, i) => pruefe(i, p[i]));
      rechne();
    },
    /* Schritte von einem anderen Gerät (nur bei der Spielleitung) */
    fern(i, p) {
      if (!darf() || !K.L[i] || da(i)) return;
      plan[i] = pruefe(i, p);
      rechne();
      zeige(true);
      melde(i);
    },
    /* behalten: gleiche Runde, die eigenen Schritte sind neuer als der Stand der Spielleitung */
    setze(f, von, behalten) {
      if (!an() || !f.F) return;
      gleiten = von ? kopie() : null;
      F = f.F.map(q => ({ ...q }));
      S_.Wd.lotse = f.wfDienst || null;
      const alt = plan;
      plan = K.L.map((q, i) => ((f.wfPlan || [])[i] || []).slice());
      if (behalten)
        plan.forEach((p, i) => {
          if (da(i) || !meine(i) || p.join() === alt[i].join()) return;
          plan[i] = alt[i];
          melde(i);
        });
      rechne();
      if (wahl < 0 || da(wahl)) wahl = naechste();
      zeige();
    },
    /* Sperren für die Fahrzeuge in dieser Runde: benützte Zebrastreifen */
    sperren: () => (an() ? R.zebras.map(k => P.zebraZone(K, k)) : []),
    /* davor hält der graue Verkehr */
    wartend: () => (an() ? P.wartend(K, F).map(k => P.zebraZone(K, k)).concat(dienstZone()) : []),
    setzeDienst: l => setzeDienst(l ? l.zebra : null),
    kannDienst: () => an() && K.zebra.length > 0,
    geht: () => an() && R.spur.some(s => s.length),
    werAuf(k) {
      const i = K.L.findIndex(
        (f, j) => !da(j) && (K.zebras(j, F[j].x, F[j].y).includes(k) || R.spur[j].some(s => K.zebras(j, s.x, s.y).includes(k)))
      );
      return i >= 0 ? K.L[i].name : "jemand";
    },
    /* Runde ist gelungen. Liefert Meldungen */
    weiter(zeit) {
      if (!an()) return [];
      const msgs = [],
        vorher = F;
      gleiten = null;
      D3.runde();
      R.spur.forEach((l, i) => l.length && (winkel[i] = blickBei(i, 1e9)));
      F = P.danach(K, F, R, zeit);
      R.da.forEach((d, i) => {
        const f = K.L[i];
        for (let k = vorher[i].h; k < F[i].h; k++) msgs.push(`${f.name}: ${f.orte[k]} erledigt.`);
        if (!d) return;
        ding();
        msgs.push(`${f.name} ist da: ${f.ort}${f.bis != null ? (zeit <= f.bis ? ", rechtzeitig." : ", aber zu spät.") : "."}`);
      });
      leer();
      wahl = naechste();
      los = true;
      rechne();
      zeige();
      return msgs;
    },
    ankunft: () => (an() ? K.L.map((f, i) => ({ name: f.name, du: F[i].an, wunsch: f.bis })) : []),
    puenktlich: () => (an() ? K.L.map((f, i) => da(i) && (f.bis == null || F[i].an <= f.bis)) : [])
  };
}
