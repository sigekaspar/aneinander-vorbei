/* Spielart «Die Wabenwelt»: Strassen auf Sechsecken mit sanften Kurven, spitzen Ecken und Kreiseln.
   Eigener Motor (engine/wabe.js, aus dem Kachelwelt-Motor abgeleitet), gleiche Runden, Fahrzeuge und Regeln wie die Kachelwelt.
   Einzelspiel, Mehrspiel (net.js) und Bauen mit der Waben-Schreibweise. Analog: Spielheft Wabenwelt (druck/heft-waben.js). */
import { SPUR } from "../spur.js";
import * as E from "../engine/wabe.js";
import { LEVELS, CUSTOM_TEMPLATE } from "../levels/waben.js";
import { zeichneWelt, bbox, hexPts, pts } from "../draw/waben.js";
import { pen, vehicleTop, PCOL, el, txt, INK } from "../draw/pen.js";
import { shell, levelSelect, say, playerCard, $, h, esc, honk, ding, fanfare, uiAudio, sound, miniVehicle, brum } from "../ui.js";
import { createNet } from "../net.js";
import TippWorker from "../waben.worker.js?worker&inline";

const store = {
  get(k, d) {
    try {
      const v = localStorage.getItem("av5-waben-" + k);
      return v == null ? d : v;
    } catch (e) {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem("av5-waben-" + k, v);
    } catch (e) {
      /* privat */
    }
  }
};
const hm = c => Math.floor(c / 60) + ":" + String(c % 60).padStart(2, "0");
const col = i => PCOL[i % PCOL.length];
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const WHY = { "keine freie Bahn bis zur Ausfahrt": "der Weg bis zur Ausfahrt ist nicht frei" };

