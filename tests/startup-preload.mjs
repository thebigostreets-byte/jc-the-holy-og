import assert from 'node:assert/strict';
import {createStartupPreload,installStartupPreload} from '../startup-preload.js';

let downloads=0,scenes=0,complete=false;
const states=[],modes=[];
const fullScene=()=>({mode:'all',completed:1225,total:1225});
const gate=createStartupPreload({
 download:async()=>{downloads++;if(!complete)throw Error('Interrupted');return {completed:3407,total:3407};},
 prepareScene:async mode=>{scenes++;modes.push(mode);return fullScene();},
 onState:state=>states.push(state.phase)
});
await assert.rejects(gate.start(),/Interrupted/);
assert.equal(gate.ready,false);assert.equal(scenes,0,'scene cannot prepare before required download passes');
complete=true;
const first=gate.start(),second=gate.start();
assert.equal(first,second,'concurrent starts share one preload');
await first;
assert.equal(gate.ready,true);assert.equal(downloads,2);assert.equal(scenes,1);
assert.deepEqual(modes,['all'],'programmatic startup defaults to all detailed geometry');
assert.deepEqual(states,['download','error','download','scene','ready']);
assert.equal(gate.start(),first,'successful readiness is reused');

await assert.rejects(createStartupPreload({
 download:async()=>({completed:1,total:2}),
 prepareScene:async()=>{throw Error('must not run');}
}).start(),/download has not finished/);

for(const scene of [
 {mode:'all',completed:1224,total:1225},
 {mode:'all',completed:1,total:1},
 {mode:'all',completed:0,total:0},
 {mode:'all',completed:NaN,total:NaN},
 {mode:'all',completed:Infinity,total:Infinity},
 {mode:'all',completed:1225.5,total:1225.5},
 {mode:'all',completed:1225,total:1225,fallbackReason:'memory'},
 {mode:'all',completed:1225,total:1225,failed:1},
 {mode:'all',completed:1225,total:1225,missing:1},
 {mode:'whole',completed:1225,total:1225},
 {mode:'streamed',completed:1,total:1},
 null
]){
 const incomplete=createStartupPreload({skipDownload:true,prepareScene:async()=>scene});
 await assert.rejects(incomplete.start(),/selected city loading mode did not finish/i);
 assert.equal(incomplete.ready,false,'partial, malformed or fallback geometry cannot unlock Play');
}

let attempts=0;
const retried=createStartupPreload({skipDownload:true,prepareScene:async mode=>{
 assert.equal(mode,'all');attempts++;
 if(attempts===1)throw Object.assign(Error('Not enough graphics memory'),{code:'CITY_MEMORY_BUDGET'});
 return fullScene();
}});
await assert.rejects(retried.start(),/graphics memory/);assert.equal(retried.ready,false);
await retried.start();assert.equal(retried.ready,true);assert.equal(attempts,2);
let optionalDownloads=0;
const optional=createStartupPreload({download:async()=>{optionalDownloads++;throw Error('Offline cache is optional');},skipDownload:true,prepareScene:async()=>fullScene()});
assert.equal((await optional.start()).scene.completed,1225);assert.equal(optional.ready,true);assert.equal(optionalDownloads,0);
for(const [mode,scene] of [
 ['streamed',{mode:'streamed',completed:1,total:1}],
 ['whole',{mode:'whole',completed:1225,total:1225}]
]){
 let preparedMode,downloadCalls=0;
 const selected=createStartupPreload({download:async()=>{downloadCalls++;},prepareScene:async value=>{preparedMode=value;return scene;}});
 const result=await selected.start(mode);
 assert.equal(result.mode,mode);assert.equal(result.scene,scene);assert.equal(preparedMode,mode);assert.equal(downloadCalls,0,'streamed and balanced modes do not require a full download');assert.equal(selected.ready,true);
}
for(const [mode,scene] of [
 ['streamed',{mode:'streamed',completed:0,total:0}],
 ['streamed',{mode:'streamed',completed:1,total:2}],
 ['streamed',{mode:'streamed',completed:1.5,total:1.5}],
 ['streamed',{mode:'whole',completed:1225,total:1225}],
 ['whole',{mode:'whole',completed:1224,total:1225}],
 ['whole',{mode:'whole',completed:1,total:1}],
 ['whole',{mode:'whole',completed:NaN,total:NaN}],
 ['whole',{mode:'all',completed:1225,total:1225}]
]){
 const malformed=createStartupPreload({skipDownload:true,prepareScene:async()=>scene});
 await assert.rejects(malformed.start(mode),/selected city loading mode did not finish/i);
 assert.equal(malformed.ready,false);
}
let invalidModePrepared=false;
await assert.rejects(createStartupPreload({skipDownload:true,prepareScene:async()=>{invalidModePrepared=true;}}).start('unknown'),/supported city loading option/i);
assert.equal(invalidModePrepared,false,'an unsupported option cannot start preparation');
console.log('PASS startup gate: all-detail completeness, nearby and balanced choices, shared preload, download/geometry retry, malformed mode results rejected and optional offline cache.');

