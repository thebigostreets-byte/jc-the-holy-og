import assert from 'node:assert/strict';
import {installDeviceCityDownload} from '../device-city-ui.js';
const elements=new Map(['[data-status]','progress','[data-save]','[data-pause]'].map(key=>[key,{disabled:false,addEventListener(){}}]));
const section={style:{},dataset:{},querySelector:key=>elements.get(key)};
const status=elements.get('[data-status]'),pause=elements.get('[data-pause]'),save=elements.get('[data-save]');
const manifest={revision:'a'.repeat(64),assets:[{path:'data/city.bin',bytes:3,sha256:'b'.repeat(64)}]};
let releaseMetadata,startedMetadata,bodyReads=0,registrations=0;
const metadataStarted=new Promise(resolve=>{startedMetadata=resolve;});
const metadataWait=new Promise(resolve=>{releaseMetadata=resolve;});
const old=new Map();
function set(key,value){old.set(key,Object.getOwnPropertyDescriptor(globalThis,key));Object.defineProperty(globalThis,key,{configurable:true,value});}
try{
 set('document',{createElement:()=>section,getElementById:()=>null});
 set('window',{addEventListener(){},caches:{}});set('location',{href:'https://game.example/map.html'});
 set('navigator',{storage:{estimate:async()=>({quota:100,usage:0})},serviceWorker:{register:async()=>{registrations++;}}});
 set('crypto',{subtle:{}});set('fetch',async()=>new Response(JSON.stringify(manifest)));
 set('caches',{open:async()=>({match:async()=>{startedMetadata();await metadataWait;return {headers:new Headers({'x-jc-sha256':'b'.repeat(64),'x-jc-bytes':'3'}),arrayBuffer:async()=>{bodyReads++;throw Error('body read');}};}})});
 const download=installDeviceCityDownload({append(){}}),running=download.start();
 await metadataStarted;
 assert.equal(pause.disabled,false,'pause is available while saved files are being checked');assert.equal(save.disabled,true);
 download.pause();releaseMetadata();await assert.rejects(running,/abort|Paused/i);
 assert.match(status.textContent,/Paused/);assert.equal(registrations,0,'pausing preflight never starts a download');assert.equal(bodyReads,0);
 assert.equal(save.disabled,false);assert.equal(pause.disabled,true);
 console.log('PASS actual download UI: preflight pause, zero payload reads, no download after pause, and resume button recovery');
 let rejectedEstimates=0,entered,unblock;
 const enteredCache=new Promise(resolve=>{entered=resolve;}),blockedCache=new Promise(resolve=>{unblock=resolve;});
 navigator.storage.estimate=async()=>{rejectedEstimates++;throw Error('Storage estimate denied');};
 set('caches',{open:async()=>({match:async()=>{entered();await blockedCache;return null;}})});
 const estimateDenied=installDeviceCityDownload({append(){}});
 await new Promise(resolve=>setImmediate(resolve));
 assert.match(status.textContent,/Complete city:/,'size information survives an unavailable storage estimate');
 const retrying=estimateDenied.start();
 await Promise.race([enteredCache,new Promise((_,reject)=>setTimeout(()=>reject(Error('Estimate failure blocked download preflight')),200))]);
 estimateDenied.pause();unblock();await assert.rejects(retrying,/abort|Paused/i);
 assert(rejectedEstimates>=2);assert.equal(save.disabled,false);
 console.log('PASS unavailable storage estimate remains advisory during estimate display and actual download preflight');

}finally{for(const [key,descriptor] of old){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}}
