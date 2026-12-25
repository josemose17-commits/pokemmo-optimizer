// ---------- my Pokémon: helpers ----------
const zero=()=>({hp:0,atk:0,def:0,spa:0,spd:0,spe:0}),full=()=>({hp:31,atk:31,def:31,spa:31,spd:31,spe:31});
const pct=x=>Math.round(x*100)+'%';
const an=w=>/^[aeiou]/i.test(w||'')?'an':'a';
const rate=x=>Math.round(x*100);
const EXTRA_AB=['Competitive','Gale Wings','Protean','Magician','Bulletproof','Pickpocket','Strong Jaw','Tough Claws','Pixilate','Aerilate','Refrigerate','Fur Coat','Gooey','Sweet Veil','Cheek Pouch','Overcoat','Mega Launcher','Grass Pelt','Symbiosis','Flower Veil','Aroma Veil'];
const ALLAB=[...new Set([...[...DX.values()].flatMap(d=>d.abilities),...EXTRA_AB])].sort((a,b)=>b.length-a.length);
const canonAb=s=>{const k=idn(s);return k?ALLAB.find(a=>idn(a)===k)||String(s).trim():''};
const rootName=n=>{const d=sp(n);return d?ENGINE.rootOf(d).name:n};
const boxById=id=>S.box.find(b=>b.id===id);
const nameOf=b=>b?(b.note||b.species):'';
// tutor moves that PokeMMO now sells as TMs
const TM_NOW=new Set(['Mud-Slap','Psybeam','Confuse Ray','Poison Tail','Metal Claw','Swift','Icy Wind','Air Cutter','Night Shade','Foul Play','Seed Bomb','Iron Head','Gunk Shot','Iron Defense','Drill Run','Trick','Tailwind','Hyper Voice','Heat Wave','Earth Power','Outrage','Draco Meteor','Fire Punch','Ice Punch','Thunder Punch','Zen Headbutt','Helping Hand','Low Kick','Acid Spray','Headbutt','Self-Destruct','Superpower','Charge','Haze','Spite','Gravity','Knock Off','Bug Bite','Super Fang','Vacuum Wave','Uproar','Endeavor','Pain Split','Feather Dance','Metal Sound','Electroweb','Sing','Heal Block','Sky Attack','Comet Punch','Storm Throw','Ancient Power','Discharge','Dual Chop','Fake Out','Magnet Bomb','Poison Fang','Night Slash','Shadow Punch','Petal Dance','Sheer Cold','Double Hit','Circle Throw','Ominous Wind']);
const srcTxt=(n,l,known)=>known?'already knows it':l==='L'?'level up':l==='M'?'TM':l==='T'?(TM_NOW.has(n)?'TM':'move tutor'):l==='O'?'level up in older games':l==='E'?'egg move':'';
const evTxt=ev=>ST.filter(s=>ev&&ev[s]).map(s=>`${ev[s]} ${SL[s]}`).join(' / ')||'none';

// ----- paste parser: "Nick (Species) Lv50 Jolly Ability 31/31/31/31/31/31 EVs 0/252/0/0/4/252 @ Item | Move, Move"
const six=/(\d{1,3})\s*[\/,\s]\s*(\d{1,3})\s*[\/,\s]\s*(\d{1,3})\s*[\/,\s]\s*(\d{1,3})\s*[\/,\s]\s*(\d{1,3})\s*[\/,\s]\s*(\d{1,3})/;
const newId=()=>'b'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function parseLine(line){
  let rest=line,moves=[],item='',ev=null,note='',species=null;
  const bar=rest.indexOf('|');if(bar>=0){moves=rest.slice(bar+1).split(/[,\/]/).map(s=>s.trim()).filter(Boolean).slice(0,4).map(s=>mvOf(s)?.name||s);rest=rest.slice(0,bar)}
  const at=rest.indexOf('@');if(at>=0){item=rest.slice(at+1).trim();rest=rest.slice(0,at)}
  const em=rest.match(new RegExp('EVs?\\s*:?\\s*'+six.source,'i'));if(em){ev={};ST.forEach((s,i)=>ev[s]=Math.min(252,+em[i+1]));rest=rest.replace(em[0],' ')}
  rest=rest.replace(/\bIVs?\s*:?/i,' ');
  const ivm=rest.match(six);if(ivm)rest=rest.replace(ivm[0],' ');
  let lv=50;const lm=rest.match(/\b(?:lv\.?|lvl|level)\s*(\d{1,3})\b/i);if(lm){lv=Math.max(1,Math.min(100,+lm[1]));rest=rest.replace(lm[0],' ')}
  const pm=rest.match(/^\s*(.+?)\s*\(([^)]+)\)/);
  if(pm&&sp(pm[2])){species=sp(pm[2]);note=pm[1].trim();rest=rest.replace(pm[0],' ')}
  let words=rest.replace(/[()\[\]:]/g,' ').replace(/\s[♂♀]|\b[MF]\b/g,' ').split(/\s+/).filter(Boolean),nature='';
  const ni=words.findIndex(w=>NAT.some(n=>n[0].toLowerCase()===w.toLowerCase()));
  if(ni>=0){nature=NAT.find(n=>n[0].toLowerCase()===words[ni].toLowerCase())[0];words.splice(ni,1)}
  if(!species)for(let k=Math.min(3,words.length);k>0;k--){const d=sp(words.slice(0,k).join(' '));if(d){species=d;words=words.slice(k);break}}
  if(!species)return null;
  const tail=idn(words.join(' '));let ability=species.abilities.find(a=>tail.includes(idn(a)))||ALLAB.find(a=>idn(a).length>3&&tail.includes(idn(a)))||'';
  const iv={};ST.forEach((s,i)=>iv[s]=ivm?Math.min(31,+ivm[i+1]):31);
  return{id:newId(),species:species.name,nature,ability,lv,note,iv,ev:ev||zero(),item:item&&!/^none$/i.test(item)?item:'',moves};
}
const lineOf=b=>`${b.note?`${b.note} (${b.species})`:b.species} Lv${b.lv}${b.nature?' '+b.nature:''}${b.ability?' '+b.ability:''} ${ST.map(s=>b.iv[s]).join('/')}${b.ev&&ST.some(s=>b.ev[s])?' EVs '+ST.map(s=>b.ev[s]).join('/'):''}${b.item?' @ '+b.item:''}${b.moves&&b.moves.length?' | '+b.moves.join(', '):''}`;

/*SEED*/

