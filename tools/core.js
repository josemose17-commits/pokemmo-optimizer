// Node harness: loads data + engine.js the same way the page and the worker do.
const fs=require('fs'),path=require('path');
const dir=__dirname;
const src=fs.readFileSync(path.join(dir,process.env.DATA||'gen5.js'),'utf8')+'\n'+fs.readFileSync(fs.existsSync(path.join(dir,'engine.js'))?path.join(dir,'engine.js'):path.join(dir,'..','engine.js'),'utf8');
const E=new Function('console','btoa','atob',src+'\nreturn ENGINE;')(console,s=>Buffer.from(s,'binary').toString('base64'),s=>Buffer.from(s,'base64').toString('binary'));
module.exports=Object.assign({ENG:E},E);
