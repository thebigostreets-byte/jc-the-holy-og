import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createCinematicLook} from '../cinematic-look.js';
import {createSkyView} from '../sky-view.js';
// Exercise actual scene objects and the pass pipeline without a WebGL context.
THREE.TextureLoader.prototype.load=function(url,onLoad){assert(['./assets/jc-vegas-night-sky.webp','./assets/jc-sharp-moon.webp'].includes(url));onLoad(new THREE.Texture());};
let target=null,calls=0,fail=false;
const renderer={getDrawingBufferSize:v=>v.set(800,600),setRenderTarget:t=>{target=t;},render:()=>{calls++;if(fail&&target)throw Error('target unavailable');}};
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),hemi=new THREE.HemisphereLight(0x6078b0,0x15131d,.72),sun=new THREE.DirectionalLight(0x9ab5ff,.48);scene.add(hemi,sun);
const look=createCinematicLook({renderer,scene,camera},true),count=scene.children.length;
assert.equal(renderer.toneMappingExposure,.9,'city materials keep highlight detail instead of clipping bright roofs');
look.render();assert.equal(calls,1,'mobile night gameplay stays on one direct scene render');assert.equal(target,null);
const sky=scene.background;assert(sky.isTexture);const nightHemi=.72*.55,nightSun=.48*.55;const nightEnvironment=scene.environment;assert(nightEnvironment?.isTexture,'night has a cached reflection map');look.setDayMode(true);assert(scene.background.isColor,'day uses a bright sky color rather than the night map');assert(scene.environment?.isTexture,'day keeps an outdoor reflection map');assert.notEqual(scene.environment,nightEnvironment);assert.equal(scene.environmentIntensity,1);look.render();assert.equal(scene.children.find(o=>o.name==='Sharp lunar surface').visible,false,'day does not re-enable moon each frame');assert(hemi.intensity>=1.15&&sun.intensity>=1.15,'day raises ambient and sunlight');look.setDayMode(false);assert.equal(hemi.intensity,nightHemi,'night light intensity restores from its baseline');assert.equal(sun.intensity,nightSun,'night sunlight restores from its baseline');assert.equal(scene.environment,nightEnvironment);look.setDayMode(false);assert.equal(hemi.intensity,nightHemi,'repeated night selection does not compound light dimming');assert.equal(sun.intensity,nightSun);look.setDayMode(true);assert(hemi.intensity>=1.15&&sun.intensity>=1.15,'day remains bright after repeated mode changes');look.setDayMode(false);look.setSunrise(true);assert(scene.background.isColor);look.setSunrise(false);assert.equal(scene.background,sky,'sunrise returns to the loaded photographic night sky');
const p=new THREE.Vector3(0,20,0),v=new THREE.Vector3(0,0,-72);
const inspectionGame={renderer,scene,camera,controls:{enabled:true,target:new THREE.Vector3()},cityBounds:[0,0,35000,35000],fullWorldMode:true};
const inspection=createSkyView(inspectionGame),atmosphericFog=scene.fog;
inspection.enter();const neutralBackground=scene.background;
look.update(1/60,1,p,v,true,false,false);look.render();
assert.equal(scene.fog,null);assert.equal(scene.children.find(o=>o.name==='Sharp lunar surface').visible,false,'render cannot restore the moon over the map');
look.setDayMode(true);look.setSunrise(true);look.render();
assert.equal(scene.fog,null,'day and sunrise toggles keep inspection free of fog');assert.equal(scene.background,neutralBackground,'time changes preserve neutral overhead background');assert.equal(scene.children.find(o=>o.name==='Procedural moving cloud sky').visible,false);
assert.equal(atmosphericFog.color.getHex(),0xc5a98e,'the retained fog object receives the latest time of day');
inspection.exit();assert.equal(scene.fog,atmosphericFog);assert.equal(scene.background.getHex(),0xf9dcbc,'exit restores the latest sunrise rather than the stale pre-inspection background');assert.equal(scene.children.find(o=>o.name==='Procedural moving cloud sky').visible,true);
look.setSunrise(false);look.setDayMode(false);assert.equal(scene.background,sky);
for(let i=0;i<300;i++){if(i%10===0)look.impact(p);look.update(1/60,i*17,p,v,true,true,true);}
assert.equal(scene.children.length,count,'effects must not allocate more objects');
const points=scene.children.find(o=>o.isPoints);assert.equal(points.geometry.attributes.position.count,96);
assert([...points.geometry.attributes.position.array].every(Number.isFinite));
look.update(0,6000,p,v,false,false,false);assert.equal(points.visible,false);assert(scene.children.filter(o=>o.isMesh).every(o=>!o.visible));
fail=true;look.render();assert.equal(target,null);const before=calls;look.render();assert.equal(calls,before+1,'failure falls back to direct rendering');
console.log('PASS: bounded effects, mobile pool, sunrise restore, editor hiding, four-pass rendering, safe fallback');
// Desktop HDR must be mapped once, and recover its renderer state on failure.
let hdrCalls=[];
fail=false;calls=0;
renderer.render=()=>{hdrCalls.push(renderer.toneMapping);if(fail&&target)throw Error('target unavailable');};
const desktop=createCinematicLook({renderer,scene:new THREE.Scene(),camera},false);
desktop.render();assert.equal(hdrCalls.length,4);assert.equal(hdrCalls[0],THREE.NoToneMapping);assert.equal(hdrCalls.at(-1),THREE.ACESFilmicToneMapping);
fail=true;desktop.render();assert.equal(renderer.toneMapping,THREE.ACESFilmicToneMapping);assert.equal(target,null);
console.log('PASS: desktop linear HDR, single output tone mapping, renderer recovery');