// ---------- the optimizer: runs in a worker, or on this page if workers are blocked ----------
const CKEY='pokemmo-opt-cache-v5';try{localStorage.removeItem('pokemmo-opt-cache-v4')}catch(e){}
let engCache={};try{engCache=JSON.parse(localStorage.getItem(CKEY)||'{}')||{}}catch(e){engCache={}}
if(typeof SEED_CACHE!=='undefined')for(const k in SEED_CACHE)if(!engCache[k])engCache[k]=SEED_CACHE[k];
let cacheOrder=Object.keys(engCache);
const touch=k=>{const i=cacheOrder.indexOf(k);if(i>=0)cacheOrder.splice(i,1);cacheOrder.push(k)};
function saveCache(){
  while(cacheOrder.length>360){delete engCache[cacheOrder.shift()]}
  for(let tries=0;tries<4;tries++){try{const o={};cacheOrder.forEach(k=>{if(engCache[k])o[k]=engCache[k]});localStorage.setItem(CKEY,JSON.stringify(o));return}catch(e){cacheOrder.splice(0,Math.ceil(cacheOrder.length/3)).forEach(k=>delete engCache[k])}}
}
const heavy=r=>{const o=Object.assign({},r);delete o.c;delete o.kinds;delete o.spec;delete o.arr;return o};
const lite=r=>{if(!r)return r;const o=heavy(r);delete o.arr0;delete o.arrH;return o};
let wk=null,wkFail=false,reqN=0;const pend=new Map();
function getWorker(){
  if(wk||wkFail)return wk;
  try{
    wk=new Worker('worker.js');
    wk.onmessage=e=>{const m=e.data,p=pend.get(m.id);if(!p)return;if(m.type==='progress')p.prog(m.m);else{pend.delete(m.id);if(m.type==='error')p.rej(new Error(m.msg));else p.res(m.R)}};
    wk.onerror=e=>{if(e&&e.preventDefault)e.preventDefault();wkFail=true;try{wk.terminate()}catch(x){}wk=null;const ps=[...pend.values()];pend.clear();ps.forEach(p=>p.local())};
  }catch(e){wkFail=true;wk=null}
  return wk;
}
let localTok=null;
function callEngine(type,P,prog){
  return new Promise((res,rej)=>{
    const id=++reqN;prog=prog||(()=>{});
    const local=async()=>{const tok={};localTok=tok;
      try{
        if(type==='one'){res(lite(ENGINE.optimizeOne(P)));return}
        const tick=()=>new Promise((ok,no)=>setTimeout(()=>tok.dead?no(new Error('cancelled')):ok(),0));
        const R=await ENGINE.run(P,m=>{if(m.val)m.val=ENGINE.pack(heavy(m.val));if(m.team)m.team=m.team.map(lite);prog(m)},tick);
        res(Object.assign({},R,{options:R.options.map(lite),team:R.team.map(lite),catchList:R.catchList.map(lite),fresh:null}));
      }catch(e){if(tok.dead)res(null);else rej(e)}};
    const w=getWorker();
    if(!w){setTimeout(local,0);return}
    pend.set(id,{res,rej,prog,local});
    w.postMessage({id,type,P});
  });
}
function stopEngine(){
  if(wk&&pend.size){try{wk.terminate()}catch(e){}wk=null;const ps=[...pend.values()];pend.clear();ps.forEach(p=>p.res(null))}
  if(localTok)localTok.dead=true;
}

// what the engine needs from the page
function engineInput(opts){
  opts=opts||{};
  const pr=S.prefs,auto=opts.auto??(pr.auto!==false);
  const fixed=[];
  S.team.forEach((m,i)=>{if(!sp(m.species))return;if(m.custom||!auto)fixed.push({species:m.species,nature:m.nature,ability:m.ability,item:m.item,ev:m.ev,iv:m.iv,moves:m.moves.filter(Boolean),slot:i,boxId:m.boxId&&boxById(m.boxId)?m.boxId:null})});
  const box=S.box.filter(b=>sp(b.species)&&!(opts.skip&&opts.skip===b.id)).map(b=>({id:b.id,species:b.species,nature:b.nature,ability:b.ability,iv:b.iv,moves:b.moves||[],item:b.item||'',lock:auto&&!!b.lock}));
  if(opts.extra)box.push(opts.extra);
  return{goal:pr.goal,metroPlay:+pr.metroPlay,metronome:!!pr.metronome,avoid:pr.avoid||[],ditto:auto&&!!pr.ditto,catchIn:(l=>l&&l.filter(n=>!isTick(n)))(regNow()||Object.keys(S.caught||{}).length?speciesIn(regNow()):null),box,fixed,fill:auto,cache:Object.assign({},engCache)};
}

// ----- status line -----
let engBusy=false,lastProg=null;
function drawStatus(){
  const el=$('engNote');if(!el)return;
  const E=S.eng,n=S.box.length;
  let h='';
  if(engBusy){const m=lastProg||{phase:'box',done:0,total:0};
    const f=m.total?Math.min(1,m.done/m.total):0;
    const what=m.phase==='box'?(m.total?`Rating your Pokémon with the battle simulator${m.name?`: ${esc(m.name)}`:''} (${Math.min(m.done+1,m.total)} of ${m.total})`:'Loading your ratings'):m.phase==='team'?`Fitting the team together${m.name?`: ${esc(m.name)}`:''}`:m.phase==='catch'?'Checking which Pokémon are worth catching':m.phase==='catchtune'?`Fitting the best catches to your team${m.name?`: ${esc(m.name)}`:''} (${Math.min(m.done+1,m.total)} of ${m.total})`:m.phase==='catchopt'?`Finding sets without ${avoidNames(S.prefs.avoid||[])} moves for Pokémon to catch${m.name?`: ${esc(m.name)}`:''} (${Math.min(m.done+1,m.total)} of ${m.total})`:'Finishing';
    h=`<p>${what}…</p><div class="prog"><i style="width:${(m.phase==='box'?f*.8:m.phase==='team'?.8+f*.1:.92+f*.08)*100}%"></i></div>`;
  }else if(E&&E.err)h=`<p class="badt">The optimizer stopped with an error, so your team was not changed. ${esc(E.err)}</p>`;
  else if(!n)h=`<p>Add your Pokémon in <a href="#box">My Pokémon</a> and the best team fills in here by itself.</p>`;
  else if(E&&E.value!=null){
    const auto=S.prefs.auto!==false;
    h=`<p>${auto?`Best team from your ${n} Pokémon`:'Your team as you set it (auto-pick is off)'}: team rating <b>${rate(E.value)}</b>.${(w=>w.length?` Worth catching${regNow()?` in ${regNow()}`:''}: ${w.map(({c})=>`<a href="#catchT">${esc(c.species)}</a> (+${(c.gain*100).toFixed(1)})`).join(', ')}.`:'')(catchView(regNow()).top.slice(0,3))}</p>`;
  }
  el.innerHTML=h;
}

