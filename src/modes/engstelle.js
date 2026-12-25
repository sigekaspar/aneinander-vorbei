/* «Engstellen» (Test, 25.12.2026): Jedes Fahrzeug Minute für Minute selber steuern, an einem Gerät gemeinsam.
   Regeln: src/engine/engstelle.js. Die Uhr läuft nur, wenn jemand «1 Minute» drückt. Vorher ist alles frei wählbar:
   Tempo, Anhalten, Rückwärts, Spur (überholen, ausweichen) und der Weg an der nächsten Kreuzung.
   Das Spiel zeigt, wo alle nach der nächsten Minute stehen. Weiter vorausdenken müssen die Spielenden selbst. */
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
import { homeHref, esc, fmtDigi, ding, fanfare, uff, tick, uiAudio } from "../ui.js";

const MIN_MS = 700 /* so lange dauert eine Spielminute */,
  SPEICHER = "av-engstellen3";
const FARBEN = [...PCOL.slice(0, 6), "#a0693a", "#1f9a94"] /* acht Fahrzeuge, acht Farben */,
  farbe = i => FARBEN[i % FARBEN.length];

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

/* Kühe oder Baustelle auf einer Kachel, mit Uhrzeit. Blass, solange die Kachel frei ist */
function hindernis(g, h, W, zu) {
  const cx = (h.x + 0.5) * E.TILE,
    cy = (h.y + 0.5) * E.TILE,
    q = H.el("g", { opacity: zu ? 1 : 0.4 }, g);
  if (h.was === "Kühe")
    [
      [-34, -10, 1],
      [6, 12, -1],
      [38, -12, 1]
    ].forEach(([x, y, r]) => {
      const k = H.el("g", { transform: `translate(${cx + x} ${cy + y}) scale(${r * 1.15} 1.15)` }, q),
        form = (n, a) => H.el(n, { stroke: "#1d1d1d", "stroke-width": 1.6, fill: "#fff", ...a }, k);
      form("ellipse", { cx: 0, cy: 0, rx: 15, ry: 8.5 });
      form("ellipse", { cx: -4, cy: -2, rx: 5, ry: 4, fill: "#5b3a22", stroke: "none" });
      form("ellipse", { cx: 6, cy: 3, rx: 4, ry: 3, fill: "#5b3a22", stroke: "none" });
      form("ellipse", { cx: 18, cy: 0, rx: 5.5, ry: 4.5, fill: "#f3c9b5" });
      form("path", { d: "M15 -4 l-2 -5 M15 4 l-2 5 M-15 0 q-6 2 -8 7", fill: "none" });
    });
  else
    [-1, 1].forEach(r => {
      const x = cx + r * 48;
      H.el("rect", { x: x - 6, y: cy - 34, width: 12, height: 68, rx: 3, fill: "#fff", stroke: "#1d1d1d", "stroke-width": 1.6 }, q);
      for (let k = 0; k < 4; k++) H.el("rect", { x: x - 5, y: cy - 31 + k * 17, width: 10, height: 9, fill: "#d8352a" }, q);
    });
  const text = `${h.was} ${E.fmtTime(W.start + h.von)} bis ${E.fmtTime(W.start + h.bis)}`,
    b = text.length * 8.2 + 16;
  H.el(
    "rect",
    { x: cx - b / 2, y: cy + 38, width: b, height: 24, rx: 6, fill: zu ? "#ffd23a" : "#fff", stroke: "#1d1d1d", "stroke-width": 1.8 },
    q
  );
  H.el(
    "text",
    { x: cx, y: cy + 55, "text-anchor": "middle", class: "hand", "font-size": 16.5, "font-weight": 700, fill: "#1d1d1d" },
    q
  ).textContent = text;
}

