import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import * as THREE from '../three.module.js';
import {createCompatibleRenderer,graphicsContextAttributes} from '../game-renderer.js';
import {graphicsProfile,needsBoundedCityDetail} from '../hd-quality.js';

const source=await readFile(new URL('../map-engine-mobile.js',import.meta.url),'utf8');
assert.match(source,/import\s*\{createCompatibleRenderer,graphicsContextAttributes\}\s*from\s*['"]\.\/game-renderer\.js(?:\?[^'"]*)?['"]/,'the full game imports the shared renderer and context settings');
const start=source.indexOf('let renderer;'),end=source.indexOf('renderer.setPixelRatio(',start);
assert.ok(start>=0&&end>start,'locate the actual full-game renderer initialization');
const initialize=source.slice(start,end);

function startup({quality='balanced',search='',mobile=false,contexts={webgl2:{api:'webgl2'}},failWebGL2=false}={}){
 const requests=[],invocations=[],recoveries=[];
 function canvas(){
  const element={style:{},getContext(type,attributes){requests.push({canvas:element,type,attributes});return contexts[type]??null;},cloneNode(){return canvas();},replaceWith(replacement){replacement.replaces=element;}};
  return element;
 }
 const initialCanvas=canvas(),three={...THREE,WebGLRenderer:class {
  constructor({canvas,context,...attributes}){
   if(failWebGL2&&context.api==='webgl2')throw Error('WebGL 2 renderer initialization failed');
   this.domElement=canvas;this.context=context;this.attributes=attributes;this.capabilities={isWebGL2:context.api==='webgl2'};
  }
 }};
 const graphics=graphicsProfile({quality,mobile,dpr:2,width:1280,height:800});
 const sandbox={THREE:three,graphicsQuality:quality,mobileMap:mobile,lowGpu:['cpu','integrated','performance'].includes(quality),graphics,innerWidth:1280,innerHeight:800,URLSearchParams,location:{search},window:{JC_FRAME_INTERVAL:16,jcLoadingRecovery:message=>recoveries.push(message)},$:(id)=>{assert.equal(id,'scene');return initialCanvas;},graphicsContextAttributes,graphicsProfile,needsBoundedCityDetail,createCompatibleRenderer(...args){invocations.push(args);return createCompatibleRenderer(...args);}};
 let renderer,error;
 try{renderer=vm.runInNewContext('(()=>{'+initialize+';return renderer;})()',sandbox);}catch(caught){error=caught;}
 assert.equal(invocations.length,1,'full-game startup calls the shared helper exactly once');
 const [passedThree,passedCanvas,attributes,options]=invocations[0];
 assert.equal(passedThree,three);assert.equal(passedCanvas,initialCanvas);
 assert.deepEqual(attributes,graphicsContextAttributes(mobile||['cpu','integrated','performance'].includes(quality)),'full game forwards its actual device and quality context settings');
 assert.equal(options.quality,quality,'full game forwards the selected graphics quality');
 assert.equal(options.requireGPU,new URLSearchParams(search).get('gpu')==='1','only gpu=1 requires GPU rendering');
 return {renderer,error,sandbox,requests,recoveries,initialCanvas};
}

const preferred=startup();
assert.ifError(preferred.error);
assert.equal(preferred.renderer.context.api,'webgl2');
assert.deepEqual(preferred.requests.map(r=>r.type),['webgl2'],'WebGL 2 is the first full-game graphics request');
assert.equal(preferred.sandbox.window.JC_RENDERER_API,'WebGL 2');

const fallback=startup({contexts:{webgl:{api:'webgl'}}});
assert.ifError(fallback.error);
assert.deepEqual(fallback.requests.map(r=>r.type),['webgl2','webgl2','webgl2','webgl'],'all WebGL 2 context profiles precede the WebGL 1 fallback');
assert.equal(fallback.renderer.context.api,'webgl');
assert.equal(fallback.sandbox.window.JC_RENDERER_API,'WebGL 1','WebGL 1 retains the full game and reports its selected backend');

const recovered=startup({contexts:{webgl2:{api:'webgl2'},webgl:{api:'webgl'}},failWebGL2:true,mobile:true});
assert.ifError(recovered.error);
assert.equal(recovered.renderer.context.api,'webgl');
assert.notEqual(recovered.renderer.domElement,recovered.initialCanvas,'a canvas with a failed acquired WebGL 2 context is replaced before WebGL 1 initialization');
assert.equal(recovered.renderer.attributes.antialias,false,'the selected renderer receives mobile-safe attributes');

const relaxed=startup({contexts:{webgl:{api:'webgl'}},quality:'performance'});
assert.ifError(relaxed.error);
assert.equal(relaxed.requests[0].attributes.preserveDrawingBuffer,false);
assert.equal(relaxed.requests[1].attributes.preserveDrawingBuffer,false,'fallback profiles keep the drawing buffer lightweight');
assert.equal('powerPreference' in relaxed.requests[1].attributes,false,'fallback profiles relax browser-specific context preferences');

for(const [quality,expected] of [['cpu',['2d']],['balanced',['webgl2','webgl2','webgl2','webgl','webgl','webgl','experimental-webgl','experimental-webgl','experimental-webgl','2d']]]){
 const software=startup({quality,contexts:{'2d':{}}});
 assert.ifError(software.error);
 assert.equal(software.renderer.isCPURenderer,true);
 assert.deepEqual(software.requests.map(r=>r.type),expected);
 assert.equal(software.sandbox.window.JC_RENDERER_API,'CPU Canvas2D');
 assert.equal(software.sandbox.window.JC_LOW_GPU,true);
 assert.equal(software.sandbox.window.JC_RENDER_CONTEXT,'software');
 assert.equal(software.sandbox.window.JC_FRAME_INTERVAL,42);
 assert.equal(software.sandbox.graphics.textureSize,512);
 assert.ok(software.sandbox.window.JC_MAX_RENDER_DPR<=.65);
 assert.equal(software.renderer.domElement.style.width,'100%');
 if(quality!=='cpu')assert.notEqual(software.renderer.domElement,software.initialCanvas,'automatic Canvas2D fallback receives a fresh canvas');
 assert.deepEqual(software.recoveries,[],'a working software backend does not trigger startup recovery');
}

const required=startup({search:'?gpu=1',contexts:{'2d':{}}});
assert.match(required.error?.message||'',/GPU rendering is required/,'explicit GPU mode rejects unavailable GPUs instead of silently entering software rendering');
assert.ok(!required.requests.some(r=>r.type==='2d'),'required GPU startup never requests Canvas2D');
assert.deepEqual(required.recoveries,[required.error.message],'startup surfaces the actual initialization error before rethrowing it');
const unavailable=startup({contexts:{}});
assert.match(unavailable.error?.message||'',/CPU canvas was also refused/);
assert.deepEqual(unavailable.recoveries,[unavailable.error.message],'total graphics failure exposes recovery and propagates the failure');
assert.doesNotMatch(source,/WebGL 2 for full 3D/,'startup does not reject devices that provide WebGL 1');
console.log('PASS actual full-game renderer startup: WebGL 2 preference, relaxed profiles, WebGL 1 recovery, CPU quality/fallback, forwarded GPU requirement, backend settings and failure recovery.');