// ----- runs -----
let runTimer=0,runTok=null;
function schedule(delay){clearTimeout(runTimer);runTimer=setTimeout(()=>runEngine(),delay??350)}
async function runEngine(opts){
  opts=opts||{};
  stopEngine();
  const tok={};runTok=tok;
  if(!S.box.length&&!S.team.some(m=>m.custom&&sp(m.species))){engBusy=false;drawStatus();return}
  const P=engineInput(opts);
  engBusy=true;lastProg=null;drawStatus();
  let R=null,lastSave=Date.now();
  try{
    R=await callEngine('run',P,m=>{if(runTok!==tok)return;
      if(m.val){engCache[m.key]=m.val;touch(m.key);if(Date.now()-lastSave>4000){saveCache();lastSave=Date.now()}return}
      if(m.phase==='teamdone'){earlyTeam(m,opts);return}
      lastProg=m;drawStatus()});
  }catch(e){if(runTok===tok){engBusy=false;S.eng=Object.assign({},S.eng||{},{err:String(e.message||e).split('\n')[0]});drawStatus()}return}
  if(runTok!==tok||!R)return;
  engBusy=false;runTok=null;
  (R.used||[]).forEach(k=>{if(engCache[k])touch(k)});saveCache();
  applyResult(R,P,opts);
}
const resOf=t=>({solo:t.solo,win:t.win,fast:t.fast,good:t.good,bad:t.bad,src:t.src,metro:t.metro,tuned:!!t.tuned,sr:t.sr,goal:t.goal});
function memberFrom(t){
  const b=boxById(t.group),m=blank();
  m.species=t.species;m.nature=t.nature;m.ability=t.ability;m.item=t.item||'None';
  m.ev=Object.assign(zero(),t.ev);m.iv=b?Object.assign(full(),b.iv):full();m.moves=[...t.moves,'','','',''].slice(0,4);
  m.lv=S.prefs.goal==='pvp'?50:Math.max(50,b&&b.lv||50);
  m.boxId=b?b.id:null;m.from=t.from||t.species;m.res=resOf(t);
  return m;
}
function placeTeam(team){
  const keep=new Set();
  S.team.forEach((m,i)=>{if(m.custom&&sp(m.species))keep.add(i)});
  team.filter(t=>t.fixed&&t.slot!=null).forEach(t=>{const m=S.team[t.slot];if(m){m.res=resOf(t);keep.add(t.slot)}});
  const next=S.team.map((m,i)=>keep.has(i)?m:null);
  const rest=team.filter(t=>!t.fixed);
  const left=[];
  rest.forEach(t=>{const i=S.team.findIndex((m,j)=>!next[j]&&m.boxId&&m.boxId===t.group);if(i>=0)next[i]=memberFrom(t);else left.push(t)});
  left.forEach(t=>{const i=next.findIndex(x=>!x);if(i>=0)next[i]=memberFrom(t)});
  for(let i=0;i<6;i++)if(!next[i])next[i]=blank();
  const before=JSON.stringify(S.team.map(m=>[m.species,m.moves,m.item,m.ev]));
  S.team=next;
  if(JSON.stringify(S.team.map(m=>[m.species,m.moves,m.item,m.ev]))!==before)hist.length=0;
}
// the team is ready before the catch list: show it straight away
function earlyTeam(m,opts){
  const auto=opts.auto??(S.prefs.auto!==false);
  if(auto&&S.box.length)placeTeam(m.team);
  else m.team.filter(t=>t.fixed&&t.slot!=null).forEach(t=>{const x=S.team[t.slot];if(x)x.res=resOf(t)});
  S.eng=Object.assign({},S.eng||{},{v:5,value:m.value,team:m.team.map(t=>t.group)});
  drawTeam();drawEditor();drawMatrix();drawTools();
}
function applyResult(R,P,opts){
  const best={};
  for(const o of R.options){const b=best[o.group];if(!b||o.solo>b.solo)best[o.group]={species:o.species,from:o.from,solo:o.solo,win:o.win,fast:o.fast,nature:o.nature,ability:o.ability,item:o.item,ev:o.ev,moves:o.moves,src:o.src,good:o.good,bad:o.bad,metro:o.metro}}
  S.eng={v:5,goal:R.goal,metroPlay:P.metroPlay,metronome:P.metronome,value:R.value,n:R.opponents,at:Date.now(),best,better:R.better,
    catch:R.catchList.map(c=>({species:c.species,base:c.base,types:c.types,gain:c.gain,replaces:c.replaces,replacesGroup:c.replacesGroup,nature:c.nature,ability:c.ability,item:c.item,ev:c.ev,moves:c.moves,src:c.src,solo:c.solo,win:c.win,good:(c.good||[]).slice(0,3),bad:(c.bad||[]).slice(0,3),tuned:!!c.tuned,owned:!!c.owned})),
    team:R.team.map(t=>t.group)};
  const auto=opts.auto??(S.prefs.auto!==false);
  if(auto&&S.box.length)placeTeam(R.team);
  else R.team.filter(t=>t.fixed&&t.slot!=null).forEach(t=>{const m=S.team[t.slot];if(m)m.res=resOf(t)});
  S.sel=Math.min(S.sel,5);
  save();drawAll();if(!$('boxView').hidden)drawBox();
}

// ----- settings -----
// move types to leave out of every set the optimizer builds (Fairy = the moves that are Fairy in newer games)
const AVOID_TYPES=[...TYPES,'Fairy'],AVOID_COL=Object.assign({},TC,{Fairy:'#d0609a'});
const avoidNames=a=>{const L=AVOID_TYPES.filter(t=>a.includes(t));return L.length<2?L.join(''):L.slice(0,-1).join(', ')+' and '+L[L.length-1]};
function drawAvoid(){const a=S.prefs.avoid||[];
  $('avoidChips').innerHTML=AVOID_TYPES.map(t=>`<button type="button" class="tyc" data-ty="${t}" aria-pressed="${a.includes(t)}" style="--c:${AVOID_COL[t]}">${t}</button>`).join('');
  $('avoidSum').textContent=a.length?`Leaving out ${avoidNames(a)} moves`:'Using moves of every type'}
function drawSetup(){const PR=S.prefs;
  $('goal').value=PR.goal;$('metroPlay').value=String(PR.metroPlay);if(!$('metroPlay').value){PR.metroPlay=.25;$('metroPlay').value='0.25'}
  $('autoTeam').checked=PR.auto!==false;$('metroOn').checked=!!PR.metronome;$('dittoOn').checked=!!PR.ditto;$('buildNow').hidden=PR.auto!==false;drawAvoid()}
drawSetup();
const prefChanged=()=>{save();drawTeam();drawStatus();schedule(150)};
$('avoidChips').addEventListener('click',e=>{const b=e.target.closest('.tyc');if(!b)return;const a=new Set(S.prefs.avoid||[]),t=b.dataset.ty;a.has(t)?a.delete(t):a.add(t);
  S.prefs.avoid=AVOID_TYPES.filter(x=>a.has(x));drawAvoid();$('avoidChips').querySelector(`[data-ty="${t}"]`).focus();prefChanged()});
$('goal').addEventListener('change',()=>{S.prefs.goal=$('goal').value;prefChanged()});
$('metroPlay').addEventListener('change',()=>{S.prefs.metroPlay=+$('metroPlay').value;prefChanged()});
$('metroOn').addEventListener('change',()=>{S.prefs.metronome=$('metroOn').checked;prefChanged()});
$('dittoOn').addEventListener('change',()=>{S.prefs.ditto=$('dittoOn').checked;prefChanged()});
$('autoTeam').addEventListener('change',()=>{S.prefs.auto=$('autoTeam').checked;$('buildNow').hidden=S.prefs.auto;prefChanged()});

