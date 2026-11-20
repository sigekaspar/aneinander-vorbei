/* Spielart «Die Kachelwelt» (Version 2 und 4) auf dem neuen Zeichenstift.
   Erzeugt von tools/port-welt.py aus der bewährten Oberfläche; die Regeln kommen unverändert aus engine/welt.js. */
import * as E from "../engine/welt.js";
import { LEVELS, CUSTOM_TEMPLATE } from "../levels/welt.js";
import { teilenLevel, teilenKarte, empfangen } from "../teilen.js";
import { meine } from "../meine.js";
import { sammlung, autor } from "../sammlung.js";
import { zebra, person, rock, ship, openBridge, warnMark, DYN_NAME, speech } from "../draw/dyn.js";
import * as CHAT from "../chat.js";
import { drawStadt } from "../draw/stadt.js";
import { pop as BPOP, closePop as BPOPX } from "../baunet.js";
import { pen, vehicleTop, PCOL, ROAD as ROADC, tree as penTree, place as penPlace } from "../draw/pen.js";
import { shell, levelSelect, miniVehicle as uiMini, zoomKeep, MELDE } from "../ui.js";
import { createNet } from "../net.js";
import * as AU from "../engine/auftrag.js";
import { openCards } from "../levelcards.js";
import { LERN_WELT } from "../levels/lernpfad.js";
import { createCockpit } from "../cockpit.js";
import { attachWeltBau, drawPics, picLines } from "../weltbau.js";
import { DIRDE, NS, C, readColors, pcol, pvar, el, put, h, esc, STREET_INFO, kindOf, R, scallop, gardenFence, VCACHE, drawVehicle, miniVehicle, AUSEL_ALL, T, HT, axisOf, halfAt, bayAt, freeBands, waterCurve, water, signStop, signYield, signPrio, signSpeed, armPoint, limit2, TYPN, atPlace, setMenu, npcWaiting, WHY_DE, GAUGE, drawTrack, andreas, crossingGeo, closedSpan, crossClosed2, SLOTSEL, drawBerg, blockOn, ARTN, WARN, sightBlock, shuffle, SIDE_DE, FORMS, ROT, rotArms, formOf, PLACE_CHOICES, timeOpts, tileSvg, BSTEPS, inPoly, mRailArms, rnd, chance, NAMES, WHY, STATIONS, HALTS, naiveOk, CK_PL, CK_TR, CK_SG, s3 } from "./welt-hilfen.js";
import { baukasten as baukastenFn } from "./welt-baukasten.js";
import { makePlan, pruneTrees } from "./platzplan.js";
import { lookImage, lookOf, ortLookOf } from "../draw/look.js";
import { showPruefen } from "../pruefen-ui.js";
import { bahnSicht as bahnSichtFn } from "./welt-bahn.js";
import { auftraege as auftraegeFn } from "./welt-auftraege.js";
const {trainRun,trainDep,blauFelder,blauZone,solve,newNpc,npcSpawn,npcPlan,npcApply,npcPos,npcActive,TILE,STREETS,VT,DIR,OPP,RIGHTOF,parseWorld,bodyAt,newStates,allowed,simulate,applyMove,rightOfWay,armKind,sample,lane,fmtTime,ticksOf,posAt,tileAt,lanesAt,obstF,INSEL,ENG,trainS,trainsAt,closedCrossings,railArms,clearedMask,clearsBlock,BUSW,moveDir,touch,widthAt,edgeKind}=E;

const GETEILT={fn:null,def:false};
export function start(root,OPTS){
const AUF=!!(OPTS&&OPTS.auftrag);
const BAUEN=!!(OPTS&&OPTS.bauen);
const CLK=shell(root,AUF?"Aufträge":BAUEN?"Gemeinsam bauen":"Die Kachelwelt");
document.getElementById("mapwrap").innerHTML='<svg id="map" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Gezeichnete Kachelwelt"></svg>';
document.getElementById("msg").insertAdjacentHTML("afterend",'<div class="fahrplan box" id="fahrplan" hidden></div>'+(AUF?'<div class="auftraege box" id="auftraege"></div>':''));
document.getElementById("extra").innerHTML='<button id="trafficBtn" class="traffic" type="button">Verkehr: an</button>';
document.getElementById("mapbox").insertAdjacentHTML("beforebegin","");
const stub=document.createElement("div");stub.hidden=true;stub.innerHTML='<div id="menu" hidden></div><button id="menuBtn"></button><button id="menuClose"></button><button id="paper"></button><button id="gridBtn"></button><button id="kies"></button><form id="drawform"><input id="drawnames"></form><button id="drawclear"></button><button id="netrandom"></button><b id="clock"></b>';
root.appendChild(stub);
document.getElementById("bauslot").innerHTML="<details class=\"box bau\" id=\"ed\">\n      <summary class=\"hand\">Baukasten: Welt bauen</summary>\n      <div id=\"edlocked\"><p class=\"hintline\">Die eingebauten Welten bleiben, wie sie sind. Beginne eine neue, leere Welt oder kopiere diese.</p>\n        <div class=\"palette\"><button type=\"button\" onclick=\"document.getElementById('newLvl').click()\">+ Neue leere Welt</button><button type=\"button\" id=\"copyLvl\">Diese Welt als Vorlage kopieren</button></div></div>\n      <div id=\"edbox\" data-step=\"1\">\n        <div class=\"bausteps\" id=\"bSteps\" role=\"tablist\"></div>\n        <div class=\"bauhead\"><button type=\"button\" id=\"undoB\">↶ Rückgängig</button><button type=\"button\" id=\"redoB\">↷ Wiederholen</button><span class=\"sp\"></span><button type=\"button\" id=\"newLvl\">+ Neue leere Welt</button><button type=\"button\" id=\"randWorld\">⚄ Zufallswelt</button><button type=\"button\" id=\"delLvl\">Welt löschen</button></div>\n        <section data-st=\"1\">\n          <p class=\"hintline\">Stufe 1: Auf der Karte malen, wo Strassen sind und wo Landschaft. Eine Kachel antippen: Form, Strassenart und Besonderes einstellen. Die Form der Strassen entsteht von selbst.</p>\n          <div class=\"frow\"><span class=\"lab\">Grösse</span><span class=\"step\"><button type=\"button\" id=\"bColsM\" aria-label=\"schmaler\">−</button><b id=\"bCols\"></b><button type=\"button\" id=\"bColsP\" aria-label=\"breiter\">+</button></span> breit\n            <span class=\"step\"><button type=\"button\" id=\"bRowsM\" aria-label=\"weniger hoch\">−</button><b id=\"bRows\"></b><button type=\"button\" id=\"bRowsP\" aria-label=\"höher\">+</button></span> hoch</div>\n        </section>\n        <section data-st=\"2\"><p class=\"hintline\">Stufe 1: Auf der Karte eine Kachel antippen. Hier stellst du Form, Strassenart und Besonderes ein. Mit «Strassenart malen» färbst du viele Kacheln auf einmal.</p></section>\n        <section data-st=\"3\"><p class=\"hintline\">Stufe 2: Orte an die Strassen setzen (auf der Karte), dann Fahrzeuge dazunehmen und sagen, wer von wo nach wo fährt und bis wann. Fahrzeuge auf der Karte antippen zum Ändern, ziehen zum Verschieben.</p></section>\n        <section data-st=\"4\"><p class=\"hintline\">Stufe 3 (freiwillig): Kreuzung antippen für Vortritt und Stopp-Tafeln. Wer sie weglässt, fährt mit Rechtsvortritt und den Tafeln, die das Spiel selbst setzt. Unten: Züge, Sperrungen und die Geschichte.</p></section>\n        <div class=\"insp\" id=\"bInsp\" data-st=\"2 3 4\"></div>\n        <section data-st=\"3\">\n          <h3>Orte und Haltestellen</h3>\n          <div class=\"rows\" id=\"bPlaces\"></div>\n          <h3>Fahrzeuge</h3>\n          <div class=\"palette\" id=\"bVehPal\"></div>\n          <div class=\"vlist\" id=\"bVehs\"></div>\n          <div id=\"bJobsBox\" hidden><h3>Aufträge</h3><p class=\"meta\">Jeder Auftrag führt von einem Ort zu einem anderen. Pizza fährt der Töff, Fahrgäste das Taxi, Pakete der Lastwagen. Aufträge ab der Startzeit hat das Fahrzeug schon am Anfang.</p><div class=\"palette\"><button type=\"button\" id=\"addJob\">+ Auftrag</button> <label class=\"meta\">Feierabend <select id=\"bFeier\"></select></label></div><div class=\"vlist\" id=\"bJobs\"></div></div>\n          <h3>Linien (Bus, Tram)</h3>\n          <div class=\"palette\"><button type=\"button\" id=\"addLine\">+ Linie</button></div>\n          <div class=\"vlist\" id=\"bLines\"></div>\n        </section>\n        <section data-st=\"4\">\n          <div class=\"vlist\" id=\"bTimes\" hidden></div>\n          <h3>Züge</h3>\n          <p class=\"hintline\">Ein Zug braucht ein Gleis von Kartenrand zu Kartenrand (Stufe 1).</p>\n          <div class=\"palette\"><button type=\"button\" id=\"addTrain\">+ Zug</button></div>\n          <div class=\"vlist\" id=\"bTrains\"></div>\n          <h3>Geschichte</h3>\n          <div class=\"flevel\">\n            <div class=\"frow\"><label for=\"bName\">Name</label><input id=\"bName\"></div>\n            <div class=\"frow\"><label for=\"bStart\">Startzeit</label><select id=\"bStart\"></select></div>\n            <div class=\"frow wide\"><label for=\"bStory\">Geschichte</label><textarea id=\"bStory\" rows=\"3\"></textarea></div>\n            <div class=\"frow wide\"><label for=\"bOutro\">Wenn alle Pläne klappen</label><textarea id=\"bOutro\" rows=\"2\"></textarea></div>\n          </div>\n          <details style=\"margin-top:14px;padding:0;background:none\">\n            <summary style=\"font-size:18px\">Für Profis: als Text bearbeiten oder weitergeben</summary>\n            <textarea id=\"lvtext\" spellcheck=\"false\" aria-label=\"Welt als Text\"></textarea>\n            <div class=\"edrow\"><button id=\"edtry\">Text übernehmen</button><button id=\"edcopy\">Text kopieren</button><span id=\"edstate\" role=\"status\"></span></div>\n          </details>\n        </section>\n      </div>\n      <ul id=\"ederr\" hidden></ul>\n    </details>";
let curText="";MELDE.text=()=>curText;
let CKo=null,VIEWQ=null,BAU=null,gPics=null,MEINE=null,SAM=null;
const G={kind:AUF?"auftrag":"welt",
  vehicles:()=>Wd?Wd.vehicles:[],color:i=>pcol(Wd.vehicles[i].pi),sig:()=>lvl+"|"+curText+"|"+trafficOn,
  snapshot:()=>({name:Wd.name,lvl,text:curText,start:Wd.start,S,N:NST,lotse:Wd.lotse||null,tOn:trafficOn,plan,planLn,round,tries,finished,arrivedAt,warned,...(AUF&&JB?{au:auftraege.auNet()}:{})}),
  apply(m,o={}){if(!m)return;
    if(m.text!==curText||(m.tOn!==false)!==trafficOn){const P=parseWorld(m.text);if(P.errors.length)return;Wd=P;trafficOn=m.tOn!==false;if(!trafficOn)Wd.traffic=[];lvl=m.lvl;curText=m.text;
      $("lvname").textContent=Wd.name;$("story").textContent=Wd.story||"";$("story").hidden=!Wd.story;buildMap();buildCards();fitZoom();trafficUi();
      if($("lvsel"))$("lvsel").value=String(lvl);}
    const same=m.round===round&&plan&&plan.length===m.plan.length,keep=same?plan.slice():null,keepL=same?planLn.slice():null;
    bahnSicht.holdPos=bahnSicht.holdTr=holdOv=holdNpc=null;S=m.S;plan=m.plan.slice();planLn=(m.planLn||plan.map(()=>0)).slice();round=m.round;NST=m.N||newNpc(Wd);Wd.lotse=m.lotse||null;refreshNpc();tries=m.tries||0;finished=!!m.finished;arrivedAt=m.arrivedAt||Wd.vehicles.map(()=>null);warned=!!m.warned;history=[];
    if(keep&&o.keepMine)plan.forEach((_,i)=>{if(o.keepMine(i)){plan[i]=keep[i];planLn[i]=keepL[i];}});
    if(AUF&&m.au){auftraege.auNetApply(m.au);buildMap();buildCards();}
    if(!same)fx=[];update();},
  setPlanRemote(i,v,ln){if(!Wd.vehicles[i])return;const list=allowed(Wd,Wd.vehicles[i],S[i],warned).list;plan[i]=list.includes(v)?v:list.reduce((b,s)=>Math.abs(s-v)<Math.abs(b-v)?s:b,list[0]);planLn[i]=ln||0;update();},
  planOf:i=>({v:plan[i],ln:planLn[i]}),planNow:()=>({sp:plan.slice(),lp:planLn.slice()}),
  runMove(sp,lp,remote){if(anim||finished)return;if(remote){plan=sp.slice();planLn=(lp||sp.map(()=>0)).slice();}runMove(sp,lp);},
  busy:()=>!!anim,say:(t,k)=>say(t,k),update:()=>update(),loadDefault:()=>{loadLevel(0);GETEILT.def=true;if(GETEILT.fn)GETEILT.fn();},onView(v,r){VIEWQ=[v,r];if(CKo)CKo.setView(v,r);},
  trafficOn:()=>trafficOn,setTraffic(on){trafficOn=on;trafficUi();loadLevel(lvl);},
  hasZentrale:()=>AUF,take:(i,jid)=>auftraege.auTake(i,jid),
  hasDienst:()=>!!(Wd&&Wd.traffic&&Wd.traffic.length),setLotse(l){if(anim||finished)return;Wd.lotse=l;refreshNpc();update();},onDienst(){dienstUi();}};
const NET=createNet(G);
G.chat=(i,t)=>CHAT.sayFrom(i,t);
/* Wegwahl: an der nächsten Kreuzung einen anderen Weg nehmen */
const RTC={};
function routeAlts(i){const st=S[i],k=Wd.vehicles[i].route.goalS+"|"+st.s.toFixed(2)+"|"+round;if(RTC[i]&&RTC[i].k===k)return RTC[i].a;const a=E.routeAlternatives(Wd,Wd.vehicles[i],st);RTC[i]={k,a};return a;}
function switchRoute(i,want){const a=routeAlts(i),c=want?a.find(q=>q.d===want):a[0];if(!c)return null;const v=Wd.vehicles[i];E.useRoute(v,c.route);delete RTC[i];
  say(`${v.person} biegt an der Kreuzung ${E.kachelName(c.at.x,c.at.y)} ${DIRDE[c.d]} ab${c.extra>0?` (Umweg: ${c.extra} Felder)`:c.extra<0?` (${-c.extra} Felder kürzer)`:""}.`,"good");update();return c.d;}
G.route=(i,d)=>{switchRoute(i,d);};CHAT.onChange(()=>{if(!anim)update();});
const sendChat=(i,t)=>{CHAT.sayFrom(i,t);NET.chat(i,t);};
const canCtl=i=>NET.canCtl(i),netUpdate=()=>NET.update(),netPlan=i=>NET.plan(i),netReady=()=>NET.go(),netSend=m=>{if(m&&m.type==="warn")NET.warn();},netAfterAnim=()=>NET.afterAnim(),renderNetPanel=()=>{};
const netBoot=()=>NET.boot();
const svg=document.getElementById("map");
let rc=pen(svg);
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
readColors();
const $=id=>document.getElementById(id);
let customs=[];
/* Aufträge haben eine eigene Ablage für eigene Karten */
const CK_KEY=AUF?"av4-custom-auf":"av4-custom",TPL_W=AUF?CUSTOM_TEMPLATE.replace("Meine Welt","Meine Aufträge")+"\nfeierabend: 9:00":CUSTOM_TEMPLATE;
try{const s=JSON.parse(localStorage.getItem(CK_KEY)||"null");if(Array.isArray(s))customs=s.filter(t=>typeof t==="string"&&t.trim()!==CUSTOM_TEMPLATE.trim()&&t.trim()!==TPL_W.trim());}catch(e){}
const saveCustoms=()=>{if(SAM)SAM.changed();try{localStorage.setItem(CK_KEY,JSON.stringify(customs));}catch(e){try{say("Der Speicher dieses Browsers ist voll. Alte eigene Welten oder Zeichnungen löschen, oder die Welt als Text sichern.","bad");}catch(x){}}};
const LV=AUF?[AU.AUFTRAG_TEXT]:LERN_WELT.concat(LEVELS);
const NB=LV.length,getText=i=>i<NB?LV[i]:customs[i-NB],setText=(i,t)=>{if(i>=NB){customs[i-NB]=t;saveCustoms();if(BAU)BAU.onSetText(i,t);}},isCustom=i=>i>=NB;
let karo=false;
let showGrid=false;
let JB=null;
let replayT=null,replayFin=null,endMsg=null;
let lvl=0,Wd,S,plan,warned=false,round=0,tries=0,history=[],finished=false,anim=null,fx=[],zoom=1,sound=true,dirty=true,VB,drag=null,lastBoil=0,arrivedAt=[],planLn=[],holdOv=null;
let gPlan,gGhost,gVeh,gFx,gHit,gTop,gBlk,gFog,gNpc,gNpcG,hits=[];
let NST=[],NP={sp:[],why:[],T:0},holdNpc=null,trafficOn=!!OPTS.verkehr||AUF;
function refreshNpc(){NP=npcPlan(Wd,S,NST,round);Wd._npcT=NP.T;}
/* ---------- Ton ---------- */
let ac=null;
function audio(){if(!ac){try{ac=new (window.AudioContext||window.webkitAudioContext)();}catch(e){}}return ac;}
function tone(freqs,type,dur,vol){const a=audio();if(!a||!sound)return;const t=a.currentTime;
  freqs.forEach(f=>{const o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f[0],t+f[2]);if(f[1])o.frequency.linearRampToValueAtTime(f[1],t+f[2]+dur);
    g.gain.setValueAtTime(0,t+f[2]);g.gain.linearRampToValueAtTime(vol,t+f[2]+.02);g.gain.exponentialRampToValueAtTime(.001,t+f[2]+dur);o.connect(g).connect(a.destination);o.start(t+f[2]);o.stop(t+f[2]+dur+.05);});}
