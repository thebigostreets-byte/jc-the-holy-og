import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import worker from '../worker/index.js';
import {packedPath,packedType} from '../worker/main-packed-config.mjs';

const origin='https://jc-the-holy-og.ill5299.chatgpt.site';
for(const path of ['/','/map','/map.html','/map.html.gz','/jc-map-game.js?v=combat2','/jc-npcs.js','/game-ui.css']){
  let seen;
  const env={ASSETS:{fetch:async request=>{
    seen=request;
    return new Response(packedType(new URL(origin+path).pathname)?gzipSync('release bytes'):'release bytes',{headers:{'cache-control':'public, max-age=31536000, immutable',etag:'"release"','content-type':'text/plain'}});
  }}};
  const request=new Request(origin+path),response=await worker.fetch(request,env);
  if(packedType(new URL(request.url).pathname)){
    assert.equal(seen.url,origin+packedPath(new URL(request.url).pathname),'packed asset routing reads its verified compressed object');
    assert.equal(seen.headers.get('accept-encoding'),'identity','packed bytes are decoded by the worker');
    assert.equal(new URL(seen.url).search,'','static asset query strings do not alter packed object identity');
  }else assert.equal(seen,request,'unpacked asset routing preserves original request and query');
  assert.equal(response.headers.get('cache-control'),'no-cache, must-revalidate');
  if(!packedType(new URL(request.url).pathname))assert.equal(response.headers.get('etag'),'"release"');
  assert.equal(await response.text(),'release bytes');
}
const unchanged=new Response(null,{status:304,headers:{etag:'"release"'}});
const response=await worker.fetch(new Request(origin+'/game-ui.css'),{ASSETS:{fetch:async()=>unchanged}});
assert.equal(response.status,304);assert.equal(await response.text(),'');
const originalFetch=globalThis.fetch;let tile;
try{
 globalThis.fetch=async request=>{assert.equal(request.url,'https://jc-holy-og-city-tiles.ill5299.chatgpt.site/tiles/C17_R33.glb.br');return new Response('tile bytes',{headers:{'content-type':'application/octet-stream'}});};
 tile=await worker.fetch(new Request(origin+'/api/city-tile?id=C17_R33'),{ASSETS:{fetch:async()=>{throw Error('City tile bytes must use the fixed shard route');}}});
}finally{globalThis.fetch=originalFetch;}
assert.equal(await tile.text(),'tile bytes','packed geometry preserves the original bytes');
assert.match(tile.headers.get('cache-control'),/immutable/,'packed geometry keeps its long-lived immutable cache policy');
const image=new Response('asset',{headers:{'cache-control':'public, max-age=3600'}});
assert.equal(await worker.fetch(new Request(origin+'/weapon-art/rod.webp'),{ASSETS:{fetch:async()=>image}}),image,'non-packed media response and cache headers remain intact');
const health=await worker.fetch(new Request(origin+'/api/healthz'),{});
assert.equal(health.headers.get('cache-control'),'no-store','API routes retain their own policy');
console.log('PASS executable assets revalidate, validators and 304 preserved, geometry caches and API routes unchanged');
