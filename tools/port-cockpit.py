# Baut src/cockpit.js aus dem Cockpit von Version 3 (cockpit.js).
# Neu: Stil D, keine Seitensäulen, analoge Uhr, Hupe, Licht, Sicht-Umschalter (Draufsicht / Cockpit / beides),
# Spurknöpfe allgemein gespiegelt, Anschluss über ein Objekt statt window.CKA.
import re
src = open('/home/claude/av/out/cockpit.js').read()
c = src

def rep(a, b, n=1):
    global c
    assert c.count(a) >= 1, a[:80]
    c = c.replace(a, b) if n == 0 else c.replace(a, b, n)

# Kopf und Ende
i = c.index('(function(){'); j = c.index('const NS=')
c = c[:i] + '''import * as THREE from "three";
import rough from "roughjs";
import { clockSvg } from "./draw/pen.js";
import { honk } from "./ui.js";
export function createCockpit(A) {
"use strict";
const STUB = { setView() {}, onBuild() {}, onUpdate() {}, view: () => "draufsicht" };
''' + c[j:]
c = c.rstrip()
assert c.endswith('})();')
c = c[:-5] + 'return API;\n}\n'

# Farben und Schrift (Stil D)
rep('const SKY="#fcfbf7",GROUND="#f1f0ea",PENCIL="#4a4a4a",LIGHT="#8d8d8d",LAWN="#9cbf7e",RED="#d8443a";',
    'const SKY="#ffffff",GROUND="#f5f5f3",PENCIL="#1d1d1d",LIGHT="#8d8d8d",LAWN="#9cbf7e",RED="#ff5a4e";')
rep('''const HAND="'Architects Daughter','Comic Sans MS',cursive";''', '''const HAND="'Patrick Hand','Comic Sans MS',cursive";''')
c = c.replace('var(--f-hand', 'var(--hand').replace('var(--pencil)', 'var(--ink)').replace('var(--paper)', '#fff')

# Stil: Sicht-Umschalter, Uhr, Hupe/Licht
i = c.index('.ckerr{'); j = c.index('`;\nconst style=')
c = c[:i] + '''.ckerr{padding:14px 18px;background:#fff}
.ckclock{padding:2px;background:rgba(255,255,255,.9);border-radius:50%;line-height:0}
.ckclock svg{width:62px;height:62px}
@media (max-width:600px){.ckclock svg{width:46px;height:46px}}
.ckbtns{display:flex;gap:8px;justify-content:center}
.ckbtns button{min-height:46px;min-width:84px;font-family:var(--hand);font-size:19px}
.ckbtns button[aria-pressed=true]{background:#fff6c2;border-color:#d2a400}
.cklamp{display:inline-block;width:11px;height:11px;border-radius:50%;border:1.4px solid var(--ink);margin-right:6px;vertical-align:-1px;background:#fff}
button[aria-pressed=true] .cklamp{background:#ffd23a;box-shadow:0 0 6px #ffd23a}
.viewsw{display:inline-flex;border:2px solid var(--ink);border-radius:10px;overflow:hidden}
.viewsw button{border:0;border-radius:0;margin:0;min-height:38px;padding:0 12px;font-family:var(--hand);font-size:17px;background:#fff}
.viewsw button+button{border-left:1.5px solid var(--ink)}
.viewsw button[aria-pressed=true]{background:var(--ink);color:#fff}
.viewsw[hidden]{display:none}
.viewlock{font-size:13px;color:var(--muted)}
@media (max-width:520px){.ckdash{grid-template-columns:minmax(0,1fr) auto!important;gap:8px;padding:8px}.ckplan{grid-column:1/-1;padding:6px 10px}.ckplan p:nth-of-type(1),.ckplan .ckwhat{display:none}
 .cktacho{gap:4px}.cktacho .pm{width:44px;height:44px;min-width:44px;flex:none}.cktacho svg{width:min(170px,34vw);min-width:0}.ckside canvas{width:96px;height:96px}.ckbtns button{min-width:0;padding:0 10px;font-size:17px}}
body.v-top #ck{display:none!important}
body.v-ck #mapbox,body.v-ck #dock,body.v-ck .toolbar .zoom{display:none!important}
body.v-ck{padding-bottom:0}
''' + c[j:]

