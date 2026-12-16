/* Aus welt.js herausgelöst (baukasten). X = Zugang zum Spielzustand der Spielart. */
import * as E from "../engine/welt.js";
import { LEVELS, CUSTOM_TEMPLATE } from "../levels/welt.js";
import { meine } from "../meine.js";
import { sammlung, autor } from "../sammlung.js";
import { zebra, person, rock, ship, openBridge, warnMark, DYN_NAME, speech } from "../draw/dyn.js";
import * as CHAT from "../chat.js";
import { drawStadt } from "../draw/stadt.js";
import { pop as BPOP, closePop as BPOPX } from "../baunet.js";
import { pen, vehicleTop, PCOL, ROAD as ROADC, tree as penTree, place as penPlace } from "../draw/pen.js";
import { shell, levelSelect, miniVehicle as uiMini } from "../ui.js";
import { createNet } from "../net.js";
import * as AU from "../engine/auftrag.js";
import { openCards } from "../levelcards.js";
import { LERN_WELT } from "../levels/lernpfad.js";
import { createCockpit } from "../cockpit.js";
import { attachWeltBau, drawPics, picLines } from "../weltbau.js";
import {
  DIRDE,
  NS,
  C,
  readColors,
  pcol,
  pvar,
  el,
  put,
  h,
  esc,
  STREET_INFO,
  kindOf,
  R,
  scallop,
  gardenFence,
  VCACHE,
  drawVehicle,
  miniVehicle,
  AUSEL_ALL,
  T,
  HT,
  axisOf,
  halfAt,
  bayAt,
  freeBands,
  waterCurve,
  water,
  signStop,
  signYield,
  signPrio,
  signSpeed,
  armPoint,
  limit2,
  TYPN,
  atPlace,
  setMenu,
  npcWaiting,
  WHY_DE,
  GAUGE,
  drawTrack,
  andreas,
  crossingGeo,
  closedSpan,
  crossClosed2,
  SLOTSEL,
  drawBerg,
  blockOn,
  ARTN,
  WARN,
  sightBlock,
  shuffle,
  SIDE_DE,
  FORMS,
  ROT,
  rotArms,
  formOf,
  PLACE_CHOICES,
  timeOpts,
  tileSvg,
  BSTEPS,
  inPoly,
  mRailArms,
  rnd,
  chance,
  NAMES,
  WHY,
  STATIONS,
  HALTS,
  naiveOk,
  CK_PL,
  CK_TR,
  CK_SG,
  s3
} from "./welt-hilfen.js";
const {
  trainRun,
  trainDep,
  blauFelder,
  blauZone,
  solve,
  newNpc,
  npcSpawn,
  npcPlan,
  npcApply,
  npcPos,
  npcActive,
  TILE,
  STREETS,
  VT,
  DIR,
  OPP,
  RIGHTOF,
  parseWorld,
  bodyAt,
  newStates,
  allowed,
  simulate,
  applyMove,
  rightOfWay,
  armKind,
  sample,
  lane,
  fmtTime,
  ticksOf,
  posAt,
  tileAt,
  lanesAt,
  obstF,
  INSEL,
  ENG,
  trainS,
  trainsAt,
  closedCrossings,
  railArms,
  clearedMask,
  clearsBlock,
  BUSW,
  moveDir,
  touch,
  widthAt,
  edgeKind
} = E;
/* Automatischer Verkehr: Textzeile <-> Formular
   «Auto | A → B | 7:31 | alle 3 bis 7:45», Weg «zufällig», Zusätze «immer», «rund», «halt 2» */
