/* Spielart «Eine Strasse» (Version 1) auf dem neuen Zeichenstift. Die Regeln kommen unverändert aus engine/strasse.js. */
import { randomStreet } from "../zufall-strasse.js";
import { openCards } from "../levelcards.js";
import * as E from "../engine/strasse.js";
import { LEVELS as LEVELS0, CUSTOM_TEMPLATE } from "../levels/strasse.js";
import { HINUEBER } from "../levels/hinueber.js";
import { LERN_STRASSE } from "../levels/lernpfad.js";
const LEVELS = LERN_STRASSE.concat(LEVELS0, HINUEBER);
import { el, txt, pen, line, shape, outline, hatch, vehicleTop, ghost, tree, place, kindOf, speedSign, INK, ROAD, C } from "../draw/pen.js";
import { $, h, esc, fmt, shell, say as uiSay, levelSelect, miniVehicle, playerCard, honk, ding, brum, sound, pcol } from "../ui.js";
import { createNet } from "../net.js";
import { createCockpit } from "../cockpit.js";
import { attachStrasseBau, drawPics } from "../strassebau.js";
import { meine } from "../meine.js";
import { sammlung, autor } from "../sammlung.js";
import { zebra, person, rock, ship, openBridge, warnMark, DYN_NAME, speech } from "../draw/dyn.js";
import * as CHAT from "../chat.js";

const FELD = E.FELD, BAYD = 30;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const STREET_INFO = {
  hauptstrasse: "Die Hauptstrasse führt durchs Dorf, bis 60 km/h. Zwei Busse kreuzen sich.",
  dorfstrasse: "Die Dorfstrasse läuft zwischen Häusern, bis 50 km/h. Bus und Auto kreuzen sich, zwei Busse nicht.",
  quartierstrasse: "Die Quartierstrasse hat keine Mittellinie. Zwei Autos kommen aneinander vorbei, Bus und Auto nicht.",
  gasse: "Die Gasse ist alt und eng. Nur ein Fahrzeug hat Platz, Velo und Auto passen gerade noch nebeneinander.",
  kiesweg: "Der Kiesweg ist schmal, bis 20 km/h. Velo und Töff kreuzen sich gerade noch.",
  "brücke": "Die alte Steinbrücke ist 40 mm breit. Lastwagen und Velo kommen aneinander vorbei, Lastwagen und Auto nicht." };

