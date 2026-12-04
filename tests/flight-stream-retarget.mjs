import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as THREE from '../three.module.js';
import {shouldRequestStreamTile,shouldRetargetStreamTile,streamFailureState} from '../city-streaming.js';
import {createPrefetchCache,predictTravel,bufferHorizonSeconds,autopilotStreamPolicy,prioritizeFlightDestination,prioritizedTilePlan,corridorPoints} from '../predictive-streaming.js';
import {createWorkBudget} from '../frame-work.js';

assert.equal(shouldRequestStreamTile('new','old',true,1000,0),false,'normal loads still avoid duplicate work');
assert.equal(shouldRetargetStreamTile('new','old',true,1000,0,false),true);
assert.equal(shouldRetargetStreamTile('new','old',true,1000,0,true),false,'stay within the existing planned area without churning');
assert.equal(shouldRetargetStreamTile('old','old',true,1000,0,false),false);
assert.equal(shouldRetargetStreamTile('new','old',true,1000,1001,false),false,'retry backoff is preserved');
assert.equal(shouldRetargetStreamTile('new','old',false,1000,0,false),false);

// Execute the actual flight tick and serialized attachment pipeline. The old
// network request stays unresolved until its signal is aborted by the new plan.
const engine=fs.readFileSync(new URL('../map-engine-mobile.js',import.meta.url),'utf8');
const sections=[13,14,15,16,17].map(row=>({id:`C15_R${row}`,row,column:15,uri:`tiles/C15_R${row}.glb`}));
const oldTile=sections[1],newTile=sections[3],retainedTile=sections[0];
const events=[],messages=[],requests=[],loaded=new Map([[retainedTile.id,new THREE.Group()]]);
let center=oldTile.id,aborted=0;
const transport=createPrefetchCache((name,signal)=>{
 requests.push(name);
 if(name===oldTile.uri)return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>{aborted++;reject(Error('obsolete district aborted'));},{once:true}));
 return new Uint8Array([1,2,3]);
},{maxConcurrent:1});
const window={JC_CITY_READY:true,JC_MAP_PLAYING:true,JC_HYPERFLIGHT:true,JC_FLIGHT_HEIGHT:100,studio:{prepareDetailInteractions(){}},dispatchEvent(){},addEventListener(){}};
const context=vm.createContext({stripOnlyRelease:true,playableReleaseTiles:new Set(sections.map(s=>s.id)),playableReleaseSections:sections,THREE,window,sections,byId:new Map(sections.map(row=>[row.id,row])),loaded,allTilesTogether:false,desiredRequest:0,loadQueue:Promise.resolve(),streamRadius:1,loading:false,current:retainedTile.id,lastWanted:'',retryAt:0,tileRevision:0,buildings:new Map(),edits:new Map(),pinnedTileUris:new Set(),prefetchedBytes:transport,streamEnabled:true,lastStreamCheck:0,streamSample:null,streamHeading:null,startInPlay:true,lowGpu:false,mobileMap:false,
 controls:{target:new THREE.Vector3()},navigator:{connection:{saveData:true}},bufferProfile:{depth:0,planLimit:8},centerSection:()=>center,sectionAt:()=>center,available:()=>true,keys:new Set(),updateCityProxies(){},bufferFollowing(){},world:{add(group){events.push('attach:'+group.userData.tileId);}},cityProxyLayer:{setDetailed(){}},$:()=>({style:{}}),PACKAGED_CITY_TILE_IDS:new Set(sections.map(row=>row.id)),status:message=>messages.push(message),statusText(){},view(){},ensureContext:async()=>{},bytes:name=>transport.get(name),
 parseGLB:async(raw,name)=>{events.push('parse:'+name);const group=new THREE.Group();group.userData.tileId=sections.find(row=>row.uri===name).id;return group;},terrainSampler:()=>null,removeTile:id=>{events.push('remove:'+id);loaded.delete(id);},setAppearance(){},destroy(){},attachPersistentGroundFor(){},updateBuildingList(){},performance:{now:()=>1000},setTimeout:fn=>{queueMicrotask(fn);},Event:class{},CustomEvent:class{},
 createWorkBudget,shouldRequestStreamTile,shouldRetargetStreamTile,streamFailureState,predictTravel,bufferHorizonSeconds,autopilotStreamPolicy,prioritizeFlightDestination,prioritizedTilePlan,corridorPoints});
