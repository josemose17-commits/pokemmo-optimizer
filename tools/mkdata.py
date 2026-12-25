# data.js for the page: Gen 5 data + precomputed catch sets + seed results for the Pokémon from the screenshots
import json,os,sys
here=os.path.dirname(os.path.abspath(__file__))
P=lambda f:os.path.join(here,f)
GEN5='gen5.js'
out=sys.argv[1] if len(sys.argv)>1 else 'data.js'
d=open(P(GEN5)).read().rstrip()+'\n'
def text(path):return open(P(path)).read().strip().replace('\n','')
def rows(path):return [r.strip() for r in text(path).split(';') if r.strip()]
def js(name,path):return f"const {name}={json.dumps(text(path),ensure_ascii=False)};\n"
d+=js('CATCH_PVP','catch_pvp.txt')+js('CATCH_PVE','catch_pve.txt')+js('CATCH_PVP_NM','catch_pvp_nm.txt')+js('CATCH_PVE_NM','catch_pve_nm.txt')
# sets without some move types: only the species whose set changes (key: the left-out types, sorted)
ALTS={'Dark.Fairy.Psychic':'_x'}
alt={}
for key,suf in ALTS.items():
    v={}
    for g in ['pvp','pve','pvp_nm','pve_nm']:
        f=f'catch_{g}{suf}.txt'
        if not os.path.exists(P(f)):break
        base={r.split('|')[0]:r for r in rows(f'catch_{g}.txt')}
        v[g]=';'.join(r for r in rows(f) if base.get(r.split('|')[0])!=r)
    else:alt[key]=v
d+='const CATCH_ALT='+json.dumps(alt,ensure_ascii=False)+';\n'
# where to catch each Pokémon (mklocs.py, from the PokeMMO Wiki)
if os.path.exists(P('locations.json')):
    d+='const LOCS='+open(P('locations.json'),encoding='utf8').read().strip()+';\n'
if os.path.exists(P('seed_cache.json')):
    d+='const SEED_CACHE='+open(P('seed_cache.json')).read().strip()+';\n'
if os.path.dirname(out):os.makedirs(os.path.dirname(out),exist_ok=True)
open(out,'w').write(d)
print(out,len(d),'alt sets:',{k:{g:len(s.split(';')) if s else 0 for g,s in v.items()} for k,v in alt.items()})
