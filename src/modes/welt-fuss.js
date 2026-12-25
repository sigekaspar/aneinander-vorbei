/* Leute zu Fuss in der Kachelwelt (Test, 25.12.2026): Bedienung und Zeichnung. Regeln: src/engine/welt-fuss.js.
   Jede Runde: Person wählen, mit den Pfeiltasten ihre Schritte machen, bei den Fahrzeugen das Tempo wählen, dann «Los!» (Enter).
   S_ = Brücke zu welt.js */
import * as P from "../engine/welt-fuss.js";
import { bodyAt, touch } from "../engine/welt.js";
import { el, txt, line, shape, hatch, INK, C } from "../draw/pen.js";
import { zeichneFigur } from "../draw/fuss.js";
import { esc, fmt, ding, honk, tick } from "../ui.js";

const FARBEN = ["#a777ff", "#41c46a", "#e7b416", "#e754b8"],
  TASTEN = { ArrowRight: 0, ArrowLeft: 1, ArrowDown: 2, ArrowUp: 3, " ": P.WARTEN };

/* Trottoirs unter die Strassen zeichnen, damit der Strassenrand sichtbar bleibt */
export function zeichneTrottoirs(g, W) {
  const F = P.FELD;
  W.fuss.trottoir.forEach(r => {
    el("rect", { x: r.x * F, y: r.y * F, width: r.w * F, height: r.h * F, fill: r.name ? "#ffe1d6" : "#f3efe6" }, g);
    for (let x = r.x; x <= r.x + r.w; x++) line(g, x * F, r.y * F, x * F, (r.y + r.h) * F, { sw: 0.35, col: "#cfc8b8" });
    for (let y = r.y; y <= r.y + r.h; y++) line(g, r.x * F, y * F, (r.x + r.w) * F, y * F, { sw: 0.35, col: "#cfc8b8" });
  });
}
/* Zebrastreifen, Engstellen und Fähnchen über die Strassen */
export function zeichneZebras(g, W) {
  const F = P.FELD,
    ZF = { fill: "#ffd23a", stroke: "#8a6d00", "stroke-width": 0.5 };
  W.fuss.zebra.forEach(r => {
    const quer = r.h > r.w; /* Leute gehen senkrecht über die Strasse */
    for (let k = 0; k < (quer ? r.h : r.w); k++)
      el(
        "rect",
        quer
          ? { x: r.x * F + 1, y: (r.y + k) * F + 2, width: r.w * F - 2, height: 6, ...ZF }
          : { x: (r.x + k) * F + 2, y: r.y * F + 1, width: 6, height: r.h * F - 2, ...ZF },
        g
      );
  });
  W.fuss.eng.forEach(r => {
    shape(g, "rectangle", [r.x * F + 1, r.y * F + 1, r.w * F - 2, r.h * F - 2], C.org, { sw: 0.9 });
  });
  W.fuss.leute.forEach((f, i) => {
    const b = f.breit * F,
      x = f.ziel[0] * F,
      y = f.ziel[1] * F;
    el(
      "rect",
      {
        x: x + 1,
        y: y + 1,
        width: b - 2,
        height: b - 2,
        rx: 2,
        fill: FARBEN[i],
        "fill-opacity": 0.35,
        stroke: FARBEN[i],
        "stroke-width": 1.4
      },
      g
    );
    el(
      "path",
      {
        d: `M${x + b / 2 - 2} ${y + b / 2 + 4}v-13l9 3.5l-9 3.5`,
        fill: FARBEN[i],
        stroke: INK,
        "stroke-width": 0.8,
        "stroke-linejoin": "round"
      },
      g
    );
  });
}

