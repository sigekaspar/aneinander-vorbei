/* Spielart «Die Kachelwelt» (Version 2 und 4) auf dem neuen Zeichenstift.
   Erzeugt von tools/port-welt.py aus der bewährten Oberfläche; die Regeln kommen unverändert aus engine/welt.js. */
import * as E from "../engine/welt.js";
import { LEVELS, CUSTOM_TEMPLATE } from "../levels/welt.js";
import { meine } from "../meine.js";
import { sammlung, autor } from "../sammlung.js";
import { zebra, person, rock, ship, openBridge, warnMark, DYN_NAME, speech } from "../draw/dyn.js";
import * as CHAT from "../chat.js";
import { drawStadt } from "../draw/stadt.js";
import { pop as BPOP, closePop as BPOPX } from "../baunet.js";
import { pen, vehicleTop, PCOL, ROAD as ROADC, tree as penTree, place as penPlace } from "../draw/pen.js";
import { shell, levelSelect, miniVehicle as uiMini } from "../ui.js";
import { createNet } from "../net.js";
import * as AU from "../engine/auftrag.js";
import { openCards } from "../levelcards.js";
import { LERN_WELT } from "../levels/lernpfad.js";
import { createCockpit } from "../cockpit.js";
import { attachWeltBau, drawPics, picLines } from "../weltbau.js";
const {trainRun,trainDep,blauFelder,blauZone,solve,newNpc,npcSpawn,npcPlan,npcApply,npcPos,npcActive,TILE,STREETS,VT,DIR,OPP,RIGHTOF,parseWorld,bodyAt,newStates,allowed,simulate,applyMove,rightOfWay,armKind,sample,lane,fmtTime,ticksOf,posAt,tileAt,lanesAt,obstF,INSEL,ENG,trainS,trainsAt,closedCrossings,railArms,clearedMask,clearsBlock,BUSW,moveDir,touch,widthAt,edgeKind}=E;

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
document.getElementById("bauslot").innerHTML="<details class=\"box bau\" id=\"ed\">\n      <summary class=\"hand\">Baukasten: Welt bauen</summary>\n      <div id=\"edlocked\"><p class=\"hintline\">Die eingebauten Welten bleiben, wie sie sind. Beginne eine neue, leere Welt oder kopiere diese.</p>\n        <div class=\"palette\"><button type=\"button\" onclick=\"document.getElementById('newLvl').click()\">+ Neue leere Welt</button><button type=\"button\" id=\"copyLvl\">Diese Welt als Vorlage kopieren</button></div></div>\n      <div id=\"edbox\" data-step=\"1\">\n        <div class=\"bausteps\" id=\"bSteps\" role=\"tablist\"></div>\n        <div class=\"bauhead\"><button type=\"button\" id=\"undoB\">↶ Rückgängig</button><button type=\"button\" id=\"redoB\">↷ Wiederholen</button><span class=\"sp\"></span><button type=\"button\" id=\"newLvl\">+ Neue leere Welt</button><button type=\"button\" id=\"randWorld\">⚄ Zufallswelt</button><button type=\"button\" id=\"delLvl\">Welt löschen</button></div>\n        <section data-st=\"1\">\n          <p class=\"hintline\">Stufe 1: Auf der Karte malen, wo Strassen sind und wo Landschaft. Eine Kachel antippen: Form, Strassenart und Besonderes einstellen. Die Form der Strassen entsteht von selbst.</p>\n          <div class=\"frow\"><span class=\"lab\">Grösse</span><span class=\"step\"><button type=\"button\" id=\"bColsM\" aria-label=\"schmaler\">−</button><b id=\"bCols\"></b><button type=\"button\" id=\"bColsP\" aria-label=\"breiter\">+</button></span> breit\n            <span class=\"step\"><button type=\"button\" id=\"bRowsM\" aria-label=\"weniger hoch\">−</button><b id=\"bRows\"></b><button type=\"button\" id=\"bRowsP\" aria-label=\"höher\">+</button></span> hoch</div>\n        </section>\n        <section data-st=\"2\"><p class=\"hintline\">Stufe 1: Auf der Karte eine Kachel antippen. Hier stellst du Form, Strassenart und Besonderes ein. Mit «Strassenart malen» färbst du viele Kacheln auf einmal.</p></section>\n        <section data-st=\"3\"><p class=\"hintline\">Stufe 2: Orte an die Strassen setzen (auf der Karte), dann Fahrzeuge dazunehmen und sagen, wer von wo nach wo fährt und bis wann. Fahrzeuge auf der Karte antippen zum Ändern, ziehen zum Verschieben.</p></section>\n        <section data-st=\"4\"><p class=\"hintline\">Stufe 3 (freiwillig): Kreuzung antippen für Vortritt und Stopp-Tafeln. Wer sie weglässt, fährt mit Rechtsvortritt und den Tafeln, die das Spiel selbst setzt. Unten: Züge, Sperrungen und die Geschichte.</p></section>\n        <div class=\"insp\" id=\"bInsp\" data-st=\"2 3 4\"></div>\n        <section data-st=\"3\">\n          <h3>Orte und Haltestellen</h3>\n          <div class=\"rows\" id=\"bPlaces\"></div>\n          <h3>Fahrzeuge</h3>\n          <div class=\"palette\" id=\"bVehPal\"></div>\n          <div class=\"vlist\" id=\"bVehs\"></div>\n          <h3>Linien (Bus, Tram)</h3>\n          <div class=\"palette\"><button type=\"button\" id=\"addLine\">+ Linie</button></div>\n          <div class=\"vlist\" id=\"bLines\"></div>\n        </section>\n        <section data-st=\"4\">\n          <div class=\"vlist\" id=\"bTimes\" hidden></div>\n          <h3>Züge</h3>\n          <p class=\"hintline\">Ein Zug braucht ein Gleis von Kartenrand zu Kartenrand (Stufe 1).</p>\n          <div class=\"palette\"><button type=\"button\" id=\"addTrain\">+ Zug</button></div>\n          <div class=\"vlist\" id=\"bTrains\"></div>\n          <h3>Geschichte</h3>\n          <div class=\"flevel\">\n            <div class=\"frow\"><label for=\"bName\">Name</label><input id=\"bName\"></div>\n            <div class=\"frow\"><label for=\"bStart\">Startzeit</label><select id=\"bStart\"></select></div>\n            <div class=\"frow wide\"><label for=\"bStory\">Geschichte</label><textarea id=\"bStory\" rows=\"3\"></textarea></div>\n            <div class=\"frow wide\"><label for=\"bOutro\">Wenn alle Pläne klappen</label><textarea id=\"bOutro\" rows=\"2\"></textarea></div>\n          </div>\n          <details style=\"margin-top:14px;padding:0;background:none\">\n            <summary style=\"font-size:18px\">Für Profis: als Text bearbeiten oder weitergeben</summary>\n            <textarea id=\"lvtext\" spellcheck=\"false\" aria-label=\"Welt als Text\"></textarea>\n            <div class=\"edrow\"><button id=\"edtry\">Text übernehmen</button><button id=\"edcopy\">Text kopieren</button><span id=\"edstate\" role=\"status\"></span></div>\n          </details>\n        </section>\n      </div>\n      <ul id=\"ederr\" hidden></ul>\n    </details>";
let curText="";
let CKo=null,VIEWQ=null,BAU=null,gPics=null,MEINE=null,SAM=null;
const G={kind:"welt",
  vehicles:()=>Wd?Wd.vehicles:[],color:i=>pcol(Wd.vehicles[i].pi),sig:()=>lvl+"|"+curText+"|"+trafficOn,
  snapshot:()=>({name:Wd.name,lvl,text:curText,start:Wd.start,S,N:NST,tOn:trafficOn,plan,planLn,round,tries,finished,arrivedAt,warned}),
  apply(m,o={}){if(!m)return;
    if(m.text!==curText||(m.tOn!==false)!==trafficOn){const P=parseWorld(m.text);if(P.errors.length)return;Wd=P;trafficOn=m.tOn!==false;if(!trafficOn)Wd.traffic=[];lvl=m.lvl;curText=m.text;
      $("lvname").textContent=Wd.name;$("story").textContent=Wd.story||"";$("story").hidden=!Wd.story;buildMap();buildCards();fitZoom();trafficUi();
      if($("lvsel"))$("lvsel").value=String(lvl);}
    const same=m.round===round&&plan&&plan.length===m.plan.length,keep=same?plan.slice():null,keepL=same?planLn.slice():null;
    holdPos=holdTr=holdOv=holdNpc=null;S=m.S;plan=m.plan.slice();planLn=(m.planLn||plan.map(()=>0)).slice();round=m.round;NST=m.N||newNpc(Wd);refreshNpc();tries=m.tries||0;finished=!!m.finished;arrivedAt=m.arrivedAt||Wd.vehicles.map(()=>null);warned=!!m.warned;history=[];
    if(keep&&o.keepMine)plan.forEach((_,i)=>{if(o.keepMine(i)){plan[i]=keep[i];planLn[i]=keepL[i];}});
    if(!same)fx=[];update();},
  setPlanRemote(i,v,ln){if(!Wd.vehicles[i])return;const list=allowed(Wd,Wd.vehicles[i],S[i],warned).list;plan[i]=list.includes(v)?v:list.reduce((b,s)=>Math.abs(s-v)<Math.abs(b-v)?s:b,list[0]);planLn[i]=ln||0;update();},
  planOf:i=>({v:plan[i],ln:planLn[i]}),planNow:()=>({sp:plan.slice(),lp:planLn.slice()}),
  runMove(sp,lp,remote){if(anim||finished)return;if(remote){plan=sp.slice();planLn=(lp||sp.map(()=>0)).slice();}runMove(sp,lp);},
  busy:()=>!!anim,say:(t,k)=>say(t,k),update:()=>update(),loadDefault:()=>loadLevel(0),onView(v,r){VIEWQ=[v,r];if(CKo)CKo.setView(v,r);},
  trafficOn:()=>trafficOn,setTraffic(on){trafficOn=on;trafficUi();loadLevel(lvl);}};
const NET=createNet(G);
G.chat=(i,t)=>CHAT.sayFrom(i,t);
/* Wegwahl: an der nächsten Kreuzung einen anderen Weg nehmen */
const RTC={};
function routeAlts(i){const st=S[i],k=Wd.vehicles[i].route.goalS+"|"+st.s.toFixed(2)+"|"+round;if(RTC[i]&&RTC[i].k===k)return RTC[i].a;const a=E.routeAlternatives(Wd,Wd.vehicles[i],st);RTC[i]={k,a};return a;}
const DIRDE={N:"nach oben",S:"nach unten",E:"nach rechts",W:"nach links"};
function switchRoute(i,want){const a=routeAlts(i),c=want?a.find(q=>q.d===want):a[0];if(!c)return null;const v=Wd.vehicles[i];E.useRoute(v,c.route);delete RTC[i];
  say(`${v.person} biegt an der Kreuzung ${E.kachelName(c.at.x,c.at.y)} ${DIRDE[c.d]} ab${c.extra>0?` (Umweg: ${c.extra} Felder)`:c.extra<0?` (${-c.extra} Felder kürzer)`:""}.`,"good");update();return c.d;}
G.route=(i,d)=>{switchRoute(i,d);};CHAT.onChange(()=>{if(!anim)update();});
const sendChat=(i,t)=>{CHAT.sayFrom(i,t);NET.chat(i,t);};
const canCtl=i=>NET.canCtl(i),netUpdate=()=>NET.update(),netPlan=i=>NET.plan(i),netReady=()=>NET.go(),netSend=m=>{if(m&&m.type==="warn")NET.warn();},netAfterAnim=()=>NET.afterAnim(),renderNetPanel=()=>{};
const netBoot=()=>NET.boot();
const NS="http://www.w3.org/2000/svg";
const svg=document.getElementById("map");
let rc=pen(svg);
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
const C={};
function readColors(){Object.assign(C,{paper:"#ffffff",npc:"#ffffff",grid:"#e4e4e4",grid2:"#d0d0d0",pencil:"#1d1d1d",light:"#bdbdbd",water:"#8fd0ff",lawn:"#bfeaa8",ink:"#1d1d1d",muted:"#666",yellow:"#ffd23a",
  p1:PCOL[0],p2:PCOL[1],p3:PCOL[2],p4:PCOL[3],alert:"#cf2059",ok:"#2c8549",window:"#e8f4ff",red:"#e5372a",sign:"#ffffff"});}
readColors();
const pcol=i=>[C.p1,C.p2,C.p3,C.p4][i%4];
const pvar=i=>["--p1","--p2","--p3","--p4"][i%4];
const el=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e;};
const put=(n,p)=>{p.appendChild(n);return n;};
const $=id=>document.getElementById(id);
const h=(tag,attrs,html)=>{const e=document.createElement(tag);for(const k in attrs||{})e.setAttribute(k,attrs[k]);if(html!=null)e.innerHTML=html;return e;};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const STREET_INFO={
  hauptstrasse:"Die Hauptstrasse führt durchs Dorf, bis 60 km/h. Zwei Busse kreuzen sich. Sie kann eine Busspur haben.",
  dorfstrasse:"Die Dorfstrasse läuft zwischen Häusern, bis 50 km/h. Zwei Busse kreuzen sich knapp. Sie kann eine Busspur haben.",
  quartierstrasse:"Die Quartierstrasse hat keine Mittellinie, bis 30 km/h. Zwei Autos kommen aneinander vorbei, Bus und Auto nicht.",
  gasse:"Die Gasse ist alt und eng. Nur ein Fahrzeug hat Platz, Velo und Auto passen gerade noch nebeneinander.",
  kiesweg:"Der Kiesweg ist schmal, bis 20 km/h. Nur ein Auto hat Platz. Velo und Töff kreuzen sich gerade noch.",
  "brücke":"Die alte Brücke über den Bach ist einspurig. Velo und Auto passen nebeneinander, zwei Autos nicht."};
const kindOf=n=>{n=n.toLowerCase();return /bahnhof/.test(n)?"bahnhof":/lädeli|laden|migros|bäck/.test(n)?"laden":/schul/.test(n)?"schule":/sport/.test(n)?"sport":/grosi|oma|opa/.test(n)?"grosi":/baustelle|bau/.test(n)?"bau":/kies/.test(n)?"kies":/spital/.test(n)?"spital":/post/.test(n)?"post":"haus";};
let customs=[];
try{const s=JSON.parse(localStorage.getItem("av4-custom")||"null");if(Array.isArray(s))customs=s.filter(t=>typeof t==="string"&&t.trim()!==CUSTOM_TEMPLATE.trim());}catch(e){}
const saveCustoms=()=>{if(SAM)SAM.changed();try{localStorage.setItem("av4-custom",JSON.stringify(customs));}catch(e){try{say("Der Speicher dieses Browsers ist voll. Alte eigene Welten oder Zeichnungen löschen, oder die Welt als Text sichern.","bad");}catch(x){}}};
const LV=AUF?[AU.AUFTRAG_TEXT]:LERN_WELT.concat(LEVELS);
const NB=LV.length,getText=i=>i<NB?LV[i]:customs[i-NB],setText=(i,t)=>{if(i>=NB){customs[i-NB]=t;saveCustoms();if(BAU)BAU.onSetText(i,t);}},isCustom=i=>i>=NB;
let karo=false;
let showGrid=false;
let JB=null;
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


/* ---------- Zeichnen: Hilfen ---------- */
let seedN=1;const sd=()=>seedN++;
const P=x=>({stroke:C.pencil,strokeWidth:1,roughness:.3,bowing:.35,seed:sd(),...x});
const PF=x=>P({fill:C.light,fillStyle:"hachure",hachureGap:2.4,fillWeight:1.2,...x});
const R=(n,g)=>put(n,g);
function win(g,x,y,w,hh){R(rc.rectangle(x,y,w,hh,P()),g);R(rc.line(x+w/2,y,x+w/2,y+hh,P({strokeWidth:.4})),g);R(rc.line(x,y+hh/2,x+w,y+hh/2,P({strokeWidth:.4})),g);}
function fence(g,x0,x1,y){R(rc.line(x0,y-4,x1,y-4,P({strokeWidth:.4})),g);for(let x=x0;x<=x1;x+=5)R(rc.line(x,y,x,y-6,P({strokeWidth:.4})),g);}
/* Orte von oben gesehen. Box 100 x 60 ab (x,y). up=true: Strasse liegt oberhalb der Box */
function scallop(cx,cy,r,n,rot){let d="";for(let k=0;k<n;k++){const a0=rot+k/n*Math.PI*2,a1=rot+(k+1)/n*Math.PI*2,am=(a0+a1)/2;
  const p0=[cx+Math.cos(a0)*r,cy+Math.sin(a0)*r],p1=[cx+Math.cos(a1)*r,cy+Math.sin(a1)*r],c=[cx+Math.cos(am)*r*1.28,cy+Math.sin(am)*r*1.28];
  d+=(k?"":`M${p0[0].toFixed(1)} ${p0[1].toFixed(1)}`)+` Q${c[0].toFixed(1)} ${c[1].toFixed(1)} ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`;}return d+"Z";}
function hipRoof(g,x,y,w,hh,face){R(rc.rectangle(x,y,w,hh,P({fill:C.paper,fillStyle:"solid"})),g);
  const m=hh/2,a=[x+m,y+m],b=[x+w-m,y+m];R(rc.line(a[0],a[1],b[0],b[1],P()),g);
  [[x,y,a],[x,y+hh,a],[x+w,y,b],[x+w,y+hh,b]].forEach(([px,py,q])=>R(rc.line(px,py,q[0],q[1],P({strokeWidth:.45})),g));
  const pts=face==="down"?[[x,y+hh],[a[0],a[1]],[b[0],b[1]],[x+w,y+hh]]:[[x,y],[a[0],a[1]],[b[0],b[1]],[x+w,y]];
  R(rc.polygon(pts,PF({stroke:"none",hachureAngle:0,hachureGap:2.2})),g);}
function pathTo(g,cx,from,to){R(rc.line(cx-4,from,cx-4,to,P({strokeWidth:.45})),g);R(rc.line(cx+4,from,cx+4,to,P({strokeWidth:.45})),g);
  for(let yy=Math.min(from,to)+4;yy<Math.max(from,to);yy+=5)R(rc.line(cx-4,yy,cx+4,yy,P({strokeWidth:.3})),g);}
function gardenFence(g,x,y,w,hh){el("rect",{x,y,width:w,height:hh,fill:"none",stroke:C.pencil,"stroke-width":.4,"stroke-dasharray":"1.5 2"},g);}
function drawPlace(g,kind,x,y,up){penPlace(g,kind,x,y,up);}
function tree(g,x,cy,kind,s){penTree(g,x,cy,s||1,kind===1?1:0);}
/* ---------- Fahrzeuge ---------- */
const VCACHE=new Map();
function drawVehicle(parent,v,B,seed,opt={}){
  const col=opt.color||pcol(v.pi),dx=opt.dx||0;
  if(opt.ghost){const g=el("g",{transform:`translate(${(B.cx+Math.cos(B.ang)*dx).toFixed(2)},${(B.cy+Math.sin(B.ang)*dx).toFixed(2)}) rotate(${(B.ang*180/Math.PI).toFixed(2)})`},parent);
    el("rect",{x:-v.L/2,y:-v.W/2,width:v.L,height:v.W,rx:3,fill:"none",stroke:opt.bad?C.alert:col,"stroke-width":1,"stroke-dasharray":"3 2.5"},g);return g;}
  const parts=B.parts&&B.parts.length>1?B.parts:[{cx:B.cx,cy:B.cy,ang:B.ang,Lp:v.L+3}],n=parts.length,G=el("g",{},parent);
  const kseg="seg";
  parts.forEach((Pt,k)=>{const id=(v.npc?"n":v.key==="zug"?"z":"p")+(v.id??v.label)+"|"+k+"|"+col+"|"+(opt.mini?1:0);let g=VCACHE.get(id);
    if(!g){const len=n>1?Pt.Lp-3:v.L;g=el("g",{});vehicleTop(g,n>1?kseg:v.key,len,v.W,col,{line:k===0&&v.line?(v.line.name||v.line):null,person:col,first:k===0,last:k===n-1,cab2:v.key!=="gelenkbus"});VCACHE.set(id,g);}
    const cx=Pt.cx+Math.cos(B.ang)*dx,cy=Pt.cy+Math.sin(B.ang)*dx;g.setAttribute("transform",`translate(${cx.toFixed(2)},${cy.toFixed(2)}) rotate(${(Pt.ang*180/Math.PI).toFixed(2)})`);
    G.appendChild(g);if(k>0){const pv=parts[k-1];el("circle",{cx:(pv.r.x+Pt.f.x)/2,cy:(pv.r.y+Pt.f.y)/2,r:v.key==="gelenkbus"?4:3,fill:C.pencil},G);}});
  G.querySelectorAll(".blau").forEach(b=>b.setAttribute("fill",Math.floor(performance.now()/260)%2?"#3a7bff":"#ffffff"));
  return G;}

/* ---------- Mini-Fahrzeug ---------- */
function miniVehicle(key,pi,maxW){const t=VT[key];return uiMini(key,t.L,t.W,pcol(pi));}
/* ---------- Welt laden ---------- */
/* Aufträge: Auswahl der Fahrzeuge und Aufträge (bleibt im Browser gespeichert) */
const AUSEL_ALL={typen:["pizza","taxi","paket"],jobs:null};
let auSel=AUSEL_ALL;try{const q=JSON.parse(localStorage.getItem("av-auftrag-wahl")||"null");if(q&&Array.isArray(q.typen)&&q.typen.length)auSel=q;}catch(e){}
const levelText=i=>AUF?AU.filterText(getText(i),auSel):getText(i);
function loadLevel(i,keep){
  if(MEINE&&!keep&&i!==lvl)MEINE.autosave();
  const P=parseWorld(levelText(i));showErrors(P.errors);
  lvl=i;curText=getText(i);if(!keep)$("lvtext").value=getText(i);
  if($("lvsel"))$("lvsel").value=String(i);
  syncBuilder(P,keep);
  if(P.errors.length){say("In dieser Welt passt noch etwas nicht. Im Bau-Modus (✎ Bauen) steht, was.","bad");return false;}
  holdPos=holdTr=holdOv=holdNpc=null;Wd=P;if(!trafficOn)Wd.traffic=[];S=newStates(Wd);NST=npcSpawn(Wd,S,newNpc(Wd),Wd.start);refreshNpc();plan=Wd.vehicles.map(()=>0);planLn=Wd.vehicles.map(()=>0);warned=false;round=0;tries=0;history=[];finished=false;anim=null;fx=[];arrivedAt=Wd.vehicles.map(()=>null);
  if(AUF){JB=AU.newJobs(Wd,auUntil(),auSel);AU.prepare(Wd,JB);S=S.map((q,k)=>Wd.vehicles[k].job==null?{...q,arrived:true}:q);}
  $("lvname").textContent=Wd.name;$("story").textContent=Wd.story||"";$("story").hidden=!Wd.story;
  buildMap();buildCards();if(typeof drawDrivers==="function")drawDrivers();if(keep)setZoom(zoom);else fitZoom();
  say("");
  update();if(MEINE&&!keep&&!AUF)MEINE.offer();return true;}

/* ---------- Kacheln zeichnen ---------- */
const T=TILE,HT=TILE/2;
let hash=(x,y,k)=>{let h=(x*73856093)^(y*19349663)^(k*83492791);h=(h^(h>>>13))*1274126177;return((h^(h>>>16))>>>0)/4294967296;};
function axisOf(t){if(t.arms.length!==2)return null;const [a,b]=t.arms;if(OPP[a]!==b)return null;return(a==="W"||a==="E")?"EW":"NS";}
function halfAt(t,u){// u 0..150 entlang der Achse von W bzw. N
  const w=STREETS[t.kind].w;if(!t.to)return w/2;const wb=STREETS[t.to].w,q=Math.max(0,Math.min(1,(u-65)/20));return(w+(wb-w)*q)/2;}
function bayAt(u){if(u>=25&&u<45)return(u-25)/20*30;if(u>=45&&u<=105)return 30;if(u>105&&u<=125)return(1-(u-105)/20)*30;return 0;}
function freeBands(t){// freie Flächen in Kachel für Ort/Deko
  const x0=t.x*T,y0=t.y*T,h=STREETS[t.kind].w/2,ax=axisOf(t),b={};
  if(ax==="EW"){b.N=[x0+6,y0+4,T-12,HT-h-8-(t.bay==="N"?30:0)];b.S=[x0+6,y0+HT+h+4+(t.bay==="S"?30:0),T-12,HT-h-8-(t.bay==="S"?30:0)];}
  else if(ax==="NS"){b.W=[x0+4,y0+6,HT-h-8-(t.bay==="W"?30:0),T-12];b.E=[x0+HT+h+4+(t.bay==="E"?30:0),y0+6,HT-h-8-(t.bay==="E"?30:0),T-12];}
  return b;}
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
function waterCurve(g,x0,y0,axis,w){const ns=axis[0],ew=axis[1],cx=x0+(ew==="E"?T:0),cy=y0+(ns==="S"?T:0);
  const a1=Math.atan2((ns==="N"?y0:y0+T)-cy,x0+HT-cx),a2=Math.atan2(y0+HT-cy,(ew==="E"?x0+T:x0)-cx);let da=a2-a1;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;
  const pts1=[],pts2=[],n=24;for(let k=0;k<=n;k++){const a=a1+da*k/n,wa=Math.sin((x0+y0+k*6)/13)*3,wb=Math.sin((x0+y0+k*6)/11+1)*3,r1=HT-w/2+wa,r2=HT+w/2+wb;
    pts1.push([cx+Math.cos(a)*r1,cy+Math.sin(a)*r1]);pts2.push([cx+Math.cos(a)*r2,cy+Math.sin(a)*r2]);}
  const f=a=>a.map(p=>p.map(q=>q.toFixed(1)).join(",")).join(" ");
  el("polygon",{points:f(pts1.concat(pts2.slice().reverse())),fill:C.water},g);
  [pts1,pts2].forEach(p=>el("polyline",{points:f(p),fill:"none",stroke:C.pencil,"stroke-width":.5},g));
  for(let k=1;k<5;k++){const a=a1+da*k/5,r=HT+((k*13)%30)-15,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;el("path",{d:`M${x-6} ${y} q3 -2.5 6 0 t6 0`,fill:"none",stroke:C.pencil,"stroke-width":.4},g);}}
