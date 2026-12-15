// ---------- my Pokémon ----------
let buildMsg='';
const ivSum=b=>ST.reduce((a,s)=>a+b.iv[s],0);
const zero=()=>({hp:0,atk:0,def:0,spa:0,spd:0,spe:0}),full=()=>({hp:31,atk:31,def:31,spa:31,spd:31,spe:31});
const EXTRA_AB=['Competitive','Gale Wings','Protean','Magician','Bulletproof','Pickpocket','Strong Jaw','Tough Claws','Pixilate','Aerilate','Refrigerate','Fur Coat','Gooey','Sweet Veil','Cheek Pouch','Overcoat','Mega Launcher','Grass Pelt','Symbiosis','Flower Veil','Aroma Veil'];
const ALLAB=[...new Set([...[...DX.values()].flatMap(d=>d.abilities),...EXTRA_AB])].sort((a,b)=>b.length-a.length);
const canonAb=s=>{const k=idn(s);return k?ALLAB.find(a=>idn(a)===k)||String(s).trim():''};
function finalsOf(d,depth=0){const ev=d.evos.map(sp).filter(Boolean);return!ev.length||depth>3?[d]:[...new Map(ev.flatMap(e=>finalsOf(e,depth+1)).map(x=>[x.name,x])).values()]}
function familyOf(d){let r=d;for(let i=0;i<3;i++){const p=[...DX.values()].find(x=>x.evos.includes(r.name));if(!p)break;r=p}return new Set(finalsOf(r).map(x=>x.name))}

// grade an owned or caught Pokémon for the best role of its final form
const ROLEW={'Physical sweeper':{atk:3,spe:3,hp:1,def:1,spd:1,spa:0},'Special sweeper':{spa:3,spe:3,hp:1,def:1,spd:1,atk:0},'Mixed attacker':{atk:2,spa:2,spe:3,hp:1,def:.5,spd:.5},'Bulky physical attacker':{atk:3,hp:3,def:1.5,spd:1.5,spe:.5,spa:0},'Bulky special attacker':{spa:3,hp:3,def:1.5,spd:1.5,spe:.5,atk:0},'Physical wall':{hp:3,def:3,spd:1.5,atk:.5,spa:.5,spe:.5},'Special wall':{hp:3,spd:3,def:1.5,atk:.5,spa:.5,spe:.5}};
function grade(bx){
  const d=sp(bx.species);if(!d)return null;let best=null;
  for(const f of finalsOf(d)){
    const role=roleFor(f,{iv:full(),lockNat:false}),W=Object.assign({},ROLEW[role]);
    if(role.includes('wall')){const dump=f.base.atk<f.base.spa?'atk':'spa';W[dump]=0}
    let rl=role;if(f.name==='Ditto'){Object.assign(W,{hp:3,spe:2,atk:0,def:1,spa:0,spd:1});rl='Transform copycat'}
    const sw=ST.reduce((a,s)=>a+W[s],0),ivP=ST.reduce((a,s)=>a+W[s]*bx.iv[s]/31,0)/sw*60;
    const n=NAT.find(x=>x[0]===bx.nature);let natP=10,natTxt='neutral';
    if(n&&n[1]){natP=Math.max(0,Math.min(25,10+5*(W[n[1]]-W[n[2]])));natTxt=W[n[1]]>W[n[2]]?`raises ${SL[n[1]]}${W[n[2]]===0?`, lowers unused ${SL[n[2]]}`:''}`:W[n[1]]<W[n[2]]?`lowers ${SL[n[2]]}, which matters more`:'trades two stats that matter equally'}
    else if(!bx.nature){natP=10;natTxt='not set'}
    const sc=a=>(ABS[a]??2)*(role.includes('wall')&&DEFAB.has(a)?2:1),abs=f.abilities.map(sc),mx=Math.max(...abs),mn=Math.min(...abs);
    const ab=bx.ability?canonAb(bx.ability):'';const abP=!ab?7.5:mx===mn?15:Math.max(0,Math.min(15,(sc(ab)-mn)/(mx-mn)*15));
    const tot=Math.round(ivP+natP+abP);
    if(!best||tot>best.tot)best={tot,role:rl,final:f.name,ivP:Math.round(ivP),natP:Math.round(natP),abP:Math.round(abP),natTxt,keys:ST.filter(s=>W[s]>=3),W};
  }
  return best;
}

