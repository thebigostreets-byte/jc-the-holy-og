import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import * as THREE from '../three.module.js';
import {parseLandmarkGlb,installAuthoredLandmark,AUTHORED_LANDMARKS} from '../authored-landmarks.js';
import {installLuxorVariant,LUXOR_VARIANTS} from '../luxor-variants.js';

const load=async path=>new Uint8Array(await fs.readFile(new URL(`../${path}`,import.meta.url)));
function anchor(id,height=80){
 const building=new THREE.Group();building.position.set(100,151,-400);
 building.userData={buildingId:id,collider:{min:[-20,0,-20],max:[20,height,20]}};
 const fallback=new THREE.Mesh(new THREE.BoxGeometry(40,height,40),new THREE.MeshStandardMaterial());fallback.position.y=height/2;building.add(fallback);return {building,fallback};
}
for(const [id,profile]of Object.entries(AUTHORED_LANDMARKS)){
 const raw=await load(profile.file),model=await parseLandmarkGlb(THREE,raw);let triangles=0;
 model.traverse(mesh=>{if(!mesh.isMesh)return;triangles+=mesh.geometry.index.count/3;assert.ok(mesh.geometry.getAttribute('normal'));assert.ok([...mesh.geometry.getAttribute('position').array].every(Number.isFinite));if(id==='NGA14-509292')assert.ok(mesh.material.vertexColors,'Strat vertex colors survive');else assert.ok(mesh.material.name,'casino PBR material identity survives');});
 assert.ok(triangles>200&&triangles<6000);
 const {building,fallback}=anchor(id);assert.equal(await installAuthoredLandmark(THREE,building,load),true);
 const imported=building.children.filter(x=>x.userData.authoredLandmark);assert.ok(imported.length>0);assert.equal(fallback.visible,false);
 assert.ok(imported.every(x=>x.userData.owner===building&&x.parent===building),'selection/destruction use the GIS owner');
 const bounds=new THREE.Box3();for(const mesh of imported){mesh.updateWorldMatrix(true,true);bounds.union(new THREE.Box3().setFromObject(mesh));}
 assert.ok(Math.abs(bounds.min.y-building.position.y)<.0001,'landmark grounded at anchor base');
 if(id==='NGA14-509292'){
  const officialTowerHeight=1149*.3048;
  assert.ok(Math.abs(profile.nativeHeight-officialTowerHeight)<1e-9,'Strat uses the operator’s 1,149-foot full tower height');
  assert.ok(Math.abs(bounds.max.y-bounds.min.y-officialTowerHeight)<.001,'Strat ground-to-tip height matches the operator after up-axis conversion');
 }
 assert.ok(building.userData.authoredColliders.length>0,'building solids participate in collisions');
 const count=building.children.length;assert.equal(await installAuthoredLandmark(THREE,building,load),false);assert.equal(building.children.length,count,'repeat streaming cannot duplicate model');
 const failed=anchor(id);await assert.rejects(installAuthoredLandmark(THREE,failed.building,async()=>{throw Error('missing GLB');}));assert.equal(failed.fallback.visible,true,'failed model load keeps source fallback');
}
for(const variant of Object.keys(LUXOR_VARIANTS)){
 const {building,fallback}=anchor('NGA14-369223',95.876);await installLuxorVariant(THREE,building,load,variant);
 const imported=building.children.filter(x=>x.userData.authoredLandmark);assert.equal(imported.length,6,'all six material primitives display');
 assert.equal(new Set(imported.map(x=>x.material.name)).size,6);
 assert.equal(imported.reduce((sum,x)=>sum+x.geometry.index.count/3,0),5334,'all authored triangles preserved');
 const glass=imported.find(x=>x.material.name==='glass'),bounds=glass.geometry.boundingBox;
 assert.ok(Math.abs(bounds.max.y-bounds.min.y-95.876)<.001,'pyramid height matches GIS roof anchor rather than treating Z as a footprint axis');
 assert.equal(fallback.userData.jcLandmarkSourceHidden,true);
 const engine=await fs.readFile(new URL('../map-engine-mobile.js',import.meta.url),'utf8');
 const code=engine.slice(engine.indexOf('function rebuild('),engine.indexOf('function roofFaces'));
 const context=vm.createContext({clearChunks(){},selected:null,select(){},status(){}});vm.runInContext(code,context);
 imported.forEach(x=>x.visible=false);context.rebuild(building,false);
 assert.equal(fallback.visible,false,'rebuild preserves hidden fallback');assert.ok(imported.every(x=>x.visible),'rebuild restores all imported surfaces');
}
await assert.rejects(parseLandmarkGlb(THREE,new Uint8Array(24)),/Invalid/);
// Execute the actual collision refresh: invisible GIS margins must disappear
// once a successfully imported model provides solid collision boxes.
const playerSource=await fs.readFile(new URL('../jc-map-game.js',import.meta.url),'utf8');
const refreshCode=playerSource.slice(playerSource.indexOf('function refreshFootprints()'),playerSource.indexOf('let footprintRefreshTimer'));
const a=anchor('NGA14-536631');await installAuthoredLandmark(THREE,a.building,load);
a.building.userData.collider={min:[-1000,0,-1000],max:[1000,80,1000]};
const tile=new THREE.Group();tile.add(a.building);
const collisionContext=vm.createContext({THREE,airportWorld:null,footprints:[],collisionCells:new Map(),terrainHeightCache:new Map(),cellSize:64,game:{loaded:new Map([['tile',tile]]),chunks:new Map()}});
vm.runInContext(refreshCode,collisionContext);collisionContext.refreshFootprints();
assert.equal(collisionContext.footprints.length,a.building.userData.authoredColliders.length);
assert.ok(collisionContext.footprints.every(f=>f.box.max.x-f.box.min.x<200),'hidden source margins no longer block empty streets');
a.building.userData.authoredColliders=[];collisionContext.refreshFootprints();assert.equal(collisionContext.footprints.length,1,'failed/missing model retains source collision');
const assets=JSON.parse(await fs.readFile(new URL('../scripts/public-assets.json',import.meta.url),'utf8'));
for(const p of Object.values(AUTHORED_LANDMARKS))assert.ok(assets.includes(p.file),'model included in deploy package');
console.log('PASS: eight GLBs parsed, six Luxor materials, vertex colors/normals, grounded Z/Y axes, collisions, idempotence, failure fallback, rebuild and packaging.');
