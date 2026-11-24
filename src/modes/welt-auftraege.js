/* Aus welt.js herausgelöst (auftraege). X = Zugang zum Spielzustand der Spielart. */
import * as E from "../engine/welt.js";
import { LEVELS, CUSTOM_TEMPLATE } from "../levels/welt.js";
import { teilenLevel, teilenKarte, empfangen } from "../teilen.js";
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
import { baukasten as baukastenFn } from "./welt-baukasten.js";
import { bahnSicht as bahnSichtFn } from "./welt-bahn.js";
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
const GETEILT = { fn: null, def: false };
export function auftraege(X) {
  function auSnap() {
    return {
      VR: X.Wd.vehicles.map(v => ({
        route: v.route,
        stops: v.stops,
        goal: v.goal,
        from: v.from,
        to: v.to,
        via: v.via,
        deadline: v.deadline,
        intent: v.intent,
        job: v.job,
        pending: v.pending,
        lastJob: v.lastJob
      })),
      JB: X.JB.map(j => ({ ...j }))
    };
  }
  function auRestore(hh) {
    hh.VR.forEach((o, i) => Object.assign(X.Wd.vehicles[i], o));
    X.JB = hh.JB.map(j => ({ ...j }));
  }
  function auAfter(before, now, msgs) {
    const c = X.Wd.start + X.round,
      q = AU.afterRound(X.Wd, before, X.S, X.NST, X.JB, c);
    X.S = q.S;
    let star = 0;
    q.msgs.forEach(m => {
      const v = X.Wd.vehicles[m.i],
        B = bodyAt(v, X.S[m.i].s);
      msgs.push(m.t);
      if (m.kind === "pick") X.fx.push({ type: "text", t: "abgeholt ✓", x: B.cx, y: B.cy - 20, c: pcol(v.pi), t0: now, life: 1300 });
      if (m.kind === "done") {
        X.arrivedAt[m.i] = c;
        X.fx.push({ type: "stars", x: B.cx, y: B.cy, c: pcol(v.pi), t0: now, life: 1100 });
        X.ding();
        if (m.star) star++;
      }
    });
    if (q.msgs.some(m => m.kind === "pick" || m.kind === "done")) (X.buildMap(), X.buildCards());
    const nu = X.JB.filter(j => j.state === "neu" && j.at === c);
    nu.forEach(j => msgs.push(`Neuer Auftrag: ${j.text} (${j.from} → ${j.to}, bis ${fmtTime(j.until)})`));
    if (AU.over(X.JB, c, X.Wd)) {
      X.finished = true;
      setTimeout(X.fanfare, 380);
      const sc = AU.score(X.JB),
        st = Math.round((sc.stars / sc.all) * 3);
      const msg = `${"★".repeat(st)}${"☆".repeat(3 - st)}  Feierabend um ${fmtTime(c)}. ${sc.done} von ${sc.all} Aufträgen erledigt, ${sc.stars} davon rechtzeitig.`;
      X.endWith(extra => X.say(msg, "good", [["Nochmals spielen", () => X.loadLevel(X.lvl)]].concat(extra)));
      setTimeout(() => feierabend(c, sc, st), 900);
    } else {
      const w = X.bahnSicht.soonWarn();
      X.say(msgs.concat(w ? [w] : []).join(" ") || "Wie geht es weiter? Plane die nächste Runde.", w ? "warn" : msgs.length ? "good" : "");
    }
  }
  /* Schlussfenster: deutlich zeigen, dass der Arbeitstag vorbei ist */
  function feierabend(c, sc, st) {
    const old = document.getElementById("feierabend");
    if (old) old.remove();
    const d = document.createElement("dialog");
    d.id = "feierabend";
    d.className = "box feierabend";
    const offen = sc.all - sc.done,
      gut =
        sc.done === sc.all && sc.stars === sc.all
          ? "Alles erledigt und alles rechtzeitig. Seebach ist stolz auf euch!"
          : sc.done === sc.all
            ? "Alles erledigt! Ein paar Aufträge waren etwas spät."
            : `${offen === 1 ? "Ein Auftrag ist" : offen + " Aufträge sind"} liegen geblieben. Morgen ist ein neuer Tag.`;
    d.innerHTML = `<h2 class="hand">Feierabend!</h2>
      <p class="sterne" aria-label="${st} von 3 Sternen">${"★".repeat(st)}${"☆".repeat(3 - st)}</p>
      <p>Es ist ${fmtTime(c)}. Der Arbeitstag in Seebach ist vorbei.</p>
      <p><b>${sc.done} von ${sc.all}</b> Aufträgen erledigt, <b>${sc.stars}</b> davon rechtzeitig.</p>
      <p class="meta">${gut}</p>
      <div class="opts"><button type="button" id="faNochmal">Nochmals spielen</button><button type="button" class="small" id="faZu">Karte anschauen</button></div>`;
    document.body.appendChild(d);
    const zu = () => {
      d.close && d.close();
      d.remove();
    };
    d.querySelector("#faNochmal").onclick = () => {
      zu();
      X.loadLevel(X.lvl);
    };
    d.querySelector("#faZu").onclick = zu;
    d.addEventListener("cancel", zu);
    if (d.showModal) d.showModal();
    else d.setAttribute("open", "");
  }
  /* Mehrspiel: Aufträge und Wege als kleine Daten für die anderen Geräte */
  function auNet() {
    return {
      JB: X.JB,
      V: X.Wd.vehicles.map(v => ({
        r: E.routeJSON(v.route),
        goal: v.goal,
        from: v.from,
        to: v.to,
        via: v.via,
        deadline: v.deadline,
        intent: v.intent,
        job: v.job,
        pending: v.pending,
        lastJob: v.lastJob
      }))
    };
  }
  function auNetApply(a) {
    if (!a) return;
    X.JB = (a.JB || []).map(j => ({ ...j }));
    (a.V || []).forEach((o, i) => {
      const v = X.Wd.vehicles[i];
      if (!v) return;
      const r = E.routeRestore(X.Wd, o.r);
      if (r) {
        v.route = r;
        v.stops = [];
      }
      ["goal", "from", "to", "via", "deadline", "intent", "job", "pending", "lastJob"].forEach(k => {
        v[k] = o[k];
      });
    });
  }
  function auTake(i, jid) {
    if (X.NET && X.NET.mode === "player") {
      if (X.NET.canZentrale()) X.NET.take(i, jid);
      else X.say("Aufträge verteilt die Zentrale.", "bad");
      return;
    }
    if (X.anim || X.finished) return;
    const res = AU.assign(X.Wd, X.S, X.NST, X.JB, i, jid);
    if (res.error) {
      X.say(`${X.Wd.vehicles[i].person}: ${res.error}`, "bad");
      X.update();
      return;
    }
    X.S = res.S;
    X.plan[i] = 0;
    X.planLn[i] = 0;
    X.arrivedAt[i] = null;
    X.refreshNpc();
    X.buildMap();
    X.buildCards();
    const j = X.JB[jid];
    X.say(
      `${X.Wd.vehicles[i].person} übernimmt: ${j.text} ${res.picked ? `Schon ${atPlace(j.from)}, also direkt nach ${j.to}.` : `Zuerst ${atPlace(j.from)} abholen.`}${res.turned ? " Wendet dafür." : ""}`,
      "good"
    );
    X.update();
  }
  function renderJobs() {
    const box = X.$("auftraege");
    if (!box || !X.JB) return;
    const c = X.Wd.start + X.round,
      sc = AU.score(X.JB);
    const free = X.Wd.vehicles.map((v, i) => AU.frei(X.Wd, X.S, i));
    const row = j => {
      const left = j.until - c,
        late = left < 0;
      const who = X.Wd.vehicles.findIndex(v => AU.TYP[j.typ].key === v.key);
      const btn =
        j.state === "neu"
          ? `<button class="small" data-take="${who}:${j.id}" ${who >= 0 && free[who] && !X.anim && !X.finished && (!X.NET || X.NET.canZentrale()) ? "" : "disabled"}>${TYPN[j.typ]} übernimmt</button>`
          : "";
      const st =
        j.state === "fertig"
          ? j.star
            ? "✓ rechtzeitig"
            : "✓ zu spät"
          : j.state === "unterwegs"
            ? j.picked
              ? "unterwegs zum Ziel"
              : "auf dem Weg zum Abholen"
            : late
              ? "schon zu spät"
              : `noch ${left} Min.`;
      return `<li class="job ${j.state}${late && j.state !== "fertig" ? " late" : ""}"><span class="jt">${TYPN[j.typ]}</span><span class="jw"><b>${esc(j.from)} → ${esc(j.to)}</b> · bis ${fmtTime(j.until)}<br><span class="meta">${esc(j.text)} · ${st}</span></span>${btn}</li>`;
    };
    const pick = X.round === 0 && !X.anim && !X.history.length ? auPickHTML() : "";
    const open = X.JB.filter(j => j.state === "neu" && j.at <= c),
      run = X.JB.filter(j => j.state === "unterwegs"),
      done = X.JB.filter(j => j.state === "fertig"),
      soon = X.JB.filter(j => j.state === "neu" && j.at > c).slice(0, 3);
    box.innerHTML = `<div class="jhead"><b class="hand">Aufträge</b><span class="meta">${sc.done} von ${sc.all} erledigt · ${sc.stars} rechtzeitig · Feierabend ${AU.endOf(X.Wd)}</span></div>${pick}
    ${open.length ? `<h4>Offen</h4><ul>${open.map(row).join("")}</ul>` : `<p class="meta">Gerade keine offenen Aufträge.</p>`}
    ${run.length ? `<h4>Unterwegs</h4><ul>${run.map(row).join("")}</ul>` : ""}
    ${soon.length ? `<p class="meta">Bald: ${soon.map(j => `${fmtTime(j.at)} ${TYPN[j.typ]} ${esc(j.from)} → ${esc(j.to)}`).join(" · ")}</p>` : ""}
    ${done.length ? `<details><summary class="meta">Erledigt (${done.length})</summary><ul>${done.map(row).join("")}</ul></details>` : ""}`;
    box.querySelectorAll("button[data-take]").forEach(
      b =>
        (b.onclick = () => {
          const [i, jid] = b.dataset.take.split(":").map(Number);
          auTake(i, jid);
        })
    );
    box.querySelectorAll("input[data-typ]").forEach(
      x =>
        (x.onchange = () => {
          const t = x.dataset.typ;
          let ty = X.auSel.typen.filter(q => q !== t);
          if (x.checked) ty = ty.concat([t]);
          if (!ty.length) {
            x.checked = true;
            return;
          }
          auSet({ typen: ty, jobs: X.auSel.jobs });
        })
    );
    box.querySelectorAll("input[data-job]").forEach(
      x =>
        (x.onchange = () => {
          const id = +x.dataset.job;
          let js = X.auSel.jobs ? X.auSel.jobs.slice() : AU.jobsOf(X.Wd).map((q, k) => k);
          js = js.filter(q => q !== id);
          if (x.checked) js.push(id);
          auSet({ typen: X.auSel.typen, jobs: js.length === AU.jobsOf(X.Wd).length ? null : js });
        })
    );
    box
      .querySelectorAll("[data-auall]")
      .forEach(b => (b.onclick = () => auSet(b.dataset.auall === "alle" ? AUSEL_ALL : { typen: X.auSel.typen, jobs: [] })));
    const tv = box.querySelector("#auVerkehr");
    if (tv)
      tv.onchange = () => {
        X.trafficOn = tv.checked;
        X.trafficUi();
        X.loadLevel(X.lvl);
      };
  }
  /* Schwierigkeit der Aufträge: 1 leicht (mehr Zeit, kein Verkehr), 2 mittel, 3 schwer (knappere Zeit, Verkehr) */
  let auStufe = 2;
  try {
    auStufe = +(localStorage.getItem("av-auftrag-stufe") || 2) || 2;
  } catch (e) {}
  function auUntil() {
    const add = auStufe === 1 ? 10 : auStufe === 3 ? -4 : 0;
    return AU.jobsOf(X.Wd).map(j => {
      const at = E.timeAfter(E.parseTime(j[1]), X.Wd.start),
        u = E.timeAfter(E.parseTime(j[4]), X.Wd.start) + add;
      return Math.max(at + 8, u);
    });
  }
  /* Start der Aufträge: zuerst wählen, was man fährt, und wie schwer */
  function auStart() {
    const old = X.$("audlg");
    if (old) old.remove();
    const d = document.createElement("dialog");
    d.id = "audlg";
    d.className = "box audlg";
    const pre = X.auSel.typen.length === 1 ? X.auSel.typen[0] : "pizza";
    d.innerHTML = `<form method="dialog"><h2>Was fährst du heute?</h2>
    <div class="aupick">${[
      ["pizza", "🍕", "Pizza", "mit dem Töff"],
      ["taxi", "🚕", "Taxi", "mit dem Auto"],
      ["paket", "📦", "Pakete", "mit dem Lastwagen"]
    ]
      .map(
        ([k, ic, n, s2]) =>
          `<button type="button" class="aucard" data-k="${k}" aria-pressed="${k === pre}"><span class="ic">${ic}</span><b>${n}</b><small>${s2}</small></button>`
      )
      .join("")}</div>
    <h3>Wie schwer?</h3><div class="seg austufe">${[
      [1, "Leicht", "mehr Zeit, kein Verkehr"],
      [2, "Mittel", "mit Verkehr"],
      [3, "Schwer", "wenig Zeit, mit Verkehr"]
    ]
      .map(
        ([n, l, t]) => `<button type="button" data-st="${n}" aria-pressed="${n === auStufe}" title="${t}">${l}<small>${t}</small></button>`
      )
      .join("")}</div>
    <div class="opts"><button type="submit" id="auGo" class="big">Los!</button></div></form>`;
    document.body.appendChild(d);
    let k = pre;
    d.querySelectorAll(".aucard").forEach(
      b =>
        (b.onclick = () => {
          k = b.dataset.k;
          d.querySelectorAll(".aucard").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
        })
    );
    d.querySelectorAll(".austufe [data-st]").forEach(
      b =>
        (b.onclick = () => {
          auStufe = +b.dataset.st;
          d.querySelectorAll(".austufe [data-st]").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
        })
    );
    d.querySelector("form").onsubmit = e => {
      e.preventDefault();
      d.close();
      d.remove();
      try {
        localStorage.setItem("av-auftrag-stufe", String(auStufe));
      } catch (er) {}
      X.trafficOn = auStufe > 1;
      X.trafficUi();
      auSet({ typen: [k], jobs: null });
      X.say(
        { pizza: "Pizza ausliefern", taxi: "Taxi fahren", paket: "Pakete bringen" }[k] +
          " · " +
          ["", "leicht", "mittel", "schwer"][auStufe] +
          ". Wähle unten den ersten Auftrag.",
        "good"
      );
    };
    if (d.showModal) d.showModal();
    else d.setAttribute("open", "");
  }
  function auSet(q) {
    X.auSel = q;
    try {
      localStorage.setItem("av-auftrag-wahl", JSON.stringify(q));
    } catch (e) {}
    X.loadLevel(X.lvl);
  }
  /* Vor dem Start: Wer fährt, welche Aufträge zählen, Verkehr an/aus */
  function auPickHTML() {
    const T = [
        ["pizza", "Pizza-Töff"],
        ["taxi", "Taxi"],
        ["paket", "Lastwagen (Pakete)"]
      ],
      on = id => !X.auSel.jobs || X.auSel.jobs.includes(id);
    return `<details class="aupick"><summary class="hand">Einrichten: Wer fährt, welche Aufträge?</summary>
    <p class="meta">Zuerst die Fahrzeuge wählen, dann die Aufträge. Nur die gewählten Aufträge zählen. Geht vor der ersten Runde.</p>
    <div class="aurow">${T.map(([k, n]) => `<label><input type="checkbox" data-typ="${k}"${X.auSel.typen.includes(k) ? " checked" : ""}> ${n}</label>`).join("")}<label><input type="checkbox" id="auVerkehr"${X.trafficOn ? " checked" : ""}> Verkehr fährt mit</label></div>
    <ul class="aujobs">${AU.jobsOf(X.Wd)
      .map((j, k) =>
        X.auSel.typen.includes(j[0])
          ? `<li><label><input type="checkbox" data-job="${k}"${on(k) ? " checked" : ""}> ${j[1]} ${TYPN[j[0]]}: ${esc(j[2])} → ${esc(j[3])} <span class="meta">bis ${j[4]}</span></label></li>`
          : ""
      )
      .join("")}</ul>
    <div class="aurow"><button class="small" type="button" data-auall="alle">Alle Aufträge</button><button class="small" type="button" data-auall="keine">Keine (dann einzeln wählen)</button></div></details>`;
  }
  return {
    get auSnap() {
      return auSnap;
    },
    get auRestore() {
      return auRestore;
    },
    get auAfter() {
      return auAfter;
    },
    get renderJobs() {
      return renderJobs;
    },
    get auUntil() {
      return auUntil;
    },
    get auStart() {
      return auStart;
    },
    get auTake() {
      return auTake;
    },
    get auNet() {
      return auNet;
    },
    get auNetApply() {
      return auNetApply;
    },
    get auSet() {
      return auSet;
    }
  };
}
