/* Druckvorlage 24 · Spielkarten Schiene, Wasser, Luft: was es zum analogen Spielen neben Plan und Fahrzeugen braucht.
   Minutenleisten, Steine (Signal, Tor, Brücke), Tower-Karten (Freigaben, Warteschlaufe, Schlepper), Reisende und
   Durchsagen (für die grossen Levels schon ausgefüllt, dazu leere) und Fahr- und Flugpläne zum Ausfüllen. */
import { page, add, svg, txt, P, fmt, esc, minuten, numberPages, setDoc } from "./lib.js";
import { levelOf as bahnLevel } from "../src/levels/bahn.js";
import { levelOf as kanalLevel } from "../src/levels/kanal.js";
import { levelOf as flugLevel } from "../src/levels/flug.js";
import { LEVELS as BAHN } from "../src/levels/bahn.js";
import { LEVELS as KANAL } from "../src/levels/kanal.js";
import { LEVELS as FLUG } from "../src/levels/flug.js";

const INK = P.INK;
const NR = ["①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨"];
/* die grossen Levels: das mit Störungen und Reisenden (je das letzte solche Level der Welt) */
const gross = (LEVELS, levelOf) => {
  let r = null;
  LEVELS.forEach((_, i) => {
    const L = levelOf(i);
    if (L.stoerungen && L.reisende) r = L;
  });
  return r;
};

function karten(c, liste, cls = "") {
  const d = add(c, `<div class="kgrid ${cls}"></div>`);
  liste.forEach(html => add(d, `<div class="kk">${html}</div>`));
  return d;
}
const kreis = (farbe, t, r = 5) => {
  const s = svg(2 * r + 2, 2 * r + 2, `${-r - 1} ${-r - 1} ${2 * r + 2} ${2 * r + 2}`);
  P.el("circle", { r, fill: farbe, stroke: INK, "stroke-width": 0.4 }, s);
  if (t)
    txt(s, 0, 1.6, t, {
      size: t.length > 2 ? 3 : 4.6,
      cls: "num",
      bold: 1,
      fill: ["#fff", "#bfe0f5", "#e6e6e6"].includes(farbe) ? INK : "#fff"
    });
  return s.outerHTML;
};

function uhrSeite() {
  const c = page("Uhr und Steine", "Minutenleisten ausschneiden und zusammenkleben. Eine Büroklammer zeigt die aktuelle Minute.");
  const s = svg(182, 8 * 14, `0 0 182 ${8 * 14}`);
  [420, 450, 480, 510, 540, 570, 600, 630].forEach((a, k) => minuten(s, 0, k * 14 + 1.5, a, a + 29, 182));
  add(c, `<div></div>`).appendChild(s);
  add(c, `<h2>Steine</h2>`);
  const z = add(c, `<div class="steine"></div>`);
  add(z, `<div><b>Signal grün</b> (Schiene)<br>${Array(12).fill(kreis("#2e9d5b", "")).join("")}</div>`);
  add(z, `<div><b>Tor zu</b> (Wasser)<br>${Array(8).fill(kreis("#d0302b", "")).join("")}</div>`);
  add(
    z,
    `<div><b>Wasser oben / unten</b><br>${Array(3).fill(kreis("#2a6a96", "oben")).join("")}${Array(3).fill(kreis("#bfe0f5", "unten")).join("")}</div>`
  );
  add(z, `<div><b>Klappbrücke zu</b><br>${Array(4).fill(kreis("#e6e6e6", "zu")).join("")}</div>`);
}