function water(g,x0,y0,axis,w){if(axis.length===2&&axis!=="NS"&&axis!=="EW")return waterCurve(g,x0,y0,axis,w);const pts1=[],pts2=[];
  for(let u=-2;u<=T+2;u+=4){const a=Math.sin((x0+y0+u)/13)*3,b=Math.sin((x0+y0+u)/11+1)*3;
    if(axis==="NS"){pts1.push([x0+HT-w/2+a,y0+u]);pts2.push([x0+HT+w/2+b,y0+u]);}else{pts1.push([x0+u,y0+HT-w/2+a]);pts2.push([x0+u,y0+HT+w/2+b]);}}
  const f=a=>a.map(p=>p.map(n=>n.toFixed(1)).join(",")).join(" ");
  el("polygon",{points:f(pts1.concat(pts2.slice().reverse())),fill:C.water},g);
  [pts1,pts2].forEach(p=>el("polyline",{points:f(p),fill:"none",stroke:C.pencil,"stroke-width":.5},g));
  for(let k=0;k<5;k++){const u=15+k*28,o=((k*17)%Math.max(8,w-20))-w/2+10;const [x,y]=axis==="NS"?[x0+HT+o,y0+u]:[x0+u,y0+HT+o];
    el("path",{d:axis==="NS"?`M${x} ${y} q3 -2.5 6 0 t6 0`:`M${x} ${y} q3 -2.5 6 0 t6 0`,fill:"none",stroke:C.pencil,"stroke-width":.4},g);}}
function signStop(g,x,y){const r=7,p=[];for(let k=0;k<8;k++){const a=Math.PI/8+k*Math.PI/4;p.push([x+Math.cos(a)*r,y+Math.sin(a)*r]);}
  el("polygon",{points:p.map(q=>q.join(",")).join(" "),fill:C.red,stroke:C.pencil,"stroke-width":.4},g);el("text",{x,y:y+2,"text-anchor":"middle","font-size":4.3,"font-weight":700,fill:"#fff","font-family":"sans-serif"},g).textContent="STOP";}
function signYield(g,x,y){el("polygon",{points:`${x-8},${y-6} ${x+8},${y-6} ${x},${y+8}`,fill:"#fff",stroke:C.red,"stroke-width":2.2,"stroke-linejoin":"round"},g);}
function signPrio(g,x,y){el("rect",{x:x-5,y:y-5,width:10,height:10,transform:`rotate(45 ${x} ${y})`,fill:C.yellow,stroke:"#fff","stroke-width":1.4},g);el("rect",{x:x-5.6,y:y-5.6,width:11.2,height:11.2,transform:`rotate(45 ${x} ${y})`,fill:"none",stroke:C.pencil,"stroke-width":.4},g);}
function signSpeed(g,x,y,v){el("circle",{cx:x,cy:y,r:8,fill:C.sign,stroke:C.red,"stroke-width":2},g);el("text",{x,y:y+3.2,"text-anchor":"middle",class:"hand","font-size":8.5,"font-weight":700,fill:"#222"},g).textContent=v;}
function armPoint(t,d,inward,lateralSide,lat){const c=[t.x*T+HT,t.y*T+HT],m=[c[0]+DIR[d][0]*HT,c[1]+DIR[d][1]*HT],s=DIR[lateralSide];
  return[m[0]-DIR[d][0]*inward+s[0]*lat,m[1]-DIR[d][1]*inward+s[1]*lat];}
let gLot=null;
let placedBands=new Set(),usedTiles=new Set(),ortRects=[];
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
  drawRailStatic(gF,gL,gS);
  gF.querySelectorAll(".road").forEach(r=>r.addEventListener("click",e=>{const t=tileAt(Wd,...r.dataset.t.split(",").map(Number));if(!t)return;
    say(STREET_INFO[t.kind]+(t.arms.length>=3?(t.regel==="frei"?" Diese Kreuzung hat keine feste Regel: absprechen.":" Hier gilt: "+(Object.keys(t.signs).length?"Tafeln beachten, sonst Rechtsvortritt.":"Rechtsvortritt.")):""));}));
  // Orte und Haltestellen
  Object.values(Wd.places).forEach(p=>{const t=tileAt(Wd,p.x,p.y);if(!t||t.type!=="strasse")return;
    if(p.kind==="ort"){const nx0=p.x+DIR[p.side][0],ny0=p.y+DIR[p.side][1],pp=Wd.tiles[nx0+","+ny0];
      if(pp&&pp.type==="parkplatz"){const X=nx0*T+HT,Y=ny0*T+HT-HT+16;el("text",{x:X,y:Y+(p.side==="N"?T-30:0),"text-anchor":"middle",class:"hand","font-size":12,fill:C.ink,stroke:C.paper,"stroke-width":3,"paint-order":"stroke"},gP).textContent=p.name;return;}
      /* Orte am Strassenrand, klein wie die Häuser der Stadtkachel. Mehrere an derselben Stelle stehen nebeneinander. */
      const grp=Object.values(Wd.places).filter(q=>q.kind==="ort"&&!q.auto&&q.x===p.x&&q.y===p.y&&q.side===p.side),gi=grp.indexOf(p),gn=grp.length;
      /* Der Ort gehört zur Strassenkachel: im Streifen zwischen Strassenrand und Kachelrand */
      let b=freeBands(t)[p.side];if(!b&&!t.arms.includes(p.side)){const h=STREETS[t.kind].w/2,x0=t.x*T,y0=t.y*T,D=HT-h-8;if(D>8)b={N:[x0+6,y0+4,T-12,D],S:[x0+6,y0+T-4-D,T-12,D],W:[x0+4,y0+6,D,T-12],E:[x0+T-4-D,y0+6,D,T-12]}[p.side];}
      if(b){placedBands.add(p.x+","+p.y+","+p.side);ortRects.push(b);}
      if(!b){/* kein Platz: Fähnchen am Strassenrand, damit der Ort trotzdem sichtbar ist */const cx0=p.x*T+HT+DIR[p.side][0]*(HT-10),cy0=p.y*T+HT+DIR[p.side][1]*(HT-10)+gi*12-(gn-1)*6;
        el("circle",{cx:cx0,cy:cy0,r:5,fill:"#e8414f",stroke:C.ink,"stroke-width":1.2},gP);el("text",{x:cx0+8,y:cy0+4,class:"hand","font-size":10,fill:C.ink,stroke:C.paper,"stroke-width":2.8,"paint-order":"stroke"},gP).textContent=p.name;return;}
      const landscape=p.side==="N"||p.side==="S";if(gn>1){if(landscape){const w=b[2]/gn;b=[b[0]+gi*w,b[1],w,b[3]];}else{const h=b[3]/gn;b=[b[0],b[1]+gi*h,b[2],h];}}
      const g=el("g",{},gP),bw=landscape?b[2]:b[3],bh=landscape?b[3]:b[2],k=Math.min(.62,bw/100,(bh-12)/60)*.95;
      const cx=b[0]+b[2]/2,cy=b[1]+b[3]/2,rot={S:0,N:0,E:-90,W:90}[p.side],near=({N:1,S:-1,E:-1,W:1})[p.side]*(bh/2-30*k-2);
      const hx=landscape?cx:cx+near,hy=landscape?cy+near:cy;
      const inner=el("g",{transform:`translate(${hx},${hy}) rotate(${rot}) scale(${k}) translate(-50,-30)`},g);drawPlace(inner,kindOf(p.name),0,0,p.side!=="N");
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
  all.forEach(t=>{if(t.type==="strasse"){const B=freeBands(t);Object.entries(B).forEach(([sd,b])=>{if(placedBands.has(t.x+","+t.y+","+sd))return;if(b[2]<16||b[3]<16)return;
        const n=Math.floor((Math.max(b[2],b[3]))/42);for(let k=0;k<n;k++){if(hash(t.x,t.y,k+sd.charCodeAt(0))<.45)continue;
          const along=(k+.5)/n,x=b[2]>b[3]?b[0]+b[2]*along:b[0]+b[2]/2,y=b[2]>b[3]?b[1]+b[3]/2:b[1]+b[3]*along;tree(gD,x,y,Math.floor(hash(k,t.x,t.y)*3),Math.min(1,Math.min(b[2],b[3])/30));}});
      if(t.arms.length!==2||axisOf(t)===null){const h=Math.max(...t.arms.map(d=>STREETS[armKind(t,d)].w/2)),c=HT-h;if(c>22)[[0,0],[1,0],[0,1],[1,1]].forEach(([i,j],k)=>{const free=!t.arms.includes(j?"S":"N")||!t.arms.includes(i?"E":"W")||t.arms.length>=3;
        if(hash(t.x,t.y,k+9)<.5)tree(gD,t.x*T+(i?T-c/2:c/2),t.y*T+(j?T-c/2:c/2),Math.floor(hash(k,t.y,t.x)*3),.9);});}}
    else if(t.type==="gleis"){if(!t.station)for(let k=0;k<2;k++){if(hash(t.x,t.y,k+21)<.5)continue;const ns=t.arms.includes("N")&&t.arms.includes("S"),ew=t.arms.includes("E")&&t.arms.includes("W");if(!ns&&!ew)continue;
        const o=(k?1:-1)*48,u=30+hash(t.y,t.x,k)*90;tree(gD,ns?t.x*T+HT+o:t.x*T+u,ns?t.y*T+u:t.y*T+HT+o,Math.floor(hash(k,t.x,t.y)*3),.9);}}
    else if(t.type==="berg"){drawBerg(gD,t.x*T,t.y*T);CK_PL.push({g:gD,kind:"berg",x:t.x,y:t.y,tile:true});}
    else if(t.type==="parkplatz")drawParkplatz(gD,t);
    else if(t.type==="stadt"){drawStadt(el,gD,t.x,t.y,C.pencil);CK_PL.push({g:gD,kind:"stadt",x:t.x,y:t.y,tile:true});}
    else if(t.type==="wald"){/* dichter Wald: 5 × 5 Bäume, leicht verschoben */for(let a=0;a<5;a++)for(let b=0;b<5;b++){const k=a*5+b,tx=t.x*T+17+a*29+(hash(t.x,t.y,k)-.5)*16,ty=t.y*T+19+b*28+(hash(t.y,t.x,k+3)-.5)*14;if(inOrt(tx,ty))continue;tree(gD,tx,ty,hash(k,t.y,2)<.75?1:0,.95+hash(t.x,k,4)*.3);}}
    else if(t.type!=="wasser"){const n=t.type==="park"?5:3;for(let k=0;k<n;k++){const tx=t.x*T+20+hash(t.x,t.y,k)*110,ty=t.y*T+20+hash(t.y,t.x,k+3)*110;if(inOrt(tx,ty))continue;tree(gD,tx,ty,t.type==="wald"?1:Math.floor(hash(k,t.x,1)*3),1.1);}}});
  for(let x=0;x<Wd.cols;x++)for(let y=0;y<Wd.rows;y++)if(!Wd.tiles[x+","+y]&&!usedTiles.has(x+","+y)){for(let k=0;k<3;k++)if(hash(x,y,k)<.55)tree(gD,x*T+25+hash(x,y,k+5)*100,y*T+25+hash(y,x,k+7)*100,Math.floor(hash(k,x,y)*3),1);}
  // Ziele
  Wd.vehicles.forEach(v=>{const c=pcol(v.pi),p=sample(v.route,v.goal),q=lane(v,p),nx=-p.ty,ny=p.tx;
    el("line",{x1:q.x-nx*12,y1:q.y-ny*12,x2:q.x+nx*12,y2:q.y+ny*12,stroke:c,"stroke-width":1.3,"stroke-dasharray":"3 2"},gS);
    const fx_=q.x+nx*14,fy_=q.y+ny*14;el("line",{x1:fx_,y1:fy_,x2:fx_,y2:fy_-12,stroke:C.pencil,"stroke-width":.6},gS);el("polygon",{points:`${fx_},${fy_-12} ${fx_+9},${fy_-9} ${fx_},${fy_-6}`,fill:c,stroke:C.pencil,"stroke-width":.4},gS);});
  const clip=el("clipPath",{id:"mapclip"},defs);el("rect",{x:0,y:0,width:Wd.cols*T,height:Wd.rows*T},clip);
  gPlan=el("g",{},svg);gGhost=el("g",{},svg);gBlk=el("g",{},svg);gBar=el("g",{},svg);gNpcG=el("g",{"clip-path":"url(#mapclip)"},svg);gNpc=el("g",{"clip-path":"url(#mapclip)"},svg);gVeh=el("g",{id:"gveh"},svg);gTrain=el("g",{"clip-path":"url(#mapclip)"},svg);
  gTop=el("g",{},svg);drawTunnels(gTop);gFog=el("g",{},svg);gFx=el("g",{},svg);gHit=el("g",{},svg);
  Object.values(Wd.tiles).filter(t=>t.type==="parkplatz").forEach(t=>{const key=t.x+","+t.y;lotSlots(key).forEach((q,k)=>{const r=el("rect",{class:"slothit",x:q.cx-q.w/2,y:q.cy-q.h/2,width:q.w,height:q.h,fill:"transparent",cursor:"pointer"},gHit);r.addEventListener("click",()=>tapSlot(key,k));});});
  hits=Wd.vehicles.map((v,i)=>{const r=el("polygon",{class:"hit",fill:"transparent","data-i":i},gHit);r.addEventListener("pointerdown",e=>startDrag(e,i));return r;});
  dirty=true;}
function limit2(t){const v=STREETS[t.kind].v;return axisOf(t)&&!STREETS[t.kind].bridge?v:Math.min(v,30);}

/* ---------- Bewegung zeichnen ---------- */
function curOv(now){if(anim&&anim.sp){const p=anim.dur?Math.min(1,(now-anim.t0)/anim.dur):1;return lanesAt(Wd,S,anim.sp,p*anim.tEnd,round,anim.lp,anim.lt);}return holdOv||S.map(s=>s.ln||0);}
function curPos(now){if(!anim)return holdPos||S.map(s=>s.s);const p=anim.dur?Math.min(1,(now-anim.t0)/anim.dur):1;
  if(anim.sp)return posAt(Wd,S,anim.sp,p*anim.tEnd,round);const e=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;return anim.from.map((a,i)=>a+(anim.to[i]-a)*e);}
function planOv(i){return plan[i]>0?planLn[i]:(S[i].ln||0);}
function pathOk(i,steps){const v=Wd.vehicles[i],ov=planOv(i);for(let k=1;k<=Math.abs(steps)*2;k++)if(!bodyAt(v,S[i].s+Math.sign(steps)*k/2,ov).ok)return false;return true;}
let lastClosed=0;
function render(now){
  const seed=reduce?7:1+Math.floor(now/170)%40,ss=curPos(now),ovs=curOv(now);
  gPlan.innerHTML="";gGhost.innerHTML="";gVeh.innerHTML="";gFx.innerHTML="";
  if(!finished)Wd.vehicles.forEach((v,i)=>{if(S[i].gone)return;const end=S[i].arrived?(v.offS!=null?v.offS:ss[i]):v.goal,pts=[];for(let s=ss[i];s<=end+.01;s+=.25){const q=lane(v,sample(v.route,s),0);pts.push(q.x.toFixed(1)+","+q.y.toFixed(1));}
    if(pts.length>1)el("polyline",{points:pts.join(" "),fill:"none",stroke:pcol(v.pi),"stroke-width":1.2,"stroke-dasharray":S[i].arrived?"0.6 4":"1.5 3","stroke-linecap":"round",opacity:S[i].arrived?.5:.75},gPlan);});
  Wd.vehicles.forEach((v,i)=>{
    if(S[i].gone||anim||finished)return;const sp=plan[i],ov=planOv(i);const B0=bodyAt(v,S[i].s,S[i].ln||0);
    if(sp===0){if(round===0&&!drag){const lx=B0.f.x+B0.ax*8,ly=B0.f.y+B0.ay*8;el("text",{x:lx,y:ly+3,"text-anchor":"middle",class:"hand","font-size":9,fill:pcol(v.pi),stroke:C.paper,"stroke-width":2.6,"paint-order":"stroke"},gGhost).textContent="zieh mich";}return;}
    const B=bodyAt(v,S[i].s+sp,ov),bad=!pathOk(i,sp),c=bad?C.alert:pcol(v.pi);
    const pts=[];const a0=Math.min(S[i].s,S[i].s+sp),a1=Math.max(S[i].s,S[i].s+sp);for(let s=a0;s<=a1+.01;s+=.25){const f=sp>0?Math.min(1,(s-S[i].s)/1):0,q=lane(v,sample(v.route,s),(S[i].ln||0)+(ov-(S[i].ln||0))*f);pts.push(q.x.toFixed(1)+","+q.y.toFixed(1));}
    el("polyline",{points:pts.join(" "),fill:"none",stroke:c,"stroke-width":1.4},gGhost);
    (B.polys||[B.poly]).forEach(P=>el("polygon",{points:P.map(p=>p.map(n=>n.toFixed(1)).join(",")).join(" "),fill:"none",stroke:c,"stroke-width":.9,"stroke-dasharray":"3 2.5"},gGhost));
    const bb=blauBlock(i),inZ=bb&&!bad&&clearsBlock(Wd,v,B,bb);
    el("text",{x:B.f.x+B.ax*10,y:B.f.y+B.ay*10+3,"text-anchor":"middle",class:"hand","font-size":9.5,fill:inZ?"#2f6fc0":c,stroke:C.paper,"stroke-width":2.6,"paint-order":"stroke"},gGhost).textContent=bad?"passt nicht":(sp<0?"rückwärts ":"")+Math.abs(sp)*10+" km/h"+(ov&&sp>0?" links":"")+(inZ?" · im blauen Bereich ✓":"");});
  if(!anim&&!finished)Wd.vehicles.forEach((v,i)=>{const b=blauBlock(i);if(!b||b.from>Wd.start+round)return;const k=blauFelder(Wd,v,S[i],b);if(plan[i]!==0&&k!==0)return;const B0=bodyAt(v,S[i].s,S[i].ln||0);
    el("text",{x:B0.cx,y:B0.cy-v.W/2-9,"text-anchor":"middle",class:"hand","font-size":9.5,fill:"#2f6fc0",stroke:C.paper,"stroke-width":2.6,"paint-order":"stroke"},gGhost).textContent=k===0?(plan[i]===0?"✓ hier richtig · 1 Runde stehen":"✓ im blauen Bereich · 0 km/h wählen"):k==null?"zum blauen Bereich fahren":k>0?`noch ${k} ${k===1?"Feld":"Felder"} bis zum blauen Bereich`:`${-k} ${k===-1?"Feld":"Felder"} zurück`;});
  const sgR=sight(ss),hvR=sgR?sgR.hidVeh:null;
  Wd.vehicles.forEach((v,i)=>{
    const B=bodyAt(v,ss[i],ovs[i]);let dx=0;const sh=fx.find(f=>f.type==="shake"&&f.ids.includes(i));if(sh&&!reduce)dx=Math.sin((now-sh.t0)/28)*2*Math.max(0,1-(now-sh.t0)/700);
    const inLot=S[i].lot&&!(anim&&anim.sp&&anim.sp[i]);
    if(((S[i].gone&&!anim&&v.park)||inLot)&&!(hvR&&hvR.has(i))){const q=parkSlot(i);if(q){const g=el("g",{transform:`translate(${q.cx},${q.cy}) rotate(${q.ang})`,opacity:.9},gVeh);vehicleTop(g,v.key,v.L,v.W,pcol(v.pi),{line:v.line});}}
    if(inLot){const q=parkSlot(i),r=hits[i];if(q&&!finished){r.style.display="";r.setAttribute("points",`${q.cx-q.w/2},${q.cy-q.h/2} ${q.cx+q.w/2},${q.cy-q.h/2} ${q.cx+q.w/2},${q.cy+q.h/2} ${q.cx-q.w/2},${q.cy+q.h/2}`);}else r.style.display="none";return;}
    if((S[i].gone&&!anim)||(hvR&&hvR.has(i))){hits[i].style.display="none";return;}const g=drawVehicle(gVeh,v,B,seed+i*7,{dx});if(S[i].arrived&&!anim)g.setAttribute("opacity",".8");{const bb=CHAT.bubble(i);if(bb)speech(gFx,B.cx,B.cy,v.W,bb.text,`var(${pvar(v.pi)})`);}
    const r=hits[i];if(S[i].gone||(S[i].arrived&&v.offS==null)||finished||(hvR&&hvR.has(i))){r.style.display="none";return;}r.style.display="";
    const reach=allowed(Wd,v,S[i],warned).max,Bf=bodyAt(v,S[i].s+reach,S[i].ln||0);
    const hull=[...(B.polys||[B.poly]).flat(),...(Bf.polys||[Bf.poly]).flat()];const cx=hull.reduce((a,p)=>a+p[0],0)/hull.length,cy=hull.reduce((a,p)=>a+p[1],0)/hull.length;
    hull.sort((a,b)=>Math.atan2(a[1]-cy,a[0]-cx)-Math.atan2(b[1]-cy,b[0]-cx));r.setAttribute("points",hull.map(p=>p.map(n=>n.toFixed(1)).join(",")).join(" "));});
  drawNpc(now,seed);
  const ts=trainPos(now);drawBarriers(ts,now);drawTrains(ts,seed);drawBlocks(now);drawFog(ss);
  if(Wd.trains.length){const cl=closedCrossings(Wd,ts).size;if(cl>lastClosed)bimmel();lastClosed=cl;}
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
    else if(blauBlock(i))n=blauNote(i);
    else if(plan[i]<0)n=v.t.fixed?"Fährt rückwärts. Das Tram hat vorne und hinten einen Führerstand.":`Fährt rückwärts, höchstens ${v.t.rv*10} km/h. Hinten gut schauen!`;
    else if(planLn[i]===1&&plan[i]>0)n=(S[i].ln||0)===1?"Fährt auf der linken Spur. Achtung Gegenverkehr! Zurück nach rechts geht mit dem gleichen Knopf.":"Wechselt auf die linke Spur, sobald Platz ist: am Anfang, in der Mitte oder am Ende der Runde. Achtung Gegenverkehr!";
    else if(planLn[i]===-1&&plan[i]>0)n="Fährt auf der Busspur. Dort dürfen nur Bus, Tram und Blaulicht fahren.";
    else if(al.why)n=`Vorne wird es langsamer: diese Runde höchstens ${al.max*10} km/h.`;
    else n=`${STREETS[tk.kind].n}${tk.arms.length>=3?" (Kreuzung)":tk.arms.length===2&&!axisOf(tk)?" (Kurve)":""}: höchstens ${p.v} km/h`;
    if(!st.gone){const bn=barrierNote(i);if(bn)n=bn;}
    $("note"+i).textContent=n;});
  renderFahrplan();if(AUF)renderJobs();
  $("clock").textContent=fmtTime(now);
  $("go").disabled=!!anim||finished;planLn=planLn.map((l,i)=>S[i]&&S[i].gone?0:l);$("undo").disabled=!!anim||!history.length;
  $("kies").disabled=warned||!!anim||finished;$("kies").textContent=warned?"Kies ist gewarnt":"Achtung, Kies!";
  netUpdate();const gm=$("goMap");if(gm){gm.disabled=$("go").disabled;gm.textContent=$("go").textContent;gm.classList.toggle("ready",$("go").classList.contains("ready"));}dirty=true;}
function say(t,kind,btns){NET.lastMsg={t,kind:kind||""};const m=$("msg");m.className="msg box"+(kind?" "+kind:"");m.innerHTML="";const p=document.createElement("span");p.textContent=t;m.appendChild(p);
  (btns||[]).forEach(b=>{const x=h("button",{class:"small"});x.textContent=b[0];x.onclick=b[1];m.appendChild(x);});m.hidden=!t&&!(btns&&btns.length);}

/* ---------- Zug ---------- */
function go(){if(anim||finished)return;if(NET.go())return;runMove(plan.slice(),planLn.slice());}
function runMove(sp0,lp0){audio();
  const sp=sp0.slice(),lp=(lp0||sp.map(()=>0)).slice(),res=simulate(Wd,S,sp,10,round,lp,{N:NST,sp:NP.sp});if(sp.some((s,i)=>s>0&&!S[i].gone)||NP.T>0)brum();
  const T_=ticksOf(S,sp,Wd,round);anim={sp,lp,lt:res.lt,nsp:NP.sp.slice(),T:T_,tEnd:res.t,t0:performance.now(),dur:reduce?0:Math.max(250,T_*330*res.t),done:t=>res.fail?failed(res,t,sp,lp):success(sp,res,t,lp)};update();}
