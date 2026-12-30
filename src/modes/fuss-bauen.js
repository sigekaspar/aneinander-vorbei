/* Baumodus der Welt «Zu Fuss» (Normal, Kachel, Wabe): Feld antippen, passende Stücke wählen. Modell und Regeln: src/engine/welt-fuss-bau.js.
   Gezeichnet wird mit der Karte des Spiels; hier kommen nur die Felder zum Antippen und die Leiste unten dazu.
   S_ = Brücke zu welt.js oder waben.js: E, form, svg, vorlage() → Text des offenen Levels, zeige(text), zurueck() */
import { makeBau, ARTEN, LAND, LEUTE, FAHRZEUGE, FORMEN, VERKEHR, hm } from "../engine/welt-fuss-bau.js";
import { lauf, wuerfel } from "../engine/welt-fuss-loeser.js";
import { el, txt } from "../draw/pen.js";
import { esc } from "../ui.js";

const gross = s => s[0].toUpperCase() + s.slice(1),
  SEITE = {
    N: "oben",
    S: "unten",
    W: "links",
    E: "rechts",
    O: "rechts",
    NO: "oben rechts",
    NW: "oben links",
    SO: "unten rechts",
    SW: "unten links"
  },
  DAZU = [
    ["strasse", "🛣 Strasse"],
    ["haus", "🏠 Haus"],
    ["zebra", "🦓 Zebrastreifen"],
    ["nische", "🚪 Hauseingang"],
    ["hindernis", "🚧 Hindernis"]
  ],
  HIND = { baustelle: "Baustelle", abfall: "Abfallsäcke", velo: "Velo", tisch: "Tisch" },
  BILD = {
    Kind: "🧒",
    Rollstuhl: "🧑‍🦽",
    Kinderwagen: "🍼",
    Rollator: "🧓",
    Joggerin: "🏃",
    Auto: "🚗",
    Velo: "🚲",
    Kleinbus: "🚐",
    Töff: "🛵",
    Lastwagen: "🚚"
  },
  /* so viele Minuten mehr als die gefundene Lösung */
  PLUS = { leicht: 4, mittel: 3, schwer: 2 };

/* Ablage auf diesem Gerät; ohne Speicher (z. B. Datei auf dem Handy) bleibt alles, solange das Fenster offen ist */
const ablage = {},
  store = {
    get(k, d) {
      try {
        const v = localStorage.getItem("av5-" + k);
        if (v != null) return v;
      } catch (e) {}
      return ablage[k] ?? d;
    },
    set(k, v) {
      ablage[k] = v;
      try {
        localStorage.setItem("av5-" + k, v);
      } catch (e) {}
    }
  };