$('buildNow').addEventListener('click',()=>{snap();runEngine({auto:true})});

// ----- locks on team slots -----
function slotLocked(m){if(!sp(m.species))return false;if(m.custom)return true;const b=m.boxId&&boxById(m.boxId);return!!(b&&b.lock)}
$('team').addEventListener('click',e=>{const t=e.target.closest('.lk');if(!t)return;const m=S.team[+t.dataset.lk];if(!m||!sp(m.species))return;
  const b=m.boxId&&boxById(m.boxId);
  if(slotLocked(m)){m.custom=false;if(b)b.lock=false}
  else if(b)b.lock=true;else m.custom=true;
  save();drawTeam();drawEditor();schedule(100)});

// ----- why panel and per-Pokémon tools -----
function whyHtml(m){
  const d=sp(m.species);if(!d)return'<p>Choose a Pokémon for this slot, or leave it empty and let auto-pick fill it.</p>';
  const r=m.res,b=m.boxId&&boxById(m.boxId),h=[];
  if(r&&r.solo!=null){
    h.push(`<p><b>Battle rating ${rate(r.solo)}</b>: wins ${pct(r.win)} of 1-on-1 battles against the ${S.eng&&S.eng.n||320} most used opponents at level 50 and moves first against ${pct(r.fast)} of them.</p>`);
    if(r.good&&r.good.length)h.push(`<p class="good">Beats ${r.good.map(esc).join(', ')}.</p>`);
    if(r.bad&&r.bad.length)h.push(`<p class="badt">Struggles with ${r.bad.map(esc).join(', ')}.</p>`);
    const bb=r.tuned&&m.boxId&&S.eng&&S.eng.best&&S.eng.best[m.boxId];
    if(r.tuned)h.push(`<p>Set for this team: it covers what your other five struggle with${bb&&bb.species===m.species&&bb.solo>r.solo+.005?`, so it rates ${rate(r.solo)} on its own against ${rate(bb.solo)} for its best solo set, but your team rating is higher with this one`:''}.</p>`);
  }else if(engBusy)h.push('<p>Rating this set…</p>');
  const known=new Set((b&&b.moves||[]).map(idn));
  const mv=m.moves.filter(Boolean);
  if(mv.length)h.push(`<p>Moves: ${mv.map(n=>{const x=mvOf(n);const l=d.src.get(x?x.name:n);const t=srcTxt(x?x.name:n,l,known.has(idn(n)));return`${esc(n)}${t?` <span class="note">(${t})</span>`:x&&!d.learn.has(x.name)?' <span class="badt">(can\'t learn)</span>':''}`}).join(', ')}.</p>`);
  if(mv.includes('Metronome'))h.push(`<p>Metronome calls a random move. The set is rated for using it ${({0.1:'in about 1 battle in 10',0.25:'in about 1 battle in 4',0.5:'in about half your battles',1:'every battle'})[+S.prefs.metroPlay]||'sometimes'}, with the other moves for the rest; change that in the settings above.</p>`);
  if(b){
    if(m.from&&m.from!==b.species||b.species!==m.species)h.push(`<p><b>Evolve first:</b> your ${esc(nameOf(b))} into ${esc(m.species)}.</p>`);
    const cur=b.ev||zero();
    if(idn(m.species)==='ditto')h.push(`<p>Only HP counts for Ditto: Transform copies every other stat from the target.${(cur.hp||0)<252?` Train HP EVs to 252 (it has ${cur.hp||0}).`:''}</p>`);
    else if(ST.some(s=>(cur[s]||0)!==(m.ev[s]||0)))h.push(`<p>EVs to train: ${evTxt(m.ev)}. It has ${evTxt(cur)} now.</p>`);
    if(b.item!==undefined&&m.item&&m.item!=='None'&&idn(b.item)!==idn(m.item))h.push(`<p>Item: give it ${esc(m.item)}${b.item?` (it holds ${esc(b.item)} now)`:''}.</p>`);
    if(S.prefs.goal==='pvp'&&b.lv!==50)h.push(`<p class="note">PvP battles set every Pokémon to level 50, so it's rated at 50 (yours is level ${b.lv}).</p>`);
  }
  if(m.custom)h.push(`<p class="note">You changed this Pokémon, so the optimizer keeps it exactly as it is and builds the rest of the team around it.</p><button type="button" class="ghost" id="unCustom">Let the optimizer choose this slot</button>`);
  else if(b&&b.lock)h.push(`<p class="note">Locked on your team. The optimizer picks its moves, item and EVs.</p>`);
  else if(b)h.push(`<p class="note">Picked by auto-pick from your Pokémon. Lock it to keep it, or change anything to set it yourself.</p>`);
  return h.join('');
}
$('why').addEventListener('click',e=>{if(e.target.id!=='unCustom')return;const m=cur();m.custom=false;const b=m.boxId&&boxById(m.boxId);if(b)b.lock=false;save();drawTeam();drawEditor();schedule(100)});
$('lockNat').addEventListener('change',()=>{const m=cur();m.lockNat=m.lockAb=$('lockNat').checked;save()});
$('optOne').addEventListener('click',async()=>{
  const i=S.sel,m=S.team[i];if(!sp(m.species))return;
  $('optOne').disabled=true;$('optOne').textContent='Optimizing…';
  const b=m.boxId&&boxById(m.boxId);
  const mates=S.team.filter((x,j)=>j!==i&&sp(x.species)).map(x=>({species:x.species,nature:x.nature,ability:x.ability,item:x.item,ev:x.ev,iv:x.iv,moves:x.moves}));
  const lockNat=!!m.lockNat||!!b;
  let r=null;try{r=await callEngine('one',{goal:S.prefs.goal,metroPlay:+S.prefs.metroPlay,metronome:!!S.prefs.metronome,avoid:S.prefs.avoid||[],member:{species:m.species,nature:m.nature,ability:m.ability,iv:m.iv,item:m.item,known:b?b.moves:[],lockNat,lockAb:lockNat&&!!m.ability},mates})}catch(e){}
  $('optOne').disabled=false;$('optOne').textContent='Optimize this Pokémon';
  if(!r)return;
  snap();Object.assign(m,{nature:r.nature,ability:r.ability,item:r.item,ev:Object.assign(zero(),r.ev),moves:[...r.moves,'','','',''].slice(0,4),custom:true,res:resOf(r)});
  save();drawAll();schedule(300);
});

// ----- what to catch next -----
// ----- where to catch (PokeMMO Wiki encounter data, in data.js as LOCS) -----
// LOCS[id] = [[region, location, method, minLv, maxLv, rate, seasons, times, hordeSize], ...] best first
const LOCS_=typeof LOCS!=='undefined'?LOCS:{};
function evoLine(species){const out=[];let d=sp(species),g=0;
  // a form with no line of its own (Darmanitan-Zen) uses its base Pokémon's line
  if(d&&!ENGINE.PREVO.get(d.name)&&d.name.includes('-')){const b=sp(d.name.replace(/-.*/,''));if(b&&ENGINE.PREVO.get(b.name))d=b}while(d&&g++<4){out.unshift(d.name);d=ENGINE.PREVO.get(d.name)}return out}
