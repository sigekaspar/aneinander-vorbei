# Baut src/modes/welt.js aus der bewährten Kachelwelt-Oberfläche (Version 4) und stellt sie auf den neuen Stift um.
# Netzwerk, Cockpit-Anschluss und Editor-Menü werden hier weggelassen (kommen in Schritt 2 bis 4 neu).
import re
src = open('/tmp/weltui.js').read().split('\n')[:719]
c = '\n'.join(src[1:])  # ohne "(function(){"
def rep(a, b, n=1):
    global c
    k = c.count(a)
    assert k == n, (a[:70], k)
    c = c.replace(a, b)

rep('const svg=document.getElementById("map");\nconst rc=rough.svg(svg);', 'const svg=document.getElementById("map");\nlet rc=pen(svg);')
rep('''function readColors(){const cs=getComputedStyle(document.documentElement);
  ["paper","npc","grid","grid2","pencil","light","water","lawn","ink","muted","yellow","p1","p2","p3","p4","alert","ok","window","red","sign"].forEach(k=>C[k]=cs.getPropertyValue("--"+k).trim());}''',
'''function readColors(){Object.assign(C,{paper:"#ffffff",npc:"#ffffff",grid:"#e4e4e4",grid2:"#d0d0d0",pencil:"#1d1d1d",light:"#bdbdbd",water:"#8fd0ff",lawn:"#bfeaa8",ink:"#1d1d1d",muted:"#666",yellow:"#ffd23a",
  p1:PCOL[0],p2:PCOL[1],p3:PCOL[2],p4:PCOL[3],alert:"#cf2059",ok:"#2c8549",window:"#e8f4ff",red:"#e5372a",sign:"#ffffff"});}''')
