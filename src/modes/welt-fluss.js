/* «Im Fluss» (Test in Hafenbach, 25.12.2026): Bedienung und Zeichnung. Regeln: src/engine/fluss.js.
   X = Zugang zum Spielzustand von modes/welt.js. Alles, was jemand tut, geht durch tun(a): Mitspielende schicken es an die Spielleitung,
   sie führt es in ausfuehren() aus und verteilt den neuen Stand (net.js, Nachricht «fluss»). */
import * as E from "../engine/welt.js";
import * as FL from "../engine/fluss.js";
import { el, h, esc, pcol, pvar } from "./welt-hilfen.js";
import { uiAudio, sound as SND } from "../ui.js";

const SPEICHER = "av-hafenbach-stadt",
  FUNK = "📡 ";
const zeichen = t => t.replace(/\./g, "·").replace(/-/g, "−");

/* Morse als Ton: kurz 1, lang 3, Pause zwischen Buchstaben 3 Einheiten. Gibt die Dauer in ms */
const EINHEIT = 130;
function ton(ms, start = 0) {
  const a = uiAudio();
  if (!a || !SND.on) return;
  const o = a.createOscillator(),
    g = a.createGain(),
    t = a.currentTime + start / 1000;
  o.frequency.value = 620;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.12, t + 0.01);
  g.gain.setValueAtTime(0.12, t + ms / 1000 - 0.01);
  g.gain.linearRampToValueAtTime(0, t + ms / 1000);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + ms / 1000 + 0.02);
}
function takte(code) {
  const out = [];
  let t = 0;
  for (const c of code) {
    if (c === " ") {
      t += 2 * EINHEIT;
      continue;
    }
    const d = c === "." ? EINHEIT : 3 * EINHEIT;
    out.push([t, d]);
    t += d + EINHEIT;
  }
  out.dauer = t;
  return out;
}

