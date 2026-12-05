/* Gesamtmodus: Bahnplan mit Stellwerk und Zugkarten über der Wabenwelt.
   Der Waben-Modus fragt pro Runde: schritt() → Ergebnis der Bahn (noch nicht übernommen), dann
   übernehmen(res) nach einer gelungenen Runde. Zwischendurch zeichnet zeichne(t) die Züge (t = 0…1 der Runde). */
import * as B from "../engine/bahn.js";
import * as GZ from "../engine/gesamt.js";
import { el, txt } from "../draw/pen.js";
import * as GL from "../draw/gleis.js";
import { h, esc } from "../ui.js";

const FARBEN = ["#d64545", "#3f7fd6", "#3fa36a", "#c58a1a", "#8a5bd0", "#d0609a"];
const ROT = "#d64545",
  GRUEN = "#2f9a57";

export function bahnPanel(vor, G, hooks) {
  /* G: Eintrag aus GESAMT. hooks: { say, update, kannStellen(), kannFahren(i) } */
  const L = { ...G.netz, name: G.name, story: G.story, start: 480, trains: G.trains.map(t => ({ ...t })) };
  const N = B.build(L);
  const F = GL.form(L);
  let g = B.newGame(N),
    plan = L.trains.map(() => 0),
    turn = L.trains.map(() => false),
    vorschau = null; /* Schritt der laufenden Runde (für die Animation) */
  const sec = h("section", { class: "box gesamtbahn" });
  sec.innerHTML = `<h2 class="hand">Bahn · Stellwerk</h2><p class="meta">Tippe auf ein Signal (rot ↔ grün) oder eine Weiche. Tempo der Züge unten. «Los!» fährt Bahn und Stadt zusammen. Das graue Feld ist die Stadt: Dort fahren Züge höchstens 50 km/h.</p>`;
  const NS = "http://www.w3.org/2000/svg",
    svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${L.size[0]} ${L.size[1]}`);
  svg.setAttribute("class", "gbmap");
  svg.style.width = "100%";
  svg.style.maxHeight = "260px";
  sec.appendChild(svg);
  const karten = h("div", { class: "gbcards" });
  sec.appendChild(karten);
  vor.before(sec);
  const gBase = el("g", {}, svg),
    gDyn = el("g", {}, svg),
    gZug = el("g", {}, svg);
  const col = i => FARBEN[i % FARBEN.length];

  /* Wagen eines Felds als Linienzug auf den gerundeten Gleisen bzw. Weichenbögen */
  function seg(c, prevC, nextC, half) {
    const x = N.cells[c];
    if (!x.knoten) {
      const mid = (x.s0 + x.s1) / 2;
      if (half != null) return x.A === half && x.B !== half ? F.sub(x.track, x.s0, mid) : F.sub(x.track, mid, x.s1);
      return F.sub(x.track, x.s0, x.s1);
    }
    const zu = o => {
      if (o == null) return [[x.x, x.y]];
      const z = N.cells[o],
        a = F.arm[x.knoten] && F.arm[x.knoten][z.knoten || z.track];
      if (!a) return [[x.x, x.y]];
      return z.knoten ? B.subpath(a, 0, B.plen(a) / 2) : a;
    };
    if (half != null) return zu(half).slice().reverse();
    return zu(prevC).slice().reverse().concat(zu(nextC).slice(1));
  }
  function base() {
    gBase.innerHTML = "";
    const D = L.deco || {};
    if (D.stadt)
      el(
        "rect",
        {
          x: D.stadt[0],
          y: D.stadt[1],
          width: D.stadt[2],
          height: D.stadt[3],
          rx: 6,
          fill: "#ececec",
          stroke: "#bbb",
          "stroke-dasharray": "4 3"
        },
        gBase
      );
    (D.perrons || []).forEach(([x0, x1, y]) => el("rect", { x: x0, y: y - 2, width: x1 - x0, height: 4, rx: 2, fill: "#efe2b0" }, gBase));
    GL.netz(gBase, L, F);
    (D.namen || []).forEach(([n, x, y, s]) => txt(gBase, x, y, n, { size: s, anchor: "middle" }));
  }
  function dyn() {
    gDyn.innerHTML = "";
    Object.values(N.KD).forEach(d => {
      const cx = d.pos[0],
        cy = d.pos[1],
        w = g.W[d.id] || 0,
        b = el("g", { class: "hit", style: "cursor:pointer" }, gDyn);
      el("circle", { cx, cy, r: 10, fill: "#fff", "fill-opacity": 0.6, stroke: "#333", "stroke-width": 1.2 }, b);
      if (d.branches) {
        const stueck = c => {
          const z = N.cells[c],
            a = F.arm[d.id] && F.arm[d.id][z.knoten || z.track];
          return a ? B.subpath(a, 0, Math.min(9, B.plen(a))) : [[cx, cy]];
        };
        d.branches.forEach((c, k) => {
          if (k !== w)
            el("path", { d: GL.P(stueck(c)), fill: "none", stroke: "#9a9a9a", "stroke-width": 1.4, "stroke-dasharray": "1.6 1.2" }, b);
        });
        const weg = stueck(d.stem).slice().reverse().concat(stueck(d.branches[w]).slice(1));
        el(
          "path",
          { d: GL.P(weg), fill: "none", stroke: "#111", "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round" },
          b
        );
      }
      b.addEventListener("click", e => (e.stopPropagation(), stellen("kn", d.id)));
    });
    N.SG.forEach(s => {
      const on = !!g.G[s.key],
        b = el("g", { class: "hit", style: "cursor:pointer" }, gDyn);
      const sx = s.p[0] - s.dir[1] * 9 * s.side,
        sy = s.p[1] + s.dir[0] * 9 * s.side;
      el("circle", { cx: sx, cy: sy, r: 5.5, fill: on ? "#7fd19d" : "#fff", stroke: on ? GRUEN : ROT, "stroke-width": 1.8 }, b);
      b.addEventListener("click", e => (e.stopPropagation(), stellen("sig", s.key)));
    });
  }
  function zuege(stand) {
    gZug.innerHTML = "";
    stand.forEach((p, i) => {
      const cs = p.cells,
        hh = p.h && cs.length > 1;
      const s = g.S[i],
        nah = (a, b) => Math.hypot(a[0] - b.x, a[1] - b.y);
      const wagen = cs.map((c, k) => {
        const half = hh && k === 0 ? cs[1] : hh && k === cs.length - 1 ? cs[k - 1] : null;
        let pts = seg(c, cs[k - 1], cs[k + 1], half);
        const vorne = cs[k - 1] != null ? N.cells[cs[k - 1]] : null,
          hinten = cs[k + 1] != null ? N.cells[cs[k + 1]] : s.prev != null && s.prev !== c ? N.cells[s.prev] : null,
          a = pts[0],
          e = pts[pts.length - 1];
        if (vorne ? nah(e, vorne) < nah(a, vorne) : hinten && nah(a, hinten) < nah(e, hinten)) pts = pts.slice().reverse();
        return pts;
      });
      const grp = el("g", { opacity: s.done ? 0.45 : 1 }, gZug);
      GL.zug(grp, wagen, col(i));
      const f = N.cells[cs[0]];
      txt(gZug, f.x, f.y - 9, L.trains[i].id, { size: 7.5, fill: col(i), halo: 2 });
    });
  }
  function stellen(what, key) {
    if (vorschau) return;
    if (!hooks.kannStellen()) return hooks.say("Weichen und Signale stellt das Stellwerk (Spielleitung).", "bad");
    if (what === "sig") g.G[key] = !g.G[key];
    else if (!B.setWeiche(N, g, key)) return hooks.say("Auf der Weiche steht ein Zug – sie lässt sich nicht umstellen.", "bad");
    dyn();
    hooks.update();
  }
  function karte() {
    karten.innerHTML = L.trains
      .map((t, i) => {
        const s = g.S[i];
        return `<div class="gbcard${s.done ? " done" : ""}" style="border-color:${col(i)}"><b style="color:${col(i)}">${esc(t.id)}</b> ${esc(B.TYP[t.typ].name)} → ${esc(t.ziel)}${t.halte && t.halte.length ? " (Halt: " + t.halte.map(x => esc(typeof x === "string" ? x : x.at)).join(", ") + ")" : ""} · Wunsch ${fmt(480 + t.wunsch)}
        <span class="gbctl"><button type="button" class="small" data-m="${i}">−</button> <b id="gbv${i}">${B.kmh(plan[i])}</b> km/h <button type="button" class="small" data-p="${i}">+</button> <button type="button" class="small" data-u="${i}" aria-pressed="${turn[i]}">↺</button></span>
        <span class="meta" id="gbn${i}">${s.done ? "angekommen" : s.h ? "steht zwischen zwei Feldern" : ""}</span></div>`;
      })
      .join("");
    karten.querySelectorAll("[data-m],[data-p]").forEach(b =>
      b.addEventListener("click", () => {
        const i = +(b.dataset.m || b.dataset.p);
        if (!hooks.kannFahren(i) || vorschau) return;
        const a = B.allowed(N, g, i),
          k = a.findIndex(x => Math.abs(x - plan[i]) < 1e-9);
        plan[i] = a[Math.max(0, Math.min(a.length - 1, (k < 0 ? 0 : k) + (b.dataset.p != null ? 1 : -1)))];
        turn[i] = false;
        karte();
        hooks.update();
      })
    );
    karten.querySelectorAll("[data-u]").forEach(b =>
      b.addEventListener("click", () => {
        const i = +b.dataset.u;
        if (!hooks.kannFahren(i) || vorschau) return;
        if (g.S[i].v !== 0) return hooks.say("Umkehren geht nur im Stand.", "bad");
        turn[i] = !turn[i];
        if (turn[i]) plan[i] = 0;
        karte();
      })
    );
  }
  const fmt = m => Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
  function zeichne(t) {
    if (vorschau && vorschau.snaps) {
      const k = Math.min(vorschau.snaps.length - 1, Math.round(t * (vorschau.snaps.length - 1)));
      zuege(vorschau.snaps[k]);
    } else zuege(g.S);
    dyn();
  }
  base();
  zeichne(0);
  karte();

  return {
    N,
    L,
    get g() {
      return g;
    },
    /* Bahn-Schritt für diese Runde (übernimmt nichts). Kuppelt die Stadtzüge der Wabenwelt. */
    schritt(Wd) {
      const g1 = JSON.parse(JSON.stringify(g));
      turn.forEach((tu, i) => tu && B.turn(N, g1, i));
      const res = B.step(N, g1, plan);
      if (res.crash) return { crash: res.crash };
      const v = plan.map((p, i) => (turn[i] ? 0 : p));
      GZ.koppeln(
        Wd,
        GZ.stadtLage(N, G.gleis, g1, res.g, v),
        L.trains.map(t => t.len)
      );
      vorschau = res;
      return res;
    },
    abbrechen(Wd) {
      vorschau = null;
      this.stand(Wd);
      zeichne(0);
    },
    uebernehmen(res, Wd) {
      g = res.g;
      vorschau = null;
      turn = turn.map(() => false);
      plan = plan.map((p, i) => (B.allowed(N, g, i).includes(p) ? p : 0));
      (res.ev || []).forEach(e => {
        if (e.type === "zwang")
          hooks.say(
            `${L.trains[e.i].id}: Zwangsbremsung (${e.why === "signal" ? "rotes Signal" : e.why === "tempo" ? "zu schnell" : e.why === "weiche" ? "Weiche falsch" : e.why}) – 2 Runden Stillstand.`,
            "bad"
          );
      });
      this.stand(Wd);
      karte();
      zeichne(0);
    },
    stand(Wd) {
      GZ.koppeln(
        Wd,
        GZ.stand(N, G.gleis, g),
        L.trains.map(t => t.len)
      );
    },
    zeichne,
    fertig: () => g.S.every(s => s.done),
    spaet: () => L.trains.filter((t, i) => g.S[i].arr != null && g.S[i].arr > t.wunsch).map(t => t.id),
    zustand: () => ({ g, plan, turn }),
    setzen(z, Wd) {
      if (!z) return;
      g = z.g;
      plan = z.plan.slice();
      turn = z.turn.slice();
      vorschau = null;
      this.stand(Wd);
      karte();
      zeichne(0);
    },
    weg() {
      sec.remove();
    }
  };
}
