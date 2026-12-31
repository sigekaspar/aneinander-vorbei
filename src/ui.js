/* Gemeinsame Bedienung für alle Spielarten: Kopf mit Uhr, Levels, Geschichte, Meldung, Karte, Personenkarten, Knöpfe. */
import { el as sel, clockSvg, vehicleTop, pen, PCOL } from "./draw/pen.js";
import { attachMelden } from "./melden.js";
import { hash, geheZu } from "./adresse.js";
import { kann as vollKann, ist as vollIst, ein as vollEin, aus as vollAus } from "./vollbild.js";
import { SPUR } from "./spur.js";

export const $ = id => document.getElementById(id);
export function h(tag, attrs = {}, html) {
  const e = document.createElement(tag);
  for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
  if (html != null) e.innerHTML = html;
  return e;
}
export const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
/* 24 Stunden: nach Mitternacht wieder 0:00 */
export const fmt = m => {
  m = ((Math.round(m) % 1440) + 1440) % 1440;
  return Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
};
/* Digitaluhr: immer zwei Stellen, wie auf einer Bahnhofsanzeige (07:30, 18:05) */
export const fmtDigi = m => fmt(m).padStart(5, "0");

/* Startadresse: auf dem Server "/", als Datei dieselbe Datei ohne Spielart */
export function homeHref() {
  return hash() ? "#start" : "/";
}
/* Spielansicht in fester Reihenfolge: Kopf · (Mitspielen) · Geschichte · Meldung · Knöpfe · Karte · Personen.
   Knöpfe über der Karte (Rückmeldung 26.12.2026): in allen Welten gleich und immer sichtbar sind «Karten», die Ansicht, ⛶ und ☰ Menü.
   Alles andere steht im Menü (#menue): Bauen, Tipp, Wiederholung, Runde zurück, Verkehr, Zoom, Ton, Problem und die Einstellungen der Ansicht (#menuansicht) */
