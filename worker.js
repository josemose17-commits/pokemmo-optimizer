// Runs the optimizer off the page so the page stays responsive.
importScripts('data.js','engine.js');
// results go back without their per-opponent arrays, except new ones for the page's cache (packed)
const lite=r=>{if(!r)return r;const o=Object.assign({},r);delete o.arr0;delete o.arrH;delete o.arr;delete o.c;delete o.kinds;delete o.spec;return o};
onmessage=async e=>{
  const{id,type,P}=e.data;
  try{
    let R;
    if(type==='run'){
      R=await ENGINE.run(P,m=>{if(m.val){m.val=ENGINE.pack(lite2(m.val))}if(m.team)m.team=m.team.map(lite);postMessage({id,type:'progress',m})});
      R=Object.assign({},R,{options:R.options.map(lite),team:R.team.map(lite),catchList:R.catchList.map(lite),fresh:null});
    }
    else if(type==='one')R=lite(ENGINE.optimizeOne(P));
    else R='ready';
    postMessage({id,type:'result',R});
  }catch(err){postMessage({id,type:'error',msg:String(err&&err.stack||err)})}
};
// keep the arrays (for the cache) but drop the heavy objects
function lite2(r){const o=Object.assign({},r);delete o.c;delete o.kinds;delete o.spec;delete o.arr;return o}
