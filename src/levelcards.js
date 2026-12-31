/* Levelwahl als Kärtchen: Mini-Karte, Name, Schwierigkeit, Anzahl Fahrzeuge, Symbole für das Besondere,
   Vorschau vor dem Start und Filter. Für «Eine Strasse» und die Kachelwelt. */
import * as S from "./engine/strasse.js";
import * as KACHEL from "./engine/welt.js";
import * as WABE from "./engine/wabe.js";
import { fmt } from "./ui.js";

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

/* ---------- Kachel- und Wabenwelt (W = Motor), auch «Zu Fuss» ---------- */
const FUSSFARBEN = ["#a777ff", "#41c46a", "#e7b416", "#e754b8", "#2aa7b8", "#b5651d"];
function weltInfo(t, W) {
  const P = W.parseWorld(t),
    hex = W === WABE;
  if (!hex && !P.cols) return null;
  if (hex && !Object.keys(P.tiles).length) return null;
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
  /* Mitte jeder Kachel in Bildpunkten, r = halbe Kachel, U = Richtung der Strassenarme */
  const roh = tiles.map(q => (hex ? W.center(q) : [(q.x + 0.5) * W.TILE, (q.y + 0.5) * W.TILE])),
    rund = hex ? W.TILE * 0.58 : W.TILE / 2,
    x0 = hex ? Math.min(...roh.map(p => p[0])) - W.TILE / 2 : 0,
    y0 = hex ? Math.min(...roh.map(p => p[1])) - rund : 0,
    B0 = hex ? Math.max(...roh.map(p => p[0])) + W.TILE / 2 - x0 : P.cols * W.TILE,
    H0 = hex ? Math.max(...roh.map(p => p[1])) + rund - y0 : P.rows * W.TILE,
    k = Math.max(6 / W.TILE, Math.min(260 / B0, 140 / H0)),
    T = W.TILE * k,
    Wd = B0 * k,
    H = H0 * k,
    mitte = q => {
      const p = hex ? W.center(q) : [(q.x + 0.5) * W.TILE, (q.y + 0.5) * W.TILE];
      return [(p[0] - x0) * k, (p[1] - y0) * k];
    },
    U = d => (hex ? W.UV[d] : W.DIR[d]);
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
    const [x, y] = mitte(q),
      fl = FILL[q.type] || (hex && q.type === "strasse" ? FILL.wiese : null);
    if (hex && fl) {
      const a = T / 2,
        c = T * 0.2887;
      g += `<path d="M${x - a} ${y - c}L${x} ${y - 2 * c}L${x + a} ${y - c}V${y + c}L${x} ${y + 2 * c}L${x - a} ${y + c}Z" fill="${fl}"/>`;
    } else if (fl) g += `<rect x="${x - T / 2}" y="${y - T / 2}" width="${T}" height="${T}" fill="${fl}"/>`;
  });
  tiles.forEach(q => {
    if (q.type !== "strasse") return;
    const [x, y] = mitte(q),
      w = Math.max(2, (((W.STREETS[q.kind] || {}).w || 60) / 150) * T);
    (q.arms || []).forEach(d => {
      const [dx, dy] = U(d);
      g += `<line x1="${x}" y1="${y}" x2="${x + (dx * T) / 2}" y2="${y + (dy * T) / 2}" stroke="#bdbdbd" stroke-width="${w}" stroke-linecap="${hex ? "round" : "square"}"/>`;
    });
    g += `<circle cx="${x}" cy="${y}" r="${q.kreisel ? w : w / 2}" fill="#bdbdbd"/>`;
    if (q.kreisel) g += `<circle cx="${x}" cy="${y}" r="${w * 0.4}" fill="#b8e2b0"/>`;
  });
  const pl = P.places || {},
    leute = P.fuss ? P.fuss.leute : null;
  (leute ? leute.map(f => ({ from: f.weg[0] })) : P.vehicles).forEach((v, i) => {
    const p = pl[v.from];
    if (!p) return;
    const [x, y] = mitte(p),
      f = leute ? FUSSFARBEN : COL;
    g += `<circle cx="${x + (leute ? (i % 3) * 4 - 4 : 0)}" cy="${y}" r="${Math.max(2.5, T * 0.16)}" fill="${f[i % f.length]}" stroke="#222" stroke-width=".6"/>`;
  });
  if (leute)
    return {
      name: P.name,
      stufe: P.stufe || "",
      story: P.story || "",
      n: leute.length,
      persons: leute.length,
      fz: ["Person", "Personen"],
      art: "fuss",
      veh: leute.map(f => ({
        label: f.n,
        person: f.name,
        from: f.weg[0],
        to: f.weg.slice(1).join(" → "),
        bis: f.bis != null ? fmt(f.bis) : ""
      })),
      sym: [...sym],
      svg: `<svg viewBox="0 0 ${Wd} ${H}" role="img" aria-label="Mini-Karte">${g}</svg>`,
      kap: ""
    };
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
      bis: v.deadline != null ? fmt(v.deadline) : ""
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
      r = kind === "strasse" ? strasseInfo(t) : weltInfo(t, kind === "waben" ? WABE : KACHEL);
    } catch (e) {
      r = null;
    }
    cache.set(k, r);
  }
  return cache.get(k);
}

