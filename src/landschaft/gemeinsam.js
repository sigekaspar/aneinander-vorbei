// Gemeinsam bauen: mehrere Geräte an derselben Landschaft. Verbindung und Fenster kommen aus ../baunet.js, hier ist nur,
// was die Landschaft dazu braucht. h: lesen() → { id, name, S }, setzen(o) (fremder Stand), eingesetzt() (nach einem Paket),
// beschaeftigt(), sage, geteilt() (Aufteilung neu zeigen), knopf (öffnet das Fenster)
import { createBauNet, PART_COL, PART_N } from "../baunet.js";
import * as P from "./paket.js";
import * as B from "./bilder.js";
export function gemeinsam(platz, h) {
  // Das Fenster liegt ausserhalb des Shadow DOM, weil baunet.js seine Teile im Dokument sucht
  const F = document.createElement("div");
  F.id = "mitbau";
  F.innerHTML = `<div><div id="netslot"></div><button type="button" class="go" id="mitbauZu">Weiter bauen</button></div>`;
  const stil = document.createElement("style");
  stil.textContent = `#mitbau{position:fixed;inset:0;z-index:60;background:rgba(255,255,255,.86);overflow:auto;padding:12px;display:grid;place-items:center}#mitbau[hidden],#mitbauZu[hidden]{display:none}#mitbau>div{width:min(900px,100%);display:grid;gap:12px}#mitbau .netpanel{margin:0;background:#fff}#mitbauZu{justify-self:center}#bautoggle{display:none}`;
  platz.append(stil, F);
  const auf = an => (F.hidden = !an),
    zu = document.getElementById("mitbauZu");
  zu.onclick = () => auf(false);
  h.knopf.onclick = () => auf(true);
  h.knopf.hidden = false;
  let G = null, // Grenzen der Teile: [links, Breite]
    Gfuer = "",
    bereit = false, // Mitbauende: der erste Stand ist da
    wartet = []; // Pakete, die kommen, während hier gerade getippt oder gerechnet wird
  const host = () => NB.role === "host",
    ganz = () => {
      const o = h.lesen();
      if (host()) {
        const fuer = NB.split + o.id;
        if (NB.split < 2 || o.S.form === "strecke") G = null;
        else if (!G || Gfuer !== fuer) G = P.grenzen(o.S, NB.split);
        Gfuer = fuer;
      }
      return { ...o, G, bilder: B.zu(o.S) };
    },
    text = () => P.text(ganz());
  function setze(t) {
    const o = P.lies(t);
    if (!o) return;
    G = o.G || null;
    B.nimm(o.bilder);
    if (!host()) o.id = "mit-" + o.id;
    h.setzen(o);
    bereit = true;
  }
  function nimm(p, teil) {
    const o = h.lesen(),
      ok = P.einsetzen(o.S, p, teil >= 0 && G ? (q, r) => P.teilVon(o.S, G, NB.split, q, r) === teil : undefined);
    h.eingesetzt(p);
    NB.changed(text());
    return ok;
  }
  const NB = createBauNet(
    {
      getText: text,
      useText: t => (setze(t), 0),
      diff(a, b) {
        const [A, N] = [P.lies(a), P.lies(b)];
        const p = A && N && "mit-" + A.id.replace(/^mit-/, "") === "mit-" + N.id.replace(/^mit-/, "") ? P.unterschied(A.S, N.S) : null,
          neu = p && B.zu(p);
        if (neu) p.bilder = neu;
        return p;
      },
      apply(p, teil) {
        if (!p) return false;
        B.nimm(p.bilder);
        if (h.beschaeftigt()) wartet.push([p, teil]);
        else nimm(p, teil);
        return true;
      },
      redraw: () => h.geteilt(),
      say: (t, k) => h.sage(t, k === "bad" ? "nein" : "gut"),
      ensureOwn: () => {},
      addOwn: t => (setze(t), 0),
      load: () => {}
    },
    {
      group: "bauenl",
      path: "/bauen-landschaft",
      kind: "landschaft",
      kindName: "Landschaft",
      label: "Landschaft",
      teilHinweis: "(die Teile haben Farben)",
      danach: "Jede Änderung wird auf allen Geräten gespeichert. Fahrzeuge und Leute gibt es oben bei «Gestalten»."
    }
  );
  NB.busy = h.beschaeftigt;
  setInterval(() => {
    NB.flushPending();
    while (wartet.length && !h.beschaeftigt()) nimm(...wartet.shift());
    const n = NB.clients.length;
    h.knopf.textContent = "👥" + (host() && n ? " " + n : "");
  }, 300);
  NB.start(() => {
    if (host()) return;
    zu.hidden = false;
    auf(false);
  });
  zu.hidden = !host(); // Mitbauende geben zuerst ihren Namen ein
  const geteilt = () => {
    if (host()) ganz(); // rechnet die Grenzen aus
    return NB.split > 1 && !!G;
  };
  return {
    host: host(),
    bereit: () => host() || bereit,
    changed: () => NB.changed(text()),
    // Darf dieses Gerät hier bauen? "" oder der Grund, warum nicht
    fremd(S, q, r) {
      if (host() || !geteilt()) return "";
      if (NB.myPart < 0) return "Warte, bis dir die Spielleitung einen Teil gibt.";
      const t = P.teilVon(S, G, NB.split, q, r);
      return t === NB.myPart ? "" : `Das ist der Teil ${PART_N[t]}. Du baust im Teil ${PART_N[NB.myPart]}.`;
    },
    felder: S =>
      geteilt() ? Object.values(S.teile).map(p => ({ n: S.n, q: p.q, r: p.r, farbe: PART_COL[P.teilVon(S, G, NB.split, p.q, p.r)] })) : []
  };
}