function failed(res,now,sp,lp){
  tries++;const ids=res.fail.ids,V=Wd.vehicles,fp=posAt(Wd,S,sp,res.t,round),fo=lanesAt(Wd,S,sp,res.t,round,lp,res.lt),Bs=ids.map(i=>bodyAt(V[i],fp[i],fo[i]));holdOv=fo;
  holdPos=fp;holdTr=trainsAt(Wd,round,res.t,ticksOf(S,sp,Wd,round));holdNpc=npcPos(NST,NP.sp,res.t,ticksOf(S,sp,Wd,round));
  fx.push({type:"hup",x:Bs.reduce((a,b)=>a+b.cx,0)/Bs.length,y:Bs.reduce((a,b)=>a+b.cy,0)/Bs.length-22,t0:now,life:1300},{type:"shake",ids,t0:now,life:700});honk();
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
  setTimeout(()=>{const trFrom=holdTr,trTo=Wd.trains.length?trainsAt(Wd,round,0,1):null,nFrom=holdNpc;holdPos=holdTr=holdOv=holdNpc=null;anim={from,to:back,nFrom,nTo:NST.map(q=>q.s),trFrom:trTo&&trFrom,trTo,t0:performance.now(),dur:reduce?0:450,done:()=>update()};update();},reduce?0:1300);update();}
function success(sp,res,now,lp){
  history.push({S:S.map(s=>({...s})),N:NST.map(q=>({...q})),round,plan:plan.slice(),planLn:planLn.slice(),arrivedAt:arrivedAt.slice(),...(AUF?auSnap():{})});
  const before=S,clr0=clearedMask(S),nBefore=NST;S=applyMove(Wd,S,sp,res.s1,lp,round);round++;NST=npcSpawn(Wd,S,npcApply(Wd,NST,NP.sp),Wd.start+round);refreshNpc();planLn=S.map(s=>s.ln||0);warned=false;const msgs=[];
  {const m1=clearedMask(S);Wd.blocks.forEach(b=>{if((m1&(1<<b.id))&&!(clr0&(1<<b.id)))msgs.push(`${VT[b.need].n} hat ${b.art==="brand"?"den Brand gelöscht":b.art==="unfall"?"beim Unfall geholfen":"die Sperrung geräumt"}. Die Strasse ist wieder frei.`);});}
  if(AUF){auAfter(before,now,msgs);update();return;}
  S.forEach((s,i)=>{const v=Wd.vehicles[i],B=bodyAt(v,s.s);
    if(s.stopIdx>before[i].stopIdx){const st=v.stops[before[i].stopIdx];fx.push({type:"text",t:st.deliver?"Pizza ✓":"Halt ✓",x:B.cx,y:B.cy-20,c:pcol(v.pi),t0:now,life:1300});msgs.push(st.deliver?`${v.person} hat die Pizza bei ${st.name} abgegeben.`:`${v.person} hat in ${st.name} gehalten.`);}
    if(s.arrived&&!before[i].arrived){arrivedAt[i]=Wd.start+round;fx.push({type:"stars",x:B.cx,y:B.cy,c:pcol(v.pi),t0:now,life:1100});ding();
      msgs.push(`${v.person} ist ${atPlace(v.to)} angekommen${v.deadline!=null?(arrivedAt[i]<=v.deadline?", rechtzeitig.":", aber zu spät."):"."}`);}});
  if(S.every(s=>s.arrived)){finished=true;if(MEINE)MEINE.forget(curText);
    const withD=Wd.vehicles.filter(v=>v.deadline!=null),met=withD.filter(v=>arrivedAt[v.id]<=v.deadline).length,stars=withD.length?Math.round(met/withD.length*3):3;
    const head=withD.length?(met===withD.length?"Alle Pläne haben geklappt.":`${met} von ${withD.length} Plänen haben geklappt.`):"Alle sind angekommen.";
    const nxt=lvl<NB-1?[["Nächste Welt",()=>loadLevel(lvl+1)]]:[];
    say(`${"★".repeat(stars)}${"☆".repeat(3-stars)}  ${head} ${met===withD.length&&Wd.outro?Wd.outro:""}`,"good",nxt.concat([["Nochmals spielen",()=>loadLevel(lvl)]]));}
  else{const w=soonWarn();say(msgs.concat(w?[w]:[]).join(" ")||"Wie geht es weiter? Besprecht die nächste Runde.",w?"warn":msgs.length?"good":"");}
  update();}
/* ---------- Aufträge (Einzelspiel) ---------- */
function auSnap(){return{VR:Wd.vehicles.map(v=>({route:v.route,stops:v.stops,goal:v.goal,from:v.from,to:v.to,via:v.via,deadline:v.deadline,intent:v.intent,job:v.job,pending:v.pending,lastJob:v.lastJob})),JB:JB.map(j=>({...j}))};}
function auRestore(hh){hh.VR.forEach((o,i)=>Object.assign(Wd.vehicles[i],o));JB=hh.JB.map(j=>({...j}));}
const TYPN={pizza:"Töff",taxi:"Taxi",paket:"Lastwagen"};
function auAfter(before,now,msgs){const c=Wd.start+round,q=AU.afterRound(Wd,before,S,NST,JB,c);S=q.S;let star=0;
  q.msgs.forEach(m=>{const v=Wd.vehicles[m.i],B=bodyAt(v,S[m.i].s);msgs.push(m.t);
    if(m.kind==="pick")fx.push({type:"text",t:"abgeholt ✓",x:B.cx,y:B.cy-20,c:pcol(v.pi),t0:now,life:1300});
    if(m.kind==="done"){arrivedAt[m.i]=c;fx.push({type:"stars",x:B.cx,y:B.cy,c:pcol(v.pi),t0:now,life:1100});ding();if(m.star)star++;}});
  if(q.msgs.some(m=>m.kind==="pick"||m.kind==="done"))buildMap(),buildCards();
  const nu=JB.filter(j=>j.state==="neu"&&j.at===c);nu.forEach(j=>msgs.push(`Neuer Auftrag: ${j.text} (${j.from} → ${j.to}, bis ${fmtTime(j.until)})`));
  if(AU.over(JB,c)){finished=true;const sc=AU.score(JB),st=Math.round(sc.stars/sc.all*3);
    say(`${"★".repeat(st)}${"☆".repeat(3-st)}  Feierabend um ${fmtTime(c)}. ${sc.done} von ${sc.all} Aufträgen erledigt, ${sc.stars} davon rechtzeitig.`,"good",[["Nochmals spielen",()=>loadLevel(lvl)]]);}
  else{const w=soonWarn();say(msgs.concat(w?[w]:[]).join(" ")||"Wie geht es weiter? Plane die nächste Runde.",w?"warn":msgs.length?"good":"");}}
function auTake(i,jid){if(anim||finished)return;const res=AU.assign(Wd,S,NST,JB,i,jid);
  if(res.error){say(`${Wd.vehicles[i].person}: ${res.error}`,"bad");update();return;}
  S=res.S;plan[i]=0;planLn[i]=0;arrivedAt[i]=null;refreshNpc();buildMap();buildCards();
  const j=JB[jid];say(`${Wd.vehicles[i].person} übernimmt: ${j.text} ${res.picked?`Schon ${atPlace(j.from)}, also direkt nach ${j.to}.`:`Zuerst ${atPlace(j.from)} abholen.`}${res.turned?" Wendet dafür.":""}`,"good");update();}
function renderJobs(){const box=$("auftraege");if(!box||!JB)return;const c=Wd.start+round,sc=AU.score(JB);
  const free=Wd.vehicles.map((v,i)=>AU.frei(Wd,S,i));
  const row=j=>{const left=j.until-c,late=left<0;
    const who=Wd.vehicles.findIndex(v=>AU.TYP[j.typ].key===v.key);
    const btn=j.state==="neu"?`<button class="small" data-take="${who}:${j.id}" ${free[who]&&!anim&&!finished?"":"disabled"}>${TYPN[j.typ]} übernimmt</button>`:"";
    const st=j.state==="fertig"?(j.star?"✓ rechtzeitig":"✓ zu spät"):j.state==="unterwegs"?(j.picked?"unterwegs zum Ziel":"auf dem Weg zum Abholen"):late?"schon zu spät":`noch ${left} Min.`;
    return`<li class="job ${j.state}${late&&j.state!=="fertig"?" late":""}"><span class="jt">${TYPN[j.typ]}</span><span class="jw"><b>${esc(j.from)} → ${esc(j.to)}</b> · bis ${fmtTime(j.until)}<br><span class="meta">${esc(j.text)} · ${st}</span></span>${btn}</li>`;};
  const pick=round===0&&!anim&&!history.length?auPickHTML():"";
  const open=JB.filter(j=>j.state==="neu"&&j.at<=c),run=JB.filter(j=>j.state==="unterwegs"),done=JB.filter(j=>j.state==="fertig"),soon=JB.filter(j=>j.state==="neu"&&j.at>c).slice(0,3);
  box.innerHTML=`<div class="jhead"><b class="hand">Aufträge</b><span class="meta">${sc.done} von ${sc.all} erledigt · ${sc.stars} rechtzeitig · Feierabend ${AU.END}</span></div>${pick}
    ${open.length?`<h4>Offen</h4><ul>${open.map(row).join("")}</ul>`:`<p class="meta">Gerade keine offenen Aufträge.</p>`}
    ${run.length?`<h4>Unterwegs</h4><ul>${run.map(row).join("")}</ul>`:""}
    ${soon.length?`<p class="meta">Bald: ${soon.map(j=>`${fmtTime(j.at)} ${TYPN[j.typ]} ${esc(j.from)} → ${esc(j.to)}`).join(" · ")}</p>`:""}
    ${done.length?`<details><summary class="meta">Erledigt (${done.length})</summary><ul>${done.map(row).join("")}</ul></details>`:""}`;
  box.querySelectorAll("button[data-take]").forEach(b=>b.onclick=()=>{const [i,jid]=b.dataset.take.split(":").map(Number);auTake(i,jid);});
  box.querySelectorAll("input[data-typ]").forEach(x=>x.onchange=()=>{const t=x.dataset.typ;let ty=auSel.typen.filter(q=>q!==t);if(x.checked)ty=ty.concat([t]);if(!ty.length){x.checked=true;return;}auSet({typen:ty,jobs:auSel.jobs});});
  box.querySelectorAll("input[data-job]").forEach(x=>x.onchange=()=>{const id=+x.dataset.job;let js=auSel.jobs?auSel.jobs.slice():AU.JOBS.map((q,k)=>k);js=js.filter(q=>q!==id);if(x.checked)js.push(id);auSet({typen:auSel.typen,jobs:js.length===AU.JOBS.length?null:js});});
  box.querySelectorAll("[data-auall]").forEach(b=>b.onclick=()=>auSet(b.dataset.auall==="alle"?AUSEL_ALL:{typen:auSel.typen,jobs:[]}));
  const tv=box.querySelector("#auVerkehr");if(tv)tv.onchange=()=>{trafficOn=tv.checked;trafficUi();loadLevel(lvl);};}
/* Schwierigkeit der Aufträge: 1 leicht (mehr Zeit, kein Verkehr), 2 mittel, 3 schwer (knappere Zeit, Verkehr) */
let auStufe=2;try{auStufe=+(localStorage.getItem("av-auftrag-stufe")||2)||2;}catch(e){}
function auUntil(){const add=auStufe===1?10:auStufe===3?-4:0;return AU.JOBS.map(j=>{const at=E.parseTime(j[1]),u=E.parseTime(j[4])+add;return Math.max(at+8,u);});}
/* Start der Aufträge: zuerst wählen, was man fährt, und wie schwer */
function auStart(){const old=$("audlg");if(old)old.remove();const d=document.createElement("dialog");d.id="audlg";d.className="box audlg";
  const pre=auSel.typen.length===1?auSel.typen[0]:"pizza";
  d.innerHTML=`<form method="dialog"><h2>Was fährst du heute?</h2>
    <div class="aupick">${[["pizza","🍕","Pizza","mit dem Töff"],["taxi","🚕","Taxi","mit dem Auto"],["paket","📦","Pakete","mit dem Lastwagen"]].map(([k,ic,n,s2])=>`<button type="button" class="aucard" data-k="${k}" aria-pressed="${k===pre}"><span class="ic">${ic}</span><b>${n}</b><small>${s2}</small></button>`).join("")}</div>
    <h3>Wie schwer?</h3><div class="seg austufe">${[[1,"Leicht","mehr Zeit, kein Verkehr"],[2,"Mittel","mit Verkehr"],[3,"Schwer","wenig Zeit, mit Verkehr"]].map(([n,l,t])=>`<button type="button" data-st="${n}" aria-pressed="${n===auStufe}" title="${t}">${l}<small>${t}</small></button>`).join("")}</div>
    <div class="opts"><button type="submit" id="auGo" class="big">Los!</button></div></form>`;
  document.body.appendChild(d);let k=pre;
  d.querySelectorAll(".aucard").forEach(b=>b.onclick=()=>{k=b.dataset.k;d.querySelectorAll(".aucard").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));});
  d.querySelectorAll(".austufe [data-st]").forEach(b=>b.onclick=()=>{auStufe=+b.dataset.st;d.querySelectorAll(".austufe [data-st]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));});
  d.querySelector("form").onsubmit=e=>{e.preventDefault();d.close();d.remove();try{localStorage.setItem("av-auftrag-stufe",String(auStufe));}catch(er){}
    trafficOn=auStufe>1;trafficUi();auSet({typen:[k],jobs:null});say({pizza:"Pizza ausliefern",taxi:"Taxi fahren",paket:"Pakete bringen"}[k]+" · "+["","leicht","mittel","schwer"][auStufe]+". Wähle unten den ersten Auftrag.","good");};
  if(d.showModal)d.showModal();else d.setAttribute("open","");}
function auSet(q){auSel=q;try{localStorage.setItem("av-auftrag-wahl",JSON.stringify(q));}catch(e){}loadLevel(lvl);}
/* Vor dem Start: Wer fährt, welche Aufträge zählen, Verkehr an/aus */
function auPickHTML(){const T=[["pizza","Pizza-Töff"],["taxi","Taxi"],["paket","Lastwagen (Pakete)"]],on=id=>!auSel.jobs||auSel.jobs.includes(id);
  return`<details class="aupick" open><summary class="hand">Einrichten: Wer fährt, welche Aufträge?</summary>
    <p class="meta">Zuerst die Fahrzeuge wählen, dann die Aufträge. Nur die gewählten Aufträge zählen. Geht vor der ersten Runde.</p>
    <div class="aurow">${T.map(([k,n])=>`<label><input type="checkbox" data-typ="${k}"${auSel.typen.includes(k)?" checked":""}> ${n}</label>`).join("")}<label><input type="checkbox" id="auVerkehr"${trafficOn?" checked":""}> Verkehr fährt mit</label></div>
    <ul class="aujobs">${AU.JOBS.map((j,k)=>auSel.typen.includes(j[0])?`<li><label><input type="checkbox" data-job="${k}"${on(k)?" checked":""}> ${j[1]} ${TYPN[j[0]]}: ${esc(j[2])} → ${esc(j[3])} <span class="meta">bis ${j[4]}</span></label></li>`:"").join("")}</ul>
    <div class="aurow"><button class="small" type="button" data-auall="alle">Alle Aufträge</button><button class="small" type="button" data-auall="keine">Keine (dann einzeln wählen)</button></div></details>`;}
function undo(){if(anim||!history.length)return;holdPos=holdTr=null;const hh=history.pop();if(AUF&&hh.VR)auRestore(hh);S=hh.S;NST=hh.N||NST;round=hh.round;holdNpc=null;plan=hh.plan;planLn=hh.planLn||S.map(()=>0);holdOv=null;arrivedAt=hh.arrivedAt;finished=false;fx=[];refreshNpc();if(AUF&&hh.VR){buildMap();buildCards();}say("Eine Runde zurück.");update();}

/* ---------- Zoom ---------- */
function setZoom(z){zoom=Math.max(.45,Math.min(3,z));svg.setAttribute("width",VB.w*zoom);svg.setAttribute("height",VB.h*zoom);}
function fitZoom(){const w=$("mapwrap").clientWidth-6,hh=Math.max(420,window.innerHeight*.78);setZoom(Math.max(.55,Math.min(1.7,w/VB.w,hh/VB.h)));}

/* ---------- Eigene Welten (Text) ---------- */
function showErrors(errs){const e=$("ederr");e.innerHTML="";errs.forEach(t=>{const li=document.createElement("li");li.textContent=t;e.appendChild(li);});e.hidden=!errs.length;}
$("edtry").onclick=()=>{const t=$("lvtext").value;if(t!==lastText){undoS.push(lastText);redoS=[];lastText=t;}setText(lvl,t);buildNav();if(loadLevel(lvl))$("edstate").textContent="Übernommen.";};
$("edcopy").onclick=()=>{const t=$("lvtext").value;const fb=()=>{$("lvtext").select();$("edstate").textContent="Text markiert, jetzt mit Ctrl+C kopieren.";};try{navigator.clipboard.writeText(t).then(()=>{$("edstate").textContent="Text kopiert.";},fb);}catch(e){fb();}};
function newLevel(t){customs.push(t);saveCustoms();buildNav();loadLevel(NB+customs.length-1);openMenu("ed");}
$("newLvl").onclick=()=>newLevel(CUSTOM_TEMPLATE.replace("Meine Welt","Meine Welt "+(customs.length+1)));
$("copyLvl").onclick=()=>newLevel(getText(lvl).replace(/^name: (.*)$/m,(m,n)=>`name: ${n} (Kopie)`));
$("delLvl").onclick=e=>{const b=e.currentTarget;if(b.dataset.sure!=="1"){b.dataset.sure="1";b.textContent="Wirklich löschen?";setTimeout(()=>{b.dataset.sure="";b.textContent="Welt löschen";},3500);return;}
  b.dataset.sure="";b.textContent="Welt löschen";customs.splice(lvl-NB,1);saveCustoms();buildNav();loadLevel(Math.min(lvl,NB+customs.length-1));};
function buildNav(){levelSelect(lvl,(AUF?LV:LV.concat(customs)).map((t,i)=>({i,name:(t.match(/^name:\s*(.*)$/m)||[,"Welt"])[1],stufe:(t.match(/^stufe:\s*(.*)$/m)||[])[1],kap:(t.match(/^kapitel:\s*(.*)$/m)||[])[1],own:isCustom(i)})),i=>loadLevel(i),
  AUF?[]:[["🗂 Levels",()=>openCards({kind:"welt",title:"Kachelwelt: Level wählen",cur:lvl,items:LV.concat(customs).map((t,i)=>({i,text:t,own:isCustom(i)})),onPick:i=>loadLevel(i)}),"cardsBtn"],["✎ Bauen",()=>{if(BAU)BAU.toggle();},"bauBtn"],["📁 Meine",()=>MEINE.toggle(),"meineBtn"],["⚄ Zufall",()=>newRandomWorld()]]);if(MEINE)MEINE.render();}
SAM=AUF?null:sammlung({kind:"welt",template:CUSTOM_TEMPLATE,customs:()=>customs,add:t=>{customs.push(t);saveCustoms();buildNav();return customs.length-1;},load:k=>loadLevel(NB+k),changed:()=>{if(MEINE)MEINE.render();}});
MEINE=AUF?null:meine({kind:"welt",sammlung:SAM,autor,edit:i=>{loadLevel(i);if(BAU)BAU.edit();},customs:()=>customs.map((t,k)=>({i:NB+k,name:(t.match(/^name:\s*(.*)$/m)||[,"Welt"])[1]})),load:i=>loadLevel(i),
  rename:(i,n)=>{customs[i-NB]=customs[i-NB].replace(/^name:.*$/m,"name: "+n.replace(/\n/g," "));saveCustoms();buildNav();if(lvl===i){$("lvname").textContent=n;curText=getText(i);}},
  del:i=>{customs.splice(i-NB,1);saveCustoms();buildNav();if(lvl>=i)loadLevel(Math.min(Math.max(NB,lvl-(lvl>i?1:0)),NB+customs.length-1));},
  add:()=>{if(BAU&&!BAU.isOn())BAU.toggle();},snapshot:()=>G.snapshot(),apply:m=>{G.apply(m,{});update();},busy:()=>round>0&&!finished,text:()=>curText});

const atPlace=n=>kindOf(n)==="bahnhof"?"am "+n:"in "+n;
/* ---------- Menü ---------- */
function setMenu(on){}
function openMenu(sec){if(sec&&$(sec)){$(sec).open=true;setTimeout(()=>$(sec).scrollIntoView({block:"start",behavior:reduce?"auto":"smooth"}),40);}}
$("menuBtn").onclick=()=>setMenu($("menu").hidden);$("menuClose").onclick=()=>setMenu(false);
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("menu").hidden)setMenu(false);});
/* ---------- Start ---------- */
$("go").onclick=go;if($("goMap"))$("goMap").onclick=go;$("undo").onclick=undo;$("restart").onclick=()=>loadLevel(lvl);
$("kies").onclick=()=>{if(NET.mode==="player"){netSend({type:"warn"});return;}warned=true;fx.push({type:"text",t:"Achtung, Kies!",x:VB.w/2,y:30,c:C.alert,t0:performance.now(),life:1300});honk();update();};
$("trafficBtn").onclick=()=>{G.setTraffic(!trafficOn);};
function trafficUi(){const b=$("trafficBtn");b.textContent="Verkehr: "+(trafficOn?"an":"aus");b.classList.toggle("on",trafficOn);b.setAttribute("aria-pressed",trafficOn);}trafficUi();
$("snd").onclick=()=>{sound=!sound;$("snd").firstChild.textContent=sound?"🔊":"🔇";};
$("paper").onclick=()=>{karo=!karo;$("paper").textContent="Papier: "+(karo?"Karo":"weiss");try{localStorage.setItem("av-karo",karo?"1":"0");}catch(e){}buildMap();};
$("gridBtn").onclick=()=>{showGrid=!showGrid;$("gridBtn").textContent="Kacheln: "+(showGrid?"sichtbar":"aus");buildMap();};
$("zoomIn").onclick=()=>setZoom(zoom*1.2);$("zoomOut").onclick=()=>setZoom(zoom/1.2);
if(AUF){const ed=$("ed");if(ed)ed.hidden=true;}
const boot=()=>{$("paper").textContent="Papier: "+(karo?"Karo":"weiss");buildNav();requestAnimationFrame(loop);netBoot();if(AUF&&!(OPTS&&OPTS.net))setTimeout(auStart,300);};
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(boot);else boot();

/* ---------- Verkehr zeichnen (V4) ---------- */
function curNpc(now){if(anim){const p=anim.dur?Math.min(1,(now-anim.t0)/anim.dur):1;if(anim.sp)return npcPos(NST,anim.nsp||[],p*anim.tEnd,anim.T);
  if(anim.nFrom){const e=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;return anim.nFrom.map((a,i)=>a+(anim.nTo[i]-a)*e);}}return holdNpc||NST.map(q=>q.s);}
const npcWaiting=(v,st)=>!st.on||(v.s0<0&&st.s<=v.s0+.01);
function npcSide(v){if(v.s0>=0)return"ab "+v.dir.split(" → ")[0];const p=sample(v.route,-5),W2=Wd.cols*TILE,H2=Wd.rows*TILE;
  return p.x<=2?"von links":p.x>=W2-2?"von rechts":p.y<=2?"von oben":p.y>=H2-2?"von unten":"";}