/* Dialog «Karten» mit zwei Reitern: haupt und eigene, je { items: [{i, text, own}], leer, extra: [[Text, fn, id]] }. extra: Knöpfe für beide.
   eigene.loeschen(i): Karte vom Gerät löschen und die Levelwahl neu aufbauen. Danach geht der Dialog mit der neuen Liste wieder auf.
   So ist die Wahl in allen Welten gleich (Rückmeldung 26.12.2026) */
export function openKarten({ haupt, eigene, extra, cur, ...o }) {
  const auf = t => {
    const s = t === "eigene" ? eigene : haupt;
    openCards({
      ...o,
      cur,
      items: s.items,
      leer: s.leer,
      loeschen:
        s.loeschen &&
        (i => {
          s.loeschen(i);
          document.getElementById("kartenBtn").click();
          document.getElementById("reiter-eigene").click();
        }),
      extra: (extra || []).concat(s.extra || []),
      reiter: [
        ["haupt", "Hauptkarten", haupt.items.length],
        ["eigene", "Eigene Karten", eigene.items.length]
      ].map(([k, n, z]) => ({ id: "reiter-" + k, n: `${n} (${z})`, an: k === t, los: () => auf(k) }))
    });
  };
  auf(eigene.items.some(x => x.i === cur) ? "eigene" : "haupt");
}
/* Dialog mit Kärtchen. items: [{i, text, own}] in der Reihenfolge der Liste. */
export function openCards({ kind, items, cur, onPick, title, leer, extra, reiter, loeschen }) {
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
    ${reiter ? `<div class="lcreiter" role="tablist">${reiter.map(r => `<button type="button" role="tab" id="${r.id}" aria-selected="${r.an}">${esc(r.n)}</button>`).join("")}</div>` : ""}
    <div class="lcfilter"${infos.length > 8 ? "" : " hidden"}><label>Schwierigkeit <select id="lcSt"><option value="">alle</option>${STUFEN.map(s => `<option>${s}</option>`).join("")}<option value="eigen">eigene</option></select></label>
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
      <h4>Wer ${{ flug: "fliegt", fuss: "geht" }[f.art] || "fährt"}?</h4><ul class="lcveh">${f.veh.map(v => `<li><b>${esc(v.person)}</b> <span class="meta">${esc(v.label)}</span> ${f.art === "hinueber" ? (v.dir > 0 ? "links → rechts" : "rechts → links") : `${esc(v.from)}${v.to ? " → " + esc(v.to) : ""}${v.bis ? ` <span class="meta">bis ${v.bis}</span>` : ""}`}</li>`).join("")}</ul>
      <div class="opts"><button type="button" id="lcGo" class="big">▶ Spielen</button>${x.own && loeschen ? `<button type="button" id="lcWeg">🗑 Löschen</button>` : ""}</div>`;
    const weg = prev.querySelector("#lcWeg");
    if (weg)
      weg.onclick = () => {
        if (!weg.dataset.sicher) {
          weg.dataset.sicher = "1";
          weg.textContent = "Wirklich löschen?";
          return;
        }
        d.close();
        d.remove();
        loeschen(i);
      };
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
  (reiter || []).forEach(r => (d.querySelector("#" + r.id).onclick = () => r.an || r.los()));
  (extra || []).forEach(([t, fn, id]) => {
    const b = document.createElement("button");
    if (id) b.id = id;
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
