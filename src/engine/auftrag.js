/* Einzelspiel «Aufträge»: allein mit Töff (Pizzas), Taxi (Fahrgäste) und Lastwagen (Pakete) durch die grosse Stadt.
   Reine Logik, ohne Zeichnen. Wird von modes/welt.js und vom Test benutzt. */
import {routeFrom,sample,bodyAt,touch,OPP,fmtTime,parseTime,npcActive} from "./welt.js";

export const AUFTRAG_TEXT=`name: Aufträge in der grossen Stadt
start: 7:30
geschichte: Du arbeitest allein in der grossen Stadt. Mit dem Töff bringst du Pizzas, mit dem Taxi Fahrgäste und mit dem Lastwagen Pakete. Neue Aufträge kommen laufend dazu. Der graue Verkehr fährt von selbst.
hinweis: Wähle für jedes Fahrzeug ein Tempo und drücke «Los». Kommt ein Fahrzeug am Abholort an, lädt es ein und fährt zum Ziel weiter. Ist es frei, wählst du bei «Aufträge» den nächsten Auftrag.
karte: 10 10
kachel: 0 0 Dorfstrasse ES
kachel: 9 0 Hauptstrasse WS
kachel: 0 9 Dorfstrasse NE
kachel: 9 9 Hauptstrasse NW
kachel: 1 0 Dorfstrasse WE
kachel: 1 9 Dorfstrasse WE
kachel: 2 0 Dorfstrasse WE
kachel: 2 9 Dorfstrasse WE
kachel: 3 0 Dorfstrasse WE
kachel: 3 9 Dorfstrasse WE
kachel: 5 0 Dorfstrasse WE
kachel: 5 9 Dorfstrasse WE
kachel: 6 0 Dorfstrasse WE
kachel: 6 9 Dorfstrasse WE
kachel: 8 0 Dorfstrasse WE bis=Hauptstrasse
kachel: 8 9 Dorfstrasse WE bis=Hauptstrasse
kachel: 4 0 Dorfstrasse NESW
kachel: 4 9 Dorfstrasse NESW
kachel: 7 0 Dorfstrasse WE bahn=NS
kachel: 7 9 Dorfstrasse WE bahn=NS
kachel: 0 1 Dorfstrasse NS
kachel: 9 1 Hauptstrasse NS
kachel: 0 3 Dorfstrasse NS
kachel: 9 3 Hauptstrasse NS
kachel: 0 8 Dorfstrasse NS
kachel: 9 8 Hauptstrasse NS
kachel: 0 2 Dorfstrasse NES
kachel: 9 2 Hauptstrasse NSW
kachel: 0 7 Dorfstrasse NES
kachel: 9 7 Hauptstrasse NSW
kachel: 0 4 Dorfstrasse NS bis=Hauptstrasse
kachel: 0 6 Hauptstrasse NS bis=Dorfstrasse
kachel: 9 4 Hauptstrasse NS
kachel: 9 6 Hauptstrasse NS insel
kachel: 0 5 Hauptstrasse NESW vortritt=NS
kachel: 9 5 Hauptstrasse NESW vortritt=NS
kachel: 1 5 Hauptstrasse WE
kachel: 2 5 Hauptstrasse WE
kachel: 3 5 Hauptstrasse WE
kachel: 5 5 Hauptstrasse WE
kachel: 8 5 Hauptstrasse WE
kachel: 6 5 Hauptstrasse WE
kachel: 7 5 Hauptstrasse WE bahn=NS
kachel: 4 5 Hauptstrasse NESW vortritt=WE
kachel: 4 1 Dorfstrasse NS bis=Quartierstrasse
kachel: 4 2 Quartierstrasse NESW
kachel: 4 3 Quartierstrasse NS
kachel: 4 4 Quartierstrasse NS bis=Hauptstrasse
kachel: 4 6 Hauptstrasse NS bis=Quartierstrasse
kachel: 4 7 Quartierstrasse NESW
kachel: 4 8 Quartierstrasse NS bis=Dorfstrasse
kachel: 1 2 Dorfstrasse WE bis=Gasse
kachel: 2 2 Gasse WE ausweichstelle=S
kachel: 3 2 Gasse WE bis=Quartierstrasse
kachel: 5 2 Quartierstrasse WE bis=Kiesweg
kachel: 6 2 Kiesweg WE tunnel
kachel: 7 2 Kiesweg WE bahn=NS
kachel: 8 2 Kiesweg WE bis=Hauptstrasse
kachel: 1 7 Dorfstrasse WE bis=Gasse
kachel: 2 7 Brücke WE
kachel: 3 7 Gasse WE bis=Quartierstrasse
kachel: 5 7 Quartierstrasse WE
kachel: 6 7 Quartierstrasse WE
kachel: 7 7 Quartierstrasse WE bahn=NS
kachel: 8 7 Quartierstrasse WE bis=Hauptstrasse
kachel: 7 1 Gleis NS
kachel: 7 3 Gleis NS bahnhof=Seebach
kachel: 7 4 Gleis NS
kachel: 7 6 Gleis NS
kachel: 7 8 Gleis NS
kachel: 2 6 Wasser NS
kachel: 2 8 Wasser NS
kachel: 1 1 Park
kachel: 6 1 Wald
kachel: 5 6 Park
kachel: 8 4 Wald
ort: Zuhause Huber 1 0 S
ort: Lädeli 3 0 S
ort: Bäckerei 6 0 S
ort: Grosi 8 0 S
ort: Kiesgrube 0 3 E
ort: Mühle 2 2 N
ort: Kirche 3 2 S
ort: Zuhause Rossi 5 2 S
ort: Spital 9 3 W
ort: Kiosk 3 5 N
ort: Baustelle 5 5 N
ort: Feuerwehr 0 6 E
ort: Garage 0 8 E
ort: Werkhof 9 8 W
ort: Schulhaus 5 9 N
ort: Turnhalle 3 9 N
ort: Fabrik 8 7 S
ort: Bahnhof 8 2 S
haltestelle: Linde 4 1 5
haltestelle: Rathaus 4 3 5
haltestelle: Seepark 4 5 5
haltestelle: Ostring 9 8 5
haltestelle: Marktplatz 9 3 5
haltestelle: Westtor 9 1 5
haltestelle: Sonnenhof 13 5 0
haltestelle: Spitalweg 13 9 4
haltestelle: Kirchweg 2 4 3
haltestelle: Ostende 2 9 7
haltestelle: Fabrikstrasse 2 6 7
linie: 4 | Linde, Rathaus, Seepark
linie: 9 | Ostring, Marktplatz, Westtor
linie: 13 | Sonnenhof, Spitalweg
linie: 2 | Kirchweg, Fabrikstrasse, Ostende
zug: S3 | 7:36 | 7 0 → 7 9 | alle 40
zug: S12 | 7:56 | 7 9 → 7 0 | alle 40
sperrung: 5 7 7:37 7:42 seite=S unfall
ort: Pizzeria 4 6 E
ort: Bahnhofplatz 9 1 W
ort: Post 9 4 W
verkehr: Velo | Kiosk → Bahnhof | 7:32
verkehr: Auto | Bäckerei → Turnhalle | 7:35 | alle 20 bis 8:20
verkehr: Auto | Spital → Lädeli | 7:40 | alle 20 bis 8:20
verkehr: Töff | Fabrik → Mühle | 7:45
verkehr: Auto | Kirche → Werkhof | 7:50 | alle 20 bis 8:20
verkehr: Bus | Garage → Spital | 7:38 | alle 25 bis 8:20
fahrzeug: Pizzakurier | Pizza Roma | Pizzeria → Feuerwehr | | Zwei Pizza Margherita für die Feuerwehr.
fahrzeug: Auto | Taxi Blitz | Bahnhofplatz → Grosi | | Ein Fahrgast mit Koffer will zu Grosi.
fahrzeug: Lastwagen | Paketdienst | Post → Baustelle | | Ein Paket mit Werkzeug für die Baustelle.`;