function fromBox(bx,evolveTo){
  const m=blank();m.species=evolveTo||bx.species;if(evolveTo&&evolveTo!==bx.species)m.evolveFrom=bx.species;
  m.lv=bx.lv||50;m.iv=Object.assign(full(),bx.iv);m.boxId=bx.id;m.role='Auto';
  if(bx.ev)m.ev=Object.assign(zero(),bx.ev);if(bx.item)m.item=bx.item;if(bx.moves&&bx.moves.length)m.moves=[...bx.moves,'','','',''].slice(0,4);
  if(bx.nature){m.nature=bx.nature;m.lockNat=true}
  if(bx.ability){m.ability=canonAb(bx.ability);m.lockAb=true}
  return m;
}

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

// your Pokémon from the PC screenshots, loaded once
const SEED=`Onion King (Farfetch'd) Lv73 Hardy Keen Eye 15/15/15/15/15/15 EVs 13/252/14/23/8/200 @ Stick | Leaf Blade, Slash, Fly, Brave Bird
Crash Out (Primeape) Lv50 Gentle Anger Point 17/17/18/18/1/11 EVs 17/252/15/17/7/202 @ Black Belt | Strength, Fire Punch, Ice Punch, Brick Break
Blastoise Lv76 Serious Torrent 15/15/15/15/15/15 EVs 130/87/146/32/39/76 | Ice Beam, Surf, Toxic, Aqua Tail
Marowak Lv100 Naughty Lightningrod 9/18/11/30/5/20 EVs 211/252/23/8/0/16 @ Thick Club | Earthquake, Stone Edge, Bonemerang, Swords Dance
Butterfree Lv100 Careful Compoundeyes 17/22/19/17/19/8 EVs 25/76/44/143/27/195 @ Wise Glasses | Air Cutter, Bug Buzz, Giga Drain, Quiver Dance
Psyduck Lv31 Adamant Damp 27/26/26/30/13/20 | Aqua Tail, Soak, Psybeam, Psych Up
Slowpoke Lv32 Hasty Own Tempo 4/14/1/10/3/12 @ King's Rock | Zen Headbutt, Amnesia, Surf, Rest
Mankey Lv7 Hardy Anger Point 13/16/31/15/26/26 | Focus Energy, Covet, Tackle, Fury Swipes
Clefairy Lv8 Relaxed Magic Guard 9/29/28/16/16/30 | Stored Power, Defense Curl, Sing, Minimize
Machoke Lv47 Naughty Guts 1/3/2/22/5/17 | Dual Chop, Detect, Close Combat, Double-Edge
Magnezone Lv73 Bold Sturdy 19/6/25/21/30/16 EVs 15/46/43/137/17/252 @ Magnet | Thunderbolt, Tri Attack, Flash, Flash Cannon
YOU (Ditto) Lv50 Calm Imposter 30/18/0/14/7/13 EVs 252/0/0/0/80/0 @ Quick Claw | Transform
Golenome (Golem) Lv50 Relaxed Sturdy 21/5/27/2/30/3 EVs 252/0/6/0/252/0 @ Leftovers | Stealth Rock, Counter, Metronome, Seismic Toss
Persian Lv62 Lonely Technician 5/10/9/7/9/25 EVs 4/252/0/2/0/252 @ Silk Scarf | Fake Out, Night Slash, Return, Pay Day
Muk Lv49 Lonely Sticky Hold 8/22/6/15/15/29 EVs 252/0/0/0/252/0 | Sludge, Mud Bomb, Smog, Mud Shot
Jigglypuff Lv5 Relaxed Competitive 31/8/26/13/19/0 | Tackle, Defense Curl, Echoed Voice, Pound
Slowpoke Lv33 Serious Own Tempo 24/22/8/30/23/1 | Amnesia, Surf, Rest, Slack Off`;

