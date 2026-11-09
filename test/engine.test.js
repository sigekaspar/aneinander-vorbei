import * as S from "../src/engine/strasse.js";
import * as Wd from "../src/engine/welt.js";
import {LEVELS as LS} from "../src/levels/strasse.js";
import {LEVELS as LW} from "../src/levels/welt.js";
import * as A from "../src/engine/auftrag.js";
let bad=0;
LS.forEach((t,i)=>{const L=S.parseLevel(t);if(L.errors.length){bad++;console.log("Strasse",i+1,L.errors);}else console.log("Strasse",i+1,L.name,"ok",L.vehicles.length,"Fahrzeuge");});
LW.forEach((t,i)=>{const W=Wd.parseWorld(t);if(W.errors.length){bad++;console.log("Welt",i+1,W.errors);}else console.log("Welt",i+1,W.name,"ok",W.vehicles.length,"Fahrzeuge,",(W.traffic||[]).length,"Verkehr");});
// Kurze Lösungssuche für die ersten Level jeder Art
for(const i of [0,1]){const t0=Date.now();const r=S.solve(S.parseLevel(LS[i]),30,3e5);console.log("Strasse",i+1,"gelöst in",r,"Runden",Date.now()-t0,"ms");if(r==null)bad++;}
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
if(bad){console.log("FEHLER:",bad);process.exit(1);}else console.log("Alles ok");
