import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm,symlink} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import {brotliCompressSync,gzipSync} from 'node:zlib';
import {createLocalCityAssetsMiddleware} from '../scripts/local-city-assets.mjs';

const fixture=await mkdtemp(path.join(os.tmpdir(),'jc-local-assets-'));
const source=path.join(fixture,'source'),client=path.join(source,'dist/client');
async function put(file,bytes){await mkdir(path.dirname(file),{recursive:true});await writeFile(file,bytes);}
let server;
try{
 await mkdir(client,{recursive:true});
 await put(path.join(source,'scripts/public-assets.json'),JSON.stringify(['declared.js','data/world-prepared-v1','character-art','tiles','missing.json','city-manifest.json']));
 await put(path.join(source,'declared.js'),'source version');await put(path.join(client,'declared.js'),'built version');
 await put(path.join(client,'__jc_packed/city-manifest.json.gzpack'),gzipSync('{"packed":true}'));await put(path.join(source,'city-manifest.json'),'{"source":true}');
 await put(path.join(source,'data/world-prepared-v1/C15_R14.bin.gz'),gzipSync('prepared world bytes'));
 await put(path.join(source,'character-art/jc-reference-front-v5.json'),'{"character":"JC"}');
 await put(path.join(source,'private.json'),'{"secret":true}');
 const glb=Buffer.alloc(20);glb.write('glTF');glb.writeUInt32LE(2,4);glb.writeUInt32LE(20,8);glb.writeUInt32LE(0,12);glb.write('JSON',16);
 const brotli=brotliCompressSync(glb);await put(path.join(source,'tiles/C15_R14.glb.br'),brotli);await put(path.join(client,'tiles/C00_R00.glb.br'),brotli);
 await put(path.join(client,'__jc_packed/tiles/C00_R01.glb.br.gzpack'),gzipSync(brotli));
 const middleware=createLocalCityAssetsMiddleware({sourceRoot:source,clientRoot:client});
 server=http.createServer((req,res)=>middleware(req,res,()=>{res.statusCode=209;res.end('Vite internal route');}));
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;
 const get=route=>fetch(base+route);
 assert.equal(await (await get('/declared.js')).text(),'built version','built file takes priority');
 assert.deepEqual(await (await get('/city-manifest.json')).json(),{packed:true},'packed output takes priority over source');
 const character=await get('/character-art/jc-reference-front-v5.json');assert.match(character.headers.get('content-type'),/application\/json/);assert.deepEqual(await character.json(),{character:'JC'});
 const prepared=await get('/data/world-prepared-v1/C15_R14.bin.gz');assert.equal(prepared.status,200);assert.equal(prepared.headers.get('content-type'),'application/gzip');assert.deepEqual(Buffer.from(await prepared.arrayBuffer()),gzipSync('prepared world bytes'));
 for(const route of ['/tiles/C15_R14.glb.br','/tiles/C00_R00.glb.br']){const response=await get(route);assert.equal(response.headers.get('content-encoding'),'br');assert.deepEqual(Buffer.from(await response.arrayBuffer()),glb,'fetch automatically decompresses valid GLB bytes');}
 const raw=await get('/tiles/C15_R14.glb.br?jc-device-raw=1');assert.equal(raw.headers.get('content-encoding'),null);assert.deepEqual(Buffer.from(await raw.arrayBuffer()),brotli,'device verification receives source compressed bytes');
 const packed=await get('/tiles/C00_R01.glb.br');assert.equal(packed.headers.get('content-encoding'),null);assert.deepEqual(Buffer.from(await packed.arrayBuffer()),brotli,'packed tile retains existing application decoder semantics');
 for(const route of ['/private.json','/missing.json','/data/world-prepared-v1/missing.bin.gz']){const response=await get(route);assert.equal(response.status,404);assert.match(response.headers.get('content-type'),/text\/plain/);assert.doesNotMatch(await response.text(),/<!doctype/i);}
 assert.equal((await get('/@vite/client')).status,209);assert.equal((await get('/node_modules/.vite/deps/chunk.js')).status,209);
 const head=await fetch(base+'/tiles/C15_R14.glb.br',{method:'HEAD'});assert.equal(head.status,200);assert.equal((await head.arrayBuffer()).byteLength,0);
 // Send raw paths so the HTTP client does not normalize traversal first.
 const rawStatus=route=>new Promise((resolve,reject)=>{const request=http.get(base+route,response=>{response.resume();resolve(response.statusCode);});request.on('error',reject);});
 assert.equal(await rawStatus('/tiles/%2e%2e%2fprivate.json'),403);assert.equal(await rawStatus('/tiles/%5c..%5cprivate.json'),403);
 const outside=path.join(fixture,'outside.json');await put(outside,'private');
 try{await symlink(outside,path.join(source,'character-art/escape.json'));assert.equal((await get('/character-art/escape.json')).status,404);}catch(error){if(!['EPERM','EACCES'].includes(error.code))throw error;}
 console.log('Verified local built/packed/source precedence, prepared and character fallbacks, GLB transport, asset 404s, path containment, and Vite routes.');
}finally{
 if(server)await new Promise(resolve=>server.close(resolve));
 if(path.dirname(path.resolve(fixture))!==path.resolve(os.tmpdir()))throw Error('Unexpected test fixture path');
 await rm(fixture,{recursive:true,force:true});
}
