/* Netz-Baukasten (Oberfläche) für Bahnwelt, Kanalwelt und Flugwelt.
   Rasterpunkte antippen: erster Punkt, zweiter Punkt → ein gerades Stück in der gewählten Art.
   Treffen sich drei Stücke, entsteht ein Knoten (Bahn: Weiche oder Kreuzung). */
import * as NB from "../engine/netzbau.js";
import { $, h, esc, say } from "../ui.js";
import { el, txt } from "../draw/pen.js";

const COLS = 26,
  ROWS = 18,
  OFF = 10;

/* opts: { kind, slot, data, own, TYP, onTest(data), onSave(data), onDelete(), rechne(data) → Promise<{wunsch, text}> } */
export function openBau(opts) {
  const { kind, slot } = opts;
  const G = NB.RASTER[kind],
    ARTS = NB.ARTEN[kind];
  let data = JSON.parse(JSON.stringify(opts.data || NB.VORLAGE[kind]));
  data.fz = data.fz || [];
  data.wasser = data.wasser || {};
  let art = ARTS[0].id,
    tool = "bau",
    sel = null,
    lastName = "";
  const wort = {
    bahn: { titel: "Eigene Bahnwelt", fz: "Zug", fzn: "Züge", ort: "Bahnhof" },
    kanal: { titel: "Eigene Kanalwelt", fz: "Schiff", fzn: "Schiffe", ort: "Hafen" },
    flug: { titel: "Eigener Flughafen", fz: "Flugzeug", fzn: "Flugzeuge", ort: "Gate" }
  }[kind];
  const hilfe = {
    bahn: "Wo sich drei Stücke treffen, entsteht eine Weiche: Der dicke Strich im Kreis ist der Stamm, von dort geht es in einen der Äste (nie von Ast zu Ast). Bei vier geraden Stücken entsteht eine Kreuzung. Signale kommen von selbst an jedes Ende.",
    kanal: "Wo sich drei Stücke treffen, entsteht eine Verzweigung. Eine Schleuse ist genau 1 Feld lang, davor und dahinter am besten ein Vorhafen.",
    flug: "Ein Flughafen: Gates (ein Ende frei) am Vorfeld, vom Vorfeld ein Rollweg zur Piste, von der Piste ein Rollweg zurück. An den Pistenenden gehen Strecken in die Luft. Alles, was am Boden zusammenhängt, ist ein Flughafen mit eigenem Tower; das erste Wort im Gate-Namen ist sein Name. Am Rand ein «Ausflug», damit Flugzeuge weg- und herfliegen können. Die Piste muss lang genug sein (A320: mindestens 5 Felder)."
  }[kind];
  slot.innerHTML = `<section class="box netzbau"><h2 class="hand">${wort.titel}</h2>
    <p class="meta">Tippe auf zwei Punkte im Raster: Dazwischen entsteht ein gerades Stück. 1 Kästchen = 1 Feld.
    ${hilfe}</p>
    <div class="nbrow"><label>Name <input id="nbname" maxlength="40"></label><label class="grow">Geschichte <input id="nbstory" maxlength="300"></label></div>
    <div class="nbtools" id="nbtools"></div>
    <div class="nbwrap"><svg id="nbsvg" role="img" aria-label="Baufläche"></svg></div>
    <p class="meta" id="nbinfo"></p>
    <h3 class="hand">${wort.fzn}</h3>
    <div id="nbfz"></div>
    <div class="opts"><button type="button" id="nbadd">+ ${wort.fz}</button></div>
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
      <textarea id="nbtxt" rows="8" spellcheck="false" style="width:100%;box-sizing:border-box;font:12px/1.3 ui-monospace,monospace"></textarea>
      <div class="opts"><button type="button" id="nbtxtok" class="small">Übernehmen</button></div></div>
  </section>`;
  addStyle();
  const svg = $("nbsvg");
  svg.setAttribute("viewBox", `0 0 ${OFF * 2 + (COLS - 1) * G} ${OFF * 2 + (ROWS - 1) * G}`);
  const P = p => [OFF + p[0] * G, OFF + p[1] * G];
  $("nbname").value = data.name || "";
  $("nbstory").value = data.story || "";
  $("nbname").oninput = () => ((data.name = $("nbname").value), check());
  $("nbstory").oninput = () => (data.story = $("nbstory").value);

  /* Werkzeuge */
  function tools() {
    const box = $("nbtools");
    box.innerHTML = "";
    for (const a of ARTS) {
      const b = h("button", { type: "button", class: "small nbart", "aria-pressed": tool === "bau" && art === a.id });
      b.innerHTML = `<span class="nbsw" style="background:${a.farbe}"></span>${esc(a.name)}${a.tempo ? ` <span class="meta">${a.tempo}</span>` : ""}`;
      b.onclick = () => ((tool = "bau"), (art = a.id), (sel = null), tools(), draw());
      box.appendChild(b);
    }
    for (const [t, lab, tip] of [
      ["edit", "✎ Ändern", "Stück antippen: Name, Schleuse unten/oben, Strömung"],
      ["weg", "🧽 Wegnehmen", "Stück antippen, um es zu löschen"]
    ]) {
      const b = h("button", { type: "button", class: "small", title: tip, "aria-pressed": tool === t });
      b.textContent = lab;
      b.onclick = () => ((tool = t), (sel = null), tools(), draw());
      box.appendChild(b);
    }
  }

  /* Zeichnen */
  function draw() {
    svg.innerHTML = "";
    const W = OFF * 2 + (COLS - 1) * G,
      H = OFF * 2 + (ROWS - 1) * G;
    el("rect", { width: W, height: H, fill: kind === "kanal" ? "#eef3e6" : kind === "flug" ? "#f6f8f1" : "#fff" }, svg);
    for (let x = 0; x < COLS; x++)
      for (let y = 0; y < ROWS; y++) {
        const [px, py] = P([x, y]);
        el("circle", { cx: px, cy: py, r: 0.9, fill: "#c4c4c4" }, svg);
      }
    const T = NB.treffpunkte(data);
    data.segs.forEach((s, i) => {
      const a = ARTS.find(x => x.id === s.art) || ARTS[0],
        A = P(s.a),
        B = P(s.b);
      el("line", { x1: A[0], y1: A[1], x2: B[0], y2: B[1], stroke: "#7a7a7a", "stroke-width": 9.6, "stroke-linecap": "round" }, svg);
      el("line", { x1: A[0], y1: A[1], x2: B[0], y2: B[1], stroke: a.farbe, "stroke-width": 8.4, "stroke-linecap": "round" }, svg);
      const L = Math.hypot(B[0] - A[0], B[1] - A[1]),
        n = Math.max(1, Math.round(L / (kind === "kanal" ? G / 2 : G)));
      for (let k = 1; k < n; k++) {
        const t = k / n,
          x = A[0] + (B[0] - A[0]) * t,
          y = A[1] + (B[1] - A[1]) * t,
          nx = -(B[1] - A[1]) / L,
          ny = (B[0] - A[0]) / L;
        el("line", { x1: x + nx * 4.2, y1: y + ny * 4.2, x2: x - nx * 4.2, y2: y - ny * 4.2, stroke: "#fff", "stroke-width": 0.8 }, svg);
      }
      const mx = (A[0] + B[0]) / 2,
        my = (A[1] + B[1]) / 2;
      if (s.art === "kammer") {
        const u = P(s[s.unten || "a"]);
        txt(svg, (u[0] + mx) / 2, (u[1] + my) / 2 + 1.5, "▼", { size: 4.5, fill: "#fff" });
      }
      if (s.st && kind === "flug" && !a.ort) txt(svg, mx, my + 1.6, s.st, { size: 4.6, fill: a.id === "piste" ? "#fff" : "#1d1d1d" });
      if (s.art === "fluss") {
        const to = P(s[s.strom || "b"]);
        txt(svg, (to[0] + mx) / 2, (to[1] + my) / 2 + 1.4, "→", { size: 4, fill: "#1f5f8f" });
      }
      el("text", { x: mx, y: my - 6, "font-size": 3.4, "text-anchor": "middle", fill: "#888", class: "nbnr" }, svg).textContent = String(i + 1);
    });
    /* Knoten; bei der Bahn: dicker Strich = Stamm der Weiche, dünne Striche = Äste */
    const lv = NB.toLevel(data).level,
      kd = lv ? Object.values(lv.knoten) : [];
    let kn = 0;
    for (const [, pt] of T) {
      if (pt.ends.length < 3) continue;
      const [x, y] = P(pt.p),
        k = kd[kn++];
      el("circle", { cx: x, cy: y, r: 6.5, fill: "#fff", stroke: "#333", "stroke-width": 1 }, svg);
      if (kind !== "bahn" || !k) continue;
      const dirTo = ref => {
        const i = +ref.slice(1) - 1,
          sg = data.segs[i];
        if (!sg) return [0, 0];
        const o = same(sg.a, pt.p) ? sg.b : sg.a,
          d = [o[0] - pt.p[0], o[1] - pt.p[1]],
          l = Math.hypot(d[0], d[1]) || 1;
        return [d[0] / l, d[1] / l];
      };
      const refs = k.pairs ? k.pairs.flat() : [k.stem, ...k.branches];
      refs.forEach((r, j) => {
        const d = dirTo(r),
          stem = !k.pairs && j === 0;
        el("line", { x1: x, y1: y, x2: x + d[0] * 5.6, y2: y + d[1] * 5.6, stroke: stem || k.pairs ? "#1d1d1d" : "#9a9a9a", "stroke-width": stem || k.pairs ? 2.4 : 1.2, "stroke-linecap": "round" }, svg);
      });
    }
    for (const [nm, list] of Object.entries(NB.orte(data))) {
      const pts = list.flatMap(i => [P(data.segs[i].a), P(data.segs[i].b)]);
      const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length,
        cy = Math.min(...pts.map(p => p[1])) - 8;
      txt(svg, cx, cy, nm, { size: 6, halo: 1.5 });
    }
    if (sel) {
      const [x, y] = P(sel);
      el("circle", { cx: x, cy: y, r: 4, fill: "#ffd23a", stroke: "#1d1d1d", "stroke-width": 0.8 }, svg);
    }
    check();
  }

  /* Antippen */
  svg.onclick = e => {
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const q = pt.matrixTransform(svg.getScreenCTM().inverse());
    const gx = Math.round((q.x - OFF) / G),
      gy = Math.round((q.y - OFF) / G);
    if (tool === "bau") {
      if (gx < 0 || gy < 0 || gx >= COLS || gy >= ROWS) return;
      const p = [gx, gy];
      if (!sel) {
        sel = p;
        draw();
        return;
      }
      if (sel[0] === p[0] && sel[1] === p[1]) {
        sel = null;
        draw();
        return;
      }
      const a = ARTS.find(x => x.id === art);
      if (a.schleuse && Math.max(Math.abs(sel[0] - p[0]), Math.abs(sel[1] - p[1])) !== 1) {
        say("Eine Schleuse ist genau 1 Feld lang: zwei Nachbarpunkte antippen.", "bad");
        return;
      }
      if (data.segs.some(s => (same(s.a, sel) && same(s.b, p)) || (same(s.a, p) && same(s.b, sel)))) {
        sel = p;
        draw();
        return;
      }
      const s = { a: sel, b: p, art };
      if (a.nm) {
        const nm = prompt(a.nm, a.id === "piste" ? "2" : a.id.startsWith("roll") ? "C" : "");
        if (nm === null) return;
        if (nm.trim()) s.st = nm.trim();
      }
      if (a.ort || a.schleuse) {
        const nm = prompt(a.frage || (a.schleuse ? "Name der Schleuse:" : `Name des ${a.ort && kind === "kanal" ? "Hafens" : art === "halt" ? "Halts" : "Bahnhofs"}:`), a.schleuse ? "Schleuse" : lastName || "");
        if (nm === null) return;
        s.st = nm.trim() || (a.schleuse ? "Schleuse" : "Ort");
        if (!a.schleuse) lastName = s.st;
      }
      if (a.schleuse) s.unten = "a";
      if (a.strom) s.strom = "b";
      data.segs.push(s);
      sel = p;
      draw();
      fzList();
      return;
    }
    /* Stück unter dem Finger */
    let best = null;
    data.segs.forEach((s, i) => {
      const d = distSeg([q.x, q.y], P(s.a), P(s.b));
      if (d < 6 && (!best || d < best.d)) best = { i, d };
    });
    if (!best) return;
    const s = data.segs[best.i];
    if (tool === "weg") {
      data.segs.splice(best.i, 1);
      /* Verweise auf Stück-Nummern nachführen */
      data.fz.forEach(f => {
        if (typeof f.start === "number") f.start = f.start === best.i ? null : f.start > best.i ? f.start - 1 : f.start;
      });
      const w = {};
      for (const [k, v] of Object.entries(data.wasser)) if (+k !== best.i) w[+k > best.i ? +k - 1 : +k] = v;
      data.wasser = w;
      draw();
      fzList();
      return;
    }
    if (tool === "edit") {
      const a = ARTS.find(x => x.id === s.art) || ARTS[0];
      if (a.ort || a.schleuse || a.nm) {
        const nm = prompt(a.nm || "Name:", s.st || "");
        if (nm !== null) s.st = nm.trim() || s.st;
      }
      if (a.schleuse) {
        s.unten = s.unten === "b" ? "a" : "b";
        data.wasser[best.i] = confirm("Steht das Wasser am Anfang oben? (OK = oben, Abbrechen = unten)") ? "o" : "u";
      }
      if (a.strom) s.strom = s.strom === "a" ? "b" : "a";
      if (!a.ort && !a.schleuse && !a.strom && !a.nm) {
        s.art = art;
        if (ARTS.find(x => x.id === art).ort) s.st = prompt("Name:", lastName) || "Ort";
      }
      draw();
      fzList();
    }
  };

  /* Fahrzeuge */
  function fzList() {
    const box = $("nbfz"),
      orte = Object.keys(NB.orte(data)),
      typen = Object.keys(opts.TYP);
    box.innerHTML = "";
    if (!data.fz.length) box.innerHTML = `<p class="meta">Noch kein ${wort.fz}.</p>`;
    data.fz.forEach((f, k) => {
      const ks = opts.TYP[f.typ] && opts.TYP[f.typ].ks;
      const row = h("div", { class: "nbfz" });
      const opt = (list, cur) => list.map(o => `<option${o === cur ? " selected" : ""}>${esc(o)}</option>`).join("");
      const wasserStuecke = data.segs.map((s, i) => [i, s]).filter(([, s]) => s.art !== "hafen");
      row.innerHTML = `<input class="nbid" value="${esc(f.id || "")}" maxlength="14" aria-label="Name">
        <select class="nbtyp" aria-label="Art">${opt(typen, f.typ)}</select>
        <label>von <select class="nbstart">${
          ks
            ? wasserStuecke.map(([i, s]) => `<option value="${i}"${f.start === i ? " selected" : ""}>Stück ${i + 1} (${esc((NB.ARTEN.kanal.find(a => a.id === s.art) || {}).name || s.art)})</option>`).join("")
            : opt(orte, f.start)
        }</select></label>
        ${ks ? "" : `<label>nach <select class="nbziel">${opt(orte, f.ziel)}</select></label>`}
        <label>ab <input class="nbab" type="number" min="0" max="60" value="${+f.ab || 0}"> Min.</label>
        ${ks ? "" : `<span class="nbhalte">Halt: ${orte.map(o => `<label><input type="checkbox" value="${esc(o)}"${(f.halte || []).includes(o) ? " checked" : ""}>${esc(o)}</label>`).join(" ")}</span>`}
        ${ks ? "" : `<label>Wunsch <input class="nbw" type="number" min="1" max="200" value="${f.wunsch || ""}" placeholder="auto"> Min.</label>`}
        <button type="button" class="small nbx" aria-label="${wort.fz} entfernen">✕</button>`;
      row.querySelector(".nbid").oninput = e => (f.id = e.target.value);
      row.querySelector(".nbtyp").onchange = e => {
        f.typ = e.target.value;
        if (opts.TYP[f.typ].ks) f.start = wasserStuecke.length ? wasserStuecke[0][0] : null;
        else if (typeof f.start === "number") f.start = orte[0];
        fzList();
        check();
      };
      row.querySelector(".nbstart").onchange = e => ((f.start = ks ? +e.target.value : e.target.value), check());
      if (!ks) row.querySelector(".nbziel").onchange = e => ((f.ziel = e.target.value), check());
      row.querySelector(".nbab").oninput = e => (f.ab = +e.target.value || 0);
      if (!ks) row.querySelector(".nbw").oninput = e => (f.wunsch = +e.target.value || undefined);
      row.querySelectorAll(".nbhalte input").forEach(c => (c.onchange = () => (f.halte = [...row.querySelectorAll(".nbhalte input:checked")].map(x => x.value))));
      row.querySelector(".nbx").onclick = () => {
        data.fz.splice(k, 1);
        fzList();
        check();
      };
      box.appendChild(row);
    });
  }
  $("nbadd").onclick = () => {
    const orte = Object.keys(NB.orte(data)),
      n = data.fz.length + 1;
    data.fz.push(
      kind === "bahn"
        ? { id: "R " + n, typ: "Regio", start: orte[0] || "", ziel: orte[orte.length - 1] || "", ab: 0, halte: [] }
        : kind === "flug"
          ? { id: "Flug " + n, typ: "A320", start: orte[0] || "", ziel: orte[orte.length - 1] || "", ab: 0, halte: [] }
          : { id: "Schiff " + n, typ: "Frachtschiff", start: orte[0] || "", ziel: orte[orte.length - 1] || "", ab: 0, halte: [] }
    );
    fzList();
    check();
  };

  function check() {
    const { level, errors } = NB.toLevel(data);
    const more = level && opts.pruefe ? opts.pruefe(level) : [];
    const all = errors.concat(more);
    $("nbinfo").textContent = all.length
      ? "⚠ " + all.slice(0, 4).join(" · ")
      : `✓ ${data.segs.length} Stücke, ${Object.keys(level.knoten).length} Knoten, ${data.fz.length} ${wort.fzn} – bereit zum Ausprobieren.`;
    return all.length ? null : level;
  }
  const same = (a, b) => a[0] === b[0] && a[1] === b[1];
  const distSeg = (p, a, b) => {
    const ab = [b[0] - a[0], b[1] - a[1]],
      t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1]) / (ab[0] ** 2 + ab[1] ** 2 || 1)));
    return Math.hypot(p[0] - a[0] - ab[0] * t, p[1] - a[1] - ab[1] * t);
  };

  async function zeiten(quiet) {
    if (!check()) {
      say("Zuerst die Fehler beheben (siehe unter der Baufläche).", "bad");
      return false;
    }
    say("Ich rechne die Wunschzeiten … (ein paar Sekunden)");
    await new Promise(r => setTimeout(r, 60));
    const res = await opts.rechne(data);
    if (!res || res.fehler) {
      say(res && res.fehler ? res.fehler : "Ich finde keine Lösung, in der alle ankommen. Vielleicht fehlt ein Kreuzungsgleis, eine Verbindung oder ein Kontrollschiff.", "bad");
      return false;
    }
    res.wunsch.forEach((w, k) => w && (data.fz[k].wunsch = w));
    fzList();
    if (!quiet) say("Wunschzeiten: " + res.text, "good");
    return true;
  }
  $("nbzeit").onclick = () => zeiten();
  $("nbtest").onclick = async () => {
    if (!check()) {
      say("Zuerst die Fehler beheben (siehe unter der Baufläche).", "bad");
      return;
    }
    if (data.fz.some(f => !(opts.TYP[f.typ] || {}).ks && !f.wunsch) && !(await zeiten(true))) return;
    opts.onTest(JSON.parse(JSON.stringify(data)));
  };
  $("nbsave").onclick = async () => {
    if (!data.name) data.name = { bahn: "Meine Bahn", kanal: "Mein Kanal", flug: "Mein Flughafen" }[kind];
    if (check() && data.fz.some(f => !(opts.TYP[f.typ] || {}).ks && !f.wunsch)) await zeiten(true);
    opts.onSave(JSON.parse(JSON.stringify(data)));
  };
  $("nbtext").onclick = () => {
    const b = $("nbtxtbox");
    b.hidden = !b.hidden;
    $("nbtxt").value = NB.toText(data);
  };
  $("nbtxtok").onclick = () => {
    try {
      const d = NB.fromText($("nbtxt").value);
      if (d.kind !== kind) throw new Error(`Das ist ein Netz für die ${{ bahn: "Bahnwelt", kanal: "Kanalwelt", flug: "Flugwelt" }[d.kind]}.`);
      data = d;
      $("nbname").value = data.name || "";
      $("nbstory").value = data.story || "";
      draw();
      fzList();
      say("Übernommen.", "good");
    } catch (e) {
      say("Das geht nicht: " + e.message, "bad");
    }
  };
  if ($("nbdel")) $("nbdel").onclick = () => confirm("Dieses eigene Netz wirklich löschen?") && opts.onDelete();
  $("nbneu").onclick = () => {
    if (data.segs.length && !confirm("Alles wegräumen und leer anfangen?")) return;
    data = { v: 1, kind, name: "", story: "", segs: [], fz: [], wasser: {} };
    $("nbname").value = "";
    $("nbstory").value = "";
    draw();
    fzList();
  };
  $("nbzu").onclick = () => (slot.innerHTML = "");
  tools();
  draw();
  fzList();
  slot.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function addStyle() {
  if (document.getElementById("nbstyle")) return;
  const s = document.createElement("style");
  s.id = "nbstyle";
  s.textContent = `
  .netzbau .nbrow{display:flex;gap:10px;flex-wrap:wrap;margin:6px 0}
  .netzbau .nbrow label{display:flex;gap:6px;align-items:center}
  .netzbau .nbrow .grow{flex:1;min-width:200px}
  .netzbau .nbrow .grow input{flex:1}
  .netzbau .nbtools{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}
  .netzbau .nbtools [aria-pressed=true]{background:#ffd23a}
  .netzbau .nbsw{display:inline-block;width:16px;height:10px;border:1px solid #7a7a7a;margin-right:5px;vertical-align:middle}
  .netzbau .nbwrap{overflow:auto;border:1px solid #ddd;border-radius:8px;background:#fff}
  .netzbau #nbsvg{display:block;width:100%;min-width:640px;cursor:crosshair;touch-action:manipulation}
  .netzbau .nbfz{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;padding:6px 0;border-bottom:1px solid #eee}
  .netzbau .nbfz input.nbid{width:7em}
  .netzbau .nbfz input[type=number]{width:4em}
  .netzbau .nbhalte label{margin-right:6px;white-space:nowrap}
  .netzbau .nbbtns{margin-top:10px}`;
  document.head.appendChild(s);
}
