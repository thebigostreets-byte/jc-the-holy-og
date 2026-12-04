import assert from 'node:assert/strict';
import {Worker as NodeWorker} from 'node:worker_threads';
import {readFile} from 'node:fs/promises';
import {brotliDecompressSync} from 'node:zlib';
import {decodeCityTile} from '../city-tile-decoder.js';
const instances=[];
class BrowserWorker {
 constructor(url){
  const wasm=new URL('../vendor/brotli/brotli_dec_wasm.js',import.meta.url).href;
  const binary=new URL('../vendor/brotli/brotli_dec_wasm_bg.wasm',import.meta.url).href;
  this.thread=new NodeWorker(`const {parentPort}=require('node:worker_threads');(async()=>{const {readFile}=await import('node:fs/promises');const {default:init}=await import(${JSON.stringify(wasm)});await init({module_or_path:await readFile(new URL(${JSON.stringify(binary)}))});globalThis.self={postMessage:(data,transfer)=>parentPort.postMessage(data,transfer)};await import(${JSON.stringify(url.href)});parentPort.on('message',data=>self.onmessage({data}));})();`,{eval:true});
  this.thread.on('message',data=>this.onmessage?.({data}));this.thread.on('error',error=>this.onerror?.(error));instances.push(this);
 }
 postMessage(data,transfer){this.thread.postMessage(data,transfer);}
 terminate(){this.thread.terminate();}
}
globalThis.Worker=BrowserWorker;
const source=new Uint8Array(await readFile(new URL('../tiles/C15_R14.glb.br',import.meta.url)));
const expected=brotliDecompressSync(source);
const [first,second]=await Promise.all([decodeCityTile(source),decodeCityTile(source)]);
assert.deepEqual(first,new Uint8Array(expected));assert.deepEqual(second,first);
assert.equal(instances.length,1,'concurrent buffers reuse one decoder worker');
assert.ok(source.byteLength>0,'transfer must preserve caller buffers');
instances.forEach(worker=>worker.terminate());
console.log('PASS: real worker decodes concurrent city buffers byte-for-byte, reuses WASM and preserves source bytes');
process.exit(0);