/* Aufträge: typ, ab wann sichtbar, von (abholen), nach (abgeben), bis wann, Text. Die ersten drei haben die Fahrzeuge schon beim Start. */
export const JOBS=[
  ["pizza","7:30","Pizzeria","Feuerwehr","7:41","Zwei Pizza Margherita für die Feuerwehr."],
  ["taxi","7:30","Bahnhofplatz","Grosi","7:38","Ein Fahrgast mit Koffer will zu Grosi."],
  ["paket","7:30","Post","Baustelle","7:38","Ein Paket mit Werkzeug für die Baustelle."],
  ["taxi","7:36","Spital","Bahnhofplatz","7:50","Eine Ärztin muss auf den Zug."],
  ["pizza","7:40","Pizzeria","Kirche","8:02","Der Chor hat Hunger: drei Pizzas zur Kirche."],
  ["paket","7:40","Kiesgrube","Baustelle","8:03","Ein Sack Zement von der Kiesgrube."],
  ["taxi","7:48","Kiosk","Turnhalle","8:16","Ein Kind hat die Turnschuhe vergessen."],
  ["paket","7:52","Werkhof","Schulhaus","8:16","Neue Stühle für das Schulhaus."],
  ["pizza","7:55","Pizzeria","Grosi","8:26","Grosi bestellt eine Pizza Funghi."],
  ["taxi","8:02","Fabrik","Kirche","8:45","Herr Meier will zur Hochzeit."],
  ["paket","8:05","Bäckerei","Fabrik","8:41","Kisten mit Brot für die Kantine."],
  ["pizza","8:08","Pizzeria","Zuhause Rossi","8:45","Familie Rossi feiert Geburtstag."]];
