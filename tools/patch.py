import re,os,sys
here=os.path.dirname(os.path.abspath(__file__))
P=lambda f:os.path.join(here,f)
OUT=sys.argv[1] if len(sys.argv)>1 else 'index.html'
t=open(P('template.html')).read()
def rep(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:70]); t=t.replace(a,b)

# ---------- head ----------
META='<meta name="claude:search" content="A PokeMMO team planner with a red header and three tabs. Team &amp; EVs fills six slots with your best team from the Pokémon you own, rated by a Gen 5 battle simulator, with locks, Metronome, Ditto and move-type options, Pokémon worth catching next, a damage calculator and EV optimizers. My Pokémon rates each saved Pokémon out of 100 and flags when a better copy is worth catching. Money planner ranks farming methods such as gym rematches, Pay Day and Pickup by profit per hour.">'
t,n=re.subn(r'<meta name="claude:search" content="[^"]*">',META,t,count=1);assert n==1

rep(".money-head{", """.setup{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:end;margin-bottom:8px}.setup>label{flex:0 1 230px}
.chk[hidden]{display:none!important}.chk{display:flex!important;align-items:center;gap:8px;min-height:44px;font-size:15px;color:var(--ink)!important;flex:0 0 auto!important}.chk input{width:22px;height:22px;min-height:0;accent-color:var(--red);flex:none}
.status{min-height:28px;margin:0 0 12px;font-size:15px}.status p{margin:4px 0}
.prog{height:6px;border-radius:3px;background:var(--line);overflow:hidden;max-width:420px}.prog i{display:block;height:100%;background:var(--red)}
@media(prefers-reduced-motion:no-preference){.prog i{transition:width .3s}}
.slotw{position:relative;display:grid}
.slot>b:first-child{padding-right:36px}
.lk{position:absolute;top:6px;right:6px;width:40px;height:40px;min-height:0;padding:0;border-radius:10px;display:grid;place-items:center;background:var(--bg);color:var(--mute);border:1px solid var(--line)}
.lk svg{width:18px;height:18px}.lk[aria-pressed=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.tag{display:inline-block;font-size:12px;font-weight:700;padding:1px 8px;border-radius:999px;background:var(--bg);border:1px solid var(--line);color:var(--ink)}
.tag.on{border-color:var(--blue);color:var(--blue)}.tag.lock{background:var(--ink);color:var(--bg);border-color:var(--ink)}.tag.up{border-color:var(--good);color:var(--good)}
.slot .tag{justify-self:start}
.why{background:var(--bg);border-radius:12px;padding:10px 14px;font-size:15px;margin-top:10px}.why p{margin:4px 0}.why button{margin-top:6px}
.regbar{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 16px}.regbar button{min-height:44px;padding:4px 16px;border-radius:999px;border:2px solid var(--line);background:transparent;color:var(--ink);font:inherit;font-size:15px;font-weight:700;cursor:pointer}.regbar button[aria-pressed=true]{background:var(--ink);border-color:var(--ink);color:var(--bg)}
#catchTList h3,#catchB h3{margin:24px 0 8px}.crows{display:grid;gap:6px;margin:8px 0}.crow{background:var(--card);border:1px solid var(--line);border-radius:12px}.crow summary,.crow.plain{display:grid;grid-template-columns:minmax(170px,1.2fr) minmax(120px,.8fr) 3fr auto;gap:4px 14px;align-items:center;min-height:44px;padding:6px 14px;font-size:14px}.crow summary{cursor:pointer;list-style:none}.crow summary::-webkit-details-marker{display:none}.crow .cn b{font-size:16px}.crow .cs b{font-size:inherit}.crow .cr{font-weight:700;text-align:right;white-space:nowrap}.crow .cb{padding:4px 14px 14px;display:grid;gap:6px;justify-items:start}.crow .cb:empty{display:none}.crow .cb ul{margin:0;padding-left:18px;font-size:14px}
@media(max-width:700px){.crow summary,.crow.plain{grid-template-columns:1fr auto}.crow .cn{grid-column:1}.crow .cr{grid-column:2;grid-row:1}.crow .chips,.crow .cs{grid-column:1/-1}}
.where li b{font-size:inherit}.cline{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px;align-items:start}.ctick{display:inline-flex;flex-direction:row;align-items:center;gap:8px;min-height:44px;min-width:44px;font-size:14px;font-weight:700;color:var(--ink);cursor:pointer;margin:0}.ctick input{width:22px;height:22px;min-height:0;margin:0;padding:0;accent-color:var(--good);cursor:pointer}.ctick input:disabled{cursor:default}.cline .ctick{justify-content:center}.cline .ctick>span:not(.sr){display:none}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.regbar .rc{font-weight:400;font-size:13px;font-variant-numeric:tabular-nums;margin-left:4px}.cprog{max-width:420px}.cprog p{margin:0 0 6px}
.sugs .panel{margin-top:0}
.sugs{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px}
.where{font-size:14px;background:var(--bg);border-radius:10px;padding:8px 10px}.where .wt{font-weight:700;font-size:13px}.where ul{margin:2px 0 0;padding-left:18px}.where li{margin:2px 0}
.sug{display:grid;gap:6px;align-content:start}.sug b{font-size:18px}.sug ul{margin:0;padding-left:18px;font-size:14px}.sug button{justify-self:start}
.gain{flex:none;font-weight:800;font-size:20px;color:var(--good)}
.boxlist{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px}.bx{display:grid;gap:6px;align-content:start}.bx b{font-size:18px}.bx p{margin:0}.up{color:var(--good)}
.ivr{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;font-size:13px;text-align:center}.ivr span{background:var(--bg);border-radius:8px;padding:3px 0;font-variant-numeric:tabular-nums}.ivr .lo{color:var(--bad);font-weight:700;outline:2px solid color-mix(in srgb,var(--bad) 45%,transparent)}.ivr .key{outline:2px solid color-mix(in srgb,var(--blue) 45%,transparent)}
.ivin{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;margin-bottom:10px}.ivin input{padding:8px 4px;text-align:center}
textarea{font:inherit;font-size:16px;color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:8px 10px;width:100%;resize:vertical}
.btns{display:flex;flex-wrap:wrap;gap:6px}.btns button{padding:6px 12px}
.bxh{display:flex;justify-content:space-between;gap:8px;align-items:start}.gr{flex:none;min-width:48px;height:48px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:18px;color:#fff;background:hsl(calc(var(--g) * 1.2) 70% 29%)}.gr.wait{background:var(--line);color:var(--mute)}
details.more{margin-top:4px}details.more summary{cursor:pointer;font-weight:500;min-height:44px;display:flex;align-items:center;color:var(--blue)}
details.how{margin:0 0 16px;font-size:14px;max-width:80ch}
details.avoid{margin:0 0 10px;font-size:14px;max-width:80ch}details.avoid summary{cursor:pointer;color:var(--blue);font-weight:500;min-height:44px;display:flex;align-items:center}details.avoid p{margin:6px 0}details.avoid .sm{color:var(--mute);font-size:13px}
.tychips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
.tyc{min-height:44px;padding:4px 14px;border-radius:999px;border:2px solid var(--c);background:var(--c);color:#fff;font:inherit;font-size:14px;font-weight:700;cursor:pointer;text-shadow:0 1px 0 rgb(0 0 0/.25)}
.tyc[aria-pressed=true]{background:transparent;color:var(--ink);text-decoration:line-through;text-decoration-thickness:2px;text-shadow:none}
.tyc:focus-visible{outline:3px solid var(--blue);outline-offset:2px}details.how summary{cursor:pointer;color:var(--blue);font-weight:500;min-height:36px;display:flex;align-items:center}details.how p{margin:6px 0}
nav{overflow-x:auto;max-width:100%}nav a{white-space:nowrap;flex:none}@media(max-width:600px){nav{margin-left:0}nav a{padding:10px 12px;font-size:15px}}
.money-head{""")

