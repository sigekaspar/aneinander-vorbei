/* Aneinander vorbei · neue Engine (Schritt 1): Startseite und Weiche zu den Spielarten. Läuft offline aus einer Datei. */
import { checkUpdate, VERSION } from "./update.js";
import { startIcons } from "./icons.js";
import { startVerwaltung } from "./verwaltung.js";
import "./style.css";
import "./bau.css";
import "./welt-fuss.css";
import * as Strasse from "./modes/strasse.js";
import * as Welt from "./modes/welt.js";
import * as Waben from "./modes/waben.js";
import * as Bahn from "./modes/bahn.js";
import { spurAn, spurSetzen } from "./spur.js";
import * as Kanal from "./modes/kanal.js";
import * as Flug from "./modes/flug.js";
import * as Landschaft from "./landschaft/spiel.js";
import { geteilt } from "./sammlung.js";
import qrcode from "qrcode-generator";
import { aufraeumen as bilderAufraeumen } from "./bildspeicher.js";
import { vollbildKnopf, vollbildMerken } from "./vollbild.js";
import { hash, geheZu } from "./adresse.js";
import { huelle } from "./handy-huelle.js";

const root = document.getElementById("app");
const store = {
  get(k, d) {
    try {
      const v = localStorage.getItem("av5-" + k);
      return v == null ? d : v;
    } catch (e) {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem("av5-" + k, v);
    } catch (e) {}
  }
};
export const options = { verkehr: store.get("verkehr", "1") !== "0", verkehrWenig: store.get("verkehr", "1") === "w" };

/* Die vier Spielmodi: Einzelspiel, Mehrspiel und Editor gibt es für jeden */
const MODI = [
  ["strasse", "Eine Strasse"],
  ["hinueber", "Hinüber"],
  ["welt", "Die Kachelwelt"],
  ["auftrag", "Aufträge"],
  ["waben", "Die Wabenwelt"],
  ["bahn", "Bahnwelt"],
  ["kanal", "Kanalwelt"],
  ["flug", "Flugwelt"]
];
/* Druckvorlagen: immer online, immer die neuste Version (Download-Seite, Release «neuste» ist «latest») */
const DL = "https://github.com/sigekaspar/aneinander-vorbei-download/releases/latest/download/";
export const druckUrl = f => DL + "Druckvorlage-" + f.replace(/ /g, "-");
/* Analog: Gruppen nach dem gleichen Schema wie die Auswahl (Verkehrsmittel · Form). Ohne Datei = gibt es noch nicht (grau, «kommt noch») */
const DRUCK_COLS = [
  [
    "Strasse · Normal",
    [
      ["1 Spielheft Strasse.pdf", "Spielanleitung"],
      ["1b Level-Anleitungen Strasse.pdf", "Levelanleitungen"],
      ["6 Strassenvarianten.pdf", "Druckvorlagen"],
      [null, "Zeichnungsvorlage"]
    ],
    "strasse-normal"
  ],
  [
    "Strasse · Kachel",
    [
      ["2 Spielheft Kachelwelt.pdf", "Spielanleitung"],
      ["5 Kachel-Sortiment.pdf", "Druckvorlage"],
      ["7 Kachel-Unterlage zum Anzeichnen.pdf", "Zeichnungsvorlage"],
      [null, "Spielwelt Seebach"]
    ],
    "strasse-kachel"
  ],
  [
    "Strasse · Wabe",
    [
      ["11 Spielheft Wabenwelt.pdf", "Spielanleitung"],
      ["13 Waben-Sortiment.pdf", "Druckvorlage"],
      ["12 Waben-Unterlage zum Anzeichnen.pdf", "Zeichnungsvorlage"]
    ],
    "strasse-wabe"
  ],
  [
    "Schiene · Normal, Kachel, Wabe",
    [
      ["21 Spielheft Schiene.pdf", "Spielanleitung"],
      ["21b Level-Karten Schiene.pdf", "Levelanleitungen"],
      ["18 Zugwelt Kacheln und Waben.pdf", "Kacheln, Waben und Zugkarten"]
    ],
    "schiene"
  ],
  [
    "Wasser · Normal, Kachel, Wabe",
    [
      ["22 Spielheft Wasser.pdf", "Spielanleitung"],
      ["22b Level-Karten Wasser.pdf", "Levelanleitungen"],
      ["19 Schiffswelt Kacheln und Waben.pdf", "Kacheln, Waben und Schiffe 1:1"]
    ],
    "wasser"
  ],
  [
    "Luft · Normal, Kachel, Wabe",
    [
      ["16 Spielheft Luft.pdf", "Spielanleitung"],
      ["16b Level-Karten Luft.pdf", "Levelanleitungen"],
      ["20 Flugwelt Kacheln und Waben.pdf", "Kacheln, Waben und Flugzeuge"]
    ],
    "luft"
  ],
  [
    "Fahrzeuge für die Strasse",
    [
      ["3 Fahrzeuge und Karten zum Ausschneiden.pdf", "Flach"],
      ["4 Bastelbogen zum Falten.pdf", "3D-Fahrzeuge"]
    ],
    "fahrzeuge"
  ],
  [
    "Für alle Welten",
    [
      ["23 Ausmalbogen Fahrzeuge.pdf", "Ausmalbogen: alle Fahrzeuge"],
      ["24 Spielkarten Schiene Wasser Luft.pdf", "Spielkarten: Uhr, Reisende, Durchsagen, Fahrpläne"]
    ],
    "alle"
  ]
];
const druckKnopf = ([f, t]) =>
  f
    ? `<a class="druck" target="_blank" rel="noopener" href="${druckUrl(f)}" download><span class="dicon" aria-hidden="true">⬇</span><span class="dtxt">${t}</span><span class="dpdf">PDF</span></a>`
    : `<span class="druck aus" title="Gibt es noch nicht"><span class="dicon" aria-hidden="true">⏳</span><span class="dtxt">${t} <i>(kommt noch)</i></span></span>`;