rep('let karo=true;try{karo=localStorage.getItem("av-karo")!=="0";}catch(e){}', 'let karo=false;')
rep('let showGrid=true;', 'let showGrid=false;')
rep('trafficOn=true;try{trafficOn=localStorage.getItem("av4-traffic")!=="0";}catch(e){}', 'trafficOn=!!OPTS.verkehr;')
rep('const P=x=>({stroke:C.pencil,strokeWidth:.55,roughness:.55,bowing:.7,seed:sd(),...x});', 'const P=x=>({stroke:C.pencil,strokeWidth:1,roughness:.3,bowing:.35,seed:sd(),...x});')
rep('const PF=x=>P({fill:C.light,fillStyle:"hachure",hachureGap:2.4,fillWeight:.35,...x});', 'const PF=x=>P({fill:C.light,fillStyle:"hachure",hachureGap:2.4,fillWeight:1.2,...x});')
# Fahrzeuge: neuer Stift, einmal gebaut und nur verschoben
i = c.index('function drawVehicle(parent,v,B,seed,opt={}){'); j = c.index('/* ---------- Mini-Fahrzeug ---------- */')
c = c[:i] + r'''const VCACHE=new Map();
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

''' + c[j:]
i = c.index('function miniVehicle(key,pi,maxW){'); j = c.index('/* ---------- Welt laden ---------- */')
c = c[:i] + 'function miniVehicle(key,pi,maxW){const t=VT[key];return uiMini(key,t.L,t.W,pcol(pi));}\n' + c[j:]
c = c.replace('"bubble sk"', '"msg box"')
c = c.replace('class="card sk', 'class="card')
# Uhr in der Kopfzeile mitführen
rep('function update(){', 'function update(){if(Wd)CLK.setTime(Wd.start+round);')
head = '''/* Spielart «Die Kachelwelt» (Version 2 und 4) auf dem neuen Zeichenstift.
   Erzeugt von tools/port-welt.py aus der bewährten Oberfläche; die Regeln kommen unverändert aus engine/welt.js. */
import * as E from "../engine/welt.js";
import { LEVELS, CUSTOM_TEMPLATE } from "../levels/welt.js";
import { pen, vehicleTop, PCOL } from "../draw/pen.js";
import { shell, miniVehicle as uiMini } from "../ui.js";\nimport { createNet } from "../net.js";
const {''' + ','.join(['newNpc','npcSpawn','npcPlan','npcApply','npcPos','npcActive','TILE','STREETS','VT','DIR','OPP','RIGHTOF','parseWorld','bodyAt','newStates','allowed','simulate','applyMove','rightOfWay','sample','lane','fmtTime','ticksOf','posAt','tileAt','lanesAt','obstF','INSEL','ENG','trainS','trainsAt','closedCrossings','railArms','clearedMask','clearsBlock','BUSW','moveDir','touch','widthAt','edgeKind']) + '''}=E;

export function start(root,OPTS){
const CLK=shell(root,"Die Kachelwelt");
document.getElementById("mapwrap").innerHTML='<svg id="map" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Gezeichnete Kachelwelt"></svg>';
document.getElementById("msg").insertAdjacentHTML("afterend",'<div class="fahrplan box" id="fahrplan" hidden></div>');
document.getElementById("extra").innerHTML='<button id="trafficBtn" class="traffic" type="button">Verkehr: an</button>';
document.getElementById("mapbox").insertAdjacentHTML("beforebegin","");
const stub=document.createElement("div");stub.hidden=true;stub.innerHTML='<textarea id="lvtext"></textarea><ul id="ederr"></ul><button id="edtry"></button><span id="edstate"></span><button id="edcopy"></button><button id="newLvl"></button><button id="copyLvl"></button><button id="delLvl"></button><div id="menu" hidden></div><button id="menuBtn"></button><button id="menuClose"></button><button id="paper"></button><button id="gridBtn"></button><button id="kies"></button><form id="drawform"><input id="drawnames"></form><button id="drawclear"></button><button id="netrandom"></button><b id="clock"></b>';
root.appendChild(stub);
let curText="";
const G={kind:"welt",
  vehicles:()=>Wd?Wd.vehicles:[],color:i=>pcol(Wd.vehicles[i].pi),sig:()=>lvl+"|"+curText+"|"+trafficOn,
  snapshot:()=>({name:Wd.name,lvl,text:curText,start:Wd.start,S,N:NST,tOn:trafficOn,plan,planLn,round,tries,finished,arrivedAt,warned}),
  apply(m,o={}){if(!m)return;
    if(m.text!==curText||(m.tOn!==false)!==trafficOn){const P=parseWorld(m.text);if(P.errors.length)return;Wd=P;trafficOn=m.tOn!==false;if(!trafficOn)Wd.traffic=[];lvl=m.lvl;curText=m.text;
      $("lvname").textContent=Wd.name;$("story").textContent=Wd.story||"";$("storybox").hidden=!Wd.story;buildMap();buildCards();fitZoom();trafficUi();
      document.querySelectorAll("#levels button[data-i]").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.i===lvl));}
    const same=m.round===round&&plan&&plan.length===m.plan.length,keep=same?plan.slice():null,keepL=same?planLn.slice():null;
    holdPos=holdTr=holdOv=holdNpc=null;S=m.S;plan=m.plan.slice();planLn=(m.planLn||plan.map(()=>0)).slice();round=m.round;NST=m.N||newNpc(Wd);refreshNpc();tries=m.tries||0;finished=!!m.finished;arrivedAt=m.arrivedAt||Wd.vehicles.map(()=>null);warned=!!m.warned;history=[];
    if(keep&&o.keepMine)plan.forEach((_,i)=>{if(o.keepMine(i)){plan[i]=keep[i];planLn[i]=keepL[i];}});
    if(!same)fx=[];update();},
  setPlanRemote(i,v,ln){if(!Wd.vehicles[i])return;const list=allowed(Wd,Wd.vehicles[i],S[i],warned).list;plan[i]=list.includes(v)?v:list.reduce((b,s)=>Math.abs(s-v)<Math.abs(b-v)?s:b,list[0]);planLn[i]=ln||0;update();},
  planOf:i=>({v:plan[i],ln:planLn[i]}),planNow:()=>({sp:plan.slice(),lp:planLn.slice()}),
  runMove(sp,lp,remote){if(anim||finished)return;if(remote){plan=sp.slice();planLn=(lp||sp.map(()=>0)).slice();}runMove(sp,lp);},
  busy:()=>!!anim,say:(t,k)=>say(t,k),update:()=>update(),loadDefault:()=>loadLevel(0),onView(){},
  trafficOn:()=>trafficOn,setTraffic(on){trafficOn=on;trafficUi();loadLevel(lvl);}};
const NET=createNet(G);
const canCtl=i=>NET.canCtl(i),netUpdate=()=>NET.update(),netPlan=i=>NET.plan(i),netReady=()=>NET.go(),netSend=m=>{if(m&&m.type==="warn")NET.warn();},netAfterAnim=()=>NET.afterAnim(),renderNetPanel=()=>{},syncBuilder=()=>{},newRandomWorld=()=>{};
const netBoot=()=>NET.boot();
'''
tail = '\n}\n'
open('/home/claude/av2/src/modes/welt.js', 'w').write(head + c + tail)
print('ok', len(head + c))