rep('<p>Plan EV spreads and team coverage with Gen 5 numbers, then pick the money route that pays best for your time.</p>',
    '<p>Your best team from the Pokémon you own, rated by a battle simulator, plus what to catch next and the money route that pays best for your time.</p>')

# ---------- team tab ----------
rep("""    <div class="team" id="team" aria-label="Team slots"></div>""","""    <div class="setup">
      <label>Goal<select id="goal"><option value="pvp">PvP singles (level 50)</option><option value="pve">PvE: gyms and Elite Four</option></select></label>
      <label>How often you click Metronome<select id="metroPlay"><option value="0.1">Rarely (1 battle in 10)</option><option value="0.25">Sometimes (1 in 4)</option><option value="0.5">Often (1 in 2)</option><option value="1">Every battle</option></select></label>
      <label class="chk"><input type="checkbox" id="autoTeam">Auto-pick my best team</label>
      <label class="chk"><input type="checkbox" id="metroOn">Give Metronome to all that can learn it</label>
      <label class="chk"><input type="checkbox" id="dittoOn">Always bring Ditto</label>
      <button id="buildNow" type="button">Build best team now</button>
    </div>
    <details class="avoid"><summary id="avoidSum">Move types to leave out</summary>
      <p>Tap a type to leave its moves out of every set the optimizer builds. Moves you set by hand are kept.</p>
      <div class="tychips" id="avoidChips"></div>
      <p class="sm">PokeMMO has no Fairy type, so Fairy here means Charm, Sweet Kiss and Moonlight, the moves that are Fairy in newer games.</p>
    </details>
    <div class="status" id="engNote" role="status" aria-live="polite"></div>
    <details class="how"><summary>How the ratings work</summary>
      <p>Every set is played out turn by turn against the 320 Pokémon you're most likely to meet, at level 50: their usual moves, items, setup moves and status. A rating of 100 would mean beating all of them without taking damage. A fresh 1-on-1 counts for most of it; switching in on one of their attacks counts for the rest, so bulk and resistances matter too. Choice items lose points for locking you into one move, and Metronome is clicked as often as you set above.</p>
      <p>For each Pokémon the optimizer tries the moves it can learn by level up, TM and tutor (plus any it already knows), minus the move types you leave out, every useful item, nature-fitting EV spreads and its abilities, and keeps the best. The team is the six whose strengths cover each other best, then each member's set is tuned for the team: one may give up some of its own rating to cover what the other five lose to, or to set Stealth Rock for everyone. Your IVs and nature are always used as they are.</p>
    </details>
    <div class="team" id="team" aria-label="Team slots"></div>""")
