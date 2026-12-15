/* Bauen in Schiene, Wasser, Luft wie in der Strassenwelt (Wunsch 10.12.2026):
   - gebaut wird direkt auf der grossen Karte (die Baufläche liegt dort, wo sonst gespielt wird)
   - in Stufen: 1 Strecke legen · 2 Orte und Fahrzeuge · 3 Feinheiten (freiwillig)
   - Werkzeuge wie bei der Strasse: ☝ Antippen, 🧽 Radierer, ↶ Rückgängig, ↷ Wiederholen
   - «Was fehlt noch?» und «✓ lösbar?» wie im Strassen-Baukasten, «Fertig» speichert
   Die Baukästen selbst (bahn-/kanal-/flug-formbau.js) bleiben, die Hülle ordnet sie nur neu an.
   o: { slot, api (getData/setData), welt, form (fest, wenn von der Startseite gewählt), orte(data) → Namen, fz: [eins, mehrere], strecke: Wort für Stufe 1 } */
import { $, h, say } from "../ui.js";

const STUFEN = {
  bahn: ["Gleise legen", "Bahnhöfe und Züge", "Feinheiten (freiwillig)"],
  kanal: ["Wasserwege legen", "Häfen, Schleusen, Schiffe", "Feinheiten (freiwillig)"],
  flug: ["Flughafen und Strecken", "Orte und Flugzeuge", "Feinheiten (freiwillig)"]
};