/* gespeicherte eigene Karten dieser Form: [{ name, txt }] */
export function fussKarten(form) {
  try {
    return JSON.parse(store.get("fuss-karten-" + form, "[]"));
  } catch (e) {
    return [];
  }
}
export function makeFussBau(S_) {
  const { E, form, svg } = S_,
    B = makeBau(form, E),
    T = E.TILE,
    LISTE = "fuss-karten-" + form,
    ENTWURF = "fuss-entwurf-" + form;
  let an = false,
    M = null,
    wahl = null /* gewähltes Feld "x,y" */,
    teil = "karte" /* karte, leute oder meine */,
    was = "strasse",
    art = "dorfstrasse",
    wunsch = "alle",
    hind = "baustelle",
    offen = null /* Person in Arbeit: [liste, nummer] */,
    zurueck = [],
    stand = null /* { txt, karte, grund } */,
    meldung = "",
    rechnet = false,
    gB = null;
  const karten = () => {
    try {
      return JSON.parse(store.get(LISTE, "[]"));
    } catch (e) {
      return [];
    }
  };
  const box = document.createElement("section");
  box.className = "fbau";
  box.hidden = true;
  box.setAttribute("aria-label", "Zu Fuss bauen");
  document.body.appendChild(box);

  /* ---------- Karte ---------- */
  const eck = k => {
    const [x, y] = B.xy(k);
    if (!B.hex)
      return [
        [x * T, y * T],
        [x * T + T, y * T],
        [x * T + T, y * T + T],
        [x * T, y * T + T]
      ];
    const c = E.center({ x, y });
    return [30, 90, 150, 210, 270, 330].map(a => {
      const w = (a * Math.PI) / 180;
      return [c[0] + (Math.cos(w) * T) / Math.sqrt(3), c[1] + (Math.sin(w) * T) / Math.sqrt(3)];
    });
  };
  const mitte = k => {
    const e = eck(k);
    return [0, 1].map(i => e.reduce((s, p) => s + p[i], 0) / e.length);
  };
  const punkte = k =>
    eck(k)
      .map(p => p.map(v => v.toFixed(1)).join())
      .join(" ");
  function felder() {
    if (gB) gB.remove();
    gB = null;
    if (!an) return;
    /* ganze Karte im Bild; nur wenn die Felder zum Tippen zu klein würden, rollt sie */
    svg.style.setProperty("--fbw", Math.round((svg.viewBox.baseVal.width / T) * 52) + "px");
    gB = el("g", { class: "fbfelder" }, svg);
    B.rand(M).forEach(k => {
      el(
        "polygon",
        {
          points: punkte(k),
          fill: "#fff",
          "fill-opacity": B.hex ? 0.6 : 0.3,
          stroke: "#8a8a8a",
          "stroke-width": 1.2,
          "stroke-dasharray": "6 5"
        },
        gB
      );
      const [x, y] = mitte(k);
      /* hier geht eine Strasse weiter: auffälliger */
      const weiter = Object.keys(B.verlangt(M, k).muss).length > 0;
      txt(gB, x, y + 13, "＋", { size: weiter ? 48 : 32, fill: weiter ? "#d97b00" : "#9a9a9a" });
    });
    if (wahl)
      el(
        "polygon",
        { points: punkte(wahl), fill: "#ffd23a", "fill-opacity": 0.16, stroke: "#e08a00", "stroke-width": 5, "stroke-linejoin": "round" },
        gB
      );
  }
  /* Karte neu zeichnen lassen: die leeren Randfelder als Wiese, damit der Ausschnitt sie zeigt */
  function zeichne() {
    stand = B.text(M);
    const rand = B.rand(M),
      nurKarte = stand.txt
        .split("\n")
        .filter(z => !/^(fahrzeug|verkehr):/.test(z))
        .concat(B.hex ? rand.map(k => `kachel: ${k.replace(",", " ")} Wiese`) : [])
        .join("\n");
    S_.zeige(nurKarte);
    felder();
    store.set(ENTWURF, B.grund(M) + "\n" + personen());
    leiste();
  }
  /* auch das, was noch nicht aufgeht, soll im Entwurf bleiben */
  const personen = () =>
    [...M.fz.map(p => ["fahrzeug", p]), ...M.leute.map(p => ["zufuss", p])]
      .map(
        ([k, p]) =>
          `${k}: ${p.art} | ${p.n} | ${p.weg.join(" → ")} | ${p.bis != null ? hm(p.bis) : ""} | ${p.text || ""}${p.ab ? " | ab " + hm(p.ab) : ""}`
      )
      .concat(M.verkehr === "aus" ? [] : [`verkehr: Auto | a → b | 7:30 | alle ${M.verkehr === "viel" ? 5 : 8} bis 8:00`])
      .join("\n");
  const merke = () => {
    zurueck.push(JSON.stringify(M));
    if (zurueck.length > 60) zurueck.shift();
  };
  const tu = f => {
    merke();
    meldung = "";
    f();
    const [dx, dy] = B.schiebe(M);
    if (wahl && (dx || dy)) {
      const [x, y] = B.xy(wahl);
      wahl = B.schl(x + dx, y + dy);
    }
    zeichne();
  };
  const feldBei = ev => {
    const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(svg.getScreenCTM().inverse()),
      alle = Object.keys(M.T).concat(B.rand(M));
    let best = null,
      weit = T * 0.6;
    alle.forEach(k => {
      const [x, y] = mitte(k),
        d = B.hex ? Math.hypot(p.x - x, p.y - y) : Math.max(Math.abs(p.x - x), Math.abs(p.y - y));
      if (d < weit) ((weit = d), (best = k));
    });
    return best;
  };
  /* vor den Handgriffen des Spiels: beim Bauen gehört die Karte dem Baumodus */
  ["pointerdown", "pointerup", "pointermove", "click"].forEach(e =>
    svg.addEventListener(
      e,
      ev => {
        if (!an) return;
        ev.stopImmediatePropagation();
        if (e !== "click") return;
        const k = feldBei(ev);
        if (!k) return;
        wahl = k;
        teil = "karte";
        if (!(M.T[k] || {}).arme) was = "strasse";
        meldung = "";
        felder();
        leiste();
      },
      true
    )
  );

  /* ---------- kleine Bilder der Stücke ---------- */
  function bild(t) {
    const r = 30,
      o = B.hex ? 34 : 30,
      ecken = B.hex
        ? [30, 90, 150, 210, 270, 330].map(a => [Math.cos((a * Math.PI) / 180) * o, Math.sin((a * Math.PI) / 180) * o])
        : [
            [-r, -r],
            [r, -r],
            [r, r],
            [-r, r]
          ],
      form = ecken.map(p => p.map(v => v.toFixed(1)).join()).join(" "),
      U = d => (B.hex ? E.UV[d] : E.DIR[d]),
      br = d => (E.STREETS[t.ak[d]].w / T) * 2 * r;
    let s = `<polygon points="${form}" fill="${t.land === "Wald" ? "#b9d7a4" : t.land === "Park" ? "#cfe8c4" : "#e6f2da"}" stroke="#777"/>`;
    if (t.land && t.land !== "Wiese")
      s += [
        [-11, -8],
        [10, -4],
        [-2, 11]
      ]
        .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="${t.land === "Wald" ? "#2f8f4e" : "#6cc081"}" stroke="#222"/>`)
        .join("");
    if (t.arme) {
      const zug = (breit, farbe) => {
        if (t.arme.length === 2 && !t.kreisel) {
          const [a, b] = t.arme.map(U);
          return `<path d="M${a[0] * r} ${a[1] * r}Q0 0 ${b[0] * r} ${b[1] * r}" fill="none" stroke="${farbe}" stroke-width="${br(t.arme[0]) + breit}"/>`;
        }
        return (
          t.arme.map(d => `<path d="M0 0L${U(d)[0] * r} ${U(d)[1] * r}" stroke="${farbe}" stroke-width="${br(d) + breit}"/>`).join("") +
          (t.kreisel || t.arme.length === 1
            ? `<circle r="${(t.kreisel ? 19 : 14) + breit / 2}" fill="${farbe}"/>`
            : `<circle r="${Math.max(...t.arme.map(br)) / 2 + breit / 2}" fill="${farbe}"/>`)
        );
      };
      s += `<clipPath id="fbk"><polygon points="${form}"/></clipPath><g clip-path="url(#fbk)">${zug(11, "#e9dfc6")}${zug(1.6, "#222")}${zug(0, "#ececec")}${
        t.kreisel ? '<circle r="7" fill="#9fd3a8" stroke="#222"/>' : ""
      }</g>`;
    }
    return `<svg viewBox="-36 -36 72 72" width="62" height="62" aria-hidden="true">${s}</svg>`;
  }

  /* ---------- Leiste ---------- */
  const knopf = (a, t, ein, zusatz = "") =>
    `<button type="button" class="small${ein ? " ein" : ""}" ${a} aria-pressed="${!!ein}" ${zusatz}>${t}</button>`;
  let vorschlag = [];
  function teilKarte() {
    if (!wahl) return `<p class="fbhin">Tippe auf der Karte ein Feld an: <b>＋</b> für ein neues Stück, eine Strasse zum Ändern.</p>`;
    const t = M.T[wahl],
      strasse = t && t.arme,
      leeren = t ? knopf('data-a="leeren"', "✕ Feld leeren") : "";
    let h = "";
    if (strasse) h += `<div class="fbreihe fbwunsch">${DAZU.map(([k, n]) => knopf(`data-was="${k}"`, n, was === k)).join("")}</div>`;
    if (!strasse || was === "strasse") {
      const nurLand = B.strecke && B.xy(wahl)[1] !== 1;
      vorschlag = B.passend(M, wahl, art);
      const formen = new Set(vorschlag.map(g => g.form)),
        liste = vorschlag.map((g, i) => [g, i]).filter(([g]) => wunsch === "alle" || wunsch === g.form || !formen.has(wunsch));
      if (!nurLand && !B.strecke)
        h += `<div class="fbreihe fbwunsch"><label>Strasse <select data-s="art">${ARTEN.map(
          a => `<option value="${a}"${a === art ? " selected" : ""}>${gross(a)}</option>`
        ).join("")}</select></label>${knopf('data-form="alle"', "Alles", wunsch === "alle")}${Object.entries(FORMEN)
          .filter(([f]) => formen.has(f))
          .map(([f, n]) => knopf(`data-form="${f}"`, n, wunsch === f))
          .join("")}</div>`;
      const stuecke = liste
          .map(([g, i]) => {
            const jetzt = strasse && g.dreh.find(d => B.gleich(d, t) && (!B.strecke || d.art === t.art));
            return `<button type="button" data-stueck="${i}" class="${jetzt ? "ein" : ""}">${bild(jetzt || g.dreh[0])}<span>${B.strecke ? gross(g.art) : FORMEN[g.form]}${jetzt && g.dreh.length > 1 ? " ↻" : ""}</span></button>`;
          })
          .join(""),
        land =
          strasse || (B.strecke && !nurLand)
            ? ""
            : LAND.map(
                l =>
                  `<button type="button" data-land="${l}" class="${t && t.land === l ? "ein" : ""}">${bild({ land: l })}<span>${l}</span></button>`
              ).join("");
      /* wo keine Strasse ankommt, passt zuerst Landschaft */
      h += `<div class="fbstuecke">${Object.keys(B.verlangt(M, wahl).muss).length ? stuecke + land : land + stuecke}</div>`;
      const g = strasse && vorschlag.find(q => q.dreh.some(d => B.gleich(d, t)));
      h += `<div class="fbreihe">${g && g.dreh.length > 1 ? knopf('data-a="drehen"', "↻ Drehen") : ""}${leeren}</div>`;
      return h;
    }
    const [x, y] = B.xy(wahl),
      hier = l => M[l].filter(z => z.x === x && z.y === y);
    if (was === "haus") {
      h += `<div class="fbreihe"><span>Haus an der Strasse:</span>${B.seiten(t)
        .map(d => {
          const o = M.orte.find(q => q.x === x && q.y === y && q.d === d);
          return knopf(`data-haus="${d}"`, `${o ? "✕" : "＋"} ${SEITE[d]}`, o);
        })
        .join("")}</div>`;
      h += hier("orte")
        .map(
          o =>
            `<div class="fbreihe"><label>Name (${SEITE[o.d]}) <input data-name="${esc(o.n)}" value="${esc(o.n)}" maxlength="18" size="14"></label></div>`
        )
        .join("");
    } else if (was === "zebra") {
      const stellen = (B.formVon(t) === "gerade" ? ["M"] : []).concat(t.arme);
      h += `<div class="fbreihe"><span>Zebrastreifen:</span>${stellen
        .map(d =>
          knopf(
            `data-zebra="${d}"`,
            d === "M" ? "Mitte" : SEITE[d],
            hier("zebra").some(z => z.d === d)
          )
        )
        .join("")}</div>`;
    } else {
      const seiten = B.amRand(t),
        /* Richtung der Strasse: −4 = links oder oben */
        quer = d => (B.hex ? Math.abs(E.UV[d][1]) > 0.5 && t.arme.includes("O") : d === "N" || d === "S"),
        stelle = (d, v) => (v === 0 ? "Mitte" : v < 0 ? (quer(d) ? "links" : "oben") : quer(d) ? "rechts" : "unten");
      if (was === "hindernis")
        h += `<div class="fbreihe">${Object.entries(HIND)
          .map(([k, n]) => knopf(`data-hind="${k}"`, n, hind === k))
          .join("")}</div>`;
      h += seiten.length
        ? seiten
            .map(
              d =>
                `<div class="fbreihe"><span>Trottoir ${SEITE[d]}:</span>${[-4, 0, 4]
                  .map(v => {
                    const z = hier(was).find(q => q.d === d && (q.v || 0) === v);
                    return knopf(`data-rand="${d}|${v}"`, stelle(d, v) + (z && z.art ? ": " + HIND[z.art] : ""), z);
                  })
                  .join("")}</div>`
            )
            .join("")
        : `<p class="fbhin">Hier gibt es kein gerades Stück Trottoir. Das geht auf geraden Strassen und an Abzweigungen.</p>`;
    }
    return h;
  }
  function teilLeute() {
    const eine = (l, p, i) => {
      const auf = offen && offen[0] === l && offen[1] === i,
        g = stand.grund[l][i];
      let h = `<div class="fbperson${auf ? " auf" : ""}"><button type="button" class="fbkopf" data-auf="${l}|${i}" aria-expanded="${!!auf}"><b>${BILD[p.art] || ""} ${esc(p.n)}</b> <span>${
        p.weg.length ? esc(p.weg.join(" → ")) : "noch kein Weg"
      }${p.bis != null ? " · bis " + hm(p.bis) : ""}</span>${g ? `<i>⚠ ${esc(g)}</i>` : ""}</button>`;
      if (auf)
        h += `<div class="fbreihe"><label>Name <input data-pname="${l}|${i}" value="${esc(p.n)}" maxlength="16" size="12"></label>${knopf('data-a="wegleer"', "Weg neu")}${knopf('data-a="weg"', "✕ Wegnehmen")}</div>
        <div class="fbreihe"><span>${p.weg.length ? "Weiter nach:" : "Start bei:"}</span>${M.orte
          .filter(o => o.n !== p.weg[p.weg.length - 1])
          .map(o => knopf(`data-ziel="${esc(o.n)}"`, esc(o.n)))
          .join("")}</div>${
          l === "fz"
            ? `<div class="fbreihe"><span>Fährt los:</span>${[0, 3, 6, 10].map(m => knopf(`data-ab="${m}"`, m ? "um " + hm(M.start + m) : "am Anfang", (p.ab ? p.ab - M.start : 0) === m)).join("")}</div>`
            : ""
        }`;
      return h + "</div>";
    };
    if (M.orte.length < 2)
      return `<p class="fbhin">Zuerst braucht es mindestens zwei Häuser: Tippe auf der Karte eine Strasse an und wähle «🏠 Haus».</p>`;
    return `<div class="fbreihe"><span>Zu Fuss dazu:</span>${LEUTE.map(a => knopf(`data-neu="leute|${a}"`, BILD[a] + " " + a)).join("")}</div>
      <div class="fbreihe"><span>Fahrzeug dazu (fährt von selbst):</span>${FAHRZEUGE.map(a => knopf(`data-neu="fz|${a}"`, BILD[a] + " " + a)).join("")}</div>
      <div class="fbpersonen">${M.leute.map((p, i) => eine("leute", p, i)).join("")}${M.fz.map((p, i) => eine("fz", p, i)).join("")}</div>
      <div class="fbreihe"><span>Graue Autos:</span>${Object.entries(VERKEHR)
        .map(([k, n]) => knopf(`data-verkehr="${k}"`, n, M.verkehr === k))
        .join(
          ""
        )}${M.verkehr !== "aus" && !/^verkehr:/m.test(stand.txt) ? "<i>⚠ Dafür braucht es eine durchgehende Strasse mit zwei offenen Enden.</i>" : ""}</div>
      <div class="fbreihe"><span>Zeit:</span>${Object.keys(PLUS)
        .map(s => knopf(`data-stufe="${s}"`, { leicht: "viel", mittel: "normal", schwer: "knapp" }[s], M.stufe === s))
        .join(
          ""
        )}${knopf('data-a="rechne"', rechnet ? "⏳ Ich probiere …" : "⏱ Prüfen und Zeiten setzen", false, rechnet ? "disabled" : "")}</div>`;
  }
  function teilMeine() {
    const l = karten();
    return `<div class="fbreihe"><label>Name der Karte <input data-karte value="${esc(M.name)}" maxlength="40" size="18"></label>${knopf('data-a="sichern"', "💾 Speichern")}</div>
      <div class="fbreihe">${knopf('data-a="neu"', "🆕 Leer beginnen")}${knopf('data-a="vorlage"', "📋 Offenes Level als Anfang")}</div>
      ${
        l.length
          ? l
              .map(
                (k, i) =>
                  `<div class="fbreihe fbkarte"><b>${esc(k.name)}</b>${knopf(`data-oeffnen="${i}"`, "Öffnen")}${knopf(`data-spielen="${i}"`, "▶ Spielen")}${knopf(`data-loeschen="${i}"`, "✕ Löschen")}</div>`
              )
              .join("")
          : `<p class="fbhin">Noch keine gespeicherten Karten auf diesem Gerät. Was du gerade baust, bleibt auch ohne Speichern da.</p>`
      }`;
  }
  function leiste() {
    const gleich = box.dataset.teil === teil && !meldung,
      rolle = (gleich && (box.querySelector(".fbinhalt") || {}).scrollTop) || 0,
      seit = (box.querySelector(".fbstuecke") || {}).scrollLeft || 0;
    box.dataset.teil = teil;
    box.innerHTML = `<div class="fbkopfzeile">${[
      ["karte", "🧩 Karte"],
      ["leute", "🚶 Leute<span class='fbl'> und Fahrzeuge</span>"],
      ["meine", "📁 Meine<span class='fbl'> Karten</span>"]
    ]
      .map(([k, n]) => knopf(`data-teil="${k}"`, n, teil === k))
      .join(
        ""
      )}<span class="fblu"></span>${knopf('data-a="zurueck"', "↶", false, `title="Schritt zurück" aria-label="Schritt zurück" ${zurueck.length ? "" : "disabled"}`)}${knopf('data-a="spielen"', "▶<span class='fbl'> Ausprobieren</span>", false, 'title="Ausprobieren" aria-label="Ausprobieren"')}${knopf('data-a="zu"', "✕", false, 'title="Bauen beenden" aria-label="Bauen beenden"')}</div>
      <div class="fbinhalt">${meldung ? `<p class="fbmeldung" role="status">${esc(meldung)}</p>` : ""}${stand && stand.karte.length ? `<p class="fbmeldung">⚠ ${esc(stand.karte[0])}</p>` : ""}${{ karte: teilKarte, leute: teilLeute, meine: teilMeine }[teil]()}</div>`;
    box.querySelector(".fbinhalt").scrollTop = rolle;
    const s = box.querySelector(".fbstuecke");
    if (s) s.scrollLeft = seit;
    document.body.style.setProperty("--fbh", box.offsetHeight + "px");
  }

  /* ---------- Zeiten ---------- */
  function rechne(danach) {
    const bereit = stand.txt.match(/^zufuss:/gm);
    if (!bereit) {
      meldung = "Es braucht mindestens eine Person zu Fuss mit Start und Ziel.";
      return leiste();
    }
    rechnet = true;
    meldung = "";
    leiste();
    const t = stand.txt,
      ende = Date.now() + 5000,
      gebaut = JSON.stringify(M);
    let best = null,
      gut = 0,
      n = 0;
    const runde = () => {
      if (!an || JSON.stringify(M) !== gebaut) {
        rechnet = false;
        return an && leiste();
      }
      try {
        const q = lauf(t, E, wuerfel(++n));
        if (q.runden) {
          gut++;
          const s = q.leute.concat(q.an).reduce((a, b) => a + b, 0) + q.runden;
          if (!best || s < best.s) best = { ...q, s };
        }
      } catch (e) {
        n = 1e9;
      }
      if (Date.now() < ende && gut < 12 && n < 200) return setTimeout(runde, 0);
      rechnet = false;
      if (!best) {
        meldung =
          "Ich habe keinen Weg gefunden, wie alle ankommen. Oft hilft ein Hauseingang zum Ausweichen, ein Zebrastreifen mehr oder weniger Fahrzeuge.";
        return leiste();
      }
      merke();
      const plus = PLUS[M.stufe] || 3,
        um = {};
      best.K.L.forEach((p, i) => (um["l" + p.name] = best.leute[i] + plus));
      best.W.vehicles.forEach((v, i) => (um["f" + v.person] = best.an[i] + plus));
      M.leute.forEach(p => um["l" + p.n] && (p.bis = um["l" + p.n]));
      M.fz.forEach(p => um["f" + p.n] && (p.bis = um["f" + p.n]));
      meldung = `Es geht auf! Alle sind in ${best.runden} Runden da. Die Zeiten sind gesetzt.`;
      zeichne();
      if (danach) danach();
    };
    setTimeout(runde, 30);
  }

  /* ---------- Knöpfe ---------- */
  const sichern = () => {
    const l = karten(),
      t = B.grund(M) + "\n" + personen(),
      i = l.findIndex(k => k.name === M.name);
    if (i >= 0) l[i] = { name: M.name, txt: t };
    else l.push({ name: M.name, txt: t });
    store.set(LISTE, JSON.stringify(l));
    meldung = `«${M.name}» ist auf diesem Gerät gespeichert.`;
  };
  const spiele = () => {
    const f = [...stand.grund.fz, ...stand.grund.leute].filter(Boolean);
    if (!/^zufuss:/m.test(stand.txt)) {
      teil = "leute";
      meldung = f[0] || "Zum Ausprobieren braucht es mindestens eine Person zu Fuss mit Start und Ziel.";
      return leiste();
    }
    schliesse();
    /* Waben: Wiese hinter die Häuser, damit sie ganz im Bild sind */
    const hinten = B.hex ? new Set(M.orte.map(o => B.schl(o.x + E.DIR[o.d][0], o.y + E.DIR[o.d][1])).filter(k => !M.T[k])) : [];
    S_.zeige([stand.txt, ...[...hinten].map(k => `kachel: ${k.replace(",", " ")} Wiese`)].join("\n"), true);
  };
  const oeffne = t => {
    merke();
    M = B.lies(t);
    B.schiebe(M);
    wahl = offen = null;
    meldung = "";
    zeichne();
  };
  const AKT = {
    zurueck() {
      if (!zurueck.length) return;
      M = JSON.parse(zurueck.pop());
      if (wahl && !M.T[wahl] && !B.rand(M).includes(wahl)) wahl = null;
      if (offen && !M[offen[0]][offen[1]]) offen = null;
      meldung = "";
      zeichne();
    },
    spielen: spiele,
    zu() {
      schliesse();
      S_.zurueck();
    },
    leeren: () => {
      const n = Object.keys(M.T).length,
        k = wahl;
      tu(() => B.leere(M, k));
      if (Object.keys(M.T).length === n) {
        zurueck.pop();
        meldung = B.strecke ? "Die Strasse lässt sich nur an den Enden kürzen." : "Ein Stück Strasse muss bleiben.";
        leiste();
      } else if (!B.rand(M).includes(wahl)) {
        wahl = null;
        felder();
        leiste();
      }
    },
    drehen() {
      const g = vorschlag.find(q => q.dreh.some(d => B.gleich(d, M.T[wahl]))),
        i = g.dreh.findIndex(d => B.gleich(d, M.T[wahl]));
      tu(() => B.lege(M, wahl, g.dreh[(i + 1) % g.dreh.length]));
    },
    weg: () =>
      tu(() => {
        M[offen[0]].splice(offen[1], 1);
        offen = null;
      }),
    wegleer: () => tu(() => (M[offen[0]][offen[1]].weg = [])),
    rechne: () => rechne(),
    sichern() {
      sichern();
      leiste();
    },
    neu() {
      merke();
      M = B.neu();
      wahl = offen = null;
      teil = "karte";
      meldung = "Neue Karte. Mit ↶ kommt die alte zurück.";
      zeichne();
    },
    vorlage() {
      oeffne(S_.vorlage());
      M.name = (M.name.replace(/^(Normal|Kachel|Wabe) \d+: /, "") + " (eigene)").slice(0, 40);
      teil = "karte";
      zeichne();
    }
  };
  box.addEventListener("click", ev => {
    const b = ev.target.closest("button");
    if (!b) return;
    const d = b.dataset,
      neu = f => {
        meldung = "";
        f();
        leiste();
      };
    if (d.a) AKT[d.a]();
    else if (d.teil) neu(() => (teil = d.teil));
    else if (d.was) neu(() => (was = d.was));
    else if (d.form) neu(() => (wunsch = d.form));
    else if (d.hind) neu(() => (hind = d.hind));
    else if (d.stueck) {
      const g = vorschlag[+d.stueck],
        t = M.T[wahl],
        i = g.dreh.findIndex(q => B.gleich(q, t) && (!B.strecke || q.art === t.art));
      /* noch einmal antippen dreht */
      if (i >= 0 && g.dreh.length < 2) return;
      tu(() => B.lege(M, wahl, g.dreh[(i + 1) % g.dreh.length]));
    } else if (d.land) tu(() => B.lege(M, wahl, { land: d.land }));
    else if (d.haus) tu(() => B.haus(M, wahl, d.haus));
    else if (d.zebra) tu(() => B.schalte(M, "zebra", wahl, { d: d.zebra }));
    else if (d.rand) {
      const [s, v] = d.rand.split("|");
      tu(() => B.schalte(M, was, wahl, { d: s, v: +v, ...(was === "hindernis" ? { art: hind } : {}) }));
    } else if (d.neu) {
      const [l, a] = d.neu.split("|");
      tu(() => (offen = [l, B.dazu(M, l, a)]));
    } else if (d.auf) {
      const [l, i] = d.auf.split("|");
      neu(() => (offen = offen && offen[0] === l && offen[1] === +i ? null : [l, +i]));
    } else if (d.ziel) tu(() => M[offen[0]][offen[1]].weg.push(d.ziel));
    else if (d.ab)
      tu(() => {
        const p = M.fz[offen[1]];
        if (+d.ab) p.ab = M.start + +d.ab;
        else delete p.ab;
      });
    else if (d.verkehr) tu(() => (M.verkehr = d.verkehr));
    else if (d.stufe) tu(() => (M.stufe = d.stufe));
    else if (d.oeffnen) {
      oeffne(karten()[+d.oeffnen].txt);
      teil = "karte";
      leiste();
    } else if (d.spielen) {
      oeffne(karten()[+d.spielen].txt);
      spiele();
    } else if (d.loeschen) {
      if (b.dataset.sicher) {
        const l = karten();
        l.splice(+d.loeschen, 1);
        store.set(LISTE, JSON.stringify(l));
        leiste();
      } else {
        b.dataset.sicher = 1;
        b.textContent = "Wirklich löschen?";
      }
    }
  });
  box.addEventListener("change", ev => {
    const e = ev.target,
      d = e.dataset;
    if (d.s === "art") {
      art = e.value;
      meldung = "";
      leiste();
    } else if (d.name) {
      const n = e.value;
      tu(() => {
        if (n !== d.name && !B.umbenennen(M, d.name, n)) meldung = "Dieser Name geht nicht oder ist schon vergeben.";
      });
    } else if (d.pname) {
      const [l, i] = d.pname.split("|"),
        n = e.value.replace(/[|:→]/g, " ").trim();
      tu(() => {
        if (!n || [...M.fz, ...M.leute].some(p => p !== M[l][+i] && p.n === n)) meldung = "Dieser Name geht nicht oder ist schon vergeben.";
        else M[l][+i].n = n;
      });
    } else if ("karte" in d) {
      const n = e.value.replace(/\n/g, " ").trim();
      if (n) tu(() => (M.name = n));
    }
  });
  box.addEventListener("keydown", ev => {
    ev.stopPropagation();
    if (ev.key === "Enter" && ev.target.tagName === "INPUT") ev.target.blur();
  });

  /* ---------- auf und zu ---------- */
  function oeffnen() {
    if (an) return;
    an = true;
    if (!M) {
      const t = store.get(ENTWURF, "");
      try {
        M = t ? B.lies(t) : B.neu();
        if (!Object.values(M.T).some(q => q.arme)) M = B.neu();
      } catch (e) {
        M = B.neu();
      }
      B.schiebe(M);
    }
    document.body.classList.add("fussbau");
    box.hidden = false;
    zeichne();
  }
  function schliesse() {
    an = false;
    rechnet = false;
    box.hidden = true;
    document.body.classList.remove("fussbau");
    felder();
  }
  return { oeffnen, an: () => an, stand: () => stand };
}