const allocations=[];
const boundedRenderer={getDrawingBufferSize:v=>v.set(7680,4320),setRenderTarget:t=>{if(t)allocations.push(t);},render(){},extensions:{has:()=>true},capabilities:{isWebGL2:true}};
const bounded=createCinematicLook({renderer:boundedRenderer,scene:new THREE.Scene(),camera},false);bounded.render();
assert.ok(allocations.length===3);assert.ok(allocations[0].width*allocations[0].height<=2000000);assert.ok(Math.max(allocations[0].width,allocations[0].height)<=2048);assert.equal(allocations[0].samples,0,'HDR target does not allocate a second multisample buffer');
console.log('PASS: 8K screens keep cinematic render targets under two million pixels without duplicate MSAA.');
const delayedTextures=[],savedLoad=THREE.TextureLoader.prototype.load;
THREE.TextureLoader.prototype.load=function(url,onLoad){delayedTextures.push(onLoad);return new THREE.Texture();};
try{
 const cpuGame={renderer:{isCPURenderer:true,render(){}},scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera(),controls:{enabled:true,target:new THREE.Vector3()},cityBounds:[0,0,35000,35000],fullWorldMode:true};
 const cpuLook=createCinematicLook(cpuGame),cpuSky=createSkyView(cpuGame),cpuFog=cpuGame.scene.fog;
 cpuSky.enter();const neutral=cpuGame.scene.background;
 for(const onLoad of delayedTextures)onLoad(new THREE.Texture());
 cpuLook.render();cpuLook.setDayMode(true);assert.equal(cpuGame.scene.background,neutral);assert.equal(cpuGame.scene.fog,null);assert.equal(cpuGame.scene.getObjectByName('Sharp lunar surface').visible,false);
 cpuSky.exit();assert.equal(cpuGame.scene.fog,cpuFog);assert.equal(cpuGame.scene.background.isColor,true);assert.notEqual(cpuGame.scene.background,neutral);
}finally{THREE.TextureLoader.prototype.load=savedLoad;}
console.log('PASS sky inspection: hidden sky/moon, retained fog updates, neutral background through time changes and delayed texture loads, latest atmosphere restored on exit.');
