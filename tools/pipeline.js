// ---------- pipeline: box -> rated options -> best team -> what to catch ----------
const PIPE_LV=50,IV20={hp:20,atk:20,def:20,spa:20,spd:20,spe:20};
const PREVO=new Map();for(const d of DX.values())for(const n of d.evos){const e=DX.get(idn(n));if(e&&!PREVO.has(e.name))PREVO.set(e.name,d)}
function rootOf(d){let x=d,guard=0;while(PREVO.has(x.name)&&guard++<5)x=PREVO.get(x.name);return x}
const ivOf=b=>Object.fromEntries(ST.map(s=>[s,b.iv&&b.iv[s]!=null&&b.iv[s]!==''?+b.iv[s]:15]));
function optKey(b,to,P){return[VER,P.goal,P.metroPlay,P.metronome?1:0,to.name,b.species,b.nature,b.ability,ST.map(s=>ivOf(b)[s]).join('.'),(b.moves||[]).filter(Boolean).map(idn).sort().join('.')].join('|')}
function specFor(b,d,to,P){const known=new Set((b.moves||[]).filter(Boolean).map(n=>{const m=MV.get(idn(n));return m?m.name:n}));
  return{d:to,lv:PIPE_LV,iv:ivOf(b),nature:b.nature||'Hardy',natLock:true,ab:evolveAb(d,to,b.ability||d.abilities[0]),abLock:!!b.ability,abList:b.ability?null:(to.ab0&&to.ab0.length?to.ab0:to.abilities),item:b.item||'None',known,egg:false,metronome:!!P.metronome}}