// ----- form -----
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
  $('bxTitle').textContent=b?`Edit ${b.note||b.species}`:'Add a Pokémon or check a catch';$('bxSave').textContent=b?'Save changes':'Add to my Pokémon';$('bxCancel').hidden=!b;
}
function readForm(){
  const d=sp($('bxSp').value);if(!d)return null;
  const iv={},ev={};ST.forEach(s=>{iv[s]=Math.max(0,Math.min(31,Math.round(+$('bxIv-'+s).value||0)));ev[s]=Math.max(0,Math.min(252,Math.round(+$('bxEv-'+s).value||0)))});
  return{id:bxEdit||newId(),species:d.name,nature:$('bxNat').value,ability:canonAb($('bxAb').value),lv:Math.max(1,Math.min(100,Math.round(+$('bxLv').value||50))),note:$('bxNote').value.trim(),iv,ev,item:$('bxIt').value.trim(),moves:[0,1,2,3].map(i=>$('bxM'+i).value.trim()).filter(Boolean).map(s=>mvOf(s)?.name||s)};
}
$('bxSave').addEventListener('click',()=>{
  const e=readForm();if(!e){$('bxMsg').textContent='Type a Pokémon name from the list first.';$('bxSp').focus();return}
  if(bxEdit){const i=S.box.findIndex(b=>b.id===bxEdit);if(i>=0)S.box[i]=e}else S.box.unshift(e);
  $('bxMsg').textContent=`${bxEdit?'Saved':'Added'} ${e.note||e.species}.`;bxEdit=null;bxForm(null);$('ckOut').hidden=true;save();drawBox();$('bxSp').focus();
});
$('bxCancel').addEventListener('click',()=>{bxEdit=null;bxForm(null);$('bxMsg').textContent='';$('ckOut').hidden=true});
$('bxPasteBtn').addEventListener('click',()=>{
  let lines=$('bxPaste').value.split(/\n/).map(s=>s.trim()).filter(Boolean);
  if(lines.length===1&&!/\d/.test(lines[0]))lines=lines[0].split(',').map(s=>s.trim()).filter(Boolean);
  const ok=[],bad=[];lines.forEach(l=>{const e=parseLine(l);e?ok.push(e):bad.push(l)});
  S.box.unshift(...ok);save();drawBox();
  $('bxPasteMsg').textContent=`Added ${ok.length} Pokémon.${bad.length?` Couldn't read: ${bad.join('; ')}.`:''}`;
  $('bxPaste').value=bad.join('\n');
});
$('bxCopy').addEventListener('click',async()=>{const txt=S.box.map(lineOf).join('\n');try{await navigator.clipboard.writeText(txt);$('bxPasteMsg').textContent=`Copied ${S.box.length} lines. Paste them into this box on another device to move your list.`}catch(e){$('bxPaste').value=txt;$('bxPaste').select();$('bxPasteMsg').textContent='Copying was blocked, so your list is in the box above: select it and copy.'}});
$('bxQ').addEventListener('input',drawBox);$('bxSort').addEventListener('change',drawBox);

