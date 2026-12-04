import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync('jc-map-game.js','utf8');
const entry=source.slice(source.indexOf('const bootYield='),source.indexOf("await bootYield('Playable Strip"));
for(const framesRun of [false,true]){
 const timers=new Map(),frames=new Map();let id=0,finished=false;
 const context={bootOverlay:{style:{}},setTimeout:fn=>{timers.set(++id,fn);return id},clearTimeout:key=>timers.delete(key),requestAnimationFrame:fn=>{frames.set(++id,fn);return id},cancelAnimationFrame:key=>frames.delete(key)};
 vm.runInNewContext(entry+';globalThis.boot=bootYield',context);
 const pending=context.boot('Preparing player').then(()=>finished=true);
 if(framesRun){for(const fn of frames.values())fn();}
 for(const [key,fn] of [...timers]){timers.delete(key);fn();}
 await pending;
 assert.equal(finished,true);assert.equal(frames.size,0);assert.equal(timers.size,0);
 assert.equal(context.bootOverlay.textContent,'Preparing player');
}
const startup=readFileSync('map-startup-mobile.js','utf8');
let recoveryOptions,scheduled=0;
const context={window:{JC_BOOT_FAILED:false},document:{hidden:true},performance:{now:()=>100000},cityBootDeadline:90000,location:{search:'?play=1'},URLSearchParams,setTimeout:()=>scheduled++};
context.window.jcLoadingRecovery=(_message,options)=>{recoveryOptions=options;context.window.JC_BOOT_FAILED=options?.fatal!==false};
vm.runInNewContext(startup.slice(startup.indexOf('function checkCityBoot()'),startup.indexOf('setTimeout(checkCityBoot,45000)')),context);
context.checkCityBoot();assert.equal(scheduled,1);assert.equal(recoveryOptions,undefined);
context.document.hidden=false;context.checkCityBoot();assert.equal(recoveryOptions.fatal,false);assert.equal(context.window.JC_BOOT_FAILED,false,'slow startup remains able to initialize the player');
console.log('PASS startup continues with suspended frames; hidden tabs defer warnings and slow loads remain recoverable.');
