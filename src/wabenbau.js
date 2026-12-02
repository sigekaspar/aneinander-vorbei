/* Wabenwelt · grafischer Baukasten. Bearbeitet die Waben-Schreibweise (der Text bleibt die Quelle):
   Strasse ziehen (Wabe antippen, dann die Nachbarwabe), Kreisel, Gleis, Wasser, Landschaft, Orte, Fahrzeuge, Verkehr, Radieren.
   Rund um die Welt stehen leere Waben (+): Wer darauf baut, macht die Welt grösser. */
import * as E from "./engine/wabe.js";
import { hexPts, pts } from "./draw/waben.js";
import { el, txt } from "./draw/pen.js";

const { DIR, OPP, EDGES } = E;
export const STRASSEN = ["Hauptstrasse", "Dorfstrasse", "Quartierstrasse", "Gasse", "Kiesweg", "Brücke", "Autostrasse"];
export const LANDSCHAFT = ["Wiese", "Wald", "Park", "Berg", "Stadt"];
const LANDK = LANDSCHAFT.map(s => s.toLowerCase());
export const FAHRZEUGE = [
  "Auto",
  "Velo",
  "Töff",
  "Pizzakurier",
  "Neunplätzer",
  "Kleinbus",
  "Bus",
  "Gelenkbus",
  "Lastwagen",
  "Polizei",
  "Ambulanz",
  "Feuerwehr"
];
export const VERKEHR = ["Auto", "Velo", "Töff", "Pizzakurier", "Neunplätzer", "Kleinbus", "Lastwagen"];

/* ---------- Text: Zeilen lesen und schreiben ---------- */
const key = (q, r) => q + "," + r;
export function kacheln(text) {
  const out = new Map();
  text.split("\n").forEach((l, i) => {
    const m = l.match(/^kachel:\s*(-?\d+)\s+(-?\d+)\s+(\S+)\s*(.*)$/);
    if (!m) return;
    const rest = m[4].trim().split(/\s+/).filter(Boolean);
    let arms = [];
    if (rest.length && !rest[0].includes("=") && !/^(insel|tunnel)$/i.test(rest[0]))
      arms = E.parseArms(rest.shift()).map(([d, k]) => [d, k || null]);
    out.set(key(+m[1], +m[2]), { q: +m[1], r: +m[2], art: m[3], arms, opts: rest, line: i });
  });
  return out;
}
const zeile = t =>
  `kachel: ${t.q} ${t.r} ${t.art}${t.arms.length ? " " + t.arms.map(([d, k]) => (k ? d + ":" + k : d)).join(",") : ""}${t.opts.length ? " " + t.opts.join(" ") : ""}`;
const istStrasse = t => t && !LANDK.includes(t.art.toLowerCase()) && !/^(gleis|wasser|parkplatz)$/i.test(t.art);
const istLand = t => t && LANDK.includes(t.art.toLowerCase());
/* Kante von A nach B (Nachbarn) */
export function kante(a, b) {
  return EDGES.find(d => a.q + DIR[d][0] === b.q && a.r + DIR[d][1] === b.r) || null;
}
/* Text mit geänderten Kacheln schreiben: map (Schlüssel → Kachel oder null zum Löschen) */
function schreiben(text, map) {
  const lines = text.split("\n"),
    alt = kacheln(text),
    weg = new Set(),
    neu = [];
  map.forEach((t, k) => {
    const a = alt.get(k);
    if (!t) {
      if (a) weg.add(a.line);
    } else if (a) lines[a.line] = zeile(t);
    else neu.push(zeile(t));
  });
  let out = lines.filter((_, i) => !weg.has(i));
  if (neu.length) {
    /* neue Kacheln hinter die letzte Kachelzeile */
    let at = -1;
    out.forEach((l, i) => /^kachel:/.test(l) && (at = i));
    if (at < 0) at = out.findIndex(l => /^(ort|fahrzeug|verkehr|haltestelle|linie|zug):/.test(l)) - 1;
    if (at < -1) at = out.length - 1;
    out.splice(at + 1, 0, ...neu);
  }
  return out.join("\n");
}
const kopie = t => t && { ...t, arms: t.arms.map(a => a.slice()), opts: t.opts.slice() };