const WHY_DE={"Stopp":"Stopp","Vortritt":"Vortritt","Kreuzung besetzt":"Kreuzung besetzt","Abstand":"Abstand","Zug":"Zug","Schranke":"Schranke","Baustelle":"Baustelle","Unfall":"Unfall","zu eng":"zu eng","wartet":""};
function drawNpc(now,seed){if(!gNpc)return;gNpc.innerHTML="";gNpcG.innerHTML="";const TV=Wd.traffic||[];if(!TV.length)return;
  const ns=curNpc(now),c=Wd.start+round,ink="#6f6f6f";
  TV.forEach((v,i)=>{if(!npcActive(NST[i]))return;drawVehicle(gNpc,v,bodyAt(v,ns[i]),seed+50+i*5,{color:C.npc});});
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
let gTrain=null,gBar=null,holdPos=null,holdTr=null;
const GAUGE=16.5/2;   // H0: 16,5 mm Spurweite
const bimmel=()=>tone([[1250,0,0],[1250,0,.28],[1250,0,.56]],"triangle",.18,.05);
function railTiles(){return Object.values(Wd.tiles).filter(t=>railArms(t));}
/* ein Gleisstück: gerade oder Kurve, mit Schotter, Schwellen und Schienen */
function drawTrack(gB,gR,t,onRoad){
  const ra=railArms(t),x0=t.x*T,y0=t.y*T,[a,b]=ra,straight=OPP[a]===b;
  const ln=(x1,y1,x2,y2,w,c,extra)=>el("line",{x1:x1.toFixed(1),y1:y1.toFixed(1),x2:x2.toFixed(1),y2:y2.toFixed(1),stroke:c,"stroke-width":w,"stroke-linecap":"round",...(extra||{})},gR);
  if(straight){const ns=a==="N"||a==="S";
    const P=(u,o)=>ns?[x0+HT+o,y0+u]:[x0+u,y0+HT+o];
    if(!onRoad){const r=ns?[x0+HT-19,y0,38,T]:[x0,y0+HT-19,T,38];el("rect",{x:r[0],y:r[1],width:r[2],height:r[3],fill:C.light,opacity:.55},gB);}
    for(let u=onRoad?5:4;u<T;u+=onRoad?6:9){const p=P(u,-15),q=P(u,15);ln(p[0],p[1],q[0],q[1],onRoad?1.2:2.2,onRoad?C.muted:C.pencil,{opacity:onRoad?.6:.7});}
    [-GAUGE,GAUGE].forEach(o=>{const p=P(0,o),q=P(T,o);ln(p[0],p[1],q[0],q[1],1.3,C.ink);});
    return;}
  const cx=x0+((a==="E"||b==="E")?T:0),cy=y0+((a==="S"||b==="S")?T:0);
  const ang=d=>{const m=[x0+HT+DIR[d][0]*HT,y0+HT+DIR[d][1]*HT];return Math.atan2(m[1]-cy,m[0]-cx);};
  let a0=ang(a),da=ang(b)-a0;if(da>Math.PI)da-=2*Math.PI;if(da<-Math.PI)da+=2*Math.PI;const sw=da>0?1:0;
  const Pp=(r,an)=>[cx+Math.cos(an)*r,cy+Math.sin(an)*r];
  const arc=(r,w,c,op)=>{const p=Pp(r,a0),q=Pp(r,a0+da);el("path",{d:`M${p[0].toFixed(1)} ${p[1].toFixed(1)} A${r} ${r} 0 0 ${sw} ${q[0].toFixed(1)} ${q[1].toFixed(1)}`,fill:"none",stroke:c,"stroke-width":w,opacity:op||1},w>10?gB:gR);};
  arc(HT,38,C.light,.55);
  for(let k=0;k<=12;k++){const an=a0+da*(k+.5)/13,p=Pp(HT-15,an),q=Pp(HT+15,an);ln(p[0],p[1],q[0],q[1],2.2,C.pencil,{opacity:.7});}
  arc(HT-GAUGE,1.3,C.ink);arc(HT+GAUGE,1.3,C.ink);}
function andreas(g,x,y){[[-1,1],[1,1]].forEach(([s])=>el("line",{x1:x-6,y1:y-6*s,x2:x+6,y2:y+6*s,stroke:C.red,"stroke-width":2.6,"stroke-linecap":"round"},g));
  [[-1],[1]].forEach(([s])=>el("line",{x1:x-6,y1:y-6*s,x2:x+6,y2:y+6*s,stroke:"#fff","stroke-width":.9,"stroke-dasharray":"2 2"},g));}
/* Bahnübergang: Lage der Schranken (zwei pro Übergang, je rechts der Fahrtrichtung) */
function crossingGeo(t){const c=[t.x*T+HT,t.y*T+HT],h=STREETS[t.kind].w/2,ew=t.rail==="NS",u=ew?[1,0]:[0,1],n=ew?[0,1]:[1,0];
  const posts=[{p:[c[0]-u[0]*38+n[0]*(h+5),c[1]-u[1]*38+n[1]*(h+5)],dir:[-n[0],-n[1]],out:[-u[0],-u[1]]},
               {p:[c[0]+u[0]*38-n[0]*(h+5),c[1]+u[1]*38-n[1]*(h+5)],dir:[n[0],n[1]],out:[u[0],u[1]]}];
  return{c,h,posts};}
function drawRailStatic(gF,gL,gS){
  railTiles().forEach(t=>{
    if(t.type==="gleis"){drawTrack(gF,gL,t,false);
      if(t.bridge){const x0=t.x*T,y0=t.y*T,ns=t.arms.includes("N");[-24,24].forEach(o=>{const L=ns?[x0+HT+o,y0+18,x0+HT+o,y0+T-18]:[x0+18,y0+HT+o,x0+T-18,y0+HT+o];
        el("line",{x1:L[0],y1:L[1],x2:L[2],y2:L[3],stroke:C.pencil,"stroke-width":2.4},gL);for(let u=18;u<=T-18;u+=12)el("rect",{x:(ns?x0+HT+o:x0+u)-1.5,y:(ns?y0+u:y0+HT+o)-1.5,width:3,height:3,fill:C.pencil},gL);});
        el("text",{x:x0+HT+(ns?34:0),y:y0+HT+(ns?0:38),"text-anchor":"middle",class:"hand","font-size":8,fill:C.muted,transform:ns?`rotate(-90 ${x0+HT+34} ${y0+HT})`:""},gL).textContent="Eisenbahnbrücke";}
      if(t.station){const ns=t.arms.includes("N")&&t.arms.includes("S"),ew=t.arms.includes("E")&&t.arms.includes("W");if(!ns&&!ew)return;
        const sideTile=d=>{const nx=t.x+DIR[d][0],ny=t.y+DIR[d][1];if(Object.values(Wd.places).some(p=>p.kind==="ort"&&kindOf(p.name)==="bahnhof"&&p.x+DIR[p.side][0]===nx&&p.y+DIR[p.side][1]===ny))return-1;return tileAt(Wd,nx,ny)?1:0;};
        const side=ns?(sideTile("E")<=sideTile("W")?"E":"W"):(sideTile("S")<=sideTile("N")?"S":"N");
        const x0=t.x*T,y0=t.y*T,off=DIR[side];
        const r=ns?[x0+HT+(off[0]>0?22:-46),y0+10,24,T-20]:[x0+10,y0+HT+(off[1]>0?22:-46),T-20,24];
        el("rect",{x:r[0],y:r[1],width:r[2],height:r[3],fill:C.paper,stroke:C.pencil,"stroke-width":.8},gS);
        const edge=ns?[r[0]+(off[0]>0?2:r[2]-2),r[1],r[0]+(off[0]>0?2:r[2]-2),r[1]+r[3]]:[r[0],r[1]+(off[1]>0?2:r[3]-2),r[0]+r[2],r[1]+(off[1]>0?2:r[3]-2)];
        el("line",{x1:edge[0],y1:edge[1],x2:edge[2],y2:edge[3],stroke:C.yellow,"stroke-width":1.4,"stroke-dasharray":"4 3"},gS);
        const sc=[r[0]+r[2]/2,r[1]+r[3]/2],w=Math.max(34,t.station.length*5.6+10),g=el("g",{transform:ns?`rotate(-90 ${sc[0]} ${sc[1]})`:""},gS);
        el("rect",{x:sc[0]-w/2,y:sc[1]-7,width:w,height:14,rx:1.5,fill:"#fff",stroke:C.pencil,"stroke-width":.7},g);
        el("text",{x:sc[0],y:sc[1]+3.5,"text-anchor":"middle",class:"hand","font-size":9.5,fill:"#222"},g).textContent=t.station;}}
    else{drawTrack(gF,gL,t,true);const G=crossingGeo(t);
      G.posts.forEach(P=>{const a=[P.p[0]+P.out[0]*10,P.p[1]+P.out[1]*10];andreas(gS,a[0]+P.dir[0]*-4,a[1]+P.dir[1]*-4);});}});}
/* Schranken je nach Zug offen oder zu */
function drawBarriers(ts,now){if(!gBar)return;gBar.innerHTML="";if(!Wd.trains.length)return;
  const closed=closedCrossings(Wd,ts),blink=reduce?1:Math.floor(now/400)%2;
  railTiles().forEach(t=>{if(t.type!=="strasse")return;const G=crossingGeo(t),zu=closed.has(t.x+","+t.y),len=2*G.h+6;
    G.posts.forEach((P,k)=>{const [x,y]=P.p,d=zu?P.dir:P.out,ex=x+d[0]*(zu?len:16),ey=y+d[1]*(zu?len:16);
      el("line",{x1:x,y1:y,x2:ex,y2:ey,stroke:"#fff","stroke-width":3.2,"stroke-linecap":"round"},gBar);
      el("line",{x1:x,y1:y,x2:ex,y2:ey,stroke:C.red,"stroke-width":3.2,"stroke-dasharray":"5 5","stroke-linecap":"butt"},gBar);
      el("circle",{cx:x,cy:y,r:3,fill:C.pencil},gBar);
      const lx=x+P.out[0]*7,ly=y+P.out[1]*7;el("circle",{cx:lx,cy:ly,r:2.6,fill:zu&&(blink+k)%2?C.red:C.paper,stroke:C.pencil,"stroke-width":.5},gBar);});});}
function trainPos(now){if(!Wd.trains.length)return[];
  if(anim&&anim.sp){const p=anim.dur?Math.min(1,(now-anim.t0)/anim.dur):1;return trainsAt(Wd,round,p*anim.tEnd,anim.T);}
  if(anim&&anim.trFrom){const p=anim.dur?Math.min(1,(now-anim.t0)/anim.dur):1,e=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;return anim.trFrom.map((a,i)=>a+(anim.trTo[i]-a)*e);}
  if(holdTr)return holdTr;return trainsAt(Wd,round,0,1);}
function drawTrains(ts,seed){if(!gTrain)return;gTrain.innerHTML="";
  Wd.trains.forEach((tr,j)=>{const s=ts[j];if(!(s>tr.sIn&&s-tr.L/30<tr.sOut))return;const B=bodyAt(tr,s);
    drawVehicle(gTrain,tr,B,seed+j*11,{color:C.red});
    const tx=B.f.x+B.ax*14,ty=B.f.y+B.ay*14+3;el("text",{x:tx,y:ty,"text-anchor":"middle",class:"hand","font-size":10,fill:C.ink,stroke:C.paper,"stroke-width":2.6,"paint-order":"stroke"},gTrain).textContent=tr.name;});}
/* Fahrplan: Abfahrt und wann die Schranke ungefähr zu ist */
function closedSpan(tr,c,n){let first=null,last=null;const d=trainDep(tr,n);
  for(let m=d-30;m<d+40;m++){const a=trainS(tr,m,n),b=trainS(tr,m+1,n);
    for(let k=0;k<6;k++){const s=a+Math.min(b-a,k);if(crossClosed2(tr,c,s)){if(first==null)first=m+k/6;last=m+(k+1)/6;}}}
  return first==null?null:[first,last];}
const crossClosed2=(tr,c,s)=>s>=c.s-4&&s<=c.s+5+tr.L/30+.3;
function renderFahrplan(){const box=$("fahrplan");if(!box)return;const m0=clearedMask(S),bl=(Wd.blocks||[]).filter(b=>(b.to==null||Wd.start+round<b.to)&&!(m0&(1<<b.id)));const vk=verkehrHTML();if(!Wd.trains.length&&!bl.length&&!vk){box.hidden=true;return;}
  const now=Wd.start+round;box.hidden=false;
  box.innerHTML=vk+(Wd.trains.length||bl.length?(Wd.trains.length?`<b>Fahrplan</b>`:`<b>Meldungen</b>`):"")+bl.map(b=>`<span class="train"><span class="tlogo" style="background:#ee8620">!</span> ${ARTN[b.art]} bei ${b.x},${b.y} <span class="meta">ab ${fmtTime(b.from)}${b.to==null?`, bis ${VT[b.need].n} da war`:` bis ${fmtTime(b.to)}`}${b.side?", nur eine Spur":""}</span></span>`).join("")+Wd.trains.map((tr,j)=>{let n=trainRun(tr,now);if(tr.takt&&trainDep(tr,n)<now-2)n++;const dep=trainDep(tr,n),left=dep-now;
    const spans=tr.cross.map(c=>closedSpan(tr,c,n)).filter(Boolean);
    const sp=spans.length?` · Schranke zu ca. ${fmtTime(Math.floor(spans[0][0]))} bis ${fmtTime(Math.ceil(spans[0][1]))}`:"";
    const when=left>0?`in ${left} Min.`:left===0?"fährt jetzt":"ist weg";
    return`<span class="train"><span class="tlogo">${esc(tr.name)}</span> ${tr.station?`${esc(tr.station)} ab`:"kommt"} <b>${fmtTime(dep)}</b> <span class="meta">(${when})${sp}${tr.takt?` · dann alle ${tr.takt} Min.`:""}</span></span>`;}).join("");}
/* Hinweis auf der Karte einer Person: kommt eine Schranke? */
function barrierNote(i){if(!Wd.trains.length)return"";const v=Wd.vehicles[i],st=S[i];if(st.gone)return"";
  const ahead=v.route.segs.filter(sg=>sg.entry&&sg.tile.rail&&sg.s0+5>st.s&&sg.s0-st.s<9);if(!ahead.length)return"";
  const key=ahead[0].tile.x+","+ahead[0].tile.y;
  const nowS=trainsAt(Wd,round,0,1),nxt=Wd.trains.map(tr=>trainS(tr,Wd.start+round+1));
  if(closedCrossings(Wd,nowS).has(key))return"Die Schranke ist zu. Vor den Gleisen warten, bis der Zug vorbei ist.";
  const T_=6;for(let k=1;k<=6;k++){const ts=trainsAt(Wd,round,k/T_,T_);if(closedCrossings(Wd,ts).has(key))return"Achtung: Die Schranke geht in dieser Runde zu!";}
  return"";}
/* Parkplatz: 6 Felder (2 Reihen à 3) mit Fahrgasse in der Mitte, Einfahrt zur Strasse daneben.
   Wer dort startet, steht in einem Feld, bis er losfährt. Wer dort sein Ziel hat, parkiert in einem Feld. Ein freies Feld antippen: dort parkieren. */
function lotRoad(t){return E.lotRoadW(Wd,t)||(t.zuf?t.zuf[0]:"S");}
const lotDirs=t=>t.zuf?t.zuf.split(""):[lotRoad(t)];
function lotSlots(key){const t=Wd.tiles[key];if(!t)return[];const x0=t.x*T,y0=t.y*T,ns="NS".includes(lotRoad(t)),out=[];
  for(const sd of[-1,1])for(let k=0;k<3;k++){const a=(k-1)*42,b=sd*40;out.push(ns?{cx:x0+HT+b,cy:y0+HT+a,ang:0,w:50,h:38}:{cx:x0+HT+a,cy:y0+HT+b,ang:90,w:38,h:50});}return out;}
function drawParkplatz(g,t){const x0=t.x*T,y0=t.y*T,road=lotRoad(t),ns=road==="N"||road==="S";
  el("rect",{x:x0+8,y:y0+8,width:T-16,height:T-16,rx:6,fill:ROADC,stroke:C.pencil,"stroke-width":1.6},g);
  lotSlots(t.x+","+t.y).forEach(q=>el("rect",{x:q.cx-q.w/2,y:q.cy-q.h/2,width:q.w,height:q.h,fill:"none",stroke:"#fff","stroke-width":1.6},g));
  /* Zufahrten: Lücke im Rand und Asphalt bis zur Strasse, mit Randsteinen */
  lotDirs(t).forEach(d=>{const dn=d==="N"||d==="S",ex=x0+HT+DIR[d][0]*(HT-4),ey=y0+HT+DIR[d][1]*(HT-4),w=40;
    el("rect",{x:ex-(dn?w/2:8),y:ey-(dn?8:w/2),width:dn?w:16,height:dn?16:w,fill:ROADC},g);
    const nb=Wd.tiles[(t.x+DIR[d][0])+","+(t.y+DIR[d][1])];if(nb&&nb.type==="strasse"){const qx=x0+HT+DIR[d][0]*HT,qy=y0+HT+DIR[d][1]*HT,dep=nb.type==="strasse"?Math.max(0,HT-STREETS[nb.kind].w/2)+2:0;
      el("rect",{x:dn?qx-w/2:(DIR[d][0]>0?qx:qx-dep),y:dn?(DIR[d][1]>0?qy:qy-dep):qy-w/2,width:dn?w:dep,height:dn?dep:w,fill:ROADC},gLot);}
    [-1,1].forEach(sd=>{const a=dn?[ex+sd*w/2,ey-8]:[ex-8,ey+sd*w/2],b2=dn?[ex+sd*w/2,ey+8+DIR[d][1]*0]:[ex+8,ey+sd*w/2];el("line",{x1:a[0],y1:a[1],x2:b2[0],y2:b2[1],stroke:C.pencil,"stroke-width":1.2},g);});});
  const px=x0+HT+(ns?0:-DIR[road][0]*48),py=y0+HT+(ns?-DIR[road][1]*48:0);
  el("rect",{x:px-9,y:py-9,width:18,height:18,rx:3,fill:"#2f6fc0",stroke:C.pencil,"stroke-width":.8},g);el("text",{x:px,y:py+5.5,"text-anchor":"middle","font-size":14,"font-weight":700,fill:"#fff"},g).textContent="P";}
const SLOTSEL={};
function parkTileOf(i){const v=Wd.vehicles[i];if(!v.park)return null;const P=Wd.places[v.to];return P?(P.x+DIR[P.side][0])+","+(P.y+DIR[P.side][1]):null;}
function lotUsers(key){return Wd.vehicles.map((v,i)=>i).filter(i=>{const v=Wd.vehicles[i];return(v.lotStart&&v.lotTile===key&&S[i]&&S[i].lot)||parkTileOf(i)===key;});}
function slotMap(key){const U=lotUsers(key),n=lotSlots(key).length,used=new Set(),m={};
  U.forEach(i=>{const k=SLOTSEL[i];if(k!=null&&k<n&&!used.has(k)){m[i]=k;used.add(k);}});
  U.forEach(i=>{if(m[i]!=null)return;for(let k=0;k<n;k++)if(!used.has(k)){m[i]=k;used.add(k);break;}});return m;}
function parkSlot(i){const v=Wd.vehicles[i],key=S[i]&&S[i].lot?v.lotTile:parkTileOf(i);if(!key)return null;const k=slotMap(key)[i];return k==null?null:lotSlots(key)[k];}
function tapSlot(key,k){const m=slotMap(key),who=Object.keys(m).map(Number),taken=who.find(i=>m[i]===k);if(taken!=null)return;
  const cand=who.filter(i=>S[i].lot||!S[i].gone);if(!cand.length)return;const last=SLOTSEL._last&&SLOTSEL._last[key],j=cand[(cand.indexOf(last)+1)%cand.length];
  SLOTSEL[j]=k;(SLOTSEL._last=SLOTSEL._last||{})[key]=j;const v=Wd.vehicles[j];say(`${v.person} (${v.t.n}) ${S[j].lot?"steht jetzt":"parkiert"} im Feld ${k+1}.`);update();}
/* Berg: drei Hügel wie von Hand gezeichnet. Berg, Wald und Tunnel verdecken die Sicht. */
function drawBerg(g,x0,y0){[[.30,.62,.42,.5],[.70,.66,.40,.46],[.50,.42,.50,.62]].forEach(([cx,cy,w,hh],k)=>{const x=x0+cx*T,y=y0+cy*T,W=w*T,H=hh*T;
    el("path",{d:`M${x-W/2} ${y+H/2} Q${x-W/4} ${y-H/2} ${x} ${y-H/2} Q${x+W/4} ${y-H/2} ${x+W/2} ${y+H/2} Z`,fill:k===2?"#e4ddcf":"#ece6da",stroke:C.pencil,"stroke-width":1},g);
    for(let q=1;q<5;q++){const u=q/5;el("line",{x1:x+W*(u*.45),y1:y-H/2+H*u*.9,x2:x+W*(u*.45)+6,y2:y+H/2-2,stroke:C.pencil,"stroke-width":.5,opacity:.6},g);}
    if(k===2)el("path",{d:`M${x-W*.13} ${y-H*.3} Q${x} ${y-H*.56} ${x+W*.13} ${y-H*.3} Q${x} ${y-H*.22} ${x-W*.13} ${y-H*.3} Z`,fill:"#fff",stroke:C.pencil,"stroke-width":.6},g);});}
/* ---------- Tunnel, Sperrungen, Sichtwand ---------- */
function drawTunnels(g){Object.values(Wd.tiles).forEach(t=>{if(t.type!=="strasse"||!t.tunnel)return;const x0=t.x*T,y0=t.y*T,ns=t.arms.includes("N");
  const h=STREETS[t.kind].w/2+10;
  const r=ns?[x0+HT-h,y0+10,2*h,T-20]:[x0+10,y0+HT-h,T-20,2*h];
  el("rect",{x:r[0],y:r[1],width:r[2],height:r[3],fill:C.light,stroke:C.pencil,"stroke-width":.9,rx:4},g);
  for(let k=8;k<(ns?r[3]:r[2]);k+=7){if(ns)el("line",{x1:r[0]+2,y1:r[1]+k,x2:r[0]+r[2]-2,y2:r[1]+k-5,stroke:C.pencil,"stroke-width":.35,opacity:.6},g);
    else el("line",{x1:r[0]+k,y1:r[1]+2,x2:r[0]+k-5,y2:r[1]+r[3]-2,stroke:C.pencil,"stroke-width":.35,opacity:.6},g);}
  [0,1].forEach(e=>{const a=ns?{x:r[0],y:e?r[1]+r[3]-6:r[1],w:r[2],h:6}:{x:e?r[0]+r[2]-6:r[0],y:r[1],w:6,h:r[3]};el("rect",{x:a.x,y:a.y,width:a.w,height:a.h,fill:C.pencil,opacity:.75},g);});
  el("text",{x:x0+HT,y:y0+HT+4,"text-anchor":"middle",class:"hand","font-size":12,fill:C.ink,stroke:C.paper,"stroke-width":2.6,"paint-order":"stroke",transform:ns?`rotate(-90 ${x0+HT} ${y0+HT})`:""},g).textContent="Tunnel";});
  if(Wd.wall){const W_=Wd.wall,a=W_.at*T;const ln=W_.axis==="x"?{x1:a,y1:-8,x2:a,y2:Wd.rows*T+8}:{x1:-8,y1:a,x2:Wd.cols*T+8,y2:a};
    el("line",{...ln,stroke:C.p4,"stroke-width":2.2,"stroke-dasharray":"7 4",opacity:.8},g);
    el("text",{x:W_.axis==="x"?a+4:6,y:W_.axis==="x"?6:a-4,class:"hand","font-size":10,fill:C.p4},g).textContent="Sichtwand";}}
function blockOn(b,c,m){return b.from<=c&&(b.to==null||c<b.to)&&!(m&(1<<b.id));}
const ARTN={unfall:"Unfall",brand:"Brand",baustelle:"Baustelle"};
/* Vorwarnung: Sperrungen, die in den nächsten Minuten beginnen */
const WARN=5;
function soonWarn(){const c=Wd.start+round,list=(Wd.blocks||[]).filter(b=>b.zone&&b.from>c&&b.from-c<=WARN);
  const dy=E.dynSoon(Wd,c,3).map(d=>`⚠ In ${d.at-c} ${d.at-c===1?"Minute":"Minuten"} (${fmtTime(d.at)}) kommt ${DYN_NAME[d.art]} (Kachel ${E.kachelName(d.x,d.y)}).`).join(" ");
  if(!list.length)return dy;
  return(dy?dy+" ":"")+list.map(b=>`⚠ Achtung: In ${b.from-c} ${b.from-c===1?"Minute":"Minuten"} (${fmtTime(b.from)}) kommt ${b.art==="baustelle"?"eine Baustelle":b.art==="brand"?"ein Brand":"ein Unfall"} (orange markiert). Plant schon jetzt!`).join(" ");}
function drawDynW(){const c=Wd.start+round,ST=E.STREETS;
  const geo=(x,y,ns,from,f)=>{const cx=x*T+HT,cy=y*T+HT,t=tileAt(Wd,x,y),h=t&&ST[t.kind]?ST[t.kind].w/2:30,ff=(from==="S"||from==="E")?1-f:f;return ns?{x:cx-h+2*h*ff,y:cy,cx,cy,h}:{x:cx,y:cy-h+2*h*ff,cx,cy,h};};
  (Wd.dyn||[]).forEach(d=>{if(d.art!=="fuss")return;const g0=geo(d.x,d.y,d.ns,d.from,0);if(d.ns)zebra(gBlk,g0.cx-g0.h+1,g0.cy-16,g0.cx+g0.h-1,g0.cy+16,true);else zebra(gBlk,g0.cx-16,g0.cy-g0.h+1,g0.cx+16,g0.cy+g0.h-1,false);});
  E.dynSoon(Wd,c,3).forEach(d=>{const z=d.zone;warnMark(gBlk,z.cx,z.cy-12,`${fmtTime(d.at)} · noch ${d.at-c} Min.`);});
  E.dynState(Wd,c).forEach(o=>{if(o.art==="fuss"){const g=geo(o.x,o.y,o.ns,o.from,o.f);person(gBlk,g.x,g.y,o.ns?90:0);}
    else if(o.art==="fels"){const g=geo(o.x,o.y,o.ns,o.from,o.f),dir=(o.from==="N"||o.from==="W")?1:-1;rock(gBlk,g.x,g.y,o.ns?dir:0,o.ns?0:dir);}
    else if(o.art==="brücke"){const t=tileAt(Wd,o.x,o.y),h=ST[t.kind].w/2+3,cx=o.x*T+HT,cy=o.y*T+HT;if(o.ns)openBridge(gBlk,cx-h,o.y*T,cx+h,o.y*T+T,false);else openBridge(gBlk,o.x*T,cy-h,o.x*T+T,cy+h,true);
      el("text",{x:cx,y:cy-h-4,"text-anchor":"middle",class:"hand","font-size":10,fill:"#2f6fc0",stroke:C.paper,"stroke-width":2.4,"paint-order":"stroke"},gBlk).textContent="Klappbrücke offen";}
    else if(o.art==="schiff"){const P=o.path,a=P[Math.max(0,o.idx-1)],b=P[Math.min(P.length-1,o.idx+1)],ang=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI+(o.dir<0?180:0);ship(gBlk,o.x*T+HT,o.y*T+HT,ang);}});}
function drawBlocks(now){if(!gBlk)return;gBlk.innerHTML="";drawDynW();if(!Wd.blocks||!Wd.blocks.length)return;const c=Wd.start+round,m=clearedMask(S);
  Wd.blocks.forEach(b=>{if(!b.zone)return;const on=blockOn(b,c,m),soon=c<b.from;if(!on&&!soon)return;const P=b.zone.poly,x0=P[0][0],y0=P[0][1],w=P[1][0]-x0,h=P[2][1]-y0;
    if(on&&b.need){const Z=blauZone(b);el("rect",{x:Z.x0,y:Z.y0,width:Z.x1-Z.x0,height:Z.y1-Z.y0,rx:8,fill:"#2f6fc0","fill-opacity":.09,stroke:"#2f6fc0","stroke-width":1.4,"stroke-dasharray":"6 4"},gBlk);
      el("text",{x:(Z.x0+Z.x1)/2,y:Z.y1+11,"text-anchor":"middle",class:"hand","font-size":9,fill:"#2f6fc0",stroke:C.paper,"stroke-width":2.4,"paint-order":"stroke"},gBlk).textContent=`${VT[b.need].n}: im blauen Bereich 1 Runde mit 0 km/h stehen`;}
    if(soon&&b.from-c<=WARN){el("rect",{x:x0,y:y0,width:w,height:h,fill:"#ee8620","fill-opacity":.14,stroke:"#ee8620","stroke-width":1.6,"stroke-dasharray":"5 3"},gBlk);
      const cx=x0+w/2,cy=y0+h/2;el("path",{d:`M${cx} ${cy-10} l10 17 h-20 Z`,fill:"#ffd23a",stroke:C.ink,"stroke-width":.9},gBlk);el("text",{x:cx,y:cy+5,"text-anchor":"middle",class:"hand","font-size":11,fill:C.ink},gBlk).textContent="!";
      el("text",{x:cx,y:y0-3,"text-anchor":"middle",class:"hand","font-size":10,fill:"#b3560e",stroke:C.paper,"stroke-width":2.6,"paint-order":"stroke"},gBlk).textContent=`${ARTN[b.art]} ab ${fmtTime(b.from)} · noch ${b.from-c} Min.`;return;}
    el("rect",{x:x0,y:y0,width:w,height:h,fill:on?"#fff":"none",stroke:C.red,"stroke-width":on?1.6:1,"stroke-dasharray":on?"4 3":"2 3",opacity:on?.95:.6},gBlk);
    if(on){for(let k=0;k<5;k++){const cx=x0+w*(k+.5)/5,cy=y0+h/2;el("path",{d:`M${cx} ${cy-5} L${cx+3.5} ${cy+4} L${cx-3.5} ${cy+4} Z`,fill:"#ee8620",stroke:C.pencil,"stroke-width":.4},gBlk);}
      if(b.art==="brand"){const cx=x0+w/2,cy=y0+h/2;el("path",{d:`M${cx} ${cy-11} C${cx+9} ${cy-3} ${cx+6} ${cy+6} ${cx} ${cy+7} C${cx-6} ${cy+6} ${cx-9} ${cy-3} ${cx} ${cy-11} Z`,fill:"#e8502a",stroke:C.pencil,"stroke-width":.5},gBlk);el("path",{d:`M${cx} ${cy-4} C${cx+4} ${cy} ${cx+3} ${cy+5} ${cx} ${cy+6} C${cx-3} ${cy+5} ${cx-4} ${cy} ${cx} ${cy-4} Z`,fill:"#ffd23a"},gBlk);}
            if(b.art==="unfall"){const cx=x0+w/2,cy=y0+h/2;el("rect",{x:cx-14,y:cy-6,width:16,height:9,rx:2,fill:C.p2,stroke:C.pencil,"stroke-width":.5,transform:`rotate(-18 ${cx} ${cy})`},gBlk);el("rect",{x:cx-2,y:cy-3,width:16,height:9,rx:2,fill:C.p1,stroke:C.pencil,"stroke-width":.5,transform:`rotate(22 ${cx} ${cy})`},gBlk);}}
    el("text",{x:x0+w/2,y:y0-3,"text-anchor":"middle",class:"hand","font-size":9,fill:C.red,stroke:C.paper,"stroke-width":2.4,"paint-order":"stroke"},gBlk).textContent=ARTN[b.art]+(on?(b.to==null?` · ${VT[b.need].n} kommen lassen`:` bis ${fmtTime(b.to)}`):` ab ${fmtTime(b.from)}`);});}
function blauBlock(i){const v=Wd.vehicles[i],m=clearedMask(S),c=Wd.start+round;if(!v.t.blau||S[i].gone||!Wd.blocks)return null;return Wd.blocks.find(b=>b.need===v.key&&b.zone&&!(m&(1<<b.id))&&b.from<=c+1)||null;}
function blauNote(i){const v=Wd.vehicles[i],b=blauBlock(i);if(!b)return"";const k=blauFelder(Wd,v,S[i],b),wo={unfall:"beim Unfall",brand:"beim Brand",baustelle:"bei der Baustelle"}[b.art];
  if(k===0)return plan[i]===0?`Im blauen Bereich ${wo}. Mit 0 km/h eine Runde stehen bleiben: Dann ist die Strasse frei.`:`Du bist schon im blauen Bereich ${wo}! Stell auf 0 km/h, dann ist die Strasse nach dieser Runde frei.`;
  if(k==null)return`Blaulicht! Fahr in den blauen Bereich ${wo} und bleib dort eine Runde stehen.`;
  return k>0?`Blaulicht! Noch ${k} ${k===1?"Feld":"Felder"} bis zum blauen Bereich ${wo}. Dort eine Runde mit 0 km/h stehen bleiben.`:`Zu weit gefahren: ${-k} ${k===-1?"Feld":"Felder"} zurück in den blauen Bereich.`;}
/* ---------- Sicht: Berg, Wald und Tunnel verdecken ----------
   Gilt in Welten mit Tunnel, Berg oder Sichtwand, für Mitspielende auf ihrem eigenen Gerät (auch schon beim Einrichten).
   Von Front und Heck jedes eigenen Fahrzeugs aus wird zu jeder Kachel geschaut. Liegt dazwischen ein Berg, ein Wald oder ein Tunnel
   (ausser dem, in dem das Fahrzeug gerade ist), bleibt die Kachel weiss. Die Sichtwand verdeckt alles auf ihrer anderen Seite. */
const sightBlock=t=>!!t&&(t.type==="berg"||t.type==="wald"||t.type==="stadt"||(t.type==="strasse"&&!!t.tunnel));
const hasSight=()=>!!Wd&&(!!Wd.wall||Object.values(Wd.tiles).some(t=>t.type==="berg"||(t.type==="strasse"&&t.tunnel)));
function rayFree(ox,oy,tx,ty,skip){let cx=Math.floor(ox),cy=Math.floor(oy);const ex=Math.floor(tx),ey=Math.floor(ty),dx=tx-ox,dy=ty-oy,sx=Math.sign(dx),sy=Math.sign(dy);
  const tdx=dx?Math.abs(1/dx):1e9,tdy=dy?Math.abs(1/dy):1e9;let mx=dx?((sx>0?cx+1-ox:ox-cx)*tdx):1e9,my=dy?((sy>0?cy+1-oy:oy-cy)*tdy):1e9;
  for(let n=0;n<64;n++){if(cx===ex&&cy===ey)return true;if(mx<my){mx+=tdx;cx+=sx;}else{my+=tdy;cy+=sy;}if(cx===ex&&cy===ey)return true;
    const k=cx+","+cy;if(k!==skip&&sightBlock(Wd.tiles[k]))return false;}return true;}
const wallSide=(x,y)=>Wd.wall?Math.sign((Wd.wall.axis==="x"?x:y)-Wd.wall.at)||1:0;
let sightCache={key:"",val:null};
function sight(ss){if(NET.mode!=="player"||!hasSight())return null;
  const mine=Wd.vehicles.map((v,i)=>i).filter(i=>NET.assign[i]===NET.id&&!S[i].gone),eyes=[];
  /* Wer erst knapp (weniger als 20 mm) in der Tunnelkachel ist, steht noch davor. */
  const eyeAt=p=>{let px=p.x,py=p.y;const cx=Math.floor(px/T),cy=Math.floor(py/T),t=Wd.tiles[cx+","+cy];
    if(t&&t.type==="strasse"&&t.tunnel){const ns=t.arms.includes("N"),u=ns?py-cy*T:px-cx*T;if(u<20){if(ns)py=cy*T-1;else px=cx*T-1;}else if(u>T-20){if(ns)py=(cy+1)*T+1;else px=(cx+1)*T+1;}}
    const x=px/T,y=py/T,c=Math.floor(x)+","+Math.floor(y),t2=Wd.tiles[c],inT=!!(t2&&t2.type==="strasse"&&t2.tunnel);return{x,y,skip:inT?c:null,inT};};
  mine.forEach(i=>{const B=bodyAt(Wd.vehicles[i],ss[i],S[i].ln||0);eyes.push(eyeAt(B.f),eyeAt(B.r));});
  const key=eyes.map(e=>e.x.toFixed(2)+","+e.y.toFixed(2)).join(";")+"|"+mine.join(",");if(sightCache.key===key)return sightCache.val;
  const vis=new Set(),real=new Set(),inT=eyes.some(e=>e.inT);
  eyes.forEach(e=>real.add(Math.floor(e.x)+","+Math.floor(e.y)));
  for(let x=0;x<Wd.cols;x++)for(let y=0;y<Wd.rows;y++){const k=x+","+y;if(sightBlock(Wd.tiles[k])){vis.add(k);continue;}
    const pts=[[x+.5,y+.5],[x+.2,y+.2],[x+.8,y+.2],[x+.2,y+.8],[x+.8,y+.8]];
    if(eyes.some(e=>(Math.floor(e.x)===x&&Math.floor(e.y)===y)||pts.some(([px,py])=>(!Wd.wall||inT||wallSide(e.x,e.y)===wallSide(px,py))&&rayFree(e.x,e.y,px,py,e.skip)))){vis.add(k);real.add(k);}}
  const hidden=[];for(let x=0;x<Wd.cols;x++)for(let y=0;y<Wd.rows;y++)if(!vis.has(x+","+y))hidden.push([x,y]);
  const cellOf=(px,py)=>Math.floor(px/T)+","+Math.floor(py/T),hidVeh=new Set();
  Wd.vehicles.forEach((v,i)=>{if(mine.includes(i)||S[i].gone)return;const B=bodyAt(v,ss[i],S[i].ln||0);if(!real.has(cellOf(B.f.x,B.f.y))&&!real.has(cellOf(B.r.x,B.r.y)))hidVeh.add(i);});
  const val={vis:real,hidden,hidVeh,none:!mine.length,eye:eyes[0],cellOf};sightCache={key,val};return val;}
let hidSig="";
function drawFog(ss){if(!gFog)return;gFog.innerHTML="";const sg=sight(ss);
  if(sg&&sg.hidden.length){sg.hidden.forEach(([x,y])=>el("rect",{x:x*T-.5,y:y*T-.5,width:T+1,height:T+1,fill:C.paper},gFog));
    const e=sg.eye,[lx,ly]=e?sg.hidden.reduce((b,c)=>Math.hypot(c[0]+.5-e.x,c[1]+.5-e.y)<Math.hypot(b[0]+.5-e.x,b[1]+.5-e.y)?c:b):sg.hidden[0];
    el("text",{x:lx*T+HT,y:ly*T+HT+4,"text-anchor":"middle",class:"hand","font-size":12,fill:C.p4},gFog).textContent=sg.none?"Verdeckt, bis du dein Fahrzeug hast":"Verdeckt: fragt nach!";}
  const hv=sg?sg.hidVeh:new Set(),sig=[...hv].join(",");
  if(sig!==hidSig){hidSig=sig;Wd.vehicles.forEach((v,i)=>{const c=$("card"+i);if(c)c.classList.toggle("versteckt",hv.has(i));});
    const c0=$("card0"),box=c0&&c0.parentNode;if(box){let n=box.querySelector(".verstecktinfo");if(!n){n=document.createElement("p");n.className="verstecktinfo hint";box.appendChild(n);}
      n.hidden=!hv.size;n.textContent=hv.size===1?"Ein Fahrzeug ist auf der anderen Seite. Fragt nach, wo es ist!":`${hv.size} Fahrzeuge sind auf der anderen Seite. Fragt nach, wo sie sind!`;}}
  return sg;}

/* ---------- Zufall: Wer fährt was? ---------- */
let DRV=[],DRVN=[];try{DRVN=JSON.parse(localStorage.getItem("av-drv")||"[]");}catch(e){}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function drawDrivers(){if(!Wd)return;DRV=Wd.vehicles.map(()=>"");if(!DRVN.length){showDrivers();return;}const ids=shuffle(Wd.vehicles.map((v,i)=>i)),nm=shuffle(DRVN);ids.forEach((i,k)=>{DRV[i]=nm[k%nm.length];});showDrivers();}
function showDrivers(){if(!Wd)return;Wd.vehicles.forEach((v,i)=>{const e=$("drv"+i);if(!e)return;const n=DRV[i];e.hidden=!n;e.textContent=n?`Fährt: ${n}`:"";});}
$("drawform").onsubmit=e=>{e.preventDefault();DRVN=$("drawnames").value.split(/[,;\n]+/).map(s=>s.trim()).filter(Boolean);try{localStorage.setItem("av-drv",JSON.stringify(DRVN));}catch(e){}drawDrivers();
  if(DRVN.length)say(`Das Los hat entschieden: ${Wd.vehicles.map((v,i)=>`${DRV[i]} fährt ${v.label}`).join(", ")}.`,"good");};
$("drawclear").onclick=()=>{DRVN=[];$("drawnames").value="";try{localStorage.setItem("av-drv","[]");}catch(e){}drawDrivers();};
$("drawnames").value=DRVN.join(", ");
$("netrandom").onclick=()=>{const pl=NET.clients.filter(c=>c.role!=="host");if(!pl.length){say("Noch keine Geräte verbunden.","bad");return;}const ids=shuffle(Wd.vehicles.map((v,i)=>i)),ps=shuffle(pl);
  ids.forEach((i,k)=>{NET.assign[i]=ps[k%ps.length].id;});NET.ready={};renderNetPanel();update();say("Das Los hat die Fahrzeuge verteilt.","good");};

/* ---------- Gemeinsam spielen im WLAN ---------- */

const SIDE_DE={N:"oben",E:"rechts",S:"unten",W:"links"};
/* ---------- Baukasten V2 ---------- */
let M=null,sel=null,undoS=[],redoS=[],lastText="",tmr=null,pendingRun=null,bLvl=-1;
const FORMS=[["gerade","Gerade",["W","E"]],["kurve","Kurve",["E","S"]],["einm","Einmündung",["W","E","S"]],["kreuz","Kreuzung",["N","E","S","W"]],["ende","Sackgasse",["W"]]];
const ROT={N:"E",E:"S",S:"W",W:"N"};
const rotArms=(arms,n)=>{let a=arms.slice();for(let k=0;k<n;k++)a=a.map(d=>ROT[d]);return a;};
function formOf(arms){const s=new Set(arms);for(const [k,,base] of FORMS)for(let r=0;r<4;r++){const a=rotArms(base,r);if(a.length===s.size&&a.every(d=>s.has(d)))return[k,r];}return["gerade",0];}
const PLACE_CHOICES=["Zuhause","Grosi","Bahnhof","Lädeli","Schulhaus","Sportplatz","Baustelle","Kiesgrube","Spital","Post","Bäckerei","Park"];
function fromParsed(P){
  const tiles={};Object.values(P.tiles).forEach(t=>{if(t.type==="strasse"){const stops=Object.keys(t.signs).filter(d=>t.signs[d]==="stop");
      tiles[t.x+","+t.y]={x:t.x,y:t.y,type:"strasse",kind:t.kind,arms:t.arms.slice(),stops,prio:t.prio&&!t.prioAuto?t.prio.slice():[],regel:t.regel,bay:t.bay,to:t.to,quer:t.quer||null,rail:t.rail||null,insel:!!t.insel,eng:t.eng||null,tunnel:!!t.tunnel,bus:t.bus||null,velo:!!t.velo};}
    else if(t.type==="gleis")tiles[t.x+","+t.y]={x:t.x,y:t.y,type:"gleis",arms:t.arms.slice(),station:t.station||null,bridge:!!t.bridge};
    else tiles[t.x+","+t.y]={x:t.x,y:t.y,type:t.type,axis:t.axis||"NS",zuf:t.zuf||null};});
  const places=[],halts=[];Object.values(P.places).forEach(p=>p.kind==="halt"?halts.push({name:p.name,line:p.line,x:p.x,y:p.y}):p.auto?0:places.push({name:p.name,x:p.x,y:p.y,side:p.side}));
  return{name:P.name,start:P.start,story:P.story,outro:P.outro,hint:P.hint,cols:P.cols,rows:P.rows,tiles,places,halts,lines:JSON.parse(JSON.stringify(P.lines)),
    dyn:(P.dynRaw||[]).map(d=>JSON.parse(JSON.stringify(d))),
    blocks:(P.blocks||[]).map(b=>({x:b.x,y:b.y,from:b.from,to:b.to,side:b.side,art:b.art,need:b.need||null})),wall:P.wall?{...P.wall}:null,
    trains:(P.trainsRaw||[]).map(r=>({name:r.name,dep:r.dep,takt:r.takt||0,a:r.a.slice(0,2),b:r.b.slice(0,2)})),verkehr:(P.trafficRaw||[]).map(r=>r.raw),
    vehicles:P.vehicles.map(v=>({key:v.key,line:v.line||"",person:v.person,from:v.from||"",to:v.to||"",via:v.via&&v.via.length>2?v.via.slice(1,-1):[],deadline:v.deadline,intent:v.intent}))};}
function toTextW(M){const o=[`name: ${M.name}`,`start: ${fmtTime(M.start)}`];
  if(M.story)o.push(`geschichte: ${M.story}`);if(M.outro)o.push(`ende: ${M.outro}`);if(M.hint)o.push(`hinweis: ${M.hint}`);
  o.push(`karte: ${M.cols} ${M.rows}`);
  Object.values(M.tiles).sort((a,b)=>a.y-b.y||a.x-b.x).forEach(t=>{if(t.x>=M.cols||t.y>=M.rows)return;
    if(t.type==="strasse"){const opt=[];if(t.stops&&t.stops.length)opt.push("stop="+t.stops.join(","));if(t.prio&&t.prio.length)opt.push("vortritt="+t.prio.join(""));
      if(t.regel==="frei")opt.push("regel=frei");if(t.bay)opt.push("ausweichstelle="+t.bay);if(t.to)opt.push("bis="+STREETS[t.to].n);if(t.quer&&t.arms.length>=3)opt.push("quer="+STREETS[t.quer].n);if(t.rail)opt.push("bahn="+t.rail);if(t.insel)opt.push("insel");if(t.eng)opt.push("engstelle="+t.eng);if(t.tunnel)opt.push("tunnel");if(t.bus)opt.push((t.velo?"veloweg=":"busspur=")+t.bus);
      o.push(`kachel: ${t.x} ${t.y} ${STREETS[t.kind].n} ${t.arms.join("")}${opt.length?" "+opt.join(" "):""}`);}
    else if(t.type==="wasser")o.push(`kachel: ${t.x} ${t.y} Wasser ${t.axis}`);
    else if(t.type==="gleis")o.push(`kachel: ${t.x} ${t.y} Gleis ${t.arms.join("")}${t.station?" bahnhof="+t.station.replace(/\s+/g,"_"):""}${t.bridge?" brücke":""}`);
    else o.push(`kachel: ${t.x} ${t.y} ${t.type[0].toUpperCase()+t.type.slice(1)}${t.type==="parkplatz"&&t.zuf?" "+t.zuf:""}`);});
  M.places.forEach(p=>o.push(`ort: ${p.name} ${p.x} ${p.y} ${p.side}`));
  M.halts.forEach(p=>o.push(`haltestelle: ${p.name} ${p.line} ${p.x} ${p.y}`));
  Object.entries(M.lines).forEach(([k,l])=>o.push(`linie: ${k} | ${l.join(", ")}`));
  (M.dyn||[]).forEach(d=>o.push(d.art==="fuss"?`fussgänger: ${d.x} ${d.y} ${fmtTime(d.t0)} schritte=${d.n} pause=${d.p}`:d.art==="fels"?`fels: ${d.x} ${d.y} ${fmtTime(d.t0)} alle=${d.every}${d.von?" von="+d.von:""}`:`schiff: ${d.a[0]} ${d.a[1]} → ${d.b[0]} ${d.b[1]} ${fmtTime(d.t0)} pause=${d.p||5}`));
  (M.blocks||[]).forEach(b=>o.push(`sperrung: ${b.x} ${b.y} ${fmtTime(b.from)} ${b.to==null?"-":fmtTime(b.to)}${b.side?" seite="+b.side:""}${b.art!=="baustelle"?" "+b.art:""}${b.need?" räumt="+b.need:""}`));
  if(M.wall)o.push(`sichtwand: ${M.wall.axis} ${M.wall.at}`);
  (M.trains||[]).forEach(z=>o.push(`zug: ${z.name} | ${fmtTime(z.dep)} | ${z.a[0]} ${z.a[1]} → ${z.b[0]} ${z.b[1]}${z.takt?` | alle ${z.takt}`:""}`));
  (M.verkehr||[]).forEach(t=>o.push(`verkehr: ${t}`));
  M.vehicles.forEach(v=>{const nm=VT[v.key].n;o.push(`fahrzeug: ${nm}${v.line?" "+v.line:""} | ${v.person} | ${[v.from,...(v.via||[]),v.to].join(" → ")} | ${v.deadline!=null?fmtTime(v.deadline):""} | ${v.intent||""}`);});
  return o.join("\n");}
function flush(){if(pendingRun){clearTimeout(tmr);pendingRun();}}
function commit(rebuild,now){clearTimeout(tmr);const run=()=>{pendingRun=null;const t=toTextW(M);if(!isCustom(lvl)){customs.push(t);saveCustoms();lvl=NB+customs.length-1;buildNav();}if(t!==lastText){undoS.push(lastText);redoS=[];lastText=t;}
    setText(lvl,t);$("lvtext").value=t;const nb=document.querySelector(`#levels button[data-i="${lvl}"]`);if(nb)nb.innerHTML=`<span class="n">✎</span>${esc(M.name)}`;
    loadLevel(lvl,true);if(rebuild)buildBuilder();else{drawGrid();updUndo();}};
  pendingRun=run;if(now||rebuild)run();else tmr=setTimeout(run,350);}
function updUndo(){$("undoB").disabled=!undoS.length;$("redoB").disabled=!redoS.length;}
function restore(t){setText(lvl,t);lastText=t;loadLevel(lvl);}
const timeOpts=(sel_,withNone)=>{let o=withNone?`<option value="">keine</option>`:"";for(let t=6*60;t<=9*60;t++)if(t%5===0||t===sel_)o+=`<option value="${t}"${t===sel_?" selected":""}>${fmtTime(t)}</option>`;return o;};
const allNames=()=>M.places.map(p=>p.name).concat(Wd?Object.values(Wd.places).filter(p=>p.auto).map(p=>p.name):[]).concat(M.halts.map(p=>p.name));
const nameOpts=sel_=>{const l=allNames();if(sel_&&!l.includes(sel_))l.unshift(sel_);return l.map(n=>`<option${n===sel_?" selected":""}>${esc(n)}</option>`).join("");};
function bind(id,ev,fn){const e=$(id);if(e)e.addEventListener(ev,fn);}

/* Raster mit Mini-Kacheln */
function tileSvg(t,cx){const s=44,c=s/2;let g="";
  if(!t)return `<svg viewBox="0 0 ${s} ${s}" aria-hidden="true"></svg>`;
  if(t.type==="wasser")g=t.axis==="NS"?`<rect x="${c-8}" y="0" width="16" height="${s}" fill="var(--water)"/>`:t.axis==="EW"?`<rect y="${c-8}" x="0" height="16" width="${s}" fill="var(--water)"/>`:
    (()=>{const cx=t.axis[1]==="E"?s:0,cy=t.axis[0]==="S"?s:0,a=[cx===0?c:s-c,cy],b=[cx,cy===0?c:s-c];return`<path d="M${a[0]} ${a[1]} A${c} ${c} 0 0 ${(t.axis==="NE"||t.axis==="SW")?0:1} ${b[0]} ${b[1]}" fill="none" stroke="var(--water)" stroke-width="16"/>`;})();
  else if(t.type==="gleis"){const [a,b]=t.arms,P1=[c+DIR[a][0]*c,c+DIR[a][1]*c],P2=[c+DIR[b][0]*c,c+DIR[b][1]*c];
    g=`<path d="M${P1[0]} ${P1[1]} Q${c} ${c} ${P2[0]} ${P2[1]}" fill="none" stroke="var(--ink)" stroke-width="7" stroke-dasharray="1.5 2.5"/><path d="M${P1[0]} ${P1[1]} Q${c} ${c} ${P2[0]} ${P2[1]}" fill="none" stroke="var(--ink)" stroke-width="1.6"/>`;
    if(t.station)g+=`<rect x="4" y="4" width="16" height="9" rx="1.5" fill="#fff" stroke="var(--pencil)" stroke-width=".8"/><text x="12" y="11" text-anchor="middle" font-size="7" fill="#222">B</text>`;}
  else if(t.type!=="strasse")g=`<circle cx="14" cy="16" r="5" fill="var(--lawn)" opacity=".7"/><circle cx="29" cy="27" r="6" fill="var(--lawn)" opacity=".7"/>`;
  else{const w=Math.max(4,STREETS[t.kind].w/150*s);
    if(STREETS[t.kind].bridge)g+=t.arms.includes("N")?`<rect y="${c-8}" x="0" height="16" width="${s}" fill="var(--water)"/>`:`<rect x="${c-8}" y="0" width="16" height="${s}" fill="var(--water)"/>`;
    if(t.arms.length===2&&OPP[t.arms[0]]!==t.arms[1]){const [a,b]=t.arms;
      const P1=[c+DIR[a][0]*c,c+DIR[a][1]*c],P2=[c+DIR[b][0]*c,c+DIR[b][1]*c];g+=`<path d="M${P1[0]} ${P1[1]} Q${c} ${c} ${P2[0]} ${P2[1]}" fill="none" stroke="var(--pencil)" stroke-width="${w}" opacity=".35"/>`;}
    else t.arms.forEach(d=>{const m=[c+DIR[d][0]*c,c+DIR[d][1]*c];g+=`<line x1="${c}" y1="${c}" x2="${m[0]}" y2="${m[1]}" stroke="var(--pencil)" stroke-width="${w}" opacity=".35" stroke-linecap="square"/>`;});
    if(t.rail)g+=t.rail==="NS"?`<line x1="${c}" y1="0" x2="${c}" y2="${s}" stroke="var(--ink)" stroke-width="7" stroke-dasharray="1.5 2.5"/><line x1="${c}" y1="0" x2="${c}" y2="${s}" stroke="var(--ink)" stroke-width="1.6"/>`:`<line y1="${c}" x1="0" y2="${c}" x2="${s}" stroke="var(--ink)" stroke-width="7" stroke-dasharray="1.5 2.5"/><line y1="${c}" x1="0" y2="${c}" x2="${s}" stroke="var(--ink)" stroke-width="1.6"/>`;
    if(t.stops&&t.stops.length)g+=`<circle cx="${s-7}" cy="7" r="4" fill="var(--red)"/>`;
    if(t.regel==="frei")g+=`<text x="${c}" y="${c+4}" text-anchor="middle" font-size="11" fill="var(--p4)">?</text>`;}
  return `<svg viewBox="0 0 ${s} ${s}" aria-hidden="true">${g}</svg>`;}
function drawGrid(){const box=$("bGrid");if(!box)return;box.innerHTML="";box.style.gridTemplateColumns=`repeat(${M.cols},44px)`;
  box.onpointermove=e=>{if(!painting)return;const c=document.elementFromPoint(e.clientX,e.clientY);const cell=c&&c.closest(".cell");if(cell)cellEnter(+cell.dataset.x,+cell.dataset.y);};
  for(let y=0;y<M.rows;y++)for(let x=0;x<M.cols;x++){const t=M.tiles[x+","+y],b=h("button",{class:"cell"+(sel&&sel[0]===x&&sel[1]===y?" on":""),type:"button","aria-label":`Kachel ${E.kachelName(x,y)}`,"data-x":x,"data-y":y});
    b.innerHTML=tileSvg(t);const marks=M.places.filter(p=>p.x===x&&p.y===y).map(p=>p.name[0]).concat(M.halts.filter(p=>p.x===x&&p.y===y).map(p=>p.line));
    if(marks.length){const m=h("span",{class:"mk"});m.textContent=marks.join(" ");b.appendChild(m);}
    b.onpointerdown=e=>{try{b.releasePointerCapture(e.pointerId);}catch(err){}cellDown(x,y,e);};b.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();cellDown(x,y,e);}};box.appendChild(b);}}
