/* Verwaltung der Online-Karten (Adresse …/#verwaltung).
   Alle selbst gebauten Karten als Kärtchen: umbenennen, ins Archiv schieben, löschen, empfehlen, freigeben, Meldungen,
   Sicherung herunterladen und einspielen, prüfen. Die Rechte prüft die Datenbank mit dem Verwaltungs-Code;
   der Code steckt nicht im Spiel, er wird nur in dieser Sitzung im Browser gehalten. */
import { rpc, mitBildern } from "./sammlung.js";
import { levelInfo } from "./levelcards.js";
import { runCheck } from "./pruefen-ui.js";
import { esc } from "./ui.js";
import { packen } from "./teilen.js";
import { stripData } from "./baunet.js";
import { vorschau } from "./landschaft/spiel.js";
import { ausText } from "./landschaft/teilen.js";

const KEY = "av-verwaltung-code";
/* auf diesem Gerät gemerkt, bis «Abmelden» */
const ss = {
  get: () => {
    try {
      return localStorage.getItem(KEY) || sessionStorage.getItem(KEY) || "";
    } catch (e) {
      return "";
    }
  },
  set: v => {
    try {
      sessionStorage.removeItem(KEY);
      if (v) localStorage.setItem(KEY, v);
      else localStorage.removeItem(KEY);
    } catch (e) {
      /* */
    }
  }
};
const day = d => {
  try {
    return new Date(d).toLocaleDateString("de-CH", { day: "numeric", month: "numeric", year: "2-digit" });
  } catch (e) {
    return "";
  }
};
const ART = {
  strasse: "Eine Strasse",
  hinueber: "Hinüber",
  welt: "Kachelwelt",
  auftrag: "Aufträge",
  landschaft: "Landschaft (neuer Baukasten)"
};

