/* Aneinander vorbei · 3D-Welt im Spiel (25.12.2026): ersetzt das frühere Cockpit dort, wo die Spielart eine 3D-Quelle anbietet.
   Die 3D-Welt zeigt nur, was im Spiel geschieht: Regeln, Karte, Fristen, Sterne und Mehrspieler bleiben im Spiel.

   Eine Spielart anschliessen: dem Objekt für createCockpit zwei Felder mitgeben,
     art3d: "kachel"          → AV.EINBAU.kachel in src/welt3d/lib/einbau.js baut daraus die Welt
     quelle3d: () => X        → Zugang zum Spielzustand (Motor E, Welt Wd, Stände S, plan, curPos, …)
     schluessel3d: () => Text → ändert er sich, wird die 3D-Welt neu gebaut (nur nötig ohne Kachelwelt Wd)
   Ohne diese Felder oder ohne WebGL 2 kommt wie bisher das Cockpit aus cockpit.js. */
import * as CHAT from "./chat.js";
import { createCockpit as altesCockpit } from "./cockpit.js";
import { esc, honk } from "./ui.js";
import rahmenText from "virtual:welt3d-rahmen";

const CSS = `
.ck{display:grid;gap:8px;scroll-margin-bottom:calc(var(--dockh,112px) + 8px)}
.ckbar{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center}
.ckbar label{display:inline-flex;gap:6px;align-items:center;font-size:15px;white-space:nowrap}
.ckbar details{flex:1 1 200px}.ckbar summary{font-family:var(--hand);font-size:18px;cursor:pointer}
.w3opt{display:flex;flex-wrap:wrap;gap:8px;padding:6px 0 2px}
.ckview{position:relative;width:100%;aspect-ratio:16/8.6;max-height:78vh;min-height:300px;overflow:hidden;background:#fdfcf7}
.ckview iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block}
@media (max-width:700px){.ckview{aspect-ratio:3/3.5;max-height:80vh}}
@media (orientation:landscape) and (max-height:540px){body:not(.grossbild) .ckview{aspect-ratio:auto;max-height:none;min-height:220px;height:calc(100dvh - var(--ck-unten,72px))}}
.w3zettel{position:absolute;left:10px;top:10px;max-width:min(62%,280px);background:#fff8c9;padding:5px 10px 6px;border:1.2px solid var(--ink);border-radius:3px 10px 4px 12px/12px 4px 10px 3px;font-size:13.5px;line-height:1.25;box-shadow:2px 3px 0 rgba(0,0,0,.12);pointer-events:none}
@media (max-width:700px){.w3zettel{max-width:51%;font-size:12.5px;padding:3px 8px 4px}.ckbar{gap:6px 10px}.ckbar label{min-height:38px}}
@media (orientation:landscape) and (max-height:540px){.w3zettel{max-width:34%;font-size:12.5px}}
.w3zettel b{font-family:var(--hand);font-size:19px;font-weight:400;display:flex;gap:6px;align-items:center;line-height:1.1}
.w3zettel i{width:12px;height:12px;border-radius:50%;border:1px solid var(--ink);flex:none}
.w3zettel .late{color:var(--alert)}.w3zettel .ok{color:var(--ok)}.w3zettel p{margin:0}.w3zettel p:empty{display:none}
.w3rechts{position:absolute;right:10px;bottom:10px;display:flex;gap:6px}
.w3rechts button{min-height:44px;font-family:var(--hand);font-size:18px;background:#fff}
.w3tat{position:absolute;left:10px;bottom:10px;right:230px;display:flex;flex-wrap:wrap;gap:6px;align-items:flex-end;pointer-events:none}
.w3tat button{min-height:44px;font-family:var(--hand);font-size:17px;background:#fff;pointer-events:auto}
.w3tat button.an{background:#7fd19d}.w3tat:empty{display:none}
@media (max-width:700px){.w3tat{right:10px;bottom:62px}.w3tat button{font-size:15px;padding:0 8px;min-height:40px}}
.w3hup{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%) rotate(-4deg);font-family:var(--hand);font-size:clamp(40px,9vw,90px);color:var(--alert);background:#fff;border:3px solid var(--alert);border-radius:50%;padding:6px 34px;pointer-events:none}
.w3vorhang{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:20px;background:#eaf4fb;font-family:var(--hand);font-size:22px;z-index:3}
.w3vorhang b{display:block;font-size:34px;font-weight:400;margin-bottom:8px}.w3vorhang button{font-family:var(--hand);font-size:22px;margin-top:14px}
#ck .ckbar [hidden],.w3zettel[hidden],.w3hup[hidden],.w3vorhang[hidden],.w3rechts [hidden]{display:none}
.viewsw{display:inline-flex;border:2px solid var(--ink);border-radius:10px;overflow:hidden}
.viewsw button{border:0;border-radius:0;margin:0;min-height:38px;padding:0 12px;font-family:var(--hand);font-size:17px;background:#fff}
.viewsw button+button{border-left:1.5px solid var(--ink)}
.viewsw button[aria-pressed=true]{background:var(--ink);color:#fff}
.viewsw.oben{display:flex;margin:0 0 8px}.viewsw.oben button{flex:1;min-height:44px;font-size:20px}
.viewsw[hidden]{display:none}.viewlock{font-size:13px;color:var(--muted)}
body.v-top #ck{display:none!important}
body.v-ck #mapbox,body.v-ck .toolbar .zoom{display:none!important}
`;
const SICHTEN = [
  ["draufsicht", "Oben"],
  ["welt", "3D"],
  ["cockpit", "Cockpit"]
];
/* «beides» gab es früher: Wer es noch gespeichert hat, kommt ins Cockpit */
const gueltig = v => (SICHTEN.some(s => s[0] === v) ? v : v === "beides" ? "cockpit" : "draufsicht");
const merke = {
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
    } catch (e) {
      /* ohne Speicher */
    }
  }
};
const kannWebgl2 = () => {
  try {
    const g = document.createElement("canvas").getContext("webgl2");
    if (!g) return false;
    const x = g.getExtension("WEBGL_lose_context");
    if (x) x.loseContext();
    return true;
  } catch (e) {
    return false;
  }
};