const honk=()=>tone([[392,0,0],[494,0,0],[392,0,.28],[494,0,.28]],"square",.22,.05);
const ding=()=>tone([[880,0,0],[1320,0,.12]],"sine",.35,.12);
const brum=()=>tone([[90,140,0]],"sawtooth",.35,.025);
/* Töne: geschafft, Beinahe-Unfall, Frist knapp */
const fanfare=()=>tone([[523,0,0],[659,0,.13],[784,0,.26],[1047,0,.42]],"triangle",.34,.1);
const uff=()=>tone([[900,380,0],[760,320,.16]],"sine",.22,.07);
const tick=()=>tone([[1050,0,0],[780,0,.22],[1050,0,.44]],"square",.07,.035);
const knappW=new Set();
/* Beinahe-Unfall: Zwei Fahrzeuge aus verschiedenen Richtungen kommen sich während der Fahrt sehr nahe */
/* Ausfahrt aus dem Parkplatz: im ersten Teil der Runde vom Feld auf die Strasse, dann weiter auf dem Weg */
/* Anschrift auf der Karte, damit man sieht, wer wer ist. Art: "schild" (Name auf dem Dach), "fahne" (Fähnchen darüber), "punkt" (Anfangsbuchstabe), "aus" */
let gLab=null;
function vehLabel(v,B,dx){let art="schild";try{art=window.__fzlab||localStorage.getItem("av-fz-label")||"fahne";}catch(e){}if(art==="aus")return;
  if(!gLab||!gLab.isConnected){gLab=el("g",{class:"vlab","pointer-events":"none"},gFx.parentNode);}
  if(gLab.nextSibling!==gFx)gFx.parentNode.insertBefore(gLab,gFx);
  const c=pcol(v.pi),name=String(v.person||"").trim()||"?";
  if(art==="punkt"){const g=el("g",{transform:`translate(${(B.cx+(dx||0)).toFixed(1)},${B.cy.toFixed(1)})`},gLab);el("circle",{r:6.6,fill:c,stroke:C.paper,"stroke-width":1.6},g);
    el("text",{y:3.4,"text-anchor":"middle","font-size":9.5,"font-weight":700,fill:"#fff",class:"hand"},g).textContent=name[0].toUpperCase();return;}
  if(art==="fahne"){/* über dem Fahrzeug; fährt es nach oben, darunter (dort steht vorne «zieh mich» bzw. das Tempo) */
    const up=B.ay<-.6,off=Math.max(v.W,14)/2+(up?Math.max(0,v.L/2-v.W/2):0)+15,x=B.cx+(dx||0),y=up?B.cy+off:B.cy-off,fs=10,w=name.length*fs*.5+10;const g=el("g",{},gLab);
    el("line",{x1:x,y1:up?y-6:y+6,x2:x,y2:up?B.cy+2:B.cy-2,stroke:c,"stroke-width":1.3},g);
    el("rect",{x:x-w/2,y:y-7,width:w,height:13,rx:6.5,fill:C.paper,stroke:c,"stroke-width":1.4},g);
    el("text",{x,y:y+3.3,"text-anchor":"middle","font-size":fs,fill:c,class:"hand"},g).textContent=name;return;}
  let a=Math.atan2(B.ay,B.ax)*180/Math.PI;if(a>90)a-=180;if(a<-90)a+=180;
  const fs=Math.max(6,Math.min(9,(v.L-8)/(name.length*.5+.6))),w=name.length*fs*.5+6,h=fs+3;
  const g=el("g",{transform:`translate(${(B.cx+(dx||0)).toFixed(1)},${B.cy.toFixed(1)}) rotate(${a.toFixed(1)})`},gLab);
  el("rect",{x:-w/2,y:-h/2,width:w,height:h,rx:2.5,fill:"#fffdf6",stroke:c,"stroke-width":1.1,opacity:.95},g);
  el("text",{y:fs*.36,"text-anchor":"middle","font-size":fs.toFixed(1),fill:"#222",class:"hand"},g).textContent=name;}
function lotLeave(i,si){if(!(S[i]&&S[i].lot&&anim&&anim.sp&&anim.sp[i]>0))return null;const sp=anim.sp[i],f=Math.max(0,Math.min(1,(si-S[i].s)/sp));return{f,s:S[i].s+sp*Math.max(0,(f-.4)/.6)};}
function lotPose(i,f){const v=Wd.vehicles[i],q=bahnSicht.parkSlot(i);if(!q)return null;const t=Wd.tiles[v.lotTile];if(!t)return null;const mx=t.x*T+HT,my=t.y*T+HT,
    a0=q.ang===0?(q.cx<mx?0:Math.PI):(q.cy<my?Math.PI/2:-Math.PI/2),B0=bodyAt(v,S[i].s,0),a1=Math.atan2(B0.ay,B0.ax);
  let da=a1-a0;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;const g=Math.min(1,f/.4),e=g*g*(3-2*g);
  return{x:q.cx+(B0.cx-q.cx)*e,y:q.cy+(B0.cy-q.cy)*e,a:a0+da*e};}
function nearMiss(before,sp,lp,res){const V=Wd.vehicles,mv=V.map((v,i)=>sp[i]!==0&&!before[i].gone&&!before[i].lot);if(mv.filter(Boolean).length<2)return null;
  const pts=B=>(B.polys||[B.poly]).flat();let best=null;
  for(let q=1;q<=8;q++){const t=q/8*res.t,fp=posAt(Wd,before,sp,t,round),fo=lanesAt(Wd,before,sp,t,round,lp,res.lt),Bs=V.map((v,i)=>mv[i]?bodyAt(v,fp[i],fo[i]):null);
    for(let i=0;i<V.length;i++)for(let j=i+1;j<V.length;j++){const A=Bs[i],B=Bs[j];if(!A||!B||Math.abs(A.ax*B.ax+A.ay*B.ay)>.6)continue;
      let g=1e9;const pa=pts(A),pb=pts(B);for(const a of pa)for(const b of pb){const d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(d<g)g=d;}
      if(g<9&&(!best||g<best.g))best={g,x:(A.cx+B.cx)/2,y:(A.cy+B.cy)/2,i,j};}}
  return best;}


/* ---------- Zeichnen: Hilfen ---------- */
let seedN=1;const sd=()=>seedN++;
const P=x=>({stroke:C.pencil,strokeWidth:1,roughness:.3,bowing:.35,seed:sd(),...x});
const PF=x=>P({fill:C.light,fillStyle:"hachure",hachureGap:2.4,fillWeight:1.2,...x});
function win(g,x,y,w,hh){R(rc.rectangle(x,y,w,hh,P()),g);R(rc.line(x+w/2,y,x+w/2,y+hh,P({strokeWidth:.4})),g);R(rc.line(x,y+hh/2,x+w,y+hh/2,P({strokeWidth:.4})),g);}
function fence(g,x0,x1,y){R(rc.line(x0,y-4,x1,y-4,P({strokeWidth:.4})),g);for(let x=x0;x<=x1;x+=5)R(rc.line(x,y,x,y-6,P({strokeWidth:.4})),g);}
/* Orte von oben gesehen. Box 100 x 60 ab (x,y). up=true: Strasse liegt oberhalb der Box */
function hipRoof(g,x,y,w,hh,face){R(rc.rectangle(x,y,w,hh,P({fill:C.paper,fillStyle:"solid"})),g);
  const m=hh/2,a=[x+m,y+m],b=[x+w-m,y+m];R(rc.line(a[0],a[1],b[0],b[1],P()),g);
  [[x,y,a],[x,y+hh,a],[x+w,y,b],[x+w,y+hh,b]].forEach(([px,py,q])=>R(rc.line(px,py,q[0],q[1],P({strokeWidth:.45})),g));
  const pts=face==="down"?[[x,y+hh],[a[0],a[1]],[b[0],b[1]],[x+w,y+hh]]:[[x,y],[a[0],a[1]],[b[0],b[1]],[x+w,y]];
  R(rc.polygon(pts,PF({stroke:"none",hachureAngle:0,hachureGap:2.2})),g);}
function pathTo(g,cx,from,to){R(rc.line(cx-4,from,cx-4,to,P({strokeWidth:.45})),g);R(rc.line(cx+4,from,cx+4,to,P({strokeWidth:.45})),g);
  for(let yy=Math.min(from,to)+4;yy<Math.max(from,to);yy+=5)R(rc.line(cx-4,yy,cx+4,yy,P({strokeWidth:.3})),g);}
function drawPlace(g,kind,x,y,up){penPlace(g,kind,x,y,up);}
function tree(g,x,cy,kind,s){penTree(g,x,cy,s||1,kind===1?1:0);}
/* ---------- Fahrzeuge ---------- */

/* ---------- Mini-Fahrzeug ---------- */
/* ---------- Welt laden ---------- */
/* Aufträge: Auswahl der Fahrzeuge und Aufträge (bleibt im Browser gespeichert) */
let auSel=AUSEL_ALL;try{const q=JSON.parse(localStorage.getItem("av-auftrag-wahl")||"null");if(q&&Array.isArray(q.typen)&&q.typen.length)auSel=q;}catch(e){}
const levelText=i=>AUF?AU.filterText(getText(i),auSel):getText(i);
function loadLevel(i,keep){
  if(MEINE&&!keep&&i!==lvl)MEINE.autosave();
  const P=parseWorld(levelText(i));showErrors(P.errors);
  lvl=i;curText=getText(i);if(!keep)$("lvtext").value=getText(i);
  if($("lvsel"))$("lvsel").value=String(i);
  baukasten.syncBuilder(P,keep);
  if(P.errors.length){say("In dieser Welt passt noch etwas nicht. Im Bau-Modus (✎ Bauen) steht, was.","bad");return false;}
  if(replayT){clearTimeout(replayT);replayT=null;}replayFin=null;endMsg=null;
  bahnSicht.holdPos=bahnSicht.holdTr=holdOv=holdNpc=null;knappW.clear();Wd=P;if(!trafficOn)Wd.traffic=[];S=newStates(Wd);NST=npcSpawn(Wd,S,newNpc(Wd),Wd.start);refreshNpc();plan=Wd.vehicles.map(()=>0);planLn=Wd.vehicles.map(()=>0);warned=false;round=0;tries=0;history=[];finished=false;anim=null;fx=[];arrivedAt=Wd.vehicles.map(()=>null);
  if(AUF){JB=AU.newJobs(Wd,auftraege.auUntil(),auSel);AU.prepare(Wd,JB);S=S.map((q,k)=>Wd.vehicles[k].job==null?{...q,arrived:true}:q);}
  $("lvname").textContent=Wd.name;$("story").textContent=Wd.story||"";$("story").hidden=!Wd.story;
  buildMap();buildCards();if(typeof drawDrivers==="function")drawDrivers();if(keep)setZoom(zoom);else fitZoom();
  say("");
  update();if(MEINE&&!keep&&!AUF)MEINE.offer();return true;}