function drawBox(){
  const q=$('bxQ').value.trim().toLowerCase(),sort=$('bxSort').value;
  let list=S.box.map((b,i)=>({b,i,g:grade(b)})).filter(({b})=>!q||(b.species+' '+b.note+' '+b.nature+' '+(sp(b.species)?.types.join(' ')||'')).toLowerCase().includes(q));
  if(sort==='grade')list.sort((x,y)=>(y.g?.tot??-1)-(x.g?.tot??-1));else if(sort==='name')list.sort((x,y)=>x.b.species.localeCompare(y.b.species));
  $('bxCount').innerHTML=S.box.length?`${S.box.length} Pokémon saved${q?`, ${list.length} match`:''}.${bxUndo?' <button type="button" class="ghost" id="bxUndoBtn">Undo remove</button>':''}`:'Nothing saved yet. Add your Pokémon above, one at a time or as a pasted list.';
  $('bxList').innerHTML=list.map(({b,g})=>{const d=sp(b.species);const evo=g&&g.final!==b.species?` as ${esc(g.final)}`:'';
    return`<div class="panel bx"><div class="bxh"><div><b>${esc(b.note||b.species)}</b>${b.note?`<span class="note"> ${esc(b.species)}</span>`:''}</div>${g?`<span class="gr" style="--g:${g.tot}">${g.tot}</span>`:''}</div><span class="chips">${d?d.types.map(chip).join(''):''}</span><span>${esc(b.nature||'Nature not set')} · ${esc(b.ability||'Ability not set')} · Lv ${b.lv}${b.item?` · ${esc(b.item)}`:''}</span>${g?`<span class="note">Grade${evo}, ${esc(g.role.toLowerCase())}</span>`:''}<div class="ivr">${ST.map(s=>`<span class="${b.iv[s]<20&&g&&g.W[s]>=3?'lo':g&&g.W[s]>=3?'key':''}">${SL[s]}<br>${b.iv[s]}</span>`).join('')}</div>${b.moves&&b.moves.length?`<span class="note">${b.moves.map(esc).join(' · ')}</span>`:''}<div class="btns"><button type="button" data-team="${esc(b.id)}">Add to team</button><button type="button" class="ghost" data-edit="${esc(b.id)}">Edit</button><button type="button" class="ghost" data-rm="${esc(b.id)}">Remove</button></div></div>`}).join('');
  $('bxUndoBtn')?.addEventListener('click',()=>{if(!bxUndo)return;S.box.splice(Math.min(bxUndo.i,S.box.length),0,bxUndo.b);bxUndo=null;save();drawBox()});
}
$('bxList').addEventListener('click',e=>{
  const t=e.target,id=t.dataset.team||t.dataset.edit||t.dataset.rm;if(!id)return;
  const i=S.box.findIndex(b=>b.id===id),b=S.box[i];if(!b)return;
  if(t.dataset.rm){bxUndo={b,i};S.box.splice(i,1);save();drawBox();return}
  if(t.dataset.edit){bxEdit=id;bxForm(b);$('bxMsg').textContent='';$('ckOut').hidden=true;if(b.ev&&ST.some(s=>b.ev[s])||b.item||b.note)document.querySelector('details.more').open=true;$('bxSp').scrollIntoView({block:'center'});$('bxSp').focus();return}
  snap();let slot=S.team.findIndex(m=>!sp(m.species));if(slot<0)slot=S.sel;
  S.team[slot]=fromBox(b);S.sel=slot;optimizeMember(slot);S.edited=true;save();location.hash='#team';drawAll();
});

// ----- best team from owned Pokémon (each judged as its final evolution) -----
function soloEval(bx){
  const d=sp(bx.species);if(!d)return null;const ones=oppFor(50).map(()=>1);let best=null;
  for(const f of finalsOf(d)){const m=fromBox(bx,f.name);m.lv=50;const r=optimizeM(m,{w:ones,any:false,others:[]});
    const st=stats(m),c={b:bx,m,arr:r.arr,score:r.score,d:f,final:f.name,bst:ST.reduce((a,s)=>a+f.base[s],0),bulk:Math.min(1.5,st.hp*(st.def+st.spd)/2/20000)};if(!best||c.score>best.score)best=c}
  return best;
}
function pickBest(entries,cache){
  const bySp=new Map();
  entries.forEach(b=>{const k=b.id+lineOf(b)+S.prefs.goal,c=cache&&cache.get(k)||soloEval(b);if(!c)return;cache&&cache.set(k,c);const o=bySp.get(c.final);if(!o||c.score>o.score)bySp.set(c.final,c)});
  const cands=[...bySp.values()],pick=[];if(!cands.length)return pick;
  const value=set=>{const n=set[0].arr.length;let cov=0;for(let j=0;j<n;j++){let mx=0;for(const c of set)if(c.arr[j]>mx)mx=c.arr[j];cov+=mx}cov/=n;
    let pen=0;TYPES.forEach(t=>{const w=set.reduce((a,c)=>{const v=defMult(t,{types:c.d.types,ability:c.m.ability});return a+(v>1?1:v<1?-1:0)},0);if(w>0)pen+=w});
    const avg=k=>set.reduce((a,c)=>a+c[k],0)/set.length;return cov+.5*avg('score')+.25*avg('bulk')-.03*pen+.1*avg('bst')/600};
  while(pick.length<6&&cands.length){let bi=0,bv=-1e9;cands.forEach((c,i)=>{const v=value([...pick,c]);if(v>bv){bv=v;bi=i}});pick.push(cands.splice(bi,1)[0])}
  return pick;
}
const soloCache=new Map();
function bestTeam(silent){
  if(!S.box.length){location.hash='#box';$('bxMsg').textContent='Save some of your Pokémon first, then build a team from them.';return}
  const pick=pickBest(S.box,soloCache);
  if(!silent)snap();
  S.team=[...pick.map(c=>{const m=fromBox(c.b,c.final);m.lv=S.prefs.goal==='pvp'?50:Math.max(50,c.b.lv||50);return m}),...Array(6).fill(0).map(blank)].slice(0,6);S.sel=0;
  S.team.forEach((m,i)=>optimizeMember(i));S.team.forEach((m,i)=>optimizeMember(i));
  S.edited=true;save();
  const evo=pick.filter(c=>c.final!==c.b.species);
  buildMsg=`Built from your ${S.box.length} saved Pokémon: ${pick.map(c=>esc(c.b.note||c.b.species)).join(', ')}. Each keeps its own nature and IVs.${evo.length?` Evolve first: ${evo.map(c=>`${esc(c.b.note||c.b.species)} into ${esc(c.final)}`).join(', ')}.`:''} <a href="#box">Edit my Pokémon</a>`;
  if(!silent){location.hash='#team';drawAll()}
}
$('bestTeam').addEventListener('click',()=>bestTeam());$('bestTeam2').addEventListener('click',()=>bestTeam());

