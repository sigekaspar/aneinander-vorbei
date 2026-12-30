/* Gemeinsam spielen im gleichen Raum (Schritt 2).
   Ein Gerät ist Spielleitung (Adresse …/leitung), alle anderen treten per QR-Code oder Adresse bei.
   Die Spielleitung rechnet, die anderen schicken nur ihr Tempo und «Bereit».
   Ohne Server (Datei doppelgeklickt) läuft alles allein auf einem Gerät; Speichern geht dann als Datei.

   Die Spielart gibt ein Objekt G mit:
     kind, vehicles(), snapshot(), apply(m,{keepMine}), setPlanRemote(i,v,ln), runMove(sp,lp), busy(),
     say(t,k), update(), loadDefault(), onView(view), warn() (optional), setTraffic(on) (optional) */
import qrcode from "qrcode-generator";
import { $, h, esc } from "./ui.js";
import { VERSION } from "./update.js";
import { anhaengen } from "./schnellster.js";
import { naechste } from "./verkehr-stufe.js";

const VIEWS = [
  ["draufsicht", "Oben"],
  ["welt", "3D"],
  ["cockpit", "Cockpit"],
  ["frei", "jede Person wählt selbst"]
];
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

export function createNet(G) {
  const N = {
    mode: "solo",
    id: store.get("net-id", ""),
    name: store.get("net-name", ""),
    assign: [],
    dienst: "",
    zentrale: "",
    /* weitere Rollen der Spielart (z. B. mehrere Stellwerke in der Bahnwelt): Schlüssel → Gerät */
    rollen: {},
    ready: {},
    started: false,
    clients: [],
    lastMsg: { t: "", kind: "" },
    auto: true,
    view: VIEWS.some(v => v[0] === store.get("view", "draufsicht")) ? store.get("view", "draufsicht") : "cockpit" /* früher «beides» */,
    addr: [],
    port: 0,
    host: "",
    es: null,
    pending: null,
    sig: "",
    timer: null
  };
  if (!N.id) {
    N.id = Math.random().toString(36).slice(2, 10);
    store.set("net-id", N.id);
  }

  /* Senden: klappt es nicht (WLAN weg, Server kurz beschäftigt), noch dreimal versuchen.
     Ein Spielstand («state») wird nicht nachgeschickt, wenn inzwischen ein neuerer unterwegs ist. */
  let stateNr = 0,
    sendNr = 0;
  const seenMid = new Set(),
    SID = Math.random().toString(36).slice(2, 9); /* neu bei jedem Laden der Seite */
  const send = msg => {
    if (N.mode === "solo") return;
    msg.from = N.id;
    msg.ver = VERSION;
    msg.mid = SID + "." + ++sendNr; /* gleiche Nachricht zweimal (nachgeschickt): nur einmal ausführen */
    const nr = msg.type === "state" ? ++stateNr : 0,
      body = JSON.stringify(msg);
    const go = n =>
      fetch("/send?g=" + G.kind, { method: "POST", headers: { "Content-Type": "application/json" }, body })
        .then(r => {
          if (!r.ok && r.status >= 500) throw new Error("Server " + r.status);
        })
        .catch(() => {
          if (n >= 3 || (nr && nr !== stateNr)) return;
          setTimeout(() => go(n + 1), [500, 1500, 3000][n]);
        });
    go(0);
  };
  /* Anderes Spiel auf diesem Gerät als bei der Spielleitung (alte Seite noch offen)? Dann neu laden. */
  let verWarned = false;
  function checkVer(m) {
    if (verWarned || !m.ver || m.ver === VERSION || N.mode !== "player") return;
    verWarned = true;
    const s = $("netstatus");
    if (s)
      s.innerHTML = `Dieses Gerät hat eine andere Version des Spiels als die Spielleitung. <button type="button" class="small" id="netReload">↻ Neu laden</button>`;
    const b = $("netReload");
    if (b) b.onclick = () => location.reload();
    G.say("Dieses Gerät hat eine andere Version des Spiels als die Spielleitung. Bitte neu laden (↻).", "bad");
  }
  const players = () => N.clients.filter(c => c.role !== "host");
  const nameOf = id => {
    if (!id) return "Spielleitung";
    const c = N.clients.find(c => c.id === id);
    return c ? c.name : "Gerät (getrennt)";
  };
  const rollenListe = () => (G.rollen ? G.rollen() : []);
  /* wer schon angekommen ist, muss nicht mehr «Bereit» drücken (G.da, z. B. «Zu Fuss») */
  const nochDabei = k => !(G.da && G.da(k));
  const rollenIds = () => rollenListe().map(r => (nochDabei(r.key) ? N.rollen[r.key] || "" : ""));
  /* Wörter für die Mitspielenden; eine Spielart kann eigene haben */
  const WORTE = {
    hast: "Du hast ein Fahrzeug. Gleich gibt die Spielleitung den Start frei.",
    plane: "Stell dein Tempo ein und drück auf „Bereit?“.",
    warte: "Warte, bis die Spielleitung dir ein Fahrzeug zuteilt.",
    los: "Das Los hat die Fahrzeuge verteilt.",
    ...G.worte
  };
  const meineRollen = id => rollenListe().filter(r => N.rollen[r.key] === id);
  const roleIds = () => [
    ...new Set(
      N.assign
        .filter((a, i) => nochDabei(i))
        .concat(G.hasDienst && G.hasDienst() ? [N.dienst] : [], G.hasZentrale && G.hasZentrale() ? [N.zentrale] : [], rollenIds())
        .filter(Boolean)
    )
  ];
  const allReady = () => {
    const ids = roleIds();
    return ids.length > 0 && ids.every(id => N.ready[id]);
  };
  const joinUrl = () => {
    const pp = N.port === 80 ? "" : ":" + N.port,
      a = N.addr[0] || location.hostname;
    return `http://${a}${pp}/${G.pfad || G.kind}`;
  };

  /* ---------- Oberfläche ---------- */
  function mountHost() {
    const sec = h("section", { class: "netpanel box", id: "netpanel" });
    sec.innerHTML = `<div class="nethead"><b class="hand">Mehrspiel</b><span id="netready" class="chips"></span><span class="sp"></span>
        <button type="button" id="nettoggle" aria-expanded="true">Einstellungen ausblenden</button><button class="go" type="button" id="netstart">Spiel starten</button></div>
      <div class="netgrid" id="netbody">
        <div class="qrbox"><div id="netqr" role="img" aria-label="QR-Code zum Beitreten"></div><b class="addr" id="netaddr"></b><span class="meta" id="netalt"></span><span class="meta" id="netcode"></span></div>
        <div><h3>1 · Geräte verbinden und zuteilen</h3>
          <div class="frow"><span class="lab">Verbunden</span><span id="netdevs" class="chips"></span></div>
          <div id="netassign" class="netassign"></div>
          <div class="netbtns"><button type="button" class="small" id="netrandom">Zufällig verteilen</button><button type="button" class="small" id="netclear">Alle zur Spielleitung</button></div></div>
        <div class="netopts"><h3>2 · Für alle Geräte</h3>
          <label class="frow"${G.ohneSicht ? " hidden" : ""}><span class="lab">Sicht</span><select id="netview">${VIEWS.map(([k, t]) => `<option value="${k}">${t}</option>`).join("")}</select></label>
          <p class="meta" id="netviewnote"${G.ohneSicht ? " hidden" : ""}></p><span id="nettraffic"></span>
          <label class="chk"><input type="checkbox" id="netauto" checked> Losfahren, sobald alle bereit sind</label>
          <div class="netbtns"><button type="button" class="small" id="netsave">Spielstand speichern</button><button type="button" class="small" id="netload">Laden …</button></div>
          <div id="netsaves" class="saves" hidden></div></div>
      </div>`;
    $("netslot").appendChild(sec);
    const qr = qrcode(0, "M");
    qr.addData(joinUrl());
    qr.make();
    $("netqr").innerHTML = qr.createSvgTag({ cellSize: 5, margin: 2, scalable: true });
    $("netaddr").textContent = joinUrl().replace("http://", "");
    const pp = N.port === 80 ? "" : ":" + N.port;
    fetch("/leitcode", { cache: "no-store" })
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        const e = $("netcode");
        if (e && d) e.textContent = `Spielleitung auf einem anderen Gerät: Code ${d.code}`;
      })
      .catch(() => {});
    $("netalt").textContent =
      N.addr.length > 1
        ? "oder " +
          N.addr
            .slice(1)
            .map(a => `${a}${pp}/${G.pfad || G.kind}`)
            .join(", ")
        : "";
    $("netview").value = N.view;
    viewNote();
    $("netview").onchange = e => {
      N.view = e.target.value;
      store.set("view", N.view);
      viewNote();
      G.onView(N.view, "host");
      G.say(`Sicht für alle: ${VIEWS.find(v => v[0] === N.view)[1]}.`);
      G.update();
    };
    $("netauto").onchange = e => {
      N.auto = e.target.checked;
    };
    const body = open => {
      $("netbody").hidden = !open;
      $("nettoggle").textContent = open ? "Einstellungen ausblenden" : "Einstellungen";
      $("nettoggle").setAttribute("aria-expanded", open);
    };
    $("nettoggle").onclick = () => body($("netbody").hidden);
    $("netstart").onclick = () => {
      N.started = !N.started;
      N.ready = {};
      body(!N.started);
      G.say(
        N.started
          ? "Das Spiel beginnt! Besprecht eure Pläne und stellt euer Tempo ein."
          : "Pause. Ihr könnt neu zuteilen oder die Sicht ändern."
      );
      G.update();
    };
    $("netrandom").onclick = () => {
      const pl = players();
      if (!pl.length) {
        G.say("Noch keine Geräte verbunden.", "bad");
        return;
      }
      const ids = shuffle(
          G.vehicles()
            .map((v, i) => i)
            .concat(G.rollenLosen ? rollenListe().map(r => r.key) : [])
        ),
        ps = shuffle(pl);
      ids.forEach((i, k) => {
        (typeof i === "number" ? N.assign : N.rollen)[i] = ps[k % ps.length].id;
      });
      N.ready = {};
      renderPanel();
      G.say(WORTE.los, "good");
      G.update();
    };
    $("netclear").onclick = () => {
      N.assign = G.vehicles().map(() => "");
      N.dienst = "";
      N.zentrale = "";
      N.rollen = {};
      N.ready = {};
      renderPanel();
      G.update();
    };
    $("netsave").onclick = save;
    $("netload").onclick = listSaves;
    if (G.setTraffic) {
      const b = h("button", { type: "button", class: "small", id: "nettrafficbtn" });
      $("nettraffic").appendChild(b);
      /* drei Stufen (an, weniger, aus), wo die Welt das kann */
      const u = () => {
        b.textContent = "Verkehr: " + (G.trafficStufe ? G.trafficStufe() : G.trafficOn() ? "an" : "aus");
        b.classList.toggle("on", G.trafficOn());
      };
      u();
      b.onclick = () => {
        if (G.trafficStufe) G.setTrafficStufe(naechste(G.trafficStufe()));
        else G.setTraffic(!G.trafficOn());
        u();
      };
      const tb = $("trafficBtn");
      if (tb) tb.hidden = true;
    }
  }
  function viewNote() {
    const n = $("netviewnote");
    if (n)
      n.textContent =
        N.view === "frei"
          ? "Jedes Gerät schaltet oben bei der Karte selbst um."
          : "Gilt für alle Mitspielenden. Die Spielleitung kann selbst umschalten.";
  }
  function mountPlayer() {
    const sec = h("section", { class: "netpanel box", id: "joinbox" });
    sec.innerHTML = `<form id="joinform" class="nethead"><label for="joinname"><b>Wie heisst du?</b></label><input id="joinname" maxlength="30" autocomplete="nickname" placeholder="Dein Name"><button class="go" type="submit">Mitspielen</button></form>
      <div id="joinme" class="nethead" hidden><span>Du: <b id="joinwho"></b></span><span id="netstatus" class="meta"></span><span class="sp"></span><button type="button" class="small" id="joinrename">Name ändern</button></div>`;
    $("netslot").appendChild(sec);
    $("joinname").value = N.name;
    const join = () => {
      N.name = $("joinname").value.trim() || "Gerät";
      store.set("net-name", N.name);
      $("joinform").hidden = true;
      $("joinwho").textContent = N.name;
      $("joinme").hidden = false;
      connect();
    };
    $("joinform").onsubmit = e => {
      e.preventDefault();
      join();
    };
    $("joinrename").onclick = () => {
      $("joinform").hidden = false;
      $("joinme").hidden = true;
    };
    if (N.name) join();
    else G.say("Gib deinen Namen ein und tippe auf «Mitspielen».");
  }
  function mountSolo() {
    const ex = $("extra");
    if (!ex) return;
    const s = h("button", { type: "button", id: "solosave" });
    s.textContent = "Speichern";
    const l = h("button", { type: "button", id: "soloload" });
    l.textContent = "Laden …";
    const f = h("input", { type: "file", accept: ".json,application/json", hidden: "" });
    s.hidden = true;
    l.hidden = true;
    ex.prepend(s, l, f);
    /* erreichbar über «📁 Meine» */ s.onclick = save;
    l.onclick = () => f.click();
    f.onchange = () => {
      const file = f.files[0];
      if (file)
        file
          .text()
          .then(t => loadData(JSON.parse(t)))
          .catch(() => G.say("Diese Datei kann ich nicht lesen.", "bad"));
      f.value = "";
    };
  }
  function renderPanel() {
    if (N.mode !== "host" || !$("netpanel")) return;
    const pl = players();
    $("netdevs").innerHTML = pl.length
      ? pl.map(c => `<span class="tag">${esc(c.name)}</span>`).join(" ")
      : `<span class="meta">Noch keine Geräte verbunden.</span>`;
    const box = $("netassign");
    box.innerHTML = "";
    G.vehicles().forEach((v, i) => {
      const r = h("div", { class: "frow" });
      r.innerHTML = `<label for="na${i}"><span class="chip" style="background:${G.color(i)}"></span> ${esc(v.person)} · ${esc(v.label)}</label><select id="na${i}"><option value="">Spielleitung</option>${pl.map(c => `<option value="${c.id}"${N.assign[i] === c.id ? " selected" : ""}>${esc(c.name)}</option>`).join("")}</select>`;
      box.appendChild(r);
      r.querySelector("select").onchange = e => {
        N.assign[i] = e.target.value;
        N.ready = {};
        G.update();
      };
    });
    if (G.hasDienst && G.hasDienst()) {
      const r = h("div", { class: "frow" });
      r.innerHTML = `<label for="nadienst">👮 Verkehrsdienst <span class="meta">(hält den grauen Verkehr an)</span></label><select id="nadienst"><option value="">Spielleitung</option>${pl.map(c => `<option value="${c.id}"${N.dienst === c.id ? " selected" : ""}>${esc(c.name)}</option>`).join("")}</select>`;
      box.appendChild(r);
      r.querySelector("select").onchange = e => {
        N.dienst = e.target.value;
        N.ready = {};
        G.update();
      };
    }
    /* Aufträge: eine Person ist die Zentrale und verteilt die Aufträge an die Fahrzeuge */
    if (G.hasZentrale && G.hasZentrale()) {
      const r = h("div", { class: "frow" });
      r.innerHTML = `<label for="nazentrale">${G.zentraleLabel || `📋 Zentrale <span class="meta">(verteilt die Aufträge)</span>`}</label><select id="nazentrale"><option value="">Spielleitung</option>${pl.map(c => `<option value="${c.id}"${N.zentrale === c.id ? " selected" : ""}>${esc(c.name)}</option>`).join("")}</select>`;
      box.appendChild(r);
      r.querySelector("select").onchange = e => {
        N.zentrale = e.target.value;
        N.ready = {};
        G.update();
      };
    }
    /* weitere Rollen (z. B. Stellwerk West, Mitte, Ost) */
    rollenListe().forEach(ro => {
      const r = h("div", { class: "frow" });
      r.innerHTML = `<label for="naro-${esc(ro.key)}">${ro.label}</label><select id="naro-${esc(ro.key)}"><option value="">Spielleitung</option>${pl.map(c => `<option value="${c.id}"${N.rollen[ro.key] === c.id ? " selected" : ""}>${esc(c.name)}</option>`).join("")}</select>`;
      box.appendChild(r);
      r.querySelector("select").onchange = e => {
        N.rollen[ro.key] = e.target.value;
        N.ready = {};
        G.update();
      };
    });
    renderReady();
  }
  function renderReady() {
    const box = $("netready");
    if (!box) return;
    const ids = roleIds();
    box.innerHTML = ids.length
      ? ids
          .map(id => `<span class="tag ${N.ready[id] ? "rdy" : ""}">${esc(nameOf(id))} ${N.ready[id] ? "✓ bereit" : "… plant"}</span>`)
          .join(" ")
      : `<span class="meta">${players().length ? "Noch niemand zugeteilt" : "Warte auf Geräte"}</span>`;
  }
  function decorate() {
    G.vehicles().forEach((v, i) => {
      const c = $("card" + i);
      if (!c) return;
      let o = c.querySelector(".owner");
      if (!o) {
        o = h("span", { class: "owner" });
        (c.querySelector(".cname") || c).appendChild(o);
      }
      const mine = N.mode === "player" && N.assign[i] === N.id;
      o.textContent = mine ? "Das ist dein Fahrzeug." : `gesteuert von ${nameOf(N.assign[i])}`;
      c.classList.toggle("mine", mine);
      c.classList.toggle("other", N.mode === "player" && !mine);
    });
    const g = $("go"),
      gm = $("goMap");
    if (G.onDienst) G.onDienst();
    if (N.mode === "player") {
      const meine = meineRollen(N.id),
        isD =
          (N.dienst === N.id && !!(G.hasDienst && G.hasDienst())) ||
          (N.zentrale === N.id && !!(G.hasZentrale && G.hasZentrale())) ||
          meine.length > 0,
        mine = N.assign.some(a => a === N.id) || isD;
      [g, gm].forEach(b => {
        if (!b) return;
        b.disabled = !mine || !N.started || G.busy();
        b.textContent = N.ready[N.id] ? "Bereit ✓" : "Bereit?";
        b.classList.toggle("ready", !!N.ready[N.id]);
      });
      const st = $("netstatus");
      if (st)
        st.textContent = !N.started
          ? mine
            ? WORTE.hast
            : "Die Spielleitung bereitet das Spiel vor."
          : isD && !N.assign.some(a => a === N.id)
            ? N.ready[N.id]
              ? "Du bist bereit. Die Runde startet, sobald alle bereit sind."
              : meine.length && G.rollenHint
                ? G.rollenHint(meine)
                : N.zentrale === N.id && G.zentraleHint
                  ? G.zentraleHint
                  : G.dienstHint || "Du bist der Verkehrsdienst: Tippe auf «👮», dann auf eine Kreuzung. Danach «Bereit?»."
            : mine
              ? N.ready[N.id]
                ? "Du bist bereit. Die Runde startet, sobald alle bereit sind."
                : WORTE.plane
              : WORTE.warte;
    }
    document.body.classList.toggle("running", N.started);
    if (N.mode === "host") {
      renderReady();
      [g, gm].forEach(b => {
        if (b) b.disabled = b.disabled || !N.started;
      });
      const b = $("netstart");
      if (b) {
        b.textContent = N.started ? "Pause" : "Spiel starten";
        b.classList.toggle("ready", N.started);
      }
    }
  }

  /* ---------- Austausch ---------- */
  function onMsg(msg) {
    if (msg.from === N.id && msg.type !== "clients") return;
    if (msg.mid) {
      if (seenMid.has(msg.mid)) return;
      seenMid.add(msg.mid);
      if (seenMid.size > 500) seenMid.delete(seenMid.values().next().value);
    }
    if (msg.type === "clients") {
      N.clients = msg.list;
      renderPanel();
      decorate();
      return;
    }
    if (msg.type === "chat") {
      if (G.chat) G.chat(msg.i, msg.text);
      return;
    }
    if (msg.type === "route") {
      if (G.route) G.route(msg.i, msg.d);
      return;
    }
    /* Weiche stellen, Schleuse, Tower (Alles zusammen): nur wer die Rolle hat, die Spielleitung führt es aus */
    if (msg.type === "anlage") {
      if (N.mode === "host" && N.started && N.rollen[msg.rolle] === msg.from && G.anlage && !G.busy()) G.anlage(msg.rolle, msg.key);
      return;
    }
    /* Schritte einer Person zu Fuss: nur von dem Gerät, dem sie zugeteilt ist */
    if (msg.type === "schritte") {
      if (N.mode === "host" && N.started && N.rollen[msg.rolle] === msg.from && G.schritte && !G.busy()) G.schritte(msg.rolle, msg.p);
      return;
    }
    if (msg.type === "take") {
      if (N.mode === "host" && N.started && G.take && (msg.from === N.zentrale || meineRollen(msg.from).length))
        G.take(
          msg.i,
          msg.jid,
          meineRollen(msg.from).map(r => r.key),
          msg.from === N.zentrale
        );
      return;
    }
    if (msg.type === "lotse") {
      if (N.mode === "host" && msg.from === N.dienst && G.setLotse) {
        G.setLotse(msg.l || null);
      }
      return;
    }
    if (N.mode === "host") {
      if (msg.type === "plan") {
        if (N.assign[msg.i] !== msg.from || G.busy()) return;
        G.setPlanRemote(msg.i, msg.v, msg.ln);
      }
      if (msg.type === "ready") {
        N.ready[msg.from] = !!msg.on;
        G.update();
        if (N.auto && allReady() && !G.busy())
          setTimeout(() => {
            if (allReady() && !G.busy()) hostGo();
          }, 400);
      }
      if (msg.type === "warn" && G.warn) G.warn();
      if (msg.type === "hello") G.update();
      return;
    }
    if (N.mode === "player") {
      checkVer(msg);
      if (msg.type === "state") {
        if (G.busy()) N.pending = msg;
        else applyState(msg);
      }
      if (msg.type === "move" && !G.busy()) G.runMove(msg.sp, msg.lp, true, msg.fu);
    }
  }
  function applyState(m) {
    if (m.view && (m.view !== N.view || !N.viewSet)) {
      N.viewSet = true;
      N.view = m.view;
      G.onView(N.view, "player");
    }
    N.started = !!m.started;
    N.assign = m.assign || [];
    N.dienst = m.dienst || "";
    N.zentrale = m.zentrale || "";
    N.rollen = m.rollen || {};
    N.ready = m.ready || {};
    G.apply(m.game, { keepMine: i => N.assign[i] === N.id });
    if (m.msg && m.msg.t) {
      G.say(m.msg.t, m.msg.kind);
      /* am Schluss: Ankunftszeiten und schnellster Weg auch bei allen Mitspielenden */
      if (m.msg.h) anhaengen(m.msg.h);
    }
  }
  function connect() {
    const role = N.mode === "host" ? "host" : "player";
    if (N.es) N.es.close();
    N.es = new EventSource(
      `/events?id=${encodeURIComponent(N.id)}&role=${role}&g=${G.kind}&name=${encodeURIComponent(N.name || (role === "host" ? "Spielleitung" : "Gerät"))}`
    );
    N.alive = Date.now();
    N.es.onmessage = e => {
      N.alive = Date.now();
      try {
        const m = JSON.parse(e.data);
        if (m.type !== "ping") onMsg(m);
      } catch (err) {
        console.error(err);
      }
    };
    N.es.onerror = () => {
      const s = $("netstatus");
      if (s) s.textContent = "Verbindung unterbrochen. Ich versuche es wieder …";
    };
    /* Wächter: Ist die Verbindung zu oder kam 25 Sekunden nichts (auch kein Lebenszeichen), neu verbinden. Auch beim Zurückkommen in den Browser. */
    if (!N.watch) {
      N.watch = setInterval(() => {
        if (!N.es) return;
        if (N.es.readyState === 2 || Date.now() - N.alive > 25000) connect();
      }, 5000);
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden && N.es && (N.es.readyState !== 1 || Date.now() - N.alive > 12000)) connect();
      });
      window.addEventListener("online", () => connect());
    }
    N.es.onopen = () => {
      if (N.mode === "host") G.update();
      else {
        send({ type: "hello" });
        const s = $("netstatus");
        if (s) s.textContent = "Verbunden.";
      }
    };
  }
  function hostGo() {
    const p = G.planNow();
    send({ type: "move", sp: p.sp, lp: p.lp, fu: p.fu });
    G.runMove(p.sp, p.lp);
  }

  /* ---------- Speichern und Laden ---------- */
  function save() {
    const data = { app: "aneinander-vorbei", v: 1, kind: G.kind, saved: new Date().toISOString(), game: G.snapshot() };
    const nm = (data.game.name || G.kind).replace(/[^\wäöüÄÖÜ -]/g, "").trim() || "Spiel";
    const file = `${nm} ${fmtClock(data.game)}.json`;
    try {
      store.set("last-" + G.kind, JSON.stringify(data));
    } catch (e) {}
    if (N.mode === "host") {
      fetch("/save", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: nm, data }) })
        .then(r => r.json())
        .then(r => G.say(`Gespeichert auf dem Server: ${r.file}. Die Fahrzeuge werden beim Laden neu zugeteilt.`, "good"))
        .catch(() => download(file, data));
    } else {
      download(file, data);
      G.say("Spielstand gespeichert (Datei und auf diesem Gerät).", "good");
    }
  }
  function download(file, data) {
    const a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" })), download: file });
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 2000);
  }
  async function listSaves() {
    const box = $("netsaves");
    box.hidden = false;
    box.innerHTML = `<span class="meta">Lade Liste …</span>`;
    let list = [];
    try {
      list = await (await fetch("/saves?kind=" + G.kind, { cache: "no-store" })).json();
    } catch (e) {}
    box.innerHTML = "";
    if (!list.length) box.innerHTML = `<span class="meta">Noch keine Spielstände für diese Spielart.</span>`;
    list.forEach(s => {
      const b = h("button", { type: "button", class: "small" });
      b.textContent = `${s.title} · ${s.when}`;
      b.onclick = async () => {
        try {
          loadData(await (await fetch("/saves/" + encodeURIComponent(s.file))).json());
          box.hidden = true;
        } catch (e) {
          G.say("Konnte den Spielstand nicht laden.", "bad");
        }
      };
      box.appendChild(b);
    });
    const f = h("input", { type: "file", accept: ".json,application/json" });
    f.onchange = () => {
      const file = f.files[0];
      if (file)
        file.text().then(t => {
          loadData(JSON.parse(t));
          box.hidden = true;
        });
    };
    const lab = h("label", { class: "meta" });
    lab.append("Oder Datei wählen: ", f);
    box.appendChild(lab);
  }
  function loadData(d) {
    if (!d || d.app !== "aneinander-vorbei" || !d.game) {
      G.say("Das ist kein Spielstand von «Aneinander vorbei».", "bad");
      return;
    }
    if (d.kind !== G.kind) {
      G.say(
        `Dieser Spielstand gehört zu «${{ welt: "Die Kachelwelt", strasse: "Eine Strasse", hinueber: "Hinüber", auftrag: "Aufträge", bahn: "Bahnwelt", kanal: "Kanalwelt", flug: "Flugwelt", fussn: "Zu Fuss · Normal", fussk: "Zu Fuss · Kachel", fussw: "Zu Fuss · Wabe" }[d.kind] || d.kind}».`,
        "bad"
      );
      return;
    }
    G.apply(d.game, {});
    N.sig = G.sig();
    N.assign = G.vehicles().map(() => "");
    N.ready = {};
    N.started = false;
    renderPanel();
    G.say(
      `Spielstand geladen: ${d.game.name || ""}, ${fmtClock(d.game)}.${N.mode === "host" ? " Teilt die Fahrzeuge neu zu und gebt dann den Start frei." : ""}`,
      "good"
    );
    G.update();
  }
  const fmtClock = g => {
    const m = (g.start || 0) + (g.round || 0);
    return Math.floor(m / 60) + "." + String(m % 60).padStart(2, "0");
  };

  /* ---------- nach aussen ---------- */
  const NET = {
    get mode() {
      return N.mode;
    },
    get id() {
      return N.id;
    },
    get assign() {
      return N.assign;
    },
    get ready() {
      return N.ready;
    },
    get view() {
      return N.view;
    },
    get clients() {
      return N.clients;
    },
    lastMsg: N.lastMsg,
    canDienst() {
      if (N.mode !== "player") return true;
      return N.started && N.dienst === N.id;
    },
    canZentrale() {
      if (N.mode !== "player") return true;
      return N.started && (N.zentrale === N.id || meineRollen(N.id).length > 0);
    },
    /* Darf dieses Gerät die Rolle «key» ausüben? (Spielleitung und Einzelspiel: immer) */
    canRolle(key) {
      if (N.mode !== "player") return true;
      return N.started && N.rollen[key] === N.id;
    },
    rolleName: key => nameOf(N.rollen[key]),
    get started() {
      return N.started;
    },
    /* Steuert genau dieses Gerät die Rolle? Die Spielleitung nur, was niemandem zugeteilt ist */
    eigeneRolle: key => N.mode === "solo" || (N.started && (N.rollen[key] || "") === (N.mode === "host" ? "" : N.id)),
    schritte(rolle, p) {
      if (N.mode === "player") send({ type: "schritte", rolle, p });
      else NET.update();
    },
    hatZentrale: () => N.mode !== "player" || N.zentrale === N.id,
    take(i, jid) {
      if (N.mode === "player") {
        send({ type: "take", i, jid });
        return true;
      }
      return false;
    },
    lotse(l) {
      if (N.mode === "player" && N.es) send({ type: "lotse", l });
    },
    canCtl(i) {
      if (N.mode === "solo") return true;
      if (N.mode === "host") return true;
      return N.started && N.assign[i] === N.id;
    },
    setMsg(t, kind) {
      NET.lastMsg = { t, kind: kind || "" };
    },
    update() {
      if (N.mode === "host") {
        const vs = G.vehicles(),
          sig = G.sig();
        if (sig !== N.sig) {
          N.sig = sig;
          N.assign = vs.map(() => "");
          N.dienst = "";
          N.zentrale = "";
          N.rollen = {};
          N.ready = {};
          N.started = false;
          renderPanel();
        }
        clearTimeout(N.timer);
        N.timer = setTimeout(
          () =>
            send({
              type: "state",
              game: G.snapshot(),
              view: N.view,
              assign: N.assign,
              dienst: N.dienst,
              zentrale: N.zentrale,
              rollen: N.rollen,
              ready: N.ready,
              started: N.started,
              msg: NET.lastMsg
            }),
          40
        );
      }
      if (N.mode !== "solo") decorate();
    },
    plan(i) {
      if (N.mode === "player") send({ type: "plan", i, v: G.planOf(i).v, ln: G.planOf(i).ln });
    },
    go() {
      if (N.mode === "player") {
        const on = !N.ready[N.id];
        N.ready[N.id] = on;
        send({ type: "ready", on });
        decorate();
        return true;
      }
      if (N.mode === "host") {
        if (!N.started) return true;
        hostGo();
        return true;
      }
      return false;
    },
    afterAnim() {
      if (N.mode === "player" && N.pending) {
        const m = N.pending;
        N.pending = null;
        applyState(m);
      }
      if (N.mode === "host") {
        N.ready = {};
        G.update();
      }
    },
    warn() {
      send({ type: "warn" });
    },
    chat(i, text) {
      if (N.mode !== "solo" && N.es) send({ type: "chat", i, text });
    },
    route(i, d) {
      if (N.mode !== "solo" && N.es) send({ type: "route", i, d });
    },
    /* true: an die Spielleitung geschickt (Mitspielende); false: hier selbst ausführen */
    anlage(rolle, key) {
      if (N.mode !== "player") return false;
      send({ type: "anlage", rolle, key });
      return true;
    },
    async boot() {
      let ping = null;
      if (
        !/\/allein\/?$/.test(location.pathname) &&
        !/\/(bauen|bauen-strasse|bauen-hinueber|bauen-auftrag|bauen-waben|bauen-waben-auftrag|bauen-bahn|bauen-kanal|bauen-flug)(\/|$)/.test(
          location.pathname
        ) &&
        (location.protocol === "http:" || location.protocol === "https:")
      ) {
        try {
          const r = await fetch("/ping", { cache: "no-store" });
          if (r.ok) ping = await r.json();
        } catch (e) {}
      }
      G.loadDefault();
      if (!ping || !ping.ok) {
        N.mode = "solo";
        mountSolo();
        return;
      }
      N.addr = ping.addresses || [];
      N.port = ping.port;
      N.host = ping.host || "";
      if (/\/leitung\/?$/.test(location.pathname)) {
        N.mode = "host";
        document.body.classList.add("net-host");
        N.name = "Spielleitung";
        mountHost();
        connect();
        renderPanel();
        G.onView(N.view, "host");
      } else {
        N.mode = "player";
        document.body.classList.add("net-player");
        mountPlayer();
      }
      G.update();
    }
  };
  return NET;
}
function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