/* Strasse von A nach B ziehen. art: Strassenart, «Gleis» oder «Wasser». Gibt { text } oder { fehler } zurück */
export function verbinden(text, A, B, art) {
  const d = kante(A, B);
  if (B.q < 0 || B.r < 0 || A.q < 0 || A.r < 0)
    return { fehler: "Nach oben und links kann die Welt nicht weiter wachsen. Baue nach rechts oder unten." };
  if (!d) return { fehler: "Das sind keine Nachbarwaben. Tippe zuerst eine Wabe an, dann die Wabe gleich daneben." };
  const K = kacheln(text),
    map = new Map(),
    sonder = /^(gleis|wasser)$/i.test(art);
  for (const [P, e] of [
    [A, d],
    [B, OPP[d]]
  ]) {
    let t = kopie(K.get(key(P.q, P.r)));
    if (!t || istLand(t)) t = { q: P.q, r: P.r, art, arms: [], opts: [] };
    else if (sonder ? t.art.toLowerCase() !== art.toLowerCase() : !istStrasse(t))
      return { fehler: `Auf ${t.art} geht ${art} nicht. Zuerst mit dem Radierer leeren.` };
    if (t.arms.some(a => a[0] === e)) {
      map.set(key(P.q, P.r), t);
      continue;
    }
    if (sonder && t.arms.length >= 2)
      return { fehler: `${art} geht nur gerade oder in einer sanften Kurve durch eine Wabe (zwei Kanten).` };
    const gleich = sonder || t.art.toLowerCase() === art.toLowerCase() || (t.art.toLowerCase() === "kreisel" && false);
    t.arms.push([e, gleich ? null : art]);
    map.set(key(P.q, P.r), t);
  }
  return { text: schreiben(text, map) };
}
/* Kreisel ein/aus */
export function kreisel(text, P) {
  const K = kacheln(text),
    t = kopie(K.get(key(P.q, P.r)));
  if (!t || !istStrasse(t))
    return { fehler: "Ein Kreisel braucht zuerst Strassen. Ziehe Strassen in die Wabe, dann mach daraus einen Kreisel." };
  if (t.arms.length < 3) return { fehler: "Ein Kreisel braucht mindestens drei Strassen, die hineinführen." };
  if (t.art.toLowerCase() === "kreisel") {
    const k = t.arms.find(a => a[1])?.[1] || "Quartierstrasse";
    t.art = k;
    t.arms = t.arms.map(([e, kk]) => [e, kk && kk.toLowerCase() !== k.toLowerCase() ? kk : null]);
  } else {
    t.arms = t.arms.map(([e, kk]) => [e, kk || t.art]);
    t.art = "Kreisel";
    t.opts = t.opts.filter(o => !/^(insel|engstelle|busspur|veloweg|ausweichstelle|bis|quer|zwei)/i.test(o));
  }
  return { text: schreiben(text, new Map([[key(P.q, P.r), t]])) };
}
/* Landschaft setzen (leere Wabe oder andere Landschaft) */
export function landschaft(text, P, art) {
  const K = kacheln(text),
    t = K.get(key(P.q, P.r));
  if (t && !istLand(t)) return { fehler: `Hier ist ${t.art}. Zuerst mit dem Radierer leeren.` };
  return { text: schreiben(text, new Map([[key(P.q, P.r), { q: P.q, r: P.r, art, arms: [], opts: [] }]])) };
}
/* Radieren: Ort, sonst die Wabe (die Nachbarn verlieren ihre Strasse dorthin) */
export function radieren(text, P) {
  const lines = text.split("\n"),
    ort = lines.findIndex(l => new RegExp(`^ort:\\s*.+\\s${P.q}\\s+${P.r}\\s+\\S+\\s*$`).test(l));
  if (ort >= 0) {
    lines.splice(ort, 1);
    return { text: lines.join("\n"), was: "Ort" };
  }
  const K = kacheln(text);
  if (!K.has(key(P.q, P.r))) return { fehler: "Hier ist nichts." };
  const map = new Map([[key(P.q, P.r), null]]);
  for (const d of EDGES) {
    const n = K.get(key(P.q + DIR[d][0], P.r + DIR[d][1]));
    if (!n || !n.arms.some(a => a[0] === OPP[d])) continue;
    const t = kopie(n);
    t.arms = t.arms.filter(a => a[0] !== OPP[d]);
    if (!t.arms.length && !istLand(t)) map.set(key(t.q, t.r), { q: t.q, r: t.r, art: "Wiese", arms: [], opts: [] });
    else {
      if (t.art.toLowerCase() === "kreisel" && t.arms.length < 3) {
        const k = t.arms[0][1] || "Quartierstrasse";
        t.art = k;
        t.arms = t.arms.map(([e, kk]) => [e, kk && kk.toLowerCase() !== k.toLowerCase() ? kk : null]);
      }
      map.set(key(t.q, t.r), t);
    }
  }
  return { text: schreiben(text, map), was: "Wabe" };
}
/* Ort an den Strassenrand einer Wabe setzen (Seite ohne Strasse) */
export function ort(text, P, name) {
  name = String(name || "")
    .replace(/[|→]/g, " ")
    .trim()
    .split(/\s+/)
    .join(" ");
  if (!name) return { fehler: "Der Ort braucht einen Namen." };
  const K = kacheln(text),
    t = K.get(key(P.q, P.r));
  if (!t || !istStrasse(t) || t.art.toLowerCase() === "kreisel")
    return { fehler: "Orte stehen an einer Strasse. Tippe auf eine Wabe mit Strasse (nicht den Kreisel)." };
  const frei = ["NW", "NO", "SO", "SW", "O", "W"].find(e => !t.arms.some(a => a[0] === e));
  if (!frei) return { fehler: "In dieser Wabe ist rundherum Strasse. Nimm eine andere Wabe." };
  const lines = text
    .split("\n")
    .filter(l => !new RegExp(`^ort:\\s*${name.replace(/[.*+?^${}()[\]\\]/g, "\\$&")}\\s+-?\\d+\\s+-?\\d+`).test(l));
  let at = -1;
  lines.forEach((l, i) => /^(kachel|ort):/.test(l) && (at = i));
  lines.splice(at + 1, 0, `ort: ${name} ${P.q} ${P.r} ${frei}`);
  return { text: lines.join("\n") };
}
export const orte = text =>
  text
    .split("\n")
    .map(l => l.match(/^ort:\s*(.+?)\s+-?\d+\s+-?\d+\s+\S+\s*$/))
    .filter(Boolean)
    .map(m => m[1]);
