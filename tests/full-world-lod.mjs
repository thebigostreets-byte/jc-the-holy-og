import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createLowGpuLod} from '../low-gpu.js';
const buildings=new Map();
for(let i=0;i<100;i++){
 const object=new THREE.Group();object.userData={buildingId:String(i),collider:{min:[-1,0,-1],max:[1,4,1]}};
 object.position.x=i===99?30000:i;buildings.set(String(i),object);
}
const chunks=new Map([['0',{}]]),edits=new Map([['1',{state:'destroyed'}]]);buildings.get('2').userData.vegasReplacedFootprint=true;
let hidden;
const game={fullWorldMode:true,buildings,chunks,edits,controls:{target:new THREE.Vector3()},tileRevision:()=>0,setProxyDetailBuildings:ids=>hidden=new Set(ids)};
const lod=createLowGpuLod(game,{limit:8,distance:30,landmarkLimit:2});lod.update(0);
assert.equal(lod.stats().visibleDetailBuildings,97,'full world shows every live detailed building above the low-GPU cap');
assert.equal(hidden.size,97,'interactive sections replacing resident geometry contain all their live detailed buildings');
assert.equal(buildings.get('99').visible,true,'detail beyond nearby range stays visible in full-world mode');
for(const id of ['0','1','2'])assert.equal(buildings.get(id).visible,false,'destroyed and replaced building footprints stay hidden');
assert.equal(lod.stats().detailLimit,null);assert.equal(lod.stats().rangeMeters,null);assert.equal(lod.stats().fullWorld,true);
game.fullWorldMode=false;lod.update(300);
assert.equal(lod.stats().visibleDetailBuildings,8,'explicit nearby mode restores the device budget');
assert.equal(buildings.get('99').visible,false);assert.equal(lod.stats().detailLimit,8);
lod.dispose();assert.equal(buildings.get('99').visible,true);assert.equal(buildings.get('0').visible,false);
console.log('PASS full-world low-GPU visibility: every live interactive building remains visible beyond distance/count caps; destruction/replaced footprints stay hidden; explicit nearby mode restores device limits.');
