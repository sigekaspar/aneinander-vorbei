/* Aneinander vorbei · Bauen auf der Karte: Eine Strasse (Schritt 4)
   Gleiche Bedienung wie in der Kachelwelt: Bauleiste über der Karte, antippen, ziehen, einscannen, gemeinsam bauen. */
import { tapGate } from "./tapgate.js";
import { runCheck, autoCheck, stopAutoCheck, showPruefen } from "./pruefen-ui.js";
import {
  createBauNet,
  bauBar,
  pop,
  closePop,
  PART_COL,
  PART_N,
  svgEl as el,
  drawPics as drawPicsG,
  newPicId,
  askNew,
  goMenu,
  devLib,
  devLibAdd,
  libUrls
} from "./baunet.js";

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
export const PIC = 90;
export const drawPics = (svg, L, before) => drawPicsG(svg, L.pics, L.bilder, 1, PIC, before);
const LISTS = ["bays", "stops", "islands", "narrows", "tunnels", "blocks", "dyn", "buses", "deliveries", "pics", "vehicles"];
const NAME = {
  bays: "Ausweichstelle",
  stops: "Haltestelle",
  islands: "Verkehrsinsel",
  narrows: "Einengung",
  tunnels: "Tunnel",
  blocks: "Sperrung",
  dyn: "Hindernis im Takt",
  buses: "Busspur",
  deliveries: "Lieferung",
  pics: "Zeichnung",
  wall: "Sichtwand",
  vehicles: "Fahrzeug"
};
const HIN = [
  ["insel", "Verkehrsinsel"],
  ["einengung", "Einengung"],
  ["unfall", "Unfall"],
  ["baustelle", "Baustelle"],
  ["tunnel", "Tunnel"],
  ["busspur", "Busspur"],
  ["lieferung", "Pizza-Lieferung"],
  ["sichtwand", "Sichtwand"],
  ["fussgänger", "Fussgänger (Zebrastreifen)"],
  ["fels", "Felsbrocken"],
  ["schiff", "Schiff (Klappbrücke)"]
];
const cx = o => (o.x != null ? o.x : o.x0 != null ? (o.x0 + o.x1) / 2 : 0);

