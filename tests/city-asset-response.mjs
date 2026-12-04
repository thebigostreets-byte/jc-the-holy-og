import assert from 'node:assert/strict';
import {brotliCompressSync} from 'node:zlib';
import {readCityAssetBytes} from '../city-startup.js';

const tileUrl='http://127.0.0.1:5186/tiles/C15_R14-blender.glb.br';
const glb=Buffer.alloc(24);
glb.write('glTF',0);glb.writeUInt32LE(2,4);glb.writeUInt32LE(glb.length,8);
glb.writeUInt32LE(4,12);glb.writeUInt32LE(0x4e4f534a,16);glb.write('{}  ',20);
for(const [label,bytes,mime] of [
 ['decoded GLB',glb,'model/gltf-binary'],
 ['Brotli transport',brotliCompressSync(glb),'application/octet-stream'],
 ['JSON metadata',Buffer.from('{"tiles":["C15_R14"],"html":"<!doctype html>"}'),'application/json; charset=utf-8']
]){
 const actual=await readCityAssetBytes(new Response(bytes,{headers:{'content-type':mime}}),tileUrl);
 assert.ok(actual instanceof Uint8Array,`${label} returns bytes`);
 assert.deepEqual(Buffer.from(actual),bytes,`${label} remains byte-for-byte intact`);
}

async function rejectsHtml(body,headers,label){
 await assert.rejects(readCityAssetBytes(new Response(body,{headers}),tileUrl),error=>{
  assert.equal(error.code,'CITY_INVALID_ASSET',`${label} identifies invalid asset data`);
  assert.equal(error.permanent,true,`${label} does not retry a server fallback`);
  assert.ok(error.message.includes(tileUrl),`${label} names the failing URL`);
  return true;
 },label);
}
await rejectsHtml('Unavailable',{'content-type':'Text/HTML; charset=UTF-8'},'HTML MIME type');
await rejectsHtml('\uFEFF \t\r\n<!DoCtYpE hTmL><html><body>Vite fallback</body></html>',{'content-type':'application/octet-stream'},'HTML document disguised as binary');
await rejectsHtml(' \n<HtMl lang="en"><body>Fallback</body></HtMl>',{},'HTML root without doctype or MIME');
console.log('City asset responses preserve GLB/Brotli/JSON data and reject HTML fallbacks.');