const druckSpalte = ([h, l]) => `<div><h3>${h}</h3>${l.map(druckKnopf).join("")}</div>`;
/* Downloadseite: zuerst die Dokumente zur Wahl, darunter (zugeklappt) alle anderen */
const druckBox = (gruppen, extra) => {
  const passend = DRUCK_COLS.filter(c => gruppen.includes(c[2])),
    rest = DRUCK_COLS.filter(c => !gruppen.includes(c[2]));
  return `<section class="door box bereich analog" id="analog"><h2>Analog <span class="h2zusatz">Dokumente zum Downloaden</span></h2>
    <div class="druckcols">${passend.map(druckSpalte).join("")}</div>
    <details class="druckalle"><summary>Alle anderen Dokumente</summary><div class="druckcols">${rest.map(druckSpalte).join("")}</div></details>
    <p class="meta">PDF zum Ausdrucken (A4) · immer die neuste Version (braucht Internet)${extra || ""}</p></section>`;
};

/* Auswahl in fünf Schritten (Wunsch Dez. 2026): 1 Form → 2 Verkehrsmittel (+ Zusatz) → 3 Einzeln/Mehrspieler → 4 Spielen/Bauen → 5 Digital/Analog.
   Digital: «Los!» (und bei der Spielleitung der QR-Code). Analog: die passenden Dokumente zum Downloaden.
   multi: "leitung" (Server-Gerät), "mitspielen" (andere Geräte: laufende Spiele), "aus" (Spiel als Datei, ohne Server) */
const FORMEN = [
  ["normal", "Normal", "━"],
  ["kachel", "Kachel", "▦"],
  ["wabe", "Wabe", "⬡"]
];
const VERKEHR = [
  ["strasse", "Strasse", "🚗"],
  ["schiene", "Schiene", "🚆"],
  ["wasser", "Wasser", "🚢"],
  ["luft", "Luft", "✈️"],
  ["fuss", "Zu Fuss", "🚶"]
];
/* «Alles zusammen» (Wunsch 16.12.2026): alle vier Welten auf einer Karte, eigener breiter Knopf unter den Verkehrsmitteln.
   Gibt es vorerst nur als Kachel (Strassen-Kachelwelt mit Zug, Schiff und Flugzeug). */
const ALLE = ["alle", "Alles zusammen", "🌍"];
/* Welten mit eigener Form-Wahl im Spiel: Form → die 5 Levels dieser Form (src/levels/auswahl.js) */
const WELT = { schiene: "bahn", wasser: "kanal", luft: "flug", fuss: "fuss" };
const WFORM = { normal: "strecke", kachel: "kachel", wabe: "waben" };
/* Bauen (einzeln) geschieht für alle Formen und Verkehrsmittel im Landschaftsbauer (src/landschaft, Wunsch 26.12.2026).
   Auch Hinüber und Aufträge (Wunsch 31.12.2026). Im bisherigen Baukasten bleiben nur bereits gespeicherte eigene Karten. */
