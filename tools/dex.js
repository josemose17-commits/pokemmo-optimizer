const idn=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
// learn sources: L level-up (Gen 5), M TM, T tutor, O older level-up only, E egg only
const DX=new Map(DEX.map(p=>{const ab=p[9].split('|'),src=new Map();(p[12].match(/[0-9a-z]+[LMTOE]/g)||[]).forEach(x=>src.set(MOVES[parseInt(x.slice(0,-1),36)][0],x.slice(-1)));
  return[idn(p[0]),{name:p[0],types:[p[1],p[2]].filter(Boolean),base:{hp:p[3],atk:p[4],def:p[5],spa:p[6],spd:p[7],spe:p[8]},abilities:ab.map(a=>a.replace('*','')),ab0:ab.filter(a=>a[0]!=='*'),ha:(ab.find(a=>a[0]==='*')||'').slice(1),fe:p[10],lg:p[11],src,learn:new Set(src.keys()),evos:p[13]?p[13].split('|'):[],wt:p[14]||1}]}));
const MV=new Map(MOVES.map(m=>[idn(m[0]),{name:m[0],type:m[1],cat:m[2]==='P'?'Physical':m[2]==='S'?'Special':'Status',bp:m[3],acc:m[4],hits:m[5],prio:m[6],fl:m[7],e:m[8]}]));
