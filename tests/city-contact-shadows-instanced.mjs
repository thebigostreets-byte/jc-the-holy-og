import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createCityContactShadows} from '../city-contact-shadows.js';
import {createPalmFrondGeometry} from '../strip-palm-fronds.js';
import {createAuthenticVegasDistrict} from '../vegas-authentic-district.js';
function fixture(){
 const scene=new THREE.Scene(),sun=new THREE.DirectionalLight(0xffffff,2);sun.position.set(-100,300,100);scene.add(sun);
 const renderer={shadowMap:{enabled:false,type:THREE.BasicShadowMap,autoUpdate:true,needsUpdate:false}};
 return {scene,sun,renderer,camera:new THREE.PerspectiveCamera(),controls:{target:new THREE.Vector3(0,2,0)},tileRevision:()=>0};
}
function batch(game,{count=2,x=0,fine=false,frond=false,original=true,group=null,map=true}={}){
 group ||= new THREE.Group();if(!group.parent){group.userData.authenticVegas=true;game.scene.add(group);}
 const geometry=frond?createPalmFrondGeometry():new THREE.BoxGeometry(1,6,1),texture=frond&&map?new THREE.DataTexture(new Uint8Array([255,255,255,255,255,255,255,0,255,255,255,0,255,255,255,255]),2,2):null;
 const material=new THREE.MeshStandardMaterial(frond?{map:texture,alphaTest:.55,side:THREE.DoubleSide}:{});
 const mesh=new THREE.InstancedMesh(geometry,material,count);mesh.name=frond?'Property / leaf / frond':'Property / limestone / box';mesh.userData={authenticVegas:true,vegasFineDetail:fine||frond};mesh.castShadow=original;
 const m=new THREE.Matrix4();for(let i=0;i<count;i++){m.makeTranslation(x+i*.2,3,0);mesh.setMatrixAt(i,m);}mesh.instanceMatrix.needsUpdate=true;group.add(mesh);return mesh;
}
const originalWindow=globalThis.window;globalThis.window=new EventTarget();
try{
 const game=fixture(),near=batch(game),far=batch(game,{x:5000}),fine=batch(game,{fine:true,count:500}),oversize=batch(game,{count:2401}),frond=batch(game,{frond:true,original:false}),waiting=batch(game,{frond:true,map:false,original:true});
 const leafMaterial=frond.material,leafMap=leafMaterial.map,leafVersion=leafMaterial.version,customDepth=new THREE.MeshDepthMaterial({map:leafMap,alphaTest:.55});frond.customDepthMaterial=customDepth;
 const receiver=near.receiveShadow,originalMap=new THREE.WebGLRenderTarget(8,8);game.sun.shadow.map=originalMap;let oldDisposals=0;originalMap.addEventListener('dispose',()=>oldDisposals++);
 const fx=createCityContactShadows(game,{maxCasters:12,maxAuthoredGroups:4,mapSize:256});
 assert(near.castShadow,'near instanced structural geometry enters the real shadow pass');assert(!far.castShadow,'instance-space bounds exclude far geometry even when the object origin is near');
 assert(!fine.castShadow,'fine fa?ade/window instances cannot silently enter the depth pass');assert(!oversize.castShadow,'one oversized batch cannot bypass instance and triangle budgets');assert(!waiting.castShadow,'unloaded alpha foliage cannot cast an opaque rectangle');
 assert(frond.castShadow,'loaded photographed foliage can cast with its native alpha-tested material');assert.equal(frond.material,leafMaterial);assert.equal(frond.material.map,leafMap);assert.equal(frond.material.alphaTest,.55);assert.equal(frond.material.side,THREE.DoubleSide);assert.equal(frond.material.version,leafVersion);assert.equal(frond.customDepthMaterial,customDepth,'the controller preserves custom/native depth materials');
 assert(fx.stats().instancedBatches>0);assert(fx.stats().triangles<=fx.stats().maxTriangles);assert(fx.stats().authoredGroups<=4);assert.equal(fx.stats().rejectedOversize,1);
 game.renderer.shadowMap.needsUpdate=false;fx.update(250);assert.equal(game.renderer.shadowMap.needsUpdate,false,'unchanged batch matrices and alpha surfaces reuse the existing map');
 const m=new THREE.Matrix4().makeTranslation(.4,3,0);near.setMatrixAt(0,m);near.instanceMatrix.needsUpdate=true;fx.update(500);assert.equal(game.renderer.shadowMap.needsUpdate,true,'instance-matrix changes dirty the depth map');
 game.renderer.shadowMap.needsUpdate=false;frond.material.alphaTest=.6;fx.update(750);assert.equal(game.renderer.shadowMap.needsUpdate,true,'alpha/material changes invalidate cached foliage shadows');
 waiting.material.map=leafMap;waiting.material.needsUpdate=true;fx.update(1000);
 assert(fx.stats().casters<=12&&fx.stats().frondBatches<=4);assert.equal(fine.castShadow,false);assert.equal(far.castShadow,false);
 game.sun.intensity=0;fx.update(1250);assert.equal(fx.stats().casters,0);assert.equal(game.sun.castShadow,false,'zero sunlight skips the actual depth pass');game.sun.intensity=2;fx.update(1500);
 const fresh=batch(game,{x:8000});game.authenticDistrict={root:fresh.parent};fx.update(1501);assert.equal(fresh.castShadow,false,'new authored district identity bypasses the interval before the next render');
 const detached=near.parent;game.scene.remove(detached);fx.update(1750);assert.equal(near.castShadow,true,'streamed-out assets regain their original flags immediately');assert.equal(near.receiveShadow,receiver);
 let ownedDisposals=0;game.sun.shadow.map=new THREE.WebGLRenderTarget(8,8);game.sun.shadow.map.addEventListener('dispose',()=>ownedDisposals++);
 fx.dispose();fx.dispose();assert.equal(ownedDisposals,1);assert.equal(oldDisposals,0);assert.equal(game.sun.shadow.map,originalMap);assert.equal(game.renderer.shadowMap.enabled,false);assert.equal(game.renderer.shadowMap.autoUpdate,true);assert.equal(game.renderer.shadowMap.needsUpdate,false);
 assert.equal(far.castShadow,true);assert.equal(fine.castShadow,true);assert.equal(oversize.castShadow,true);assert.equal(frond.castShadow,false);assert.equal(frond.material,leafMaterial);assert.equal(frond.material.map,leafMap);assert.equal(frond.customDepthMaterial,customDepth);
 const capped=fixture();for(let i=0;i<8;i++)batch(capped,{x:i*5,count:100});const cap=createCityContactShadows(capped,{maxCasters:3,maxAuthoredGroups:2,maxTriangles:1500});
 assert(cap.stats().casters<=3&&cap.stats().authoredGroups<=2&&cap.stats().triangles<=1500);let trueFlags=0;capped.scene.traverse(mesh=>{if(mesh.isMesh&&mesh.castShadow)trueFlags++;});assert.equal(trueFlags,cap.stats().casters,'no initially enabled authored batch remains outside the selected budget');cap.dispose();
 for(const mode of ['lowGpu','mobileMap','cpu']){
  const reduced=fixture();if(mode==='cpu')reduced.renderer.isCPURenderer=true;else reduced[mode]=true;const mesh=batch(reduced),count=reduced.scene.children.length,control=createCityContactShadows(reduced);assert.equal(control.stats().enabled,false);assert.equal(reduced.renderer.shadowMap.enabled,false);assert.equal(reduced.scene.children.length,count);assert.equal(mesh.castShadow,true,'reduced profiles retain source state while keeping shadow rendering disabled');control.dispose();
 }
 const removed=fixture(),removedMesh=batch(removed),removedControl=createCityContactShadows(removed);assert.equal(removedControl.stats().casters,1);removed.renderer.shadowMap.needsUpdate=false;removed.scene.remove(removedMesh.parent);removedControl.update(250);assert.equal(removed.renderer.shadowMap.needsUpdate,true,'removal clears a cached silhouette even when view and tile revision stay unchanged');removedControl.dispose();
 const actual=fixture();actual.controls.target.set(-2005,146,3070);actual.camera.position.copy(actual.controls.target);actual.buildings=new Map();actual.loaded=new Map();actual.origin=[666449.782,4001061.814];actual.renderer.capabilities={maxAttributes:16};
 const district=createAuthenticVegasDistrict(actual);actual.authenticDistrict=district;await district.ready;assert(district.root.visible,'the material-ready district is visible before measuring its shadow budget');
 const leaf=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);district.root.traverse(mesh=>{if(mesh.isMesh&&/\/ frond$/.test(mesh.name))mesh.material.map=leaf;});
 const control=createCityContactShadows(actual);let casting=0;district.root.traverse(mesh=>{if(mesh.isMesh&&mesh.castShadow)casting++;});assert.equal(casting,control.stats().authoredBatches);assert(casting>0&&control.stats().triangles>0,'the ready real district enrolls visible structural and foliage batches');assert(control.stats().triangles<=180000);assert(control.stats().authoredGroups<=4);
 console.log('ACTUAL_DISTRICT_SHADOW_BUDGET',JSON.stringify({district:district.stats(),shadows:control.stats()}));control.dispose();district.dispose();leaf.dispose();
 console.log('PASS authored contact shadows: instance bounds, coarse/fine selection, batch/triangle/group caps, native alpha foliage, matrix/material invalidation, dark-sun skip, new-root refresh, reduced profiles and full state restoration');
}finally{if(originalWindow===undefined)delete globalThis.window;else globalThis.window=originalWindow;}
