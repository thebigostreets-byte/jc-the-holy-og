import assert from 'node:assert/strict';
import {graphicsProfile,readGraphicsQuality,adaptiveResolutionStep,createReleaseMonitor} from '../hd-quality.js';
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{maxTouchPoints:2,deviceMemory:2,hardwareConcurrency:4}});
globalThis.matchMedia=()=>({matches:true});globalThis.location={search:''};
globalThis.localStorage={getItem:()=> 'corrupt-old-setting'};
assert.equal(readGraphicsQuality(),'integrated','invalid saved preference retains low-memory device fallback');
location.search='?quality=bogus';localStorage.getItem=()=> 'performance';assert.equal(readGraphicsQuality(),'performance','invalid query cannot discard a valid user preference');
location.search='?play=1&realism=1';assert.equal(readGraphicsQuality(),'performance','the game launch route respects the saved preset');
localStorage.getItem=()=>null;assert.equal(readGraphicsQuality(),'integrated','a fresh realism session uses the device budget');
location.search='?play=1&realism=1&quality=hd';assert.equal(readGraphicsQuality(),'hd','valid explicit choice remains authoritative');
for(const elapsed of [150,250,350,600]){
 const state={dpr:.85,since:0,samples:0,slow:0,steady:0};
 for(let now=elapsed;now<=12000;now+=elapsed)adaptiveResolutionStep({elapsed,interval:33,now,state,minimum:.4,maximum:.85});
 assert(state.dpr<.85,`${elapsed} ms frames must trigger adaptive reduction on severely overloaded phones`);
}
for(const input of [{dpr:NaN},{width:NaN},{height:Infinity},{width:0,height:0,dpr:Infinity}]){
 const profile=graphicsProfile({...input,mobile:true,quality:'performance'});assert(Number.isFinite(profile.initialDpr)&&profile.initialDpr>0);assert(profile.minimumDpr<=profile.maximumDpr);
}
const monitor=createReleaseMonitor(),renderer={getPixelRatio:()=>1,info:{render:{calls:1,triangles:1},memory:{textures:1,geometries:1}}};
for(let now=0;now<=1000;now+=20)monitor.frame(now,renderer);
assert.equal(monitor.snapshot().samples[0].fps,50,'first interval counts elapsed frames without the baseline frame');
console.log('PASS low-device preferences, severe-frame adaptation, finite viewport budgets and first-interval FPS');