/* ---------- Kacheln zeichnen ---------- */
let hash=(x,y,k)=>{let h=(x*73856093)^(y*19349663)^(k*83492791);h=(h^(h>>>13))*1274126177;return((h^(h>>>16))>>>0)/4294967296;};
function drawRoad(gF,gL,t){
  const x0=t.x*T,y0=t.y*T,k=STREETS[t.kind],h=k.w/2,ax=axisOf(t),L=[],F=[];
  const pts=a=>a.map(p=>p.map(n=>n.toFixed(1)).join(",")).join(" ");
  if(ax){const A=[],B=[],busF=u=>{if(!t.bus)return 0;const nb=t.busNb||{},a0=ax==="EW"?"W":"N",a1=ax==="EW"?"E":"S";return (t.velo?14:BUSW)*Math.min(nb[a0]?1:Math.max(0,Math.min(1,(u-10)/30)),nb[a1]?1:Math.max(0,Math.min(1,(T-10-u)/30)));};
    for(let u=0;u<=T;u+=5){const hw=halfAt(t,u)+(t.insel?INSEL/2*obstF(u):0),bay=(t.bay?bayAt(u):0),bs=busF(u);
      if(ax==="EW"){A.push([x0+u,y0+HT-hw-(t.bay==="N"?bay:0)-(t.bus==="N"?bs:0)]);B.push([x0+u,y0+HT+hw+(t.bay==="S"?bay:0)+(t.bus==="S"?bs:0)]);}
      else{A.push([x0+HT-hw-(t.bay==="W"?bay:0)-(t.bus==="W"?bs:0),y0+u]);B.push([x0+HT+hw+(t.bay==="E"?bay:0)+(t.bus==="E"?bs:0),y0+u]);}}
    el("polygon",{points:pts(A.concat(B.slice().reverse())),fill:ROADC,class:"road","data-t":t.x+","+t.y},gF);
    [A,B].forEach(P=>el("polyline",{points:pts(P),fill:"none",stroke:C.pencil,"stroke-width":2},gL));
    if(t.kind==="kiesweg"){for(let q=0;q<46;q++){const u=hash(t.x,t.y,q)*T,o=(hash(t.y,q,t.x)-.5)*2*(h-2);el("circle",{cx:ax==="EW"?x0+u:x0+HT+o,cy:ax==="EW"?y0+HT+o:y0+u,r:.7,fill:C.muted,opacity:.55},gL);}}
    if(t.insel){const P2=(u,o)=>ax==="EW"?[x0+u,y0+HT+o]:[x0+HT+o,y0+u],pts=[P2(38,0),P2(55,-6),P2(95,-6),P2(112,0),P2(95,6),P2(55,6)];
      el("polygon",{points:pts.map(p=>p.map(n=>n.toFixed(1)).join(",")).join(" "),fill:C.lawn,stroke:C.pencil,"stroke-width":2},gL);
      [50,100].forEach((u,k)=>{const p=P2(u,0);el("circle",{cx:p[0],cy:p[1],r:3.4,fill:"#2f6fc0",stroke:"#fff","stroke-width":.6},gL);
        el("path",{d:`M${p[0]-1.6} ${p[1]-1.6} L${p[0]+1.4} ${p[1]+1.4} M${p[0]+1.4} ${p[1]-.4} L${p[0]+1.4} ${p[1]+1.4} L${p[0]-.4} ${p[1]+1.4}`,stroke:"#fff","stroke-width":.7,fill:"none"},gL);});}
    if(t.eng){const sd=t.eng,sg=(sd==="S"||sd==="E")?1:-1,pts=[];for(let u=30;u<=120;u+=5){const f=obstF(u),o=sg*(h-ENG*f);pts.push(ax==="EW"?[x0+u,y0+HT+o]:[x0+HT+o,y0+u]);}
      const edge=sg*h;pts.push(ax==="EW"?[x0+120,y0+HT+edge]:[x0+HT+edge,y0+120]);pts.push(ax==="EW"?[x0+30,y0+HT+edge]:[x0+HT+edge,y0+30]);
      el("polygon",{points:pts.map(p=>p.map(n=>n.toFixed(1)).join(",")).join(" "),fill:C.lawn,stroke:C.pencil,"stroke-width":2},gL);
      const c=ax==="EW"?[x0+75,y0+HT+sg*(h-10)]:[x0+HT+sg*(h-10),y0+75];el("rect",{x:c[0]-9,y:c[1]-6,width:18,height:12,rx:2,fill:"#c99a6b",stroke:C.pencil,"stroke-width":.6},gL);
      el("circle",{cx:c[0],cy:c[1],r:4.5,fill:C.lawn,stroke:C.pencil,"stroke-width":.5},gL);}
    if(k.c&&!t.to&&!t.insel){if(ax==="EW")el("line",{x1:x0+4,y1:y0+HT,x2:x0+T-4,y2:y0+HT,stroke:C.pencil,"stroke-width":1.3,"stroke-dasharray":"18 14"},gL);
      else el("line",{x1:x0+HT,y1:y0+4,x2:x0+HT,y2:y0+T-4,stroke:C.pencil,"stroke-width":1.3,"stroke-dasharray":"18 14"},gL);}
    if(t.bus){const sg=(t.bus==="S"||t.bus==="E")?1:-1,pts=[];for(let u=0;u<=T;u+=5){const f=busF(u);if(f<=.5)continue;pts.push(ax==="EW"?[x0+u,y0+HT+sg*h]:[x0+HT+sg*h,y0+u]);}
      if(pts.length>1)el("polyline",{points:pts.map(p=>p.map(n=>n.toFixed(1)).join(",")).join(" "),fill:"none",stroke:C.pencil,"stroke-width":1.6},gL);
      const bw=t.velo?14:BUSW,c=ax==="EW"?[x0+HT,y0+HT+sg*(h+bw/2)+(t.velo?2.5:3)]:[x0+HT+sg*(h+bw/2),y0+HT];el("text",{x:c[0],y:c[1],"text-anchor":"middle",class:"hand","font-size":t.velo?7.5:11,fill:t.velo?"#2c8549":C.ink,opacity:t.velo?.9:.55,"font-weight":700,transform:ax==="NS"?`rotate(-90 ${c[0]} ${c[1]})`:""},gL).textContent=t.velo?"VELO":"BUS";
      if(t.velo)[30,T-30].forEach(u=>{const q=ax==="EW"?[x0+u,y0+HT+sg*(h+bw/2)]:[x0+HT+sg*(h+bw/2),y0+u];el("circle",{cx:q[0]-2.2,cy:q[1],r:1.8,fill:"none",stroke:"#2c8549","stroke-width":.6},gL);el("circle",{cx:q[0]+2.2,cy:q[1],r:1.8,fill:"none",stroke:"#2c8549","stroke-width":.6},gL);});}
    if(t.bay){const s=t.bay,c=ax==="EW"?[x0+HT,y0+HT+(s==="S"?h+16:-h-12)]:[x0+HT+(s==="E"?h+15:-h-15),y0+HT];
      el("text",{x:c[0],y:c[1],"text-anchor":"middle",class:"hand","font-size":8,fill:C.muted,transform:ax==="NS"?`rotate(-90 ${c[0]} ${c[1]})`:""},gL).textContent="Ausweichstelle";}
    if(k.bridge){[[-1],[1]].forEach(([sg])=>{const off=sg*(h+3);
      if(ax==="EW"){el("rect",{x:x0+2,y:y0+HT+off-(sg<0?3:0),width:T-4,height:3,fill:C.paper,stroke:C.pencil,"stroke-width":.6},gL);for(let u=2;u<=T-2;u+=10)el("rect",{x:x0+u-1,y:y0+HT+off-(sg<0?4:1),width:2,height:5,fill:C.pencil},gL);}
      else{el("rect",{x:x0+HT+off-(sg<0?3:0),y:y0+2,width:3,height:T-4,fill:C.paper,stroke:C.pencil,"stroke-width":.6},gL);for(let u=2;u<=T-2;u+=10)el("rect",{x:x0+HT+off-(sg<0?4:1),y:y0+u-1,width:5,height:2,fill:C.pencil},gL);}});}
    return;}
  if(t.arms.length===2){// Kurve
    const [a,b]=t.arms,cx=x0+((a==="E"||b==="E")?T:0),cy=y0+((a==="S"||b==="S")?T:0),r1=HT-h,r2=HT+h;
    const ang=d=>{const m=[x0+HT+DIR[d][0]*HT,y0+HT+DIR[d][1]*HT];return Math.atan2(m[1]-cy,m[0]-cx);};
    let a0=ang(a),a1=ang(b);let da=a1-a0;if(da>Math.PI)da-=2*Math.PI;if(da<-Math.PI)da+=2*Math.PI;const sw=da>0?1:0;
    const P=(r,an)=>[cx+Math.cos(an)*r,cy+Math.sin(an)*r].map(n=>n.toFixed(1)).join(" ");
    el("path",{d:`M${P(r2,a0)} A${r2} ${r2} 0 0 ${sw} ${P(r2,a0+da)} L${P(r1,a0+da)} A${r1} ${r1} 0 0 ${1-sw} ${P(r1,a0)} Z`,fill:ROADC,class:"road","data-t":t.x+","+t.y},gF);
    el("path",{d:`M${P(r2,a0)} A${r2} ${r2} 0 0 ${sw} ${P(r2,a0+da)}`,fill:"none",stroke:C.pencil,"stroke-width":2},gL);
    el("path",{d:`M${P(r1,a0)} A${r1} ${r1} 0 0 ${sw} ${P(r1,a0+da)}`,fill:"none",stroke:C.pencil,"stroke-width":2},gL);
    if(k.c)el("path",{d:`M${P(HT,a0)} A${HT} ${HT} 0 0 ${sw} ${P(HT,a0+da)}`,fill:"none",stroke:C.pencil,"stroke-width":1.3,"stroke-dasharray":"18 14"},gL);
    return;}
  // Kreuzung, Einmündung, Sackgasse: jeder Arm mit eigener Breite (quer=…), Mitte als Rechteck in vier Vierteln
  const ah=d=>STREETS[armKind(t,d)].w/2,hx=Math.max(...["N","S"].filter(d=>t.arms.includes(d)).map(ah),0)||h,hy=Math.max(...["W","E"].filter(d=>t.arms.includes(d)).map(ah),0)||h;
  el("rect",{x:x0+HT-hx,y:y0+HT-hy,width:2*hx,height:2*hy,fill:ROADC,class:"road","data-t":t.x+","+t.y},gF);
  const line=(a,b,c,d)=>el("line",{x1:a,y1:b,x2:c,y2:d,stroke:C.pencil,"stroke-width":.7,"stroke-linecap":"round"},gL);
  ["N","E","S","W"].forEach(d=>{const has=t.arms.includes(d),a=has?ah(d):0,ns=d==="N"||d==="S",sg=(d==="S"||d==="E")?1:-1;
    if(ns){const yb=y0+HT+sg*hy,ye=d==="N"?y0:y0+T;
      if(has){el("rect",{x:x0+HT-a,y:Math.min(yb,ye),width:2*a,height:HT-hy,fill:ROADC,class:"road","data-t":t.x+","+t.y},gF);line(x0+HT-a,yb,x0+HT-a,ye);line(x0+HT+a,yb,x0+HT+a,ye);
        if(a<hx){line(x0+HT-hx,yb,x0+HT-a,yb);line(x0+HT+a,yb,x0+HT+hx,yb);}}
      else line(x0+HT-hx,yb,x0+HT+hx,yb);}
    else{const xb=x0+HT+sg*hx,xe=d==="W"?x0:x0+T;
      if(has){el("rect",{x:Math.min(xb,xe),y:y0+HT-a,width:HT-hx,height:2*a,fill:ROADC,class:"road","data-t":t.x+","+t.y},gF);line(xb,y0+HT-a,xe,y0+HT-a);line(xb,y0+HT+a,xe,y0+HT+a);
        if(a<hy){line(xb,y0+HT-hy,xb,y0+HT-a);line(xb,y0+HT+a,xb,y0+HT+hy);}}
      else line(xb,y0+HT-hy,xb,y0+HT+hy);}
    if(has&&STREETS[armKind(t,d)].c){const m=[x0+HT+DIR[d][0]*HT,y0+HT+DIR[d][1]*HT],off=ns?hy:hx,e=[x0+HT+DIR[d][0]*(off+2),y0+HT+DIR[d][1]*(off+2)];el("line",{x1:m[0],y1:m[1],x2:e[0],y2:e[1],stroke:C.pencil,"stroke-width":1.3,"stroke-dasharray":"18 14"},gL);}
  });
  if(t.arms.length>=3){const q={stroke:C.muted,"stroke-width":.6,"stroke-dasharray":"3 3",opacity:.7};
    el("line",{x1:x0+HT-hx,y1:y0+HT,x2:x0+HT+hx,y2:y0+HT,...q},gL);el("line",{x1:x0+HT,y1:y0+HT-hy,x2:x0+HT,y2:y0+HT+hy,...q},gL);}
  if(t.arms.length===1){/* Sackgasse mit Wendeplatz: runder Platz, Insel in der Mitte, offen zum Arm */
    const d=t.arms[0],cx=x0+HT,cy=y0+HT,Ro=Math.min(HT-4,38+h),Ri=Math.max(6,38-h),aa=Math.atan2(DIR[d][1],DIR[d][0]),dl=Math.asin(Math.min(.99,h/Ro));
    el("circle",{cx,cy,r:Ro,fill:ROADC,class:"road","data-t":t.x+","+t.y},gF);
    el("circle",{cx,cy,r:Ro-1,fill:ROADC},gL);
    const P=an=>[cx+Math.cos(an)*Ro,cy+Math.sin(an)*Ro].map(n=>n.toFixed(1)).join(" ");
    el("path",{d:`M${P(aa+dl)} A${Ro} ${Ro} 0 1 1 ${P(aa-dl)}`,fill:"none",stroke:C.pencil,"stroke-width":2},gL);
    const m1=[cx+Math.cos(aa)*Ro*Math.cos(dl)-Math.sin(aa)*h,cy+Math.sin(aa)*Ro*Math.cos(dl)+Math.cos(aa)*h],m2=[cx+Math.cos(aa)*Ro*Math.cos(dl)+Math.sin(aa)*h,cy+Math.sin(aa)*Ro*Math.cos(dl)-Math.cos(aa)*h];
    [m1,m2].forEach(q=>el("line",{x1:q[0],y1:q[1],x2:q[0]+DIR[d][0]*(HT-Ro*Math.cos(dl)),y2:q[1]+DIR[d][1]*(HT-Ro*Math.cos(dl)),stroke:C.pencil,"stroke-width":2},gL));
    el("circle",{cx,cy,r:Ri,fill:C.lawn,stroke:C.pencil,"stroke-width":2},gL);tree(gL,cx,cy,1,.55);
    el("text",{x:cx-DIR[d][0]*(Ri+(Ro-Ri)/2),y:cy-DIR[d][1]*(Ri+(Ro-Ri)/2)+3,"text-anchor":"middle",class:"hand","font-size":8,fill:C.muted},gL).textContent="Wendeplatz";}
}
/* Wasser in der Kurve: Viertelkreis um die Ecke zwischen den zwei Seiten (z.B. «NE») */
let gLot=null;
let placedBands=new Set(),usedTiles=new Set(),ortRects=[],LAST_PRUNED=0,PLAN_R=null;
const inOrt=(x,y)=>ortRects.some(b=>x>b[0]-12&&x<b[0]+b[2]+12&&y>b[1]-12&&y<b[1]+b[3]+12);
function buildMap(){VCACHE.clear();
  readColors();seedN=1;placedBands=new Set();usedTiles=new Set();ortRects=[];
  VB={x:-12,y:-12,w:Wd.cols*T+24,h:Wd.rows*T+24};
  svg.setAttribute("viewBox",`${VB.x} ${VB.y} ${VB.w} ${VB.h}`);svg.innerHTML="";
  const defs=el("defs",{},svg),pat=el("pattern",{id:"karo",width:5,height:5,patternUnits:"userSpaceOnUse"},defs);
  el("path",{d:"M5 0H0V5",fill:"none",stroke:C.grid,"stroke-width":.3},pat);
  el("rect",{x:VB.x,y:VB.y,width:VB.w,height:VB.h,fill:C.paper},svg);
  el("rect",{x:VB.x,y:VB.y,width:VB.w,height:VB.h,fill:"url(#karo)",opacity:karo?1:0},svg);
  const gW=el("g",{},svg),gD=el("g",{},svg),gF=el("g",{},svg),gL=el("g",{},svg);gLot=el("g",{},svg);const gS=el("g",{},svg),gP=el("g",{},svg);
  if(showGrid){for(let x=0;x<=Wd.cols;x++)el("line",{x1:x*T,y1:0,x2:x*T,y2:Wd.rows*T,stroke:C.grid2,"stroke-width":.6,"stroke-dasharray":"2 3"},gW);
    for(let y=0;y<=Wd.rows;y++)el("line",{x1:0,y1:y*T,x2:Wd.cols*T,y2:y*T,stroke:C.grid2,"stroke-width":.6,"stroke-dasharray":"2 3"},gW);}
  const all=Object.values(Wd.tiles);
  all.forEach(t=>{if(t.type==="wasser")water(gW,t.x*T,t.y*T,t.axis,80);
    if(t.type==="strasse"&&STREETS[t.kind].bridge){const ax=axisOf(t);water(gW,t.x*T,t.y*T,ax==="EW"?"NS":"EW",80);}
    if(t.type==="gleis"&&t.bridge)water(gW,t.x*T,t.y*T,t.arms.includes("N")?"EW":"NS",80);});
  all.forEach(t=>{if(t.type==="strasse")drawRoad(gF,gL,t);});
  /* Übergang zwischen verschieden breiten Strassen: die breitere läuft auf den letzten 30 mm schräg auf die schmalere zu */
  all.forEach(t=>{if(t.type!=="strasse")return;t.arms.forEach(d=>{const n=tileAt(Wd,t.x+DIR[d][0],t.y+DIR[d][1]);if(!n||n.type!=="strasse"||!n.arms.includes(OPP[d]))return;
    const k1=E.armKind(t,d),k2=E.armKind(n,OPP[d]);if(!k1||!k2||STREETS[k1].bridge||STREETS[k2].bridge)return;const h1=STREETS[k1].w/2,h2=STREETS[k2].w/2;if(h1-h2<1)return;
    const cx=t.x*T+HT,cy=t.y*T+HT,dx=DIR[d][0],dy=DIR[d][1],px=-dy,py=dx,P=(u,v)=>[cx+dx*u+px*v,cy+dy*u+py*v],L=Math.min(32,Math.max(14,(h1-h2)*2.2));
    [-1,1].forEach(sd=>{const a=P(HT-L,sd*h1),b=P(HT,sd*h2),c=P(HT,sd*(h1+1.5)),a2=P(HT-L,sd*(h1+1.5));
      el("polygon",{points:[a2,a,b,c].map(q=>q.map(z=>z.toFixed(1)).join(",")).join(" "),fill:C.paper},gLot);
      el("line",{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:C.pencil,"stroke-width":1.6,"stroke-linecap":"round"},gLot);});});});
  bahnSicht.drawRailStatic(gF,gL,gS);
  gF.querySelectorAll(".road").forEach(r=>r.addEventListener("click",e=>{const t=tileAt(Wd,...r.dataset.t.split(",").map(Number));if(!t)return;
    say(STREET_INFO[t.kind]+(t.arms.length>=3?(t.regel==="frei"?" Diese Kreuzung hat keine feste Regel: absprechen.":" Hier gilt: "+(Object.keys(t.signs).length?"Tafeln beachten, sonst Rechtsvortritt.":"Rechtsvortritt.")):""));}));
  // Orte und Haltestellen
  Object.values(Wd.places).forEach(p=>{const t=tileAt(Wd,p.x,p.y);if(!t||t.type!=="strasse")return;
    if(p.kind==="ort"){const nx0=p.x+DIR[p.side][0],ny0=p.y+DIR[p.side][1],pp=Wd.tiles[nx0+","+ny0];
      if(pp&&pp.type==="parkplatz"){const X=nx0*T+HT,Y=ny0*T+HT-HT+16;el("text",{x:X,y:Y+(p.side==="N"?T-30:0),"text-anchor":"middle",class:"hand","font-size":12,fill:C.ink,stroke:C.paper,"stroke-width":3,"paint-order":"stroke"},gP).textContent=p.name;return;}
      /* Orte am Strassenrand, klein wie die Häuser der Stadtkachel. Mehrere an derselben Stelle stehen nebeneinander. */
      const grp=Object.values(Wd.places).filter(q=>q.kind==="ort"&&!q.auto&&q.x===p.x&&q.y===p.y&&q.side===p.side),gi=grp.indexOf(p),gn=grp.length;
      /* Der Ort gehört zur Strassenkachel: im Streifen zwischen Strassenrand und Kachelrand */
      let b=freeBands(t)[p.side];if(!b&&!t.arms.includes(p.side)){const h=STREETS[t.kind].w/2,x0=t.x*T,y0=t.y*T,D=HT-h-8-(t.bay===p.side?30:0)-(t.bus===p.side?(t.velo?14:32):0);if(D>=14)b={N:[x0+6,y0+4,T-12,D],S:[x0+6,y0+T-4-D,T-12,D],W:[x0+4,y0+6,D,T-12],E:[x0+T-4-D,y0+6,D,T-12]}[p.side];}
      if(b){placedBands.add(p.x+","+p.y+","+p.side);ortRects.push(b);}
      if(!b){/* kein Platz: Fähnchen ganz am Kachelrand (hinter Busspur oder Ausweichstelle), mehrere nebeneinander */const lsc=p.side==="N"||p.side==="S",off=(gi-(gn-1)/2)*(lsc?46:22);
        const cx0=p.x*T+HT+DIR[p.side][0]*(HT-5)+(lsc?off:0),cy0=p.y*T+HT+DIR[p.side][1]*(HT-5)+(lsc?0:off);
        el("circle",{cx:cx0,cy:cy0,r:5,fill:"#e8414f",stroke:C.ink,"stroke-width":1.2},gP);el("text",{x:cx0+8,y:cy0+4,class:"hand","font-size":10,fill:C.ink,stroke:C.paper,"stroke-width":2.8,"paint-order":"stroke"},gP).textContent=p.name;return;}
      const landscape=p.side==="N"||p.side==="S";if(gn>1){if(landscape){const w=b[2]/gn;b=[b[0]+gi*w,b[1],w,b[3]];}else{const h=b[3]/gn;b=[b[0],b[1]+gi*h,b[2],h];}}
      const g=el("g",{},gP),bw=landscape?b[2]:b[3],bh=landscape?b[3]:b[2],k=Math.min(.62,bw/100,(bh-12)/60)*.95;
      const cx=b[0]+b[2]/2,cy=b[1]+b[3]/2,rot={S:0,N:0,E:-90,W:90}[p.side],near=({N:1,S:-1,E:-1,W:1})[p.side]*(bh/2-30*k-2);
      const hx=landscape?cx:cx+near,hy=landscape?cy+near:cy;
      const inner=el("g",{transform:`translate(${hx},${hy}) rotate(${rot}) scale(${k}) translate(-50,-30)`},g);{const OL=ortLookOf(Wd,p.name);if(OL){lookImage(inner,OL,50,30,64,0);CK_PL.push({g:inner,kind:"bild",url:OL,x:0,y:0,up:p.side!=="N"});}else drawPlace(inner,kindOf(p.name),0,0,p.side!=="N");}
      const lx=landscape?cx:hx,ly=landscape?(p.side==="N"?hy-30*k-3:hy+30*k+10):hy+50*k+10;
      el("text",{x:lx,y:ly,"text-anchor":"middle",class:"hand","font-size":gn>2?8.5:10,fill:C.ink,stroke:C.paper,"stroke-width":2.8,"paint-order":"stroke"},gP).textContent=p.name;}
    else{const users=Wd.vehicles.filter(v=>v.line===p.line),sides=new Set();
      users.forEach(v=>v.route.segs.forEach(sg=>{if(sg.tile===t&&sg.entry){sides.add(RIGHTOF[moveDir(sg.entry)]);}}));
      if(!sides.size)sides.add(axisOf(t)==="NS"?"E":"S");
      const h=STREETS[t.kind].w/2;
      sides.forEach(sd=>{const ax=axisOf(t),pts=[];for(let u=45,k=0;u<=105;u+=7.5,k++){const o=k%2?h-7:h-1.5;
          if(ax==="EW"||!ax)pts.push([t.x*T+u,t.y*T+HT+DIR[sd][1]*o]);else pts.push([t.x*T+HT+DIR[sd][0]*o,t.y*T+u]);}
        el("polyline",{points:pts.map(q=>q.join(",")).join(" "),fill:"none",stroke:C.yellow,"stroke-width":1.6,"stroke-linejoin":"round"},gS);
        placedBands.add(p.x+","+p.y+","+sd);
        const sp=[t.x*T+HT+DIR[sd][0]*(h+16),t.y*T+HT+DIR[sd][1]*(h+16)];
        el("rect",{x:sp[0]-12,y:sp[1]-8,width:24,height:16,rx:2,fill:C.yellow,stroke:C.pencil,"stroke-width":.6},gS);
        el("text",{x:sp[0],y:sp[1]+4,"text-anchor":"middle",class:"hand","font-size":11,fill:"#222"},gS).textContent=p.line;
        el("text",{x:sp[0],y:sp[1]+(DIR[sd][1]<0?-11:18),"text-anchor":"middle",class:"hand","font-size":8,fill:C.ink,stroke:C.paper,"stroke-width":2.4,"paint-order":"stroke"},gS).textContent=p.name;});}});
  // Tafeln
  all.forEach(t=>{if(t.type!=="strasse")return;const lim=limit2(t),ahw=d=>STREETS[armKind(t,d)].w/2;
    const boxH=d=>{const ax=(d==="N"||d==="S")?["W","E"]:["N","S"],hs=ax.filter(q=>t.arms.includes(q)).map(ahw);return hs.length?Math.max(...hs):ahw(d);};
    t.arms.forEach(d=>{const travel=OPP[d],rs=RIGHTOF[travel],h=ahw(d);
      const sg=t.signs[d];if(sg){const p=armPoint(t,d,t.arms.length>=3?HT-boxH(d)-12:24,rs,h+10);sg==="stop"?signStop(s3(gS,sg,p[0],p[1]),p[0],p[1]):signYield(s3(gS,"yield",p[0],p[1]),p[0],p[1]);}
      else if(t.prio&&t.prio.includes(d)&&t.arms.length>=3){const p=armPoint(t,d,HT-boxH(d)-12,rs,h+10);signPrio(s3(gS,"prio",p[0],p[1]),p[0],p[1]);}
      const n=tileAt(Wd,t.x+DIR[d][0],t.y+DIR[d][1]);
      if(n&&n.type==="strasse"&&n.arms.includes(OPP[d])&&limit2(n)>lim){const p=armPoint(t,d,8,rs,h+11);if(!placedBands.has(t.x+","+t.y+","+rs)||t.arms.length!==2)signSpeed(s3(gS,"speed",p[0],p[1],lim),p[0],p[1],lim);}});
    if(t.arms.length>=3&&t.regel==="frei"){const c=[t.x*T+HT,t.y*T+HT];el("ellipse",{cx:c[0],cy:c[1],rx:16,ry:10,fill:C.paper,stroke:C.p4,"stroke-width":.8},gS);
      el("text",{x:c[0],y:c[1]+3,"text-anchor":"middle",class:"hand","font-size":7,fill:C.p4},gS).textContent="absprechen";}});
  // Wegweiser mit Namen
  all.forEach(t=>{if(t.type!=="strasse")return;const ax=axisOf(t);if(!ax||STREETS[t.kind].bridge&&false)return;
    const pd=ax==="EW"?"W":"N",pv=tileAt(Wd,t.x+DIR[pd][0],t.y+DIR[pd][1]);
    if(pv&&pv.type==="strasse"&&pv.kind===t.kind&&axisOf(pv)===ax)return;
    const side=ax==="EW"?"N":"W";if(placedBands.has(t.x+","+t.y+","+side))return;
    const b=freeBands(t)[side];if(!b||b[3]<14||b[2]<14)return;placedBands.add(t.x+","+t.y+","+side);
    const name=STREETS[t.kind].n,w=name.length*4.6+8;
    if(ax==="EW"){const x=t.x*T+10,y=b[1]+b[3]-10,gg=s3(gS,"name",x+w/2,y,name);el("polygon",{points:[[x,y-7],[x+w,y-7],[x+w+6,y],[x+w,y+7],[x,y+7]].map(p=>p.join(",")).join(" "),fill:C.paper,stroke:C.pencil,"stroke-width":.6},gg);el("text",{x:x+4,y:y+3.2,class:"hand","font-size":9,fill:C.ink},gg).textContent=name;}
    else{const x=b[0]+b[2]-10,y=t.y*T+10,g=el("g",{transform:`rotate(90 ${x} ${y})`},s3(gS,"name",x,y+w/2,name));el("polygon",{points:[[x,y-7],[x+w,y-7],[x+w+6,y],[x+w,y+7],[x,y+7]].map(p=>p.join(",")).join(" "),fill:C.paper,stroke:C.pencil,"stroke-width":.6},g);el("text",{x:x+4,y:y+3.2,class:"hand","font-size":9,fill:C.ink},g).textContent=name;}});
  // Deko: Bäume in freie Flächen
  /* keine Bäume auf dem Gleis (Bahnübergang) und nicht im Wasser (Brücken) */
  const offRail=(t,x,y)=>!t.rail||(t.rail==="NS"?Math.abs(x-(t.x*T+HT))>38:Math.abs(y-(t.y*T+HT))>38);
  all.forEach(t=>{if(t.type==="strasse"&&STREETS[t.kind].bridge)return;if(t.type==="gleis"&&t.bridge)return;
    if(t.type==="strasse"){const B=freeBands(t);Object.entries(B).forEach(([sd,b])=>{if(placedBands.has(t.x+","+t.y+","+sd))return;if(b[2]<16||b[3]<16)return;
        const n=Math.floor((Math.max(b[2],b[3]))/42);for(let k=0;k<n;k++){if(hash(t.x,t.y,k+sd.charCodeAt(0))<.45)continue;
          const along=(k+.5)/n,x=b[2]>b[3]?b[0]+b[2]*along:b[0]+b[2]/2,y=b[2]>b[3]?b[1]+b[3]/2:b[1]+b[3]*along;if(offRail(t,x,y))tree(gD,x,y,Math.floor(hash(k,t.x,t.y)*3),Math.min(1,Math.min(b[2],b[3])/30));}});
      if(t.arms.length!==2||axisOf(t)===null){const h=Math.max(...t.arms.map(d=>STREETS[armKind(t,d)].w/2)),c=HT-h;if(c>22)[[0,0],[1,0],[0,1],[1,1]].forEach(([i,j],k)=>{
        /* Innenecke einer Kurve: die Strasse läuft im Bogen um die Ecke, der Baum muss ganz in die Ecke (Abstand zum Bogen) */
        const inner=t.arms.length===2&&t.arms.includes(j?"S":"N")&&t.arms.includes(i?"E":"W");let d=c/2;
        if(inner){const rr=c-16;if(rr<10)return;d=Math.min(c/2,rr/Math.SQRT2);}
        if(hash(t.x,t.y,k+9)<.5)tree(gD,t.x*T+(i?T-d:d),t.y*T+(j?T-d:d),Math.floor(hash(k,t.y,t.x)*3),inner?.7:.9);});}}
    else if(t.type==="gleis"){if(!t.station)for(let k=0;k<2;k++){if(hash(t.x,t.y,k+21)<.5)continue;const ns=t.arms.includes("N")&&t.arms.includes("S"),ew=t.arms.includes("E")&&t.arms.includes("W");if(!ns&&!ew)continue;
        const o=(k?1:-1)*48,u=30+hash(t.y,t.x,k)*90;tree(gD,ns?t.x*T+HT+o:t.x*T+u,ns?t.y*T+u:t.y*T+HT+o,Math.floor(hash(k,t.x,t.y)*3),.9);}}
    else if(t.type==="berg"){drawBerg(gD,t.x*T,t.y*T);CK_PL.push({g:gD,kind:"berg",x:t.x,y:t.y,tile:true});}
    else if(t.type==="parkplatz")bahnSicht.drawParkplatz(gD,t);
    else if(t.type==="stadt"){drawStadt(el,gD,t.x,t.y,C.pencil);CK_PL.push({g:gD,kind:"stadt",x:t.x,y:t.y,tile:true});}
    else if(t.type==="wald"){/* dichter Wald: 5 × 5 Bäume, leicht verschoben */for(let a=0;a<5;a++)for(let b=0;b<5;b++){const k=a*5+b,tx=t.x*T+17+a*29+(hash(t.x,t.y,k)-.5)*16,ty=t.y*T+19+b*28+(hash(t.y,t.x,k+3)-.5)*14;if(inOrt(tx,ty))continue;tree(gD,tx,ty,hash(k,t.y,2)<.75?1:0,.95+hash(t.x,k,4)*.3);}}
    else if(t.type!=="wasser"){const n=t.type==="park"?5:3,pts=[];for(let k=0;k<n*4&&pts.length<n;k++){const tx=t.x*T+20+hash(t.x,t.y,k)*110,ty=t.y*T+20+hash(t.y,t.x,k+3)*110;if(inOrt(tx,ty)||pts.some(p=>Math.hypot(p[0]-tx,p[1]-ty)<30))continue;pts.push([tx,ty]);tree(gD,tx,ty,t.type==="wald"?1:Math.floor(hash(k,t.x,1)*3),1.1);}}});
  /* Wiese: bis 3 Bäume, die sich nicht überdecken */
  for(let x=0;x<Wd.cols;x++)for(let y=0;y<Wd.rows;y++)if(!Wd.tiles[x+","+y]&&!usedTiles.has(x+","+y)){const pts=[];for(let k=0;k<3;k++)if(hash(x,y,k)<.55){let tx=x*T+25+hash(x,y,k+5)*100,ty=y*T+25+hash(y,x,k+7)*100;
      for(let r=0;r<4&&pts.some(p=>Math.hypot(p[0]-tx,p[1]-ty)<30);r++){tx=x*T+25+hash(x,y,k+11+r*3)*100;ty=y*T+25+hash(y,x,k+13+r*3)*100;}
      if(pts.some(p=>Math.hypot(p[0]-tx,p[1]-ty)<30))continue;pts.push([tx,ty]);tree(gD,tx,ty,Math.floor(hash(k,x,y)*3),1);}}
  /* Platzplan: Bäume auf Strasse, Busspur, Ausweichstelle, Gleis, Wasser, Brücke, Haltestelle oder Ort fallen weg (Karte und Cockpit) */
  try{PLAN_R=makePlan(svg,[gW,gF,gL,gLot],T);const plan=makePlan(svg,[gW,gF,gL,gLot,gS,gP],T,ortRects.map(r=>({x:r[0],y:r[1],w:r[2],h:r[3]})));LAST_PRUNED=pruneTrees(plan,CK_TR,gD);}catch(e){LAST_PRUNED=-1;PLAN_R=null;}
  // Ziele
  Wd.vehicles.forEach(v=>{const c=pcol(v.pi),p=sample(v.route,v.goal),q=lane(v,p),nx=-p.ty,ny=p.tx;
    el("line",{x1:q.x-nx*12,y1:q.y-ny*12,x2:q.x+nx*12,y2:q.y+ny*12,stroke:c,"stroke-width":1.3,"stroke-dasharray":"3 2"},gS);
    const fx_=q.x+nx*14,fy_=q.y+ny*14;el("line",{x1:fx_,y1:fy_,x2:fx_,y2:fy_-12,stroke:C.pencil,"stroke-width":.6},gS);el("polygon",{points:`${fx_},${fy_-12} ${fx_+9},${fy_-9} ${fx_},${fy_-6}`,fill:c,stroke:C.pencil,"stroke-width":.4},gS);});
  const clip=el("clipPath",{id:"mapclip"},defs);el("rect",{x:0,y:0,width:Wd.cols*T,height:Wd.rows*T},clip);
  gPlan=el("g",{},svg);gGhost=el("g",{},svg);gBlk=el("g",{},svg);bahnSicht.gBar=el("g",{},svg);gNpcG=el("g",{"clip-path":"url(#mapclip)"},svg);gNpc=el("g",{"clip-path":"url(#mapclip)"},svg);gVeh=el("g",{id:"gveh"},svg);bahnSicht.gTrain=el("g",{"clip-path":"url(#mapclip)"},svg);
  gTop=el("g",{},svg);bahnSicht.drawTunnels(gTop);gFog=el("g",{},svg);gFx=el("g",{},svg);gHit=el("g",{},svg);el("g",{id:"errmarks","pointer-events":"none"},svg);drawErr();
  Object.values(Wd.tiles).filter(t=>t.type==="parkplatz").forEach(t=>{const key=t.x+","+t.y;bahnSicht.lotSlots(key).forEach((q,k)=>{const r=el("rect",{class:"slothit",x:q.cx-q.w/2,y:q.cy-q.h/2,width:q.w,height:q.h,fill:"transparent",cursor:"pointer"},gHit);r.addEventListener("click",()=>bahnSicht.tapSlot(key,k));});});
  hits=Wd.vehicles.map((v,i)=>{const r=el("polygon",{class:"hit",fill:"transparent","data-i":i},gHit);r.addEventListener("pointerdown",e=>startDrag(e,i));return r;});
  dirty=true;}