# Gerüst
i = c.index('sec.innerHTML=`'); j = c.index('const anchor=$("mapbox");')
c = c[:i] + '''sec.innerHTML=`
<div class="ckbar"><b class="cktitle">Cockpit</b>
  <button type="button" id="ckPrev" aria-label="voriges Fahrzeug">◀</button><select id="ckSel" aria-label="Aus welchem Fahrzeug schauen?"></select><button type="button" id="ckNext" aria-label="nächstes Fahrzeug">▶</button>
  <span class="sp"></span>
  <label><input type="checkbox" id="ckMir" checked> Rückspiegel</label>
  <label id="ckTurnL"><input type="checkbox" id="ckTurn"> Reihum (ein Gerät)</label></div>
<div class="ckview box" id="ckView">
  <canvas id="ck3d" aria-label="Blick durch die Frontscheibe"></canvas>
  <svg class="ckframe" id="ckFrame" viewBox="0 0 1000 560" preserveAspectRatio="none" aria-hidden="true"></svg>
  <svg class="ckwheel" id="ckWheel" viewBox="-100 -100 200 200" aria-hidden="true"><g id="ckWheelG"></g></svg>
  <div class="ckmirror" id="ckMirror"><span>Rückspiegel</span></div>
  <div class="ckhud" id="ckHud"></div>
  <div class="ckclock" id="ckClock"></div>
  <div class="ckrev" id="ckRev" hidden>rückwärts</div>
  <div class="ckhup" id="ckHup" hidden>HUP!</div>
  <div class="ckgone" id="ckGone" hidden></div>
  <div class="ckcurtain" id="ckCurtain" hidden></div>
</div>
<div class="ckdash box" id="ckDash">
  <div class="ckplan" id="ckPlan"></div>
  <div class="cktacho"><button type="button" class="pm" id="ckMinus" aria-label="langsamer oder rückwärts">−</button><svg id="ckTacho" viewBox="0 0 240 160" role="img" aria-label="Tacho"></svg><button type="button" class="pm" id="ckPlus" aria-label="schneller">+</button></div>
  <div class="ckside"><canvas id="ckNavi" width="300" height="300" aria-label="Navi"></canvas>
    <div class="ckbtns"><button type="button" id="ckHorn">Hupe</button><button type="button" id="ckLight" aria-pressed="false"><span class="cklamp"></span>Licht</button></div>
    <div class="cklanes" id="ckLanes"></div>
    <button type="button" class="go" id="ckGo">Los!</button></div>
</div>`;
''' + c[j:]

