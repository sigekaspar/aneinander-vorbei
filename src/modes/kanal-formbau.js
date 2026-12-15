/* Schiffswelt bauen in den drei Formen wie die Strasse: Strecke, Kachel, Waben.
   Kachel/Waben: Teil wählen, auf ein Feld des Rasters tippen → es liegt dort und dreht sich von selbst passend.
   Nochmals antippen dreht es weiter. Mit den Werkzeugen Namen geben, Wasserart wechseln, Ausweichstelle,
   Strömung / untere Seite umdrehen. Strecke: Abschnitte von links nach rechts zusammenstellen. */
import * as FB from "../engine/kanalformbau.js";
import { formLevel, netzAusKacheln, streckeZuKacheln, KACHEL, wasserBreite as wb } from "../engine/kanalform.js";
import { mitte, kante } from "../engine/bahnform.js";
import { ART } from "../engine/kanal.js";
import { $, h, esc, say } from "../ui.js";
import { el, txt } from "../draw/pen.js";
import { addStyle } from "./netzbau.js";

const K = KACHEL,
  HX = Math.sqrt(3) / 2,
  WASSER = "#bfe0f5",
  UFER = "#7fb3d5";
const FORMEN = [
  ["strecke", "Normal", "ein Wasserweg, hin und her"],
  ["kachel", "Kachel", "alles in Quadraten"],
  ["waben", "Wabe", "alles in Waben"]
];
const ABSCHNITTE = [
  ["kanal", "Kanal"],
  ["fluss", "Fluss"],
  ["seekanal", "Seekanal"],
  ["see", "See"],
  ["meer", "Meer"],
  ["ausweiche", "Ausweichstelle"],
  ["halt", "Anlegestelle"],
  ["schleuse", "Schleuse"],
  ["doppelschleuse", "Doppelschleuse"]
];
const MIT_NAME = ["halt", "schleuse", "doppelschleuse"];
const NAMEN = ["Kembs", "Breisach", "Iffezheim", "Uelzen", "Minden", "Kiel", "Gatún", "Brunsbüttel"];

