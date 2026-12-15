// ---------- optimizer ----------
const ROLES=['Auto','Physical sweeper','Special sweeper','Mixed attacker','Bulky physical attacker','Bulky special attacker','Physical wall','Special wall'];
// moves that are bad picks in a normal set: 0 = never, below 1 = penalised
const AV={'Hyper Beam':0,'Giga Impact':0,'Blast Burn':0,'Hydro Cannon':0,'Frenzy Plant':0,'Roar of Time':0,'Rock Wrecker':0,'Explosion':0,'Self-Destruct':0,'Focus Punch':.3,'Dream Eater':0,'Synchronoise':0,'Last Resort':0,'Future Sight':.3,'Doom Desire':.3,'Solar Beam':.4,'Sky Attack':.2,'Razor Wind':.1,'Skull Bash':.2,'Dig':.6,'Fly':.6,'Dive':.6,'Bounce':.6,'Shadow Force':.7,'Snore':0,'Spit Up':0,'Natural Gift':0,'Fling':0,'Hidden Power':0,'Struggle':0,'Uproar':.6,'Feint':.2,'Fake Out':.3,'Rollout':.3,'Ice Ball':.3,'Thrash':.9,'Petal Dance':.9,'Outrage':.95,'Overheat':.85,'Draco Meteor':.9,'Leaf Storm':.85,'Psycho Boost':.9,'Superpower':.95,'Hammer Arm':.95,'Round':.6,'Echoed Voice':.6,'Pursuit':.7,'Retaliate':.8,'Rage':.3,'Magnitude':.4,'Smelling Salts':.5,'Wake-Up Slap':.5,'Secret Power':.8,'Sky Drop':.5,'Freeze Shock':.2,'Ice Burn':.2,'Facade':.8,'Avalanche':.7,'Revenge':.7,'Assurance':.8,'Venoshock':.8,'Hex':.7,'Water Spout':.85,'Eruption':.85,'Head Smash':.9,'Double-Edge':.9,'Take Down':.8,'Submission':.8,'Jump Kick':.85,'High Jump Kick':.9,'Dynamic Punch':.8,'Zap Cannon':.8,'Inferno':.8,'Spark':.95,'Steamroller':.95,'Bide':0,'Sucker Punch':.9,'Belch':0,'Dragon Rage':0,'Sonic Boom':0};
const ABS={'Huge Power':10,'Pure Power':10,'Speed Boost':9,'Adaptability':8,'Magic Guard':7,'Multiscale':7,'Regenerator':7,'Intimidate':7,'Levitate':7,'Moxie':6,'Tinted Lens':6,'Drought':6,'Drizzle':6,'Poison Heal':6,'Technician':5,'Skill Link':5,'Sand Stream':5,'Serene Grace':5,'Natural Cure':5,'Thick Fat':5,'Unaware':5,'Sheer Force':5,'Prankster':4,'Download':4,'Mold Breaker':4,'No Guard':4,'Guts':4,'Iron Fist':4,'Sturdy':4,'Flash Fire':4,'Water Absorb':4,'Volt Absorb':4,'Storm Drain':4,'Sap Sipper':4,'Lightning Rod':4,'Motor Drive':4,'Filter':4,'Solid Rock':4,'Snow Warning':4,'Reckless':4,'Rock Head':4,'Analytic':3,'Contrary':3,'Marvel Scale':3,'Swift Swim':3,'Chlorophyll':3,'Sand Rush':3,'Sand Force':3,'Rough Skin':3,'Iron Barbs':3,'Flame Body':3,'Compound Eyes':3,'Simple':3,'Static':2,'Pressure':2,'Synchronize':1,'Truant':-20,'Competitive':5,'Imposter':8,'Anger Point':2,'Keen Eye':1,'Damp':1,'Own Tempo':2,'Sticky Hold':1,'Lightning Rod':4,'Torrent':3,'Blaze':3,'Overgrow':3,'Swarm':3,'Slow Start':-20,'Defeatist':-5,'Klutz':-5,'Stall':-5};
const DEFAB=new Set(['Levitate','Regenerator','Natural Cure','Intimidate','Multiscale','Thick Fat','Magic Guard','Unaware','Poison Heal','Filter','Solid Rock','Sturdy','Water Absorb','Volt Absorb','Flash Fire']);
const POOL=[...DX.values()].filter(d=>d.fe&&!d.lg);
const hitsOf=(mv,ab)=>!mv.hits?1:String(mv.hits).includes('-')?(ab==='Skill Link'?5:3):+mv.hits;
const oppCache={};
function oppFor(lv){
  return oppCache[lv]||(oppCache[lv]=POOL.map(o=>({o,hp:stat(o.base.hp,'hp',31,0,lv,1),def:stat(o.base.def,'def',31,0,lv,1),spd:stat(o.base.spd,'spd',31,0,lv,1),spe:stat(o.base.spe,'spe',31,252,lv,1.1),ab:IMMUNE[o.abilities[0]]&&o.abilities.length===1?o.abilities[0]:''})));
}
// share of each opponent's HP one hit takes (capped at 1), for every opponent in the pool
function moveVals(mv,d,st,lv,ab){
  const opp=oppFor(lv),L=Math.floor(2*lv/5+2);
  let bp=mv.bp;if(ab==='Technician'&&bp<=60)bp*=1.5;
  bp*=hitsOf(mv,ab)*(mv.acc?Math.min(1,mv.acc/100*(ab==='Compound Eyes'?1.3:1)):1)*(AV[mv.name]??1);
  const ph=mv.cat==='Physical';let A=ph?st.atk:st.spa;if(ph&&(ab==='Huge Power'||ab==='Pure Power'))A*=2;
  const stab=d.types.includes(mv.type)?(ab==='Adaptability'?2:1.5):1;
  return opp.map(x=>{const e=defMult(mv.type,{types:x.o.types,ability:x.ab});if(!e)return 0;let f=(Math.floor(L*bp*A/(ph?x.def:x.spd)/50)+2)*stab*e*.925;if(ab==='Tinted Lens'&&e<1)f*=2;return Math.min(1,f/x.hp)});
}
function pickMoves(d,st,lv,ab,w){
  const cands=[...d.learn].map(mvOf).filter(mv=>mv&&(AV[mv.name]??1)>0);
  const V=cands.map(mv=>moveVals(mv,d,st,lv,ab));
  let best=w.map(()=>0);const chosen=[];
  for(let k=0;k<4&&k<cands.length;k++){
    let bi=-1,bv=-1;
    V.forEach((v,i)=>{if(chosen.includes(i))return;let s=0;for(let j=0;j<v.length;j++)s+=w[j]*(v[j]>best[j]?v[j]:best[j]);if(s>bv){bv=s;bi=i}});
    chosen.push(bi);best=best.map((b,j)=>Math.max(b,V[bi][j]));
  }
  const W=w.reduce((a,b)=>a+b,0)||1;
  return{moves:chosen.map(i=>cands[i].name),score:best.reduce((a,b,j)=>a+b*w[j],0)/W,best};
}
// weight opponents the rest of the team handles badly more heavily
function teamWeights(skip,lv){
  const opp=oppFor(lv),others=opp.map(()=>0);let any=false;
  S.team.forEach((m,i)=>{if(i===skip)return;const d=sp(m.species);if(!d)return;const st=stats(m);
    m.moves.map(mvOf).filter(Boolean).forEach(mv=>{any=true;moveVals(mv,d,st,m.lv,m.ability).forEach((v,j)=>{if(v>others[j])others[j]=v})})});
  return{w:others.map(o=>any?1.5-.5*o:1),any,others};
}
function roleFor(d,m){
  const adj=s=>d.base[s]+(m.iv[s]-31)/2;
  let A=adj('atk');if(d.abilities.some(a=>a==='Huge Power'||a==='Pure Power'))A*=2;
  const C=adj('spa'),Sp=adj('spe'),bulk=(adj('hp')+adj('def')+adj('spd'))/3,off=Math.max(A,C),phys=A>=C;
  const nn=m.lockNat&&m.nature&&NAT.find(n=>n[0]===m.nature);
  if(nn&&nn[1]){const k=nn[1];if(k==='def')return'Physical wall';if(k==='spd')return'Special wall';if(k==='atk')return Sp>=80?'Physical sweeper':'Bulky physical attacker';if(k==='spa')return Sp>=80?'Special sweeper':'Bulky special attacker';if(k==='spe')return phys?'Physical sweeper':'Special sweeper'}
  if(S.prefs.goal==='pve'||off>=100||off>=bulk+5)return Sp>=80?(phys?'Physical sweeper':'Special sweeper'):(phys?'Bulky physical attacker':'Bulky special attacker');
  return adj('def')>=adj('spd')?'Physical wall':'Special wall';
}
function buildFor(role,d,m){
  const pve=S.prefs.goal==='pve',phys=d.base.atk+(m.iv.atk-31)/2>=d.base.spa+(m.iv.spa-31)/2,low=d.base.def<d.base.spd?'def':'spd';
  return{
    'Physical sweeper':{n:pve?'Adamant':'Jolly',ev:{atk:252,spe:252,hp:4},it:pve?'Choice Band':'Life Orb'},
    'Special sweeper':{n:pve?'Modest':'Timid',ev:{spa:252,spe:252,hp:4},it:pve?'Choice Specs':'Life Orb'},
    'Mixed attacker':{n:low==='def'?'Hasty':'Naive',ev:{atk:128,spa:128,spe:252},it:'Life Orb'},
    'Bulky physical attacker':{n:'Adamant',ev:{hp:252,atk:252,[low]:4},it:pve?'Choice Band':'Leftovers'},
    'Bulky special attacker':{n:'Modest',ev:{hp:252,spa:252,[low]:4},it:pve?'Choice Specs':'Leftovers'},
    'Physical wall':{n:phys?'Impish':'Bold',ev:{hp:252,def:252,spd:4},it:'Leftovers'},
    'Special wall':{n:phys?'Careful':'Calm',ev:{hp:252,spd:252,def:4},it:'Leftovers'}}[role];
}
function optimizeMember(i){
  const m=S.team[i];if(!sp(m.species))return;return optimizeM(m,teamWeights(i,m.lv));
}
function optimizeM(m,tw){
  const d=sp(m.species);if(!d)return;
  const auto=!m.role||m.role==='Auto',role=auto?roleFor(d,m):m.role,b=buildFor(role,d,m);
  const keepNat=m.lockNat&&m.nature;if(!keepNat)m.nature=b.n;m.ev=Object.assign({hp:0,atk:0,def:0,spa:0,spd:0,spe:0},b.ev);m.item=b.it;
  if(/^(Marowak|Cubone)$/.test(d.name))m.item='Thick Club';else if(d.name==='Farfetch’d')m.item='Stick';else if(d.name==='Pikachu')m.item='Light Ball';
  const st=Object.assign({},stats(m)),wall=role.includes('wall');
  if(m.item==='Thick Club'&&/^(Marowak|Cubone)$/.test(d.name))st.atk*=2;
  let best=null;
  for(const ab of(m.lockAb&&m.ability?[m.ability]:d.abilities)){const r=pickMoves(d,st,m.lv,ab,tw.w);const tot=r.score+(ABS[ab]??2)/100*(wall&&DEFAB.has(ab)?2:1);if(!best||tot>best.tot)best={...r,ab,tot}}
  m.ability=best.ab;m.moves=[...best.moves,'','','',''].slice(0,4);
  // explanation
  const opp=oppFor(m.lv),n=opp.length;
  const avg=best.best.reduce((a,b)=>a+b,0)/n*100;
  const mvs=best.moves.map(mvOf);
  const neutral=opp.filter(x=>mvs.some(mv=>defMult(mv.type,{types:x.o.types,ability:x.ab})>=1)).length;
  const fast=role.includes('sweeper')||role==='Mixed attacker'?opp.filter(x=>x.spe<st.spe).length:null;
  const evTxt=ST.filter(s=>m.ev[s]).map(s=>`${m.ev[s]} ${SL[s]}`).join(' / ');
  const lowIv=ST.filter(s=>m.ev[s]>=128&&m.iv[s]<25);
  let h=`<p><b>${esc(role)}</b>${auto?' (picked from its stats'+(lowIv.length||ST.some(s=>m.iv[s]<31)?' and your IVs':'')+(S.prefs.goal==='pve'?', for PvE':'')+')':''}: ${esc(m.nature)}, ${evTxt}, ${esc(m.item)}, ${esc(m.ability)}.</p>`;
  h+=`<p>These moves take ${avg.toFixed(0)}% of a fully evolved Pokémon's HP per hit on average and hit ${Math.round(neutral/n*100)}% of the ${n} for neutral damage or better.${fast!=null?` Outspeeds ${Math.round(fast/n*100)}% of them even when they run max Speed.`:''}</p>`;
  if(tw.any){const helped=opp.filter((x,j)=>tw.others[j]<.35&&best.best[j]>=.5).length;if(helped)h+=`<p>Moves lean toward Pokémon the rest of your team hits poorly: this set does at least half their HP to ${helped} of them.</p>`}
  if(lowIv.length)h+=`<p class="badt">Your ${lowIv.map(s=>`${SL[s]} IV of ${m.iv[s]}`).join(' and ')} costs about ${lowIv.map(s=>Math.round((31-m.iv[s])*m.lv/100))[0]} points; breeding a better one helps.</p>`;
  if(keepNat&&m.nature!==b.n)h+=`<p>Kept your Pokémon's ${esc(m.nature)} nature; a new one would be ${esc(b.n)}.</p>`;
  if(wall)h+='<p class="note">Walls usually run status moves such as Toxic, Recover or Will-O-Wisp in two slots. This only picks attacks, so swap two in yourself.</p>';
  m.why=h;
  return{score:best.score,arr:best.best};
}
$('optOne').addEventListener('click',()=>{snap();optimizeMember(S.sel);drawEditor();changed()});
$('optTeam').addEventListener('click',()=>{snap();S.team.forEach((m,i)=>optimizeMember(i));S.team.forEach((m,i)=>optimizeMember(i));drawEditor();changed()});
$('role').addEventListener('change',()=>{cur().role=$('role').value;save()});
$('lockNat').addEventListener('change',()=>{const m=cur();m.lockNat=m.lockAb=$('lockNat').checked;save()});

