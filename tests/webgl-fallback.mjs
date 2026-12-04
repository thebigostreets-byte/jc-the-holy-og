import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createCompatibleRenderer,graphicsContextAttributes} from '../game-renderer.js';

function fakeCanvas(contexts) {
  const calls=[];
  const canvas={
    calls,
    getContext(type){calls.push(type);return contexts[type]??null;},
    cloneNode(){return fakeCanvas(contexts);},
    replaceWith(replacement){replacement.replaced=this;},
  };
  return canvas;
}

function fakeThree({failWebGL2=false}={}) {
  return {WebGLRenderer:class {
    constructor({canvas,context}){
      if(failWebGL2&&context.api==='webgl2')throw Error('simulated WebGL 2 renderer initialization failure');
      this.canvas=canvas;this.capabilities={isWebGL2:context.api==='webgl2'};
    }
  }};
}

const webgl1={api:'webgl'};
const publishedAssets=JSON.parse(await readFile(new URL('../scripts/public-assets.json',import.meta.url),'utf8'));
assert.ok(publishedAssets.includes('game-renderer.js'),'the imported fallback module must be copied into the published client bundle');
assert.ok(publishedAssets.includes('play-lite.html')&&publishedAssets.includes('play-lite.js'),'the no-WebGL fallback must be present in the published client bundle');
const recovery=await readFile(new URL('../map-startup-mobile.js',import.meta.url),'utf8');
assert.match(recovery,/lite\.href='\.\/play-lite\.html'/,'WebGL recovery offers the existing Canvas2D edition');
const mapPage=await readFile(new URL('../map.html',import.meta.url),'utf8');
assert.match(mapPage,/map-startup-mobile\.js/,'the live map loads the uniquely named recovery script so stale CDN cache entries cannot hide the fallback');
assert.match(mapPage,/id="liteRecoveryLink" href="\.\/play-lite\.html"/,'the page keeps a cache-independent link to playable mobile fallback mode');
assert.match(mapPage,/MutationObserver[\s\S]*jcRecovery/,'the lightweight link becomes visible when any WebGL recovery overlay appears');
const first=fakeCanvas({'webgl2':null,'webgl':webgl1});
const selected=createCompatibleRenderer(fakeThree(),first,{});
assert.equal(selected.renderer.capabilities.isWebGL2,false);
assert.equal(selected.canvas,first);
assert.deepEqual(first.calls,['webgl2','webgl2','webgl2','webgl']);

const oldCanvas=fakeCanvas({'webgl2':{api:'webgl2'},'webgl':webgl1});
const recovered=createCompatibleRenderer(fakeThree({failWebGL2:true}),oldCanvas,{});
assert.equal(recovered.renderer.capabilities.isWebGL2,false);
assert.notEqual(recovered.canvas,oldCanvas,'a failed acquired WebGL 2 canvas must be replaced before trying WebGL 1');
assert.deepEqual(oldCanvas.calls,['webgl2']);
assert.deepEqual(recovered.canvas.calls,['webgl']);

assert.throws(()=>createCompatibleRenderer(fakeThree(),fakeCanvas({}),{}),/WebGL context unavailable.*refused WebGL 2 and WebGL 1/);
const relaxedCanvas={
 calls:[],cloneNode(){return relaxedCanvas;},replaceWith(){},
 getContext(type,options){this.calls.push([type,options]);return type==='webgl2'&&!('powerPreference'in options)&&Object.keys(options).length>0?{api:'webgl2'}:null;},
};
const relaxed=createCompatibleRenderer(fakeThree(),relaxedCanvas,{powerPreference:'low-power',antialias:false});
assert.equal(relaxed.renderer.capabilities.isWebGL2,true,'retry succeeds when a browser rejects the preferred context options');
assert.equal(relaxedCanvas.calls.length,2);
assert.ok(!('powerPreference'in relaxedCanvas.calls[1][1]),'second context attempt omits optional browser-specific settings');
const phone=graphicsContextAttributes(true),desktop=graphicsContextAttributes(false);
assert.equal(phone.antialias,false,'mobile asks for a lower-cost graphics context');
assert.equal(phone.powerPreference,'low-power');
assert.equal(phone.failIfMajorPerformanceCaveat,false);
assert.equal(desktop.antialias,true);
assert.equal(desktop.powerPreference,'high-performance');
console.log('PASS: WebGL 1 fallback and mobile-safe context settings.');
