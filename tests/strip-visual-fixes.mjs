import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {brotliDecompressSync} from 'node:zlib';
import * as THREE from '../three.module.js';
import {stripDetailEligible,stripDetailPlan,createStripMasterDetail} from '../strip-master-detail.js';
import {isStripBenchmark} from '../strip-benchmark-materials.js';
import {BELLAGIO_PARIS_TILE,isBellagioParisTile,createNightAsphalt} from '../strip-surface-finish.js';

const manifest=JSON.parse(readFileSync('city-manifest.json','utf8')).manifest;
const tile=manifest.sections.find(section=>section.id===BELLAGIO_PARIS_TILE);
assert(tile,'Bellagio / Paris benchmark tile is present in the shipped world');
assert(isBellagioParisTile(tile.id));assert(!isBellagioParisTile('C14_R14'),'road finish is limited to the benchmark tile');
const bytes=brotliDecompressSync(readFileSync('tiles/C15_R14.glb.br'));
const gltf=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
const sourceBuildings=new Map(gltf.nodes.filter(node=>node.extras?.buildingId).map(node=>[node.extras.buildingId,node.extras]));
const heroes=['NGA14-259847','NGA14-524433'];
for(const id of heroes){
 const source=sourceBuildings.get(id);assert(source,`${id} remains a real source feature`);
 assert(source.collider&&source.heightMetres<24,`${id} is the real low-rise landmark cluster which the old threshold omitted`);
 assert(stripDetailEligible(id,source.heightMetres,{segment:'Bellagio / Paris / Caesars'}),`${id} receives detail below the normal skyline cutoff`);
 assert(isStripBenchmark(id));
}
assert(!stripDetailEligible('NGA14-339105',12,{segment:'Bellagio / Paris / Caesars'}));
assert(!stripDetailEligible('NGA14-259847',30,null));

const edge={x:0,z:0,dx:80,dz:0,length:80,low:0,high:19.58,nx:0,nz:1};
const detail=stripDetailPlan([edge],{limit:120});
assert(detail.some(row=>row.h===.075&&Math.abs(row.y-4.1)<1e-6),'low-rise resort wall gets fine floor bands');
assert(detail.some(row=>row.h===.14&&row.y<19.58),'roof cornice sits below the actual top');
assert(detail.length<=120&&detail.every(row=>[row.x,row.y,row.z,row.w,row.h,row.d,row.angle].every(Number.isFinite)));
assert(detail.every(row=>row.w>0&&row.h>0&&row.d>0),'detail is finite and has physical dimensions');

// Exercise the actual streamed detail pass on a mobile budget. Named source
// buildings are prioritized so busy blocks cannot starve either landmark.
function wallMesh(){
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,80,0,0,80,19.58,0,0,0,0,80,19.58,0,0,19.58,0],3));
 geometry.setAttribute('normal',new THREE.Float32BufferAttribute(Array(18).fill(0).map((_,i)=>i%3===2?1:0),3));
 geometry.computeBoundingSphere();return new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({name:'source_walls'}));
}
const buildings=new Map();
for(const [index,id] of [...heroes,'ordinary-1','ordinary-2','ordinary-3','ordinary-4','ordinary-5','ordinary-6'].entries()){
 const ob=new THREE.Group();ob.userData={buildingId:id,heightMetres:heroes.includes(id)?(id==='NGA14-259847'?23.22:19.58):50};ob.add(wallMesh());buildings.set(id,ob);
}
const game={buildings,origin:[664169,3997911],camera:{position:new THREE.Vector3(0,20,20)}};
const pass=createStripMasterDetail(game,{mobile:true});pass.update(500);
assert.equal(pass.stats().maxBuildings,6);assert.equal(pass.stats().activeBuildings,6);
for(const id of heroes)assert(buildings.get(id).children.some(child=>child.name.startsWith('Master Texture Engine')),'both low-rise landmark sources receive streamed facade details');
assert(pass.stats().instances<=6*120,'mobile instance budget is capped per active facade');
pass.dispose();for(const ob of buildings.values())ob.traverse(child=>{child.geometry?.dispose();child.material?.dispose();});

const color=new THREE.Texture(),normal=new THREE.Texture(),roughness=new THREE.Texture();
const source=new THREE.MeshStandardMaterial({color:0xa0a0a0,map:color,normalMap:normal,roughnessMap:roughness,roughness:.7,metalness:0});
const finish=createNightAsphalt(source);
assert(finish.isMeshPhysicalMaterial);assert.equal(finish.map,color);assert.equal(finish.normalMap,normal);assert.equal(finish.roughnessMap,roughness);
assert.equal(finish.metalness,0);assert.equal(finish.transparent,false);assert.equal(finish.userData.stripBenchmarkWetFinish,true);
finish.dispose();source.dispose();color.dispose();normal.dispose();roughness.dispose();
console.log('PASS Bellagio–Paris low-rise detail eligibility, benchmark selection priority, bounded mobile instancing, source-tile anchors and scoped asphalt PBR.');