export function start(root, opts = {}) {
  let lvl = 0,
    K,
    W,
    Z,
    ebenen,
    gGrund,
    phase = "plan" /* plan | fahrt | ende */,
    fokus = 0 /* Fahrzeug am Steuer */,
    neben = null /* zuletzt gesteuertes, zeigt zum Vergleich auch seine Punkte */,
    lauf = null /* laufende Minute: { von } */,
    weiter = null /* «bis es eng wird»: Paare, die beim Drücken schon bekannt waren */,
    zeit0 = 0,
    verlauf = [] /* Zustände vor jeder Minute, zum Zurücknehmen */,
    vorschau = null /* Zustand nach der nächsten Minute */,
    meldung = "";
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
  <div class="enfz" id="enfz"></div>
  <section class="box enfrage" id="enfrage" aria-live="polite"></section></div>
  <details class="box enregel"><summary>So wird gefahren</summary>
    <p>Die Uhr steht, bis ihr «1 Minute» drückt. Vorher stellt ihr jedes Fahrzeug ein. Was ihr einstellt, gilt weiter, bis ihr es ändert.</p>
    <p><b>Ein Feld ist 3 cm.</b> Bei Tempo 30 fährt man 3 Felder pro Minute, bei 80 sind es 8. Es gilt immer das tiefste Tempo unter dem ganzen Stück, das man in dieser Minute fährt.</p>
    <p>Ein Punkt auf der Strasse ist <b>eine Minute</b>: Beim Punkt 3 steht die Nase in drei Minuten. Wo sich zwei gleiche Zahlen in einer Gasse treffen, wird es eng.</p>
    <p>Links fahren braucht mindestens Tempo 20 (2 Felder). In einer Gasse geht links nur, wo Platz ist: in der Ausweichstelle oder neben einem Velo.</p>
    <p>Am Computer: Pfeile hoch und runter für das Tempo, Pfeile links und rechts für die Spur, Leertaste für eine Minute, Zahlen für das Fahrzeug, Rücktaste zum Zurücknehmen.</p></details>`;
  const $ = id => document.getElementById(id),
    face = clockSvg(19);
  $("enuhr").appendChild(face);
  const svg = document.createElementNS(H.NS, "svg");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Karte");
  $("enmap").appendChild(svg);

  const fz = i => W.vehicles[i],
    person = i => fz(i).person,
    weg = i => K.wege[i][Z.fz[i].v],
    da = i => Z.fz[i].an != null,
    min = m => (m === 1 ? "1 Minute" : m + " Minuten"),
    grenze = i => G.stab(weg(i), Z.fz[i].s);

  function lade(k) {
    lvl = k;
    K = G.vorbereiten(aufgabe(k));
    W = K.W;
    Z = G.neu(K);
    phase = "plan";
    lauf = weiter = neben = null;
    verlauf = [];
    fokus = 0;
    meldung = "";
    H.VCACHE.clear();
    svg.innerHTML = "";
    ebenen = zeichneKarte(svg, W);
    [ebenen.gVeh, ebenen.gFx, ebenen.gPlan, ebenen.gHit].forEach(q =>
      q.classList.add("beweglich")
    ); /* tools/engstellen-blatt.py druckt die leere Karte */
    const g = H.el("g", { "pointer-events": "none" });
    ebenen.gPlan.parentNode.insertBefore(g, ebenen.gPlan);
    tempoZahlen(g, W);
    gGrund = H.el("g", { "pointer-events": "none" }, g);
    zeige();
    schau();
  }

  /* ---------- Ablauf ---------- */
  const paar = p => Math.min(...p) + "," + Math.max(...p);
  function fahre(viele) {
    if (phase !== "plan") return;
    const w = G.warnung(K, Z, 3);
    weiter = viele ? new Set(w ? w.paare.map(paar) : []) : null;
    phase = "fahrt";
    meldung = "";
    eine(performance.now());
    zeige();
  }
  function eine(now) {
    verlauf.push(G.kopie(Z));
    const brems = Z.brems,
      r = G.minute(K, Z);
    lauf = { von: r.von, d: r.d, bewegt: r.bewegt, brems: Z.brems > brems ? r.paare.filter(p => Z.fz[p[0]].st) : [] };
    zeit0 = now;
  }
  /* Eine Minute ist gefahren: anhalten oder gleich die nächste? */
  function vorbei(now) {
    const l = lauf,
      an = Z.fz.filter(f => f.an === Z.t).length;
    lauf = null;
    if (an) ding();
    if (G.fertig(Z)) return ende();
    if (l.brems.length) {
      uff();
      meldung = l.brems
        .slice(0, 2)
        .map(p => `${person(p[0])} musste wegen ${person(p[1])} anhalten.`)
        .join(" ");
    }
    if (weiter && l.bewegt && !l.brems.length) {
      const w = G.warnung(K, Z, 2);
      if (!w || w.paare.every(p => weiter.has(paar(p)))) return eine(now);
    }
    weiter = null;
    phase = "plan";
    if (da(fokus)) {
      fokus = Z.fz.findIndex(f => f.an == null);
      neben = null;
    }
    zeige();
    schau();
  }
  function zurueck() {
    if (phase === "fahrt" || !verlauf.length) return;
    Z = verlauf.pop();
    phase = "plan";
    meldung = "";
    tick();
    zeige();
    schau();
  }
  function takt(now) {
    if (!document.body.contains(svg)) return;
    requestAnimationFrame(takt);
    if (phase === "fahrt") {
      if (now - zeit0 >= MIN_MS) vorbei(now);
      uhr();
    }
    zeichne(now);
  }
  function sterne() {
    const alle = W.vehicles.every((v, i) => G.puenktlich(K, Z, i)),
      w = G.verloren(K, Z);
    return { alle, w, n: 1 + (alle ? 1 : 0) + (alle && w <= ENGSTELLEN[lvl].beste + 2 ? 1 : 0) };
  }
  function ende() {
    phase = "ende";
    weiter = null;
    merk[lvl] = Math.max(merk[lvl] || 0, sterne().n);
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
    const m = W.start + Z.t - (lauf ? 1 : 0);
    $("enzeit").textContent = fmtDigi(m);
    if (face.setTime) face.setTime(m);
  }
  const IM_UHRZEIGER = ["N", "E", "S", "W"],
    AUF_KARTE = { N: ["⬆", "nach oben"], E: ["➡", "nach rechts"], S: ["⬇", "nach unten"], W: ["⬅", "nach links"] };
  function abbiegen(entry, exit) {
    if (!entry) return AUF_KARTE[exit];
    const d = (IM_UHRZEIGER.indexOf(exit) - IM_UHRZEIGER.indexOf(E.OPP[entry]) + 4) % 4;
    return d === 0 ? ["⬆", "geradeaus"] : d === 1 ? ["↱", "rechts"] : ["↰", "links"];
  }
  function steuer() {
    const i = fokus,
      f = Z.fz[i],
      v = fz(i),
      g = grenze(i),
      taste = (d, text, an, aus, titel) =>
        `<button type="button" data-t="${d}" aria-pressed="${an}"${aus ? " disabled" : ""} title="${titel}">${text}</button>`;
    let tempo = "";
    for (let d = 1; d <= v.t.max; d++)
      tempo += taste(d, d * 10, f.w === d, d > g, d > g ? `hier höchstens ${g * 10}` : `${d} ${d === 1 ? "Feld" : "Felder"} pro Minute`);
    return `<div class="enrad" style="--pc:${farbe(i)}"><p class="enwer"><b>${esc(v.person)}</b> ${esc(v.label)}, nach <b>${esc(v.to)}</b> bis ${E.fmtTime(v.deadline)}</p>
      <h3>Tempo <small>hier höchstens ${g * 10}</small></h3>
      <div class="entempo">${taste(-v.t.rv, "◀ zurück", f.w < 0, f.s === 0, `${v.t.rv} Felder rückwärts pro Minute`)}${taste(0, "✋ Halt", f.w === 0, false, "stehen bleiben")}${tempo}${taste(G.GAS, "so schnell wie erlaubt", f.w === G.GAS, false, "immer das höchste erlaubte Tempo")}</div>
      <h3>Spur</h3>
      <div class="enspur"><button type="button" data-s="1" aria-pressed="${f.l === 1}">⬅ links <small>überholen, ausweichen</small></button><button type="button" data-s="0" aria-pressed="${f.l === 0}">rechts ➡ <small>normal</small></button></div>
      ${G.kreuzungen(K, Z, i)
        .map(
          k =>
            `<h3>${k.entry ? "Nächste Kreuzung" : "Losfahren"} <small>${k.entry ? (k.felder ? `in ${k.felder} ${k.felder === 1 ? "Feld" : "Feldern"}` : "gleich hier") : "in welche Richtung?"}</small></h3><div class="enab">${k.wahl
              .map(w => {
                const [pf, wort] = abbiegen(k.entry, w.exit);
                return `<button type="button" data-v="${w.v}" aria-pressed="${w.an}"><b>${pf}</b><span>${wort} <small>${w.name ? "über " + esc(w.name) + ", " : ""}noch ${K.wege[i][w.v].ziel - f.s} Felder</small></span></button>`;
              })
              .join("")}</div>`
        )
        .join("")}</div>`;
  }
  function achtung() {
    const w = G.warnung(K, Z, 2);
    if (!w) return "";
    /* Nase an Nase: beide wollen, keiner kann */
    const fest = w.in === 1 && w.paare.find(p => w.paare.some(q => q[0] === p[1] && q[1] === p[0]) && Z.fz[p[0]].st && Z.fz[p[1]].st);
    if (fest)
      return `<p class="enacht fest">⚠ ${esc(person(fest[0]))} und ${esc(person(fest[1]))} stehen Nase an Nase. Jemand muss zurück.</p>`;
    const namen = [...new Set(w.paare.map(paar))].map(p =>
      p
        .split(",")
        .map(q => esc(person(+q)))
        .join(" und ")
    );
    return `<p class="enacht">⚠ ${w.in === 1 ? "Gleich" : "In 2 Minuten"} wird es eng: ${namen.slice(0, 3).join("; ")}</p>`;
  }
  function zeige() {
    const L = ENGSTELLEN[lvl];
    $("enlv").innerHTML = ENGSTELLEN.map(
      (l, k) =>
        `<button type="button" class="small${k === lvl ? " on" : ""}" data-l="${k}" title="${esc(l.name)}" aria-label="Aufgabe ${k + 1}: ${esc(l.name)}"${k === lvl ? ' aria-current="true"' : ""}>${k + 1}${merk[k] ? ` <span class="enst">${"★".repeat(merk[k])}</span>` : ""}</button>`
    ).join("");
    let html;
    if (phase === "ende") {
      const s = sterne(),
        letzte = lvl === ENGSTELLEN.length - 1;
      html = `<h2 class="hand"><span class="enst gross">${"★".repeat(s.n)}${"☆".repeat(3 - s.n)}</span> ${s.n === 3 ? "Perfekt gefahren!" : s.alle ? "Alle sind rechtzeitig da." : "Alle sind da, aber nicht alle rechtzeitig."}</h2>
      <p>Zusammen habt ihr <b>${min(s.w)}</b> verloren, mit Warten, Umwegen und langsamem Fahren. ${s.w < L.beste ? "Das ist besser als die beste bekannte Lösung!" : `Die beste bekannte Lösung verliert <b>${L.beste}</b>.`}${Z.brems ? ` ${Z.brems === 1 ? "Einmal" : Z.brems + "-mal"} musste jemand plötzlich anhalten.` : ""}</p>
      <div class="engo"><button type="button" class="${s.n < 3 || letzte ? "go" : "small"}" data-a="neu">${s.n < 3 ? "Nochmals, besser" : "Nochmals spielen"}</button> ${letzte ? "" : `<button type="button" class="${s.n < 3 ? "small" : "go"}" data-a="naechste">Nächste Aufgabe</button>`} <button type="button" class="small" data-a="zurueck">↶ Minute zurück</button></div>`;
    } else {
      const zu = phase === "fahrt" ? " disabled" : "";
      html = `<div class="engo"><button type="button" class="go" data-a="eine"${zu}>▶ 1 Minute</button><button type="button" class="small" data-a="viele"${zu}>▶▶ bis es eng wird</button><button type="button" class="small" data-a="zurueck" aria-label="Minute zurücknehmen"${zu || (verlauf.length ? "" : " disabled")}>↶<span> Minute zurück</span></button><button type="button" class="small" data-a="neu" aria-label="Von vorne"${zu}>⟲<span> Von vorne</span></button></div>${Z.t ? "" : `<h2 class="hand">${esc(L.name)}</h2><p>${esc(L.story)} <b>${esc(L.tipp)}</b></p>`}${meldung ? `<p class="enmeld">${esc(meldung)}</p>` : ""}${phase === "plan" ? achtung() : ""}${steuer()}
`;
    }
    $("enfrage").innerHTML = html;
    $("enfrage").className = "box enfrage " + phase;
    $("enfz").innerHTML = W.vehicles
      .map((v, i) => {
        const f = Z.fz[i],
          gut = da(i) && G.puenktlich(K, Z, i),
          st = da(i)
            ? `${gut ? "✓" : "zu spät:"} ${E.fmtTime(W.start + f.an)}`
            : f.w === 0
              ? "✋ hält an"
              : f.w < 0
                ? "◀ rückwärts"
                : `${f.l ? "links, " : ""}${G.absicht(K, Z, i).d * 10} km/h`;
        return `<button type="button" class="enkarte${da(i) ? (gut ? " gut" : " spaet") : ""}${i === fokus && phase !== "ende" ? " an" : ""}" data-f="${i}" style="--pc:${farbe(i)}"><b>${i + 1} ${esc(v.person)}</b><span>${esc(v.label)}, nach <b>${esc(v.to)}</b> bis <b>${E.fmtTime(v.deadline)}</b></span><em>${st}</em></button>`;
      })
      .join("");
    const karte = $("enfz").children[fokus];
    if (karte) $("enfz").scrollLeft = karte.offsetLeft - $("enfz").offsetLeft - 40;
    markieren();
    uhr();
  }
  /* Karte ist auf dem Handy breiter als der Bildschirm: das Fahrzeug am Steuer in die Mitte rücken */
  function schau() {
    if (phase === "ende") return;
    const m = $("enmap"),
      k = svg.getBoundingClientRect().width / ebenen.VB.w,
      b = K.koerper(fokus, Z.fz[fokus].v, Z.fz[fokus].s);
    m.scrollTo({
      left: (b.cx + b.ax * 90 - ebenen.VB.x) * k - m.clientWidth / 2,
      top: (b.cy + b.ay * 90 - ebenen.VB.y) * k - m.clientHeight / 2,
      behavior: "smooth"
    });
  }

  /* ---------- Karte ---------- */
  function zeichne(now) {
    const { gVeh, gFx } = ebenen,
      u = lauf ? Math.min(1, (now - zeit0) / MIN_MS) : 1;
    gVeh.innerHTML = gFx.innerHTML = "";
    W.vehicles.forEach((v, i) => {
      const f = Z.fz[i];
      if (f.an != null && !(lauf && lauf.von[i].s < f.s && u < 1)) return;
      const a = lauf ? lauf.von[i] : f,
        b = E.bodyAt(weg(i).v, a.s + (f.s - a.s) * u, a.ov + (f.ov - a.ov) * u);
      if (i === fokus && phase === "plan")
        H.el(
          "circle",
          { cx: b.cx, cy: b.cy, r: v.L / 2 + 10 + 3 * Math.sin(now / 200), fill: "none", stroke: farbe(i), "stroke-width": 4 },
          gFx
        );
      H.drawVehicle(gVeh, v, b, 7, { color: farbe(i) });
      schild(gFx, b, v, i);
    });
  }
  /* Hindernisse, Punkte, Umrisse nach der nächsten Minute und die Felder, die das Fahrzeug am Steuer erreichen kann */
  function markieren() {
    const { gHit, gPlan } = ebenen;
    gHit.innerHTML = gPlan.innerHTML = gGrund.innerHTML = "";
    K.zu.forEach(h => hindernis(gGrund, h, W, Z.t >= h.von && Z.t < h.bis));
    vorschau = null;
    if (phase !== "plan") return;
    if (neben != null && neben !== fokus && !da(neben)) spur(gPlan, neben);
    spur(gPlan, fokus);
    vorschau = G.kopie(Z);
    const r = G.minute(K, vorschau),
      eng = new Set(r.paare.flat());
    vorschau.fz.forEach((f, i) => {
      if (da(i) || (!r.d[i] && !eng.has(i))) return;
      H.el(
        "polygon",
        {
          points: K.koerper(i, f.v, f.s, f.ov)
            .poly.map(p => p.map(z => z.toFixed(1)).join(","))
            .join(" "),
          fill: eng.has(i) ? "#d8352a" : farbe(i),
          "fill-opacity": eng.has(i) ? 0.3 : 0.14,
          stroke: eng.has(i) ? "#d8352a" : farbe(i),
          "stroke-width": eng.has(i) ? 5 : 3,
          "stroke-dasharray": "7 5"
        },
        gHit
      );
    });
    felder().forEach(q =>
      H.el(
        "circle",
        {
          cx: q.x,
          cy: q.y,
          r: q.an ? 9 : 6.5,
          fill: q.an ? "#1d1d1d" : "#fff",
          stroke: farbe(fokus),
          "stroke-width": 3.5,
          class: "enplatz"
        },
        gHit
      )
    );
  }
  function felder() {
    const f = Z.fz[fokus],
      w = weg(fokus),
      jetzt = G.absicht(K, Z, fokus).d,
      out = [];
    for (let d = -Math.min(w.rv, f.s); d <= Math.min(grenze(fokus), w.ziel - f.s); d++) {
      if (!d) continue;
      const p = E.lane(w.v, E.sample(w.v.route, f.s + d), Math.abs(d) >= 2 ? f.l : f.ov);
      out.push({ d, x: p.x, y: p.y, an: d === jetzt });
    }
    return out;
  }
  /* Punkt k liegt dort, wo die Nase nach k Minuten steht. Kleine Striche: Felder zu 3 cm.
     Wer gerade hält oder rückwärts fährt: Punkte, wie wenn er danach weiterfährt */
  function spur(g, i) {
    const f = Z.fz[i],
      w = weg(i),
      dazu = f.w <= 0 ? 1 : 0,
      von = f.s + (dazu ? G.absicht(K, Z, i).d : 0),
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
    let vor = von;
    G.punkte(w, von, f.w > 0 ? f.w : G.GAS, Z.t + dazu).forEach((s, k) => {
      if (k && s === vor) return; /* wartet vor einem Hindernis: nur die erste Zahl */
      vor = s;
      if ((!k && !dazu) || k + dazu > 12) return; /* 12 Minuten voraus reichen, sonst wird die Karte bei langsamer Fahrt zugedeckt */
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
  function ansSteuer(i) {
    if (!W.vehicles[i] || da(i) || phase !== "plan") return;
    if (i !== fokus) neben = fokus;
    fokus = i;
    tick();
    zeige();
    schau();
  }
  function stelle(was) {
    if (phase !== "plan") return;
    Object.assign(Z.fz[fokus], was);
    meldung = "";
    tick();
    zeige();
  }
  /* Ein Feld schneller oder langsamer: rückwärts, Halt, 10, 20, … */
  function gas(r) {
    const f = Z.fz[fokus],
      w = weg(fokus),
      jetzt = f.w === G.GAS ? grenze(fokus) : Math.min(f.w, grenze(fokus));
    if (r > 0) stelle({ w: jetzt < 0 ? 0 : Math.min(jetzt + 1, grenze(fokus)) });
    else stelle({ w: jetzt > 0 ? jetzt - 1 : f.s ? -w.rv : 0 });
  }
  function aufKarte(e) {
    if (phase !== "plan") return;
    const r = svg.getBoundingClientRect(),
      k = ebenen.VB.w / r.width,
      x = ebenen.VB.x + (e.clientX - r.left) * k,
      y = ebenen.VB.y + (e.clientY - r.top) * k,
      nah = (a, d) => (a && a.d <= d.d ? a : d),
      feld = felder()
        .map(q => ({ w: q.d, d: Math.hypot(q.x - x, q.y - y) }))
        .reduce(nah, null),
      auto = W.vehicles
        .map((v, i) => {
          const b = K.koerper(i, Z.fz[i].v, Z.fz[i].s, Z.fz[i].ov);
          return { i, d: da(i) ? 1e9 : Math.hypot(b.cx - x, b.cy - y) };
        })
        .reduce(nah, null);
    if (feld && feld.d < 20) stelle({ w: feld.w < 0 ? feld.w : feld.w === grenze(fokus) ? G.GAS : feld.w });
    else if (auto.d < fz(auto.i).L / 2 + 25) {
      if (auto.i !== fokus) ansSteuer(auto.i);
    } else if (feld && feld.d < 45) stelle({ w: feld.w < 0 ? feld.w : feld.w === grenze(fokus) ? G.GAS : feld.w });
  }
  root.addEventListener("click", e => {
    uiAudio();
    const n = s => e.target.closest(s),
      b = n("button");
    if (b && !b.disabled) {
      const d = b.dataset;
      if (d.l) lade(+d.l);
      else if (d.f) ansSteuer(+d.f);
      else if (d.t) stelle({ w: +d.t });
      else if (d.s) stelle({ l: +d.s });
      else if (d.v) stelle({ v: +d.v });
      else if (d.a === "eine") fahre(false);
      else if (d.a === "viele") fahre(true);
      else if (d.a === "zurueck") zurueck();
      else if (d.a === "neu") lade(lvl);
      else if (d.a === "naechste") lade(lvl + 1);
    } else if (n("svg") === svg) aufKarte(e);
  });
  document.addEventListener("keydown", e => {
    if (!document.body.contains(svg) || e.ctrlKey || e.metaKey || e.altKey) return;
    const tun = {
      ArrowUp: () => gas(1),
      ArrowDown: () => gas(-1),
      ArrowLeft: () => stelle({ l: 1 }),
      ArrowRight: () => stelle({ l: 0 }),
      " ": () => fahre(false),
      Backspace: zurueck
    }[e.key];
    if (tun) {
      e.preventDefault();
      if (phase !== "ende" || e.key === "Backspace") tun();
    } else if (/^[1-9]$/.test(e.key)) ansSteuer(+e.key - 1);
  });
  lade(0);
  requestAnimationFrame(takt);
}