export function bauHuelle(o) {
  const { slot, api } = o;
  const sec = slot.querySelector(".fbau");
  if (!sec || !api) return null;
  huelleStyle();
  const fz = () => api.getData().zuege || api.getData().schiffe || api.getData().flugzeuge || [];
  let step = 1,
    geprueft = null,
    testen = false;
  const undo = [],
    redo = [];
  let last = JSON.stringify(api.getData());

  /* ---------- Baufläche auf die grosse Karte ---------- */
  const wrap = sec.querySelector(".nbwrap");
  const mapwrap = $("mapwrap");
  wrap.classList.add("fbkarte");
  mapwrap.appendChild(wrap);
  document.body.classList.add("formbau");
  const druecken = an => $("bauBtn") && $("bauBtn").setAttribute("aria-pressed", an ? "true" : "false");
  druecken(true);

  /* ---------- Stufen und Werkzeuge (wie Strasse · Kachel) ---------- */
  const bar = h("div", { class: "fbstufen" });
  bar.innerHTML = `<div class="bausteps" role="tablist">${STUFEN[o.welt]
    .map((t, k) => `<button type="button" class="small" data-s="${k + 1}" role="tab">${k + 1} ${t}</button>`)
    .join("")}</div>
    <div class="fbwz"><button type="button" class="small fbtool" data-t="tipp">☝ Antippen</button><button type="button" class="small fbtool" data-t="weg">🧽 Radierer</button>
      <button type="button" class="small" data-a="undo" title="Rückgängig" aria-label="Rückgängig">↶</button><button type="button" class="small" data-a="redo" title="Wiederholen" aria-label="Wiederholen">↷</button>
      <span class="sp"></span><button type="button" class="small" data-a="pruef">✓ lösbar?</button><button type="button" class="small" data-a="fertig">Fertig</button></div>
    <p class="fbfehlt meta"></p>`;
  sec.querySelector("h2").after(bar);
  /* Abschnitte des Baukastens den Stufen zuordnen */
  const st = (sel, s) => sec.querySelectorAll(sel).forEach(e => (e.dataset.st = s));
  st("#fbhilfe, #nbtools, #fbstrecke", "1");
  st("#fbschleusen, #fbfh", "1 2");
  st(".nbrow, #nbtxtbox, #fbmehr", "3");
  const fzKopf = sec.querySelector("#nbfz") && sec.querySelector("#nbfz").previousElementSibling;
  if (fzKopf && fzKopf.tagName === "H3") fzKopf.dataset.st = "2";
  st("#nbfz", "2");
  const add = sec.querySelector("#nbadd");
  if (add && add.parentNode) add.parentNode.dataset.st = "2";
  ["#nbzeit", "#nbtext"].forEach(s => sec.querySelector(s) && (sec.querySelector(s).dataset.st = "3"));
  /* Form ist von der Startseite gewählt: kein Wechsel im Baukasten */
  if (o.form) st("#fbform", "x");

  function zeigeStufe(s) {
    step = s;
    sec.dataset.step = s;
    bar.querySelectorAll("[data-s]").forEach(b => b.setAttribute("aria-selected", +b.dataset.s === s ? "true" : "false"));
    fehlt();
  }
  bar.querySelectorAll("[data-s]").forEach(b => (b.onclick = () => zeigeStufe(+b.dataset.s)));

  /* Antippen / Radierer: schalten die Werkzeuge des Baukastens */
  const wegKnopf = () => [...sec.querySelectorAll("#nbtools button")].find(b => /Wegnehmen/.test(b.textContent));
  function werkzeug(t) {
    const tools = [...sec.querySelectorAll("#nbtools button")];
    if (t === "weg") {
      const w = wegKnopf();
      if (w) w.click();
    } else {
      const teil =
        tools.find(b => b.classList.contains("nbart") && b.getAttribute("aria-pressed") === "true") ||
        tools.find(b => b.classList.contains("nbart"));
      if (teil) teil.click();
    }
    if (step !== 1) zeigeStufe(1);
    werkzeugZeigen();
  }
  function werkzeugZeigen() {
    const w = wegKnopf(),
      weg = !!w && w.getAttribute("aria-pressed") === "true";
    if (w) w.classList.add("nbweg");
    bar.querySelector('[data-t="weg"]').setAttribute("aria-pressed", weg ? "true" : "false");
    bar.querySelector('[data-t="tipp"]').setAttribute("aria-pressed", weg ? "false" : "true");
    bar.querySelectorAll(".fbtool").forEach(b => (b.hidden = !w));
    wrap.classList.toggle("radieren", weg);
  }
  bar.querySelectorAll(".fbtool").forEach(b => (b.onclick = () => werkzeug(b.dataset.t)));

  /* ---------- Rückgängig: jeder Schritt im Baukasten ---------- */
  function merken() {
    const now = JSON.stringify(api.getData());
    if (now === last) return;
    undo.push(last);
    if (undo.length > 80) undo.shift();
    redo.length = 0;
    last = now;
    geprueft = null;
    fehlt();
  }
  const spaeter = () => setTimeout(() => (merken(), werkzeugZeigen()), 0);
  [sec, wrap].forEach(e => {
    e.addEventListener("click", spaeter);
    e.addEventListener("change", spaeter);
    e.addEventListener("input", spaeter);
  });
  function zurueck(von, nach) {
    if (!von.length) return;
    nach.push(JSON.stringify(api.getData()));
    last = von.pop();
    api.setData(JSON.parse(last));
    geprueft = null;
    fehlt();
    werkzeugZeigen();
  }
  bar.querySelector('[data-a="undo"]').onclick = () => zurueck(undo, redo);
  bar.querySelector('[data-a="redo"]').onclick = () => zurueck(redo, undo);

  /* ---------- Was fehlt noch? ---------- */
  function fehlt() {
    const d = api.getData(),
      teile = d.form === "strecke" ? (d.abschnitte || []).length > 2 : (d.kacheln || []).length > 0,
      orte = (o.orte ? o.orte(d) : []).length,
      n = fz().length,
      [eins, viele] = o.fz;
    const ok = (b, t) => `<span class="${b ? "ok" : "no"}">${b ? "☑" : "☐"} ${t}</span>`;
    bar.querySelector(".fbfehlt").innerHTML =
      `<b>Was fehlt noch?</b> ` +
      ok(teile, STUFEN[o.welt][0].replace(/ legen$/, "")) +
      ok(orte >= 2, `${Math.min(orte, 2)} Orte`) +
      ok(n >= 1, n === 1 ? `1 ${eins}` : `${n} ${viele}`) +
      ok(geprueft === true, geprueft === false ? "nicht lösbar" : "geprüft");
    bar.querySelector('[data-a="undo"]').disabled = !undo.length;
    bar.querySelector('[data-a="redo"]').disabled = !redo.length;
  }

  /* ✓ lösbar? – rechnet die Wunschzeiten (der Löser sucht eine Fahrt, in der alle ankommen) */
  bar.querySelector('[data-a="pruef"]').onclick = () => {
    const z = sec.querySelector("#nbzeit");
    if (!z) return;
    z.click();
    const msg = $("msg"),
      t0 = Date.now();
    const warte = () => {
      const t = msg.textContent || "",
        ok = /^Wunschzeiten/.test(t);
      if (!ok && !msg.classList.contains("bad") && Date.now() - t0 < 20000) return setTimeout(warte, 200);
      merken(); /* die Wunschzeiten sind ein Bauschritt (rückgängig machbar) */
      geprueft = ok;
      fehlt();
    };
    setTimeout(warte, 150);
  };
  bar.querySelector('[data-a="fertig"]').onclick = () => sec.querySelector("#nbsave") && sec.querySelector("#nbsave").click();

  /* ▶ Ausprobieren: Karte zeigt das Spiel; «✎ Bauen» oben führt zurück zum Bauen */
  const test = sec.querySelector("#nbtest");
  if (test)
    test.addEventListener("click", () =>
      setTimeout(() => {
        if (!$("msg").classList.contains("bad")) setTest(true);
      }, 120)
    );
  function setTest(an) {
    testen = an;
    document.body.classList.toggle("formbau-test", an);
    druecken(!an);
    if (an) $("mapwrap").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  /* die Kopfzeile wird beim Laden neu gebaut: Klick auf «✎ Bauen» darum am Dokument abfangen */
  const bauKlick = e => {
    if (!testen || !e.target.closest || !e.target.closest("#bauBtn")) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    setTest(false);
  };
  document.addEventListener("click", bauKlick, true);

  /* Schliessen (Baukasten weg): Karte wieder zum Spielen */
  const mo = new MutationObserver(() => {
    if (slot.contains(sec)) return;
    mo.disconnect();
    wrap.remove();
    document.body.classList.remove("formbau", "formbau-test");
    document.removeEventListener("click", bauKlick, true);
    druecken(false);
  });
  mo.observe(slot, { childList: true, subtree: true });

  zeigeStufe(1);
  werkzeugZeigen();
  say(
    o.form === "strecke"
      ? "Bauen: Unten Abschnitte dazunehmen – die Strecke wächst auf der Karte. Dann Stufe 2 und 3, zum Schluss «Fertig»."
      : "Bauen: Unten ein Teil wählen und auf die Karte tippen. Nochmals tippen dreht es. Mit 🧽 Radierer wegnehmen, ↶ macht rückgängig.",
    ""
  );
  $("mapbox").scrollIntoView({ block: "start" });
  return { zeigeStufe, fehlt };
}

function huelleStyle() {
  if (document.getElementById("fbhstyle")) return;
  const s = document.createElement("style");
  s.id = "fbhstyle";
  s.textContent = `
  body.formbau:not(.formbau-test) #map{display:none}
  body.formbau.formbau-test .fbkarte{display:none}
  body.formbau:not(.formbau-test) #undo, body.formbau:not(.formbau-test) #restart, body.formbau:not(.formbau-test) #extra,
  body.formbau:not(.formbau-test) #zoomIn, body.formbau:not(.formbau-test) #zoomOut, .fbau #nbtools .nbweg{display:none}
  body.formbau:not(.formbau-test) #people, body.formbau:not(.formbau-test) #dock, body.formbau:not(.formbau-test) .bregeln, body.formbau:not(.formbau-test) .kregeln{display:none}
  .fbkarte{overflow:auto;background:#fff;border-radius:8px}
  .fbkarte #nbsvg{display:block;width:100%;height:auto;cursor:crosshair;touch-action:manipulation}
  .fbkarte.radieren #nbsvg{cursor:cell}
  .fbstufen{position:sticky;top:0;z-index:5;background:#fff;padding:6px 0 4px;border-bottom:1px solid #eee;margin-bottom:6px}
  .fbstufen .bausteps{display:flex;gap:6px;flex-wrap:wrap}
  .fbstufen .bausteps [aria-selected=true]{background:#ffd23a;font-weight:700}
  .fbstufen .fbwz{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px}
  .fbstufen .fbwz .sp{flex:1}
  .fbstufen .fbtool{border-style:dashed}
  .fbstufen .fbtool[aria-pressed=true]{background:#ffd23a;border-style:solid}
  .fbstufen .fbfehlt{margin:6px 0 0}
  .fbstufen .fbfehlt span{margin-left:10px;white-space:nowrap}
  .fbstufen .fbfehlt .ok{color:#1d7a35}
  .fbau[data-step="1"] [data-st]:not([data-st~="1"]),
  .fbau[data-step="2"] [data-st]:not([data-st~="2"]),
  .fbau[data-step="3"] [data-st]:not([data-st~="3"]){display:none!important}`;
  document.head.appendChild(s);
}
