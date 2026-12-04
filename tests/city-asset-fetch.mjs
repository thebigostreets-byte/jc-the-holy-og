import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {readCityAssetBytes,readOptionalCache} from '../city-startup.js';

// Exercise the actual browser transport, including its cache reads and writes.
const engine=readFileSync(new URL('../map-engine-mobile.js',import.meta.url),'utf8');
const start=engine.indexOf('async function fetchBytes('),end=engine.indexOf('const aerialCacheName=',start);
assert.ok(start>=0&&end>start);
const source=engine.slice(start,end);
const root='http://127.0.0.1:5186';
const tile=root+'/tiles/C16_R14.glb.br';
const blender=root+'/tiles/C15_R14-blender.glb.br';
const glb=Uint8Array.from([103,108,84,70,2,0,0,0,12,0,0,0]);
const html=()=>new Response('<!doctype html><html>Vite fallback</html>',{headers:{'content-type':'text/html'}});
const binary=()=>new Response(glb,{headers:{'content-type':'model/gltf-binary'}});

function runtime(response=binary,{revision=null}={}){
 const stores=new Map(),network=[];
 const key=value=>typeof value==='string'?value:value.url;
 function store(name){
  if(!stores.has(name)){
   const entries=new Map(),deleted=[];
   stores.set(name,{entries,deleted,puts:0,match:async request=>entries.get(key(request))?.clone(),delete:async request=>{deleted.push(key(request));return entries.delete(key(request));},put:async function(request,value){this.puts++;entries.set(key(request),value.clone());}});
  }
  return stores.get(name);
 }
 const caches={open:async name=>store(name)},world=store('world');
 const context=vm.createContext({URL,Request,Response,Uint8Array,AbortController,setTimeout,clearTimeout,console,location:new URL(root+'/map.html?play=1'),window:{caches,JC_DEVICE_CITY_CACHE:revision?{revision}:null},caches,worldTileCache:async()=>world,readCityAssetBytes,readOptionalCache,fetch:async url=>{network.push(new URL(url,root).href);return response();}});
 vm.runInContext(source,context);
 return {load:context.fetchBytes,world,store,network};
}

const stale=runtime();stale.world.entries.set(tile,html());
assert.deepEqual(Buffer.from(await stale.load(tile)),Buffer.from(glb));
assert.deepEqual(stale.world.deleted,[tile],'bad cached HTML is evicted before network recovery');
assert.deepEqual(stale.network,[tile]);assert.equal(stale.world.puts,1);
await stale.load(tile);assert.equal(stale.network.length,1,'the replacement cache contains reusable binary data');

const rejected=runtime(html);
await assert.rejects(rejected.load(tile),error=>error.code==='CITY_INVALID_ASSET'&&error.message.includes(tile));
assert.equal(rejected.world.puts,0,'HTML is never added to the world tile cache');
assert.equal(rejected.network.length,1,'permanent HTML fallback errors are not retried');

const device=runtime(binary,{revision:'fixture'}),deviceStore=device.store('jc-device-city-fixture');
deviceStore.entries.set(blender,html());
assert.deepEqual(Buffer.from(await device.load(root+'/tiles/C15_R14.glb.br')),Buffer.from(glb));
assert.deepEqual(deviceStore.deleted,[blender],'bad saved-device data is removed');
assert.deepEqual(device.network,[blender],'Strip source selection happens before cache validation');
assert.ok(device.world.entries.has(blender),'the selected Blender tile participates in normal caching');
await device.load(root+'/tiles/C15_R14.glb.br');assert.equal(device.network.length,1);

const disguised=runtime();disguised.world.entries.set(tile,new Response('\uFEFF <HTML>wrong document</HTML>',{headers:{'content-type':'application/octet-stream'}}));
await disguised.load(tile);assert.deepEqual(disguised.world.deleted,[tile],'binary MIME cannot hide cached HTML');
console.log('PASS city asset transport: invalid caches recover, HTML is never cached, and Strip Blender tiles reuse valid cache data.');
