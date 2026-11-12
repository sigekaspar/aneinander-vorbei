import * as E from "../src/engine/welt.js";
import * as A from "../src/engine/auftrag.js";
const until=null;
const W=E.parseWorld(A.AUFTRAG_TEXT.split("\n").filter(l=>!(process.env.OHNE&&new RegExp(process.env.OHNE).test(l))).join("\n"));if(W.errors.length){console.log(W.errors);process.exit(1);}
const J=A.newJobs(W,until);A.prepare(W,J);
const still=[];let S=E.newStates(W),N=E.npcSpawn(W,S,E.newNpc(W),W.start),r=0,fails=0;const log=[];
const n=W.vehicles.length;
while(!A.over(J,W.start+r)&&r<90){
  const c=W.start+r;
  // freie Fahrzeuge: frühester offener Auftrag
  W.vehicles.forEach((v,i)=>{if(!A.frei(W,S,i))return;const o=A.offen(J,c).filter(j=>A.TYP[j.typ].key===v.key).sort((a,b)=>a.at-b.at)[0];if(!o)return;
    const res=A.assign(W,S,N,J,i,o.id);if(res.error){log.push(c+" "+v.person+" "+res.error);return;}S=res.S;});
  const NP=E.npcPlan(W,S,N,r);W._npcT=NP.T;
  const opts=W.vehicles.map((v,i)=>{const al=E.allowed(W,v,S[i],false);if(process.env.V&&c===481)log.push("al "+i+" "+al.list.join(","));const st=v.stops[S[i].stopIdx];
    if(st&&S[i].s>=st.s0-1e-6&&S[i].s<=st.s1+1e-6)return[0];return al.list.slice().sort((a,b)=>b-a);});
  const combos=[];(function rec(k,cur){if(k===n){combos.push(cur.slice());return;}for(const o of opts[k]){cur.push(o);rec(k+1,cur);cur.pop();}})(0,[]);
  const sc=c=>c.reduce((x,y,k)=>x+((still[k]||0)>=2?(y<0?3:y>0?1:-2):(y<0?-0.5:y)),0);combos.sort((a,b)=>sc(b)-sc(a));
  let ok=null;for(const sp of combos){const res=E.simulate(W,S,sp,8,r,null,{N,sp:NP.sp});if(!res.fail){ok={sp,res};break;}}
  S.forEach((q,k)=>{still[k]=ok&&ok.sp[k]===0&&!A.frei(W,S,k)?(still[k]||0)+1:0;});if(!ok){fails++;ok={sp:W.vehicles.map(()=>0),res:{s1:S.map(s=>s.s)}};}
  if(process.env.V)log.push(E.fmtTime(c)+" @"+S.map((s,i)=>{try{const p=E.sample(W.vehicles[i].route,s.s);return Math.floor(p.x/150)+","+Math.floor(p.y/150);}catch(e){return "?";}}).join(" ")+" sp "+ok.sp.join(",")+" s "+S.map((s,i)=>s.s.toFixed(1)+"/"+W.vehicles[i].goal).join(" "));
  const before=S;S=E.applyMove(W,S,ok.sp,ok.res.s1,null,r);r++;N=E.npcSpawn(W,S,E.npcApply(W,N,NP.sp),W.start+r);
  {const q=A.afterRound(W,before,S,N,J,W.start+r);S=q.S;q.msgs.forEach(m=>log.push(E.fmtTime(W.start+r)+" "+m.t));}
}
console.log(log.join("\n"));
console.log("Ende",E.fmtTime(W.start+r),A.score(J),"blockiert",fails);
console.log(JSON.stringify(J.map(j=>[j.typ,E.fmtTime(j.at),j.from,j.to,j.doneAt!=null?E.fmtTime(j.doneAt):"-",j.doneAt!=null?j.doneAt-j.at:null])));
