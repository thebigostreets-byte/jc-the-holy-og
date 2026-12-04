import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from '../three.module.js';
import {buildParcelYards} from '../parcel-yards.js';
const features=JSON.parse(readFileSync('data/parcel-yards/C09_R14.json','utf8'));
assert(features.length>500,'pilot must contain actual yard polygons');
const group=new THREE.Group(),ground=new THREE.Group();ground.name='ground_inferred';group.position.set(-8500,0,3500);
const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,1000,0,0,0,0,-1000,1000,0,-1000],3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,0,1,1,1],2));const texture=new THREE.Texture(),material=new THREE.MeshStandardMaterial({map:texture});ground.add(new THREE.Mesh(geometry,material));group.add(ground);
const sample=(x,z)=>x< -8500||x> -7500||z<2500||z>3500?NaN:37+x*.002+z*.003;
const root=buildParcelYards(THREE,group,features,sample);
assert.equal(root.children.length,2,'all front and back yards use two draw batches');assert(root.userData.yardParcels>400,'retain substantive Spring Valley coverage');
for(const mesh of root.children){assert.equal(mesh.material.map,texture,'retain actual ground imagery');const p=mesh.geometry.getAttribute('position'),uv=mesh.geometry.getAttribute('uv');assert(p.count>0);for(let i=0;i<p.count;i++){const x=p.getX(i)+group.position.x,z=p.getZ(i)+group.position.z;assert(Math.abs(p.getY(i)-sample(x,z)-.035)<.001,'follow sampled terrain');assert(Math.abs(uv.getX(i)-(x+8500)/1000)<.001);assert(Math.abs(uv.getY(i)-(3500-z)/1000)<.001);}}
assert.equal(buildParcelYards(THREE,new THREE.Group(),features,sample),null,'no guessed ground without source terrain');
console.log(`Verified ${root.userData.yardParcels} source parcel yards render in two batches with terrain heights and source aerial UVs.`);
