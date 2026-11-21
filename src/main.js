/* Aneinander vorbei · neue Engine (Schritt 1): Startseite und Weiche zu den Spielarten. Läuft offline aus einer Datei. */
import { checkUpdate, VERSION } from "./update.js";
import { startIcons } from "./icons.js";
import { startVerwaltung } from "./verwaltung.js";
import "./style.css";
import "./bau.css";
import * as Strasse from "./modes/strasse.js";
import * as Welt from "./modes/welt.js";
import qrcode from "qrcode-generator";
import { aufraeumen as bilderAufraeumen } from "./bildspeicher.js";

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
export const options = { verkehr: store.get("verkehr", "1") === "1" };

/* Die vier Spielmodi: Einzelspiel, Mehrspiel und Editor gibt es für jeden */
const MODI = [
  ["strasse", "Eine Strasse"],
  ["hinueber", "Hinüber"],
  ["welt", "Die Kachelwelt"],
  ["auftrag", "Aufträge"]
];
/* Druckvorlagen in zwei Spalten: Eine Strasse | Kachelwelt, darunter was für beide gilt */
const DRUCK_COLS = [
  [
    "Eine Strasse",
    [
      ["1 Spielheft Strasse.pdf", "Spielheft", "Zeichnen, Regeln, Fahrzeuge"],
      ["1b Level-Anleitungen Strasse.pdf", "Level-Anleitungen", "20 Levels als Karten"],
      ["6 Strassenvarianten.pdf", "Strassenvarianten 1:1", "Strassenstücke zum Auslegen"]
    ]
  ],
  [
    "Kachelwelt",
    [
      ["2 Spielheft Kachelwelt.pdf", "Spielheft", "Kacheln zeichnen, Regeln, Seebach"],
      ["5 Kachel-Sortiment.pdf", "Kachel-Sortiment 1:1", "alle Kacheln, 15 × 15 cm"],
      ["7 Kachel-Unterlage zum Anzeichnen.pdf", "Kachel-Unterlage 1:1", "Papier auflegen, selber zeichnen"]
    ]
  ],
  [
    "Für beide",
    [
      ["3 Fahrzeuge und Karten zum Ausschneiden.pdf", "Fahrzeuge und Karten", "flach zum Ausschneiden"],
      ["4 Bastelbogen zum Falten.pdf", "Bastelbogen", "Fahrzeuge zum Falten"]
    ]
  ]
];
const druckCols = href =>
  `<div class="druckcols">${DRUCK_COLS.map(([h, l]) => `<div><h3>${h}</h3>${l.map(([f, t, d]) => `<a class="btnlink druck" target="_blank" rel="noopener" href="${href(f)}"><b>${t}</b><small>${d}</small></a>`).join("")}</div>`).join("")}</div>`;
