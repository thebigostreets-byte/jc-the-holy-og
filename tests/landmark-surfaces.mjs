import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as THREE from '../three.module.js';
import {installAuthoredLandmark,AUTHORED_LANDMARKS} from '../authored-landmarks.js';
import {installLuxorVariant} from '../luxor-variants.js';
import {applyLandmarkSurfaces,landmarkUV,landmarkSurface,imageMaskedFacadeUV} from '../landmark-surfaces.js';
const texture=name=>Object.assign(new THREE.Texture(),{name});
const library={photos:Array.from({length:6},(_,i)=>texture('photo-'+i)),physical:Array.from({length:6},(_,i)=>texture('physical-'+i)),generated:{bronze:texture('bronze'),bloodbay:texture('bloodbay'),obsidian:texture('obsidian'),scarletspire:texture('scarletspire'),ashenkeep:texture('ashenkeep'),asphalt:texture('asphalt'),sidewalk:texture('sidewalk')}};
const maskBuilding=new THREE.Group(),leftPanel=new THREE.Mesh(new THREE.PlaneGeometry(5,10),new THREE.MeshBasicMaterial()),rightPanel=new THREE.Mesh(new THREE.PlaneGeometry(5,10),new THREE.MeshBasicMaterial());
maskBuilding.add(leftPanel,rightPanel);leftPanel.position.set(2.5,5,0);rightPanel.position.set(7.5,5,0);
const imageUV=imageMaskedFacadeUV(THREE,maskBuilding,[leftPanel,rightPanel]),uvRange=mesh=>{const values=mesh.attributes.uv.array,us=[];for(let i=0;i<values.length;i+=2)us.push(values[i]);return [Math.min(...us),Math.max(...us)];};
assert.deepEqual(uvRange(imageUV.get(leftPanel)),[0,.5],'first adjacent facade panel receives only its portion of one image');
assert.deepEqual(uvRange(imageUV.get(rightPanel)),[.5,1],'second panel continues the same image without restarting a repeat');
const load=async path=>new Uint8Array(await fs.readFile(new URL('../'+path,import.meta.url)));
for(const id of [...Object.keys(AUTHORED_LANDMARKS),'NGA14-369223']){
 const building=new THREE.Group();building.userData={buildingId:id,collider:{min:[-20,0,-20],max:[20,95.876,20]}};
 if(id==='NGA14-369223')await installLuxorVariant(THREE,building,load,'standard');else await installAuthoredLandmark(THREE,building,load);
 const before=building.children.reduce((n,m)=>n+(m.geometry.index?.count||m.geometry.attributes.position.count),0);
 const bounds=new THREE.Box3().setFromObject(building).clone();
 const count=applyLandmarkSurfaces(THREE,building,library);assert.ok(count>=2);
 assert.equal(applyLandmarkSurfaces(THREE,building,library),0,'idempotent');
 assert.ok(new THREE.Box3().setFromObject(building).min.distanceTo(bounds.min)<.001);
 assert.ok(new THREE.Box3().setFromObject(building).max.distanceTo(bounds.max)<.001);
 assert.equal(building.children.reduce((n,m)=>n+(m.geometry.index?.count||m.geometry.attributes.position.count),0),before,'triangle topology preserved');
 for(const mesh of building.children){if(!mesh.material.userData.landmarkSurface)continue;assert.ok([...mesh.geometry.attributes.uv.array].every(Number.isFinite));assert.ok(mesh.material.map);assert.equal(mesh.material.userData.jcNightIntensity,0,'dummy textures without window masks cannot make whole walls glow');}
 if(id==='NGA14-509292'){assert.equal(building.children.find(m=>m.name==='shaft_00').material.map,library.physical[1]);assert.equal(building.children.find(m=>m.name==='main_pod').material.map,library.generated.scarletspire);}
 if(id==='NGA14-369223'){const glass=building.children.find(m=>m.material.name==='glass');assert.equal(glass.material.map,null,'holy Luxor has no dark facade overlay');assert.equal(glass.material.color.getHex(),0xffffff);assert.equal(building.children.find(m=>m.material.name==='stone').material.color.getHex(),0xffffff);}
 if(id==='NGA14-395311'){const glass=building.children.find(m=>/glass/.test(m.material.name));assert.equal(glass.material.map,library.generated.bloodbay);assert.equal(glass.material.map.wrapS,THREE.ClampToEdgeWrapping,'facade image does not repeat');assert.equal(glass.material.userData.landmarkSurface.imageMasked,true);}
 if(id==='NGA14-536759')assert.equal(building.children.find(m=>m.material.name==='hell_stone').material.map,library.generated.ashenkeep);
 if(id==='NGA14-536631')assert.equal(building.children.find(m=>/glass/.test(m.material.name)).material.color.getHexString(),'b91f2f');
}
const cylinder=new THREE.CylinderGeometry(10,10,30,32);
const mapped=landmarkUV(THREE,cylinder,[12,12],true),uv=mapped.attributes.uv,pos=mapped.attributes.position;
for(let i=0;i<pos.count;i+=3){if(pos.getY(i)===pos.getY(i+1)&&pos.getY(i)===pos.getY(i+2))continue;assert.ok(Math.max(uv.getX(i),uv.getX(i+1),uv.getX(i+2))-Math.min(uv.getX(i),uv.getX(i+1),uv.getX(i+2))<.3,'cylinder wrap seam does not stretch across circumference');}
assert.equal(landmarkSurface('NGA14-369223',{name:'basin',material:{name:'water'}},library),null);
assert.equal(applyLandmarkSurfaces(THREE,new THREE.Group(),library),0);
console.log('PASS: six landmark finishes, finite metric/sloped/cylindrical UVs, red 666, unchanged geometry bounds, idempotence and non-glowing fallback.');
// Exercise shared window-mask binding and the real day/night material branch.
const {loadPhotoFacades,getFacadeEmissiveMap}=await import('../photo-facades.js?v=291');
globalThis.matchMedia=()=>({matches:false});
globalThis.Image=class{width=1254;height=1254;set src(value){queueMicrotask(()=>this.onload());}};
globalThis.document={createElement(){return {width:0,height:0,getContext(){return {drawImage(){},getImageData(x,y,w,h){return {data:new Uint8ClampedArray(w*h*4)};},putImageData(){}};}};}};
const photos=await loadPhotoFacades();const building=new THREE.Group();building.userData={buildingId:'NGA14-509292',collider:{min:[-20,0,-20],max:[20,80,20]}};
await installAuthoredLandmark(THREE,building,load);applyLandmarkSurfaces(THREE,building,{...library,photos,generated:{...library.generated,scarletspire:null}});
const pod=building.children.find(m=>m.name==='main_pod');
assert.equal(pod.material.emissiveMap,getFacadeEmissiveMap(photos[5]));assert.equal(pod.material.userData.jcNightIntensity,.75);
const {loadGeneratedMaterials}=await import('../generated-materials.js');const generated=await loadGeneratedMaterials(['scarletspire']);
const generatedBuilding=new THREE.Group();generatedBuilding.userData={buildingId:'NGA14-509292',collider:{min:[-20,0,-20],max:[20,80,20]}};
await installAuthoredLandmark(THREE,generatedBuilding,load);applyLandmarkSurfaces(THREE,generatedBuilding,{...library,photos,generated:{...library.generated,...generated}});
const generatedPod=generatedBuilding.children.find(m=>m.name==='main_pod');
assert.equal(generatedPod.material.map,generated.scarletspire);assert.ok(generatedPod.material.emissiveMap,'AI facade regions produce a separate window-emission mask');assert.equal(generatedPod.material.userData.jcNightIntensity,.75);
const vm=await import('node:vm');const source=await fs.readFile(new URL('../jc-map-game.js',import.meta.url),'utf8');
const code=source.slice(source.indexOf('function applyBuildingTheme('),source.indexOf('function setBuildingNightMode('));
const context=vm.createContext({game:{edits:new Map()},buildingNightMode:false});vm.runInContext(code,context);
context.applyBuildingTheme(pod,'NGA14-509292');assert.equal(pod.material.emissiveIntensity,.75,'Strat skyline lighting stays on in daytime');
context.buildingNightMode=true;context.applyBuildingTheme(pod,'NGA14-509292');assert.equal(pod.material.emissiveIntensity,.75,'daytime first does not erase night brightness');
console.log('PASS: shared window masks and actual game day/night lighting.');