/* Die gespielte Welt als Text, für «⚑ Problem» (jede Spielart setzt das) */
export const MELDE = { text: () => "" };
export function shell(root, title) {
  SPUR.welt(title, () => MELDE.text());
  root.innerHTML = `
  <header class="bar">
    <a class="back" id="back" href="${homeHref()}">← Start</a>
    <h1>${esc(title)}</h1>
    <div class="clockbox" id="clockbox"><span id="clockface"></span><b id="clocktxt" class="digi">07:30</b></div>
  </header>
  <div id="netslot"></div>
  <details class="story box" id="storybox"><summary><b id="lvname"></b> <span class="meta">Geschichte</span></summary><p id="story"></p></details>
  <div class="msg box" id="msg" role="status"></div>
  <div class="toolbar" id="toolbar">
    <nav class="levels" id="levels" aria-label="Karten"></nav>
    <span class="sp"></span>
    <button id="menueBtn" type="button" aria-expanded="false" aria-controls="menue" aria-label="Menü" title="Menü">☰<span class="lb"> Menü</span></button>
    <div class="menue box" id="menue" hidden>
    <div class="mzeile" id="menulevel"></div>
    <div class="mzeile"><button id="wiederBtn" type="button" hidden title="Alle bisherigen Runden im Zeitraffer">▶<span class="lb"> Wiederholung</span></button>
    <button id="undo" type="button" aria-label="Runde zurück" title="Runde zurück">↶<span class="lb"> Runde zurück</span></button><button id="restart" type="button" aria-label="Neu starten" title="Neu starten">⟲<span class="lb"> Neu starten</span></button>
    </div>
    <div class="mzeile extra" id="extra"></div>
    <div class="mzeile" id="menuansicht" hidden></div>
    <div class="mzeile"><button id="zoomOut" type="button" aria-label="Karte verkleinern">−</button><button id="zoomIn" type="button" aria-label="Karte vergrössern">+</button>
    <button id="snd" type="button" aria-label="Ton an oder aus" title="Ton an oder aus">🔊<span class="lb"> Ton</span></button>
    <button id="melden" type="button" aria-label="Problem melden" title="Problem melden">⚑<span class="lb"> Problem</span></button></div>
    </div>
  </div>
  <div class="mapbox" id="mapbox"><div class="mapwrap box" id="mapwrap"></div></div>
  <details class="box people" id="people"><summary class="hand">Personen und Pläne</summary><div class="players" id="players"></div></details>
  <div id="bauslot"></div>
  <div class="dock" id="dock" role="toolbar" aria-label="Fahrzeug steuern">
    <div class="dchips" id="dchips"></div>
    <div class="dctl"><button type="button" class="pm" id="dminus" aria-label="langsamer">−</button><div class="dkmh"><b id="dkmh">0</b><span>km/h</span></div><button type="button" class="pm" id="dplus" aria-label="schneller">+</button><span id="dlanes" class="dlanes"></span><button type="button" class="small wobtn" id="dwo" hidden>📍 Wo?</button></div>
    <button class="go" id="go" type="button">Los!</button>
    <div class="aufgabe" id="daufg" hidden></div>
    <p class="dnote" id="dnote"></p>
  </div>`;
  const face = clockSvg(19);
  $("clockface").appendChild(face);
  menue();
  grossbildKnopf(); /* Karte bzw. Cockpit bildschirmfüllend, auf allen Geräten; die Steuerleiste bleibt */
  attachMelden($("melden"), () => ({
    art: title,
    seite: `${($("lvname") || {}).textContent || ""} · ${($("clocktxt") || {}).textContent || ""}`,
    inhalt: MELDE.text() || ($("lvtext") || {}).value || ""
  }));
  /* Platz unten für die Steuerleiste, damit nichts darunter verschwindet */
  try {
    new ResizeObserver(() => {
      const d = $("dock");
      document.body.style.paddingBottom = d && !d.hidden ? d.offsetHeight + 8 + "px" : "";
    }).observe($("dock"));
  } catch (e) {
    /* alt */
  }
  if (matchMedia("(max-width: 600px)").matches) $("storybox").open = false;
  $("back").addEventListener("click", e => {
    if (hash()) {
      e.preventDefault();
      geheZu("start");
    }
  });
  dock();
  return {
    face,
    setTime(m) {
      SPUR.zeit(m);
      face.setTime(m);
      $("clocktxt").textContent = fmtDigi(m);
    }
  };
}
/* ☰ Menü: klappt über der Karte auf. Schalter lassen es offen, Knöpfe mit einer Wirkung auf der Karte schliessen es */
const SCHLIESST = "#undo,#restart,#wiederBtn,#melden,#menulevel button,#kweiter,#fweiter,#demo,#bprintbtn,#dienstBtn";
let wieder = null;
function menue() {
  const b = $("menueBtn"),
    m = $("menue"),
    setze = an => {
      m.hidden = !an;
      b.setAttribute("aria-expanded", String(an));
      if (!an) return;
      $("wiederBtn").hidden = !wieder;
      $("wiederBtn").disabled = !wieder || !wieder.kann();
    };
  wieder = null;
  b.onclick = () => setze(m.hidden);
  $("wiederBtn").onclick = () => wieder && wieder.los();
  m.addEventListener("click", e => {
    if (e.target.closest(SCHLIESST)) setze(false);
  });
  document.addEventListener("pointerdown", e => {
    if (!m.hidden && b.isConnected && !e.target.closest("#menue,#menueBtn")) setze(false);
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !m.hidden) setze(false);
  });
}
/* «▶ Wiederholung» im Menü: los() startet, kann() sagt, ob es schon etwas zu zeigen gibt */
export const wiederholungImMenue = (los, kann) => (wieder = { los, kann });
/* Grossbild (Rückmeldung 11.12.2026): Draufsicht oder Cockpit füllen den Bildschirm, auch am Computer und Tablet.
   Kopfzeile, Geschichte, Fahrplan und Personenkarten treten zurück; die Uhr, die Meldung und die Steuerleiste
   mit «Los!» bzw. «Bereit?» bleiben sichtbar. Wo der Browser es kann, geht zusätzlich das echte Vollbild an (Esc beendet beides). */