// ----- is a catch an upgrade? -----
$('ckBtn').addEventListener('click',()=>{
  const c=readForm();if(!c){$('bxMsg').textContent='Type the Pokémon you caught first.';$('bxSp').focus();return}
  $('ckOut').hidden=false;$('ckOut').innerHTML='<p>Checking against your Pokémon…</p>';
  setTimeout(()=>{
    const g=grade(c),fam=familyOf(sp(c.species));
    const mine=S.box.filter(b=>b.id!==c.id&&sp(b.species)&&[...familyOf(sp(b.species))].some(x=>fam.has(x))).map(b=>({b,g:grade(b)})).sort((x,y)=>y.g.tot-x.g.tot);
    const top=mine[0];let h=`<div class="big">${g.tot}/100</div><p>As ${g.final===c.species?'':'a future '}<b>${esc(g.final)}</b> (${esc(g.role.toLowerCase())}): IVs ${g.ivP}/60, nature ${g.natP}/25 (${esc(g.natTxt)}), ability ${g.abP}/15. Key stats: ${g.keys.map(s=>`${SL[s]} ${c.iv[s]}`).join(', ')}.</p>`;
    if(!top)h+=`<p class="good sum">Upgrade: you don't own any ${esc([...fam].join(' or '))} yet.</p>`;
    else{const diff=g.tot-top.g.tot,better=ST.filter(s=>g.W[s]>=3&&c.iv[s]!==top.b.iv[s]).map(s=>`${SL[s]} ${c.iv[s]} vs ${top.b.iv[s]}`);
      h+=diff>0?`<p class="good sum">Upgrade, ${diff} points better than your ${esc(top.b.note||top.b.species)} (${top.g.tot}).</p>`:diff===0?`<p class="sum">Same grade as your ${esc(top.b.note||top.b.species)} (${top.g.tot}).</p>`:`<p class="badt sum">Not an upgrade: your ${esc(top.b.note||top.b.species)} grades ${top.g.tot}, ${-diff} more.</p>`;
      if(better.length)h+=`<p>Key IVs: ${esc(better.join(', '))}.${c.nature!==top.b.nature?` Nature: ${esc(c.nature||'not set')} vs ${esc(top.b.nature||'not set')}.`:''}</p>`}
    const before=pickBest(S.box,soloCache),after=pickBest([...S.box.filter(b=>b.id!==c.id),c],soloCache);
    const inA=after.find(x=>x.b===c);
    if(inA){const out=before.filter(x=>!after.some(y=>y.b===x.b));h+=`<p class="good">Would make your best team as ${esc(inA.final)}${out.length?`, replacing ${out.map(x=>esc(x.b.note||x.b.species)).join(', ')}`:''}.</p>`}
    else h+=`<p>Wouldn't make your best team right now.</p>`;
    h+=`<div class="row" style="margin:8px 0 0"><button type="button" id="ckSave">${bxEdit?'Save changes':'Keep it: add to my Pokémon'}</button></div>`;
    $('ckOut').innerHTML=h;$('ckSave').addEventListener('click',()=>$('bxSave').click());
  },20);
});

// load the Pokémon from your PC screenshots the first time
if(!S.seeded){S.seeded=true;if(!S.box.length){S.box=SEED.split('\n').map(parseLine).filter(Boolean);if(!S.edited)bestTeam(true)}save()}