const REGIONS=['Kanto','Johto','Hoenn','Sinnoh','Unova'];
const regNow=()=>REGIONS.includes(S.prefs.region)?S.prefs.region:'';
const SPOT_MEM=new Map();
// every wild spot of a Pokémon and its earlier forms, best first; reg='' means every region
function spotsFor(species,max,reg){
  reg=reg||'';const mk=species+'|'+reg;let pick=SPOT_MEM.get(mk);
  if(!pick){const rows=[];evoLine(species).forEach((n0,k)=>{let n=n0,L=LOCS_[idn(n)];
      // a form (Rotom-Heat, Darmanitan-Zen) is caught as its base Pokémon
      if(!L&&n.includes('-')){n=n.replace(/-.*/,'');L=LOCS_[idn(n)]}(L||[]).filter(x=>!reg||x[0]===reg).forEach((x,j)=>rows.push({n,k,j,x}))});
    const rk=x=>x[5]==='special'?2:x[5]==='Lure only'?1:0,num=x=>parseFloat(x[5])||0,by=(a,b)=>rk(a.x)-rk(b.x)||num(b.x)-num(a.x);
    // the best spots of the whole line; one per Pokémon first, so the earliest form is not crowded out
    rows.sort((a,b)=>rk(a.x)-rk(b.x)||a.j-b.j||num(b.x)-num(a.x));
    const seen=new Set();pick=[];for(const r of rows)if(!seen.has(r.n)){seen.add(r.n);pick.push(r)}
    for(const r of rows.sort(by))if(!pick.includes(r))pick.push(r);
    pick.by=by;SPOT_MEM.set(mk,pick)}
  return pick.slice(0,max).sort(pick.by)}
// Pokémon whose line can be caught in a region (for the optimizer)
const REG_MEM={};
const speciesIn=reg=>REG_MEM[reg]||(REG_MEM[reg]=[...DX.values()].filter(d=>!reg||spotsFor(d.name,1,reg).length).map(d=>d.name));
const rateTxt=r=>r==='special'?'appears at random':r;
function spotTxt(r,withName,hideReg){const[reg,loc,m,lo,hi,rt,seas,times,h]=r.x;
  return`${withName?`<b>${esc(r.n)}</b>: `:''}${esc(loc)}${hideReg?'':`, ${esc(reg)}`} · ${esc(m)}${h?` (horde of ${h})`:''} · Lv ${lo===hi?lo:`${lo}–${hi}`} · ${esc(rateTxt(rt))}${seas?` · ${esc(seas)} only`:''}${times?` · ${esc(times)}`:''}`}
function whereHtml(species,reg){const L=spotsFor(species,3,reg);
  return L.length?`<div class="where"><span class="wt">Where to catch${reg?` in ${reg}`:''}</span><ul>${L.map(r=>`<li>${spotTxt(r,true,!!reg)}</li>`).join('')}</ul></div>`:'<p class="note">No wild spot on the PokeMMO Wiki: it comes from a fossil, a gift, an egg or a trade.</p>'}
// the form that is easiest to find there ('' when you catch the Pokémon itself)
function catchAs(species,reg){const s=spotsFor(species,1,reg)[0],n=s?s.n:evoLine(species)[0];return n===species||species.startsWith(n+'-')?'':n}
// ticks: S.caught = {id:1}, one per listed Pokémon, the same in every region. Pokémon in the box count without a tick.
const isTick=n=>!!(S.caught&&S.caught[idn(n)]);
const tickBox=(n,own)=>`<label class="ctick"${own?' title="In My Pokémon"':''}><input type="checkbox" data-tick="${esc(n)}"${own||isTick(n)?' checked':''}${own?' disabled':''}><span>Caught</span><span class="sr"> ${esc(n)}</span></label>`;
function catchBody(c,i,reg){
  const up=c.gain>.001,rep=c.owned?'You already have this one.':up?(c.replaces?`Would replace ${esc(c.replaces)} on your team.`:'Fills an empty slot on your team.'):'Would not raise your team rating right now.';
  return`<span>${rep}</span>
<ul><li>${esc(c.nature)} · ${esc(c.ability)} · ${esc(c.item)}</li><li>EVs ${evTxt(c.ev)}</li><li>${c.moves.map(esc).join(', ')}</li></ul>${whereHtml(c.species,reg)}
<span class="note">${c.tuned?'Set to fit your team. ':''}Rated ${rate(c.solo)} on its own with IVs of 20${c.good&&c.good.length?`. Beats ${c.good.slice(0,3).map(esc).join(', ')}`:''}.</span><button type="button" class="ghost" data-try="${i}">Try it on my team</button>`}
function catchCard({c,i},reg){
  const d=sp(c.species),b=catchAs(c.species,reg);
  return`<div class="panel sug"><div class="bxh"><div><b>${esc(c.species)}</b>${b?`<span class="note"> catch ${esc(b)} and evolve it</span>`:''}</div><span class="gain" title="Team rating gain">+${(c.gain*100).toFixed(1)}</span></div><span class="chips">${d?d.types.map(chip).join(''):''}</span>${catchBody(c,i,reg)}${tickBox(c.species)}</div>`;
}
// one line per Pokémon; the details fill in when it is opened
const openRows=new Set();
function catchRow({c,i},reg){const b=catchAs(c.species,reg),s=spotsFor(c.species,1,reg)[0],d=sp(c.species),open=openRows.has(c.species);
  return`<div class="cline">${tickBox(c.species,c.owned)}<details class="crow" data-row="${i}"${open?' open':''}><summary><span class="cn"><b>${esc(c.species)}</b>${b?` <span class="note">catch ${esc(b)}</span>`:''}</span><span class="chips">${d?d.types.map(chip).join(''):''}</span><span class="cs">${s?spotTxt(s,false,!!reg):'No wild spot'}</span><span class="cr">${c.gain>.001?`<span class="gain">+${(c.gain*100).toFixed(1)}</span> `:''}<span title="Rating on its own">${rate(c.solo)}</span></span></summary><div class="cb">${open?catchBody(c,i,reg):''}</div></details></div>`}
document.addEventListener('toggle',e=>{const el=e.target;if(!el.dataset||el.dataset.row==null)return;const c=S.eng&&S.eng.catch&&S.eng.catch[+el.dataset.row];if(!c)return;
  el.open?openRows.add(c.species):openRows.delete(c.species);const b=el.querySelector('.cb');if(el.open&&!b.innerHTML)b.innerHTML=catchBody(c,+el.dataset.row,regNow())},true);