/* Bauen in vier Stufen: 1 Fläche, 2 Strassen, 3 Fahrzeuge und Orte, 4 Schilder und Zeiten. Jede Einstellung gibt es nur in einer Stufe. */
/* Drei Stufen für die Kinder: 1 Landschaft und Strassen, 2 Orte und Fahrzeuge, 3 Feinheiten. Intern heissen sie 2, 3, 4. */
const BSTEPS=[["1","Landschaft + Strassen"],["2","Orte + Fahrzeuge"],["3","Feinheiten (freiwillig)"]];
const stS={get(k,d){try{const v=localStorage.getItem("av5-"+k);return v==null?d:v;}catch(e){return d;}},set(k,v){try{localStorage.setItem("av5-"+k,v);}catch(e){}}};
let STEP=Math.max(2,+(stS.get("bau-step","2"))||2);
function setStep(n){STEP=Math.max(2,Math.min(4,n+1));stS.set("bau-step",String(n));sel=null;buildBuilder();if(BAU&&BAU.stepChanged)BAU.stepChanged();}
function drawSteps(){const box=$("bSteps");if(!box)return;$("edbox").dataset.step=STEP;
  /* Die Stufen wählt man nur in der Bauleiste über der Karte; hier steht nur, wo man ist */
  const cur=BSTEPS[STEP-2]||BSTEPS[0];box.innerHTML=`<b class="hand">Stufe ${cur[0]}: ${cur[1]}</b>`;}
