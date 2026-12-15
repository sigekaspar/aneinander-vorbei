/* Flugwelt bauen in den drei Formen wie die Strasse: Strecke, Kachel, Waben.
   Kachel/Waben: Teil wählen, auf ein Feld des Rasters tippen → es liegt dort und dreht sich von selbst passend.
   Nochmals antippen dreht es weiter (auch gespiegelt). Mit den Werkzeugen Namen geben (Flughafen, Ort, Piste),
   Strecken zweispurig, Rollwege breit und Gates gross machen. Strecke: Abschnitte von links nach rechts. */
import * as FB from "../engine/flugformbau.js";
import { formLevel, netzAusKacheln, streckeZuKacheln, KACHEL as K, BODEN, LUFT as LUFT_ARTEN } from "../engine/flugform.js";
import { mitte as mitte40, kante as kante40, KACHEL as K40 } from "../engine/bahnform.js";
import { $, h, esc, say } from "../ui.js";
import { el, txt } from "../draw/pen.js";
import { addStyle } from "./netzbau.js";

const M = K / K40,
  HX = Math.sqrt(3) / 2,
  LUFT = "#f6b779" /* hellorange wie die Fluglinien auf der gezeichneten Karte */,
  PISTE = "#6e6e6e",
  BETON = "#c9c9c9",
  GRAS = "#e3efd6";
const mitte = (f, t) => mitte40(f, t).map(v => v * M);
const kante = (f, t, d) => kante40(f, t, d).map(v => v * M);
const FORMEN = [
  ["strecke", "Normal", "eine Linie, hin und her"],
  ["kachel", "Kachel", "alles in Quadraten"],
  ["waben", "Wabe", "alles in Waben"]
];
const ABSCHNITTE = [
  ["strecke", "Strecke"],
  ["piste", "Flughafen mit Piste"],
  ["kurzpiste", "Flugplatz mit kurzer Piste"],
  ["sprung", "Sprungplatz"]
];
const FH_NAMEN = ["Seebach", "Genf", "Bern", "Basel", "Lugano", "Birrfeld", "Sion"];
const SPRUNG_NAMEN = ["Allmend", "Jura", "Seeufer", "Wiese"];
const ORT_NAMEN = ["Richtung Paris", "Richtung Wien", "Richtung Berlin", "Richtung Rom", "Richtung London"];
const neuerName = (liste, schon) => liste.find(n => !schon.includes(n)) || liste[0] + " " + (schon.length + 1);