// what the lists show for a region: the best for the team, the rest, the ones you have, and any the simulator can't rate
function catchView(reg){
  const all=(S.eng&&S.eng.catch||[]).map((c,i)=>({c,i})),L=reg?all.filter(x=>spotsFor(x.c.species,1,reg).length):all;
  const got=x=>x.c.owned||isTick(x.c.species),fresh=L.filter(x=>!got(x)),top=fresh.filter(x=>x.c.gain>.001).slice(0,12),ts=new Set(top);
  const known=new Set(all.map(x=>evoLine(x.c.species)[0])),mine=new Set(S.box.map(b=>(evoLine(b.species)[0])));
  const other=all.length<13?[]:[...new Set([...DX.values()].filter(d=>LOCS_[idn(d.name)]&&spotsFor(d.name,1,reg).length).map(d=>evoLine(d.name)[0]))].filter(n=>!known.has(n));
  return{top,rest:fresh.filter(x=>!ts.has(x)),own:[...L.filter(x=>!x.c.owned&&got(x)),...L.filter(x=>x.c.owned)],plain:other.filter(n=>!mine.has(n)&&!isTick(n)),
    plainOwn:other.filter(n=>mine.has(n)||isTick(n)).map(n=>({n,own:mine.has(n)}))}}
const plainRow=(n,reg,own)=>{const s=spotsFor(n,1,reg)[0],d=sp(n);return`<div class="cline">${tickBox(n,own)}<div class="crow plain"><span class="cn"><b>${esc(n)}</b></span><span class="chips">${d?d.types.map(chip).join(''):''}</span><span class="cs">${s?spotTxt(s,false,!!reg):''}</span><span class="cr note">Not rated</span></div></div>`};
let catchAll=false;
function drawCatch(){
  const reg=regNow(),V=catchView(reg),n=V.top.length+V.rest.length+V.plain.length,nOwn=V.own.length+V.plainOwn.length,has=S.eng&&S.eng.catch&&S.eng.catch.length;
  const sub=!S.box.length?'Add your Pokémon first: suggestions depend on what you already have.':!has?(engBusy?'Working it out…':'Nothing to show yet.'):
    `${n} Pokémon you don't have yet${reg?` that you can get in ${reg}`:''}, most useful for your team first. They are listed as final evolutions (so Eevee counts once for each), with the moves a wild one can learn without breeding and IVs of 20. Catch spots are from the PokeMMO Wiki.${reg?' Fossils, gifts and eggs have no region there, so they are only under All regions.':''}`;
  const ticked=V.own.some(x=>!x.c.owned)||V.plainOwn.some(x=>!x.own);
  const cap=reg||catchAll?1e9:40,rest=V.rest.slice(0,cap),hid=V.rest.length-rest.length;
  const h=!has||!S.box.length?'':`<div class="cprog"><p><b>${nOwn} of ${n+nOwn}</b> caught${reg?` in ${reg}`:''}${n?'':'. You have them all!'}</p><div class="prog"><i style="width:${n+nOwn?nOwn/(n+nOwn)*100:0}%"></i></div></div>${V.top.length?`<h3>Best for your team</h3><div class="sugs">${V.top.map(x=>catchCard(x,reg)).join('')}</div>`:`<p class="note">Nothing ${reg?`in ${reg}`:'here'} would raise your team rating right now.</p>`}
${rest.length||V.plain.length?`<h3>${V.top.length?'Everything else':'Everything'} you can catch${reg?` in ${reg}`:''}</h3><p class="note">The last number is how good it is on its own, out of 100. A green number is how much it would add to your team rating. Open one for its set and more catch spots.</p><div class="crows">${rest.map(x=>catchRow(x,reg)).join('')}${hid?'':V.plain.map(n=>plainRow(n,reg)).join('')}</div>${hid?`<button type="button" class="ghost" data-catchall>Show ${hid} more</button>`:''}`:''}
${nOwn?`<h3>Caught</h3>${ticked?'<p class="note">Ticked one you want to use? Add it in <a href="#box">My Pokémon</a> with its nature and IVs, so it can be picked for your team.</p>':''}<div class="crows">${V.own.map(x=>catchRow(x,reg)).join('')}${V.plainOwn.map(x=>plainRow(x.n,reg,x.own)).join('')}</div>`:''}`;
  ['catchTList','catchB'].forEach(id=>{const el=$(id);if(!el||el._h===h)return;el._h=h;el.innerHTML=h});
  ['catchSubT','catchSubB'].forEach(id=>{const el=$(id);if(el)el.textContent=sub});
  document.querySelectorAll('.regbar button').forEach(b=>{const q=b.dataset.reg,v=q===reg?V:catchView(q),d=v.own.length+v.plainOwn.length,t=d+v.top.length+v.rest.length+v.plain.length;
    b.setAttribute('aria-pressed',q===reg);b.innerHTML=`${q||'All regions'}${has&&S.box.length?` <span class="rc">${d}/${t}</span>`:''}`});
}
document.querySelectorAll('.regbar').forEach(el=>{el.innerHTML=['',...REGIONS].map(r=>`<button type="button" data-reg="${r}">${r||'All regions'}</button>`).join('')});
document.addEventListener('change',e=>{const n=e.target.dataset&&e.target.dataset.tick;if(n==null)return;
  // where to put the focus once the ticked Pokémon has moved to the Caught list
  const host=e.target.closest('#catchTList,#catchB'),all=host?[...host.querySelectorAll('[data-tick]:not(:disabled)')]:[],k=all.indexOf(e.target),next=[...all.slice(k+1),...all.slice(0,k).reverse()][0],nn=next&&next.dataset.tick;
  S.caught=S.caught||{};e.target.checked?S.caught[idn(n)]=1:delete S.caught[idn(n)];
  save();drawCatch();drawStatus();
  if(host&&nn){const el=[...host.querySelectorAll('[data-tick]')].find(x=>x.dataset.tick===nn);if(el)el.focus({preventScroll:true})}
  schedule(2500)});
document.addEventListener('click',e=>{const t=e.target.closest&&(e.target.closest('.regbar button')||e.target);if(!t||!t.dataset)return;
  if(t.dataset.catchall!=null){catchAll=true;drawCatch();return}
  if(t.dataset.reg==null||t.dataset.reg===regNow())return;
  S.prefs.region=t.dataset.reg;save();drawCatch();drawStatus();schedule(150)});
document.addEventListener('click',e=>{const i=e.target.dataset&&e.target.dataset.try;if(i==null)return;const c=S.eng&&S.eng.catch[+i];if(!c)return;
  snap();let slot=S.team.findIndex(m=>c.replacesGroup&&m.boxId===c.replacesGroup&&!m.custom);if(slot<0)slot=S.team.findIndex(m=>!sp(m.species));if(slot<0)slot=S.team.findIndex(m=>!m.custom);if(slot<0)slot=S.sel;
  const m=blank();Object.assign(m,{species:c.species,nature:c.nature,ability:c.ability,item:c.item,ev:Object.assign(zero(),c.ev),iv:{hp:20,atk:20,def:20,spa:20,spd:20,spe:20},moves:[...c.moves,'','','',''].slice(0,4),custom:true,lv:50,res:{solo:c.solo,win:c.win,good:c.good,bad:c.bad,fast:null}});
  S.team[slot]=m;S.sel=slot;S.edited=true;save();location.hash='#team';drawAll();schedule(200)});