# Einstellungen und Sicht
i = c.index('const store={'); j = c.index('let R;')
c = c[:i] + '''const store={get(k,d){try{const v=localStorage.getItem("av5-"+k);return v==null?d:v;}catch(e){return d;}},set(k,v){try{localStorage.setItem("av5-"+k,v);}catch(e){}}};
let showMir=store.get("ck-mir","1")==="1",turn=store.get("ck-turn","0")==="1";
$("ckMir").checked=showMir;$("ckTurn").checked=turn;
$("ckMir").onchange=e=>{showMir=e.target.checked;store.set("ck-mir",showMir?"1":"0");$("ckMirror").hidden=!showMir;};
$("ckMirror").hidden=!showMir;
$("ckTurn").onchange=e=>{turn=e.target.checked;store.set("ck-turn",turn?"1":"0");if(turn){const o=order();if(o.length)select(o[0],true);}else $("ckCurtain").hidden=true;sync();};
const CLK=clockSvg(30);$("ckClock").appendChild(CLK);
/* Sicht: Draufsicht, Cockpit oder beides. Die Spielleitung kann sie für alle festlegen. */
const VW=[["draufsicht","Draufsicht"],["cockpit","Cockpit"],["beides","beides"]];
const sw=document.createElement("span");sw.className="viewsw";sw.id="viewsw";sw.setAttribute("role","group");sw.setAttribute("aria-label","Sicht");
sw.innerHTML=VW.map(([k,t])=>`<button type="button" data-v="${k}">${t}</button>`).join("");
const lock=document.createElement("span");lock.className="viewlock";lock.hidden=true;
const tb=document.querySelector(".toolbar");if(tb){tb.insertBefore(lock,tb.firstChild);tb.insertBefore(sw,tb.firstChild);}
let view=store.get("sicht","draufsicht"),locked=null;
function applyView(){const v=locked||view;document.body.classList.toggle("v-top",v==="draufsicht");document.body.classList.toggle("v-ck",v==="cockpit");
  sw.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.v===v)));sw.hidden=!!locked;
  lock.hidden=!locked;lock.textContent=locked?"Sicht: "+VW.find(x=>x[0]===locked)[1]+" (Spielleitung)":"";
  if(v!=="draufsicht"){needGlobal=true;setTimeout(()=>{try{if(builtKey==null&&A.ready())rebuild();else pump();}catch(e){}},0);}}
sw.onclick=e=>{const b=e.target.closest("button");if(!b)return;view=b.dataset.v;store.set("sicht",view);applyView();if(view!=="draufsicht")setTimeout(()=>$("ck").scrollIntoView({block:"nearest"}),60);};
function netDefaults(){}
''' + c[j:]
rep('try{R=new THREE.WebGLRenderer({canvas:$("ck3d"),antialias:true});}catch(e){$("ckView").innerHTML=`<div class="ckerr">Dieses Gerät kann keine 3D-Ansicht zeigen. Das Spiel unten funktioniert trotzdem.</div>`;return;}',
    'try{R=new THREE.WebGLRenderer({canvas:$("ck3d"),antialias:true});}catch(e){$("ckView").innerHTML=`<div class="ckerr">Dieses Gerät kann keine 3D-Ansicht zeigen. Die Draufsicht funktioniert trotzdem.</div>`;sw.hidden=true;return STUB;}')
rep('const rc=window.rough?rough.svg($("ckFrame")):null;', 'const rc=rough.svg($("ckFrame"));')

# Rahmen ohne Seitensäulen (freie Sicht nach links und rechts)
rep('poly([[0,0],[1000,0],[1000,46],[0,46]],P());poly([[0,46],[pw,46],[30,dy-50],[0,dy-30]],H());poly([[1000,46],[1000-pw,46],[970,dy-50],[1000,dy-30]],H());',
    'poly([[0,0],[1000,0],[1000,40],[0,40]],P());')
rep('poly([[0,0],[1000,0],[1000,34],[0,34]],P());poly([[0,34],[34,34],[34,470],[0,470]],H());poly([[1000,34],[966,34],[966,470],[1000,470]],H());if(frameSub==="bus")poly([[494,34],[506,34],[506,470],[494,470]],H());',
    'poly([[0,0],[1000,0],[1000,34],[0,34]],P());')
rep('path("M0 0 H1000 V58 Q1000 52 960 52 H40 Q0 52 0 58 Z",P());poly([[0,52],[44,52],[44,470],[0,470]],H());poly([[1000,52],[956,52],[956,470],[1000,470]],H());',
    'path("M0 0 H1000 V52 H0 Z",P());')