export function createCockpit(A) {
  /* Spielarten ohne früheres Cockpit (nur3d) bleiben ohne WebGL 2 bei der Draufsicht */
  const frueher = () => {
    /* das frühere Cockpit kennt keine Tunnel und Brücken */
    if (A.mitEbenen) A.nurDrauf = A.mitEbenen;
    if (!A.nur3d) return altesCockpit(A);
    document.body.classList.remove("v-ck", "v-top");
    return { setView() {}, view: () => "draufsicht", onBuild() {}, onUpdate() {} };
  };
  if (!A.quelle3d || !A.art3d || !kannWebgl2()) return frueher();
  window.__avA = A;
  const $ = id => document.getElementById(id),
    style = document.createElement("style"),
    sec = document.createElement("section"),
    sw = document.createElement("span"),
    lock = document.createElement("span");
  style.textContent = CSS;
  document.head.appendChild(style);
  /* ---------- Gerüst ---------- */
  const wahlfeld = (id, name, liste) =>
    `<span class="viewsw" id="${id}" role="group" aria-label="${name}">${liste.map(([k, t]) => `<button type="button" data-v="${k}">${t}</button>`).join("")}</span>`;
  sec.className = "ck";
  sec.id = "ck";
  sec.setAttribute("aria-label", "3D-Welt");
  sec.innerHTML = `<div class="ckbar"><label id="w3FolgeL"><input type="checkbox" id="w3Folge"> 🎯 Folgen</label><button type="button" class="small" id="w3Ganz">⌂ Ganze Karte</button>
<details><summary>Einstellungen</summary><div class="w3opt"><label id="w3ReihL"><input type="checkbox" id="w3Reih"> Reihum (ein Gerät)</label>${wahlfeld(
    "w3Modus",
    "Qualität",
    [
      ["handy", "Handy"],
      ["schoen", "Schön"]
    ]
  )}${wahlfeld("w3Farben", "Farben", [
    ["ruhig", "Ruhig"],
    ["bunt", "Bunt"]
  ])}${wahlfeld("w3Zeit", "Tageszeit", [
    ["11", "Tag"],
    ["22.5", "Nacht"]
  ])}${wahlfeld("w3Wetter", "Wetter", [
    ["0", "Sonne"],
    ["1", "Regen"]
  ])}</div></details></div>
<div class="ckview box" id="ckView"><div class="w3zettel" id="w3Zettel"></div><div class="w3hup" id="w3Hup" hidden>HUP!</div>
<div class="w3tat" id="w3Tat"></div>
<div class="w3rechts"><button type="button" id="w3Weiter" hidden></button><button type="button" id="w3Hupe">Hupe</button><button type="button" id="w3Chat" aria-label="Sprechblase schicken">💬</button></div>
<div class="w3vorhang" id="w3Vorhang" hidden></div></div>`;
  $("mapbox").parentNode.insertBefore(sec, $("mapbox"));
  sw.className = "viewsw";
  sw.id = "viewsw";
  sw.setAttribute("role", "group");
  sw.setAttribute("aria-label", "Sicht");
  sw.innerHTML = SICHTEN.map(([k, t]) => `<button type="button" data-v="${k}">${t}</button>`).join("");
  lock.className = "viewlock";
  lock.hidden = true;
  const tb = document.querySelector(".toolbar");
  if (tb) {
    tb.insertBefore(lock, tb.firstChild);
    tb.insertBefore(sw, tb.firstChild);
  }
  const kasten = $("ckView");

  /* ---------- Zustand ---------- */
  const klein = matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 900,
    opt = {
      modus: merke.get("3d-modus", klein ? "handy" : "schoen"),
      farben: merke.get("3d-farben", "ruhig"),
      zeit: merke.get("3d-zeit", "11"),
      regen: merke.get("3d-wetter", "0")
    };
  let alt = null /* früheres Cockpit, falls die 3D-Welt hier nicht läuft */,
    sicht = gueltig(merke.get("sicht", "draufsicht")),
    fest = null,
    reihum = merke.get("ck-turn", "0") === "1",
    folgen = merke.get("ck-folgen", "0") === "1",
    rahmen = null,
    draht = null,
    gebaut = null,
    kommt = null /* nächstes Kartenstück im Aufbau: { f, k }. Bis es fertig ist, läuft das alte Bild weiter */,
    neuBau = 0,
    ruheT = 0,
    letzteRunde = null,
    warAnim = false;
  /* Beim Bauen gehört der Bildschirm der Karte. Wer will, schaltet die 3D-Welt trotzdem dazu (gilt nur beim Bauen) */
  const slot = $("bauslot"),
    amBauen = () => {
      const k = slot && slot.firstElementChild;
      if (document.body.classList.contains("formbau-test")) return false;
      return document.body.classList.contains("bauen") || !!(k && k.tagName !== "DETAILS");
    };
  let bau = amBauen(),
    bauSicht = "draufsicht";
  const jetzt = () => (A.nurDrauf && A.nurDrauf() ? "draufsicht" : fest) || (bau ? bauSicht : sicht),
    offen = () => jetzt() !== "draufsicht",
    wahl = () => {
      const c = document.querySelector("#dchips .dchip[aria-pressed=true]");
      if (c) return +c.dataset.i;
      const m = A.mine();
      return m.length ? m[0] : 0;
    },
    waehle = i => {
      const c = document.querySelector(`#dchips .dchip[data-i="${i}"]`);
      if (c) c.click();
      zettel();
    },
    /* dieselbe Karte mit denselben Fahrzeugen braucht keinen neuen Aufbau */
    schluessel = () => {
      if (A.schluessel3d) return A.key().replace(/^\d+\|/, "") + "¦" + A.schluessel3d();
      const W = A.quelle3d().Wd,
        f = A.fenster3d && A.fenster3d(wahl());
      /* Stadtkarte: es zählt nur, welches Stück gebaut ist */
      if (f) return [A.key().replace(/^\d+\|/, ""), W.name, f.x0, f.y0, f.x1, f.y1].join("¦");
      return [
        A.key().replace(/^\d+\|/, ""),
        JSON.stringify(W.tiles, (k, v) => (k === "busNb" || k === "stop" ? undefined : v)),
        JSON.stringify([W.places, W.blocks, W.dyn]),
        W.vehicles.map(v => v.key + v.L + v.pi + v.goal).join(),
        (W.traffic || []).length,
        (W.pics || []).length,
        JSON.stringify([W.looks, W.ortLooks])
      ].join("¦");
    };

  /* ---------- Verbindung zum Rahmen ---------- */
  const bruecke = (window.__av3d = {
    A,
    art: A.art3d,
    neu: 0,
    quelle: A.quelle3d,
    wahl,
    waehle,
    tue: A.tue,
    farbe: i => A.info(i).color,
    /* geplante Fahrt: im Mehrspieler nur die eigene, sonst alle */
    zeigt: i => A.netMode() !== "player" || A.mine().includes(i),
    name(i) {
      const v = A.vehs()[i],
        b = CHAT.bubble(i);
      return v ? v.person + (b ? " 💬 " + b.text : "") : "";
    },
    bereit(d) {
      if (kommt && eigen(kommt.f) === d) return tausche(d);
      if (!rahmen || eigen(rahmen) !== d) return;
      draht = d;
      stelle();
      zeige();
      zettel();
    },
    fehler(e) {
      console.error("3D-Welt:", e);
      /* Das nächste Stück liess sich nicht nebenher bauen (zu wenig Speicher): altes Bild weg und einmal frisch bauen */
      if (kommt) {
        setTimeout(() => {
          abbauen();
          bauen();
        }, 0);
        return;
      }
      setTimeout(zurueck, 0);
    }
  });
  /* Klappt der Aufbau nicht, übernimmt das frühere Cockpit */
  function zurueck() {
    if (alt) return;
    abbauen();
    sec.remove();
    sw.remove();
    lock.remove();
    style.remove();
    alt = frueher();
    if (fest) alt.setView(fest, "player");
    alt.onBuild();
  }
  const eigen = f => {
    try {
      return f.contentWindow.__av3dRahmen;
    } catch (e) {
      return null;
    }
  };
  function weg(f) {
    if (!f) return;
    /* Grafikspeicher sofort freigeben, Handys haben wenig davon */
    try {
      f.contentDocument.querySelectorAll("canvas").forEach(c => {
        const g = c.getContext("webgl2"),
          x = g && g.getExtension("WEBGL_lose_context");
        if (x) x.loseContext();
      });
    } catch (e) {
      /* dann räumt der Browser selbst auf */
    }
    f.src = "about:blank";
    f.remove();
  }
  function abbauen() {
    draht = null;
    gebaut = null;
    if (kommt) weg(kommt.f);
    kommt = null;
    weg(rahmen);
    rahmen = null;
  }
  const neuerRahmen = () => {
    const f = document.createElement("iframe");
    f.title = "3D-Welt";
    f.srcdoc = rahmenText.replace(
      "<head>",
      () => `<head><script>window.__SUCHE="?platz=einbau&modus=${opt.modus}&farben=${opt.farben}"</scr` + "ipt>"
    );
    /* zuunterst: Ein altes Bild deckt das neue zu, bis es fertig gezeichnet ist */
    kasten.insertBefore(f, kasten.firstChild);
    return f;
  };
  function bauen() {
    clearTimeout(neuBau);
    neuBau = setTimeout(() => {
      if (alt || !offen() || !A.ready()) return;
      const k = schluessel() + opt.modus + opt.farben;
      if (kommt) {
        if (kommt.k === k) return;
        weg(kommt.f);
        kommt = null;
      }
      if (rahmen && gebaut === k) return zeige();
      /* anderes Stück derselben Stadtkarte: im Hintergrund bauen */
      if (draht && stadt() && gebaut.split("¦")[1] === k.split("¦")[1] && gebaut.endsWith(opt.modus + opt.farben)) {
        kommt = { k, f: null };
        kommt.f = neuerRahmen();
        return;
      }
      abbauen();
      gebaut = k;
      rahmen = neuerRahmen();
    }, 90);
  }
  const stadt = () => !!(A.fenster3d && A.fenster3d(wahl()));
  /* Das neue Stück ist gebaut: gleiche Kamera, unsichtbar in Teilen zeichnen, dann das alte wegnehmen */
  function tausche(d) {
    const { f, k } = kommt,
      a = draht,
      von = a && a.G.P.ort(0, 0),
      nach = d.G.P.ort(0, 0);
    d.l.wet.stelle({ zeit: +opt.zeit, regen: +opt.regen }, true);
    d.sicht(blick());
    if (a && jetzt() === "welt" && !folgen && bleibt(a))
      ["W", "K"].forEach(q => {
        const z = { ...a.l[q] };
        z.x += nach[0] - von[0];
        z.z += nach[1] - von[1];
        Object.assign(d.l[q], z);
      });
    const fertig = () => {
      if (!kommt || kommt.f !== f) return;
      const altes = rahmen;
      kommt = null;
      rahmen = f;
      draht = d;
      gebaut = k;
      weg(altes);
      zeige();
      zettel();
    };
    d.ruhe(true);
    d.l.aufwaermen().then(fertig, e => kommt && kommt.f === f && bruecke.fehler(e));
  }
  const stelle = () => draht && draht.stelle({ zeit: +opt.zeit, regen: +opt.regen });
  function zeige() {
    if (!draht) return;
    clearTimeout(ruheT);
    draht.ruhe(!offen());
    /* lange nicht gebraucht: Speicher freigeben */
    if (!offen()) ruheT = setTimeout(abbauen, klein ? 5000 : 60000);
    else draht.sicht(blick());
  }
  const blick = () => (jetzt() === "cockpit" ? "sitz" : folgen ? "folge" : "welt");
  /* Ist das gewählte Fahrzeug im Bild? Dann bleibt die Kamera, wo sie ist */
  const bleibt = a => {
    const c = a.l.O.fz && a.l.O.fz[wahl()];
    return !!c && !!c.da && Math.hypot(c.x - a.l.W.x, c.z - a.l.W.z) < a.l.W.d * 0.6;
  };

  /* Stadtkarte: Ist das gewählte Fahrzeug nahe am Rand des gebauten Stücks, wird das nächste gebaut (nie während der Fahrt) */
  function nachbauen() {
    if (
      rahmen &&
      offen() &&
      A.fenster3d &&
      A.ready() &&
      !A.anim() &&
      A.fenster3d(wahl()) &&
      gebaut !== schluessel() + opt.modus + opt.farben
    )
      bauen();
  }

  /* ---------- Sicht wählen ---------- */
  const QUER = matchMedia("(orientation:landscape) and (max-height:540px)");
  function quer(schieben) {
    const d = $("dock"),
      unten = d && !d.hidden && getComputedStyle(d).display !== "none" ? d.offsetHeight + 4 : 0;
    kasten.style.setProperty("--ck-unten", unten + "px");
    if (schieben && QUER.matches && document.body.classList.contains("v-ck") && !document.body.classList.contains("grossbild"))
      scrollTo(0, Math.max(0, kasten.getBoundingClientRect().top + scrollY));
  }
  addEventListener("resize", () => quer(false));
  QUER.addEventListener("change", () => setTimeout(() => quer(true), 250));
  /* Grosse Stadtkarte: Sie füllt den ganzen Handy-Bildschirm und fängt jedes Wischen ab. Darum steht die Wahl der Sicht über der Karte */
  function platziere() {
    const gross = !!(A.fenster3d && A.ready() && A.fenster3d(wahl()));
    if (gross === sw.classList.contains("oben")) return;
    sw.classList.toggle("oben", gross);
    if (gross) sec.parentNode.insertBefore(sw, sec);
    else if (tb) tb.insertBefore(sw, tb.firstChild);
  }
  function anwenden() {
    platziere();
    const v = jetzt();
    document.body.classList.toggle("v-top", v === "draufsicht");
    document.body.classList.toggle("v-ck", v === "cockpit" || v === "welt");
    sw.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === v)));
    sw.hidden = !!fest;
    lock.hidden = !fest;
    lock.textContent = fest ? "Sicht: " + SICHTEN.find(x => x[0] === fest)[1] + " (Spielleitung)" : "";
    $("w3FolgeL").hidden = $("w3Ganz").hidden = v !== "welt";
    setTimeout(() => quer(true), 200);
    zeige();
    if (offen()) bauen();
    zettel();
  }
  sw.onclick = e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (bau) bauSicht = b.dataset.v;
    else merke.set("sicht", (sicht = b.dataset.v));
    anwenden();
    if (offen()) setTimeout(() => sec.scrollIntoView({ block: "nearest" }), 60);
  };
  [
    ["w3Modus", "modus", "3d-modus"],
    ["w3Farben", "farben", "3d-farben"],
    ["w3Zeit", "zeit", "3d-zeit"],
    ["w3Wetter", "regen", "3d-wetter"]
  ].forEach(([id, k, sp]) => {
    const el = $(id),
      zeig = () => el.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === opt[k])));
    zeig();
    el.onclick = e => {
      const b = e.target.closest("button");
      if (!b || b.dataset.v === opt[k]) return;
      opt[k] = b.dataset.v;
      merke.set(sp, opt[k]);
      zeig();
      if (k === "modus" || k === "farben") bauen();
      else stelle();
    };
  });
  $("w3Ganz").onclick = () => {
    folgen = $("w3Folge").checked = false;
    merke.set("ck-folgen", "0");
    if (draht) draht.sicht("ganz");
  };
  $("w3Folge").checked = folgen;
  $("w3Folge").onchange = e => {
    folgen = e.target.checked;
    merke.set("ck-folgen", folgen ? "1" : "0");
    zeige();
  };

  /* ---------- Reihum an einem Gerät: Vorhang zwischen zwei Personen ---------- */
  const reihe = () => A.mine().filter(A.movable);
  function dran(i) {
    waehle(i);
    const v = $("w3Vorhang"),
      f = A.info(i);
    v.innerHTML = `<div><b>${esc(f.person)}</b>ist an der Reihe<br><button type="button">Ich bin da</button></div>`;
    v.querySelector("button").onclick = () => (v.hidden = true);
    v.hidden = false;
  }
  $("w3Reih").checked = reihum;
  $("w3Reih").onchange = e => {
    reihum = e.target.checked;
    merke.set("ck-turn", reihum ? "1" : "0");
    const o = reihe();
    if (reihum && o.length) dran(o[0]);
    else $("w3Vorhang").hidden = true;
    zettel();
  };
  $("w3Weiter").onclick = () => {
    const o = reihe(),
      k = o.indexOf(wahl());
    if (k >= 0 && k < o.length - 1) dran(o[k + 1]);
  };

  /* ---------- Hupe und Sprechblase ---------- */
  let hupT = 0;
  $("w3Hupe").onclick = () => {
    try {
      honk();
    } catch (e) {
      /* ohne Ton */
    }
    clearTimeout(hupT);
    $("w3Hup").hidden = false;
    hupT = setTimeout(() => ($("w3Hup").hidden = true), 700);
    if (A.horn) A.horn(wahl());
  };
  $("w3Chat").onclick = e => {
    const i = wahl();
    CHAT.chatBox(e.currentTarget, t => A.chat && A.chat(i, t));
  };

  /* ---------- Knöpfe zum gewählten Fahrzeug: Signal, Weiche, Schleuse, Freigabe … ---------- */
  function taten() {
    if (!A.tue && !A.taten) return;
    const i = wahl(),
      frei = !A.anim() && !A.finished() && A.vehs()[i],
      l = !frei ? [] : A.taten ? A.taten(i) : draht && draht.knoepfe ? draht.knoepfe(i).map(k => ({ ...k, los: () => A.tue(k.f) })) : [],
      box = $("w3Tat"),
      k = l.map(x => [x.t, !!x.zu, !!x.an].join()).join("|");
    if (box.dataset.k !== k) {
      box.dataset.k = k;
      box.innerHTML = l
        .map(x => `<button type="button"${x.an ? ' class="an"' : ""}${x.zu ? " disabled" : ""}>${esc(x.t)}</button>`)
        .join("");
    }
    box.querySelectorAll("button").forEach((b, j) => (b.onclick = l[j].los));
  }

  /* ---------- Zettel: wer, wohin, bis wann ---------- */
  function zettel() {
    if (alt || !offen() || !A.ready()) return;
    const i = wahl(),
      mine = A.mine(),
      z = $("w3Zettel");
    nachbauen();
    z.hidden = !A.vehs()[i];
    if (!mine.length) {
      z.hidden = false;
      z.innerHTML = `<p>${A.netMode() === "player" ? "Warte, bis die Spielleitung dir ein Fahrzeug zuteilt." : "Kein Fahrzeug."}</p>`;
    } else if (!z.hidden) {
      const f = A.info(i),
        due = $("due" + i),
        note = $("note" + i),
        html = `<b><i style="background:${f.color}"></i>${esc(f.person)}</b><p>${esc(A.gone(i) ? "angekommen und weggefahren" : f.to && !/^\d+ \d+$/.test(f.to) ? "nach " + f.to : "fährt durch")}${A.plan(i) < 0 ? " · <span class='late'>rückwärts</span>" : ""}</p><p class="${due ? due.className.replace("due", "") : ""}">${esc(due ? due.textContent : "")}</p><p>${esc(note ? note.textContent : "")}</p>`;
      if (z.dataset.h !== html) {
        z.dataset.h = html;
        z.innerHTML = html;
      }
    }
    $("w3ReihL").hidden = A.netMode() === "player" || mine.length < 2;
    const o = reihe(),
      k = o.indexOf(i),
      w = $("w3Weiter");
    w.hidden = !(reihum && A.netMode() !== "player" && k >= 0 && k < o.length - 1 && !A.anim() && !A.finished());
    if (!w.hidden) w.textContent = `Weiter: ${A.info(o[k + 1]).person} ▶`;
    taten();
  }
  document.addEventListener("click", e => {
    if (!alt && e.target.closest && e.target.closest("#dock,.hit")) setTimeout(zettel, 0);
  });
  CHAT.onChange(() => zettel());
  const bauWache = new MutationObserver(() => {
    if (alt || bau === amBauen()) return;
    bau = !bau;
    bauSicht = "draufsicht";
    anwenden();
  });
  bauWache.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  if (slot) bauWache.observe(slot, { childList: true, subtree: true });

  anwenden();
  return {
    setView(v, rolle) {
      if (alt) return alt.setView(v, rolle);
      fest = rolle === "player" && v !== "frei" ? gueltig(v) : null;
      anwenden();
    },
    view: () => (alt ? alt.view() : jetzt()),
    onBuild() {
      if (alt) return alt.onBuild();
      bruecke.neu++;
      platziere();
      if (draht && gebaut !== schluessel() + opt.modus + opt.farben) draht.ruhe(true);
      if (offen()) bauen();
      else abbauen();
    },
    onUpdate() {
      if (alt) return alt.onUpdate();
      bruecke.neu++;
      platziere();
      if (offen() && !rahmen) bauen();
      if (offen() && reihum && A.netMode() !== "player" && A.ready() && letzteRunde != null && A.round() !== letzteRunde && !A.finished()) {
        const o = reihe();
        if (o.length) dran(o[0]);
      }
      letzteRunde = A.ready() ? A.round() : null;
      if (warAnim !== A.anim()) warAnim = A.anim();
      zettel();
    }
  };
}