/* ---------- Bewegung zeichnen ---------- */
function curOv(now){if(anim&&anim.sp){const p=anim.dur?Math.min(1,(now-anim.t0)/anim.dur):1;return lanesAt(Wd,S,anim.sp,p*anim.tEnd,round,anim.lp,anim.lt);}return holdOv||S.map(s=>s.ln||0);}
function curPos(now){if(!anim)return bahnSicht.holdPos||S.map(s=>s.s);const p=anim.dur?Math.min(1,(now-anim.t0)/anim.dur):1;
  if(anim.sp)return posAt(Wd,S,anim.sp,p*anim.tEnd,round);const e=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;return anim.from.map((a,i)=>a+(anim.to[i]-a)*e);}
function planOv(i){return plan[i]>0?planLn[i]:(S[i].ln||0);}
/* konvexe Hülle (Andrew): Tippfläche und Auswahlrahmen auch für gebogene Gelenkbusse */
function convexHull(P){const p=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(p.length<3)return p;const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
  const lo=[],up=[];for(const q of p){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],q)<=0)lo.pop();lo.push(q);}
  for(let i=p.length-1;i>=0;i--){const q=p[i];while(up.length>=2&&cr(up[up.length-2],up[up.length-1],q)<=0)up.pop();up.push(q);}lo.pop();up.pop();return lo.concat(up);}