export function fluss(X) {
  const $ = id => document.getElementById(id);
  let F = null,
    basis = "" /* Leveltext ohne die eigenen Bauten */,
    naechst = 0,
    folge = false /* Karte folgt dem gewählten Fahrzeug */,
    folgtVon = 0,
    baue = null,
    lampen = [] /* Morse-Licht über Fahrzeugen: {i, t0, takte} */,
    letzteSos = 0,
    sig = "";
  const an = () => !!F,
    imFluss = () => !!F && F.modus === "fluss",
    chef = () => X.NET.mode !== "player";

  /* ---------- Laden, Speichern, Mehrspieler ---------- */
  function stadtLesen() {
    try {
      const q = JSON.parse(localStorage.getItem(SPEICHER) || "null");
      if (q && Array.isArray(q.bau)) return q;
    } catch (e) {
      /* kein Speicher */
    }
    return null;
  }
  function stadtMerken() {
    if (!F || !chef()) return;
    try {
      localStorage.setItem(SPEICHER, JSON.stringify({ bau: F.bau, steine: F.steine, rekord: F.rekord }));
    } catch (e) {
      /* kein Speicher */
    }
  }
  /* Leveltext mit der eigenen Stadt (vor dem Einlesen) */
  function text(t) {
    if (!/^fluss:\s*ja/im.test(t)) return t;
    basis = t;
    const q = stadtLesen(),
      neu = q ? FL.bauText(t, q.bau) : t;
    return E.parseWorld(neu).errors.length ? t : neu;
  }
  function start(kopieren) {
    sig = "";
    folge = innerWidth < 641; /* Handy: Die Karte ist grösser als der Bildschirm */
    baue = null;
    document.body.classList.toggle("imfluss", !!X.Wd.fluss);
    if (!X.Wd.fluss) {
      if (F)
        ["go", "goMap"].forEach(id => {
          if ($(id)) {
            $(id).textContent = "Los!";
            $(id).classList.remove("halt");
          }
        });
      F = null;
      document.body.classList.remove("funkstille", "flereignis");
      if ($("flkarte")) $("flkarte").remove();
      kasten().hidden = true;
      return;
    }
    if (!kopieren) {
      const q = stadtLesen(),
        passt = q && X.text === FL.bauText(basis, q.bau) ? q : null;
      F = FL.neuerStand(X.Wd, (Math.random() * 4294967296) >>> 0, passt ? passt.bau : []);
      if (passt) {
        F.steine = passt.steine || 0;
        F.rekord = passt.rekord || 0;
      }
      X.S = FL.aufstellen(X.Wd, X.S, F);
    }
    X.Wd.gleich = imFluss();
    kasten().hidden = false;
  }
  const paket = () => ({ F, V: FL.wegListe(X.Wd) });
  const snap = () => (F ? { fluss: JSON.stringify(paket()) } : {});
  function setzen(p) {
    if (!p) return;
    const q = typeof p === "string" ? JSON.parse(p) : JSON.parse(JSON.stringify(p));
    F = q.F;
    FL.wegeSetzen(X.Wd, q.V);
    FL.wetter(X.Wd, F);
    X.Wd.gleich = imFluss();
    document.body.classList.add("imfluss");
    kasten().hidden = false;
  }

  /* ---------- Was man tun kann ---------- */
  const eigenes = i => X.NET.canCtl(i);
  function tun(a) {
    uiAudio();
    if (X.NET.fluss(a)) {
      /* Mitspielende: eigenes Tempo sofort zeigen, die Spielleitung bestätigt */
      if (a.t === "w" && F) {
        F.fz[a.i].w = a.v;
        X.update();
      }
      return;
    }
    if (!X.NET.gestartet) return X.say("Zuerst oben «Spiel starten» drücken.", "bad");
    ausfuehren(a, { wer: null, fz: () => true, rolle: () => true });
  }
  /* Auf der Karte oder an den Anlagen etwas ändern, während die Runde läuft, ist erlaubt: Es gilt ab der nächsten Runde. */
  function ausfuehren(a, von) {
    if (!F || !a) return;
    const W = X.Wd,
      i = a.i,
      meins = i == null || (W.vehicles[i] && von.fz(i));
    if (!meins) return;
    const nehme = r => {
      if (r.error) return X.say(r.error, "bad");
      X.S = r.S;
      melden(r.msgs || []);
    };
    /* Aufträge und Karten ändern Wege. Läuft gerade eine Runde, kommen sie gleich danach dran */
    if (X.anim && ["nimm", "ab", "zurueck", "weiter", "raten", "bauen", "modus", "ziehen"].includes(a.t)) {
      warten.push([a, von]);
      return;
    }
    if (a.t === "halt") {
      if (!F.lauf) return;
      F.lauf = false;
      F.halt = { wer: von.wer, ids: [] };
      F.serie = 0;
      X.say(`${von.wer ? von.wer + " ruft" : "Ihr ruft"} «Halt!». Sprecht euch ab, dann «Weiter».`, "warn");
    } else if (a.t === "los") {
      if (F.karte) return;
      F.lauf = true;
      F.halt = null;
      X.haltWeg();
      naechst = 0;
      X.say("");
    } else if (a.t === "tempo") F.tempo = Math.max(0, Math.min(FL.TEMPI.length - 1, F.tempo + a.d));
    else if (a.t === "modus") {
      F.modus = F.modus === "fluss" ? "runde" : "fluss";
      F.lauf = false;
      F.halt = null;
      W.gleich = imFluss();
      X.plan = X.S.map((s, k) => (imFluss() ? X.plan[k] : F.fz[k].w));
      X.say(
        imFluss()
          ? "Fahren lassen: Die Uhr läuft von selbst, sobald ihr «Fahren lassen» drückt."
          : "Runde für Runde: Alle stellen das Tempo ein, dann «Los!».",
        "good"
      );
    } else if (a.t === "w") {
      const v = W.vehicles[i];
      F.fz[i].w = Math.max(-(v.t.rv || 0), Math.min(v.t.max, a.v));
    } else if (a.t === "ln") F.fz[i].ln = a.v;
    else if (a.t === "nimm") nehme(FL.nimm(W, X.S, F, i, a.id, X.round));
    else if (a.t === "ab") {
      const j = FL.jobVon(F, i);
      if (!j || !FL.darfAbgeben(X.S, F, i)) return;
      j.wer = null;
      F.fz[i].job = null;
      X.S = FL.stelle(W, X.S, F, i, W.vehicles[i].netz ? F.fz[i].von : W.vehicles[i].from, F.fz[i].seite);
      F.fz[i].nach = null;
      W.vehicles[i].deadline = null;
    } else if (a.t === "zurueck") {
      const r = FL.abschleppen(W, X.S, F, i, X.round);
      F.serie = 0;
      nehme(r);
      if (!r.error) X.say(`${W.vehicles[i].person} wurde abgeschleppt und steht wieder in ${W.vehicles[i].from}.`, "good");
    } else if (a.t === "anl") {
      if (!von.rolle(a.rolle)) return;
      anlage(a.rolle, a.key);
    } else if (a.t === "weiter") {
      const r = FL.karteWeiter(W, X.S, F, X.round);
      X.S = r.S;
      melden(r.msgs);
      F.lauf = imFluss();
      F.halt = null;
      naechst = 0;
    } else if (a.t === "ziehen") {
      if (!FL.ziehen(W, X.S, F, a.art))
        X.say(
          F.ev
            ? "Es läuft schon eine Überraschung."
            : a.art
              ? `${FL.KARTEN[a.art].icon} ${FL.KARTEN[a.art].name} ist vorgemerkt und kommt, sobald ein Schiff ${a.art === "gesunken" ? "mit Ladung " : ""}unterwegs ist.`
              : "Gerade passt keine Karte.",
          a.art && !F.ev ? "good" : "bad"
        );
    } else if (a.t === "ueber") F.ueber = !F.ueber;
    else if (a.t === "funk") F.funk = !F.funk;
    else if (a.t === "raten") {
      const r = FL.raten(W, X.S, F, a.ort, X.round);
      X.S = r.S;
      melden(r.msgs);
    } else if (a.t === "bauen") bauen(a.art, a.x, a.y);
    stadtMerken();
    X.update();
  }
  const warten = [];
  /* Weiche, Schleuse, Tower: auch während der Fahrt, aber nur, wenn es am Anfang und am Ende dieser Runde erlaubt ist */
  function anlage(rolle, key) {
    if (X.anim && X.anim.sp) {
      const S1 = X.S.map((s, k) => ({ ...s, s: s.s + (X.anim.sp[k] || 0) })),
        k = E.anlagenKnoepfe(X.Wd, S1, rolle).find(q => q.key === key);
      if (k && !k.ok && !k.an) return X.say(k.why || "Das geht jetzt nicht.", "bad");
    }
    X.anlage(rolle, key);
  }
  function bauen(art, x, y) {
    const T = FL.BAUTEILE[art],
      p = T && FL.bauPlatz(X.Wd, F, art, x, y);
    if (!p)
      return X.say(
        T && T.ort ? "Hier geht das nicht: Es braucht eine leere Kachel neben einer geraden Strasse." : "Hier geht das nicht.",
        "bad"
      );
    if (F.steine < T.kosten) return X.say(`Dafür braucht ihr ${T.kosten} Bausteine 🧱.`, "bad");
    const bau = F.bau.concat([{ x, y, art, an: p.an }]),
      t = FL.bauText(basis, bau),
      W = E.parseWorld(t);
    if (W.errors.length) return X.say("Hier geht das nicht.", "bad");
    F.bau = bau;
    F.steine -= T.kosten;
    const V = FL.wegListe(X.Wd),
      lotse = X.Wd.lotse;
    X.neueWelt(W, t);
    W.lotse = lotse;
    FL.wegeSetzen(W, V);
    FL.wetter(W, F);
    W.gleich = imFluss();
    if (T.ort) F.stapel = []; /* neu mischen: jetzt kommen auch Aufträge für den neuen Ort */
    X.karteNeu();
    X.fanfare();
    X.say(`${T.icon} ${T.name} gebaut!${T.ort ? " Bald kommen Aufträge dafür." : ""}`, "good");
  }
  function melden(msgs) {
    if (!msgs.length) return;
    const jetzt = performance.now();
    msgs.forEach(m => {
      if (m.i != null && !X.S[m.i].gone && ["laden", "etappe", "fertig"].includes(m.kind)) {
        const v = X.Wd.vehicles[m.i],
          B = E.bodyAt(v, X.S[m.i].s, 0);
        X.fx.push(
          m.kind === "laden"
            ? { type: "text", t: "geladen ✓", x: B.cx, y: B.cy - 22, c: pcol(v.pi), t0: jetzt, life: 1600 }
            : { type: "stars", x: B.cx, y: B.cy, c: pcol(v.pi), t0: jetzt, life: 1400 }
        );
      }
    });
    if (msgs.some(m => m.kind === "fertig" || m.kind === "gut")) X.fanfare();
    else if (msgs.some(m => m.kind === "etappe" || m.kind === "laden")) X.ding();
    X.say(msgs.map(m => m.t).join(" "), msgs.some(m => ["schade", "sinkt", "warte"].includes(m.kind)) ? "warn" : "good");
  }

  /* ---------- Die Uhr ---------- */
  /* In jedem Bild: Ist die Runde fertig, beginnt gleich die nächste */
  function takt(now) {
    if (!F || X.anim || !chef()) return;
    while (warten.length && !X.anim) ausfuehren(...warten.shift());
    if (!imFluss() || !F.lauf || F.karte || !X.NET.gestartet || now < naechst) return;
    const b = FL.bremsen(X.Wd, X.S, F, X.round);
    if (b.halt) {
      F.lauf = false;
      F.halt = { ids: b.halt.ids };
      F.serie = 0;
      if (F.ev && F.ev.art === "sturm") F.ev.knapp = true;
      X.haltZeigen(b.halt.ids);
      X.say(`✋ ${b.halt.text} Sprecht euch ab: Wer wartet mit 0 km/h, wer fährt zurück? Dann «Weiter».`, "bad");
      X.update();
      return;
    }
    if (FL.ruhig(X.Wd, X.S, F, b.sp)) {
      naechst = now + 400;
      return;
    }
    F.wart = b.wart;
    X.NET.zug(b.sp, b.lp);
    X.fahre(b.sp, b.lp);
  }
  /* Dauer einer Runde in ms. Mitspielende etwas kürzer, damit sie nie zurückfallen */
  const dauer = () => FL.TEMPI[F.tempo] * 1000 * (chef() ? 1 : 0.94);
  /* nach jeder Runde (nur Spielleitung oder allein) */
  function nach(msgs) {
    if (imFluss()) {
      F.serie++;
      F.rekord = Math.max(F.rekord, F.serie);
    }
    const r = FL.nachRunde(X.Wd, X.S, F, X.round);
    X.S = r.S;
    naechst = X.NET.mode === "host" ? performance.now() + 90 : 0;
    melden(r.msgs);
    if (!r.msgs.length && !imFluss()) X.say(msgs || "");
    /* «Halt!» kam während der Runde: Der Aufruf bleibt stehen, auch wenn gerade jemand ankommt */
    if (!F.lauf && F.halt && imFluss())
      X.say(
        [`${F.halt.wer ? F.halt.wer + " ruft" : "Ihr ruft"} «Halt!». Sprecht euch ab, dann «Weiter».`, ...r.msgs.map(m => m.t)].join(" "),
        "warn"
      );
    if (F.karte) {
      F.lauf = false;
      X.honk();
    }
    stadtMerken();
  }

  /* ---------- Bedienfeld ---------- */
  function kasten() {
    let k = $("flussbox");
    if (!k) {
      k = h("div", { class: "flussbox box", id: "flussbox" });
      k.innerHTML = `<div class="flreihe"><div class="flkopf" id="flkopf"></div><button type="button" class="small flmehr" id="flmehr" aria-expanded="false" aria-label="Mehr Knöpfe">⋯</button><div class="flwerk" id="flwerk"></div></div><div class="flev" id="flev" hidden></div><div class="flanl" id="flhalt" hidden></div><div class="flanl" id="flanl" aria-label="Weichen, Schleuse, Tower"></div><div class="flbrett" id="flbrett" aria-label="Auftragsbrett"></div><div class="flbau" id="flbau" hidden></div>`;
      $("mapbox").insertAdjacentElement("beforebegin", k);
      k.addEventListener("click", klick);
      /* Handy: seltene Knöpfe hinter ⋯, damit die Karte weiter oben ist */
      $("flmehr").onclick = () => $("flmehr").setAttribute("aria-expanded", String(k.classList.toggle("mehr")));
    }
    return k;
  }
  function klick(e) {
    const b = e.target.closest("[data-a]");
    if (!b || !F) return;
    const a = b.dataset.a;
    if (a === "go") tun({ t: F.lauf ? "halt" : "los" });
    else if (a === "langsam") tun({ t: "tempo", d: -1 });
    else if (a === "schnell") tun({ t: "tempo", d: 1 });
    else if (a === "nimm") {
      tun({ t: "nimm", i: +b.dataset.i, id: +b.dataset.id });
      X.waehle(+b.dataset.i);
    } else if (a === "raten") tun({ t: "raten", ort: b.dataset.ort });
    else if (a === "anl") tun({ t: "anl", rolle: b.dataset.rolle, key: b.dataset.key });
    else if (a === "folgen") folgen(!folge);
    else if (a === "zurueck") tun({ t: "zurueck", i: +b.dataset.i });
    else if (a === "stopp") tun({ t: "w", i: +b.dataset.i, v: 0 });
    else if (a === "sos") sos(true);
    else if (a === "morse") morseBox();
    else if (a === "baue") {
      baue = baue == null ? "" : null;
      zeige(true);
      X.dirty();
    } else if (a === "teil") {
      baue = b.dataset.art;
      zeige(true);
      X.dirty();
    } else if (a === "ziehen") ziehBox();
    else tun({ t: a });
  }
  function setHtml(id, html) {
    const e = $(id);
    if (e && e.dataset.h !== html) {
      e.dataset.h = html;
      e.innerHTML = html;
    }
  }
  function zeige() {
    if (!F) return;
    kasten();
    const laeuft = F.lauf;
    setHtml(
      "flkopf",
      (imFluss()
        ? `<button type="button" class="flgo${laeuft ? " halt" : ""}" data-a="go">${laeuft ? "✋ Halt!" : F.halt ? "▶ Weiter" : "▶ Fahren lassen"}</button>
      <span class="fltempo"><button type="button" class="small" data-a="langsam" aria-label="Uhr langsamer"${F.tempo <= 0 ? " disabled" : ""}>🐢</button><span>1 Min. = ${String(FL.TEMPI[F.tempo]).replace(".", ",")} s</span><button type="button" class="small" data-a="schnell" aria-label="Uhr schneller"${F.tempo >= FL.TEMPI.length - 1 ? " disabled" : ""}>🐇</button></span>
      <span class="flserie" title="So lange fahrt ihr schon ohne Halt">🟢 <b>${F.serie}</b> <span class="lang">Min. ohne Halt</span> <small>Rekord ${F.rekord}</small></span>`
        : `<span class="flserie">Runde für Runde</span>`) +
        `<span class="flsteine" title="Bausteine für eure Stadt">🧱 <b>${F.steine}</b></span><span class="flfertig">✅ <b>${F.fertig}</b> <span class="lang">Aufträge</span></span>`
    );
    /* laufendes Ereignis */
    const ev = F.ev;
    $("flev").hidden = !ev;
    if (ev) {
      const K = FL.KARTEN[ev.art],
        rest = ev.bis - X.round;
      let extra = "";
      if (ev.art === "bermuda")
        extra = `<button type="button" class="small" data-a="sos">🔊 Nochmals hören</button> Wo taucht es auf? ${X.Wd.netzorte
          .filter(o => o.art === "schiff")
          .map(
            o =>
              `<button type="button" class="small" data-a="raten" data-ort="${esc(o.name)}"${ev.falsch.includes(o.name) ? " disabled" : ""}>${esc(o.name)}</button>`
          )
          .join(" ")} <button type="button" class="small" data-a="morse">Morsetafel</button>`;
      if (ev.art === "gesunken") extra = "Ein Lastwagen oder das Auto holt die Ladung in der Werft und bringt sie in den Hafen.";
      if (ev.art === "sturm") extra = "Tower: Lasst die Flugzeuge einzeln landen.";
      if (ev.art === "tsunami") extra = "Alle Schiffe in den Hafen oder aus der Karte hinaus! Schleuse bedienen!";
      setHtml("flev", `<b>${K.icon} ${K.name}</b> <span>noch ${rest} Min.</span> <span>${extra}</span>`);
    }
    /* Halt vor einem Zusammenstoss: wer wartet, wer lässt sich abschleppen? Gleich hier, ohne Suchen */
    const beide = (!F.lauf && F.halt && F.halt.ids) || [];
    $("flhalt").hidden = !beide.length;
    setHtml(
      "flhalt",
      beide
        .map(i => {
          const v = X.Wd.vehicles[i],
            aus = eigenes(i) ? "" : " disabled";
          return `<span class="flwer" style="--pc:var(${pvar(v.pi)})">${esc(v.person)}</span><button type="button" class="small${F.fz[i].w === 0 ? " on" : ""}" data-a="stopp" data-i="${i}"${aus}>✋ wartet</button><button type="button" class="small" data-a="zurueck" data-i="${i}"${aus}>🛟 abschleppen</button>`;
        })
        .join("")
    );
    /* Weichen, Schleuse, Tower: eine Reihe Knöpfe direkt über dem Brett */
    setHtml(
      "flanl",
      E.anlagenRollen(X.Wd)
        .filter(q => X.NET.canRolle(q.key))
        .flatMap(q =>
          E.anlagenKnoepfe(X.Wd, X.S, q.key).map(
            k =>
              `<button type="button" class="small${k.an ? " on" : ""}" data-a="anl" data-rolle="${esc(q.key)}" data-key="${esc(k.key)}"${k.ok ? "" : " disabled"} title="${esc(k.why || "")}">${esc(k.text)}</button>`
          )
        )
        .join("")
    );
    /* Auftragsbrett */
    setHtml(
      "flbrett",
      `<b class="hand flt">Auftragsbrett</b>` +
        F.jobs
          .map(j => {
            const e = FL.etappe(j),
              kette = j.etappen
                .map(
                  (q, k) =>
                    `<span class="fle${k < j.k ? " ok" : k === j.k ? " jetzt" : ""}">${k < j.k ? "✓ " : ""}${esc(FL.artText(q.art))}: ${esc(q.von)} → ${esc(q.nach)}</span>`
                )
                .join("");
            let unten;
            if (j.wer != null) {
              const v = X.Wd.vehicles[j.wer];
              unten = `<span class="flwer" style="--pc:var(${pvar(v.pi)})">${esc(v.person)} ${j.geladen ? "bringt es" : "holt es"}</span>`;
            } else {
              const wer = X.Wd.vehicles.map((v, i) => i).filter(i => FL.passt(X.Wd, i, e));
              unten = wer
                .map(i => {
                  const v = X.Wd.vehicles[i],
                    f = FL.frei(F, i);
                  return `<button type="button" class="small flnimm" data-a="nimm" data-i="${i}" data-id="${j.id}" style="--pc:var(${pvar(v.pi)})"${f && eigenes(i) ? "" : " disabled"} title="${f ? (eigenes(i) ? "Diesen Auftrag nehmen" : "Fährt jemand anderes") : "Noch unterwegs"}">${esc(v.person.replace(/^(Lokführerin|Lokführer|Kapitänin|Kapitän|Pilotin|Pilot) /, ""))} nimmt</button>`;
                })
                .join("");
            }
            return `<div class="flj${j.wer != null ? " weg" : ""}" title="${esc(j.text)}"><div class="fljk"><span class="fli">${j.icon}</span><b>${esc(j.name)}</b>${j.bis != null ? `<span class="flb${j.bis - X.Wd.start - X.round < 5 ? " late" : ""}">bis ${E.fmtTime(j.bis)}</span>` : ""}</div><div class="flk">${kette}</div><div class="flw">${unten}</div></div>`;
          })
          .join("")
    );
    setHtml(
      "flwerk",
      `<button type="button" class="small${baue != null ? " on" : ""}" data-a="baue">🏗 Stadt bauen</button><button type="button" class="small${folge ? " on" : ""}" data-a="folgen" aria-pressed="${folge}">🎥 Karte folgt</button><button type="button" class="small" data-a="morse">📡 Morsen</button><button type="button" class="small${F.funk ? " on" : ""}" data-a="funk" aria-pressed="${F.funk}">🤐 Funkstille${F.funk ? " an" : ""}</button><button type="button" class="small${F.ueber ? " on" : ""}" data-a="ueber" aria-pressed="${F.ueber}">🃏 Überraschungen: ${F.ueber ? "an" : "aus"}</button><button type="button" class="small" data-a="ziehen">Karte ziehen</button><button type="button" class="small" data-a="modus">${imFluss() ? "⏱ Runde für Runde" : "▶ Fahren lassen"}</button>`
    );
    $("flbau").hidden = baue == null;
    if (baue != null)
      setHtml(
        "flbau",
        Object.entries(FL.BAUTEILE)
          .map(([k, T]) => {
            const schon = T.ort && F.bau.some(b => b.art === k);
            return `<button type="button" class="small${baue === k ? " on" : ""}" data-a="teil" data-art="${k}"${schon || F.steine < T.kosten ? " disabled" : ""}>${T.icon} ${T.name} <small>${schon ? "gebaut" : T.kosten + " 🧱"}</small></button>`;
          })
          .join("") +
          `<span class="flhint">${baue ? "Tippe auf der Karte auf ein grünes Feld." : F.steine ? "Wähle ein Bauteil." : "Für fertige Aufträge und bestandene Überraschungen bekommt ihr Bausteine."}</span>`
      );
    karteBox();
    document.body.classList.toggle("funkstille", !!F.funk);
    document.body.classList.toggle("flereignis", !!ev); /* Grossbild misst dann neu */
    /* Tonzeichen vom verschwundenen Schiff: einmal von selbst */
    if (ev && ev.art === "bermuda") sos(false);
  }
  /* Grosse Karte in der Mitte: alle lesen, dann weiter */
  function karteBox() {
    let d = $("flkarte");
    if (!F.karte) {
      if (d) d.remove();
      return;
    }
    if (d && d.dataset.k === F.karte) return;
    if (d) d.remove();
    const K = FL.KARTEN[F.karte];
    d = h("div", { class: "flkarte", id: "flkarte", role: "dialog", "aria-label": "Überraschungskarte " + K.name });
    d.dataset.k = F.karte;
    d.innerHTML = `<div class="flkblatt"><span class="flkicon">${K.icon}</span><h2 class="hand">${K.name}</h2><p>${K.text}</p><p class="flkziel">${K.ziel}</p><button type="button" class="go">Alle bereit? Weiter ▶</button></div>`;
    document.body.appendChild(d);
    d.querySelector("button").onclick = () => tun({ t: "weiter" });
    d.querySelector("button").focus({ preventScroll: true });
  }
  function ziehBox() {
    const alt = $("flzieh");
    if (alt) return alt.remove();
    const d = h("div", { class: "chatbox box flpop", id: "flzieh" });
    d.innerHTML =
      `<b class="hand">Welche Karte?</b><div class="cbq"><button type="button" class="small" data-k="">🎲 Irgendeine</button>` +
      Object.entries(FL.KARTEN)
        .map(([k, K]) => `<button type="button" class="small" data-k="${k}">${K.icon} ${K.name}</button>`)
        .join("") +
      `<button type="button" class="small" data-k="x" aria-label="Schliessen">✕</button></div>`;
    document.body.appendChild(d);
    d.onclick = e => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.k !== "x") tun({ t: "ziehen", art: b.dataset.k || undefined });
      d.remove();
    };
  }

  /* ---------- Morsen ---------- */
  /* Das verschwundene Schiff sendet seinen Buchstaben */
  function sos(immer) {
    const ev = F && F.ev;
    if (!ev || ev.art !== "bermuda") return;
    if (!immer && letzteSos === ev.von) return;
    letzteSos = ev.von;
    const c = FL.MORSE[ev.wo[0].toUpperCase()],
      code = c + "  " + c;
    spiele(code);
    lampen = lampen.filter(l => l.i !== "sos").concat([{ i: "sos", t0: performance.now(), takte: takte(code) }]);
    X.dirty();
  }
  const spiele = code => takte(code).forEach(([t, d]) => ton(d, t));
  /* Morse von jemandem: Ton und Licht am Fahrzeug, Punkte und Striche in der Sprechblase */
  function funkAn(i, t) {
    if (!String(t).startsWith(FUNK)) return false;
    const code = t.slice(FUNK.length).replace(/·/g, ".").replace(/−/g, "-");
    lampen = lampen.filter(l => l.i !== i).concat([{ i, t0: performance.now(), takte: takte(code) }]);
    spiele(code);
    X.dirty();
    return true;
  }
  function morseBox() {
    const alt = $("flmorse");
    if (alt) return alt.remove();
    const eigene = X.Wd.vehicles.map((v, i) => i).filter(i => eigenes(i) && !X.S[i].gone);
    const d = h("div", { class: "chatbox box flpop flmorse", id: "flmorse" });
    d.innerHTML = `<div class="mkopf"><b class="hand">Morsen</b> <label>mit <select id="mwer">${eigene.map(i => `<option value="${i}"${i === X.gewaehlt() ? " selected" : ""}>${esc(X.Wd.vehicles[i].person)}</option>`).join("")}</select></label><button type="button" class="small" data-x aria-label="Schliessen">✕</button></div>
      <div class="mzeile"><button type="button" class="mtaste" id="mtaste">Hupe und Licht<small>kurz drücken = · &nbsp; lang drücken = −</small></button></div>
      <p class="mtext"><b id="mcode">&nbsp;</b><span id="mklar"></span></p>
      <div class="cbq"><button type="button" class="small" id="msende" disabled>📡 Senden</button><button type="button" class="small" id="mweg">Löschen</button></div>
      <details open><summary>Morsetafel</summary><div class="mtafel">${Object.entries(FL.MORSE)
        .map(([b, c]) => `<span><b>${b}</b> ${zeichen(c)}</span>`)
        .join("")}</div></details>`;
    document.body.appendChild(d);
    let code = "",
      ab = 0,
      pause = null;
    const zeigeCode = () => {
      $("mcode").textContent = code ? zeichen(code) : "\u00a0";
      const klar = code
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map(c => (Object.entries(FL.MORSE).find(q => q[1] === c) || ["?"])[0])
        .join("");
      $("mklar").textContent = klar ? `heisst: ${klar}` : "";
      $("msende").disabled = !code.trim() || !eigene.length;
    };
    const taste = $("mtaste");
    let osz = null;
    const runter = e => {
      e.preventDefault();
      if (ab) return;
      ab = performance.now();
      clearTimeout(pause);
      taste.classList.add("an");
      const a = uiAudio();
      if (a && SND.on) {
        osz = a.createOscillator();
        const g = a.createGain();
        g.gain.value = 0.1;
        osz.frequency.value = 620;
        osz.connect(g).connect(a.destination);
        osz.start();
      }
    };
    const hoch = () => {
      if (!ab) return;
      const lang = performance.now() - ab > 260;
      ab = 0;
      taste.classList.remove("an");
      if (osz) osz.stop();
      osz = null;
      if (code.replace(/ /g, "").length < 40) code += lang ? "-" : ".";
      zeigeCode();
      /* kurze Pause = neuer Buchstabe */
      pause = setTimeout(() => {
        if (!code.endsWith(" ")) code += " ";
        zeigeCode();
      }, 800);
    };
    taste.onpointerdown = runter;
    taste.onpointerup = taste.onpointercancel = taste.onpointerleave = hoch;
    taste.oncontextmenu = e => e.preventDefault();
    taste.onkeydown = e => (e.key === " " || e.key === "Enter") && !e.repeat && runter(e);
    taste.onkeyup = hoch;
    $("mweg").onclick = () => {
      code = "";
      zeigeCode();
    };
    $("msende").onclick = () => {
      const i = +$("mwer").value;
      X.sendChat(i, FUNK + zeichen(code.trim().replace(/\s+/g, " ")).slice(0, 56));
      code = "";
      zeigeCode();
    };
    d.querySelector("[data-x]").onclick = () => {
      clearTimeout(pause);
      d.remove();
    };
  }

  /* ---------- Karten der Fahrzeuge und Steuerleiste ---------- */
  function kartenUi() {
    if (!F) return;
    X.Wd.vehicles.forEach((v, i) => {
      const fz = F.fz[i],
        st = X.S[i],
        j = FL.jobVon(F, i),
        a = $("auf" + i),
        n = $("note" + i),
        rt = document.querySelector(`#card${i} .route > span`),
        due = $("due" + i),
        meins = eigenes(i);
      if (rt) rt.textContent = fz.nach ? `${v.from} → ${v.to}` : `steht in ${fz.ort || "…"}`;
      if (due) due.textContent = j && j.bis != null ? `bis ${E.fmtTime(j.bis)}` : "";
      if (a) {
        a.className = "aufgabe" + (j ? "" : " frei");
        const e = j && FL.etappe(j);
        a.innerHTML = j
          ? `<b>${j.icon} ${esc(j.name)}</b><span>${j.geladen ? `an Bord, nach ${esc(e.nach)}` : `holen: ${esc(e.von)}`} · bis ${E.fmtTime(j.bis)}</span>`
          : "<b>Frei</b><span>Nimm oben am Auftragsbrett einen Auftrag.</span>";
      }
      $("card" + i).classList.remove("weg");
      $("card" + i).classList.toggle("done", !j);
      let text = "";
      if (fz.weg) text = "Verschwunden! Hört auf die Morsezeichen.";
      else if (!fz.nach) text = fz.rand ? `Wartet ausserhalb der Karte in ${fz.ort}.` : `Steht in ${fz.ort} und ist nicht im Weg.`;
      else {
        const g = E.anlagenGrund(X.Wd, X.S, i),
          w = F.wart && F.wart[i];
        if (g) text = g;
        else if (w)
          text =
            {
              schranke: "Bremst: Die Schranke ist zu.",
              brücke: "Bremst: Die Klappbrücke ist offen.",
              vorne: "Fährt langsamer: Vorne ist jemand.",
              platz: "Wartet, bis die Strasse frei ist."
            }[w] || "Bremst: Vorne ist es gesperrt.";
        else if (!fz.w) text = st.lot ? "Stell mit + das Tempo ein, dann fährt es los." : "Steht. Mit + geht es weiter.";
        else text = `Wunschtempo ${Math.abs(fz.w) * 10} km/h${fz.w < 0 ? " rückwärts" : ""}. In Kurven bremst es von selbst.`;
      }
      if (n) n.textContent = text;
      /* Zusatzknöpfe: abgeben, abschleppen (die Steuerleiste unten spiegelt #lanes…) */
      const ln = document.querySelector(`#card${i} .lanes`);
      if (ln) {
        ln.id = "lanes" + i;
        const knopf = (id, t, sicht, fn) => {
          let b = $(id + i);
          if (!b) {
            b = h("button", { class: "small ovb", id: id + i, type: "button" });
            b.onclick = fn;
            ln.appendChild(b);
          }
          if (b.textContent !== t) b.textContent = t;
          b.hidden = !sicht;
          b.disabled = !meins;
        };
        knopf("abg", "↩ Auftrag zurückgeben", FL.darfAbgeben(X.S, F, i), () => tun({ t: "ab", i }));
        knopf("schl", "🛟 Abschleppen", !!fz.nach && !st.lot && !st.gone && !F.lauf, () => tun({ t: "zurueck", i }));
      }
      if (!imFluss()) return;
      const w = fz.w,
        zu = !meins || !fz.nach || st.gone;
      $("kmh" + i).textContent = w * 10;
      $("minus" + i).disabled = zu || w <= -(v.t.rv || 0);
      $("plus" + i).disabled = zu || w >= v.t.max;
      [...$("pips" + i).children].forEach((s, k) => (s.className = k < w ? "on" : ""));
      const ov = $("ov" + i);
      if (ov && !ov.hidden) {
        const links = (st.ln || 0) === 1;
        ov.disabled = zu || st.lot;
        const t = (links ? "↩ Zurück nach rechts" : "⇆ Überholen") + (fz.ln != null ? " ✓" : "");
        if (ov.textContent !== t) ov.textContent = t;
      }
    });
  }
  /* ▲▼ und Ziehen auf der Karte: Wunschtempo statt Plan für eine Runde. true = erledigt */
  function schritt(i, d) {
    if (!imFluss()) return false;
    const v = X.Wd.vehicles[i];
    wunsch(i, Math.max(-(v.t.rv || 0), Math.min(v.t.max, F.fz[i].w + d)));
    return true;
  }
  function wunsch(i, w) {
    if (!imFluss()) return false;
    if (F.fz[i].w !== w) tun({ t: "w", i, v: w });
    return true;
  }
  function ueberholen(i) {
    if (!imFluss()) return false;
    tun({ t: "ln", i, v: (X.S[i].ln || 0) === 1 ? 0 : 1 });
    return true;
  }
  /* Die grossen Knöpfe «Los!» (Leiste unten, Grossbild) werden zu «Halt!» und «Weiter» */
  function knoepfe() {
    if (!F) return;
    if (imFluss()) {
      const t = F.lauf ? "✋ Halt!" : F.halt ? "▶ Weiter" : "▶ Fahren";
      ["go", "goMap"].forEach(id => {
        const b = $(id);
        if (!b) return;
        b.textContent = t;
        b.disabled = !X.NET.gestartet || !!F.karte;
        b.classList.toggle("ready", !F.lauf);
        b.classList.toggle("halt", F.lauf);
      });
    } else
      ["go", "goMap"].forEach(id => {
        const b = $(id);
        if (!b) return;
        b.classList.remove("halt");
        if (/^[▶✋]/u.test(b.textContent)) b.textContent = X.NET.mode === "player" ? "Bereit?" : "Los!";
      });
    const u = $("undo");
    if (u) u.hidden = imFluss();
  }
  function go() {
    if (!imFluss()) return false;
    tun({ t: F.lauf ? "halt" : "los" });
    return true;
  }

  /* ---------- Karte: folgen, zeichnen ---------- */
  function folgen(an) {
    folge = an;
    folgtVon = performance.now();
    X.update();
  }
  /* sanft mitfahren; wer selbst schiebt oder scrollt, übernimmt wieder */
  function kamera(now, ss) {
    const i = X.gewaehlt();
    if (!folge || !F || !X.anim || X.S[i].gone) return;
    const w = $("mapwrap"),
      B = E.bodyAt(X.Wd.vehicles[i], ss[i], 0),
      z = X.zoom,
      zl = (B.cx - X.VB.x) * z - w.clientWidth / 2,
      zt = (B.cy - X.VB.y) * z - w.clientHeight / 2,
      f = 0.12;
    w.scrollLeft += Math.abs(zl - w.scrollLeft) < 2 ? 0 : Math.trunc((zl - w.scrollLeft) * f) || Math.sign(zl - w.scrollLeft);
    w.scrollTop += Math.abs(zt - w.scrollTop) < 2 ? 0 : Math.trunc((zt - w.scrollTop) * f) || Math.sign(zt - w.scrollTop);
  }
  const loslassen = () => {
    if (!folge || performance.now() - folgtVon < 300) return;
    folge = false;
    if (F) X.update();
  };
  function einrichten() {
    const w = $("mapwrap");
    w.addEventListener("wheel", loslassen, { passive: true });
    w.addEventListener("touchmove", loslassen, { passive: true });
    /* Bauen: leere Kachel antippen */
    $("map").addEventListener("click", e => {
      if (!F || !baue) return;
      const p = X.svgPt(e),
        x = Math.floor(p.x / E.TILE),
        y = Math.floor(p.y / E.TILE);
      const art = baue,
        T = FL.BAUTEILE[art];
      if (T.ort || F.steine - T.kosten < T.kosten) baue = "";
      tun({ t: "bauen", art, x, y });
    });
  }
  const emoji = (g, x, y, t, gr, o) => {
    el(
      "text",
      { x, y: y + gr * 0.35, "text-anchor": "middle", "font-size": gr, opacity: o == null ? 1 : o, "pointer-events": "none" },
      g
    ).textContent = t;
  };
  /* Fahrzeug, das frei am Rand steht: etwas zur Seite, damit die Strasse frei aussieht */
  function rand(i, B) {
    const v = X.Wd.vehicles[i];
    if (!F || !X.S[i].lot || X.anim?.sp?.[i]) return [0, 0];
    const q = v.key === "zug" ? 0 : v.netz ? (i % 2 ? 14 : -14) : v.W * 0.75;
    return [-B.ay * q, B.ax * q];
  }
  function zeichne(g, ss, now) {
    if (!F) return;
    const T = E.TILE,
      W = X.Wd;
    if (baue)
      for (let y = 0; y < W.rows; y++)
        for (let x = 0; x < W.cols; x++)
          if (FL.bauPlatz(W, F, baue, x, y))
            el(
              "rect",
              {
                x: x * T + 6,
                y: y * T + 6,
                width: T - 12,
                height: T - 12,
                rx: 12,
                fill: "#5fbf6a",
                "fill-opacity": 0.3,
                stroke: "#2c8549",
                "stroke-width": 2.5,
                "stroke-dasharray": "8 6",
                "pointer-events": "none"
              },
              g
            );
    /* gross, damit man die eigenen Bauten von weitem sieht */
    F.bau.forEach(b => {
      if (FL.BAUTEILE[b.art].ort) emoji(g, b.x * T + T / 2, b.y * T + T / 2, FL.BAUTEILE[b.art].icon, 44);
    });
    /* Ladung auf dem Fahrzeug, Ziel mit Fähnchen für das gewählte Fahrzeug */
    W.vehicles.forEach((v, i) => {
      const j = FL.jobVon(F, i);
      if (X.S[i].gone) return;
      const B = E.bodyAt(v, ss[i], 0),
        [rx, ry] = rand(i, B),
        x = B.cx + rx,
        y = B.cy + ry;
      if (j && j.geladen) {
        el("circle", { cx: x, cy: y, r: 12, fill: "#fff8e1", stroke: "#b26a00", "stroke-width": 1.8, "pointer-events": "none" }, g);
        emoji(g, x, y, j.icon, 14);
      }
      if (FL.kreist(W, X.S, i)) emoji(g, x + 26 * Math.cos(now / 500), y + 26 * Math.sin(now / 500), "🌀", 24);
      if (F.halt && F.halt.ids && F.halt.ids.includes(i))
        el(
          "circle",
          { cx: x, cy: y, r: 46 + 5 * Math.sin(now / 160), fill: "none", stroke: "#cf2059", "stroke-width": 4, "pointer-events": "none" },
          g
        );
    });
    const gi = X.gewaehlt(),
      gv = W.vehicles[gi];
    if (gv && F.fz[gi].nach && !X.S[gi].gone) {
      const P = E.bodyAt(gv, gv.goal, 0).f;
      emoji(g, P.x, P.y - 10 - 3 * Math.abs(Math.sin(now / 400)), "🏁", 26);
    }
    /* Morselicht */
    lampen = lampen.filter(l => now - l.t0 < l.takte.dauer + 400);
    lampen.forEach(l => {
      const t = now - l.t0;
      if (!l.takte.some(([a, d]) => t >= a && t < a + d)) return;
      let x, y;
      if (l.i === "sos") {
        if (!F.ev || F.ev.x == null) return;
        x = F.ev.x;
        y = F.ev.y;
      } else {
        if (X.S[l.i].gone) return;
        const B = E.bodyAt(W.vehicles[l.i], ss[l.i], 0);
        x = B.cx;
        y = B.cy;
      }
      el("circle", { cx: x, cy: y, r: 34, fill: "#ffd23a", opacity: 0.55, "pointer-events": "none" }, g);
      el("circle", { cx: x, cy: y, r: 16, fill: "#fff6c8", opacity: 0.9, "pointer-events": "none" }, g);
    });
    const ev = F.ev;
    if (!ev) return;
    if (ev.art === "bermuda") {
      emoji(g, ev.x, ev.y, "🔺", 60, 0.9);
      emoji(g, ev.x, ev.y + 6, "❓", 22);
    }
    if (ev.art === "gesunken" && ev.x != null) {
      emoji(g, ev.x, ev.y, "🫧", 34);
      const P = W.places.Werft,
        j = F.jobs.find(q => q.id === ev.job);
      if (P && j && !j.geladen) emoji(g, P.x * T + T - 26, P.y * T + T / 2 + 40 + 3 * Math.sin(now / 300), "📦", 26);
    }
    if (ev.art === "tsunami") {
      /* Die Welle rollt vom Meer den Fluss hinauf */
      const fort = Math.max(0, Math.min(1, (X.round - ev.von) / Math.max(1, ev.bis - ev.von))),
        b = W.netzorte.find(o => o.name === "Meer").rand,
        x = b.x * T + T + 40 - fort * 3.4 * T,
        y = b.y * T + T / 2;
      for (let k = 0; k < 4; k++) emoji(g, x + k * 46, y + 8 * Math.sin(now / 250 + k), "🌊", 58);
    }
    if (ev.art === "sturm") {
      const V = X.VB;
      for (let k = 0; k < 26; k++) {
        const y = V.y + ((k * 97.3) % V.h),
          x = V.x + ((k * 211.7 + now * (0.16 + (k % 5) * 0.03)) % (V.w + 200)) - 100;
        el(
          "path",
          {
            d: `M${x},${y} q30,-14 60,0 t60,0`,
            fill: "none",
            stroke: "#6f8596",
            "stroke-width": 2.2,
            opacity: 0.45,
            "stroke-linecap": "round",
            "pointer-events": "none"
          },
          g
        );
      }
    }
  }
  /* läuft auf der Karte etwas, das ständig neu gezeichnet werden muss? */
  const lebt = () => !!F && (!!F.ev || lampen.length > 0);

  return {
    an,
    imFluss,
    hinweis: () => (imFluss() ? "Nimm unten einen Auftrag und stell dein Tempo ein. «Halt!» stoppt für alle." : ""),
    text,
    start,
    snap,
    paket,
    setzen,
    tun,
    ausfuehren,
    takt,
    dauer,
    nach,
    zeige,
    kartenUi,
    knoepfe,
    schritt,
    wunsch,
    ueberholen,
    go,
    kamera,
    zeichne,
    rand,
    lebt,
    funkAn,
    einrichten,
    folgen,
    basis: () => basis,
    baut: () => !!baue,
    stumm: () => !!F && F.funk
  };
}
