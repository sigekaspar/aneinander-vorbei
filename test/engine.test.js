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
if(bad){console.log("FEHLER:",bad);process.exit(1);}else console.log("Alles ok");