function pathOk(i,steps){const v=Wd.vehicles[i],ov=planOv(i);for(let k=1;k<=Math.abs(steps)*2;k++)if(!bodyAt(v,S[i].s+Math.sign(steps)*k/2,ov).ok)return false;return true;}
let lastClosed=0;
function render(now){
  const seed=reduce?7:1+Math.floor(now/170)%40,ss=curPos(now),ovs=curOv(now);
  gPlan.innerHTML="";gGhost.innerHTML="";gVeh.innerHTML="";gFx.innerHTML="";if(gLab)gLab.innerHTML="";
  if(!finished)Wd.vehicles.forEach((v,i)=>{if(S[i].gone)return;const end=S[i].arrived?(v.offS!=null?v.offS:ss[i]):v.goal,pts=[];for(let s=ss[i];s<=end+.01;s+=.25){const q=lane(v,sample(v.route,s),0);pts.push(q.x.toFixed(1)+","+q.y.toFixed(1));}
    if(pts.length>1)el("polyline",{points:pts.join(" "),fill:"none",stroke:pcol(v.pi),"stroke-width":1.2,"stroke-dasharray":S[i].arrived?"0.6 4":"1.5 3","stroke-linecap":"round",opacity:S[i].arrived?.5:.75},gPlan);});
  Wd.vehicles.forEach((v,i)=>{
    if(S[i].gone||anim||finished)return;const sp=plan[i],ov=planOv(i);const B0=bodyAt(v,S[i].s,S[i].ln||0);
    if(sp===0){if(round===0&&!drag){const lx=B0.f.x+B0.ax*8,ly=B0.f.y+B0.ay*8;el("text",{x:lx,y:ly+3,"text-anchor":"middle",class:"hand","font-size":9,fill:pcol(v.pi),stroke:C.paper,"stroke-width":2.6,"paint-order":"stroke"},gGhost).textContent="zieh mich";}return;}
    const B=bodyAt(v,S[i].s+sp,ov),bad=!pathOk(i,sp),c=bad?C.alert:pcol(v.pi);
    const pts=[];const a0=Math.min(S[i].s,S[i].s+sp),a1=Math.max(S[i].s,S[i].s+sp);for(let s=a0;s<=a1+.01;s+=.25){const f=sp>0?Math.min(1,(s-S[i].s)/1):0,q=lane(v,sample(v.route,s),(S[i].ln||0)+(ov-(S[i].ln||0))*f);pts.push(q.x.toFixed(1)+","+q.y.toFixed(1));}
    el("polyline",{points:pts.join(" "),fill:"none",stroke:c,"stroke-width":1.4},gGhost);
    (B.polys||[B.poly]).forEach(P=>el("polygon",{points:P.map(p=>p.map(n=>n.toFixed(1)).join(",")).join(" "),fill:"none",stroke:c,"stroke-width":.9,"stroke-dasharray":"3 2.5"},gGhost));
    const bb=bahnSicht.blauBlock(i),inZ=bb&&!bad&&clearsBlock(Wd,v,B,bb);
    el("text",{x:B.f.x+B.ax*10,y:B.f.y+B.ay*10+3,"text-anchor":"middle",class:"hand","font-size":9.5,fill:inZ?"#2f6fc0":c,stroke:C.paper,"stroke-width":2.6,"paint-order":"stroke"},gGhost).textContent=bad?"passt nicht":(sp<0?"rückwärts ":"")+Math.abs(sp)*10+" km/h"+(ov&&sp>0?" links":"")+(inZ?" · im blauen Bereich ✓":"");});
  if(!anim&&!finished)Wd.vehicles.forEach((v,i)=>{const b=bahnSicht.blauBlock(i);if(!b||b.from>Wd.start+round)return;const k=blauFelder(Wd,v,S[i],b);if(plan[i]!==0&&k!==0)return;const B0=bodyAt(v,S[i].s,S[i].ln||0);
    el("text",{x:B0.cx,y:B0.cy-v.W/2-9,"text-anchor":"middle",class:"hand","font-size":9.5,fill:"#2f6fc0",stroke:C.paper,"stroke-width":2.6,"paint-order":"stroke"},gGhost).textContent=k===0?(plan[i]===0?"✓ hier richtig · 1 Runde stehen":"✓ im blauen Bereich · 0 km/h wählen"):k==null?"zum blauen Bereich fahren":k>0?`noch ${k} ${k===1?"Feld":"Felder"} bis zum blauen Bereich`:`${-k} ${k===-1?"Feld":"Felder"} zurück`;});
  const sgR=bahnSicht.sight(ss),hvR=sgR?sgR.hidVeh:null;
  Wd.vehicles.forEach((v,i)=>{
    const lv=lotLeave(i,ss[i]);
    if(lv&&lv.f<.4){const P0=lotPose(i,lv.f);if(P0){const g=el("g",{transform:`translate(${P0.x},${P0.y}) rotate(${P0.a*180/Math.PI})`},gVeh);vehicleTop(g,v.key,v.L,v.W,pcol(v.pi),{line:v.line});}hits[i].style.display="none";return;}
    const B=bodyAt(v,lv?lv.s:ss[i],ovs[i]);let dx=0;const sh=fx.find(f=>f.type==="shake"&&f.ids.includes(i));if(sh&&!reduce)dx=Math.sin((now-sh.t0)/28)*2*Math.max(0,1-(now-sh.t0)/700);
    const inLot=S[i].lot&&!(anim&&anim.sp&&anim.sp[i]);
    if(((S[i].gone&&v.park&&!(anim&&anim.sp&&anim.sp[i]))||inLot)&&!(hvR&&hvR.has(i))){const q=bahnSicht.parkSlot(i);if(q){const g=el("g",{transform:`translate(${q.cx},${q.cy}) rotate(${q.ang})`,opacity:.9},gVeh);vehicleTop(g,v.key,v.L,v.W,pcol(v.pi),{line:v.line});}}
    if(inLot){const q=bahnSicht.parkSlot(i),r=hits[i];if(q&&!finished){r.style.display="";r.setAttribute("points",`${q.cx-q.w/2},${q.cy-q.h/2} ${q.cx+q.w/2},${q.cy-q.h/2} ${q.cx+q.w/2},${q.cy+q.h/2} ${q.cx-q.w/2},${q.cy+q.h/2}`);}else r.style.display="none";return;}
    if((S[i].gone&&!(anim&&anim.sp&&anim.sp[i]))||(hvR&&hvR.has(i))){hits[i].style.display="none";return;}const LK=lookOf(Wd,v),g=LK?lookImage(gVeh,LK.url,B.cx+Math.cos(B.ang)*dx,B.cy+Math.sin(B.ang)*dx,Math.max(v.L,v.W)*1.15,B.ang*180/Math.PI-LK.deg):drawVehicle(gVeh,v,B,seed+i*7,{dx});if(S[i].arrived&&!anim)g.setAttribute("opacity",".8");vehLabel(v,B,dx);{const bb=CHAT.bubble(i);if(bb)speech(gFx,B.cx,B.cy,v.W,bb.text,`var(${pvar(v.pi)})`);}
    const r=hits[i];if(S[i].gone||(S[i].arrived&&v.offS==null)||finished||(hvR&&hvR.has(i))){r.style.display="none";return;}r.style.display="";
    const reach=allowed(Wd,v,S[i],warned).max,Bf=bodyAt(v,S[i].s+reach,S[i].ln||0);
    const hull=convexHull([...(B.polys||[B.poly]).flat(),...(Bf.polys||[Bf.poly]).flat()]);r.setAttribute("points",hull.map(p=>p.map(n=>n.toFixed(1)).join(",")).join(" "));});
  drawNpc(now,seed);
  const ts=bahnSicht.trainPos(now);bahnSicht.drawBarriers(ts,now);bahnSicht.drawTrains(ts,seed);bahnSicht.drawBlocks(now);bahnSicht.drawFog(ss);
  if(Wd.trains.length){const cl=closedCrossings(Wd,ts).size;if(cl>lastClosed)bahnSicht.bimmel();lastClosed=cl;}
  fx=fx.filter(f=>now-f.t0<(f.life||900));
  fx.forEach(f=>{const p=Math.max(0,Math.min(1,(now-f.t0)/(f.life||900)));
    if(f.type==="hup"){const s=reduce?1:1+Math.sin(p*Math.PI)*.25;const g=el("g",{transform:`translate(${f.x},${f.y}) scale(${s})`},gFx);
      put(rc.ellipse(0,0,44,22,{stroke:C.alert,fill:C.paper,fillStyle:"solid",strokeWidth:1.1,roughness:1.3,seed}),g);el("text",{x:0,y:4,"text-anchor":"middle",class:"hand","font-size":12,fill:C.alert},g).textContent="HUP!";}
    if(f.type==="stars"){for(let k=0;k<7;k++){const a=k/7*Math.PI*2,r=8+p*28;el("text",{x:f.x+Math.cos(a)*r,y:f.y+Math.sin(a)*r,"text-anchor":"middle","font-size":10,fill:f.c,opacity:1-p},gFx).textContent="★";}}
    if(f.type==="text"){el("text",{x:f.x,y:f.y-p*10,"text-anchor":"middle",class:"hand","font-size":11,fill:f.c,stroke:C.paper,"stroke-width":2.5,"paint-order":"stroke",opacity:1-p*p},gFx).textContent=f.t;}});
  if(anim&&anim.sp&&!reduce){const p=Math.min(1,(now-anim.t0)/anim.dur),k=Math.max(1,Math.ceil(p*anim.tEnd*anim.T-1e-9));
    el("text",{x:VB.x+16,y:VB.y+26,class:"hand","font-size":16,fill:C.ink,stroke:C.paper,"stroke-width":3,"paint-order":"stroke"},gFx).textContent=`Schritt ${k}`;}
  dirty=false;}
function loop(now){requestAnimationFrame(loop);if(!Wd)return;
  let need=dirty||!!anim||fx.length>0;if(!reduce&&now-lastBoil>170){lastBoil=now;need=true;}
  if(anim&&now-anim.t0>=anim.dur){const a=anim;anim=null;render(now);a.done&&a.done(now);need=true;if(!anim)netAfterAnim();}
  if(need)render(now);}

/* ---------- Ziehen ---------- */
function svgPt(e){const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse());}
function startDrag(e,i){if(anim||finished||S[i].gone||(S[i].arrived&&Wd.vehicles[i].offS==null)||!canCtl(i))return;e.preventDefault();drag={i};e.target.setPointerCapture(e.pointerId);moveDrag(e);
  e.target.onpointermove=moveDrag;e.target.onpointerup=e.target.onpointercancel=()=>{drag=null;e.target.onpointermove=null;dirty=true;};}
function moveDrag(e){if(!drag)return;const i=drag.i,v=Wd.vehicles[i],pt=svgPt(e),list=allowed(Wd,v,S[i],warned).list;
  let best=list[0],bd=1e9;list.forEach(sp=>{const f=bodyAt(v,S[i].s+sp,sp>0?planLn[i]:(S[i].ln||0)).f,d=Math.hypot(f.x-pt.x,f.y-pt.y);if(d<bd){bd=d;best=sp;}});
  if(plan[i]!==best){plan[i]=best;update();netPlan(i);}}

/* ---------- Karten der Personen ---------- */
function buildCards(){
  const box=$("players");box.innerHTML="";
  Wd.vehicles.forEach((v,i)=>{
    const c=h("div",{class:"card sk",id:"card"+i});c.style.setProperty("--pc",`var(${pvar(v.pi)})`);
    c.innerHTML=`<div class="chead"><span class="chip"></span><div class="cname"><b class="who" title="${esc(v.intent||"")}">${esc(v.person)}</b><span class="what">${esc(v.label)}</span></div><span class="mini" id="mini${i}"></span><button type="button" class="chatbtn small" id="chat${i}" aria-label="Sprechblase schicken">💬</button></div>
      <p class="route"><span>${esc(v.from&&v.to?v.from+" → "+v.to:v.from?"ab "+v.from:v.to?"nach "+v.to:"fährt durch")}${v.stops.length>1?` · ${v.stops.length} Halte`:""}</span><span class="due" id="due${i}"></span></p>
      <div class="srow"><div class="speed"><button class="pm" id="minus${i}" aria-label="langsamer">−</button>
        <div class="sv"><b id="kmh${i}">0</b><span>km/h</span><div class="pips" id="pips${i}"></div></div>
        <button class="pm" id="plus${i}" aria-label="schneller">+</button></div>
      <div class="lanes"><button class="small ovb" id="rt${i}" type="button" hidden>↱ Anderer Weg</button><button class="small ovb" id="ov${i}" type="button">⇆ Überholen</button>${v.t.bus&&v.route.S.some(p=>p.bR>0&&!p.vel)?`<button class="small ovb" id="bs${i}" type="button">Busspur</button>`:""}</div></div>
      <p class="driver" id="drv${i}" hidden></p>
      <p class="cnote" id="note${i}"></p>`;
    box.appendChild(c);$("mini"+i).appendChild(miniVehicle(v.key,v.pi,70));
    $("chat"+i).onclick=e=>CHAT.chatBox(e.currentTarget,t=>sendChat(i,t));
    const step=d=>{const list=allowed(Wd,v,S[i],warned).list;let k=list.indexOf(plan[i]);if(k<0)k=0;k=Math.max(0,Math.min(list.length-1,k+d));plan[i]=list[k];update();netPlan(i);};
    $("minus"+i).onclick=()=>step(-1);$("plus"+i).onclick=()=>step(1);
    const fwd=()=>{if(plan[i]<=0){const l=allowed(Wd,v,S[i],warned).list;plan[i]=l.find(s=>s>0)||0;}};
    $("ov"+i).onclick=()=>{const cur=S[i].ln||0;planLn[i]=cur===1?(planLn[i]===1?0:1):(planLn[i]===1?cur:1);if(planLn[i]!==cur)fwd();update();netPlan(i);};
    if($("bs"+i))$("bs"+i).onclick=()=>{const cur=S[i].ln||0;planLn[i]=cur===-1?(planLn[i]===-1?0:-1):(planLn[i]===-1?cur:-1);if(planLn[i]!==cur)fwd();update();netPlan(i);};
    $("rt"+i).onclick=()=>{if(anim||finished)return;const d=switchRoute(i);if(d)NET.route(i,d);};
    if(v.t.fixed)$("ov"+i).hidden=true;});
  showDrivers();
  $("kies").hidden=true;}
function update(){if(Wd)CLK.setTime(Wd.start+round);
  const now=Wd.start+round;
  Wd.vehicles.forEach((v,i)=>{
    const st=S[i],al=allowed(Wd,v,st,warned);
    if(!al.list.includes(plan[i]))plan[i]=al.list.reduce((b,s)=>Math.abs(s-plan[i])<Math.abs(b-plan[i])?s:b,al.list[0]);
    $("kmh"+i).textContent=plan[i]*10;
    const pips=$("pips"+i);pips.innerHTML="";for(let k=1;k<=v.t.max;k++){const s=document.createElement("i");s.className=k<=plan[i]?"on":k<=al.max?"":"off";pips.appendChild(s);}
    const busy=!!anim||finished||st.gone||(st.arrived&&v.offS==null)||!canCtl(i);
    $("minus"+i).disabled=busy||al.list.indexOf(plan[i])<=0;$("plus"+i).disabled=busy||al.list.indexOf(plan[i])>=al.list.length-1;
    $("card"+i).classList.toggle("done",st.arrived);$("card"+i).classList.toggle("weg",!!st.gone&&!anim&&!v.park);
    {const rb=$("rt"+i);if(rb){const al2=AUF?[]:routeAlts(i);rb.hidden=!al2.length;rb.disabled=busy;if(al2.length)rb.title=`An der Kreuzung ${E.kachelName(al2[0].at.x,al2[0].at.y)} anders abbiegen`;}}
    const cur=st.ln||0,ob=$("ov"+i),onL=cur===1,act=onL?planLn[i]!==1:planLn[i]===1;ob.disabled=busy;ob.textContent=(onL?"↩ Zurück nach rechts":"⇆ Überholen")+(act?" ✓":"");
    ob.classList.toggle("on",act);
    const bb=$("bs"+i);if(bb){const onB=cur===-1,ab=onB?planLn[i]!==-1:planLn[i]===-1;bb.disabled=busy;bb.textContent=(onB?"↩ Busspur verlassen":"Busspur")+(ab?" ✓":"");bb.classList.toggle("on",ab);}
    const due=$("due"+i);
    if(v.deadline!=null){if(st.arrived){const ok=arrivedAt[i]<=v.deadline;due.textContent=ok?`✓ um ${fmtTime(arrivedAt[i])} da`:`um ${fmtTime(arrivedAt[i])} da, zu spät`;due.className="due "+(ok?"ok":"late");}
      else{const left=v.deadline-now;due.textContent=left>0?`bis ${fmtTime(v.deadline)} · noch ${left} Min.`:`bis ${fmtTime(v.deadline)} · schon zu spät`;due.className="due"+(left<=3?" late":"");}}
    else due.textContent="";
    const p=sample(v.route,st.s),tk=p.t,stop=v.stops[st.stopIdx];let n;
    if(st.gone)n=v.park?`Parkiert ${atPlace(v.to)}. Steht nicht mehr im Weg.`:`Angekommen ${atPlace(v.to)} und weggefahren.`;
    else if(AUF&&st.arrived&&v.job==null)n="Frei. Wähle unten bei «Aufträge» den nächsten Auftrag.";
    else if(AUF&&st.arrived)n=`Steht ${atPlace(v.to)}. Nächster Halt: ${v.pending||v.to}.`;
    else if(st.arrived)n=v.offS!=null?`Angekommen ${atPlace(v.to)}. Steht noch im Weg: weiterfahren bis zum Kartenrand, dann ist die Strasse frei.`:`Angekommen ${atPlace(v.to)}. Bleibt hier stehen.`;
    else if(plan[i]>0&&!pathOk(i,plan[i]))n=`So weit geht es nicht: ${v.label} passt dort nicht durch.`;
    else if(stop&&st.s>=stop.s0-1e-6&&st.s<=stop.s1+1e-6)n=stop.deliver?`Pizza für ${stop.name}: diese Runde mit 0 km/h halten und abgeben.`:`Haltestelle ${stop.name}: diese Runde mit 0 km/h halten.`;
    else if(stop)n=stop.deliver?`Nächste Lieferung: ${stop.name}. Dort eine Runde halten.`:`Nächster Halt: ${stop.name}. Dort eine Runde halten.`;
    else if(bahnSicht.blauBlock(i))n=bahnSicht.blauNote(i);
    else if(plan[i]<0)n=v.t.fixed?"Fährt rückwärts. Das Tram hat vorne und hinten einen Führerstand.":`Fährt rückwärts, höchstens ${v.t.rv*10} km/h. Hinten gut schauen!`;
    else if(planLn[i]===1&&plan[i]>0)n=(S[i].ln||0)===1?"Fährt auf der linken Spur. Achtung Gegenverkehr! Zurück nach rechts geht mit dem gleichen Knopf.":"Wechselt auf die linke Spur, sobald Platz ist: am Anfang, in der Mitte oder am Ende der Runde. Achtung Gegenverkehr!";
    else if(planLn[i]===-1&&plan[i]>0)n="Fährt auf der Busspur. Dort dürfen nur Bus, Tram und Blaulicht fahren.";
    else if(al.why)n=`Vorne wird es langsamer: diese Runde höchstens ${al.max*10} km/h.`;
    else n=`${STREETS[tk.kind].n}${tk.arms.length>=3?" (Kreuzung)":tk.arms.length===2&&!axisOf(tk)?" (Kurve)":""}: höchstens ${p.v} km/h`;
    if(!st.gone){const bn=bahnSicht.barrierNote(i);if(bn)n=bn;}
    $("note"+i).textContent=n;});
  bahnSicht.renderFahrplan();if(AUF)auftraege.renderJobs();
  $("clock").textContent=fmtTime(now);
  $("go").disabled=!!anim||finished;planLn=planLn.map((l,i)=>S[i]&&S[i].gone?0:l);$("undo").disabled=!!anim||!!replayFin||!history.length;
  $("kies").disabled=warned||!!anim||finished;$("kies").textContent=warned?"Kies ist gewarnt":"Achtung, Kies!";
  dienstUi();netUpdate();const gm=$("goMap");if(gm){gm.disabled=$("go").disabled;gm.textContent=$("go").textContent;gm.classList.toggle("ready",$("go").classList.contains("ready"));}dirty=true;}
function say(t,kind,btns){NET.lastMsg={t,kind:kind||""};const m=$("msg");m.className="msg box"+(kind?" "+kind:"");m.innerHTML="";const p=document.createElement("span");p.textContent=t;m.appendChild(p);
  (btns||[]).forEach(b=>{const x=h("button",{class:"small"});x.textContent=b[0];x.onclick=b[1];m.appendChild(x);});m.hidden=!t&&!(btns&&btns.length);}

/* ---------- Zug ---------- */
function go(){if(anim||finished)return;if(NET.go())return;runMove(plan.slice(),planLn.slice());}
function runMove(sp0,lp0){audio();
  const sp=sp0.slice(),lp=(lp0||sp.map(()=>0)).slice(),res=simulate(Wd,S,sp,10,round,lp,{N:NST,sp:NP.sp});if(sp.some((s,i)=>s>0&&!S[i].gone)||NP.T>0)brum();
  const T_=ticksOf(S,sp,Wd,round);anim={sp,lp,lt:res.lt,nsp:NP.sp.slice(),T:T_,tEnd:res.t,t0:performance.now(),dur:reduce?0:Math.max(250,T_*330*res.t),done:t=>res.fail?failed(res,t,sp,lp):success(sp,res,t,lp)};update();}
