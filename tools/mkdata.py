# data.js for the page: Gen 5 data + precomputed catch sets + seed results for the Pokémon from the screenshots
import json,os,sys
here=os.path.dirname(os.path.abspath(__file__))
P=lambda f:os.path.join(here,f)
out=sys.argv[1] if len(sys.argv)>1 else 'data.js'
d=open(P('gen5.js')).read().rstrip()+'\n'
def js(name,path):
    s=open(P(path)).read().strip().replace('\n','')
    return f"const {name}={json.dumps(s,ensure_ascii=False)};\n"
d+=js('CATCH_PVP','catch_pvp.txt')+js('CATCH_PVE','catch_pve.txt')+js('CATCH_PVP_NM','catch_pvp_nm.txt')+js('CATCH_PVE_NM','catch_pve_nm.txt')
if os.path.exists(P('seed_cache.json')):
    d+='const SEED_CACHE='+open(P('seed_cache.json')).read().strip()+';\n'
if os.path.dirname(out):os.makedirs(os.path.dirname(out),exist_ok=True)
open(out,'w').write(d)
print(out,len(d))
