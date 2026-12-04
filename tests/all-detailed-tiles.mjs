import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import * as THREE from '../three.module.js';
import {PACKAGED_CITY_TILE_IDS} from '../city-tile-index.js';

const code=readFileSync(new URL('../map-engine-mobile.js',import.meta.url),'utf8');
const sections=JSON.parse(readFileSync(new URL('../city-manifest.json',import.meta.url),'utf8')).manifest.sections;
const expectedIds=sections.map(section=>section.id).sort(),expectedBuildings=sections.reduce((sum,section)=>sum+section.buildings,0);
assert.equal(sections.length,1225);assert.equal(new Set(expectedIds).size,1225);
assert.deepEqual([...PACKAGED_CITY_TILE_IDS].sort(),expectedIds,'the packaged index covers every real manifest section');

// This harness tests the engine's orchestration and failure behavior. The actual
// source triangle packing and resident layer are covered in full-world-geometry.mjs.
function harness(){
 const loaded=new Map(),scene=new THREE.Scene(),world=new THREE.Group(),buildings=new Map(),parsedTiles=[],progress=[],removed=[];
 scene.add(world);
 const state={failAfter:Infinity,failure:null,contextLost:false,overviewCalls:0,factoryCalls:0,missingId:null,missingBuilding:false};
 const dom={value:'',style:{}},residentRequests=[];
 const c={
  contextLost:false,lowGpu:false,createWorkBudget:()=>async()=>{},
  renderer:{getContext:()=>({isContextLost:()=>state.contextLost})},
  allTilesTogether:false,fullWorldMode:false,fullWorldPreparation:null,allDetailUsage:{bytes:0,materials:0,objects:0},
  streamRadius:1,desiredRequest:0,loadQueue:Promise.resolve(),
  byId:new Map(sections.map(section=>[section.id,section])),sections,
  payload:{resources:{}},files:new Map(),location:{protocol:'https:'},
  PACKAGED_CITY_TILE_IDS:new Set(PACKAGED_CITY_TILE_IDS),
  pinnedTileUris:new Set(),prefetchedBytes:{setPlan(){}},loading:false,lastWanted:'',current:'C15_R14',
  mobileMap:true,$:()=>dom,view(){},status(){},statusText(){},ensureContext:async()=>{},updateCityProxies(){},
  removeTile(id){removed.push(id);const group=loaded.get(id);world.remove(group);for(const child of group.children)buildings.delete(child.userData.buildingId);loaded.delete(id);},
  loaded,bufferFollowing(){},bytes:async()=>new Uint8Array(),loadBytes:async()=>new Uint8Array(),
  parseGLB:async(raw,uri)=>{parsedTiles.push(uri);const group=new THREE.Group(),building=new THREE.Group();building.userData.buildingId=uri;group.add(building);return group;},
  tileRevision:0,world,cityProxyLayer:{setDetailed(){}},buildings,edits:new Map(),
  setAppearance(){},destroy(){},updateBuildingList(){},retryAt:0,performance:{now:()=>1},
  streamFailureState:()=>({retryAt:5,lastWanted:''}),
  createFullWorldGeometry:(game,{onProgress})=>{
   state.factoryCalls++;
   const root=new THREE.Group(),tiles=new Map();scene.add(root);
   const stats=()=>({mode:'all',geometry:'source-meshes',completed:tiles.size,total:sections.length,sourceBuildings:[...tiles.values()].reduce((sum,group)=>sum+group.userData.sourceBuildings,0)-(state.missingBuilding?1:0),triangles:tiles.size*2});
   return {root,tiles,stats,update(){for(const [id,group] of tiles)group.visible=!loaded.has(id);},async load(wanted){
    for(const section of wanted){
     if(tiles.has(section.id))continue;
     residentRequests.push(section.uri);
     if(tiles.size>=state.failAfter)throw state.failure;
     const group=new THREE.Group();group.userData.sourceBuildings=section.buildings;root.add(group);tiles.set(section.id,group);
     onProgress(stats());await Promise.resolve();
    }
    if(state.missingId){const group=tiles.get(state.missingId);tiles.delete(state.missingId);root.remove(group);}
    return stats();
   }};
  },
  window:{JC_WORLD_PRELOAD_ACTIVE:false,JC_WHOLE_CITY_LOADING:false,addEventListener(){},
   dispatchEvent:event=>{if(event.type==='jc:all-tiles-progress')progress.push({...event.detail,attached:c.window.studio.fullWorldGeometry?.root.children.length});},
   studio:{ready:Promise.resolve(),scene,loaded,wholeCity:{setWholeCityEnabled(){},stats:()=>({sections:1225})},ensureWholeCity:async()=>{state.overviewCalls++;}}
  },
  Event:class{constructor(type){this.type=type;}},
  CustomEvent:class{constructor(type,opts){this.type=type;this.detail=opts.detail;}},
  setTimeout:fn=>fn()
 };
 vm.createContext(c);
 vm.runInContext(code.slice(code.indexOf('function available('),code.indexOf('\n',code.indexOf('function available('))),c);
 vm.runInContext(code.slice(code.indexOf('function loadArea('),code.indexOf('function movement(')),c);
 vm.runInContext(code.slice(code.indexOf('async function prepareCityScene('),code.indexOf('window.studio={')),c);
 return {c,state,loaded,scene,world,buildings,parsedTiles,progress,removed,residentRequests};
}

