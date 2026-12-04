// Exercises the real download code against every build asset with a disk-backed
// Cache adapter. This verifies bytes and resume, not browser persistence or GPU.
import {readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {saveDeviceAssets} from '../device-city-cache.js';
const root=process.cwd(),manifest=JSON.parse(await readFile(path.join(root,'dist/client/device-assets.json'),'utf8'));
const directory=process.argv[2];
if(!directory||!path.isAbsolute(directory))throw Error('Provide an absolute temporary cache directory.');
await mkdir(directory,{recursive:true});
const key=url=>createHash('sha256').update(url).digest('hex');
let transfers=0;
const cache={
 async match(url){try{const stem=path.join(directory,key(url));return new Response(await readFile(stem+'.bin'),{headers:JSON.parse(await readFile(stem+'.json','utf8'))});}catch(e){if(e.code==='ENOENT')return undefined;throw e;}},
 async put(url,response){const stem=path.join(directory,key(url));await writeFile(stem+'.bin',Buffer.from(await response.arrayBuffer()));await writeFile(stem+'.json',JSON.stringify(Object.fromEntries(response.headers)));}
};
const options={cache,baseUrl:'https://city-package.invalid/map.html',yieldWork:async()=>{},concurrency:1,
 digest:async bytes=>createHash('sha256').update(Buffer.from(bytes)).digest('hex'),
 fetchAsset:async url=>{transfers++;return new Response(await readFile(path.join(root,'dist/client',new URL(url).pathname.slice(1))));}
};
const controller=new AbortController();
try{await saveDeviceAssets(manifest,{...options,signal:controller.signal,onProgress:p=>{if(p.completed===17)controller.abort(new DOMException('Paused','AbortError'));}});throw Error('Expected pause');}catch(e){if(e.name!=='AbortError')throw e;}
if(transfers!==17)throw Error('Pause did not preserve bounded progress');
const result=await saveDeviceAssets(manifest,options);
if(transfers!==manifest.assets.length)throw Error('Resume redownloaded valid files');
const before=transfers;
await saveDeviceAssets(manifest,{...options,fetchAsset:async()=>{throw Error('Offline: network prohibited');}});
if(transfers!==before)throw Error('Offline verification made network requests');
const url=new URL(manifest.assets[0].path,options.baseUrl).href;
await writeFile(path.join(directory,key(url))+'.bin','corrupt');
await saveDeviceAssets(manifest,options);
if(transfers!==before+1)throw Error('Corruption repair failed');
console.log(JSON.stringify({scope:'Node disk-cache adapter, real build bytes; browser/GPU not tested',...result,pauseResume:true,offlineByteVerification:true,corruptionRepaired:true}));
await rm(directory,{recursive:true,force:true});