const BAU_HTML = "<details class=\"box bau\" id=\"bau\">\n      <summary class=\"hand\">Baukasten: Level bauen</summary>\n      <div id=\"bauLocked\"><p class=\"hintline\">Die eingebauten Levels bleiben, wie sie sind. Du kannst aber eine Kopie davon bearbeiten oder ein ganz neues Level anlegen.</p>\n        <div class=\"palette\"><button type=\"button\" id=\"copyLvl\">Dieses Level als eigenes kopieren</button><button type=\"button\" onclick=\"document.getElementById('newLvl').click()\">+ Neues Level</button></div></div>\n      <div id=\"bauBody\">\n      <div class=\"bauhead\"><button type=\"button\" id=\"undoB\">↶ Rückgängig</button><button type=\"button\" id=\"redoB\">↷ Wiederholen</button>\n        <span class=\"sp\"></span><button type=\"button\" id=\"newLvl\">+ Neues Level</button><button type=\"button\" id=\"copyLvl2\">Kopie anlegen</button><button type=\"button\" id=\"delLvl\">Level löschen</button></div>\n      <p class=\"hintline\">Alles, was du hier änderst, siehst du sofort oben auf der Karte. Eigene Levels bleiben in diesem Browser gespeichert.</p>\n      <ul id=\"bauerr\" hidden></ul>\n      <h3>Geschichte</h3>\n      <div class=\"flevel\" id=\"bLevel\"></div>\n      <h3>Strassen <span class=\"meta\">von links nach rechts</span></h3>\n      <p class=\"hintline\">Tippe auf eine Strassenart, um sie hinten anzuhängen.</p>\n      <div class=\"palette\" id=\"bStreetPal\"></div>\n      <div class=\"rows\" id=\"bStreets\"></div>\n      <h3>Ausweichstellen und Haltestellen</h3>\n      <div class=\"palette\"><button type=\"button\" id=\"addBay\">+ Ausweichstelle</button><button type=\"button\" id=\"addStop\">+ Haltestelle</button></div>\n      <div class=\"rows\" id=\"bExtras\"></div>\n      <h3>Hindernisse</h3>\n      <div class=\"palette\"><button type=\"button\" id=\"addIsl\">+ Verkehrsinsel</button><button type=\"button\" id=\"addNar\">+ Einengung</button><button type=\"button\" id=\"addBlk\">+ Unfall/Baustelle</button><button type=\"button\" id=\"addBlau\">+ Unfall bis Polizei</button><button type=\"button\" id=\"addBus\">+ Busspur</button><button type=\"button\" id=\"addLief\">+ Pizza-Lieferung</button><button type=\"button\" id=\"addTun\">+ Tunnel</button><button type=\"button\" id=\"addWall\">+ Sichtwand</button></div>\n      <div class=\"rows\" id=\"bObst\"></div>\n      <h3>Personen und Fahrzeuge</h3>\n      <p class=\"hintline\">Tippe auf ein Fahrzeug, um eine Person damit hinzuzufügen.</p>\n      <div class=\"palette\" id=\"bVehPal\"></div>\n      <div class=\"vlist\" id=\"bVehs\"></div>\n      <details style=\"margin-top:14px;padding:0;background:none\">\n        <summary style=\"font-size:18px\">Als Text bearbeiten oder weitergeben</summary>\n        <textarea id=\"lvtext\" spellcheck=\"false\" aria-label=\"Level als Text\"></textarea>\n        <ul id=\"ederr\" hidden></ul>\n        <div class=\"edrow\"><button id=\"edtry\">Text übernehmen</button><button id=\"edcopy\">Text kopieren</button><span id=\"edstate\" role=\"status\"></span></div>\n      </details>\n      </div>\n    </details>";
export function start(root, OPTS) {
  const BAUEN = !!(OPTS && OPTS.bauen); let BAU = null;
  const clk = shell(root, BAUEN ? "Gemeinsam bauen · Strasse" : "Eine Strasse");
  const svg = el("svg", { id: "map", role: "img", "aria-label": "Gezeichneter Spielplan" }, $("mapwrap"));
  let lvl = 0, L, S, plan, planLn, round, history, finished, anim, fx = [], arrivedAt, zoom = 1.4, VB, warned = false, drag = null;
  let gGhost, gBlk, gVeh, gBub, gFx, gHit, gFog, vehG = [], hits = [], curText = "";
  const say = (t, k, b) => { NET.setMsg(t, k); uiSay(t, k, b); };
  let SAM = null, customs = []; try { const s = JSON.parse(localStorage.getItem("av-custom-1") || "null"); if (Array.isArray(s)) customs = s.filter(t => typeof t === "string" && t.trim() !== CUSTOM_TEMPLATE.trim()); } catch (e) {}
  const saveCustoms = () => { try { localStorage.setItem("av-custom-1", JSON.stringify(customs)); } catch (e) {} if (SAM) SAM.changed(); };
  const NB = LEVELS.length, getText = i => i < NB ? LEVELS[i] : customs[i - NB], setText = (i, t) => { if (i >= NB) { customs[i - NB] = t; saveCustoms(); if (BAU) BAU.onSetText(i, t); } }, isCustom = i => i >= NB;
  let M = null, undoS = [], redoS = [], lastText = "";
  const pvar = i => ["--p1", "--p2", "--p3", "--p4"][i % 4];
  const bauMini = (key, pi, maxW) => miniVehicle(key, E.VT[key].L, E.VT[key].W, pcol(pi));
  const PLACES = ["Zuhause", "Grosi", "Bahnhof", "Lädeli", "Schulhaus", "Sportplatz", "Baustelle", "Kiesgrube", "Spital", "Post"];
  const VEH_INFO = { velo: "Das schmalste Fahrzeug. Langsam, leise und passt fast überall durch.", "töff": "Schmal und flink, bis 50 km/h.", pizza: "Hält bei jeder Lieferung eine Runde.",
    auto: "Das häufigste Fahrzeug. Neben ihm hat noch ein Velo Platz.", "neunplätzer": "Grosses Auto für neun Personen.", kleinbus: "Kleiner Bus, so gross wie eine Ambulanz. Kann eine Linie fahren.", polizei: "Blaulicht: räumt Unfälle.", ambulanz: "Blaulicht.", feuerwehr: "Blaulicht: löscht Brände.",
    bus: "Füllt eine ganze Spur. Hält an seinen Haltestellen.", lastwagen: "So breit wie ein Bus, aber ohne Fahrplan.", gelenkbus: "Lang und mit Gelenk in der Mitte.", tram: "Sehr lang und auf Schienen, fährt 30 km/h oder steht, auch rückwärts." };
  function nav() { levelSelect(lvl, LEVELS.concat(customs).map((t, i) => ({ i, name: (t.match(/^name:\s*(.*)$/m) || [, "Level"])[1], stufe: (t.match(/^stufe:\s*(.*)$/m) || [])[1], grp: !isCustom(i) && /^art:\s*hin/mi.test(t) ? "Hinüber: alle auf die andere Seite" : undefined, kap: !isCustom(i) ? (t.match(/^kapitel:\s*(.*)$/m) || [])[1] : undefined, own: isCustom(i) })), (i) => load(i),
    [["🗂 Levels", () => openCards({ kind: "strasse", title: "Eine Strasse: Level wählen", cur: lvl, items: LEVELS.concat(customs).map((t, i) => ({ i, text: t, own: isCustom(i) })), onPick: i => load(i) }), "cardsBtn"], ["✎ Bauen", () => { if (BAU) BAU.toggle(); }, "bauBtn"], ["📁 Meine", () => MEINE.toggle(), "meineBtn"], ["⚄ Zufall", () => zufall(), "zufallBtn"]]); if (MEINE) MEINE.render(); }
  /* Zufallsstrasse: gewürfelt und mit dem Löser geprüft */
  function zufall() { say("Ich würfle eine Strasse und prüfe, ob sie lösbar ist …"); setTimeout(() => { const t = randomStreet(4000);
    if (!t) { say("Diesmal hat der Würfel keine lösbare Strasse gefunden. Nochmals würfeln?", "bad"); return; }
    const n = customs.filter(c => /^name: Zufallsstrasse/m.test(c)).length + 1; customs.push(t.replace("name: Zufallsstrasse", "name: Zufallsstrasse " + n)); saveCustoms(); nav(); load(NB + customs.length - 1);
    say((t.match(/^geschichte: (Gewürfelt[^.]*\.)/m) || [, "Gewürfelt."])[1], "good"); }, 40); }
  let MEINE = null;
  let CK = null, VIEWQ = null; const CK_PL = [], CK_TR = []; let CK_BUILD = 0;
  const ckPlace = (g, kind, x, y, up) => { CK_PL.push({ g, kind, x, y, up }); place(g, kind, x, y, up); };
  const ckTree = (g, x, y, s = 1, kind = 0) => { CK_TR.push({ g, x, y, kind, s }); tree(g, x, y, s, kind); };
  const G = { kind: "strasse",
    vehicles: () => L ? L.vehicles : [], color: (i) => pcol(L.vehicles[i].pi), sig: () => lvl + "|" + curText,
    snapshot: () => ({ name: L.name, lvl, text: curText, start: L.start, round, S, plan, planLn, finished, arrivedAt, warned }),
    apply(m, o = {}) { if (!m) return;
      if (m.text !== curText) { const P = E.parseLevel(m.text); if (P.errors.length) return; L = P; lvl = m.lvl; curText = m.text;
        nav(); $("lvname").textContent = L.name; $("story").textContent = L.story || ""; $("story").hidden = !L.story; buildMap(); buildCards(); fit(); }
      const same = m.round === round && plan && plan.length === m.plan.length, keep = same ? plan.slice() : null, keepL = same ? planLn.slice() : null;
      S = m.S; plan = m.plan.slice(); planLn = (m.planLn || plan.map(() => 0)).slice(); round = m.round; finished = !!m.finished; arrivedAt = m.arrivedAt || L.vehicles.map(() => null); warned = !!m.warned; history = [];
      if (keep && o.keepMine) plan.forEach((_, i) => { if (o.keepMine(i)) { plan[i] = keep[i]; planLn[i] = keepL[i]; } });
      if (!same) fx = []; update(); },
    setPlanRemote(i, v, ln) { const list = E.allowed(L, L.vehicles[i], S[i], warned).list; plan[i] = list.includes(v) ? v : list.reduce((b, s) => Math.abs(s - v) < Math.abs(b - v) ? s : b, list[0]); planLn[i] = ln || 0; update(); },
    planOf: (i) => ({ v: plan[i], ln: planLn[i] }), planNow: () => ({ sp: plan.slice(), lp: planLn.slice() }),
    runMove(sp, lp, remote) { if (remote) { plan = sp.slice(); planLn = (lp || sp.map(() => 0)).slice(); } runMove(sp, lp); },
    busy: () => !!anim, say: (t, k) => say(t, k), update: () => update(), loadDefault: () => load(0), onView(v, r) { VIEWQ = [v, r]; if (CK) CK.setView(v, r); } };
  const NET = createNet(G);
  G.chat = (i, t) => CHAT.sayFrom(i, t); CHAT.onChange(() => { if (!anim) update(); });
  const sendChat = (i, t) => { CHAT.sayFrom(i, t); NET.chat(i, t); };

  /* «Hinüber»: gewählte Reihenfolge gilt fürs Spiel (bei eigenen Levels wird sie auch gespeichert) */
  const ORDER = {}; const playText = i => ORDER[i] || getText(i);
  function moveQ(i, d) { if (round || history.length || anim) return; const t = E.moveInQueue(playText(lvl), i, d); if (t === playText(lvl)) return;
    if (isCustom(lvl)) setText(lvl, t); else ORDER[lvl] = t; load(lvl, true); renderQueue(); }
  function renderQueue() { let box = $("queue"); const show = L && L.art === "hinueber" && !round && !history.length && !document.body.classList.contains("bauen");
    if (!show) { if (box) box.hidden = true; return; }
    if (!box) { box = document.createElement("section"); box.id = "queue"; box.className = "box queue"; $("msg").insertAdjacentElement("afterend", box); }
    box.hidden = false; const col = d => { const q = L.vehicles.map((v, i) => [v, i]).filter(([v]) => v.dir === d);
      return `<div><h3>${d > 0 ? "Startet links, fährt nach rechts →" : "← Startet rechts, fährt nach links"}</h3><ol>${q.map(([v, i], k) => `<li><span class="qn" style="--c:var(${pvar(v.pi)})">${esc(v.label)}</span> <span class="meta">${esc(v.person)}</span>
        <button type="button" class="small" data-q="${i}" data-d="-1" aria-label="${esc(v.label)} nach vorne"${k === 0 || !NET.canCtl(i) ? " disabled" : ""}>▲</button><button type="button" class="small" data-q="${i}" data-d="1" aria-label="${esc(v.label)} nach hinten"${k === q.length - 1 || !NET.canCtl(i) ? " disabled" : ""}>▼</button></li>`).join("")}</ol></div>`; };
    box.innerHTML = `<b>Reihenfolge wählen</b> <span class="meta">Oben in der Liste = fährt zuerst los (steht vorne). Nach dem ersten «Los!» bleibt die Reihenfolge.</span><div class="qcols">${col(1)}${col(-1)}</div>`;
    box.querySelectorAll("[data-q]").forEach(b => b.onclick = () => moveQ(+b.dataset.q, +b.dataset.d)); }
  function load(i, keep) {
    if (MEINE && !keep && i !== lvl) MEINE.autosave();
    const P = E.parseLevel(playText(i)); showErrors(P.errors);
    if (i !== lvl) { undoS = []; redoS = []; }
    if (P.errors.length) { say("Im Level hat es noch etwas, das nicht passt. Im Bau-Modus (✎ Bauen) steht, was.", "bad");
      if (!keep) { lvl = i; M = E.toModel(P); lastText = getText(i); buildBuilder(); $("lvtext").value = getText(i); } return false; }
    lvl = i; curText = playText(i); L = P; S = E.newStates(L); plan = L.vehicles.map(() => 0); planLn = L.vehicles.map(() => 0);
    round = 0; history = []; finished = false; anim = null; fx = []; arrivedAt = L.vehicles.map(() => null);
    nav(); if (!keep) { M = E.toModel(L); lastText = getText(i); buildBuilder(); $("lvtext").value = getText(i); }
    $("lvname").textContent = L.name; $("story").textContent = L.story || ""; $("story").hidden = !L.story;
    buildMap(); buildCards(); if (keep) setZoom(zoom); else fit(); say(""); update(); if (MEINE && !keep) MEINE.offer(); return true;
  }

  /* ---------- Karte (einmal pro Level) ---------- */
  function buildMap() {
    svg.innerHTML = ""; pen(svg); CK_PL.length = 0; CK_TR.length = 0;
    let mt = 0, mb = 0; for (let x = 0; x <= L.length; x += 5) { mt = Math.min(mt, E.topE(L, x)); mb = Math.max(mb, E.botE(L, x)); }
    VB = { x: -14, y: mt - 104, w: L.length + 28, h: (mb + 108) - (mt - 104) };
    svg.setAttribute("viewBox", `${VB.x} ${VB.y} ${VB.w} ${VB.h}`);
    el("rect", { x: VB.x, y: VB.y, width: VB.w, height: VB.h, fill: "#fff" }, svg);
    const map = el("g", {}, svg);
    // Bach unter der Brücke
    L.sections.filter(s => s.bridge).forEach(s => { const a = s.x0 + 16, b = s.x1 - 16, lb = [], rb = [];
      for (let y = VB.y; y <= VB.y + VB.h; y += 4) { lb.push([a + Math.sin(y / 13) * 3, y]); rb.push([b + Math.sin(y / 11 + 1) * 3, y]); }
      el("polygon", { points: lb.concat(rb.slice().reverse()).map(p => p.join(",")).join(" "), fill: C.water, opacity: .7 }, map);
      [lb, rb].forEach(bk => el("polyline", { points: bk.map(p => p.join(",")).join(" "), fill: "none", stroke: INK, "stroke-width": 1 }, map));
      txt(map, (a + b) / 2, VB.y + VB.h - 14, "Bach", { size: 9, fill: "#555" }); });
    // Strasse: exakt, hellgrau, klare Ränder
    const tp = [], bp = []; for (let x = 0; x <= L.length; x += 5) { tp.push([x, E.topE(L, x)]); bp.push([x, E.botE(L, x)]); }
    const road = el("polygon", { points: tp.concat(bp.slice().reverse()).map(p => p.join(",")).join(" "), fill: ROAD, class: "road" }, map);
    road.addEventListener("click", e => { const s = E.sectionAt(L, svgX(e)); say(STREET_INFO[s.key] || s.n); });
    [tp, bp].forEach(pts => el("polyline", { points: pts.map(p => p.join(",")).join(" "), fill: "none", stroke: INK, "stroke-width": 2.2, "stroke-linejoin": "round" }, map));
    L.sections.forEach(s => { if (s.c) for (let x = s.x0 + 12; x + 18 < s.x1 - 8; x += 32) line(map, x, 0, x + 18, 0, { sw: 1.4 }); });
    L.sections.forEach(s => { if (s.key !== "kiesweg") return; for (let x = s.x0 + 3, k = 0; x < s.x1 - 3; x += 4, k++) el("circle", { cx: x + ((k * 13) % 7) / 2, cy: ((k * 37) % 100 / 100 - .5) * (s.w - 4), r: .7, fill: "#999" }, map); });
    L.sections.forEach(s => { if (!s.bridge) return; const x0 = s.x0 + 4, x1 = s.x1 - 4, m = (x0 + x1) / 2;
      [[E.topE(L, m) - 3, -1], [E.botE(L, m) + 3, 1]].forEach(([ry, sd]) => { el("rect", { x: x0, y: sd < 0 ? ry - 3 : ry, width: x1 - x0, height: 3, fill: "#fff", stroke: INK, "stroke-width": .8 }, map);
        for (let x = x0; x <= x1; x += 10) el("rect", { x: x - 1, y: sd < 0 ? ry - 4 : ry - 1, width: 2, height: 5, fill: INK }, map); }); });
    // Verkehrsinsel, Einengung
    (L.islands || []).forEach(o => { el("polygon", { points: [[o.x - 37, 0], [o.x - 20, -6], [o.x + 20, -6], [o.x + 37, 0], [o.x + 20, 6], [o.x - 20, 6]].map(p => p.join(",")).join(" "), fill: "#fff", stroke: INK, "stroke-width": 1.2 }, map);
      [-28, 28].forEach(dx => { el("circle", { cx: o.x + dx, cy: 0, r: 3.4, fill: "#2f6fc0", stroke: "#fff", "stroke-width": .6 }, map); });
      txt(map, o.x, -E.half(L, o.x) - 14, "Verkehrsinsel", { size: 9, fill: "#555" }); });
    (L.narrows || []).forEach(o => { const sg = o.side, pts = []; for (let x = o.x - 42; x <= o.x + 42; x += 3) pts.push([x, sg > 0 ? E.botE(L, x) : E.topE(L, x)]); const e = sg * E.half(L, o.x); pts.push([o.x + 42, e], [o.x - 42, e]);
      el("polygon", { points: pts.map(p => p.map(n => n.toFixed(1)).join(",")).join(" "), fill: "#fff", stroke: INK, "stroke-width": 1.2 }, map);
      shape(map, "rectangle", [o.x - 9, e - sg * 16 - 6, 18, 12], "#c99a6b", { sw: .9 }); ckTree(map, o.x, e - sg * 16, .45); });
    L.bays.forEach(b => txt(map, (b.x0 + b.x1) / 2, b.side * (E.half(L, (b.x0 + b.x1) / 2) + BAYD * .55) + 3, "Ausweichstelle", { size: 9, fill: "#555" }));
    (L.buses || []).forEach(b => { const sg = b.side, pts = []; for (let x = b.x0; x <= b.x1; x += 5) pts.push([x, sg * E.half(L, x)]);
      el("polyline", { points: pts.map(p => p.map(n => n.toFixed(1)).join(",")).join(" "), fill: "none", stroke: INK, "stroke-width": 1.6 }, map);
      for (let x = b.x0 + 40; x < b.x1 - 30; x += 200) txt(map, x, sg * (E.half(L, x) + E.BUSW / 2) + 4, "BUS", { size: 12, bold: 1, fill: "#999" }); });
    (L.deliveries || []).forEach(d => { const pz = L.vehicles.find(v => v.key === "pizza"), side = pz && pz.dir > 0 ? 1 : -1, cx = (d.x0 + d.x1) / 2, ey = side < 0 ? E.topE(L, cx) : E.botE(L, cx), sy = ey + side * 20;
      line(map, cx, ey, cx, sy, { sw: .8 }); el("rect", { x: cx - 24, y: side < 0 ? sy - 16 : sy, width: 48, height: 16, rx: 3, fill: C.yel, stroke: INK, "stroke-width": .8 }, map);
      txt(map, cx, (side < 0 ? sy - 16 : sy) + 11.5, "Pizza: " + d.name, { size: 9 }); });
    L.stops.forEach(st => { const v = L.vehicles.find(v => v.line === st.line), side = v && v.dir > 0 ? 1 : -1, pts = [];
      for (let x = st.x0, k = 0; x <= st.x1 + .1; x += 7.5, k++) { const hw = E.half(L, x); pts.push([x, side * (k % 2 ? hw - 8 : hw - 1.5)]); }
      el("polyline", { points: pts.map(p => p.join(",")).join(" "), fill: "none", stroke: "#e7b416", "stroke-width": 1.8, "stroke-linejoin": "round" }, map);
      const cx = (st.x0 + st.x1) / 2, ey = side < 0 ? E.topE(L, cx) : E.botE(L, cx), sy = ey + side * 22;
      line(map, cx, ey + side * 2, cx, sy, { sw: .8 }); el("rect", { x: cx - 17, y: side < 0 ? sy - 18 : sy, width: 34, height: 18, rx: 2, fill: C.yel, stroke: INK, "stroke-width": .8 }, map);
      txt(map, cx, (side < 0 ? sy - 18 : sy) + 13, st.line, { size: 12, cls: "num", bold: 1 }); });
    if (L.wall) { line(map, L.wall.x, VB.y + 4, L.wall.x, VB.y + VB.h - 14, { stroke: "#a777ff", sw: 2, dash: "7 4" }); txt(map, L.wall.x + 4, VB.y + 14, "Sichtwand", { size: 10, fill: "#7b55c9", anchor: "start" }); }
    // Wegweiser und Tempotafeln
    L.sections.forEach(s => { const name = s.n, w = name.length * 5.4 + 12, x = s.x0 + 12, y = Math.min(E.topE(L, x), E.topE(L, x + w)) - 27;
      const tag = el("polygon", { points: [[x, y - 9], [x + w, y - 9], [x + w + 8, y], [x + w, y + 9], [x, y + 9]].map(p => p.join(",")).join(" "), fill: "#fff", stroke: INK, "stroke-width": 1, class: "road" }, map);
      tag.addEventListener("click", () => say(STREET_INFO[s.key])); line(map, x + 6, y + 9, x + 6, y + 16, { sw: .8 }); txt(map, x + 5, y + 4, name, { size: 11, anchor: "start" });
      speedSign(map, s.x0 + 20, E.botE(L, s.x0 + 20) + 16, s.v); if (s.x1 - s.x0 > 150) speedSign(map, s.x1 - 20, E.topE(L, s.x1 - 20) - 16, s.v); });
    // Orte und Zielfahnen: Orte stehen direkt am Strassenrand, beim Start und gleich nach dem Ziel des Fahrzeugs
    const occ = { true: [], false: [] }, free = (bt, x0, x1) => x0 > -12 && x1 < L.length + 12 && !occ[bt].some(([a, b]) => x1 > a && x0 < b) && !L.sections.some(sc => sc.bridge && x1 > sc.x0 - 10 && x0 < sc.x1 + 10);
    L.sections.forEach(sc => { const w = sc.n.length * 5.4 + 12; occ.false.push([sc.x0 + 4, sc.x0 + 26 + w]); occ.true.push([sc.x0 + 6, sc.x0 + 34]); if (sc.x1 - sc.x0 > 150) occ.false.push([sc.x1 - 34, sc.x1 - 6]); });
    L.stops.concat(L.deliveries || []).forEach(o => { const cx = (o.x0 + o.x1) / 2; occ.true.push([cx - 28, cx + 28]); occ.false.push([cx - 28, cx + 28]); });
    const edgeY = (bt, x0, x1) => { let e = bt ? -1e9 : 1e9; for (let x = Math.max(0, x0); x <= Math.min(L.length, x1); x += 5) e = bt ? Math.max(e, E.botE(L, x)) : Math.min(e, E.topE(L, x)); return e === 1e9 || e === -1e9 ? (bt ? 40 : -40) : e; };
    const house = (bt, want, kind, label, col) => { for (let d = 0; d <= 600; d += 10) for (const sg of d ? [1, -1] : [1]) { const x = want + sg * d; if (!free(bt, x - 4, x + 104)) continue;
        const e = edgeY(bt, x, x + 100), y = bt ? e + 10 : e - 70; occ[bt].push([x - 4, x + 104]); ckPlace(map, kind, x, y, bt);
        if (label) { const ly = bt ? y + 74 : y - 4; txt(map, x + 50, ly, label, { size: 12 }); line(map, x + 50 - label.length * 2.8, ly + 3, x + 50 + label.length * 2.8, ly + 3, { stroke: col, sw: 2 }); }
        return true; } return false; };
    const seen = {};
    L.vehicles.forEach(v => { const c = pcol(v.pi), bt = v.dir > 0;
      const gx = v.goal, y0 = v.dir > 0 ? 0 : E.topE(L, gx), y1 = v.dir > 0 ? E.botE(L, gx) : 0; line(map, gx, y0, gx, y1, { stroke: c, sw: 1.4, dash: "3 2" });
      const fy = v.dir > 0 ? y1 + 4 : y0 - 16; line(map, gx, fy, gx, fy + 12, { sw: .8 }); el("polygon", { points: `${gx},${fy} ${gx + v.dir * 10},${fy + 3} ${gx},${fy + 6}`, fill: c, stroke: INK, "stroke-width": .6 }, map);
      occ[bt].push([gx - 6, gx + 16]); });
    L.vehicles.forEach(v => { const c = pcol(v.pi), bt = v.dir > 0;
      if (v.from && !seen[v.from]) { seen[v.from] = 1; house(bt, v.x - v.dir * v.L / 2 - 50, kindOf(v.from), v.from, c); }
      if (v.to && !seen[v.to]) { seen[v.to] = 1; house(bt, v.dir > 0 ? v.goal + 12 : v.goal - 112, kindOf(v.to), v.to, c); } });
    /* Kulisse: Häuser ohne Namen und Bäume am Strassenrand */
    let k = 0; [false, true].forEach(bt => { for (let x = 10; x < L.length - 60; x += 24) { if (!free(bt, x - 4, x + 104)) continue;
      if (((x * 13 + (bt ? 7 : 0)) % 9) < 4) { house(bt, x, "haus", "", ""); x += 90; continue; }
      if (free(bt, x - 4, x + 30)) { const e = edgeY(bt, x, x + 24); ckTree(map, x + 12, bt ? e + 34 + ((k * 7) % 14) : e - 34 - ((k * 7) % 14), .9, (k++) % 2); occ[bt].push([x - 4, x + 30]); x += 20; } } });
    const ty = VB.y + VB.h - 9; for (let x = 0; x <= L.length; x += FELD) { line(map, x, ty, x, ty + (x % 150 === 0 ? 6 : 3.5), { stroke: "#888", sw: .6 });
      txt(map, x, ty - 1.5, String(x / 10), { size: x % 150 === 0 ? 8.5 : 7, fill: x % 150 === 0 ? "#444" : "#888", anchor: "middle" }); }
    txt(map, L.length * .42 + 15, ty - 11, "Zahlen in cm · ein Feld = 3 cm = 10 km/h", { size: 7.5, fill: "#777" });
    gGhost = el("g", {}, svg); gBlk = el("g", {}, svg); gVeh = el("g", {}, svg); gBub = el("g", {}, svg);
    const gTop = el("g", {}, svg);
    (L.tunnels || []).forEach(o => { const hh = Math.max(-E.topE(L, (o.x0 + o.x1) / 2), E.botE(L, (o.x0 + o.x1) / 2)) + 10;
      el("rect", { x: o.x0, y: -hh, width: o.x1 - o.x0, height: 2 * hh, rx: 4, fill: "#d9d9d9", stroke: INK, "stroke-width": 1.4 }, gTop);
      hatch(gTop, "rectangle", [o.x0, -hh, o.x1 - o.x0, 2 * hh], "#9a9a9a", { gap: 5, off: 0 });
      [o.x0, o.x1 - 6].forEach(x => el("rect", { x, y: -hh, width: 6, height: 2 * hh, fill: INK, opacity: .75 }, gTop));
      txt(gTop, (o.x0 + o.x1) / 2, 4, "Tunnel", { size: 13, halo: 3 }); });
    gFog = el("g", {}, svg); gFx = el("g", {}, svg); gHit = el("g", {}, svg);
    vehG = L.vehicles.map((v, i) => vehicleTop(gVeh, v.key, v.L, v.W, pcol(v.pi), { line: v.line, person: pcol(v.pi) }));
    hits = L.vehicles.map((v, i) => { const r = el("rect", { class: "hit", fill: "transparent", "data-i": i }, gHit); r.addEventListener("pointerdown", e => startDrag(e, i)); return r; });
    try { drawPics(svg, L, gGhost); } catch (e) { console.warn(e); }
    CK_BUILD++; if (CK) CK.onBuild(); if (BAU) BAU.afterMap();
  }

  /* ---------- Personenkarten ---------- */
  function buildCards() {
    const box = $("players"); box.innerHTML = "";
    L.vehicles.forEach((v, i) => {
      const hasBus = v.t.bus && (L.buses || []).some(b => b.side === v.dir);
      playerCard(box, i, v, pcol(v.pi), (v.t.fixed ? "" : `<button class="small ovb" id="ov${i}" type="button">⇆ Überholen</button>`) + (hasBus ? `<button class="small ovb" id="bs${i}" type="button">Busspur</button>` : ""));
      $("mini" + i).appendChild(miniVehicle(v.key, v.L, v.W, pcol(v.pi), v.line));
      $("chat" + i).onclick = e => CHAT.chatBox(e.currentTarget, t => sendChat(i, t));
      const step = d => { const list = E.allowed(L, v, S[i], warned).list; let k = list.indexOf(plan[i]); if (k < 0) k = 0; k = Math.max(0, Math.min(list.length - 1, k + d)); plan[i] = list[k]; update(); NET.plan(i); };
      $("minus" + i).onclick = () => step(-1); $("plus" + i).onclick = () => step(1);
      const fwd = () => { if (plan[i] <= 0) { const l = E.allowed(L, v, S[i], warned).list; plan[i] = l.find(s => s > 0) || 0; } };
      if ($("ov" + i)) $("ov" + i).onclick = () => { const cur = S[i].ln || 0; planLn[i] = cur === 1 ? (planLn[i] === 1 ? 0 : 1) : (planLn[i] === 1 ? cur : 1); if (planLn[i] !== cur) fwd(); update(); NET.plan(i); };
      if ($("bs" + i)) $("bs" + i).onclick = () => { const cur = S[i].ln || 0; planLn[i] = cur === -1 ? (planLn[i] === -1 ? 0 : -1) : (planLn[i] === -1 ? cur : -1); if (planLn[i] !== cur) fwd(); update(); NET.plan(i); };
    });
  }
  /* Blaulicht: welche Sperrung wartet auf dieses Fahrzeug, und wie weit ist es noch bis zum blauen Bereich? */
  function blauBlock(i) { const v = L.vehicles[i], m = E.clearedMask(S), c = L.start + round; if (!v.t.blau || S[i].gone) return null; return (L.blocks || []).find(b => b.need === v.key && !(m & (1 << b.id)) && b.from <= c + 1) || null; }
  function blauNote(i) { const v = L.vehicles[i], b = blauBlock(i); if (!b) return ""; const k = E.blauFelder(L, v, S[i].x, b), wo = { unfall: "beim Unfall", brand: "beim Brand", baustelle: "bei der Baustelle" }[b.art];
    if (k === 0) return plan[i] === 0 ? `Im blauen Bereich ${wo}. Mit 0 km/h eine Runde stehen bleiben: Dann ist die Strasse frei.` : `Du bist schon im blauen Bereich ${wo}! Stell auf 0 km/h, dann ist die Strasse nach dieser Runde frei.`;
    if (k == null) return `Blaulicht! Fahr in den blauen Bereich ${wo} und bleib dort eine Runde stehen.`;
    return k > 0 ? `Blaulicht! Noch ${k} ${k === 1 ? "Feld" : "Felder"} bis zum blauen Bereich ${wo}. Dort eine Runde mit 0 km/h stehen bleiben.` : `Zu weit gefahren: ${-k} ${k === -1 ? "Feld" : "Felder"} zurück in den blauen Bereich.`; }
  function pathOk(i, steps) { const v = L.vehicles[i], ov = planOv(i); for (let k = 1; k <= Math.abs(steps) * 3; k++) if (!E.placeY(L, v, S[i].x + v.dir * Math.sign(steps) * k * FELD / 3, ov).ok) return false; return true; }
  const planOv = i => plan[i] > 0 ? planLn[i] : (S[i].ln || 0), cur0 = i => S[i].ln || 0;
  function update() {
    const now = L.start + round; clk.setTime(now);
    L.vehicles.forEach((v, i) => {
      const st = S[i], al = E.allowed(L, v, st, warned);
      if (!al.list.includes(plan[i])) plan[i] = al.list.reduce((b, s) => Math.abs(s - plan[i]) < Math.abs(b - plan[i]) ? s : b, al.list[0]);
      $("kmh" + i).textContent = (plan[i] < 0 ? "R" : "") + Math.abs(plan[i]) * 10; if (st.gone) planLn[i] = 0;
      const pips = $("pips" + i); pips.innerHTML = ""; for (let k = 1; k <= v.t.max; k++) { const s = document.createElement("i"); s.className = k <= plan[i] ? "on" : k <= al.max ? "" : "off"; pips.appendChild(s); }
      const busy = !!anim || finished || st.gone || !NET.canCtl(i);
      $("card" + i).classList.toggle("weg", !!st.gone && !anim);
      $("minus" + i).disabled = busy || al.list.indexOf(plan[i]) <= 0; $("plus" + i).disabled = busy || al.list.indexOf(plan[i]) >= al.list.length - 1;
      $("card" + i).classList.toggle("done", st.arrived);
      const cur = st.ln || 0, ob = $("ov" + i); if (ob) { const onL = cur === 1, act = onL ? planLn[i] !== 1 : planLn[i] === 1; ob.disabled = busy; ob.textContent = (onL ? "↩ Zurück nach rechts" : "⇆ Überholen") + (act ? " ✓" : ""); ob.classList.toggle("on", act); }
      const bb = $("bs" + i); if (bb) { const onB = cur === -1, ab = onB ? planLn[i] !== -1 : planLn[i] === -1; bb.disabled = busy; bb.textContent = (onB ? "↩ Busspur verlassen" : "Busspur") + (ab ? " ✓" : ""); bb.classList.toggle("on", ab); }
      const due = $("due" + i);
      if (v.deadline != null) { if (st.arrived) { const ok = arrivedAt[i] <= v.deadline; due.textContent = ok ? `✓ um ${fmt(arrivedAt[i])} da` : `um ${fmt(arrivedAt[i])} da, zu spät`; due.className = "due " + (ok ? "ok" : "late"); }
        else { const left = v.deadline - now; due.textContent = left > 0 ? `bis ${fmt(v.deadline)} · noch ${left} Min.` : `bis ${fmt(v.deadline)} · zu spät`; due.className = "due" + (left <= 3 ? " late" : ""); } } else due.textContent = "";
      const sec = E.sectionAt(L, st.x), stop = v.stops[st.stopIdx]; let n;
      if (st.gone) n = `Angekommen${v.to ? " in " + v.to : ""} und weggefahren.`;
      else if (st.arrived) n = `Angekommen${v.to ? " in " + v.to : ""}. Steht noch im Weg: bis zum Ende der Strasse weiterfahren.`;
      else if (plan[i] > 0 && !pathOk(i, plan[i])) n = `So weit geht es nicht: ${v.label} passt dort nicht auf die Strasse.`;
      else if (stop && st.x >= stop.x0 && st.x <= stop.x1) n = stop.deliver ? `Pizza für ${stop.name}: diese Runde mit 0 km/h halten.` : "An der Haltestelle: diese Runde mit 0 km/h halten.";
      else if (stop) n = stop.deliver ? `Nächste Lieferung: ${stop.name}. Dort eine Runde halten.` : `Fährt zur Haltestelle ${stop.line} und hält dort.`;
      else if (blauBlock(i)) n = blauNote(i);
      else if (plan[i] < 0) n = v.t.fixed ? "Fährt rückwärts. Das Tram hat vorne und hinten einen Führerstand." : `Fährt rückwärts, höchstens ${v.t.rv * 10} km/h. Hinten gut schauen!`;
      else if (planLn[i] === 1 && plan[i] > 0) n = cur0(i) === 1 ? "Fährt auf der linken Spur. Achtung Gegenverkehr!" : "Wechselt auf die linke Spur, sobald Platz ist: am Anfang, in der Mitte oder am Ende der Runde. Achtung Gegenverkehr!";
      else if (planLn[i] === -1 && plan[i] > 0) n = "Fährt auf der Busspur. Dort dürfen nur Bus, Tram und Blaulicht fahren.";
      else if (al.why) n = `Vorne wird es langsamer: diese Runde höchstens ${al.max * 10} km/h.`;
      else n = `${sec.n}: höchstens ${sec.v} km/h`;
      $("note" + i).textContent = n; });
    $("go").disabled = !!anim || finished; $("undo").disabled = !!anim || !history.length; renderQueue();
    NET.update(); draw(performance.now()); if (CK) CK.onUpdate();
  }

  /* ---------- Bewegung zeichnen ---------- */
  const curOv = now => { if (anim && anim.sp) { const p = anim.dur ? Math.min(1, (now - anim.t0) / anim.dur) : 1; return E.lanesAt(L, S, anim.sp, p * anim.tEnd, anim.lp, anim.lt); } return S.map(s => s.ln || 0); };
  function curPos(now) { if (!anim) return S.map(s => s.x); const p = anim.dur ? Math.min(1, (now - anim.t0) / anim.dur) : 1;
    if (anim.sp) return E.posAt(L, S, anim.sp, p * anim.tEnd); const e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; return anim.from.map((a, i) => a + (anim.to[i] - a) * e); }
  function draw(now) {
    const xs = curPos(now), ovs = curOv(now);
    gGhost.innerHTML = ""; gFx.innerHTML = ""; drawBlocks();
    L.vehicles.forEach((v, i) => {
      if (S[i].gone || anim || finished) return; const sp = plan[i];
      if (sp === 0) { if (round === 0 && !drag) { const y = E.placeY(L, v, S[i].x).y; txt(gGhost, S[i].x + v.dir * 6, y + 3.5, v.dir > 0 ? "zieh mich →" : "← zieh mich", { size: 10, fill: pcol(v.pi), anchor: v.dir > 0 ? "start" : "end", halo: 2.5 }); } return; }
      const ov = planOv(i), tx = S[i].x + v.dir * sp * FELD, ty = E.placeY(L, v, tx, ov).y, y0 = E.placeY(L, v, S[i].x, S[i].ln || 0).y, bad = !pathOk(i, sp), c = bad ? "#cf2059" : pcol(v.pi);
      line(gGhost, S[i].x, y0, tx, ty, { stroke: c, sw: 1.2 }); el("polyline", { points: `${tx - v.dir * 5},${ty - 3.5} ${tx},${ty} ${tx - v.dir * 5},${ty + 3.5}`, fill: "none", stroke: c, "stroke-width": 1.2 }, gGhost);
      const gg = el("g", { transform: `translate(${tx - v.dir * v.L / 2} ${ty})` }, gGhost); ghost(gg, v.L, v.W, c);
      const ly = v.dir > 0 ? ty + v.W / 2 + 11 : ty - v.W / 2 - 5;
      const bb = blauBlock(i), inZ = bb && !bad && E.clearsBlock(L, v, tx, bb);
      txt(gGhost, tx - v.dir * v.L / 2, ly, bad ? "passt nicht" : (sp < 0 ? "rückwärts " : "") + Math.abs(sp) * 10 + " km/h" + (ov === 1 && sp > 0 ? " links" : ov === -1 && sp > 0 ? " Busspur" : "") + (inZ ? " · im blauen Bereich ✓" : ""), { size: 10, fill: inZ ? "#2f6fc0" : c, halo: 2.5 });
    });
    const sgv = sight(xs), hv = sgv ? sgv.hidVeh : null;
    gBub.innerHTML = ""; const Y0 = L.vehicles.map((v, i) => E.placeY(L, v, xs[i], ovs[i]).y), ACT = S.map(s => !s.gone);
    L.vehicles.forEach((v, i) => {
      const g = vehG[i]; if ((S[i].gone && !anim) || (hv && hv.has(i))) { g.style.display = "none"; hits[i].style.display = "none"; return; } g.style.display = "";
      const tl = E.tiltFor(L, L.vehicles, xs, Y0, ACT, i), y = tl ? tl.y : Y0[i], tang = tl ? tl.ang : 0; let dx = 0; const sh = fx.find(f => f.type === "shake" && f.ids.includes(i)); if (sh && !reduce) dx = Math.sin((now - sh.t0) / 28) * 2 * Math.max(0, 1 - (now - sh.t0) / 700);
      g.setAttribute("transform", `translate(${xs[i] - v.dir * v.L / 2 + dx} ${y}) rotate(${(v.dir < 0 ? 180 : 0) + tang})`);
      const bb = CHAT.bubble(i); if (bb) speech(gBub, xs[i] - v.dir * v.L / 2, y, v.W, bb.text, pcol(v.pi));
      const lt = g.querySelector("[data-line]"); if (lt) lt.setAttribute("transform", v.dir < 0 ? `rotate(180 ${lt.getAttribute("x")} 0)` : "");
      g.style.opacity = S[i].arrived && !anim ? .75 : 1;
      g.querySelectorAll(".blau").forEach(b => b.setAttribute("fill", Math.floor(now / 260) % 2 ? "#3a7bff" : "#ffffff"));
      const [a, b] = E.span(v, S[i].x), reach = S[i].gone ? 0 : E.allowed(L, v, S[i], warned).max * FELD, r = hits[i], x0 = v.dir > 0 ? a : a - reach, x1 = v.dir > 0 ? b + reach : b, yy = E.placeY(L, v, S[i].x, S[i].ln || 0).y;
      r.setAttribute("x", x0); r.setAttribute("width", Math.max(1, x1 - x0)); r.setAttribute("y", yy - v.W / 2 - 4); r.setAttribute("height", v.W + 8); r.style.display = S[i].gone || finished || (hv && hv.has(i)) ? "none" : "";
    });
    if (!anim && !finished) L.vehicles.forEach((v, i) => { const b = blauBlock(i); if (!b || b.from > L.start + round) return; const k = E.blauFelder(L, v, S[i].x, b), y = E.placeY(L, v, S[i].x, S[i].ln || 0).y, ly = v.dir > 0 ? y + v.W / 2 + 22 : y - v.W / 2 - 16;
      if (plan[i] !== 0 && k !== 0) return;
      txt(gGhost, S[i].x - v.dir * v.L / 2, ly, k === 0 ? (plan[i] === 0 ? "✓ hier richtig · 1 Runde stehen" : "✓ im blauen Bereich · 0 km/h wählen") : k == null ? "zum blauen Bereich fahren" : k > 0 ? `noch ${k} ${k === 1 ? "Feld" : "Felder"} bis zum blauen Bereich` : `${-k} ${k === -1 ? "Feld" : "Felder"} zurück`, { size: 10, fill: "#2f6fc0", halo: 2.5 }); });
    drawFog(xs);
    fx = fx.filter(f => now - f.t0 < (f.life || 900));
    fx.forEach(f => { const p = Math.max(0, Math.min(1, (now - f.t0) / (f.life || 900)));
      if (f.type === "hup") { const g = el("g", { transform: `translate(${f.x} ${f.y}) scale(${reduce ? 1 : 1 + Math.sin(p * Math.PI) * .25})` }, gFx); el("ellipse", { rx: 24, ry: 12, fill: "#fff", stroke: "#cf2059", "stroke-width": 1.6 }, g); txt(g, 0, 4, "HUP!", { size: 12, fill: "#cf2059" }); }
      if (f.type === "stars") for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, r = 8 + p * 28; txt(gFx, f.x + Math.cos(a) * r, f.y + Math.sin(a) * r, "★", { size: 10, fill: f.c }).setAttribute("opacity", 1 - p); }
      if (f.type === "text") txt(gFx, f.x, f.y - p * 10, f.t, { size: 11, fill: f.c, halo: 2.5 }).setAttribute("opacity", 1 - p * p); });
  }
  /* ---------- Tunnel und Sichtwand: was sieht dieses Gerät? ----------
     Tunnel (und eine Sichtwand ausserhalb eines Tunnels) teilen die Strasse in Bereiche. Ein Gerät sieht nur die Bereiche,
     in denen eines seiner Fahrzeuge steht. Wer im Tunnel ist, sieht beide Seiten dieses Tunnels. Ohne eigenes Fahrzeug bleibt alles verdeckt. */
  function sightCuts() { const T = (L.tunnels || []).slice().sort((a, b) => a.x0 - b.x0), cuts = T.map(o => ({ a: o.x0, b: o.x1, m: (o.x0 + o.x1) / 2, tun: 1 }));
    if (L.wall && !T.some(o => L.wall.x > o.x0 && L.wall.x < o.x1)) cuts.push({ a: L.wall.x, b: L.wall.x, m: L.wall.x, tun: 0 });
    return cuts.sort((p, q) => p.m - q.m); }
  const zoneOf = (cuts, x) => cuts.filter(c => c.m < x).length;
  function sight(xs) { if (NET.mode !== "player") return null; const cuts = sightCuts(); if (!cuts.length) return null;
    const mine = L.vehicles.map((v, i) => i).filter(i => NET.assign[i] === NET.id && !S[i].gone), vis = new Set();
    mine.forEach(i => { const [a, b] = E.span(L.vehicles[i], xs[i]); let inT = false; // im Tunnel: beide Seiten
      cuts.forEach((c, k) => { if (c.tun && b > c.a + 5 && a < c.b - 5) { inT = true; vis.add(k); vis.add(k + 1); } });
      if (!inT) { vis.add(zoneOf(cuts, a + 1)); vis.add(zoneOf(cuts, b - 1)); } });
    const zones = []; for (let k = 0; k <= cuts.length; k++) zones.push({ k, x0: k ? cuts[k - 1].b : -1e6, x1: k < cuts.length ? cuts[k].a : 1e6, why: (k && !cuts[k - 1].tun) || (k < cuts.length && !cuts[k].tun) ? "wand" : "tunnel" });
    const hidden = zones.filter(z => !vis.has(z.k));
    const hidVeh = new Set(); L.vehicles.forEach((v, i) => { if (mine.includes(i)) return; const [a, b] = E.span(v, xs[i]); if (hidden.some(z => b > z.x0 && a < z.x1) && !zones.some(z => vis.has(z.k) && b > z.x0 && a < z.x1)) hidVeh.add(i); });
    return { hidden, hidVeh, none: !mine.length }; }
  let hidSig = "", mineSig = "";
  /* Mitspielende: Karte zum eigenen Fahrzeug schieben, sobald es zugeteilt ist */
  function scrollToMine(xs) { if (NET.mode !== "player") return; const mine = L.vehicles.map((v, i) => i).filter(i => NET.assign[i] === NET.id), sig = mine.join(",") + "|" + lvl; if (sig === mineSig) return; mineSig = sig; if (!mine.length) return;
    const v = L.vehicles[mine[0]], x = xs[mine[0]] - v.dir * v.L / 2, w = $("mapwrap"), sw = svg.getBoundingClientRect().width; if (!w || !sw) return; w.scrollLeft = Math.max(0, (x - VB.x) / VB.w * sw - w.clientWidth / 2); }
  function drawFog(xs) { scrollToMine(xs); gFog.innerHTML = ""; const sg = sight(xs);
    const fog = (x0, x1, t) => { const a = Math.max(VB.x, x0), b = Math.min(VB.x + VB.w, x1); if (b <= a) return; el("rect", { x: a, y: VB.y, width: b - a, height: VB.h, fill: "#fff" }, gFog); txt(gFog, (a + b) / 2, 0, t, { size: 12, fill: "#7b55c9" }); };
    if (sg) sg.hidden.forEach(z => fog(z.x0, z.x1, sg.none ? "Verdeckt, bis du dein Fahrzeug hast" : z.why === "wand" ? "Sichtwand: fragt nach!" : "Andere Seite: erst im Tunnel sichtbar"));
    const hv = sg ? sg.hidVeh : new Set(), sig = [...hv].join(",");
    if (sig !== hidSig) { hidSig = sig; L.vehicles.forEach((v, i) => { const c = $("card" + i); if (c) c.classList.toggle("versteckt", hv.has(i)); });
      const box = $("card0") && $("card0").parentNode; if (box) { let n = box.querySelector(".verstecktinfo"); if (!n) { n = h("p", { class: "verstecktinfo hint" }); box.appendChild(n); }
        n.hidden = !hv.size; n.textContent = hv.size === 1 ? "Ein Fahrzeug ist auf der anderen Seite. Fragt nach, wo es ist!" : `${hv.size} Fahrzeuge sind auf der anderen Seite. Fragt nach, wo sie sind!`; } }
    return hv; }
  /* Vorwarnung: Sperrungen, die in den nächsten Minuten beginnen */
  const WARN = 5;
  function soonWarn() { const c = L.start + round, list = (L.blocks || []).filter(b => b.from > c && b.from - c <= WARN);
    const dy = E.dynSoon(L, c, 3).map(d => `⚠ In ${d.at - c} ${d.at - c === 1 ? "Minute" : "Minuten"} (${E.fmtTime(d.at)}) kommt ${DYN_NAME[d.art]} bei Feld ${Math.round(d.x0 / FELD) + 1}${d.side ? (d.side > 0 ? ", untere Seite" : ", obere Seite") : ""}.`).join(" ");
    if (!list.length) return dy;
    return (dy ? dy + " " : "") + list.map(b => `⚠ Achtung: In ${b.from - c} ${b.from - c === 1 ? "Minute" : "Minuten"} (${E.fmtTime(b.from)}) kommt ${b.art === "baustelle" ? "eine Baustelle" : b.art === "brand" ? "ein Brand" : "ein Unfall"} auf der ${b.side > 0 ? "unteren" : b.side < 0 ? "oberen" : "ganzen"} Strasse bei Feld ${Math.round(b.x0 / FELD) + 1}–${Math.round(b.x1 / FELD)}. Plant schon jetzt!`).join(" "); }
  function drawDyn() { const c = L.start + round;
    (L.dyn || []).forEach(d => { if (d.art === "fuss") { const t = E.topE(L, d.x), bt = E.botE(L, d.x); zebra(gBlk, d.x - 16, t + 1, d.x + 16, bt - 1, false); } });
    E.dynSoon(L, c, 3).forEach(d => { const xm = (d.x0 + d.x1) / 2, t = E.topE(L, xm);
      /* Klappbrücke: rot, wenn ein Fahrzeug, das jetzt auffährt oder schon darauf ist, bis zum Aufgehen nicht mehr herunterkommt */
      const late = d.art === "brücke" && L.vehicles.some((v, i) => { if (S[i].gone || S[i].arrived) return false; const [a, b] = E.span(v, S[i].x), reach = v.t.max * FELD, n = d.at - c;
        const near = v.dir > 0 ? b + reach > d.x0 && a < d.x1 : a - reach < d.x1 && b > d.x0, need = v.dir > 0 ? d.x1 - a : b - d.x0; return near && need > reach * n; });
      warnMark(gBlk, xm, t - 14, late ? `${E.fmtTime(d.at)} · nicht mehr auffahren!` : `${E.fmtTime(d.at)} · noch ${d.at - c} Min.`, late); });
    E.dynState(L, c).forEach(o => { const t = E.topE(L, o.x), bt = E.botE(L, o.x), y = t + (bt - t) * o.f;
      if (o.art === "fuss") person(gBlk, o.x, y, o.down ? 0 : 180);
      else if (o.art === "fels") rock(gBlk, o.x, y, 0, (L.dyn[o.k] || {}).up ? -1 : 1);
      else if (o.art === "schiff") { if (o.open) { const t2 = Math.min(E.topE(L, o.x0), E.topE(L, o.x1)) - 2, b2 = Math.max(E.botE(L, o.x0), E.botE(L, o.x1)) + 2; openBridge(gBlk, o.x0 - 2, t2, o.x1 + 2, b2, true);
          txt(gBlk, (o.x0 + o.x1) / 2, t2 - 5, "Klappbrücke offen", { size: 9, fill: "#2f6fc0", halo: 2.4 }); }
        const yy = t + (bt - t) * o.f; ship(gBlk, o.x, yy, 90); } }); }
  function drawBlocks() { gBlk.innerHTML = ""; const c = L.start + round, m = E.clearedMask(S); drawDyn();
    (L.blocks || []).forEach(b => { const on = b.from <= c && (b.to == null || c < b.to) && !(m & (1 << b.id)), soon = c < b.from; if (!on && !soon) return; const xm = (b.x0 + b.x1) / 2, top = b.side > 0 ? 0 : E.topE(L, xm), bot = b.side < 0 ? 0 : E.botE(L, xm);
      if (on && b.need) { const [z0, z1] = E.blauZone(b), zt = Math.min(E.topE(L, z0), E.topE(L, z1), E.topE(L, xm)) - 3, zb = Math.max(E.botE(L, z0), E.botE(L, z1), E.botE(L, xm)) + 3;
        el("rect", { x: z0, y: zt, width: z1 - z0, height: zb - zt, rx: 6, fill: "#2f6fc0", "fill-opacity": .09, stroke: "#2f6fc0", "stroke-width": 1.4, "stroke-dasharray": "6 4" }, gBlk);
        txt(gBlk, (z0 + z1) / 2, b.side > 0 ? zt - 5 : zb + 12, `${E.VT[b.need].n}: im blauen Bereich 1 Runde mit 0 km/h stehen`, { size: 9, fill: "#2f6fc0", halo: 2.4 }); }
      if (soon && b.from - c <= WARN) { const wy = b.side > 0 ? bot + 3 : top - 3, sg = b.side > 0 ? 1 : -1;
        el("rect", { x: b.x0, y: top, width: b.x1 - b.x0, height: bot - top, fill: "#ee8620", "fill-opacity": .12, stroke: "#ee8620", "stroke-width": 1.6, "stroke-dasharray": "5 3" }, gBlk);
        el("path", { d: `M${xm} ${wy + sg * 2} l9 ${sg * 15} h-18 Z`, fill: "#ffd23a", stroke: C.ink, "stroke-width": .9 }, gBlk); txt(gBlk, xm, wy + sg * 12 + 3.5, "!", { size: 10, fill: C.ink });
        txt(gBlk, xm, wy + sg * 26 + (sg > 0 ? 4 : 0), `ab ${E.fmtTime(b.from)} · noch ${b.from - c} Min.`, { size: 10, fill: "#b3560e", halo: 2.6 }); return; }
      el("rect", { x: b.x0, y: top, width: b.x1 - b.x0, height: bot - top, fill: on ? "#fff" : "none", stroke: C.tail, "stroke-width": on ? 1.6 : 1, "stroke-dasharray": on ? "4 3" : "2 3", opacity: on ? .95 : .6 }, gBlk);
      if (on) for (let k = 0; k < 4; k++) { const cx = b.x0 + (b.x1 - b.x0) * (k + .5) / 4, cy = (top + bot) / 2; el("path", { d: `M${cx} ${cy - 5} L${cx + 3.5} ${cy + 4} L${cx - 3.5} ${cy + 4} Z`, fill: C.org, stroke: INK, "stroke-width": .5 }, gBlk); }
      txt(gBlk, xm, b.side > 0 ? bot + 10 : top - 4, E.ARTN[b.art] + (on ? (b.to == null ? ` · ${E.VT[b.need].n} kommen lassen` : ` bis ${fmt(b.to)}`) : ` ab ${fmt(b.from)}`), { size: 9, fill: C.tail, halo: 2.4 }); }); }
  function loop(now) { requestAnimationFrame(loop); if (!L) return;
    if (anim && now - anim.t0 >= anim.dur) { const a = anim; anim = null; draw(now); a.done && a.done(now); if (!anim) NET.afterAnim(); return; }
    if (anim || fx.length || L.vehicles.some(v => v.t.blau)) draw(now); }

  /* ---------- Zug ---------- */
  function go() { if (anim || finished) return; if (NET.go()) return; runMove(plan.slice(), planLn.slice()); }
  function runMove(sp0, lp0) { if (anim || finished) return; const sp = sp0.slice(), lp = (lp0 || sp.map(() => 0)).slice(), res = E.simulate(L, S, sp, 10, round, lp);
    if (sp.some((s, i) => s !== 0 && !S[i].gone)) brum(); const T = E.ticksOf(S, sp);
    anim = { sp, lp, lt: res.lt, T, tEnd: res.t, t0: performance.now(), dur: reduce ? 0 : Math.max(250, T * 330 * res.t), done: t => res.fail ? failed(res, t, sp, lp) : success(sp, res, t, lp) }; update(); }
  function failed(res, now, sp, lp) { const ids = res.fail.ids, V = L.vehicles, fp = E.posAt(L, S, sp, res.t), fo = E.lanesAt(L, S, sp, res.t, lp, res.lt);
    const pos = ids.map(i => { const v = V[i]; return { x: fp[i] - v.dir * v.L / 2, y: E.placeY(L, v, fp[i], fo[i]).y }; });
    fx.push({ type: "hup", x: pos.reduce((a, p) => a + p.x, 0) / pos.length, y: pos.reduce((a, p) => a + p.y, 0) / pos.length - 20, t0: now, life: 1300 }, { type: "shake", ids, t0: now, life: 700 }); honk();
    const bk = res.fail.block, t = res.fail.type === "brücke" ? `Ups! Die Klappbrücke geht auf, und ${V[ids[0]].person} (${V[ids[0]].label}) steht noch darauf. Vor der Brücke auf die Uhr schauen.` : res.fail.type === "block" && bk.art === "brücke" ? `${V[ids[0]].person}: Die Klappbrücke ist offen, das Schiff fährt durch. Warten!` : res.fail.type === "block" ? `${V[ids[0]].person}: Hier ist gesperrt (${E.ARTN[bk.art]}). Warten oder auf der anderen Spur vorbei.` : res.fail.type === "road" ? `${V[ids[0]].person}: ${V[ids[0]].label} ist zu breit für diese Stelle.` : `Ups! Bei Schritt ${res.fail.tick} kommen ${V[ids[0]].label} (${V[ids[0]].person}) und ${V[ids[1]].label} (${V[ids[1]].person}) nicht aneinander vorbei.`;
    say(t + " Wessen Plan kann warten oder ausweichen? Die Runde wird zurückgesetzt.", "bad");
    const back = S.map(s => s.x); setTimeout(() => { anim = { from: fp, to: back, t0: performance.now(), dur: reduce ? 0 : 450, done: () => update() }; update(); }, reduce ? 0 : 1100); update(); }
  function success(sp, res, now, lp) {
    history.push({ S: S.map(s => ({ ...s })), round, plan: plan.slice(), planLn: planLn.slice(), arrivedAt: arrivedAt.slice() });
    const before = S, clr0 = E.clearedMask(S); S = E.applyMove(L, S, sp, res.x1, lp, round); round++; planLn = S.map(s => s.ln || 0); const msgs = [];
    const m1 = E.clearedMask(S); (L.blocks || []).forEach(b => { if ((m1 & (1 << b.id)) && !(clr0 & (1 << b.id))) msgs.push(`${E.VT[b.need].n} war da. Die Strasse ist wieder frei.`); });
    S.forEach((s, i) => { const v = L.vehicles[i];
      if (s.stopIdx > before[i].stopIdx) { const st0 = v.stops[before[i].stopIdx]; fx.push({ type: "text", t: st0.deliver ? "Pizza ✓" : "Halt ✓", x: s.x - v.dir * v.L / 2, y: E.placeY(L, v, s.x).y - 22, c: pcol(v.pi), t0: now, life: 1300 }); msgs.push(st0.deliver ? `${v.person} hat die Pizza bei ${st0.name} abgegeben.` : `${v.person} hat an der Haltestelle gehalten.`); }
      if (s.arrived && !before[i].arrived) { arrivedAt[i] = L.start + round; fx.push({ type: "stars", x: s.x - v.dir * v.L / 2, y: E.placeY(L, v, s.x).y, c: pcol(v.pi), t0: now, life: 1100 }); ding();
        msgs.push(`${v.person} ist ${v.to ? "in " + v.to + " " : ""}angekommen${v.deadline != null ? (arrivedAt[i] <= v.deadline ? ", rechtzeitig." : ", aber zu spät.") : "."}`); } });
    if (S.every(s => s.arrived)) { finished = true; if (MEINE) MEINE.forget(curText); const wd = L.vehicles.filter(v => v.deadline != null), met = wd.filter(v => arrivedAt[v.id] <= v.deadline).length, stars = wd.length ? Math.round(met / wd.length * 3) : 3;
      say(`${"★".repeat(stars)}${"☆".repeat(3 - stars)}  ${met === wd.length ? "Alle Pläne haben geklappt." : `${met} von ${wd.length} Plänen haben geklappt.`} ${met === wd.length && L.outro ? L.outro : ""}`, "good",
        (lvl < LEVELS.length - 1 ? [["Nächstes Level", () => load(lvl + 1)]] : []).concat([["Nochmals", () => load(lvl)]])); }
    else { const w = soonWarn(); say((msgs.concat(w ? [w] : [])).join(" ") || "Wie geht es weiter? Besprecht die nächste Runde.", w ? "warn" : msgs.length ? "good" : ""); }
    update(); }
  function undo() { if (anim || !history.length) return; const hh = history.pop(); S = hh.S; round = hh.round; plan = hh.plan; planLn = hh.planLn; arrivedAt = hh.arrivedAt; finished = false; fx = []; say("Eine Runde zurück."); update(); }

  /* ---------- Ziehen, Zoom ---------- */
  function svgX(e) { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()).x; }
  function startDrag(e, i) { if (anim || finished || S[i].gone || !NET.canCtl(i)) return; e.preventDefault(); drag = { i }; e.target.setPointerCapture(e.pointerId); moveDrag(e);
    e.target.onpointermove = moveDrag; e.target.onpointerup = e.target.onpointercancel = () => { drag = null; e.target.onpointermove = null; update(); }; }
  function moveDrag(e) { if (!drag) return; const i = drag.i, v = L.vehicles[i], raw = Math.round((svgX(e) - S[i].x) * v.dir / FELD), list = E.allowed(L, v, S[i], warned).list;
    let best = list[0]; list.forEach(s => { if (Math.abs(s - raw) < Math.abs(best - raw)) best = s; }); if (plan[i] !== best) { plan[i] = best; update(); NET.plan(i); } }
  function setZoom(z) { zoom = Math.max(.6, Math.min(3, z)); svg.setAttribute("width", VB.w * zoom); svg.setAttribute("height", VB.h * zoom); }
  function fit() { const w = $("mapwrap").clientWidth - 6; setZoom(Math.max(1.1, Math.min(1.8, w / VB.w))); }

  $("go").onclick = go; $("undo").onclick = undo; $("restart").onclick = () => load(lvl);
  $("zoomIn").onclick = () => setZoom(zoom * 1.25); $("zoomOut").onclick = () => setZoom(zoom / 1.25);
  $("snd").onclick = () => { sound.on = !sound.on; $("snd").firstChild.textContent = sound.on ? "🔊" : "🔇"; };
  $("bauslot").innerHTML = BAU_HTML;
  /* ---------- Baukasten (aus Version 1) ---------- */
