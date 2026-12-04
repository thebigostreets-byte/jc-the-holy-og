import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {addStreetDetail} from '../mapped-street-detail.js';
import {maskedWallUV} from '../physical-building-materials.js';
import {buildCountyPavementGeometry} from '../city-roads.js';
const scene=new THREE.Group(),group=new THREE.Group();
const building=new THREE.Group();building.userData={buildingId:'source',collider:{min:[-5,0,-5],max:[5,10,5]}};group.add(building);
const data={lights:[[1,1]],signals:[[20,20]],drives:[[[1,1],[1,8]]],pools:[[[[1,1],[3,1],[3,3],[1,3],[1,1]]]],buildings:[[0,0,'Apartments']]};
const roads={nearestRoad:()=>({point:{x:20,z:20},normal:{x:1,z:0},tangent:{x:0,z:1},width:12}),isRoadway:()=>false};
addStreetDetail(scene,group,data,()=>10,roads);
assert.equal(building.userData.mappedUse,'Apartments');assert.equal(scene.getObjectByName('Mapped street fixtures · pole').count,3);
for(const name of ['Mapped pool','Mapped driveway','Mapped street fixtures · green'])assert(scene.getObjectByName(name));
const coords=[],normals=[];
for(const [offset,height] of [[0,3],[20,5]])for(const [d,y] of [[0,0],[4,0],[4,height],[0,height]]){
 coords.push(offset+d,y,d);normals.push(-Math.SQRT1_2,0,Math.SQRT1_2);
}
const uv=maskedWallUV(new THREE.Float32BufferAttribute(coords,3),new THREE.Float32BufferAttribute(normals,3));
for(let i=0;i<2;i++)assert.deepEqual([...uv.slice(i*8,i*8+8)].map(x=>Math.round(x)),[0,0,1,0,1,1,0,1]);
const terrain=(x,z)=>.01*(x-10)**2,mesh=await buildCountyPavementGeometry([{rings:[[[0,0],[20,0],[20,10],[0,10],[0,0]]]}],terrain);
assert(mesh.positions.length>18);for(let i=0;i<mesh.positions.length;i+=3)assert(Math.abs(mesh.positions[i+1]-terrain(mesh.positions[i],mesh.positions[i+2])-.04)<1e-5);
console.log('PASS mapped fixture geometry, property matching, rotated walls and ground-following pavement');
