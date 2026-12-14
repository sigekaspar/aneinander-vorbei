/* Aneinander vorbei · Bauen auf der Karte: Die Kachelwelt (Schritt 4)
   Pinsel direkt auf der Karte, eingescannte Zeichnungen, gemeinsam bauen (baunet.js). */
import { tapGate } from "./tapgate.js";
import { runCheck, checkedOk, autoCheck, stopAutoCheck, showPruefen } from "./pruefen-ui.js";
import { kachelName } from "./engine/welt.js";
import {
  createBauNet,
  bauBar,
  pop,
  closePop,
  PART_COL,
  PART_N,
  svgEl as el,
  picLines,
  drawPics as drawPicsG,
  newPicId,
  askNew,
  goMenu,
  devLib,
  devLibAdd,
  libUrls
} from "./baunet.js";

const ORTE = [
  "Zuhause",
  "Grosi",
  "Bahnhof",
  "Lädeli",
  "Schulhaus",
  "Sportplatz",
  "Baustelle",
  "Kiesgrube",
  "Spital",
  "Post",
  "Bäckerei",
  "Park",
  "Pizzeria",
  "Kirche",
  "Turnhalle",
  "Kiosk"
];
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const store = {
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
export { picLines };
export const drawPics = (svg, W, T, before) => drawPicsG(svg, W.pics, W.bilder, T, T * 0.9, before);

export function attachWeltBau(B, OPTS) {
  const group = OPTS && OPTS.bauen;
  let selTile = null,
    on = false,
    brush = store.get("bauw-brush", "road"),
    kind = store.get("bau-kind", "hauptstrasse"),
    curPic = null,
    painting = false,
    painted = false,
    lastTile = "",
    dragPic = null;
  const NET = group
    ? createBauNet(
        {
          getText: () => B.getText(B.lvl()),
          useText: (t, slot) => {
            if (slot < 0 || !B.isCustom(slot)) {
              const s = +store.get("bauw-slot", "-1");
              slot = s >= 0 && B.isCustom(s) ? s : B.addCustom(t);
              store.set("bauw-slot", String(slot));
              if (B.markCopy) B.markCopy(slot);
            }
            if (B.getText(slot) !== t) {
              B.setText(slot, t);
              B.load(slot, B.lvl() === slot);
            } else if (B.lvl() !== slot) B.load(slot);
            return slot;
          },
          diff,
          apply: applyPatch,
          redraw: () => overlay(),
          say: B.say,
          ensureOwn: () => {
            if (!B.isCustom(B.lvl())) B.copy();
          },
          addOwn: t => B.addCustom(t),
          load: i => B.load(i),
          templates: () => B.templates(),
          textOf: i => B.getText(i),
          emptyText: () => B.emptyText()
        },
        B.AUF
          ? { group: "bauena", path: "/bauen-auftrag", kind: "auftrag", kindName: "Aufträge", label: "Welt" }
          : { group: "bauen", path: "/bauen", kind: "welt", kindName: "Kachelwelt", label: "Welt" }
      )
    : null;
  if (NET) NET.busy = () => painting || !!dragPic;
  const member = NET && NET.role === "member";
  document.body.classList.toggle("bau-member", !!member);

  /* ---------- Bauleiste ---------- */
  /* Pinsel je Stufe: 1 Fläche, 2 Strassen, 3 Fahrzeuge und Orte, 4 Schilder und Zeiten */
  /* Pinsel als Bildknöpfe; drei Stufen: 1 Landschaft und Strassen, 2 Orte und Fahrzeuge, 3 Feinheiten */
  const BRS = {
    1: [
      ["road", "🛣 Strasse"],
      ["stempel", "🧩 Stempel"],
      ["wasser", "🌊 Wasser"],
      ["wald", "🌲 Wald"],
      ["park", "🌳 Park"],
      ["berg", "⛰ Berg"],
      ["stadt", "🏘 Stadt"],
      ["parkplatz", "🅿 Parkplatz"],
      ["busbahnhof", "🚌 Busbahnhof"],
      ["gleis", "🛤 Gleis"],
      ["bild", "✏ Zeichnung"]
    ],
    2: B.AUF
      ? [
          ["ort", "🏠 Ort"],
          ["auftrag", "📋 Aufträge"]
        ]
      : [
          ["ort", "🏠 Ort"],
          ["fahrzeug", "🚗 Fahrzeug"]
        ],
    3: [["kind", "🖌 Strassenart"]]
  };
  const BR = () => BRS[B.step ? B.step() : 1] || BRS[1];
  const fixBrush = () => {
    const l = BR();
    if (
      brush !== "select" &&
      brush !== "erase" &&
      brush !== "hbild" &&
      !(brush === "fahrzeug" && pendLook) &&
      !l.some(([k]) => k === brush)
    )
      brush = l[0][0];
  };
  const HINT = {
    select: "Kachel auf der Karte antippen. Die Einstellungen erscheinen gleich bei der Kachel.",
    road: "Über die Kacheln streichen, wo Strassen sein sollen. Kurven und Kreuzungen entstehen von selbst. Die Strassenart wählst du in Stufe 2.",
    kind: "Art wählen, dann über Strassen streichen.",
    gleis: "Gleis ziehen. Über einer geraden Strasse entsteht ein Bahnübergang.",
    wasser: "Über die Kacheln streichen.",
    park: "Über die Kacheln streichen.",
    wald: "Über die Kacheln streichen.",
    berg: "Über die Kacheln streichen. Berg und Tunnel verdecken im Mehrspiel die Sicht.",
    stadt: "Über die Kacheln streichen: Häuser dicht an dicht, nicht befahrbar.",
    parkplatz: "Neben eine Strasse setzen. Dann einen Ort auf die Strasse daneben (Seite zum Parkplatz): Wer dort ankommt, parkiert.",
    busbahnhof:
      "Zwei Kacheln nebeneinander, entlang einer Strasse. Busse und Gelenkbusse mit Ziel «Busbahnhof» fahren hinein und stehen an einer Kante.",
    ort: "Auf eine Strasse tippen, auf der Seite, wo das Haus stehen soll.",
    fahrzeug: "Art wählen, in die Karte tippen: Es startet beim nächsten Ort. Antippen = ändern, ziehen = verschieben.",
    bild: "Zeichnung wählen, dann auf die Karte tippen. Gesetzte Zeichnungen ziehen; antippen zum Vergrössern oder Löschen.",
    erase:
      "Antippen, was weg soll: zuerst Fahrzeug, Ort, Hindernis oder Zeichnung, sonst die ganze Kachel. Halten und ziehen radiert mehrere Kacheln."
  };
  let vkind = "auto",
    skind = store.get("bau-stempel", "bahnhof"),
    pendLook = null,
    pendHind = null;
  const bar = bauBar({
    tap: "select",
    erase: "erase",
    brushes: () => (fixBrush(), BR()),
    kinds: {
      kind: B.streets(),
      fahrzeug: B.vehTypes(),
      stempel: [
        ["bahnhof", "🚉 Bahnhof (Gleis von Rand zu Rand)"],
        ["fluss", "🌉 Fluss mit Brücken"],
        ["bushalt", "🚏 Bushaltestelle mit Busspur"]
      ]
    },
    steps: () => B.steps,
    step: () => B.step(),
    setStep: n => {
      B.setStep(n);
      brush = ((BRS[n] || BRS[1])[0] || ["select"])[0];
      store.set("bauw-brush", brush);
      overlay();
    },
    brush: () => brush,
    kind: b => (b === "fahrzeug" ? vkind : b === "stempel" ? skind : kind),
    setBrush: b => {
      if (b === "auftrag") {
        /* Aufträge: Liste im Baukasten öffnen */ const ed = document.getElementById("ed"),
          jb = document.getElementById("bJobsBox");
        if (ed) ed.open = true;
        if (jb) setTimeout(() => jb.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
        return;
      }
      brush = b;
      store.set("bauw-brush", b);
      overlay();
    },
    setKind: (b, k) => {
      if (b === "fahrzeug") {
        vkind = k;
        return;
      }
      if (b === "stempel") {
        skind = k;
        store.set("bau-stempel", k);
        return;
      }
      kind = k;
      store.set("bau-kind", k);
    },
    hint: b => HINT[b],
    lib: () => libUrls(B.M()),
    cur: () => curPic,
    setCur: id => {
      curPic = id;
    },
    done: () => setOn(false),
    showList: (list, a) => showPruefen(list, a),
    check: (btn, quick) => runCheck("welt", B.getText(B.lvl()), btn, quick, B.say, () => bar.check()),
    panel: () => B.openPanel(),
    checklist: () => (B.checklist ? B.checklist().concat([["geprüft", checkedOk("welt", B.getText(B.lvl()))]]) : null),
    scanOpts: () => {
      const M = B.M() || {};
      return {
        roles: true,
        vehTypes: B.vehTypes().filter(([k]) => k !== "zug"),
        vehicles: (M.vehicles || []).map((v, i) => [i, `${v.person} (${(B.vehTypes().find(t => t[0] === v.key) || [, v.key])[1]})`]),
        places: (M.places || []).map(p => p.name)
      };
    },
    scanned: r => {
      const M = B.M();
      if (!M) return;
      M.bilder = M.bilder || {};
      const id = newPicId();
      M.bilder[id] = r.url;
      M._names = M._names || {};
      M._names[id] = r.name;
      devLibAdd(id, r.url, r.name);
      if (r.role === "fahrzeug") {
        M.looks = M.looks || {};
        if (r.target >= 0 && M.vehicles[r.target]) {
          M.looks[M.vehicles[r.target].person] = { id, deg: r.front };
          B.commit(true);
          B.say(
            `${M.vehicles[r.target].person} fährt jetzt mit deinem Bild. Grösse und Tempo bleiben wie beim ${(B.vehTypes().find(t => t[0] === M.vehicles[r.target].key) || [, ""])[1]}.`,
            "good"
          );
        } else {
          B.commit(true);
          pendLook = { id, deg: r.front };
          vkind = r.veh || "auto";
          if (B.setStep) B.setStep(2);
          brush = "fahrzeug";
          B.say("Jetzt auf die Strasse tippen, wo dein Fahrzeug starten soll.", "good");
        }
      } else if (r.role === "ort") {
        M.ortLooks = M.ortLooks || {};
        M.ortLooks[r.place] = id;
        B.commit(true);
        B.say(`${r.place} hat jetzt dein Bild als Haus.`, "good");
      } else if (r.role === "hindernis") {
        B.commit(true);
        pendHind = id;
        brush = "hbild";
        B.say("Jetzt auf die Strasse tippen, wo das Hindernis stehen soll.", "good");
      } else {
        curPic = id;
        B.commit(true);
        B.say("Eingescannt. Jetzt auf die Karte tippen, wo es hin soll.", "good");
      }
      bar.draw();
    }
  });
  function setOn(v, keep) {
    if (v && !on && !NET && !(keep && B.isCustom(B.lvl()))) {
      /* neue Welt: zuerst Name und Vorlage */
      askNew({ what: "Welt", templates: B.templates() }, ({ name, tpl }) => {
        B.newNamed(name, tpl);
        if (B.setStep) B.setStep(tpl == null ? 1 : 2);
        kind = "hauptstrasse";
        store.set("bau-kind", kind); /* neue Welt: breiteste Strasse vorgewählt */
        B.say(
          tpl == null
            ? `«${name}» ist angelegt. Stufe 1: Male zuerst die Strassen und die Landschaft.`
            : `«${name}» ist eine Kopie der Vorlage. Bau sie um.`,
          "good"
        );
        setOn(true, true);
      });
      return;
    }
    if (v && !on && NET && !(keep && B.isCustom(B.lvl()))) {
      kind = "hauptstrasse";
      store.set("bau-kind", kind);
      B.newEmpty();
      if (B.setStep) B.setStep(1);
      B.say("Du beginnst mit einer leeren Welt. Stufe 1: Male zuerst die Strassen und die Landschaft.", "good");
    }
    if (!v && on) {
      stopAutoCheck();
      bar.auto(null);
    }
    if (!v && on && !NET) {
      on = false;
      document.body.classList.remove("bauen");
      closePop();
      goMenu();
      return;
    }
    on = v;
    document.body.classList.toggle("bauen", on);
    bar.el.hidden = !on;
    if (on) autoCheck("welt", B.getText(B.lvl()), r => bar.auto(r));
    B.setPressed(on);
    if (on) bar.draw();
    else {
      closePop();
      closeInsp(true);
    }
    overlay();
  }

  /* Einstellungen einer Kachel in einem kleinen Fenster gleich bei der Kachel (statt unten unter der Karte) */
  let ipHome = null;
  function inspPop(e, x, y) {
    const ins = document.getElementById("bInsp");
    if (!ins) return;
    closeInsp(true);
    ipHome = { parent: ins.parentNode, next: ins.nextSibling };
    const d = document.createElement("div");
    d.id = "inspop";
    d.className = "box inspop";
    d.setAttribute("role", "dialog");
    d.setAttribute("aria-label", "Kachel " + kachelName(x, y));
    d.innerHTML = `<button type="button" class="small ipx" aria-label="Schliessen">✕</button>`;
    d.appendChild(ins);
    document.body.appendChild(d);
    const W = d.offsetWidth,
      H = d.offsetHeight,
      px = e.clientX || innerWidth / 2,
      py = e.clientY || innerHeight / 2;
    d.style.left = Math.max(6, Math.min(innerWidth - W - 6, px + 16)) + "px";
    d.style.top = Math.max(6, Math.min(innerHeight - H - 6, py - 30)) + "px";
    d.querySelector(".ipx").onclick = () => closeInsp();
  }
  function closeInsp(keepSel) {
    const d = document.getElementById("inspop"),
      ins = document.getElementById("bInsp");
    if (d && ins && ipHome) {
      ipHome.parent.insertBefore(ins, ipHome.next);
    }
    if (d) d.remove();
    ipHome = null;
    if (!keepSel && B.deselect) B.deselect();
  }

  /* ---------- Überlagerung ---------- */
  let gO = null;
  const partRect = (p, M) => {
    const c = M.cols,
      r = M.rows,
      n = NET ? NET.split : 1;
    if (p < 0 || n < 2) return [0, 0, c, r];
    if (n === 4) {
      const hx = Math.ceil(c / 2),
        hy = Math.ceil(r / 2);
      return [
        [0, 0, hx, hy],
        [hx, 0, c, hy],
        [0, hy, hx, r],
        [hx, hy, c, r]
      ][p];
    }
    const w = c / n;
    return [Math.round(p * w), 0, Math.round((p + 1) * w), r];
  };
  const inPart = (x, y, p, M) => {
    const [a, b, c, d] = partRect(p, M);
    return x >= a && x < c && y >= b && y < d;
  };
  const mayEdit = (x, y) => !member || NET.split < 2 || (NET.myPart >= 0 && inPart(x, y, NET.myPart, B.M()));
  function overlay() {
    const svg = B.svg();
    if (gO && gO.parentNode) gO.remove();
    gO = null;
    const W = B.W();
    if (!svg || !W) return;
    const T = B.T,
      g = (gO = el("g", { class: "bauov" }, svg));
    if (NET && NET.on && NET.split > 1)
      for (let p = 0; p < NET.split; p++) {
        const [a, b, c, d] = partRect(p, W),
          mine = !member || p === NET.myPart;
        el(
          "rect",
          {
            x: a * T + 1,
            y: b * T + 1,
            width: (c - a) * T - 2,
            height: (d - b) * T - 2,
            fill: mine ? "none" : "rgba(120,120,120,.28)",
            stroke: PART_COL[p],
            "stroke-width": 3,
            "stroke-dasharray": "10 6",
            "pointer-events": "none"
          },
          g
        );
        const t = el(
          "text",
          {
            x: a * T + 8,
            y: b * T + 22,
            "font-size": 18,
            fill: PART_COL[p],
            "font-family": "Patrick Hand, cursive",
            "pointer-events": "none"
          },
          g
        );
        t.textContent = "Teil " + PART_N[p] + (!member ? " · " + NET.whoIn(p) : p === NET.myPart ? " · du" : "");
      }
    if (!on) return;
    for (let x = 0; x <= W.cols; x++)
      el(
        "line",
        {
          x1: x * T,
          y1: 0,
          x2: x * T,
          y2: W.rows * T,
          stroke: "#b9b9b9",
          "stroke-width": 0.8,
          "stroke-dasharray": "3 4",
          "pointer-events": "none"
        },
        g
      );
    for (let y = 0; y <= W.rows; y++)
      el(
        "line",
        {
          x1: 0,
          y1: y * T,
          x2: W.cols * T,
          y2: y * T,
          stroke: "#b9b9b9",
          "stroke-width": 0.8,
          "stroke-dasharray": "3 4",
          "pointer-events": "none"
        },
        g
      );
    /* Kachelnamen wie in Excel (A1, B3 …) */
    for (let x = 0; x < W.cols; x++)
      for (let y = 0; y < W.rows; y++) {
        const t = el(
          "text",
          {
            x: x * T + 5,
            y: y * T + 15,
            "font-size": 13,
            "font-weight": 700,
            fill: "#6d6d6d",
            stroke: "#fff",
            "stroke-width": 3,
            "paint-order": "stroke",
            "pointer-events": "none",
            class: "kname"
          },
          g
        );
        t.textContent = kachelName(x, y);
      }
    const hit = el("rect", { x: 0, y: 0, width: W.cols * T, height: W.rows * T, fill: "transparent", class: "bauhit" }, g);
    tapGate(hit, down, () => endStroke());
    hit.addEventListener("pointermove", move);
    /* Die Kachel, die man gerade bearbeitet, leuchtet auf */
    if (selTile && selTile[0] < W.cols && selTile[1] < W.rows) {
      const [sx, sy] = selTile;
      el(
        "rect",
        {
          x: sx * T + 2,
          y: sy * T + 2,
          width: T - 4,
          height: T - 4,
          fill: "rgba(255,210,58,.28)",
          stroke: "#e8414f",
          "stroke-width": 5,
          rx: 6,
          class: "selglow",
          "pointer-events": "none"
        },
        g
      );
    }
    (W.pics || []).forEach((p, i) => {
      const s = (p.s || 1) * T * 0.9,
        r = el(
          "rect",
          {
            x: p.x * T - s / 2,
            y: p.y * T - s / 2,
            width: s,
            height: s,
            fill: "transparent",
            stroke: brush === "bild" || brush === "select" || brush === "erase" ? "#1d1d1d" : "none",
            "stroke-dasharray": "4 3",
            class: "pichit"
          },
          g
        );
      tapGate(
        r,
        e => picDown(e, i),
        () => endStroke()
      );
    });
  }
  const pt = e => {
    const svg = B.svg(),
      P = svg.createSVGPoint();
    P.x = e.clientX;
    P.y = e.clientY;
    const q = P.matrixTransform(svg.getScreenCTM().inverse());
    return { x: q.x / B.T, y: q.y / B.T };
  };
  const otherPart = () => B.say("Hier baut eine andere Gruppe. Du baust im Teil " + PART_N[NET.myPart] + ".", "bad");
  function down(e) {
    const p = pt(e),
      x = Math.floor(p.x),
      y = Math.floor(p.y),
      M = B.M();
    if (!M || x < 0 || y < 0 || x >= M.cols || y >= M.rows) return;
    if (!mayEdit(x, y)) {
      otherPart();
      return;
    }
    e.preventDefault();
    /* Linie: «↝ + über Kachel» wartet auf eine angetippte Kachel */
    if (B.pick && B.pick(x, y)) return;
    if ((brush === "select" || brush === "ort" || brush === "fahrzeug") && B.vehAt) {
      const vi = B.vehAt(p.x * B.T, p.y * B.T);
      if (vi >= 0) {
        dragVeh = { i: vi, e, x0: p.x, y0: p.y, moved: false };
        return;
      }
    }
    if (brush === "select" || brush === "ort") {
      selTile = [x, y];
      overlay();
    }
    if (brush === "select") {
      B.select(x, y);
      inspPop(e, x, y);
      return;
    }
    if (brush === "ort") {
      ortAt(x, y, p, e);
      return;
    }
    if (brush === "fahrzeug") {
      const n0 = (M.vehicles || []).length;
      B.addVehAt(p.x * B.T, p.y * B.T, vkind, e);
      if (pendLook) {
        const M2 = B.M();
        if (M2 && M2.vehicles.length > n0) {
          const v = M2.vehicles[M2.vehicles.length - 1];
          M2.looks = M2.looks || {};
          M2.looks[v.person] = pendLook;
          pendLook = null;
          B.commit(true);
          B.say(`${v.person} fährt mit deinem Bild.`, "good");
        }
      }
      return;
    }
    if (brush === "hbild") {
      const t = M.tiles[x + "," + y];
      if (!t || t.type !== "strasse") {
        B.say("Das Hindernis kommt auf eine Strasse.", "bad");
        return;
      }
      M.blocks = M.blocks || [];
      M.blocks.push({ x, y, from: M.start, to: M.start + 240, side: null, art: "baustelle", need: null, bild: pendHind });
      pendHind = null;
      brush = "select";
      B.commit(true);
      B.say("Hindernis gesetzt. Es sperrt die Kachel den ganzen Tag. Im Baukasten bei der Kachel änderbar.", "good");
      bar.draw();
      return;
    }
    if (brush === "stempel") {
      B.stampAt(skind, x, y);
      return;
    }
    if (brush === "erase" && eraseTop(M, x, y, p)) return;
    if (brush === "bild") {
      if (!curPic) {
        B.say("Zuerst eine Zeichnung einscannen oder wählen.", "bad");
        return;
      }
      M.pics = M.pics || [];
      M.bilder = M.bilder || {};
      if (!M.bilder[curPic] && devLib()[curPic]) M.bilder[curPic] = devLib()[curPic].url;
      M.pics.push({ id: curPic, x: Math.round(p.x * 20) / 20, y: Math.round(p.y * 20) / 20, s: 1, name: (M._names || {})[curPic] || "" });
      B.commit(true);
      return;
    }
    B.setBrush(brush, kind);
    painting = true;
    painted = false;
    lastTile = "";
    try {
      e.target.setPointerCapture(e.pointerId);
    } catch (er) {}
    paintAt(x, y);
  }
  /* Radierer: zuerst das Oberste unter dem Finger (Fahrzeug, Ort, Hindernis), sonst die Kachel (auch streichen) */
  function eraseTop(M, x, y, p) {
    if (!B.AUF && B.vehAt) {
      const vi = B.vehAt(p.x * B.T, p.y * B.T);
      if (vi >= 0 && M.vehicles[vi]) {
        const v = M.vehicles.splice(vi, 1)[0];
        B.commit(true);
        B.say(`${v.person} (${(B.vehTypes().find(t => t[0] === v.key) || [, v.key])[1]}) ist weg.`, "good");
        return true;
      }
    }
    const fx = p.x - x - 0.5,
      fy = p.y - y - 0.5,
      side = Math.abs(fx) > Math.abs(fy) ? (fx > 0 ? "E" : "W") : fy > 0 ? "S" : "N",
      far = Math.max(Math.abs(fx), Math.abs(fy)) > 0.22;
    const t = M.tiles[x + "," + y],
      onRoad = t && t.type === "strasse";
    if (onRoad && far) {
      const o = (M.places || []).find(q => q.x === x && q.y === y && q.side === side);
      if (o) {
        M.places = M.places.filter(q => q !== o);
        B.commit(true);
        B.say(`Ort «${o.name}» ist weg.`, "good");
        return true;
      }
    }
    if (onRoad && (M.blocks || []).some(b => b.x === x && b.y === y)) {
      M.blocks = M.blocks.filter(b => !(b.x === x && b.y === y));
      B.commit(true);
      B.say("Hindernis ist weg.", "good");
      return true;
    }
    return false;
  }
  function move(e) {
    if (!painting) return;
    const p = pt(e),
      x = Math.floor(p.x),
      y = Math.floor(p.y),
      M = B.M();
    if (x < 0 || y < 0 || x >= M.cols || y >= M.rows || !mayEdit(x, y)) return;
    paintAt(x, y);
  }
  function paintAt(x, y) {
    const k = x + "," + y;
    if (k === lastTile) return;
    lastTile = k;
    B.paintCell(x, y);
    painted = true;
    if (gO)
      el(
        "rect",
        {
          x: x * B.T + 3,
          y: y * B.T + 3,
          width: B.T - 6,
          height: B.T - 6,
          fill: "rgba(255,210,58,.45)",
          stroke: "#1d1d1d",
          "stroke-width": 1.5,
          "pointer-events": "none"
        },
        gO
      );
  }
  const endStroke = () => {
    if (painting) {
      painting = false;
      if (painted) B.commit(true);
    }
    if (dragVeh) {
      const d = dragVeh;
      dragVeh = null;
      const g = B.svg().querySelector(".vehghost");
      if (g) g.remove();
      if (d.moved) B.moveVeh(d.i, d.px, d.py);
      else B.vehMenu(d.i, d.e);
    }
    if (dragPic) {
      const d = dragPic;
      dragPic = null;
      if (d.moved) B.commit(true);
      else picMenu(d.i, d.e);
    }
    if (NET) NET.flushPending();
  };
  ["pointerup", "pointercancel", "touchend", "touchcancel"].forEach(ev => document.addEventListener(ev, endStroke, true));
  let dragVeh = null;
  document.addEventListener("pointermove", e => {
    if (!dragVeh) return;
    const p = pt(e);
    if (Math.hypot(p.x - dragVeh.x0, p.y - dragVeh.y0) < 0.25 && !dragVeh.moved) return;
    dragVeh.moved = true;
    dragVeh.px = p.x * B.T;
    dragVeh.py = p.y * B.T;
    const svg = B.svg();
    let g = svg.querySelector(".vehghost");
    if (!g) {
      g = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      g.setAttribute("class", "vehghost");
      g.setAttribute("r", 22);
      g.setAttribute("fill", "rgba(232,65,79,.35)");
      g.setAttribute("stroke", "#e8414f");
      g.setAttribute("stroke-width", 3);
      g.setAttribute("pointer-events", "none");
      svg.appendChild(g);
    }
    g.setAttribute("cx", dragVeh.px);
    g.setAttribute("cy", dragVeh.py);
  });
  document.addEventListener(
    "pointermove",
    e => {
      if (!dragPic) return;
      const p = pt(e),
        M = B.M(),
        q = M.pics[dragPic.i];
      if (!q) return;
      const nx = Math.max(0, Math.min(M.cols, Math.round((p.x - dragPic.dx) * 20) / 20)),
        ny = Math.max(0, Math.min(M.rows, Math.round((p.y - dragPic.dy) * 20) / 20));
      if (!mayEdit(Math.floor(nx), Math.floor(ny))) return;
      if (Math.abs(nx - q.x) + Math.abs(ny - q.y) > 0.04) {
        dragPic.moved = true;
        q.x = nx;
        q.y = ny;
        const im = B.svg().querySelector(`image[data-pic="${dragPic.i}"]`);
        if (im) {
          const s = (q.s || 1) * B.T * 0.9;
          im.setAttribute("x", q.x * B.T - s / 2);
          im.setAttribute("y", q.y * B.T - s / 2);
        }
      }
    },
    true
  );
  function picDown(e, i) {
    if (!on) return;
    const M = B.M(),
      q = M.pics[i];
    if (!q) return;
    if (!mayEdit(Math.floor(q.x), Math.floor(q.y))) {
      otherPart();
      return;
    }
    if (brush === "erase") {
      e.preventDefault();
      e.stopPropagation();
      M.pics.splice(i, 1);
      B.commit(true);
      return;
    }
    if (brush !== "bild" && brush !== "select") {
      down(e);
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    const p = pt(e);
    dragPic = { i, dx: p.x - q.x, dy: p.y - q.y, moved: false, e: { clientX: e.clientX, clientY: e.clientY } };
  }
  function picMenu(i, e) {
    const M = B.M(),
      q = M.pics[i];
    if (!q) return;
    pop(
      e,
      `<div class="opts"><button type="button" data-a="+">Grösser</button><button type="button" data-a="-">Kleiner</button><button type="button" data-a="x">Löschen</button></div>`,
      d => {
        d.querySelectorAll("[data-a]").forEach(
          b =>
            (b.onclick = () => {
              const a = b.dataset.a;
              if (a === "x") M.pics.splice(i, 1);
              else q.s = Math.max(0.4, Math.min(3, (q.s || 1) * (a === "+" ? 1.25 : 0.8)));
              closePop();
              B.commit(true);
            })
        );
      }
    );
  }
  function ortAt(x, y, p, e) {
    const M = B.M(),
      t = M.tiles[x + "," + y];
    if (!t || t.type !== "strasse") {
      B.say("Ein Ort steht immer an einer Strasse. Tippe auf eine Strassenkachel.", "bad");
      return;
    }
    if (t.arms.length === 1) {
      B.say("Auf dem Wendeplatz darf kein Ort stehen. Setze ihn eine Kachel weiter vorne an die Strasse.", "bad");
      return;
    }
    const dx = p.x - x - 0.5,
      dy = p.y - y - 0.5,
      sides = [
        ["N", -dy],
        ["S", dy],
        ["E", dx],
        ["W", -dx]
      ]
        .filter(([d]) => !t.arms.includes(d))
        .sort((a, b) => b[1] - a[1]);
    const side = sides.length ? sides[0][0] : t.arms.includes("N") ? (dx > 0 ? "E" : "W") : dy > 0 ? "S" : "N";
    if (t.bay === side) {
      B.say("Dort ist die Ausweichstelle. Setze den Ort auf die andere Strassenseite.", "bad");
      return;
    }
    const halt = (M.halts || []).find(q => q.x === x && q.y === y);
    if (halt)
      B.say(
        `Achtung: Auf dieser Kachel ist die Haltestelle «${halt.name}». Der Ort darf nicht auf der Seite der Haltestelle stehen – «🔍 Prüfen» zeigt es.`,
        "warn"
      );
    const here = M.places.filter(q => q.x === x && q.y === y),
      used = new Set(M.places.map(q => q.name));
    pop(
      e,
      `<b>Ort ${side === "N" ? "oben" : side === "S" ? "unten" : side === "E" ? "rechts" : "links"} an der Strasse · Kachel ${kachelName(x, y)}</b>
      <div class="orte">${ORTE.filter(n => !used.has(n))
        .map(n => `<button type="button" class="small" data-o="${esc(n)}">${esc(n)}</button>`)
        .join("")}</div>
      <div class="frow"><input id="ortName" placeholder="anderer Name" maxlength="24"><button type="button" class="small" id="ortOk">Setzen</button></div>
      ${here.length ? `<p class="meta">Hier: ${here.map(q => `${esc(q.name)} <button type="button" class="small" data-del="${esc(q.name)}" aria-label="${esc(q.name)} entfernen">✕</button>`).join(" ")}</p>` : ""}`,
      d => {
        const put = n => {
          n = (n || "").trim();
          if (!n) return;
          if (M.places.some(q => q.name === n)) {
            B.say(`«${n}» gibt es schon.`, "bad");
            return;
          }
          M.places.push({ name: n, x, y, side });
          closePop();
          B.commit(true);
        };
        d.querySelectorAll("[data-o]").forEach(b => (b.onclick = () => put(b.dataset.o)));
        d.querySelector("#ortOk").onclick = () => put(d.querySelector("#ortName").value);
        d.querySelectorAll("[data-del]").forEach(
          b =>
            (b.onclick = () => {
              M.places = M.places.filter(q => q.name !== b.dataset.del);
              closePop();
              B.commit(true);
            })
        );
      }
    );
  }

  /* ---------- Gemeinsam bauen: Änderungen als Paket ---------- */
  const picKey = q => `${q.id}@${q.x}/${q.y}/${q.s || 1}`;
  function diff(a, b) {
    const A = B.model(a),
      Z = B.model(b);
    if (!A || !Z) return null;
    const P = { tiles: {}, places: {}, halts: {}, picsAdd: [], picsDel: [], bilder: {} };
    let n = 0;
    new Set([...Object.keys(A.tiles), ...Object.keys(Z.tiles)]).forEach(k => {
      if (JSON.stringify(A.tiles[k] || null) !== JSON.stringify(Z.tiles[k] || null)) {
        P.tiles[k] = Z.tiles[k] || null;
        n++;
      }
    });
    const byTile = l => {
      const o = {};
      l.forEach(q => {
        const k = q.x + "," + q.y;
        (o[k] = o[k] || []).push(q);
      });
      return o;
    };
    [
      ["places", A.places, Z.places],
      ["halts", A.halts, Z.halts]
    ].forEach(([nm, x, z]) => {
      const ka = byTile(x),
        kz = byTile(z);
      new Set([...Object.keys(ka), ...Object.keys(kz)]).forEach(k => {
        if (JSON.stringify(ka[k] || []) !== JSON.stringify(kz[k] || [])) {
          P[nm][k] = kz[k] || [];
          n++;
        }
      });
    });
    const pa = (A.pics || []).map(picKey),
      pz = (Z.pics || []).map(picKey);
    (Z.pics || []).forEach((q, i) => {
      if (!pa.includes(pz[i])) {
        P.picsAdd.push(q);
        n++;
        if (Z.bilder[q.id] && !(A.bilder || {})[q.id]) P.bilder[q.id] = Z.bilder[q.id];
      }
    });
    pa.forEach(k => {
      if (!pz.includes(k)) {
        P.picsDel.push(k);
        n++;
      }
    });
    /* Fahrzeuge: Mitbauende dürfen hinzufügen, ändern und löschen */
    const va = (A.vehicles || []).map(v => JSON.stringify(v)),
      vz = (Z.vehicles || []).map(v => JSON.stringify(v));
    P.vehAdd = vz.filter(k => !va.includes(k));
    P.vehDel = va.filter(k => !vz.includes(k));
    n += P.vehAdd.length + P.vehDel.length;
    return n ? P : null;
  }
  function applyPatch(m, p) {
    const M = B.M();
    if (!M) return false;
    const ok = (x, y) => x >= 0 && y >= 0 && x < M.cols && y < M.rows && (p < 0 || inPart(x, y, p, M)),
      touched = [];
    Object.entries(m.tiles || {}).forEach(([k, t]) => {
      const [x, y] = k.split(",").map(Number);
      if (!ok(x, y)) return;
      if (t) M.tiles[k] = t;
      else delete M.tiles[k];
      touched.push([x, y]);
    });
    Object.entries(m.places || {}).forEach(([k, list]) => {
      const [x, y] = k.split(",").map(Number);
      if (!ok(x, y)) return;
      M.places = M.places
        .filter(q => !(q.x === x && q.y === y))
        .concat(list.filter(q => !M.places.some(o => o.name === q.name && !(o.x === x && o.y === y))));
    });
    Object.entries(m.halts || {}).forEach(([k, list]) => {
      const [x, y] = k.split(",").map(Number);
      if (!ok(x, y)) return;
      M.halts = M.halts.filter(q => !(q.x === x && q.y === y)).concat(list);
    });
    M.bilder = M.bilder || {};
    Object.assign(M.bilder, m.bilder || {});
    M.pics = M.pics || [];
    (m.picsDel || []).forEach(k => {
      const i = M.pics.findIndex(q => picKey(q) === k);
      if (i >= 0 && ok(Math.floor(M.pics[i].x), Math.floor(M.pics[i].y))) M.pics.splice(i, 1);
    });
    (m.picsAdd || []).forEach(q => {
      if (ok(Math.floor(q.x), Math.floor(q.y)) && M.bilder[q.id]) M.pics.push(q);
    });
    M.vehicles = M.vehicles || [];
    (m.vehDel || []).forEach(k => {
      const i = M.vehicles.findIndex(v => JSON.stringify(v) === k);
      if (i >= 0) M.vehicles.splice(i, 1);
    });
    (m.vehAdd || []).forEach(k => {
      try {
        const v = JSON.parse(k);
        if (v && v.key) M.vehicles.push(v);
      } catch (e) {
        /* kaputt */
      }
    });
    /* Kein Nachbessern der Kacheln hier: Das Mitbau-Gerät hat schon verbunden. Sonst würde eine gedrehte Kurve wieder gerade. */
    B.commit(true);
    return true;
  }

  return {
    stepChanged() {
      closeInsp(true);
      selTile = null;
      brush = BR()[0][0];
      store.set("bauw-brush", brush);
      if (on) bar.draw();
      overlay();
    },
    afterMap() {
      overlay();
      if (on) bar.check();
    },
    onSetText(i, t) {
      if (NET && i === B.lvl()) NET.changed(t);
      if (on && i === B.lvl()) autoCheck("welt", t, r => bar.auto(r)); /* Prüfen läuft mit */
    },
    toggle() {
      setOn(!on);
    },
    edit() {
      setOn(true, true);
    },
    isOn: () => on,
    start() {
      if (NET) {
        if (NET.role === "host") {
          kind = "hauptstrasse";
          store.set("bau-kind", kind);
        }
        NET.start(() => setOn(true, true));
      }
    }
  };
}
