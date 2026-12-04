import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const template=readFileSync('scripts/device-sw-template.js','utf8');
let handler,cacheOpens=0,networkCalls=0,mode='online';
const cache={match:async key=>key.endsWith('jc-map-game.js')?new Response('saved game'):undefined};
const context=vm.createContext({URL,Request,Response,Headers,Blob,
 self:{location:{origin:'https://game.example'},addEventListener:(name,fn)=>{if(name==='fetch')handler=fn;}},
 caches:{open:async()=>{cacheOpens++;if(mode==='storage-denied')throw Error('storage denied');return cache;}},
 fetch:async()=>{networkCalls++;if(mode==='offline')throw Error('offline');return new Response(mode==='server-error'?'unavailable':'current game',{status:mode==='server-error'?503:200});}});
vm.runInContext("const REVISION='test';const ASSETS=new Set(['/jc-map-game.js','/assets/overview.jpg']);\n"+template,context);
async function route(path){let response;handler({request:new Request('https://game.example'+path),respondWith:p=>response=p});return await response;}
assert.equal(await (await route('/jc-map-game.js?v=next')).text(),'current game');
assert.equal(cacheOpens,0,'online code must not open storage, assemble chunks, or scan the saved city manifest');
mode='offline';assert.equal(await (await route('/jc-map-game.js')).text(),'saved game');
mode='server-error';assert.equal(await (await route('/jc-map-game.js')).text(),'saved game','temporary server failure uses working offline code');
const unavailable=await route('/device-assets.json');assert.equal(unavailable.status,503,'missing saved bytes preserve network error response');
mode='storage-denied';assert.equal(await (await route('/jc-map-game.js')).text(),'current game');
assert.equal(await (await route('/assets/overview.jpg')).text(),'current game','asset requests survive unavailable storage');
assert.equal(await route('/api/npc-chat'),undefined);
assert.equal(networkCalls,6);
console.log('PASS real service-worker template: online code uses zero storage reads; offline/503 fallback, denied storage and API isolation verified');