function failed(res,now,sp,lp){
  tries++;const ids=res.fail.ids,V=Wd.vehicles,fp=posAt(Wd,S,sp,res.t,round),fo=lanesAt(Wd,S,sp,res.t,round,lp,res.lt),Bs=ids.map(i=>bodyAt(V[i],fp[i],fo[i]));holdOv=fo;
  bahnSicht.holdPos=fp;bahnSicht.holdTr=trainsAt(Wd,round,res.t,ticksOf(S,sp,Wd,round));holdNpc=npcPos(NST,NP.sp,res.t,ticksOf(S,sp,Wd,round));
  fx.push({type:"hup",x:Bs.reduce((a,b)=>a+b.cx,0)/Bs.length,y:Bs.reduce((a,b)=>a+b.cy,0)/Bs.length-22,t0:now,life:1300},{type:"shake",ids,t0:now,life:700});honk();
  setErr([{cx:Bs.reduce((a,b)=>a+b.cx,0)/Bs.length,cy:Bs.reduce((a,b)=>a+b.cy,0)/Bs.length,r:48}]);
  let txt;
  if(res.fail.type==="verkehr"){const nv=Wd.traffic[res.fail.npc],k=NP.sp[res.fail.npc];txt=`Hup! ${V[ids[0]].person} ist dem grauen ${nv.label} vom Verkehr in den Weg gefahren. Der Verkehr fährt genau so, wie er es angekündigt hat${k?`: ${k*10} km/h`:": er bleibt stehen"}.`;}
  else if(res.fail.type==="brücke"){txt=`Ups! Die Klappbrücke geht auf, und ${V[ids[0]].person} (${V[ids[0]].t.n}) steht noch darauf. Vor der Brücke auf die Uhr schauen.`;}
  else if(res.fail.type==="block"&&res.fail.block.art==="brücke"){txt=`${V[ids[0]].person}: Die Klappbrücke ist offen, das Schiff fährt durch. Warten!`;}
  else if(res.fail.type==="block"){const b=res.fail.block;txt=`${V[ids[0]].person}: Hier ist gesperrt (${b.art==="unfall"?"Unfall":"Baustelle"}) bis ${fmtTime(b.to)}. Warten oder auf der anderen Spur vorbei.`;}
  else if(res.fail.type==="barrier")txt=`Die Schranke ist zu! Der Zug ${Wd.trains[res.fail.train].name} kommt. ${V[ids[0]].person} muss vor den Gleisen warten.`;
  else if(res.fail.type==="train")txt=`Achtung, Zug! ${V[ids[0]].person} ist dem Zug ${Wd.trains[res.fail.train].name} in die Quere gekommen.`;
  else if(res.fail.type==="road")txt=`${V[ids[0]].person}: ${V[ids[0]].label} passt hier nicht durch.`;
  else{txt=`Ups! Bei Schritt ${res.fail.tick} kommen ${V[ids[0]].person} und ${V[ids[1]].person} nicht aneinander vorbei.`;
    const cand=[Bs[0].tile,Bs[1].tile,sample(V[ids[0]].route,fp[ids[0]]-1.5).t,sample(V[ids[1]].route,fp[ids[1]]-1.5).t].find(t=>t&&t.arms.length>=3);
    const rw=cand&&rightOfWay(Wd,ids[0],ids[1],cand);if(rw)txt+=" "+rw.text;}
  say(txt+" Die Runde wird zurückgesetzt.","bad");
  const back=S.map(s=>s.s),from=fp;
  setTimeout(()=>{const trFrom=bahnSicht.holdTr,trTo=Wd.trains.length?trainsAt(Wd,round,0,1):null,nFrom=holdNpc;bahnSicht.holdPos=bahnSicht.holdTr=holdOv=holdNpc=null;anim={from,to:back,nFrom,nTo:NST.map(q=>q.s),trFrom:trTo&&trFrom,trTo,t0:performance.now(),dur:reduce?0:450,done:()=>update()};update();},reduce?0:1300);update();}
function success(sp,res,now,lp){
  history.push({S:S.map(s=>({...s})),N:NST.map(q=>({...q})),round,plan:plan.slice(),planLn:planLn.slice(),arrivedAt:arrivedAt.slice(),...(AUF?auftraege.auSnap():{})});
  if(errMarks.length&&!errMarks[0].tile)setErr([]);
  const nm=AUF?null:nearMiss(S,sp,lp,res);if(nm){uff();fx.push({type:"text",t:"Uff, knapp!",x:nm.x,y:nm.y-26,c:"#8a5a00",t0:now,life:1500});}
  const before=S,clr0=clearedMask(S),nBefore=NST;S=applyMove(Wd,S,sp,res.s1,lp,round);round++;NST=npcSpawn(Wd,S,npcApply(Wd,NST,NP.sp),Wd.start+round);refreshNpc();planLn=S.map(s=>s.ln||0);warned=false;const msgs=[];
  {const m1=clearedMask(S);Wd.blocks.forEach(b=>{if((m1&(1<<b.id))&&!(clr0&(1<<b.id)))msgs.push(`${VT[b.need].n} hat ${b.art==="brand"?"den Brand gelöscht":b.art==="unfall"?"beim Unfall geholfen":"die Sperrung geräumt"}. Die Strasse ist wieder frei.`);});}
  if(AUF){auftraege.auAfter(before,now,msgs);update();return;}
  S.forEach((s,i)=>{const v=Wd.vehicles[i],B=bodyAt(v,s.s);
    if(s.stopIdx>before[i].stopIdx){const st=v.stops[before[i].stopIdx];fx.push({type:"text",t:st.deliver?"Pizza ✓":"Halt ✓",x:B.cx,y:B.cy-20,c:pcol(v.pi),t0:now,life:1300});msgs.push(st.deliver?`${v.person} hat die Pizza bei ${st.name} abgegeben.`:`${v.person} hat in ${st.name} gehalten.`);}
    if(s.arrived&&!before[i].arrived){arrivedAt[i]=Wd.start+round;fx.push({type:"stars",x:B.cx,y:B.cy,c:pcol(v.pi),t0:now,life:1100});ding();
      msgs.push(`${v.person} ist ${atPlace(v.to)} angekommen${v.deadline!=null?(arrivedAt[i]<=v.deadline?", rechtzeitig.":", aber zu spät."):"."}`);}});
  S.forEach((s,i)=>{const v=Wd.vehicles[i];if(v.deadline==null||s.arrived||s.gone||knappW.has(i))return;const left=v.deadline-(Wd.start+round),need=Math.ceil(Math.max(0,v.goal-s.s)/Math.max(1,(v.t&&v.t.max)||3));
    if(left>=0&&need>=left-1){knappW.add(i);const B=bodyAt(v,s.s);fx.push({type:"text",t:"Frist knapp!",x:B.cx,y:B.cy-24,c:"#cf2059",t0:now,life:1700});tick();}});
  if(S.every(s=>s.arrived)){finished=true;setTimeout(fanfare,380);if(MEINE)MEINE.forget(curText);
    const withD=Wd.vehicles.filter(v=>v.deadline!=null),met=withD.filter(v=>arrivedAt[v.id]<=v.deadline).length,stars=withD.length?Math.round(met/withD.length*3):3;
    const head=withD.length?(met===withD.length?"Alle Pläne haben geklappt.":`${met} von ${withD.length} Plänen haben geklappt.`):"Alle sind angekommen.";
    const nxt=lvl<NB-1?[["Nächste Welt",()=>loadLevel(lvl+1)]]:[];
    endMsg=()=>say(`${"★".repeat(stars)}${"☆".repeat(3-stars)}  ${head} ${met===withD.length&&Wd.outro?Wd.outro:""}`,"good",nxt.concat([["Nochmals spielen",()=>loadLevel(lvl)]],!AUF&&NET.mode!=="player"&&history.length>1?[["▶ Wiederholung",replay]]:[]));endMsg();}
  else{const w=bahnSicht.soonWarn();say(msgs.concat(w?[w]:[]).join(" ")||"Wie geht es weiter? Besprecht die nächste Runde.",w?"warn":msgs.length?"good":"");}
  update();}
/* ---------- Aufträge (Einzelspiel) ---------- */
const auftraege=auftraegeFn({
  /* Schluss bei Aufträgen: Meldung merken, damit die Wiederholung danach wieder dahin zurückkehrt */
  endWith(fn){endMsg=()=>fn(NET.mode!=="player"&&history.length>1?[["▶ Wiederholung",replay]]:[]);endMsg();},
  get NET(){return NET;},
  get $(){return $;},
  get JB(){return JB;},set JB(q){JB=q;},
  get lvl(){return lvl;},set lvl(q){lvl=q;},
  get Wd(){return Wd;},set Wd(q){Wd=q;},
  get S(){return S;},set S(q){S=q;},
  get plan(){return plan;},set plan(q){plan=q;},
  get round(){return round;},set round(q){round=q;},
  get history(){return history;},set history(q){history=q;},
  get finished(){return finished;},set finished(q){finished=q;},
  get anim(){return anim;},set anim(q){anim=q;},
  get fx(){return fx;},set fx(q){fx=q;},
  get arrivedAt(){return arrivedAt;},set arrivedAt(q){arrivedAt=q;},
  get planLn(){return planLn;},set planLn(q){planLn=q;},
  get NST(){return NST;},set NST(q){NST=q;},
  get trafficOn(){return trafficOn;},set trafficOn(q){trafficOn=q;},
  get refreshNpc(){return refreshNpc;},
  get ding(){return ding;},
  get fanfare(){return fanfare;},
  get auSel(){return auSel;},set auSel(q){auSel=q;},
  get loadLevel(){return loadLevel;},
  get buildMap(){return buildMap;},set buildMap(q){buildMap=q;},
  get buildCards(){return buildCards;},
  get update(){return update;},set update(q){update=q;},
  get say(){return say;},
  get trafficUi(){return trafficUi;},
  get bahnSicht(){return bahnSicht;}});
/* Wiederholung: nur auf Klick. Die Runden laufen nacheinander im Zeitraffer, danach wieder der Schluss. */
function replay(){if(anim||replayT||!history.length)return;
  const fin=replayFin={S,N:NST,round,plan,planLn,arrivedAt,...(AUF?auftraege.auSnap():{})},frames=history.concat([fin]);let k=0;
  const set=f=>{if(AUF&&f.VR)auftraege.auRestore(f);S=f.S;NST=f.N||NST;round=f.round;plan=f.plan;planLn=f.planLn||S.map(()=>0);arrivedAt=f.arrivedAt;holdOv=holdNpc=null;bahnSicht.holdPos=bahnSicht.holdTr=null;refreshNpc();};
  set(frames[0]);fx=[];say("▶ Wiederholung im Zeitraffer","",[["■ Stopp",stopReplay]]);update();
  const next=()=>{k++;if(k>=frames.length){stopReplay();return;}const R0=Wd.vehicles.map(v=>v.route),from0=S.map(s=>s.s),nFrom=NST.map(q=>q.s);set(frames[k]);
    const from=from0.map((s,i)=>Wd.vehicles[i].route===R0[i]?s:S[i].s);/* neuer Auftrag, neuer Weg: dort nicht gleiten */
    anim={from,to:S.map(s=>s.s),nFrom:nFrom.length===NST.length?nFrom:null,nTo:NST.map(q=>q.s),t0:performance.now(),dur:reduce?0:650,done:()=>{update();replayT=setTimeout(next,200);}};update();};
  replayT=setTimeout(next,450);}
function stopReplay(){if(!replayFin)return;clearTimeout(replayT);replayT=null;const f=replayFin;replayFin=null;anim=null;
  if(AUF&&f.VR)auftraege.auRestore(f);S=f.S;NST=f.N||NST;round=f.round;plan=f.plan;planLn=f.planLn;arrivedAt=f.arrivedAt;finished=true;fx=[];refreshNpc();update();if(endMsg)endMsg();}
function undo(){if(anim||replayT||!history.length)return;bahnSicht.holdPos=bahnSicht.holdTr=null;const hh=history.pop();if(AUF&&hh.VR)auftraege.auRestore(hh);S=hh.S;NST=hh.N||NST;round=hh.round;holdNpc=null;plan=hh.plan;planLn=hh.planLn||S.map(()=>0);holdOv=null;arrivedAt=hh.arrivedAt;finished=false;fx=[];refreshNpc();if(AUF&&hh.VR){buildMap();buildCards();}say("Eine Runde zurück.");update();}

/* ---------- Zoom ---------- */
function setZoom(z){zoom=Math.max(.45,Math.min(3,z));svg.setAttribute("width",VB.w*zoom);svg.setAttribute("height",VB.h*zoom);}
function fitZoom(){const w=$("mapwrap").clientWidth-6,hh=Math.max(420,window.innerHeight*.78);setZoom(Math.max(.55,Math.min(1.7,w/VB.w,hh/VB.h)));}

/* ---------- Eigene Welten (Text) ---------- */
/* ---------- Fehler auf der Karte markieren ---------- */
let errMarks=[];
function colOf(c){let n=0;for(const ch of c)n=n*26+(ch.charCodeAt(0)-64);return n-1;}
function marksFromText(list){const out=[],seen=new Set(),add=(x,y)=>{const k=x+","+y;if(seen.has(k)||!Wd||x<0||y<0||x>=Wd.cols||y>=Wd.rows)return;seen.add(k);out.push({tile:true,x,y});};
  list.forEach(t=>{let m;const r1=/Kachel ([A-Z]{1,2})(\d+)/g;while((m=r1.exec(t)))add(colOf(m[1]),+m[2]-1);
    const r2=/(?:Sperrung|Fussgänger|Felsbrocken|Kachel) (\d+),\s?(\d+)/g;while((m=r2.exec(t)))add(+m[1],+m[2]);
    if(Wd&&Wd.places)Object.values(Wd.places).forEach(p=>{if(p.name&&p.name.length>2&&(t.includes("„"+p.name+"“")||t.includes("«"+p.name+"»")))add(p.x,p.y);});});
  return out;}
function setErr(m){errMarks=m||[];drawErr();}
function drawErr(){const g=svg.querySelector("#errmarks");if(!g)return;g.innerHTML="";
  errMarks.forEach(m=>{const cx=m.tile?m.x*TILE+TILE/2:m.cx,cy=m.tile?m.y*TILE+TILE/2:m.cy,r=m.tile?TILE/2-4:(m.r||44);
    if(m.tile)el("rect",{x:cx-r,y:cy-r,width:2*r,height:2*r,rx:10,fill:"rgba(207,32,89,.08)",stroke:"#cf2059","stroke-width":4,"stroke-dasharray":"12 7",class:"errmark"},g);
    else el("circle",{cx,cy,r,fill:"none",stroke:"#cf2059","stroke-width":3.5,"stroke-dasharray":"10 6",class:"errmark"},g);
    el("circle",{cx:cx+r*.72,cy:cy-r*.72,r:11,fill:"#cf2059"},g);el("text",{x:cx+r*.72,y:cy-r*.72+5,"text-anchor":"middle","font-size":15,"font-weight":700,fill:"#fff"},g).textContent="!";});}
window.addEventListener("av-pruefen",e=>{const L=(e.detail||[]).filter(q=>q.kind!=="good").map(q=>q.t);setErr(marksFromText(L));});
function showErrors(errs){setErr(marksFromText(errs));const e=$("ederr");e.innerHTML="";errs.forEach(t=>{const li=document.createElement("li");li.textContent=t;e.appendChild(li);});e.hidden=!errs.length;}
$("edtry").onclick=()=>{const t=$("lvtext").value;if(t!==baukasten.lastText){baukasten.undoS.push(baukasten.lastText);baukasten.redoS=[];baukasten.lastText=t;}setText(lvl,t);buildNav();if(loadLevel(lvl))$("edstate").textContent="Übernommen.";};
$("edcopy").onclick=()=>{const t=$("lvtext").value;const fb=()=>{$("lvtext").select();$("edstate").textContent="Text markiert, jetzt mit Ctrl+C kopieren.";};try{navigator.clipboard.writeText(t).then(()=>{$("edstate").textContent="Text kopiert.";},fb);}catch(e){fb();}};
function newLevel(t){customs.push(t);saveCustoms();buildNav();loadLevel(NB+customs.length-1);openMenu("ed");}
$("newLvl").onclick=()=>newLevel(TPL_W.replace(/^name: (.*)$/m,(m,n)=>"name: "+n+" "+(customs.length+1)));
$("copyLvl").onclick=()=>newLevel(getText(lvl).replace(/^name: (.*)$/m,(m,n)=>`name: ${n} (Kopie)`));
$("delLvl").onclick=e=>{const b=e.currentTarget;if(b.dataset.sure!=="1"){b.dataset.sure="1";b.textContent="Wirklich löschen?";setTimeout(()=>{b.dataset.sure="";b.textContent="Welt löschen";},3500);return;}
  b.dataset.sure="";b.textContent="Welt löschen";customs.splice(lvl-NB,1);saveCustoms();buildNav();loadLevel(Math.min(lvl,NB+customs.length-1));};
function buildNav(){levelSelect(lvl,LV.concat(customs).map((t,i)=>({i,name:(t.match(/^name:\s*(.*)$/m)||[,"Welt"])[1],stufe:(t.match(/^stufe:\s*(.*)$/m)||[])[1],kap:(t.match(/^kapitel:\s*(.*)$/m)||[])[1],own:isCustom(i)})),i=>loadLevel(i),
  AUF?[["✎ Bauen",()=>{if(BAU)BAU.toggle();},"bauBtn"]]:[["🗂 Levels",()=>openCards({kind:"welt",title:"Kachelwelt: Level wählen",cur:lvl,items:LV.concat(customs).map((t,i)=>({i,text:t,own:isCustom(i)})),onPick:i=>loadLevel(i)}),"cardsBtn"],["✎ Bauen",()=>{if(BAU)BAU.toggle();},"bauBtn"],["📁 Meine",()=>MEINE.toggle(),"meineBtn"],["⚄ Zufall",()=>baukasten.newRandomWorld()]]);if(MEINE)MEINE.render();}