export function attachStrasseBau(B, OPTS) {
  const E = B.E,
    group = OPTS && OPTS.bauen;
  let on = false,
    brush = store.get("baus-brush", "select"),
    kinds = {
      strasse: store.get("baus-street", "hauptstrasse"),
      hindernis: store.get("baus-hin", "insel"),
      fahrzeug: store.get("baus-veh", "auto")
    },
    curPic = null,
    drag = null,
    pendLook = null,
    pendHind = null;
  const NET = group
    ? createBauNet(
        {
          getText: () => B.getText(B.lvl()),
          useText: (t, slot) => {
            if (slot < 0 || !B.isCustom(slot)) {
              const s = +store.get("baus-slot", "-1");
              slot = s >= 0 && B.isCustom(s) ? s : B.addCustom(t);
              store.set("baus-slot", String(slot));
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
        B.HIN
          ? { group: "bauenh", path: "/bauen-hinueber", kind: "hinueber", kindName: "Hinüber", label: "Strasse" }
          : { group: "bauens", path: "/bauen-strasse", kind: "strasse", kindName: "Eine Strasse", label: "Strasse" }
      )
    : null;
  if (NET) NET.busy = () => !!drag;
  const member = NET && NET.role === "member";
  document.body.classList.toggle("bau-member", !!member);

  /* ---------- Bauleiste ---------- */
  /* Bauen in vier Stufen: 1 Strasse, 2 Ausbau, 3 Fahrzeuge, 4 Zeiten. Mitbauende dürfen auch Fahrzeuge setzen und löschen. */
  const STEPS = [
    ["1", "Strasse"],
    ["2", "Ausbau"],
    ["3", "Fahrzeuge"],
    ["4", "Zeiten"]
  ];
  let step = +store.get("baus-step", "1") || 1;
  const BRS = {
    1: [...(member ? [] : [["strasse", "Strasse"]]), ["bild", "Zeichnung"]],
    2: [
      ["ausweich", "Ausweichstelle"],
      ["halt", "Haltestelle"],
      ["hindernis", "Hindernis"]
    ],
    3: [["fahrzeug", "Fahrzeug"]],
    4: []
  };
  const BR = () => {
    const l = BRS[step] || [];
    if (brush !== "select" && brush !== "erase" && !l.some(([k]) => k === brush)) brush = l.length ? l[0][0] : "select";
    return l;
  };
  const HINT = {
    select:
      "Etwas antippen zum Einstellen, oder nach links und rechts ziehen. Auf die Strasse tippen: Strassenstück ändern, teilen, anhängen.",
    strasse: "Auf ein Strassenstück tippen: es wird zu dieser Strassenart.",
    ausweich: "Auf die Strasse tippen, oben oder unten: dort entsteht eine Ausweichstelle.",
    halt: "Auf die Strasse tippen: dort hält der Bus.",
    hindernis: "Art wählen, dann auf die Strasse tippen (oben oder unten).",
    fahrzeug: "Art wählen, dann auf die Strasse tippen: unten fährt es nach rechts, oben nach links.",
    bild: "Zeichnung wählen, dann auf die Karte tippen. Gesetzte Zeichnungen ziehen; antippen zum Vergrössern oder Löschen.",
    erase: "Antippen, was weg soll: Fahrzeug, Hindernis, Ausweichstelle, Haltestelle oder Zeichnung."
  };
  const bar = bauBar({
    tap: "select",
    erase: "erase",
    get brushes() {
      return BR();
    },
    steps: () => STEPS,
    step: () => step,
    setStep: n => {
      step = n;
      store.set("baus-step", String(n));
      brush = (BRS[n][0] || ["select"])[0];
      closePop();
      overlay();
      if (n === 4) B.openPanel();
    },
    kinds: {
      strasse: Object.entries(E.STREETS).map(([k, t]) => [k, t.n]),
      hindernis: HIN,
      fahrzeug: Object.entries(E.VT).map(([k, t]) => [k, k === "kies" ? "Kiesfahrzeug" : t.n])
    },
    brush: () => brush,
    kind: b => kinds[b],
    setBrush: b => {
      brush = b;
      store.set("baus-brush", b);
      closePop();
      overlay();
    },
    setKind: (b, k) => {
      kinds[b] = k;
      store.set({ strasse: "baus-street", hindernis: "baus-hin", fahrzeug: "baus-veh" }[b], k);
    },
    hint: b => HINT[b],
    lib: () => libUrls(B.M()),
    cur: () => curPic,
    setCur: id => {
      curPic = id;
    },
    done: () => setOn(false),
    showList: (list, a) => showPruefen(list, a),
    check: (btn, quick) => runCheck("strasse", B.getText(B.lvl()), btn, quick, B.say),
    panel: () => B.openPanel(),
    scanOpts: () => {
      const M = B.M() || {},
        vn = k => (E.VT[k] || {}).n || k;
      return {
        roles: true,
        vehTypes: Object.entries(E.VT).map(([k, t]) => [k, k === "kies" ? "Kiesfahrzeug" : t.n]),
        vehicles: (M.vehicles || []).map((v, i) => [i, `${v.person} (${vn(v.key)})`]),
        places: [...new Set((M.vehicles || []).flatMap(v => [v.from, v.to]).filter(Boolean))]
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
          B.say(`${M.vehicles[r.target].person} fährt jetzt mit deinem Bild. Grösse und Tempo bleiben gleich.`, "good");
        } else {
          B.commit(true);
          pendLook = { id, deg: r.front };
          kinds.fahrzeug = r.veh || "auto";
          step = 3;
          brush = "fahrzeug";
          overlay();
          B.say("Jetzt auf die Strasse tippen: unten fährt es nach rechts, oben nach links.", "good");
        }
      } else if (r.role === "ort") {
        M.ortLooks = M.ortLooks || {};
        M.ortLooks[r.place] = id;
        B.commit(true);
        B.say(`${r.place} hat jetzt dein Bild als Haus.`, "good");
      } else if (r.role === "hindernis") {
        B.commit(true);
        pendHind = id;
        step = 2;
        brush = "hindernis";
        overlay();
        B.say("Jetzt auf die Strasse tippen, oben oder unten, wo das Hindernis stehen soll.", "good");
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
      /* neue Strasse: zuerst Name und Vorlage */
      askNew({ what: "Strasse", templates: B.templates() }, ({ name, tpl }) => {
        B.newNamed(name, tpl);
        kinds.strasse = "hauptstrasse";
        store.set("baus-street", kinds.strasse);
        step = tpl == null ? 1 : 3;
        store.set("baus-step", String(step));
        B.say(
          tpl == null
            ? `«${name}» ist angelegt. Stufe 1: Strassenstücke antippen und ändern, teilen oder anhängen.`
            : `«${name}» ist eine Kopie der Vorlage. Bau sie um.`,
          "good"
        );
        setOn(true, true);
      });
      return;
    }
    if (v && !on && NET && !(keep && B.isCustom(B.lvl()))) {
      B.newEmpty();
      step = 1;
      store.set("baus-step", "1");
      B.say("Du beginnst mit einer leeren Strasse. Stufe 1: Strassenstücke antippen und ändern, teilen oder anhängen.", "good");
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
    if (on) autoCheck("strasse", B.getText(B.lvl()), r => bar.auto(r));
    if (on) bar.draw();
    else closePop();
    overlay();
  }

  /* ---------- Geometrie ---------- */
  const len = () => B.L().length;
  const partRange = p => {
    const n = NET ? NET.split : 1,
      l = len();
    return n < 2 || p < 0 ? [0, l] : [(p * l) / n, ((p + 1) * l) / n];
  };
  const inPart = (x, p) => {
    const [a, b] = partRange(p);
    return x >= a && x < b + (p === (NET ? NET.split : 1) - 1 ? 1 : 0);
  };
  const mayEdit = x => !member || NET.split < 2 || (NET.myPart >= 0 && inPart(x, NET.myPart));
  const topE = x => E.topE(B.L(), Math.max(0, Math.min(len(), x))),
    botE = x => E.botE(B.L(), Math.max(0, Math.min(len(), x)));
  function items() {
    const M = B.M(),
      L = B.L(),
      out = [];
    if (!M || !L) return out;
    M.vehicles.forEach((v, i) => {
      const t = E.VT[v.key],
        a = v.dir > 0 ? v.x - t.L : v.x,
        y = E.placeY(L, { ...t, key: v.key, dir: v.dir, L: t.L, W: t.W }, v.x, 0).y;
      out.push({ list: "vehicles", i, x0: a, x1: a + t.L, y0: y - t.W / 2 - 3, y1: y + t.W / 2 + 3, pri: 0 });
    });
    (M.pics || []).forEach((p, i) => {
      const s = (p.s || 1) * PIC;
      out.push({ list: "pics", i, x0: p.x - s / 2, x1: p.x + s / 2, y0: p.y - s / 2, y1: p.y + s / 2, pri: 1 });
    });
    const half = (o, x0, x1, side) => ({
      x0,
      x1,
      y0: side < 0 ? topE((x0 + x1) / 2) - 8 : side > 0 ? 0 : topE((x0 + x1) / 2),
      y1: side > 0 ? botE((x0 + x1) / 2) + 8 : side < 0 ? 0 : botE((x0 + x1) / 2)
    });
    M.bays.forEach((o, i) => out.push({ list: "bays", i, ...half(o, o.x0, o.x1, o.side), pri: 3 }));
    M.stops.forEach((o, i) => out.push({ list: "stops", i, ...half(o, o.x0, o.x1, 0), pri: 2 }));
    (M.islands || []).forEach((o, i) => out.push({ list: "islands", i, x0: o.x - 37, x1: o.x + 37, y0: -10, y1: 10, pri: 2 }));
    (M.narrows || []).forEach((o, i) => out.push({ list: "narrows", i, ...half(o, o.x - 42, o.x + 42, o.side), pri: 2 }));
    (M.blocks || []).forEach((o, i) => out.push({ list: "blocks", i, ...half(o, o.x0, o.x1, o.side), pri: 2 }));
    (M.deliveries || []).forEach((o, i) => out.push({ list: "deliveries", i, ...half(o, o.x0, o.x1, 0), pri: 2 }));
    (M.buses || []).forEach((o, i) => out.push({ list: "buses", i, ...half(o, o.x0, o.x1, o.side), pri: 4 }));
    (M.tunnels || []).forEach((o, i) => out.push({ list: "tunnels", i, ...half(o, o.x0, o.x1, 0), pri: 5 }));
    (M.dyn || []).forEach((o, i) => {
      let x = o.x;
      if (o.art === "schiff") {
        const L2 = B.L(),
          sc = (L2.sections || []).find(q => q.key === "brücke");
        if (!sc) return;
        x = (sc.x0 + sc.x1) / 2;
      }
      out.push({ list: "dyn", i, x0: x - 22, x1: x + 22, y0: topE(x) - 30, y1: botE(x) + 30, pri: 1 });
    });
    if (M.wall) {
      const V = B.vb();
      out.push({ list: "wall", i: 0, x0: M.wall.x - 8, x1: M.wall.x + 8, y0: V.y, y1: V.y + V.h, pri: 1 });
    }
    return out;
  }
  const objOf = it => (it.list === "wall" ? B.M().wall : B.M()[it.list][it.i]);
  function hitAt(p) {
    return (
      items()
        .filter(t => p.x >= t.x0 && p.x <= t.x1 && p.y >= t.y0 && p.y <= t.y1)
        .sort((a, b) => a.pri - b.pri)[0] || null
    );
  }
  const sectionAt = x => {
    const M = B.M();
    let a = 0;
    for (let i = 0; i < M.sections.length; i++) {
      const b = a + M.sections[i].len;
      if (x < b || i === M.sections.length - 1) return { i, x0: a, x1: b };
      a = b;
    }
    return { i: 0, x0: 0, x1: 0 };
  };

  /* ---------- Überlagerung ---------- */
  let gO = null;
  function overlay() {
    const svg = B.svg();
    if (gO && gO.parentNode) gO.remove();
    gO = null;
    const L = B.L(),
      V = B.vb();
    if (!svg || !L || !V) return;
    const g = (gO = el("g", { class: "bauov" }, svg));
    if (NET && NET.on && NET.split > 1)
      for (let p = 0; p < NET.split; p++) {
        const [a, b] = partRange(p),
          mine = !member || p === NET.myPart;
        el(
          "rect",
          {
            x: a + 1,
            y: V.y + 2,
            width: b - a - 2,
            height: V.h - 4,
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
          { x: a + 8, y: V.y + 22, "font-size": 18, fill: PART_COL[p], "font-family": "Patrick Hand, cursive", "pointer-events": "none" },
          g
        );
        t.textContent = "Teil " + PART_N[p] + (!member ? " · " + NET.whoIn(p) : p === NET.myPart ? " · du" : "");
      }
    if (!on) return;
    const M = B.M();
    let a = 0;
    if (M)
      M.sections.forEach((s, i) => {
        a += s.len;
        if (i < M.sections.length - 1)
          el(
            "line",
            {
              x1: a,
              y1: V.y + 30,
              x2: a,
              y2: V.y + V.h - 20,
              stroke: "#9a9a9a",
              "stroke-width": 1,
              "stroke-dasharray": "4 4",
              "pointer-events": "none"
            },
            g
          );
      });
    items().forEach(t =>
      el(
        "rect",
        {
          x: t.x0,
          y: t.y0,
          width: t.x1 - t.x0,
          height: t.y1 - t.y0,
          fill: "none",
          stroke: "#1d1d1d",
          "stroke-width": 1,
          "stroke-dasharray": "4 3",
          "pointer-events": "none",
          opacity: 0.6
        },
        g
      )
    );
    const hit = el("rect", { x: V.x, y: V.y, width: V.w, height: V.h, fill: "transparent", class: "bauhit" }, g);
    tapGate(hit, down, () => endDrag());
  }
  const pt = e => {
    const svg = B.svg(),
      P = svg.createSVGPoint();
    P.x = e.clientX;
    P.y = e.clientY;
    return P.matrixTransform(svg.getScreenCTM().inverse());
  };
  const otherPart = () => B.say("Hier baut eine andere Gruppe. Du baust im Teil " + PART_N[NET.myPart] + ".", "bad");
  const r10 = v => Math.round(v / 30) * 30; // 3-cm-Raster: 1 Feld
  const ok = () => !E.parseLevel(E.toText(B.M())).errors.length;
  /* Fahrzeug nie übereinander: vom gewünschten Ort aus den nächsten freien Platz suchen (in ganzen Feldern) */
  function freePlace(v, x0) {
    const l = len();
    for (let k = 0; k <= 2 * Math.ceil(l / 30); k++) {
      const d = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 30,
        x = x0 + d;
      if (x < 10 || x > l) continue;
      v.x = x;
      if (ok()) return true;
    }
    v.x = x0;
    return false;
  }
  /* Änderung prüfen: passt das Level nicht mehr, alles zurück */
  function tryCommit(before, what) {
    const M = B.M(),
      errs = E.parseLevel(E.toText(M)).errors;
    if (errs.length) {
      B.restoreModel(before);
      B.say(`${what} passt dort nicht: ${errs[0].replace(/^Zeile \d+: /, "")}`, "bad");
      return false;
    }
    B.commit(true);
    return true;
  }
  const snap = () => JSON.stringify(B.M());
  function down(e) {
    const p = pt(e),
      M = B.M();
    if (!M) return;
    const x = Math.max(0, Math.min(len(), p.x)),
      side = p.y < 0 ? -1 : 1;
    if (!mayEdit(x)) {
      otherPart();
      return;
    }
    e.preventDefault();
    closePop();
    const it = hitAt(p);
    if (brush === "erase") {
      if (!it) return;
      const before = snap();
      if (it.list === "wall") M.wall = null;
      else M[it.list].splice(it.i, 1);
      tryCommit(before, NAME[it.list]);
      return;
    }
    if (brush === "select") {
      if (it) {
        drag = {
          it,
          x0: p.x,
          moved: false,
          before: snap(),
          e: { clientX: e.clientX, clientY: e.clientY },
          orig: JSON.stringify(objOf(it))
        };
        try {
          e.target.setPointerCapture(e.pointerId);
        } catch (er) {}
        return;
      }
      if (p.y >= topE(x) - 4 && p.y <= botE(x) + 4 && !member) sectionMenu(sectionAt(x), e);
      return;
    }
    const before = snap(),
      c = r10(x);
    if (brush === "strasse") {
      const s = sectionAt(x);
      M.sections[s.i].key = kinds.strasse;
      tryCommit(before, "Diese Strasse");
      return;
    }
    if (brush === "ausweich") {
      M.bays.push({ x0: c - 55, x1: c + 55, side });
      tryCommit(before, "Die Ausweichstelle");
      return;
    }
    if (brush === "halt") {
      M.stops.push({ line: (M.vehicles.find(v => v.line) || {}).line || "13", x0: c - 30, x1: c + 30 });
      tryCommit(before, "Die Haltestelle");
      return;
    }
    if (brush === "hindernis" && pendHind) {
      (M.blocks = M.blocks || []).push({ x0: c - 40, x1: c + 40, from: M.start, to: M.start + 60, side, art: "baustelle", bild: pendHind });
      pendHind = null;
      tryCommit(before, "Dein Hindernis");
      return;
    }
    if (brush === "hindernis") {
      const k = kinds.hindernis;
      if (k === "insel") {
        if ((M.islands || []).some(o => Math.abs(o.x - c) < 70)) {
          B.say("Hier steht schon eine Verkehrsinsel. Sie ist sonst doppelt.", "bad");
          return;
        }
        (M.islands = M.islands || []).push({ x: c });
      } else if (k === "einengung") (M.narrows = M.narrows || []).push({ x: c, side });
      else if (k === "unfall" || k === "baustelle")
        (M.blocks = M.blocks || []).push({ x0: c - 40, x1: c + 40, from: M.start + 1, to: M.start + 4, side, art: k });
      else if (k === "tunnel") (M.tunnels = M.tunnels || []).push({ x0: Math.max(0, c - 120), x1: Math.min(len(), c + 120) });
      else if (k === "busspur") (M.buses = M.buses || []).push({ x0: Math.max(40, c - 200), x1: Math.min(len() - 40, c + 200), side });
      else if (k === "lieferung") {
        (M.deliveries = M.deliveries || []).push({ x0: c - 20, x1: c + 20, name: "Kunde " + (M.deliveries || []).length });
        if (!M.vehicles.some(v => v.key === "pizza") && !member)
          M.vehicles.push({
            key: "pizza",
            line: "",
            person: "Pizzakurier",
            from: "Pizzeria",
            to: "Kunde",
            dir: 1,
            x: 60,
            deadline: null,
            intent: "Bringt die Pizzas."
          });
      } else if (k === "sichtwand") M.wall = { x: c };
      else if (k === "fussgänger") {
        const near = (M.islands || []).find(o => Math.abs(o.x - c) < 110);
        (M.dyn = M.dyn || []).push({ art: "fuss", x: near ? near.x : c, t0: M.start + 1, n: 5, p: 5 });
        if (!(M.islands || []).some(o => Math.abs(o.x - c) < 45)) (M.islands = M.islands || []).push({ x: c });
      } else if (k === "fels") (M.dyn = M.dyn || []).push({ art: "fels", x: c, t0: M.start + 2, every: 12, up: side > 0 });
      else if (k === "schiff") {
        if (!M.sections.some(q => q.key === "brücke")) {
          B.say("Für das Schiff braucht es ein Strassenstück «Brücke» über den Fluss.", "bad");
          return;
        }
        if ((M.dyn || []).some(q => q.art === "schiff")) {
          B.say("Es gibt schon ein Schiff.", "bad");
          return;
        }
        (M.dyn = M.dyn || []).push({ art: "schiff", t0: M.start + 3, every: 10 });
      }
      tryCommit(before, HIN.find(h => h[0] === k)[1]);
      return;
    }
    if (brush === "fahrzeug") {
      const k = kinds.fahrzeug,
        t = E.VT[k],
        dir = side > 0 ? 1 : -1,
        n = M.vehicles.length;
      const fx = Math.max(dir > 0 ? t.L + 10 : 10, Math.min(len() - 10, dir > 0 ? r10(x + t.L / 2) : r10(x - t.L / 2)));
      const nv = {
        key: k,
        line: /bus|tram/.test(k) ? (k === "tram" ? "2" : "13") : "",
        person: "Person " + String.fromCharCode(65 + n),
        from: dir > 0 ? "Zuhause" : "Schulhaus",
        to: dir > 0 ? "Lädeli" : "Bahnhof",
        dir,
        x: fx,
        deadline: M.start + 20,
        intent: ""
      };
      if (pendLook) {
        (M.looks = M.looks || {})[nv.person] = pendLook;
        pendLook = null;
      }
      if (M.art === "hinueber") {
        nv.from = "";
        nv.to = "";
        nv.deadline = null;
        M.vehicles.push(nv);
        if (tryCommit(before, t.n))
          B.say(`${t.n} stellt sich ${dir > 0 ? "links" : "rechts"} hinten an. Reihenfolge im Baukasten mit ▲▼.`, "good");
        return;
      }
      M.vehicles.push(nv);
      freePlace(nv, fx);
      if (tryCommit(before, t.n)) B.say(`${t.n} gesetzt. Person, Ziel und Zeit stellst du im Baukasten ein (antippen).`, "good");
      return;
    }
    if (brush === "bild") {
      if (!curPic) {
        B.say("Zuerst eine Zeichnung einscannen oder wählen.", "bad");
        return;
      }
      M.bilder = M.bilder || {};
      if (!M.bilder[curPic] && devLib()[curPic]) M.bilder[curPic] = devLib()[curPic].url;
      M.pics = M.pics || [];
      M.pics.push({ id: curPic, x: Math.round(p.x), y: Math.round(p.y), s: 1, name: (M._names || {})[curPic] || "" });
      B.commit(true);
      return;
    }
  }
  document.addEventListener(
    "pointermove",
    e => {
      if (!drag) return;
      const p = pt(e),
        dx = drag.it.list === "pics" ? Math.round(p.x - drag.x0) : r10(p.x - drag.x0),
        o = objOf(drag.it);
      if (!o) return;
      if (
        !drag.moved &&
        Math.abs(p.x - drag.x0) < 6 &&
        (drag.it.list !== "pics" || Math.abs(p.y - (drag.y0 = drag.y0 == null ? p.y : drag.y0)) < 6)
      )
        return;
      drag.moved = true;
      const O = JSON.parse(drag.orig),
        l = len(),
        nx = cx(O) + dx;
      if (!mayEdit(nx)) return;
      if (o.x != null && o.x0 == null) {
        o.x = drag.it.list === "vehicles" ? Math.max(10, Math.min(l, O.x + dx)) : Math.max(0, Math.min(l, O.x + dx));
      }
      if (o.x0 != null) {
        const w = O.x1 - O.x0,
          a = Math.max(0, Math.min(l - w, O.x0 + dx));
        o.x0 = a;
        o.x1 = a + w;
      }
      if (drag.it.list === "pics") o.y = Math.round(O.y + (p.y - (drag.y0 == null ? p.y : drag.y0)));
      B.quickMap();
    },
    true
  );
  const endDrag = () => {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (d.moved) {
      const o = objOf(d.it);
      if (d.it.list === "vehicles" && o && !ok()) freePlace(o, o.x);
      tryCommit(d.before, NAME[d.it.list]);
    } else itemMenu(d.it, d.e);
    if (NET) NET.flushPending();
  };
  ["pointerup", "pointercancel", "touchend"].forEach(ev => document.addEventListener(ev, endDrag, true));
  /* Menüs */
  function itemMenu(it, e) {
    const M = B.M(),
      o = objOf(it);
    if (!o) return;
    const nm = it.list === "dyn" ? { fuss: "Fussgänger", fels: "Felsbrocken", schiff: "Schiff" }[o.art] : NAME[it.list],
      before = snap();
    const sideBtns =
      o.side !== undefined
        ? `<span class="seg"><button type="button" data-s="-1" aria-pressed="${o.side < 0}">oben</button><button type="button" data-s="1" aria-pressed="${o.side > 0}">unten</button>${it.list === "blocks" ? `<button type="button" data-s="0" aria-pressed="${o.side === 0}">ganz</button>` : ""}</span>`
        : "";
    const extra =
      it.list === "pics"
        ? `<button type="button" data-a="+">Grösser</button><button type="button" data-a="-">Kleiner</button>`
        : it.list === "vehicles"
          ? `<button type="button" data-a="dir">Richtung wechseln</button><button type="button" data-a="via">+ über einen Ort</button><button type="button" data-a="det">Person, Ziel, Zeit …</button>`
          : it.list === "stops"
            ? `<label>Linie <input data-line value="${esc(o.line)}" size="3"></label>`
            : it.list === "deliveries"
              ? `<label>für <input data-name value="${esc(o.name)}" size="10"></label>`
              : it.list === "dyn"
                ? `<label>ab <input data-t0 value="${E.fmtTime(o.t0)}" size="4"></label>${o.art === "fuss" ? `<label>Schritte <input data-n type="number" min="2" max="9" value="${o.n}" style="width:3.2em"></label><label>Pause <input data-p type="number" min="1" max="20" value="${o.p}" style="width:3.2em"></label>` : `<label>alle <input data-e type="number" min="5" max="40" value="${o.every}" style="width:3.4em"> Min.</label>`}${o.art === "fels" ? `<button type="button" data-a="up">${o.up ? "von unten" : "von oben"}</button>` : ""}`
                : "";
    pop(
      e,
      `<b>${it.list === "vehicles" ? esc(o.person) + " · " + E.VT[o.key].n : nm}</b><div class="opts">${sideBtns}${extra}<button type="button" data-a="x">Löschen</button></div>`,
      d => {
        d.querySelectorAll("[data-s]").forEach(
          b =>
            (b.onclick = () => {
              o.side = +b.dataset.s;
              closePop();
              tryCommit(before, nm);
            })
        );
        const ln = d.querySelector("[data-line]");
        if (ln)
          ln.onchange = () => {
            o.line = ln.value.trim() || "1";
            tryCommit(before, nm);
          };
        const na = d.querySelector("[data-name]");
        if (na)
          na.onchange = () => {
            o.name = na.value.trim() || "Kunde";
            tryCommit(before, nm);
          };
        const t0 = d.querySelector("[data-t0]");
        if (t0)
          t0.onchange = () => {
            const t = E.parseTime(t0.value.trim());
            if (t != null) {
              o.t0 = t;
              tryCommit(before, nm);
            }
          };
        [
          ["n", "n"],
          ["p", "p"],
          ["e", "every"]
        ].forEach(([q, f]) => {
          const inp = d.querySelector("[data-" + q + "]");
          if (inp)
            inp.onchange = () => {
              const v = +inp.value;
              if (v > 0) {
                o[f] = v;
                tryCommit(before, nm);
              }
            };
        });
        d.querySelectorAll("[data-a]").forEach(
          b =>
            (b.onclick = () => {
              const a = b.dataset.a;
              closePop();
              if (a === "x") {
                if (it.list === "wall") M.wall = null;
                else M[it.list].splice(it.i, 1);
                tryCommit(before, nm);
              } else if (a === "+" || a === "-") {
                o.s = Math.max(0.4, Math.min(3, (o.s || 1) * (a === "+" ? 1.25 : 0.8)));
                B.commit(true);
              } else if (a === "dir") {
                const t = E.VT[o.key];
                o.dir = -o.dir;
                o.x = o.dir > 0 ? Math.min(len(), o.x + t.L) : Math.max(10, o.x - t.L);
                const f = o.from;
                o.from = o.to;
                o.to = f;
                tryCommit(before, nm);
              } else if (a === "det") B.vehPanel(it.i);
              else if (a === "via") {
                B.addVia(o);
                if (tryCommit(before, nm)) {
                  B.say(
                    `${o.person} hält unterwegs bei «${o.via[o.via.length - 1].name}». Ort und Stelle stellst du im Fenster ein.`,
                    "good"
                  );
                  B.vehPanel(it.i);
                }
              } else if (a === "up") {
                o.up = !o.up;
                tryCommit(before, nm);
              }
            })
        );
      }
    );
  }
  function sectionMenu(s, e) {
    const M = B.M(),
      sec = M.sections[s.i],
      before = snap();
    pop(
      e,
      `<b>Strassenstück ${s.i + 1}: ${esc(E.STREETS[sec.key].n)}, ${(sec.len / 10).toLocaleString("de-CH")} cm</b>
      <select data-k aria-label="Strassenart">${Object.entries(E.STREETS)
        .map(([k, t]) => `<option value="${k}"${k === sec.key ? " selected" : ""}>${t.n}</option>`)
        .join("")}</select>
      <div class="opts"><button type="button" data-a="-">Kürzer</button><button type="button" data-a="+">Länger</button><button type="button" data-a="split">Hier teilen</button>
      <button type="button" data-a="add">+ Strasse rechts anhängen</button>${M.sections.length > 1 ? `<button type="button" data-a="x">Löschen</button>` : ""}</div>`,
      d => {
        d.querySelector("[data-k]").onchange = ev => {
          sec.key = ev.target.value;
          closePop();
          tryCommit(before, "Diese Strasse");
        };
        d.querySelectorAll("[data-a]").forEach(
          b =>
            (b.onclick = () => {
              const a = b.dataset.a;
              closePop();
              if (a === "-") sec.len = Math.max(90, sec.len - 30);
              else if (a === "+") sec.len += 30;
              else if (a === "split") {
                const x = pt(e).x,
                  l1 = r10(Math.max(90, Math.min(sec.len - 90, x - s.x0)));
                if (sec.len < 180) {
                  B.say("Zu kurz zum Teilen.", "bad");
                  return;
                }
                M.sections.splice(s.i + 1, 0, { key: sec.key, len: sec.len - l1 });
                sec.len = l1;
              } else if (a === "add") M.sections.push({ key: kinds.strasse, len: 270 });
              else if (a === "x") M.sections.splice(s.i, 1);
              tryCommit(before, "Diese Strasse");
            })
        );
      }
    );
  }

  /* ---------- Gemeinsam bauen ---------- */
  const key = o => JSON.stringify(o);
  function diff(a, b) {
    const A = B.model(a),
      Z = B.model(b);
    if (!A || !Z) return null;
    const P = { add: {}, del: {}, bilder: {} };
    let n = 0;
    LISTS.forEach(k => {
      const ka = (A[k] || []).map(key),
        kz = (Z[k] || []).map(key);
      (Z[k] || []).forEach((o, i) => {
        if (!ka.includes(kz[i])) {
          (P.add[k] = P.add[k] || []).push(o);
          n++;
          if (k === "pics" && Z.bilder[o.id] && !(A.bilder || {})[o.id]) P.bilder[o.id] = Z.bilder[o.id];
        }
      });
      ka.forEach(s => {
        if (!kz.includes(s)) {
          (P.del[k] = P.del[k] || []).push(s);
          n++;
        }
      });
    });
    if (key(A.wall || null) !== key(Z.wall || null)) {
      P.wall = Z.wall || null;
      P.wallWas = A.wall || null;
      n++;
    }
    return n ? P : null;
  }
  function applyPatch(m, p) {
    const M = B.M();
    if (!M) return false;
    const ok = o => p < 0 || inPart(cx(o), p);
    Object.entries(m.del || {}).forEach(([k, list]) => {
      if (!LISTS.includes(k)) return;
      list.forEach(s => {
        const i = (M[k] || []).findIndex(o => key(o) === s);
        if (i >= 0 && ok(M[k][i])) M[k].splice(i, 1);
      });
    });
    M.bilder = M.bilder || {};
    Object.assign(M.bilder, m.bilder || {});
    Object.entries(m.add || {}).forEach(([k, list]) => {
      if (!LISTS.includes(k)) return;
      M[k] = M[k] || [];
      list.forEach(o => {
        if (ok(o) && (k !== "pics" || M.bilder[o.id])) M[k].push(o);
      });
    });
    if (m.wall !== undefined) {
      const ref = m.wall || m.wallWas;
      if (!ref || ok(ref)) M.wall = m.wall;
    }
    const before = snap();
    const errs = E.parseLevel(E.toText(M)).errors;
    if (errs.length) {
      B.say("Eine Änderung einer Gruppe passte nicht und wurde weggelassen.", "bad");
      B.restoreModel(JSON.stringify(B.model(B.getText(B.lvl()))));
      B.commit(true);
      return false;
    }
    void before;
    B.commit(true);
    return true;
  }

  return {
    afterMap() {
      overlay();
    },
    onSetText(i, t) {
      if (NET && i === B.lvl()) NET.changed(t);
      if (on && i === B.lvl()) autoCheck("strasse", t, r => bar.auto(r)); /* Prüfen läuft mit */
    },
    toggle() {
      setOn(!on);
    },
    edit() {
      setOn(true, true);
    },
    isOn: () => on,
    start() {
      if (NET) NET.start(() => setOn(true, true));
    }
  };
}
