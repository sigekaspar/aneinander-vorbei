/* Levelwahl als Kärtchen: Mini-Karte, Name, Schwierigkeit, Anzahl Fahrzeuge, Symbole für das Besondere,
   Vorschau vor dem Start und Filter. Für «Eine Strasse» und die Kachelwelt. */
import * as S from "./engine/strasse.js";
import * as W from "./engine/welt.js";

const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const SYM = {
  hinueber: ["⇄", "Hinüber"],
  schiff: ["⛴", "Schiff und Brücke"],
  bus: ["🚌", "Bus"],
  tram: ["🚋", "Tram"],
  blau: ["🚨", "Blaulicht"],
  bau: ["🚧", "Baustelle oder Sperrung"],
  fels: ["🪨", "Steinschlag"],
  fuss: ["🚸", "Fussgänger"],
  pizza: ["🍕", "Lieferung"],
  zug: ["🚂", "Bahnübergang"],
  tunnel: ["🕳", "Tunnel"],
  gasse: ["↔", "Enge Gasse"],
  park: ["🅿", "Parkplatz"]
};
const STUFEN = ["leicht", "mittel", "schwer", "sehr schwer"];
const COL = ["#e8414f", "#2f80ed", "#f2994a", "#27ae60", "#9b51e0", "#e0b000"];

/* ---------- Strasse ---------- */
function strasseInfo(t) {
  const L = S.parseLevel(t);
  if (L.errors.length && !L.sections.length) return null;
  const sym = new Set();
  if (L.art === "hinueber") sym.add("hinueber");
  (L.dyn || []).forEach(d => sym.add(d.art === "schiff" ? "schiff" : d.art === "fels" ? "fels" : "fuss"));
  (L.blocks || []).length && sym.add("bau");
  (L.tunnels || []).length && sym.add("tunnel");
  (L.deliveries || []).length && sym.add("pizza");
  L.sections.some(s => s.w <= 40) && sym.add("gasse");
  L.vehicles.forEach(v => {
    if (/bus/.test(v.key)) sym.add("bus");
    if (/tram/.test(v.key)) sym.add("tram");
    if (["polizei", "ambulanz", "feuerwehr"].includes(v.key)) sym.add("blau");
    if (v.key === "pizza") sym.add("pizza");
  });
  const len = L.length || 1,
    Wd = 260,
    sx = (Wd - 10) / len,
    sy = 0.62,
    cy = 40;
  let g = `<rect x="0" y="0" width="${Wd}" height="80" fill="#f5f1e6"/>`;
  L.sections.forEach(s => {
    const h = s.w * sy;
    g += `<rect x="${5 + s.x0 * sx}" y="${cy - h / 2}" width="${(s.x1 - s.x0) * sx}" height="${h}" fill="${s.key === "brücke" ? "#c9b48a" : "#d6d6d6"}"/>`;
  });
  (L.bays || []).forEach(b => {
    const s = L.sections.find(q => b.x0 >= q.x0 && b.x0 < q.x1) || L.sections[0],
      h = (s.w * sy) / 2;
    g += `<rect x="${5 + b.x0 * sx}" y="${b.side > 0 ? cy + h : cy - h - 9}" width="${(b.x1 - b.x0) * sx}" height="9" fill="#d6d6d6"/>`;
  });
  (L.blocks || []).forEach(b => {
    g += `<rect x="${5 + b.x0 * sx}" y="${cy - 12}" width="${Math.max(3, (b.x1 - b.x0) * sx)}" height="24" fill="#f2994a" opacity=".55"/>`;
  });
  L.vehicles.forEach((v, i) => {
    const x = 5 + (v.dir > 0 ? v.x - v.L : v.x) * sx,
      y = v.dir > 0 ? cy + 1 : cy - 1 - v.W * sy;
    g += `<rect x="${x}" y="${y}" width="${Math.max(3, v.L * sx)}" height="${Math.max(3, v.W * sy)}" rx="1.5" fill="${L.art === "hinueber" ? (v.dir > 0 ? COL[0] : COL[1]) : COL[v.pi % COL.length]}"/>`;
  });
  return {
    name: L.name,
    stufe: L.stufe || "",
    story: L.story || "",
    n: L.vehicles.length,
    persons: new Set(L.vehicles.map(v => v.person)).size,
    veh: L.vehicles.map(v => ({
      label: v.label,
      person: v.person,
      from: v.from,
      to: v.to,
      bis: v.deadline != null ? S.fmtTime(v.deadline) : "",
      dir: v.dir
    })),
    sym: [...sym],
    svg: `<svg viewBox="0 0 ${Wd} 80" role="img" aria-label="Mini-Karte">${g}</svg>`,
    art: L.art
  };
}