// ---------- your box and teammate finder ----------
const parseOwned=()=>({ok:new Set(S.box.map(b=>b.species)),bad:[]});
$('goal').value=S.prefs.goal;$('ownedOnly').checked=S.prefs.ownedOnly;
$('goal').addEventListener('change',()=>{S.prefs.goal=$('goal').value;save()});
$('ownedOnly').addEventListener('change',()=>{S.prefs.ownedOnly=$('ownedOnly').checked;save();drawSugs()});
const bestDefAb=d=>d.abilities.find(a=>IMMUNE[a])||d.abilities[0];
let sugList=[];
function drawSugs(){
  const own=parseOwned();
  $('ownedNote').innerHTML=buildMsg||(S.box.length?`You have ${S.box.length} Pokémon saved in <a href="#box">My Pokémon</a>.`:`Save the Pokémon you own in <a href="#box">My Pokémon</a> to build teams from them.`);
  const mem=S.team.filter(m=>sp(m.species)),mons=mem.map(m=>({...sp(m.species),ability:m.ability}));
  const weak={};TYPES.forEach(t=>weak[t]=mons.reduce((a,m)=>{const v=defMult(t,m);return a+(v>1?1:v<1?-1:0)},0));
  const mt=[...new Set(mem.flatMap(m=>m.moves.map(mvOf).filter(Boolean).map(x=>x.type)))];
  const gaps=TYPES.filter(t=>!mt.some(a=>(CH[a][t]??1)>1));
  const only=S.prefs.ownedOnly&&own.ok.size,onTeam=new Set(mons.map(m=>m.name));
  const pool=[...DX.values()].filter(d=>(only?own.ok.has(d.name):d.fe&&!d.lg)&&!onTeam.has(d.name));
  sugList=pool.map(d=>{let s=0;const rs=[],im=[],cv=[],wk=[];const ab=bestDefAb(d);
    TYPES.forEach(t=>{if(weak[t]<=0)return;const v=defMult(t,{types:d.types,ability:ab});if(v===0){s+=weak[t]*1.5;im.push(t)}else if(v<1){s+=weak[t];rs.push(t)}else if(v>1){s-=weak[t];wk.push(t)}});
    gaps.forEach(t=>{if(d.types.some(a=>(CH[a][t]??1)>1)){s+=.8;cv.push(t)}});
    s+=ST.reduce((a,k)=>a+d.base[k],0)/120;
    return{d,s,rs,im,cv,wk,ab}}).sort((a,b)=>b.s-a.s).slice(0,8);
  const wt=TYPES.filter(t=>weak[t]>0).sort((a,b)=>weak[b]-weak[a]);
  $('sugSub').textContent=(S.prefs.ownedOnly&&!own.ok.size?'Save your Pokémon in the My Pokémon tab to limit these to what you own. ':'')+(mons.length?`Ranked by how well they cover your team's weak spots${wt.length?` (${wt.map(t=>`${t} ×${weak[t]}`).join(', ')})`:''} and the types your moves can't hit hard${gaps.length?` (${gaps.join(', ')})`:''}, plus overall stats.`:'Add Pokémon to your team to get suggestions that patch its weak spots.')+(only?' Only Pokémon you own are shown.':' Fully evolved, non-legendary Pokémon.');
  const full=S.team.every(m=>sp(m.species)),tgt=full?sp(cur().species)?.name:null;
  $('sugs').innerHTML=sugList.length?sugList.map((r,i)=>`<div class="panel sug"><b>${esc(r.d.name)}</b><span class="chips">${r.d.types.map(chip).join('')}</span><ul>${r.im.length?`<li>Immune to ${r.im.join(', ')}${r.ab&&IMMUNE[r.ab]?` (${esc(r.ab)})`:''}</li>`:''}${r.rs.length?`<li>Resists ${r.rs.join(', ')}</li>`:''}${r.cv.length?`<li>STAB hits ${r.cv.join(', ')} super effectively</li>`:''}${r.wk.length?`<li class="badt">Also weak to ${r.wk.join(', ')}</li>`:''}${!r.im.length&&!r.rs.length&&!r.cv.length?`<li>Strong stats (${ST.reduce((a,k)=>a+r.d.base[k],0)} total); patches no weak spot</li>`:''}</ul><button type="button" data-sug="${i}">${full?`Replace ${esc(tgt)}`:'Add and optimize'}</button></div>`).join(''):'<p class="note">No matches. Save more Pokémon in My Pokémon, or untick "Only use my Pokémon".</p>';
}
$('sugs').addEventListener('click',e=>{const i=e.target.dataset.sug;if(i==null)return;snap();let slot=S.team.findIndex(m=>!sp(m.species));if(slot<0)slot=S.sel;const nm=sugList[+i].d.name,bx=S.box.filter(x=>x.species===nm).sort((a,c)=>ivSum(c)-ivSum(a))[0];const b=bx?fromBox(bx):blank();if(!bx){b.species=nm;b.lv=S.team[slot].lv||50}b.role='Auto';S.team[slot]=b;S.sel=slot;optimizeMember(slot);save();drawAll();changed();$('editor').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})});