export function startVerwaltung(root) {
  document.title = "Aneinander vorbei · Verwaltung";
  let code = ss.get(),
    rows = [],
    probs = [],
    pnur = true /* Probleme: nur offene zeigen */,
    filt = "alle",
    art = "",
    such = "",
    sure = "",
    modus = false,
    busy = false;
  root.innerHTML = `<header class="bar"><a class="back" href="./">← Start</a><h1>Verwaltung</h1><span class="meta">Online-Karten der Kinder</span></header>
    <div id="vwmsg" class="box vwmsg" role="status" hidden></div><main id="vw"></main>`;
  const main = root.querySelector("#vw"),
    msg = root.querySelector("#vwmsg");
  const say = (t, k) => {
    msg.hidden = !t;
    msg.textContent = t || "";
    msg.className = "box vwmsg " + (k || "");
  };
  const fehler = er => {
    const t = String((er && (er.body || er.message)) || er);
    if (/falscher Code|28000/.test(t)) {
      ss.set("");
      code = "";
      say("Der Code stimmt nicht.", "bad");
      login();
      return;
    }
    if (/verwaltung_liste|PGRST202|404/.test(t)) {
      say("Die Verwaltung ist in der Datenbank noch nicht eingerichtet (supabase/verwaltung.sql).", "bad");
      return;
    }
    say("Das hat nicht geklappt. Ist das Internet da? (" + t.slice(0, 80) + ")", "bad");
  };

  function login() {
    main.innerHTML = `<form id="vwlogin" class="box vwlogin"><label for="vwcode"><b>Verwaltungs-Code</b></label>
      <input id="vwcode" autocomplete="off" inputmode="numeric" spellcheck="false" placeholder="Code" maxlength="20" style="max-width:9em"><button class="go" type="submit">Öffnen</button>
      <p class="meta">Den Code kennen nur die Erwachsenen, die die Karten betreuen. Dieses Gerät merkt sich den Code, bis Sie «Abmelden» drücken.</p></form>`;
    const f = main.querySelector("#vwlogin");
    f.querySelector("#vwcode").focus();
    f.onsubmit = e => {
      e.preventDefault();
      code = f.querySelector("#vwcode").value.trim().toUpperCase();
      load(true);
    };
  }
  async function load(first) {
    if (!code) {
      login();
      return;
    }
    say("Lade …");
    try {
      rows = (await rpc("verwaltung_liste", { code })) || [];
      ss.set(code);
      try {
        probs = (await rpc("verwaltung_probleme", { code })) || [];
      } catch (e) {
        probs = [];
      }
      modus = rows.length ? !!rows[0].freigabe_modus : modus;
      say(first ? `${rows.length} Karten.` : "");
      render();
    } catch (er) {
      fehler(er);
    }
  }
  const act = async (id, aktion, wert, text) => {
    if (busy) return;
    busy = true;
    try {
      await rpc("verwaltung_aktion", {
        code,
        karte: id || "00000000-0000-0000-0000-000000000000",
        aktion,
        wert: wert == null ? null : String(wert)
      });
      busy = false;
      await load();
      if (text) say(text, "good");
    } catch (er) {
      busy = false;
      fehler(er);
    }
  };

  const zahl = f => rows.filter(f).length;
  const chipsHTML = () =>
    FIL.map(
      ([k, t, f]) =>
        `<button type="button" class="small${filt === k ? " on" : ""}" data-f="${k}" aria-pressed="${filt === k}">${t} <span class="meta">${zahl(f)}</span></button>`
    ).join("") +
    `<button type="button" class="small${filt === "probleme" ? " on" : ""}" data-f="probleme" aria-pressed="${filt === "probleme"}">🐞 Probleme <span class="meta">${probs.filter(p => !p.erledigt).length}</span></button>`;
  function renderProbs() {
    const pl = probs.filter(p => !pnur || !p.erledigt);
    main.innerHTML = `<section class="box vwbar"><div class="chips">${chipsHTML()}</div>
        <div class="chips"><button type="button" class="small${pnur ? " on" : ""}" id="vwpnur" aria-pressed="${pnur}">nur offene</button><button type="button" class="small" id="vwreload" aria-label="Neu laden">⟳</button><button type="button" class="small" id="vwout">Abmelden</button></div>
        <p class="meta">Meldungen aus dem Spiel («⚑ Problem»): Bild der Karte (antippen: gross), was das Kind geschrieben hat, und die Welt als Text.</p></section>
      <div class="vwgrid">${pl.length ? pl.map(pcard).join("") : `<p class="meta">${pnur && probs.length ? "Keine offenen Meldungen." : "Keine Meldungen."}</p>`}</div>`;
    main.querySelectorAll("[data-f]").forEach(
      b =>
        (b.onclick = () => {
          filt = b.dataset.f;
          render();
        })
    );
    main.querySelector("#vwpnur").onclick = () => {
      pnur = !pnur;
      render();
    };
    main.querySelectorAll(".vwprob .vwmini img").forEach(
      i =>
        (i.onclick = () => {
          const c = i.closest(".vwprob");
          c.classList.toggle("gross");
          if (c.classList.contains("gross")) c.scrollIntoView({ block: "nearest" });
        })
    );
    main.querySelector("#vwreload").onclick = () => load();
    main.querySelector("#vwout").onclick = () => {
      ss.set("");
      code = "";
      rows = [];
      probs = [];
      say("");
      login();
    };
    main.querySelectorAll(".vwprob [data-p]").forEach(b => (b.onclick = () => paktion(b)));
  }
  const FIL = [
    ["alle", "Alle", r => !r.archiv],
    ["gemeldet", "⚑ Gemeldet", r => r.meldungen > 0 && !r.archiv],
    ["frei", "Zur Freigabe", r => !r.freigegeben && !r.archiv],
    ["empf", "★ Empfohlen", r => r.empfohlen && !r.archiv],
    ["archiv", "Archiv", r => r.archiv]
  ];

  const pact = async (id, aktion, text) => {
    try {
      await rpc("verwaltung_problem", { code, problem: id, aktion });
      await load();
      say(text, "good");
    } catch (er) {
      fehler(er);
    }
  };
  function pcard(p) {
    const id = esc(p.id),
      s = sure === "pdel" + p.id;
    return `<article class="box vwcard vwprob${p.erledigt ? " erledigt" : " gemeldet"}" data-pid="${id}">
      <div class="vwmini">${p.bild ? `<img src="${esc(p.bild)}" alt="Bild der Karte beim Melden" loading="lazy">` : `<span class="meta">kein Bild</span>`}</div>
      <div class="vwhead"><b>${esc(p.text || "(ohne Text)")}</b><span class="meta">${esc(p.art)} · ${esc(p.seite)} · Bau ${esc(p.version)} · ${day(p.erstellt)}</span></div>
      <div class="chips">${p.erledigt ? `<span class="tag good">erledigt</span>` : `<span class="tag bad">offen</span>`}</div>
      <div class="vwbtns">
        <button type="button" class="small" data-p="${p.erledigt ? "offen" : "erledigt"}">${p.erledigt ? "Wieder offen" : "✓ Erledigt"}</button>
        ${p.inhalt ? `<button type="button" class="small" data-p="spiel">▶ Im Spiel öffnen</button><button type="button" class="small" data-p="text">Welt als Text</button><button type="button" class="small" data-p="dl">⤓ Welt</button>` : ""}
        <button type="button" class="small danger" data-p="del">${s ? "Wirklich löschen?" : "🗑 Löschen"}</button></div>
      <pre class="vwtext" hidden>${esc(p.inhalt || "")}</pre></article>`;
  }
  function paktion(b) {
    const c = b.closest(".vwprob"),
      id = c.dataset.pid,
      p = probs.find(x => x.id === id),
      a = b.dataset.p;
    if (!p) return;
    if (a === "text") {
      const t = c.querySelector(".vwtext");
      t.hidden = !t.hidden;
      return;
    }
    if (a === "spiel") {
      /* die gemeldete Welt im Spiel öffnen (neues Fenster); Zeichnungen bleiben weg, damit die Adresse kurz bleibt */
      const k = ["strasse", "welt", "auftrag", "hinueber"].includes(p.art) ? p.art : /strasse/.test(p.seite || "") ? "strasse" : "welt",
        w = window.open("about:blank", "_blank");
      packen(stripData(p.inhalt)).then(z => {
        const u = `${location.origin}/${k}/allein?level=${z}`;
        if (w) w.location = u;
        else location.href = u;
      });
      return;
    }
    if (a === "dl") {
      const l = document.createElement("a");
      l.href = URL.createObjectURL(new Blob([p.inhalt], { type: "text/plain" }));
      l.download = `meldung-${day(p.erstellt).replace(/\W+/g, "-")}.txt`;
      document.body.appendChild(l);
      l.click();
      l.remove();
      return;
    }
    if (a === "del") {
      if (sure !== "pdel" + id) {
        sure = "pdel" + id;
        render();
        setTimeout(() => {
          if (sure === "pdel" + id) {
            sure = "";
            render();
          }
        }, 4000);
        return;
      }
      sure = "";
      pact(id, "loeschen", "Meldung gelöscht.");
      return;
    }
    pact(id, a, a === "erledigt" ? "Als erledigt markiert." : "Wieder offen.");
  }
  function render() {
    if (filt === "probleme") {
      renderProbs();
      return;
    }
    const F = FIL.find(f => f[0] === filt)[2],
      q = such.toLowerCase();
    const list = rows
      .filter(F)
      .filter(r => !art || r.art === art)
      .filter(r => !q || (r.name + " " + (r.autor || "")).toLowerCase().includes(q))
      .sort(
        (a, b) => (b.meldungen > 0) - (a.meldungen > 0) || !b.freigegeben - !a.freigegeben || new Date(b.geaendert) - new Date(a.geaendert)
      );
    main.innerHTML = `<section class="box vwbar">
        <div class="chips">${chipsHTML()}</div>
        <div class="chips"><select id="vwart" aria-label="Spielart"><option value="">alle Spielarten</option>${Object.entries(ART)
          .map(([k, n]) => `<option value="${k}"${art === k ? " selected" : ""}>${n}</option>`)
          .join("")}</select>
          <input type="search" id="vwsuch" placeholder="Name oder Autor" value="${esc(such)}" aria-label="Suchen"></div>
        <div class="chips"><button type="button" class="small${modus ? " on" : ""}" id="vwmodus" aria-pressed="${modus}" title="Neue und geänderte Karten erscheinen erst nach der Freigabe">Freigabe-Modus: ${modus ? "an" : "aus"}</button>
          <button type="button" class="small" id="vwsave">⤓ Sicherung</button><button type="button" class="small" id="vwload">⤒ Einspielen</button><input type="file" id="vwfile" accept=".json,application/json" hidden>
          <button type="button" class="small" id="vwreload" aria-label="Neu laden">⟳</button><button type="button" class="small" id="vwout">Abmelden</button></div></section>
      <div class="vwgrid">${list.length ? list.map(card).join("") : `<p class="meta">Keine Karten in dieser Ansicht.</p>`}</div>`;
    main.querySelectorAll("[data-land]").forEach(c => {
      const o = ausText(rows.find(r => r.id === c.dataset.land)?.inhalt);
      if (o) vorschau(c, o.S);
      else c.replaceWith("keine Vorschau");
    });
    main.querySelectorAll("[data-f]").forEach(
      b =>
        (b.onclick = () => {
          filt = b.dataset.f;
          render();
        })
    );
    main.querySelector("#vwart").onchange = e => {
      art = e.target.value;
      render();
    };
    const si = main.querySelector("#vwsuch");
    si.oninput = () => {
      such = si.value;
      const p = si.selectionStart;
      render();
      const n = main.querySelector("#vwsuch");
      n.focus();
      try {
        n.setSelectionRange(p, p);
      } catch (e) {
        /* */
      }
    };
    main.querySelector("#vwmodus").onclick = () =>
      act(
        null,
        "freigabe_modus",
        modus ? "aus" : "an",
        modus
          ? "Freigabe-Modus aus: Neue Karten sind sofort für alle da."
          : "Freigabe-Modus an: Neue und geänderte Karten warten auf die Freigabe."
      );
    main.querySelector("#vwreload").onclick = () => load();
    main.querySelector("#vwout").onclick = () => {
      ss.set("");
      code = "";
      rows = [];
      say("");
      login();
    };
    main.querySelector("#vwsave").onclick = async () => {
      /* Sicherung mit den Zeichnungen (online liegen sie getrennt in «bilder») */
      const voll = await Promise.all(rows.map(r => mitBildern(r.inhalt || "").catch(() => r.inhalt)));
      const data = rows.map(({ id, art: a, name, autor, erstellt, geaendert, archiv, freigegeben, empfohlen }, k) => ({
        id,
        art: a,
        name,
        inhalt: voll[k],
        autor,
        erstellt,
        geaendert,
        archiv,
        freigegeben,
        empfohlen
      }));
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify({ aneinanderVorbei: "karten", zeit: new Date().toISOString(), karten: data }, null, 1)], {
          type: "application/json"
        })
      );
      a.download = `karten-sicherung-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      say(`${data.length} Karten gesichert.`, "good");
    };
    const fi = main.querySelector("#vwfile");
    main.querySelector("#vwload").onclick = () => fi.click();
    fi.onchange = async () => {
      const f = fi.files[0];
      fi.value = "";
      if (!f) return;
      try {
        const d = JSON.parse(await f.text()),
          list2 = Array.isArray(d) ? d : d.karten;
        if (!Array.isArray(list2)) throw new Error("keine Karten in der Datei");
        if (!confirm(`${list2.length} Karten aus der Sicherung einspielen? Gleiche Karten werden überschrieben, andere bleiben.`)) return;
        const n = await rpc("verwaltung_einspielen", { code, daten: list2 });
        await load();
        say(`${n} Karten eingespielt.`, "good");
      } catch (er) {
        fehler(er);
      }
    };
    main.querySelectorAll(".vwcard [data-a]").forEach(b => (b.onclick = () => aktion(b)));
  }
  function card(r) {
    const land = r.art === "landschaft",
      info = (!land && levelInfo(r.art, r.inhalt)) || {},
      id = esc(r.id);
    const tags = [
      r.meldungen > 0 ? `<span class="tag bad">⚑ ${r.meldungen}× gemeldet${r.gruende ? ": " + esc(r.gruende) : ""}</span>` : "",
      !r.freigegeben ? `<span class="tag warn">wartet auf Freigabe</span>` : "",
      r.empfohlen ? `<span class="tag good">★ empfohlen</span>` : "",
      r.archiv ? `<span class="tag">im Archiv</span>` : ""
    ].join("");
    const s = k => sure === k + r.id;
    return `<article class="box vwcard${r.meldungen > 0 ? " gemeldet" : ""}" data-id="${id}">
      <div class="vwmini">${land ? `<canvas width="368" height="256" data-land="${id}"></canvas>` : info.svg || `<span class="meta">keine Vorschau</span>`}</div>
      <div class="vwhead"><b class="vwname">${esc(r.name || "Karte")}</b><span class="meta">${ART[r.art] || r.art} · ${esc(r.autor || "ohne Namen")} · ${day(r.erstellt)}${r.geaendert && day(r.geaendert) !== day(r.erstellt) ? ", geändert " + day(r.geaendert) : ""}</span></div>
      <div class="chips">${tags}</div>
      <div class="vwbtns">
        ${land ? "" : `<button type="button" class="small" data-a="pruefen">🔍 Prüfen</button>`}
        <button type="button" class="small" data-a="name">Umbenennen</button>
        <button type="button" class="small" data-a="empf">${r.empfohlen ? "★ nicht mehr empfehlen" : "☆ Empfehlen"}</button>
        ${!r.freigegeben ? `<button type="button" class="small go" data-a="frei">Freigeben</button>` : ""}
        ${r.meldungen > 0 ? `<button type="button" class="small" data-a="okm">Meldung erledigt</button>` : ""}
        ${r.archiv ? `<button type="button" class="small" data-a="zurueck">Zurückholen</button>` : `<button type="button" class="small" data-a="archiv">Ins Archiv</button>`}
        <button type="button" class="small danger" data-a="del">${s("del") ? "Wirklich löschen?" : "🗑 Löschen"}</button>
        <button type="button" class="small" data-a="text">Text</button></div>
      <pre class="vwtext" hidden>${esc(r.inhalt || "")}</pre></article>`;
  }
  function aktion(b) {
    const c = b.closest(".vwcard"),
      id = c.dataset.id,
      r = rows.find(x => x.id === id),
      a = b.dataset.a;
    if (!r) return;
    if (a === "text") {
      const p = c.querySelector(".vwtext");
      p.hidden = !p.hidden;
      return;
    }
    if (a === "pruefen") {
      runCheck(r.art, r.inhalt, b, false, say);
      return;
    }
    if (a === "name") {
      const n = c.querySelector(".vwname");
      n.innerHTML = `<input type="text" maxlength="80" value="${esc(r.name || "")}" aria-label="Neuer Name">`;
      const inp = n.querySelector("input");
      inp.focus();
      inp.select();
      let done = false;
      const ok = () => {
        if (done) return;
        done = true;
        const v = inp.value.trim();
        if (v && v !== r.name) act(id, "name", v, `Umbenannt in «${v}».`);
        else render();
      };
      inp.onkeydown = e => {
        if (e.key === "Enter") ok();
        if (e.key === "Escape") {
          done = true;
          render();
        }
      };
      inp.onblur = ok;
      return;
    }
    if (a === "empf") {
      act(
        id,
        "empfohlen",
        r.empfohlen ? "nein" : "ja",
        r.empfohlen ? "Nicht mehr empfohlen." : "★ Empfohlen: Die Karte steht bei allen zuoberst."
      );
      return;
    }
    if (a === "frei") {
      act(id, "freigeben", "ja", "Freigegeben: Alle sehen die Karte.");
      return;
    }
    if (a === "okm") {
      act(id, "meldung_weg", null, "Meldung erledigt.");
      return;
    }
    if (a === "archiv") {
      act(id, "archiv", null, "Im Archiv: Die Karte ist für die Kinder unsichtbar und lässt sich zurückholen.");
      return;
    }
    if (a === "zurueck") {
      act(id, "zurueck", null, "Zurückgeholt.");
      return;
    }
    if (a === "del") {
      if (sure !== "del" + id) {
        sure = "del" + id;
        render();
        setTimeout(() => {
          if (sure === "del" + id) {
            sure = "";
            render();
          }
        }, 4000);
        return;
      }
      sure = "";
      act(id, "loeschen", null, "Gelöscht. (Tipp: Vorher eine Sicherung herunterladen.)");
    }
  }
  if (code) load(true);
  else login();
}
