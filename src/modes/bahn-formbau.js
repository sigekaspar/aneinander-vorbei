/* Bahnwelt bauen in den drei Formen wie die Strasse: Strecke, Kachel, Waben.
   Kachel/Waben: Teil wählen, auf ein Feld des Rasters tippen → es liegt dort und dreht sich von selbst passend.
   Nochmals antippen dreht es weiter. Mit «Bahnhof» und «Tunnel» einzelne Kacheln markieren.
   Strecke: Abschnitte von links nach rechts zusammenstellen. */
import * as FB from "../engine/bahnformbau.js";
import { formLevel, mitte, kante, kachelWege, teileVon, KACHEL } from "../engine/bahnform.js";
import * as GL from "../draw/gleis.js";
import { $, h, esc, say } from "../ui.js";
import { el, txt } from "../draw/pen.js";
import { addStyle } from "./netzbau.js";

const K = KACHEL,
  HX = Math.sqrt(3) / 2;
const FORMEN = [
  ["strecke", "Normal", "eine Linie, hin und her"],
  ["kachel", "Kachel", "alles in Quadraten"],
  ["waben", "Wabe", "alles in Waben"]
];
const ABSCHNITTE = [
  ["strecke", "Strecke"],
  ["tunnel", "Tunnel"],
  ["doppelspur", "Doppelspur"],
  ["halt", "Halt"],
  ["kreuzung", "Kreuzungsstelle"],
  ["bahnhof", "Bahnhof"]
];

