import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createPersonalCarSprite} from '../vehicle-sprites.js';
import {createVolumeCrowd} from '../volume-crowd.js';
import {createBuildingImpostors} from '../building-impostors.js';
const car=new THREE.Group(),model=new THREE.Group(),divine=new THREE.Group(),halo=new THREE.Object3D();
halo.name='floating gold roof halo';divine.add(halo);car.add(model,divine);car.userData.faction='jesus';
const solidBody=new THREE.Mesh(new THREE.BoxGeometry(2,1,4),new THREE.MeshBasicMaterial());model.add(solidBody);
const vehicle=createPersonalCarSprite(car,model,divine),camera=new THREE.PerspectiveCamera();
for(const position of [[2,1,4],[-2,1,-4],[0,100,0]]){camera.position.set(...position);vehicle.update(camera);assert.equal(model.visible,true);assert.equal(halo.visible,true);}
assert.equal(car.children.some(o=>o.isSprite),false,'personal car never turns into a flat photo');
assert.equal(car.getObjectById(solidBody.id),solidBody,'retain authored body geometry');
car.userData.faction='satan';vehicle.update(camera);assert.equal(halo.visible,false);vehicle.dispose();

const root=new THREE.Group(),crowd=createVolumeCrowd(root,{capacity:48}),center=new THREE.Vector3();
const npcs=Array.from({length:90},(_,slot)=>({id:String(slot),slot,faction:'civilian',sprite:new THREE.Object3D(),position:new THREE.Vector3(slot*.6,1.55,0),gait:slot,moving:true,hasWeapon:slot===4}));
npcs[0].inVehicle=true;npcs[1].collapse={};crowd.update(npcs,center,0);
assert.equal(crowd.stats().active,48);assert.equal(crowd.stats().drawBatches,10);assert.ok(crowd.stats().trianglesPerPerson<600,'geometry budget stays bounded');
assert.equal(npcs[0].volumeVisible,false,'boarded people do not stand through their car');assert.equal(npcs[1].volumeVisible,false);
assert.equal(npcs[2].volumeVisible,true);assert.equal(npcs[49].volumeVisible,true);assert.equal(npcs[50].volumeVisible,false,'nearest selection obeys instance budget');
const batches=root.children.filter(o=>o.isInstancedMesh);assert.equal(batches.length,10);
for(const mesh of batches){assert.equal(mesh.count,48);assert.equal(mesh.material.transparent,false);assert.equal(mesh.material.depthWrite,true);assert.ok([...mesh.instanceMatrix.array].every(Number.isFinite));assert.ok(mesh.geometry.attributes.position.count>8);}
const matrix=new THREE.Matrix4();batches.find(o=>o.name.endsWith('shoeL')).getMatrixAt(0,matrix);assert.ok(matrix.elements[13]<1,'feet remain grounded rather than floating at sprite midpoint');
const old=[...batches[0].instanceMatrix.array];assert.equal(crowd.update(npcs,center,20),false,'bounded visual update cadence');assert.deepEqual([...batches[0].instanceMatrix.array],old);
crowd.update(npcs,new THREE.Vector3(500,0,500),100);assert.equal(crowd.stats().active,0);assert.ok(npcs.every(n=>!n.volumeVisible));
let releases=0;for(const mesh of batches)mesh.geometry.addEventListener('dispose',()=>releases++);crowd.dispose();assert.equal(releases,10);assert.equal(root.children.length,0);

// Software rendering cannot capture WebGL atlas targets; it retains the real
// scene meshes and allocates no billboard textures.
const scene=new THREE.Scene(),building=new THREE.Group();building.userData.heightMetres=60;building.add(new THREE.Mesh(new THREE.BoxGeometry(20,60,20),new THREE.MeshBasicMaterial()));const parent=new THREE.Group();parent.userData.jcThemeApplied=true;parent.add(building);scene.add(parent);
const impostors=createBuildingImpostors({scene,camera,renderer:{isCPURenderer:true},buildings:new Map([['a',building]]),chunks:new Map()});impostors.update(0,.016,true);assert.equal(impostors.stats().buildings,0);assert.equal(impostors.stats().textureBytes,0);assert.equal(building.visible,true);impostors.dispose();
console.log('Solid nearby visuals: authored 3D car retained; 48-person/10-batch crowd bound, finite grounded matrices and disposal; CPU buildings keep meshes without render-target captures.');
