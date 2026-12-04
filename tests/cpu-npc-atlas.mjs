import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createCPURenderer} from '../cpu-renderer.js';
import {createAtlasBatch,writeAtlasFrame} from '../image-cutout-engine.js';
const samples=[];let polygon=[],matrix,opaqueFills=0;
const ctx={setTransform(){},fillRect(){},beginPath(){polygon=[];},moveTo(x,y){polygon.push([x,y]);},lineTo(x,y){polygon.push([x,y]);},closePath(){},fill(){opaqueFills++;},save(){},restore(){},clip(){},transform(...m){matrix=m;},drawImage(){
 const [a,b,c,d,e,f]=matrix,det=a*d-b*c;
 samples.push(polygon.map(([x,y])=>[(d*(x-e)-c*(y-f))/det,(-b*(x-e)+a*(y-f))/det]));
}};
const canvas={style:{},getContext:()=>ctx};
const renderer=createCPURenderer(THREE,canvas,{maxTriangles:100,maxTexturedTriangles:100});renderer.setSize(800,600);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(60,4/3,.1,100);camera.lookAt(0,0,-1);
const texture=new THREE.Texture({width:400,height:400});
const material=new THREE.MeshBasicMaterial({map:texture,transparent:false,alphaTest:.2,side:THREE.DoubleSide});
const batch=createAtlasBatch({texture,material,columns:4,rows:4,capacity:2,width:2,height:2,kind:'npc'});batch.count=2;
for(let i=0;i<2;i++)batch.setMatrixAt(i,new THREE.Matrix4().makeTranslation(i?2:-2,0,-8));
writeAtlasFrame(batch,0,0);writeAtlasFrame(batch,1,13);scene.add(batch);
const sourceUV=batch.geometry.attributes.uv.array.slice();
renderer.render(scene,camera);
assert.equal(samples.length,4,'each NPC retains two textured triangles');
assert.equal(opaqueFills,0,'alpha-tested NPC cutouts never receive an opaque white rectangle');
const cells=new Set();
for(const points of samples){
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
 assert(Math.max(...xs)-Math.min(...xs)<=100.001,'NPC texture samples only one atlas column');
 assert(Math.max(...ys)-Math.min(...ys)<=100.001,'NPC texture samples only one atlas row');
 cells.add(`${Math.round(Math.min(...xs)/100)},${Math.round(Math.min(...ys)/100)}`);
}
assert.deepEqual([...cells].sort(),['0,0','1,3'],'each instance uses its own identity/pose cell with correct vertical orientation');
assert.deepEqual(batch.geometry.attributes.uv.array,sourceUV,'shared source UVs stay intact');
assert.equal(texture.repeat.x,1);assert.equal(texture.offset.x,0,'one instance never mutates another instance texture');
assert(renderer.info.cpu.trianglesVisited<=100);renderer.dispose();
console.log('PASS CPU atlas rendering: two NPCs use distinct 100×100 cells from a 400×400 sheet, unchanged shared UVs, and bounded triangle cost');
