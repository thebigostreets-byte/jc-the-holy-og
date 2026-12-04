import assert from 'node:assert/strict';
import * as THREE from '../three.module.js';
import {createCPURenderer} from '../cpu-renderer.js';
const fills=[];let polygon=[];
const ctx={setTransform(){},fillRect(){},beginPath(){polygon=[];},moveTo(x,y){polygon.push([x,y]);},lineTo(x,y){polygon.push([x,y]);},closePath(){},fill(){fills.push({color:this.fillStyle,polygon:[...polygon]});},save(){},restore(){},clip(){},transform(){},drawImage(){}};
const canvas={style:{},getContext:()=>ctx};
const renderer=createCPURenderer(THREE,canvas,{maxTriangles:100,maxMeshTriangles:100});renderer.setSize(800,600);
const camera=new THREE.PerspectiveCamera(60,4/3,.1,1000);camera.position.set(0,10,15);camera.lookAt(0,0,-25);
const scene=new THREE.Scene(),terrainGeometry=new THREE.BufferGeometry();terrainGeometry.setAttribute('position',new THREE.Float32BufferAttribute([-50,0,5,50,0,5,0,0,-30],3));
const terrainMaterial=new THREE.MeshBasicMaterial({color:0x855b32,side:THREE.DoubleSide});terrainMaterial.name='NAIP_ground';const terrain=new THREE.Mesh(terrainGeometry,terrainMaterial);scene.add(terrain);
const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute([-4,.15,0,4,.15,0,-4,.15,-100,4,.15,-100],3));geometry.setIndex([0,2,1,1,2,3]);
const material=new THREE.MeshBasicMaterial({color:0x444a50,side:THREE.DoubleSide});const road=new THREE.Mesh(geometry,material);road.userData.persistentRoadSurface=true;scene.add(road);
renderer.render(scene,camera);
const probe=new THREE.Vector3(0,.15,-8).project(camera),pixel=[(probe.x*.5+.5)*canvas.width,(.5-probe.y*.5)*canvas.height];
function contains(points,p){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
const covering=fills.filter(fill=>contains(fill.polygon,pixel));assert(covering.length>=2,'test pixel is covered by both real road and underlying terrain');
assert.equal(covering.at(-1).color,material.color.getStyle(),'underlying terrain must never paint triangular holes over the road');
assert.equal(renderer.info.cpu.trianglesVisited,3,'layer ordering adds no source triangle work');
// Streamed detail and permanent fallback roads use the same ordering rule.
for(const tag of [{roadCoverageCell:true},{walkable:true,driveable:true}]){
 road.userData=tag;fills.length=0;renderer.render(scene,camera);
 const pixels=fills.filter(fill=>contains(fill.polygon,pixel));assert.equal(pixels.at(-1).color,material.color.getStyle());
}
// A near fallback triangle must not punch a flat patch through detailed asphalt.
const fallbackGeometry=terrainGeometry.clone();const fallbackMaterial=new THREE.MeshBasicMaterial({color:0x333333,side:THREE.DoubleSide});
const fallback=new THREE.Mesh(fallbackGeometry,fallbackMaterial);fallback.position.y=.05;fallback.userData.persistentRoadSurface=true;scene.add(fallback);
fills.length=0;renderer.render(scene,camera);assert.equal(fills.filter(fill=>contains(fill.polygon,pixel)).at(-1).color,material.color.getStyle(),'detailed pavement remains above the permanent fallback street layer');
const actorMaterial=new THREE.MeshBasicMaterial({color:0x00aaff}),actor=new THREE.Mesh(new THREE.BoxGeometry(1,2,1),actorMaterial);actor.position.set(0,1.15,-8);scene.add(actor);
fills.length=0;renderer.render(scene,camera);
const actorProbe=new THREE.Vector3(0,1,-8).project(camera),actorPixel=[(actorProbe.x*.5+.5)*canvas.width,(.5-actorProbe.y*.5)*canvas.height];
const actorCover=fills.filter(fill=>contains(fill.polygon,actorPixel));assert.equal(actorCover.at(-1).color,actorMaterial.color.getStyle(),'road surfaces remain behind people/vehicles');
assert(renderer.info.cpu.trianglesVisited<=100);renderer.dispose();console.log('PASS CPU street continuity: real road paints above overlapping terrain at an oblique angle with unchanged triangle cost');
