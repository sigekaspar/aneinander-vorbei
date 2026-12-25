/* «Engstellen» (Test, 25.12.2026): Aneinander vorbei als Knobelspiel, an einem Gerät gemeinsam. Regeln: src/engine/engstelle.js.
   Auf dem Bildschirm steht nur: Karte, eine Frage, die Fahrzeuge mit ihrem Ziel. Die Karte zeichnen dieselben Teile wie die Kachelwelt. */
import * as E from "../engine/welt.js";
import * as G from "../engine/engstelle.js";
import { ENGSTELLEN, levelText } from "../levels/engstellen.js";
import * as H from "./welt-hilfen.js";
import { makeKarte } from "./welt-karte.js";
import { makeStrassenBild } from "./welt-strassen.js";
import { makePlan, makePlatz, pruneTrees } from "./platzplan.js";
import { drawStadt } from "../draw/stadt.js";
import { lookImage, ortLookOf } from "../draw/look.js";
import { PCOL, pen, place as penPlace, tree as penTree, clockSvg } from "../draw/pen.js";
import { homeHref, esc, fmtDigi, ding, fanfare, honk, uff, tick, uiAudio } from "../ui.js";

const MIN_MS = 650 /* so lange dauert eine Spielminute */,
  SPEICHER = "av-engstellen";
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

