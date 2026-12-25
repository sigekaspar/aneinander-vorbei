/* Fussgängerwelt (Test, 25.12.2026): eine Figur nach der anderen mit den Pfeiltasten steuern, Schritt für Schritt. Regeln: src/engine/fuss.js.
   Schon gesteuerte Figuren gehen ihren Weg gleichzeitig mit. Am Schluss sieht man alle zusammen. */
import * as G from "../engine/fuss.js";
import { SCHULWEG as L } from "../levels/fuss-schulweg.js";
import { zeichneQuartier, zeichneFigur, U } from "../draw/fuss.js";
import { NS, PCOL, INK, C, el, txt, clockSvg } from "../draw/pen.js";
import { esc, fmt, fmtDigi, ding, fanfare, honk, tick, uff } from "../ui.js";

const TAKT = 45 /* Millisekunden pro Takt beim Steuern */,
  TAKT_SCHLUSS = 38,
  TASTEN = { ArrowRight: 0, ArrowLeft: 1, ArrowDown: 2, ArrowUp: 3, " ": G.WARTEN },
  farbe = i => PCOL[[0, 1, 4, 3][i]];

export function start(root) {
  const K = G.vorbereiten(L),
    F = K.F,
    alle = F.map((f, i) => i);
  let spuren = {} /* fertig gesteuerte Figuren */,
    teile = {} /* angefangene Wege */,
    wahl = 0,
    spur = [],
    Z,
    phase = "steuern" /* steuern | schluss | ende | fest */,
    laeuft = false,
    taste = null,
    gehalten = null,
    meldung = null /* { art: "wand" | "wer", j } */,
    fest = [],
    lang = false,
    still = 0,
    rest = 0,
    zuletzt = 0;
  document.body.classList.add("fuss");
  root.innerHTML = `<header class="bar"><h1>${esc(L.name)}</h1><div class="clockbox"><span id="fuuhr"></span><b id="fuzeit" class="digi"></b></div></header>
  <div class="fuwelt"><div class="box fukarte" id="fukarte"></div><div class="fuseite">
  <section class="box futext" id="futext" aria-live="polite"></section>
  <div class="fupad" id="fupad"><button type="button" data-a="zurueck" aria-label="Schritt zurück">↶<small>zurück</small></button><button type="button" data-r="3" aria-label="nach oben">▲</button><button type="button" data-r="4" aria-label="warten">Ⅱ<small>warten</small></button><button type="button" data-r="1" aria-label="nach links">◀</button><button type="button" data-r="2" aria-label="nach unten">▼</button><button type="button" data-r="0" aria-label="nach rechts">▶</button></div>
  <div class="fuknopf" id="fuknopf"></div><div class="fuleute" id="fuleute"></div></div></div>`;
  const $ = id => document.getElementById(id),
    face = clockSvg(16),
    svg = document.createElementNS(NS, "svg");
  $("fuuhr").appendChild(face);
  svg.setAttribute("viewBox", `0 0 ${K.B * U} ${K.H * U}`);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Karte vom Schulweg");
  $("fukarte").appendChild(svg);
  const { autos } = zeichneQuartier(svg, K, farbe),
    gWeg = el("g", {}, svg),
    gLeute = el("g", {}, svg),
    gOben = el("g", {}, svg),
    leute = F.map((f, i) => zeichneFigur(gLeute, f, farbe(i))),
    winkel = F.map(() => -90),
    mitte = (i, x, y) => [(x + F[i].breit / 2) * U, (y + F[i].breit / 2) * U],
    n = i => esc(F[i].name),
    breit = i => (F[i].breit === 1 ? "1 Feld breit" : F[i].breit + " Felder breit"),
    mitSpur = () => ({ ...spuren, [wahl]: spur }),
    ort = i => {
      const f = Z.f[i],
        u = Math.min(1, (Z.t + rest - f.t0) / F[i].takte);
      return mitte(i, f.vx + (f.x - f.vx) * u, f.vy + (f.y - f.vy) * u);
    };

  /* ---------- Ablauf ---------- */
  /* Figur i steuern; schon gemachte Schritte von vorne nachrechnen */
  function steuere(i, schritte = []) {
    wahl = i;
    spur = schritte;
    delete spuren[i];
    delete teile[i];
    phase = "steuern";
    laeuft = false;
    taste = meldung = null;
    rest = 0;
    Z = G.neu(K, [...Object.keys(spuren).map(Number), i]);
    const f = Z.f[i];
    for (let k = 0; k < 4000 && f.an == null && !(f.k >= spur.length && G.bereit(K, Z, i)); k++) G.takt(K, Z, mitSpur());
    zeige();
  }
  function waehle(i) {
    if (phase === "steuern" && i === wahl) return;
    if (phase === "steuern" && spur.length) teile[wahl] = spur;
    steuere(i, teile[i] || []);
  }
  const neu = () => {
    spuren = {};
    teile = {};
    steuere(0);
  };
  function druecke(r) {
    if (phase !== "steuern") return;
    if (laeuft) {
      taste = r;
      return;
    }
    const f = Z.f[wahl];
    if (r < 4) {
      const x = f.x + G.RICHT[r][0],
        y = f.y + G.RICHT[r][1],
        j = K.passt(wahl, x, y) ? G.wer(K, Z, wahl, x, y) : -1;
      if (!K.passt(wahl, x, y) || j >= 0) {
        const m =
          j >= 0
            ? { art: "wer", j }
            : { art: "wand", treppe: F[wahl].keineTreppe && K.felder(wahl, x, y).some(([a, b]) => K.feld(a, b) === "S") };
        if (!meldung || meldung.art !== m.art || meldung.j !== m.j) {
          if (j >= 0) honk();
          meldung = m;
          zeige();
        }
        return;
      }
    }
    spur.push(r);
    laeuft = true;
    if (meldung) {
      meldung = null;
      zeige();
    }
  }
  function zurueck() {
    if (phase !== "steuern" || laeuft || !spur.length) return;
    steuere(wahl, spur.slice(0, -1));
    tick();
  }
  function angekommen() {
    ding();
    spuren[wahl] = spur;
    laeuft = false;
    taste = gehalten = null;
    const i = alle.find(j => !spuren[j]);
    if (i != null) return steuere(i, teile[i] || []);
    /* alle zusammen von vorne */
    phase = "schluss";
    wahl = -1;
    Z = G.neu(K, alle);
    still = rest = 0;
    zeige();
  }
  function einTakt() {
    if (phase === "schluss") {
      const vor = Z.f.filter(f => f.an != null).length;
      still = G.takt(K, Z, spuren) ? 0 : still + 1;
      const da = Z.f.filter(f => f.an != null).length;
      if (da > vor) {
        ding();
        leuteZeigen();
      }
      if (da === K.n) {
        phase = "ende";
        fanfare();
        zeige();
      } else if (still > 18) {
        phase = "fest";
        fest = alle.filter(i => Z.f[i].an == null);
        uff();
        zeige();
      }
      return;
    }
    G.takt(K, Z, mitSpur());
    const f = Z.f[wahl];
    if (f.an != null) return angekommen();
    if (f.grund === "steht" && f.k < spur.length) {
      /* jemand ist im selben Moment auf dieses Feld gegangen: der Schritt gilt nicht, die Zeit geht zurück */
      const j = f.auf;
      steuere(wahl, spur.slice(0, -1));
      gehalten = null;
      meldung = { art: "wer", j };
      honk();
      zeige();
      return;
    }
    if (f.k >= spur.length && G.bereit(K, Z, wahl)) {
      laeuft = false;
      leuteZeigen();
      const r = taste ?? gehalten;
      taste = null;
      if (r != null) druecke(r);
    }
  }
  function bild(now) {
    if (!document.body.contains(svg)) return;
    requestAnimationFrame(bild);
    const dt = Math.min(200, now - zuletzt);
    zuletzt = now;
    if (laeuft || phase === "schluss") {
      rest += dt / (phase === "schluss" ? TAKT_SCHLUSS : TAKT);
      while (rest >= 1 && (laeuft || phase === "schluss")) {
        rest -= 1;
        einTakt();
      }
      if (!laeuft && phase !== "schluss") rest = 0;
      uhr();
    }
    svg.dataset.geht = laeuft ? 1 : 0;
    zeichne(now, dt);
  }

  /* ---------- Eingabe ---------- */
  window.addEventListener("keydown", ev => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.key in TASTEN) {
      ev.preventDefault();
      lang = ev.repeat;
      druecke(TASTEN[ev.key]);
    } else if (ev.key === "Backspace") {
      ev.preventDefault();
      zurueck();
    } else if (ev.key >= "1" && ev.key <= String(K.n)) waehle(+ev.key - 1);
  });
  /* Nach langem Drücken sofort anhalten; kurze, schnelle Tipper bleiben gemerkt */
  window.addEventListener("keyup", ev => {
    if (lang && TASTEN[ev.key] === taste) taste = null;
    lang = false;
  });
  const pad = $("fupad");
  pad.addEventListener("pointerdown", ev => {
    const b = ev.target.closest("[data-r]");
    if (!b) return;
    ev.preventDefault();
    druecke(+b.dataset.r);
    const r = +b.dataset.r;
    clearTimeout(pad.warte);
    pad.warte = setTimeout(() => {
      gehalten = r;
      if (!laeuft) druecke(r);
    }, 260);
  });
  ["pointerup", "pointercancel", "blur"].forEach(e =>
    window.addEventListener(e, () => {
      clearTimeout(pad.warte);
      gehalten = null;
    })
  );
  pad.addEventListener("contextmenu", ev => ev.preventDefault());
  root.addEventListener("click", ev => {
    const b = ev.target.closest("button");
    if (!b) return;
    if (ev.detail) b.blur();
    /* Tastatur-Klick auf einen Pfeilknopf (Enter) */
    if (b.dataset.r != null && !ev.detail) druecke(+b.dataset.r);
    else if (b.dataset.i != null) waehle(+b.dataset.i);
    else if (b.dataset.a === "zurueck") zurueck();
    else if (b.dataset.a === "neu") neu();
    else if (b.dataset.a === "vorne") steuere(wahl);
    else if (b.dataset.a === "nochmals") {
      phase = "schluss";
      Z = G.neu(K, alle);
      still = rest = 0;
      zeige();
    }
  });

  /* ---------- Anzeige ---------- */
  function uhr() {
    const m = L.start + Math.floor(Z.t / G.MIN);
    $("fuzeit").textContent = fmtDigi(m);
    if (face.setTime) face.setTime(m);
  }
  const zuBreit = () => meldung && meldung.art === "wer" && F[wahl].breit + F[meldung.j].breit > 3;
  function text() {
    if (phase === "schluss") return `<h2>Jetzt gehen alle zusammen.</h2><p>Schaut zu, ob euer Plan aufgeht.</p>`;
    if (phase === "fest")
      return `<h2>${fest.map(n).join(" und ")} stecken fest.</h2><p>Tippt eine dieser Figuren an und steuert sie neu.</p>`;
    if (phase === "ende") {
      const w = G.verloren(K, Z),
        gut = alle.every(i => G.puenktlich(K, Z, i)),
        s = 1 + (gut ? 1 : 0) + (gut && w <= L.beste + 4 ? 1 : 0);
      return `<h2><span class="fust">${"★".repeat(s)}${"☆".repeat(3 - s)}</span> ${s === 3 ? "Super abgesprochen!" : gut ? "Alle sind rechtzeitig da." : "Alle sind da, aber nicht alle rechtzeitig."}</h2><p>Zusammen habt ihr <b>${w} Minuten</b> verloren.${s < 3 ? ` Es geht mit ${L.beste}. Tippt eine Figur an, um nur sie neu zu steuern.` : ""}</p>`;
    }
    if (meldung && meldung.art === "wer") {
      const j = meldung.j;
      return zuBreit()
        ? `<h2>Hier kommen ${n(wahl)} und ${n(j)} nicht aneinander vorbei!</h2><p>Zusammen sind sie 4 Felder breit, der Weg höchstens 3. ${n(wahl)} muss ganz zur Seite, zum Beispiel an einen <b class="fugruen">grünen Platz</b>, und dort warten.</p>`
        : `<h2>${n(j)} steht im Weg.</h2><p>Geht daneben vorbei, wartet oder macht Platz.</p>`;
    }
    if (meldung)
      return `<h2>Hier geht es nicht durch.</h2><p>${meldung.treppe ? `${n(wahl)} kann die Treppe nicht nehmen. Nehmt die Rampe.` : `${n(wahl)} ist ${breit(wahl)}.`}</p>`;
    const fertig = Object.keys(spuren).map(Number);
    return `<h2><span style="color:${farbe(wahl)}">●</span> Steuert ${n(wahl)} zum Fähnchen: ${esc(F[wahl].ort)}</h2><p>${
      fertig.length
        ? `${fertig.map(n).join(" und ")} ${fertig.length > 1 ? "gehen" : "geht"} gleichzeitig den eigenen Weg. Kommt aneinander vorbei!`
        : "Ein Druck auf einen Pfeil ist ein Schritt. Warten geht auch mit der Leertaste. Die Zeit läuft nur, wenn ihr drückt."
    }</p>`;
  }
  function leuteZeigen() {
    $("fuleute").innerHTML = F.map((f, i) => {
      const q = Z.f[i],
        da = q.an != null,
        gut = da && G.puenktlich(K, Z, i),
        st =
          phase === "steuern" && i === wahl
            ? "steuert ihr"
            : da
              ? `${gut ? "✓ da um" : "zu spät:"} ${fmt(L.start + G.minuten(q.an))}`
              : q.grund === "steht"
                ? `wartet auf ${n(q.auf)}`
                : q.da
                  ? "geht mit"
                  : teile[i]
                    ? "angefangen"
                    : "kommt noch";
      return `<button type="button" class="fukind${da ? (gut ? " gut" : " spaet") : ""}" data-i="${i}" aria-pressed="${phase === "steuern" && wahl === i}" style="--pc:${farbe(i)}"><b>${n(i)}</b><span class="fubreit">${esc(f.was)}, ${breit(i)}</span><span>${esc(f.ort)}<br>bis ${fmt(f.bis)}</span><em>${st}</em></button>`;
    }).join("");
  }
  function zeige() {
    uhr();
    leuteZeigen();
    $("futext").innerHTML = text();
    $("futext").className = "box futext" + ((meldung && meldung.art === "wer") || phase === "fest" ? " fest" : "");
    pad.style.display = phase === "steuern" ? "" : "none";
    $("fuknopf").innerHTML =
      phase === "ende"
        ? `<button type="button" class="go" data-a="neu">Neues Spiel</button><button type="button" data-a="nochmals">Nochmals anschauen</button>`
        : phase === "steuern"
          ? `<button type="button" class="small" data-a="vorne">${n(wahl)} von vorne</button><button type="button" class="small" data-a="neu">Alles von vorne</button>`
          : "";
    wege();
  }
  /* Wege der anderen als feine Punkte, und die Plätze zum Ausweichen, wenn es nicht geht */
  function wege() {
    gWeg.innerHTML = "";
    if (phase === "ende") return;
    alle.forEach(i => {
      if (!spuren[i]) return;
      let [x, y] = F[i].start;
      const pts = [mitte(i, x, y)];
      spuren[i].forEach(r => {
        if (r === G.WARTEN) return;
        x += G.RICHT[r][0];
        y += G.RICHT[r][1];
        pts.push(mitte(i, x, y));
      });
      el(
        "polyline",
        {
          points: pts.map(p => p.map(v => v + (i - 1.5) * 2.4)).join(" "),
          fill: "none",
          stroke: farbe(i),
          "stroke-width": 3,
          "stroke-dasharray": "2 7",
          "stroke-linecap": "round",
          opacity: 0.75
        },
        gWeg
      );
    });
    if (zuBreit())
      [
        [5, 10],
        [12, 8],
        [4, 23]
      ].forEach(([x, y]) =>
        el(
          "rect",
          {
            x: x * U + 2,
            y: y * U + 2,
            width: 2 * U - 4,
            height: 2 * U - 4,
            rx: 5,
            fill: C.grn,
            "fill-opacity": 0.35,
            stroke: "#2c8549",
            "stroke-width": 4
          },
          gWeg
        )
      );
  }
  function zeichne(now, dt) {
    gOben.innerHTML = "";
    autos.forEach((g, k) => {
      const a = Z.autos[k],
        x = a.x - G.AUTOLANG / 2;
      a.sx = a.sx == null || Math.abs(a.sx - x) > 3 ? x : a.sx + (x - a.sx) * Math.min(1, dt / 60);
      g.setAttribute("transform", a.spur ? `translate(${(K.B - a.sx) * U} ${16.3 * U}) rotate(180)` : `translate(${a.sx * U} ${18.7 * U})`);
    });
    F.forEach((f, i) => {
      const q = Z.f[i],
        g = leute[i].g;
      g.style.display = q.an != null ? "none" : "";
      g.style.opacity = q.da ? 1 : 0.3;
      if (q.an != null) return;
      const [x, y] = ort(i),
        dreht = q.x !== q.vx || q.y !== q.vy;
      if (dreht || q.t0 < 0) {
        const soll = dreht ? (Math.atan2(q.y - q.vy, q.x - q.vx) * 180) / Math.PI : -90,
          dreh = ((soll - winkel[i] + 540) % 360) - 180;
        winkel[i] += dreh * Math.min(1, dt / 110);
      }
      const geht = (laeuft || phase === "schluss") && q.da && dreht && !q.grund;
      g.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${winkel[i].toFixed(1)})`);
      leute[i].schritt(geht ? Math.sin(now / 90) : 0);
      const r = f.breit * U * 0.62 + 3;
      if (i === wahl && phase === "steuern")
        el("circle", { cx: x, cy: y, r: r + 1.5 * Math.sin(now / 220), fill: "none", stroke: farbe(i), "stroke-width": 3 }, gOben);
      if ((meldung && meldung.art === "wer" && (i === wahl || i === meldung.j)) || (phase === "fest" && fest.includes(i)))
        blase(x, y - r - 5, "!", "#cf2059");
      else if (q.grund === "luege") blase(x, y - r - 5, "luege", INK);
      else if (q.da) {
        const w = f.name.length * 6.2 + 9;
        el(
          "rect",
          { x: x - w / 2, y: y - r - 12, width: w, height: 14, rx: 7, fill: "#fff", stroke: farbe(i), "stroke-width": 1.6 },
          gOben
        );
        txt(gOben, x, y - r - 1.2, f.name, { size: 12 });
      }
    });
  }
  function blase(x, y, s, col) {
    const w = s.length * 7 + 14;
    el("rect", { x: x - w / 2, y: y - 14, width: w, height: 18, rx: 9, fill: "#fff", stroke: col, "stroke-width": 2 }, gOben);
    txt(gOben, x, y, s, { size: 15, bold: 1, fill: col });
  }
  neu();
  requestAnimationFrame(bild);
}