function drawInspector(){const box=$("bInsp");
  if(STEP===1){box.innerHTML="";return;}
  if(!sel){box.innerHTML=`<p class="hintline">${STEP===2?"Tippe auf der Karte auf eine Strasse, ein Gleis oder Wasser.":STEP===3?"Tippe auf eine Strasse, um dort einen Ort oder eine Haltestelle zu setzen.":"Tippe auf eine Kreuzung (Vortritt, Stopp) oder eine Strasse (Sperrung)."}</p>`;return;}
  const [x,y]=sel,k=x+","+y,t=M.tiles[k];
  const typeBtns=[["leer","Leer"],["strasse","Strasse"],["gleis","Gleis"],["wasser","Wasser"],["park","Park"],["wald","Wald"],["berg","Berg"],["stadt","Stadt"],["parkplatz","Parkplatz"]].map(([v,l])=>`<button type="button" data-ty="${v}" aria-pressed="${(t?t.type:"leer")===v}">${l}</button>`).join("");
  let html=`<div class="ihead"><b>Kachel ${E.kachelName(x,y)}</b>${STEP===2?`<span class="seg">${typeBtns}</span>`:t?`<span class="tag">${t.type==="strasse"?STREETS[t.kind].n:t.type}</span>`:""}</div>`;
  const S2=STEP===2,S3=STEP===3,S4=STEP===4;
  if(S2&&t&&t.type==="strasse"){const [f,r]=formOf(t.arms);
    html+=`<div class="frow"><label for="iKind">Strasse</label><select id="iKind">${Object.entries(STREETS).map(([kk,s])=>`<option value="${kk}"${kk===t.kind?" selected":""}>${s.n} (${s.w} mm)</option>`).join("")}</select></div>
      <div class="frow"><span class="lab">Form</span><span class="seg">${FORMS.map(([fk,fl])=>`<button type="button" data-form="${fk}" aria-pressed="${fk===f}">${fl}</button>`).join("")}</span><button type="button" id="iRot">↻ drehen</button></div>`;
    if(t.arms.length>=3)html+=`<div class="frow"><label for="iQuer">Querstrasse</label><select id="iQuer"><option value="">gleich wie ${STREETS[t.kind].n}</option>${Object.entries(STREETS).filter(([kk,s2])=>kk!==t.kind&&!s2.bridge).map(([kk,s2])=>`<option value="${kk}"${kk===t.quer?" selected":""}>${s2.n} (${s2.w} mm)</option>`).join("")}</select></div>`;
    if(false){html+=`<div class="frow"><span class="lab">Stopp-Tafel bei</span><span class="seg">${t.arms.map(d=>`<button type="button" data-stop="${d}" aria-pressed="${t.stops.includes(d)}">${SIDE_DE[d]}</button>`).join("")}</span></div>
      <div class="frow"><span class="lab">Hauptstrasse</span><span class="seg">${t.arms.map(d=>`<button type="button" data-prio="${d}" aria-pressed="${t.prio.includes(d)}">${SIDE_DE[d]}</button>`).join("")}</span></div>

      <div class="frow"><span class="lab">Regel</span><span class="seg"><button type="button" data-regel="rechts" aria-pressed="${t.regel!=="frei"}">Rechtsvortritt / Tafeln</button><button type="button" data-regel="frei" aria-pressed="${t.regel==="frei"}">absprechen</button></span></div>`;}
    if(f==="gerade"){const sides=t.arms.includes("N")?["W","E"]:["N","S"];
      html+=`<div class="frow"><span class="lab">Ausweichstelle</span><span class="seg"><button type="button" data-bay="" aria-pressed="${!t.bay}">keine</button>${sides.map(d=>`<button type="button" data-bay="${d}" aria-pressed="${t.bay===d}">${SIDE_DE[d]}</button>`).join("")}</span></div>
        <div class="frow"><span class="lab">Bahnübergang</span><span class="seg"><button type="button" data-rail="" aria-pressed="${!t.rail}">keiner</button><button type="button" data-rail="1" aria-pressed="${!!t.rail}">Gleis quer</button></span></div>
        <div class="frow"><span class="lab">Hindernis</span><span class="seg"><button type="button" data-obst="" aria-pressed="${!t.insel&&!t.eng}">keins</button><button type="button" data-obst="insel" aria-pressed="${!!t.insel}">Verkehrsinsel</button>${sides.map(d=>`<button type="button" data-obst="${d}" aria-pressed="${t.eng===d}">Einengung ${SIDE_DE[d]}</button>`).join("")}</span></div>
        <div class="frow"><span class="lab">Seitenspur</span><span class="seg"><button type="button" data-bus="" aria-pressed="${!t.bus}">keine</button>${t.arms.length===2&&OPP[t.arms[0]]===t.arms[1]?t.arms.map(d=>RIGHTOF[OPP[d]]).map(d=>(STREETS[t.kind].c?`<button type="button" data-bus="${d}" aria-pressed="${t.bus===d&&!t.velo}">Busspur ${SIDE_DE[d]}</button>`:"")+`<button type="button" data-bus="${d}" data-velo="1" aria-pressed="${t.bus===d&&!!t.velo}">Veloweg ${SIDE_DE[d]}</button>`).join(""):""}</span></div>
        <div class="frow"><span class="lab">Tunnel</span><span class="seg"><button type="button" data-tun="" aria-pressed="${!t.tunnel}">nein</button><button type="button" data-tun="1" aria-pressed="${!!t.tunnel}">Tunnel</button></span></div>
        <div class="frow"><label for="iTo">Übergang zu</label><select id="iTo"><option value="">kein Übergang</option>${Object.entries(STREETS).filter(([kk])=>kk!==t.kind).map(([kk,s])=>`<option value="${kk}"${kk===t.to?" selected":""}>${s.n} (${t.arms.includes("N")?"unten":"rechts"})</option>`).join("")}</select></div>`;}}
  if(S4&&t&&t.type==="strasse"&&t.arms.length>=3)html+=`<div class="frow"><span class="lab">Stopp-Tafel bei</span><span class="seg">${t.arms.map(d=>`<button type="button" data-stop="${d}" aria-pressed="${t.stops.includes(d)}">${SIDE_DE[d]}</button>`).join("")}</span></div>
      <div class="frow"><span class="lab">Hauptstrasse</span><span class="seg">${t.arms.map(d=>`<button type="button" data-prio="${d}" aria-pressed="${t.prio.includes(d)}">${SIDE_DE[d]}</button>`).join("")}</span></div>
      <div class="frow"><span class="lab">Regel</span><span class="seg"><button type="button" data-regel="rechts" aria-pressed="${t.regel!=="frei"}">Rechtsvortritt / Tafeln</button><button type="button" data-regel="frei" aria-pressed="${t.regel==="frei"}">absprechen</button></span></div>`;
  if(S4&&t&&t.type==="strasse"&&t.arms.length<3)html+=`<p class="meta">Vortritt und Tafeln gibt es bei Kreuzungen und Einmündungen.</p>`;
  if(S2&&t&&t.type==="gleis"){const curve=OPP[t.arms[0]]!==t.arms[1];
    html+=`<div class="frow"><span class="lab">Form</span><span class="seg"><button type="button" data-gform="g" aria-pressed="${!curve}">Gerade</button><button type="button" data-gform="k" aria-pressed="${curve}">Kurve</button></span><button type="button" id="iGRot">↻ drehen</button></div>
      <div class="frow"><label for="iStation">Bahnhof</label><input id="iStation" value="${esc(t.station||"")}" placeholder="Name, z.B. Seebach" size="12"></div>
      ${curve?"":`<div class="frow"><span class="lab">Über Wasser</span><span class="seg"><button type="button" data-gbr="" aria-pressed="${!t.bridge}">nein</button><button type="button" data-gbr="1" aria-pressed="${!!t.bridge}">Eisenbahnbrücke</button></span></div>`}`;}
  if(S2&&t&&t.type==="parkplatz"){const z=t.zuf||"";html+=`<div class="frow"><span class="lab">Zufahrt</span><span class="seg">${[["N","↑ oben"],["E","→ rechts"],["S","↓ unten"],["W","← links"]].map(([d,l])=>`<button type="button" data-zuf="${d}" aria-pressed="${z.includes(d)}">${l}</button>`).join("")}</span></div><p class="meta">Eine bis vier Seiten. Ohne Angabe: zur nächsten Strasse.</p>`;}
  if(S2&&t&&t.type==="wasser")html+=`<div class="frow"><span class="lab">Richtung</span><span class="seg">${[["NS","│ senkrecht"],["EW","─ waagrecht"],["NE","└ Kurve"],["SE","┌ Kurve"],["SW","┐ Kurve"],["NW","┘ Kurve"]].map(([a,l])=>`<button type="button" data-axis="${a}" aria-pressed="${t.axis===a}">${l}</button>`).join("")}</span></div>`;
  if(t&&t.type==="strasse"){
    const here=M.places.filter(p=>p.x===x&&p.y===y),hh=M.halts.filter(p=>p.x===x&&p.y===y);
    if(S3)html+=`<div class="frow"><span class="lab">Orte hier</span><span>${here.map(p=>`<span class="tag">${esc(p.name)} (${SIDE_DE[p.side]})</span>`).join(" ")||"–"}</span></div>
      <p class="meta">Orte setzt du mit dem Pinsel «Ort» direkt auf der Karte.</p>
      <div class="frow"><span class="lab">Haltestellen hier</span><span>${hh.map(p=>`<span class="tag yel">${esc(p.name)} · ${esc(p.line)}</span>`).join(" ")||"–"}</span></div>
      <div class="frow"><label for="iHaltName">Haltestelle</label><input id="iHaltName" placeholder="Name, z.B. Post" size="10"><input id="iHaltLine" value="13" size="3" aria-label="Linie"><button type="button" id="iAddHalt">+ Haltestelle</button></div>`;
    if(S4)html+=`<div class="frow"><span class="lab">Sperrungen hier</span><span>${(M.blocks||[]).map((b,j)=>b.x===x&&b.y===y?`<span class="tag">${({unfall:"Unfall",brand:"Brand",baustelle:"Baustelle"})[b.art]} ${fmtTime(b.from)}–${b.to==null?(VT[b.need]?VT[b.need].n:"?"):fmtTime(b.to)}${b.side?" ("+SIDE_DE[b.side]+")":""} <button type="button" data-blx="${j}" aria-label="entfernen">✕</button></span>`:"").join(" ")||"–"}</span></div>
      <div class="frow"><label for="iBlA">Sperrung</label><select id="iBlA">${timeOpts(M.start+1)}</select><select id="iBlB" aria-label="bis">${timeOpts(M.start+5)}</select><select id="iBlS" aria-label="Spur"><option value="">ganze Strasse</option>${t.arms.map(d=>`<option value="${d}">nur ${SIDE_DE[d]}</option>`).join("")}</select><select id="iBlK" aria-label="Art"><option value="unfall">Unfall</option><option value="brand">Brand</option><option value="baustelle">Baustelle</option></select><select id="iBlN" aria-label="Wer räumt?"><option value="">Ende nach Zeit</option><option value="polizei">räumt Polizei</option><option value="ambulanz">räumt Ambulanz</option><option value="feuerwehr">räumt Feuerwehr</option></select><button type="button" id="iAddBl">+ Sperrung</button></div>`;}
  /* Hindernisse im Takt (Stufe 3, intern 4): Fussgänger, Felsbrocken auf gerader Strasse, Schiff auf dem Wasser */
  const straight=t&&t.type==="strasse"&&t.arms.length===2&&OPP[t.arms[0]]===t.arms[1],onWater=t&&(t.type==="wasser"||(t.type==="strasse"&&t.kind==="brücke"));
  if(S4&&(straight||onWater)){const here=(M.dyn||[]).map((d,j)=>[d,j]).filter(([d])=>d.art==="schiff"?onWater&&(d.a[0]===x&&d.a[1]===y||d.b[0]===x&&d.b[1]===y):d.x===x&&d.y===y);
    html+=`<div class="frow"><span class="lab">Im Takt</span><span>${here.map(([d,j])=>`<span class="tag">${({fuss:"Fussgänger",fels:"Felsbrocken",schiff:"Schiff"})[d.art]} ab <select data-dt="${j}">${timeOpts(d.t0)}</select>${d.art==="fels"?` alle <input data-de="${j}" type="number" min="5" max="40" value="${d.every}" style="width:3.2em">`:` Pause <input data-dp="${j}" type="number" min="1" max="20" value="${d.p||5}" style="width:3.2em">`} <button type="button" data-dx="${j}" aria-label="entfernen">✕</button></span>`).join(" ")||"–"}</span></div>
      <div class="frow"><span class="lab"></span><span class="seg">${straight&&t.kind!=="brücke"?`<button type="button" data-dadd="fuss">+ Fussgänger (Zebrastreifen)</button><button type="button" data-dadd="fels">+ Felsbrocken</button>`:""}${onWater?`<button type="button" data-dadd="schiff">+ Schiff auf dem Fluss</button>`:""}</span></div>`;}
  box.innerHTML=html;
  box.querySelectorAll("[data-dadd]").forEach(b=>b.onclick=()=>{const art=b.dataset.dadd;M.dyn=M.dyn||[];
    if(art==="fuss"){M.dyn.push({art,x,y,t0:M.start+1,n:5,p:5});t.insel=true;t.eng=null;t.bay=null;}
    else if(art==="fels")M.dyn.push({art,x,y,t0:M.start+2,every:12,von:null});
    else{const W2=q=>{const u=M.tiles[q[0]+","+q[1]];return u&&(u.type==="wasser"||(u.type==="strasse"&&u.kind==="brücke")||(u.type==="gleis"&&u.bridge));};
      const far=s0=>{const seen={[s0.join()]:1},Q=[s0];let last=s0;while(Q.length){const q=Q.shift();last=q;for(const d of Object.values(DIR)){const n=[q[0]+d[0],q[1]+d[1]];if(W2(n)&&!seen[n.join()]){seen[n.join()]=1;Q.push(n);}}}return last;};
      const A=far([x,y]),B2=far(A);if(A.join()===B2.join()){say("Der Fluss ist zu kurz für ein Schiff.","bad");return;}M.dyn.push({art,a:A,b:B2,t0:M.start+1,p:5});}
    commit(true);});
  box.querySelectorAll("[data-dx]").forEach(b=>b.onclick=()=>{M.dyn.splice(+b.dataset.dx,1);commit(true);});
  box.querySelectorAll("[data-dt]").forEach(b=>b.onchange=()=>{M.dyn[+b.dataset.dt].t0=+b.value;commit(true);});
  box.querySelectorAll("[data-de]").forEach(b=>b.onchange=()=>{M.dyn[+b.dataset.de].every=Math.max(5,+b.value||12);commit(true);});
  box.querySelectorAll("[data-dp]").forEach(b=>b.onchange=()=>{M.dyn[+b.dataset.dp].p=Math.max(1,+b.value||5);commit(true);});
  box.querySelectorAll("[data-ty]").forEach(b=>b.onclick=()=>{const ty=b.dataset.ty;if(ty==="leer")delete M.tiles[k];
    else if(ty==="gleis"){M.tiles[k]={x,y,type:"gleis",arms:["N","S"],station:null};fixRail(x,y);}
    else if(ty==="strasse")M.tiles[k]={x,y,type:"strasse",kind:"dorfstrasse",arms:["W","E"],stops:[],prio:[],regel:"rechts",bay:null,to:null};
    else M.tiles[k]={x,y,type:ty,axis:"NS"};
    if(ty!=="strasse"){M.places=M.places.filter(p=>!(p.x===x&&p.y===y));M.halts=M.halts.filter(p=>!(p.x===x&&p.y===y));}
    commit(true);});
  bind("iRand","click",()=>{randomTile(x,y);commit(true);});
  if(!t)return;
  bind("iKind","change",e=>{t.kind=e.target.value;if(t.to===t.kind)t.to=null;commit(true);});
  box.querySelectorAll("[data-form]").forEach(b=>b.onclick=()=>{const base=FORMS.find(f=>f[0]===b.dataset.form)[2];t.arms=base.slice();t.stops=[];t.prio=[];t.bay=null;t.to=null;t.rail=null;commit(true);});
  bind("iRot","click",()=>{t.arms=rotArms(t.arms,1);if(t.rail)t.rail=t.rail==="NS"?"EW":"NS";t.stops=rotArms(t.stops,1);t.prio=rotArms(t.prio,1);if(t.bay)t.bay=ROT[t.bay];commit(true);});
  box.querySelectorAll("[data-stop]").forEach(b=>b.onclick=()=>{const d=b.dataset.stop;t.stops=t.stops.includes(d)?t.stops.filter(q=>q!==d):t.stops.concat(d);commit(true);});
  box.querySelectorAll("[data-prio]").forEach(b=>b.onclick=()=>{const d=b.dataset.prio;t.prio=t.prio.includes(d)?t.prio.filter(q=>q!==d):t.prio.concat(d);commit(true);});
  box.querySelectorAll("[data-regel]").forEach(b=>b.onclick=()=>{t.regel=b.dataset.regel;commit(true);});
  box.querySelectorAll("[data-bay]").forEach(b=>b.onclick=()=>{t.bay=b.dataset.bay||null;if(t.bay){t.insel=false;t.eng=null;}commit(true);});
  box.querySelectorAll("[data-axis]").forEach(b=>b.onclick=()=>{t.axis=b.dataset.axis;commit(true);});
  box.querySelectorAll("[data-zuf]").forEach(b=>b.onclick=()=>{const d=b.dataset.zuf,z=new Set((t.zuf||"").split("").filter(Boolean));z.has(d)?z.delete(d):z.add(d);t.zuf="NESW".split("").filter(q=>z.has(q)).join("")||null;commit(true);});
  box.querySelectorAll("[data-gbr]").forEach(b=>b.onclick=()=>{t.bridge=!!b.dataset.gbr;commit(true);});
  box.querySelectorAll("[data-rail]").forEach(b=>b.onclick=()=>{t.rail=b.dataset.rail?(t.arms.includes("N")?"EW":"NS"):null;commit(true);});
  box.querySelectorAll("[data-gform]").forEach(b=>b.onclick=()=>{t.arms=b.dataset.gform==="g"?["N","S"]:["E","S"];commit(true);});
  bind("iGRot","click",()=>{t.arms=rotArms(t.arms,1);commit(true);});
  bind("iStation","change",e=>{t.station=e.target.value.trim()||null;commit(true);});
  box.querySelectorAll("[data-obst]").forEach(b=>b.onclick=()=>{const o=b.dataset.obst;t.insel=o==="insel";t.eng=o&&o!=="insel"?o:null;if(o)t.bay=null;commit(true);});
  box.querySelectorAll("[data-tun]").forEach(b=>b.onclick=()=>{t.tunnel=!!b.dataset.tun;commit(true);});
  box.querySelectorAll("[data-bus]").forEach(b=>b.onclick=()=>{t.bus=b.dataset.bus||null;t.velo=!!(t.bus&&b.dataset.velo);commit(true);});
  box.querySelectorAll("[data-blx]").forEach(b=>b.onclick=()=>{M.blocks.splice(+b.dataset.blx,1);commit(true);});
  bind("iAddBl","click",()=>{if(!M.blocks)M.blocks=[];const a=+$("iBlA").value,b2=+$("iBlB").value;const nd=$("iBlN").value||null;M.blocks.push({x,y,from:Math.min(a,b2),to:nd?null:Math.max(a,b2)+(a===b2?1:0),side:$("iBlS").value||null,art:$("iBlK").value,need:nd});if(nd&&!M.vehicles.some(v=>v.key===nd))M.vehicles.push({key:nd,line:"",person:"Blaulicht",from:M.places[0]?M.places[0].name:"",to:M.places[1]?M.places[1].name:"",via:[],deadline:null,intent:"Räumt die Sperrung."});commit(true);});
  bind("iTo","change",e=>{t.to=e.target.value||null;commit(true);});
  bind("iQuer","change",e=>{t.quer=e.target.value||null;commit(true);});
  bind("iAddPlace","click",()=>{let n=$("iPlace").value;let k2=2;while(allNames().includes(n))n=$("iPlace").value+" "+(k2++);M.places.push({name:n,x,y,side:$("iSide").value});commit(true);});
  bind("iAddHalt","click",()=>{let n=$("iHaltName").value.trim()||"Halt";let k2=2;const base=n;while(allNames().includes(n))n=base+" "+(k2++);const line=$("iHaltLine").value.trim()||"13";
    M.halts.push({name:n,line,x,y});if(!M.lines[line])M.lines[line]=[];M.lines[line].push(n);commit(true);});}
