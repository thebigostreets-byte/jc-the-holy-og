import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {saveDeviceAssets,createDeviceAssetStore} from '../device-city-cache.js';
import {requestNpcTranscription} from '../npc-dialogue.js';
import {createNpcMemoryStore} from '../npc-memory.js';
const settle=async()=>{for(let i=0;i<12;i++)await Promise.resolve();};
const defer=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
class Element{
 constructor(){this.handlers=new Map();this.dataset={};this.value='';this.textContent='';this.isConnected=true;this.style={setProperty(){}};const values=new Set();this.classList={add:s=>values.add(s),remove:s=>values.delete(s),contains:s=>values.has(s)};}
 setAttribute(k,v){this[k]=v;}addEventListener(k,v){this.handlers.set(k,v);}append(){}before(){}after(){}replaceChildren(){}focus(){}querySelectorAll(){return [];}closest(){return null;}
}
const conversationSource=readFileSync('npc-conversation.js','utf8').replace(/^import .*;\n/gm,'').replace('export function createNpcConversation','function createNpcConversation');
function conversationFixture({permission,transcription,voices}={}){
 const input=new Element(),mic=new Element(),send=new Element(),tts=new Element(),close=new Element(),form=new Element(),panel=new Element(),log=new Element();
 const fields=new Map([['input',input],['[type=submit]',send],['[data-voice]',mic],['[data-tts]',tts]]);form.querySelector=s=>fields.get(s);
 const parts=new Map([['form',form],['img',new Element()],['strong',new Element()],['small',new Element()],['.close',close]]);panel.querySelector=s=>parts.get(s);
 const recorders=[],tracks=[],voiceListeners=[];let cancelled=0;const spoken=[];
 const media={getTracks:()=>tracks};
 class Recorder{static isTypeSupported(){return true;}constructor(stream){this.stream=stream;this.state='inactive';this.mimeType='audio/webm';recorders.push(this);}start(){this.state='recording';}stop(){this.state='inactive';}}
 const document={createElement:()=>new Element(),head:new Element(),body:new Element(),addEventListener(){},activeElement:new Element(),hidden:false};
 const synthesis={cancel(){cancelled++;},getVoices:()=>voices?voices():[{name:'David',lang:'en-US'}],speak:u=>spoken.push(u.text),addEventListener:(_n,f)=>voiceListeners.push(f),removeEventListener(){}};
 const window={innerHeight:800,addEventListener(){},MediaRecorder:Recorder,speechSynthesis:synthesis,SpeechSynthesisUtterance:class{constructor(text){this.text=text;}}};
 const context=vm.createContext({document,window,navigator:{language:'en-US',mediaDevices:{getUserMedia:permission||(async()=>media)}},MediaRecorder:Recorder,SpeechSynthesisUtterance:window.SpeechSynthesisUtterance,matchMedia:()=>({matches:false}),AbortController,Blob,setTimeout,clearTimeout,console,requestNpcDialogue:async()=>({reply:'NPC reply',actionIntent:'none'}),requestNpcTranscription:transcription||(async()=> 'transcribed'),selectNpcVoice:()=>null});
 vm.runInContext(conversationSource,context);
 const api=context.createNpcConversation({panel,log});
 const a={id:'a',name:'A',faction:'civilian'},b={id:'b',name:'B',faction:'civilian'};
 return {api,a,b,input,mic,recorders,tracks,media,spoken,voiceListeners,get cancelled(){return cancelled;}};
}
const cases=[];const test=(name,fn)=>cases.push([name,fn]);
test('1 closed NPC dialogue cannot speak after delayed voice loading',async()=>{
 let voices=[];const f=conversationFixture({voices:()=>voices});f.api.open(f.a);await settle();f.api.close();voices=[{name:'David',lang:'en-US'}];f.voiceListeners.forEach(fn=>fn());await settle();assert.equal(f.spoken.length,0);
});
test('2 stale Whisper result cannot enter another NPC conversation',async()=>{
 const heard=defer(),f=conversationFixture({transcription:()=>heard.promise});f.api.open(f.a);await settle();await f.mic.handlers.get('click')();const recorder=f.recorders[0];recorder.ondataavailable({data:new Blob(['voice'])});recorder.stop();const pending=recorder.onstop();f.api.close();f.api.open(f.b);await settle();heard.resolve('old NPC message');await pending;assert.equal(f.input.value,'');f.api.close();
});
test('3 pending microphone permission is single-flight and bound to the original NPC',async()=>{
 const permissions=[];let calls=0,stops=0;
 const f=conversationFixture({permission:()=>{calls++;const d=defer();permissions.push(d);return d.promise;}});f.api.open(f.a);await settle();
 const first=f.mic.handlers.get('click')(),second=f.mic.handlers.get('click')();const count=calls;f.api.close();f.api.open(f.b);await settle();
 for(const d of permissions)d.resolve({getTracks:()=>[{stop(){stops++;}}]});await Promise.all([first,second]);
 assert.equal(count,1,'repeated tap while permission is pending must not request two streams');assert.equal(f.recorders.length,0,'old permission cannot start recording in the new NPC dialog');assert.equal(stops,1);f.api.close();
});
test('4 MediaRecorder failure releases microphone tracks',async()=>{
 const f=conversationFixture();let stops=0;f.tracks.push({stop(){stops++;}});f.api.open(f.a);await settle();await f.mic.handlers.get('click')();f.recorders[0].onerror();assert(stops>0,'recording error must turn off the microphone');f.api.close();
});
test('5 voice transcription works without AbortSignal.timeout',async()=>{
 const descriptor=Object.getOwnPropertyDescriptor(AbortSignal,'timeout'),fetch=globalThis.fetch;
 try{Object.defineProperty(AbortSignal,'timeout',{configurable:true,value:undefined});globalThis.fetch=async()=>new Response(JSON.stringify({text:'clear message'}));assert.equal(await requestNpcTranscription(new Blob(['audio'],{type:'audio/webm'})),'clear message');}finally{Object.defineProperty(AbortSignal,'timeout',descriptor);globalThis.fetch=fetch;}
});
const digest=async bytes=>createHash('sha256').update(Buffer.from(bytes)).digest('hex');
const payload=new Uint8Array([1,2,3]),sha=await digest(payload),manifest={revision:'a'.repeat(64),assets:[{path:'a.bin',bytes:3,sha256:sha}]};
const saveOptions={baseUrl:'https://game.example/map.html',digest,yieldWork:async()=>{}};
test('6 city resume repairs a failed saved-file read from the network',async()=>{
 let fetched=0,writes=0;const result=await saveDeviceAssets(manifest,{...saveOptions,cache:{match:async()=>{throw Error('disk read failed');},put:async()=>{writes++;}},fetchAsset:async()=>{fetched++;return new Response(payload);}});assert.equal(result.completed,1);assert.equal(fetched,1);assert.equal(writes,1);
 const bodyFailure=await saveDeviceAssets(manifest,{...saveOptions,cache:{match:async()=>({headers:new Headers({'x-jc-sha256':sha,'x-jc-bytes':'3'}),arrayBuffer:async()=>{throw Error('body read failed');}}),put:async()=>{}},fetchAsset:async()=>new Response(payload)});assert.equal(bodyFailure.completed,1);
 const store=await createDeviceAssetStore(manifest,{baseUrl:saveOptions.baseUrl,storage:{},cache:{match:async()=>{throw Error('preflight read denied');},put:async()=>{}}});assert.equal(await store.metadata('https://game.example/a.bin'),null,'UI preflight must allow unreadable entries to be downloaded again');
 assert.equal((await saveDeviceAssets(manifest,{...saveOptions,cache:store,fetchAsset:async()=>new Response(payload)})).completed,1);
});
test('7 failed city file cancels the other in-flight download promptly',async()=>{
 const controller=new AbortController();let aborted=0;
 const running=saveDeviceAssets({...manifest,assets:[...manifest.assets,{path:'b.bin',bytes:3,sha256:sha}]},{...saveOptions,signal:controller.signal,cache:{match:async()=>null,put:async()=>{}},fetchAsset:async(url,{signal})=>url.endsWith('a.bin')?new Response('',{status:404}):new Promise((_,reject)=>signal.addEventListener('abort',()=>{aborted++;reject(new DOMException('cancelled','AbortError'));},{once:true}))}).catch(error=>error);
 let timer;const result=await Promise.race([running,new Promise(resolve=>timer=setTimeout(()=>resolve('hung'),40))]);clearTimeout(timer);controller.abort();await running;assert.notEqual(result,'hung','one failed file must not wait 120 seconds for another request');assert.equal(aborted,1);
});
const workerSource=readFileSync('scripts/device-sw-template.js','utf8');
function offlineWorker(match){let handler;const context=vm.createContext({URL,Request,Response,Headers,Blob,self:{location:{origin:'https://game.example'},addEventListener:(name,fn)=>{if(name==='fetch')handler=fn;}},caches:{open:async()=>({match})},fetch:async()=>new Response('network')});vm.runInContext("const REVISION='test';const ASSETS=new Set(['/data/tile.bin']);\n"+workerSource,context);return async()=>{let response;handler({request:new Request('https://game.example/data/tile.bin'),respondWith:p=>response=p});return await response;};}
test('8 truncated segmented offline assets fall back instead of loading corrupt city bytes',async()=>{
 const route=offlineWorker(async key=>key.includes('jc-city-part=')?new Response(key.endsWith('.0')?'ab':'c'):new Response(null,{headers:{'x-jc-parts':'2','x-jc-sha256':sha,'x-jc-bytes':'4'}}));assert.equal(await (await route()).text(),'network');
});
test('9 offline cache lookup errors do not block online city assets',async()=>{
 const route=offlineWorker(async()=>{throw Error('cache read denied');});assert.equal(await (await route()).text(),'network');
});
test('10 witnesses remember Satan after seeing JC perform the same movement',async()=>{
 const store=createNpcMemoryStore(null),npc={id:'witness',name:'Witness',faction:'civilian'};store.observe(npc,{identity:'JC the Holy OG',appearance:'white clothes',state:'flying',at:100});store.observe(npc,{identity:'Satan',appearance:'white clothes',state:'flying',at:200});assert(store.get(npc.id).entries.some(e=>e.kind==='movement'&&e.text.includes('Satan')));
});
let failures=0;
for(const [name,fn]of cases){try{await fn();console.log('PASS '+name);}catch(error){failures++;console.error('FAIL '+name+' — '+error.message);}}
if(failures)process.exitCode=1;console.log(JSON.stringify({cases:cases.length,passed:cases.length-failures,failed:failures}));