/* opts: { slot, data, own, TYP, pruefe(level) → Fehler, rechne(data) → Promise<{wunsch, text} | {fehler}>, onTest, onSave, onDelete } */
export function openFormBau(opts) {
  const { slot } = opts;
  /* Gemeinsam bauen in Teilen: teilFn(zelle) → gehört die Zelle zu meinem Teil? (null = überall) */
  let teilFn = null;
  let data = JSON.parse(JSON.stringify(opts.data || FB.vorlage("kachel")));
  data.zuege = data.zuege || [];
  let teil = "gerade",
    tool = "teil",
    lastName = "",
    stoerIdx = -1;
  slot.innerHTML = `<section class="box netzbau fbau"><h2 class="hand">Eigenes Level bauen · Schiene</h2>
    <div class="nbtools" id="fbform"></div>
    <p class="meta" id="fbhilfe"></p>
    <div class="nbrow"><label>Name <input id="nbname" maxlength="40"></label><label class="grow">Geschichte <input id="nbstory" maxlength="300"></label></div>
    <div class="nbtools" id="nbtools"></div>
    <div id="fbstrecke"></div>
    <div class="nbwrap"><svg id="nbsvg" role="img" aria-label="Baufläche"></svg></div>
    <p class="meta" id="nbinfo"></p>
    <h3 class="hand">Züge</h3>
    <div id="nbfz"></div>
    <div class="opts"><button type="button" id="nbadd">+ Zug</button></div>
    <div id="fbmehr">
      <h3 class="hand">Reisende</h3>
      <p class="meta">Wer will von wo nach wo? Reisende steigen in einen Zug, der in ihrem Bahnhof hält und noch zu ihrem Ziel fährt.</p>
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
        if (voll && !confirm(`Zur Form «${name}» wechseln? Was du gebaut hast, fällt weg (die Züge bleiben).`)) return;
        const z = data.zuege,
          nm = data.name,
          st = data.story;
        data = FB.leer(id);
        Object.assign(data, { zuege: z, name: nm, story: st });
        teil = "gerade";
        tool = "teil";
        alles();
      };
      box.appendChild(b);
    }
    $("fbhilfe").textContent =
      data.form === "strecke"
        ? "Eine Strecke von links nach rechts, wie «Eine Strasse». 1 Kachel = 15 cm = 5 Felder. Am Anfang und am Ende ist ein Kopfbahnhof, dazwischen Strecke, Tunnel, Halte, Kreuzungsstellen (zwei Gleise zum Kreuzen) und Doppelspur (zwei Gleise nebeneinander auf einer Kachel, mit flachen Weichen)."
        : `Teil wählen und auf ${data.form === "waben" ? "eine Wabe" : "eine Kachel"} tippen: Es dreht sich von selbst passend zu den Nachbarn. Nochmals antippen = weiterdrehen. Rote Punkte zeigen offene Enden. 1 ${data.form === "waben" ? "Wabe" : "Kachel"} = 15 cm = 5 Felder. Bei der Weiche ist der Stamm die Seite ohne Abzweig.`;
  }

  /* ---------- Werkzeuge (Kachel/Waben) ---------- */
  function tools() {
    const box = $("nbtools");
    box.innerHTML = "";
    if (data.form === "strecke") return;
    for (const t of FB.TEILE[kForm()]) {
      if (t.doppel && !box.querySelector(".fbdoppel")) box.appendChild(h("span", { class: "fbdoppel meta" }, "Doppelspur:"));
      const b = h("button", { type: "button", class: "small nbart", "aria-pressed": tool === "teil" && teil === t.id });
      b.appendChild(mini(t));
      b.appendChild(document.createTextNode(" " + t.name));
      b.onclick = () => ((tool = "teil"), (teil = t.id), tools());
      box.appendChild(b);
    }
    for (const [t, lab, tip] of [
      ["bahnhof", "🚉 Bahnhof", "Gleis antippen: wird zum Bahnhof (Name eingeben). Nochmals antippen: Bahnhof weg."],
      ["tunnel", "⛰ Tunnel", "Gleis antippen: Tunnel an/aus. Im Tunnel darf man schnell fahren."],
      ["uebergang", "🚸 Bahnübergang", "Gerades Gleis antippen: Strasse quer darüber (für Störungen wie einen Traktor). Nochmals: weg."],
      ["ort", "🏠 Ort", "Leere Kachel antippen: Haus mit Namen (Schule, Bauernhof …). Nochmals antippen: weg."],
      ["weg", "🧽 Wegnehmen", "Teil antippen, um es zu löschen"]
    ]) {
      const b = h("button", { type: "button", class: "small", title: tip, "aria-pressed": tool === t });
      b.textContent = lab;
      b.onclick = () => ((tool = t), tools());
      box.appendChild(b);
    }
  }
  /* kleines Bild eines Teils für den Knopf */
  function mini(t) {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"),
      f = kForm(),
      z = { x: 0, y: 0, ...FB.inhalt(f, t, 0) },
      c = mitte(f, z);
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
  function teilZeichnen(parent, f, t) {
    /* erst alle Betten, dann alle Schienen: an Weichen liegen die Schienen übereinander */
    const { wege, prell } = kachelWege(f, t);
    for (const w of wege) GL.gleis(parent, w.pts, { nurBett: true, bett: w.tunnel ? GL.TUNNEL : undefined });
    for (const w of wege) GL.gleis(parent, w.pts, { ohneBett: true, bett: w.tunnel ? GL.TUNNEL : undefined });
    for (const { p, d } of prell)
      el(
        "line",
        {
          x1: p[0] - d[1] * 4.6,
          y1: p[1] + d[0] * 4.6,
          x2: p[0] + d[1] * 4.6,
          y2: p[1] - d[0] * 4.6,
          stroke: "#c0392b",
          "stroke-width": 2.4,
          "stroke-linecap": "round"
        },
        parent
      );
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
    for (const z of Z) {
      const t = M.get(z.x + "," + z.y);
      zelle(svg, f, z, !!t, t && t.bahnhof ? "#fbf0c4" : null).dataset.xy = z.x + "," + z.y;
    }
    for (const t of ks) teilZeichnen(svg, f, t);
    /* offene Enden */
    for (const t of ks)
      for (const d of FB.offen(f, ks, t)) {
        const E = kante(f, t, d);
        el("circle", { cx: E[0], cy: E[1], r: 2.6, fill: "#e74c3c", stroke: "#fff", "stroke-width": 0.8 }, svg);
      }
    /* Bahnhof-Namen */
    const orte = {};
    ks.forEach(t => t.bahnhof && (orte[t.bahnhof] = orte[t.bahnhof] || []).push(mitte(f, t)));
    for (const [nm, p] of Object.entries(orte)) {
      const cx = p.reduce((s, q) => s + q[0], 0) / p.length,
        cy = Math.min(...p.map(q => q[1])) - K / 2 + 7;
      txt(svg, cx, cy, nm, { size: 8, halo: 2 });
    }
    /* Bahnübergänge, Orte und Störungen */
    for (const t of ks)
      if (t.uebergang) {
        const [cx, cy] = mitte(f, t);
        txt(svg, cx, cy - K / 2 + 16, "🚸", { size: 9, cls: "sans" });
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
    const ks = FB.gleiseNummerieren("kachel", streckeKacheln()),
      f = "kachel";
    if (!ks.length) return check();
    const xs = ks.map(t => t.x),
      ys = ks.map(t => t.y),
      x0 = Math.min(...xs) * K - 6,
      y0 = (Math.min(...ys) - 0.6) * K,
      x1 = (Math.max(...xs) + 1) * K + 6,
      y1 = (Math.max(...ys) + 1) * K + 6;
    svg.setAttribute("viewBox", `${x0} ${y0} ${x1 - x0} ${y1 - y0}`);
    el("rect", { x: x0, y: y0, width: x1 - x0, height: y1 - y0, fill: "#fff" }, svg);
    for (const t of ks) zelle(svg, f, t, true, t.bahnhof ? "#fbf0c4" : null);
    for (const t of ks) teilZeichnen(svg, f, t);
    const orte = {};
    ks.forEach(t => t.bahnhof && (orte[t.bahnhof] = orte[t.bahnhof] || []).push(mitte(f, t)));
    for (const [nm, p] of Object.entries(orte)) {
      const cx = p.reduce((s, q) => s + q[0], 0) / p.length,
        cy = Math.min(...p.map(q => q[1])) - K / 2 - 3;
      txt(svg, cx, cy, nm, { size: 9, halo: 2 });
    }
    check();
  }
  function streckeKacheln() {
    try {
      return formLevel({ form: "strecke", name: "", abschnitte: data.abschnitte, zuege: [] }).kacheln;
    } catch (e) {
      return [];
    }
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
        st.x = x;
        st.y = y;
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
    if (tool === "uebergang") {
      if (!t || !teileVon(t).every(e => e.art === "gleis") || teileVon(t).length !== 1)
        return say("Ein Bahnübergang geht nur auf ein einfaches Gleis.", "bad");
      if (t.uebergang) delete t.uebergang;
      else t.uebergang = prompt("Name der Strasse:", "Dorfstrasse") || true;
      draw();
      return;
    }
    if (tool === "teil") {
      const T = FB.TEILE[f].find(u => u.id === teil),
        e0 = t && FB.erkenne(f, t);
      data.kacheln = e0 && e0.teil.id === teil ? FB.drehe(f, data.kacheln, x, y) : FB.lege(f, data.kacheln, x, y, T, 0);
    } else if (tool === "weg") {
      if (!t) return;
      data.kacheln = data.kacheln.filter(k => k !== t);
    } else if (tool === "bahnhof") {
      if (!t) return;
      if (!teileVon(t).every(e => e.art === "gleis" || e.art === "ende"))
        return say("Ein Bahnhof geht nur auf Gleis, Kurve, Doppelspur oder Prellbock – nicht auf Weichen und Kreuzungen.", "bad");
      if (t.bahnhof) {
        delete t.bahnhof;
        delete t.gleis;
        (t.teile || []).forEach(p => delete p.gleis);
      } else {
        const nm = prompt("Name des Bahnhofs:", lastName || "");
        if (nm === null) return;
        t.bahnhof = nm.trim() || "Bahnhof";
        lastName = t.bahnhof;
        delete t.tunnel;
      }
      fzList();
    } else if (tool === "tunnel") {
      if (!t || !teileVon(t).every(e => e.art === "gleis")) return;
      if (t.tunnel) delete t.tunnel;
      else {
        t.tunnel = true;
        delete t.bahnhof;
        delete t.gleis;
      }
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
        row = h("div", { class: "nbfz fbab" });
      const name = ["bahnhof", "kreuzung", "halt"].includes(art),
        lang = art === "bahnhof" ? ab[3] : art === "strecke" || art === "tunnel" || art === "doppelspur" ? ab[1] : ab[2];
      row.innerHTML = `<b>${i + 1}.</b>
        ${
          rand
            ? `<span>Kopfbahnhof</span>`
            : `<select class="fbart" aria-label="Art">${ABSCHNITTE.map(([id, nm]) => `<option value="${id}"${id === art ? " selected" : ""}>${nm}</option>`).join("")}</select>`
        }
        ${name ? `<input class="fbname" value="${esc(ab[1])}" maxlength="20" aria-label="Name">` : ""}
        ${art === "bahnhof" && rand ? `<label>Gleise <input class="fbgl" type="number" min="1" max="3" value="${ab[2] || 1}"></label>` : ""}
        <label>Länge <input class="fblang" type="number" min="1" max="12" value="${lang || 1}"> ${art === "kreuzung" || (art === "bahnhof" && !rand) ? "Kacheln (2 Gleise)" : art === "doppelspur" ? "Kacheln (+ 2 Weichen)" : "Kacheln"}</label>
        ${rand ? "" : `<button type="button" class="small fbx" aria-label="Abschnitt entfernen">✕</button>`}`;
      const set = (art2, nm, gl, lg) => {
        A[i] =
          art2 === "bahnhof"
            ? ["bahnhof", nm || "Bahnhof", rand ? gl || 1 : 2, lg]
            : art2 === "kreuzung" || art2 === "halt"
              ? [art2, nm || (art2 === "halt" ? "Halt" : "Kreuzung"), lg]
              : [art2, lg];
      };
      const cur = () => ({
        nm: row.querySelector(".fbname") ? row.querySelector(".fbname").value.trim() : "",
        gl: row.querySelector(".fbgl") ? +row.querySelector(".fbgl").value : 1,
        lg: Math.max(1, Math.min(12, +row.querySelector(".fblang").value || 1))
      });
      if (row.querySelector(".fbart"))
        row.querySelector(".fbart").onchange = e => {
          const c = cur(),
            a2 = e.target.value;
          set(a2, c.nm || (["bahnhof", "kreuzung", "halt"].includes(a2) ? lastName || "Bergli" : ""), 1, c.lg);
          alles();
        };
      for (const sel of [".fbname", ".fbgl", ".fblang"])
        if (row.querySelector(sel))
          row.querySelector(sel).onchange = () => {
            const c = cur();
            set(art, c.nm, c.gl, c.lg);
            if (c.nm) lastName = c.nm;
            draw();
            fzList();
          };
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
        const frei =
            ["Bergli", "Mühle", "Wiesen", "Hof", "Seeblick", "Kieswerk"].find(n => !FB.orte(data).includes(n)) ||
            "Bahnhof " + (FB.orte(data).length + 1),
          neu =
            id === "strecke" || id === "tunnel" || id === "doppelspur"
              ? [id, 3]
              : id === "bahnhof"
                ? ["bahnhof", frei, 2, 2]
                : [id, frei, 2];
        A.splice(A.length - 1, 0, neu);
        alles();
      };
      add.appendChild(b);
    }
    box.appendChild(add);
  }

  /* ---------- Züge ---------- */
  const haltBei = (z, o) => (z.halte || []).find(h => (typeof h === "string" ? h : h.at) === o);
  function fzList() {
    const box = $("nbfz"),
      orte = FB.orte(data),
      typen = Object.keys(opts.TYP);
    box.innerHTML = "";
    if (!data.zuege.length) box.innerHTML = `<p class="meta">Noch kein Zug.</p>`;
    /* Bahnhöfe, die es nicht mehr gibt, durch vorhandene ersetzen */
    data.zuege.forEach((z, k) => {
      if (!orte.includes(z.start)) z.start = orte[k % 2 ? orte.length - 1 : 0] || "";
      if (!orte.includes(z.ziel)) z.ziel = orte.find(o => o !== z.start) || "";
      z.halte = (z.halte || []).filter(o => orte.includes(typeof o === "string" ? o : o.at));
    });
    data.zuege.forEach((z, k) => {
      const row = h("div", { class: "nbfz" }),
        opt = (list, cur) => list.map(o => `<option${o === cur ? " selected" : ""}>${esc(o)}</option>`).join("");
      row.innerHTML = `<input class="nbid" value="${esc(z.id || "")}" maxlength="14" aria-label="Name">
        <select class="nbtyp" aria-label="Art">${opt(typen, z.typ)}</select>
        <label>von <select class="nbstart">${opt(orte, z.start)}</select></label>
        <label>nach <select class="nbziel">${opt(orte, z.ziel)}</select></label>
        <label>ab <input class="nbab" type="number" min="0" max="60" value="${+z.ab || 0}"> Min.</label>
        <span class="nbhalte">Halt: ${orte
          .map(o => {
            const hb = haltBei(z, o),
              ab = hb && typeof hb === "object" && hb.ab != null ? hb.ab : "";
            return `<label><input type="checkbox" value="${esc(o)}"${hb ? " checked" : ""}>${esc(o)}</label><label class="nbhab"${hb ? "" : " hidden"} title="Fahrplan: fährt hier nicht vor dieser Minute weiter">ab <input type="number" min="0" max="120" data-at="${esc(o)}" value="${ab}" placeholder="–" style="width:3.2em"> Min.</label>`;
          })
          .join(" ")}</span>
        <label>Wunsch <input class="nbw" type="number" min="1" max="200" value="${z.wunsch || ""}" placeholder="auto"> Min.</label>
        <button type="button" class="small nbx" aria-label="Zug entfernen">✕</button>`;
      row.querySelector(".nbid").oninput = e => (z.id = e.target.value);
      row.querySelector(".nbtyp").onchange = e => ((z.typ = e.target.value), check());
      row.querySelector(".nbstart").onchange = e => ((z.start = e.target.value), check());
      row.querySelector(".nbziel").onchange = e => ((z.ziel = e.target.value), check());
      row.querySelector(".nbab").oninput = e => (z.ab = +e.target.value || 0);
      row.querySelector(".nbw").oninput = e => (z.wunsch = +e.target.value || undefined);
      /* Halte: Häkchen = hält hier; daneben die Fahrplan-Abfahrt (Minuten nach dem Start, leer = sobald alle ein- und ausgestiegen sind) */
      const halteLesen = () =>
        (z.halte = [...row.querySelectorAll(".nbhalte input[type=checkbox]:checked")].map(x => {
          const feld = row.querySelector(`.nbhab input[data-at="${CSS.escape(x.value)}"]`),
            ab = feld && feld.value !== "" ? Math.max(0, +feld.value) : null,
            alt = haltBei(z, x.value);
          if (ab == null) return alt && typeof alt === "object" && alt.min != null ? { at: x.value, min: alt.min } : x.value;
          return { ...(typeof alt === "object" ? alt : {}), at: x.value, ab };
        }));
      row.querySelectorAll(".nbhalte input[type=checkbox]").forEach(
        c =>
          (c.onchange = () => {
            c.parentElement.nextElementSibling.hidden = !c.checked;
            halteLesen();
          })
      );
      row.querySelectorAll(".nbhab input").forEach(c => (c.oninput = halteLesen));
      row.querySelector(".nbx").onclick = () => {
        data.zuege.splice(k, 1);
        fzList();
        check();
      };
      box.appendChild(row);
    });
  }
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
    if (orte.length < 2) return say("Zuerst zwei Bahnhöfe bauen.", "bad");
    const namen = ["Grosi", "Housi", "Käthi", "Fredi", "Joli", "Lionel", "Mira", "Ben"];
    data.reisende = data.reisende || [];
    data.reisende.push({ name: namen[data.reisende.length % namen.length], von: orte[0], nach: orte[orte.length - 1] });
    reiseListe();
  };
  const ARTEN = [
    ["sperrung", "Gleis gesperrt"],
    ["weiche", "Weiche klemmt"],
    ["verspaetung", "Zug verspätet"]
  ];
  const GRUENDE = {
    sperrung: ["Baum auf dem Gleis", "Steinschlag", "Kuh auf dem Gleis", "Traktor steckt am Bahnübergang fest", "Baustelle"],
    weiche: ["Weiche eingefroren", "Weichenstörung"],
    verspaetung: ["Die Lokführerin hat verschlafen", "Viele Reisende steigen ein", "Tür klemmt"]
  };
  function stoerListe() {
    const box = $("fbstoer");
    data.stoerungen = data.stoerungen || [];
    box.innerHTML = data.stoerungen.length ? "" : `<p class="meta">Keine Störungen – alles läuft nach Plan.</p>`;
    const arten = data.form === "strecke" ? ARTEN.filter(a => a[0] === "verspaetung") : ARTEN;
    data.stoerungen.forEach((st, k) => {
      const row = h("div", { class: "nbfz" }),
        opt = (list, cur) => list.map(([v, n]) => `<option value="${esc(v)}"${v === cur ? " selected" : ""}>${esc(n)}</option>`).join(""),
        gr = (GRUENDE[st.art] || []).map(g => `<option>${esc(g)}</option>`).join("");
      const ort =
        st.art === "verspaetung"
          ? `<label>Zug <select class="fbsz">${data.zuege.map(z => `<option${z.id === st.zug ? " selected" : ""}>${esc(z.id)}</option>`).join("")}</select></label>
             <label>um <input class="fbsm" type="number" min="1" max="30" value="${st.min || 2}"> Min.</label>`
          : `<button type="button" class="small fbso" title="Ort auf der Karte wählen">📍 ${st.x != null ? "Ort ✓" : "Ort wählen"}</button>
             <label>ab <input class="fbsv" type="number" min="0" max="120" value="${st.von || 0}"> bis <input class="fbsb" type="number" min="1" max="200" value="${st.bis || 5}"> Min.</label>
             ${st.art === "weiche" ? `<label><select class="fbss"><option value="0"${!st.stellung ? " selected" : ""}>bleibt gerade</option><option value="1"${st.stellung ? " selected" : ""}>bleibt abzweigend</option></select></label>` : ""}`;
      row.innerHTML = `<b>${k + 1}</b> <select class="fbsa">${opt(arten, st.art)}</select>
        <input class="fbsg" list="fbsgl${k}" value="${esc(st.grund || "")}" maxlength="50" placeholder="Grund" aria-label="Grund"><datalist id="fbsgl${k}">${gr}</datalist>
        ${ort}
        <button type="button" class="small nbx" aria-label="Störung entfernen">✕</button>`;
      row.querySelector(".fbsa").onchange = e => {
        st.art = e.target.value;
        st.grund = GRUENDE[st.art][0];
        if (st.art === "verspaetung") st.zug = st.zug || (data.zuege[0] || {}).id;
        stoerListe();
        draw();
      };
      row.querySelector(".fbsg").oninput = e => (st.grund = e.target.value);
      const q = c => row.querySelector(c);
      if (q(".fbsz")) q(".fbsz").onchange = e => (st.zug = e.target.value);
      if (q(".fbsm")) q(".fbsm").oninput = e => (st.min = +e.target.value || 1);
      if (q(".fbsv")) q(".fbsv").oninput = e => (st.von = +e.target.value || 0);
      if (q(".fbsb")) q(".fbsb").oninput = e => (st.bis = +e.target.value || 1);
      if (q(".fbss")) q(".fbss").onchange = e => (st.stellung = +e.target.value);
      if (q(".fbso"))
        q(".fbso").onclick = () => {
          stoerIdx = k;
          tool = "stoerort";
          tools();
          say(`Tippe auf die Kachel für Störung ${k + 1}${st.art === "weiche" ? " (eine Weiche)" : ""}.`);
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
    data.stoerungen.push(
      data.form === "strecke"
        ? { art: "verspaetung", zug: (data.zuege[0] || {}).id, min: 2, grund: GRUENDE.verspaetung[0] }
        : { art: "sperrung", grund: GRUENDE.sperrung[0], von: 3, bis: 8 }
    );
    stoerListe();
  };
  $("nbadd").onclick = () => {
    const orte = FB.orte(data),
      n = data.zuege.length + 1;
    data.zuege.push({
      id: "R " + n,
      typ: "Regio",
      start: orte[n % 2 ? 0 : orte.length - 1] || "",
      ziel: orte[n % 2 ? orte.length - 1 : 0] || "",
      ab: 0,
      halte: []
    });
    fzList();
    check();
  };

  /* ---------- Prüfen, Ausprobieren, Speichern ---------- */
  function level() {
    const lv = FB.alsLevel(data);
    if (data.form !== "strecke" && !lv.kacheln.length) return { level: null, errors: ["Noch keine Kacheln gelegt."] };
    let L;
    try {
      L = formLevel(lv);
    } catch (e) {
      return { level: null, errors: ["Das Netz ist noch nicht fertig."] };
    }
    const errors = L.errors.slice();
    if (data.form !== "strecke") {
      const offen = data.kacheln.reduce((s, t) => s + FB.offen(kForm(), data.kacheln, t).length, 0);
      if (offen)
        errors.unshift(`${offen} offene ${offen === 1 ? "Ende" : "Enden"} (rote Punkte): dort fehlt ein Gleis oder ein Prellbock.`);
    }
    if (!FB.orte(data).length) errors.push("Es gibt noch keinen Bahnhof.");
    if (!data.zuege.length) errors.push("Es gibt noch keinen Zug.");
    data.zuege.forEach(z => z.start === z.ziel && errors.push(`${z.id}: Start und Ziel sind gleich.`));
    (data.stoerungen || []).forEach(
      (st, k) => st.art !== "verspaetung" && st.x == null && errors.push(`Störung ${k + 1}: Ort fehlt (📍).`)
    );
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
      : `✓ ${n}, ${Object.keys(L.knoten).length} Weichen/Kreuzungen, ${data.zuege.length} Züge – bereit zum Ausprobieren.`;
    return errors.length ? null : L;
  }
  async function zeiten(quiet) {
    if (!check()) {
      say("Zuerst die Fehler beheben (siehe unter der Baufläche).", "bad");
      return false;
    }
    say("Ich rechne die Wunschzeiten … (ein paar Sekunden)");
    await new Promise(r => setTimeout(r, 60));
    const res = await opts.rechne(data);
    if (!res || res.fehler) {
      say(
        res && res.fehler
          ? res.fehler
          : "Ich finde keine Lösung, in der alle ankommen. Vielleicht fehlt ein Kreuzungsgleis oder eine Verbindung.",
        "bad"
      );
      return false;
    }
    res.wunsch.forEach((w, k) => w && (data.zuege[k].wunsch = w));
    fzList();
    if (!quiet) say("Wunschzeiten: " + res.text, "good");
    return true;
  }
  $("nbzeit").onclick = () => zeiten();
  $("nbtest").onclick = async () => {
    if (!check()) return say("Zuerst die Fehler beheben (siehe unter der Baufläche).", "bad");
    if (data.zuege.some(z => !z.wunsch) && !(await zeiten(true))) return;
    opts.onTest(JSON.parse(JSON.stringify(data)));
  };
  $("nbsave").onclick = async () => {
    if (!data.name) data.name = "Meine Bahn";
    if (check() && data.zuege.some(z => !z.wunsch)) await zeiten(true);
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
      data.zuege = data.zuege || [];
      alles();
      say("Übernommen.", "good");
    } catch (e) {
      say("Das geht nicht: " + e.message, "bad");
    }
  };
  if ($("nbdel")) $("nbdel").onclick = () => confirm("Diese eigene Bahn wirklich löschen?") && opts.onDelete();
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
    fzList();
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
      data.zuege = data.zuege || [];
      alles();
    }
  };
}

function fbStyle() {
  if (document.getElementById("fbstyle")) return;
  const s = document.createElement("style");
  s.id = "fbstyle";
  s.textContent = `
  .fbau .fbmini{width:22px;height:22px;vertical-align:middle}
  .fbau .fbdoppel{flex-basis:100%;margin:4px 0 0}
  .fbau #fbform [aria-pressed=true]{background:#ffd23a}
  .fbau .fbab input.fbname{width:8em}
  .fbau .fbab input[type=number]{width:3.5em}
  .fbau #nbsvg{min-width:560px}`;
  document.head.appendChild(s);
}
