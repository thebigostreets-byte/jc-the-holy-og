import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const listed=JSON.parse(await readFile('scripts/public-assets.json','utf8'));
assert.ok(!listed.includes('google-city-view.js'));
for(const p of listed.filter(p=>/\.(html|js)$/.test(p)&&p!=='device-sw.js')){
 const s=await readFile(p,'utf8');
 assert.doesNotMatch(s,/maps\.googleapis\.com|tile\.googleapis\.com|google-city-view|google\.maps\.importLibrary/,`${p} must not load a Google map API`);
}
const template=await readFile('scripts/device-sw-template.js','utf8');
const stored=new Map([
 ['https://game.example/index.html',new Response('entry')],
 ['https://game.example/map.html',new Response('city')],
 ['https://game.example/device-assets.json',new Response('{"assets":[]}')],
 ['https://game.example/music/test.mp3',new Response('0123456789',{headers:{'content-type':'audio/mpeg'}})],
 ['https://game.example/tiles/C15_R14.glb.br',new Response(new Uint8Array([1,2,3]))]
]);
let handler,network=0;
vm.runInNewContext(`const REVISION='test';const ASSETS=new Set(${JSON.stringify(['/index.html','/map.html','/music/test.mp3','/tiles/C15_R14.glb.br'])});\n`+template,{
 self:{location:{origin:'https://game.example'},skipWaiting:async()=>{},clients:{claim:async()=>{}},addEventListener:(type,fn)=>{if(type==='fetch')handler=fn;}},
 URL,Response,Headers,caches:{open:async()=>({match:async key=>stored.get(key)?.clone()})},
 fetch:async()=>{network++;throw Error('Offline');}
});
async function request(path,headers){let response;handler({request:new Request('https://game.example'+path,{headers}),respondWith:p=>{response=p;}});return response;}
assert.equal(await (await request('/')).text(),'entry');
assert.equal(await (await request('/map?play=1')).text(),'city');
assert.equal(await (await request('/map/')).text(),'city');
assert.equal(await (await request('/device-assets.json')).text(),'{"assets":[]}');
assert.equal(await (await request('/music/test.mp3')).text(),'0123456789');
let r=await request('/api/music/test.mp3',{range:'bytes=2-5'});assert.equal(r.status,206);assert.equal(await r.text(),'2345');assert.equal(r.headers.get('content-range'),'bytes 2-5/10');
r=await request('/api/music/test.mp3',{range:'bytes=-3'});assert.equal(await r.text(),'789');
r=await request('/api/music/test.mp3',{range:'bytes=100-'});assert.equal(r.status,416);
assert.deepEqual([...new Uint8Array(await (await request('/tiles/C15_R14.glb.br?v=1')).arrayBuffer())],[1,2,3]);
assert.equal(await request('/api/npc-chat'),undefined,'live APIs remain outside the cache');
assert.equal(network,4,'navigation and manifest check the current release; saved assets and music remain offline');
const ui=await readFile('device-city-ui.js','utf8');assert.match(ui,/Download Entire City/);assert.match(ui,/nativeCache\.put\(new URL\('\.\/device-assets\.json'/);
assert.doesNotMatch(ui,/else start\(false\)/,'complete city download must be initiated by the player');
console.log('PASS no Google loaders in runtime assets; offline SW navigation/query aliases, manifest, tile bytes, audio aliases and seeking. This is a Node service-worker contract test, not browser rendering evidence.');
