// results for the Pokémon from the screenshots at the default settings, so the first visit is instant
const fs=require('fs');const C=require('./core.js');const E=C.ENG;const box=require('./seedbox.js')(E);
const heavy=r=>{const o=Object.assign({},r);delete o.c;delete o.kinds;delete o.spec;delete o.arr;return o};
(async()=>{const out={};
  for(const goal of ['pvp','pve']){const t=Date.now();
    const P={goal,metroPlay:.25,metronome:true,ditto:true,avoid:['Psychic','Dark','Fairy'],box:box.map(b=>({id:b.id,species:b.species,nature:b.nature,ability:b.ability,iv:b.iv,moves:b.moves||[],item:b.item||'',lock:false})),fixed:[],fill:true,cache:{}};
    const R=await E.run(P,m=>{if(m.val)out[m.key]=E.pack(heavy(m.val))});
    console.log(goal,R.team.map(t=>t.species+(t.tuned?'*':'')).join(', '),'value',R.value.toFixed(3),Object.keys(out).length,'entries',((Date.now()-t)/1000).toFixed(0)+'s')}
  fs.writeFileSync(require('path').join(__dirname,'seed_cache.json'),JSON.stringify(out));console.log('bytes',JSON.stringify(out).length)})();
