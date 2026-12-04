import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const directory=path.resolve(process.argv[2]||'dist/client');
const entries=['jc-map-game.js','map-engine-mobile.js','building-textures.js','play-lite.js','release-menu.js'];
let total=0;
for(const entry of entries){
 const cache=new Map();
 function moduleAt(filename){
  if(cache.has(filename))return cache.get(filename);
  let source;try{source=fs.readFileSync(filename,'utf8');}catch{throw Error(`Missing published module: ${path.relative(directory,filename)} (entry: ${entry})`);}
  const module=new vm.SourceTextModule(source,{identifier:filename});cache.set(filename,module);return module;
 }
 const root=moduleAt(path.join(directory,entry));
 await root.link((specifier,parent)=>{
  if(!specifier.startsWith('.')&&!specifier.startsWith('/'))throw Error(`Unsupported browser import ${specifier} in ${parent.identifier}`);
  const clean=specifier.split(/[?#]/)[0];
  const filename=clean.startsWith('/')?path.join(directory,clean):path.resolve(path.dirname(parent.identifier),clean);
  if(!filename.startsWith(directory+path.sep))throw Error('Import escapes public build: '+specifier);
  return moduleAt(filename);
 });
 total+=cache.size;
 console.log(`PASS published module graph: ${entry} (${cache.size} modules)`);
}
console.log(`Validated ${entries.length} browser entry points, ${total} dependency links; no missing modules or exports.`);