function grossbildKnopf() {
  const tb = $("toolbar");
  if (!tb) return;
  const b = h("button", { type: "button", id: "grossbild", class: "grossbild", "aria-pressed": "false", title: "Karte gross", "aria-label": "Vollbild" });
  b.innerHTML = `⛶<span class="lb"> Vollbild</span>`;
  tb.insertBefore(b, $("menueBtn"));
  let durchVoll = false;
  const masse = () => {
    if (!document.body.classList.contains("grossbild")) return;
    const ziel = [$("mapbox"), document.querySelector("#ck .ckview")].find(e => e && e.offsetParent),
      top = ziel ? ziel.getBoundingClientRect().top + scrollY : 120,
      d = $("dock"),
      unten = d && !d.hidden && getComputedStyle(d).display !== "none" ? d.offsetHeight + 8 : 0 /* fest unten: offsetParent ist null */,
      rest = Math.round(top + unten + 10);
    document.body.style.setProperty("--gb-rest", rest + "px");
  };
  const setze = an => {
    document.body.classList.toggle("grossbild", an);
    b.setAttribute("aria-pressed", String(an));
    b.title = an ? "Grossbild beenden" : "Karte gross";
    if (an && vollKann() && !vollIst()) {
      durchVoll = true;
      vollEin();
    } else if (!an && durchVoll && vollIst()) vollAus();
    if (!an) durchVoll = false;
    scrollTo(0, 0);
    requestAnimationFrame(() => {
      masse();
      dispatchEvent(new Event("resize"));
      dispatchEvent(new Event("av-grossbild"));
    });
  };
  b.onclick = () => setze(!document.body.classList.contains("grossbild"));
  ["fullscreenchange", "webkitfullscreenchange"].forEach(ev =>
    document.addEventListener(ev, () => {
      if (!vollIst() && durchVoll && document.body.classList.contains("grossbild")) setze(false);
      else requestAnimationFrame(masse);
    })
  );
  addEventListener("resize", () => requestAnimationFrame(masse));
  /* Sicht gewechselt (Oben/3D/Cockpit): neu messen */
  try {
    new MutationObserver(() => requestAnimationFrame(masse)).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  } catch (e) {
    /* alt */
  }
  addEventListener("keydown", e => {
    if (e.key === "Escape" && document.body.classList.contains("grossbild") && !vollIst()) setze(false);
  });
}
/* Steuerleiste unten: immer erreichbar, ohne Scrollen. Spiegelt die Knöpfe der Personenkarten.
   Fahrzeug wählen: Chip antippen oder Fahrzeug auf der Karte antippen. */