/* ---------- Kachelwelt ---------- */
function weltInfo(t) {
  const P = W.parseWorld(t);
  if (!P.cols) return null;
  const sym = new Set(),
    tiles = Object.values(P.tiles);
  if ((P.trains && P.trains.length) || tiles.some(q => q.type === "gleis" || q.rail)) sym.add("zug");
  (P.dyn || []).forEach(d => sym.add(d.art === "schiff" ? "schiff" : d.art === "fels" ? "fels" : "fuss"));
  (P.blocks || []).length && sym.add("bau");
  tiles.some(q => q.type === "parkplatz") && sym.add("park");
  tiles.some(q => q.type === "strasse" && W.STREETS[q.kind] && W.STREETS[q.kind].w <= 40) && sym.add("gasse");
  P.vehicles.forEach(v => {
    if (/bus/.test(v.key)) sym.add("bus");
    if (/tram/.test(v.key)) sym.add("tram");
    if (["polizei", "ambulanz", "feuerwehr"].includes(v.key)) sym.add("blau");
    if (v.key === "pizza") sym.add("pizza");
  });
  const T = Math.max(6, Math.min(260 / P.cols, 140 / P.rows)),
    Wd = P.cols * T,
    H = P.rows * T;
  const FILL = {
    wasser: "#9fd3f2",
    wald: "#7fbf7f",
    park: "#b8e2b0",
    wiese: "#dff0d0",
    berg: "#cfc4ae",
    stadt: "#e7c79a",
    parkplatz: "#cfcfcf",
    gleis: "#b9a98f"
  };
  let g = `<rect width="${Wd}" height="${H}" fill="#f5f1e6"/>`;
  tiles.forEach(q => {
    const x = q.x * T,
      y = q.y * T;
    if (q.type === "strasse") {
      const w = Math.max(2, (((W.STREETS[q.kind] || {}).w || 60) / 150) * T),
        c = T / 2;
      (q.arms || []).forEach(d => {
        const [dx, dy] = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] }[d];
        g += `<line x1="${x + c}" y1="${y + c}" x2="${x + c + dx * c}" y2="${y + c + dy * c}" stroke="#bdbdbd" stroke-width="${w}" stroke-linecap="square"/>`;
      });
      g += `<rect x="${x + c - w / 2}" y="${y + c - w / 2}" width="${w}" height="${w}" fill="#bdbdbd"/>`;
    } else if (FILL[q.type]) g += `<rect x="${x}" y="${y}" width="${T}" height="${T}" fill="${FILL[q.type]}"/>`;
  });
  const pl = P.places || {};
  P.vehicles.forEach((v, i) => {
    const p = pl[v.from];
    if (!p) return;
    g += `<circle cx="${(p.x + 0.5) * T}" cy="${(p.y + 0.5) * T}" r="${Math.max(2.5, T * 0.16)}" fill="${COL[i % COL.length]}" stroke="#222" stroke-width=".6"/>`;
  });
  return {
    name: P.name,
    stufe: P.stufe || "",
    story: P.story || "",
    n: P.vehicles.length,
    persons: new Set(P.vehicles.map(v => v.person)).size,
    veh: P.vehicles.map(v => ({
      label: v.label || v.t.n,
      person: v.person,
      from: v.from,
      to: v.to,
      bis: v.deadline != null ? W.fmtTime(v.deadline) : ""
    })),
    sym: [...sym],
    svg: `<svg viewBox="0 0 ${Wd} ${H}" role="img" aria-label="Mini-Karte">${g}</svg>`,
    kap: P.kapitel || ""
  };
}

const cache = new Map();
export function levelInfo(kind, t) {
  const k = kind + "|" + t;
  if (!cache.has(k)) {
    let r = null;
    try {
      r = kind === "strasse" ? strasseInfo(t) : weltInfo(t);
    } catch (e) {
      r = null;
    }
    cache.set(k, r);
  }
  return cache.get(k);
}