export function fahrzeug(text, { typ, name, von, nach, bis, warum }) {
  if (!von || !nach || von === nach) return { fehler: "Start und Ziel müssen zwei verschiedene Orte sein." };
  const nm = String(name || typ)
    .replace(/[|→]/g, " ")
    .trim();
  const l = `fahrzeug: ${typ} | ${nm} | ${von} → ${nach} | ${bis || ""} | ${String(warum || "").replace(/\|/g, " ")}`;
  return { text: text.replace(/\s*$/, "") + "\n" + l + "\n" };
}
export function verkehr(text, { typ, von, nach, ab, alle, bis }) {
  if (!von || !nach || von === nach) return { fehler: "Der Verkehr braucht zwei verschiedene Orte." };
  const l = `verkehr: ${typ} | ${von} → ${nach} | ${ab}${alle ? ` | alle ${alle} bis ${bis || ab}` : ""}`;
  return { text: text.replace(/\s*$/, "") + "\n" + l + "\n" };
}
/* Leere Waben rundherum (zum Vergrössern) */
export function rand(text) {
  const K = kacheln(text),
    out = new Map();
  if (!K.size) out.set(key(0, 0), { q: 0, r: 0 });
  K.forEach(t =>
    EDGES.forEach(d => {
      const q = t.q + DIR[d][0],
        r = t.r + DIR[d][1];
      if (!K.has(key(q, r)) && q >= 0 && r >= 0) out.set(key(q, r), { q, r });
    })
  );
  return [...out.values()];
}

