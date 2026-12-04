import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {readGraphicsQuality} from '../hd-quality.js';

const old={location:globalThis.location,localStorage:globalThis.localStorage,matchMedia:globalThis.matchMedia};
try{
 globalThis.location={search:'?play=1'};
 globalThis.localStorage={getItem:key=>key==='jc-graphics-quality'?'4k':null};
 globalThis.matchMedia=()=>({matches:true});
 assert.equal(readGraphicsQuality(),'performance','saved desktop 4K must not overload a phone launch');
 globalThis.location.search='?quality=hd';
 assert.equal(readGraphicsQuality(),'hd','explicit graphics choice still works');
}finally{for(const [k,v] of Object.entries(old)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}

const startup=readFileSync('startup-preload.js','utf8');
const choose=startup.slice(startup.indexOf('const launchQuery='),startup.indexOf('\n return gate;',startup.indexOf('const launchQuery=')));
for(const [phone,search,expected] of [[true,'?play=1','streamed'],[false,'?play=1','streamed'],[true,'?play=1&fullWorld=1','streamed'],[false,'?play=1&retry3d=123','streamed']]){
 const modes=[];
 vm.runInNewContext(choose,{URLSearchParams,location:{search},matchMedia:()=>({matches:phone}),localStorage:{getItem:key=>key==='jc-world-quality'?'all':null},stage:{},begin:mode=>modes.push(mode)});
 assert.deepEqual(modes,[expected]);
}
const engine=readFileSync('map-engine-mobile.js','utf8');
const from=engine.indexOf("if(mode==='streamed'){"),to=engine.indexOf('\n  await window.studio.ensureWholeCity();',from);
assert(from>0&&to>from);
let skylineResolve;
const skyline=new Promise(resolve=>skylineResolve=resolve);
const start=vm.runInNewContext('(async()=>{'+engine.slice(from,to)+'})()',{
 playerReadyForScenery:Promise.resolve(),mode:'streamed',corridor:{tileCount:96},loaded:new Map([['C15_R14',{}]]),window:{studio:{ensureWholeCity:()=>skyline}},console
});
const result=await Promise.race([start,new Promise((_,reject)=>setTimeout(()=>reject(Error('Phone launch blocked by skyline')),100))]);
assert.equal(result.completed,96);assert.equal(result.detailTiles,1);assert.equal(result.mode,'streamed');
let shown=false;skylineResolve({setWholeCityEnabled:value=>shown=value});await new Promise(resolve=>setImmediate(resolve));assert.equal(shown,false);
console.log('PASS phone launch ignores stale full-world/4K preferences, honors explicit choices, enters playable district while skyline is pending');

const recoverySource=readFileSync('map-startup-mobile.js','utf8');
function recoveryHarness(query){
 let destination,overlay;
 const buttons=[],links=[],listeners=new Map(),window={};
 const document={
  createElement(tag){
   const element={style:{},children:[],append(child){this.children.push(child);},querySelector(){return this.children[0];}};
   if(tag==='button')buttons.push(element);
   if(tag==='a')links.push(element);
   return element;
  },
  getElementById:()=>overlay,
  querySelectorAll:()=>[],
  body:{append:element=>{overlay=element;}}
 };
 vm.runInNewContext(recoverySource,{
  matchMedia:()=>({matches:false}),navigator:{maxTouchPoints:0},window,document,
  addEventListener:(name,handler)=>listeners.set(name,handler),setTimeout(){},
  performance:{now:()=>0},URL,URLSearchParams,
  location:{href:`https://game.example/map.html?${query}`,search:`?${query}`,replace:url=>{destination=new URL(url);}}
 });
 return {window,buttons,links,listeners,get destination(){return destination;},get overlay(){return overlay;}};
}
const high=recoveryHarness('play=1&quality=4k&fullWorld=1&gpu=1&continue=1');
const {buttons}=high;
high.window.jcLoadingRecovery('Graphics context lost');
assert.equal(buttons.length,2);buttons[0].onclick();
assert.equal(high.destination.searchParams.get('quality'),'performance');
assert.equal(high.destination.searchParams.has('fullWorld'),false);
assert.equal(high.destination.searchParams.has('gpu'),false);
assert.equal(high.destination.searchParams.get('play'),'1');
assert.equal(high.destination.searchParams.get('continue'),'1');
buttons[1].onclick();assert.equal(high.destination.searchParams.get('quality'),'cpu');
for(const [quality,next] of [['performance','integrated'],['integrated','cpu']]){
 const attempt=recoveryHarness('play=1');
 attempt.window.JC_GRAPHICS_QUALITY=quality;
 attempt.window.jcLoadingRecovery('City preparation failed');
 attempt.buttons[0].onclick();
 assert.equal(attempt.destination.searchParams.get('quality'),next);
}
const cpu=recoveryHarness('play=1&quality=cpu');
cpu.window.jcLoadingRecovery('City preparation failed');
assert.equal(cpu.buttons.length,0);
assert.equal(cpu.links[0].href,'./play-lite.html');
console.log('PASS graphics recovery lowers successive profiles, clears GPU overrides and offers lightweight 2D after CPU');

for(const [query,playerReady,expectsOverlay] of [
 ['play=1',false,true],['play=1',true,false],['fullWorld=1',false,true],['',false,false]
]){
 for(const [type,event] of [
  ['error',{error:new Error('script failed'),message:'script failed'}],
  ['unhandledrejection',{reason:new Error('city task failed')}]
 ]){
  const game=recoveryHarness(query);
  game.window.JC_CITY_READY=true;
  game.window.JC_PLAYER_READY=playerReady;
  game.listeners.get(type)(event);
  assert.equal(!!game.overlay,expectsOverlay,`${type} with query "${query}" and player ready ${playerReady}`);
  if(!expectsOverlay){
   game.window.jcLoadingRecovery('The graphics device did not recover.');
   assert.ok(game.overlay,'explicit renderer recovery remains available after startup');
  }
 }
}
console.log('PASS global boot failures respect editor and gameplay readiness while explicit renderer recovery remains available');
