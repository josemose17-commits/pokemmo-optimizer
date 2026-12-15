t=open('template.html').read()
def rep(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:60]); t=t.replace(a,b)

# CSS
rep(".money-head{", """.setup{display:flex;flex-wrap:wrap;gap:10px;align-items:end;margin-bottom:6px}.setup>label{flex:0 1 210px}.setup .grow{flex:1 1 280px}
.chk{display:flex!important;align-items:center;gap:8px;min-height:44px;font-size:15px;color:var(--ink)!important;flex:0 0 auto!important}.chk input{width:22px;height:22px;min-height:0;accent-color:var(--red)}
.why{background:var(--bg);border-radius:12px;padding:10px 14px;font-size:15px;margin-top:10px}.why p{margin:4px 0}
.sugs{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px}
.sug{display:grid;gap:6px;align-content:start}.sug b{font-size:18px}.sug ul{margin:0;padding-left:18px;font-size:14px}.sug button{justify-self:start}
.money-head{""")

# setup bar
rep("""    <div class="team" id="team" aria-label="Team slots"></div>""","""    <div class="setup">
      <label>Goal<select id="goal"><option value="pvp">PvP singles</option><option value="pve">PvE: gyms and Elite Four</option></select></label>
      <label class="grow">Pokémon you own, separated by commas (optional)<input id="owned" placeholder="Garchomp, Gengar, Rotom-Wash" autocomplete="off" spellcheck="false"></label>
      <label class="chk"><input type="checkbox" id="ownedOnly">Only suggest these</label>
      <button id="optTeam" type="button">Optimize whole team</button>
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
          </div>
          <div class="why" id="why"></div>""")
rep("""<div class="row" style="margin:8px 0 0"><button class="ghost" id="undoBtn" type="button">Undo</button>""","""<p class="note" id="mvWarn" style="margin:4px 0 0"></p>
          <div class="row" style="margin:8px 0 0"><button class="ghost" id="undoBtn" type="button">Undo</button>""")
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
rep("const hist=[];","S.prefs=Object.assign({goal:'pvp',owned:'',ownedOnly:false},S.prefs||{});\nS.team.forEach(m=>{if(!m.role)m.role='Auto'});\nconst hist=[];")

# editor draw
rep("  m.moves.forEach((v,i)=>$('mv'+i).value=v);\n  drawEv();","""  m.moves.forEach((v,i)=>$('mv'+i).value=v);
  setMoveList(d||null);
  $('role').innerHTML=ROLES.map(r=>`<option>${r}</option>`).join('');$('role').value=m.role||'Auto';
  $('role').disabled=$('optOne').disabled=!d;
  $('why').innerHTML=m.why||(d?'<p>Leave the role on Auto or pick one, then press Optimize. It sets nature, EVs, item, ability and four moves this Pokémon can learn, using your IVs.</p>':'<p>Choose a Pokémon for this slot.</p>');
  const bad=d?m.moves.filter(x=>x&&mvOf(x)&&!d.learn.has(mvOf(x).name)):[];
  $('mvWarn').textContent=bad.length?`${d.name} can't learn ${bad.join(', ')} in the Gen 5 data.`:'';
  drawEv();""")
rep("else if(d){m.species=d.name;m.ability=d.abilities[0]}","else if(d){m.species=d.name;m.ability=d.abilities[0];m.role='Auto';m.why=''}")
rep("cur().moves[i]=m?m.name:v;$('mv'+i).value=cur().moves[i];changed()}));","cur().moves[i]=m?m.name:v;$('mv'+i).value=cur().moves[i];drawEditor();changed()}));")
rep("function changed(){S.edited=true;save();drawTeam();drawTools();drawMatrix()}","function changed(){S.edited=true;save();drawTeam();drawTools();drawMatrix();drawSugs()}")
rep("function drawAll(){drawTeam();drawEditor();drawTools();drawMatrix()}","function drawAll(){drawTeam();drawEditor();drawTools();drawMatrix();drawSugs()}")

# optimizer code, inserted before routing
OPT=open('opt.js').read()
rep("// ---------- routing ----------",OPT+"\n// ---------- routing ----------")
open('template.html','w').write(t)
print('ok')