function dock() {
  let sel = 0;
  /* Weggefahrene Fahrzeuge (aus der Karte hinaus) sind weg: keine Karte, kein Chip, nicht mehr steuerbar */
  const cards = () =>
    [...document.querySelectorAll("#players .card")].filter(
      c => !c.classList.contains("weg") && (!document.body.classList.contains("net-player") || c.classList.contains("mine"))
    );
  const idx = c => +c.id.replace("card", "");
  function refresh() {
    const cs = cards(),
      box = $("dchips");
    if (!box) return;
    if (!cs.length) {
      $("dock").hidden = !document.getElementById("go");
      box.innerHTML = "";
    }
    if (cs.length && !cs.some(c => idx(c) === sel)) sel = idx(cs[0]);
    const sig = cs.map(c => c.id + (c.querySelector(".who") || {}).textContent + (c.classList.contains("done") ? "d" : "")).join(",");
    if (box.dataset.sig !== sig) {
      box.dataset.sig = sig;
      box.innerHTML = "";
      cs.forEach(c => {
        const i = idx(c),
          b = h("button", { type: "button", class: "dchip", "data-i": i });
        b.style.setProperty("--pc", c.style.getPropertyValue("--pc"));
        b.innerHTML = `<span class="chip"></span>${esc(c.querySelector(".who").textContent)}`;
        b.onclick = () => {
          sel = i;
          refresh();
        };
        box.appendChild(b);
      });
    }
    box.querySelectorAll(".dchip").forEach(b => {
      const i = +b.dataset.i;
      b.setAttribute("aria-pressed", i === sel);
      const c = $("card" + i);
      b.classList.toggle("done", !!c && c.classList.contains("done"));
      const k = $("kmh" + i);
      b.dataset.kmh = k ? k.textContent : "";
      /* Rollenkarte (Stellwerk, Tower …): Symbol statt Tempo */
      b.querySelector(".chip").textContent = k ? (k.textContent !== "0" ? k.textContent : "") : (c && c.dataset.rolle && c.querySelector(".chead .chip").textContent) || "";
    });
    const c = $("card" + sel),
      on = !!c && cs.includes(c),
      rolle = on && !!c.dataset.rolle;
    ["dminus", "dplus"].forEach(id => ($(id).hidden = rolle));
    document.querySelector("#dock .dkmh").hidden = rolle;
    ["dminus", "dplus"].forEach((id, k) => {
      const o = $((k ? "plus" : "minus") + sel);
      $(id).disabled = !on || !o || o.disabled;
    });
    $("dkmh").textContent = on && $("kmh" + sel) ? $("kmh" + sel).textContent : "–";
    const dl = $("dlanes");
    dl.innerHTML = "";
    if (on)
      [...["lanes", "anl"].flatMap(k => ($(k + sel) ? [...$(k + sel).querySelectorAll("button")] : []))].forEach(o => {
        if (o.hidden) return;
        const b = h("button", { type: "button", class: o.className });
        b.textContent = o.textContent;
        b.disabled = o.disabled;
        if (o.title) b.title = o.title;
        b.onclick = () => o.click();
        dl.appendChild(b);
      });
    $("dnote").textContent = on && $("note" + sel) ? $("note" + sel).textContent : "";
    const wo = $("wo" + sel),
      au = $("auf" + sel),
      da = $("daufg");
    $("dwo").hidden = !(on && wo);
    if (da) {
      da.hidden = !(on && au);
      if (on && au && da.innerHTML !== au.innerHTML) da.innerHTML = au.innerHTML;
      if (on && au) {
        da.className = au.className;
        da.style.setProperty("--pc", c.style.getPropertyValue("--pc"));
      }
    }
    document.querySelectorAll(".hit[data-i]").forEach(r => r.classList.toggle("selhit", +r.dataset.i === sel));
  }
  $("dwo").onclick = () => {
    const o = $("wo" + sel);
    if (o) o.click();
  };
  $("dminus").onclick = () => {
    const o = $("minus" + sel);
    if (o) o.click();
  };
  $("dplus").onclick = () => {
    const o = $("plus" + sel);
    if (o) o.click();
  };
  document.addEventListener(
    "pointerdown",
    e => {
      const r = e.target.closest && e.target.closest(".hit[data-i]");
      if (r) {
        sel = +r.dataset.i;
        requestAnimationFrame(() => {
          refresh();
          /* auf der Karte angetippt: den Knopf unten in der Leiste sichtbar machen (viele Fahrzeuge, schmale Leiste) */
          const b = document.querySelector(`#dchips .dchip[data-i="${sel}"]`);
          if (b) b.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
        });
      }
    },
    true
  );
  new MutationObserver(() => {
    clearTimeout(refresh.t);
    refresh.t = setTimeout(refresh, 30);
  }).observe($("players"), {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["disabled", "class"]
  });
  setTimeout(refresh, 50);
}
/* Touch: Ziehen der Fahrzeuge darf die Seite nicht verschieben */
document.addEventListener(
  "touchstart",
  e => {
    if (e.target.closest && e.target.closest(".hit,.bauhit,.pichit")) e.preventDefault();
  },
  { passive: false }
);
document.addEventListener(
  "pointerdown",
  e => {
    if (e.target.closest && e.target.closest(".hit,.bauhit,.pichit")) document.body.classList.add("dragging");
  },
  true
);
["pointerup", "pointercancel"].forEach(t => document.addEventListener(t, () => document.body.classList.remove("dragging"), true));
document.addEventListener(
  "touchmove",
  e => {
    if (document.body.classList.contains("dragging")) e.preventDefault();
  },
  { passive: false }
);
/* Knopf «Karten» und die Einträge dazu im Menü. Das Klappmenü bleibt versteckt (Tastatur, Tests, main.js).
   actions: [["✎ Bauen", fn, "bauBtn"], …] kommen ins Menü. karten(): öffnet den Dialog mit den Haupt- und den eigenen Karten (levelcards.js) */