export const END="8:45";
export const TYP={
  pizza:{key:"pizza",n:"Pizza",pick:"Pizza abholen",drop:"Pizza abgeben",picked:"hat die Pizza abgeholt",done:"hat die Pizza gebracht"},
  taxi:{key:"auto",n:"Fahrgast",pick:"Fahrgast abholen",drop:"Fahrgast absetzen",picked:"hat den Fahrgast eingeladen",done:"hat den Fahrgast abgesetzt"},
  paket:{key:"lastwagen",n:"Paket",pick:"Paket abholen",drop:"Paket abgeben",picked:"hat das Paket geladen",done:"hat das Paket abgegeben"}};
export const typOf=v=>v.key==="pizza"?"pizza":v.key==="lastwagen"?"paket":"taxi";

/* Alle Aufträge als Zustand */
/* Auswahl: welche Fahrzeugarten (pizza/taxi/paket) und welche Aufträge (ids) gespielt werden. Nicht gewählte Aufträge sind «aus». */
export function filterText(txt,sel){if(!sel||!sel.typen)return txt;const keep=k=>sel.typen.includes(k==="pizzakurier"?"pizza":k==="lastwagen"?"paket":"taxi");
  return txt.split("\n").filter(l=>{if(!l.startsWith("fahrzeug:"))return true;const k=l.slice(9).trim().split(/[\s|]/)[0].toLowerCase();return keep(k);}).join("\n");}
export function newJobs(W,until,sel){
  const J=JOBS.map((j,k)=>({id:k,typ:j[0],at:parseTime(j[1]),from:j[2],to:j[3],until:until&&until[k]!=null?until[k]:parseTime(j[4]),text:j[5],state:"neu",veh:null,picked:false,doneAt:null,star:false}));
  if(sel)J.forEach(j=>{if((sel.typen&&!sel.typen.includes(j.typ))||(sel.jobs&&!sel.jobs.includes(j.id)))j.state="aus";});
  // die ersten drei sind schon unterwegs
  W.vehicles.forEach((v,i)=>{const j=J.find(q=>q.state==="neu"&&q.typ===typOf(v)&&q.at<=W.start);if(j){j.state="unterwegs";j.veh=i;j.picked=true;v.job=j.id;}});
  return J;}
/* Nach dem Einlesen: Fahrzeuge bleiben am Ziel stehen, Namen anpassen */
export function prepare(W,J){
  W.vehicles.forEach((v,i)=>{v.offS=null;if(v.key==="auto")v.label="Taxi";if(v.key==="lastwagen")v.label="Lastwagen";if(v.key==="pizza")v.label="Pizza-Töff";
    const j=J.find(q=>q.veh===i&&q.state==="unterwegs");if(j){v.deadline=j.until;v.intent=j.text;}else{v.job=null;v.deadline=null;v.intent="Frei: wartet beim Start auf den nächsten Auftrag.";}});}

export const offen=(J,clock)=>J.filter(j=>j.state==="neu"&&j.at<=clock);
export const frei=(W,S,i)=>{const v=W.vehicles[i];return S[i].arrived&&!(v.job!=null);};

/* Wo steht das Fahrzeug? Kachel, Eingangsseite und Weg in der Kachel */
function whereIs(v,st){const segs=v.route.segs.filter(sg=>sg.entry&&sg.s0!=null);let seg=null;
  for(const sg of segs)if(st.s>=sg.s0-1e-6&&st.s<=sg.s0+sg.n+1e-6)seg=sg;
  if(!seg)seg=segs[segs.length-1];
  return{seg,tile:seg.tile,entry:seg.entry,frac:Math.max(0,Math.min(seg.n,st.s-seg.s0))};}

