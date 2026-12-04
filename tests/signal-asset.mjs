import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {addStreetDetail} from '../mapped-street-detail.js';
const root=new THREE.Group(),group=new THREE.Group();
const roads={nearestRoad:()=>({point:{x:100,z:200},normal:{x:1,z:0},tangent:{x:0,z:1},width:10}),isRoadway:()=>false};
addStreetDetail(root,group,{signals:[[100,200]]},()=>12,roads);
const byName=new Map(root.children.map(mesh=>[mesh.name,mesh]));
for(const [kind,count] of Object.entries({base:1,pole:2,housing:3,backplate:2,pedestrian:1,visor:6,red:2,amber:2,green:2})){
 const mesh=byName.get('Mapped street fixtures · '+kind);assert.ok(mesh,kind);assert.equal(mesh.count,count,kind);
}
const base=byName.get('Mapped street fixtures · base'),matrix=new THREE.Matrix4(),position=new THREE.Vector3();
base.getMatrixAt(0,matrix);position.setFromMatrixPosition(matrix);
assert.equal(position.x,107);assert.equal(position.z,200);assert.ok(Math.abs(position.y-12.12)<.001);
assert.equal(group.children.length,0,'signal does not add or alter building geometry');
console.log('PASS mapped signal: road-side anchor, two heads, visors, pedestrian box, and untouched buildings');