export function levelSelect(cur, items, onPick, actions, karten) {
  const it = items.find(x => x.i === cur) || items[cur];
  SPUR.level(cur, it ? String(it.name || "").replace(/\s*★+$/, "") : "");
  const nav = $("levels"),
    ml = $("menulevel");
  nav.innerHTML = "";
  ml.innerHTML = "";
  const s = h("select", { id: "lvsel", "aria-label": "Level wählen", hidden: "" });
  const ST = ["leicht", "mittel", "schwer", "sehr schwer"],
    cap = t => t[0].toUpperCase() + t.slice(1);
  const kaps = [...new Set(items.filter(x => !x.own && x.kap).map(x => x.kap))],
    base = items.filter(x => !x.own && !x.kap && !x.grp);
  const groups = (
    base.some(x => x.stufe)
      ? ST.map(st => [cap(st), base.filter(x => (x.stufe || "mittel") === st)]).concat([
          ["Weitere", base.filter(x => x.stufe && !ST.includes(x.stufe))]
        ])
      : [["Levels", base]]
  ).concat([["Meine", items.filter(x => x.own)]]);
  kaps.reverse().forEach(k => groups.unshift([k, items.filter(x => !x.own && x.kap === k), 1]));
  /* zusätzliche Gruppen (z.B. «Hinüber») kommen nach den normalen Levels, vor «Eigene» */
  [...new Set(items.filter(x => !x.own && x.grp).map(x => x.grp))].forEach(g =>
    groups.splice(groups.length - 1, 0, [g, items.filter(x => !x.own && x.grp === g)])
  );
  groups.forEach(([lab, list, kap]) => {
    if (!list.length) return;
    const g = h("optgroup", { label: lab });
    list.forEach(x => {
      const o = h("option", { value: x.i });
      o.textContent = x.own ? "✎ " + x.name : kap ? x.name.replace(/^(.*?) (\d+): /, "$2 · ") : x.i + 1 + " · " + x.name;
      g.appendChild(o);
    });
    s.appendChild(g);
  });
  s.value = String(cur);
  s.onchange = () => onPick(+s.value);
  nav.appendChild(s);
  const kb = h("button", { type: "button", id: "kartenBtn", title: "Karte wählen" });
  kb.innerHTML = `<span class="ic">🗂</span> Karten`;
  kb.onclick = karten;
  nav.appendChild(kb);
  (actions || []).forEach(([t, fn, id]) => {
    const b = h("button", { type: "button", "aria-label": t.replace(/^\S+\s/, ""), title: t.replace(/^\S+\s/, "") });
    if (id) b.id = id;
    const m = t.match(/^(\S+)\s(.+)$/);
    if (m) {
      b.append(m[1]);
      const l = h("span", { class: "lb" });
      l.textContent = " " + m[2];
      b.appendChild(l);
    } else b.textContent = t;
    b.onclick = fn;
    ml.appendChild(b);
  });
}
export function say(t, kind, btns) {
  SPUR.sag(t, kind);
  const m = $("msg");
  m.className = "msg box" + (kind ? " " + kind : "");
  m.innerHTML = "";
  const p = document.createElement("span");
  p.textContent = t;
  m.appendChild(p);
  (btns || []).forEach(([label, fn]) => {
    const b = h("button", { type: "button", class: "small" });
    b.textContent = label;
    b.onclick = fn;
    m.appendChild(b);
  });
  m.hidden = !t && !(btns && btns.length);
}
/* Schmaler Bildschirm (Handy hochkant): lange Texte zugeklappt, damit die Karte zu sehen ist */
export const SCHMAL = typeof matchMedia === "function" && matchMedia("(max-width: 700px)").matches;
/* Geschichte beim Laden eines Levels: auf dem Handy nur der erste Satz, der Rest mit «Mehr» */
export function sagGeschichte(sag, t) {
  const kurz = t && SCHMAL && t.length > 100 && (/^.{12,}?[.!?](?=\s)/.exec(t) || [])[0];
  if (kurz && kurz.length < t.length) sag(kurz, "", [["Mehr", () => sag(t)]]);
  else sag(t);
}
/* Mini-Fahrzeug fürs Kärtchen */
export function miniVehicle(key, Lmm, Wmm, col, line) {
  const s = sel("svg", {
    viewBox: `${-Lmm / 2 - 4} ${-Wmm / 2 - 5} ${Lmm + 8} ${Wmm + 10}`,
    width: Math.min(110, (Lmm + 8) * 1.3),
    height: ((Wmm + 10) * Math.min(110, (Lmm + 8) * 1.3)) / (Lmm + 8),
    "aria-hidden": "true"
  });
  pen(s);
  vehicleTop(s, key, Lmm, Wmm, col, { line });
  return s;
}
export function playerCard(box, i, v, col, extraBtns) {
  const c = h("div", { class: "card", id: "card" + i });
  c.style.setProperty("--pc", col);
  c.innerHTML = `<div class="chead"><span class="chip"></span><div class="cname"><b class="who" title="${esc(v.intent || "")}">${esc(v.person)}</b><span class="what">${esc(v.label)}</span></div><span class="mini" id="mini${i}"></span><button type="button" class="chatbtn small" id="chat${i}" aria-label="Sprechblase schicken">💬</button></div>
    <p class="route"><span>${esc(rtext(v))}</span><span class="due" id="due${i}"></span></p>
    <div class="srow"><div class="speed"><button class="pm" id="minus${i}" type="button" aria-label="langsamer">−</button>
      <div class="sv"><b id="kmh${i}">0</b><span>km/h</span><div class="pips" id="pips${i}"></div></div>
      <button class="pm" id="plus${i}" type="button" aria-label="schneller">+</button></div>
    <div class="lanes" id="lanes${i}">${extraBtns || ""}</div></div>
    <p class="cnote" id="note${i}"></p>`;
  box.appendChild(c);
  return c;
}
/* Töne */
let ac = null;
export const sound = { on: true };
export function uiAudio() {
  if (!ac) {
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {}
  }
  return ac;
}
function tone(fs, type, dur, vol) {
  const a = uiAudio();
  if (!a || !sound.on) return;
  const t = a.currentTime;
  fs.forEach(([f, f2, d]) => {
    const o = a.createOscillator(),
      g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t + d);
    if (f2) o.frequency.linearRampToValueAtTime(f2, t + d + dur);
    g.gain.setValueAtTime(0, t + d);
    g.gain.linearRampToValueAtTime(vol, t + d + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + d + dur);
    o.connect(g).connect(a.destination);
    o.start(t + d);
    o.stop(t + d + dur + 0.05);
  });
}
export const honk = () =>
  tone(
    [
      [392, 0, 0],
      [494, 0, 0],
      [392, 0, 0.28],
      [494, 0, 0.28]
    ],
    "square",
    0.22,
    0.05
  );