function towerSeite() {
  const c = page(
    "Tower-Karten",
    "Für die Luft: Der Tower legt die Karte neben das Flugzeug. Nach dem Start oder der Landung kommt sie zurück."
  );
  const f = (t, x, col) => `<div class="kt" style="background:${col}"><b>${t}</b></div><p>${x}</p><p class="kf">Flughafen: __________</p>`;
  karten(c, [
    ...Array(6).fill(f("✈↗ Startfreigabe", "Piste frei: Du darfst auf die Piste rollen und starten.", "#d9f2df")),
    ...Array(6).fill(f("✈↘ Landefreigabe", "Piste frei: Du darfst landen. Danach räumen.", "#dbeafe")),
    ...Array(4).fill(f("⟲ Warteschlaufe", "2 Minuten kreisen. Nach 1 Runde Karte umdrehen: noch 1.", "#fff3c4"))
  ]);
  add(c, `<h2>Schlepper und Warteschlaufe</h2>`);
  const z = add(c, `<div class="steine"></div>`);
  const schl = (() => {
    const s = svg(22, 12, "-11 -6 22 12");
    P.el("rect", { x: -9, y: -4.5, width: 18, height: 9, rx: 2, fill: "#ffd23a", stroke: INK, "stroke-width": 0.5 }, s);
    P.el("rect", { x: 1, y: -3, width: 6, height: 6, rx: 1, fill: "#fff", stroke: INK, "stroke-width": 0.4 }, s);
    txt(s, -4, 1.6, "S", { size: 5, cls: "num", bold: 1 });
    return s.outerHTML;
  })();
  add(z, `<div><b>Schlepper</b> (1 pro Flugzeug, Antonov und Beluga 2)<br>${Array(10).fill(schl).join(" ")}</div>`);
  add(
    z,
    `<div><b>Warteschlaufe</b> («2», nach einer Runde «1»)<br>${Array(5).fill(kreis("#fff", "2")).join("")}${Array(5).fill(kreis("#fff", "1")).join("")}</div>`
  );
  add(z, `<div><b>Springer abgesprungen</b><br>${Array(4).fill(kreis("#d0302b", "✓")).join("")}</div>`);
}

/* Reisende: für die grossen Levels ausgefüllt, dazu leere zum Selbermachen */
function reisendeSeite(T) {
  const c = page("Reisende", "Ausschneiden und in den Bahnhof, Hafen oder Flughafen stellen. Steigt die Figur ein, fährt die Karte mit.");
  const fig = (() => {
    const s = svg(9, 12, "-5 -14 10 19");
    P.el("circle", { cx: 0, cy: -10, r: 3.2, fill: "#fff", stroke: INK, "stroke-width": 0.6 }, s);
    P.el("path", { d: "M-4.5 4 Q0 -9 4.5 4 Z", fill: "#ffd23a", stroke: INK, "stroke-width": 0.6 }, s);
    return s.outerHTML;
  })();
  const kk = [];
  T.forEach(([welt, L]) =>
    (L.reisende || []).forEach(r =>
      kk.push(
        `<div class="kr">${fig}<div><b>${esc(r.name)}</b><br>${esc(r.von)} → ${esc(r.nach)}${r.ueber ? `<br>über ${esc(r.ueber)}` : ""}</div></div><p class="kf">${welt} · ${esc(L.name.replace(/^[^:]*:\s*/, ""))}</p>`
      )
    )
  );
  while (kk.length % 4) kk.push(`<div class="kr">${fig}<div><b>Name:</b> ________<br>von ________<br>nach ________</div></div>`);
  for (let k = 0; k < 8; k++) kk.push(`<div class="kr">${fig}<div><b>Name:</b> ________<br>von ________<br>nach ________</div></div>`);
  karten(c, kk, "klein");
}

