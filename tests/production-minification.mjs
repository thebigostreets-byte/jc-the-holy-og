import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import vm from 'node:vm';
const root=path.resolve('dist/client');
const manifest=JSON.parse(await readFile(path.join(root,'device-assets.json'),'utf8'));
for(const asset of manifest.assets){
 const data=await readFile(path.join(root,asset.path));
 assert.equal(data.length,asset.bytes,asset.path+' size');
 assert.equal(createHash('sha256').update(data).digest('hex'),asset.sha256,asset.path+' hash');
}
assert.equal(gunzipSync(await readFile(path.join(root,'map.html.gz'))).toString(),await readFile(path.join(root,'map.html'),'utf8'));
let modules=0,inline=0;
async function check(dir){for(const entry of await readdir(dir,{withFileTypes:true})){
 const file=path.join(dir,entry.name);
 if(entry.isDirectory())await check(file);
 else if(/\.(?:m?js)$/.test(file)){new vm.SourceTextModule(await readFile(file,'utf8'),{identifier:file});modules++;}
 else if(file.endsWith('.html')){
  const html=await readFile(file,'utf8');
  for(const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
   if(/\bsrc\s*=/.test(match[1])||/\btype\s*=\s*["']?(?:importmap|application\/)/i.test(match[1]))continue;
   if(/\btype\s*=\s*["']?module\b/i.test(match[1]))new vm.SourceTextModule(match[2]);else new vm.Script(match[2]);inline++;
  }
 }
}}
await check(root);await check(path.resolve('dist/server'));
console.log(`PASS ${manifest.assets.length} offline asset sizes/hashes, gzip parity, ${modules} JS files and ${inline} inline scripts.`);
