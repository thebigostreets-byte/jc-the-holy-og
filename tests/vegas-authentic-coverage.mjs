import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createVegasAuthenticPlan} from '../vegas-authentic-plan.js';
import * as THREE from '../three.module.js';
import {VEGAS_AUTHENTIC_ZONES,VEGAS_PLAN_ANCHORED_SOURCE_IDS,containsAuthenticVegas,hasVegasPlanSourceReplacement,markAuthenticVegasSource} from '../vegas-authentic-coverage.js';
import {createCityProxyLayer} from '../city-proxy-tiles.js';
import {createWholeCity} from '../whole-city.js';
import {createLowGpuLod} from '../low-gpu.js';

const positions=[[-1715.1918,141,2080.8778],[-2370,141,3025],[-1429,133,1441]];
const nodes=positions.map((translation,i)=>({
 name:'coverage-'+i,tile:i===2?'C15_R15':'C15_R14',translation,
 extras:{buildingId:i===0?'NGA14-338802':`coverage-${i}`,heightMetres:50,collider:{min:[-10,0,-10],max:[10,50,10]}}
}));
const section={id:'C15_R14',column:15,row:14,bounds:[0,0,1000,1000]};
const mask={v:1,m:nodes.map(n=>[n.extras.buildingId,...n.translation,...n.extras.collider.min,...n.extras.collider.max,50])};
const scaleAt=(mesh,index)=>{const m=new THREE.Matrix4(),p=new THREE.Vector3(),q=new THREE.Quaternion(),s=new THREE.Vector3();mesh.getMatrixAt(index,m);m.decompose(p,q,s);return s.toArray();};
const isCollapsed=(mesh,index)=>scaleAt(mesh,index).every(n=>Math.abs(n)<1e-6);

const authoredZones=Object.fromEntries(createVegasAuthenticPlan().properties.filter(p=>p.zone).map(p=>[p.key,p.zone]));
assert.deepEqual(VEGAS_AUTHENTIC_ZONES,authoredZones,'all current resort zones match source/proxy masking');
for(const zone of Object.values(authoredZones))assert(containsAuthenticVegas((zone[0]+zone[1])/2,(zone[2]+zone[3])/2));
assert.equal(containsAuthenticVegas(-2370,3025),true);
assert.equal(containsAuthenticVegas(-3000,3025),false);
assert.equal(VEGAS_PLAN_ANCHORED_SOURCE_IDS.length,15);
assert.equal(hasVegasPlanSourceReplacement('NGA14-338802'),true);
assert.equal(hasVegasPlanSourceReplacement('coverage-1'),false,'being inside a resort zone does not establish replacement ownership');
const ownershipAudit=JSON.parse(readFileSync('world/quality-reports/strip-replacement-audit.json','utf8'));
const ownedRows=ownershipAudit.rows.filter(row=>row.explicitPlanSourceIdMatch);
assert.equal(ownedRows.length,VEGAS_PLAN_ANCHORED_SOURCE_IDS.length,'every registered replacement ID is present in the source audit');
for(const row of ownedRows){assert(row.planPropertyKey&&row.candidateProperties.includes(row.planPropertyKey),row.id+' overlaps its named plan property');assert(row.planAnchorOffsetMetres<=15,row.id+' is anchored within 15 m of its source collider center');}
const source=new THREE.Group();source.userData={...nodes[0].extras};source.position.fromArray(positions[0]);
globalThis.window={JC_AUTHENTIC_VEGAS_READY:true};
assert.equal(markAuthenticVegasSource(source,source.userData.buildingId),true);
assert.equal(source.userData.vegasReplacedFootprint,true);
const untouched=new THREE.Group();assert.equal(markAuthenticVegasSource(untouched,'coverage-1'),false);assert.equal(untouched.visible,true);
const directLandmark=new THREE.Group();directLandmark.userData.vegasResort='pyramid';assert.equal(markAuthenticVegasSource(directLandmark,'NGA14-338802'),false);assert.equal(directLandmark.visible,true,'directly installed landmark geometry remains visible');
globalThis.window.JC_AUTHENTIC_VEGAS_READY=false;
let detailed=new Set();
const lodGame={buildings:new Map([[source.userData.buildingId,source]]),controls:{target:source.position.clone()},chunks:new Map(),edits:new Map(),getSelected:()=>source,setProxyDetailBuildings:ids=>{detailed=new Set(ids);}};
const lod=createLowGpuLod(lodGame);
lod.update(0);assert.equal(source.visible,false,'selected source stays hidden after a low-GPU LOD tick');assert.equal(detailed.has(source.userData.buildingId),false);
lodGame.fullWorldMode=true;lod.update(300);assert.equal(source.visible,false,'source remains hidden in full-world LOD');lod.dispose();assert.equal(source.visible,false);