function drawLists(){
  // Orte und Haltestellen
  const pl=$("bPlaces");pl.innerHTML="";
  M.places.forEach((p,i)=>{const r=h("div",{class:"row"});r.innerHTML=`<span class="tag">Ort</span><input id="pN${i}" value="${esc(p.name)}" size="12" aria-label="Name"><span class="meta">${E.kachelName(p.x,p.y)} · ${SIDE_DE[p.side]}</span><button type="button" id="pX${i}" aria-label="entfernen">✕</button>`;pl.appendChild(r);
    bind("pN"+i,"change",e=>{const old=p.name,nw=e.target.value.trim()||old;p.name=nw;M.vehicles.forEach(v=>{if(v.from===old)v.from=nw;if(v.to===old)v.to=nw;});Object.values(M.lines).forEach(l=>l.forEach((n,j)=>{if(n===old)l[j]=nw;}));commit(true);});
    bind("pX"+i,"click",()=>{M.places.splice(i,1);commit(true);});});
  M.halts.forEach((p,i)=>{const r=h("div",{class:"row"});r.innerHTML=`<span class="tag yel">Halt ${esc(p.line)}</span><input id="hN${i}" value="${esc(p.name)}" size="12" aria-label="Name"><span class="meta">${E.kachelName(p.x,p.y)}</span><button type="button" id="hX${i}" aria-label="entfernen">✕</button>`;pl.appendChild(r);
    bind("hN"+i,"change",e=>{const old=p.name,nw=e.target.value.trim()||old;p.name=nw;Object.values(M.lines).forEach(l=>l.forEach((n,j)=>{if(n===old)l[j]=nw;}));commit(true);});
    bind("hX"+i,"click",()=>{M.halts.splice(i,1);Object.values(M.lines).forEach(l=>{for(let j=l.length-1;j>=0;j--)if(l[j]===p.name)l.splice(j,1);});commit(true);});});
  // Linien
  const ll=$("bLines");ll.innerHTML="";
  Object.entries(M.lines).forEach(([ln,stops])=>{const loop=stops.length>2&&stops[0]===stops[stops.length-1],core=loop?stops.slice(0,-1):stops;
    const r=h("div",{class:"vcard box"});r.innerHTML=`<div class="vtop"><b class="hand">Linie ${esc(ln)}</b><label class="rk"><input type="checkbox" id="lR${ln}" ${loop?"checked":""}> Rundkurs</label><button type="button" id="lX${ln}" aria-label="Linie entfernen">✕</button></div>
      <ol class="stops">${core.map((n,j)=>`<li><span>${esc(n)}</span><span class="ctl"><button type="button" data-up="${j}" ${j?"":"disabled"} aria-label="früher">↑</button><button type="button" data-dn="${j}" ${j<core.length-1?"":"disabled"} aria-label="später">↓</button><button type="button" data-rm="${j}" aria-label="entfernen">✕</button></span></li>`).join("")}</ol>
      <div class="frow"><select id="lA${ln}" aria-label="Halt hinzufügen">${nameOpts("")}</select><button type="button" id="lAB${ln}">+ Halt</button></div>`;ll.appendChild(r);
    const save=a=>{M.lines[ln]=$("lR"+ln).checked&&a.length>1?a.concat(a[0]):a;commit(true);};
    bind("lR"+ln,"change",()=>save(core));bind("lX"+ln,"click",()=>{delete M.lines[ln];commit(true);});
    bind("lAB"+ln,"click",()=>save(core.concat($("lA"+ln).value)));
    r.querySelectorAll("[data-up]").forEach(b=>b.onclick=()=>{const j=+b.dataset.up,a=core.slice();[a[j-1],a[j]]=[a[j],a[j-1]];save(a);});
    r.querySelectorAll("[data-dn]").forEach(b=>b.onclick=()=>{const j=+b.dataset.dn,a=core.slice();[a[j+1],a[j]]=[a[j],a[j+1]];save(a);});
    r.querySelectorAll("[data-rm]").forEach(b=>b.onclick=()=>{const a=core.slice();a.splice(+b.dataset.rm,1);save(a);});});
  // Züge
  const tl=$("bTrains");if(tl){tl.innerHTML="";const ends=railEnds();
    (M.trains||[]).forEach((z,i)=>{const r=h("div",{class:"vcard box"}),opt=sel_=>ends.map(e=>`<option value="${e}"${e===sel_.join(",")?" selected":""}>Kachel ${E.kachelName(+e.split(",")[0],+e.split(",")[1])}</option>`).join("");
      r.innerHTML=`<div class="vtop"><b class="hand">Zug</b><input id="zN${i}" value="${esc(z.name)}" size="8" aria-label="Name"><button type="button" id="zX${i}" aria-label="Zug entfernen">✕</button></div>
        <div class="frow"><label for="zD${i}">${M.tiles[z.a[0]+","+z.a[1]]&&railStationOnTrack(z)?"fährt im Bahnhof ab":"kommt"} um</label><select id="zD${i}">${timeOpts(z.dep)}</select></div>
        <div class="frow"><label for="zA${i}">kommt von</label><select id="zA${i}">${opt(z.a)}</select></div><div class="frow"><label for="zB${i}">fährt nach</label><select id="zB${i}">${opt(z.b)}</select></div>`;tl.appendChild(r);
      bind("zN"+i,"change",e=>{z.name=(e.target.value.trim()||"Zug").replace(/\|/g,"/");commit(true);});
      bind("zX"+i,"click",()=>{M.trains.splice(i,1);commit(true);});
      bind("zD"+i,"change",e=>{z.dep=+e.target.value;commit(false,true);});
      bind("zA"+i,"change",e=>{z.a=e.target.value.split(",").map(Number);commit(true);});
      bind("zB"+i,"change",e=>{z.b=e.target.value.split(",").map(Number);commit(true);});});
    if(!ends.length)tl.innerHTML=`<p class="hintline">Für einen Zug braucht es ein Gleis, das am Kartenrand beginnt und endet.</p>`;}
  // Fahrzeuge
  const vl=$("bVehs");vl.innerHTML="";
  M.vehicles.forEach((v,i)=>{const isLine=/bus|tram/.test(v.key),r=h("div",{class:"vcard box"});r.style.setProperty("--pc",`var(${pvar(i)})`);
    r.innerHTML=`<div class="vtop"><span class="vmini" id="vm${i}"></span><select id="vT${i}" aria-label="Fahrzeugart">${Object.entries(VT).filter(([,tt])=>!tt.rail).map(([kk,tt])=>`<option value="${kk}"${kk===v.key?" selected":""}>${kk==="kies"?"Kiesfahrzeug":tt.n}</option>`).join("")}</select><button type="button" id="vX${i}" aria-label="Fahrzeug entfernen">✕</button></div>
      <div class="frow"><label for="vP${i}">Person</label><input id="vP${i}" value="${esc(v.person)}"></div>
      ${isLine?`<div class="frow"><label for="vL${i}">Linie</label><select id="vL${i}"><option value="">ohne Linie</option>${Object.keys(M.lines).map(l=>`<option${l===v.line?" selected":""}>${esc(l)}</option>`).join("")}</select></div>`:""}
      ${isLine&&v.line?`<p class="meta">Fährt die Linie ${esc(v.line)} ab.</p>`:`<div class="frow"><label for="vF${i}">von</label><select id="vF${i}">${nameOpts(v.from)}</select></div>
        ${(v.via||[]).map((w,k)=>`<div class="frow"><label for="vV${i}_${k}">über</label><select id="vV${i}_${k}">${nameOpts(w)}</select><button type="button" class="small" id="vVx${i}_${k}" aria-label="Halt entfernen">✕</button></div>`).join("")}
        <div class="frow"><label for="vZ${i}">nach</label><select id="vZ${i}">${nameOpts(v.to)}</select><button type="button" class="small" id="vVp${i}" title="Noch einen Ort dazwischen besuchen">+ Halt</button></div>`}
      <div class="frow"><label for="vD${i}">bis</label><select id="vD${i}">${timeOpts(v.deadline,true)}</select></div>
      <div class="frow wide"><label for="vI${i}">Absicht</label><input id="vI${i}" value="${esc(v.intent||"")}" placeholder="Warum muss diese Person dorthin?"></div>
`;
    vl.appendChild(r);$("vm"+i).appendChild(miniVehicle(v.key,i,110));
    bind("vT"+i,"change",e=>{v.key=e.target.value;if(!/bus|tram/.test(v.key))v.line="";commit(true);});
    bind("vX"+i,"click",()=>{M.vehicles.splice(i,1);commit(true);});
    bind("vP"+i,"input",e=>{v.person=e.target.value||"Person";commit();});
    bind("vL"+i,"change",e=>{v.line=e.target.value;commit(true);});
    bind("vF"+i,"change",e=>{v.from=e.target.value;commit(false,true);});bind("vZ"+i,"change",e=>{v.to=e.target.value;commit(false,true);});
    (v.via||[]).forEach((w,k)=>{bind(`vV${i}_${k}`,"change",e=>{v.via[k]=e.target.value;commit(false,true);});bind(`vVx${i}_${k}`,"click",()=>{v.via.splice(k,1);commit(true);});});
    bind("vVp"+i,"click",()=>{const nm=allNames().find(n=>n!==v.from&&n!==v.to&&!(v.via||[]).includes(n));if(!nm){say("Es gibt keinen weiteren Ort. Setze zuerst einen Ort auf die Karte.","bad");return;}v.via=(v.via||[]).concat([nm]);commit(true);});
    bind("vD"+i,"change",e=>{v.deadline=e.target.value===""?null:+e.target.value;commit(false,true);});
    bind("vI"+i,"input",e=>{v.intent=e.target.value.replace(/\|/g,"/");commit();});
});
  const tl2=$("bTimes");if(tl2)tl2.innerHTML="";
  const vp=$("bVehPal");vp.innerHTML="";
  Object.entries(VT).filter(([,tt])=>!tt.rail).forEach(([kk,tt])=>{const b=h("button",{class:"tile veh",type:"button"});b.appendChild(miniVehicle(kk,M.vehicles.length,100));const lb=h("b");lb.textContent=kk==="kies"?"Kiesfahrzeug":tt.n;b.appendChild(lb);
    b.onclick=()=>{const names=allNames(),n=M.vehicles.length,isLine=/bus|tram/.test(kk),line=isLine?(Object.keys(M.lines)[0]||""):"";
      M.vehicles.push({key:kk,line,person:"Person "+String.fromCharCode(65+n),from:names[0]||"",to:names[1]||names[0]||"",deadline:M.start+15,intent:""});commit(true);};vp.appendChild(b);});}
function inPoly(x,y,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],q=P[j],xi=a.x!=null?a.x:a[0],yi=a.y!=null?a.y:a[1],xj=q.x!=null?q.x:q[0],yj=q.y!=null?q.y:q[1];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;}
/* Fahrzeug auf der Karte antippen: kurz ändern, wie bei der Strasse */
function vehPop(i,e){const v=M.vehicles[i];if(!v)return;
  BPOP(e,`<div class="frow"><label>Fahrzeug</label><select id="pT">${Object.entries(VT).filter(([,tt])=>!tt.rail).map(([kk,tt])=>`<option value="${kk}"${kk===v.key?" selected":""}>${tt.n}</option>`).join("")}</select></div>
    <div class="frow"><label>Person</label><input id="pP" value="${esc(v.person)}"></div>
    ${v.line?`<p class="meta">Fährt die Linie ${esc(v.line)}.</p>`:`<div class="frow"><label>von</label><select id="pF">${nameOpts(v.from)}</select></div><div class="frow"><label>nach</label><select id="pZ">${nameOpts(v.to)}</select></div>`}
    <div class="frow"><label>bis</label><select id="pD">${timeOpts(v.deadline,true)}</select></div>
    <div class="opts"><button type="button" id="pOk">Fertig</button><button type="button" id="pX">Löschen</button></div>`,d=>{
    const q=id=>d.querySelector("#"+id);q("pOk").onclick=()=>{v.key=q("pT").value;v.person=q("pP").value.trim()||v.person;if(q("pF")){v.from=q("pF").value;v.to=q("pZ").value;}v.deadline=q("pD").value===""?null:+q("pD").value;BPOPX();commit(true);};
    q("pX").onclick=()=>{M.vehicles.splice(i,1);BPOPX();commit(true);};});}
function buildBuilder(){const own=isCustom(lvl);$("edbox").hidden=!own;$("edlocked").hidden=own;if(!own||!M)return;
  $("bName").value=M.name;$("bStart").innerHTML=timeOpts(M.start);$("bStory").value=M.story||"";$("bOutro").value=M.outro||"";
  $("bCols").textContent=M.cols;$("bRows").textContent=M.rows;
  if(sel&&(sel[0]>=M.cols||sel[1]>=M.rows))sel=null;
  drawSteps();drawBrushes();drawGrid();drawInspector();drawLists();updUndo();}
$("bName").addEventListener("input",e=>{M.name=e.target.value||"Welt";commit();});
$("bStart").addEventListener("change",e=>{M.start=+e.target.value;commit(false,true);});
$("bStory").addEventListener("input",e=>{M.story=e.target.value.replace(/\n/g," ");commit();});
$("bOutro").addEventListener("input",e=>{M.outro=e.target.value.replace(/\n/g," ");commit();});

[["bColsM","cols",-1],["bColsP","cols",1],["bRowsM","rows",-1],["bRowsP","rows",1]].forEach(([id,k,d])=>$(id).onclick=()=>{M[k]=Math.max(1,Math.min(k==="cols"?20:14,M[k]+d));commit(true);});
$("randWorld").onclick=()=>randomWorldInto();
if($("addTrain"))$("addTrain").onclick=()=>{const ends=railEnds();if(ends.length<2){say("Zuerst ein Gleis von Rand zu Rand bauen.","bad");return;}
  if(!M.trains)M.trains=[];M.trains.push({name:"S"+(M.trains.length+1),dep:M.start+6,a:ends[0].split(",").map(Number),b:ends[ends.length-1].split(",").map(Number)});commit(true);};
$("addLine").onclick=()=>{let n=1;while(M.lines[String(n)])n++;M.lines[String(n)]=[];commit(true);};
$("undoB").onclick=()=>{flush();if(!undoS.length)return;redoS.push(getText(lvl));restore(undoS.pop());say("Rückgängig gemacht.");};
$("redoB").onclick=()=>{flush();if(!redoS.length)return;undoS.push(getText(lvl));restore(redoS.pop());say("Wiederhergestellt.");};
/* Wird von loadLevel aufgerufen */
function syncBuilder(P,keep){if(keep)return;if(lvl!==bLvl){undoS=[];redoS=[];sel=null;bLvl=lvl;}M=fromParsed(P);lastText=getText(lvl);buildBuilder();}
/* Gleise: Randkacheln, Bahnhof auf der Strecke, Arme nachführen */
const mRailArms=t=>!t?null:t.type==="gleis"?t.arms:t.type==="strasse"&&t.rail?t.rail.split(""):null;
function railEnds(){return Object.values(M.tiles).filter(t=>{const a=mRailArms(t);if(!a||t.x>=M.cols||t.y>=M.rows)return false;
  return a.some(d=>{const nx=t.x+DIR[d][0],ny=t.y+DIR[d][1];return nx<0||ny<0||nx>=M.cols||ny>=M.rows;});}).sort((a,b)=>a.y-b.y||a.x-b.x).map(t=>t.x+","+t.y);}
function railStationOnTrack(z){return Object.values(M.tiles).some(t=>t.type==="gleis"&&t.station);}
function fixRail(x,y){const t=M.tiles[x+","+y];if(!t||t.type!=="gleis")return;
  const nb=["N","E","S","W"].filter(d=>{const n=M.tiles[(x+DIR[d][0])+","+(y+DIR[d][1])];if(!n)return false;if(n.type==="gleis")return true;const a=mRailArms(n);return a&&a.includes(OPP[d]);});
  let arms;if(nb.length===0)arms=t.arms&&t.arms.length===2?t.arms:["N","S"];else if(nb.length===1)arms=[nb[0],OPP[nb[0]]];
  else{const st=nb.find(d=>nb.includes(OPP[d]));arms=st?[st,OPP[st]]:nb.slice(0,2);}
  t.arms=arms;}

/* ---------- Pinsel und Zufall ---------- */
let brush="select",brushKind="dorfstrasse",painting=false,paintedAny=false;
const inside=(x,y)=>x>=0&&y>=0&&x<M.cols&&y<M.rows;
const isRoad=(x,y)=>{const t=M.tiles[x+","+y];return!!t&&t.type==="strasse";};
function fixTile(x,y){const t=M.tiles[x+","+y];if(!t||t.type!=="strasse")return;
  let arms=["N","E","S","W"].filter(d=>isRoad(x+DIR[d][0],y+DIR[d][1])||(!inside(x+DIR[d][0],y+DIR[d][1])&&(t.arms||[]).includes(d)));
  if(arms.length===0)arms=t.arms&&t.arms.length?t.arms:["W","E"];
  else if(arms.length===1)arms=[arms[0],OPP[arms[0]]];
  t.arms=arms;t.stops=(t.stops||[]).filter(d=>arms.includes(d));t.prio=(t.prio||[]).filter(d=>arms.includes(d));
  const straight=arms.length===2&&OPP[arms[0]]===arms[1];if(!straight){t.bay=null;t.to=null;t.rail=null;t.insel=false;t.eng=null;t.tunnel=false;}else if(t.rail&&arms.join("").replace(/[^NS]/g,"").length===(t.rail==="NS"?2:0))t.rail=null;if(arms.length<3)t.regel="rechts";}
function paintCell(x,y){const k=x+","+y,old=M.tiles[k];
  if(brush==="gleis"){
    if(old&&old.type==="strasse"){const st=old.arms.length===2&&OPP[old.arms[0]]===old.arms[1];if(st)old.rail=old.arms.includes("N")?"EW":"NS";}
    else M.tiles[k]={x,y,type:"gleis",arms:old&&old.type==="gleis"?old.arms:["N","S"],station:old&&old.station||null};
    fixRail(x,y);["N","E","S","W"].forEach(d=>fixRail(x+DIR[d][0],y+DIR[d][1]));paintedAny=true;return;}
  if(brush==="kind"){if(old&&old.type==="strasse"&&old.kind!==brushKind){old.kind=brushKind;if(old.to===old.kind)old.to=null;paintedAny=true;}return;}
  if(brush==="road"&&old&&old.type==="strasse")return; // Stufe 1: Strasse bleibt, wie sie ist
  if(brush==="erase"){delete M.tiles[k];M.places=M.places.filter(p=>!(p.x===x&&p.y===y));M.halts=M.halts.filter(p=>!(p.x===x&&p.y===y));}
  else if(brush==="road"){if(!old||old.type!=="strasse"||old.kind!==brushKind){const g=old&&old.type==="gleis"&&OPP[old.arms[0]]===old.arms[1]?(old.arms.includes("N")?"NS":"EW"):null;
    M.tiles[k]={x,y,type:"strasse",kind:brushKind,arms:old&&old.type==="strasse"&&old.arms?old.arms:g?(g==="NS"?["W","E"]:["N","S"]):[],stops:[],prio:[],regel:"rechts",bay:null,to:null,rail:g||(old&&old.rail)||null};}}
  else M.tiles[k]={x,y,type:brush,axis:(old&&old.axis)||"NS"};
  if(brush!=="road"&&old&&old.type==="strasse"){M.places=M.places.filter(p=>!(p.x===x&&p.y===y));M.halts=M.halts.filter(p=>!(p.x===x&&p.y===y));}
  fixTile(x,y);["N","E","S","W"].forEach(d=>fixTile(x+DIR[d][0],y+DIR[d][1]));paintedAny=true;}
document.addEventListener("pointerup",()=>{if(painting){painting=false;if(paintedAny){paintedAny=false;commit(true);}}});
function cellDown(x,y,e){if(brush==="select"){sel=[x,y];drawGrid();drawInspector();return;}e.preventDefault();painting=true;paintCell(x,y);drawGrid();}
function cellEnter(x,y){if(painting&&brush!=="select"){paintCell(x,y);drawGrid();}}
function drawBrushes(){const box=$("bBrush");if(!box)return;
  const B=[["select","Auswählen"],["road","Strasse malen"],["gleis","Gleis"],["wasser","Wasser"],["park","Park"],["wald","Wald"],["berg","Berg"],["stadt","Stadt"],["parkplatz","Parkplatz"],["erase","Radieren"]];
  box.innerHTML=`<span class="seg">${B.map(([k,l])=>`<button type="button" data-brush="${k}" aria-pressed="${brush===k}">${l}</button>`).join("")}</span>
    <select id="brushKind" aria-label="Strassenart zum Malen"${brush==="road"?"":" hidden"}>${Object.entries(STREETS).filter(([k])=>!STREETS[k].bridge).map(([k,s])=>`<option value="${k}"${k===brushKind?" selected":""}>${s.n}</option>`).join("")}</select>
    <span class="hintline">${brush==="select"?"Kachel antippen und unten genau einstellen.":brush==="road"?"Über die Kacheln streichen. Kurven und Kreuzungen entstehen von selbst.":brush==="gleis"?"Gleis über die Kacheln ziehen. Über eine gerade Strasse entsteht ein Bahnübergang.":"Über die Kacheln streichen."}</span>`;
  box.querySelectorAll("[data-brush]").forEach(b=>b.onclick=()=>{brush=b.dataset.brush;drawBrushes();});
  const k=$("brushKind");if(k)k.onchange=e=>{brushKind=e.target.value;};}

/* Zufall */
const rnd=a=>a[Math.floor(Math.random()*a.length)],chance=p=>Math.random()<p;
const NAMES=["Mira","Jonas","Lea","Nico","Sara","Tim","Ayla","Luca","Noah","Elin","Mats","Nora","Frau Keller","Herr Brunner"];
const WHY={bahnhof:["Muss den Zug erwischen.","Holt Besuch vom Bahnhof ab."],laden:["Will frisches Brot holen.","Kauft Milch fürs Frühstück."],schule:["Will vor dem Läuten da sein.","Hat heute Turnen in der ersten Stunde."],
  spital:["Besucht jemanden im Spital.","Beginnt gleich den Dienst."],post:["Bringt ein Paket zur Post.","Holt einen Brief ab."],sport:["Hat gleich Training.","Bringt die Bälle zum Match."],
  bau:["Bringt Werkzeug zur Baustelle.","Die Bauleute warten auf Material."],grosi:["Bringt Grosi Zeitung und Eier.","Hilft Grosi im Garten."],kies:["Holt Kies für die Baustelle."],haus:["Will nach Hause.","Holt das vergessene Znüni."]};
function randomTile(x,y){const k=x+","+y,nb=["N","E","S","W"].filter(d=>isRoad(x+DIR[d][0],y+DIR[d][1]));
  if(nb.length&&chance(.75)){M.tiles[k]={x,y,type:"strasse",kind:(M.tiles[x+DIR[nb[0]][0]+","+(y+DIR[nb[0]][1])]||{}).kind||"dorfstrasse",arms:[],stops:[],prio:[],regel:"rechts",bay:null,to:null};
    fixTile(x,y);nb.forEach(d=>fixTile(x+DIR[d][0],y+DIR[d][1]));const t=M.tiles[k];
    if(t.arms.length>=3){const r=Math.random();if(r<.3)t.stops=[rnd(t.arms)];else if(r<.45)t.regel="frei";}
    else if(t.arms.length===2&&OPP[t.arms[0]]===t.arms[1]&&chance(.3)&&t.kind==="gasse")t.bay=t.arms.includes("N")?rnd(["W","E"]):rnd(["N","S"]);}
  else{const ty=rnd(["park","wald","wasser","wiese",null]);if(!ty)delete M.tiles[k];else M.tiles[k]={x,y,type:ty,axis:rnd(["NS","EW"])};
    ["N","E","S","W"].forEach(d=>fixTile(x+DIR[d][0],y+DIR[d][1]));}}
const STATIONS=["Seebach","Mühlental","Oberried","Dorf","Lindenhof","Bachtel"],HALTS=["Post","Dorfplatz","Kirche","Brunnen","Linde","Rössli"];
/* Alle fahren immer so schnell wie möglich: klappt das ohne Absprache? */
function naiveOk(P){let st=newStates(P);for(let r=0;r<40;r++){const sp=P.vehicles.map((v,i)=>{const l=allowed(P,v,st[i],true).list;return l[l.length-1];});
    const res=simulate(P,st,sp,3,r);if(res.fail)return false;st=applyMove(P,st,sp,res.s1);
    if(P.vehicles.some((v,i)=>!st[i].arrived&&v.deadline!=null&&P.start+r+1>=v.deadline))return false;if(st.every(s=>s.arrived))return true;}return false;}