const landschaftUrl = (form, welt, server, art) =>
  server ? `/landschaft/allein?form=${form}&welt=${welt}${art ? "&art=" + art : ""}` : `#landschaft/${form}/${welt}${art ? "/" + art : ""}`;
const ZUSATZART = { hinueber: "hinueber", auftrag: "auftrag", "waben-auftrag": "auftrag" };
/* Zusatz, der bei der Strasse dazukommt: bei Normal «Hinüber», bei Kachel/Wabe «Aufträge» */
const zusatzVon = form => (form === "normal" ? ["hinueber", "Hinüber"] : ["auftrag", "Aufträge"]);
function wahl(el, multi, server, extra) {
  const pick = (k, d, ok) => {
    const v = store.get(k, d);
    return ok.some(x => x[0] === v) ? v : d;
  };
  let form = pick("start-form", "normal", FORMEN),
    vm = pick("start-vm", "strasse", VERKEHR.concat([ALLE])),
    wie = store.get("start-wie", multi === "aus" ? "einzel" : "mehr"),
    was = store.get("start-was", "spielen"),
    wo = store.get("start-wo", "digital"),
    zusatz = { hinueber: store.get("start-hinueber", "0") === "1", auftrag: store.get("start-auftrag", "0") === "1" };
  const seg = (k, v, list) =>
    `<div class="wahlseg" role="group" aria-label="${k}">${list.map(([x, t, i]) => `<button type="button" class="small" data-${k}="${x}" aria-pressed="${v === x}">${i ? `<span class="wi" aria-hidden="true">${i}</span> ` : ""}${t}</button>`).join("")}</div>`;
  const schritt = (n, titel, inhalt) =>
    `<div class="schritt"><span class="snr" aria-hidden="true">${n}</span><div><h3>${titel}</h3><div class="srow">${inhalt}</div></div></div>`;
  const formName = () => FORMEN.find(f => f[0] === form)[1];
  /* Was ist gewählt? → Spielart k, Name und Form für die Welten */
  const wahlNow = () => {
    if (vm === "alle")
      return {
        k: "alle",
        name: `Alles zusammen · ${was === "bauen" && wie === "einzel" ? formName() : "Kachel" + (form === "kachel" ? "" : " (gibt es erst als Kachel)")}`
      };
    const vmName = VERKEHR.find(v => v[0] === vm)[1];
    if (vm !== "strasse") return { k: WELT[vm], name: `${vmName} · ${formName()}`, f: WFORM[form] };
    const [z, zn] = zusatzVon(form),
      mitZ = zusatz[z],
      name = `Strasse · ${formName()}${mitZ ? " · " + zn : ""}`;
    if (form === "normal") return { k: mitZ ? "hinueber" : "strasse", name };
    if (form === "kachel") return { k: mitZ ? "auftrag" : "welt", name };
    return { k: mitZ ? "waben-auftrag" : "waben", name };
  };
  const ziel = ({ k, f }) => {
    if (wie === "einzel") {
      if (was === "bauen") return landschaftUrl(WFORM[form], vm, server, ZUSATZART[k]);
      if (server) return `/${k}/allein${f ? "?form=" + f : ""}`;
      return `#${k}${f ? "/" + f : ""}`;
    }
    if (multi !== "leitung") return null;
    if (was === "spielen") return `/${k}/leitung${f ? "?form=" + f : ""}`;
    return `/bauen-landschaft/leitung?form=${WFORM[form]}&welt=${vm}${ZUSATZART[k] ? "&art=" + ZUSATZART[k] : ""}`;
  };
  /* Welche Dokumente passen zur Wahl? */
  const druckGruppen = () => (vm === "strasse" ? ["strasse-" + form, "fahrzeuge", "alle"] : vm === "alle" ? ["alle"] : [vm, "alle"]);
  const draw = () => {
    const w = wahlNow(),
      [zk, zn] = zusatzVon(form),
      zAus = false;
    const zusatzKnopf =
      vm === "strasse"
        ? `<button type="button" class="small zusatz" data-zusatz="${zk}" aria-pressed="${!zAus && zusatz[zk]}"${zAus ? ' disabled title="Aufträge in der Wabenwelt gibt es noch nicht"' : ""}>${zAus ? "" : zusatz[zk] ? "✔ " : "＋ "}${zn}${zAus ? " <i>(kommt noch)</i>" : ""}</button>`
        : "";
    let html =
      schritt(1, "Form", seg("form", form, FORMEN)) +
      schritt(
        2,
        "Verkehrsmittel",
        `<div class="vmblock">${seg("vm", vm, VERKEHR)}<button type="button" class="small allezus" data-vm="${ALLE[0]}" aria-pressed="${vm === ALLE[0]}"><span class="wi" aria-hidden="true">${ALLE[2]}</span> ${ALLE[1]}</button></div>` +
          zusatzKnopf
      ) +
      schritt(
        3,
        "Wer spielt?",
        seg("wie", wie, [
          ["einzel", "Einzeln"],
          ["mehr", multi === "mitspielen" ? "Mitspielen" : "Mehrspieler"]
        ])
      ) +
      schritt(
        4,
        "Spielen oder bauen?",
        seg("was", was, [
          ["spielen", "Spielen"],
          ["bauen", "Bauen"]
        ])
      ) +
      schritt(
        5,
        "Digital oder analog?",
        seg("wo", wo, [
          ["digital", "Digital", "📱"],
          ["analog", "Analog", "🖨"]
        ])
      );
    let unten = "";
    if (wo === "analog") unten = druckBox(druckGruppen(), extra);
    else if (wie === "mehr" && multi === "mitspielen") html += `<div id="laufend"><p class="meta">Ich schaue nach …</p></div>`;
    else if (wie === "mehr" && multi === "aus")
      html += `<p class="meta">Mehrspieler: Auf dem Gerät der Spielleitung «Spiel starten» öffnen.</p>`;
    else {
      const z = ziel(w),
        txt = `${w.name} · ${wie === "einzel" ? "einzeln" : "mehrspieler"} · ${was === "bauen" ? "bauen" : "spielen"}`;
      html += z
        ? `<a class="btnlink los" href="${z}" data-k="${w.k}">▶ Los! <span>${esc(txt)}</span></a>`
        : `<span class="btnlink los aus">${esc(txt)} <i>– gemeinsam bauen gibt es hier noch nicht</i></span>`;
    }
    el.innerHTML = html;
    /* Analog: Downloadseite unter der Auswahl; Digital: QR-Code und Geräte der Spielleitung */
    const ana = document.getElementById("analogslot");
    if (ana) ana.innerHTML = unten;
    document.body.classList.toggle("start-analog", wo === "analog");
    const knopf = (attr, set) => el.querySelectorAll(`[data-${attr}]`).forEach(b => (b.onclick = () => (set(b.dataset[attr]), draw())));
    knopf("form", v => store.set("start-form", (form = v)));
    knopf("vm", v => store.set("start-vm", (vm = v)));
    knopf("wie", v => store.set("start-wie", (wie = v)));
    knopf("was", v => store.set("start-was", (was = v)));
    knopf("wo", v => store.set("start-wo", (wo = v)));
    knopf("zusatz", v => {
      zusatz[v] = !zusatz[v];
      store.set("start-" + v, zusatz[v] ? "1" : "0");
    });
    if (el.onDraw) el.onDraw();
  };
  draw();
  return { draw };
}