const proxyScene=new THREE.Scene();
const listeners=new Map();Object.assign(globalThis.window,{addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:name=>listeners.delete(name),dispatchEvent:event=>listeners.get(event.type)?.(event)});
const proxyLayer=createCityProxyLayer({scene:proxyScene,sections:[section],origin:[0,0],loadMask:async()=>mask,loadTile:async()=>{throw Error('mask loader should be used');}});
await proxyLayer.sync([section.id]);
assert.equal(proxyScene.children.length,1);
for(const mesh of proxyScene.children[0].children){
 assert.equal(isCollapsed(mesh,0),false,'the exact source remains visible until authored geometry is ready');
 assert.equal(isCollapsed(mesh,1),false,'unmapped source remains visible inside the broad resort zone');
 assert.equal(isCollapsed(mesh,2),false,'nearby unmapped source remains visible');
}
globalThis.window.JC_AUTHENTIC_VEGAS_READY=true;window.dispatchEvent(new Event('jc-landmark-replacements'));
for(const mesh of proxyScene.children[0].children){assert.equal(isCollapsed(mesh,0),true,'only the owned source ID is hidden after readiness');assert.equal(isCollapsed(mesh,1),false,'regional neighbors remain represented');}
proxyLayer.setDetailedBuildings(new Set(['coverage-1']));
for(const mesh of proxyScene.children[0].children)assert.equal(isCollapsed(mesh,1),true);
proxyLayer.setDetailedBuildings(new Set());
for(const mesh of proxyScene.children[0].children){assert.equal(isCollapsed(mesh,0),true,'temporary-detail reset preserves the exact authored source mask');assert.equal(isCollapsed(mesh,1),false);}
await proxyLayer.sync([]);await proxyLayer.sync([section.id]);
for(const mesh of proxyScene.children[0].children)assert.equal(isCollapsed(mesh,0),true,'rebuilt far tile preserves the authored mask');
globalThis.window.JC_AUTHENTIC_VEGAS_READY=false;window.dispatchEvent(new Event('jc-landmark-replacements'));
for(const mesh of proxyScene.children[0].children)assert.equal(isCollapsed(mesh,0),false,'disabling the district restores its source');
proxyLayer.dispose();delete globalThis.window;

const buffer=new ArrayBuffer(24+nodes.length*32),view=new DataView(buffer);
[0x4a434d50,1,nodes.length,1225,nodes.length,0].forEach((n,i)=>view.setUint32(i*4,n,true));
nodes.forEach((node,i)=>{const row=node.tile==='C15_R15'?15:14;[node.translation[0],node.translation[1]+25,node.translation[2],20,50,20,15,row].forEach((n,j)=>view.setFloat32(24+i*32+j*4,n,true));});
const bytes=new Uint8Array(buffer),metadata=new TextEncoder().encode(JSON.stringify({version:1,origin:[0,0],nodes}));
for(const matched of [false,true])for(const lowGpu of [false,true]){
 const game={scene:new THREE.Scene(),loaded:new Map(),proxyCoverage:()=>[],lowGpu,visibleDetailIds:new Set(),skyViewActive:false,authenticVegasReplacementReady:false};
 if(matched)game.loadWholeCitySkins=async()=>({});
 const layer=await createWholeCity(game,async path=>path.includes('identities')?metadata:bytes,async()=>new THREE.Texture(),async()=>new THREE.Texture());
 const root=matched?game.scene.children[0]:null,mesh=matched?root.children[0]:game.scene.children[0];
 const coverage=()=>Array.from(mesh.geometry.getAttribute('jcCityCoverage').array);
 layer.update(0);assert.deepEqual(coverage(),[1,1,1],`${matched?'matched':'fallback'} / ${lowGpu?'lowGpu':'normal'} keeps sources visible before district readiness`);
 if(matched){game.authenticVegasReplacementReady=true;layer.update(300);assert.deepEqual(coverage(),[0,1,1],'identity-matched overview hides only registered source IDs after district readiness');}
 game.loaded.set('C15_R14',{});layer.update(400);game.loaded.delete('C15_R14');layer.update(800);
 assert.deepEqual(coverage(),matched?[0,1,1]:[1,1,1],'tile unload restores only ordinary neighbors');
 if(matched&&lowGpu){game.visibleDetailIds.add('coverage-1');layer.update(1200);assert.deepEqual(coverage(),[0,0,1]);game.visibleDetailIds.clear();layer.update(1600);assert.deepEqual(coverage(),[0,1,1]);}
 game.skyViewActive=true;layer.update(2000,true);assert.deepEqual(coverage(),matched?[0,1,1]:[1,1,1],'sky view preserves exact replacements while retaining unmatched buildings');
 layer.dispose();
}
console.log('PASS authored Vegas coverage: source LOD, selected source, far-proxy rebuild/reset, matched/fallback overview creation and tile restoration, low-GPU detail and sky view.');
