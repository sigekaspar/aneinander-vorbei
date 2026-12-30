/* Spielmotor «Wabenwelt»: der Kachelwelt-Motor mit Waben (Sechsecken) statt Quadraten.
   Erzeugt aus dem Kachelwelt-Motor mit patch.py/patch2.py (Wabenwelt-Testlauf 18.11.2026), 61 Einzeltests bestanden.
   Eigene Datei, damit die Kachelwelt unverändert bleibt. Masse: Wabe 150 mm von Kante zu Kante, Kanten O NO NW W SW SO, Koordinaten axial (q r). */
import * as FUSS from "./welt-fuss.js";
const TILE=150, GAP=2, STEP=0.05;
const STREETS={
  hauptstrasse:{n:"Hauptstrasse",w:70,v:60,c:1},
  dorfstrasse:{n:"Dorfstrasse",w:65,v:50,c:1},
  quartierstrasse:{n:"Quartierstrasse",w:50,v:30,c:0},
  gasse:{n:"Gasse",w:35,v:30,c:0},
  kiesweg:{n:"Kiesweg",w:30,v:20,c:0},
  "brücke":{n:"Brücke",w:40,v:30,c:0,bridge:1},
  kreisel:{n:"Kreisel",w:40,v:20,c:0},
  /* dreispurig wie in der Kachelwelt: zwei Spuren in eine Richtung (zwei=Kante), eine zurück */
  autostrasse:{n:"Autostrasse",w:100,v:80,c:1,drei:1}};
const VT={
  velo:{n:"Velo",W:7,L:21,max:2,rv:1},
  "töff":{n:"Töff",W:9,L:24,max:5,rv:2},
  pizza:{n:"Pizzakurier",W:9,L:26,max:5,rv:2},
  auto:{n:"Auto",W:21,L:52,max:6,rv:3},
  polizei:{n:"Polizei",W:21,L:52,max:6,rv:3,bus:1,blau:1},
  ambulanz:{n:"Ambulanz",W:24,L:62,max:6,rv:2,bus:1,blau:1},
  feuerwehr:{n:"Feuerwehr",W:29,L:100,max:6,rv:2,bus:1,blau:1},
  "neunplätzer":{n:"Neunplätzer",W:22,L:58,max:6,rv:3},
  kleinbus:{n:"Kleinbus",W:24,L:62,max:6,rv:2,bus:1},
  bus:{n:"Bus",W:29,L:115,max:6,rv:2,bus:1},
  lastwagen:{n:"Lastwagen",W:29,L:115,max:6,rv:2},
  gelenkbus:{n:"Gelenkbus",W:29,L:207,max:6,rv:2,bus:1},
  tram:{n:"Tram",W:27,L:345,max:3,fixed:3,rev:1,bus:1},
  zug:{n:"Zug",W:34,L:290,max:6,rail:1}};
const TRAIN_V=6;
const VALIAS={toeff:"töff",neunplaetzer:"neunplätzer",van:"neunplätzer",minibus:"kleinbus",motorrad:"töff",lkw:"lastwagen",fahrrad:"velo",pizzakurier:"pizza",lieferdienst:"pizza",krankenwagen:"ambulanz",sanität:"ambulanz",feuerwehrauto:"feuerwehr"};
const BUSW=32,VELOW=14;
/* Seitenspur: Busspur (32 mm, Bus, Tram, Blaulicht) oder Veloweg (14 mm, nur Velos, die ihn von selbst nehmen) */
const sideW=t=>t.velo?VELOW:BUSW;
/* Waben mit Spitze oben. Kanten: O, NO, NW, W, SW, SO. Koordinaten axial (q r). */
const DIR={O:[1,0],NO:[1,-1],NW:[0,-1],W:[-1,0],SW:[-1,1],SO:[0,1]}, OPP={O:"W",W:"O",NO:"SW",SW:"NO",NW:"SO",SO:"NW"};
const EDGES=["O","NO","NW","W","SW","SO"], ANG={O:0,NO:-60,NW:-120,W:180,SW:120,SO:60};
const UV=Object.fromEntries(EDGES.map(d=>[d,[Math.cos(ANG[d]*Math.PI/180),Math.sin(ANG[d]*Math.PI/180)]]));
const relAng=(a,b)=>{let r=((ANG[b]-ANG[a])%360+540)%360-180;return r;};   /* >0: b liegt rechts von Richtung a */
const isRight=(head,d)=>{const r=relAng(head,d);return r>0&&r<180;}, isLeft=(head,d)=>{const r=relAng(head,d);return r<0&&r>-180;};
const SIDE_DE={O:"rechts",NO:"rechts oben",NW:"links oben",W:"links",SW:"links unten",SO:"rechts unten"};
const parseArms=s=>(s||"").split(/[,\s]+/).filter(Boolean).map(a=>{const [d,k]=a.split(":");return[(d||"").toUpperCase(),k];});
const moveDir=entry=>OPP[entry];               // kommt von Seite "entry", fährt Richtung OPP
function parseTime(s){const m=String(s).match(/(\d{1,2})[:.](\d{2})/);return m?(+m[1])*60+(+m[2]):null;}
/* Kachelname wie in Excel: Spalte als Buchstabe, Zeile als Zahl (A1 = oben links) */
/* Zufahrt eines Parkplatzes: erste angegebene Richtung mit Strasse, sonst irgendeine Nachbarstrasse */
function lotRoadW(W,t){const road=dd=>{const u=W.tiles[(t.x+DIR[dd][0])+","+(t.y+DIR[dd][1])];return u&&u.type==="strasse";};const z=t.zuf||[];return z.find(road)||(z.length?null:["SO","SW","NO","NW","O","W"].find(road))||null;}
function kachelName(x,y){let c="",n=x;do{c=String.fromCharCode(65+n%26)+c;n=Math.floor(n/26)-1;}while(n>=0);return c+(y+1);}
function fmtTime(m){return Math.floor(m/60)+":"+String(m%60).padStart(2,"0");}
const streetKey=s=>{s=(s||"").toLowerCase().replace("bruecke","brücke");return STREETS[s]?s:null;};

