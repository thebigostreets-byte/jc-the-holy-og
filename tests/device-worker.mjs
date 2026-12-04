import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import {validateDeviceManifest} from '../device-city-cache.js';
import {packedPath,packedType} from '../worker/main-packed-config.mjs';
import {PREPARED_SHARD_FILES} from '../worker/prepared-shard-config.mjs';
const directory=path.resolve(process.argv[2]||'dist/client');
const readPacked=async name=>gunzipSync(await readFile(path.join(directory,packedPath('/'+name).slice(1))));
const manifest=validateDeviceManifest(JSON.parse(await readPacked('device-assets.json')));
const shardPlan=new Map(JSON.parse(await readFile('scripts/prepared-shard-plan.json','utf8')).assets.map(asset=>[asset.path,asset]));
for(const a of manifest.assets){
 let data;
 try{data=await readFile(path.join(directory,a.path));}catch(error){
  if(error.code!=='ENOENT')throw error;
  if(/^tiles\/C\d{2}_R\d{2}(?:-blender)?\.glb\.br$/.test(a.path)){
   // Production forwards these same URLs to the immutable city tile shard.
   // Their source bytes still must match the device manifest exactly.
   data=await readFile(a.path);
  }else if(packedType('/'+a.path)){data=await readPacked(a.path);}else{
   const shard=shardPlan.get(a.path);
   assert(shard,`missing deployed asset has neither packed bytes nor a prepared shard: ${a.path}`);
   assert(PREPARED_SHARD_FILES.has(path.basename(a.path)),`missing shard route: ${a.path}`);
   assert.equal(shard.bytes,a.bytes,a.path);assert.equal(shard.sha256,a.sha256,a.path);
   data=await readFile(a.path);
  }
 }
 assert.equal(data.length,a.bytes,a.path);assert.equal(createHash('sha256').update(data).digest('hex'),a.sha256,a.path);
}
assert.equal(manifest.assets.filter(a=>/^tiles\/C\d{2}_R\d{2}\.glb\.br$/.test(a.path)).length,1225,'every detailed section is included');
for(const path of ['map.html','jc-map-game.js','assets/overview.jpg','facades/city-photo-elevations-v1.webp'])assert(manifest.assets.some(a=>a.path===path));
let handler,calls=0;const values=new Map([['https://game.example/map.html',new Response('saved map')],['https://game.example/jc-map-game.js',new Response('saved game')]]);
const context=vm.createContext({URL,self:{location:{origin:'https://game.example'},skipWaiting:async()=>{},clients:{claim:async()=>{}},addEventListener:(name,f)=>{if(name==='fetch')handler=f;}},caches:{open:async name=>{assert(name.includes(manifest.revision));return {match:async key=>values.get(key)?.clone()};}},fetch:async request=>{calls++;return new Response('network');}});
vm.runInContext((await readPacked('device-sw.js')).toString('utf8'),context);
async function route(path,options={}){let response;handler({request:new Request('https://game.example'+path,options),respondWith:p=>response=p});return response&&await (await response).text();}
assert.equal(await route('/map.html?play=1'),'network');assert.equal(await route('/map?play=1'),'network');assert.equal(await route('/jc-map-game.js?v=test'),'network');
assert.equal(await route('/map.html',{cache:'no-store'}),undefined,'verification downloads bypass saved bytes');
assert.equal(await route('/api/npc-chat'),undefined,'live APIs stay outside the device cache');
assert.equal(await route('/not-a-build-file.js'),undefined);assert.equal(await route('/map.html',{method:'POST'}),undefined);
assert.equal(calls,3,'application code checks the current release before using offline bytes');
console.log(`PASS device manifest and worker: ${manifest.assets.length} hashed assets (shard bytes verified locally), all 1225 detailed tiles, offline routing, query handling and API isolation.`);
// Exercise both offline storage formats through the real generated worker.
const offlineValues=new Map(),hash='c'.repeat(64);let offlineFetch;
const offlineContext=vm.createContext({URL,Request,Response,Headers,Blob,
 self:{location:{origin:'https://game.example'},navigator:{storage:{getDirectory:async()=>({getDirectoryHandle:async()=>({getFileHandle:async name=>{assert.equal(name,hash);return {getFile:async()=>new Blob(['offline JS'])};}})})}},skipWaiting:async()=>{},clients:{claim:async()=>{}},addEventListener:(name,fn)=>{if(name==='fetch')offlineFetch=fn;}},
 caches:{open:async()=>({match:async key=>offlineValues.get(key)?.clone()})},fetch:async()=>{throw Error('offline');}});
vm.runInContext((await readPacked('device-sw.js')).toString('utf8'),offlineContext);
async function offlineRoute(path){let response;offlineFetch({request:new Request('https://game.example'+path),respondWith:value=>response=value});return await response;}
offlineValues.set('https://game.example/assets/overview.jpg',new Response(null,{headers:{'x-jc-parts':'2','x-jc-sha256':hash,'content-type':'image/jpeg'}}));
for(let i=0;i<2;i++)offlineValues.set(`https://game.example/assets/overview.jpg?jc-city-part=${hash}.${i}`,new Response(i?'cd':'ab'));
const reconstructed=await offlineRoute('/assets/overview.jpg');assert.equal(await reconstructed.text(),'abcd');assert.equal(reconstructed.headers.get('content-type'),'image/jpeg');
offlineValues.set('https://game.example/device-assets.json',new Response(JSON.stringify({assets:[{path:'jc-map-game.js',sha256:hash,bytes:10}]})));
const diskResponse=await offlineRoute('/jc-map-game.js');assert.equal(await diskResponse.text(),'offline JS');assert.equal(diskResponse.headers.get('content-type'),'text/javascript');
console.log('PASS generated offline worker reconstructs segmented Cache assets and serves browser-file JavaScript offline');