rep('<p class="note" id="sampleNote">Starts with a sample team. Pick a slot to change it; everything you enter is saved in this browser.</p>',
    '<p class="note" id="sampleNote">Pick a slot to see why it was chosen or to change it. Changing a Pokémon locks it as you set it; the lock button keeps a Pokémon on the team. Everything is saved in this browser.</p>')
rep("""            <label>Item<select id="it"></select></label>
          </div>""","""            <label>Item<select id="it"></select></label>
          </div>
          <div class="row">
            <button id="optOne" type="button">Optimize this Pokémon</button>
            <label class="chk"><input type="checkbox" id="lockNat">Keep this nature and ability</label>
          </div>
          <div class="why" id="why"></div>""")
rep("""<div class="row" style="margin:8px 0 0"><button class="ghost" id="undoBtn" type="button">Undo</button>""","""<p class="note" id="mvWarn" style="margin:4px 0 0"></p>
          <div class="row" style="margin:8px 0 0"><button class="ghost" id="undoBtn" type="button">Undo</button>""")
rep('<a href="#money" id="navMoney">Money planner</a>','<a href="#box" id="navBox">My Pokémon</a><a href="#money" id="navMoney">Money planner</a>')
rep('<section id="moneyView" class="band" hidden>',open(P('box.html')).read()+'<section id="moneyView" class="band" hidden>')
rep("""    <h2 style="margin-top:36px">Team type check</h2>""","""    <h2 style="margin-top:36px" id="catchT">Worth catching next</h2>
    <p class="sub" id="catchSubT"></p>
    <div class="regbar" role="group" aria-label="Region"></div>
    <div id="catchTList"></div>
    <h2 style="margin-top:36px">Team type check</h2>""")
rep("Damage uses the Gen 5 formula with simplified rounding and can be off by a point.</p>",
    "Damage uses the Gen 5 formula with simplified rounding and can be off by a point. Ratings come from a simulator that plays expected values rather than random rolls, so treat close ratings as ties. Moves marked TM or move tutor follow PokeMMO's tutor and TM lists where known; check the tutor in game before you spend on a move.</p>")
rep('<label>Their move<input id="bkM" list="moveList"','<label>Their move<input id="bkM" list="allMoves"')
rep("""<datalist id="moveList"></datalist>""","""<datalist id="moveList"></datalist>
<datalist id="allMoves"></datalist>""")
rep("""<script>
/*DATA*/
</script>""","""<script src="data.js"></script>
<script src="engine.js"></script>""")