// ---------- My Pokémon tab ----------
let bxEdit=null,bxUndo=null;
$('bxNat').innerHTML='<option value="">Not set</option>'+NAT.map(n=>`<option value="${n[0]}">${n[0]}${n[1]?` (+${SL[n[1]]} −${SL[n[2]]})`:''}</option>`).join('');
$('bxIv').innerHTML=ST.map(s=>`<label>${SL[s]}<input id="bxIv-${s}" type="number" min="0" max="31" inputmode="numeric" value="31"></label>`).join('');
$('bxEv').innerHTML=ST.map(s=>`<label>${SL[s]}<input id="bxEv-${s}" type="number" min="0" max="252" inputmode="numeric" value="0"></label>`).join('');
const bxAbs=()=>{const d=sp($('bxSp').value);$('bxAbList').innerHTML=(d?d.abilities:[]).map(a=>`<option value="${esc(a)}">`).join('')};
$('bxSp').addEventListener('change',()=>{const d=sp($('bxSp').value);if(d)$('bxSp').value=d.name;bxAbs()});
function bxForm(b){
  $('bxSp').value=b?b.species:'';bxAbs();$('bxAb').value=b?b.ability:'';$('bxNat').value=b?b.nature:'';$('bxLv').value=b?b.lv:50;$('bxNote').value=b?b.note:'';$('bxIt').value=b?b.item||'':'';
  ST.forEach(s=>{$('bxIv-'+s).value=b?b.iv[s]:31;$('bxEv-'+s).value=b&&b.ev?b.ev[s]:0});
  [0,1,2,3].forEach(i=>$('bxM'+i).value=b&&b.moves?b.moves[i]||'':'');
  $('bxTitle').textContent=b?`Edit ${nameOf(b)}`:'Add a Pokémon or check a catch';$('bxSave').textContent=b?'Save changes':'Add to my Pokémon';$('bxCancel').hidden=!b;
}
function readForm(){
  const d=sp($('bxSp').value);if(!d)return null;
  const iv={},ev={};ST.forEach(s=>{iv[s]=Math.max(0,Math.min(31,Math.round(+$('bxIv-'+s).value||0)));ev[s]=Math.max(0,Math.min(252,Math.round(+$('bxEv-'+s).value||0)))});
  const old=bxEdit&&boxById(bxEdit);
  return{id:bxEdit||newId(),species:d.name,nature:$('bxNat').value,ability:canonAb($('bxAb').value),lv:Math.max(1,Math.min(100,Math.round(+$('bxLv').value||50))),note:$('bxNote').value.trim(),iv,ev,item:$('bxIt').value.trim(),moves:[0,1,2,3].map(i=>$('bxM'+i).value.trim()).filter(Boolean).map(s=>mvOf(s)?.name||s),lock:!!(old&&old.lock)};
}
const boxChanged=()=>{save();drawBox();schedule()};
$('bxSave').addEventListener('click',()=>{
  const e=readForm();if(!e){$('bxMsg').textContent='Type a Pokémon name from the list first.';$('bxSp').focus();return}
  if(bxEdit){const i=S.box.findIndex(b=>b.id===bxEdit);if(i>=0)S.box[i]=e}else S.box.unshift(e);
  $('bxMsg').textContent=`${bxEdit?'Saved':'Added'} ${nameOf(e)}.`;bxEdit=null;bxForm(null);$('ckOut').hidden=true;boxChanged();$('bxSp').focus();
});
$('bxCancel').addEventListener('click',()=>{bxEdit=null;bxForm(null);$('bxMsg').textContent='';$('ckOut').hidden=true});
$('bxPasteBtn').addEventListener('click',()=>{
  let lines=$('bxPaste').value.split(/\n/).map(s=>s.trim()).filter(Boolean);
  if(lines.length===1&&!/\d/.test(lines[0]))lines=lines[0].split(',').map(s=>s.trim()).filter(Boolean);
  const ok=[],bad=[];lines.forEach(l=>{const e=parseLine(l);e?ok.push(e):bad.push(l)});
  S.box.unshift(...ok);boxChanged();
  $('bxPasteMsg').textContent=`Added ${ok.length} Pokémon.${bad.length?` Couldn't read: ${bad.join('; ')}.`:''}`;
  $('bxPaste').value=bad.join('\n');
});
$('bxCopy').addEventListener('click',async()=>{const txt=S.box.map(lineOf).join('\n');try{await navigator.clipboard.writeText(txt);$('bxPasteMsg').textContent=`Copied ${S.box.length} lines. Paste them into this box on another device to move your list.`}catch(e){$('bxPaste').value=txt;$('bxPaste').select();$('bxPasteMsg').textContent='Copying was blocked, so your list is in the box above: select it and copy.'}});
$('bxQ').addEventListener('input',drawBox);$('bxSort').addEventListener('change',drawBox);

