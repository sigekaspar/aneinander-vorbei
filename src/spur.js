/* Spielverlauf (anonym): hilft, Welten und Regeln zu verbessern.
   Aufgezeichnet wird pro Versuch eines Levels: Welt, Level, Dauer, Runden, Ergebnis, Sterne, Fehlermeldungen
   (mit Spielstand), Klicks (Los, Zurück, Neu, Lösung, Tempo …). Keine Namen, keine Texte von Kindern,
   keine feste Gerätekennung: jede Sitzung (bis die App geschlossen wird) bekommt eine neue Zufallsnummer.
   Ausschalten: Startseite unten («📊 Spielverlauf»). Ohne Internet: bis zu 30 Versuche warten auf dem Gerät.
   Im Mehrspiel zeichnet nur die Spielleitung (das Gerät, das rechnet) auf. */
import { SAMMLUNG_URL, SAMMLUNG_KEY } from "./sammlung.js";
import { VERSION } from "./update.js";
import { wo } from "./adresse.js";

const LS_AUS = "av-spur-aus",
  LS_Q = "av-spuren",
  MAXQ = 30,
  MAXLOG = 400,
  MAXFEHLER = 40;
const get = (k, d) => {
  try {
    const v = localStorage.getItem(k);
    return v == null ? d : JSON.parse(v);
  } catch (e) {
    return d;
  }
};
const put = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch (e) {
    /* voll */
  }
};
let OFF = false;
try {
  OFF = /[?&](offline|nospur)\b/.test(wo.search) || wo.protocol === "about:" || (navigator.webdriver && !/[?&]spur\b/.test(wo.search));
} catch (e) {
  /* */
}
const sitzung = (() => {
  try {
    let s = sessionStorage.getItem("av-sitzung");
    if (!s) {
      s = Math.random().toString(36).slice(2, 10);
      sessionStorage.setItem("av-sitzung", s);
    }
    return s;
  } catch (e) {
    return Math.random().toString(36).slice(2, 10);
  }
})();

export const spurAn = () => !OFF && !get(LS_AUS, false);
export const spurSetzen = an => put(LS_AUS, !an);

let welt = "",
  level = null,
  v = null,
  fertig = false /* nach «geschafft» bis zum nächsten Anfang keinen neuen Versuch öffnen */,
  zeit = null,
  snapshot = () => "";

const SPRUNG = 3; /* Minuten: Eine Runde ist 1 Minute, im Mehrspiel fehlt höchstens kurz eine */

const istSpieler = () => document.body.classList.contains("net-player");
const mehrspiel = () => document.body.classList.contains("net-host") || document.body.classList.contains("net-player");

function neu() {
  v = {
    welt,
    level: level ? level.i : null,
    name: level ? level.name : "",
    t0: Date.now(),
    m0: zeit,
    m: zeit,
    klicks: {},
    log: [],
    fehler: [],
    hilfe: false
  };
}
const runde = () => (v && v.m0 != null && v.m != null ? v.m - v.m0 : 0);

