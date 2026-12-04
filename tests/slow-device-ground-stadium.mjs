import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as THREE from '../three.module.js';
import {installAerialTileTexture,installPersistentAerialGroundTexture} from '../ground-sampling.js';
import {createAngelicStadium,stadiumBlocked} from '../angelic-stadium.js';
import {readGraphicsQuality} from '../hd-quality.js';
globalThis.location={search:'?quality=mobile'};globalThis.matchMedia=()=>({matches:true});Object.defineProperty(globalThis,'navigator',{value:{deviceMemory:2,hardwareConcurrency:4},configurable:true});
assert.equal(readGraphicsQuality(),'integrated');location.search='?quality=hd';assert.equal(readGraphicsQuality(),'hd');
const group=new THREE.Group(),ground=new THREE.Group();ground.name='ground_inferred';group.add(ground);
const p=new THREE.BufferGeometry();p.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,1],2));
const low=new THREE.Texture(),sharp=new THREE.Texture(),mat=new THREE.MeshStandardMaterial({map:low,name:'NAIP_ground'});mat.userData.jcPersistentAerialTile='C00_R00';ground.add(new THREE.Mesh(p,mat));
const uv=p.attributes.uv.array.slice(),section={id:'C00_R00',bounds:[0,0,1000,1000]},attr=(a,n)=>new THREE.BufferAttribute(a,n);
assert(installAerialTileTexture(group,section,[0,0,35000,35000],sharp,attr));
assert.equal(mat.map,sharp);assert.deepEqual(p.attributes.uv.array,uv);
assert.equal(installPersistentAerialGroundTexture(group,section,[0,0,35000,35000],low,attr).length,0);assert.equal(mat.map,sharp);
const stadium=createAngelicStadium({origin:[666449.782,4001061.814]},()=>670);
assert(stadium&&stadium.children.length<=8);assert(stadiumBlocked(stadium.userData.stadiumCollision,stadium.position.x,675,stadium.position.z));assert(!stadiumBlocked(stadium.userData.stadiumCollision,stadium.position.x,800,stadium.position.z));
const source=fs.readFileSync('jc-map-game.js','utf8'),start=source.indexOf("    case 'firebolt':case 'hellfire-nova':{"),end=source.indexOf("    case 'shadow-lance':",start);assert(start>0);
for(const id of ['firebolt','hellfire-nova']){
 const fires=[],context={id,COMBAT_EFFECTS:{[id]:{radius:100}},near:(_,count)=>Array.from({length:count},()=>({userData:{buildingId:'test',heightMetres:20},getWorldPosition:v=>v.set(0,670,0)})),THREE,emergencyDirector:{startFire:d=>fires.push(d)},ringAt(){},player:{position:new THREE.Vector3()}};
 vm.runInNewContext('switch(id){'+source.slice(start,end)+'}',context);assert.equal(fires.length,id==='firebolt'?1:3);assert.equal(fires[0].source,'satan');
}
console.log('PASS low-device defaults, sharp ground upgrade survival, stadium collision and dark-power ignition');