# ---------- data from the engine ----------
t,n=re.subn(r"const DX=new Map\(DEX\.map\(p=>\[p\[0\]\.toLowerCase\(\).*?\nconst mvOf=n=>MV\.get\(String\(n\|\|''\)\.trim\(\)\.toLowerCase\(\)\);",
  "const idn=ENGINE.idn,DX=ENGINE.DX,MV=ENGINE.MV;\nconst sp=n=>DX.get(idn(n));\nconst mvOf=n=>MV.get(idn(n));",t,count=1,flags=re.S);assert n==1
rep("$('moveList').innerHTML=MOVES.map(m=>`<option value=\"${esc(m[0])}\">`).join('');",
    "$('allMoves').innerHTML=MOVES.map(m=>`<option value=\"${esc(m[0])}\">`).join('');\nlet mlFor=null;const setMoveList=d=>{if(mlFor===d)return;mlFor=d;$('moveList').innerHTML=(d?[...d.learn].sort():MOVES.map(m=>m[0])).map(n=>`<option value=\"${esc(n)}\">`).join('')};")
rep("const ITEMS=['None','Choice Band','Choice Specs','Choice Scarf','Life Orb','Expert Belt','Leftovers','Focus Sash','Assault Vest'];","const ITEMS=ENGINE.ITEMS.slice();")
# damage: fixed and variable power moves, Thick Club
rep("""// Gen 5 damage, 16 rolls
function damage(a,d,mv,o={}){
  if(!mv||!a||!d)return null;
  const phys=mv.cat==='Physical';
  let A=phys?a.st.atk:a.st.spa,D=phys?d.st.def:d.st.spd,bp=mv.bp;""","""// base power for moves whose power depends on the battle
const WT=n=>sp(n)?.wt||50;
function bpFor(mv,a,d){
  const n=mv.name;
  if(n==='Low Kick'||n==='Grass Knot'){const w=WT(d.name);return w>=200?120:w>=100?100:w>=50?80:w>=25?60:w>=10?40:20}
  if(n==='Heavy Slam'||n==='Heat Crash'){const r=WT(a.name)/WT(d.name);return r>=5?120:r>=4?100:r>=3?80:r>=2?60:40}
  if(n==='Gyro Ball')return Math.min(150,Math.floor(25*d.st.spe/Math.max(1,a.st.spe))+1);
  if(n==='Electro Ball'){const r=a.st.spe/Math.max(1,d.st.spe);return r>=4?150:r>=3?120:r>=2?80:r>=1?60:40}
  if(n==='Return'||n==='Frustration')return 102;
  if(/^Hidden Power/.test(n))return 70;
  if(n==='Eruption'||n==='Water Spout')return 150;
  if(n==='Acrobatics')return a.item&&a.item!=='None'?55:110;
  if(n==='Flail'||n==='Reversal')return 20;
  if(n==='Stored Power')return 20;
  if(n==='Punishment')return 60;
  if(n==='Crush Grip'||n==='Wring Out')return 120;
  if(n==='Magnitude')return 71;
  if(n==='Present')return 52;
  return mv.bp;
}
const fixedDmg=(mv,a,d)=>mv.name==='Seismic Toss'||mv.name==='Night Shade'?a.lv:mv.name==='Psywave'?a.lv:mv.name==='Dragon Rage'?40:mv.name==='Sonic Boom'?20:mv.name==='Super Fang'?Math.max(1,Math.floor(d.st.hp/2)):null;
// Gen 5 damage, 16 rolls
function damage(a,d,mv,o={}){
  if(!mv||!a||!d||mv.cat==='Status')return null;
  const fx=fixedDmg(mv,a,d);
  if(fx!=null){const e=defMult(mv.type,d);return{rolls:Array(16).fill(e===0?0:fx),eff:e===0?0:1}}
  const phys=mv.cat==='Physical';
  let A=phys?a.st.atk:a.st.spa,D=phys?d.st.def:d.st.spd,bp=bpFor(mv,a,d);
  if(!bp)return{rolls:Array(16).fill(0),eff:defMult(mv.type,d)};""")