const previousWindow=globalThis.window,previousDocument=globalThis.document,previousLocation=globalThis.location;
function mountLoadingUi(search=''){
 const ui={stage:{textContent:''},retry:{hidden:true},reload:{hidden:true},timing:{textContent:''},options:{hidden:false},bar:{value:0,removeAttribute(name){if(name==='value')this.indeterminate=true;}},attributes:new Map(),removed:false,readyEvents:0};
 ui.buttons=['streamed','whole','all'].map(mode=>Object.assign(new EventTarget(),{dataset:{mode}}));
 ui.panel={style:{},setAttribute:(name,value)=>ui.attributes.set(name,value),remove:()=>{ui.removed=true;},querySelector:selector=>({'[data-stage]':ui.stage,'[data-options]':ui.options,'[data-retry]':ui.retry,'[data-reload]':ui.reload,'[data-timing]':ui.timing,progress:ui.bar})[selector],querySelectorAll:selector=>selector==='[data-mode]'?ui.buttons:[]};
 globalThis.window=new EventTarget();window.addEventListener('jc:startup-preload-ready',()=>ui.readyEvents++);
 globalThis.document={createElement:tag=>tag==='section'?ui.panel:{textContent:''},head:{append(){}},body:{append(){}}};
 globalThis.location={search,reload(){}};
 return ui;
}
const dispatchProgress=detail=>{const event=new Event('jc:all-tiles-progress');event.detail=detail;window.dispatchEvent(event);};
try{
 const ui=mountLoadingUi();let installedAttempts=0;
 const installed=installStartupPreload({start:async()=>{throw Error('Offline cache is optional');}},async mode=>{
  assert.equal(mode,'all');installedAttempts++;
  if(installedAttempts===1)throw Error('Tile transfer interrupted');
  return fullScene();
 });
 assert.equal(installedAttempts,0,'the chooser waits for a loading choice');
 assert.deepEqual(ui.buttons.map(button=>button.dataset.mode),['streamed','whole','all']);
 let readyResolved=false;installed.whenReady.then(()=>{readyResolved=true;});
 await assert.rejects(installed.start('all'),/Tile transfer interrupted/);
 assert.equal(readyResolved,false,'the game initializer keeps waiting after a recoverable load error');
 assert.equal(ui.removed,false);assert.equal(window.JC_PRELOAD_READY,false);assert.equal(ui.retry.hidden,false);assert.equal(ui.options.hidden,false,'load errors allow retry or another mode');
 dispatchProgress({completed:200,total:1225});
 assert.equal(ui.bar.value,200);assert.match(ui.stage.textContent,/Tile transfer interrupted/,'late progress cannot hide the retry error');
 ui.retry.onclick();await installed.whenReady;
 assert.equal(installedAttempts,2);assert.equal(readyResolved,true);assert.equal(ui.removed,true);assert.equal(window.JC_PRELOAD_READY,true);
 assert.equal(window.JC_STARTUP_SCENE.mode,'all');assert.equal(ui.readyEvents,1);
 dispatchProgress({completed:1,total:1225});
 assert.equal(ui.bar.value,1225,'successful gate removes its progress listener');

 for(const mode of ['streamed','whole','all']){
  const fixture=mountLoadingUi(),called=[];
  const gate=installStartupPreload({start:async()=>{throw Error('offline download is optional');}},async selected=>{called.push(selected);return selected==='streamed'?{mode:'streamed',completed:1,total:1}:{mode:selected,completed:1225,total:1225};});
  assert.deepEqual(called,[],'each chooser waits for the selected button');
  fixture.buttons.find(button=>button.dataset.mode===mode).dispatchEvent(new Event('click'));
  const result=await gate.whenReady;
  assert.deepEqual(called,[mode]);assert.equal(result.mode,mode);assert.equal(result.scene.mode,mode);assert.equal(fixture.removed,true);assert.equal(fixture.readyEvents,1);
 }
 const switchedUi=mountLoadingUi(),switchModes=[];
 const switching=installStartupPreload({start:async()=>{}},async mode=>{switchModes.push(mode);return mode==='all'?{mode:'all',completed:1,total:1225}:{mode:'streamed',completed:1,total:1};});
 await assert.rejects(switching.start('all'),/selected city loading mode did not finish/i);
 assert.equal(switchedUi.removed,false);assert.equal(switchedUi.options.hidden,false);
 switchedUi.buttons[0].dispatchEvent(new Event('click'));
 assert.equal((await switching.whenReady).mode,'streamed');assert.deepEqual(switchModes,['all','streamed']);assert.equal(switchedUi.readyEvents,1);

 const directUi=mountLoadingUi('?play=1'),directModes=[];
 const direct=installStartupPreload({start:async()=>{}},async mode=>{directModes.push(mode);return {mode,completed:1225,total:1225};});
 assert.equal((await direct.whenReady).mode,'whole');assert.deepEqual(directModes,['whole'],'release Play prepares the complete distant city with nearby district detail');assert.equal(directUi.removed,true);
 const fullUi=mountLoadingUi('?play=1&fullWorld=1'),fullModes=[];
 const full=installStartupPreload({start:async()=>{}},async mode=>{fullModes.push(mode);return {mode,completed:1225,total:1225};});
 assert.equal((await full.whenReady).mode,'all');assert.deepEqual(fullModes,['all']);assert.equal(fullUi.removed,true);

 const previousMatchMedia=globalThis.matchMedia,previousNavigator=globalThis.navigator,previousStorage=globalThis.localStorage;
 globalThis.matchMedia=()=>({matches:true});
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{maxTouchPoints:5}});
 globalThis.localStorage={getItem:()=> 'all'};
 const phoneUi=mountLoadingUi('?play=1&fullWorld=1'),phoneModes=[];
 const phone=installStartupPreload({start:async()=>{}},async mode=>{phoneModes.push(mode);return {mode,completed:1,total:1};});
 assert.equal((await phone.whenReady).mode,'streamed');assert.deepEqual(phoneModes,['streamed'],'phones ignore saved all-city and full-world launch settings');
 if(previousMatchMedia===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=previousMatchMedia;
 if(previousNavigator===undefined)delete globalThis.navigator;else Object.defineProperty(globalThis,'navigator',{configurable:true,value:previousNavigator});
 if(previousStorage===undefined)delete globalThis.localStorage;else globalThis.localStorage=previousStorage;
}finally{
 globalThis.window?.dispatchEvent(new Event('pagehide'));
 if(previousWindow===undefined)delete globalThis.window;else globalThis.window=previousWindow;
 if(previousDocument===undefined)delete globalThis.document;else globalThis.document=previousDocument;
 if(previousLocation===undefined)delete globalThis.location;else globalThis.location=previousLocation;
}
console.log('PASS installed loading UI: three choices, malformed-load rejection, retry and mode switching keep Play gated; release Play prepares the complete world; successful readiness removes progress listeners.');
