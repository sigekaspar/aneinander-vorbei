/* «Engstellen» (Test, 25.12.2026): Aneinander vorbei mit Minutenpunkten und freier Streckenwahl, an einem Gerät gemeinsam.
   Regeln: src/engine/engstelle.js. Auf dem Bildschirm steht nur: Karte, eine Frage, die Fahrzeuge mit ihrem Ziel.
   Das Spiel zeigt Punkte (wo ist die Front nach jeder Minute), rechnet aber nicht vor, ob eine Abmachung aufgeht. */
import * as E from "../engine/welt.js";
import * as G from "../engine/engstelle.js";
import { ENGSTELLEN, TAFELN, aufgabe } from "../levels/engstellen.js";
import * as H from "./welt-hilfen.js";
import { makeKarte } from "./welt-karte.js";
import { makeStrassenBild } from "./welt-strassen.js";
import { makePlan, makePlatz, pruneTrees } from "./platzplan.js";
import { drawStadt } from "../draw/stadt.js";
import { lookImage, ortLookOf } from "../draw/look.js";
import { PCOL, pen, place as penPlace, tree as penTree, clockSvg } from "../draw/pen.js";
import { homeHref, esc, fmtDigi, ding, fanfare, honk, uff, tick, uiAudio } from "../ui.js";

const MIN_MS = 750 /* so lange dauert eine Spielminute */,
  SPEICHER = "av-engstellen2";
const farbe = i => PCOL[i % PCOL.length];

