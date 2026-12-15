t=open('template.html').read()
def rep(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:60]); t=t.replace(a,b)

# search meta
rep('<meta name="claude:search" content="A PokeMMO planning tool with two tabs: a six-slot team builder','<meta name="claude:search" content="A PokeMMO planning tool with three tabs: a list of the Pokémon you own with natures and IVs, a six-slot team builder that optimizes each build and picks your best team')
rep('team type coverage; and a money planner','team type coverage and teammate suggestions; and a money planner')
# CSS
rep(".money-head{", """.setup{display:flex;flex-wrap:wrap;gap:10px;align-items:end;margin-bottom:6px}.setup>label{flex:0 1 210px}.setup .grow{flex:1 1 280px}
.chk{display:flex!important;align-items:center;gap:8px;min-height:44px;font-size:15px;color:var(--ink)!important;flex:0 0 auto!important}.chk input{width:22px;height:22px;min-height:0;accent-color:var(--red)}
.why{background:var(--bg);border-radius:12px;padding:10px 14px;font-size:15px;margin-top:10px}.why p{margin:4px 0}
.sugs{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px}
.sug{display:grid;gap:6px;align-content:start}.sug b{font-size:18px}.sug ul{margin:0;padding-left:18px;font-size:14px}.sug button{justify-self:start}
.boxlist{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}.bx{display:grid;gap:6px;align-content:start}.bx b{font-size:18px}.ivr{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;font-size:13px;text-align:center}.ivr span{background:var(--bg);border-radius:8px;padding:3px 0;font-variant-numeric:tabular-nums}.ivr .lo{color:var(--bad);font-weight:700}
.ivin{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;margin-bottom:10px}.ivin input{padding:8px 4px;text-align:center}
textarea{font:inherit;font-size:16px;color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:8px 10px;width:100%;resize:vertical}
.btns{display:flex;flex-wrap:wrap;gap:6px}.btns button{padding:6px 12px}
nav{overflow-x:auto;max-width:100%}nav a{white-space:nowrap;flex:none}@media(max-width:600px){nav{margin-left:0}nav a{padding:10px 12px;font-size:15px}}
.money-head{""")

# setup bar
rep("""    <div class="team" id="team" aria-label="Team slots"></div>""","""    <div class="setup">
      <label>Goal<select id="goal"><option value="pvp">PvP singles</option><option value="pve">PvE: gyms and Elite Four</option></select></label>
      <label class="chk"><input type="checkbox" id="ownedOnly">Only use my Pokémon</label>
      <button id="optTeam" type="button">Optimize whole team</button>
      <button id="bestTeam" type="button" class="ghost">Best team from my Pokémon</button>
    </div>
    <p class="note" id="ownedNote" style="margin:0 0 12px"></p>
    <div class="team" id="team" aria-label="Team slots"></div>""")
rep('<p class="note" id="sampleNote">Starts with a sample team. Pick a slot to change it; everything you enter is saved in this browser.</p>',
    '<p class="note" id="sampleNote">Starts with a sample team. Pick a slot to change it, or press Optimize whole team; everything you enter is saved in this browser.</p>')

# role + optimize in editor
rep("""            <label>Item<select id="it"></select></label>
          </div>""","""            <label>Item<select id="it"></select></label>
          </div>
          <div class="row">
            <label>Role<select id="role"></select></label>
            <button id="optOne" type="button">Optimize this Pokémon</button>
            <label class="chk"><input type="checkbox" id="lockNat">Keep this nature and ability</label>
          </div>
          <div class="why" id="why"></div>""")
rep("""<div class="row" style="margin:8px 0 0"><button class="ghost" id="undoBtn" type="button">Undo</button>""","""<p class="note" id="mvWarn" style="margin:4px 0 0"></p>
          <div class="row" style="margin:8px 0 0"><button class="ghost" id="undoBtn" type="button">Undo</button>""")
rep('<a href="#money" id="navMoney">Money planner</a>','<a href="#box" id="navBox">My Pokémon</a><a href="#money" id="navMoney">Money planner</a>')
rep('<section id="moneyView" class="band" hidden>',open('box.html').read()+'<section id="moneyView" class="band" hidden>')
rep("function route(){const money=location.hash==='#money';$('teamView').hidden=money;$('moneyView').hidden=!money;$('navTeam').setAttribute('aria-current',money?'false':'page');$('navMoney').setAttribute('aria-current',money?'page':'false');if(money)drawMoney()}",
"function route(){const v=location.hash==='#money'?'money':location.hash==='#box'?'box':'team';$('teamView').hidden=v!=='team';$('boxView').hidden=v!=='box';$('moneyView').hidden=v!=='money';[['navTeam','team'],['navBox','box'],['navMoney','money']].forEach(([id,k])=>$(id).setAttribute('aria-current',v===k?'page':'false'));if(v==='money')drawMoney();if(v==='box')drawBox();if(v==='team')drawAll()}")
rep('<label>Their move<input id="bkM" list="moveList"','<label>Their move<input id="bkM" list="allMoves"')

