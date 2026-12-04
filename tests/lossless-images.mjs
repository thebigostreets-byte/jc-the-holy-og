import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {LOSSLESS_IMAGE_ALIASES,serveLosslessImage} from '../worker/lossless-images.mjs';
const listed=new Set(JSON.parse(readFileSync('scripts/public-assets.json','utf8')));
for(const [original,optimized]of Object.entries(LOSSLESS_IMAGE_ALIASES)){
 assert(listed.has(optimized.slice(1)));assert(!listed.has(original.slice(1)));
 const bytes=readFileSync(optimized.slice(1));assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');
 for(const method of ['GET','HEAD']){
  let received;const response=await serveLosslessImage(new Request('https://jc.test'+original+'?v=1',{method}),{ASSETS:{fetch:async request=>{received=request;return new Response(method==='HEAD'?null:bytes,{headers:{'content-type':'image/webp'}});}}});
  assert.equal(new URL(received.url).pathname,optimized);assert.equal(received.method,method);assert.equal(new URL(received.url).search,'?v=1');assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),'image/webp');
 }
 assert.equal((await serveLosslessImage(new Request('https://jc.test'+original,{method:'POST'}),{})).status,405);
}
assert.equal(serveLosslessImage(new Request('https://jc.test/api/healthz'),{}),null);
let listener,matched;
const context={URL,Request,Response,Headers,REVISION:'test',ASSET_ALIASES:LOSSLESS_IMAGE_ALIASES,ASSETS:new Set(Object.values(LOSSLESS_IMAGE_ALIASES)),self:{location:{origin:'https://jc.test'},addEventListener:(name,fn)=>{if(name==='fetch')listener=fn;}},caches:{open:async()=>({match:async url=>{matched=url;return new Response('offline image',{headers:{'content-type':'image/webp'}});}})},fetch:async()=>{throw Error('Offline');}};
vm.runInNewContext(readFileSync('scripts/device-sw-template.js','utf8'),context);
for(const [original,optimized]of Object.entries(LOSSLESS_IMAGE_ALIASES)){let result;listener({request:new Request('https://jc.test'+original),respondWith:p=>{result=p;}});assert.equal(await (await result).text(),'offline image');assert.equal(new URL(matched).pathname,optimized);}
console.log('Verified 11 lossless image assets, legacy GET/HEAD routing, and offline compatibility.');
