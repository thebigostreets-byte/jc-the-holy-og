import assert from 'node:assert/strict';import fs from 'node:fs';
import * as THREE from '../three.module.js';
import {VEGAS_RESORT_PROFILES,VEGAS_RESORT_IDS,fictionalizeIdentities} from '../vegas-resort-profiles.js';
import {buildVegasResort,installVegasResort,createVegasResortSkyline} from '../vegas-resort-architecture.js';
const anchors=JSON.parse(fs.readFileSync('data/vegas-resort-anchors.json'));
const sources=JSON.parse(fs.readFileSync('data/building-identities.json')).buildings,names=fictionalizeIdentities(sources);
assert.equal(anchors.length,17);assert.equal(VEGAS_RESORT_IDS.length,17);
const brands=/Bellagio|Luxor|Caesars|Wynn|Encore|Venetian|Palazzo|Mandalay|Excalibur|Stratosphere|MGM|Cosmopolitan|Hilton|Marriott|Wyndham|Flamingo|Fontainebleau|Resorts World|Paris Las|Trump|Sahara/i;
for(const record of Object.values(names)){assert(!brands.test(record.name));assert.equal(record.name,record.displayName);assert(record.fictional);}
const library={generated:{vegasFacades:Array.from({length:6},()=>new THREE.Texture())},physical:[]};let meshes=0,triangles=0;
for(const anchor of anchors){const profile=VEGAS_RESORT_PROFILES[anchor.id],model=buildVegasResort(profile,anchor.footprint,library);model.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(model);
 assert(box.min.y>=-.001,profile.name+' has a physical foundation');assert(box.max.y>=profile.height*.85,profile.name+' has a full-height silhouette');
 const all=[];model.traverse(m=>{if(!m.isMesh||m.userData.luxorEffect)return;all.push(m);assert(m.geometry.index&&m.geometry.getAttribute('uv'));assert(Array.from(m.geometry.getAttribute('position').array).every(Number.isFinite));triangles+=m.geometry.index.count/3;});
 assert(all.length<=9,profile.name+' merges architecture, entrance glass, cove lighting and one dedicated neon material into a bounded material count');meshes+=all.length;
 const building=new THREE.Group();building.position.fromArray(anchor.position);building.userData={buildingId:anchor.id,heightMetres:20,collider:{min:[-anchor.footprint.width/2,0,-anchor.footprint.depth/2],max:[anchor.footprint.width/2,20,anchor.footprint.depth/2]}};
 const source=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial());building.add(source);
 assert(installVegasResort(building,library));assert.equal(source.visible,false);assert(building.userData.authoredColliders.length>0);assert.equal(building.userData.heightMetres,box.max.y);
 assert.equal(installVegasResort(building,library),false,'installation is idempotent');
}
const game={scene:new THREE.Scene(),buildings:new Map(),edits:new Map(),chunks:new Map()},skyline=createVegasResortSkyline(game,anchors,library);skyline.update(1000);
assert.equal(skyline.stats().visible.length,17,'all resort silhouettes exist before detailed tiles');
const id='NGA14-369223',building=new THREE.Group();building.userData.vegasResort='pyramid';building.position.fromArray(anchors.find(a=>a.id===id).position);game.scene.add(building);game.buildings.set(id,building);
skyline.update(1500);assert(!skyline.stats().visible.some(row=>row.id===id),'detailed pyramid replaces its identical fallback');building.visible=false;skyline.update(2000);assert(skyline.stats().visible.some(row=>row.id===id),'hidden detail restores pyramid');
game.chunks.set(id,{});skyline.update(2500);assert(!skyline.stats().visible.some(row=>row.id===id),'destruction does not cause an immortal replacement');game.chunks.clear();game.buildings.clear();skyline.update(3000);assert.equal(skyline.stats().visible.length,17,'streaming away restores the complete skyline');
const pyramid=skyline.root.children.find(c=>c.userData.buildingId===id);assert.equal(pyramid.userData.style,'pyramid');assert.equal(pyramid.name,'Lumen Pyramid');assert(pyramid.children.some(m=>m.material?.userData.luxorSurface));
skyline.dispose();console.log(JSON.stringify({pass:true,resorts:17,styles:new Set(Object.values(VEGAS_RESORT_PROFILES).map(p=>p.kind)).size,mergedMeshes:meshes,triangles,fictionalNames:Object.keys(names).length,groundedPyramid:true,streamingAndDestruction:'pass'}));
