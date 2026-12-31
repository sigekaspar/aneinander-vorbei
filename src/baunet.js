/* Aneinander vorbei · Gemeinsam bauen über den Server – gleich für «Eine Strasse» und «Die Kachelwelt».
   Spielleitung: …/leitung, alle anderen ohne /leitung. Gruppe (Kanal auf dem Server): opts.group.
   Aufteilung: 1 = alle bauen zusammen an der ganzen Welt, 2–4 = jedes Gerät baut nur in seinem Teil.
   Der Modus liefert:
     getText()            Text der Welt / des Levels, an dem gebaut wird (mit Bilddaten)
     useText(t, keep)     Text übernehmen und anzeigen (Mitbauende)
     diff(a, b)           Änderungen von a nach b als Paket, oder null
     apply(patch, part)   Paket bei der Spielleitung einarbeiten (nur im Teil part, -1 = überall)
     redraw()             Teile neu einzeichnen
     say(t, k)            Meldung zeigen
     ensureOwn()          Spielleitung: an einer eigenen Kopie bauen
     addOwn(t) → index, load(i)   eigene Welt anlegen / laden */
import qrcode from "qrcode-generator";

export const PART_COL = ["#ff5a4e", "#3aa0ff", "#ff9a3a", "#a777ff"],
  PART_N = ["A", "B", "C", "D"];
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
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
export const stripData = t =>
  t
    .split("\n")
    .filter(l => !/^bilddaten:/.test(l))
    .join("\n");
export const dataOf = t => {
  const b = {};
  t.split("\n").forEach(l => {
    const m = l.match(/^bilddaten:\s*(\S+)\s+(\S+)/);
    if (m) b[m[1]] = m[2];
  });
  return b;
};

