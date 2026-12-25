/* Fussgängerwelt (Test, 25.12.2026): Die Spielenden schicken jede Figur selbst. Regeln: src/engine/fuss.js.
   Bedienung: Figur antippen, Ort antippen, «Los». Passen zwei nicht aneinander vorbei, hält die Uhr. */
import * as G from "../engine/fuss.js";
import { SCHULWEG as L } from "../levels/fuss-schulweg.js";
import { zeichneQuartier, zeichneFigur, U } from "../draw/fuss.js";
import { NS, PCOL, INK, el, txt, clockSvg } from "../draw/pen.js";
import { esc, fmt, fmtDigi, ding, fanfare, honk, tick } from "../ui.js";

const MIN_MS = 850 /* so lange dauert eine Spielminute */,
  TAKT = MIN_MS / G.MIN,
  farbe = i => PCOL[[0, 1, 4, 3][i]];

export function start(root) {
  const K = G.vorbereiten(L),
    F = K.F;
  let Z,
    laeuft = false,
    ende = false,
    halt = null,
    wahl = 0,
    rest = 0,
    zuletzt = 0,
    erklaert = false;
  document.body.classList.add("fuss");
  root.innerHTML = `<header class="bar"><h1>${esc(L.name)}</h1><div class="clockbox"><span id="fuuhr"></span><b id="fuzeit" class="digi"></b></div></header>
  <div class="fuwelt"><div class="box fukarte" id="fukarte"></div><div class="fuseite">
  <section class="box futext" id="futext" aria-live="polite"></section><div class="fuknopf" id="fuknopf"></div><div class="fuleute" id="fuleute"></div></div></div>`;
  const $ = id => document.getElementById(id),
    face = clockSvg(16),
    svg = document.createElementNS(NS, "svg");
  $("fuuhr").appendChild(face);
  svg.setAttribute("viewBox", `0 0 ${K.B * U} ${K.H * U}`);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Karte vom Schulweg");
  $("fukarte").appendChild(svg);
  const { autos } = zeichneQuartier(svg, K, farbe),
    gFeld = el("g", {}, svg),
    gWeg = el("g", {}, svg),
    gLeute = el("g", {}, svg),
    gOben = el("g", {}, svg),
    leute = F.map((f, i) => zeichneFigur(gLeute, f, farbe(i))),
    winkel = F.map(() => -90);

  const mitte = (i, x, y) => [(x + F[i].breit / 2) * U, (y + F[i].breit / 2) * U],
    ort = i => {
      const f = Z.f[i],
        u = Math.min(1, (Z.t + rest / TAKT - f.t0) / F[i].takte);
      return mitte(i, f.vx + (f.x - f.vx) * u, f.vy + (f.y - f.vy) * u);
    },
    da = i => Z.f[i].an != null,
    ohnePlan = () => F.findIndex((f, i) => !da(i) && !Z.f[i].plan && !Z.f[i].bleibt);

  function neu() {
    Z = G.neu(K);
    laeuft = ende = false;
    halt = null;
    wahl = 0;
    rest = 0;
    zeige();
  }

  /* ---------- Wie heisst der Ort, wo es eng ist? ---------- */
  function wo(i, j) {
    const a = Z.f[i],
      felder = [...K.felder(i, a.x, a.y), ...K.felder(j, Z.f[j].x, Z.f[j].y)],
      art = felder.map(([x, y]) => K.feld(x, y)),
      eng = Math.min(...felder.map(([x, y]) => G.breite(K, x, y)));
    if (art.includes("Z")) return ["mitten auf dem Zebrastreifen", 3];
    if (art.includes("R") || art.includes("B")) return ["auf der Rampe", 2];
    if (art.includes("S")) return ["auf der Treppe", 2];
    if (art.includes("N")) return ["beim Hauseingang", 3];
    return eng < 3 ? ["bei der Baustelle", 2] : ["auf dem Trottoir", 3];
  }
  const felderWort = n => (n === 1 ? "1 Feld" : n + " Felder");

  /* ---------- Ablauf ---------- */
  function los() {
    if (ende) return neu();
    if (!Z.f.some(f => f.an == null && f.plan)) return;
    laeuft = true;
    halt = null;
    wahl = -1;
    erklaert = true;
    G.losgehen(K, Z);
    tick();
    zeige();
  }
  function stopp(h) {
    laeuft = false;
    halt = h || { art: "hand" };
    Z.f.forEach(f => (f.bleibt = false));
    wahl = halt.i ?? -1;
    if (halt.art === "fest") {
      honk();
      if (!Z.f[halt.j].plan || F[halt.j].breit < F[halt.i].breit) wahl = halt.j;
    } else if (h) tick();
    zeige();
  }
  function bild(now) {
    if (!document.body.contains(svg)) return;
    requestAnimationFrame(bild);
    const dt = Math.min(200, now - zuletzt);
    zuletzt = now;
    if (laeuft) {
      rest += dt;
      while (laeuft && rest >= TAKT) {
        rest -= TAKT;
        const vorher = Z.f.map(f => f.an),
          h = G.schritt(K, Z);
        if (Z.f.some((f, i) => f.an != null && vorher[i] == null)) {
          ding();
          leuteZeigen();
        }
        if (G.fertig(Z)) {
          laeuft = false;
          ende = true;
          halt = null;
          fanfare();
          zeige();
        } else if (h) stopp(h);
      }
      uhr();
      wege();
    }
    zeichne(now, dt);
  }
  function schicke(i, plan) {
    G.schicke(K, Z, i, plan);
    Z.f[i].bleibt = !plan;
    ding();
    /* vor dem ersten Los reihum: jede Figur bekommt ihren Weg */
    if (Z.t === 0) wahl = ohnePlan();
    zeige();
  }

  /* ---------- Antippen ---------- */
  svg.addEventListener("click", ev => {
    if (ende) return;
    const r = svg.getScreenCTM().inverse(),
      p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(r);
    /* Fähnchen der gewählten Figur zuerst: dort steht am Anfang oft jemand anderes */
    if (!laeuft && wahl >= 0) {
      const z = F[wahl].ziel,
        [zx, zy] = mitte(wahl, ...z);
      if (Math.hypot(p.x - zx, p.y - zy) < 1.3 * U) return schicke(wahl, z);
    }
    let nah = -1,
      d = 1.35 * U;
    F.forEach((f, i) => {
      if (da(i)) return;
      const [x, y] = ort(i),
        q = Math.hypot(p.x - x, p.y - y) - (f.breit - 1) * U * 0.4;
      if (q < d) {
        d = q;
        nah = i;
      }
    });
    if (nah >= 0 && nah !== wahl) {
      if (laeuft) stopp(null);
      wahl = nah;
      zeige();
      return;
    }
    if (laeuft || wahl < 0 || nah === wahl) return;
    const i = wahl,
      d0 = K.fest(i, [Z.f[i].x, Z.f[i].y]);
    let best = null,
      bd = 2.2 * U;
    for (let y = 0; y < K.H; y++)
      for (let x = 0; x < K.B; x++) {
        if (d0[y * K.B + x] <= 0 || K.aufZebra(i, x, y)) continue;
        const [mx, my] = mitte(i, x, y),
          q = Math.hypot(p.x - mx, p.y - my);
        if (q < bd) {
          bd = q;
          best = [x, y];
        }
      }
    if (best) schicke(i, best);
  });
  root.addEventListener("click", ev => {
    const b = ev.target.closest("button");
    if (!b) return;
    if (b.dataset.i != null) {
      if (da(+b.dataset.i) || ende) return;
      if (laeuft) stopp(null);
      wahl = +b.dataset.i;
      zeige();
    } else if (b.dataset.a === "los") los();
    else if (b.dataset.a === "halt") stopp(null);
    else if (b.dataset.a === "neu") neu();
    else if (b.dataset.a === "ziel") schicke(wahl, F[wahl].ziel);
    else if (b.dataset.a === "bleib") schicke(wahl, null);
  });

  /* ---------- Anzeige ---------- */
  function uhr() {
    const m = L.start + Math.floor(Z.t / G.MIN);
    $("fuzeit").textContent = fmtDigi(m);
    if (face.setTime) face.setTime(m);
  }
  function text() {
    if (ende) {
      const w = G.wartezeit(K, Z),
        alle = F.every((f, i) => G.puenktlich(K, Z, i)),
        n = 1 + (alle ? 1 : 0) + (alle && w <= L.beste + 2 ? 1 : 0);
      return `<h2><span class="fust">${"★".repeat(n)}${"☆".repeat(3 - n)}</span> ${n === 3 ? "Super abgesprochen!" : alle ? "Alle sind rechtzeitig da." : "Alle sind da, aber nicht alle rechtzeitig."}</h2><p>Zusammen habt ihr <b>${w} Minuten</b> verloren. ${Z.staus ? `${Z.staus === 1 ? "Einmal" : Z.staus + "-mal"} standet ihr euch im Weg. ` : ""}${n < 3 ? `Es geht mit ${L.beste}.` : ""}</p>`;
    }
    if (laeuft) return `<h2>Alle sind unterwegs.</h2><p>Tippt eine Figur an, wenn sie anders gehen soll. Dann hält die Uhr.</p>`;
    const n = i => esc(F[i].name),
      frage = wahl >= 0 ? `<b style="color:${farbe(wahl)}">●</b> <b>${n(wahl)}</b>: Tippe auf die Karte, wohin.` : "Tippt eine Figur an.";
    if (halt && halt.art === "fest") {
      const [ortName, platz] = wo(halt.i, halt.j),
        zus = F[halt.i].breit + F[halt.j].breit;
      if (!Z.f[halt.j].plan)
        return `<h2>${n(halt.j)} steht ${ortName} im Weg.</h2><p>${n(halt.i)} kommt nicht vorbei. Wer macht Platz, und wo?</p><p>${frage}</p>`;
      return `<h2>${n(halt.i)} und ${n(halt.j)} kommen nicht aneinander vorbei!</h2><p>${zus > platz ? `Zusammen sind sie ${felderWort(zus)} breit, ${ortName} hat es nur ${platz}.` : `Sie stehen sich ${ortName} im Weg.`} Wer macht Platz, und wo?</p><p>${frage}</p>`;
    }
    if (halt && halt.art === "frei") return `<h2>Der Weg ist frei für ${n(halt.i)}.</h2><p>${frage}</p>`;
    if (halt && halt.art === "da") return `<h2>${n(halt.i)} ist da. Wie weiter?</h2><p>${frage}</p>`;
    if (halt && halt.art === "still") return `<h2>Alle stehen still.</h2><p>Wer geht zuerst? ${frage}</p>`;
    if (halt) return `<h2>Halt! Was ändert ihr?</h2><p>${frage}</p>`;
    if (wahl < 0)
      return `<h2>Alle wissen, wohin.</h2><p>Schaut die Wege an: Wo treffen sich zwei, die nicht aneinander vorbeikommen? Ändert etwas oder drückt «Los!».</p>`;
    return `<h2>Wohin geht ${n(wahl)} zuerst?</h2><p>Tippe auf das Fähnchen oder auf einen Platz zum Warten.${erklaert ? "" : " Passt auf: Das Trottoir ist 3 Felder breit, Rampe und Baustelle nur 2."}</p>`;
  }
  function leuteZeigen() {
    $("fuleute").innerHTML = F.map((f, i) => {
      const q = Z.f[i],
        gut = da(i) && G.puenktlich(K, Z, i),
        st = da(i)
          ? `${gut ? "✓ da um" : "zu spät:"} ${fmt(L.start + G.minuten(q.an))}`
          : q.plan
            ? G.amZiel(K, i, q.plan)
              ? "zum Ziel"
              : "zum Warteplatz"
            : q.bleibt || laeuft || q.wartet
              ? "wartet"
              : "wohin?";
      return `<button type="button" class="fukind${da(i) ? (gut ? " gut" : " spaet") : ""}" data-i="${i}" aria-pressed="${wahl === i}" style="--pc:${farbe(i)}"><b>${esc(f.name)}</b><span class="fubreit">${esc(f.was)}, ${felderWort(f.breit)} breit</span><span>${esc(f.ort)}<br>bis ${fmt(f.bis)}</span><em>${st}</em></button>`;
    }).join("");
  }
  function zeige() {
    uhr();
    leuteZeigen();
    $("futext").innerHTML = text();
    $("futext").className = "box futext " + (halt ? halt.art : "");
    const geht = Z.f.some(f => f.an == null && f.plan);
    $("fuknopf").innerHTML = ende
      ? `<button type="button" class="go" data-a="neu">Nochmals</button>`
      : laeuft
        ? `<button type="button" class="go" data-a="halt">Halt!</button>`
        : `${wahl >= 0 ? `<button type="button" data-a="ziel">Zum Ziel</button><button type="button" data-a="bleib">Hier warten</button>` : ""}<button type="button" class="go" data-a="los"${geht ? "" : " disabled"}>${Z.t ? "Weiter" : "Los!"}</button>${Z.t ? `<button type="button" data-a="neu" aria-label="Von vorne">↺</button>` : ""}`;
    /* erreichbare Felder der gewählten Figur */
    gFeld.innerHTML = "";
    if (!laeuft && !ende && wahl >= 0) {
      const d = K.fest(wahl, [Z.f[wahl].x, Z.f[wahl].y]),
        an = new Set();
      for (let y = 0; y < K.H; y++)
        for (let x = 0; x < K.B; x++) if (d[y * K.B + x] >= 0) K.felder(wahl, x, y).forEach(q => an.add(q.join()));
      const w = [...an].map(s => s.split(",")).map(([x, y]) => `M${x * U + 2} ${y * U + 2}h${U - 4}v${U - 4}h${4 - U}z`);
      el("path", { d: w.join(""), fill: farbe(wahl), opacity: 0.16 }, gFeld);
    }
    wege();
  }
  /* geplante Wege, nur was noch vor den Figuren liegt */
  function wege() {
    gWeg.innerHTML = "";
    if (!ende)
      F.forEach((f, i) => {
        const q = Z.f[i];
        if (da(i) || !q.plan) return;
        const pts = K.weg(i, q.x, q.y, q.plan).map(([x, y]) => mitte(i, x, y).map((v, k) => v + (k ? i - 1.5 : 1.5 - i) * 2.4));
        el(
          "polyline",
          {
            points: pts.join(" "),
            fill: "none",
            stroke: farbe(i),
            "stroke-width": 3,
            "stroke-dasharray": "2 7",
            "stroke-linecap": "round",
            "stroke-linejoin": "round"
          },
          gWeg
        );
        if (!G.amZiel(K, i, q.plan)) {
          const [x, y] = q.plan;
          el(
            "rect",
            {
              x: x * U + 1.5,
              y: y * U + 1.5,
              width: f.breit * U - 3,
              height: f.breit * U - 3,
              rx: 4,
              fill: farbe(i),
              "fill-opacity": 0.25,
              stroke: farbe(i),
              "stroke-width": 2.5,
              "stroke-dasharray": "5 3"
            },
            gWeg
          );
        }
      });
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
      leute[i].g.style.display = da(i) ? "none" : "";
      if (da(i)) return;
      const q = Z.f[i],
        [x, y] = ort(i);
      if (q.x !== q.vx || q.y !== q.vy) {
        const soll = (Math.atan2(q.y - q.vy, q.x - q.vx) * 180) / Math.PI,
          dreh = ((soll - winkel[i] + 540) % 360) - 180;
        winkel[i] += dreh * Math.min(1, dt / 110);
      }
      const geht = laeuft && q.plan && !q.grund;
      leute[i].g.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${winkel[i].toFixed(1)})`);
      leute[i].schritt(geht ? Math.sin(now / 90) : 0);
      const r = f.breit * U * 0.62 + 3;
      if (i === wahl && !laeuft)
        el("circle", { cx: x, cy: y, r: r + 1.5 * Math.sin(now / 220), fill: "none", stroke: farbe(i), "stroke-width": 3 }, gOben);
      if (halt && halt.art === "fest" && (i === halt.i || i === halt.j)) blase(x, y - r - 5, "!", "#cf2059");
      else if (q.grund === "luege") blase(x, y - r - 5, "luege", INK);
      else {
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
  return { stand: () => ({ Z, laeuft, ende, halt, wahl }) };
}
