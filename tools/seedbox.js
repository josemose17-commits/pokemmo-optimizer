// parse the page's SEED list into box entries (same parser as box.js)
const fs=require('fs'),path=require('path');
module.exports=function(E){
  const src=fs.readFileSync(path.join(__dirname,'box.js'),'utf8');
  const seed=src.match(/const SEED=`([\s\S]*?)`/)[1];
  const parse=src.slice(src.indexOf('const six='),src.indexOf('const lineOf='));
  const head=src.slice(src.indexOf('const EXTRA_AB'),src.indexOf('function finalsOf'));
  const zero='const zero=()=>({hp:0,atk:0,def:0,spa:0,spd:0,spe:0});';
  const f=new Function('DX','sp','mvOf','ST','NAT','idn',zero+head+parse+'return parseLine;');
  const parseLine=f(E.DX,E.sp,E.mvOf,E.ST,E.NAT,E.idn);
  let n=0;return seed.split('\n').map(parseLine).filter(Boolean).map(b=>(b.id='s'+(n++),b));
};
