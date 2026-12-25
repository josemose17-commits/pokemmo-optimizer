// PokeMMO optimizer engine: a Gen 5 one-on-one battle simulator, a set optimizer and a team builder.
// Needs data.js (DEX, MOVES, TYPES) loaded first. Runs in a Web Worker (worker.js) or on the page.
var ENGINE=(function(){
// ---------- type chart, natures and stat formula (same as the page) ----------
const CH={};TYPES.forEach(a=>CH[a]={});
const EFF='Normal:Rock.5,Ghost0,Steel.5;Fire:Fire.5,Water.5,Grass2,Ice2,Bug2,Rock.5,Dragon.5,Steel2;Water:Fire2,Water.5,Grass.5,Ground2,Rock2,Dragon.5;Electric:Water2,Electric.5,Grass.5,Ground0,Flying2,Dragon.5;Grass:Fire.5,Water2,Grass.5,Poison.5,Ground2,Flying.5,Bug.5,Rock2,Dragon.5,Steel.5;Ice:Fire.5,Water.5,Grass2,Ice.5,Ground2,Flying2,Dragon2,Steel.5;Fighting:Normal2,Ice2,Poison.5,Flying.5,Psychic.5,Bug.5,Rock2,Ghost0,Dark2,Steel2;Poison:Grass2,Poison.5,Ground.5,Rock.5,Ghost.5,Steel0;Ground:Fire2,Electric2,Grass.5,Poison2,Flying0,Bug.5,Rock2,Steel2;Flying:Electric.5,Grass2,Fighting2,Bug2,Rock.5,Steel.5;Psychic:Fighting2,Poison2,Psychic.5,Dark0,Steel.5;Bug:Fire.5,Grass2,Fighting.5,Poison.5,Flying.5,Psychic2,Ghost.5,Dark2,Steel.5;Rock:Fire2,Ice2,Fighting.5,Ground.5,Flying2,Bug2,Steel.5;Ghost:Normal0,Psychic2,Ghost2,Dark.5,Steel.5;Dragon:Dragon2,Steel.5;Dark:Fighting.5,Psychic2,Ghost2,Dark.5,Steel.5;Steel:Fire.5,Water.5,Electric.5,Ice2,Rock2,Steel.5';
EFF.split(';').forEach(s=>{const[a,l]=s.split(':');l.split(',').forEach(x=>{const m=x.match(/^([A-Za-z]+)([\d.]+)$/);CH[a][m[1]]=+m[2]})});
const IMMUNE={Levitate:'Ground','Flash Fire':'Fire','Water Absorb':'Water','Storm Drain':'Water','Dry Skin':'Water','Volt Absorb':'Electric','Lightning Rod':'Electric','Motor Drive':'Electric','Sap Sipper':'Grass'};
const ST=['hp','atk','def','spa','spd','spe'];
const NAT=[['Hardy'],['Lonely','atk','def'],['Brave','atk','spe'],['Adamant','atk','spa'],['Naughty','atk','spd'],['Bold','def','atk'],['Docile'],['Relaxed','def','spe'],['Impish','def','spa'],['Lax','def','spd'],['Timid','spe','atk'],['Hasty','spe','def'],['Serious'],['Jolly','spe','spa'],['Naive','spe','spd'],['Modest','spa','atk'],['Mild','spa','def'],['Quiet','spa','spe'],['Bashful'],['Rash','spa','spd'],['Calm','spd','atk'],['Gentle','spd','def'],['Sassy','spd','spe'],['Careful','spd','spa'],['Quirky']];
const natMult=(n,s)=>{const x=NAT.find(a=>a[0]===n)||NAT[0];return x[1]===s?1.1:x[2]===s?.9:1};
function stat(base,s,iv,ev,lv,nm){if(s==='hp')return base===1?1:Math.floor((2*base+iv+Math.floor(ev/4))*lv/100)+lv+10;return Math.floor((Math.floor((2*base+iv+Math.floor(ev/4))*lv/100)+5)*nm)}

const idn=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
// learn sources: L level-up (Gen 5), M TM, T tutor, O older level-up only, E egg only
const DX=new Map(DEX.map(p=>{const ab=p[9].split('|'),src=new Map();(p[12].match(/[0-9a-z]+[LMTOE]/g)||[]).forEach(x=>src.set(MOVES[parseInt(x.slice(0,-1),36)][0],x.slice(-1)));
  return[idn(p[0]),{name:p[0],types:[p[1],p[2]].filter(Boolean),base:{hp:p[3],atk:p[4],def:p[5],spa:p[6],spd:p[7],spe:p[8]},abilities:ab.map(a=>a.replace('*','')),ab0:ab.filter(a=>a[0]!=='*'),ha:(ab.find(a=>a[0]==='*')||'').slice(1),fe:p[10],lg:p[11],src,learn:new Set(src.keys()),evos:p[13]?p[13].split('|'):[],wt:p[14]||1}]}));
const MV=new Map(MOVES.map(m=>[idn(m[0]),{name:m[0],type:m[1],cat:m[2]==='P'?'Physical':m[2]==='S'?'Special':'Status',bp:m[3],acc:m[4],hits:m[5],prio:m[6],fl:m[7],e:m[8]}]));

const sp=n=>DX.get(idn(n));const mvOf=n=>MV.get(idn(n));
// ======================= battle engine =======================
// A Gen 5 one-on-one simulator used to score sets: every candidate build is played against
// the pool of fully evolved Pokémon (plus common Eviolite users) with expected-value damage.
// Plain math on the data, no page access.
const VER=5;
const stM=n=>n>=0?(2+n)/2:2/(2-n);
const CRIT=[1/16,1/8,1/4,1/3,1/2];
const LVF=lv=>Math.floor(2*lv/5)+2;
const has=(a,x)=>a.indexOf(x)>=0;

// ---------- abilities ----------
const ABS={'Huge Power':10,'Pure Power':10,'Speed Boost':9,'Imposter':9,'Adaptability':8,'Magic Guard':7,'Multiscale':7,'Regenerator':7,'Intimidate':7,'Levitate':7,'Drought':7,'Drizzle':7,'Moxie':6,'Tinted Lens':6,'Poison Heal':6,'Technician':5,'Skill Link':5,'Sand Stream':6,'Serene Grace':5,'Natural Cure':5,'Thick Fat':5,'Unaware':5,'Sheer Force':5,'Prankster':5,'Competitive':4,'Download':4,'Mold Breaker':4,'No Guard':4,'Guts':4,'Iron Fist':4,'Sturdy':4,'Flash Fire':4,'Water Absorb':4,'Volt Absorb':4,'Storm Drain':4,'Sap Sipper':4,'Lightning Rod':4,'Motor Drive':4,'Filter':4,'Solid Rock':4,'Snow Warning':4,'Reckless':4,'Rock Head':3,'Analytic':3,'Contrary':3,'Marvel Scale':3,'Swift Swim':4,'Chlorophyll':4,'Sand Rush':3,'Sand Force':3,'Rough Skin':3,'Iron Barbs':3,'Flame Body':3,'Compound Eyes':3,'Simple':3,'Hustle':3,'Static':2,'Pressure':2,'Synchronize':1,'Anger Point':1,'Own Tempo':1,'Torrent':2,'Blaze':2,'Overgrow':2,'Swarm':2,'Shed Skin':3,'Magic Bounce':5,'Scrappy':3,'Super Luck':3,'Sniper':2,'Inner Focus':1,'Clear Body':2,'Hyper Cutter':1,'Quick Feet':3,'Heatproof':3,'Dry Skin':3,'Insomnia':2,'Vital Spirit':2,'Limber':1,'Immunity':2,'Water Veil':2,'Effect Spore':2,'Poison Point':2,'Cursed Body':2,'Justified':2,'Defiant':2,'Weak Armor':0,'Truant':-20,'Slow Start':-20,'Defeatist':-6,'Klutz':-5,'Stall':-5,'Normalize':-3,'Wonder Guard':6,'Battle Armor':1,'Shell Armor':1,'Keen Eye':0,'Damp':0,'Sticky Hold':1};
const MOLD=new Set(['Mold Breaker','Teravolt','Turboblaze']),NOCRIT=new Set(['Battle Armor','Shell Armor']);
const WEATHER_AB={Drizzle:1,Drought:2,'Sand Stream':3,'Snow Warning':4}; // 1 rain 2 sun 3 sand 4 hail
const WEATHER_MV={'Rain Dance':1,'Sunny Day':2,Sandstorm:3,Hail:4},ROCK={1:'Damp Rock',2:'Heat Rock',3:'Smooth Rock',4:'Icy Rock'};

// ---------- items ----------
const TYPE_ITEM={Normal:'Silk Scarf',Fire:'Charcoal',Water:'Mystic Water',Electric:'Magnet',Grass:'Miracle Seed',Ice:'Never-Melt Ice',Fighting:'Black Belt',Poison:'Poison Barb',Ground:'Soft Sand',Flying:'Sharp Beak',Psychic:'Twisted Spoon',Bug:'Silver Powder',Rock:'Hard Stone',Ghost:'Spell Tag',Dragon:'Dragon Fang',Dark:'Black Glasses',Steel:'Metal Coat'};
const BOOST={};Object.entries(TYPE_ITEM).forEach(([t,i])=>BOOST[i]=t);
Object.entries({Fire:'Flame Plate',Water:'Splash Plate',Electric:'Zap Plate',Grass:'Meadow Plate',Ice:'Icicle Plate',Fighting:'Fist Plate',Poison:'Toxic Plate',Ground:'Earth Plate',Flying:'Sky Plate',Psychic:'Mind Plate',Bug:'Insect Plate',Rock:'Stone Plate',Ghost:'Spooky Plate',Dragon:'Draco Plate',Dark:'Dread Plate',Steel:'Iron Plate'}).forEach(([t,i])=>BOOST[i]=t);
Object.assign(BOOST,{'Sea Incense':'Water','Wave Incense':'Water','Rose Incense':'Grass','Odd Incense':'Psychic','Rock Incense':'Rock'});
const ITEMS=['None','Leftovers','Black Sludge','Life Orb','Choice Band','Choice Specs','Choice Scarf','Expert Belt','Focus Sash','Eviolite','Assault Vest','Rocky Helmet','Air Balloon','Flame Orb','Toxic Orb','Sitrus Berry','Lum Berry','Chesto Berry','Muscle Band','Wise Glasses','Scope Lens','Razor Claw','Light Clay','Damp Rock','Heat Rock','Smooth Rock','Icy Rock','White Herb','Power Herb','Big Root','Quick Claw',"King's Rock",'Razor Fang','Shell Bell','Thick Club','Light Ball','Stick','Lucky Punch','DeepSeaTooth','DeepSeaScale','Metal Powder','Quick Powder','Soul Dew','Metronome',...Object.keys(BOOST)];
const canonItem=s=>{const k=idn(s);if(!k||k==='none')return'None';return ITEMS.find(i=>idn(i)===k)||String(s).trim()};
const sid=d=>idn(d.name);
const SPECIES_ITEM={cubone:'Thick Club',marowak:'Thick Club',pikachu:'Light Ball',farfetchd:'Stick',chansey:'Lucky Punch'};

// ---------- move analysis ----------
const COND={'Facade':'facade','Hex':'hex','Venoshock':'veno','Payback':'payback','Avalanche':'aval','Revenge':'aval','Brine':'brine','Smelling Salts':'salts','Wake-Up Slap':'wake','Dream Eater':'dream','Eruption':'erupt','Water Spout':'erupt','Crush Grip':'crush','Wring Out':'crush','Flail':'flail','Reversal':'flail','Stored Power':'stored','Solar Beam':'solar','Thunder':'thunder','Hurricane':'thunder','Blizzard':'blizzard','Fake Out':'fakeout','Weather Ball':'wball','Synchronoise':'sync'};
const VARBP={'Return':'ret','Frustration':'ret','Low Kick':'wtT','Grass Knot':'wtT','Heavy Slam':'wtR','Heat Crash':'wtR','Gyro Ball':'gyro','Electro Ball':'eball','Crush Grip':'crush','Wring Out':'crush','Acrobatics':'acro','Punishment':'punish','Trump Card':'trump','Magnitude':'magn','Hidden Power':'hp','Triple Kick':'tkick','Flail':'flail','Reversal':'flail'};
// usable but weak in practice (two-turn moves, recharge, lock-in, unreliable)
const PEN={'Hyper Beam':.5,'Giga Impact':.5,'Blast Burn':.5,'Hydro Cannon':.5,'Frenzy Plant':.5,'Roar of Time':.5,'Rock Wrecker':.5,'Focus Punch':.25,'Future Sight':.55,'Doom Desire':.55,'Sky Attack':.5,'Razor Wind':.5,'Skull Bash':.5,'Freeze Shock':.5,'Ice Burn':.5,'Dig':.6,'Fly':.6,'Dive':.6,'Bounce':.6,'Shadow Force':.6,'Uproar':.8,'Thrash':.95,'Petal Dance':.95,'Outrage':.95,'Rollout':.3,'Ice Ball':.3,'Fury Cutter':.4,'Rage':.2,'Sucker Punch':.9,'Jump Kick':.95,'High Jump Kick':.95,'Last Resort':.3,'Knock Off':.9,'Round':.95,'Echoed Voice':.9,'Snore':0,'Spit Up':0,'Natural Gift':0,'Fling':0,'Bide':0,'Belch':0,'Beat Up':0,'Present':0,'Final Gambit':0,'Endeavor':0,'Sky Drop':.4,'Feint':0,'Struggle':0,'Pursuit':.95,'Retaliate':.9,'Assurance':.95,'Relic Song':.9,'Techno Blast':1,'Secret Sword':1,'Chip Away':1};
const HPT=['Fighting','Flying','Poison','Ground','Rock','Bug','Ghost','Steel','Fire','Water','Grass','Electric','Psychic','Ice','Dragon','Dark'];
function hiddenPower(iv){const o=['hp','atk','def','spe','spa','spd'];let t=0,p=0;o.forEach((s,i)=>{t+=(iv[s]&1)<<i;p+=((iv[s]>>1)&1)<<i});return{type:HPT[Math.floor(t*15/63)],bp:Math.floor(p*40/63)+30}}
const SETUP_RANK={'Shell Smash':10,'Quiver Dance':9,'Tail Glow':9,'Dragon Dance':8,'Swords Dance':8,'Nasty Plot':8,'Shift Gear':8,'Belly Drum':7,'Coil':6,'Calm Mind':6,'Bulk Up':6,'Hone Claws':5,'Curse':5,'Work Up':4,'Growth':4,'Agility':4,'Rock Polish':4,'Autotomize':4,'Cosmic Power':3,'Defend Order':3,'Iron Defense':2,'Acid Armor':2,'Barrier':2,'Amnesia':2,'Cotton Guard':3,'Howl':3,'Meditate':3,'Sharpen':3};
const STATUS_ST={tox:1,psn:1,brn:1,par:1,slp:1};
function kindOf(mv){
  if(mv._k)return mv._k;
  const e=mv.e||{},n=mv.name,fl=mv.fl||'';
  const k={n,mv,type:mv.type,cat:mv.cat,acc:mv.acc?mv.acc/100:1,prio:mv.prio||0,contact:fl.includes('c'),punch:fl.includes('p'),sec:fl.includes('s'),crit:fl.includes('H')?4:fl.includes('h')?1:0,callable:fl.includes('N'),pen:PEN[n]??1,kind:'none'};
  if(mv.cat!=='Status'){
    k.kind='atk';k.bp=mv.bp;k.hits=e.mh?(String(e.mh).includes('-')?'2-5':+e.mh):1;
    if(n==='Triple Kick')k.hits=3;
    k.v=VARBP[n]||null;k.cond=COND[n]||null;
    if(e.dmg==='level'||n==='Psywave'){k.kind='fixed';k.fixedLv=true}else if(typeof e.dmg==='number'){k.kind='fixed';k.fixed=e.dmg}
    if(n==='Super Fang')k.kind='fang';
    if(n==='Counter'||n==='Mirror Coat'||n==='Metal Burst'){k.kind='counter';k.ctr=n==='Counter'?'Physical':n==='Mirror Coat'?'Special':'any';k.ctrMul=n==='Metal Burst'?1.5:2}
    if(fl.includes('o')||k.pen===0)k.kind='none';
    if(/^Hidden Power ./.test(n)){k.v='hp';k.hpType=n.slice(13)}
    if(fl.includes('x'))k.boom=true;
    if(e.rc)k.rc=e.rc;if(n==='Jump Kick'||n==='High Jump Kick')k.crash=true;
    if(e.dr)k.dr=e.dr;
    if(e.sb)k.drop=e.sb;           // stat changes to the user after hitting (Draco Meteor, Close Combat...)
    if(e.hb)k.hb=e.hb;             // chance of raising the user's stats
    if(e.td)k.td=e.td;             // chance of lowering the target's stats
    if(e.ss&&STATUS_ST[e.ss[0]])k.ss=e.ss;
    if(e.fl)k.fl=e.fl/100;
    if(fl.includes('u'))k.pivot=true;
    if(fl.includes('q'))k.charge=true;
  }else{
    const s=e.sb;
    if(WEATHER_MV[n]){k.kind='weather';k.w=WEATHER_MV[n]}
    else if(n==='Belly Drum'){k.kind='setup';k.boost={atk:6};k.bd=true}
    else if(n==='Curse'){k.kind='curse'}
    else if(n==='Growth'){k.kind='setup';k.boost={atk:1,spa:1};k.growth=true}
    else if(n==='Charge'){k.kind='setup';k.boost={spd:1}}
    else if(n==='Stockpile'){k.kind='setup';k.boost={def:1,spd:1}}
    else if(n==='Focus Energy'){k.kind='setup';k.boost={};k.fe=true}
    else if(s&&!('accuracy' in s&&Object.keys(s).length===1)&&!('evasion' in s)){k.kind='setup';k.boost=Object.fromEntries(Object.entries(s).filter(([x])=>x!=='accuracy'&&x!=='evasion'))}
    else if(e.hl&&n!=='Swallow'){k.kind='heal';k.heal=e.hl;if(n==='Roost')k.roost=true;if(e.hl===.5&&/^(Moonlight|Synthesis|Morning Sun)$/.test(n))k.sunheal=true}
    else if(n==='Rest'){k.kind='rest'}
    else if(n==='Wish'){k.kind='wish'}
    else if(n==='Pain Split'){k.kind='pain'}
    else if(n==='Aqua Ring'||n==='Ingrain'){k.kind='ring'}
    else if(e.st&&STATUS_ST[e.st]){k.kind='status';k.st=e.st}
    else if(n==='Yawn'){k.kind='status';k.st='slp';k.yawn=true}
    else if(n==='Leech Seed'){k.kind='seed'}
    else if(n==='Substitute'){k.kind='sub'}
    else if(n==='Protect'||n==='Detect'){k.kind='protect'}
    else if(e.sc==='stealthrock'){k.kind='hazard';k.hz='sr'}
    else if(e.sc==='spikes'){k.kind='hazard';k.hz='spikes'}
    else if(e.sc==='toxicspikes'){k.kind='hazard';k.hz='tspikes'}
    else if(e.sc==='reflect'){k.kind='screen';k.scr='def'}
    else if(e.sc==='lightscreen'){k.kind='screen';k.scr='spd'}
    else if(e.sc==='tailwind'){k.kind='tailwind'}
    else if(e.pw==='trickroom'){k.kind='tr'}
    else if(n==='Taunt'){k.kind='taunt'}
    else if(n==='Haze'){k.kind='haze'}
    else if(n==='Roar'||n==='Whirlwind'){k.kind='phaze'}
    else if(n==='Destiny Bond'){k.kind='dbond'}
    else if(n==='Transform'){k.kind='transform'}
    else if(n==='Metronome'){k.kind='metronome';k.cat='Status'}
    else if(n==='Sleep Talk'){k.kind='sleeptalk'}
    else if(e.tb&&!e.vs&&!('accuracy' in e.tb)&&!('evasion' in e.tb)){k.kind='drop';k.tdrop=e.tb}
    else if(/^(Heal Bell|Aromatherapy|Rapid Spin|Baton Pass|Trick|Switcheroo|Encore|Defog|Knock Off|Wish|Healing Wish|Lunar Dance|Memento|Perish Song|Safeguard|Magic Coat|Spite|Disable|Torment|Imprison)$/.test(n)){k.kind='util'}
  }
  if(k.cat==='Status'&&k.acc===1&&mv.acc===0)k.acc=1;
  return mv._k=k;
}
// small team-level values for moves whose worth is outside a one-on-one (PvP only)
// team jobs a one-on-one cannot see; each job counts once per team (PvP only)
const ROLE={'Rapid Spin':'spin','Heal Bell':'cleric','Aromatherapy':'cleric','U-turn':'pivot','Volt Switch':'pivot','Roar':'phaze','Whirlwind':'phaze','Dragon Tail':'phaze','Circle Throw':'phaze','Wish':'wish','Healing Wish':'sacrifice','Lunar Dance':'sacrifice','Memento':'sacrifice','Trick':'trick','Switcheroo':'trick','Encore':'encore','Knock Off':'knock','Baton Pass':'pass','Perish Song':'perish'};
const ROLEV={spin:.004,cleric:.004,pivot:.003,phaze:.003,wish:.002,sacrifice:.001,trick:.002,encore:.002,knock:.002,pass:.001,perish:.001};
const UTIL=Object.fromEntries(Object.entries(ROLE).map(([n,r])=>[n,ROLEV[r]]));

// ---------- combatants ----------
const POOL=[...DX.values()].filter(d=>!d.lg&&(d.fe||ST.reduce((a,s)=>a+d.base[s],0)>=450));
function critStage(item,ab,d){let c=0;if(item==='Scope Lens'||item==='Razor Claw')c++;if(item==='Stick'&&sid(d)==='farfetchd')c+=2;if(item==='Lucky Punch'&&sid(d)==='chansey')c+=2;if(ab==='Super Luck')c++;return c}
// one side of a fight. iv/ev/nature give stats; item and ability multipliers are folded in.
function combatant(d,lv,iv,ev,nature,ab,item){
  const st={};ST.forEach(s=>st[s]=stat(d.base[s],s,iv[s],ev[s],lv,natMult(nature,s)));
  let mA=1,mC=1,mD=1,mS=1,mP=1;const id=sid(d);
  if(ab==='Huge Power'||ab==='Pure Power')mA*=2;if(ab==='Hustle')mA*=1.5;
  if(item==='Choice Band')mA*=1.5;if(item==='Choice Specs')mC*=1.5;if(item==='Choice Scarf')mP*=1.5;
  if(item==='Thick Club'&&(id==='cubone'||id==='marowak'))mA*=2;
  if(item==='Light Ball'&&id==='pikachu'){mA*=2;mC*=2}
  if(item==='DeepSeaTooth'&&id==='clamperl')mC*=2;if(item==='DeepSeaScale'&&id==='clamperl')mS*=2;
  if(item==='Eviolite'&&!d.fe){mD*=1.5;mS*=1.5}
  if(item==='Assault Vest')mS*=1.5;
  if(item==='Soul Dew'&&(id==='latias'||id==='latios')){mC*=1.5;mS*=1.5}
  const hp=d.base.hp===1?1:st.hp;
  return{d,name:d.name,types:d.types,lv,ab,item,nature,iv,ev,st,hp,A:st.atk*mA,C:st.spa*mC,Df:st.def*mD,Sd:st.spd*mS,Sp:st.spe*mP,crit:critStage(item,ab,d),sniper:ab==='Sniper',mold:MOLD.has(ab),wt:d.wt||1,hpw:hiddenPower(iv)};
}
function typeEff(t,Y,X){
  let e=1;for(const yt of Y.types){let m=CH[t][yt]??1;if(m===0&&yt==='Ghost'&&X&&X.ab==='Scrappy'&&(t==='Normal'||t==='Fighting'))m=1;e*=m}
  if(X&&X.mold)return e;
  if(IMMUNE[Y.ab]===t)return 0;
  if(Y.ab==='Wonder Guard'&&e<=1)return 0;
  return e;
}
function bpOf(k,X,Y){
  switch(k.v){
    case'ret':return 102;
    case'wtT':{const w=Y.wt;return w<10?20:w<25?40:w<50?60:w<100?80:w<200?100:120}
    case'wtR':{const r=X.wt/Math.max(.1,Y.wt);return r>=5?120:r>=4?100:r>=3?80:r>=2?60:40}
    case'gyro':return Math.min(150,Math.floor(25*Y.Sp/Math.max(1,X.Sp))+1);
    case'eball':{const r=X.Sp/Math.max(1,Y.Sp);return r>=4?150:r>=3?120:r>=2?80:r>=1?60:40}
    case'crush':return 121;case'acro':return X.item==='None'?110:55;case'punish':return 60;case'trump':return 50;case'magn':return 71;
    case'hp':return k.hpType?70:X.hpw.bp;
    case'tkick':return 20;case'flail':return 20;
    default:return k.bp;
  }
}
const moveType=(k,X)=>k.v==='hp'?(k.hpType||X.hpw.type):k.type;
// expected share of Y's HP one use takes: average roll, expected crits, all hits; no accuracy, stages or weather
function rawDmg(X,Y,k){
  if(k.kind==='fixed'){const t=k.type;let e=typeEff(t,Y,X);if(!e)return 0;return(k.fixedLv?X.lv:k.fixed)/Y.hp}
  if(k.kind!=='atk')return 0;
  const bp=bpOf(k,X,Y);if(!bp)return 0;
  const type=moveType(k,X),phys=k.cat==='Physical';
  const e=typeEff(type,Y,X);if(!e)return 0;
  let A=phys?X.A:X.C,D=phys?Y.Df:Y.Sd;
  if(k.boom)D/=2;
  if(Y.ab==='Thick Fat'&&(type==='Fire'||type==='Ice')&&!X.mold)A/=2;
  let b=bp;
  if(X.ab==='Technician'&&b<=60)b*=1.5;
  if(X.ab==='Iron Fist'&&k.punch)b*=1.2;
  if(X.ab==='Reckless'&&(k.rc||k.crash))b*=1.2;
  if(X.ab==='Sheer Force'&&k.sec)b*=1.3;
  if(BOOST[X.item]===type)b*=1.2;
  if(X.item==='Muscle Band'&&phys||X.item==='Wise Glasses'&&!phys)b*=1.1;
  if(!X.mold&&type==='Fire'){if(Y.ab==='Heatproof')b*=.5;if(Y.ab==='Dry Skin')b*=1.25}
  let dm=LVF(X.lv)*b*A/D/50+2;
  const cr=NOCRIT.has(Y.ab)&&!X.mold?0:CRIT[Math.min(4,X.crit+k.crit)];
  dm*=(1+cr*(X.sniper?2:1))*.925;
  if(X.types.includes(type))dm*=X.ab==='Adaptability'?2:1.5;
  dm*=e;
  if(X.ab==='Tinted Lens'&&e<1)dm*=2;
  if(e>1&&!X.mold&&(Y.ab==='Filter'||Y.ab==='Solid Rock'))dm*=.75;
  if(X.item==='Life Orb')dm*=1.3;
  if(X.item==='Expert Belt'&&e>1)dm*=1.2;
  const h=k.hits==='2-5'?(X.ab==='Skill Link'?5:3.1):k.hits||1;
  return dm*h/Y.hp;
}
function accOf(k,X,Y){
  if(X.ab==='No Guard'||Y&&Y.ab==='No Guard'||!k.acc||k.acc>=1)return 1;
  let a=k.acc;if(X.ab==='Compound Eyes')a*=1.3;if(X.ab==='Hustle'&&k.cat==='Physical')a*=.8;return Math.min(1,a);
}

// ---------- the opponents ----------
const OPPC={};
function weightOf(d,goal){const b=ST.reduce((a,s)=>a+d.base[s],0)+(d.fe?0:80);return goal==='pve'?Math.max(.3,Math.min(1.2,(b-250)/250)):Math.max(.15,Math.min(1.25,(b-340)/160))}
function bestAb(d,list){let b=list[0],v=-99;for(const a of list){const s=(ABS[a]??1)+(IMMUNE[a]?1:0);if(s>v){v=s;b=a}}return b}
const STATUS_PREF=[['Spore','slp'],['Sleep Powder','slp'],['Hypnosis','slp'],['Will-O-Wisp','brn'],['Thunder Wave','par'],['Glare','par'],['Stun Spore','par'],['Toxic','tox']];
const REC=['Recover','Roost','Soft-Boiled','Milk Drink','Slack Off','Heal Order','Moonlight','Synthesis','Morning Sun','Wish'];
const PHAZE=['Roar','Whirlwind','Dragon Tail','Circle Throw','Haze','Clear Smog'];
const PRIO_MV=['Extreme Speed','Sucker Punch','Mach Punch','Bullet Punch','Aqua Jet','Ice Shard','Shadow Sneak','Vacuum Wave','Quick Attack'];
function oppSet(lv,goal){
  const key=lv+'|'+goal;if(OPPC[key])return OPPC[key];
  // median defensive stats, used to choose each opponent's attacks
  const dummies=TYPES.map(t=>({types:[t],ab:'',Df:stat(95,'def',31,128,lv,1),Sd:stat(95,'spd',31,128,lv,1),hp:stat(95,'hp',31,252,lv,1),wt:60,Sp:stat(80,'spe',31,0,lv,1)}));
  const O=POOL.map(d=>{
    const ab=bestAb(d,d.abilities),hugeA=ab==='Huge Power'||ab==='Pure Power'?2:1;
    const A=d.base.atk*hugeA,C=d.base.spa,phys=A>=C,off=Math.max(A,C),bulk=(d.base.hp+d.base.def+d.base.spd)/3;
    const atk=off>=bulk-5||off>=105,fast=d.base.spe>=75,os=phys?'atk':'spa',dead=phys?'spa':'atk';
    let ev,nat;
    if(atk&&fast){ev={[os]:252,spe:252,hp:4};nat=d.base.spe>=95?NAT.find(n=>n[1]==='spe'&&n[2]===dead)[0]:NAT.find(n=>n[1]===os&&n[2]===dead)[0]}
    else if(atk){ev={hp:252,[os]:252,def:4};nat=NAT.find(n=>n[1]===os&&n[2]===dead)[0]}
    else{const hi=d.base.def>=d.base.spd?'def':'spd';ev={hp:252,def:128,spd:128};nat=NAT.find(n=>n[1]===hi&&n[2]===dead)[0]}
    ev=Object.assign({hp:0,atk:0,def:0,spa:0,spd:0,spe:0},ev);
    const item=!d.fe?'Eviolite':ab==='Poison Heal'?'Toxic Orb':ab==='Guts'&&phys?'Flame Orb':atk&&fast&&ab!=='Magic Guard'?'Life Orb':d.types.includes('Poison')?'Black Sludge':'Leftovers';
    const X=combatant(d,lv,{hp:31,atk:31,def:31,spa:31,spd:31,spe:31},ev,nat,ab,item);
    X.w=weightOf(d,goal);X.role=atk?'atk':'wall';X.fast=fast;
    // attacks: greedy coverage against one dummy of each type
    const cands=[];for(const n of d.learn){const mv=MV.get(idn(n));if(!mv||mv.cat==='Status')continue;const k=kindOf(mv);if(k.kind!=='atk'&&k.kind!=='fixed')continue;if(k.pen<.9||k.cond||k.boom||k.v==='hp')continue;
      const v=dummies.map(Y=>rawDmg(X,Y,k)*accOf(k,X,Y)*k.pen);cands.push({k,v})}
    const nAtk=atk?4:2,best=dummies.map(()=>0),pick=[];
    for(let r=0;r<nAtk&&cands.length;r++){let bi=-1,bv=-1;cands.forEach((c,i)=>{if(pick.includes(c))return;let s=0;for(let j=0;j<best.length;j++){const x=Math.max(best[j],c.v[j]);s+=x<1?x:1+(x-1)*.2}if(s>bv){bv=s;bi=i}});if(bi<0)break;const c=cands[bi];pick.push(c);c.v.forEach((x,j)=>{if(x>best[j])best[j]=x})}
    X.moves=pick.map(c=>c.k);
    const lk=n=>d.learn.has(n);
    if(atk){const pr=PRIO_MV.filter(lk).map(n=>kindOf(MV.get(idn(n)))).filter(k=>(k.cat==='Physical')===phys);if(pr.length&&!X.moves.some(k=>k.prio>0))X.prioMove=pr.sort((a,b)=>rawDmg(X,dummies[0],b)-rawDmg(X,dummies[0],a))[0];
      const su=Object.keys(SETUP_RANK).filter(n=>lk(n)&&n!=='Belly Drum').map(n=>kindOf(MV.get(idn(n)))).filter(k=>k.boost&&(k.boost[os]>0||k.boost.spe>0&&!fast));
      if(su.length)X.setup=su.sort((a,b)=>SETUP_RANK[b.n]-SETUP_RANK[a.n])[0]}
    if(atk){const sl=STATUS_PREF.slice(0,3).find(([n])=>lk(n));if(sl)X.statusMove=kindOf(MV.get(idn(sl[0])))}
    else{const s=STATUS_PREF.find(([n])=>lk(n));if(s){X.statusMove=kindOf(MV.get(idn(s[0])))}
      if(lk('Toxic'))X.toxic=kindOf(MV.get('toxic'))}
    const r=REC.find(lk);if(r&&(!atk||!fast))X.rec=kindOf(MV.get(idn(r)));
    const ph=PHAZE.find(lk);if(ph&&!atk)X.phaze=ph;
    return X;
  });
  return OPPC[key]=O;
}

// ---------- matchup data ----------
// their attacks against one of our chassis, per opponent
function incoming(c,O){
  if(c._inc&&c._incO===O)return c._inc;
  const out=new Array(O.length);
  for(let j=0;j<O.length;j++){const o=O[j],L=[];
    for(const k of o.moves)L.push(atkEntry(o,c,k));
    if(o.prioMove)L.push(atkEntry(o,c,o.prioMove));
    out[j]=L}
  c._incO=O;return c._inc=out;
}
function atkEntry(X,Y,k){
  const t=moveType(k,X);
  return{k,d:rawDmg(X,Y,k),dB:Y.item==='Air Balloon'&&t==='Ground'?0:null,a:accOf(k,X,Y),cat:k.cat,prio:k.prio,ph:k.cat==='Physical',type:t,contact:k.contact,rc:k.rc||0,dr:k.dr||0,ss:k.ss,fixed:k.kind==='fixed',fl:k.fl||0}
}

// ---------- one fight ----------
// state lives in plain locals; the fight runs on expected values, so a 75% status move "lands" after paying for the misses.
function canStatus(st,T,ab,weather,typeOfMove){
  if(typeOfMove&&IMMUNE[ab]===typeOfMove)return false;
  if(st==='tox'||st==='psn')return!has(T.types,'Poison')&&!has(T.types,'Steel')&&ab!=='Immunity';
  if(st==='brn')return!has(T.types,'Fire')&&ab!=='Water Veil';
  if(st==='par')return ab!=='Limber'&&!(typeOfMove==='Electric'&&has(T.types,'Ground'));
  if(st==='slp')return ab!=='Insomnia'&&ab!=='Vital Spirit'&&!(ab==='Leaf Guard'&&weather===2);
  return true;
}
const STATUS_GOOD=new Set(['Guts','Marvel Scale','Quick Feet','Poison Heal','Toxic Boost','Flare Boost','Magic Guard','Synchronize','Natural Cure','Shed Skin']);
// c: our side, mv: our attack entries vs this opponent ({k,d,a,type}), o: the opponent, inc: its attacks vs us, P: openers to try first, opt: options
function fight(c,mv,o,inc,P,opt){
  const start=1-(opt.chip||0);
  let hpA=opt.startA==null?1:opt.startA,hpB=start;
  // stat stages: a* ours, b* theirs (A atk, D def, C spa, S spd, P spe)
  let aA=0,aD=0,aC=0,aS=0,aP=0,bA=0,bD=0,bC=0,bS=0,bP=0;
  const noDrop=ab=>ab==='Clear Body'||ab==='Hyper Cutter'||ab==='White Smoke';
  if(o.ab==='Intimidate'&&!noDrop(c.ab)){if(c.ab==='Defiant')aA+=2;else aA-=1}
  if(c.ab==='Intimidate'&&!noDrop(o.ab)){if(o.ab==='Defiant')bA+=2;else bA-=1}
  if(c.ab==='Download'){if(o.Df<o.Sd)aA++;else aC++}
  if(o.ab==='Download'){if(c.Df<c.Sd)bA++;else bC++}
  // status: 0 none 1 psn 2 tox 3 brn 4 par 5 slp
  let aSt=0,aTox=0,aSlp=0,bSt=0,bTox=0,bSlp=0,bYawn=0;
  if(opt.tspikes&&!has(o.types,'Flying')&&o.ab!=='Levitate'&&canStatus('psn',o,o.ab))bSt=1;
  let weather=0,wTurns=0;
  const wA=WEATHER_AB[c.ab],wB=WEATHER_AB[o.ab];
  if(wA&&wB)weather=c.Sp<=o.Sp?wA:wB;else weather=wA||wB||0;if(weather)wTurns=99;
  let tr=0,taunt=0,scrD=0,scrS=0,tail=0,subA=0,seedB=false,cursB=false,ringA=false,wish=0,lastProtect=false,db=false;
  let sashA=c.item==='Focus Sash',sturdyA=c.ab==='Sturdy',sturdyB=o.ab==='Sturdy',balloon=c.item==='Air Balloon',sitrus=c.item==='Sitrus Berry',lum=c.item==='Lum Berry',chesto=c.item==='Chesto Berry',herb=c.item==='White Herb';
  const pherb=c.item==='Power Herb';
  let choice=c.item&&c.item.startsWith('Choice')?(opt.lockIdx!=null&&mv[opt.lockIdx]?mv[opt.lockIdx]:null):false;
  const orbT=c.item==='Flame Orb'?3:c.item==='Toxic Orb'?2:0,orbB=o.item==='Flame Orb'?3:o.item==='Toxic Orb'?2:0;
  const truA=c.ab==='Truant',truB=o.ab==='Truant',magicA=c.ab==='Magic Guard',magicB=o.ab==='Magic Guard',unA=c.ab==='Unaware',unB=o.ab==='Unaware';
  const R=o.hp/c.hp; // their HP in units of ours
  const rec=opt.rec,restK=opt.rest,sleepTalk=opt.sleepTalk,protectK=opt.protect,dbondK=opt.dbond,painK=opt.pain,wishK=opt.wish;
  let fakeE=null,boomE=null,ctrE=null;for(const e of mv){if(e.k.cond==='fakeout')fakeE=e;if(e.k.boom)boomE=e;if(e.k.kind==='counter')ctrE=e}
  let pi=0,turn=0,bSetups=0,ssA=0,ssB=0,ctrSeen=opt.goal!=='pve';
  let act=null,kind='none',tk='none',tAct=null,flinch=0,protectNow=false,ctrTaken=0,tPick=null,mPick=null;
  const MAXT=opt.maxT||24;
  const spe=side=>{
    if(side){let s=c.Sp*stM(aP);if(aSt===4&&c.ab!=='Quick Feet')s*=.25;if(aSt&&c.ab==='Quick Feet')s*=1.5;if(weather===1&&c.ab==='Swift Swim'||weather===2&&c.ab==='Chlorophyll'||weather===3&&c.ab==='Sand Rush')s*=2;if(tail)s*=2;if(c.ab==='Slow Start'&&turn<=5)s*=.5;return s}
    let s=o.Sp*stM(bP);if(bSt===4&&o.ab!=='Quick Feet')s*=.25;if(weather===1&&o.ab==='Swift Swim'||weather===2&&o.ab==='Chlorophyll'||weather===3&&o.ab==='Sand Rush')s*=2;return s};
  const wMul=(t,cat,def)=>{let m=1;if(weather===1){if(t==='Water')m=1.5;else if(t==='Fire')m=.5}else if(weather===2){if(t==='Fire')m=1.5;else if(t==='Water')m=.5}
    if(weather===3&&cat==='Special'&&has(def.types,'Rock'))m/=1.5;return m};
  // value of one of our attacks right now, as a share of their HP
  const myVal=(e,first)=>{const k=e.k;let v;
    if(k.kind==='fixed')v=e.d;
    else if(k.kind==='fang')v=has(o.types,'Ghost')?0:hpB/2;
    else{v=e.d;if(!v)return 0;
      const ph=k.cat==='Physical';v*=stM(unB?0:ph?aA:aC)/stM(unA?0:ph?bD:bS);
      if(ph&&aSt===3&&c.ab!=='Guts')v*=.5;
      if(aSt&&(c.ab==='Guts'&&ph||c.ab==='Toxic Boost'&&ph&&aSt<=2||c.ab==='Flare Boost'&&!ph&&aSt===3))v*=1.5;
      if(c.ab==='Defeatist'&&hpA<.5)v*=.5;if(c.ab==='Slow Start'&&ph&&turn<=5)v*=.5;
      if(c.ab==='Analytic'&&!first)v*=1.3;
      if(weather){v*=wMul(e.type,k.cat,o);if(weather===2&&c.ab==='Solar Power'&&!ph)v*=1.5;if(weather===3&&c.ab==='Sand Force'&&(e.type==='Rock'||e.type==='Ground'||e.type==='Steel'))v*=1.3}
      if(k.cond){switch(k.cond){
        case'facade':if(aSt&&aSt!==5)v*=2;break;case'hex':if(bSt)v*=2;break;case'veno':if(bSt===1||bSt===2)v*=2;break;
        case'payback':if(!first)v*=2;break;case'aval':v*=2;break;case'brine':if(hpB<=.5)v*=2;break;
        case'salts':if(bSt===4)v*=2;break;case'wake':if(bSlp>0)v*=2;break;case'dream':if(!(bSlp>0))v=0;break;
        case'erupt':v*=Math.max(.01,hpA);break;case'crush':v*=Math.max(.01,hpB);break;
        case'flail':v*=hpA>.69?1:hpA>.35?2:hpA>.2?4:hpA>.1?5:hpA>.04?7.5:10;break;
        case'stored':v*=1+Math.max(0,aA)+Math.max(0,aD)+Math.max(0,aC)+Math.max(0,aS)+Math.max(0,aP);break;
        case'solar':if(weather!==2&&!pherb)v*=.5;break;case'fakeout':if(turn>1)v=0;break;
        case'sync':if(!o.types.some(t=>c.types.includes(t)))v=0;break;case'wball':if(weather)v*=2;break;
      }}
      if(k.charge&&k.cond!=='solar'&&!pherb)v*=.5;
    }
    let a=e.a;if(k.cond==='thunder')a=weather===1?1:weather===2?.5:a;else if(k.cond==='blizzard'&&weather===4)a=1;
    return v*a*k.pen};
  // their attack against us right now, as a share of our HP
  const theirVal=e=>{let v=balloon&&e.dB!=null?e.dB:e.d;if(!v)return 0;if(e.fixed)return v*e.a;
    v*=stM(unA?0:e.ph?bA:bC)/stM(unB?0:e.ph?aD:aS);
    if(e.ph&&bSt===3&&o.ab!=='Guts')v*=.5;
    if(bSt&&o.ab==='Guts'&&e.ph)v*=1.5;
    if(weather)v*=wMul(e.type,e.cat,c);
    if(e.ph?scrD:scrS)v*=.5;
    if(c.ab==='Multiscale'&&hpA>=.999)v*=.5;
    if(c.ab==='Marvel Scale'&&aSt&&e.ph)v/=1.5;
    return v*e.a};
  const bestTheirs=needPrio=>{let bv=0,be=null;for(let i=0;i<inc.length;i++){const e=inc[i];if(needPrio&&e.prio<=0)continue;const v=theirVal(e);if(v>bv){bv=v;be=e}}tPick=be;return bv};
  const metroOnly=opt.metroOnly;
  const bestMine=(first,needPrio)=>{let bv=0,be=null;for(let i=0;i<mv.length;i++){const e=mv[i];if(needPrio&&e.k.prio<=0)continue;if(metroOnly&&!e.metro)continue;if(choice&&e!==choice)continue;if(e.k.kind==='counter'||e.k.boom)continue;const v=myVal(e,first);if(v>bv){bv=v;be=e}}mPick=be;return bv};
  const surviveFull=()=>hpA>=.999&&(sturdyA||sashA);
  const hit=(v,toA)=>{
    if(toA){if(subA>0){subA-=v;if(subA<0)subA=0;return 0}
      if(hpA>=.999&&v>=hpA&&(sturdyA||sashA)){if(sashA)sashA=false;const b=hpA;hpA=1/c.hp;return b-hpA}
      const d=Math.min(hpA,v);hpA-=v;if(sitrus&&hpA>0&&hpA<=.5){hpA+=.25;sitrus=false}return d}
    if(hpB>=.999&&v>=hpB&&sturdyB){const b=hpB;hpB=1/o.hp;return b-hpB}
    const d=Math.min(hpB,v);hpB-=v;return d};
  const stCode=st=>st==='psn'?1:st==='tox'?2:st==='brn'?3:st==='par'?4:5;
  const applyStatus=(toB,st,mt)=>{
    if(toB){if(bSt||!canStatus(st,o,o.ab,weather,mt))return false;bSt=stCode(st);if(bSt===5)bSlp=o.ab==='Early Bird'?1:2;
      if(o.ab==='Synchronize'&&bSt<5&&!aSt&&canStatus(st,c,c.ab,weather))aSt=bSt;return true}
    if(aSt||subA>0||!canStatus(st,c,c.ab,weather,mt))return false;if(lum){lum=false;return true}
    aSt=stCode(st);if(aSt===5)aSlp=c.ab==='Early Bird'?1:2;
    if(c.ab==='Synchronize'&&aSt<5&&!bSt&&canStatus(st,o,o.ab,weather))bSt=aSt;return true};
  const cap=x=>x>6?6:x<-6?-6:x;
  const boost=(b,mult)=>{const m=(c.ab==='Simple'?2:c.ab==='Contrary'?-1:1)*(mult||1);for(const s in b){const v=b[s]*m;if(s==='atk')aA=cap(aA+v);else if(s==='def')aD=cap(aD+v);else if(s==='spa')aC=cap(aC+v);else if(s==='spd')aS=cap(aS+v);else if(s==='spe')aP=cap(aP+v)}};
  const dropB=(b,mult)=>{if(noDrop(o.ab))return;const m=(o.ab==='Simple'?2:o.ab==='Contrary'?-1:1)*(mult||1);for(const s in b){const v=b[s]*m;if(s==='atk')bA=cap(bA+v);else if(s==='def')bD=cap(bD+v);else if(s==='spa')bC=cap(bC+v);else if(s==='spd')bS=cap(bS+v);else if(s==='spe')bP=cap(bP+v)}};
  const useful=k=>{switch(k.kind){
      case'setup':return!unB&&(!k.bd||hpA>.5)&&!(k.boost&&Object.keys(k.boost).every(s=>(s==='atk'?aA:s==='spa'?aC:s==='def'?aD:s==='spd'?aS:aP)>=6));
      case'status':return!bSt&&!bYawn&&canStatus(k.st,o,o.ab,weather,k.type)&&!STATUS_GOOD.has(o.ab);
      case'seed':return!seedB&&!has(o.types,'Grass')&&o.ab!=='Sap Sipper';
      case'sub':return subA<=0&&hpA>.3;
      case'screen':return k.scr==='def'?!scrD:!scrS;
      case'weather':return weather!==k.w;
      case'tr':return!tr;case'taunt':return!taunt&&(o.statusMove||o.toxic||o.rec||o.setup||o.phaze);case'tailwind':return!tail;
      case'curse':return has(c.types,'Ghost')?!cursB&&hpA>.5&&!magicB:aA<6;
      case'ring':return!ringA;
      case'hazard':return true;
      default:return true}};
  const doMine=first=>{
    if(hpA<=0||kind==='none')return;
    const parM=aSt===4?.75:1;
    if(kind==='talk'){dealtAdd(hit(bestMine(first,false)*.6*parM,false));return}
    if(kind==='atk'||kind==='fake'||kind==='boom'){
      const e=act,k=e.k;let v=kind==='boom'?e.d*e.a*stM(aA):myVal(e,first);v*=parM;
      const d=hit(v,false);
      if(kind==='boom'){hpA=0;return}
      if(k.rc&&c.ab!=='Rock Head'&&!magicA)hpA-=k.rc*d*R;
      if(k.crash&&!magicA)hpA-=(1-e.a)*.5;
      if(k.dr)hpA=Math.min(1,hpA+k.dr*d*R*(c.item==='Big Root'?1.3:1));
      if(c.item==='Life Orb'&&d>0&&!magicA&&!(c.ab==='Sheer Force'&&k.sec))hpA-=.1;
      if(c.item==='Shell Bell'&&d>0)hpA=Math.min(1,hpA+d*R/8);
      if(k.contact&&d>0&&!magicA){if(o.ab==='Rough Skin'||o.ab==='Iron Barbs')hpA-=.125;
        if(o.ab==='Flame Body'&&!aSt){ssA+=.3;if(ssA>=.5)applyStatus(false,'brn')}else if(o.ab==='Static'&&!aSt){ssA+=.3;if(ssA>=.5)applyStatus(false,'par')}else if(o.ab==='Poison Point'&&!aSt){ssA+=.3;if(ssA>=.5)applyStatus(false,'psn')}}
      if(k.drop&&d>0){if(herb)herb=false;else boost(k.drop)}
      if(d>0&&c.ab!=='Sheer Force'){const sg=c.ab==='Serene Grace'?2:1;
        if(k.hb){const ch=Math.min(1,k.hb[1]/100*sg);if(ch>=.5)boost(k.hb[0],ch)}
        if(k.td){const ch=Math.min(1,k.td[1]/100*sg);if(ch>=.5)dropB(k.td[0],ch)}
        if(k.ss&&!bSt&&o.ab!=='Shield Dust'){ssB+=k.ss[1]/100*sg;if(ssB>=.5)applyStatus(true,k.ss[0],null)}
        if(first){let f=kind==='fake'?1:(k.fl||0)*sg;if(!f&&(c.item==="King's Rock"||c.item==='Razor Fang'))f=.1;if(o.ab==='Inner Focus')f=0;flinch=Math.min(1,f)*parM}}
      return}
    if(kind==='counter'){if(ctrTaken>0)hit(ctrTaken*act.k.ctrMul/R*parM*(opt.goal==='pve'?1:.5),false);return}
    const k=act;
    switch(k.kind){
      case'setup':if(k.bd){if(hpA>.5){hpA-=.5;boost({atk:12});if(sitrus&&hpA<=.5){hpA+=.25;sitrus=false}}}else if(!k.fe)boost(k.boost,(k.growth&&weather===2?2:1)*parM);break;
      case'curse':if(has(c.types,'Ghost')){hpA-=.5;if(!magicB)cursB=true}else boost({atk:1,def:1,spe:-1});break;
      case'status':{const a=accOf(k,c,o);if(a<1)hpA-=(1/a-1)*bestTheirs(false)*.9;if(k.yawn){if(!bSt&&canStatus('slp',o,o.ab,weather))bYawn=2}else if(o.ab==='Magic Bounce')applyStatus(false,k.st,k.type);else applyStatus(true,k.st,k.type);break}
      case'seed':if(o.ab!=='Magic Bounce')seedB=true;break;
      case'sub':if(hpA>.25&&subA<=0){hpA-=.25;subA=.25}break;
      case'screen':if(k.scr==='def')scrD=c.item==='Light Clay'?8:5;else scrS=c.item==='Light Clay'?8:5;break;
      case'weather':weather=k.w;wTurns=c.item===ROCK[k.w]?8:5;break;
      case'tr':tr=5;break;case'tailwind':tail=4;break;
      case'taunt':if(o.ab!=='Magic Bounce')taunt=3;break;
      case'haze':bA=bD=bC=bS=bP=0;aA=aD=aC=aS=aP=0;break;
      case'phaze':bA=bD=bC=bS=bP=0;break;
      case'drop':dropB(k.tdrop);break;
      case'heal':{let h=k.heal;if(k.sunheal)h=weather===2?2/3:weather?.25:.5;hpA=Math.min(1,hpA+h*parM);break}
      case'rest':hpA=1;aTox=0;if(chesto){chesto=false;aSt=0}else{aSt=5;aSlp=c.ab==='Early Bird'?1:2}break;
      case'wish':wish=2;break;
      case'pain':{const tot=(hpA*c.hp+hpB*o.hp)/2;hpA=Math.min(1,tot/c.hp);hpB=Math.min(1,tot/o.hp);break}
      case'ring':ringA=true;break;
      case'protect':protectNow=true;break;
      case'dbond':db=true;break;
    }
  };
  let dealt=0;const dealtAdd=d=>{dealt+=d};
  const doTheirs=first=>{
    if(hpB<=0||tk==='none')return;
    if(protectNow)return;
    const parM=(bSt===4?.75:1)*(first?1:1-flinch);
    if(tk==='atk'){const e=tAct;let v=theirVal(e)*parM;
      const before=hpA,d=hit(v,true);
      if(balloon&&v>0)balloon=false;
      if(kind==='counter'&&(act.k.ctr==='any'||e.cat===act.k.ctr))ctrTaken=before-Math.max(hpA,0);
      if(o.item==='Life Orb'&&v>0&&!magicB)hpB-=.1;
      if(e.rc&&o.ab!=='Rock Head'&&!magicB)hpB-=e.rc*d/R;
      if(e.dr)hpB=Math.min(1,hpB+e.dr*d/R);
      if(e.contact&&!magicB&&v>0){if(c.ab==='Rough Skin'||c.ab==='Iron Barbs')hpB-=.125;if(c.item==='Rocky Helmet')hpB-=1/6;
        if(c.ab==='Flame Body'&&!bSt){ssB+=.3;if(ssB>=.5)applyStatus(true,'brn')}else if(c.ab==='Static'&&!bSt){ssB+=.3;if(ssB>=.5)applyStatus(true,'par')}}
      if(e.ss&&!aSt&&v>0){ssA+=e.ss[1]/100;if(ssA>=.5)applyStatus(false,e.ss[0])}
      if(db&&hpA<=0)hpB=0;
      return}
    if(tk==='status'){const a=accOf(tAct,o,c);if(a<1)hpB-=(1/a-1)*bestMine(true,false)*.9;applyStatus(false,tAct.st,tAct.type);return}
    if(tk==='rec'){hpB=Math.min(1,hpB+tAct.heal*parM);return}
    if(tk==='phaze'){aA=aD=aC=aS=aP=0;return}
    if(tk==='setup'){bSetups++;const b=tAct.boost||{},m=o.ab==='Simple'?2:1;for(const s in b){const v=b[s]*m*parM;if(s==='atk')bA=cap(bA+v);else if(s==='spa')bC=cap(bC+v);else if(s==='spe')bP=cap(bP+v);else if(s==='def')bD=cap(bD+v);else if(s==='spd')bS=cap(bS+v)}}
  };
  for(turn=1;turn<=MAXT;turn++){
    act=null;kind='atk';tk='atk';tAct=null;flinch=0;protectNow=false;ctrTaken=0;db=false;
    const asleepA=aSlp>0,asleepB=bSlp>0;
    const sA=spe(true),sB=spe(false);
    const faster=tr>0?sA<sB:sA>sB||sA===sB&&opt.tieWin;
    const tDmg=bestTheirs(false);
    // ---- our move ----
    if(asleepA||truA&&turn%2===0)kind=asleepA&&sleepTalk?'talk':'none';
    else{
      const myBest=bestMine(faster,false),myPick=mPick;
      let prV=0,prPick=null;if(!faster&&choice===false){prV=bestMine(false,true);prPick=mPick}
      if(turn===1&&fakeE&&choice===false&&!has(o.types,'Ghost')&&o.ab!=='Inner Focus'&&!(myBest>=hpB&&faster)){act=fakeE;kind='fake'}
      else if(myPick&&myBest>=hpB&&(faster||tDmg<hpA||surviveFull())){act=myPick}
      else if(prPick&&prV>=hpB){act=prPick}
      else{
        while(pi<P.length&&!act){const k=P[pi++];if(useful(k)){act=k;kind='plan'}}
        if(!act){
          const dying=tDmg>=hpA&&!surviveFull();
          if(dying&&boomE&&choice===false&&(faster||tr)){act=boomE;kind='boom'}
          else if(dying&&dbondK&&faster&&choice===false){act=dbondK;kind='plan'}
          else if(rec&&choice===false&&hpA<=1-rec.heal*.6&&tDmg<rec.heal*.9&&!(myBest>=hpB)){act=rec;kind='plan'}
          else if(restK&&choice===false&&hpA<=.45&&!aSlp&&tDmg*(chesto?1:sleepTalk?2:3)<1){act=restK;kind='plan'}
          else if(wishK&&choice===false&&!wish&&hpA<=.6){act=wishK;kind='plan'}
          else if(painK&&choice===false&&hpA<=.55&&hpB*o.hp>hpA*c.hp*1.3){act=painK;kind='plan'}
          else if(protectK&&!lastProtect&&choice===false&&turn>1&&((bSt===1?.125:bSt===2?(bTox+1)/16:bSt===3?.125:0)+(seedB?.125:0)+(cursB?.25:0)+(wish===1?.5:0)>.06)){act=protectK;kind='plan'}
          else{
            if(ctrE&&choice===false&&tPick&&(ctrE.k.ctr==='any'||tPick.cat===ctrE.k.ctr)&&!has(o.types,ctrE.k.ctr==='Physical'?'Ghost':ctrE.k.ctr==='Special'?'Dark':'')){
              const surv=tDmg<hpA||surviveFull();const took=surv?Math.min(hpA-1/c.hp,tDmg):0;
              if(surv&&took*ctrE.k.ctrMul/R>myBest){act=ctrE;kind='counter'}}
            if(!act){act=myPick;kind=myPick?'atk':'none'}
          }
        }
      }
    }
    if(choice===null&&kind==='atk'&&act)choice=act;
    // ---- their move ----
    if(asleepB||truB&&turn%2===0)tk='none';
    else{
      const ours=bestMine(!faster,false);
      let t1=bestTheirs(false),te=tPick;
      if(ctrSeen&&ctrE&&te&&(ctrE.k.ctr==='any'||te.cat===ctrE.k.ctr)&&ctrE.k.ctr!=='any'){let bv=0,be=null;for(const e of inc){if(e.cat===ctrE.k.ctr)continue;const v=theirVal(e);if(v>bv){bv=v;be=e}}if(be&&(bv>=t1*.35||bv>=hpA)){t1=bv;te=be}}
      let tp=0,tpe=null;if(faster&&o.prioMove){tp=bestTheirs(true);tpe=tPick}
      const sm=o.statusMove;
      if(tpe&&tp>=hpA&&!surviveFull())tAct=tpe;
      else if(t1>=hpA&&!surviveFull())tAct=te;
      else if(!taunt&&sm&&!aSt&&subA<=0&&!STATUS_GOOD.has(c.ab)&&c.ab!=='Magic Bounce'&&canStatus(sm.st,c,c.ab,weather,sm.type)&&!(sm.st==='brn'&&!mv.some(e=>e.k.cat==='Physical'&&e.d>0))&&!(sm.st==='par'&&!faster)){tk='status';tAct=sm}
      else if(!taunt&&o.toxic&&!aSt&&subA<=0&&!STATUS_GOOD.has(c.ab)&&c.ab!=='Magic Bounce'&&canStatus('tox',c,c.ab,weather)){tk='status';tAct=o.toxic}
      else if(!taunt&&o.rec&&hpB<=.5&&ours<o.rec.heal*.9){tk='rec';tAct=o.rec}
      else if(!taunt&&o.phaze&&aA+aC+aP+aD+aS>=2){tk='phaze'}
      else if(!taunt&&o.setup&&bSetups<1&&ours*2<hpB&&!unA){tk='setup';tAct=o.setup}
      else tAct=te;
      if(tk==='atk'&&!tAct)tk='none';
    }
    // ---- order ----
    const myPrio=kind==='atk'||kind==='fake'||kind==='boom'?act.k.prio:kind==='counter'?-5:kind==='plan'?(act.kind==='protect'?4:(act.prio||0)+(c.ab==='Prankster'?1:0)):0;
    const thPrio=tk==='atk'?tAct.prio||0:tk==='phaze'?-6:0;
    const meFirst=myPrio!==thPrio?myPrio>thPrio:faster;
    if(meFirst){doMine(true);if(hpB>0)doTheirs(false)}else{doTheirs(true);if(hpA>0)doMine(false)}
    lastProtect=kind==='plan'&&act&&act.kind==='protect';
    if(asleepA){aSlp--;if(aSlp<=0){aSt=0;aSlp=0}}
    if(asleepB){bSlp--;if(bSlp<=0){bSt=0;bSlp=0}}
    if(hpA<=0||hpB<=0)break;
    // ---- end of turn ----
    if(weather&&wTurns<99){wTurns--;if(wTurns<=0)weather=0}
    if(weather===3||weather===4){
      const safe=(t,ab,mg)=>mg||ab==='Overcoat'||(weather===3?(t.types.some(x=>x==='Rock'||x==='Ground'||x==='Steel')||ab==='Sand Veil'||ab==='Sand Rush'||ab==='Sand Force'):(has(t.types,'Ice')||ab==='Ice Body'||ab==='Snow Cloak'));
      if(!safe(c,c.ab,magicA))hpA-=1/16;if(!safe(o,o.ab,magicB))hpB-=1/16}
    if(weather===1){if(c.ab==='Rain Dish')hpA+=1/16;if(c.ab==='Dry Skin')hpA+=1/8;if(o.ab==='Rain Dish')hpB+=1/16;if(o.ab==='Dry Skin')hpB+=1/8}
    if(weather===2){if(c.ab==='Dry Skin'||c.ab==='Solar Power')hpA-=1/8;if(o.ab==='Dry Skin'||o.ab==='Solar Power')hpB-=1/8}
    if(weather===4){if(c.ab==='Ice Body')hpA+=1/16;if(o.ab==='Ice Body')hpB+=1/16}
    if(wish){wish--;if(wish===0)hpA=Math.min(1,hpA+.5)}
    if(c.item==='Leftovers'||c.item==='Black Sludge'&&has(c.types,'Poison'))hpA+=1/16;else if(c.item==='Black Sludge'&&!magicA)hpA-=1/8;
    if(o.item==='Leftovers'||o.item==='Black Sludge')hpB+=1/16;
    if(ringA)hpA+=1/16;
    if(seedB&&!magicB){const s=Math.min(hpB,1/8);hpB-=s;hpA+=s*R*(c.item==='Big Root'?1.3:1)}
    if(cursB)hpB-=.25;
    if(aSt&&aSt<4){let r=aSt===1?(c.ab==='Poison Heal'?-1/8:magicA?0:1/8):aSt===2?(c.ab==='Poison Heal'?-1/8:magicA?0:(aTox+1)/16):(magicA?0:c.ab==='Heatproof'?1/16:1/8);if(c.ab==='Shed Skin')r*=.5;hpA-=r;if(aSt===2)aTox++}
    if(bSt&&bSt<4){let r=bSt===1?(o.ab==='Poison Heal'?-1/8:magicB?0:1/8):bSt===2?(o.ab==='Poison Heal'?-1/8:magicB?0:(bTox+1)/16):(magicB?0:o.ab==='Heatproof'?1/16:1/8);if(o.ab==='Shed Skin')r*=.5;hpB-=r;if(bSt===2)bTox++}
    if(orbT&&!aSt&&canStatus(orbT===3?'brn':'tox',c,c.ab,weather))aSt=orbT;
    if(orbB&&!bSt&&canStatus(orbB===3?'brn':'tox',o,o.ab,weather))bSt=orbB;
    if(bYawn){bYawn--;if(bYawn===0&&!bSt){bSt=5;bSlp=2}}
    if(c.ab==='Speed Boost')aP=cap(aP+1);if(o.ab==='Speed Boost')bP=cap(bP+1);
    if(hpA>1)hpA=1;if(hpB>1)hpB=1;
    if(sitrus&&hpA>0&&hpA<=.5){hpA+=.25;sitrus=false}
    if(scrD)scrD--;if(scrS)scrS--;if(tr)tr--;if(taunt)taunt--;if(tail)tail--;
    if(hpA<=0||hpB<=0)break;
  }
  if(hpB<=0&&hpA<=0)return .42;
  if(hpB<=0)return .65+.35*Math.max(0,hpA);
  if(hpA<=0)return .4*Math.max(0,Math.min(1,(start-hpB)/start));
  return .3+.25*(Math.max(0,hpA)-Math.max(0,hpB));
}

// ---------- evaluate a set ----------
// mv entries are built per chassis and move; plans are the status/setup openers worth trying
function myEntries(c,kinds,O){
  return kinds.map(k=>{
    if(k.kind==='atk'||k.kind==='fixed'||k.kind==='fang'||k.kind==='counter'){
      const d=new Float32Array(O.length),a=new Float32Array(O.length);
      for(let j=0;j<O.length;j++){d[j]=k.kind==='counter'||k.kind==='fang'?0:rawDmg(c,O[j],k);a[j]=accOf(k,c,O[j])}
      return{k,d,a,type:moveType(k,c)}}
    if(k.kind==='metronome'){const d=metronomeArr(c,O);return{k:Object.assign({},k,{kind:'atk',cat:'Special',prio:0,pen:1}),d,a:null,type:'Normal',metro:true}}
    return{k}});
}
const MET={};
// average damage of a random Metronome call, per opponent
function metronomeArr(c,O){
  const key=[c.name,c.lv,c.A,c.C,c.ab,c.item].join('|')+O.length;if(MET[key])return MET[key];
  const calls=[...MV.values()].filter(m=>m.fl&&m.fl.includes('N'));const n=calls.length;
  const atks=calls.map(kindOf).filter(k=>k.kind==='atk'&&!k.cond&&!k.v||k.kind==='fixed');
  const d=new Float32Array(O.length);
  for(let j=0;j<O.length;j++){let s=0;for(const k of atks)s+=Math.min(1,rawDmg(c,O[j],k)*accOf(k,c,O[j])*(k.charge?.5:1));d[j]=s/n}
  return MET[key]=d;
}
function evalSet(c,ents,O,idx,w,opt){
  // returns weighted score over idx (or all) and optional per-opponent array
  const inc=incoming(c,O);
  const kinds=ents.map(e=>e.k);
  const plans=[[]];
  const setups=kinds.filter(k=>k.kind==='setup'||k.kind==='curse'&&!has(c.types,'Ghost'));
  const statuses=kinds.filter(k=>k.kind==='status'||k.kind==='seed'||k.kind==='drop'&&(k.tdrop.atk||k.tdrop.spa||k.tdrop.spe));
  const others=kinds.filter(k=>['sub','screen','weather','tr','taunt','tailwind','ring'].includes(k.kind)||k.kind==='curse'&&has(c.types,'Ghost'));
  const choiceItem=c.item&&c.item.startsWith('Choice');
  const hz=opt.hzFree?[]:kinds.filter(k=>k.kind==='hazard').sort((a,b)=>(a.hz==='sr'?0:1)-(b.hz==='sr'?0:1));
  if(!choiceItem){
    for(const s of setups){plans.push([s]);if(!s.bd&&s.kind==='setup'&&Object.values(s.boost||{}).some(v=>v===1))plans.push([s,s]);for(const x of others)if(x.kind==='sub'||x.kind==='screen')plans.push([x,s])}
    for(const x of statuses){plans.push([x]);for(const s of setups)plans.push([x,s])}
    for(const x of others)plans.push([x]);
  }
  if(hz.length)for(let i=0;i<plans.length;i++)plans[i]=[...hz,...plans[i]];
  const fopt=Object.assign({},opt,{
    rec:choiceItem?null:kinds.find(k=>k.kind==='heal')||null,rest:choiceItem?null:kinds.find(k=>k.kind==='rest')||null,sleepTalk:kinds.some(k=>k.kind==='sleeptalk'),
    protect:kinds.find(k=>k.kind==='protect')||null,boom:ents.find(e=>e.k.boom)||null,dbond:kinds.find(k=>k.kind==='dbond')||null,
    pain:kinds.find(k=>k.kind==='pain')||null,wish:kinds.find(k=>k.kind==='wish')||null,fake:ents.find(e=>e.k.cond==='fakeout')||null});
  const atkEnts=ents.filter(e=>e.d);
  // Focus Sash, Sturdy and Multiscale need full HP: in a real battle they are often already gone
  const fragile=c.item==='Focus Sash'||c.ab==='Sturdy'||c.ab==='Multiscale';
  const mp=ents.some(e=>e.metro)?(opt.metroPlay??.25):0;
  const brk=opt.goal==='pve'?.5:.6,hurt=opt.goal==='pve'?.9:1-Math.max(1/16,typeEffT('Rock',c.types)/8);
  const N=idx?idx.length:O.length;let tot=0,W=0;const arr=opt.arr?new Float32Array(O.length):null;
  const hs=HARD_SW[opt.goal==='pve'?'pve':'pvp'],sw=hs?switchHit(c,O,inc):null,canSurvive=c.item==='Focus Sash'||c.ab==='Sturdy';
  const lockP=choiceItem?CHOICE_LOCK[opt.goal==='pve'?'pve':'pvp']:0;let mainIdx=-1;
  if(lockP){let bv=-1;atkEnts.forEach((e,i)=>{if(e.metro||e.k.kind==='counter'||e.k.boom||e.k.cond==='fakeout')return;let v=0;for(let j=0;j<O.length;j++)v+=(w?w[j]:O[j].w)*Math.min(1,e.d[j]*(e.a?e.a[j]:1));if(v>bv){bv=v;mainIdx=i}})}
  const tmp=atkEnts.map(e=>({k:e.k,d:0,a:1,type:e.type}));
  for(let q=0;q<N;q++){const j=idx?idx[q]:q,o=O[j];
    for(let i=0;i<atkEnts.length;i++){const e=atkEnts[i];tmp[i].d=e.d[j];tmp[i].a=e.a?e.a[j]:1;tmp[i].metro=!!e.metro}
    fopt.chip=opt.chipArr?opt.chipArr[j]:0;
    const tie=Math.abs(c.Sp-o.Sp)<.5;
    let best=0;
    const at=st=>{fopt.tieWin=false;fopt.startA=st;let s=fight(c,tmp,o,inc[j],P0,fopt);if(tie){fopt.tieWin=true;s=(s+fight(c,tmp,o,inc[j],P0,fopt))/2}return s};
    let P0=null;const h=sw?sw[j]:0,hsStart=h<1-1e-6?1-h:canSurvive?1/c.hp:0;
    const mix=()=>{let s=at(1);if(fragile)s=(1-brk)*s+brk*at(hurt);if(hs)s=(1-hs)*s+hs*(hsStart>0?at(hsStart):0);return s};
    const one=P=>{P0=P;let s=mix();if(lockP&&mainIdx>=0&&!fopt.metroOnly){fopt.lockIdx=mainIdx;s=(1-lockP)*s+lockP*mix();fopt.lockIdx=null}return s};
    if(mp){let bm=0;fopt.metroOnly=true;for(const P of plans){const s=one(P);if(s>bm)bm=s;if(bm>.99)break}fopt.metroOnly=false;
      for(const P of plans){const s=one(P);if(s>best)best=s;if(best>.99)break}best=(1-mp)*best+mp*bm}
    else for(const P of plans){const s=one(P);if(s>best)best=s;if(best>.99)break}
    const ww=w?w[j]:o.w;tot+=best*ww;W+=ww;if(arr)arr[j]=best}
  let util=0;if(opt.goal!=='pve'){const seen=new Set();for(const k of kinds){const r=ROLE[k.n];if(r&&!seen.has(r)){seen.add(r);util+=ROLEV[r]}}}
  return{score:tot/(W||1)+util,arr};
}
// share of entries that are hard switches into an attack (the rest are free: after a KO, a U-turn or as the lead)
const HARD_SW={pvp:.3,pve:.2};
// share of fights a Choice user starts already locked into its main attack (it stayed in after a KO or was predicted)
const CHOICE_LOCK={pvp:.35,pve:.35};
const NO_INTIM=new Set(['Clear Body','White Smoke','Hyper Cutter','Inner Focus']);
function switchHit(c,O,inc){
  if(c._sw&&c._swO===O)return c._sw;
  const out=new Float32Array(O.length);
  for(let j=0;j<O.length;j++){const o=O[j],L=inc[j];let tot=0,ws=0;
    for(let i=0;i<o.moves.length&&i<L.length;i++){const e=L[i];const w=has(o.types,e.type)?2:1;let d=(e.dB!=null?e.dB:e.d)*e.a;
      if(c.ab==='Multiscale')d*=.5;if(c.ab==='Intimidate'&&e.ph&&!e.fixed&&!NO_INTIM.has(o.ab))d*=2/3;tot+=w*d;ws+=w}
    out[j]=ws?tot/ws:0}
  c._swO=O;return c._sw=out;
}
// ---------- Ditto ----------
// Imposter copies the opponent on entry; only Ditto's own HP and item stay its own
function dittoArr(c,O,opt){
  const arr=new Float32Array(O.length);let tot=0,W=0;
  const imp=c.ab==='Imposter';
  for(let j=0;j<O.length;j++){const o=O[j];
    const me=Object.assign({},o,{hp:c.hp,item:c.item,iv:c.iv,_inc:null,_incO:null,lv:c.lv,Sp:o.Sp/(o.item==='Choice Scarf'?1.5:1)*(c.item==='Choice Scarf'?1.5:1)});
    me.A=o.A/(o.item==='Life Orb'?1:1);
    const kinds=[...o.moves,...(o.prioMove?[o.prioMove]:[]),...(o.setup?[o.setup]:[])];
    const ents=kinds.map(k=>k.kind==='atk'||k.kind==='fixed'?{k,d:Float32Array.of(rawDmg(me,o,k)),a:Float32Array.of(accOf(k,me,o)),type:moveType(k,me)}:{k});
    const inc=kinds.filter(k=>k.kind==='atk'||k.kind==='fixed').map(k=>atkEntry(o,me,k));
    if(o.prioMove)inc.push(atkEntry(o,me,o.prioMove));
    const tmp=ents.filter(e=>e.d).map(e=>({k:e.k,d:e.d[0],a:e.a[0],type:e.type}));
    const plans=[[]];if(o.setup&&!(c.item||'').startsWith('Choice'))plans.push([o.setup]);
    let best=0;const fo=Object.assign({},opt,{chip:opt.chipArr?opt.chipArr[j]:0});
    const hs=HARD_SW[opt.goal==='pve'?'pve':'pvp'];let h=0,ws=0;for(let i=0;i<o.moves.length;i++){const e=inc[i];const w=has(o.types,e.type)?2:1;h+=w*(e.dB!=null?e.dB:e.d)*e.a;ws+=w}h=ws?h/ws:0;
    for(const P of plans){fo.startA=1;let s=fight(me,tmp,o,inc,P,fo);if(hs){fo.startA=1-h;s=(1-hs)*s+hs*(h<1?fight(me,tmp,o,inc,P,fo):0)}if(s>best)best=s}
    if(!imp)best*=.6; // without Imposter it has to spend a turn on Transform first
    arr[j]=best;const ww=opt.w?opt.w[j]:o.w;tot+=best*ww;W+=ww}
  return{score:tot/(W||1),arr};
}

// ---------- set optimizer ----------
const typeEffT=(t,types)=>types.reduce((m,x)=>m*(CH[t][x]??1),1);
function hazardChip(O,sr,spikes){return Float32Array.from(O,o=>o.ab==='Magic Guard'?0:(sr?typeEffT('Rock',o.types)/8:0)+(spikes&&!has(o.types,'Flying')&&o.ab!=='Levitate'?1/8:0))}
const SAMPLE={};
function sampleIdx(O,n){const key=O.length+'|'+n+'|'+O[0].lv;if(SAMPLE[key])return SAMPLE[key];return SAMPLE[key]=O.map((o,j)=>j).sort((a,b)=>O[b].w-O[a].w).slice(0,n)}
const groupOf=k=>k.prio>0?'prio':k.dr?'drain':k.rc?'recoil':k.drop?'drop':k.pivot?'pivot':k.cond?'c:'+k.cond:k.v&&k.v!=='ret'?'v:'+k.v:k.hb?'boost':k.td?'tdrop':k.ss&&k.ss[1]>=30?'ss':k.boom?'boom':k.fl>=.3?'flinch':'plain';
const NOPE=new Set(['Captivate','Attract','Charm','Feather Dance','Tickle','Leer','Tail Whip','Growl','Sand Attack','Smokescreen','Flash','Kinesis','Sweet Scent','Odor Sleuth','Foresight','Miracle Eye','Defense Curl','Harden','Withdraw','Sharpen','Meditate','Focus Energy','Lock-On','Mind Reader','Telekinesis','Magnet Rise']);
const STATUS_BEST={tox:['Toxic'],psn:['Poison Powder','Poison Gas','Poison Powder'],brn:['Will-O-Wisp'],par:['Thunder Wave','Glare','Stun Spore'],slp:['Spore','Sleep Powder','Lovely Kiss','Hypnosis','Dark Void','Sing','Grass Whistle','Yawn']};
// PokeMMO has no Fairy type: "Fairy moves" are the ones that are Fairy in newer games (Normal here)
const FAIRY_NOW=new Set(['Charm','Sweet Kiss','Moonlight']);
// a move of a type the player leaves out (spec.avoid: Set of type names, 'Fairy' included)
const avoidHit=(avoid,k,c)=>avoid.has(moveType(k,c))||avoid.has('Fairy')&&FAIRY_NOW.has(k.n);
function moveCands(spec,c,goal){
  const d=spec.d,out=[],atk=[];const known=spec.known||new Set();
  for(const[n,src]of d.src){
    if(!spec.egg&&(src==='E'||src==='O')&&!known.has(n))continue;
    const mv=MV.get(idn(n));if(!mv)continue;const k=kindOf(mv);
    if(spec.avoid&&avoidHit(spec.avoid,k,c))continue;
    if(k.kind==='none'||k.kind==='transform'||k.kind==='metronome'||(k.kind==='util'||k.kind==='phaze')&&(goal==='pve'||!UTIL[n])||NOPE.has(n))continue;
    if(k.kind==='sleeptalk'&&(!d.learn.has('Rest')||spec.avoid&&avoidHit(spec.avoid,kindOf(MV.get('rest')),c)))continue;
    if(k.kind==='drop'&&!Object.values(k.tdrop).some(v=>v<=-2))continue;
    if(k.kind==='weather'&&!(WEATHER_AB[c.ab]||c.ab==='Swift Swim'&&k.w===1||c.ab==='Chlorophyll'&&k.w===2||c.ab==='Sand Rush'&&k.w===3||c.ab==='Rain Dish'&&k.w===1||c.ab==='Dry Skin'&&k.w===1||c.ab==='Ice Body'&&k.w===4||c.ab==='Solar Power'&&k.w===2||[...d.learn].some(x=>{const m=MV.get(idn(x));return m&&m.cat!=='Status'&&(k.w===1&&m.type==='Water'||k.w===2&&m.type==='Fire'||k.w===2&&m.name==='Solar Beam'||k.w===1&&(m.name==='Thunder'||m.name==='Hurricane'))})))continue;
    if(k.kind==='tr'&&d.base.spe>65)continue;
    if(k.kind==='setup'&&k.boost&&!Object.keys(k.boost).some(x=>x==='atk'||x==='spa'||x==='spe')&&!d.learn.has('Stored Power')&&!REC.some(r=>d.src.has(r)&&(spec.egg||!/[EO]/.test(d.src.get(r)))))continue;
    if(k.kind==='atk'||k.kind==='fixed'||k.kind==='fang'||k.kind==='counter')atk.push(k);else out.push(k);
  }
  // damaging moves: keep the best two of each type, category and kind of effect
  const ref={types:['Normal'],ab:'',Df:100,Sd:100,hp:300,wt:60,Sp:100};
  const pw=k=>k.kind!=='atk'?1e3:rawDmg(c,ref,k)*accOf(k,c,ref)*k.pen*(c.types.includes(moveType(k,c))?1:.9);
  const groups=new Map();for(const k of atk){const g=k.kind!=='atk'?k.n:moveType(k,c)+'|'+k.cat+'|'+groupOf(k);(groups.get(g)||groups.set(g,[]).get(g)).push(k)}
  const keep=[];for(const L of groups.values()){L.sort((a,b)=>pw(b)-pw(a));const n=groupOf(L[0])==='plain'?3:2;keep.push(L[0]);for(let i=1;i<Math.min(n,L.length);i++)if(pw(L[i])>=pw(L[0])*.75)keep.push(L[i])}
  // drop attacks far weaker than the best of their category
  const best={Physical:0,Special:0};keep.forEach(k=>{if(k.kind==='atk'&&!k.boom&&!k.cond&&k.pen>=.9)best[k.cat]=Math.max(best[k.cat],pw(k))});
  const top=Math.max(best.Physical,best.Special);
  const att=keep.filter(k=>k.kind!=='atk'||k.boom||pw(k)>=top*.25||k.prio>0||k.cond==='fakeout');
  // status moves: one per effect
  const st=[],seen=new Set();
  const rankSt=k=>k.kind==='status'?STATUS_BEST[k.st].indexOf(k.n)+(k.yawn?5:0):k.kind==='setup'?-(SETUP_RANK[k.n]||1):k.kind==='heal'?-k.heal:0;
  out.sort((a,b)=>rankSt(a)-rankSt(b));
  for(const k of out){const key=k.kind==='status'?'st:'+k.st:k.kind==='heal'?'heal':k.kind==='setup'?'setup:'+Object.entries(k.boost||{}).map(e=>e.join('')).sort().join(','):k.kind==='hazard'?'hz:'+k.hz:k.kind==='screen'?'scr:'+k.scr:k.kind==='protect'?'protect':k.kind==='drop'?'drop:'+Object.keys(k.tdrop).join(''):k.n;
    if(seen.has(key))continue;seen.add(key);st.push(k)}
  return{att,st};
}
function natureFor(up,down){const n=NAT.find(x=>x[1]===up&&x[2]===down);return n?n[0]:'Hardy'}
function cleanEv(ev){const e={hp:0,atk:0,def:0,spa:0,spd:0,spe:0};for(const s in ev)e[s]=ev[s];let t=ST.reduce((a,s)=>a+e[s],0);for(const s of['spd','def','hp','spe','spa','atk']){if(t<=510)break;const cut=Math.min(e[s],t-510);e[s]-=cut;t-=cut}return e}
// smallest EVs that still give the same stats; returns the freed EVs too
function trimEv(d,lv,iv,ev,nature){const e={...ev};let free=0;for(const s of ST){if(!e[s])continue;const want=stat(d.base[s],s,iv[s],e[s],lv,natMult(nature,s));let v=e[s];while(v>0&&stat(d.base[s],s,iv[s],v-4,lv,natMult(nature,s))===want)v-=4;free+=e[s]-v;e[s]=v}return{e,free}}
function optimize(spec,ctx){
  const d=spec.d,lv=spec.lv,goal=ctx.goal||'pvp',O=ctx.O||oppSet(lv,goal),quick=!!ctx.quick;
  const idxS=sampleIdx(O,quick?48:72),idxF=quick?idxS:sampleIdx(O,150);
  const W=ctx.w||Float32Array.from(O,o=>o.w);
  const oth=ctx.others||null; // {b1,b2,b1H,b2H,sr,spikes}
  const iv=spec.iv;
  const abList=spec.abLock?[spec.ab]:(spec.abList||d.abilities);
  const metro=spec.metronome&&d.learn.has('Metronome');
  const isDitto=sid(d)==='ditto';
  const mp=ctx.metroPlay??.25;
  const util=(ks,c)=>{if(goal==='pve')return 0;const ch=c&&c.item&&c.item.startsWith('Choice');const seen=new Set(oth&&oth.roles||[]);let u=0;for(const k of ks){if(ch&&k.cat==='Status')continue;const r=ROLE[k.n];if(r&&!seen.has(r)){seen.add(r);u+=ROLEV[r]}}return u};
  const chips={};const chipFor=(sr,sp)=>chips[+sr+2*sp]||(chips[+sr+2*sp]=hazardChip(O,sr,sp));
  const teamSR=!!(ctx.teamSR||oth&&oth.sr),teamSp=!!(ctx.teamSpikes||oth&&oth.spikes);
  let evals=0,I=idxS;
  // with teammates: the same per-opponent value the team rating uses (best + half the second best), so tuning aims at what it is judged by
  const objective=(arr,J,hasSR)=>{let tot=0,Wt=0;const n=J?J.length:O.length;
    const b1=oth&&(hasSR?oth.b1H:oth.b1),b2=oth&&(hasSR?oth.b2H:oth.b2);
    for(let q=0;q<n;q++){const j=J?J[q]:q,s=arr[j];let v=s;if(b1){const a=b1[j],b=b2[j];v=s>=a?(s+.5*a)/1.5:(a+.5*Math.max(b,s))/1.5}tot+=W[j]*v;Wt+=W[j]}return tot/(Wt||1)};
  const CC=new Map(),SC=new Map();
  const chassis=(nat,ev,item,ab)=>{const key=nat+'|'+ST.map(s=>ev[s]).join(',')+'|'+item+'|'+ab;let c=CC.get(key);if(!c){c=combatant(d,lv,iv,ev,nat,ab,item);c.key=key;CC.set(key,c)}return c};
  const ent=(c,k)=>{const m=c._e||(c._e=new Map());let e=m.get(k.n);if(!e){e=myEntries(c,[k],O)[0];m.set(k.n,e)}return e};
  const runSet=(c,ks,J,arr)=>{
    if(isDitto)return dittoArr(c,O,{goal,w:W,chipArr:teamSR?chipFor(true,false):null});
    const sr=teamSR||ks.some(k=>k.hz==='sr'),spk=teamSp||ks.some(k=>k.hz==='spikes');
    return evalSet(c,ks.map(k=>ent(c,k)),O,J,W,{goal,arr:true,metroPlay:mp,chipArr:sr||spk?chipFor(sr,spk):null,tspikes:ks.some(k=>k.hz==='tspikes')})};
  const score=(c,ks,J)=>{J=J===undefined?I:J;const key=c.key+'|'+ks.map(k=>k.n).sort().join(',')+'|'+(J?J.length:'all');let r=SC.get(key);if(r)return r;
    evals++;const a=runSet(c,ks,J);const sr=teamSR||ks.some(k=>k.hz==='sr');r={s:objective(a.arr,J,sr)+util(ks,c),arr:a.arr};if(J)SC.set(key,r);return r};
  // ----- Ditto: Transform; only its HP and item are its own -----
  if(isDitto){
    const nat=spec.nature||'Hardy',ev=cleanEv({hp:252});let best=null;
    for(const it of new Set(['Choice Scarf','Leftovers','Focus Sash',canonItem(spec.item||'None')]))for(const ab of abList){const c=chassis(nat,ev,it,ab);const r=score(c,[],null);if(!best||r.s>best.s)best={s:r.s,c,it,ab,arr:r.arr}}
    return finish(best.c,[kindOf(MV.get('transform'))],best,nat,ev,best.it,best.ab)}
  // ----- starting chassis from base stats and IVs -----
  const adj=s=>d.base[s]+(iv[s]-31)/2;
  const physB=adj('atk')*(abList.some(a=>a==='Huge Power'||a==='Pure Power')?2:1)>=adj('spa');
  const os=physB?'atk':'spa',dump=physB?'spa':'atk';
  const fastB=adj('spe')>=80,bulky=(adj('hp')+adj('def')+adj('spd'))/3>Math.max(adj('atk'),adj('spa'))+5;
  let nat=spec.natLock?spec.nature:fastB&&!bulky?natureFor('spe',dump):bulky?natureFor(adj('def')>=adj('spd')?'def':'spd',dump):natureFor(os,dump);
  let ev=cleanEv(bulky?{hp:252,def:128,spd:128}:fastB?{[os]:252,spe:252,hp:4}:{hp:252,[os]:252,def:4});
  let ab=abList.slice().sort((a,b)=>(ABS[b]??1)-(ABS[a]??1))[0];
  let item=SPECIES_ITEM[sid(d)]||(!d.fe?'Eviolite':bulky?(has(d.types,'Poison')?'Black Sludge':'Leftovers'):'Life Orb');
  let c=chassis(nat,ev,item,ab);
  const cand=moveCands(spec,c,goal);
  const forced=metro?[kindOf(MV.get('metronome'))]:[];
  const healK=k=>k.kind==='heal'||k.kind==='rest'||k.kind==='wish';
  const conflict=(ks,k)=>k.kind==='sleeptalk'&&!ks.some(x=>x.kind==='rest')||healK(k)&&ks.some(healK)||k.kind==='hazard'&&ks.some(x=>x.hz===k.hz)||k.kind==='setup'&&ks.filter(x=>x.kind==='setup').length>=2;
  const isAtk=k=>k.kind==='atk'||k.kind==='fixed'||k.kind==='fang';
  // prescreen: each attack alone, each other move next to the best attack
  const screen=c=>{
    const a=cand.att.map(k=>({k,s:score(c,[...forced,k]).s})).sort((x,y)=>y.s-x.s);
    const per={},top=[];for(const x of a){const t=moveType(x.k,c)+(x.k.kind!=='atk'?x.k.n:'');per[t]=(per[t]||0)+1;if(per[t]<=2&&top.length<(quick?10:16))top.push(x.k)}
    const b=a[0]?a[0].k:null;
    const st=cand.st.map(k=>({k,s:score(c,[...forced,...(b?[b]:[]),k]).s})).sort((x,y)=>y.s-x.s).slice(0,quick?4:7).map(x=>x.k);
    // entry hazards pay off for the whole team, more than a two-move score shows: always try them
    for(const k of cand.st)if(k.kind==='hazard'&&!st.includes(k))st.push(k);
    // always offer priority, pivot and fixed damage if they exist
    for(const k of cand.att)if((k.prio>0||k.kind!=='atk')&&!top.includes(k)&&top.length<(quick?9:14))top.push(k);
    return[...top,...st]};
  const usable=(c,k)=>!(c.item&&c.item.startsWith('Choice'))||isAtk(k)||forced.includes(k);
  const pickMoves=(c,pool,start,passes)=>{
    pool=pool.filter(k=>usable(c,k));
    let cur=start?start.filter(k=>usable(c,k)):forced.slice();let curS=cur.length?score(c,cur).s:-1;
    while(cur.length<4){let bk=null,bs=-1e9;
      const needAtk=!cur.some(isAtk)&&!metro;
      for(const k of pool){if(cur.includes(k)||conflict(cur,k)||needAtk&&!isAtk(k))continue;const s=score(c,[...cur,k]).s;if(s>bs){bs=s;bk=k}}
      if(!bk)break;cur.push(bk);curS=bs}
    for(let pass=0;pass<passes;pass++){let imp=false;
      for(let i=0;i<cur.length;i++){if(forced.includes(cur[i]))continue;
        const rest=cur.filter((x,y)=>y!==i);
        for(const k of pool){if(cur.includes(k)||conflict(rest,k))continue;const t=cur.slice();t[i]=k;if(!metro&&!t.some(isAtk))continue;const s=score(c,t).s;if(s>curS+3e-4){cur=t;curS=s;imp=true}}}
      if(!imp)break}
    cur=cur.filter(k=>k.kind!=='sleeptalk'||cur.some(x=>x.kind==='rest'));
    return{ks:cur,s:curS}};
  let pool,mv={ks:forced.slice()};
  // ----- item -----
  const itemCands=ks=>{const out=new Set([has(d.types,'Poison')?'Black Sludge':'Leftovers','Life Orb','Expert Belt','Choice Scarf','Focus Sash','Sitrus Berry','Lum Berry','Rocky Helmet']);
    const ph=ks.some(k=>isAtk(k)&&k.cat==='Physical'),spc=ks.some(k=>isAtk(k)&&k.cat==='Special');
    if(ph){out.add('Choice Band');out.add('Muscle Band')}if(spc){out.add('Choice Specs');out.add('Wise Glasses')}
    ks.forEach(k=>{if(k.kind==='atk'){const t=moveType(k,c);if(t!=='Normal'||d.types.includes('Normal'))out.add(TYPE_ITEM[t])}});
    if(!d.fe)out.add('Eviolite');
    if(['Guts','Marvel Scale','Quick Feet','Flare Boost'].includes(ab))out.add('Flame Orb');
    if(['Poison Heal','Toxic Boost'].includes(ab)||ab==='Guts'&&!has(d.types,'Fire'))out.add('Toxic Orb');
    if(typeEffT('Ground',d.types)>=2&&ab!=='Levitate')out.add('Air Balloon');
    ks.forEach(k=>{if(k.kind==='screen')out.add('Light Clay');if(k.kind==='weather')out.add(ROCK[k.w]);if(k.n==='Shell Smash'||k.drop)out.add('White Herb');if(k.charge||k.cond==='solar')out.add('Power Herb');if(k.dr||k.kind==='seed'||k.kind==='ring')out.add('Big Root');if(k.v==='acro')out.add('None');if(k.crit)out.add('Scope Lens')});
    if(ks.some(k=>k.kind==='rest')&&!ks.some(k=>k.kind==='sleeptalk'))out.add('Chesto Berry');
    if(SPECIES_ITEM[sid(d)])out.add(SPECIES_ITEM[sid(d)]);
    if(sid(d)==='clamperl'){out.add('DeepSeaTooth');out.add('DeepSeaScale')}
    if(quick)['Muscle Band','Wise Glasses','Sitrus Berry','Lum Berry','Rocky Helmet','Scope Lens','Expert Belt'].forEach(x=>out.delete(x));
    return[...out].filter(Boolean)};
  const pickItem=()=>{let best={s:score(c,mv.ks).s,it:item};
    for(const it of itemCands(mv.ks)){if(it===item)continue;const cc=chassis(nat,ev,it,ab);const s=score(cc,mv.ks).s;if(s>best.s+3e-4)best={s,it}}
    item=best.it;c=chassis(nat,ev,item,ab);return best.s};
  // ----- nature and EVs -----
  const offs=()=>{const ph=mv.ks.some(k=>(isAtk(k)||k.kind==='counter')&&k.cat==='Physical')||metro,sp=mv.ks.some(k=>isAtk(k)&&k.cat==='Special')||metro;return ph&&sp?['atk','spa']:ph?['atk']:sp?['spa']:[]};
  const evTemplates=()=>{const o=offs(),L=[];const O1=o[0]||'hp';
    if(o.length){L.push({[O1]:252,spe:252,hp:4},{hp:252,[O1]:252,def:4},{hp:252,[O1]:252,spd:4},{hp:252,[O1]:128,spe:128},{hp:252,[O1]:4,def:252},{hp:252,[O1]:4,spd:252})}
    L.push({hp:252,def:252,spd:4},{hp:252,spd:252,def:4},{hp:252,def:128,spd:128},{hp:252,spe:252,def:4});
    if(o.length===2)L.push({atk:128,spa:128,spe:252},{hp:252,atk:128,spa:128},{atk:252,spa:252,hp:4});
    return L.map(cleanEv)};
  const natCands=()=>{if(spec.natLock)return[nat];const o=offs(),dp=o.length===2?(d.base.def<d.base.spd?'def':'spd'):o[0]==='atk'?'spa':'atk';const L=new Set([nat]);
    for(const up of[...o,'spe','def','spd'])if(up!==dp)L.add(natureFor(up,dp));
    if(mv.ks.some(k=>k.kind==='tr'||k.v==='gyro'))for(const up of[...o,'def','spd'])L.add(natureFor(up,'spe'));
    return[...L]};
  const pickNatEv=()=>{let best={s:score(c,mv.ks).s,nat,ev};
    for(const n of natCands())for(const e of evTemplates()){if(n===nat&&ST.every(s=>e[s]===ev[s]))continue;const cc=chassis(n,e,item,ab);const s=score(cc,mv.ks).s;if(s>best.s+3e-4)best={s,nat:n,ev:e}}
    nat=best.nat;ev=best.ev;c=chassis(nat,ev,item,ab);return best.s};
  // ----- ability -----
  const pickAb=()=>{if(abList.length<2)return;let best={s:score(c,mv.ks).s,ab};for(const a of abList){if(a===ab)continue;const cc=chassis(nat,ev,item,a);const s=score(cc,mv.ks).s;if(s>best.s+3e-4)best={s,ab:a}}ab=best.ab;c=chassis(nat,ev,item,ab)};
  // ----- alternate moves / item / nature+EVs / ability until nothing changes -----
  pool=screen(c);mv=pickMoves(c,pool,null,quick?0:1);
  for(let round=0;round<(quick?2:4);round++){const k0=c.key,m0=mv.ks.map(k=>k.n).sort().join();
    pickItem();pickNatEv();pickAb();
    if(c.key!==k0)pool=screen(c);
    mv=pickMoves(c,pool,mv.ks,1);
    if(c.key===k0&&mv.ks.map(k=>k.n).sort().join()===m0)break}
  if(!quick){
    // refine on the larger sample
    I=idxF;mv=pickMoves(c,pool,mv.ks,1);pickItem();pickNatEv();mv=pickMoves(c,pool,mv.ks,1);
    // speed: least Speed EVs that outspeed the same opponents; the rest into HP or a defence
    if(ev.spe>0){const mySp=e=>stat(d.base.spe,'spe',iv.spe,e,lv,natMult(nat,'spe'))*(item==='Choice Scarf'?1.5:1);
      const full=mySp(ev.spe),beat=O.filter(o=>o.Sp<full).length;let e=ev.spe;while(e>=4&&O.filter(o=>o.Sp<mySp(e-4)).length===beat)e-=4;
      if(e<ev.spe){const spare=ev.spe-e,base=score(c,mv.ks).s;let best=null;for(const into of['hp','def','spd',...offs()]){const e2={...ev,spe:e};e2[into]=Math.min(252,e2[into]+spare);const cc=chassis(nat,cleanEv(e2),item,ab);const s=score(cc,mv.ks).s;if(s>=base-1e-4&&(!best||s>best.s))best={s,e:cleanEv(e2),c:cc}}if(best){ev=best.e;c=best.c}}}
  }
  // EVs that change nothing go to HP or the defence that helps most
  {const t=trimEv(d,lv,iv,ev,nat);if(t.free>=4){let best=null;for(const into of['hp','def','spd','spe',...offs()]){const e2={...t.e};const room=252-e2[into];if(room<=0)continue;e2[into]+=Math.min(room,t.free);const cc=chassis(nat,cleanEv(e2),item,ab);const s=score(cc,mv.ks).s;if(!best||s>best.s)best={s,e:cleanEv(e2),c:cc}}if(best){ev=trimEv(d,lv,iv,best.e,nat).e;c=chassis(nat,ev,item,ab)}}}
  // last pass on the moves: drop what can't be used, swap out moves that add nothing, fill empty slots
  {const all=[...new Set([...pool,...cand.att,...cand.st])].filter(k=>usable(c,k)&&!['dream','wake','salts','sync'].includes(k.cond));
    const power=k=>{if(!isAtk(k)||k.cond)return 0;const e=ent(c,k);if(!e||!e.d)return 0;let t=0;for(let j=0;j<e.d.length;j++)t+=e.d[j]*(e.a?e.a[j]:1);return t/e.d.length};
    const tieb=k=>isAtk(k)?1e-6+1e-7*Math.min(5,power(k)):0;
    mv.ks=mv.ks.filter(k=>usable(c,k));
    const full=score(c,mv.ks).s;
    for(let i=0;i<mv.ks.length;i++){if(forced.includes(mv.ks[i]))continue;const rest=mv.ks.filter((x,y)=>y!==i);if(score(c,rest).s<full-2e-4)continue;
      let bk=null,bs=-1e9;for(const k of all){if(mv.ks.includes(k)||conflict(rest,k))continue;const s=score(c,[...rest,k]).s+tieb(k);if(s>bs){bs=s;bk=k}}
      if(bk&&bs>full+2e-4)mv.ks=[...rest.slice(0,i),bk,...rest.slice(i)]}
    while(mv.ks.length<4){let bk=null,bs=-1e9;for(const k of all){if(mv.ks.includes(k)||conflict(mv.ks,k))continue;const s=score(c,[...mv.ks,k]).s+tieb(k);if(s>bs){bs=s;bk=k}}if(!bk)break;mv.ks=[...mv.ks,bk]}}
  return finish(c,mv.ks,null,nat,ev,item,ab);
  function finish(c,ks,_,nat,ev,item,ab){
    const own=ks.some(k=>k.hz==='sr'),ownSp=ks.some(k=>k.hz==='spikes');
    // arr0: the opponents arrive at full HP; arrH: Stealth Rock is up (set by this Pokémon or a teammate)
    const run=(sr,sp)=>isDitto?dittoArr(c,O,{goal,w:W,chipArr:sr?chipFor(true,false):null}).arr:evalSet(c,ks.map(k=>ent(c,k)),O,null,W,{goal,arr:true,metroPlay:mp,chipArr:sr||sp?chipFor(sr,sp):null,tspikes:ks.some(k=>k.hz==='tspikes')}).arr;
    const arrH=run(true,ownSp),arr0=own?arrH:run(false,ownSp);
    const arr=teamSR||own?arrH:arr0;
    const s=objective(arr,null,teamSR||own)+util(ks,c);
    let won=0,Wt=0,fast=0;O.forEach((o,j)=>{Wt+=W[j];won+=W[j]*Math.max(0,Math.min(1,(arr[j]-.42)/.23));if(c.Sp>o.Sp)fast+=W[j]});
    let solo=0;O.forEach((o,j)=>solo+=W[j]*arr0[j]);solo/=Wt;
    return{spec,goal,species:d.name,nature:nat,ev,item,ability:ab,moves:ks.map(k=>k.mv.name),kinds:ks,score:s,solo,arr,arr0,arrH,sr:own,spikes:ownSp,win:won/Wt,fast:fast/Wt,c,evals,metro,types:d.types};
  }
}
// ---------- teams ----------
// value of a team: for each opponent, the best member's result plus a quarter of the second best
function teamValue(mem,W,O){
  const sr=mem.some(m=>m.sr);let tot=0,Wt=0;
  for(let j=0;j<O.length;j++){let a=0,b=0;for(const m of mem){const s=(sr?m.arrH:m.arr0)[j];if(s>a){b=a;a=s}else if(s>b)b=s}tot+=W[j]*(a+.5*b)/1.5;Wt+=W[j]}
  // light penalty for stacked weaknesses; team jobs (spinner, cleric...) count once
  let pen=0;for(const t of TYPES){let w=0;for(const m of mem){const e=typeEff(t,{types:m.types,ab:m.ability});w+=e>1?1:e<1?-1:0}if(w>1)pen+=(w-1)*.0015}
  let u=0;const seen=new Set();for(const m of mem)for(const n of m.moves||[]){const r=ROLE[n];if(r&&!seen.has(r)&&m.goal!=='pve'){seen.add(r);u+=ROLEV[r]}}
  return tot/(Wt||1)-pen+u;
}
function othersOf(mem,skip,O){const n=O.length,b1=new Float32Array(n),b2=new Float32Array(n),b1H=new Float32Array(n),b2H=new Float32Array(n);
  mem.forEach((m,i)=>{if(i===skip)return;for(let j=0;j<n;j++){let s=m.arr0[j];if(s>b1[j]){b2[j]=b1[j];b1[j]=s}else if(s>b2[j])b2[j]=s;s=m.arrH[j];if(s>b1H[j]){b2H[j]=b1H[j];b1H[j]=s}else if(s>b2H[j])b2H[j]=s}});
  const roles=new Set();mem.forEach((m,i)=>{if(i!==skip)(m.moves||[]).forEach(n=>{if(ROLE[n])roles.add(ROLE[n])})});
  return{b1,b2,b1H,b2H,roles,sr:mem.some((m,i)=>i!==skip&&m.sr),spikes:mem.some((m,i)=>i!==skip&&m.spikes)}}
// cands: [{key, group (one per box entry), species, arr0, arrH, sr, types, ability}], locked: keys that must be in
function pickTeam(cands,locked,W,O,size){
  size=size||6;const team=[];const used=new Set(),sp=new Set();
  const can=c=>!used.has(c.group)&&!sp.has(c.species);
  const add=c=>{team.push(c);used.add(c.group);sp.add(c.species)};
  for(const k of locked){const c=cands.filter(x=>x.group===k&&can(x)).sort((a,b)=>b.solo-a.solo)[0];if(c&&team.length<size)add(c)}
  const nLocked=team.length;
  while(team.length<size){let best=null,bv=-1e9;for(const c of cands){if(!can(c))continue;const v=teamValue([...team,c],W,O);if(v>bv){bv=v;best=c}}if(!best)break;add(best)}
  // swap pass
  for(let pass=0;pass<2;pass++){let imp=false;let cur=teamValue(team,W,O);
    for(let i=nLocked;i<team.length;i++)for(const c of cands){const old=team[i];used.delete(old.group);sp.delete(old.species);if(!can(c)){used.add(old.group);sp.add(old.species);continue}
      team[i]=c;const v=teamValue(team,W,O);if(v>cur+1e-5){cur=v;used.add(c.group);sp.add(c.species);imp=true}else{team[i]=old;used.add(old.group);sp.add(old.species)}}
    if(!imp)break}
  return team;
}

// ---------- evolutions ----------
function finalsOf(d,seen){seen=seen||new Set();if(seen.has(d.name))return[];seen.add(d.name);if(!d.evos.length)return[d];const out=[];for(const n of d.evos){const e=DX.get(idn(n));if(e)out.push(...finalsOf(e,seen))}return out.length?out:[d]}
const bulkyNFE=d=>!d.fe&&d.base.hp+d.base.def+d.base.spd>=165&&ST.reduce((a,s)=>a+d.base[s],0)>=400;
// what a box entry can become: its final forms, plus itself with Eviolite when it is bulky enough
function evoOptions(d){const L=finalsOf(d).filter(x=>!x.lg||x===d);if(bulkyNFE(d)&&!L.includes(d))L.push(d);if(!L.length)L.push(d);return L}
// same ability slot after evolving (Clefairy's Magic Guard -> Clefable's Magic Guard)
function evolveAb(from,to,ab){const i=from.abilities.indexOf(ab);if(i<0)return to.abilities.includes(ab)?ab:ab;const all=[...to.ab0,to.ha].filter(Boolean);const fromAll=[...from.ab0,from.ha].filter(Boolean);const j=fromAll.indexOf(ab);return j>=0&&all[j]?all[j]:to.abilities[Math.min(i,to.abilities.length-1)]}
// the best swap a catch would make: {gain, slot}
function swapGain(team,cand,W,O,locked){const cur=teamValue(team,W,O);let best={gain:-1,slot:-1};
  if(team.length<6){const v=teamValue([...team,cand],W,O);return{gain:v-cur,slot:-1}}
  team.forEach((m,i)=>{if(locked&&locked.has(m.group))return;if(m.species===cand.species)return;const t=team.slice();t[i]=cand;const v=teamValue(t,W,O);if(v-cur>best.gain)best={gain:v-cur,slot:i}});
  const same=team.findIndex(m=>m.species===cand.species);if(same>=0&&!(locked&&locked.has(team[same].group))){const t=team.slice();t[same]=cand;const v=teamValue(t,W,O);if(v-cur>best.gain)best={gain:v-cur,slot:same}}
  return best}
const ENG={FAIRY_NOW,HARD_SW,CHOICE_LOCK,finalsOf,evoOptions,evolveAb,bulkyNFE,swapGain,optimize,teamValue,othersOf,pickTeam,hazardChip,sampleIdx,moveCands,trimEv,VER,ABS,kindOf,oppSet,combatant,incoming,myEntries,evalSet,dittoArr,rawDmg,accOf,canonItem,ITEMS,TYPE_ITEM,BOOST,SPECIES_ITEM,hiddenPower,POOL,stM,UTIL,SETUP_RANK,typeEff,moveType,metronomeArr,weightOf};


// ---------- pipeline: box -> rated options -> best team -> what to catch ----------
const PIPE_LV=50,IV20={hp:20,atk:20,def:20,spa:20,spd:20,spe:20};
const PREVO=new Map();for(const d of DX.values())for(const n of d.evos){const e=DX.get(idn(n));if(e&&!PREVO.has(e.name))PREVO.set(e.name,d)}
function rootOf(d){let x=d,guard=0;while(PREVO.has(x.name)&&guard++<5)x=PREVO.get(x.name);return x}
const ivOf=b=>Object.fromEntries(ST.map(s=>[s,b.iv&&b.iv[s]!=null&&b.iv[s]!==''?+b.iv[s]:15]));
// move types the player leaves out, in a fixed order (part of every cache key that depends on them)
// short, stable hash for long cache keys (cyrb53)
const hashStr=s=>{let h1=0xdeadbeef,h2=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677)}
  h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);return(h2>>>0).toString(36)+(h1>>>0).toString(36)};