/* Neuer Weg für Fahrzeug i zum Ort «name». Steht es, darf es wenden (kürzerer Weg). Gibt neue Zustände oder {error}. */
function retarget(W,S,N,i,name){
  const v=W.vehicles[i],st=S[i],w=whereIs(v,st),Q=W.places[name];
  if(Q.x===w.tile.x&&Q.y===w.tile.y)return{S,same:true};
  const a=routeFrom(W,w.tile,w.entry,[Q]),b=routeFrom(W,w.tile,null,[Q]);
  let r=a.error?b:(b.error?a:(b.goalS+4<a.goalS?b:a));if(r.error)return{error:r.error};
  const turned=r===b&&!(r.exit0===OPP[w.entry]);
  const straight=!turned&&r.exit0===OPP[w.entry]&&w.seg.n===5;
  const tries=(straight?[w.frac-5]:[]).concat([-2.5,-3.5,-1.5,-.5,0]);
  const old={route:v.route,stops:v.stops,goal:v.goal};
  v.route=r;v.goal=r.goalS;v.stops=[];
  const others=W.vehicles.map((o,k)=>k===i||S[k].gone?null:bodyAt(o,S[k].s,S[k].ln||0)).filter(Boolean);
  (W.traffic||[]).forEach((o,k)=>{if(N&&N[k]&&npcActive(N[k]))others.push(bodyAt(o,N[k].s));});
  let s0=null;for(const s of tries){const s1=Math.max(-5,Math.min(0,s)),B=bodyAt(v,s1,0);if(B.ok&&!others.some(o=>touch(B,o))){s0=s1;break;}}
  if(s0==null){Object.assign(v,old);return{error:"Hier ist gerade kein Platz zum Losfahren. Eine Runde warten."};}
  return{S:S.map((q,k)=>k===i?{...q,s:s0,arrived:false,stopIdx:0,ln:0}:q),turned};}

/* Auftrag jid an Fahrzeug i geben: zuerst zum Abholort, dann (nach dem Abholen) zum Ziel. */
export function assign(W,S,N,J,i,jid){
  const v=W.vehicles[i],j=J[jid];
  if(j.state!=="neu")return{error:"Diesen Auftrag hat schon jemand."};
  if(TYP[j.typ].key!==v.key)return{error:`Das kann nur ${j.typ==="pizza"?"der Töff":j.typ==="taxi"?"das Taxi":"der Lastwagen"}.`};
  let r=retarget(W,S,N,i,j.from),picked=false;
  if(r.same){picked=true;r=retarget(W,S,N,i,j.to);}
  if(r.error)return r;
  v.from=picked?j.from:v.to;v.to=picked?j.to:j.from;v.via=[v.from,v.to];
  v.deadline=j.until;v.intent=j.text;v.job=j.id;v.pending=null;
  j.state="unterwegs";j.veh=i;j.picked=picked;
  return{S:r.S,picked,turned:r.turned};}

/* Nach einer Runde: abgeholt? abgegeben? Ändert J und die Wege. Gibt {S, msgs}. */
export function afterRound(W,before,S,N,J,clock){
  const msgs=[];
  W.vehicles.forEach((v,i)=>{const j=v.job!=null?J[v.job]:null;if(!j)return;const T=TYP[j.typ];
    const nowArr=S[i].arrived&&!before[i].arrived;
    if(nowArr&&!j.picked){j.picked=true;msgs.push({i,t:`${v.person} ${T.picked} (${j.from}). Jetzt nach ${j.to}.`,kind:"pick"});v.pending=j.to;}
    else if(nowArr&&j.picked){j.state="fertig";j.doneAt=clock;j.star=clock<=j.until;v.lastJob=j.id;v.job=null;
      msgs.push({i,t:`${v.person} ${T.done}: ${j.to}${j.star?", rechtzeitig.":`, ${clock-j.until} Min. zu spät.`}`,kind:"done",star:j.star});}
    if(v.pending&&S[i].arrived){const r=retarget(W,S,N,i,v.pending);if(!r.error){S=r.S;v.from=j.from;v.to=v.pending;v.via=[v.from,v.to];v.pending=null;}
      else if(nowArr)msgs.push({i,t:`${v.person}: ${r.error}`,kind:"wait"});}});
  return{S,msgs};}

export function score(J){const done=J.filter(j=>j.state==="fertig"),stars=done.filter(j=>j.star).length;return{done:done.length,stars,all:J.filter(j=>j.state!=="aus").length};}
export function over(J,clock){const act=J.filter(j=>j.state!=="aus");return clock>=parseTime(END)||(act.length>0&&act.every(j=>j.state==="fertig"));}
export {fmtTime};