export function makeFuss(S_) {
  let K = null,
    F = [],
    plan = [],
    R = null /* Vorschau dieser Runde mit allen Plänen */,
    wahl = 0,
    los = false /* Taste muss nach einem Personenwechsel zuerst losgelassen werden */,
    gleiten = null /* Wiederholung: von diesem Stand her gleiten */,
    gF = null,
    gO = null,
    figuren = [],
    winkel = [];
  const tippen = matchMedia("(pointer: coarse)").matches,
    an = () => !!K,
    F_ = P.FELD,
    kopie = () => F.map(f => ({ ...f })),
    rechne = () => (R = P.runde(K, F, plan)),
    leer = () => (plan = K.L.map(() => [])),
    darf = () => an() && !S_.anim && !S_.finished,
    rest = i => K.L[i].schritte - plan[i].length,
    da = i => F[i].an != null;

  /* ---------- Bedienfeld über der Steuerleiste ---------- */
  const feld = document.createElement("div");
  feld.className = "wfpad";
  feld.hidden = true;
  feld.innerHTML = `<div class="wfleute" id="wfleute"></div><div class="wftasten"><button type="button" data-r="1" aria-label="nach links">◀</button><button type="button" data-r="3" aria-label="nach oben">▲</button><button type="button" data-r="2" aria-label="nach unten">▼</button><button type="button" data-r="0" aria-label="nach rechts">▶</button><button type="button" data-r="4" aria-label="einen Schritt warten">Ⅱ</button><button type="button" data-r="z" aria-label="Schritt zurück">↶</button></div><p class="wfnote" id="wfnote" role="status"></p>`;
  document.getElementById("dock").prepend(feld);
  const note = (t, art) => {
    const n = document.getElementById("wfnote");
    n.textContent = t;
    n.className = "wfnote" + (art ? " " + art : "");
  };
  const hinweis = () => {
    if (wahl < 0 || da(wahl)) return note("Alle zu Fuss sind da.");
    const f = K.L[wahl],
      r = rest(wahl);
    note(
      r === f.schritte
        ? `${f.name} zum Fähnchen steuern (${f.ort}): ${f.schritte} Schritte pro Runde, mit den ${tippen ? "Pfeilen. Ⅱ heisst warten" : "Pfeiltasten. Leertaste heisst warten"}.`
        : r
          ? `${f.name}: noch ${r} ${r === 1 ? "Schritt" : "Schritte"} in dieser Runde.`
          : `${f.name} ist bereit. Wenn alle bereit sind: Tempo der Fahrzeuge wählen, dann «Los!».`
    );
  };

  function lade() {
    const W = S_.Wd;
    K = W.fuss ? P.vorbereiten(W) : null;
    feld.hidden = !K;
    document.body.classList.toggle("zufuss", !!K);
    if (!K) return;
    F = P.neu(K);
    leer();
    wahl = 0;
    winkel = K.L.map(() => -90);
    gleiten = null;
    rechne();
    hinweis();
  }
  /* neue Karte: Figuren vor die Meldungen (gFx) */
  function ebenen(vor) {
    if (!S_.Wd.fuss) return;
    gF = el("g", { "pointer-events": "none" });
    gO = el("g", { "pointer-events": "none" });
    vor.parentNode.insertBefore(gF, vor);
    vor.parentNode.insertBefore(gO, vor);
    figuren = S_.Wd.fuss.leute.map((f, i) => {
      const g = el("g", {}, gF);
      return { g, fig: zeichneFigur(el("g", { transform: "scale(.5)" }, g), f, FARBEN[i]) };
    });
  }
  /* Fahrzeug, das am Anfang der Runde auf dem Zebrastreifen steht */
  const fahrzeugAuf = k => {
    const z = P.zebraZone(K, k).zone;
    return S_.Wd.vehicles.findIndex((v, i) => !S_.S[i].gone && !S_.S[i].lot && touch(bodyAt(v, S_.S[i].s, S_.S[i].ln || 0), z));
  };
  function druecke(r) {
    if (!darf() || wahl < 0 || da(wahl)) return;
    const i = wahl,
      f = K.L[i],
      p = R.ende[i];
    if (r === "z") {
      plan[i].pop();
      rechne();
      tick();
      return zeige();
    }
    if (R.da[i] || (p.x === f.ziel[0] && p.y === f.ziel[1])) return note(`${f.name} kommt in dieser Runde an.`);
    if (!rest(i)) return note(`${f.name} hat in dieser Runde alle ${f.schritte} Schritte gemacht. Weiter mit «Los!».`, "warn");
    if (r !== P.WARTEN) {
      const x = p.x + P.RICHT[r][0],
        y = p.y + P.RICHT[r][1];
      if (!K.passt(i, x, y))
        return note(
          f.breit > 1 ? `Hier geht es nicht durch: ${f.name} ist 2 Felder breit.` : "Hier ist kein Trottoir und kein Zebrastreifen.",
          "warn"
        );
      const jetzt = K.zebras(i, p.x, p.y);
      for (const k of K.zebras(i, x, y)) {
        if (jetzt.includes(k)) continue;
        const v = fahrzeugAuf(k);
        if (v >= 0) {
          honk();
          return note(`${S_.Wd.vehicles[v].person} steht noch auf dem Zebrastreifen. ${f.name} muss warten.`, "bad");
        }
      }
    }
    plan[i].push(r);
    rechne();
    if (R.gemacht[i] < plan[i].length) {
      /* jemand ist im Weg */
      const j = R.halt[i];
      plan[i].pop();
      rechne();
      if (j >= 0) {
        honk();
        const zu = f.breit + K.L[j].breit > 3;
        note(
          zu
            ? `${f.name} und ${K.L[j].name} kommen hier nicht aneinander vorbei: Zusammen sind sie 4 Felder breit, das Trottoir hat 3. Jemand muss zur Seite, zum Beispiel in einen Eingang.`
            : `${K.L[j].name} ist im Weg. Daneben vorbei oder warten.`,
          "bad"
        );
      }
      return zeige(true);
    }
    /* alle Schritte gemacht oder am Ziel: nächste Person */
    if (!rest(i) || amZiel(i)) {
      const n = K.L.findIndex((q, j) => !da(j) && !amZiel(j) && !plan[j].length);
      if (n >= 0) {
        wahl = n;
        los = true;
      }
    }
    zeige();
  }
  const amZiel = i => R.ende[i].x === K.L[i].ziel[0] && R.ende[i].y === K.L[i].ziel[1];

  /* ---------- Eingabe ---------- */
  document.addEventListener("keydown", ev => {
    if (!an() || ev.ctrlKey || ev.metaKey || ev.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((ev.target || {}).tagName || "")) return;
    if (ev.key in TASTEN) {
      ev.preventDefault();
      if (ev.repeat && los) return;
      los = false;
      druecke(TASTEN[ev.key]);
    } else if (ev.key === "Backspace") {
      ev.preventDefault();
      druecke("z");
    } else if (ev.key === "Enter" && !ev.repeat) {
      ev.preventDefault();
      if (darf()) S_.go();
    } else if (ev.key >= "1" && ev.key <= String(K.n)) waehle(+ev.key - 1);
  });
  const waehle = i => {
    if (!an() || da(i)) return;
    wahl = i;
    zeige();
  };
  let halten = 0;
  const stopp = () => clearInterval(halten);
  feld.addEventListener("pointerdown", ev => {
    const b = ev.target.closest("[data-r]");
    if (!b) return;
    ev.preventDefault();
    const r = b.dataset.r === "z" ? "z" : +b.dataset.r;
    stopp();
    los = false;
    druecke(r);
    let n = 0;
    halten = setInterval(() => ++n > 2 && !los && druecke(r), 130);
  });
  ["pointerup", "pointercancel", "blur"].forEach(e => window.addEventListener(e, stopp));
  feld.addEventListener("contextmenu", ev => ev.preventDefault());
  feld.addEventListener("click", ev => {
    const p = ev.target.closest("[data-p]"),
      b = ev.target.closest("[data-r]");
    if (p) waehle(+p.dataset.p);
    else if (b && !ev.detail) druecke(b.dataset.r === "z" ? "z" : +b.dataset.r);
    if (ev.detail && document.activeElement && feld.contains(document.activeElement)) document.activeElement.blur();
  });
  S_.svg.addEventListener("pointerdown", ev => {
    if (!darf()) return;
    const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(S_.svg.getScreenCTM().inverse()),
      d = K.L.map((f, i) => (da(i) ? 1e9 : Math.hypot(p.x - (F[i].x + f.breit / 2) * F_, p.y - (F[i].y + f.breit / 2) * F_))),
      i = d.indexOf(Math.min(...d));
    if (d[i] < 14) waehle(i);
  });

  /* ---------- Anzeige ---------- */
  function zeige(meldungBleibt) {
    if (!an()) return;
    const zeit = S_.Wd.start + S_.round;
    document.getElementById("wfleute").innerHTML = K.L.map((f, i) => {
      const spaet = da(i) ? F[i].an > f.bis : zeit >= f.bis;
      return `<button type="button" class="wfp${da(i) ? " da" : ""}" data-p="${i}" aria-pressed="${i === wahl && !da(i)}" style="--pc:${FARBEN[i]}"><b>${esc(f.name)}</b><span class="${spaet ? "spaet" : ""}">${da(i) ? `${spaet ? "zu spät" : "✓ da"} ${fmt(F[i].an)}` : `${esc(f.ort)} bis ${fmt(f.bis)}`}</span><i>${da(i) ? "" : "●".repeat(plan[i].length) + "○".repeat(rest(i))}</i></button>`;
    }).join("");
    if (!meldungBleibt) hinweis();
    folge();
    S_.dirty = true;
  }
  /* Kartenausschnitt nachführen, wenn die gesteuerte Figur sonst aus dem Bild ginge (Handy) */
  function folge() {
    const m = document.getElementById("mapwrap"),
      M = S_.svg.getScreenCTM();
    if (!M || wahl < 0 || (m.scrollWidth <= m.clientWidth + 1 && m.scrollHeight <= m.clientHeight + 1)) return;
    const r = m.getBoundingClientRect(),
      p = new DOMPoint(R.ende[wahl].x * F_, R.ende[wahl].y * F_).matrixTransform(M),
      x = p.x - r.left,
      y = p.y - r.top,
      rand = Math.min(80, r.width / 4, r.height / 4);
    if (x < rand || x > r.width - rand || y < rand || y > r.height - rand)
      m.scrollTo({ left: m.scrollLeft + x - r.width / 2, top: m.scrollTop + y - r.height / 2, behavior: "smooth" });
  }
  function render(now) {
    if (!an() || !gF) return;
    gO.innerHTML = "";
    const A = S_.anim,
      geht = !!(A && A.sp),
      u = A && A.dur ? Math.min(1, (now - A.t0) / A.dur) : 1,
      t = geht ? u * A.tEnd * P.TAKTE : 0,
      zeit = now / 90;
    K.L.forEach((f, i) => {
      const { g, fig } = figuren[i],
        weg = da(i) && !(gleiten && !gleiten[i].an),
        m = f.breit / 2;
      const letzter = R.spur[i][R.spur[i].length - 1],
        fertig = geht && R.da[i] && letzter && t >= letzter.t + letzter.d;
      g.style.display = weg || fertig ? "none" : "";
      if (weg || fertig) return;
      let p = geht ? P.lage(F, R.spur, i, t) : { x: F[i].x, y: F[i].y, dx: 0, dy: 0 };
      if (gleiten && A && !geht) {
        const v = gleiten[i];
        p = { x: v.x + (F[i].x - v.x) * u, y: v.y + (F[i].y - v.y) * u, dx: F[i].x - v.x, dy: F[i].y - v.y, geht: true };
      }
      if (p.dx || p.dy) winkel[i] = (Math.atan2(p.dy, p.dx) * 180) / Math.PI;
      const x = (p.x + m) * F_,
        y = (p.y + m) * F_;
      g.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${winkel[i].toFixed(0)})`);
      fig.schritt(p.geht ? Math.sin(zeit) : 0);
      const E = R.ende[i];
      if (!A && !S_.finished) {
        /* geplanter Weg dieser Runde */
        if (R.spur[i].length) {
          const pts = [[x, y], ...R.spur[i].map(s => [(s.x + m) * F_, (s.y + m) * F_])];
          el(
            "polyline",
            {
              points: pts.join(" "),
              fill: "none",
              stroke: FARBEN[i],
              "stroke-width": 2,
              "stroke-dasharray": "1 3.5",
              "stroke-linecap": "round"
            },
            gO
          );
          el(
            "rect",
            {
              x: E.x * F_ + 0.8,
              y: E.y * F_ + 0.8,
              width: f.breit * F_ - 1.6,
              height: f.breit * F_ - 1.6,
              rx: 3,
              fill: FARBEN[i],
              "fill-opacity": 0.45,
              stroke: FARBEN[i],
              "stroke-width": 1.6
            },
            gO
          );
        }
        if (i === wahl)
          el(
            "circle",
            { cx: (E.x + m) * F_, cy: (E.y + m) * F_, r: f.breit * 6 + 3, fill: "none", stroke: FARBEN[i], "stroke-width": 1.8 },
            gO
          );
      }
      const w = f.name.length * 5 + 8,
        oben = y - f.breit * 6 - 6;
      el("rect", { x: x - w / 2, y: oben - 9, width: w, height: 11, rx: 5.5, fill: "#fff", stroke: FARBEN[i], "stroke-width": 1.2 }, gO);
      txt(gO, x, oben - 0.4, f.name, { size: 9.5 });
    });
  }
  return {
    lade,
    ebenen,
    render,
    zeige,
    an,
    fertig: () => !an() || P.fertig(F),
    stand: () => (an() ? { F: kopie(), wfPlan: plan.map(p => p.slice()) } : {}),
    setze(f, von) {
      if (!an() || !f.F) return;
      gleiten = von ? kopie() : null;
      F = f.F.map(q => ({ ...q }));
      plan = K.L.map((q, i) => ((f.wfPlan || [])[i] || []).slice());
      rechne();
      if (wahl < 0 || da(wahl)) wahl = F.findIndex(q => q.an == null);
      zeige();
    },
    /* Sperren für die Fahrzeuge in dieser Runde: benützte Zebrastreifen */
    sperren: () => (an() ? R.zebras.map(k => P.zebraZone(K, k)) : []),
    geht: () => an() && R.spur.some(s => s.length),
    werAuf(k) {
      const i = K.L.findIndex(
        (f, j) => !da(j) && (K.zebras(j, F[j].x, F[j].y).includes(k) || R.spur[j].some(s => K.zebras(j, s.x, s.y).includes(k)))
      );
      return i >= 0 ? K.L[i].name : "jemand";
    },
    /* Runde ist gelungen. Liefert Meldungen */
    weiter(zeit) {
      if (!an()) return [];
      const msgs = [];
      gleiten = null;
      F = F.map((f, i) => ({ ...f, ...R.ende[i] }));
      R.da.forEach((d, i) => {
        if (!d) return;
        F[i].an = zeit;
        ding();
        msgs.push(
          `${K.L[i].name} ist da: ${K.L[i].ort}${K.L[i].bis != null ? (zeit <= K.L[i].bis ? ", rechtzeitig." : ", aber zu spät.") : "."}`
        );
      });
      leer();
      wahl = F.findIndex(q => q.an == null);
      los = true;
      rechne();
      zeige();
      return msgs;
    },
    ankunft: () => (an() ? K.L.map((f, i) => ({ name: f.name, du: F[i].an, wunsch: f.bis })) : []),
    puenktlich: () => (an() ? K.L.map((f, i) => da(i) && F[i].an <= f.bis) : [])
  };
}