/* opts: { slot, data, own, TYP, pruefe(level) → Fehler, rechne(data) → Promise<{wunsch, text} | {fehler}>, onTest, onSave, onDelete } */
export function openFlugFormBau(opts) {
  const { slot } = opts;
  /* Gemeinsam bauen in Teilen: teilFn(zelle) → gehört die Zelle zu meinem Teil? (null = überall) */
  let teilFn = null;
  let data = JSON.parse(JSON.stringify(opts.data || FB.vorlage("kachel")));
  data.flugzeuge = data.flugzeuge || [];
  data.flughaefen = data.flughaefen || {};
  let teil = "strecke",
    tool = "teil",
    stoerIdx = 0;
  slot.innerHTML = `<section class="box netzbau fbau"><h2 class="hand">Eigenes Level bauen · Luft</h2>
    <div class="nbtools" id="fbform"></div>
    <p class="meta" id="fbhilfe"></p>
    <div class="nbrow"><label>Name <input id="nbname" maxlength="40"></label><label class="grow">Geschichte <input id="nbstory" maxlength="300"></label></div>
    <div class="nbtools" id="nbtools"></div>
    <div id="fbstrecke"></div>
    <div class="nbwrap"><svg id="nbsvg" role="img" aria-label="Baufläche"></svg></div>
    <p class="meta" id="nbinfo"></p>
    <div id="fbfh"></div>
    <h3 class="hand">Flugzeuge</h3>
    <div id="nbfz"></div>
    <div class="opts"><button type="button" id="nbadd">+ Flugzeug</button></div>
    <div id="fbmehr">
      <h3 class="hand">Reisende</h3>
      <p class="meta">Wer will von wo nach wo? Reisende steigen am Gate (oder vor dem Einflug) in ein Flugzeug, das zu ihrem nächsten Ziel fliegt. Mit «umsteigen in» fliegen sie zuerst dorthin und dann mit einem anderen Flugzeug weiter.</p>
      <div id="fbreise"></div>
      <div class="opts"><button type="button" id="fbreiseadd" class="small">+ Reisende Person</button></div>
      <h3 class="hand">Störungen und Durchsagen</h3>
      <p class="meta">Zeiten in Minuten nach dem Start. Eine Störung wird 3 Minuten vorher angesagt. Ort: «📍» drücken, dann auf die Kachel tippen (Gewitter und Vögel: eine Strecke, Sperrung: eine Piste).</p>
      <div id="fbstoer"></div>
      <div class="opts"><button type="button" id="fbstoeradd" class="small">+ Störung</button>
        <label class="meta">Start um <input id="fbuhr" maxlength="5" placeholder="8:00" style="width:4em"></label></div>
    </div>
    <div class="opts nbbtns">
      <button type="button" id="nbtest">▶ Ausprobieren</button>
      <button type="button" id="nbzeit">⏱ Wunschzeiten rechnen</button>
      <button type="button" id="nbsave">💾 Bei «Meine» speichern</button>
      <button type="button" id="nbtext" class="small">📋 Als Text</button>
      ${opts.own ? `<button type="button" id="nbdel" class="small">🗑 Löschen</button>` : ""}
      <button type="button" id="nbneu" class="small">Leer anfangen</button>
      <button type="button" id="nbzu" class="small">Schliessen</button>
    </div>
    <div id="nbtxtbox" hidden><p class="meta">Diesen Text kopieren und weitergeben, oder einen Text hineinkopieren und «Übernehmen».</p>
      <textarea id="nbtxt" rows="6" spellcheck="false" style="width:100%;box-sizing:border-box;font:12px/1.3 ui-monospace,monospace"></textarea>
      <div class="opts"><button type="button" id="nbtxtok" class="small">Übernehmen</button></div></div>
  </section>`;
  addStyle();
  fbStyle();
  const svg = $("nbsvg");
  $("nbname").oninput = () => (data.name = $("nbname").value);
  $("nbstory").oninput = () => (data.story = $("nbstory").value);
  const kForm = () => (data.form === "waben" ? "waben" : "kachel");

  function felder() {
    $("nbname").value = data.name || "";
    $("nbstory").value = data.story || "";
  }

  /* ---------- Form wählen ---------- */
  function formen() {
    const box = $("fbform");
    box.innerHTML = "";
    for (const [id, name, tip] of FORMEN) {
      const b = h("button", { type: "button", class: "small", title: tip, "aria-pressed": data.form === id });
      b.innerHTML = `${id === "strecke" ? "━" : id === "kachel" ? "▦" : "⬡"} ${esc(name)}`;
      b.onclick = () => {
        if (data.form === id) return;
        const voll = data.form === "strecke" ? data.abschnitte.length > 5 : (data.kacheln || []).length > 0;
        if (voll && !confirm(`Zur Form «${name}» wechseln? Was du gebaut hast, fällt weg (die Flugzeuge bleiben).`)) return;
        const z = data.flugzeuge,
          nm = data.name,
          st = data.story;
        data = FB.leer(id);
        Object.assign(data, { flugzeuge: z, name: nm, story: st });
        teil = "strecke";
        tool = "teil";
        alles();
      };
      box.appendChild(b);
    }
    $("fbhilfe").textContent =
      data.form === "strecke"
        ? "Eine Linie von links nach rechts, wie «Eine Strasse». 1 Kachel = 15 cm = 5 Felder. In der Luft: 1 Feld pro Runde = 100 km/h. Am Anfang und am Ende fliegt man ein oder aus; dazwischen Strecken, Flughäfen (Piste mit Vorfeld und Gates darunter), kleine Flugplätze und Sprungplätze."
        : `Teil wählen und auf ${data.form === "waben" ? "eine Wabe" : "eine Kachel"} tippen: Es dreht sich von selbst passend zu den Nachbarn. Nochmals antippen = weiterdrehen (auch gespiegelt). Rote Punkte zeigen offene Enden. Eine Piste für grosse Flugzeuge braucht mindestens 2 ${data.form === "waben" ? "Waben" : "Kacheln"} (Pistenende – Pistenende), die kurze Piste ist nur für Kleinflugzeuge. Rollwege führen von der Seite des Pistenendes zum Vorfeld mit den Gates.`;
  }

  /* ---------- Werkzeuge (Kachel/Waben) ---------- */
  function tools() {
    const box = $("nbtools");
    box.innerHTML = "";
    if (data.form === "strecke") return;
    const gruppe = (titel, liste) => {
      box.appendChild(h("span", { class: "fbdoppel meta" }, titel));
      for (const t of liste) {
        const b = h("button", { type: "button", class: "small nbart", "aria-pressed": tool === "teil" && teil === t.id });
        b.appendChild(mini(t));
        b.appendChild(document.createTextNode(" " + t.name));
        b.onclick = () => ((tool = "teil"), (teil = t.id), tools());
        box.appendChild(b);
      }
    };
    gruppe(
      "In der Luft:",
      FB.TEILE[kForm()].filter(t => t.luft)
    );
    gruppe(
      "Am Boden:",
      FB.TEILE[kForm()].filter(t => !t.luft)
    );
    box.appendChild(h("span", { class: "fbdoppel meta" }, "Ändern:"));
    for (const [t, lab, tip] of [
      ["name", "🏷 Name", "Boden antippen: Name des Flughafens. Ein-/Ausflug oder Sprungplatz: Name des Orts. Piste: Pistennummer."],
      ["spur", "‖ Zweispurig", "Strecke antippen: zweispurig (eine Spur pro Richtung) an/aus"],
      ["breit", "⇔ Breit / gross", "Rollweg oder Pistenende: breit für A380 und Antonov. Vorfeld oder Gate: grosses Gate."],
      ["halte", "⛔ Haltelinie", "Pistenende oder kurze Piste antippen: Haltelinie vor der Piste an/aus"],
      ["ort", "🏠 Ort", "Leere Kachel antippen: Haus mit Namen (Bauernhof, Schule …). Nochmals: weg."],
      ["weg", "🧽 Wegnehmen", "Teil antippen, um es zu löschen"]
    ]) {
      const b = h("button", { type: "button", class: "small", title: tip, "aria-pressed": tool === t });
      b.textContent = lab;
      b.onclick = () => ((tool = t), tools());
      box.appendChild(b);
    }
  }
  function mini(t) {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"),
      f = kForm(),
      z = { x: 0, y: 0, ...FB.inhalt(f, t, 0) },
      c = mitte(f, z);
    s.setAttribute("viewBox", `${c[0] - K / 2 - 4} ${c[1] - K / 2 - 4} ${K + 8} ${K + 8}`);
    s.setAttribute("class", "fbmini");
    zelle(s, f, z, true);
    teilZeichnen(s, f, z);
    return s;
  }

  /* ---------- Zeichnen ---------- */
  function umriss(f, t) {
    const [cx, cy] = mitte(f, t);
    if (f === "waben") {
      const r = K / 2 / HX;
      return Array.from({ length: 6 }, (_, k) => {
        const a = (Math.PI / 3) * k + Math.PI / 6;
        return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      });
    }
    return [
      [cx - K / 2, cy - K / 2],
      [cx + K / 2, cy - K / 2],
      [cx + K / 2, cy + K / 2],
      [cx - K / 2, cy + K / 2]
    ];
  }
  function zelle(parent, f, t, on, fill) {
    return el(
      "polygon",
      {
        points: umriss(f, t)
          .map(p => p.map(v => v.toFixed(1)).join(","))
          .join(" "),
        fill: fill || (on ? (BODEN.includes(t.art) ? GRAS : "#fbfaf6") : "#fff"),
        stroke: on ? "#cfc8b8" : "#e4e0d6",
        "stroke-width": on ? 2 : 1.5
      },
      parent
    );
  }
  const P = pts => "M" + pts.map(p => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" L");
  /* ein Teil zeichnen, wie im Spiel: Strecken hellblau, Piste dunkelgrau, Rollwege grau mit gelber Mittellinie, Vorfeld hell */
  function teilZeichnen(parent, f, t) {
    const { wege, knoten } = netzAusKacheln(f, [t], {});
    const breite = w =>
      w.art === "strecke"
        ? w.spur === 2
          ? 46
          : 30
        : w.art === "piste"
          ? 30
          : w.art === "vorfeld"
            ? 30
            : w.art === "platz"
              ? 30
              : w.breit
                ? 18
                : 13;
    const farbe = w =>
      w.art === "strecke"
        ? LUFT
        : w.art === "piste"
          ? PISTE
          : w.art === "vorfeld" || w.art === "gate"
            ? "#e4e4e4"
            : w.art === "platz"
              ? "#fff"
              : BETON;
    for (const k of Object.values(knoten))
      el(
        "circle",
        {
          cx: k.pos[0],
          cy: k.pos[1],
          r: k.art === "luft" ? 17 : k.art === "vorfeld" ? 17 : 10,
          fill: k.art === "luft" ? LUFT : k.art === "vorfeld" ? "#e4e4e4" : BETON
        },
        parent
      );
    for (const w of Object.values(wege)) {
      const b = breite(w) + (w.art === "gate" && w.gross ? 6 : 0);
      el(
        "path",
        {
          d: P(w.pts),
          stroke: farbe(w),
          "stroke-width": b,
          fill: "none",
          "stroke-linecap": w.art === "strecke" ? "round" : "butt",
          opacity: w.art === "strecke" ? 0.7 : 1
        },
        parent
      );
      if (w.art === "piste")
        el("path", { d: P(w.pts), stroke: "#fff", "stroke-width": 1.6, "stroke-dasharray": "9 7", fill: "none" }, parent);
      if (w.art === "rollweg") el("path", { d: P(w.pts), stroke: "#f2c200", "stroke-width": 1.4, fill: "none" }, parent);
      if (w.art === "strecke" && w.spur === 2)
        el("path", { d: P(w.pts), stroke: "#fff", "stroke-width": 1.4, "stroke-dasharray": "6 5", fill: "none" }, parent);
      if (w.art === "platz") {
        const p = w.pts[0];
        el("circle", { cx: p[0], cy: p[1], r: 14, fill: "#fff", stroke: "#555", "stroke-width": 1.6 }, parent);
        txt(parent, p[0], p[1] + 5, "H", { size: 14, cls: "sans", bold: true, fill: "#555" });
      }
      if (w.station && w.art === "strecke") {
        const p = w.pts[w.pts.length - 1];
        el("circle", { cx: p[0], cy: p[1], r: 6, fill: w.sprung ? "#d8343a" : "#2f6fd1", stroke: "#fff", "stroke-width": 1.5 }, parent);
      }
    }
  }
  function namenZeichnen(f, ks) {
    const bisher = new Set();
    for (const t of ks) {
      const nm = t.ort || t.flughafen;
      if (!nm || bisher.has(nm)) continue;
      bisher.add(nm);
      const c = mitte(f, t);
      txt(svg, c[0], c[1] - K * 0.32, nm, { size: 15, halo: 3, fill: t.ort ? (t.sprung ? "#b02020" : "#2a5a96") : "#333" });
    }
  }
  function draw() {
    svg.innerHTML = "";
    if (data.form === "strecke") return drawStrecke();
    const f = kForm(),
      Z = FB.zellen(f),
      ks = data.kacheln,
      Mk = new Map(ks.map(t => [t.x + "," + t.y, t]));
    const pts = Z.flatMap(t => umriss(f, t)),
      x0 = Math.min(...pts.map(p => p[0])) - 8,
      y0 = Math.min(...pts.map(p => p[1])) - 8,
      x1 = Math.max(...pts.map(p => p[0])) + 8,
      y1 = Math.max(...pts.map(p => p[1])) + 8;
    svg.setAttribute("viewBox", `${x0} ${y0} ${x1 - x0} ${y1 - y0}`);
    el("rect", { x: x0, y: y0, width: x1 - x0, height: y1 - y0, fill: "#fff" }, svg);
    for (const z of Z) {
      const t = Mk.get(z.x + "," + z.y);
      zelle(svg, f, t || z, !!t).dataset.xy = z.x + "," + z.y;
    }
    for (const t of ks) teilZeichnen(svg, f, t);
    for (const t of ks)
      for (const d of FB.offen(f, ks, t)) {
        const E = kante(f, t, d);
        el("circle", { cx: E[0], cy: E[1], r: 7, fill: "#e74c3c", stroke: "#fff", "stroke-width": 2 }, svg);
      }
    gateNamen(f, ks);
    namenZeichnen(f, ks);
    for (const o of data.orte || []) {
      const c = mitte(f, o);
      txt(svg, c[0], c[1] + 8, o.icon || "🏠", { size: K * 0.3 });
      txt(svg, c[0], c[1] + K * 0.32, o.name, { size: 13, halo: 3 });
    }
    (data.stoerungen || []).forEach((st, k) => {
      if (st.x == null) return;
      const c = mitte(f, st);
      el("circle", { cx: c[0], cy: c[1], r: K * 0.4, fill: "none", stroke: "#d8343a", "stroke-width": 3, "stroke-dasharray": "8 5" }, svg);
      txt(svg, c[0], c[1] - K * 0.18, `${STOER_ICON[st.art] || "⚠"} ${k + 1}`, { size: 20, bold: true, fill: "#d8343a", halo: 3 });
    });
    /* fremde Teile grau zudecken */
    if (teilFn)
      for (const z of Z)
        if (!teilFn(z)) {
          const g = zelle(svg, f, z, false, "#9a9a9a");
          g.setAttribute("opacity", "0.35");
          g.style.pointerEvents = "none";
        }
    check();
  }
  /* Gate-Buchstaben so, wie sie im Spiel heissen */
  function gateNamen(f, ks) {
    if (!ks.length) return;
    const { wege } = netzAusKacheln(f, ks, {});
    for (const w of Object.values(wege))
      if (w.art === "gate") txt(svg, w.pts[0][0], w.pts[0][1] + 4, w.gate || "", { size: 12, cls: "sans", bold: true, fill: "#333" });
  }
  function drawStrecke() {
    const ks = streckeZuKacheln(data.abschnitte),
      f = "kachel";
    if (!ks.length) return check();
    const x1 = (Math.max(...ks.map(t => t.x)) + 1) * K + 8,
      y0 = (Math.min(...ks.map(t => t.y)) - 0.5) * K - 8,
      y1 = (Math.max(...ks.map(t => t.y)) + 0.5) * K + 8;
    svg.setAttribute("viewBox", `-8 ${y0} ${x1 + 8} ${y1 - y0}`);
    el("rect", { x: -8, y: y0, width: x1 + 8, height: y1 - y0, fill: "#fff" }, svg);
    for (const t of ks) zelle(svg, f, t, true);
    for (const t of ks) teilZeichnen(svg, f, t);
    gateNamen(f, ks);
    namenZeichnen(f, ks);
    for (const o of data.orte || []) {
      const c = mitte(f, o);
      txt(svg, c[0], c[1] + 8, o.icon || "🏠", { size: K * 0.3 });
      txt(svg, c[0], c[1] + K * 0.32, o.name, { size: 13, halo: 3 });
    }
    (data.stoerungen || []).forEach((st, k) => {
      if (st.x == null) return;
      const c = mitte(f, st);
      el("circle", { cx: c[0], cy: c[1], r: K * 0.4, fill: "none", stroke: "#d8343a", "stroke-width": 3, "stroke-dasharray": "8 5" }, svg);
      txt(svg, c[0], c[1] - K * 0.18, `${STOER_ICON[st.art] || "⚠"} ${k + 1}`, { size: 20, bold: true, fill: "#d8343a", halo: 3 });
    });
    check();
  }

  /* ---------- Antippen (Kachel/Waben) ---------- */
  svg.onclick = e => {
    if (data.form === "strecke") return;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const q = pt.matrixTransform(svg.getScreenCTM().inverse()),
      f = kForm();
    let best = null;
    for (const z of FB.zellen(f)) {
      const c = mitte(f, z),
        d = Math.hypot(c[0] - q.x, c[1] - q.y);
      if (!best || d < best.d) best = { z, d };
    }
    if (!best || best.d > K * 0.6) return;
    if (teilFn && !teilFn(best.z)) return say("Hier baut jemand anderes. Dein Teil ist nicht grau.", "bad");
    const { x, y } = best.z,
      t = data.kacheln.find(k => k.x === x && k.y === y);
    if (tool === "teil") {
      const T = FB.TEILE[f].find(u => u.id === teil),
        e0 = t && FB.erkenne(f, t);
      data.kacheln = e0 && e0.teil.id === teil ? FB.drehe(f, data.kacheln, x, y) : FB.lege(f, data.kacheln, x, y, T, 0);
      const neu = data.kacheln.find(k => k.x === x && k.y === y);
      /* neuer Flughafen bekommt einen Namen */
      if (!t && BODEN.includes(neu.art)) {
        const fh = FB.flughafenVon(f, data.kacheln, neu);
        if (fh && !fh.kacheln.some(k => k.flughafen)) {
          const schon = FB.orte(data).flughaefen;
          data.kacheln = FB.benenneFlughafen(f, data.kacheln, neu, neuerName(FH_NAMEN, schon));
        }
      }
      flugzeugListe();
    } else if (tool === "ort") {
      if (t) return say("Ein Ort kommt auf eine leere Kachel.", "bad");
      data.orte = data.orte || [];
      const da = data.orte.findIndex(o => o.x === x && o.y === y);
      if (da >= 0) data.orte.splice(da, 1);
      else {
        const nm = prompt("Name des Orts (z. B. Bauernhof, Schule, Kirche):", HAUS_NAMEN[data.orte.length % HAUS_NAMEN.length]);
        if (!nm || !nm.trim()) return;
        data.orte.push({ name: nm.trim(), x, y });
      }
    } else if (tool === "stoerort") {
      const st = (data.stoerungen || [])[stoerIdx];
      if (!st) return;
      if (!t) return say("Die Störung kommt auf eine Strecke oder eine Piste.", "bad");
      const piste = ["piste", "pistenende", "kurzpiste"].includes(t.art),
        luft = LUFT_ARTEN.includes(t.art);
      if (st.art === "sperrung" && !piste) return say("Eine Sperrung kommt auf eine Piste.", "bad");
      if (st.art !== "sperrung" && !luft) return say("Gewitter und Vögel kommen auf eine Strecke in der Luft.", "bad");
      st.x = x;
      st.y = y;
      tool = "teil";
      tools();
      stoerListe();
    } else if (!t) return;
    else if (tool === "weg") data.kacheln = data.kacheln.filter(k => k !== t);
    else if (tool === "name") {
      if (t.art === "ort") {
        const nm = prompt(t.sprung ? "Name des Sprungplatzes:" : "Wohin geht es hier hinaus? (z. B. Richtung Paris)", t.ort || "");
        if (nm && nm.trim()) t.ort = nm.trim();
      } else if (BODEN.includes(t.art)) {
        const fh = FB.flughafenVon(f, data.kacheln, t);
        if (["piste", "pistenende", "kurzpiste"].includes(t.art)) {
          const nm = prompt("Nummer der Piste (leer = von selbst):", t.name || "");
          if (nm === null) return;
          if (nm.trim()) t.name = nm.trim();
          else delete t.name;
        } else {
          const nm = prompt("Name des Flughafens:", (fh && fh.name) || "");
          if (nm && nm.trim()) data.kacheln = FB.benenneFlughafen(f, data.kacheln, t, nm.trim());
        }
      } else if (t.art === "strecke") {
        const nm = prompt("Nummer der Strecke (leer = von selbst):", t.name || "");
        if (nm === null) return;
        if (nm.trim()) t.name = nm.trim();
        else delete t.name;
      } else return say("Kreuzung und Platz H haben keinen eigenen Namen.", "bad");
      flugzeugListe();
    } else if (tool === "spur") {
      if (t.art !== "strecke") return say("Zweispurig geht nur bei Strecke und Kurve.", "bad");
      if (t.spur === 2) delete t.spur;
      else t.spur = 2;
    } else if (tool === "breit") {
      if (["rollweg", "rollkreuzung", "pistenende"].includes(t.art)) t.breit = !t.breit || undefined;
      else if (["vorfeld", "gate"].includes(t.art)) t.gross = !t.gross || undefined;
      else return say("Breit geht bei Rollweg und Pistenende, gross bei Vorfeld und Gate.", "bad");
      if (!t.breit) delete t.breit;
      if (!t.gross) delete t.gross;
    } else if (tool === "halte") {
      if (!["pistenende", "kurzpiste"].includes(t.art))
        return say("Eine Haltelinie gibt es beim Pistenende und bei der kurzen Piste.", "bad");
      if (t.ort) delete t.ort;
      else t.ort = "Haltelinie " + (t.name || prompt("Haltelinie vor welcher Piste? (Nummer)", "2") || "2");
      flugzeugListe();
    }
    draw();
  };

  /* ---------- Strecke: Abschnitte ---------- */
  function streckeListe() {
    const box = $("fbstrecke");
    box.innerHTML = "";
    if (data.form !== "strecke") return;
    const A = data.abschnitte,
      n = A.length;
    const namen = art =>
      A.filter(a => a[0] === art || (art === "piste" && a[0] === "kurzpiste") || (art === "kurzpiste" && a[0] === "piste")).map(a =>
        a[0] === "piste" ? a[2] : a[1]
      );
    const neu = (art, alt) =>
      art === "strecke"
        ? ["strecke", 2]
        : art === "piste"
          ? ["piste", 2, alt || neuerName(FH_NAMEN, namen("piste"))]
          : art === "kurzpiste"
            ? ["kurzpiste", alt || neuerName(FH_NAMEN.slice(5).concat(FH_NAMEN), namen("piste"))]
            : ["sprung", alt || neuerName(SPRUNG_NAMEN, namen("sprung"))];
    const nameVon = ab => (ab[0] === "piste" ? ab[2] : ab[0] === "strecke" ? null : ab[1]);
    A.forEach((ab, i) => {
      const rand = i === 0 || i === n - 1,
        art = ab[0],
        row = h("div", { class: "nbfz fbab" }),
        lang = art === "strecke" || art === "piste";
      row.innerHTML = `<b>${i + 1}.</b>
        ${
          rand
            ? `<span>Ein-/Ausflug</span>`
            : `<select class="fbart" aria-label="Art">${ABSCHNITTE.map(([id, nm]) => `<option value="${id}"${id === art ? " selected" : ""}>${nm}</option>`).join("")}</select>`
        }
        ${nameVon(ab) !== null ? `<input class="fbname" value="${esc(nameVon(ab))}" maxlength="20" aria-label="Name">` : ""}
        ${lang ? `<label>Länge <input class="fblang" type="number" min="${art === "piste" ? 2 : 1}" max="10" value="${ab[1] || 1}"> Kacheln</label>` : ""}
        ${art === "piste" ? `<label><input type="checkbox" class="fbhalte"${ab[3] && ab[3].halte ? " checked" : ""}> Haltelinie</label><label><input type="checkbox" class="fbgross"${ab[3] && ab[3].gross ? " checked" : ""}> Gate A gross</label>` : ""}
        ${rand ? "" : `<button type="button" class="small fbx" aria-label="Abschnitt entfernen">✕</button>`}`;
      if (row.querySelector(".fbart"))
        row.querySelector(".fbart").onchange = e => {
          A[i] = neu(e.target.value, nameVon(ab));
          alles();
        };
      const upd = () => {
        const nm = row.querySelector(".fbname") && row.querySelector(".fbname").value.trim();
        if (nm) {
          if (art === "piste") A[i][2] = nm;
          else A[i][1] = nm;
        }
        if (row.querySelector(".fblang"))
          A[i][1] = Math.max(art === "piste" ? 2 : 1, Math.min(10, +row.querySelector(".fblang").value || 1));
        if (art === "piste") {
          const o = {};
          if (row.querySelector(".fbhalte").checked)
            o.halte = "Haltelinie " + (A.slice(0, i).filter(a => a[0] === "piste" || a[0] === "kurzpiste").length + 2);
          if (row.querySelector(".fbgross").checked) Object.assign(o, { gross: true, breit: true });
          if (Object.keys(o).length) A[i][3] = o;
          else A[i].length = 3;
        }
        draw();
        flugzeugListe();
      };
      row.querySelectorAll("input,select:not(.fbart)").forEach(x => (x.onchange = upd));
      if (row.querySelector(".fbx"))
        row.querySelector(".fbx").onclick = () => {
          A.splice(i, 1);
          alles();
        };
      box.appendChild(row);
    });
    const add = h("div", { class: "opts" });
    for (const [id, nm] of ABSCHNITTE) {
      const b = h("button", { type: "button", class: "small" });
      b.textContent = "+ " + nm;
      b.onclick = () => {
        A.splice(A.length - 1, 0, neu(id));
        alles();
      };
      add.appendChild(b);
    }
    box.appendChild(add);
  }

  /* ---------- Flughäfen: Schlepper ---------- */
  function flughafenListe(fhs) {
    const box = $("fbfh");
    box.innerHTML = "";
    if (!fhs.length) return;
    for (const k of Object.keys(data.flughaefen)) if (!fhs.includes(k)) delete data.flughaefen[k];
    const row = h("div", { class: "nbfz" });
    row.innerHTML =
      "<b>Schlepper:</b> " +
      fhs
        .map(n => {
          const v = (data.flughaefen[n] && data.flughaefen[n].schlepper) ?? 2;
          return `<label>${esc(n)} <select data-n="${esc(n)}">${[0, 1, 2, 3].map(k => `<option${k === v ? " selected" : ""}>${k}</option>`).join("")}</select></label>`;
        })
        .join(" ");
    row.querySelectorAll("select").forEach(s => (s.onchange = () => ((data.flughaefen[s.dataset.n] = { schlepper: +s.value }), check())));
    box.appendChild(row);
  }

  /* ---------- Flugzeuge ---------- */
  function flugzeugListe() {
    const O = FB.orte(data),
      box = $("nbfz"),
      typen = Object.keys(opts.TYP);
    flughafenListe(O.flughaefen);
    box.innerHTML = "";
    if (!data.flugzeuge.length) box.innerHTML = `<p class="meta">Noch kein Flugzeug.</p>`;
    data.flugzeuge.forEach((z, k) => {
      if (!O.start.includes(z.start)) z.start = O.start[k % O.start.length] || "";
      if (!O.ziel.includes(z.ziel)) z.ziel = O.ziel.find(o => o !== z.start) || "";
      z.halte = (z.halte || []).filter(o => O.sprung.includes(o));
      if (!z.halte.length) delete z.halte;
    });
    data.flugzeuge.forEach((z, k) => {
      const row = h("div", { class: "nbfz" }),
        klein = opts.TYP[z.typ] && opts.TYP[z.typ].klein,
        einflug = !/ [A-Z]$/.test(z.start) && !z.start.startsWith("Haltelinie"),
        opt = (list, cur, nm) =>
          list.map(o => `<option value="${esc(o)}"${o === cur ? " selected" : ""}>${esc(nm ? nm(o) : o)}</option>`).join("");
      row.innerHTML = `<input class="nbid" value="${esc(z.id || "")}" maxlength="14" aria-label="Name">
        <select class="nbtyp" aria-label="Art">${opt(typen, z.typ, t => opts.TYP[t].icon + " " + opts.TYP[t].name)}</select>
        <label>von <select class="nbstart">${opt(O.start, z.start)}</select></label>
        <label>nach <select class="nbziel">${opt(O.ziel, z.ziel)}</select></label>
        ${einflug ? `<label>Tempo <select class="nbv">${[100, 200, 300, 400, 500].map(v => `<option${v === (z.v || 400) ? " selected" : ""}>${v}</option>`).join("")}</select> km/h</label>` : ""}
        ${klein && O.sprung.length ? `<span class="nbhalte">Springer: ${O.sprung.map(o => `<label><input type="checkbox" value="${esc(o)}"${(z.halte || []).includes(o) ? " checked" : ""}>${esc(o)}</label>`).join(" ")}</span>` : ""}
        <label>ab Minute <input class="nbab" type="number" min="0" max="60" value="${z.ab || 0}"></label>
        <label>Wunsch <input class="nbw" type="number" min="1" max="200" value="${z.wunsch || ""}" placeholder="auto"> Min.</label>
        <button type="button" class="small nbx" aria-label="Flugzeug entfernen">✕</button>`;
      row.querySelector(".nbid").oninput = e => (z.id = e.target.value);
      row.querySelector(".nbtyp").onchange = e => ((z.typ = e.target.value), flugzeugListe(), check());
      row.querySelector(".nbstart").onchange = e => ((z.start = e.target.value), flugzeugListe(), check());
      row.querySelector(".nbziel").onchange = e => ((z.ziel = e.target.value), check());
      if (row.querySelector(".nbv")) row.querySelector(".nbv").onchange = e => (z.v = +e.target.value);
      row.querySelector(".nbab").oninput = e => {
        z.ab = +e.target.value || undefined;
        if (!z.ab) delete z.ab;
      };
      row.querySelector(".nbw").oninput = e => (z.wunsch = +e.target.value || undefined);
      row.querySelectorAll(".nbhalte input").forEach(
        c =>
          (c.onchange = () => {
            z.halte = [...row.querySelectorAll(".nbhalte input:checked")].map(x => x.value);
            check();
          })
      );
      row.querySelector(".nbx").onclick = () => {
        data.flugzeuge.splice(k, 1);
        flugzeugListe();
        check();
      };
      box.appendChild(row);
    });
  }
  /* ---------- Stufe 3: Reisende, Störungen, Startzeit ---------- */
  function reiseListe() {
    const box = $("fbreise"),
      orte = FB.reiseOrte(data),
      opt = (cur, leer) =>
        (leer ? `<option value="">–</option>` : "") + orte.map(o => `<option${o === cur ? " selected" : ""}>${esc(o)}</option>`).join("");
    data.reisende = data.reisende || [];
    box.innerHTML = data.reisende.length ? "" : `<p class="meta">Noch niemand.</p>`;
    data.reisende.forEach((p, k) => {
      const row = h("div", { class: "nbfz" });
      row.innerHTML = `🧍 <input class="fbrn" value="${esc(p.name || "")}" maxlength="16" aria-label="Name">
        <label>von <select class="fbrv">${opt(p.von)}</select></label>
        <label>umsteigen in <select class="fbru">${opt(p.ueber, true)}</select></label>
        <label>nach <select class="fbrz">${opt(p.nach)}</select></label>
        <button type="button" class="small nbx" aria-label="Person entfernen">✕</button>`;
      row.querySelector(".fbrn").oninput = e => (p.name = e.target.value);
      row.querySelector(".fbrv").onchange = e => (p.von = e.target.value);
      row.querySelector(".fbru").onchange = e => (e.target.value ? (p.ueber = e.target.value) : delete p.ueber);
      row.querySelector(".fbrz").onchange = e => (p.nach = e.target.value);
      row.querySelector(".nbx").onclick = () => (data.reisende.splice(k, 1), reiseListe());
      box.appendChild(row);
    });
  }
  $("fbreiseadd").onclick = () => {
    const orte = FB.reiseOrte(data);
    if (orte.length < 2) return say("Zuerst einen Flughafen und einen Ort zum Ein- oder Ausfliegen bauen.", "bad");
    const namen = ["Frau Rossi", "Nils", "Aylin", "Herr Keller", "Mia", "Jonas", "Lou", "Ben"];
    data.reisende = data.reisende || [];
    data.reisende.push({ name: namen[data.reisende.length % namen.length], von: orte[0], nach: orte[orte.length - 1] });
    reiseListe();
  };
  function stoerListe() {
    const box = $("fbstoer"),
      fhs = FB.orte(data).flughaefen;
    data.stoerungen = data.stoerungen || [];
    box.innerHTML = data.stoerungen.length ? "" : `<p class="meta">Keine Störungen – alles läuft nach Plan.</p>`;
    const arten = data.form === "strecke" ? ARTEN.filter(a => a[0] === "verspaetung" || a[0] === "nebel") : ARTEN;
    data.stoerungen.forEach((st, k) => {
      const row = h("div", { class: "nbfz" }),
        opt = (list, cur) => list.map(([v, n]) => `<option value="${esc(v)}"${v === cur ? " selected" : ""}>${esc(n)}</option>`).join(""),
        gr = (GRUENDE[st.art] || []).map(g => `<option>${esc(g)}</option>`).join("");
      const zeit = `<label>ab <input class="fbsv" type="number" min="0" max="120" value="${st.von || 0}"> bis <input class="fbsb" type="number" min="1" max="200" value="${st.bis || 5}"> Min.</label>`;
      const ort =
        st.art === "verspaetung"
          ? `<label>Flugzeug <select class="fbsz">${data.flugzeuge.map(z => `<option${z.id === st.flugzeug ? " selected" : ""}>${esc(z.id)}</option>`).join("")}</select></label>
             <label>um <input class="fbsm" type="number" min="1" max="30" value="${st.min || 2}"> Min.</label>`
          : st.art === "nebel"
            ? `<label>Flughafen <select class="fbsf">${fhs.map(n => `<option${n === st.flughafen ? " selected" : ""}>${esc(n)}</option>`).join("")}</select></label>${zeit}`
            : `<button type="button" class="small fbso" title="Ort auf der Karte wählen">📍 ${st.x != null ? "Ort ✓" : "Ort wählen"}</button>${zeit}`;
      row.innerHTML = `<b>${k + 1}</b> <select class="fbsa">${opt(arten, st.art)}</select>
        <input class="fbsg" list="fbsgl${k}" value="${esc(st.grund || "")}" maxlength="50" placeholder="Grund" aria-label="Grund"><datalist id="fbsgl${k}">${gr}</datalist>
        ${ort}
        <button type="button" class="small nbx" aria-label="Störung entfernen">✕</button>`;
      const q = c => row.querySelector(c);
      q(".fbsa").onchange = e => {
        st.art = e.target.value;
        st.grund = GRUENDE[st.art][0];
        if (st.art === "verspaetung") st.flugzeug = st.flugzeug || (data.flugzeuge[0] || {}).id;
        if (st.art === "nebel") st.flughafen = st.flughafen || fhs[0];
        if (st.art === "sperrung" || st.art === "nebel" || st.art === "verspaetung") (delete st.x, delete st.y);
        stoerListe();
        draw();
      };
      q(".fbsg").oninput = e => (st.grund = e.target.value);
      if (q(".fbsz")) q(".fbsz").onchange = e => (st.flugzeug = e.target.value);
      if (q(".fbsf")) q(".fbsf").onchange = e => (st.flughafen = e.target.value);
      if (q(".fbsm")) q(".fbsm").oninput = e => (st.min = +e.target.value || 1);
      if (q(".fbsv")) q(".fbsv").oninput = e => (st.von = +e.target.value || 0);
      if (q(".fbsb")) q(".fbsb").oninput = e => (st.bis = +e.target.value || 1);
      if (q(".fbso"))
        q(".fbso").onclick = () => {
          stoerIdx = k;
          tool = "stoerort";
          tools();
          say(`Tippe auf die ${st.art === "sperrung" ? "Piste" : "Strecke"} für Störung ${k + 1}.`);
        };
      q(".nbx").onclick = () => {
        data.stoerungen.splice(k, 1);
        stoerListe();
        draw();
      };
      box.appendChild(row);
    });
    $("fbuhr").value = data.uhr || "";
  }
  $("fbuhr").oninput = e => (data.uhr = /^\d{1,2}:\d{2}$/.test(e.target.value.trim()) ? e.target.value.trim() : undefined);
  $("fbstoeradd").onclick = () => {
    data.stoerungen = data.stoerungen || [];
    data.stoerungen.push(
      data.form === "strecke"
        ? { art: "verspaetung", flugzeug: (data.flugzeuge[0] || {}).id, min: 2, grund: GRUENDE.verspaetung[0] }
        : { art: "gewitter", grund: GRUENDE.gewitter[0], von: 3, bis: 8 }
    );
    stoerListe();
  };
  const NAMEN_F = ["Säntis", "Pilatus", "Léman", "Aare", "Rigi", "Piccolo", "Gurten", "Jura"];
  $("nbadd").onclick = () => {
    const O = FB.orte(data),
      n = data.flugzeuge.length,
      gates = O.start.filter(s => / [A-Z]$/.test(s));
    const start = gates[n % Math.max(1, gates.length)] || O.start[0] || "";
    data.flugzeuge.push({
      id: NAMEN_F[n % NAMEN_F.length],
      typ: "A320",
      start,
      ziel: O.start.find(o => !/ [A-Z]$/.test(o)) || O.ziel.find(o => o !== start) || ""
    });
    flugzeugListe();
    check();
  };

  /* ---------- Prüfen, Ausprobieren, Speichern ---------- */
  function level() {
    const lv = FB.alsLevel(data);
    if (data.form !== "strecke" && !lv.kacheln.length) return { level: null, errors: ["Noch keine Kacheln gelegt."] };
    const L = formLevel(lv),
      errors = L.errors.slice();
    if (data.form !== "strecke") {
      const offen = data.kacheln.reduce((s, t) => s + FB.offen(kForm(), data.kacheln, t).length, 0);
      if (offen) errors.unshift(`${offen} offene ${offen === 1 ? "Ende" : "Enden"} (rote Punkte): dort fehlt ein Stück.`);
    }
    if (!Object.keys(L.flughaefen).length) errors.push("Es gibt noch keinen Flughafen.");
    if (!data.flugzeuge.length) errors.push("Es gibt noch kein Flugzeug.");
    data.flugzeuge.forEach(z => z.start === z.ziel && !(z.halte || []).length && errors.push(`${z.id}: Start und Ziel sind gleich.`));
    if (!errors.length && opts.pruefe) errors.push(...opts.pruefe({ ...L, start: L.start || 480 }));
    return { level: errors.length ? null : L, errors: [...new Set(errors)] };
  }
  function check() {
    const { level: L, errors } = level();
    const n =
      data.form === "strecke"
        ? data.abschnitte.length + " Abschnitte"
        : data.kacheln.length + (data.form === "waben" ? " Waben" : " Kacheln");
    $("nbinfo").textContent = errors.length
      ? "⚠ " + errors.slice(0, 4).join(" · ")
      : `✓ ${n}, ${Object.keys(L.flughaefen).length} Flughäfen, ${data.flugzeuge.length} Flugzeuge – bereit zum Ausprobieren.`;
    return errors.length ? null : L;
  }
  async function zeiten(quiet) {
    if (!check()) {
      say("Zuerst die Fehler beheben (siehe unter der Baufläche).", "bad");
      return false;
    }
    say("Ich rechne die Wunschzeiten …");
    await new Promise(r => setTimeout(r, 60));
    const res = await opts.rechne(data);
    if (!res || res.fehler) {
      say(res && res.fehler ? res.fehler : "Ich finde keine Lösung, in der alle ankommen.", "bad");
      return false;
    }
    res.wunsch.forEach((w, k) => w && (data.flugzeuge[k].wunsch = w));
    flugzeugListe();
    if (!quiet) say("Wunschzeiten: " + res.text, "good");
    return true;
  }
  $("nbzeit").onclick = () => zeiten();
  $("nbtest").onclick = async () => {
    if (!check()) return say("Zuerst die Fehler beheben (siehe unter der Baufläche).", "bad");
    if (data.flugzeuge.some(z => !z.wunsch) && !(await zeiten(true))) return;
    opts.onTest(JSON.parse(JSON.stringify(data)));
  };
  $("nbsave").onclick = async () => {
    if (!data.name) data.name = "Mein Flughafen";
    if (check() && data.flugzeuge.some(z => !z.wunsch)) await zeiten(true);
    opts.onSave(JSON.parse(JSON.stringify(data)));
  };
  $("nbtext").onclick = () => {
    const b = $("nbtxtbox");
    b.hidden = !b.hidden;
    $("nbtxt").value = FB.toText(data);
  };
  $("nbtxtok").onclick = () => {
    try {
      data = FB.fromText($("nbtxt").value);
      data.flugzeuge = data.flugzeuge || [];
      data.flughaefen = data.flughaefen || {};
      alles();
      say("Übernommen.", "good");
    } catch (e) {
      say("Das geht nicht: " + e.message, "bad");
    }
  };
  if ($("nbdel")) $("nbdel").onclick = () => confirm("Diese eigene Flugwelt wirklich löschen?") && opts.onDelete();
  $("nbneu").onclick = () => {
    if (!confirm("Alles wegräumen und leer anfangen?")) return;
    data = FB.leer(data.form);
    alles();
  };
  $("nbzu").onclick = () => (slot.innerHTML = "");
  function alles() {
    felder();
    formen();
    tools();
    streckeListe();
    draw();
    flugzeugListe();
    reiseListe();
    stoerListe();
  }
  alles();
  slot.scrollIntoView({ behavior: "smooth", block: "start" });
  /* für «Gemeinsam bauen»: Stand lesen und einen fremden Stand übernehmen */
  return {
    offen: () => document.body.contains(svg),
    markiere(fn) {
      teilFn = fn;
      draw();
    },
    getData: () => data,
    setData(d) {
      data = JSON.parse(JSON.stringify(d));
      data.flugzeuge = data.flugzeuge || [];
      alles();
    }
  };
}

