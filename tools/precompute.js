// Precomputes the best set of every candidate species (IVs 20, free nature, normal abilities, no egg moves)
// for the "what to catch" list. Usage: node precompute.js pvp|pve out.txt [nometro] [avoid=Dark,Fairy,Psychic]
const C=require('./core.js');const E=C.ENG;
const args=process.argv.slice(2),goal=args[0],out=args[1],noMetro=args.includes('nometro');
const avArg=args.find(a=>a.startsWith('avoid=')),avoid=avArg?new Set(avArg.slice(6).split(',').filter(Boolean)):null;
const O=E.oppSet(50,goal),W=Float32Array.from(O,o=>o.w);
const IV={hp:20,atk:20,def:20,spa:20,spd:20,spe:20};
const list=E.POOL.filter(d=>(d.fe||E.bulkyNFE(d))&&d.learn.size>2&&(!noMetro||d.learn.has('Metronome')));
const rows=[];const t0=Date.now();
list.forEach((d,i)=>{
  const abList=d.ab0.length?d.ab0:d.abilities;
  const r=E.optimize({d,lv:50,iv:IV,natLock:false,abLock:false,abList,item:'None',known:new Set(),egg:false,metronome:!noMetro,avoid},{goal,O,w:W,metroPlay:.25});
  rows.push([d.name,r.nature,r.ability,r.item,E.ST.map(s=>r.ev[s]).join('.'),r.moves.join('/'),(r.solo*1000|0)].join('|'));
  if(i%20===0)console.error(goal,i,'/',list.length,d.name,((Date.now()-t0)/1000).toFixed(0)+'s');
});
require('fs').writeFileSync(out,rows.join(';\n'));
console.error('done',goal,rows.length,((Date.now()-t0)/1000).toFixed(0)+'s');