const avoidOf=P=>[...new Set((P&&P.avoid||[]).filter(Boolean))].sort();
const avoidSet=P=>{const a=avoidOf(P);return a.length?new Set(a):null};
function optKey(b,to,P){const AV=avoidOf(P);return[VER,P.goal,P.metroPlay,P.metronome?1:0,to.name,b.species,b.nature,b.ability,ST.map(s=>ivOf(b)[s]).join('.'),(b.moves||[]).filter(Boolean).map(idn).sort().join('.')].concat(AV.length?['x'+AV.join('.')]:[]).join('|')}
function specFor(b,d,to,P){const known=new Set((b.moves||[]).filter(Boolean).map(n=>{const m=MV.get(idn(n));return m?m.name:n}));
  return{d:to,lv:PIPE_LV,iv:ivOf(b),nature:b.nature||'Hardy',natLock:true,ab:evolveAb(d,to,b.ability||d.abilities[0]),abLock:!!b.ability,abList:b.ability?null:(to.ab0&&to.ab0.length?to.ab0:to.abilities),item:b.item||'None',known,egg:false,metronome:!!P.metronome,avoid:avoidSet(P)}}
// what the page needs from a result; arrays stay as Float32Array
function slim(r,O,extra){
  const W=O.map(o=>o.w);
  const order=O.map((o,j)=>j);
  const good=order.filter(j=>r.arr0[j]>=.65).sort((a,b)=>W[b]-W[a]).slice(0,5).map(j=>O[j].name);
  const bad=order.filter(j=>r.arr0[j]<.42).sort((a,b)=>W[b]-W[a]).slice(0,5).map(j=>O[j].name);
  const d=DX.get(idn(r.species));
  const src=r.moves.map(n=>d&&d.src.get(n)||'');
  return Object.assign({species:r.species,nature:r.nature,ability:r.ability,item:r.item,ev:r.ev,moves:r.moves,src,score:r.score,solo:r.solo,win:r.win,fast:r.fast,sr:!!r.sr,spikes:!!r.spikes,metro:!!r.metro,types:r.types,stats:r.c?{...r.c.st}:null,
    hp:r.c&&r.moves.some(n=>/^Hidden Power/.test(n))?r.c.hpw:null,arr0:r.arr0,arrH:r.arrH,good,bad,goal:r.goal},extra||{});
}
// score a fixed set (catch candidates)
function evalFixed(d,iv,nature,ab,item,ev,moves,goal,O,W,mp){
  const c=combatant(d,PIPE_LV,iv,ev,nature,ab,item);
  if(idn(d.name)==='ditto'){const a0=dittoArr(c,O,{goal,w:W}).arr,aH=dittoArr(c,O,{goal,w:W,chipArr:hazardChip(O,true,false)}).arr;return fin(a0,aH,c,['Transform'],false,false)}
  const ks=moves.map(n=>MV.get(idn(n))).filter(Boolean).map(kindOf);const ents=myEntries(c,ks,O);
  const own=ks.some(k=>k.hz==='sr'),sp=ks.some(k=>k.hz==='spikes'),ts=ks.some(k=>k.hz==='tspikes');
  const run=(sr)=>evalSet(c,ents,O,null,W,{goal,arr:true,metroPlay:mp,chipArr:sr||sp?hazardChip(O,sr,sp):null,tspikes:ts}).arr;
  const aH=run(true),a0=own?aH:run(false);
  return fin(a0,aH,c,ks.map(k=>k.mv.name),own,sp);
  function fin(arr0,arrH,c,mvs,sr,spk){let solo=0,Wt=0,won=0,fast=0;O.forEach((o,j)=>{solo+=W[j]*arr0[j];Wt+=W[j];won+=W[j]*Math.max(0,Math.min(1,(arr0[j]-.42)/.23));if(c.Sp>o.Sp)fast+=W[j]});
    return{species:d.name,nature,ability:ab,item,ev,moves:mvs,score:solo/Wt,solo:solo/Wt,win:won/Wt,fast:fast/Wt,sr,spikes:spk,metro:mvs.includes('Metronome'),types:d.types,c,arr0,arrH,goal}}
}
const CATCH_MEM=new Map();
const parseRows=s=>(s||'').split(';').map(x=>x.trim()).filter(Boolean);
const rowMap=s=>new Map(parseRows(s).map(r=>[r.split('|')[0],r]));
// does a stored catch set use a move of a left-out type? (catch sets have IVs of 20: Hidden Power is Fighting)
function rowBad(row,av){if(!av)return false;return(row.split('|')[5]||'').split('/').some(n=>{const m=MV.get(idn(n));if(!m)return false;const k=kindOf(m);
  const t=k.v==='hp'?(k.hpType||'Fighting'):k.type;return av.has(t)||av.has('Fairy')&&FAIRY_NOW.has(m.name)})}