function drawBox(){
  const q=$('bxQ').value.trim().toLowerCase(),sort=$('bxSort').value,E=S.eng||{},best=E.best||{},better=E.better||{};
  const onTeam=new Set(S.team.map(m=>m.boxId).filter(Boolean));
  let list=S.box.map((b,i)=>({b,i,g:best[b.id]})).filter(({b})=>!q||(b.species+' '+b.note+' '+b.nature+' '+(sp(b.species)?.types.join(' ')||'')).toLowerCase().includes(q));
  if(sort==='grade')list.sort((x,y)=>(y.g?.solo??-1)-(x.g?.solo??-1));else if(sort==='name')list.sort((x,y)=>x.b.species.localeCompare(y.b.species));
  $('bxCount').innerHTML=S.box.length?`${S.box.length} Pokémon saved${q?`, ${list.length} match`:''}.${bxUndo?' <button type="button" class="ghost" id="bxUndoBtn">Undo remove</button>':''}`:'Nothing saved yet. Add your Pokémon above, one at a time or as a pasted list.';
  $('bxList').innerHTML=list.map(({b,g})=>{const d=sp(b.species);const evo=g&&g.species!==b.species?` as ${esc(g.species)}`:'';const bt=better[b.id];
    const key=new Set(g?(idn(g.species)==='ditto'?['hp']:ST.filter(s=>(g.ev[s]||0)>=100)):[]);
    const tm=S.team.find(m=>m.boxId===b.id);
    const tags=[tm?`<span class="tag on">On your team${tm.species!==b.species?` as ${esc(tm.species)}`:''}</span>`:'',b.lock?'<span class="tag lock">Locked</span>':'',bt?'<span class="tag up">Catch a better one</span>':''].join('');
    return`<div class="panel bx"><div class="bxh"><div><b>${esc(nameOf(b))}</b>${b.note?`<span class="note"> ${esc(b.species)}</span>`:''}</div>${g?`<span class="gr" style="--g:${Math.max(0,Math.min(100,rate(g.solo)))}" title="Battle rating${evo}">${rate(g.solo)}</span>`:`<span class="gr wait" title="Rating…">…</span>`}</div>
<span class="chips">${d?d.types.map(chip).join(''):''}${tags}</span><span>${esc(b.nature||'Nature not set')} · ${esc(b.ability||'Ability not set')} · Lv ${b.lv}${b.item?` · ${esc(b.item)}`:''}</span>
${g?`<span class="note">Best set${evo}: ${esc(g.item)}, ${g.moves.map(esc).join(', ')}</span>`:''}
<div class="ivr" aria-label="IVs">${ST.map(s=>`<span class="${key.has(s)?(b.iv[s]<16?'lo':'key'):''}">${SL[s]}<br>${b.iv[s]}</span>`).join('')}</div>
${bt?`<p class="note up">A wild ${esc(bt.base&&bt.base!==bt.species?bt.base:bt.species)} with ${an(bt.nature)} ${esc(bt.nature)} nature and IVs around 20 would rate ${rate(bt.solo)} as ${esc(bt.species)}, ${Math.round(bt.gain*100)} more than this one.${(s=>s?` Best spot: ${spotTxt(s,s.n!==(bt.base&&bt.base!==bt.species?bt.base:bt.species))}.`:'')(spotsFor(bt.species,1)[0])}</p>`:''}
<div class="btns"><button type="button" data-lock="${b.id}" aria-pressed="${!!b.lock}" class="${b.lock?'':'ghost'}">${b.lock?'Locked on team':'Lock on team'}</button><button type="button" class="ghost" data-edit="${b.id}">Edit</button><button type="button" class="ghost" data-rm="${b.id}">Remove</button></div></div>`}).join('');
  $('bxUndoBtn')?.addEventListener('click',()=>{if(!bxUndo)return;S.box.splice(Math.min(bxUndo.i,S.box.length),0,bxUndo.b);bxUndo=null;boxChanged()});
  drawCatch();
}
$('bxList').addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t)return;const id=t.dataset.lock||t.dataset.edit||t.dataset.rm;if(!id)return;
  const i=S.box.findIndex(b=>b.id===id),b=S.box[i];if(!b)return;
  if(t.dataset.rm){bxUndo={b,i};S.box.splice(i,1);S.team.forEach(m=>{if(m.boxId===id&&!m.custom)m.boxId=null});boxChanged();return}
  if(t.dataset.edit){bxEdit=id;bxForm(b);$('bxMsg').textContent='';$('ckOut').hidden=true;if(b.ev&&ST.some(s=>b.ev[s])||b.item||b.note)document.querySelector('details.more').open=true;$('bxSp').scrollIntoView({block:'center'});$('bxSp').focus();return}
  b.lock=!b.lock;if(!b.lock)S.team.forEach(m=>{if(m.boxId===id)m.custom=false});
  if(b.lock&&S.prefs.auto===false){S.prefs.auto=true;$('autoTeam').checked=true;$('buildNow').hidden=true}
  boxChanged();
});

// ----- is a catch an upgrade? -----
$('ckBtn').addEventListener('click',async()=>{
  const c=readForm();if(!c){$('bxMsg').textContent='Type the Pokémon you caught first.';$('bxSp').focus();return}
  $('ckOut').hidden=false;$('ckOut').innerHTML='<p>Running it through the battle simulator…</p>';$('ckBtn').disabled=true;
  stopEngine();runTok=null;engBusy=false;
  const P=engineInput({auto:true,skip:bxEdit,extra:Object.assign({},c,{id:'__cand',lock:false})});
  let R=null;try{R=await callEngine('run',P,m=>{if(m.val){engCache[m.key]=m.val;touch(m.key)}else{$('ckOut').innerHTML=`<p>Running it through the battle simulator${m.name?`: ${esc(m.name)}`:''}…</p>`}})}catch(e){$('ckOut').innerHTML=`<p class="badt">The check stopped with an error: ${esc(String(e.message||e).split('\n')[0])}</p>`}
  $('ckBtn').disabled=false;saveCache();schedule(50);
  if(!R)return;
  const mine=R.options.filter(o=>o.group==='__cand').sort((a,b)=>b.solo-a.solo)[0];
  if(!mine){$('ckOut').innerHTML='<p>Could not rate this Pokémon.</p>';return}
  const root=rootName(c.species),fam=S.box.filter(b=>b.id!==c.id&&rootName(b.species)===root);
  const famBest=fam.map(b=>({b,g:S.eng&&S.eng.best&&S.eng.best[b.id]})).filter(x=>x.g).sort((x,y)=>y.g.solo-x.g.solo)[0];
  let h=`<div class="big">${rate(mine.solo)}</div><p>Battle rating as ${esc(mine.species)}${mine.species!==c.species?' once evolved':''}: wins ${pct(mine.win)} of 1-on-1s. Best set: ${esc(mine.nature)} · ${esc(mine.ability)} · ${esc(mine.item)} · ${mine.moves.map(esc).join(', ')}.</p>`;
  if(!fam.length)h+=`<p class="good sum">You don't have this family yet.</p>`;
  else if(famBest){const diff=rate(mine.solo)-rate(famBest.g.solo);
    h+=diff>0?`<p class="good sum">Upgrade: ${diff} points better than your ${esc(nameOf(famBest.b))} (${rate(famBest.g.solo)}).</p>`:diff===0?`<p class="sum">Same rating as your ${esc(nameOf(famBest.b))}.</p>`:`<p class="badt sum">Not an upgrade: your ${esc(nameOf(famBest.b))} rates ${rate(famBest.g.solo)}, ${-diff} more.</p>`}
  const inT=R.team.find(t=>t.group==='__cand');
  if(inT){const prev=new Set((S.eng&&S.eng.team)||[]);const out=[...prev].filter(g=>!R.team.some(t=>t.group===g)).map(g=>nameOf(boxById(g))).filter(Boolean);
    const gain=S.eng&&S.eng.value!=null&&S.eng.goal===R.goal?(R.value-S.eng.value)*100:null;
    h+=`<p class="good">It would make your best team${out.length?` in place of ${out.map(esc).join(', ')}`:''}${gain!=null&&gain>0.05?`, team rating +${gain.toFixed(1)}`:''}.</p>`}
  else h+=`<p>It wouldn't make your best team right now.</p>`;
  h+=`<div class="row" style="margin:8px 0 0"><button type="button" id="ckSave">${bxEdit?'Save changes':'Keep it: add to my Pokémon'}</button></div>`;
  $('ckOut').innerHTML=h;$('ckSave').addEventListener('click',()=>$('bxSave').click());
});

// load the Pokémon from your PC screenshots the first time
if(!S.seeded){S.seeded=true;if(!S.box.length){S.box=SEED.split('\n').map(parseLine).filter(Boolean).map((b,i)=>Object.assign(b,{id:'s'+i}))}save()}
setTimeout(()=>{drawStatus();schedule(0)},0);
