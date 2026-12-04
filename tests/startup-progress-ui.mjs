import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {installStartupPreload} from '../startup-preload.js';

const original={window:globalThis.window,document:globalThis.document,performance:globalThis.performance,setInterval:globalThis.setInterval,clearInterval:globalThis.clearInterval};
let now=0,tick,cleared=false,attempts=0,rejectScene;
const stage={textContent:''},timing={textContent:''},retry={hidden:true},reload={hidden:true},bar={};
const panel={style:{},setAttribute(){},remove(){this.removed=true;},querySelector:selector=>({'[data-stage]':stage,'[data-timing]':timing,'[data-retry]':retry,'[data-reload]':reload,progress:bar})[selector]};
globalThis.window=new EventTarget();globalThis.document={createElement:()=>panel,body:{append(){}}};
globalThis.performance={now:()=>now};globalThis.setInterval=callback=>{tick=callback;return 17;};globalThis.clearInterval=id=>{assert.equal(id,17);cleared=true;};
try{
 const gate=installStartupPreload(null,async mode=>{
  assert.equal(mode,'all');attempts++;
  if(attempts===1)return new Promise((resolve,reject)=>{rejectScene=reject;});
  return {mode:'all',completed:2,total:2};
 },{expectedTiles:2});
 const pending=gate.start();
 const report=detail=>{const event=new Event('jc:all-tiles-progress');event.detail=detail;window.dispatchEvent(event);};
 report({completed:0,total:2,phase:'decode',tile:'C15_R14',decoderMode:'cooperative',workCompleted:50,workTotal:100,lastProgressAt:0});
 assert.equal(bar.value,0,'node work does not invent attached tiles');assert.match(stage.textContent,/Decoding detailed geometry.*current section 50%.*0 \/ 2/);assert.match(timing.textContent,/0%.*cooperative/);
 now=31000;tick();assert.match(stage.textContent,/taking longer/);assert.equal(window.JC_PRELOAD_READY,false);assert.equal(reload.hidden,true);
 now=121000;tick();assert.equal(reload.hidden,false,'a stalled operation exposes an explicit reload without claiming readiness');assert.match(timing.textContent,/2:01 elapsed/);
 rejectScene(Error('The graphics context was lost.'));
 await assert.rejects(pending,/context was lost/);assert.equal(retry.hidden,false);assert.equal(reload.hidden,false,'context loss exposes reload immediately');
 report({completed:1,total:2,phase:'attach',lastProgressAt:now});assert.match(stage.textContent,/context was lost/,'late work cannot overwrite a failure');assert.equal(bar.value,1);
 await retry.onclick();await gate.whenReady;assert.equal(window.JC_PRELOAD_READY,true);assert.equal(panel.removed,true);assert.equal(cleared,true);
}finally{
 for(const [key,value] of Object.entries(original))if(value===undefined)delete globalThis[key];else globalThis[key]=value;
}

let clock=0,activeGate=true,appends=0;const timers=[],events=new Map();
const element=()=>({style:{},append(){},querySelector:()=>({textContent:''})});
const context=vm.createContext({
 window:{},performance:{now:()=>clock},URL,URLSearchParams,
 location:{search:'?play=1',href:'https://game.example/map?play=1'},console,
 document:{hidden:false,getElementById:id=>id==='jcStartupPreload'&&activeGate?{}:null,createElement:element,body:{append(){appends++;}},querySelectorAll:()=>[]},
 addEventListener:(type,callback)=>events.set(type,callback),setTimeout:(callback,delay)=>{timers.push({callback,delay});},
});
vm.runInContext(readFileSync(new URL('../map-startup-mobile.js',import.meta.url),'utf8'),context);
context.window.JC_CITY_READY=true;context.window.JC_PLAYER_READY=false;clock=300000;
context.checkCityBoot();assert.equal(appends,0,'watchdog never covers the active loading gate, even with stale or absent worker progress');assert.equal(timers.at(-1).delay,5000);
events.get('unhandledrejection')({reason:Error('Actual startup exception')});assert.equal(appends,1,'real fatal errors still open recovery over the loading gate');assert.equal(context.window.JC_BOOT_FAILED,true);
console.log('PASS startup diagnostics: honest phase/node/attachment progress, elapsed and stall guidance, context-loss reload, retry readiness, gate-owned watchdog UI and fatal error recovery.');