/* --- Anschlüsse in ui.js --- */
export const SPUR = {
  welt(t, snap) {
    abschliessen("verlassen");
    welt = t;
    level = null;
    if (snap) snapshot = snap;
  },
  snapshot(fn) {
    snapshot = fn;
  },
  level(i, name) {
    if (level && level.i === i && level.name === name) return;
    if (v) abschliessen("levelwechsel");
    level = { i, name };
    fertig = false;
  },
  zeit(m) {
    /* Uhr zurück auf den Anfang: neuer Versuch (Neustart ohne Knopf) */
    if (zeit != null && m < zeit) {
      if (v && m <= v.m0) abschliessen("neustart");
      fertig = false;
    } else if (zeit != null && m - zeit > SPRUNG) {
      /* Grosser Sprung nach vorn: ein anderes Level mit späterem Anfang oder ein geladenes Spiel, keine gespielte Runde */
      if (v) abschliessen("levelwechsel");
      fertig = false;
      zeit = m;
      return;
    }
    /* Die Uhr läuft weiter: ein Versuch beginnt (auch im Mehrspiel, wenn andere «Los» drücken) */
    if (!v && !fertig && level && zeit != null && m > zeit && spurAn() && !istSpieler()) neu();
    zeit = m;
    if (v) v.m = m;
  },
  sag(text, kind) {
    if (!v || kind !== "bad" || !text) return;
    if (v.fehler.length >= MAXFEHLER) return;
    let st = "";
    try {
      st = String(snapshot() || "").slice(0, 1500);
    } catch (e) {
      /* */
    }
    v.fehler.push({ r: runde(), t: String(text).slice(0, 220), s: st });
  },
  klick(id) {
    if (!spurAn() || istSpieler()) return;
    const k = id.replace(/\d+(_.*)?$/, "");
    if (k === "restart") {
      fertig = false;
      return abschliessen("neustart");
    }
    if (k === "go" || k === "kweiter" || k === "demo") {
      fertig = false;
      if (!v) neu();
    }
    if (!v) return;
    if (k === "demo") v.hilfe = true;
    v.klicks[k] = (v.klicks[k] || 0) + 1;
    if (v.log.length < MAXLOG) v.log.push([runde(), k]);
  },
  /* aus den Spielarten: Level geschafft */
  ende(info = {}) {
    if (!v) neu();
    abschliessen(info.hilfe || v.hilfe ? "loesung" : "geschafft", info);
    fertig = true;
  }
};

function abschliessen(ergebnis, info = {}) {
  if (!v) return;
  const x = v;
  v = null;
  if (!spurAn() || istSpieler()) return;
  if (ergebnis !== "geschafft" && !x.log.length && !x.fehler.length && !(x.m > x.m0)) return; /* nur angeschaut */
  const d = {
    sitzung,
    version: String(VERSION),
    welt: x.welt,
    level: x.level,
    name: x.name,
    ergebnis,
    sterne: info.sterne ?? null,
    max: info.max ?? null,
    runden: x.m0 != null && x.m != null ? x.m - x.m0 : null,
    dauer: Math.round((Date.now() - x.t0) / 1000),
    hilfe: x.hilfe || !!info.hilfe,
    mehrspiel: mehrspiel(),
    mobil: matchMedia("(max-width: 700px)").matches,
    klicks: x.klicks,
    fehler: x.fehler,
    log: x.log,
    extra: info.extra || null
  };
  const q = get(LS_Q, []);
  q.push(d);
  put(LS_Q, q.slice(-MAXQ));
  senden(ergebnis === "verlassen");
}

let busy = false;
export async function senden(beacon) {
  if (OFF || busy) return;
  const q = get(LS_Q, []);
  if (!q.length) return;
  if (!spurAn()) return put(LS_Q, []);
  busy = true;
  /* Beim Verlassen der Seite kommt die Antwort nie an: Versuche sofort aus der Warteschlange nehmen, sonst gehen sie beim
     nächsten Start ein zweites Mal weg (doppelte Einträge) */
  if (beacon) put(LS_Q, get(LS_Q, []).slice(q.length));
  try {
    const r = await fetch(SAMMLUNG_URL.replace(/\/karten$/, "/rpc/spur_senden"), {
      method: "POST",
      keepalive: !!beacon,
      headers: { apikey: SAMMLUNG_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ d: q })
    });
    if (r.ok && !beacon) put(LS_Q, get(LS_Q, []).slice(q.length));
  } catch (e) {
    /* später nochmals */
  }
  busy = false;
}

/* Klicks auf Knöpfe mitzählen (nur Knöpfe mit id) */
if (typeof document !== "undefined") {
  document.addEventListener(
    "click",
    e => {
      const b = e.target && e.target.closest && e.target.closest("button[id]");
      if (b && !b.disabled) SPUR.klick(b.id);
    },
    true
  );
  addEventListener("pagehide", () => abschliessen("verlassen"));
  addEventListener("hashchange", () => abschliessen("verlassen"));
  setTimeout(() => senden(), 4000);
}