function startPage() {
  document.title = "Aneinander vorbei";
  root.innerHTML = `
  <header class="bar"><h1>Aneinander vorbei</h1></header>
  <div id="update" class="box update" role="status" hidden></div>
  <div class="doors start">
    <section class="door box main bereich"><h2>Spiel wählen</h2><div id="wahl"></div></section>
    <div id="analogslot" class="analogslot"></div>
    <div id="seite" class="seite"></div>
  </div>
  <p class="meta hubfoot">Bau ${VERSION} · <label class="spurwahl"><input type="checkbox" id="spurAn"${spurAn() ? " checked" : ""}> 📊 Spielverlauf anonym teilen</label>
    <span class="spurinfo">(hilft, Welten und Regeln zu verbessern: Level, Runden, Sterne, Fehlermeldungen und Klicks – keine Namen, keine Gerätekennung)</span></p>`;
  document.getElementById("spurAn").onchange = e => spurSetzen(e.target.checked);
  checkUpdate(document.getElementById("update"));
  vollbildKnopf(document.querySelector("header.bar"));
  wahl(document.getElementById("wahl"), "aus", false);
  if (location.protocol.startsWith("http"))
    Promise.all([
      fetch("/ping", { cache: "no-store" }).then(r => (r.ok ? r.json() : null)),
      fetch("/laufend", { cache: "no-store" })
        .then(r => (r.ok ? r.json() : null))
        .catch(() => null)
    ])
      .then(([p, lf]) => {
        if (!p || !p.ok) return;
        if (!lf || !lf.leader) return hub(p);
        leitung(p);
      })
      .catch(() => {});
}
/* Server-Gerät (Spielleitung): Auswahl, QR-Code, verbundene Geräte, Verwaltung */
function leitung(p) {
  wahl(document.getElementById("wahl"), "leitung", true);
  document.getElementById("seite").innerHTML = `
    <section class="door box qrdoor"><h2>Mitspielen</h2>
      <div id="hubqr" class="qrbig" role="img" aria-label="QR-Code für alle anderen Geräte"></div><p class="addr">${esc(hubUrl(p).replace("http://", ""))}</p></section>
    <section class="door box"><h2>Geräte</h2><div id="geraete"><p class="meta">…</p></div></section>
    <section class="door box vwdoor"><h2>Verwaltung</h2><div class="opts"><a class="btnlink" href="/verwaltung" id="vwlink">Online-Karten und Meldungen</a></div></section>`;
  qrInto("hubqr", hubUrl(p));
  const WO = {
    start: "Startseite",
    strasse: "Strasse · Normal",
    hinueber: "Strasse · Normal · Hinüber",
    welt: "Strasse · Kachel",
    auftrag: "Strasse · Kachel · Aufträge",
    bahn: "Schiene",
    kanal: "Wasser",
    flug: "Luft",
    bauen: "Strasse · Kachel bauen",
    bauens: "Strasse · Normal bauen",
    bauenh: "Strasse · Normal · Hinüber bauen",
    bauena: "Strasse · Kachel · Aufträge bauen",
    bauenl: "Landschaft bauen",
    bauenw: "Strasse · Wabe bauen",
    bauenwa: "Strasse · Wabe · Aufträge bauen",
    wabena: "Strasse · Wabe · Aufträge",
    bauenb: "Schiene bauen",
    bauenk: "Wasser bauen",
    bauenf: "Luft bauen",
    waben: "Strasse · Wabe"
  };
  let last = "";
  const poll = () =>
    fetch("/laufend", { cache: "no-store" })
      .then(r => r.json())
      .then(d => {
        const L = (d && d.geraete) || [],
          key = JSON.stringify(L);
        if (key === last) return;
        last = key;
        const g = document.getElementById("geraete");
        if (g)
          g.innerHTML = L.length
            ? `<p class="meta">${L.length === 1 ? "1 Gerät verbunden" : L.length + " Geräte verbunden"}</p><ul class="geraete">${L.map(x => `<li><b>${esc(x.name || "ohne Namen")}</b> <span class="meta">${esc(WO[x.wo] || x.wo)}</span></li>`).join("")}</ul>`
            : `<p class="meta">Noch kein Gerät verbunden.</p>`;
      })
      .catch(() => {});
  poll();
  const t = setInterval(() => {
    if (!document.getElementById("geraete")) return clearInterval(t);
    poll();
  }, 3000);
}
const esc = s =>
  String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const hubUrl = p => {
  const pp = p.port === 80 ? "" : ":" + p.port,
    a = (p.addresses || [])[0] || location.hostname;
  return `http://${a}${pp}/`;
};
function qrInto(id, url) {
  try {
    const q = qrcode(0, "M");
    q.addData(url);
    q.make();
    document.getElementById(id).innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  } catch (e) {
    /* ohne QR */
  }
}
/* Startschirm für die Mitspielenden: eine Adresse für alles (laufende Spiele, Einzelspiele, Downloads) */
const SPIEL = {
  strasse: ["Strasse · Normal", "/strasse", "mitspielen"],
  hinueber: ["Strasse · Normal · Hinüber", "/hinueber", "mitspielen"],
  welt: ["Strasse · Kachel", "/welt", "mitspielen"],
  waben: ["Strasse · Wabe", "/waben", "mitspielen"],
  wabena: ["Strasse · Wabe · Aufträge", "/waben-auftrag", "mitspielen"],
  auftrag: ["Strasse · Kachel · Aufträge", "/auftrag", "mitspielen"],
  fussn: ["Zu Fuss · Normal", "/fuss?form=strecke", "mitspielen"],
  fussk: ["Zu Fuss · Kachel", "/fuss?form=kachel", "mitspielen"],
  fussw: ["Zu Fuss · Wabe", "/fuss?form=waben", "mitspielen"],
  bahn: ["Schiene", "/bahn", "mitspielen"],
  kanal: ["Wasser", "/kanal", "mitspielen"],
  flug: ["Luft", "/flug", "mitspielen"],
  bauens: ["Strasse · Normal bauen", "/bauen-strasse", "mitbauen"],
  bauenh: ["Strasse · Normal · Hinüber bauen", "/bauen-hinueber", "mitbauen"],
  bauen: ["Strasse · Kachel bauen", "/bauen", "mitbauen"],
  bauena: ["Strasse · Kachel · Aufträge bauen", "/bauen-auftrag", "mitbauen"],
  bauenw: ["Strasse · Wabe bauen", "/bauen-waben", "mitbauen"],
  bauenwa: ["Strasse · Wabe · Aufträge bauen", "/bauen-waben-auftrag", "mitbauen"],
  bauenb: ["Schiene bauen", "/bauen-bahn", "mitbauen"],
  bauenk: ["Wasser bauen", "/bauen-kanal", "mitbauen"],
  bauenf: ["Luft bauen", "/bauen-flug", "mitbauen"],
  bauenl: ["Landschaft bauen", "/bauen-landschaft", "mitbauen"]
};
/* Andere Geräte (Kinder): mitspielen (laufende Spiele) oder allein; Druckvorlagen und Spiel als Datei */
function hub() {
  document.title = "Aneinander vorbei · Mitspielen";
  root.innerHTML = `
  <header class="bar"><h1>Aneinander vorbei</h1></header>
  <div id="update" class="box update" role="status" hidden></div>
  <div class="doors start hub">
    <section class="door box main bereich"><h2>Spiel wählen</h2><div id="wahl"></div></section>
    <div id="analogslot" class="analogslot"></div>
  </div>
  <p class="meta hubfoot"><a href="/strasse/leitung">Ich bin die Spielleitung</a> · Bau ${VERSION}</p>`;
  checkUpdate(document.getElementById("update"));
  vollbildKnopf(document.querySelector("header.bar"));
  const el = document.getElementById("wahl");
  let last = "",
    data = null;
  /* Kennung dieses Geräts (wie im Mehrspiel), damit die Spielleitung es in der Geräteliste sieht */
  let id = store.get("net-id", "");
  if (!id) {
    id = Math.random().toString(36).slice(2, 10);
    store.set("net-id", id);
  }
  const show = () => {
    const box = document.getElementById("laufend");
    if (!box || !data) return;
    const on = (data.spiele || []).filter(s => s.host && SPIEL[s.g]),
      key = JSON.stringify(on);
    if (key === last && box.dataset.ok) return;
    last = key;
    box.dataset.ok = "1";
    box.innerHTML = on.length
      ? on
          .map(
            s =>
              `<a class="btnlink big" href="${SPIEL[s.g][1]}">${SPIEL[s.g][0]} ${SPIEL[s.g][2]}${s.titel ? `<span class="meta">«${esc(s.titel)}»</span>` : ""}<span class="meta">${s.n ? s.n + (s.n === 1 ? " Gerät dabei" : " Geräte dabei") : "noch niemand dabei"}</span></a>`
          )
          .join("")
      : `<p class="meta">Gerade läuft kein gemeinsames Spiel. Es erscheint hier von selbst.</p>`;
  };
  el.onDraw = show;
  wahl(el, "mitspielen", true, ` · <a href="/" download="Aneinander-vorbei.html" data-spieldatei>Spiel als Datei</a>`);
  /* mit Hülle speichern, damit die Datei auch auf dem Android-Handy läuft. Klappt das nicht, lädt der Link die Datei ohne Hülle */
  document.querySelector(".hub").addEventListener("click", async e => {
    const a = e.target.closest("[data-spieldatei]");
    if (!a || a.dataset.roh) return;
    e.preventDefault();
    try {
      const r = await fetch("/", { cache: "no-store" });
      if (!r.ok) throw Error("HTTP " + r.status);
      const u = URL.createObjectURL(new Blob([huelle(await r.text())], { type: "text/html" })),
        d = document.createElement("a");
      d.href = u;
      d.download = a.download;
      d.click();
      setTimeout(() => URL.revokeObjectURL(u), 60000);
    } catch (x) {
      a.dataset.roh = "1";
      a.click();
      delete a.dataset.roh;
    }
  });
  const poll = () =>
    fetch(`/laufend?id=${encodeURIComponent(id)}&name=${encodeURIComponent(store.get("net-name", ""))}`, { cache: "no-store" })
      .then(r => r.json())
      .then(d => {
        data = d;
        show();
      })
      .catch(() => {});
  poll();
  const t = setInterval(() => {
    if (!document.getElementById("wahl")) return clearInterval(t);
    poll();
  }, 3000);
}
function route() {
  const m = location.pathname
    .replace(/\/+$/, "")
    .match(
      /\/(landschaft|strasse|hinueber|welt|alle|alle-bauen|fuss|fuss-bauen|waben|bahn|kanal|flug|auftrag|bauen|bauen-strasse|bauen-hinueber|bauen-auftrag|waben-auftrag|waben-auftrag-bauen|bauen-landschaft|bauen-waben-auftrag|bauen-waben|bauen-bahn|bauen-kanal|bauen-flug|strasse-bauen|hinueber-bauen|welt-bauen|waben-bauen|bahn-bauen|kanal-bauen|flug-bauen|auftrag-bauen|verwaltung)(\/leitung|\/allein)?$/
    );
  /* Form der Bahn-, Kanal- und Flugwelt: ?form=kachel (Server) oder #bahn/kachel (Spiel als Datei) */
  const [hr, hf] = hash().slice(1).split("/");
  const r = m ? m[1] : hr;
  const form = ["strecke", "kachel", "waben"].find(f => f === (new URLSearchParams(location.search).get("form") || hf));
  if (r === "landschaft" || r === "bauen-landschaft") {
    document.title = "Aneinander vorbei · Bauen";
    const q = new URLSearchParams(location.search);
    Landschaft.start(root, {
      gemeinsam: r === "bauen-landschaft",
      form,
      welt: q.get("welt") || hash().split("/")[2],
      art: q.get("art") || hash().split("/")[3],
      online: geteilt,
      heim: () => (m ? location.assign("/") : geheZu(""))
    });
  } else if (r === "strasse") {
    document.title = "Aneinander vorbei · Strasse · Normal";
    Strasse.start(root);
  } else if (r === "hinueber") {
    document.title = "Aneinander vorbei · Strasse · Normal · Hinüber";
    Strasse.start(root, { hinueber: true });
  } else if (r === "bahn" || r === "bahn-bauen") {
    document.title = "Aneinander vorbei · Schiene" + (r === "bahn-bauen" ? " bauen" : "");
    Bahn.start(root, { bauen: r === "bahn-bauen", form });
  } else if (r === "kanal" || r === "kanal-bauen") {
    document.title = "Aneinander vorbei · Wasser" + (r === "kanal-bauen" ? " bauen" : "");
    Kanal.start(root, { bauen: r === "kanal-bauen", form });
  } else if (r === "flug" || r === "flug-bauen") {
    document.title = "Aneinander vorbei · Luft" + (r === "flug-bauen" ? " bauen" : "");
    Flug.start(root, { bauen: r === "flug-bauen", form });
  } else if (r === "welt") {
    document.title = "Aneinander vorbei · Strasse · Kachel";
    Welt.start(root, options);
  } else if (r === "fuss" || r === "fuss-bauen") {
    const f = form || "kachel";
    document.title = "Aneinander vorbei · Zu Fuss";
    if (f === "waben") Waben.start(root, { fuss: true, fussBauen: r === "fuss-bauen" });
    else Welt.start(root, { ...options, fuss: f, fussBauen: r === "fuss-bauen" });
  } else if (r === "alle") {
    document.title = "Aneinander vorbei · Alles zusammen · Kachel";
    Welt.start(root, { ...options, alle: true });
  } else if (r === "waben" || r === "waben-bauen") {
    document.title = "Aneinander vorbei · Strasse · Wabe" + (r === "waben-bauen" ? " bauen" : "");
    Waben.start(root, { bauen: r === "waben-bauen" });
  } else if (r === "waben-auftrag" || r === "waben-auftrag-bauen") {
    document.title = "Aneinander vorbei · Strasse · Wabe · Aufträge" + (r === "waben-auftrag-bauen" ? " bauen" : "");
    Waben.start(root, { auftrag: true, bauen: r === "waben-auftrag-bauen" });
  } else if (r === "bauen-waben-auftrag") {
    document.title = "Aneinander vorbei · Gemeinsam bauen · Strasse · Wabe · Aufträge";
    Waben.start(root, { auftrag: true, bauen: true, gemeinsam: true });
  } else if (r === "bauen-waben") {
    document.title = "Aneinander vorbei · Gemeinsam bauen · Strasse · Wabe";
    Waben.start(root, { bauen: true, gemeinsam: true });
  } else if (r === "bauen-bahn" || r === "bauen-kanal" || r === "bauen-flug") {
    const k = r.slice(6);
    document.title = "Aneinander vorbei · Gemeinsam bauen · " + { bahn: "Schiene", kanal: "Wasser", flug: "Luft" }[k];
    ({ bahn: Bahn, kanal: Kanal, flug: Flug })[k].start(root, { bauen: true, gemeinsam: true, form });
  } else if (r === "bauen-strasse" || r === "bauen-hinueber") {
    document.title = "Aneinander vorbei · Gemeinsam bauen";
    Strasse.start(root, { bauen: true, hinueber: r === "bauen-hinueber" });
  } else if (r === "bauen-auftrag") {
    document.title = "Aneinander vorbei · Gemeinsam bauen";
    Welt.start(root, { ...options, bauen: true, auftrag: true });
  } else if (r === "bauen") {
    document.title = "Aneinander vorbei · Gemeinsam bauen";
    Welt.start(root, { ...options, bauen: true });
  } else if (/-bauen$/.test(r)) {
    const k = r.replace(/-bauen$/, ""),
      nm = {
        strasse: "Strasse · Normal",
        hinueber: "Strasse · Normal · Hinüber",
        welt: "Strasse · Kachel",
        alle: "Alles zusammen · Kachel",
        auftrag: "Strasse · Kachel · Aufträge"
      }[k];
    document.title = "Aneinander vorbei · " + nm + " bauen";
    if (k === "strasse" || k === "hinueber") Strasse.start(root, { hinueber: k === "hinueber" });
    else Welt.start(root, { ...options, auftrag: k === "auftrag", alle: k === "alle" });
    setTimeout(() => {
      const b = document.getElementById("bauBtn");
      if (b && !document.body.classList.contains("bauen")) b.click();
    }, 400);
  } else if (r === "verwaltung") startVerwaltung(root);
  else if (r === "auftrag") {
    document.title = "Aneinander vorbei · Strasse · Kachel · Aufträge";
    Welt.start(root, { ...options, auftrag: true });
  } else startPage();
  window.scrollTo(0, 0);
}
/* «✎ Bauen» in einem laufenden Einzelspiel öffnet den Landschaftsbauer. Eine eigene Karte (✎ im Levelmenü) geht weiterhin im bisherigen Baukasten auf. */
document.addEventListener(
  "click",
  e => {
    if (!e.target.closest || !e.target.closest("#bauBtn")) return;
    const pfad = location.pathname.match(/\/(strasse|hinueber|welt|auftrag|waben-auftrag|alle|fuss|waben|bahn|kanal|flug)(\/allein)?\/?$/),
      [k, hf] = pfad ? [pfad[1], new URLSearchParams(location.search).get("form")] : hash().slice(1).split("/"),
      welt = {
        strasse: "strasse",
        hinueber: "strasse",
        welt: "strasse",
        auftrag: "strasse",
        waben: "strasse",
        "waben-auftrag": "strasse",
        alle: "alle",
        fuss: "fuss",
        bahn: "schiene",
        kanal: "wasser",
        flug: "luft"
      }[k],
      form = { strasse: "strecke", hinueber: "strecke", waben: "waben", "waben-auftrag": "waben" }[k] || hf || "kachel",
      wahl = document.getElementById("lvsel"),
      eigene = wahl && wahl.selectedOptions[0] && wahl.selectedOptions[0].textContent.startsWith("✎");
    if (!welt || eigene || (pfad && !pfad[2])) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const url = landschaftUrl(form, welt, !!pfad, ZUSATZART[k]);
    if (pfad) location.assign(url);
    else geheZu(url.slice(url.indexOf("#") + 1));
  },
  true
);
addEventListener("hashchange", () => location.reload());
route();
vollbildMerken();
try {
  startIcons();
} catch (e) {
  /* Symbole sind Zierde */
}

/* ungebrauchte ausgelagerte Zeichnungen löschen, wenn die Seite zur Ruhe gekommen ist */
setTimeout(bilderAufraeumen, 8000);