# ---------- Stil D: Strassen hellgrau mit klaren Rändern, Orte und Bäume vom neuen Stift ----------
c = open('/home/claude/av2/src/modes/welt.js').read()
i = c.index('function drawRoad(gF,gL,t){'); j = c.index('function water(')
seg = c[i:j]
seg = seg.replace('fill:C.paper,class:"road"', 'fill:ROADC,class:"road"')
seg = seg.replace('stroke:C.pencil,"stroke-width":.7},gL)', 'stroke:C.pencil,"stroke-width":2},gL)')
seg = seg.replace('"stroke-width":.5,"stroke-dasharray":"8 7"', '"stroke-width":1.3,"stroke-dasharray":"18 14"')
c = c[:i] + seg + c[j:]
i = c.index('function drawPlace(g,kind,x,y,up){'); j = c.index('function tree(g,x,cy,kind,s){')
c = c[:i] + 'function drawPlace(g,kind,x,y,up){penPlace(g,kind,x,y,up);}\n' + c[j:]
i = c.index('function tree(g,x,cy,kind,s){'); j = c.index('/* ---------- Fahrzeuge ---------- */')
c = c[:i] + 'function tree(g,x,cy,kind,s){penTree(g,x,cy,s||1,kind===1?1:0);}\n' + c[j:]
c = c.replace('import { pen, vehicleTop, PCOL } from "../draw/pen.js";', 'import { pen, vehicleTop, PCOL, ROAD as ROADC, tree as penTree, place as penPlace } from "../draw/pen.js";')
open('/home/claude/av2/src/modes/welt.js', 'w').write(c)
c = c.replace('function buildMap(){', 'function buildMap(){VCACHE.clear();', 1)
a1='''function go(){if(anim||finished)return;
  if(NET.mode==="player"){netReady();return;}
  const sp0=plan.slice(),lp0=planLn.slice();if(NET.mode==="host")netSend({type:"move",sp:sp0,lp:lp0});runMove(sp0,lp0);}'''
assert a1 in c
c = c.replace(a1, 'function go(){if(anim||finished)return;if(NET.go())return;runMove(plan.slice(),planLn.slice());}')
a2='lvl=i;if(!keep)$("lvtext").value=getText(i);'
assert a2 in c
c = c.replace(a2, 'lvl=i;curText=getText(i);if(!keep)$("lvtext").value=getText(i);')
a3='$("trafficBtn").onclick=()=>{trafficOn=!trafficOn;try{localStorage.setItem("av4-traffic",trafficOn?"1":"0");}catch(e){}trafficUi();loadLevel(lvl);if(NET.mode==="host")update();};'
assert a3 in c
c = c.replace(a3, '$("trafficBtn").onclick=()=>{G.setTraffic(!trafficOn);};')
c = c.replace('$("storybox").hidden=!Wd.story;', '$("story").hidden=!Wd.story;')
open('/home/claude/av2/src/modes/welt.js', 'w').write(c)
print('stil ok')