function durchsageText(welt, L, st, start) {
  const von = fmt(start + (st.von || 0)),
    bis = st.bis == null ? "" : fmt(start + st.bis);
  const W = {
    sperrung:
      welt === "Luft" ? `Die Piste ${esc(st.piste || "")} ist von ${von} bis ${bis} gesperrt.` : `Hier ist von ${von} bis ${bis} gesperrt.`,
    weiche: `Die Weiche klemmt von ${von} bis ${bis}.`,
    schleuse: `Die Schleuse ${esc(st.schleuse || "")} lässt sich bis ${bis} nicht bedienen.`,
    niedrigwasser: `Niedrigwasser von ${von} bis ${bis}: Beladene Schiffe mit Tiefgang warten.`,
    nebel:
      welt === "Luft"
        ? `Nebel in ${esc(st.flughafen || "")} von ${von} bis ${bis}: Landen höchstens mit 400.`
        : `Nebel von ${von} bis ${bis}: höchstens 2 Felder pro Runde.`,
    gewitter: `Von ${von} bis ${bis} fliegt dort niemand.`,
    voegel: `Von ${von} bis ${bis} fliegt dort niemand.`
  };
  return W[st.art] || "";
}
function durchsagenSeite(T) {
  const c = page(
    "Durchsagen",
    "3 Minuten vor der Uhrzeit vorlesen und die Karte auf die Stelle mit der gleichen Nummer legen (Level-Karte). Wenn die Störung vorbei ist: weg."
  );
  const kk = [];
  T.forEach(([welt, L]) => {
    const start = L.start || 480;
    (L.stoerungen || []).forEach((st, j) => {
      if (st.art === "verspaetung") return;
      const lesen = fmt(start + Math.max(0, (st.von || 0) - 3));
      kk.push(
        `<div class="kt" style="background:#fff3c4"><b>${NR[j]} um ${lesen} vorlesen</b></div><p>«Achtung! ${esc(st.grund || "")}.» ${durchsageText(welt, L, st, start)}</p><p class="kf">${welt} · ${esc(L.name.replace(/^[^:]*:\s*/, ""))}</p>`
      );
    });
    const ver = (L.stoerungen || []).filter(s => s.art === "verspaetung").map(s => [s.zug || s.schiff || s.flugzeug, s.min, s.grund]);
    (L.trains || []).forEach(tr => tr.verspaetet && ver.push([tr.id, tr.verspaetet.min, tr.verspaetet.grund]));
    const vu = new Map(ver.map(v => [v[0], v]));
    vu.forEach(([wer, min, grund]) =>
      kk.push(
        `<div class="kt" style="background:#ffe1dc"><b>Verspätung, gleich am Anfang</b></div><p>«${esc(wer)} fährt ${min} Minuten später: ${esc(grund || "")}.»</p><p class="kf">${welt} · ${esc(L.name.replace(/^[^:]*:\s*/, ""))}</p>`
      )
    );
  });
  while (kk.length % 4)
    kk.push(
      `<div class="kt" style="background:#fff3c4"><b>um ______ vorlesen</b></div><p>«Achtung! ______________________________»</p><p class="kf">von ______ bis ______</p>`
    );
  for (let k = 0; k < 4; k++)
    kk.push(
      `<div class="kt" style="background:#fff3c4"><b>um ______ vorlesen</b></div><p>«Achtung! ______________________________»</p><p class="kf">von ______ bis ______</p>`
    );
  karten(c, kk);
}

function planSeite(titel, sub, kopf) {
  const c = page(titel, sub);
  add(c, `<p>Level: ________________________________ &nbsp; Start um ______ &nbsp; Spielende ______</p>`);
  add(
    c,
    `<table class="plan"><thead><tr>${kopf.map(k => `<th>${k}</th>`).join("")}<th>angekommen</th><th>★</th></tr></thead><tbody>${Array(16)
      .fill(`<tr>${kopf.map(() => "<td></td>").join("")}<td></td><td></td></tr>`)
      .join("")}</tbody></table>`
  );
  add(c, `<div class="box soft fill"><h3>Notizen: Wer wartet wo auf wen?</h3></div>`);
}

export function spielkarten() {
  setDoc("24 · Spielkarten Schiene, Wasser, Luft");
  const T = [
    ["Schiene", gross(BAHN, bahnLevel)],
    ["Wasser", gross(KANAL, kanalLevel)],
    ["Luft", gross(FLUG, flugLevel)]
  ].filter(t => t[1]);
  uhrSeite();
  towerSeite();
  reisendeSeite(T);
  durchsagenSeite(T);
  planSeite("Fahrplan Schiene", "Eigene Levels planen oder mitschreiben, wer wann ankommt.", [
    "Zug",
    "Art",
    "von",
    "nach",
    "hält in",
    "ab",
    "Wunsch"
  ]);
  planSeite("Fahrplan Wasser", "Eigene Levels planen oder mitschreiben, wer wann ankommt.", [
    "Schiff",
    "Art",
    "von",
    "nach",
    "Halt (laden?)",
    "ab",
    "Wunsch"
  ]);
  planSeite("Flugplan Luft", "Eigene Levels planen oder mitschreiben, wer wann ankommt.", [
    "Flug",
    "Flugzeug",
    "von",
    "nach",
    "Route",
    "ab",
    "Wunsch"
  ]);
  numberPages(true);
}