function soloRounds(M2,i){const keep=M2.vehicles;M2.vehicles=[keep[i]];const P=parseWorld(toTextW(M2));M2.vehicles=keep;return P.errors.length?null:solve(P,25,2e4);}
function genWorld(cols,rows,start,opts){opts=opts||{};let best=null;const T0=performance.now();
  for(let attempt=0;attempt<80;attempt++){const el_=performance.now()-T0;if(el_>9000||(best&&el_>3500))return best;
    const W2={name:"Zufallswelt",start:start||450,story:"",outro:"",hint:"",cols,rows,tiles:{},places:[],halts:[],lines:{},vehicles:[],trains:[],blocks:[],wall:null};const oldM=M;M=W2;
    const kr=Math.random(),kind=kr<.55?"dorfstrasse":kr<.88?"quartierstrasse":"kiesweg";
    const rowsSel=[],colsSel=[];const nr=rows>=4&&chance(.5)?2:1,nc=cols>=5&&chance(.5)?2:1;
    for(let g=0;g<30&&rowsSel.length<nr;g++){const r=Math.floor(Math.random()*rows);if(!rowsSel.some(q=>Math.abs(q-r)<2))rowsSel.push(r);}
    for(let g=0;g<30&&colsSel.length<nc;g++){const c=Math.floor(Math.random()*cols);if(!colsSel.some(q=>Math.abs(q-c)<2))colsSel.push(c);}
    const road=(x,y)=>{M.tiles[x+","+y]={x,y,type:"strasse",kind,arms:[],stops:[],prio:[],regel:"rechts",bay:null,to:null,rail:null};};
    rowsSel.forEach(r=>{const cut=Math.random();const a=cut<.2&&Math.min(...colsSel)>0?Math.min(...colsSel):0,b=cut>.8&&Math.max(...colsSel)<cols-1?Math.max(...colsSel):cols-1;for(let x=a;x<=b;x++)road(x,r);});
    colsSel.forEach(c=>{const cut=Math.random();const a=cut<.25&&Math.min(...rowsSel)>0?Math.min(...rowsSel):0,b=cut>.75&&Math.max(...rowsSel)<rows-1?Math.max(...rowsSel):rows-1;for(let y=a;y<=b;y++)road(c,y);});
    Object.values(M.tiles).forEach(t=>fixTile(t.x,t.y));
    Object.values(M.tiles).forEach(t=>{if(t.arms.length>=3){const r=Math.random();
      if(r<.3)t.stops=t.arms.filter(d=>d==="N"||d==="S");else if(r<.45)t.prio=t.arms.filter(d=>d==="W"||d==="E");else if(r<.6)t.regel="frei";}});
    // Bahnlinie quer durchs Dorf
    let railC=-1,train=null,bahnhof=null;
    if(rows>=3&&cols>=4&&(opts.rail===true||(opts.rail!==false&&chance(.45)))){
      const cs=[];for(let c=1;c<cols-1;c++){if(colsSel.includes(c))continue;let ok=true;for(let y=0;y<rows;y++){const t=M.tiles[c+","+y];if(t&&!(t.arms.length===2&&t.arms.includes("W")&&t.arms.includes("E")))ok=false;}if(ok&&rowsSel.some(r=>M.tiles[c+","+r]))cs.push(c);}
      if(cs.length){railC=rnd(cs);for(let y=0;y<rows;y++){const t=M.tiles[railC+","+y];if(t)t.rail="NS";else M.tiles[railC+","+y]={x:railC,y,type:"gleis",arms:["N","S"],station:null};}
        const stc=[];rowsSel.forEach(r=>[-1,1].forEach(dy=>{const y=r+dy,g=M.tiles[railC+","+y];if(!g||g.type!=="gleis")return;
          [-1,1].forEach(dx=>{const rt=M.tiles[(railC+dx)+","+r],bt=M.tiles[(railC+dx)+","+y];if(rt&&rt.type==="strasse"&&rt.arms.length===2&&rt.arms.includes("W")&&rt.arms.includes("E")&&(!bt||bt.type!=="strasse"&&bt.type!=="gleis"))stc.push({y,r,dx});});}));
        const name=rnd(STATIONS);
        if(stc.length){const q=rnd(stc);M.tiles[railC+","+q.y].station=name;delete M.tiles[(railC+q.dx)+","+q.y];bahnhof={name:"Bahnhof",x:railC+q.dx,y:q.r,side:q.y<q.r?"N":"S"};M.places.push(bahnhof);}
        const down=chance(.5);train={name:rnd(["S3","S5","S12","RE","S7"]),dep:M.start+4+Math.floor(Math.random()*5),a:[railC,down?0:rows-1],b:[railC,down?rows-1:0]};M.trains.push(train);}}
    // Engstelle mit Gasse, Ausweichstelle oder Brücke
    const runs=[];rowsSel.forEach(r=>{for(let x=1;x<cols-1;x++){if(Math.abs(x-railC)<=1)continue;const ok=[x-1,x,x+1].every(q=>{const t=M.tiles[q+","+r];return t&&t.type==="strasse"&&!t.rail&&t.arms.length===2&&t.arms.includes("W")&&t.arms.includes("E");});if(ok)runs.push([x,r]);}});
    if(runs.length&&chance(train?.5:.85)){const [x,r]=rnd(runs),colFree=[...Array(rows).keys()].every(y=>y===r||!M.tiles[x+","+y]);
      M.tiles[(x-1)+","+r].to="gasse";const mid=M.tiles[x+","+r];mid.kind="gasse";const right=M.tiles[(x+1)+","+r];right.kind="gasse";right.to=kind;
      if(colFree&&chance(.55)){mid.kind="brücke";for(let y=0;y<rows;y++)if(y!==r)M.tiles[x+","+y]={x,y,type:"wasser",axis:"NS"};}
      else if(chance(.7))mid.bay=rnd(["N","S"]);}
    const stt=Object.values(M.tiles).filter(t=>t.type==="strasse"&&!t.rail&&!t.to&&!t.bay&&t.kind!=="gasse"&&t.kind!=="kiesweg"&&!STREETS[t.kind].bridge&&t.arms.length===2&&OPP[t.arms[0]]===t.arms[1]);
    if(stt.length&&chance(.4)){const t=rnd(stt);if(chance(.5))t.insel=true;else t.eng=t.arms.includes("N")?rnd(["W","E"]):rnd(["N","S"]);}
    for(let x=0;x<cols;x++)for(let y=0;y<rows;y++)if(!M.tiles[x+","+y]&&!(bahnhof&&x===railC+(bahnhof.x-railC)&&y===bahnhof.y+(bahnhof.side==="N"?-1:1))){const q=Math.random();if(q<.2)M.tiles[x+","+y]={x,y,type:"park"};else if(q<.32)M.tiles[x+","+y]={x,y,type:"wald"};}
    // Orte an geraden Strassen mit freier Nachbarkachel
    const cand=[];Object.values(M.tiles).forEach(t=>{if(t.type!=="strasse"||t.rail||t.arms.length!==2||OPP[t.arms[0]]!==t.arms[1]||STREETS[t.kind].bridge)return;if(bahnhof&&t.x===bahnhof.x&&t.y===bahnhof.y)return;
      const sides=t.arms.includes("N")?["W","E"]:["N","S"];sides.forEach(sd=>{const nx=t.x+DIR[sd][0],ny=t.y+DIR[sd][1],n=M.tiles[nx+","+ny];if(inside(nx,ny)&&(!n||n.type!=="strasse"&&n.type!=="gleis")&&!(t.bay===sd))cand.push([t.x,t.y,sd]);});});
    if(cand.length<4){M=oldM;continue;}
    const names=PLACE_CHOICES.filter(n=>!(bahnhof&&n==="Bahnhof")).sort(()=>Math.random()-.5).slice(0,Math.min(bahnhof?5:6,cand.length));const used=new Set();
    names.forEach(n=>{const c=cand.filter(q=>!used.has(q[0]+","+q[1])).sort(()=>Math.random()-.5)[0];if(!c)return;used.add(c[0]+","+c[1]);
      const nk=(c[0]+DIR[c[2]][0])+","+(c[1]+DIR[c[2]][1]);if(M.tiles[nk]&&M.tiles[nk].type!=="wasser")delete M.tiles[nk];
      M.places.push({name:n,x:c[0],y:c[1],side:c[2]});});
    // Buslinie
    let bus=false;const bc=Object.values(M.tiles).filter(t=>t.type==="strasse"&&!t.rail&&t.arms.length===2&&OPP[t.arms[0]]===t.arms[1]&&!STREETS[t.kind].bridge&&t.kind!=="gasse"&&!(bahnhof&&t.x===bahnhof.x&&t.y===bahnhof.y));
    if(bc.length>=2&&(opts.bus===true||(opts.bus!==false&&chance(.3)))){const A=rnd(bc),Bs=bc.filter(t=>Math.abs(t.x-A.x)+Math.abs(t.y-A.y)>=3);
      if(Bs.length){const B=rnd(Bs),hn=HALTS.slice().sort(()=>Math.random()-.5);M.halts.push({name:hn[0],line:"7",x:A.x,y:A.y},{name:hn[1],line:"7",x:B.x,y:B.y});M.lines["7"]=[hn[0],hn[1]];bus=true;}}
    // Personen
    const people=NAMES.slice().sort(()=>Math.random()-.5),pl=M.places.filter(p=>p!==bahnhof).sort(()=>Math.random()-.5);let pi=0;
    if(bahnhof&&pl.length){const from=pl.pop();M.vehicles.push({key:"auto",line:"",person:people[pi++],from:from.name,to:"Bahnhof",deadline:null,intent:`Will den Zug ${train.name} um ${fmtTime(train.dep)} erwischen.`,train:true});}
    if(bus)M.vehicles.push({key:"bus",line:"7",person:people[pi++],from:"",to:"",deadline:null,intent:"Fährt die Linie 7. An beiden Haltestellen warten Leute."});
    const nWant=Math.max(chance(.35)?3:2,M.vehicles.length+1);
    while(M.vehicles.length<nWant&&pl.length>=2){const from=pl.pop(),to=pl.pop(),ty=rnd(["auto","auto","velo",kind==="dorfstrasse"?"lastwagen":"auto"]);
      M.vehicles.push({key:ty,line:"",person:people[pi++],from:from.name,to:to.name,deadline:null,intent:rnd(WHY[kindOf(to.name)]||WHY.haus)});}
    if(M.vehicles.length<2){M=oldM;continue;}
    const P=parseWorld(toTextW(M));
    if(P.errors.length||P.vehicles.some(v=>v.goal<6)){M=oldM;continue;}
    const tilesOf=v=>new Set(v.route.segs.map(sg=>sg.tile.x+","+sg.tile.y));const sets=P.vehicles.map(tilesOf);
    let meet=false;for(let i=0;i<sets.length;i++)for(let j=i+1;j<sets.length;j++)if([...sets[i]].some(k=>{if(!sets[j].has(k))return false;const t=P.tiles[k];return t.arms.length>=3||STREETS[t.kind].w<=50||t.bay;}))meet=true;
    if(P.trains.length&&sets.some(st=>[...st].some(k=>P.tiles[k].rail)))meet=true;
    if(!meet){M=oldM;continue;}
    if(chance(.25)){const used=new Set();P.vehicles.forEach(v=>v.route.segs.forEach(sg=>{const t=sg.tile;if(sg.entry&&t.arms.length===2&&OPP[t.arms[0]]===t.arms[1]&&!t.rail&&!t.insel&&!t.eng)used.add(t.x+","+t.y);}));
      if(used.size){const [bx,by]=rnd([...used]).split(",").map(Number),t=M.tiles[bx+","+by],a=M.start+1+Math.floor(Math.random()*3);
        M.blocks=[{x:bx,y:by,from:a,to:a+3+Math.floor(Math.random()*2),side:t.arms.includes("N")?rnd(["W","E"]):rnd(["N","S"]),art:chance(.6)?"unfall":"baustelle"}];}}
    // Wunschzeiten: so knapp, dass man sich absprechen muss, aber machbar
    const solo=M.vehicles.map((v,i)=>soloRounds(M,i));if(solo.some(s=>s==null)){M=oldM;continue;}
    let found=null;
    for(let slack=1;slack<=3&&!found&&performance.now()-T0<9000;slack++){
      M.vehicles.forEach((v,i)=>{v.deadline=M.start+solo[i]+slack+(i%2&&slack>1?1:0);});
      const tv=M.vehicles.find(v=>v.train);if(tv){if(tv.deadline>=train.dep){M.vehicles.forEach(v=>v.deadline=null);break;}tv.deadline=Math.min(train.dep-1,tv.deadline+1);}
      const P2=parseWorld(toTextW(M));const r=solve(P2,25,1.2e4);if(r!=null)found={r,naive:naiveOk(P2)};}
    if(!found){M=oldM;continue;}
    const V=M.vehicles.map(v=>{const c={...v};delete c.train;return c;});M.vehicles=V;
    const first=V.filter(v=>!v.line).map(v=>`${v.person} will ${v.to==="Bahnhof"?"zum Bahnhof":"nach "+v.to}`).join(", ");
    M.name=rnd(train?["Am Bahnübergang","Bevor die Schranke zugeht","Der Zug kommt","Rund um den Bahnhof"]:bus?["Die Linie 7","Bus und Velo","Rund um den Platz","Kreuz und quer"]:["Quer durchs Dorf","Am Bach","Rund um den Platz","Die Abkürzung","Morgens im Quartier","Kreuz und quer"]);
    M.story=`${first}${bus?". Der Bus 7 fährt nach Fahrplan":""}${train?`. Der Zug ${train.name} fährt um ${fmtTime(train.dep)} durchs Dorf, dann geht die Schranke zu`:""}. Wer wartet wo, damit alle rechtzeitig ankommen?`;
    M.outro="Alle sind angekommen. Gut abgesprochen!";M.hint=train?"Schaut auf den Fahrplan: Wann geht die Schranke zu? Wer muss vorher über die Gleise?":"Schaut euch zuerst die gepunkteten Linien an: Wo kreuzen sich eure Pläne?";
    const W3=M;M=oldM;
    if(!found.naive)return W3;   // gut: ohne Absprache klappt es nicht
    if(!best)best=W3;if(attempt>=24)return best;}
  return best;}
function randomWorldInto(){say("Ich würfle eine Welt …");setTimeout(randomWorldInto2,40);}
function randomWorldInto2(){const g=genWorld(M.cols,M.rows,M.start);if(!g){say("Diesmal hat der Würfel keine gute Welt gefunden. Nochmals würfeln?","bad");return;}M=g;sel=null;commit(true);say("Neue Zufallswelt gewürfelt.","good");}
function newRandomWorld(){say("Ich würfle eine Welt …");setTimeout(newRandomWorld2,40);}
function newRandomWorld2(){const g=genWorld(rnd([4,5,5,6]),rnd([3,4,4]),450);if(!g){say("Diesmal hat der Würfel keine gute Welt gefunden. Nochmals würfeln?","bad");return;}customs.push(toTextW(g));saveCustoms();buildNav();loadLevel(NB+customs.length-1);}



/* ---------- Cockpit (aus Version 3): Anschluss fürs Cockpit ---------- */
const CK_PL=[],CK_TR=[],CK_SG=[];let CK_BUILD=0;
/* Tafel als eigene Gruppe: im Cockpit wird sie zu einem stehenden Schild */
function s3(par,kind,x,y,v){const g=el("g",{class:"s3d"},par);CK_SG.push({kind,x,y,v});return g;}
{const _dp=drawPlace;drawPlace=function(g,kind,x,y,up){CK_PL.push({g,kind,x,y,up});return _dp.apply(this,arguments);};
 const _tr=tree;tree=function(g,x,cy,kind,s){CK_TR.push({g,x,y:cy,kind,s});return _tr.apply(this,arguments);};
 const _bm=buildMap;buildMap=function(){CK_PL.length=0;CK_TR.length=0;CK_SG.length=0;const r=_bm.apply(this,arguments);CK_BUILD++;if(CKo)CKo.onBuild();return r;};
 const _up=update;update=function(){const r=_up.apply(this,arguments);if(CKo)CKo.onUpdate();return r;};}
CKo=createCockpit({
  minutes:()=>Wd.start+round,
  ready:()=>!!(Wd&&S&&plan&&VB&&$("card0")),
  key:()=>CK_BUILD+"|"+lvl+"|"+(trafficOn?1:0),
  svg:()=>svg,vb:()=>VB,
  pics:()=>(Wd.pics||[]).map(p=>({url:(Wd.bilder||{})[p.id],x:p.x*T,y:p.y*T,s:(p.s||1)*T*.9})).filter(p=>p.url),
  hideAlways:()=>[gPics,gPlan,gGhost,gVeh,gTrain,gNpc,gNpcG,gFog,gFx,gHit],
  hideDyn:()=>[gBlk,gBar],
  places:()=>CK_PL,trees:()=>CK_TR,signs:()=>CK_SG,
  vehs:()=>Wd.vehicles,
  chat:(i,t)=>sendChat(i,t),
  info:i=>{const v=Wd.vehicles[i],ln=v.line&&(v.line.name||v.line);return{key:v.key,L:v.L,W:v.W,person:v.person,label:v.label,from:v.from,to:v.to,intent:v.intent,color:pcol(v.pi),line:ln?String(ln):"",max:v.t.max};},
  trainW:j=>Wd.trains[j].W,
  mine:()=>Wd.vehicles.map((v,i)=>i).filter(i=>NET.mode==="player"?NET.assign[i]===NET.id:true),
  netMode:()=>NET.mode,
  gone:i=>!!S[i].gone,arrived:i=>!!S[i].arrived,
  movable:i=>!S[i].gone&&!(S[i].arrived&&Wd.vehicles[i].offS==null)&&canCtl(i),
  plan:i=>plan[i]||0,
  allowed:i=>allowed(Wd,Wd.vehicles[i],S[i],warned),
  round:()=>round,anim:()=>!!anim,finished:()=>!!finished,
  frame(now){const ss=curPos(now),ovs=curOv(now),out={vehs:[],trains:[]};
    const sg=sight(ss),hidAt=(x,y)=>sg&&!sg.vis.has(sg.cellOf(x,y));
    Wd.vehicles.forEach((v,i)=>{
      /* auf dem Parkplatz: im Feld stehen, Blick zur Fahrgasse */
      const inLot=S[i].lot&&!(anim&&anim.sp&&anim.sp[i]),parked=S[i].gone&&!anim&&v.park;
      if((inLot||parked)&&!(sg&&sg.hidVeh.has(i))){const q=parkSlot(i);if(q){const key=S[i].lot?v.lotTile:parkTileOf(i),t=Wd.tiles[key],mx=t.x*T+HT,my=t.y*T+HT,
        a=q.ang===0?(q.cx<mx?0:Math.PI):(q.cy<my?Math.PI/2:-Math.PI/2);
        out.vehs.push({f:{x:q.cx+Math.cos(a)*v.L/2,y:q.cy+Math.sin(a)*v.L/2},ang:a,parts:[{cx:q.cx,cy:q.cy,ang:a,len:v.L}],shake:false});return;}}
      if((S[i].gone&&!anim)||(sg&&sg.hidVeh.has(i))){out.vehs.push(null);return;}
      const B=bodyAt(v,ss[i],ovs[i]),n=B.parts.length;
      out.vehs.push({f:{x:B.f.x,y:B.f.y},ang:B.parts[0].ang,parts:B.parts.map(P=>({cx:P.cx,cy:P.cy,ang:P.ang,len:n>1?P.Lp-3:v.L})),shake:fx.some(f=>f.type==="shake"&&f.ids&&f.ids.includes(i))});});
    if(Wd.trains&&Wd.trains.length){const ts=trainPos(now);Wd.trains.forEach((tr,j)=>{const s=ts[j];if(!(s>tr.sIn&&s-tr.L/30<tr.sOut)){out.trains.push(null);return;}
      const B=bodyAt(tr,s);if(hidAt(B.f.x,B.f.y)&&hidAt(B.r.x,B.r.y)){out.trains.push(null);return;}out.trains.push({parts:B.parts.map(P=>({cx:P.cx,cy:P.cy,ang:P.ang,len:P.Lp-3}))});});}
    const TV=Wd.traffic||[];if(TV.length){const ns=curNpc(now);out.npcs=TV.map((v,j)=>{if(!npcActive(NST[j]))return null;const B=bodyAt(v,ns[j]),n=B.parts.length;if(hidAt(B.f.x,B.f.y)&&hidAt(B.r.x,B.r.y))return null;
      return{parts:B.parts.map(P=>({cx:P.cx,cy:P.cy,ang:P.ang,len:n>1?P.Lp-3:v.L}))};});}
    out.hup=fx.some(f=>f.type==="hup");return out;},
  npcInfo:j=>{const v=Wd.traffic[j];return{key:v.key,L:v.L,W:v.W,label:v.label,color:C.npc||"#9c9c9c",line:"",max:v.t.max};},
  npcSay(j){const v=(Wd.traffic||[])[j],st=NST[j];if(!v||!npcActive(st)||anim||finished)return"";const k=NP.sp[j]||0;
    if(k>0)return k*10+" km/h";if(npcWaiting(v,st))return"";const w=WHY_DE[NP.why[j]]||"";return"wartet"+(w?": "+w:"");},
  trafficCount:()=>(Wd.traffic||[]).length,
  blocks(){const c=Wd.start+round,m=clearedMask(S);return(Wd.blocks||[]).filter(b=>b.zone&&blockOn(b,c,m)).map(b=>({poly:b.zone.poly,art:b.art})).concat(E.dynBlocks(Wd,c).map(b=>({poly:b.zone.poly,art:b.art})));},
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
{const _fp=fromParsed;fromParsed=P=>{const m=_fp(P);m.pics=(P.pics||[]).map(q=>({...q}));m.bilder={...(P.bilder||{})};return m;};
 const _tt=toTextW;toTextW=m=>_tt(m)+picLines(m);
 const _bm2=buildMap;buildMap=function(){const r=_bm2.apply(this,arguments);try{gPics=drawPics(svg,Wd,T,gVeh);}catch(e){console.warn(e);}if(BAU)BAU.afterMap();return r;};}
BAU=attachWeltBau({
  M:()=>M,W:()=>Wd,svg:()=>svg,T,
  streets:()=>Object.entries(STREETS).filter(([k])=>!STREETS[k].bridge).map(([k,s])=>[k,s.n]),
  commit:(r,n)=>commit(r,n),setBrush:(b,k)=>{brush=b;brushKind=k;},paintCell:(x,y)=>paintCell(x,y),
  fixAround:(x,y)=>{if(M&&inside(x,y)){fixTile(x,y);fixRail(x,y);}},
  lvl:()=>lvl,isCustom:i=>isCustom(i),getText:i=>getText(i),setText:(i,t)=>setText(i,t),
  addCustom:t=>{customs.push(t);saveCustoms();buildNav();return NB+customs.length-1;},
  copy:()=>{customs.push(getText(lvl).replace(/^name: (.*)$/m,(m,n)=>`name: ${n} (eigene)`));saveCustoms();buildNav();loadLevel(NB+customs.length-1);},
  load:(i,keep)=>{loadLevel(i,keep);if(keep&&Wd){M=fromParsed(Wd);lastText=getText(i);$("lvtext").value=lastText;buildBuilder();}},
  parse:t=>parseWorld(t),model:t=>{const P=parseWorld(t);return P.errors.length?null:fromParsed(P);},
  vehAt:(px,py)=>{if(!Wd||!S)return -1;for(let i=Wd.vehicles.length-1;i>=0;i--){const v=Wd.vehicles[i];if(S[i].gone)continue;let poly;if(S[i].lot){const q=parkSlot(i);if(!q)continue;poly=[[q.cx-q.w/2,q.cy-q.h/2],[q.cx+q.w/2,q.cy-q.h/2],[q.cx+q.w/2,q.cy+q.h/2],[q.cx-q.w/2,q.cy+q.h/2]];if(px>=poly[0][0]&&px<=poly[1][0]&&py>=poly[0][1]&&py<=poly[2][1])return i;continue;}
    const B=bodyAt(v,S[i].s,S[i].ln||0);if((B.polys||[B.poly]).some(pl=>pl&&inPoly(px,py,pl)))return i;}return -1;},
  vehMenu:(i,e)=>vehPop(i,e),
  vehTypes:()=>Object.entries(VT).filter(([,tt])=>!tt.rail).map(([k,tt])=>[k,k==="kies"?"Kiesfahrzeug":tt.n]),
  addVehAt:(px,py,key,e)=>{const P=Wd?Object.values(Wd.places).filter(p=>p.kind==="ort"):[];if(P.length<2){say("Zuerst zwei Orte an die Strassen setzen (Pinsel «Ort»).","bad");return;}
    const d=p=>Math.hypot(p.x*T+HT-px,p.y*T+HT-py),srt=P.slice().sort((a,b)=>d(a)-d(b)),from=srt[0].name,to=(srt.find(p=>p.x!==srt[0].x||p.y!==srt[0].y)||srt.find(p=>p.name!==from)||srt[0]).name,n=M.vehicles.length;
    const isLine=/bus|tram/.test(key)&&Object.keys(M.lines).length;M.vehicles.push({key,line:isLine?Object.keys(M.lines)[0]:"",person:"Person "+String.fromCharCode(65+n%26),from,to,deadline:M.start+15,intent:""});commit(true);
    say(`Neues Fahrzeug bei ${from}. Im Fenster Person, Ziel und Zeit einstellen.`,"good");setTimeout(()=>vehPop(n,e),50);},
  moveVeh:(i,px,py)=>{const v=M.vehicles[i];if(!v||v.line)return;let best=null,bd=1e9;Object.values(Wd.places).forEach(p=>{if(p.kind!=="ort")return;const d=Math.hypot(p.x*T+HT-px,p.y*T+HT-py);if(d<bd){bd=d;best=p;}});
    if(!best||bd>T*1.2){say("Zieh das Fahrzeug zu einem Ort an der Strasse.","bad");return;}if(best.name===v.to){say("Dort ist schon das Ziel.","bad");return;}v.from=best.name;commit(true);say(`${v.person} startet jetzt bei ${best.name}.`,"good");},
  select:(x,y)=>{brush="select";sel=[x,y];drawBrushes();drawGrid();drawInspector();},
  deselect:()=>{sel=null;drawGrid();drawInspector();},
  checklist:()=>{const T=Object.values(M.tiles||{});return[["Strasse",T.some(t=>t.type==="strasse")],["2 Orte",(M.places||[]).length>=2],["1 Fahrzeug",(M.vehicles||[]).length>=1]];},
  setPressed:on=>{/* Im Bau-Modus steht der Baukasten direkt unter der Karte */const ed=$("ed"),mb=$("mapbox");if(on&&ed&&mb){const tb=mb.nextElementSibling&&mb.nextElementSibling.classList.contains("toolbar")?mb.nextElementSibling:mb;tb.after(ed);ed.open=true;}},openPanel:()=>{openMenu("ed");},step:()=>STEP-1,setStep:n=>setStep(n),steps:BSTEPS,
  newEmpty:()=>{$("newLvl").click();},
  templates:()=>Array.from({length:NB+customs.length},(_,i)=>[i,(getText(i).match(/^name:\s*(.*)$/m)||[,"Welt "+(i+1)])[1],isCustom(i)?"Meine":"Levels"]),
  newNamed:(name,tpl)=>{let t=tpl==null?CUSTOM_TEMPLATE:getText(tpl);t=/^name:/m.test(t)?t.replace(/^name:.*$/m,"name: "+name):"name: "+name+"\n"+t;newLevel(t);},
  say:(t,k,b)=>say(t,k,b)},OPTS);
BAU.start();

}
