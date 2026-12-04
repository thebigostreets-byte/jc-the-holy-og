import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {packedType,packedPath} from '../worker/main-packed-config.mjs';
import {servePackedMain} from '../worker/main-packed-worker.mjs';
for(const file of ['/data/district-details/C09_R14.json','/data/district-details/manifest.json','/data/parcel-yards/C25_R05.json','/data/parcel-yards/manifest.json','/data/district-boundaries.json','/data/district-destinations.json']){
 const raw=readFileSync('.'+file),stored=gzipSync(raw,{level:9,mtime:0});
 for(const method of ['GET','HEAD']){
  let requested;const response=await servePackedMain(new Request('https://jc.test'+file,{method}),{ASSETS:{fetch:async r=>{requested=r;return new Response(stored,{headers:{'content-type':'application/octet-stream'}});}}});
  assert.equal(new URL(requested.url).pathname,packedPath(file));assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),'application/json; charset=utf-8');
  assert((method==='HEAD'?Buffer.alloc(0):raw).equals(Buffer.from(await response.arrayBuffer())),'original public JSON bytes must be preserved');
 }
 assert.equal((await servePackedMain(new Request('https://jc.test'+file,{method:'POST'}),{})).status,405);
}
for(const path of ['/data/district-details/secrets.json','/data/parcel-yards/notes.txt','/api/npc-chat'])assert.equal(packedType(path),null);
console.log('Verified packed geography GET/HEAD routes, exact original JSON bytes and bounded file patterns.');