# teammate section
rep("""    <p class="note" style="margin-top:20px">Data:""","""    <h2 style="margin-top:36px">Teammates that fit</h2>
    <p class="sub" id="sugSub"></p>
    <div class="sugs" id="sugs"></div>
    <p class="note" style="margin-top:20px">Data:""")
rep("""<datalist id="moveList"></datalist>""","""<datalist id="moveList"></datalist>
<datalist id="allMoves"></datalist>""")
rep("""<script>
/*DATA*/
</script>""","""<script src="data.js"></script>""")

# data
rep("abilities:p[9].split('|')}]));","abilities:p[9].split('|'),fe:p[10],lg:p[11],learn:new Set(p[12]?p[12].split('.').map(x=>MOVES[parseInt(x,36)][0]):[])}]));")
rep("$('moveList').innerHTML=MOVES.map(m=>`<option value=\"${esc(m[0])}\">`).join('');",
    "$('allMoves').innerHTML=MOVES.map(m=>`<option value=\"${esc(m[0])}\">`).join('');\nlet mlFor=null;const setMoveList=d=>{if(mlFor===d)return;mlFor=d;$('moveList').innerHTML=(d?[...d.learn].sort():MOVES.map(m=>m[0])).map(n=>`<option value=\"${esc(n)}\">`).join('')};")

# state migration
rep("const hist=[];","""S.prefs=Object.assign({goal:'pvp',owned:'',ownedOnly:false},S.prefs||{});
S.box=Array.isArray(S.box)?S.box:[];
if(S.prefs.owned){S.prefs.owned.split(/[,\\n;]/).forEach(n=>{const d=sp(n.trim());if(d&&!S.box.some(b=>b.species===d.name))S.box.push({id:'b'+Date.now().toString(36)+S.box.length,species:d.name,nature:'',ability:'',lv:50,note:'',iv:{hp:31,atk:31,def:31,spa:31,spd:31,spe:31}})});S.prefs.owned=''}\nS.team.forEach(m=>{if(!m.role)m.role='Auto'});\nconst hist=[];""")

# editor draw
rep("  m.moves.forEach((v,i)=>$('mv'+i).value=v);\n  drawEv();","""  m.moves.forEach((v,i)=>$('mv'+i).value=v);
  setMoveList(d||null);
  $('role').innerHTML=ROLES.map(r=>`<option>${r}</option>`).join('');$('role').value=m.role||'Auto';
  $('role').disabled=$('optOne').disabled=!d;$('lockNat').checked=!!m.lockNat;
  $('why').innerHTML=m.why||(d?'<p>Leave the role on Auto or pick one, then press Optimize. It sets nature, EVs, item, ability and four moves this Pokémon can learn, using your IVs.</p>':'<p>Choose a Pokémon for this slot.</p>');
  const bad=d?m.moves.filter(x=>x&&mvOf(x)&&!d.learn.has(mvOf(x).name)):[];
  $('mvWarn').textContent=bad.length?`${d.name} can't learn ${bad.join(', ')} in the Gen 5 data.`:'';
  drawEv();""")
rep("else if(d){m.species=d.name;m.ability=d.abilities[0]}","else if(d){m.species=d.name;m.ability=d.abilities[0];m.role='Auto';m.why=''}")
rep("cur().moves[i]=m?m.name:v;$('mv'+i).value=cur().moves[i];changed()}));","cur().moves[i]=m?m.name:v;$('mv'+i).value=cur().moves[i];drawEditor();changed()}));")
rep("function changed(){S.edited=true;save();drawTeam();drawTools();drawMatrix()}","function changed(){S.edited=true;buildMsg='';save();drawTeam();drawTools();drawMatrix();drawSugs()}")
rep('const body=d?`<b>${esc(d.name)}</b><span class="chips">','const body=d?`<b>${esc(d.name)}</b>${m.boxId?\'<span class="note">Your Pokémon</span>\':\'\'}<span class="chips">')
rep("function drawAll(){drawTeam();drawEditor();drawTools();drawMatrix()}","function drawAll(){drawTeam();drawEditor();drawTools();drawMatrix();drawSugs()}")

# optimizer code, inserted before routing
OPT=open('opt.js').read()+open('box.js').read()
rep("// ---------- routing ----------",OPT+"\n// ---------- routing ----------")
open('template.html','w').write(t)
print('ok')
