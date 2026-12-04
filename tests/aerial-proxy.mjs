import assert from 'node:assert/strict';
import worker from '../worker/index.js';

const originalFetch=globalThis.fetch;let calledUrl=null,calledOptions=null;
try{
  globalThis.fetch=async(url,options)=>{calledUrl=new URL(url);calledOptions=options;return new Response(new Uint8Array([255,216,255,217]),{status:200,headers:{'content-type':'image/jpeg'}});};
  const invalid=await worker.fetch(new Request('https://jc.example/api/aerial-tile?tile=C99_R99'),{});
  assert.equal(invalid.status,400);assert.equal(calledUrl,null,'out-of-area IDs never contact the imagery service');
  const method=await worker.fetch(new Request('https://jc.example/api/aerial-tile?tile=C15_R14',{method:'POST'}),{});
  assert.equal(method.status,405);assert.equal(calledUrl,null,'only read-only GET requests are accepted');
  const response=await worker.fetch(new Request('https://jc.example/api/aerial-tile?tile=C15_R14'),{});
  assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),'image/jpeg');assert.equal(response.headers.get('x-jc-aerial-source'),'USDA-NAIP');
  assert.equal(calledUrl.pathname.endsWith('/ImageServer/exportImage'),true);assert.deepEqual(calledUrl.searchParams.get('bbox').split(',').map(Number),[663949.782,3997561.814,664949.782,3998561.814]);
  assert.equal(calledOptions.cf.cacheTtl,2592000);assert.equal((await response.arrayBuffer()).byteLength,4);
}finally{globalThis.fetch=originalFetch;}
console.log('PASS: the aerial proxy rejects invalid tiles and forwards bounded, cacheable NAIP imagery.');