rep("  if(phys&&(a.ability==='Huge Power'||a.ability==='Pure Power'))A*=2;","  if(phys&&(a.ability==='Huge Power'||a.ability==='Pure Power'))A*=2;\n  if(phys&&a.item==='Thick Club'&&/^(Marowak|Cubone)$/.test(a.name))A*=2;")
rep("const mvs=m.moves.map(mvOf).filter(Boolean);","const mvs=m.moves.map(mvOf).filter(x=>x&&x.cat!=='Status');")
rep("if(!d||!am||!aD)$('bkOut').innerHTML='<p>Pick your Pokémon, an attacker and one of its damaging moves.</p>';","if(!d||!am||!aD||am.cat==='Status')$('bkOut').innerHTML='<p>Pick your Pokémon, an attacker and one of its damaging moves.</p>';")
rep("const moves=[...new Set(S.team.filter(m=>sp(m.species)).flatMap(m=>m.moves.map(mvOf).filter(Boolean).map(x=>x.type)))];",
    "const moves=[...new Set(S.team.filter(m=>sp(m.species)).flatMap(m=>m.moves.map(mvOf).filter(x=>x&&x.cat!=='Status').map(x=>/^Hidden Power/.test(x.name)?'Normal':x.type)))];")

# ---------- state ----------
# the long catch list is worked out again after a reload: keep the snapshot small
rep("hot?.snapshot?.(()=>S);","hot?.snapshot?.(()=>S.eng&&S.eng.catch?Object.assign({},S,{eng:Object.assign({},S.eng,{catch:S.eng.catch.slice(0,12)})}):S);")
rep("const hist=[];","""function normS(){S.prefs=Object.assign({goal:'pvp',auto:true,metronome:true,ditto:true,metroPlay:.25,avoid:['Psychic','Dark','Fairy']},S.prefs||{});
if(!Array.isArray(S.prefs.avoid))S.prefs.avoid=[];
delete S.prefs.ownedOnly;
S.box=Array.isArray(S.box)?S.box:[];
if(S.prefs.owned){S.prefs.owned.split(/[,\\n;]/).forEach(n=>{const d=sp(n.trim());if(d&&!S.box.some(b=>b.species===d.name))S.box.push({id:'b'+Date.now().toString(36)+S.box.length,species:d.name,nature:'',ability:'',lv:50,note:'',iv:{hp:31,atk:31,def:31,spa:31,spd:31,spe:31},ev:{hp:0,atk:0,def:0,spa:0,spd:0,spe:0},item:'',moves:[]})});S.prefs.owned=''}
S.team.forEach(m=>{delete m.role;delete m.why});
if(!S.caught||typeof S.caught!=='object'||Array.isArray(S.caught))S.caught={};
if(S.eng&&S.eng.v!==5)S.eng=null}
normS();
const hist=[];""")

# ---------- team strip ----------
LOCK='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>'
OPEN='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 7.5-2" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>'
rep("""    const body=d?`<b>${esc(d.name)}</b><span class="chips">${d.types.map(chip).join('')}</span>""","""    const bx=m.boxId&&S.box.find(b=>b.id===m.boxId);
    const tag=m.custom?'<span class="tag">Your set</span>':bx&&bx.lock?'<span class="tag lock">Locked</span>':bx?`<span class="note">${esc(bx.note||bx.species)}${bx.species!==d?.name?' (evolve)':''}${m.res&&m.res.solo!=null?` · rated ${Math.round(m.res.solo*100)}`:''}</span>`:'';
    const body=d?`<b>${esc(d.name)}</b>${tag}<span class="chips">${d.types.map(chip).join('')}</span>""")
rep("""    return`<button class="slot" type="button" data-i="${i}" aria-pressed="${i===S.sel}">${body}</button>`}).join('');
  $('sampleNote').hidden=!!S.edited;""","""    const lk=d?(()=>{const on=slotLocked(m);return`<button class="lk" type="button" data-lk="${i}" aria-pressed="${on}" aria-label="${on?'Unlock':'Lock'} ${esc(d.name)} on the team" title="${on?'Locked on the team: press to unlock':'Lock on the team'}">${on?'"""+LOCK+"""':'"""+OPEN+"""'}</button>`})():'';
    return`<div class="slotw"><button class="slot" type="button" data-i="${i}" aria-pressed="${i===S.sel}">${body}</button>${lk}</div>`}).join('');""")