const VK_ARTEN = ["auto", "velo", "töff", "pizza", "neunplätzer", "kleinbus", "bus", "lastwagen"];
function vkParse(raw) {
  const q = String(raw || "")
      .split("|")
      .map(x => x.trim()),
    o = q[3] || "",
    k0 = ((q[0] || "").split(/\s+/)[0] || "auto").toLowerCase(),
    key = E.VALIAS[k0] || k0,
    weg = (q[1] || "").trim(),
    zuf = /^zuf(ä|ae)llig$/i.test(weg),
    pts = zuf
      ? []
      : weg
          .split(/→|->/)
          .map(x => x.trim())
          .filter(Boolean),
    am = o.match(/alle\s+(\d+)/i),
    bm = o.match(/bis\s+(\d{1,2}[:.]\d{2})/i),
    hm = o.match(/halt\s+(\d+)/i);
  return {
    key: VK_ARTEN.includes(key) ? key : "auto",
    art: zuf ? "zufall" : /\brund/i.test(o) ? "rund" : "weg",
    pts,
    from: E.parseTime(q[2] || "") || 0,
    every: am ? +am[1] : 0,
    immer: /\bimmer\b/i.test(o),
    until: bm ? E.parseTime(bm[1]) : null,
    halt: hm ? +hm[1] : /\brund/i.test(o) ? 1 : 0
  };
}
function vkFormat(v, start) {
  const nm = E.VT[v.key].n,
    weg = v.art === "zufall" ? "zufällig" : v.pts.join(" → "),
    o = [];
  if (v.every) o.push("alle " + v.every);
  if (v.immer) o.push("immer");
  else if (v.every && v.until != null) o.push("bis " + fmtTime(E.timeAfter(v.until, start)));
  if (v.art === "rund") o.push("rund");
  if (v.halt && !(v.art === "rund" && v.halt === 1)) o.push("halt " + v.halt);
  return `${nm} | ${weg} | ${fmtTime(v.from)} | ${o.join(" ")}`.replace(/ \| $/, "");
}
/* «Zurück zum Start»: nach dem Ziel wieder zum Ausgangsort. Gespeichert als letzter Halt = Ziel, Ziel = Start. */
const istZurueck = v => !!v.from && v.to === v.from && (v.via || []).length > 0;
function setZurueck(v, on) {
  if (on === istZurueck(v)) return;
  if (on) {
    v.via = (v.via || []).concat([v.to]);
    v.to = v.from;
  } else {
    v.to = v.via[v.via.length - 1];
    v.via = v.via.slice(0, -1);
  }
}
export function baukasten(X) {
  let M = null,
    sel = null,
    undoS = [],
    redoS = [],
    lastText = "",
    tmr = null,
    pendingRun = null,
    bLvl = -1;
  function fromParsed(P) {
    const tiles = {};
    Object.values(P.tiles).forEach(t => {
      if (t.type === "strasse") {
        const stops = Object.keys(t.signs).filter(d => t.signs[d] === "stop");
        tiles[t.x + "," + t.y] = {
          x: t.x,
          y: t.y,
          type: "strasse",
          kind: t.kind,
          arms: t.arms.slice(),
          stops,
          prio: t.prio && !t.prioAuto ? t.prio.slice() : [],
          regel: t.regel,
          bay: t.bay,
          to: t.to,
          quer: t.quer || null,
          rail: t.rail || null,
          piste: !!t.piste,
          insel: !!t.insel,
          eng: t.eng || null,
          tunnel: !!t.tunnel,
          bus: t.bus || null,
          velo: !!t.velo,
          zwei: t.zwei || null,
          kreisel: !!t.kreisel
        };
      } else if (t.type === "gleis")
        tiles[t.x + "," + t.y] = {
          x: t.x,
          y: t.y,
          type: "gleis",
          arms: t.arms.slice(),
          station: t.station || null,
          bridge: !!t.bridge,
          piste: !!t.piste
        };
      else tiles[t.x + "," + t.y] = { x: t.x, y: t.y, type: t.type, axis: t.axis || "NS", zuf: t.zuf || null };
    });
    const places = [],
      halts = [];
    Object.values(P.places).forEach(p =>
      p.kind === "halt"
        ? halts.push({ name: p.name, line: p.line, x: p.x, y: p.y })
        : p.auto
          ? 0
          : places.push({ name: p.name, x: p.x, y: p.y, side: p.side })
    );
    return {
      name: P.name,
      kid: P.kid,
      start: P.start,
      story: P.story,
      outro: P.outro,
      hint: P.hint,
      cols: P.cols,
      rows: P.rows,
      tiles,
      places,
      halts,
      lines: JSON.parse(JSON.stringify(P.lines)),
      dyn: (P.dynRaw || []).map(d => JSON.parse(JSON.stringify(d))),
      blocks: (P.blocks || []).map(b => ({
        x: b.x,
        y: b.y,
        from: b.from,
        to: b.to,
        side: b.side,
        art: b.art,
        need: b.need || null,
        bild: b.bild || null
      })),
      wall: P.wall ? { ...P.wall } : null,
      trains: (P.trainsRaw || []).map(r => ({
        name: r.name,
        dep: r.dep,
        takt: r.takt || 0,
        a: r.a.slice(0, 2),
        b: r.b.slice(0, 2),
        flug: !!r.flug
      })),
      verkehr: (P.trafficRaw || []).map(r => r.raw),
      vehicles: P.vehicles.map(v => ({
        key: v.key,
        line: v.line || "",
        person: v.person,
        from: v.from || "",
        to: v.to || "",
        via: v.via && v.via.length > 2 ? v.via.slice(1, -1) : [],
        deadline: v.deadline,
        intent: v.intent
      })),
      jobs: (P.jobs || []).map(j => j.slice()),
      feierabend: P.feierabend || null
    };
  }
  function toTextW(M) {
    const o = [`name: ${M.name}`];
    if (M.kid) o.push(`kennung: ${M.kid}`);
    o.push(`start: ${fmtTime(M.start)}`);
    if (M.story) o.push(`geschichte: ${M.story}`);
    if (M.outro) o.push(`ende: ${M.outro}`);
    if (M.hint) o.push(`hinweis: ${M.hint}`);
    o.push(`karte: ${M.cols} ${M.rows}`);
    Object.values(M.tiles)
      .sort((a, b) => a.y - b.y || a.x - b.x)
      .forEach(t => {
        if (t.x >= M.cols || t.y >= M.rows) return;
        if (t.type === "strasse") {
          const opt = [];
          if (t.stops && t.stops.length) opt.push("stop=" + t.stops.join(","));
          if (t.prio && t.prio.length) opt.push("vortritt=" + t.prio.join(""));
          if (t.regel === "frei") opt.push("regel=frei");
          if (t.bay) opt.push("ausweichstelle=" + t.bay);
          if (t.to) opt.push("bis=" + STREETS[t.to].n);
          if (t.quer && t.arms.length >= 3) opt.push("quer=" + STREETS[t.quer].n);
          if (t.rail) opt.push((t.piste ? "piste=" : "bahn=") + t.rail);
          if (t.insel) opt.push("insel");
          if (t.eng) opt.push("engstelle=" + t.eng);
          if (t.zwei && STREETS[t.kind] && STREETS[t.kind].drei) opt.push("zwei=" + t.zwei);
          if (t.kreisel) opt.push("kreisel");
          if (t.tunnel) opt.push("tunnel");
          if (t.bus) opt.push((t.velo ? "veloweg=" : "busspur=") + t.bus);
          o.push(`kachel: ${t.x} ${t.y} ${STREETS[t.kind].n} ${t.arms.join("")}${opt.length ? " " + opt.join(" ") : ""}`);
        } else if (t.type === "wasser" && t.schleuse)
          o.push(
            `kachel: ${t.x} ${t.y} Schleuse ${t.axis} oben=${t.oben} stand=${t.stand}${t.schleuse !== "Schleuse" ? " name=" + t.schleuse.replace(/\s+/g, "_") : ""}`
          );
        else if (t.type === "wasser") o.push(`kachel: ${t.x} ${t.y} Wasser ${t.axis}`);
        else if (t.type === "gleis" && t.weiche)
          o.push(`kachel: ${t.x} ${t.y} Gleis ${t.spitze}${OPP[t.spitze]} weiche=${t.weiche} abzweig=${t.spitze}${t.ast}`);
        else if (t.type === "gleis" && t.piste)
          o.push(`kachel: ${t.x} ${t.y} Piste ${t.arms.join("")}${t.station ? " flughafen=" + t.station.replace(/\s+/g, "_") : ""}`);
        else if (t.type === "gleis")
          o.push(
            `kachel: ${t.x} ${t.y} Gleis ${t.arms.join("")}${t.station ? " bahnhof=" + t.station.replace(/\s+/g, "_") : ""}${t.bridge ? " brücke" : ""}`
          );
        else
          o.push(
            `kachel: ${t.x} ${t.y} ${t.type[0].toUpperCase() + t.type.slice(1)}${(t.type === "parkplatz" || t.type === "busbahnhof") && t.zuf ? " " + t.zuf : ""}`
          );
      });
    M.places.forEach(p => o.push(`ort: ${p.name} ${p.x} ${p.y} ${p.side}`));
    M.halts.forEach(p => o.push(`haltestelle: ${p.name} ${p.line} ${p.x} ${p.y}`));
    Object.entries(M.lines).forEach(([k, l]) => o.push(`linie: ${k} | ${l.join(", ")}`));
    (M.dyn || []).forEach(d =>
      o.push(
        d.art === "fuss"
          ? `fussgänger: ${d.x} ${d.y} ${fmtTime(d.t0)} schritte=${d.n} pause=${d.p}`
          : d.art === "fels"
            ? `fels: ${d.x} ${d.y} ${fmtTime(d.t0)} alle=${d.every}${d.von ? " von=" + d.von : ""}`
            : `schiff: ${d.a[0]} ${d.a[1]} → ${d.b[0]} ${d.b[1]} ${fmtTime(d.t0)} pause=${d.p || 5}`
      )
    );
    (M.blocks || []).forEach(b =>
      o.push(
        `sperrung: ${b.x} ${b.y} ${fmtTime(b.from)} ${b.to == null ? "-" : fmtTime(b.to)}${b.side ? " seite=" + b.side : ""}${b.art !== "baustelle" ? " " + b.art : ""}${b.need ? " räumt=" + b.need : ""}${b.bild ? " bild=" + b.bild : ""}`
      )
    );
    if (M.wall) o.push(`sichtwand: ${M.wall.axis} ${M.wall.at}`);
    (M.trains || []).forEach(z =>
      o.push(
        `${z.flug ? "flugzeug" : "zug"}: ${z.name} | ${fmtTime(z.dep)} | ${z.a[0]} ${z.a[1]} → ${z.b[0]} ${z.b[1]}${z.takt ? ` | alle ${z.takt}` : ""}`
      )
    );
    (M.verkehr || []).forEach(t => o.push(`verkehr: ${t}`));
    M.vehicles.forEach(v => {
      const nm = VT[v.key].n;
      o.push(
        `fahrzeug: ${nm}${v.line ? " " + v.line : ""} | ${v.person} | ${[v.from, ...(v.via || []), v.to].join(" → ")} | ${v.deadline != null ? fmtTime(v.deadline) : ""} | ${v.intent || ""}`
      );
    });
    if (M.feierabend) o.push(`feierabend: ${M.feierabend}`);
    (M.jobs || []).forEach(j => o.push(`auftrag: ${j[0]} | ${j[1]} | ${j[2]} → ${j[3]} | ${j[4]} | ${(j[5] || "").replace(/\n/g, " ")}`));
    return o.join("\n");
  }
  /* Spielmodus Aufträge: zu jeder Auftragsart gehört genau ein Fahrzeug (Töff, Taxi, Lastwagen). Es startet mit dem ersten Auftrag seiner Art. */
  const AUFV = { pizza: ["pizza", "Pizza-Töff"], taxi: ["auto", "Taxi"], paket: ["lastwagen", "Paketdienst"] };
  function syncAufVehicles() {
    if (!X.AUF) return;
    const typs = Object.keys(AUFV).filter(t => (M.jobs || []).some(j => j[0] === t));
    M.vehicles = typs.map(t => {
      const j = M.jobs
          .filter(q => q[0] === t)
          .sort((a, b) => E.timeAfter(E.parseTime(a[1]), M.start) - E.timeAfter(E.parseTime(b[1]), M.start))[0],
        old = M.vehicles.find(v => v.key === AUFV[t][0]);
      return {
        key: AUFV[t][0],
        line: "",
        person: old ? old.person : AUFV[t][1],
        from: j[2],
        to: j[3],
        via: [],
        deadline: null,
        intent: j[5] || ""
      };
    });
  }
  function drawJobs() {
    const box = X.$("bJobsBox");
    if (!box) return;
    box.hidden = !X.AUF;
    if (!X.AUF) return;
    const L = X.$("bJobs");
    L.innerHTML = "";
    const names = allNames(),
      T0 = M.start,
      opt = (v, list) => list.map(n => `<option${n === v ? " selected" : ""}>${esc(n)}</option>`).join(""),
      tOpt = v => {
        let s = "";
        for (let m = T0; m <= T0 + 240; m += 1)
          s += `<option value="${fmtTime(m)}"${fmtTime(m) === v ? " selected" : ""}>${fmtTime(m)}</option>`;
        return s;
      };
    if (names.length < 2) {
      L.innerHTML = `<p class="meta">Zuerst mindestens zwei Orte setzen (Stufe 2, Pinsel «🏠 Ort»). Aufträge führen von Ort zu Ort.</p>`;
      return;
    }
    (M.jobs || []).forEach((j, k) => {
      const r = h("div", { class: "vcard" });
      r.innerHTML = `<div class="frow"><select id="jT${k}" aria-label="Art">${[
        ["pizza", "🍕 Pizza (Töff)"],
        ["taxi", "🚕 Fahrgast (Taxi)"],
        ["paket", "📦 Paket (Lastwagen)"]
      ]
        .map(([v, n]) => `<option value="${v}"${v === j[0] ? " selected" : ""}>${n}</option>`)
        .join("")}</select>
      <label class="meta">ab <select id="jA${k}">${tOpt(j[1])}</select></label><label class="meta">bis <select id="jB${k}">${tOpt(j[4])}</select></label><button type="button" class="small" id="jX${k}" aria-label="Auftrag entfernen">✕</button></div>
      <div class="frow"><select id="jF${k}" aria-label="abholen">${opt(j[2], names)}</select> → <select id="jN${k}" aria-label="bringen">${opt(j[3], names)}</select></div>
      <div class="frow wide"><input id="jS${k}" value="${esc(j[5] || "")}" placeholder="Was ist es? z. B. Zwei Pizzas für den Bademeister." aria-label="Text"></div>`;
      L.appendChild(r);
      const upd = () => {
        const a = X.$("jA" + k).value,
          b = X.$("jB" + k).value;
        j[0] = X.$("jT" + k).value;
        j[1] = a;
        j[4] =
          E.timeAfter(E.parseTime(b), M.start) <= E.timeAfter(E.parseTime(a), M.start)
            ? fmtTime(E.timeAfter(E.parseTime(a), M.start) + 10)
            : b;
        j[2] = X.$("jF" + k).value;
        j[3] = X.$("jN" + k).value;
        if (j[2] === j[3]) {
          X.say("Abholen und Bringen sind am gleichen Ort. Wähle zwei verschiedene Orte.", "bad");
          return;
        }
        syncAufVehicles();
        commit(true, true);
      };
      ["jT", "jA", "jB", "jF", "jN"].forEach(id => (X.$(id + k).onchange = upd));
      X.$("jS" + k).oninput = e => {
        j[5] = e.target.value;
        syncAufVehicles();
        commit();
      };
      X.$("jX" + k).onclick = () => {
        M.jobs.splice(k, 1);
        syncAufVehicles();
        commit(true, true);
      };
    });
    X.$("bFeier").innerHTML = tOpt(M.feierabend || fmtTime(T0 + 90));
  }
  function addJob() {
    if (!X.AUF) return;
    const names = allNames();
    if (names.length < 2) {
      X.say("Zuerst mindestens zwei Orte setzen.", "bad");
      return;
    }
    M.jobs = M.jobs || [];
    const n = M.jobs.length,
      typ = ["pizza", "taxi", "paket"][n % 3],
      a = M.start + (n < 3 ? 0 : 5 * n),
      from = names[n % names.length],
      to = names[(n + 1) % names.length];
    M.jobs.push([typ, fmtTime(a), from, to, fmtTime(a + 20), ""]);
    syncAufVehicles();
    commit(true, true);
    X.say("Auftrag dazu. Art, Orte und Zeiten stellst du in der Liste ein.", "good");
  }
  function flush() {
    if (pendingRun) {
      clearTimeout(tmr);
      pendingRun();
    }
  }
  function commit(rebuild, now) {
    clearTimeout(tmr);
    const run = () => {
      pendingRun = null;
      const t = toTextW(M);
      if (!X.isCustom(X.lvl)) {
        X.customs.push(t);
        X.saveCustoms();
        X.lvl = X.NB + X.customs.length - 1;
        X.buildNav();
      }
      if (t !== lastText) {
        undoS.push(lastText);
        redoS = [];
        lastText = t;
      }
      X.setText(X.lvl, t);
      X.$("lvtext").value = t;
      const nb = document.querySelector(`#levels button[data-i="${X.lvl}"]`);
      if (nb) nb.innerHTML = `<span class="n">✎</span>${esc(M.name)}`;
      X.loadLevel(X.lvl, true);
      if (rebuild) buildBuilder();
      else {
        drawGrid();
        updUndo();
      }
    };
    pendingRun = run;
    if (now || rebuild) run();
    else tmr = setTimeout(run, 350);
  }
  function updUndo() {
    X.$("undoB").disabled = !undoS.length;
    X.$("redoB").disabled = !redoS.length;
  }
  function restore(t) {
    X.setText(X.lvl, t);
    lastText = t;
    X.loadLevel(X.lvl);
  }
  const allNames = () =>
    M.places
      .map(p => p.name)
      .concat(
        X.Wd
          ? Object.values(X.Wd.places)
              .filter(p => p.auto)
              .map(p => p.name)
          : []
      )
      .concat(M.halts.map(p => p.name));
  const nameOpts = sel_ => {
    const l = allNames();
    if (sel_ && !l.includes(sel_)) l.unshift(sel_);
    return l.map(n => `<option${n === sel_ ? " selected" : ""}>${esc(n)}</option>`).join("");
  };
  function bind(id, ev, fn) {
    const e = X.$(id);
    if (e) e.addEventListener(ev, fn);
  }

  /* Raster mit Mini-Kacheln */
  function drawGrid() {
    const box = X.$("bGrid");
    if (!box) return;
    box.innerHTML = "";
    box.style.gridTemplateColumns = `repeat(${M.cols},44px)`;
    box.onpointermove = e => {
      if (!painting) return;
      const c = document.elementFromPoint(e.clientX, e.clientY);
      const cell = c && c.closest(".cell");
      if (cell) cellEnter(+cell.dataset.x, +cell.dataset.y);
    };
    for (let y = 0; y < M.rows; y++)
      for (let x = 0; x < M.cols; x++) {
        const t = M.tiles[x + "," + y],
          b = h("button", {
            class: "cell" + (sel && sel[0] === x && sel[1] === y ? " on" : ""),
            type: "button",
            "aria-label": `Kachel ${E.kachelName(x, y)}`,
            "data-x": x,
            "data-y": y
          });
        b.innerHTML = tileSvg(t);
        const marks = M.places
          .filter(p => p.x === x && p.y === y)
          .map(p => p.name[0])
          .concat(M.halts.filter(p => p.x === x && p.y === y).map(p => p.line));
        if (marks.length) {
          const m = h("span", { class: "mk" });
          m.textContent = marks.join(" ");
          b.appendChild(m);
        }
        b.onpointerdown = e => {
          try {
            b.releasePointerCapture(e.pointerId);
          } catch (err) {}
          cellDown(x, y, e);
        };
        b.onkeydown = e => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            cellDown(x, y, e);
          }
        };
        box.appendChild(b);
      }
  }
  /* Bauen in vier Stufen: 1 Fläche, 2 Strassen, 3 Fahrzeuge und Orte, 4 Schilder und Zeiten. Jede Einstellung gibt es nur in einer Stufe. */
  /* Drei Stufen für die Kinder: 1 Landschaft und Strassen, 2 Orte und Fahrzeuge, 3 Feinheiten. Intern heissen sie 2, 3, 4. */
  const stS = {
    get(k, d) {
      try {
        const v = localStorage.getItem("av5-" + k);
        return v == null ? d : v;
      } catch (e) {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem("av5-" + k, v);
      } catch (e) {}
    }
  };
  let STEP = Math.max(2, +stS.get("bau-step", "2") || 2);
  function setStep(n) {
    STEP = Math.max(2, Math.min(4, n + 1));
    stS.set("bau-step", String(n));
    sel = null;
    buildBuilder();
    if (X.BAU && X.BAU.stepChanged) X.BAU.stepChanged();
  }
  function drawSteps() {
    const box = X.$("bSteps");
    if (!box) return;
    X.$("edbox").dataset.step = STEP;
    /* Die Stufen wählt man nur in der Bauleiste über der Karte; hier steht nur, wo man ist */
    const cur = BSTEPS[STEP - 2] || BSTEPS[0];
    box.innerHTML = `<b class="hand">Stufe ${cur[0]}: ${cur[1]}</b>`;
  }
  function drawInspector() {
    const box = X.$("bInsp");
    if (STEP === 1) {
      box.innerHTML = "";
      return;
    }
    if (!sel) {
      box.innerHTML = `<p class="hintline">${STEP === 2 ? "Tippe auf der Karte auf eine Strasse, ein Gleis oder Wasser." : STEP === 3 ? "Tippe auf eine Strasse, um dort einen Ort oder eine Haltestelle zu setzen." : "Tippe auf eine Kreuzung (Vortritt, Stopp) oder eine Strasse (Sperrung)."}</p>`;
      return;
    }
    const [x, y] = sel,
      k = x + "," + y,
      t = M.tiles[k];
    const typeBtns = [
      ["leer", "Leer"],
      ["strasse", "Strasse"],
      ["gleis", "Gleis"],
      ["wasser", "Wasser"],
      ["park", "Park"],
      ["wald", "Wald"],
      ["berg", "Berg"],
      ["stadt", "Stadt"],
      ["parkplatz", "Parkplatz"],
      ["busbahnhof", "Busbahnhof"]
    ]
      .map(([v, l]) => `<button type="button" data-ty="${v}" aria-pressed="${(t ? t.type : "leer") === v}">${l}</button>`)
      .join("");
    let html = `<div class="ihead"><b>Kachel ${E.kachelName(x, y)}</b>${STEP === 2 ? `<span class="seg">${typeBtns}</span>` : t ? `<span class="tag">${t.type === "strasse" ? STREETS[t.kind].n : t.type}</span>` : ""}</div>`;
    const S2 = STEP === 2,
      S3 = STEP === 3,
      S4 = STEP === 4;
    if (S2 && t && t.type === "strasse") {
      const [f, r] = formOf(t.arms);
      html += `<div class="frow"><label for="iKind">Strasse</label><select id="iKind">${Object.entries(STREETS)
        .map(([kk, s]) => `<option value="${kk}"${kk === t.kind ? " selected" : ""}>${s.n} (${s.w} mm)</option>`)
        .join("")}</select></div>
      <div class="frow"><span class="lab">Form</span><span class="seg">${FORMS.map(([fk, fl]) => `<button type="button" data-form="${fk}" aria-pressed="${fk === f}">${fl}</button>`).join("")}</span><button type="button" id="iRot">↻ drehen</button></div>`;
      if (t.arms.length >= 3)
        html += `<div class="frow"><label for="iQuer">Querstrasse</label><select id="iQuer"><option value="">gleich wie ${STREETS[t.kind].n}</option>${Object.entries(
          STREETS
        )
          .filter(([kk, s2]) => kk !== t.kind && !s2.bridge)
          .map(([kk, s2]) => `<option value="${kk}"${kk === t.quer ? " selected" : ""}>${s2.n} (${s2.w} mm)</option>`)
          .join("")}</select></div>`;
      if (false) {
        html += `<div class="frow"><span class="lab">Stopp-Tafel bei</span><span class="seg">${t.arms.map(d => `<button type="button" data-stop="${d}" aria-pressed="${t.stops.includes(d)}">${SIDE_DE[d]}</button>`).join("")}</span></div>
      <div class="frow"><span class="lab">Hauptstrasse</span><span class="seg">${t.arms.map(d => `<button type="button" data-prio="${d}" aria-pressed="${t.prio.includes(d)}">${SIDE_DE[d]}</button>`).join("")}</span></div>

      <div class="frow"><span class="lab">Regel</span><span class="seg"><button type="button" data-regel="rechts" aria-pressed="${t.regel !== "frei"}">Rechtsvortritt / Tafeln</button><button type="button" data-regel="frei" aria-pressed="${t.regel === "frei"}">absprechen</button></span></div>`;
      }
      if (f === "gerade") {
        const sides = t.arms.includes("N") ? ["W", "E"] : ["N", "S"];
        html += `<div class="frow"><span class="lab">Ausweichstelle</span><span class="seg"><button type="button" data-bay="" aria-pressed="${!t.bay}">keine</button>${sides.map(d => `<button type="button" data-bay="${d}" aria-pressed="${t.bay === d}">${SIDE_DE[d]}</button>`).join("")}</span></div>
        <div class="frow"><span class="lab">Bahnübergang</span><span class="seg"><button type="button" data-rail="" aria-pressed="${!t.rail}">keiner</button><button type="button" data-rail="1" aria-pressed="${!!t.rail}">Gleis quer</button></span></div>
        <div class="frow"><span class="lab">Hindernis</span><span class="seg"><button type="button" data-obst="" aria-pressed="${!t.insel && !t.eng}">keins</button><button type="button" data-obst="insel" aria-pressed="${!!t.insel}">Verkehrsinsel</button>${sides.map(d => `<button type="button" data-obst="${d}" aria-pressed="${t.eng === d}">Einengung ${SIDE_DE[d]}</button>`).join("")}</span></div>
        <div class="frow"><span class="lab">Seitenspur</span><span class="seg"><button type="button" data-bus="" aria-pressed="${!t.bus}">keine</button>${
          t.arms.length === 2 && OPP[t.arms[0]] === t.arms[1]
            ? t.arms
                .map(d => RIGHTOF[OPP[d]])
                .map(
                  d =>
                    (STREETS[t.kind].c
                      ? `<button type="button" data-bus="${d}" aria-pressed="${t.bus === d && !t.velo}">Busspur ${SIDE_DE[d]}</button>`
                      : "") +
                    `<button type="button" data-bus="${d}" data-velo="1" aria-pressed="${t.bus === d && !!t.velo}">Veloweg ${SIDE_DE[d]}</button>`
                )
                .join("")
            : ""
        }</span></div>
        ${
          STREETS[t.kind].drei && t.arms.length === 2 && OPP[t.arms[0]] === t.arms[1]
            ? `<div class="frow"><span class="lab">Zwei Spuren</span><span class="seg">${t.arms
                .map(
                  d =>
                    `<button type="button" data-zwei="${d}" aria-pressed="${E.zweiOf(t) === d}">${{ N: "nach oben ↑", S: "nach unten ↓", E: "nach rechts →", W: "nach links ←" }[d]}</button>`
                )
                .join("")}</span></div>`
            : ""
        }
        ${
          t.arms.length >= 2 && STREETS[t.kind].w >= 40
            ? `<div class="frow"><span class="lab">Kreisel</span><span class="seg"><button type="button" data-krs="" aria-pressed="${!t.kreisel}">nein</button><button type="button" data-krs="1" aria-pressed="${!!t.kreisel}">⟲ Kreisel</button></span></div>`
            : ""
        }
        <div class="frow"><span class="lab">Tunnel</span><span class="seg"><button type="button" data-tun="" aria-pressed="${!t.tunnel}">nein</button><button type="button" data-tun="1" aria-pressed="${!!t.tunnel}">Tunnel</button></span></div>
        <div class="frow"><label for="iTo">Übergang zu</label><select id="iTo"><option value="">kein Übergang</option>${Object.entries(
          STREETS
        )
          .filter(([kk]) => kk !== t.kind)
          .map(
            ([kk, s]) =>
              `<option value="${kk}"${kk === t.to ? " selected" : ""}>${s.n} (${t.arms.includes("N") ? "unten" : "rechts"})</option>`
          )
          .join("")}</select></div>`;
      }
    }
    if (S4 && t && t.type === "strasse" && t.arms.length >= 3)
      html += `<div class="frow"><span class="lab">Stopp-Tafel bei</span><span class="seg">${t.arms.map(d => `<button type="button" data-stop="${d}" aria-pressed="${t.stops.includes(d)}">${SIDE_DE[d]}</button>`).join("")}</span></div>
      <div class="frow"><span class="lab">Hauptstrasse</span><span class="seg">${t.arms.map(d => `<button type="button" data-prio="${d}" aria-pressed="${t.prio.includes(d)}">${SIDE_DE[d]}</button>`).join("")}</span></div>
      <div class="frow"><span class="lab">Regel</span><span class="seg"><button type="button" data-regel="rechts" aria-pressed="${t.regel !== "frei"}">Rechtsvortritt / Tafeln</button><button type="button" data-regel="frei" aria-pressed="${t.regel === "frei"}">absprechen</button></span></div>`;
    if (S4 && t && t.type === "strasse" && t.arms.length < 3)
      html += `<p class="meta">Vortritt und Tafeln gibt es bei Kreuzungen und Einmündungen.</p>`;
    if (S2 && t && t.type === "gleis") {
      const curve = OPP[t.arms[0]] !== t.arms[1];
      html += `<div class="frow"><span class="lab">Form</span><span class="seg"><button type="button" data-gform="g" aria-pressed="${!curve}">Gerade</button><button type="button" data-gform="k" aria-pressed="${curve}">Kurve</button></span><button type="button" id="iGRot">↻ drehen</button></div>
      <div class="frow"><label for="iStation">Bahnhof</label><input id="iStation" value="${esc(t.station || "")}" placeholder="Name, z.B. Seebach" size="12"></div>
      ${curve ? "" : `<div class="frow"><span class="lab">Über Wasser</span><span class="seg"><button type="button" data-gbr="" aria-pressed="${!t.bridge}">nein</button><button type="button" data-gbr="1" aria-pressed="${!!t.bridge}">Eisenbahnbrücke</button></span></div>`}`;
    }
    if (S2 && t && (t.type === "parkplatz" || t.type === "busbahnhof")) {
      const z = t.zuf || "";
      html += `<div class="frow"><span class="lab">Zufahrt</span><span class="seg">${[
        ["N", "↑ oben"],
        ["E", "→ rechts"],
        ["S", "↓ unten"],
        ["W", "← links"]
      ]
        .map(([d, l]) => `<button type="button" data-zuf="${d}" aria-pressed="${z.includes(d)}">${l}</button>`)
        .join("")}</span></div><p class="meta">Eine bis vier Seiten. Ohne Angabe: zur nächsten Strasse.</p>`;
    }
    if (S2 && t && t.type === "wasser")
      html += `<div class="frow"><span class="lab">Richtung</span><span class="seg">${[
        ["NS", "│ senkrecht"],
        ["EW", "─ waagrecht"],
        ["NE", "└ Kurve"],
        ["SE", "┌ Kurve"],
        ["SW", "┐ Kurve"],
        ["NW", "┘ Kurve"]
      ]
        .map(([a, l]) => `<button type="button" data-axis="${a}" aria-pressed="${t.axis === a}">${l}</button>`)
        .join("")}</span></div>`;
    if (t && t.type === "strasse") {
      const here = M.places.filter(p => p.x === x && p.y === y),
        hh = M.halts.filter(p => p.x === x && p.y === y);
      if (S3)
        html += `<div class="frow"><span class="lab">Orte hier</span><span>${here.map(p => `<span class="tag">${esc(p.name)} (${SIDE_DE[p.side]})</span>`).join(" ") || "–"}</span></div>
      <p class="meta">Orte setzt du mit dem Pinsel «Ort» direkt auf der Karte.</p>
      <div class="frow"><span class="lab">Haltestellen hier</span><span>${hh.map(p => `<span class="tag yel">${esc(p.name)} · ${esc(p.line)}</span>`).join(" ") || "–"}</span></div>
      <div class="frow"><label for="iHaltName">Haltestelle</label><input id="iHaltName" placeholder="Name, z.B. Post" size="10"><input id="iHaltLine" value="13" size="3" aria-label="Linie"><button type="button" id="iAddHalt">+ Haltestelle</button></div>`;
      if (S4)
        html += `<div class="frow"><span class="lab">Sperrungen hier</span><span>${(M.blocks || []).map((b, j) => (b.x === x && b.y === y ? `<span class="tag">${{ unfall: "Unfall", brand: "Brand", baustelle: "Baustelle" }[b.art]} ${fmtTime(b.from)}–${b.to == null ? (VT[b.need] ? VT[b.need].n : "?") : fmtTime(b.to)}${b.side ? " (" + SIDE_DE[b.side] + ")" : ""} <button type="button" data-blx="${j}" aria-label="entfernen">✕</button></span>` : "")).join(" ") || "–"}</span></div>
      <div class="frow"><label for="iBlA">Sperrung</label><select id="iBlA">${timeOpts(M.start + 1, false, M.start)}</select><select id="iBlB" aria-label="bis">${timeOpts(M.start + 5, false, M.start)}</select><select id="iBlS" aria-label="Spur"><option value="">ganze Strasse</option>${t.arms.map(d => `<option value="${d}">nur ${SIDE_DE[d]}</option>`).join("")}</select><select id="iBlK" aria-label="Art"><option value="unfall">Unfall</option><option value="brand">Brand</option><option value="baustelle">Baustelle</option></select><select id="iBlN" aria-label="Wer räumt?"><option value="">Ende nach Zeit</option><option value="polizei">räumt Polizei</option><option value="ambulanz">räumt Ambulanz</option><option value="feuerwehr">räumt Feuerwehr</option></select><button type="button" id="iAddBl">+ Sperrung</button></div>`;
    }
    /* Hindernisse im Takt (Stufe 3, intern 4): Fussgänger, Felsbrocken auf gerader Strasse, Schiff auf dem Wasser */
    const straight = t && t.type === "strasse" && t.arms.length === 2 && OPP[t.arms[0]] === t.arms[1],
      onWater = t && (t.type === "wasser" || (t.type === "strasse" && t.kind === "brücke"));
    if (S4 && (straight || onWater)) {
      const here = (M.dyn || [])
        .map((d, j) => [d, j])
        .filter(([d]) =>
          d.art === "schiff" ? onWater && ((d.a[0] === x && d.a[1] === y) || (d.b[0] === x && d.b[1] === y)) : d.x === x && d.y === y
        );
      html += `<div class="frow"><span class="lab">Im Takt</span><span>${here.map(([d, j]) => `<span class="tag">${{ fuss: "Fussgänger", fels: "Felsbrocken", schiff: "Schiff" }[d.art]} ab <select data-dt="${j}">${timeOpts(d.t0, false, M.start)}</select>${d.art === "fels" ? ` alle <input data-de="${j}" type="number" min="5" max="40" value="${d.every}" style="width:3.2em">` : ` Pause <input data-dp="${j}" type="number" min="1" max="20" value="${d.p || 5}" style="width:3.2em">`} <button type="button" data-dx="${j}" aria-label="entfernen">✕</button></span>`).join(" ") || "–"}</span></div>
      <div class="frow"><span class="lab"></span><span class="seg">${straight && t.kind !== "brücke" ? `<button type="button" data-dadd="fuss">+ Fussgänger (Zebrastreifen)</button><button type="button" data-dadd="fels">+ Felsbrocken</button>` : ""}${onWater ? `<button type="button" data-dadd="schiff">+ Schiff auf dem Fluss</button>` : ""}</span></div>`;
    }
    box.innerHTML = html;
    box.querySelectorAll("[data-dadd]").forEach(
      b =>
        (b.onclick = () => {
          const art = b.dataset.dadd;
          M.dyn = M.dyn || [];
          if (art === "fuss") {
            M.dyn.push({ art, x, y, t0: M.start + 1, n: 5, p: 5 });
            t.insel = true;
            t.eng = null;
            t.bay = null;
          } else if (art === "fels") M.dyn.push({ art, x, y, t0: M.start + 2, every: 12, von: null });
          else {
            const W2 = q => {
              const u = M.tiles[q[0] + "," + q[1]];
              return u && (u.type === "wasser" || (u.type === "strasse" && u.kind === "brücke") || (u.type === "gleis" && u.bridge));
            };
            const far = s0 => {
              const seen = { [s0.join()]: 1 },
                Q = [s0];
              let last = s0;
              while (Q.length) {
                const q = Q.shift();
                last = q;
                for (const d of Object.values(DIR)) {
                  const n = [q[0] + d[0], q[1] + d[1]];
                  if (W2(n) && !seen[n.join()]) {
                    seen[n.join()] = 1;
                    Q.push(n);
                  }
                }
              }
              return last;
            };
            const A = far([x, y]),
              B2 = far(A);
            if (A.join() === B2.join()) {
              X.say("Der Fluss ist zu kurz für ein Schiff.", "bad");
              return;
            }
            M.dyn.push({ art, a: A, b: B2, t0: M.start + 1, p: 5 });
          }
          commit(true);
        })
    );
    box.querySelectorAll("[data-dx]").forEach(
      b =>
        (b.onclick = () => {
          M.dyn.splice(+b.dataset.dx, 1);
          commit(true);
        })
    );
    box.querySelectorAll("[data-dt]").forEach(
      b =>
        (b.onchange = () => {
          M.dyn[+b.dataset.dt].t0 = +b.value;
          commit(true);
        })
    );
    box.querySelectorAll("[data-de]").forEach(
      b =>
        (b.onchange = () => {
          M.dyn[+b.dataset.de].every = Math.max(5, +b.value || 12);
          commit(true);
        })
    );
    box.querySelectorAll("[data-dp]").forEach(
      b =>
        (b.onchange = () => {
          M.dyn[+b.dataset.dp].p = Math.max(1, +b.value || 5);
          commit(true);
        })
    );
    box.querySelectorAll("[data-ty]").forEach(
      b =>
        (b.onclick = () => {
          const ty = b.dataset.ty;
          if (ty === "leer") delete M.tiles[k];
          else if (ty === "gleis") {
            M.tiles[k] = { x, y, type: "gleis", arms: ["N", "S"], station: null };
            fixRail(x, y);
          } else if (ty === "strasse")
            M.tiles[k] = {
              x,
              y,
              type: "strasse",
              kind: "hauptstrasse",
              arms: ["W", "E"],
              stops: [],
              prio: [],
              regel: "rechts",
              bay: null,
              to: null
            };
          else M.tiles[k] = { x, y, type: ty, axis: "NS" };
          if (ty !== "strasse") {
            M.places = M.places.filter(p => !(p.x === x && p.y === y));
            M.halts = M.halts.filter(p => !(p.x === x && p.y === y));
          }
          commit(true);
        })
    );
    bind("iRand", "click", () => {
      randomTile(x, y);
      commit(true);
    });
    if (!t) return;
    bind("iKind", "change", e => {
      t.kind = e.target.value;
      if (t.to === t.kind) t.to = null;
      commit(true);
    });
    box.querySelectorAll("[data-form]").forEach(
      b =>
        (b.onclick = () => {
          const base = FORMS.find(f => f[0] === b.dataset.form)[2];
          t.arms = base.slice();
          t.stops = [];
          t.prio = [];
          t.bay = null;
          t.to = null;
          t.rail = null;
          commit(true);
        })
    );
    bind("iRot", "click", () => {
      t.arms = rotArms(t.arms, 1);
      if (t.rail) t.rail = t.rail === "NS" ? "EW" : "NS";
      t.stops = rotArms(t.stops, 1);
      t.prio = rotArms(t.prio, 1);
      if (t.bay) t.bay = ROT[t.bay];
      commit(true);
    });
    box.querySelectorAll("[data-stop]").forEach(
      b =>
        (b.onclick = () => {
          const d = b.dataset.stop;
          t.stops = t.stops.includes(d) ? t.stops.filter(q => q !== d) : t.stops.concat(d);
          commit(true);
        })
    );
    box.querySelectorAll("[data-prio]").forEach(
      b =>
        (b.onclick = () => {
          const d = b.dataset.prio;
          t.prio = t.prio.includes(d) ? t.prio.filter(q => q !== d) : t.prio.concat(d);
          commit(true);
        })
    );
    box.querySelectorAll("[data-regel]").forEach(
      b =>
        (b.onclick = () => {
          t.regel = b.dataset.regel;
          commit(true);
        })
    );
    box.querySelectorAll("[data-bay]").forEach(
      b =>
        (b.onclick = () => {
          t.bay = b.dataset.bay || null;
          if (t.bay) {
            t.insel = false;
            t.eng = null;
          }
          commit(true);
        })
    );
    box.querySelectorAll("[data-axis]").forEach(
      b =>
        (b.onclick = () => {
          t.axis = b.dataset.axis;
          commit(true);
        })
    );
    box.querySelectorAll("[data-zuf]").forEach(
      b =>
        (b.onclick = () => {
          const d = b.dataset.zuf,
            z = new Set((t.zuf || "").split("").filter(Boolean));
          z.has(d) ? z.delete(d) : z.add(d);
          t.zuf =
            "NESW"
              .split("")
              .filter(q => z.has(q))
              .join("") || null;
          commit(true);
        })
    );
    box.querySelectorAll("[data-gbr]").forEach(
      b =>
        (b.onclick = () => {
          t.bridge = !!b.dataset.gbr;
          commit(true);
        })
    );
    box.querySelectorAll("[data-rail]").forEach(
      b =>
        (b.onclick = () => {
          t.rail = b.dataset.rail ? (t.arms.includes("N") ? "EW" : "NS") : null;
          commit(true);
        })
    );
    box.querySelectorAll("[data-gform]").forEach(
      b =>
        (b.onclick = () => {
          t.arms = b.dataset.gform === "g" ? ["N", "S"] : ["E", "S"];
          commit(true);
        })
    );
    bind("iGRot", "click", () => {
      t.arms = rotArms(t.arms, 1);
      commit(true);
    });
    bind("iStation", "change", e => {
      t.station = e.target.value.trim() || null;
      commit(true);
    });
    box.querySelectorAll("[data-obst]").forEach(
      b =>
        (b.onclick = () => {
          const o = b.dataset.obst;
          t.insel = o === "insel";
          t.eng = o && o !== "insel" ? o : null;
          if (o) t.bay = null;
          commit(true);
        })
    );
    box.querySelectorAll("[data-krs]").forEach(
      b =>
        (b.onclick = () => {
          t.kreisel = !!b.dataset.krs;
          if (t.kreisel) {
            /* im Kreisel gibt es keine Tafeln, keine Insel und keinen Bahnübergang */
            t.prio = [];
            t.stops = [];
            t.insel = false;
            t.eng = null;
            t.rail = null;
            t.quer = null;
          }
          commit(true);
          if (t.kreisel)
            X.say(
              "Kreisel: Man fährt rechts hinein und gegen den Uhrzeigersinn rundherum. Wer drin ist, hat Vortritt. Wenden geht auch.",
              "good"
            );
        })
    );
    box.querySelectorAll("[data-zwei]").forEach(
      b =>
        (b.onclick = () => {
          t.zwei = b.dataset.zwei;
          commit(true);
        })
    );
    box.querySelectorAll("[data-tun]").forEach(
      b =>
        (b.onclick = () => {
          t.tunnel = !!b.dataset.tun;
          commit(true);
        })
    );
    box.querySelectorAll("[data-bus]").forEach(
      b =>
        (b.onclick = () => {
          t.bus = b.dataset.bus || null;
          t.velo = !!(t.bus && b.dataset.velo);
          commit(true);
        })
    );
    box.querySelectorAll("[data-blx]").forEach(
      b =>
        (b.onclick = () => {
          M.blocks.splice(+b.dataset.blx, 1);
          commit(true);
        })
    );
    bind("iAddBl", "click", () => {
      if (!M.blocks) M.blocks = [];
      const a = +X.$("iBlA").value,
        b2 = +X.$("iBlB").value;
      const nd = X.$("iBlN").value || null;
      M.blocks.push({
        x,
        y,
        from: Math.min(a, b2),
        to: nd ? null : Math.max(a, b2) + (a === b2 ? 1 : 0),
        side: X.$("iBlS").value || null,
        art: X.$("iBlK").value,
        need: nd
      });
      if (nd && !M.vehicles.some(v => v.key === nd))
        M.vehicles.push({
          key: nd,
          line: "",
          person: "Blaulicht",
          from: M.places[0] ? M.places[0].name : "",
          to: M.places[1] ? M.places[1].name : "",
          via: [],
          deadline: null,
          intent: "Räumt die Sperrung."
        });
      commit(true);
    });
    bind("iTo", "change", e => {
      t.to = e.target.value || null;
      commit(true);
    });
    bind("iQuer", "change", e => {
      t.quer = e.target.value || null;
      commit(true);
    });
    bind("iAddPlace", "click", () => {
      const tt = M.tiles[x + "," + y];
      if (tt && tt.type === "strasse" && tt.arms.length === 1) {
        X.say("Auf dem Wendeplatz darf kein Ort stehen.", "bad");
        return;
      }
      if (tt && tt.bay === X.$("iSide").value) {
        X.say("Dort ist die Ausweichstelle. Wähle die andere Seite.", "bad");
        return;
      }
      let n = X.$("iPlace").value;
      let k2 = 2;
      while (allNames().includes(n)) n = X.$("iPlace").value + " " + k2++;
      M.places.push({ name: n, x, y, side: X.$("iSide").value });
      commit(true);
    });
    bind("iAddHalt", "click", () => {
      let n = X.$("iHaltName").value.trim() || "Halt";
      let k2 = 2;
      const base = n;
      while (allNames().includes(n)) n = base + " " + k2++;
      const line = X.$("iHaltLine").value.trim() || "13";
      M.halts.push({ name: n, line, x, y });
      if (!M.lines[line]) M.lines[line] = [];
      M.lines[line].push(n);
      commit(true);
    });
  }
  function drawLists() {
    drawJobs();
    // Orte und Haltestellen
    const pl = X.$("bPlaces");
    pl.innerHTML = "";
    M.places.forEach((p, i) => {
      const r = h("div", { class: "row" });
      r.innerHTML = `<span class="tag">Ort</span><input id="pN${i}" value="${esc(p.name)}" size="12" aria-label="Name"><span class="meta">${E.kachelName(p.x, p.y)} · ${SIDE_DE[p.side]}</span><button type="button" id="pX${i}" aria-label="entfernen">✕</button>`;
      pl.appendChild(r);
      bind("pN" + i, "change", e => {
        const old = p.name,
          nw = e.target.value.trim() || old;
        p.name = nw;
        M.vehicles.forEach(v => {
          if (v.from === old) v.from = nw;
          if (v.to === old) v.to = nw;
        });
        Object.values(M.lines).forEach(l =>
          l.forEach((n, j) => {
            if (n === old) l[j] = nw;
          })
        );
        commit(true);
      });
      bind("pX" + i, "click", () => {
        M.places.splice(i, 1);
        commit(true);
      });
    });
    M.halts.forEach((p, i) => {
      const r = h("div", { class: "row" });
      r.innerHTML = `<span class="tag yel">Halt ${esc(p.line)}</span><input id="hN${i}" value="${esc(p.name)}" size="12" aria-label="Name"><span class="meta">${E.kachelName(p.x, p.y)}</span><button type="button" id="hX${i}" aria-label="entfernen">✕</button>`;
      pl.appendChild(r);
      bind("hN" + i, "change", e => {
        const old = p.name,
          nw = e.target.value.trim() || old;
        p.name = nw;
        Object.values(M.lines).forEach(l =>
          l.forEach((n, j) => {
            if (n === old) l[j] = nw;
          })
        );
        commit(true);
      });
      bind("hX" + i, "click", () => {
        M.halts.splice(i, 1);
        Object.values(M.lines).forEach(l => {
          for (let j = l.length - 1; j >= 0; j--) if (l[j] === p.name) l.splice(j, 1);
        });
        commit(true);
      });
    });
    // Linien
    const ll = X.$("bLines");
    ll.innerHTML = "";
    Object.entries(M.lines).forEach(([ln, stops]) => {
      const loop = stops.length > 2 && stops[0] === stops[stops.length - 1],
        core = loop ? stops.slice(0, -1) : stops;
      const r = h("div", { class: "vcard box" });
      r.innerHTML = `<div class="vtop"><b class="hand">Linie ${esc(ln)}</b><label class="rk"><input type="checkbox" id="lR${ln}" ${loop ? "checked" : ""}> Rundkurs</label><button type="button" id="lX${ln}" aria-label="Linie entfernen">✕</button></div>
      <ol class="stops">${core.map((n, j) => `<li${E.viaKachel(n) ? ' class="via"' : ""}><span>${E.viaKachel(n) ? `↝ ${esc(n)} <span class="meta">(ohne Halt)</span>` : esc(n)}</span><span class="ctl"><button type="button" data-up="${j}" ${j ? "" : "disabled"} aria-label="früher">↑</button><button type="button" data-dn="${j}" ${j < core.length - 1 ? "" : "disabled"} aria-label="später">↓</button><button type="button" data-rm="${j}" aria-label="entfernen">✕</button></span></li>`).join("")}</ol>
      <div class="frow"><select id="lA${ln}" aria-label="Halt hinzufügen">${nameOpts("")}</select><button type="button" id="lAB${ln}">+ Halt</button></div>
      <div class="frow"><button type="button" id="lV${ln}" title="Der Bus fährt über diese Kachel. So legst du fest, welche Strassen er nimmt.">↝ + über Kachel</button><span class="meta">Dann auf der Karte die Strasse antippen und mit ↑ ↓ an die richtige Stelle schieben.</span></div>`;
      ll.appendChild(r);
      const save = a => {
        M.lines[ln] = X.$("lR" + ln).checked && a.length > 1 ? a.concat(a[0]) : a;
        commit(true);
      };
      bind("lR" + ln, "change", () => save(core));
      bind("lX" + ln, "click", () => {
        delete M.lines[ln];
        commit(true);
      });
      bind("lAB" + ln, "click", () => save(core.concat(X.$("lA" + ln).value)));
      bind("lV" + ln, "click", () => {
        X.say(`Linie ${ln}: Tippe auf der Karte die Strasse an, über die der Bus fahren soll.`, "good");
        viaPick = (x, y) => {
          const t = M.tiles[x + "," + y];
          if (!t || t.type !== "strasse") {
            X.say("Dort ist keine Strasse. Tippe eine Strassenkachel an.", "bad");
            return false;
          }
          /* vor dem letzten Halt einfügen (beim Rundkurs vor der Rückkehr), sonst ans Ende */
          const a = core.slice(),
            at = a.length > 1 ? a.length - (X.$("lR" + ln).checked ? 0 : 1) : a.length;
          a.splice(at, 0, "über " + E.kachelName(x, y));
          save(a);
          X.say(`Linie ${ln} fährt jetzt über Kachel ${E.kachelName(x, y)}. Mit ↑ ↓ an die richtige Stelle schieben.`, "good");
          return true;
        };
      });
      r.querySelectorAll("[data-up]").forEach(
        b =>
          (b.onclick = () => {
            const j = +b.dataset.up,
              a = core.slice();
            [a[j - 1], a[j]] = [a[j], a[j - 1]];
            save(a);
          })
      );
      r.querySelectorAll("[data-dn]").forEach(
        b =>
          (b.onclick = () => {
            const j = +b.dataset.dn,
              a = core.slice();
            [a[j + 1], a[j]] = [a[j], a[j + 1]];
            save(a);
          })
      );
      r.querySelectorAll("[data-rm]").forEach(
        b =>
          (b.onclick = () => {
            const a = core.slice();
            a.splice(+b.dataset.rm, 1);
            save(a);
          })
      );
    });
    // Automatischer Verkehr
    const kl = X.$("bVk");
    if (kl) {
      kl.innerHTML = "";
      const ex = X.Wd && E.edgeExits ? E.edgeExits(X.Wd) : [],
        ptOpts = sel_ => {
          const names = allNames(),
            rand = ex.map(([x, y]) => [x + " " + y, "Rand bei " + E.kachelName(x, y)]);
          let h_ = "";
          if (sel_ && !names.includes(sel_) && !rand.some(r => r[0] === sel_)) h_ += `<option selected>${esc(sel_)}</option>`;
          h_ += names.map(n => `<option${n === sel_ ? " selected" : ""}>${esc(n)}</option>`).join("");
          if (rand.length)
            h_ += `<optgroup label="Kartenrand">${rand.map(([v, t]) => `<option value="${v}"${v === sel_ ? " selected" : ""}>${t}</option>`).join("")}</optgroup>`;
          return h_;
        };
      (M.verkehr || []).forEach((raw, i) => {
        const v = vkParse(raw),
          save = () => {
            M.verkehr[i] = vkFormat(v, M.start);
            commit(true);
          },
          r = h("div", { class: "vcard box" });
        if (v.art !== "zufall" && v.pts.length < 2) v.pts = v.pts.concat(allNames().slice(0, 2)).slice(0, 2);
        r.innerHTML = `<div class="vtop"><b class="hand">Verkehr</b><select id="kT${i}" aria-label="Fahrzeug">${VK_ARTEN.map(k => `<option value="${k}"${k === v.key ? " selected" : ""}>${E.VT[k].n}</option>`).join("")}</select><button type="button" id="kX${i}" aria-label="Verkehr entfernen">✕</button></div>
        <div class="frow"><span class="lab">Weg</span><span class="seg"><button type="button" data-kart="weg" aria-pressed="${v.art === "weg"}">von → nach</button><button type="button" data-kart="rund" aria-pressed="${v.art === "rund"}">Rundkurs</button><button type="button" data-kart="zufall" aria-pressed="${v.art === "zufall"}">zufällig</button></span></div>
        ${
          v.art === "zufall"
            ? `<p class="meta">Jedes Fahrzeug kommt an einem Kartenrand herein und fährt zu einem anderen hinaus (${ex.length} Strassen am Rand).</p>`
            : v.pts
                .map(
                  (p_, k) =>
                    `<div class="frow"><label for="kP${i}_${k}">${v.art === "rund" ? "Station " + (k + 1) : k === 0 ? "von" : k === v.pts.length - 1 ? "nach" : "über"}</label><select id="kP${i}_${k}">${ptOpts(p_)}</select>${v.pts.length > 2 ? `<button type="button" class="small" id="kPx${i}_${k}" aria-label="entfernen">✕</button>` : ""}</div>`
                )
                .join("") +
              `<div class="frow"><span class="lab"></span><button type="button" class="small" id="kPp${i}">+ ${v.art === "rund" ? "Station" : "über einen Ort"}</button></div>`
        }
        <div class="frow"><label for="kF${i}">ab</label><select id="kF${i}">${timeOpts(v.from, false, M.start)}</select></div>
        <div class="frow"><label for="kE${i}">Abstand</label><select id="kE${i}"><option value="0"${!v.every ? " selected" : ""}>nur einmal</option>${[1, 2, 3, 4, 5, 6, 8, 10, 15, 20, 30].map(n => `<option value="${n}"${n === v.every ? " selected" : ""}>alle ${n} Min.</option>`).join("")}</select></div>
        ${
          v.every
            ? `<div class="frow"><label for="kU${i}">bis</label><select id="kU${i}"><option value="immer"${v.immer ? " selected" : ""}>immer wieder</option>${timeOpts(v.immer ? null : v.until != null ? v.until : v.from + 30, false, M.start).replace(/<option value="([^"]*)"/g, '<option value="$1"')}</select></div>`
            : ""
        }
        ${v.art !== "zufall" ? `<div class="frow"><label for="kH${i}">Halt</label><select id="kH${i}">${[0, 1, 2, 3, 5].map(n => `<option value="${n}"${n === v.halt ? " selected" : ""}>${n ? n + (n === 1 ? " Runde" : " Runden") + " an jeder Station" : "ohne Halt"}</option>`).join("")}</select></div>` : ""}`;
        kl.appendChild(r);
        bind("kT" + i, "change", e => ((v.key = e.target.value), save()));
        bind("kX" + i, "click", () => {
          M.verkehr.splice(i, 1);
          commit(true);
        });
        r.querySelectorAll("[data-kart]").forEach(b =>
          b.addEventListener("click", () => {
            v.art = b.dataset.kart;
            if (v.art === "rund" && !v.halt) v.halt = 1;
            if (v.art === "rund") {
              /* ein Bus im Kreis genügt meistens; mehr über «Abstand» */
              v.every = 0;
              v.immer = false;
            }
            if (v.art === "rund" && (v.pts.length < 2 || !v.pts.every(n => M.halts.some(q => q.name === n)))) {
              /* Rundkurs: am liebsten über die Bushaltestellen */
              const hs = M.halts.map(q => q.name);
              if (hs.length >= 2) v.pts = hs.slice(0, 3);
            }
            if (v.art !== "zufall" && v.pts.length < 2) v.pts = allNames().slice(0, v.art === "rund" ? 3 : 2);
            save();
          })
        );
        v.pts.forEach((p_, k) => {
          bind(`kP${i}_${k}`, "change", e => ((v.pts[k] = e.target.value), save()));
          bind(`kPx${i}_${k}`, "click", () => (v.pts.splice(k, 1), save()));
        });
        bind("kPp" + i, "click", () => {
          const nm = allNames().find(n => !v.pts.includes(n)) || allNames()[0];
          if (!nm) return X.say("Setze zuerst Orte an die Strasse (Pinsel «Ort»).", "bad");
          if (v.art === "rund") v.pts.push(nm);
          else v.pts.splice(v.pts.length - 1, 0, nm);
          save();
        });
        bind("kF" + i, "change", e => ((v.from = +e.target.value), save()));
        bind("kE" + i, "change", e => {
          v.every = +e.target.value;
          if (!v.every) v.immer = false;
          save();
        });
        bind("kU" + i, "change", e => {
          v.immer = e.target.value === "immer";
          if (!v.immer) v.until = +e.target.value;
          save();
        });
        bind("kH" + i, "change", e => ((v.halt = +e.target.value), save()));
      });
      if (!(M.verkehr || []).length)
        kl.innerHTML = `<p class="hintline">Noch kein Verkehr. «+ Verkehr» fügt ein graues Auto hinzu, das zufällig durch die Welt fährt.</p>`;
    }
    // Züge
    const tl = X.$("bTrains");
    if (tl) {
      tl.innerHTML = "";
      const ends = railEnds();
      (M.trains || []).forEach((z, i) => {
        const r = h("div", { class: "vcard box" }),
          opt = sel_ =>
            ends
              .map(
                e =>
                  `<option value="${e}"${e === sel_.join(",") ? " selected" : ""}>Kachel ${E.kachelName(+e.split(",")[0], +e.split(",")[1])}</option>`
              )
              .join("");
        r.innerHTML = `<div class="vtop"><b class="hand">Zug</b><input id="zN${i}" value="${esc(z.name)}" size="8" aria-label="Name"><button type="button" id="zX${i}" aria-label="Zug entfernen">✕</button></div>
        <div class="frow"><label for="zD${i}">${M.tiles[z.a[0] + "," + z.a[1]] && railStationOnTrack(z) ? "fährt im Bahnhof ab" : "kommt"} um</label><select id="zD${i}">${timeOpts(z.dep, false, M.start)}</select></div>
        <div class="frow"><label for="zA${i}">kommt von</label><select id="zA${i}">${opt(z.a)}</select></div><div class="frow"><label for="zB${i}">fährt nach</label><select id="zB${i}">${opt(z.b)}</select></div>`;
        tl.appendChild(r);
        bind("zN" + i, "change", e => {
          z.name = (e.target.value.trim() || "Zug").replace(/\|/g, "/");
          commit(true);
        });
        bind("zX" + i, "click", () => {
          M.trains.splice(i, 1);
          commit(true);
        });
        bind("zD" + i, "change", e => {
          z.dep = +e.target.value;
          commit(false, true);
        });
        bind("zA" + i, "change", e => {
          z.a = e.target.value.split(",").map(Number);
          commit(true);
        });
        bind("zB" + i, "change", e => {
          z.b = e.target.value.split(",").map(Number);
          commit(true);
        });
      });
      if (!ends.length) tl.innerHTML = `<p class="hintline">Für einen Zug braucht es ein Gleis, das am Kartenrand beginnt und endet.</p>`;
    }
    // Fahrzeuge
    const vl = X.$("bVehs");
    vl.innerHTML = "";
    M.vehicles.forEach((v, i) => {
      const isLine = /bus|tram/.test(v.key),
        r = h("div", { class: "vcard box" });
      r.style.setProperty("--pc", `var(${pvar(i)})`);
      r.innerHTML = `<div class="vtop"><span class="vmini" id="vm${i}"></span><select id="vT${i}" aria-label="Fahrzeugart">${Object.entries(
        VT
      )
        .filter(([, tt]) => !tt.rail)
        .map(([kk, tt]) => `<option value="${kk}"${kk === v.key ? " selected" : ""}>${kk === "kies" ? "Kiesfahrzeug" : tt.n}</option>`)
        .join("")}</select><button type="button" id="vX${i}" aria-label="Fahrzeug entfernen">✕</button></div>
      <div class="frow"><label for="vP${i}">Person</label><input id="vP${i}" value="${esc(v.person)}"></div>
      ${
        isLine
          ? `<div class="frow"><label for="vL${i}">Linie</label><select id="vL${i}"><option value="">ohne Linie</option>${Object.keys(
              M.lines
            )
              .map(l => `<option${l === v.line ? " selected" : ""}>${esc(l)}</option>`)
              .join("")}</select></div>`
          : ""
      }
      ${
        isLine && v.line
          ? `<p class="meta">Fährt die Linie ${esc(v.line)} ab.</p>`
          : `<div class="frow"><label for="vF${i}">von</label><select id="vF${i}">${nameOpts(v.from)}</select></div>
        ${(v.via || []).map((w, k) => `<div class="frow"><label for="vV${i}_${k}">über</label><select id="vV${i}_${k}">${nameOpts(w)}</select><button type="button" class="small" id="vVx${i}_${k}" aria-label="Halt entfernen">✕</button></div>`).join("")}
        <div class="frow"><label for="vZ${i}">nach</label><select id="vZ${i}">${nameOpts(v.to)}</select><button type="button" class="small" id="vVp${i}" title="Noch einen Ort dazwischen besuchen">+ Halt</button></div>
        <div class="frow"><span class="lab"></span><label class="chk"><input type="checkbox" id="vB${i}"${istZurueck(v) ? " checked" : ""}> ↩ danach zurück zum Start</label></div>`
      }
      <div class="frow"><label for="vD${i}">bis</label><select id="vD${i}">${timeOpts(v.deadline, true, M.start)}</select></div>
      <div class="frow wide"><label for="vI${i}">Absicht</label><input id="vI${i}" value="${esc(v.intent || "")}" placeholder="Warum muss diese Person dorthin?"></div>
`;
      vl.appendChild(r);
      X.$("vm" + i).appendChild(miniVehicle(v.key, i, 110));
      bind("vT" + i, "change", e => {
        v.key = e.target.value;
        if (!/bus|tram/.test(v.key)) v.line = "";
        commit(true);
      });
      bind("vX" + i, "click", () => {
        M.vehicles.splice(i, 1);
        commit(true);
      });
      bind("vP" + i, "input", e => {
        v.person = e.target.value || "Person";
        commit();
      });
      bind("vL" + i, "change", e => {
        v.line = e.target.value;
        commit(true);
      });
      bind("vF" + i, "change", e => {
        const back = istZurueck(v);
        v.from = e.target.value;
        if (back) v.to = v.from;
        commit(false, true);
      });
      bind("vB" + i, "change", e => {
        if (e.target.checked && v.to === v.from) {
          X.say("Wähle zuerst ein Ziel, das nicht der Start ist.", "bad");
          e.target.checked = false;
          return;
        }
        setZurueck(v, e.target.checked);
        commit(true);
      });
      bind("vZ" + i, "change", e => {
        v.to = e.target.value;
        commit(false, true);
      });
      (v.via || []).forEach((w, k) => {
        bind(`vV${i}_${k}`, "change", e => {
          v.via[k] = e.target.value;
          commit(false, true);
        });
        bind(`vVx${i}_${k}`, "click", () => {
          v.via.splice(k, 1);
          commit(true);
        });
      });
      bind("vVp" + i, "click", () => {
        const nm = allNames().find(n => n !== v.from && n !== v.to && !(v.via || []).includes(n));
        if (!nm) {
          X.say("Es gibt keinen weiteren Ort. Setze zuerst einen Ort auf die Karte.", "bad");
          return;
        }
        v.via = (v.via || []).concat([nm]);
        commit(true);
      });
      bind("vD" + i, "change", e => {
        v.deadline = e.target.value === "" ? null : +e.target.value;
        commit(false, true);
      });
      bind("vI" + i, "input", e => {
        v.intent = e.target.value.replace(/\|/g, "/");
        commit();
      });
    });
    const tl2 = X.$("bTimes");
    if (tl2) tl2.innerHTML = "";
    const vp = X.$("bVehPal");
    vp.innerHTML = "";
    Object.entries(VT)
      .filter(([, tt]) => !tt.rail)
      .forEach(([kk, tt]) => {
        const b = h("button", { class: "tile veh", type: "button" });
        b.appendChild(miniVehicle(kk, M.vehicles.length, 100));
        const lb = h("b");
        lb.textContent = kk === "kies" ? "Kiesfahrzeug" : tt.n;
        b.appendChild(lb);
        b.onclick = () => {
          const names = allNames(),
            n = M.vehicles.length,
            isLine = /bus|tram/.test(kk),
            line = isLine ? Object.keys(M.lines)[0] || "" : "";
          M.vehicles.push({
            key: kk,
            line,
            person: "Person " + String.fromCharCode(65 + n),
            from: names[0] || "",
            to: names[1] || names[0] || "",
            deadline: M.start + 15,
            intent: ""
          });
          commit(true);
        };
        vp.appendChild(b);
      });
  }
  /* Fahrzeug auf der Karte antippen: kurz ändern, wie bei der Strasse */
  function vehPop(i, e) {
    const v = M.vehicles[i];
    if (!v) return;
    BPOP(
      e,
      `<div class="frow"><label>Fahrzeug</label><select id="pT">${Object.entries(VT)
        .filter(([, tt]) => !tt.rail)
        .map(([kk, tt]) => `<option value="${kk}"${kk === v.key ? " selected" : ""}>${tt.n}</option>`)
        .join("")}</select></div>
    <div class="frow"><label>Person</label><input id="pP" value="${esc(v.person)}"></div>
    ${
      v.line
        ? `<p class="meta">Fährt die Linie ${esc(v.line)}.</p>`
        : `<div class="frow"><label>von</label><select id="pF">${nameOpts(v.from)}</select></div>
      ${(v.via || []).map((w, k) => `<div class="frow"><label>über</label><select id="pV${k}">${nameOpts(w)}</select><button type="button" class="small" id="pVx${k}" aria-label="Halt entfernen">✕</button></div>`).join("")}
      <div class="frow"><label>nach</label><select id="pZ">${nameOpts(v.to)}</select></div>
      <div class="frow"><span class="lab"></span><button type="button" class="small" id="pVp">+ über einen Ort</button><label class="chk" title="Nach dem Ziel wieder zurück zum Start"><input type="checkbox" id="pB"${istZurueck(v) ? " checked" : ""}> ↩ zurück</label></div>`
    }
    <div class="frow"><label>bis</label><select id="pD">${timeOpts(v.deadline, true, M.start)}</select></div>
    <div class="opts"><button type="button" id="pOk">Fertig</button><button type="button" id="pX">Löschen</button></div>`,
      d => {
        const q = id => d.querySelector("#" + id);
        const take = () => {
          v.key = q("pT").value;
          v.person = q("pP").value.trim() || v.person;
          if (q("pF")) {
            const was = istZurueck(v);
            v.from = q("pF").value;
            v.to = was && q("pZ").value === v.to ? v.from : q("pZ").value;
            v.via = (v.via || []).map((w, k) => (q("pV" + k) ? q("pV" + k).value : w));
            if (q("pB") && q("pB").checked !== istZurueck(v) && !(q("pB").checked && v.to === v.from)) setZurueck(v, q("pB").checked);
          }
          v.deadline = q("pD").value === "" ? null : +q("pD").value;
        };
        q("pOk").onclick = () => {
          take();
          BPOPX();
          commit(true);
        };
        (v.via || []).forEach((w, k) => {
          const b = q("pVx" + k);
          if (b)
            b.onclick = () => {
              take();
              v.via.splice(k, 1);
              BPOPX();
              commit(true);
              setTimeout(() => vehPop(i, e), 40);
            };
        });
        if (q("pVp"))
          q("pVp").onclick = () => {
            take();
            const nm = allNames().find(n => n !== v.from && n !== v.to && !(v.via || []).includes(n));
            if (!nm) {
              X.say("Es gibt keinen weiteren Ort. Setze zuerst einen Ort an die Strasse (Pinsel «Ort»).", "bad");
              return;
            }
            v.via = (v.via || []).concat(nm);
            BPOPX();
            commit(true);
            X.say(`${v.person} fährt jetzt über ${nm}. Im Fenster kannst du den Ort ändern.`, "good");
            setTimeout(() => vehPop(i, e), 40);
          };
        q("pX").onclick = () => {
          M.vehicles.splice(i, 1);
          BPOPX();
          commit(true);
        };
      }
    );
  }
  function buildBuilder() {
    const own = X.isCustom(X.lvl);
    X.$("edbox").hidden = !own;
    X.$("edlocked").hidden = own;
    if (!own || !M) return;
    X.$("bName").value = M.name;
    X.$("bStart").innerHTML = timeOpts(M.start);
    X.$("bStory").value = M.story || "";
    X.$("bOutro").value = M.outro || "";
    X.$("bCols").textContent = M.cols;
    X.$("bRows").textContent = M.rows;
    if (sel && (sel[0] >= M.cols || sel[1] >= M.rows)) sel = null;
    drawSteps();
    drawBrushes();
    drawGrid();
    drawInspector();
    drawLists();
    updUndo();
  }
  X.$("bName").addEventListener("input", e => {
    M.name = e.target.value || "Welt";
    commit();
  });
  if (X.$("addJob")) X.$("addJob").onclick = () => addJob();
  if (X.$("bFeier"))
    X.$("bFeier").onchange = e => {
      M.feierabend = e.target.value;
      commit(false, true);
    };
  X.$("bStart").addEventListener("change", e => {
    /* Startzeit verschieben: Fristen, Sperrungen und Aufträge wandern mit */
    const d = +e.target.value - M.start,
      sh = t => (t == null || t === "" ? t : t + d);
    M.start = +e.target.value;
    (M.vehicles || []).forEach(v => (v.deadline = sh(v.deadline)));
    (M.blocks || []).forEach(b => ((b.from = sh(b.from)), (b.to = sh(b.to))));
    (M.jobs || []).forEach(j => {
      const st = M.start - d;
      if (E.parseTime(j[1]) != null) j[1] = fmtTime(E.timeAfter(E.parseTime(j[1]), st) + d);
      if (E.parseTime(j[4]) != null) j[4] = fmtTime(E.timeAfter(E.parseTime(j[4]), st) + d);
    });
    commit(false, true);
  });
  X.$("bStory").addEventListener("input", e => {
    M.story = e.target.value.replace(/\n/g, " ");
    commit();
  });
  X.$("bOutro").addEventListener("input", e => {
    M.outro = e.target.value.replace(/\n/g, " ");
    commit();
  });

  [
    ["bColsM", "cols", -1],
    ["bColsP", "cols", 1],
    ["bRowsM", "rows", -1],
    ["bRowsP", "rows", 1]
  ].forEach(
    ([id, k, d]) =>
      (X.$(id).onclick = () => {
        M[k] = Math.max(1, Math.min(k === "cols" ? 20 : 14, M[k] + d));
        commit(true);
      })
  );
  X.$("randWorld").onclick = () => randomWorldInto();
  if (X.$("addTrain")) X.$("addTrain").onclick = () => addTrain();
  if (X.$("addVk"))
    X.$("addVk").onclick = () => {
      const ex = X.Wd && E.edgeExits ? E.edgeExits(X.Wd) : [],
        nm = allNames();
      M.verkehr = M.verkehr || [];
      if (ex.length >= 2) M.verkehr.push(`Auto | zufällig | ${fmtTime(M.start + 1)} | alle 4 immer`);
      else if (nm.length >= 2) M.verkehr.push(`Auto | ${nm[0]} → ${nm[1]} | ${fmtTime(M.start + 1)} | alle 4 immer`);
      else return X.say("Für Verkehr braucht es zwei Orte oder zwei Strassen, die am Kartenrand hinausführen.", "bad");
      commit(true);
      X.say("Neuer Verkehr: unten bei «Automatischer Verkehr» einstellen (Weg, Abstand, wie lange).", "good");
    };
  /* Zug einsetzen. Geht nur mit einem Gleis von Kartenrand zu Kartenrand; sonst sagen, wo Gleis fehlt (Liste mit Kacheln). */
  function railGaps() {
    const out = [],
      seen = new Set();
    Object.values(M.tiles).forEach(t => {
      const a = mRailArms(t);
      if (!a || t.x >= M.cols || t.y >= M.rows) return;
      a.forEach(d => {
        const nx = t.x + DIR[d][0],
          ny = t.y + DIR[d][1];
        if (nx < 0 || ny < 0 || nx >= M.cols || ny >= M.rows) return;
        const b = mRailArms(M.tiles[nx + "," + ny]);
        if (b && b.includes(OPP[d])) return;
        const k = nx + "," + ny;
        if (!seen.has(k)) {
          seen.add(k);
          out.push({ x: nx, y: ny, from: [t.x, t.y], what: M.tiles[k] ? M.tiles[k].type : null });
        }
      });
    });
    return out;
  }
  function addTrain() {
    const ends = railEnds();
    if (ends.length >= 2) {
      if (!M.trains) M.trains = [];
      const n = M.trains.length + 1;
      M.trains.push({
        name: "S" + n,
        dep: M.start + 6 + (n - 1) * 4,
        a: ends[0].split(",").map(Number),
        b: ends[ends.length - 1].split(",").map(Number)
      });
      commit(true);
      X.say(
        `Zug S${n} fährt von Kachel ${E.kachelName(...ends[0].split(",").map(Number))} nach ${E.kachelName(...ends[ends.length - 1].split(",").map(Number))}. Abfahrt und Halt stellst du im Baukasten unten bei «Züge» ein.`,
        "good"
      );
      return { ok: true };
    }
    const any = Object.values(M.tiles).some(t => mRailArms(t));
    if (!any) {
      const t =
        "Für einen Zug braucht es zuerst ein Gleis: in Stufe 1 den Pinsel «🛤 Gleis» nehmen und von einem Kartenrand zum anderen ziehen.";
      X.say(t, "bad");
      return { ok: false, msg: t };
    }
    const g = railGaps(),
      NM = {
        park: "Park",
        wald: "Wald",
        wasser: "Wasser",
        berg: "Berg",
        stadt: "Stadt",
        parkplatz: "Parkplatz",
        busbahnhof: "Busbahnhof",
        strasse: "Strasse"
      };
    const t = g.length
      ? `Der Zug fährt auf dem Gleis von einem Kartenrand zum anderen. Hier hört das Gleis auf, es fehlt ein Stück: ${g
          .slice(0, 4)
          .map(q => `Kachel ${E.kachelName(q.x, q.y)}${q.what && NM[q.what] ? " (dort ist " + NM[q.what] + ")" : ""}`)
          .join(", ")}. Mit dem Pinsel «🛤 Gleis» dort weiterziehen.`
      : "Der Zug fährt auf dem Gleis von einem Kartenrand zum anderen. Das Gleis muss an zwei Rändern der Karte hinausführen. Mit dem Pinsel «🛤 Gleis» bis an den Rand ziehen.";
    X.say(t, "bad");
    return { ok: false, msg: t, gaps: g };
  }
  X.$("addLine").onclick = () => {
    let n = 1;
    while (M.lines[String(n)]) n++;
    M.lines[String(n)] = [];
    commit(true);
  };
  X.$("undoB").onclick = () => {
    flush();
    if (!undoS.length) return;
    redoS.push(X.getText(X.lvl));
    restore(undoS.pop());
    X.say("Rückgängig gemacht.");
  };
  X.$("redoB").onclick = () => {
    flush();
    if (!redoS.length) return;
    undoS.push(X.getText(X.lvl));
    restore(redoS.pop());
    X.say("Wiederhergestellt.");
  };
  /* Wird von loadLevel aufgerufen */
  function syncBuilder(P, keep) {
    if (keep) return;
    if (X.lvl !== bLvl) {
      undoS = [];
      redoS = [];
      sel = null;
      bLvl = X.lvl;
    }
    M = fromParsed(P);
    lastText = X.getText(X.lvl);
    buildBuilder();
  }
  /* Gleise: Randkacheln, Bahnhof auf der Strecke, Arme nachführen */
  function railEnds() {
    return Object.values(M.tiles)
      .filter(t => {
        const a = mRailArms(t);
        if (!a || t.x >= M.cols || t.y >= M.rows) return false;
        return a.some(d => {
          const nx = t.x + DIR[d][0],
            ny = t.y + DIR[d][1];
          return nx < 0 || ny < 0 || nx >= M.cols || ny >= M.rows;
        });
      })
      .sort((a, b) => a.y - b.y || a.x - b.x)
      .map(t => t.x + "," + t.y);
  }
  function railStationOnTrack(z) {
    return Object.values(M.tiles).some(t => t.type === "gleis" && t.station);
  }
  function fixRail(x, y) {
    const t = M.tiles[x + "," + y];
    if (!t || t.type !== "gleis") return;
    const nb = ["N", "E", "S", "W"].filter(d => {
      const n = M.tiles[x + DIR[d][0] + "," + (y + DIR[d][1])];
      if (!n) return false;
      if (n.type === "gleis") return true;
      const a = mRailArms(n);
      return a && a.includes(OPP[d]);
    });
    let arms;
    if (nb.length === 0) arms = t.arms && t.arms.length === 2 ? t.arms : ["N", "S"];
    else if (nb.length === 1) arms = [nb[0], OPP[nb[0]]];
    else {
      const st = nb.find(d => nb.includes(OPP[d]));
      arms = st ? [st, OPP[st]] : nb.slice(0, 2);
    }
    t.arms = arms;
  }

  /* ---------- Pinsel und Zufall ---------- */
  let viaPick = null; /* Linie: nächste angetippte Kachel wird ein Wegpunkt «über …» */
  let brush = "select",
    brushKind = "hauptstrasse",
    painting = false,
    paintedAny = false;
  const inside = (x, y) => x >= 0 && y >= 0 && x < M.cols && y < M.rows;
  const isRoad = (x, y) => {
    const t = M.tiles[x + "," + y];
    return !!t && t.type === "strasse";
  };
  function fixTile(x, y) {
    const t = M.tiles[x + "," + y];
    if (!t || t.type !== "strasse") return;
    let arms = ["N", "E", "S", "W"].filter(
      d => isRoad(x + DIR[d][0], y + DIR[d][1]) || (!inside(x + DIR[d][0], y + DIR[d][1]) && (t.arms || []).includes(d))
    );
    if (arms.length === 0) arms = t.arms && t.arms.length ? t.arms : ["W", "E"];
    else if (arms.length === 1) arms = [arms[0], OPP[arms[0]]];
    t.arms = arms;
    t.stops = (t.stops || []).filter(d => arms.includes(d));
    t.prio = (t.prio || []).filter(d => arms.includes(d));
    const straight = arms.length === 2 && OPP[arms[0]] === arms[1];
    if (!straight) {
      t.bay = null;
      t.to = null;
      t.rail = null;
      t.insel = false;
      t.eng = null;
      t.tunnel = false;
    } else if (t.rail && arms.join("").replace(/[^NS]/g, "").length === (t.rail === "NS" ? 2 : 0)) t.rail = null;
    if (arms.length < 3) t.regel = "rechts";
  }
  /* Strassen verbinden sich nur entlang des gemalten Strichs (und mit offenen Enden, die genau hierher zeigen).
   So können zwei gerade Strassen nebeneinander liegen, ohne dass Kreuzungen entstehen. */
  let strokePrev = null;
  const ORDER = ["N", "E", "S", "W"];
  function realArms(x, y) {
    const t = M.tiles[x + "," + y];
    if (!t || t.type !== "strasse") return [];
    return (t.arms || []).filter(d => {
      const nx = x + DIR[d][0],
        ny = y + DIR[d][1];
      if (!inside(nx, ny)) return true;
      const n = M.tiles[nx + "," + ny];
      return !!n && n.type === "strasse" && (n.arms || []).includes(OPP[d]);
    });
  }
  function setArms(x, y, list) {
    const t = M.tiles[x + "," + y];
    if (!t || t.type !== "strasse") return;
    let arms = ORDER.filter(d => list.includes(d));
    if (arms.length === 0) arms = t.arms && t.arms.length === 2 ? t.arms : ["W", "E"];
    else if (arms.length === 1) arms = [arms[0], OPP[arms[0]]];
    t.arms = ORDER.filter(d => arms.includes(d));
    t.stops = (t.stops || []).filter(d => t.arms.includes(d));
    t.prio = (t.prio || []).filter(d => t.arms.includes(d));
    const straight = t.arms.length === 2 && OPP[t.arms[0]] === t.arms[1];
    if (!straight) {
      t.bay = null;
      t.to = null;
      t.rail = null;
      t.insel = false;
      t.eng = null;
      t.tunnel = false;
    } else if (t.rail && t.arms.join("").replace(/[^NS]/g, "").length === (t.rail === "NS" ? 2 : 0)) t.rail = null;
    if (t.arms.length < 3) t.regel = "rechts";
  }
  const normTile = (x, y) => setArms(x, y, realArms(x, y));
  function link(x, y, d) {
    setArms(x, y, realArms(x, y).concat(d));
  }
  function connectRoad(x, y) {
    const t = M.tiles[x + "," + y];
    if (!t || t.type !== "strasse") return;
    if (strokePrev && Math.abs(strokePrev[0] - x) + Math.abs(strokePrev[1] - y) === 1 && isRoad(strokePrev[0], strokePrev[1])) {
      const d = ORDER.find(q => x + DIR[q][0] === strokePrev[0] && y + DIR[q][1] === strokePrev[1]);
      t.arms = ORDER.filter(q => realArms(x, y).includes(q) || q === d);
      link(x, y, d);
      link(strokePrev[0], strokePrev[1], OPP[d]);
    }
    ORDER.forEach(d => {
      const nx = x + DIR[d][0],
        ny = y + DIR[d][1],
        n = M.tiles[nx + "," + ny];
      if (n && n.type === "strasse" && (n.arms || []).includes(OPP[d]) && !realArms(nx, ny).includes(OPP[d])) {
        link(x, y, d);
        link(nx, ny, OPP[d]);
      }
    });
    if (!realArms(x, y).length) setArms(x, y, []);
  }
  function paintCell(x, y) {
    /* schnelles Ziehen überspringt Kacheln: Zwischenschritte nachholen, damit der Strich zusammenhängt */
    if (brush === "road" && strokePrev && Math.abs(strokePrev[0] - x) + Math.abs(strokePrev[1] - y) > 1) {
      let [px, py] = strokePrev;
      let guard = 0;
      while (Math.abs(px - x) + Math.abs(py - y) > 1 && guard++ < 40) {
        if (px !== x) px += Math.sign(x - px);
        else py += Math.sign(y - py);
        paintOne(px, py);
      }
    }
    paintOne(x, y);
  }
  /* Stempel: fertige Stücke aus mehreren Kacheln mit einem Tipp. Danach wie gewohnt änderbar. */
  const isStraight = t => t && t.type === "strasse" && t.arms.length === 2 && OPP[t.arms[0]] === t.arms[1];
  const axOf = t => (isStraight(t) ? (t.arms.includes("N") ? "NS" : "EW") : null);
  function lineCells(x, y, vert) {
    const c = [];
    if (vert) for (let yy = 0; yy < M.rows; yy++) c.push([x, yy]);
    else for (let xx = 0; xx < M.cols; xx++) c.push([xx, y]);
    return c;
  }
  /* geht eine Bahn/ein Fluss quer durch diese Linie? Strassen nur kreuzen, wenn sie gerade und quer dazu sind */
  function canCross(cells, vert, what) {
    return cells.every(([x, y]) => {
      const t = M.tiles[x + "," + y];
      if (!t) return true;
      if (t.type === "strasse") return axOf(t) === (vert ? "EW" : "NS") && !(what === "fluss" && t.rail);
      if (t.type === "gleis")
        return what === "bahnhof" ? true : OPP[t.arms[0]] === t.arms[1] && t.arms.includes(vert ? "E" : "N") && !t.bridge;
      if (t.type === "wasser") return what === "bahnhof" ? t.axis === (vert ? "EW" : "NS") : true;
      if (t.type === "parkplatz" || t.type === "busbahnhof") return false;
      return true;
    });
  }
  function stamp(kindS, x, y) {
    if (x < 0 || y < 0 || x >= M.cols || y >= M.rows) return { error: "Ausserhalb der Karte." };
    if (kindS === "bushalt") {
      let t = M.tiles[x + "," + y];
      if (!t || t.type !== "strasse") {
        if (t && t.type !== "park" && t.type !== "wald" && t.type !== "berg")
          return { error: "Die Bushaltestelle braucht eine gerade Strasse oder ein leeres Stück Land." };
        for (let xx = Math.max(0, x - 1); xx <= Math.min(M.cols - 1, x + 1); xx++) {
          const o = M.tiles[xx + "," + y];
          if (o && o.type === "strasse") continue;
          M.tiles[xx + "," + y] = {
            x: xx,
            y,
            type: "strasse",
            kind: "hauptstrasse",
            arms: ["W", "E"],
            stops: [],
            prio: [],
            regel: "rechts",
            bay: null,
            to: null,
            rail: null
          };
        }
        for (let xx = Math.max(0, x - 1); xx <= Math.min(M.cols - 1, x + 1); xx++) {
          const o = M.tiles[xx + "," + y];
          o.arms = [...new Set(o.arms.concat(xx > 0 ? ["W"] : []).concat(xx < M.cols - 1 ? ["E"] : []))];
        }
        t = M.tiles[x + "," + y];
      }
      const ax = axOf(t);
      if (!ax) return { error: "Die Bushaltestelle braucht ein gerades Strassenstück (keine Kurve, keine Kreuzung)." };
      const side = ax === "EW" ? "S" : "E",
        d = ax === "EW" ? [1, 0] : [0, 1];
      [-1, 0, 1].forEach(k => {
        const o = M.tiles[x + d[0] * k + "," + (y + d[1] * k)];
        if (o && axOf(o) === ax && !o.rail) {
          o.bus = side;
          o.velo = false;
        }
      });
      const n = M.halts.length + 1,
        name = "Haltestelle " + n;
      if (!M.halts.some(h => h.x === x && h.y === y)) M.halts.push({ name, line: "1", x, y });
      if (!M.lines["1"]) M.lines["1"] = [];
      if (!M.lines["1"].includes(name)) M.lines["1"].push(name);
      return { ok: `Bushaltestelle mit Busspur gesetzt (Linie 1). Busse hältst du im Baukasten bei «Linien» ein.` };
    }
    const what = kindS;
    let vert = canCross(lineCells(x, y, true), true, what) ? true : canCross(lineCells(x, y, false), false, what) ? false : null;
    if (vert == null)
      return {
        error:
          what === "bahnhof"
            ? "Hier kommt kein Gleis von Rand zu Rand durch: Eine Kurve, Kreuzung oder ein Parkplatz ist im Weg. Probiere eine andere Spalte oder Zeile."
            : "Hier kommt kein Fluss durch: Eine Kurve, Kreuzung, ein Bahnübergang oder ein Parkplatz ist im Weg. Probiere eine andere Spalte oder Zeile."
      };
    const cells = lineCells(x, y, vert),
      A = vert ? ["N", "S"] : ["W", "E"];
    cells.forEach(([cx, cy]) => {
      const k = cx + "," + cy,
        t = M.tiles[k];
      if (what === "bahnhof") {
        if (t && t.type === "strasse") {
          t.rail = vert ? "NS" : "EW";
          return;
        }
        if (t && t.type === "gleis") {
          t.arms = [...new Set(t.arms.concat(A))];
          return;
        }
        M.tiles[k] = { x: cx, y: cy, type: "gleis", arms: A.slice(), station: null, bridge: !!(t && t.type === "wasser") };
      } else {
        if (t && t.type === "strasse") {
          t.kind = "brücke";
          t.to = null;
          t.quer = null;
          t.bus = null;
          t.velo = false;
          t.bay = null;
          M.places = M.places.filter(p => !(p.x === cx && p.y === cy));
          M.halts = M.halts.filter(p => !(p.x === cx && p.y === cy));
          return;
        }
        if (t && t.type === "gleis") {
          t.bridge = true;
          return;
        }
        M.tiles[k] = { x: cx, y: cy, type: "wasser", axis: vert ? "NS" : "EW" };
      }
    });
    if (what === "bahnhof") {
      cells.forEach(([cx, cy]) => {
        fixRail(cx, cy);
        ["N", "E", "S", "W"].forEach(d => fixRail(cx + DIR[d][0], cy + DIR[d][1]));
      });
      const st = cells.find(([cx, cy]) => cx === x && cy === y) || cells[Math.floor(cells.length / 2)],
        g = M.tiles[st[0] + "," + st[1]];
      if (g && g.type === "gleis" && !g.station) g.station = "Bahnhof";
      const ends = railEnds();
      if (ends.length >= 2 && !(M.trains || []).length) {
        M.trains = [{ name: "S1", dep: M.start + 6, a: ends[0].split(",").map(Number), b: ends[ends.length - 1].split(",").map(Number) }];
      }
      return {
        ok:
          "Bahnhof gesetzt: Gleis von Rand zu Rand" +
          (g && g.station ? " mit Bahnhof" : "") +
          (M.trains && M.trains.length ? " und Zug S1." : ".")
      };
    }
    cells.forEach(([cx, cy]) => ORDER.forEach(d => normTile(cx + DIR[d][0], cy + DIR[d][1])));
    return { ok: "Fluss gesetzt. Wo eine Strasse darüber führt, steht jetzt eine Brücke." };
  }
  function stampAt(kindS, x, y) {
    const r = stamp(kindS, x, y);
    if (r.error) {
      X.say(r.error, "bad");
      return false;
    }
    commit(true);
    X.say(r.ok, "good");
    return true;
  }
  function paintOne(x, y) {
    const k = x + "," + y,
      old = M.tiles[k];
    if (brush === "gleis") {
      if (old && old.type === "strasse") {
        const st = old.arms.length === 2 && OPP[old.arms[0]] === old.arms[1];
        if (st) old.rail = old.arms.includes("N") ? "EW" : "NS";
      } else
        M.tiles[k] = {
          x,
          y,
          type: "gleis",
          arms: old && old.type === "gleis" ? old.arms : ["N", "S"],
          station: (old && old.station) || null
        };
      fixRail(x, y);
      ["N", "E", "S", "W"].forEach(d => fixRail(x + DIR[d][0], y + DIR[d][1]));
      paintedAny = true;
      return;
    }
    if (brush === "kind") {
      if (old && old.type === "strasse" && old.kind !== brushKind) {
        old.kind = brushKind;
        if (old.to === old.kind) old.to = null;
        paintedAny = true;
      }
      return;
    }
    if (brush === "road" && old && old.type === "strasse") {
      connectRoad(x, y);
      strokePrev = [x, y];
      paintedAny = true;
      return;
    } // Strasse bleibt, wie sie ist, wird aber mit dem Strich verbunden
    if (brush === "erase") {
      delete M.tiles[k];
      M.places = M.places.filter(p => !(p.x === x && p.y === y));
      M.halts = M.halts.filter(p => !(p.x === x && p.y === y));
    } else if (brush === "road") {
      if (!old || old.type !== "strasse" || old.kind !== brushKind) {
        const g = old && old.type === "gleis" && OPP[old.arms[0]] === old.arms[1] ? (old.arms.includes("N") ? "NS" : "EW") : null;
        M.tiles[k] = {
          x,
          y,
          type: "strasse",
          kind: brushKind,
          arms: old && old.type === "strasse" && old.arms ? old.arms : g ? (g === "NS" ? ["W", "E"] : ["N", "S"]) : [],
          stops: [],
          prio: [],
          regel: "rechts",
          bay: null,
          to: null,
          rail: g || (old && old.rail) || null
        };
      }
    } else M.tiles[k] = { x, y, type: brush, axis: (old && old.axis) || "NS" };
    if (brush === "busbahnhof") {
      /* Busbahnhof: die zweite Kachel gleich daneben (entlang der Strasse), wenn dort Platz ist */
      const nbT = d => M.tiles[x + DIR[d][0] + "," + (y + DIR[d][1])],
        has = ["N", "E", "S", "W"].some(d => nbT(d) && nbT(d).type === "busbahnhof");
      if (!has) {
        const road = ["S", "N", "E", "W"].find(d => nbT(d) && nbT(d).type === "strasse") || "S",
          sides = road === "N" || road === "S" ? ["E", "W"] : ["S", "N"],
          free = sides.find(d => {
            const u = nbT(d),
              nx = x + DIR[d][0],
              ny = y + DIR[d][1];
            return nx >= 0 && ny >= 0 && nx < M.cols && ny < M.rows && (!u || ["wiese", "park", "wald", "stadt"].includes(u.type));
          });
        if (free) {
          const nx = x + DIR[free][0],
            ny = y + DIR[free][1];
          M.tiles[nx + "," + ny] = { x: nx, y: ny, type: "busbahnhof", axis: "NS" };
        }
      }
    }
    if (brush !== "road" && old && old.type === "strasse") {
      M.places = M.places.filter(p => !(p.x === x && p.y === y));
      M.halts = M.halts.filter(p => !(p.x === x && p.y === y));
    }
    if (brush === "road") {
      connectRoad(x, y);
      strokePrev = [x, y];
    }
    ORDER.forEach(d => normTile(x + DIR[d][0], y + DIR[d][1]));
    paintedAny = true;
  }
  document.addEventListener("pointerup", () => {
    strokePrev = null;
    if (painting) {
      painting = false;
      if (paintedAny) {
        paintedAny = false;
        commit(true);
      }
    }
  });
  function cellDown(x, y, e) {
    if (viaPick) {
      e.preventDefault();
      if (viaPick(x, y)) viaPick = null;
      return;
    }
    if (brush === "select") {
      sel = [x, y];
      drawGrid();
      drawInspector();
      return;
    }
    e.preventDefault();
    painting = true;
    strokePrev = null;
    paintCell(x, y);
    drawGrid();
  }
  function cellEnter(x, y) {
    if (painting && brush !== "select") {
      paintCell(x, y);
      drawGrid();
    }
  }
  function drawBrushes() {
    const box = X.$("bBrush");
    if (!box) return;
    const B = [
      ["select", "Antippen"],
      ["road", "Strasse malen"],
      ["gleis", "Gleis"],
      ["wasser", "Wasser"],
      ["park", "Park"],
      ["wald", "Wald"],
      ["berg", "Berg"],
      ["stadt", "Stadt"],
      ["parkplatz", "Parkplatz"],
      ["busbahnhof", "Busbahnhof"],
      ["erase", "Radieren"]
    ];
    box.innerHTML = `<span class="seg">${B.map(([k, l]) => `<button type="button" data-brush="${k}" aria-pressed="${brush === k}">${l}</button>`).join("")}</span>
    <select id="brushKind" aria-label="Strassenart zum Malen"${brush === "road" ? "" : " hidden"}>${Object.entries(STREETS)
      .filter(([k]) => !STREETS[k].bridge)
      .map(([k, s]) => `<option value="${k}"${k === brushKind ? " selected" : ""}>${s.n}</option>`)
      .join("")}</select>
    <span class="hintline">${brush === "select" ? "Kachel antippen und unten genau einstellen." : brush === "road" ? "Über die Kacheln streichen. Kurven und Kreuzungen entstehen von selbst." : brush === "gleis" ? "Gleis über die Kacheln ziehen. Über eine gerade Strasse entsteht ein Bahnübergang." : "Über die Kacheln streichen."}</span>`;
    box.querySelectorAll("[data-brush]").forEach(
      b =>
        (b.onclick = () => {
          brush = b.dataset.brush;
          drawBrushes();
        })
    );
    const k = X.$("brushKind");
    if (k)
      k.onchange = e => {
        brushKind = e.target.value;
      };
  }

  /* Zufall */
  function randomTile(x, y) {
    const k = x + "," + y,
      nb = ["N", "E", "S", "W"].filter(d => isRoad(x + DIR[d][0], y + DIR[d][1]));
    if (nb.length && chance(0.75)) {
      M.tiles[k] = {
        x,
        y,
        type: "strasse",
        kind: (M.tiles[x + DIR[nb[0]][0] + "," + (y + DIR[nb[0]][1])] || {}).kind || "dorfstrasse",
        arms: [],
        stops: [],
        prio: [],
        regel: "rechts",
        bay: null,
        to: null
      };
      fixTile(x, y);
      nb.forEach(d => fixTile(x + DIR[d][0], y + DIR[d][1]));
      const t = M.tiles[k];
      if (t.arms.length >= 3) {
        const r = Math.random();
        if (r < 0.3) t.stops = [rnd(t.arms)];
        else if (r < 0.45) t.regel = "frei";
      } else if (t.arms.length === 2 && OPP[t.arms[0]] === t.arms[1] && chance(0.3) && t.kind === "gasse")
        t.bay = t.arms.includes("N") ? rnd(["W", "E"]) : rnd(["N", "S"]);
    } else {
      const ty = rnd(["park", "wald", "wasser", "wiese", null]);
      if (!ty) delete M.tiles[k];
      else M.tiles[k] = { x, y, type: ty, axis: rnd(["NS", "EW"]) };
      ["N", "E", "S", "W"].forEach(d => fixTile(x + DIR[d][0], y + DIR[d][1]));
    }
  }
  /* Alle fahren immer so schnell wie möglich: klappt das ohne Absprache? */
  function soloRounds(M2, i) {
    const keep = M2.vehicles;
    M2.vehicles = [keep[i]];
    const P = parseWorld(toTextW(M2));
    M2.vehicles = keep;
    return P.errors.length ? null : solve(P, 25, 2e4);
  }
  function genWorld(cols, rows, start, opts) {
    opts = opts || {};
    let best = null;
    const T0 = performance.now();
    for (let attempt = 0; attempt < 80; attempt++) {
      const el_ = performance.now() - T0;
      if (el_ > 9000 || (best && el_ > 3500)) return best;
      const W2 = {
        name: "Zufallswelt",
        start: start || 450,
        story: "",
        outro: "",
        hint: "",
        cols,
        rows,
        tiles: {},
        places: [],
        halts: [],
        lines: {},
        vehicles: [],
        trains: [],
        blocks: [],
        wall: null
      };
      const oldM = M;
      M = W2;
      const kr = Math.random(),
        kind = kr < 0.55 ? "dorfstrasse" : kr < 0.88 ? "quartierstrasse" : "kiesweg";
      const rowsSel = [],
        colsSel = [];
      const nr = rows >= 4 && chance(0.5) ? 2 : 1,
        nc = cols >= 5 && chance(0.5) ? 2 : 1;
      for (let g = 0; g < 30 && rowsSel.length < nr; g++) {
        const r = Math.floor(Math.random() * rows);
        if (!rowsSel.some(q => Math.abs(q - r) < 2)) rowsSel.push(r);
      }
      for (let g = 0; g < 30 && colsSel.length < nc; g++) {
        const c = Math.floor(Math.random() * cols);
        if (!colsSel.some(q => Math.abs(q - c) < 2)) colsSel.push(c);
      }
      const road = (x, y) => {
        M.tiles[x + "," + y] = {
          x,
          y,
          type: "strasse",
          kind,
          arms: [],
          stops: [],
          prio: [],
          regel: "rechts",
          bay: null,
          to: null,
          rail: null
        };
      };
      rowsSel.forEach(r => {
        const cut = Math.random();
        const a = cut < 0.2 && Math.min(...colsSel) > 0 ? Math.min(...colsSel) : 0,
          b = cut > 0.8 && Math.max(...colsSel) < cols - 1 ? Math.max(...colsSel) : cols - 1;
        for (let x = a; x <= b; x++) road(x, r);
      });
      colsSel.forEach(c => {
        const cut = Math.random();
        const a = cut < 0.25 && Math.min(...rowsSel) > 0 ? Math.min(...rowsSel) : 0,
          b = cut > 0.75 && Math.max(...rowsSel) < rows - 1 ? Math.max(...rowsSel) : rows - 1;
        for (let y = a; y <= b; y++) road(c, y);
      });
      Object.values(M.tiles).forEach(t => fixTile(t.x, t.y));
      Object.values(M.tiles).forEach(t => {
        if (t.arms.length >= 3) {
          const r = Math.random();
          if (r < 0.3) t.stops = t.arms.filter(d => d === "N" || d === "S");
          else if (r < 0.45) t.prio = t.arms.filter(d => d === "W" || d === "E");
          else if (r < 0.6) t.regel = "frei";
        }
      });
      // Bahnlinie quer durchs Dorf
      let railC = -1,
        train = null,
        bahnhof = null;
      if (rows >= 3 && cols >= 4 && (opts.rail === true || (opts.rail !== false && chance(0.45)))) {
        const cs = [];
        for (let c = 1; c < cols - 1; c++) {
          if (colsSel.includes(c)) continue;
          let ok = true;
          for (let y = 0; y < rows; y++) {
            const t = M.tiles[c + "," + y];
            if (t && !(t.arms.length === 2 && t.arms.includes("W") && t.arms.includes("E"))) ok = false;
          }
          if (ok && rowsSel.some(r => M.tiles[c + "," + r])) cs.push(c);
        }
        if (cs.length) {
          railC = rnd(cs);
          for (let y = 0; y < rows; y++) {
            const t = M.tiles[railC + "," + y];
            if (t) t.rail = "NS";
            else M.tiles[railC + "," + y] = { x: railC, y, type: "gleis", arms: ["N", "S"], station: null };
          }
          const stc = [];
          rowsSel.forEach(r =>
            [-1, 1].forEach(dy => {
              const y = r + dy,
                g = M.tiles[railC + "," + y];
              if (!g || g.type !== "gleis") return;
              [-1, 1].forEach(dx => {
                const rt = M.tiles[railC + dx + "," + r],
                  bt = M.tiles[railC + dx + "," + y];
                if (
                  rt &&
                  rt.type === "strasse" &&
                  rt.arms.length === 2 &&
                  rt.arms.includes("W") &&
                  rt.arms.includes("E") &&
                  (!bt || (bt.type !== "strasse" && bt.type !== "gleis"))
                )
                  stc.push({ y, r, dx });
              });
            })
          );
          const name = rnd(STATIONS);
          if (stc.length) {
            const q = rnd(stc);
            M.tiles[railC + "," + q.y].station = name;
            delete M.tiles[railC + q.dx + "," + q.y];
            bahnhof = { name: "Bahnhof", x: railC + q.dx, y: q.r, side: q.y < q.r ? "N" : "S" };
            M.places.push(bahnhof);
          }
          const down = chance(0.5);
          train = {
            name: rnd(["S3", "S5", "S12", "RE", "S7"]),
            dep: M.start + 4 + Math.floor(Math.random() * 5),
            a: [railC, down ? 0 : rows - 1],
            b: [railC, down ? rows - 1 : 0]
          };
          M.trains.push(train);
        }
      }
      // Engstelle mit Gasse, Ausweichstelle oder Brücke
      const runs = [];
      rowsSel.forEach(r => {
        for (let x = 1; x < cols - 1; x++) {
          if (Math.abs(x - railC) <= 1) continue;
          const ok = [x - 1, x, x + 1].every(q => {
            const t = M.tiles[q + "," + r];
            return t && t.type === "strasse" && !t.rail && t.arms.length === 2 && t.arms.includes("W") && t.arms.includes("E");
          });
          if (ok) runs.push([x, r]);
        }
      });
      if (runs.length && chance(train ? 0.5 : 0.85)) {
        const [x, r] = rnd(runs),
          colFree = [...Array(rows).keys()].every(y => y === r || !M.tiles[x + "," + y]);
        M.tiles[x - 1 + "," + r].to = "gasse";
        const mid = M.tiles[x + "," + r];
        mid.kind = "gasse";
        const right = M.tiles[x + 1 + "," + r];
        right.kind = "gasse";
        right.to = kind;
        if (colFree && chance(0.55)) {
          mid.kind = "brücke";
          for (let y = 0; y < rows; y++) if (y !== r) M.tiles[x + "," + y] = { x, y, type: "wasser", axis: "NS" };
        } else if (chance(0.7)) mid.bay = rnd(["N", "S"]);
      }
      const stt = Object.values(M.tiles).filter(
        t =>
          t.type === "strasse" &&
          !t.rail &&
          !t.to &&
          !t.bay &&
          t.kind !== "gasse" &&
          t.kind !== "kiesweg" &&
          !STREETS[t.kind].bridge &&
          t.arms.length === 2 &&
          OPP[t.arms[0]] === t.arms[1]
      );
      if (stt.length && chance(0.4)) {
        const t = rnd(stt);
        if (chance(0.5)) t.insel = true;
        else t.eng = t.arms.includes("N") ? rnd(["W", "E"]) : rnd(["N", "S"]);
      }
      for (let x = 0; x < cols; x++)
        for (let y = 0; y < rows; y++)
          if (
            !M.tiles[x + "," + y] &&
            !(bahnhof && x === railC + (bahnhof.x - railC) && y === bahnhof.y + (bahnhof.side === "N" ? -1 : 1))
          ) {
            const q = Math.random();
            if (q < 0.2) M.tiles[x + "," + y] = { x, y, type: "park" };
            else if (q < 0.32) M.tiles[x + "," + y] = { x, y, type: "wald" };
          }
      // Orte an geraden Strassen mit freier Nachbarkachel
      const cand = [];
      Object.values(M.tiles).forEach(t => {
        if (t.type !== "strasse" || t.rail || t.arms.length !== 2 || OPP[t.arms[0]] !== t.arms[1] || STREETS[t.kind].bridge) return;
        if (bahnhof && t.x === bahnhof.x && t.y === bahnhof.y) return;
        const sides = t.arms.includes("N") ? ["W", "E"] : ["N", "S"];
        sides.forEach(sd => {
          const nx = t.x + DIR[sd][0],
            ny = t.y + DIR[sd][1],
            n = M.tiles[nx + "," + ny];
          if (inside(nx, ny) && (!n || (n.type !== "strasse" && n.type !== "gleis")) && !(t.bay === sd)) cand.push([t.x, t.y, sd]);
        });
      });
      if (cand.length < 4) {
        M = oldM;
        continue;
      }
      const names = PLACE_CHOICES.filter(n => !(bahnhof && n === "Bahnhof"))
        .sort(() => Math.random() - 0.5)
        .slice(0, Math.min(bahnhof ? 5 : 6, cand.length));
      const used = new Set();
      names.forEach(n => {
        const c = cand.filter(q => !used.has(q[0] + "," + q[1])).sort(() => Math.random() - 0.5)[0];
        if (!c) return;
        used.add(c[0] + "," + c[1]);
        const nk = c[0] + DIR[c[2]][0] + "," + (c[1] + DIR[c[2]][1]);
        if (M.tiles[nk] && M.tiles[nk].type !== "wasser") delete M.tiles[nk];
        M.places.push({ name: n, x: c[0], y: c[1], side: c[2] });
      });
      // Buslinie
      let bus = false;
      const bc = Object.values(M.tiles).filter(
        t =>
          t.type === "strasse" &&
          !t.rail &&
          t.arms.length === 2 &&
          OPP[t.arms[0]] === t.arms[1] &&
          !STREETS[t.kind].bridge &&
          t.kind !== "gasse" &&
          !(bahnhof && t.x === bahnhof.x && t.y === bahnhof.y)
      );
      if (bc.length >= 2 && (opts.bus === true || (opts.bus !== false && chance(0.3)))) {
        const A = rnd(bc),
          Bs = bc.filter(t => Math.abs(t.x - A.x) + Math.abs(t.y - A.y) >= 3);
        if (Bs.length) {
          const B = rnd(Bs),
            hn = HALTS.slice().sort(() => Math.random() - 0.5);
          M.halts.push({ name: hn[0], line: "7", x: A.x, y: A.y }, { name: hn[1], line: "7", x: B.x, y: B.y });
          M.lines["7"] = [hn[0], hn[1]];
          bus = true;
        }
      }
      // Personen
      const people = NAMES.slice().sort(() => Math.random() - 0.5),
        pl = M.places.filter(p => p !== bahnhof).sort(() => Math.random() - 0.5);
      let pi = 0;
      if (bahnhof && pl.length) {
        const from = pl.pop();
        M.vehicles.push({
          key: "auto",
          line: "",
          person: people[pi++],
          from: from.name,
          to: "Bahnhof",
          deadline: null,
          intent: `Will den Zug ${train.name} um ${fmtTime(train.dep)} erwischen.`,
          train: true
        });
      }
      if (bus)
        M.vehicles.push({
          key: "bus",
          line: "7",
          person: people[pi++],
          from: "",
          to: "",
          deadline: null,
          intent: "Fährt die Linie 7. An beiden Haltestellen warten Leute."
        });
      const nWant = Math.max(chance(0.35) ? 3 : 2, M.vehicles.length + 1);
      while (M.vehicles.length < nWant && pl.length >= 2) {
        const from = pl.pop(),
          to = pl.pop(),
          ty = rnd(["auto", "auto", "velo", kind === "dorfstrasse" ? "lastwagen" : "auto"]);
        M.vehicles.push({
          key: ty,
          line: "",
          person: people[pi++],
          from: from.name,
          to: to.name,
          deadline: null,
          intent: rnd(WHY[kindOf(to.name)] || WHY.haus)
        });
      }
      if (M.vehicles.length < 2) {
        M = oldM;
        continue;
      }
      const P = parseWorld(toTextW(M));
      if (P.errors.length || P.vehicles.some(v => v.goal < 6)) {
        M = oldM;
        continue;
      }
      const tilesOf = v => new Set(v.route.segs.map(sg => sg.tile.x + "," + sg.tile.y));
      const sets = P.vehicles.map(tilesOf);
      let meet = false;
      for (let i = 0; i < sets.length; i++)
        for (let j = i + 1; j < sets.length; j++)
          if (
            [...sets[i]].some(k => {
              if (!sets[j].has(k)) return false;
              const t = P.tiles[k];
              return t.arms.length >= 3 || STREETS[t.kind].w <= 50 || t.bay;
            })
          )
            meet = true;
      if (P.trains.length && sets.some(st => [...st].some(k => P.tiles[k].rail))) meet = true;
      if (!meet) {
        M = oldM;
        continue;
      }
      if (chance(0.25)) {
        const used = new Set();
        P.vehicles.forEach(v =>
          v.route.segs.forEach(sg => {
            const t = sg.tile;
            if (sg.entry && t.arms.length === 2 && OPP[t.arms[0]] === t.arms[1] && !t.rail && !t.insel && !t.eng) used.add(t.x + "," + t.y);
          })
        );
        if (used.size) {
          const [bx, by] = rnd([...used])
              .split(",")
              .map(Number),
            t = M.tiles[bx + "," + by],
            a = M.start + 1 + Math.floor(Math.random() * 3);
          M.blocks = [
            {
              x: bx,
              y: by,
              from: a,
              to: a + 3 + Math.floor(Math.random() * 2),
              side: t.arms.includes("N") ? rnd(["W", "E"]) : rnd(["N", "S"]),
              art: chance(0.6) ? "unfall" : "baustelle"
            }
          ];
        }
      }
      // Wunschzeiten: so knapp, dass man sich absprechen muss, aber machbar
      const solo = M.vehicles.map((v, i) => soloRounds(M, i));
      if (solo.some(s => s == null)) {
        M = oldM;
        continue;
      }
      let found = null;
      for (let slack = 1; slack <= 3 && !found && performance.now() - T0 < 9000; slack++) {
        M.vehicles.forEach((v, i) => {
          v.deadline = M.start + solo[i] + slack + (i % 2 && slack > 1 ? 1 : 0);
        });
        const tv = M.vehicles.find(v => v.train);
        if (tv) {
          if (tv.deadline >= train.dep) {
            M.vehicles.forEach(v => (v.deadline = null));
            break;
          }
          tv.deadline = Math.min(train.dep - 1, tv.deadline + 1);
        }
        const P2 = parseWorld(toTextW(M));
        const r = solve(P2, 25, 1.2e4);
        if (r != null) found = { r, naive: naiveOk(P2) };
      }
      if (!found) {
        M = oldM;
        continue;
      }
      const V = M.vehicles.map(v => {
        const c = { ...v };
        delete c.train;
        return c;
      });
      M.vehicles = V;
      const first = V.filter(v => !v.line)
        .map(v => `${v.person} will ${v.to === "Bahnhof" ? "zum Bahnhof" : "nach " + v.to}`)
        .join(", ");
      M.name = rnd(
        train
          ? ["Am Bahnübergang", "Bevor die Schranke zugeht", "Der Zug kommt", "Rund um den Bahnhof"]
          : bus
            ? ["Die Linie 7", "Bus und Velo", "Rund um den Platz", "Kreuz und quer"]
            : ["Quer durchs Dorf", "Am Bach", "Rund um den Platz", "Die Abkürzung", "Morgens im Quartier", "Kreuz und quer"]
      );
      M.story = `${first}${bus ? ". Der Bus 7 fährt nach Fahrplan" : ""}${train ? `. Der Zug ${train.name} fährt um ${fmtTime(train.dep)} durchs Dorf, dann geht die Schranke zu` : ""}. Wer wartet wo, damit alle rechtzeitig ankommen?`;
      M.outro = "Alle sind angekommen. Gut abgesprochen!";
      M.hint = train
        ? "Schaut auf den Fahrplan: Wann geht die Schranke zu? Wer muss vorher über die Gleise?"
        : "Schaut euch zuerst die gepunkteten Linien an: Wo kreuzen sich eure Pläne?";
      const W3 = M;
      M = oldM;
      if (!found.naive) return W3; // gut: ohne Absprache klappt es nicht
      if (!best) best = W3;
      if (attempt >= 24) return best;
    }
    return best;
  }
  function randomWorldInto() {
    X.say("Ich würfle eine Welt …");
    setTimeout(randomWorldInto2, 40);
  }
  function randomWorldInto2() {
    const g = genWorld(M.cols, M.rows, M.start);
    if (!g) {
      X.say("Diesmal hat der Würfel keine gute Welt gefunden. Nochmals würfeln?", "bad");
      return;
    }
    M = g;
    sel = null;
    commit(true);
    X.say("Neue Zufallswelt gewürfelt.", "good");
  }
  function newRandomWorld() {
    X.say("Ich würfle eine Welt …");
    setTimeout(newRandomWorld2, 40);
  }
  function newRandomWorld2() {
    const g = genWorld(rnd([4, 5, 5, 6]), rnd([3, 4, 4]), 450);
    if (!g) {
      X.say("Diesmal hat der Würfel keine gute Welt gefunden. Nochmals würfeln?", "bad");
      return;
    }
    X.customs.push(toTextW(g));
    X.saveCustoms();
    X.buildNav();
    X.loadLevel(X.NB + X.customs.length - 1);
  }
  return {
    get M() {
      return M;
    },
    set M(q) {
      M = q;
    },
    get sel() {
      return sel;
    },
    set sel(q) {
      sel = q;
    },
    get undoS() {
      return undoS;
    },
    set undoS(q) {
      undoS = q;
    },
    get redoS() {
      return redoS;
    },
    set redoS(q) {
      redoS = q;
    },
    get lastText() {
      return lastText;
    },
    set lastText(q) {
      lastText = q;
    },
    get fromParsed() {
      return fromParsed;
    },
    set fromParsed(q) {
      fromParsed = q;
    },
    get toTextW() {
      return toTextW;
    },
    set toTextW(q) {
      toTextW = q;
    },
    get commit() {
      return commit;
    },
    get drawGrid() {
      return drawGrid;
    },
    get STEP() {
      return STEP;
    },
    set STEP(q) {
      STEP = q;
    },
    get setStep() {
      return setStep;
    },
    get drawInspector() {
      return drawInspector;
    },
    get vehPop() {
      return vehPop;
    },
    get buildBuilder() {
      return buildBuilder;
    },
    get syncBuilder() {
      return syncBuilder;
    },
    get fixRail() {
      return fixRail;
    },
    get addTrain() {
      return addTrain;
    },
    get stampAt() {
      return stampAt;
    },
    get brush() {
      return brush;
    },
    set brush(q) {
      brush = q;
    },
    get brushKind() {
      return brushKind;
    },
    set brushKind(q) {
      brushKind = q;
    },
    get inside() {
      return inside;
    },
    get fixTile() {
      return fixTile;
    },
    get normTile() {
      return normTile;
    },
    /* wartende Wegwahl einer Linie: true = Tippen verbraucht */
    pick(x, y) {
      if (!viaPick) return false;
      if (viaPick(x, y)) viaPick = null;
      return true;
    },
    strokeStart() {
      strokePrev = null;
    },
    get paintCell() {
      return paintCell;
    },
    get drawBrushes() {
      return drawBrushes;
    },
    get newRandomWorld() {
      return newRandomWorld;
    }
  };
}
