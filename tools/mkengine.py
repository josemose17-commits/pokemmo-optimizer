# Builds engine.js: base + dex + simulator + pipeline, wrapped so it can load in a worker or on the page.
import pathlib,sys
d=pathlib.Path(__file__).parent
out_path=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else d.parent/'engine.js'
parts=[(d/'base.js').read_text(),(d/'dex.js').read_text(),
"const sp=n=>DX.get(idn(n));const mvOf=n=>MV.get(idn(n));",
(d/'sim.js').read_text(),(d/'pipeline.js').read_text()]
out="""// PokeMMO optimizer engine: a Gen 5 one-on-one battle simulator, a set optimizer and a team builder.
// Needs data.js (DEX, MOVES, TYPES) loaded first. Runs in a Web Worker (worker.js) or on the page.
var ENGINE=(function(){
"""+"\n".join(parts)+"""
return Object.assign(ENG,{DX,MV,sp,mvOf,idn,ST,NAT,natMult,stat,CH,IMMUNE,run});
})();
"""
out_path.write_text(out)
print(out_path,len(out))