export function start(root, OPTS = {}) {
  const UI = shell(root, "Die Wabenwelt");
  document.body.classList.add("waben");
  const meine = () => {
    try {
      return JSON.parse(store.get("meine", "[]"));
    } catch (e) {
      return [];
    }
  };
  const alle = () => LEVELS.concat(meine().map(m => m.txt));
  let lvl = Math.min(+store.get("lvl", "0") || 0, alle().length - 1),
    txt0 = "",
    Wd,
    S,
    plan,
    planLn,
    round,
    history,
    arrivedAt,
    finished,
    anim = null,
    tries = 0,
    regel = store.get("regel", "1") === "1",
    zoom = 1,
    tipp = null,
    fx = [];
  const map = $("mapwrap");
  map.innerHTML = "";
  const svg = el("svg", { class: "wabenkarte", role: "img", "aria-label": "Karte der Wabenwelt" }, map);
  pen(svg);
  svg.style.display = "block";
  svg.style.margin = "0 auto";
  const gMap = el("g", {}, svg),
    gDyn = el("g", {}, svg),
    gGhost = el("g", {}, svg),
    gVeh = el("g", {}, svg),
    gFx = el("g", {}, svg);
  let VB = [0, 0, 100, 100];

  /* ---------- Level laden ---------- */
  function loadLevel(i, text) {
    lvl = i;
    store.set("lvl", String(i));
    txt0 = text || alle()[i];
    Wd = E.parseWorld(txt0);
    Wd.regelB = true;
    S = E.newStates(Wd);
    plan = Wd.vehicles.map(() => 0);
    planLn = Wd.vehicles.map(() => 0);
    round = 0;
    history = [];
    arrivedAt = Wd.vehicles.map(() => null);
    finished = false;
    tries = 0;
    tipp = null;
    fx = [];
    $("lvname").textContent = Wd.name || "Wabenwelt";
    $("story").textContent = Wd.story || "";
    buildMap();
    buildCards();
    levels();
    if (Wd.errors.length) say("Diese Welt hat Fehler: " + Wd.errors.slice(0, 3).join(" · "), "bad");
    else say(round === 0 ? "Stellt für jedes Fahrzeug das Tempo ein und drückt «Los!». Wer drin ist, hat im Kreisel Vortritt." : "");
    update();
  }
  function levels() {
    const items = alle().map((t, i) => {
      const L = i < LEVELS.length ? E.parseWorld(t) : null;
      return { i, name: L ? L.name : meine()[i - LEVELS.length].name, stufe: L ? L.stufe || "mittel" : undefined, own: i >= LEVELS.length };
    });
    levelSelect(lvl, items, loadLevel, [
      ["✎ Bauen", () => bauen(), "bauBtn"],
      ["💡 Tipp", () => tippGeben(), "tippBtn"]
    ]);
  }

  /* ---------- Karte ---------- */
  function buildMap() {
    gMap.innerHTML = "";
    const [x, y, w, hh] = bbox(Wd, 14);
    VB = [x, y, w, hh];
    svg.setAttribute("viewBox", `${x} ${y} ${w} ${hh}`);
    Object.values(Wd.tiles).forEach(t => {
      const c = E.center(t);
      el("polygon", { points: pts(hexPts(c[0], c[1])), fill: "none" }, gMap);
    });
    zeichneWelt(gMap, Wd, { mitte: true, fs: 15 });
    Object.values(Wd.tiles).forEach(t => {
      const c = E.center(t);
      el("polygon", { points: pts(hexPts(c[0], c[1])), fill: "none", stroke: "#9a9a9a", "stroke-width": 0.8, "stroke-dasharray": "5 4", "pointer-events": "none" }, gMap);
    });
    setZoom(zoom);
  }
  function setZoom(z) {
    zoom = Math.max(0.6, Math.min(3, z));
    const box = $("mapbox"),
      Wmax = Math.max(280, (box && box.clientWidth) || 800) - 8,
      Hmax = Math.max(260, innerHeight * 0.62),
      W0 = Math.min(Wmax, (Hmax / VB[3]) * VB[2]);
    svg.style.width = Math.round(W0 * zoom) + "px";
    svg.style.height = Math.round(((W0 * zoom) / VB[2]) * VB[3]) + "px";
  }
  $("zoomIn").onclick = () => setZoom(zoom * 1.25);
  $("zoomOut").onclick = () => setZoom(zoom / 1.25);
  addEventListener("resize", () => setZoom(zoom));

  /* Fahrzeug zeichnen: Körper aus dem Motor (ein oder mehrere Teile) */
  function drawBody(parent, v, B, c, o = {}) {
    const parts = B.parts && B.parts.length ? B.parts : [B];
    const g = el("g", { class: o.cls || "" }, parent);
    parts.forEach((p, k) => {
      const gg = el("g", { transform: `translate(${p.cx.toFixed(1)} ${p.cy.toFixed(1)}) rotate(${((p.ang * 180) / Math.PI).toFixed(1)})` }, g);
      if (o.ghost) el("rect", { x: -p.len / 2, y: -v.t.W / 2, width: p.len, height: v.t.W, rx: 3, fill: "none", stroke: c, "stroke-width": 1.4, "stroke-dasharray": "4 3" }, gg);
      else vehicleTop(gg, parts.length > 1 && k > 0 ? "seg" : v.key || "auto", Math.max(8, p.len - (parts.length > 1 ? 1 : 0)), v.t.W, c, { line: k === 0 && v.line ? v.line : null });
    });
    return g;
  }
  function posNow(t) {
    if (!anim) return { s: S.map(s => s.s), ln: S.map(s => s.ln || 0) };
    return { s: E.posAt(Wd, S, anim.sp, t, round), ln: E.lanesAt(Wd, S, anim.sp, t, round, anim.lp, anim.lt) };
  }
  function drawDyn(t) {
    gDyn.innerHTML = "";
    const r = round,
      c = Wd.start + round;
    /* Sperrungen, Steinschlag, Fussgänger, Klappbrücke */
    E.activeBlocks(Wd, r, S).forEach(b => {
      el("polygon", { points: pts(b.zone.poly), fill: b.art === "brücke" ? "#bfe2ff" : "#ff5a4e", opacity: b.art === "brücke" ? 0.9 : 0.35, stroke: "#c22", "stroke-width": 1.2, "stroke-dasharray": "4 3" }, gDyn);
      const nm = { unfall: "Unfall", brand: "Brand", baustelle: "Baustelle", fels: "Stein", fuss: "Kinder", brücke: "Brücke offen" }[b.art] || b.art;
      txt(gDyn, b.zone.cx, b.zone.cy + 4, nm, { size: 11, fill: "#a11", halo: 3 });
    });
    E.dynState(Wd, c).forEach(o => {
      if (o.art === "schiff") {
        const tt = Wd.tiles[o.x + "," + o.y];
        if (!tt) return;
        const p = E.center(tt);
        const g = el("g", { transform: `translate(${p[0]} ${p[1]}) rotate(${o.dir > 0 ? 60 : 240})` }, gDyn);
        el("path", { d: "M-34 -11 L24 -11 L36 0 L24 11 L-34 11 Z", fill: "#fff", stroke: INK, "stroke-width": 1.4 }, g);
        el("rect", { x: -20, y: -6, width: 24, height: 12, rx: 2, fill: "#3aa0ff", stroke: INK, "stroke-width": 1 }, g);
      }
    });
    /* Züge und Schranken */
    if ((Wd.trains || []).length) {
      const T = anim ? anim.T : 1,
        ts = E.trainsAt(Wd, r, anim ? t : 0, T);
      E.closedCrossings(Wd, ts).forEach(k => {
        const tt = Wd.tiles[k];
        if (!tt) return;
        const p = E.center(tt);
        el("circle", { cx: p[0], cy: p[1], r: 42, fill: "none", stroke: "#e33", "stroke-width": 5, opacity: 0.85 }, gDyn);
        txt(gDyn, p[0], p[1] - 48, "Schranke zu", { size: 12, fill: "#c22", halo: 3 });
      });
      Wd.trains.forEach((tr, j) => {
        const q = ts[j];
        if (!(q > tr.sIn - 12 && q - tr.L / 30 < tr.sOut + 12)) return;
        drawBody(gDyn, { ...tr, key: "zug", t: { W: tr.W || 34 } }, E.bodyAt(tr, q), "#e7b416");
      });
    }
  }
  function drawVehicles(t) {
    gVeh.innerHTML = "";
    gGhost.innerHTML = "";
    const P = posNow(t);
    Wd.vehicles.forEach((v, i) => {
      if (S[i].gone) return;
      const B = E.bodyAt(v, P.s[i], P.ln[i]);
      const g = drawBody(gVeh, v, B, col(i), { cls: S[i].arrived ? "da" : "" });
      if (S[i].arrived) g.setAttribute("opacity", "0.55");
      const hit = el("circle", { cx: B.cx, cy: B.cy, r: Math.max(18, v.t.L / 2), class: "hit", "data-i": i, fill: "transparent" }, gVeh);
      hit.addEventListener("click", () => sel(i));
    });
    /* Vorschau: wo das Fahrzeug nach dieser Runde steht */
    if (!anim && !finished) {
      const e1 = E.posAt(Wd, S, plan, 1, round),
        o1 = E.lanesAt(Wd, S, plan, 1, round, planLn);
      Wd.vehicles.forEach((v, i) => {
        if (S[i].gone || S[i].arrived || !plan[i]) return;
        drawBody(gGhost, v, E.bodyAt(v, e1[i], o1[i]), col(i), { ghost: true });
      });
    }
    gFx.innerHTML = "";
    const now = performance.now();
    fx = fx.filter(f => now - f.t0 < f.life);
    fx.forEach(f => {
      if (f.type === "hup") {
        el("circle", { cx: f.x, cy: f.y, r: 40, fill: "none", stroke: "#e33", "stroke-width": 3 }, gFx);
        txt(gFx, f.x, f.y - 46, "Hup!", { size: 18, fill: "#c22", halo: 4 });
      }
    });
  }
  function sel(i) {
    const b = document.querySelector(`.dchip[data-i="${i}"]`);
    if (b) b.click();
  }

  /* ---------- Personenkarten ---------- */
  function buildCards() {
    const box = $("players");
    box.innerHTML = "";
    Wd.vehicles.forEach((v, i) => {
      const lanes =
        (v.t.fixed ? "" : `<button type="button" class="small" id="ub${i}" aria-pressed="false" title="Auf der linken Spur fahren">⇐ Überholen</button>`) +
        (v.t.bus && Object.values(Wd.tiles).some(t => t.bus && !t.velo) ? `<button type="button" class="small" id="bs${i}" aria-pressed="false" title="Auf der Busspur fahren">Busspur</button>` : "");
      const stops = v.line && Wd.lines[v.line] ? Wd.lines[v.line] : (v.via || [v.from, v.to]).filter(Boolean);
      playerCard(box, i, { ...v, from: (v.line ? "Linie " + v.line + ": " : "") + (stops[0] || ""), to: stops.slice(1).join(" → ") }, col(i), lanes);
      const m = $("mini" + i);
      if (m) m.appendChild(miniVehicle(v.key, v.t.L, v.t.W, col(i), v.line));
      $("minus" + i).onclick = () => step(i, -1);
      $("plus" + i).onclick = () => step(i, 1);
      if ($("ub" + i)) $("ub" + i).onclick = () => setLn(i, planLn[i] === 1 ? 0 : 1);
      if ($("bs" + i)) $("bs" + i).onclick = () => setLn(i, planLn[i] === -1 ? 0 : -1);
    });
    $("people").open = true;
  }
  function list(i) {
    return E.allowed(Wd, Wd.vehicles[i], S[i], true).list;
  }
  function step(i, d) {
    if (anim || finished) return;
    const l = list(i),
      k = l.indexOf(plan[i]);
    const n = k < 0 ? l.indexOf(0) : Math.max(0, Math.min(l.length - 1, k + d));
    setPlan(i, l[n], planLn[i]);
  }
  function setLn(i, ln) {
    if (anim || finished) return;
    setPlan(i, plan[i], ln);
  }
  function setPlan(i, v, ln, remote) {
    plan[i] = v;
    planLn[i] = ln || 0;
    tipp = null;
    if (!remote) NET.plan(i);
    update();
  }
  function update() {
    const c = Wd.start + round;
    UI.setTime(c);
    Wd.vehicles.forEach((v, i) => {
      const card = $("card" + i);
      if (!card) return;
      const l = list(i);
      if (!l.includes(plan[i])) plan[i] = l.reduce((b, s) => (Math.abs(s - plan[i]) < Math.abs(b - plan[i]) ? s : b), l[0]);
      $("kmh" + i).textContent = plan[i] < 0 ? "R" + -plan[i] * 10 : String(plan[i] * 10);
      $("minus" + i).disabled = !!anim || finished || l.indexOf(plan[i]) <= 0;
      $("plus" + i).disabled = !!anim || finished || l.indexOf(plan[i]) >= l.length - 1;
      $("pips" + i).innerHTML = l
        .filter(s => s >= 0)
        .map(s => `<i class="${s <= plan[i] && plan[i] > 0 && s > 0 ? "on" : ""}"></i>`)
        .slice(1)
        .join("");
      if ($("ub" + i)) $("ub" + i).setAttribute("aria-pressed", planLn[i] === 1);
      if ($("bs" + i)) $("bs" + i).setAttribute("aria-pressed", planLn[i] === -1);
      const st = S[i],
        due = $("due" + i);
      due.textContent = v.deadline != null ? "bis " + hm(v.deadline) : "";
      due.classList.toggle("late", v.deadline != null && !st.arrived && c > v.deadline);
      card.classList.toggle("done", st.arrived || st.gone);
      card.classList.toggle("weg", !!st.gone);
      let note = "";
      if (st.arrived) note = "Angekommen um " + hm(arrivedAt[i]) + (v.deadline != null && arrivedAt[i] > v.deadline ? " (zu spät)" : "");
      else {
        const nx = v.stops && v.stops[st.stopIdx];
        note = nx ? "Nächster Halt: " + (nx.name || nx.place || "") : "Ziel: " + (v.to || "");
        if (tipp && tipp.first) note = "Tipp: " + (tipp.first.sp[i] * 10 >= 0 ? tipp.first.sp[i] * 10 + " km/h" : "rückwärts") + (tipp.first.lp[i] === 1 ? ", überholen" : tipp.first.lp[i] === -1 ? ", Busspur" : "");
      }
      $("note" + i).textContent = note;
    });
    $("undo").disabled = !history.length || !!anim;
    const go = $("go");
    go.disabled = !!anim || finished;
    Wd.vehicles.forEach((v, i) => {
      if (!NET.canCtl(i)) ["minus", "plus", "ub", "bs"].forEach(k => $(k + i) && ($(k + i).disabled = true));
    });
    drawDyn(anim ? anim.t : 0);
    drawVehicles(anim ? anim.t : 0);
    NET.update();
  }

  /* ---------- Eine Runde ---------- */
  function runMove(sp0, lp0) {
    if (anim || finished) return;
    uiAudio();
    const sp = sp0.slice(),
      lp = (lp0 || sp.map(() => 0)).slice();
    if (regel) {
      const bad = E.kreiselRegel(Wd, S, sp, null);
      if (bad.length) {
        const v = Wd.vehicles[bad[0].i];
        say(`Kreisel-Regel: ${v.person} wartet noch vor dem Kreisel, ${WHY[bad[0].why] || bad[0].why}. (Die Regel lässt sich unten ausschalten.)`, "bad");
        return;
      }
    }
    const res = E.simulate(Wd, S, sp, 10, round, lp, null),
      T = E.ticksOf(S, sp, Wd, round);
    if (sp.some((s, i) => s && !S[i].gone)) brum();
    anim = { sp, lp, lt: res.lt, T, t: 0, tEnd: res.t, t0: performance.now(), dur: reduce ? 0 : Math.max(300, T * 320 * Math.max(0.2, res.t)) };
    const tick = () => {
      const k = anim.dur ? Math.min(1, (performance.now() - anim.t0) / anim.dur) : 1;
      anim.t = k * anim.tEnd;
      drawDyn(anim.t);
      drawVehicles(anim.t);
      if (k < 1) return requestAnimationFrame(tick);
      if (res.fail) failed(res);
      else success(res);
      NET.afterAnim();
    };
    update();
    requestAnimationFrame(tick);
  }
  function failed(res) {
    tries++;
    const V = Wd.vehicles,
      ids = res.fail.ids,
      fp = E.posAt(Wd, S, anim.sp, res.t, round),
      fo = E.lanesAt(Wd, S, anim.sp, res.t, round, anim.lp, res.lt),
      Bs = ids.map(i => E.bodyAt(V[i], fp[i], fo[i]));
    const x = Bs.reduce((a, b) => a + b.cx, 0) / Bs.length,
      y = Bs.reduce((a, b) => a + b.cy, 0) / Bs.length;
    fx.push({ type: "hup", x, y, t0: performance.now(), life: 2200 });
    honk();
    const p = n => V[n].person,
      f = res.fail;
    let m;
    if (f.type === "barrier") m = `Die Schranke ist zu! ${p(ids[0])} muss vor den Gleisen warten.`;
    else if (f.type === "train") m = `Achtung, Zug! ${p(ids[0])} ist dem Zug in die Quere gekommen.`;
    else if (f.type === "brücke") m = `Die Klappbrücke geht auf, und ${p(ids[0])} steht noch darauf. Vor der Brücke auf die Uhr schauen.`;
    else if (f.type === "block" && f.block.art === "brücke") m = `${p(ids[0])}: Die Klappbrücke ist offen, das Schiff fährt durch. Warten!`;
    else if (f.type === "block") m = `${p(ids[0])}: Hier ist gesperrt (${{ unfall: "Unfall", brand: "Brand", baustelle: "Baustelle", fels: "Steinschlag", fuss: "Fussgänger" }[f.block.art] || f.block.art}). Warten${f.block.raeumt ? " oder das Blaulicht holen" : ""}.`;
    else if (f.type === "road") m = `${p(ids[0])}: ${V[ids[0]].label} passt hier nicht durch. Spitze Ecken sind für lange Fahrzeuge zu eng.`;
    else if (f.type === "tunnel") m = `${p(ids[0])} und ${p(ids[1])} treffen sich im Tunnel. Wer zuerst drin ist, fährt durch.`;
    else {
      m = `Hup! ${p(ids[0])} und ${p(ids[1])} kommen nicht aneinander vorbei.`;
      const t = Bs[0].tile;
      const rw = t && t.arms && t.arms.length >= 3 ? E.rightOfWay(Wd, ids[0], ids[1], t) : null;
      if (rw && rw.text) m += " " + rw.text;
    }
    anim = null;
    say(m + " Die Runde wird zurückgesetzt.", "bad");
    setTimeout(update, reduce ? 0 : 1400);
    update();
  }
  function success(res) {
    history.push({ S, round, arrivedAt: arrivedAt.slice(), plan: plan.slice(), planLn: planLn.slice() });
    S = E.applyMove(Wd, S, anim.sp, res.s1, anim.lp, round);
    round++;
    anim = null;
    tipp = null;
    let neu = false;
    S.forEach((s, i) => {
      if ((s.arrived || s.gone) && arrivedAt[i] == null) {
        arrivedAt[i] = Wd.start + round;
        neu = true;
      }
    });
    if (neu) ding();
    if (S.every(s => s.arrived || s.gone)) fertig();
    else say("");
    update();
  }
  function fertig() {
    finished = true;
    const V = Wd.vehicles,
      spaet = V.map((v, i) => (v.deadline != null && arrivedAt[i] > v.deadline ? i : -1)).filter(i => i >= 0);
    fanfare();
    const mitW = V.filter(v => v.deadline != null).length;
    SPUR.ende({ sterne: mitW ? Math.round(((mitW - spaet.length) / mitW) * 3) : 3, max: 3, extra: { zuSpaet: spaet.length, gehupt: tries } });
    const ende = Wd.outro ? Wd.outro + " " : "";
    const m = spaet.length
      ? `Alle sind angekommen, um ${hm(Wd.start + round)}. Zu spät: ${spaet.map(i => `${V[i].person} (${hm(arrivedAt[i])} statt ${hm(V[i].deadline)})`).join(", ")}. Schafft ihr es pünktlich?`
      : `${ende}Geschafft um ${hm(Wd.start + round)}, alle pünktlich!${tries ? ` (${tries}× gehupt)` : ""}`;
    say(m, spaet.length ? "" : "good", [
      ["Nochmals", () => loadLevel(lvl, txt0)],
      ...(lvl + 1 < alle().length ? [["Nächstes Level →", () => loadLevel(lvl + 1)]] : [])
    ]);
  }
  $("go").onclick = () => {
    if (NET.go()) return;
    runMove(plan, planLn);
  };
  $("undo").onclick = () => {
    if (anim || !history.length) return;
    const hst = history.pop();
    S = hst.S;
    round = hst.round;
    arrivedAt = hst.arrivedAt;
    plan = hst.plan;
    planLn = hst.planLn;
    finished = false;
    say("");
    update();
  };
  $("restart").onclick = () => loadLevel(lvl, txt0);
  $("snd").onclick = () => {
    sound.on = !sound.on;
    $("snd").firstChild.textContent = sound.on ? "🔊" : "🔇";
  };
  /* Kreisel-Regel für Anfänger */
  $("extra").innerHTML = `<label class="small regelbox" style="display:inline-flex;gap:.3em;align-items:center;white-space:nowrap" title="Nur in den Kreisel, wenn man bis zur Ausfahrt freie Bahn hat. Lange Fahrzeuge nur in den leeren Kreisel."><input type="checkbox" id="regel" ${regel ? "checked" : ""}> Kreisel-Regel</label>`;
  $("regel").onchange = e => {
    regel = e.target.checked;
    store.set("regel", regel ? "1" : "0");
    say(regel ? "Kreisel-Regel an: Nur hinein, wenn du hinauskommst. Lange Fahrzeuge nur in den leeren Kreisel." : "Kreisel-Regel aus: Ihr sprecht euch selbst ab.");
  };

  /* ---------- Tipp: Lösung im Hintergrund suchen ---------- */
  let worker = null;
  function tippGeben() {
    if (anim || finished) return;
    say("Ich suche einen Weg … (das dauert ein paar Sekunden)");
    try {
      if (!worker) worker = new TippWorker();
    } catch (e) {
      return say("Tipp geht in diesem Browser nicht.", "bad");
    }
    const r0 = round;
    worker.onmessage = e => {
      const d = e.data;
      if (round !== r0 || finished) return;
      if (!d.ok) return say("Ich finde von hier aus keinen Weg. Versucht «Runde zurück».", "bad");
      tipp = d;
      d.first.sp.forEach((v, i) => {
        plan[i] = v;
        planLn[i] = d.first.lp[i] || 0;
      });
      say(
        d.rounds
          ? `Tipp: So geht es weiter. Wenn ihr gut weiterspielt, sind alle um ${hm(Wd.start + d.rounds)} da${d.spaet ? ", aber nicht alle pünktlich" : ""}. Die Tempos sind eingestellt.`
          : "Tipp: Mit diesen Tempos kommt ihr weiter. Die Tempos sind eingestellt."
      );
      update();
    };
    worker.postMessage({ txt: txt0, S, round, regel, regelB: true });
  }

  /* ---------- Bauen: Waben-Schreibweise mit Vorschau ---------- */
  function bauen() {
    const slot = $("bauslot");
    if (slot.innerHTML) {
      slot.innerHTML = "";
      return;
    }
    const start0 = lvl >= LEVELS.length || OPTS.bauen ? txt0 : CUSTOM_TEMPLATE;
    slot.innerHTML = `<section class="box wabenbau"><h2 class="hand">Eigene Wabenwelt</h2>
      <p class="meta">Jede Zeile ein Baustein. <b>kachel: q r Strasse Arme</b> (Arme: O NO NW W SW SO), <b>ort: Name q r Seite</b>, <b>fahrzeug: Typ | Name | Start → Ziel | Wunschzeit | Warum</b>. Strassen: Hauptstrasse, Dorfstrasse, Quartierstrasse, Gasse, Kiesweg, Brücke, Kreisel. Landschaft: Wiese, Wald, Park, Berg, Stadt, Wasser. Tippe auf eine Wabe in der Karte: Ihre Zeile erscheint.</p>
      <textarea id="lvtext" rows="12" spellcheck="false" style="width:100%;box-sizing:border-box;font:13px/1.35 ui-monospace,monospace"></textarea>
      <p class="meta" id="bauerr"></p>
      <div class="opts"><button type="button" id="bauTest">▶ Ausprobieren</button><button type="button" id="bauSave">💾 Bei «Meine» speichern</button>${lvl >= LEVELS.length ? `<button type="button" id="bauDel" class="small">Löschen</button>` : ""}<button type="button" id="bauZu" class="small">Schliessen</button></div></section>`;
    const ta = $("lvtext");
    ta.value = start0;
    const check = () => {
      const L = E.parseWorld(ta.value);
      $("bauerr").textContent = L.errors.length ? "⚠ " + L.errors.slice(0, 4).join(" · ") : `✓ ${Object.keys(L.tiles).length} Waben, ${L.vehicles.length} Fahrzeuge`;
      return L;
    };
    ta.oninput = () => {
      clearTimeout(ta.t);
      ta.t = setTimeout(check, 300);
    };
    check();
    $("bauTest").onclick = () => {
      const L = check();
      if (L.errors.length) return;
      loadLevel(lvl, ta.value);
      $("bauslot").scrollIntoView({ behavior: "smooth", block: "nearest" });
    };
    $("bauSave").onclick = () => {
      const L = check();
      const m = meine(),
        own = lvl >= LEVELS.length ? lvl - LEVELS.length : -1,
        e = { name: L.name || "Meine Wabenwelt", txt: ta.value };
      if (own >= 0) m[own] = e;
      else m.push(e);
      store.set("meine", JSON.stringify(m));
      loadLevel(LEVELS.length + (own >= 0 ? own : m.length - 1), ta.value);
      say("Gespeichert bei «Meine».", "good");
    };
    if ($("bauDel"))
      $("bauDel").onclick = () => {
        const m = meine();
        m.splice(lvl - LEVELS.length, 1);
        store.set("meine", JSON.stringify(m));
        slot.innerHTML = "";
        loadLevel(0);
      };
    $("bauZu").onclick = () => (slot.innerHTML = "");
    svg.onclick = e => {
      if (!$("lvtext")) return;
      const pt = svg.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      const q = pt.matrixTransform(svg.getScreenCTM().inverse()),
        t = E.pixToTile(Wd, q.x, q.y);
      if (!t) return;
      const lines = ta.value.split("\n"),
        k = lines.findIndex(l => new RegExp(`^kachel:\\s*${t.x}\\s+${t.y}\\s`).test(l));
      if (k < 0) return;
      const pos = lines.slice(0, k).join("\n").length + (k ? 1 : 0);
      ta.focus();
      ta.setSelectionRange(pos, pos + lines[k].length);
    };
  }

  /* ---------- Mehrspiel ---------- */
  const G = {
    kind: "waben",
    vehicles: () => Wd.vehicles,
    color: i => col(i),
    sig: () => txt0 + "|" + Wd.vehicles.length,
    snapshot: () => ({ name: Wd.name, lvl, txt: txt0, S, plan, planLn, round, arrivedAt, finished, tries }),
    apply(m, o = {}) {
      if (m.txt !== txt0) {
        lvl = m.lvl;
        txt0 = m.txt;
        Wd = E.parseWorld(txt0);
        Wd.regelB = true;
        $("lvname").textContent = Wd.name || "Wabenwelt";
        $("story").textContent = Wd.story || "";
        buildMap();
        buildCards();
        levels();
      }
      const keep = m.round === round && plan ? plan.slice() : null,
        keepL = keep ? planLn.slice() : null;
      S = m.S;
      plan = m.plan.slice();
      planLn = (m.planLn || plan.map(() => 0)).slice();
      round = m.round;
      arrivedAt = m.arrivedAt || Wd.vehicles.map(() => null);
      finished = !!m.finished;
      tries = m.tries || 0;
      history = [];
      if (keep && o.keepMine)
        plan.forEach((_, i) => {
          if (o.keepMine(i)) {
            plan[i] = keep[i];
            planLn[i] = keepL[i];
          }
        });
      update();
    },
    setPlanRemote(i, v, ln) {
      if (!Wd.vehicles[i]) return;
      const l = list(i);
      setPlan(i, l.includes(v) ? v : l.reduce((b, s) => (Math.abs(s - v) < Math.abs(b - v) ? s : b), l[0]), ln, true);
    },
    planOf: i => ({ v: plan[i], ln: planLn[i] }),
    planNow: () => ({ sp: plan.slice(), lp: planLn.slice() }),
    runMove(sp, lp, remote) {
      if (anim || finished) return;
      if (remote) {
        plan = sp.slice();
        planLn = (lp || sp.map(() => 0)).slice();
      }
      runMove(sp, lp);
    },
    busy: () => !!anim,
    say: (t, k) => say(t, k),
    update: () => update(),
    loadDefault: () => loadLevel(lvl),
    onView() {},
    trafficOn: () => false,
    setTraffic() {},
    hasZentrale: () => false,
    hasDienst: () => false
  };
  const NET = createNet(G);
  void esc;
  void h;
  NET.boot();
  if (OPTS.bauen) setTimeout(bauen, 50);
}