# ---------- Baukasten V2 + Zufallswelt zurück, Levelauswahl als Klappmenü ----------
import json, re as _re
c = open('/home/claude/av2/src/modes/welt.js').read()
mark = json.load(open('/tmp/wbau_mark.json'))
ed_ids = set(_re.findall(r'id="([^"]+)"', mark))
m = _re.search(r"stub.innerHTML='(.*?)';", c); s = m.group(1)
for i in ed_ids: s = _re.sub(r'<(\w+) id="%s"[^>]*>(</\1>)?' % _re.escape(i), '', s)
c = c[:m.start(1)] + s + c[m.end(1):]
c = c.replace("root.appendChild(stub);", "root.appendChild(stub);\ndocument.getElementById(\"bauslot\").innerHTML=" + json.dumps(mark, ensure_ascii=False) + ";", 1)
c = c.replace(",syncBuilder=()=>{},newRandomWorld=()=>{};", ";")
i = c.index('function buildNav(){'); j = c.index('const atPlace=')
c = c[:i] + '''function buildNav(){levelSelect(lvl,LEVELS.concat(customs).map((t,i)=>({i,name:(t.match(/^name:\\s*(.*)$/m)||[,"Welt"])[1],own:isCustom(i)})),i=>loadLevel(i),
  [["✎ Bauen",()=>openMenu("ed")],["+ Neue Welt",()=>$("newLvl").click()],["⚄ Zufallswelt",()=>newRandomWorld()]]);}

''' + c[j:]
i = c.index('function setMenu(on){'); j = c.index('$("menuBtn").onclick=')
c = c[:i] + '''function setMenu(on){}
function openMenu(sec){if(sec&&$(sec)){$(sec).open=true;setTimeout(()=>$(sec).scrollIntoView({block:"start",behavior:reduce?"auto":"smooth"}),40);}}
''' + c[j:]
c = c.replace('document.querySelectorAll("#levels button[data-i]").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.i===lvl));', 'if($("lvsel"))$("lvsel").value=String(lvl);')
c = c.replace('import { shell, miniVehicle as uiMini } from "../ui.js";', 'import { shell, levelSelect, miniVehicle as uiMini } from "../ui.js";')
c = c.replace("const {'newNpc'", "const {'newNpc'")
assert "'solve'" not in c[:3000] and "solve," not in c[:c.index('export function start')]
c = c.replace("const {newNpc,", "const {solve,newNpc,", 1)
wb = open('/tmp/wbau.js').read().replace('class="vcard sk"', 'class="vcard box"').replace("vcard sk", "vcard box")
assert c.endswith('\n}\n')
if 'SIDE_DE=' not in c: wb = 'const SIDE_DE={N:"oben",E:"rechts",S:"unten",W:"links"};\n' + wb
c = c[:-2] + '\n' + wb + '\n}\n'
open('/home/claude/av2/src/modes/welt.js', 'w').write(c)
print('bau ok')
c = open('/home/claude/av2/src/modes/welt.js').read()
c = c.replace('document.querySelectorAll("#levels button[data-i]").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.i===i));', 'if($("lvsel"))$("lvsel").value=String(i);')
c = c.replace('Siehe im Menü unter „Eigene Welten“.', 'Siehe unten beim Baukasten.')
open('/home/claude/av2/src/modes/welt.js', 'w').write(c); print('nav ok')

# ---------- Cockpit (Schritt 3) ----------
c = open('/home/claude/av2/src/modes/welt.js').read()
w = open('/home/claude/av/out/welt.html').read()
a = w.index('/* ---------- Cockpit (aus Version 3): Anschluss fürs Cockpit ---------- */'); b = w.index('\n};', a) + 3
ad = w[a:b]
ad = ad.replace('if(window.CK)window.CK.onBuild()', 'if(CKo)CKo.onBuild()').replace('if(window.CK)window.CK.onUpdate()', 'if(CKo)CKo.onUpdate()')
ad = ad.replace('window.CKA={', 'CKo=createCockpit({\n  minutes:()=>Wd.start+round,')
assert ad.rstrip().endswith('};')
ad = ad.rstrip()[:-2] + '});\nif(VIEWQ)CKo.setView(VIEWQ[0],VIEWQ[1]);\n'
assert 'window.' not in ad
c = c.replace('import { createNet } from "../net.js";', 'import { createNet } from "../net.js";\nimport { createCockpit } from "../cockpit.js";', 1)
assert 'onView(){},' in c
c = c.replace('onView(){},', 'onView(v,r){VIEWQ=[v,r];if(CKo)CKo.setView(v,r);},', 1)
gi = c.index('const G={') if 'const G={' in c else c.index('const G = {')
c = c[:gi] + 'let CKo=null,VIEWQ=null;\n' + c[gi:]
assert c.endswith('\n}\n')
c = c[:-2] + '\n' + ad + '\n}\n'
open('/home/claude/av2/src/modes/welt.js', 'w').write(c); print('cockpit-anschluss ok')

