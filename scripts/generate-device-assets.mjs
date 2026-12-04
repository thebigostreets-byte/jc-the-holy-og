import {readFile,writeFile,stat,readdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {LOSSLESS_IMAGE_ALIASES} from '../worker/lossless-images.mjs';
const sourceRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const listedSource=await readFile(path.join(sourceRoot,'scripts/public-assets.json'),'utf8');
const template=await readFile(path.join(sourceRoot,'scripts/device-sw-template.js'),'utf8');
if(process.argv[2])process.chdir(path.resolve(process.argv[2]));
const hash=data=>createHash('sha256').update(data).digest('hex');
const listed=JSON.parse(listedSource).filter(p=>!['device-assets.json','device-sw.js'].includes(p));
const expanded=new Set();
async function expand(path){if((await stat(path)).isDirectory()){for(const entry of await readdir(path))await expand(path+'/'+entry);}else expanded.add(path);}
for(const path of listed)await expand(path);
const paths=[...expanded].sort();
const assets=[];
for(const path of paths){const data=await readFile(path);assets.push({path,bytes:data.length,sha256:hash(data)});}
const revision=hash(JSON.stringify(assets)),manifest={version:1,revision,assets};
await writeFile('device-assets.json',JSON.stringify(manifest));

await writeFile('device-sw.js',`const REVISION=${JSON.stringify(revision)};\nconst ASSET_ALIASES=${JSON.stringify(LOSSLESS_IMAGE_ALIASES)};\nconst ASSETS=new Set(${JSON.stringify(paths.map(p=>'/'+p))});\n`+template);
console.log(`Complete device manifest: ${assets.length} assets, ${assets.reduce((n,a)=>n+a.bytes,0)} bytes, revision ${revision}`);
