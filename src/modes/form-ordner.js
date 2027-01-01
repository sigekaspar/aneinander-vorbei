/* Schiene, Wasser, Luft: Levelwahl und Schluss wie in der Strassenwelt (Wunsch 10.12.2026: «die Strasse ist das Vorbild»).
   - Knopf «🗂 Karten» mit den Reitern «Hauptkarten» und «Eigene Karten» als Kärtchen (Mini-Karte, Sterne, Besonderes, Vorschau «Wer fährt?»)
   - Schluss: «Nächstes Level», «Nochmals spielen», «▶ Wiederholung» (Zeitraffer mit Spur, src/wiederholung.js)
   Jede Welt liefert ihre Levels (fertig gebaut, mit tracks/wege und deco.namen) und ihre Zeichenfunktionen. */
import { levelSelect, wiederholungImMenue } from "../ui.js";
import { openKarten } from "../levelcards.js";
import { zufallKnopf } from "../bauen-link.js";
import { loescheKarte } from "../fuss-karten.js";
import { createReplay } from "../wiederholung.js";
import { el } from "../draw/pen.js";

const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const COL = ["#d8343a", "#2f6fd0", "#f2a000", "#27ae60", "#9b51e0", "#e0b000", "#16a3a3", "#e86fb0"];

/* Besonderheiten pro Welt (Symbol, Wort) – erscheinen auf dem Kärtchen und im Filter */
export const FORM_SYM = {
  weiche: ["⑂", "Weiche"],
  kreuzung: ["✚", "Kreuzung"],
  doppelspur: ["═", "Doppelspur"],
  tunnel: ["🕳", "Tunnel"],
  halt: ["🚉", "Halt unterwegs"],
  gueter: ["📦", "Güterzug"],
  ic: ["⚡", "Schneller Zug"],
  schleuse: ["⛩", "Schleuse"],
  hafen: ["⚓", "Hafen"],
  fluss: ["〰", "Fluss mit Strömung"],
  meer: ["🌊", "See oder Meer"],
  kontrolle: ["🛟", "Kontrollschiff"],
  piste: ["🛬", "Piste"],
  rollweg: ["🛞", "Rollweg"],
  schlepper: ["🚜", "Schlepper"],
  heli: ["🚁", "Helikopter"],
  springer: ["🪂", "Fallschirm"],
  warteschlaufe: ["🌀", "Warteschlaufe"]
};

function symVon(welt, L) {
  const s = new Set();
  const wege = Object.values(L.tracks || L.wege || {});
  if (welt === "bahn") {
    (L.kacheln || []).forEach(t => {
      if (t.art === "weiche") s.add("weiche");
      if (t.art === "kreuzung") s.add("kreuzung");
      if (t.teile || t.art === "spurwechsel") s.add("doppelspur");
      if (t.tunnel) s.add("tunnel");
    });
    if (wege.some(w => w.zones && w.zones.some && w.zones.some(z => z && z.tunnel))) s.add("tunnel");
    (L.trains || []).forEach(t => {
      if ((t.halte || []).length) s.add("halt");
      if (/Güter|Kies/i.test(t.typ)) s.add("gueter");
      if (/IC/.test(t.typ)) s.add("ic");
    });
  } else if (welt === "kanal") {
    wege.forEach(w => {
      if (w.art === "kammer") s.add("schleuse");
      if (w.art === "hafen") s.add("hafen");
      if (w.art === "fluss") s.add("fluss");
      if (w.art === "meer" || w.art === "see") s.add("meer");
    });
    (L.schiffe || []).forEach(t => /Kontroll/i.test(t.typ) && s.add("kontrolle"));
  } else {
    wege.forEach(w => {
      if (w.art === "piste") s.add("piste");
      if (w.art === "rollweg") s.add("rollweg");
      if (w.art === "vorfeld") s.add("schlepper");
      if (w.art === "platz") s.add("heli");
    });
    (L.flugzeuge || []).forEach(t => {
      if (/Heli/i.test(t.typ)) s.add("heli");
      if (t.springer || /Springer|Fallschirm/i.test(t.auftrag || "")) s.add("springer");
    });
  }
  return [...s];
}