const HAUS_NAMEN = ["Bauernhof", "Schule", "Kirche", "Zeltplatz", "Bahnhof", "Schwimmbad"];
const STOER_ICON = { gewitter: "⛈", voegel: "🐦", sperrung: "🚧", nebel: "🌫", verspaetung: "⏱" };
const ARTEN = [
  ["gewitter", "Gewitter (Strecke zu)"],
  ["voegel", "Vogelschwarm (Strecke zu)"],
  ["sperrung", "Piste gesperrt"],
  ["nebel", "Nebel am Flughafen"],
  ["verspaetung", "Flugzeug verspätet"]
];
const GRUENDE = {
  gewitter: ["Gewitter", "Das Gewitter zieht weiter", "Hagel"],
  voegel: ["Vogelschwarm", "Störche ziehen nach Süden"],
  sperrung: ["Schneeräumung", "Ölfleck auf der Piste", "Reparatur"],
  nebel: ["Nebel", "Dichter Herbstnebel"],
  verspaetung: ["Gegenwind", "Gepäck kommt zu spät", "Viele Reisende steigen ein"]
};
function fbStyle() {
  if (document.getElementById("ffbstyle")) return;
  const s = document.createElement("style");
  s.id = "ffbstyle";
  s.textContent = `
  .fbau .fbmini{width:22px;height:22px;vertical-align:middle}
  .fbau .fbdoppel{flex-basis:100%;margin:4px 0 0}
  .fbau #fbform [aria-pressed=true]{background:#ffd23a}
  .fbau .fbab input.fbname{width:8em}
  .fbau .fbab input[type=number]{width:3.5em}
  .fbau #nbsvg{min-width:560px}`;
  document.head.appendChild(s);
}
