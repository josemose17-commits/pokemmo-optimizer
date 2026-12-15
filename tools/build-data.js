const fs=require('fs'),D=process.argv[2];
const dex=JSON.parse(fs.readFileSync(D+'/pokedex.json')),mv=JSON.parse(fs.readFileSync(D+'/moves.json'));
// parse gen5 override blocks without evaluating them
function blocks(src){const out={};const re=/^\t(\w+): \{\n([\s\S]*?)^\t\},/gm;let m;while(m=re.exec(src))out[m[1]]=m[2];return out}
const d5=blocks(fs.readFileSync(D+'/gen5dex.ts','utf8')),m5=blocks(fs.readFileSync(D+'/gen5moves.ts','utf8'));
const keepForme=new Set(['Attack','Defense','Speed','Sandy','Trash','Heat','Wash','Frost','Fan','Mow','Sky','Blue-Striped','Zen','Therian','Black','White','Resolute','Pirouette','Sunny','Rainy','Snowy','Origin']);
const P=[];
for(const[id,p]of Object.entries(dex)){
  if(!(p.num>0&&p.num<=649))continue;
  if(p.forme&&!keepForme.has(p.forme))continue;
  if(p.forme==='Origin'&&p.baseSpecies!=='Giratina')continue;
  if(p.isNonstandard==='CAP')continue;
  let types=p.types.slice(),bs={...p.baseStats},ab=Object.values(p.abilities);
  const o=d5[id];
  if(o){let t=o.match(/types: \[([^\]]*)\]/);if(t)types=t[1].split(',').map(s=>s.trim().replace(/["']/g,'')).filter(Boolean);
    let b=o.match(/baseStats: \{([^}]*)\}/);if(b)for(const kv of b[1].split(',')){const[k,v]=kv.split(':').map(s=>s.trim());if(k)bs[k]=+v}
    let a=o.match(/abilities: \{([^}]*)\}/);if(a)ab=[...a[1].matchAll(/["']([^"']+)["']/g)].map(x=>x[1]);}
  if(types.includes('Fairy')){console.error('fairy left',p.name,types)}
  P.push([p.name,types[0],types[1]||'',bs.hp,bs.atk,bs.def,bs.spa,bs.spd,bs.spe,[...new Set(ab)].join('|')]);
}
P.sort((a,b)=>a[0].localeCompare(b[0]));
const M=[];
for(const[id,m]of Object.entries(mv)){
  if(!(m.num>0&&m.num<=559)||m.isZ||m.isMax)continue;
  let bp=m.basePower,type=m.type,acc=m.accuracy,cat=m.category;const o=m5[id];
  if(o){let x=o.match(/^\t\tbasePower: (\d+)/m);if(x)bp=+x[1];x=o.match(/^\t\ttype: "(\w+)"/m);if(x)type=x[1];x=o.match(/^\t\taccuracy: (\d+|true)/m);if(x)acc=x[1]==='true'?true:+x[1];x=o.match(/^\t\tcategory: "(\w+)"/m);if(x)cat=x[1];}
  if(cat==='Status'||!bp)continue;
  if(type==='Fairy')console.error('fairy move',m.name);
  M.push([m.name,type,cat[0],bp,acc===true?0:acc,m.multihit?(Array.isArray(m.multihit)?m.multihit.join('-'):m.multihit):0]);
}
M.sort((a,b)=>a[0].localeCompare(b[0]));
fs.writeFileSync(process.argv[3],'const DEX='+JSON.stringify(P)+';\nconst MOVES='+JSON.stringify(M)+';\n');
console.log(P.length,M.length);