# ---------- editor ----------
rep("$('sp').value=m.species;$('lv').value=m.lv;$('nat').value=m.nature;$('it').value=m.item;","$('it').innerHTML=[...new Set([...ITEMS,m.item||'None'])].map(i=>`<option>${esc(i)}</option>`).join('');$('sp').value=m.species;$('lv').value=m.lv;$('nat').value=m.nature;$('it').value=m.item;")
rep("  const abs=d?d.abilities:[];\n  $('ab').innerHTML","  const abs=d?[...new Set([...d.abilities,...(m.ability?[m.ability]:[])])]:[];\n  $('ab').innerHTML")
rep("  m.moves.forEach((v,i)=>$('mv'+i).value=v);\n  drawEv();","""  m.moves.forEach((v,i)=>$('mv'+i).value=v);
  setMoveList(d||null);
  $('optOne').disabled=!d;$('optOne').hidden=!!(d&&m.boxId&&!m.custom);$('lockNat').checked=!!m.lockNat;$('lockNat').parentNode.hidden=$('optOne').hidden;
  $('why').innerHTML=whyHtml(m);
  const bad=d?m.moves.filter(x=>x&&mvOf(x)&&!d.learn.has(mvOf(x).name)&&!(m.boxId&&(S.box.find(b=>b.id===m.boxId)?.moves||[]).includes(mvOf(x).name))):[];
  $('mvWarn').textContent=bad.length?`${d.name} can't learn ${bad.join(', ')} in the Gen 5 data.`:'';
  drawEv();""")
rep("else if(d){m.species=d.name;m.ability=d.abilities[0]}","else if(d){if(d.name!==m.species){m.boxId=null;m.res=null}m.species=d.name;m.ability=d.abilities[0]}")
rep("cur().moves[i]=m?m.name:v;$('mv'+i).value=cur().moves[i];changed()}));","cur().moves[i]=m?m.name:v;$('mv'+i).value=cur().moves[i];changed();drawEditor()}));")
rep("function changed(){S.edited=true;save();drawTeam();drawTools();drawMatrix()}",
    "function changed(){S.edited=true;const m=cur();if(sp(m.species)){m.custom=true}else{m.custom=false;m.boxId=null}m.res=null;save();drawTeam();drawTools();drawMatrix();$('why').innerHTML=whyHtml(m);schedule(600)}")
rep("$('undoBtn').addEventListener('click',()=>{const h=hist.pop();if(!h)return;S.team=JSON.parse(h);save();drawAll()});",
    "$('undoBtn').addEventListener('click',()=>{const h=hist.pop();if(!h)return;S.team=JSON.parse(h);save();drawAll();schedule(300)});")
rep("$('clearBtn').addEventListener('click',()=>{snap();S.team[S.sel]=blank();save();drawAll()});",
    "$('clearBtn').addEventListener('click',()=>{snap();const m=S.team[S.sel],b=m.boxId&&S.box.find(x=>x.id===m.boxId);if(b)b.lock=false;S.team[S.sel]=blank();save();drawAll();schedule(300)});")

# ---------- routing ----------
rep("function route(){const money=location.hash==='#money';$('teamView').hidden=money;$('moneyView').hidden=!money;$('navTeam').setAttribute('aria-current',money?'false':'page');$('navMoney').setAttribute('aria-current',money?'page':'false');if(money)drawMoney()}",
"function route(){const h=location.hash,v=h==='#money'?'money':h==='#box'?'box':'team';$('teamView').hidden=v!=='team';$('boxView').hidden=v!=='box';$('moneyView').hidden=v!=='money';[['navTeam','team'],['navBox','box'],['navMoney','money']].forEach(([id,k])=>$(id).setAttribute('aria-current',v===k?'page':'false'));if(v==='money')drawMoney();if(v==='box')drawBox();if(v==='team'){drawAll();if(h==='#catchT')$('catchT').scrollIntoView()}}")
rep("function drawAll(){drawTeam();drawEditor();drawTools();drawMatrix()}","function drawAll(){drawTeam();drawEditor();drawTools();drawMatrix();drawCatch();drawStatus()}")

UI=open(P('ui.js')).read()
box=open(P('box.js')).read()
seed=box[box.index('// your Pokémon from the PC screenshots'):box.index('// ----- form -----')]
UI=UI.replace('/*SEED*/',seed)
rep("// ---------- routing ----------",UI+"\n// ---------- routing ----------")
rep("drawAll();route();","drawAll();route();\n// a new version reloads the page: take back what this tab had\n{const H=window.claude?.hot;if(H&&H.ready)H.ready(d=>{if(d&&Array.isArray(d.team)&&JSON.stringify(d)!==JSON.stringify(S)){S=d;normS();save();drawSetup();drawAll();route();schedule(0)}})}")
open(OUT,'w').write(t)
print('ok',len(t))