# ---------- Einzelspiel «Aufträge» (fester Teil der Kachelwelt) ----------
import subprocess
r = subprocess.run(['patch', '-p1', '--no-backup-if-mismatch', '-i', 'tools/welt-auftrag.patch'], cwd='/home/claude/av2', capture_output=True, text=True)
assert r.returncode == 0, r.stdout + r.stderr
print('auftrag ok')

# ---------- Schritt 4: Welten-Editor auf der Karte, Zeichnungen, gemeinsam bauen ----------
c = open('/home/claude/av2/src/modes/welt.js').read()
def R(a, b):
    global c
    assert a in c, a[:80]
    c = c.replace(a, b, 1)
R('import { createCockpit } from "../cockpit.js";', 'import { createCockpit } from "../cockpit.js";\nimport { attachWeltBau, drawPics, picLines } from "../weltbau.js";')
R('let CKo=null,VIEWQ=null;', 'let CKo=null,VIEWQ=null,BAU=null,gPics=null;')
R('setText=(i,t)=>{if(i>=NB){customs[i-NB]=t;saveCustoms();}}', 'setText=(i,t)=>{if(i>=NB){customs[i-NB]=t;saveCustoms();if(BAU)BAU.onSetText(i,t);}}')
R('const saveCustoms=()=>{try{localStorage.setItem("av4-custom",JSON.stringify(customs));}catch(e){}};',
  'const saveCustoms=()=>{try{localStorage.setItem("av4-custom",JSON.stringify(customs));}catch(e){try{say("Der Speicher dieses Browsers ist voll. Alte eigene Welten oder Zeichnungen löschen, oder die Welt als Text sichern.","bad");}catch(x){}}};')
R('const CLK=shell(root,AUF?"Aufträge":"Die Kachelwelt");', 'const BAUEN=!!(OPTS&&OPTS.bauen);\nconst CLK=shell(root,AUF?"Aufträge":BAUEN?"Gemeinsam bauen":"Die Kachelwelt");')
R('hideAlways:()=>[gPlan,', 'pics:()=>(Wd.pics||[]).map(p=>({url:(Wd.bilder||{})[p.id],x:p.x*T,y:p.y*T,s:(p.s||1)*T*.9})).filter(p=>p.url),\n  hideAlways:()=>[gPics,gPlan,')
R('let arms=["N","E","S","W"].filter(d=>isRoad(x+DIR[d][0],y+DIR[d][1]));', 'let arms=["N","E","S","W"].filter(d=>isRoad(x+DIR[d][0],y+DIR[d][1])||(!inside(x+DIR[d][0],y+DIR[d][1])&&(t.arms||[]).includes(d)));')
R('["✎ Bauen",()=>openMenu("ed")]', '["✎ Bauen",()=>{if(BAU)BAU.toggle();},"bauBtn"]')
R('Eigene Welten bauen</summary>', 'Baukasten: Welt bauen</summary>')
ad = r'''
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
  select:(x,y)=>{brush="select";sel=[x,y];drawBrushes();drawGrid();drawInspector();openMenu("ed");setTimeout(()=>{const b=$("bInsp");if(b)b.scrollIntoView({block:"center",behavior:"smooth"});},80);},
  setPressed:()=>{},openPanel:()=>{openMenu("ed");},
  say:(t,k)=>say(t,k)},OPTS);
BAU.start();
'''
assert c.endswith('\n}\n')
c = c[:-2] + ad + '\n}\n'
open('/home/claude/av2/src/modes/welt.js', 'w').write(c); print('schritt4 ok')
