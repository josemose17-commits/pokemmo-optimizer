# Where to catch each Pokémon in PokeMMO, from the PokeMMO Wiki's encounter modules
# (pokemmo.shoutwiki.com: Module:PokemonLookup and Module:PokemonLocations 1-3, saved as .lua files).
# Usage: python3 mklocs.py <dir with lookup.lua and loc_*.lua> locations.json
import json,re,sys,glob,os

def parse_lua(src):
    """Parse the Lua table constructors these modules use (strings, numbers, nested tables)."""
    i=0;n=len(src)
    def ws():
        nonlocal i
        while i<n:
            if src[i].isspace():i+=1
            elif src.startswith('--',i):
                j=src.find('\n',i);i=n if j<0 else j
            else:break
    def string():
        nonlocal i
        q=src[i];i+=1;out=[]
        while src[i]!=q:
            if src[i]=='\\':out.append(src[i+1]);i+=2
            else:out.append(src[i]);i+=1
        i+=1;return ''.join(out)
    def value():
        nonlocal i
        ws()
        c=src[i]
        if c in '"\'':return string()
        if c=='{':return table()
        m=re.compile(r'-?\d+(\.\d+)?').match(src,i)
        if m:i=m.end();return float(m.group()) if m.group(1) else int(m.group())
        m=re.compile(r'[A-Za-z_]\w*').match(src,i)
        i=m.end();w=m.group();return {'true':True,'false':False,'nil':None}.get(w,w)
    def table():
        nonlocal i
        i+=1;keyed={};arr=[]
        while True:
            ws()
            if src[i]=='}':i+=1;break
            if src[i]=='[':
                i+=1;k=value();ws();i+=1;ws();i+=1;keyed[k]=value()   # [k] = v
            else:
                m=re.compile(r'([A-Za-z_]\w*)\s*=(?!=)').match(src,i)
                if m:i=m.end();keyed[m.group(1)]=value()
                else:arr.append(value())
            ws()
            if src[i] in ',;':i+=1
        return keyed if keyed else arr
    j=src.index('{');i=j
    return table()

def idn(s):
    s=s.replace('&#39;','').replace('♀','f').replace('♂','m')
    return re.sub(r'[^a-z0-9]','',s.lower())

src=sys.argv[1];out=sys.argv[2]
lookup=parse_lua(open(os.path.join(src,'lookup.lua'),encoding='utf8').read())
num2name={}
for name,num in lookup.items():
    if isinstance(num,int) and num<=649 and num not in num2name:num2name[num]=name
data={}
for f in sorted(glob.glob(os.path.join(src,'loc_*.lua'))):
    t=open(f,encoding='utf8').read()
    t=t[t.index('p.pokemon_locations'):]
    data.update(parse_lua(t))

REG={'K':'Kanto','J':'Johto','H':'Hoenn','S':'Sinnoh','U':'Unova'}
METHOD={'G':'grass','DG':'dark grass','C':'cave','W':'surfing','SR':'Super Rod','GR':'Good Rod','OR':'Old Rod','F':'fishing',
        'RS':'Rock Smash','SS':'Sweet Scent','IN':'inside','RK':'rocks','SH':'shadows','HT':'Honey Tree','DC':'dust cloud','Headbutt':'Headbutt'}
SEASONS=['sp','su','au','wi'];SNAME={'sp':'spring','su':'summer','au':'autumn','wi':'winter'}
TIMES=['morning','day','night']
pct=lambda s:float(s.rstrip('%')) if isinstance(s,str) and re.fullmatch(r'[\d.]+%',s) else None

result={}
for key,entries in data.items():
    try:num=int(key)
    except ValueError:continue
    name=num2name.get(num)
    if not name or not isinstance(entries,list):continue
    groups={}
    for e in entries:
        if not isinstance(e,dict):continue
        reg=REG.get(e.get('reg'),'');loc=str(e.get('L','')).strip();meth=METHOD.get(e.get('T'),str(e.get('T','')))
        lv=[int(x) for x in (e.get('lv') or []) if str(x).isdigit()]
        R=e.get('R');rates=R if isinstance(R,list) else [R,R,R]
        nums=[pct(r) for r in rates]
        times={TIMES[k] for k,r in enumerate(rates[:3]) if r not in ('--',None,'')}
        best=max([x for x in nums if x is not None],default=None)
        kind='lure' if any(r=='Lure' for r in rates) and best is None else 'special' if best is None else 'rate'
        # Unova's random encounters
        if kind=='special' and reg=='Unova':meth={'G':'rustling grass','W':'rippling water','F':'rippling water','SH':'shadow on the ground','DC':'dust cloud'}.get(e.get('T'),meth)
        S=e.get('S');seas=set(S if isinstance(S,list) else [S] if S else SEASONS)
        H=e.get('H');horde=int(H[0] if isinstance(H,list) else H) if H not in (None,'',[]) and str(H[0] if isinstance(H,list) else H).isdigit() else 0
        k=(reg,loc,meth,horde>0)
        g=groups.get(k)
        if not g:g=groups[k]={'reg':reg,'loc':loc,'m':meth,'h':horde,'lv':lv[:],'best':best,'kind':kind,'seas':set(),'times':set(),'areas':set()}
        else:
            g['lv']+=lv
            if best is not None and (g['best'] is None or best>g['best']):g['best']=best;g['kind']='rate'
        g['seas']|=seas;g['times']|=times
        if e.get('ar'):g['areas'].add(str(e['ar']))
    rows=[]
    for g in groups.values():
        rank=(0 if g['kind']=='rate' else 1 if g['kind']=='lure' else 2, -(g['best'] or 0))
        lv=sorted(g['lv'])
        seas='' if g['seas']>=set(SEASONS) else '/'.join(SNAME[s] for s in SEASONS if s in g['seas'])
        times='' if g['times']>=set(TIMES) or not g['times'] else '/'.join(t for t in TIMES if t in g['times'])
        rate=('%g%%'%g['best']) if g['kind']=='rate' else 'Lure only' if g['kind']=='lure' else 'special'
        rows.append((rank,[g['reg'],g['loc'],g['m'],lv[0] if lv else 0,lv[-1] if lv else 0,rate,seas,times,g['h']]))
    rows.sort(key=lambda x:x[0])
    # the best spots of every region, so a region filter never misses a Pokémon
    keep=[];per={}
    for _,r in rows:
        per[r[0]]=per.get(r[0],0)+1
        if per[r[0]]<=3:keep.append(r)
    if keep:result[idn(name)]=keep
json.dump(result,open(out,'w'),ensure_ascii=False,separators=(',',':'))
print(out,len(result),'species',os.path.getsize(out),'bytes')