/* Mini-Karte aus den Wegen des Levels (für Kärtchen und Vorschau) */
export function miniSvg(welt, L) {
  const [w, h] = L.size || [400, 200],
    [ox, oy] = L.origin || [0, 0];
  const wege = Object.values(L.tracks || L.wege || {});
  const line = (pts, st) =>
    `<polyline points="${pts.map(p => p.join(",")).join(" ")}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${st}/>`;
  const sc = Math.max(w, h) / 200;
  let body = "";
  if (welt === "bahn")
    body = wege
      .map(
        t =>
          line(t.pts, `stroke="${t.bahnhof ? "#c9b98a" : "#8a7a62"}" stroke-width="${7 * sc}"`) +
          line(t.pts, `stroke="#3d3d3d" stroke-width="${2.2 * sc}"`)
      )
      .join("");
  else if (welt === "kanal")
    body = wege
      .map(t => {
        const b = { meer: 14, see: 12, hafen: 12, fluss: 9, vorhafen: 8, kammer: 6, seekanal: 8 }[t.art] || 6;
        return line(t.pts, `stroke="${t.art === "kammer" ? "#7fb1d9" : "#a9d3f0"}" stroke-width="${b * sc}"`);
      })
      .join("");
  else
    body = wege
      .map(t => {
        if (t.art === "strecke") return line(t.pts, `stroke="#8fc1ec" stroke-width="${2.5 * sc}" stroke-dasharray="${6 * sc} ${4 * sc}"`);
        if (t.art === "piste") return line(t.pts, `stroke="#555" stroke-width="${9 * sc}"`);
        if (t.art === "vorfeld" || t.art === "gate") return line(t.pts, `stroke="#c8c8c8" stroke-width="${8 * sc}"`);
        if (t.art === "platz") return line(t.pts, `stroke="#9fd09a" stroke-width="${8 * sc}"`);
        return line(t.pts, `stroke="#9a9a9a" stroke-width="${4 * sc}"`);
      })
      .join("");
  const namen = ((L.deco && L.deco.namen) || [])
    .map(
      ([n, x, y]) =>
        `<text x="${x}" y="${y}" font-size="${11 * sc}" text-anchor="middle" fill="#333" font-family="Patrick Hand, sans-serif">${esc(n)}</text>`
    )
    .join("");
  const bg = welt === "bahn" ? "#f3efe2" : welt === "kanal" ? "#eef3e4" : "#edf3e6";
  return `<svg viewBox="${ox} ${oy} ${w} ${h}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg"><rect x="${ox}" y="${oy}" width="${w}" height="${h}" fill="${bg}"/>${body}${namen}</svg>`;
}

/* Infos für ein Kärtchen (gleiches Format wie levelcards.js) */
export function formInfo(welt, L, name) {
  const fz = L.trains || L.schiffe || L.flugzeuge || [];
  const n = fz.length;
  return {
    name: name || L.name,
    stufe: n <= 1 ? "leicht" : n <= 3 ? "mittel" : "schwer",
    n,
    persons: n,
    sym: symVon(welt, L),
    symTab: FORM_SYM,
    svg: miniSvg(welt, L),
    story: L.story || "",
    art: welt,
    veh: fz.map(v => ({ person: v.id, label: v.typ || "", from: v.start || v.von || "", to: v.ziel || "", bis: "" })),
    fz: welt === "bahn" ? ["Zug", "Züge"] : welt === "kanal" ? ["Schiff", "Schiffe"] : ["Flugzeug", "Flugzeuge"]
  };
}

/* Levelwahl wie bei Strasse · Kachel: Knopf «Karten», «Bauen» im Menü.
   o: { welt, titel, lvl, haupt: [{i, name, L, stars}], eigene: [{i, name, L}], onPick(i), bauen: Knöpfe aus bauen-link.js,
        key: Speicher der eigenen Karten, geloescht(i): Levelwahl neu aufbauen; eigene[].k und .d: Platz und Inhalt im Speicher } */
