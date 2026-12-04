import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createCPURenderer} from '../cpu-renderer.js';

const painted=[];
const context={setTransform(){},fillRect(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){painted.push(this.fillStyle);},save(){},restore(){},clip(){},transform(){},drawImage(image){painted.push(`image:${image.id}`);}};
const canvas={style:{},getContext:()=>context};
const renderer=createCPURenderer(THREE,canvas,{maxTriangles:96,maxObjects:4,maxInstances:8,maxInstanceTests:1000,priorityDistance:50});renderer.setSize(800,600);
const camera=new THREE.PerspectiveCamera(60,4/3,.1,1000);camera.lookAt(0,0,-1);
const scene=new THREE.Scene(),district=new THREE.Group();scene.add(district);
// Same two-batch wall/roof layout as city-proxy-tiles. Authored instance order
// is unrelated to the player: the nearest visible building is the final entry.
const walls=new THREE.InstancedMesh(new THREE.BoxGeometry(2,4,2),new THREE.MeshBasicMaterial({color:0x145be8}),400);
const roofs=new THREE.InstancedMesh(new THREE.BoxGeometry(2,.24,2),new THREE.MeshBasicMaterial({color:0xdf2118}),400);
for(let i=0;i<400;i++){
 const x=i===399?0:500+i,z=i===399?-12:-100;
 walls.setMatrixAt(i,new THREE.Matrix4().makeTranslation(x,0,z));
 roofs.setMatrixAt(i,new THREE.Matrix4().makeTranslation(x,2.12,z));
}
walls.instanceMatrix.needsUpdate=true;roofs.instanceMatrix.needsUpdate=true;district.add(walls,roofs);
const matrices=walls.instanceMatrix.array.slice(),roofMatrices=roofs.instanceMatrix.array.slice();
renderer.render(scene,camera);
assert(painted.includes(walls.material.color.getStyle()),'the visible late-index wall must render');
assert(painted.includes(roofs.material.color.getStyle()),'the roof batch must share its district budget with walls');
assert.equal(renderer.info.cpu.instances,2,'offscreen instances do not spend the draw cap');
assert.equal(renderer.info.cpu.instanceTests,800);
assert(renderer.info.cpu.trianglesVisited<=96);assert(renderer.info.cpu.objects<=4);
assert.deepEqual(walls.instanceMatrix.array,matrices);assert.deepEqual(roofs.instanceMatrix.array,roofMatrices);

// All visible: a long roof batch still cannot preempt the closest wall batch.
painted.length=0;
for(let i=0;i<400;i++){
 walls.setMatrixAt(i,new THREE.Matrix4().makeTranslation(0,0,-12-i*2));
 roofs.setMatrixAt(i,new THREE.Matrix4().makeTranslation(0,2.12,-12-i*2));
}
walls.instanceMatrix.needsUpdate=true;roofs.instanceMatrix.needsUpdate=true;
renderer.render(scene,camera);
assert(painted.includes(walls.material.color.getStyle()));assert(painted.includes(roofs.material.color.getStyle()));
assert(renderer.info.cpu.instances<=8);assert(renderer.info.cpu.trianglesVisited<=96);

const priorityScene=new THREE.Scene();district.removeFromParent();priorityScene.add(district);
for(let i=0;i<8;i++){const far=new THREE.Mesh(new THREE.BoxGeometry(5,5,5),new THREE.MeshBasicMaterial());far.position.z=-100-i;priorityScene.add(far);}
painted.length=0;renderer.render(priorityScene,camera);
assert(painted.includes(walls.material.color.getStyle()));
assert(painted.includes(roofs.material.color.getStyle()),'a nearby second batch precedes distant road roots');

// Explicit inspection limit bounds planning independently of rendering.
const bounded=createCPURenderer(THREE,canvas,{maxTriangles:96,maxInstances:8,maxInstanceTests:16,priorityDistance:50});bounded.setSize(800,600);bounded.render(priorityScene,camera);
assert.equal(bounded.info.cpu.instanceTests,16);assert(bounded.info.cpu.budgetLimited);
assert(bounded.info.cpu.instances<=8);assert(bounded.info.cpu.trianglesVisited<=96);

// A source index beyond this frame's inspection allowance is discovered on a
// later frame. Every batch gets a turn instead of a large first batch taking all.
for(let i=0;i<400;i++){
 const x=i===399?0:500+i;
 walls.setMatrixAt(i,new THREE.Matrix4().makeTranslation(x,0,-12));
 roofs.setMatrixAt(i,new THREE.Matrix4().makeTranslation(x,2.12,-12));
}
walls.instanceMatrix.needsUpdate=true;roofs.instanceMatrix.needsUpdate=true;
painted.length=0;
for(let frame=0;frame<110;frame++){
 bounded.render(priorityScene,camera);assert(bounded.info.cpu.instanceTests<=16);assert(bounded.info.cpu.trianglesVisited<=96);
}
assert(painted.includes(walls.material.color.getStyle()),'bounded scanning eventually discovers the late wall');
assert(painted.includes(roofs.material.color.getStyle()),'bounded scanning also reaches the second batch');

// Dense roads must not monopolize drawing; character sprites have no triangle
// cost and remain submitted even when geometry has hit its global ceiling.
const denseScene=new THREE.Scene(),road=new THREE.PlaneGeometry(20,20,32,32);
for(let i=0;i<10;i++){const mesh=new THREE.Mesh(road,new THREE.MeshBasicMaterial());mesh.position.z=-5-i*.01;denseScene.add(mesh);}
const avatar=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.Texture({width:32,height:32,id:'JC'})}));avatar.position.z=-30;denseScene.add(avatar);
const dense=createCPURenderer(THREE,canvas,{maxTriangles:96,maxMeshTriangles:12});dense.setSize(800,600);painted.length=0;dense.render(denseScene,camera);
assert(painted.includes('image:JC'),'the player remains visible after dense road drawing');
assert(dense.info.cpu.objects>=9,'each dense mesh leaves budget for other roots');
assert(dense.info.cpu.trianglesVisited<=96);dense.dispose();

// Large ground triangles clipped at the near plane sort by linear camera
// distance. NDC averages incorrectly put them in front of nearby actors.
const depthScene=new THREE.Scene(),ground=new THREE.BufferGeometry();
ground.setAttribute('position',new THREE.Float32BufferAttribute([-100,-2,-1000,100,-2,-1000,0,-2,1],3));
depthScene.add(new THREE.Mesh(ground,new THREE.MeshBasicMaterial()));
avatar.removeFromParent();avatar.position.set(0,0,-10);depthScene.add(avatar);
const depth=createCPURenderer(THREE,canvas);depth.setSize(800,600);painted.length=0;depth.render(depthScene,camera);
assert.equal(painted.at(-1),'image:JC','clipped distant ground paints before the nearby player');
// Explicit Three render order remains authoritative over painter distance.
avatar.renderOrder=-1;painted.length=0;depth.render(depthScene,camera);
assert.notEqual(painted.at(-1),'image:JC');depth.dispose();
renderer.dispose();bounded.dispose();
console.log('PASS nearby walls/roofs, bounded shared inspection, dense roads, source integrity, player submission and clipped-ground depth ordering');
