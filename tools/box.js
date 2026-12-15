// ---------- my Pokémon ----------
let buildMsg='';
const ivSum=b=>ST.reduce((a,s)=>a+b.iv[s],0);
function fromBox(bx){
  const m=blank();m.species=bx.species;m.lv=bx.lv||50;m.iv=Object.assign({},bx.iv);m.boxId=bx.id;m.role='Auto';
  if(bx.nature){m.nature=bx.nature;m.lockNat=true}
  if(bx.ability){m.ability=bx.ability;m.lockAb=true}
  return m;
}
let bxEdit=null,bxUndo=null;
$('bxNat').innerHTML='<option value="">Not set</option>'+NAT.map(n=>`<option value="${n[0]}">${n[0]}${n[1]?` (+${SL[n[1]]} −${SL[n[2]]})`:''}</option>`).join('');
$('bxIv').innerHTML=ST.map(s=>`<label>${SL[s]}<input id="bxIv-${s}" type="number" min="0" max="31" inputmode="numeric" value="31"></label>`).join('');
const bxAbs=()=>{const d=sp($('bxSp').value),v=$('bxAb').value;$('bxAb').innerHTML='<option value="">Not set</option>'+(d?d.abilities.map(a=>`<option>${esc(a)}</option>`).join(''):'');if(d&&d.abilities.includes(v))$('bxAb').value=v};
$('bxSp').addEventListener('change',()=>{const d=sp($('bxSp').value);if(d)$('bxSp').value=d.name;bxAbs()});
function bxForm(b){
  $('bxSp').value=b?b.species:'';bxAbs();$('bxAb').value=b?b.ability:'';$('bxNat').value=b?b.nature:'';$('bxLv').value=b?b.lv:50;$('bxNote').value=b?b.note:'';
  ST.forEach(s=>$('bxIv-'+s).value=b?b.iv[s]:31);
  $('bxTitle').textContent=b?`Edit ${b.note||b.species}`:'Add a Pokémon';$('bxSave').textContent=b?'Save changes':'Add to my Pokémon';$('bxCancel').hidden=!b;
}
$('bxSave').addEventListener('click',()=>{
  const d=sp($('bxSp').value);if(!d){$('bxMsg').textContent='Type a Pokémon name from the list first.';$('bxSp').focus();return}
  const iv={};ST.forEach(s=>iv[s]=Math.max(0,Math.min(31,Math.round(+$('bxIv-'+s).value||0))));
  const e={id:bxEdit||('b'+Date.now().toString(36)+Math.random().toString(36).slice(2,5)),species:d.name,nature:$('bxNat').value,ability:$('bxAb').value,lv:Math.max(1,Math.min(100,Math.round(+$('bxLv').value||50))),note:$('bxNote').value.trim(),iv};
  if(bxEdit){const i=S.box.findIndex(b=>b.id===bxEdit);if(i>=0)S.box[i]=e}else S.box.unshift(e);
  $('bxMsg').textContent=`${bxEdit?'Saved':'Added'} ${e.note||e.species}.`;bxEdit=null;bxForm(null);save();drawBox();$('bxSp').focus();
});
$('bxCancel').addEventListener('click',()=>{bxEdit=null;bxForm(null);$('bxMsg').textContent=''});
function parseLine(line){
  const ivm=line.match(/(\d{1,2})\s*[\/,\s]\s*(\d{1,2})\s*[\/,\s]\s*(\d{1,2})\s*[\/,\s]\s*(\d{1,2})\s*[\/,\s]\s*(\d{1,2})\s*[\/,\s]\s*(\d{1,2})/);
  let rest=ivm?line.replace(ivm[0],' '):line;
  let lv=50;const lm=rest.match(/\b(?:lv\.?|lvl|level|l)\s*(\d{1,3})\b/i);if(lm){lv=Math.min(100,+lm[1]);rest=rest.replace(lm[0],' ')}
  let words=rest.replace(/[@()\[\]:|]/g,' ').split(/\s+/).filter(Boolean),nature='';
  const ni=words.findIndex(w=>NAT.some(n=>n[0].toLowerCase()===w.toLowerCase()));
  if(ni>=0){nature=NAT.find(n=>n[0].toLowerCase()===words[ni].toLowerCase())[0];words.splice(ni,1)}
  for(let k=Math.min(3,words.length);k>0;k--){
    const d=sp(words.slice(0,k).join(' '))||sp(words.slice(0,k).join('-'));
    if(!d)continue;
    const tail=words.slice(k).join(' ').toLowerCase(),ability=d.abilities.find(a=>tail.includes(a.toLowerCase()))||'';
    const iv={};ST.forEach((s,i)=>iv[s]=ivm?Math.min(31,+ivm[i+1]):31);
    return{id:'b'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),species:d.name,nature,ability,lv,note:'',iv};
  }
  return null;
}
$('bxPasteBtn').addEventListener('click',()=>{
  const raw=$('bxPaste').value;let lines=raw.split(/\n/).map(s=>s.trim()).filter(Boolean);
  if(lines.length===1&&!/\d/.test(lines[0]))lines=lines[0].split(',').map(s=>s.trim()).filter(Boolean);
  const ok=[],bad=[];lines.forEach(l=>{const e=parseLine(l);e?ok.push(e):bad.push(l)});
  S.box.unshift(...ok);save();drawBox();
  $('bxPasteMsg').textContent=`Added ${ok.length} Pokémon.${bad.length?` Couldn't read: ${bad.join('; ')}.`:''}`;
  $('bxPaste').value=bad.join('\n');
});
$('bxQ').addEventListener('input',drawBox);
function drawBox(){
  const q=$('bxQ').value.trim().toLowerCase();
  const list=S.box.filter(b=>!q||(b.species+' '+b.note+' '+b.nature+' '+sp(b.species)?.types.join(' ')).toLowerCase().includes(q));
  $('bxCount').innerHTML=S.box.length?`${S.box.length} Pokémon saved${q?`, ${list.length} match`:''}.${bxUndo?' <button type="button" class="ghost" id="bxUndoBtn">Undo remove</button>':''}`:'Nothing saved yet. Add your Pokémon above, one at a time or as a pasted list.';
  $('bxList').innerHTML=list.map(b=>{const d=sp(b.species);return`<div class="panel bx"><b>${esc(b.note||b.species)}</b>${b.note?`<span class="note">${esc(b.species)}</span>`:''}<span class="chips">${d?d.types.map(chip).join(''):''}</span><span>${esc(b.nature||'Nature not set')} · ${esc(b.ability||'Ability not set')} · Lv ${b.lv}</span><div class="ivr">${ST.map(s=>`<span class="${b.iv[s]<20?'lo':''}">${SL[s]}<br>${b.iv[s]}</span>`).join('')}</div><div class="btns"><button type="button" data-team="${esc(b.id)}">Add to team</button><button type="button" class="ghost" data-edit="${esc(b.id)}">Edit</button><button type="button" class="ghost" data-rm="${esc(b.id)}">Remove</button></div></div>`}).join('');
  $('bxUndoBtn')?.addEventListener('click',()=>{if(!bxUndo)return;S.box.splice(Math.min(bxUndo.i,S.box.length),0,bxUndo.b);bxUndo=null;save();drawBox()});
}
$('bxList').addEventListener('click',e=>{
  const t=e.target,id=t.dataset.team||t.dataset.edit||t.dataset.rm;if(!id)return;
  const i=S.box.findIndex(b=>b.id===id),b=S.box[i];if(!b)return;
  if(t.dataset.rm){bxUndo={b,i};S.box.splice(i,1);save();drawBox();return}
  if(t.dataset.edit){bxEdit=id;bxForm(b);$('bxMsg').textContent='';$('bxSp').scrollIntoView({block:'center'});$('bxSp').focus();return}
  snap();let slot=S.team.findIndex(m=>!sp(m.species));if(slot<0)slot=S.sel;
  S.team[slot]=fromBox(b);S.sel=slot;optimizeMember(slot);S.edited=true;save();location.hash='#team';drawAll();
});
// pick the six owned Pokémon that work best together
function bestTeam(){
  if(!S.box.length){location.hash='#box';$('bxMsg').textContent='Save some of your Pokémon first, then build a team from them.';return}
  const lv=50,ones=oppFor(lv).map(()=>1),bySp=new Map();
  S.box.forEach(b=>{const m=fromBox(b);if(!sp(m.species))return;const r=optimizeM(m,{w:ones,any:false,others:[]});const d=sp(m.species);
    const c={b,m,arr:r.arr,score:r.score,d,bst:ST.reduce((a,s)=>a+d.base[s],0)};const o=bySp.get(d.name);if(!o||c.score>o.score)bySp.set(d.name,c)});
  const cands=[...bySp.values()],pick=[];
  const value=set=>{const n=set[0].arr.length;let cov=0;for(let j=0;j<n;j++){let mx=0;for(const c of set)if(c.arr[j]>mx)mx=c.arr[j];cov+=mx}cov/=n;
    let pen=0;TYPES.forEach(t=>{const w=set.reduce((a,c)=>{const v=defMult(t,{types:c.d.types,ability:c.m.ability});return a+(v>1?1:v<1?-1:0)},0);if(w>0)pen+=w});
    return cov+.3*set.reduce((a,c)=>a+c.score,0)/set.length-.03*pen+.05*set.reduce((a,c)=>a+c.bst,0)/set.length/600};
  while(pick.length<6&&cands.length){let bi=0,bv=-1e9;cands.forEach((c,i)=>{const v=value([...pick,c]);if(v>bv){bv=v;bi=i}});pick.push(cands.splice(bi,1)[0])}
  snap();S.team=[...pick.map(c=>fromBox(c.b)),...Array(6).fill(0).map(blank)].slice(0,6);S.sel=0;
  S.team.forEach((m,i)=>optimizeMember(i));S.team.forEach((m,i)=>optimizeMember(i));
  S.edited=true;save();
  buildMsg=`Built from your ${S.box.length} saved Pokémon: ${pick.map(c=>esc(c.b.note||c.b.species)).join(', ')}. Each is optimized with its own nature and IVs. <a href="#box">Edit my Pokémon</a>`;
  location.hash='#team';drawAll();
}
$('bestTeam').addEventListener('click',bestTeam);$('bestTeam2').addEventListener('click',bestTeam);