export const ding = () =>
  tone(
    [
      [880, 0, 0],
      [1320, 0, 0.12]
    ],
    "sine",
    0.35,
    0.12
  );
export const brum = () => tone([[90, 140, 0]], "sawtooth", 0.35, 0.025);
export const fanfare = () =>
  tone(
    [
      [523, 0, 0],
      [659, 0, 0.13],
      [784, 0, 0.26],
      [1047, 0, 0.42]
    ],
    "triangle",
    0.34,
    0.1
  );
export const bimmel = () =>
  tone(
    [
      [1250, 0, 0],
      [1250, 0, 0.28],
      [1250, 0, 0.56]
    ],
    "triangle",
    0.18,
    0.05
  );
export const uff = () =>
  tone(
    [
      [900, 380, 0],
      [760, 320, 0.16]
    ],
    "sine",
    0.22,
    0.07
  );
export const tick = () =>
  tone(
    [
      [1050, 0, 0],
      [780, 0, 0.22],
      [1050, 0, 0.44]
    ],
    "square",
    0.07,
    0.035
  );
export const pcol = i => PCOL[i % PCOL.length];
export const rtext = v => (v.from && v.to ? `${v.from} → ${v.to}` : v.from ? `ab ${v.from}` : v.to ? `nach ${v.to}` : "fährt durch");

/* Zoomen ohne Springen: Der gedrückte Knopf bleibt an der gleichen Stelle auf dem Bildschirm, die Mitte des Kartenausschnitts bleibt die Mitte. */
export function zoomKeep(btn, wrap, apply) {
  const t0 = btn ? btn.getBoundingClientRect().top : 0;
  const w = wrap,
    cx = w ? (w.scrollLeft + w.clientWidth / 2) / Math.max(1, w.scrollWidth) : 0,
    cy = w ? (w.scrollTop + w.clientHeight / 2) / Math.max(1, w.scrollHeight) : 0;
  apply();
  if (w) {
    w.scrollLeft = cx * w.scrollWidth - w.clientWidth / 2;
    w.scrollTop = cy * w.scrollHeight - w.clientHeight / 2;
  }
  if (btn) {
    const d = btn.getBoundingClientRect().top - t0;
    if (Math.abs(d) > 1) window.scrollBy(0, d);
  }
}
