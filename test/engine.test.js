import * as S from "../src/engine/strasse.js";
import * as Wd from "../src/engine/welt.js";
import {LEVELS as LS} from "../src/levels/strasse.js";
import {LEVELS as LW} from "../src/levels/welt.js";
import * as A from "../src/engine/auftrag.js";
let bad=0;
LS.forEach((t,i)=>{const L=S.parseLevel(t);if(L.errors.length){bad++;console.log("Strasse",i+1,L.errors);}else console.log("Strasse",i+1,L.name,"ok",L.vehicles.length,"Fahrzeuge");});
LW.forEach((t,i)=>{const W=Wd.parseWorld(t);if(W.errors.length){bad++;console.log("Welt",i+1,W.errors);}else console.log("Welt",i+1,W.name,"ok",W.vehicles.length,"Fahrzeuge,",(W.traffic||[]).length,"Verkehr");});
// Kurze Lösungssuche für die ersten Level jeder Art
for(const i of [0,2]){const t0=Date.now(),L=S.parseLevel(LS[i]),ov=L.vehicles.map((v,k)=>k).filter(k=>!L.vehicles[k].t.fixed);const r=S.solve(L,30,3e5,ov);console.log("Strasse",i+1,"gelöst in",r,"Runden",Date.now()-t0,"ms");if(r==null)bad++;}
// Stufen: jedes Level hat eine
[...LS.map(t=>S.parseLevel(t)),...LW.map(t=>Wd.parseWorld(t))].forEach(L=>{if(!["leicht","mittel","schwer","sehr schwer"].includes(L.stufe)){bad++;console.log("Stufe fehlt:",L.name);}});
// Spurwechsel zum besten Zeitpunkt: zurück nach rechts erst, wenn das Velo hinten ist
{const L=S.parseLevel(`name: t
strasse: Dorfstrasse 900
fahrzeug: Auto | A | a → b | rechts | 250
fahrzeug: Velo | B | a → b | rechts | 400`);let st=S.newStates(L);st[0].x=250;st[1].x=230;st[0].ln=1;
  const alt=S.simulate(L,st,[4,1],10,0,[0,0],[0,null]),neu=S.simulate(L,st,[4,1],10,0,[0,0]);
  const ok=alt.fail&&!neu.fail&&neu.lt[0]>0;console.log("Spurwechsel später",ok?"ok":"FEHLER",neu.lt);if(!ok)bad++;}
// Blaulicht: Felder bis zum blauen Bereich
{const L=S.parseLevel(LS.find(t=>/^name: Blaulicht!$/m.test(t)));const b=L.blocks[0],v=L.vehicles[0],k=S.blauFelder(L,v,v.x,b),z=S.blauZone(b);
  const ok=k>0&&S.clearsBlock(L,v,v.x+k*S.FELD,b)&&!S.clearsBlock(L,v,v.x+(k-1)*S.FELD,b)&&z[0]<b.x0;console.log("Blaulicht-Bereich",ok?"ok":"FEHLER",k,"Felder");if(!ok)bad++;}
for(const i of [0]){const t0=Date.now();const r=Wd.solveN(Wd.parseWorld(LW[i]),30,4e4);console.log("Welt",i+1,"mit Verkehr gelöst in",r,"Runden",Date.now()-t0,"ms");if(r==null)bad++;}
{const W=Wd.parseWorld(A.AUFTRAG_TEXT);if(W.errors.length){bad++;console.log("Aufträge",W.errors);}else{const J=A.newJobs(W);A.prepare(W,J);let S=Wd.newStates(W);const N=Wd.npcSpawn(W,S,Wd.newNpc(W),W.start);
  const bad0=J.filter(j=>!W.places[j.from]||!W.places[j.to]||j.until==null);if(bad0.length){bad++;console.log("Aufträge: Ort oder Zeit fehlt",bad0.map(j=>j.id));}
  console.log("Aufträge ok",W.vehicles.length,"Fahrzeuge,",J.length,"Aufträge,",(W.traffic||[]).length,"Verkehr");}}
