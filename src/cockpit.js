/* Aneinander vorbei · Cockpit (aus Version 3, jetzt mit Verkehr aus Version 4)
   Legt über das bestehende Spiel (Version 1 oder 2) eine Fahrerperspektive:
   Frontscheibe (3D), Rückspiegel, Armaturenbrett mit Tacho, Plan-Zettel und Navi.
   Die Spielregeln bleiben im Spiel selbst, das Cockpit liest nur mit und drückt dieselben Knöpfe. */
import * as CHAT from "./chat.js";
import { stadtLayout } from "./draw/stadt.js";
import * as THREE from "three";
import rough from "roughjs";
import { clockSvg } from "./draw/pen.js";
import { honk } from "./ui.js";
import { fahrzeug3d, fahrzeugTeil3d, NEU3D, NEU3D_TEILE, schiff as schiff3d, verschmelze } from "./fahrzeuge3d.js";
import { svgZuBoden, bodenMaterial, schriftBoden, svgHuelle, zusammenfassen, RELIEF } from "./cockpit-vektor.js";
export function createCockpit(A) {
  /* für die Prüfung (Tests): Häuser, die auf belegter Fläche stehen */
  try {
    window.__avA = A;
    window.__avHouses = () =>
      HOUSES.map(h => {
        const c = Math.cos(h.a),
          s = Math.sin(h.a),
          on = [-0.5, -0.25, 0, 0.25, 0.5]
            .flatMap(u => [-0.5, -0.25, 0, 0.25, 0.5].map(v => [u * 0.98, v * 0.98]))
            .filter(([u, v]) => A.blocked && A.blocked(h.x + c * u * h.w - s * v * h.d, h.z + s * u * h.w + c * v * h.d)).length;
        return { x: Math.round(h.x), z: Math.round(h.z), w: Math.round(h.w), d: Math.round(h.d), a: +h.a.toFixed(3), stadt: !!(h.g.userData && h.g.userData.stadt), on };
      });
  } catch (e) {
    /* */
  }
  ("use strict");
  const STUB = { setView() {}, onBuild() {}, onUpdate() {}, view: () => "draufsicht" };
  const NS = "http://www.w3.org/2000/svg";
  const $ = id => document.getElementById(id);
  const SKY = "#fdf6e6",
    GROUND = "#e4f3d6",
    PENCIL = "#1d1d1d",
    LIGHT = "#8d8d8d",
    LAWN = "#9cbf7e",
    RED = "#ff5a4e";
  const HAND = "'Patrick Hand','Comic Sans MS',cursive";

  /* ---------- Fahrzeug-Masse fürs Cockpit (mm, H0) ---------- */
  const EYE = {
    kleinbus: 22,
    neunplätzer: 16,
    velo: 19,
    töff: 17,
    pizza: 17,
    auto: 14,
    polizei: 14,
    ambulanz: 22,
    feuerwehr: 28,
    bus: 28,
    lastwagen: 30,
    gelenkbus: 28,
    tram: 30,
    zug: 32,
    schiff: 40,
    flugzeug: 24
  };
  const HGT = {
    kleinbus: 29,
    neunplätzer: 21,
    velo: 20,
    töff: 18,
    pizza: 18,
    auto: 17,
    polizei: 17,
    ambulanz: 29,
    feuerwehr: 36,
    bus: 35,
    lastwagen: 40,
    gelenkbus: 35,
    tram: 40,
    zug: 45,
    schiff: 40,
    flugzeug: 30
  };
  const DRV = {
    kleinbus: 16,
    neunplätzer: 22,
    velo: 13,
    töff: 12,
    pizza: 12,
    auto: 25,
    polizei: 25,
    ambulanz: 22,
    feuerwehr: 14,
    bus: 7,
    lastwagen: 11,
    gelenkbus: 7,
    tram: 6,
    zug: 8,
    schiff: 30,
    flugzeug: 8
  };
  const LAT = {
    kleinbus: 0.22,
    neunplätzer: 0.22,
    auto: 0.22,
    polizei: 0.22,
    ambulanz: 0.22,
    feuerwehr: 0.2,
    bus: 0.22,
    lastwagen: 0.2,
    gelenkbus: 0.22
  };
  const FRAME = {
    kleinbus: "van",
    neunplätzer: "van",
    velo: "bike",
    töff: "moto",
    pizza: "moto",
    auto: "car",
    polizei: "car",
    ambulanz: "van",
    feuerwehr: "big",
    bus: "big",
    lastwagen: "big",
    gelenkbus: "big",
    tram: "rail",
    zug: "rail",
    schiff: "ship",
    flugzeug: "plane"
  };
  const BIKE = { velo: 1, töff: 1, pizza: 1 };
  const BLAU = { polizei: "#2f6fd8", ambulanz: "#2f6fd8", feuerwehr: "#2f6fd8" };
  const KIND_DE = {
    bahnhof: "Bahnhof",
    laden: "Lädeli",
    schule: "Schulhaus",
    spital: "Spital",
    post: "Post",
    grosi: "Grosi",
    bau: "Baustelle",
    kies: "Kiesgrube",
    sport: "Sportplatz"
  };
  const eye = k => EYE[k] || 16,
    hgt = k => HGT[k] || 20;

  /* ---------- Stil ---------- */
  const css = `
.ck{display:grid;gap:8px}
.ckbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.ckbar .cktitle{font-family:var(--hand);font-size:24px;font-weight:400;margin-right:4px}
.ckbar select{font:inherit;font-family:var(--hand);font-size:18px;padding:5px 10px;border:1.3px solid var(--ink);border-radius:10px;background:#fff;max-width:62vw}
.ckbar .sp{flex:1}
.ckbar label{display:inline-flex;gap:6px;align-items:center;font-size:15px;white-space:nowrap}
.ckbar a{font-size:15px;color:var(--muted)}
.ckview{position:relative;width:100%;aspect-ratio:16/8.6;max-height:78vh;min-height:300px;overflow:hidden;background:${SKY};touch-action:pan-y}
@media (max-width:700px){.ckview{aspect-ratio:3/3.5;max-height:80vh}}
/* Handy quer (Rückmeldung 18.12.2026): Cockpit füllt die Höhe über der Steuerleiste */
@media (orientation:landscape) and (max-height:540px){body:not(.grossbild) .ckview{aspect-ratio:auto;max-height:none;min-height:220px;height:calc(100dvh - var(--ck-unten,72px))}.ckbar{min-height:0}}
.ckview canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.ckview svg.ckframe{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.ckwheel{position:absolute;pointer-events:none;overflow:visible}
.ckdeko{position:absolute;inset:0;pointer-events:none}
.ckcab{position:absolute;inset:0;pointer-events:none;will-change:transform}
.ckdoor{position:absolute;top:0;height:100%;width:110%;pointer-events:none}
.ckdoor.l{left:-110%}.ckdoor.r{left:100%}
.ckside{position:absolute;border:4px solid #2b2b2b;border-radius:14px 10px 16px 9px/10px 15px 9px 14px;background:transparent;box-shadow:0 2px 0 3px rgba(0,0,0,.12)}
.ckside[hidden]{display:none}
.ckinstr{position:absolute;left:39%;width:22%;bottom:9%;aspect-ratio:2.5/1;display:flex;gap:4%;align-items:center;justify-content:center;background:#2b2d31;border:3px solid #1d1d1d;border-radius:40% 40% 14px 14px/60% 60% 14px 14px;padding:1% 2%;box-shadow:inset 0 3px 0 rgba(255,255,255,.12)}
.ckinstr[hidden]{display:none}
.ckinstr svg{height:92%;width:auto}
.ckview canvas.cknavi.tablet{border-radius:10px;border:5px solid #1f2023;box-shadow:0 3px 0 2px rgba(0,0,0,.25);aspect-ratio:1/1;transform:rotate(-2deg)}
.ckview[data-kind=car] .ckspd,.ckview[data-kind=van] .ckspd{right:calc(9.5% + 14px)}
.ckview[data-kind=big] .ckspd{right:calc(7.5% + 14px)}
.ckview[data-kind=car] .ckclock,.ckview[data-kind=van] .ckclock,.ckview[data-kind=big] .ckclock{right:calc(9.5% + 14px)}
@media (max-width:600px){.ckinstr,.ckside{display:none!important}.ckview[data-kind] .ckspd,.ckview[data-kind] .ckclock{right:6px}}
.cknote .ckwho button{min-height:0;height:26px;width:26px;padding:0;font-size:13px;border-radius:8px;background:#fff;flex:none}
.cknote .ckwho .ckein{width:auto;padding:0 8px;font-family:var(--hand);font-size:15px}
.ckview:not(.frei) .ckein{display:none}
.ckdeko span{position:absolute;transform:translate(-50%,-78%);font-family:var(--hand);font-size:clamp(11px,1.8vw,19px);white-space:nowrap}
.ckdeko span.mono{font:700 clamp(10px,1.6vw,18px) ui-monospace,Menlo,Consolas,monospace}
.ckmirror{position:absolute;left:36%;width:28%;top:2.5%;height:15%;border:2.4px solid var(--ink);border-radius:22px 14px 26px 12px/14px 24px 12px 22px;box-shadow:0 0 0 3px #fff,0 2px 0 4px rgba(0,0,0,.12);pointer-events:none}
.ckmirror[hidden]{display:none}
.ckmirror span{position:absolute;bottom:-20px;left:0;right:0;text-align:center;font-family:var(--hand);font-size:12px;color:var(--muted)}
.ckclock{position:absolute;right:10px;top:8px;pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:3px}
.ckclock .ckdigi{font:700 13px ui-monospace,Menlo,Consolas,monospace;background:#1f2a24;color:#9ff0b4;border-radius:5px;padding:2px 5px 1px}
.ckrev{position:absolute;left:50%;top:21%;transform:translateX(-50%);font-family:var(--hand);font-size:16px;color:#fff;background:var(--alert);padding:2px 10px;border-radius:10px;pointer-events:none;z-index:2}
.cksay{position:absolute;left:50%;top:21%;transform:translateX(-50%);max-width:60%;font-family:var(--hand);font-size:17px;background:#fff;border:1.6px solid var(--ink);border-radius:12px;padding:3px 12px;pointer-events:none;z-index:2}
.ckview canvas.cknavi{position:absolute;inset:auto;right:84px;top:8px;width:min(130px,17vw);height:min(130px,17vw);border-radius:50%;background:${GROUND};border:1.4px solid var(--ink);pointer-events:none}
.cknote{position:absolute;left:2%;bottom:3%;width:min(30%,270px);background:#fff8c9;padding:6px 10px 7px;border:1.2px solid var(--ink);border-radius:3px 10px 4px 12px/12px 4px 10px 3px;transform:rotate(-1.6deg);display:grid;gap:1px;font-size:13.5px;line-height:1.25;box-shadow:2px 3px 0 rgba(0,0,0,.12);z-index:2}
.cknote .ckwho{font-family:var(--hand);font-size:19px;line-height:1.05;display:flex;gap:6px;align-items:center}
.cknote .ckwho i{width:12px;height:12px;border-radius:50%;display:inline-block;border:1px solid var(--ink);flex:none}
.cknote .ckwhat{color:var(--muted);font-size:12px}
.cknote p{margin:0}
.cknote .ckdue.late{color:var(--alert)} .cknote .ckdue.ok{color:var(--ok)}
.cknote .cknote2{font-size:12px;color:var(--muted)} .cknote .cknote2:empty{display:none}
.ckview[data-kind=bike] .cknote,.ckview[data-kind=moto] .cknote{left:auto;right:calc(12px + 74px);bottom:64px;width:min(28%,230px);transform:rotate(2deg)}
.cktacho{display:none!important;position:absolute;left:63%;bottom:3%;width:min(14%,130px);height:auto;pointer-events:none;background:rgba(255,255,255,.85);border-radius:50% 50% 12px 12px;z-index:1}
.ckview[data-kind=bike] .cktacho,.ckview[data-kind=moto] .cktacho{left:calc(50% - min(6%,55px));width:min(12%,110px);bottom:auto}
.ckhorn{position:absolute;border-radius:50%;padding:0;min-height:0;display:grid;place-items:center;font-family:var(--hand);font-size:14px;background:rgba(255,255,255,.0);border:2px dashed transparent;z-index:2}
.ckhorn span{background:rgba(255,255,255,.85);border-radius:8px;padding:0 5px}
.ckhorn:hover,.ckhorn:focus-visible{border-color:var(--ink)}
.ckhorn.inbar{position:static;border-radius:10px;border:1.3px solid var(--ink);background:#fff;min-height:40px;padding:0 10px}.ckhorn.inbar span{background:none;padding:0}
.ckspd{position:absolute;right:10px;top:96px;bottom:64px;width:64px;display:flex;flex-direction:column;align-items:stretch;gap:4px;z-index:2}
.ckspd .pm{width:64px;height:34px;min-height:0;padding:0;font-size:16px;background:#fff}
.cktrack{flex:1;display:flex;flex-direction:column;background:#fff;border:1.6px solid var(--ink);border-radius:32px;padding:6px 4px;touch-action:none;cursor:ns-resize;min-height:0}
.cktrack .nt{flex:1;display:flex;align-items:center;justify-content:center;font-family:var(--hand);font-size:15px;border-radius:14px;min-height:0;color:#222;user-select:none}
.cktrack .nt.off{color:#c3c1bb}
.cktrack .nt.z{border-top:1px dashed var(--line);border-bottom:1px dashed var(--line)}
.cktrack .nt.on{background:var(--ink);color:#fff;font-size:18px;box-shadow:0 0 0 3px #fbefc9}
.cktrack .nt.r{color:var(--alert)} .cktrack .nt.r.on{background:var(--alert);color:#fff}
.ckacts{position:absolute;right:10px;bottom:10px;display:flex;gap:6px;align-items:center;z-index:2}
.ckacts button{min-height:44px;font-family:var(--hand);font-size:18px;background:#fff}
.ckacts .go{min-width:110px;font-size:21px;background:var(--ink);color:#fff}
.ckacts .go.ready{background:var(--ok)}
.cklanes{display:flex;gap:6px}
.cklanes button[hidden]{display:none}
.cklanes button.on{background:#fbefc9}
.ckerr{padding:14px 18px;background:#fff}
.ckclock svg{width:62px;height:62px;background:rgba(255,255,255,.9);border-radius:50%}
@media (max-width:600px){.ckclock svg{width:46px;height:46px}.ckview canvas.cknavi{width:84px;height:84px;right:62px}
 .ckspd{width:50px;top:66px;bottom:54px}.ckspd .pm{width:50px;height:40px}.cktrack .nt{font-size:12px}.cktrack .nt.on{font-size:14px}
 .cknote{width:44%;font-size:11.5px;padding:4px 7px;bottom:54px}.cknote .ckwho{font-size:15px}.cknote .ckwhat,.cknote .ckintent{display:none}
 .ckview[data-kind=bike] .cknote,.ckview[data-kind=moto] .cknote{right:auto;left:2%;bottom:56px;width:44%}
 .ckacts{right:6px;bottom:6px;left:6px;justify-content:flex-end}.ckacts button{min-height:40px;font-size:16px;padding:0 10px}.ckacts .go{min-width:84px}
 .cktacho{display:none}}
.ckhup{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%) rotate(-4deg);font-family:var(--hand);font-size:clamp(40px,9vw,90px);color:var(--alert);background:#fff;border:3px solid var(--alert);border-radius:50%;padding:6px 34px;pointer-events:none}
.ckgone,.ckcurtain{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:20px;background:rgba(252,251,247,.94);font-family:var(--hand);font-size:22px}
.ckcurtain{background:${SKY};z-index:3}
.ckcurtain b{display:block;font-size:34px;font-weight:400;margin-bottom:8px}
.ckcurtain button{font-family:var(--hand);font-size:22px;margin-top:14px}
.viewsw{display:inline-flex;border:2px solid var(--ink);border-radius:10px;overflow:hidden}
.viewsw button{border:0;border-radius:0;margin:0;min-height:38px;padding:0 12px;font-family:var(--hand);font-size:17px;background:#fff}
.viewsw button+button{border-left:1.5px solid var(--ink)}
.viewsw button[aria-pressed=true]{background:var(--ink);color:#fff}
.viewsw[hidden]{display:none}
.viewlock{font-size:13px;color:var(--muted)}
body.v-top #ck{display:none!important}
.ckview.frei{touch-action:none;cursor:grab}
.ckview.frei:active{cursor:grabbing}
.ckview.frei .ckcab,.ckview.frei .ckframe,.ckview.frei .ckwheel,.ckview.frei .ckmirror,.ckview.frei .cknavi,.ckview.frei .cktacho,.ckview.frei .ckhorn,.ckview.frei .ckspd,.ckview.frei .cklanes,.ckview.frei .cksay,.ckview.frei .ckgone,.ckview.frei .ckrev,.ckview.frei #ckChat{display:none!important}
.ckview.frei .cknote{bottom:auto;top:10px;left:10px;transform:none}
.ckhint{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);font-size:13px;color:#555;background:rgba(255,255,255,.85);border-radius:8px;padding:2px 10px;pointer-events:none;white-space:nowrap}
.ckview:not(.frei) .ckhint{display:none}
@media (max-width:600px){.ckhint{display:none}}
.ck:not(.frei) #ckFolgL,.ck:not(.frei) #ckHeim{display:none}
body.v-ck #mapbox,body.v-ck .toolbar .zoom{display:none!important}
`;
  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  /* ---------- Gerüst ---------- */
  const sec = document.createElement("section");
  sec.className = "ck";
  sec.id = "ck";
  sec.setAttribute("aria-label", "Cockpit");
  const backHref = location.protocol === "http:" && !/\.html$/.test(location.pathname) ? "/" : "index.html";
  sec.innerHTML = `
<div class="ckbar"><b class="cktitle">Cockpit</b>
  <span hidden><button type="button" id="ckPrev" aria-label="voriges Fahrzeug">◀</button><select id="ckSel" aria-label="Aus welchem Fahrzeug schauen?"></select><button type="button" id="ckNext" aria-label="nächstes Fahrzeug">▶</button></span>
  <span class="sp"></span>
  <label id="ckTurnL"><input type="checkbox" id="ckTurn"> Reihum (ein Gerät)</label>
  <label id="ckSchL" title="Weiche Schatten der Sonne (braucht etwas mehr Rechenkraft)"><input type="checkbox" id="ckSch"> Schatten</label>
  <label id="ckFolgL" title="Die Kamera folgt dem gewählten Fahrzeug"><input type="checkbox" id="ckFolg"> 🎯 Folgen</label>
  <button type="button" id="ckHeim" class="small" title="Ganze Karte zeigen">⌂ Ganze Karte</button></div>
<div class="ckview box" id="ckView" data-kind="car">
  <canvas id="ck3d" aria-label="Blick durch die Frontscheibe"></canvas>
  <div class="ckcab" id="ckCab">
  <svg class="ckframe" id="ckFrame" viewBox="0 0 1000 560" preserveAspectRatio="none" aria-hidden="true"></svg>
  <svg class="ckdoor l" id="ckDoorL" viewBox="0 0 1100 560" preserveAspectRatio="none" aria-hidden="true"></svg>
  <svg class="ckdoor r" id="ckDoorR" viewBox="0 0 1100 560" preserveAspectRatio="none" aria-hidden="true"></svg>
  <div class="ckside" id="ckSideL" hidden></div><div class="ckside" id="ckSideR" hidden></div>
  <div class="ckdeko" id="ckDeko" aria-hidden="true"></div>
  <div class="ckinstr" id="ckInstr" hidden><svg viewBox="0 0 240 160" id="ckInstrT"></svg><svg viewBox="0 0 160 160" id="ckInstrU"></svg></div>
  <svg class="ckwheel" id="ckWheel" viewBox="-100 -100 200 200" aria-hidden="true"><g transform="scale(1 0.8)"><g id="ckWheelG"></g></g></svg>
  </div>
  <div class="ckmirror" id="ckMirror"><span>Rückspiegel</span></div>
  <div class="cksay" id="ckSay" hidden></div>
  <div class="ckclock" id="ckClock"></div>
  <canvas class="cknavi" id="ckNavi" width="240" height="240" aria-label="Navi"></canvas>
  <div class="cknote" id="ckPlan"></div>
  <svg class="cktacho" id="ckTacho" viewBox="0 0 240 160" role="img" aria-label="Tacho"></svg>
  <button type="button" class="ckhorn" id="ckHorn" aria-label="Hupe"><span>Hupe</span></button>
  <div class="ckspd" id="ckSpeed"><button type="button" class="pm" id="ckPlus" aria-label="schneller">▲</button><div class="cktrack" id="ckTrack" role="slider" aria-label="Tempo" tabindex="0"></div><button type="button" class="pm" id="ckMinus" aria-label="langsamer oder rückwärts">▼</button></div>
  <div class="ckacts"><div class="cklanes" id="ckLanes"></div><button type="button" id="ckChat" aria-label="Sprechblase schicken">💬</button><button type="button" class="go" id="ckGo">Los!</button></div>
  <div class="ckrev" id="ckRev" hidden>rückwärts</div>
  <div class="ckhup" id="ckHup" hidden>HUP!</div>
  <div class="ckgone" id="ckGone" hidden></div>
  <div class="ckcurtain" id="ckCurtain" hidden></div>
  <div class="ckhint">Ziehen: drehen · Mausrad oder zwei Finger: näher/weiter · rechte Taste oder Shift: schieben</div>
</div>`;
  const anchor = $("mapbox");
  anchor.parentNode.insertBefore(sec, anchor);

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
  /* Rückspiegel immer an; Fahrzeug wechseln mit ◀ ▶ auf dem Zettel (Rückmeldung 18.12.2026: Schalter weg) */
  const showMir = true;
  let turn = store.get("ck-turn", "0") === "1";
  $("ckTurn").checked = turn;
  /* Blickbreite fest (Rückmeldung 18.12.2026: Umherschauen ersetzt die Wahl «breit»); halber Winkel quer */
  const blickHalb = 41;
  $("ckTurn").onchange = e => {
    turn = e.target.checked;
    store.set("ck-turn", turn ? "1" : "0");
    if (turn) {
      const o = order();
      if (o.length) select(o[0], true);
    } else $("ckCurtain").hidden = true;
    sync();
  };
  const CLK = clockSvg(30),
    CLKD = document.createElement("b");
  CLKD.className = "ckdigi";
  $("ckClock").appendChild(CLK);
  $("ckClock").appendChild(CLKD);
  /* Sicht: Oben, 3D oder Cockpit. Die Spielleitung kann sie für alle festlegen. */
  const VW = [
    ["draufsicht", "Oben"],
    ["welt", "3D"],
    ["cockpit", "Cockpit"]
  ];
  const sw = document.createElement("span");
  sw.className = "viewsw";
  sw.id = "viewsw";
  sw.setAttribute("role", "group");
  sw.setAttribute("aria-label", "Sicht");
  sw.innerHTML = VW.map(([k, t]) => `<button type="button" data-v="${k}">${t}</button>`).join("");
  const lock = document.createElement("span");
  lock.className = "viewlock";
  lock.hidden = true;
  const tb = document.querySelector(".toolbar");
  if (tb) {
    tb.insertBefore(lock, tb.firstChild);
    tb.insertBefore(sw, tb.firstChild);
  }
  /* Handy quer: Höhe der Steuerleiste abziehen und das Cockpit ganz ins Bild schieben */
  const QUER = matchMedia("(orientation:landscape) and (max-height:540px)");
  function quer(schieben) {
    const cv = $("ckView"),
      d = $("dock");
    if (!cv) return;
    const unten = d && !d.hidden && getComputedStyle(d).display !== "none" ? d.offsetHeight + 4 : 0;
    cv.style.setProperty("--ck-unten", unten + "px");
    if (schieben && QUER.matches && document.body.classList.contains("v-ck") && !document.body.classList.contains("grossbild"))
      scrollTo(0, Math.max(0, cv.getBoundingClientRect().top + scrollY));
  }
  try {
    QUER.addEventListener("change", () => setTimeout(() => quer(true), 250));
  } catch (e) {
    /* alt */
  }
  addEventListener("resize", () => quer(false));
  /* «beides» gab es früher: Wer es noch gespeichert hat, kommt ins Cockpit */
  const gueltig = v => (VW.some(x => x[0] === v) ? v : v === "beides" ? "cockpit" : "draufsicht");
  let view = gueltig(store.get("sicht", "draufsicht")),
    locked = null;
  function applyView() {
    /* Karten ohne Cockpit: immer Draufsicht, auch wenn auf diesem Gerät zuletzt das Cockpit gewählt war (die Wahl bleibt für andere Karten gespeichert) */
    const v = A.nurDrauf && A.nurDrauf() ? "draufsicht" : locked || view;
    document.body.classList.toggle("v-top", v === "draufsicht");
    document.body.classList.toggle("v-ck", v === "cockpit" || v === "welt");
    setFrei(v === "welt");
    setTimeout(() => quer(true), 200);
    sw.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === v)));
    sw.hidden = !!locked;
    lock.hidden = !locked;
    lock.textContent = locked ? "Sicht: " + VW.find(x => x[0] === locked)[1] + " (Spielleitung)" : "";
    if (v !== "draufsicht") {
      needGlobal = true;
      setTimeout(() => {
        try {
          if (builtKey == null && A.ready()) rebuild();
          else pump();
        } catch (e) {}
      }, 0);
    }
  }
  sw.onclick = e => {
    const b = e.target.closest("button");
    if (!b) return;
    view = b.dataset.v;
    store.set("sicht", view);
    applyView();
    if (view !== "draufsicht") setTimeout(() => $("ck").scrollIntoView({ block: "nearest" }), 60);
  };
  function netDefaults() {}
  let R;
  try {
    R = new THREE.WebGLRenderer({ canvas: $("ck3d"), antialias: true });
  } catch (e) {
    $("ckView").innerHTML = `<div class="ckerr">Dieses Gerät kann keine 3D-Ansicht zeigen. Die Draufsicht funktioniert trotzdem.</div>`;
    sw.hidden = true;
    return STUB;
  }
  /* Handy (Finger, kleiner Bildschirm): weniger Bildpunkte und kleinere Bodenbilder. Sonst stockt das Cockpit
     bei grossen Karten (z. B. Bodenkarte Busstadt) und der Speicher wird knapp (Rückmeldung 14.12.2026). */
  const HANDY = (() => {
    try {
      return matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 600;
    } catch (e) {
      return false;
    }
  })();
  R.setPixelRatio(Math.min(HANDY ? 1.5 : 2, window.devicePixelRatio || 1));
  R.autoClear = false;
  const MAXTEX = Math.min(HANDY ? 2896 : 4096, R.capabilities.maxTextureSize || 4096),
    BODEN_PX = HANDY ? 8e6 : 16e6 /* Bildpunkte für den ganzen Boden */,
    NAH_PX = HANDY ? 1536 : 2304 /* Kantenlänge des scharfen Bodens vor dem Fahrzeug */,
    ANISO = R.capabilities.getMaxAnisotropy();

  /* ---------- Szene ---------- */
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY);
  scene.fog = new THREE.Fog(SKY, 900, 4200);
  let SONNE = null;
  const cam = new THREE.PerspectiveCamera(55, 1.8, 1.5, 9000),
    mcam = new THREE.PerspectiveCamera(16, 2.4, 1.5, 9000),
    scam = new THREE.PerspectiveCamera(24, 0.8, 1.5, 9000);
  const world = new THREE.Group(),
    dyn = new THREE.Group();
  scene.add(world, dyn);
  /* Früher: Häuser vor der Strasse wurden durchsichtig. Seit 17.12.2026 aus (setFade bleibt für das Zurücksetzen) */
  let HOUSES = [],
    fadeT = 0,
    verschmolzen = null;
  function setFade(h, on) {
    if (h.faded === on) return;
    h.faded = on;
    if (verschmolzen && h.i != null) verschmolzen.setFade(h.i, on);
    h.g.traverse(o => {
      if (o.isLineSegments) {
        o.visible = !on;
        return;
      }
      if (!o.isMesh) return;
      if (on) {
        if (!o.userData.fm) {
          const mk = m => {
            const c = m.clone();
            c.transparent = true;
            c.opacity = 0.18;
            c.depthWrite = false;
            return c;
          };
          o.userData.om = o.material;
          o.userData.fm = Array.isArray(o.material) ? o.material.map(mk) : mk(o.material);
        }
        o.material = o.userData.fm;
      } else if (o.userData.om) o.material = o.userData.om;
    });
  }
  function updFade(now, cs) {
    if (now - fadeT < 120) return;
    fadeT = now;
    if (!cs) {
      HOUSES.forEach(h => setFade(h, false));
      return;
    }
    const pts = [];
    for (let d = 25; d <= 230; d += 25)
      for (const da of [-0.22, 0, 0.22]) {
        const a = cs.a + da;
        pts.push([cs.x + Math.cos(a) * d, cs.y + Math.sin(a) * d]);
      }
    HOUSES.forEach(h => {
      const dx = h.x - cs.x,
        dz = h.z - cs.y;
      if (dx * dx + dz * dz > 300 * 300) {
        setFade(h, false);
        return;
      }
      setFade(
        h,
        pts.some(([px, pz]) => Math.hypot(px - h.x, pz - h.z) < h.r * 0.85)
      );
    });
  }
  /* Licht für die neuen Fahrzeug-Modelle (die gezeichnete Welt bleibt flach ausgemalt) */
  {
    const hl = new THREE.HemisphereLight("#ffffff", "#b9b2a4", 1.05),
      dl = new THREE.DirectionalLight("#ffffff", 1.4);
    dl.position.set(300, 600, 400);
    scene.add(hl, dl);
    SONNE = dl;
  }
  /* ---------- Schatten (Wunsch 17.12.2026: räumlicher, Stil bleibt gezeichnet) ----------
     Die Sonne wirft weiche Schatten von Häusern, Bäumen und Fahrzeugen auf eine durchsichtige Schattenfläche über
     dem Boden. Das Schattenbild folgt dem Blick, damit es scharf bleibt. Auf dem Handy aus (kann man einschalten). */
  let schatten = store.get("ck-schatten", HANDY ? "0" : "1") === "1";
  const SONNE_DIR = new THREE.Vector3(-420, 480, 330).normalize();
  R.shadowMap.enabled = true;
  R.shadowMap.type = THREE.PCFSoftShadowMap;
  SONNE.castShadow = schatten;
  SONNE.shadow.mapSize.set(HANDY ? 1024 : 2048, HANDY ? 1024 : 2048);
  SONNE.shadow.bias = -0.0006;
  SONNE.shadow.normalBias = 0.6;
  SONNE.shadow.radius = 3;
  scene.add(SONNE.target);
  const schattenFlaeche = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShadowMaterial({ color: "#3b3a52", opacity: 0.34, depthWrite: false })
  );
  schattenFlaeche.rotation.x = -Math.PI / 2;
  schattenFlaeche.position.y = 0.06;
  schattenFlaeche.receiveShadow = true;
  schattenFlaeche.renderOrder = -4;
  schattenFlaeche.visible = schatten;
  scene.add(schattenFlaeche);
  function wirftSchatten(g) {
    g.traverse(o => {
      if (o.isMesh && !o.userData.eigenMat && !(o.material && o.material.transparent)) o.castShadow = true;
    });
  }
  function schattenFolgen(cx, cz, half) {
    if (!schatten) return;
    const S = SONNE.shadow.camera;
    half = Math.max(120, half);
    if (S.right !== half) {
      S.left = S.bottom = -half;
      S.right = S.top = half;
      S.near = 10;
      S.far = 4000;
      S.updateProjectionMatrix();
    }
    /* auf Bildpunkte einrasten, damit die Schattenkanten beim Fahren nicht flimmern */
    const px = (2 * half) / SONNE.shadow.mapSize.x;
    cx = Math.round(cx / px) * px;
    cz = Math.round(cz / px) * px;
    SONNE.target.position.set(cx, 0, cz);
    SONNE.position.set(cx + SONNE_DIR.x * 1500, SONNE_DIR.y * 1500, cz + SONNE_DIR.z * 1500);
  }
  const mk = (w, h) => {
    const c = document.createElement("canvas");
    c.width = Math.max(2, Math.round(w));
    c.height = Math.max(2, Math.round(h));
    return c;
  };
  const tx = (c, rep) => {
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = ANISO;
    if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    if (rep) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
    }
    return t;
  };
  const basic = o => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, ...o });
  const lineMat = new THREE.LineBasicMaterial({ color: PENCIL });
  const lineMat2 = new THREE.LineBasicMaterial({ color: PENCIL, transparent: true, opacity: 0.45 });
  let seed = 1;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  /* Bleistift-Helfer für Leinwände */
  function pline(x, a, b, c, d, w) {
    x.lineWidth = w || 1.4;
    x.strokeStyle = PENCIL;
    for (let k = 0; k < 2; k++) {
      const j = k ? 0.9 : 0;
      x.beginPath();
      x.moveTo(a + (rnd() - 0.5) * j, b + (rnd() - 0.5) * j);
      x.quadraticCurveTo(
        (a + c) / 2 + (rnd() - 0.5) * 1.5,
        (b + d) / 2 + (rnd() - 0.5) * 1.5,
        c + (rnd() - 0.5) * j,
        d + (rnd() - 0.5) * j
      );
      x.globalAlpha = k ? 0.5 : 1;
      x.stroke();
    }
    x.globalAlpha = 1;
  }
  function prect(x, a, b, w, h, lw) {
    pline(x, a, b, a + w, b, lw);
    pline(x, a + w, b, a + w, b + h, lw);
    pline(x, a + w, b + h, a, b + h, lw);
    pline(x, a, b + h, a, b, lw);
  }
  function hatch(x, a, b, w, h, col, gap, ang, lw, alpha) {
    x.save();
    x.beginPath();
    x.rect(a, b, w, h);
    x.clip();
    x.strokeStyle = col;
    x.lineWidth = lw || 1.2;
    x.globalAlpha = alpha == null ? 0.8 : alpha;
    const r = Math.hypot(w, h),
      t = ((ang || -40) * Math.PI) / 180,
      cx = a + w / 2,
      cy = b + h / 2,
      dx = Math.cos(t),
      dy = Math.sin(t);
    for (let o = -r; o <= r; o += gap || 6) {
      const px = cx - dy * o,
        py = cy + dx * o;
      x.beginPath();
      x.moveTo(px - dx * r + (rnd() - 0.5), py - dy * r);
      x.lineTo(px + dx * r, py + dy * r + (rnd() - 0.5));
      x.stroke();
    }
    x.restore();
  }
  function pcircle(x, cx, cy, r, fill) {
    x.beginPath();
    x.ellipse(cx, cy, r, r, 0, 0, 7);
    if (fill) {
      x.fillStyle = fill;
      x.fill();
    }
    x.lineWidth = 1.4;
    x.strokeStyle = PENCIL;
    x.stroke();
    x.beginPath();
    x.ellipse(cx + 0.6, cy - 0.4, r * 0.98, r * 1.01, 0.2, 0, 7);
    x.globalAlpha = 0.4;
    x.stroke();
    x.globalAlpha = 1;
  }

  /* ---------- Fahrzeuge ---------- */
  const vCache = {};
  function vehMats(key, col, line, len, W, H, first, last) {
    const id = [key, col, line, Math.round(len), first, last].join("|");
    if (vCache[id]) return vCache[id];
    const k = Math.min(5, 1024 / len),
      sw = len * k,
      sh = H * k,
      fw = W * k;
    const winTop = sh * 0.14,
      winBot = key === "auto" || key === "polizei" ? sh * 0.5 : sh * 0.47;
    const side = frontRight => {
      const c = mk(sw, sh),
        x = c.getContext("2d");
      seed = 7;
      x.fillStyle = "#fff";
      x.fillRect(0, 0, sw, sh);
      const fill = key === "ambulanz" ? "#ffffff" : col;
      x.globalAlpha = 0.78;
      x.fillStyle = fill;
      x.fillRect(0, 0, sw, sh);
      x.globalAlpha = 1;
      hatch(x, 0, 0, sw, sh, fill, key === "feuerwehr" ? 3.5 : 6, -40, 1.4, 0.85);
      const F = u => (frontRight ? sw - u : u); // u: Abstand von vorne
      const wins = [];
      if (key === "bus" || key === "gelenkbus" || key === "tram" || key === "zug") {
        const n = Math.max(2, Math.round(len / 16));
        for (let j = 0; j < n; j++) {
          const u0 = (first ? 6 * k : 2 * k) + (j * (sw - (first ? 8 : 4) * k)) / n;
          wins.push([u0, u0 + (sw - (first ? 8 : 4) * k) / n - 2 * k]);
        }
      } else if (key === "lastwagen" || key === "feuerwehr") wins.push([3 * k, sw * 0.2]);
      else if (key === "ambulanz") wins.push([3 * k, sw * 0.3]);
      else wins.push([sw * 0.22, sw * 0.5], [sw * 0.52, sw * 0.8]);
      wins.forEach(([u0, u1]) => {
        const a = Math.min(F(u0), F(u1)),
          b = Math.max(F(u0), F(u1));
        x.fillStyle = "#eef3f6";
        x.fillRect(a, winTop, b - a, winBot - winTop);
        prect(x, a, winTop, b - a, winBot - winTop, 1.6);
        pline(x, a + (b - a) * 0.2, winBot - 3, a + (b - a) * 0.45, winTop + 3, 0.8);
      });
      if (key === "lastwagen" || key === "feuerwehr") {
        const u = sw * 0.24;
        pline(x, F(u), 2, F(u), sh - 2, 1.6);
      }
      if (key === "ambulanz") {
        x.fillStyle = RED;
        x.fillRect(0, sh * 0.58, sw, sh * 0.08);
        const cx = F(sw * 0.62),
          cy = sh * 0.34,
          s = sh * 0.12;
        x.fillRect(cx - s / 3, cy - s, (s * 2) / 3, s * 2);
        x.fillRect(cx - s, cy - s / 3, s * 2, (s * 2) / 3);
      }
      const r = Math.min(sh * 0.17, 9 * k),
        wy = sh - r * 0.6;
      const wheels = key === "velo" ? [] : len > 150 ? [14, 32, len - 24] : len > 80 ? [14, len - 18] : [11, len - 11];
      wheels.forEach(u => pcircle(x, F(u * k), wy, r, "#d9d9d6"));
      const txt =
        key === "polizei"
          ? "POLIZEI"
          : key === "feuerwehr"
            ? "118"
            : key === "pizza"
              ? "PIZZA"
              : (key === "bus" || key === "gelenkbus" || key === "tram") && line && first
                ? line
                : "";
      if (txt) {
        x.font = `${Math.round(sh * 0.2)}px ${HAND}`;
        x.textAlign = "center";
        x.textBaseline = "middle";
        x.fillStyle = "#fff";
        const cx = F(sw * (key === "bus" || key === "gelenkbus" || key === "tram" ? 0.2 : 0.6)),
          cy = sh * 0.68;
        const tw = x.measureText(txt).width + sh * 0.12;
        x.fillRect(cx - tw / 2, cy - sh * 0.13, tw, sh * 0.26);
        prect(x, cx - tw / 2, cy - sh * 0.13, tw, sh * 0.26, 1);
        x.fillStyle = PENCIL;
        x.fillText(txt, cx, cy + 1);
      }
      prect(x, 1, 1, sw - 2, sh - 2, 2.2);
      return tx(c);
    };
    const end = front => {
      const c = mk(fw, sh),
        x = c.getContext("2d");
      seed = 11;
      x.fillStyle = "#fff";
      x.fillRect(0, 0, fw, sh);
      x.globalAlpha = 0.78;
      x.fillStyle = key === "ambulanz" ? "#fff" : col;
      x.fillRect(0, 0, fw, sh);
      x.globalAlpha = 1;
      hatch(x, 0, 0, fw, sh, key === "ambulanz" ? "#fff" : col, 6, -40, 1.4, 0.85);
      if ((front && first) || (!front && last)) {
        const t = front ? sh * 0.12 : sh * 0.16,
          b = front ? sh * 0.52 : sh * 0.45,
          m = fw * (front ? 0.06 : 0.14);
        x.fillStyle = "#eef3f6";
        x.fillRect(m, t, fw - 2 * m, b - t);
        prect(x, m, t, fw - 2 * m, b - t, 1.6);
        const ly = sh * 0.7,
          lr = Math.min(fw, sh) * 0.07;
        [fw * 0.18, fw * 0.82].forEach(lx => pcircle(x, lx, ly, lr, front ? "#fff8d8" : RED));
        if (front && line && (key === "bus" || key === "gelenkbus" || key === "tram")) {
          x.font = `${Math.round(sh * 0.1)}px ${HAND}`;
          x.textAlign = "center";
          x.fillStyle = PENCIL;
          x.fillText(line, fw / 2, sh * 0.09);
        }
      } else {
        pline(x, fw * 0.1, sh * 0.2, fw * 0.9, sh * 0.2, 1);
        for (let j = 1; j < 6; j++) pline(x, fw * 0.1, sh * (0.2 + j * 0.12), fw * 0.9, sh * (0.2 + j * 0.12), 0.7);
      }
      prect(x, 1, 1, fw - 2, sh - 2, 2.2);
      return tx(c);
    };
    const top = (() => {
      const c = mk(sw, fw),
        x = c.getContext("2d");
      seed = 13;
      x.fillStyle = "#fff";
      x.fillRect(0, 0, sw, fw);
      x.globalAlpha = 0.85;
      x.fillStyle = key === "ambulanz" ? "#fff" : col;
      x.fillRect(0, 0, sw, fw);
      x.globalAlpha = 1;
      hatch(x, 0, 0, sw, fw, key === "ambulanz" ? "#fff" : col, 5, 40, 1.2, 0.7);
      if (key === "feuerwehr") {
        pline(x, sw * 0.3, fw * 0.35, sw * 0.95, fw * 0.35, 1.6);
        pline(x, sw * 0.3, fw * 0.65, sw * 0.95, fw * 0.65, 1.6);
        for (let u = sw * 0.32; u < sw * 0.95; u += 6 * k) pline(x, u, fw * 0.35, u, fw * 0.65, 1);
      }
      prect(x, 1, 1, sw - 2, fw - 2, 2);
      return tx(c);
    })();
    const sR = side(true),
      sL = side(false);
    const m = [
      basic({ map: end(true) }),
      basic({ map: end(false) }),
      basic({ map: top }),
      basic({ color: "#cfcfcb" }),
      basic({ map: sR }),
      basic({ map: sL })
    ];
    vCache[id] = m;
    return m;
  }

  function bikeTex(key, col, front) {
    const id = "b|" + key + col + front;
    if (vCache[id]) return vCache[id];
    const c = mk(front ? 120 : 260, 200),
      x = c.getContext("2d"),
      w = c.width,
      h = c.height;
    seed = 3;
    x.clearRect(0, 0, w, h);
    x.lineCap = "round";
    const body = () => {
      // Person
      x.fillStyle = "#fff";
      const hx = front ? w / 2 : w * 0.48;
      x.beginPath();
      x.ellipse(hx, h * 0.13, h * 0.075, h * 0.075, 0, 0, 7);
      x.fill();
      x.lineWidth = 2.5;
      x.strokeStyle = PENCIL;
      x.stroke();
      if (key !== "velo") {
        x.beginPath();
        x.ellipse(hx, h * 0.12, h * 0.085, h * 0.085, 0, Math.PI, 0);
        x.fillStyle = col;
        x.fill();
        x.stroke();
      }
      x.fillStyle = col;
      x.beginPath();
      if (front) {
        x.moveTo(w * 0.3, h * 0.24);
        x.lineTo(w * 0.7, h * 0.24);
        x.lineTo(w * 0.66, h * 0.58);
        x.lineTo(w * 0.34, h * 0.58);
      } else {
        x.moveTo(w * 0.4, h * 0.24);
        x.lineTo(w * 0.58, h * 0.24);
        x.lineTo(w * 0.56, h * 0.55);
        x.lineTo(w * 0.38, h * 0.55);
      }
      x.closePath();
      x.fill();
      x.lineWidth = 2.4;
      x.stroke();
      hatch(x, w * 0.3, h * 0.24, w * 0.4, h * 0.34, "#fff", 7, -40, 1, 0.5);
    };
    if (front) {
      x.lineWidth = 3;
      x.strokeStyle = PENCIL;
      x.fillStyle = "#444";
      x.fillRect(w * 0.43, h * 0.68, w * 0.14, h * 0.31);
      pline(x, w * 0.15, h * 0.5, w * 0.85, h * 0.5, 3);
      body();
      if (key === "pizza") {
        x.fillStyle = "#fff";
        x.fillRect(w * 0.25, h * 0.3, w * 0.5, h * 0.25);
        prect(x, w * 0.25, h * 0.3, w * 0.5, h * 0.25, 2);
      }
    } else {
      const r = h * 0.17;
      [w * 0.2, w * 0.8].forEach(cx => {
        x.lineWidth = 4;
        x.strokeStyle = PENCIL;
        x.beginPath();
        x.ellipse(cx, h - r - 3, r, r, 0, 0, 7);
        x.stroke();
      });
      x.lineWidth = 4;
      x.strokeStyle = col;
      x.beginPath();
      x.moveTo(w * 0.2, h - r - 3);
      x.lineTo(w * 0.45, h * 0.6);
      x.lineTo(w * 0.8, h - r - 3);
      x.moveTo(w * 0.45, h * 0.6);
      x.lineTo(w * 0.72, h * 0.5);
      x.stroke();
      if (key !== "velo") {
        x.fillStyle = col;
        x.fillRect(w * 0.32, h * 0.55, w * 0.4, h * 0.16);
        prect(x, w * 0.32, h * 0.55, w * 0.4, h * 0.16, 2);
      }
      if (key === "pizza") {
        x.fillStyle = "#fff";
        x.fillRect(w * 0.02, h * 0.32, w * 0.3, h * 0.26);
        prect(x, w * 0.02, h * 0.32, w * 0.3, h * 0.26, 2);
        x.font = `${Math.round(h * 0.09)}px ${HAND}`;
        x.fillStyle = PENCIL;
        x.textAlign = "center";
        x.fillText("PIZZA", w * 0.17, h * 0.48);
      }
      body();
    }
    const m = basic({ map: tx(c), transparent: true, alphaTest: 0.4 });
    vCache[id] = m;
    return m;
  }

  function edgeLines(geo, g, y) {
    const e = new THREE.EdgesGeometry(geo);
    const l = new THREE.LineSegments(e, lineMat);
    l.position.y = y || 0;
    g.add(l);
    const l2 = new THREE.LineSegments(e, lineMat2);
    l2.position.y = (y || 0) + 0.35;
    l2.rotation.y = 0.004;
    l2.scale.set(1.006, 1.01, 1.012);
    g.add(l2);
  }

  /* Satteldach: First entlang der längeren Seite, Unterkante auf y = 0 */
  function gable(w, h, d) {
    const along = w >= d,
      L = (along ? w : d) / 2,
      B = (along ? d : w) / 2,
      p = [];
    const P = (u, y, v) => (along ? [u, y, v] : [v, y, u]);
    const A = P(-L, 0, -B),
      B1 = P(L, 0, -B),
      C = P(L, 0, B),
      D = P(-L, 0, B),
      E = P(-L, h, 0),
      F = P(L, h, 0);
    [
      [A, B1, F],
      [A, F, E],
      [D, E, F],
      [D, F, C],
      [A, E, D],
      [B1, C, F],
      [A, D, C],
      [A, C, B1]
    ].forEach(t => t.forEach(v => p.push(...v)));
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    const uv = [];
    for (let k = 0; k < p.length / 3; k++) {
      const x = p[k * 3],
        z = p[k * 3 + 2];
      uv.push(x / (2 * (along ? L : B)) + 0.5, z / (2 * (along ? B : L)) + 0.5);
    }
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  }
  /* Fahrzeugform: Front (+x) oben schräg, Heck leicht schräg */
  const SLOPE = {
    auto: [0.34, 0.18],
    polizei: [0.34, 0.18],
    neunplätzer: [0.14, 0.05],
    ambulanz: [0.1, 0.02],
    kleinbus: [0.1, 0.02],
    feuerwehr: [0.05, 0],
    bus: [0.03, 0.02],
    gelenkbus: [0.03, 0.02],
    lastwagen: [0.04, 0],
    tram: [0.02, 0.02],
    zug: [0.03, 0.03]
  };
  function shapeBox(geo, key, len, first, last) {
    const sl = SLOPE[key];
    if (!sl) return;
    const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k),
        y = p.getY(k);
      if (y <= 0) continue;
      if (x > 0 && first) p.setX(k, x - len * sl[0]);
      else if (x < 0 && last) p.setX(k, x + len * sl[1]);
    }
    p.needsUpdate = true;
  }
  const wheelMat = new THREE.MeshBasicMaterial({ color: "#3b3b3b" }),
    hubMat = new THREE.MeshBasicMaterial({ color: "#d9d9d6" });
  function wheelsFor(g, key, len, W, H) {
    if (key === "tram" || key === "zug") return;
    const r = Math.min(H * 0.17, 9),
      us = len > 150 ? [14, 32, len - 24] : len > 80 ? [14, len - 18] : [11, len - 11];
    const geo = new THREE.CylinderGeometry(r, r, 2.4, 14),
      hub = new THREE.CylinderGeometry(r * 0.45, r * 0.45, 2.6, 10);
    us.forEach(u =>
      [-1, 1].forEach(sd => {
        const w = new THREE.Mesh(geo, wheelMat);
        w.rotation.x = Math.PI / 2;
        w.position.set(len / 2 - u, r * 0.85, sd * (W / 2 + 0.6));
        g.add(w);
        const h = new THREE.Mesh(hub, hubMat);
        h.rotation.x = Math.PI / 2;
        h.position.copy(w.position);
        g.add(h);
        const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 40), lineMat);
        e.rotation.x = Math.PI / 2;
        e.position.copy(w.position);
        g.add(e);
      })
    );
  }
  function extras(g, key, len, W, H, first) {
    if (!first) return;
    if (key === "auto" || key === "polizei" || key === "neunplätzer") {
      const mg = new THREE.BoxGeometry(2, 2, 2.4);
      [-1, 1].forEach(sd => {
        const m = new THREE.Mesh(mg, basic({ color: "#fff" }));
        m.position.set(len * 0.2, H * 0.55, sd * (W / 2 + 1.2));
        g.add(m);
        edgeLines(mg, m, 0);
      });
    }
    const bg = new THREE.BoxGeometry(1.6, H * 0.12, W * 0.96),
      b = new THREE.Mesh(bg, basic({ color: "#e9e9e6" }));
    b.position.set(len / 2 + 0.6, H * 0.18, 0);
    g.add(b);
    edgeLines(bg, b, 0);
  }
  /* Eingescanntes Bild als Kartonfigur: steht aufrecht und dreht sich zur Kamera */
  function cardSprite(url, H) {
    const g = new THREE.Group(),
      img = new Image();
    img.onload = () => {
      const t = new THREE.Texture(img);
      t.needsUpdate = true;
      if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, alphaTest: 0.3 })),
        ar = img.width / Math.max(1, img.height);
      sp.scale.set(H * ar, H, 1);
      sp.position.y = H / 2;
      g.add(sp);
      window.__avCards = (window.__avCards || 0) + 1;
    };
    img.src = url;
    return g;
  }
  function makePart(info, len, first, last, col, vi = 0) {
    if (info.look && info.look.url) {
      if (!first) return new THREE.Group();
      return cardSprite(info.look.url, Math.max(16, Math.min(60, info.L * 0.6)));
    }
    if (NEU3D[info.key] && first && last) {
      const m = fahrzeug3d(info.key, { ...info, L: len }, col, vi);
      if (m) {
        const g = new THREE.Group();
        g.add(m);
        if (m.userData.blau) g.userData.blau = m.userData.blau;
        return g;
      }
    }
    if (NEU3D_TEILE[info.key]) {
      const m = fahrzeugTeil3d(info.key, info, col, len, first, last);
      if (m) {
        const g = new THREE.Group();
        g.add(m);
        return g;
      }
    }
    const g = new THREE.Group(),
      key = info.key,
      H = hgt(key),
      W = info.W;
    if (BIKE[key]) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(len, H), bikeTex(key, col, false));
      s.position.y = H / 2;
      g.add(s);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(W, 8), H), bikeTex(key, col, true));
      f.rotation.y = Math.PI / 2;
      f.position.y = H / 2;
      g.add(f);
      return g;
    }
    const geo = new THREE.BoxGeometry(len, H - 2, W, 1, 2, 1);
    shapeBox(geo, key, len, first, last);
    const m = new THREE.Mesh(geo, vehMats(key, col, info.line || "", len, W, H, first, last));
    m.position.y = H / 2 + 1;
    g.add(m);
    edgeLines(geo, g, H / 2 + 1);
    wheelsFor(g, key, len, W, H);
    extras(g, key, len, W, H, first);
    if (BLAU[key] && first) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(5, 3, W * 0.6), basic({ color: BLAU[key] }));
      b.position.set(len / 2 - Math.max(14, len * (SLOPE[key] || [0])[0] + 7), H + 1.5, 0);
      b.userData.blau = 1;
      g.add(b);
      g.userData.blau = b;
    }
    return g;
  }

  /* ---------- Häuser, Bäume, Schilder ---------- */
  const lbCache = {};
  function label(text, opt = {}) {
    const fs = 48,
      c = mk(10, 10),
      x = c.getContext("2d");
    x.font = `${fs}px ${HAND}`;
    const w = Math.ceil(x.measureText(text).width) + 40;
    const cc = mk(w, fs + 28),
      y = cc.getContext("2d");
    y.font = `${fs}px ${HAND}`;
    y.fillStyle = opt.bg || "#fff";
    y.strokeStyle = opt.line || PENCIL;
    y.lineWidth = 3;
    y.beginPath();
    y.roundRect ? y.roundRect(3, 3, w - 6, fs + 22, 14) : y.rect(3, 3, w - 6, fs + 22);
    y.fill();
    y.stroke();
    y.fillStyle = opt.ink || PENCIL;
    y.textAlign = "center";
    y.textBaseline = "middle";
    y.fillText(text, w / 2, (fs + 28) / 2 + 2);
    const mat = new THREE.SpriteMaterial({ map: tx(cc), depthTest: opt.depthTest !== false, fog: opt.fog !== false, transparent: true });
    const s = new THREE.Sprite(mat);
    const sc = opt.size || 9;
    s.scale.set((sc * w) / (fs + 28), sc, 1);
    return s;
  }
  /* Abwechslung (Wunsch 16.12.2026): Wandfarben, Fensterläden und Blumenkisten je nach Haus */
  const WAND = [
    ["#ffe9a8", "#e8c66a"],
    ["#fbf7ec", "#d9cfb8"],
    ["#d6e8f5", "#9fc0d8"],
    ["#f7d6c8", "#e0a58e"],
    ["#dcefd2", "#a9cf98"],
    ["#f1dfc2", "#d2b48a"],
    ["#ffffff", "#d8d8d8"],
    ["#f9e0e8", "#e3a9bd"],
    ["#e4e0f5", "#b2a9dc"],
    ["#fff4d6", "#e6cf8f"],
    ["#e8eee9", "#b8c7bc"],
    ["#f5e3cf", "#d9b08c"]
  ];
  const LADEN_F = ["#3f8f5a", "#3b6fb0", "#b0453b", "#6d5aa8"];
  function wallMat(w, h, kind, v = 0) {
    const id = "w|" + Math.round(w) + "|" + Math.round(h) + "|" + kind + "|" + v;
    if (vCache[id]) return vCache[id];
    const k = 4,
      c = mk(w * k, h * k),
      x = c.getContext("2d"),
      wf = WAND[v % WAND.length],
      mitLaden = kind !== "laden" && v % 3 === 1,
      mitBlumen = kind !== "laden" && v % 4 === 2;
    seed = Math.round(w * 7 + h + v * 13);
    x.fillStyle = kind === "laden" ? "#ffffff" : wf[0];
    x.fillRect(0, 0, c.width, c.height);
    hatch(x, 0, 0, c.width, c.height, wf[1], 10, -60, 1.2, 0.35);
    const rows = Math.max(1, Math.floor(h / 15)),
      cols = Math.max(1, Math.round(w / 16));
    for (let r = 0; r < rows; r++)
      for (let q = 0; q < cols; q++) {
        const cw = c.width / cols,
          rh = c.height / rows,
          ww = cw * 0.42,
          wh = rh * 0.42,
          a = q * cw + (cw - ww) / 2,
          b = r * rh + rh * 0.25;
        if (mitLaden) {
          x.fillStyle = LADEN_F[v % LADEN_F.length];
          x.fillRect(a - ww * 0.32, b, ww * 0.28, wh);
          x.fillRect(a + ww * 1.04, b, ww * 0.28, wh);
        }
        x.fillStyle = kind === "laden" && r === rows - 1 ? "#eef3f6" : "#f6f6f3";
        x.fillRect(a, b, ww, wh);
        prect(x, a, b, ww, wh, 1.4);
        if (mitBlumen && r < rows - 1) {
          x.fillStyle = "#8a5a2b";
          x.fillRect(a - 2, b + wh + 1, ww + 4, 5);
          ["#ff5a4e", "#ffd23a", "#ff8fc7", "#ffffff"].forEach((fc, i) => {
            x.fillStyle = fc;
            x.beginPath();
            x.arc(a + ((i + 0.5) * ww) / 4, b + wh, 2.6, 0, 7);
            x.fill();
          });
        }
        pline(x, a + ww / 2, b, a + ww / 2, b + wh, 0.8);
        pline(x, a, b + wh / 2, a + ww, b + wh / 2, 0.8);
      }
    hatch(x, 0, 0, c.width, c.height, LIGHT, 9, 70, 0.8, 0.25);
    prect(x, 1, 1, c.width - 2, c.height - 2, 2);
    const m = basic({ map: tx(c) });
    vCache[id] = m;
    return m;
  }
  const DACH = [RED, "#c2563a", "#7a7d82", "#b5452f", "#9a5b3c", "#5f6a72", "#d9774a"];
  function roofMat(v = 0) {
    return inkMat(DACH[v % DACH.length], 1);
  }
  function flatMat(col) {
    const id = "f|" + col;
    if (vCache[id]) return vCache[id];
    const c = mk(128, 128),
      x = c.getContext("2d");
    seed = 9;
    x.fillStyle = "#fff";
    x.fillRect(0, 0, 128, 128);
    hatch(x, 0, 0, 128, 128, col || LIGHT, 6, 40, 1, 0.5);
    return (vCache[id] = basic({ map: tx(c) }));
  }

  function treeMat(kind) {
    const id = "t" + kind;
    if (vCache[id]) return vCache[id];
    const c = mk(160, 240),
      x = c.getContext("2d");
    seed = 17 + kind;
    x.clearRect(0, 0, 160, 240);
    x.fillStyle = "#7a6a58";
    x.fillRect(74, 150, 12, 90);
    pline(x, 74, 150, 74, 238, 1.6);
    pline(x, 86, 150, 86, 238, 1.6);
    const blob = (cx, cy, r) => {
      x.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.01; a += Math.PI / 7) {
        const rr = r * (0.86 + rnd() * 0.22);
        x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      }
      x.closePath();
      x.fillStyle = "#e6efdc";
      x.fill();
      x.lineWidth = 2.2;
      x.strokeStyle = PENCIL;
      x.stroke();
    };
    if (kind === 1) {
      x.beginPath();
      x.moveTo(80, 8);
      x.lineTo(140, 190);
      x.lineTo(20, 190);
      x.closePath();
      x.fillStyle = "#dfe9d4";
      x.fill();
      x.lineWidth = 2.2;
      x.strokeStyle = PENCIL;
      x.stroke();
      x.save();
      x.clip();
      hatch(x, 0, 0, 160, 200, "#5f7f4b", 8, -45, 1.2, 0.6);
      x.restore();
    } else if (kind === 2) {
      blob(55, 180, 40);
      blob(110, 175, 42);
      blob(82, 140, 44);
      x.save();
      hatch(x, 20, 100, 120, 120, "#5f7f4b", 9, 40, 1, 0.35);
      x.restore();
    } else {
      blob(80, 85, 72);
      x.save();
      x.beginPath();
      x.arc(80, 85, 66, 0, 7);
      x.clip();
      hatch(x, 0, 0, 160, 170, "#5f7f4b", 8, 35, 1.2, 0.5);
      x.restore();
    }
    return (vCache[id] = new THREE.SpriteMaterial({ map: tx(c), transparent: true, alphaTest: 0.35 }));
  }

  /* Himmel wie gezeichnet: Verlauf hellblau → warmweiss, Wolken mit Bleistift-Umriss */
  function skyTex() {
    const c = mk(2048, 512),
      x = c.getContext("2d");
    seed = 31;
    const gr = x.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, "#6fbdf0");
    gr.addColorStop(0.6, "#9fd6f7");
    gr.addColorStop(0.84, "#cdebfb");
    gr.addColorStop(0.97, SKY);
    gr.addColorStop(1, SKY);
    x.fillStyle = gr;
    x.fillRect(0, 0, 2048, 512);
    for (let i = 0; i < 30000; i++) {
      x.fillStyle = `rgba(255,255,255,${rnd() * 0.08})`;
      x.fillRect(rnd() * 2048, rnd() * 512, 1, 1);
    }
    const cloud = (cx, cy, sc) => {
      const B = [
        [0, 0, 26],
        [30, -12, 32],
        [66, -4, 28],
        [92, 6, 20],
        [40, 10, 24]
      ];
      x.beginPath();
      B.forEach(([dx, dy, r]) => x.arc(cx + dx * sc, cy + dy * sc, r * sc, 0, Math.PI * 2));
      x.fillStyle = "#fff";
      x.fill();
      x.lineWidth = 1.6;
      x.strokeStyle = "rgba(29,29,29,.45)";
      B.slice(0, 4).forEach(([dx, dy, r]) => {
        x.beginPath();
        x.arc(cx + dx * sc, cy + dy * sc, r * sc, Math.PI * 1.05, Math.PI * 1.95);
        x.stroke();
      });
    };
    [
      [120, 455, 0.3],
      [300, 430, 0.4],
      [520, 460, 0.28],
      [760, 440, 0.38],
      [1010, 425, 0.45],
      [1200, 458, 0.3],
      [1330, 435, 0.36],
      [1640, 445, 0.4],
      [1880, 430, 0.34],
      [250, 380, 0.5],
      [1180, 370, 0.55],
      [1560, 360, 0.5],
      [640, 365, 0.45],
      [1950, 390, 0.4]
    ].forEach(a => cloud(...a));
    const t = tx(c, true);
    return t;
  }
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(8000, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, fog: false, depthWrite: false })
  );
  skyDome.position.y = -200;
  skyDome.renderOrder = -40;
  scene.add(skyDome);
  /* Farbe wie mit Filzstift ausgemalt (für Hügel, Bäume, Dächer) */
  function inkMat(col, dark) {
    const id = "i|" + col + dark;
    if (vCache[id]) return vCache[id];
    const S = 128,
      c = mk(S, S),
      x = c.getContext("2d");
    seed = 41 + (dark || 0);
    x.fillStyle = "#fbfaf5";
    x.fillRect(0, 0, S, S);
    x.fillStyle = col;
    x.globalAlpha = 0.88;
    x.fillRect(0, 0, S, S);
    x.strokeStyle = col;
    x.lineWidth = 3;
    x.globalAlpha = 0.55;
    for (let k = -S; k < S * 2; k += 9) {
      x.beginPath();
      x.moveTo(k + rnd() * 3, 0);
      x.lineTo(k - S + rnd() * 3, S);
      x.stroke();
    }
    if (dark) {
      x.strokeStyle = "rgba(29,29,29,.22)";
      x.lineWidth = 1.1;
      x.globalAlpha = 1;
      for (let k = -S; k < S * 2; k += dark > 1 ? 5 : 8) {
        x.beginPath();
        x.moveTo(k, 0);
        x.lineTo(k - S * 0.7, S);
        x.stroke();
      }
    }
    x.globalAlpha = 1;
    for (let i = 0; i < 900; i++) {
      x.fillStyle = `rgba(255,255,255,${rnd() * 0.18})`;
      x.fillRect(rnd() * S, rnd() * S, 1, 1);
    }
    return (vCache[id] = basic({ map: tx(c, true) }));
  }
  /* Wiese: hellgrün mit gezeichneten Halmen */
  function grassTex() {
    const c = mk(512, 512),
      x = c.getContext("2d");
    seed = 51;
    x.fillStyle = GROUND;
    x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) {
      x.fillStyle = `rgba(${rnd() < 0.5 ? "90,180,95" : "255,255,255"},${rnd() * 0.12})`;
      x.fillRect(rnd() * 512, rnd() * 512, 2, 2);
    }
    x.lineCap = "round";
    for (let i = 0; i < 1400; i++) {
      const a = rnd() * 512,
        b = rnd() * 512,
        l = 5 + rnd() * 6;
      x.strokeStyle = rnd() < 0.5 ? "#5bbf6c" : "#7ccf79";
      x.lineWidth = 1.4;
      x.beginPath();
      x.moveTo(a, b);
      x.lineTo(a - 2 - rnd() * 2, b - l);
      x.moveTo(a + 2, b);
      x.lineTo(a + 2.5, b - l * 1.1);
      x.moveTo(a + 4, b);
      x.lineTo(a + 6.5, b - l * 0.8);
      x.stroke();
    }
    return tx(c, true);
  }
  const GRASS = grassTex(),
    GRASS_MM = 120; // eine Kachel Grastextur = 12 cm
  const floorT = GRASS.clone();
  floorT.needsUpdate = true;
  floorT.repeat.set(80000 / GRASS_MM, 80000 / GRASS_MM);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(80000, 80000),
    new THREE.MeshBasicMaterial({ map: floorT, side: THREE.DoubleSide, depthWrite: false, depthTest: false })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  floor.renderOrder = -30;
  scene.add(floor);
  /* Hügel rundherum: begrenzen die Welt (zwei Reihen, gezeichneter Umriss) */
  const hillG = new THREE.Group();
  scene.add(hillG);
  function hillRing(cx, cz, R, h, col, n, sd) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2,
        y = h * (0.55 + 0.45 * Math.abs(Math.sin(a * 3 + sd)) * (0.6 + 0.4 * Math.sin(a * 7 + sd * 2)));
      pts.push([cx + Math.cos(a) * R, y, cz + Math.sin(a) * R]);
    }
    const pos = [],
      uv = [];
    for (let i = 0; i < n; i++) {
      const [x0, y0, z0] = pts[i],
        [x1, y1, z1] = pts[i + 1];
      pos.push(x0, 0, z0, x1, 0, z1, x1, y1, z1, x0, 0, z0, x1, y1, z1, x0, y0, z0);
      const u0 = ((i / n) * R) / 220,
        u1 = (((i + 1) / n) * R) / 220;
      uv.push(u0, 0, u1, 0, u1, h / 220, u0, 0, u1, h / 220, u0, h / 220);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const m = inkMat(col, 1).clone();
    m.fog = false;
    hillG.add(new THREE.Mesh(g, m));
    const lp = [];
    pts.forEach(q => lp.push(q[0], q[1], q[2]));
    const lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.Float32BufferAttribute(lp, 3));
    hillG.add(new THREE.Line(lg, new THREE.LineBasicMaterial({ color: PENCIL, fog: false })));
  }
  function buildHills() {
    disposeGroup(hillG);
    const VB = A.vb();
    if (!VB) return;
    const cx = VB.x + VB.w / 2,
      cz = VB.y + VB.h / 2,
      R = Math.max(VB.w, VB.h) / 2 + 2400;
    hillRing(cx, cz, R * 1.5, 330, "#c9dcc0", 90, 1.3);
    hillRing(cx, cz, R, 150, "#9fd59a", 120, 4.1);
  }
  /* Matrix einer SVG-Gruppe bis zur Karte */
  function matOf(g, svg) {
    let m = [1, 0, 0, 1, 0, 0];
    for (let n = g; n && n !== svg; n = n.parentNode) {
      const tl = n.transform && n.transform.baseVal;
      if (tl && tl.numberOfItems) {
        const q = tl.consolidate().matrix;
        m = [
          q.a * m[0] + q.c * m[1],
          q.b * m[0] + q.d * m[1],
          q.a * m[2] + q.c * m[3],
          q.b * m[2] + q.d * m[3],
          q.a * m[4] + q.c * m[5] + q.e,
          q.b * m[4] + q.d * m[5] + q.f
        ];
      }
    }
    return m;
  }
  const ap = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

  /* Walmdach: First kürzer, an allen vier Seiten geneigt; Unterkante auf y = 0 */
  function hip(w, h, d) {
    const along = w >= d,
      L = (along ? w : d) / 2,
      B = (along ? d : w) / 2,
      r = Math.max(0.01, L - B * 0.95),
      p = [];
    const P = (u, y, v) => (along ? [u, y, v] : [v, y, u]);
    const A = P(-L, 0, -B),
      B1 = P(L, 0, -B),
      C = P(L, 0, B),
      D = P(-L, 0, B),
      E = P(-r, h, 0),
      F = P(r, h, 0);
    [
      [A, B1, F],
      [A, F, E],
      [D, E, F],
      [D, F, C],
      [A, E, D],
      [B1, C, F],
      [A, D, C],
      [A, C, B1]
    ].forEach(t => t.forEach(v => p.push(...v)));
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    const uv = [];
    for (let k = 0; k < p.length / 3; k++) uv.push(p[k * 3] / (2 * (along ? L : B)) + 0.5, p[k * 3 + 2] / (2 * (along ? B : L)) + 0.5);
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  }
  /* Kleines Bauteil (Kiste) an ein Haus hängen, mit Bleistiftkanten */
  function teil(g, w, h, d, x, y, z, mat, kanten = true) {
    const geo = new THREE.BoxGeometry(w, h, d),
      m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    g.add(m);
    if (!kanten) return m;
    if (w > 2.5 && h > 2.5 && d > 2.5) edgeLines(geo, m, 0);
    else m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), lineMat));
    return m;
  }
  /* Hausdetails (Wunsch 17.12.2026: «4× mehr Details und Variationen»): Sockel, Fensterbänke, Haustür mit Vordach und Stufe,
     Dachformen (Sattel, Walm, flach mit Attika), Dachgauben, Solardach, Balkone, verschiedene Kamine.
     Alles aus wenigen gemeinsamen Materialien, darum werden die Teile mit den Häusern zusammengefasst (kaum mehr Zeichenaufrufe). */
  const TUERF = ["#8a5a2b", "#3b6fb0", "#3f8f5a", "#b0453b", "#5a4a3a", "#6d5aa8"];
  function hausDetails(g, w, d, hh, rh2, vv, mat, tuer) {
    const along = w >= d,
      weiss = flatMat("#ffffff"),
      sockelM = inkMat("#b9b1a3", 1);
    /* Sockel */
    teil(g, w + 1.6, Math.min(6, hh * 0.1), d + 1.6, 0, Math.min(3, hh * 0.05), 0, sockelM);
    /* Fensterbänke an allen vier Seiten (passend zu den Fenstern im Wandbild) */
    const rows = Math.max(1, Math.floor(hh / 15));
    [
      [w, 0],
      [w, 1],
      [d, 2],
      [d, 3]
    ].forEach(([fw, fi]) => {
      const cols = Math.max(1, Math.round(fw / 16)),
        cw = fw / cols,
        rH = hh / rows,
        sw = cw * 0.42 + 2;
      for (let r = 0; r < rows; r++)
        for (let q = 0; q < cols; q++) {
          const u = -fw / 2 + (q + 0.5) * cw,
            y = hh - (r + 0.67) * rH - 0.6;
          if (y < 7) continue;
          if (r === rows - 1 && fi === (tuer > 0 ? 0 : 1) && Math.abs(u) < cw * 0.6) continue;
          if (fi === 0) teil(g, sw, 1.2, 2.2, u, y, d / 2 + 1, weiss, false);
          else if (fi === 1) teil(g, sw, 1.2, 2.2, -u, y, -d / 2 - 1, weiss, false);
          else if (fi === 2) teil(g, 2.2, 1.2, sw, w / 2 + 1, y, -u, weiss, false);
          else teil(g, 2.2, 1.2, sw, -w / 2 - 1, y, u, weiss, false);
        }
    });
    if (mat === "laden") return;
    /* Haustür mit Vordach und Stufe auf der Strassenseite */
    if (hh <= 140 && hh >= 35) {
      const zt = tuer * (d / 2 + 0.7),
        tx0 = 0,
        tf = inkMat(TUERF[vv % TUERF.length], 1);
      teil(g, 10, 22, 1.4, tx0, 11 + 1, zt, tf);
      teil(g, 1.2, 1.2, 1.6, tx0 + 3, 12.5, zt + tuer * 0.8, flatMat("#ffd23a"));
      teil(g, 17, 1.4, 7, tx0, 25.5, tuer * (d / 2 + 3.5), roofMat(Math.floor(vv / 5)));
      teil(g, 15, 2, 5, tx0, 1, tuer * (d / 2 + 2.5), sockelM);
    }
    /* Balkon an der Strassenseite (bei höheren Häusern) */
    if (vv % 5 === 2 && hh >= 50 && w >= 50) {
      const y = Math.floor(rows / 2) * (hh / rows),
        bw = w * 0.42,
        bz = tuer * (d / 2 + 4.5),
        bu = tuer > 0 ? w * 0.22 : -w * 0.22;
      teil(g, bw, 1.6, 9, bu, y, bz, weiss);
      teil(g, bw, 6, 0.8, bu, y + 3.8, tuer * (d / 2 + 8.8), inkMat(WAND[(vv + 2) % WAND.length][1], 1));
    }
    if (!rh2) {
      /* Flachdach: Attika rundum, manchmal Lüftung oder Dachgarten */
      const at = flatMat("#9a958c");
      teil(g, w + 0.8, 3, 1.4, 0, hh + 1.5, d / 2, at);
      teil(g, w + 0.8, 3, 1.4, 0, hh + 1.5, -d / 2, at);
      teil(g, 1.4, 3, d, w / 2, hh + 1.5, 0, at);
      teil(g, 1.4, 3, d, -w / 2, hh + 1.5, 0, at);
      if (vv % 3 === 0) teil(g, Math.min(16, w * 0.2), 7, Math.min(12, d * 0.2), -w * 0.25, hh + 3.5, -d * 0.2, flatMat(LIGHT));
      if (vv % 4 === 1) {
        const hg = new THREE.BoxGeometry(w * 0.5, 2.5, d * 0.4),
          hm = new THREE.Mesh(hg, inkMat("#7fbf6a", 1));
        hm.position.set(w * 0.15, hh + 1.3, d * 0.1);
        g.add(hm);
      }
      return;
    }
    /* Dachgauben auf der Strassenseite, Solardach auf der anderen */
    const L = (along ? w : d) * 0.54,
      B = (along ? d : w) * 0.54,
      slope = Math.atan2(rh2, B),
      nG = rh2 >= 17 && L >= 30 ? (L >= 45 ? (vv >> 1) % 3 : (vv >> 1) % 2) : 0,
      side = along ? tuer : 1;
    for (let k = 0; k < nG; k++) {
      const u = nG === 1 ? 0 : (k - 0.5) * L * 0.75,
        vOff = B * 0.45,
        yb = hh + rh2 * (1 - 0.45) - 1,
        gw = Math.min(16, L * 0.3),
        gg = new THREE.Group();
      gg.position.set(along ? u : side * vOff, yb, along ? side * vOff : u);
      gg.rotation.y = along ? (side > 0 ? 0 : Math.PI) : side > 0 ? Math.PI / 2 : -Math.PI / 2;
      const gh = Math.min(11, rh2 * 0.3);
      teil(gg, gw, gh, 10, 0, gh / 2, 0, wallMat(16, 11, mat, vv % 12));
      teil(gg, gw * 0.5, gh * 0.55, 0.8, 0, gh * 0.55, 5.2, flatMat("#f6f6f3"));
      /* Gaubendach: First quer zum Hausdach (zeigt nach vorne) */
      const rg = gable(gw * 1.2, 6, Math.max(13, gw * 1.2 + 1)),
        rm = new THREE.Mesh(rg, roofMat(Math.floor(vv / 12)));
      rm.position.y = gh;
      gg.add(rm);
      const re = new THREE.LineSegments(new THREE.EdgesGeometry(rg), lineMat);
      re.rotation.copy(rm.rotation);
      re.position.copy(rm.position);
      gg.add(re);
      g.add(gg);
    }
    if (vv % 4 === 3 && L >= 40) {
      const pw = L * 1.1,
        pd = (B / Math.cos(slope)) * 0.6,
        y = hh + rh2 * 0.5 + 0.8,
        off = -side * B * 0.5;
      const pm = new THREE.Mesh(new THREE.BoxGeometry(along ? pw : pd, 0.8, along ? pd : pw), inkMat("#2f3f6a", 1));
      pm.position.set(along ? 0 : off, y, along ? off : 0);
      if (along) pm.rotation.x = side > 0 ? -slope : slope;
      else pm.rotation.z = side > 0 ? slope : -slope;
      g.add(pm);
    }
  }
  function box(m, rx, ry, rw, rh, H, mat, roof, tuer = 1) {
    const s = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) || 1,
      a = Math.atan2(m[1], m[0]),
      c = ap(m, rx + rw / 2, ry + rh / 2),
      w = rw * s,
      d = rh * s,
      hh = H * s;
    const g = new THREE.Group();
    g.position.set(c[0], 0, c[1]);
    g.rotation.y = -a;
    const geo = new THREE.BoxGeometry(w, hh, d);
    /* Abwechslung: Farbe aus der Lage des Hauses (bleibt bei jedem Laden gleich) */
    const v = vekAktiv ? Math.abs(Math.round(c[0] * 7.31 + c[1] * 3.17)) % 60 : 0,
      vw = v % 12;
    const mats = [
      wallMat(d, hh, mat, vw),
      wallMat(d, hh, mat, vw),
      flatMat(LIGHT),
      flatMat(LIGHT),
      wallMat(w, hh, mat, vw),
      wallMat(w, hh, mat, vw)
    ];
    const b = new THREE.Mesh(geo, mats);
    b.position.y = hh / 2;
    g.add(b);
    edgeLines(geo, g, hh / 2);
    /* Abwechslung auch ohne Vektorboden: eigene Zahl je Haus aus der Lage */
    const vv = Math.abs(Math.round(c[0] * 3.71 + c[1] * 5.13)) % 60;
    if (roof) {
      const rh2 = roof * s * (vv % 6 === 4 ? 1.35 : vv % 6 === 1 ? 0.8 : 1),
        cg = (vv % 4 === 1 ? hip : gable)(w * 1.08, rh2, d * 1.08);
      const r = new THREE.Mesh(cg, roofMat(Math.floor(v / 12)));
      r.position.y = hh;
      g.add(r);
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(cg), lineMat);
      e.position.copy(r.position);
      g.add(e);
      const ch = new THREE.BoxGeometry(Math.min(w, d) * 0.085, rh2 * (0.6 + (vv % 3) * 0.1), Math.min(w, d) * 0.085),
        cm = new THREE.Mesh(ch, flatMat(RED));
      const along = w >= d;
      cm.position.set(along ? w * 0.25 * (vv % 2 ? -1 : 1) : d * 0.18, hh + rh2 * 0.75, along ? d * 0.18 : -d * 0.25 * (vv % 2 ? -1 : 1));
      g.add(cm);
      edgeLines(ch, cm, 0);
      hausDetails(g, w, d, hh, rh2, vv, mat, tuer);
    } else hausDetails(g, w, d, hh, 0, vv, mat, tuer);
    world.add(g);
    HOUSES.push({ g, x: c[0], z: c[1], r: Math.hypot(w, d) / 2, w, d, a, faded: false });
    return { g, top: hh + (roof ? roof * s : 0), c, s };
  }

  /* Stadtkachel im 3D: mehrstöckige Häuser (Stockwerk 3 m = 34 mm), Balkone, Dachaufbau, Baum im Hof */
  function stadtHouses(tx, tz, trees) {
    const L = stadtLayout(tx, tz);
    L.houses.forEach(h => {
      const r = box([1, 0, 0, 1, 0, 0], h.x, h.y, h.w, h.h, h.H, "haus", h.flat ? 0 : 30);
      if (h.flat) {
        const tb = new THREE.BoxGeometry(h.w * 0.25, 14, h.h * 0.22),
          tm = new THREE.Mesh(tb, flatMat(LIGHT));
        tm.position.set(h.x + h.w * 0.425, h.H + 7, h.y + h.h * 0.41);
        world.add(tm);
        edgeLines(tb, tm, 0);
      }
      if (h.balk) {
        const fl = Math.floor(h.H / 34);
        for (let f = 1; f < fl; f++)
          for (const fx of [0.25, 0.7]) {
            const bg = new THREE.BoxGeometry(h.w * 0.2, 3, 8),
              bm = new THREE.Mesh(bg, flatMat("#ffffff"));
            bm.position.set(h.x + h.w * fx, f * 34, h.y + h.h + 4);
            world.add(bm);
            edgeLines(bg, bm, 0);
          }
      }
      r.g.userData.stadt = 1;
    });
    trees.push({ x: L.court.x, z: L.court.y, s: 1.4, kind: 0 });
    if (L.velo) {
      const vg = new THREE.BoxGeometry(18, 10, 2),
        vm = new THREE.Mesh(vg, flatMat("#3b7dd8"));
      vm.position.set(L.court.x + 16, 5, L.court.y + 10);
      world.add(vm);
    }
  }
  /* Häuser im Massstab 1:87 (wie die Fahrzeuge): ein Einfamilienhaus ist etwa 10 × 8,5 m → 100 × 85 mm, Wände 60 mm, Dach 38 mm. */
  const boxW = (cx, cz, ang, w, d, H, mat, roof, tuer = 1) =>
    box([Math.cos(ang), Math.sin(ang), -Math.sin(ang), Math.cos(ang), cx, cz], -w / 2, -d / 2, w, d, H, mat, roof, tuer);
  const SZ = {
    haus: [100, 85, 60, 38],
    grosi: [92, 80, 56, 36],
    post: [120, 90, 70, 0],
    laden: [120, 80, 55, 0],
    bahnhof: [230, 90, 85, 30],
    schule: [200, 85, 100, 0],
    spital: [250, 140, 120, 0],
    sport: [120, 40, 20, 0]
  };
  /* Tunnel in 3D: ein Felsrücken über der Strasse mit gewölbter Öffnung an beiden Enden (Portal aus Stein).
     Innen dunkel, man sieht durch bis zum anderen Ende. Fahrzeuge fahren hinein (die Öffnung ist höher als ein Bus). */
  function tunnel3d(p) {
    const T = 150,
      len = T - 20,
      rw = p.w / 2 + 3 /* halbe Breite der Öffnung wie in der Draufsicht */,
      wallH = 30,
      ow = p.w + 70,
      oh = wallH + rw + 34;
    /* Bogen als «C» ohne Boden: so liegt in der Öffnung nichts auf der Strasse */
    const band = (rIn, outer) => {
      const sh = new THREE.Shape();
      outer(sh);
      sh.lineTo(rIn, 0);
      sh.lineTo(rIn, wallH);
      sh.absarc(0, wallH, rIn, 0, Math.PI, false);
      sh.lineTo(-rIn, 0);
      sh.closePath();
      return sh;
    };
    const archOut = r => sh => {
      sh.moveTo(-r, 0);
      sh.lineTo(-r, wallH);
      sh.absarc(0, wallH, r, Math.PI, 0, true);
      sh.lineTo(r, 0);
    };
    const ext = (sh, depth) => new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 12 });
    const g = new THREE.Group();
    /* Felsrücken */
    const geo = ext(
      band(rw + 2, sh => {
        sh.moveTo(-ow / 2, 0);
        sh.lineTo(-ow / 2 + 12, oh * 0.7);
        sh.quadraticCurveTo(0, oh * 1.25, ow / 2 - 12, oh * 0.7);
        sh.lineTo(ow / 2, 0);
      }),
      len
    );
    const rock = new THREE.Mesh(geo, inkMat("#cfc4ae", 1));
    g.add(rock);
    edgeLines(geo, rock, 0);
    /* innen dunkel */
    g.add(new THREE.Mesh(ext(band(rw, archOut(rw + 2)), len), new THREE.MeshBasicMaterial({ color: "#4a443b", side: THREE.DoubleSide })));
    /* Portal: Steinrahmen um die Öffnung, an beiden Enden */
    [0, len].forEach(z => {
      const rg = ext(band(rw, archOut(rw + 8)), 4),
        rm = new THREE.Mesh(rg, inkMat("#a89e8c", 1));
      rm.position.z = z ? len : -4;
      g.add(rm);
      edgeLines(rg, rm, 0);
    });
    /* Berg obendrauf */
    [
      [-0.22, 0.3, 34, 46],
      [0.18, 0.62, 30, 40]
    ].forEach(([u, v, r, H], j) => {
      const cg = new THREE.ConeGeometry(r, H, 9, 1),
        cm = new THREE.Mesh(cg, inkMat(j ? "#d9cfbd" : "#cfc4ae", 1));
      cm.position.set(u * ow, oh * 0.85 + H / 2 - 8, v * len);
      g.add(cm);
      edgeLines(cg, cm, 0);
    });
    if (p.ns) g.position.set(p.x * T + T / 2, 0, p.y * T + 10);
    else {
      g.rotation.y = Math.PI / 2;
      g.position.set(p.x * T + 10, 0, p.y * T + T / 2);
    }
    world.add(g);
  }
  /* Liegt ein Punkt (Weltkoordinaten) auf einer Strassenfläche der Draufsicht? */
  function roadTester(svg) {
    const L = [...svg.querySelectorAll(".road")].map(el => {
      const m = matOf(el, svg),
        det = m[0] * m[3] - m[1] * m[2] || 1;
      let bb;
      try {
        const b = el.getBBox(),
          P = [
            [b.x, b.y],
            [b.x + b.width, b.y],
            [b.x, b.y + b.height],
            [b.x + b.width, b.y + b.height]
          ].map(q => ap(m, q[0], q[1]));
        bb = [Math.min(...P.map(q => q[0])), Math.min(...P.map(q => q[1])), Math.max(...P.map(q => q[0])), Math.max(...P.map(q => q[1]))];
      } catch (e) {
        bb = [-1e9, -1e9, 1e9, 1e9];
      }
      return {
        el,
        bb,
        inv: [m[3] / det, -m[1] / det, -m[2] / det, m[0] / det, (m[2] * m[5] - m[3] * m[4]) / det, (m[1] * m[4] - m[0] * m[5]) / det]
      };
    });
    /* eigene Prüfung für Vielecke und Rechtecke (läuft in jedem Browser); Bögen: Browser fragen, sonst vorsichtig «ja» */
    const inPoly = (px, py, P) => {
      let c = false;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const a = P[i],
          b = P[j];
        if (a.y > py !== b.y > py && px < ((b.x - a.x) * (py - a.y)) / (b.y - a.y) + a.x) c = !c;
      }
      return c;
    };
    return (x, y) =>
      L.some(({ el, bb, inv }) => {
        if (x < bb[0] || x > bb[2] || y < bb[1] || y > bb[3]) return false;
        const lx = inv[0] * x + inv[2] * y + inv[4],
          ly = inv[1] * x + inv[3] * y + inv[5],
          tag = el.tagName.toLowerCase();
        if (tag === "polygon") {
          const P = [...el.points].map(q => ({ x: q.x, y: q.y }));
          return inPoly(lx, ly, P);
        }
        if (tag === "rect") {
          const rx = +el.getAttribute("x") || 0,
            ry = +el.getAttribute("y") || 0,
            rw = +el.getAttribute("width") || 0,
            rh = +el.getAttribute("height") || 0;
          return lx >= rx && lx <= rx + rw && ly >= ry && ly <= ry + rh;
        }
        try {
          const pt = svg.createSVGPoint ? svg.createSVGPoint() : new DOMPoint();
          pt.x = lx;
          pt.y = ly;
          return el.isPointInFill(pt);
        } catch (e) {
          return true;
        }
      });
  }
  /* Liegt ein Punkt auf Strasse, Gleis, Wasser …? (nach buildPlaces gesetzt; für Gras und Wiese) */
  let belegtAt = null;
  /* Grundrisse der schon gebauten Häuser (gedrehte Rechtecke), damit sich keine überschneiden */
  let GRUND = [];
  const grundEcken = (c, ax, aw, w, d) =>
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ].map(([u, v]) => [c[0] + (ax[0] * u * w + aw[0] * v * d) / 2, c[1] + (ax[1] * u * w + aw[1] * v * d) / 2]);
  const getrennt = (P, Q) => {
    for (const S of [P, Q])
      for (let i = 0; i < 4; i++) {
        const a = S[i],
          b = S[(i + 1) % 4],
          nx = b[1] - a[1],
          ny = a[0] - b[0],
          p = P.map(q => nx * q[0] + ny * q[1]),
          r = Q.map(q => nx * q[0] + ny * q[1]);
        if (Math.max(...p) <= Math.min(...r) || Math.max(...r) <= Math.min(...p)) return true;
      }
    return false;
  };
  const ueberlappt = (c, ax, aw, w, d) => {
    const P = grundEcken(c, ax, aw, w, d),
      rr = Math.hypot(w, d) / 2;
    return GRUND.some(g => Math.hypot(g.c[0] - c[0], g.c[1] - c[1]) < rr + g.r && !getrennt(P, g.P));
  };
  const platzHaus = (c, ax, aw, w, d) => GRUND.push({ c: [c[0], c[1]], r: Math.hypot(w, d) / 2, P: grundEcken(c, ax, aw, w, d) });
  /* Gärten hinter den Wohnhäusern (Wunsch 18.12.2026: «Zäune, Gärten»): Rasen, Zaun oder Hecke an drei Seiten,
     Gartentor, Beete mit Blumen, manchmal Gartenhaus, Trampolin, Wäscheständer oder Obstbaum. Nur wo frei ist
     (keine Strasse, kein Gleis, kein Wasser, kein anderes Haus oder anderer Garten). Erst nach allen Häusern gebaut. */
  let GARTEN_HAEUSER = [];
  function gaerten(onRoad, extraT) {
    const ZAUN = [flatMat("#ffffff"), inkMat("#b07a45", 1), inkMat("#7d8a8f", 1)],
      HECKE = inkMat("#3f9a50", 1),
      RASEN = inkMat("#a8d48a", 0),
      ERDE = inkMat("#8a5a2b", 1),
      BLUME = ["#ff5a4e", "#ffd23a", "#ff8fc7", "#a777ff", "#ffffff"].map(f => flatMat(f));
    GARTEN_HAEUSER.forEach(h => {
      const vv = Math.abs(Math.round(h.c[0] * 2.37 + h.c[1] * 4.91)) % 60,
        neg = q => [-q[0], -q[1]],
        /* hinter dem Haus, sonst daneben (links oder rechts, je nach Haus zuerst) */
        seiten = [
          { dir: h.aw, quer: h.ax, W: h.w + 8, halb: h.d / 2 },
          { dir: h.ax, quer: neg(h.aw), W: h.d + 4, halb: h.w / 2 },
          { dir: neg(h.ax), quer: h.aw, W: h.d + 4, halb: h.w / 2 }
        ];
      if (vv % 2) seiten.push(seiten.splice(1, 1)[0]);
      const passt = (S, cc, D) => {
        for (let u = -0.5; u <= 0.501; u += 0.125)
          for (let v = -0.5; v <= 0.501; v += 0.25) {
            const x = cc[0] + S.quer[0] * u * S.W + S.dir[0] * v * D,
              y = cc[1] + S.quer[1] * u * S.W + S.dir[1] * v * D;
            if ((A.frei && !A.frei(x, y)) || onRoad(x, y)) return false;
          }
        return !ueberlappt(cc, S.quer, S.dir, S.W - 2, D - 2);
      };
      let S = null,
        D = 0,
        cc = null;
      suche: for (const T of seiten)
        for (const t of [48, 40, 32, 24, 16]) {
          const q = [h.c[0] + T.dir[0] * (T.halb + t / 2 + 1), h.c[1] + T.dir[1] * (T.halb + t / 2 + 1)];
          if (passt(T, q, t)) {
            S = T;
            D = t;
            cc = q;
            break suche;
          }
        }
      if (!S) return;
      platzHaus(cc, S.quer, S.dir, S.W, D);
      const g = new THREE.Group();
      g.position.set(cc[0], 0, cc[1]);
      /* lokales z zeigt vom Haus weg; kein Spiegeln, sonst stimmen die Flächen beim Zusammenfassen nicht */
      g.rotation.y = Math.atan2(S.dir[0], S.dir[1]);
      world.add(g);
      const W = S.W;
      const rm = new THREE.Mesh(new THREE.BoxGeometry(W - 1, 0.4, D - 1), RASEN);
      rm.position.y = 0.2;
      g.add(rm);
      /* Zaun oder Hecke: links, rechts, hinten; vorne steht das Haus */
      const hecke = vv % 4 === 0,
        zm = ZAUN[vv % 3],
        seite = (x0, z0, x1, z1, tor) => {
          const L = Math.hypot(x1 - x0, z1 - z0),
            mx = (x0 + x1) / 2,
            mz = (z0 + z1) / 2,
            langX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
          if (hecke) {
            teil(g, langX ? L : 2.6, 5.5, langX ? 2.6 : L, mx, 2.75, mz, HECKE);
            return;
          }
          /* Latten (Staketenzaun) als eine Reihe schmaler Kisten, zwei Querbalken, Tor in der Mitte */
          const n = Math.max(2, Math.round(L / 3.2));
          for (let i = 0; i <= n; i++) {
            const f = i / n,
              x = x0 + (x1 - x0) * f,
              z = z0 + (z1 - z0) * f;
            if (tor && Math.abs(f - 0.5) < 0.08) continue;
            teil(g, 0.9, 5.2, 0.9, x, 2.6, z, zm, false);
          }
          [1.6, 3.9].forEach(y => teil(g, langX ? L : 0.6, 0.7, langX ? 0.6 : L, mx, y, mz, zm, false));
        };
      seite(-W / 2, -D / 2, -W / 2, D / 2);
      seite(W / 2, -D / 2, W / 2, D / 2);
      seite(-W / 2, D / 2, W / 2, D / 2, true);
      /* Beete mit Blumen */
      const nB = 1 + (vv % 2);
      for (let b = 0; b < nB; b++) {
        const bx = -W / 2 + 8 + b * (W * 0.32),
          bz = D / 2 - 6,
          bw = Math.min(22, W * 0.25);
        teil(g, bw, 1, 5, bx + bw / 2, 0.5, bz, ERDE, false);
        for (let f = 0; f < 5; f++) teil(g, 1.4, 1.4, 1.4, bx + 2 + f * (bw - 4) / 4, 1.6, bz + (f % 2 ? 1 : -1), BLUME[(f + vv) % 5], false);
      }
      /* Weg vom Haus zum Gartentor */
      teil(g, 4, 0.5, D - 2, 0, 0.45, 0, flatMat("#d6cfc2"), false);
      /* Extras */
      if (vv % 4 === 1 && D >= 30) {
        /* Gartenhaus */
        const sx = W / 2 - 10,
          sz2 = -D / 2 + 9;
        teil(g, 13, 9, 11, sx, 4.5, sz2, inkMat("#b07a45", 1));
        const rg = gable(15, 5, 13),
          r2 = new THREE.Mesh(rg, roofMat(vv));
        r2.position.set(sx, 9, sz2);
        g.add(r2);
        edgeLines(rg, r2, 0);
      } else if (vv % 4 === 2 && D >= 30) {
        /* Trampolin */
        const tg = new THREE.CylinderGeometry(8, 8, 1, 18),
          tm = new THREE.Mesh(tg, inkMat("#2f3f6a", 1));
        tm.position.set(W / 2 - 12, 5, -2);
        g.add(tm);
        edgeLines(tg, tm, 0);
        [0, 1, 2, 3].forEach(k => teil(g, 0.8, 5, 0.8, W / 2 - 12 + Math.cos(k * 1.57 + 0.78) * 7, 2.5, -2 + Math.sin(k * 1.57 + 0.78) * 7, flatMat(LIGHT), false));
      } else if (vv % 4 === 3) {
        /* Wäscheständer mit Wäsche */
        const wx = W / 2 - 10,
          wz = 0;
        teil(g, 0.8, 14, 0.8, wx, 7, wz, flatMat(LIGHT), false);
        teil(g, 12, 0.4, 0.4, wx, 13.5, wz, flatMat(LIGHT), false);
        ["#ff5a4e", "#3aa0ff", "#ffd23a"].forEach((f, i) => teil(g, 3, 4, 0.3, wx - 4 + i * 4, 11.3, wz, flatMat(f), false));
      }
      /* Obstbaum oder Busch in der Ecke */
      if (vv % 3 !== 1) {
        /* lokal x = -W/2 + 7, z = -D/2 + 7 (lokales x zeigt nach (dir.z, -dir.x)), weg vom Gartenhaus */
        const lx = -W / 2 + 7,
          lz = -D / 2 + 7,
          q = [cc[0] + S.dir[1] * lx + S.dir[0] * lz, cc[1] - S.dir[0] * lx + S.dir[1] * lz];
        extraT.push({ x: q[0], z: q[1], s: vv % 3 ? 0.55 : 0.7, kind: vv % 3 ? 2 : 0 });
      }
    });
  }
  function buildPlaces() {
    GRUND = [];
    GARTEN_HAEUSER = [];
    const svg = A.svg(),
      extraT = [],
      rt = roadTester(svg),
      onRoad = A.blocked ? (x, y) => A.blocked(x, y) || rt(x, y) : rt;
    belegtAt = onRoad;
    (A.places() || []).forEach(p => {
      const k = p.kind;
      if (k === "stadt") {
        stadtHouses(p.x, p.y, extraT);
        return;
      }
      if (k === "tunnel") {
        tunnel3d(p);
        return;
      }
      if (k === "berg") {
        [
          [0.3, 0.62, 0.42, 0.5, 120],
          [0.7, 0.66, 0.4, 0.46, 100],
          [0.5, 0.42, 0.5, 0.62, 165]
        ].forEach(([cx, cy, w, hh, H], j) => {
          const r = w * 150 * 0.7,
            geo = new THREE.ConeGeometry(r, H, 9, 1);
          const mm = new THREE.Mesh(geo, inkMat(j === 2 ? "#d9cfbd" : "#cfc4ae", 1));
          mm.position.set(p.x * 150 + cx * 150, H / 2, p.y * 150 + cy * 150);
          mm.rotation.y = j * 0.7;
          world.add(mm);
          edgeLines(geo, mm, 0);
          if (j === 2) {
            const sg = new THREE.ConeGeometry(r * 0.32, H * 0.32, 9, 1),
              sm = new THREE.Mesh(sg, flatMat("#ffffff"));
            sm.position.set(mm.position.x, H * 0.84, mm.position.z);
            sm.rotation.y = j * 0.7;
            world.add(sm);
          }
        });
        extraT.push({ x: p.x * 150 + 22, z: p.y * 150 + 130, s: 1.2, kind: 1 }, { x: p.x * 150 + 128, z: p.y * 150 + 24, s: 1.1, kind: 1 });
        return;
      }
      const m = matOf(p.g, svg),
        up = p.up,
        ux = Math.hypot(m[0], m[1]) || 1,
        uy = Math.hypot(m[2], m[3]) || 1,
        ax = [m[0] / ux, m[1] / ux],
        ay = [m[2] / uy, m[3] / uy],
        ang = Math.atan2(ax[1], ax[0]);
      const E0 = ap(m, (p.x || 0) + 50, (p.y || 0) + (up ? 0 : 60)),
        /* Strasse: Haus bei x,y; Kachelwelt: Gruppe mit eigener Lage (x = y = 0) */ aw = up ? ay : [-ay[0], -ay[1]],
        at = (dd, along = 0) => [E0[0] + aw[0] * dd + ax[0] * along, E0[1] + aw[1] * dd + ax[1] * along];
      const sz = k === "bild" ? [60, 30, 60, 0] : SZ[k] || SZ.haus;
      let [w, d, H, R] = sz;
      /* nie auf der Strasse: so weit nach aussen schieben, bis kein Eckpunkt mehr auf einer Strasse liegt */
      /* mit 6 mm Abstand rundum (Platzplan: Strasse, Busspur, Ausweichstelle, Gleis, Wasser) */
      let W2 = w + 12,
        D2 = d + 12;
      /* Prüfpunkte: Rand und Inneres (Gleise sind schmale Linien, darum dichter als früher);
         dazu Kacheln (Berg, Stadt, Fluss mit Ufer, Gleis) und schon gebaute Häuser (Rückmeldung 17.12.2026: Häuser ineinander) */
      const hits = cc => {
        const pts = [];
        for (let u = -0.5; u <= 0.501; u += 0.125) for (let v = -0.5; v <= 0.501; v += 0.25) pts.push([u, v]);
        const P = pts.map(([u, v]) => [cc[0] + ax[0] * u * W2 + aw[0] * v * D2, cc[1] + ax[1] * u * W2 + aw[1] * v * D2]);
        if (A.frei && P.some(q => !A.frei(q[0], q[1]))) return true;
        if (ueberlappt(cc, ax, aw, W2 - 8, D2 - 8)) return true;
        return P.some(q => onRoad(q[0], q[1]));
      };
      /* Nur wenig nach aussen schieben (höchstens 6 cm). Hat es dort keinen Platz (viele Orte an einer Kachel),
         wird das Haus kleiner; passt es auch klein nicht, steht kein Haus – sonst landet es weit weg auf einer anderen Strasse. */
      let off = d / 2 + 4,
        c = at(off),
        frei = false;
      let al = 0;
      suche: for (const f of [1, 0.8, 0.65, 0.5, 0.4]) {
        W2 = sz[0] * f + 12;
        D2 = sz[1] * f + 12;
        /* auch ein wenig der Strasse entlang ausweichen, wenn das Nachbarhaus im Weg steht */
        for (const a of [0, -12, 12, -24, 24]) {
          off = (sz[1] * f) / 2 + 4;
          c = at(off, a);
          for (let n = 0; n < 12 && hits(c); n++) {
            off += 5;
            c = at(off, a);
          }
          if (!hits(c)) {
            [w, d, H, R] = sz.map(q => q * f);
            al = a;
            frei = true;
            break suche;
          }
        }
      }
      if (!frei) return;
      /* Haustür zur Strasse: die Strasse liegt gegen aw */
      const tuer = aw[0] * Math.sin(ang) - aw[1] * Math.cos(ang) > 0 ? 1 : -1;
      platzHaus(c, ax, aw, w, d);
      if (k === "schule") platzHaus(at(off + d + 40 - (d / 2 + 4), al - w / 2 + 40), ax, aw, 80, 80);
      const at2 = (dd, a2 = 0) => at(dd + off - (d / 2 + 4), a2 + al);
      let r = null;
      if (k === "bild") {
        const sp = cardSprite(p.url, 70);
        sp.position.set(c[0], 0, c[1]);
        world.add(sp);
        return;
      }
      if (k === "kies") {
        [
          [-30, 40, 50],
          [25, 30, 40],
          [50, 55, 28]
        ].forEach(([al, dd, rr]) => {
          const q = at2(dd, al);
          const cn = new THREE.Mesh(new THREE.ConeGeometry(rr, rr * 0.7, 14), flatMat("#9a8f80"));
          cn.position.set(q[0], rr * 0.35, q[1]);
          world.add(cn);
        });
        return;
      }
      if (k === "bau") {
        const q = at2(40, -40),
          mast = new THREE.Mesh(new THREE.BoxGeometry(8, 360, 8), flatMat("#e8b020"));
        mast.position.set(q[0], 180, q[1]);
        world.add(mast);
        const q2 = at2(40, 60),
          boom = new THREE.Mesh(new THREE.BoxGeometry(260, 6, 6), flatMat("#e8b020"));
        boom.position.set(q2[0], 352, q2[1]);
        boom.rotation.y = -ang;
        world.add(boom);
        boxW(c[0], c[1], ang, 110, 80, 20, "haus", 0);
        return;
      }
      if (k === "schule") {
        r = boxW(c[0], c[1], ang, w, d, H, "haus", 0, tuer);
        const q = at2(d + 40, -w / 2 + 40);
        boxW(q[0], q[1], ang, 80, 80, H, "haus", 0);
      } else if (k === "laden") {
        r = boxW(c[0], c[1], ang, w, d, H, "laden", 0, tuer);
        const q = at2(-6);
        const awn = new THREE.Mesh(new THREE.BoxGeometry(w, 3, 16), flatMat(RED));
        awn.position.set(q[0], H * 0.62, q[1]);
        awn.rotation.y = -ang;
        world.add(awn);
      } else if (k === "spital") {
        r = boxW(c[0], c[1], ang, w, d, H, "haus", 0, tuer);
        const cr = label("+", { size: 18, bg: "#fff", ink: RED, line: RED });
        cr.position.set(r.c[0], r.top + 14, r.c[1]);
        world.add(cr);
      } else {
        r = boxW(c[0], c[1], ang, w, d, H, k === "laden" ? "laden" : "haus", R, tuer);
        if (R && k !== "laden") GARTEN_HAEUSER.push({ c: [c[0], c[1]], ax, aw, w, d });
      }
      if (r && KIND_DE[k]) {
        const lb = label(KIND_DE[k], { size: 8 });
        lb.position.set(r.c[0], r.top + 12, r.c[1]);
        world.add(lb);
      }
    });
    gaerten(onRoad, extraT);
    if (extraT.length) buildTrees(extraT, true);
    (A.pics ? A.pics() : []).forEach(p => {
      const img = new Image();
      img.onload = () => {
        const t = new THREE.Texture(img);
        t.needsUpdate = true;
        if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, alphaTest: 0.3 }));
        const hh = p.s * 0.35,
          ww = (hh * img.width) / img.height;
        sp.scale.set(ww, hh, 1);
        sp.position.set(p.x, hh / 2, p.y);
        world.add(sp);
      };
      img.src = p.url;
    });
    buildSigns(A.signs ? A.signs() : []);
    const svgT = A.trees() || [];
    buildTrees(
      svgT.map(t => {
        const m = matOf(t.g, svg),
          c = ap(m, t.x, t.y),
          sc = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) * (t.s || 1);
        return { x: c[0], z: c[1], s: sc, kind: t.kind === 1 ? 1 : t.kind === 2 ? 2 : 0 };
      })
    );
  }
  /* Verkehrstafeln als stehende Schilder an einer Stange; sie drehen sich immer zum Betrachter (wie die eingescannten Zeichnungen) */
  const SIGNTEX = {};
  function signTex(kind, v) {
    const key = kind + "|" + (v || "");
    if (SIGNTEX[key]) return SIGNTEX[key];
    const S = 128,
      name = kind === "name",
      c = mk(name ? Math.max(S, String(v).length * 30 + 60) : S, name ? 60 : S),
      x = c.getContext("2d"),
      W = c.width,
      H = c.height;
    x.lineJoin = "round";
    if (kind === "speed") {
      x.fillStyle = "#fff";
      x.beginPath();
      x.arc(64, 64, 58, 0, 7);
      x.fill();
      x.lineWidth = 14;
      x.strokeStyle = "#e8414f";
      x.stroke();
      x.lineWidth = 3;
      x.strokeStyle = PENCIL;
      x.beginPath();
      x.arc(64, 64, 64 - 2, 0, 7);
      x.stroke();
      x.fillStyle = PENCIL;
      x.font = `bold 56px ${HAND}`;
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillText(String(v), 64, 68);
    } else if (kind === "stop") {
      x.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = Math.PI / 8 + (k * Math.PI) / 4;
        x.lineTo(64 + Math.cos(a) * 60, 64 + Math.sin(a) * 60);
      }
      x.closePath();
      x.fillStyle = "#e8414f";
      x.fill();
      x.lineWidth = 6;
      x.strokeStyle = "#fff";
      x.stroke();
      x.fillStyle = "#fff";
      x.font = `bold 34px ${HAND}`;
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillText("STOP", 64, 66);
    } else if (kind === "yield") {
      x.beginPath();
      x.moveTo(6, 14);
      x.lineTo(122, 14);
      x.lineTo(64, 118);
      x.closePath();
      x.fillStyle = "#fff";
      x.fill();
      x.lineWidth = 14;
      x.strokeStyle = "#e8414f";
      x.stroke();
    } else if (kind === "prio") {
      x.save();
      x.translate(64, 64);
      x.rotate(Math.PI / 4);
      x.fillStyle = "#fff";
      x.fillRect(-44, -44, 88, 88);
      x.fillStyle = "#ffd23a";
      x.fillRect(-32, -32, 64, 64);
      x.lineWidth = 3;
      x.strokeStyle = PENCIL;
      x.strokeRect(-44, -44, 88, 88);
      x.restore();
    } else {
      x.fillStyle = "#fff";
      x.strokeStyle = PENCIL;
      x.lineWidth = 4;
      x.beginPath();
      x.moveTo(4, 4);
      x.lineTo(W - 30, 4);
      x.lineTo(W - 4, H / 2);
      x.lineTo(W - 30, H - 4);
      x.lineTo(4, H - 4);
      x.closePath();
      x.fill();
      x.stroke();
      x.fillStyle = PENCIL;
      x.font = `34px ${HAND}`;
      x.textBaseline = "middle";
      x.fillText(String(v), 16, H / 2 + 2);
    }
    return (SIGNTEX[key] = { map: tx(c), ar: W / H });
  }
  /* Tafeln als echte Formen (scharfe Kanten in jeder Entfernung, Wunsch 17.12.2026): Umriss, roter Rand und
     Bleistiftlinie sind Geometrie, nur die Schrift (Zahl, STOP, Strassenname) ist ein kleines, scharfes Schriftbild.
     Die Tafel schaut den ankommenden Fahrzeugen entgegen; hinten grau wie Blech. */
  const SIGNGEO = {};
  function signForm(kind) {
    if (SIGNGEO[kind]) return SIGNGEO[kind];
    const poly = n => k => {
        const pts = [];
        for (let i = 0; i < n; i++) pts.push(k(i));
        return pts;
      },
      kreis = (r, n = 40) => poly(n)(i => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r]),
      acht = r => poly(8)(i => [Math.cos(Math.PI / 8 + (i * Math.PI) / 4) * r, Math.sin(Math.PI / 8 + (i * Math.PI) / 4) * r]),
      drei = r => [
        [-r, r * 0.62],
        [r, r * 0.62],
        [0, -r * 1.1]
      ],
      raute = r => [
        [0, r],
        [r, 0],
        [0, -r],
        [-r, 0]
      ];
    const L = [];
    /* Ebenen: [Punkte, Farbe, Loch (Punkte) oder null] */
    if (kind === "speed") L.push([kreis(1), "#e8414f"], [kreis(0.74), "#ffffff"]);
    else if (kind === "stop") L.push([acht(1), "#ffffff"], [acht(0.9), "#e8414f"]);
    else if (kind === "yield") L.push([drei(1), "#e8414f"], [drei(0.62).map(([x, y]) => [x, y + 0.05]), "#ffffff"]);
    else if (kind === "prio") L.push([raute(1), "#ffffff"], [raute(0.72), "#ffd23a"]);
    const meshes = L.map(([pts, col], i) => {
      const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, -y)));
      const g = new THREE.ShapeGeometry(sh);
      g.translate(0, 0, 0.02 * (i + 1));
      return { g, col };
    });
    const out = L.length ? L[0][0] : null,
      line = out ? new THREE.BufferGeometry().setFromPoints(out.concat([out[0]]).map(([x, y]) => new THREE.Vector3(x, -y, 0.08))) : null,
      back = out ? new THREE.ShapeGeometry(new THREE.Shape(out.map(([x, y]) => new THREE.Vector2(x, -y)))) : null;
    return (SIGNGEO[kind] = { meshes, line, back });
  }
  function schriftTafel(text, px, col, bold) {
    const key = "t|" + text + "|" + px + col + bold;
    if (SIGNTEX[key]) return SIGNTEX[key];
    const f = `${bold ? "bold " : ""}${px}px ${HAND}`,
      c0 = mk(4, 4).getContext("2d");
    c0.font = f;
    const w = Math.ceil(c0.measureText(text).width) + 8,
      c = mk(w, px * 1.3),
      x = c.getContext("2d");
    x.font = f;
    x.fillStyle = col;
    x.textBaseline = "middle";
    x.fillText(text, 4, c.height / 2 + px * 0.06);
    const t = tx(c);
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    return (SIGNTEX[key] = { map: t, ar: c.width / c.height });
  }
  const SIGNMAT = {};
  const sMat = col => SIGNMAT[col] || (SIGNMAT[col] = new THREE.MeshBasicMaterial({ color: col, side: THREE.FrontSide }));
  function buildSigns(list) {
    const pole = new THREE.CylinderGeometry(0.5, 0.5, 1, 6),
      pm = new THREE.MeshLambertMaterial({ color: "#9a9a9a" }),
      backM = new THREE.MeshLambertMaterial({ color: "#a7aaa9", side: THREE.BackSide }),
      inkL = new THREE.LineBasicMaterial({ color: PENCIL });
    list.forEach(sg => {
      const name = sg.kind === "name",
        top = name ? 20 : 24;
      const p = new THREE.Mesh(pole, pm);
      p.scale.set(1, top + 0.5, 1);
      p.position.set(sg.x, (top + 0.5) / 2, sg.y);
      world.add(p);
      if (sg.a == null) {
        /* ohne Richtung (ältere Karten): wie bisher zur Kamera gedreht */
        const T = signTex(sg.kind, sg.v),
          h = name ? 6 : 9,
          sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.map, transparent: true, alphaTest: 0.2 }));
        sp.scale.set(h * T.ar, h, 1);
        sp.position.set(sg.x, top + h / 2, sg.y);
        world.add(sp);
        return;
      }
      const g = new THREE.Group();
      if (name) {
        /* Wegweiser: weisse Pfeiltafel quer zur Strasse, beidseitig lesbar */
        const T = schriftTafel(String(sg.v), 96, PENCIL, false),
          h = 6,
          w = h * 0.86 * T.ar + 3,
          pts = [
            [-w / 2, -h / 2],
            [w / 2 - 2.5, -h / 2],
            [w / 2, 0],
            [w / 2 - 2.5, h / 2],
            [-w / 2, h / 2]
          ];
        const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))),
          sgeo = new THREE.ShapeGeometry(sh);
        const plate = new THREE.Mesh(sgeo, new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide }));
        g.add(plate);
        const ol = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts.map(([x, y]) => new THREE.Vector3(x, y, 0))), inkL);
        g.add(ol);
        const tm = new THREE.MeshBasicMaterial({ map: T.map, transparent: true, depthWrite: false }),
          tg = new THREE.PlaneGeometry(h * 0.86 * T.ar, h * 0.86);
        for (const sd of [1, -1]) {
          const t = new THREE.Mesh(tg, tm);
          t.position.set(-1.2 * sd, 0, 0.05 * sd);
          if (sd < 0) t.rotation.y = Math.PI;
          g.add(t);
        }
        g.position.set(sg.x, top + h / 2, sg.y);
      } else {
        const F = signForm(sg.kind),
          R = sg.kind === "yield" ? 5.2 : 4.5;
        F.meshes.forEach(({ g: geo, col }) => g.add(new THREE.Mesh(geo, sMat(col))));
        g.add(new THREE.Mesh(F.back, backM));
        g.add(new THREE.Line(F.line, inkL));
        const txt = sg.kind === "speed" ? String(sg.v) : sg.kind === "stop" ? "STOP" : "";
        if (txt) {
          const T = schriftTafel(txt, 128, sg.kind === "stop" ? "#ffffff" : PENCIL, true),
            hh = sg.kind === "stop" ? 0.62 : 0.95,
            m = new THREE.Mesh(
              new THREE.PlaneGeometry(hh * T.ar, hh),
              new THREE.MeshBasicMaterial({ map: T.map, transparent: true, depthWrite: false })
            );
          if (sg.kind === "speed" && hh * T.ar > 1.3) m.scale.set(1.3 / (hh * T.ar), 1.3 / (hh * T.ar), 1);
          m.position.z = 0.1;
          g.add(m);
        }
        g.scale.set(R, R, R);
        g.position.set(sg.x, top + R * 0.95, sg.y);
      }
      /* Karte: x → Welt x, y → Welt z; die Fläche zeigt nach +z, also so drehen, dass sie in Richtung a schaut */
      g.rotation.y = Math.atan2(Math.cos(sg.a), Math.sin(sg.a));
      world.add(g);
    });
  }
  /* Bäume in 3D wie in der Draufsicht: runde Krone (Laubbaum), Kegel (Tanne), kleine Kugeln (Busch); Stamm braun; Umriss mit Bleistift */
  function buildTrees(list) {
    if (!list.length) return;
    seed = 71;
    const GEO = [new THREE.IcosahedronGeometry(1, 1), new THREE.ConeGeometry(1, 1, 7), new THREE.IcosahedronGeometry(1, 1)],
      COL = ["#41c46a", "#2f9a55", "#5bbf6c"],
      trunk = new THREE.CylinderGeometry(0.13, 0.17, 1, 6);
    const dummy = new THREE.Object3D(),
      lines = [];
    [0, 1, 2].forEach(kind => {
      const L = list.filter(t => t.kind === kind);
      if (!L.length) return;
      const cm = new THREE.InstancedMesh(GEO[kind], inkMat(COL[kind], 1), L.length),
        tm = new THREE.InstancedMesh(trunk, inkMat("#8a5a2b", 1), L.length),
        eg = new THREE.EdgesGeometry(GEO[kind], 25).attributes.position.array;
      L.forEach((t, i) => {
        const H = (kind === 1 ? 46 : kind === 2 ? 20 : 40) * t.s,
          cr = kind === 1 ? H * 0.2 : kind === 2 ? H * 0.42 : H * 0.3,
          cy = kind === 1 ? H * 0.55 : kind === 2 ? H * 0.4 : H * 0.62,
          th = kind === 2 ? H * 0.25 : H * 0.42,
          rot = rnd() * 6;
        dummy.position.set(t.x, cy, t.z);
        dummy.rotation.set(0, rot, 0);
        dummy.scale.set(cr, kind === 1 ? H * 0.75 : cr * 1.05, cr);
        dummy.updateMatrix();
        cm.setMatrixAt(i, dummy.matrix);
        const M = dummy.matrix.elements;
        for (let k = 0; k < eg.length; k += 3) {
          const x = eg[k],
            y = eg[k + 1],
            z = eg[k + 2];
          lines.push(
            M[0] * x + M[4] * y + M[8] * z + M[12] + (rnd() - 0.5) * 0.6,
            M[1] * x + M[5] * y + M[9] * z + M[13] + (rnd() - 0.5) * 0.6,
            M[2] * x + M[6] * y + M[10] * z + M[14] + (rnd() - 0.5) * 0.6
          );
        }
        dummy.position.set(t.x, th / 2, t.z);
        dummy.scale.set(H * 0.5, th, H * 0.5);
        dummy.updateMatrix();
        tm.setMatrixAt(i, dummy.matrix);
      });
      world.add(cm, tm);
    });
    const lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.Float32BufferAttribute(lines, 3));
    world.add(new THREE.LineSegments(lg, lineMat));
  }

  /* ---------- Boden aus der gezeichneten Karte ---------- */
  let gTex = null,
    gCanvas = null,
    gScale = 1,
    gMesh = null,
    nMesh = null,
    nInfo = null,
    useNear = false,
    rasterBusy = false,
    needGlobal = false,
    needNear = false,
    builtVB = null;
  /* Kopie der Draufsicht ohne Fahrzeuge, Markierungen usw. (ausgeblendete Teile werden ganz weggelassen,
     das macht die Kopie viel kleiner). ohneBaeume: gezeichnete Bäume weg (im Cockpit stehen sie in 3D). */
  function kartenKopie(withDyn, ohneBaeume) {
    const s = A.svg(),
      hide = [...A.hideAlways(), ...(withDyn ? [] : A.hideDyn())].filter(Boolean),
      baeume = ohneBaeume && A.trees ? (A.trees() || []).flatMap(t => t.els || []) : [];
    hide.concat(baeume).forEach(g => g.setAttribute && g.setAttribute("data-ckweg", "1"));
    let cl;
    try {
      cl = s.cloneNode(true);
    } finally {
      hide.concat(baeume).forEach(g => g.removeAttribute && g.removeAttribute("data-ckweg"));
    }
    cl.querySelectorAll("[data-ckweg]").forEach(e => e.remove());
    cl.querySelectorAll('[fill="url(#karo)"]').forEach(e => e.remove());
    cl.querySelectorAll(".s3d").forEach(e => e.remove()); /* Tafeln stehen in 3D */
    cl.querySelectorAll(".p3d").forEach(e => e.remove()); /* Orte stehen als Häuser in 3D */
    /* im Cockpit wirken die Filzstiftlinien sehr dick: alle Linien dünner zeichnen */
    cl.querySelectorAll("[stroke-width]").forEach(e => {
      const w = parseFloat(e.getAttribute("stroke-width"));
      if (w > 0.6) e.setAttribute("stroke-width", String(Math.max(0.6, w * 0.5)));
    });
    cl.removeAttribute("style");
    cl.removeAttribute("class");
    return cl;
  }
  async function raster(vx, vy, vw, vh, pw, ph, withDyn) {
    const cl = kartenKopie(withDyn, false);
    cl.setAttribute("viewBox", `${vx} ${vy} ${vw} ${vh}`);
    cl.setAttribute("width", pw);
    cl.setAttribute("height", ph);
    cl.setAttribute("preserveAspectRatio", "none");
    const st = document.createElementNS(NS, "style");
    st.textContent = ".hand{font-family:'Comic Sans MS','Architects Daughter',cursive}";
    cl.insertBefore(st, cl.firstChild);
    const str = new XMLSerializer().serializeToString(cl),
      url = URL.createObjectURL(new Blob([str], { type: "image/svg+xml;charset=utf-8" }));
    try {
      const img = new Image();
      img.src = url;
      if (img.decode) await img.decode();
      else
        await new Promise((ok, no) => {
          img.onload = ok;
          img.onerror = no;
        });
      const c = mk(pw, ph),
        x = c.getContext("2d");
      x.fillStyle = "#fff";
      x.fillRect(0, 0, pw, ph);
      x.drawImage(img, 0, 0, pw, ph);
      return c;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  function planeFor(c, vx, vy, vw, vh, y, old) {
    if (old) {
      old.geometry.dispose();
      old.material.map && old.material.map.dispose();
      old.material.dispose();
      scene.remove(old);
    }
    const t = tx(c);
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    const mat = new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, depthWrite: false, depthTest: false });
    /* Weisses Papier der Karte wird zur Wiese (gleiche Grastextur wie rundherum) */
    mat.onBeforeCompile = sh => {
      sh.uniforms.grassMap = { value: GRASS };
      sh.uniforms.gRep = { value: new THREE.Vector2(vw / GRASS_MM, vh / GRASS_MM) };
      sh.uniforms.gOff = { value: new THREE.Vector2(vx / GRASS_MM, -(vy + vh) / GRASS_MM) };
      sh.fragmentShader =
        "uniform sampler2D grassMap;uniform vec2 gRep;uniform vec2 gOff;\n" +
        sh.fragmentShader.replace(
          "#include <map_fragment>",
          "vec4 sampledDiffuseColor=texture2D(map,vMapUv);float wh=smoothstep(.93,.985,min(sampledDiffuseColor.r,min(sampledDiffuseColor.g,sampledDiffuseColor.b)));vec4 gc=texture2D(grassMap,vMapUv*gRep+gOff);sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,gc.rgb,wh);diffuseColor*=sampledDiffuseColor;"
        );
    };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(vw, vh), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(vx + vw / 2, 0, vy + vh / 2);
    m.renderOrder = y > 0 ? -10 : -20;
    scene.add(m);
    return m;
  }
  /* ---------- Versuch: Boden aus Vektoren (scharf, wenig Speicher) ---------- */
  let vekAktiv = false,
    vMesh = null,
    vRelief = null,
    vText = null,
    vDyn = null,
    vStat = { ecken: 0, ms: 0, schriftPx: 0 };
  const vMat = bodenMaterial(GRASS, GRASS_MM, 80000);
  function vekWahl() {
    try {
      const q = new URLSearchParams(location.search).get("boden");
      if (q === "neu" || q === "alt") return q === "neu";
    } catch (e) {
      /* */
    }
    /* neuer Boden immer (seit 18.12.2026 ohne Schalter; ?boden=alt nur zum Vergleichen) */
    return true;
  }
  function weg(m) {
    if (!m) return null;
    scene.remove(m);
    m.geometry.dispose();
    if (m.material !== vMat) {
      m.material.map && m.material.map.dispose();
      m.material.dispose();
    }
    return null;
  }
  function altWeg() {
    gMesh = weg(gMesh);
    nMesh = weg(nMesh);
    nInfo = null;
  }
  function vekWeg() {
    vekKey = "";
    vMesh = weg(vMesh);
    vText = weg(vText);
    vDyn = weg(vDyn);
    vRelief = weg(vRelief);
  }
  /* Schriften der Draufsicht (Haltestellen, Liniennummern, Tempo …) mit Ort und Drehung */
  function kartenSchriften() {
    const s = A.svg(),
      hide = [...A.hideAlways(), ...A.hideDyn()].filter(Boolean);
    return [...s.querySelectorAll("text")]
      .filter(t => !hide.some(g => g.contains(t)) && !t.closest(".s3d,.p3d") && t.textContent.trim())
      .map(t => {
        const cs = getComputedStyle(t);
        if (cs.display === "none" || cs.visibility === "hidden") return null;
        const sw = parseFloat(t.getAttribute("stroke-width") || 0);
        return {
          text: t.textContent,
          x: +(t.getAttribute("x") || 0),
          y: +(t.getAttribute("y") || 0),
          size: parseFloat(t.getAttribute("font-size") || cs.fontSize) || 10,
          anchor: t.getAttribute("text-anchor") || "start",
          weight: t.getAttribute("font-weight") || cs.fontWeight,
          family: cs.fontFamily,
          fill: t.getAttribute("fill") || cs.fill,
          stroke: t.getAttribute("stroke"),
          sw: sw > 0.6 ? Math.max(0.6, sw * 0.5) : sw,
          m: matOf(t, s)
        };
      })
      .filter(Boolean);
  }
  let vekKey = "";
  async function doGlobalVek() {
    const VB = A.vb();
    if (!VB) return;
    /* gleiche Karte schon gebaut: nur Sperrungen auffrischen */
    const k = builtKey + "|" + VB.x + "," + VB.y + "," + VB.w + "," + VB.h;
    if (vMesh && k === vekKey) return doDynVek();
    vekKey = k;
    const t0 = performance.now();
    altWeg();
    vekWeg();
    useNear = false;
    const cl = kartenKopie(false, true);
    const flaeche = VB.w * VB.h,
      geo = svgZuBoden(new XMLSerializer().serializeToString(cl), (x, y, a) => a > flaeche * 0.25 || !belegtAt || !belegtAt(x, y), true);
    vMesh = new THREE.Mesh(geo, vMat);
    if (geo.userData.relief && geo.userData.relief.attributes.position.count) {
      vRelief = new THREE.Mesh(geo.userData.relief, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
      vRelief.renderOrder = -6;
      scene.add(vRelief);
    }
    vMesh.renderOrder = -20;
    vMesh.frustumCulled = false;
    scene.add(vMesh);
    vText = schriftBoden(kartenSchriften());
    if (vText) {
      vText.renderOrder = -8;
      vText.frustumCulled = false;
      scene.add(vText);
    }
    /* kleines Bild der Karte nur noch fürs Navi und die Grasbüschel (statt 8–16 Mio. Bildpunkte) */
    const sc = Math.min(1, Math.sqrt(1.2e6 / (VB.w * VB.h)));
    const c = await raster(VB.x, VB.y, VB.w, VB.h, Math.round(VB.w * sc), Math.round(VB.h * sc), false);
    gCanvas = c;
    builtVB = VB;
    buildTufts(c, VB);
    vStat = { ecken: geo.attributes.position.count, ms: Math.round(performance.now() - t0), schriftPx: vText ? vText.userData.px : 0 };
    doDynVek();
  }
  /* Sperrungen, Schranken usw. ändern sich jede Runde: eigene kleine Form, schnell neu gebaut */
  function doDynVek() {
    vDyn = weg(vDyn);
    const VB = A.vb(),
      s = A.svg();
    if (!VB) return;
    const h = svgHuelle(VB);
    A.hideDyn()
      .filter(Boolean)
      .forEach(g => {
        if (g.getAttribute("display") === "none" || !g.childNodes.length) return;
        const m = matOf(g.parentNode, s),
          w = document.createElementNS(NS, "g");
        w.setAttribute("transform", `matrix(${m.join(" ")})`);
        w.appendChild(g.cloneNode(true));
        h.appendChild(w);
      });
    if (!h.childNodes.length) return;
    h.querySelectorAll("[stroke-width]").forEach(e => {
      const w = parseFloat(e.getAttribute("stroke-width"));
      if (w > 0.6) e.setAttribute("stroke-width", String(Math.max(0.6, w * 0.5)));
    });
    const geo = svgZuBoden(new XMLSerializer().serializeToString(h));
    if (!geo.attributes.position.count) return;
    vDyn = new THREE.Mesh(geo, vMat);
    vDyn.renderOrder = -12;
    vDyn.frustumCulled = false;
    scene.add(vDyn);
  }
  async function doGlobal() {
    if (vekAktiv) return doGlobalVek();
    vekWeg();
    const VB = A.vb();
    if (!VB) return;
    const sc = Math.min(MAXTEX / VB.w, MAXTEX / VB.h, 6, Math.sqrt(BODEN_PX / (VB.w * VB.h)));
    useNear = sc < 4.2;
    gScale = sc;
    const c = await raster(VB.x, VB.y, VB.w, VB.h, Math.round(VB.w * sc), Math.round(VB.h * sc), !useNear);
    gCanvas = c;
    gMesh = planeFor(c, VB.x, VB.y, VB.w, VB.h, 0, gMesh);
    builtVB = VB;
    buildTufts(c, VB);
    if (!useNear && nMesh) {
      scene.remove(nMesh);
      nMesh = null;
    }
  }
  /* Grasbüschel in 3D: nur auf der Wiese (weisse Stellen der Karte) und rundherum */
  const tuftG = new THREE.Group();
  scene.add(tuftG);
  const tuftMat = new THREE.LineBasicMaterial({ color: "#3f9e52" });
  /* Lebendigkeit: Grashalme wiegen sich im Wind (nur die Spitzen, im neuen Boden) */
  const WIND = { value: 0 };
  tuftMat.onBeforeCompile = sh => {
    sh.uniforms.uWind = WIND;
    sh.vertexShader =
      "uniform float uWind;\n" +
      sh.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nfloat ph=uWind*2.1+position.x*0.045+position.z*0.03;transformed.x+=sin(ph)*position.y*0.16;transformed.z+=cos(ph*0.8)*position.y*0.08;"
      );
  };
  function buildTufts(c, VB) {
    disposeGroup(tuftG);
    const S = 500,
      sm = mk(S, S),
      sx = sm.getContext("2d");
    sx.drawImage(c, 0, 0, S, S);
    const D = sx.getImageData(0, 0, S, S).data;
    seed = 61;
    const white = (x, y) => {
      const u = Math.floor(((x - VB.x) / VB.w) * S),
        v = Math.floor(((y - VB.y) / VB.h) * S);
      if (u < 0 || v < 0 || u >= S || v >= S) return true;
      const k = (v * S + u) * 4;
      return D[k] > 238 && D[k + 1] > 238 && D[k + 2] > 238;
    };
    const B = [
        [-1.6, 5, -0.5],
        [0, 7, 0.4],
        [1.7, 5.5, -0.2],
        [0.8, 6.2, 0.9]
      ],
      pos = [],
      blumen = [],
      n = Math.min(6000, Math.round((VB.w * VB.h) / 260)),
      pad = 600;
    for (let i = 0; i < n; i++) {
      const x = VB.x - pad + rnd() * (VB.w + 2 * pad),
        y = VB.y - pad + rnd() * (VB.h + 2 * pad);
      if (!white(x, y)) continue;
      /* Grasbüschel nie auf Strasse, Gleis oder Wasser, auch nicht am Rand: die Halme stehen bis 9 mm ab
         (Rückmeldung 17.12.2026: Gras auf der Strasse), darum ein Ring mit 11 mm Abstand */
      if (
        belegtAt &&
        [
          [0, 0],
          [11, 0],
          [-11, 0],
          [0, 11],
          [0, -11],
          [8, 8],
          [-8, 8],
          [8, -8],
          [-8, -8]
        ].some(([u, v]) => belegtAt(x + u, y + v))
      )
        continue;
      const a = rnd() * 6,
        sc = 0.7 + rnd() * 0.8,
        ca = Math.cos(a),
        sa = Math.sin(a);
      B.forEach(([dx, h, dz]) => {
        pos.push(x, 0, y, x + (dx * ca - dz * sa) * sc, h * sc, y + (dx * sa + dz * ca) * sc);
      });
      if (vekAktiv && rnd() < 0.35) blumen.push([x + ca * 3, y + sa * 3, rnd()]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    tuftG.add(new THREE.LineSegments(g, tuftMat));
    /* Blumen in der Wiese: rot, gelb, weiss, lila (eine Form für alle) */
    if (blumen.length) {
      const BL = ["#ff5a4e", "#ffd23a", "#ffffff", "#b07cff", "#ff8fc7"],
        bm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: "#ffffff" }), blumen.length),
        du = new THREE.Object3D(),
        fc = new THREE.Color();
      blumen.forEach(([x, y, r], i) => {
        du.position.set(x, 4 + r * 3, y);
        du.scale.setScalar(1.1 + r * 0.9);
        du.updateMatrix();
        bm.setMatrixAt(i, du.matrix);
        bm.setColorAt(i, fc.set(BL[Math.floor(r * 97) % BL.length]));
      });
      tuftG.add(bm);
    }
    tuftG.traverse(o => o.isInstancedMesh && (o.userData.eigenMat = 1));
  }
  async function doNear() {
    if (vekAktiv) return doDynVek();
    if (!useNear || !camState) return;
    const NW = 460,
      px = Math.min(NAH_PX, MAXTEX),
      cx = camState.x + camState.dx * 170,
      cy = camState.y + camState.dy * 170;
    const c = await raster(cx - NW / 2, cy - NW / 2, NW, NW, px, px, true);
    nMesh = planeFor(c, cx - NW / 2, cy - NW / 2, NW, NW, 0.05, nMesh);
    nInfo = { cx, cy };
  }
  async function pump() {
    if (rasterBusy) return;
    rasterBusy = true;
    try {
      if (needGlobal) {
        needGlobal = false;
        await doGlobal();
        needNear = true;
      } else if (needNear) {
        needNear = false;
        await doNear();
      }
    } catch (e) {
      console.warn("Cockpit-Boden", e);
    }
    rasterBusy = false;
    if (needGlobal || needNear) setTimeout(pump, 30);
  }

  /* ---------- Welt aufbauen ---------- */
  let pool = [],
    tpool = [],
    npool = [],
    nlab = [],
    blab = [],
    blockG = new THREE.Group(),
    markG = new THREE.Group(),
    ghostG = new THREE.Group(),
    infos = [];
  scene.add(blockG, markG, ghostG);
  function disposeGroup(g) {
    g.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.userData.eigenMat && o.material) o.material.dispose();
    });
    while (g.children.length) g.remove(g.children[0]);
  }
  let builtKey = null;
  function rebuild() {
    if (!A.ready()) return;
    HOUSES = [];
    if (verschmolzen) verschmolzen.dispose();
    verschmolzen = null;
    disposeGroup(world);
    disposeGroup(dyn);
    pool = [];
    tpool = [];
    npool = [];
    nlab = [];
    blab = [];
    builtKey = A.key();
    vekAktiv = vekWahl();
    buildHills();
    buildPlaces();
    /* Versuch: feste Teile (Häuser, Schilder …) zu wenigen Formen verschmelzen */
    if (vekAktiv) {
      HOUSES.forEach((h, i) => (h.i = i));
      verschmolzen = zusammenfassen(world, HOUSES);
    }
    wirftSchatten(world);
    if (A.vb()) {
      const VB = A.vb();
      schattenFlaeche.scale.set(VB.w + 2000, VB.h + 2000, 1);
      schattenFlaeche.position.set(VB.x + VB.w / 2, 0.06, VB.y + VB.h / 2);
    }
    infos = A.vehs().map((v, i) => A.info(i));
    needGlobal = true;
    pump();
    markSig = blockSig = ghostSig = "";
    sync();
  }
  function ensurePool(fr) {
    fr.vehs.forEach((f, i) => {
      if (!f || pool[i]) return;
      const inf = infos[i] || A.info(i);
      pool[i] = f.parts.map((p, k) => {
        const g = makePart(inf, p.len, k === 0, k === f.parts.length - 1, inf.color, i);
        wirftSchatten(g);
        dyn.add(g);
        return g;
      });
    });
    (fr.npcs || []).forEach((f, j) => {
      if (!f || npool[j]) return;
      const inf = A.npcInfo(j);
      npool[j] = f.parts.map((p, k) => {
        const g = makePart(inf, p.len, k === 0, k === f.parts.length - 1, inf.color, j + 1);
        wirftSchatten(g);
        dyn.add(g);
        return g;
      });
    });
    (fr.trains || []).forEach((f, j) => {
      if (!f || tpool[j]) return;
      tpool[j] = f.parts.map((p, k) => {
        const g = makePart({ key: "zug", W: A.trainW ? A.trainW(j) : 29, line: "" }, p.len, k === 0, k === f.parts.length - 1, RED);
        wirftSchatten(g);
        dyn.add(g);
        return g;
      });
    });
  }

  /* Blockaden, Ziel, Plan-Schatten */
  let blockSig = "",
    markSig = "",
    ghostSig = "";
  /* rot-weiss gestreifte Latte (Absperrgitter) */
  const STREIF = {};
  function streifMat(L) {
    const n = Math.max(2, Math.round(L / 8)),
      key = n;
    if (STREIF[key]) return STREIF[key];
    const c = mk(n * 16, 8),
      x = c.getContext("2d");
    for (let i = 0; i < n; i++) {
      x.fillStyle = i % 2 ? "#ffffff" : "#e8414f";
      x.fillRect(i * 16, 0, 16, 8);
    }
    return (STREIF[key] = new THREE.MeshBasicMaterial({ map: tx(c) }));
  }
  function updBlocks() {
    const bl = A.blocks() || [],
      sig = JSON.stringify(bl.map(b => [b.poly, b.art, b.url ? b.url.length : 0]));
    if (sig === blockSig) return;
    blockSig = sig;
    disposeGroup(blockG);
    bl.forEach(b => {
      if (b.art === "fuss" || b.art === "fels" || b.art === "brücke") return;
      const P = b.poly,
        cx = (P[0][0] + P[2][0]) / 2,
        cy = (P[0][1] + P[2][1]) / 2,
        ew = Math.abs(P[1][0] - P[0][0]) >= Math.abs(P[3][1] - P[0][1]);
      if (b.url) {
        const sp = cardSprite(b.url, 40);
        sp.position.set(cx, 0, cy);
        blockG.add(sp);
        return;
      }
      /* Absperrung in 3D (Rückmeldung 17.12.2026: nicht nur flach am Boden): an beiden Enden der Sperrung ein
         rot-weisses Absperrgitter quer über die Strasse, dazwischen Leitkegel mit weissem Band und eine Warnlampe */
      const x0 = Math.min(...P.map(q => q[0])),
        x1 = Math.max(...P.map(q => q[0])),
        y0 = Math.min(...P.map(q => q[1])),
        y1 = Math.max(...P.map(q => q[1])),
        quer = ew ? y1 - y0 : x1 - x0;
      [0, 1].forEach(end => {
        const g = new THREE.Group();
        if (ew) {
          g.position.set(end ? x1 - 3 : x0 + 3, 0, cy);
          g.rotation.y = Math.PI / 2;
        } else g.position.set(cx, 0, end ? y1 - 3 : y0 + 3);
        const L = quer * 0.86;
        [-L / 2, L / 2].forEach(px => {
          const fg = new THREE.BoxGeometry(5, 1.2, 7),
            fm = new THREE.Mesh(fg, flatMat("#555555"));
          fm.position.set(px, 0.6, 0);
          g.add(fm);
          const pg = new THREE.CylinderGeometry(0.8, 0.8, 16, 6),
            pm = new THREE.Mesh(pg, flatMat("#f4f4f4"));
          pm.position.set(px, 8, 0);
          g.add(pm);
          edgeLines(pg, pm, 0);
        });
        [13, 6.5].forEach(hy => {
          const bg = new THREE.BoxGeometry(L, 3.4, 0.8),
            bm = new THREE.Mesh(bg, [streifMat(L), streifMat(L), flatMat("#ffffff"), flatMat("#ffffff"), streifMat(L), streifMat(L)]);
          bm.position.set(0, hy, 0);
          g.add(bm);
          edgeLines(bg, bm, 0);
        });
        const lg = new THREE.SphereGeometry(1.8, 10, 8),
          lm = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ color: "#ffb21a" }));
        lm.position.set(-L / 2, 17.5, 0);
        g.add(lm);
        blockG.add(g);
      });
      for (let k = 0; k < 4; k++) {
        const f = (k + 1) / 5,
          x = ew ? x0 + (x1 - x0) * f : cx + (k % 2 ? 1 : -1) * quer * 0.22,
          y = ew ? cy + (k % 2 ? 1 : -1) * quer * 0.22 : y0 + (y1 - y0) * f;
        const cg = new THREE.ConeGeometry(4, 13, 12),
          c = new THREE.Mesh(cg, flatMat("#ee6a20"));
        c.position.set(x, 6.5, y);
        blockG.add(c);
        edgeLines(cg, c, 0);
        const rg = new THREE.CylinderGeometry(2.25, 2.75, 2.2, 12, 1, true),
          rm = new THREE.Mesh(rg, flatMat("#ffffff"));
        rm.position.set(x, 7, y);
        blockG.add(rm);
      }
      if (b.art === "brand") {
        const f = label("🔥 Brand", { size: 10, ink: RED, line: RED });
        f.position.set(cx, 32, cy);
        blockG.add(f);
      } else {
        const l = label(b.art === "unfall" ? "Unfall" : "Baustelle", { size: 8, ink: RED, line: RED });
        l.position.set(cx, 30, cy);
        blockG.add(l);
      }
    });
  }
  /* Hindernisse im Takt in 3D: Fussgänger, Felsbrocken, Schiff, offene Klappbrücke */
  const dynG = new THREE.Group();
  scene.add(dynG);
  let dynSig = "";
  function sk(m, geo) {
    const e = new THREE.EdgesGeometry(geo, 25),
      l = new THREE.LineSegments(e, lineMat);
    m.add(l);
    return m;
  }
  function updDyn() {
    const L = A.dyn ? A.dyn() : [],
      sig = JSON.stringify(L);
    if (sig === dynSig) return;
    dynSig = sig;
    disposeGroup(dynG);
    L.forEach(o => {
      const g = new THREE.Group();
      g.position.set(o.x, 0, o.y);
      g.rotation.y = (-(o.ang || 0) * Math.PI) / 180;
      dynG.add(g);
      if (o.art === "fuss") {
        const bg = new THREE.CylinderGeometry(2.3, 3, 13, 8),
          b = sk(new THREE.Mesh(bg, inkMat("#a777ff", 1)), bg);
        b.position.y = 6.5;
        g.add(b);
        const hg = new THREE.IcosahedronGeometry(2.6, 1),
          h = sk(new THREE.Mesh(hg, inkMat("#f2c9a0", 0)), hg);
        h.position.y = 16;
        g.add(h);
      } else if (o.art === "fels") {
        const rg = new THREE.IcosahedronGeometry(11, 0),
          r = sk(new THREE.Mesh(rg, inkMat("#b7ada0", 1)), rg);
        r.position.y = 10;
        r.rotation.set(0.4, 0.8, 0.2);
        g.add(r);
      } else if (o.art === "schiff") {
        /* gleiches Schiff wie in «Alles zusammen», kleiner für den Kanal der Strassenwelt */
        g.add(verschmelze(schiff3d("#3aa0ff", 74, 34)));
      } else if (o.art === "brücke") {
        const w = o.w || 40,
          len = o.len || 150;
        [-1, 1].forEach(sd => {
          const dg = new THREE.BoxGeometry(len / 2 - 4, 2, w),
            d = sk(new THREE.Mesh(dg, inkMat("#e6e1d8", 1)), dg);
          const pivot = new THREE.Group();
          pivot.position.set((sd * len) / 2, 6, 0);
          pivot.rotation.z = -sd * 0.9;
          /* Brückenteile klappen nach oben, nicht in den Boden */ d.position.set(-sd * (len / 4 - 2), 0, 0);
          pivot.add(d);
          g.add(pivot);
        });
        const lb = label("Klappbrücke offen", { size: 8, ink: "#2f6fc0", line: "#2f6fc0" });
        lb.position.set(0, 44, 0);
        g.add(lb);
      }
    });
  }
  function pole(x, y, txt, col, h) {
    const g = new THREE.Group();
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, h, 6), basic({ color: PENCIL }));
    p.position.y = h / 2;
    g.add(p);
    const l = label(txt, { size: 9, line: col, ink: col });
    l.position.y = h + 4;
    g.add(l);
    g.position.set(x, 0, y);
    markG.add(g);
  }
  function updMarks(i) {
    const gq = A.goal(i),
      sq = A.stop(i),
      sig = JSON.stringify([i, gq, sq]);
    if (sig === markSig) return;
    markSig = sig;
    disposeGroup(markG);
    if (i < 0) return;
    if (gq) pole(gq.x, gq.y, "🏁 Ziel: " + gq.name, infos[i] ? infos[i].color : PENCIL, 44);
    if (sq) pole(sq.x, sq.y, (sq.deliver ? "🍕 " : "🚏 ") + sq.name, PENCIL, 34);
  }
  function updGhost(i) {
    const gh = i >= 0 ? A.ghost(i) : null,
      sig = JSON.stringify(gh);
    if (sig === ghostSig) return;
    ghostSig = sig;
    disposeGroup(ghostG);
    if (!gh) return;
    const col = gh.bad ? "#cf2059" : infos[i] ? infos[i].color : PENCIL;
    gh.polys.forEach(P => {
      const pts = P.concat([P[0]]).map(p => new THREE.Vector3(p[0], 0.6, p[1]));
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const l = new THREE.Line(geo, new THREE.LineDashedMaterial({ color: col, dashSize: 4, gapSize: 3 }));
      l.computeLineDistances();
      ghostG.add(l);
      const l2 = l.clone();
      l2.position.y = 1.2;
      ghostG.add(l2);
    });
  }

  /* ---------- Cockpit-Rahmen, Lenkrad, Tacho ---------- */
  const rc = rough.svg($("ckFrame"));
  let frameKind = "";
  let frameSub = "";
  /* Seitenfenster, Türen und Aussenspiegel: beim Umherschauen kommen sie ins Bild (Rückmeldung 17.12.2026: «Gefühl, im Cockpit zu sitzen») */
  const SPIEGEL = {
    car: { l: [0.3, 44, 9, 12], r: [0.3, 44, 9, 12] },
    van: { l: [0.3, 38, 8, 17], r: [0.3, 38, 8, 17] },
    big: { l: [0.3, 21, 6.8, 30], r: [0.3, 21, 6.8, 30] },
    moto: { l: [9, 62, 8, 9], r: [9, 62, 8, 9] }
  };
  /* Kombi-Instrument: Tacho (gleiche Zeichnung wie #ckTacho) und Uhr in dunklem Gehäuse */
  function instrument(on) {
    const el = $("ckInstr");
    el.hidden = !on;
  }
  /* Navi als Bildschirm auf dem Armaturenbrett (breite Ansicht); schmal bleibt es oben rechts */
  const NAVPLATZ = { car: [66, 20, 12], van: [66, 16, 12], big: [65, 13, 13], rail: [62, 13, 12], ship: [64, 12, 12], plane: [70, 6, 11] };
  function navTablet(kind) {
    const c = $("ckNavi"),
      p = NAVPLATZ[kind],
      breit = $("ckView").clientWidth >= 640;
    c.classList.toggle("tablet", !!p && breit);
    if (p && breit) {
      if (c.parentNode !== $("ckCab")) $("ckCab").appendChild(c);
      Object.assign(c.style, { left: p[0] + "%", bottom: p[1] + "%", width: p[2] + "%", right: "auto", top: "auto", height: "auto" });
    } else {
      if (c.parentNode !== $("ckView")) $("ckView").insertBefore(c, $("ckPlan"));
      Object.assign(c.style, { left: "", bottom: "", width: "", right: "", top: "", height: "" });
    }
  }
  function seiten(kind, sub, P, H, DASH) {
    const L = $("ckDoorL"),
      Rr = $("ckDoorR");
    L.innerHTML = Rr.innerHTML = "";
    /* Spiegel-Plätze (in % der Ansicht: Abstand vom Rand, oben, Breite, Höhe); rechts Platz für die Tempo-Leiste */
    const sp = SPIEGEL[kind],
      sl = $("ckSideL"),
      sr = $("ckSideR");
    sl.hidden = sr.hidden = !sp;
    if (sp) {
      Object.assign(sl.style, { left: sp.l[0] + "%", right: "", top: sp.l[1] + "%", width: sp.l[2] + "%", height: sp.l[3] + "%" });
      Object.assign(sr.style, {
        left: "",
        right: sp.r[0] + "%",
        top: sp.r[1] + "%",
        width: sp.r[2] + "%",
        height: sp.r[3] + "%"
      });
    }
    if (!rc || kind === "bike" || kind === "moto") return;
    const both = (fn, o) => {
      L.appendChild(fn(false, o));
      Rr.appendChild(fn(true, o));
    };
    /* x in der linken Tür von aussen (0) zur Frontscheibe (1100); rechts gespiegelt */
    const X = (r, x) => (r ? 1100 - x : x),
      pth = (r, pts) => "M" + pts.map(([x, y]) => X(r, x) + " " + y).join(" L") + " Z";
    /* Führerstand, Schiffsbrücke und Flugzeug-Cockpit: hohe Fenster, Wände in eigener Farbe */
    const rail = kind === "rail" || kind === "ship" || kind === "plane",
      wandF = kind === "ship" ? "#9a6a3c" : kind === "plane" ? "#8d939b" : "#c8453a",
      big = kind === "big",
      wy = big ? 470 : rail ? 470 : kind === "van" ? 330 : 300; /* Unterkante Fenster */
    both(
      (r, o) =>
        rc.path(
          pth(r, [
            [0, 0],
            [1100, 0],
            [1100, 40],
            [0, 40]
          ]),
          o
        ),
      P(rail ? { fill: wandF } : {})
    );
    /* Fensterrahmen und Säulen */
    both(
      (r, o) =>
        rc.path(
          pth(r, [
            [0, 40],
            [140, 40],
            [140, wy],
            [0, wy]
          ]),
          o
        ),
      H({ fill: rail ? wandF : "#bfbab0" })
    );
    both(
      (r, o) =>
        rc.path(
          pth(r, [
            [1040, 40],
            [1100, 40],
            [1100, wy],
            [1040, wy]
          ]),
          o
        ),
      H({ fill: rail ? wandF : "#bfbab0" })
    );
    if (big || rail)
      both(
        (r, o) =>
          rc.path(
            pth(r, [
              [560, 40],
              [600, 40],
              [600, wy],
              [560, wy]
            ]),
            o
          ),
        H({ fill: rail ? wandF : "#bfbab0" })
      );
    /* Glas: ganz leicht getönt, mit einem Lichtstreifen */
    both(
      (r, o) =>
        rc.path(
          pth(r, [
            [140, 40],
            [1040, 40],
            [1040, wy],
            [140, wy]
          ]),
          o
        ),
      { stroke: PENCIL, strokeWidth: 2, roughness: 0.6, fill: "rgba(170,205,225,.12)", fillStyle: "solid" }
    );
    both((r, o) => rc.line(X(r, 300), wy - 20, X(r, 520), 60, o), { stroke: "#ffffff", strokeWidth: 6, roughness: 0.4 });
    /* Türverkleidung mit Armlehne, Griff, Fensterknopf, Lautsprecher */
    both(
      (r, o) =>
        rc.path(
          pth(r, [
            [0, wy],
            [1100, wy],
            [1100, 560],
            [0, 560]
          ]),
          o
        ),
      H({ fill: rail ? "#7d7a74" : DASH })
    );
    if (!big && !rail) {
      both(
        (r, o) =>
          rc.path(
            pth(r, [
              [220, wy + 70],
              [900, wy + 70],
              [930, wy + 110],
              [200, wy + 110]
            ]),
            o
          ),
        P({ fill: "#a9a397" })
      );
      both(
        (r, o) =>
          rc.path(
            pth(r, [
              [700, wy + 30],
              [800, wy + 30],
              [800, wy + 52],
              [700, wy + 52]
            ]),
            o
          ),
        P({ fill: "#8c877d" })
      );
      both((r, o) => rc.circle(X(r, 420), wy + 190, 90, o), P({ fill: "#8c877d", fillStyle: "hachure", hachureGap: 5 }));
      both((r, o) => rc.rectangle(X(r, r ? 640 : 560), wy + 82, 80, 16, o), P({ fill: "#555", fillStyle: "solid", strokeWidth: 1.2 }));
    } else if (big && sub === "bus") {
      /* Bus rechts: Falttür aus Glas */
      Rr.appendChild(
        rc.path(
          pth(true, [
            [620, 40],
            [1040, 40],
            [1040, 560],
            [620, 560]
          ]),
          { stroke: PENCIL, strokeWidth: 2.5, roughness: 0.6, fill: "rgba(170,205,225,.18)", fillStyle: "solid" }
        )
      );
      Rr.appendChild(rc.line(X(true, 830), 40, X(true, 830), 560, { stroke: PENCIL, strokeWidth: 3 }));
      Rr.appendChild(rc.line(X(true, 650), 300, X(true, 800), 300, { stroke: "#e2b23a", strokeWidth: 8 }));
    }
  }
  function drawFrame(kind, sub, ziel = "") {
    if (kind + sub + ziel === frameKind) return;
    frameKind = kind + sub + ziel;
    frameSub = sub;
    const s = $("ckFrame");
    s.innerHTML = "";
    const add = n => s.appendChild(n);
    const P = o => ({ stroke: PENCIL, strokeWidth: 2, roughness: 0.8, fill: "#f4f2ec", fillStyle: "solid", ...o }),
      H = o => P({ fill: "#d9d6cc", fillStyle: "hachure", hachureGap: 7, fillWeight: 1.2, ...o });
    const poly = (pts, o) => (rc ? add(rc.polygon(pts, o)) : 0),
      path = (d, o) => (rc ? add(rc.path(d, o)) : 0);
    /* Fahrzeug-Cockpits (Entwürfe 17.12.2026): Säulen, Armaturenbrett, Spiegel, Anzeigen je Fahrzeug */
    /* Schrift als HTML darüber, damit sie auf dem Handy nicht verzerrt (der Rahmen wird gestreckt) */
    const deko = $("ckDeko");
    deko.innerHTML = "";
    const T = (x, y, txt, o = {}) => {
      const t = document.createElement("span");
      t.textContent = txt;
      t.style.left = x / 10 + "%";
      t.style.top = y / 5.6 + "%";
      t.style.color = o.fill || PENCIL;
      if (o.mono) t.className = "mono";
      deko.appendChild(t);
    };
    const DASH = "#cfcabd";
    /* Armaturenbrett wie im Fahrsimulator, aber gezeichnet: dunkle Konsole, Lüftung, Knopfreihen, Kombi-Instrument
       hinter dem Lenkrad (#ckInstr), Navi-Bildschirm daneben (Vorbilder der Person 17.12.2026) */
    const KONSOLE = "#5f6268",
      KONSOLE2 = "#4a4d52";
    function armaturen(dy, bus, bahn) {
      path(
        `M0 560 L0 ${dy + 30} C 200 ${dy} 380 ${dy - 6} 500 ${dy - 6} C 620 ${dy - 6} 800 ${dy} 1000 ${dy + 30} L1000 560 Z`,
        H({ fill: KONSOLE, hachureGap: 4, fillWeight: 1.6 })
      );
      /* Kante oben (heller), Haube über den Instrumenten */
      path(`M90 ${dy + 22} C 280 ${dy - 2} 720 ${dy - 2} 910 ${dy + 22}`, { stroke: "#9a9da3", strokeWidth: 3, roughness: 0.6 });
      path(`M380 ${dy + 8} Q 500 ${dy - 30} 620 ${dy + 8} Z`, P({ fill: KONSOLE2, fillStyle: "solid" }));
      /* Lüftungsdüsen aussen */
      [
        [60, dy + 50],
        [880, dy + 50]
      ].forEach(([x, y]) => path(`M${x} ${y} h70 v34 h-70 Z`, P({ fill: "#2f3135", fillStyle: "hachure", hachureGap: 4, stroke: "#222" })));
      /* Knopfreihe rechts, Schalter links */
      for (let k = 0; k < 6; k++) {
        const x = 640 + k * 34,
          rot = bus ? k === 3 || k === 5 : k === 2;
        path(`M${x} ${dy + 46} h24 v18 h-24 Z`, P({ fill: rot ? "#e8414f" : "#d9d9d9", fillStyle: "solid", strokeWidth: 1.2 }));
      }
      for (let k = 0; k < 4; k++)
        path(`M${250 + k * 26} ${dy + 50} h16 v26 h-16 Z`, P({ fill: "#cfcfcf", fillStyle: "solid", strokeWidth: 1.1 }));
      if (bus) {
        T(752, dy + 98, "Halt", { fill: "#ffd7d2" });
        T(285, dy + 100, "Türen", { fill: "#e6e6e6" });
      }
      if (bahn) T(296, dy + 100, "Gleis frei", { mono: true, fill: "#9ff0b4" });
      instrument(true);
    }
    if (kind === "car" || kind === "van") {
      const dy = kind === "van" ? 470 : 430,
        sw = kind === "van" ? 34 : 62;
      path("M0 0 H1000 V40 H0 Z", P());
      /* A-Säulen links und rechts, aussen ein Seitenspiegel */
      path(`M0 40 L${sw} 40 L${sw * 0.25} ${dy - 30} L0 ${dy - 25} Z`, H({ fill: "#bfbab0" }));
      path(`M1000 40 L${1000 - sw} 40 L${1000 - sw * 0.25} ${dy - 30} L1000 ${dy - 25} Z`, H({ fill: "#bfbab0" }));
      armaturen(dy, false);
    } else if (kind === "big") {
      path("M0 0 H1000 V34 H0 Z", P());
      /* Zielanzeige oben wie beim echten Bus */
      if (sub === "bus" && ziel) {
        path("M40 0 H330 V40 H40 Z", P({ fill: "#1f2a24", stroke: PENCIL }));
        T(185, 28, ziel.slice(0, 22), { mono: true, fill: "#ffcf4a" });
      }
      /* schmale Säulen, grosse Scheibe */
      path("M0 34 L20 34 L20 466 L0 466 Z", H({ fill: "#bfbab0" }));
      path("M1000 34 L980 34 L980 466 L1000 466 Z", H({ fill: "#bfbab0" }));
      armaturen(440, sub === "bus");
    } else if (kind === "rail") {
      /* Führerstand: rote Wände, dunkles Pult mit Anzeige */
      path("M0 0 H1000 V52 H0 Z", P({ fill: "#c8453a" }));
      if (ziel) T(190, 36, ziel.slice(0, 22), { mono: true, fill: "#fff" });
      path("M0 52 L46 52 L0 470 Z", P({ fill: "#c8453a" }));
      path("M1000 52 L954 52 L1000 470 Z", P({ fill: "#c8453a" }));
      armaturen(452, false, true);
    } else if (kind === "ship") {
      /* Schiffsbrücke (Wunsch 18.12.2026): Holzdecke, Fenster mit Sprossen, Pult mit Kompass, Pegel und Maschinentelegraf */
      path("M0 0 H1000 V46 H0 Z", H({ fill: "#9a6a3c", hachureGap: 5 }));
      [0, 1000].forEach(x0 => path(`M${x0} 46 L${x0 ? 952 : 48} 46 L${x0 ? 960 : 40} 470 L${x0} 470 Z`, H({ fill: "#9a6a3c", hachureGap: 5 })));
      [250, 500, 750].forEach(x => path(`M${x - 7} 46 H${x + 7} V430 H${x - 7} Z`, P({ fill: "#7a5230" })));
      path("M0 560 L0 450 C 300 425 700 425 1000 450 L1000 560 Z", H({ fill: "#7a5230", hachureGap: 4, fillWeight: 1.6 }));
      path("M40 455 C 320 432 680 432 960 455", { stroke: "#c9a27a", strokeWidth: 4, roughness: 0.6 });
      /* Kompass */
      path("M455 470 a45 45 0 1 0 90 0 a45 45 0 1 0 -90 0 Z", P({ fill: "#f4efe2" }));
      path("M500 432 L510 470 L500 508 L490 470 Z", P({ fill: "#e8414f", strokeWidth: 1.4 }));
      T(486, 452, "N", { fill: PENCIL });
      /* Pegel-Anzeige und Tiefgang */
      path("M120 470 h120 v70 h-120 Z", P({ fill: "#1f2a24" }));
      T(132, 497, "Pegel ▲▼", { mono: true, fill: "#9ff0b4" });
      T(132, 525, "Tiefgang 2 m", { mono: true, fill: "#ffcf4a" });
      /* Maschinentelegraf rechts */
      path("M780 520 a50 50 0 0 1 100 0 Z", P({ fill: "#d9c9a0" }));
      path("M830 520 L860 478", { stroke: PENCIL, strokeWidth: 5, roughness: 0.6 });
      T(788, 548, "Voll · Halb · Stop", { fill: "#f4efe2" });
      instrument(false);
    } else if (kind === "plane") {
      /* Flugzeug-Cockpit (Wunsch 18.12.2026): Fensterstreben, Blendschutz, Horizont, Tempo, Tower-Funk */
      path("M0 0 H1000 V70 Q500 20 0 70 Z", H({ fill: "#8d939b", hachureGap: 5 }));
      path("M0 70 L150 60 L210 300 L0 360 Z", H({ fill: "#8d939b", hachureGap: 5 }));
      path("M1000 70 L850 60 L790 300 L1000 360 Z", H({ fill: "#8d939b", hachureGap: 5 }));
      path("M488 40 L512 40 L520 330 L480 330 Z", P({ fill: "#6d737b" }));
      path("M0 560 L0 340 L200 300 C 400 285 600 285 800 300 L1000 340 L1000 560 Z", H({ fill: "#3c3f44", hachureGap: 4, fillWeight: 1.6 }));
      path("M200 300 C 400 285 600 285 800 300 L800 318 C 600 304 400 304 200 318 Z", P({ fill: "#2a2c30" }));
      /* künstlicher Horizont: Himmel blau, Erde braun, Flugzeugsymbol */
      const hx = 300,
        hy = 410,
        hr = 62;
      path(`M${hx - hr} ${hy} a${hr} ${hr} 0 0 1 ${2 * hr} 0 Z`, P({ fill: "#4aa3e8", strokeWidth: 1.6 }));
      path(`M${hx - hr} ${hy} a${hr} ${hr} 0 0 0 ${2 * hr} 0 Z`, P({ fill: "#a86a3c", strokeWidth: 1.6 }));
      path(`M${hx - 40} ${hy} h28 l12 10 l12 -10 h28`, { stroke: "#ffd23a", strokeWidth: 5, roughness: 0.4 });
      T(hx - 34, hy + 96, "Horizont", { fill: "#e6e6e6" });
      /* Tempo- und Höhenband, Funk */
      path("M420 360 h150 v110 h-150 Z", P({ fill: "#1f2a24" }));
      T(432, 395, "Tempo 140 kn", { mono: true, fill: "#9ff0b4" });
      T(432, 430, "Höhe ▲ 3000 ft", { mono: true, fill: "#9ff0b4" });
      T(432, 462, "Tower: frei?", { mono: true, fill: "#ffcf4a" });
      for (let k = 0; k < 8; k++)
        path(`M${600 + k * 22} 340 h14 v14 h-14 Z`, P({ fill: k % 3 ? "#cfcfcf" : "#ffd23a", fillStyle: "solid", strokeWidth: 1 }));
      /* Schubhebel in der Mitte */
      [470, 515].forEach(x => {
        path(`M${x} 560 L${x + 6} 480 L${x + 20} 480 L${x + 26} 560 Z`, P({ fill: "#5a5d63" }));
        path(`M${x - 4} 470 h34 v14 h-34 Z`, P({ fill: "#d9d9d9", fillStyle: "solid" }));
      });
      instrument(false);
    } else if (kind === "moto") {
      path("M0 0 H1000 V40 Q500 110 0 40 Z", H({ fill: "#5a5a5a", hachureGap: 5 }));
    }
    if (kind === "bike" || kind === "moto") instrument(false);
    seiten(kind, sub, P, H, DASH);
    navTablet(kind);
    const w = $("ckWheel"),
      g = $("ckWheelG");
    g.innerHTML = "";
    const addw = n => g.appendChild(n),
      wp = o => ({ stroke: PENCIL, strokeWidth: 5, roughness: 0.9, ...o });
    if (!rc) {
      w.style.display = "none";
      return;
    }
    w.style.display = "";
    if (kind === "bike" || kind === "moto") {
      Object.assign(w.style, { left: "22%", width: "56%", bottom: "-17%", height: "auto" });
      addw(rc.line(-90, 30, 90, 30, wp({ strokeWidth: 6 })));
      addw(rc.rectangle(-98, 24, 16, 13, wp({ strokeWidth: 3, fill: "#444", fillStyle: "solid" })));
      addw(rc.rectangle(82, 24, 16, 13, wp({ strokeWidth: 3, fill: "#444", fillStyle: "solid" })));
      addw(rc.line(0, 30, 0, 100, wp({ strokeWidth: 7 })));
      if (kind === "moto") addw(rc.circle(0, 52, 46, wp({ strokeWidth: 3, fill: "#fff", fillStyle: "solid" })));
      addw(rc.circle(-55, 22, 22, wp({ strokeWidth: 2.5, fill: "#f2c230", fillStyle: "solid" })));
    } else if (kind === "ship") {
      /* Steuerrad aus Holz mit acht Griffen */
      Object.assign(w.style, { left: "36%", width: "28%", bottom: "-30%", height: "auto" });
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2,
          c = Math.cos(a),
          sn = Math.sin(a);
        addw(rc.line(c * 14, sn * 14, c * 118, sn * 118, wp({ strokeWidth: 9, stroke: "#7a5230" })));
        addw(rc.ellipse(c * 128, sn * 128, 16, 26, wp({ strokeWidth: 2.5, fill: "#9a6a3c", fillStyle: "solid" })));
      }
      addw(rc.circle(0, 0, 196, wp({ strokeWidth: 12, stroke: "#8a5a2b" })));
      addw(rc.circle(0, 0, 34, wp({ strokeWidth: 3, fill: "#c9a27a", fillStyle: "solid" })));
    } else if (kind === "plane") {
      /* Steuerhorn (Yoke) */
      Object.assign(w.style, { left: "17%", width: "26%", bottom: "-24%", height: "auto" });
      addw(rc.rectangle(-12, 30, 24, 160, wp({ strokeWidth: 3, fill: "#3a3c40", fillStyle: "solid" })));
      addw(rc.path("M-110 -20 L-110 40 Q-110 60 -90 60 L90 60 Q110 60 110 40 L110 -20 L80 -20 L80 30 L-80 30 L-80 -20 Z", wp({ strokeWidth: 3, fill: "#2c2d30", fillStyle: "solid" })));
      addw(rc.ellipse(0, 45, 60, 26, wp({ strokeWidth: 2, fill: "#c9cbd0", fillStyle: "solid" })));
      [-1, 1].forEach(sd => addw(rc.ellipse(sd * 95, -26, 34, 40, wp({ strokeWidth: 2.5, fill: "#f0c39c", fillStyle: "solid" }))));
    } else if (kind === "rail") {
      Object.assign(w.style, { left: "64%", width: "16%", bottom: "-2%", height: "auto" });
      addw(rc.circle(0, 40, 120, wp({ fill: "#e9e6de", fillStyle: "solid" })));
      addw(rc.line(0, 40, 0, -70, wp({ strokeWidth: 8 })));
      addw(rc.circle(0, -74, 34, wp({ fill: "#d8443a", fillStyle: "solid" })));
    } else {
      const big = kind === "big";
      Object.assign(w.style, { left: big ? "37%" : "36%", width: big ? "26%" : "28%", bottom: big ? "-21%" : "-24%", height: "auto" });
      /* Lenkrad mit Griffwulst, drei Speichen, Prallplatte; Hände auf 10 vor 2 (drehen mit) */
      [
        [-86, 4],
        [86, 4],
        [0, 86]
      ].forEach(([x, y]) => addw(rc.line(0, 0, x, y, wp({ strokeWidth: 14, stroke: "#2c2d30" }))));
      addw(rc.circle(0, 0, 192, wp({ strokeWidth: 15, stroke: "#26272a" })));
      addw(rc.circle(0, 0, 176, wp({ strokeWidth: 1.5, stroke: "#6b6d72" })));
      addw(rc.ellipse(0, 6, 74, 58, wp({ strokeWidth: 3, fill: "#3a3c40", fillStyle: "solid" })));
      addw(rc.ellipse(0, 6, 28, 18, wp({ strokeWidth: 2, fill: "#c9cbd0", fillStyle: "solid" })));
      [-1, 1].forEach(sd => {
        const x = sd * 84,
          y = -44;
        addw(
          rc.path(
            `M${x - 16} ${y + 10} L${x * 1.55 - 30} 175 L${x * 1.55 + 30} 175 L${x + 16} ${y + 12} Z`,
            wp({ strokeWidth: 2.5, fill: "#8d96a3", fillStyle: "solid" })
          )
        );
        addw(rc.ellipse(x, y, 34, 40, wp({ strokeWidth: 2.5, fill: "#f0c39c", fillStyle: "solid" })));
        addw(rc.line(x - 10 * sd, y - 14, x + 4 * sd, y - 18, wp({ strokeWidth: 1.6 })));
      });
    }
  }

  function tachoSvg(i) {
    const s = $("ckTacho");
    if (i < 0) {
      s.innerHTML = "";
      return;
    }
    const al = A.allowed(i),
      v = A.plan(i),
      info = infos[i] || A.info(i);
    const lo = Math.min(0, ...al.list),
      hi = Math.max(info.max || 6, ...al.list, 1),
      cx = 120,
      cy = 118,
      r = 96;
    const ang = val => Math.PI * (1.1 - ((val - lo) / (hi - lo || 1)) * 1.2);
    let h = `<path d="M${cx + Math.cos(ang(lo)) * r} ${cy - Math.sin(ang(lo)) * r} A${r} ${r} 0 1 1 ${cx + Math.cos(ang(hi)) * r} ${cy - Math.sin(ang(hi)) * r}" fill="#fff" stroke="${PENCIL}" stroke-width="2"/>`;
    const amax = al.max,
      amin = Math.min(...al.list);
    for (let k = lo; k <= hi; k++) {
      const a = ang(k),
        ok = k >= amin && k <= amax,
        x1 = cx + Math.cos(a) * (r - 2),
        y1 = cy - Math.sin(a) * (r - 2),
        x2 = cx + Math.cos(a) * (r - 16),
        y2 = cy - Math.sin(a) * (r - 16);
      h += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${ok ? PENCIL : "#c9c9c4"}" stroke-width="${k === 0 ? 3 : 2}"/>`;
      const lx = cx + Math.cos(a) * (r - 30),
        ly = cy - Math.sin(a) * (r - 30) + 6;
      h += `<text x="${lx}" y="${ly}" text-anchor="middle" font-family="${HAND}" font-size="${k === 0 ? 20 : 16}" fill="${ok ? "#1f1f1f" : "#bbb"}">${k < 0 ? "R" + -k * 10 : k * 10}</text>`;
    }
    if (amax < hi) {
      const a0 = ang(amax + 0.5),
        a1 = ang(hi);
      h += `<path d="M${cx + Math.cos(a0) * (r + 7)} ${cy - Math.sin(a0) * (r + 7)} A${r + 7} ${r + 7} 0 0 1 ${cx + Math.cos(a1) * (r + 7)} ${cy - Math.sin(a1) * (r + 7)}" fill="none" stroke="#cf2059" stroke-width="5" stroke-dasharray="6 4"/>`;
    }
    const a = ang(v);
    h += `<line x1="${cx}" y1="${cy}" x2="${cx + Math.cos(a) * (r - 24)}" y2="${cy - Math.sin(a) * (r - 24)}" stroke="#cf2059" stroke-width="5" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="9" fill="${PENCIL}"/>`;
    h += `<text x="${cx}" y="${cy + 32}" text-anchor="middle" font-family="${HAND}" font-size="26" fill="#1f1f1f">${v < 0 ? "rückwärts " + -v * 10 : v * 10} km/h</text>`;
    s.setAttribute("viewBox", "0 0 240 160");
    s.innerHTML = h;
    const it = $("ckInstrT");
    if (it) it.innerHTML = `<circle cx="120" cy="118" r="112" fill="#f6f4ee"/>` + h;
    const iu = $("ckInstrU");
    if (iu) {
      const m = A.minutes(),
        ha = (((m / 60) % 12) / 12) * Math.PI * 2,
        ma = ((m % 60) / 60) * Math.PI * 2;
      iu.innerHTML = `<circle cx="80" cy="80" r="74" fill="#f6f4ee" stroke="${PENCIL}" stroke-width="3"/>${[...Array(12)]
        .map((_, k) => {
          const a = (k / 12) * Math.PI * 2;
          return `<line x1="${80 + Math.sin(a) * 62}" y1="${80 - Math.cos(a) * 62}" x2="${80 + Math.sin(a) * 70}" y2="${80 - Math.cos(a) * 70}" stroke="${PENCIL}" stroke-width="3"/>`;
        })
        .join(
          ""
        )}<line x1="80" y1="80" x2="${80 + Math.sin(ha) * 38}" y2="${80 - Math.cos(ha) * 38}" stroke="${PENCIL}" stroke-width="6" stroke-linecap="round"/><line x1="80" y1="80" x2="${80 + Math.sin(ma) * 56}" y2="${80 - Math.cos(ma) * 56}" stroke="${PENCIL}" stroke-width="3.5" stroke-linecap="round"/><circle cx="80" cy="80" r="6" fill="#e8414f"/>`;
    }
    s.setAttribute("aria-label", `Tacho: ${v * 10} km/h geplant`);
  }

  /* ---------- Auswahl, Reihum ---------- */
  let cur = -1,
    lastRound = null,
    lastAnim = false;
  function order() {
    return A.mine().filter(i => A.movable(i));
  }
  function choices() {
    const m = A.mine();
    return m.filter(i => !A.gone(i) || i === cur);
  }
  function select(i, curtain) {
    if (i === cur && !curtain) return;
    cur = i;
    markSig = ghostSig = "";
    frameKind = "";
    needNear = true;
    pump();
    if (curtain && turn && order().length > 1 && i >= 0) {
      const inf = infos[i] || A.info(i);
      const c = $("ckCurtain");
      c.innerHTML = `<div><b>Jetzt fährt ${esc(inf.person)}</b>${esc(inf.label)} · ${esc(inf.from)} → ${esc(inf.to)}<br><button type="button" id="ckCurtGo">Ich bin bereit</button></div>`;
      c.hidden = false;
      $("ckCurtGo").onclick = () => {
        c.hidden = true;
      };
    }
    sync();
  }
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  $("ckSel").onchange = e => select(+e.target.value);
  const step = d => {
    const c = choices();
    if (!c.length) return;
    let k = c.indexOf(cur);
    k = (k + d + c.length) % c.length;
    select(c[k]);
  };
  $("ckPrev").onclick = () => step(-1);
  /* Fahrzeug direkt im Cockpit wechseln (Zettel unten) und aus der 3D-Welt einsteigen */
  $("ckPlan").addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.st) step(+b.dataset.st);
    else if (b.classList.contains("ckein")) sw.querySelector('button[data-v="cockpit"]').click();
  });
  $("ckNext").onclick = () => step(1);
  const click = id => {
    const b = $(id);
    if (b && !b.disabled) b.click();
  };
  $("ckMinus").onclick = () => click("minus" + cur);
  $("ckPlus").onclick = () => click("plus" + cur);
  function mirrorLanes(i) {
    const box = $("ckLanes"),
      src = $("lanes" + i),
      bs = src ? [...src.querySelectorAll("button")] : [];
    const sig = bs.map(b => b.id + b.textContent + b.disabled + b.classList.contains("on") + b.hidden).join("|");
    if (box.dataset.sig === sig) return;
    box.dataset.sig = sig;
    box.innerHTML = "";
    bs.forEach(b => {
      if (b.hidden) return;
      const n = document.createElement("button");
      n.type = "button";
      n.className = "small" + (b.classList.contains("on") ? " on" : "");
      n.textContent = b.textContent;
      n.disabled = b.disabled;
      n.onclick = () => {
        if (!b.disabled) b.click();
      };
      box.appendChild(n);
    });
  }
  $("ckHorn").onclick = () => {
    try {
      honk();
    } catch (e) {}
    hupT = performance.now();
    $("ckHup").hidden = false;
    setTimeout(() => {
      if (performance.now() - hupT >= 690) $("ckHup").hidden = true;
    }, 700);
    if (A.horn) A.horn(cur);
  };
  CHAT.onChange(() => {
    try {
      sync();
    } catch (e) {}
  });
  $("ckChat").onclick = e => {
    if (cur < 0) return;
    CHAT.chatBox(e.currentTarget, t => {
      if (A.chat) A.chat(cur, t);
    });
  };
  /* Tempo-Schieber: senkrecht, oben schneller, unten rückwärts */
  function setPlan(goal) {
    for (let n = 0; n < 30; n++) {
      const v = A.plan(cur);
      if (v === goal) break;
      const b = $(v < goal ? "plus" + cur : "minus" + cur);
      if (!b || b.disabled) break;
      const before = v;
      b.click();
      if (A.plan(cur) === before) break;
    }
  }
  function speedTrack(i) {
    const tr = $("ckTrack");
    if (i < 0) {
      tr.innerHTML = "";
      return;
    }
    const al = A.allowed(i),
      v = A.plan(i),
      inf = infos[i] || A.info(i);
    const lo = Math.min(0, ...al.list),
      hi = Math.max(inf.max || 6, ...al.list, 1),
      sig = [lo, hi, v, al.list.join()].join("|");
    if (tr.dataset.sig === sig) return;
    tr.dataset.sig = sig;
    let h = "";
    for (let k = hi; k >= lo; k--) {
      const ok = al.list.includes(k);
      h += `<div class="nt${ok ? "" : " off"}${k === v ? " on" : ""}${k === 0 ? " z" : ""}${k < 0 ? " r" : ""}" data-v="${k}">${k < 0 ? "R" + -k * 10 : k * 10}</div>`;
    }
    tr.innerHTML = h;
    tr.setAttribute("aria-valuenow", String(v * 10));
    tr.setAttribute("aria-valuetext", `${v * 10} km/h`);
  }
  {
    const tr = $("ckTrack");
    let drag = false;
    const pick = e => {
      const el = document.elementFromPoint(e.clientX, e.clientY),
        nt = el && el.closest && el.closest(".nt");
      if (nt && !nt.classList.contains("off")) setPlan(+nt.dataset.v);
    };
    tr.addEventListener("pointerdown", e => {
      drag = true;
      try {
        tr.setPointerCapture(e.pointerId);
      } catch (er) {}
      pick(e);
      e.preventDefault();
    });
    tr.addEventListener("pointermove", e => {
      if (drag) pick(e);
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(t =>
      tr.addEventListener(t, () => {
        drag = false;
      })
    );
    tr.addEventListener("keydown", e => {
      if (e.key === "ArrowUp" || e.key === "ArrowRight") {
        click("plus" + cur);
        e.preventDefault();
      }
      if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
        click("minus" + cur);
        e.preventDefault();
      }
    });
  }
  /* Hupe dort, wo man sie sieht: Mitte vom Lenkrad, Klingel am Velolenker */
  const HORNAT = {
    car: [0, 0, 0.34],
    van: [0, 0, 0.34],
    big: [0, 0, 0.34],
    rail: [0, 40, 0.4],
    bike: [-55, 22, 0.18],
    moto: [-55, 22, 0.18]
  };
  function placeHorn() {
    navTablet($("ckView").dataset.kind || "car");
    const k = $("ckView").dataset.kind || "car",
      w = $("ckWheel"),
      hb = $("ckHorn"),
      vr = $("ckView").getBoundingClientRect(),
      wr = w.getBoundingClientRect(),
      acts = $("ckView").querySelector(".ckacts");
    if (vr.width < 600) {
      if (hb.parentNode !== acts) {
        acts.insertBefore(hb, acts.firstChild);
      }
      hb.classList.add("inbar");
      ["left", "top", "width", "height"].forEach(p => (hb.style[p] = ""));
      return;
    }
    if (hb.parentNode === acts) {
      $("ckView").insertBefore(hb, acts);
      hb.classList.remove("inbar");
    }
    if (!wr.width || w.style.display === "none") {
      hb.style.left = "40%";
      hb.style.top = "70%";
      hb.style.width = hb.style.height = "64px";
      return;
    }
    const [px, py, sz] = HORNAT[k] || HORNAT.car,
      cx = wr.left - vr.left + ((px + 100) / 200) * wr.width,
      cy = wr.top - vr.top + ((py + 100) / 200) * wr.height,
      d = Math.max(46, Math.min(130, wr.width * sz));
    Object.assign(hb.style, {
      left: cx - d / 2 + "px",
      top: Math.min(vr.height - d - 4, cy - d / 2) + "px",
      width: d + "px",
      height: d + "px"
    });
    if (k === "bike" || k === "moto") {
      const t = $("ckTacho"),
        sx = wr.left - vr.left + wr.width / 2,
        sy = wr.top - vr.top + ((k === "moto" ? 52 + 100 : 10 + 100) / 200) * wr.height;
      t.style.top = Math.max(0, Math.min(vr.height - 60, sy - t.getBoundingClientRect().height * 0.6)) + "px";
      t.style.left = sx - t.getBoundingClientRect().width / 2 + "px";
    } else {
      $("ckTacho").style.top = "";
      $("ckTacho").style.left = "";
    }
  }
  if ("ResizeObserver" in window) new ResizeObserver(() => placeHorn()).observe($("ckView"));
  $("ckGo").onclick = () => {
    const o = order(),
      k = o.indexOf(cur);
    if (turn && A.netMode() !== "player" && !A.anim() && k >= 0 && k < o.length - 1) {
      select(o[k + 1], true);
      return;
    }
    click("go");
  };

  function sync() {
    if (!A.ready()) return;
    netDefaults();
    if (A.key() !== builtKey) {
      rebuild();
      return;
    }
    const ch = choices(),
      mine = A.mine();
    if (!mine.includes(cur)) {
      cur = mine.length ? mine[0] : -1;
      markSig = ghostSig = "";
      frameKind = "";
    }
    if (A.round() !== lastRound || (lastAnim && !A.anim())) {
      const newRound = lastRound != null && A.round() !== lastRound;
      lastRound = A.round();
      lastAnim = A.anim();
      needNear = true;
      if (!useNear && !vekAktiv) needGlobal = true;
      pump();
      if (turn && newRound) {
        const o = order();
        if (o.length) {
          select(o[0], true);
          return;
        }
      }
    }
    lastAnim = A.anim();
    const sel = $("ckSel");
    sel.innerHTML = ch
      .map(i => {
        const f = infos[i] || A.info(i);
        return `<option value="${i}"${i === cur ? " selected" : ""}>${esc(f.person)} · ${esc(f.label)}${A.gone(i) ? " (weg)" : A.arrived(i) ? " ✓" : ""}</option>`;
      })
      .join("");
    $("ckPrev").disabled = $("ckNext").disabled = ch.length < 2;
    $("ckTurnL").hidden = A.netMode() === "player" || choices().length < 2;
    const i = cur,
      dash = $("ckDash");
    if (i < 0) {
      $("ckPlan").innerHTML =
        `<p>${A.netMode() === "player" ? "Warte, bis die Spielleitung dir ein Fahrzeug zuteilt." : "Kein Fahrzeug."}</p>`;
      tachoSvg(-1);
      speedTrack(-1);
      return;
    }
    const inf = infos[i] || A.info(i);
    drawFrame(
      FRAME[inf.key] || "car",
      inf.key === "bus" || inf.key === "gelenkbus" ? "bus" : "",
      inf.key === "bus" || inf.key === "gelenkbus" || inf.key === "tram" ? `${inf.label || ""} ${inf.to || ""}`.trim() : ""
    );
    const due = $("due" + i),
      note = $("note" + i);
    $("ckPlan").innerHTML =
      `<div class="ckwho">${ch.length > 1 ? `<button type="button" data-st="-1" aria-label="voriges Fahrzeug">◀</button>` : ""}<i style="background:${inf.color}"></i>${esc(inf.person)}<span class="ckwhat">${esc(inf.label)}</span>${ch.length > 1 ? `<button type="button" data-st="1" aria-label="nächstes Fahrzeug">▶</button>` : ""}<button type="button" class="ckein" title="In dieses Fahrzeug einsteigen">Einsteigen</button></div>
    <p><b>${esc(inf.from && inf.to ? inf.from + " → " + inf.to : inf.from ? "ab " + inf.from : inf.to ? "nach " + inf.to : "fährt durch")}</b></p>
    <p class="ckdue ${due ? due.className.replace("due", "") : ""}">${esc(due ? due.textContent : "")}</p><p class="cknote2">${esc(note ? note.textContent : "")}</p>`;
    tachoSvg(i);
    speedTrack(i);
    const fk = FRAME[inf.key] || "car";
    if ($("ckView").dataset.kind !== fk) {
      $("ckView").dataset.kind = fk;
      requestAnimationFrame(placeHorn);
    }
    const myb = CHAT.bubble(i),
      sy = $("ckSay");
    sy.hidden = !myb;
    if (myb) sy.textContent = "💬 " + myb.text;
    const mn = $("minus" + i),
      pl = $("plus" + i);
    mirrorLanes(i);
    $("ckMinus").disabled = !mn || mn.disabled;
    $("ckPlus").disabled = !pl || pl.disabled;
    const go = $("go"),
      o = order(),
      k = o.indexOf(i),
      g = $("ckGo");
    if (turn && A.netMode() !== "player" && k >= 0 && k < o.length - 1 && !A.anim() && !A.finished()) {
      const nx = infos[o[k + 1]] || A.info(o[k + 1]);
      g.textContent = `Weiter: ${nx.person} ▶`;
      g.disabled = false;
      g.classList.remove("ready");
    } else {
      g.textContent = go.textContent;
      g.disabled = go.disabled;
      g.classList.toggle("ready", go.classList.contains("ready"));
    }
    CLK.setTime(A.minutes());
    {
      const m = ((Math.round(A.minutes()) % 1440) + 1440) % 1440,
        t = String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
      if (CLKD.textContent !== t) CLKD.textContent = t;
    }
    const gone = A.gone(i);
    $("ckGone").hidden = !gone;
    if (gone) $("ckGone").textContent = `${inf.person} ist angekommen und weggefahren. Wähle oben ein anderes Fahrzeug.`;
    $("ckRev").hidden = !(A.plan(i) < 0);
  }

  /* ---------- Scheinwerfer ---------- */
  const beam = (() => {
    const cv = mk(256, 256),
      x = cv.getContext("2d"),
      g = x.createLinearGradient(0, 256, 0, 0);
    g.addColorStop(0, "rgba(255,214,40,.8)");
    g.addColorStop(0.6, "rgba(255,220,60,.45)");
    g.addColorStop(1, "rgba(255,226,90,0)");
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(110, 256);
    x.lineTo(146, 256);
    x.lineTo(256, 0);
    x.lineTo(0, 0);
    x.closePath();
    x.fill();
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 260),
      new THREE.MeshBasicMaterial({ map: tx(cv), transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide })
    );
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = -5;
    const g2 = new THREE.Group();
    g2.visible = false;
    g2.add(m);
    m.position.set(0, 0.3, -150);
    scene.add(g2);
    return g2;
  })();
  /* ---------- Zeichnen ---------- */
  let camState = null,
    prevAng = null,
    steer = 0,
    lastT = 0,
    naviT = 0,
    visible = true,
    hupT = 0;
  if ("IntersectionObserver" in window)
    new IntersectionObserver(es => {
      visible = es[0].isIntersecting;
    }).observe($("ckView"));
  function resize() {
    const v = $("ckView"),
      w = v.clientWidth,
      h = v.clientHeight;
    if (!w || !h) return false;
    const c = R.domElement;
    if (c.width !== Math.round(w * R.getPixelRatio()) || c.height !== Math.round(h * R.getPixelRatio())) R.setSize(w, h, false);
    return true;
  }
  /* Nur bei extrem langsamen Geräten (dauerhaft unter 3 Bildern pro Sekunde, z.B. ohne Grafikkarte) die Bildschärfe senken.
   Einzelne langsame Bilder (Karte wird neu gezeichnet) zählen nicht; auf normalen Handys bleibt das Bild immer scharf. */
  const PR0 = Math.min(HANDY ? 1.5 : 2, window.devicePixelRatio || 1),
    GAPS = [];
  function adapt(gap) {
    if (!gap || gap > 15000 || rasterBusy) return;
    GAPS.push(gap);
    if (GAPS.length > 24) GAPS.shift();
    const pr = R.getPixelRatio();
    if (GAPS.length >= 6 && GAPS.slice(-6).every(g => g > 330) && pr > 0.5) {
      R.setPixelRatio(Math.max(0.5, pr * 0.6));
      GAPS.length = 0;
    } else if (pr < PR0 && GAPS.length >= 24 && GAPS.every(g => g < 45)) {
      R.setPixelRatio(PR0);
      GAPS.length = 0;
    }
  }
  /* für Messungen (Tests): Zeichenaufträge, Dreiecke, Bilder im Speicher */
  let flugH = 0;
  const ckStat = { calls: 0, tris: 0, frames: 0 };
  try {
    window.__avCk = () => ({
      ...ckStat,
      tex: R.info.memory.textures,
      geo: R.info.memory.geometries,
      ground: !rasterBusy && !!(gMesh || vMesh),
      vektor: vekAktiv,
      ...vStat,
      bodenPx:
        (gCanvas ? gCanvas.width * gCanvas.height : 0) +
        (vText ? vText.userData.px : 0) +
        (nMesh && nMesh.material.map ? nMesh.material.map.image.width * nMesh.material.map.image.height : 0)
    });
  } catch (e) {
    /* */
  }
  /* Lebendigkeit: ein paar Vögel ziehen am Himmel (gezeichnete «V») */
  const voegel = new THREE.Group();
  {
    const vg = new THREE.BufferGeometry();
    vg.setAttribute("position", new THREE.Float32BufferAttribute([-6, 1.5, 0, 0, 0, 0, 0, 0, 0, 6, 1.5, 0], 3));
    const vm = new THREE.LineBasicMaterial({ color: "#3a3a3a", fog: false });
    for (let i = 0; i < 7; i++) {
      const b = new THREE.LineSegments(vg, vm);
      b.userData.i = i;
      voegel.add(b);
    }
    scene.add(voegel);
  }
  let smA = null,
    smCur = -2;
  function lebendig(now, cs) {
    const t = now / 1000;
    WIND.value = t;
    voegel.visible = vekAktiv && !!cs;
    if (!vekAktiv) return;
    skyDome.rotation.y = t * 0.004; /* Wolken ziehen langsam */
    if (!cs) return;
    voegel.children.forEach(b => {
      const i = b.userData.i,
        a = t * 0.035 + (i < 4 ? 0 : 0.5) + i * 0.025,
        R = 900 + (i % 4) * 25;
      b.position.set(cs.x + Math.cos(a) * R, 230 + (i % 3) * 14 + Math.sin(t * 0.7 + i) * 6, cs.y + Math.sin(a) * R);
      b.lookAt(cs.x, b.position.y, cs.y);
      b.scale.set(1.4, 1 + Math.sin(t * 7 + i * 1.7) * 1.6, 1.4); /* Flügelschlag */
    });
  }
  /* ---------- 3D-Welt: die ganze Karte frei drehen und zoomen (Wunsch 17.12.2026) ----------
     und im Cockpit: Blick mit dem Finger/der Maus umherschauen, er dreht danach langsam zurück */
  let frei = false;
  const ORB = { tx: 0, tz: 0, dist: 0, yaw: 0, pitch: 0.9, init: false },
    LOOK = { yaw: 0, pitch: 0, t: 0 },
    LOOK_MAX = (75 * Math.PI) / 180,
    PTR = new Map();
  let folgen = store.get("ck-folgen", "0") === "1";
  try {
    window.__avOrb = ORB; /* für Prüfbilder (Tests) */
  } catch (e) {
    /* */
  }
  $("ckFolg").checked = folgen;
  $("ckSch").checked = schatten;
  $("ckSch").onchange = e => {
    schatten = e.target.checked;
    store.set("ck-schatten", schatten ? "1" : "0");
    SONNE.castShadow = schatten;
    schattenFlaeche.visible = schatten;
  };
  $("ckFolg").onchange = e => {
    folgen = e.target.checked;
    store.set("ck-folgen", folgen ? "1" : "0");
  };
  function orbHeim() {
    const VB = builtVB;
    if (!VB) return;
    ORB.tx = VB.x + VB.w / 2;
    ORB.tz = VB.y + VB.h / 2;
    ORB.dist = Math.max(VB.w, VB.h * 1.4) * 0.85;
    ORB.yaw = 0;
    ORB.pitch = 0.9;
    ORB.init = true;
  }
  $("ckHeim").onclick = () => {
    folgen = $("ckFolg").checked = false;
    store.set("ck-folgen", "0");
    orbHeim();
  };
  function setFrei(on) {
    frei = on;
    sec.classList.toggle("frei", on);
    $("ckView").classList.toggle("frei", on);
    sec.querySelector(".cktitle").textContent = on ? "3D-Welt" : "Cockpit";
    $("ck3d").setAttribute("aria-label", on ? "Die ganze Welt in 3D" : "Blick durch die Frontscheibe");
  }
  const orbMax = () => (builtVB ? Math.max(builtVB.w, builtVB.h) * 2 : 4000);
  function zoom(f) {
    ORB.dist = Math.max(40, Math.min(orbMax(), ORB.dist * f));
  }
  function pan(dx, dy) {
    const k = ORB.dist / Math.max(200, $("ckView").clientHeight),
      c = Math.cos(ORB.yaw),
      s = Math.sin(ORB.yaw);
    ORB.tx -= (dx * c + dy * s) * k * 1.2;
    ORB.tz -= (-dx * s + dy * c) * k * 1.2;
    if (folgen) folgen = $("ckFolg").checked = false;
  }
  {
    const cv = $("ck3d");
    cv.addEventListener("pointerdown", e => {
      cv.setPointerCapture(e.pointerId);
      PTR.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button, sh: e.shiftKey });
    });
    const up = e => {
      PTR.delete(e.pointerId);
      LOOK.t = performance.now();
    };
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    cv.addEventListener("contextmenu", e => frei && e.preventDefault());
    cv.addEventListener("pointermove", e => {
      const p = PTR.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x,
        dy = e.clientY - p.y;
      if (PTR.size === 2) {
        const [a, b] = [...PTR.values()],
          d0 = Math.hypot(a.x - b.x, a.y - b.y);
        p.x = e.clientX;
        p.y = e.clientY;
        const d1 = Math.hypot(a.x - b.x, a.y - b.y);
        if (frei) {
          if (d0 > 10 && d1 > 10) zoom(d0 / d1);
          pan(dx / 2, dy / 2);
        }
        return;
      }
      p.x = e.clientX;
      p.y = e.clientY;
      const h = Math.max(200, $("ckView").clientHeight);
      if (frei) {
        if (p.b === 2 || p.sh || e.shiftKey) pan(dx, dy);
        else {
          ORB.yaw -= (dx / h) * 3;
          ORB.pitch = Math.max(0.12, Math.min(1.45, ORB.pitch + (dy / h) * 2));
        }
      } else if (cur >= 0) {
        /* nur waagrecht, insgesamt höchstens 150° (Rückmeldung 18.12.2026: kleiner als 180°, nie senkrecht) */
        LOOK.yaw = Math.max(-LOOK_MAX, Math.min(LOOK_MAX, LOOK.yaw - (dx / h) * 2.4));
        LOOK.t = performance.now();
      }
    });
    cv.addEventListener("dblclick", () => {
      if (frei) orbHeim();
      else LOOK.yaw = LOOK.pitch = 0;
    });
    $("ckView").addEventListener(
      "wheel",
      e => {
        if (!frei) return;
        e.preventDefault();
        zoom(Math.exp(e.deltaY * 0.0012));
      },
      { passive: false }
    );
  }
  function orbitKamera(now, dt, fr) {
    if (!ORB.init) orbHeim();
    if (folgen && cur >= 0) {
      const f = fr.vehs[cur];
      if (f && f.f) {
        const k = Math.min(1, dt * 4);
        ORB.tx += (f.f.x - ORB.tx) * k;
        ORB.tz += (f.f.y - ORB.tz) * k;
      }
    }
    const cp = Math.cos(ORB.pitch),
      x = ORB.tx + Math.sin(ORB.yaw) * cp * ORB.dist,
      z = ORB.tz + Math.cos(ORB.yaw) * cp * ORB.dist,
      y = Math.sin(ORB.pitch) * ORB.dist + 4;
    cam.position.set(x, y, z);
    cam.lookAt(ORB.tx, 0, ORB.tz);
    schattenFolgen(ORB.tx, ORB.tz, ORB.dist * 1.1);
    cam.far = Math.max(9000, ORB.dist * 4);
    scene.fog.near = ORB.dist * 1.3 + 400;
    scene.fog.far = ORB.dist * 4 + 3000;
    const sk = Math.max(1, (ORB.dist * 2.2) / 8000);
    skyDome.scale.setScalar(sk);
    skyDome.position.set(ORB.tx, -200 * sk, ORB.tz);
    markG.children.forEach(m => (m.visible = true));
    updFade(now, null);
    lebendig(now, { x: ORB.tx, y: ORB.tz });
  }
  function frameLoop(now) {
    requestAnimationFrame(frameLoop);
    if (!visible || document.hidden || !A.ready()) return;
    if (A.key() !== builtKey) {
      rebuild();
    }
    if (!resize()) return;
    const gap = now - (lastT || now),
      dt = Math.min(0.1, gap / 1000);
    lastT = now;
    adapt(gap);
    const fr = A.frame(now);
    ensurePool(fr);
    fr.vehs.forEach((f, i) => {
      const P = pool[i];
      if (!P) return;
      P.forEach((g, k) => {
        const p = f && f.parts[k];
        g.visible = !!p && (i !== cur || frei);
        if (!p) return;
        g.position.set(p.cx, 0, p.cy);
        g.rotation.y = -p.ang;
        if (g.userData.blau) g.userData.blau.material.color.set(Math.floor(now / 260) % 2 ? BLAU[infos[i].key] : "#ffffff");
      });
    });
    tpool.forEach((P, j) => {
      const f = fr.trains && fr.trains[j];
      P.forEach((g, k) => {
        const p = f && f.parts[k];
        g.visible = !!p;
        if (p) {
          g.position.set(p.cx, vRelief ? RELIEF.schotter : 0, p.cy); /* Zug fährt auf dem Bahndamm */
          g.rotation.y = -p.ang;
        }
      });
    });
    npool.forEach((P, j) => {
      const f = fr.npcs && fr.npcs[j];
      P.forEach((g, k) => {
        const p = f && f.parts[k];
        g.visible = !!p;
        if (p) {
          g.position.set(p.cx, 0, p.cy);
          g.rotation.y = -p.ang;
        }
      });
      const t = f && A.npcSay ? A.npcSay(j) : "",
        L0 = nlab[j];
      if (!L0 || L0.t !== t) {
        if (L0 && L0.s) {
          dyn.remove(L0.s);
          L0.s.material.map && L0.s.material.map.dispose();
          L0.s.material.dispose();
        }
        const s = t
          ? label(t, {
              size: 7,
              bg: t.startsWith("wartet") ? "#fbefc9" : "#f1f1f1",
              line: "#6f6f6f",
              ink: t.startsWith("wartet") ? "#8a5a00" : "#333"
            })
          : null;
        if (s) dyn.add(s);
        nlab[j] = { t, s };
      }
      const s = nlab[j].s;
      if (s && f) {
        const p = f.parts[0];
        s.position.set(p.cx, (HGT[(A.npcInfo(j) || {}).key] || 20) + 9, p.cy);
        s.visible = true;
      } else if (s) s.visible = false;
    });
    fr.vehs.forEach((f, i) => {
      const b = CHAT.bubble(i),
        t = b ? b.text : "",
        L0 = blab[i];
      if (!L0 || L0.t !== t) {
        if (L0 && L0.s) {
          dyn.remove(L0.s);
          L0.s.material.map && L0.s.material.map.dispose();
          L0.s.material.dispose();
        }
        const sp = t ? label("💬 " + t, { size: 9, bg: "#ffffff", line: (infos[i] || {}).color || PENCIL, ink: "#222" }) : null;
        if (sp) dyn.add(sp);
        blab[i] = { t, s: sp };
      }
      const sp = blab[i].s;
      if (sp && f && (i !== cur || frei)) {
        const p = f.parts[0];
        sp.position.set(p.cx, (HGT[(infos[i] || {}).key] || 20) + 16, p.cy);
        sp.visible = true;
      } else if (sp) sp.visible = false;
    });
    updBlocks();
    updDyn();
    updMarks(cur);
    updGhost(A.anim() ? -1 : cur);
    const f = cur >= 0 ? fr.vehs[cur] : null,
      inf = cur >= 0 ? infos[cur] || A.info(cur) : null;
    if (frei && builtVB) orbitKamera(now, dt, fr);
    else if (f && inf) {
      if (cam.far !== 9000) {
        cam.far = 9000;
        scene.fog.near = 900;
        scene.fog.far = 4200;
        skyDome.scale.setScalar(1);
        skyDome.position.y = -200;
      }
      const a = f.ang,
        dx = Math.cos(a),
        dy = Math.sin(a),
        lx = dy,
        ly = -dx,
        key = inf.key,
        off = Math.min(DRV[key] || 14, inf.L * 0.4),
        lat = (LAT[key] || 0) * inf.W;
      let x = f.f.x - dx * off + lx * lat,
        y = f.f.y - dy * off + ly * lat,
        e = eye(key);
      if (f.shake || fr.hup) {
        x += Math.sin(now / 30) * 0.8;
        e += Math.sin(now / 23) * 0.5;
      }
      if (A.anim() && !f.shake) e += Math.sin(now / 90) * 0.12;
      /* Schiff schaukelt leicht; Flugzeug steigt über Luft-Kacheln und sinkt zur Piste (Wunsch 18.12.2026) */
      if (key === "schiff") {
        e += Math.sin(now / 900) * 0.9;
        x += Math.sin(now / 1300) * lx * 0.6;
        y += Math.sin(now / 1300) * ly * 0.6;
      }
      if (key === "flugzeug") {
        const ziel = A.flughoehe ? A.flughoehe(f.f.x, f.f.y) : 0;
        flugH += (ziel - flugH) * Math.min(1, dt * 0.8);
        e += flugH;
      } else flugH = 0;
      camState = { x, y, dx, dy, a, lx, ly, e, W: inf.W || 20, fx: f.f.x, fy: f.f.y, off };
      if (useNear && !A.anim() && (!nInfo || Math.hypot(nInfo.cx - (x + dx * 170), nInfo.cy - (y + dy * 170)) > 90)) {
        needNear = true;
        pump();
      }
      if (prevAng != null) {
        let d = a - prevAng;
        while (d > Math.PI) d -= 2 * Math.PI;
        while (d < -Math.PI) d += 2 * Math.PI;
        const target = Math.max(-1, Math.min(1, (d / Math.max(dt, 0.001)) * 0.9));
        steer += (target - steer) * Math.min(1, dt * 6);
      }
      prevAng = a;
      const wg = $("ckWheelG");
      wg.setAttribute("transform", `rotate(${(steer * (BIKE[key] ? 20 : 110)).toFixed(1)})`);
      /* weicher Blick: Kopf dreht etwas nach (wirkt weniger starr), beim Fahrzeugwechsel sofort */
      let la = a;
      if (vekAktiv) {
        if (smA == null || smCur !== cur) smA = a;
        let dd = a - smA;
        while (dd > Math.PI) dd -= 2 * Math.PI;
        while (dd < -Math.PI) dd += 2 * Math.PI;
        smA += dd * Math.min(1, dt * 5);
        smCur = cur;
        la = smA + (A.anim() ? Math.sin(now / 1700) * 0.012 : 0);
      }
      /* in Kurven schaut der Kopf etwas voraus; nach dem Umherschauen dreht er langsam zurück */
      la += steer * 0.22;
      if (!PTR.size && now - LOOK.t > 1200) {
        const k = Math.min(1, dt * 2.5);
        LOOK.yaw -= LOOK.yaw * k;
        LOOK.pitch -= LOOK.pitch * k;
      }
      if (LOOK.cur !== cur) {
        LOOK.cur = cur;
        LOOK.yaw = LOOK.pitch = 0;
      }
      la += LOOK.yaw;
      const ldx = Math.cos(la),
        ldy = Math.sin(la);
      cam.position.set(x, e, y);
      schattenFolgen(x + ldx * 260, y + ldy * 260, 380);
      cam.lookAt(x + ldx * 100, e - 100 * Math.tan((4.5 * Math.PI) / 180 - LOOK.pitch), y + ldy * 100);
      markG.children.forEach(m => {
        m.visible = Math.hypot(m.position.x - x, m.position.z - y) > 60;
      }); /* Ziel-/Haltestellen-Stange nicht direkt vor der Nase */
      mcam.position.set(x + dx * 2, e + 3, y + dy * 2);
      mcam.lookAt(x - dx * 100, e - 100 * Math.tan((5 * Math.PI) / 180), y - dy * 100);
      skyDome.position.x = x;
      skyDome.position.z = y;
      beam.position.set(x, 0, y);
      beam.rotation.y = -a - Math.PI / 2;
      /* Häuser bleiben immer fest (Rückmeldung 17.12.2026: nicht mehr durchsichtig); sie stehen ohnehin nie auf der Strasse */
      updFade(now, null);
      lebendig(now, camState);
    } else if (builtVB) {
      orbitKamera(now, dt, fr);
    }
    const W = R.domElement.width / R.getPixelRatio(),
      H = R.domElement.height / R.getPixelRatio(),
      asp = W / H;
    cam.aspect = asp;
    cam.fov = frei || !f ? 48 : (2 * Math.atan(Math.tan((blickHalb * Math.PI) / 180) / asp) * 180) / Math.PI;
    cam.updateProjectionMatrix();
    R.setViewport(0, 0, W, H);
    R.setScissorTest(false);
    R.clear();
    R.render(scene, cam);
    ckStat.calls = R.info.render.calls;
    ckStat.tris = R.info.render.triangles;
    ckStat.frames++;
    /* Cockpit dreht beim Umherschauen mit: Säulen, Türen und Spiegel wandern seitlich */
    {
      const sh = frei || !f ? 0 : (-LOOK.yaw / ((blickHalb * Math.PI) / 180)) * (W / 2);
      $("ckCab").style.transform = Math.abs(sh) > 0.5 ? `translateX(${sh.toFixed(1)}px)` : "";
    }
    /* Aussenspiegel: echtes Spiegelbild nach hinten, das eigene Fahrzeug ist darin zu sehen */
    if (f && !frei && camState && camState.W) {
      const vr = $("ckView").getBoundingClientRect(),
        cs = camState;
      [
        ["ckSideL", 1],
        ["ckSideR", -1]
      ].forEach(([id, sd]) => {
        const el = $(id);
        if (el.hidden) return;
        const r = el.getBoundingClientRect(),
          mx = r.left - vr.left + 4,
          my = r.top - vr.top + 4,
          mw = r.width - 8,
          mh = r.height - 8;
        if (mw < 8 || mh < 8 || mx + mw < 0 || mx > W) return;
        const side = cs.W / 2 + 3,
          px = cs.fx - cs.dx * cs.off * 0.6 + cs.lx * side * sd,
          pz = cs.fy - cs.dy * cs.off * 0.6 + cs.ly * side * sd;
        scam.position.set(px, cs.e - 2, pz);
        scam.lookAt(px - cs.dx * 100 + cs.lx * 14 * sd, cs.e - 6 - cs.e * 0.08, pz - cs.dy * 100 + cs.ly * 14 * sd);
        const yb = H - my - mh;
        R.setScissorTest(true);
        R.setScissor(mx, yb, mw, mh);
        R.setViewport(mx, yb, mw, mh);
        R.clear();
        scam.aspect = mw / mh;
        scam.fov = 26;
        scam.updateProjectionMatrix();
        scam.projectionMatrix.elements[0] *= -1;
        scam.projectionMatrixInverse.copy(scam.projectionMatrix).invert();
        pool[cur] && pool[cur].forEach(g => (g.visible = true));
        R.render(scene, scam);
        R.setScissorTest(false);
      });
    }
    if (showMir && f && !frei) {
      const vr = $("ckView").getBoundingClientRect(),
        mr = $("ckMirror").getBoundingClientRect(),
        mx = mr.left - vr.left + 3,
        my = mr.top - vr.top + 3,
        mw = mr.width - 6,
        mh = mr.height - 6;
      if (mw > 10 && mh > 10) {
        const yb = H - my - mh;
        R.setScissorTest(true);
        R.setScissor(mx, yb, mw, mh);
        R.setViewport(mx, yb, mw, mh);
        R.clear();
        mcam.aspect = mw / mh;
        mcam.fov = 16;
        mcam.updateProjectionMatrix();
        mcam.projectionMatrix.elements[0] *= -1;
        mcam.projectionMatrixInverse.copy(mcam.projectionMatrix).invert();
        pool[cur] && pool[cur].forEach(g => (g.visible = false));
        R.render(scene, mcam);
        R.setScissorTest(false);
      }
    }
    const hup = fr.hup || (f && f.shake),
      pn = performance.now();
    if (hup) hupT = pn;
    $("ckHup").hidden = pn - hupT > 700;
    if (now - naviT > 66) {
      naviT = now;
      drawNavi(fr, f);
    }
  }

  function drawNavi(fr, f) {
    const c = $("ckNavi"),
      x = c.getContext("2d"),
      W = c.width,
      H = c.height;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, W, H);
    x.fillStyle = GROUND;
    x.fillRect(0, 0, W, H);
    if (!gCanvas || !builtVB || !camState || !f) return;
    const VB = builtVB,
      k = W / 560;
    x.save();
    x.beginPath();
    if (c.classList.contains("tablet")) x.rect(0, 0, W, H);
    else x.arc(W / 2, H / 2, W / 2 - 2, 0, 7);
    x.clip();
    x.translate(W / 2, H * 0.64);
    x.rotate(-Math.PI / 2 - camState.a);
    x.scale(k, k);
    x.translate(-camState.x, -camState.y);
    x.drawImage(gCanvas, VB.x, VB.y, VB.w, VB.h);
    fr.vehs.forEach((v, i) => {
      if (!v) return;
      const col = (infos[i] || {}).color || PENCIL;
      v.parts.forEach(p => {
        x.save();
        x.translate(p.cx, p.cy);
        x.rotate(p.ang);
        const w = (infos[i] || { W: 20 }).W;
        x.fillStyle = col;
        x.globalAlpha = i === cur ? 1 : 0.85;
        x.fillRect(-p.len / 2, -w / 2, p.len, w);
        x.globalAlpha = 1;
        x.lineWidth = 1.6 / k;
        x.strokeStyle = i === cur ? "#000" : PENCIL;
        x.strokeRect(-p.len / 2, -w / 2, p.len, w);
        x.restore();
      });
    });
    (fr.npcs || []).forEach((t, j) => {
      if (!t) return;
      const w = (A.npcInfo(j) || { W: 20 }).W;
      t.parts.forEach(p => {
        x.save();
        x.translate(p.cx, p.cy);
        x.rotate(p.ang);
        x.fillStyle = "#9c9c9c";
        x.fillRect(-p.len / 2, -w / 2, p.len, w);
        x.lineWidth = 1.6 / k;
        x.strokeStyle = PENCIL;
        x.strokeRect(-p.len / 2, -w / 2, p.len, w);
        x.restore();
      });
    });
    (fr.trains || []).forEach(t => {
      if (!t) return;
      t.parts.forEach(p => {
        x.save();
        x.translate(p.cx, p.cy);
        x.rotate(p.ang);
        x.fillStyle = RED;
        x.fillRect(-p.len / 2, -14, p.len, 28);
        x.restore();
      });
    });
    const gq = cur >= 0 ? A.goal(cur) : null;
    if (gq) {
      x.font = `${(28 / k) * 0.5}px sans-serif`;
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillText("🏁", gq.x, gq.y);
    }
    x.restore();
    x.lineWidth = 3;
    x.strokeStyle = PENCIL;
    x.beginPath();
    if (!c.classList.contains("tablet")) x.arc(W / 2, H / 2, W / 2 - 2, 0, 7);
    x.stroke();
    x.fillStyle = "#1f1f1f";
    x.font = `22px ${HAND}`;
    x.textAlign = "center";
    x.fillText("Navi", W / 2, 28);
  }

  const API = {
    setView(v, role) {
      locked = role === "player" && v !== "frei" ? gueltig(v) : null;
      applyView();
    },
    view: () => locked || view,
    onBuild() {
      builtKey = null;
      applyView();
      setTimeout(() => {
        if (A.ready()) rebuild();
      }, 0);
    },
    onUpdate() {
      try {
        sync();
      } catch (e) {
        console.warn("Cockpit", e);
      }
    }
  };
  applyView();
  if (document.fonts && document.fonts.ready)
    document.fonts.ready.then(() => {
      vCacheReset();
      if (A.ready()) rebuild();
    });
  function vCacheReset() {
    for (const k in vCache) delete vCache[k];
  }

  requestAnimationFrame(frameLoop);
  return API;
}