export function formNav(o) {
  const items = o.haupt
    .map(x => ({ i: x.i, name: x.name + (x.stars ? " " + "★".repeat(x.stars) : ""), kap: x.kap }))
    .concat(o.eigene.map(x => ({ i: x.i, name: x.name, own: true })));
  const karte = (x, own) => ({ i: x.i, own, info: formInfo(o.welt, typeof x.L === "function" ? x.L() : x.L, x.name) });
  levelSelect(o.lvl, items, o.onPick, o.bauen, () =>
    openKarten({
      kind: o.welt,
      title: o.titel + ": Karten",
      cur: o.lvl,
      onPick: o.onPick,
      extra: zufallKnopf(),
      haupt: { items: o.haupt.map(x => karte(x, false)) },
      eigene: {
        items: o.eigene.map(x => karte(x, true)),
        leer: "Hier stehen Karten aus dem alten Baukasten. Neue Karten baust und spielst du mit «✎ Bauen».",
        extra: o.bauen,
        loeschen: i => {
          const x = o.eigene.find(y => y.i === i);
          if (loescheKarte(o.key, x.k, x.d)) o.geloescht(i);
        }
      }
    })
  );
}

/* Knöpfe in der Schlussmeldung, wie bei der Strasse */
export function schlussKnoepfe({ naechster, nochmals, replay, mitReplay }) {
  return (naechster ? [["Nächstes Level →", naechster]] : [])
    .concat([["Nochmals spielen", nochmals]])
    .concat(mitReplay ? [["▶ Wiederholung", replay]] : []);
}

/* Wiederholung für Schiene, Wasser, Luft.
   o: { svg, vorLayer (Gruppe, vor der die Spur liegt), hist (Funktion → Zustände vor jeder Runde), bilder (Funktion → Bildfolgen je Runde),
        getG, setG, zeichne(bild), kopf(bild|null) → [[x,y]|null] je Fahrzeug, update, say, busy, endMsg } */
export function formReplay(o) {
  let bild = null,
    gTrail = null,
    T = null;
  const R = createReplay({
    history: () => o.hist(),
    busy: () => o.busy(),
    snapshot: () => o.getG(),
    apply: f => {
      clearTimeout(T);
      bild = null;
      o.setG(f);
      o.update();
    },
    animTo: (f, ms, done) => {
      const H = o.hist(),
        k = H.indexOf(f),
        frames = (k > 0 ? o.bilder()[k - 1] : o.bilder()[H.length - 1]) || [];
      let j = 0;
      const dt = frames.length ? Math.max(20, ms / frames.length) : ms;
      const tick = () => {
        if (j < frames.length) {
          bild = frames[j++];
          o.zeichne(bild);
          T = setTimeout(tick, dt);
          return;
        }
        bild = null;
        o.setG(f);
        o.update();
        done();
      };
      tick();
    },
    finish: f => {
      clearTimeout(T);
      bild = null;
      o.setG(f);
      o.update();
      o.say("");
      if (o.endMsg) o.endMsg();
    },
    say: (t, k, b) => o.say(t, k, b),
    redraw: () => (bild ? o.zeichne(bild) : o.update()),
    positions: () => o.kopf(bild),
    drawTrail: P => {
      if (gTrail) gTrail.remove();
      gTrail = null;
      if (!P) return;
      const svg = o.svg(),
        vor = o.vorLayer && o.vorLayer();
      gTrail = el("g", { class: "trail", "pointer-events": "none" }, svg);
      if (vor && vor.parentNode === svg) svg.insertBefore(gTrail, vor);
      P.forEach((pts, i) => {
        if (!pts || pts.length < 2) return;
        el(
          "polyline",
          {
            points: pts.map(p => p.join(",")).join(" "),
            fill: "none",
            stroke: (o.farbe && o.farbe(i)) || COL[i % COL.length],
            "stroke-width": o.spurBreite || 2,
            "stroke-dasharray": "5 3",
            "stroke-linecap": "round",
            "stroke-linejoin": "round",
            opacity: 0.75
          },
          gTrail
        );
      });
    }
  });
  wiederholungImMenue(
    () => R.start(),
    () => o.hist().length > 0 && !o.busy() && !R.running && !document.body.classList.contains("net-player")
  );
  return {
    start: () => R.start(),
    stop: () => R.stop(),
    reset: () => {
      clearTimeout(T);
      bild = null;
      R.reset();
      if (gTrail) gTrail.remove();
      gTrail = null;
    },
    get running() {
      return R.running;
    }
  };
}