# Knöpfe: Spuren allgemein spiegeln, Hupe, Licht
rep('$("ckMinus").onclick=()=>click("minus"+cur);$("ckPlus").onclick=()=>click("plus"+cur);$("ckOv").onclick=()=>click("ov"+cur);$("ckBs").onclick=()=>click("bs"+cur);',
    '''$("ckMinus").onclick=()=>click("minus"+cur);$("ckPlus").onclick=()=>click("plus"+cur);
function mirrorLanes(i){const box=$("ckLanes"),src=$("lanes"+i),bs=src?[...src.querySelectorAll("button")]:[];
  const sig=bs.map(b=>b.id+b.textContent+b.disabled+b.classList.contains("on")+b.hidden).join("|");if(box.dataset.sig===sig)return;box.dataset.sig=sig;box.innerHTML="";
  bs.forEach(b=>{if(b.hidden)return;const n=document.createElement("button");n.type="button";n.className="small"+(b.classList.contains("on")?" on":"");n.textContent=b.textContent;n.disabled=b.disabled;n.onclick=()=>{if(!b.disabled)b.click();};box.appendChild(n);});}
let lightOn=false;
$("ckHorn").onclick=()=>{try{honk();}catch(e){}hupT=performance.now();$("ckHup").hidden=false;setTimeout(()=>{if(performance.now()-hupT>=690)$("ckHup").hidden=true;},700);if(A.horn)A.horn(cur);};
$("ckLight").onclick=()=>{lightOn=!lightOn;$("ckLight").setAttribute("aria-pressed",String(lightOn));beam.visible=lightOn;};''')
rep('const mn=$("minus"+i),pl=$("plus"+i),ov=$("ov"+i),bs=$("bs"+i);', 'const mn=$("minus"+i),pl=$("plus"+i);mirrorLanes(i);')
c = re.sub(r'\n  \$\("ckOv"\)\.hidden=[^\n]*', '', c)
c = re.sub(r'\n  \$\("ckBs"\)\.hidden=[^\n]*', '', c)
assert 'ckOv' not in c and 'ckBs' not in c, 'ov/bs'
rep('$("ckClock").textContent=$("clock")?$("clock").textContent:"";', 'CLK.setTime(A.minutes());')
rep('$("ckTurnL").hidden=A.netMode()==="player";', '$("ckTurnL").hidden=A.netMode()==="player"||choices().length<2;')

# Eingescannte Zeichnungen stehen im Cockpit aufrecht in der Welt
rep('  const svgT=A.trees()||[];', """  (A.pics?A.pics():[]).forEach(p=>{const img=new Image();img.onload=()=>{const t=new THREE.Texture(img);t.needsUpdate=true;if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,alphaTest:.3}));const hh=p.s*.35,ww=hh*img.width/img.height;sp.scale.set(ww,hh,1);sp.position.set(p.x,hh/2,p.y);world.add(sp);};img.src=p.url;});
  const svgT=A.trees()||[];""")
rep('const hup=fr.hup||(f&&f.shake);if(hup)hupT=now;$("ckHup").hidden=now-hupT>700;','const hup=fr.hup||(f&&f.shake),pn=performance.now();if(hup)hupT=pn;$("ckHup").hidden=pn-hupT>700;')
# Scheinwerferkegel
rep('/* ---------- Zeichnen ---------- */', '''/* ---------- Scheinwerfer ---------- */
const beam=(()=>{const cv=mk(256,256),x=cv.getContext("2d"),g=x.createLinearGradient(0,256,0,0);g.addColorStop(0,"rgba(255,214,40,.8)");g.addColorStop(.6,"rgba(255,220,60,.45)");g.addColorStop(1,"rgba(255,226,90,0)");
  x.fillStyle=g;x.beginPath();x.moveTo(110,256);x.lineTo(146,256);x.lineTo(256,0);x.lineTo(0,0);x.closePath();x.fill();
  const m=new THREE.Mesh(new THREE.PlaneGeometry(120,260),new THREE.MeshBasicMaterial({map:tx(cv),transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide}));
  m.rotation.x=-Math.PI/2;m.renderOrder=-5;const g2=new THREE.Group();g2.visible=false;g2.add(m);m.position.set(0,.3,-150);scene.add(g2);return g2;})();
/* ---------- Zeichnen ---------- */''')
rep('ring.position.x=x;ring.position.z=y;}', 'ring.position.x=x;ring.position.z=y;beam.position.set(x,0,y);beam.rotation.y=-a-Math.PI/2;}')

# Anschluss nach aussen statt window.CK
i = c.index('let forced="frei";'); j = c.index('if(document.fonts&&document.fonts.ready)')
c = c[:i] + '''const API={
  setView(v,role){locked=role==="player"&&v!=="frei"?v:null;applyView();},
  view:()=>locked||view,
  onBuild(){builtKey=null;setTimeout(()=>{if(A.ready())rebuild();},0);},
  onUpdate(){try{sync();}catch(e){console.warn("Cockpit",e);}}};
applyView();
''' + c[j:]
c = c.replace('window.devicePixelRatio', 'window.devicePixelRatio')
assert 'window.CK' not in c, 'window.CK'
open('/home/claude/av2/src/cockpit.js', 'w').write(c)
print('cockpit ok', len(c))