/* opts: { slot, data, own, TYP, pruefe(level) → Fehler, rechne(data) → Promise<{wunsch, text} | {fehler}>, onTest, onSave, onDelete } */
export function openKanalFormBau(opts) {
  const { slot } = opts;
  /* Gemeinsam bauen in Teilen: teilFn(zelle) → gehört die Zelle zu meinem Teil? (null = überall) */
  let teilFn = null;
  let data = JSON.parse(JSON.stringify(opts.data || FB.vorlage("kachel")));
  data.schiffe = data.schiffe || [];
  data.wasser = data.wasser || {};
  let teil = "gerade",
    tool = "teil",
    stoerIdx = 0;
  slot.innerHTML = `<section class="box netzbau fbau"><h2 class="hand">Eigenes Level bauen · Wasser</h2>
    <div class="nbtools" id="fbform"></div>
    <p class="meta" id="fbhilfe"></p>
    <div class="nbrow"><label>Name <input id="nbname" maxlength="40"></label><label class="grow">Geschichte <input id="nbstory" maxlength="300"></label></div>
    <div class="nbtools" id="nbtools"></div>
    <div id="fbstrecke"></div>
    <div class="nbwrap"><svg id="nbsvg" role="img" aria-label="Baufläche"></svg></div>
    <p class="meta" id="nbinfo"></p>
    <div id="fbschleusen"></div>
    <h3 class="hand">Schiffe</h3>
    <div id="nbfz"></div>
    <div class="opts"><button type="button" id="nbadd">+ Schiff</button><button type="button" id="nbaddks">+ Kontrollschiff</button></div>
    <div id="fbmehr">
      <h3 class="hand">Reisende</h3>
      <p class="meta">Wer will von wo nach wo? Reisende steigen in ein Schiff, das in ihrem Hafen hält und noch zu ihrem Ziel fährt.</p>
      <div id="fbreise"></div>
      <div class="opts"><button type="button" id="fbreiseadd" class="small">+ Reisende Person</button></div>
      <h3 class="hand">Störungen und Durchsagen</h3>
      <p class="meta">Zeiten in Minuten nach dem Start. Eine Störung wird 3 Minuten vorher angesagt. Ort: «📍» drücken, dann auf die Kachel tippen.</p>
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
  const neuerName = liste => NAMEN.find(n => !liste.includes(n)) || "Ort " + (liste.length + 1);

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
        const voll = data.form === "strecke" ? data.abschnitte.length > 3 : (data.kacheln || []).length > 0;
        if (voll && !confirm(`Zur Form «${name}» wechseln? Was du gebaut hast, fällt weg (die Schiffe bleiben).`)) return;
        const z = data.schiffe,
          nm = data.name,
          st = data.story;
        data = FB.leer(id);
        Object.assign(data, { schiffe: z, name: nm, story: st, wasser: {} });
        teil = "gerade";
        tool = "teil";
        alles();
      };
      box.appendChild(b);
    }
    $("fbhilfe").textContent =
      data.form === "strecke"
        ? "Ein Wasserweg von links nach rechts, wie «Eine Strasse». 1 Kachel = 15 cm = 5 Felder, 1 Feld pro Runde = 5 km/h. Am Anfang und am Ende ist ein Hafen, dazwischen Kanal, Fluss, See, Ausweichstellen, Anlegestellen und Schleusen."
        : `Teil wählen und auf ${data.form === "waben" ? "eine Wabe" : "eine Kachel"} tippen: Es dreht sich von selbst passend zu den Nachbarn. Nochmals antippen = weiterdrehen. Rote Punkte zeigen offene Enden. 1 ${data.form === "waben" ? "Wabe" : "Kachel"} = 15 cm = 5 Felder. Eine Schleuse ist die ganze ${data.form === "waben" ? "Wabe" : "Kachel"} lang (5 Felder).`;
  }

  /* ---------- Werkzeuge (Kachel/Waben) ---------- */
  function tools() {
    const box = $("nbtools");
    box.innerHTML = "";
    if (data.form === "strecke") return;
    for (const t of FB.TEILE[kForm()]) {
      const b = h("button", { type: "button", class: "small nbart", "aria-pressed": tool === "teil" && teil === t.id });
      b.appendChild(mini(t));
      b.appendChild(document.createTextNode(" " + t.name));
      b.onclick = () => ((tool = "teil"), (teil = t.id), tools());
      box.appendChild(b);
    }
    box.appendChild(h("span", { class: "fbdoppel meta" }, "Ändern:"));
    for (const [t, lab, tip] of [
      ["name", "🏷 Name", "Hafen oder Schleuse antippen: Namen geben. Kanal antippen: Anlegestelle an/aus."],
      ["wasser", "🌊 Wasser", "Antippen: Kanal → Fluss → Seekanal → See → Meer"],
      ["ausweiche", "⇆ Ausweichstelle", "Kanal antippen: breiter (4), dort kommen Schiffe aneinander vorbei"],
      ["richtung", "↔ Strömung / unten", "Fluss: Strömung umdrehen. Schleuse: untere und obere Seite tauschen."],
      [
        "bruecke",
        "🌉 Klappbrücke",
        "Gerades Wasser antippen: Strasse mit Klappbrücke darüber. Hohe Schiffe kommen nur durch, wenn sie offen ist. Nochmals: weg."
      ],
      ["ort", "🏠 Ort", "Leere Kachel antippen: Haus mit Namen (Schulhaus, Bauernhof …). Nochmals: weg."],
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
    if (t.art === "schleuse" || t.art === "doppelschleuse") z.unten = z.arme[1];
    s.setAttribute("viewBox", `${c[0] - K / 2 - 2} ${c[1] - K / 2 - 2} ${K + 4} ${K + 4}`);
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
        fill: fill || (on ? "#fbfaf6" : "#fff"),
        stroke: on ? "#cfc8b8" : "#e4e0d6",
        "stroke-width": on ? 0.8 : 0.6
      },
      parent
    );
  }
  const P = pts => "M" + pts.map(p => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" L");
  /* ein Teil zeichnen: Wasser so breit, wie es Platz hat; Kammern mit Mauern und Toren */
  function teilZeichnen(parent, f, t) {
    const { wege, knoten } = netzAusKacheln(f, [t]);
    const breite = w => (w.art === "kammer" ? (w.schleuse && w.schleuse.breite) || 3 : w.zones ? 4 : (ART[w.art] || ART.kanal).b);
    for (const k of Object.values(knoten)) {
      const b = wb(Math.max((ART[k.art] || ART.kanal).b, 4));
      el("circle", { cx: k.pos[0], cy: k.pos[1], r: b / 2 + 0.6, fill: UFER }, parent);
    }
    for (const w of Object.values(wege)) {
      const b = wb(breite(w));
      if (w.art === "kammer") el("path", { d: P(w.pts), stroke: "#8c8c8c", "stroke-width": b + 3, fill: "none" }, parent);
      else
        el(
          "path",
          { d: P(w.pts), stroke: UFER, "stroke-width": b + 1.2, fill: "none", "stroke-linecap": w.art === "hafen" ? "square" : "butt" },
          parent
        );
    }
    for (const k of Object.values(knoten)) {
      const b = wb(Math.max((ART[k.art] || ART.kanal).b, 4));
      el("circle", { cx: k.pos[0], cy: k.pos[1], r: b / 2, fill: WASSER }, parent);
    }
    for (const w of Object.values(wege)) {
      const b = wb(breite(w));
      el(
        "path",
        {
          d: P(w.pts),
          stroke: w.art === "kammer" ? "#dff0fa" : WASSER,
          "stroke-width": b,
          fill: "none",
          "stroke-linecap": w.art === "hafen" ? "square" : "butt"
        },
        parent
      );
      if (w.art === "kammer") {
        /* Tore: an beiden Enden; unten mit ▼ */
        for (const [i, e] of [
          [0, "a"],
          [w.pts.length - 1, "b"]
        ]) {
          const p = w.pts[i],
            q = w.pts[i === 0 ? 1 : i - 1],
            d = [p[0] - q[0], p[1] - q[1]],
            l = Math.hypot(...d) || 1,
            n = [-d[1] / l, d[0] / l];
          el(
            "line",
            {
              x1: p[0] + (n[0] * b) / 2,
              y1: p[1] + (n[1] * b) / 2,
              x2: p[0] - (n[0] * b) / 2,
              y2: p[1] - (n[1] * b) / 2,
              stroke: "#d0302b",
              "stroke-width": 1.6
            },
            parent
          );
          if (w.schleuse.unten === e) txt(parent, p[0] - (d[0] / l) * 4, p[1] - (d[1] / l) * 4 + 1.3, "▼", { size: 3.6, fill: "#2a6a96" });
        }
      }
      if (w.strom) {
        const a = w.pts[0],
          z = w.pts[w.pts.length - 1],
          [s, e] = w.strom === "b" ? [a, z] : [z, a],
          m = [(s[0] + e[0]) / 2, (s[1] + e[1]) / 2],
          d = [e[0] - s[0], e[1] - s[1]],
          l = Math.hypot(...d) || 1,
          u = [d[0] / l, d[1] / l];
        el(
          "path",
          {
            d: `M${m[0] - u[0] * 5},${m[1] - u[1] * 5} L${m[0] + u[0] * 5},${m[1] + u[1] * 5} M${m[0] + u[0] * 2 - u[1] * 2},${m[1] + u[1] * 2 + u[0] * 2} L${m[0] + u[0] * 5},${m[1] + u[1] * 5} L${m[0] + u[0] * 2 + u[1] * 2},${m[1] + u[1] * 2 - u[0] * 2}`,
            stroke: "#3a78a8",
            "stroke-width": 0.9,
            fill: "none"
          },
          parent
        );
      }
      if (w.zones) {
        const m = w.pts[Math.floor(w.pts.length / 2)];
        txt(parent, m[0], m[1] + 1.4, "⇆", { size: 4.5, fill: "#3a78a8" });
      }
    }
  }
  function namenZeichnen(f, ks, oben) {
    const orte = {};
    ks.forEach(t => {
      const n = t.hafen || t.schleuse;
      if (n) (orte[n] = orte[n] || []).push(mitte(f, t));
    });
    for (const [nm, p] of Object.entries(orte)) {
      const cx = p.reduce((s, q) => s + q[0], 0) / p.length,
        cy = Math.min(...p.map(q => q[1])) - K / 2 + oben;
      txt(svg, cx, cy, nm, { size: 7, halo: 2 });
    }
  }
  function draw() {
    svg.innerHTML = "";
    if (data.form === "strecke") return drawStrecke();
    const f = kForm(),
      Z = FB.zellen(f),
      ks = data.kacheln,
      M = new Map(ks.map(t => [t.x + "," + t.y, t]));
    const pts = Z.flatMap(t => umriss(f, t)),
      x0 = Math.min(...pts.map(p => p[0])) - 4,
      y0 = Math.min(...pts.map(p => p[1])) - 4,
      x1 = Math.max(...pts.map(p => p[0])) + 4,
      y1 = Math.max(...pts.map(p => p[1])) + 4;
    svg.setAttribute("viewBox", `${x0} ${y0} ${x1 - x0} ${y1 - y0}`);
    el("rect", { x: x0, y: y0, width: x1 - x0, height: y1 - y0, fill: "#fff" }, svg);
    for (const z of Z) zelle(svg, f, z, !!M.get(z.x + "," + z.y)).dataset.xy = z.x + "," + z.y;
    for (const t of ks) teilZeichnen(svg, f, t);
    for (const t of ks)
      for (const d of FB.offen(f, ks, t)) {
        const E = kante(f, t, d);
        el("circle", { cx: E[0], cy: E[1], r: 2.6, fill: "#e74c3c", stroke: "#fff", "stroke-width": 0.8 }, svg);
      }
    namenZeichnen(f, ks, 6);
    /* Klappbrücken, Orte und Störungen */
    for (const t of ks)
      if (t.bruecke) {
        const [cx, cy] = mitte(f, t);
        txt(svg, cx, cy + 3, "🌉", { size: 10, cls: "sans" });
        txt(svg, cx, cy + K / 2 - 4, t.bruecke, { size: 4.5, halo: 1.5 });
      }
    for (const o of data.orte || []) {
      const [cx, cy] = mitte(f, o);
      el("rect", { x: cx - 9, y: cy - 5, width: 18, height: 11, rx: 1.5, fill: "#efe6da", stroke: "#b9a68c", "stroke-width": 0.5 }, svg);
      txt(svg, cx, cy - 7, o.name, { size: 5, halo: 1.5 });
    }
    (data.stoerungen || []).forEach((st, k) => {
      if (st.x == null || st.art === "verspaetung") return;
      const [cx, cy] = mitte(f, st);
      el("circle", { cx: cx + K / 2 - 7, cy: cy - K / 2 + 7, r: 5.5, fill: "#fff", stroke: "#cf2059", "stroke-width": 0.9 }, svg);
      txt(svg, cx + K / 2 - 7, cy - K / 2 + 9.3, String(k + 1), { size: 6.5, cls: "sans", bold: true, fill: "#cf2059" });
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
  function drawStrecke() {
    const ks = streckeZuKacheln(data.abschnitte),
      f = "kachel";
    if (!ks.length) return check();
    const x1 = (Math.max(...ks.map(t => t.x)) + 1) * K + 6;
    svg.setAttribute("viewBox", `-6 ${-0.5 * K} ${x1 + 6} ${1.5 * K + 6}`);
    el("rect", { x: -6, y: -0.5 * K, width: x1 + 6, height: 1.5 * K + 6, fill: "#fff" }, svg);
    for (const t of ks) zelle(svg, f, t, true);
    for (const t of ks) teilZeichnen(svg, f, t);
    namenZeichnen(f, ks, -3);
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
    if (tool === "stoerort") {
      const st = (data.stoerungen || [])[stoerIdx];
      if (st) {
        if (!t) return say("Eine Störung gehört auf Wasser.", "bad");
        st.x = x;
        st.y = y;
        if (st.art === "schleuse") st.schleuse = t.schleuse || st.schleuse;
      }
      tool = "teil";
      tools();
      stoerListe();
      draw();
      return;
    }
    if (tool === "ort") {
      data.orte = data.orte || [];
      const o = data.orte.find(q => q.x === x && q.y === y);
      if (o) data.orte = data.orte.filter(q => q !== o);
      else {
        if (t) return say("Ein Ort geht nur auf eine leere Kachel.", "bad");
        const nm = prompt("Name des Orts (z.B. Schulhaus, Bauernhof):", "");
        if (!nm) return;
        data.orte.push({ name: nm.trim().slice(0, 24), x, y });
      }
      draw();
      return;
    }
    if (tool === "bruecke") {
      if (!t || t.art !== "wasser" || t.arme.length !== 2) return say("Eine Klappbrücke geht nur über ein Stück Wasser.", "bad");
      if (t.bruecke) delete t.bruecke;
      else {
        const nm = prompt(
          "Name der Brücke:",
          ["Rheinbrücke", "Kanalbrücke", "Hafenbrücke", "Dorfbrücke"].find(n => !data.kacheln.some(q => q.bruecke === n)) || "Brücke"
        );
        if (!nm) return;
        t.bruecke = nm.trim().slice(0, 24);
      }
      draw();
      return;
    }
    if (tool === "teil") {
      const T = FB.TEILE[f].find(u => u.id === teil),
        e0 = t && FB.erkenne(f, t);
      data.kacheln = e0 && e0.teil.id === teil ? FB.drehe(f, data.kacheln, x, y) : FB.lege(f, data.kacheln, x, y, T, 0);
      const neu = data.kacheln.find(k => k.x === x && k.y === y);
      if (!t && (neu.art === "hafen" || neu.art === "schleuse" || neu.art === "doppelschleuse")) {
        const liste = neu.art === "hafen" ? FB.orte(data) : FB.schleusen(data);
        const nm = prompt(
          neu.art === "hafen" ? "Name des Hafens:" : "Name der Schleuse:",
          neu.art === "hafen"
            ? ["Basel", "Hamburg", "Duisburg", "Hannover", "Mannheim"].find(n => !liste.includes(n)) || "Hafen"
            : neuerName(liste)
        );
        if (nm && nm.trim()) neu[neu.art === "hafen" ? "hafen" : "schleuse"] = nm.trim();
      }
      schiffeListe();
    } else if (!t) return;
    else if (tool === "weg") data.kacheln = data.kacheln.filter(k => k !== t);
    else if (tool === "name") {
      if (t.art === "abzweig" || t.art === "kreuzung") return say("Abzweig und Kreuzung haben keinen Namen.", "bad");
      const feld = t.art === "schleuse" || t.art === "doppelschleuse" ? "schleuse" : "hafen";
      const nm = prompt(
        feld === "schleuse" ? "Name der Schleuse:" : t.art === "hafen" ? "Name des Hafens:" : "Anlegestelle (leer = keine):",
        t[feld] || ""
      );
      if (nm === null) return;
      if (nm.trim()) t[feld] = nm.trim();
      else if (t.art === "wasser") delete t.hafen;
      schiffeListe();
    } else if (tool === "wasser") {
      const arten = FB.WASSERARTEN.map(w => w[0]),
        i = arten.indexOf(t.wasser || "kanal");
      t.wasser = arten[(i + 1) % arten.length];
      if (t.wasser === "kanal") delete t.wasser;
      if (t.wasser === "fluss" && t.arme.length === 2) t.strom = t.arme[1];
      else delete t.strom;
      say("Wasser: " + FB.WASSERARTEN[(i + 1) % arten.length][1]);
    } else if (tool === "ausweiche") {
      if (t.art !== "wasser") return say("Eine Ausweichstelle geht nur auf Kanal oder Kurve.", "bad");
      if (t.ausweiche) delete t.ausweiche;
      else t.ausweiche = true;
    } else if (tool === "richtung") {
      if (t.art === "schleuse" || t.art === "doppelschleuse") t.unten = t.arme.find(a => a !== t.unten);
      else if (t.wasser === "fluss" && t.arme.length === 2) t.strom = t.arme.find(a => a !== t.strom);
      else return say("Umdrehen geht bei der Schleuse (unten/oben) und beim Fluss (Strömung).", "bad");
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
    A.forEach((ab, i) => {
      const rand = i === 0 || i === n - 1,
        art = ab[0],
        row = h("div", { class: "nbfz fbab" }),
        name = rand || MIT_NAME.includes(art),
        lang = !rand && !MIT_NAME.includes(art);
      row.innerHTML = `<b>${i + 1}.</b>
        ${
          rand
            ? `<span>Hafen</span>`
            : `<select class="fbart" aria-label="Art">${ABSCHNITTE.map(([id, nm]) => `<option value="${id}"${id === art ? " selected" : ""}>${nm}</option>`).join("")}</select>`
        }
        ${name ? `<input class="fbname" value="${esc(ab[1])}" maxlength="20" aria-label="Name">` : ""}
        ${lang ? `<label>Länge <input class="fblang" type="number" min="1" max="12" value="${ab[1] || 1}"> Kacheln</label>` : ""}
        ${art === "fluss" ? `<label>Strömung <select class="fbstrom"><option value="O"${ab[2] !== "W" ? " selected" : ""}>nach rechts</option><option value="W"${ab[2] === "W" ? " selected" : ""}>nach links</option></select></label>` : ""}
        ${art === "schleuse" || art === "doppelschleuse" ? `<label>unten <select class="fbunten"><option value="W"${ab[2] !== "O" ? " selected" : ""}>links</option><option value="O"${ab[2] === "O" ? " selected" : ""}>rechts</option></select></label>` : ""}
        ${rand ? "" : `<button type="button" class="small fbx" aria-label="Abschnitt entfernen">✕</button>`}`;
      const neu = (a2, nm) =>
        a2 === "halt"
          ? ["halt", nm || neuerName(FB.orte(data))]
          : a2 === "schleuse" || a2 === "doppelschleuse"
            ? [a2, nm || neuerName(FB.schleusen(data)), "W"]
            : a2 === "fluss"
              ? ["fluss", 2, "O"]
              : [a2, 2];
      if (row.querySelector(".fbart"))
        row.querySelector(".fbart").onchange = e => {
          A[i] = neu(e.target.value, MIT_NAME.includes(art) ? ab[1] : "");
          alles();
        };
      const upd = () => {
        if (row.querySelector(".fbname")) A[i][1] = row.querySelector(".fbname").value.trim() || A[i][1];
        if (row.querySelector(".fblang")) A[i][1] = Math.max(1, Math.min(12, +row.querySelector(".fblang").value || 1));
        if (row.querySelector(".fbstrom")) A[i][2] = row.querySelector(".fbstrom").value;
        if (row.querySelector(".fbunten")) A[i][2] = row.querySelector(".fbunten").value;
        draw();
        schiffeListe();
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
        A.splice(
          A.length - 1,
          0,
          id === "halt"
            ? ["halt", neuerName(FB.orte(data))]
            : MIT_NAME.includes(id)
              ? [id, neuerName(FB.schleusen(data)), "W"]
              : id === "fluss"
                ? ["fluss", 2, "O"]
                : [id, 2]
        );
        alles();
      };
      add.appendChild(b);
    }
    box.appendChild(add);
  }

  /* ---------- Schleusen: Wasser am Anfang ---------- */
  function schleusenListe() {
    const box = $("fbschleusen"),
      sl = FB.schleusen(data);
    box.innerHTML = "";
    if (!sl.length) return;
    for (const k of Object.keys(data.wasser)) if (!sl.includes(k)) delete data.wasser[k];
    const row = h("div", { class: "nbfz" });
    row.innerHTML =
      "<b>Wasser am Anfang:</b> " +
      sl
        .map(n => {
          const v = Array.isArray(data.wasser[n]) ? data.wasser[n][0] : data.wasser[n] || "u";
          return `<label>${esc(n)} <select data-n="${esc(n)}"><option value="u"${v === "u" ? " selected" : ""}>unten</option><option value="o"${v === "o" ? " selected" : ""}>oben</option></select></label>`;
        })
        .join(" ");
    row.querySelectorAll("select").forEach(s => (s.onchange = () => (data.wasser[s.dataset.n] = s.value)));
    box.appendChild(row);
  }

  /* ---------- Schiffe ---------- */
  function schiffeListe() {
    schleusenListe();
    const box = $("nbfz"),
      orte = FB.orte(data),
      sl = FB.schleusen(data),
      typen = Object.keys(opts.TYP).filter(t => !opts.TYP[t].ks);
    box.innerHTML = "";
    if (!data.schiffe.length) box.innerHTML = `<p class="meta">Noch kein Schiff.</p>`;
    data.schiffe.forEach((z, k) => {
      if (!orte.includes(z.start)) z.start = orte[k % 2 ? orte.length - 1 : 0] || "";
      if (z.ziel !== undefined && !orte.includes(z.ziel)) z.ziel = orte.find(o => o !== z.start) || "";
      z.halte = (z.halte || []).filter(o => orte.includes(typeof o === "string" ? o : o.at));
      if (z.schleusen) z.schleusen = z.schleusen.filter(n => sl.includes(n));
    });
    data.schiffe.forEach((z, k) => {
      const ks = z.typ === "Kontrollschiff",
        row = h("div", { class: "nbfz" }),
        opt = (list, cur, nm) =>
          list.map(o => `<option value="${esc(o)}"${o === cur ? " selected" : ""}>${esc(nm ? nm(o) : o)}</option>`).join("");
      row.innerHTML = `<input class="nbid" value="${esc(z.id || "")}" maxlength="14" aria-label="Name">
        ${ks ? "<span>🚤 Kontrollschiff</span>" : `<select class="nbtyp" aria-label="Art">${opt(typen, z.typ, t => opts.TYP[t].name)}</select>`}
        <label>${ks ? "startet in" : "von"} <select class="nbstart">${opt(orte, z.start)}</select></label>
        ${
          ks
            ? `<span class="nbhalte">bedient: ${sl.map(o => `<label><input type="checkbox" value="${esc(o)}"${(z.schleusen || []).includes(o) ? " checked" : ""}>${esc(o)}</label>`).join(" ")}</span>`
            : `<label>nach <select class="nbziel">${opt(orte, z.ziel)}</select></label>
        <label>ab <input class="nbab" type="number" min="0" max="120" value="${+z.ab || 0}" style="width:3.2em"> Min.</label>
        <span class="nbhalte">Halt: ${orte
          .map(o => {
            const hb = haltBei(z, o),
              ob = hb && typeof hb === "object" ? hb : {};
            return `<label><input type="checkbox" value="${esc(o)}"${hb ? " checked" : ""}>${esc(o)}</label><span class="nbhab"${hb ? "" : " hidden"}><label title="Fahrplan: fährt hier nicht vor dieser Minute weiter">ab <input type="number" min="0" max="120" data-at="${esc(o)}" data-f="ab" value="${ob.ab != null ? ob.ab : ""}" placeholder="–" style="width:3.2em"></label><label title="Hier Fracht laden"><input type="checkbox" data-at="${esc(o)}" data-f="laden"${ob.laden ? " checked" : ""}>📦</label></span>`;
          })
          .join(" ")}</span>
        <label title="Fährt beladen los (Tiefgang!)"><input type="checkbox" class="nbbel"${z.beladen ? " checked" : ""}> beladen</label>
        <label>Wunsch <input class="nbw" type="number" min="1" max="200" value="${z.wunsch || ""}" placeholder="auto"> Min.</label>`
        }
        <button type="button" class="small nbx" aria-label="Schiff entfernen">✕</button>`;
      row.querySelector(".nbid").oninput = e => (z.id = e.target.value);
      if (row.querySelector(".nbtyp")) row.querySelector(".nbtyp").onchange = e => ((z.typ = e.target.value), check());
      row.querySelector(".nbstart").onchange = e => ((z.start = e.target.value), check());
      if (row.querySelector(".nbziel")) row.querySelector(".nbziel").onchange = e => ((z.ziel = e.target.value), check());
      if (row.querySelector(".nbw")) row.querySelector(".nbw").oninput = e => (z.wunsch = +e.target.value || undefined);
      if (row.querySelector(".nbab")) row.querySelector(".nbab").oninput = e => (z.ab = +e.target.value || 0);
      if (row.querySelector(".nbbel")) row.querySelector(".nbbel").onchange = e => (z.beladen = e.target.checked || undefined);
      /* Halte: Häkchen = hält hier; daneben Fahrplan-Abfahrt (Minuten nach dem Start) und 📦 laden */
      const halteLesen = () =>
        (z.halte = [...row.querySelectorAll(".nbhalte > label > input[type=checkbox]:checked")].map(x => {
          const f_ = n => row.querySelector(`.nbhab input[data-at="${CSS.escape(x.value)}"][data-f="${n}"]`),
            ab = f_("ab") && f_("ab").value !== "" ? Math.max(0, +f_("ab").value) : null,
            laden = f_("laden") && f_("laden").checked;
          return ab == null && !laden ? x.value : { at: x.value, ...(ab != null ? { ab } : {}), ...(laden ? { laden: true } : {}) };
        }));
      row.querySelectorAll(".nbhalte > label > input[type=checkbox]").forEach(
        c =>
          (c.onchange = () => {
            if (ks) z.schleusen = [...row.querySelectorAll(".nbhalte input:checked")].map(x => x.value);
            else {
              c.parentElement.nextElementSibling.hidden = !c.checked;
              halteLesen();
            }
            check();
          })
      );
      row.querySelectorAll(".nbhab input").forEach(c => (c.oninput = c.onchange = halteLesen));
      row.querySelector(".nbx").onclick = () => {
        data.schiffe.splice(k, 1);
        schiffeListe();
        check();
      };
      box.appendChild(row);
    });
  }
  const haltBei = (z, o) => (z.halte || []).find(h => (typeof h === "string" ? h : h.at) === o);
  /* ---------- Reisende und Störungen (Stufe 3) ---------- */
  function reiseListe() {
    const box = $("fbreise"),
      orte = FB.orte(data),
      opt = cur => orte.map(o => `<option${o === cur ? " selected" : ""}>${esc(o)}</option>`).join("");
    data.reisende = data.reisende || [];
    box.innerHTML = data.reisende.length ? "" : `<p class="meta">Noch niemand.</p>`;
    data.reisende.forEach((p, k) => {
      const row = h("div", { class: "nbfz" });
      row.innerHTML = `🧍 <input class="fbrn" value="${esc(p.name || "")}" maxlength="16" aria-label="Name">
        <label>von <select class="fbrv">${opt(p.von)}</select></label>
        <label>nach <select class="fbrz">${opt(p.nach)}</select></label>
        <button type="button" class="small nbx" aria-label="Person entfernen">✕</button>`;
      row.querySelector(".fbrn").oninput = e => (p.name = e.target.value);
      row.querySelector(".fbrv").onchange = e => (p.von = e.target.value);
      row.querySelector(".fbrz").onchange = e => (p.nach = e.target.value);
      row.querySelector(".nbx").onclick = () => (data.reisende.splice(k, 1), reiseListe());
      box.appendChild(row);
    });
  }
  $("fbreiseadd").onclick = () => {
    const orte = FB.orte(data);
    if (orte.length < 2) return say("Zuerst zwei Häfen bauen.", "bad");
    const namen = ["Oma Gret", "Nils", "Aylin", "Paul", "Mia", "Jonas", "Lou", "Ben"];
    data.reisende = data.reisende || [];
    data.reisende.push({ name: namen[data.reisende.length % namen.length], von: orte[0], nach: orte[orte.length - 1] });
    reiseListe();
  };
  const ARTEN = [
    ["sperrung", "Durchfahrt gesperrt"],
    ["niedrigwasser", "Niedrigwasser"],
    ["nebel", "Nebel"],
    ["schleuse", "Schleuse defekt"],
    ["verspaetung", "Schiff verspätet"]
  ];
  const GRUENDE = {
    sperrung: ["Treibholz", "Ruderregatta", "Baustelle", "Bergung eines Bootes"],
    niedrigwasser: ["Trockener Sommer", "Wenig Regen"],
    nebel: ["Nebel", "Dichter Herbstnebel"],
    schleuse: ["Tor klemmt", "Stromausfall", "Wartung"],
    verspaetung: ["Motor springt nicht an", "Viele Reisende steigen ein", "Ladung kommt zu spät"]
  };
  function stoerListe() {
    const box = $("fbstoer");
    data.stoerungen = data.stoerungen || [];
    box.innerHTML = data.stoerungen.length ? "" : `<p class="meta">Keine Störungen – alles läuft nach Plan.</p>`;
    const schiffe = data.schiffe.filter(z => z.typ !== "Kontrollschiff");
    const arten = data.form === "strecke" ? ARTEN.filter(a => a[0] === "verspaetung" || a[0] === "schleuse") : ARTEN;
    data.stoerungen.forEach((st, k) => {
      const row = h("div", { class: "nbfz" }),
        opt = (list, cur) => list.map(([v, n]) => `<option value="${esc(v)}"${v === cur ? " selected" : ""}>${esc(n)}</option>`).join(""),
        gr = (GRUENDE[st.art] || []).map(g => `<option>${esc(g)}</option>`).join("");
      const zeit = `<label>ab <input class="fbsv" type="number" min="0" max="120" value="${st.von || 0}"> bis <input class="fbsb" type="number" min="1" max="200" value="${st.bis || 5}"> Min.</label>`;
      const ort =
        st.art === "verspaetung"
          ? `<label>Schiff <select class="fbsz">${schiffe.map(z => `<option${z.id === st.schiff ? " selected" : ""}>${esc(z.id)}</option>`).join("")}</select></label>
             <label>um <input class="fbsm" type="number" min="1" max="30" value="${st.min || 2}"> Min.</label>`
          : st.art === "schleuse"
            ? `<label>Schleuse <select class="fbssl">${FB.schleusen(data)
                .map(n => `<option${n === st.schleuse ? " selected" : ""}>${esc(n)}</option>`)
                .join("")}</select></label>${zeit}`
            : `<button type="button" class="small fbso" title="Ort auf der Karte wählen">📍 ${st.x != null ? "Ort ✓" : "Ort wählen"}</button>${zeit}`;
      row.innerHTML = `<b>${k + 1}</b> <select class="fbsa">${opt(arten, st.art)}</select>
        <input class="fbsg" list="fbsgl${k}" value="${esc(st.grund || "")}" maxlength="50" placeholder="Grund" aria-label="Grund"><datalist id="fbsgl${k}">${gr}</datalist>
        ${ort}
        <button type="button" class="small nbx" aria-label="Störung entfernen">✕</button>`;
      row.querySelector(".fbsa").onchange = e => {
        st.art = e.target.value;
        st.grund = GRUENDE[st.art][0];
        if (st.art === "verspaetung") st.schiff = st.schiff || (schiffe[0] || {}).id;
        if (st.art === "schleuse") st.schleuse = st.schleuse || FB.schleusen(data)[0];
        stoerListe();
        draw();
      };
      row.querySelector(".fbsg").oninput = e => (st.grund = e.target.value);
      const q = c => row.querySelector(c);
      if (q(".fbsz")) q(".fbsz").onchange = e => (st.schiff = e.target.value);
      if (q(".fbssl")) q(".fbssl").onchange = e => (st.schleuse = e.target.value);
      if (q(".fbsm")) q(".fbsm").oninput = e => (st.min = +e.target.value || 1);
      if (q(".fbsv")) q(".fbsv").oninput = e => (st.von = +e.target.value || 0);
      if (q(".fbsb")) q(".fbsb").oninput = e => (st.bis = +e.target.value || 1);
      if (q(".fbso"))
        q(".fbso").onclick = () => {
          stoerIdx = k;
          tool = "stoerort";
          tools();
          say(`Tippe auf die Kachel für Störung ${k + 1}.`);
        };
      row.querySelector(".nbx").onclick = () => {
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
    const sch = data.schiffe.find(z => z.typ !== "Kontrollschiff");
    data.stoerungen.push(
      data.form === "strecke"
        ? { art: "verspaetung", schiff: sch && sch.id, min: 2, grund: GRUENDE.verspaetung[0] }
        : { art: "sperrung", grund: GRUENDE.sperrung[0], von: 3, bis: 8 }
    );
    stoerListe();
  };
  const NAMEN_S = ["Rhenus", "Alster", "Möwe", "Blitz", "Perle", "Basilea", "Hanse", "Aurora"];
  $("nbadd").onclick = () => {
    const orte = FB.orte(data),
      n = data.schiffe.filter(s => s.typ !== "Kontrollschiff").length;
    data.schiffe.push({
      id: NAMEN_S[n % NAMEN_S.length],
      typ: "Frachtschiff",
      start: orte[n % 2 ? orte.length - 1 : 0] || "",
      ziel: orte[n % 2 ? 0 : orte.length - 1] || "",
      halte: []
    });
    schiffeListe();
    check();
  };
  $("nbaddks").onclick = () => {
    const orte = FB.orte(data),
      n = data.schiffe.filter(s => s.typ === "Kontrollschiff").length;
    data.schiffe.push({ id: "Kontrolle " + (n + 1), typ: "Kontrollschiff", start: orte[0] || "", schleusen: FB.schleusen(data) });
    schiffeListe();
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
      if (offen) errors.unshift(`${offen} offene ${offen === 1 ? "Ende" : "Enden"} (rote Punkte): dort fehlt Wasser oder ein Hafen.`);
    }
    if (!FB.orte(data).length) errors.push("Es gibt noch keinen Hafen.");
    if (!data.schiffe.some(s => s.typ !== "Kontrollschiff")) errors.push("Es gibt noch kein Schiff.");
    if (FB.schleusen(data).length && !data.schiffe.some(s => s.typ === "Kontrollschiff"))
      errors.push("Für die Schleusen braucht es ein Kontrollschiff.");
    data.schiffe.forEach(z => z.typ !== "Kontrollschiff" && z.start === z.ziel && errors.push(`${z.id}: Start und Ziel sind gleich.`));
    (data.stoerungen || []).forEach((st, k) => {
      if (st.art !== "verspaetung" && st.art !== "schleuse" && st.x == null) errors.push(`Störung ${k + 1}: Ort fehlt (📍).`);
    });
    if (!errors.length && opts.pruefe) errors.push(...opts.pruefe(L));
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
      : `✓ ${n}, ${FB.schleusen(data).length} Schleusen, ${data.schiffe.length} Schiffe – bereit zum Ausprobieren.`;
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
    res.wunsch.forEach((w, k) => w && (data.schiffe[k].wunsch = w));
    schiffeListe();
    if (!quiet) say("Wunschzeiten: " + res.text, "good");
    return true;
  }
  $("nbzeit").onclick = () => zeiten();
  $("nbtest").onclick = async () => {
    if (!check()) return say("Zuerst die Fehler beheben (siehe unter der Baufläche).", "bad");
    if (data.schiffe.some(z => z.typ !== "Kontrollschiff" && !z.wunsch) && !(await zeiten(true))) return;
    opts.onTest(JSON.parse(JSON.stringify(data)));
  };
  $("nbsave").onclick = async () => {
    if (!data.name) data.name = "Mein Kanal";
    if (check() && data.schiffe.some(z => z.typ !== "Kontrollschiff" && !z.wunsch)) await zeiten(true);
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
      data.schiffe = data.schiffe || [];
      data.wasser = data.wasser || {};
      alles();
      say("Übernommen.", "good");
    } catch (e) {
      say("Das geht nicht: " + e.message, "bad");
    }
  };
  if ($("nbdel")) $("nbdel").onclick = () => confirm("Diesen eigenen Kanal wirklich löschen?") && opts.onDelete();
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
    schiffeListe();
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
      data.schiffe = data.schiffe || [];
      alles();
    }
  };
}

function fbStyle() {
  if (document.getElementById("kfbstyle")) return;
  const s = document.createElement("style");
  s.id = "kfbstyle";
  s.textContent = `
  .fbau .fbmini{width:22px;height:22px;vertical-align:middle}
  .fbau .fbdoppel{flex-basis:100%;margin:4px 0 0}
  .fbau #fbform [aria-pressed=true]{background:#ffd23a}
  .fbau .fbab input.fbname{width:8em}
  .fbau .fbab input[type=number]{width:3.5em}
  .fbau #nbsvg{min-width:560px}`;
  document.head.appendChild(s);
}