vm.runInContext(engine.slice(engine.indexOf('function loadArea('),engine.indexOf('function movement(')),context);
vm.runInContext(engine.slice(engine.indexOf('function movement('),engine.indexOf("window.addEventListener('keydown'",engine.indexOf('function movement('))),context);
const settle=async()=>{for(let i=0;i<12;i++)await Promise.resolve();};
const oldLoad=context.loadArea(oldTile.id,0,false);await settle();
assert.equal(context.loading,true);assert.deepEqual(requests,[oldTile.uri]);assert(loaded.has(retainedTile.id));
center=newTile.id;context.controls.target.z=-2000;context.streamingTick(1000,.016);
assert.equal(context.desiredRequest,2,'flight crossing outside the requested area replaces the live request');
context.streamingTick(1100,.016);assert.equal(context.desiredRequest,2,'the newly pinned district is not requested twice');
await oldLoad;await context.loadQueue;
assert.equal(aborted,1);assert.deepEqual(requests,[oldTile.uri,newTile.uri]);
assert(!events.includes('parse:'+oldTile.uri),'obsolete bytes never enter the expensive GLB parser');
assert(loaded.has(newTile.id));assert(!loaded.has(retainedTile.id));
assert(events.indexOf('attach:'+newTile.id)<events.indexOf('remove:'+retainedTile.id),'previous geometry stays until the replacement attaches');
assert(!messages.some(message=>message.includes('obsolete district aborted')),'expected route cancellation is not shown as a loading error');
assert.equal(context.retryAt,0);assert.equal(transport.stats().active,0);

window.JC_AUTOPILOT_TARGET_TILE=sections[4].id;window.JC_FLIGHT_HEIGHT=600;center=retainedTile.id;
context.streamingTick(1200,.016);assert.equal(context.desiredRequest,2,'high-altitude autopilot keeps its destination plan instead of loading passing detail');
window.JC_AUTOPILOT_TARGET_TILE=null;window.JC_AUTOPILOT_LANDING=true;
context.streamingTick(1300,.016);assert.equal(context.desiredRequest,2,'the landing preparation is not rerouted by flight ticks');
window.JC_AUTOPILOT_LANDING=false;

// Retarget while an already parsed district is yielding before registration.
const obsolete=sections[2],replacement=sections[4];
const originalParse=context.parseGLB;
context.parseGLB=async(raw,uri)=>{
 const group=await originalParse(raw,uri);
 if(uri===obsolete.uri){
  const building=new THREE.Group();
  building.userData.buildingId='obsolete-building';
  group.add(building);
 }
 return group;
};
let replacementLoad,registered=0;
window.studio.buildingViews={register(){registered++;}};
context.createWorkBudget=()=>async()=>{
 replacementLoad=context.loadArea(replacement.id,0,false);
};
await context.loadArea(obsolete.id,0,false);
await replacementLoad;
assert.equal(registered,0,'an obsolete district stops registering buildings after a yield');
assert(!loaded.has(obsolete.id));
assert(loaded.has(replacement.id));
assert(events.indexOf('attach:'+replacement.id)<events.indexOf('remove:'+newTile.id),'the previous district stays until the newest replacement attaches');
transport.clear();
console.log('PASS actual flight/loadArea integration: blocked old load aborts, new tile attaches, no stale decode, no duplicate requests, previous geometry retained, autopilot/landing protected.');