/* ---------- Bedienung auf der Karte ---------- */
export function wabenBau(o) {
  /* o: { svg, gruppe, text(), setText(t), say(t, k), vb(liste) } */
  let tool = "strasse",
    art = "Quartierstrasse",
    land = "Wiese",
    sel = null;
  const g = o.gruppe;
  function zeichnen() {
    g.innerHTML = "";
    const R = rand(o.text());
    R.forEach(p => {
      const c = E.center({ x: p.q, y: p.r });
      el(
        "polygon",
        {
          points: pts(hexPts(c[0], c[1], 84)),
          fill: "rgba(255,210,58,.08)",
          stroke: "#c9a400",
          "stroke-width": 1,
          "stroke-dasharray": "4 4"
        },
        g
      );
      txt(g, c[0], c[1] + 7, "+", { size: 22, fill: "#c9a400" });
    });
    if (sel) {
      const c = E.center({ x: sel.q, y: sel.r });
      el("polygon", { points: pts(hexPts(c[0], c[1], 84)), fill: "rgba(255,210,58,.25)", stroke: "#e0a800", "stroke-width": 3 }, g);
      if (tool === "strasse" || tool === "gleis" || tool === "wasser")
        EDGES.forEach(d => {
          const n = E.center({ x: sel.q + DIR[d][0], y: sel.r + DIR[d][1] });
          el("circle", { cx: (c[0] + n[0]) / 2, cy: (c[1] + n[1]) / 2, r: 9, fill: "#ffd23a", stroke: "#8a6a00", "stroke-width": 1 }, g);
        });
    }
    o.vb(R);
  }
  function wabeBei(x, y) {
    const K = kacheln(o.text()),
      cand = [...K.values()].map(t => ({ q: t.q, r: t.r })).concat(rand(o.text()));
    let best = null,
      bd = 1e9;
    cand.forEach(p => {
      const c = E.center({ x: p.q, y: p.r }),
        dd = Math.hypot(c[0] - x, c[1] - y);
      if (dd < bd) {
        bd = dd;
        best = p;
      }
    });
    return bd < 90 ? best : null;
  }
  function ergebnis(r, ok) {
    if (r.fehler) {
      o.say(r.fehler, "bad");
      return false;
    }
    o.setText(r.text);
    if (ok) o.say(ok, "good");
    return true;
  }
  function tippen(x, y) {
    const P = wabeBei(x, y);
    if (!P) return;
    const t = o.text();
    if (tool === "strasse" || tool === "gleis" || tool === "wasser") {
      const a = tool === "gleis" ? "Gleis" : tool === "wasser" ? "Wasser" : art;
      if (!sel) {
        sel = P;
        o.say(`Jetzt die Nachbarwabe antippen, wohin die ${a} führen soll.`);
      } else if (sel.q === P.q && sel.r === P.r) sel = null;
      else if (!kante(sel, P)) sel = P;
      else if (ergebnis(verbinden(t, sel, P, a))) sel = P; /* weiterziehen */
    } else if (tool === "kreisel") ergebnis(kreisel(t, P));
    else if (tool === "land") ergebnis(landschaft(t, P, land));
    else if (tool === "radieren") {
      const r = radieren(t, P);
      ergebnis(r, r.was ? r.was + " entfernt." : "");
      sel = null;
    } else if (tool === "ort") {
      const n = o.frage ? o.frage("Name des Orts (z. B. Schule, Bäckerei):") : null;
      if (n) ergebnis(ort(t, P, n), `Ort «${n}» gesetzt.`);
    }
    zeichnen();
  }
  return {
    zeichnen,
    tippen,
    setTool(t) {
      tool = t;
      sel = null;
      zeichnen();
    },
    setArt(a) {
      art = a;
    },
    setLand(a) {
      land = a;
    },
    get tool() {
      return tool;
    },
    leeren() {
      sel = null;
      g.innerHTML = "";
    }
  };
}