SAM=AUF?null:sammlung({kind:"welt",template:CUSTOM_TEMPLATE,customs:()=>customs,add:t=>{customs.push(t);saveCustoms();buildNav();return customs.length-1;},load:k=>loadLevel(NB+k),changed:()=>{if(MEINE)MEINE.render();}});
MEINE=AUF?null:meine({kind:"welt",sammlung:SAM,autor,edit:i=>{loadLevel(i);if(BAU)BAU.edit();},customs:()=>customs.map((t,k)=>({i:NB+k,name:(t.match(/^name:\s*(.*)$/m)||[,"Welt"])[1]})),load:i=>loadLevel(i),
  rename:(i,n)=>{customs[i-NB]=customs[i-NB].replace(/^name:.*$/m,"name: "+n.replace(/\n/g," "));saveCustoms();buildNav();if(lvl===i){$("lvname").textContent=n;curText=getText(i);}},
  del:i=>{customs.splice(i-NB,1);saveCustoms();buildNav();if(lvl>=i)loadLevel(Math.min(Math.max(NB,lvl-(lvl>i?1:0)),NB+customs.length-1));},
  add:()=>{if(BAU&&!BAU.isOn())BAU.toggle();},snapshot:()=>G.snapshot(),apply:m=>{G.apply(m,{});update();},busy:()=>round>0&&!finished,text:()=>curText,
  share:i=>teilenLevel("welt",getText(i)),shareKarte:(id,n)=>teilenKarte("welt",id,n)});
/* geteiltes Level aus dem QR-Code: zu «Meine» und gleich starten (erst nach dem Standard-Level) */
GETEILT.fn=()=>{GETEILT.fn=null;empfangen().then(r=>{if(!r)return;if(r.karte){if(SAM)SAM.play(r.karte).then(ok=>{if(!ok)say("Die geteilte Karte lässt sich gerade nicht laden. Ist das Internet da?","bad");});return;}
  const t=r.text;let k=customs.indexOf(t);if(k<0){customs.push(t);saveCustoms();buildNav();k=customs.length-1;}loadLevel(NB+k);say("Geteiltes Level geladen. Es liegt jetzt auch bei «Meine».","good");});};if(GETEILT.def)GETEILT.fn();

/* ---------- Menü ---------- */
function openMenu(sec){if(sec&&$(sec)){$(sec).open=true;setTimeout(()=>$(sec).scrollIntoView({block:"start",behavior:reduce?"auto":"smooth"}),40);}}
$("menuBtn").onclick=()=>setMenu($("menu").hidden);$("menuClose").onclick=()=>setMenu(false);
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("menu").hidden)setMenu(false);});
/* ---------- Start ---------- */
$("go").onclick=go;if($("goMap"))$("goMap").onclick=go;$("undo").onclick=undo;$("restart").onclick=()=>loadLevel(lvl);
$("kies").onclick=()=>{if(NET.mode==="player"){netSend({type:"warn"});return;}warned=true;fx.push({type:"text",t:"Achtung, Kies!",x:VB.w/2,y:30,c:C.alert,t0:performance.now(),life:1300});honk();update();};
$("trafficBtn").onclick=()=>{G.setTraffic(!trafficOn);};
/* ---------- Verkehrsdienst: hält den grauen Verkehr an einer Kreuzung an ---------- */
let dienstOn=false;
{const b=document.createElement("button");b.type="button";b.id="dienstBtn";b.className="traffic";b.title="Verkehrsdienst: Tippe auf eine Kreuzung. Dort hält der graue Verkehr aus einer Richtung an.";$("extra").appendChild(b);
  b.onclick=()=>{dienstOn=!dienstOn;dienstUi();if(dienstOn)say("Verkehrsdienst: Tippe auf eine Kreuzung. 1× tippen: Verkehr von oben und unten hält. 2×: von links und rechts. 3×: weg.","good");};}
function dienstUi(){const b=$("dienstBtn");if(!b)return;if(NET.mode==="player"){const jm=$("joinme");if(jm&&b.parentNode!==jm)jm.appendChild(b);}const can=NET.canDienst(),has=G.hasDienst();b.hidden=!has||!can;if(!has||!can)dienstOn=false;
  b.textContent="👮 Verkehrsdienst"+(dienstOn?": an":"");b.classList.toggle("on",dienstOn);b.setAttribute("aria-pressed",dienstOn);svg.classList.toggle("dienst",dienstOn);}
let dienstDown=null;svg.addEventListener("pointerdown",e=>{dienstDown=dienstOn?[e.clientX,e.clientY]:null;},true);
svg.addEventListener("pointerup",e=>{const d0=dienstDown;dienstDown=null;if(!d0||Math.hypot(e.clientX-d0[0],e.clientY-d0[1])>12)return;if(!dienstOn||anim||finished||!NET.canDienst())return;const p=svgPt(e),x=Math.floor(p.x/TILE),y=Math.floor(p.y/TILE),t=E.tileAt(Wd,x,y);
  if(!t||t.type!=="strasse"||t.arms.length<3){say("Der Verkehrsdienst steht nur auf Kreuzungen.","bad");return;}
  const L=Wd.lotse,same=L&&L.x===x&&L.y===y,nx=!same?{x,y,ax:t.arms.includes("N")&&t.arms.includes("S")?"NS":"EW"}:L.ax==="NS"&&t.arms.some(d=>d==="E"||d==="W")?{x,y,ax:"EW"}:null;
  NET.lotse(nx);if(NET.mode!=="player")G.setLotse(nx);
  say(nx?`Verkehrsdienst auf ${E.kachelName(x,y)}: Der graue Verkehr ${nx.ax==="NS"?"von oben und unten":"von links und rechts"} hält an.`:"Der Verkehrsdienst geht von der Kreuzung weg.","good");});
function drawLotse(){const L=Wd.lotse;if(!L||!gNpcG)return;const cx=L.x*TILE+TILE/2,cy=L.y*TILE+TILE/2,t=E.tileAt(Wd,L.x,L.y);if(!t)return;
  const g=el("g",{class:"lotse"},gNpcG),hw=(STREETS[t.kind]?STREETS[t.kind].w:40)/2;
  (L.ax==="NS"?["N","S"]:["E","W"]).filter(d=>t.arms.includes(d)).forEach(d=>{const [dx,dy]=DIR[d],ex=cx+dx*(hw+6),ey=cy+dy*(hw+6),px=-dy,py=dx;
    el("line",{x1:ex-px*hw,y1:ey-py*hw,x2:ex+px*hw,y2:ey+py*hw,stroke:"#d22",fill:"none","stroke-width":4,"stroke-linecap":"round","stroke-dasharray":"7 5"},g);});
  el("circle",{cx,cy:cy-9,r:5,fill:"#ffd23f",stroke:"#333","stroke-width":1.2},g);el("rect",{x:cx-5,y:cy-4,width:10,height:13,rx:3,fill:"#ffd23f",stroke:"#333","stroke-width":1.2},g);
  const arm=L.ax==="NS"?[[cx-5,cy-1,cx-14,cy-1],[cx+5,cy-1,cx+14,cy-1]]:[[cx,cy-3,cx,cy-16],[cx,cy+8,cx,cy+18]];
  arm.forEach(([a,b,c2,d2])=>el("line",{x1:a,y1:b,x2:c2,y2:d2,stroke:"#333","stroke-width":2.6,"stroke-linecap":"round"},g));
  el("text",{x:cx,y:cy+26,"text-anchor":"middle",class:"hand","font-size":9,fill:"#b11",stroke:C.paper,"stroke-width":2.6,"paint-order":"stroke"},g).textContent="Halt";}
function trafficUi(){const b=$("trafficBtn");b.textContent="Verkehr: "+(trafficOn?"an":"aus");b.classList.toggle("on",trafficOn);b.setAttribute("aria-pressed",trafficOn);}trafficUi();
$("snd").onclick=()=>{sound=!sound;$("snd").firstChild.textContent=sound?"🔊":"🔇";};
$("paper").onclick=()=>{karo=!karo;$("paper").textContent="Papier: "+(karo?"Karo":"weiss");try{localStorage.setItem("av-karo",karo?"1":"0");}catch(e){}buildMap();};
$("gridBtn").onclick=()=>{showGrid=!showGrid;$("gridBtn").textContent="Kacheln: "+(showGrid?"sichtbar":"aus");buildMap();};
$("zoomIn").onclick=()=>zoomKeep($("zoomIn"),$("mapwrap"),()=>setZoom(zoom*1.2));$("zoomOut").onclick=()=>zoomKeep($("zoomOut"),$("mapwrap"),()=>setZoom(zoom/1.2));

const boot=()=>{$("paper").textContent="Papier: "+(karo?"Karo":"weiss");buildNav();requestAnimationFrame(loop);netBoot();if(AUF&&/\/leitung\/?$/.test(location.pathname))setTimeout(()=>auftraege.auSet({typen:["pizza","taxi","paket"],jobs:null}),300);/* Mehrspiel: alle drei Fahrzeuge */
  else if(AUF&&!(OPTS&&OPTS.net)&&(/\/allein\/?$/.test(location.pathname)||!location.protocol.startsWith("http"))&&!/-bauen/.test(location.pathname+location.hash))setTimeout(()=>{if(!document.body.classList.contains("bauen")&&!document.getElementById("newdlg"))auftraege.auStart();},300);};
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(boot);else boot();

/* ---------- Verkehr zeichnen (V4) ---------- */
function curNpc(now){if(anim){const p=anim.dur?Math.min(1,(now-anim.t0)/anim.dur):1;if(anim.sp)return npcPos(NST,anim.nsp||[],p*anim.tEnd,anim.T);
  if(anim.nFrom){const e=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;return anim.nFrom.map((a,i)=>a+(anim.nTo[i]-a)*e);}}return holdNpc||NST.map(q=>q.s);}
function npcSide(v){if(v.s0>=0)return"ab "+v.dir.split(" → ")[0];const p=sample(v.route,-5),W2=Wd.cols*TILE,H2=Wd.rows*TILE;
  return p.x<=2?"von links":p.x>=W2-2?"von rechts":p.y<=2?"von oben":p.y>=H2-2?"von unten":"";}
function drawNpc(now,seed){if(!gNpc)return;gNpc.innerHTML="";gNpcG.innerHTML="";const TV=Wd.traffic||[];if(!TV.length)return;drawLotse();
  const ns=curNpc(now),c=Wd.start+round,ink="#6f6f6f";
  TV.forEach((v,i)=>{if(!npcActive(NST[i]))return;const B=bodyAt(v,ns[i]);drawVehicle(gNpc,v,B,seed+50+i*5,{color:C.npc});
    /* Blinker vor dem Abbiegen */
    const tn=E.turnAhead(v,ns[i]);if(tn){const sx=tn==="R"?-B.ay:B.ay,sy=tn==="R"?B.ax:-B.ax,hw=(v.W||20)/2;
      [[B.f.x,B.f.y],[B.r.x,B.r.y]].forEach(([x,y])=>el("circle",{cx:x+sx*hw,cy:y+sy*hw,r:3.2,fill:"#ffa31a",stroke:"#8a5a00","stroke-width":.8,class:"blinker"},gNpc));}});
  if(anim||finished)return;
  const tag=(B,t,col)=>{const h2=Math.abs(B.ax)>.5,x=B.f.x+B.ax*(h2?5:0),y=B.f.y+B.ay*(h2?0:12)+(h2?3:B.ay>0?6:0);return el("text",{x,y,"text-anchor":h2?(B.ax>0?"start":"end"):"middle",class:"hand","font-size":9,fill:col||ink,stroke:C.paper,"stroke-width":2.8,"paint-order":"stroke"},gNpcG).textContent=t;};
  TV.forEach((v,i)=>{const st=NST[i];if(!npcActive(st))return;const k=NP.sp[i]||0;
    if(k>0){const B=bodyAt(v,st.s+k),pts=[];for(let q=st.s;q<=st.s+k+.01;q+=.25){const L2=lane(v,sample(v.route,q),0);pts.push(L2.x.toFixed(1)+","+L2.y.toFixed(1));}
      el("polyline",{points:pts.join(" "),fill:"none",stroke:ink,"stroke-width":1.2,opacity:.8},gNpcG);
      (B.polys||[B.poly]).forEach(P=>el("polygon",{points:P.map(p=>p.map(n=>n.toFixed(1)).join(",")).join(" "),fill:"rgba(160,160,160,.12)",stroke:ink,"stroke-width":.8,"stroke-dasharray":"2.5 2"},gNpcG));
      tag(B,k*10+" km/h");}
    else if(!npcWaiting(v,st)){const B0=bodyAt(v,st.s),w=WHY_DE[NP.why[i]]||"";tag(B0,"wartet"+(w?": "+w:""),"#8a5a00");}});
  /* Wer kommt bald dazu? Marke am Kartenrand */
  const groups=new Map();
  TV.forEach((v,i)=>{const st=NST[i];if(st.gone||!npcWaiting(v,st)||v.from>c+4)return;if(st.on&&NP.sp[i]>0)return;
    const sp0=sample(v.route,v.s0<0?-3.6:-.8),o=sp0.hr+16,q={x:sp0.x-sp0.ty*o,y:sp0.y+sp0.tx*o},key=Math.round(q.x/20)+","+Math.round(q.y/20);if(!groups.has(key))groups.set(key,{q,v,items:[]});groups.get(key).items.push({v,st});});
  groups.forEach(g=>{const lines=g.items.slice(0,3).map(o=>`${o.v.label} ${o.v.from<=c?(o.st.on?"wartet":"sobald Platz"):fmtTime(o.v.from)}`);
    const w=Math.max(...lines.map(t=>t.length))*4.6+12,h=lines.length*11+5,x=Math.max(3,Math.min(Wd.cols*TILE-w-3,g.q.x-w/2)),y=Math.max(3,Math.min(Wd.rows*TILE-h-3,g.q.y-h/2));
    el("rect",{x,y,width:w,height:h,rx:4,fill:"#f1f1f1",stroke:ink,"stroke-width":.7,"stroke-dasharray":"3 2"},gNpcG);
    lines.forEach((t,k)=>el("text",{x:x+w/2,y:y+11+k*11,"text-anchor":"middle",class:"hand","font-size":9,fill:"#333"},gNpcG).textContent=t);});}
function verkehrHTML(){const TV=Wd.traffic||[];if(!TV.length)return"";const c=Wd.start+round;
  const on=TV.filter((v,i)=>npcActive(NST[i])&&!npcWaiting(v,NST[i])).length;
  const next=TV.map((v,i)=>({v,st:NST[i]})).filter(o=>!o.st.gone&&npcWaiting(o.v,o.st)).slice(0,3);
  return`<span class="train"><b>Verkehr</b> <span class="npcchip" aria-hidden="true"></span> ${on} unterwegs${next.length?` <span class="meta">· kommt: ${next.map(o=>`${esc(o.v.label)} ${o.v.from<=c?"jetzt":fmtTime(o.v.from)} ${npcSide(o.v)}`).join(", ")}</span>`:""}</span>`;}
/* ---------- Gleise, Bahnhof, Schranken, Züge ---------- */
const bahnSicht=bahnSichtFn({
  get NET(){return NET;},
  get reduce(){return reduce;},
  get $(){return $;},
  get Wd(){return Wd;},set Wd(q){Wd=q;},
  get S(){return S;},set S(q){S=q;},
  get plan(){return plan;},set plan(q){plan=q;},
  get round(){return round;},set round(q){round=q;},
  get anim(){return anim;},set anim(q){anim=q;},
  get gBlk(){return gBlk;},set gBlk(q){gBlk=q;},
  get gFog(){return gFog;},set gFog(q){gFog=q;},
  get tone(){return tone;},
  get gLot(){return gLot;},set gLot(q){gLot=q;},
  get update(){return update;},set update(q){update=q;},
  get say(){return say;},
  get verkehrHTML(){return verkehrHTML;}});

/* ---------- Zufall: Wer fährt was? ---------- */
let DRV=[],DRVN=[];try{DRVN=JSON.parse(localStorage.getItem("av-drv")||"[]");}catch(e){}
function drawDrivers(){if(!Wd)return;DRV=Wd.vehicles.map(()=>"");if(!DRVN.length){showDrivers();return;}const ids=shuffle(Wd.vehicles.map((v,i)=>i)),nm=shuffle(DRVN);ids.forEach((i,k)=>{DRV[i]=nm[k%nm.length];});showDrivers();}
function showDrivers(){if(!Wd)return;Wd.vehicles.forEach((v,i)=>{const e=$("drv"+i);if(!e)return;const n=DRV[i];e.hidden=!n;e.textContent=n?`Fährt: ${n}`:"";});}
$("drawform").onsubmit=e=>{e.preventDefault();DRVN=$("drawnames").value.split(/[,;\n]+/).map(s=>s.trim()).filter(Boolean);try{localStorage.setItem("av-drv",JSON.stringify(DRVN));}catch(e){}drawDrivers();
  if(DRVN.length)say(`Das Los hat entschieden: ${Wd.vehicles.map((v,i)=>`${DRV[i]} fährt ${v.label}`).join(", ")}.`,"good");};
$("drawclear").onclick=()=>{DRVN=[];$("drawnames").value="";try{localStorage.setItem("av-drv","[]");}catch(e){}drawDrivers();};
$("drawnames").value=DRVN.join(", ");
$("netrandom").onclick=()=>{const pl=NET.clients.filter(c=>c.role!=="host");if(!pl.length){say("Noch keine Geräte verbunden.","bad");return;}const ids=shuffle(Wd.vehicles.map((v,i)=>i)),ps=shuffle(pl);
  ids.forEach((i,k)=>{NET.assign[i]=ps[k%ps.length].id;});NET.ready={};renderNetPanel();update();say("Das Los hat die Fahrzeuge verteilt.","good");};

/* ---------- Gemeinsam spielen im WLAN ---------- */

/* ---------- Baukasten V2 ---------- */
const baukasten=baukastenFn({
  get AUF(){return AUF;},
  get BAU(){return BAU;},set BAU(q){BAU=q;},
  get $(){return $;},
  get customs(){return customs;},set customs(q){customs=q;},
  get saveCustoms(){return saveCustoms;},
  get NB(){return NB;},
  get getText(){return getText;},
  get setText(){return setText;},
  get isCustom(){return isCustom;},
  get lvl(){return lvl;},set lvl(q){lvl=q;},
  get Wd(){return Wd;},set Wd(q){Wd=q;},
  get loadLevel(){return loadLevel;},
  get say(){return say;},
  get buildNav(){return buildNav;}});