export function createBauNet(A, opts) {
  const role = /\/leitung\/?$/.test(location.pathname) ? "host" : "member",
    group = opts.group,
    label = opts.label || "Welt";
  const id =
    store.get("net-id", "") ||
    (() => {
      const v = Math.random().toString(36).slice(2, 10);
      store.set("net-id", v);
      return v;
    })();
  const S = { role, split: 1, parts: {}, myPart: -1, on: false, clients: [], busy: () => false };
  let es = null,
    base = "",
    bilder = {},
    applying = false,
    sent = new Set(),
    tmr = null,
    slot = -1,
    pending = null;
  /* Reihenfolge: Mitbauende nummerieren ihre Pakete, die Spielleitung meldet zurück, bis wohin sie eingearbeitet hat.
     Ein älterer Stand, der noch unterwegs war, überschreibt so keine neuere eigene Änderung (nichts springt zurück). */
  let seq = 0,
    lastSend = 0;
  const acks = {};
  /* Senden mit bis zu drei weiteren Versuchen (wie im Spiel); ein Stand wird nicht nachgeschickt, wenn ein neuerer unterwegs ist.
     Jede Nachricht hat eine Nummer: kommt sie doppelt an, zählt sie nur einmal. */
  let sendNr = 0,
    stateNr = 0;
  const SID = Math.random().toString(36).slice(2, 9),
    seenMid = new Set();
  const send = msg => {
    msg.from = id;
    msg.mid = SID + "." + ++sendNr;
    const nr = msg.type === "bau-state" ? ++stateNr : 0,
      body = JSON.stringify(msg);
    const go = n =>
      fetch("/send?g=" + group, { method: "POST", headers: { "Content-Type": "application/json" }, body })
        .then(r => {
          if (!r.ok && r.status >= 500) throw new Error("Server " + r.status);
        })
        .catch(() => {
          if (n >= 3 || (nr && nr !== stateNr)) return;
          setTimeout(() => go(n + 1), [500, 1500, 3000][n]);
        });
    go(0);
  };
  const status = t => {
    const s = $("baustatus");
    if (s) s.textContent = t;
  };
  function connect(name) {
    if (es) es.close();
    es = new EventSource(`/events?g=${group}&id=${encodeURIComponent(id)}&role=${role}&name=${encodeURIComponent(name)}`);
    let alive = Date.now();
    connect.name0 = name;
    es.onmessage = ev => {
      alive = Date.now();
      connect.alive = alive;
      try {
        const m = JSON.parse(ev.data);
        if (m.mid) {
          if (seenMid.has(m.mid)) return;
          seenMid.add(m.mid);
          if (seenMid.size > 500) seenMid.delete(seenMid.values().next().value);
        }
        if (m.type !== "ping") onMsg(m);
      } catch (er) {
        console.warn(er);
      }
    };
    connect.alive = alive;
    if (!connect.watch) {
      connect.watch = setInterval(() => {
        if (es && (es.readyState === 2 || Date.now() - connect.alive > 25000)) connect(connect.name0);
      }, 5000);
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden && es && (es.readyState !== 1 || Date.now() - connect.alive > 12000)) connect(connect.name0);
      });
    }
    es.onopen = () => {
      status("Verbunden.");
      if (role === "member") send({ type: "bau-hello" });
      else broadcast(true);
    };
    es.onerror = () => status("Verbindung unterbrochen. Ich versuche es wieder …");
  }
  function onMsg(m) {
    if (m.from === id && m.type !== "clients") return;
    if (m.type === "clients") {
      S.clients = m.list.filter(c => c.role === "member");
      if (role === "host") {
        autoParts();
        renderHost();
        broadcast();
      }
      return;
    }
    if (role === "host") {
      if (m.type === "bau-hello") {
        sent = new Set();
        broadcast(true);
      }
      if (m.type === "bau-patch") {
        if (m.seq) acks[m.from] = Math.max(acks[m.from] || 0, m.seq);
        const p = S.split < 2 ? -1 : S.parts[m.from] == null ? null : S.parts[m.from];
        if (p === null) {
          broadcast();
          return;
        }
        if (A.apply(m.patch, p)) {
          const c = S.clients.find(c => c.id === m.from);
          if (c) note(`${c.name} hat gebaut.`);
        } else broadcast();
      }
      return;
    }
    if (m.type === "bau-bilder") Object.assign(bilder, m.bilder);
    if (m.type === "bau-state") {
      if (S.busy()) {
        pending = m;
        return;
      }
      applyState(m);
    }
  }
  function autoParts() {
    if (S.split < 2) return;
    S.clients.forEach(c => {
      if (S.parts[c.id] == null || S.parts[c.id] >= S.split) {
        const cnt = [...Array(S.split)].map((_, p) => Object.values(S.parts).filter(q => q === p).length);
        S.parts[c.id] = cnt.indexOf(Math.min(...cnt));
      }
    });
    Object.keys(S.parts).forEach(k => {
      if (!S.clients.some(c => c.id === k)) delete S.parts[k];
    });
  }
  function broadcast(all) {
    if (role !== "host" || !es) return;
    clearTimeout(tmr);
    tmr = setTimeout(
      () => {
        const t = A.getText(),
          bl = dataOf(t),
          nb = {};
        Object.entries(bl).forEach(([k, u]) => {
          if (all || !sent.has(k)) {
            nb[k] = u;
            sent.add(k);
          }
        });
        if (Object.keys(nb).length) send({ type: "bau-bilder", bilder: nb });
        send({ type: "bau-state", text: stripData(t), split: S.split, parts: S.parts, acks });
      },
      all ? 10 : 160
    );
  }
  function applyState(m) {
    if (seq && m.acks && (m.acks[id] || 0) < seq && Date.now() - lastSend < 3000)
      return; /* älter als die eigene letzte Änderung: der neue Stand kommt gleich */
    S.split = m.split || 1;
    S.parts = m.parts || {};
    S.myPart = S.split > 1 && S.parts[id] != null ? S.parts[id] : -1;
    const ids = [
      ...new Set(
        m.text
          .split("\n")
          .map(l => (l.match(/^bild:\s*(\S+)/) || [])[1])
          .filter(Boolean)
      )
    ].filter(k => bilder[k]);
    const full = m.text + (ids.length ? "\n" + ids.map(k => `bilddaten: ${k} ${bilder[k]}`).join("\n") : "");
    base = full;
    applying = true;
    try {
      slot = A.useText(full, slot);
    } finally {
      applying = false;
    }
    renderMember();
    A.redraw();
  }
  /* vom Modus nach jeder Änderung aufgerufen */
  function changed(text) {
    if (!S.on) return;
    if (role === "host") {
      broadcast();
      return;
    }
    if (applying || !base) return;
    const patch = A.diff(base, text);
    if (!patch) return;
    Object.assign(bilder, dataOf(text));
    seq++;
    lastSend = Date.now();
    send({ type: "bau-patch", patch, seq });
    base = text;
  }
  let noteT = null;
  const note = t => {
    const n = $("baunote");
    if (!n) return;
    n.textContent = t;
    clearTimeout(noteT);
    noteT = setTimeout(() => {
      n.textContent = "";
    }, 2500);
  };
  const whoIn = p =>
    S.clients
      .filter(c => S.parts[c.id] === p)
      .map(c => c.name)
      .join(", ") || "frei";
  function renderHost() {
    const list = $("baudevs");
    if (!list) return;
    list.innerHTML = S.clients.length
      ? S.clients
          .map(
            c =>
              `<div class="frow"><span class="lab">${esc(c.name)}</span>${S.split > 1 ? `<select data-dev="${c.id}">${[...Array(S.split)].map((_, p) => `<option value="${p}"${S.parts[c.id] === p ? " selected" : ""}>Teil ${PART_N[p]}</option>`).join("")}</select>` : `<span class="meta">baut überall</span>`}</div>`
          )
          .join("")
      : `<p class="meta">Noch niemand verbunden. QR-Code scannen lassen.</p>`;
    list.querySelectorAll("[data-dev]").forEach(
      s =>
        (s.onchange = () => {
          S.parts[s.dataset.dev] = +s.value;
          broadcast();
          A.redraw();
        })
    );
    $("bausplit").value = String(S.split);
    A.redraw();
  }
  function renderMember() {
    const w = $("bauwho");
    if (!w) return;
    w.textContent =
      S.split > 1
        ? S.myPart >= 0
          ? `Du baust im Teil ${PART_N[S.myPart]} ${opts.teilHinweis || "(farbig umrandet)"}.`
          : "Warte, bis die Spielleitung dir einen Teil gibt."
        : `Alle bauen zusammen an der ganzen ${label}.`;
  }
  async function start(onReady) {
    let ping = null;
    try {
      const r = await fetch("/ping", { cache: "no-store" });
      if (r.ok) ping = await r.json();
    } catch (e) {}
    if (!ping || !ping.ok) {
      A.say("Gemeinsam bauen geht nur, wenn das Spiel über «Spiel starten» läuft.", "bad");
      return;
    }
    S.on = true;
    const pp = ping.port === 80 ? "" : ":" + ping.port,
      path = opts.path;
    const addr = ping.addresses && ping.addresses[0] ? `http://${ping.addresses[0]}${pp}${path}` : location.origin + path;
    const sec = document.createElement("section");
    sec.className = "netpanel box";
    sec.id = "baupanel";
    if (role === "host") {
      A.ensureOwn();
      sec.innerHTML = `<div class="nethead"><b class="hand">Gemeinsam bauen</b><span class="meta" id="baunote"></span><span class="sp"></span><span class="meta" id="baustatus"></span>
          <button type="button" id="bautoggle" aria-expanded="true">Einstellungen ausblenden</button></div>
        <div class="netgrid" id="baubody"><div class="qrbox"><div id="bauqr" role="img" aria-label="QR-Code zum Mitbauen"></div><b class="addr">${esc(addr.replace("http://", ""))}</b><span class="meta" id="baucode"></span></div>
        <div><h3>1 · Wer baut wo?</h3>${opts.nurZusammen ? `<p class="meta">Alle bauen zusammen an der ganzen ${label}.</p><select id="bausplit" hidden><option value="1">1</option></select>` : `<label class="frow"><span class="lab">Aufteilung</span><select id="bausplit"><option value="1">Alle bauen zusammen an der ganzen ${label}</option><option value="2">2 Teile</option><option value="3">3 Teile</option><option value="4">4 Teile</option></select></label>`}
          <div id="baudevs"></div></div>
        <div><h3>2 · Danach</h3><p class="meta">${opts.danach || `Wird laufend gespeichert. Grösse, Geschichte und Fahrzeuge stellst du im Baukasten ein. ${opts.nurZusammen ? "Zum Spielen: im Baukasten «💾 Bei «Meine» speichern», dann in der Levelwahl unter «Meine»." : `Zum Spielen: Startseite → Mehrspiel → ${opts.kindName}, oben bei «Eigene» wählen.`}`}</p>
          <div class="netbtns"><button type="button" class="small" id="bauSave">Auf dem Server sichern</button><button type="button" class="small" id="bauLoad">Gesichertes laden …</button></div><div id="bauSaves" class="saves" hidden></div></div></div>`;
      $("netslot").appendChild(sec);
      const qr = qrcode(0, "M");
      qr.addData(addr);
      qr.make();
      $("bauqr").innerHTML = qr.createSvgTag({ cellSize: 5, margin: 2, scalable: true });
      $("bautoggle").onclick = () => {
        const b = $("baubody");
        b.hidden = !b.hidden;
        $("bautoggle").textContent = b.hidden ? "Einstellungen zeigen" : "Einstellungen ausblenden";
        $("bautoggle").setAttribute("aria-expanded", String(!b.hidden));
      };
      $("bausplit").onchange = e => {
        S.split = +e.target.value;
        S.parts = {};
        autoParts();
        renderHost();
        broadcast();
      };
      $("bauSave").onclick = () => {
        const t = A.getText(),
          nm = (t.match(/^name:\s*(.*)$/m) || [, label])[1];
        fetch("/save", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: nm, data: { kind: "bau-" + opts.kind, title: nm, text: t, game: { name: nm } } })
        })
          .then(r => r.json())
          .then(r => A.say(r.ok ? `Gesichert: ${r.file}` : "Sichern ging nicht.", r.ok ? "good" : "bad"))
          .catch(() => A.say("Sichern ging nicht.", "bad"));
      };
      $("bauLoad").onclick = () =>
        fetch("/saves?kind=bau-" + opts.kind, { cache: "no-store" })
          .then(r => r.json())
          .then(list => {
            const box = $("bauSaves");
            box.hidden = false;
            box.innerHTML = list.length
              ? list
                  .map(f => `<button type="button" class="small" data-f="${esc(f.file)}">${esc(f.file.replace(/\.json$/, ""))}</button>`)
                  .join("")
              : `<p class="meta">Noch nichts gesichert.</p>`;
            box.querySelectorAll("[data-f]").forEach(
              b =>
                (b.onclick = () =>
                  fetch("/saves/" + encodeURIComponent(b.dataset.f))
                    .then(r => r.json())
                    .then(d => {
                      if (!d.text) return;
                      A.load(A.addOwn(d.text));
                      box.hidden = true;
                      broadcast(true);
                      A.say("Geladen. Alle sehen es jetzt.", "good");
                    }))
            );
          })
          .catch(() => A.say("Laden ging nicht.", "bad"));
      connect("Spielleitung");
      renderHost();
      /* zuerst Name (und wahlweise Vorlage) der neuen Welt */
      if (A.templates)
        askNew({ what: label, templates: A.templates() }, ({ name, tpl }) => {
          let t = tpl == null ? (A.emptyText ? A.emptyText() : A.getText()) : A.textOf(tpl); /* «keine Vorlage» = leer anfangen */
          t = /^name:/m.test(t) ? t.replace(/^name:.*$/m, "name: " + name) : "name: " + name + "\n" + t;
          A.load(A.addOwn(t));
          broadcast(true);
          A.say(`«${name}» ist angelegt. Alle sehen jetzt diese ${label}.`, "good");
        });
      fetch("/leitcode", { cache: "no-store" })
        .then(r => (r.ok ? r.json() : null))
        .then(d => {
          const e = $("baucode");
          if (e && d) e.textContent = `Spielleitung auf einem anderen Gerät: Code ${d.code}`;
        })
        .catch(() => {});
    } else {
      sec.innerHTML = `<form id="baujoin" class="nethead"><label for="bauname"><b>Wie heisst du oder deine Gruppe?</b></label><input id="bauname" maxlength="30" placeholder="Name"><button class="go" type="submit">Mitbauen</button></form>
        <div class="nethead" id="baume" hidden><b class="hand" id="bauname2"></b><span class="meta" id="bauwho"></span><span class="sp"></span><span class="meta" id="baustatus"></span></div>`;
      $("netslot").appendChild(sec);
      $("bauname").value = store.get("net-name", "");
      $("baujoin").onsubmit = e => {
        e.preventDefault();
        const n = $("bauname").value.trim() || "Gruppe";
        store.set("net-name", n);
        $("baujoin").hidden = true;
        $("baume").hidden = false;
        $("bauname2").textContent = n;
        connect(n);
        renderMember();
        if (onReady) onReady();
      };
    }
    if (role === "host" && onReady) onReady();
  }
  const flushPending = () => {
    if (pending && !S.busy()) {
      const m = pending;
      pending = null;
      setTimeout(() => applyState(m), 0);
    }
  };
  return Object.assign(S, { start, changed, flushPending, whoIn });
}