/* Dialog mit Kärtchen. items: [{i, text, own}] in der Reihenfolge der Liste. */
export function openCards({ kind, items, cur, onPick, title, leer, extra }) {
  const old = document.getElementById("lvcards");
  if (old) old.remove();
  const d = document.createElement("dialog");
  d.id = "lvcards";
  d.className = "box lvcards";
  const infos = items.map(x => ({ ...x, info: x.info || levelInfo(kind, x.text) })).filter(x => x.info);
  const allSym = [...new Set(infos.flatMap(x => x.info.sym))];
  /* Schiene, Wasser, Luft bringen eigene Symbole mit (src/modes/form-ordner.js) */
  const SY = Object.assign({}, SYM, ...infos.map(x => x.info.symTab || {}));
  const fzw = (f, n) => (f.fz ? f.fz[n === 1 ? 0 : 1] : n === 1 ? "Fahrzeug" : "Fahrzeuge");
  let fSt = "",
    fN = "",
    fSym = "",
    sel = null;
  d.innerHTML = `<div class="lchead"><h2>${esc(title || "Level wählen")}</h2><span class="lcextra"></span><button type="button" class="small" id="lcX" aria-label="Schliessen">✕</button></div>
    <div class="lcfilter"><label>Schwierigkeit <select id="lcSt"><option value="">alle</option>${STUFEN.map(s => `<option>${s}</option>`).join("")}<option value="eigen">eigene</option></select></label>
      <label>Spielende <select id="lcN"><option value="">alle</option><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4 und mehr</option></select></label>
      <label>Besonderheit <select id="lcSym"><option value="">alle</option>${allSym.map(k => `<option value="${k}">${SY[k][0]} ${SY[k][1]}</option>`).join("")}</select></label></div>
    <div class="lcbody"><div class="lcgrid" id="lcGrid"></div><aside class="lcprev" id="lcPrev" hidden></aside></div>`;
  document.body.appendChild(d);
  const grid = d.querySelector("#lcGrid"),
    prev = d.querySelector("#lcPrev");
  const stars = st => {
    const k = STUFEN.indexOf(st);
    return k < 0 ? "" : `<span class="stars" title="${st}">${"★".repeat(k + 1)}${"☆".repeat(3 - k)}</span>`;
  };
  const symHtml = l => l.map(k => `<span class="sym" title="${SY[k][1]}">${SY[k][0]}</span>`).join("");
  function render() {
    const vis = infos.filter(
      x =>
        (!fSt || (fSt === "eigen" ? x.own : x.info.stufe === fSt)) &&
        (!fN || (fN === "4" ? x.info.persons >= 4 : x.info.persons === +fN)) &&
        (!fSym || x.info.sym.includes(fSym))
    );
    grid.innerHTML = vis.length
      ? vis
          .map(
            x => `<button type="button" class="lccard${x.i === cur ? " cur" : ""}${x.i === sel ? " sel" : ""}" data-i="${x.i}">
      <span class="lcmini">${x.info.svg}</span><b>${x.own ? "✎ " : ""}${esc(x.info.name)}</b>
      <span class="lcmeta">${stars(x.info.stufe)} <span>${x.info.n} ${fzw(x.info, x.info.n)}</span></span><span class="syms">${symHtml(x.info.sym)}</span></button>`
          )
          .join("")
      : `<p class="meta">${infos.length ? "Kein Level passt zum Filter." : esc(leer || "Keine Karten.")}</p>`;
    grid.querySelectorAll(".lccard").forEach(b => (b.onclick = () => show(+b.dataset.i)));
  }
  function show(i) {
    sel = i;
    const k = infos.findIndex(x => x.i === i),
      x = infos[k],
      f = x.info,
      before = new Set(
        infos
          .slice(0, k)
          .filter(q => !q.own)
          .flatMap(q => q.info.sym)
      ),
      neu = x.own ? [] : f.sym.filter(s => !before.has(s));
    prev.hidden = false;
    d.classList.add("haspre");
    prev.innerHTML = `<button type="button" class="small lcback" id="lcBack">← Zurück zur Übersicht</button><h3>${esc(f.name)} ${stars(f.stufe)}</h3><div class="big">${f.svg}</div>
      ${f.story ? `<p>${esc(f.story)}</p>` : ""}${neu.length ? `<p class="neu"><b>Neu in diesem Level:</b> ${neu.map(s => SY[s][0] + " " + SY[s][1]).join(", ")}</p>` : ""}
      <h4>Wer ${f.fz ? (f.art === "flug" ? "fliegt" : "fährt") : "fährt"}?</h4><ul class="lcveh">${f.veh.map(v => `<li><b>${esc(v.person)}</b> <span class="meta">${esc(v.label)}</span> ${f.art === "hinueber" ? (v.dir > 0 ? "links → rechts" : "rechts → links") : `${esc(v.from)}${v.to ? " → " + esc(v.to) : ""}${v.bis ? ` <span class="meta">bis ${v.bis}</span>` : ""}`}</li>`).join("")}</ul>
      <div class="opts"><button type="button" id="lcGo" class="big">▶ Spielen</button></div>`;
    prev.querySelector("#lcGo").onclick = () => {
      d.close();
      d.remove();
      onPick(i);
    };
    prev.querySelector("#lcBack").onclick = () => {
      prev.hidden = true;
      d.classList.remove("haspre");
      sel = null;
      render();
    };
    render();
  }
  d.querySelector("#lcSt").onchange = e => {
    fSt = e.target.value;
    render();
  };
  d.querySelector("#lcN").onchange = e => {
    fN = e.target.value;
    render();
  };
  d.querySelector("#lcSym").onchange = e => {
    fSym = e.target.value;
    render();
  };
  d.querySelector("#lcX").onclick = () => {
    d.close();
    d.remove();
  };
  d.addEventListener("cancel", () => d.remove());
  (extra || []).forEach(([t, fn]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "small";
    b.textContent = t;
    b.onclick = () => {
      d.close();
      d.remove();
      fn();
    };
    d.querySelector(".lcextra").appendChild(b);
  });
  render();
  if (d.showModal) d.showModal();
  else d.setAttribute("open", "");
  const c = grid.querySelector(".lccard.cur");
  if (c) c.scrollIntoView({ block: "nearest" });
  return d;
}