/* Karte einmal zeichnen. Liefert die Ebenen für Fahrzeuge und Markierungen */
function zeichneKarte(svg, W) {
  const hash = (x, y, k) => {
    let h = (x * 73856093) ^ (y * 19349663) ^ (k * 83492791);
    h = (h ^ (h >>> 13)) * 1274126177;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const platz = makePlatz(),
    nichts = () => {},
    tree = (g, x, y, kind, s) => penTree(g, x, y, s || 1, kind === 1 ? 1 : 0);
  pen(svg);
  H.readColors();
  const gemeinsam = { ...E, ...H, E, C: H.C, T: H.T, HT: H.HT ?? H.T / 2, el: H.el, ROADC: H.ROADC ?? "#eeeeee", hash, tree };
  const { drawRoad } = makeStrassenBild(gemeinsam);
  const S_ = {
    ...gemeinsam,
    drawRoad,
    svg,
    Wd: W,
    platz,
    inOrt: (x, y) => platz.near(x, y, 12, ["ort"]),
    makePlan,
    pruneTrees,
    drawStadt,
    lookImage,
    ortLookOf,
    drawPlace: (g, kind, x, y, up) => penPlace(g, kind, x, y, up),
    pcol: farbe,
    CK_PL: [],
    CK_TR: [],
    bahnSicht: { drawRailStatic: nichts, drawTunnels: nichts, lotSlots: () => [] },
    say: nichts,
    drawErr: nichts,
    startDrag: nichts
  };
  makeKarte(S_).buildMap();
  return { gVeh: S_.gVeh, gPlan: S_.gPlan, gFx: S_.gFx, gHit: S_.gHit, VB: S_.VB };
}

/* Tempo auf jede Strassenkachel malen: so lässt es sich auf dem Boden genauso legen */
function tempoZahlen(g, W) {
  Object.values(W.tiles).forEach(t => {
    if (t.type !== "strasse") return;
    const v = E.limit(t),
      cx = t.x * E.TILE + E.TILE / 2,
      cy = t.y * E.TILE + E.TILE / 2;
    H.el(
      "text",
      {
        x: cx,
        y: cy + 8,
        "text-anchor": "middle",
        "font-size": 23,
        "font-weight": 700,
        fill: v >= 80 ? "#1f7a45" : v >= 50 ? "#6b6b6b" : "#c2362b",
        opacity: 0.5
      },
      g
    ).textContent = v;
  });
  /* Orte: Name gross, bei Orten links und rechts der Strasse gedreht */
  Object.values(W.places).forEach(p => {
    const d = E.DIR[p.side] || [0, 1],
      x = p.x * E.TILE + E.TILE / 2 + d[0] * 60,
      y = p.y * E.TILE + E.TILE / 2 + d[1] * 60;
    H.el(
      "text",
      {
        x,
        y: y + 6,
        "text-anchor": "middle",
        class: "hand",
        "font-size": 20,
        "font-weight": 700,
        fill: "#1d1d1d",
        stroke: "#ffe9a8",
        "stroke-width": 7,
        "paint-order": "stroke",
        transform: d[0] ? `rotate(${d[0] * 90} ${x} ${y})` : ""
      },
      g
    ).textContent = p.name;
  });
  TAFELN.forEach(([x, y, n]) => {
    H.el(
      "text",
      {
        x: x * E.TILE,
        y: y * E.TILE + 6,
        "text-anchor": "middle",
        class: "hand",
        "font-size": 23,
        fill: "#1d1d1d",
        stroke: "#fff",
        "stroke-width": 5,
        "paint-order": "stroke"
      },
      g
    ).textContent = n;
  });
}

export function start(root, opts = {}) {
  let lvl = 0,
    K,
    W,
    Z,
    ebenen,
    gTempo,
    phase = "start" /* start | fahrt | halt | frage | ende */,
    frage = null,
    wahl = null /* { ...w } aus frage.wahl oder { weg: { v, zurueck, … }, wer } */,
    offen = null /* Fahrzeug, dessen andere Strecken in der Frage gezeigt werden */,
    fokus = 0 /* Fahrzeug, das gerade geplant wird */,
    neben = null /* zweites Fahrzeug mit Punkten, zum Vergleichen */,
    lauf = null /* laufende Minute: { von, stau } */,
    zeit0 = 0,
    schuetteln = 0,
    haltBitte = false,
    letzte = "",
    startwahl = [],
    laeuft = 0;
  const merk = (() => {
    try {
      return JSON.parse(localStorage.getItem(SPEICHER) || "{}") || {};
    } catch (e) {
      return {};
    }
  })();
  document.body.classList.add("engst");
  root.innerHTML = `<header class="bar">${opts.allein ? "" : `<a class="back" href="${homeHref()}">← Start</a>`}<h1>Engstellen</h1><nav class="enlv" id="enlv" aria-label="Aufgabe wählen"></nav><div class="clockbox"><span id="enuhr"></span><b id="enzeit" class="digi">07:30</b></div></header>
  <div class="enflaeche"><div class="mapbox"><div class="mapwrap box enmap" id="enmap"></div></div>
  <section class="box enfrage" id="enfrage" aria-live="polite"></section>
  <div class="enfz" id="enfz"></div></div>
  <details class="box enregel"><summary>So zählt ihr mit den Punkten</summary>
    <p>Ein Punkt ist <b>eine Minute</b>. Beim Punkt 3 steht die Nase des Fahrzeugs in drei Minuten. Gleiche Zahlen heissen gleiche Zeit: Wo sich zwei gleiche Zahlen in einer Gasse oder auf einer Brücke treffen, wird es eng.</p>
    <p>Die kleinen Striche sind Felder. <b>Ein Feld ist 3 cm.</b> Bei Tempo 30 fährt man 3 Felder pro Minute, bei 80 sind es 8. Es gilt immer das tiefste Tempo unter dem ganzen Stück, das man in dieser Minute fährt.</p>
    <p>Überholt wird nicht. Rückwärts schafft ein Auto 3 Felder pro Minute, Lastwagen und Kleinbus 2, Velo und Traktor 1.</p></details>`;
  const $ = id => document.getElementById(id),
    face = clockSvg(19);
  $("enuhr").appendChild(face);
  const svg = document.createElementNS(H.NS, "svg");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Karte");
  $("enmap").appendChild(svg);

  const fz = i => W.vehicles[i],
    person = i => fz(i).person,
    weg = (i, v = Z.fz[i].v) => K.wege[i][v],
    da = i => Z.fz[i].an != null,
    min = m => (m === 1 ? "1 Minute" : m + " Minuten"),
    chip = i => `<span class="enchip" style="--pc:${farbe(i)}"></span>`,
    name = i => `<b class="enname">${chip(i)}${esc(person(i))}</b>`,
    was = i => `${esc(fz(i).label)} bis ${fz(i).t.max * 10} km/h, nach ${esc(fz(i).to)} bis ${E.fmtTime(fz(i).deadline)}`;

  function lade(k, behalten) {
    if (!behalten) startwahl = [];
    lvl = k;
    K = G.vorbereiten(aufgabe(k));
    W = K.W;
    Z = G.neu(K);
    Z.fz.forEach((f, i) => (f.v = startwahl[i] || 0));
    phase = "start";
    frage = wahl = lauf = offen = neben = null;
    fokus = 0;
    haltBitte = false;
    letzte = "";
    H.VCACHE.clear();
    svg.innerHTML = "";
    ebenen = zeichneKarte(svg, W);
    gTempo = H.el("g", { "pointer-events": "none" });
    ebenen.gPlan.parentNode.insertBefore(gTempo, ebenen.gPlan);
    tempoZahlen(gTempo, W);
    zeige();
    schau([fokus]);
  }

  /* ---------- Orte in Worten ---------- */
  const wem = n => n.replace(/^(obere|untere) /, "$1n ");
  function ort(i, v, s) {
    const w = weg(i, v),
      b = K.koerper(i, v, s),
      T = E.TILE,
      t = E.tileAt(W, Math.floor(b.cx / T), Math.floor(b.cy / T));
    if (t && t.bay) return `in der Ausweichstelle der ${wem(K.namen[t.x + "," + t.y])}`;
    for (const sg of w.segs) {
      if (sg.s0 == null || sg.s0 < s - 0.5 || sg.goal) continue;
      if (sg.s0 > s + 8) break;
      const n = K.namen[sg.tile.x + "," + sg.tile.y];
      if (n) return `vor der ${wem(n)}`;
      if (sg.tile.arms.length > 2) return "vor der Kreuzung";
    }
    return "beim nächsten freien Platz";
  }

  /* ---------- Ablauf ---------- */
  function stelle(q) {
    if (q.art === "muss") {
      const w = q.wahl[0];
      G.abmachen(K, Z, w, q.art);
      letzte = `${person(w.auf)} ist schon in der Engstelle. ${person(w.wer)} muss ${ort(w.wer, Z.fz[w.wer].v, w.s)} warten.`;
      tick();
      zeige();
      return false;
    }
    if (q.art === "fest" || !q.wahl.length) {
      letzte = q.art === "fest" ? "Alle stehen still." : `${person(q.i)} und ${person(q.j)} kommen nicht aneinander vorbei.`;
      if (q.i != null) {
        fokus = q.i;
        neben = q.j;
      } else
        fokus = Math.max(
          0,
          Z.fz.findIndex(f => f.an == null)
        );
      uff();
      phase = "halt";
      zeige();
      schau([fokus]);
      return true;
    }
    frage = q;
    wahl = offen = null;
    phase = "frage";
    if (q.art === "stau") {
      schuetteln = performance.now();
      uff();
    } else honk();
    zeige();
    schau([q.i, q.j], q.wahl);
    return true;
  }
  function wegSatz(i, o) {
    return o.zurueck != null
      ? `${person(i)} fährt ${min(o.minuten)} zurück und dann über ${weg(i, o.v).name}.`
      : `${person(i)} fährt über ${weg(i, o.v).name}.`;
  }
  function abgemacht() {
    if (!wahl) return;
    if (wahl.weg) {
      if (frage.art === "stau") Z.staus++;
      G.wechseln(K, Z, wahl.wer, wahl.weg);
      letzte = wegSatz(wahl.wer, wahl.weg);
    } else {
      const w = wahl;
      G.abmachen(K, Z, w, frage.art);
      letzte = w.zurueck
        ? `${person(w.wer)} fährt rückwärts und lässt ${person(w.auf)} durch.`
        : `${person(w.wer)} wartet ${ort(w.wer, Z.fz[w.wer].v, w.s)}, bis ${person(w.auf)} vorbei ist.`;
    }
    ding();
    weiter();
  }
  function weiter() {
    frage = wahl = lauf = offen = null;
    haltBitte = false;
    phase = "fahrt";
    zeige();
  }
  /* zwischen zwei Minuten: Ende, Stau, Halt oder Frage? Sonst die nächste Minute */
  function naechste(now) {
    const l = lauf;
    lauf = null;
    if (l && l.an) {
      ding();
      zeige();
    }
    if (G.fertig(Z)) return ende();
    if (l && l.stau && stelle(G.frage(K, Z, l.stau))) return;
    if (haltBitte) {
      haltBitte = false;
      phase = "halt";
      if (da(fokus)) fokus = Z.fz.findIndex(f => f.an == null);
      zeige();
      schau([fokus]);
      return;
    }
    for (let n = 0; n < 6; n++) {
      const q = G.frage(K, Z, null);
      if (!q) break;
      if (stelle(q)) return;
    }
    const an = Z.fz.filter(f => f.an != null).length,
      r = G.minute(K, Z);
    lauf = { von: r.von, stau: r.stau, an: Z.fz.filter(f => f.an != null).length > an };
    zeit0 = now;
  }
  function takt(now) {
    if (!document.body.contains(svg)) return;
    laeuft = requestAnimationFrame(takt);
    if (phase === "fahrt" && (!lauf || now - zeit0 >= MIN_MS)) naechste(now);
    if (phase === "fahrt") uhr();
    zeichne(now);
  }
  function sterne() {
    const alle = W.vehicles.every((v, i) => G.puenktlich(K, Z, i)),
      w = G.verloren(K, Z);
    return { alle, w, n: 1 + (alle ? 1 : 0) + (alle && w <= ENGSTELLEN[lvl].beste + 1 ? 1 : 0) };
  }
  function ende() {
    phase = "ende";
    const s = sterne();
    merk[lvl] = Math.max(merk[lvl] || 0, s.n);
    try {
      localStorage.setItem(SPEICHER, JSON.stringify(merk));
    } catch (e) {
      /* kein Speicher */
    }
    fanfare();
    zeige();
  }

  /* ---------- Anzeige ---------- */
  function uhr() {
    const m = W.start + Math.max(0, Z.t - (lauf ? 1 : 0));
    $("enzeit").textContent = fmtDigi(m);
    if (face.setTime) face.setTime(m);
  }
  /* Streckenknöpfe für ein Fahrzeug. basis = Nummer des ersten Knopfs in der Frage */
  const strecken = (i, an) =>
    G.auswege(K, Z, i)
      .map(
        o =>
          `<button type="button" class="enopt weg" data-v="${o.v}" data-i="${i}" aria-pressed="${an(o)}" style="--pc:${farbe(i)}"><span class="ennr">🛣</span><span>${esc(weg(i, o.v).name)} <small>${
            o.zurueck != null ? `zuerst ${min(o.minuten)} zurück, ` : ""
          }${weg(i, o.v).ziel - (o.zurueck ?? Z.fz[i].s)} Felder bis zum Ziel</small></span></button>`
      )
      .join("");
  function plan() {
    const i = fokus,
      f = Z.fz[i],
      zuletzt = f.dann ?? f.v;
    return `<div class="enseite"><p>${name(i)} <small>${was(i)}</small></p>${strecken(i, o => o.v === zuletzt)}${
      phase === "halt"
        ? `<button type="button" class="enopt" data-a="stop" aria-pressed="${f.halt}" style="--pc:${farbe(i)}"><span class="ennr">✋</span><span>${f.halt ? "steht hier, bis ihr es wieder losschickt" : "hier anhalten"}</span></button>`
        : ""
    }</div>`;
  }
  const knopf = (w, k) => {
    const hier = !w.zurueck && w.s === Z.fz[w.wer].s;
    return `<button type="button" class="enopt" data-w="${k}" aria-pressed="${wahl === w}" style="--pc:${farbe(w.wer)}"><span class="ennr">${k + 1}</span><span>${
      w.zurueck
        ? `fährt zurück <small>${min(w.minuten)} rückwärts, dann warten</small>`
        : `wartet ${hier ? "gleich hier, " : ""}${ort(w.wer, Z.fz[w.wer].v, w.s)}`
    }</span></button>`;
  };
  function zeige() {
    $("enlv").innerHTML = ENGSTELLEN.map(
      (L, k) =>
        `<button type="button" class="small${k === lvl ? " on" : ""}" data-l="${k}" title="${esc(L.name)}" aria-label="Aufgabe ${k + 1}: ${esc(L.name)}"${k === lvl ? ' aria-current="true"' : ""}>${k + 1}${merk[k] ? ` <span class="enst">${"★".repeat(merk[k])}</span>` : ""}</button>`
    ).join("");
    const L = ENGSTELLEN[lvl];
    let html = "";
    if (phase === "start")
      html = `<h2 class="hand">${esc(L.name)}</h2><p>${esc(L.story)} <b>Alle sollen rechtzeitig ankommen und zusammen möglichst wenig Zeit verlieren.</b></p><p class="enklein">Tippt ein Fahrzeug an und wählt seine Strecke. Die letzten zwei angetippten zeigen ihre Minutenpunkte: Gleiche Zahl heisst gleiche Zeit.</p>${plan()}<button type="button" class="go" data-a="los">Alle Strecken gewählt, los!</button>`;
    else if (phase === "fahrt")
      html = `<p class="enfrei"><b>Freie Fahrt.</b> ${esc(letzte)}</p><button type="button" class="small" data-a="halt"${haltBitte ? " disabled" : ""}>✋ Halt, umplanen</button>`;
    else if (phase === "halt")
      html = `<h2 class="hand">Halt!</h2><p>${esc(letzte && /still|nicht aneinander/.test(letzte) ? letzte + " " : "")}Tippt ein Fahrzeug an und ändert, was ihr wollt.</p>${plan()}<button type="button" class="go" data-a="weiter">Weiter!</button> <button type="button" class="small" data-a="neu">Von vorne</button>`;
    else if (phase === "frage") {
      const q = frage,
        seite = i =>
          `<div class="enseite"><p>${name(i)} <small>${was(i)}</small></p>${q.wahl.map((w, k) => (w.wer === i ? knopf(w, k) : "")).join("")}${
            offen === i
              ? strecken(i, o => !!(wahl && wahl.weg && wahl.wer === i && wahl.weg.v === o.v))
              : G.auswege(K, Z, i).length > 1
                ? `<button type="button" class="small" data-o="${i}">🛣 andere Strecke</button>`
                : ""
          }</div>`;
      html = `${
        q.art === "stau"
          ? `<h2 class="hand">Nase an Nase! ${esc(person(q.i))} und ${esc(person(q.j))} stecken fest.</h2><p>Wer fährt zurück?</p>`
          : `<h2 class="hand">${esc(person(q.i))} und ${esc(person(q.j))} kommen sich in die Quere.</h2><p>Zählt die Punkte: Wer wartet, und wo? Oder fährt jemand anders?</p>`
      }<div class="enzwei">${[q.i, q.j].map(seite).join("")}</div><button type="button" class="go" data-a="ok"${wahl ? "" : " disabled"}>Abgemacht, weiter!</button>`;
    } else {
      const s = sterne(),
        besser = s.w < L.beste;
      html = `<h2 class="hand"><span class="enst gross">${"★".repeat(s.n)}${"☆".repeat(3 - s.n)}</span> ${s.n === 3 ? "Perfekt geplant!" : s.alle ? "Alle sind rechtzeitig da." : "Alle sind da, aber nicht alle rechtzeitig."}</h2>
      <p>Zusammen habt ihr <b>${min(s.w)}</b> verloren, mit Warten, Umwegen und langsamem Hinterherfahren. ${besser ? "Das ist besser als die beste bekannte Lösung!" : `Die beste bekannte Lösung verliert <b>${L.beste}</b>.`}${Z.staus ? ` ${Z.staus === 1 ? "Einmal" : Z.staus + "-mal"} standet ihr Nase an Nase.` : ""}</p>
      <button type="button" class="${s.n < 3 || lvl === ENGSTELLEN.length - 1 ? "go" : "small"}" data-a="neu">${s.n < 3 ? "Nochmals, besser" : "Nochmals spielen"}</button> ${lvl < ENGSTELLEN.length - 1 ? `<button type="button" class="${s.n < 3 ? "small" : "go"}" data-a="naechste">Nächste Aufgabe</button>` : ""}`;
    }
    $("enfrage").innerHTML = html;
    $("enfrage").className = "box enfrage " + phase + (frage ? " " + frage.art : "");
    $("enfz").innerHTML = W.vehicles
      .map((v, i) => {
        const f = Z.fz[i],
          gut = da(i) && G.puenktlich(K, Z, i),
          st = da(i)
            ? `${gut ? "✓" : "zu spät:"} ${E.fmtTime(W.start + f.an)}`
            : f.halt
              ? "steht"
              : f.zurueck != null
                ? "fährt zurück"
                : f.warte != null
                  ? `wartet auf ${esc(person(f.auf))}`
                  : "";
        return `<button type="button" class="enkarte${da(i) ? (gut ? " gut" : " spaet") : ""}${punktet(i) ? " an" : ""}" data-f="${i}" style="--pc:${farbe(i)}"><b>${esc(v.person)}</b><span>${esc(v.label)} bis ${v.t.max * 10}</span><span>nach <b>${esc(v.to)}</b> bis <b>${E.fmtTime(v.deadline)}</b></span><span class="enweg">${esc(weg(i, f.dann ?? f.v).name)}</span><em>${st}</em></button>`;
      })
      .join("");
    markieren();
    uhr();
  }
  /* Karte ist auf dem Handy breiter als der Bildschirm: das Wichtige in die Mitte rücken */
  function schau(wer, plaetze = []) {
    const m = $("enmap"),
      k = svg.getBoundingClientRect().width / ebenen.VB.w,
      xs = wer.map(i => K.koerper(i, Z.fz[i].v, Z.fz[i].s).cx).concat(plaetze.map(w => K.koerper(w.wer, Z.fz[w.wer].v, w.s).cx));
    const ys = wer.map(i => K.koerper(i, Z.fz[i].v, Z.fz[i].s).cy).concat(plaetze.map(w => K.koerper(w.wer, Z.fz[w.wer].v, w.s).cy)),
      mitte = a => (Math.min(...a) + Math.max(...a)) / 2;
    m.scrollTo({
      left: (mitte(xs) - ebenen.VB.x) * k - m.clientWidth / 2,
      top: (mitte(ys) - ebenen.VB.y) * k - m.clientHeight / 2,
      behavior: "smooth"
    });
  }

  /* ---------- Karte ---------- */
  const punktet = i =>
    !da(i) &&
    (phase === "frage" ? i === frage.i || i === frage.j : (phase === "start" || phase === "halt") && (i === fokus || i === neben));
  function zeichne(now) {
    const { gVeh, gFx } = ebenen,
      u = lauf && phase === "fahrt" ? Math.min(1, (now - zeit0) / MIN_MS) : 1;
    gVeh.innerHTML = gFx.innerHTML = "";
    W.vehicles.forEach((v, i) => {
      const f = Z.fz[i];
      if (f.an != null && !(lauf && lauf.von[i] < f.s && u < 1)) return;
      const s = lauf ? lauf.von[i] + (f.s - lauf.von[i]) * u : f.s,
        b = E.bodyAt(weg(i).v, s, 0),
        dx = now - schuetteln < 700 && punktet(i) ? Math.sin((now - schuetteln) / 28) * 2.5 : 0;
      if (punktet(i))
        H.el(
          "circle",
          { cx: b.cx, cy: b.cy, r: v.L / 2 + 10 + 3 * Math.sin(now / 200), fill: "none", stroke: farbe(i), "stroke-width": 4 },
          gFx
        );
      H.drawVehicle(gVeh, v, b, 7, { color: farbe(i), dx });
      schild(gFx, b, v, i);
    });
  }
  /* Strecke, Feldstriche, Minutenpunkte und Warteplätze. Nur neu zeichnen, wenn sich etwas ändert, sonst geht ein Tipp verloren */
  function markieren() {
    const { gHit, gPlan } = ebenen;
    gHit.innerHTML = gPlan.innerHTML = "";
    W.vehicles.forEach((v, i) => {
      if (punktet(i)) spur(gPlan, i);
    });
    if (frage)
      frage.wahl.forEach((w, k) => {
        const v = fz(w.wer),
          b = K.koerper(w.wer, Z.fz[w.wer].v, w.s),
          an = wahl === w,
          g = H.el("g", { "data-w": k, class: "enplatz", role: "button", "aria-label": `Platz ${k + 1}` }, gHit);
        H.el(
          "polygon",
          {
            points: b.poly.map(p => p.map(z => z.toFixed(1)).join(",")).join(" "),
            fill: farbe(w.wer),
            "fill-opacity": an ? 0.55 : 0.15,
            stroke: farbe(w.wer),
            "stroke-width": an ? 5 : 3,
            "stroke-dasharray": an ? "none" : "7 5"
          },
          g
        );
        const x = b.cx + b.ay * 34 + (v.L > 100 ? b.ax * -20 : 0),
          y = b.cy - b.ax * 34 + (v.L > 100 ? b.ay * -20 : 0);
        H.el(
          "rect",
          { x: x - 17, y: y - 17, width: 34, height: 34, rx: 8, fill: an ? "#1d1d1d" : "#fff", stroke: farbe(w.wer), "stroke-width": 4 },
          g
        );
        H.el(
          "text",
          { x, y: y + 8, "text-anchor": "middle", "font-size": 22, "font-weight": 700, fill: an ? "#fff" : "#1d1d1d" },
          g
        ).textContent = k + 1;
      });
  }
  /* Punkt k liegt dort, wo die Nase nach k Minuten steht. Kleine Striche: Felder zu 3 cm */
  function spur(g, i) {
    const f = Z.fz[i],
      o =
        wahl && wahl.weg && wahl.wer === i
          ? wahl.weg
          : f.dann != null
            ? { v: f.dann, zurueck: f.zurueck, minuten: Math.ceil((f.s - f.zurueck) / fz(i).t.rv) }
            : null,
      w = weg(i, o ? o.v : f.v),
      von = o && o.zurueck != null ? o.zurueck : f.s,
      dazu = o && o.zurueck != null ? o.minuten : 0,
      platz = wahl && !wahl.weg && wahl.wer === i ? wahl : f.warte != null && !o ? { s: f.warte } : null,
      halt = platz && !platz.zurueck ? Math.max(f.s, platz.s) : null,
      R = w.v.route,
      L = s => E.lane(w.v, E.sample(R, s), 0),
      pts = [];
    for (let q = von; q <= w.ziel + 1e-6; q += 0.25) {
      const p = L(q);
      pts.push(p.x.toFixed(1) + "," + p.y.toFixed(1));
    }
    H.el(
      "polyline",
      { points: pts.join(" "), fill: "none", stroke: farbe(i), "stroke-width": 7, opacity: 0.28, "stroke-linejoin": "round" },
      g
    );
    const strich = (s, l, b) => {
      const p = E.sample(R, s),
        m = L(s);
      H.el(
        "line",
        { x1: m.x + p.ty * l, y1: m.y - p.tx * l, x2: m.x - p.ty * l, y2: m.y + p.tx * l, stroke: farbe(i), "stroke-width": b },
        g
      );
    };
    for (let q = von + 1; q < w.ziel; q++) strich(q, 4, 1.6);
    if (platz && platz.zurueck) return;
    G.punkte(w, von, halt ?? w.ziel).forEach((s, k) => {
      if (!k && !dazu) return;
      const p = E.sample(R, s),
        a = p.hr + 15,
        x = p.x - p.ty * a,
        y = p.y + p.tx * a,
        m = L(s);
      strich(s, 10, 4);
      H.el("line", { x1: m.x, y1: m.y, x2: x, y2: y, stroke: farbe(i), "stroke-width": 1.6 }, g);
      H.el("circle", { cx: x, cy: y, r: 14, fill: farbe(i), stroke: "#1d1d1d", "stroke-width": 1.4 }, g);
      H.el(
        "text",
        {
          x,
          y: y + 6.5,
          "text-anchor": "middle",
          "font-size": 18.5,
          "font-weight": 700,
          fill: "#fff",
          stroke: "#1d1d1d",
          "stroke-width": 3,
          "paint-order": "stroke"
        },
        g
      ).textContent = k + dazu;
    });
  }
  function schild(g, b, v, i) {
    const w = v.person.length * 8.6 + 14,
      y = b.cy - Math.abs(b.ax) * (v.W / 2 + 15) - Math.abs(b.ay) * (v.L / 2 + 14);
    H.el("rect", { x: b.cx - w / 2, y: y - 11, width: w, height: 20, rx: 10, fill: "#fff", stroke: farbe(i), "stroke-width": 2.2 }, g);
    H.el("text", { x: b.cx, y: y + 4.5, "text-anchor": "middle", class: "hand", "font-size": 16, fill: "#1d1d1d" }, g).textContent =
      v.person;
  }

  /* ---------- Bedienung ---------- */
  function antippen(i) {
    if (da(i) || phase === "ende") return;
    if (phase === "frage") {
      if (i === frage.i || i === frage.j) {
        offen = i;
        zeige();
      }
      return;
    }
    if (i !== fokus) neben = fokus;
    fokus = i;
    if (phase === "fahrt") haltBitte = true;
    tick();
    zeige();
    if (phase !== "fahrt") schau([i]);
  }
  function strecke(i, v) {
    const o = G.auswege(K, Z, i).find(q => q.v === v);
    if (!o) return;
    if (phase === "frage") wahl = { weg: o, wer: i };
    else if (phase === "start") Z.fz[i].v = startwahl[i] = v;
    else {
      G.wechseln(K, Z, i, o);
      letzte = wegSatz(i, o);
    }
    tick();
    zeige();
  }
  root.addEventListener("click", e => {
    uiAudio();
    const n = s => e.target.closest(s),
      a = n("[data-a]");
    if (n("[data-l]")) lade(+n("[data-l]").dataset.l);
    else if (n("[data-v]")) strecke(+n("[data-v]").dataset.i, +n("[data-v]").dataset.v);
    else if (n("[data-o]")) {
      offen = +n("[data-o]").dataset.o;
      zeige();
    } else if (n("[data-w]")) {
      wahl = frage && frage.wahl[+n("[data-w]").dataset.w];
      tick();
      zeige();
    } else if (n("[data-f]")) antippen(+n("[data-f]").dataset.f);
    else if (a && !a.disabled) {
      const t = a.dataset.a;
      if (t === "los") {
        startwahl = Z.fz.map(f => f.v);
        letzte = "";
        weiter();
      } else if (t === "weiter") weiter();
      else if (t === "halt") {
        haltBitte = true;
        zeige();
      } else if (t === "stop") {
        const f = Z.fz[fokus];
        f.halt = !f.halt;
        if (f.halt) Object.assign(f, { warte: null, auf: null, zurueck: null, dann: null });
        tick();
        zeige();
      } else if (t === "ok") abgemacht();
      else if (t === "neu") lade(lvl, true);
      else if (t === "naechste") lade(lvl + 1);
    } else if (n("svg") === svg) {
      /* Fahrzeug auf der Karte antippen */
      const r = svg.getBoundingClientRect(),
        k = ebenen.VB.w / r.width,
        x = ebenen.VB.x + (e.clientX - r.left) * k,
        y = ebenen.VB.y + (e.clientY - r.top) * k;
      let best = null;
      W.vehicles.forEach((v, i) => {
        if (da(i)) return;
        const b = K.koerper(i, Z.fz[i].v, Z.fz[i].s),
          d = Math.hypot(b.cx - x, b.cy - y);
        if (d < v.L / 2 + 25 && (!best || d < best.d)) best = { i, d };
      });
      if (best) antippen(best.i);
    }
  });
  lade(0);
  cancelAnimationFrame(laeuft);
  laeuft = requestAnimationFrame(takt);
}
