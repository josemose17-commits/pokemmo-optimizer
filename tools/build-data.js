// Builds data.js for the PokeMMO optimizer from Pokémon Showdown's public data.
// usage: node build.js <data dir> <out file>
const fs=require('fs'),D=process.argv[2];
const dex=JSON.parse(fs.readFileSync(D+'/pokedex.json')),mv=JSON.parse(fs.readFileSync(D+'/moves.json')),ls=JSON.parse(fs.readFileSync(D+'/learnsets.json'));
const toId=s=>String(s).toLowerCase().replace(/[^a-z0-9]/g,'');
// parse the older-generation override blocks without evaluating them
function blocks(src){const out={};const re=/^\t(\w+): \{\n([\s\S]*?)^\t\},/gm;let m;while(m=re.exec(src))out[m[1]]=m[2];return out}
const G=[8,7,6,5];const d5s=G.map(g=>blocks(fs.readFileSync(D+'/gen'+g+'dex.ts','utf8'))),m5s=G.map(g=>blocks(fs.readFileSync(D+'/gen'+g+'moves.ts','utf8')));
const keepForme=new Set(['Attack','Defense','Speed','Sandy','Trash','Heat','Wash','Frost','Fan','Mow','Sky','Blue-Striped','Zen','Therian','Black','White','Resolute','Pirouette','Sunny','Rainy','Snowy','Origin']);

// ---------- moves ----------
const M=[];
for(const[id,m]of Object.entries(mv)){
  if(!(m.num>0&&m.num<=559)||m.isZ||m.isMax||id==='struggle')continue;
  let bp=m.basePower,type=m.type,acc=m.accuracy,cat=m.category,prio=m.priority||0;
  for(const m5 of m5s){const o=m5[id];
    if(o){let x=o.match(/^\t\tbasePower: (\d+)/m);if(x)bp=+x[1];x=o.match(/^\t\ttype: "(\w+)"/m);if(x)type=x[1];x=o.match(/^\t\taccuracy: (\d+|true)/m);if(x)acc=x[1]==='true'?true:+x[1];x=o.match(/^\t\tcategory: "(\w+)"/m);if(x)cat=x[1];x=o.match(/^\t\tpriority: (-?\d+)/m);if(x)prio=+x[1];}}
  if(type==='Fairy')continue; // no Fairy moves in Gen 5
  const f=m.flags||{};let fl='';
  if(f.contact)fl+='c';if(f.punch)fl+='p';if(f.sound)fl+='k';if(f.charge)fl+='q';if(f.recharge)fl+='r';if(f.bullet)fl+='b';
  if(m.critRatio===2)fl+='h';if(m.willCrit)fl+='H';if(m.selfdestruct)fl+='x';if(m.selfSwitch)fl+='u';if(m.forceSwitch)fl+='f';
  if(m.self&&m.self.volatileStatus==='lockedmove')fl+='l';if(m.ohko)fl+='o';if(m.basePowerCallback)fl+='v';if(m.stallingMove)fl+='z';if(m.callsMove)fl+='m';if(f.metronome)fl+='N';
  const sec=m.secondary?[m.secondary]:m.secondaries||[];if(sec.length)fl+='s';
  const e={};
  if(m.recoil)e.rc=+(m.recoil[0]/m.recoil[1]).toFixed(3);
  if(m.drain)e.dr=+(m.drain[0]/m.drain[1]).toFixed(3);
  if(m.heal)e.hl=+(m.heal[0]/m.heal[1]).toFixed(3);
  if(/^(moonlight|synthesis|morningsun)$/.test(id))e.hl=.5;
  if(m.damage)e.dmg=m.damage;
  if(m.multihit)e.mh=Array.isArray(m.multihit)?m.multihit.join('-'):m.multihit;
  if(m.self&&m.self.boosts)e.sb=m.self.boosts;
  if(m.boosts&&m.target==='self'||m.boosts&&m.target==='adjacentAllyOrSelf')e.sb=m.boosts;
  else if(m.boosts)e.tb=m.boosts;
  if(m.status)e.st=m.status;
  if(m.volatileStatus)e.vs=m.volatileStatus;
  if(m.sideCondition)e.sc=m.sideCondition;
  if(m.weather)e.wt=m.weather;
  if(m.pseudoWeather)e.pw=m.pseudoWeather;
  if(m.slotCondition)e.slot=m.slotCondition;
  for(const s of sec){
    if(s.status)e.ss=[s.status,s.chance||100];
    if(s.volatileStatus==='flinch')e.fl=s.chance||100;
    if(s.volatileStatus==='confusion')e.cf=s.chance||100;
    if(s.self&&s.self.boosts)e.hb=[s.self.boosts,s.chance||100];
    if(s.boosts)e.td=[s.boosts,s.chance||100];
  }
  if(cat==='Status')bp=0;
  M.push([m.name,type,cat==='Status'?'X':cat[0],bp,acc===true?0:acc,e.mh||0,prio,fl,e]);
}
M.sort((a,b)=>a[0].localeCompare(b[0]));
const MI=new Map(M.map((m,i)=>[toId(m[0]),i]));