/* ---------- Cockpit (aus Version 3): Anschluss fürs Cockpit ---------- */
let CK_BUILD=0;
/* Tafel als eigene Gruppe: im Cockpit wird sie zu einem stehenden Schild */
{const _dp=drawPlace;drawPlace=function(g,kind,x,y,up){const g2=el("g",{class:"p3d"},g);CK_PL.push({g:g2,kind,x,y,up});return _dp.call(this,g2,kind,x,y,up);};/* p3d: im Cockpit steht das Haus in 3D, das flache Bild fällt weg */
 const _tr=tree;tree=function(g,x,cy,kind,s){const n0=g.childNodes.length,r=_tr.apply(this,arguments);CK_TR.push({g,x,y:cy,kind,s,els:[...g.childNodes].slice(n0)});return r;};
 const _bm=buildMap;buildMap=function(){CK_PL.length=0;CK_TR.length=0;CK_SG.length=0;const r=_bm.apply(this,arguments);CK_BUILD++;if(CKo)CKo.onBuild();return r;};
 const _up=update;update=function(){const r=_up.apply(this,arguments);if(CKo)CKo.onUpdate();return r;};}
CKo=createCockpit({
  minutes:()=>Wd.start+round,
  ready:()=>!!(Wd&&S&&plan&&VB&&$("card0")),
  key:()=>CK_BUILD+"|"+lvl+"|"+(trafficOn?1:0),
  svg:()=>svg,vb:()=>VB,
  pics:()=>(Wd.pics||[]).map(p=>({url:(Wd.bilder||{})[p.id],x:p.x*T,y:p.y*T,s:(p.s||1)*T*.9})).filter(p=>p.url),
  hideAlways:()=>[gPics,gPlan,gGhost,gVeh,bahnSicht.gTrain,gNpc,gNpcG,gFog,gFx,gHit],
  hideDyn:()=>[gBlk,bahnSicht.gBar],
  platz:()=>({pruned:LAST_PRUNED,trees:CK_TR.length,left:PLAN_R?CK_TR.filter(t=>t.g&&t.s>.6&&PLAN_R.blocked(t.x,t.y,9*(t.s||1))).length:-1}),places:()=>CK_PL,trees:()=>CK_TR,signs:()=>CK_SG,blocked:(x,y)=>!!(PLAN_R&&PLAN_R.blocked(x,y,0)),
  vehs:()=>Wd.vehicles,
  chat:(i,t)=>sendChat(i,t),
  info:i=>{const v=Wd.vehicles[i],ln=v.line&&(v.line.name||v.line);return{look:lookOf(Wd,v),key:v.key,L:v.L,W:v.W,person:v.person,label:v.label,from:v.from,to:v.to,intent:v.intent,color:pcol(v.pi),line:ln?String(ln):"",max:v.t.max};},
  trainW:j=>Wd.trains[j].W,
  mine:()=>Wd.vehicles.map((v,i)=>i).filter(i=>NET.mode==="player"?NET.assign[i]===NET.id:true),
  netMode:()=>NET.mode,
  gone:i=>!!S[i].gone,arrived:i=>!!S[i].arrived,
  movable:i=>!S[i].gone&&!(S[i].arrived&&Wd.vehicles[i].offS==null)&&canCtl(i),
  plan:i=>plan[i]||0,
  allowed:i=>allowed(Wd,Wd.vehicles[i],S[i],warned),
  round:()=>round,anim:()=>!!anim,finished:()=>!!finished,
  frame(now){const ss=curPos(now),ovs=curOv(now),out={vehs:[],trains:[]};
    const sg=bahnSicht.sight(ss),hidAt=(x,y)=>sg&&!sg.vis.has(sg.cellOf(x,y));
    Wd.vehicles.forEach((v,i)=>{
      /* auf dem Parkplatz: im Feld stehen, Blick zur Fahrgasse */
      const inLot=S[i].lot&&!(anim&&anim.sp&&anim.sp[i]),parked=S[i].gone&&v.park&&!(anim&&anim.sp&&anim.sp[i]);
      if((inLot||parked)&&!(sg&&sg.hidVeh.has(i))){const q=bahnSicht.parkSlot(i);if(q){const key=S[i].lot?v.lotTile:bahnSicht.parkTileOf(i),t=Wd.tiles[key],mx=t.x*T+HT,my=t.y*T+HT,
        a=q.ang===0?(q.cx<mx?0:Math.PI):(q.cy<my?Math.PI/2:-Math.PI/2);
        /* lange Fahrzeuge (Gelenkbus, Tram) mit allen Teilen gerade hintereinander */
        const Ls=E.partsOf(v),ca=Math.cos(a),sa=Math.sin(a);let m=v.L/2;const parts0=Ls.map(Lp=>{const c=m-Lp/2;m-=Lp;return{cx:q.cx+ca*c,cy:q.cy+sa*c,ang:a,Lp,len:v.L};}),parts=Ls.length>1?E.partDraw(v,parts0):parts0;
        out.vehs.push({f:{x:q.cx+ca*v.L/2,y:q.cy+sa*v.L/2},ang:a,parts,shake:false});return;}}
      if((S[i].gone&&!(anim&&anim.sp&&anim.sp[i]))||(sg&&sg.hidVeh.has(i))){out.vehs.push(null);return;}
      const lv=lotLeave(i,ss[i]);
      if(lv&&lv.f<.4){const P0=lotPose(i,lv.f);if(P0){const ca=Math.cos(P0.a),sa=Math.sin(P0.a),Ls=E.partsOf(v);let m=v.L/2;
        const parts0=Ls.map(Lp=>{const c=m-Lp/2;m-=Lp;return{cx:P0.x+ca*c,cy:P0.y+sa*c,ang:P0.a,Lp,len:v.L};}),parts=Ls.length>1?E.partDraw(v,parts0):parts0;out.vehs.push({f:{x:P0.x+ca*v.L/2,y:P0.y+sa*v.L/2},ang:P0.a,parts,shake:false});return;}}
      const B=bodyAt(v,lv?lv.s:ss[i],ovs[i]),n=B.parts.length;
      out.vehs.push({f:{x:B.f.x,y:B.f.y},ang:B.parts[0].ang,parts:n>1?E.partDraw(v,B.parts):B.parts.map(P=>({cx:P.cx,cy:P.cy,ang:P.ang,len:v.L})),shake:fx.some(f=>f.type==="shake"&&f.ids&&f.ids.includes(i))});});
    if(Wd.trains&&Wd.trains.length){const ts=bahnSicht.trainPos(now);Wd.trains.forEach((tr,j)=>{const s=ts[j];if(!(s>tr.sIn&&s-tr.L/30<tr.sOut)){out.trains.push(null);return;}
      const B=bodyAt(tr,s);if(hidAt(B.f.x,B.f.y)&&hidAt(B.r.x,B.r.y)){out.trains.push(null);return;}out.trains.push({parts:B.parts.map(P=>({cx:P.cx,cy:P.cy,ang:P.ang,len:P.Lp-3}))});});}
    const TV=Wd.traffic||[];if(TV.length){const ns=curNpc(now);out.npcs=TV.map((v,j)=>{if(!npcActive(NST[j]))return null;const B=bodyAt(v,ns[j]),n=B.parts.length;if(hidAt(B.f.x,B.f.y)&&hidAt(B.r.x,B.r.y))return null;
      return{parts:n>1?E.partDraw(v,B.parts):B.parts.map(P=>({cx:P.cx,cy:P.cy,ang:P.ang,len:v.L}))};});}
    out.hup=fx.some(f=>f.type==="hup");return out;},
  npcInfo:j=>{const v=Wd.traffic[j];return{key:v.key,L:v.L,W:v.W,label:v.label,color:C.npc||"#9c9c9c",line:"",max:v.t.max};},
  npcSay(j){const v=(Wd.traffic||[])[j],st=NST[j];if(!v||!npcActive(st)||anim||finished)return"";const k=NP.sp[j]||0;
    if(k>0)return k*10+" km/h";if(npcWaiting(v,st))return"";const w=WHY_DE[NP.why[j]]||"";return"wartet"+(w?": "+w:"");},
  trafficCount:()=>(Wd.traffic||[]).length,
  blocks(){const c=Wd.start+round,m=clearedMask(S);return(Wd.blocks||[]).filter(b=>b.zone&&blockOn(b,c,m)).map(b=>({poly:b.zone.poly,art:b.art,url:b.bild&&Wd.bilder?Wd.bilder[b.bild]||null:null})).concat(E.dynBlocks(Wd,c).map(b=>({poly:b.zone.poly,art:b.art})));},
  dyn(){const c=Wd.start+round,ST=E.STREETS;return E.dynState(Wd,c).map(o=>{const cx=o.x*T+HT,cy=o.y*T+HT,t=tileAt(Wd,o.x,o.y),h=t&&ST[t.kind]?ST[t.kind].w/2:30;
    if(o.art==="fuss"||o.art==="fels"){const ff=(o.from==="S"||o.from==="E")?1-o.f:o.f;return o.ns?{art:o.art,x:cx-h+2*h*ff,y:cy,ang:0}:{art:o.art,x:cx,y:cy-h+2*h*ff,ang:90};}
    if(o.art==="schiff"){const P=o.path,a=P[Math.max(0,o.idx-1)],b=P[Math.min(P.length-1,o.idx+1)];return{art:"schiff",x:cx,y:cy,ang:Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI+(o.dir<0?180:0)};}
    return{art:"brücke",x:cx,y:cy,ang:o.ns?90:0,w:h*2+6,len:T};});},
  goal(i){const v=Wd.vehicles[i];if(!v||S[i].arrived)return null;const q=lane(v,sample(v.route,v.goal),0);return{x:q.x,y:q.y,name:v.to};},
  stop(i){const v=Wd.vehicles[i],st=S[i];if(!v||st.arrived)return null;const sp=v.stops[st.stopIdx];if(!sp)return null;const q=lane(v,sample(v.route,(sp.s0+sp.s1)/2),0);return{x:q.x,y:q.y,name:sp.name,deliver:!!sp.deliver};},
  ghost(i){if(anim||finished||!S[i]||S[i].gone||!plan[i])return null;const v=Wd.vehicles[i],B=bodyAt(v,S[i].s+plan[i],planOv(i));
    return{polys:(B.polys||[B.poly]).map(P=>P.map(p=>[+p[0].toFixed(1),+p[1].toFixed(1)])),bad:!pathOk(i,plan[i])};}
});
if(VIEWQ)CKo.setView(VIEWQ[0],VIEWQ[1]);


/* ---------- Schritt 4: Welten-Editor auf der Karte, Zeichnungen, gemeinsam bauen ---------- */
{const _fp=baukasten.fromParsed;baukasten.fromParsed=P=>{const m=_fp(P);m.pics=(P.pics||[]).map(q=>({...q}));m.bilder={...(P.bilder||{})};m.looks=JSON.parse(JSON.stringify(P.looks||{}));m.ortLooks={...(P.ortLooks||{})};return m;};
 const _tt=baukasten.toTextW;baukasten.toTextW=m=>_tt(m)+picLines(m);
 const _bm2=buildMap;buildMap=function(){const r=_bm2.apply(this,arguments);try{gPics=drawPics(svg,Wd,T,gVeh);}catch(e){console.warn(e);}if(BAU)BAU.afterMap();return r;};}
BAU=attachWeltBau({
  AUF,M:()=>baukasten.M,W:()=>Wd,svg:()=>svg,T,
  streets:()=>Object.entries(STREETS).filter(([k])=>!STREETS[k].bridge).map(([k,s])=>[k,s.n]),
  commit:(r,n)=>baukasten.commit(r,n),setBrush:(b,k)=>{baukasten.brush=b;baukasten.brushKind=k;baukasten.strokeStart();},paintCell:(x,y)=>baukasten.paintCell(x,y),
  fixAround:(x,y)=>{if(baukasten.M&&baukasten.inside(x,y)){baukasten.normTile(x,y);baukasten.fixRail(x,y);}},
  lvl:()=>lvl,isCustom:i=>isCustom(i),getText:i=>getText(i),setText:(i,t)=>setText(i,t),
  addCustom:t=>{customs.push(t);saveCustoms();buildNav();return NB+customs.length-1;},markCopy:i=>{if(SAM&&isCustom(i))SAM.markCopy(i-NB);},
  copy:()=>{customs.push(getText(lvl).replace(/^name: (.*)$/m,(m,n)=>`name: ${n} (eigene)`));saveCustoms();buildNav();loadLevel(NB+customs.length-1);},
  load:(i,keep)=>{loadLevel(i,keep);if(keep&&Wd){baukasten.M=baukasten.fromParsed(Wd);baukasten.lastText=getText(i);$("lvtext").value=baukasten.lastText;baukasten.buildBuilder();}},
  parse:t=>parseWorld(t),/* fürs gemeinsame Bauen: auch eine Welt mit Fehlern (z. B. zwei Fahrzeuge am gleichen Start) muss als Änderung ankommen, sonst geht sie verloren */
  model:t=>{try{return baukasten.fromParsed(parseWorld(t));}catch(e){return null;}},
  vehAt:(px,py)=>{if(!Wd||!S)return -1;for(let i=Wd.vehicles.length-1;i>=0;i--){const v=Wd.vehicles[i];if(S[i].gone)continue;let poly;if(S[i].lot){const q=bahnSicht.parkSlot(i);if(!q)continue;poly=[[q.cx-q.w/2,q.cy-q.h/2],[q.cx+q.w/2,q.cy-q.h/2],[q.cx+q.w/2,q.cy+q.h/2],[q.cx-q.w/2,q.cy+q.h/2]];if(px>=poly[0][0]&&px<=poly[1][0]&&py>=poly[0][1]&&py<=poly[2][1])return i;continue;}
    const B=bodyAt(v,S[i].s,S[i].ln||0);if((B.polys||[B.poly]).some(pl=>pl&&inPoly(px,py,pl)))return i;}return -1;},
  vehMenu:(i,e)=>baukasten.vehPop(i,e),
  vehTypes:()=>Object.entries(VT).filter(([,tt])=>!tt.rail).map(([k,tt])=>[k,k==="kies"?"Kiesfahrzeug":tt.n]).concat([["zug","Zug (auf dem Gleis)"]]),
  stampAt:(k,x,y)=>baukasten.stampAt(k,x,y),
  addVehAt:(px,py,key,e)=>{if(key==="zug"){const r=baukasten.addTrain();if(!r.ok)showPruefen([{t:r.msg,kind:"bad"}]);return;}const P=Wd?Object.values(Wd.places).filter(p=>p.kind==="ort"):[];if(P.length<2){say("Zuerst zwei Orte an die Strassen setzen (Pinsel «Ort»).","bad");return;}
    const d=p=>Math.hypot(p.x*T+HT-px,p.y*T+HT-py),srt=P.slice().sort((a,b)=>d(a)-d(b)),from=srt[0].name,to=(srt.find(p=>p.x!==srt[0].x||p.y!==srt[0].y)||srt.find(p=>p.name!==from)||srt[0]).name,n=baukasten.M.vehicles.length;
    const isLine=/bus|tram/.test(key)&&Object.keys(baukasten.M.lines).length;baukasten.M.vehicles.push({key,line:isLine?Object.keys(baukasten.M.lines)[0]:"",person:"Person "+String.fromCharCode(65+n%26),from,to,deadline:baukasten.M.start+15,intent:""});baukasten.commit(true);
    say(`Neues Fahrzeug bei ${from}. Im Fenster Person, Ziel und Zeit einstellen.`,"good");setTimeout(()=>baukasten.vehPop(n,e),50);},
  moveVeh:(i,px,py)=>{const v=baukasten.M.vehicles[i];if(!v||v.line)return;let best=null,bd=1e9;Object.values(Wd.places).forEach(p=>{if(p.kind!=="ort")return;const d=Math.hypot(p.x*T+HT-px,p.y*T+HT-py);if(d<bd){bd=d;best=p;}});
    if(!best||bd>T*1.2){say("Zieh das Fahrzeug zu einem Ort an der Strasse.","bad");return;}if(best.name===v.to){say("Dort ist schon das Ziel.","bad");return;}v.from=best.name;baukasten.commit(true);say(`${v.person} startet jetzt bei ${best.name}.`,"good");},
  select:(x,y)=>{baukasten.brush="select";baukasten.sel=[x,y];baukasten.drawBrushes();baukasten.drawGrid();baukasten.drawInspector();},
  deselect:()=>{baukasten.sel=null;baukasten.drawGrid();baukasten.drawInspector();},
  checklist:()=>{const T=Object.values(baukasten.M.tiles||{});return[["Strasse",T.some(t=>t.type==="strasse")],["2 Orte",(baukasten.M.places||[]).length>=2],["1 Fahrzeug",(baukasten.M.vehicles||[]).length>=1]];},
  setPressed:on=>{/* Im Bau-Modus steht der Baukasten direkt unter der Karte */const ed=$("ed"),mb=$("mapbox");if(on&&ed&&mb){const tb=mb.nextElementSibling&&mb.nextElementSibling.classList.contains("toolbar")?mb.nextElementSibling:mb;tb.after(ed);}},openPanel:()=>{openMenu("ed");},step:()=>baukasten.STEP-1,setStep:n=>baukasten.setStep(n),steps:BSTEPS,
  newEmpty:()=>{$("newLvl").click();},emptyText:()=>TPL_W,
  templates:()=>Array.from({length:NB+customs.length},(_,i)=>[i,(getText(i).match(/^name:\s*(.*)$/m)||[,"Welt "+(i+1)])[1],isCustom(i)?"Meine":"Levels"]),
  newNamed:(name,tpl)=>{let t=tpl==null?TPL_W:getText(tpl);t=/^name:/m.test(t)?t.replace(/^name:.*$/m,"name: "+name):"name: "+name+"\n"+t;newLevel(t);},
  say:(t,k,b)=>say(t,k,b)},OPTS);
BAU.start();

}