const full=harness();
assert.ok(sections.every(section=>full.c.available(section.uri)),'production browser availability includes every packaged section');
const result=await full.c.prepareCityScene(),layer=full.c.window.studio.fullWorldGeometry;
assert.equal(result.mode,'all','default preparation requests the entire detailed world');
assert.equal(result.completed,1225);assert.equal(result.total,1225);assert.equal(result.sourceBuildings,expectedBuildings);
assert.deepEqual([...layer.tiles.keys()].sort(),expectedIds,'every manifest section has resident full-world geometry');
assert.equal(layer.root.children.length,1225,'every reported section is attached to the live scene');
assert.ok(full.progress.length>0);
for(const event of full.progress){assert.equal(event.total,1225);assert.equal(event.completed,event.attached,'progress counts attached resident geometry');}
assert.equal(full.progress.at(-1).completed,1225);assert.equal(full.c.window.JC_ALL_TILES_RENDERING,true);
assert.equal(full.c.window.JC_FULL_WORLD_READY.sourceBuildings,expectedBuildings);assert.equal(full.c.fullWorldMode,true);
for(const tile of ['C00_R00','C34_R34','C00_R34','C34_R00','C15_R14'])await full.c.loadArea(tile,0,false);
assert.deepEqual([...layer.tiles.keys()].sort(),expectedIds,'interactive movement to every world corner retains every resident section');
assert.equal(layer.root.children.length,1225);assert.equal(full.residentRequests.length,1225,'moving detail does not reload the resident world');
assert.equal(full.state.overviewCalls,0,'exact world does not substitute compact overview geometry');
assert.equal(full.loaded.size,1,'nearby interactive objects remain independently bounded');
console.log('PASS engine full-world integration: default all mode, every manifest ID and source building required, scene attachment progress and resident retention across corner movement.');

const unavailable=harness();unavailable.c.PACKAGED_CITY_TILE_IDS.delete('C34_R34');
assert.equal(unavailable.c.available('tiles/C34_R34.glb'),false);
await assert.rejects(unavailable.c.prepareCityScene(),/1,225|available|missing/i);
assert.equal(unavailable.state.factoryCalls,0,'unavailable section rejects before resident preparation');

const interrupted=harness();interrupted.state.failAfter=7;interrupted.state.failure=Error('Parse failed');
await assert.rejects(interrupted.c.prepareCityScene(),/Parse failed/);
assert.equal(interrupted.c.window.studio.fullWorldGeometry.tiles.size,7,'good sections survive interrupted preload');
assert.equal(interrupted.c.fullWorldMode,true,'partial preload retains requested full-world mode');
assert.equal(interrupted.c.window.JC_ALL_TILES_RENDERING,false);assert.equal(interrupted.c.window.JC_FULL_WORLD_READY,null);
assert.equal(interrupted.c.window.JC_FULL_WORLD_LOADING,false);assert.equal(interrupted.c.window.JC_WORLD_PRELOAD_ACTIVE,false);
assert.equal(interrupted.state.overviewCalls,0,'failure cannot quietly switch to overview');
assert.ok(interrupted.progress.every(event=>event.completed<1225),'failure never emits completion');
interrupted.state.failAfter=Infinity;
const resumed=await interrupted.c.prepareCityScene();
assert.equal(resumed.completed,1225);assert.equal(interrupted.state.factoryCalls,1,'retry reuses the resident layer');
assert.equal(interrupted.residentRequests.length,1226,'retry retains good sections and only retries missing geometry');
assert.equal(interrupted.c.window.JC_ALL_TILES_RENDERING,true);
console.log('PASS engine retry: partial resident world retained, readiness stays false on error, retry completes missing sections without replacing the layer.');

for(const failure of [
 Object.assign(Error('Budget reached'),{code:'CITY_MEMORY_BUDGET'}),
 Error('Graphics allocation failed')
]){
 const broken=harness();broken.state.failAfter=4;broken.state.failure=failure;
 await assert.rejects(broken.c.prepareCityScene(),error=>error===failure);
 assert.equal(broken.c.window.studio.fullWorldGeometry.tiles.size,4);
 assert.equal(broken.c.window.JC_ALL_TILES_RENDERING,false);assert.equal(broken.state.overviewCalls,0);
 assert.equal(broken.c.window.JC_FULL_WORLD_LOADING,false);assert.equal(broken.c.window.JC_WORLD_PRELOAD_ACTIVE,false);
}
const missing=harness();missing.state.missingId='C34_R34';await assert.rejects(missing.c.prepareCityScene(),/sections.*attached|world sections/i);
const wrongBuildings=harness();wrongBuildings.state.missingBuilding=true;await assert.rejects(wrongBuildings.c.prepareCityScene(),/source buildings/i);
const context=harness();context.state.contextLost=true;await assert.rejects(context.c.prepareCityScene(),/graphics context/i);
assert.equal(context.state.factoryCalls,0);
console.log('PASS engine readiness rejects unavailable/missing sections, incomplete source buildings, physical allocation and graphics-context failure without false fallback success.');

const streamed=harness();streamed.c.window.JC_AUTOPILOT_TARGET_TILE='C00_R00';
await streamed.c.loadArea('C15_R14',0,false);
assert.equal(streamed.parsedTiles[0],'tiles/C00_R00.glb','nearby detail prepares autopilot destination before local tile');
await streamed.c.loadArea('C15_R15',0,false);assert.ok(streamed.loaded.has('C00_R00'),'nearby detail retains prepared destination');
console.log('PASS independent nearby interaction layer retains autopilot destination prioritization.');
