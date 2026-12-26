/* Aus welt.js herausgelöst (bahnSicht). X = Zugang zum Spielzustand der Spielart. */
import { bimmel } from "../ui.js";
import { lookImage } from "../draw/look.js";
import * as E from "../engine/welt.js";
import { LEVELS, CUSTOM_TEMPLATE } from "../levels/welt.js";
import { teilenLevel, teilenKarte, empfangen } from "../teilen.js";
import { meine } from "../meine.js";
import { sammlung, autor } from "../sammlung.js";
import { ampel, zebra, person, rock, ship, openBridge, warnMark, DYN_NAME, speech } from "../draw/dyn.js";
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
import { flugzeugOben } from "../draw/flugzeuge.js";
import { TYP as FTYP } from "../engine/flug.js";
const COLF = ["#2f6fd0", "#e0662e", "#27ae60", "#9b51e0"];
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
  fernBild,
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
import { baukasten as baukastenFn } from "./welt-baukasten.js";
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
  netzBlocks,
  railArms,
  clearedMask,
  clearsBlock,
  BUSW,
  moveDir,
  touch,
  widthAt,
  edgeKind
} = E;
const GETEILT = { fn: null, def: false };
export function bahnSicht(X) {
  let gTrain = null,
    gBar = null,
    holdPos = null,
    holdTr = null;
  // H0: 16,5 mm Spurweite
  function railTiles() {
    return Object.values(X.Wd.tiles).filter(t => railArms(t));
  }
  /* ein Gleisstück: gerade oder Kurve, mit Schotter, Schwellen und Schienen */
  /* Bahnübergang: Lage der Schranken (zwei pro Übergang, je rechts der Fahrtrichtung) */
  function drawRailStatic(gF, gL, gS) {
    let tower = false;
    railTiles().forEach(t => {
      if (t.type === "gleis" && t.weiche) {
        /* Weiche: gerades Gleis und Bogen von der Spitze */
        drawTrack(gF, gL, { ...t, weiche: null, arms: [t.spitze, OPP[t.spitze]] }, false);
        drawTrack(gF, gL, { ...t, weiche: null, arms: [t.spitze, t.ast] }, false);
        return;
      }
      if (t.type === "gleis") {
        if (t.fern && !t.schnell) fernBild(gF, gL, t);
        if (t.station && t.piste && !tower && (X.Wd.vehicles || []).some(v => v.netz && v.key === "flugzeug")) {
          tower = true;
          towerBild(gS, t);
        }
        drawTrack(gF, gL, t, false);
        if (t.fk) return;
        if (t.bridge) {
          const x0 = t.x * T,
            y0 = t.y * T,
            ns = t.arms.includes("N");
          [-24, 24].forEach(o => {
            const L = ns ? [x0 + HT + o, y0 + 18, x0 + HT + o, y0 + T - 18] : [x0 + 18, y0 + HT + o, x0 + T - 18, y0 + HT + o];
            el("line", { x1: L[0], y1: L[1], x2: L[2], y2: L[3], stroke: C.pencil, "stroke-width": 2.4 }, gL);
            for (let u = 18; u <= T - 18; u += 12)
              el(
                "rect",
                { x: (ns ? x0 + HT + o : x0 + u) - 1.5, y: (ns ? y0 + u : y0 + HT + o) - 1.5, width: 3, height: 3, fill: C.pencil },
                gL
              );
          });
          el(
            "text",
            {
              x: x0 + HT + (ns ? 34 : 0),
              y: y0 + HT + (ns ? 0 : 38),
              "text-anchor": "middle",
              class: "hand",
              "font-size": 8,
              fill: C.muted,
              transform: ns ? `rotate(-90 ${x0 + HT + 34} ${y0 + HT})` : ""
            },
            gL
          ).textContent = "Eisenbahnbrücke";
        }
        if (t.station && t.piste) {
          drawTerminal(gS, t);
          return;
        }
        if (t.station) {
          const ns = t.arms.includes("N") && t.arms.includes("S"),
            ew = t.arms.includes("E") && t.arms.includes("W");
          if (!ns && !ew) return;
          const sideTile = d => {
            const nx = t.x + DIR[d][0],
              ny = t.y + DIR[d][1];
            if (
              Object.values(X.Wd.places).some(
                p => p.kind === "ort" && kindOf(p.name) === "bahnhof" && p.x + DIR[p.side][0] === nx && p.y + DIR[p.side][1] === ny
              )
            )
              return -1;
            return tileAt(X.Wd, nx, ny) ? 1 : 0;
          };
          const side = ns ? (sideTile("E") <= sideTile("W") ? "E" : "W") : sideTile("S") <= sideTile("N") ? "S" : "N";
          const x0 = t.x * T,
            y0 = t.y * T,
            off = DIR[side];
          const r = ns
            ? [x0 + HT + (off[0] > 0 ? 22 : -46), y0 + 10, 24, T - 20]
            : [x0 + 10, y0 + HT + (off[1] > 0 ? 22 : -46), T - 20, 24];
          el("rect", { x: r[0], y: r[1], width: r[2], height: r[3], fill: C.paper, stroke: C.pencil, "stroke-width": 0.8 }, gS);
          const edge = ns
            ? [r[0] + (off[0] > 0 ? 2 : r[2] - 2), r[1], r[0] + (off[0] > 0 ? 2 : r[2] - 2), r[1] + r[3]]
            : [r[0], r[1] + (off[1] > 0 ? 2 : r[3] - 2), r[0] + r[2], r[1] + (off[1] > 0 ? 2 : r[3] - 2)];
          el(
            "line",
            { x1: edge[0], y1: edge[1], x2: edge[2], y2: edge[3], stroke: C.yellow, "stroke-width": 1.4, "stroke-dasharray": "4 3" },
            gS
          );
          const sc = [r[0] + r[2] / 2, r[1] + r[3] / 2],
            w = Math.max(34, t.station.length * 5.6 + 10),
            g = el("g", { transform: ns ? `rotate(-90 ${sc[0]} ${sc[1]})` : "" }, gS);
          el(
            "rect",
            { x: sc[0] - w / 2, y: sc[1] - 7, width: w, height: 14, rx: 1.5, fill: "#fff", stroke: C.pencil, "stroke-width": 0.7 },
            g
          );
          el("text", { x: sc[0], y: sc[1] + 3.5, "text-anchor": "middle", class: "hand", "font-size": 9.5, fill: "#222" }, g).textContent =
            t.station;
        }
      } else {
        drawTrack(gF, gL, t, true);
        const G = crossingGeo(t);
        G.posts.forEach(P => {
          const a = [P.p[0] + P.out[0] * 10, P.p[1] + P.out[1] * 10];
          if (t.piste) pisteSchild(gS, a[0] + P.dir[0] * -4, a[1] + P.dir[1] * -4);
          else andreas(gS, a[0] + P.dir[0] * -4, a[1] + P.dir[1] * -4);
        });
      }
    });
  }
  /* Terminal am Flughafen (Piste mit flughafen=Name): Gebäude neben der Piste, Seite weg von Strassen */
  function drawTerminal(gS, t) {
    const ns = t.arms.includes("N"),
      x0 = t.x * T,
      y0 = t.y * T,
      frei = d => !tileAt(X.Wd, t.x + DIR[d][0], t.y + DIR[d][1]),
      side = ns ? (frei("E") || !frei("W") ? "E" : "W") : frei("N") || !frei("S") ? "N" : "S",
      o = DIR[side],
      h = 48;
    const r = ns
      ? [x0 + HT + (o[0] > 0 ? h + 2 : -h - 24), y0 + 14, 22, T - 28]
      : [x0 + 14, y0 + HT + (o[1] > 0 ? h + 2 : -h - 24), T - 28, 22];
    el("rect", { x: r[0], y: r[1], width: r[2], height: r[3], rx: 3, fill: C.window, stroke: C.pencil, "stroke-width": 0.9 }, gS);
    const sc = [r[0] + r[2] / 2, r[1] + r[3] / 2],
      g = el("g", { transform: ns ? `rotate(-90 ${sc[0]} ${sc[1]})` : "" }, gS);
    el("text", { x: sc[0], y: sc[1] + 3.5, "text-anchor": "middle", class: "hand", "font-size": 9.5, fill: "#222" }, g).textContent =
      "✈ " + t.station;
  }
  /* Tower beim Flughafen (Alles zusammen): gibt die Piste frei */
  function towerBild(g, t) {
    const ns = t.arms.includes("N"),
      x = t.x * T + (ns ? 18 : 30),
      y = t.y * T + (ns ? HT - 40 : T - 34);
    el("rect", { x: x - 3, y: y + 4, width: 6, height: 16, fill: C.paper, stroke: C.pencil, "stroke-width": 1 }, g);
    el(
      "path",
      {
        d: `M${x - 9} ${y + 4} L${x - 6} ${y - 4} L${x + 6} ${y - 4} L${x + 9} ${y + 4} Z`,
        fill: C.window,
        stroke: C.pencil,
        "stroke-width": 1
      },
      g
    );
    el("text", { x: x + 12, y: y + 6, class: "hand", "font-size": 8, fill: C.muted }, g).textContent = "Tower";
  }
  /* Weichen, Schleusen, Tower: wie sie gerade stehen (Alles zusammen) */
  function drawAnlagen(g) {
    const V = X.Wd.vehicles || [],
      SS = X.S || [];
    if (!V.some(v => v.netz)) return;
    const tiles = Object.values(X.Wd.tiles);
    const kante = E.edgeMid;
    tiles.forEach(t => {
      if (t.type === "gleis" && t.weiche) {
        const anl = (SS.find(q => q && q.anl) || {}).anl || { wl: {} },
          bogen = (anl.wl[t.weiche] || "gerade") === "abzweig",
          [cx, cy] = E.center(t);
        {
          /* gestellte Lage: der befahrbare Strang leuchtet */
          const a = kante(t, t.spitze),
            b = kante(t, bogen ? t.ast : OPP[t.spitze]),
            d = bogen ? `M${a[0]} ${a[1]} Q${cx} ${cy} ${b[0]} ${b[1]}` : `M${a[0]} ${a[1]} L${b[0]} ${b[1]}`;
          el("path", { d, fill: "none", stroke: "#e8b400", "stroke-width": 7, opacity: 0.55, "stroke-linecap": "round" }, g);
        }
        /* Schild auf der Seite, wo der Bogen nicht liegt */
        const lx = cx + (t.wabe ? -E.UV[t.ast][0] * 42 : t.spitze === "N" || t.spitze === "S" ? -34 : 0),
          ly = cy + (t.wabe ? -E.UV[t.ast][1] * 42 : t.spitze === "N" || t.spitze === "S" ? 0 : -30);
        el("rect", { x: lx - 15, y: ly - 9, width: 30, height: 18, rx: 4, fill: "#e8b400", stroke: C.ink, "stroke-width": 1 }, g);
        el(
          "text",
          { x: lx, y: ly + 4, "text-anchor": "middle", class: "hand", "font-size": 11, "font-weight": 700, fill: C.ink },
          g
        ).textContent = "⑂" + t.weiche;
      }
      if (t.type === "wasser" && t.schleuse) {
        const anl = (SS.find(q => q && q.anl) || {}).anl || { lv: {}, chg: {} },
          k = t.x + "," + t.y,
          lv = anl.lv[k] || t.stand,
          chg = anl.chg[k],
          ns = t.axis === "NS",
          x0 = t.x * T,
          y0 = t.y * T,
          w = 44;
        const P = (u, o) => (ns ? [x0 + HT + o, y0 + u] : [x0 + u, y0 + HT + o]);
        const kam = ns ? [x0 + HT - w, y0 + 10, 2 * w, T - 20] : [x0 + 10, y0 + HT - w, T - 20, 2 * w];
        el("rect", { x: kam[0], y: kam[1], width: kam[2], height: kam[3], fill: lv === "oben" ? "#5b9fe0" : "#a9d3f5", opacity: 0.85 }, g);
        [-w, w].forEach(o => {
          const a = P(6, o),
            b = P(T - 6, o);
          el("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: C.pencil, "stroke-width": 4 }, g);
        });
        const obenU = t.oben === "N" || t.oben === "W" ? 10 : T - 10;
        [10, T - 10].forEach(u => {
          const seite = u === obenU ? "oben" : "unten",
            offen = !chg && seite === lv;
          if (offen)
            [-w, w].forEach(o => {
              const a = P(u, o),
                b = P(u + (u < HT ? -12 : 12), o * 0.7);
              el("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: "#6b4a2b", "stroke-width": 5, "stroke-linecap": "round" }, g);
            });
          else {
            const a = P(u, -w),
              b = P(u, w);
            el("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: "#6b4a2b", "stroke-width": 6 }, g);
          }
        });
        const lp = ns ? [x0 + HT + w + 8, y0 + HT] : [x0 + HT, y0 + HT - w - 10];
        const tx = el(
          "text",
          {
            x: lp[0],
            y: lp[1],
            class: "hand",
            "font-size": 13,
            fill: C.ink,
            transform: ns ? `rotate(-90 ${lp[0]} ${lp[1]})` : "",
            "text-anchor": "middle"
          },
          g
        );
        tx.textContent = `⛩ ${t.schleuse}: ${chg ? "Wasser wechselt" : lv === "oben" ? "Wasser oben" : "Wasser unten"}`;
      }
      if (t.type === "gleis" && t.station && t.piste) {
        const j = V.findIndex((v, q) => v.key === "flugzeug" && SS[q] && SS[q].frei);
        if (j >= 0 && t === tiles.find(u => u.type === "gleis" && u.station && u.piste)) {
          const ns = t.arms.includes("N"),
            m = E.center(t),
            x = m[0] + (ns ? 18 : 30) - HT,
            y = m[1] + (ns ? -40 : HT - 34);
          el("circle", { cx: x, cy: y - 8, r: 4, fill: "#2fb35a", stroke: C.ink, "stroke-width": 0.6 }, g);
          el("text", { x: x + 12, y: y + 16, class: "hand", "font-size": 8, fill: pcol(V[j].pi) }, g).textContent = "frei: " + V[j].person;
        }
      }
    });
  }
  /* Pistenübergang: rotes Licht statt Andreaskreuz */
  function pisteSchild(g, x, y) {
    el("rect", { x: x - 5, y: y - 8, width: 10, height: 16, rx: 2, fill: C.ink }, g);
    el("circle", { cx: x, cy: y - 3.5, r: 2.6, fill: C.red }, g);
    el("circle", { cx: x, cy: y + 3.5, r: 2.6, fill: C.red }, g);
  }
  /* Selbst gesteuerte Züge, Flugzeuge, Schiffe (Alles zusammen): Kacheln, die sie gerade sperren
     (Schranke zu, Klappbrücke offen) – von kurz davor bis das ganze Fahrzeug durch ist. */
  function netzSperrt(keys) {
    const out = new Set();
    if (!X.S || !(X.Wd.vehicles || []).some(v => v.netz)) return out;
    netzBlocks(X.Wd, X.S).forEach(b => {
      if (keys.includes(b.art === "brücke" ? "schiff" : b.wer)) out.add(b.x + "," + b.y);
    });
    return out;
  }
  /* Schranken je nach Zug offen oder zu */
  function drawBarriers(ts, now) {
    if (!gBar) return;
    gBar.innerHTML = "";
    drawAnlagen(gBar);
    const selbst = netzSperrt(["zug", "flugzeug"]);
    if (!X.Wd.trains.length && !selbst.size && !railTiles().some(t => t.type === "strasse")) return;
    const closed = new Set([...closedCrossings(X.Wd, ts), ...selbst]),
      blink = X.reduce ? 1 : Math.floor(now / 400) % 2;
    railTiles().forEach(t => {
      if (t.type !== "strasse") return;
      const G = crossingGeo(t),
        zu = closed.has(t.x + "," + t.y),
        len = 2 * G.h + 6;
      G.posts.forEach((P, k) => {
        const [x, y] = P.p,
          d = zu ? P.dir : P.out,
          ex = x + d[0] * (zu ? len : 16),
          ey = y + d[1] * (zu ? len : 16);
        el("line", { x1: x, y1: y, x2: ex, y2: ey, stroke: "#fff", "stroke-width": 3.2, "stroke-linecap": "round" }, gBar);
        el(
          "line",
          { x1: x, y1: y, x2: ex, y2: ey, stroke: C.red, "stroke-width": 3.2, "stroke-dasharray": "5 5", "stroke-linecap": "butt" },
          gBar
        );
        el("circle", { cx: x, cy: y, r: 3, fill: C.pencil }, gBar);
        const lx = x + P.out[0] * 7,
          ly = y + P.out[1] * 7;
        el(
          "circle",
          { cx: lx, cy: ly, r: 2.6, fill: zu && (blink + k) % 2 ? C.red : C.paper, stroke: C.pencil, "stroke-width": 0.5 },
          gBar
        );
      });
    });
  }
  function trainPos(now) {
    if (!X.Wd.trains.length) return [];
    if (X.anim && X.anim.sp) {
      const p = X.anim.dur ? Math.min(1, (now - X.anim.t0) / X.anim.dur) : 1;
      return trainsAt(X.Wd, X.round, p * X.anim.tEnd, X.anim.T);
    }
    if (X.anim && X.anim.trFrom) {
      const p = X.anim.dur ? Math.min(1, (now - X.anim.t0) / X.anim.dur) : 1,
        e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      return X.anim.trFrom.map((a, i) => a + (X.anim.trTo[i] - a) * e);
    }
    if (holdTr) return holdTr;
    return trainsAt(X.Wd, X.round, 0, 1);
  }
  function drawTrains(ts, seed) {
    if (!gTrain) return;
    gTrain.innerHTML = "";
    X.Wd.trains.forEach((tr, j) => {
      const s = ts[j];
      if (!(s > tr.sIn && s - tr.L / 30 < tr.sOut)) return;
      const B = bodyAt(tr, s);
      if (tr.flug) {
        /* Flugzeug von oben wie in der Flugwelt (src/draw/flugzeuge.js), auf die Kachel vergrössert */
        const typ = FTYP[tr.name.match(/A3\d0|Propeller|Antonov|Beluga/i)?.[0]] || FTYP.A320,
          k = 104 / typ.span;
        const g = el(
          "g",
          {
            transform: `translate(${B.cx.toFixed(1)} ${B.cy.toFixed(1)}) rotate(${((B.ang * 180) / Math.PI).toFixed(1)}) scale(${k.toFixed(2)})`
          },
          gTrain
        );
        flugzeugOben(g, typ, COLF[j % COLF.length]);
      } else drawVehicle(gTrain, tr, B, seed + j * 11, { color: C.red });
      const tx = B.f.x + B.ax * 14,
        ty = B.f.y + B.ay * 14 + 3;
      el(
        "text",
        {
          x: tx,
          y: ty,
          "text-anchor": "middle",
          class: "hand",
          "font-size": 10,
          fill: C.ink,
          stroke: C.paper,
          "stroke-width": 2.6,
          "paint-order": "stroke"
        },
        gTrain
      ).textContent = tr.name;
    });
  }
  /* Fahrplan: Abfahrt und wann die Schranke ungefähr zu ist */
  function renderFahrplan() {
    const box = X.$("fahrplan");
    if (!box) return;
    const m0 = clearedMask(X.S),
      bl = (X.Wd.blocks || []).filter(b => (b.to == null || X.Wd.start + X.round < b.to) && !(m0 & (1 << b.id)));
    const vk = X.verkehrHTML();
    if (!X.Wd.trains.length && !bl.length && !vk) {
      box.hidden = true;
      return;
    }
    const now = X.Wd.start + X.round;
    box.hidden = false;
    /* Rückmeldung 11.12.2026: Das Feld braucht viel Platz. Darum zu Beginn zugeklappt (eine Zeile), Antippen klappt auf. Gemerkt auf dem Gerät. */
    let offen = false;
    try {
      offen = localStorage.getItem("av5-fahrplan") === "1";
    } catch (e) {
      /* ohne Speicher: zu */
    }
    const titel = X.Wd.trains.length ? "Fahrplan" : bl.length ? "Meldungen" : "Verkehr",
      kurz = [zahlText(X.Wd.trains), bl.length ? `${bl.length} ${bl.length === 1 ? "Sperrung" : "Sperrungen"}` : "", vk ? "Verkehr" : ""]
        .filter(Boolean)
        .join(" · ");
    box.classList.toggle("zu", !offen);
    box.onclick = e => {
      if (e.target.closest && e.target.closest("a,button:not(.fpkopf),input,select")) return;
      try {
        localStorage.setItem("av5-fahrplan", offen ? "0" : "1");
      } catch (err) {
        /* */
      }
      renderFahrplan();
    };
    if (!offen) {
      box.innerHTML = `<button type="button" class="fpkopf" aria-expanded="false">▸ <b>${titel}</b> <span class="meta">${kurz} · antippen zum Aufklappen</span></button>`;
      return;
    }
    box.innerHTML =
      `<button type="button" class="fpkopf" aria-expanded="true" aria-label="Zuklappen">▾</button>` +
      vk +
      (X.Wd.trains.length || bl.length ? (X.Wd.trains.length ? `<b>Fahrplan</b>` : `<b>Meldungen</b>`) : "") +
      bl
        .map(
          b =>
            `<span class="train"><span class="tlogo" style="background:#ee8620">!</span> ${ARTN[b.art]} bei ${b.x},${b.y} <span class="meta">ab ${fmtTime(b.from)}${b.to == null ? `, bis ${VT[b.need].n} da war` : ` bis ${fmtTime(b.to)}`}${b.side ? ", nur eine Spur" : ""}</span></span>`
        )
        .join("") +
      X.Wd.trains
        .map((tr, j) => {
          let n = trainRun(tr, now);
          if (tr.takt && trainDep(tr, n) < now - 2) n++;
          const dep = trainDep(tr, n),
            left = dep - now;
          const spans = tr.cross.map(c => closedSpan(tr, c, n)).filter(Boolean);
          const sp = spans.length ? ` · Schranke zu ca. ${fmtTime(Math.floor(spans[0][0]))} bis ${fmtTime(Math.ceil(spans[0][1]))}` : "";
          const when = left > 0 ? `in ${left} Min.` : left === 0 ? "fährt jetzt" : "ist weg";
          return `<span class="train"><span class="tlogo">${tr.flug ? "✈ " : ""}${esc(tr.name)}</span> ${tr.station ? `${esc(tr.station)} ab` : "kommt"} <b>${fmtTime(dep)}</b> <span class="meta">(${when})${sp}${tr.takt ? ` · dann alle ${tr.takt} Min.` : ""}</span></span>`;
        })
        .join("");
  }
  /* «2 Züge · 1 Flugzeug» */
  function zahlText(trs) {
    const z = trs.filter(t => !t.flug).length,
      f = trs.length - z;
    return [z ? `${z} ${z === 1 ? "Zug" : "Züge"}` : "", f ? `${f} ${f === 1 ? "Flugzeug" : "Flugzeuge"}` : ""].filter(Boolean).join(" · ");
  }
  /* Hinweis auf der Karte einer Person: kommt eine Schranke? */
  function barrierNote(i) {
    if (!X.Wd.trains.length) return "";
    const v = X.Wd.vehicles[i],
      st = X.S[i];
    if (st.gone) return "";
    const ahead = v.route.segs.filter(sg => sg.entry && sg.tile.rail && sg.s0 + 5 > st.s && sg.s0 - st.s < 9);
    if (!ahead.length) return "";
    const key = ahead[0].tile.x + "," + ahead[0].tile.y;
    const nowS = trainsAt(X.Wd, X.round, 0, 1),
      nxt = X.Wd.trains.map(tr => trainS(tr, X.Wd.start + X.round + 1));
    if (closedCrossings(X.Wd, nowS).has(key))
      return ahead[0].tile.piste
        ? "Die Schranke ist zu. Vor der Piste warten, bis das Flugzeug vorbei ist."
        : "Die Schranke ist zu. Vor den Gleisen warten, bis der Zug vorbei ist.";
    const T_ = 6;
    for (let k = 1; k <= 6; k++) {
      const ts = trainsAt(X.Wd, X.round, k / T_, T_);
      if (closedCrossings(X.Wd, ts).has(key)) return "Achtung: Die Schranke geht in dieser Runde zu!";
    }
    return "";
  }
  /* Parkplatz: 6 Felder (2 Reihen à 3) mit Fahrgasse in der Mitte, Einfahrt zur Strasse daneben.
   Wer dort startet, steht in einem Feld, bis er losfährt. Wer dort sein Ziel hat, parkiert in einem Feld. Ein freies Feld antippen: dort parkieren. */
  function lotRoad(t) {
    return E.lotRoadW(X.Wd, t) || (t.zuf ? t.zuf[0] : "S");
  }
  const lotDirs = t => (t.zuf ? t.zuf.split("") : [lotRoad(t)]);
  /* Busbahnhof: drei lange Kanten (auch für den Gelenkbus) über beide Kacheln, entlang der Strasse */
  function bbGeom(t) {
    const u = E.bbPartner(X.Wd, t);
    if (!u) return null;
    const road = lotRoad(t),
      ns = road === "N" || road === "S",
      x0 = Math.min(t.x, u.x) * T,
      y0 = Math.min(t.y, u.y) * T,
      w = ns ? 2 * T : T,
      h = ns ? T : 2 * T;
    return { x0, y0, w, h, ns, road, cx: x0 + w / 2, cy: y0 + h / 2 };
  }
  function bbSlots(t) {
    const G = bbGeom(t);
    if (!G) return [];
    /* Tiefe von der Strasse weg: 3 Kanten, dazwischen Perrons */
    const deep = [-46, 0, 46],
      sg = G.road === "S" || G.road === "E" ? -1 : 1;
    return deep.map(o =>
      G.ns
        ? { cx: G.cx, cy: G.cy + sg * o * -1, ang: 0, w: 236, h: 34, bb: 1 }
        : { cx: G.cx + sg * o * -1, cy: G.cy, ang: 90, w: 34, h: 236, bb: 1 }
    );
  }
  function drawBusbahnhof(g, t) {
    if (E.lotKeyOf(X.Wd, t) !== t.x + "," + t.y) return;
    const G = bbGeom(t);
    if (!G) return;
    el(
      "rect",
      { x: G.x0 + 8, y: G.y0 + 8, width: G.w - 16, height: G.h - 16, rx: 8, fill: ROADC, stroke: C.pencil, "stroke-width": 1.6 },
      g
    );
    const sl = bbSlots(t);
    sl.forEach(q => {
      el(
        "rect",
        {
          x: q.cx - q.w / 2,
          y: q.cy - q.h / 2,
          width: q.w,
          height: q.h,
          fill: "none",
          stroke: "#f2c230",
          "stroke-width": 1.6,
          "stroke-dasharray": "10 5"
        },
        g
      );
    });
    /* Perrons zwischen den Kanten, mit Wartehäuschen */
    for (let k = 0; k < sl.length - 1; k++) {
      const a = sl[k],
        b = sl[k + 1],
        mx = (a.cx + b.cx) / 2,
        my = (a.cy + b.cy) / 2,
        L = 210,
        Wp = 9;
      el(
        "rect",
        G.ns
          ? { x: mx - L / 2, y: my - Wp / 2, width: L, height: Wp, fill: "#e9e4d8", stroke: C.pencil, "stroke-width": 0.7 }
          : { x: mx - Wp / 2, y: my - L / 2, width: Wp, height: L, fill: "#e9e4d8", stroke: C.pencil, "stroke-width": 0.7 },
        g
      );
      [-60, 60].forEach(o =>
        el(
          "rect",
          G.ns
            ? { x: mx + o - 9, y: my - 3.5, width: 18, height: 7, fill: "#8fb4d6", stroke: C.pencil, "stroke-width": 0.6 }
            : { x: mx - 3.5, y: my + o - 9, width: 7, height: 18, fill: "#8fb4d6", stroke: C.pencil, "stroke-width": 0.6 },
          g
        )
      );
    }
    /* Einfahrt zur Strasse über die ganze Länge (Durchfahrt) */
    const d = G.road,
      dn = d === "N" || d === "S",
      ex = dn ? G.cx : d === "W" ? G.x0 + 4 : G.x0 + G.w - 4,
      ey = dn ? (d === "N" ? G.y0 + 4 : G.y0 + G.h - 4) : G.cy;
    el(
      "rect",
      dn
        ? { x: G.x0 + 24, y: ey - 6, width: G.w - 48, height: 12, fill: ROADC }
        : { x: ex - 6, y: G.y0 + 24, width: 12, height: G.h - 48, fill: ROADC },
      g
    );
    const nb = X.Wd.tiles[t.x + DIR[d][0] + "," + (t.y + DIR[d][1])];
    if (nb && nb.type === "strasse") {
      const dep = Math.max(0, HT - STREETS[nb.kind].w / 2) + 2;
      el(
        "rect",
        dn
          ? { x: G.x0 + 24, y: d === "N" ? G.y0 - dep : G.y0 + G.h, width: G.w - 48, height: dep, fill: ROADC }
          : { x: d === "W" ? G.x0 - dep : G.x0 + G.w, y: G.y0 + 24, width: dep, height: G.h - 48, fill: ROADC },
        g
      );
    }
    const px = G.ns ? G.x0 + 28 : G.cx,
      py = G.ns ? G.cy : G.y0 + 28;
    el("rect", { x: px - 15, y: py - 9, width: 30, height: 18, rx: 4, fill: "#f2c230", stroke: C.pencil, "stroke-width": 0.8 }, g);
    el("text", { x: px, y: py + 5, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "#222" }, g).textContent = "BUS";
  }
  function lotSlots(key) {
    const t = X.Wd.tiles[key];
    if (!t) return [];
    if (t.type === "busbahnhof") return bbSlots(t);
    const x0 = t.x * T,
      y0 = t.y * T,
      ns = "NS".includes(lotRoad(t)),
      out = [];
    for (const sd of [-1, 1])
      for (let k = 0; k < 3; k++) {
        const a = (k - 1) * 42,
          b = sd * 40;
        out.push(
          ns ? { cx: x0 + HT + b, cy: y0 + HT + a, ang: 0, w: 50, h: 38 } : { cx: x0 + HT + a, cy: y0 + HT + b, ang: 90, w: 38, h: 50 }
        );
      }
    return out;
  }
  function drawParkplatz(g, t) {
    if (t.type === "busbahnhof") return drawBusbahnhof(g, t);
    const x0 = t.x * T,
      y0 = t.y * T,
      road = lotRoad(t),
      ns = road === "N" || road === "S";
    el("rect", { x: x0 + 8, y: y0 + 8, width: T - 16, height: T - 16, rx: 6, fill: ROADC, stroke: C.pencil, "stroke-width": 1.6 }, g);
    lotSlots(t.x + "," + t.y).forEach(q =>
      el("rect", { x: q.cx - q.w / 2, y: q.cy - q.h / 2, width: q.w, height: q.h, fill: "none", stroke: "#fff", "stroke-width": 1.6 }, g)
    );
    /* Zufahrten: Lücke im Rand und Asphalt bis zur Strasse, mit Randsteinen */
    lotDirs(t).forEach(d => {
      const dn = d === "N" || d === "S",
        ex = x0 + HT + DIR[d][0] * (HT - 4),
        ey = y0 + HT + DIR[d][1] * (HT - 4),
        w = 40;
      el("rect", { x: ex - (dn ? w / 2 : 8), y: ey - (dn ? 8 : w / 2), width: dn ? w : 16, height: dn ? 16 : w, fill: ROADC }, g);
      const nb = X.Wd.tiles[t.x + DIR[d][0] + "," + (t.y + DIR[d][1])];
      if (nb && nb.type === "strasse") {
        const qx = x0 + HT + DIR[d][0] * HT,
          qy = y0 + HT + DIR[d][1] * HT,
          dep = nb.type === "strasse" ? Math.max(0, HT - STREETS[nb.kind].w / 2) + 2 : 0;
        el(
          "rect",
          {
            x: dn ? qx - w / 2 : DIR[d][0] > 0 ? qx : qx - dep,
            y: dn ? (DIR[d][1] > 0 ? qy : qy - dep) : qy - w / 2,
            width: dn ? w : dep,
            height: dn ? dep : w,
            fill: ROADC
          },
          X.gLot
        );
      }
      [-1, 1].forEach(sd => {
        const a = dn ? [ex + (sd * w) / 2, ey - 8] : [ex - 8, ey + (sd * w) / 2],
          b2 = dn ? [ex + (sd * w) / 2, ey + 8 + DIR[d][1] * 0] : [ex + 8, ey + (sd * w) / 2];
        el("line", { x1: a[0], y1: a[1], x2: b2[0], y2: b2[1], stroke: C.pencil, "stroke-width": 1.2 }, g);
      });
    });
    const px = x0 + HT + (ns ? 0 : -DIR[road][0] * 48),
      py = y0 + HT + (ns ? -DIR[road][1] * 48 : 0);
    el("rect", { x: px - 9, y: py - 9, width: 18, height: 18, rx: 3, fill: "#2f6fc0", stroke: C.pencil, "stroke-width": 0.8 }, g);
    el("text", { x: px, y: py + 5.5, "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: "#fff" }, g).textContent = "P";
  }
  function parkTileOf(i) {
    const v = X.Wd.vehicles[i];
    if (!v.park) return null;
    if (v.parkKey) return v.parkKey;
    const P = X.Wd.places[v.to];
    return P ? P.x + DIR[P.side][0] + "," + (P.y + DIR[P.side][1]) : null;
  }
  function lotUsers(key) {
    return X.Wd.vehicles
      .map((v, i) => i)
      .filter(i => {
        const v = X.Wd.vehicles[i];
        return (v.lotStart && v.lotTile === key && X.S[i] && X.S[i].lot) || parkTileOf(i) === key;
      });
  }
  /* Wer ein Feld hat, behält es: sonst hüpfen parkierte Fahrzeuge weiter, sobald ein anderes kommt oder geht */
  let slotMerk = { W: null, m: {} };
  function slotMap(key) {
    const U = lotUsers(key),
      n = lotSlots(key).length,
      used = new Set(),
      m = {};
    if (slotMerk.W !== X.Wd) slotMerk = { W: X.Wd, m: {} };
    [i => SLOTSEL[i], i => slotMerk.m[key + "|" + i]].forEach(wo =>
      U.forEach(i => {
        const k = wo(i);
        if (m[i] == null && k != null && k < n && !used.has(k)) {
          m[i] = k;
          used.add(k);
        }
      })
    );
    U.forEach(i => {
      if (m[i] != null) return;
      for (let k = 0; k < n; k++)
        if (!used.has(k)) {
          m[i] = k;
          used.add(k);
          break;
        }
    });
    U.forEach(i => (slotMerk.m[key + "|" + i] = m[i]));
    return m;
  }
  function parkSlot(i) {
    const v = X.Wd.vehicles[i],
      key = X.S[i] && X.S[i].lot ? v.lotTile : parkTileOf(i);
    if (!key) return null;
    const k = slotMap(key)[i];
    return k == null ? null : lotSlots(key)[k];
  }
  function tapSlot(key, k) {
    const m = slotMap(key),
      who = Object.keys(m).map(Number),
      taken = who.find(i => m[i] === k);
    if (taken != null) return;
    const cand = who.filter(i => X.S[i].lot || !X.S[i].gone);
    if (!cand.length) return;
    const last = SLOTSEL._last && SLOTSEL._last[key],
      j = cand[(cand.indexOf(last) + 1) % cand.length];
    SLOTSEL[j] = k;
    (SLOTSEL._last = SLOTSEL._last || {})[key] = j;
    const v = X.Wd.vehicles[j];
    X.say(`${v.person} (${v.t.n}) ${X.S[j].lot ? "steht jetzt" : "parkiert"} im Feld ${k + 1}.`);
    X.update();
  }
  /* Berg: drei Hügel wie von Hand gezeichnet. Berg und Tunnel verdecken die Sicht. */
  /* ---------- Tunnel, Sperrungen, Sichtwand ---------- */
  function drawTunnels(g) {
    Object.values(X.Wd.tiles).forEach(t => {
      if (t.type !== "strasse" || !t.tunnel) return;
      const gT = el("g", { class: "p3d" }, g); /* p3d: im Cockpit steht der Tunnel in 3D, die flache Zeichnung fällt weg */
      const x0 = t.x * T,
        y0 = t.y * T,
        ns = t.arms.includes("N");
      const h = STREETS[t.kind].w / 2 + 10;
      const r = ns ? [x0 + HT - h, y0 + 10, 2 * h, T - 20] : [x0 + 10, y0 + HT - h, T - 20, 2 * h];
      /* Der Tunnel liegt im Berg: die Decke ist Fels wie auf der Bergkachel, an beiden Enden ein Portal mit Bogen */
      const clip = "tclip" + t.x + "_" + t.y,
        cp = el("clipPath", { id: clip }, gT);
      el("rect", { x: r[0], y: r[1], width: r[2], height: r[3], rx: 10 }, cp);
      el("rect", { x: r[0], y: r[1], width: r[2], height: r[3], fill: "#d9cfba", rx: 10 }, gT); /* Fels auch in den Ecken */
      drawBerg(el("g", { "clip-path": `url(#${clip})` }, gT), x0, y0, { ohneGipfel: true });
      el("rect", { x: r[0], y: r[1], width: r[2], height: r[3], fill: "none", stroke: C.pencil, "stroke-width": 0.9, rx: 10 }, gT);
      const rw = STREETS[t.kind].w / 2 + 3; /* halbe Breite der Öffnung */
      [0, 1].forEach(e => {
        /* Portal: Steinrahmen quer über die Strasse, davor die dunkle Öffnung als Bogen (von oben gesehen: halbe Ellipse) */
        const sg = e ? 1 : -1,
          cx = ns ? x0 + HT : e ? r[0] + r[2] : r[0],
          cy = ns ? (e ? r[1] + r[3] : r[1]) : y0 + HT,
          d = 9;
        const P = (a, b) => (ns ? [cx + a, cy + b * sg] : [cx + b * sg, cy + a]),
          [ax, ay] = P(-rw - 4, -d - 3),
          [bx, by] = P(rw + 4, 2);
        el(
          "rect",
          {
            x: Math.min(ax, bx),
            y: Math.min(ay, by),
            width: Math.abs(bx - ax),
            height: Math.abs(by - ay),
            rx: 2,
            fill: "#cfc6b4",
            stroke: C.pencil,
            "stroke-width": 0.9
          },
          g
        );
        const [p0x, p0y] = P(-rw, 0),
          [p1x, p1y] = P(rw, 0),
          [qx, qy] = P(0, -d * 2);
        el("path", { d: `M${p0x} ${p0y} Q${qx} ${qy} ${p1x} ${p1y} Z`, fill: "#3a352e", stroke: C.pencil, "stroke-width": 0.7 }, gT);
        for (let k = -2; k <= 2; k++) {
          /* Steine im Rahmen */
          const [sx, sy] = P(k * (rw / 2.2), -d - 1.5);
          el("circle", { cx: sx, cy: sy, r: 0.9, fill: C.pencil, opacity: 0.5 }, gT);
        }
      });
      el(
        "text",
        {
          x: x0 + HT,
          y: y0 + HT + 4,
          "text-anchor": "middle",
          class: "hand",
          "font-size": 12,
          fill: C.ink,
          stroke: C.paper,
          "stroke-width": 2.6,
          "paint-order": "stroke",
          transform: ns ? `rotate(-90 ${x0 + HT} ${y0 + HT})` : ""
        },
        g
      ).textContent = "Tunnel";
    });
    if (X.Wd.wall) {
      const W_ = X.Wd.wall,
        a = W_.at * T;
      const ln = W_.axis === "x" ? { x1: a, y1: -8, x2: a, y2: X.Wd.rows * T + 8 } : { x1: -8, y1: a, x2: X.Wd.cols * T + 8, y2: a };
      el("line", { ...ln, stroke: C.p4, "stroke-width": 2.2, "stroke-dasharray": "7 4", opacity: 0.8 }, g);
      el(
        "text",
        { x: W_.axis === "x" ? a + 4 : 6, y: W_.axis === "x" ? 6 : a - 4, class: "hand", "font-size": 10, fill: C.p4 },
        g
      ).textContent = "Sichtwand";
    }
  }
  /* Vorwarnung: Sperrungen, die in den nächsten Minuten beginnen */
  function soonWarn() {
    const c = X.Wd.start + X.round,
      list = (X.Wd.blocks || []).filter(b => b.zone && b.from > c && b.from - c <= WARN);
    const dy = E.dynSoon(X.Wd, c, 3)
      .map(
        d =>
          `⚠ In ${d.at - c} ${d.at - c === 1 ? "Minute" : "Minuten"} (${fmtTime(d.at)}) kommt ${DYN_NAME[d.art]} (Kachel ${E.kachelName(d.x, d.y)}).`
      )
      .join(" ");
    if (!list.length) return dy;
    return (
      (dy ? dy + " " : "") +
      list
        .map(
          b =>
            `⚠ Achtung: In ${b.from - c} ${b.from - c === 1 ? "Minute" : "Minuten"} (${fmtTime(b.from)}) kommt ${b.art === "baustelle" ? "eine Baustelle" : b.art === "brand" ? "ein Brand" : "ein Unfall"} (orange markiert). Plant schon jetzt!`
        )
        .join(" ")
    );
  }
  function drawDynW() {
    const c = X.Wd.start + X.round,
      ST = E.STREETS;
    const geo = (x, y, ns, from, f) => {
      const cx = x * T + HT,
        cy = y * T + HT,
        t = tileAt(X.Wd, x, y),
        h = t && ST[t.kind] ? ST[t.kind].w / 2 : 30,
        ff = from === "S" || from === "E" ? 1 - f : f;
      return ns ? { x: cx - h + 2 * h * ff, y: cy, cx, cy, h } : { x: cx, y: cy - h + 2 * h * ff, cx, cy, h };
    };
    const farbe = X.Wd.haeuser ? "#e9b321" : undefined; /* Stadtplan: gelb wie in echt */
    const rot = new Set(
      E.dynState(X.Wd, c)
        .filter(o => o.art === "ampel")
        .map(o => o.k)
    );
    (X.Wd.dyn || []).forEach((d, k) => {
      if (d.art === "ampel") ampel(X.gBlk, d.x * T + HT, d.y * T + HT, ST[d.kind].w / 2, d.ns, rot.has(k));
      if (d.art !== "fuss") return;
      const g0 = geo(d.x, d.y, d.ns, d.from, 0);
      if (d.ns) zebra(X.gBlk, g0.cx - g0.h + 1, g0.cy - 16, g0.cx + g0.h - 1, g0.cy + 16, true, farbe);
      else zebra(X.gBlk, g0.cx - 16, g0.cy - g0.h + 1, g0.cx + 16, g0.cy + g0.h - 1, false, farbe);
    });
    E.dynSoon(X.Wd, c, 3).forEach(d => {
      const z = d.zone;
      warnMark(X.gBlk, z.cx, z.cy - 12, `${fmtTime(d.at)} · noch ${d.at - c} Min.`);
    });
    E.dynState(X.Wd, c).forEach(o => {
      if (o.art === "fuss") {
        const g = geo(o.x, o.y, o.ns, o.from, o.f);
        person(X.gBlk, g.x, g.y, o.ns ? 90 : 0);
      } else if (o.art === "fels") {
        const g = geo(o.x, o.y, o.ns, o.from, o.f),
          dir = o.from === "N" || o.from === "W" ? 1 : -1;
        rock(X.gBlk, g.x, g.y, o.ns ? dir : 0, o.ns ? 0 : dir);
      } else if (o.art === "brücke") {
        const t = tileAt(X.Wd, o.x, o.y),
          h = ST[t.kind].w / 2 + 3,
          cx = o.x * T + HT,
          cy = o.y * T + HT;
        if (o.ns) openBridge(X.gBlk, cx - h, o.y * T, cx + h, o.y * T + T, false);
        else openBridge(X.gBlk, o.x * T, cy - h, o.x * T + T, cy + h, true);
        el(
          "text",
          {
            x: cx,
            y: cy - h - 4,
            "text-anchor": "middle",
            class: "hand",
            "font-size": 10,
            fill: "#2f6fc0",
            stroke: C.paper,
            "stroke-width": 2.4,
            "paint-order": "stroke"
          },
          X.gBlk
        ).textContent = "Klappbrücke offen";
      } else if (o.art === "schiff") {
        const P = o.path,
          a = P[Math.max(0, o.idx - 1)],
          b = P[Math.min(P.length - 1, o.idx + 1)],
          ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI + (o.dir < 0 ? 180 : 0);
        ship(X.gBlk, o.x * T + HT, o.y * T + HT, ang);
      }
    });
  }
  let blkStand = null;
  function drawBlocks(now) {
    if (!X.gBlk) return;
    /* Stadtkarten haben hunderte Teile: nur neu zeichnen, wenn eine neue Runde oder Lage da ist */
    if (X.Wd.haeuser && blkStand && blkStand.g === X.gBlk && blkStand.S === X.S && blkStand.r === X.round && X.gBlk.childNodes.length)
      return;
    blkStand = { g: X.gBlk, S: X.S, r: X.round };
    X.gBlk.innerHTML = "";
    drawDynW();
    /* Klappbrücke offen, solange ein selbst gesteuertes Schiff darunter durchfährt */
    netzSperrt(["schiff"]).forEach(k => {
      const [x, y] = k.split(",").map(Number),
        t = tileAt(X.Wd, x, y);
      if (!t || t.kind !== "brücke") return;
      const h = STREETS[t.kind].w / 2 + 3,
        cx = x * T + HT,
        cy = y * T + HT;
      if (t.arms.includes("N")) openBridge(X.gBlk, cx - h, y * T, cx + h, y * T + T, false);
      else openBridge(X.gBlk, x * T, cy - h, x * T + T, cy + h, true);
    });
    if (!X.Wd.blocks || !X.Wd.blocks.length) return;
    const c = X.Wd.start + X.round,
      m = clearedMask(X.S);
    X.Wd.blocks.forEach(b => {
      if (!b.zone) return;
      const on = blockOn(b, c, m),
        soon = c < b.from;
      if (!on && !soon) return;
      const P = b.zone.poly,
        x0 = P[0][0],
        y0 = P[0][1],
        w = P[1][0] - x0,
        h = P[2][1] - y0;
      if (on && b.need) {
        const Z = blauZone(b);
        el(
          "rect",
          {
            x: Z.x0,
            y: Z.y0,
            width: Z.x1 - Z.x0,
            height: Z.y1 - Z.y0,
            rx: 8,
            fill: "#2f6fc0",
            "fill-opacity": 0.09,
            stroke: "#2f6fc0",
            "stroke-width": 1.4,
            "stroke-dasharray": "6 4"
          },
          X.gBlk
        );
        el(
          "text",
          {
            x: (Z.x0 + Z.x1) / 2,
            y: Z.y1 + 11,
            "text-anchor": "middle",
            class: "hand",
            "font-size": 9,
            fill: "#2f6fc0",
            stroke: C.paper,
            "stroke-width": 2.4,
            "paint-order": "stroke"
          },
          X.gBlk
        ).textContent = `${VT[b.need].n}: im blauen Bereich 1 Runde mit 0 km/h stehen`;
      }
      if (soon && b.from - c <= WARN) {
        el(
          "rect",
          {
            x: x0,
            y: y0,
            width: w,
            height: h,
            fill: "#ee8620",
            "fill-opacity": 0.14,
            stroke: "#ee8620",
            "stroke-width": 1.6,
            "stroke-dasharray": "5 3"
          },
          X.gBlk
        );
        const cx = x0 + w / 2,
          cy = y0 + h / 2;
        el("path", { d: `M${cx} ${cy - 10} l10 17 h-20 Z`, fill: "#ffd23a", stroke: C.ink, "stroke-width": 0.9 }, X.gBlk);
        el("text", { x: cx, y: cy + 5, "text-anchor": "middle", class: "hand", "font-size": 11, fill: C.ink }, X.gBlk).textContent = "!";
        el(
          "text",
          {
            x: cx,
            y: y0 - 3,
            "text-anchor": "middle",
            class: "hand",
            "font-size": 10,
            fill: "#b3560e",
            stroke: C.paper,
            "stroke-width": 2.6,
            "paint-order": "stroke"
          },
          X.gBlk
        ).textContent = `${ARTN[b.art]} ab ${fmtTime(b.from)} · noch ${b.from - c} Min.`;
        return;
      }
      el(
        "rect",
        {
          x: x0,
          y: y0,
          width: w,
          height: h,
          fill: on ? "#fff" : "none",
          stroke: C.red,
          "stroke-width": on ? 1.6 : 1,
          "stroke-dasharray": on ? "4 3" : "2 3",
          opacity: on ? 0.95 : 0.6
        },
        X.gBlk
      );
      if (on && b.bild && X.Wd.bilder && X.Wd.bilder[b.bild]) {
        lookImage(X.gBlk, X.Wd.bilder[b.bild], x0 + w / 2, y0 + h / 2, Math.max(w, h) * 1.05, 0);
        return;
      }
      if (on) {
        for (let k = 0; k < 5; k++) {
          const cx = x0 + (w * (k + 0.5)) / 5,
            cy = y0 + h / 2;
          el(
            "path",
            {
              d: `M${cx} ${cy - 5} L${cx + 3.5} ${cy + 4} L${cx - 3.5} ${cy + 4} Z`,
              fill: "#ee8620",
              stroke: C.pencil,
              "stroke-width": 0.4
            },
            X.gBlk
          );
        }
        if (b.art === "brand") {
          const cx = x0 + w / 2,
            cy = y0 + h / 2;
          el(
            "path",
            {
              d: `M${cx} ${cy - 11} C${cx + 9} ${cy - 3} ${cx + 6} ${cy + 6} ${cx} ${cy + 7} C${cx - 6} ${cy + 6} ${cx - 9} ${cy - 3} ${cx} ${cy - 11} Z`,
              fill: "#e8502a",
              stroke: C.pencil,
              "stroke-width": 0.5
            },
            X.gBlk
          );
          el(
            "path",
            {
              d: `M${cx} ${cy - 4} C${cx + 4} ${cy} ${cx + 3} ${cy + 5} ${cx} ${cy + 6} C${cx - 3} ${cy + 5} ${cx - 4} ${cy} ${cx} ${cy - 4} Z`,
              fill: "#ffd23a"
            },
            X.gBlk
          );
        }
        if (b.art === "unfall") {
          const cx = x0 + w / 2,
            cy = y0 + h / 2;
          el(
            "rect",
            {
              x: cx - 14,
              y: cy - 6,
              width: 16,
              height: 9,
              rx: 2,
              fill: C.p2,
              stroke: C.pencil,
              "stroke-width": 0.5,
              transform: `rotate(-18 ${cx} ${cy})`
            },
            X.gBlk
          );
          el(
            "rect",
            {
              x: cx - 2,
              y: cy - 3,
              width: 16,
              height: 9,
              rx: 2,
              fill: C.p1,
              stroke: C.pencil,
              "stroke-width": 0.5,
              transform: `rotate(22 ${cx} ${cy})`
            },
            X.gBlk
          );
        }
      }
      el(
        "text",
        {
          x: x0 + w / 2,
          y: y0 - 3,
          "text-anchor": "middle",
          class: "hand",
          "font-size": 9,
          fill: C.red,
          stroke: C.paper,
          "stroke-width": 2.4,
          "paint-order": "stroke"
        },
        X.gBlk
      ).textContent =
        ARTN[b.art] + (on ? (b.to == null ? ` · ${VT[b.need].n} kommen lassen` : ` bis ${fmtTime(b.to)}`) : ` ab ${fmtTime(b.from)}`);
    });
  }
  function blauBlock(i) {
    const v = X.Wd.vehicles[i],
      m = clearedMask(X.S),
      c = X.Wd.start + X.round;
    if (!v.t.blau || X.S[i].gone || !X.Wd.blocks) return null;
    return X.Wd.blocks.find(b => b.need === v.key && b.zone && !(m & (1 << b.id)) && b.from <= c + 1) || null;
  }
  function blauNote(i) {
    const v = X.Wd.vehicles[i],
      b = blauBlock(i);
    if (!b) return "";
    const k = blauFelder(X.Wd, v, X.S[i], b),
      wo = { unfall: "beim Unfall", brand: "beim Brand", baustelle: "bei der Baustelle" }[b.art];
    if (k === 0)
      return X.plan[i] === 0
        ? `Im blauen Bereich ${wo}. Mit 0 km/h eine Runde stehen bleiben: Dann ist die Strasse frei.`
        : `Du bist schon im blauen Bereich ${wo}! Stell auf 0 km/h, dann ist die Strasse nach dieser Runde frei.`;
    if (k == null) return `Blaulicht! Fahr in den blauen Bereich ${wo} und bleib dort eine Runde stehen.`;
    return k > 0
      ? `Blaulicht! Noch ${k} ${k === 1 ? "Feld" : "Felder"} bis zum blauen Bereich ${wo}. Dort eine Runde mit 0 km/h stehen bleiben.`
      : `Zu weit gefahren: ${-k} ${k === -1 ? "Feld" : "Felder"} zurück in den blauen Bereich.`;
  }
  /* ---------- Sicht: Berg und Tunnel verdecken ----------
   Gilt in Welten mit Tunnel, Berg oder Sichtwand, für Mitspielende auf ihrem eigenen Gerät (auch schon beim Einrichten).
   Von Front und Heck jedes eigenen Fahrzeugs aus wird zu jeder Kachel geschaut. Liegt dazwischen ein Berg oder ein Tunnel
   (ausser dem, in dem das Fahrzeug gerade ist), ist die Kachel verdeckt: Fahrzeuge, Sperrungen und Züge dort sieht man nicht,
   die Strassen bleiben hellgrau sichtbar. Die Sichtwand verdeckt alles auf ihrer anderen Seite. */
  const hasSight = () =>
    !!X.Wd && (!!X.Wd.wall || Object.values(X.Wd.tiles).some(t => t.type === "berg" || (t.type === "strasse" && t.tunnel)));
  function rayFree(ox, oy, tx, ty, skip) {
    let cx = Math.floor(ox),
      cy = Math.floor(oy);
    const ex = Math.floor(tx),
      ey = Math.floor(ty),
      dx = tx - ox,
      dy = ty - oy,
      sx = Math.sign(dx),
      sy = Math.sign(dy);
    const tdx = dx ? Math.abs(1 / dx) : 1e9,
      tdy = dy ? Math.abs(1 / dy) : 1e9;
    let mx = dx ? (sx > 0 ? cx + 1 - ox : ox - cx) * tdx : 1e9,
      my = dy ? (sy > 0 ? cy + 1 - oy : oy - cy) * tdy : 1e9;
    for (let n = 0; n < 64; n++) {
      if (cx === ex && cy === ey) return true;
      if (mx < my) {
        mx += tdx;
        cx += sx;
      } else {
        my += tdy;
        cy += sy;
      }
      if (cx === ex && cy === ey) return true;
      const k = cx + "," + cy;
      if (k !== skip && sightBlock(X.Wd.tiles[k])) return false;
    }
    return true;
  }
  const wallSide = (x, y) => (X.Wd.wall ? Math.sign((X.Wd.wall.axis === "x" ? x : y) - X.Wd.wall.at) || 1 : 0);
  let sightCache = { key: "", val: null };
  function sight(ss) {
    if (X.NET.mode !== "player" || !hasSight()) return null;
    const mine = X.Wd.vehicles.map((v, i) => i).filter(i => X.NET.assign[i] === X.NET.id && !X.S[i].gone),
      eyes = [];
    /* Wer erst knapp (weniger als 20 mm) in der Tunnelkachel ist, steht noch davor. */
    const eyeAt = p => {
      let px = p.x,
        py = p.y;
      const cx = Math.floor(px / T),
        cy = Math.floor(py / T),
        t = X.Wd.tiles[cx + "," + cy];
      if (t && t.type === "strasse" && t.tunnel) {
        const ns = t.arms.includes("N"),
          u = ns ? py - cy * T : px - cx * T;
        if (u < 20) {
          if (ns) py = cy * T - 1;
          else px = cx * T - 1;
        } else if (u > T - 20) {
          if (ns) py = (cy + 1) * T + 1;
          else px = (cx + 1) * T + 1;
        }
      }
      const x = px / T,
        y = py / T,
        c = Math.floor(x) + "," + Math.floor(y),
        t2 = X.Wd.tiles[c],
        inT = !!(t2 && t2.type === "strasse" && t2.tunnel);
      return { x, y, skip: inT ? c : null, inT };
    };
    mine.forEach(i => {
      const B = bodyAt(X.Wd.vehicles[i], ss[i], X.S[i].ln || 0);
      eyes.push(eyeAt(B.f), eyeAt(B.r));
    });
    const key = eyes.map(e => e.x.toFixed(2) + "," + e.y.toFixed(2)).join(";") + "|" + mine.join(",");
    if (sightCache.key === key) return sightCache.val;
    const vis = new Set(),
      real = new Set(),
      inT = eyes.some(e => e.inT);
    eyes.forEach(e => real.add(Math.floor(e.x) + "," + Math.floor(e.y)));
    for (let x = 0; x < X.Wd.cols; x++)
      for (let y = 0; y < X.Wd.rows; y++) {
        const k = x + "," + y;
        if (sightBlock(X.Wd.tiles[k])) {
          vis.add(k);
          continue;
        }
        const pts = [
          [x + 0.5, y + 0.5],
          [x + 0.2, y + 0.2],
          [x + 0.8, y + 0.2],
          [x + 0.2, y + 0.8],
          [x + 0.8, y + 0.8]
        ];
        if (
          eyes.some(
            e =>
              (Math.floor(e.x) === x && Math.floor(e.y) === y) ||
              pts.some(([px, py]) => (!X.Wd.wall || inT || wallSide(e.x, e.y) === wallSide(px, py)) && rayFree(e.x, e.y, px, py, e.skip))
          )
        ) {
          vis.add(k);
          real.add(k);
        }
      }
    const hidden = [];
    for (let x = 0; x < X.Wd.cols; x++) for (let y = 0; y < X.Wd.rows; y++) if (!vis.has(x + "," + y)) hidden.push([x, y]);
    const cellOf = (px, py) => Math.floor(px / T) + "," + Math.floor(py / T),
      hidVeh = new Set();
    X.Wd.vehicles.forEach((v, i) => {
      if (mine.includes(i) || X.S[i].gone) return;
      const B = bodyAt(v, ss[i], X.S[i].ln || 0);
      if (!real.has(cellOf(B.f.x, B.f.y)) && !real.has(cellOf(B.r.x, B.r.y))) hidVeh.add(i);
    });
    const val = { vis: real, hidden, hidVeh, none: !mine.length, eye: eyes[0], cellOf };
    sightCache = { key, val };
    return val;
  }
  let hidSig = "";
  function drawFog(ss) {
    if (!X.gFog) return;
    X.gFog.innerHTML = "";
    const sg = sight(ss);
    if (sg && sg.hidden.length) {
      sg.hidden.forEach(([x, y]) => el("rect", { x: x * T - 0.5, y: y * T - 0.5, width: T + 1, height: T + 1, fill: C.paper }, X.gFog));
      /* Strassen bleiben hellgrau sichtbar: man weiss, wohin es geht, aber nicht, wer dort fährt */
      sg.hidden.forEach(([x, y]) => {
        const t = X.Wd.tiles[x + "," + y];
        if (!t || (t.type !== "strasse" && t.type !== "gleis")) return;
        const cx = x * T + HT,
          cy = y * T + HT,
          w = t.type === "gleis" ? 6 : STREETS[t.kind] ? STREETS[t.kind].w : 40;
        (t.arms || []).forEach(d => {
          const ex = d === "E" ? T / 2 : d === "W" ? -T / 2 : 0,
            ey = d === "S" ? T / 2 : d === "N" ? -T / 2 : 0;
          el("line", { x1: cx, y1: cy, x2: cx + ex, y2: cy + ey, stroke: "#d6d3cc", "stroke-width": w, "stroke-linecap": "butt" }, X.gFog);
        });
        if (
          (t.arms || []).length !== 2 ||
          !((t.arms.includes("N") && t.arms.includes("S")) || (t.arms.includes("E") && t.arms.includes("W")))
        )
          el("rect", { x: cx - w / 2, y: cy - w / 2, width: w, height: w, fill: "#d6d3cc" }, X.gFog);
        if (t.type === "strasse")
          (t.arms || []).forEach(d => {
            const ex = d === "E" ? T / 2 : d === "W" ? -T / 2 : 0,
              ey = d === "S" ? T / 2 : d === "N" ? -T / 2 : 0;
            el(
              "line",
              { x1: cx, y1: cy, x2: cx + ex, y2: cy + ey, stroke: C.paper, "stroke-width": 1, "stroke-dasharray": "6 6", opacity: 0.9 },
              X.gFog
            );
          });
      });
      const e = sg.eye,
        [lx, ly] = e
          ? sg.hidden.reduce((b, c) =>
              Math.hypot(c[0] + 0.5 - e.x, c[1] + 0.5 - e.y) < Math.hypot(b[0] + 0.5 - e.x, b[1] + 0.5 - e.y) ? c : b
            )
          : sg.hidden[0];
      el(
        "text",
        { x: lx * T + HT, y: ly * T + HT + 4, "text-anchor": "middle", class: "hand", "font-size": 12, fill: C.p4 },
        X.gFog
      ).textContent = sg.none ? "Verdeckt, bis du dein Fahrzeug hast" : "Verdeckt: fragt nach!";
    }
    const hv = sg ? sg.hidVeh : new Set(),
      sig = [...hv].join(",");
    if (sig !== hidSig) {
      hidSig = sig;
      X.Wd.vehicles.forEach((v, i) => {
        const c = X.$("card" + i);
        if (c) c.classList.toggle("versteckt", hv.has(i));
      });
      const c0 = X.$("card0"),
        box = c0 && c0.parentNode;
      if (box) {
        let n = box.querySelector(".verstecktinfo");
        if (!n) {
          n = document.createElement("p");
          n.className = "verstecktinfo hint";
          box.appendChild(n);
        }
        n.hidden = !hv.size;
        n.textContent =
          hv.size === 1
            ? "Ein Fahrzeug ist auf der anderen Seite. Fragt nach, wo es ist!"
            : `${hv.size} Fahrzeuge sind auf der anderen Seite. Fragt nach, wo sie sind!`;
      }
    }
    return sg;
  }
  return {
    get gTrain() {
      return gTrain;
    },
    set gTrain(q) {
      gTrain = q;
    },
    get gBar() {
      return gBar;
    },
    set gBar(q) {
      gBar = q;
    },
    get holdPos() {
      return holdPos;
    },
    set holdPos(q) {
      holdPos = q;
    },
    get holdTr() {
      return holdTr;
    },
    set holdTr(q) {
      holdTr = q;
    },
    get bimmel() {
      return bimmel;
    },
    get drawRailStatic() {
      return drawRailStatic;
    },
    get drawBarriers() {
      return drawBarriers;
    },
    get trainPos() {
      return trainPos;
    },
    get drawTrains() {
      return drawTrains;
    },
    get renderFahrplan() {
      return renderFahrplan;
    },
    get barrierNote() {
      return barrierNote;
    },
    get lotSlots() {
      return lotSlots;
    },
    get drawParkplatz() {
      return drawParkplatz;
    },
    get parkTileOf() {
      return parkTileOf;
    },
    get parkSlot() {
      return parkSlot;
    },
    get tapSlot() {
      return tapSlot;
    },
    get drawTunnels() {
      return drawTunnels;
    },
    get soonWarn() {
      return soonWarn;
    },
    get drawBlocks() {
      return drawBlocks;
    },
    get blauBlock() {
      return blauBlock;
    },
    get blauNote() {
      return blauNote;
    },
    get sight() {
      return sight;
    },
    get drawFog() {
      return drawFog;
    }
  };
}