/* ---------- Baukasten ---------- */
function showErrors(errs){[$("ederr"),$("bauerr")].forEach(e=>{e.innerHTML="";errs.forEach(t=>{const li=document.createElement("li");li.textContent=t;e.appendChild(li);});e.hidden=!errs.length;});}
let tmr=null;
let pendingRun=null;
function commit(rebuild,now){clearTimeout(tmr);const run=()=>{pendingRun=null;const t=E.toText(M);if(!isCustom(lvl)){customs.push(t);saveCustoms();lvl=NB+customs.length-1;nav();}if(t!==lastText){undoS.push(lastText);redoS=[];lastText=t;}
    setText(lvl,t);$("lvtext").value=t;const nb=document.querySelector(`#levels button[data-i="${lvl}"]`);if(nb)nb.innerHTML=`<span class="n">✎</span>${esc(M.name)}`;if(!load(lvl,true))showErrors(E.parseLevel(t).errors);if(rebuild)buildBuilder();updUndo();};
  pendingRun=run;
  if(now||rebuild)run();else tmr=setTimeout(run,350);}
const lenOf=()=>M.sections.reduce((a,s)=>a+s.len,0);
const timeOpts=(sel,withNone)=>{let o=withNone?`<option value="">keine</option>`:"";for(let t=6*60;t<=9*60;t+=1)if(t%5===0||t===sel)o+=`<option value="${t}"${t===sel?" selected":""}>${E.fmtTime(t)}</option>`;return o;};
const placeOpts=sel=>{const list=!sel||PLACES.includes(sel)?PLACES:[sel,...PLACES];return `<option value=""${!sel?" selected":""}>– kein Ort –</option>`+list.map(p=>`<option${p===sel?" selected":""}>${esc(p)}</option>`).join("");};
function bind(id,ev,fn){const e=$(id);if(e)e.addEventListener(ev,fn);}
function buildBuilder(){
  $("bauBody").hidden=!isCustom(lvl);$("bauLocked").hidden=isCustom(lvl);updUndo();
  if(!isCustom(lvl))return;
  // Level
  $("bLevel").innerHTML=`<div class="frow"><label for="bName">Name</label><input id="bName" value="${esc(M.name)}"></div>
    <div class="frow"><label for="bStart">Startzeit</label><select id="bStart">${timeOpts(M.start)}</select></div>
    <div class="frow wide"><label for="bStory">Geschichte</label><textarea id="bStory" rows="3">${esc(M.story||"")}</textarea></div>
    <div class="frow wide"><label for="bOutro">Wenn alle Pläne klappen</label><textarea id="bOutro" rows="2">${esc(M.outro||"")}</textarea></div>
    <div class="frow wide"><span class="lab">Spielart</span><span class="seg"><button type="button" id="bArtO" aria-pressed="${M.art!=="hinueber"}">Orte und Zeiten</button><button type="button" id="bArtH" aria-pressed="${M.art==="hinueber"}">Hinüber: zwei Gruppen, alle auf die andere Seite</button></span></div>`;
  bind("bArtO","click",()=>{M.art=null;commit(true);});bind("bArtH","click",()=>{M.art="hinueber";M.vehicles.forEach(v=>{v.from="";v.to="";v.deadline=null;});commit(true);});
  bind("bName","input",e=>{M.name=e.target.value;commit();});bind("bStart","change",e=>{M.start=+e.target.value;commit(false,true);});
  bind("bStory","input",e=>{M.story=e.target.value.replace(/\n/g," ");commit();});bind("bOutro","input",e=>{M.outro=e.target.value.replace(/\n/g," ");commit();});
  // Strassen
  const pal=$("bStreetPal");pal.innerHTML="";
  Object.entries(E.STREETS).forEach(([k,t])=>{const b=h("button",{class:"tile",type:"button"});
    const s=`<svg viewBox="0 0 64 34" width="64" height="34" aria-hidden="true"><line x1="2" x2="62" y1="${17-t.w/5}" y2="${17-t.w/5}" stroke="currentColor" stroke-width="1.2"/><line x1="2" x2="62" y1="${17+t.w/5}" y2="${17+t.w/5}" stroke="currentColor" stroke-width="1.2"/>${t.c?`<line x1="4" x2="60" y1="17" y2="17" stroke="currentColor" stroke-width=".8" stroke-dasharray="5 4"/>`:""}</svg>`;
    b.innerHTML=`${s}<b>${t.n}</b><span>${t.w} mm · ${t.v} km/h</span>`;b.title=STREET_INFO[k];
    b.onclick=()=>{M.sections.push({key:k,len:k==="gasse"?210:270});commit(true);};pal.appendChild(b);});
  const list=$("bStreets");list.innerHTML="";
  M.sections.forEach((s,i)=>{const r=h("div",{class:"row"});
    r.innerHTML=`<span class="idx">${i+1}</span><select id="sT${i}" aria-label="Strassenart">${Object.entries(E.STREETS).map(([k,t])=>`<option value="${k}"${k===s.key?" selected":""}>${t.n}</option>`).join("")}</select>
      <span class="step"><button type="button" id="sM${i}" aria-label="kürzer">−</button><b>${(s.len/10).toLocaleString("de-CH")} cm</b><button type="button" id="sP${i}" aria-label="länger">+</button></span>
      <span class="ctl"><button type="button" id="sU${i}" aria-label="nach links schieben" ${i?"":"disabled"}>←</button><button type="button" id="sD${i}" aria-label="nach rechts schieben" ${i<M.sections.length-1?"":"disabled"}>→</button><button type="button" id="sX${i}" aria-label="entfernen" ${M.sections.length>1?"":"disabled"}>✕</button></span>`;
    list.appendChild(r);
    bind("sT"+i,"change",e=>{s.key=e.target.value;commit(true);});
    bind("sM"+i,"click",()=>{s.len=Math.max(90,s.len-30);commit(true);});bind("sP"+i,"click",()=>{s.len+=30;commit(true);});
    bind("sU"+i,"click",()=>{M.sections.splice(i-1,0,M.sections.splice(i,1)[0]);commit(true);});
    bind("sD"+i,"click",()=>{M.sections.splice(i+1,0,M.sections.splice(i,1)[0]);commit(true);});
    bind("sX"+i,"click",()=>{M.sections.splice(i,1);commit(true);});});
  // Ausweichstellen und Haltestellen
  const ex=$("bExtras");ex.innerHTML="";const total=lenOf();
  M.bays.forEach((b,i)=>{const c=Math.round((b.x0+b.x1)/2),r=h("div",{class:"row"});
    r.innerHTML=`<span class="tag">Ausweichstelle</span><label class="rng">bei <input type="range" id="bB${i}" min="60" max="${total-60}" step="10" value="${c}"><b id="bBl${i}">${c/10} cm</b></label>
      <span class="seg"><button type="button" id="bU${i}" aria-pressed="${b.side<0}">oben</button><button type="button" id="bN${i}" aria-pressed="${b.side>0}">unten</button></span><button type="button" id="bX${i}" aria-label="entfernen">✕</button>`;
    ex.appendChild(r);
    bind("bB"+i,"input",e=>{const v=+e.target.value;b.x0=v-55;b.x1=v+55;$("bBl"+i).textContent=v/10+" cm";commit();});
    bind("bU"+i,"click",()=>{b.side=-1;commit(true);});bind("bN"+i,"click",()=>{b.side=1;commit(true);});bind("bX"+i,"click",()=>{M.bays.splice(i,1);commit(true);});});
  M.stops.forEach((s,i)=>{const c=Math.round((s.x0+s.x1)/2),r=h("div",{class:"row"});
    r.innerHTML=`<span class="tag yel">Haltestelle</span><label class="lin">Linie <input id="hL${i}" value="${esc(s.line)}" size="3"></label><label class="rng">bei <input type="range" id="hB${i}" min="40" max="${total-40}" step="10" value="${c}"><b id="hBl${i}">${c/10} cm</b></label><button type="button" id="hX${i}" aria-label="entfernen">✕</button>`;
    ex.appendChild(r);
    bind("hL"+i,"input",e=>{s.line=e.target.value.trim()||"1";commit();});
    bind("hB"+i,"input",e=>{const v=+e.target.value;s.x0=v-30;s.x1=v+30;$("hBl"+i).textContent=v/10+" cm";commit();});
    bind("hX"+i,"click",()=>{M.stops.splice(i,1);commit(true);});});
  // Hindernisse
  const ob=$("bObst");if(ob){ob.innerHTML="";
    const row=(tag,inner,ix)=>{const r=h("div",{class:"row"});r.innerHTML=`<span class="tag">${tag}</span>${inner}`;ob.appendChild(r);return r;};
    (M.islands||[]).forEach((o,i)=>{row("Verkehrsinsel",`<label class="rng">bei <input type="range" id="oI${i}" min="60" max="${total-60}" step="10" value="${o.x}"><b id="oIl${i}">${o.x/10} cm</b></label><button type="button" id="oIx${i}" aria-label="entfernen">✕</button>`);
      bind("oI"+i,"input",e=>{o.x=+e.target.value;$("oIl"+i).textContent=o.x/10+" cm";commit();});bind("oIx"+i,"click",()=>{M.islands.splice(i,1);commit(true);});});
    (M.narrows||[]).forEach((o,i)=>{row("Einengung",`<label class="rng">bei <input type="range" id="oN${i}" min="60" max="${total-60}" step="10" value="${o.x}"><b id="oNl${i}">${o.x/10} cm</b></label><span class="seg"><button type="button" id="oNo${i}" aria-pressed="${o.side<0}">oben</button><button type="button" id="oNu${i}" aria-pressed="${o.side>0}">unten</button></span><button type="button" id="oNx${i}" aria-label="entfernen">✕</button>`);
      bind("oN"+i,"input",e=>{o.x=+e.target.value;$("oNl"+i).textContent=o.x/10+" cm";commit();});bind("oNo"+i,"click",()=>{o.side=-1;commit(true);});bind("oNu"+i,"click",()=>{o.side=1;commit(true);});bind("oNx"+i,"click",()=>{M.narrows.splice(i,1);commit(true);});});
    (M.tunnels||[]).forEach((o,i)=>{const c=Math.round((o.x0+o.x1)/2);row("Tunnel",`<label class="rng">bei <input type="range" id="oT${i}" min="120" max="${total-120}" step="10" value="${c}"><b id="oTl${i}">${c/10} cm</b></label><button type="button" id="oTx${i}" aria-label="entfernen">✕</button>`);
      bind("oT"+i,"input",e=>{const v=+e.target.value;o.x0=v-120;o.x1=v+120;$("oTl"+i).textContent=v/10+" cm";commit();});bind("oTx"+i,"click",()=>{M.tunnels.splice(i,1);commit(true);});});
    (M.blocks||[]).forEach((o,i)=>{const c=Math.round((o.x0+o.x1)/2);row(E.ARTN[o.art]+(o.need?" bis "+E.VT[o.need].n:""),`<label class="rng">bei <input type="range" id="oB${i}" min="60" max="${total-60}" step="10" value="${c}"><b id="oBl${i}">${c/10} cm</b></label>
        <select id="oBa${i}" aria-label="von">${timeOpts(o.from)}</select><select id="oBb${i}" aria-label="bis">${timeOpts(o.to)}</select>
        <span class="seg"><button type="button" id="oBo${i}" aria-pressed="${o.side<0}">oben</button><button type="button" id="oBu${i}" aria-pressed="${o.side>0}">unten</button><button type="button" id="oBg${i}" aria-pressed="${o.side===0}">ganz</button></span><button type="button" id="oBx${i}" aria-label="entfernen">✕</button>`);
      bind("oB"+i,"input",e=>{const v=+e.target.value;o.x0=v-40;o.x1=v+40;$("oBl"+i).textContent=v/10+" cm";commit();});
      bind("oBa"+i,"change",e=>{o.from=+e.target.value;if(o.to<=o.from)o.to=o.from+1;commit(true);});bind("oBb"+i,"change",e=>{o.to=Math.max(o.from+1,+e.target.value);commit(true);});
      bind("oBo"+i,"click",()=>{o.side=-1;commit(true);});bind("oBu"+i,"click",()=>{o.side=1;commit(true);});bind("oBg"+i,"click",()=>{o.side=0;commit(true);});bind("oBx"+i,"click",()=>{M.blocks.splice(i,1);commit(true);});});
    (M.buses||[]).forEach((o,i)=>{row("Busspur",`<span>${o.x0/10} bis ${o.x1/10} cm, ${o.side>0?"unten":"oben"}</span><span class="seg"><button type="button" id="oSo${i}" aria-pressed="${o.side<0}">oben</button><button type="button" id="oSu${i}" aria-pressed="${o.side>0}">unten</button></span><button type="button" id="oSx${i}" aria-label="entfernen">✕</button>`);
      bind("oSo"+i,"click",()=>{o.side=-1;commit(true);});bind("oSu"+i,"click",()=>{o.side=1;commit(true);});bind("oSx"+i,"click",()=>{M.buses.splice(i,1);commit(true);});});
    (M.deliveries||[]).forEach((o,i)=>{row("Lieferung",`<label class="rng">bei <input type="range" id="oD${i}" min="60" max="${total-60}" step="10" value="${Math.round((o.x0+o.x1)/2)}"><b id="oDl${i}">${Math.round((o.x0+o.x1)/2)/10} cm</b></label><input id="oDn${i}" value="${esc(o.name)}" size="8" aria-label="Name"><button type="button" id="oDx${i}" aria-label="entfernen">✕</button>`);
      bind("oD"+i,"input",e=>{const v=+e.target.value;o.x0=v-20;o.x1=v+20;$("oDl"+i).textContent=v/10+" cm";commit();});bind("oDn"+i,"change",e=>{o.name=e.target.value.trim()||"Kunde";commit(true);});bind("oDx"+i,"click",()=>{M.deliveries.splice(i,1);commit(true);});});
    if(M.wall){row("Sichtwand",`<label class="rng">bei <input type="range" id="oW" min="60" max="${total-60}" step="10" value="${M.wall.x}"><b id="oWl">${M.wall.x/10} cm</b></label><button type="button" id="oWx" aria-label="entfernen">✕</button>`);
      bind("oW","input",e=>{M.wall.x=+e.target.value;$("oWl").textContent=M.wall.x/10+" cm";commit();});bind("oWx","click",()=>{M.wall=null;commit(true);});}}
  // Fahrzeuge
  const vp=$("bVehPal");vp.innerHTML="";
  Object.entries(E.VT).forEach(([k,t])=>{const b=h("button",{class:"tile veh",type:"button"});b.title=VEH_INFO[k];
    b.appendChild(bauMini(k,M.vehicles.length,110));const lb=h("b");lb.textContent=t.n;b.appendChild(lb);
    const sp=h("span");sp.textContent=`${t.W} × ${t.L} mm`;b.appendChild(sp);
    b.onclick=()=>{const n=M.vehicles.length,dir=n%2?-1:1,tl=lenOf();
      const nv={key:k,line:/bus|tram/.test(k)?(k==="tram"?"2":"13"):"",person:"Person "+String.fromCharCode(65+n),from:dir>0?"Zuhause":"Schulhaus",to:dir>0?"Lädeli":"Bahnhof",dir,x:0,deadline:M.start+20,intent:""};
      if(M.art==="hinueber"){nv.from="";nv.to="";nv.deadline=null;}
      M.vehicles.push(nv);
      for(let s=0;s<tl;s+=10){nv.x=dir>0?t.L+10+s:tl-t.L-10-s;if(!E.parseLevel(E.toText(M)).errors.length)break;}
      commit(true);};
    vp.appendChild(b);});
  const vl=$("bVehs");vl.innerHTML="";
  M.vehicles.forEach((v,i)=>{const t=E.VT[v.key],r=h("div",{class:"vcard box"});r.style.setProperty("--pc",`var(${pvar(i)})`);
    r.innerHTML=`<div class="vtop"><span class="vmini" id="vm${i}"></span><select id="vT${i}" aria-label="Fahrzeugart">${Object.entries(E.VT).map(([k,tt])=>`<option value="${k}"${k===v.key?" selected":""}>${k==="kies"?"Kiesfahrzeug":tt.n}</option>`).join("")}</select><button type="button" id="vX${i}" aria-label="Fahrzeug entfernen">✕</button></div>
      <div class="frow"><label for="vP${i}">Person</label><input id="vP${i}" value="${esc(v.person)}"></div>
      ${/bus|tram/.test(v.key)?`<div class="frow"><label for="vL${i}">Linie</label><input id="vL${i}" value="${esc(v.line)}" size="4"></div>`:""}
      <div class="frow"><label for="vF${i}">von</label><select id="vF${i}">${placeOpts(v.from)}</select></div>
      <div class="frow"><label for="vZ${i}">nach</label><select id="vZ${i}">${placeOpts(v.to)}</select></div>
      <div class="frow"><span class="lab">fährt</span><span class="seg"><button type="button" id="vR${i}" aria-pressed="${v.dir>0}">nach rechts →</button><button type="button" id="vLi${i}" aria-pressed="${v.dir<0}">← nach links</button></span></div>
      <div class="frow"><label for="vS${i}">Start bei</label><span class="rng"><input type="range" id="vS${i}" min="${v.dir>0?t.L:0}" max="${v.dir>0?total:total-t.L}" step="10" value="${v.x}"><b id="vSl${i}">${v.x/10} cm</b></span></div>
      <div class="frow"><label for="vD${i}">will ankommen bis</label><select id="vD${i}">${timeOpts(v.deadline,true)}</select></div>
      <div class="frow wide"><label for="vI${i}">Absicht</label><input id="vI${i}" value="${esc(v.intent||"")}" placeholder="Warum muss diese Person dorthin?"></div>`;
    vl.appendChild(r);$("vm"+i).appendChild(bauMini(v.key,i,120));
    bind("vT"+i,"change",e=>{v.key=e.target.value;const tl=lenOf(),L2=E.VT[v.key].L;if(/bus|tram/.test(v.key)&&!v.line)v.line=v.key==="tram"?"2":"13";if(!/bus|tram/.test(v.key))v.line="";v.x=v.dir>0?Math.max(v.x,L2+10):Math.min(v.x,tl-L2-10);commit(true);});
    bind("vX"+i,"click",()=>{M.vehicles.splice(i,1);commit(true);});
    bind("vP"+i,"input",e=>{v.person=e.target.value||"Person";commit();});bind("vL"+i,"input",e=>{v.line=e.target.value.trim();commit();});
    bind("vF"+i,"change",e=>{v.from=e.target.value;commit(false,true);});bind("vZ"+i,"change",e=>{v.to=e.target.value;commit(false,true);});
    bind("vR"+i,"click",()=>{v.dir=1;v.x=Math.max(t.L+10,Math.min(v.x,lenOf()));commit(true);});
    bind("vLi"+i,"click",()=>{v.dir=-1;v.x=Math.min(lenOf()-t.L-10,v.x);commit(true);});
    bind("vS"+i,"input",e=>{v.x=+e.target.value;$("vSl"+i).textContent=v.x/10+" cm";commit();});
    bind("vD"+i,"change",e=>{v.deadline=e.target.value===""?null:+e.target.value;commit(false,true);});
    if(M.art==="hinueber"){/* Hinüber: keine Orte, Zeiten und Startpositionen, dafür die Reihenfolge in der Gruppe */
      ["vF","vZ","vS","vD"].forEach(id=>{const e=$(id+i);if(e)e.closest(".frow").remove();});
      const grp=M.vehicles.map((q,k)=>[q,k]).filter(([q])=>q.dir===v.dir),pos=grp.findIndex(([,k])=>k===i);
      const row=h("div",{class:"frow"});row.innerHTML=`<span class="lab">Platz ${pos+1} ${v.dir>0?"links":"rechts"}</span><span class="seg"><button type="button" id="vUp${i}"${pos===0?" disabled":""}>▲ nach vorne</button><button type="button" id="vDn${i}"${pos===grp.length-1?" disabled":""}>▼ nach hinten</button></span>`;
      r.appendChild(row);const swap=d=>{const o=grp[pos+d];if(!o)return;const j=o[1];[M.vehicles[i],M.vehicles[j]]=[M.vehicles[j],M.vehicles[i]];commit(true);};
      bind("vUp"+i,"click",()=>swap(-1));bind("vDn"+i,"click",()=>swap(1));}
    bind("vI"+i,"input",e=>{v.intent=e.target.value.replace(/\|/g,"/");commit();});});
}
const addO=(id,fn)=>{if($(id))$(id).onclick=()=>{fn(Math.round(lenOf()/2/10)*10);commit(true);};};
addO("addIsl",c=>{(M.islands=M.islands||[]).push({x:c});});addO("addNar",c=>{(M.narrows=M.narrows||[]).push({x:c,side:1});});
addO("addTun",c=>{(M.tunnels=M.tunnels||[]).push({x0:c-120,x1:c+120});});addO("addBlk",c=>{(M.blocks=M.blocks||[]).push({x0:c-40,x1:c+40,from:M.start+1,to:M.start+4,side:1,art:"unfall"});});
addO("addWall",c=>{M.wall={x:c};});
addO("addBus",c=>{(M.buses=M.buses||[]).push({x0:Math.max(40,c-200),x1:c+200,side:1});});addO("addLief",c=>{(M.deliveries=M.deliveries||[]).push({x0:c-20,x1:c+20,name:"Kunde"});if(!M.vehicles.some(v=>v.key==="pizza"))M.vehicles.push({key:"pizza",line:"",person:"Pizzakurier",from:"Pizzeria",to:"Kunde",dir:1,x:Math.min(lenOf()-60,60+90*M.vehicles.length),deadline:null,intent:"Bringt Pizzas."});});
addO("addBlau",c=>{(M.blocks=M.blocks||[]).push({x0:c-40,x1:c+40,from:M.start,to:null,side:1,art:"unfall",need:"polizei"});if(!M.vehicles.some(v=>v.key==="polizei"))M.vehicles.push({key:"polizei",line:"",person:"Polizei",from:"Wache",to:"Posten",dir:1,x:Math.min(lenOf()-60,60+90*M.vehicles.length),deadline:null,intent:"Nimmt den Unfall auf."});});
$("addBay").onclick=()=>{const c=Math.round(lenOf()/2/10)*10;M.bays.push({x0:c-55,x1:c+55,side:1});commit(true);};
$("addStop").onclick=()=>{const c=Math.round(lenOf()/3/10)*10;M.stops.push({line:(M.vehicles.find(v=>v.line)||{}).line||"13",x0:c-30,x1:c+30});commit(true);};
$("edtry").onclick=()=>{const t=$("lvtext").value;if(t!==lastText){undoS.push(lastText);redoS=[];}setText(lvl,t);lastText=t;if(load(lvl))$("edstate").textContent="Übernommen.";updUndo();};
$("edcopy").onclick=()=>{const t=$("lvtext").value;const fb=()=>{$("lvtext").select();$("edstate").textContent="Text markiert, jetzt mit Ctrl+C kopieren.";};
  try{navigator.clipboard.writeText(t).then(()=>{$("edstate").textContent="Text kopiert.";},fb);}catch(e){fb();}};