// what the page needs from a result; arrays stay as Float32Array
function slim(r,O,extra){
  const W=O.map(o=>o.w);
  const order=O.map((o,j)=>j);
  const good=order.filter(j=>r.arr0[j]>=.65).sort((a,b)=>W[b]-W[a]).slice(0,5).map(j=>O[j].name);
  const bad=order.filter(j=>r.arr0[j]<.42).sort((a,b)=>W[b]-W[a]).slice(0,5).map(j=>O[j].name);
  const d=DX.get(idn(r.species));
  const src=r.moves.map(n=>d&&d.src.get(n)||'');
  return Object.assign({species:r.species,nature:r.nature,ability:r.ability,item:r.item,ev:r.ev,moves:r.moves,src,score:r.score,solo:r.solo,win:r.win,fast:r.fast,sr:!!r.sr,spikes:!!r.spikes,metro:!!r.metro,types:r.types,stats:r.c?{...r.c.st}:null,
    hp:r.c&&r.moves.some(n=>/^Hidden Power/.test(n))?r.c.hpw:null,arr0:r.arr0,arrH:r.arrH,good,bad,goal:r.goal},extra||{});
}
// score a fixed set (catch candidates)
function evalFixed(d,iv,nature,ab,item,ev,moves,goal,O,W,mp){
  const c=combatant(d,PIPE_LV,iv,ev,nature,ab,item);
  if(idn(d.name)==='ditto'){const a0=dittoArr(c,O,{goal,w:W}).arr,aH=dittoArr(c,O,{goal,w:W,chipArr:hazardChip(O,true,false)}).arr;return fin(a0,aH,c,['Transform'],false,false)}
  const ks=moves.map(n=>MV.get(idn(n))).filter(Boolean).map(kindOf);const ents=myEntries(c,ks,O);
  const own=ks.some(k=>k.hz==='sr'),sp=ks.some(k=>k.hz==='spikes'),ts=ks.some(k=>k.hz==='tspikes');
  const run=(sr)=>evalSet(c,ents,O,null,W,{goal,arr:true,metroPlay:mp,chipArr:sr||sp?hazardChip(O,sr,sp):null,tspikes:ts}).arr;
  const aH=run(true),a0=own?aH:run(false);
  return fin(a0,aH,c,ks.map(k=>k.mv.name),own,sp);
  function fin(arr0,arrH,c,mvs,sr,spk){let solo=0,Wt=0,won=0,fast=0;O.forEach((o,j)=>{solo+=W[j]*arr0[j];Wt+=W[j];won+=W[j]*Math.max(0,Math.min(1,(arr0[j]-.42)/.23));if(c.Sp>o.Sp)fast+=W[j]});
    return{species:d.name,nature,ability:ab,item,ev,moves:mvs,score:solo/Wt,solo:solo/Wt,win:won/Wt,fast:fast/Wt,sr,spikes:spk,metro:mvs.includes('Metronome'),types:d.types,c,arr0,arrH,goal}}
}
const CATCH_MEM=new Map();
function catchRows(P){
  const pick=(a,b)=>typeof a!=='undefined'?(P.goal==='pve'?b:a):'';
  let sets=P.catchSets!=null?P.catchSets:(typeof CATCH_PVP!=='undefined'?pick(CATCH_PVP,typeof CATCH_PVE!=='undefined'?CATCH_PVE:''):'');
  const rows=new Map();for(const r of sets.split(';').map(x=>x.trim()).filter(Boolean))rows.set(r.split('|')[0],r);
  // without Metronome, its learners use their other best set
  if(!P.metronome&&P.catchSets==null&&typeof CATCH_PVP_NM!=='undefined')for(const r of (P.goal==='pve'?CATCH_PVE_NM:CATCH_PVP_NM).split(';').map(x=>x.trim()).filter(Boolean))rows.set(r.split('|')[0],r);
  return[...rows.values()];
}
const CATCH_TOP=150;
async function catchPool(P,O,W,emit,tick,keep){
  let rows=catchRows(P);const out=[];let n=0;
  // species you own are always checked (for better copies), plus the best others by their stored rating
  if(keep){const nm=r=>r.split('|')[0],solo=r=>+r.split('|')[6]||0;rows=[...rows.filter(r=>keep.has(nm(r))),...rows.filter(r=>!keep.has(nm(r))).sort((a,b)=>solo(b)-solo(a)).slice(0,CATCH_TOP)]}
  for(const row of rows){const[name,nature,ab,item,evs,mv]=row.split('|');const d=DX.get(idn(name));n++;if(!d||!mv)continue;
    const key=[VER,P.goal,P.metroPlay,row].join('|');let r=CATCH_MEM.get(key);
    if(!r&&emit&&n%16===0){emit({phase:'catch',done:n,total:rows.length});await tick()}
    if(!r){const e=evs.split('.').map(Number);const ev=Object.fromEntries(ST.map((s,i)=>[s,e[i]||0]));
      r=slim(evalFixed(d,IV20,nature,ab,item,ev,mv.split('/'),P.goal,O,W,P.metroPlay),O,{base:rootOf(d).name});CATCH_MEM.set(key,r)}
    out.push(r)}
  return out;
}
// P: {goal, metroPlay, metronome, ditto, box:[...], cache:{key:result}, catchSets:'...'}
async function run(P,emit,tick){
  emit=emit||(()=>{});tick=tick||(()=>Promise.resolve());
  const t0=Date.now();
  const O=oppSet(PIPE_LV,P.goal),W=Float32Array.from(O,o=>o.w);
  const cache=P.cache||{},fresh={};
  const got=k=>{let r=cache[k];if(r&&typeof r.arr0==='string'){r=unpack(r);cache[k]=r}return r};
  const jobs=[];
  for(const b of P.box||[]){const d=DX.get(idn(b.species));if(!d)continue;for(const to of evoOptions(d))jobs.push({b,d,to,key:optKey(b,to,P)})}
  const todo=jobs.filter(j=>!cache[j.key]).length;let done=0;
  emit({phase:'box',done,total:todo});
  const opts=[];
  for(const j of jobs){let r=got(j.key);
    if(!r){await tick();emit({phase:'box',done,total:todo,name:j.to.name,from:j.d.name});r=slim(optimize(specFor(j.b,j.d,j.to,P),{goal:P.goal,O,w:W,metroPlay:P.metroPlay}),O);fresh[j.key]=r;done++;emit({phase:'box',done,total:todo,key:j.key,val:r})}
    opts.push(Object.assign({},r,{key:j.key,group:j.b.id,from:j.d.name,evolve:j.to.name!==j.d.name,nfe:!j.to.fe}))}
  // members kept exactly as the user set them
  const fixed=(P.fixed||[]).map((f,i)=>{const d=DX.get(idn(f.species));if(!d)return null;
    const ev=Object.fromEntries(ST.map(s=>[s,+(f.ev&&f.ev[s])||0])),iv=Object.fromEntries(ST.map(s=>[s,f.iv&&f.iv[s]!=null?+f.iv[s]:31]));
    const r=slim(evalFixed(d,iv,f.nature||'Hardy',f.ability||d.abilities[0],f.item||'None',ev,(f.moves||[]).filter(Boolean),P.goal,O,W,P.metroPlay),O);
    return Object.assign(r,{key:'F|'+i,group:f.boxId||('fixed:'+i),fixed:true,slot:f.slot,from:d.name})}).filter(Boolean);
  // ----- team -----
  const locked=[...fixed.map(f=>f.group),...(P.box||[]).filter(b=>b.lock&&!fixed.some(f=>f.group===b.id)).map(b=>b.id)];
  if(P.ditto){const ds=opts.filter(o=>idn(o.species)==='ditto').sort((a,b)=>b.solo-a.solo);if(ds.length&&!ds.some(o=>locked.includes(o.group)))locked.push(ds[0].group)}
  const size=P.fill===false?Math.min(6,fixed.length):6;
  // a box Pokémon the user set by hand is only on the team as they set it
  const fixedGroups=new Set(fixed.map(f=>f.group));
  let team=size?pickTeam([...fixed,...opts.filter(o=>!fixedGroups.has(o.group))],locked.slice(0,6),W,O,size):[];
  const value0=teamValue(team,W,O);
  // ----- tune each member around its teammates; keep a change only if the whole team gets better -----
  const byKey=new Map(jobs.map(j=>[j.key,j]));
  for(let i=0;i<team.length;i++){
    const m=team[i],job=byKey.get(m.key);if(!job)continue;
    const mates=team.filter((x,y)=>y!==i).map(x=>x.key).sort().join(',');
    const tkey='T|'+m.key+'|'+mates;let r=got(tkey)||fresh[tkey];
    if(!r){await tick();emit({phase:'team',done:i,total:team.length,name:m.species});
      const oth=othersOf(team,i,O);
      r=slim(optimize(specFor(job.b,job.d,job.to,P),{goal:P.goal,O,w:W,metroPlay:P.metroPlay,others:oth}),O);fresh[tkey]=r;emit({phase:'team',done:i+1,total:team.length,key:tkey,val:r})}
    const cand=Object.assign({},r,{key:m.key,group:m.group,from:m.from,evolve:m.evolve,nfe:m.nfe,tuned:true});
    const t2=team.slice();t2[i]=cand;
    if(teamValue(t2,W,O)>teamValue(team,W,O)+1e-5)team=t2;
  }
  const value=teamValue(team,W,O);
  emit({phase:'teamdone',team,value});
  // ----- what to catch -----
  emit({phase:'catch',done:0,total:1});await tick();
  const owned=new Set(opts.map(o=>o.species));
  const pool=await catchPool(P,O,W,emit,tick,owned);
  const lockedSet=new Set(locked);
  const catchList=[];
  for(const c of pool){if(owned.has(c.species))continue;const g=swapGain(team,Object.assign({},c,{group:'catch:'+c.species}),W,O,lockedSet);if(g.gain>.001)catchList.push(Object.assign({},c,{gain:g.gain,replaces:g.slot>=0?team[g.slot].species:null,replacesGroup:g.slot>=0?team[g.slot].group:null}))}
  catchList.sort((a,b)=>b.gain-a.gain);
  // a better copy of something you already have
  const better={};
  const bySpecies=new Map(pool.map(c=>[c.species,c]));
  for(const b of P.box||[]){const mine=opts.filter(o=>o.group===b.id).sort((x,y)=>y.solo-x.solo)[0];if(!mine)continue;const c=bySpecies.get(mine.species);if(c&&c.solo-mine.solo>=.04)better[b.id]={species:c.species,nature:c.nature,solo:c.solo,gain:c.solo-mine.solo,base:c.base}}
  // ranking of every option for the box tab
  emit({phase:'done',done:1,total:1});
  const used=[...jobs.map(j=>j.key),...team.filter(m=>m.tuned).map(m=>'T|'+m.key+'|'+team.filter(x=>x!==m).map(x=>x.key).sort().join(','))];
  return{goal:P.goal,options:opts,team,value,value0,catchList:catchList.slice(0,12),better,fresh,used,ms:Date.now()-t0,opponents:O.length};
}
// optimize one Pokémon (the editor's button). P: {goal, metroPlay, metronome, member:{species,nature,ability,iv,item,moves,lockNat,lockAb,fromSpecies}, mates:[results]}
function optimizeOne(P){
  const O=oppSet(PIPE_LV,P.goal),W=Float32Array.from(O,o=>o.w);const m=P.member;const d=DX.get(idn(m.species));if(!d)return null;
  const from=DX.get(idn(m.fromSpecies||m.species))||d;
  const known=new Set((m.known||m.moves||[]).filter(Boolean).map(n=>{const x=MV.get(idn(n));return x?x.name:n}));
  const spec={d,lv:PIPE_LV,iv:Object.fromEntries(ST.map(s=>[s,m.iv&&m.iv[s]!=null?+m.iv[s]:31])),nature:m.nature||'Hardy',natLock:!!m.lockNat,ab:m.ability||d.abilities[0],abLock:!!m.lockAb,item:m.item||'None',known,egg:!!m.egg,metronome:!!P.metronome};
  if(!spec.abLock)spec.abList=d.abilities;
  const mates=(P.mates||[]).map(x=>{if(!x)return null;if(x.arr0)return typeof x.arr0==='string'?unpack(x):x;const e=DX.get(idn(x.species));if(!e)return null;
    const ev=Object.fromEntries(ST.map(s=>[s,+(x.ev&&x.ev[s])||0])),iv=Object.fromEntries(ST.map(s=>[s,x.iv&&x.iv[s]!=null?+x.iv[s]:31]));
    return Object.assign(evalFixed(e,iv,x.nature||'Hardy',x.ability||e.abilities[0],x.item||'None',ev,(x.moves||[]).filter(Boolean),P.goal,O,W,P.metroPlay),{moves:(x.moves||[]).filter(Boolean)})}).filter(Boolean);
  const oth=mates.length?othersOf(mates,-1,O):null;
  return slim(optimize(spec,{goal:P.goal,O,w:W,metroPlay:P.metroPlay,others:oth}),O);
}
// localStorage form: arrays as base64 bytes (0..250)
function pack(r){const q=a=>{const u=new Uint8Array(a.length);for(let i=0;i<a.length;i++)u[i]=Math.round(Math.max(0,Math.min(1,a[i]))*250);let s='';for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s)};
  const o=Object.assign({},r);o.arr0=q(r.arr0);o.arrH=r.arrH===r.arr0?'=':q(r.arrH);return o}
function unpack(o){const dq=s=>{const b=atob(s),f=new Float32Array(b.length);for(let i=0;i<b.length;i++)f[i]=b.charCodeAt(i)/250;return f};
  const r=Object.assign({},o);r.arr0=dq(o.arr0);r.arrH=o.arrH==='='?r.arr0:dq(o.arrH);return r}
Object.assign(ENG,{optimizeOne,pack,unpack,catchPool,catchRows,evalFixed,rootOf,optKey,specFor,PREVO});