// Kreuzung mit verschiedenen Breiten (quer=) und Breitenwechsel an der Kachelkante
{const W=Wd.parseWorld(`name: Breit trifft schmal
karte: 5 3
kachel: 0 1 Hauptstrasse WE
kachel: 1 1 Hauptstrasse WE
kachel: 2 1 Hauptstrasse NESW quer=Gasse
kachel: 3 1 Dorfstrasse WE
kachel: 4 1 Dorfstrasse WE
kachel: 2 0 Gasse NS
kachel: 2 2 Gasse NS
ort: A 0 1 N
ort: B 4 1 S
ort: C 2 0 E
fahrzeug: Bus 7 | Frau Keller | A → B | 7:45
fahrzeug: Auto | Jonas | C → B | 7:45`);
  const t=W.tiles["2,1"];const ok=!W.errors.length&&Wd.armKind(t,"N")==="gasse"&&Wd.armKind(t,"E")==="hauptstrasse"&&t.signs.N==="kein"&&!t.signs.E;
  const r=ok?Wd.solve(W,20,2e5):null;console.log("Breit trifft schmal",ok?"ok":W.errors,"gelöst in",r,"Runden");if(!ok||r==null)bad++;}
{ // Testmodus «Prüfen»
  const {pruefen}=await import("../src/pruefen.js");
  const K=`name: Kurventest\nstart: 7:30\nkarte: 3 3\nkachel: 0 1 Gasse EW\nkachel: 1 1 Gasse WS\nkachel: 1 2 Gasse NS\nort: A 0 1 N\nort: B 1 2 E\nfahrzeug: Lastwagen | Sara | A → B | | Kies.`;
  const r1=await pruefen("welt",K,{ms:5000}),r2=await pruefen("welt",K.replace("Lastwagen","Auto").replace("| | Kies","| 7:31 | Kies"),{ms:5000}),r3=await pruefen("welt",K.replace("Lastwagen","Auto"),{ms:5000}),r4=await pruefen("strasse",LS[0],{ms:20000});
  const ok=r1[0].t.includes("Kurve")&&r2[0].t.includes("Frist")&&r3[0].kind==="good"&&r4[0].kind==="good";
  console.log("Prüfen",ok?"ok":"FEHLER",[r1,r2,r3,r4].map(r=>r[0].t).join(" | "));if(!ok)bad++;}
{ // Meldung 20.11.2026: Linienbus kommt nicht um eine enge Kurve – «Prüfen» muss das sagen
  const {pruefen}=await import("../src/pruefen.js");
  const K=`name: Linie Kurve\nstart: 7:30\nkarte: 3 3\nkachel: 0 1 Kiesweg EW\nkachel: 1 1 Kiesweg WS\nkachel: 1 2 Kiesweg NS\nhaltestelle: Eins 1 0 1\nhaltestelle: Zwei 1 1 2\nlinie: 1 | Eins, Zwei\nfahrzeug: Bus 1 | Sara | Eins → Zwei | |`;
  const r=await pruefen("welt",K,{ms:5000}),ok=r.length&&r[0].kind==="bad"&&r[0].t.includes("Kurve");
  console.log("Prüfen Linienbus",ok?"ok":"FEHLER",r.map(x=>x.t).join(" | "));if(!ok)bad++;}
{ // «Hinüber»: Aufstellung und Reihenfolge
  const {HINUEBER}=await import("../src/levels/hinueber.js");const S=await import("../src/engine/strasse.js");
  const t=HINUEBER.find(x=>/grosse Stau/.test(x)),L=S.parseLevel(t),left=L.vehicles.filter(v=>v.dir>0),right=L.vehicles.filter(v=>v.dir<0);
  const noOverlap=g=>g.every((v,k)=>k===0||(v.dir>0?g[k-1].x-g[k-1].L>=v.x:v.x>=g[k-1].x+g[k-1].L));
  const t2=S.moveInQueue(t,0,1),L2=S.parseLevel(t2);
  const ok=!L.errors.length&&L.art==="hinueber"&&left.length===5&&right.length===5&&left[0].x>left[1].x&&right[0].x<right[1].x&&noOverlap(left)&&noOverlap(right)&&L2.vehicles[0].key===L.vehicles[1].key&&/art: hinüber/.test(S.toText(S.toModel(L)));
  console.log("Hinüber",ok?"ok":"FEHLER");if(!ok)bad++;}
{ // Wegwahl in der Kachelwelt
  const W=await import("../src/engine/welt.js"),{LEVELS:LW}=await import("../src/levels/welt.js");
  const P=W.parseWorld(LW[17]),st=W.newStates(P),i=P.vehicles.findIndex((v,k)=>W.routeAlternatives(P,v,st[k]).length),v=P.vehicles[i];
  const g0=v.route.goalS,a=W.routeAlternatives(P,v,st[i]);W.useRoute(v,a[0].route);const back=W.routeAlternatives(P,v,st[i]);
  const ok=i>=0&&W.bodyAt(v,st[i].s,0).ok&&v.goal!==g0&&back.some(q=>Math.abs(q.route.goalS-g0)<1e-6)&&W.solve(W.parseWorld(LW[0]),30,2e4)!=null;
  console.log("Wegwahl",ok?"ok":"FEHLER");if(!ok)bad++;}
{ // Verkehr: andere Wege mit Blinker, Verkehrsdienst hält an
  const W=Wd;let varianten=0,blink=0;LW.forEach(t=>{const P=W.parseWorld(t),m=new Map();(P.traffic||[]).forEach(q=>{if(!m.has(q.dir))m.set(q.dir,new Set());m.get(q.dir).add(q.route.goalS.toFixed(1));for(let s=0;s<q.route.goalS;s+=2)if(W.turnAhead(q,s))blink++;});m.forEach(x=>{if(x.size>1)varianten++;});});
  const t=LW.find(x=>/Stopp an der Haupt/.test(x)).split("\n").filter(l=>!/^fahrzeug/.test(l)).join("\n");
  const run=L=>{const P=W.parseWorld(t);P.lotse=L;let St=W.newStates(P),N=W.npcSpawn(P,St,W.newNpc(P),P.start),why=[];for(let r=0;r<10;r++){const a=W.npcPlan(P,St,N,r);why.push(...a.why);N=W.npcApply(P,N,a.sp);N=W.npcSpawn(P,St,N,P.start+r+1);}return why;};
  const ok=varianten>=3&&blink>0&&!run(null).includes("Verkehrsdienst")&&run({x:2,y:1,ax:"NS"}).includes("Verkehrsdienst");
  console.log("Verkehr Wege/Dienst",ok?"ok":"FEHLER",varianten,blink);if(!ok)bad++;}
{ // Orte nie auf Wendeplatz, Haltestelle oder Ausweichstelle (alle eingebauten Welten und Aufträge)
  const L=[...LW,A.AUFTRAG_TEXT],k=[];L.forEach(t=>{const P=Wd.parseWorld(t);Wd.ortKonflikte(P).forEach(q=>k.push(P.name+": "+q.p.name+" "+q.why));});
  const T=Wd.parseWorld("name: T\nkarte: 2 1\nkachel: 0 0 Quartierstrasse E\nkachel: 1 0 Quartierstrasse W\nort: Grosi 0 0 N\nort: Post 1 0 S"),kt=Wd.ortKonflikte(T).length;
  const ok=!k.length&&kt===2;console.log("Orte auf Sonderflächen",ok?"ok":"FEHLER",k.slice(0,3),kt);if(!ok)bad++;}
{ // über (via) in «Eine Strasse»: Halt unterwegs, Text hin und zurück, Fehler bei Halt hinter dem Start
  const t="name: V\nstart: 7:30\nstrasse: Hauptstrasse 900\nfahrzeug: Auto | Mia | Zuhause → Lädeli 450 → Schule | rechts | 60 | 7:45 |";
  const L=S.parseLevel(t),r0=S.solve(S.parseLevel(t.replace(" → Lädeli 450","")),30,3e5),r=S.solve(L,30,3e5),back=S.toText(S.toModel(L));
  const e=S.parseLevel(t.replace("Lädeli 450","Lädeli 30")).errors.length;
  const ok=!L.errors.length&&L.vehicles[0].stops.length===1&&r!=null&&r>r0&&/Zuhause → Lädeli 450 → Schule/.test(back)&&e>0&&S.routeText(L.vehicles[0])==="Zuhause → Lädeli → Schule";
  console.log("Via Strasse",ok?"ok":"FEHLER",r0,r,e);if(!ok)bad++;}
{ // über (via) in der Kachelwelt: Weg führt über den Ort
  const t="name: V\nstart: 7:30\nkarte: 3 2\nkachel: 0 0 Dorfstrasse ES\nkachel: 1 0 Dorfstrasse EW\nkachel: 2 0 Dorfstrasse WS\nkachel: 0 1 Dorfstrasse NE\nkachel: 1 1 Dorfstrasse EW\nkachel: 2 1 Dorfstrasse NW\nort: A 1 0 N\nort: B 2 1 E\nort: C 0 1 W\nfahrzeug: Auto | X | A → B → C | 7:50 |";
  const W=Wd.parseWorld(t),v=W.vehicles[0],ok=!W.errors.length&&v&&v.via.length===3&&Wd.solveN(W,30,4e4)!=null;console.log("Via Kachelwelt",ok?"ok":"FEHLER",W.errors);if(!ok)bad++;}
{ // rückwärts folgt der Kurve hinter dem Start und bleibt auf der Strasse
  const t="name: R\nstart: 7:30\nkarte: 3 2\nkachel: 0 0 Dorfstrasse ES\nkachel: 1 0 Dorfstrasse EW\nkachel: 2 0 Dorfstrasse WS\nkachel: 0 1 Dorfstrasse NE\nkachel: 1 1 Dorfstrasse EW\nkachel: 2 1 Dorfstrasse NW\nort: A 1 0 N\nort: B 2 1 E\nfahrzeug: Auto | X | A → B | 7:50 |";
  const W=Wd.parseWorld(t),v=W.vehicles[0];let off=0;
  for(let s=0;s>=-6;s-=.5){const R=v.route.S,F=Wd.sample(v.route,s);for(const q of R){if(q.m>F.m||q.m<F.m-v.L-10)continue;const tx=Math.floor(q.x/Wd.TILE),ty=Math.floor(q.y/Wd.TILE);if(!W.tiles[tx+","+ty])off++;else if(tx===0&&ty===0&&Math.abs(Math.hypot(q.x-150,q.y-150)-75)>15)off++;}}
  const end=v.route.S[0],stopV=true;
  console.log("Rückwärts Kurve",!W.errors.length&&!off&&stopV?"ok":"FEHLER",W.errors,off,end.v);if(W.errors.length||off||!stopV)bad++;}
{ // mehrere Vias: Strasse und Kachelwelt mit je zwei Zwischenorten
  const L=S.parseLevel("name: V\nstart: 7:30\nstrasse: Hauptstrasse 900\nfahrzeug: Auto | Mia | Zuhause → Lädeli 300 → Beck 600 → Schule | rechts | 60 | 7:45 |"),r=S.solve(L,30,3e5);
  const W=Wd.parseWorld("name: V\nstart: 7:30\nkarte: 3 2\nkachel: 0 0 Dorfstrasse ES\nkachel: 1 0 Dorfstrasse EW\nkachel: 2 0 Dorfstrasse WS\nkachel: 0 1 Dorfstrasse NE\nkachel: 1 1 Dorfstrasse EW\nkachel: 2 1 Dorfstrasse NW\nort: A 1 0 N\nort: B 2 1 E\nort: C 0 1 W\nort: D 2 0 E\nfahrzeug: Auto | X | A → D → B → C | 7:50 |");
  const ok=!L.errors.length&&L.vehicles[0].stops.filter(q=>q.via).length===2&&r!=null&&/Lädeli 300 → Beck 600/.test(S.toText(S.toModel(L)))&&!W.errors.length&&W.vehicles[0].via.length===4&&Wd.solveN(W,30,4e4)!=null;
  console.log("Mehrere Vias",ok?"ok":"FEHLER",L.errors,W.errors);if(!ok)bad++;}
{ // Aufträge: Weg als Netzdaten hin und zurück (Mehrspiel), eigene Aufträge im Welt-Text
  const W=Wd.parseWorld(A.AUFTRAG_TEXT);let ok=!W.errors.length;
  W.vehicles.forEach(v=>{const j=JSON.parse(JSON.stringify(Wd.routeJSON(v.route))),r=Wd.routeRestore(W,j);
    if(!r||r.S.length!==v.route.S.length||Math.abs(r.S[r.S.length-1].x-v.route.S[v.route.S.length-1].x)>.01||r.goalS!==v.route.goalS)ok=false;});
  const T="name: E\nstart: 7:30\nkarte: 3 1\nkachel: 0 0 Dorfstrasse E\nkachel: 1 0 Dorfstrasse EW\nkachel: 2 0 Dorfstrasse W\nort: A 0 0 N\nort: B 2 0 N\nfahrzeug: Pizzakurier | P | A → B | |\nfeierabend: 8:10\nauftrag: pizza | 7:30 | A → B | 7:45 | Zwei Pizzas\nauftrag: pizza | 7:50 | B → A | 8:05 | Eine Pizza";
  const E2=Wd.parseWorld(T),J=A.newJobs(E2,null,null);
  ok=ok&&!E2.errors.length&&A.jobsOf(E2).length===2&&J.length===2&&J[0].state==="unterwegs"&&J[1].from==="B"&&A.endOf(E2)==="8:10"&&Wd.parseWorld(T.replace("| 7:45 |","| x |")).errors.length===1;
  console.log("Aufträge Netz und eigene Aufträge",ok?"ok":"FEHLER",E2.errors);if(!ok)bad++;}
{ // Zeichnungen getrennt vom Text speichern: hin und zurück, gleiche Bilder einmal, Aufräumen
  const M=new Map();globalThis.localStorage={getItem:k=>M.has(k)?M.get(k):null,setItem:(k,v)=>M.set(k,String(v)),removeItem:k=>M.delete(k),key:i=>[...M.keys()][i],get length(){return M.size;}};
  const B=await import("../src/bildspeicher.js"),u="data:image/png;base64,"+"AB".repeat(5000),
    T="name: X\nbild: a 1 1\nbilddaten: a "+u+"\nbilddaten: b "+u,o=B.auslagern(T),bk=[...M.keys()].filter(k=>k.startsWith("av-bild-"));
  M.set("av4-custom",JSON.stringify([o]));M.set("av-bild-alt","data:image/png;base64,xx");B.aufraeumen();
  const ok=o.length<200&&bk.length===1&&B.einlagern(o)===T&&M.has(bk[0])&&!M.has("av-bild-alt")&&Wd.parseWorld(B.einlagern(o)+"\nkarte: 1 1").bilder.a===u;
  console.log("Bilder getrennt gespeichert",ok?"ok":"FEHLER",o.length,bk.length);if(!ok)bad++;delete globalThis.localStorage;}
{ // Prüfen: bei «nicht lösbar» die Stelle, wo es klemmt (mit Ort für die Markierung); viele Fahrzeuge ohne Speicherüberlauf
  const P=await import("../src/pruefen.js");P.setNoYield(true);
  const r=await P.pruefen("welt","name: Eng\nstart: 7:30\nkarte: 5 1\nkachel: 0 0 Dorfstrasse E\nkachel: 1 0 Gasse EW bis=Dorfstrasse\nkachel: 2 0 Gasse EW\nkachel: 3 0 Gasse EW bis=Dorfstrasse\nkachel: 4 0 Dorfstrasse W\nort: A 1 0 N\nort: B 3 0 N\nfahrzeug: Lastwagen | Sara | A → B | 7:40 |\nfahrzeug: Lastwagen | Tim | B → A | 7:40 |",{ms:20000});
  const m=r.find(q=>q.kind==="bad"),ok=!!m&&/klemmt es bei Kachel/.test(m.t)&&m.at&&m.at.tile;
  console.log("Prüfen zeigt, wo es klemmt",ok?"ok":"FEHLER",m&&m.t.slice(-70));if(!ok)bad++;}
{ /* Tunnel einspurig: auf breiter Strasse kreuzen ok, im Tunnel nicht; hintereinander geht */
  const W=Wd,mk=(tun,b)=>`name: T\nstart: 7:30\nkarte: 5 1\nkachel: 0 0 Dorfstrasse E\nkachel: 1 0 Dorfstrasse EW\nkachel: 2 0 Dorfstrasse EW${tun}\nkachel: 3 0 Dorfstrasse EW\nkachel: 4 0 Dorfstrasse W\nort: A 0 0 N\nort: B 4 0 S\nfahrzeug: Auto | Mira | A → B | 7:45 |\nfahrzeug: Auto | Tom | ${b} | 7:45 |`;
  const run=t=>{const P=W.parseWorld(t);let st=W.newStates(P);for(let r=0;r<12;r++){const res=W.simulate(P,st,[3,3],8,r);if(res.fail)return res.fail.type;const m=W.applyMove(P,st,[3,3],res.s1,null,r);st=m.S||m;if(st.every(s=>s.arrived))break;}return "ok";};
  const a=run(mk("","B → A")),b2=run(mk(" tunnel","B → A")),c=run(mk(" tunnel","A → B"));
  const ok=a==="ok"&&b2==="tunnel"&&c!=="tunnel";console.log("Tunnel einspurig",ok?"ok":"FEHLER",a,b2,c);if(!ok)bad++;}
{ /* Neue Elemente 24.11.: 24 Stunden, Gasse, Kreisel, Autostrasse, Busbahnhof, Verkehr, zurück zum Start */
  const W=Wd, ok=(n,c,info)=>{console.log(n,c?"ok":"FEHLER",info==null?"":info);if(!c)bad++;};
  const run=(t,sp0,lp)=>{const P=W.parseWorld(t);if(P.errors.length)return P.errors[0];let st=W.newStates(P);const sp=P.vehicles.map(()=>sp0||3);for(let r=0;r<40;r++){const res=W.simulate(P,st,sp,8,r,lp);if(res.fail)return res.fail.type;const m=W.applyMove(P,st,sp,res.s1,lp,r);st=m.S||m;if(st.every(q=>q.arrived))return "ok";}return "?";};
  const N=W.parseWorld("name: N\nstart: 23:40\nkarte: 3 1\nkachel: 0 0 Dorfstrasse E\nkachel: 1 0 Dorfstrasse EW\nkachel: 2 0 Dorfstrasse W\nort: A 0 0 N\nort: B 2 0 S\nfahrzeug: Auto | Mira | A → B | 0:05 |");
  ok("24 h: Frist nach Mitternacht", N.vehicles[0].deadline===1445 && W.fmtTime(1445)==="0:05", N.vehicles[0].deadline);
  ok("Gasse schmaler als Brücke", W.STREETS.gasse.w===35 && W.STREETS["brücke"].w===40);
  const kr=b=>`name: K\nstart: 7:30\nkarte: 5 5\nkachel: 2 0 Quartierstrasse NS\nkachel: 2 1 Quartierstrasse NS\nkachel: 0 2 Quartierstrasse EW\nkachel: 1 2 Quartierstrasse EW\nkachel: 2 2 Quartierstrasse NESW kreisel\nkachel: 3 2 Quartierstrasse EW\nkachel: 4 2 Quartierstrasse EW\nkachel: 2 3 Quartierstrasse NS\nkachel: 2 4 Quartierstrasse NS\nort: Süd 2 4 E\nort: Ost 4 2 S\nort: Nord 2 0 W\nort: West 0 2 N\n${b}`;
  const K=W.parseWorld(kr("fahrzeug: Auto | A | Süd → West | 8:00 |")), kt=K.tiles["2,2"], L=(e,x)=>W.kreiselPath(kt,e,x).n;
  ok("Kreisel: Felder rechts/gerade/links/wenden", [L("S","E"),L("S","N"),L("S","W"),L("S","S")].join()==="4,6,8,10", [L("S","E"),L("S","N"),L("S","W"),L("S","S")].join());
  ok("Kreisel: links abbiegen = 8 Felder auf der Kachel", K.vehicles[0].route.segs.some(q=>q.kreisel&&q.n===8));
  { const H=W.parseWorld(kr("fahrzeug: Auto | A | Süd → West | 8:00 |").replace(/Quartierstrasse NESW kreisel/,"Hauptstrasse NESW kreisel")); ok("Kreisel: gleich viele Felder bei jeder Strassenart", H.vehicles[0].route.segs.some(q=>q.kreisel&&q.n===8), H.errors[0]); }
  ok("Kreisel: Gelenkbus kommt durch", !W.parseWorld(kr("fahrzeug: Gelenkbus | A | Süd → West | 8:00 |")).errors.length);
  { const U=W.parseWorld(kr("ort: W1 0 2 S\nort: W2 1 2 S\nfahrzeug: Auto | A | W1 → W2 → W1 | 8:00 |")); ok("Kreisel: wenden geht (W1 → W2 → W1)", !U.errors.length && U.vehicles[0].route.segs.some(q=>q.kreisel&&q.uturn), U.errors[0]); }
  ok("Kreisel: höchstens 20 km/h", W.sample(K.vehicles[0].route, K.vehicles[0].route.segs.find(q=>q.kreisel).s0+2).v===20);
  ok("Kreisel: zwei kreuzen ohne Unfall", run(kr("fahrzeug: Auto | A | Süd → West | 8:00 |\nfahrzeug: Velo | B | Ost → Nord | 8:00 |"),2)==="ok");
  const as=v=>`name: T\nstart: 7:30\nkarte: 6 1\nkachel: 0 0 Autostrasse E\nkachel: 1 0 Autostrasse EW\nkachel: 2 0 Autostrasse EW\nkachel: 3 0 Autostrasse EW\nkachel: 4 0 Autostrasse EW\nkachel: 5 0 Autostrasse W\nort: A 0 0 N\nort: A2 2 0 S\nort: B 5 0 S\nort: B2 5 0 N\nort: B3 4 0 S\n${v}`;
  const V3="fahrzeug: Lastwagen | Mira | A → B | 8:45 |\nfahrzeug: Auto | Tom | A2 → B3 | 8:45 |\nfahrzeug: Lastwagen | Ida | B2 → A | 8:45 |";
  ok("Autostrasse: überholen in der Mittelspur, Gegenverkehr rechts", run(as(V3),3,[0,1,0])==="ok");
  ok("Autostrasse: Gegenrichtung darf nicht in die Mitte", run(as(V3),3,[0,0,1])==="touch");
  const bb=W.parseWorld(kr("kachel: 3 1 Busbahnhof\nkachel: 4 1 Busbahnhof\nfahrzeug: Gelenkbus | Lea | Busbahnhof → Süd | 8:00 |\nfahrzeug: Bus | Ida | Nord → Busbahnhof | 8:00 |\nfahrzeug: Auto | Max | West → Busbahnhof | 8:00 |"));
  ok("Busbahnhof: Ort, Start, Ziel nur für Busse", !bb.errors.length && bb.places.Busbahnhof && bb.vehicles[0].lotStart && bb.vehicles[1].park && !bb.vehicles[2].park, bb.errors[0]);
  ok("Busbahnhof braucht zwei Kacheln", W.parseWorld(kr("kachel: 3 1 Busbahnhof\nfahrzeug: Auto | A | Süd → West | 8:00 |")).errors.some(e=>/zwei Kacheln/.test(e)));
  const lp="name: R\nstart: 7:30\nkarte: 5 5\nkachel: 2 0 Quartierstrasse NS\nkachel: 2 1 Quartierstrasse NS\nkachel: 0 2 Quartierstrasse EW\nkachel: 1 2 Quartierstrasse EW\nkachel: 2 2 Quartierstrasse NESW kreisel\nkachel: 3 2 Quartierstrasse EW\nkachel: 4 2 Quartierstrasse SW\nkachel: 2 3 Quartierstrasse NS\nkachel: 2 4 Quartierstrasse NE\nkachel: 3 4 Quartierstrasse EW\nkachel: 4 4 Quartierstrasse NW\nkachel: 4 3 Quartierstrasse NS\nort: West 0 2 N\nort: Nord 2 0 W\nhaltestelle: Platz 2 4 3\nhaltestelle: Bach 3 4 4\n";
  const vk=W.parseWorld(lp+"fahrzeug: Auto | A | West → Nord | 8:00 |\nverkehr: Auto | zufällig | 7:31 | alle 3 immer\nverkehr: Bus | Platz → Bach | 7:30 | rund halt 2");
  const zu=vk.traffic.filter(v=>!v.rund), ru=vk.traffic.find(v=>v.rund);
  ok("Verkehr zufällig, immer wieder", !vk.errors.length && zu.length>40 && new Set(zu.map(v=>v.dir)).size>=2, vk.errors[0]||zu.length);
  ok("Verkehr Rundkurs mit Halten", ru && ru.halts && ru.halts.length>=4 && ru.halts[0].n===2);
  const zr=W.parseWorld(lp+"ort: Laden 3 4 N\nfahrzeug: Auto | A | Laden → Platz → Laden | 8:00 |");
  ok("zurück zum Start (Laden → Platz → Laden)", !zr.errors.length && zr.vehicles[0].to==="Laden", zr.errors[0]);
}
// Bahnwelt: Netze, Zwangsbremsung, Zusammenstoss, Weiche, schnellste Fahrt
{
  const Bn = await import("../src/engine/bahn.js"), LB = await import("../src/levels/bahn.js");
  const ok=(n,c,x)=>{console.log("Bahn",n,c?"ok":"FEHLER",x==null?"":x);if(!c)bad++;};
  LB.LEVELS.forEach((lv,i)=>{const LL=LB.levelOf(i),N=Bn.build(LL);ok(`Level ${i+1} ${lv.name}`,!N.errors.length&&!(LL.errors||[]).length&&LL.trains.every(t=>N.T[t.at]&&N.stations.includes(t.ziel)),N.errors.join("; "));});
  const TB=LB.LEVELS.findIndex(l=>l.netz==="talbahn");
  const N=Bn.build(LB.levelOf(TB));
  let g=Bn.newGame(N);
  // Signal rot: Zwangsbremsung, Zug bleibt stehen
  let r=Bn.step(N,g,[1]);ok("rotes Signal → Zwangsbremsung",r.ev.some(e=>e.type==="zwang"&&e.why==="signal")&&r.g.S[0].zw===2&&r.g.S[0].v===0);
  // grün: fährt, Signal fällt auf Rot
  const key=N.SG.find(s=>s.track==="S1").key;Bn.setSignal(g,key,true);r=Bn.step(N,g,[1]);
  ok("grünes Signal → fährt, dahinter rot",!r.ev.some(e=>e.type==="zwang")&&r.g.G[key]===false&&r.g.S[0].cells[0]===N.K.S);
  // Weiche mit Zug darauf lässt sich nicht umstellen
  ok("Weiche besetzt",!Bn.setWeiche(N,r.g,"S"));
  // zu schnell in die Weiche: Tempo 2 in die Weiche geht, Tempo 3 nicht erlaubt
  ok("Tempo ±1 in halben Schritten",JSON.stringify(Bn.allowed(N,r.g,0))==="[0,0.5,1,1.5,2]");
  ok("schnellste Fahrt IC allein (Talbahn)",Bn.allein(N,0)===16,Bn.allein(N,0));
  // Zusammenstoss: zwei Züge aufeinander zu
  const N2=Bn.build(LB.levelOf(TB));let g2=Bn.newGame(N2);for(const k in g2.G)g2.G[k]=true;
  g2.S[0].cells=[N2.T.SM[3],N2.T.SM[2]];g2.S[0].prev=N2.T.SM[2];g2.S[0].v=2;
  g2.S[1].cells=[N2.T.SM[5]];g2.S[1].prev=N2.T.SM[6];g2.S[1].v=1;
  r=Bn.step(N2,g2,[2,1]);ok("Zusammenstoss erkannt",!!r.crash&&r.g===g2);
  g2.S[0].cells=[N2.T.SM[3]];g2.S[0].prev=N2.T.SM[2];g2.S[0].v=1;g2.S[1].cells=[N2.T.SM[4]];g2.S[1].prev=N2.T.SM[5];g2.S[1].v=1;
  r=Bn.step(N2,g2,[1,1]);ok("Zusammenstoss beim Tauschen",!!r.crash);
  // Löser: zwei Regios kreuzen in Bergli, Lösung lässt sich nachspielen
  const KR=LB.LEVELS.findIndex(l=>l.netz==="kreuz"),N3=Bn.build(LB.levelOf(KR)),sol=Bn.loese(N3,{until:performance.now()+20000});
  const chk=sol&&Bn.nachspielen(N3,sol.replay);ok("Löser: Kreuzen in Bergli",!!chk&&!chk.error&&chk.arr.every(a=>a<=20),JSON.stringify(chk));
  // Zug muss ganz am Bahnsteig stehen
  ok("Ankunft nur ganz im Bahnhof",Bn.stationOf(N,{cells:[N.T.S1[0],N.K.S]})===null&&Bn.stationOf(N,{cells:[N.T.S1[0],N.T.S1[1]]})==="Seedorf");
}
if(bad){console.log("FEHLER:",bad);process.exit(1);}else console.log("Alles ok");