function flush(){if(pendingRun){clearTimeout(tmr);pendingRun();}}
function updUndo(){$("undoB").disabled=!undoS.length;$("redoB").disabled=!redoS.length;}
function restore(t){setText(lvl,t);lastText=t;load(lvl);updUndo();}
$("undoB").onclick=()=>{flush();if(!undoS.length)return;redoS.push(getText(lvl));restore(undoS.pop());say("Rückgängig gemacht.");};
$("redoB").onclick=()=>{flush();if(!redoS.length)return;undoS.push(getText(lvl));restore(redoS.pop());say("Wiederhergestellt.");};
function newLevel(t){customs.push(t);saveCustoms();nav();load(NB+customs.length-1);$("bau").open=true;}
$("newLvl").onclick=()=>newLevel(CUSTOM_TEMPLATE.replace("Mein Level","Mein Level "+(customs.length+1)));
const copyCur=()=>newLevel(getText(lvl).replace(/^name: (.*)$/m,(m,n)=>`name: ${n} (Kopie)`));
$("copyLvl").onclick=copyCur;$("copyLvl2").onclick=copyCur;
$("delLvl").onclick=e=>{const b=e.currentTarget;if(b.dataset.sure!=="1"){b.dataset.sure="1";b.textContent="Wirklich löschen?";setTimeout(()=>{b.dataset.sure="";b.textContent="Level löschen";},3500);return;}
  b.dataset.sure="";b.textContent="Level löschen";customs.splice(lvl-NB,1);saveCustoms();nav();load(Math.min(lvl,NB+customs.length-1));};