function startPage() {
  document.title = "Aneinander vorbei";
  const go = k => `#${k}`;
  const DRUCK = [
    ["1 Spielheft Strasse.pdf", "Spielheft Strasse"],
    ["1b Level-Anleitungen Strasse.pdf", "Level-Anleitungen Strasse"],
    ["2 Spielheft Kachelwelt.pdf", "Spielheft Kachelwelt"],
    ["3 Fahrzeuge und Karten zum Ausschneiden.pdf", "Fahrzeuge und Karten"],
    ["4 Bastelbogen zum Falten.pdf", "Bastelbogen"],
    ["5 Kachel-Sortiment.pdf", "Kachel-Sortiment"],
    ["6 Strassenvarianten.pdf", "Strassenvarianten"],
    ["7 Kachel-Unterlage zum Anzeichnen.pdf", "Kachel-Unterlage"]
  ];
  root.innerHTML = `
  <header class="bar"><h1>Aneinander vorbei</h1><span class="meta">Alle Pläne gemeinsam durchbringen.</span></header>
  <div id="update" class="box update" role="status" hidden></div>
  <div class="doors">
    <section class="door box"><h2>Einzelspiel</h2><p class="meta">Ein Gerät für alle. Ihr sprecht euch ab und gebt das Gerät weiter.</p>
      <div class="opts">${MODI.map(([k, n]) => `<a class="btnlink" href="${go(k)}">${n}</a>`).join("")}</div>
      <p class="meta" style="margin-top:12px">Selber bauen (Editor):</p>
      <div class="opts">${MODI.map(([k, n]) => `<a class="btnlink" href="${go(k + "-bauen")}">✎ ${n}</a>`).join("")}</div></section>
    <section class="door box"><h2>Mehrspiel</h2>
      <div id="multi"><p class="meta">Jedes Kind mit eigenem Gerät, im gleichen WLAN. Dafür auf dem Gerät der Spielleitung «Spiel starten» doppelklicken. Dann öffnet sich diese Seite mit dem Mehrspiel.</p></div></section>
    <section class="door box wide"><h2>Analog spielen</h2><p class="meta">Ohne Gerät, auf Papier: Spielhefte, Fahrzeuge und Bastelbogen zum Ausdrucken (A4, doppelseitig). Die Karten sind die gleichen wie im Spiel.</p>
      ${druckCols(f => "Druckvorlagen/" + encodeURIComponent(f))}
      <p class="meta" style="margin-top:8px">Die PDFs liegen im Ordner «Druckvorlagen» neben dem Spiel.</p></section>
  </div>
  <div class="opts"><button type="button" id="optVerkehr" class="small" aria-pressed="${options.verkehr}">Verkehr in der Kachelwelt: ${options.verkehr ? "an" : "aus"}</button></div>
  <p class="meta hubfoot">Version: Bau ${VERSION}</p>`;
  checkUpdate(document.getElementById("update"));
  if (location.protocol.startsWith("http"))
    Promise.all([
      fetch("/ping", { cache: "no-store" }).then(r => (r.ok ? r.json() : null)),
      fetch("/laufend", { cache: "no-store" })
        .then(r => (r.ok ? r.json() : null))
        .catch(() => null)
    ])
      .then(([p, lf]) => {
        if (!p || !p.ok) return;
        if (!lf || !lf.leader) return hub(p, DRUCK);
        const pp = p.port === 80 ? "" : ":" + p.port,
          ad = (p.addresses || [])[0];
        document
          .querySelectorAll('a.btnlink[href^="#"]')
          .forEach(a => a.setAttribute("href", "/" + a.getAttribute("href").slice(1) + "/allein"));
        document.getElementById("multi").innerHTML =
          `<p class="meta">Dieses Gerät leitet das Spiel. Nach dem Start erscheint ein QR-Code für die anderen Geräte.</p>
      <div class="opts">${MODI.map(([k, n]) => `<a class="btnlink" href="/${k}/leitung">${n}</a>`).join("")}</div>
      <p class="meta" style="margin-top:12px">Gemeinsam eine Welt bauen, alle zusammen oder in Teilen:</p>
      <div class="opts"><a class="btnlink" href="/bauen-strasse/leitung">Strasse bauen</a><a class="btnlink" href="/bauen/leitung">Kachelwelt bauen</a></div>`;
        /* QR-Code in einem eigenen Rahmen */
        const md = document.getElementById("multi").closest(".door"),
          qd = document.createElement("section");
        qd.className = "door box qrdoor";
        qd.innerHTML = `<h2>Mitspielen</h2><p class="meta">Für alle anderen Geräte im gleichen WLAN: QR-Code scannen oder die Adresse eintippen.</p>
      <div id="hubqr" class="qrbig" role="img" aria-label="QR-Code für alle anderen Geräte"></div><p class="addr">${esc(hubUrl(p).replace("http://", ""))}</p>
      <p class="meta">Diese eine Adresse genügt: Dort sehen die Kinder die laufenden Spiele, die Einzelspiele und die Downloads.</p>`;
        if (md) md.after(qd);
        /* Nur auf dem Server-Gerät: Verwaltung der Online-Karten */
        const vd = document.createElement("section");
        vd.className = "door box vwdoor";
        vd.innerHTML = `<h2>Verwaltung</h2><p class="meta">Für die Erwachsenen, die das Spiel betreuen: die selbst gebauten Online-Karten der Kinder ansehen, prüfen, umbenennen, empfehlen, ins Archiv schieben oder löschen. Gemeldete Karten stehen zuoberst.</p>
      <div class="opts"><a class="btnlink" href="/verwaltung" id="vwlink">Online-Karten verwalten</a></div><p class="meta">Nur mit dem Verwaltungs-Code. Diese Kachel sehen nur Sie auf diesem Gerät, nicht die Kinder.</p>`;
        qd.after(vd);
        qrInto("hubqr", hubUrl(p));
      })
      .catch(() => {});
  const b = document.getElementById("optVerkehr");
  b.onclick = () => {
    options.verkehr = !options.verkehr;
    store.set("verkehr", options.verkehr ? "1" : "0");
    b.textContent = "Verkehr in der Kachelwelt: " + (options.verkehr ? "an" : "aus");
    b.setAttribute("aria-pressed", options.verkehr);
  };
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
  strasse: ["Eine Strasse", "/strasse", "mitspielen"],
  hinueber: ["Hinüber", "/hinueber", "mitspielen"],
  welt: ["Die Kachelwelt", "/welt", "mitspielen"],
  auftrag: ["Aufträge", "/auftrag", "mitspielen"],
  bauens: ["Strasse bauen", "/bauen-strasse", "mitbauen"],
  bauen: ["Kachelwelt bauen", "/bauen", "mitbauen"]
};
function hub(p, DRUCK) {
  document.title = "Aneinander vorbei · Mitspielen";
  root.innerHTML = `
  <header class="bar"><h1>Aneinander vorbei</h1><span class="meta">Hier geht es los.</span></header>
  <div id="update" class="box update" role="status" hidden></div>
  <div class="doors hub">
    <section class="door box live"><h2>Jetzt läuft</h2><div id="laufend"><p class="meta">Ich schaue nach …</p></div></section>
    <section class="door box"><h2>Allein spielen</h2><p class="meta">Auf diesem Gerät, ohne die anderen.</p>
      <div class="opts">${MODI.map(([k, n]) => `<a class="btnlink" href="/${k}/allein">${n}</a>`).join("")}</div>
      <div class="opts">${MODI.map(([k, n]) => `<a class="btnlink" href="/${k}-bauen/allein">✎ ${n}</a>`).join("")}</div></section>
    <section class="door box wide"><h2>Downloads</h2><p class="meta">Zum Ausdrucken (A4) und das Spiel als eine Datei für unterwegs.</p>
      ${druckCols(f => "/Druckvorlagen/" + encodeURIComponent(f))}<div class="opts"><a class="btnlink" href="/" download="Aneinander-vorbei.html">Spiel als Datei</a></div></section>
  </div>
  <p class="meta hubfoot"><a href="/strasse/leitung">Ich bin die Spielleitung</a> · Version: Bau ${VERSION}</p>`;
  checkUpdate(document.getElementById("update"));
  let last = "";
  const show = d => {
    const on = ((d && d.spiele) || []).filter(s => s.host && SPIEL[s.g]),
      key = JSON.stringify(on);
    if (key === last) return;
    last = key;
    document.getElementById("laufend").innerHTML = on.length
      ? on
          .map(
            s =>
              `<a class="btnlink big" href="${SPIEL[s.g][1]}">${SPIEL[s.g][0]} ${SPIEL[s.g][2]}${s.titel ? `<span class="meta">«${esc(s.titel)}»</span>` : ""}<span class="meta">${s.n ? s.n + (s.n === 1 ? " Gerät dabei" : " Geräte dabei") : "noch niemand dabei"}</span></a>`
          )
          .join("")
      : `<p class="meta">Gerade läuft kein gemeinsames Spiel. Sobald die Spielleitung eins startet, erscheint es hier von selbst.</p>`;
  };
  const poll = () =>
    fetch("/laufend", { cache: "no-store" })
      .then(r => r.json())
      .then(show)
      .catch(() => {});
  poll();
  const t = setInterval(() => {
    if (!document.getElementById("laufend")) return clearInterval(t);
    poll();
  }, 3000);
}
function route() {
  const m = location.pathname
    .replace(/\/+$/, "")
    .match(
      /\/(strasse|hinueber|welt|auftrag|bauen|bauen-strasse|strasse-bauen|hinueber-bauen|welt-bauen|auftrag-bauen|verwaltung)(\/leitung|\/allein)?$/
    );
  const r = m ? m[1] : location.hash.slice(1);
  if (r === "strasse") {
    document.title = "Aneinander vorbei · Eine Strasse";
    Strasse.start(root);
  } else if (r === "hinueber") {
    document.title = "Aneinander vorbei · Hinüber";
    Strasse.start(root, { hinueber: true });
  } else if (r === "welt") {
    document.title = "Aneinander vorbei · Kachelwelt";
    Welt.start(root, options);
  } else if (r === "bauen-strasse") {
    document.title = "Aneinander vorbei · Gemeinsam bauen";
    Strasse.start(root, { bauen: true });
  } else if (r === "bauen") {
    document.title = "Aneinander vorbei · Gemeinsam bauen";
    Welt.start(root, { ...options, bauen: true });
  } else if (/-bauen$/.test(r)) {
    const k = r.replace(/-bauen$/, ""),
      nm = { strasse: "Strasse", hinueber: "Hinüber", welt: "Kachelwelt", auftrag: "Aufträge" }[k];
    document.title = "Aneinander vorbei · " + nm + " bauen";
    if (k === "strasse" || k === "hinueber") Strasse.start(root, { hinueber: k === "hinueber" });
    else Welt.start(root, { ...options, auftrag: k === "auftrag" });
    setTimeout(() => {
      const b = document.getElementById("bauBtn");
      if (b && !document.body.classList.contains("bauen")) b.click();
    }, 400);
  } else if (r === "verwaltung") startVerwaltung(root);
  else if (r === "auftrag") {
    document.title = "Aneinander vorbei · Aufträge";
    Welt.start(root, { ...options, auftrag: true });
  } else startPage();
  window.scrollTo(0, 0);
}
addEventListener("hashchange", () => location.reload());
route();
try {
  startIcons();
} catch (e) {
  /* Symbole sind Zierde */
}

/* ungebrauchte ausgelagerte Zeichnungen löschen, wenn die Seite zur Ruhe gekommen ist */
setTimeout(bilderAufraeumen, 8000);
