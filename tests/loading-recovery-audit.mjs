import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const moduleSource=fs.readFileSync('city-tile-decoder.js','utf8')
 .replaceAll('export ','')
 .replace("import('./vendor/brotli/brotli_dec_wasm.js')",'loadDecoder()')
 .replace("new URL('./city-tile-decode-worker.js',import.meta.url)","'city-worker.js'");
const glb=new Uint8Array([103,108,84,70,2,0,0,0,12,0,0,0]);
let loads=0;
const local=vm.createContext({Uint8Array,loadDecoder:async()=>{
 if(++loads===1)throw Error('transient WASM response failure');
 return {default:async()=>{},decompress:()=>glb};
}});
vm.runInContext(moduleSource,local);
await assert.rejects(local.decodeCityTileLocally(new Uint8Array([1])),/transient WASM/);
assert.deepEqual(await local.decodeCityTileLocally(new Uint8Array([1])),glb);
assert.equal(loads,2,'a rejected decoder initialization can retry');

let terminated=0,slowTimeouts=0,fallbackLoads=0;
class UnreadableWorker{
 postMessage(){queueMicrotask(()=>this.onmessageerror({}));}
 terminate(){terminated++;}
}
const worker=vm.createContext({Uint8Array,Worker:UnreadableWorker,queueMicrotask,
 setTimeout:(fn,ms)=>{if(ms===30000)slowTimeouts++;return setTimeout(fn,ms);},clearTimeout,
 loadDecoder:async()=>{fallbackLoads++;return {default:async()=>{},decompress:()=>glb};}
});
vm.runInContext(moduleSource,worker);
const result=await Promise.race([worker.decodeCityTile(new Uint8Array([1])),new Promise((_,reject)=>setTimeout(()=>reject(Error('messageerror did not recover promptly')),200))]);
assert.deepEqual(result,glb);assert.equal(terminated,1);assert.equal(fallbackLoads,1);assert.equal(slowTimeouts,1);
console.log('PASS local decoder retry after failed initialization and immediate worker message-error fallback');

let fetchHandler;
const audio=new Blob([new Uint8Array(8*1024*1024).fill(42)],{type:'audio/mpeg'});
const sw=vm.createContext({URL,Response,Headers,Blob,
 self:{location:{origin:'https://game.test'},addEventListener:(name,handler)=>{if(name==='fetch')fetchHandler=handler;}},
 caches:{open:async()=>({match:async()=>{
  const response=new Response(audio,{headers:{'content-type':'audio/mpeg'}});
  response.arrayBuffer=async()=>{throw Error('Full audio copy into JS memory');};
  return response;
 }})},
 fetch:async()=>{throw Error('offline');}
});
vm.runInContext("const REVISION='test',ASSETS=new Set(['/music/test.mp3']);\n"+fs.readFileSync('scripts/device-sw-template.js','utf8'),sw);
async function rangeResponse(range){
 let response;
 fetchHandler({request:new Request('https://game.test/music/test.mp3',{headers:{range}}),respondWith:task=>{response=task;}});
 return response;
}
const partial=await rangeResponse('bytes=3-6');
assert.equal(partial.status,206);assert.equal(partial.headers.get('content-range'),'bytes 3-6/8388608');
assert.deepEqual(new Uint8Array(await partial.arrayBuffer()),new Uint8Array([42,42,42,42]));
assert.equal((await rangeResponse('bytes=-')).status,200,'malformed byte range is ignored');
assert.equal((await rangeResponse('bytes=-0')).status,416,'empty suffix remains unsatisfiable');
console.log('PASS offline music seek serves Blob slices without copying complete audio into JS memory');