SAM=sammlung({kind:"strasse",template:CUSTOM_TEMPLATE,customs:()=>customs,add:t=>{customs.push(t);saveCustoms();nav();return customs.length-1;},load:k=>load(NB+k),changed:()=>{if(MEINE)MEINE.render();}});
MEINE=meine({kind:"strasse",sammlung:SAM,autor,edit:i=>{load(i);if(BAU)BAU.edit();},customs:()=>customs.map((t,k)=>({i:NB+k,name:(t.match(/^name:\s*(.*)$/m)||[,"Level"])[1]})),load:i=>load(i),
  rename:(i,n)=>{customs[i-NB]=customs[i-NB].replace(/^name:.*$/m,"name: "+n.replace(/\n/g," "));saveCustoms();nav();if(lvl===i){$("lvname").textContent=n;curText=getText(i);}},
  del:i=>{customs.splice(i-NB,1);saveCustoms();nav();if(lvl>=i)load(Math.min(Math.max(NB,lvl-(lvl>i?1:0)),NB+customs.length-1));},
  add:()=>{if(BAU&&!BAU.isOn())BAU.toggle();},snapshot:()=>G.snapshot(),apply:m=>{G.apply(m,{});update();},busy:()=>round>0&&!finished,text:()=>curText});

  /* ---------- Cockpit-Anschluss ---------- */
  CK = createCockpit({
    ready: () => !!(L && S && plan && VB && $("card0")), key: () => CK_BUILD + "|" + lvl,
    svg: () => svg, vb: () => VB, hideAlways: () => [gGhost, gVeh, gBub, gFx, gHit, gFog], hideDyn: () => [gBlk],
    places: () => CK_PL, trees: () => CK_TR, vehs: () => L.vehicles,
    pics: () => (L.pics || []).map(p => ({ url: (L.bilder || {})[p.id], x: p.x, y: p.y, s: (p.s || 1) * 90 })).filter(p => p.url),
    chat: (i, t) => sendChat(i, t),
    info: i => { const v = L.vehicles[i]; return { key: v.key, L: v.L, W: v.W, person: v.person, label: v.label, from: v.from, to: v.to, intent: v.intent, color: pcol(v.pi), line: v.line ? String(v.line) : "", max: v.t.max }; },
    mine: () => L.vehicles.map((v, i) => i).filter(i => NET.mode === "player" ? NET.assign[i] === NET.id : true),
    netMode: () => NET.mode, gone: i => !!S[i].gone, arrived: i => !!S[i].arrived, movable: i => !S[i].gone && NET.canCtl(i),
    plan: i => plan[i] || 0, allowed: i => E.allowed(L, L.vehicles[i], S[i], warned),
    round: () => round, anim: () => !!anim, finished: () => !!finished, minutes: () => L.start + round,
    frame(now) { const xs = curPos(now), ovs = curOv(now), out = { vehs: [], trains: [] };
      const sg = sight(xs);
      const Y0 = L.vehicles.map((v, i) => E.placeY(L, v, xs[i], ovs[i]).y), ACT = S.map(s => !s.gone);
      L.vehicles.forEach((v, i) => { if ((S[i].gone && !anim) || (sg && sg.hidVeh.has(i))) { out.vehs.push(null); return; }
        const tl = E.tiltFor(L, L.vehicles, xs, Y0, ACT, i), y = tl ? tl.y : Y0[i], ang = (v.dir > 0 ? 0 : Math.PI) + (tl ? tl.ang * Math.PI / 180 : 0);
        out.vehs.push({ f: { x: xs[i], y }, ang, parts: [{ cx: xs[i] - v.dir * v.L / 2, cy: y, ang, len: v.L }], shake: fx.some(f => f.type === "shake" && f.ids && f.ids.includes(i)) }); });
      out.hup = fx.some(f => f.type === "hup"); return out; },
    blocks() { const c = L.start + round, m = E.clearedMask(S); return (L.blocks || []).filter(b => b.from <= c && (b.to == null || c < b.to) && !(m & (1 << b.id))).concat(E.dynBlocks(L, c)).map(b => { const xm = (b.x0 + b.x1) / 2, top = b.side > 0 ? 0 : E.topE(L, xm), bot = b.side < 0 ? 0 : E.botE(L, xm);
      return { poly: [[b.x0, top], [b.x1, top], [b.x1, bot], [b.x0, bot]], art: b.art }; }); },
    dyn() { const c = L.start + round; return E.dynState(L, c).map(o => { const t = E.topE(L, o.x), bt = E.botE(L, o.x);
      if (o.art === "schiff") { const out = [{ art: "schiff", x: o.x, y: t + (bt - t) * o.f, ang: 90 }]; if (o.open) out.push({ art: "brücke", x: (o.x0 + o.x1) / 2, y: 0, ang: 0, w: bt - t + 6, len: o.x1 - o.x0 }); return out; }
      return [{ art: o.art, x: o.x, y: t + (bt - t) * o.f, ang: 90 }]; }).flat(); },
    goal(i) { const v = L.vehicles[i]; if (!v || S[i].arrived) return null; return { x: v.goal, y: E.placeY(L, v, v.goal, 0).y, name: v.to }; },
    stop(i) { const v = L.vehicles[i], st = S[i]; if (!v || st.arrived) return null; const sp = v.stops[st.stopIdx]; if (!sp) return null; const x = (sp.x0 + sp.x1) / 2;
      return { x, y: E.placeY(L, v, x, 0).y, name: sp.name || (v.key === "pizza" ? "Lieferung" : "Haltestelle"), deliver: v.key === "pizza" }; },
    ghost(i) { if (anim || finished || !S[i] || S[i].gone || !plan[i]) return null; const v = L.vehicles[i], x1 = S[i].x + v.dir * plan[i] * FELD, y = E.placeY(L, v, x1, planOv(i)).y, x0 = x1 - v.dir * v.L, hw = v.W / 2;
      return { polys: [[[x1, y - hw], [x1, y + hw], [x0, y + hw], [x0, y - hw]]], bad: !pathOk(i, plan[i]) }; }
  });
  if (VIEWQ) CK.setView(VIEWQ[0], VIEWQ[1]);
  /* ---------- Bauen auf der Karte (Schritt 4) ---------- */
  let qmT = 0;
  BAU = attachStrasseBau({
    E, M: () => M, L: () => L, svg: () => svg, vb: () => VB,
    commit: (r, n) => commit(r, n), lvl: () => lvl, isCustom: i => isCustom(i), getText: i => getText(i), setText: (i, t) => setText(i, t),
    addCustom: t => { customs.push(t); saveCustoms(); nav(); return NB + customs.length - 1; },
    copy: () => { customs.push(getText(lvl).replace(/^name: (.*)$/m, (m, n) => `name: ${n} (eigenes)`)); saveCustoms(); nav(); load(NB + customs.length - 1); },
    load: (i, keep) => { load(i, keep); if (keep && L) { M = E.toModel(L); lastText = getText(i); $("lvtext").value = lastText; buildBuilder(); } },
    model: t => { const P = E.parseLevel(t); return P.errors.length ? null : E.toModel(P); },
    restoreModel: j => { M = JSON.parse(j); buildBuilder(); },
    quickMap: () => { if (qmT) return; qmT = requestAnimationFrame(() => { qmT = 0; const P = E.parseLevel(E.toText(M)); if (P.errors.length) return; L = P; S = E.newStates(L); plan = L.vehicles.map(() => 0); planLn = L.vehicles.map(() => 0); arrivedAt = L.vehicles.map(() => null); buildMap(); draw(performance.now()); }); },
    openPanel: () => { $("bau").open = true; $("bau").scrollIntoView({ behavior: "smooth" }); },
    vehPanel: i => { $("bau").open = true; const v = $("vm" + i); if (v) setTimeout(() => v.closest(".vcard").scrollIntoView({ behavior: "smooth", block: "center" }), 60); },
    newEmpty: () => $("newLvl").click(),
    templates: () => Array.from({ length: NB + customs.length }, (_, i) => [i, (getText(i).match(/^name:\s*(.*)$/m) || [, "Level " + (i + 1)])[1], isCustom(i) ? "Meine" : "Levels"]),
    newNamed: (name, tpl) => { let t = tpl == null ? CUSTOM_TEMPLATE : getText(tpl); t = /^name:/m.test(t) ? t.replace(/^name:.*$/m, "name: " + name) : "name: " + name + "\n" + t; newLevel(t); },
    say: (t, k, b) => say(t, k, b) }, OPTS);
  BAU.start();
  NET.boot(); requestAnimationFrame(loop);
  return { load };
}