const hasMetro=row=>(row.split('|')[5]||'').split('/').includes('Metronome');
function catchRows(P){
  if(P.catchSets!=null)return parseRows(P.catchSets);
  const g=P.goal==='pve'?'pve':'pvp',nm=!P.metronome,AV=avoidOf(P),av=avoidSet(P);
  const B=typeof CATCH_PVP!=='undefined'?{pvp:CATCH_PVP,pve:CATCH_PVE,pvp_nm:typeof CATCH_PVP_NM!=='undefined'?CATCH_PVP_NM:'',pve_nm:typeof CATCH_PVE_NM!=='undefined'?CATCH_PVE_NM:''}:{};
  const ALT=typeof CATCH_ALT!=='undefined'?CATCH_ALT:{};
  const alt=AV.length?ALT[AV.join('.')]:null;
  const rows=new Map(),put=s=>{for(const r of parseRows(s))rows.set(r.split('|')[0],r)};
  // the alternative sets only list species whose set changes; without Metronome, its learners use their other set
  put(B[g]);if(alt)put(alt[g]);
  if(nm){put(B[g+'_nm']);if(alt)put(alt[g+'_nm'])}
  if(!av)return[...rows.values()];
  const others=Object.values(ALT).map(a=>({m:rowMap(a[g]),n:rowMap(a[g+'_nm'])}));
  return[...rows.values()].map(r=>{if(!rowBad(r,av))return r;const name=r.split('|')[0];
    for(const o of others)for(const x of nm?[o.n.get(name),o.m.get(name)]:[o.m.get(name)])if(x&&!rowBad(x,av)&&!(nm&&hasMetro(x)))return x;
    const f=r.split('|');return[name,'?',f[2],f[3],f[4],f[5],f[6]||0,f[1]].join('|')});
}
const CATCH_REDO=40;
async function catchPool(P,O,W,emit,tick,keep,got){
  let rows=catchRows(P);const out=[];let n=0,redo=0;got=got||(()=>null);
  // order: species you own (for better copies), the chosen region's, then the others, each by stored rating
  if(keep){const nm=r=>r.split('|')[0],solo=r=>+r.split('|')[6]||0;const inR=P.catchIn&&new Set(P.catchIn),pr=r=>keep.has(nm(r))?0:!inR||inR.has(nm(r))?1:2;rows=rows.slice().sort((a,b)=>pr(a)-pr(b)||solo(b)-solo(a))}
  const nRedo=Math.min(CATCH_REDO,rows.filter(r=>r.split('|')[1]==='?').length);
  for(const row of rows){let[name,nature,ab,item,evs,mv,,nat0]=row.split('|');const d=DX.get(idn(name));n++;if(!d)continue;
    // no stored set without the left-out move types: find the best one now (the best-rated species first)
    // past the limit, rate the stored set with the left-out moves simply removed
    if(nature==='?'&&redo>=CATCH_REDO){const av=avoidSet(P);nature=nat0;mv=mv.split('/').filter(x=>!rowBad('|||||'+x,av)).join('/')}
    if(nature==='?'){redo++;
      const key=['C',VER,P.goal,P.metroPlay,P.metronome?1:0,avoidOf(P).join('.'),d.name].join('|');let r=got(key);
      if(!r){if(emit){emit({phase:'catchopt',done:redo-1,total:nRedo,name:d.name});await tick()}
        r=slim(optimize({d,lv:PIPE_LV,iv:IV20,natLock:false,abLock:false,abList:d.ab0&&d.ab0.length?d.ab0:d.abilities,item:'None',known:new Set(),egg:false,metronome:!!P.metronome,avoid:avoidSet(P)},{goal:P.goal,O,w:W,metroPlay:P.metroPlay}),O,{base:rootOf(d).name});
        if(emit)emit({phase:'catchopt',done:redo,total:nRedo,key,val:r})}
      else r=Object.assign({},r,{base:r.base||rootOf(d).name});
      out.push(r);continue}
    if(!mv)continue;
    const key=[VER,P.goal,P.metroPlay,name,nature,ab,item,evs,mv].join('|');let r=CATCH_MEM.get(key);
    if(!r&&emit&&n%16===0){emit({phase:'catch',done:n,total:rows.length});await tick()}
    if(!r){const e=evs.split('.').map(Number);const ev=Object.fromEntries(ST.map((s,i)=>[s,e[i]||0]));
      r=slim(evalFixed(d,IV20,nature,ab,item,ev,mv.split('/'),P.goal,O,W,P.metroPlay),O,{base:rootOf(d).name});CATCH_MEM.set(key,r)}
    out.push(r)}
  return out;
}
// P: {goal, metroPlay, metronome, ditto, box:[...], cache:{key:result}, catchSets:'...'}
async function run(P,emit,tick){
  emit=emit||(()=>{});tick=tick||(()=>Promise.resolve());
  const t0=Date.now();
  const O=oppSet(PIPE_LV,P.goal),W=Float32Array.from(O,o=>o.w);
  const cache=P.cache||{},fresh={};
  const used=new Set();
  const got=k=>{used.add(k);let r=cache[k];if(r&&typeof r.arr0==='string'){r=unpack(r);cache[k]=r}return r};
  const jobs=[];
  for(const b of P.box||[]){const d=DX.get(idn(b.species));if(!d)continue;for(const to of evoOptions(d))jobs.push({b,d,to,key:optKey(b,to,P)})}
  const todo=jobs.filter(j=>!cache[j.key]).length;let done=0;
  emit({phase:'box',done,total:todo});
  const opts=[];
  for(const j of jobs){let r=got(j.key);
    if(!r){await tick();emit({phase:'box',done,total:todo,name:j.to.name,from:j.d.name});r=slim(optimize(specFor(j.b,j.d,j.to,P),{goal:P.goal,O,w:W,metroPlay:P.metroPlay}),O);fresh[j.key]=r;done++;emit({phase:'box',done,total:todo,key:j.key,val:r})}
    opts.push(Object.assign({},r,{key:j.key,group:j.b.id,from:j.d.name,evolve:j.to.name!==j.d.name,nfe:!j.to.fe}))}
  // members kept exactly as the user set them
  const fixed=(P.fixed||[]).map((f,i)=>{const d=DX.get(idn(f.species));if(!d)return null;
    const ev=Object.fromEntries(ST.map(s=>[s,+(f.ev&&f.ev[s])||0])),iv=Object.fromEntries(ST.map(s=>[s,f.iv&&f.iv[s]!=null?+f.iv[s]:31]));
    const r=slim(evalFixed(d,iv,f.nature||'Hardy',f.ability||d.abilities[0],f.item||'None',ev,(f.moves||[]).filter(Boolean),P.goal,O,W,P.metroPlay),O);
    return Object.assign(r,{key:'F|'+i,group:f.boxId||('fixed:'+i),fixed:true,slot:f.slot,from:d.name})}).filter(Boolean);
  // ----- team -----
  const locked=[...fixed.map(f=>f.group),...(P.box||[]).filter(b=>b.lock&&!fixed.some(f=>f.group===b.id)).map(b=>b.id)];
  if(P.ditto){const ds=opts.filter(o=>idn(o.species)==='ditto').sort((a,b)=>b.solo-a.solo);if(ds.length&&!ds.some(o=>locked.includes(o.group)))locked.push(ds[0].group)}
  const size=P.fill===false?Math.min(6,fixed.length):6;
  // a box Pokémon the user set by hand is only on the team as they set it
  const fixedGroups=new Set(fixed.map(f=>f.group));
  let team=size?pickTeam([...fixed,...opts.filter(o=>!fixedGroups.has(o.group))],locked.slice(0,6),W,O,size):[];
  const value0=teamValue(team,W,O);
  // ----- tune each member around its teammates; keep a change only if the whole team gets better -----
  const byKey=new Map(jobs.map(j=>[j.key,j]));
  // a teammate's exact set is part of the context, so the cache key holds a hash of every teammate's set
  const sig=x=>x.tuned?x.key+'~'+[x.nature,x.ability,x.item,ST.map(s=>x.ev[s]).join('.'),(x.moves||[]).join('/')].join('|'):x.key;
  // two passes: members tuned early get another look once later ones have changed (Stealth Rock, for one)
  for(let pass=0;pass<2;pass++){let changed=false;
    for(let i=0;i<team.length;i++){
      const m=team[i],job=byKey.get(m.key);if(!job)continue;
      const tkey='T|'+m.key+'|'+hashStr(team.filter((x,y)=>y!==i).map(sig).sort().join(','));let r=got(tkey)||fresh[tkey];
      if(!r){await tick();emit({phase:'team',done:i,total:team.length,name:m.species});
        const oth=othersOf(team,i,O);
        r=slim(optimize(specFor(job.b,job.d,job.to,P),{goal:P.goal,O,w:W,metroPlay:P.metroPlay,others:oth}),O);fresh[tkey]=r;emit({phase:'team',done:i+1,total:team.length,key:tkey,val:r})}
      const cand=Object.assign({},r,{key:m.key,group:m.group,from:m.from,evolve:m.evolve,nfe:m.nfe,tuned:true});
      const t2=team.slice();t2[i]=cand;
      if(teamValue(t2,W,O)>teamValue(team,W,O)+1e-5){team=t2;changed=true}
    }
    if(!changed)break}
  const value=teamValue(team,W,O);
  emit({phase:'teamdone',team,value});
  // ----- what to catch -----
  emit({phase:'catch',done:0,total:1});await tick();
  const owned=new Set(opts.map(o=>o.species));
  const pool=await catchPool(P,O,W,emit,tick,owned,got);
  const lockedSet=new Set(locked);
  const catchList=[];
  const ownList=[],inRegion=P.catchIn?new Set(P.catchIn):null;
  for(const c of pool){if(owned.has(c.species)){ownList.push(Object.assign({},c,{gain:0,owned:true}));continue}const g=swapGain(team,Object.assign({},c,{group:'catch:'+c.species}),W,O,lockedSet);catchList.push(Object.assign({},c,{gain:g.gain,replaces:g.slot>=0?team[g.slot].species:null,replacesGroup:g.slot>=0?team[g.slot].group:null}))}
  catchList.sort((a,b)=>b.gain-a.gain);
  // the best catches, tuned for the team they would join (its members are tuned for it too), then ranked again
  // (the best of the chosen region, when there is one)
  const CATCH_TUNE=12,tuneIdx=[];catchList.forEach((c,i)=>{if(tuneIdx.length<CATCH_TUNE&&c.gain>.001&&(!inRegion||inRegion.has(c.species)))tuneIdx.push(i)});
  const ctTotal=tuneIdx.length;
  for(let q=0;q<ctTotal;q++){const c=catchList[tuneIdx[q]],d=DX.get(idn(c.species));if(!d)continue;
    const slot=c.replacesGroup!=null?team.findIndex(x=>x.group===c.replacesGroup):-1;
    const mates=team.filter((x,y)=>y!==slot);
    const key='CT|'+[VER,P.goal,P.metroPlay,P.metronome?1:0,avoidOf(P).join('.'),d.name].join('|')+'|'+hashStr(mates.map(sig).sort().join(','));
    let r=got(key)||fresh[key];
    if(!r){emit({phase:'catchtune',done:q,total:ctTotal,name:d.name});await tick();
      const tmp=[...mates,c];
      r=slim(optimize({d,lv:PIPE_LV,iv:IV20,natLock:false,abLock:false,abList:d.ab0&&d.ab0.length?d.ab0:d.abilities,item:'None',known:new Set(),egg:false,metronome:!!P.metronome,avoid:avoidSet(P)},{goal:P.goal,O,w:W,metroPlay:P.metroPlay,others:othersOf(tmp,tmp.length-1,O)}),O,{base:c.base||rootOf(d).name});
      fresh[key]=r;emit({phase:'catchtune',done:q+1,total:ctTotal,key,val:r})}
    const t2=team.slice(),cand=Object.assign({},r,{group:'catch:'+d.name,key:'catch:'+d.name});if(slot>=0)t2[slot]=cand;else t2.push(cand);
    const g=teamValue(t2,W,O)-value;
    if(g>c.gain)catchList[tuneIdx[q]]=Object.assign({},c,r,{base:c.base||r.base,gain:g,replaces:c.replaces,replacesGroup:c.replacesGroup,tuned:true});
  }
  // most useful for the team first, then the best on their own
  const up=c=>c.gain>.001?c.gain:0;catchList.sort((a,b)=>up(b)-up(a)||b.solo-a.solo);ownList.sort((a,b)=>b.solo-a.solo);
  // a better copy of something you already have
  const better={};
  const bySpecies=new Map(pool.map(c=>[c.species,c]));
  for(const b of P.box||[]){const mine=opts.filter(o=>o.group===b.id).sort((x,y)=>y.solo-x.solo)[0];if(!mine)continue;const c=bySpecies.get(mine.species);if(c&&c.solo-mine.solo>=.04)better[b.id]={species:c.species,nature:c.nature,solo:c.solo,gain:c.solo-mine.solo,base:c.base}}
  // ranking of every option for the box tab
  emit({phase:'done',done:1,total:1});
  return{goal:P.goal,options:opts,team,value,value0,catchList:[...catchList,...ownList],better,fresh,used:[...used],ms:Date.now()-t0,opponents:O.length};
}
// optimize one Pokémon (the editor's button). P: {goal, metroPlay, metronome, member:{species,nature,ability,iv,item,moves,lockNat,lockAb,fromSpecies}, mates:[results]}
function optimizeOne(P){
  const O=oppSet(PIPE_LV,P.goal),W=Float32Array.from(O,o=>o.w);const m=P.member;const d=DX.get(idn(m.species));if(!d)return null;
  const from=DX.get(idn(m.fromSpecies||m.species))||d;
  const known=new Set((m.known||m.moves||[]).filter(Boolean).map(n=>{const x=MV.get(idn(n));return x?x.name:n}));
  const spec={d,lv:PIPE_LV,iv:Object.fromEntries(ST.map(s=>[s,m.iv&&m.iv[s]!=null?+m.iv[s]:31])),nature:m.nature||'Hardy',natLock:!!m.lockNat,ab:m.ability||d.abilities[0],abLock:!!m.lockAb,item:m.item||'None',known,egg:!!m.egg,metronome:!!P.metronome,avoid:avoidSet(P)};
  if(!spec.abLock)spec.abList=d.abilities;
  const mates=(P.mates||[]).map(x=>{if(!x)return null;if(x.arr0)return typeof x.arr0==='string'?unpack(x):x;const e=DX.get(idn(x.species));if(!e)return null;
    const ev=Object.fromEntries(ST.map(s=>[s,+(x.ev&&x.ev[s])||0])),iv=Object.fromEntries(ST.map(s=>[s,x.iv&&x.iv[s]!=null?+x.iv[s]:31]));
    return Object.assign(evalFixed(e,iv,x.nature||'Hardy',x.ability||e.abilities[0],x.item||'None',ev,(x.moves||[]).filter(Boolean),P.goal,O,W,P.metroPlay),{moves:(x.moves||[]).filter(Boolean)})}).filter(Boolean);
  const oth=mates.length?othersOf(mates,-1,O):null;
  return slim(optimize(spec,{goal:P.goal,O,w:W,metroPlay:P.metroPlay,others:oth}),O);
}
// localStorage form: arrays as base64 bytes (0..250)
function pack(r){const q=a=>{const u=new Uint8Array(a.length);for(let i=0;i<a.length;i++)u[i]=Math.round(Math.max(0,Math.min(1,a[i]))*250);let s='';for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s)};
  const o=Object.assign({},r);o.arr0=q(r.arr0);o.arrH=r.arrH===r.arr0?'=':q(r.arrH);return o}
function unpack(o){const dq=s=>{const b=atob(s),f=new Float32Array(b.length);for(let i=0;i<b.length;i++)f[i]=b.charCodeAt(i)/250;return f};
  const r=Object.assign({},o);r.arr0=dq(o.arr0);r.arrH=o.arrH==='='?r.arr0:dq(o.arrH);return r}
Object.assign(ENG,{avoidOf,rowBad,optimizeOne,pack,unpack,catchPool,catchRows,evalFixed,rootOf,optKey,specFor,PREVO});

return Object.assign(ENG,{DX,MV,sp,mvOf,idn,ST,NAT,natMult,stat,CH,IMMUNE,run});
})();