/* Hilfen für beide Modi */
export function pop(e, html, bind) {
  closePop();
  const d = document.createElement("div");
  d.className = "baupop box";
  d.innerHTML = html;
  document.body.appendChild(d);
  const r = d.getBoundingClientRect();
  d.style.left = Math.max(6, Math.min(innerWidth - r.width - 6, e.clientX - r.width / 2)) + "px";
  d.style.top = Math.max(6, Math.min(innerHeight - r.height - 6, e.clientY + 14)) + "px";
  bind(d);
  setTimeout(() => document.addEventListener("pointerdown", outside, true), 0);
}
const outside = e => {
  const d = document.querySelector(".baupop");
  if (d && !d.contains(e.target)) closePop();
};
export function closePop() {
  const d = document.querySelector(".baupop");
  if (d) d.remove();
  document.removeEventListener("pointerdown", outside, true);
}

/* ---------- Bauleiste über der Karte (gleich in beiden Spielarten) ---------- */
import { openScanner } from "./scan.js";
export function bauBar(cfg) {
  const bar = document.createElement("div");
  bar.className = "mapbau box";
  bar.id = "mapbau";
  bar.hidden = true;
  $("mapbox").parentNode.insertBefore(bar, $("mapbox"));
  function draw() {
    const b = cfg.brush(),
      kinds = cfg.kinds[b],
      lib = cfg.lib(),
      cur = cfg.cur();
    const BR = typeof cfg.brushes === "function" ? cfg.brushes() : cfg.brushes,
      ST = cfg.steps ? cfg.steps() : null;
    /* Zwei Werkzeuge, die es in jeder Stufe gibt: Antippen und Radierer */
    const TP =
      (cfg.tap
        ? `<button type="button" class="mbtap" data-b="${cfg.tap}" aria-pressed="${b === cfg.tap}" aria-label="Antippen: etwas auf der Karte antippen und einstellen">👆<span class="tpl"> Antippen</span></button>`
        : "") +
      (cfg.erase
        ? `<button type="button" class="mbtap mbera" data-b="${cfg.erase}" aria-pressed="${b === cfg.erase}" aria-label="Radierer: antippen, was weg soll">🧽<span class="tpl"> Radierer</span></button>`
        : "");
    bar.innerHTML = `${ST || TP ? `<div class="mbtop">${ST ? `<div class="mbsteps" role="group" aria-label="Stufe">${ST.map(([n, l]) => `<button type="button" data-st="${n}" aria-pressed="${+n === cfg.step()}" aria-label="Stufe ${n}: ${l}"><b>${n}</b><span class="stl"> ${l}</span></button>`).join("")}</div>` : ""}${TP}</div>` : ""}<div class="mbrow"><span class="seg" role="group" aria-label="Pinsel">${BR.map(
      ([k, t]) => {
        const m = t.match(/^(\S+)\s(.+)$/),
          ic = m && /\p{Extended_Pictographic}|[✏⛰]/u.test(m[1]);
        return `<button type="button" data-b="${k}" aria-pressed="${b === k}"${ic ? ` class="bico" aria-label="${m[2]}"` : ""}>${ic ? `<span class="bi" aria-hidden="true">${m[1]}</span><span class="bl">${m[2]}</span>` : t}</button>`;
      }
    ).join("")}</span>
      ${kinds ? `<select id="mbKind" aria-label="Art">${kinds.map(([k, n]) => `<option value="${k}"${k === cfg.kind(b) ? " selected" : ""}>${n}</option>`).join("")}</select>` : ""}
      <span class="sp"></span><button type="button" class="small" id="mbUndo" aria-label="Rückgängig">↶</button><button type="button" class="small" id="mbPanel">Baukasten ↓</button>${cfg.check ? checkBtn() : ""}<button type="button" class="small" id="mbDone">Fertig</button></div>
      ${
        b === "bild"
          ? `<div class="mbrow"><button type="button" class="go" id="mbScan">📷 Einscannen</button>
        <span class="piclib">${Object.entries(lib)
          .map(
            ([id, u]) => `<button type="button" class="pic" data-pic="${id}" aria-pressed="${cur === id}"><img src="${u}" alt=""></button>`
          )
          .join("")}</span></div>`
          : ""
      }
      <p class="meta mbhint">${cfg.hint(b) || ""}</p>${checkHtml()}`;
    bar.querySelectorAll("[data-b]").forEach(
      x =>
        (x.onclick = () => {
          cfg.setBrush(x.dataset.b);
          draw();
        })
    );
    bar.querySelectorAll("[data-st]").forEach(
      x =>
        (x.onclick = () => {
          cfg.setStep(+x.dataset.st);
          draw();
        })
    );
    const k = $("mbKind");
    if (k) k.onchange = e => cfg.setKind(b, e.target.value);
    $("mbUndo").onclick = () => {
      const u = $("undoB");
      if (u && !u.disabled) u.click();
    };
    const ck = $("mbCheck");
    if (ck)
      ck.onclick = () => {
        /* Probleme schon gefunden: gleich zeigen; sonst ausführlich prüfen */
        if (auto && auto.list && auto.list.some(m => m.kind === "bad")) cfg.showList(auto.list, $("mbCheck"));
        else cfg.check($("mbCheck"), false);
      };
    $("mbDone").onclick = () => {
      if (cfg.check) cfg.check($("mbDone"), true);
      cfg.done();
    };
    $("mbPanel").onclick = () => cfg.panel();
    const sc = $("mbScan");
    if (sc) sc.onclick = () => openScanner(r => cfg.scanned(r), cfg.scanOpts ? cfg.scanOpts() : {});
    bar.querySelectorAll("[data-pic]").forEach(
      x =>
        (x.onclick = () => {
          cfg.setCur(x.dataset.pic);
          draw();
        })
    );
  }
  /* Knopf «Prüfen» zeigt, was die mitlaufende Prüfung gefunden hat */
  let auto = null;
  function checkBtn() {
    const L = auto && auto.list,
      nb = L ? L.filter(m => m.kind === "bad").length : 0,
      [ic, tx, st] = !auto
        ? ["🔍", "Prüfen", ""]
        : auto.busy
          ? ["🔍", "prüft …", "busy"]
          : nb
            ? ["⚠", nb === 1 ? "1 Problem" : nb + " Probleme", "bad"]
            : L.some(m => m.kind === "good")
              ? ["✓", "lösbar", "good"]
              : ["🔍", "Prüfen", "warn"];
    return `<button type="button" class="small mbcheckbtn" id="mbCheck" data-auto="${st}" aria-label="Prüfen: ${tx}"><span aria-hidden="true">${ic}</span><span class="mbl"> ${tx}</span></button>`;
  }
  function setAuto(a) {
    auto = a;
    const o = $("mbCheck");
    if (!o) return;
    const t = document.createElement("div");
    t.innerHTML = checkBtn();
    const n = t.firstElementChild;
    n.onclick = o.onclick;
    o.replaceWith(n);
  }
  function checkHtml() {
    const cl = cfg.checklist ? cfg.checklist() : null;
    return cl
      ? `<div class="mbcheck" aria-label="Was fehlt noch?"><b>Was fehlt noch?</b> ${cl.map(([l, ok]) => `<span class="${ok ? "ok" : ""}">${ok ? "☑" : "☐"} ${l}</span>`).join("")}</div>`
      : "";
  }
  /* nur die Liste «Was fehlt noch?» neu zeichnen */
  function check() {
    const o = bar.querySelector(".mbcheck");
    if (!o) return;
    const t = document.createElement("div");
    t.innerHTML = checkHtml();
    if (t.firstElementChild) o.replaceWith(t.firstElementChild);
  }
  return { el: bar, draw, check, auto: setAuto };
}
const NSs = "http://www.w3.org/2000/svg";
export function svgEl(tag, attrs, parent) {
  const e = document.createElementNS(NSs, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
/* Bilder im Text: «bild: id x y grösse name» und «bilddaten: id data:…» */
export function picLines(M) {
  const o = [];
  (M.pics || []).forEach(p =>
    o.push(
      `bild: ${p.id} ${+(+p.x).toFixed(2)} ${+(+p.y).toFixed(2)} ${+(p.s || 1).toFixed(2)}${p.name ? " " + p.name.replace(/\s+/g, "_") : ""}`
    )
  );
  Object.entries(M.looks || {}).forEach(([n, l]) => o.push(`aussehen: ${n} | ${l.id} | ${l.deg || 0}`));
  Object.entries(M.ortLooks || {}).forEach(([n, id]) => o.push(`ortbild: ${n} | ${id}`));
  Object.entries(M.bilder || {}).forEach(([id, u]) => o.push(`bilddaten: ${id} ${u}`));
  return o.length ? "\n" + o.join("\n") : "";
}
/* unit: Kartenmass für Position, size: Grösse bei s = 1 */
export function drawPics(svg, pics, bilder, unit, size, before) {
  const g = svgEl("g", { class: "pics" });
  if (before && before.parentNode === svg) svg.insertBefore(g, before);
  else svg.appendChild(g);
  (pics || []).forEach((p, i) => {
    const u = (bilder || {})[p.id];
    if (!u) return;
    const s = (p.s || 1) * size;
    svgEl(
      "image",
      { href: u, x: p.x * unit - s / 2, y: p.y * unit - s / 2, width: s, height: s, preserveAspectRatio: "xMidYMid meet", "data-pic": i },
      g
    );
  });
  return g;
}
/* «Meine Bilder»: eingescannte Bilder bleiben auf dem Gerät und lassen sich in jeder Welt wieder verwenden (die neusten 30) */
const LIBK = "av-bilder";
export function devLib() {
  try {
    const o = JSON.parse(localStorage.getItem(LIBK) || "{}");
    return o && typeof o === "object" ? o : {};
  } catch (e) {
    return {};
  }
}
export function devLibAdd(id, url, name) {
  try {
    const o = devLib();
    o[id] = { url, name: name || "", t: Date.now() };
    const ks = Object.keys(o).sort((a, b) => (o[b].t || 0) - (o[a].t || 0));
    ks.slice(30).forEach(k => delete o[k]);
    localStorage.setItem(LIBK, JSON.stringify(o));
  } catch (e) {
    /* Speicher voll */
  }
}
export const libUrls = M => {
  const o = {};
  Object.entries(devLib()).forEach(([k, v]) => {
    o[k] = v.url;
  });
  return Object.assign(o, (M && M.bilder) || {});
};
export const newPicId = () => "z" + Date.now().toString(36).slice(-5) + Math.floor(Math.random() * 36).toString(36);

/* Neue Welt anlegen: zuerst einen Namen geben, dann wahlweise eine Vorlage. cb({ name, tpl }) – tpl ist die Nummer des Levels oder null (leer). */
export function askNew({ what, templates }, cb, cancel) {
  const old = document.getElementById("newdlg");
  if (old) old.remove();
  const d = document.createElement("dialog");
  d.id = "newdlg";
  d.className = "box newdlg";
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  d.innerHTML = `<form method="dialog"><h2>Neue ${what} bauen</h2>
    <label class="frow"><span class="lab">Name</span><input id="ndName" required maxlength="40" placeholder="z.B. ${what === "Strasse" ? "Gasse beim Bach" : "Unser Dorf"}" autocomplete="off"></label>
    <label class="frow"><span class="lab">Vorlage</span><select id="ndTpl"><option value="">– keine, ganz leer –</option>${templates.map(([i, n, g]) => `<option value="${i}">${g ? esc(g) + " · " : ""}${esc(n)}</option>`).join("")}</select></label>
    <p class="meta">Mit Vorlage beginnst du mit einer Kopie und baust sie um. Das Original bleibt, wie es ist.</p>
    <div class="opts"><button type="submit" id="ndOk" disabled>Los, bauen</button></div></form>`;
  document.body.appendChild(d);
  const nm = d.querySelector("#ndName"),
    ok = d.querySelector("#ndOk");
  nm.oninput = () => {
    ok.disabled = !nm.value.trim();
  };
  d.querySelector("form").onsubmit = e => {
    e.preventDefault();
    const name = nm.value.trim();
    if (!name) return;
    const v = d.querySelector("#ndTpl").value;
    d.close();
    d.remove();
    cb({ name, tpl: v === "" ? null : +v });
  };
  d.addEventListener("cancel", () => {
    d.remove();
    if (cancel) cancel();
  });
  if (d.showModal) d.showModal();
  else d.setAttribute("open", "");
  nm.focus();
}
/* Nach dem Bauen zurück ins Menü: die Welt wählt man dann über den Spielmodus */
export function goMenu() {
  location.href = location.protocol.startsWith("http") ? "/" : location.pathname;
}