export function start(root, opts = {}) {
  let lvl = 0,
    W,
    K,
    Z,
    vor /* Zustand vor dem letzten Schritt, zum weichen Zeichnen */,
    ebenen,
    phase = "start" /* start | fahrt | frage | ende */,
    frage = null,
    wahl = null,
    zeit0 = 0,
    schuetteln = 0,
    letzte = "" /* was gerade abgemacht wurde */,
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
  <div class="mapbox"><div class="mapwrap box enmap" id="enmap"></div></div>
  <section class="box enfrage" id="enfrage" aria-live="polite"></section>
  <div class="enfz" id="enfz"></div>`;
  const $ = id => document.getElementById(id),
    face = clockSvg(19);
  $("enuhr").appendChild(face);
  const svg = document.createElementNS(H.NS, "svg");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Karte");
  $("enmap").appendChild(svg);

  const person = i => W.vehicles[i].person,
    zeigeMin = m => (m === 1 ? "1 Minute" : m + " Minuten"),
    chip = i => `<span class="enchip" style="--pc:${farbe(i)}"></span>`,
    name = i => `<b class="enname">${chip(i)}${esc(person(i))}</b>`;

  function lade(k) {
    lvl = k;
    W = E.parseWorld(levelText(k));
    W.vehicles.forEach((v, i) => (v.pi = i));
    K = G.vorbereiten(W);
    Z = G.neu(K);
    vor = null;
    phase = "start";
    frage = wahl = null;
    letzte = "";
    H.VCACHE.clear();
    svg.innerHTML = "";
    ebenen = zeichneKarte(svg, W);
    zeige();
  }

  /* ---------- Orte in Worten ---------- */
  /* Kachel unter der Mitte des Fahrzeugs und die nächste Engstelle davor */
  function ort(i, s) {
    const b = K.koerper(i, s),
      T = E.TILE,
      t = E.tileAt(W, Math.floor(b.cx / T), Math.floor(b.cy / T)),
      wo = y => (y === 0 ? "oberen" : "unteren");
    if (t && t.bay) return `in der ${wo(t.y)} Ausweichstelle`;
    for (let q = s; q <= Math.min(K.ziel(i), s + 7); q += 0.5) {
      const f = K.koerper(i, q).f,
        u = E.tileAt(W, Math.floor(f.x / T), Math.floor(f.y / T));
      if (u && u.kind === "gasse") return `vor der ${wo(u.y)} Gasse`;
      if (u && u.kind === "brücke") return `vor der ${wo(u.y)} Brücke`;
    }
    return "im Dorf";
  }
  const hier = w => Math.abs(w.s - Z.fz[w.wer].s) < 0.15;

  /* ---------- Ablauf ---------- */
  function stelle(q) {
    if (q.art === "muss") {
      /* nur ein Ausweg: die andere Seite ist schon drin */
      const w = q.wahl[0];
      G.abmachen(K, Z, w, q.art);
      letzte = `${person(w.auf)} ist schon unterwegs in der Engstelle. ${person(w.wer)} muss ${ort(w.wer, w.s)} warten.`;
      tick();
      zeige();
      return false;
    }
    frage = q;
    wahl = null;
    phase = "frage";
    if (q.art === "stau") {
      schuetteln = performance.now();
      uff();
    } else honk();
    zeige();
    hinschauen();
    return true;
  }
  function abgemacht() {
    if (!wahl) return;
    const w = wahl;
    G.abmachen(K, Z, w, frage.art);
    letzte = w.los
      ? `${person(w.wer)} fährt zuerst.`
      : w.zurueck
        ? `${person(w.wer)} fährt rückwärts zurück und lässt ${person(w.auf)} durch.`
        : `${person(w.wer)} wartet ${ort(w.wer, w.s)}, bis ${person(w.auf)} vorbei ist.`;
    frage = wahl = null;
    phase = "fahrt";
    zeit0 = performance.now();
    vor = null;
    ding();
    zeige();
  }
  function rechne() {
    const q = G.frage(K, Z, null);
    if (q && stelle(q)) return false;
    vor = G.kopie(Z);
    const an = Z.fz.map(f => f.an),
      r = G.schritt(K, Z);
    if (Z.fz.some((f, i) => f.an != null && an[i] == null)) {
      ding();
      zeige();
    }
    if (G.fertig(Z)) {
      ende();
      return false;
    }
    if (r.stau) {
      stelle(G.frage(K, Z, r.stau));
      return false;
    }
    return true;
  }
  function takt(now) {
    if (!document.body.contains(svg)) return;
    laeuft = requestAnimationFrame(takt);
    if (phase === "fahrt") {
      const ein = MIN_MS * G.DT;
      let n = 0;
      while (now - zeit0 >= ein && n++ < 6) {
        zeit0 += ein;
        if (!rechne()) break;
      }
      if (n >= 6) zeit0 = now; /* Gerät war beschäftigt: nicht nachholen */
      uhr();
    }
    zeichne(now);
  }
  function sterne() {
    const alle = W.vehicles.every((v, i) => G.puenktlich(K, Z, i)),
      w = G.wartezeit(K, Z);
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
    const m = W.start + Math.floor(Z.t + 1e-6);
    $("enzeit").textContent = fmtDigi(m);
    if (face.setTime) face.setTime(m);
    $("enwart") && ($("enwart").textContent = G.wartezeit(K, Z));
  }
  const knopf = (w, k) =>
    `<button type="button" class="enopt" data-w="${k}" aria-pressed="${wahl === w}" style="--pc:${farbe(w.wer)}"><span class="ennr">${k + 1}</span><span>${
      w.los
        ? `${esc(person(w.wer))} fährt zuerst`
        : w.zurueck
          ? `${esc(person(w.wer))} fährt zurück <small>${zeigeMin(Math.max(1, Math.round(w.minuten)))} rückwärts, dann warten</small>`
          : `wartet ${hier(w) ? "gleich hier, " : ""}${ort(w.wer, w.s)}`
    }</span></button>`;
  function zeige() {
    $("enlv").innerHTML = ENGSTELLEN.map(
      (L, k) =>
        `<button type="button" class="small${k === lvl ? " on" : ""}" data-l="${k}" title="${esc(L.name)}" aria-label="Aufgabe ${k + 1}: ${esc(L.name)}"${k === lvl ? ' aria-current="true"' : ""}>${k + 1}${merk[k] ? ` <span class="enst">${"★".repeat(merk[k])}</span>` : ""}</button>`
    ).join("");
    const L = ENGSTELLEN[lvl];
    let html = "";
    if (phase === "start")
      html = `<h2 class="hand">${esc(L.name)}</h2><p>${esc(L.story)}</p><p><b>Euer Ziel:</b> Alle kommen rechtzeitig an und warten zusammen möglichst wenig. Die Uhr hält vor jeder Begegnung an. Dann entscheidet ihr, wer wo wartet.</p><button type="button" class="go" data-a="los">Los!</button>`;
    else if (phase === "fahrt")
      html = `<p class="enfrei"><b>Freie Fahrt.</b> ${esc(letzte)}</p><p class="enw">Wartezeit bisher: <b id="enwart">0</b> Min.</p>`;
    else if (phase === "frage") {
      const q = frage;
      const seite = i =>
        `<div class="enseite"><p>${name(i)} <small>${esc(W.vehicles[i].label)} nach ${esc(W.vehicles[i].to)}, bis ${E.fmtTime(W.vehicles[i].deadline)}</small></p>${q.wahl.map((w, k) => (w.wer === i ? knopf(w, k) : "")).join("")}${zuLang(i, q)}</div>`;
      const kopf =
        q.art === "stau"
          ? `<h2 class="hand">Nase an Nase! ${esc(person(q.i))} und ${esc(person(q.j))} stecken fest.</h2><p>Wer fährt rückwärts zurück?</p>`
          : q.art === "fest"
            ? `<h2 class="hand">Alle warten aufeinander.</h2><p>Wer fährt zuerst?</p>`
            : `<h2 class="hand">${esc(person(q.i))} und ${esc(person(q.j))} kommen sich entgegen.</h2><p>Wer wartet, und wo?</p>`;
      const ids = q.i != null ? [q.i, q.j] : [...new Set(q.wahl.map(w => w.wer))];
      html = q.wahl.length
        ? `${kopf}<div class="enzwei">${ids.map(seite).join("")}</div><button type="button" class="go" data-a="ok"${wahl ? "" : " disabled"}>Abgemacht, weiter!</button>`
        : `${kopf.split("<p>")[0]}<p>Hinter beiden ist alles voll. Hier geht es nicht mehr weiter.</p><button type="button" class="go" data-a="neu">Nochmals versuchen</button>`;
    } else {
      const s = sterne();
      html = `<h2 class="hand"><span class="enst gross">${"★".repeat(s.n)}${"☆".repeat(3 - s.n)}</span> ${s.n === 3 ? "Perfekt abgesprochen!" : s.alle ? "Alle sind rechtzeitig da." : "Alle sind da, aber nicht alle rechtzeitig."}</h2>
      <p>Zusammen habt ihr <b>${zeigeMin(s.w)}</b> gewartet. Mit den besten Abmachungen wären es <b>${L.beste}</b>.${Z.staus ? ` ${Z.staus === 1 ? "Einmal" : Z.staus + "-mal"} standet ihr Nase an Nase.` : ""}</p>
      <button type="button" class="${s.n < 3 || lvl === ENGSTELLEN.length - 1 ? "go" : "small"}" data-a="neu">${s.n < 3 ? "Nochmals, besser" : "Nochmals spielen"}</button> ${lvl < ENGSTELLEN.length - 1 ? `<button type="button" class="${s.n < 3 ? "small" : "go"}" data-a="naechste">Nächste Aufgabe</button>` : ""}`;
    }
    $("enfrage").innerHTML = html;
    $("enfrage").className = "box enfrage " + phase + (frage ? " " + frage.art : "");
    $("enfz").innerHTML = W.vehicles
      .map((v, i) => {
        const f = Z.fz[i],
          da = f.an != null,
          gut = da && G.puenktlich(K, Z, i),
          st = da
            ? `${gut ? "✓" : "zu spät:"} ${E.fmtTime(W.start + Math.ceil(f.an - 1e-6))}`
            : f.zurueck != null
              ? "fährt zurück"
              : f.warte != null && f.s >= f.warte - 0.05
                ? `wartet auf ${esc(person(f.auf))}`
                : "";
        return `<div class="enkarte${da ? (gut ? " gut" : " spaet") : ""}" style="--pc:${farbe(i)}"><b>${esc(v.person)}</b> <span>${esc(v.label)}</span><span>nach <b>${esc(v.to)}</b> bis <b>${E.fmtTime(v.deadline)}</b></span><em>${st}</em></div>`;
      })
      .join("");
    plaetzeZeigen();
    uhr();
  }
  /* Warum darf i nicht in die Ausweichstelle, die der andere wählen kann? */
  function zuLang(i, q) {
    if (q.art !== "treffen") return "";
    const drin = w => /Ausweichstelle/.test(ort(w.wer, w.s)),
      dort = q.wahl.find(w => w.wer !== i && drin(w));
    if (!dort || q.wahl.some(w => w.wer === i && drin(w))) return "";
    const b = K.koerper(dort.wer, dort.s),
      t = E.tileAt(W, Math.floor(b.cx / E.TILE), Math.floor(b.cy / E.TILE));
    /* gleiche Kachel aus der Sicht von i: liegt die Ausweichstelle rechts? */
    for (let s = Z.fz[i].s; s < K.ziel(i); s += 0.5) {
      const c = K.koerper(i, s);
      if (E.tileAt(W, Math.floor(c.cx / E.TILE), Math.floor(c.cy / E.TILE)) !== t) continue;
      const [dx, dy] = E.DIR[t.bay],
        rechts = -c.ay * dx + c.ax * dy > 0;
      return `<p class="enklein">${rechts ? "Zu lang für die Ausweichstelle." : "Die Ausweichstelle liegt auf der falschen Strassenseite."}</p>`;
    }
    return "";
  }
  /* Handy: Die Karte ist breiter als der Bildschirm. Die Begegnung in die Mitte rücken */
  function hinschauen() {
    const m = $("enmap"),
      k = svg.clientWidth / ebenen.VB.w,
      xs = (frage.i != null ? [frage.i, frage.j] : frage.wahl.map(w => w.wer))
        .map(i => K.koerper(i, Z.fz[i].s).cx)
        .concat(frage.wahl.map(w => K.koerper(w.wer, w.s ?? Z.fz[w.wer].s).cx));
    m.scrollTo({ left: ((Math.min(...xs) + Math.max(...xs)) / 2 - ebenen.VB.x) * k - m.clientWidth / 2, behavior: "smooth" });
  }

  /* ---------- Karte in jedem Bild ---------- */
  function zeichne(now) {
    const { gVeh, gFx, gPlan } = ebenen,
      u = vor && phase === "fahrt" ? Math.min(1, (now - zeit0) / (MIN_MS * G.DT)) : 1;
    gVeh.innerHTML = gFx.innerHTML = gPlan.innerHTML = "";
    const beide = frage ? (frage.i != null ? [frage.i, frage.j] : frage.wahl.map(w => w.wer)) : [];
    W.vehicles.forEach((v, i) => {
      const f = Z.fz[i];
      if (f.an != null) return;
      const s = vor ? vor.fz[i].s + (f.s - vor.fz[i].s) * u : f.s,
        b = E.bodyAt(v, s, 0),
        dx = now - schuetteln < 700 && beide.includes(i) ? Math.sin((now - schuetteln) / 28) * 2.5 : 0;
      if (beide.includes(i) || phase === "start") {
        const pts = [];
        for (let q = s; q <= v.goal; q += 0.5) {
          const p = E.lane(v, E.sample(v.route, q), 0);
          pts.push(p.x.toFixed(1) + "," + p.y.toFixed(1));
        }
        H.el(
          "polyline",
          {
            points: pts.join(" "),
            fill: "none",
            stroke: farbe(i),
            "stroke-width": 3,
            "stroke-dasharray": "2 7",
            "stroke-linecap": "round",
            opacity: 0.8
          },
          gPlan
        );
      }
      if (beide.includes(i))
        H.el(
          "circle",
          { cx: b.cx, cy: b.cy, r: v.L / 2 + 12 + 3 * Math.sin(now / 200), fill: "none", stroke: farbe(i), "stroke-width": 4 },
          gPlan
        );
      H.drawVehicle(gVeh, v, b, 7, { color: farbe(i), dx });
      schild(gFx, b, v, i);
    });
  }
  /* Plätze zum Antippen: nur neu zeichnen, wenn sich die Frage oder die Wahl ändert, sonst geht ein Tipp verloren */
  function plaetzeZeigen() {
    const g0 = ebenen.gHit;
    g0.innerHTML = "";
    if (frage && frage.art !== "fest")
      frage.wahl.forEach((w, k) => {
        const v = W.vehicles[w.wer],
          b = E.bodyAt(v, w.s, 0),
          an = wahl === w,
          g = H.el("g", { "data-w": k, class: "enplatz", role: "button", "aria-label": `Platz ${k + 1}` }, g0);
        H.el(
          "polygon",
          {
            points: b.poly.map(p => p.map(z => z.toFixed(1)).join(",")).join(" "),
            fill: farbe(w.wer),
            "fill-opacity": an ? 0.55 : 0.18,
            stroke: farbe(w.wer),
            "stroke-width": an ? 5 : 3,
            "stroke-dasharray": an ? "none" : "7 5"
          },
          g
        );
        /* Nummer neben das Fahrzeug, je nach Fahrtrichtung oben oder unten: so überdecken sich zwei Plätze an derselben Stelle nicht */
        const x = b.cx - b.ay * 30,
          y = b.cy + b.ax * 30;
        H.el("circle", { cx: x, cy: y, r: 17, fill: an ? "#1d1d1d" : "#fff", stroke: farbe(w.wer), "stroke-width": 4 }, g);
        H.el(
          "text",
          { x, y: y + 7, "text-anchor": "middle", "font-size": 20, "font-weight": 700, fill: an ? "#fff" : "#1d1d1d" },
          g
        ).textContent = k + 1;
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
  function waehle(k) {
    if (phase !== "frage" || !frage.wahl[k]) return;
    wahl = frage.wahl[k];
    tick();
    zeige();
  }
  root.addEventListener("click", e => {
    uiAudio();
    const l = e.target.closest("[data-l]"),
      a = e.target.closest("[data-a]"),
      w = e.target.closest("[data-w]");
    if (l) lade(+l.dataset.l);
    else if (w) waehle(+w.dataset.w);
    else if (a && !a.disabled) {
      const t = a.dataset.a;
      if (t === "los") {
        phase = "fahrt";
        zeit0 = performance.now();
        zeige();
      } else if (t === "ok") abgemacht();
      else if (t === "neu") lade(lvl);
      else if (t === "naechste") lade(lvl + 1);
    }
  });
  lade(0);
  cancelAnimationFrame(laeuft);
  laeuft = requestAnimationFrame(takt);
}
