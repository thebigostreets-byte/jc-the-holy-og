import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const worker = (await import(pathToFileURL(resolve('dist/server/index.js')).href)).default;
const origin = 'https://jc-the-holy-og.ill5299.chatgpt.site';
const health = await worker.fetch(new Request(`${origin}/api/healthz`), {});
assert.equal((await health.json()).npcDialogue, 'integrated');
const game = await worker.fetch(new Request(`${origin}/map.html`), {ASSETS: {fetch: async request => new Response(new URL(request.url).pathname)}});
assert.equal(await game.text(), '/map.html');
const denied = await worker.fetch(new Request(`${origin}/api/npc-chat`, {method: 'POST',headers: {origin:'https://other.invalid','content-type':'application/json'},body:'{}'}), {});
assert.equal(denied.status, 403);
const originalFetch = globalThis.fetch;
let forwarded;
globalThis.fetch = async (url, options) => {
  forwarded = {url, options};
  return Response.json({choices:[{message:{content:'A real service response.'}}]});
};
try {
  const body = JSON.stringify({npc:{name:'Mara',faction:'civilian',recentEvent:'lightning'},message:'What happened after the lightning strike?'});
  const response = await worker.fetch(new Request(`${origin}/api/npc-chat`, {method:'POST',headers:{origin,'content-type':'application/json'},body}), {GROQ_API_KEY:'test-secret'});
  assert.equal(response.status, 200);
  assert.equal((await response.json()).reply, 'A real service response.');
  assert.equal(forwarded.url,'https://api.groq.com/openai/v1/chat/completions');
  assert.match(forwarded.options.body,/Mara/);
  assert.equal(forwarded.options.headers.authorization,'Bearer test-secret');
  assert.equal(forwarded.options.headers.origin,undefined);
  const personalKey='personal-test-key-not-real';
  const personal=await worker.fetch(new Request(`${origin}/api/npc-chat`,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({npc:{name:'Nia'},message:'Where is the airport?',apiKey:personalKey})}),{});
  const personalData=await personal.json();assert.equal(personal.status,200);assert.equal(forwarded.options.headers.authorization,`Bearer ${personalKey}`,'personal browser key authenticates when no Site key is set');assert.ok(!JSON.stringify(personalData).includes(personalKey),'personal key never returns to browser in the response');assert.ok(!forwarded.options.body.includes(personalKey),'personal key is not forwarded in the dialogue request body');
} finally {globalThis.fetch = originalFetch;}
console.log('Main game Worker passed asset routing, origin protection, and NPC forwarding checks.');

let tile;
try{
 globalThis.fetch=async request=>{assert.equal(request.url,'https://jc-holy-og-city-tiles.ill5299.chatgpt.site/tiles/C00_R00.glb.br');return new Response(new Uint8Array([1,2,3]));};
 tile=await worker.fetch(new Request(`${origin}/api/city-tile?id=C00_R00`),{ASSETS:{fetch:async()=>{throw Error('City tile bytes must use the fixed shard route');}}});
}finally{globalThis.fetch=originalFetch;}
assert.equal(tile.headers.get('content-encoding'),'br');
assert.equal(tile.headers.get('content-type'),'model/gltf-binary');
assert.deepEqual(new Uint8Array(await tile.arrayBuffer()),new Uint8Array([1,2,3]));

assert.equal((await worker.fetch(new Request(`${origin}/api/city-tile?id=../../secret`),{})).status,400);

let transcriptionRequest;
globalThis.fetch=async(url,options)=>{transcriptionRequest={url,options};return Response.json({text:'Take a left at the fountain.'});};
try{
  const audio=new FormData();audio.append('audio',new Blob([new Uint8Array([1,2,3,4])],{type:'audio/webm'}),'voice.webm');audio.append('apiKey','whisper-test-key');
  const result=await worker.fetch(new Request(`${origin}/api/npc-transcribe`,{method:'POST',headers:{origin},body:audio}),{});
  assert.equal(result.status,200);assert.equal((await result.json()).text,'Take a left at the fountain.');
  assert.equal(transcriptionRequest.url,'https://api.groq.com/openai/v1/audio/transcriptions');assert.equal(transcriptionRequest.options.headers.authorization,'Bearer whisper-test-key');
  assert.equal(transcriptionRequest.options.body.get('model'),'whisper-large-v3');assert.equal(transcriptionRequest.options.body.get('file').name,'voice.webm');
  const rejected=await worker.fetch(new Request(`${origin}/api/npc-transcribe`,{method:'POST',headers:{origin:'https://elsewhere.invalid','content-type':'multipart/form-data; boundary=bad'},body:'--bad--'}),{});assert.equal(rejected.status,403);
}finally{globalThis.fetch=originalFetch;}
console.log('Groq Whisper Worker passed multipart audio forwarding and same-origin protection.');