/* ---------- Text einlesen ---------- */
function parseWorld(txt){
  const W={name:"Eigene Welt",start:450,story:"",outro:"",hint:"",cols:6,rows:4,tiles:{},places:{},lines:{},vehicles:[],trains:[],trainsRaw:[],trafficRaw:[],blocks:[],dynRaw:[],dyn:[],wall:null,errors:[]};
  const err=(i,t)=>W.errors.push(`Zeile ${i+1}: ${t}`);
  txt.split(/\r?\n/).forEach((raw,i)=>{
    const line=raw.replace(/#.*$/,"").trim();if(!line)return;
    const m=line.match(/^([a-zäöüA-ZÄÖÜ]+)\s*:\s*(.*)$/);if(!m){err(i,"nicht verstanden");return;}
    const key=m[1].toLowerCase(),val=m[2].trim(),p=val.split(/\s+/);
    if(key==="name")W.name=val;
    else if(key==="stufe")W.stufe=val;
    else if(key==="kapitel")W.kapitel=val;
    else if(key==="geschichte")W.story=val;
    else if(key==="ende")W.outro=val;
    else if(key==="hinweis")W.hint=val;
    else if(key==="bild"){W.pics=W.pics||[];const x=+p[1],y=+p[2];if(!p[0]||!isFinite(x)||!isFinite(y))err(i,"bild: name x y");else W.pics.push({id:p[0],x,y,s:+p[3]||1,name:(p[4]||"").replace(/_/g," ")});}
    else if(key==="bilddaten"){W.bilder=W.bilder||{};if(/^data:image\//.test(p[1]||""))W.bilder[p[0]]=p[1];}
    else if(key==="start"){const t=parseTime(val);if(t==null)err(i,"Zeit wie 7:30 schreiben");else W.start=t;}
    else if(key==="karte"){W.cols=Math.max(1,Math.min(20,+p[0]||6));W.rows=Math.max(1,Math.min(14,+p[1]||4));}
    else if(key==="kachel"){
      const x=+p[0],y=+p[1],art=(p[2]||"").toLowerCase();
      if(!(x>=0&&y>=0)){err(i,"Kachel braucht q und r");return;}
      if(["wiese","park","wald","berg","stadt"].includes(art)){W.tiles[x+","+y]={x,y,type:art};return;}
      if(art==="wasser"){W.tiles[x+","+y]={x,y,type:"wasser",arms:parseArms(p[3]).map(a=>a[0]).filter(d=>DIR[d])};return;}
      if(art==="parkplatz"){const z=(p.slice(3).find(o=>/^zufahrt=/i.test(o))||"").split("=")[1];W.tiles[x+","+y]={x,y,type:"parkplatz",zuf:z?parseArms(z).map(a=>a[0]):null};return;}
      if(art==="gleis"){const ga=parseArms(p[3]).map(a=>a[0]);if(ga.length!==2||ga.some(d=>!DIR[d])||ga[0]===ga[1]){err(i,"Gleis braucht zwei Kanten, z.B. W,O");return;}
        if(Math.abs(relAng(OPP[ga[0]],ga[1]))>60){err(i,"Gleise dürfen nur gerade oder in der sanften Kurve verlaufen");return;}
        const t={x,y,type:"gleis",arms:ga,station:null};p.slice(4).forEach(o=>{const [a,b]=o.split("=");if(a==="bahnhof")t.station=(b||"Bahnhof").replace(/_/g," ");if(/^br(ü|ue)cke$/i.test(a))t.bridge=true;});
        if(t.bridge&&OPP[t.arms[0]]!==t.arms[1]){err(i,"Eine Eisenbahnbrücke braucht ein gerades Gleis");t.bridge=false;}
        W.tiles[x+","+y]=t;return;}
      const kreisel=art==="kreisel",k=kreisel?"kreisel":streetKey(art);if(!k){err(i,`Strassenart „${p[2]}“ gibt es nicht`);return;}
      const al=parseArms(p[3]);if(!al.length||al.some(([d])=>!DIR[d])){err(i,"Arme angeben, z.B. W,O oder W,NO,SO");return;}
      const t={x,y,type:"strasse",kind:k,kreisel,arms:[...new Set(al.map(a=>a[0]))],ak:{},signs:{},regel:"rechts",prio:null,bay:null,to:null};
      for(const [d,kk] of al){const k2=kk?streetKey(kk):null;if(kk&&!k2){err(i,`Strassenart „${kk}“ gibt es nicht`);return;}t.ak[d]=k2||(kreisel?"quartierstrasse":k);}
      p.slice(4).forEach(o=>{const [a,b]=o.split("=");const v=(b||"");
        if(a==="stop")parseArms(v).forEach(([d])=>t.signs[d]="stop");
        else if(a==="vortritt")t.prio=parseArms(v).map(q=>q[0]);
        else if(a==="regel")t.regel=v.toLowerCase()==="frei"?"frei":"rechts";
        else if(a==="ausweichstelle")t.bay=/^l/i.test(v)?"L":"R";
        else if(a==="bis"){const k2=streetKey(b);if(!k2)err(i,`Strassenart „${b}“ gibt es nicht`);else if(t.arms.length===2&&OPP[t.arms[0]]===t.arms[1])t.ak[t.arms[1]]=k2;else err(i,"bis=… gibt es nur bei geraden Strassen");}
        else if(a==="quer"){const k2=streetKey(b);if(!k2)err(i,`Strassenart „${b}“ gibt es nicht`);else if(t.arms.length<3)err(i,"quer=… gibt es nur bei Einmündungen und Kreuzungen");
          else{const main=t.arms.find(d=>t.arms.includes(OPP[d]));t.arms.forEach(d=>{if(!main||(d!==main&&d!==OPP[main]))t.ak[d]=k2;});}}
        else if(a==="insel")t.insel=true;
        else if(a==="zwei"){const d=(v||"").toUpperCase();if(!DIR[d]){err(i,"zwei=Kante: in diese Richtung hat die Autostrasse zwei Spuren (z.B. zwei=O)");return;}t.zwei=d;}
        else if(a==="tunnel")t.tunnel=true;
        else if(a==="engstelle")t.eng=/^l/i.test(v)?"L":"R";
        else if(a==="busspur"||a==="veloweg"){const d=(v||"").toUpperCase();if(!DIR[d]){err(i,`${a}=Kante: Fahrtrichtung, die die Spur rechts hat (z.B. ${a}=O)`);return;}t.bus=d;if(a==="veloweg")t.velo=true;}
        else if(a==="bahn"){const ra=parseArms(v).map(q=>q[0]);const ok=ra.length===2&&OPP[ra[0]]===ra[1]&&t.arms.length===2&&OPP[t.arms[0]]===t.arms[1]&&!ra.includes(t.arms[0]);
          if(!ok){err(i,"Ein Bahnübergang braucht eine gerade Strasse und ein gerades Gleis quer dazu, z.B. bahn=NW,SO");return;}t.rail=ra;}
        else err(i,`Zusatz „${a}“ kenne ich bei Waben nicht`);});
      if((t.insel||t.eng||t.bus)&&!(t.arms.length===2&&OPP[t.arms[0]]===t.arms[1])){err(i,"Insel, Engstelle, Busspur und Veloweg nur auf geraden Strassen");t.insel=t.eng=t.bus=null;}
      if(t.bus&&!t.arms.includes(t.bus)){err(i,"Die Richtung der Busspur muss einer der beiden Arme sein");t.bus=null;}
      if(t.bay&&!(t.arms.length===2&&OPP[t.arms[0]]===t.arms[1])){err(i,"Ausweichstelle nur auf geraden Strassen");t.bay=null;}
      if(!kreisel&&t.arms.length>=3&&!t.prio&&!Object.keys(t.signs).length){const wd=d=>STREETS[armKind(t,d)].w,mx=Math.max(...t.arms.map(wd));if(t.arms.some(d=>wd(d)<mx)){t.prio=t.arms.filter(d=>wd(d)===mx);t.prioAuto=true;}}
      if(t.prio)t.arms.forEach(d=>{if(!t.prio.includes(d)&&!t.signs[d])t.signs[d]="kein";});
      W.tiles[x+","+y]=t;}
    else if(key==="ort"){const name=p.slice(0,p.length-3).join(" ")||p[0],x=+p[p.length-3],y=+p[p.length-2],side=(p[p.length-1]||"SO").toUpperCase();
      if(!(x>=0&&y>=0)){err(i,"ort: Name x y Seite");return;}W.places[name]={name,x,y,side:DIR[side]?side:"SO",kind:"ort"};}
    else if(key==="haltestelle"){const x=+p[p.length-2],y=+p[p.length-1],line=p[p.length-3],name=p.slice(0,p.length-3).join(" ");
      if(!(x>=0&&y>=0)||!name){err(i,"haltestelle: Name Linie x y");return;}W.places[name]={name,x,y,line,kind:"halt"};}
    else if(key==="linie"){const q=val.split("|").map(s=>s.trim());W.lines[q[0]]=(q[1]||"").split(",").map(s=>s.trim()).filter(Boolean);}
    else if(FUSS.ZEILEN.includes(key)){const f=FUSS.lies(W,key,val,parseTime);if(f)err(i,f);}
    else if(key==="fahrzeug"){
      const q=val.split("|").map(s=>s.trim()),words=(q[0]||"").split(/\s+/),k0=(words[0]||"").toLowerCase(),k=VALIAS[k0]||k0,t=VT[k];
      if(!t){err(i,`Fahrzeug „${words[0]}“ gibt es nicht`);return;}
      if(t.rail){err(i,"Züge bitte mit „zug: Name | Abfahrt | x y → x y“ eintragen");return;}
      const route=(q[2]||"").split(/→|->/).map(s=>s.trim()).filter(Boolean);
      W.vehicles.push({t,key:k,line:words[1]||null,label:t.n+(words[1]?" "+words[1]:""),person:q[1]||"Person",from:route[0],to:route[route.length-1]||route[0],via:route,
        deadline:q[3]?parseTime(q[3]):null,intent:q[4]||"",...(/^ab\s/.test(q[5]||"")?{ab:parseTime(q[5])}:{}),W:t.W,L:t.L});}
    else if(key==="verkehr"){const q=val.split("|").map(s=>s.trim()),words=(q[0]||"").split(/\s+/),k0=(words[0]||"").toLowerCase(),k=VALIAS[k0]||k0;
      if(!VT[k]||!NPC_OK.includes(k)){err(i,`Verkehr: „${words[0]}“ geht nicht. Möglich: Velo, Töff, Auto, Neunplätzer, Kleinbus, Lastwagen, Bus, Pizzakurier`);return;}
      const pts=(q[1]||"").split(/→|->/).map(s=>s.trim()).filter(Boolean).map(s=>{const m2=s.match(/^(\d+)\s+(\d+)$/);return m2?[+m2[1],+m2[2]]:s;});
      const from=parseTime(q[2]||"");if(pts.length<2||from==null){err(i,"verkehr: Auto | 0 2 → 4 2 | 7:31 | alle 3 bis 7:45");return;}
      const am=(q[3]||"").match(/alle\s+(\d+)/i),bm=(q[3]||"").match(/bis\s+(\d{1,2}[:.]\d{2})/i);
      W.trafficRaw.push({key:k,pts,from,every:am?Math.max(1,+am[1]):0,until:bm?parseTime(bm[1]):(am?from+30:from),line:i,raw:val});}
    else if(key==="fussgänger"||key==="fussganger"||key==="fels"||key==="schiff"){const art=key==="fels"?"fels":key==="schiff"?"schiff":"fuss",kv={},nums=[];let t0=null;
      val.replace(/→|->/g," → ").split(/\s+/).forEach(q=>{const m2=q.match(/^(\w+)=(.*)$/);if(m2)kv[m2[1].toLowerCase()]=m2[2];else if(/^\d+:\d\d$/.test(q))t0=parseTime(q);else if(q!=="→"&&q!==""&&isFinite(+q))nums.push(+q);});
      if(t0==null||nums.length<(art==="schiff"?4:2)){err(i,art==="schiff"?"schiff: x y → x y 7:34 [pause=5] (Anfang und Ende auf dem Wasser)":`${key}: x y 7:32${art==="fuss"?" [schritte=5] [pause=5]":" [alle=12] [von=N]"}`);return;}
      W.dynRaw.push(art==="fuss"?{art,x:nums[0],y:nums[1],t0,n:Math.max(2,+kv.schritte||5),p:Math.max(1,+kv.pause||5)}:art==="fels"?{art,x:nums[0],y:nums[1],t0,every:Math.max(5,+kv.alle||12),von:kv.von||null}:{art,a:[nums[0],nums[1]],b:[nums[2],nums[3]],t0,p:Math.max(1,+kv.pause||5)});}
    else if(key==="sperrung"){const x=+p[0],y=+p[1],a=parseTime(p[2]||""),open=/^(-|–|offen)$/i.test(p[3]||""),b=open?null:parseTime(p[3]||"");
      if(!(x>=0&&y>=0)||a==null||(b==null&&!open)){err(i,"sperrung: x y 7:32 7:36 [seite=S] [unfall] [räumt=polizei]");return;}
      const o={x,y,from:a,to:b,side:null,art:"baustelle",need:null};p.slice(4).forEach(q=>{const [k2,v2]=q.split("=");if(k2==="seite")o.side=/^l/i.test(v2||"")?"L":"R";else if(/unfall/i.test(k2))o.art="unfall";else if(/brand/i.test(k2))o.art="brand";else if(/r(ä|ae)umt|r(ä|ae)umen/i.test(k2)){const nk=VALIAS[(v2||"").toLowerCase()]||(v2||"").toLowerCase();if(VT[nk]&&VT[nk].blau)o.need=nk;else err(i,"räumt=polizei, feuerwehr oder ambulanz");}});
      if(o.to==null&&!o.need){err(i,"Eine Sperrung ohne Ende braucht räumt=polizei, feuerwehr oder ambulanz");return;}
      W.blocks.push(o);}
    else if(key==="sichtwand"){const ax=(p[0]||"x").toLowerCase()==="y"?"y":"x",at=+p[1];if(!(at>0)){err(i,"sichtwand: x 3 (senkrecht) oder y 2 (waagrecht)");return;}W.wall={axis:ax,at};}
    else if(key==="zug"){const q=val.split("|").map(s=>s.trim()),dep=parseTime(q[1]||""),ends=(q[2]||"").split(/→|->/).map(s=>s.trim().split(/[\s,]+/).map(Number));
      if(dep==null||ends.length!==2||ends.some(e=>e.length<2||!(e[0]>=0&&e[1]>=0))){err(i,"zug: Name | 7:36 | x y → x y [| alle 40]");return;}
      const tk=(q[3]||"").match(/(\d+)/),takt=tk?+tk[1]:0;if(tk&&takt<10){err(i,"Takt: mindestens alle 10 Minuten");return;}
      W.trainsRaw.push({name:q[0]||"Zug",dep,a:ends[0],b:ends[1],takt,line:i});}
    else err(i,`„${m[1]}“ kenne ich nicht`);
  });
  Object.values(W.tiles).forEach(t=>{if(!t.bus)return;if(!t.velo&&!STREETS[t.kind].c)W.errors.push(`Kachel ${kachelName(t.x,t.y)}: Eine Busspur gibt es nur auf Strassen mit Mittellinie.`);
    t.busNb={};t.arms.forEach(d=>{const n=W.tiles[(t.x+DIR[d][0])+","+(t.y+DIR[d][1])];t.busNb[d]=!!(n&&n.bus===t.bus&&!!n.velo===!!t.velo);});});
  // Verschiedene Breiten dürfen direkt aneinanderstossen: Der Übergang ist die Kachelkante.
  W.trainsRaw.forEach(r=>{const tr=buildTrain(W,r);if(tr.error)W.errors.push(`Zug ${r.name}: ${tr.error}`);else W.trains.push(tr);});
  W.blocks.forEach(b=>{const t=tileAt(W,b.x,b.y);if(!t||t.type!=="strasse"){W.errors.push(`Sperrung ${b.x},${b.y}: dort ist keine Strasse.`);return;}
    const h=STREETS[t.kreisel?"kreisel":armKind(t,t.arms[0])].w/2;
    b.zone=rectZone(t,-20,20,b.side==="R"?0:-h,b.side==="L"?0:h);});
  W.dynRaw.forEach(d=>{const t=tileAt(W,d.x!=null?d.x:d.a[0],d.y!=null?d.y:d.a[1]);
    if(d.art!=="schiff"){if(!t||t.type!=="strasse"||t.arms.length!==2||OPP[t.arms[0]]!==t.arms[1]){W.errors.push(`${d.art==="fuss"?"Fussgänger":"Felsbrocken"} ${d.x},${d.y}: braucht eine gerade Strasse.`);return;}
      const von=/^l/i.test(d.von||"")?"L":/^r/i.test(d.von||"")?"R":null,from=d.art==="fels"&&von?von:"L";W.dyn.push({...d,ns:false,from,to:from==="L"?"R":"L",isl:!!t.insel,kind:armKind(t,t.arms[0])});return;}
    const isW=q=>{const u=tileAt(W,q[0],q[1]);return u&&(u.type==="wasser"||(u.type==="strasse"&&u.kind==="brücke")||(u.type==="gleis"&&u.bridge));};
    if(!isW(d.a)||!isW(d.b)){W.errors.push("Schiff: Anfang und Ende müssen auf dem Wasser sein.");return;}
    const key=q=>q[0]+","+q[1],prev={[key(d.a)]:null},Q=[d.a];while(Q.length){const q=Q.shift();if(key(q)===key(d.b))break;for(const dd of Object.values(DIR)){const n=[q[0]+dd[0],q[1]+dd[1]];if(isW(n)&&!(key(n) in prev)){prev[key(n)]=q;Q.push(n);}}}
    if(!(key(d.b) in prev)){W.errors.push("Schiff: kein Weg auf dem Wasser von Anfang bis Ende.");return;}
    const path=[];for(let q=d.b;q;q=prev[key(q)])path.unshift(q);W.dyn.push({...d,path});});
  W.blocks.forEach((b,k)=>{b.id=k;if(b.need&&!W.vehicles.some(v=>v.key===b.need))W.errors.push(`Sperrung ${b.x},${b.y}: Es braucht ein Fahrzeug „${VT[b.need].n}“, das sie räumt.`);});
  /* Jeder Parkplatz ist auch ein Ort: «Parkplatz» (bei mehreren mit Nummer), an der Strasse vor der Einfahrt. */
  {const lots=Object.values(W.tiles).filter(t=>t.type==="parkplatz");let n=0;
    lots.forEach(t=>{const d=lotRoadW(W,t);if(!d)return;
      const rx=t.x+DIR[d][0],ry=t.y+DIR[d][1];if(Object.values(W.places).some(p=>p.kind==="ort"&&p.x===rx&&p.y===ry&&p.side===OPP[d]))return;
      n++;const name=lots.length>1?`Parkplatz ${n}`:"Parkplatz";if(!W.places[name])W.places[name]={name,x:rx,y:ry,side:OPP[d],kind:"ort",auto:true};});}
  FUSS.vomSystem(W);
  const persons=[];
  W.vehicles.forEach((v,i)=>{v.id=i;if(!persons.includes(v.person))persons.push(v.person);v.pi=persons.indexOf(v.person);
    const wps=v.line&&W.lines[v.line]?W.lines[v.line].slice():(v.via&&v.via.length>=2?v.via.slice():[v.from,v.to]);
    if(v.line&&W.lines[v.line]){v.from=wps[0];v.to=wps[wps.length-1];}
    const missing=wps.filter(n=>!W.places[n]);if(missing.length){W.errors.push(`${v.person}: Ort „${missing[0]}“ fehlt.`);return;}
    const r=buildRoute(W,wps.map(n=>W.places[n]),v);
    if(r.error){W.errors.push(`${v.person}: ${r.error}`);return;}
    {const P=W.places[wps[wps.length-1]],nb=P&&P.kind==="ort"&&W.tiles[(P.x+DIR[P.side][0])+","+(P.y+DIR[P.side][1])];v.park=!!(nb&&nb.type==="parkplatz"&&!v.t.fixed&&!v.line);}
    {const P=W.places[wps[0]],nb=P&&P.kind==="ort"&&W.tiles[(P.x+DIR[P.side][0])+","+(P.y+DIR[P.side][1])];v.lotStart=!!(nb&&nb.type==="parkplatz"&&!v.t.fixed&&!v.line);if(v.lotStart)v.lotTile=nb.x+","+nb.y;}
    v.route=r;v.stops=v.key==="pizza"||(W.fuss&&!v.line&&wps.length>2)?r.marks.slice(0,-1).filter(m=>m.kind!=="halt").map(m=>({name:m.name,s0:m.s0+2,s1:m.s0+3,tile:m.tile,deliver:1})):r.stops;v.s0=0;v.goal=r.goalS;v.offS=r.edgeS!=null?r.edgeS+v.L/30+.5:null;});
  W.persons=persons;buildTraffic(W);
  if(!W.errors.length){const V=W.vehicles;
    /* nie übereinander: wer am Start auf einem anderen stünde, beginnt ein paar Felder weiter vorne auf seinem Weg */
    V.forEach((v,i)=>{if(v.lotStart||v.ab)return;for(let k=0;k<=8;k++){const s=k*.5;if(s>Math.max(0,(v.goal||0)-1)&&k)break;const p=bodyAt(v,s);if(V.slice(0,i).every(w=>w.lotStart||w.ab||!touch(p,bodyAt(w,w.s0||0)))){v.s0=s;break;}}});
    V.forEach((v,i)=>{const p=bodyAt(v,v.s0||0);if(!p.ok)W.errors.push(`${v.person}: ${v.label} ist am Start zu breit für die Strasse.`);
    for(let j=i+1;j<V.length;j++)if(!v.lotStart&&!V[j].lotStart&&!v.ab&&!V[j].ab&&touch(p,bodyAt(V[j],V[j].s0||0)))W.errors.push(`${v.person} und ${V[j].person} stehen am Start aufeinander.`);});}
  return W;}
/* Querstrasse: bei Einmündung/Kreuzung die Arme quer zur Hauptachse (W–E, sonst N–S) */
function armKind(t,d){return(t.ak&&t.ak[d])||(t.kind==="kreisel"?"quartierstrasse":t.kind);}
function edgeKind(t,d){return armKind(t,d);}
const tileAt=(W,x,y)=>W.tiles[x+","+y];

/* ---------- Wege durch die Kacheln ---------- */
function roadTile(W,x,y){const t=tileAt(W,x,y);return t&&t.type==="strasse"?t:null;}
/* Wendeplatz: Am Ende einer Sackgasse darf man umkehren (Ausfahrt = Einfahrt). Nur kurze Fahrzeuge. */
const WENDE_R=38,WENDE_L=70;
function neighbors(W,t,entry){const out=[];const wende=t.arms.length===1&&entry===t.arms[0];t.arms.forEach(d=>{if(d===entry&&!wende)return;const n=roadTile(W,t.x+DIR[d][0],t.y+DIR[d][1]);if(n&&n.arms.includes(OPP[d]))out.push([n,d]);});return out;}
/* Breitensuche ohne Wenden: Zustand = Kachel + Eingangsseite */
function legPath(W,a,b,entry,nb=neighbors){
  const key=(t,e)=>t.x+","+t.y+","+e,prev={},q=[[a,entry]];prev[key(a,entry)]=null;
  while(q.length){const [t,e]=q.shift();if(t===b&&t!==a)return unwind(key(t,e));
    for(const [n,d] of nb(W,t,e)){const k=key(n,OPP[d]);if(k in prev)continue;prev[k]=[key(t,e),t,e,d];q.push([n,OPP[d]]);}}
  return null;
  function unwind(k){const steps=[];let cur=k;while(prev[cur]){const [pk,t,e,d]=prev[cur];steps.unshift({tile:t,entry:e,exit:d});cur=pk;}return steps;}}
function buildRoute(W,stops,veh){
  if(stops.length<2)return{error:"Für einen Weg braucht es mindestens zwei Orte (bei Linien zwei Halte)."};
  const tiles=stops.map(p=>roadTile(W,p.x,p.y));
  if(tiles.some(t=>!t))return{error:"Ein Ort liegt nicht auf einer Strassenkachel."};
  let segs=[],entry=null;
  for(let i=0;i<tiles.length-1;i++){const leg=legPath(W,tiles[i],tiles[i+1],entry);
    if(!leg||!leg.length)return{error:`Kein Weg von ${stops[i].name} nach ${stops[i+1].name}.`};
    if(i===0)segs.push(...leg.map(x=>({...x})));
    else{const last=segs.pop();segs.push({...leg[0],mark:last.mark});segs.push(...leg.slice(1).map(x=>({...x})));}
    entry=OPP[leg[leg.length-1].exit];
    segs.push({tile:tiles[i+1],entry,exit:null,mark:stops[i+1]});}
  const g=segs[segs.length-1];g.goal=true;
  const vl=veh?(veh.L||(veh.t&&veh.t.L)||0):0,lang=vl>WENDE_L;
  let ext=exitPath(W,g.tile,g.entry,veh);if(ext&&lang&&ext[0].exit===g.entry)ext=null; // zu lang zum Wenden: bleibt am Ziel stehen
  if(lang&&segs.some(sg=>sg.exit&&sg.exit===sg.entry))return{error:"Zu lang für den Wendeplatz in der Sackgasse."};
  if(ext){g.exit=ext[0].exit;segs.push(...ext.slice(1));segs[segs.length-1].off=true;if(ext.length===1)g.off=true;}
  return geometry(W,segs,stops);}
/* Wegwahl: an der nächsten Kreuzung auf dem Weg einen anderen Arm nehmen. Der Weg bis dorthin bleibt gleich (die Position s auch).
   Gibt [{d, route, extra}] zurück (extra = Umweg in Feldern). */
function routeAlternatives(W,v,st){
  if(!v.route||v.line||v.t.rail||v.t.fixed||v.key==="pizza"||(v.via&&v.via.length>2)||st.arrived||st.gone)return[];
  const P=W.places[v.to];if(!P)return[];return altCore(W,v,st.s,P,[W.places[v.from],P]);}
function altCore(W,v,s0,goalPlace,stopsList){
  const st={s:s0},segs=v.route.segs,goalTile=roadTile(W,goalPlace.x,goalPlace.y);if(!goalTile)return[];
  let ci=0;segs.forEach((sg,k)=>{if(sg.s0!=null&&st.s>=sg.s0-1e-6)ci=k;});
  const gi=segs.findIndex(sg=>sg.goal);let j=-1;
  for(let k=ci+1;k<(gi<0?segs.length:gi);k++){const sg=segs[k];if(sg.exit&&sg.tile.arms.length>=3){j=k;break;}}
  if(j<0)return[];
  const J=segs[j],out=[],copy=sg=>({tile:sg.tile,entry:sg.entry,exit:sg.exit,mark:sg.mark});
  J.tile.arms.forEach(d=>{if(d===J.entry||d===J.exit)return;if(!fitsTile(J.tile,J.entry,d,v))return;
    const nb=roadTile(W,J.tile.x+DIR[d][0],J.tile.y+DIR[d][1]);if(!nb||!nb.arms.includes(OPP[d]))return;
    let tail;if(nb===goalTile)tail=[];else{const leg=legPath(W,nb,goalTile,OPP[d]);if(!leg||!leg.length)return;if(leg.some(q=>q.tile===J.tile))return;tail=leg.map(q=>({tile:q.tile,entry:q.entry,exit:q.exit}));}
    const pre=segs.slice(0,j).map(copy),last=tail.length?OPP[tail[tail.length-1].exit]:OPP[d];
    const segs2=pre.concat([{tile:J.tile,entry:J.entry,exit:d}],tail,[{tile:goalTile,entry:last,exit:null,mark:goalPlace,goal:true}]);
    const g=segs2[segs2.length-1],vl=v.L||0,lang=vl>WENDE_L;let ext=exitPath(W,g.tile,g.entry,v);if(ext&&lang&&ext[0].exit===g.entry)ext=null;
    if(ext){g.exit=ext[0].exit;segs2.push(...ext.slice(1));segs2[segs2.length-1].off=true;if(ext.length===1)g.off=true;}
    let r;try{r=geometry(W,segs2,stopsList);}catch(e){return;}
    if(!r||r.error)return;const extra=Math.round(r.goalS-v.route.goalS);if(extra>Math.max(15,(v.route.goalS-st.s)*.6))return;/* kein riesiger Umweg */out.push({d,route:r,extra,at:J.tile});});
  return out;}
/* Orte dürfen nicht auf Sonderflächen stehen: Wendeplatz (Sackgasse), Haltestelle, Busbucht/Ausweichstelle. Liefert [{p, why}] */
function haltSides(W,t,line){return new Set(EDGES);}
function ortKonflikte(W){const out=[],P=Object.values(W.places||{});
  P.forEach(p=>{if(p.kind!=="ort"||p.auto)return;const t=W.tiles[p.x+","+p.y];if(!t||t.type!=="strasse")return;
    if(t.arms.length===1&&!t.rail){out.push({p,why:"steht auf dem Wendeplatz"});return;}
    if(t.bay&&t.bay===p.side){out.push({p,why:"steht in der Ausweichstelle"});return;}
    const h=P.find(q=>q.kind==="halt"&&q.x===p.x&&q.y===p.y&&haltSides(W,t,q.line).has(p.side));if(h)out.push({p,why:`steht auf der Haltestelle «${h.name}»`});});
  return out;}
/* Blinker: biegt das Fahrzeug in den nächsten «ahead» Feldern ab? "L" oder "R" oder null */
function turnAhead(v,s,ahead=6){const segs=v.route.segs;for(const sg of segs){if(sg.s0==null||!sg.entry||!sg.exit)continue;if(sg.s0+sg.n<s)continue;if(sg.s0>s+ahead)break;
    const head=OPP[sg.entry];if(sg.exit===head)continue;if(sg.tile.arms.length<3&&!sg.goal)continue;return isRight(head,sg.exit)?"R":isLeft(head,sg.exit)?"L":null;}return null;}
/* Verkehr: an einer der ersten Kreuzungen abbiegen und dort die Karte verlassen */
function npcTurns(W,R,proto,pts){const segs=R.segs,out=[],copy=sg=>({tile:sg.tile,entry:sg.entry,exit:sg.exit,mark:sg.mark});let seen=0;
  for(let j=1;j<segs.length&&seen<3;j++){const J=segs[j];if(!J.entry||!J.exit||J.goal||J.tile.arms.length<3)continue;seen++;
    J.tile.arms.forEach(d=>{if(d===J.entry||d===J.exit||!fitsTile(J.tile,J.entry,d,proto))return;const nb=roadTile(W,J.tile.x+DIR[d][0],J.tile.y+DIR[d][1]);if(!nb||!nb.arms.includes(OPP[d]))return;
      const ext=exitPath(W,nb,OPP[d],proto);if(!ext||!ext.length||ext.some(q=>q.tile===J.tile))return;
      const segs2=segs.slice(0,j).map(copy).concat([{tile:J.tile,entry:J.entry,exit:d}],ext.map(q=>({tile:q.tile,entry:q.entry,exit:q.exit})));
      const g=segs2[segs2.length-1];g.goal=true;g.off=true;let r;try{r=geometry(W,segs2,pts);}catch(e){return;}if(r&&!r.error)out.push({route:r,at:J.tile,d});});}
  return out;}
function useRoute(v,r){v.route=r;v.goal=r.goalS;v.stops=r.stops||[];v.offS=r.edgeS!=null?r.edgeS+v.L/30+.5:null;}
/* Aufträge: neuer Weg ab der Kachel, auf der ein Fahrzeug steht. Ohne Wenden, wenn es geht. Kein Weg zum Kartenrand: am Ziel bleibt es stehen. */
function routeFrom(W,tile,entry,stops){
  const tiles=[tile,...stops.map(p=>roadTile(W,p.x,p.y))];
  if(tiles.some(t=>!t))return{error:"Ein Ort liegt nicht auf einer Strassenkachel."};
  let segs=[],e=entry,turned=false;
  for(let i=0;i<tiles.length-1;i++){let leg=tiles[i]===tiles[i+1]?null:legPath(W,tiles[i],tiles[i+1],e);
    if((!leg||!leg.length)&&i===0&&tiles[i]!==tiles[i+1]){leg=legPath(W,tiles[i],tiles[i+1],null);turned=true;}
    if(!leg||!leg.length)return{error:`Kein Weg nach ${stops[i].name}.`};
    if(i===0)segs.push(...leg.map(x=>({...x})));
    else{const last=segs.pop();segs.push({...leg[0],mark:last.mark});segs.push(...leg.slice(1).map(x=>({...x})));}
    e=OPP[leg[leg.length-1].exit];
    segs.push({tile:tiles[i+1],entry:e,exit:null,mark:stops[i]});}
  segs[segs.length-1].goal=true;
  const r=geometry(W,segs,stops);r.turned=turned;r.entry0=segs[0].entry;r.exit0=segs[0].exit;return r;}
/* Weg vom Ziel zum Kartenrand (ohne Wenden). null, wenn keiner da ist. */
function fitsTile(t,e,x,veh){if(!veh)return true;
  if(OPP[e]===x){for(let u=0;u<=1;u+=.05){const w=widthAt(t,e,x,u);if(w.hl+w.hr<veh.W)return false;}return true;}
  if(t.kreisel)return veh.W<=STREETS.kreisel.w;
  const w=Math.min(STREETS[armKind(t,e)].w,STREETS[armKind(t,x)].w);if(w<veh.W)return false;const rc=arcOf(t,e,x).R;return partsOf(veh).every(L=>L<LONG||curveFit(L,veh.W,w/2,rc).fits);}
function exitPath(W,a,entry,veh){
  const outside=(x,y)=>!W.tiles[x+","+y];
  const key=(t,e)=>t.x+","+t.y+","+e,prev={},q=[[a,entry]];prev[key(a,entry)]=null;
  while(q.length){const [t,e]=q.shift();
    for(const d of t.arms){if(d===e&&!(t.arms.length===1))continue;if(t!==a&&d!==e&&!fitsTile(t,e,d,veh))continue;const nx=t.x+DIR[d][0],ny=t.y+DIR[d][1];
      if(outside(nx,ny)){const steps=[{tile:t,entry:e,exit:d}];let cur=key(t,e);while(prev[cur]){const [pk,pt,pe,pd]=prev[cur];steps.unshift({tile:pt,entry:pe,exit:pd});cur=pk;}return steps;}
      const n=roadTile(W,nx,ny);if(!n||!n.arms.includes(OPP[d]))continue;const k=key(n,OPP[d]);if(k in prev)continue;prev[k]=[key(t,e),t,e,d];q.push([n,OPP[d]]);}}
  return null;}
/* ---------- Gleise und Züge ---------- */
function railArms(t){if(!t)return null;if(t.type==="gleis")return t.arms;if(t.type==="strasse"&&t.rail)return t.rail;return null;}
function railNeighbors(W,t,entry){const out=[];(railArms(t)||[]).forEach(d=>{if(d===entry)return;const n=tileAt(W,t.x+DIR[d][0],t.y+DIR[d][1]),ra=railArms(n);if(ra&&ra.includes(OPP[d]))out.push([n,d]);});return out;}
function buildTrain(W,r){
  const a=tileAt(W,r.a[0],r.a[1]),b=tileAt(W,r.b[0],r.b[1]);
  if(!railArms(a)||!railArms(b))return{error:"Start und Ziel müssen auf einem Gleis liegen."};
  const leg=legPath(W,a,b,null,railNeighbors);if(!leg||!leg.length)return{error:"Die Gleise sind nicht verbunden."};
  const segs=leg.map(x=>({...x}));segs.push({tile:b,entry:OPP[leg[leg.length-1].exit],exit:null});
  const R=geometry(W,segs,[],true),t=VT.zug;
  const tr={name:r.name,key:"zug",t,W:t.W,L:t.L,pi:-1,line:null,dep:r.dep,takt:r.takt||0,route:R,sIn:-5,sOut:R.total,station:null,ref:-5,cross:[]};
  segs.forEach((sg,i)=>{const s0=i===0?-5:sg.s0,tl=sg.tile;
    if(tl.type==="gleis"&&tl.station&&i>0&&tr.station==null){tr.station=tl.station;tr.ref=s0+5;tr.stTile=tl;}
    if(tl.type==="strasse"){const a=UV[tl.rail[1]];tr.cross.push({tile:tl,s:s0,zone:rectZone(tl,-(TILE/2-2),TILE/2-2,-30,30,{a,n:[-a[1],a[0]]})});}});
  return tr;}
/* Spitze des Zuges zur Uhrzeit c (ganze Minuten) */
/* Takt: Mit «alle 40» fährt der Zug immer wieder, im Abstand von 40 Minuten. trainRun sagt, welche Fahrt zur Uhrzeit c unterwegs ist. */
function trainRun(tr,c){if(!tr.takt)return 0;const lead=Math.ceil((tr.ref-tr.sIn+12)/TRAIN_V)+2;return Math.max(0,Math.floor((c-tr.dep+lead)/tr.takt));}
const trainDep=(tr,n)=>tr.dep+(n||0)*(tr.takt||0);
function trainS(tr,c,n){if(n==null)n=trainRun(tr,c);const k=c-trainDep(tr,n),V=TRAIN_V;let s;
  if(tr.station!=null)s=k<0?tr.ref+V*(k+1):k===0?tr.ref:tr.ref+V*k;else s=tr.ref+V*k;
  return Math.max(tr.sIn-12,Math.min(tr.sOut+tr.L/30+12,s));}
const trainOn=(tr,a,b)=>Math.max(a,b)>tr.sIn&&Math.min(a,b)-tr.L/30<tr.sOut;
/* Gesamtmodus: tr.ext(r) gibt die Lage vor (Zug wird von der Bahnwelt gesteuert) */
function trainSp(W,tr,r){if(tr.ext)return tr.ext(r);const c=W.start+r,n=trainRun(tr,c),a=trainS(tr,c,n),b=trainS(tr,c+1,n);return{a,sp:b-a,on:trainOn(tr,a,b)};}
function trainTicks(W,r){let T=0;(W.trains||[]).forEach(tr=>{const q=trainSp(W,tr,r);if(q.on)T=Math.max(T,Math.ceil(q.sp));});return T;}
function trainsAt(W,r,t,T){return(W.trains||[]).map(tr=>{const q=trainSp(W,tr,r);return q.a+Math.min(q.sp,t*T);});}
function crossClosed(tr,c,s){return s>=c.s-4&&s<=c.s+5+tr.L/30+.3;}
/* Welche Bahnübergänge sind zu? Liefert Set "x,y" */
function closedCrossings(W,ts){const out=new Set();(W.trains||[]).forEach((tr,j)=>tr.cross.forEach(c=>{if(crossClosed(tr,c,ts[j]))out.add(c.tile.x+","+c.tile.y);}));return out;}
const HY=TILE*Math.sqrt(3)/2;
const center=t=>[TILE*(t.x+t.y/2),HY*t.y];
const edgeMid=(t,d)=>{const c=center(t);return[c[0]+UV[d][0]*TILE/2,c[1]+UV[d][1]*TILE/2];};
/* Bogen von Kante e (hinein) nach Kante x (hinaus): Mittelpunkt, Radius, Winkel */
function arcOf(t,e,x){const A=edgeMid(t,e),B=edgeMid(t,x),h0=(ANG[e]+180)*Math.PI/180,dl=relAng(OPP[e],x)*Math.PI/180;
  const R=Math.hypot(B[0]-A[0],B[1]-A[1])/(2*Math.sin(Math.abs(dl)/2)),s=Math.sign(dl),nx=-Math.sin(h0)*s,ny=Math.cos(h0)*s;
  const C=[A[0]+nx*R,A[1]+ny*R],a0=Math.atan2(A[1]-C[1],A[0]-C[0]);return{C,R,a0,da:dl,len:R*Math.abs(dl)};}
const RING_R=44;
/* Achse einer geraden Strasse: a = Richtung arms[0]->arms[1], n = rechts davon */
function axisOf(t){const d=t.arms&&t.arms.length===2&&OPP[t.arms[0]]===t.arms[1]?t.arms[1]:(t.arms?OPP[t.arms[0]]:"O"),a=UV[d];return{a,n:[-a[1],a[0]]};}
function rectZone(t,al0,al1,ac0,ac1,ax){const c=center(t),{a,n}=ax||axisOf(t),P=(l,q)=>[c[0]+a[0]*l+n[0]*q,c[1]+a[1]*l+n[1]*q];
  const poly=[P(al0,ac0),P(al1,ac0),P(al1,ac1),P(al0,ac1)];return{cx:(poly[0][0]+poly[2][0])/2,cy:(poly[0][1]+poly[2][1])/2,ax:a[0],ay:a[1],poly};}
const bbox=P=>{const xs=P.map(p=>p[0]),ys=P.map(p=>p[1]);return[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];};
function pixToTile(W,px,py){const r=py/HY,q=px/TILE-r/2;let rq=Math.round(q),rr=Math.round(r);const rs=Math.round(-q-r),dq=Math.abs(rq-q),dr=Math.abs(rr-r),ds=Math.abs(rs+q+r);
  if(dq>dr&&dq>ds)rq=-rr-rs;else if(dr>ds)rr=-rq-rs;return W.tiles[rq+","+rr];}
function geometry(W,segs,stops,rail){
  const wAt=(t,e,x,u)=>rail?{hl:20,hr:20}:widthAt(t,e,x,u),lim=t=>rail?60:limit(t);
  const S=[];let s=0,m=0;
  const push=(x,y,tx,ty,hl,hr,t,v,isl,bR,bL,vel,drei)=>{if(S.length){const p=S[S.length-1];m+=Math.hypot(x-p.x,y-p.y);}S.push({x,y,tx,ty,s,m,hl,hr,t,v,isl:!!isl,bR:bR||0,bL:bL||0,vel:!!vel,drei:drei||0});};
  const first=segs[0],d0=first.exit,c0=edgeMid(first.tile,d0),[dx,dy]=UV[d0];
  const w0=wAt(first.tile,null,d0,1);
  const NB=Math.round(15/STEP);
  for(let k=-NB;k<0;k++){s=k*STEP;const back=-s*30;push(c0[0]-dx*back,c0[1]-dy*back,dx,dy,w0.hl,w0.hr,first.tile,lim(first.tile));}
  S.forEach(p=>p.m=p.s*30);m=S[S.length-1].m;
  const marks=[];let goalS=0,edgeS=null;
  segs.slice(1).forEach((seg,i)=>{
    const t=seg.tile,e=seg.entry,x=seg.exit||OPP[e],straight=OPP[e]===x,startS=Math.round(s);
    if(!rail&&t.kreisel&&seg.exit&&seg.exit!==e){/* Kreisel: hinein bis zum Ring, gegen den Uhrzeigersinn herum, hinaus */
      const c=center(t),Ein=edgeMid(t,e),Aus=edgeMid(t,x),pe=[c[0]+UV[e][0]*RING_R,c[1]+UV[e][1]*RING_R],a0=ANG[e]*Math.PI/180;
      let dA=((ANG[e]-ANG[x])%360+360)%360;if(!dA)dA=360;dA*=Math.PI/180;
      const L1=TILE/2-RING_R,L2=RING_R*dA,tot=2*L1+L2,n2=Math.max(1,Math.round(tot/30)),K=Math.round(n2/STEP),hwR=STREETS.kreisel.w/2;
      if(seg.mark)marks.push({name:seg.mark.name,line:seg.mark.line,kind:seg.mark.kind,s0:startS,tile:t,entry:e,exit:seg.exit});
      seg.s0=startS;seg.n=n2;
      for(let k=1;k<=K;k++){const u=k/K,d=u*tot;s=startS+u*n2;let px,py,tx,ty,hw;
        if(d<L1){px=Ein[0]-UV[e][0]*d;py=Ein[1]-UV[e][1]*d;tx=-UV[e][0];ty=-UV[e][1];hw=STREETS[armKind(t,e)].w/2;}
        else if(d<L1+L2){const th=a0-(d-L1)/RING_R;px=c[0]+Math.cos(th)*RING_R;py=c[1]+Math.sin(th)*RING_R;tx=Math.sin(th);ty=-Math.cos(th);hw=hwR;}
        else{const d3=d-L1-L2,ex=c[0]+UV[x][0]*RING_R,ey=c[1]+UV[x][1]*RING_R;px=ex+UV[x][0]*d3;py=ey+UV[x][1]*d3;tx=UV[x][0];ty=UV[x][1];hw=STREETS[armKind(t,x)].w/2;}
        push(px,py,tx,ty,hw,hw,t,20);}
      if(seg.goal||!seg.exit){if(!goalS)goalS=startS+2;}if(seg.off)edgeS=startS+n2;return;}
    const ARC=straight?null:arcOf(t,e,x),n=straight?5:Math.max(1,Math.round(ARC.len/30));
    if(seg.mark)marks.push({name:seg.mark.name,line:seg.mark.line,kind:seg.mark.kind,s0:startS,tile:t,entry:e,exit:seg.exit});
    if(!rail&&seg.exit&&seg.exit===e){/* Sackgasse mit Wendeplatz: hinein, einmal um den Kreisel, wieder hinaus */
      const c=center(t),a=[-UV[e][0],-UV[e][1]],R=WENDE_R,E=edgeMid(t,e),Pi=[c[0]-a[0]*R,c[1]-a[1]*R],L1=Math.hypot(Pi[0]-E[0],Pi[1]-E[1]),L2=2*Math.PI*R,tot=2*L1+L2,n2=Math.max(1,Math.round(tot/30)),th0=Math.atan2(-a[1],-a[0]),hw=STREETS[t.kind].w/2;
      seg.s0=startS;seg.n=n2;seg.uturn=true;const K=Math.round(n2/STEP);
      for(let k=1;k<=K;k++){const u=k/K,d=u*tot;s=startS+u*n2;let px,py,tx,ty;
        if(d<L1){px=E[0]+a[0]*d;py=E[1]+a[1]*d;tx=a[0];ty=a[1];}
        else if(d<L1+L2){const th=th0-(d-L1)/R;px=c[0]+Math.cos(th)*R;py=c[1]+Math.sin(th)*R;tx=Math.sin(th);ty=-Math.cos(th);}
        else{const d3=d-L1-L2;px=Pi[0]-a[0]*d3;py=Pi[1]-a[1]*d3;tx=-a[0];ty=-a[1];}
        push(px,py,tx,ty,hw,hw,t,20);}
      if(seg.goal){if(!goalS)goalS=startS+2;}if(seg.off)edgeS=startS+n2;return;}
    seg.s0=startS;seg.n=n;
    for(let k=1;k<=Math.round(n/STEP);k++){const u=k/Math.round(n/STEP);s=startS+u*n;
      let px,py,tx,ty,sgTurn=0;
      if(straight){const a=edgeMid(t,e),b=edgeMid(t,x);px=a[0]+(b[0]-a[0])*u;py=a[1]+(b[1]-a[1])*u;tx=UV[x][0];ty=UV[x][1];}
      else{const {C,R,a0,da}=ARC,ang=a0+da*u;px=C[0]+Math.cos(ang)*R;py=C[1]+Math.sin(ang)*R;const sg=Math.sign(da);sgTurn=sg;tx=-Math.sin(ang)*sg;ty=Math.cos(ang)*sg;}
      const w=wAt(t,e,x,u);push(px,py,tx,ty,w.hl,w.hr,t,lim(t),w.isl,w.bR,w.bL,w.vel,w.drei);if(!straight&&!rail){const P=S[S.length-1];P.turn=sgTurn;P.cu=u;P.rc=ARC.R;}}
    if(seg.goal||!seg.exit){if(!goalS)goalS=startS+2;}
    if(seg.off)edgeS=startS+n;
  });
  if(rail){const p=S[S.length-1],s1=s;for(let k=1;k<=NB;k++){s=s1+k*STEP;push(p.x+p.tx*k*STEP*30,p.y+p.ty*k*STEP*30,p.tx,p.ty,20,20,p.t,60);}s=s1;}
  if(!rail&&edgeS!=null){const p=S[S.length-1],s1=s;for(let k=1;k<=NB;k++){s=s1+k*STEP;push(p.x+p.tx*k*STEP*30,p.y+p.ty*k*STEP*30,p.tx,p.ty,p.hl,p.hr,p.t,p.v);}s=s1;}
  const stopsOut=marks.filter(k=>k.kind==="halt").map(k=>({name:k.name,line:k.line,s0:k.s0+2,s1:k.s0+3,tile:k.tile}));
  return{S,segs,goalS,edgeS,stops:stopsOut,marks,total:s};}
function limit(t){if(t.kreisel)return STREETS.kreisel.v;const v=Math.min(...t.arms.map(d=>STREETS[armKind(t,d)].v));return(t.arms.length===2&&OPP[t.arms[0]]===t.arms[1])&&!STREETS[t.kind].bridge?v:Math.min(v,30);}
/* halbe Breiten links und rechts der Fahrtrichtung */
function widthAt(t,e,x,u){
  let w=STREETS[armKind(t,x||e)].w;
  if(x){const wx=STREETS[armKind(t,x)].w,we=e?STREETS[armKind(t,e)].w:wx,q=Math.max(0,Math.min(1,(u-.3)/.4));w=we+(wx-we)*(q*q*(3-2*q));}
  let hl=w/2,hr=w/2;
  if(t.bay&&e&&OPP[e]===x){const pos=u*TILE;let f=0;if(pos>=25&&pos<45)f=(pos-25)/20;else if(pos>=45&&pos<=105)f=1;else if(pos>105&&pos<=125)f=1-(pos-105)/20;
    const fwd=e===t.arms[0],right=(t.bay==="R")===fwd;if(right)hr+=30*f;else hl+=30*f;}
  let bR=0,bL=0;
  if(t.bus&&e&&OPP[e]===x){const pos=u*TILE,nb=t.busNb||{};const fa=nb[e]?1:Math.max(0,Math.min(1,(pos-10)/30)),fb=nb[x]?1:Math.max(0,Math.min(1,(TILE-10-pos)/30)),f=Math.min(fa,fb);
    if(x===t.bus){bR=sideW(t)*f;hr+=bR;}else if(OPP[x]===t.bus){bL=sideW(t)*f;hl+=bL;}}
  let isl=false;
  if((t.insel||t.eng)&&e&&OPP[e]===x){const f=obstF(u*TILE);
    if(t.insel){hr=hr+INSEL/2*f;hl=hl*(1-f)-INSEL/2*f;isl=f>0;}
    else{const right=(t.eng==="R")===(e===t.arms[0]);if(right)hr-=ENG*f;else hl-=ENG*f;}}
  /* Autostrasse: in Richtung «zwei» zwei Spuren (rechts und Mitte), in der Gegenrichtung eine */
  const drei=STREETS[armKind(t,x||e)].drei&&x&&!t.kreisel?(zweiOf(t)===x?2:1):0;
  return{hl,hr,isl,bR,bL,vel:!!t.velo,drei};}
/* Richtung mit zwei Spuren: wie angegeben, sonst nach Osten bzw. dem ersten Arm */
function zweiOf(t){if(t.zwei&&t.arms.includes(t.zwei))return t.zwei;return t.arms.includes("O")?"O":t.arms.includes("SO")?"SO":t.arms.includes("NO")?"NO":t.arms[0];}
/* Verkehrsinsel (Mitte) und Einengung (Seite): ein Feld lang, mit Anlauf */
const INSEL=12,ENG=20;
function obstF(pos){if(pos>=35&&pos<55)return(pos-35)/20;if(pos>=55&&pos<=95)return 1;if(pos>95&&pos<=115)return 1-(pos-95)/20;return 0;}

/* ---------- Fahrzeug auf der Route ---------- */
function sample(R,s){const S=R.S,i0=Math.round((s-S[0].s)/STEP);const i=Math.max(0,Math.min(S.length-1,i0));return S[i];}
function sampleByM(R,mm){const S=R.S;let lo=0,hi=S.length-1;if(mm<=S[0].m)return S[0];if(mm>=S[hi].m)return S[hi];
  while(hi-lo>1){const mid=(lo+hi)>>1;if(S[mid].m<mm)lo=mid;else hi=mid;}return S[hi];}
/* Gelenkfahrzeuge: Anteile der Teile an der Länge. Alle anderen sind starr. */
const PARTS={gelenkbus:[.56,.44],tram:[.2,.2,.2,.2,.2],zug:[.25,.25,.25,.25]};
const partsOf=v=>(PARTS[v.key]||[1]).map(f=>f*v.L);
/* Lange starre Teile (ab 80 mm) holen in der Kurve aus: Abstand vom Kurvenmittelpunkt so, dass der Teil möglichst mittig in der Strasse liegt. */
const LONG=80,RC=TILE/2,_cr={};
function curveFit(L,W,hw,RC0){const RC=RC0||TILE/2,k=L+"|"+W+"|"+hw+"|"+RC;if(_cr[k])return _cr[k];
  const Ri=RC-hw,Ro=RC+hw,h=L/2,inn=R=>Math.sqrt(Math.max(0,R*R-h*h))-W/2,out=R=>Math.hypot(h,Math.sqrt(Math.max(0,R*R-h*h))+W/2);
  const bis=(f,a,b)=>{for(let i=0;i<40;i++){const m=(a+b)/2;if(f(m))b=m;else a=m;}return(a+b)/2;};
  const hi=RC+hw+L,Rlo=bis(R=>inn(R)>=Ri+1,h,hi),Rhi=bis(R=>out(R)>Ro-1,h,hi),Rmid=bis(R=>(inn(R)-Ri)-(Ro-out(R))>=0,h,hi);
  return _cr[k]={Rlo,Rhi,R:Rmid,fits:Rlo<=Rhi+.5};}
function curveBlend(p){return p.turn?Math.max(0,Math.min(1,Math.min(p.cu,1-p.cu)/.25)):0;}
function lane(v,p,ov,Lp,cv){const room=p.hl+p.hr;let o;if(p.isl&&ov>0)ov=0;if(p.drei===1&&ov>0)ov=0;if(Lp==null)Lp=partsOf(v)[0];
  const onVelo=p.vel&&v.key==="velo",hrN=onVelo?p.hr:p.hr-(p.bR||0),hlN=p.hl-(p.bL||0);
  if(hrN+hlN>=v.W+1){o=hrN-v.W/2-.5;if(ov>0){const ol=p.drei?(hrN-hlN)/2:v.W/2+.5-hlN;o=o+(ol-o)*ov;}else if(ov<0&&p.bR>0&&!p.vel){const ob=p.hr-v.W/2-.5;o=o+(ob-o)*(-ov);}}else o=(hrN-hlN)/2;
  const b=cv?cv.b:Lp>=LONG?curveBlend(p):0,turn=cv?cv.turn:p.turn,hw=cv?cv.hw:(p.hl+p.hr)/2,rc=cv?cv.rc:(p.rc||RC);
  if(b>0){const cf=curveFit(Lp,v.W,hw,rc),Rn=rc-turn*o,R=cf.fits?Math.max(cf.Rlo,Math.min(cf.Rhi,Rn)):cf.R,oc=-turn*(R-rc);o=o+(oc-o)*b;}
  return{x:p.x-p.ty*o,y:p.y+p.tx*o,ok:room>=v.W-0.01};}
function rect(f,r,W){let ax=f.x-r.x,ay=f.y-r.y;const len=Math.hypot(ax,ay)||1;ax/=len;ay/=len;const nx=-ay,ny=ax,h=W/2;
  return{f,r,ax,ay,cx:(f.x+r.x)/2,cy:(f.y+r.y)/2,ang:Math.atan2(ay,ax),len,poly:[[f.x+nx*h,f.y+ny*h],[f.x-nx*h,f.y-ny*h],[r.x-nx*h,r.y-ny*h],[r.x+nx*h,r.y+ny*h]]};}
function bodyAt(v,s,ov){const R=v.route,F=sample(R,s),Ls=partsOf(v);
  let ok=true,m=F.m;const parts=[];
  for(const Lp of Ls){const A=sampleByM(R,m),Bq=sampleByM(R,m-Lp);let cv=null;
    if(Lp>=LONG&&!v.t.rail){let n=0,best=null;for(let mm=m-Lp;mm<=m;mm+=5){const q=sampleByM(R,mm);if(q.turn){n++;if(!best||Math.abs(q.cu-.5)<Math.abs(best.cu-.5))best=q;}}
      if(best)cv={b:Math.min(1,n*5/40),turn:best.turn,hw:(best.hl+best.hr)/2,rc:best.rc};}
    const f=lane(v,A,ov,Lp,cv),r=lane(v,Bq,ov,Lp,cv);
    if(!f.ok||!r.ok)ok=false;
    if(cv&&cv.b>.5&&!curveFit(Lp,v.W,cv.hw,cv.rc).fits)ok=false;
    const P=rect(f,r,v.W);P.Lp=Lp;parts.push(P);m-=Lp;}
  for(let mm=F.m-v.L+10;mm<F.m;mm+=12){if(!lane(v,sampleByM(R,mm)).ok){ok=false;break;}}
  const P0=parts[0],PL=parts[parts.length-1],mid=parts[Math.floor(parts.length/2)];
  const B={...P0,r:PL.r,ok,tile:F.t,parts,polys:parts.map(q=>q.poly)};
  if(parts.length>1){B.cx=parts.length%2?mid.cx:(P0.cx+PL.cx)/2;B.cy=parts.length%2?mid.cy:(P0.cy+PL.cy)/2;}
  return B;}
function touch(A,B){const PA=A.parts||[A],PB=B.parts||[B];for(const a of PA)for(const b of PB)if(touch1(a,b))return true;return false;}
function touch1(A,B){
  const grow=(P,a)=>{const g=GAP/2,cx=a.cx,cy=a.cy;return P.map(([x,y])=>{const dx=x-cx,dy=y-cy,ax=a.ax,ay=a.ay;const along=dx*ax+dy*ay,across=dx*-ay+dy*ax;
    const a2=along+Math.sign(along)*g,c2=across+Math.sign(across)*g;return[cx+a2*ax-c2*ay,cy+a2*ay+c2*ax];});};
  const P=grow(A.poly,A),Q=grow(B.poly,B);
  for(const poly of[P,Q])for(let i=0;i<4;i++){const [x1,y1]=poly[i],[x2,y2]=poly[(i+1)%4],nx=y2-y1,ny=x1-x2;
    let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;P.forEach(([x,y])=>{const d=x*nx+y*ny;a0=Math.min(a0,d);a1=Math.max(a1,d);});
    Q.forEach(([x,y])=>{const d=x*nx+y*ny;b0=Math.min(b0,d);b1=Math.max(b1,d);});if(a1<=b0||b1<=a0)return false;}
  return true;}

/* ---------- Runden ---------- */
function newStates(W){return W.vehicles.map(v=>({s:v.s0||0,arrived:false,gone:false,stopIdx:0,ln:0,...(v.lotStart||v.ab>W.start?{lot:true}:{}),...(v.ab>W.start?{noch:v.ab-W.start}:{})}));}
function allowed(W,v,st,warned){
  if(st.gone||(st.arrived&&v.offS==null))return{min:0,max:0,list:[0],why:null};
  if(st.noch>0)return{min:0,max:0,list:[0],why:"ab",back:0};
  /* Es gilt die langsamste Strasse, auf die die Front in dieser Runde kommt. */
  let max=v.t.max,why=null;
  for(let k=v.t.max;k>=1;k--){let ok=true;for(let j=1;j<=k;j++){const p=sample(v.route,st.s+j-.02);if(p.v<k*10){ok=false;break;}}
    if(ok){max=k;break;}if(k===1)max=0;}
  const here=Math.floor(sample(v.route,st.s+.02).v/10);if(max<Math.min(v.t.max,here))why="langsamer";
  const stop=v.stops[st.stopIdx];if(stop)max=Math.min(max,Math.max(0,Math.floor(stop.s1-st.s+1e-6)));
  let list=[];for(let s=0;s<=max;s++)list.push(s);
  if(v.t.fixed){const f=Math.min(v.t.fixed,max);list=f>0?[0,f]:[0];}
  if(v.t.rev&&!st.arrived&&st.s>=v.t.fixed-1e-6)list.unshift(-v.t.fixed);
  let back=0;
  if(v.t.rv&&!v.t.fixed){const F=sample(v.route,st.s);for(let k=v.t.rv;k>=1;k--){if(st.s-k<-4)continue;let ok=true;for(let j=1;j<=k;j++){if(sampleByM(v.route,F.m-v.L-j*30+1).v<k*10){ok=false;break;}}if(ok){back=k;break;}}
    for(let k=1;k<=back;k++)list.unshift(-k);}
  if(st.lot)return{min:0,max,list:list.filter(x=>x>=0),why,back:0};
  return{min:back?-back:0,max,list,why,back};}
function ticksOf(states,sp,W,r){let T=W&&W._npcT||0;states.forEach((s,i)=>{if(!s.gone)T=Math.max(T,Math.abs(sp[i]));});if(W&&r!=null)T=Math.max(T,trainTicks(W,r));return Math.max(T,1);}
function posAt(W,states,sp,t,r){const T=ticksOf(states,sp,W,r);return states.map((s,i)=>s.gone?s.s:s.s+Math.sign(sp[i])*Math.min(Math.abs(sp[i]),t*T));}
/* Sperrungen, die in Runde r (Uhr start+r bis start+r+1) gelten */
function clearedMask(states){let m=0;(states||[]).forEach(s=>{m|=(s.clr||0);});return m;}
function activeBlocks(W,r,states){const c=W.start+r,m=clearedMask(states);return(W.blocks||[]).filter(b=>b.zone&&b.from<=c&&(b.to==null||c<b.to)&&!(m&(1<<b.id))).concat(dynBlocks(W,c),W.fussSperren||[]);}
/* Hindernisse im Takt: Fussgänger auf dem Zebrastreifen, Felsbrocken, Schiff (Klappbrücke offen, wenn es 1 Kachel davor, darunter oder danach ist) */
function dynZone(W,x,y,ns,half,kind,len=16){const t=tileAt(W,x,y),h=STREETS[kind].w/2;return rectZone(t,-len,len,half==="R"?0:-h,half==="L"?0:h);}
function dynState(W,c){const out=[];(W.dyn||[]).forEach((d,k)=>{
  if(d.art==="fuss"){if(c<d.t0)return;const n=d.n,C=2*(n+d.p),ph=(c-d.t0)%C,there=ph<n+d.p,q=there?ph:ph-(n+d.p);if(q>=n)return;const idx=there?q:n-1-q,mid=(n-1)/2,f=(idx+.5)/n;
    const half=d.isl?(idx<mid-.01?d.from:idx>mid+.01?d.to:null):"";out.push({k,art:"fuss",x:d.x,y:d.y,ns:d.ns,from:d.from,f,block:half==null?null:half});}
  else if(d.art==="fels"){if(c<d.t0)return;const ph=(c-d.t0)%d.every;if(ph>3)return;out.push({k,art:"fels",x:d.x,y:d.y,ns:d.ns,from:d.from,f:[-.25,.25,.75,1.25][ph],block:ph===1?d.from:ph===2?d.to:null});}
  else{if(c<d.t0)return;const P=d.path,n=P.length,pz=d.p||5,per=2*(n+pz),ph=(c-d.t0)%per,fw=ph<n+pz,q=fw?ph:ph-(n+pz);if(q>=n)return;const idx=fw?q:n-1-q;
    out.push({k,art:"schiff",x:P[idx][0],y:P[idx][1],idx,path:P,dir:fw?1:-1});
    P.forEach((q,j)=>{const t=tileAt(W,q[0],q[1]);if(t&&t.type==="strasse"&&t.kind==="brücke"&&Math.abs(j-idx)<=1)out.push({k,art:"brücke",x:q[0],y:q[1],ns:false,block:"",kind:t.kind});});}});return out;}
function dynBlocks(W,c){return dynState(W,c).filter(o=>o.block!=null&&o.art!=="schiff").map(o=>{const t=tileAt(W,o.x,o.y);return{art:o.art,dyn:1,x:o.x,y:o.y,zone:dynZone(W,o.x,o.y,o.ns,o.block,t.kind,o.art==="brücke"?TILE/2:o.art==="fels"?20:16)};});}
function dynSoon(W,c,w){const now=new Set(dynBlocks(W,c).map(b=>b.art+b.x+","+b.y)),res=[];for(let m=1;m<=w;m++)dynBlocks(W,c+m).forEach(b=>{const key=b.art+b.x+","+b.y;if(now.has(key)||res.some(r=>r.key===key))return;res.push({key,art:b.art,at:c+m,x:b.x,y:b.y,zone:b.zone});});return res;}
/* Blaulicht räumt: stand das passende Fahrzeug diese Runde still und höchstens ein Feld neben der Sperrung? */
function clearsBlock(W,v,body,b){if(!b.need||v.key!==b.need)return false;const [bx0,by0,bx1,by1]=bbox(b.zone.poly),x0=bx0-36,y0=by0-36,x1=bx1+36,y1=by1+36;
  const Z={cx:(x0+x1)/2,cy:(y0+y1)/2,ax:1,ay:0,poly:[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]};return touch(body,Z);}
/* Blaulicht-Bereich: Sperrung plus ein Feld (30 mm) rundherum. Wie viele Felder entlang der eigenen Route bis dorthin? */
function blauZone(b){const [x0,y0,x1,y1]=bbox(b.zone.poly);return{x0:x0-36,y0:y0-36,x1:x1+36,y1:y1+36};}
function blauFelder(W,v,st,b){const ln=st.ln||0;if(clearsBlock(W,v,bodyAt(v,st.s,ln),b))return 0;
  for(let k=1;k<=40;k++){if(st.s+k<=v.route.total+2&&clearsBlock(W,v,bodyAt(v,st.s+k,ln),b))return k;if(st.s-k>=-4&&clearsBlock(W,v,bodyAt(v,st.s-k,ln),b))return -k;}return null;}
/* Spur: 0 rechts, 1 links (überholen), -1 Busspur. Nur wer fährt, wechselt. Der Wechsel dauert einen Schritt;
   wann er beginnt (lt, in Schritten), sucht simulate selbst: am Anfang, am Ende oder dazwischen, so dass niemand zusammenstösst. */
function laneTarget(states,sp,lp,i,W){const st=states[i],from=st.ln||0;let t=lp&&sp[i]>0&&lp[i]!=null?lp[i]:from;if(t<0&&W&&!W.vehicles[i].t.bus)t=0;return t;}
const easeL=u=>u*u*(3-2*u);
function lanesAt(W,states,sp,t,r,lp,lt){const T=ticksOf(states,sp,W,r);return states.map((st,i)=>{const a=st.ln||0,b=laneTarget(states,sp,lp,i,W);if(a===b)return a;
  const u=Math.max(0,Math.min(1,t*T-(lt&&lt[i]!=null?lt[i]:0)));return a+(b-a)*easeL(u);});}
function laneChoices(states,sp,lp,W){return states.map((st,i)=>{if(st.gone||(st.ln||0)===laneTarget(states,sp,lp,i,W))return null;const n=Math.abs(sp[i]),c=[];for(let s=0;s<=n-1+1e-9;s+=.5)c.push(s);return c.length?c:[0];});}
function laneCombos(ch){const idx=[];ch.forEach((c,i)=>{if(c)idx.push(i);});if(!idx.length)return null;
  let per=idx.map(i=>ch[i]);const n=per.reduce((a,c)=>a*c.length,1);
  if(n>96)per=per.map(c=>c.length>3?[c[0],c[Math.floor(c.length/2)],c[c.length-1]]:c);
  let out=[ch.map(()=>null)];idx.forEach((i,k)=>{out=out.flatMap(o=>per[k].map(s=>{const q=o.slice();q[i]=s;return q;}));});return out;}
function simulate(W,states,sp,N=8,r=0,lp=null,npc=null,lt=null){
  if(lt||!lp)return simulate1(W,states,sp,N,r,lp,npc,lt);
  const C=laneCombos(laneChoices(states,sp,lp,W));if(!C)return simulate1(W,states,sp,N,r,lp,npc,null);
  let best=null;for(const c of C){const res=simulate1(W,states,sp,N,r,lp,npc,c);if(!res.fail)return res;if(!best||res.t>best.t+1e-9)best=res;}
  return best;}
function simulate1(W,states,sp,N,r,lp,npc,lt){
  const V=W.vehicles,act=states.map((s,i)=>!s.gone&&!(s.lot&&!sp[i])),T=ticksOf(states,sp,W,r),steps=T*N,s1=posAt(W,states,sp,1,r),TR=W.trains||[],BL=activeBlocks(W,r,states);
  const S0=posAt(W,states,sp,0,r),O0=lanesAt(W,states,sp,0,r,lp,lt),EX=BL.map(b=>b.dyn&&b.art!=="brücke"?V.map((v,i)=>act[i]&&touch(bodyAt(v,S0[i],O0[i]),b.zone)):null);
  const TV=npc?W.traffic:[],nact=npc?npc.N.map(npcActive):[];
  for(let k=0;k<=steps;k++){const t=k/steps,ss=posAt(W,states,sp,t,r),ov=lanesAt(W,states,sp,t,r,lp,lt),B=V.map((v,i)=>act[i]?bodyAt(v,ss[i],ov[i]):null);
    if(TV.length){const ns=npcPos(npc.N,npc.sp,t,T);for(let j=0;j<TV.length;j++){if(!nact[j])continue;const BN=bodyAt(TV[j],ns[j]);
      for(let i=0;i<V.length;i++)if(act[i]&&touch(BN,B[i]))return{fail:{type:"verkehr",ids:[i],npc:j,tick:Math.max(1,Math.ceil(t*T-1e-9))},t:k?(k-1)/steps:0,s1,lt};}}
    if(TR.length){const ts=trainsAt(W,r,t,T),tick=Math.max(1,Math.ceil(t*T-1e-9)),back=k?(k-1)/steps:0;
      for(let j=0;j<TR.length;j++){const tr=TR[j];if(!trainOn(tr,ts[j],ts[j]))continue;const BT=bodyAt(tr,ts[j]);
        for(let i=0;i<V.length;i++)if(act[i]&&touch(BT,B[i]))return{fail:{type:"train",ids:[i],train:j,tick},t:back,s1,lt};
        for(const c of tr.cross)if(crossClosed(tr,c,ts[j]))for(let i=0;i<V.length;i++)if(act[i]&&touch(B[i],c.zone))return{fail:{type:"barrier",ids:[i],train:j,tile:c.tile,tick},t:back,s1,lt};}}
    if(BL.length)for(let bi=0;bi<BL.length;bi++){const b=BL[bi];for(let i=0;i<V.length;i++)if(act[i]&&!(EX[bi]&&EX[bi][i])&&touch(B[i],b.zone))return{fail:{type:"block",ids:[i],block:b,tick:Math.max(1,Math.ceil(t*T-1e-9))},t:k?(k-1)/steps:0,s1,lt};}
    for(let i=0;i<V.length;i++)if(act[i]&&!B[i].ok)return{fail:{type:"road",ids:[i],tick:Math.ceil(t*T)},t:k?(k-1)/steps:0,s1,lt};
    for(let i=0;i<V.length;i++)for(let j=i+1;j<V.length;j++)
      if(act[i]&&act[j]&&touch(B[i],B[j]))return{fail:{type:"touch",ids:[i,j],tick:Math.ceil(t*T),where:B[i].tile,s:[ss[i],ss[j]]},t:k?(k-1)/steps:0,s1,lt};}
  /* Klappbrücke: Wer am Ende der Runde noch darauf steht, wenn sie in der nächsten Minute aufgeht, fällt ins Wasser. */
  const nb=dynBlocks(W,W.start+r+1).filter(b=>b.art==="brücke");
  if(nb.length){const se=posAt(W,states,sp,1,r),oe=lanesAt(W,states,sp,1,r,lp,lt);
    for(const b of nb)for(let i=0;i<V.length;i++)if(act[i]&&!states[i].arrived&&touch(bodyAt(V[i],se[i],oe[i]),b.zone))return{fail:{type:"brücke",ids:[i],block:b,tick:T},t:Math.max(0,(steps-1)/steps),s1,lt};}
  return{fail:null,t:1,s1,lt};}
function applyMove(W,states,sp,s1,lp,r){const BL=(W.blocks||[]).filter(b=>b.need&&b.zone),mask=clearedMask(states);
  return states.map((st,i)=>{const v=W.vehicles[i];if(st.gone)return{...st};let n;
  if(st.noch>0)return{...st,noch:st.noch-1};
  if(st.arrived){n={...st,s:s1[i],ln:laneTarget(states,sp,lp,i,W)};if(v.offS!=null&&n.s>=v.offS-1e-6)n.gone=true;}
  else{n={...st,s:s1[i],ln:laneTarget(states,sp,lp,i,W)};if(n.lot&&sp[i]>0)delete n.lot;
    const stop=v.stops[st.stopIdx];if(stop&&sp[i]===0&&st.s>=stop.s0-1e-6&&st.s<=stop.s1+1e-6)n.stopIdx++;
    if(n.s>=v.goal-1e-6&&n.stopIdx>=v.stops.length){n.arrived=true;if((v.offS!=null&&n.s>=v.offS-1e-6)||v.park)n.gone=true;}}
  if(sp[i]===0&&v.t.blau&&!n.gone)for(const b of BL){if(mask&(1<<b.id))continue;if(r!=null&&b.from>W.start+r)continue;if(clearsBlock(W,v,bodyAt(v,n.s,n.ln||0),b))n.clr=(n.clr||0)|(1<<b.id);}
  return n;});}
/* Wer hätte an dieser Kreuzung warten müssen? */
function segIn(v,tile){return v.route.segs.find(sg=>sg.tile===tile&&sg.entry);}
function rightOfWay(W,a,b,tile){
  const A=W.vehicles[a],B=W.vehicles[b];if(!tile||tile.arms.length<3)return null;
  const sa=segIn(A,tile),sb=segIn(B,tile);if(!sa||!sb)return null;
  if(tile.regel==="frei")return{text:"Diese Kreuzung hat keine feste Regel. Hier müsst ihr euch absprechen.",open:true};
  const ea=sa.entry,eb=sb.entry,sgA=tile.signs[ea],sgB=tile.signs[eb];
  const wait=(w,o,why)=>({waiter:w,other:o,text:`${W.vehicles[w].person} hätte warten müssen: ${why}`});
  if(sgA&&!sgB)return wait(a,b,sgA==="stop"?"Stopp-Tafel.":"Kein Vortritt.");
  if(sgB&&!sgA)return wait(b,a,sgB==="stop"?"Stopp-Tafel.":"Kein Vortritt.");
  const da=moveDir(ea),db=moveDir(eb);
  if(tile.kreisel){const ia=A.route.segs.indexOf(sa),ib=B.route.segs.indexOf(sb);return{text:"Im Kreisel hat Vortritt, wer schon drin ist.",open:true};}
  if(isRight(da,eb))return wait(a,b,`${B.person} kam von rechts (Rechtsvortritt).`);
  if(isRight(db,ea))return wait(b,a,`${A.person} kam von rechts (Rechtsvortritt).`);
  if(OPP[ea]===eb){const la=isLeft(da,sa.exit),lb=isLeft(db,sb.exit);
    if(la&&!lb)return wait(a,b,"Wer links abbiegt, lässt den Gegenverkehr zuerst.");
    if(lb&&!la)return wait(b,a,"Wer links abbiegt, lässt den Gegenverkehr zuerst.");}
  return null;}
/* kleinster Rest an Runden, wenn die Person allein und immer so schnell wie möglich fährt */
function lowerBound(v,st){if(st.arrived)return 0;if(v.vmax==null){let m=0;v.route.S.forEach(p=>{m=Math.max(m,Math.floor(p.v/10));});v.vmax=Math.max(1,Math.min(v.t.max,m));}
  return Math.max(1,Math.ceil((v.goal-st.s-1e-6)/v.vmax)+(v.stops.length-st.stopIdx));}
/* Breitensuche über Runden. budget = höchstens so viele Probefahrten, sonst null */
function solve(W,maxR=40,budget=4e4,ovIdx,opt){let fr=[newStates(W)],seen=new Set(),calls=0;const TR=W.trains&&W.trains.length;const OV=ovIdx||[],REV=(opt&&opt.rev)||[],BUS=(opt&&opt.bus)||[];
  const dl=W.vehicles.filter(v=>v.deadline!=null).map(v=>v.deadline-W.start);if(dl.length&&W.vehicles.every(v=>v.deadline!=null))maxR=Math.min(maxR,Math.max(...dl));
  for(let r=1;r<=maxR;r++){const nx=[];
    for(const st of fr){const opts=W.vehicles.map((v,i)=>{let al=allowed(W,v,st[i],true).list;if(!REV.includes(i))al=al.filter(s=>s>=0||v.t.fixed);const l=(st[i].arrived&&al.length>1?[al[al.length-1],0]:al.slice().reverse()).map(s=>[s,st[i].ln||0]);
        let out=OV.includes(i)?l.concat(l.filter(o=>o[0]>0).map(o=>[o[0],(st[i].ln||0)===1?0:1])):l;
        if(BUS.includes(i))out=out.concat(l.filter(o=>o[0]>0).map(o=>[o[0],(st[i].ln||0)===-1?0:-1]));return out;});
      const combos=opts.reduce((a,l)=>a.flatMap(c=>l.map(s=>c.concat([s]))),[[]]);
      for(const cmb of combos){if(++calls>budget||(opt&&opt.until&&!(calls&63)&&performance.now()>opt.until))return undefined;/* abgebrochen: unbekannt */const sp=cmb.map(c=>c[0]),lp=cmb.map(c=>c[1]);const r0=simulate(W,st,sp,3,r-1,lp);if(r0.fail)continue;const n=applyMove(W,st,sp,r0.s1,lp,r-1);
        if(W.vehicles.some((v,i)=>!n[i].arrived&&v.deadline!=null&&W.start+r+lowerBound(v,n[i])>v.deadline))continue;
        if(n.every(s=>s.arrived))return r;
        const k=(TR||(W.blocks&&W.blocks.length)||(W.dyn&&W.dyn.length)?r+"|":"")+n.map(s=>s.s.toFixed(2)+"/"+s.stopIdx+"/"+(s.arrived?1:0)+(s.gone?"g":s.lot?"p":"")+"/"+(s.ln||0)+"/"+(s.clr||0)).join(";");if(seen.has(k))continue;seen.add(k);nx.push(n);}}
    fr=nx;if(!fr.length)return null;}return null;}
/* ===== Kreisel-Regel (nur Wabenwelt) =====
   A: In den Kreisel darf nur, wer bis zur eigenen Ausfahrt freie Bahn hat und von links niemanden hat.
   B: Lange Fahrzeuge (ab 100 mm) fahren nur in den leeren Kreisel; solange eines drin ist, fährt niemand hinein. */
const LANG_KREISEL=100;
function sectorOf(t,px,py){const c=center(t),dx=px-c[0],dy=py-c[1],r=Math.hypot(dx,dy);if(r>RING_R+STREETS.kreisel.w/2-2||r<RING_R-STREETS.kreisel.w/2-14)return null;
  const a=Math.atan2(dy,dx)*180/Math.PI;let best=null,bd=1e9;for(const d of EDGES){const q=Math.abs(((a-ANG[d])%360+540)%360-180);if(q<bd){bd=q;best=d;}}return best;}
function ringSectors(v,s,t){const R=v.route,F=sample(R,s),out=new Set();for(let mm=F.m;mm>=F.m-v.L;mm-=8){const p=sampleByM(R,mm);if(p.t!==t)continue;const d=sectorOf(t,p.x,p.y);if(d)out.add(d);}return out;}
function kreiselRegel(W,states,sp,N){const V=W.vehicles,TV=W.traffic||[],ent=[];
  const others=(t,skip)=>{const occ=[];V.forEach((v,j)=>{if(j===skip||states[j].gone||states[j].lot)return;const S=ringSectors(v,states[j].s,t);if(S.size)occ.push({S,L:v.L});});
    if(N)TV.forEach((v,j)=>{if(!npcActive(N[j]))return;const S=ringSectors(v,N[j].s,t);if(S.size)occ.push({S,L:v.L});});return occ;};
  const bodies=V.map((v,j)=>states[j].gone||states[j].lot?null:bodyAt(v,states[j].s,states[j].ln||0)).concat(N?TV.map((v,j)=>npcActive(N[j])?bodyAt(v,N[j].s):null):[]);
  V.forEach((v,i)=>{const st=states[i];if(st.gone||!(sp[i]>0))return;const segs=v.route.segs;
    for(let k=0;k<segs.length;k++){const sg=segs[k];if(!sg.tile.kreisel||sg.s0==null||!sg.exit||sg.exit===sg.entry)continue;const sIn=sg.s0-.05;   /* Wartelinie an der Wabenkante */
      if(!(st.s<=sIn+1e-6&&st.s+sp[i]>sIn+1e-6))continue;
      /* Kreisel, die direkt aufeinander folgen, zählen wie einer */
      const chain=[sg];for(let q=k+1;q<segs.length&&segs[q].tile.kreisel&&segs[q].s0!=null&&segs[q].exit&&segs[q].exit!==segs[q].entry;q++)chain.push(segs[q]);
      const needs=new Map();let why=null;
      for(const c of chain){const path=[c.entry];let d=c.entry;while(d!==c.exit){d=EDGES[(EDGES.indexOf(d)+1)%6];path.push(d);}
        const need=new Set(path.concat([EDGES[(EDGES.indexOf(c.entry)+5)%6]]));needs.set(c.tile,need);const occ=others(c.tile,i);
        if(occ.some(o=>[...o.S].some(q=>need.has(q)))){why="keine freie Bahn bis zur Ausfahrt";break;}
        if(W.regelB!==false&&v.L>=LANG_KREISEL&&occ.length){why="langes Fahrzeug nur in den leeren Kreisel";break;}
        if(W.regelB!==false&&occ.some(o=>o.L>=LANG_KREISEL)){why="ein langes Fahrzeug ist drin";break;}}
      if(!why){const last=chain[chain.length-1],sEnd=Math.min(v.route.total,last.s0+last.n+v.L/30+.3),B=bodyAt(v,sEnd,0);
        if(bodies.some((b2,j)=>b2&&j!==i&&touch(B,b2)))why="kein Platz hinter der Ausfahrt";}
      ent.push(why?{i,tile:sg.tile,why}:{i,tile:sg.tile,needs,ok:true,L:v.L});break;}});
  const bad=ent.filter(e=>!e.ok),ok=ent.filter(e=>e.ok);
  for(let a=0;a<ok.length;a++)for(let b=0;b<a;b++){let clash=false;for(const [t,n] of ok[a].needs){const m=ok[b].needs.get(t);if(m&&([...n].some(q=>m.has(q))||(W.regelB!==false&&(ok[a].L>=LANG_KREISEL||ok[b].L>=LANG_KREISEL))))clash=true;}
    if(clash){bad.push({...ok[a],ok:false,why:"zwei fahren gleichzeitig hinein"});break;}}
  return bad;}
/* ===== V4: Verkehr – Fahrzeuge, die selbst fahren =====
   Regeln (immer gleich, damit man sie vorausplanen kann):
   1. Fährt so schnell, wie die Strasse erlaubt.
   2. Hält ein halbes Feld Abstand und fährt in nichts hinein. Dabei rechnet der Verkehr so, als ob ihr stehen bleibt.
   3. Hält bei Stopp eine Runde an der Linie.
   4. Lässt Vortritt: Rechtsvortritt, Tafeln, und wer schon auf der Kreuzung ist.
   Die Absicht für die nächste Runde wird vorher grau angezeigt. */
const NPC_OK=["velo","töff","auto","lastwagen","bus","pizza","neunplätzer","kleinbus"];
function buildTraffic(W){
  W.traffic=[];
  const inMap=(x,y)=>!!pixToTile(W,x,y);
  (W.trafficRaw||[]).forEach(r=>{
    const pts=r.pts.map(p=>typeof p==="string"?W.places[p]:{name:p[0]+","+p[1],x:p[0],y:p[1]});
    if(pts.some(p=>!p)){W.errors.push(`Verkehr (Zeile ${r.line+1}): Ort „${r.pts.find(p=>typeof p==="string"&&!W.places[p])}“ fehlt.`);return;}
    const t=VT[r.key],proto={t,key:r.key,W:t.W,L:t.L};
    const R=buildRoute(W,pts,proto);if(R.error){W.errors.push(`Verkehr (Zeile ${r.line+1}): ${R.error}`);return;}
    const q=sample(R,-5.6),s0=inMap(q.x,q.y)?0:-5;
    /* Der Verkehr wählt ab und zu einen anderen Weg (fest ausgewürfelt, damit alle Geräte das Gleiche sehen) */
    let alts=[];if(W.npcWege!==false&&pts.length===2){try{alts=npcTurns(W,R,proto,pts);}catch(e){alts=[];}}
    let k=0;
    for(let c=r.from;c<=r.until&&W.traffic.length<40;c+=r.every||1e9){const hsh=((c*7919+r.line*104729+k*31)%97)/97,R2=alts.length&&hsh<.4?alts[k%alts.length].route:R;k++;
      W.traffic.push({...proto,npc:true,label:t.n,person:"Verkehr",pi:-1,line:null,id:W.traffic.length,from:c,route:R2,s0,stops:[],
        goal:R2.goalS,offS:R2.edgeS!=null?R2.edgeS+t.L/30+.5:null,dir:pts[0].name+" → "+pts[pts.length-1].name});
      if(!r.every)break;}});
  W.traffic.sort((a,b)=>a.from-b.from);W.traffic.forEach((v,i)=>v.id=i);}
function newNpc(W){return(W.traffic||[]).map(v=>({s:v.s0,on:false,gone:false,stopAt:null,wait:0}));}
const npcActive=st=>st.on&&!st.gone;
function playerBodies(W,S){return W.vehicles.map((v,i)=>S[i].gone||S[i].lot?null:bodyAt(v,S[i].s,S[i].ln||0));}
/* Wer neu dran ist, kommt auf die Strasse, sobald am Rand Platz ist. c = Uhrzeit */
function npcSpawn(W,S,N,c){const TV=W.traffic||[];if(!TV.length)return N;N=N.map(s=>({...s}));const PB=playerBodies(W,S);
  TV.forEach((v,i)=>{const st=N[i];if(st.on||st.gone||v.from>c)return;
    if(W.maxGrau&&N.filter(npcActive).length>=W.maxGrau){if(v.from<c-1)st.gone=true;return;} /* wie in welt.js: Lücken im Verkehr */
    const B=bodyAt(v,st.s);
    if(PB.some(b=>b&&touch(b,B)))return;
    if(TV.some((w,j)=>j!==i&&npcActive(N[j])&&touch(bodyAt(w,N[j].s),B)))return;st.on=true;});
  return N;}
/* Muss das Verkehrsfahrzeug vor der nächsten Kreuzung warten? */
function npcYield(W,S,N,i){const v=W.traffic[i],st=N[i];
  for(const seg of v.route.segs){if(!seg.entry||seg.s0==null)continue;if(seg.s0<st.s-.01)continue;if(seg.s0-st.s>7)break;
    const tile=seg.tile;if(tile.arms.length<3&&!tile.rail)continue;
    const cap=Math.max(0,Math.floor(seg.s0-st.s+1e-6)),key=tile.x+","+tile.y,sign=tile.signs?tile.signs[seg.entry]:null;
    /* Verkehrsdienst: hält den grauen Verkehr aus einer Richtung an */

    if(tile.rail){/* Bahnübergang: nicht anhalten, die Schranke prüft die Probefahrt */continue;}
    if(sign==="stop"&&st.stopAt!==key)return{cap,why:"Stopp"};
    const md=moveDir(seg.entry);
    const check=(o,os,isNpc,j)=>{if(!os||os.gone)return null;if(isNpc&&!npcActive(os))return null;
      const sg=o.route.segs.find(g=>g.tile===tile&&g.entry);if(!sg||sg.entry===seg.entry)return null;
      const s=os.s;if(s<sg.s0-3||s>sg.s0+sg.n+o.L/30)return null;
      const inside=s>sg.s0+.05;
      if(!isNpc&&os.arrived&&o.offS==null&&!inside)return null;
      if(inside)return"frei";
      if(isNpc&&st.wait>=3)return null;
      const osg=tile.signs?tile.signs[sg.entry]:null;
      if(tile.kreisel)return null;   /* Kreisel: Vortritt hat nur, wer schon drin ist (oben: «frei») */
      if(tile.regel==="frei")return isNpc?(isRight(md,sg.entry)?"Vortritt":null):"Vortritt";
      if(sign&&!osg)return"Vortritt";
      if(!sign&&osg)return null;
      return isRight(md,sg.entry)?"Vortritt":null;};
    for(let p=0;p<W.vehicles.length;p++){const r=check(W.vehicles[p],S[p],false);if(r)return{cap,why:r==="frei"?"Kreuzung besetzt":"Vortritt",who:W.vehicles[p].person};}
    for(let j=0;j<W.traffic.length;j++){if(j===i)continue;const r=check(W.traffic[j],N[j],true,j);if(r)return{cap,why:r==="frei"?"Kreuzung besetzt":"Vortritt",who:"Verkehr"};}
    return null;}
  return null;}
function npcRoadMax(v,s){let max=0;for(let k=v.t.max;k>=1;k--){let ok=true;for(let j=1;j<=k;j++){if(sample(v.route,s+j-.02).v<k*10){ok=false;break;}}if(ok){max=k;break;}}return max;}
const aufZebra=(W,B)=>(W.zebraZonen||[]).some(z=>touch(B,z));
/* Plan des Verkehrs für Runde r: so, als ob alle Spielenden stehen bleiben. */
function npcPlan(W,S,N,r){const TV=W.traffic||[],sp=TV.map(()=>0),why=TV.map(()=>"");if(!TV.length)return{sp,why,T:0};
  const PB=playerBodies(W,S),TR=W.trains||[],BL=activeBlocks(W,r,S),trT=trainTicks(W,r),decided=TV.map(()=>false);
  const statB=TV.map((v,j)=>npcActive(N[j])?bodyAt(v,N[j].s):null);
  const posJ=(j,tau)=>N[j].s+(decided[j]?Math.min(sp[j],tau):0);
  const hitAny=(B,i,tau)=>{
    for(const pb of PB)if(pb&&touch(B,pb))return"Abstand";
    for(let j=0;j<TV.length;j++){if(j===i||!statB[j])continue;const Bj=decided[j]&&sp[j]>0?bodyAt(TV[j],posJ(j,tau)):statB[j];if(touch(B,Bj))return"Abstand";}
    if(TR.length){const ts=trainsAt(W,r,tau,1);for(let k=0;k<TR.length;k++){const tr=TR[k];if(trainOn(tr,ts[k],ts[k])&&touch(bodyAt(tr,ts[k]),B))return"Zug";
      for(const c of tr.cross)if(crossClosed(tr,c,ts[k])&&touch(B,c.zone))return"Schranke";}}
    for(const b of BL)if(touch(B,b.zone)&&!(b.zebra!=null&&statB[i]&&touch(statB[i],b.zone)))return b.art==="baustelle"?"Baustelle":b.art==="fuss"?"Fussgänger":b.art==="zebra"?"Zebrastreifen":b.art==="fels"?"Felsbrocken":b.art==="brücke"?"Klappbrücke offen":"Unfall";
    if(!B.ok)return"zu eng";
    return null;};
  const feasible=(i,k)=>{const v=TV[i],s=N[i].s;let Tm=k;for(let j=0;j<TV.length;j++)if(decided[j])Tm=Math.max(Tm,sp[j]);Tm=Math.max(Tm,trT);
    for(let q=1;q<=Tm*4;q++){const tau=q/4,B=bodyAt(v,s+Math.min(k,tau));const h=hitAny(B,i,tau);if(h)return h;}
    if(k>0){const Bf=bodyAt(v,s+k+.5);for(const pb of PB)if(pb&&touch(Bf,pb))return"Abstand";
      for(let j=0;j<TV.length;j++){if(j===i||!statB[j])continue;if(touch(Bf,bodyAt(TV[j],decided[j]?N[j].s+sp[j]:N[j].s)))return"Abstand";}}
    return null;};
  TV.forEach((v,i)=>{const st=N[i];if(!npcActive(st)){decided[i]=true;return;}
    let max=npcRoadMax(v,st.s);const y=npcYield(W,S,N,i);if(y&&y.cap<max){max=y.cap;why[i]=y.why;}
    let k=max,last=null;for(;k>=1;k--){last=feasible(i,k);if(!last)break;}
    /* «Zu Fuss»: nicht auf einem Zebrastreifen stehen bleiben, wenn es anders geht */
    if(k>0&&aufZebra(W,bodyAt(v,st.s+k))){let q=k-1;while(q>0&&(aufZebra(W,bodyAt(v,st.s+q))||feasible(i,q)))q--;
      if(q>0||!aufZebra(W,bodyAt(v,st.s)))k=q>0||st.wait<1?q:k;if(!k)why[i]=why[i]||"Zebrastreifen";}
    sp[i]=Math.max(0,k);if(sp[i]===0&&!why[i])why[i]=last||"wartet";if(sp[i]>0&&sp[i]<max&&last)why[i]="";
    decided[i]=true;});
  return{sp,why,T:Math.max(0,...sp)};}
function npcApply(W,N,sp){return N.map((st,i)=>{const v=W.traffic[i];if(!npcActive(st))return{...st};const n={...st,s:st.s+sp[i],wait:sp[i]===0?st.wait+1:0};
  if(sp[i]===0)for(const seg of v.route.segs){if(!seg.entry||seg.s0==null||seg.s0<st.s-.01)continue;if(seg.s0-st.s>=1)break;
    if(seg.tile.signs&&seg.tile.signs[seg.entry]==="stop")n.stopAt=seg.tile.x+","+seg.tile.y;break;}
  if(v.offS!=null?n.s>=v.offS-1e-6:n.s>=v.goal-1e-6)n.gone=true;return n;});}
const npcPos=(N,sp,t,T)=>N.map((st,i)=>st.s+Math.min(sp[i]||0,t*T));
/* Breitensuche mit Verkehr: Zustand = Spielende + Verkehr. */
function solveN(W,maxR=40,budget=4e4,opt){const TV=W.traffic||[];if(!TV.length)return solve(W,maxR,budget,opt&&opt.ov,opt);
  let fr=[{S:newStates(W),N:npcSpawn(W,newStates(W),newNpc(W),W.start)}],seen=new Set(),calls=0;const OV=(opt&&opt.ov)||[];
  const dl=W.vehicles.filter(v=>v.deadline!=null).map(v=>v.deadline-W.start);if(dl.length&&W.vehicles.every(v=>v.deadline!=null))maxR=Math.min(maxR,Math.max(...dl));
  for(let r=1;r<=maxR;r++){const nx=[];
    for(const {S:st,N}of fr){const NP=npcPlan(W,st,N,r-1);W._npcT=NP.T;
      const opts=W.vehicles.map((v,i)=>{let al=allowed(W,v,st[i],true).list.filter(s=>s>=0||v.t.fixed||(opt&&opt.rev));const l=(st[i].arrived&&al.length>1?[al[al.length-1],0]:al.slice().reverse()).map(s=>[s,st[i].ln||0]);
        return OV.includes(i)?l.concat(l.filter(o=>o[0]>0).map(o=>[o[0],(st[i].ln||0)===1?0:1])):l;});
      const combos=opts.reduce((a,l)=>a.flatMap(c=>l.map(s=>c.concat([s]))),[[]]);
      for(const cmb of combos){if(++calls>budget){W._npcT=0;return null;}const sp=cmb.map(c=>c[0]),lp=cmb.map(c=>c[1]);W._npcT=NP.T;
        const r0=simulate(W,st,sp,3,r-1,lp,{N,sp:NP.sp});if(r0.fail)continue;const n=applyMove(W,st,sp,r0.s1,lp,r-1);
        if(W.vehicles.some((v,i)=>!n[i].arrived&&v.deadline!=null&&W.start+r+lowerBound(v,n[i])>v.deadline))continue;
        if(n.every(s=>s.arrived)){W._npcT=0;return r;}
        const N2=npcSpawn(W,n,npcApply(W,N,NP.sp),W.start+r);
        const k=r+"|"+n.map(s=>s.s.toFixed(2)+"/"+s.stopIdx+"/"+(s.arrived?1:0)+(s.gone?"g":"")+"/"+(s.ln||0)+"/"+(s.clr||0)).join(";")+"#"+N2.map(s=>s.on?(s.gone?"g":s.s.toFixed(2)+(s.stopAt||"")):"-").join(";");
        if(seen.has(k))continue;seen.add(k);nx.push({S:n,N:N2});}}
    fr=nx;if(!fr.length){W._npcT=0;return null;}}W._npcT=0;return null;}
export {zweiOf,EDGES,ANG,UV,center,edgeMid,arcOf,RING_R,limit,fitsTile,isRight,isLeft,geometry,pixToTile,kreiselRegel,ringSectors,axisOf,rectZone,sampleByM,parseArms,ortKonflikte,routeAlternatives,useRoute,turnAhead,lotRoadW,kachelName,dynState,dynBlocks,dynSoon,trainRun,trainDep,blauZone,blauFelder,routeFrom,moveDir,buildTraffic,newNpc,npcSpawn,npcPlan,npcApply,npcPos,npcActive,solveN,TILE,STREETS,VT,DIR,OPP,parseWorld,bodyAt,touch,newStates,allowed,simulate,applyMove,solve,rightOfWay,sample,lane,edgeKind,armKind,fmtTime,parseTime,ticksOf,posAt,tileAt,widthAt,lanesAt,activeBlocks,obstF,INSEL,ENG,trainS,trainsAt,trainTicks,closedCrossings,railArms,TRAIN_V,partsOf,curveFit,PARTS,clearedMask,clearsBlock,laneTarget,BUSW};
