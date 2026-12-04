import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createLiveSceneReflections} from '../live-scene-reflections.js';
const renderer={
 capabilities:{isWebGL2:true},domElement:new EventTarget(),
 getContext:()=>({isContextLost:()=>false}),getRenderTarget:()=>null,
 getActiveCubeFace:()=>0,getActiveMipmapLevel:()=>0,getScissorTest:()=>false,
 getViewport:v=>v.set(0,0,100,100),getScissor:v=>v.set(0,0,100,100),
 setRenderTarget(){},setViewport(){},setScissor(){},setScissorTest(){},render(){},
 compileAsync:()=>new Promise(()=>{})
};
const game={scene:new THREE.Scene(),renderer,camera:new THREE.PerspectiveCamera(),controls:{target:new THREE.Vector3()}};
const effects=createLiveSceneReflections(game),setTimer=globalThis.setTimeout;
try{
 globalThis.setTimeout=(callback,ms)=>{assert.equal(ms,30000);return setTimer(callback,1);};
 await assert.rejects(effects.prepare(),/timed out/);
 assert.equal(effects.preparing,false,'a stalled GPU compile releases the loading gate');
 renderer.compileAsync=()=>Promise.resolve();
 const result=await effects.prepare();assert.equal(result.prepared,true,'retry succeeds after a stalled compile');
}finally{globalThis.setTimeout=setTimer;effects.dispose();}
console.log('PASS never-resolving shader preparation times out and permits a successful retry');