// ---------- Pokémon ----------
const P=[];
for(const[id,p]of Object.entries(dex)){
  if(!(p.num>0&&p.num<=649))continue;
  if(p.forme&&!keepForme.has(p.forme))continue;
  if(p.forme==='Origin'&&p.baseSpecies!=='Giratina')continue;
  if(p.isNonstandard==='CAP')continue;
  let types=p.types.slice(),bs={...p.baseStats},ab={...p.abilities};
  for(const d5 of d5s){const o=d5[id];
    if(o){let t=o.match(/types: \[([^\]]*)\]/);if(t)types=t[1].split(',').map(s=>s.trim().replace(/["']/g,'')).filter(Boolean);
      let b=o.match(/baseStats: \{([^}]*)\}/);if(b)for(const kv of b[1].split(',')){const[k,v]=kv.split(':').map(s=>s.trim());if(k)bs[k]=+v}
      let a=o.match(/abilities: \{([^}]*)\}/);if(a){ab={};for(const x of a[1].matchAll(/(\w+): ["']([^"']+)["']/g))ab[x[1]]=x[2]}}}
  if(types.includes('Fairy'))console.error('fairy left',p.name,types);
  const evos=(p.evos||[]).filter(e=>{const q=dex[toId(e)];return q&&q.num<=649});
  const fe=evos.length?0:1;
  const lg=[...(p.tags||[]),...((p.baseSpecies&&dex[toId(p.baseSpecies)]||{}).tags||[])].some(x=>/Legendary|Mythical/.test(x))?1:0;
  // learnset: Gen 3-5 level-up, TM, tutor and egg sources (events and Dream World left out)
  const src={};const add=sid=>{const L=ls[sid]&&ls[sid].learnset;if(!L)return;for(const[m,arr]of Object.entries(L))for(const s of arr){const g=+s[0],t=s[1];if(g<3||g>5||!'LMTE'.includes(t))continue;const k=t==='L'&&g<5?'O':t;(src[m]=src[m]||new Set()).add(k)}};
  add(id);if(p.changesFrom||p.baseSpecies&&p.forme)add(toId(p.changesFrom||p.baseSpecies));
  let q=p,seen=0;while(q&&q.prevo&&seen++<4){const pid=toId(q.prevo);add(pid);q=dex[pid]}
  if(p.baseSpecies&&p.forme){let b=dex[toId(p.baseSpecies)];while(b&&b.prevo&&seen++<8){const pid=toId(b.prevo);add(pid);b=dex[pid]}}
  const formMove={'Rotom-Heat':'overheat','Rotom-Wash':'hydropump','Rotom-Frost':'blizzard','Rotom-Fan':'airslash','Rotom-Mow':'leafstorm'}[p.name];
  if(formMove)(src[formMove]=src[formMove]||new Set()).add('L');
  const learn=[];for(const[m,set]of Object.entries(src)){const i=MI.get(m);if(i==null)continue;const k=['L','M','T','O','E'].find(x=>set.has(x));learn.push([i,k])}
  learn.sort((a,b)=>a[0]-b[0]);
  const abl=[ab[0],ab[1]].filter(Boolean),hid=ab.H&&!abl.includes(ab.H)?ab.H:'';
  P.push([p.name,types[0],types[1]||'',bs.hp,bs.atk,bs.def,bs.spa,bs.spd,bs.spe,[...new Set(abl)].join('|')+(hid?'|*'+hid:''),fe,lg,learn.map(([i,k])=>i.toString(36)+k).join(''),evos.join('|'),p.weightkg||0]);
}
P.sort((a,b)=>a[0].localeCompare(b[0]));
fs.writeFileSync(process.argv[3],'const DEX='+JSON.stringify(P)+';\nconst MOVES='+JSON.stringify(M)+';\nconst TYPES=["Normal","Fire","Water","Electric","Grass","Ice","Fighting","Poison","Ground","Flying","Psychic","Bug","Rock","Ghost","Dragon","Dark","Steel"];\n');
console.log(P.length,'Pokémon,',M.length,'moves,',M.filter(m=>m[2]==='X').length,'status');
